// Foto (fotorealistisch, Pathtracing) und Sonne (Sonnenstand, Schattenstudie) für die 3D-Ansicht.
// Pathtracer: three-gpu-pathtracer 0.0.23 + three-mesh-bvh 0.8.3 (passen zu three 0.170), zur Laufzeit von jsdelivr.
const C=window.CAD,THREE=C.THREE;
const CDN='https://cdn.jsdelivr.net/npm/';
const PT_URL=CDN+'three-gpu-pathtracer@0.0.23/build/index.module.js',BVH_URL=CDN+'three-mesh-bvh@0.8.3/build/index.module.js';
const ORTE={aarau:['Aarau',47.392,8.044],baden:['Baden',47.473,8.306],zuerich:['Zürich',47.377,8.540],bern:['Bern',46.948,7.447],basel:['Basel',47.559,7.588],luzern:['Luzern',47.050,8.309],chur:['Chur',46.850,9.532],lugano:['Lugano',46.004,8.951],genf:['Genf',46.204,6.143]};
const RES={screen:['Bildschirm',0,0],hd:['1920 × 1080',1920,1080],w3:['3000 px breit',3000,0],klein:['1280 × 720',1280,720]};
const QUAL={entwurf:['Entwurf (schnell)',24],normal:['Normal',160],hoch:['Hoch',600]};
const R={pt:null,mod:null,on:false,stop:false,busy:false,dirty:true,camKey:'',prev:null,glassMap:new Map(),sunOn:false,play:null,center:new THREE.Vector3(5,1.5,-4),t0:0};
const $=s=>document.querySelector(s);
const cfg=()=>{const M=C.M;if(!M.render)M.render={};const r=M.render;
 if(!r.datum)r.datum='06-21';if(r.std==null)r.std=15;if(!r.ort)r.ort='aarau';if(r.nord==null)r.nord=0;if(!r.views)r.views=[];if(!r.res)r.res='screen';if(!r.q)r.q='normal';return r};
const KA=()=>C.kamera&&C.kamera.an,LI=()=>KA()||cfg();// mod:kamera offene Kameraansicht: Datum und Uhrzeit gehören ihr
const save=()=>{if(KA()){C.kamera.merken();return}try{localStorage.setItem('bzcad-proto-v4',JSON.stringify(C.M,function(k,v){return this===C.M&&C.KINDS.includes(k)?undefined:v}))}catch(e){}};

/* ---------- Sonnenstand (vereinfachte NOAA-Formel, genügt für Schattenstudien) ---------- */
function lastSun(y,m){const d=new Date(Date.UTC(y,m+1,0));return d.getUTCDate()-d.getUTCDay()}
function utcOf(r){const y=new Date().getFullYear(),[mo,da]=r.datum.split('-').map(Number);
 // Schweizer Zeit: MEZ, Sommerzeit (MESZ) vom letzten Sonntag im März bis zum letzten Sonntag im Oktober
 const a=Date.UTC(y,2,lastSun(y,2),1),b=Date.UTC(y,9,lastSun(y,9),1),loc=Date.UTC(y,mo-1,da)+r.std*3600e3;
 const off=(loc-3600e3>=a&&loc-7200e3<b)?2:1;return {ms:loc-off*3600e3,off}}
function sunPos(ms,lat,lon){const rad=Math.PI/180,d=ms/864e5+2440587.5-2451545;
 const g=(357.529+.98560028*d)*rad,q=280.459+.98564736*d,L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad,e=(23.439-3.6e-7*d)*rad;
 const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L));
 const gmst=(18.697374558+24.06570982441908*d)%24,H=((gmst*15+lon)*rad-ra),la=lat*rad;
 const alt=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H));
 let az=Math.atan2(-Math.sin(H)*Math.cos(dec),Math.cos(la)*Math.sin(dec)-Math.sin(la)*Math.cos(dec)*Math.cos(H));
 return {az:(az/rad+360)%360,alt:alt/rad}}
// Ort und Norden aus der Lage des Projekts (mod:viz8), nur ohne Lage aus der Liste
function lageOrt(){try{const g=C.GEL&&C.GEL.G();if(!g||!g.o||!isFinite(g.o[0]))return null;const w=C.geo.wgs(g.o[0],g.o[1]);return{lat:w[0],lon:w[1],rot:+g.rot||0}}catch(e){return null}}
function sunNow(){const r=cfg(),o=ORTE[r.ort]||ORTE.aarau,{ms,off}=utcOf(LI()),L=lageOrt(),s=sunPos(ms,L?L.lat:o[1],L?L.lon:o[2]);
 const a=(s.az+(L?L.rot:+r.nord||0))*Math.PI/180,h=s.alt*Math.PI/180;
 // Modell: x Ost, y Nord (bei Nordrichtung 0°); three: (x, z, -y)
 return {...s,off,dir:new THREE.Vector3(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h)).normalize()}}
function applySun(){const s=sunNow(),sun=C.sun,c=R.center;
 sun.target.position.copy(c);sun.position.copy(c).addScaledVector(s.dir,60);sun.target.updateMatrixWorld();
 const up=s.alt>0;sun.intensity=up?(C.viz?2.8:3.0)*Math.min(1,.35+s.alt/25):0;
 const sc=sun.shadow.camera;if(sc.right<34){Object.assign(sc,{left:-35,right:35,top:35,bottom:-35,near:1,far:140});sc.updateProjectionMatrix()}
 return s}
