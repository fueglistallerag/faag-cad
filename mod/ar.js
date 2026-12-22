// mod:ar – Haus in AR zeigen (Christian 18.12.2026: «mit der Georeferenzierung … das 3D von einem Haus an dem Standort anzeigen,
// wo es dann in Wirklichkeit steht … mit dem Tablet gerade vor Ort … sich bewegen … von aussen anschauen und auch wie reinlaufen.
// Das hat man auch auf dem Bürotisch stehen, so wie eine Holographie … die Kunden können das Haus drehen und anschauen.»)
// Statusleiste › 3D › «AR». Zwei Arten:
// 1. Auf dem Tisch: Modell 1:50/1:100/1:200 auf eine erkannte Fläche stellen, mit dem Finger drehen, mit zwei Fingern grösser/kleiner.
// 2. Vor Ort 1:1: an zwei bekannten Punkten ausrichten (Grenzpunkte der Parzelle aus dem Geometer, Hausecken = Baugespann).
//    Man zielt mit dem Tablet auf Punkt A am Boden, tippt «Punkt setzen», dann B. Drehung und Lage kommen aus den zwei Punkten,
//    die Höhe aus dem Terrain am Punkt A (±0.00 des Projekts). Der gemessene Abstand A–B wird mit dem Plan verglichen (Kontrolle).
//    GPS/Kompass allein sind dafür zu ungenau (5–10 m), darum zwei Punkte.
// 3. Baustelle (Christian 20.12.2026: «wenn wir Punkte auf der Baustelle haben und diese im Plan anwählen, referenziert sich das Modell
//    und wir können im 3D durch das Projekt laufen, um es zu kontrollieren und Mängel aufzunehmen»): Geschoss wählen, 2 oder mehr Ecken im
//    Plan antippen (Fang auf Wandflächen/Raumecken), auf der Baustelle dieselben Ecken antippen. Ausgleich nach kleinsten Quadraten mit
//    Restfehler je Punkt, Höhe = OK Rohdecke des Geschosses. Modell über dem Geschoss abgeschnitten, halb durchsichtig, Fachplaner-
//    Referenzmodelle (HLKS) bleiben ganz. «Mangel» = Punkt in der Bildmitte am Modell (Bauteil) mit Text; Foto danach (im AR lässt sich
//    das Kamerabild nicht speichern). Mängel = BCF-Themen Typ «Mangel» (C.M.bcf, eine Liste); im BAUZENTRO (C.bauzentro.mangel) direkt
//    als Mangel übergeben, sobald das CAD dort mit Anmeldung läuft. Genauigkeit ARCore ohne LiDAR: im Raum ±2–5 cm, übers Geschoss ±5–15 cm.
// Technik: Android (Chrome) über WebXR «immersive-ar» mit Hit-Test und DOM-Overlay. iPhone/iPad können kein WebXR: Datei .usdz für
// AR Quick Look (Tisch und 1:1, von Hand platzieren). Ausserdem .glb für andere AR-Apps. Am PC: Hinweis, das CAD am Tablet zu öffnen.
const C=window.CAD,THREE=C.THREE;
const $=s=>document.querySelector(s);
const esc=s=>C.esc(String(s??''));
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){}return''};
const MST=[[50,'1:50'],[100,'1:100'],[200,'1:200']];
const BAU=()=>{const M=C.M;if(!M.arbau)M.arbau={lv:M.cur,pts:[]};return M.arbau};
const ST={pick:false,art:ls('bzcad-ar-art')||'tisch',mst:+ls('bzcad-ar-mst')||100,a:ls('bzcad-ar-a')||'',b:ls('bzcad-ar-b')||'',xr:null,ios:false,frame:false,sess:null,msg:''};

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

// Mehrere Punkte: starre Lage (Drehung um y + Verschiebung) nach kleinsten Quadraten, Restfehler je Punkt in m.
function ausrichtenN(P,W,h=0){const n=Math.min(P.length,W.length);if(n<2)return null;
 const q=P.slice(0,n).map(p=>[p[0],-p[1]]),w=W.slice(0,n).map(v=>[v.x,v.z]);const cq=[0,0],cw=[0,0];
 for(let i=0;i<n;i++){cq[0]+=q[i][0]/n;cq[1]+=q[i][1]/n;cw[0]+=w[i][0]/n;cw[1]+=w[i][1]/n}
 let sxx=0,sxy=0;for(let i=0;i<n;i++){const a=[q[i][0]-cq[0],q[i][1]-cq[1]],b=[w[i][0]-cw[0],w[i][1]-cw[1]];
  // rotY(θ): (x,z) → (x c + z s, −x s + z c)
  sxx+=a[0]*b[0]+a[1]*b[1];sxy+=a[1]*b[0]-a[0]*b[1]}
 const th=Math.atan2(sxy,sxx),c=Math.cos(th),s=Math.sin(th),rot=p=>[p[0]*c+p[1]*s,-p[0]*s+p[1]*c];
 const rc=rot(cq),pos={x:cw[0]-rc[0],z:cw[1]-rc[1]};let y=0;for(let i=0;i<n;i++)y+=W[i].y/n;pos.y=y-h;
 const rest=q.map((p,i)=>{const r=rot(p);return Math.hypot(r[0]+pos.x-w[i][0],r[1]+pos.z-w[i][1])});
 return {th,pos,rest,max:Math.max(...rest)}}

