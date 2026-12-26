// mod:apmass – Abstandsmasse am Apparat (Christian 26.12.2026: «kann man dies auch mit einem Mass setzen? … dass gleich die Masslinie sieht und ich
// eintragen kann welchen Abstand das WC von der Wand hat. Üblich ist 45cm, minimum 40cm, öfters mal nicht 90°»).
// · Apparat wählen: Masslinie nach beiden Seiten bis Wand, Nachbarapparat oder Glaswand. WC, Bidet und Urinal ab Achse, die übrigen ab Kante.
//   Zahl anklicken und eintippen: der Apparat rückt der Wand entlang, Vorwand und Garnituren gehen mit.
// · Gemessen wird wie in der Prüfung (C.badplatz.seite): der Wand entlang, an der engsten Stelle neben dem Apparat. Gilt darum auch bei schrägen Wänden.
// · WC setzen: rastet 45 cm ab Seitenwand oder Nachbar ein; ist es enger, so weit, dass auf der anderen Seite 40 cm bleiben, sonst mittig. Alt = frei.
// Nur am Bildschirm, wird nicht gedruckt.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,P=C.badplatz;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],r5=v=>Math.round(v*1e5)/1e5;
const BLAU='#0a84ff',ROT='#d9480f',WEIT=3,cm=v=>String(Math.round(v*1000)/10);
const art=e=>e&&e.s&&e.p?C.ausst.art(e)||'':'';
const istApparat=e=>!!e&&!e.ab&&(/^(wc|lv|du|wa)$/.test(art(e))||/^(bidet|urinal)/.test(e.s||''));
const achse=e=>{const X=Z.symXf(e);return sub(X([1,0]),X([0,0]))};
// beide Seiten; ganz weit entfernte nur, wenn es die nächste ist
function masse(e){const r=P.raum(e);if(!r)return[];const Q=[-1,1].map(s=>P.seite(e,s,r)).filter(q=>q&&q.o&&q.g<8),m=Math.min(...Q.map(q=>q.g));return Q.filter(q=>q.g>=.005&&(q.g<=WEIT||q.g===m))}

/* ---------- Masslinien ---------- */
function linien(e,tippbar){let o='';const X=Z.symXf(e),[w,d]=Z.symSize(e),Q=masse(e);if(!Q.length)return o;const W=q=>C.W2S(X(q)),f=v=>v.toFixed(1),ax=P.abAchse(e);
 if(ax){const a=W([w/2,0]),b=W([w/2,d+.06]);o+=`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${BLAU}" stroke-width="1" stroke-dasharray="7 3 1.5 3" pointer-events="none"/>`}
 for(const q of Q){const eng=art(e)==='wc'&&q.g<P.MASS.wc-.005,col=eng?ROT:BLAU,A=W([q.von,q.y]),B=W([q.von+q.s*q.g,q.y]),K=W([q.s<0?0:w,q.y]),v=W([0,1]),n0=W([0,0]),nl=Math.hypot(v[0]-n0[0],v[1]-n0[1])||1,n=[(v[0]-n0[0])/nl,(v[1]-n0[1])/nl];
  // Zahl in der Mitte zwischen Apparat und Hindernis; ist dort kein Platz, vor den Apparat
  const frei=Math.hypot(B[0]-K[0],B[1]-K[1]),t=cm(q.g),bw=t.length*7+12,quer=Math.abs(n[1])>.7?bw:18;let c=mul(add(K,B),.5);if(frei<quer+10)c=add(c,mul(n,(quer===bw?9:bw/2)+8));
  o+=`<g data-apmass="${q.s<0?'l':'r'}"><line x1="${f(A[0])}" y1="${f(A[1])}" x2="${f(B[0])}" y2="${f(B[1])}" stroke="${col}" stroke-width="1.2" pointer-events="none"/>`+
   [A,B].map(p=>`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="2.4" fill="${col}" pointer-events="none"/>`).join('')+
   `<rect x="${f(c[0]-bw/2)}" y="${f(c[1]-9)}" width="${bw}" height="18" rx="4" fill="#fff" stroke="${col}" pointer-events="none"/>`+
   `<text ${tippbar?`data-tx="ab:${e.id}:${q.s<0?'l':'r'}" style="cursor:text"`:'pointer-events="none"'} x="${f(c[0])}" y="${f(c[1]+4)}" text-anchor="middle" font-size="12" fill="${col}" font-family="${C.FONT}">${t}${tippbar?`<title>Abstand ${ax?'ab Achse ':''}bis ${q.o.wand?'Wand':q.o.name}: anklicken und eintippen (cm)${art(e)==='wc'?', üblich 45, mindestens 40':''}</title>`:''}</text></g>`}
 return o}
