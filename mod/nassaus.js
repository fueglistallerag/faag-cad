// mod:nassaus – Ausstattung der Nasszelle als echte Objekte am Apparat (Christian 24.12.2026: «es müssen die Ansichten mit den WCs
// und Duscharmaturen, Spiegelschrank, Waschtisch und so auch ersichtlich sein»).
//  · s.ausst = [{k,x,z,w,h,d}] am Sanitärsymbol: x Achse ab Mitte des Apparats, z Unterkante ab OK fertig Boden, in m. s.ok = Oberkante Apparat.
//    Sie gehen mit dem Apparat mit und stehen gleich im Grundriss (ab 1:50), im Nasszellenplan, im 3D und in der Apparateliste.
//  · Neu gesetzte Apparate bekommen sie von selbst, bestehende erst auf «Ausstattung ergänzen» (Blatt, Ansicht oder Rechtsklick auf den Raum).
//    Fehlt s.ausst, wurde nie etwas ergänzt (geschieht auch beim Erstellen und Nachführen des Nasszellenblatts, Christian 25.12.2026);
//    fehlt ein Teil in der Liste, ist es bewusst weggelassen. s.auv = Stand der Liste (2 = mit WC-Bürste).
//  · Duschrinne: gehört zur Dusche, s.ri = {v,ab,l,x} nur bei Abweichung. Ohne Angabe liegt sie direkt an der (Vor-)Wand und reicht von Wand zu
//    Wand bzw. bis zum Glas (Christian 25.12.2026). Annahme ohne Vorlage: WC-Bürste an der Wand, OK 48, 30 cm neben der Achse.
//  · Masse und Höhen aus den Büroplänen: Waschtisch OK 90, Unterbau 49 hoch darunter, Spiegelschrank UK 1.17 / 74.5 hoch / 12 tief,
//    WC OK 43, Papierhalter OK 75 und 30 cm neben der Achse, Betätigungsplatte 24.6/16.4 mit UK 84, Duscharmatur 1.17.
//    Duschtuchhalter OK 1.80, Handtuchhalter OK 1.00, 80 oder 60 cm nach Platz (Christian 24.12.2026) an der nächsten freien Wand; ohne freie Wand
//    Handtuchhalter 40 cm seitlich am Unterbau auf 76 wie 597. Automatisch gesetzte Halter suchen sich neu, wenn der Platz nicht mehr passt.
//    Raum ohne Dusche und Wanne (Christian 26.12.2026: «im kleinen WC … nur eine kleine Stange oder ein Haken»): Handtuchhalter 40 cm seitlich am
//    Unterbau wie im Gäste-WC 597-33Z, sonst 40/30 cm an der Wand beim Lavabo, sonst ein Handtuchhaken neben dem Waschtisch wie 617.
//    Mit Dusche oder Wanne genügt eine Stange je Raum (Christian 26.12.2026: «eine Stange würde reichen»): der Duschtuchhalter, nahe der Dusche und
//    frei von Türflügel, Öffnungen und Apparaten, sonst keiner. Handtuchhalter dort nur auf Wunsch (Häkchen).
//    Am Halter umstellbar: t.va = lang | kurz | haken (leer = nach Raum); t.hk = 1 ist ein Haken.
//    Annahme ohne Vorlage: Wannenarmatur 78. Vor einem Fenster oder ohne Platz wird ein Teil nicht gesetzt.
//  · Produkte aus der Apparateliste (mod/sanitas.js) am Apparat geben ihre Masse vor und werden nicht doppelt gezeichnet.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],r4=v=>Math.round(v*1e4)/1e4,cm=v=>String(Math.round(v*1000)/10),esc=s=>C.esc(String(s??''));
const art=s=>s&&s.s&&s.s!=='trog'&&!/^urinal/.test(s.s)?C.raumname.art(s):'';
const NAME={druck:'Betätigungsplatte',papier:'Papierhalter',buerste:'WC-Bürste',rinne:'Duschrinne',arm:'Armatur',unter:'Unterbau',spiegel:'Spiegelschrank',hand:'Handtuchhalter',stange:'Duschtuchhalter'};
const name=(e,k)=>(e.ausst||[]).some(t=>t.k===k&&t.hk)?(k==='hand'?'Handtuchhaken':'Duschtuchhaken'):k==='arm'&&art(e)==='du'?'Duscharmatur':k==='arm'&&art(e)==='wa'?'Wannenarmatur':NAME[k];
const MOEGL={wc:['druck','papier','buerste'],lv:['arm','unter','spiegel','hand'],du:['arm','stange'],wa:['arm','stange']};
const moegl=e=>(MOEGL[art(e)]||[]).filter(k=>!(k==='druck'&&e.s==='wcsk'));
const OK={wc:.43,lv:.90},LH=.095;// Höhe Waschtisch
const becken=e=>e.s==='lavabo2'?2:1;
const gross=e=>Z.symSize(e);
// Oberkante und Höhe des Apparats: ohne Ausstattung wie bisher aus der Bibliothek
function mass(e){const a=art(e);if(a==='lv')return e.ok?{ok:e.ok,h:LH}:{ok:.85,h:.13};if(a==='wc')return{ok:e.ok||.42};return{}}
function std(e,k){const [w,d]=gross(e),ok=e.ok||OK[art(e)]||0;switch(k){
 case'druck':return{k,x:0,z:.836,w:.246,h:.164,d:.012};
 case'papier':return{k,x:.30,z:.63,w:.13,h:.12,d:.04};
 case'buerste':return{k,x:-.30,z:.10,w:.09,h:.38,d:.11};
 case'unter':return{k,x:0,z:r4(ok-LH-.49),w:r4(Math.max(.2,w-.04)),h:.49,d:r4(d-.025)};
 case'spiegel':return{k,x:0,z:1.17,w:r4(w),h:.745,d:.12};
 case'arm':if(art(e)==='lv')return{k,x:0,z:ok,w:.04,h:.13,d:.17};if(art(e)==='wa')return{k,x:r4(Math.min(.05,d*.07)+Math.min(.13,w*.08)-w/2),z:.78,w:.30,h:.05,d:.18};return{k,x:0,z:1.17,w:.30,h:1.05,d:.46}}}
// Fläche vor dem Mauerwerk, an der die Teile hängen: lokales y; dazu Lage auf der Wand
function wand(e){const V=C.vorwandstd,v=V.vorwandVon(e);if(v)return{F:v.F,y:Math.max(0,v.v.vw.d-v.L.hb),v:v.v};const h=V.wandHinter(e);if(!h)return null;return{F:h.F,y:Math.max(e.s==='wc'?.15:0,-h.L.hb)}}
const PRODK={arm:/^(showerpipe|armatur)$/,spiegel:/^spiegel$/,unter:/^moebel$/};
function produkt(e,k){const S=C.sanitas;if(!S||!PRODK[k])return null;for(const i of e.app||[]){const P=S.prod(i);if(P&&PRODK[k].test(P.typ))return P}return null}
// Teile mit den Massen des Produkts, wenn eines am Apparat hängt
function teile(e){if(!e||!e.ausst||!moegl(e).length)return[];return e.ausst.map(t=>{const P=produkt(e,t.k);if(!P||t.k==='arm')return t;return{...t,w:P.w||t.w,h:P.h||t.h,d:P.d||t.d,z:P.uk!=null?P.uk:t.z}})}
const hatProdukt=(e,P)=>!!(e.ausst&&e.ausst.some(t=>{const q=produkt(e,t.k);return q&&q.id===P.id}));

/* ---------- Handtuch- und Duschtuchhalter: Lage frei an einer Wand des Raums ---------- */
// t = {k,x,y,r,z,w,h,d}: Mitte auf der Wandfläche und Richtung (Grad), lokal zum Apparat; z UK, h Höhe der Stange
const HALT={hand:.98,stange:1.78},stg=t=>t.k==='hand'||t.k==='stange',istHalt=t=>stg(t)||t.r!=null,/* Papierhalter, Bürste, Armatur an einer anderen Wand des Raums: gleiche Lage {x,y,r} wie Halter */DG=Math.PI/180;
const raum=e=>C.M.rooms.find(r=>r.lv===e.lv&&C.inPoly(e.p,r.vwBase||r.poly));
// Punkt [entlang, vor der Wand] → Welt
function hX(e,t){const X=Z.symXf(e),c=Math.cos(t.r*DG),s=Math.sin(t.r*DG);return([a,b])=>X([t.x+a*c-b*s,t.y+a*s+b*c])}
const rechteck=(e,t,tief)=>{const X=hX(e,t);return[[-t.w/2,.004],[t.w/2,.004],[t.w/2,tief||t.d],[-t.w/2,tief||t.d]].map(X)};
const nr=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l]};
function deckt(P,Q,sp=.005){for(const R of [P,Q])for(let i=0;i<R.length;i++){const e=sub(R[(i+1)%R.length],R[i]),u=nr([e[1],-e[0]]),p=P.map(c=>dot(c,u)),q=Q.map(c=>dot(c,u));if(Math.min(Math.max(...p),Math.max(...q))-Math.max(Math.min(...p),Math.min(...q))<sp)return false}return true}
function oeffn(lv){return C.M.open.flatMap(o=>{const w=C.M.walls.find(q=>q.id===o.wall);if(!w||w.lv!==lv||w.ab||o.ab)return[];const I=C.infC.get(w.id)||C.info(w),D=[Math.min(...I.d)-.12,Math.max(...I.d)+.12],q=(s,d)=>C.pt(I,s,d),a=o.t-o.w/2,b=o.t+o.w/2,sg=o.swing==='out'?-1:1,f=sg>0?I.d[0]:I.d[I.ly.length];
 return[{z0:o.sill||0,z1:(o.sill||0)+o.h,P:[q(a-.04,D[0]),q(b+.04,D[0]),q(b+.04,D[1]),q(a-.04,D[1])],S:o.kind==='tuer'&&!o.art?[q(a,f),q(b,f),q(b,f+sg*o.w),q(a,f+sg*o.w)]:null}]})}
