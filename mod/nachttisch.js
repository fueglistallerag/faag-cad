// mod:nachttisch – Nachttische neben dem Doppelbett (Christian 26.12.2026: «Neben dem Bett könnten wir noch zwei 35x35cm grosse Nachttische setzen»)
// · Ein neu gesetztes Doppelbett (160, 180) bekommt links und rechts des Kopfendes je einen Nachttisch 35/35, wo er Platz hat: ganz im Raum,
//   nicht in einer Wand, nicht im Türaufschlag, nicht auf einem anderen Möbel. 5 cm Abstand zum Bett, wenn es eng ist ohne Abstand.
// · Es sind gewöhnliche Möbel aus der Bibliothek (n.bt = Bett, n.bs = Seite, n.btp = Lage daneben): einzeln anwählen, Entf lässt ihn weg.
// · Bett ziehen, drehen, spiegeln, löschen, kopieren: sie gehen mit. Hat einer am neuen Ort keinen Platz, fällt er weg und kommt wieder, sobald
//   das Bett an einem Ort mit Platz steht. Von Hand weggezogen: gehört nicht mehr zum Bett und bleibt, wo er ist.
// · Bestehende Betten bleiben, wie sie sind: Bett anwählen (oder Rechtsklick) › Nachttisch je Seite, oder «Bei allen Doppelbetten».
// e.nt am Bett: {id (dieses Bett, nach dem Kopieren anders), k (Lage), s:{'-1','1'}} mit 1 = steht, 0 = weggelassen, 2 = kein Platz
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
H.vorCommit=H.vorCommit||[];H.symGesetzt=H.symGesetzt||[];H.ctx=H.ctx||[];H.propsAdd=H.propsAdd||[];
const M0=.35,LUFT=.05,EPS=1e-5,SEITEN=[-1,1];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],mitte=P=>[P.reduce((s,q)=>s+q[0],0)/P.length,P.reduce((s,q)=>s+q[1],0)/P.length];
const doppel=e=>!!e&&/^bett(160|180)$/.test(e.s||'')&&!!e.p&&e.lv!=null;
const symb=()=>C.M.symb||[],box=e=>Z.geoS(e).box;
const lage=e=>JSON.stringify([e.lv,...e.p.map(v=>+v.toFixed(5)),+(e.rot||0).toFixed(3),!!e.mir,e.s]);
const von=(b,s)=>symb().find(n=>n.bt===b.id&&n.bs===s);
// zwei konvexe Umrisse überdecken sich um mehr als tol (Trennachsen)
function deckt(P,Q,tol=.01){for(const R of [P,Q])for(let i=0;i<R.length;i++){const a=sub(R[(i+1)%R.length],R[i]),l=Math.hypot(...a);if(l<1e-6)continue;const n=[-a[1]/l,a[0]/l],p=P.map(q=>dot(q,n)),q=Q.map(x=>dot(x,n));
  if(Math.max(...p)<=Math.min(...q)+tol||Math.max(...q)<=Math.min(...p)+tol)return false}return true}
const ort=(b,s,n,luft)=>{const [w]=Z.symSize(b),nw=n&&+n.w||M0,nd=n&&+n.d||M0;return Z.symXf(b)([s<0?-luft-nw/2:w+luft+nw/2,nd/2])};
const eintrag=(b,s,n,luft)=>({s:'nachttisch',p:ort(b,s,n,luft),rot:b.rot||0,mir:!!b.mir,w:n&&+n.w||M0,d:n&&+n.d||M0});
// Raum und Wände; ganz = auch Möbel und Türen (nur wenn das Bett neu steht)
function frei(b,x,ganz){const P=box(x),m=mitte(P),r=C.M.rooms.find(r=>r.lv===b.lv&&r.poly&&C.inPoly(mitte(box(b)),r.poly));
 if(r&&!P.every(q=>C.inPoly([q[0]+(m[0]-q[0])*.06,q[1]+(m[1]-q[1])*.06],r.poly)))return false;
 for(const w of C.M.walls){if(w.lv!==b.lv)continue;const I=C.infC.get(w.id)||C.info(w);if(Math.min(...P.map(q=>Math.abs(dot(sub(q,I.a),I.n))))>I.T+M0)continue;let zu=false;C.wallPieces(w,(i,Q)=>{if(Q&&Q.length>2&&deckt(P,Q))zu=true},{ganz:true});if(zu)return false}
 if(!ganz)return true;
 for(const s of symb()){if(s===b||s.bt===b.id||s.lv!==b.lv||!s.p||s.ab)continue;const S=Z.SYM[s.s];if(!S||S.el||!/^(Möbel|Küche|Sanitär|Haustechnik)$/.test(S.g))continue;const Q=box(s);if(Q&&deckt(P,Q))return false}
 for(const o of C.M.open){if(o.kind!=='tuer'||o.art||o.ea==='garage')continue;const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==b.lv)continue;const T=C.aufschlag.swingPts(o,w);if(T&&T.some(p=>C.inPoly(p,P)))return false}
 return true}
