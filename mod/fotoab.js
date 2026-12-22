// mod:fotoab – eigenes Foto vom Bauplatz (Christian 22.12.2026: «Wenn wir ein Foto aus dieser Perspektive machen und dies mit
// reinziehen könnten, wäre der Genauigkeitsgrad viel höher»). Das Haus kommt genau an seinen Platz ins Foto, alles andere bleibt Foto.
//  1. Standort, Blickrichtung, Brennweite und Uhrzeit (Sonne) aus den Angaben im Foto (EXIF); fehlt der Standort, auf dem Luftbild antippen.
//  2. Ausrichten: gelb liegen die echten Kanten der Nachbarhäuser (mod/umwelt3d.js) über dem Foto. Eine Hausecke anfassen und auf dieselbe
//     Ecke im Foto ziehen; ab drei Ecken stimmt die Kamera meist. Ausgleichung (Levenberg-Marquardt) über Ort, Richtung, Neigung,
//     Kippung und Brennweite, die Angaben aus dem Foto zählen als Näherung mit.
//  3. Einsetzen: Haus mit Sonne nach Datum/Uhrzeit, Schatten auf dem Boden, verdeckt durch Gelände und Nachbarhäuser. Was sonst davor
//     steht (Bäume, Autos), malt man als Vordergrund an.
//  4. Exakt = genau dieses Bild. Stimmungsbild: die KI überarbeitet es, danach kommt ausserhalb des Hauses wieder das Originalfoto darüber
//     – die Nachbarhäuser können sich so nicht verändern.
// Foto und Ausrichtung bleiben im Browser (IndexedDB bzcad-foto), nicht im Projekt.
const C=window.CAD,H=C.HOOKS,T=C.THREE;
const $=s=>document.querySelector(s),RAD=Math.PI/180;
const F={bild:null,name:'',W:0,H:0,ex:{},cam:null,p:null,p0:null,sig:null,pins:[],vg:null,mal:0,rad:26,z:1,ox:0,oy:0,linien:true,haus:true,hell:1,art:'exakt',lc:null,hc:null,aus:null};
const g=()=>C.GEL.G(),U=()=>C.umwelt;

/* ---------- EXIF ---------- */
export function exif(buf){const d=new DataView(buf),o={};if(d.byteLength<12||d.getUint16(0)!==0xffd8)return o;let p=2;
 while(p+4<d.byteLength){const m=d.getUint16(p),l=d.getUint16(p+2);if((m&0xff00)!==0xff00||m===0xffda)break;
  if(m===0xffe1&&d.getUint32(p+4)===0x45786966){const t=p+10,le=d.getUint16(t)===0x4949,u2=a=>d.getUint16(a,le),u4=a=>d.getUint32(a,le);
   const lies=(ifd,f)=>{if(ifd+2>d.byteLength)return;const n=u2(ifd);for(let i=0;i<n;i++){const e=ifd+2+i*12;if(e+12>d.byteLength)return;const ty=u2(e+2),c=u4(e+4),sz=[0,1,1,2,4,8,1,1,2,4,8][ty]||1,a=sz*c>4?t+u4(e+8):e+8;
     const w=k=>ty===3?u2(a+2*k):ty===5||ty===10?u4(a+8*k)/(u4(a+8*k+4)||1):ty===2||ty===1||ty===7?d.getUint8(a+k):u4(a+4*k);if(a+sz*c<=d.byteLength)f(u2(e),w,c,ty)}};
   const str=(w,c)=>{let s='';for(let i=0;i<c;i++){const x=w(i);if(x)s+=String.fromCharCode(x)}return s};let ex=0,gp=0;
   try{lies(t+u4(t+4),(k,w,c)=>{if(k===0x8769)ex=w(0);if(k===0x8825)gp=w(0);if(k===0x132&&!o.zeit)o.zeit=str(w,c)});
    if(ex)lies(t+ex,(k,w,c)=>{if(k===0x9003)o.zeit=str(w,c);if(k===0xa405)o.f35=w(0)});
    if(gp){const q={};lies(t+gp,(k,w,c)=>{if(k===1||k===3)q[k]=str(w,c);if(k===2||k===4)q[k]=w(0)+w(1)/60+w(2)/3600;if(k===17)o.richtung=w(0)});if(isFinite(q[2])&&isFinite(q[4])&&(q[2]||q[4])){o.lat=q[1]==='S'?-q[2]:q[2];o.lon=q[3]==='W'?-q[4]:q[4]}}}catch(e){}
   break}p+=2+l}return o}

/* ---------- Kamera: p = [x, y, z] Modell (m), Richtung, Neigung, Kippung (rad), ln(f/Bildhöhe) ---------- */
function setz(c,p,asp){c.position.set(p[0],p[2],-p[1]);c.rotation.set(p[4],-p[3],p[5],'YXZ');c.fov=2*Math.atan(.5/Math.exp(p[6]))/RAD;c.aspect=asp;c.near=.3;c.far=1500;c.updateProjectionMatrix();c.updateMatrixWorld()}
const v3=new T.Vector3();
const proj=(c,q)=>{v3.set(q[0],q[2],-q[1]).project(c);return[(v3.x+1)/2*F.W,(1-v3.y)/2*F.H,v3.z]};
export function ausgleichen(p0,sig,pins,W,H2,start){const c=new T.PerspectiveCamera(),asp=W/H2,px=Math.max(W,H2)/1000*2,n=7;
 const res=p=>{setz(c,p,asp);const r=[];for(const k of pins){v3.set(k.q[0],k.q[2],-k.q[1]);const hint=v3.clone().applyMatrix4(c.matrixWorldInverse).z>-.1;v3.project(c);r.push(hint?1e3:((v3.x+1)/2*W-k.b[0])/px,hint?1e3:((1-v3.y)/2*H2-k.b[1])/px)}for(let i=0;i<n;i++)r.push((p[i]-p0[i])/sig[i]);return r};
 const sum=r=>r.reduce((s,v)=>s+v*v,0);let p=(start||p0).slice(),r=res(p),e=sum(r),mu=1e-3;
 for(let it=0;it<80;it++){const J=[];for(let i=0;i<n;i++){const h=sig[i]*1e-4,q=p.slice();q[i]+=h;const s=res(q);J.push(s.map((v,k)=>(v-r[k])/h))}
  const A=[],b=[];for(let i=0;i<n;i++){A.push([]);for(let j=0;j<n;j++)A[i].push(J[i].reduce((s,v,k)=>s+v*J[j][k],0));b.push(-J[i].reduce((s,v,k)=>s+v*r[k],0))}
  let besser=false;for(let t=0;t<8&&!besser;t++){const M=A.map((z,i)=>[...z.map((v,j)=>i===j?v*(1+mu):v),b[i]]);for(let i=0;i<n;i++){let m=i;for(let k=i+1;k<n;k++)if(Math.abs(M[k][i])>Math.abs(M[m][i]))m=k;[M[i],M[m]]=[M[m],M[i]];for(let k=i+1;k<n;k++){const f=M[k][i]/M[i][i];for(let j=i;j<=n;j++)M[k][j]-=f*M[i][j]}}
   const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let j=i+1;j<n;j++)s-=M[i][j]*x[j];x[i]=s/M[i][i]}
   const q=p.map((v,i)=>v+x[i]),s=res(q),e2=sum(s);if(e2<e){const d=e-e2;p=q;r=s;e=e2;mu=Math.max(1e-9,mu/5);besser=true;if(d<1e-9*e2)it=99}else mu*=6}
  if(!besser)break}
 return{p,e,abw:pins.map((k,i)=>Math.hypot(r[2*i],r[2*i+1])*px)}}