// '' frei, sonst Grund; tuer = nur im Bereich des Türflügels
function haltFrei(e,t,O,tief=.12){const R=rechteck(e,t,tief);for(const o of O)if(t.z<o.z1&&t.z+t.h>o.z0&&deckt(R,o.P))return'zu';for(const s of C.M.symb||[]){if(s.lv!==e.lv||!s.p||s.ab||(t.seite||!stg(t))&&s===e)continue;const b=Z.geoS(s).box;if(b&&deckt(R,b))return'zu';for(const q of s.ausst||[])if(q!==t&&istHalt(q)&&!(s===e&&q.k===t.k)&&Math.abs(q.z-t.z)<.5&&deckt(R,rechteck(s,q,.12)))return'zu'}
 return O.some(o=>o.S&&t.z<o.z1&&deckt(R,o.S))?'tuer':''}
const kanten=r=>C.z20.kanten(C.z20.sauber(r.poly));
function lokal(e){const X=Z.symXf(e),o=X([0,0]),ax=sub(X([1,0]),o),ay=sub(X([0,1]),o);return p=>{const d=sub(p,o);return[dot(d,ax),dot(d,ay)]}}
// 55 cm davor frei von Apparaten und im Raum, sonst kommt man nicht hin
function zugang(e,t,r){const R=rechteck(e,t,.55),m=hX(e,t)([0,.5]);return C.inPoly(m,r.poly)&&!(C.M.symb||[]).some(s=>{if(s.lv!==e.lv||!s.p||s.ab)return false;const b=Z.geoS(s).box;return b&&deckt(R,b,.03)})}
// bester Platz je Wand, der nächste zuerst
function haltOrte(e,k,B=[.8,.6],z=HALT[k],M={}){const r=raum(e);if(!r)return[];C.joints();const O=oeffn(e.lv),K=kanten(r),L=lokal(e),[w,d]=gross(e),o=[];
 K.forEach((q,i)=>{const st=C.z20.stapel(e.lv,[(q.a[0]+q.b[0])/2,(q.a[1]+q.b[1])/2],q.d)[0];if(!st||C.wandTief(st[2])&&st[2].h<z+.1)return;let best=null;
  for(const W of B){for(let s=W/2+.05;s<=q.L-W/2-.05+1e-6;s+=.05){const p=[q.a[0]+q.u[0]*s,q.a[1]+q.u[1]*s],l=L(p),n=L([p[0]-q.d[0],p[1]-q.d[1]]),v=sub(n,l),t={k,x:r4(l[0]),y:r4(l[1]),r:Math.round(Math.atan2(-v[0],v[1])/DG*1e3)/1e3,z,w:W,h:.02,d:.07,...M},f=haltFrei(e,t,O);if(f==='zu')continue;
   const P=[-W/2,0,W/2].map(a=>[l[0]+a*Math.cos(t.r*DG),l[1]+a*Math.sin(t.r*DG)]),ab=Math.min(...P.map(([x,y])=>Math.hypot(Math.max(-x,0,x-w),Math.max(-y,0,y-d)))),pt=ab+(f?1.5:0)+(zugang(e,t,r)?0:1.5)+(W<B[0]-.05?.35:0);if(!best||pt<best.pt-1e-6)best={pt,ab,t,i,f}}}
  if(best)o.push(best)});
 return o.sort((a,b)=>a.pt-b.pt)}
// seitlich am Unterbau, zuerst die Seite mit 20 cm Platz für die Hand
function haltSeite(e){const [w,d]=gross(e),b=d>=.4?.4:d>=.3?.3:0,O=oeffn(e.lv),r=raum(e);if(!r||!b||e.ausst&&!e.ausst.some(t=>t.k==='unter'))return null;
 const T=[1,-1].map(s=>({k:'hand',x:s>0?r4(w):0,y:r4(d/2),r:s>0?-90:90,z:.74,w:b,h:.02,d:.06,seite:1})).filter(t=>rechteck(e,t,.12).every(p=>C.inPoly(p,r.poly))&&haltFrei(e,t,O)!=='zu');
 return T.find(t=>rechteck(e,t,.2).every(p=>C.inPoly(p,r.poly))&&haltFrei(e,t,O,.2)!=='zu')||T[0]||null}
// Haken: Handtuch neben dem Waschtisch auf 85 (617 WG3-037), Duschtuch wie die Stange
const HAKEN={hk:1,w:.04,h:.05,d:.034},HZ={hand:.825,stange:1.75};
function haken(e,k){const W=wand(e),[w]=gross(e),r=raum(e);if(k==='hand'&&W&&r){const O=oeffn(e.lv);for(const x of [w+.06,-.06]){const t={k,x:r4(x),y:r4(W.y),r:0,z:HZ.hand,...HAKEN};if(anWand(r,hX(e,t),t.w)&&haltFrei(e,t,O)!=='zu')return t}}
 const A=haltOrte(e,k,[HAKEN.w],HZ[k],HAKEN);return A[0]?A[0].t:null}
// Dusche oder Wanne im Raum? Nur dann gehört eine lange Stange hinein
const imRaum=r=>(C.M.symb||[]).filter(s=>s.lv===r.lv&&s.p&&!s.ab&&C.inPoly(s.p,r.vwBase||r.poly)),zumBaden=e=>{const r=raum(e);return!r||imRaum(r).some(s=>/^(du|wa)$/.test(art(s)))};
// Stangen der übrigen Apparate im Raum
const stangen=(e,alle)=>{const r=raum(e);return r?imRaum(r).flatMap(s=>s===e&&!alle?[]:(s.ausst||[]).filter(t=>stg(t)&&!t.hk&&t.w>.45).map(t=>({s,t}))):[]};
function halter(e,k,va){const t=halterNeu(e,k,va);if(t&&va)t.va=va;return t}
function halterNeu(e,k,va){if(va==='haken')return haken(e,k);
 if(va==='kurz'||!va&&k==='hand'){const S=k==='hand'&&haltSeite(e);if(S)return S;const A=haltOrte(e,k,[.4,.3]);if(A[0]&&(va||A[0].pt<1))return A[0].t;return va?null:haken(e,k)}
 const A=haltOrte(e,k),b=va?A[0]:A.find(a=>!a.f);return b?b.t:null}
// Art umstellen: am gleichen Ort, wenn es dort passt, sonst am besten Platz
const VA={lang:'Stange lang',kurz:'Stange kurz',haken:'Haken'},vaVon=t=>t.hk?'haken':t.w>.45?'lang':'kurz';
function artSetzen(e,k,va){C.joints();const i=(e.ausst||[]).findIndex(t=>t.k===k),t=e.ausst[i];if(!t)return false;let n=null;
 if(!(t.seite&&va!=='kurz')){const {hk,...q}=t,O=oeffn(e.lv),ok=t.z+t.h;for(const M of va==='haken'?[HAKEN]:(va==='kurz'?[.4,.3]:[.8,.6]).map(w=>({w,h:.02,d:t.seite?.06:.07}))){const u={...q,...M,va};u.z=r4(va==='haken'?HZ[k]:t.hk?HALT[k]:ok-u.h);if(haltFrei(e,u,O)!=='zu'&&(u.seite||anWand(raum(e),hX(e,u),u.w))){n=u;break}}}
 n=n||halter(e,k,va);if(!n)return false;e.ausst[i]=n;return true}
// Bestehende Zeichnungen: nur melden, nie still ändern. Von Hand verschobene oder gewählte Halter (fix, va) gelten.
const autoHand=e=>(e.ausst||[]).find(t=>t.k==='hand'&&t.w>.45&&!t.fix&&!t.va),lavabos=()=>(C.M.symb||[]).filter(e=>e.p&&!e.ab&&art(e)==='lv'&&autoHand(e));
const ohneHand=e=>{e.ausst=e.ausst.filter(t=>t.k!=='hand')},ort=e=>{const L=C.lvOf(e.lv),r=raum(e);return(L?L.name+' ':'')+(r?r.name:'')+': '};
H.checks.push(()=>lavabos().flatMap(e=>zumBaden(e)?stangen(e,1).length>1?[['i',ort(e)+'zwei Tuchstangen, eine nahe der Dusche oder Wanne genügt.',e.id]]:[]
 :[['i',ort(e)+'Handtuchhalter '+cm(autoHand(e).w)+' cm in einem Raum ohne Dusche und Wanne, üblich ist eine kurze Stange oder ein Haken.',e.id]]));
