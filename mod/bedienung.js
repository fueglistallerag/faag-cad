// mod:bedienung – Bedienung nach Rückmeldungen von Christian (12.2026):
// Fadenkreuz statt Mauszeiger, Fang beim Vermassen klar sichtbar,
// Geschoss 1:1 kopieren (auch mehrfach), Abbruch-Modus klar angezeigt.
const C=window.CAD;
const H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const esc=s=>C.esc(String(s));
const ORANGE='#e8590c',GRUEN='#1a7f37';

/* ---------- Einstellungen ---------- */
const O={xh:true};
try{const s=JSON.parse(localStorage.getItem('bzcad-bedienung')||'{}');if(s.xh===false)O.xh=false}catch(_){}
const saveO=()=>{try{localStorage.setItem('bzcad-bedienung',JSON.stringify(O))}catch(_){}};

/* ---------- 1. Fadenkreuz ---------- */
// Eigenes Element über der Zeichenfläche: nur verschieben, nie neu zeichnen. Mitte = Klickpunkt (Fangpunkt, wenn Fang greift).
let XH=null,XV=null,XB=null,XW=null;
const XVIEWS=new Set(['plan','schnitt','ansicht']);
const ZEIGER="url(\"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" shape-rendering="crispEdges"><rect x=".5" y=".5" width="10" height="10" fill="none" stroke="#16181d"/></svg>')+"\") 5 5,crosshair";
function xhInit(){const plan=document.getElementById('plan'),svg=C.svg;if(!plan||!svg||XW)return;
 const st=document.createElement('style');st.textContent=
  '#bdxh{position:absolute;left:0;top:0;pointer-events:none;overflow:hidden;display:none}'+
  '#bdxh>i{position:absolute;display:block;background:rgba(22,24,29,.55)}'+
  '#bdxh>.h{left:0;right:0;height:1px;top:0}#bdxh>.v{top:0;bottom:0;width:1px;left:0}'+
  '#bdxh>.b{box-sizing:border-box;width:11px;height:11px;background:none;border:1px solid #16181d;left:0;top:0}'+
  '#bdxh>.b.f{border:2px solid '+ORANGE+';width:15px;height:15px}'+/* Kreuz genau durch die Quadratmitte (Christian 13.12.2026) */
  /* mod:tempo Aussehen wie immer: durchgehende Linien und Quadrat (Christian 25.12.2026 «Ich habe es vorher besser gefunden»). Das Quadrat an der Maus ist der Mauszeiger selbst (zeichnet der Computer, läuft nie nach); nur wenn der Fang das Kreuz von der Maus wegzieht (bdxf), wird es hier gezeichnet und der Mauszeiger ist weg */
  'body.bdxh #svg,body.bdxh #svg *{cursor:'+ZEIGER+'!important}body.bdxf #svg,body.bdxf #svg *{cursor:none!important}#bdxh>.b{display:none}body.bdxf #bdxh>.b{display:block}'+
  '#bdlv{position:absolute;z-index:60;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);padding:10px 12px;font-size:13px;min-width:250px}'+
  '#bdlv label{display:block;margin:4px 0;cursor:pointer}#bdlv .r{display:flex;gap:6px;align-items:center;margin-top:8px}#bdlv input[type=number]{width:54px}'+
  '#bdlv select{max-width:150px}#bdlv h4{margin:0 0 6px;font-size:13px}'+
  /* Kopfzeile: «+ Geschoss» war bei 1440 px unter ↶ ↷ verdeckt */'header>.brand{flex-shrink:0}.hdrv{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis}#vbar{flex-shrink:0}header>.ib{flex-shrink:0}'+
  '.bdstat{margin:6px 0 0;padding:4px 7px;border-radius:6px;font-size:12px;font-weight:600}.bdstat.ok{background:#e6f4ea;color:'+GRUEN+'}.bdstat.no{background:#f1f3f5;color:#555}.bdstat.wa{background:#fff4e5;color:#a24a00}';
 document.head.appendChild(st);
 XW=document.createElement('div');XW.id='bdxh';XW.setAttribute('aria-hidden','true');
 XW.innerHTML='<i class="h"></i><i class="v"></i><i class="b"></i>';[XH,XV,XB]=XW.children;
 svg.parentNode.insertBefore(XW,svg.nextSibling);
 svg.addEventListener('pointermove',xhMove,{passive:true});
 svg.addEventListener('pointerleave',xhHide,{passive:true});
 svg.addEventListener('pointerdown',e=>{if(e.button===1||C.panSt)xhHide()},{passive:true});
}
function xhOn(){return O.xh&&XVIEWS.has(C.viewMode)}
function xhHide(){if(XW)XW.style.display='none';document.body.classList.remove('bdxh','bdxf')}
let LASTXY=null,XT=0;
function xhMove(e){if(!XW)return;if(!xhOn()||C.panSt){xhHide();return}
 const svg=C.svg,r=svg.getBoundingClientRect(),pr=svg.parentNode.getBoundingClientRect();
 let x=e.clientX-r.left,y=e.clientY-r.top,f=false,weg=false;
 // Fangpunkt: aktueller Fang des Werkzeugs, wenn nahe beim Mauszeiger (Tooltipps zeigen dasselbe)
 const s=C.snapInfo;
 if(C.viewMode==='plan'&&C.tool!=='sel'&&s&&s.p){const q=C.W2S(s.p);if(Math.hypot(q[0]-x,q[1]-y)<40){const g=!!(s.fang||s.kind);if(g||Math.hypot(q[0]-x,q[1]-y)>2){x=q[0];y=q[1];f=g;weg=true}}}
 LASTXY=[x,y,f];
 XW.style.cssText=`display:block;left:${r.left-pr.left}px;top:${r.top-pr.top}px;width:${r.width}px;height:${r.height}px`;
 XH.style.transform=`translateY(${Math.round(y)}px)`;XV.style.transform=`translateX(${Math.round(x)}px)`;
 const b=f?7:5;XB.style.transform=`translate(${Math.round(x)-b}px,${Math.round(y)-b}px)`;XB.className='b'+(f?' f':'');
 const k=document.body.classList;if(!k.contains('bdxh'))k.add('bdxh');
 // Der Wechsel Zeiger ↔ gezeichnetes Quadrat kostet den Browser etwas: zurück zum Zeiger erst, wenn der Fang 0.2 s nicht mehr zieht (bis dahin folgt das gezeichnete)
 if(weg){clearTimeout(XT);XT=0;if(!k.contains('bdxf'))k.add('bdxf')}else if(k.contains('bdxf')&&!XT)XT=setTimeout(()=>{XT=0;k.remove('bdxf')},200)}

