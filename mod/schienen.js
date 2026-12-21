// mod:schienen – Vorhangschienen als Zubehör am Fenster (Christian 19.12.2026, diktiert):
// «Normalerweise tun wir die 8 cm von der Wand weg. Und wenn wir 2 Schienen haben, von Schiene zu Schiene nochmal 8 cm
//  und seitlich vom Fenster zwischen 20 und 30 cm breit, manchmal aber auch von Wand zu Wand.»
// - Daten am Fenster: o.vs={n:1|2, a:Abstand Wand, a2:Schiene zu Schiene, ue:Überstand seitlich je Seite, ww:Wand zu Wand}.
//   Varianten, Phasen, Kopieren und Rückgängig gelten damit automatisch.
// - Setzen/Ändern: Rechtsklick aufs Fenster › «Vorhangschiene» und im Doppelklick-Schnellfeld (mod/fenstermenu.js, Haken fmQuickAdd).
// - Raumseite = Innenseite der Aussenwand (Raum neben dem Fenster, sonst Seite der Tragschicht).
// - Grundriss: gestrichelt (über der Schnittebene, SIA 400), 1:100 eine Linie, ab 1:50 jede Schiene; «VS» bzw. «VS 2-läufig».
//   Gewähltes Fenster: Abstand Wand, Schiene zu Schiene und Überstand seitlich antippen und eintippen.
//   Überstand links/rechts einzeln (o.vs.ul/ur, sonst ue), Länge immer beschriftet («VS L=1.70») und gewählt antippbar:
//   eingetippte Länge verteilt sich gleich auf beide Seiten (Christian 19.12.2026: «wie eine Masslinie … vermasst, wie lange»).
// - 3D: dünnes Profil unter der Decke. Mengen (BKP 271 Gipser (Christian 19.12.2026), Laufmeter je Raum, Haken mengenRows) und Liste «Vorhangschienen».
const C=window.CAD,H=C.HOOKS;
H.ctx=H.ctx||[];H.fmQuickAdd=H.fmQuickAdd||[];H.mengenRows=H.mengenRows||[];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const esc=s=>C.esc(String(s)),cmv=x=>Math.round(x*100),r2=v=>Math.round(v*100)/100;
const DEF={n:1,a:.08,a2:.08,ue:.25,ww:0};
const isF=o=>o&&o.kind==='fenster';
const vsOf=o=>o&&o.vs?Object.assign({},DEF,o.vs):null;
const DK=lv=>(lv&&+lv.db)||.20;

/* ---------- Geometrie ---------- */
// Lage der Schienen: Wandseite, Abstände, Anfang/Ende entlang der Wand (s), begrenzt durch die nächsten Querwände
function geo(o){const v=vsOf(o);if(!v)return null;const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;
 let I=C.infC.get(w.id);if(!I){C.joints();I=C.infC.get(w.id)}if(!I)return null;
 const c=C.pt(I,o.t,0);let sg=0;
 // mod:schiene4 Wandfläche aus den Schichten (I.d), nicht T/2: Wand mit Bezugslinie an einer Seite liegt nicht mittig zur Achse
 const nL=I.d&&I.d.length?I.d.length-1:0,dP=I.d&&I.d.length?Math.max(I.d[0],I.d[nL]):I.T/2,dM=I.d&&I.d.length?Math.min(I.d[0],I.d[nL]):-I.T/2;
 for(const s of [1,-1]){const q=add(c,mul(I.n,(s>0?dP:dM)+s*.06));if(C.M.rooms.some(r=>r.lv===w.lv&&C.inPoly(q,r.poly))){sg=s;break}}
 if(!sg){const k=I.core>=0?(I.d[I.core]+I.d[I.core+1])/2:0;sg=k<0?-1:1}// ohne Raum: Seite der Tragschicht = innen
 const f=sg>0?dP:dM,offs=[f+sg*v.a];if(v.n>1)offs.push(f+sg*(v.a+v.a2));
 const off=offs[offs.length-1],o0=o.t-o.w/2,o1=o.t+o.w/2;let L0=null,L1=null;
 // Querwände: Schnitt der Schienenlinie mit den Wandflächen anderer Wände im selben Geschoss
 for(const x of C.M.walls){if(x===w||x.lv!==w.lv)continue;const O=C.infC.get(x.id)||C.info(x);if(Math.abs(cr(I.u,O.u))<.2)continue;
  for(const dO of [O.T/2,-O.T/2]){const Q=add(O.a,mul(O.n,dO)),s=C.sHit(I,off,Q,O.u);if(s==null)continue;
   const P=C.pt(I,s,off),tO=dot(sub(P,O.a),O.u);if(tO<-O.T/2-.02||tO>O.L+O.T/2+.02)continue;
   if(s<=o0+.01&&(L0==null||s>L0))L0=s;if(s>=o1-.01&&(L1==null||s<L1))L1=s}}
 if(L0==null)L0=Math.min(0,o0);if(L1==null)L1=Math.max(I.L,o1);
 const uL=v.ul!=null?v.ul:v.ue,uR=v.ur!=null?v.ur:v.ue;let lo=o0-uL,hi=o1+uR,eng=false;
 if(v.ww){lo=L0;hi=L1}else{if(lo<L0-1e-6){lo=L0;eng=true}if(hi>L1+1e-6){hi=L1;eng=true}}
 return{v,uL,uR,w,I,sg,f,offs,lo,hi,L:Math.max(0,hi-lo),o0,o1,L0,L1,eng,lv:w.lv}}
