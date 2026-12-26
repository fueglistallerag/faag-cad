// mod:raumeinheit – Raum als Einheit (Christian 22.12.2026: «Wenn ich die seitliche Wand verschiebe, steht die auf einmal über der Dusche
// und ich komme nicht mal eine Fehlermeldung über. Es gibt einen Raum. Und wenn ich den Raum verändere, verändert sich auch das, was drinnen ist.»
// und «Beim Wand schieben geht auch im Schlafzimmer, wenn es steht, eng wird im Bett»).
// · Jedes Symbol (Apparat, Möbel) merkt sich die Wände, an denen es steht oder nahe steht (bis 30 cm): die Wand, an der es hängt,
//   führt mod/schieben6 nach; hier kommen die Seitenwände dazu (Dusche in der Ecke, WC neben der Trennwand, Bett an der Wand).
// · Wird eine solche Wand verschoben, rückt das Symbol mit, der Abstand bleibt genau gleich – auch bei schrägen Wänden.
// · Hängt ein Apparat an einer Wand, rückt er nur dieser Wand entlang (bleibt an ihr).
// · Passt es danach nicht mehr (steht in einer Wand), bleibt es stehen und eine Meldung nennt es; die Prüfung zeigt es am Element.
// · Von Hand verschoben oder gedreht: die Bindung wird neu gemerkt. Reihen (Küche, Einbauschrank mit Enden) führt mod/reihe.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],r9=v=>Math.round(v*1e9)/1e9;
const NAH=.30,EPS=1e-6;
const NAME={wc:'WC',lavabo:'Lavabo',dusche:'Dusche',wanne:'Badewanne',bett:'Bett',bett2:'Bett',schrank:'Schrank'};
const nm=s=>NAME[s.s]||(C.SYMB&&C.SYMB.SYM[s.s]&&C.SYMB.SYM[s.s].n)||'Element';
function ecken(s){try{const [w,d]=C.SYMB.symSize(s),f=C.SYMB.symXf(s);return[[0,0],[w,0],[w,d],[0,d]].map(f)}catch(e){return null}}
function achse(w){const u0=sub(w.b,w.a),L=Math.hypot(u0[0],u0[1]);if(L<EPS)return null;const u=mul(u0,1/L);return{u,n:[-u[1],u[0]],L,t:(C.tw?C.tw(w):.15)/2}}
// Abstand des Umrisses zur zugewandten Wandfläche (negativ = steckt drin); null, wenn das Symbol nicht neben der Wand liegt
function spalt(w,E,sd0){const A=achse(w);if(!A)return null;const c=mul(E.reduce((p,q)=>add(p,q),[0,0]),1/E.length);const sd=sd0||Math.sign(dot(sub(c,w.a),A.n))||1;
 const ts=E.map(q=>dot(sub(q,w.a),A.u));if(Math.max(...ts)<.02||Math.min(...ts)>A.L-.02)return null;// längs nicht neben der Wand
 const g=Math.min(...E.map(q=>dot(sub(q,w.a),A.n)*sd))-A.t;return{g,n:mul(A.n,sd),u:A.u,sd}}
const wandSnap=w=>[w.a[0],w.a[1],w.b[0],w.b[1],C.tw?C.tw(w):0].map(v=>+v.toFixed(9)).join(',');
function binden(s){const E=ecken(s);if(!E)return;const prim=s.wb&&s.wb.w;const P=prim&&C.M.walls.find(w=>w.id===prim),PA=P&&achse(P);const L=[];
 const cand=[];for(const w of C.M.walls){if(w.lv!==s.lv||w.id===prim||w.vw)continue;const r=spalt(w,E);if(!r||r.g<-.06||r.g>NAH)continue;/* Apparate stecken beim Setzen oft 1–3 cm in der Wand */
  if(PA&&Math.abs(dot(r.n,PA.n))>.5)continue;/* parallel zur Wand, an der es hängt: die führt schieben6 */cand.push({w,g:r.g,n:r.n,sd:r.sd})}
 cand.sort((a,b)=>a.g-b.g);for(const c of cand){if(L.some(l=>Math.abs(dot(l.n,c.n))>.5))continue;L.push(c);if(L.length>=(PA?1:2))break}
 s.wz={p:s.p.slice(),r:s.rot||0,k:L.map(c=>({w:c.w.id,g:r9(c.g),sd:c.sd,z:wandSnap(c.w)}))};if(!L.length&&!PA)delete s.wz}
// Steckt der Umriss (1 cm kleiner) in einer Wand? Trennachsen für zwei konvexe Vierecke
function proj(P,ax){let a=Infinity,b=-Infinity;for(const q of P){const v=dot(q,ax);if(v<a)a=v;if(v>b)b=v}return[a,b]}
function kreuzt(P,Q){for(const R of [P,Q])for(let i=0;i<R.length;i++){const e=sub(R[(i+1)%R.length],R[i]),ax=[-e[1],e[0]],l=Math.hypot(ax[0],ax[1]);if(l<EPS)continue;const n=mul(ax,1/l);
  const [a1,b1]=proj(P,n),[a2,b2]=proj(Q,n);if(b1<=a2+.01||b2<=a1+.01)return false}return true}
