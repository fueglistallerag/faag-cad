// mod:zeichnen3d – Zeichnen direkt im 3D (Christian 17.12.2026: «ein bisschen wie SketchUp … die richtigen Wände gerade so
// zeichnen, wie sie kommen müssen»).
// Im 3D (und in «Grundriss + 3D») arbeiten dieselben Werkzeuge wie im Grundriss: Wand (W), Raum (R), Fenster (F), Tür (T),
// Treppe (S). Arbeitsebene = OK Rohdecke des aktiven Geschosses. Die Maus trifft die Ebene (Raycaster), der Fang ist der des
// Grundrisses (Kern snapPoint/wallSnap und mod/fang.js: Endpunkte, Ecken, Kanten, Wandachsen, Winkelfang), die Länge wird wie im
// Grundriss eingetippt (Befehlszeile). Während des Ziehens wächst die Wand als halbtransparenter Körper in Typ-Dicke und
// Geschosshöhe, das Mass steht daneben. Gespeichert wird mit denselben Kernfunktionen (addWall, addRoom, placeOpening, mkStair),
// Grundriss/Schnitt/Fassade folgen von selbst, Ctrl+Z holt zurück.
// Kamera: linke Taste zeichnet, rechte/mittlere Taste oder Alt+Ziehen dreht (Shift+rechts verschiebt), Mausrad zoomt zur Maus.
// Shift+Klick auf eine Bodenfläche eines anderen Geschosses setzt die Arbeitsebene dorthin.
// Pro Mausbewegung ändert sich nur das Vorschau-Mesh; das Modell wird erst nach dem Klick neu aufgebaut.
const C=window.CAD;const H=C.HOOKS;
const TL=new Set(['wall','room','fenster','tuer','treppe']);
// Kern setTool: diese Werkzeuge bleiben im 3D (sonst springt die Ansicht in den Grundriss)
(H.tool3=H.tool3||[]).push(t=>TL.has(t)||t==='sel');// Wählen (auch Esc) bleibt ebenfalls im 3D: Klick wählt dort
const on3=()=>C.viewMode==='d3'||C.viewMode==='beide';
const act=()=>on3()&&TL.has(C.tool)&&!!C.renderer;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const f2=v=>(Math.round(v*100)/100).toFixed(2);
const lvc=()=>C.lvOf(C.M.cur);
const zW=()=>{const l=lvc();return l?l.z:0};

/* ---------- Vorschau-Objekte (einmal angelegt, nur verschoben) ---------- */
let G=null,WM,OM,RM,MK,GR;
function mk(){if(G)return;const T=C.THREE;G=new T.Group();G.name='zeichnen3d';
 const m=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,transparent:true,opacity:.45,depthWrite:false,roughness:.6},o||{}));
 const box=()=>new T.BoxGeometry(1,1,1);
 WM=new T.Mesh(box(),m(0x0a84ff));WM.add(new T.LineSegments(new T.EdgesGeometry(WM.geometry),new T.LineBasicMaterial({color:0x0a5bd6})));
 OM=new T.Mesh(box(),m(0x2fb344,{opacity:.6,depthTest:false}));OM.renderOrder=998;OM.add(new T.LineSegments(new T.EdgesGeometry(OM.geometry),new T.LineBasicMaterial({color:0x1d7a2c})));
 RM=new T.Mesh(box(),m(0x0a84ff,{opacity:.22}));RM.add(new T.LineSegments(new T.EdgesGeometry(RM.geometry),new T.LineBasicMaterial({color:0x0a84ff})));
 MK=new T.Mesh(new T.SphereGeometry(1,16,10),new T.MeshBasicMaterial({color:0xe8590c,depthTest:false,transparent:true}));MK.renderOrder=999;
 GR=new T.GridHelper(60,60,0x7aa7d9,0xb9cde3);GR.material.transparent=true;GR.material.opacity=.45;GR.material.depthWrite=false;
 for(const o of [WM,OM,RM,MK,GR]){o.visible=false;o.raycast=()=>{};o.traverse(x=>x.raycast=()=>{});G.add(o)}
 C.scene.add(G)}