const roomOf=(o,g)=>{const q=add(C.pt(g.I,o.t,0),mul(g.I.n,g.f+g.sg*.3));return C.M.rooms.find(r=>r.lv===g.lv&&C.inPoly(q,r.poly))||null};
const name=v=>'VS'+(v.n>1?' 2-läufig':'');
const desc=v=>(v.n>1?'2-läufig':'1-läufig')+(v.ww?', Wand zu Wand':(v.ul!=null||v.ur!=null)&&(v.ul!=null?v.ul:v.ue)!==(v.ur!=null?v.ur:v.ue)?', seitlich '+cmv(v.ul!=null?v.ul:v.ue)+' / '+cmv(v.ur!=null?v.ur:v.ue)+' cm':', seitlich je '+cmv(v.ue)+' cm')+', '+cmv(v.a)+' cm ab Wand';

/* ---------- Ändern ---------- */
function targets(o){const ids=C.kontext&&C.kontext.selIds?C.kontext.selIds():[o.id];const L=ids.map(id=>C.M.open.find(x=>x.id===id)).filter(isF);return L.length?L:[o]}
function setVs(o,fn,msg){const L=targets(o);L.forEach(x=>{const v=Object.assign({},DEF,x.vs||{});fn(v,x);if(v.n===0)delete x.vs;else x.vs=v});C.commit();
 C.say((L.length>1?L.length+' Fenster':C.on(o))+': '+msg+'. Ctrl+Z holt zurück.')}
// Eingabe: «8» = 8 cm, «0.08» = 8 cm, «25» = 25 cm
function readCm(s){s=String(s).trim().replace(',','.');if(!s)return null;const m=s.match(/^(-?[\d.]+)\s*(cm|m)?$/i);if(!m)return NaN;let n=parseFloat(m[1]);if(isNaN(n))return NaN;
 if(m[2]&&m[2].toLowerCase()==='m')return n;if(m[2]||n>=1)return n/100;return n}
