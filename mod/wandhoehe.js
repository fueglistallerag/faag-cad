// mod:wandhoehe – Wandhöhe einstellen, Wand als Brüstung (Christian 22.12.2026: «Die Wand bei der Treppe soll nur eine
// Brüstung sein, 1 Meter hoch. Wie kann ich das einstellen?»).
// Feld w.h = Höhe in m ab OK fertig Boden; leer oder ab lichter Raumhöhe = bis Decke (wie bisher).
// Kern: C.wandTief(w) (Wand endet unter der Decke), C.wandHm(w,voll) (Rohhöhe für Mengen), Haken jointsTeil.
//  · Grundriss: bis 1.20 m unter der Schnitthöhe, also in Ansicht (weiss, dünner Umriss); höher = geschnitten wie jede Wand
//  · Stösse: niedrige und raumhohe Wände werden getrennt verbunden; die niedrige stösst stumpf an die raumhohe
//  · Schnitt, Fassade, 3D, Mengen, IFC: echte Höhe. Räume und Raumflächen bleiben, die Brüstung begrenzt den Raum weiterhin.
//  · Prüfung: am Treppenloch oder an der offenen Gebäudekante Schutzhöhe SIA 358; Öffnungen, die nicht mehr hineinpassen
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const f2=v=>(Math.round(v*100)/100).toFixed(2),esc=s=>C.esc(String(s??''));
const BR=1.0;      // Vorgabe Brüstung
const ANS=1.2;     // bis hier im Grundriss in Ansicht (Schnitthöhe des Grundrisses liegt darüber)
const MIN=.1,TOL=.06;
const tief=w=>C.wandTief(w);
const licht=w=>{const lv=C.lvOf(w.lv);return lv.h-C.FA-(+lv.db||.28)};
const inAnsicht=w=>tief(w)&&w.h<=ANS+1e-6;