/* ---------- Modell fürs AR (Kopie ohne Schnitt) ---------- */
// clip {lo,hi}: nur dieses Geschoss (Höhen in m), Referenzmodelle der Fachplaner (HLKS) bleiben ganz
function modell(clip){const g=new THREE.Group(),src=C.model3;if(!src)return g;
 src.updateMatrixWorld(true);const pl=clip?[new THREE.Plane(new THREE.Vector3(0,-1,0),clip.hi),new THREE.Plane(new THREE.Vector3(0,1,0),-clip.lo)]:null;
 src.traverse(o=>{if(!o.isMesh||!o.visible||o.userData.mangel)return;const m0=o.userData.std||o.material;if(!m0)return;const ref=!!o.userData.ref;
  const m=(Array.isArray(m0)?m0:[m0]).map(x=>{const k=x.clone();k.userData.tr=!!x.transparent;k.userData.op=x.opacity;k.clippingPlanes=pl&&!ref?pl:null;k.clipShadows=false;k.needsUpdate=true;return k});
  const k=new THREE.Mesh(o.geometry,m.length===1?m[0]:m);k.matrixAutoUpdate=false;k.matrix.copy(o.matrixWorld);k.name=o.name||'';k.userData.ids=o.userData.ids;k.userData.ref=o.userData.ref;g.add(k)});
 return g}
const lvAt=id=>(C.M.levels||[]).find(l=>l.id===id)||C.M.levels[0];
function lvClip(id){const L=(C.M.levels||[]).slice().sort((a,b)=>a.z-b.z),l=lvAt(id),i=L.indexOf(l),nx=L[i+1];return {lo:l.z-.3,hi:nx?nx.z-.25:l.z+(l.h||2.8)+.5}}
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
  if(k==='tisch'||k==='ort'||k==='bau'){ST.art=k;ls('bzcad-ar-art',k);zeichne()}
  else if(k==='pick')pickStart();else if(k==='pdel'){BAU().pts.splice(+b.dataset.i,1);C.commit();zeichne()}else if(k==='palle'){BAU().pts=[];C.commit();zeichne()}
  else if(k==='mfoto')fotoZu(b.dataset.g);else if(k==='mzeig'){zu();zeigeMangel(b.dataset.g)}else if(k==='mbz')anBauzentro()
  else if(k==='start')starten();else if(k==='usdz')quickLook();else if(k==='glb')glbLaden();else if(k==='zu')zu()});
 DLG.addEventListener('change',e=>{const s=e.target;if(s.dataset.arw==='mst'){ST.mst=+s.value;ls('bzcad-ar-mst',s.value)}if(s.dataset.arw==='a'){ST.a=s.value;ls('bzcad-ar-a',s.value)}if(s.dataset.arw==='b'){ST.b=s.value;ls('bzcad-ar-b',s.value)}if(s.dataset.arw==='lv'){const B=BAU();if(B.lv!==s.value){B.lv=s.value;B.pts=[];C.commit()}}zeichne()});
 document.addEventListener('keydown',esck,true)}