// Mit wenigen Ecken gibt es mehrere Standorte, die fast gleich gut passen: von mehreren Seiten her suchen und die beste Lösung nehmen
function loese(){const A=[F.p,F.p0];if(F.pins.length>2)for(const [x,y] of[[1,0],[-1,0],[0,1],[0,-1]]){const q=F.p0.slice();q[0]+=x*F.sig[0]*1.5;q[1]+=y*F.sig[1]*1.5;A.push(q)}
 const b=A.map(a=>ausgleichen(F.p0,F.sig,F.pins,F.W,F.H,a)).reduce((m,r)=>r.e<m.e?r:m);F.p=b.p;F.pins.forEach((k,i)=>k.abw=b.abw[i])}

// Wie genau steht das eigene Haus im Bild? Fortpflanzung der Klickgenauigkeit (0.2 % der Bildbreite) auf die Ecken des Hauses. Drei Ecken
// nahe beieinander passen immer perfekt und sagen doch wenig, darum reicht die Abweichung an den Ecken allein nicht.
export function streuung(p,sig,pins,Q,W,H2){const c=new T.PerspectiveCamera(),asp=W/H2,ab=(q,L)=>{setz(c,q,asp);return L.flatMap(k=>{v3.set(k[0],k[2],-k[1]).project(c);return[(v3.x+1)/2*W,(1-v3.y)/2*H2]})},n=7,e=.002*W;
 const jac=L=>{const a=ab(p,L);return sig.map((s,i)=>{const q=p.slice(),h=s*1e-3;q[i]+=h;return ab(q,L).map((v,k)=>(v-a[k])/h)})},J=jac(pins.map(k=>k.q)),G=jac(Q),A=[];
 for(let i=0;i<n;i++){A.push([]);for(let j=0;j<n;j++)A[i].push(J[i].reduce((t,v,k)=>t+v*J[j][k],0)/e/e+(i===j?1/sig[i]**2:0))}
 // A·X = G lösen (skaliert), Varianz je Bildkoordinate = Gᵀ·X
 const M=A.map((z,i)=>[...z.map((v,j)=>v*sig[i]*sig[j]),...G[i].map(v=>v*sig[i])]),m=M[0].length;for(let i=0;i<n;i++){let b=i;for(let k=i+1;k<n;k++)if(Math.abs(M[k][i])>Math.abs(M[b][i]))b=k;[M[i],M[b]]=[M[b],M[i]];for(let k=0;k<n;k++)if(k!==i){const f=M[k][i]/M[i][i];for(let j=i;j<m;j++)M[k][j]-=f*M[i][j]}}
 let x=0;for(let k=0;k<G[0].length;k++){let v=0;for(let i=0;i<n;i++)v+=G[i][k]*sig[i]*M[i][n+k]/M[i][i];x=Math.max(x,Math.sqrt(Math.max(0,v)))}return x}
const hausEcken=()=>{const L=[];for(const q of C.GEL.footHull())for(const z of[0,6])L.push([q[0],q[1],z]);return L};

