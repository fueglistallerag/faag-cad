// mod:vergleich – zwei Ansichten nebeneinander («Vergleichsfenster», Christian).
// Links (aktiv) wird wie bisher gearbeitet; die andere Hälfte zeigt eine Live-Kopie: Grundriss je Geschoss,
// Schnitt, Fassade oder 3D, wahlweise in einer anderen Variante oder Phase. Klick in die Kopie macht sie aktiv
// (die beiden Hälften tauschen ihren Inhalt). Die Kopie wird mit denselben Renderfunktionen des Kerns erzeugt:
// Zustand kurz umschalten, zeichnen, Inhalt übernehmen, zurückschalten.
const C=window.CAD;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const FAS={nord:'Nord',ost:'Ost',sued:'Süd',west:'West'};
const setView=v=>(C.setView||window.__cad.setView)(v);
const V={on:false,side:'l',r:.5,b:{v:'d3',av:'Basis',ph:'neu'},zk:false};
const CP={};// Zoom/Ausschnitt der Kopie je Ansicht
let hA,hB,bar,pane,svg2,cv,cam2,ctl2,alt3=null,altKey='',dirty3=true,raf=0,busy=false,mo=null,ro=null;

function css(){if($('#vglcss'))return;const s=document.createElement('style');s.id='vglcss';s.textContent=`
#view.vgl{grid-template-rows:32px minmax(0,1fr)!important;grid-auto-rows:0!important;align-content:stretch!important}
#view.vgl>*:not(.vglh):not(#vglbar){grid-row:2!important}
#view.vgl>#plan,#view.vgl>#three{grid-row:2;outline:2px solid var(--akzent,#0a84ff);outline-offset:-2px}
.vglh{grid-row:1!important;height:32px!important;max-height:32px;box-sizing:border-box;align-self:start;display:flex;align-items:center;gap:6px;padding:0 8px;font-size:12px;background:var(--panel,#f6f7f9);border-bottom:1px solid var(--rand,#ddd);overflow:hidden;white-space:nowrap;min-width:0}
.vglh select{border:1px solid var(--rand,#ddd);border-radius:6px;padding:2px 4px;font-size:12px;background:#fff;max-width:170px;min-width:0;flex:0 1 auto}
.vglh .sp{flex:1}.vglh b{font-weight:600}
#vglA{background:var(--akz2,#e6f0fb)}#vglA b{color:var(--akzent,#0a84ff)}
.vglh button{border:1px solid var(--rand,#ddd);background:#fff;border-radius:6px;padding:2px 8px;font-size:12px;cursor:pointer}
.vglh button:hover{background:var(--akz2,#e6f0fb)}
.vglh label{display:flex;align-items:center;gap:3px;color:var(--leise,#666)}
#vglbar{grid-row:1/3;cursor:col-resize;background:var(--rand,#ddd);touch-action:none}#vglbar:hover{background:var(--akzent,#0a84ff)}
#vglpane{grid-row:2;position:relative;overflow:hidden;background:#fff;cursor:pointer;min-width:0}
#vglpane svg,#vglpane canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;user-select:none}
#vglpane .vglk{position:absolute;left:8px;bottom:8px;font-size:12px;color:var(--leise,#666);background:#ffffffd0;padding:2px 8px;border-radius:6px;pointer-events:none}`;
document.head.appendChild(s)}

// ---------- Ansichten ----------
function opts(cur){const M=C.M;let o='';
 for(const l of M.levels.slice().reverse())o+=op('l:'+l.id,'Grundriss '+l.name,cur);
 C.secGet();for(const s of M.secs||[])o+=op('s:'+s.id,'Schnitt '+s.id+'–'+s.id,cur);
 for(const k in FAS)o+=op('a:'+k,'Fassade '+FAS[k],cur);
 o+=op('d3','3D',cur);if(!/^(l|s|a):|^d3$/.test(cur))o+=op('','(andere Ansicht)',cur);return o}
