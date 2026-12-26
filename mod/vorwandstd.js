// mod:vorwandstd – Vorwand als Normalfall in Nasszellen (Christian 24.12.2026: «Mittlerweile machen wir echt bei fast jeder
// Nasszelle eine Vorwand», «Bäder sind in jedem Geschoss und bei jedem Bad anders»).
//  · WC, Lavabo, Urinal oder Bidet im Raum an die Wand setzen: die Gipsständer-Vorwand (15 cm, mod/bad3) steht gleich dahinter,
//    ein Rückgängig-Schritt. Weitere Apparate an derselben Wand verlängern sie. Dusche und Wanne allein lösen keine aus.
//  · Sie endet vor Türen, Fenstern und Apparaten der Nachbarwand. Fehlt der Platz, wird nichts gezeichnet, nur gemeldet.
//  · Weglassen: Rechtsklick auf Apparat oder Vorwand › «Ohne Vorwand» (oder Vorwand löschen). Der Verzicht steht am Apparat (s.ovw)
//    und gilt für weitere Apparate an dieser Wand, bis man «Vorwand anstellen» wählt.
//  · Apparat verschieben: die Vorwand geht mit (an derselben Wand länger/kürzer, an einer anderen Wand neu). Hat jemand ihre Länge
//    von Hand geändert (vw.l stimmt nicht mehr), wird sie nur noch verlängert, nie gekürzt oder entfernt.
//  · Bestehende Bäder ohne Vorwand: Hinweis mit «Beheben» je Raum, nie eine stille Änderung an der Datei.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,B=C.bad3;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],nrm=a=>{const l=Math.hypot(a[0],a[1])||1;return[a[0]/l,a[1]/l]};
const r5=v=>Math.round(v*1e5)/1e5,SCHRAEG=Math.sin(12*Math.PI/180);
const art=s=>C.raumname.art(s);
// WC mit aufgesetztem Spülkasten (wcsk) braucht keine Vorwand; steht eine da, steht es davor
const loestAus=s=>s.s!=='trog'&&s.s!=='wcsk'&&(/^(wc|lv)$/.test(art(s))||s.s==='bidet');
const nm=s=>({wc:'WC',lv:'Lavabo',du:'Dusche',wa:'Wanne'})[art(s)]||(Z.SYM[s.s]&&Z.SYM[s.s].n)||'Element';
const ein=(s,d)=>s.s==='wcsk'?0:Math.min(B.einWC(s),d);// Spülkasten steckt in der Vorwand
const wand=id=>C.M.walls.find(w=>w.id===id);
// Lage eines Symbols zur Wandfläche F: t entlang, h Abstand; par = Rückseite an F, Vorderseite zum Raum
function lage(s,F){const b=Z.geoS(s).box;if(!b)return null;const hs=b.map(c=>dot(sub(c,F.P),F.n)),ts=b.map(c=>dot(sub(c,F.P),F.u));
 const back=mul(add(b[0],b[1]),.5),fr=sub(mul(add(b[2],b[3]),.5),back);
 return{s,b,t0:Math.min(...ts),t1:Math.max(...ts),h0:Math.min(...hs),h1:Math.max(...hs),hb:dot(sub(back,F.P),F.n),
  par:Math.abs(cr(nrm(sub(b[1],b[0])),F.u))<=SCHRAEG&&dot(fr,F.n)>0}}
const raumVon=s=>C.M.rooms.find(r=>r.lv===s.lv&&r.poly&&C.inPoly(s.p,r.vwBase||r.poly));
// Nasszelle: Raum ohne Küche, Bett oder Sofa, keine Garage
function nass(r){if(!r||/garage/i.test(r.name||''))return false;const k=new Set((C.M.symb||[]).filter(e=>e.lv===r.lv&&e.p&&!e.ab&&C.inPoly(e.p,r.vwBase||r.poly)).map(art));return!['ku','be','so'].some(x=>k.has(x))}
// Vorwand, vor (oder in) der der Apparat steht
function vorwandVon(s){for(const v of C.M.walls){if(!v.vw||v.lv!==s.lv)continue;const h=wand(v.vw.h);if(!h)continue;const F=B.face(h,v.vw.s),L=lage(s,F);if(!L||!L.par)continue;
  const V=bereich(v,F),m=(L.t0+L.t1)/2;if(L.hb>-.2&&L.hb<v.vw.d+.12&&m>V[0]-.02&&m<V[1]+.02)return{v,F,L}}return null}
