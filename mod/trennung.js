// mod:trennung Trennung in der Dämmebene an der Hausecke (Christian 25.12.2026: «Die Trennung von der Wand müsste dort bei den Hausecken sein
// bei der Küche, weil dort läuft ja die Backsteinwand von innen … bis raus in die Loggia und dort müssen wir trennen, dass die Wärmedämmschicht
// rundum ums ganze Haus herumläuft»).
// Regel: Eine gedämmte Wand V zwischen warm und kalt (z. B. Wohnen | Loggia) stösst stumpf an eine Aussenwand W, die auf beiden Seiten weiterläuft.
// Dann läuft die Dämmung von V durch die tragende Schicht von W bis an deren Aussendämmung: W wird dort unterbrochen (Stück aus Dämmung).
// Gilt für jede solche Stelle, nicht nur bei 911. Grundriss, Schnitt, 3D und Mengen nehmen dasselbe Stück (Kern wallPieces, HOOKS.trenn).
// Wie das abgetrennte Mauerstück gehalten wird, ist Sache der Statik: hier wird nichts dazu gezeichnet.
// Ausschalten je Wand: Rechtsklick «Trennung weglassen» (w.trAus), «Trennung wieder setzen».
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const hasD=w=>((C.WT[w.type]||{}).layers||[]).some(l=>l[0]==='daemm');
let CA={t:0,k:'',m:new Map()};
// Wand W läuft am Ende e (1 = b, -1 = a) gerade weiter (geteilte Wand, z. B. vorlaufende Seitenwand ohne Dämmung)
function fortsetzung(W,J,e){const P=e===1?W.b:W.a;return C.M.walls.some(X=>{if(X===W||X.lv!==W.lv)return false;const K=C.infC.get(X.id);if(!K||Math.abs(dot(J.u,K.u))<.99)return false;
 const Q=[X.a,X.b].find(q=>Math.hypot(q[0]-P[0],q[1]-P[1])<J.T/2+.05);if(!Q)return false;const R=Q===X.a?X.b:X.a;return dot(sub(R,P),J.u)*e>.1})}
function schl(){const M=C.M;let s=M.walls.length+'|'+M.rooms.length;for(const w of M.walls)s+=w.id+w.type+w.a[0].toFixed(3)+w.a[1].toFixed(3)+w.b[0].toFixed(3)+w.b[1].toFixed(3)+(w.trAus?1:0)+',';
 for(const r of M.rooms)s+=(r.name||'')+(r.kalt==null?'':r.kalt)+r.poly.length+(r.poly[0]?r.poly[0][0].toFixed(2):'')+';';return s}
function rechnen(){const m=new Map(),M=C.M;if(!C.masse2||!C.masse2.seite)return m;
 for(const V of M.walls){if(V.trAus||!hasD(V))continue;const S=C.masse2.seite(V);if(!S||S.A.k===S.B.k)continue;
  const I=C.infC.get(V.id);if(!I)continue;const k=I.ly.findIndex(l=>l[0]==='daemm');if(k<0)continue;
  for(const P of [V.a,V.b])for(const W of M.walls){if(W===V||W.lv!==V.lv||W.trAus||!hasD(W))continue;const J=C.infC.get(W.id);if(!J||Math.abs(dot(I.u,J.u))>.9)continue;
   const s=dot(sub(P,J.a),J.u),d=dot(sub(P,J.a),J.n);if(Math.abs(d)>J.T/2+.06||s<-.02||s>J.L+.02)continue;const fort=e=>fortsetzung(W,J,e);let end=0;if(s>J.L-.3){if(!fort(1))continue;end=1}else if(s<.3){if(!fort(-1))continue;end=-1}
   // Schnitt der beiden Dämmkanten von V mit der Achse von W
   const ss=[I.d[k],I.d[k+1]].map(dd=>{const p0=C.pt(I,0,dd),den=cr(I.u,J.u);if(Math.abs(den)<1e-9)return null;const t=cr(sub(J.a,p0),J.u)/den;return dot(sub([p0[0]+I.u[0]*t,p0[1]+I.u[1]*t],J.a),J.u)});
   if(ss.some(x=>x==null))continue;const s0=Math.min(...ss),s1=Math.max(...ss);if(s1-s0<.02)continue;if(!end&&(s0<.1||s1>J.L-.1))continue;if(end===1&&(s0<.1||s0>J.L-.02))continue;if(end===-1&&(s1>J.L-.1||s1<.02))continue;
   if(!m.has(W.id))m.set(W.id,[]);const L=m.get(W.id);if(!L.some(q=>q[0]<s1&&q[1]>s0))L.push([s0,s1,V.id,k,end])}}
 for(const L of m.values())L.sort((a,b)=>a[0]-b[0]);return m}
