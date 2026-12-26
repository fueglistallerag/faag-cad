// mod:treppe – Treppenprüfung Antritt/Austritt (Christian 17.12.2026: «… die Meldung, dass man gar nicht die Treppe
// hinaufkommt, weil vor dem ersten Antritt eine Fläche sein muss»).
// Vor der ersten Stufe (Antritt) und nach der letzten Stufe im oberen Geschoss (Austritt) muss eine freie Bewegungsfläche
// liegen: Tiefe mind. = Laufbreite, mind. 1.00 m. Hindernisse: Wand, Stütze, Schacht/Aussparung, Kamin, Möbel/Einbau,
// Bibliotheksobjekt, andere Treppe, Treppenloch, Raumgrenze nach aussen.
// Türen (Christian 26.12.2026 «Türe ist nicht unbedingt ein Problem beim Podest. ist ja nur kurz, dass das Feld belegt ist»):
// Der Türschwenk über Antritt/Austritt zählt nicht als Hindernis. Gemeldet wird nur, was bleibt oder gefährlich ist: die offene Türe
// lässt weniger als 80 cm Durchgang, oder der Flügel schwenkt über eine Stufe. VKF BSR 16-15 verlangt für Podeste nur die Breite
// (Ziff. 2.4.5 Abs. 3) und die Freihaltung (Ziff. 2.2), zum Türschwenk steht dort nichts.
// Fehler (rot) unter 0.30 m («nicht begehbar»), Warnung (orange) unter dem Mindestmass. Marke im Plan, «Beheben»
// (mod/hintergrund.js, C.hgFix): Treppe umdrehen und/oder entlang der Laufrichtung verschieben. Rechtsklick: «Treppe umdrehen».
// Durchgangshöhe 2.10 m über der Lauflinie prüft schon mod/treppedach.js.
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const MIN=1.0,HART=0.30;
// Quellen: was nicht sicher belegt ist, steht als Bürostandard (Annahme)
const QUELLE='Bürostandard (Annahme): Tiefe = Laufbreite, mind. 1.00 m; vgl. SIA 500 (Bewegungsflächen), VKF BSR 16-15 (Laufbreite, Podeste), SIA 358, bfu 2.007 Treppen';

/* ---------- Hindernisse ---------- */
const inPoly=(p,poly)=>C.inPoly?C.inPoly(p,poly):false;
function rectAt(c,w,d,rotDeg){const a=(rotDeg||0)*Math.PI/180,u=[Math.cos(a),Math.sin(a)],n=[-u[1],u[0]];return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>add(c,add(mul(u,x*w/2),mul(n,y*d/2))))}
function outlineOf(st){try{return C.STX.shape(st).outline}catch(e){return C.stairGeo?C.stairGeo(st).poly:[]}}
// Liste der Hindernisse eines Geschosses (ohne die eigene Treppe)
function obstacles(lvId,own){const M=C.M,li=M.levels.findIndex(l=>l.id===lvId),below=li>0?M.levels[li-1].id:null,L=[];
 for(const w of M.walls){if(w.lv!==lvId)continue;const I=C.infC.get(w.id)||C.info(w),aw=C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm');
  const d0=Math.min(...I.d),d1=Math.max(...I.d);L.push({t:aw?'die Aussenwand':'eine Wand',hit:p=>{const r=sub(p,I.a),t=dot(r,I.u),d=dot(r,I.n);return t>-.02&&t<I.L+.02&&d>d0-.005&&d<d1+.005}})}
 for(const s of M.stuetzen||[]){if(s.lv!==lvId)continue;if(s.form==='rund')L.push({t:'eine Stütze',hit:p=>len(sub(p,s.p))<(+s.b||.3)/2});else{const q=rectAt(s.p,+s.b||.25,+s.t||+s.b||.25,s.rot);L.push({t:'eine Stütze',hit:p=>inPoly(p,q)})}}
 for(const a of M.aussp||[]){if(a.lv!==lvId&&a.lv!==below)continue;L.push({t:'ein Schacht',hit:p=>inPoly(p,a.poly)})}
 for(const k of M.kamine||[]){const q=rectAt([k.x,k.y],+k.b||.36,+k.t||.36,0);L.push({t:'der Kamin',hit:p=>inPoly(p,q)})}
 for(const st of M.stairs){if(st.id===own)continue;if(st.lv===lvId){const q=outlineOf(st);L.push({t:'eine andere Treppe',hit:p=>inPoly(p,q)})}
  if(st.lv===below){let hs=[];try{hs=C.stHoles?C.stHoles(st):C.STX.holes(st)}catch(e){}for(const b of hs)L.push({t:'das Treppenloch',hit:p=>C.STX.inHole?C.STX.inHole(b,p):p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3]})/* mod:treppe3 */}}
 const SY=C.SYMB;if(SY)for(const e of M.symb||[]){if(e.lv!==lvId)continue;const S=SY.SYM[e.s];if(!S||S.el||(own&&e.ut&&e.ut.t===own)/* mod:reihe Schränke unter dieser Treppe */)continue;const [w,d]=SY.symSize(e),X=SY.symXf(e),q=[X([0,0]),X([w,0]),X([w,d]),X([0,d])];L.push({t:'ein Einbau ('+S.n+')',hit:p=>inPoly(p,q)})}
 for(const e of M.bib||[]){if(e.lv!==lvId||(+e.uk||0)>1)continue;const q=rectAt(e.p,+e.w||1,+e.d||.3,e.rot);L.push({t:'ein Möbel/Einbau'+(e.bib&&e.bib.name?' ('+e.bib.name+')':''),hit:p=>inPoly(p,q)})}
 return L}