// Länge: «1.85» = m, «185» = cm
function readM(s){s=String(s).trim().replace(',','.');if(!s)return null;const m=s.match(/^([\d.]+)\s*(cm|m)?$/i);if(!m)return NaN;const n=parseFloat(m[1]);if(isNaN(n))return NaN;if(m[2])return m[2].toLowerCase()==='m'?n:n/100;return n>=30?n/100:n}
const LIM={a:[.02,.5,'Abstand zur Wand zwischen 2 und 50 cm'],a2:[.03,.3,'Schiene zu Schiene zwischen 3 und 30 cm'],ue:[0,1.5,'Überstand seitlich zwischen 0 und 150 cm'],ul:[0,1.5,'Überstand links zwischen 0 und 150 cm'],ur:[0,1.5,'Überstand rechts zwischen 0 und 150 cm'],L:[.1,30,'Länge zwischen 10 cm und 30 m']};
function setVal(o,k,val){const lim=LIM[k];if(val==null||isNaN(val)||val<lim[0]-1e-9||val>lim[1]+1e-9){C.say('Nicht übernommen: '+lim[2]+'.');return false}
 const v=Object.assign({},DEF,o.vs||{});if(k==='L'){const u=Math.max(0,(val-o.w)/2);v.ue=u;delete v.ul;delete v.ur;v.ww=0}else{v[k]=val;if(k==='ue'){delete v.ul;delete v.ur}if(k==='ue'||k==='ul'||k==='ur')v.ww=0}o.vs=v;C.commit();
 const hint=/^u/.test(k)&&(val<.2-1e-9||val>.3+1e-9)?' (Bürostandard 20–30 cm)':'';
 C.say(C.on(o)+': Vorhangschiene '+({a:'Abstand zur Wand',a2:'Schiene zu Schiene',ue:'Überstand seitlich',ul:'Überstand links',ur:'Überstand rechts',L:'Länge'})[k]+' '+(k==='L'?C.fm(val)+' m':cmv(val)+' cm')+hint+'. Ctrl+Z holt zurück.');return true}
async function ask(o,k){const v=vsOf(o)||DEF;const t={a:'Abstand zur Wand (cm)',a2:'Abstand Schiene zu Schiene (cm)',ue:'Überstand seitlich je Seite (cm, üblich 20–30)'}[k];
 const r=await C.frage({titel:'Vorhangschiene',text:t,wert:String(cmv(v[k])),ok:'Übernehmen'});if(r==null||r===false)return;
 const L=targets(o),val=readCm(r);if(val==null||isNaN(val))return C.say('Nicht übernommen: Zahl in cm eintippen.');
 if(L.length>1){const lim=LIM[k];if(val<lim[0]||val>lim[1])return C.say('Nicht übernommen: '+lim[2]+'.');setVs(o,x=>{x[k]=val;if(k==='ue'){x.ww=0;delete x.ul;delete x.ur}},'Vorhangschiene '+cmv(val)+' cm')}
 else{if(!o.vs)o.vs=Object.assign({},DEF);setVal(o,k,val)}}

/* ---------- Rechtsklick ---------- */
const it=(t,f,key)=>({t,f,key});
H.ctx.push((el,id)=>{if(!el||C.kindOf(id)!=='open'||!isF(el))return null;const o=el,v=vsOf(o);
 const lab='Vorhangschiene: '+(v?(v.n>1?'2-läufig':'1-läufig')+(v.ww?', Wand zu Wand':''):'keine');
 return[{t:lab,key:'›',sub:()=>{const cur=vsOf(o);const L=[
   it('1-läufig'+(cur&&cur.n===1?' ✓':''),()=>setVs(o,x=>{x.n=1},'Vorhangschiene 1-läufig, '+cmv((cur||DEF).a)+' cm ab Wand')),
   it('2-läufig'+(cur&&cur.n===2?' ✓':''),()=>setVs(o,x=>{x.n=2},'Vorhangschiene 2-läufig (8 + 8 cm)')),
   it('Wand zu Wand'+(cur&&cur.ww?' ✓':''),()=>setVs(o,x=>{x.ww=cur&&cur.ww?0:1},cur&&cur.ww?'Vorhangschiene seitlich je '+cmv((cur||DEF).ue)+' cm':'Vorhangschiene von Wand zu Wand'))];
  if(cur){L.push(it('Überstand seitlich: '+cmv(cur.ue)+' cm …',()=>ask(o,'ue')),it('Abstand zur Wand: '+cmv(cur.a)+' cm …',()=>ask(o,'a')));
   if(cur.n>1)L.push(it('Schiene zu Schiene: '+cmv(cur.a2)+' cm …',()=>ask(o,'a2')));
   L.push(it('Vorhangschiene entfernen',()=>setVs(o,x=>{x.n=0},'Vorhangschiene entfernt')))}
  return L}}]});