/* ---------- Stösse ---------- */
// s der Schichtgrenze d von I auf der Geraden (Q, v)
const hit=(I,d,Q,v)=>{const den=cr(I.u,v);if(Math.abs(den)<1e-9)return null;return cr(sub(Q,C.pt(I,0,d)),v)/den};
const layAn=(I,Q,v)=>{const L=I.ly.map((l,i)=>[hit(I,I.d[i],Q,v),hit(I,I.d[i+1],Q,v)]);return L.flat().some(x=>x===null)?null:L};
// Lage des Punkts P auf der Wand O: s längs, d quer; null = berührt sie nicht
function auf(P,O){const r=sub(P,O.a),s=dot(r,O.u),d=dot(r,O.n);return Math.abs(d)<=O.T/2+TOL&&s>=-O.T/2-TOL&&s<=O.L+O.T/2+TOL?{s,d,ende:s<TOL+O.T/2?0:s>O.L-TOL-O.T/2?1:-1}:null}
function gemischt(voll,lo){const G=w=>C.infC.get(w.id);
 // niedrige Wand endet an der Fläche der raumhohen
 for(const w of lo){const I=G(w),E=C.J.get(w.id);for(const e of [0,1]){const P=e?I.b:I.a,ib=e?mul(I.u,-1):I.u;let best=null,flucht=false;
   for(const o of voll){if(o.lv!==w.lv)continue;const O=G(o),q=auf(P,O);if(!q)continue;
    if(Math.abs(cr(I.u,O.u))<.03){if(q.ende>=0&&dot(sub(add(O.a,mul(O.u,O.L/2)),P),ib)<0)flucht=true;continue}
    const sg=dot(ib,O.n)>0?1:-1,L=layAn(I,add(O.a,mul(O.n,sg*O.T/2)),O.u);if(!L)continue;
    const m=L.flat().reduce((a,b)=>a+b,0)/(2*L.length);if(!best||(e?m<best.m:m>best.m))best={m,L}}
   if(best){E[e]={kind:'T',lay:best.L,stroke:'none'}}else if(flucht)E[e]={kind:'cont',lay:I.ly.map(()=>[e?I.L:0,e?I.L:0]),stroke:'none'}}
  // Kreuzung mit einer raumhohen Wand: die niedrige ist dort unterbrochen
  for(const o of voll){if(o.lv!==w.lv)continue;const O=G(o),den=cr(I.u,O.u);if(Math.abs(den)<.03)continue;const d=sub(O.a,I.a),s=cr(d,O.u)/den,t=cr(d,I.u)/den;if(s<O.T/2+TOL||s>I.L-O.T/2-TOL||t<TOL||t>O.L-TOL)continue;
   const A=layAn(I,add(O.a,mul(O.n,O.T/2)),O.u),B=layAn(I,add(O.a,mul(O.n,-O.T/2)),O.u);if(!A||!B)continue;const [l1,h1,sgl]=A[0][0]<B[0][0]?[A,B,1]:[B,A,-1];
   (E.x=E.x||[]).push({s,lo:l1,hi:h1,sgl,o:o.id,slo:Math.min(...l1.flat()),shi:Math.max(...h1.flat())})}}
 // raumhohe Wand, deren Ende nur niedrige Wände trifft: Ecke bis zur Aussenkante, sonst an deren Fläche
 for(const w of voll){const I=G(w),E=C.J.get(w.id);for(const e of [0,1]){if(E[e].kind!=='free')continue;const P=e?I.b:I.a,ib=e?mul(I.u,-1):I.u,N=[];
   for(const o of lo){if(o.lv!==w.lv)continue;const O=G(o),q=auf(P,O);if(q&&Math.abs(cr(I.u,O.u))>.03)N.push({O,q})}
   if(!N.length)continue;const ecke=N.length===1&&N[0].q.ende>=0,O=N[0].O,sg=(dot(ib,O.n)>0?1:-1)*(ecke?-1:1),L=layAn(I,add(O.a,mul(O.n,sg*O.T/2)),O.u);
   if(L)E[e]={kind:'free',lay:L,stroke:'all'}}}}
H.jointsTeil=run=>{const M=C.M,A=M.walls,lo=A.filter(tief);if(!lo.length)return false;
 const voll=A.filter(w=>!lo.includes(w)),J=new Map(),F=[],abs=[];
 try{for(const T of [voll,lo]){M.walls=T;run();for(const [k,v] of C.J)J.set(k,v);F.push(...C.infC);abs.push(...C.absatz)}}finally{M.walls=A}
 C.J=J;C.infC.clear();for(const [k,v] of F)C.infC.set(k,v);C.absatz=abs;gemischt(voll,lo);return true};

/* ---------- Decke: über einer Brüstung an Terrasse/Balkon liegt keine ---------- */
const FREI=/balkon|terrass|loggia|sitzplatz|laube|veranda|dachgarten/i;
const seiten=w=>{const I=C.infC.get(w.id)||C.info(w);return[1,-1].map(k=>k*(I.T/2+.12)).map(d=>[.15,.5,.85].map(t=>C.pt(I,I.L*t,d)))};
C.wandDecke=w=>{if(!tief(w))return true;const S=seiten(w).flat(),R=C.M.rooms.filter(r=>r.lv===w.lv&&S.some(p=>C.inPoly(p,r.poly)));return !R.some(r=>FREI.test(r.name||''))||R.some(r=>!FREI.test(r.name||''))};

