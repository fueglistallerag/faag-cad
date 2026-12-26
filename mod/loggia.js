// mod:loggia – Loggia als Raum erkennen, offene Raumkante melden (Christian 26.12.2026, 911: «Brüstung bei Loggia fehlt. Loggia ist auch
// komplett rausgefallen und es hat keine Raumbezeichnung mehr. Die Brüstung hört einfach auf.»)
// Ursache: mod/raum5 kennt nur ringsum geschlossene Felder. Eine Loggia hat eine offene Seite, also bekam sie beim Neuzeichnen keinen Raum.
// Ohne Raum «Loggia» galt sie als Innenraum, sobald die Terrasse darüber über sie gezogen war: Boden, Name und beide Brüstungen fehlten.
// – Nische = zwei Wandenden in derselben Flucht (oder Wandende und Hausecke) mit 1–12 m Lücke; mit dieser Lücke geschlossen ergibt sich ein Feld,
//   das über dem Geschoss darunter liegt, an eine gedämmte Wand zu einem Innenraum grenzt und in dem keine Möbel oder Treppen stehen.
// – Ist sie zur Hälfte gedeckt (Geschoss oder gezogene Terrasse darüber), wird sie Raum «Loggia»; Boden, Decke und Brüstung kommen von mod/huelle
//   und mod/tuer5. Ist sie nicht gedeckt, nur ein Hinweis mit Knopf «Als Loggia»: gezeichnet wird nichts, was nicht so ist.
// – Eine gelöschte Loggia kommt nicht von selbst wieder (M.huelle.done). Wird die Lücke zugemauert, ist es wieder ein gewöhnlicher Raum.
// – Ein benannter Raum, dessen Wände aufgehen, bleibt (mod/raum5) und wird hier gemeldet.
const C=window.CAD,H=C.HOOKS;H.vorCommit=H.vorCommit||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const f2=v=>(+v).toFixed(2),R5=()=>C.raum5,flaeche=P=>Math.abs(C.polyArea(P));
const LMIN=1,LMAX=12,AMIN=2,AMAX=40;
const waende=lv=>C.M.walls.filter(w=>w.lv===lv&&!w.bg&&!w.ab&&!w.arc);
const info=w=>C.infC.get(w.id)||C.info(w);
const inWand=(q,ws,ohne)=>ws.some(w=>{if(ohne.includes(w))return false;const I=info(w),v=sub(q,I.a),s=dot(v,I.u);return s>-.01&&s<I.L+.01&&Math.abs(dot(v,I.n))<I.T/2});
// Lücken zwischen Wandenden in derselben Flucht: [{e,q,u,L,T}]
function luecken(lv){const ws=waende(lv),out=[];
 for(const w of ws){const I=info(w);if(!I||!I.L)continue;for(const [e,o] of [[w.b,w.a],[w.a,w.b]]){const u=mul(sub(e,o),1/(len(sub(e,o))||1));let best=null;
  for(const x of ws){if(x===w)continue;for(const q of [x.a,x.b]){const v=sub(q,e),s=dot(v,u);if(s<LMIN||s>LMAX||Math.abs(cr(u,v))>.15||best&&best.L<=s)continue;best={e,q,u,L:s,T:I.T,w,x}}}
  if(!best)continue;let frei=true;for(let k=1;k<10&&frei;k++)if(inWand(add(e,mul(sub(best.q,e),k/10)),ws,[w]))frei=false;
  if(frei&&!out.some(g=>len(sub(g.e,best.q))+len(sub(g.q,best.e))<.02))out.push(best)}}
 return out}
const daemm=w=>((C.WT[w.type]||{}).layers||[]).some(l=>l[0]==='daemm');
// gedämmte Wand zwischen der Nische und einem Innenraum
function anHaus(poly,F,ws){return ws.some(w=>{if(!daemm(w))return false;const I=info(w);for(const t of [.25,.5,.75])for(const s of [1,-1]){const a=C.pt(I,I.L*t,s*(I.T/2+.08)),b=C.pt(I,I.L*t,-s*(I.T/2+.08));if(C.inPoly(a,poly)&&F.some(f=>C.inPoly(b,f.poly)))return true}return false})}
const quad=R=>[[[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]],[R[0],R[1]]]];
// Anteil der Fläche, über dem etwas steht: Räume und Wände des Geschosses darüber und die gezogene Terrassenfläche
function gedeckt(poly,li){const hi=C.M.levels[li+1];if(!hi)return 0;const P=R5().PC,g=R5().geo(poly),fx=R5().felder(hi.id),el=(C.M.terrasse||[]).find(e=>e.lv===hi.id);
 const G=[...((fx&&fx.F)||[]).map(f=>f.geo),...((fx&&fx.U0)||[]).map(x=>x),...((el&&Array.isArray(el.ext)&&el.ext)||[]).map(quad)];if(!G.length)return 0;
 let U;try{U=P.union(...G)}catch(e){return 0}return U.reduce((s,x)=>s+R5().inter(g,[x]),0)/flaeche(poly)}
