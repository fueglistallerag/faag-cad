import {pcLaden} from './pcladen.js';
// mod:decken – Geschossdecken wie im Ingenieurplan (Christian 21.12.2026: «In den Grundrissen lässt sich die Darstellung der
// Deckenstärke anzeigen und auch eintragen. Die Deckenfelder können angepasst werden, wie in einem Ingenieurplan. Dafür gibt es in
// der Leiste unten einen neuen Button.» – Geschossdecken «automatisch generiert. Wir müssen sie aber bearbeiten»: Begrenzung wie
// Revit «Begrenzung für Geschossdecke»).
//  1. Statusleiste «Decken»: im Grundriss die Decke über dem Geschoss als Felder – Umriss blau, Diagonale, Kästchen «Decke ü. EG
//     h=28cm». Die Stärke im Kästchen antippen (Doppelklick) und eintippen.
//  2. Ohne eigene Felder: ein Feld automatisch = Umriss aus Räumen und Wänden ohne Dämmung (die Decke endet aussen am Mauerwerk).
//     Ecke ziehen, Kantenmitte ziehen (neue Ecke) oder «Feld teilen» macht daraus eigene Felder (Handänderung bleibt);
//     Rechtsklick › «Zurück auf automatisch» löscht die eigenen Felder dieses Geschosses.
//  3. Feld teilen: zwei Punkte der Feldgrenze klicken (Shift = frei, sonst rechtwinklig). Jedes Feld hat seine Stärke.
//  4. Schnitt: die Decke ist im Bereich eines Felds so dick wie das Feld (OK Rohdecke bleibt, UK wandert).
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cm=v=>String(Math.round(v*1000)/10);
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const DK=lv=>(lv&&+lv.db)||.28;
const BL='#1f6fd1';
C.KINDS.push('dfeld');C.XK.push({k:'dfeld',pre:'DF',name:'Deckenfelder'});
H.planPost=H.planPost||[];H.ctx=H.ctx||[];H.propsAdd=H.propsAdd||[];

let ON=false;try{ON=localStorage.getItem('bzcad-decken')==='1'}catch(e){}
let DRAG=null,SPLIT=null,AUTOC={k:'',v:null};
const FL=()=>C.M.dfeld||[];
const autoId=lv=>'DFA_'+lv;
const isDF=id=>typeof id==='string'&&(/^DF\d+$/.test(id)||id.startsWith('DFA_'));

/* ---------- polygon-clipping zur Laufzeit (wie mod/bad3.js), sonst Rechteck um die Wände ---------- */
let PC=null;(async()=>{try{const m={exports:await pcLaden()};PC=m.exports&&m.exports.union?m.exports:null;AUTOC.k='';C.M&&ON&&C.renderPlan()}catch(e){PC=null}})();