/* ---------- Einstellen ---------- */
function setzen(ws,h){let n=0;for(const w of ws){if(h==null||h>=licht(w)-.005){if(w.h!==undefined){delete w.h;n++}}else{const v=Math.round(Math.max(MIN,h)*1e4)/1e4;if(w.h!==v){w.h=v;n++}}}return n}
const ganz=w=>w.bg?C.M.walls.filter(x=>x.bg===w.bg):[w];// Bogenwand: alle Stücke
const gewaehlt=id=>{const ids=new Set([...(C.hl||[]),C.sel,id].filter(Boolean));const L=C.M.walls.filter(w=>ids.has(w.id));return[...new Set(L.flatMap(ganz))]};
const name=o=>{try{return C.on(o)}catch(_){return o.id}};
const passtNicht=w=>tief(w)?C.M.open.filter(o=>o.wall===w.id&&(+o.sill||0)+o.h>w.h+.005):[];
function melden(ws){const t=ws.find(tief),x=ws.flatMap(passtNicht);
 return(t?`${ws.length>1?ws.length+' Wände':'Wand'} ${f2(t.h)} m hoch ab fertig Boden${t.h<=ANS?', im Grundriss als Brüstung':''}. Höhe rechts unter Eigenschaften ändern.`:`${ws.length>1?ws.length+' Wände gehen':'Wand geht'} wieder bis zur Decke.`)+
  (x.length?` Achtung: ${x.map(name).join(', ')} ${x.length>1?'passen':'passt'} nicht mehr in die Wand.`:'')}
function anwenden(ws,h){if(!ws.length)return null;const n=setzen(ws,h);if(n){C.commit()}return melden(ws)}
function stueck(w,s,h){const [lo,hi]=C.fang.segAt(w,s),L=C.info(w).L;let p=w;if(hi<L-.05)C.splitWallAt(w,hi);if(lo>.05)p=C.splitWallAt(w,lo)||w;setzen([p],h);C.commit();C.select(p.id);return melden([p])}
// zurück bis Decke: vorher geteilte Stücke wieder zu einer Wand zusammenfügen
function bisDecke(ws){const n=setzen(ws,null);if(n){for(const w of ws)if(!w.bg&&C.M.walls.includes(w)&&C.fang&&C.fang.merge)C.fang.merge(w);C.commit()}return melden(ws.filter(w=>C.M.walls.includes(w)))}

/* ---------- Eigenschaften rechts ---------- */
const feld=w=>`<input data-wh="${esc(w.id)}" inputmode="decimal" value="${tief(w)?C.lenIn(w.h):''}" placeholder="bis Decke" title="Höhe ab fertig Boden (${C.einheit()}). Leer = bis Decke (${f2(licht(w))} m)">`;
const knoepfe=w=>`<div class="btns"><button class="ib${tief(w)&&Math.abs(w.h-BR)<.001?' on':''}" data-whb="br" title="Wand 1.00 m hoch ab fertig Boden">Brüstung 1.00</button><button class="ib${tief(w)?'':' on'}" data-whb="de" title="Wand bis unter die Decke">Bis Decke</button></div>`;
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('[data-wh]');if(!i)return;e.stopPropagation();const w=C.M.walls.find(x=>x.id===i.dataset.wh);if(!w)return;
 const t=i.value.trim();if(!t||/decke/i.test(t)){C.say(bisDecke(gewaehlt(w.id)));return}
 const h=C.lenEin(t);if(h==null||h<MIN){C.say('Wandhöhe nicht erkannt, zum Beispiel 1.00 oder 100cm. Leer = bis Decke.');C.renderProps();return}
 C.say(anwenden(gewaehlt(w.id),h));C.renderProps()},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-whb]');if(!b)return;const ws=gewaehlt();if(!ws.length)return;C.say(b.dataset.whb==='br'?anwenden(ws,BR):bisDecke(ws));C.renderProps()});