function karte(){const now=performance.now();/* 40-ms-Zwischenspeicher nur innerhalb desselben Modellstands: nach commit() (C.VER) immer neu prüfen, sonst kommt direkt nach einer Änderung der alte Stand (Test 239 zufällig rot) */if(now-CA.t<40&&CA.v===C.VER)return CA.m;CA.t=now;CA.v=C.VER;const k=schl();if(k!==CA.k){CA.k=k;try{CA.m=rechnen()}catch(e){console.warn('trennung',e);CA.m=new Map()}}return CA.m}
// Stücke für den Kern: [s0, s1, Dämmschicht von V]
H.trenn=w=>{const L=karte().get(w.id);if(!L||!L.length)return null;return L.map(([s0,s1,vid,k,end])=>{const V=C.M.walls.find(x=>x.id===vid),I=V&&C.infC.get(vid);return{s0,s1,end:end||0,l:I?I.ly[k]:['daemm',s1-s0],v:vid}})};
C.trennung={karte,neu:()=>{CA.t=0;CA.k=''}};
// Rechtsklick an der Wand
(H.ctx=H.ctx||[]).push((el,id)=>{if(!el||!id||C.kindOf(id)!=='wall')return null;const w=el;
 const K=karte(),hat=K.has(w.id)||[...K.values()].some(L=>L.some(q=>q[2]===w.id));
 if(w.trAus)return[{t:'Trennung in der Dämmebene wieder setzen',f:()=>{delete w.trAus;C.commit();C.say('Trennung wieder gesetzt.')}}];
 if(hat)return[{t:'Trennung in der Dämmebene weglassen',f:()=>{w.trAus=1;C.commit();C.say('Trennung weggelassen: die Wand läuft durch (Wärmebrücke).')}}];return null});
// Dämmung ausserhalb der Dämmhülle (Christian 25.12.2026: «wenn sie vorläuft und nicht wärmetechnisch relevant ist, dann muss sie nicht isoliert sein»):
// Wandstück mit Dämmung, das auf beiden Seiten an Kaltes grenzt (Aussenluft, Loggia, unbeheizter Raum). Meldung mit «Beheben»:
// Stück abtrennen (an der Trennung, sonst wo die warme Seite aufhört) und Typ ohne Dämmung, die Seite am Raum bleibt stehen. Nie still.
// Christian 26.12.2026 «Wieso das Loch?»: hinter der Aussenwand stand eine Innenwand mit Vorwänden (45 cm ohne Raum). Ein Punkt in einer
// anderen Wand ist nie «kalt», sonst schlug die Prüfung dort «Dämmung weglassen» vor und es entstand ein Loch in der Dämmung.
function stoesst(w,v){const I=C.infC.get(w.id);if(!I)return false;const d=p=>{const r=[p[0]-I.a[0],p[1]-I.a[1]],al=r[0]*I.u[0]+r[1]*I.u[1];return al>-.05&&al<I.L+.05&&Math.abs(I.u[0]*r[1]-I.u[1]*r[0])<=I.T/2+.05};return d(v.a)||d(v.b)}
// nur Wände, die an diese Wand stossen (Innenwand) oder Vorwände an einer solchen Wand – Brüstungen und parallele Wände bleiben aussen vor
function inWand(w,q){for(const v of C.M.walls){if(v===w||v.lv!==w.lv||hasD(v))continue;/* gedämmte Wand = Grenze der Dämmhülle, bleibt wie bisher */const h=v.vw&&C.M.walls.find(x=>x.id===v.vw.h);if(!stoesst(w,v)&&!(h&&stoesst(w,h)))continue;const J=C.infC.get(v.id);if(!J)continue;const rel=[q[0]-J.a[0],q[1]-J.a[1]],al=rel[0]*J.u[0]+rel[1]*J.u[1],pp=Math.abs(J.u[0]*rel[1]-J.u[1]*rel[0]);if(al>-.05&&al<J.L+.05&&pp<=J.T/2+.05)return true}return false}
function kaltBei(w,I,s,sg){const q=C.pt(I,s,sg*(I.T/2+.3)),r=C.M.rooms.find(r=>r.lv===w.lv&&r.poly&&r.poly.length>2&&C.inPoly(q,r.vwBase||r.poly));if(!r)return{k:!inWand(w,q),r:null};return{k:!!(C.masse2&&C.masse2.roomKalt(r)),r}}
function vorlauf(){const o=[];if(!C.masse2||!C.masse2.roomKalt)return o;
 for(const w of C.M.walls){if(!hasD(w)||(C.ugHuelle&&C.ugHuelle(w.lv)))continue;/* UG rundum gedämmt (Bürostandard) */const I=C.infC.get(w.id);if(!I||I.L<.5)continue;const st=[];let rA=null,rB=null;
  for(let s=.05;s<I.L-.02;s+=.1){const A=kaltBei(w,I,s,1),B=kaltBei(w,I,s,-1);st.push(A.k&&B.k);if(A.k&&B.k){rA=rA||A.r;rB=rB||B.r}}
  let i=0;while(i<st.length){if(!st[i]){i++;continue}let j=i;while(j+1<st.length&&st[j+1])j++;const s0=i===0?0:.05+i*.1-.05,s1=j===st.length-1?I.L:.05+j*.1+.05;
   if(s1-s0>=.5)o.push({w,s0,s1,ganz:i===0&&j===st.length-1,sg:rA?1:rB?-1:1});i=j+1}}
 return o}
