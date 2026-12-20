// mod:ar – Haus in AR zeigen (Christian 18.12.2026: «mit der Georeferenzierung … das 3D von einem Haus an dem Standort anzeigen,
// wo es dann in Wirklichkeit steht … mit dem Tablet gerade vor Ort … sich bewegen … von aussen anschauen und auch wie reinlaufen.
// Das hat man auch auf dem Bürotisch stehen, so wie eine Holographie … die Kunden können das Haus drehen und anschauen.»)
// Statusleiste › 3D › «AR». Zwei Arten:
// 1. Auf dem Tisch: Modell 1:50/1:100/1:200 auf eine erkannte Fläche stellen, mit dem Finger drehen, mit zwei Fingern grösser/kleiner.
// 2. Vor Ort 1:1: an zwei bekannten Punkten ausrichten (Grenzpunkte der Parzelle aus dem Geometer, Hausecken = Baugespann).
//    Man zielt mit dem Tablet auf Punkt A am Boden, tippt «Punkt setzen», dann B. Drehung und Lage kommen aus den zwei Punkten,
//    die Höhe aus dem Terrain am Punkt A (±0.00 des Projekts). Der gemessene Abstand A–B wird mit dem Plan verglichen (Kontrolle).
//    GPS/Kompass allein sind dafür zu ungenau (5–10 m), darum zwei Punkte.
// Technik: Android (Chrome) über WebXR «immersive-ar» mit Hit-Test und DOM-Overlay. iPhone/iPad können kein WebXR: Datei .usdz für
// AR Quick Look (Tisch und 1:1, von Hand platzieren). Ausserdem .glb für andere AR-Apps. Am PC: Hinweis, das CAD am Tablet zu öffnen.
const C=window.CAD,THREE=C.THREE;
const $=s=>document.querySelector(s);
const esc=s=>C.esc(String(s??''));
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){}return''};
const MST=[[50,'1:50'],[100,'1:100'],[200,'1:200']];
const ST={art:ls('bzcad-ar-art')||'tisch',mst:+ls('bzcad-ar-mst')||100,a:ls('bzcad-ar-a')||'',b:ls('bzcad-ar-b')||'',xr:null,ios:false,frame:false,sess:null,msg:''};

/* ---------- Bezugspunkte: Hausecken (Baugespann) und Grenzpunkte ---------- */
const RICHT=['Ost','Nordost','Nord','Nordwest','West','Südwest','Süd','Südost'];
function richtung(v){const g=C.GEL&&C.GEL.G?C.GEL.G():{},w=RT(v,g.rot||0),a=Math.atan2(w[1],w[0])*180/Math.PI;return RICHT[((Math.round(a/45)%8)+8)%8]}
// gerade Zwischenpunkte weg (Ecken unter 4° Knick)
function ecken(P){const n=P.length;if(n<4)return P;return P.filter((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]];
 const x=Math.abs(u[0]*v[1]-u[1]*v[0])/(Math.hypot(...u)*Math.hypot(...v)||1);return x>Math.sin(4*Math.PI/180)})}
function punkte(){const L=[];let h=[];try{h=C.GEL&&C.GEL.footHull?C.GEL.footHull():[]}catch(e){h=[]}
 h=ecken(h);if(h.length){const c=C.centroid?C.centroid(h):h.reduce((s,p)=>[s[0]+p[0]/h.length,s[1]+p[1]/h.length],[0,0]);const n={};
  h.forEach((p,i)=>{const r=richtung([p[0]-c[0],p[1]-c[1]]);n[r]=(n[r]||0)+1;L.push({id:'h'+i,lab:'Hausecke '+r+(n[r]>1?' '+n[r]:''),p:[p[0],p[1]],art:'Baugespann'})})}
 let pz=[];try{pz=C.GEL&&C.GEL.G?C.GEL.G().parz||[]:[]}catch(e){pz=[]}
 pz.forEach((p,i)=>L.push({id:'g'+i,lab:'Grenzpunkt '+(i+1),p:[p[0],p[1]],art:'Grenzpunkt'}));
 return L}
const pkt=id=>punkte().find(q=>q.id===id);
function lvText(p){const G=C.geo;if(!G||!G.ok)return'';const e=G.toLV(p);return e?`LV95 ${Math.round(e[0]*100)/100} / ${Math.round(e[1]*100)/100}`:''}
// Terrain am Punkt gegenüber ±0.00 (m), ohne Gelände −0.22 wie im Kern
function terrain(p){try{return C.GEL&&C.GEL.tMass?C.GEL.tMass(p):-0.22}catch(e){return -0.22}}