function bereich(v,F){const t=[v.a,v.b].map(q=>dot(sub(q,F.P),F.u));return[Math.min(...t),Math.max(...t)]}
// Mauerwerk hinter dem Apparat (ohne Vorwände)
function wandHinter(s,weit){let best=null;for(const w of C.M.walls){if(w.lv!==s.lv||w.arc||w.vw)continue;for(const sd of [1,-1]){const F=B.face(w,sd),L=lage(s,F);if(!L||!L.par)continue;const m=(L.t0+L.t1)/2;
  if(L.hb<-.2||L.hb>(weit||.12)||m<0||m>F.L)continue;if(!best||Math.abs(L.hb)<Math.abs(best.L.hb))best={F,L}}}return best}
// Überdecken sich zwei Rechtecke (Trennachsen, 2 cm Spiel)?
function deckt(P,Q){for(const R of [P,Q])for(let i=0;i<2;i++){const u=nrm(sub(R[i+1],R[i])),p=P.map(c=>dot(c,u)),q=Q.map(c=>dot(c,u));if(Math.min(Math.max(...p),Math.max(...q))-Math.max(Math.min(...p),Math.min(...q))<.02)return false}return true}

// Was wäre zu tun? {v,F,d,ta,tb,ver:[[Apparat,Verschiebung]]} oder {err}
function planen(s,ohne=new Set(),neuT){const r=raumVon(s);if(!r)return{err:'kein Raum'};
 const da=vorwandVon(s),hi=da||wandHinter(s);if(!hi)return{err:'keine Wand hinter dem Apparat'};
 const F=hi.F,E=lage(s,F),base=r.vwBase||r.poly;if(F.w.bt)return{err:'die Wand hat bereits Installationsraum'};
 const cs=B.cuts(F),auf=(a,b,x)=>Math.min(a,b)-Math.max(x[0],x[1])>.005;
 const eckL=Math.max(-.5,...cs.filter(t=>t<=E.t0+.15)),eckR=Math.min(F.L+.5,...cs.filter(t=>t>=E.t1-.15));
 let lo=eckL,hiT=eckR,v=da&&da.v;
 if(!v)for(const x of C.M.walls)if(x.vw&&x.vw.h===F.w.id&&x.vw.s===F.s){const V=bereich(x,F);if(V[1]>lo+.01&&V[0]<hiT-.01&&(!v||Math.abs(V[0]+V[1]-E.t0-E.t1)<Math.abs(bereich(v,F)[0]+bereich(v,F)[1]-E.t0-E.t1)))v=x}
 const d=v?v.vw.d:B.VWD,V=v&&!istAuto(v)?bereich(v,F):null,V0=v&&bereich(v,F),sperr=[],mit=[];
 for(const o of C.M.open)if(o.wall===F.w.id)sperr.push([o.t-o.w/2,o.t+o.w/2,o.kind==='fenster'?'das Fenster':'die Tür']);
 // Tür oder Fenster der Querwand direkt neben der Ecke: die Vorwand darf nicht davor stehen
 for(const o of C.M.open){const w=o.wall!==F.w.id&&wand(o.wall);if(!w||w.lv!==s.lv||w.arc)continue;const I=C.infC.get(w.id)||C.info(w);if(Math.abs(cr(I.u,F.u))<.25)continue;
  const q=[o.t-o.w/2,o.t+o.w/2].map(t=>sub(C.pt(I,t,0),F.P)),h=q.map(p=>dot(p,F.n));if(Math.min(...h)>d-.01||Math.max(...h)<.01)continue;
  const t=dot(q[0],F.u);for(const [k,e] of [[-1,eckL],[1,eckR]])if(Math.abs(t-e)<I.T+.1)sperr.push(k<0?[e-1,e+.6,'die Öffnung neben der Ecke']:[e-.6,e+1,'die Öffnung neben der Ecke'])}
 for(const x of C.M.walls){if(!x.vw||x===v||x.lv!==s.lv)continue;const I=C.infC.get(x.id)||C.info(x),q=[I.a,I.b].flatMap(p=>I.d.length?[Math.min(...I.d),Math.max(...I.d)].map(k=>add(p,mul(I.n,k))):[p]);
  const h=q.map(p=>dot(sub(p,F.P),F.n)),t=q.map(p=>dot(sub(p,F.P),F.u));if(Math.max(...h)>.01&&Math.min(...h)<d-.01)sperr.push([Math.min(...t),Math.max(...t),'die andere Vorwand'])}
 for(const x of C.M.symb||[]){if(x===s||x.lv!==s.lv||!x.p||x.ab)continue;const L=lage(x,F);if(!L||L.h1<.01||L.h0>d-.01&&!(v&&x.vw===v.id))continue;// Lavabo an der Vorwand steht ganz davor und zählt trotzdem mit
  if(v&&x.vw===v.id&&L.par){mit.push(L);continue}// hängt schon daran
  if(L.par&&!x.ovw&&!ohne.has(x)&&/^(wc|lv|du|wa)$/.test(art(x))&&L.hb<.12)mit.push(L);else sperr.push([L.t0,L.t1,nm(x)])}
 for(const [a,b,was] of sperr)if(auf(E.t1,b,[E.t0,a]))return{err:was+' steht im Weg'};
 for(const [a,b] of sperr){if(b<=E.t0+.005)lo=Math.max(lo,b);if(a>=E.t1-.005)hiT=Math.min(hiT,a)}
 if(V0&&(V0[1]<lo+.01||V0[0]>hiT-.01)&&!(s.vw===v.id)){v=null;return neu(null)}return neu(V);
 function neu(V){const A=[E,...mit.filter(L=>L.t0>=lo-.15&&L.t1<=hiT+.15)];
  let ta=Math.min(...A.map(L=>L.t0))-.05,tb=Math.max(...A.map(L=>L.t1))+.05;// 5 cm Rand (Plattenstoss), nahe der Ecke bis in die Ecke
  if(V){ta=Math.min(ta,V[0]);tb=Math.max(tb,V[1])}
  if(ta-eckL<.35)ta=eckL;if(eckR-tb<.35)tb=eckR;
  // mehrere Apparate: über die ganze Wand bis in die Ecken, sofern keine Tür, kein Fenster und kein anderer Apparat dazwischen liegt (Christian 25.12.2026, wie 597/617)
  if(new Set(A.map(L=>L.s)).size>1){if(lo===eckL&&ta-eckL<GANZ)ta=eckL;if(hiT===eckR&&eckR-tb<GANZ)tb=eckR}
  ta=Math.max(ta,lo);tb=Math.min(tb,hiT);if(V){ta=Math.min(ta,V[0]);tb=Math.max(tb,V[1])}
  const ver=A.map(L=>[L.s,v&&L.s.vw===v.id&&!(neuT&&L.s===s)?0:d-L.hb-ein(L.s,d)]),weg=new Set(A.map(L=>L.s));
  for(const L of A){const k=ver.find(q=>q[0]===L.s)[1],box=L.b.map(c=>add(c,mul(F.n,k)));let gut=true;
   if(k>.001){const m=mul(add(add(box[0],box[1]),add(box[2],box[3])),.25);for(const c of [box[2],box[3]])if(!C.inPoly(add(c,mul(nrm(sub(m,c)),.04)),base))gut=false;
    for(const x of C.M.symb||[]){if(weg.has(x)||x.lv!==s.lv||!x.p||x.ab)continue;const q=Z.geoS(x).box;if(q&&deckt(box,q)&&!deckt(L.b,q))gut=false}}
   if(!gut){if(L===E)return{err:'der Platz vor dem Apparat reicht nicht'};return planen(s,new Set([...ohne,L.s]),neuT)}}
  return{v,F,d,ta,tb,ver}}}