// Offene Nischen eines Geschosses: [{poly, A, L (offene Länge), ged}]
let MEMO=new Map();
function nischen(lv){const M=C.M,li=M.levels.findIndex(l=>l.id===lv);if(!R5()||!R5().PC||li<1||(M.levels[li].z||0)<1)return[];
 const hi=M.levels[li+1],el=hi&&(M.terrasse||[]).find(e=>e.lv===hi.id);
 const sig=JSON.stringify([M.levels.slice(li-1,li+2).map(l=>[l.id,l.z]),M.walls.filter(w=>[li-1,li,li+1].some(i=>M.levels[i]&&M.levels[i].id===w.lv)).map(w=>[w.id,w.lv,w.a,w.b,w.type,w.ab?1:0]),el&&el.ext,(M.symb||[]).filter(e=>e.lv===lv).map(e=>e.p),(M.stairs||[]).length]);
 const c=MEMO.get(lv);if(c&&c.sig===sig)return c.out;const out=[];MEMO.set(lv,{sig,out});
 const fx=R5().felder(lv),un=R5().felder(M.levels[li-1].id);if(!fx||fx.err||!fx.F.length||!un||!un.F.length)return out;
 const ws=waende(lv),G=luecken(lv);if(!G.length)return out;const basis=ws.flatMap(R5().wallRings);
 let UN;try{UN=R5().PC.union(...un.F.map(f=>f.geo),...un.U0)}catch(e){return out}const aU=UN.reduce((s,x)=>s+flaeche(x[0].slice(0,-1)),0);
 for(const g of G){const n=[-g.u[1],g.u[0]],h=g.T/2,z=[add(g.e,mul(n,h)),add(g.q,mul(n,h)),add(g.q,mul(n,-h)),add(g.e,mul(n,-h))];
  const N=R5().rechnen([...basis,z]);if(N.err)continue;
  for(const f of N.F){if(f.A<AMIN||f.A>Math.min(AMAX,aU*.4))continue;
   if(fx.F.some(o=>R5().inter(f.geo,o.geo)>.05*f.A))continue;// Teil eines schon geschlossenen Raums
   if(UN.reduce((s,x)=>s+R5().inter(f.geo,[x]),0)<.5*f.A)continue;// nichts darunter
   if(out.some(o=>R5().inter(f.geo,R5().geo(o.poly))>.1*Math.min(f.A,o.A)))continue;
   if(!anHaus(f.poly,fx.F,ws))continue;
   if((M.stairs||[]).some(s=>s.lv===lv&&s.a&&C.inPoly(s.a,f.poly))||(M.symb||[]).some(e=>e.lv===lv&&e.p&&C.inPoly(e.p,f.poly)&&C.raumname&&C.raumname.art(e)))continue;// eingerichtet: Innenraum, dem eine Wand fehlt
   out.push({poly:f.poly,A:f.A,L:g.L,ged:gedeckt(f.poly,li)})}}
 return out}
const mitte=P=>mul(P.reduce(add,[0,0]),1/P.length);
const deckt=(r,n)=>R5().inter(R5().geo(r.poly),R5().geo(n.poly))>.3*n.A;
const raeume=lv=>C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2);
const weg=()=>((C.M.huelle&&C.M.huelle.done)||[]).filter(k=>typeof k==='string'&&k.startsWith('LG|')).map(k=>{const p=k.split('|');return{lv:p[1],p:[+p[2],+p[3]]}});
function setze(lv,n){const nr={id:C.nid('R'),lv,name:'Loggia',nutz:'Wohnen',nameFix:1,poly:n.poly.map(q=>[...q]),lgA:1};C.M.rooms.push(nr);
 return nr}