const RXV=/ausserhalb der Dämmhülle/;
H.checks.push(()=>{const o=[];try{for(const v of vorlauf()){const lv=C.lvOf(v.w.lv),t=C.WT[v.w.type]||{};
  o.push(['w',`${lv?lv.name:''}: ${t.kurz||v.w.type} ${v.ganz?'':(v.s1-v.s0).toFixed(2)+' m '}ausserhalb der Dämmhülle – auf beiden Seiten kalt, die Dämmung bringt dort nichts.`,v.w.id,'Wärmeschutz'])}}catch(e){console.warn('vorlauf',e)}return o});
// Typ ohne Dämmung, Seite sg (am Raum) bleibt stehen; nur diese Wand verschieben (angeschlossene Wände nicht mitziehen)
function typOhne(w,sg,ly){const old=C.WT[w.type],I=C.infC.get(w.id);if(!old||!I)return false;const face=(J,s)=>s>0?Math.max(...J.d):Math.min(...J.d),f0=face(I,sg);
 const T=ly.reduce((a,l)=>a+(+l[1]),0),k2=w.type.replace(/~.*$/,'')+'~'+ly.map(l=>l[0][0]+Math.round(l[1]*1000)).join('');
 if(!C.WT[k2]){const M=C.M,d=C.typen&&C.typen.get(w.type),kern=ly.reduce((b,l)=>(l[0]==='beton'||l[0]==='mauer')&&(!b||+l[1]>+b[1])?l:b,null)||ly[0];
  const def=Object.assign({},d?JSON.parse(JSON.stringify(d)):{cat:'wand',putz:(old.putz||[0,0]).slice()},{k:k2,gr:'aussen',ly:ly.map(l=>l.slice()),kurz:'AW '+(Math.round(T*1000)/10)+' '+(kern[0]==='beton'?'BE':'BA'),name:(old.name||w.type)+' – ohne Dämmung (ausserhalb der Dämmhülle)'});
  if(!M.typen)M.typen={};M.typen[k2]=def;if(C.typen)C.typen.sync();if(!C.WT[k2])C.WT[k2]={name:def.name,kurz:def.kurz,layers:def.ly.map(l=>l.slice()),putz:def.putz.slice(),gr:def.gr,ty:1}}
 w.type=k2;C.joints();const J=C.infC.get(w.id);const dx=f0-face(J,sg);if(Math.abs(dx)>1e-6){const n=J.n;w.a=[w.a[0]+n[0]*dx,w.a[1]+n[1]*dx];w.b=[w.b[0]+n[0]*dx,w.b[1]+n[1]*dx];C.joints()}return true}