/* ---------- Schnellfeld (Doppelklick, mod/fenstermenu.js) ---------- */
{const st=document.createElement('style');st.textContent=`#fmQuick .vsq{border-top:1px solid #e5e9ef;margin-top:5px;padding-top:5px}#fmQuick .vsq .ms{margin:4px 0 0 65px}#fmQuick .vsq input{width:46px}`;document.head.appendChild(st)}
function quickHtml(o){const v=vsOf(o),b=(k,n,on)=>`<button type="button" data-vsb="${k}" class="${on?'on':''}">${n}</button>`;
 return `<div class="vsq"><div class="bt"><span>Vorhang</span>${b('0','keine',!v)}${b('1','1-läufig',v&&v.n===1)}${b('2','2-läufig',v&&v.n===2)}${b('ww','Wand zu Wand',v&&v.ww)}</div>`+
  (v?`<div class="ms">${v.ww?'':`<label>seitlich<input data-vsf="ue" value="${cmv(v.ue)}"></label>`}<label>ab Wand<input data-vsf="a" value="${cmv(v.a)}"></label>${v.n>1?`<label>Schiene–Schiene<input data-vsf="a2" value="${cmv(v.a2)}"></label>`:''}</div>`:'')+'</div>'}
H.fmQuickAdd.push(o=>isF(o)?quickHtml(o):'');
const FQ=()=>C.fenstermenu&&C.fenstermenu.Q;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#fmQuick [data-vsb]');const q=FQ();if(!b||!q)return;const o=q.o,k=b.dataset.vsb,v=Object.assign({},DEF,o.vs||{});
 if(k==='0')delete o.vs;else{if(k==='ww')v.ww=o.vs&&o.vs.ww?0:1;else v.n=+k;o.vs=v}
 const box=q.box.querySelector('.vsq');if(box)box.outerHTML=quickHtml(o);C.renderPlan();const fi=q.box.querySelector('input[data-vsf]')||q.box.querySelector('input');if(fi)fi.focus()});// Vorschau; Esc im Schnellfeld stellt alles zurück, OK/Enter übernimmt
document.addEventListener('input',e=>{const i=e.target.closest&&e.target.closest('#fmQuick input[data-vsf]');const q=FQ();if(!i||!q||!q.o.vs)return;const k=i.dataset.vsf,val=readCm(i.value),lim=LIM[k];
 if(val==null||isNaN(val)||val<lim[0]||val>lim[1]){i.style.borderColor='#d33';return}i.style.borderColor='';const nv=Object.assign({},q.o.vs,{[k]:val});if(k==='ue'){delete nv.ul;delete nv.ur}q.o.vs=nv;C.renderPlan()});