function esck(e){if(e.key==='Escape'&&DLG){e.stopPropagation();zu()}}
function zu(){if(DLG){DLG.remove();DLG=null;document.removeEventListener('keydown',esck,true)}}
function zeichne(){if(!DLG)return;const P=punkte();
 if(!P.find(q=>q.id===ST.a))ST.a=(P[0]||{}).id||'';if(!P.find(q=>q.id===ST.b)||ST.b===ST.a)ST.b=(P.find(q=>q.id!==ST.a&&q.art===(pkt(ST.a)||{}).art)||P.find(q=>q.id!==ST.a)||{}).id||'';
 const opts=sel=>P.map(q=>`<option value="${esc(q.id)}"${q.id===sel?' selected':''}>${esc(q.lab)}</option>`).join('');
 const A=pkt(ST.a),B=pkt(ST.b),dist=A&&B?Math.hypot(B.p[0]-A.p[0],B.p[1]-A.p[1]):0;
 const ort=ST.art==='ort',bau=ST.art==='bau';
 let hw='';
 if(ST.xr)hw=`<div class="ok">Dieses Gerät kann AR. ${bau?'Auf der Baustelle bei jeder gewählten Ecke den Ring genau in die Ecke am Boden setzen und tippen.':ort?'Stell dich zu Punkt A, ziele auf den Boden und tippe «Punkt setzen», dann bei Punkt B.':'Ziele auf den Tisch, bis der Ring erscheint, und tippe «Hier hinstellen».'}</div>`;
 else if(ST.ios)hw=`<div class="ok">iPhone/iPad: «AR öffnen» zeigt das Haus mit AR Quick Look. ${ort?'Vor Ort 1:1 von Hand an die Profile schieben und drehen (iPad kann nicht an zwei Punkten ausrichten).':'Auf den Tisch stellen, mit zwei Fingern drehen und verkleinern.'}</div>`;
 else hw=`<div class="hw">Dieser Bildschirm hat keine Kamera für AR${ST.frame?' (oder das Fenster ist eingebettet)':''}. Öffne das CAD auf dem Tablet oder Handy: Android mit Chrome, iPad/iPhone mit Safari. Projekt mit Datei › Speichern unter (.bzcad) mitnehmen, oder hier die AR-Datei fürs iPad speichern.${/github\.io$/.test(location.hostname)?'':`<br>Im Vorschaufenster von claude.ai geht AR nicht. Projekt vorher über Datei › Speichern unter sichern, dann in der GitHub-Fassung öffnen:<br><a class="arweb" data-ar="web" href="https://fueglistallerag.github.io/faag-cad/" target="_blank" rel="noopener">Im Browser öffnen</a>`}</div>`;/* mod:raumfenster Knopf «Im Browser öffnen» */
 DLG.innerHTML=`<div class="ab" role="dialog" aria-modal="true" aria-label="AR"><h3>Haus in AR zeigen</h3><p class="sub">Mit Tablet oder Handy: auf dem Tisch als Modell oder vor Ort in echter Grösse, zum Herumgehen und Hineinlaufen.</p>
 <div class="arts"><button type="button" data-ar="tisch" class="${ST.art==='tisch'?'on':''}"><b>Auf dem Tisch</b><small>Modell zum Drehen, für die Besprechung</small></button><button type="button" data-ar="ort" class="${ort?'on':''}"><b>Vor Ort 1:1</b><small>Am Bauplatz, an zwei Punkten ausgerichtet</small></button><button type="button" data-ar="bau" class="${bau?'on':''}" style="grid-column:1/3"><b>Baustelle kontrollieren</b><small>Im Gebäude: Ecken im Plan wählen, durchs Modell laufen, Mängel aufnehmen</small></button></div>
 ${bau?bauHtml():ort?(P.length<2?`<div class="hw">Es braucht zwei Bezugspunkte: zuerst Wände zeichnen (Hausecken = Baugespann) oder Geometer-Daten laden (Grenzpunkte).</div>`:
  `<label><span>Punkt A</span><select data-arw="a">${opts(ST.a)}</select></label><div class="lv">${esc(lvText(A.p))}</div>
   <label><span>Punkt B</span><select data-arw="b">${opts(ST.b)}</select></label><div class="lv">${esc(lvText(B.p))}</div>
   <p class="sub">Abstand A–B im Plan: <b data-ar="dist">${dist.toFixed(2)} m</b>. Weiter auseinander = genauer. Terrain bei A: ${terrain(A.p).toFixed(2)} m gegenüber ±0.00.</p>`)
  :`<label><span>Massstab</span><select data-arw="mst">${MST.map(m=>`<option value="${m[0]}"${m[0]===ST.mst?' selected':''}>${m[1]}</option>`).join('')}</select></label>`}
 ${hw}<p class="sub" data-ar="msg">${esc(ST.msg||'')}</p>
 <div class="fk"><button type="button" data-ar="glb" title="3D-Datei .glb für AR-Apps (z. B. auf Android) speichern">Datei .glb</button><button type="button" data-ar="usdz" title="Datei .usdz für AR Quick Look auf iPhone/iPad">${ST.ios?'AR öffnen':'Datei fürs iPad (.usdz)'}</button>
 <button type="button" data-ar="zu">Schliessen</button><button type="button" class="pri" data-ar="start"${ST.xr&&!(ort&&P.length<2)&&!(bau&&BAU().pts.length<2)?'':' disabled'}>AR starten</button></div></div>`}