// mod:detailplan polygon-clipping bricht an gedrehten Häusern an fast deckungsgleichen Kanten ab (911 OG: Decke wurde zum Rechteck).
// Dann dieselbe Rechnung auf 0.001 … 0.1 mm gerundet (wie mod/huelle.js robust)
let RN=0;const rg=P=>{const q=P.map(p=>RN?[Math.round(p[0]*RN)/RN,Math.round(p[1]*RN)/RN]:[p[0],p[1]]);return[...q,[q[0][0],q[0][1]]]};
function robust(fn){let err;for(const r of [0,1e6,1e5,1e4]){RN=r;try{const v=fn();RN=0;return v}catch(e){err=e}}RN=0;throw err}
/* ---------- automatisches Feld: Räume + Wände ohne Dämmung ---------- */
function autoPoly(lv){const M=C.M,key=lv+'|'+C.VER+'|'+!!PC;if(AUTOC.k===key)return AUTOC.v;C.joints&&C.joints();const parts=[];
 const RL=M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2),streif=[];
 for(const r of RL){const gd=C.huelle&&C.huelle.gedeckt?C.huelle.gedeckt(r):[r.poly];parts.push(...gd);if(gd[0]!==r.poly)for(const P of gd)streif.push(...fugen(P,RL.filter(q=>q!==r)))}/* Loggia: Decke nur über dem gedeckten Teil, nicht über dem Balkon (Christian 24.12.2026) */
 const dae=[],mau=[];for(const w of M.walls.filter(w=>w.lv===lv&&(!C.wandDecke||C.wandDecke(w)))){const G={},DM={};try{C.wallPieces(w,(i,p,m)=>{const mt=m.l[0];if(mt==='daemm'&&streif.length&&!w.bg)(DM[i]=DM[i]||[]).push(...p);if(mt==='daemm'||mt==='luft'||w.bg)return;(G[i]=G[i]||[]).push(...p)})}catch(e){}
  for(const k in DM){const h=hull(DM[k]);if(h.length>2)dae.push({h,w})}for(const k in G){const h=C.einst&&C.einst.auflager(w)/* mod:einstein */||hull(G[k]);if(h.length>2){parts.push(h);mau.push(...h)}}}// je Schicht die Hülle der Stücke: Öffnungen geschlossen, Gehrungen bleiben (Bogenwände ausgenommen)
 let v=null;
 if(PC&&parts.length){try{const R=robust(()=>{const T=parts.map(p=>[rg(p)]),S=streif.flatMap(q=>dae.filter(d=>q.u.some(u=>{const x=d.w.b[0]-d.w.a[0],y=d.w.b[1]-d.w.a[1];return Math.abs(x*u[1]-y*u[0])<.02*Math.hypot(x,y)})).flatMap(d=>{if(!q.f)return PC.intersection([rg(q.p)],[rg(d.h)]);const p=kurz(q.p,q,mau),f=kurz(q.f,q,mau);return p&&f?[...PC.intersection([rg(p)],[rg(d.h)]),[rg(f)]]:[]}));return PC.union(...T,...S)});let best=null,ba=0;for(const pg of R){const ring=pg[0].slice(0,-1),a=Math.abs(area(ring));if(a>ba){ba=a;best=ring}}v=best&&simplify(best)}catch(e){v=null}}
 if(!v&&parts.length){const xs=parts.flat().map(q=>q[0]),ys=parts.flat().map(q=>q[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);v=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
 if(v&&area(v)<0)v.reverse();AUTOC={k:key,v};return v}
// mod:detailplan Loggia: die Decke läuft über die gedämmte Wand zwischen Loggia und Zimmer durch. Je Kante, hinter der innert 80 cm ein Raum liegt, ein Streifen
function kurz(p,q,m){/* nicht weiter als das Mauerwerk dahinter: die Dämmung an der Hausecke trägt keine Decke */const u=q.u[0],t=q=>q[0]*u[0]+q[1]*u[1],s=x=>(x[0]-q.p[0][0])*q.n[0]+(x[1]-q.p[0][1])*q.n[1],M=m.filter(x=>s(x)>0&&s(x)<.45).map(t);if(!M.length)return null;const lo=Math.min(...M),hi=Math.max(...M),k=p.map(q=>{const a=t(q),c=Math.max(lo,Math.min(hi,a))-a;return[q[0]+u[0]*c,q[1]+u[1]*c]});return Math.abs(area(k))>1e-4?k:null}
function fugen(P,R){const s=area(P)>0?1:-1,o=[],N=P.length,K=P.map((a,i)=>{const b=P[(i+1)%N],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.1)return null;const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[s*u[1],-s*u[0]];
  return[.2,.5,.8].filter(t=>[.3,.45,.6,.8].some(d=>R.some(r=>C.inPoly([a[0]+u[0]*L*t+n[0]*d,a[1]+u[1]*L*t+n[1]*d],r.poly)))).length>1?{a,b,u,n}:null}),p=(q,...V)=>V.reduce((c,[v,t])=>[c[0]+v[0]*t,c[1]+v[1]*t],q);
 K.forEach((k,i)=>{if(!k)return;o.push({u:[k.u],n:k.n,f:/* Raumkante liegt oft 1–5 cm vor der Wand */[p(k.a,[k.n,-.01]),p(k.b,[k.n,-.01]),p(k.b,[k.n,.05]),p(k.a,[k.n,.05])],p:[p(k.a,[k.n,-.01]),p(k.b,[k.n,-.01]),p(k.b,[k.n,.4]),p(k.a,[k.n,.4])]});const m=K[(i+1)%N];/* Ecke zwischen zwei solchen Wänden */if(m)o.push({u:[k.u,m.u],p:[p(k.b,[k.n,-.01],[m.n,-.01]),p(k.b,[k.n,.4]),p(k.b,[k.n,.4],[m.n,.4]),p(k.b,[m.n,.4])]})});return o}