/* ---------- Ausrichten an zwei Punkten ---------- */
// Plan: p = [x, y] (y Nord), im 3D (x, −y). Welt: w = {x,y,z} (AR-Raum, y oben).
// Rückgabe: Drehung um y (rad), Verschiebung, Abstand Plan/gemessen. Höhe: Boden an A = Terrain an A.
function ausrichten(pA,pB,wA,wB,hA=0){const dp=[pB[0]-pA[0],-(pB[1]-pA[1])],dw=[wB.x-wA.x,wB.z-wA.z];
 // rotY(θ) dreht in der Ebene (x, −z) gegen den Uhrzeigersinn
 const th=Math.atan2(-dw[1],dw[0])-Math.atan2(-dp[1],dp[0]),c=Math.cos(th),s=Math.sin(th);
 const ax=pA[0],az=-pA[1],rx=ax*c+az*s,rz=-ax*s+az*c;
 const lp=Math.hypot(...dp),lw=Math.hypot(...dw);
 return {th,pos:{x:wA.x-rx,y:wA.y-hA,z:wA.z-rz},plan:lp,gemessen:lw,diff:lw-lp}}

/* ---------- Modell fürs AR (Kopie ohne Schnitt) ---------- */
function modell(){const g=new THREE.Group(),src=C.model3;if(!src)return g;
 src.updateMatrixWorld(true);
 src.traverse(o=>{if(!o.isMesh||!o.visible)return;const m0=o.userData.std||o.material;if(!m0)return;
  const m=(Array.isArray(m0)?m0:[m0]).map(x=>{const k=x.clone();k.userData.tr=!!x.transparent;k.clippingPlanes=null;k.clipShadows=false;k.needsUpdate=true;return k});
  const k=new THREE.Mesh(o.geometry,m.length===1?m[0]:m);k.matrixAutoUpdate=false;k.matrix.copy(o.matrixWorld);k.name=o.name||'';g.add(k)});
 return g}
function bbox(g){const b=new THREE.Box3();g.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();const x=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);b.union(x)}});return b}

/* ---------- Dateien: USDZ (iPhone/iPad), GLB ---------- */
async function usdz(){const {USDZExporter}=await import('three/addons/exporters/USDZExporter.js');const s=new THREE.Scene();s.add(modell());
 const ab=await new USDZExporter().parseAsync(s);return new Blob([ab],{type:'model/vnd.usdz+zip'})}
async function glb(){const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');const s=new THREE.Scene();s.add(modell());
 const ab=await new GLTFExporter().parseAsync(s,{binary:true});return new Blob([ab],{type:'model/gltf-binary'})}
const name=()=>((C.M&&C.M.name)||'Projekt').replace(/[^\wäöüÄÖÜ\- ]+/g,'').trim()||'Projekt';
async function quickLook(){say('AR-Datei wird erstellt …');let b;try{b=await usdz()}catch(e){say('AR-Datei ging nicht: '+(e.message||e));return}
 if(ST.ios){const a=document.createElement('a');a.rel='ar';a.href=URL.createObjectURL(b);a.appendChild(document.createElement('img'));document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),1000);say('AR Quick Look öffnet sich.');return}
 await C.dl(name()+' AR.usdz',b,'model/vnd.usdz+zip');say('Datei .usdz gespeichert: auf dem iPhone/iPad antippen, dann «AR».')}
async function glbLaden(){say('Datei wird erstellt …');try{await C.dl(name()+' 3D.glb',await glb(),'model/gltf-binary');say('Datei .glb gespeichert (für AR-Apps und Android).')}catch(e){say('Ging nicht: '+(e.message||e))}}