function sunDefault(){const sun=C.sun,c=R.center;sun.target.position.copy(c);sun.position.copy(c).add(new THREE.Vector3(-12,22,14));sun.intensity=C.viz?2.8:3.0}

/* ---------- Himmel als HDR-Equirect (prozedural, mit Sonnenhof) ---------- */
let SKYT=null;
function skyTex(dir){const w=256,h=128,d=new Float32Array(w*h*4);const Z=[.16,.34,.78],H=[.78,.86,.96],G=[.26,.27,.24],sd=dir||new THREE.Vector3(0,1,0);
 for(let j=0;j<h;j++){const el=(j+.5)/h*Math.PI-Math.PI/2,ce=Math.cos(el),se=Math.sin(el);
  for(let i=0;i<w;i++){const u=(i+.5)/w,ph=(u-.5)*2*Math.PI,x=Math.cos(ph)*ce,z=Math.sin(ph)*ce,y=se,k=(j*w+i)*4;let c;
   if(el>=0){const t=Math.pow(1-el/(Math.PI/2),2.6);c=[0,1,2].map(n=>Z[n]*(1-t)+H[n]*t)}else c=G.map((g,n)=>g*.6+H[n]*.4*Math.max(0,1+el*6));
   const cs=Math.max(0,x*sd.x+y*sd.y+z*sd.z),glow=sd.y>0?(Math.pow(cs,48)*2.2+Math.pow(cs,6)*.25):0;
   d[k]=c[0]+glow;d[k+1]=c[1]+glow*.92;d[k+2]=c[2]+glow*.75;d[k+3]=1}}
 if(SKYT)SKYT.dispose();SKYT=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.FloatType);SKYT.mapping=THREE.EquirectangularReflectionMapping;SKYT.magFilter=SKYT.minFilter=THREE.LinearFilter;SKYT.needsUpdate=true;return SKYT}