function makeHit(lvId,own,ref){const L=obstacles(lvId,own),rooms=C.M.rooms.filter(r=>r.lv===lvId),useR=ref&&rooms.some(r=>inPoly(ref,r.poly));
 return p=>{for(const o of L)if(o.hit(p))return o.t;if(useR&&!rooms.some(r=>inPoly(p,r.poly)))return'die Gebäudegrenze (aussen)';return null}}

/* ---------- Antritt / Austritt ---------- */
function ends(st){const G=C.STX.shape(st),A=G.at(0),E=G.at(G.tot);return{G,A,E}}
// freie Tiefe ab der Kante l–r in Richtung d
function freeDepth(hit,l,r,d,need){const xs=[.06,.28,.5,.72,.94].map(t=>lerp(l,r,t)),step=.025;let last=0;
 for(let s=.02;s<=need+1e-6;s+=step){for(const x of xs){const t=hit(add(x,mul(d,s)));if(t)return{free:Math.max(0,last),what:t}}last=s}
 return{free:need,what:null}}
function stairEnds(st){const M=C.M,li=M.levels.findIndex(l=>l.id===st.lv);if(li<0)return null;const need=Math.max(MIN,+st.w||1),{A,E}=ends(st);
 const hA=makeHit(st.lv,st.id,add(A.c,mul(A.d,.1)));const an=freeDepth(hA,A.l,A.r,mul(A.d,-1),need);
 let au=null;const up=M.levels[li+1];if(up){const hE=makeHit(up.id,st.id,sub(E.c,mul(E.d,.1)));au={...freeDepth(hE,E.l,E.r,E.d,need),lv:up}}
 return{need,an,au,A,E}}
C.trEnds=stairEnds;
function msgs(st){const R=stairEnds(st);if(!R)return[];const out=[],n=C.fm(R.need),id=st.id;
 const one=(x,wo,ort)=>{if(!x||x.free>=R.need-1e-3)return;
  if(x.free<HART)out.push(['f',`Treppe ${id}: nicht begehbar – ${wo} steht ${x.what}${x.free>0.005?' (nur '+C.cm(x.free)+' cm frei)':''}. ${ort} braucht es eine freie Fläche von ${n} m Tiefe (Treppenbreite, mind. 1.00 m).`,id,QUELLE]);
  else out.push(['w',`Treppe ${id}: ${wo} nur ${C.fm(x.free)} m frei bis ${x.what}, nötig ${n} m (Treppenbreite, mind. 1.00 m).`,id,QUELLE])};
 one(R.an,'vor dem Antritt','Vor dem Antritt');if(R.au)one(R.au,'nach dem Austritt im '+(R.au.lv.name||R.au.lv.id),'Nach dem Austritt');return out}