/* ---------- Baustelle: Punkte im Plan wählen ---------- */
const f2=v=>(+v).toFixed(2);
function bauHtml(){const B=BAU(),L=(C.M.levels||[]).slice().sort((a,b)=>b.z-a.z);const n=B.pts.length,ms=maengel();
 const lvo=L.map(l=>`<option value="${esc(l.id)}"${l.id===B.lv?' selected':''}>${esc(l.name||l.id)}</option>`).join('');
 return `<label><span>Geschoss</span><select data-arw="lv">${lvo}</select></label>
 <p class="sub">Ecken, die du auf der Baustelle sicher findest (Wandecken, Raumecken am Boden). Mindestens 2, besser 3–4 weit auseinander.</p>
 <ol class="arpk" style="margin:0 0 8px;padding-left:20px">${B.pts.map((q,i)=>`<li style="margin:2px 0">${esc(q.lab)} <small style="color:#8a96a3">${f2(q.p[0])} / ${f2(q.p[1])}</small> <button type="button" data-ar="pdel" data-i="${i}" title="Punkt entfernen" style="border:0;background:none;color:#b3261e;cursor:pointer;font-size:15px">×</button></li>`).join('')}</ol>
 <div class="fk" style="justify-content:flex-start;margin:0 0 6px"><button type="button" data-ar="pick">+ Ecke im Plan antippen</button>${n?'<button type="button" data-ar="palle">Alle entfernen</button>':''}</div>
 ${n<2?`<div class="hw">Noch ${2-n} ${2-n===1?'Ecke':'Ecken'} im Plan antippen.</div>`:''}
 ${ms.length?`<p class="sub" style="margin-top:8px"><b>Mängel (${ms.length})</b> ${C.bauzentro&&C.bauzentro.mangel?'<button type="button" data-ar="mbz" style="font:inherit;font-size:12px">Ins BAUZENTRO übergeben</button>':'– Liste auch unter Zusammenarbeit mit Externen › BCF-Themen'}</p>
 <div style="max-height:150px;overflow:auto;border:1px solid #eef1f4;border-radius:8px">${ms.map(m=>`<div style="display:flex;gap:6px;align-items:center;padding:4px 8px;border-bottom:1px solid #eef1f4;font-size:12px">${m.foto?`<img src="${m.foto}" alt="" style="width:34px;height:26px;object-fit:cover;border-radius:3px">`:''}<span style="flex:1">${esc(m.title)}${m.bz?' <small style="color:#245c24">✓ BAUZENTRO</small>':''}</span><button type="button" data-ar="mzeig" data-g="${esc(m.guid)}" style="font:inherit;font-size:11.5px">Zeigen</button><button type="button" data-ar="mfoto" data-g="${esc(m.guid)}" style="font:inherit;font-size:11.5px">${m.foto?'Foto ersetzen':'+ Foto'}</button></div>`).join('')}</div>`:''}`}
let PICK=null;
function pickStart(){const B=BAU();zu();ST.pick=true;if(C.M.cur!==B.lv)C.setLevel(B.lv);const sv=C.viewMode;const setView=v=>(C.setView||window.__cad.setView)(v);if(C.viewMode!=='plan')setView('plan');
 const ban=document.createElement('div');ban.id='arPick';ban.style.cssText='position:fixed;left:50%;top:70px;transform:translateX(-50%);background:#1f4e79;color:#fff;padding:8px 14px;border-radius:20px;z-index:95;font:14px system-ui;box-shadow:0 4px 14px rgba(0,0,0,.25)';
 ban.innerHTML=`Punkt ${B.pts.length+1}: Ecke im Plan antippen <button type="button" style="margin-left:8px;border:0;border-radius:12px;padding:3px 10px;cursor:pointer">Fertig</button>`;document.body.appendChild(ban);
 const fertig=()=>{ST.pick=false;ban.remove();document.removeEventListener('pointerdown',down,true);PICK=null;markPick();open()};
 ban.querySelector('button').onclick=fertig;
 const down=e=>{if(!C.svg||!C.svg.contains(e.target))return;e.stopPropagation();e.preventDefault();const r=C.svg.getBoundingClientRect(),w=C.S2W(e.clientX-r.left,e.clientY-r.top);
  const sn=C.snapPoint(w,{faces:true,_nf:true});if(!sn||sn.kind!=='pt'){C.say('Keine Ecke getroffen – näher hineinzoomen und genau auf eine Wand- oder Raumecke tippen.');return}
  const q=sn.p;if(B.pts.some(x=>Math.hypot(x.p[0]-q[0],x.p[1]-q[1])<.05)){C.say('Diese Ecke ist schon gewählt.');return}
  B.pts.push({p:[q[0],q[1]],lab:eckName(q)});C.commit();C.say('Ecke '+B.pts.length+' gewählt.');ban.firstChild.textContent=`Punkt ${B.pts.length+1}: Ecke im Plan antippen `;
  markPick()};
 document.addEventListener('pointerdown',down,true);PICK={fertig};markPick()}
