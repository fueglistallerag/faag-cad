// mod:umwelt3d – Nachbarhäuser wie sie wirklich stehen (Christian 22.12.2026: «können wir die Häuser rundum nicht … korrekt machen?»).
// Quelle swisstopo, frei nutzbar mit Quellenangabe (nicht Google Maps: dessen Bedingungen 3.2.3 verbieten Gebäudemodelle daraus):
//  1. swissBUILDINGS3D als 3D-Kacheln (3d.geo.admin.ch, CORS offen): echte Dachform, Traufe, First, Vordach. Koordinaten ECEF → LV95
//     streng gerechnet (Helmert + schiefachsige Zylinderprojektion, nicht die Näherungsformel mit 1 m Fehler); die Höhe wird je Gebäude
//     am Attribut DACH_MAX (m ü. M.) angehängt, damit braucht es kein Geoidmodell.
//  2. Gelände im Umkreis 200 m aus swissALTI3D (Raster 10 m, eine Abfrage profile.json) mit dem Luftbild SWISSIMAGE darauf.
// Fenster, Türen und Fassadenfarben kennt swisstopo nicht: die Fassaden bleiben schlicht und hell, nichts wird dazugezeichnet
// (Grundsatz «Wir zeichnen NIE etwas, was nicht so ist»). Wer sie echt will, nimmt ein eigenes Foto (mod/fotoab.js).
// Wo ein echtes Haus steht, zeichnen mod:umgebung und mod:studie keinen Klotz mehr (C.umwelt.deckt(poly)). Nur im Speicher, nicht im Projekt.
const C=window.CAD,H=C.HOOKS;
const TILES='https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/tileset.json';
const PROFIL='https://api3.geo.admin.ch/rest/services/profile.json',WMS='https://wms.geo.admin.ch/';
const DRACO='https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/';
const R=200,STEP=10,OPX=C.TOUCH?1600:3200;
const G=()=>C.GEL&&C.GEL.G();
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const toLV=p=>{const g=G(),r=RT(p,g.rot||0);return[g.o[0]+r[0],g.o[1]+r[1]]};
const toLoc=E=>{const g=G();return RT([E[0]-g.o[0],E[1]-g.o[1]],-(g.rot||0))};
const inPoly=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const cen=P=>{const s=P.reduce((s,q)=>[s[0]+q[0],s[1]+q[1]],[0,0]);return[s[0]/P.length,s[1]/P.length]};

/* ---------- WGS84 (ECEF) ↔ LV95, streng ---------- */
const WG=[6378137,.0066943799901413],BE=[6377397.155,.006674372230614],DX=[674.374,15.056,405.346];
const PHI0=(46+57/60+8.66/3600)*Math.PI/180,LAM0=(7+26/60+22.5/3600)*Math.PI/180;
const e_=Math.sqrt(BE[1]),RK=BE[0]*Math.sqrt(1-BE[1])/(1-BE[1]*Math.sin(PHI0)**2),AL=Math.sqrt(1+BE[1]/(1-BE[1])*Math.cos(PHI0)**4),B0=Math.asin(Math.sin(PHI0)/AL);
const lnT=x=>Math.log(Math.tan(Math.PI/4+x/2)),KK=lnT(B0)-AL*lnT(PHI0)+AL*e_/2*Math.log((1+e_*Math.sin(PHI0))/(1-e_*Math.sin(PHI0)));
function ecef(lat,lon,h){const s=Math.sin(lat),N=WG[0]/Math.sqrt(1-WG[1]*s*s);return[(N+h)*Math.cos(lat)*Math.cos(lon),(N+h)*Math.cos(lat)*Math.sin(lon),(N*(1-WG[1])+h)*s]}
function geod(X,Y,Z,E){const p=Math.hypot(X,Y),lon=Math.atan2(Y,X);let la=Math.atan2(Z,p*(1-E[1])),h=0;for(let i=0;i<6;i++){const s=Math.sin(la),N=E[0]/Math.sqrt(1-E[1]*s*s);h=p/Math.cos(la)-N;la=Math.atan2(Z,p*(1-E[1]*N/(N+h)))}return[la,lon,h]}
function lvAusEcef(X,Y,Z){const [la,lo,h]=geod(X-DX[0],Y-DX[1],Z-DX[2],BE),S=AL*lnT(la)-AL*e_/2*Math.log((1+e_*Math.sin(la))/(1-e_*Math.sin(la)))+KK,b=2*(Math.atan(Math.exp(S))-Math.PI/4),l=AL*(lo-LAM0);
 const lq=Math.atan2(Math.sin(l),Math.sin(B0)*Math.tan(b)+Math.cos(B0)*Math.cos(l)),bq=Math.asin(Math.cos(B0)*Math.sin(b)-Math.sin(B0)*Math.cos(b)*Math.cos(l));
 return[2600000+RK*lq,1200000+RK/2*Math.log((1+Math.sin(bq))/(1-Math.sin(bq))),h]}
