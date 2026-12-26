// mod:rechtwinklig – fast rechtwinklige Wand melden und ausrichten (Christian 26.12.2026, Sollbild 911: rechte Wand stand 0.3° schief)
// Eine Wand, die weniger als 1° (Innenwand 3°, Christian 26.12.2026: Bad 88.9° «ist es eigentlich auch 90°») neben dem rechten Winkel zur Anschlusswand steht, ist nie so gewollt: auf der Baustelle fällt es erst beim
// Abstecken auf. Meldung an der Wand mit «Beheben»: sie dreht um die Ecke, an der sie rechtwinklig sein soll, die schräge Wand am anderen
// Ende passt sich an. Die Aussenmasse der ausgerichteten Wand und ihrer Nachbarn bleiben (mod/aussenmass.js laengeSetzen).
// Welche der beiden Wände schief steht: die, zu der im Haus weniger Wandlänge parallel oder rechtwinklig verläuft.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const DEG=Math.PI/180,MAX=Math.sin(1*DEG),MAXI=Math.sin(3*DEG),andere=k=>k==='a'?'b':'a';
// gleiche Grenze wie die Winkelbeschriftung im Plan (mod/innenmass.js): was dort angeschrieben steht, wird hier gemeldet
const MIN=()=>Math.sin((C.winkelTol||.005)*DEG);
const info=w=>C.infC.get(w.id)||C.info(w),wn=w=>w.nr||w.id;
const gr=g=>g.toFixed(g<.01?3:g<.1?2:1);
const gerade=w=>!w.arc&&!w.bg&&!w.vw&&info(w).L>.3;
// Wandlänge im Haus, die zur Richtung u parallel oder rechtwinklig steht (ohne w selbst)
function halt(w,u){const m=MIN();let s=0;for(const x of C.M.walls){if(x===w||!gerade(x))continue;const I=info(x);if(Math.min(Math.abs(cr(I.u,u)),Math.abs(dot(I.u,u)))<m)s+=I.L}return s}
// 2 = Aussenwand (richtet sich nie nach einer Innenwand), 1 = Innenwand genau rechtwinklig an einer Aussenwand, 0 = übrige
function rang(w){const A=C.aussenmass;if(A.isAW(w))return 2;for(const k of ['a','b']){const z=A.wallAtEnd(w,k);if(z&&A.isAW(z.o)&&Math.abs(dot(info(w).u,z.O.u))<MIN())return 1}return 0}
// steht w schon genau rechtwinklig an einer Wand vom Rang r oder höher (Ende von w an ihr oder ihr Ende an w)?
function fest(w,r){const m=MIN(),A=C.aussenmass,u=info(w).u;for(const x of C.M.walls){if(x===w||x.lv!==w.lv||!gerade(x)||Math.abs(dot(info(x).u,u))>=m||rang(x)<r)continue;
  for(const [p,q] of [[w,x],[x,w]])for(const k of ['a','b']){const z=A.wallAtEnd(p,k);if(z&&z.o===q)return true}}return false}
function liste(lv){const A=C.aussenmass,out=new Map();if(!A||!A.wallAtEnd)return[];
 for(const w of C.M.walls){if(w.lv!==lv||!gerade(w))continue;const I=info(w);
  for(const k of ['a','b']){const at=A.wallAtEnd(w,k);if(!at||!gerade(at.o))continue;const c=Math.abs(dot(I.u,at.O.u));if(c<MIN()||c>(A.isAW(w)&&A.isAW(at.o)?MAX:MAXI))continue;
   // schief steht die schlechter eingebundene Wand; beim T-Stoss dreht die durchlaufende um ihren Anfang
   let S=w,sk=k,N=at.o;const e=A.eckeAn(w,k),ra=rang(w),rn=rang(at.o),hw=halt(w,I.u),hn=halt(at.o,at.O.u);
   let N1=ra===rn?hn<hw-1e-6||(e&&Math.abs(hn-hw)<1e-6&&at.O.L<I.L):ra>rn;// N1: die Anschlusswand steht schief
   // wer schon genau rechtwinklig an einer mindestens so wichtigen Wand steht, bleibt; gilt das für beide, ist hier nichts zu richten (sonst Kreis)
   const fw=fest(w,rn),fn=fest(at.o,ra);if(N1?fn:fw){if((N1?fw:fn)||ra!==rn)continue;N1=!N1}
   if(N1){S=at.o;sk=e?e.j:'a';N=w}
   const g=Math.asin(c)/DEG;const r=rang(N),z=out.get(S.id);/* Bezug: die wichtigere Wand (Aussenwand vor Innenwand), bei gleichen die grössere Abweichung */if(!z||z.r<r||z.r===r&&z.g<g)out.set(S.id,{w:S,k:sk,N,g,r})}}
 return[...out.values()]}