/* ---------- Grundriss ---------- */
const SEL=o=>C.sel===o.id||(C.hl&&C.hl.has&&C.hl.has(o.id))||(FQ()&&FQ().o===o);
function lab(p,txt,key,id){const c=C.W2S(p),wd=txt.length*7+12;return `<g data-vsed="${key}" data-vsid="${id}" style="cursor:text"><title>Antippen und eintippen</title><rect x="${c[0]-wd/2}" y="${c[1]-9}" width="${wd}" height="18" rx="5" fill="#fff" stroke="#0a84ff" stroke-width="1.3"/><text x="${c[0]}" y="${c[1]+4}" text-anchor="middle" font-size="12" font-weight="600" fill="#0a84ff" font-family="${C.FONT}">${esc(txt)}</text></g>`}
function dimL(a,b,col='#0a84ff'){const p=C.W2S(a),q=C.W2S(b);return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="1.1"/><circle cx="${p[0]}" cy="${p[1]}" r="2.2" fill="${col}"/><circle cx="${q[0]}" cy="${q[1]}" r="2.2" fill="${col}"/>`}
// mod:schiene4 Lage der Beschriftung (Mitte, t entlang der Wand, d quer): neben dem Fenster, wo bis zur nächsten Wand Platz ist;
// sonst über die ganze Breite, aber hinter dem Flügelaufschlag (Flügelbreite) – nie auf Schiene, Aufschlag oder Zarge
function labPos(o,g,fs,txt){const s=C.pv.s||100,fm=fs/s,tw=txt.length*fs*.56/s,last=g.offs[g.offs.length-1],gap=.04,dT=last+g.sg*(.03+fm*.7);
 const rR=g.L1-g.o1-gap,rL=g.o0-g.L0-gap,need=tw+gap;
 if(rR>=need||rL>=need){if(rR>=need&&(rR>=rL||rL<need))return{t:g.o1+gap+tw/2,d:dT,seite:'r'};return{t:g.o0-gap-tw/2,d:dT,seite:'l'}}
 const nf=o.oa==='fest'||C.scale>50?0:Math.max(1,Math.min(6,+o.fl||(o.w>1.6?2:1))),rad=nf?o.w/nf:0;// Flügelaufschlag nur bis 1:50 gezeichnet (mod/detail50.js)
 return{t:(g.lo+g.hi)/2,d:g.f+g.sg*Math.max(Math.abs(last-g.f)+.03+fm*.7,rad+.05+fm*.7),seite:'m'}}
H.planDraw.push(lv=>{if(C.viewMode!=='plan')return '';let s='',ed='';const sc=C.scale,da=`stroke-dasharray="${C.T(2).toFixed(1)} ${C.T(1).toFixed(1)}"`;
 for(const o of C.M.open){if(!o.vs||!isF(o))continue;const g=geo(o);if(!g||g.lv!==lv||g.L<.05)continue;const {I,sg}=g,isS=SEL(o),col=isS?'#0a84ff':'#222';
  // mod:schiene4 (Christian 21.12.2026: «die Querstriche braucht es nicht, nur zwei gestrichelte Linien»): je Schiene eine
  // gestrichelte Linie in jedem Massstab, keine Querstriche an den Enden
  for(const off of g.offs){const A=C.W2S(C.pt(I,g.lo,off)),B=C.W2S(C.pt(I,g.hi,off));
   s+=`<line data-vs="${o.id}" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${col}" stroke-width="${C.lw(.18)}" ${da} pointer-events="none"/>`}
  // Beschriftung frei von Linien: raumseitig hinter der letzten Schiene, seitlich neben dem Fenster (dort schlägt kein Flügel auf)
  const last=g.offs[g.offs.length-1],fs=Math.max(7,C.T(1.5)),LP=labPos(o,g,fs,name(g.v)+' L='+C.fm(g.L)),P=C.W2S(C.pt(I,LP.t,LP.d));
  const U=sub(C.W2S(C.pt(I,1,0)),C.W2S(C.pt(I,0,0)));let ang=Math.atan2(U[1],U[0])*180/Math.PI;if(ang>90.1)ang-=180;if(ang<-89.9)ang+=180;
  s+=`<text data-vslab="${o.id}" x="${P[0].toFixed(1)}" y="${P[1].toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="${col}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${ang.toFixed(1)} ${P[0].toFixed(1)} ${P[1].toFixed(1)})" pointer-events="none">${name(g.v)} L=${C.fm(g.L)}</text>`;
  // gewählt: Masse antippen
  if(isS&&lv===C.M.cur){const f=g.f,r1=last+sg*.8,r2=last+sg*1.1,sA=o.t-Math.min(.15,o.w/4),sB=o.t+Math.min(.15,o.w/4);// Zeile 1/2 raumseitig, weg von den Massen des Fensters
   ed+=dimL(C.pt(I,sA,f),C.pt(I,sA,g.offs[0]))+`<g pointer-events="none">${dimL(C.pt(I,sA,g.offs[0]),C.pt(I,sA,r1-sg*.1),'#9cc8ff')}</g>`+lab(C.pt(I,sA,r1),cmv(g.v.a)+' ab Wand','a',o.id);
   if(g.offs[1]!=null)ed+=dimL(C.pt(I,sB,g.offs[0]),C.pt(I,sB,g.offs[1]))+`<g pointer-events="none">${dimL(C.pt(I,sB,g.offs[1]),C.pt(I,sB,r2-sg*.1),'#9cc8ff')}</g>`+lab(C.pt(I,sB,r2),cmv(g.v.a2)+' Schiene–Schiene','a2',o.id);
   const dOff=r1;
   if(!g.v.ww){if(g.o0-g.lo>.01)ed+=dimL(C.pt(I,g.lo,dOff),C.pt(I,g.o0,dOff))+lab(C.pt(I,(g.lo+g.o0)/2,dOff),String(cmv(g.o0-g.lo)),'ul',o.id);
    if(g.hi-g.o1>.01)ed+=dimL(C.pt(I,g.o1,dOff),C.pt(I,g.hi,dOff))+lab(C.pt(I,(g.o1+g.hi)/2,dOff),String(cmv(g.hi-g.o1)),'ur',o.id);
    {const rL=last+sg*1.45;ed+=dimL(C.pt(I,g.lo,rL),C.pt(I,g.hi,rL))+lab(C.pt(I,(g.lo+g.hi)/2,rL),'L '+C.fm(g.L),'L',o.id)}}
   else{ed+=`<g pointer-events="none">${dimL(C.pt(I,g.lo,dOff),C.pt(I,g.hi,dOff))}</g>`;const c=C.W2S(C.pt(I,(g.lo+g.hi)/2,r2+sg*.3));const t='Wand zu Wand '+C.fm(g.L);ed+=`<g pointer-events="none"><rect x="${c[0]-t.length*3.3-6}" y="${c[1]-9}" width="${t.length*6.6+12}" height="18" rx="5" fill="#0a84ff"/><text x="${c[0]}" y="${c[1]+4}" text-anchor="middle" font-size="11.5" fill="#fff" font-family="${C.FONT}">${esc(t)}</text></g>`}}}
 return (s?`<g data-vsplan="1">${s}</g>`:'')+(ed?`<g data-vsdims="1">${ed}</g>`:'')});