/* ---------- Fähigkeiten des Geräts ---------- */
async function pruefen(){ST.frame=(()=>{try{return window.top!==window}catch(e){return true}})();
 ST.ios=(()=>{try{return document.createElement('a').relList.supports('ar')}catch(e){return false}})();
 ST.xr=false;try{ST.xr=!!(navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar'))}catch(e){ST.xr=false}
 return ST}

/* ---------- Dialog ---------- */
document.head.insertAdjacentHTML('beforeend',`<style id="arcss">
#arDlg{position:fixed;inset:0;background:rgba(20,30,40,.35);display:flex;align-items:center;justify-content:center;z-index:90}
#arDlg .ab{background:#fff;border-radius:12px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-size:13px;width:min(520px,94vw);max-height:92vh;overflow:auto}
#arDlg h3{margin:0 0 2px;font-size:15px}#arDlg .sub{color:#667;font-size:12px;margin:0 0 10px}
#arDlg .arts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}
#arDlg .arts button{text-align:left;border:1px solid #d5dbe2;background:#fff;border-radius:10px;padding:9px 11px;cursor:pointer;font:inherit}
#arDlg .arts button.on{border-color:#0a84ff;background:#f3f8ff;box-shadow:0 0 0 1px #0a84ff inset}#arDlg .arts b{display:block;font-size:13.5px}#arDlg .arts small{color:#667}
#arDlg label{display:flex;gap:8px;align-items:center;margin:0 0 7px}#arDlg label span{width:92px;color:#556;flex:none}#arDlg select{flex:1;font:inherit;padding:4px 6px;border:1px solid #cfd6de;border-radius:6px;min-width:0}
#arDlg .lv{font-size:11px;color:#8a96a3;margin:-4px 0 7px 100px}
#arDlg .hw{background:#fff7e0;border:1px solid #f0d98a;border-radius:8px;padding:7px 10px;color:#6b5200;font-size:12px;margin:8px 0}
#arDlg .ok{background:#eef7ee;border:1px solid #bfe0bf;border-radius:8px;padding:7px 10px;color:#245c24;font-size:12px;margin:8px 0}
#arDlg .fk{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:10px}
#arDlg .fk button{font:inherit;padding:6px 12px;border-radius:7px;border:1px solid #cfd6de;background:#fff;cursor:pointer}
#arDlg .fk button.pri{background:var(--akzent,#1f4e79);border-color:var(--akzent,#1f4e79);color:#fff}#arDlg .fk button:disabled{opacity:.45;cursor:default}
#arOv{position:fixed;inset:0;z-index:100;pointer-events:none;font:14px system-ui,sans-serif;color:#fff;touch-action:none}
#arOv .top{position:absolute;left:10px;right:10px;top:10px;background:rgba(0,0,0,.55);border-radius:10px;padding:8px 12px;pointer-events:auto}
#arOv .bot{position:absolute;left:10px;right:10px;bottom:16px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;pointer-events:auto}
#arOv button{font:inherit;font-size:15px;padding:10px 14px;border-radius:22px;border:0;background:rgba(255,255,255,.92);color:#111}
#arOv button.pri{background:#0a84ff;color:#fff}#arOv .zone{position:absolute;inset:70px 0 80px 0;pointer-events:auto}
</style>`);
let DLG=null;
function say(t){ST.msg=t;const e=DLG&&DLG.querySelector('[data-ar="msg"]');if(e)e.textContent=t;else C.say(t)}
async function open(){await pruefen();zu();DLG=document.createElement('div');DLG.id='arDlg';document.body.appendChild(DLG);zeichne();
 DLG.addEventListener('click',e=>{if(e.target===DLG){zu();return}const b=e.target.closest('[data-ar]');if(!b)return;const k=b.dataset.ar;
  if(k==='tisch'||k==='ort'){ST.art=k;ls('bzcad-ar-art',k);zeichne()}
  else if(k==='start')starten();else if(k==='usdz')quickLook();else if(k==='glb')glbLaden();else if(k==='zu')zu()});
 DLG.addEventListener('change',e=>{const s=e.target;if(s.dataset.arw==='mst'){ST.mst=+s.value;ls('bzcad-ar-mst',s.value)}if(s.dataset.arw==='a'){ST.a=s.value;ls('bzcad-ar-a',s.value)}if(s.dataset.arw==='b'){ST.b=s.value;ls('bzcad-ar-b',s.value)}zeichne()});
 document.addEventListener('keydown',esck,true)}
function esck(e){if(e.key==='Escape'&&DLG){e.stopPropagation();zu()}}
function zu(){if(DLG){DLG.remove();DLG=null;document.removeEventListener('keydown',esck,true)}}
function zeichne(){if(!DLG)return;const P=punkte();
 if(!P.find(q=>q.id===ST.a))ST.a=(P[0]||{}).id||'';if(!P.find(q=>q.id===ST.b)||ST.b===ST.a)ST.b=(P.find(q=>q.id!==ST.a&&q.art===(pkt(ST.a)||{}).art)||P.find(q=>q.id!==ST.a)||{}).id||'';
 const opts=sel=>P.map(q=>`<option value="${esc(q.id)}"${q.id===sel?' selected':''}>${esc(q.lab)}</option>`).join('');
 const A=pkt(ST.a),B=pkt(ST.b),dist=A&&B?Math.hypot(B.p[0]-A.p[0],B.p[1]-A.p[1]):0;
 const ort=ST.art==='ort';
 let hw='';
 if(ST.xr)hw=`<div class="ok">Dieses Gerät kann AR. ${ort?'Stell dich zu Punkt A, ziele auf den Boden und tippe «Punkt setzen», dann bei Punkt B.':'Ziele auf den Tisch, bis der Ring erscheint, und tippe «Hier hinstellen».'}</div>`;
 else if(ST.ios)hw=`<div class="ok">iPhone/iPad: «AR öffnen» zeigt das Haus mit AR Quick Look. ${ort?'Vor Ort 1:1 von Hand an die Profile schieben und drehen (iPad kann nicht an zwei Punkten ausrichten).':'Auf den Tisch stellen, mit zwei Fingern drehen und verkleinern.'}</div>`;
 else hw=`<div class="hw">Dieser Bildschirm hat keine Kamera für AR${ST.frame?' (oder das Fenster ist eingebettet)':''}. Öffne das CAD auf dem Tablet oder Handy: Android mit Chrome, iPad/iPhone mit Safari. Projekt mit Datei › Speichern unter (.bzcad) mitnehmen, oder hier die AR-Datei fürs iPad speichern.${/github\.io$/.test(location.hostname)?'':`<br>Im Vorschaufenster von claude.ai geht AR nicht. Projekt vorher über Datei › Speichern sichern, dann in der GitHub-Fassung öffnen:<br><a class="arweb" data-ar="web" href="https://fueglistallerag.github.io/faag-cad/" target="_blank" rel="noopener">Im Browser öffnen</a>`}</div>`;/* mod:raumfenster Knopf «Im Browser öffnen» */
 DLG.innerHTML=`<div class="ab" role="dialog" aria-modal="true" aria-label="AR"><h3>Haus in AR zeigen</h3><p class="sub">Mit Tablet oder Handy: auf dem Tisch als Modell oder vor Ort in echter Grösse, zum Herumgehen und Hineinlaufen.</p>
 <div class="arts"><button type="button" data-ar="tisch" class="${ort?'':'on'}"><b>Auf dem Tisch</b><small>Modell zum Drehen, für die Besprechung</small></button><button type="button" data-ar="ort" class="${ort?'on':''}"><b>Vor Ort 1:1</b><small>Am Bauplatz, an zwei Punkten ausgerichtet</small></button></div>
 ${ort?(P.length<2?`<div class="hw">Es braucht zwei Bezugspunkte: zuerst Wände zeichnen (Hausecken = Baugespann) oder Geometer-Daten laden (Grenzpunkte).</div>`:
  `<label><span>Punkt A</span><select data-arw="a">${opts(ST.a)}</select></label><div class="lv">${esc(lvText(A.p))}</div>
   <label><span>Punkt B</span><select data-arw="b">${opts(ST.b)}</select></label><div class="lv">${esc(lvText(B.p))}</div>
   <p class="sub">Abstand A–B im Plan: <b data-ar="dist">${dist.toFixed(2)} m</b>. Weiter auseinander = genauer. Terrain bei A: ${terrain(A.p).toFixed(2)} m gegenüber ±0.00.</p>`)
  :`<label><span>Massstab</span><select data-arw="mst">${MST.map(m=>`<option value="${m[0]}"${m[0]===ST.mst?' selected':''}>${m[1]}</option>`).join('')}</select></label>`}
 ${hw}<p class="sub" data-ar="msg">${esc(ST.msg||'')}</p>
 <div class="fk"><button type="button" data-ar="glb" title="3D-Datei .glb für AR-Apps (z. B. auf Android) speichern">Datei .glb</button><button type="button" data-ar="usdz" title="Datei .usdz für AR Quick Look auf iPhone/iPad">${ST.ios?'AR öffnen':'Datei fürs iPad (.usdz)'}</button>
 <button type="button" data-ar="zu">Schliessen</button><button type="button" class="pri" data-ar="start"${ST.xr&&!(ort&&P.length<2)?'':' disabled'}>AR starten</button></div></div>`}

/* ---------- WebXR-Sitzung ---------- */
const X={r:null,scene:null,model:null,hold:null,ret:null,src:null,space:null,hit:null,step:0,wA:null,wB:null,res:null,rot:0,sc:1,dy:0,durch:false,ov:null};
async function starten(){if(!ST.xr){say('Dieses Gerät kann kein WebXR-AR.');return}const ort=ST.art==='ort';const A=pkt(ST.a),B=pkt(ST.b);if(ort&&(!A||!B||A.id===B.id)){say('Zwei verschiedene Punkte wählen.');return}
 zu();const ov=document.createElement('div');ov.id='arOv';ov.innerHTML=`<div class="top" data-o="txt"></div><div class="zone" data-o="zone"></div><div class="bot" data-o="bot"></div>`;document.body.appendChild(ov);X.ov=ov;
 let s;try{s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay','local-floor'],domOverlay:{root:ov}})}catch(e){ov.remove();C.say('AR liess sich nicht starten: '+(e.message||e)+(ST.frame?' Im eingebetteten Fenster ist AR oft gesperrt: CAD in einem eigenen Browserfenster öffnen.':''));return}
 ST.sess=s;const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(window.devicePixelRatio);r.setSize(window.innerWidth,window.innerHeight);r.xr.enabled=true;r.outputColorSpace=THREE.SRGBColorSpace;
 r.domElement.style.display='none';document.body.appendChild(r.domElement);X.r=r;
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x8899aa,1.6));const d=new THREE.DirectionalLight(0xffffff,1.8);d.position.set(-3,8,4);sc.add(d);X.scene=sc;
 const cam=new THREE.PerspectiveCamera(70,1,.01,500);
 X.ret=new THREE.Mesh(new THREE.RingGeometry(.07,.09,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x0a84ff}));X.ret.matrixAutoUpdate=false;X.ret.visible=false;sc.add(X.ret);
 X.model=modell();X.hold=new THREE.Group();X.hold.visible=false;sc.add(X.hold);
 const b=bbox(X.model),c=b.getCenter(new THREE.Vector3());
 if(ort){X.hold.add(X.model)}else{const inner=new THREE.Group();inner.position.set(-c.x,-b.min.y,-c.z);inner.add(X.model);X.hold.add(inner);X.sc=1/ST.mst;X.hold.scale.setScalar(X.sc)}
 X.step=0;X.wA=X.wB=X.res=null;X.rot=0;X.dy=0;X.durch=false;
 await r.xr.setReferenceSpaceType('local');await r.xr.setSession(s);
 const vs=await s.requestReferenceSpace('viewer');X.src=await s.requestHitTestSource({space:vs});
 s.addEventListener('end',ende);
 ui();gesten();
 r.setAnimationLoop((t,frame)=>{if(!frame)return;const sp=r.xr.getReferenceSpace(),hs=frame.getHitTestResults(X.src);
  if(hs.length){const p=hs[0].getPose(sp);X.hit=p?p.transform:null;if(p){X.ret.visible=true;X.ret.matrix.fromArray(p.transform.matrix)}}else{X.hit=null;X.ret.visible=false}
  if(X.hold.visible&&!ort)X.ret.visible=false;
  r.render(sc,cam)})}