/* ---------- 2. Fang beim Vermassen ---------- */
const PLAB={end:'Wandende',ecke:'Wandecke',mid:'Mitte',int:'Schnittpunkt',perp:'Lot',kante:'Wandkante',achse:'Wandachse',raster:'Achse',hilfs:'Hilfslinie',spur:'Spur'};
const PUNKT=new Set(['end','ecke','mid','int','perp']);
function openAt(q){const tol=4/C.pv.s;for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==C.M.cur)continue;const I=C.infC.get(w.id);if(!I)continue;const n=I.ly.length;
  for(const t of [o.t-o.w/2,o.t+o.w/2])for(const d of [I.d[0],I.d[n]])if(dist(C.pt(I,t,d),q)<tol)return o}return null}
function roomCorner(q){const tol=4/C.pv.s;return C.M.rooms.some(r=>r.lv===C.M.cur&&r.poly.some(p=>dist(p,q)<tol))}
// Zustand des Fangs beim Werkzeug Mass: {ok, txt, wall?}
function massState(){const s=C.snapInfo,cur=C.cursor;if(!cur)return null;
 if(s&&s.p&&(s.kind==='pt'||(s.fang&&PUNKT.has(s.fk)))){const o=openAt(s.p);
  const was=o?(o.kind==='fenster'?'Fensterkante':o.kind==='tuer'?'Türkante':'Öffnungskante'):s.fang?PLAB[s.fk]||s.lab:roomCorner(s.p)?'Raumecke':'Wandecke';
  return{ok:true,txt:'Punkt gefangen: '+was,p:s.p}}
 // wie im Kern: ohne Punktfang und ohne gesetzte Punkte vermasst ein Klick auf die Wand die ganze Wand
 if(!C.drawPts.length){const h=C.wallAt(cur,.02);if(h)return{ok:true,txt:'Wand gefangen: Klick vermasst die ganze Wand',wall:h.w}}
 if(s&&s.fang&&s.p&&!PUNKT.has(s.fk))return{ok:true,txt:'Kante gefangen: '+(PLAB[s.fk]||s.lab)+' (Punkt auf der Linie)',p:s.p,kante:true};
 if(s&&s.kind==='below')return{ok:true,txt:'Punkt gefangen: Geschoss darunter',p:s.p};
 return{ok:false,txt:'kein Fang – Punkt im Raster '+C.fm(C.gs())+' m'}}