const GANZ=2.5;// so viel leere Wand schliesst die Vorwand noch
const istAuto=v=>v.vw.l!=null&&Math.abs(Math.hypot(v.a[0]-v.b[0],v.a[1]-v.b[1])-v.vw.l)<.005;
// Vorwand anstellen oder verlängern (ohne Speichern); gibt {v} oder {err}
function anstellen(s,neuT){const p=planen(s,undefined,neuT);if(p.err)return p;const {F,d,ta,tb,ver}=p;let v=p.v;
 const am=t=>add(add(F.P,mul(F.u,t)),mul(F.n,d/2)),gleich=dot([F.n[1],-F.n[0]],F.u)>0,a=am(gleich?ta:tb).map(r5),b=am(gleich?tb:ta).map(r5);// Gipsplatte zum Raum, wie mod/bad3
 const neu=!v,au=neu||istAuto(v);if(v){const s=()=>{v.a=a;v.b=b};C.nische?C.nische.halten(v,s):s()}else{v={id:C.nid('W'),lv:s.lv,a,b,type:B.ensureT(d),vw:{h:F.w.id,s:F.s,d}};if(F.w.h)v.h=F.w.h;if(F.w.phase)v.phase=F.w.phase;C.M.walls.push(v)}
 if(au)v.vw.l=r5(tb-ta);
 for(const [x,k] of ver){x.p=add(x.p,mul(F.n,k)).map(r5);x.vw=v.id;delete x.ovw;B.ausrichten(x,F);ort(x)}
 return{v,neu,d,n:ver.length}}