function hitPos(){if(!X.hit)return null;const p=X.hit.position;return {x:p.x,y:p.y,z:p.z}}
function ui(){const ort=ST.art==='ort',t=X.ov.querySelector('[data-o="txt"]'),bt=X.ov.querySelector('[data-o="bot"]');const A=pkt(ST.a),B=pkt(ST.b);let txt='',btn='';
 if(!ort){if(!X.hold.visible){txt=`Auf den Tisch zielen, bis der blaue Ring erscheint (${MST.find(m=>m[0]===ST.mst)[1]}).`;btn=`<button class="pri" data-x="hin">Hier hinstellen</button>`}
  else{txt='Mit einem Finger wischen = drehen, zwei Finger = grösser/kleiner.';btn=`<button data-x="hin">Neu hinstellen</button>`}}
 else{if(X.step===0){txt=`Zu Punkt A gehen: ${A.lab}. Ring genau auf den Punkt am Boden, dann tippen.`;btn=`<button class="pri" data-x="pkt">Punkt A setzen</button>`}
  else if(X.step===1){txt=`Jetzt Punkt B: ${B.lab}.`;btn=`<button class="pri" data-x="pkt">Punkt B setzen</button><button data-x="neu">Neu</button>`}
  else{const d=X.res.diff;txt=`Ausgerichtet. Abstand gemessen ${X.res.gemessen.toFixed(2)} m, Plan ${X.res.plan.toFixed(2)} m (${d>=0?'+':''}${(d*100).toFixed(0)} cm)`+(Math.abs(d)>.3?' – zu grosse Abweichung, bitte neu ausrichten.':'.');
   btn=`<button data-x="neu">Neu ausrichten</button><button data-x="dn">▼ 5 cm</button><button data-x="up">▲ 5 cm</button><button data-x="durch">${X.durch?'Voll':'Durchsichtig'}</button>`}}
 t.textContent=txt;bt.innerHTML=btn+`<button data-x="ende">Beenden</button>`;
 bt.onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;e.stopPropagation();const k=b.dataset.x;
  if(k==='ende'){ST.sess&&ST.sess.end();return}
  if(k==='hin'){const p=hitPos();if(!p){t.textContent='Noch keine Fläche erkannt – Tablet langsam bewegen.';return}X.hold.position.set(p.x,p.y,p.z);X.hold.rotation.y=X.rot;X.hold.visible=true;ui();return}
  if(k==='pkt'){const p=hitPos();if(!p){t.textContent='Noch kein Boden erkannt – Tablet langsam über den Boden bewegen.';return}
   if(X.step===0){X.wA=p;X.step=1;ui();return}X.wB=p;setzeOrt();X.step=2;ui();return}
  if(k==='neu'){X.step=0;X.hold.visible=false;ui();return}
  if(k==='up'||k==='dn'){X.dy+=k==='up'?.05:-.05;setzeOrt();return}
  if(k==='durch'){X.durch=!X.durch;X.model.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){m.transparent=X.durch||m.userData.tr;m.opacity=X.durch?.45:1;m.needsUpdate=true}});ui()}}}