/* ---------- Foto laden ---------- */
const IDB=()=>new Promise((q,x)=>{const r=indexedDB.open('bzcad-foto',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>q(r.result);r.onerror=()=>x(r.error)});
const key=()=>{const o=g().o||[0,0];return(C.pkGet().projnr||'')+'|'+Math.round(o[0]/50)+'|'+Math.round(o[1]/50)};
async function merken(){if(!F.blob)return;try{const L=q=>[...U().toLV(q),q[2]+g().ref],d=await IDB();const vg=F.vg&&F.vgAn?await C.vis.png(F.vg):null;d.transaction('f','readwrite').objectStore('f').put({blob:F.blob,name:F.name,p:[...L(F.p),F.p[3]-(+g().rot||0)*RAD,...F.p.slice(4)],p0:[...L(F.p0),F.p0[3]-(+g().rot||0)*RAD,...F.p0.slice(4)],sig:F.sig,pins:F.pins.map(k=>({q:L(k.q),b:k.b})),vg,hell:F.hell},key())}catch(e){}}
async function holen(){try{const d=await IDB();return await new Promise(q=>{const r=d.transaction('f').objectStore('f').get(key());r.onsuccess=()=>q(r.result);r.onerror=()=>q(null)})}catch(e){return null}}
const boden=q=>{const h=U().hoehe(U().toLV(q));return(h!=null?h-g().ref:C.GEL.tMass(q))};
async function laden(blob,name,alt){let bm;try{bm=await createImageBitmap(blob)}catch(e){meld('Dieses Bild lässt sich nicht lesen. JPG, PNG oder WebP wählen (iPhone: «Maximale Kompatibilität»).',1);return false}
 // auf ein Seitenverhältnis bringen, das die Bildmaschinen kennen (Handyfotos passen fast immer schon); mittig beschneiden, damit die Bildmitte bleibt
 const f=C.vis.form(bm.width/bm.height),a=f[0]/f[1];let w=bm.width,h=bm.height;if(w/h>a)w=h*a;else h=w/a;const k=Math.min(1,2400/Math.max(w,h)),c=document.createElement('canvas');F.W=c.width=Math.round(w*k);F.H=c.height=Math.round(h*k);
 c.getContext('2d').drawImage(bm,(bm.width-w)/2,(bm.height-h)/2,w,h,0,0,F.W,F.H);F.bild=c;F.blob=blob;F.name=name||'Foto';F.z=1;F.ox=F.oy=0;F.aus=null;F.pins=[];F.vg=null;F.vgAn=false;F.mal=0;
 const ex=F.ex=exif(await blob.arrayBuffer()),G=g(),rot=(+G.rot||0)*RAD;
 // Brennweite: 35-mm-Angabe gilt für die Bilddiagonale; ohne Angabe Handy-Weitwinkel 26 mm
 const dia=Math.hypot(bm.width,bm.height)*k,fh=(ex.f35||26)/43.27*dia/F.H;let pos=null,ri=null;
 if(ex.lat!=null){const E=U().lvAusWgs(ex.lat,ex.lon),q=U().toLoc(E);if(Math.hypot(...q)<U().R)pos=q;else meld('Das Foto wurde laut seinen Angaben nicht beim Projekt aufgenommen. Standort auf dem Luftbild antippen.',1)}
 if(ex.richtung!=null)ri=ex.richtung*RAD+rot;F.gps=!!pos;const Hh=C.GEL.footHull(),m=Hh.length?Hh.reduce((s,q)=>[s[0]+q[0]/Hh.length,s[1]+q[1]/Hh.length],[0,0]):[0,0];
 if(!pos){const d=C.cam.position,v=[d.x-m[0],-d.z-m[1]],l=Math.hypot(...v)||1,r=Math.min(Math.max(l,18),45);pos=[m[0]+v[0]/l*r,m[1]+v[1]/l*r]}
 if(ri==null)ri=Math.atan2(m[0]-pos[0],m[1]-pos[1]);
 F.p0=[pos[0],pos[1],boden(pos)+1.6,ri,0,0,Math.log(fh)];F.sig=[F.gps?6:25,F.gps?6:25,.7,ex.richtung!=null?.35:.8,.25,.03,ex.f35?.04:.25];F.p=F.p0.slice();
 if(alt){const L=q=>[...U().toLoc(q),q[2]-G.ref],r=p=>[...L(p),p[3]+rot,...p.slice(4)];F.p=r(alt.p);F.p0=r(alt.p0);F.sig=alt.sig;F.pins=alt.pins.map(q=>({q:L(q.q),b:q.b}));F.hell=alt.hell||1;if(F.pins.length)loese();if(alt.vg){vgCanvas();F.vg.getContext('2d').drawImage(await createImageBitmap(alt.vg),0,0);F.vgAn=true}}
 // Sonne wie auf dem Foto
 const t=String(ex.zeit||'').match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/);if(t){const r=C.render.cfg();r.datum=t[2]+'-'+t[3];r.std=+t[4]+t[5]/60;C.render.licht();F.sonne=`${+t[3]}.${+t[2]}.${t[1]}, ${t[4]}:${t[5]} Uhr`}else F.sonne='';
 if(!alt)merken();return true}

/* ---------- Linien der Nachbarhäuser und des eigenen Hauses ---------- */
let LG=null;
function linien(){if(LG){C.scene.remove(LG);LG.traverse(o=>o.geometry&&o.geometry.dispose())}LG=new T.Group();LG.name='fotolinien';const w=[],n=[];const GR=U().GRP,add=(m,farb)=>{const e=new T.LineSegments(new T.BufferGeometry().setFromPoints(kanten(m.geometry).map(q=>new T.Vector3(...q))),new T.LineBasicMaterial({color:farb,fog:false,toneMapped:false,depthFunc:T.LessEqualDepth}));e.userData.fotolinie=1;LG.add(e)};
 if(GR)GR.children.forEach(m=>{if(m.name!=='umw-boden')add(m,0xffd400)});
 const P=g().parz;if(P&&P.length>2){const L=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],l=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));for(let k=0;k<l;k++)for(const t of[k/l,(k+1)/l]){const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];L.push(C.T3(q[0],q[1],C.GEL.tMass(q)+.08))}});const e=new T.LineSegments(new T.BufferGeometry().setFromPoints(L),new T.LineBasicMaterial({color:0xff5040,fog:false,toneMapped:false}));e.userData.fotolinie=1;LG.add(e)}
 LG.visible=false;C.scene.add(LG);
 // Ecken zum Anfassen: Dach- und Gebäudeecken, je einmal
 const S=new Map();if(GR)GR.children.forEach(m=>{if(m.name==='umw-boden')return;for(const v of kanten(m.geometry)){const q=[v[0],-v[2],v[1]],k=q.map(v=>Math.round(v*20)).join();if(!S.has(k))S.set(k,q)}});
 // die Modelle reichen unter den Boden: solche Ecken sieht man im Foto nie
 F.ecken=[...S.values()].filter(q=>q[2]>boden(q)-.05)}
// Kanten eines Hauses ohne die Hilfslinien der Dreiecke. EdgesGeometry reicht nicht: die Dreiecke von swisstopo laufen nicht alle
// gleich herum und kommen teils doppelt vor, dann zeichnet sie auch die Diagonalen der Wände.
export function kanten(ge){const p=ge.attributes.position,ix=ge.index,M=new Map(),V=[],E=new Map(),F=new Set(),n=ix?ix.count:p.count;
 const id=i=>{const q=[p.getX(i),p.getY(i),p.getZ(i)],k=q.map(v=>Math.round(v*50)).join();let m=M.get(k);if(m==null){M.set(k,m=V.length);V.push(q)}return m};
 for(let t=0;t+2<n;t+=3){const a=[0,1,2].map(k=>id(ix?ix.getX(t+k):t+k));if(a[0]===a[1]||a[1]===a[2]||a[0]===a[2])continue;const fk=[...a].sort((x,y)=>x-y).join();if(F.has(fk))continue;F.add(fk);
  const [A,B,D]=a.map(k=>V[k]),u=B.map((v,k)=>v-A[k]),w=D.map((v,k)=>v-A[k]),N=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...N);if(l<1e-6)continue;
  for(const [x,y] of[[a[0],a[1]],[a[1],a[2]],[a[2],a[0]]]){const k=x<y?x+'_'+y:y+'_'+x;let e=E.get(k);if(!e)E.set(k,e=[x,y]);e.push(N.map(v=>v/l))}}
 const o=[];for(const [x,y,n0,...r] of E.values())if(!r.length||r.some(q=>Math.abs(q[0]*n0[0]+q[1]*n0[1]+q[2]*n0[2])<.93))o.push(V[x],V[y]);return o}