const lvAusWgs=(latG,lonG)=>lvAusEcef(...ecef(latG*Math.PI/180,lonG*Math.PI/180,450));

/* ---------- Laden ---------- */
const ST={key:'',busy:false,geb:[],terr:null,tex:null,fehl:'',weg:[]};
function mitte(){const g=G();if(!g||!g.o||!isFinite(g.o[0]))return null;const c=toLV(g.parz&&g.parz.length>2?cen(g.parz):[0,0]);return c.map(v=>Math.round(v/20)*20)}
const keyM=()=>{const m=mitte();return m?m.join('|'):''};
const jget=async(u,o)=>{const r=await fetch(u,o);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
let LOAD=null;
async function loader(){if(LOAD)return LOAD;const [{GLTFLoader},{DRACOLoader}]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/loaders/DRACOLoader.js')]);
 const d=new DRACOLoader();d.setDecoderPath(DRACO);const l=new GLTFLoader();l.setDRACOLoader(d);return LOAD=l}
function abst(bv,X,ll){if(bv.box){const b=bv.box;let r=0;const d=[0,1,2].map(i=>X[i]-b[i]);for(const k of[3,6,9]){const l=Math.hypot(b[k],b[k+1],b[k+2])||1e-9,p=Math.abs((d[0]*b[k]+d[1]*b[k+1]+d[2]*b[k+2])/l);r+=Math.max(0,p-l)**2}return Math.sqrt(r)}
 if(bv.region){const [w,s,e,n]=bv.region;return Math.hypot(Math.max(w-ll[1],0,ll[1]-e)*WG[0]*Math.cos(ll[0]),Math.max(s-ll[0],0,ll[0]-n)*WG[0])}
 return Math.max(0,Math.hypot(X[0]-bv.sphere[0],X[1]-bv.sphere[1],X[2]-bv.sphere[2])-bv.sphere[3])}
async function kacheln(url,node,X,ll,out){if(abst(node.boundingVolume,X,ll)>R*1.45)return;
 for(const c of [node.content,...(node.contents||[])].filter(Boolean)){const u=new URL(c.uri||c.url,url).href;if(/\.json(\?|$)/.test(u))await kacheln(u,(await jget(u)).root,X,ll,out);else out.push(u)}
 for(const k of node.children||[])await kacheln(url,k,X,ll,out)}
// eine Kachel → Gebäude {hull, dach:[…xyz], wand:[…xyz], egid, max, art}; xyz = LV95 und m ü. M.
async function kachel(u){const buf=await(await fetch(u)).arrayBuffer(),dv=new DataView(buf),td=new TextDecoder();if(td.decode(new Uint8Array(buf,0,4))!=='b3dm')return[];
 const n=[12,16,20,24].map(o=>dv.getUint32(o,true)),js=(o,l)=>l?JSON.parse(td.decode(new Uint8Array(buf,o,l))):{};const ft=js(28,n[0]),bt=js(28+n[0]+n[1],n[2]),o=28+n[0]+n[1]+n[2]+n[3];
 const gl=await(await loader()).parseAsync(buf.slice(o),''),rtc=ft.RTC_CENTER||[0,0,0],B=new Map(),T=C.THREE,v=new T.Vector3();gl.scene.updateMatrixWorld(true);
 gl.scene.traverse(m=>{if(!m.isMesh)return;const g=m.geometry,p=g.attributes.position,b=g.attributes._batchid,ix=g.index,c=m.material.color,rot=c.r>.5&&c.g<.5&&c.g<c.r*.6,N=ix?ix.count:p.count;
  for(let k=0;k<N;k++){const i=ix?ix.getX(k):k,id=b?b.getX(i):0;let q=B.get(id);if(!q)B.set(id,q={dach:[],wand:[],id});v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
   // glTF y-oben → 3D-Kacheln z-oben, dann Kachelmitte (Double)
   const L=lvAusEcef(rtc[0]+v.x,rtc[1]-v.z,rtc[2]+v.y);(rot?q.dach:q.wand).push(L[0],L[1],L[2])}
  g.dispose()});
 const out=[];for(const q of B.values()){const mx=(bt.DACH_MAX||[])[q.id];let z=-1e9;for(const A of[q.dach,q.wand])for(let i=2;i<A.length;i+=3)z=Math.max(z,A[i]);
  const dz=isFinite(mx)&&mx>0?mx-z:null;out.push({...q,dz,egid:String((bt.EGID||[])[q.id]||''),art:(bt.OBJEKTART||[])[q.id]||'',uuid:(bt.UUID||[])[q.id]||'',h:(bt.GESAMTHOEHE||[])[q.id]})}
 // Kacheln haben verschiedene Höhenbezüge (0 oder 47.9 m daneben): fehlt DACH_MAX, gilt der Versatz der eigenen Kachel
 const dk=out.map(b=>b.dz).filter(v=>v!=null).sort((a,b)=>a-b);if(dk.length)out.forEach(b=>{if(b.dz==null)b.dz=dk[dk.length>>1]});
 return out}
async function ladeGebaeude(m){const z=(C.georef&&C.georef.wgs||C.geo.wgs)(m[0],m[1]),ll=[z[0]*Math.PI/180,z[1]*Math.PI/180],X=ecef(ll[0],ll[1],500),us=[];await kacheln(TILES,(await jget(TILES)).root,X,ll,us);
 const L=(await Promise.all(us.map(u=>kachel(u).catch(()=>[])))).flat(),dz=L.map(b=>b.dz).filter(v=>v!=null).sort((a,b)=>a-b),med=dz[dz.length>>1]??0,seen=new Set();
 return L.filter(b=>{if(b.uuid&&seen.has(b.uuid))return false;seen.add(b.uuid);const d=b.dz??med;let n=0,x=0,y=0;const P=[];for(const A of[b.dach,b.wand])for(let i=0;i<A.length;i+=3){A[i+2]+=d;x+=A[i];y+=A[i+1];n++;P.push([A[i],A[i+1]])}
  b.c=[x/n,y/n];if(Math.max(Math.abs(b.c[0]-m[0]),Math.abs(b.c[1]-m[1]))>R)return false;b.hull=C.hull2(P);return b.hull.length>2})}
async function ladeGelaende(m){const n=2*R/STEP+1,K=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j%2?n-1-i:i;K.push([m[0]-R+a*STEP,m[1]-R+j*STEP])}
 const j=await jget(PROFIL,{method:'POST',body:new URLSearchParams({geom:JSON.stringify({type:'LineString',coordinates:K}),sr:'2056',nb_points:'2',distinct_points:'true'})});if(!Array.isArray(j))return null;
 const Z=new Float32Array(n*n).fill(NaN);let ok=0;for(const o of j){const i=Math.round((+o.easting-m[0]+R)/STEP),k=Math.round((+o.northing-m[1]+R)/STEP),al=o.alts||{},z=+(al.DTM2??al.COMB);if(i>=0&&k>=0&&i<n&&k<n&&isFinite(z)){if(isNaN(Z[k*n+i]))ok++;Z[k*n+i]=z}}
 return ok===n*n?{n,Z,m}:null}