// Vorwände an w drehen mit w, samt den Apparaten daran (Bad 88.9°)
function vorwaende(w){const V=C.M.walls.filter(v=>v.vw&&v.vw.h===w.id),S=(C.M.symb||[]).filter(s=>s.vw&&V.some(v=>v.id===s.vw)&&Array.isArray(s.p)&&typeof s.p[0]==='number');return{V:V.map(v=>[v,[...v.a],[...v.b]]),S:S.map(s=>[s,[...s.p]])}}
function mitVorwand(L,P,v0,v1){const d=Math.atan2(cr(v0,v1),dot(v0,v1)),c=Math.cos(d),k=Math.sin(d),dr=p=>{const r=sub(p,P);return add(P,[r[0]*c-r[1]*k,r[0]*k+r[1]*c])};for(const [v,a,b] of L.V){v.a=dr(a);v.b=dr(b)}mitGeraete(L.S,P,v0,v1)}
// Apparate und Möbel, die an w ausgerichtet sind (nicht an der Vorwand oder der Bezugswand), drehen mit
function geraete(w,N){const I=info(w),B=info(N),t=.001,o=[];for(const s of [...(C.M.symb||[]),...(C.M.bib||[])]){if(s.lv!==w.lv||s.vw||!Array.isArray(s.p)||typeof s.p[0]!=='number')continue;const g=(s.rot||0)*DEG,u=[Math.cos(g),Math.sin(g)],pl=v=>Math.min(Math.abs(cr(v,u)),Math.abs(dot(v,u)))<t;
  if(!pl(I.u)||pl(B.u))continue;const r=sub(s.p,w.a),q=dot(r,I.u);if(Math.abs(cr(I.u,r))<I.T/2+.6&&q>-.1&&q<I.L+.1)o.push([s,[...s.p]])}return o}
function mitGeraete(L,P,v0,v1){const d=Math.atan2(cr(v0,v1),dot(v0,v1)),c=Math.cos(d),k=Math.sin(d);for(const [s,p] of L){const r=sub(p,P);s.p=add(P,[r[0]*c-r[1]*k,r[0]*k+r[1]*c]);s.rot=(s.rot||0)+d/DEG}}
// ausrichten: um das Ende k drehen, bis die Wand rechtwinklig zu N steht
function ausrichten(id){C.joints();const w=C.M.walls.find(x=>x.id===id);if(!w)return null;const f=liste(w.lv).find(x=>x.w===w);if(!f)return null;const A=C.aussenmass,j=andere(f.k);
 const n=info(f.N).u,P=w[f.k],F=w[j],r=sub(F,P);let q=[-n[1],n[0]];if(dot(q,r)<0)q=mul(q,-1);
 const e=A.eckeAn(w,j),t=e?null:A.wallAtEnd(w,j);let Q=add(P,mul(q,dist(P,F)));
 const nb0=e&&!A.isAW(e.o)&&!e.o.arc?{O:info(e.o),o:e.o}:t;// Innenwand am anderen Ende behält ihre Richtung, sie wird nur länger oder kürzer
 if(nb0){const t=nb0,O=t.O,den=cr(q,O.u);if(Math.abs(den)>1e-6)Q=add(P,mul(q,cr(sub(O.a,P),O.u)/den))}
 const nb=[w,...['a','b'].map(k=>A.eckeAn(w,k)).filter(Boolean).map(x=>x.o),...(e?['a','b'].map(k=>A.eckeAn(e.o,k)).filter(Boolean).map(x=>x.o):[])];
 const soll=[...new Set(nb)].filter(x=>A.isAW(x)).map(x=>({x,v:A.wlVal(x,'aussen')}));
 const dst=A.drehStand(w.lv);// Innenwände an der schrägen Wand drehen mit
 const ger=geraete(w,f.N),vor=vorwaende(w);
 A.eckeNach(w.lv,[[...F],Q]);C.joints();mitGeraete(ger,P,r,sub(Q,P));mitVorwand(vor,P,r,sub(Q,P));
 // Aussenmasse zurückholen: schräge Wand am anderen Ende gibt nach; ohne schräge Wand nur die ausgerichtete Wand und ihre Bezugswand
 const X=e&&!A.recht(info(w).u,info(e.o).u)?e.o:null,ende=x=>{for(const k of ['a','b']){const z=A.eckeAn(x,k);if(z&&(z.o===w||(X&&z.o===X&&x!==w)))return k}return null};
 const reihe=soll.filter(z=>z.x!==X&&(X||z.x===w||z.x===f.N)).sort((p,r)=>(p.x===w)-(r.x===w));
 for(let i=0;i<3;i++)for(const z of reihe){const k=z.x===w?(e?j:null):ende(z.x);if(k&&Math.abs(A.wlVal(z.x,'aussen')-z.v)>1e-7)A.laengeSetzen(z.x,k,'aussen',z.v)}
 A.mitdrehen(dst);C.joints();C.refitRooms=true;const fm=C.fmPlan||C.fm;
 const anders=soll.filter(z=>z.x!==X&&fm(A.wlVal(z.x,'aussen'))!==fm(z.v));
 return `Wand ${wn(w)} steht rechtwinklig zu Wand ${wn(f.N)} (vorher ${gr(f.g)}° daneben).${anders.length?' Aussenmass angepasst: '+anders.map(z=>'Wand '+wn(z.x)+' '+fm(z.v)+' → '+fm(A.wlVal(z.x,'aussen'))).join(', ')+'.':' Die Aussenmasse sind gleich geblieben.'}`}