const LAB=document.createElement('div');LAB.id='z3Len';LAB.style.cssText='position:fixed;z-index:1700;display:none;background:#fff;border:1.5px solid #0a84ff;border-radius:6px;padding:1px 6px;font:600 12px system-ui,sans-serif;color:#0a2540;pointer-events:none;transform:translate(-50%,-50%)';
const TIP=document.createElement('div');TIP.id='z3Tip';TIP.style.cssText='position:fixed;z-index:1700;display:none;background:#16181d;color:#fff;border-radius:4px;padding:2px 6px;font:11px system-ui,sans-serif;opacity:.88;pointer-events:none';
const HEAD=document.createElement('div');HEAD.id='z3Head';HEAD.style.cssText='position:absolute;left:10px;bottom:10px;z-index:30;display:none;background:rgba(255,255,255,.94);border:1px solid #c9d6e6;border-radius:8px;padding:5px 10px;font:12px system-ui,sans-serif;color:#0a2540;pointer-events:none;box-shadow:0 4px 14px rgba(10,37,64,.08)';
function addDom(){if(!document.body)return;if(!LAB.parentNode)document.body.appendChild(LAB);if(!TIP.parentNode)document.body.appendChild(TIP);const h=C.host||document.querySelector('#three');if(h&&!HEAD.parentNode)h.appendChild(HEAD)}
document.addEventListener('DOMContentLoaded',addDom);

/* ---------- Strahl und Massstab ---------- */
function ndc(e){const r=C.renderer.domElement.getBoundingClientRect();return{r,v:new C.THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)}}
function ray(e){const {v}=ndc(e),rc=new C.THREE.Raycaster();rc.setFromCamera(v,C.cam);return rc}
function onPlane(e){const T=C.THREE,rc=ray(e),P=new T.Vector3();if(!rc.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-zW()),P))return null;
 // nicht hinter den Horizont: zu flache Strahlen begrenzen
 if(P.distanceTo(C.cam.position)>300)return null;return P}
// Pixel je Meter an der Stelle P (für die Fangtoleranz des Grundrisses)
function ppm(P){const T=C.THREE,cam=C.cam,r=C.renderer.domElement.getBoundingClientRect(),dir=new T.Vector3();cam.getWorldDirection(dir);const d=Math.max(.3,P.clone().sub(cam.position).dot(dir));
 return r.height/(2*d*Math.tan(cam.fov*Math.PI/360))}
// Fang des Grundrisses aufrufen, als ob man im Grundriss mit diesem Massstab zeichnete (fang.js prüft viewMode)
function asPlan(s,fn){const vm=C.viewMode,s0=C.pv.s;C.viewMode='plan';C.pv.s=s;try{return fn()}finally{C.viewMode=vm;C.pv.s=s0}}
const scr=(x,y,z)=>{const r=C.renderer.domElement.getBoundingClientRect(),v=C.T3(x,y,z).project(C.cam);return v.z>1?null:[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]};

/* ---------- Zustand je Mausbewegung ---------- */
let S=null;// {p (Fangpunkt), lab, kind, open:{w,t,T,bad}}
function wallT(){try{return C.tw({type:C.wtype})}catch(_){const t=C.WT[C.wtype];return t?t.layers.reduce((s,l)=>s+l[1],0):.2}}
function track(e){if(!act())return null;C.joints();const P=onPlane(e);const tool=C.tool;
 if(tool==='fenster'||tool==='tuer'){const o=openAt(e,P);S={open:o,p:P?[P.x,-P.z]:null,e};return S}
 if(!P){S=null;return null}const p=[P.x,-P.z],k=ppm(P)*.8;let q,lab='',kind=null;
 asPlan(k,()=>{if(tool==='wall'){q=C.wallSnap(p,{altKey:false,shiftKey:false})}else{const r=C.snapPoint(p,{faces:true});q=r.p;C.snapInfo=r}
  const si=C.snapInfo;if(si){lab=si.lab||(si.kind==='pt'?'Ecke':si.kind==='edge'?'Wandachse':si.kind==='below'?'Geschoss darunter':'');kind=si.kind||(si.fang?si.fk:null)}});
 C.cursor=q;const dp=C.drawPts||[];C.preview=tool==='wall'&&dp.length?{type:'wall',pts:[dp[dp.length-1],q]}:null;// Länge tippen (mod/fang.js) nimmt die Richtung aus der Vorschau
 S={p:q,lab,kind,e};return S}