// Verzicht: Vorwand weg, Apparate zurück ans Mauerwerk
function zurueck(s){const h=wandHinter(s,.7);if(h&&h.L.hb>.001)s.p=add(s.p,mul(h.F.n,-h.L.hb)).map(r5);delete s.vw;delete s.vt;s.ovw=1}
function weglassen(s){const x=s.vw&&wand(s.vw)?{v:wand(s.vw)}:vorwandVon(s);return x&&x.v?ohneWand(x.v):(s.ovw=1,0)}
function ohneWand(v){const A=(C.M.symb||[]).filter(s=>s.vw===v.id);C.M.walls=C.M.walls.filter(w=>w!==v);C.M.open=C.M.open.filter(o=>o.wall!==v.id);KENN.delete(v.id);A.forEach(zurueck);return A.length}

/* ---------- Setzen ---------- */
H.symGesetzt=H.symGesetzt||[];
H.symGesetzt.push(s=>{if(!s||!s.p)return'';const da=vorwandVon(s);if(!da&&!loestAus(s))return'';const r=raumVon(s);if(!r||!nass(r))return'';
 if(!da){const h=wandHinter(s);if(!h)return'';// an dieser Wand schon bewusst ohne Vorwand?
  if((C.M.symb||[]).some(x=>x!==s&&x.ovw&&x.lv===s.lv&&raumVon(x)===r&&(L=>L&&L.par&&Math.abs(L.hb)<.12)(lage(x,h.F)))){s.ovw=1;return' Ohne Vorwand wie die Apparate daneben.'}}
 const a=anstellen(s);if(a.err)return' Ohne Vorwand: '+a.err+'.';
 return a.neu?' Vorwand '+Math.round(a.d*100)+' cm steht dahinter (weglassen: Rechtsklick › «Ohne Vorwand»).':' Hängt an der Vorwand.'});

/* ---------- Rechtsklick ---------- */
H.ctx.push((el,id)=>{if(!el||C.viewMode!=='plan'||C.blatt)return null;
 if(el.vw&&el.a&&el.b)return[{t:'Ohne Vorwand',f:()=>{const n=ohneWand(el);C.select(null);C.commit();C.say('Vorwand entfernt'+(n?', '+n+(n===1?' Apparat steht':' Apparate stehen')+' wieder an der Wand':'')+'.')}}];
 if(!el.s||!el.p||!/^(wc|lv|du|wa)$/.test(art(el)))return null;
 if(vorwandVon(el))return[{t:'Ohne Vorwand',f:()=>{weglassen(el);C.commit();C.say('Vorwand entfernt, die Apparate stehen wieder an der Wand.')}}];
 return[{t:'Vorwand anstellen (15 cm)',f:()=>{const a=anstellen(el);if(a.err)return C.say('Vorwand geht hier nicht: '+a.err+'.');C.commit();C.say('Vorwand '+Math.round(a.d*100)+' cm angestellt.')}},
  ...(loestAus(el)&&!el.ovw?[{t:'Ohne Vorwand (Hinweis weg)',f:()=>{el.ovw=1;C.commit();C.say('Bleibt ohne Vorwand.')}}]:[])]});