function hull(P){const Q=P.map(q=>[q[0],q[1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const p of Q){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=1e-12)lo.pop();lo.push(p)}for(const p of Q.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=1e-12)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))}
// kollineare und doppelte Punkte weg (Union liefert viele Zwischenpunkte an Wandstössen)
function simplify(P){let Q=P.map(q=>[+q[0].toFixed(4),+q[1].toFixed(4)]);let ch=true;
 while(ch&&Q.length>3){ch=false;for(let i=0;i<Q.length;i++){const a=Q[(i+Q.length-1)%Q.length],b=Q[i],c=Q[(i+1)%Q.length],ab=sub(b,a),bc=sub(c,b);
   if(len(ab)<.005||Math.abs(ab[0]*bc[1]-ab[1]*bc[0])<1e-5*Math.max(1,len(ab)*len(bc))){Q.splice(i,1);ch=true;break}}}return Q}
function felder(lv){const L=FL().filter(f=>f.lv===lv);if(L.length)return L;const P=autoPoly(lv);if(!P)return[];const F=[{id:autoId(lv),lv,poly:P,auto:true}];
 // Attika eben (mod/huelle tief 2): unter der Terrasse ist die Decke dünner als innen – eigenes automatisches Feld mit dieser Stärke
 try{const A=PC&&C.huelle&&C.huelle.ana&&C.huelle.ana(),t=A&&A.terr.find(t=>t.lo.id===lv&&t.s.tief===2),G=t&&C.gelP&&C.gelP(t);
  if(G&&G.deck.length){const ring=R=>[rg(R)],D=()=>G.deck.map(ring),big=Rs=>{let b=null,ba=0;for(const pg of Rs){const r=pg[0].slice(0,-1),a=Math.abs(area(r));if(a>ba){ba=a;b=r}}return ba>.5?simplify(b):null};
   const inn=big(robust(()=>PC.difference(ring(P),...D()))),ter=big(robust(()=>PC.intersection(ring(P),PC.union(...D()))));
   if(inn&&ter){if(area(inn)<0)inn.reverse();if(area(ter)<0)ter.reverse();F[0].poly=inn;F.push({id:autoId(lv)+'_T',lv,poly:ter,auto:true,dbT:+(t.zd-t.zu).toFixed(3)})}}}catch(e){}
 return F}
const dbOf=f=>f.dbT?f.dbT:f.auto?DK(C.lvOf(f.lv)):(+f.db||DK(C.lvOf(f.lv)));
function getField(id){if(!id)return null;if(id.startsWith('DFA_')){const t=id.endsWith('_T'),lv=id.slice(4,t?-2:undefined);return felder(lv).find(f=>f.id===id)||null}return FL().find(f=>f.id===id)||null}
// automatisches Feld in ein eigenes verwandeln (bei der ersten Handänderung)
function eigen(f){if(!f.auto)return f;const n={id:C.nid('DF'),lv:f.lv,poly:f.poly.map(q=>q.slice()),db:f.dbT||DK(C.lvOf(f.lv))};C.M.dfeld.push(n);if(C.sel===f.id)C.sel=n.id;return n}

/* ---------- Zeichnen im Grundriss ---------- */
function labelPos(P){// Schwerpunkt; liegt er ausserhalb (L-Form), Mitte der längsten Diagonale
 let A=0,x=0,y=0;const o=P[0];for(let i=0;i<P.length;i++){const a=sub(P[i],o),b=sub(P[(i+1)%P.length],o),c=a[0]*b[1]-b[0]*a[1];A+=c;x+=(a[0]+b[0])*c;y+=(a[1]+b[1])*c}
 const g=Math.abs(A)>1e-9?add(o,[x/(3*A),y/(3*A)]):P[0];return C.inPoly(g,P)?g:mul(add(P[0],P[diagI(P)]),.5)}