function openAt(e,P){const tool=C.tool,M=C.M;let w=null,al=0;
 try{const h=ray(e).intersectObjects(C.pick||[])[0];const id=h&&h.object.userData.ids&&h.object.userData.ids[h.faceIndex];
  if(id){const k=C.kindOf(id);w=k==='wall'?M.walls.find(x=>x.id===id):k==='open'?M.walls.find(x=>x.id===(M.open.find(o=>o.id===id)||{}).wall):null;
   if(w){const I=C.infC.get(w.id)||C.info(w);al=dot(sub([h.point.x,-h.point.z],I.a),I.u)}}}catch(_){}
 if(!w&&P){const r=C.wallAt([P.x,-P.z],.4);if(r){w=r.w;al=r.al}}
 if(!w)return null;const T=(tool==='fenster'?C.FTPL:C.TTPL).find(x=>x.id===(tool==='fenster'?C.ftpl:C.ttpl))||(tool==='fenster'?C.FTPL[0]:C.TTPL[0]);
 const t0=Math.round(al/C.gs())*C.gs(),f=C.fitOpening(w,t0,T.w);return{w,t:f.t??t0,T,bad:f.err}}

/* ---------- Vorschau zeichnen (nur Vorschau-Meshes) ---------- */
function show(){mk();addDom();const T=C.THREE,z=zW(),lv=lvc(),h=lv?lv.h:2.6;
 GR.visible=true;GR.position.set(Math.round(C.ctl.target.x),z+.004,Math.round(C.ctl.target.z));
 WM.visible=OM.visible=RM.visible=MK.visible=false;LAB.style.display='none';TIP.style.display='none';
 const tool=C.tool,dp=C.drawPts||[];
 if(S&&S.p&&tool!=='fenster'&&tool!=='tuer'){const P=C.T3(S.p[0],S.p[1],z+.01),s=Math.max(.025,6/ppm(P));MK.position.copy(P);MK.scale.setScalar(s);MK.visible=true;MK.material.color.set(S.kind?0xe8590c:0x0a84ff)}
 if(S&&S.p&&dp.length){const a=dp[dp.length-1],b=S.p,L=len(sub(b,a));
  if(tool==='wall'&&L>.01){const t=wallT(),m=mul(add(a,b),.5);WM.scale.set(L,h,t);WM.position.copy(C.T3(m[0],m[1],z+h/2));WM.rotation.set(0,Math.atan2(b[1]-a[1],b[0]-a[0]),0);WM.visible=true;lab3(m,z+h+.15,f2(L))}
  if(tool==='room'){const a0=dp[0],dx=Math.abs(b[0]-a0[0]),dy=Math.abs(b[1]-a0[1]);if(dx>.01&&dy>.01){RM.scale.set(dx,.04,dy);RM.position.copy(C.T3((a0[0]+b[0])/2,(a0[1]+b[1])/2,z+.03));RM.rotation.set(0,0,0);RM.visible=true;lab3([(a0[0]+b[0])/2,(a0[1]+b[1])/2],z+.2,f2(dx)+' × '+f2(dy)+' · '+(dx*dy).toFixed(1)+' m²')}}
  if(tool==='treppe'&&L>.2){const a0=dp[0],d=sub(b,a0),an=Math.round(Math.atan2(d[1],d[0])/(Math.PI/2))*(Math.PI/2),Ls=Math.max(L,1);const u=[Math.cos(an),Math.sin(an)],m=add(a0,mul(u,Ls/2));
   RM.scale.set(Ls,.05,C.stW||1);RM.position.copy(C.T3(m[0],m[1],z+.03));RM.rotation.set(0,an,0);RM.visible=true;lab3(m,z+.25,'Treppe ↑')}}
 if(S&&S.open){const o=S.open,w=o.w,I=C.infC.get(w.id)||C.info(w),wl=C.lvOf(w.lv),sill=C.tool==='fenster'?(o.T.sill||0):0,c=add(I.a,mul(I.u,o.t));
  OM.scale.set(o.T.w,o.T.h,I.T+.06);OM.position.copy(C.T3(c[0],c[1],wl.z+sill+o.T.h/2));OM.rotation.set(0,Math.atan2(I.u[1],I.u[0]),0);OM.material.color.set(o.bad?0xe5484d:0x2fb344);OM.visible=true;
  lab3(c,wl.z+sill+o.T.h+.2,o.bad?o.bad:o.T.name)}
 if(S&&S.lab&&S.e&&tool!=='fenster'&&tool!=='tuer'){TIP.textContent=S.lab;TIP.style.left=(S.e.clientX+14)+'px';TIP.style.top=(S.e.clientY+14)+'px';TIP.style.display='block'}
 head();if(C.viewMode==='beide'&&C.tool==='wall')C.renderPlan()}// Grundriss daneben zeigt dieselbe Vorschau