function platz(b,s,n,ganz){for(const l of [LUFT,0]){const x=eintrag(b,s,n,l);if(frei(b,x,ganz))return x}return null}
const steht=(n,x)=>{n.p=x.p;n.rot=x.rot;n.mir=x.mir;n.btp=[...x.p,x.rot]};
const los=n=>{delete n.bt;delete n.bs;delete n.btp};
// C.nid kennt nur Gespeichertes, das Bett dieses Schritts ist es noch nicht
const frisch=()=>'ZS'+Math.max(+C.nid('ZS').slice(2),...symb().map(e=>/^ZS\d+$/.test(e.id)?+e.id.slice(2)+1:0));
const weg=n=>{const i=symb().indexOf(n);if(i>=0)symb().splice(i,1)};
function dazu(b,s){let n=von(b,s);const x=platz(b,s,n,true);if(!x)return false;
 if(!n){n={id:frisch(),lv:b.lv,s:'nachttisch',w:M0,d:M0,bt:b.id,bs:s};if(b.ph!==undefined)n.ph=b.ph;symb().splice(symb().indexOf(b),0,n)/* vor dem Bett: das Bett bleibt das zuletzt gesetzte Element */}
 steht(n,x);return true}
const neu=b=>{b.nt={id:b.id,k:'',s:{'-1':2,'1':2}}};
// vor allen anderen: von Hand verschobene lösen, Kopien ihrem Bett zuordnen
function vorn(){const B=new Map(symb().filter(doppel).map(b=>[b.id,b]));
 for(const b of B.values())if(b.nt&&b.nt.id!==b.id){const alt=b.nt;b.nt={id:b.id,k:lage(b),s:{...alt.s}};// Kopie des Betts: mitkopierte Nachttische gehören zu ihr
  for(const s of SEITEN){const O=[LUFT,0];const n=symb().find(n=>n.bt===alt.id&&n.bs===s&&n.lv===b.lv&&O.some(l=>Math.hypot(...sub(n.p,ort(b,s,n,l)))<.01));if(n)n.bt=b.id;else if(alt.s[s])b.nt.s[s]=2,b.nt.k=''}}
 for(const n of [...symb()]){if(!n.bt)continue;const b=B.get(n.bt);
  if(!b){if(symb().some(e=>e.id===n.bt)||n.s!=='nachttisch')los(n);else weg(n);continue}/* Bett gelöscht: Nachttisch auch */
  if(n.s!=='nachttisch'||n.lv!==b.lv||!b.nt){los(n);continue}
  const t=n.btp||[...n.p,n.rot||0],bew=Math.hypot(n.p[0]-t[0],n.p[1]-t[1])>EPS||Math.abs((n.rot||0)-t[2])>.01;
  if(bew&&b.nt.k===lage(b)){b.nt.s[n.bs]=0;los(n)}}
 for(const b of B.values())if(b.nt)for(const s of SEITEN)if(b.nt.s[s]===1&&!von(b,s))b.nt.s[s]=0}/* einzeln gelöscht */