// Brüstung vor der neuen Loggia: ohne eigene Wahl massiv wie die Fassade (SIA 358), links umstellbar.
function bruestung(lv){const L=C.M.terrasse||(C.M.terrasse=[]),el=L.find(e=>e.lv===lv);if(el){if(!el.fix&&el.rand!=='bruestung'){el.rand='bruestung';el.fix=1}return}
 L.push({id:C.nid('GT'),lv,belag:'platten',rand:'bruestung',auf:.3,abs:.03,tief:1,gef:1.5,fix:1}/* wie mod/huelle TD */)}
let IDS=null,KEY=null,NEUBR=[];
const merke=()=>{const M=C.M;KEY=M.ulKey||'ohne';IDS=new Map(M.rooms.filter(r=>r.poly&&r.poly.length>2&&R5().aussen(r)).map(r=>[r.id,{lv:r.lv,p:C.labelPt(r.poly)}]));};
function lauf(){const M=C.M;if(!M||!M.rooms||!M.levels||!R5()||!R5().aktiv)return[];const neu=[],k=M.ulKey||'ohne';
 // von Hand gelöschte Loggia merken
 if(KEY===k&&IDS)for(const [id,o] of IDS)if(!M.rooms.some(r=>r.id===id)&&nischen(o.lv).some(n=>C.inPoly(o.p,n.poly))){M.huelle=M.huelle||{done:[]};M.huelle.done=[...(M.huelle.done||[]),'LG|'+o.lv+'|'+o.p.map(v=>v.toFixed(2)).join('|')]}
 for(const l of M.levels){const N=nischen(l.id),fx=R5().felder(l.id);
  for(const r of raeume(l.id)){if(!r.lgA)continue;const n=N.find(n=>deckt(r,n));
   if(n){if(!r.ausk&&r.lgP===JSON.stringify(r.poly))r.poly=n.poly.map(q=>[...q])}// folgt den Wänden, solange der Rand nicht von Hand gezogen ist
   else if(fx&&fx.F.some(f=>R5().inter(R5().geo(r.poly),f.geo)>.6*f.A)&&R5().aussen(r)){r.name='Raum ?';delete r.nameFix;delete r.lgA;delete r.lgP;R5().anpassen(l.id)}// zugemauert
   if(r.lgA)r.lgP=JSON.stringify(r.poly)}
  for(const n of N){if(n.ged<.5||raeume(l.id).some(r=>deckt(r,n))||weg().some(w=>w.lv===l.id&&C.inPoly(w.p,n.poly)))continue;const r=setze(l.id,n);r.lgP=JSON.stringify(r.poly);neu.push({r,l});NEUBR.push(l.id)}}
 merke();
 return neu}
const sage=neu=>{if(neu.length)setTimeout(()=>C.say(neu.map(({r,l})=>`${l.name}: offene Nische als «Loggia» erkannt, ${f2(flaeche(r.poly))} m²`).join(' · ')+'. Name antippen zum Ändern.'),0)};
H.vorCommit.push(()=>{try{const n=lauf();for(const lv of NEUBR.splice(0))bruestung(lv);sage(n)}catch(e){console.warn('loggia',e)}});
// bestehende Zeichnung öffnen: fehlende Loggia einsetzen (ein Schritt, Ctrl+Z holt zurück)
let LM=null;
async function laden(){if(!R5())return;await R5().bereit();const k=C.M&&(C.M.ulKey||'ohne');if(!C.M||k===LM)return;LM=k;
 try{merke();const f=C.M.levels.some(l=>nischen(l.id).some(n=>n.ged>=.5&&!raeume(l.id).some(r=>deckt(r,n))&&!weg().some(w=>w.lv===l.id&&C.inPoly(w.p,n.poly))));if(f)C.commit();else if(C.M.levels.some(l=>nischen(l.id).length)&&C.checks)C.checks()/* Prüfung lief vor den Raumfeldern */}catch(e){console.warn('loggia',e)}}
H.start.push(()=>{setTimeout(laden,0)});H.refresh.push(()=>{if(C.M&&(C.M.ulKey||'ohne')!==LM)setTimeout(laden,0)});