function ohneDaemm(id){const v=vorlauf().find(q=>q.w.id===id);if(!v||!C.treppenwand||!C.treppenwand.setLy)return null;let w=v.w;const I=C.infC.get(w.id);
 const fest=new Set([w]);if(C.stummel)C.stummel.zu=fest;/* mod:stummel die Wand an der Hausecke nicht bis zur Achse der Innenwand kürzen */
 if(!v.ganz){const TR=(H.trenn(w)||[]);let s0=v.s0,s1=v.s1;for(const t of TR){if(Math.abs(t.s1-s0)<.4)s0=t.s1;if(Math.abs(t.s0-s1)<.4)s1=t.s0}
  if(s1<I.L-.05){const w3=C.splitWallAt(w,s1);if(w3)fest.add(w3)}if(s0>.05){const w2=C.splitWallAt(w,s0);if(!w2)return null;w=w2;fest.add(w2)}C.joints()}
 const ly=(C.WT[w.type]||{}).layers.filter(l=>l[0]!=='daemm').map(l=>l.slice());if(!ly.length)return null;
 if(!typOhne(w,v.sg,ly))return null;C.trennung.neu();
 const t=C.WT[w.type]||{};return`Wand ${v.ganz?'':'ab der Hausecke '}ohne Dämmung: ${t.kurz||w.type}, die Seite am Raum bleibt stehen.`}
if(C.hgFix)C.hgFix.push([RXV,'Dämmung weglassen',c=>ohneDaemm(c[2])]);
// Loch in der Dämmung: ein Wandstück ohne Dämmung zwischen zwei gedämmten Stücken derselben Flucht (frühere Korrektur «Dämmung weglassen»
// an einer Innenwand). Meldung mit «Dämmung durchziehen»: Stück bekommt den Typ der Nachbarn, rückt auf ihre Flucht, alles wird eine Wand.
const near=(p,q,t)=>Math.hypot(p[0]-q[0],p[1]-q[1])<=t;
function nachbarn(w){const I=C.infC.get(w.id);if(!I)return null;let A=null,B=null;
 for(const v of C.M.walls){if(v===w||v.lv!==w.lv||!hasD(v))continue;const J=C.infC.get(v.id);if(!J||Math.abs(I.u[0]*J.u[1]-I.u[1]*J.u[0])>.01||I.u[0]*J.u[0]+I.u[1]*J.u[1]<0)continue;
  if(near(v.b,w.a,.12))A=v;else if(near(v.a,w.b,.12))B=v}
 return A&&B&&A.type===B.type?{A,B}:null}
function loecher(){const o=[];for(const w of C.M.walls){if(hasD(w)||!/~/.test(w.type))continue;const I=C.infC.get(w.id);if(!I||I.L>1.2)continue;const n=nachbarn(w);if(!n)continue;
 if(vorlauf().some(v=>v.w===w))continue;o.push({w,...n})}return o}
const RXL=/Loch in der Dämmung/;
H.checks.push(()=>{const o=[];try{for(const v of loecher()){const lv=C.lvOf(v.w.lv);o.push(['w',`${lv?lv.name:''}: Loch in der Dämmung – Aussenwand auf ${C.infC.get(v.w.id).L.toFixed(2)} m ohne Dämmung, beidseits gedämmt.`,v.w.id,'Wärmeschutz'])}}catch(e){console.warn('loch',e)}return o});
function durchziehen(id){const v=loecher().find(q=>q.w.id===id);if(!v)return null;const {w,A,B}=v,JA=C.infC.get(A.id),u=JA.u;
 const LA=JA.L,LW=C.infC.get(w.id).L;
 C.M.open.forEach(x=>{if(x.wall===w.id){x.wall=A.id;x.t+=LA}});const LAW=Math.hypot(B.a[0]-A.a[0],B.a[1]-A.a[1]);
 const sB=(B.a[0]-A.a[0])*u[0]+(B.a[1]-A.a[1])*u[1];C.M.open.forEach(x=>{if(x.wall===B.id){x.wall=A.id;x.t+=sB}});
 const L=(B.b[0]-A.a[0])*u[0]+(B.b[1]-A.a[1])*u[1];A.b=[A.a[0]+u[0]*L,A.a[1]+u[1]*L];
 C.M.walls=C.M.walls.filter(x=>x!==w&&x!==B);C.joints();
 return `Dämmung durchgezogen: ${C.WT[A.type]&&C.WT[A.type].kurz||A.type} läuft wieder als eine Wand durch.`}
if(C.hgFix)C.hgFix.push([RXL,'Dämmung durchziehen',c=>durchziehen(c[2])]);