let L3=null;function lab3(m,z,t){L3=[m,z];LAB.textContent=t;placeLab()}
function placeLab(){if(!L3||!WM)return;const vis=WM.visible||RM.visible||OM.visible;if(!vis){LAB.style.display='none';return}const s=scr(L3[0][0],L3[0][1],L3[1]);if(!s){LAB.style.display='none';return}LAB.style.left=s[0]+'px';LAB.style.top=s[1]+'px';LAB.style.display='block'}
function hide(){if(G){WM.visible=OM.visible=RM.visible=MK.visible=GR.visible=false}LAB.style.display='none';TIP.style.display='none';HEAD.style.display='none';S=null}
const NAMEN={wall:'Wand',room:'Raum',fenster:'Fenster',tuer:'Tür',treppe:'Treppe'};
function head(){const lv=lvc();if(!lv)return;addDom();const z=lv.z,kt=Math.abs(z)<.005?'±0.00':C.kote(z);
 const was={wall:(C.drawPts||[]).length?'nächster Punkt · Länge tippen + Enter · Doppelklick/Esc beendet':'Startpunkt anklicken',room:(C.drawPts||[]).length?'zweite Ecke anklicken':'erste Ecke anklicken',fenster:'in eine Wand klicken',tuer:'in eine Wand klicken',treppe:(C.drawPts||[]).length?'in Laufrichtung klicken':'Antritt anklicken'}[C.tool]||'';
 HEAD.innerHTML=`<b>Arbeitsebene: OK Rohdecke ${C.esc(lv.name)} ${kt}</b> · ${NAMEN[C.tool]||''}: ${was}<br><span style="color:#6b7280">Rechte Maustaste oder Alt+Ziehen dreht · Shift+Klick auf einen Boden wählt die Ebene</span>`;HEAD.style.display='block'}

/* ---------- Klicks ---------- */
function click(e){const tool=C.tool,M=C.M;
 if(e.shiftKey&&levelPick(e))return;
 const s=track(e);if(!s)return;
 if(tool==='fenster'||tool==='tuer'){const o=s.open;if(!o){C.say('In eine bestehende Wand klicken.');return}if(o.bad){C.say(o.bad);return}
  if(o.w.lv!==M.cur)M.cur=o.w.lv;const r=C.placeOpening(o.w,tool,tool==='fenster'?C.ftpl:C.ttpl,o.t,tool==='tuer'?{hinge:C.doorHinge}:{});if(r.err){C.say(r.err);return}C.commit();C.select(r.o.id);return}
 const sp=s.p,dp=C.drawPts;
 if(tool==='wall'){if(dp.length){const a=dp[dp.length-1];if(len(sub(sp,a))>.05){C.splitRoomsByWall(C.addWall(M.cur,a,sp,C.wtype));C.commit()}}C.drawPts.push(sp);C.hint();return}
 if(tool==='room'){if(!dp.length){C.drawPts=[sp];C.hint();return}const a=dp[0];if(len(sub(sp,a))<.3)return;if(Math.abs(sp[0]-a[0])<.3||Math.abs(sp[1]-a[1])<.3){C.say('Der Raum ist zu schmal.');return}
  const r=C.addRoom(M.cur,[a,[sp[0],a[1]],sp,[a[0],sp[1]]],null,'Wohnen',C.rtype);C.drawPts=[];C.commit();if(r)C.select(r.id);C.hint();return}
 if(tool==='treppe'){if(!dp.length){C.drawPts=[sp];C.hint();return}const a=dp[0];if(len(sub(sp,a))<.3)return;const d=sub(sp,a),an=Math.round(Math.atan2(d[1],d[0])/(Math.PI/2))*(Math.PI/2);
  const st=C.mkStair(M.cur,a,add(a,[Math.cos(an),Math.sin(an)]),C.stW);M.stairs.push(st);C.drawPts=[];C.commit();C.select(st.id);C.hint()}}