function pill(x,y,t,ok){const w=t.length*6.6+14;return `<rect x="${x}" y="${y}" width="${w}" height="19" rx="9" fill="${ok?GRUEN:'#6b7280'}" opacity=".92"/><text x="${x+7}" y="${y+13.5}" font-size="11.5" font-weight="600" fill="#fff" font-family="${C.FONT}">${esc(t)}</text>`}
// Wandfläche, die ein Klick auf die Wand vermassen würde (wie im Kern: Seite beim Mauszeiger)
function wallFace(w,p){C.joints();const I=C.infC.get(w.id),E=C.J.get(w.id),n=I.ly.length;if(!I||!E)return null;const side=dot(sub(p,I.a),I.n)>0?0:n,li=side?n-1:0,sd=side?1:0;
 const pts=[C.pt(I,E[0].lay[li][sd],I.d[side]),C.pt(I,E[1].lay[li][sd],I.d[side])];C.opsOf(w).forEach(o=>pts.push(C.pt(I,o.t-o.w/2,I.d[side]),C.pt(I,o.t+o.w/2,I.d[side])));
 return{pts,u:I.u,nOut:mul(I.n,side?-1:1)}}
// Vorschau einer Kette: Punkte auf Richtung u projiziert, Linie im Abstand off entlang nOut
function chainPrev(pts,u,nOut,off){const ts=pts.map(q=>dot(q,u)).map((t,i)=>[t,pts[i]]).sort((a,b)=>a[0]-b[0]);if(ts.length<2)return '';
 const top=Math.max(...pts.map(q=>dot(q,nOut)))+off;const on=t=>add(mul(u,t),mul(nOut,top-dot(mul(u,t),nOut)*0));
 const base=t=>{const q=mul(u,t);return add(q,mul(nOut,top-dot(q,nOut)))};
 let o='';const A=C.W2S(base(ts[0][0])),B=C.W2S(base(ts[ts.length-1][0]));
 o+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${ORANGE}" stroke-width="1.3" stroke-dasharray="6 3"/>`;
 for(const [t,q] of ts){const a=C.W2S(q),b=C.W2S(base(t));o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${ORANGE}" stroke-width=".8" stroke-dasharray="2 2"/>`;
  o+=`<path d="M${b[0]-4} ${b[1]+4}L${b[0]+4} ${b[1]-4}" stroke="${ORANGE}" stroke-width="1.6"/>`}
 for(let i=0;i<ts.length-1;i++){const d=ts[i+1][0]-ts[i][0];if(d<.004)continue;const m=C.W2S(base((ts[i][0]+ts[i+1][0])/2));let an=Math.atan2(-u[1],u[0])*180/Math.PI;if(an>90)an-=180;if(an<=-90)an+=180;
  o+=`<text transform="translate(${m[0]},${m[1]-5}) rotate(${an})" text-anchor="middle" font-size="12" font-weight="600" fill="${ORANGE}" stroke="#fff" stroke-width="3" paint-order="stroke" font-family="${C.FONT}">${C.fmD(d)}</text>`}
 return o}