const beh=f=>c=>{const e=C.findAny(c[2]),t=e&&autoHand(e);if(!t)return null;C.joints();return f(e,t)},lassen=beh((e,t)=>{t.va='lang';return'Bleibt so.'}),KURZ=/Handtuchhalter [\d.]+ cm in einem Raum ohne Dusche/,ZWEI=/zwei Tuchstangen, eine nahe/;
C.hgFix.push([KURZ,'Kurz oder Haken',beh((e,t)=>{const n=halter(e,'hand');if(!n)return null;e.ausst[e.ausst.indexOf(t)]=n;return name(e,'hand')+(n.hk?'':' '+cm(n.w)+' cm')+' gesetzt.'})],[KURZ,'Lang lassen',lassen],
 [ZWEI,'Nur eine Stange',beh(e=>{ohneHand(e);return'Handtuchhalter beim Waschtisch weggelassen, der Duschtuchhalter bleibt.'})],[ZWEI,'Beide lassen',lassen]);
// steht der Halter noch frei an einer Wand?
function haltGut(e,t,O){const r=raum(e);if(!r)return false;if(haltFrei(e,t,O)==='zu')return false;if(t.seite)return rechteck(e,t,.12).every(p=>C.inPoly(p,r.poly));return anWand(r,hX(e,t),t.w)}
// X = Lage in der Welt; hängt die ganze Breite w an einer Wand des Raums r?
function anWand(r,X,w){return kanten(r).some(q=>[-w/2,w/2].every(a=>{const v=sub(X([a,0]),q.a),s=dot(v,q.u);return Math.abs(dot(v,q.d))<.012&&s>-.01&&s<q.L+.01}))}
H.vorCommit.push(()=>{try{const S=(C.M.symb||[]).filter(e=>e.p&&!e.ab&&(e.ausst||[]).some(t=>istHalt(t)&&!t.fix));if(!S.length)return;C.joints();for(const e of S){const O=oeffn(e.lv);e.ausst=e.ausst.flatMap(t=>{if(!istHalt(t)||t.fix||haltGut(e,t,O))return[t];const n=halter(e,t.k,t.va);return n?[n]:[]})}}catch(x){console.warn('nassaus',x)}});

/* ---------- Setzen ---------- */
function platz(e,t,W){const [w]=gross(e),X=Z.symXf(e),q=x=>X([w/2+x,W?W.y:0]),r=C.M.rooms.find(r=>r.lv===e.lv&&C.inPoly(e.p,r.vwBase||r.poly));if(!W||!r)return'keine Wand dahinter';
 const ts=[t.x-t.w/2,t.x+t.w/2].map(x=>dot(sub(q(x),W.F.P),W.F.u)).sort((a,b)=>a-b);
 for(const o of C.M.open)if(o.wall===W.F.w.id&&ts[1]>o.t-o.w/2+.005&&ts[0]<o.t+o.w/2-.005&&t.z+t.h>(o.sill||0)+.005&&t.z<(o.sill||0)+o.h-.005)return o.kind==='fenster'?'Fenster dahinter':'Türe dahinter';
 if(t.k==='papier'||t.k==='buerste'){if(W.v){const b=[W.v.a,W.v.b].map(p=>dot(sub(p,W.F.P),W.F.u)).sort((a,b)=>a-b);if(ts[0]<b[0]-.001||ts[1]>b[1]+.001)return'kein Platz an der Wand'}
  for(const dx of [-.5,.5]){const p=X([w/2+t.x+dx*t.w,W.y+.03]);if(!C.inPoly(p,r.poly))return'kein Platz an der Wand';for(const s of C.M.symb)if(s!==e&&s.lv===e.lv&&s.p&&!s.ab){const b=Z.geoS(s).box;if(b&&C.inPoly(p,b))return'kein Platz neben dem Apparat'}}}
 return''}
function setzen(e){const a=art(e);if(!MOEGL[a]||e.ausst)return[];const W=wand(e),aus=[];if(OK[a]&&!e.ok&&!/^ap_/.test(e.s))e.ok=OK[a];e.ausst=[];e.auv=2;
 for(const k of moegl(e)){if(k==='hand'||k==='stange'){if(k==='hand'?zumBaden(e):stangen(e).length)continue;const t=halter(e,k);if(t)e.ausst.push(t);else aus.push(name(e,k)+': keine freie Wand');continue}let t=std(e,k),g=k==='arm'&&a==='lv'?'':platz(e,t,W);if(g&&(k==='papier'||k==='buerste')){const u={...t,x:-t.x};if(!platz(e,u,W)){t=u;g=''}}if(g)aus.push(name(e,k)+': '+g);else e.ausst.push(t)}
 return aus}
/* ---------- Glaswand der Dusche: an der offenen Seite, nicht an der Wand (Christian 25.12.2026, Probeausdruck OG) ---------- */
// Das Glas steht im Symbol bei x = Breite. true, wenn dort eine Wand ist und die andere Seite offen
function glasAnWand(e){if(!e||e.s!=='dusche'||!e.p||e.ab)return false;const r=raum(e);if(!r)return false;const [w,d]=gross(e),X=Z.symXf(e),offen=x=>[.3,.7].some(k=>C.inPoly(X([x,d*k]),r.poly));return!offen(w+.13)&&offen(-.13)}
// Dusche spiegeln; was an der Wand hängt (Ausstattung, Rinne), bleibt am Ort
function glasWenden(e){const [w]=gross(e);e.mir=!e.mir;if(e.ausst)e.ausst=e.ausst.map(t=>istHalt(t)?{...t,x:r4(w-t.x),r:-t.r}:{...t,x:-t.x});
 if(e.ri){if(e.ri.v==='links'||e.ri.v==='rechts')e.ri.v=e.ri.v==='links'?'rechts':'links';else if(e.ri.x)e.ri.x=-e.ri.x}return e}
const glasRichten=()=>(C.M.symb||[]).filter(glasAnWand).map(glasWenden).length;
H.symGesetzt=H.symGesetzt||[];H.symGesetzt.push(e=>{if(glasAnWand(e))glasWenden(e);return''});
H.checks.push(()=>(C.M.symb||[]).filter(glasAnWand).map(e=>{const L=C.lvOf(e.lv),r=raum(e);return['i',(L?L.name+' ':'')+(r?r.name:'')+': Glaswand der Dusche steht an der Wand statt an der offenen Seite.',e.id]}));
C.hgFix.push([/^.*Glaswand der Dusche steht an der Wand/,'Glas an die offene Seite',c=>{const e=C.findAny(c[2]);return glasAnWand(e)&&glasWenden(e)?'Glaswand steht an der offenen Seite.':null}]);

/* ---------- Duschrinne: an der Wand, von Wand zu Wand bzw. bis zum Glas ---------- */
// lokal zur Dusche: {v,x0,x1,y0,y1}; v = wand | links | rechts (Seitenwand) | frei | punkt | ohne
const RB=.055,RIV={wand:'an der Wand, ganze Breite',links:'an der Seite links',rechts:'an der Seite rechts',frei:'frei verschoben',punkt:'Punktablauf',ohne:'keine (Duschtasse)'};
function rinne(e,w,d){if(!w)[w,d]=gross(e);const q=e&&e.ri||{},v=RIV[q.v]?q.v:'wand';if(v==='ohne')return null;
 let L=0,R=w,O=0;const r=e&&e.p&&e.lv!=null&&C.M&&C.M.rooms?raum(e):null;// die Fläche darf bis 12 cm neben der Wand liegen, die Rinne geht bis an die Wand
 if(r){const P=r.poly.map(lokal(e)),S=(i,t)=>P.flatMap((a,k)=>{const b=P[(k+1)%P.length],j=1-i;return(a[j]<=t)!==(b[j]<=t)?[a[i]+(b[i]-a[i])*(t-a[j])/(b[j]-a[j])]:[]}),nah=(A,t)=>{const x=A.find(x=>Math.abs(x-t)<=.12);return x===undefined?t:x};
  O=nah(S(1,w/2),0);const X=S(0,O+.1);L=nah(X,0);R=nah(X,w)}
 const ab=q.ab||0,x=q.x||0;if(v==='punkt'){const cx=w/2+x,cy=q.ab!=null?O+ab:d/2;return{v,x0:cx-.075,x1:cx+.075,y0:cy-.075,y1:cy+.075}}
 if(v==='links'||v==='rechts'){const l=q.l||d-O,m=(O+d)/2+x,a=v==='links'?L+ab:R-ab-RB;return{v,x0:a,x1:a+RB,y0:m-l/2,y1:m+l/2}}
 const l=q.l||R-L,m=(L+R)/2+x;return{v,x0:m-l/2,x1:m+l/2,y0:O+ab,y1:O+ab+RB}}