// Shift+Klick auf eine Bodenfläche: Arbeitsebene = dieses Geschoss
function levelPick(e){try{const h=ray(e).intersectObjects(C.pick||[])[0];if(!h||!h.face)return false;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(n.y<.7)return false;
  const y=h.point.y;let best=null,bd=.08;for(const l of C.M.levels){const d=Math.abs(l.z-y);if(d<bd){bd=d;best=l}}
  if(!best){C.say('Hier liegt kein Geschossboden.');return true}if(best.id!==C.M.cur){C.drawPts=[];C.setLevel(best.id)}C.say('Arbeitsebene: OK Rohdecke '+best.name+' '+(Math.abs(best.z)<.005?'±0.00':C.kote(best.z))+'.');head();return true}catch(_){return false}}

/* ---------- Ereignisse ---------- */
let RAF=0,LE=null;
function sched(e){LE=e;if(RAF)return;RAF=requestAnimationFrame(()=>{RAF=0;if(!act()){hide();return}track(LE);show()})}
const isCv=e=>C.renderer&&e.target===C.renderer.domElement;
let ROT=null;
function buttons(){const T=C.THREE,ctl=C.ctl;if(!ctl||!T)return;if(!ROT)ROT={...ctl.mouseButtons};
 if(act())ctl.mouseButtons={LEFT:T.MOUSE.ROTATE,MIDDLE:T.MOUSE.ROTATE,RIGHT:T.MOUSE.ROTATE};else ctl.mouseButtons={...ROT}}
function hook(){if(hook.done||!C.renderer)return;hook.done=1;
 window.addEventListener('pointerdown',e=>{if(!isCv(e))return;buttons();if(!act())return;if(e.button!==0||e.altKey)return;
  e.stopPropagation();e.preventDefault();if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();click(e);sched(e)},true);
 window.addEventListener('pointerup',e=>{if(isCv(e)&&act()&&e.button===0&&!e.altKey)e.stopPropagation()},true);
 window.addEventListener('click',e=>{if(isCv(e)&&act())e.stopPropagation()},true);
 window.addEventListener('dblclick',e=>{if(!isCv(e)||!act())return;e.stopPropagation();e.preventDefault();if(C.tool==='wall'||C.tool==='room'||C.tool==='treppe'){C.drawPts=[];C.hint();sched(e)}},true);
 window.addEventListener('pointermove',e=>{if(!isCv(e)){if(TIP.style.display==='block'&&!e.buttons)TIP.style.display='none';return}if(e.buttons)return;if(act())sched(e);else if(G&&GR.visible)hide()},true);
 C.renderer.domElement.addEventListener('pointerleave',()=>{TIP.style.display='none';if(MK)MK.visible=false})}
H.start.push(hook);
// Jedes Bild: Zustand abgleichen (Werkzeug gewechselt, Esc), Label mitführen beim Drehen – keine Geometrie
let lastAct=false,lastN=-1;
let VL0=null;function vlabel(a){const v=document.querySelector('#three .vlabel');if(!v)return;if(VL0==null)VL0=v.textContent;v.textContent=a?'3D · Zeichnen: rechte Maus = drehen · Shift+rechts = verschieben · Rad = zoomen':VL0}
H.frame3.push(()=>{const a=act();if(a!==lastAct){lastAct=a;buttons();vlabel(a);if(a){mk();show()}else hide()}
 if(a){const n=(C.drawPts||[]).length;if(n!==lastN){lastN=n;if(!n&&WM){WM.visible=RM.visible=false;LAB.style.display='none'}head()}placeLab()}return false});
// Nach dem Neuaufbau (Klick, Rückgängig) die Vorschau wieder anhängen
H.refresh.push(()=>{if(G&&C.scene&&!G.parent)C.scene.add(G)});
C.zeichnen3d={track,show,get S(){return S},act,zW};