const plan=()=>C.viewMode==='plan'&&!C.blatt&&!C.printing&&!C.PRINTING;
H.planDraw.push(lv=>{if(!plan()||!P)return'';try{
 if(C.tool==='symbol'){const st=Z.st,pl=st.pl;if(!pl||!pl.wall)return'';const e={id:'~neu',lv,s:st.sym,p:pl.p,rot:pl.rot,mir:st.mir};return istApparat(e)?linien(e,false):''}
 const e=C.sel&&(C.M.symb||[]).find(s=>s.id===C.sel);return e&&e.lv===lv&&istApparat(e)?linien(e,true):''}catch(x){console.warn('apmass',x);return''}});

/* ---------- Eintippen ---------- */
const zahl=t=>{const x=parseFloat(String(t).replace(',','.'));return isFinite(x)?x>=2?x/100:x:NaN};// 45 = 45 cm, 0.45 = 0.45 m
function setzen(e,s,g){const r=P.raum(e),q=r&&P.seite(e,s,r),z=r&&P.seite(e,-s,r);if(!q||!q.o)return'Neben dem Apparat ist nichts, wovon man messen kann.';
 const w=Z.symSize(e)[0],rand=P.abAchse(e)?w/2:0,wo=z&&z.o?(z.o.wand?'der Wand':'«'+z.o.name+'»'):'';
 if(!(g>=rand-1e-6&&g<=20))return rand?`Mindestens ${cm(rand)} cm, sonst steht der Apparat in ${q.o.wand?'der Wand':'«'+q.o.name+'»'} (gemessen ab Achse).`:'Mass nicht erkannt (z.B. 45).';
 const rest=z&&z.o?z.g-(g-q.g):null;if(rest!=null&&rest<rand-.0005)return`Dafür ist kein Platz: bis zu ${wo} auf der anderen Seite bleiben höchstens ${cm(q.g+z.g-rand)} cm.`;
 e.p=add(e.p,mul(achse(e),-s*(g-q.g))).map(r5);C.commit();
 const k=art(e)==='wc'&&Math.min(g,rest==null?9:rest)<P.MASS.wc-.005;
 return`Abstand ${cm(g)} cm${rand?' ab Achse':''} bis ${q.o.wand?'zur Wand':'«'+q.o.name+'»'}${rest!=null?', auf der anderen Seite '+cm(rest)+' cm':''}.${k?' Mindestens 40 cm, üblich 45 cm.':''}`}
C.TXX=C.TXX||{};
C.TXX.ab={get:(id,f)=>{const e=C.findAny(id),r=e&&istApparat(e)&&P.raum(e),q=r&&P.seite(e,f==='l'?-1:1,r);return q&&q.o?cm(q.g):null},
 set:(id,f,t)=>{const e=C.findAny(id);if(!e)return;const g=zahl(t);C.say(isNaN(g)?'Mass nicht erkannt (z.B. 45).':setzen(e,f==='l'?-1:1,g))}};

/* ---------- WC setzen: 45 cm ab Seitenwand ---------- */
let FEST=null;// zuletzt eingerastet {s,g}
function ziel(q,z){const S=P.MASS,ges=z&&z.o?q.g+z.g:9;return ges>=S.wc*2-1e-6?Math.min(S.wcUeblich,ges-S.wc):ges/2}
H.symPlaceNach.push((p,o,res,f)=>{if(!o.ign)FEST=null;if(!f||o.free)return;const e={id:o.ign?o.ign.id:'~neu',lv:C.M.cur,s:o.s,p:res.p,rot:res.rot,mir:!!o.mir,w:o.w,d:o.d};if(art(e)!=='wc')return;
 const r=P.raum(e);if(!r)return;let [q,z]=[-1,1].map(s=>P.seite(e,s,r));if(!q||!z)return;if(z.g<q.g)[q,z]=[z,q];if(!q.o)return;
 const g=ziel(q,z),dl=g-q.g,tol=10/C.pv.s;if(o.ign?Math.abs(dl)>tol:dl<-tol*1.5)return;// neu gesetzt: nie näher als 45; beim Ziehen nur einrasten
 res.p=add(res.p,mul(achse(e),-q.s*dl)).map(r5);res.lab='an Wand · '+cm(g)+' cm ab Achse';if(!o.ign)FEST={s:q.s,g}});
// die Vorwand schiebt das WC in den Raum: neben einer schrägen Wand stimmt das Mass erst danach
function nachSetzen(e){const F=FEST;FEST=null;if(!F||art(e)!=='wc')return;const r=P.raum(e),q=r&&P.seite(e,F.s,r);if(!q||!q.o)return;const dl=F.g-q.g;if(Math.abs(dl)>1e-4&&Math.abs(dl)<.1)e.p=add(e.p,mul(achse(e),-F.s*dl)).map(r5)}
C.apmass={masse,setzen,nachSetzen};