// nach allen anderen: neben das Bett stellen
function hinten(){const B=symb().filter(e=>doppel(e)&&e.nt);if(!B.length)return;C.joints();
 for(const b of B){const k=lage(b),neuerOrt=k!==b.nt.k;
  for(const s of SEITEN){const z=b.nt.s[s],n=von(b,s);if(z===0)continue;
   if(neuerOrt){if(dazu(b,s))b.nt.s[s]=1;else{if(n)weg(n);b.nt.s[s]=2}}
   else if(n){const x=platz(b,s,n,false);if(x)steht(n,x);else{weg(n);b.nt.s[s]=2}}
   const m=von(b,s);if(m){if(b.ph!==undefined)m.ph=b.ph;if(b.ab)m.ab=b.ab;else delete m.ab}}
  b.nt.k=k}}
const sicher=f=>()=>{try{f()}catch(e){console.warn('nachttisch',e)}},V=sicher(vorn),N=sicher(hinten);
const reihen=()=>{const L=H.vorCommit;for(const f of [V,N]){const i=L.indexOf(f);if(i>=0)L.splice(i,1)}L.unshift(V);L.push(N)};
reihen();H.start.push(reihen);
H.symGesetzt.push(e=>{if(doppel(e))neu(e);return''});
// Ziehen am Bett (mod/zeichnen2d.js): die Nachttische fahren mit
function zug(b){if(!doppel(b)||!b.nt)return;for(const s of SEITEN){const n=von(b,s);if(n)steht(n,eintrag(b,s,n,LUFT))}}

/* ---------- Eigenschaften und Rechtsklick ---------- */
// Seite, wie man sie im Plan sieht
function seite(b,s){const d=sub(ort(b,s,null,LUFT),ort(b,-s,null,LUFT));return Math.abs(d[0])>=Math.abs(d[1])?(d[0]<0?'links':'rechts'):(d[1]>0?'oben':'unten')}
const geordnet=b=>[...SEITEN].sort((a,c)=>['links','oben','rechts','unten'].indexOf(seite(b,a))-['links','oben','rechts','unten'].indexOf(seite(b,c)));
const da=(b,s)=>!!von(b,s);
function setze(L,an){let gut=0,eng=0;C.joints();for(const [b,s] of L){if(!b.nt){b.nt={id:b.id,k:lage(b),s:{'-1':0,'1':0}}}
  if(!an){const n=von(b,s);if(n)weg(n);b.nt.s[s]=0;gut++;continue}
  if(da(b,s))continue;if(dazu(b,s)){b.nt.s[s]=1;gut++}else{b.nt.s[s]=2;eng++}}
 C.commit();C.renderProps();return{gut,eng}}
function um(b,s){const an=!da(b,s),w=seite(b,s),r=setze([[b,s]],an);C.say(!an?`Nachttisch ${w} weggelassen.`:r.eng?`Kein Platz für einen Nachttisch ${w}.`:`Nachttisch 35/35 ${w} gesetzt.`)}
const fehlend=()=>symb().filter(b=>doppel(b)&&!b.nt&&!b.ab).flatMap(b=>SEITEN.map(s=>[b,s]));
function alle(){const L=fehlend(),r=setze(L,true);C.say(`${r.gut} Nachttische gesetzt.${r.eng?` An ${r.eng} Stellen fehlt der Platz.`:''}`)}
H.propsAdd.push((el,id)=>{if(!doppel(el))return'';const n=fehlend().length/2;
 return`<p class="sub" style="margin:8px 0 3px"><b>Nachttische</b> 35/35</p><div class="btns">${geordnet(el).map(s=>`<button class="ib${da(el,s)?' on':''}" aria-pressed="${da(el,s)}" data-ntisch="${s}">${seite(el,s)}</button>`).join('')}</div>`+(n>1||n&&el.nt?`<div class="btns"><button class="ib" data-ntisch="alle">Bei allen Doppelbetten</button></div>`:'')});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ntisch]');if(!b)return;const el=C.sel&&C.findAny(C.sel);if(!doppel(el))return;ev.stopPropagation();if(b.dataset.ntisch==='alle')alle();else um(el,+b.dataset.ntisch)},true);
H.ctx.push(el=>doppel(el)?geordnet(el).map(s=>({t:`Nachttisch ${seite(el,s)} ${da(el,s)?'weglassen':'setzen'}`,f:()=>um(el,s)})):[]);
C.nachttisch={zug,von,setze,alle,doppel,nachfuehren:()=>{V();N()}};