const op=(v,t,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(t)}</option>`;
function varOpts(cur){return C.M.variants.map(v=>op(v,v==='Basis'?'Basis':'Variante '+v,cur)).join('')}
const PH=[['bestand','Bestand'],['umbau','Umbau'],['neu','Neu']];
const phOpts=cur=>PH.map(([v,t])=>op(v,t,cur)).join('');
function mainCfg(){const M=C.M,vm=C.viewMode;
 const v=vm==='plan'?'l:'+M.cur:vm==='schnitt'?'s:'+(M.secA||C.secGet().id):vm==='ansicht'?'a:'+(M.ans||'sued'):vm==='d3'?'d3':'';
 return{v,av:M.av,ph:M.pv}}
const kind=v=>v==='d3'?'d3':v.split(':')[0];
function name(v){const [k,a]=v.split(':');if(v==='d3')return '3D';if(k==='l')return 'Grundriss '+(C.lvOf(a)||{name:a}).name;if(k==='s')return 'Schnitt '+a;if(k==='a')return 'Fassade '+FAS[a];return 'Ansicht'}
function fixCfg(b){const M=C.M;if(!M.variants.includes(b.av))b.av=M.av;
 if(b.v.startsWith('l:')&&!C.lvOf(b.v.slice(2)))b.v='l:'+M.cur;
 if(b.v.startsWith('s:')){C.secGet();if(!(M.secs||[]).some(s=>'s:'+s.id===b.v))b.v='s:'+C.secGet().id}}
const coupled=()=>V.zk&&V.b.v!=='d3'&&mainCfg().v!=='d3'&&(kind(V.b.v)==='l'?kind(mainCfg().v)==='l':V.b.v===mainCfg().v);

// ---------- Kopfzeilen ----------
function headers(){if(!V.on)return;const M=C.M,a=mainCfg(),b=V.b;fixCfg(b);
 const showV=M.variants.length>1,showP=C.hasB()||a.ph!=='neu'||b.ph!=='neu';
 hA.innerHTML=`<b title="Hier wird gezeichnet und geändert">● Aktiv</b><select data-vga="v" title="Ansicht der aktiven Hälfte">${opts(a.v)}</select>`+
  (showV?`<select data-vga="av" title="Variante">${varOpts(a.av)}</select>`:'')+(showP?`<select data-vga="ph" title="Phase">${phOpts(a.ph)}</select>`:'');
 hB.innerHTML=`<span title="Live-Kopie: zeigt jede Änderung sofort">Vergleich</span><select data-vg="v" title="Ansicht der Vergleichshälfte">${opts(b.v)}</select>`+
  (showV?`<select data-vg="av" title="Variante">${varOpts(b.av)}</select>`:'')+(showP?`<select data-vg="ph" title="Phase">${phOpts(b.ph)}</select>`:'')+
  `<label title="Ausschnitt und Zoom beider Hälften gleich (Grundriss–Grundriss oder gleiche Ansicht)"><input type="checkbox" data-vg="zk"${V.zk?' checked':''}>Zoom koppeln</label><span class="sp"></span><button type="button" data-vg="zu" title="Teilung schliessen">✕ Schliessen</button>`;
 const k=pane.querySelector('.vglk');if(k)k.textContent=name(b.v)+(showV&&b.av!==a.av?' · '+(b.av==='Basis'?'Basis':'Variante '+b.av):'')+' · Klick = hier arbeiten'}

function layout(){const vw=$('#view'),L=V.side==='l',r=Math.max(.15,Math.min(.85,V.r));
 // mod:status – übereinander (V.dir 'v'): Zeilen statt Spalten
 const els=[$('#plan'),$('#three'),hA,hB,bar,pane];
 if(V.dir==='v'){vw.style.gridTemplateColumns='minmax(0,1fr)';vw.style.setProperty('grid-template-rows',`32px minmax(0,${r}fr) 6px 32px minmax(0,${1-r}fr)`,'important');
  const rw=(e,n)=>{e.style.setProperty('grid-row',String(n),'important');e.style.setProperty('grid-column','1','important')};
  for(const e of [$('#plan'),$('#three')])rw(e,L?2:5);rw(hA,L?1:4);rw(hB,L?4:1);rw(pane,L?5:2);rw(bar,3);bar.style.cursor='row-resize';return}
 vw.style.removeProperty('grid-template-rows');bar.style.cursor='';for(const e of els){e.style.removeProperty('grid-row');e.style.removeProperty('grid-column')}
 vw.style.gridTemplateColumns=`minmax(0,${r}fr) 6px minmax(0,${1-r}fr)`;
 const cm=L?'1':'3',cb=L?'3':'1';for(const e of [$('#plan'),$('#three'),hA])e.style.gridColumn=cm;bar.style.gridColumn='2';hB.style.gridColumn=cb;pane.style.gridColumn=cb}

// ---------- öffnen / schliessen ----------
function open(){if(V.on){headers();return}css();const vw=$('#view');
 if(C.viewMode==='beide')setView('plan');
 if(!hA){hA=document.createElement('div');hA.id='vglA';hA.className='vglh';hB=document.createElement('div');hB.id='vglB';hB.className='vglh';
  bar=document.createElement('div');bar.id='vglbar';bar.title='Ziehen: Breite der Hälften';
  pane=document.createElement('div');pane.id='vglpane';pane.innerHTML='<svg id="vglsvg" xmlns="http://www.w3.org/2000/svg"></svg><canvas id="vglcv"></canvas><span class="vglk"></span>';
  svg2=pane.querySelector('svg');cv=pane.querySelector('canvas');wire()}
 vw.append(hA,hB,bar,pane);
 const a=mainCfg();V.b={v:a.v==='d3'?'l:'+C.M.cur:'d3',av:a.av,ph:a.ph};V.side='l';V.on=true;vw.classList.add('vgl');layout();headers();
 requestAnimationFrame(()=>{C.size3();C.renderPlan();sched()});
 if(!ro){ro=new ResizeObserver(()=>{if(!V.on)return;C.size3();C.renderPlan();sched()});}
 ro.observe(pane);ro.observe($('#plan'));ro.observe($('#three'));
 if(!mo){mo=new MutationObserver(recs=>{if(!V.on||busy)return;if(recs.some(r=>r.target===vw&&/beide/.test(vw.className))){close();return}
  if(!vw.classList.contains('vgl')){vw.classList.add('vgl');layout()}// Kern setzt className neu (setView)
  headers();if(coupled()&&recs.some(r=>r.target===C.svg))sched()})}
 mo.observe(vw,{attributes:true,attributeFilter:['class']});mo.observe(C.svg,{childList:true});mo.observe($('#plbl'),{childList:true,characterData:true,subtree:true});
 C.say&&C.say('Zwei Ansichten nebeneinander: links wird gearbeitet, rechts oben Ansicht, Variante und Phase wählen. Klick in die rechte Hälfte = dort arbeiten.')}
function close(){if(!V.on)return;V.on=false;const vw=$('#view');vw.classList.remove('vgl');vw.style.gridTemplateColumns='';vw.style.removeProperty('grid-template-rows');// mod:status
 for(const e of [$('#plan'),$('#three'),hA,hB,bar,pane]){e.style.removeProperty('grid-row');e.style.removeProperty('grid-column')}// mod:status
 for(const e of [$('#plan'),$('#three')])e.style.gridColumn='';for(const e of [hA,hB,bar,pane])e.remove();
 if(ro)ro.disconnect();if(mo)mo.disconnect();dropAlt();requestAnimationFrame(()=>{C.size3();C.renderPlan()})}

// ---------- aktive Hälfte umschalten ----------
function applyMain(cfg,pvNew,camFrom){const M=C.M;
 if(cfg.av&&cfg.av!==M.av&&M.variants.includes(cfg.av)){const s=$('#vsel2');s.value=cfg.av;s.onchange({target:{value:cfg.av}})}
 if(cfg.ph&&cfg.ph!==M.pv){const s=$('#phsel');s.value=cfg.ph;s.onchange({target:{value:cfg.ph}})}
 const [k,a]=cfg.v.split(':');
 if(cfg.v==='d3'){setView('d3');if(camFrom){C.cam.position.copy(camFrom.position);C.cam.quaternion.copy(camFrom.quaternion);C.ctl.target.copy(ctl2.target);C.ctl.update()}}
 else if(k==='l'){if(C.viewMode!=='plan')setView('plan');C.setLevel(a)}
 else if(k==='s'){M.secA=a;setView('schnitt');C.etbUI()}
 else if(k==='a'){M.ans=a;setView('ansicht');C.etbUI();C.fitElev()}
 if(pvNew&&cfg.v!=='d3')requestAnimationFrame(()=>{Object.assign(C.pv,pvNew);C.renderPlan();sched()});
 headers();sched()}
function swap(){const a=mainCfg(),b={...V.b};if(!a.v){a.v='l:'+C.M.cur}
 const pvA=a.v!=='d3'?{...C.pv}:null,pvB=CP[b.v]||null;
 if(a.v==='d3'&&cam2){cam2.position.copy(C.cam.position);cam2.quaternion.copy(C.cam.quaternion);ctl2.target.copy(C.ctl.target);ctl2.update()}
 const camFrom=b.v==='d3'&&cam2?{position:cam2.position.clone(),quaternion:cam2.quaternion.clone()}:null;
 V.b=a;if(pvA)CP[a.v]=pvA;V.side=V.side==='l'?'r':'l';V.r=1-V.r;layout();
 applyMain(b,pvB,camFrom);C.say&&C.say(name(b.v)+' ist jetzt aktiv.')}

// ---------- Kopie zeichnen ----------
function sched(){if(!V.on||raf)return;raf=requestAnimationFrame(()=>{raf=0;try{draw()}catch(e){console.warn('vergleich',e)}})}
function draw(){if(!V.on)return;fixCfg(V.b);if(V.b.v==='d3'){svg2.style.display='none';cv.style.display='block';draw3()}else{cv.style.display='none';svg2.style.display='block';draw2()}}
function draw2(){const M=C.M,b=V.b,[k,a]=b.v.split(':'),W=pane.clientWidth,H=pane.clientHeight;if(!W||!H)return;
 const svg=C.svg,plan=$('#plan'),pcss=plan.style.display,scss=svg.getAttribute('style')||'';
 const st={vm:C.viewMode,cur:M.cur,ans:M.ans,secA:M.secA,pv:{...C.pv},sel:C.sel,hl:C.hl,preview:C.preview,dp:C.drawPts,blatt:C.blatt,av:M.av,ph:M.pv};
 const vch=b.av!==M.av||b.ph!==M.pv,cp=coupled();busy=true;
 try{plan.style.display='block';svg.style.width=W+'px';svg.style.height=H+'px';
  if(vch){C.syncView();M.av=b.av;M.pv=b.ph;C.buildView()}
  C.blatt=false;C.sel=null;C.hl=new Set();C.preview=null;C.drawPts=[];
  if(k==='l'){C.viewMode='plan';M.cur=a}else if(k==='s'){C.viewMode='schnitt';M.secA=a}else{C.viewMode='ansicht';M.ans=a}
  if(cp)Object.assign(C.pv,st.pv);else if(CP[b.v])Object.assign(C.pv,CP[b.v]);else{k==='l'?C.fitPlan():C.fitElev();CP[b.v]={...C.pv}}
  C.renderPlan();
  svg.querySelectorAll('[data-hit],.grip,.hint,.blmask,.sheet').forEach(n=>n.remove());
  svg2.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg2.innerHTML=svg.innerHTML.replace(/ id="([^"]+)"/g,' id="$1_vg"').replace(/url\(#([^)]+)\)/g,'url(#$1_vg)').replace(/href="#([^"]+)"/g,'href="#$1_vg"').replace(/ data-(id|ed|door|grip|dim|vp)="[^"]*"/g,'')}
 finally{C.viewMode=st.vm;M.cur=st.cur;M.ans=st.ans;M.secA=st.secA;Object.assign(C.pv,st.pv);C.sel=st.sel;C.hl=st.hl;C.preview=st.preview;C.drawPts=st.dp;C.blatt=st.blatt;
  if(vch){M.av=st.av;M.pv=st.ph;C.buildView()}
  svg.setAttribute('style',scss);if(!scss)svg.removeAttribute('style');plan.style.display=pcss;
  if(st.vm!=='d3')C.renderPlan();if(mo)mo.takeRecords();busy=false}}

async function ensureCam(){if(cam2)return;const {OrbitControls}=await import('three/addons/controls/OrbitControls.js');
 cam2=C.cam.clone();ctl2=new OrbitControls(cam2,cv);ctl2.target.copy(C.ctl.target);ctl2.maxPolarAngle=Math.PI*.495;ctl2.zoomToCursor=true;ctl2.minDistance=.3;ctl2.maxDistance=1500;ctl2.update();
 ctl2.addEventListener('change',()=>sched());
 if(!C.model3||!C.model3.children.length)return;const T=C.THREE,bx=new T.Box3().setFromObject(C.model3);if(bx.isEmpty())return;
 const c=bx.getCenter(new T.Vector3()),r=bx.getSize(new T.Vector3()).length();ctl2.target.copy(c);cam2.position.copy(c).add(new T.Vector3(-.55,.55,.85).normalize().multiplyScalar(r*1.4));ctl2.update()}
function dropAlt(){if(!alt3)return;C.scene.remove(alt3);alt3.traverse(o=>{if(o.geometry)o.geometry.dispose()});alt3=null;altKey=''}
function buildAlt(b){const M=C.M,key=b.av+'|'+b.ph;if(alt3&&altKey===key&&!dirty3)return;dropAlt();
 const st={av:M.av,ph:M.pv};busy=true;
 try{C.syncView();M.av=b.av;M.pv=b.ph;C.buildView();C.build3();const g=C.model3.clone(true);g.traverse(o=>{if(o.geometry)o.geometry=o.geometry.clone()});alt3=g}
 finally{M.av=st.av;M.pv=st.ph;C.buildView();C.build3();C.applyClip&&C.applyClip();busy=false}
 alt3.visible=false;C.scene.add(alt3);altKey=key;dirty3=false}
async function draw3(){await ensureCam();if(!V.on||V.b.v!=='d3')return;const R=C.renderer,T=C.THREE,W=pane.clientWidth,H=pane.clientHeight;if(!W||!H)return;
 const b=V.b,M=C.M,alt=b.av!==M.av||b.ph!==M.pv;if(alt)buildAlt(b);else if(alt3)dropAlt();
 const old=R.getSize(new T.Vector2()),pr=R.getPixelRatio();
 R.setSize(W,H,false);cam2.aspect=W/H;cam2.updateProjectionMatrix();
 const m3=C.model3,vis=m3.visible;if(alt){m3.visible=false;alt3.visible=true}
 try{R.render(C.scene,cam2)}finally{if(alt){m3.visible=vis;alt3.visible=false}}
 if(cv.width!==Math.round(W*pr)||cv.height!==Math.round(H*pr)){cv.width=Math.round(W*pr);cv.height=Math.round(H*pr)}
 const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);g.drawImage(R.domElement,0,0,R.domElement.width,R.domElement.height,0,0,cv.width,cv.height);
 R.setSize(old.x,old.y,false);if(C.viewMode==='d3')C.size3()}

// ---------- Bedienung der Kopie ----------
function wire(){
 hA.addEventListener('change',e=>{const t=e.target.closest('[data-vga]');if(!t)return;const a=mainCfg(),k=t.dataset.vga;t.blur();
  if(k==='v'){if(t.value)applyMain({v:t.value})}else if(k==='av')applyMain({...a,av:t.value,v:a.v||'l:'+C.M.cur});else if(k==='ph')applyMain({...a,ph:t.value,v:a.v||'l:'+C.M.cur})});
 hB.addEventListener('change',e=>{const t=e.target.closest('[data-vg]');if(!t)return;const k=t.dataset.vg;t.blur();
  if(k==='zk'){V.zk=t.checked}else if(t.value)V.b[k]=t.value;dirty3=true;headers();sched()});
 hB.addEventListener('click',e=>{const t=e.target.closest('[data-vg="zu"]');if(t)close()});
 // Trennbalken
 bar.addEventListener('pointerdown',e=>{e.preventDefault();bar.setPointerCapture(e.pointerId);const vr=$('#view').getBoundingClientRect();
  const mv=ev=>{const x=V.dir==='v'?(ev.clientY-vr.top)/vr.height:(ev.clientX-vr.left)/vr.width;V.r=Math.max(.15,Math.min(.85,x));layout()};// mod:status übereinander
  const up=()=>{bar.removeEventListener('pointermove',mv);bar.removeEventListener('pointerup',up);C.size3();C.renderPlan();sched()};
  bar.addEventListener('pointermove',mv);bar.addEventListener('pointerup',up)});
 // 2D: Rad = Zoom zur Maus, ziehen = verschieben, Klick = aktiv
 svg2.addEventListener('wheel',e=>{e.preventDefault();const r=svg2.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,W=r.width,H=r.height;
  const p=pvB(),f=(window.__wheelF?window.__wheelF(e):Math.exp(-e.deltaY*.0015)),x=p.cx+(mx-W/2)/p.s,y=p.cy-(my-H/2)/p.s;p.s=Math.max(4,Math.min(200000,p.s*f));p.cx=x-(mx-W/2)/p.s;p.cy=y+(my-H/2)/p.s;moved()},{passive:false});
 let dn=null;
 pane.addEventListener('pointerdown',e=>{dn={x:e.clientX,y:e.clientY,b:e.button,m:false};if(V.b.v!=='d3'&&(e.button===0||e.button===1)){pane.setPointerCapture(e.pointerId);const p=pvB();dn.cx=p.cx;dn.cy=p.cy;dn.s=p.s}});
 pane.addEventListener('pointermove',e=>{if(!dn)return;if(Math.hypot(e.clientX-dn.x,e.clientY-dn.y)>4)dn.m=true;if(V.b.v==='d3'||dn.cx===undefined||!dn.m)return;
  const p=pvB();p.cx=dn.cx-(e.clientX-dn.x)/dn.s;p.cy=dn.cy+(e.clientY-dn.y)/dn.s;moved()});
 pane.addEventListener('pointerup',e=>{const d=dn;dn=null;if(d&&!d.m&&d.b===0)swap()});
 pane.addEventListener('contextmenu',e=>e.preventDefault())}
function pvB(){if(coupled())return C.pv;return CP[V.b.v]||(CP[V.b.v]={...C.pv})}
function moved(){if(coupled())C.renderPlan();sched()}

// ---------- Einbindung ----------
C.HOOKS.refresh.push(()=>{if(!V.on||busy)return;dirty3=true;headers();sched()});
C.HOOKS.commands.push(s=>{
 if(/^(vergleich|nebeneinander|zwei ansichten|vergleichsfenster|split)( (an|ein|öffnen))?$/.test(s)){open();return 'Zwei Ansichten nebeneinander. Rechts oben wählen: Ansicht, Variante, Phase.'}
 if(/^(vergleich|nebeneinander|teilung|zwei ansichten|vergleichsfenster|split) (aus|zu|schliessen|schließen|beenden)$/.test(s)){if(!V.on)return 'Es ist keine Teilung offen.';close();return 'Teilung geschlossen.'}
 if(/^(vergleich|rechts) (aktiv|tauschen)$|^hälften tauschen$/.test(s)){if(!V.on)return 'Zuerst «vergleich» öffnen.';swap();return 'Hälften getauscht.'}
 const m=s.match(/^(?:vergleich|rechts)\s+(3d|grundriss\s+\S+|schnitt\s+\S+|fassade\s+(?:nord|ost|süd|sued|west)|variante\s+\S+|basis|bestand|umbau|neuzustand)$/);
 if(m){if(!V.on)open();const q=m[1],M=C.M;
  if(q==='3d')V.b.v='d3';
  else if(q.startsWith('grundriss')){const n=q.split(/\s+/)[1].toUpperCase(),l=M.levels.find(l=>l.id.toUpperCase()===n||l.name.toUpperCase()===n);if(!l)return 'Geschoss '+n+' gibt es nicht.';V.b.v='l:'+l.id}
  else if(q.startsWith('schnitt'))V.b.v='s:'+q.split(/\s+/)[1].toUpperCase();
  else if(q.startsWith('fassade')){const f=q.split(/\s+/)[1];V.b.v='a:'+(f==='süd'?'sued':f)}
  else if(q==='basis')V.b.av='Basis';
  else if(q.startsWith('variante')){const n=q.split(/\s+/)[1],v=M.variants.find(x=>x.toLowerCase()===n.toLowerCase());if(!v)return 'Variante '+n+' gibt es nicht.';V.b.av=v}
  else V.b.ph=q==='neuzustand'?'neu':q;
  dirty3=true;headers();sched();return 'Rechts: '+name(V.b.v)+(V.b.av!=='Basis'?', Variante '+V.b.av:'')+'.'}});
const ICON='<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M12 5v14"/><path d="M6 9h3M15 9h3M6 12h2"/>';
if(C.RB)C.RB.extra.push(()=>({tab:'Ansicht',group:'Ansichten',icon:ICON,label:'Neben­einander',title:'Zwei Ansichten nebeneinander (Vergleich): z.B. Grundriss und 3D, Variante A und B',run(){V.on?close():open()},on:()=>V.on}));
C.vergleich={open,close,swap,/* mod:zuletzt */get lage(){return{side:V.side,r:V.r,b:{...V.b}}},set lage(o){if(!o||!o.b||!V.on)return;V.side=o.side==='r'?'r':'l';V.r=o.r||.5;V.b={...V.b,...o.b};layout();headers();sched()},get on(){return V.on},get dir(){return V.dir||'h'},set dir(d){V.dir=d==='v'?'v':'h';if(V.on){layout();requestAnimationFrame(()=>{C.size3();C.renderPlan();sched()})}},// mod:status übereinander
 get cfg(){return V.b},get side(){return V.side},draw:()=>{raf=0;draw()}};