/* ---------- Türen bei der Treppe ---------- */
const DURCH=.8,BLATT=.04,QT='Bürovorgabe: überall mind. 80 cm Durchgang; VKF BSR 16-15 Ziff. 2.2 (Fluchtweg frei halten), Ziff. 2.4.5';
// Drehtüren eines Geschosses: Drehpunkt h, Richtung zu cd, offen ld, Blattlänge R, Öffnungswinkel a (mod/tuer5: 5 cm vor der Wand)
function tueren(lvId){const T=C.tuer5;if(!T)return[];const L=[];
 for(const o of C.M.open){if(!T.isDreh(o))continue;const G=T.geo(o);if(!G||G.w.lv!==lvId||G.w.ab)continue;
  const a=T.effAng(o)*Math.PI/180,b=add(mul(G.cd,Math.cos(a)),mul(G.ld,Math.sin(a))),q=add(mul(G.cd,Math.sin(a)),mul(G.ld,-Math.cos(a)));
  L.push({o,G,name:o.nr||o.id,
   blatt:p=>{const v=sub(p,G.h0),x=dot(v,b),y=dot(v,q);return x>0&&x<G.R&&y>-.005&&y<BLATT},
   schwenk:p=>{const v=sub(p,G.h0),x=dot(v,G.cd),y=dot(v,G.ld);return y>.02&&x>.02&&len(v)<G.R-.02&&Math.atan2(y,x)<a}})}
 return L}
// freie Breite quer zum Lauf: grösstes zusammenhängendes Stück zwischen l und r
function breiteFrei(hit,l,r){const W=len(sub(r,l)),n=Math.max(4,Math.round(W/.02));let m=0,k=0;for(let i=0;i<n;i++){if(hit(lerp(l,r,(i+.5)/n)))k=0;else m=Math.max(m,++k)}return m*W/n}
function tuerMsgs(st){const M=C.M,li=M.levels.findIndex(l=>l.id===st.lv);if(li<0||!C.STX)return[];const need=Math.max(MIN,+st.w||1),{G,A,E}=ends(st),out=[],up=M.levels[li+1];
 for(const [lv,K,d,wo,unten] of [[st.lv,A,mul(A.d,-1),'beim Antritt',true],...(up?[[up.id,E,E.d,'beim Austritt',false]]:[])]){const T=tueren(lv);if(!T.length)continue;
  const fest=makeHit(lv,st.id,add(K.c,mul(d,-.1))),soll=Math.min(DURCH,+st.w||1);
  // Stufen, die in diesem Geschoss sichtbar sind (unten bis zur Schnittlinie, oben ab ihr), ohne Podeste
  const stufen=G.treads.filter(t=>!t.podest&&(unten?t.s0<G.sCut:t.s1>G.sCut));
  const wand=M.walls.filter(w=>w.lv===lv&&!w.ab).map(w=>[w,C.infC.get(w.id)||C.info(w)]);
  const getrennt=(D,p)=>wand.some(([w,I])=>{if(w===D.G.w)return false;const d0=Math.min(...I.d),d1=Math.max(...I.d);for(let k=1;k<24;k++){const v=sub(lerp(D.G.h0,p,k/24),I.a),t=dot(v,I.u),q=dot(v,I.n);if(t>0&&t<I.L&&q>d0&&q<d1)return true}return false});
  for(const D of T){let eng=Infinity;
   for(let s=.02;s<=need;s+=.02){const l=add(K.l,mul(d,s)),r=add(K.r,mul(d,s));let da=false;for(let i=0;i<=20&&!da;i++)da=D.blatt(lerp(l,r,i/20));if(!da)continue;
    const ohne=breiteFrei(fest,l,r),mit=breiteFrei(p=>fest(p)||D.blatt(p),l,r);if(mit<ohne-.01&&ohne>=soll-.03)eng=Math.min(eng,mit)}
   if(eng<soll-.03&&!getrennt(D,K.c))out.push(['w',`Treppe ${st.id}: Die offene Türe ${D.name} lässt ${wo} nur ${C.fm(eng)} m Durchgang, nötig ${C.fm(soll)} m.`,st.id,QT]);
   let ueber=false;for(const t of stufen){const P=t.poly,c=mul(P.reduce(add,[0,0]),1/P.length);
    for(let i=0;i<P.length&&!ueber;i++)for(let k=0;k<6&&!ueber;k++)for(const z of [.04,.35,.7]){const p=lerp(lerp(P[i],P[(i+1)%P.length],k/6),c,z);if(D.schwenk(p)&&!getrennt(D,p)){ueber=true;break}}if(ueber)break}
   if(ueber)out.push(['w',`Treppe ${st.id}: Die Türe ${D.name} schwenkt ${wo} über eine Stufe.`,st.id,QT])}}
 return out}
