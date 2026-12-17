// mod:fehler – Rückmeldungen von Christian beim Testen im Artifact (17.12.2026)
//  1. Eigene Rückfragen statt prompt()/confirm()/alert(): im Artifact-Iframe sind die Browser-Dialoge gesperrt,
//     dort «passiert gar nichts». C.frage({titel,text,wert,ok,abbr,gefahr}) → Promise (Text bzw. true/false, null = abgebrochen).
//  2. Freier Text: eigenes Werkzeug «Text» (Kern), Text anklicken = wählen, ziehen = verschieben (Doppelklick ändert: mod/inline.js).
//  3. Masslinien: Fang auf die Linie einer bestehenden parallelen Masslinie (±1.5 mm Papier, blaue Fanglinie);
//     liegt sie dann auf derselben Linie und berührt/überlappt die andere, werden beide eine Kette (keine Doppelketten).
//  (4. Änderungswolke wählen/ändern/löschen: mod/planausgabe.js, markiert mod:fehler)
const C=window.CAD,H=C.HOOKS;
const esc=s=>C.esc(String(s==null?'':s));

/* ---------------------------------------------------------------- 1. Rückfrage im Fenster */
let FQ=null;
const frageAlt=function(o={}){// ersetzt durch C.frage aus mod/artif.js (gleiche Aufgabe)
return new Promise(res=>{
 let d=document.getElementById('fhDlg');if(!d){d=document.createElement('div');d.id='fhDlg';document.body.appendChild(d)}
 if(FQ)FQ(null);// offene Rückfrage abbrechen
 const mitWert=o.wert!==undefined;
 d.innerHTML=`<div class="fhbox" role="dialog" aria-modal="true"><b class="fhttl">${esc(o.titel||'Bitte bestätigen')}</b>${o.text?`<p class="sub">${esc(o.text)}</p>`:''}`+
  (mitWert?`<input id="fhIn" autocomplete="off" value="${esc(o.wert)}">`:'')+
  `<div class="btns"><button class="ib pri${o.gefahr?' rot':''}" data-fh="ok">${esc(o.ok||'OK')}</button><button class="ib" data-fh="x">${esc(o.abbr||'Abbrechen')}</button></div></div>`;
 d.style.display='flex';
 const fertig=v=>{if(FQ!==fertig)return;FQ=null;d.style.display='none';res(v)};FQ=fertig;
 const ok=()=>{if(!mitWert)return fertig(true);const v=d.querySelector('#fhIn').value.trim();if(!v){d.querySelector('#fhIn').focus();return}fertig(v)};
 d.onclick=e=>{if(e.target===d)return fertig(mitWert?null:false);const b=e.target.closest('[data-fh]');if(!b)return;b.dataset.fh==='ok'?ok():fertig(mitWert?null:false)};
 d.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();ok()}if(e.key==='Escape'){e.preventDefault();fertig(mitWert?null:false)}};
 setTimeout(()=>{const i=d.querySelector('#fhIn')||d.querySelector('[data-fh="ok"]');if(i){i.focus();if(i.select)i.select()}},20)})};
document.head.insertAdjacentHTML('beforeend',`<style>
#fhDlg{position:fixed;inset:0;background:rgba(20,30,40,.35);display:none;align-items:center;justify-content:center;z-index:3000}
#fhDlg .fhbox{background:#fff;border-radius:12px;padding:16px 18px;width:min(400px,94vw);box-shadow:0 12px 36px rgba(0,0,0,.25);font-size:13px}
#fhDlg .fhttl{font-size:15px;display:block;margin-bottom:4px}#fhDlg input{width:100%;box-sizing:border-box;padding:6px 8px;margin:6px 0 8px;font-size:14px}
#fhDlg .btns{display:flex;gap:6px;margin-top:8px}#fhDlg .ib.rot{background:#c62828;color:#fff;border-color:#c62828}
</style>`);