// Mass antippen → Eingabefeld an Ort und Stelle
let IN=null;
const cur=(o,k)=>{const g=geo(o);if(!g)return vsOf(o)[k];return k==='L'?g.L:k==='ul'?g.o0-g.lo:k==='ur'?g.hi-g.o1:g.v[k]};
function closeIn(apply){if(!IN)return;const q=IN;IN=null;q.inp.remove();if(apply){const o=C.M.open.find(x=>x.id===q.id);const val=q.k==='L'?readM(q.inp.value):readCm(q.inp.value);if(o&&val!=null){if(isNaN(val))C.say('Nicht übernommen: Zahl in cm eintippen.');else if(Math.abs(val-cur(o,q.k))>1e-6)setVal(o,q.k,val)}}}
document.addEventListener('pointerdown',e=>{if(IN&&e.target!==IN.inp){closeIn(true)}const g=e.target.closest&&e.target.closest('[data-vsed]');if(!g||e.button!==0)return;e.preventDefault();e.stopPropagation();
 const o=C.M.open.find(x=>x.id===g.dataset.vsid);if(!o||!o.vs)return;const k=g.dataset.vsed,r=g.getBoundingClientRect(),inp=document.createElement('input');inp.id='vsIn';
 Object.assign(inp.style,{position:'fixed',left:(r.left-2)+'px',top:(r.top-3)+'px',width:Math.max(60,r.width+8)+'px',zIndex:2100,font:'13px system-ui,sans-serif',padding:'2px 5px',border:'1.5px solid #0a84ff',borderRadius:'5px'});
 inp.value=k==='L'?C.fm(cur(o,k)):String(cmv(cur(o,k)));document.body.appendChild(inp);IN={inp,id:o.id,k};
 inp.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter'){ev.preventDefault();closeIn(true)}else if(ev.key==='Escape'){ev.preventDefault();closeIn(false)}});
 setTimeout(()=>{inp.focus();inp.select()},0);C.say('Vorhangschiene: Mass in cm eintippen, Enter übernimmt.')},true);

/* ---------- 3D: dünnes Profil unter der Decke ---------- */
let MAT=null;
H.build3.push((model3,{li,pick})=>{const T=C.THREE,a=[],ids=[];const LV=C.M.levels;
 for(const o of C.M.open){if(!o.vs||!isF(o))continue;const g=geo(o);if(!g||g.L<.05)continue;const i=LV.findIndex(l=>l.id===g.lv);if(i<0||C.cutTop&&i>li)continue;const lv=LV[i],top=lv.z+lv.h-DK(lv),bw=.012;
  for(const off of g.offs){const R=[C.pt(g.I,g.lo,off-bw),C.pt(g.I,g.hi,off-bw),C.pt(g.I,g.hi,off+bw),C.pt(g.I,g.lo,off+bw)];C.prism(a,ids,o.id,R,top-.025,top-.002)}}
 if(!a.length)return;const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(a,3));geom.computeVertexNormals();
 MAT=MAT||new T.MeshStandardMaterial({color:0xd8dadc,roughness:.4,metalness:.5});const m=new T.Mesh(geom,MAT);m.userData.ids=ids;m.userData.std=MAT;m.name='vorhangschienen';model3.add(m);if(pick)pick.push(m)});