const RC=new T.Raycaster();
function sichtbar(q){const a=F.cam.position,b=new T.Vector3(q[0],q[2],-q[1]),d=b.clone().sub(a),l=d.length();RC.set(a,d.normalize());RC.far=l-.25;const M=U().GRP?U().GRP.children:[];return!RC.intersectObjects(M).length}

/* ---------- Bilder ---------- */
function rechne(){setz(F.cam,F.p,F.W/F.H);const k=Math.min(1,1400/Math.max(F.W,F.H)),w=Math.round(F.W*k),h=Math.round(F.H*k);
 if(LG)LG.visible=true;F.lc=strichbild(C.vis.durchgang(F.cam,w,h,'linien',{linien:1,foto:1}));if(LG)LG.visible=false;F.hc=F.haus?hausEbenen(w,h):null}
// Linien auf schwarzem Grund → durchsichtig, mit dunklem Rand, damit sie auch auf hellem Himmel und hellen Fassaden zu sehen sind
function strichbild(q){const w=q.width,h=q.height,a=q.getContext('2d').getImageData(0,0,w,h),d=a.data,s=lw(w,h),b=s.getContext('2d').createImageData(w,h);for(let i=0;i<d.length;i+=4){const v=Math.max(d[i],d[i+1],d[i+2]);if(v){d[i]=d[i]/v*255;d[i+1]=d[i+1]/v*255;d[i+2]=d[i+2]/v*255}d[i+3]=v;b.data[i+3]=v*.55}
 s.getContext('2d').putImageData(b,0,0);q.getContext('2d').putImageData(a,0,0);const o=lw(w,h),x=o.getContext('2d');for(const [m,n] of[[2,0],[-2,0],[0,2],[0,-2]])x.drawImage(s,m,n);for(const [m,n] of[[0,0],[1,0],[0,1]])x.drawImage(q,m,n);return o}
function hausEbenen(w,h){return{farbe:C.vis.durchgang(F.cam,w,h,'farbe',{foto:1}),maske:C.vis.durchgang(F.cam,w,h,'maske',{foto:1}),schatten:C.vis.durchgang(F.cam,w,h,'schatten',{foto:1})}}
const lw=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// Foto × Schatten, dann Haus über die Maske, dann Vordergrund wieder aus dem Foto
function einsetzen(E,w,h){const c=lw(w,h),x=c.getContext('2d');x.drawImage(F.bild,0,0,w,h);const foto=x.getImageData(0,0,w,h),o=foto.data,fa=C.vis.daten(E.farbe),ma=C.vis.daten(E.maske),sa=C.vis.daten(E.schatten);let vg=null;if(F.vg&&F.vgAn){const v=lw(w,h);v.getContext('2d').drawImage(F.vg,0,0,w,h);vg=C.vis.daten(v)}
 const sch=weich(sa,w,h);
 for(let i=0;i<w*h;i++){const j=4*i,f=vg?1-vg[j+3]/255:1;if(f<=0)continue;const m=ma[j]/255,s=m>.99?1:sch[i];if(m===0&&s>.995)continue;for(let k=0;k<3;k++){const v=o[j+k]*s*(1-m)+Math.min(255,fa[j+k]*F.hell);o[j+k]=o[j+k]*(1-f)+v*f}}
 x.putImageData(foto,0,0);return c}
function weich(sa,w,h){const a=new Float32Array(w*h),b=new Float32Array(w*h),r=Math.max(1,Math.round(w/900));for(let i=0;i<w*h;i++)a[i]=sa[4*i]/255;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let d=-r;d<=r;d++){const q=x+d;if(q>=0&&q<w){s+=a[y*w+q];n++}}b[y*w+x]=s/n}for(let x=0;x<w;x++)for(let y=0;y<h;y++){let s=0,n=0;for(let d=-r;d<=r;d++){const q=y+d;if(q>=0&&q<h){s+=b[q*w+x];n++}}a[y*w+x]=s/n}return a}
function vgCanvas(){if(!F.vg)F.vg=lw(F.W,F.H);return F.vg}
function montage(){setz(F.cam,F.p,F.W/F.H);const c=einsetzen(hausEbenen(F.W,F.H),F.W,F.H);return c}
// für die KI: Einsetzbild und Karte in 1536, dazu wie das Ergebnis wieder ins Foto kommt
async function fuerKI(){const [w,h]=C.vis.masse(F.W/F.H,1536);setz(F.cam,F.p,F.W/F.H);const gross=montage(),E=hausEbenen(w,h),bild=einsetzen(E,w,h),K=C.vis.karte(F.cam,w,h,{foto:1});K.ref=C.vis.daten(bild);
 if(F.vg&&F.vgAn){const v=lw(w,h);v.getContext('2d').drawImage(F.vg,0,0,w,h);const d=C.vis.daten(v);for(let i=0;i<w*h;i++)if(d[4*i+3]>40)K.kat[i]=0}
 for(let i=0;i<w*h;i++)if(K.kat[i]===5||K.kat[i]===6)K.kat[i]=7;// Nachbarhäuser sind Foto: nichts zu prüfen
 return{bild,karte:K,blob:await C.vis.png(bild),vorgabe:await C.vis.png(C.vis.vorgabe(K)),vorher:await C.vis.png(gross),foto:true,
  async zurueck(blob){const b=await createImageBitmap(blob);if(Math.abs(b.width/b.height/(F.W/F.H)-1)>.02)return null;
   // Bereich, in dem das KI-Bild gilt: Haus und sein Schatten, etwas grösser, weicher Rand; sonst Originalfoto
   const m=lw(w,h),x=m.getContext('2d'),im=x.createImageData(w,h),ma=C.vis.daten(E.maske),sa=C.vis.daten(E.schatten);for(let i=0;i<w*h;i++)if(ma[4*i]>20||sa[4*i]<235){im.data[4*i+3]=255}x.putImageData(im,0,0);
   const r=Math.round(w/190),q=lw(F.W,F.H),y=q.getContext('2d');y.filter=`blur(${Math.round(r*F.W/w/2)}px)`;for(const [dx,dy] of[[0,0],[r,0],[-r,0],[0,r],[0,-r]])y.drawImage(m,dx*F.W/w,dy*F.W/w,F.W,F.H);y.filter='none';
   if(F.vg&&F.vgAn){y.globalCompositeOperation='destination-out';y.drawImage(F.vg,0,0)}y.globalCompositeOperation='source-in';y.drawImage(b,0,0,F.W,F.H);
   const o=lw(F.W,F.H),z=o.getContext('2d');z.drawImage(F.bild,0,0);z.drawImage(q,0,0);return C.vis.png(o)}}}