// gewählte Ecken im Plan als nummerierte Kreise (nur während der Wahl, Haken planDraw liefert SVG)
function markPick(){if(C.renderPlan)C.renderPlan()}
C.HOOKS.planDraw.push(lv=>{if(!ST.pick)return'';const B=BAU();if(lv&&lv!==B.lv)return'';return '<g id="arPickG">'+B.pts.map((q,i)=>{const P=C.W2S([q.p[0],q.p[1]]);if(!isFinite(P[0])||!isFinite(P[1]))return'';
 return `<circle cx="${P[0].toFixed(1)}" cy="${P[1].toFixed(1)}" r="11" fill="#0a84ff" fill-opacity=".85" stroke="#fff" stroke-width="2"/><text x="${P[0].toFixed(1)}" y="${(P[1]+4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${i+1}</text>`}).join('')+'</g>'});
function eckName(q){const M=C.M,B=BAU();const r=(M.rooms||[]).find(x=>x.lv===B.lv&&x.poly&&C.inPoly&&(C.inPoly(q,x.poly)||x.poly.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02)));
 const c=r?C.centroid(r.poly):null,dir=c?richtung([q[0]-c[0],q[1]-c[1]]):'';return r?('Ecke '+dir+' '+(r.name||r.nutz||'Raum')):'Ecke '+f2(q[0])+' / '+f2(q[1])}

/* ---------- Mängel (eine Liste: BCF-Themen Typ «Mangel») ---------- */
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'m'+Date.now().toString(36)+Math.random().toString(36).slice(2);
const maengel=()=>(C.M.bcf||[]).filter(t=>t.typ==='Mangel');
function neuerMangel(o){const L=C.M.bcf||(C.M.bcf=[]);const n=maengel().length+1;
 const t={guid:uuid(),title:o.title||('Mangel '+n),desc:o.desc||'',status:'Offen',typ:'Mangel',autor:(C.pkGet&&C.pkGet().gez)||'Büro',datum:new Date().toISOString(),
  comps:o.id?[{g:C.austausch&&C.austausch.ifcGuid?C.austausch.ifcGuid(o.id):o.id,id:o.id}]:[],view:{mode:'d3',p:o.cam,t:o.pos,fov:50},snap:null,pos:o.pos,lv:o.lv,ort:o.ort||'',quelle:'AR'};
 L.push(t);C.commit();if(C.bauzentro&&C.bauzentro.mangel)anBauzentro();return t}
function fotoZu(g){const t=maengel().find(m=>m.guid===g);if(!t)return;const i=document.createElement('input');i.type='file';i.accept='image/*';i.capture='environment';
 i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return;const im=new Image();im.onload=()=>{const w=Math.min(1280,im.width),h=Math.round(w*im.height/im.width),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);
  t.foto=c.toDataURL('image/jpeg',.8);t.snap=t.foto;URL.revokeObjectURL(im.src);C.commit();zeichne();C.say('Foto beim Mangel gespeichert.')};im.src=URL.createObjectURL(f)};i.click()}
function zeigeMangel(g){const t=maengel().find(m=>m.guid===g);if(!t||!t.pos)return;const setView=v=>(C.setView||window.__cad.setView)(v);if(C.viewMode!=='d3')setView('d3');
 setTimeout(()=>{const P=new THREE.Vector3(...t.pos),c=t.view&&t.view.p?new THREE.Vector3(...t.view.p):P.clone().add(new THREE.Vector3(-2.5,1.2,2.5));C.ctl.target.copy(P);C.cam.position.copy(c);C.ctl.update();if(C.wake3)C.wake3()},150)}
// BAUZENTRO: übergibt jeden noch nicht übergebenen Mangel; C.bauzentro.mangel(m) → Promise {id} (stellt die Einbindung im BAUZENTRO bereit)
async function anBauzentro(){const B=C.bauzentro;if(!B||!B.mangel)return 0;let n=0;
 for(const t of maengel()){if(t.bz)continue;try{const lv=lvAt(t.lv)||{};const r=await B.mangel({titel:t.title,text:t.desc,ort:t.ort||((lv.name||'')+(t.ort?'':'')),geschoss:lv.name||t.lv,bauteil:(t.comps[0]||{}).id||null,ifcGuid:(t.comps[0]||{}).g||null,
   lage:t.pos?{x:t.pos[0],y:-t.pos[2],z:t.pos[1]}:null,lv95:t.pos&&C.geo&&C.geo.ok?C.geo.toLV([t.pos[0],-t.pos[2]]):null,foto:t.foto||null,datum:t.datum,guid:t.guid});
  if(r&&r.id){t.bz=r.id;n++}}catch(e){C.say('Übergabe ans BAUZENTRO ging nicht: '+(e.message||e));break}}
 if(n){C.commit();C.say(n+(n===1?' Mangel':' Mängel')+' ins BAUZENTRO übergeben.');zeichne()}return n}