/* Ein Klick für den ganzen Raum (Christian 26.12.2026, kleines WC: «müsste 90° sein»): nach der angeklickten Innenwand auch die fast
   rechtwinkligen Innenwände, die mit ihr zusammenhängen. Zuerst die an einer Aussenwand, dann die daran anschliessenden. */
const verbunden=(x,y)=>{const A=C.aussenmass;return[[x,y],[y,x]].some(([p,q])=>['a','b'].some(k=>{const z=A.wallAtEnd(p,k);return z&&z.o===q}))};
function alle(id){C.joints();const w=C.M.walls.find(x=>x.id===id);if(!w)return null;const innen=!C.aussenmass.isAW(w);let G=[w];
 if(innen){const K=liste(w.lv).map(f=>f.w).filter(x=>!C.aussenmass.isAW(x)),alleI=C.M.walls.filter(x=>x.lv===w.lv&&gerade(x)&&!C.aussenmass.isAW(x));const Z=[w];for(let i=0;i<Z.length;i++)for(const x of alleI)if(!Z.includes(x)&&(K.includes(x)||K.includes(Z[i]))&&verbunden(Z[i],x))Z.push(x);G=Z.filter(x=>x===w||K.includes(x))}
 const fertig=[];let msg=null;for(let n=0;n<=2*G.length;n++){const L=liste(w.lv).filter(f=>G.includes(f.w)&&!fertig.includes(f.w)).sort((p,q)=>rang(q.N)-rang(p.N)||(q.w===w)-(p.w===w));if(!L.length)break;const m=ausrichten(L[0].w.id);if(!m)break;fertig.push(L[0].w);msg=msg||m;C.joints()}
 if(fertig.length<2)return msg;return `${fertig.length} Innenwände stehen jetzt rechtwinklig: ${fertig.map(wn).join(', ')}.`}