function wandKoerper(w){const A=achse(w);if(!A)return null;const o=mul(A.n,A.t);return[add(w.a,o),add(w.b,o),sub(w.b,o),sub(w.a,o)]}
function inWand(s){const E=ecken(s);if(!E)return null;const vw=new Set(C.M.walls.filter(w=>w.vw).map(w=>w.id));if(s.wz)for(const k of s.wz.k)vw.add(k.w);/* an diesen Wänden hält es den gemerkten Abstand */
 for(const w of C.M.walls){if(w.lv!==s.lv||(s.wb&&w.id===s.wb.w)||vw.has(w.id)||w.h&&w.h<.95)continue;const K=wandKoerper(w);if(K&&kreuzt(E,K))return w}return null}
let MELD=[];
function nachfuehren(){const M=C.M;if(!M||!M.symb||!M.symb.length)return;MELD=[];
 for(const s of M.symb){if(!s||!s.p||s.lv==null||(s.wb&&s.wb.e)||s.ein/* mod:wandmoebel */||s.sch/* mod:liftschacht */)continue;
  const z=s.wz;if(!z||z.r!==(s.rot||0)){binden(s);continue}
  const PW=s.wb&&M.walls.find(w=>w.id===s.wb.w),PA=PW&&achse(PW);
  const geaendert=z.k.some(k=>{const w=M.walls.find(x=>x.id===k.w);return !w||wandSnap(w)!==k.z});
  const dp=sub(s.p,z.p),weg=Math.hypot(dp[0],dp[1])>EPS;
  // verschoben, ohne dass eine Seitenwand sich bewegt hat: von Hand (neu merken) – ausser es rückte nur mit seiner Wand (senkrecht zu ihr)
  const hand=weg&&!geaendert&&!(PA&&Math.abs(dot(dp,PA.u))<EPS);
  if(hand){binden(s);continue}
  let bewegt=false;
  for(const k of z.k){const w=M.walls.find(x=>x.id===k.w);if(!w||wandSnap(w)===k.z)continue;const E=ecken(s),r=E&&spalt(w,E,k.sd);if(!r){continue}
   const d=r.g-k.g;if(Math.abs(d)<EPS){k.z=wandSnap(w);continue}
   // zurück auf den alten Abstand: am Apparat der Wand entlang, an der er hängt; sonst senkrecht zur Seitenwand
   let v=mul(r.n,-d);if(PA){const c=dot(PA.u,r.n);if(Math.abs(c)<.2)continue;v=mul(PA.u,-d/c)}
   const alt=s.p.slice();s.p=add(s.p,v).map(r9);if(s.wb&&s.wb.p&&Math.abs(s.wb.p[0]-alt[0])<EPS&&Math.abs(s.wb.p[1]-alt[1])<EPS)s.wb.p=s.p.slice();k.z=wandSnap(w);bewegt=true}
  s.wz.p=s.p.slice();s.wz.r=s.rot||0;
  if(bewegt){const w=inWand(s),o=!w&&anElement(s);if(w)MELD.push(nm(s)+' steht jetzt in der Wand '+(w.nr||w.id)+' – zu wenig Platz, bitte prüfen.');else if(o)MELD.push(nm(s)+' stösst jetzt an '+nm(o)+' – zu eng, bitte prüfen.')}}
 if(MELD.length){const t=MELD.join(' ');setTimeout(()=>{const a=document.querySelector('#ans .txt'),w=a&&/^Achtung/.test(a.textContent.trim())&&!/bitte prüfen\.$/.test(a.textContent.trim())?a.textContent.trim()+' · ':'';C.say(w+'Achtung: '+t)},0)}}
H.vorCommit.push(()=>{try{nachfuehren()}catch(e){console.warn('raumeinheit',e)}});
// Prüfung: was in einer Wand steht, als Fehler am Element
H.checks.push(()=>{const out=[];for(const s of C.M.symb||[]){if(!s||s.lv!==C.M.cur||!s.wz||C.wandmoebel&&C.wandmoebel.ragt(s)/* mod:wandmoebel meldet es mit «Beheben» */)continue;const w=inWand(s);if(w)out.push(['f',nm(s)+' steht in der Wand '+(w.nr||w.id)+' (zu wenig Platz)',s.id])}return out});
// stösst an ein anderes Element (Bett, WC …)?
function anElement(s){const E=ecken(s);if(!E)return null;for(const o of C.M.symb||[]){if(!o||o===s||o.lv!==s.lv||!o.p)continue;const F=ecken(o);if(F&&kreuzt(E,F))return o}return null}
C.raumeinheit={binden,nachfuehren,inWand,spalt,get meld(){return MELD}};