// rote Nadeln im 3D (Hauptansicht)
C.HOOKS.build3.push(model3=>{const ms=maengel().filter(m=>m.pos);if(!ms.length)return;const mat=new THREE.MeshBasicMaterial({color:0xd92d20}),g=new THREE.SphereGeometry(.09,16,12),st=new THREE.CylinderGeometry(.012,.012,.35,6);
 for(const m of ms){const k=new THREE.Mesh(g,mat);k.position.set(m.pos[0],m.pos[1]+.35,m.pos[2]);k.userData.mangel=m.guid;model3.add(k);const s2=new THREE.Mesh(st,mat);s2.position.set(m.pos[0],m.pos[1]+.175,m.pos[2]);s2.userData.mangel=m.guid;model3.add(s2)}});

/* ---------- WebXR-Sitzung ---------- */
const X={r:null,scene:null,model:null,hold:null,ret:null,src:null,space:null,hit:null,step:0,wA:null,wB:null,W:[],res:null,rot:0,sc:1,dy:0,durch:false,ov:null,cam:null,pins:null,mform:false};
async function starten(){if(!ST.xr){say('Dieses Gerät kann kein WebXR-AR.');return}const art=ST.art,ort=art==='ort',bau=art==='bau';const A=pkt(ST.a),B=pkt(ST.b);
 if(ort&&(!A||!B||A.id===B.id)){say('Zwei verschiedene Punkte wählen.');return}if(bau&&BAU().pts.length<2){say('Zuerst mindestens 2 Ecken im Plan antippen.');return}
 zu();const ov=document.createElement('div');ov.id='arOv';ov.innerHTML=`<div class="top" data-o="txt"></div><div class="zone" data-o="zone"></div><div class="kreuz" data-o="kreuz" style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.4);display:none"></div><div class="mf" data-o="mf" style="display:none;position:absolute;left:10px;right:10px;top:70px;background:rgba(255,255,255,.96);color:#111;border-radius:12px;padding:10px;pointer-events:auto"></div><div class="bot" data-o="bot"></div>`;document.body.appendChild(ov);X.ov=ov;
 let s;try{s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay','local-floor'],domOverlay:{root:ov}})}catch(e){ov.remove();C.say('AR liess sich nicht starten: '+(e.message||e)+(ST.frame?' Im eingebetteten Fenster ist AR oft gesperrt: CAD in einem eigenen Browserfenster öffnen.':''));return}
 ST.sess=s;const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(window.devicePixelRatio);r.setSize(window.innerWidth,window.innerHeight);r.xr.enabled=true;r.outputColorSpace=THREE.SRGBColorSpace;r.localClippingEnabled=true;
 r.domElement.style.display='none';document.body.appendChild(r.domElement);X.r=r;
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x8899aa,1.6));const d=new THREE.DirectionalLight(0xffffff,1.8);d.position.set(-3,8,4);sc.add(d);X.scene=sc;
 const cam=new THREE.PerspectiveCamera(70,1,.01,500);X.cam=cam;
 X.ret=new THREE.Mesh(new THREE.RingGeometry(.07,.09,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x0a84ff}));X.ret.matrixAutoUpdate=false;X.ret.visible=false;sc.add(X.ret);
 X.model=modell(bau?lvClip(BAU().lv):null);X.hold=new THREE.Group();X.hold.visible=false;sc.add(X.hold);
 const b=bbox(X.model),c=b.getCenter(new THREE.Vector3());
 if(ort||bau){X.hold.add(X.model)}else{const inner=new THREE.Group();inner.position.set(-c.x,-b.min.y,-c.z);inner.add(X.model);X.hold.add(inner);X.sc=1/ST.mst;X.hold.scale.setScalar(X.sc)}
 X.pins=new THREE.Group();X.hold.add(X.pins);pinsAR();
 X.step=0;X.wA=X.wB=X.res=null;X.W=[];X.rot=0;X.dy=0;X.durch=false;X.mform=false;if(bau)durch(true);
 await r.xr.setReferenceSpaceType('local');await r.xr.setSession(s);
 const vs=await s.requestReferenceSpace('viewer');X.src=await s.requestHitTestSource({space:vs});
 s.addEventListener('end',ende);
 ui();gesten();
 r.setAnimationLoop((t,frame)=>{if(!frame)return;const sp=r.xr.getReferenceSpace(),hs=frame.getHitTestResults(X.src);
  if(hs.length){const p=hs[0].getPose(sp);X.hit=p?p.transform:null;if(p){X.ret.visible=true;X.ret.matrix.fromArray(p.transform.matrix)}}else{X.hit=null;X.ret.visible=false}
  if(X.hold.visible&&!ort&&!bau)X.ret.visible=false;if(bau&&X.step>=99)X.ret.visible=false;
  r.render(sc,cam)})}