/* ================= Sockel: Aussenwand bündig über der Wand darunter ================= */
// Christian 25.12.2026 (Ausdruck 1:50, Schnitt B): am Übergang zum XPS springen Wand, Deckenstirn und Dämmung. Ursache ist die Lage der
// Wände: die Aussenwand oben steht einige cm hinter oder vor der Wand darunter. Meldung mit «Bündig stellen» (nie still): die obere Wand
// rückt mit ihrer Tragschicht auf die Flucht der unteren, die anschliessenden Wände desselben Geschosses verlängern/kürzen sich mit.
const RXS=/Wand, Deckenstirn und Dämmung springen/;
function kernAussen(w){const I=C.infC.get(w.id);if(!I||I.core<0)return null;const di=I.ly.findIndex(l=>l[0]==='daemm');if(di<0)return null;
 const aus=di<I.core?1:-1,f=aus>0?I.d[I.core]:I.d[I.core+1];return{I,aus,f,p:C.pt(I,0,f)}}
// Christian 26.12.2026 (911, W19): «ich habe schon x mal beheben gedrückt, die Meldung kommt aber immer wieder». Zwei Prüfungen massen dieselbe
// Wand an verschiedenen Stellen, und die Wand stand schief über der unteren. Darum gibt es nur noch diese eine Prüfung (auch für den Griff im
// Schnitt, mod/schnitt2.js): Bezug ist die Aussenfläche der Tragschicht (Deckenstirn), gemessen an BEIDEN Enden der gemeinsamen Länge.
const ZU=.005,MAXV=.3;// bis 5 mm gilt als bündig; mehr als 30 cm ist ein gewollter Rücksprung
// Gemeldet wird erst ab 8 mm: rechter Winkel (bis HALB) und Länge auf ganze cm (bis 5 mm) dürfen eine bündige Wand so weit verschieben, ohne dass
// «Bündig stellen» sie wieder zurückholt (911, W19: Bündig, Rechtwinklig und Auf ganzen cm drehten sich im Kreis, 26.12.2026)
const MELD=.008,HALB=.0025;
// beste parallele Wand mit Dämmung auf Geschoss lvId. d0/d1: Abstand am Anfang/Ende der Überlappung, > 0 = untere Wand steht weiter aussen; dl: der grössere
function paar(w,lvId){const A=kernAussen(w);if(!A||A.I.L<.3)return null;let best=null;const I=A.I,na=[I.n[0]*A.aus,I.n[1]*A.aus];
 for(const v of C.M.walls){if(v.lv!==lvId||v.ab||!hasD(v))continue;const B=kernAussen(v);if(!B||Math.abs(dot(I.u,B.I.u))<.999)continue;
  if(dot(na,[B.I.n[0]*B.aus,B.I.n[1]*B.aus])<.99)continue;
  const s=q=>dot(sub(q,I.a),I.u),sa=s(v.a),sb=s(v.b),s0=Math.max(0,Math.min(sa,sb)),s1=Math.min(I.L,Math.max(sa,sb));if(s1-s0<.3)continue;
  const bei=t=>{const q=C.pt(I,t,A.f),k=dot(sub(q,B.p),B.I.u);return dot(sub([B.p[0]+B.I.u[0]*k,B.p[1]+B.I.u[1]*k],q),na)},d0=bei(s0),d1=bei(s1),dl=Math.abs(d1)>Math.abs(d0)?d1:d0;
  if(Math.abs(dl)<=MAXV&&(!best||Math.abs(dl)<Math.abs(best.dl)))best={v,dl,d0,d1,na,A,B,s0,s1}}
 return best}