/* ---------- Mengen und Liste ---------- */
function alle(){const out=[];C.joints();for(const o of C.M.open){if(!o.vs||!isF(o)||o.ab)continue;const g=geo(o);if(!g)continue;const r=roomOf(o,g);out.push({o,g,r,lm:g.L*g.v.n})}return out}
H.mengenRows.push(put=>{for(const x of alle()){const lv=x.g.lv;put('271.0','Vorhangschiene '+(x.g.v.n>1?'2-läufig':'1-läufig')+' (Laufmeter)',lv+' · '+(x.r?x.r.name:C.on(x.o)),x.lm,'m',[x.o.id],lv)}});
if(C.listen&&C.listen.LISTS){const lvName=id=>{const l=C.lvOf(id);return l?l.name:id||''};
 C.listen.LISTS.vs={name:'Vorhangschienen',sort:'gs',cols:[{k:'gs',n:'Geschoss'},{k:'raum',n:'Raum'},{k:'fen',n:'Fenster'},{k:'art',n:'Ausführung'},{k:'ab',n:'ab Wand cm',z:1},{k:'ue',n:'seitlich cm'},{k:'L',n:'Länge m',z:1,d:2},{k:'lm',n:'Laufmeter m',z:1,s:1,d:2}],
  rows:()=>alle().map(x=>({id:x.o.id,ids:[x.o.id],lv:x.g.lv,v:{gs:lvName(x.g.lv),raum:x.r?x.r.name:'',fen:(x.o.nr||x.o.id)+' '+cmv(x.o.w)+'/'+cmv(x.o.h),art:x.g.v.n>1?'2-läufig':'1-läufig',ab:cmv(x.g.v.a)+(x.g.v.n>1?' + '+cmv(x.g.v.a2):''),ue:x.g.v.ww?'Wand zu Wand':x.g.uL===x.g.uR?String(cmv(x.g.uL)):cmv(x.g.uL)+' / '+cmv(x.g.uR),L:r2(x.g.L),lm:r2(x.lm)}}))}}

if(C.listenDialog&&C.listenDialog.TABS&&!C.listenDialog.TABS.some(x=>x[0]==='vs')){const T=C.listenDialog.TABS,i=T.findIndex(x=>x[0]==='fenster');T.splice(i<0?T.length:i+1,0,['vs','Vorhänge'])}// Reiter im Dialog «Listen»

/* ---------- Prüfung: Schiene stösst an eine Querwand ---------- */
H.checks.push(()=>{const L=[];for(const x of alle()){const g=x.g;if(g.v.ww||!g.eng)continue;const l=Math.max(0,g.o0-g.lo),r=Math.max(0,g.hi-g.o1);
 L.push(['i',`Vorhangschiene bei ${C.on(x.o)}: seitlich nur ${cmv(Math.min(l,r))} cm Platz bis zur Wand – Vorschlag: «Wand zu Wand» (Rechtsklick aufs Fenster › Vorhangschiene).`,x.o.id])}return L});

/* ---------- Befehle ---------- */
H.commands.push(s=>{const m=s.match(/^(vorhangschiene|vs)(\s+(2|zwei)[- ]?l(ä|ae)ufig|\s+wand zu wand|\s+weg)?$/);if(!m)return;const o=C.sel&&C.M.open.find(x=>x.id===C.sel);
 if(!isF(o))return'Zuerst ein Fenster wählen, dann «Vorhangschiene».';const v=Object.assign({},DEF,o.vs||{});const opt=(m[2]||'').trim();
 if(opt==='weg'){delete o.vs;C.commit();return C.on(o)+': Vorhangschiene entfernt.'}if(/^(2|zwei)/.test(opt))v.n=2;if(opt==='wand zu wand')v.ww=1;o.vs=v;C.commit();return C.on(o)+': Vorhangschiene '+desc(v)+'.'});

C.schienen={geo,alle,DEF,readCm,labPos};