function hitPos(){if(!X.hit)return null;const p=X.hit.position;return {x:p.x,y:p.y,z:p.z}}
function durch(on){X.durch=on;X.model.traverse(o=>{if(o.isMesh&&!o.userData.ref)for(const m of [].concat(o.material)){m.transparent=on||m.userData.tr;m.opacity=on?.45:(m.userData.op??1);m.depthWrite=!on;m.needsUpdate=true}})}
function pinsAR(){if(!X.pins)return;X.pins.clear();const mat=new THREE.MeshBasicMaterial({color:0xd92d20,depthTest:false}),g=new THREE.SphereGeometry(.05,12,8);
 for(const m of maengel())if(m.pos){const k=new THREE.Mesh(g,mat);k.position.set(...m.pos);k.renderOrder=9;X.pins.add(k)}}
function ui(){const art=ST.art,ort=art==='ort',bau=art==='bau',t=X.ov.querySelector('[data-o="txt"]'),bt=X.ov.querySelector('[data-o="bot"]'),kr=X.ov.querySelector('[data-o="kreuz"]');const A=pkt(ST.a),B=pkt(ST.b),BP=BAU().pts;let txt='',btn='';kr.style.display='none';
 if(bau){if(X.step<BP.length){const q=BP[X.step];txt=`Ecke ${X.step+1} von ${BP.length}: ${q.lab}. Ring genau in die Ecke am Boden setzen, dann tippen.`;btn=`<button class="pri" data-x="bpkt">Ecke ${X.step+1} setzen</button>`+(X.step?`<button data-x="neu">Neu</button>`:'')+(X.step>=2?`<button data-x="bfertig">Fertig (${X.step} Ecken)</button>`:'')}
  else{const R=X.res,cm=v=>Math.round(v*100);txt=`Ausgerichtet an ${R.rest.length} Ecken. Abweichung je Ecke: ${R.rest.map(cm).join(' / ')} cm`+(R.rest.length===2?' (mit 2 Ecken keine Kontrolle – 3. Ecke empfohlen)':'')+(R.max>.1?' – zu gross, bitte neu ausrichten.':'.');
   kr.style.display='block';btn=`<button class="pri" data-x="mangel">Mangel</button><button data-x="neu">Neu ausrichten</button><button data-x="dn">▼</button><button data-x="up">▲</button><button data-x="durch">${X.durch?'Voll':'Durchsichtig'}</button>`}}
 else if(!ort){if(!X.hold.visible){txt=`Auf den Tisch zielen, bis der blaue Ring erscheint (${MST.find(m=>m[0]===ST.mst)[1]}).`;btn=`<button class="pri" data-x="hin">Hier hinstellen</button>`}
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
  if(k==='bpkt'){const p=hitPos();if(!p){t.textContent='Noch kein Boden erkannt – Tablet langsam über den Boden bewegen.';return}X.W[X.step]=p;X.step++;if(X.step>=BP.length)setzeBau();ui();return}
  if(k==='bfertig'){X.step=BP.length;BAU().pts=BP.slice(0,X.W.length);setzeBau();ui();return}
  if(k==='neu'){X.step=0;X.W=[];X.hold.visible=false;ui();return}
  if(k==='up'||k==='dn'){X.dy+=k==='up'?.02:-.02;if(bau)setzeBau();else setzeOrt();return}
  if(k==='durch'){durch(!X.durch);ui();return}
  if(k==='mangel'){mangelForm();return}}}
function setzeOrt(){const A=pkt(ST.a),B=pkt(ST.b);X.res=ausrichten(A.p,B.p,X.wA,X.wB,terrain(A.p));X.hold.rotation.set(0,X.res.th,0);X.hold.position.set(X.res.pos.x,X.res.pos.y+X.dy,X.res.pos.z);X.hold.visible=true}
function setzeBau(){const B=BAU(),lv=lvAt(B.lv);X.res=ausrichtenN(B.pts.map(q=>q.p),X.W,lv.z);X.hold.rotation.set(0,X.res.th,0);X.hold.position.set(X.res.pos.x,X.res.pos.y+X.dy,X.res.pos.z);X.hold.visible=true;X.hold.updateMatrixWorld(true)}
// Mangel: Strahl durch die Bildmitte → Modell (Bauteil) oder sonst Boden/Wand der Baustelle
function zielpunkt(){const ray=new THREE.Raycaster(),cam=X.r.xr.getCamera();ray.setFromCamera(new THREE.Vector2(0,0),cam);X.hold.updateMatrixWorld(true);
 const h=ray.intersectObjects(X.model.children,true).find(x=>x.object.isMesh);const inv=X.hold.matrixWorld.clone().invert();
 let P=null,id=null;if(h){P=h.point.clone();const ids=h.object.userData.ids;id=ids&&h.faceIndex!=null?ids[h.faceIndex]:null}else if(X.hit){const q=X.hit.position;P=new THREE.Vector3(q.x,q.y,q.z)}
 if(!P)return null;const cp=new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv);P.applyMatrix4(inv);return {pos:[P.x,P.y,P.z],cam:[cp.x,cp.y,cp.z],id}}