const unter=w=>{const i=C.M.levels.findIndex(l=>l.id===w.lv);return i<1?null:C.M.levels[i-1]};
function versatz(w){const lu=unter(w);if(!lu||w.ab||!hasD(w))return null;return paar(w,lu.id)}
function sockel(){const o=[];for(const w of C.M.walls){const b=versatz(w);if(b&&Math.abs(b.dl)>=MELD)o.push({w,...b})}return o}
const cmT=x=>String(Math.round(Math.abs(x)*1000)/10).replace('.',','),schief=s=>Math.abs(s.d1-s.d0)>=ZU;
H.checks.push(()=>{const o=[];try{for(const s of sockel()){const lv=C.lvOf(s.w.lv),lu=C.lvOf(s.v.lv),un=lu?lu.name:s.v.lv,lage=x=>Math.abs(x)<.0005?'bündig':cmT(x)+' cm '+(x>0?'dahinter':'davor');
  o.push(['w',`${lv?lv.name:s.w.lv}: Aussenwand steht ${schief(s)?`schief über der Wand im ${un} (an einem Ende ${lage(s.d0)}, am anderen ${lage(s.d1)})`:`${cmT(s.dl)} cm ${s.dl>0?'hinter':'vor'} der Wand im ${un}`} – Wand, Deckenstirn und Dämmung springen ${lu&&lu.z<-.5?'am Sockel':'an der Decke'}.`,s.w.id,'Wärmeschutz'])}}catch(e){console.warn('sockel',e)}return o});
// Wand w auf die Flucht der Wand v darunter legen (Lage UND Richtung). Anschliessende Wände gleiten nur auf ihrer eigenen Achse, sie werden dabei
// nie schief. Gerade Fortsetzungen gehen mit, solange sie dabei bündig zu ihrer eigenen unteren Wand bleiben. Öffnungen bleiben an Ort.
const nah=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.012;
const schnitt=(p,u,q,v)=>{const den=cr(u,v);if(Math.abs(den)<.1)return null;const t=cr(sub(q,p),v)/den;return[p[0]+u[0]*t,p[1]+u[1]*t]};
function setzen(x,k,P){const I=C.infC.get(x.id),q=x[k];if(k==='a'&&I){const da=dot(sub(P,q),I.u);if(Math.abs(da)>1e-9)for(const o of C.M.open)if(o.wall===x.id)o.t-=da}x[k]=P}
function ausrichten(w,v,fertig){C.joints();const A=kernAussen(w),B=kernAussen(v);if(!A||!B||fertig.has(w))return;const I=A.I,sg=dot(I.u,B.I.u)<0?-1:1,u=[B.I.u[0]*sg,B.I.u[1]*sg],n=[-u[1],u[0]],hn=dot(n,I.n)<0?-1:1;n[0]*=hn;n[1]*=hn;
 const r=rechteRichtung(w,v,u);if(r){const k=dot(sub(r.m,B.p),B.I.u),m=[B.p[0]+B.I.u[0]*k,B.p[1]+B.I.u[1]*k],h=dot([-r.u[1],r.u[0]],n)<0?-1:1,nr=[-r.u[1]*h,r.u[0]*h];return legen(w,[m[0]-nr[0]*A.f,m[1]-nr[1]*A.f],r.u,nr,fertig)}
 legen(w,[B.p[0]-n[0]*A.f,B.p[1]-n[1]*A.f],u,n,fertig)}
// Steht die untere Wand selbst nicht genau rechtwinklig, behält (oder bekommt) die obere ihren rechten Winkel und liegt in der Mitte bündig, solange
// das an den Enden höchstens HALB ausmacht. u: Richtung der unteren Wand. Rückgabe: Richtung und Mitte der gemeinsamen Länge, sonst null.
function rechteRichtung(w,v,u){const R=C.rechtwinklig,b=paar(w,v.lv);if(!R||!b||b.v!==v)return null;const f=R.liste(w.lv).find(x=>x.w===w),Q=[],lot=x=>{const N=C.infC.get(x.id);if(N)Q.push([-N.u[1],N.u[0]])};
 if(f){lot(f.N);for(const k of ['a','b']){const z=C.aussenmass.wallAtEnd(w,k);if(z&&!z.o.arc)lot(z.o)}}else if(R.fest(w,0))Q.push(b.A.I.u.slice());
 // erste Richtung (Bezug der Winkelprüfung, dann die Nachbarn), die nah genug an der unteren Wand liegt; genau gleich: nichts zu tun
 const g=q=>Math.abs(cr(q,u)),q=Q.map(q=>dot(q,u)<0?[-q[0],-q[1]]:q).find(q=>g(q)*(b.s1-b.s0)/2<=HALB);if(!q||g(q)<1e-7)return null;
 return{u:q,m:C.pt(b.A.I,(b.s0+b.s1)/2,b.A.f)}}