/* ---------- Oberfläche ---------- */
const CSS=`#fab{position:fixed;inset:0;z-index:8500;background:#22262b;display:none;font-size:13px}#fab.on{display:flex}#fab .bh{flex:1;position:relative;overflow:hidden;touch-action:none}#fab canvas.bild{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
#fab .sp{flex:none;box-sizing:border-box;width:320px;background:#fff;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px}#fab h4{margin:0;font-size:14px;display:flex;justify-content:space-between;align-items:center}#fab .st{border-top:1px solid #e3e6ea;padding-top:9px}#fab .st>b{display:block;margin-bottom:3px}#fab p{margin:0 0 5px;color:#444;line-height:1.4}
#fab .r{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin:4px 0}#fab .ib.on{background:#1f4e79;color:#fff;border-color:#1f4e79}#fab .x{border:0;background:none;font-size:18px;cursor:pointer;color:#555}#fab .lee{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#fff;text-align:center;padding:20px}#fab .lee.zieh{outline:3px dashed #ffd400;outline-offset:-14px}
#fab .kar{width:100%;height:auto;aspect-ratio:1;border-radius:6px;cursor:crosshair;touch-action:none;display:block}#fab .m{position:absolute;left:12px;bottom:12px;background:rgba(255,255,255,.94);border-radius:6px;padding:7px 10px;max-width:70%}#fab .m.err{color:#b00020}#fab .pri{background:#1f4e79;color:#fff;border-color:#1f4e79}
@media(max-width:760px){#fab{flex-direction:column}#fab.on .sp{width:100%;max-height:44vh}}`;
function dom(){let d=$('#fab');if(d)return d;const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);d=document.createElement('div');d.id='fab';d.innerHTML='<div class="bh"><canvas class="bild"></canvas><div class="lee"></div><div class="m" id="fabM" style="display:none"></div></div><div class="sp"></div>';document.body.appendChild(d);
 const cv=d.querySelector('canvas.bild');for(const t of['pointerdown','pointermove','pointerup','pointercancel'])cv.addEventListener(t,zeiger);cv.addEventListener('wheel',rad,{passive:false});cv.addEventListener('contextmenu',e=>e.preventDefault());
 d.addEventListener('keydown',e=>e.stopPropagation());d.addEventListener('click',klick);d.addEventListener('input',eingabe);
 for(const t of['dragenter','dragover'])d.addEventListener(t,e=>{e.preventDefault();e.stopPropagation();d.querySelector('.lee').classList.add('zieh')});d.addEventListener('dragleave',()=>d.querySelector('.lee').classList.remove('zieh'));
 d.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();d.querySelector('.lee').classList.remove('zieh');const f=e.dataTransfer.files[0];if(f)nimm(f)});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&d.classList.contains('on')&&!($('#bzKiDlg')&&$('#bzKiDlg').style.display==='flex')){e.stopImmediatePropagation();zu()}},true);
 new ResizeObserver(()=>d.classList.contains('on')&&mal()).observe(d.querySelector('.bh'));return d}
let mt=0;function meld(t,err){const m=$('#fabM');if(!m)return;m.textContent=t||'';m.style.display=t?'':'none';m.className='m'+(err?' err':'');clearTimeout(mt);if(t&&!err)mt=setTimeout(()=>meld(''),7000)}
async function oeffnen(){if(!g().o){C.say('Eigenes Foto: zuerst die Parzelle laden, damit das Haus seinen Platz hat.');return}
 const d=dom();d.classList.add('on');F.cam=F.cam||new T.PerspectiveCamera();if(!F.bild)leer('Umgebung wird geladen …');
 if(!C.viz)await C.setViz(true);if(C.sel){C.sel=null;C.refresh(true)}if(!U().an()){await U().laden(true);for(let i=0;i<60&&U().ST.busy;i++)await new Promise(q=>setTimeout(q,250));U().bau()}
 C.vis.V.still=true;
 if(F.bild&&F.key!==key()){F.bild=null;F.pins=[]}F.key=key();linien();
 if(!F.bild){const a=await holen();if(a)await laden(a.blob,a.name,a)}
 if(!U().ST.geb.length)meld('Die Nachbarhäuser von swisstopo sind nicht geladen (kein Netz?). Ohne sie gibt es keine Ecken zum Ausrichten.',1);
 if(F.bild)neu();else leer()}