// Gefälle der Duschfläche: so viel liegt die Rinne tiefer als der Boden. Bürovorgabe 3 cm (597 31Z–33Z «Gefälle 3cm»), je Dusche s.ri.gf
const GEF=.03,gefaelle=e=>rinne(e)?(e.ri&&e.ri.gf!=null?e.ri.gf:GEF):0;
// Zeichnung im Symbol (mod/symbole2.js): Rinne mit Rost, Pfeil im Gefälle dorthin
function rinneZeichnen(w,d,e){const R=e&&e.s?rinne(e,w,d):{v:'wand',x0:0,x1:w,y0:0,y1:RB};if(!R)return[];const {x0,x1,y0,y1}=R,cx=(x0+x1)/2,cy=(y0+y1)/2,o=[['r',x0,y0,x1-x0,y1-y0,1,0]];
 if(R.v==='punkt')return[...o,['c',cx,cy,.05,1],...[[0,0],[w,0],[w,d],[0,d]].map(p=>['l',[p,[cx+Math.sign(p[0]-cx)*.075,cy+Math.sign(p[1]-cy)*.075]],0,1])];
 const q=x1-x0<y1-y0;o.push(['l',q?[[cx,y0+.02],[cx,y1-.02]]:[[x0+.02,cy],[x1-.02,cy]],0,1]);
 const n=q?(cx<w/2?[1,0]:[-1,0]):(cy<d/2?[0,1]:[0,-1]),s=q?[n[0]>0?x1:x0,Math.max(.1,Math.min(d-.1,cy+d*.25))]:[Math.max(.1,Math.min(w-.1,cx+w*.25)),n[1]>0?y1:y0],P=(a,b)=>[s[0]+n[0]*a-n[1]*b,s[1]+n[1]*a+n[0]*b],l=Math.min(.45,(q?(n[0]>0?w-x1:x0):(n[1]>0?d-y1:y0))-.1);
 if(l>.12)o.push(['l',[P(l,0),P(.08,0)],0,1],['f',[P(.03,0),P(.08,.022),P(.08,-.022)]]);return o}