C.trTueren=tuerMsgs;
H.checks.push(()=>{const out=[];for(const st of C.M.stairs){try{out.push(...msgs(st),...tuerMsgs(st))}catch(e){console.warn('Treppe',e)}}return out});

/* ---------- Beheben: umdrehen / verschieben ---------- */
const isStraight=st=>!(C.STX.on&&C.STX.on(st));
function turn(st){const {E}=ends(st);st.a=[...E.c];st.dir=mul(E.d,-1);if(st.hl)[st.hl.l,st.hl.r]=[st.hl.r,st.hl.l];if(C.gelSeiten)C.gelSeiten(st)}
C.trTurn=turn;
// Lauf selbst frei (keine Wand, im Raum)?
function bodyOk(st){const {G}=ends(st),ref=G.at(Math.min(.1,G.tot)).c,hit=makeHit(st.lv,st.id,null);const rooms=C.M.rooms.filter(r=>r.lv===st.lv);
 for(let s=.03;s<G.tot;s+=.1){const q=G.at(s);for(const t of [.06,.5,.94]){const p=lerp(q.l,q.r,t);if(hit(p))return false;if(rooms.length&&!rooms.some(r=>inPoly(p,r.poly)))return false}}return true}
function score(st){const R=stairEnds(st);if(!R)return null;const a=R.an.free,b=R.au?R.au.free:R.need;return{ok:a>=R.need-1e-3&&b>=R.need-1e-3,hard:a>=HART&&b>=HART,min:Math.min(a,b)}}
function fixStair(st){const s0={a:[...st.a],dir:[...st.dir],hl:st.hl?{...st.hl}:undefined,lb:st.lochB,gl:(C.M.gelaender||[]).filter(e=>e.st===st.id).map(e=>[e,e.seite])},restore=()=>{for(const [e,k] of s0.gl)e.seite=k;st.a=[...s0.a];st.dir=[...s0.dir];if(s0.hl)st.hl={...s0.hl};if(s0.lb)st.lochB=s0.lb};
 const base=score(st);let best=null;
 // eine Lage zählt nur, wenn sie anderswo nichts verstellt: andere Treppen gleich gut begehbar, keine Wand neu quer im Treppenloch
 const neben=()=>C.M.stairs.reduce((n,x)=>{if(x===st)return n;const q=score(x);return n+(q&&!q.ok?1:0)+(q&&!q.hard?1:0)},0)+(C.trQuer?C.trQuer():0)+C.M.stairs.reduce((n,x)=>n+tuerMsgs(x).length,0),n0=neben();
 const cands=[];for(const tr of isStraight(st)?[false,true]:[false])for(let k=0;k<=80;k++)for(const sg of k?[1,-1]:[1])cands.push({tr,sh:sg*k*.05});
 cands.sort((x,y)=>Math.abs(x.sh)+(x.tr?.3:0)-(Math.abs(y.sh)+(y.tr?.3:0)));
 for(const c of cands){restore();if(c.tr)turn(st);st.a=add(st.a,mul(st.dir,c.sh));if(!c.sh&&!c.tr)continue;if(!bodyOk(st))continue;const sc=score(st);if(!sc||!sc.hard||neben()>n0)continue;
  if(sc.ok){best={c,sc};break}if(sc.hard&&(!best||sc.min>best.sc.min+.05))best={c,sc}}
 restore();
 if(!best||(!best.sc.ok&&base&&base.hard)){const {G}=ends(st);return `Kein freier Platz gefunden: Lauf ${C.fm(G.tot)} m + 2 × ${C.fm(Math.max(MIN,st.w))} m freie Fläche passen hier nicht – Treppe an einen anderen Ort, Podesttreppe (links «Form») oder Grundriss anpassen.`}
 const {c,sc}=best;if(c.tr)turn(st);st.a=add(st.a,mul(st.dir,c.sh));
 const t=(c.tr?'Treppe umgedreht':'')+(c.tr&&c.sh?' und ':'')+(c.sh?(c.tr?'':'Treppe ')+'um '+C.cm(Math.abs(c.sh))+' cm verschoben':'');
 return t+(sc.ok?' – Antritt und Austritt frei.':' – besser, aber noch unter dem Mindestmass.')}