function massDraw(){if(C.tool!=='mass'||C.mmode!=='mass'||C.viewMode!=='plan'||C.dimPlace)return '';
 const st=massState();let o='<g class="hint" pointer-events="none">';
 // gesetzte Kettenpunkte nummeriert
 C.drawPts.forEach((q,i)=>{const c=C.W2S(q);o+=`<rect x="${c[0]-5}" y="${c[1]-5}" width="10" height="10" fill="#0a84ff" stroke="#fff" stroke-width="1.5"/><text x="${c[0]+7}" y="${c[1]-7}" font-size="11" font-weight="700" fill="#0a84ff" stroke="#fff" stroke-width="3" paint-order="stroke" font-family="${C.FONT}">${i+1}</text>`});
 if(st){const cur=st.p||C.cursor,c=C.W2S(cur);
  if(st.wall){const F=wallFace(st.wall,C.cursor);if(F){const a=C.W2S(F.pts[0]),b=C.W2S(F.pts[1]);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${ORANGE}" stroke-width="4" opacity=".55"/>`+chainPrev(F.pts,F.u,F.nOut,.45)}}
  else if(C.drawPts.length){const pts=C.drawPts.concat([cur]);
   // Richtung: Wand beim ersten Punkt (Masslinie parallel zur Wand, Hilfslinien rechtwinklig), sonst grössere Ausdehnung
   const h=C.wallAt(C.drawPts[0],.08);let u,nOut;
   if(h){const I=C.infC.get(h.w.id);u=I.u;const e=C.extents(C.M.cur),cc=e?[(e[0]+e[2])/2,(e[1]+e[3])/2]:C.drawPts[0];nOut=dot(sub(C.drawPts[0],cc),I.n)>=0?I.n:mul(I.n,-1)}
   else{const d=sub(cur,C.drawPts[0]);u=Math.abs(d[0])>=Math.abs(d[1])?[1,0]:[0,1];nOut=u[0]?[0,-1]:[-1,0]}
   if(Math.abs(u[0])<Math.abs(u[1])){if(u[1]<0)u=mul(u,-1)}else if(u[0]<0)u=mul(u,-1);
   o+=chainPrev(pts,u,nOut,.6)}
  o+=pill(c[0]+14,c[1]-34,(st.ok?'✓ ':'')+st.txt,st.ok)}
 return o+'</g>'}
H.planDraw.push(lv=>{if(lv!==C.M.cur)return '';const o=massDraw();const el=document.getElementById('bdmass');if(el){const st=C.tool==='mass'&&massState();if(st){el.textContent=(st.ok?'✓ ':'')+st.txt;el.className='bdstat '+(st.ok?'ok':'no')}}return o});
H.toolOpt.push(t=>{
 if(t==='mass'&&C.mmode==='mass')return '<p class="bdstat no" id="bdmass">Maus auf eine Ecke oder Wand führen.</p><p class="sub">Grün = gefangen (Ecke, Fenster- oder Türkante, Wand). Grau = kein Fang, Punkt im Raster. Blaue Quadrate = gesetzte Punkte.</p>';
 if(t==='abbr'){const pv=C.M.pv;return '<p class="bdstat '+(pv==='umbau'?'ok':'wa')+'" id="bdabbr">'+(pv==='umbau'?'Ansicht Umbau: Abbruch gelb gestrichelt, Neu rot, Bestand schwarz.':pv==='neu'?'Ansicht Neuzustand: Abbruch ist hier ausgeblendet. Beim Markieren wechselt die Ansicht auf Umbau.':'Ansicht Bestand: Abbruch erscheint schwarz wie Bestand. Beim Markieren wechselt die Ansicht auf Umbau.')+'</p>'}
});

/* ---------- 5. Geschoss kopieren ---------- */
const OGNAME=k=>k+'. Obergeschoss';
function newLevel(src){const M=C.M,top=M.levels[M.levels.length-1];
 const nAbove=M.levels.filter(l=>l.z>0.01).length+1;let id=nAbove===1?'OG':nAbove+'.OG';if(M.levels.some(l=>l.id===id)){let i=M.levels.length;while(M.levels.some(l=>l.id==='G'+i))i++;id='G'+i}
 const L=JSON.parse(JSON.stringify(src));L.id=id;L.name=nAbove===1?'Obergeschoss':OGNAME(nAbove);L.z=+(top.z+top.h).toFixed(4);L.h=src.h;M.levels.push(L);return L}
function xidNew(arr,pre){let m=0;for(const x of arr)if(x.id&&x.id.startsWith(pre)&&/^\d+$/.test(x.id.slice(pre.length)))m=Math.max(m,+x.id.slice(pre.length));return pre+(m+1)}
// alles des Geschosses src.id in Geschoss nl kopieren; ganz=false: nur Aussenwände (wie bisher)
function copyLevel(src,nl,ganz){const M=C.M,map=new Map();let cnt=0;
 const cl=o=>{const c=JSON.parse(JSON.stringify(o));delete c.nr;return c};
 const AU=ganz?null:new Set(C.aussenWaende?C.aussenWaende(src.id):M.walls.filter(w=>w.lv===src.id&&String(w.type).startsWith('AW')));/* Aussenwände aus der Lage am Umriss (mod/symbole3), nicht nach Typ */
 for(const w of M.walls.filter(w=>w.lv===src.id&&(ganz||AU.has(w)))){const c=ganz?cl(w):{a:[...w.a],b:[...w.b],type:w.type};c.id=C.nid('W');c.lv=nl.id;map.set(w.id,c.id);M.walls.push(c);cnt++}
 if(!ganz)return cnt;
 for(const id of map.values()){const w=M.walls.find(x=>x.id===id);if(w&&w.vw&&map.has(w.vw.h))w.vw.h=map.get(w.vw.h)}// mod:vorwandstd Vorwand an der kopierten Wand
 for(const o of M.open.filter(o=>map.has(o.wall))){const c=cl(o);c.id=C.nid(o.kind==='fenster'?'F':o.kind==='tuer'?'T':(o.id.match(/^[A-Z]+/)||['F'])[0]);c.wall=map.get(o.wall);M.open.push(c);cnt++}
 const P={rooms:'R',stairs:'S',texts:'TX',dims:'D'};
 for(const k of Object.keys(P))for(const e of (M[k]||[]).filter(e=>e.lv===src.id)){const c=cl(e);c.id=C.nid(P[k]);c.lv=nl.id;M[k].push(c);cnt++}
 if(M.kamine)for(const e of M.kamine.filter(e=>e.lv===src.id)){const c=cl(e);c.id=xidNew(M.kamine,'K');c.lv=nl.id;M.kamine.push(c);cnt++}
 // Erweiterungen (2D, Symbole, Stützen …), soweit sie zum Geschoss gehören
 for(const x of C.XK){if(['walls','rooms','open','dims','texts','stairs'].includes(x.k))continue;const arr=M[x.k];if(!Array.isArray(arr))continue;
  for(const e of arr.filter(e=>e&&e.lv===src.id)){const c=cl(e);c.id=xidNew(arr.concat(M.store&&M.store[x.k]||[]),x.pre);c.lv=nl.id;if(c.wall&&map.has(c.wall))c.wall=map.get(c.wall);if(c.vw&&map.has(c.vw))c.vw=map.get(c.vw);if(c.wb&&map.has(c.wb.w))c.wb.w=map.get(c.wb.w);/* mod:vorwandstd Apparat hängt an der Vorwand des neuen Geschosses */arr.push(c);cnt++}}
 return cnt}
function geschossNeu(n,ganz,srcId){const M=C.M;n=Math.max(1,Math.min(30,Math.round(n||1)));const src=C.lvOf(srcId||M.cur)||M.levels[M.levels.length-1];const made=[];
 for(let i=0;i<n;i++){const nl=newLevel(src);copyLevel(src,nl,ganz);made.push(nl)}
 M.cur=made[made.length-1].id;C.refitRooms=false;C.commit();C.levelsUI&&C.levelsUI();
 return (n===1?'Neues Geschoss «'+made[0].name+'»':n+' neue Geschosse ('+made.map(l=>l.name).join(', ')+')')+(ganz?' als 1:1-Kopie von «'+src.name+'» (Wände, Räume, Fenster, Türen, Treppen, Masse, Texte).':' mit den Aussenwänden von «'+src.name+'».')+' Höhe je '+C.fm(src.h)+' m.'}
let LVPOP=null;
function lvPop(btn){if(LVPOP){LVPOP.remove();LVPOP=null;return}
 const M=C.M,d=document.createElement('div');d.id='bdlv';
 d.innerHTML='<h4>Neues Geschoss oben</h4>'+
  '<label><input type="radio" name="bdlvm" value="aw" checked> Nur Aussenwände übernehmen</label>'+
  '<label><input type="radio" name="bdlvm" value="ganz"> Ganzes Geschoss 1:1 kopieren</label>'+
  '<div class="r">Vorlage <select id="bdlvsrc">'+M.levels.map(l=>`<option value="${esc(l.id)}" ${l.id===M.cur?'selected':''}>${esc(l.name)}</option>`).join('')+'</select></div>'+
  '<div class="r">Anzahl <input type="number" id="bdlvn" min="1" max="30" value="1"> <span class="sub">× (Regelgeschoss)</span></div>'+
  '<div class="r"><button class="ib" id="bdlvok" style="background:var(--akzent);color:#fff;border-color:var(--akzent)">Anlegen</button><button class="ib" id="bdlvx">Abbrechen</button></div>';
 document.body.appendChild(d);const r=btn.getBoundingClientRect();d.style.left=Math.max(8,Math.min(innerWidth-280,r.left))+'px';d.style.top=(r.bottom+6)+'px';LVPOP=d;
 d.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;
  if(b.id==='bdlvx'){d.remove();LVPOP=null;return}
  if(b.id==='bdlvok'){const ganz=d.querySelector('input[name=bdlvm]:checked').value==='ganz',n=+d.querySelector('#bdlvn').value||1,src=d.querySelector('#bdlvsrc').value;d.remove();LVPOP=null;C.say(geschossNeu(n,ganz,src))}})}