function zu(){const d=$('#fab');if(d)d.classList.remove('on');if(LG){C.scene.remove(LG);LG=null}F.mal=0;if(C.vis.V.still){C.vis.V.still=false;C.vis.zurueck()}}
function leer(t){const d=dom();d.querySelector('.lee').style.display='flex';d.querySelector('.lee').innerHTML=t?`<b>${t}</b>`:`<b style="font-size:17px">Foto vom Bauplatz hierher ziehen</b><span>Am besten mit dem Handy quer, vom Trottoir aus, mit zwei oder drei Nachbarhäusern im Bild.<br>Standort (GPS) der Kamera eingeschaltet lassen.</span><button class="ib pri" data-fa="wahl">Foto wählen …</button>`;d.querySelector('.sp').innerHTML=`<h4>Eigenes Foto<button class="x" data-fa="zu" title="Schliessen (Esc)">×</button></h4><p>Dein Haus wird genau an seinen Platz ins Foto gesetzt. Alles andere bleibt das Foto.</p>`;const x=d.querySelector('canvas.bild').getContext('2d');x.clearRect(0,0,9999,9999)}
async function nimm(f){leer('Foto wird gelesen …');if(await laden(f,f.name))neu();else if(F.bild)neu();else{const m=$('#fabM').textContent;leer();meld(m,1)}}
function neu(){dom().querySelector('.lee').style.display='none';rechne();seite();mal()}
function guete(){const n=F.pins.length;if(!n)return['','Noch keine Ecke gesetzt.'];const a=Math.max(...F.pins.map(k=>k.abw||0))/F.W*100;if(n<3)return['#8a6100',`${n} von mindestens 3 Ecken gesetzt.`];const Q=hausEcken(),u=Q.length?streuung(F.p,F.sig,F.pins,Q,F.W,F.H)/F.W*100:0;F.unsicher=u;
 if(a>=1.2)return['#b00020',`Passt nicht (${a.toFixed(1)} % der Bildbreite). Eine Ecke sitzt am falschen Ort: rote Ecke antippen, um sie zu entfernen.`];
 // gleiche Unsicherheit in Zentimetern am Haus, das sagt mehr als Prozente
 const m=Q.length?Q.reduce((t,q)=>[t[0]+q[0]/Q.length,t[1]+q[1]/Q.length],[0,0]):F.p,cm=Math.max(5,Math.round(u/100*F.W/(Math.exp(F.p[6])*F.H)*Math.hypot(m[0]-F.p[0],m[1]-F.p[1])*20)*5);
 if(u>1.6)return['#8a6100',`${n} Ecken. Lage deines Hauses noch unsicher (±${cm} cm). Noch eine Ecke setzen, am besten an einem Haus, das nahe steht, oder auf der anderen Bildseite.`];
 return a<.5?['#1b7a34',`${n} Ecken, passt. Dein Haus steht auf rund ±${cm} cm genau.`]:['#8a6100',`${n} Ecken, passt ungefähr (${a.toFixed(1)} % der Bildbreite). Rote Ecke nochmals genauer setzen.`]}
function seite(){const s=dom().querySelector('.sp'),q=guete(),b=(k,n,on,t='')=>`<button class="ib${on?' on':''}" data-fa="${k}" title="${t}">${n}</button>`;const top=s.scrollTop;
 s.innerHTML=`<h4>Eigenes Foto<button class="x" data-fa="zu" title="Schliessen (Esc)">×</button></h4>
 <div class="r" style="margin:0"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${C.esc(F.name)}</span>${b('wahl','Anderes Foto …')}</div>
 <div class="st"><b>1. Standort</b><p>${F.gps?'Aus dem Foto übernommen.':'Das Foto hat keinen Standort. Auf dem Luftbild antippen, wo du gestanden bist.'} Punkt ziehen: verschieben, Pfeil ziehen: Blickrichtung.</p><canvas class="kar" width="544" height="544"></canvas></div>
 <div class="st"><b>2. Ausrichten</b><p>Eine gelbe Hausecke anfassen und auf dieselbe Ecke im Foto ziehen. Mit 3 bis 5 Ecken stimmt es. Mausrad vergrössert.</p><p id="fabG" style="color:${q[0]};font-weight:600">${q[1]}</p><div class="r">${b('lin','Linien',F.linien,'Kanten der Nachbarhäuser und Parzellengrenze zeigen')}${b('haus','Haus',F.haus,'Eigenes Haus im Foto zeigen')}${F.pins.length?b('reset','Von vorne'):''}</div></div>
 <div class="st"><b>3. Davor stehende Bäume, Autos</b><p>Anmalen, was im Foto vor dem Haus steht.</p><div class="r">${b('mal','Malen',F.mal===1)}${b('rad','Radieren',F.mal===2)}<input type="range" data-fi="rad" min="6" max="90" value="${F.rad}" style="width:90px" title="Pinselgrösse"></div></div>
 <div class="st"><b>4. Bild</b>${F.sonne?`<p>Sonne wie auf dem Foto: ${F.sonne}.</p>`:'<p>Das Foto hat keine Uhrzeit: Sonne unter Visualisierung einstellen.</p>'}<div class="r"><label>Haus heller/dunkler</label><input type="range" data-fi="hell" min="0.5" max="1.5" step="0.02" value="${F.hell}" style="width:110px"></div>
 <div class="r">${b('art:exakt','Exakt (Modell)',F.art==='exakt')}${b('art:ki','Stimmungsbild (KI)',F.art==='ki')}</div>
 ${F.art==='ki'?`<input type="text" data-fi="satz" placeholder="Wunsch, z. B. verputzt mit Besenstrich" value="${C.esc(F.satz??((($('#st_vp')||{}).value)||''))}" style="width:100%;box-sizing:border-box;padding:4px 6px"><p style="margin-top:4px">Die KI überarbeitet nur das Haus. Die Umgebung bleibt dein Foto.</p>`:''}
 <div class="r">${F.art==='ki'?`<button class="ib pri" data-fa="ki">Stimmungsbild erstellen</button>`:`<button class="ib pri" data-fa="png">Bild speichern (PNG)</button>`}</div></div>`;s.scrollTop=top;
 const k=s.querySelector('.kar');for(const t of['pointerdown','pointermove','pointerup'])k.addEventListener(t,karte);karteMal()}
/* Luftbild mit Standort und Blickrichtung, 120 m breit */
const KB=120;const kMitte=()=>{const P=g().parz;return P&&P.length>2?P.reduce((s,q)=>[s[0]+q[0]/P.length,s[1]+q[1]/P.length],[0,0]):[0,0]};
function kPx(q){const m=U().toLV(kMitte()),E=U().toLV(q);return[(E[0]-m[0]+KB/2)/KB*544,(m[1]+KB/2-E[1])/KB*544]}
function karteMal(){const c=$('#fab .kar');if(!c)return;const x=c.getContext('2d'),S=U().ST,m=U().toLV(kMitte());x.fillStyle='#dfe8d2';x.fillRect(0,0,544,544);
 if(S.bild){const k=S.bild.naturalWidth/(2*U().R);x.drawImage(S.bild,(m[0]-KB/2-S.m[0]+U().R)*k,(S.m[1]+U().R-m[1]-KB/2)*k,KB*k,KB*k,0,0,544,544)}
 const poly=(P,f,s,w)=>{x.beginPath();P.forEach((q,i)=>{const a=kPx(q);i?x.lineTo(...a):x.moveTo(...a)});x.closePath();if(f){x.fillStyle=f;x.fill()}x.strokeStyle=s;x.lineWidth=w;x.stroke()};
 for(const b of S.geb)if(b.loc)poly(b.loc,'','#ffd400',2);if(g().parz.length>2)poly(g().parz,'','#ff5040',3);const Hh=C.GEL.footHull();if(Hh.length>2)poly(Hh,'rgba(31,78,121,.75)','#fff',2);
 const a=kPx(F.p),hw=Math.atan(.5*F.W/F.H/Math.exp(F.p[6]));const zi=(w,l)=>kPx([F.p[0]+Math.sin(F.p[3]+w)*l,F.p[1]+Math.cos(F.p[3]+w)*l]);x.beginPath();x.moveTo(...a);x.lineTo(...zi(-hw,45));x.lineTo(...zi(hw,45));x.closePath();x.fillStyle='rgba(10,132,255,.25)';x.fill();
 const s=zi(0,20);x.strokeStyle='#0a84ff';x.lineWidth=5;x.beginPath();x.moveTo(...a);x.lineTo(...s);x.stroke();for(const [p,r] of[[a,13],[s,10]]){x.beginPath();x.arc(...p,r,0,7);x.fillStyle='#0a84ff';x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke()}}