const orthoUrl=(m,px)=>`${WMS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=${m[0]-R},${m[1]-R},${m[0]+R},${m[1]+R}&WIDTH=${px}&HEIGHT=${px}&FORMAT=image/jpeg`;
async function ladeBild(m){const im=new Image();im.crossOrigin='anonymous';im.src=orthoUrl(m,OPX);await im.decode();return im.naturalWidth>100?im:null}
async function laden(force){const k=keyM();if(!k||ST.busy||(!force&&ST.key===k))return;ST.key=k;ST.busy=true;ST.fehl='';const m=mitte();
 try{const [g,t,b]=await Promise.all([ladeGebaeude(m).catch(e=>{ST.fehl='Gebäude: '+e.message;return[]}),ladeGelaende(m).catch(()=>null),ladeBild(m).catch(()=>null)]);
  if(k!==keyM())return;ST.m=m;ST.geb=g;ST.terr=t;ST.bild=b;if(ST.tex){ST.tex.dispose();ST.tex=null}
  if(g.length)C.say(`${g.length} Häuser der Umgebung mit echter Dachform geladen (swissBUILDINGS3D${b?', Gelände mit Luftbild':''}, © swisstopo).`)}
 finally{ST.busy=false}
 if(ST.geb.length||ST.terr)neu3()}