H.start.push(()=>{
 xhInit();
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#addlv');
  if(b){e.stopImmediatePropagation();e.preventDefault();lvPop(b);return}
  if(LVPOP&&!e.target.closest('#bdlv')){LVPOP.remove();LVPOP=null}},true);
 const b=document.getElementById('addlv');if(b)b.title='Neues Geschoss oben: nur Aussenwände oder ganzes Geschoss 1:1 kopieren, auch mehrfach';
});
let PV0=null;H.refresh.push(()=>{if(!xhOn())xhHide();if(C.tool==='abbr'&&C.M.pv!==PV0){PV0=C.M.pv;C.toolOpt()}});

/* ---------- Befehle ---------- */
H.commands.push((s)=>{
 let m=s.match(/^geschoss(?:e)?\s+(?:1:1\s+)?kopier(?:en)?(?:\s+(\d+)(?:\s*(?:x|mal|×))?)?$/)||s.match(/^(\d+)\s*(?:x|mal|×)?\s*geschoss(?:e)?\s+kopier(?:en)?$/);
 if(m)return geschossNeu(+(m[1]||1),true);
 m=s.match(/^geschoss(?:e)?\s+aussenw(?:ä|ae|a)nde(?:\s+(\d+))?$/);if(m)return geschossNeu(+(m[1]||1),false);
 if(/^fadenkreuz( an| ein)?$/.test(s)){O.xh=true;saveO();return 'Fadenkreuz an: die Mitte ist der Klickpunkt.'}
 if(/^fadenkreuz (aus|weg)$/.test(s)){O.xh=false;saveO();xhHide();return 'Fadenkreuz aus: normaler Mauszeiger.'}
 return null});

C.bedienung={massState,geschossNeu,copyLevel,get xy(){return LASTXY},O};