let KD=null;function karte(e){const c=e.currentTarget,r=c.getBoundingClientRect(),q=[(e.clientX-r.left)/r.width*544,(e.clientY-r.top)/r.height*544],m=U().toLV(kMitte()),loc=U().toLoc([m[0]+q[0]/544*KB-KB/2,m[1]+KB/2-q[1]/544*KB]);
 if(e.type==='pointerdown'){c.setPointerCapture(e.pointerId);const s=kPx([F.p[0]+Math.sin(F.p[3])*20,F.p[1]+Math.cos(F.p[3])*20]);KD=Math.hypot(q[0]-s[0],q[1]-s[1])<24?'dreh':'ort'}
 if(!KD)return;if(KD==='dreh'){F.p[3]=Math.atan2(loc[0]-F.p[0],loc[1]-F.p[1])}else{F.p[0]=loc[0];F.p[1]=loc[1];F.p[2]=boden(loc)+1.6}
 karteMal();if(e.type==='pointerup'){const k=KD;KD=null;F.p0=F.p.slice();if(k==='ort'){F.sig[0]=F.sig[1]=5;if(!F.pins.length&&F.ex.richtung==null&&!F.gps){const Hh=C.GEL.footHull(),z=Hh.length?Hh.reduce((s,v)=>[s[0]+v[0]/Hh.length,s[1]+v[1]/Hh.length],[0,0]):kMitte();F.p0[3]=F.p[3]=Math.atan2(z[0]-loc[0],z[1]-loc[1])}}else F.sig[3]=.4;if(F.pins.length)loese();rechne();seite();mal();merken()}}

/* ---------- Bildfläche ---------- */
function sicht(){const c=dom().querySelector('canvas.bild'),r=c.getBoundingClientRect(),k=Math.min(r.width/F.W,r.height/F.H)*F.z;return{c,r,k,x:r.width/2-F.W*k/2+F.ox,y:r.height/2-F.H*k/2+F.oy}}
const zuBild=(e,s)=>[(e.clientX-s.r.left-s.x)/s.k,(e.clientY-s.r.top-s.y)/s.k];
let RF=0;const mal=()=>{if(!RF)RF=requestAnimationFrame(()=>{RF=0;zeichne()})};
function zeichne(){if(!F.bild)return;const s=sicht(),d=Math.min(2,devicePixelRatio||1),c=s.c;c.width=s.r.width*d;c.height=s.r.height*d;const x=c.getContext('2d');x.setTransform(d*s.k,0,0,d*s.k,d*s.x,d*s.y);
 if(!ZD&&F.haus&&F.hc){if(!F.vb||F.vbk!==F.hc||F.vbh!==F.hell||F.vbv!==F.vgN){F.vb=einsetzen(F.hc,F.hc.farbe.width,F.hc.farbe.height);F.vbk=F.hc;F.vbh=F.hell;F.vbv=F.vgN}x.drawImage(F.vb,0,0,F.W,F.H)}else x.drawImage(F.bild,0,0);
 if(F.mal&&F.vg){x.globalAlpha=.45;x.drawImage(F.vg,0,0);x.globalAlpha=1}
 if(F.linien&&F.lc)x.drawImage(F.lc,0,0,F.W,F.H);
 const rad=6/s.k,mx=Math.max(...F.pins.map(k=>k.abw||0));for(const k of F.pins){const q=proj(F.cam,k.q);x.lineWidth=2/s.k;x.strokeStyle='#fff';x.beginPath();x.moveTo(k.b[0],k.b[1]);x.lineTo(q[0],q[1]);x.stroke();x.beginPath();x.arc(k.b[0],k.b[1],rad,0,7);x.fillStyle=F.pins.length>2&&k.abw===mx&&mx/F.W>.005?'#e03131':'#1b9e3f';x.fill();x.stroke()}
 if(F.griff&&!ZD){x.beginPath();x.arc(F.griff[0],F.griff[1],9/s.k,0,7);x.strokeStyle='#ffd400';x.lineWidth=3/s.k;x.stroke()}
 if(F.mal&&F.zg){x.beginPath();x.arc(F.zg[0],F.zg[1],F.rad*F.W/1400,0,7);x.strokeStyle='#fff';x.lineWidth=1.5/s.k;x.stroke()}}
