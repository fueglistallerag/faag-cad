// mod:biblio (formate3d) – Büro-Bibliothek liest die gängigen 3D-Formate (Christian 17.12.2026: «die anderen gängigen Formate
// müssen irgendwie auch funktionieren. 3DS oder was auch immer es noch gibt»).
// three.js-Loader: OBJ, FBX, glTF/GLB (auch Draco/Meshopt), 3DS, STL, DAE (Collada), PLY, 3MF, VRML/WRL. STEP/IGES über occt-import-js
// (WASM, ca. 7.6 MB, erst beim ersten STEP geladen). SKP: kein offener Leser → Meldung (mod/biblio.js).
// Ablauf: Dreiecke sammeln → Achsen (Y oben → Z oben) → Einheit aus der Datei oder aus der Grösse geschätzt (Möbel/Fenster 0.3–3.5 m)
// → Wandseite (Rückseite = Seite mit der grössten Höhe, z. B. Rückenlehne) → vereinfachen (höchstens 8000 Dreiecke, Raster wie mod:sanitas)
// → Grundriss: Schnitt auf 1.0 m (wenn höher als 1.05 m und der Schnitt das Objekt erfasst), sonst Umriss von oben.
// Gespeichert wird kompakt im Format von mod:biblio (Int16 mm + Indizes, base64) in IndexedDB; Texturen und Farben nicht.
const C=window.CAD;
const OCCT='https://cdn.jsdelivr.net/npm/occt-import-js@0.0.23/dist/';
const THREE_CDN='https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/';
const FMT={obj:'OBJ',fbx:'FBX',gltf:'glTF',glb:'GLB','3ds':'3DS',stl:'STL',dae:'DAE',ply:'PLY','3mf':'3MF',wrl:'VRML',vrml:'VRML',stp:'STEP',step:'STEP',igs:'IGES',iges:'IGES'};
// Loader liefern Y oben (three.js-Konvention): glTF, FBX, OBJ, DAE (ColladaLoader dreht Z_UP selbst), VRML. Übrige: Z oben (CAD, 3ds Max).
const YUP={obj:1,fbx:1,gltf:1,glb:1,dae:1,wrl:1,vrml:1};
const EIN=[['','automatisch'],['0.001','mm'],['0.01','cm'],['1','m'],['0.0254','Zoll']];
const MAXT=8000,WARN=200000,MAXN=1500000,CUT=1.0;
const PIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const kann=ext=>!!FMT[String(ext||'').toLowerCase()];
const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const base=n=>String(n||'').split(/[\\/]/).pop().toLowerCase();
const cm=v=>Math.round(v*100);

/* ---------- Loader ---------- */
const L=n=>import('three/addons/loaders/'+n+'.js');
function manager(files,urls){const THREE=C.THREE,m=new THREE.LoadingManager();
 m.setURLModifier(u=>{if(/^(data|blob):/.test(u))return u;const k=base(decodeURIComponent(u.split('?')[0]));const f=files&&files.get(k);
  if(f){const b=URL.createObjectURL(new Blob([f]));urls.push(b);return b}return PIX});return m}
let OC=null;
function occt(){if(OC)return OC;return OC=new Promise((res,rej)=>{const go=()=>window.occtimportjs({locateFile:n=>OCCT+n}).then(res,rej);
 if(window.occtimportjs)return go();const s=document.createElement('script');s.src=OCCT+'occt-import-js.js';s.onload=go;s.onerror=()=>rej(new Error('STEP-Leser (occt-import-js) nicht erreichbar.'));document.head.appendChild(s)}).catch(e=>{OC=null;throw e})}