// Alle fast rechtwinkligen Wände eines Geschosses in einem Klick. Eine Wand, bei der es nicht aufgeht, bleibt unverändert und wird genannt.
const stand=()=>{const M=C.M,s=JSON.stringify([M.walls,M.open,M.symb,M.bib]);return()=>{const z=JSON.parse(s);[M.walls,M.open,M.symb,M.bib].forEach((L,i)=>{if(L)L.splice(0,L.length,...z[i])});C.joints()}};
// Türen ohne 10 cm Anschlag (Fehler in der Prüfung): kommt durch das Ausrichten eine dazu, bleibt diese Wand, die übrigen werden gerichtet
const eng=lv=>C.anschlag?C.M.open.filter(o=>o.kind==='tuer'&&!o.art&&(C.M.walls.find(w=>w.id===o.wall)||{}).lv===lv&&(g=>g!=null&&g<.0995)(C.anschlag(o))).length:0;
function geschoss(id){C.joints();const w0=C.M.walls.find(x=>x.id===id);if(!w0)return null;const lv=w0.lv,gut=[],nicht=new Set(),namen=new Map(C.M.walls.map(w=>[w.id,wn(w)]));
 for(let n=0;n<60;n++){const L=liste(lv),f=L.filter(f=>!nicht.has(f.w.id)&&!gut.includes(f.w.id)).sort((p,q)=>rang(q.w)-rang(p.w)||rang(q.N)-rang(p.N))[0];if(!f)break;
  const id=f.w.id,z=stand(),e0=eng(lv);let m=null;try{m=ausrichten(id)}catch(e){console.warn('geschoss',e)}C.joints();const N=liste(lv);if(!m||N.some(x=>x.w.id===id)||N.length>L.length||eng(lv)>e0){z();nicht.add(id)}else gut.push(id)}
 const rest=liste(lv).map(f=>f.w.id);if(!gut.length)return null;C.refitRooms=true;
 return `${gut.length===1?'1 Wand steht':gut.length+' Wände stehen'} jetzt rechtwinklig: ${gut.map(i=>namen.get(i)).join(', ')}.${rest.length?' Nicht gelöst: '+rest.map(i=>namen.get(i)).join(', ')+', bitte einzeln ansehen (zu wenig Platz neben einer Türe oder andere Wände geben nicht nach).':''}`}
H.checks.push(()=>{const o=[];try{for(const L of C.M.levels){const F=liste(L.id);if(F.length>1)o.push(['w',`${L.name}: ${F.length} Wände stehen fast rechtwinklig (${F.map(f=>wn(f.w)).join(', ')}) – wohl nicht gewollt.`,F[0].w.id,'Wandanschluss'])}}catch(e){console.warn('rechtwinklig',e)}return o});
if(C.hgFix)C.hgFix.push([/Wände stehen fast rechtwinklig/,'Alle rechtwinklig stellen',c=>geschoss(c[2])]);
H.checks.push(()=>{const o=[];try{for(const L of C.M.levels)for(const f of liste(L.id))
 o.push(['w',`${L.name}: Wand ${wn(f.w)} steht ${gr(f.g)}° neben dem rechten Winkel zu Wand ${wn(f.N)} – wohl nicht gewollt.`,f.w.id,'Wandanschluss'])}catch(e){console.warn('rechtwinklig',e)}return o});