// Achse von w auf die Gerade durch P0 (Richtung u, Normale n) legen. allein: nur diese Wand (Fortsetzungen und Wände darüber bleiben)
function legen(w,P0,u,n,fertig,allein){const M=C.M,I=C.infC.get(w.id);fertig.add(w);
 // vorher merken, was darüber bündig steht
 const oben=x=>{const i=M.levels.findIndex(l=>l.id===x.lv),l=M.levels[i+1];if(!l)return[];return M.walls.filter(y=>{if(y.lv!==l.id||y.ab||!hasD(y)||fertig.has(y))return false;const b=paar(y,l&&x.lv);return b&&b.v===x&&Math.abs(b.dl)<ZU}).map(y=>[y,x])};
 const lot=p=>{const t=dot(sub(p,P0),u);return[P0[0]+u[0]*t,P0[1]+u[1]*t]},a0=w.a.slice(),b0=w.b.slice();
 const andere=M.walls.filter(x=>x!==w&&x.lv===w.lv&&!x.ab&&C.infC.get(x.id)),quer=x=>Math.abs(cr(I.u,C.infC.get(x.id).u))>.1;
 // gerade Fortsetzung an einem Ende (über mehrere Stücke)
 const kette=[];for(let q=allein?[]:[a0,b0];q.length;){const p=q.pop();for(const x of andere){if(kette.includes(x)||quer(x)||fertig.has(x))continue;const k=nah(x.a,p)?'b':nah(x.b,p)?'a':null;if(k){kette.push(x);q.push(x[k])}}}
 const mit=kette.filter(x=>{if(!hasD(x))return true;const lu=unter(x),b0=lu&&paar(x,lu.id);if(!b0)return true;const J=C.infC.get(x.id),K=kernAussen(x),q=lot(J.a),r=lot(J.b);// Lage nach dem Mitgehen gegen die eigene untere Wand
  const f=K.f*(dot(J.n,n)<0?-1:1),off=p=>{const z=[p[0]+n[0]*f,p[1]+n[1]*f];return dot(sub(z,b0.B.p),b0.B.I.n)};return Math.max(Math.abs(off(q)),Math.abs(off(r)))<ZU});
 const gruppe=[w,...mit],ob=allein?[]:gruppe.flatMap(oben);
 // neue Endpunkte aus den alten Achsen rechnen, erst danach setzen
 const plan=[];for(const g of gruppe)for(const k of ['a','b']){const p=g[k].slice();let T=null;
  for(const x of andere.filter(x=>!gruppe.includes(x)&&quer(x)).sort((x,y)=>(hasD(y)?1:0)-(hasD(x)?1:0))){const X=C.infC.get(x.id),r=sub(p,X.a),al=dot(r,X.u);if(Math.abs(cr(X.u,r))>X.T/2+.02||al<-.02||al>X.L+.02)continue;T=schnitt(p,X.u,P0,u);if(T)break}
  plan.push([g,k,p,T||lot(p)])}
 const folge=[];for(const x of andere){if(gruppe.includes(x)||!quer(x))continue;const X=C.infC.get(x.id);for(const k of ['a','b']){const e=plan.find(e=>nah(e[2],x[k]));if(e){folge.push([x,k,e[3]]);continue}
  for(const g of gruppe){const G=C.infC.get(g.id),r=sub(x[k],G.a),al=dot(r,G.u),d=dot(r,G.n);if(al<-.02||al>G.L+.02||Math.abs(d)>G.T/2+.02)continue;const dd=d*(dot(G.n,n)<0?-1:1);const T=schnitt(x[k],X.u,[P0[0]+n[0]*dd,P0[1]+n[1]*dd],u);if(T)folge.push([x,k,T]);break}}}
 for(const [g,k,,T] of plan)setzen(g,k,T);for(const [x,k,T] of folge)setzen(x,k,T);
 for(const g of mit)fertig.add(g);C.joints();for(const [y,x] of ob)ausrichten(y,x,fertig)}