const txt=u8=>new TextDecoder().decode(u8);
// Liefert {root (Object3D) | T (Float32Array Dreiecke), fu: Einheit aus der Datei in m (oder null)}
async function laden(ext,u8,files){const THREE=C.THREE,urls=[],buf=u8.buffer.slice(u8.byteOffset,u8.byteOffset+u8.byteLength);
 try{switch(ext){
  case 'obj':{const {OBJLoader}=await L('OBJLoader');return{root:new OBJLoader().parse(txt(u8)),fu:null}}
  case 'stl':{const {STLLoader}=await L('STLLoader');const hd=new TextDecoder('latin1').decode(u8.subarray(0,80)),m=hd.match(/^solid[ \t]+([^\r\n\0]+)/);
   return{root:new THREE.Mesh(new STLLoader().parse(buf)),fu:null,name:m?m[1].trim():''}}
  case 'ply':{const {PLYLoader}=await L('PLYLoader');const g=new PLYLoader().parse(buf);if(!g.index&&g.attributes.position.count%3)throw new Error('PLY ohne Flächen (nur Punktwolke).');return{root:new THREE.Mesh(g),fu:null}}
  case '3ds':{const {TDSLoader}=await L('TDSLoader');const t=new TDSLoader(manager(files,urls));return{root:t.parse(buf,''),fu:null}}
  case '3mf':{const {ThreeMFLoader}=await L('3MFLoader');return{root:new ThreeMFLoader(manager(files,urls)).parse(buf),fu:.001}}
  case 'fbx':{const {FBXLoader}=await L('FBXLoader');const r=new FBXLoader(manager(files,urls)).parse(buf,'');const s=r.userData&&r.userData.unitScaleFactor;return{root:r,fu:s>0?s*.01:.01}}
  case 'dae':{const {ColladaLoader}=await L('ColladaLoader');const r=new ColladaLoader(manager(files,urls)).parse(txt(u8),'');if(!r||!r.scene)throw new Error('Collada-Datei ohne Szene.');return{root:r.scene,fu:1}}
  case 'wrl':case 'vrml':{const {VRMLLoader}=await L('VRMLLoader');return{root:new VRMLLoader(manager(files,urls)).parse(txt(u8),''),fu:1}}
  case 'gltf':case 'glb':{const {GLTFLoader}=await L('GLTFLoader');const g=new GLTFLoader(manager(files,urls));
   const head=new TextDecoder('latin1').decode(u8.subarray(0,Math.min(u8.length,400000)));
   if(/KHR_draco_mesh_compression/.test(head)){const {DRACOLoader}=await import('three/addons/loaders/DRACOLoader.js');g.setDRACOLoader(new DRACOLoader().setDecoderPath(THREE_CDN+'libs/draco/gltf/'))}
   if(/EXT_meshopt_compression/.test(head)){const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');g.setMeshoptDecoder(MeshoptDecoder)}
   const r=await new Promise((ok,no)=>g.parse(ext==='glb'?buf:txt(u8),'',ok,no));return{root:r.scene||r.scenes&&r.scenes[0],fu:1}}
  case 'stp':case 'step':case 'igs':case 'iges':{let o;try{o=await occt()}catch(e){throw new Error('STEP/IGES: Leser konnte nicht geladen werden ('+(e&&e.message||e)+'). Bitte beim Hersteller als IFC, GLB oder OBJ herunterladen.')}
   const r=/^st/.test(ext)?o.ReadStepFile(u8,{linearUnit:'meter'}):o.ReadIgesFile(u8,{linearUnit:'meter'});if(!r||!r.success||!r.meshes||!r.meshes.length)throw new Error('In der '+FMT[ext]+'-Datei stehen keine Körper.');
   let n=0;for(const m of r.meshes)n+=m.index?m.index.array.length:0;const T=new Float32Array(n*3);let k=0;
   for(const m of r.meshes){const p=m.attributes.position.array,ix=m.index.array;for(let i=0;i<ix.length;i++){const j=ix[i]*3;T[k++]=p[j];T[k++]=p[j+1];T[k++]=p[j+2]}}
   return{T,fu:1,name:(r.meshes.find(m=>m.name)||{}).name||''}}}
  throw new Error('Format «.'+ext+'» unbekannt.')}
 finally{setTimeout(()=>urls.forEach(u=>URL.revokeObjectURL(u)),30000)}}
// Dreiecke aus allen Meshes (Weltlage), als Float32Array x,y,z,…
function dreiecke(root){root.updateMatrixWorld(true);const ms=[];let n=0;
 root.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;const g=o.geometry,c=g.index?g.index.count:g.attributes.position.count;n+=c-c%3;ms.push(o)});
 if(n/3>MAXN)throw new Error('Zu detailliert ('+Math.round(n/3).toLocaleString('de-CH')+' Dreiecke). Bitte beim Hersteller eine einfachere Version (LOD) herunterladen.');
 const T=new Float32Array(n*3),v=new C.THREE.Vector3();let k=0;
 for(const o of ms){const g=o.geometry,pa=g.attributes.position,ix=g.index,c=ix?ix.count:pa.count,m=o.matrixWorld;
  for(let i=0;i<c-c%3;i++){v.fromBufferAttribute(pa,ix?ix.getX(i):i).applyMatrix4(m);T[k++]=v.x;T[k++]=v.y;T[k++]=v.z}}
 return T}