function ecke(b,s){const r=16/s.k,L=[];for(const q of F.ecken||[]){const p=proj(F.cam,q);if(p[2]<1&&p[2]>-1){const d=Math.hypot(p[0]-b[0],p[1]-b[1]);if(d<r)L.push([d,q,p])}}L.sort((a,c)=>a[0]-c[0]);for(const l of L.slice(0,8))if(sichtbar(l[1]))return l;return null}
let ZD=null;const PT=new Map();
function zeiger(e){if(!F.bild)return;const s=sicht(),b=zuBild(e,s);F.zg=b;
 if(e.type==='pointerdown'){PT.set(e.pointerId,[e.clientX,e.clientY]);s.c.setPointerCapture(e.pointerId);if(PT.size===2){ZD={art:'zwei',z:F.z,d:abst(),m:mitteP(),ox:F.ox,oy:F.oy};return}
  if(F.mal&&e.button===0){vgCanvas();ZD={art:'mal',l:b};strich(b,b);return}
  const pin=F.pins.find(k=>Math.hypot(k.b[0]-b[0],k.b[1]-b[1])<14/s.k);if(pin&&e.button===0){ZD={art:'pin',k:pin,s:[e.clientX,e.clientY]};return}
  const q=e.button===0&&F.linien?ecke(b,s):null;if(q){const k={q:q[1],b};F.pins.push(k);ZD={art:'pin',k,neu:1,s:[e.clientX,e.clientY]};return}
  ZD={art:!F.pins.length&&F.z===1&&e.button===0?'blick':'schieb',s:[e.clientX,e.clientY],ox:F.ox,oy:F.oy,p:F.p.slice()};return}
 if(PT.has(e.pointerId))PT.set(e.pointerId,[e.clientX,e.clientY]);
 if(e.type==='pointermove'){if(!ZD){const q=!F.mal&&F.linien?ecke(b,s):null;F.griff=q?[q[2][0],q[2][1]]:null;s.c.style.cursor=F.mal?'none':q?'pointer':'grab';mal();return}
  if(ZD.art==='zwei'){if(PT.size<2)return;const m=mitteP();F.z=Math.max(1,Math.min(12,ZD.z*abst()/ZD.d));F.ox=ZD.ox+m[0]-ZD.m[0];F.oy=ZD.oy+m[1]-ZD.m[1]}
  if(ZD.art==='mal'){strich(ZD.l,b);ZD.l=b}
  if(ZD.art==='pin'){ZD.weg=ZD.weg||Math.hypot(e.clientX-ZD.s[0],e.clientY-ZD.s[1])>(ZD.neu?1:4);if(ZD.weg)ZD.k.b=b}
  if(ZD.art==='schieb'){F.ox=ZD.ox+e.clientX-ZD.s[0];F.oy=ZD.oy+e.clientY-ZD.s[1]}
  if(ZD.art==='blick'){const f=Math.exp(ZD.p[6])*F.H*s.k;F.p[3]=ZD.p[3]-(e.clientX-ZD.s[0])/f;F.p[4]=ZD.p[4]+(e.clientY-ZD.s[1])/f;const n=performance.now();if(!ZD.t||n-ZD.t>60){ZD.t=n;setz(F.cam,F.p,F.W/F.H);linienNur()}}
  mal();return}
 PT.delete(e.pointerId);const z=ZD;ZD=null;if(!z)return;
 // nur angetippt: neue Ecke bestätigen (sitzt schon richtig), gesetzte Ecke wieder entfernen
 if(z.art==='pin'){if(!z.weg){if(z.neu)z.k.b=proj(F.cam,z.k.q).slice(0,2);else F.pins=F.pins.filter(k=>k!==z.k)}if(F.pins.length)loese();rechne();seite();merken()}
 if(z.art==='blick'){F.p0=F.p.slice();rechne();seite();merken()}
 if(z.art==='mal'){F.vgAn=true;F.vgN=(F.vgN||0)+1;merken()}mal()}
const abst=()=>{const [a,b]=[...PT.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])||1},mitteP=()=>{const [a,b]=[...PT.values()];return[(a[0]+b[0])/2,(a[1]+b[1])/2]};
function linienNur(){if(LG)LG.visible=true;const k=Math.min(1,1000/Math.max(F.W,F.H));F.lc=strichbild(C.vis.durchgang(F.cam,Math.round(F.W*k),Math.round(F.H*k),'linien',{linien:1,foto:1}));if(LG)LG.visible=false}
function strich(a,b){const x=vgCanvas().getContext('2d');x.globalCompositeOperation=F.mal===2?'destination-out':'source-over';x.strokeStyle='#19c2ff';x.lineCap='round';x.lineWidth=2*F.rad*F.W/1400;x.beginPath();x.moveTo(...a);x.lineTo(b[0]+.01,b[1]);x.stroke()}
function rad(e){if(!F.bild)return;e.preventDefault();const s=sicht(),b=zuBild(e,s),z=F.z;F.z=Math.max(1,Math.min(12,F.z*Math.exp(-(e.deltaMode===1?e.deltaY*30:e.deltaY)*.0015)));if(F.z===1)F.ox=F.oy=0;else{const k=s.k/z*F.z;F.ox=e.clientX-s.r.left-b[0]*k-s.r.width/2+F.W*k/2;F.oy=e.clientY-s.r.top-b[1]*k-s.r.height/2+F.H*k/2}mal()}
function klick(e){const b=e.target.closest('[data-fa]');if(!b)return;const [k,v]=b.dataset.fa.split(':');
 if(k==='zu')return zu();if(k==='wahl'){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>i.files[0]&&nimm(i.files[0]);i.click();return}
 if(k==='lin')F.linien=!F.linien;if(k==='haus'){F.haus=!F.haus;rechne()}if(k==='reset'){F.pins=[];F.p=F.p0.slice();rechne();merken()}
 if(k==='mal'||k==='rad'){const n=k==='mal'?1:2;F.mal=F.mal===n?0:n;F.griff=null}
 if(k==='art')F.art=v;if(k==='png')return speichern();if(k==='ki'){const i=$('#fab [data-fi="satz"]');F.satz=i?i.value:'';if(F.pins.length<3)meld('Weniger als 3 Ecken gesetzt: Lage und Grösse des Hauses stimmen nur ungefähr.');C.bzserver.kiBild(F.satz,fuerKI);return}
 seite();mal()}
function eingabe(e){const k=e.target.dataset.fi;if(k==='rad')F.rad=+e.target.value;if(k==='hell'){F.hell=+e.target.value;mal()}if(k==='satz')F.satz=e.target.value}
async function speichern(){const b=await C.vis.png(montage()),n=(C.pkGet().projnr||'projekt')+'_foto-montage.png';if(await C.dl(n,b,'image/png'))meld('Gespeichert: '+n);else meld('Das Bild konnte nicht gespeichert werden.',1)}
H.commands.push(s=>{if(/^(eigenes foto|fotomontage|foto einpassen|haus ins foto)$/.test(s)){oeffnen();return'Eigenes Foto: Bild hineinziehen.'}});
C.fotoab={/* mod:bzspeicher */ablage:{holen,async setzen(v){const d=await IDB();await new Promise((q,x)=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(v,key());t.oncomplete=q;t.onerror=()=>x(t.error)})}},oeffnen,zu,F,exif,ausgleichen,laden:nimm,montage,fuerKI,proj:q=>proj(F.cam,q),sicht:()=>{const s=sicht();return{x:s.r.left+s.x,y:s.r.top+s.y,k:s.k}},neu,loese,setz};