function diagI(P){let bi=0,bd=0;for(let i=1;i<P.length;i++){const d=len(sub(P[i],P[0]));if(d>bd){bd=d;bi=i}}return bi}
H.planDraw.push(lv=>{if(!ON||C.viewMode!=='plan')return'';const L=felder(lv),lvo=C.lvOf(lv);if(!L.length)return'';const W2S=C.W2S,T=C.T,PL=P=>P.map(q=>W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
 const fs=Math.max(10,T(2.2));let o='<g data-dk="1">';
 for(const f of L){const P=f.poly,s=C.sel===f.id||C.hl.has(f.id),j=diagI(P),a=W2S(P[0]),b=W2S(P[j]);
  o+=`<polygon data-id="${esc(f.id)}" points="${PL(P)}" fill="${BL}" fill-opacity="${s?.08:.02}" stroke="${BL}" stroke-width="${s?2.6:1.6}"${f.auto?' stroke-dasharray="7 4"':''}/>`;
  o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${BL}" stroke-width="1" pointer-events="none"/>`;
  const c=W2S(labelPos(P)),t1='Decke ü. '+(lvo.kurz||lvo.id),t2='h='+cm(dbOf(f))+'cm',w=Math.max(t1.length,t2.length)*fs*.58+12,hh=fs*2.6;
  o+=`<g data-dkl="${esc(f.id)}"><rect x="${c[0]-w/2}" y="${c[1]-hh/2}" width="${w}" height="${hh}" fill="#fff" stroke="${BL}" stroke-width="1.2"/>`+
   `<text x="${c[0]}" y="${c[1]-fs*.25}" text-anchor="middle" font-size="${fs}" font-family="${C.FONT}" fill="${BL}" pointer-events="none">${esc(t1)}</text>`+
   `<text data-tx="dk:${esc(f.id)}:h" x="${c[0]}" y="${c[1]+fs*1}" text-anchor="middle" font-size="${fs}" font-family="${C.FONT}" fill="${BL}" style="cursor:text">${esc(t2)}</text></g>`;
  if(s){P.forEach((q,i)=>{const p=W2S(q);o+=`<rect class="grip" data-dfg="${esc(f.id)}:${i}" x="${p[0]-5}" y="${p[1]-5}" width="10" height="10" fill="#fff" stroke="${BL}" stroke-width="1.5" style="cursor:move"/>`;
    const m=W2S(mul(add(q,P[(i+1)%P.length]),.5));o+=`<circle class="grip" data-dfm="${esc(f.id)}:${i}" cx="${m[0]}" cy="${m[1]}" r="4" fill="${BL}" fill-opacity=".55" style="cursor:copy"><title>ziehen = neue Ecke</title></circle>`})}}
 if(SPLIT&&SPLIT.a&&SPLIT.cur){const a=W2S(SPLIT.a),b=W2S(SPLIT.cur);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${BL}" stroke-width="2" stroke-dasharray="6 3" pointer-events="none"/>`}
 return o+'</g>'});

/* ---------- Stärke im Plan eintippen ---------- */
C.TXX=C.TXX||{};
C.TXX.dk={get:(id)=>{const f=getField(id);return f?cm(dbOf(f)):null},
 set:(id,_f,t)=>{const f=getField(id);if(!f)return;let n=C.numv?C.numv(t.replace(/^h\s*=\s*/i,'').replace(/cm$/i,'')):parseFloat(t);if(!isFinite(n))return C.say('Stärke nicht erkannt.');if(n<1)n*=100;
  if(n<10||n>80)return C.say('Deckenstärke 10 bis 80 cm.');
  if(f.dbT){const i=C.M.levels.findIndex(l=>l.id===f.lv),hi=C.M.levels[i+1],el=hi&&(C.M.terrasse||[]).find(e=>e.lv===hi.id);if(!el)return;el.dkT=n/100;C.commit();return C.say('Decke unter der Terrasse: '+n+' cm.')}
  if(f.auto){const lv=C.lvOf(f.lv);lv.db=n/100;lv.dt=undefined}else f.db=n/100;C.commit();C.say('Decke über '+C.lvOf(f.lv).name+(f.auto?'':' ('+f.id+')')+': '+n+' cm.')}};

/* ---------- Ziehen, Teilen ---------- */
const snap=(p,e)=>{if(e&&e.shiftKey)return p;const g=C.gs?C.gs():.01;return[Math.round(p[0]/g)*g,Math.round(p[1]/g)*g]};
H.down.unshift((e,p)=>{if(!ON||C.viewMode!=='plan'||e.button!==0)return false;
 if(SPLIT){const q=snap(p,e);if(!SPLIT.a){SPLIT.a=q;SPLIT.cur=q;C.renderPlan();return true}let b=q;if(!e.shiftKey){const d=sub(q,SPLIT.a);b=Math.abs(d[0])>Math.abs(d[1])?[q[0],SPLIT.a[1]]:[SPLIT.a[0],q[1]]}teilen(SPLIT.id,SPLIT.a,b);SPLIT=null;return true}
 const g=e.target.closest&&e.target.closest('[data-dfg],[data-dfm]');
 if(g){const s0=g.dataset.dfg||g.dataset.dfm,id=s0.slice(0,s0.lastIndexOf(':')),i=s0.slice(s0.lastIndexOf(':')+1);
  let f=getField(id);if(!f)return false;f=eigen(f);let k=+i;if(g.dataset.dfm){f.poly.splice(k+1,0,mul(add(f.poly[k],f.poly[(k+1)%f.poly.length]),.5));k=k+1}
  C.select(f.id);DRAG={f,k,p0:p,o:f.poly[k].slice(),moved:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
 if(C.tool==='sel'){const lab=e.target.closest&&e.target.closest('[data-dkl]');if(lab&&!e.target.closest('[data-tx]')){C.select(lab.dataset.dkl);return true}}
 return false});
H.move.push((e,p)=>{if(SPLIT&&SPLIT.a){SPLIT.cur=snap(p,e);C.renderPlan();return true}
 if(!DRAG)return false;const d=sub(snap(p,e),snap(DRAG.p0,e));DRAG.f.poly[DRAG.k]=add(DRAG.o,d);DRAG.moved=len(d)>0;C.renderPlan();return true});
H.up.push(()=>{if(!DRAG)return false;const m=DRAG.moved;DRAG.f.poly=simplify(DRAG.f.poly);DRAG=null;C.commit();if(m)C.say('Deckenfeld angepasst. Rechtsklick › «Zurück auf automatisch» setzt zurück.');return true});
H.keys.push((e,k)=>{if(SPLIT&&k==='Escape'){SPLIT=null;C.renderPlan();C.say('Teilen abgebrochen.');return true}return false});
// Feld entlang einer Linie teilen (Halbebenen-Schnitt)
function clipHalf(P,a,n){const out=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dp=dot(sub(p,a),n),dq=dot(sub(q,a),n);if(dp>=0)out.push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);out.push(add(p,mul(sub(q,p),t)))}}return out}
function teilen(id,a,b){let f=getField(id);if(!f)return;const u=sub(b,a);if(len(u)<.05)return C.say('Die Feldgrenze ist zu kurz.');const n=[-u[1],u[0]];
 const A=clipHalf(f.poly,a,n),B=clipHalf(f.poly,a,mul(n,-1));if(A.length<3||B.length<3||Math.abs(area(A))<.05||Math.abs(area(B))<.05)return C.say('Die Linie teilt das Feld nicht – über das Feld hinaus ziehen.');
 f=eigen(f);f.poly=simplify(A);const g={id:C.nid('DF'),lv:f.lv,poly:simplify(B),db:dbOf(f)};C.M.dfeld.push(g);C.commitSel(g.id);C.say('Feld geteilt: '+f.id+' und '+g.id+'. Stärke im Kästchen antippen und eintippen.')}
function teilenStart(id){SPLIT={id,a:null,cur:null};C.say('Feldgrenze: zwei Punkte klicken (Shift = schräg). Esc bricht ab.')}
function zurueck(lv){C.M.dfeld=FL().filter(f=>f.lv!==lv);C.select(null);C.commit();C.say('Decke über '+C.lvOf(lv).name+': wieder automatisch (Umriss aus Räumen und Wänden).')}

/* ---------- Eigenschaften, Rechtsklick ---------- */
H.props.push((el,id)=>{if(!isDF(id))return'';const f=getField(id);if(!f)return'';const lv=C.lvOf(f.lv);
 return`<p class="ttl">Deckenfeld${f.auto?' (automatisch)':' '+esc(f.id)}</p><p class="sub">Decke über ${esc(lv.name)} · ${C.fm(Math.abs(area(f.poly)))} m²</p>`+
  C.row('Stärke cm',`<input type="number" data-dfk="db" value="${cm(dbOf(f))}">`)+
  `<div class="btns"><button class="ib" data-dfa="teilen">Feld teilen</button>${FL().some(x=>x.lv===f.lv)?'<button class="ib" data-dfa="auto">Zurück auf automatisch</button>':''}${f.auto?'':'<button class="ib rot" data-act="del">Feld löschen</button>'}</div>`+
  `<p class="sub">Ecke ziehen = Begrenzung ändern, Punkt auf der Kante ziehen = neue Ecke, Rechtsklick auf eine Ecke = Ecke entfernen. Die Stärke lässt sich auch im Kästchen im Plan eintippen.</p>`});
$('#props').addEventListener('change',e=>{const t=e.target;if(t.dataset.dfk!=='db')return;const f=getField(C.sel);if(!f)return;C.TXX.dk.set(f.id,'h',t.value)});
$('#props').addEventListener('click',e=>{const b=e.target.closest('[data-dfa]');if(!b)return;const f=getField(C.sel);if(!f)return;if(b.dataset.dfa==='teilen')teilenStart(f.id);else zurueck(f.lv)});
H.ctx.push((el,id,p)=>{if(!ON||!isDF(id))return[];const f=getField(id);if(!f)return[];const it=[];
 if(p&&f.poly.length>3){let k=-1,bd=8/C.pv.s;f.poly.forEach((q,i)=>{const d=len(sub(q,p));if(d<bd){bd=d;k=i}});if(k>=0)it.push({t:'Ecke entfernen',f:()=>{const x=eigen(f);x.poly.splice(k,1);C.commit()}})}
 it.push({t:'Feld teilen',f:()=>teilenStart(f.id)});if(FL().some(x=>x.lv===f.lv))it.push({t:'Zurück auf automatisch',f:()=>zurueck(f.lv)});return it});

/* ---------- Schnitt: Deckenstärke je Feld ---------- */
H.elevData.push(({E,cuts,ivCut})=>{if(!E||!E.cut)return;const M=C.M;
 for(const lv of M.levels){const own=FL().filter(f=>f.lv===lv.id);if(!own.length)continue;const zO=lv.z+lv.h-C.FA,d0=DK(lv);
  const ivs=own.map(f=>({iv:ivCut(f.poly),db:dbOf(f)})).filter(x=>x.iv);if(!ivs.length)continue;const neu=[];
  for(const c of cuts){if(c.mat!=='beton'||c.poly||Math.abs(c.z1-zO)>1e-3||Math.abs(c.z1-c.z0-d0)>1e-3)continue;
   const segs=[];for(const x of ivs){const u0=Math.max(c.u0,x.iv[0]),u1=Math.min(c.u1,x.iv[1]);if(u1-u0>1e-3)segs.push([u0,u1,x.db])}if(!segs.length)continue;
   segs.sort((a,b)=>a[0]-b[0]);let u=c.u0;const orig=Object.assign({},c);
   for(const [u0,u1,db] of segs){if(u0>u+1e-3)neu.push(Object.assign({},orig,{u0:u,u1:u0}));neu.push(Object.assign({},orig,{u0,u1,z0:zO-db,dfeld:1}));u=u1}
   if(u<orig.u1-1e-3)neu.push(Object.assign({},orig,{u0:u,u1:orig.u1}));c.u1=c.u0;c.z1=c.z0;c.weg=1}
  // Wände enden unter der Rohdecke des Feldes darüber (dickeres Feld = Wand kürzer)
  for(const c of cuts){if(c.weg||c.dfeld||Math.abs(c.z1-(zO-d0))>1e-3||c.z1-c.z0<.5)continue;
   for(const x of ivs){if(Math.abs(x.db-d0)<1e-4)continue;const u0=Math.max(c.u0,x.iv[0]),u1=Math.min(c.u1,x.iv[1]);if(u1-u0<1e-3)continue;
    const orig=Object.assign({},c);if(u0>c.u0+1e-3)neu.push(Object.assign({},orig,{u1:u0}));if(u1<c.u1-1e-3)neu.push(Object.assign({},orig,{u0:u1}));
    neu.push(Object.assign({},orig,{u0,u1,z1:zO-x.db,dfeld:1}));c.weg=1;break}}
  for(let i=cuts.length-1;i>=0;i--)if(cuts[i].weg)cuts.splice(i,1);cuts.push(...neu)}});

/* ---------- Decke unter dem ganzen Geschoss (Christian 21.12.2026: «OG Beton fehlt») ----------
   Bisher entstand die Decke nur unter gezeichneten Räumen und Wänden. Neu: alle Zellen im Umriss des Geschosses,
   die keine Wand und keine Terrasse sind (die Terrasse hat ihre eigene, tiefere Decke). */
let FOOTC={k:'',v:null};
(H.slabFoot=H.slabFoot||[]).push(lvId=>{if(!C.huelle||!C.huelle.ana)return[];const A=C.huelle.ana();if(!A)return[];const li=C.M.levels.findIndex(l=>l.id===lvId);if(li<0||!A.IN[li])return[];
 const key=C.VER+'|'+lvId+'|'+A.N;if(FOOTC.k===key)return FOOTC.v;
 const terr=new Uint8Array(A.N);for(const t of A.terr)if(t.li===li)t.cells.forEach(k=>terr[k]=1);
 const f=k=>A.IN[li][k]&&A.T[li][k]<2&&!terr[k],used=new Uint8Array(A.N),o=[];
 for(let j=0;j<A.ny;j++)for(let i=0;i<A.nx;i++){const k=A.K(i,j);if(!f(k)||used[k])continue;let i1=i;while(i1+1<A.nx&&f(A.K(i1+1,j))&&!used[A.K(i1+1,j)])i1++;let j1=j;
  for(;;){if(j1+1>=A.ny)break;let okk=true;for(let a=i;a<=i1;a++){const q=A.K(a,j1+1);if(!f(q)||used[q]){okk=false;break}}if(!okk)break;j1++}
  for(let b=j;b<=j1;b++)for(let a=i;a<=i1;a++)used[A.K(a,b)]=1;const x0=A.xs[i],y0=A.ys[j],x1=A.xs[i1+1],y1=A.ys[j1+1];o.push([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])}
 FOOTC={k:key,v:o};return o});

/* ---------- Statusleiste: Knopf «Decken» ---------- */
const ICD='<path d="M3 7h18v4H3z"/><path d="M3 7l18 4" stroke-width="1"/><path d="M6 11v8M18 11v8"/>';
function knopf(){const g=document.querySelector('#stbar [data-stg="ds"]');if(!g||g.querySelector('[data-stdk]'))return;
 g.insertAdjacentHTML('beforeend',`<button type="button" class="stb" data-stdk="1" title="Geschossdecken im Grundriss: Felder, Stärke eintippen, Begrenzung von Hand (wie Ingenieurplan)" aria-pressed="${ON}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICD}</svg><span>Decken</span></button>`);
 g.querySelector('[data-stdk]').addEventListener('click',e=>{e.stopPropagation();umschalten()});sync()}
function sync(){const b=document.querySelector('#stbar [data-stdk]');if(b){b.classList.toggle('on',ON);b.setAttribute('aria-pressed',ON)}}
function umschalten(v){ON=v==null?!ON:!!v;try{localStorage.setItem('bzcad-decken',ON?'1':'0')}catch(e){}if(!ON){SPLIT=null;if(isDF(C.sel))C.select(null)}sync();C.renderPlan();
 C.say(ON?'Decken: Decke über dem Geschoss als Felder. Stärke im Kästchen antippen, Feld anklicken für Ecken und «Feld teilen».':'Decken ausgeblendet.')}
H.refresh.push(()=>{knopf();sync()});
H.commands.push(s=>{if(/^(decken|deckenfelder|geschossdecken?)$/.test(s)){umschalten(true);return'Decken eingeblendet.'}});

C.decken={felder,autoPoly,umschalten,teilen,zurueck,get on(){return ON},get split(){return SPLIT}};