function rinneBlock(e){const R=rinne(e),q=e.ri||{},v=R?R.v:'ohne',f=(k,n,x)=>`<label>${n} <input data-auri="${esc(e.id)}:${k}" value="${x==null?'':cm(x)}" style="width:52px" aria-label="Rinne ${n}"></label>`;
 return`<p class="sub" style="margin-top:10px"><b>Duschrinne</b> (cm)</p><select data-auri="${esc(e.id)}:v" aria-label="Lage der Rinne">${Object.entries(RIV).map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${n}</option>`).join('')}</select>`+
  (R?`<div style="display:flex;flex-wrap:wrap;gap:4px 8px;font-size:11px;margin-top:4px">${v==='punkt'?'':f('l','Länge',Math.max(R.x1-R.x0,R.y1-R.y0))}${f('ab','Abstand zur Wand',v==='punkt'&&q.ab==null?(R.y0+R.y1)/2:q.ab||0)}${f('x','Versatz',q.x||0)}${f('gf','Gefälle bis Rinne',gefaelle(e))}</div>${v==='punkt'?'':'<p class="sub">Länge leer = von Wand zu Wand bzw. bis zum Glas.</p>'}`:'')}
function rinneSetzen(e,k,v){const q={...(e.ri||{})};if(k==='v'){if(v==='frei')Object.assign(q,{v,ab:q.ab||.10});else{for(const x of ['ab','l','x'])delete q[x];q.v=v}}else if(v==null)delete q[k];else q[k]=r4(v);
 if((q.v||'wand')==='wand'&&q.ab>.001)q.v='frei';if(q.v==='frei'&&!(q.ab>.001))q.v='wand';if(q.v!=='punkt')for(const x of ['ab','x'])if(!q[x])delete q[x];if(q.v==='wand')delete q.v;if(Object.keys(q).length)e.ri=q;else delete e.ri}
// Ziehen im Grundriss der Nasszelle: D = Weg in der Welt, q0 = Stand beim Anfassen
function rinneZiehen(e,q0,D,rund){const o=lokal(e),a=o([0,0]),b=o(D),dx=b[0]-a[0],dy=b[1]-a[1],R0=(()=>{const z=e.ri;e.ri=q0;const r=rinne(e);if(z)e.ri=z;else delete e.ri;return r})(),v=R0?R0.v:'wand';e.ri={...(q0||{})};if(!e.ri.v)delete e.ri.v;const x0=(q0||{}).x||0;
 if(v==='punkt'){e.ri.x=r4(rund(x0+dx));e.ri.ab=r4(Math.max(.075,rund((q0.ab!=null?q0.ab:(R0.y0+R0.y1)/2)+dy)));return}
 const quer=v==='links'?dx:v==='rechts'?-dx:dy,laengs=v==='links'||v==='rechts'?dy:dx;let ab=rund(((q0||{}).ab||0)+quer);if(ab<.02)ab=0;
 rinneSetzen(e,'ab',ab);if((q0||{}).l)rinneSetzen(e,'x',rund(x0+laengs))}
document.addEventListener('change',ev=>{const t=ev.target,q=t.dataset&&t.dataset.auri;if(!q)return;const [id,k]=q.split(':'),e=C.findAny(id);if(!e)return;if(k==='v')rinneSetzen(e,k,t.value);else{const s=t.value.trim(),v=parseFloat(s.replace(',','.'))/100;if(s&&(!isFinite(v)||k!=='x'&&v<0||k==='l'&&!(v>0))){C.renderProps();return C.say('Bitte ein Mass in cm eintippen.')}rinneSetzen(e,k,s?v:null)}neu()});
const offen=r=>(C.M.symb||[]).filter(e=>e.lv===r.lv&&e.p&&!e.ab&&!e.ausst&&moegl(e).length&&C.inPoly(e.p,r.vwBase||r.poly));
// Listen von vor dem 25.12.2026 kennen die WC-Bürste noch nicht (leere Liste = bewusst ohne)
const alt=r=>(C.M.symb||[]).filter(e=>e.lv===r.lv&&e.p&&!e.ab&&e.ausst&&e.ausst.length&&!e.auv&&art(e)==='wc'&&C.inPoly(e.p,r.vwBase||r.poly));
function ergaenzen(R,ohneCommit){let n=0;const aus=[];C.joints();for(const r of R){for(const e of offen(r)){aus.push(...setzen(e));n+=e.ausst.length}
  for(const e of alt(r)){const t=std(e,'buerste'),W=wand(e),u=[t,{...t,x:-t.x}].find(q=>!platz(e,q,W));e.auv=2;if(u){e.ausst.push(u);n++}}}
 if(!n&&!aus.length)return'Hier fehlt keine Ausstattung.';if(!ohneCommit)C.commit();return'Ausstattung ergänzt ('+n+' Teile, Büromasse, Produkte offen).'+(aus.length?' Nicht gesetzt: '+[...new Set(aus)].join('; ')+'.':'')}
H.symGesetzt=H.symGesetzt||[];H.symGesetzt.push(s=>{if(!s||!s.p||!moegl(s).length)return'';C.joints();if(!wand(s))return'';const a=setzen(s),r=raum(s);let n=0;// kommt eine Dusche oder Wanne mit Stange dazu, braucht es den von selbst gesetzten Halter beim Waschtisch nicht mehr
 if(r&&/^(du|wa)$/.test(art(s))&&(s.ausst||[]).some(t=>t.k==='stange'))for(const e of imRaum(r))if((e.ausst||[]).some(t=>t.k==='hand'&&!t.fix&&!t.va)){ohneHand(e);n++}
 return(n?' Handtuchhalter beim Waschtisch weggelassen, eine Stange genügt.':'')+(a.length?' Nicht gesetzt: '+a.join('; ')+'.':'')});

/* ---------- Zeichnung in Ansicht (x,z) und Seitenansicht (y,z) ---------- */
// Teil: {k,x0,x1,y0,y1,z0,z1,L:[{P,zu,f,w,da}]}; f Füllung (weiss), w Strichstärke mm
const re=(a,b,c,d,o={})=>({P:[[a,c],[b,c],[b,d],[a,d]],zu:1,w:.25,...o}),ln=(P,o={})=>({P,w:.18,...o});
const kr=(x,z,r,o={})=>({P:Array.from({length:28},(_,i)=>[x+r*Math.cos(i/14*Math.PI),z+r*Math.sin(i/14*Math.PI)]),zu:1,w:.18,...o});
const band=(P,b)=>{const l=[],r=[];P.forEach((p,i)=>{const a=P[Math.max(0,i-1)],c=P[Math.min(P.length-1,i+1)],d=[c[0]-a[0],c[1]-a[1]],n=Math.hypot(...d)||1;l.push([p[0]-d[1]/n*b/2,p[1]+d[0]/n*b/2]);r.unshift([p[0]+d[1]/n*b/2,p[1]-d[0]/n*b/2])});return{P:l.concat(r),zu:1,w:.13}};
const bez=(a,b,c,d,n=14)=>Array.from({length:n+1},(_,i)=>{const t=i/n,s=1-t;return[0,1].map(j=>s*s*s*a[j]+3*s*s*t*b[j]+3*s*t*t*c[j]+t*t*t*d[j])});
const glanz=(x,z,k)=>[[0,0],[.045,-.02]].map(([a,b])=>ln([[x+a,z+b],[x+a+k,z+b+k]],{w:.13}));
// Wand-WC nach Massskizze: 28 cm hoch, oben 35 cm, unten 27 cm breit; Stützpunkte als Anteil der halben Breite bzw. der Ausladung und Tiefe unter OK. Gilt für Ansicht und 3D (mod/formen3.js)
const WC=C.wcForm={h:.28,vorn:[[.985,0],[.95,.09],[.84,.2],[.77,.28]],seite:[[.985,0],[.97,.12],[.86,.27],[.58,.28]]};
function koerper(e){const a=art(e),[w,d]=gross(e),c=w/2,M=mass(e),W=wand(e);if(a==='lv'){const z=M.ok-M.h;return[{k:'',x0:0,x1:w,y0:0,y1:d,z0:z,z1:M.ok,v:[re(0,w,z,M.ok)],s:[re(0,d,z,M.ok)],kote:[M.ok]}]}
 if(a!=='wc')return null;const o=M.ok,u=o-WC.h,sk=e.s==='wcsk',b=sk?.18:d>=.62?Math.min(.15,d-.47):0,y0=W&&!sk?Math.min(b,W.y):b,bw=Math.min(.37,w-.04)/2,L=d-b,R=[];// Schüssel nach WC, Sitz 5 cm
 const lk=bez(...WC.vorn.map(([x,z])=>[c-bw*x,o-z])),fuss=sk?re(c-bw*.5,c+bw*.5,0,u+.02):null;
 R.push({k:'',x0:c-bw,x1:c+bw,y0,y1:d,z0:sk?0:u,z1:o+.055,kote:[o],
  v:[...(fuss?[fuss]:[]),{P:[...lk,...lk.slice().reverse().map(p=>[2*c-p[0],p[1]])],zu:1,w:.25},re(c-bw,c+bw,o,o+.025,{w:.18}),re(c-bw,c+bw,o+.028,o+.055,{w:.18})],
  s:[...(sk?[re(b,b+L*.62,0,u+.02)]:[]),{P:[[y0,o],...bez(...WC.seite.map(([y,z])=>[b+L*y,o-z])),[y0,u]],zu:1,w:.25},re(b,b+L*.16,o,o+.05,{w:.18}),re(b+L*.16,d,o+.004,o+.022,{w:.18}),re(b+L*.16,d,o+.028,o+.046,{w:.18})]});
 if(sk)R.unshift({k:'',x0:c-.2,x1:c+.2,y0:0,y1:b,z0:o,z1:o+.42,kote:[],v:[re(c-.2,c+.2,o,o+.42),kr(c,o+.39,.02)],s:[re(0,b,o,o+.42)]});
 return R}
// versenkter Spiegelschrank steckt um diese Tiefe in der Vorwand (mod/nische.js)
const tiefer=(e,t)=>t.ein&&C.nische?C.nische.ein(e,t):0;
function teilForm(e,t,W){const [w,d]=gross(e),c=w/2+t.x,y=(W?W.y:0)-tiefer(e,t),a=c-t.w/2,b=c+t.w/2,z=t.z,o=z+t.h,B={k:t.k,x0:a,x1:b,y0:y,y1:y+t.d,z0:z,z1:o,t,kote:[]};
 if(t.k==='druck')return{...B,v:[re(a,b,z,o),kr(c,(z+o)/2,Math.min(t.w,t.h)*.31)],s:[re(y,y+t.d,z,o,{w:.18})]};
 if(t.k==='papier')return{...B,kote:[o],v:[re(a,b,z,o,{w:.18}),ln([[a,z+.012],[b,z+.012]],{w:.13}),re(c-.02,c+.02,o-.012,o,{w:.13})],s:[re(y,y+t.d*.4,z+.01,o,{w:.18}),ln([[y+t.d*.4,o],[y+t.d*.75,o-.01],[y+t.d,z]],{w:.18})]};
 if(t.k==='buerste'){const m=z+t.h*.62;return{...B,kote:[],v:[re(a+.005,b-.005,z,m,{w:.18}),re(c-.008,c+.008,m,o-.02,{w:.13}),re(c-.014,c+.014,o-.02,o,{w:.18})],s:[re(y,y+.015,z+.03,m-.03,{w:.18}),re(y+.015,y+t.d,z,m,{w:.18}),re(y+t.d*.57-.008,y+t.d*.57+.008,m,o,{w:.13})]}}
 if(t.k==='unter'){const m=z+t.h*.5,L=[re(a,b,z,o),ln([[a,m-.01],[b,m-.01]]),ln([[a,m+.01],[b,m+.01]])];if(t.w>=.9)L.push(ln([[c,z],[c,m-.01]]),ln([[c,m+.01],[c,o]]));return{...B,y0:0,y1:t.d,kote:[],ku:[z],v:L,s:[re(0,t.d,z,o),ln([[t.d-.02,z],[t.d-.02,o]]),ln([[t.d-.02,m],[t.d,m]])]}}
 if(t.k==='spiegel'){const n=t.w<.5?1:t.w<=1.35?2:3,L=[re(a,b,z,o),ln([[a,o-.04],[b,o-.04]])];for(let i=1;i<n;i++)L.push(ln([[a+t.w*i/n,z],[a+t.w*i/n,o-.04]]));for(let i=0;i<n;i++)L.push(...glanz(a+t.w*(i+.5)/n-.03,z+t.h*.72,.07));return{...B,kote:[o],ku:[z],v:L,s:[re(y,y+t.d,z,o),ln([[y+t.d-.02,z],[y+t.d-.02,o]],{w:.13})]}}
 if(art(e)==='lv'){// Einlochmischer auf dem Waschtisch, je Becken einer
  const n=becken(e),v=[],h=t.h;for(let i=0;i<n;i++){const x=w*(i+.5)/n+t.x;v.push(re(x-.019,x+.019,z,z+h,{w:.18}),ln([[x-.019,z+h*.68],[x+.019,z+h*.68]],{w:.13}),kr(x,z+h*.33,.01,{w:.13}))}
  return{...B,x0:w/n/2-.02,x1:w-w/n/2+.02,y0:.035,y1:t.d,v,s:[re(.036,.074,z,z+h,{w:.18}),{P:[[.074,z+h*.5],[t.d-.03,z+h*.46],[t.d,z+h*.28],[t.d-.012,z+h*.22],[t.d-.04,z+h*.32],[.074,z+h*.32]],zu:1,w:.18},re(.074,.12,z+h*.84,z+h*.92,{w:.13})]}}
 const misch=(x)=>[kr(c-t.w*.26,x,.034),kr(c+t.w*.26,x,.034),re(a,b,x-.02,x+.02,{w:.18}),ln([[a+.03,x-.02],[a+.03,x+.02]],{w:.13}),ln([[b-.03,x-.02],[b-.03,x+.02]],{w:.13})];
 if(art(e)==='wa')return{...B,z0:z-.06,z1:z+.034,kote:[z],v:[re(c-.015,c+.015,z-.06,z-.02,{w:.18}),...misch(z)],s:[re(y,y+.04,z-.03,z+.03,{w:.18}),kr(y+.06,z,.022),{P:[[y+.08,z+.005],[y+t.d,z-.03],[y+t.d,z-.055],[y+.08,z-.018]],zu:1,w:.18}]};
 // Showerpipe: Thermostat, Stange, Kopfbrause, Handbrause mit Schlauch (Büroplan 617)
 const k=o-.05,hb=z+(k-z)*.62,xs=c+.035,m=y+.06,ya=y+t.d-.12;
 return{...B,z0:z-.37,kote:[z],
  v:[band([[c,z-.03],[c,z-.22],...bez([c,z-.22],[c,z-.42],[c+.21,z-.42],[c+.21,z-.24]).slice(1),...bez([c+.21,z-.24],[c+.20,z+.12],[xs,z+.30],[xs,hb+.02]).slice(1)],.014),re(c-.0125,c+.0125,z,k,{w:.18}),kr(c,k-.10,.038),re(c-.0125,c+.0125,k-.07,k+.02,{w:.18}),kr(c,k+.025,.0125),re(c-.12,c+.12,k-.014,k,{w:.25}),re(c-.016,c+.02,hb-.05,hb,{w:.18}),re(xs-.013,xs+.013,hb,hb+.11,{w:.18}),kr(xs,hb+.15,.052),kr(xs,hb+.15,.036,{w:.13}),...misch(z)],
  s:[re(ya-.12,ya+.12,k-.014,k,{w:.25}),re(m-.0125,m+.0125,z,k+.015,{w:.18}),re(ya-.012,m+.0125,k+.015,k+.037,{w:.18}),re(ya-.006,ya+.006,k,k+.015,{w:.13}),re(y,m-.0125,k-.11,k-.09,{w:.18}),band([[m,z-.03],[m,z-.34],...bez([m,z-.34],[m+.005,z-.38],[m+.02,z-.38],[m+.02,z-.33]).slice(1),...bez([m+.02,z-.33],[m-.03,z+.1],[m-.055,z+.3],[m+.01,hb]).slice(1)],.012),band([[m+.01,hb-.01],[m+.05,hb+.09],[m+.12,hb+.17]],.022),band([[m+.075,hb+.10],[m+.155,hb+.19]],.02),re(m-.018,m+.018,hb-.05,hb,{w:.18}),re(y,y+.03,z-.034,z+.034,{w:.18}),kr(m,z,.022)]}}
// alle Teile eines Apparats, Körper zuerst; null = Zeichnung aus der Bibliothek
function formen(e){const W=wand(e),K=koerper(e);return{K,T:teile(e).filter(t=>!istHalt(t)).map(t=>teilForm(e,t,W))}}

// Halter für Ansichten: eigene Lage X und Richtung n (von der Wand in den Raum)
function halterFormen(e){return teile(e).filter(istHalt).map(t=>{const X=hX(e,t),o=X([0,0]),n=sub(X([0,1]),o),a=t.w/2,z=t.z,q=z+t.h,m=z+t.h/2;if(!stg(t))return{...teilForm(e,{...t,x:-gross(e)[0]/2},{y:0}),X,n,t};
 if(t.hk)return{k:t.k,X,n,x0:-a,x1:a,y0:0,y1:t.d,z0:z,z1:q,t,kote:[m],v:[re(-a,a,z,q,{w:.18}),kr(0,m,.009)],s:[re(0,.008,z,q,{w:.18}),re(.008,t.d-.006,m-.005,m+.005,{w:.13}),re(t.d-.006,t.d,m-.009,m+.009,{w:.18})]};
 return{k:t.k,X,n,x0:-a,x1:a,y0:0,y1:t.d,z0:z-.015,z1:q+.005,t,kote:[q],v:[re(-a,a,z,q,{w:.18}),kr(-a+.03,m,.025),kr(a-.03,m,.025)],s:[re(0,.012,m-.025,m+.025,{w:.18}),re(.012,t.d-.02,m-.006,m+.006,{w:.13}),kr(t.d-.01,m,.01)]}})}

/* ---------- Grundriss ---------- */
// Linien {k,pts,zu,da} in der Welt, je Teil
function plan(e,ohneProdukt){const W=wand(e),[w]=gross(e),XE=Z.symXf(e),yw=W?W.y:0,o=[];
 for(const t of teile(e)){if(ohneProdukt&&produkt(e,t.k))continue;/* mod/sanitas zeichnet das Produkt im Werkplan */
  const H=istHalt(t),X=H?hX(e,t):XE,y=H?0:yw,c=H?0:w/2+t.x,a=c-t.w/2,b=c+t.w/2,R=(a,b,c,d,da)=>o.push({k:t.k,pts:[[a,c],[b,c],[b,d],[a,d]].map(X),zu:1,da});
  if(t.hk){R(a,b,0,.008);R(-.005,.005,.008,t.d-.006);R(-.009,.009,t.d-.006,t.d)}else if(stg(t)){for(const s of [a+.03,b-.03])R(s-.008,s+.008,0,t.d-.02);R(a,b,t.d-.02,t.d)}
  else if(t.k==='spiegel')R(a,b,y-tiefer(e,t),y+t.d-tiefer(e,t),1);else if(t.k==='papier'||t.k==='buerste')R(a,b,y,y+t.d);else if(t.k==='unter')R(a,b,0,t.d,1);
  else if(t.k==='arm'&&art(e)==='du'){const m=y+t.d-.12;R(a,b,y+.04,y+.08);R(c-.0125,c+.0125,y+.06,m);o.push({k:t.k,pts:kr(c,m,.12).P.map(X),zu:1,da:1})}
  else if(t.k==='arm'&&art(e)==='wa'){R(a,b,y+.04,y+.08);R(c-.015,c+.015,y+.08,y+t.d)}}
 return o}
// Teile, die im Grundriss angefasst werden: {k,P} Umriss in der Welt, gleich in 1:50 und auf dem Nasszellenblatt. Der Unterbau liegt unter dem Waschtisch und geht mit ihm; die Armatur fasst man an der Wand an, nicht an der Kopfbrause mitten in der Dusche.
function griffe(e,ohneProdukt){const o=plan(e,ohneProdukt).filter((l,i,A)=>l.k!=='unter'&&(l.k!=='arm'||A.findIndex(q=>q.k==='arm')===i)).map(l=>({k:l.k,P:l.pts})),R=e.s==='dusche'?rinne(e):null;
 for(const t of teile(e))if(stg(t)&&o.some(q=>q.k===t.k))o.push({k:t.k,P:rechteck(e,t)});
 if(R)o.push({k:'rinne',P:[[R.x0,R.y0],[R.x1,R.y0],[R.x1,R.y1],[R.x0,R.y1]].map(Z.symXf(e))});return o}
H.planDraw.push(lv=>{if(C.scale>50)return'';let o='';for(const e of C.M.symb||[]){if(e.lv!==lv||!e.ausst||!e.ausst.length||e.ab)continue;const col=Z.symCol(e,C.sel===e.id);
 for(const l of plan(e,1)){const g=C.garnitur&&C.garnitur.ist(e.id,l.k);o+=`<path d="M${l.pts.map(C.P).join('L')}Z" fill="${g?'#0a84ff22':'none'}" stroke="${g?'#0a84ff':col}" stroke-width="${C.lw(g?.25:.13)}"${l.da?` stroke-dasharray="${C.T(1.2).toFixed(1)} ${C.T(.8).toFixed(1)}"`:''} pointer-events="none" data-ausst="${esc(e.id)}" data-teil="${l.k}"/>`}}return o});

/* ---------- 3D (mod/zeichnen2d.js fragt hier) ---------- */
const WE=0xfafafa,CH=0xc9ccd0,MO=0xf2f0ec,SP=0xbfd0da;
function b3(e,S,w,d){const a=art(e),Bx=(x0,y0,x1,y1,z0,z1,f)=>['b',x0,y0,x1,y1,z0,z1,f];let q=S.b3(w,d,e);if(e.s==='dusche'){const R=rinne(e,w,d);if(R)q=[...q,Bx(R.x0,R.y0,R.x1,R.y1,.01,.013,CH)]}if(!e.ausst)return q;
 if(e.ok&&!/^ap_/.test(e.s)){const M=mass(e);if(a==='lv')q=[Bx(0,0,w,d,M.ok-M.h,M.ok,WE)];else if(a==='wc'&&e.s==='wc'){const c=w/2,b=.15;q=[q[0],Bx(c-.16,b,c+.16,d-.04,M.ok-.34,M.ok,WE),Bx(c-.185,b,c+.185,d,M.ok,M.ok+.05,WE)]}}
 const W=wand(e),y=W?W.y:0,o=q.slice();
 for(const t of teile(e)){const P=produkt(e,t.k);if(P&&P.cad)continue;if(istHalt(t)){const c=Math.cos(t.r*DG),s=Math.sin(t.r*DG),V=(a,b,y0,y1)=>o.push(['p',[[a,y0],[b,y0],[b,y1],[a,y1]].map(([a,b])=>[t.x+a*c-b*s,t.y+a*s+b*c]),0,0,0,t.z,t.z+t.h,CH]);const h=t.w/2;if(t.hk){V(-h,h,0,.008);V(-.007,.007,.008,t.d);continue}if(!stg(t)){V(-h,h,0,t.k==='arm'?.08:t.d);continue}V(-h,h,t.d-.02,t.d);V(-h+.02,-h+.04,0,t.d-.02);V(h-.04,h-.02,0,t.d-.02);continue}const c=w/2+t.x,x0=c-t.w/2,x1=c+t.w/2;
  if(t.k==='spiegel'){const v=y-tiefer(e,t);o.push(Bx(x0,v,x1,v+t.d-.005,t.z,t.z+t.h,MO),Bx(x0,v+t.d-.005,x1,v+t.d,t.z,t.z+t.h,SP))}else if(t.k==='unter')o.push(Bx(x0,0,x1,t.d,t.z,t.z+t.h,MO));
  else if(t.k==='druck'||t.k==='papier'||t.k==='buerste')o.push(Bx(x0,y,x1,y+t.d,t.z,t.z+t.h,t.k==='papier'?CH:WE));
  else if(a==='lv')for(let i=0,n=becken(e);i<n;i++){const x=w*(i+.5)/n+t.x;o.push(['e',x,.055,.019,.019,t.z,t.z+t.h,CH],Bx(x-.012,.07,x+.012,t.d,t.z+t.h*.35,t.z+t.h*.5,CH))}
  else{o.push(Bx(x0,y+.03,x1,y+.08,t.z-.02,t.z+.02,CH));if(a==='wa')o.push(Bx(c-.015,y+.08,c+.015,y+t.d,t.z-.045,t.z-.015,CH));else{const k=t.z+t.h-.05,m=y+t.d-.12;o.push(Bx(c-.012,y+.048,c+.012,y+.072,t.z,k+.035,CH),Bx(c-.012,y+.06,c+.012,m,k+.015,k+.037,CH),['e',c,m,.12,.12,k-.014,k,CH])}}}
 return o}

// Ziehen in der Ansicht (mod/nasszelle.js): r = Bildrichtung rechts in der Welt, dx/dz in m, H = Raumhöhe
function ziehen(e,t,t0,r,dx,dz,rund,Hh){if(istHalt(t)){const X=hX(e,t0),u=sub(X([1,0]),X([0,0])),k=dot(u,r);if(Math.abs(k)>.5){const q=kanteVon(e,t0);if(q){const l0=lageVon(e,t0);lageSetzen(e,Object.assign(t,{x:t0.x,y:t0.y}),rund(l0+dx/Math.abs(k)))}else if(!t0.seite){const c=Math.cos(t.r*DG),s=Math.sin(t.r*DG);t.x=r4(t0.x+dx*k*c);t.y=r4(t0.y+dx*k*s)}}t.fix=1}
 else{const X=Z.symXf(e),k=dot(sub(X([1,0]),X([0,0])),r);if(Math.abs(k)>.5)t.x=r4(rund(t0.x+dx/k))}
 if(!(t.k==='arm'&&art(e)==='lv'))t.z=r4(Math.max(.02,Math.min(Hh-t.h,rund(t0.z+dz))))}
// Ziehen im Grundriss (1:50 und Blatt): D = Weg in der Welt ab dem Stand t0. Halter, Papierhalter, Bürste und Armatur springen an die nächste Wand des Raums,
// der Rest bleibt an der Wand des Apparats. Mass ab Ecke gerundet mit rund.
const UM=/^(hand|stange|papier|buerste|arm)$/;
function planZiehen(e,t,t0,D,rund){const W=wand(e),[w,d]=gross(e),X=Z.symXf(e),L=lokal(e),l0=L([0,0]),v=L(D),dx=v[0]-l0[0],dy=v[1]-l0[1],r=raum(e),yw=W?W.y:0;
 const zurueck=()=>{for(const k of ['x','y','r','seite'])if(t0[k]===undefined)delete t[k];else t[k]=t0[k]};zurueck();
 if(t0.seite&&Math.abs(dx)<.15){t.y=r4(Math.max(t.w/2,Math.min(Math.max(t.w/2,d),t0.y+rund(dy))));t.fix=1;return}
 if(!r||!UM.test(t.k)||t.k==='arm'&&art(e)==='lv'){t.x=r4(rund(t0.x+dx));return}
 const a=istHalt(t0)?hX(e,t0)([0,0]):X([w/2+t0.x,yw]),z=[a[0]+D[0],a[1]+D[1]];let best=null;
 for(const q of kanten(r)){if(q.L<t.w)continue;const p=sub(z,q.a),s=Math.max(t.w/2,Math.min(q.L-t.w/2,dot(p,q.u))),ist=Math.abs(dot(sub(a,q.a),q.d))<.03&&dot(sub(a,q.a),q.u)>-.01&&dot(sub(a,q.a),q.u)<q.L+.01,f=Math.hypot(p[0]-q.u[0]*s,p[1]-q.u[1]*s)-(ist?.05:0);if(!best||f<best.f)best={f,q,s}}
 if(!best)return;const {q}=best,s=Math.max(t.w/2,Math.min(q.L-t.w/2,q.L-t.w/2-rund(q.L-t.w/2-best.s))),p=[q.a[0]+q.u[0]*s,q.a[1]+q.u[1]*s],l=L(p),m=L([p[0]-q.d[0],p[1]-q.d[1]]),n=sub(m,l);
 delete t.seite;if(!stg(t)&&n[1]>.99&&Math.abs(l[1]-yw)<.03){t.x=r4(l[0]-w/2);delete t.y;delete t.r;delete t.fix;return}// eigene Wand des Apparats
 t.x=r4(l[0]);t.y=r4(l[1]);t.r=Math.round(Math.atan2(-n[0],n[1])/DG*1e3)/1e3;t.fix=1}
// Von Hand gesetzte Teile an einer Wand bleiben dort, wenn der Apparat gedreht, gespiegelt oder verschoben wird
let ORT=new WeakMap();const lageE=e=>JSON.stringify([e.p,e.rot,e.mir,e.w,e.d]);
H.refresh.unshift(()=>{for(const e of C.M.symb||[]){if(!e.p||!e.ausst||!e.ausst.some(t=>t.fix&&istHalt(t)&&!t.seite)){ORT.delete(e);continue}const l=lageE(e),o=ORT.get(e);ORT.set(e,{l,T:new Map(e.ausst.filter(t=>t.fix&&istHalt(t)&&!t.seite).map(t=>[t,[[0,0],[0,1]].map(hX(e,t))]))})}});
H.vorCommit.push(()=>{for(const e of C.M.symb||[]){const o=e.p&&!e.ab&&ORT.get(e);if(!o||o.l===lageE(e))continue;const r=raum(e);if(!r)continue;
 for(const t of e.ausst||[]){const P=o.T.get(t);if(!P)continue;const n=sub(P[1],P[0]),X=([a,b])=>[P[0][0]+n[1]*a+n[0]*b,P[0][1]-n[0]*a+n[1]*b];if(!anWand(r,X,t.w))continue;/* ganzes Haus verschoben, anderer Raum: geht mit */
  const L=lokal(e),l=L(P[0]),m=L(P[1]),v=sub(m,l);t.x=r4(l[0]);t.y=r4(l[1]);t.r=Math.round(Math.atan2(-v[0],v[1])/DG*1e3)/1e3}}});
/* ---------- Eigenschaften, Rechtsklick ---------- */
const FELD={druck:'xzwh',papier:'xz',buerste:'xz',unter:'xzwhd',spiegel:'xzwhd',arm:'x',hand:'q',stange:'q'},FN={x:'Achse',z:'UK',w:'Breite',h:'Höhe',d:'Tiefe'};
const felder=(e,k)=>k==='arm'?(art(e)==='lv'?'x':'xz'):FELD[k];
function block(e,nur){const K=moegl(e);if(!K.length)return'';const ri=art(e)==='du'&&(!nur||nur==='rinne')?rinneBlock(e):'';if(nur==='rinne')return ri;if(!e.ausst)return ri+`<div class="btns" style="margin-top:10px"><button class="ib go" data-auerg="${esc(e.id)}">Ausstattung ergänzen</button></div>`;
 const inp=(k,f,v)=>`<input data-au="${esc(e.id)}:${k}:${f}" value="${cm(v)}" style="width:52px" aria-label="${k?name(e,k):'Apparat'} ${FN[f]||'OK'}">`;let h=`<p class="sub" style="margin-top:10px"><b>Ausstattung</b> (cm, ab OK fertig Boden)</p>`;
 if(e.ok&&(!nur))h+=C.row(art(e)==='wc'?'OK WC':'OK Waschtisch',inp('','ok',e.ok));h=ri+h;
 for(const k of nur?[nur]:K){const t=teile(e).find(q=>q.k===k),fr=t&&t.r!=null&&!stg(t);h+=`<p style="margin:6px 0 2px"><label><input type="checkbox" data-auan="${esc(e.id)}:${k}"${t?' checked':''}> ${name(e,k)}</label></p>`;
  if(fr){const l=lageVon(e,t);h+=`<div style="display:flex;flex-wrap:wrap;gap:4px 8px;font-size:11px"><label>${k==='arm'?'Höhe':FN.z} ${inp(k,'z',t.z)}</label>${l!=null?`<label>ab Ecke links ${inp(k,'hl',l)}</label>`:''}</div>`;continue}
  if(t&&istHalt(t)){const l=lageVon(e,t),b=[...new Set([...(vaVon(t)==='kurz'?[.3,.4]:[.6,.8]),t.w])].sort();h+=`<div style="display:flex;flex-wrap:wrap;gap:4px 8px;font-size:11px"><label>Art <select data-auart="${esc(e.id)}:${k}" aria-label="Art ${name(e,k)}">${Object.entries({...VA,keine:'keine'}).map(([v,n])=>`<option value="${v}"${v===vaVon(t)?' selected':''}>${n}</option>`).join('')}</select></label>${t.hk?'':`<label>Breite <select data-au="${esc(e.id)}:${k}:hw">${b.map(v=>`<option value="${cm(v)}"${v===t.w?' selected':''}>${cm(v)}</option>`).join('')}</select></label>`}<label>OK ${inp(k,'ho',t.z+t.h)}</label>${l!=null?`<label>ab Ecke links ${inp(k,'hl',l)}</label>`:''}<button class="ib" data-auwand="${esc(e.id)}:${k}">Andere Wand</button></div>`;continue}
  if(t&&felder(e,k))h+=`<div style="display:flex;flex-wrap:wrap;gap:4px 8px;font-size:11px">${[...felder(e,k)].map(f=>`<label>${f==='z'&&k==='arm'?'Höhe':FN[f]} ${inp(k,f,t[f])}</label>`).join('')}</div>`;
  if(t&&k==='spiegel'&&C.nische)h+=`<label style="font-size:11px">Einbau <select data-auein="${esc(e.id)}" aria-label="Spiegelschrank Einbau"><option value="">vor der Wand</option><option value="1"${t.ein?' selected':''}>in der Vorwand versenkt</option></select></label>`}
 return h+(!nur&&C.nische?C.nische.block(e):'')}
document.addEventListener('change',ev=>{const id=ev.target.dataset&&ev.target.dataset.auein,e=id&&C.findAny(id),t=e&&(e.ausst||[]).find(x=>x.k==='spiegel');if(!t)return;if(!ev.target.value)delete t.ein;else{C.joints();const g=C.nische.grund(e,teile(e).find(x=>x.k==='spiegel'));if(g){C.renderProps();return C.say('Spiegelschrank lässt sich nicht versenken: '+g+'.')}t.ein=1}neu();C.say(t.ein?'Spiegelschrank in der Vorwand versenkt, Aussparung '+cm(t.w+.03)+' × '+cm(t.h+.032)+' cm.':'Spiegelschrank vor der Wand.')});
H.propsAdd.push((el,id)=>/^ZS/.test(id||'')&&el&&el.p&&moegl(el).length?block(el):'');
// Wand des Halters und Abstand ab der linken Ecke, vom Raum aus gesehen
function kanteVon(e,t){const r=raum(e);if(!r||t.seite)return null;const p=hX(e,t)([0,0]);return kanten(r).find(q=>{const v=sub(p,q.a),s=dot(v,q.u);return Math.abs(dot(v,q.d))<.012&&s>-.01&&s<q.L+.01})||null}
function lageVon(e,t){const q=kanteVon(e,t);return q?r4(q.L-dot(sub(hX(e,t)([0,0]),q.a),q.u)-t.w/2):null}
function lageSetzen(e,t,v){const q=kanteVon(e,t);if(!q)return;const s=Math.max(t.w/2,Math.min(q.L-t.w/2,q.L-v-t.w/2)),l=lokal(e)([q.a[0]+q.u[0]*s,q.a[1]+q.u[1]*s]);t.x=r4(l[0]);t.y=r4(l[1])}
function okSetzen(e,v){const dz=v-e.ok;e.ok=r4(v);if(art(e)==='lv')for(const x of e.ausst||[])if(x.k==='arm'||x.k==='unter')x.z=r4(x.z+dz)}
const neu=()=>{C.commit();C.renderPlan();C.renderProps()};
document.addEventListener('change',ev=>{const q=ev.target.dataset&&ev.target.dataset.auart;if(!q)return;const [id,k]=q.split(':'),e=C.findAny(id),va=ev.target.value;if(!e||!e.ausst)return;const n=name(e,k);
 if(va==='keine'){e.ausst=e.ausst.filter(t=>t.k!==k);neu();return C.say(n+' weggelassen. Ctrl+Z holt es zurück.')}
 if(!artSetzen(e,k,va)){C.renderProps();return C.say(VA[va]+': kein Platz an einer freien Wand.')}neu();const t=e.ausst.find(t=>t.k===k);C.say(name(e,k)+(t.hk?'':' '+cm(t.w)+' cm')+' gesetzt.')});
document.addEventListener('change',ev=>{const t=ev.target,q=t.dataset||{};if(q.auan){const [id,k]=q.auan.split(':'),e=C.findAny(id);if(!e||!e.ausst)return;
  if(t.checked){if(k==='hand'||k==='stange'){C.joints();const t=halter(e,k)||halter(e,k,'kurz')||halter(e,k,'haken');if(t)t.va=vaVon(t);if(!t){C.renderProps();return C.say(name(e,k)+': keine freie Wand gefunden.')}e.ausst=e.ausst.filter(x=>x.k!==k).concat(t)}else if(!e.ausst.some(x=>x.k===k)){C.joints();const s=std(e,k),g=k==='arm'&&art(e)==='lv'?'':platz(e,s,wand(e));e.ausst.push(s);if(g)C.say(name(e,k)+': '+g+', bitte prüfen.')}}else e.ausst=e.ausst.filter(x=>x.k!==k);return neu()}
 if(!q.au)return;const [id,k,f]=q.au.split(':'),e=C.findAny(id),v=parseFloat(String(t.value).replace(',','.'))/100;if(!e||!isFinite(v)||f!=='x'&&v<=0&&f!=='z'||v<0&&f!=='x'){C.renderProps();return C.say('Bitte ein Mass in cm eintippen.')}
 if(f==='ok')okSetzen(e,v);else{const x=(e.ausst||[]).find(x=>x.k===k);if(!x)return;if(f==='hw'){const l=lageVon(e,x);x.w=r4(v);if(l!=null)lageSetzen(e,x,l)}else if(f==='ho')x.z=r4(v-x.h);else if(f==='hl')lageSetzen(e,x,v);else x[f]=r4(v);if(istHalt(x)){x.fix=1;if(haltFrei(e,x,oeffn(e.lv))==='zu')C.say(name(e,k)+': steht vor einer Öffnung oder einem Apparat, bitte prüfen.')}}neu()});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-auwand]');if(!b)return;const [id,k]=b.dataset.auwand.split(':'),e=C.findAny(id),t=e&&(e.ausst||[]).find(x=>x.k===k);if(!t)return;
 const A=t.hk?haltOrte(e,k,[HAKEN.w],t.z,HAKEN):haltOrte(e,k,t.w<.45?[t.w]:undefined),h=kanteVon(e,t),i=h?A.findIndex(a=>{const q=kanten(raum(e))[a.i];return Math.hypot(...sub(q.a,h.a))<.01}):-1;if(!A.length||A.length===1&&i===0)return C.say('Keine andere Wand mit genug Platz.');e.ausst[e.ausst.indexOf(t)]={...A[(i+1)%A.length].t,...(t.va?{va:t.va}:{}),fix:1};neu()});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-auerg]');if(!b)return;const id=b.dataset.auerg;
 if(id==='alle')C.say(ergaenzen(C.nasszelle.raeume()));else if(/^R/.test(id)){const r=C.findAny(id);if(r)C.say(ergaenzen([r]))}else{const e=C.findAny(id);if(!e)return;C.joints();const a=setzen(e);C.commit();C.say('Ausstattung ergänzt.'+(a.length?' Nicht gesetzt: '+a.join('; ')+'.':''))}C.renderPlan();C.renderProps()});
H.ctx.push((el,id)=>el&&id&&C.kindOf(id)==='room'&&C.viewMode==='plan'&&offen(el).length?[{t:'Ausstattung Nasszelle ergänzen',f:()=>C.say(ergaenzen([el]))}]:null);
// Hinweis nur für Räume, die schon ein Nasszellenblatt haben
H.checks.push(()=>(C.M.nz||[]).flatMap(E=>{const r=C.M.rooms.find(q=>q.id===E.r),L=r&&C.lvOf(r.lv);return r&&offen(r).length?[['i',`${L?L.name+' ':''}${r.name}: Ausstattung der Nasszelle fehlt (Armaturen, Spiegelschrank, Unterbau, Betätigungsplatte).`,r.id]]:[]}));
const fix=f=>c=>{const r=C.M.rooms.find(x=>x.id===c[2]);return r?f(r):null};
C.hgFix.push([/Ausstattung der Nasszelle fehlt/,'Ausstattung ergänzen',fix(r=>ergaenzen([r],1))],[/Ausstattung der Nasszelle fehlt/,'Ohne lassen',fix(r=>{for(const e of offen(r))e.ausst=[];return'Bleibt ohne Ausstattung.'})]);
// Spiegelschrank vor Fenster oder Tür (Christian 26.12.2026: «Waschtisch mit Spiegelschrank kann kein Fenster darüber haben»): nur wo sich beide in Lage und Höhe überdecken
const vorOeffn=e=>{const t=e.p&&!e.ab&&teile(e).find(t=>t.k==='spiegel'),W=t&&wand(e);if(!W)return null;const X=Z.symXf(e),[w]=gross(e),ts=[-1,1].map(s=>dot(sub(X([w/2+t.x+s*t.w/2,W.y]),W.F.P),W.F.u)).sort((a,b)=>a-b);let best=null;
 for(const o of C.M.open){if(o.wall!==W.F.w.id||o.ab||o.art==='nische')continue;const z0=o.sill||0,b=Math.min(ts[1],o.t+o.w/2)-Math.max(ts[0],o.t-o.w/2),h=Math.min(t.z+t.h,z0+o.h)-Math.max(t.z,z0);if(b>.005&&h>.005&&(!best||b>best.b))best={o,b,h,t}}return best};
H.checks.push(()=>{const A=(C.M.symb||[]).filter(e=>e.ausst&&e.ausst.some(t=>t.k==='spiegel'));if(!A.length)return[];C.joints();return A.flatMap(e=>{const q=vorOeffn(e);if(!q)return[];const f=q.o.kind==='fenster',z=q.o.sill||0;
 return[['f',`${ort(e)}Spiegelschrank steht vor ${f?'dem Fenster':'der Tür'}${q.o.nr?' '+q.o.nr:''}: überdeckt ${cm(q.b)} cm in der Breite und ${cm(q.h)} cm in der Höhe (Schrank ${C.fm(q.t.z)} bis ${C.fm(q.t.z+q.t.h)} ab Boden, ${f?'Fenster':'Tür'} ${C.fm(z)} bis ${C.fm(z+q.o.h)}).`,e.id]]})});
C.hgFix.push([/Spiegelschrank steht vor (dem Fenster|der Tür)/,'Ohne Spiegelschrank',c=>{const e=C.findAny(c[2]);if(!e||!e.ausst)return null;e.ausst=e.ausst.filter(t=>t.k!=='spiegel');return'Spiegelschrank weggelassen, der Waschtisch bleibt.'}]);
C.ausst={vorOeffn,imWeg:(e,t)=>istHalt(t)&&haltFrei(e,t,oeffn(e.lv))==='zu',griffe,planZiehen,glasRichten,glasAnWand,WC,okSetzen,haltOrte,ziehen,halterFormen,teile,formen,plan,b3,block,setzen,ergaenzen,offen,mass,art,name,moegl,hatProdukt,wand,rinne,gefaelle,rinneZeichnen,rinneSetzen,rinneZiehen};