function neu3(){if(C.viewMode==='d3'||C.viewMode==='beide'){C.refresh(true)}}
// eigenes Haus und was es ersetzt (Grundriss überschneidet sich, oder das Gebäude am Adresspunkt) nicht als Nachbar zeichnen
function schneidet(A,B){if(A.some(p=>inPoly(p,B))||B.some(p=>inPoly(p,A))||inPoly(cen(A),B)||inPoly(cen(B),A))return true;const S=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(let i=0;i<A.length;i++)for(let j=0;j<B.length;j++){const a=A[i],b=A[(i+1)%A.length],c=B[j],d=B[(j+1)%B.length];if(S(a,b,c)*S(a,b,d)<0&&S(c,d,a)*S(c,d,b)<0)return true}return false}
function sichtbar(){const g=G(),own=C.GEL.footHull(),adr=g.adrLV;ST.weg=[];return ST.geb.filter(b=>{const Hl=b.hull.map(toLoc),w=(own.length>2&&schneidet(Hl,own))||(adr&&inPoly(adr,b.hull));if(w)ST.weg.push(b);b.loc=Hl;return!w})}
const an=()=>!!(ST.m&&ST.key===keyM()&&(ST.geb.length||ST.terr));
function deckt(poly){if(!an()||!ST.geb.length||!poly||poly.length<3)return false;const c=toLV(cen(poly));return ST.geb.some(b=>inPoly(c,b.hull)||poly.some(p=>inPoly(toLV(p),b.hull)))}