// nur eine Wand quer verschieben (Typwechsel mit fester Aussenseite, mod/treppenwand.js): Nachbarn gleiten auf ihrer Achse, statt schief zu werden
function quer(w,dx){C.joints();const I=C.infC.get(w.id);if(!I||Math.abs(dx)<1e-6)return;legen(w,[I.a[0]+I.n[0]*dx,I.a[1]+I.n[1]*dx],I.u,I.n,new Set(),true)}
function buendig(id){C.joints();const s=sockel().find(q=>q.w.id===id);if(!s)return null;const fertig=new Set();ausrichten(s.w,s.v,fertig);C.refitRooms=true;if(C.trennung&&C.trennung.neu)C.trennung.neu();
 const lv=C.lvOf(s.w.lv),li=C.M.levels.findIndex(l=>l.id===s.w.lv),nO=[...fertig].filter(x=>C.M.levels.findIndex(l=>l.id===x.lv)>li).length;
 return`${lv?lv.name:s.w.lv}: Aussenwand${nO?' mit '+nO+(nO>1?' Wänden':' Wand')+' darüber':''} ${schief(s)?`gerade über die Wand darunter gestellt (bis ${cmT(s.dl)} cm)`:`um ${cmT(s.dl)} cm ${s.dl>0?'nach aussen':'nach innen'} gerückt, bündig mit der Wand darunter`}. Ctrl+Z holt zurück.`}
if(C.hgFix)C.hgFix.push([RXS,'Bündig stellen',c=>buendig(c[2])]);
// Tragschicht bündig, aber der Aufbau aussen ist verschieden stark (Dämmung): schieben hilft nicht, der Aufbau muss passen. Am Sockel über dem UG
// nicht gemeldet, dort ist der Rücksprung der Sockeldämmung üblich.
const dick=A=>{const n=A.I.ly.length,e=A.aus>0?Math.max(A.I.d[0],A.I.d[n]):Math.min(A.I.d[0],A.I.d[n]);return Math.abs(e-A.f)};
const kern=A=>{const l=A.I.ly[A.I.core];return l[0]+Math.round(l[1]*1000)};
function aufbau(){const o=[];for(const w of C.M.walls){const b=versatz(w);if(!b||Math.abs(b.dl)>=MELD)continue;const lu=unter(w);if(lu.z<-.5)continue;const d=dick(b.A)-dick(b.B);if(Math.abs(d)>=ZU)o.push({w,v:b.v,d,gleich:kern(b.A)===kern(b.B)})}return o}
H.checks.push(()=>{const o=[];try{for(const s of aufbau()){const lv=C.lvOf(s.w.lv),lu=C.lvOf(s.v.lv);
  o.push(['w',`${lv?lv.name:s.w.lv}: Aufbau aussen hat ${s.gleich?'eine':'(auch in der Tragschicht) eine'} andere Stärke als bei der Wand im ${lu?lu.name:s.v.lv}, die Fassade springt ${cmT(s.d)} cm ${s.d>0?'vor':'zurück'}.${s.gleich?'':' Wandtyp rechts von Hand wählen.'}`,s.w.id,'Wärmeschutz'])}}catch(e){console.warn('aufbau',e)}return o});
// Typ der unteren Wand übernehmen, die Tragschicht bleibt stehen; Wände darüber mit dem gleichen Typ gehen mit
function angleichen(id){C.joints();const s=aufbau().find(q=>q.w.id===id);if(!s||!s.gleich)return null;const alt=s.w.type,L=[s.w];
 for(const w of L){const i=C.M.levels.findIndex(l=>l.id===w.lv),l=C.M.levels[i+1];if(l)for(const y of C.M.walls)if(y.lv===l.id&&y.type===alt&&!L.includes(y)){const b=versatz(y);if(b&&b.v===w&&Math.abs(b.dl)<ZU)L.push(y)}}
 for(const w of L){const A=kernAussen(w),p=A.p,na=[A.I.n[0]*A.aus,A.I.n[1]*A.aus];w.type=s.v.type;C.joints();let B=kernAussen(w);if(B&&B.aus!==A.aus){w.type=alt;C.joints();return null}
  const d=dot(sub(p,B.p),na);if(Math.abs(d)>1e-6){w.a=[w.a[0]+na[0]*d,w.a[1]+na[1]*d];w.b=[w.b[0]+na[0]*d,w.b[1]+na[1]*d];C.joints()}}
 C.refitRooms=true;if(C.trennung&&C.trennung.neu)C.trennung.neu();return`Wandaufbau wie bei der Wand darunter: ${(C.WT[s.v.type]||{}).kurz||s.v.type}${L.length>1?' (mit '+(L.length-1)+' darüber)':''}. Die Fassade läuft durch.`}
if(C.hgFix)C.hgFix.push([/Aufbau aussen hat eine andere Stärke/,'Wandaufbau angleichen',c=>angleichen(c[2])]);
C.sockel={liste:sockel,versatz,quer,aufbau,angleichen,buendig};