function setzeOrt(){const A=pkt(ST.a),B=pkt(ST.b);X.res=ausrichten(A.p,B.p,X.wA,X.wB,terrain(A.p));X.hold.rotation.set(0,X.res.th,0);X.hold.position.set(X.res.pos.x,X.res.pos.y+X.dy,X.res.pos.z);X.hold.visible=true}
function gesten(){const z=X.ov.querySelector('[data-o="zone"]');let t0=null;
 z.addEventListener('touchstart',e=>{const T=e.touches;t0=T.length===1?{x:T[0].clientX,r:X.rot}:T.length===2?{d:Math.hypot(T[0].clientX-T[1].clientX,T[0].clientY-T[1].clientY),s:X.sc}:null},{passive:true});
 z.addEventListener('touchmove',e=>{if(!t0||ST.art==='ort'||!X.hold.visible)return;const T=e.touches;
  if(T.length===1&&t0.x!=null){X.rot=t0.r+(T[0].clientX-t0.x)/120;X.hold.rotation.y=X.rot}
  else if(T.length===2&&t0.d){const d=Math.hypot(T[0].clientX-T[1].clientX,T[0].clientY-T[1].clientY);X.sc=Math.min(1/20,Math.max(1/1000,t0.s*d/t0.d));X.hold.scale.setScalar(X.sc)}},{passive:true})}
function ende(){const r=X.r;if(r){r.setAnimationLoop(null);r.domElement.remove();r.dispose()}X.r=null;if(X.ov)X.ov.remove();X.ov=null;X.src=null;ST.sess=null;C.say('AR beendet.')}

C.ar={open,zu,punkte,ausrichten,modell,usdz,glb,pruefen,terrain,get ST(){return ST},get X(){return X}};
// Auch oben in der 3D-Leiste neben «Foto» und «Sonne» (dort, wo man im 3D nach Präsentation sucht)
function leiste(){const bar=$('#d3bar');if(bar&&!$('#ar_btn')){bar.insertAdjacentHTML('beforeend','<button class="ib" id="ar_btn" title="Haus in AR zeigen: auf dem Tisch als Modell oder vor Ort 1:1 (Tablet/Handy)">AR</button>');$('#ar_btn').onclick=open}}
leiste();setTimeout(leiste,0);setTimeout(leiste,800);