if(C.hgFix)C.hgFix.push([/neben dem rechten Winkel zu Wand/,'Rechtwinklig stellen',c=>alle(c[2])]);
// Knopf auch links bei der gewählten Wand, nicht nur weit unten in der Prüfliste (Christian 26.12.2026: Bad 88.9°)
// C.CHK rechnet beim Lesen sofort (mod/hintergrund.js): darum erst nach fertiger Prüfung lesen und nur den Platzhalter füllen.
let MELD=new Map();
const kasten=id=>{const c=MELD.get(id);return c?`<p class="sub" style="margin-top:8px">${C.esc(c[1].replace(/^[^:]*: /,''))}</p><div class="btns"><button class="ib" data-rwst="${C.esc(id)}">Rechtwinklig stellen</button></div>`:''};
(H.propsAdd=H.propsAdd||[]).push((el,id)=>el&&id&&C.kindOf(id)==='wall'&&C.viewMode==='plan'?`<div data-rwbox="${C.esc(id)}">${kasten(id)}</div>`:'');
(H.chkDone=H.chkDone||[]).push(()=>{MELD=new Map((C.CHK||[]).filter(c=>c[2]&&/neben dem rechten Winkel zu Wand/.test(c[1])).map(c=>[c[2],c]));
 const b=document.querySelector('#props [data-rwbox]');if(b){const h=kasten(b.dataset.rwbox);if(!!h!==!!b.firstChild||h&&!b.textContent.includes(MELD.get(b.dataset.rwbox)[1].replace(/^[^:]*: /,'')))b.innerHTML=h}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#props [data-rwst]');if(!b)return;const c=(C.CHK||[]).find(c=>c[2]===b.dataset.rwst&&/neben dem rechten Winkel zu Wand/.test(c[1])),F=(C.hgFix||[]).find(f=>f[1]==='Rechtwinklig stellen');if(!c||!F)return;const r=C.beheben?C.beheben(F,c):alle(c[2]);if(r)C.say(r)});
C.rechtwinklig={geschoss,liste,fest,ausrichten,alle};

/* ================= Aussenmass, das nicht auf den halben cm aufgeht ================= */
// Christian 26.12.2026: 10.56 eingetippt, 10.557 gezeichnet, vermasst 10.55⁵. Wände von vor der Korrektur (und frei gezogene) tragen solche
// Reste. Hinweis je Wand mit «Auf ganzen cm stellen» / «Auf halben cm stellen»; was an der Wand hängt, geht mit (laengeSetzen).
// Die schräge Wand zählt nicht: ihre Länge folgt aus den anderen.
const rest=v=>Math.abs(v*200-Math.round(v*200))/200;
function krumm(lv){const A=C.aussenmass,o=[];if(!A||!A.wlVal)return o;for(const w of C.M.walls){if(w.lv!==lv||!gerade(w)||!A.isAW(w))continue;const I=info(w);
  const E=['a','b'].map(k=>A.eckeAn(w,k));if(E.some(e=>!e||e.o.arc))continue;if(!E.some(e=>Math.abs(dot(I.u,e.O.u))<MIN()))continue;const v=A.wlVal(w,'aussen');if(rest(v)>.0002&&!folgt(w,E,v))o.push({w,v})}return o}
// Gegenüberliegende Wand zwischen denselben zwei Nachbarn geht schon auf: diese Länge folgt daraus (auf 1.5 mm gleich, im Plan dieselbe Zahl).
// Beide auf den Millimetern nachzustellen ging im Kreis (Test 341).
function folgt(w,E,v){const A=C.aussenmass;for(const x of C.M.walls){if(x===w||x.lv!==w.lv||!gerade(x)||!A.isAW(x))continue;const X=['a','b'].map(k=>A.eckeAn(x,k));if(X.some(e=>!e)||!E.every(e=>X.some(z=>z.o===e.o)))continue;
  const y=A.wlVal(x,'aussen');if(rest(y)<=.0002&&Math.abs(y-v)<.0015)return true}return false}
function runden(id,st){C.joints();const w=C.M.walls.find(x=>x.id===id);if(!w)return null;const A=C.aussenmass,v=A.wlVal(w,'aussen'),z=Math.round(v*st)/st,fm=C.fmPlan;
 // die schräge Ecke gibt nach, sonst das obere/rechte Ende
 const E=['a','b'].filter(k=>{const e=A.eckeAn(w,k);return e&&Math.abs(dot(info(w).u,e.O.u))>=MIN()}),I=info(w),k=E.length===1?E[0]:(I.b[1]-I.a[1]+(I.b[0]-I.a[0])>0?'b':'a');
 const fest=C.M.walls.filter(x=>x!==w&&x.lv===w.lv&&gerade(x)&&A.isAW(x)&&E.length===1&&rest(A.wlVal(x,'aussen'))<=.0002&&Math.abs(cr(info(x).u,I.u))>MIN()&&['a','b'].some(j=>{const e=A.eckeAn(x,j);return e&&Math.abs(dot(info(x).u,e.O.u))<MIN()})).map(x=>({id:x.id,wert:A.wlVal(x,'aussen')}));
 let r=A.setzeMass(id,z,{ende:k==='b'?1:0,fest});if(!r.ok)r=A.setzeMass(id,z,{ende:k==='b'?0:1,fest});if(!r.ok)return 'Nicht geändert: '+r.grund;C.refitRooms=true;return `Wand ${wn(w)} aussen ${fm(z)} m (vorher ${v.toFixed(3)} m).`}
H.checks.push(()=>{const o=[];try{for(const L of C.M.levels)for(const f of krumm(L.id))o.push(['i',`${L.name}: Wand ${wn(f.w)} ist aussen ${f.v.toFixed(4).replace(/0$/,'')} m lang, das geht nicht auf den halben cm auf.`,f.w.id,'Masse'])}catch(e){console.warn('krumm',e)}return o});
if(C.hgFix)C.hgFix.push([/geht nicht auf den halben cm auf/,'Auf ganzen cm stellen',c=>runden(c[2],100)],[/geht nicht auf den halben cm auf/,'Auf halben cm stellen',c=>runden(c[2],200)]);
Object.assign(C.rechtwinklig,{krumm,runden});