/* ---------- Rechtsklick, Suchfeld ---------- */
H.ctx=H.ctx||[];
H.ctx.push((el,id,p)=>{if(!el||!id||C.kindOf(id)!=='wall')return null;const ws=gewaehlt(id),L=[];
 if(ws.some(w=>!tief(w)||Math.abs(w.h-BR)>.001))L.push({t:'Als Brüstung (1.00 m)',f:()=>C.say(anwenden(ws,BR))});
 if(ws.length===1&&!el.bg&&!tief(el)&&p&&C.viewMode==='plan'&&C.fang){const I=C.info(el),s=Math.max(0,Math.min(I.L,dot(sub(p,el.a),I.u))),[lo,hi]=C.fang.segAt(el,s);
  if(lo>.05||hi<I.L-.05)L.push({t:`Nur dieses Stück als Brüstung (${f2(hi-lo)} m lang)`,f:()=>C.say(stueck(el,s,BR))})}
 if(ws.some(tief))L.push({t:'Bis Decke',f:()=>C.say(bisDecke(ws))});
 return L});
H.commands.push(s=>{s=String(s).trim().toLowerCase();const m=s.match(/^(?:als )?(?:brüstung|bruestung|wandhöhe|wandhoehe|wand höhe)(?:\s+(.+))?$/),d=/^(wand )?bis (zur )?decke$/.test(s);if(!m&&!d)return;
 const ws=gewaehlt();if(!ws.length)return 'Zuerst die Wand anklicken, dann «Brüstung» oder «Wandhöhe 1.20».';
 if(d||m&&/^(bis )?decke$/.test(m[1]||''))return bisDecke(ws);
 if(!m[1]&&/^wand/.test(s))return `Wandhöhe dazuschreiben, zum Beispiel «Wandhöhe 1.20» oder «bis Decke».`;
 const h=m[1]?C.lenEin(m[1]):BR;return h==null||h<MIN?'Höhe nicht erkannt, zum Beispiel «Brüstung 1.10».':anwenden(ws,h)});

/* ---------- Grundriss: Höhe anschreiben (1:50 und grösser) ---------- */
H.planDraw.push(lv=>{if(C.scale>50)return'';let o='';const seen=new Set();
 for(const w of C.M.walls){if(w.lv!==lv||!inAnsicht(w)||w.bg&&seen.has(w.bg))continue;if(w.bg)seen.add(w.bg);const [a,b,I]=C.clear(w),t='BR '+f2(w.h),fs=Math.min(C.T(1.8),I.T*C.pv.s*.72),br=fs*.56*t.length;
  if(fs<C.T(1)||C.opsOf(w).length||(b-a)*C.pv.s<br+C.T(2))continue;const c=C.W2S(C.pt(I,(a+b)/2,0)),q=C.W2S(C.pt(I,(a+b)/2+1,0));let g=Math.atan2(q[1]-c[1],q[0]-c[0])*180/Math.PI;if(g>90.01)g-=180;if(g<=-89.99)g+=180;
  o+=`<text data-br="${esc(w.id)}" x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}" dy=".35em" text-anchor="middle" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="#111" transform="rotate(${g.toFixed(2)} ${c[0].toFixed(1)} ${c[1].toFixed(1)})" pointer-events="none">${t}</text>`}
 return o});