/* ---------- Mengen: massive Brüstung von Loggia und Terrasse in Laufmetern (fehlte) ---------- */
const schlank=R=>{const P=R.slice(0,-1),A=flaeche(P);let u=0;P.forEach((q,i)=>u+=len(sub(P[(i+1)%P.length],q)));const h=u/4,d=Math.max(0,h*h-A);return{A,L:h+Math.sqrt(d)}};// lange Seite eines schmalen Streifens
function brLaenge(t){const g=t.s.rand==='bruestung'&&C.tuer5&&C.tuer5.bruGeo(t);if(!g)return null;const by={};for(const x of g.pieces){if(x.m==='blech'||/putz|daemm/.test(x.m))continue;const q=schlank(x.P[0]);if(q.A/q.L<.08)continue;/* Splitter neben der Fassade darüber */const b=by[x.m]=by[x.m]||{A:0,d:0};b.A+=q.A;if(q.L>.5)b.d=Math.max(b.d,q.A/q.L)}
 const e=Object.entries(by).sort((a,b)=>b[1].A-a[1].A)[0];return e&&e[1].d>0?{m:e[0],L:e[1].A/e[1].d/* Reste unter der Fassade zählen nur mit ihrer Fläche */,d:e[1].d}:null}
H.mengenRows=H.mengenRows||[];H.mengenRows.push(put=>{const A=C.huelle&&C.huelle.ana();if(A)for(const t of A.terr){const b=brLaenge(t);if(!b)continue;
 put(b.m==='beton'?'211.5':'211.6',`Brüstung massiv ${b.m==='beton'?'Beton':'Mauerwerk'} ca. ${Math.round(b.d*100)} cm, Höhe ${f2(+t.s.hp||1)} m ab Belag (SIA 358)`,t.hi.name||t.hi.id,Math.round(b.L*100)/100,'m',[],t.hi.id)}});

/* ---------- Prüfung ---------- */
// offene Länge der Raumkante (Stücke ohne Wand)
function offen(r){const P=r.poly,ws=waende(r.lv);let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=len(sub(b,a)),N=Math.max(1,Math.ceil(L/.1));
  for(let k=0;k<N;k++){const q=add(a,mul(sub(b,a),(k+.5)/N));if(!ws.some(w=>{const I=info(w),v=sub(q,I.a),t=Math.max(0,Math.min(I.L,dot(v,I.u)));return len(sub(q,C.pt(I,t,0)))<I.T/2+.06}))s+=L/N}}return s}
H.checks.push(()=>{const o=[];try{if(!R5()||!R5().PC)return o;for(const l of C.M.levels){const fx=R5().felder(l.id);if(!fx||fx.err)continue;const N=nischen(l.id);
  for(const n of N){if(!C.M.levels[C.M.levels.indexOf(l)+1]||raeume(l.id).some(r=>deckt(r,n)))continue;o.push(['w',`${l.name}: offene Nische ${f2(n.A)} m² (${f2(n.L)} m offen) ohne Raum. Ist sie gedeckt, mit «Als Loggia» Name, Fläche, Decke und Brüstung setzen.`,'LG|'+l.id+'|'+mitte(n.poly).map(v=>v.toFixed(2)).join('|')])}
  if(waende(l.id).length>2)for(const r of raeume(l.id)){if(!R5().named(r)||R5().aussen(r))continue;const g=R5().geo(r.poly);if(fx.F.some(f=>R5().inter(g,f.geo)>.05))continue;const L=offen(r),U=r.poly.reduce((s,q,i)=>s+len(sub(r.poly[(i+1)%r.poly.length],q)),0);
   if(L>.05&&L<U*.9)o.push(['w',`${l.name}: «${r.name}» ist nicht mehr geschlossen, ${f2(L)} m der Raumkante ohne Wand. Name und Angaben bleiben, die Fläche gilt erst wieder mit geschlossenen Wänden.`,r.id])}}}catch(e){console.warn('loggia Prüfung',e)}return o});
if(C.hgFix)C.hgFix.push([/offene Nische .* ohne Raum\. Ist sie gedeckt/,'Als Loggia',c=>{const [,lv,x,y]=String(c[2]).split('|');const n=nischen(lv).find(n=>C.inPoly([+x,+y],n.poly)||len(sub(mitte(n.poly),[+x,+y]))<.1);if(!n)return null;
 const h=C.M.huelle;if(h&&h.done)h.done=h.done.filter(k=>!(String(k).startsWith('LG|'+lv+'|')&&C.inPoly(k.split('|').slice(2).map(Number),n.poly)));const r=setze(lv,n);r.lgP=JSON.stringify(r.poly);NEUBR.push(lv);return`Loggia ${f2(n.A)} m² mit Decke und Brüstung (SIA 358).`}]);
C.loggia={nischen,luecken,offen,lauf};