/* ---------------------------------------------------------------- 2. Text ziehen */
let TD=null;
H.down.push((e,p)=>{if(C.tool!=='sel'||C.viewMode!=='plan'||e.button!==0||e.shiftKey)return false;
 const id=C.hitId(e);if(!id||!/^TX/.test(id))return false;const t=C.M.texts.find(x=>x.id===id);if(!t)return false;
 if(C.hl.size>1&&C.hl.has(id))return false;// Gruppe: Kern verschiebt alle
 if(C.sel!==id)C.select(id);TD={t,p0:p,a0:[...t.p],x0:e.clientX,y0:e.clientY,moved:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.push((e,p)=>{if(!TD)return false;if(!TD.moved&&Math.hypot(e.clientX-TD.x0,e.clientY-TD.y0)<4)return true;
 const r=v=>Math.round(v*100)/100;TD.t.p=[r(TD.a0[0]+p[0]-TD.p0[0]),r(TD.a0[1]+p[1]-TD.p0[1])];TD.moved=true;C.renderPlan();return true});
H.up.push(()=>{if(!TD)return false;const d=TD;TD=null;if(d.moved){C.commit();C.say('Text verschoben.')}else C.refresh();return true});

/* ---------------------------------------------------------------- 3. Masslinien: Fang und Kette */
const cr=(a,b)=>a[0]*b[1]-a[1]*b[0],dt=(a,b)=>a[0]*b[0]+a[1]*b[1];
let GUIDE=null;
const par=(a,b)=>Math.abs(cr(a,b))<1e-3;
const ext=(d,u)=>{const t=d.pts.map(q=>dt(q,u));return[Math.min(...t),Math.max(...t)]};
// D: neue (dimPlace) oder gezogene Masskette; self: die gezogene selbst (nicht mit sich fangen)
H.dimPos.push((D,self)=>{GUIDE=null;if(!D||!D.dir||!D.pts||C.viewMode!=='plan')return;
 const u=D.dir,n=[-u[1],u[0]],o=dt(D.base,n),tol=1.5*C.scale/1000,lv=D.lv||C.M.cur;let best=null;
 for(const d of C.M.dims){if(d===self||d.lv!==lv)continue;C.chainNorm(d);if(!par(d.dir,u))continue;const o2=dt(d.base,n),g=Math.abs(o2-o);if(g<tol&&(!best||g<best.g))best={d,g,o2}}
 if(!best)return;D.base=[D.base[0]+n[0]*(best.o2-o),D.base[1]+n[1]*(best.o2-o)];
 const a=ext(D,u),b=ext(best.d,u);GUIDE={lv,u,n,o:best.o2,t0:Math.min(a[0],b[0]),t1:Math.max(a[1],b[1]),zu:a[0]<=b[1]+.002&&b[0]<=a[1]+.002,drag:!!self}});
H.planDraw.push(lv=>{if(!GUIDE||GUIDE.lv!==lv)return'';if(!C.dimPlace&&!GUIDE.drag)return'';const g=GUIDE,m=.6;
 const P=t=>C.W2S([g.u[0]*t+g.n[0]*g.o,g.u[1]*t+g.n[1]*g.o]),A=P(g.t0-m),B=P(g.t1+m);
 return`<g data-dimfang="1" pointer-events="none"><line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#0a84ff" stroke-width="1" stroke-dasharray="6 3" opacity=".9"/>`+
  `<text x="${(B[0]+4).toFixed(1)}" y="${(B[1]-4).toFixed(1)}" font-size="11" font-family="${C.FONT}" fill="#0a84ff">${g.zu?'wird eine Kette':'gleiche Linie'}</text></g>`});
H.up.push(()=>{if(GUIDE&&GUIDE.drag)GUIDE=null;return false});
// nach dem Setzen/Verschieben: mit berührender Kette auf derselben Linie verschmelzen
H.dimSet.push(d=>{GUIDE=null;if(!d||!d.pts||!d.dir)return;let cur=d,n=0;
 for(let it=0;it<20;it++){const u=cur.dir,nn=[-u[1],u[0]],o=dt(cur.base,nn),a=ext(cur,u);
  const e=C.M.dims.find(x=>x!==cur&&x.lv===cur.lv&&(C.chainNorm(x),par(x.dir,u))&&Math.abs(dt(x.base,nn)-o)<5e-4&&(()=>{const b=ext(x,u);return a[0]<=b[1]+.002&&b[0]<=a[1]+.002})());
  if(!e)break;
  for(const q of cur.pts)if(!e.pts.some(r=>Math.hypot(r[0]-q[0],r[1]-q[1])<.001))e.pts.push([...q]);
  const was=C.sel===cur.id;C.M.dims=C.M.dims.filter(x=>x!==cur);if(was)C.sel=e.id;cur=e;n++}
 if(n)C.say('Masslinien auf derselben Linie zu einer Kette verbunden.')});
H.keys.push((e,k)=>{if(k==='escape'&&GUIDE){GUIDE=null}return false});

C.fehler={get GUIDE(){return GUIDE}};