function namen(root){const N=[];if(root)root.traverse(o=>{const s=String(o.name||'').trim();if(s&&!/^(scene|rootnode|root|default|mesh|group|object|node|sketchup|model|polySurface|Box|g)[_ .\d-]*$/i.test(s)&&!N.includes(s))N.push(s)});return N}

/* ---------- Einheit, Achsen, Lage ---------- */
// Einheit schätzen: Faktor, mit dem die grösste Abmessung in den üblichen Bereich (0.3–3.5 m) fällt, sonst am nächsten an 1 m
function schaetzen(mx){const K=[.001,.01,1],ok=K.filter(f=>mx*f>=.3&&mx*f<=3.5),dist=f=>Math.abs(Math.log10(mx*f));return(ok.length?ok:K).sort((a,b)=>dist(a)-dist(b))[0]}
function einheit(R,mx){if(R.u)return{f:R.u,src:'von Hand'};if(R.fu){const m=mx*R.fu;if(m>=.03&&m<=30)return{f:R.fu,src:'aus der Datei'};const k=schaetzen(m);if(k===1)return{f:R.fu,src:'aus der Datei'};return{f:R.fu*k,src:'geschätzt'}}
 return{f:schaetzen(mx),src:'geschätzt'}}
const ENAME=f=>({0.001:'mm',0.01:'cm',1:'m',0.0254:'Zoll',0.3048:'Fuss'})[f]||('×'+f);
function bbox(T){const b=[1e18,1e18,1e18,-1e18,-1e18,-1e18];for(let i=0;i<T.length;i+=3)for(let k=0;k<3;k++){const p=T[i+k];if(p<b[k])b[k]=p;if(p>b[k+3])b[k+3]=p}return b}
// Grundriss-Schnitt auf Höhe zc: Strecken [x1,y1,x2,y2,…]
function schnitt(P,zc){const S=[],seen=new Set();
 for(let t=0;t<P.length;t+=9){const q=[];for(let a=0;a<3;a++){const i=t+a*3,j=t+((a+1)%3)*3,za=P[i+2]-zc,zb=P[j+2]-zc;if((za<0)!==(zb<0)&&za!==zb){const s=za/(za-zb);q.push([P[i]+(P[j]-P[i])*s,P[i+1]+(P[j+1]-P[i+1])*s])}}
  if(q.length!==2)continue;const r=x=>Math.round(x*1000),k=[r(q[0][0]),r(q[0][1]),r(q[1][0]),r(q[1][1])];if(k[0]===k[2]&&k[1]===k[3])continue;
  const key=k[0]<k[2]||(k[0]===k[2]&&k[1]<k[3])?k.join(','):[k[2],k[3],k[0],k[1]].join(',');if(seen.has(key))continue;seen.add(key);S.push(k.map(x=>x/1000))}
 if(S.length>3000)S.sort((a,b)=>Math.hypot(b[2]-b[0],b[3]-b[1])-Math.hypot(a[2]-a[0],a[3]-a[1])).length=3000;return S}