function mangelForm(){const z=zielpunkt(),f=X.ov.querySelector('[data-o="mf"]');if(!z){X.ov.querySelector('[data-o="txt"]').textContent='Nichts getroffen – Kreis in der Mitte auf die Stelle richten.';return}
 const el=z.id&&C.findAny?C.findAny(z.id):null,bt=el?(C.kindOf?C.kindOf(z.id):'Bauteil'):'';const B=BAU(),lv=lvAt(B.lv);
 f.style.display='block';X.mform=true;f.innerHTML=`<b>Mangel</b> <small>${esc(lv.name||'')}${bt?' · '+esc(bt)+' '+esc(z.id):''}</small><input data-m="t" placeholder="Kurz: z.B. Steckdose fehlt" style="display:block;width:100%;box-sizing:border-box;margin:6px 0;padding:8px;font:inherit;border:1px solid #ccd;border-radius:8px"><textarea data-m="d" rows="2" placeholder="Beschreibung (optional)" style="display:block;width:100%;box-sizing:border-box;padding:8px;font:inherit;border:1px solid #ccd;border-radius:8px"></textarea>
 <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button data-m="ab">Abbrechen</button><button data-m="ok" class="pri">Speichern</button></div><small style="color:#667">Foto danach in der Mängelliste (+ Foto).</small>`;
 f.onclick=e=>{const b=e.target.closest('[data-m]');if(!b||b.tagName!=='BUTTON')return;e.stopPropagation();if(b.dataset.m==='ok'){const t=f.querySelector('[data-m="t"]').value.trim(),d=f.querySelector('[data-m="d"]').value.trim();
   neuerMangel({title:t||undefined,desc:d,pos:z.pos,cam:z.cam,id:z.id,lv:B.lv,ort:(lv.name||'')+(bt?', '+bt:'')});pinsAR();X.ov.querySelector('[data-o="txt"]').textContent='Mangel '+maengel().length+' gespeichert.'}
  f.style.display='none';X.mform=false};setTimeout(()=>{const i=f.querySelector('input');i&&i.focus()},50)}
function gesten(){const z=X.ov.querySelector('[data-o="zone"]');let t0=null;
 z.addEventListener('touchstart',e=>{const T=e.touches;t0=T.length===1?{x:T[0].clientX,r:X.rot}:T.length===2?{d:Math.hypot(T[0].clientX-T[1].clientX,T[0].clientY-T[1].clientY),s:X.sc}:null},{passive:true});
 z.addEventListener('touchmove',e=>{if(!t0||ST.art!=='tisch'||!X.hold.visible)return;const T=e.touches;
  if(T.length===1&&t0.x!=null){X.rot=t0.r+(T[0].clientX-t0.x)/120;X.hold.rotation.y=X.rot}
  else if(T.length===2&&t0.d){const d=Math.hypot(T[0].clientX-T[1].clientX,T[0].clientY-T[1].clientY);X.sc=Math.min(1/20,Math.max(1/1000,t0.s*d/t0.d));X.hold.scale.setScalar(X.sc)}},{passive:true})}
function ende(){const r=X.r;if(r){r.setAnimationLoop(null);r.domElement.remove();r.dispose()}X.r=null;if(X.ov)X.ov.remove();X.ov=null;X.src=null;ST.sess=null;C.say('AR beendet.');if(ST.art==='bau'&&maengel().length){C.build3&&C.build3();open()}}

C.ar={open,zu,punkte,ausrichten,ausrichtenN,modell,lvClip,usdz,glb,pruefen,terrain,maengel,neuerMangel,anBauzentro,zeigeMangel,pickStart,get PICK(){return PICK},get ST(){return ST},get X(){return X}};
// Auch oben in der 3D-Leiste neben «Foto» und «Sonne» (dort, wo man im 3D nach Präsentation sucht)
function leiste(){const bar=$('#d3bar');if(bar&&!$('#ar_btn')){bar.insertAdjacentHTML('beforeend','<button class="ib" id="ar_btn" title="Haus in AR zeigen: auf dem Tisch als Modell oder vor Ort 1:1 (Tablet/Handy)">AR</button>');$('#ar_btn').onclick=open}}
leiste();setTimeout(leiste,0);setTimeout(leiste,800);