/* ---------- Vorwand gelöscht = bewusst ohne; Apparat verschoben = Vorwand geht mit ---------- */
const KENN=new Set();
// s.vt = Lage entlang der Wand hinter der Vorwand (relativ, damit Verschieben des ganzen Gebäudes nichts auslöst)
function ort(s){const v=s.vw&&wand(s.vw),h=v&&v.vw&&wand(v.vw.h);if(!h){delete s.vt;return}const L=lage(s,B.face(h,v.vw.s));if(L)s.vt=Math.round((L.t0+L.t1)/2*1e4)/1e4}
const merken=()=>{KENN.clear();for(const w of C.M.walls||[])if(w.vw)KENN.add(w.id);for(const s of C.M.symb||[])if(s.vw&&s.vt==null)ort(s)};
function kuerzen(v){const r=(C.M.symb||[]).find(x=>x.vw===v.id);if(!istAuto(v))return;if(!r){C.M.walls=C.M.walls.filter(w=>w!==v);C.M.open=C.M.open.filter(o=>o.wall!==v.id);if(C.sel===v.id)C.select(null);return}anstellen(r)}
function nachziehen(){let n=0;for(const s of [...(C.M.symb||[])]){const v=s.vw&&wand(s.vw);if(!v||!v.vw||!s.p||s.vt==null)continue;const h=wand(v.vw.h);if(!h)continue;const F=B.face(h,v.vw.s),L=lage(s,F);if(!L)continue;const t=(L.t0+L.t1)/2;
  if(L.par&&L.hb>-.2&&L.hb<v.vw.d+.12&&t>0&&t<F.L){if(Math.abs(t-s.vt)<.004)continue;const a=anstellen(s,true);if(a.err)ort(s);n++;continue}
  delete s.vw;delete s.vt;n++;if(n)C.joints();const da=vorwandVon(s),w=da||loestAus(s)&&wandHinter(s);kuerzen(v);C.joints();if(w&&nass(raumVon(s)))anstellen(s)}
 return n}
H.vorCommit.unshift(()=>{try{for(const s of C.M.symb||[])if(s.vw&&KENN.has(s.vw)&&!wand(s.vw))zurueck(s);if((C.M.symb||[]).some(s=>s.vw)){C.joints();if(nachziehen())C.joints()}merken()}catch(e){console.warn('vorwandstd',e)}});
H.start.push(merken);H.modelSet=H.modelSet||[];H.modelSet.push(()=>{try{C.joints();merken()}catch(e){}});

/* ---------- Hinweis mit «Beheben» ---------- */
const fehlend=r=>(C.M.symb||[]).filter(s=>s.lv===r.lv&&s.p&&!s.ab&&!s.ovw&&loestAus(s)&&raumVon(s)===r&&!vorwandVon(s)&&!planen(s).err);// nur, wo eine Platz hat (nicht vor Fenstern und Türen)
H.checks.push(()=>{const o=[];if(!(C.M.symb||[]).some(loestAus))return o;for(const r of C.M.rooms){const A=fehlend(r);if(!A.length||!nass(r))continue;const L=C.lvOf(r.lv);
  o.push(['i',`${L?L.name+' ':''}${r.name}: ${[...new Set(A.map(nm))].join(' und ')} ohne Vorwand (Bürostandard 15 cm Gipsständer).`,r.id])}return o});
// Spülkasten steckt hinter der Vorwand im Mauerwerk, oder die Vorwand ist weniger tief als er (Christian 25.12.2026: «in dieser Vorwand ist ein WC drin
// und nicht vertieft nach einer Backsteinwand dahinter»)
const zuTief=lv=>(C.M.symb||[]).filter(s=>s.s==='wc'&&s.p&&!s.ab&&(!lv||s.lv===lv)).flatMap(s=>{const x=vorwandVon(s);return x&&x.L.hb<-.002?[{s,x}]:[]});
const zuDuenn=()=>(C.M.symb||[]).filter(s=>s.s==='wc'&&s.p&&!s.ab).flatMap(s=>{const x=vorwandVon(s);return x&&x.v.vw.d<B.einWC(s)-.002?[{s,x}]:[]});
function wcVor(r){let n=0;C.joints();for(const {s,x} of zuTief(r&&r.lv)){if(r&&raumVon(s)!==r)continue;s.p=add(s.p,mul(x.F.n,-x.L.hb)).map(r5);s.vw=x.v.id;delete s.ovw;B.ausrichten(s,x.F);ort(s);n++}return n}
H.checks.push(()=>{const o=[],t=s=>{const L=C.lvOf(s.lv),r=raumVon(s);return(L?L.name+' ':'')+(r?r.name:'')+': '};for(const {s,x} of zuTief())o.push(['w',t(s)+'WC-Spülkasten steckt '+String(Math.round(-x.L.hb*1000)/10)+' cm im Mauerwerk hinter der Vorwand.',s.id]);
 for(const {s,x} of zuDuenn())o.push(['w',t(s)+'Vorwand '+String(Math.round(x.v.vw.d*1000)/10)+' cm ist zu wenig tief für den Spülkasten ('+Math.round(B.einWC(s)*100)+' cm).',s.id]);return o});