// Rohdaten (A.raw3) → Masse, Körper, Grundriss, Vorschau
function bauen(A){const R=A.raw3,T0=R.T,n=T0.length/9,yup=R.ax?R.ax==='y':R.yup;
 let b=bbox(T0);const ex=yup?[b[3]-b[0],b[5]-b[2],b[4]-b[1]]:[b[3]-b[0],b[4]-b[1],b[5]-b[2]],mx=Math.max(...ex)||1,E=einheit(R,mx),f=E.f;R.f=f;R.src=E.src;
 // Z oben, Meter
 const T=new Float32Array(T0.length);for(let i=0;i<T0.length;i+=3){const x=T0[i],y=T0[i+1],z=T0[i+2];T[i]=x*f;if(yup){T[i+1]=-z*f;T[i+2]=y*f}else{T[i+1]=y*f;T[i+2]=z*f}}
 b=bbox(T);
 // Rückseite (Wandseite): automatisch die Seite mit der grössten Höhe nahe am Rand, sonst von Hand (R.rot × 90°)
 let rot=R.rot;if(rot==null){const W=b[3]-b[0],D=b[4]-b[1],tw=Math.max(.02,W*.08),td=Math.max(.02,D*.08);const zr=f2=>{let z0=1e9,z1=-1e9;for(let i=0;i<T.length;i+=3)if(f2(T[i],T[i+1])){const z=T[i+2];if(z<z0)z0=z;if(z>z1)z1=z}return z1-z0};
  const s=[zr((x,y)=>y>b[4]-td),zr((x,y)=>x>b[3]-tw),zr((x,y)=>y<b[1]+td),zr((x,y)=>x<b[0]+tw)];let best=0;for(let i=1;i<4;i++)if(s[i]>s[best]+.02)best=i;rot=best;R.autoRot=best}
 // drehen, dass die Rückseite nach Norden (lokal y=0) zeigt; rot: 0 Nord, 1 Ost, 2 Süd, 3 West
 const cx=(b[0]+b[3])/2,cy=(b[1]+b[4])/2;for(let i=0;i<T.length;i+=3){const x=T[i]-cx,y=T[i+1]-cy;let X=x,Y=y;if(rot===1){X=-y;Y=x}else if(rot===2){X=-x;Y=-y}else if(rot===3){X=y;Y=-x}T[i]=X;T[i+1]=Y}
 b=bbox(T);const w=b[3]-b[0],d=b[4]-b[1],h=b[5]-b[2];
 const P=new Float32Array(T.length);for(let i=0;i<T.length;i+=3){P[i]=T[i]-b[0];P[i+1]=b[4]-T[i+1];P[i+2]=T[i+2]-b[2]}
 A.w=w;A.d=d;A.h=h;A.einheit=ENAME(f)+', '+E.src;A.ntri0=n;delete A.sym;delete A.geoErr;
 if(Math.max(w,d,h)>30){A.geo=null;A.ol=null;A.fv=null;A.geoErr='grösser als 30 m – Einheit prüfen';return A}
 const S=C.sanitas.vereinfachen(P,MAXT),i32=S.V.length/3>65535;A.ntri=S.I.length/3;
 A.geo={v:b64(new Int16Array(S.V)),i:b64(i32?new Uint32Array(S.I):new Uint16Array(S.I)),i32,w:+w.toFixed(3),d:+d.toFixed(3),h:+h.toFixed(3)};
 A.ol=C.sanitas.umriss(P,w,d);try{A.fv=iso(P)}catch(e){A.fv=C.biblio.frontView?C.biblio.frontView(A.geo):null}A.gr='Umriss von oben';
 if(h>CUT+.05){const s=schnitt(P,CUT);if(s.length>=3){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of s){x0=Math.min(x0,q[0],q[2]);x1=Math.max(x1,q[0],q[2]);y0=Math.min(y0,q[1],q[3]);y1=Math.max(y1,q[1],q[3])}
   if((x1-x0)*(y1-y0)>=.4*w*d){A.sym=[].concat(...s).map(v=>+v.toFixed(3));A.gr='Schnitt auf '+CUT.toFixed(2)+' m'}}}
 return A}

// Vorschaubild: Ansicht schräg von vorne links oben, Flächen schattiert (Maler-Verfahren), Kasten 0..100
function iso(P){const S=C.sanitas.vereinfachen(P,700),V=S.V,I=S.I,nv=x=>{const l=Math.hypot(...x)||1;return x.map(q=>q/l)};
 const v=nv([.55,-1,-.65]),r=nv([-v[1],v[0],0]),u=[v[1]*r[2]-v[2]*r[1],v[2]*r[0]-v[0]*r[2],v[0]*r[1]-v[1]*r[0]],Lt=nv([-.4,-.8,.9]);
 // lokal: y = 0 hinten (Wand), wächst nach vorne; Betrachter vorne links oben
 const pr=j=>{const x=V[j]/1000,y=V[j+1]/1000,z=V[j+2]/1000;return[x*r[0]+y*r[1]+z*r[2],-(x*u[0]+y*u[1]+z*u[2]),x*v[0]+y*v[1]+z*v[2]]};
 const T=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(let t=0;t+2<I.length;t+=3){const a=pr(I[t]*3),b=pr(I[t+1]*3),c=pr(I[t+2]*3);for(const q of [a,b,c]){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
  const j=[I[t]*3,I[t+1]*3,I[t+2]*3].map(k=>[V[k],V[k+1],V[k+2]]),e1=j[1].map((q,i)=>q-j[0][i]),e2=j[2].map((q,i)=>q-j[0][i]),n=nv([e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]]);
  T.push({p:[a,b,c],z:(a[2]+b[2]+c[2])/3,l:Math.abs(n[0]*Lt[0]+n[1]*Lt[1]+n[2]*Lt[2])})}
 const k=100/Math.max(x1-x0,y1-y0,1e-6);T.sort((a,b)=>b.z-a.z);let s='';
 for(const q of T){const P2=q.p.map(a=>[((a[0]-x0)*k).toFixed(1),((a[1]-y0)*k).toFixed(1)]);const ar=(P2[1][0]-P2[0][0])*(P2[2][1]-P2[0][1])-(P2[1][1]-P2[0][1])*(P2[2][0]-P2[0][0]);if(Math.abs(ar)<.02)continue;
  const g=Math.round(150+90*q.l),c=`rgb(${g-14},${g-6},${g})`;s+=`<path d="M${P2[0]}L${P2[1]}L${P2[2]}Z" fill="${c}" stroke="${c}" stroke-width=".3"/>`}
 return{s,w:+((x1-x0)*k).toFixed(1),h:+((y1-y0)*k).toFixed(1)}}