/* ---------- 3D ---------- */
let UW=null;const MAT={};
function textur(){if(ST.tex||!ST.bild)return ST.tex;const T=C.THREE,c=document.createElement('canvas');c.width=c.height=ST.bild.naturalWidth;const x=c.getContext('2d'),k=c.width/(2*R),px=q=>[(q[0]-ST.m[0]+R)*k,(R-(q[1]-ST.m[1]))*k];x.drawImage(ST.bild,0,0);
 // ersetzte Häuser liegen sonst als Dach auf der Wiese
 for(const b of ST.weg){x.fillStyle='#7d8f5c';x.beginPath();b.hull.forEach((q,i)=>{const p=px(q);i?x.lineTo(...p):x.moveTo(...p)});x.closePath();x.fill();x.lineWidth=k;x.strokeStyle='#7d8f5c';x.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;ST.wegN=ST.weg.map(b=>b.uuid).join();return ST.tex=t}
const uvLV=E=>[(E[0]-ST.m[0]+R)/(2*R),(E[1]-ST.m[1]+R)/(2*R)];
function bau(){const T=C.THREE,sc=C.scene;if(!T||!sc)return;{const d=sc.getObjectByName('deko');if(d)d.visible=true}if(UW){sc.remove(UW);UW.traverse(o=>{if(o.geometry)o.geometry.dispose()});UW=null}
 if(!an())return;
 const g=G(),L=sichtbar(),foto=!!(C.viz||(C.luftbild&&C.luftbild.an));if(ST.tex&&ST.wegN!==ST.weg.map(b=>b.uuid).join()){ST.tex.dispose();ST.tex=null}
 const tx=foto?textur():null,mm=(n,o)=>{const k=n+(tx?tx.uuid:'')+(C.viz?1:0);return MAT[k]||(MAT[k]=new T.MeshStandardMaterial({roughness:.95,metalness:0,side:T.DoubleSide,...o}))};
 UW=new T.Group();UW.name='umwelt';
 for(const art of['dach','wand']){const pos=[],uv=[];for(const b of L){const A=b[art];for(let i=0;i<A.length;i+=3){const q=toLoc([A[i],A[i+1]]),p=C.T3(q[0],q[1],A[i+2]-g.ref);pos.push(p.x,p.y,p.z);uv.push(...uvLV([A[i],A[i+1]]))}}
  if(!pos.length)continue;const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.computeVertexNormals();
  const m=new T.Mesh(ge,art==='dach'?mm('dach',tx?{map:tx}:{color:0xb9b0a6}):mm('wand',{color:0xe9e6df}));m.name='umw-'+art;m.castShadow=m.receiveShadow=true;UW.add(m)}
 const t=ST.terr;if(t&&g.tp&&(g.tp.gew||[]).length){const P=[...g.parz,...g.tp.gew,...C.GEL.footHull()],xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),bx=[Math.min(...xs)-3.5,Math.min(...ys)-3.5,Math.max(...xs)+3.5,Math.max(...ys)+3.5],ins=q=>q[0]>bx[0]&&q[0]<bx[2]&&q[1]>bx[1]&&q[1]<bx[3];
  const pos=[],uv=[],ix=[],inn=[];for(let j=0;j<t.n;j++)for(let i=0;i<t.n;i++){const E=[t.m[0]-R+i*STEP,t.m[1]-R+j*STEP],q=toLoc(E),I=ins(q),p=C.T3(q[0],q[1],t.Z[j*t.n+i]-g.ref-(I?.6:.05));inn.push(I);pos.push(p.x,p.y,p.z);uv.push(...uvLV(E))}
  for(let j=0;j<t.n-1;j++)for(let i=0;i<t.n-1;i++){const a=j*t.n+i,b=a+1,c=a+t.n,d=c+1;if(inn[a]&&inn[b]&&inn[c]&&inn[d])continue;ix.push(a,b,d,a,d,c)}
  const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(ix);ge.computeVertexNormals();
  const m=new T.Mesh(ge,mm('boden',tx?{map:tx}:{color:0xdfe8d2}));m.name='umw-boden';m.receiveShadow=true;UW.add(m);
  // Gelände der Parzelle (mod:gelaende) mit demselben Luftbild, die Strassenbänder darüber braucht es dann nicht
  if(tx){const TG=sc.getObjectByName('gelaende'),st=sc.getObjectByName('strassen');if(st)st.visible=false;if(TG&&TG.children[0]&&TG.children[0].geometry){const gg=TG.children[0].geometry,pp=gg.attributes.position,u=new Float32Array(pp.count*2);for(let i=0;i<pp.count;i++){const q=uvLV(toLV([pp.getX(i),-pp.getZ(i)]));u[2*i]=q[0];u[2*i+1]=q[1]}gg.setAttribute('uv',new T.BufferAttribute(u,2));TG.children[0].material=mm('boden',{map:tx})}}}
 // echte Umgebung da: erfundene Zierbäume und Kiesweg der Visualisierung weg, Dunst erst in der Ferne
 const deko=sc.getObjectByName('deko');if(deko)deko.visible=false;if(sc.fog){sc.fog.near=180;sc.fog.far=700}
 sc.add(UW);if(C.shadow3)C.shadow3()}
H.build3.push(bau);
// laden, sobald das 3D offen ist und das Projekt eine Lage hat (Lage gewechselt: neu)
const wach=()=>{if((C.viewMode==='d3'||C.viewMode==='beide')&&!ST.busy&&keyM()!==ST.key)setTimeout(laden,0)};H.refresh.push(wach);H.frame3.push(()=>{wach();return false});
C.umwelt={laden,deckt,an,lvAusEcef,lvAusWgs,ecef,toLoc,toLV,ST,R,bau,get GRP(){return UW},sichtbar,hoehe(E){const t=ST.terr;if(!t)return null;const x=(E[0]-t.m[0]+R)/STEP,y=(E[1]-t.m[1]+R)/STEP,i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=t.n-1||j>=t.n-1)return null;const f=x-i,h=y-j,Z=(a,b)=>t.Z[(j+b)*t.n+i+a];return(Z(0,0)*(1-f)+Z(1,0)*f)*(1-h)+(Z(0,1)*(1-f)+Z(1,1)*f)*h}};