// Zeichnungen von früher: beim Öffnen einmal richtigstellen und sagen (Christian 25.12.2026, Probeausdruck 1:50: Spülkasten über dem Backstein).
// M.wcv merkt es, damit Rückgängig nicht dagegen arbeitet; danach hält das Ziehen (mod/raumname.js) und die Prüfung die Regel.
// Stufe 2: Glaswand der Dusche an die offene Seite (mod/nassaus.js).
H.modelSet.push(()=>{if(!C.M||C.M.wcv>=2)return;const alt=C.M.wcv||0;C.M.wcv=2;const T=[];try{if(alt<1){const n=wcVor();if(n)T.push((n===1?'Ein WC':n+' WC')+' mit dem Spülkasten in die Vorwand gestellt, er steckte im Mauerwerk dahinter.')}
  const g=C.ausst&&C.ausst.glasRichten?C.ausst.glasRichten():0;if(g)T.push((g===1?'Glaswand der Dusche':'Glaswand bei '+g+' Duschen')+' an die offene Seite gestellt, sie stand an der Wand.')}catch(e){console.error('wcVor',e)}
 if(T.length)setTimeout(()=>C.say(T.join(' ')),900)});
C.hgFix.push([/WC-Spülkasten steckt/,'In die Vorwand stellen',c=>{const s=C.findAny(c[2]);return s&&wcVor(raumVon(s))?'WC steht mit dem Spülkasten ganz in der Vorwand.':null}],
 [/zu wenig tief für den Spülkasten/,'Vorwand vertiefen',c=>{const s=C.findAny(c[2]),x=s&&vorwandVon(s);return x&&B.setTiefe(x.v,B.einWC(s))?'Vorwand vertieft, die Apparate sind mitgerückt.':null}]);
const raumFix=f=>c=>{const r=C.M.rooms.find(x=>x.id===c[2]);return r?f(r):null};
C.hgFix.push([/ohne Vorwand \(Bürostandard/,'Vorwand anstellen',raumFix(r=>{let n=0;const err=new Set();for(const s of fehlend(r)){if(vorwandVon(s))continue;const a=anstellen(s);if(a.err)err.add(nm(s)+': '+a.err);else{n++;C.joints()}}
  return(n?'Vorwand 15 cm angestellt.':'')+(err.size?(n?' ':'')+'Geht nicht bei '+[...err].join('; ')+'.':'')||null})],
 [/ohne Vorwand \(Bürostandard/,'Ohne Vorwand lassen',raumFix(r=>{for(const s of fehlend(r))s.ovw=1;return'Bleibt ohne Vorwand.'})]);
// Rückseite der Vorwand: 1 = letzte Fläche (d[n]) liegt an der Wand, -1 = erste
function rueck(v,I){const h=wand(v.vw.h);if(!h)return 0;const F=B.face(h,v.vw.s),a=k=>Math.abs(dot(sub(C.pt(I,I.L/2,I.d[k]),F.P),F.n));return a(I.ly.length)<=a(0)?1:-1}
// Ende der Vorwand stösst an eine Wand: deren Linie genügt, die eigene Endlinie lag knapp daneben (Christian 26.12.2026: «Dicke Linie und Ecke nicht schön»)
function stumpf(v,A,B){if(!v.vw)return false;for(const w of C.M.walls){if(w===v||w.vw||w.arc||w.lv!==v.lv||w.id===v.vw.h||w.ab)continue;const I=C.infC.get(w.id);if(!I||!I.d)continue;const lo=Math.min(...I.d)-.012,hi=Math.max(...I.d)+.012;
  if([A,B].every(q=>{const p=sub(q,I.a),t=dot(p,I.u),h=dot(p,I.n);return t>-.02&&t<I.L+.02&&h>lo&&h<hi&&!C.M.open.some(o=>o.wall===w.id&&Math.abs(t-o.t)<o.w/2-.01)}))return true}return false}
C.vorwandstd={deckt,stumpf,rueck,wandHinter,planen,anstellen,weglassen,vorwandVon,fehlend,wcVor};