/* ---------- Prüfung ---------- */
const QA='SIA 358 (Absturzsicherung: Schutzhöhe 1.00 m ab fertig Boden, Brüstung ab 20 cm Stärke 0.90 m)';
const QO='Öffnung höher als die Wand';
const soll=w=>(C.infC.get(w.id)||C.info(w)).T>=.2-1e-3?.9:1;
function loecher(lvId){const i=C.M.levels.findIndex(l=>l.id===lvId);if(i<1)return[];const u=C.M.levels[i-1].id;return(C.M.stairs||[]).filter(s=>s.lv===u&&!s.ab).flatMap(s=>{try{return C.STX.holes(s).map(b=>b.poly||[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]])}catch(_){return[]}})}
const dKante=(p,P)=>{let m=1e9;for(let i=0;i<P.length;i++){const a=P[i],v=sub(P[(i+1)%P.length],a),t=Math.max(0,Math.min(1,dot(sub(p,a),v)/(dot(v,v)||1)));m=Math.min(m,len(sub(p,add(a,mul(v,t)))))}return m};
// 'treppe' = steht am Treppenloch, 'kante' = aussen geht es mehr als 1 m hinunter
function absturz(w,L,A){const S=seiten(w);if(S.some(R=>R.some(p=>L.some(P=>C.inPoly(p,P)||dKante(p,P)<.1))))return'treppe';
 const li=C.M.levels.findIndex(l=>l.id===w.lv),lv=C.M.levels[li];if(!A||lv.z-(C.plausi?C.plausi.terrain():0)<=1.001)return null;
 for(const R of S){const p=R[1];if(C.M.rooms.some(r=>r.lv===w.lv&&C.inPoly(p,r.poly)))continue;const k=A.at(p);if(k>=0&&A.IN[li]&&A.IN[li][k])continue;
  let unten=false;for(let j=li-1;j>=0;j--){const lj=C.M.levels[j];if(k>=0&&A.IN[j]&&A.IN[j][k]&&lv.z-(lj.z+lj.h)<1)unten=true}if(!unten)return'kante'}return null}
H.checks.push(()=>{const ws=C.M.walls.filter(w=>tief(w)&&!w.ab);if(!ws.length)return[];C.joints();const out=[],LC={};let A=null;try{A=C.huelle&&C.huelle.ana()}catch(_){}
 for(const w of ws){const lv=C.lvOf(w.lv),L=LC[w.lv]||(LC[w.lv]=loecher(w.lv)),k=w.h<soll(w)-.005?absturz(w,L,A):null;
  if(k)out.push(['f',`${lv.name} · Brüstung ${w.nr||w.id} ${k==='treppe'?'am Treppenloch':'an der Gebäudekante'} zu tief: ${f2(w.h)} m statt mind. ${f2(soll(w))} m ab fertig Boden.`,w.id,QA]);
  for(const o of passtNicht(w))out.push(['f',`${lv.name} · ${name(o)} passt nicht in die ${f2(w.h)} m hohe Wand: Öffnung reicht bis ${f2((+o.sill||0)+o.h)} m.`,o.id,QO])}
 return out});
const RB=/Brüstung \S+ (am Treppenloch|an der Gebäudekante) zu tief/,RO=/passt nicht in die [\d.]+ m hohe Wand/;
if(C.hgFix)C.hgFix.push(
 [RB,'Auf Schutzhöhe erhöhen',c=>{const w=C.M.walls.find(x=>x.id===c[2]);if(!w)return null;setzen(ganz(w),soll(w));return `Brüstung auf ${f2(soll(w))} m erhöht.`}],
 [RO,'Wand wieder bis Decke',c=>{const o=C.M.open.find(x=>x.id===c[2]),w=o&&C.M.walls.find(x=>x.id===o.wall);if(!w)return null;setzen(ganz(w),null);return 'Wand geht wieder bis zur Decke.'}],
 [RO,'Öffnung löschen',c=>{const o=C.M.open.find(x=>x.id===c[2]);if(!o)return null;const n=name(o);if(C.sel===o.id)C.sel=null;return C.del(o.id)?n+' gelöscht.':null}]);
if(C.pruefInfo){const v0=C.pruefInfo.vorschlag,s0=C.pruefInfo.themaOf;C.pruefInfo.vorschlag=c=>RB.test(c[1])?'Brüstung auf die Schutzhöhe erhöhen oder ein Geländer aufsetzen.':RO.test(c[1])?'Wand wieder bis zur Decke führen oder die Öffnung löschen.':v0(c);
 if(s0)C.pruefInfo.themaOf=c=>RB.test(c[1])||RO.test(c[1])?'Plausibilität und Absturzsicherung':s0(c)}
C.wandhoehe={BR,ANS,tief,licht,inAnsicht,feld,knoepfe,setzen,anwenden,bisDecke,stueck,passtNicht,soll,absturz,loecher};