/* ---------- Einstieg für mod:biblio ---------- */
async function lesen(name,u8,files){const ext=name.toLowerCase().split('.').pop();if(!kann(ext))throw new Error('Format «.'+ext+'» unbekannt.');
 if(!(u8 instanceof Uint8Array))u8=new Uint8Array(u8);if(!C.sanitas||!C.sanitas.vereinfachen)throw new Error('3D-Leser fehlt (mod:sanitas).');
 const r=await laden(ext,u8,files);const T=r.T||dreiecke(r.root);if(T.length<9)throw new Error('In «'+name+'» stehen keine Flächen (nur Linien oder Punkte?).');
 const B=C.biblio,N=namen(r.root);if(r.name)N.unshift(r.name);const datei=name.split(/[\\/]/).pop();
 const nm=(N.find(s=>B.hsTeilen(s.replace(/_+/g,' ')))||N.find(s=>s.length>3&&!/^\d+$/.test(s))||B.stamm(datei)).replace(/_+/g,' ').trim();
 const sp=B.hsTeilen(nm)||B.hsTeilen(B.stamm(datei));
 const A={fmt:FMT[ext],datei,kat:B.katVon('',nm+' '+datei),hs:sp?sp.hs:'',prod:sp?(sp.prod||nm):nm,name:nm,kw:[],quelle:B.quelleVon?B.quelleVon(datei):'',
  raw3:{T,yup:!!YUP[ext],fu:r.fu,rot:null,u:null,ax:null}};
 if(!A.prod||A.prod===A.hs)A.prod=B.stamm(datei);
 bauen(A);if(A.kat==='Fenster'&&A.sill==null)A.sill=A.h>=2?0:.9;return A}
// Zusatz im Import-Dialog: Einheit, Achse, Drehen, Masse, Dreiecke
function dlg(A){const R=A.raw3;if(!R)return'';const yup=R.ax?R.ax==='y':R.yup;
 const warn=A.ntri0>WARN?` <span class="warn">Sehr detailliert: ${A.ntri0.toLocaleString('de-CH')} Dreiecke, vereinfacht auf ${(A.ntri||0).toLocaleString('de-CH')}.</span>`:A.ntri&&A.ntri<A.ntri0?` · vereinfacht auf ${A.ntri.toLocaleString('de-CH')} Dreiecke`:'';
 return`<div class="r" data-bib3box><span>Einheit / oben</span><select data-bib3="u" title="Einheit der Datei">${EIN.map(([v,t])=>`<option value="${v}"${(R.u?String(R.u)===v:!v)?' selected':''}>${v?t:t+' ('+ENAME(R.f)+')'}</option>`).join('')}</select>
 <select data-bib3="ax" title="Welche Achse der Datei zeigt nach oben?"><option value="z"${yup?'':' selected'}>Z oben</option><option value="y"${yup?' selected':''}>Y oben</option></select>
 <button class="ib" data-bib3="rot" title="Rückseite (Wandseite) um 90° weiterdrehen">Drehen 90°</button></div>
 <p class="sub" data-bib3info>${A.geo?`B × T × H ${cm(A.w)} × ${cm(A.d)} × ${cm(A.h)} cm`:''} · ${(A.ntri0||0).toLocaleString('de-CH')} Dreiecke${warn} · Grundriss: ${A.sym?'Schnitt auf 1.00 m':'Umriss von oben'}. Texturen werden nicht übernommen.</p>`}
function neu(A){bauen(A);C.biblio.form()}
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.bib3;if(!k||k==='rot')return;const A=C.biblio&&C.biblio.DLG;if(!A||!A.raw3)return;
 if(k==='u')A.raw3.u=t.value?+t.value:null;if(k==='ax')A.raw3.ax=t.value;neu(A)});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-bib3="rot"]');if(!t)return;const A=C.biblio&&C.biblio.DLG;if(!A||!A.raw3)return;
 const R=A.raw3;R.rot=(((R.rot??R.autoRot??0)+1)%4);neu(A)});
C.formate3d={kann,lesen,bauen,dlg,schaetzen,FMT,ENDUNGEN:Object.keys(FMT)};