C.trFix=fixStair;
if(C.hgFix)C.hgFix.push([/^Treppe \S+: (nicht begehbar|vor dem Antritt|nach dem Austritt)/,'Treppe umdrehen/verschieben',c=>{const st=C.M.stairs.find(s=>s.id===c[2]);return st?fixStair(st):null}]);

// Vorschlag in der Marke
if(C.pruefInfo){const v0=C.pruefInfo.vorschlag;C.pruefInfo.vorschlag=c=>/^Treppe \S+: Die (offene )?Türe /.test(c[1])?'Türe auf die andere Seite anschlagen oder in den Raum öffnen lassen, sonst Türe oder Treppe verschieben.':/^Treppe \S+: (nicht begehbar|vor dem Antritt|nach dem Austritt)/.test(c[1])?'Treppe umdrehen (Rechtsklick › «Treppe umdrehen») oder verschieben, bis vor dem Antritt und nach dem Austritt die Fläche frei ist.':v0(c)}

/* ---------- Rechtsklick ---------- */
H.ctx=H.ctx||[];
H.ctx.push((el,id)=>{if(!el||!id||C.kindOf(id)!=='stair')return[];const L=[];
 if(isStraight(el))L.push({t:'Treppe umdrehen',f:()=>{turn(el);C.commit();C.say('Treppe umgedreht: Antritt jetzt am anderen Ende.')}});
 if(msgs(el).length)L.push({t:'Antritt/Austritt frei machen',f:()=>{const r=fixStair(el);C.commit();C.say(r)}});return L});
H.commands.push(s=>{if(/^treppe\w* umdreh\w*$/.test(s)){const st=C.M.stairs.find(x=>x.id===C.sel)||C.M.stairs.find(x=>x.lv===C.M.cur);if(!st)return'Keine Treppe.';if(!isStraight(st))return'Nur gerade Treppen lassen sich umdrehen (sonst «Spiegeln»).';turn(st);C.commit();return 'Treppe '+st.id+' umgedreht.'}});

/* ---------- Plan: fehlende Fläche der gewählten Treppe ---------- */
H.planDraw.push(lv=>{if(C.viewMode!=='plan'||C.blatt)return'';const st=C.M.stairs.find(x=>x.id===C.sel);if(!st)return'';let R;try{R=stairEnds(st)}catch(e){return''}if(!R)return'';let o='';
 const box=(l,r,d,x,on)=>{if(!x||x.free>=R.need-1e-3)return;const q=[l,r,add(r,mul(d,R.need)),add(l,mul(d,R.need))].map(p=>C.W2S(p).map(v=>v.toFixed(1)).join(',')).join(' '),col=x.free<HART?'#d0021b':'#f08c00';
  o+=`<polygon class="hint" points="${q}" fill="${col}" fill-opacity=".12" stroke="${col}" stroke-width="1.2" stroke-dasharray="5 3" pointer-events="none"/>`;
  const m1=C.W2S(add(lerp(l,r,.82),mul(d,R.need/2))),m2=C.W2S(add(lerp(l,r,.18),mul(d,R.need/2))),m=m1[1]>m2[1]?m1:m2;/* unten, weg von der Marke */o+=`<text class="hint" x="${m[0].toFixed(1)}" y="${m[1].toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="10" font-family="Arial,sans-serif" fill="${col}" pointer-events="none">${on}</text>`};
 if(st.lv===lv)box(R.A.l,R.A.r,mul(R.A.d,-1),R.an,'Antritt');if(R.au&&R.au.lv.id===lv)box(R.E.l,R.E.r,R.E.d,R.au,'Austritt');return o});