/* ---------- PBR-Materialien (Visualisierung und Foto) ---------- */
function tex(px,draw,meters,srgb=true){const c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d');draw(g,px);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/meters,1/meters);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const rnd=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647})();
// Normalenkarte aus Höhenfeld
function nrmTex(px,hf,meters,str=2){const H=new Float32Array(px*px);for(let y=0;y<px;y++)for(let x=0;x<px;x++)H[y*px+x]=hf(x,y,px);
 return tex(px,(g)=>{const im=g.createImageData(px,px);for(let y=0;y<px;y++)for(let x=0;x<px;x++){const h=(a,b)=>H[((b+px)%px)*px+(a+px)%px];
  let nx=(h(x-1,y)-h(x+1,y))*str,ny=(h(x,y-1)-h(x,y+1))*str,nz=1;const l=Math.hypot(nx,ny,nz);const k=(y*px+x)*4;
  im.data[k]=(nx/l*.5+.5)*255;im.data[k+1]=(ny/l*.5+.5)*255;im.data[k+2]=(nz/l*.5+.5)*255;im.data[k+3]=255}g.putImageData(im,0,0)},meters,false)}
let PB=null;const LITE=!!C.TOUCH;// Tablet: kleinere Texturen, schneller beim Laden (Christian 19.12.2026)
function pbr(){if(PB)return PB;const N=n=>{const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=rnd();return a};
 const nz=N(256),sm=(x,y,p)=>{let s=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)s+=nz[((y+b+p)%p)*p+(x+a+p)%p];return s/9};
 PB={
  putz:tex(256,(g,p)=>{g.fillStyle='#f6f3ec';g.fillRect(0,0,p,p);for(let i=0;i<(LITE?1500:6000);i++){const v=(rnd()-.5)*.07;g.fillStyle=v>0?`rgba(255,255,255,${v})`:`rgba(60,50,40,${-v})`;g.fillRect(rnd()*p,rnd()*p,1+rnd()*2,1+rnd()*2)}},1.2),
  putzN:nrmTex(256,sm,1.2,1.6),
  ziegel:tex(256,(g,p)=>{g.fillStyle='#4a1e14';g.fillRect(0,0,p,p);const rows=4,cols=4;for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=(c+(r%2)*.5)*p/cols,y=r*p/rows,l=(rnd()-.5)*30;const f=`rgb(${158+l},${72+l*.6},${48+l*.4})`;for(const dx of [0,-p]){g.fillStyle=f;g.fillRect(x+dx+1,y+1,p/cols-2,p/rows-5);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+dx,y+p/rows-6,p/cols,5)}}},1),
  ziegelN:nrmTex(256,(x,y,p)=>{const r=Math.floor(y/(p/4));const yy=y%(p/4);return (yy>p/4-6?0:1)+((x+(r%2)*p/8)%(p/4)<2?-.4:0)},1,3),
  holz:tex(LITE?256:512,(g,p)=>{const n=9;for(let i=0;i<n;i++){const l=(rnd()-.5)*26;g.fillStyle=`rgb(${190+l},${148+l*.8},${102+l*.6})`;g.fillRect(0,i*p/n,p,p/n);for(let k=0;k<60;k++){g.fillStyle='rgba(110,70,35,.10)';g.fillRect(rnd()*p,i*p/n+rnd()*p/n,60+rnd()*160,1)}g.fillStyle='rgba(70,45,20,.4)';g.fillRect(0,i*p/n,p,1.5)}},1.8),
  holzN:nrmTex(256,(x,y,p)=>(y%(p/9|0)<1?-1:0)+nz[(y*p+x)%nz.length]*.1,1.8,2),
  gras:tex(LITE?256:512,(g,p)=>{g.fillStyle='#6d8a4c';g.fillRect(0,0,p,p);for(let i=0;i<(LITE?12000:60000);i++){const l=(rnd()-.5)*40;g.fillStyle=`rgba(${100+l},${135+l},${70+l*.6},.5)`;g.fillRect(rnd()*p,rnd()*p,1,2+rnd()*3)}},2.5),
  platte:tex(256,(g,p)=>{g.fillStyle='#e3e5e4';g.fillRect(0,0,p,p);for(let i=0;i<2500;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.04})`;g.fillRect(rnd()*p,rnd()*p,2,2)}g.fillStyle='rgba(0,0,0,.2)';g.fillRect(0,0,p,2);g.fillRect(0,0,2,p)},.6)};
 return PB}
function mats(){const t=pbr(),S=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0},o));
 const putz=S({map:t.putz,normalMap:t.putzN,normalScale:new THREE.Vector2(.6,.6),roughness:.92});
 const m={putz,dach:S({map:t.ziegel,normalMap:t.ziegelN,side:THREE.DoubleSide,roughness:.7}),holz:S({map:t.holz,normalMap:t.holzN,normalScale:new THREE.Vector2(.4,.4),roughness:.5}),
  tile:S({map:t.platte,roughness:.3}),frame:S({color:0x33373c,roughness:.38,metalness:.65}),
  glass:new THREE.MeshPhysicalMaterial({color:0xd6e8f0,roughness:.02,metalness:0,transparent:true,opacity:.42,envMapIntensity:2.2,ior:1.5,clearcoat:1,clearcoatRoughness:0}),
  slab:S({map:t.putz,normalMap:t.putzN,color:0xebe8e2}),hart:S({map:t.putz,normalMap:t.putzN,normalScale:new THREE.Vector2(.25,.25),color:0xb8b7b2,roughness:.8})/* Hartbeton, Zementüberzug */,kamin:S({map:t.putz,normalMap:t.putzN,color:0xd9d5ce}),sel:S({color:0x7fb6ff})};
 const out={};for(const k of ['putz','daemm','mauer','beton','neu','giebel','andere','install','ub','luft'])out[k]=putz;
 out.dach=out.ziegel=m.dach;for(const k of ['floor','stair','door','holz'])out[k]=m.holz;out.tile=m.tile;out.frame=m.frame;out.glass=m.glass;out.slab=out.roof=m.slab;out.kamin=m.kamin;out.hart=m.hart;out.sel=out.roomsel=m.sel;
 return out}
// Glas im Foto: echtes Glas mit Durchsicht und Spiegelung
let PTGLASS=null;const ptGlass=()=>PTGLASS||(PTGLASS=new THREE.MeshPhysicalMaterial({color:0xf2f8fa,roughness:.0,metalness:0,transmission:1,ior:1.5,thickness:.01,transparent:false}));

/* ---------- Pathtracer laden ---------- */
async function loadPT(){if(R.mod)return R.mod;
 /* mod:render 17.12.2026: zuerst direkt als Modul (Importmap kennt three-mesh-bvh und three/examples/jsm). Im Artifact ist fetch() auf das CDN gesperrt («keine Verbindung»), Modul-Import nicht. */
 try{R.mod=await import(PT_URL);return R.mod}catch(e){console.warn('Pathtracer direkt:',e)}
 const get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);return r.text()};
 const blob=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
 const bvh=blob(await get(BVH_URL));
 const src=(await get(PT_URL)).replace(/from\s*(['"])three-mesh-bvh\1/g,`from '${bvh}'`).replace(/(['"])three\/examples\/jsm\//g,'$1three/addons/');
 R.mod=await import(blob(src));return R.mod}
function canPT(){const r=C.renderer;try{return r.capabilities.isWebGL2!==false&&r.extensions.has('EXT_color_buffer_float')}catch(e){return false}}

/* ---------- Foto ---------- */
const say=t=>C.say(t);
async function fotoStart(){if(R.on||R.loading)return;if(KA())return;const r=cfg();
 if(C.viewMode!=='d3'&&C.viewMode!=='beide')C.setView('d3');
 if(C.secOn)$('#sec').click();
 if(!C.viz)await C.setViz(true);
 panel('foto');
 if(!canPT()){fallback('Dieser Browser kann kein WebGL2 mit Gleitkomma-Bildern.');return}
 R.loading=true;status('Foto wird vorbereitet …');
 try{const mod=await loadPT();R.pt=new mod.WebGLPathTracer(C.renderer)}catch(e){R.loading=false;fallback('Der Foto-Rechner konnte nicht geladen werden (keine Verbindung?).');return}
 const pt=R.pt;Object.assign(pt,{renderDelay:0,minSamples:1,fadeDuration:0,dynamicLowRes:false,rasterizeScene:true});pt.bounces=6;pt.transmissiveBounces=8;pt.filterGlossyFactor=.5;R.tl=1;pt.tiles.set(1,1);
 R.prev={env:C.scene.environment,bg:C.scene.background,fog:C.scene.fog,ei:C.scene.environmentIntensity,exp:C.renderer.toneMappingExposure,pol:C.ctl.maxPolarAngle};
 R.on=true;R.stop=false;R.dirty=true;R.loading=false;R.t0=performance.now();
 say('Foto: das Bild wird mit jeder Sekunde schärfer. Drehen mit der Maus fängt neu an. «Bild speichern» unten im Feld.');
 ui()}
function ptQual(){const pt=R.pt;if(!pt)return;const e=cfg().q==='entwurf';pt.renderScale=e?.5:1;pt.bounces=e?3:6;pt.transmissiveBounces=e?4:8}
function prepScene(){ptQual();const s=sunNow(),sc=C.scene;applySun();sc.environment=skyTex(s.alt>0?s.dir:null);sc.background=SKYT;sc.fog=null;sc.environmentIntensity=1;sc.backgroundIntensity=1;C.renderer.toneMappingExposure=.95;
 if(!R.gm)R.gm=C.ground.material;C.ground.material=GRAS||(GRAS=new THREE.MeshStandardMaterial({map:pbr().gras,roughness:1}));
 C.model3.traverse(o=>{if(o.isMesh&&o.material&&o.material.transparent&&o.material.opacity<1&&!o.material.map){R.glassMap.set(o,o.material);o.material=ptGlass()}})}
let GRAS=null;
function unprepGlass(){if(R.gm){C.ground.material=R.gm;R.gm=null}for(const [o,m] of R.glassMap)o.material=m;R.glassMap.clear()}
function fotoEnd(silent){if(!R.on)return;R.on=false;unprepGlass();try{R.pt.dispose()}catch(e){}R.pt=null;
 const p=R.prev,sc=C.scene;if(p){sc.environment=p.env;sc.background=p.bg;sc.fog=p.fog;sc.environmentIntensity=p.ei;C.renderer.toneMappingExposure=p.exp;C.ctl.maxPolarAngle=p.pol}
 if(!R.sunOn)sunDefault();if(!silent){C.setViz(C.viz);say('Foto beendet.')}ui()}
function fallback(why){R.loading=false;C.renderer.toneMappingExposure=.9;if(C.composer==null)C.setViz(true);applySun();
 status('Nur Rasterdarstellung: '+why);say('Fotorealistisch geht in diesem Browser nicht: '+why+' Ich zeige die verbesserte Darstellung mit Sonne, Schatten und Materialien. Bild speichern geht trotzdem.')}
const qN=()=>(QUAL[cfg().q]||QUAL.normal)[1];
function camKey(){const c=C.cam;return c.matrixWorld.elements.map(v=>v.toFixed(4)).join()+c.projectionMatrix.elements.map(v=>v.toFixed(4)).join()}
function senk(){if(!(KA()||cfg()).senk)return;const cam=C.cam,t=C.ctl.target,d=new THREE.Vector3().subVectors(t,cam.position),h=Math.hypot(d.x,d.z);if(h<.5)return;
 cam.lookAt(t.x,cam.position.y,t.z);cam.updateMatrixWorld();cam.updateProjectionMatrix();
 const s=(d.y/h)/Math.tan(cam.fov*Math.PI/360);cam.projectionMatrix.elements[9]+=Math.max(-1.6,Math.min(1.6,s));cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
function frame(){
 if(R.sunOn&&!R.on)applySun();
 senk();if((cfg().senk||R.eye)&&!KA()){const g=C.ground.position.y+.4;if(C.cam.position.y<g)C.cam.position.y=g}
 if(R.busy)return true;/* solange ein Bild gespeichert wird, zeichnet das 3D am Bildschirm nicht dazwischen: das kostete mehr als das Bild selbst */if(!R.on)return false;
 const pt=R.pt;if(R.dirty){R.dirty=false;try{prepScene();C.cam.updateMatrixWorld();pt.setScene(C.scene,C.cam)}catch(e){fotoEnd(true);fallback('Fehler beim Aufbau ('+(e.message||e)+').');return false}R.camKey=camKey()}
 const k=camKey();if(k!==R.camKey){R.camKey=k;pt.updateCamera();R.t0=performance.now();if(R.stop)return false}
 if(R.stop)return true;
 if(pt.samples>=qN()){status(`Fertig: ${Math.floor(pt.samples)} Durchgänge`,1);return true}
 const t1=performance.now();pt.renderSample();const dt=performance.now()-t1;
 // langsamer Rechner: Bild in Kacheln aufteilen, damit die Bedienung flüssig bleibt
 if(dt>90&&R.tl<6&&!pt.isCompiling&&pt.samples>0){R.tl++;pt.tiles.set(R.tl,R.tl)}
 status(`Foto: ${Math.floor(pt.samples)} von ${qN()} Durchgängen · ${((performance.now()-R.t0)/1000).toFixed(0)} s`,pt.samples/qN());return true}
let lastS=0;function status(t,f){const n=performance.now();if(f!=null&&f<1&&n-lastS<250)return;lastS=n;const s=$('#rd_st');if(s)s.textContent=t;const b=$('#rd_bar');if(b)b.style.width=Math.round(Math.min(1,f||0)*100)+'%'}
const raf=()=>new Promise(r=>setTimeout(r,0));
async function savePic(){const kn=t=>{const b=document.querySelector('[data-rd="png"]');if(b)b.textContent=t};if(R.speichert){R.ab=true;kn('Wird abgebrochen …');return}R.speichert=true;R.ab=false;try{kn('Abbrechen');await savePic1()}finally{R.speichert=false;kn('Bild speichern')}}
async function savePic1(){R.licht='';const t0=performance.now();const r=cfg(),rz=KA()&&!(RES[r.res]||RES.screen)[1]?RES.hd:RES[r.res]||RES.screen,rd=C.renderer,nm=((C.M.name||'Projekt')+(KA()?'_'+KA().n:'')).replace(/[^\wäöüÄÖÜ -]/g,'')+(R.on?'_foto':'_visualisierung');let bl;
 if(R.on&&rz[1])bl=await hiPT(rz);
 else if(!R.on&&rz[1])bl=await hiRaster(rz);
 else{if(!R.on){if(C.composer)C.composer.render();else rd.render(C.scene,C.cam)}bl=await new Promise(q=>rd.domElement.toBlob(q,'image/png'))}
 if(R.ab&&!bl){status('');say('Bild abgebrochen, nichts gespeichert.');return}
 if(bl&&await C.dl(nm+'.png',bl,'image/png'))say('Bild gespeichert'+(rz[1]?' ('+(KA()?dims(rz).join(' × '):rz[0])+', '+Math.round((performance.now()-t0)/1000)+' s)':'')+'.'+R.licht);else say('Bild konnte nicht gespeichert werden.')}
function dims(rz){if(KA()){const a=C.kamera.formV(KA()),l=rz[1];return a>=1?[l,Math.round(l/a)]:[Math.round(l*a),l]}const s=C.renderer.getSize(new THREE.Vector2());return [rz[1],rz[2]||Math.round(rz[1]*s.y/s.x)]}
async function withSize(rz,fn,nurKamera/* das Bild entsteht daneben, die Anzeige bleibt stehen */){const rd=C.renderer,pr=rd.getPixelRatio(),[W,H]=dims(rz),cam=C.cam,asp=cam.aspect;R.busy=true;
 try{if(!nurKamera){rd.setPixelRatio(1);rd.setSize(W,H,false)}cam.aspect=W/H;if(KA())C.kamera.stellen(KA(),W/H,true);cam.updateProjectionMatrix();senk();return await fn(W,H)}
 finally{rd.setPixelRatio(pr);cam.aspect=asp;C.size3();cam.updateProjectionMatrix();senk();R.busy=false;if(R.pt){R.pt.updateCamera();R.camKey=camKey()}}}
function hiRaster(rz){const schoen=C.fein&&C.fein.S.an&&C.fein.geht();return withSize(rz,async()=>{/* mod:fein das gespeicherte Bild ist die schöne Fassung, höchstens 60 s */if(schoen){const [W,Hh]=dims(rz);try{const c=await C.fein.bild(C.cam,W,Hh,{ms:C.fein.zeit,genug:20000,ab:()=>R.ab,fortschritt:(f,r)=>status(`Bild ${W} × ${Hh} wird gerechnet … ${Math.round(f*100)} %, noch etwa ${Math.ceil(r)} s`,f)});status('');if(!c)return null;R.licht=c.verfolgt?' Licht verfolgt.':c.innen?' Einfaches Licht (Grafikkarte zu langsam für das verfolgte).':'';return await new Promise(q=>c.toBlob(q,'image/png'))}catch(e){console.error('Feines Bild',e);C.renderer.setSize(...dims(rz),false)}}if(C.composer){C.composer.setSize(...dims(rz));C.composer.render()}else C.renderer.render(C.scene,C.cam);return new Promise(q=>C.renderer.domElement.toBlob(q,'image/png'))},schoen)}
function hiPT(rz){return withSize(rz,async(W,H)=>{const pt=R.pt,N=qN();pt.renderScale=1;pt.updateCamera();
 while(pt.samples<N&&R.on){pt.renderSample();status(`Bild ${W}×${H}: ${Math.floor(pt.samples)} von ${N}`,pt.samples/N);await raf()}
 const b=await new Promise(q=>C.renderer.domElement.toBlob(q,'image/png'));ptQual();return b})}

/* ---------- Standpunkte ---------- */
function bbox(){const b=new THREE.Box3().setFromObject(C.model3);if(b.isEmpty())return null;return b}
function goView(kind){const b=bbox();if(!b)return;const c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),cam=C.cam,ctl=C.ctl;
 let dir=new THREE.Vector3().subVectors(cam.position,ctl.target);dir.y=0;if(dir.lengthSq()<1e-6)dir.set(-.55,0,.85);dir.normalize();
 const r=Math.max(s.x,s.z),gy=C.ground.position.y;
 if(kind==='auge'){const dist=r*1.25+8;R.eye=true;ctl.maxPolarAngle=Math.PI*.6;cam.fov=50;ctl.target.set(c.x,gy+Math.min(s.y*.42,5),c.z);cam.position.set(c.x+dir.x*dist,gy+1.6,c.z+dir.z*dist);cfg().senk=true}
 else{const dist=r*1.5+8;R.eye=false;ctl.maxPolarAngle=Math.PI*.495;cam.fov=40;ctl.target.copy(c);cam.position.set(c.x+dir.x*dist,c.y+dist*.95,c.z+dir.z*dist);cfg().senk=false}
 cam.updateProjectionMatrix();ctl.update();save();ui();say(kind==='auge'?'Standpunkt Augenhöhe 1.60 m, senkrechte Linien gerade.':'Vogelperspektive.')}
function saveView(){const r=cfg(),cam=C.cam,t=C.ctl.target,n=($('#rd_vn')&&$('#rd_vn').value.trim())||('Standpunkt '+(r.views.length+1));
 r.views.push({n,p:cam.position.toArray().map(v=>+v.toFixed(3)),t:t.toArray().map(v=>+v.toFixed(3)),f:cam.fov,s:!!r.senk,e:!!R.eye,...standort()});save();ui();say('«'+n+'» gespeichert.')}
// Kennung und Seitenverhältnis, damit der Standpunkt als Bild aufs Planblatt kann (mod/bild3.js)
function standort(){const r=cfg(),s=C.renderer.getSize(new THREE.Vector2());return{id:'SP'+(r.views.reduce((m,v)=>Math.max(m,+String(v.id||'').slice(2)||0),0)+1),a:+Math.max(1,Math.min(2,s.x/s.y||1.5)).toFixed(3)}}
function useView(i){const v=cfg().views[i];if(!v)return;const cam=C.cam,ctl=C.ctl;R.eye=v.e;ctl.maxPolarAngle=v.e?Math.PI*.6:Math.PI*.495;cam.position.fromArray(v.p);ctl.target.fromArray(v.t);cam.fov=v.f||40;cfg().senk=v.s;cam.updateProjectionMatrix();ctl.update();ui()}

/* ---------- Oberfläche ---------- */
const css=`#rdp{position:absolute;left:10px;top:48px;z-index:3;background:#fff;border:1px solid var(--rand,#ccd);border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.12);padding:10px 12px;width:330px;max-height:calc(100% - 58px);overflow-y:auto;box-sizing:border-box;font-size:12px;display:none}
#rdp.on{display:block}#rdp h4{margin:0 0 6px;font-size:13px;display:flex;justify-content:space-between;align-items:center}#rdp .r{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:5px 0}
#rdp label{color:#555;min-width:62px}#rdp select,#rdp input[type=number],#rdp input[type=date],#rdp input[type=text]{font:inherit;padding:2px 4px;border:1px solid #ccd;border-radius:4px}
#rdp .ib.on{background:#1f4e79;color:#fff;border-color:#1f4e79}#rdp .bar{height:6px;background:#eef;border-radius:3px;overflow:hidden;margin:4px 0}#rdp .bar i{display:block;height:100%;width:0;background:#4a8bdf}
#rdp .vl button{margin:2px 2px 0 0}#rdp .x{border:0;background:none;cursor:pointer;font-size:15px;color:#666}#rd_st{color:#333}`;
let PNL='';
function panel(k){PNL=PNL===k&&!R.on?'':k;if(k==='foto')PNL='foto';ui()}
function hhmm(h){const m=Math.round(h*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function sunHtml(){const r=LI(),r0=cfg(),s=sunNow();const d=[['03-21','21.3.'],['06-21','21.6.'],['12-21','21.12.']];const y=new Date().getFullYear();
 return `<div class="r"><label>Datum</label>${d.map(q=>`<button class="ib${r.datum===q[0]?' on':''}" data-rd="dat:${q[0]}">${q[1]}</button>`).join('')}<input type="date" id="rd_dat" value="${y}-${r.datum}"></div>
 <div class="r"><label>Uhrzeit</label><input type="range" id="rd_std" min="5" max="21" step="0.25" value="${r.std}" style="width:120px"><b id="rd_hh">${hhmm(r.std)}</b><button class="ib${R.play?' on':''}" data-rd="play" title="Stundenschritte 6–20 Uhr">${R.play?'Halt':'Ablauf'}</button></div>
 ${lageOrt()?'':`<div class="r"><label>Ort</label><select id="rd_ort">${Object.entries(ORTE).map(([k,o])=>`<option value="${k}"${r0.ort===k?' selected':''}>${o[0]}</option>`).join('')}</select><label style="min-width:0">Nord</label><input type="number" id="rd_nord" value="${r0.nord}" step="1" style="width:52px" title="Norden gegenüber Plan oben, im Uhrzeigersinn">°</div>`}
 <div class="r" id="rd_sun">${s.alt>0?`Sonne: Richtung ${Math.round(s.az)}°, Höhe ${Math.round(s.alt)}° (${s.off===2?'Sommerzeit':'Winterzeit'})`:'Sonne unter dem Horizont'}</div>`}
function ui(){let p=$('#rdp');if(!p)return;const r=cfg();$('#rd_sonne')&&$('#rd_sonne').classList.toggle('on',R.sunOn);
 if(!PNL){p.classList.remove('on');return}p.classList.add('on');
 if(PNL==='sonne'){p.innerHTML=`<h4>Sonne / Schattenstudie<button class="x" data-rd="zu" title="Schliessen">×</button></h4>${sunHtml()}`;return}
 const XH=k=>(C.HOOKS.rdpExtra||[]).map(f=>f(k)||'').join('');// mod:studie Prompt «Wie soll es aussehen?» im Visualisierungs-/Foto-Feld
 /* mod:viz8 ein Fenster: Blick (3D/Foto) und Bild (Exakt/KI) */
 const V=C.vis?C.vis.V:{art:'exakt'},ki=V.art==='ki'&&!R.on;
 /* mod:kamera dasselbe Fenster, statt Standpunkt und Vogelperspektive die Einstellungen der Kamera */
 if(KA()){p.innerHTML=`<h4>Visualisierung<button class="x" data-rd="zu" title="Schliessen">×</button></h4>${C.vis.kopf()}${C.kamera.felder()}${sunHtml()}${ki?XH('ki'):`<div class="r"><button class="ib" data-rd="png">Bild speichern</button><button class="ib" data-b3="blatt" title="Setzt diese Ansicht auf das Planblatt. Beim PDF oder Drucken wird sie schön gerechnet.">Aufs Planblatt</button></div><div class="r"><label>Bildgrösse</label><select id="rd_res" title="Auflösung">${Object.entries(RES).filter(([k])=>k!=='screen').map(([k,v])=>`<option value="${k}"${(r.res==='screen'?'hd':r.res)===k?' selected':''}>${v[1]} px</option>`).join('')}</select></div><div id="rd_st"></div>`}`;return}
 p.innerHTML=`<h4>Visualisierung<button class="x" data-rd="zu" title="Schliessen">×</button></h4>${C.vis?C.vis.kopf():''}${XH(ki?'ki':PNL)}`+(ki?`<div class="r"><label>Standpunkt</label><button class="ib" data-rd="auge">Augenhöhe</button><button class="ib" data-rd="vogel">Vogelperspektive</button></div>`:
 `<div class="r"><button class="ib" data-rd="png">Bild speichern</button>${R.on?'':'<button class="ib" data-b3="blatt" title="Setzt diese Ansicht auf das Planblatt. Beim PDF oder Drucken wird sie schön gerechnet.">Aufs Planblatt</button>'}${R.on?`<button class="ib" data-rd="stop">${R.stop?'Weiter':'Stopp'}</button><button class="ib" data-rd="aus">Licht beenden</button>`:`<button class="ib" id="rd_licht" data-rd="neu" title="Rechnet Licht, Schatten und Glas wie in echt (dein PC, etwa 1–5 Minuten)">Mit echtem Licht rechnen</button>`}</div>
 <div id="rd_st">${PNL==='foto'&&!R.on?'Bereit.':''}</div>${PNL==='foto'?'<div class="bar"><i id="rd_bar"></i></div>':''}
 <div class="r"><label>Standpunkt</label><button class="ib" data-rd="auge">Augenhöhe</button><button class="ib" data-rd="vogel">Vogelperspektive</button></div>
 <details${R.vauf?' open':''} id="rd_mehr" style="margin-top:4px"><summary>Grösse, Standpunkte, Sonne</summary>
 <div class="r"><label>Auflösung</label><select id="rd_res">${Object.entries(RES).map(([k,v])=>`<option value="${k}"${r.res===k?' selected':''}>${v[0]}</option>`).join('')}</select><label style="min-width:0">Licht</label><select id="rd_q">${Object.entries(QUAL).map(([k,v])=>`<option value="${k}"${r.q===k?' selected':''}>${v[0]}</option>`).join('')}</select></div>
 <div class="r"><label></label><label style="min-width:0"><input type="checkbox" id="rd_senk"${r.senk?' checked':''}> Senkrechte gerade</label></div>
 <div class="r"><input type="text" id="rd_vn" placeholder="Name" style="width:110px"><button class="ib" data-rd="vsave">Standpunkt speichern</button></div>
 <div class="vl">${r.views.map((v,i)=>`<button class="ib" data-rd="v:${i}">${C.esc(v.n)}</button><button class="x" data-rd="vx:${i}" title="Löschen">×</button>`).join('')}</div>
 ${sunHtml()}</details>`);
 const dm=$('#rd_mehr');if(dm)dm.ontoggle=()=>{R.vauf=dm.open}}
function sunChanged(){const r=LI();if(R.on){R.dirty=true}else{R.sunOn=true;applySun()}const s=$('#rd_sun');if(s){const q=sunNow();s.textContent=q.alt>0?`Sonne: Richtung ${Math.round(q.az)}°, Höhe ${Math.round(q.alt)}° (${q.off===2?'Sommerzeit':'Winterzeit'})`:'Sonne unter dem Horizont'}const h=$('#rd_hh');if(h)h.textContent=hhmm(r.std);save()}
function onClick(e){const b=e.target.closest('[data-rd]');if(!b)return;const [k,v]=b.dataset.rd.split(':'),r=cfg();
 if(k==='zu'&&KA()){if(R.play){clearInterval(R.play);R.play=null}C.kamera.zurueck();return}
 if(k==='zu'){if(PNL==='foto')fotoEnd();else if(PNL!=='viz'/* mod:studie Licht der Visualisierung bleibt */){R.sunOn=false;if(R.play){clearInterval(R.play);R.play=null}sunDefault()}PNL='';ui();return}
 if(k==='dat'){LI().datum=v;sunChanged();ui()}
 if(k==='play'){if(R.play){clearInterval(R.play);R.play=null}else{const r=LI();r.std=6;R.play=setInterval(()=>{r.std+=1;if(r.std>20){clearInterval(R.play);R.play=null;r.std=20;ui()}const s=$('#rd_std');if(s)s.value=r.std;sunChanged()},900);sunChanged()}ui()}
 if(k==='stop'){R.stop=!R.stop;ui();status(R.stop?`Angehalten bei ${Math.floor(R.pt?R.pt.samples:0)} Durchgängen`:'Weiter …',R.pt?R.pt.samples/qN():0)}
 if(k==='neu'){fotoStart()}
 if(k==='aus'){fotoEnd();PNL='viz';ui()}
 if(k==='art'&&C.vis){if(v==='ki'&&R.on)fotoEnd();C.vis.V.art=v;PNL='viz';ui()}
 if(k==='blick'&&v==='foto'){if(R.on)fotoEnd();PNL='viz';ui();C.fotoab?C.fotoab.oeffnen():0}
 if(k==='png')savePic();
 if(k==='auge'||k==='vogel')goView(k==='auge'?'auge':'vogel');
 if(k==='vsave')saveView();
 if(k==='v')useView(+v);
 if(k==='vx'){r.views.splice(+v,1);save();ui()}}
function onInput(e){const t=e.target,r=cfg();if(KA()&&C.kamera.eingabe(e))return;if(!t.id||!t.id.startsWith('rd_'))return;
 if(t.id==='rd_std'){LI().std=+t.value;sunChanged()}
 if(t.id==='rd_dat'&&t.value){LI().datum=t.value.slice(5);sunChanged();if(e.type==='change')ui()}
 if(t.id==='rd_ort'){r.ort=t.value;sunChanged()}
 if(t.id==='rd_nord'){r.nord=+t.value||0;sunChanged()}
 if(t.id==='rd_res'){r.res=t.value;save()}
 if(t.id==='rd_q'){r.q=t.value;save();if(R.on&&R.pt){ptQual();R.pt.reset();R.t0=performance.now();R.stop=false}}
 if(t.id==='rd_senk'){r.senk=t.checked;if(!r.senk){C.cam.updateProjectionMatrix()}save()}}

C.HOOKS.start.push(()=>{cfg();
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 const bar=$('#d3bar');if(bar&&!$('#rd_sonne')){bar.insertAdjacentHTML('beforeend','<button class="ib" id="rd_sonne" title="Sonnenstand nach Datum und Uhrzeit, Schattenstudie">Sonne</button>');
  $('#rd_sonne').onclick=()=>{if(PNL==='sonne'){PNL='';ui();return}PNL='sonne';R.sunOn=true;if(!R.on)applySun();ui()}}
 const host=$('#three');if(host&&!$('#rdp')){host.insertAdjacentHTML('beforeend','<div id="rdp"></div>');const p=$('#rdp');p.addEventListener('click',onClick);p.addEventListener('input',onInput);p.addEventListener('change',onInput);
  ['pointerdown','wheel','keydown'].forEach(ev=>p.addEventListener(ev,e=>e.stopPropagation()))}
 // bessere Materialien: Cache der Visualisierung vorbelegen
 const m=mats();for(const [k,v] of Object.entries(m))C.vmC.set(k,v);
 // Export › Bild (PNG) im Foto-Modus: das gerechnete Bild speichern statt neu zu rastern
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#expm [data-ex=png]');if(b&&R.on){e.stopImmediatePropagation();$('#expm').classList.remove('on');savePic()}},true);
});
C.HOOKS.build3.push(m=>{const b=new THREE.Box3().setFromObject(m);if(!b.isEmpty())b.getCenter(R.center);if(R.on)R.dirty=true});
C.HOOKS.frame3.push(frame);
C.HOOKS.refresh.push(()=>{if(R.on&&C.viewMode!=='d3'&&C.viewMode!=='beide'){fotoEnd(true);PNL='';ui()}});
C.HOOKS.commands.push(s=>{if(/^(foto|fotorealistisch|rendern?)$/.test(s)){if(KA())return 'Rechnen mit echtem Licht gibt es nur für Aussenansichten. Innen: «Bild speichern» oder «Stimmung (KI)».';fotoStart();return 'Foto wird gerechnet.'}
 const m=s.match(/^(?:sonne|schatten)\s*(\d{1,2})\.(\d{1,2})\.?\s*(\d{1,2})(?::(\d\d))?/);if(m){const r=cfg();r.datum=String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0');r.std=+m[3]+(+m[4]||0)/60;if(C.viewMode!=='d3'&&C.viewMode!=='beide')C.setView('d3');PNL='sonne';R.sunOn=true;sunChanged();ui();return 'Sonne am '+m[1]+'.'+m[2]+'. um '+hhmm(r.std)+'.'}});
window.__render=R;
C.render={standpunkt(id){const i=cfg().views.findIndex(v=>v.id===id);if(i>=0)useView(i)},standpunktNeu(){saveView();return cfg().views[cfg().views.length-1].id},mitGroesse:(W,H,fn)=>withSize([0,KA()&&W<H?H:W,H],fn),panel(k){PNL=k||'';ui()},get pnl(){return PNL},sun(){R.sunOn=true;if(!R.on)applySun();else R.dirty=true},savePic,cfg,licht(){R.sunOn=true;return applySun()},goView,sonne:sunNow,fotoEnde:()=>fotoEnd(true),beschaeftigt:()=>R.busy,sonneAus(){R.sunOn=false;sunDefault()}};// mod:studie Zugriff für den Prompt der Visualisierung
