import {pcLaden} from './pcladen.js';
// mod:bad3 – Bad und Küche direkt im Plan (Christian 21.12.2026)
// 1. Vorwand: Rechtsklick auf eine Wand › «Vorwand anstellen». Gipsständer-Vorwand (Standard 15 cm) über die Länge der Apparate
//    an dieser Wand (WC mit Spülkasten, Lavabo, Dusche; nahe einer Ecke bis in die Ecke), Apparate hängen an der Vorwand.
//    Tiefe im Plan antippen und eintippen (Wand gewählt: Zahl an der Vorwand) oder rechts «Tiefe Vorwand»: die Vorwand wächst
//    vom Mauerwerk weg, die Apparate rücken mit. Die Raumfläche wird nachgeführt (Vorwand abgezogen, SIA 416 Konstruktionsfläche).
//    Die Vorwand ist eine echte Wand (Typ «VW <cm>», Gipsplatte zum Raum + Ständer/Installation) → Schraffur nach Bürolegende, 3D, Mengen.
// 2. Apparate an der Wandflucht: an der Wand stehende Apparate werden parallel zur Wand ausgerichtet (auch schräg), beim Setzen,
//    Verschieben, Drehen (Pfeil: Klick +90° behält die Wandflucht, Ziehen rastet auf die Wandflucht) und beim Speichern.
// 3. Küche: Hochschrank mit voller Kontur und Kreuz (Modulzeichnung von mod/moebel.js gilt wieder, mod/symbole2.js hatte sie
//    überschrieben). Module im Plan umsortieren: Küche wählen, Modul anfassen und ziehen – die anderen rücken nach.
// 4. Masskette quer durchs Gebäude: Massketten, die das Gebäude queren, bemassen alle Wandkanten und Öffnungen dazwischen
//    (von Hand gezogen); für schräge Gebäudeteile automatisch eine Kette rechtwinklig zur schrägen Wand (Befehl «masskette quer»).
// 5. Winkelfang ∥/⟂ (mod/fang2.js) auch für Linie/Polylinie (Zeichnen), Decke/Deckenrand und Treppe; Fluchtlinie in Verlängerung
//    von Wänden als Fang.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const DEG=Math.PI/180,BLAU='#0a84ff',r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */;
const esc=s=>C.esc(String(s??''));
const inPlan=()=>C.viewMode==='plan'&&!C.blatt;
const winfo=w=>C.infC.get(w.id)||C.info(w);
H.vorCommit=H.vorCommit||[];H.ctx=H.ctx||[];H.propsAdd=H.propsAdd||[];
const SYM=Z&&Z.SYM||{};
const sanit=s=>{const S=SYM[s.s];return !!(S&&S.wand&&!S.el&&(S.g==='Sanitär'||/^ap_/.test(s.s)||(S.g2||[]).includes('Sanitär')))};
const APP=s=>{const S=SYM[s.s];return !!(S&&S.wand&&!S.el&&(sanit(s)||/^(wc|wcsk|lavabo|lavabo2|lavabom|dusche|dusche120|wanne|urinal|bidet)/.test(s.s)))};
const symbs=lv=>(C.M.symb||[]).filter(s=>s.lv===lv);

/* ================= 1. Vorwand ================= */
const VWD=.15;// Standard 15 cm (Christian 21.12.2026: Gips, Ständerkonstruktion)
const tKey=d=>'VW'+Math.round(d*1000);
function vwDef(d){const cm=Math.round(d*1000)/10;return{k:tKey(d),cat:'wand',gr:'leicht',kurz:'VW '+cm,name:'Vorwand Gipsständer '+cm+' (Installation)',
 ly:[['andere',.0125,'Gipsplatte 12.5'],['install',r4(Math.max(.03,d-.025)),'Ständer / Installation'],['andere',.0125,'Gipsplatte 12.5']],putz:[0,0]}}// wie Gipsständerwand GSW (Bürolegende)
function ensureT(d){const df=vwDef(d),M=C.M;if(!M.typen)M.typen={};if(!M.typen[df.k])M.typen[df.k]=df;
 if(!C.WT[df.k])C.WT[df.k]={name:df.name,kurz:df.kurz,layers:df.ly.map(l=>l.slice()),putz:[0,0],gr:'leicht',ty:1};
 if(C.typen&&C.typen.apply)try{C.typen.apply()}catch(e){}return df.k}
H.start.push(()=>{for(const w of C.M.walls||[])if(w.vw)ensureT(w.vw.d)});
// Wandfläche einer Seite: P Punkt auf der Fläche (bei t=0), u Richtung, n Normale zum Raum hin, L Länge der Achse
function face(w,s){const I=winfo(w),dd=s>0?Math.max(...I.d):Math.min(...I.d);return{w,I,P:add(I.a,mul(I.n,dd)),u:I.u,n:mul(I.n,s>0?1:-1),L:I.L,s}}
// Grenzen der Fläche durch Querwände (Raumecken): t-Werte der Schnittpunkte mit anderen Wandflächen
function cuts(F){const o=[];for(const w of C.M.walls){if(w===F.w||w.lv!==F.w.lv||w.arc||w.vw)continue;const I=winfo(w);if(Math.abs(cr(I.u,F.u))<.25)continue;
 for(const dd of [Math.max(...I.d),Math.min(...I.d)]){const A=add(I.a,mul(I.n,dd)),den=cr(F.u,I.u);const t=cr(sub(A,F.P),I.u)/den,s2=cr(sub(A,F.P),F.u)/den;
  if(s2<-I.T-.05||s2>I.L+I.T+.05)continue;o.push(t)}}return o}
function appsAt(F){const o=[];for(const s of symbs(F.w.lv)){if(!APP(s))continue;const b=Z.geoS(s).box;if(!b)continue;
 const hs=b.map(c=>dot(sub(c,F.P),F.n)),ts=b.map(c=>dot(sub(c,F.P),F.u));const hmin=Math.min(...hs);
 if(hmin<-.3||hmin>.25||Math.max(...ts)<-.05||Math.min(...ts)>F.L+.05)continue;o.push({s,t0:Math.min(...ts),t1:Math.max(...ts),hmin})}return o}
// Seite der Wand mit Apparaten (sonst Seite des Klicks)
function sideFor(w,p){let best=null;for(const s of [1,-1]){const F=face(w,s),A=appsAt(F);if(A.length&&(!best||A.length>best.n))best={s,n:A.length}}
 if(best)return best.s;const I=winfo(w);return p&&dot(sub(p,I.a),I.n)<0?-1:1}
function vorwandAn(w,p,d,sF){d=d||VWD;const s=sF||sideFor(w,p),F=face(w,s),A=appsAt(F),cs=cuts(F);
 const tlo=Math.max(-.5,...cs.filter(t=>t<=.3)),thi=Math.min(F.L+.5,...cs.filter(t=>t>=F.L-.3));
 let ta=tlo,tb=thi;
 if(A.length){const a0=Math.min(...A.map(a=>a.t0)),a1=Math.max(...A.map(a=>a.t1));ta=a0-.05;tb=a1+.05;// 5 cm Rand (Plattenstoss)
  // Raumecke: nächste Querwand-Fläche auf der Raumseite der Apparate (Apparat darf leicht in die Wand ragen)
  const lo=cs.filter(t=>t<=a0+.15),hi=cs.filter(t=>t>=a1-.15);const c0=lo.length?Math.max(...lo):tlo,c1=hi.length?Math.min(...hi):thi;
  if(ta-c0<.35)ta=c0;if(c1-tb<.35)tb=c1}
 {const da=C.M.walls.find(x=>x.vw&&x.vw.h===w.id&&x.vw.s===s&&[x.a,x.b].map(q=>dot(sub(q,F.P),F.u)).sort((a,b)=>a-b).every((t,i)=>i?t>ta+.02:t<tb-.02));if(da){C.select(da.id);C.say('Hier steht schon eine Vorwand.');return da}}// mod:vorwandstd nie zwei hintereinander
 if(tb-ta<.2){C.say('Hier hat es keinen Platz für eine Vorwand.');return null}
 const k=ensureT(d);
 // Achse in der Mitte der Vorwand; Richtung so, dass Schicht 0 (Gipsplatte) zum Raum schaut (+n der Wand = Raum)
 const uu=[F.n[1],-F.n[0]],P0=add(add(F.P,mul(F.u,ta)),mul(F.n,d/2)),P1=add(add(F.P,mul(F.u,tb)),mul(F.n,d/2));
 const sameDir=dot(uu,F.u)>0,a=sameDir?P0:P1,b=sameDir?P1:P0;
 const v={id:C.nid('W'),lv:w.lv,a:a.map(r4),b:b.map(r4),type:k,vw:{h:w.id,s,d}};
 if(w.h)v.h=w.h;C.M.walls.push(v);
 // Apparate an die Vorwand: Rückseite an die Vorderkante
 let n=0;for(const ap of A){const sh=d-ap.hmin-Math.min(einWC(ap.s),d);ap.s.p=add(ap.s.p,mul(F.n,sh)).map(r4);ap.s.vw=v.id;delete ap.s.ovw;ausrichten(ap.s,F);n++}
 C.commit();C.select(v.id);
 C.say('Vorwand '+Math.round(d*100)+' cm (Gipsständer) angestellt'+(n?', '+n+(n===1?' Apparat hängt':' Apparate hängen')+' daran':'')+'. Tiefe: Zahl an der Vorwand antippen und eintippen.');
 return v}
// WC: Spülkasten steckt in der Vorwand (gestrichelt, mod/raumname.js einTiefe)
function einWC(e){const [w,d]=Z.symSize(e);if(e.s==='wc')return d>=.62?Math.min(.15,d-.47):0;if(e.s==='wcsk')return Math.min(.18,d*.26);return 0}
// Tiefe ändern: Vorwand wächst vom Mauerwerk weg, Apparate rücken mit
function setTiefe(v,d){if(!v||!v.vw||!(d>=.05&&d<=.6))return false;const h=C.M.walls.find(x=>x.id===v.vw.h);const d0=v.vw.d,dl=d-d0;if(Math.abs(dl)<1e-4)return true;
 let n;if(h){n=face(h,v.vw.s).n}else{const I=winfo(v);n=I.n}// ohne Bezugswand: +n der Vorwand = Raum
 v.a=add(v.a,mul(n,dl/2)).map(r4);v.b=add(v.b,mul(n,dl/2)).map(r4);v.type=ensureT(d);v.vw.d=d;
 for(const s of C.M.symb||[])if(s.vw===v.id)s.p=add(s.p,mul(n,dl)).map(r4);
 C.commit();C.say('Vorwand '+Math.round(d*100)+' cm – Apparate sind mitgerückt.');return true}
const parseD=t=>{let x=C.numv?C.numv(String(t)):parseFloat(String(t).replace(',','.'));if(!isFinite(x))return NaN;if(x>=2)x/=100;return x};
C.TXX=C.TXX||{};
C.TXX.vw={get:(id)=>{const v=C.M.walls.find(x=>x.id===id);return v&&v.vw?String(Math.round(v.vw.d*1000)/10):null},
 set:(id,f,t)=>{const v=C.M.walls.find(x=>x.id===id);const d=parseD(t);if(!v||!(d>=.05&&d<=.6))return C.say('Tiefe zwischen 5 und 60 cm eintippen.');setTiefe(v,d)}};
H.ctx.push((el,id,p)=>{if(!el||!id||C.kindOf(id)!=='wall'||!inPlan())return null;
 if(el.vw)return[{t:'Tiefe Vorwand ('+Math.round(el.vw.d*100)+' cm) …',f:async()=>{const r=C.frage?await C.frage({titel:'Tiefe Vorwand',text:'Tiefe in cm (Gipsständer). Die Apparate rücken mit.',wert:String(Math.round(el.vw.d*100))}):null;if(r!=null){const d=parseD(r);if(d>=.05&&d<=.6)setTiefe(el,d);else C.say('Tiefe zwischen 5 und 60 cm eintippen.')}}}];
 return[{t:'Vorwand anstellen (Gipsständer 15 cm)',f:()=>vorwandAn(el,p)}]});
H.propsAdd.push((el,id)=>{if(!el||!id||!el.vw||!el.vw.d)return '';return`<div class="row"><label>Tiefe Vorwand</label><input data-bad3vw="1" value="${Math.round(el.vw.d*1000)/10}" style="width:70px"> cm</div><p class="sub">Apparate an der Vorwand rücken mit. Auch im Plan: Zahl an der Vorwand antippen.</p>`});
document.getElementById('props')&&document.getElementById('props').addEventListener('change',ev=>{const t=ev.target;if(!t.dataset||!t.dataset.bad3vw)return;ev.stopPropagation();
 const v=C.sel&&C.M.walls.find(x=>x.id===C.sel);const d=parseD(t.value);if(v&&d>=.05&&d<=.6)setTiefe(v,d);else C.say('Tiefe zwischen 5 und 60 cm eintippen.')},true);
// Zahl der Tiefe an der Vorwand (am Bildschirm, wenn die Vorwand oder ein Apparat daran gewählt ist)
H.planDraw.push(lv=>{if(!inPlan()||C.printing)return '';let o='';
 for(const v of C.M.walls){if(v.lv!==lv||!v.vw)continue;const selA=C.sel&&(C.sel===v.id||(C.M.symb||[]).some(s=>s.id===C.sel&&s.vw===v.id));if(!selA)continue;
  // Mass quer über die Vorwand, neben dem gewählten Apparat, angeschrieben und auf der Mauerseite (Christian 26.12.2026: «was heisst 15 beim WC?»)
  const I=winfo(v),h=C.M.walls.find(x=>x.id===v.vw.h),n=h?face(h,v.vw.s).n:I.n,ap=C.sel!==v.id&&C.findAny(C.sel);let t=I.L/2;
  if(ap){const T=Z.geoS(ap).box.map(c=>dot(sub(c,I.a),I.u)),l=Math.max(0,Math.min(...T)),r=Math.min(I.L,Math.max(...T));t=I.L-r>l?(r+Math.min(I.L,r+.5))/2:(l+Math.max(0,l-.5))/2}
  const m=add(I.a,mul(I.u,t)),A=C.W2S(add(m,mul(n,-v.vw.d/2))),B=C.W2S(add(m,mul(n,v.vw.d/2))),l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,e=[(A[0]-B[0])/l,(A[1]-B[1])/l],txt='Vorwand '+Math.round(v.vw.d*1000)/10,bw=txt.length*6.4+12,ab=Math.abs(e[0])*bw/2+Math.abs(e[1])*9+7,q=[A[0]+e[0]*ab,A[1]+e[1]*ab];
  o+=`<g data-bad3vwm="${v.id}"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${BLAU}" stroke-width="1.2" pointer-events="none"/>`+
   `<circle cx="${A[0]}" cy="${A[1]}" r="2.2" fill="${BLAU}" pointer-events="none"/><circle cx="${B[0]}" cy="${B[1]}" r="2.2" fill="${BLAU}" pointer-events="none"/>`+
   `<rect x="${q[0]-bw/2}" y="${q[1]-9}" width="${bw}" height="18" rx="4" fill="#fff" stroke="${BLAU}" pointer-events="none"/>`+
   `<text data-tx="vw:${v.id}:d" x="${q[0]}" y="${q[1]+4}" text-anchor="middle" font-size="12" fill="${BLAU}" font-family="${C.FONT}" style="cursor:text">${txt}<title>Tiefe der Vorwand in cm: anklicken und eintippen</title></text></g>`}
 return o});
// Raumfläche: Vorwände aus dem Raumumriss ausschneiden (Grundumriss bleibt in r.vwBase)
function notch(poly,v){const h=C.M.walls.find(x=>x.id===v.vw.h);if(!h)return poly;const F=face(h,v.vw.s);
 const ts=[dot(sub(v.a,F.P),F.u),dot(sub(v.b,F.P),F.u)],t0=Math.min(...ts),t1=Math.max(...ts),N=poly.length;
 const xl=(P,u,A,B)=>{const w=sub(B,A),den=cr(u,w);if(Math.abs(den)<1e-9)return null;return add(P,mul(u,cr(sub(A,P),w)/den))};
 for(let i=0;i<N;i++){const a=poly[i],b=poly[(i+1)%N],e=sub(b,a),Le=len(e);if(Le<.05)continue;const eu=mul(e,1/Le);
  if(Math.abs(cr(eu,F.u))>.02)continue;const da=dot(sub(a,F.P),F.n),db=dot(sub(b,F.P),F.n);if(Math.abs(da)>.06||Math.abs(db)>.06)continue;
  const ta=dot(sub(a,F.P),F.u),dir=dot(eu,F.u)>0?1:-1;// Kante a→b in Flächenkoordinaten
  let e0=Math.min((t0-ta)*dir,(t1-ta)*dir),e1=Math.max((t0-ta)*dir,(t1-ta)*dir);e0=Math.max(0,e0);e1=Math.min(Le,e1);if(e1-e0<.02)continue;
  const dd=v.vw.d-da,onE=s=>add(a,mul(eu,s)),front=s=>add(onE(s),mul(F.n,dd));
  const prev=poly[(i-1+N)%N],next=poly[(i+2)%N],mid=[];let A=a,B=b;
  if(e0>.02)mid.push(onE(e0),front(e0));else A=xl(front(0),eu,prev,a)||front(0);
  if(e1<Le-.02)mid.push(front(e1),onE(e1));else B=xl(front(Le),eu,b,next)||front(Le);
  const out=[];for(let j=0;j<N;j++){if(j===i){out.push(A,...mid);continue}if(j===(i+1)%N){out.push(B);continue}out.push(poly[j])}
  return out.map(q=>[r4(q[0]),r4(q[1])])}
 return poly}
const pj=p=>JSON.stringify(p);
// Fläche: Raum minus Vorwand mit polygon-clipping (zur Laufzeit vom CDN), sonst Kante einkerben (notch)
let PC=null;(async()=>{try{const m={exports:await pcLaden()};PC=m.exports&&m.exports.difference?m.exports:null}catch(e){PC=null}})();
function vwQuad(v,back){const I=winfo(v),h=C.M.walls.find(x=>x.id===v.vw.h);const n=h?face(h,v.vw.s).n:I.n,m=add(I.a,mul(I.u,I.L/2)),c=v.vw.d/2;
 // Hinten bis ins Mauerwerk (back), seitlich 2 mm Zugabe
 const a=sub(I.a,mul(I.u,.002)),b=add(I.b,mul(I.u,.002));return[add(a,mul(n,-c-back)),add(b,mul(n,-c-back)),add(b,mul(n,c)),add(a,mul(n,c))]}
function minus(poly,vs){if(!PC)return null;try{let R=[[poly.concat([poly[0]])]];for(const v of vs){const q=vwQuad(v,.12);R=PC.difference(R,[[q.concat([q[0]])]])}
  let best=null,ba=0;for(const pg of R){const ring=pg[0].slice(0,-1),a=Math.abs(C.polyArea(ring));if(a>ba){ba=a;best=ring}}
  if(!best)return null;const out=best.map(q=>[r4(q[0]),r4(q[1])]);if((C.polyArea(out)>0)!==(C.polyArea(poly)>0))out.reverse();return out}catch(e){return null}}
function raeume(){const M=C.M;if(!M||!M.rooms)return;const by=new Map();
 for(const v of M.walls){if(!v.vw)continue;const h=M.walls.find(x=>x.id===v.vw.h);if(!h)continue;const I=winfo(v),F=face(h,v.vw.s);
  const m=add(add(I.a,mul(I.u,I.L/2)),mul(F.n,v.vw.d/2+.08));const r=M.rooms.find(r=>r.lv===v.lv&&C.inPoly(m,r.vwBase||r.poly));if(!r)continue;(by.get(r)||by.set(r,[]).get(r)).push(v)}
 for(const r of M.rooms){const vs=by.get(r);
  if(r.vwBase&&r.vwPoly&&pj(r.poly)!==r.vwPoly){r.vwBase=undefined;r.vwPoly=undefined}// von Hand geändert: das ist der neue Umriss
  if(!vs){if(r.vwBase){r.poly=r.vwBase;r.vwBase=undefined;r.vwPoly=undefined}continue}
  const base=r.vwBase||r.poly;let p=minus(base,vs);if(!p){p=base;for(const v of vs)p=notch(p,v)}
  if(pj(p)===pj(base)){continue}r.vwBase=base;r.poly=p;r.vwPoly=pj(p)}}
H.vorCommit.push(()=>{try{raeume()}catch(e){console.warn('bad3 raum',e)}});

/* ================= 2. Apparate an der Wandflucht ================= */
function wfaces(lv){const o=[];for(const w of C.M.walls){if(w.lv!==lv||w.arc)continue;for(const s of [1,-1])o.push(face(w,s))}return o}
// Rückseite des Symbols (lokal y = 0) liegt an der Fläche F: Drehung = Flucht der Wand
function ausrichten(s,F){const rot=Math.round(((Math.atan2(F.n[0],-F.n[1])/DEG)%360+360)%360*100)/100;if(Math.abs((((s.rot||0)-rot)%360+540)%360-180)<1e-3)return false;
 const bk=e=>{const b=Z.geoS(e).box;return mul(add(b[0],b[1]),.5)};const m0=bk(s),t=dot(sub(m0,F.P),F.u),h0=dot(sub(m0,F.P),F.n);
 s.rot=rot;const m1=bk(s),goal=add(add(F.P,mul(F.u,t)),mul(F.n,h0));s.p=add(s.p,sub(goal,m1)).map(r4);return true}
// Fläche, an der ein Apparat steht (Rückseite nahe, Winkel bis 12°)
function wandVon(s){const b=Z.geoS(s).box;if(!b)return null;const back=mul(add(b[0],b[1]),.5),bu=nrm(sub(b[1],b[0]));let best=null;
 for(const F of wfaces(s.lv)){const h=dot(sub(back,F.P),F.n),t=dot(sub(back,F.P),F.u);if(h<-.2||h>.12||t<-.1||t>F.L+.1)continue;const sn=Math.abs(cr(bu,F.u));if(sn>Math.sin(12*DEG))continue;
  const fr=dot(sub(mul(add(b[2],b[3]),.5),back),F.n);if(fr<=0)continue;// Vorderseite schaut in den Raum
  const sc=Math.abs(h)+sn;if(!best||sc<best.sc)best={F,sc}}return best&&best.F}
let DRAG=false;
H.vorCommit.push(()=>{if(DRAG)return;try{for(const s of C.M.symb||[]){if(!APP(s)||s.lv==null||s.ein/* mod:wandmoebel hält sie genau an der Nische */)continue;const F=wandVon(s);if(F)ausrichten(s,F)}}catch(e){console.warn('bad3 ausrichten',e)}});
// Drehpfeil: Klick +90° behält die Wandflucht, Ziehen rastet auf Wandfluchten (vor den 15°-Schritten)
H.down.unshift((e,p)=>{const g=e.target.closest&&e.target.closest('[data-zg="rot"]');if(!g||e.button!==0||!C.sel)return false;const el=C.findAny(C.sel);if(!el||!el.s||!SYM[el.s])return false;
 RT={el,p0:p,rot0:el.rot||0,moved:false};C.svg.setPointerCapture(e.pointerId);return true});
let RT=null;
function fluchten(el){const o=[];for(const w of C.M.walls){if(w.lv!==el.lv||w.arc)continue;const I=winfo(w);const dmin=Math.min(dist(el.p,I.a),dist(el.p,I.b),(()=>{const t=Math.max(0,Math.min(I.L,dot(sub(el.p,I.a),I.u)));return dist(el.p,add(I.a,mul(I.u,t)))})());if(dmin>2.5)continue;
 const b=Math.atan2(I.u[1],I.u[0])/DEG;for(let k=0;k<4;k++)o.push(((b+k*90)%360+360)%360)}return o}
H.move.unshift((e,p)=>{if(!RT)return false;const el=RT.el;if(!RT.moved&&dist(p,RT.p0)*C.pv.s<5)return true;RT.moved=true;
 const z=C.SYMB.drehZug(RT,el.p,p);if(z==null)return true;let a=((RT.rot0+z)%360+360)%360,lab='';
 if(!e.altKey){let best=null;for(const f of fluchten(el)){const df=Math.abs(((a-f)%360+540)%360-180);if(df<6&&(!best||df<best.df))best={f,df}}
  if(best){a=best.f;lab=' (Wandflucht)'}else a=Math.round(a/15)*15}
 el.rot=Math.round(((a%360)+360)%360*100)/100;C.say('Drehung '+el.rot+'°'+lab);C.renderPlan();return true});
H.up.unshift((e,p)=>{if(!RT)return false;const r=RT;RT=null;if(!r.moved){r.el.rot=Math.round((((r.el.rot||0)+90)%360)*100)/100;DRAG=true;try{C.commit()}finally{DRAG=false}C.say('Um 90° gedreht (Wandflucht bleibt). Pfeil ziehen = frei drehen.');return true}
 DRAG=true;try{C.commit()}finally{DRAG=false}return true});

/* ================= 3. Küche: Modulzeichnung, Module ziehen ================= */
// mod/symbole2.js (nach mod/moebel.js geladen) hatte die Küchenzeichnung ersetzt → Module (Hochschrank, GS …) waren unsichtbar.
if(C.moebel&&SYM.kueche){const MB=C.moebel,MODS=MB.MODS;
 const R=(x,y,w,h,thin,rr)=>['r',x,y,w,h,thin,rr||0],L=(pts,zu,thin)=>['l',pts,zu,thin],K=(cx,cy,r,thin=1)=>['c',cx,cy,r,thin],Tt=(x,y,s,h,a)=>['t',x,y,s,h,a];
// Plan = Modulliste, Modul für Modul. Hochschrank: volle Kontur und Kreuz von Ecke zu Ecke, ohne Arbeitsplatte und Oberschrank.
 const BO=(cx,cy)=>Tt(cx,cy,'BO',.09);
 function kDraw(w,d,e){const D=.6,S=MB.kSeg(e,w),o=[],hide=KD&&KD.e===e&&KD.moved?KD:null,Lf=MB.laeufe(S),U=(k,y)=>MB.ueb(e,k,y);
  // Arbeitsplatte je Lauf, an einer schrägen Wand genau bis zur Wand
  for(const [a0,a1] of Lf){const l=a0<1e-6,r=a1>w-1e-6;const xl=l?U('xa',0)+U('xa',D):0,xr=r?U('xb',0)+U('xb',D):0;if(!xl&&!xr){o.push(R(a0,0,a1-a0,D,0));continue}o.push(L([[a0-(l?U('xa',0):0),0],[a1+(r?U('xb',0):0),0],[a1+(r?U('xb',D):0),D],[a0-(l?U('xa',D):0),D]],1,0))}
  const inL=x=>Lf.some(q=>x>q[0]+1e-6&&x<q[1]-1e-6);
  S.forEach((s,n)=>{const {x0,x1}=s,cx=(x0+x1)/2,M_=MODS[s.m];
   if(hide&&s.i===hide.i&&s.i>=0)return;
   if(M_&&M_.hoch){o.push(R(x0,0,x1-x0,D,0),L([[x0,0],[x1,D]],0,0),L([[x1,0],[x0,D]],0,0));if(M_.k)o.push(R(cx-.13,D*.5-.07,.26,.13,1),Tt(cx,D*.5,M_.k,.09));return}
   if(s.m==='s')o.push(R(x0+.06,.08,.48,.42,0,.05),K(cx,.3,.02),K(cx,.04,.022,0),R(cx-.011,.055,.022,.07,0,.01));
   else if(s.m==='k'){o.push(R(x0+.03,.04,.54,.5,1));for(const [a,b,r] of [[.15,.15,.09],[.42,.15,.07],[.15,.4,.07],[.42,.4,.09]])o.push(K(x0+.03+a,.04+b-.01,r))}
   else if(s.m==='g')o.push(Tt(cx,D*.62,'GS',.09));else if(s.m==='bo')o.push(BO(cx,D*.62));
   if(s.m==='p'&&!inL(cx))o.push(R(x0,0,x1-x0,D,0));// Passstück am Hochschrank: Blende auf voller Höhe
   if(inL(x0))o.push(L([[x0,0],[x0,D]],0,1))});// Teilung
  // Blende zwischen rechtwinkligem Schrank und schräger Wand
  for(const [k,x,sg] of [['xa',0,-1],['xb',w,1]])if(U(k,0)>.003||U(k,D)>.003){o.push(L([[x,0],[x,D]],0,1));if(U(k,.58)>.003)o.push(L([[x,.58],[x+sg*U(k,.58),.58]],0,1),L([[x,D],[x+sg*U(k,D),D]],0,0))}
  if(!(e&&e.os===false))for(const [a0,a1] of MB.osRuns(e,Lf))if(a1-a0>.1)o.push(L([[a0,0],[a0,.35],[a1,.35],[a1,0]],0,2));
  return o}
 SYM.kueche.draw=(w,d,e)=>kDraw(w,d,e);
 // Kücheninsel (mod/insel.js): eine Platte, Module an der Front, Kochfeld 5 cm vom Rand, Kante unter dem Überstand gestrichelt
 function iDraw(w,d,e){if(!e||!e.s)e={s:'herdinsel',w,d};const y=Math.max(0,d-.6),U=(k,q)=>MB.ueb(e,k,q),o=[],hide=KD&&KD.e===e&&KD.moved?KD:null,S=MB.kSeg(e,w);
  o.push(L([[-U('xa',0),0],[w+U('xb',0),0],[w+U('xb',d),d],[-U('xa',d),d]],1,0));if(y>.02)o.push(L([[0,y],[w,y]],0,1));if(e.us>.005&&e.us<=y+1e-6)o.push(L([[0,e.us],[w,e.us]],0,2));
  S.forEach((s,n)=>{const {x0,x1}=s,cx=(x0+x1)/2;if(n)o.push(L([[x0,y],[x0,d]],0,1));if(hide&&s.i===hide.i&&s.i>=0)return;
   if(s.m==='s')o.push(R(x0+.06,y+.08,.48,.42,0,.05),K(cx,y+.3,.02),K(cx,y+.04,.022,0),R(cx-.011,y+.055,.022,.07,0,.01));
   else if(s.m==='k'){o.push(R(x0+.03,y+.05,.54,.5,1));for(const [a,b,r] of [[.15,.15,.09],[.42,.15,.07],[.15,.4,.07],[.42,.4,.09]])o.push(K(x0+.03+a,y+.05+b-.01,r))}
   else if(s.m==='g')o.push(Tt(cx,y+.37,'GS',.09));else if(s.m==='bo')o.push(BO(cx,y+.37))});
  return o}
 C.moebel.iDraw=iDraw;}
let KD=null;// Modul ziehen {e,i,j,p,...} – nur ein vorher angeklicktes Modul (mod:reihe); sonst verschiebt Ziehen die ganze Küche
function kLokal(e,p){const [w,d]=Z.symSize(e),a=(e.rot||0)*DEG,c=Math.cos(a),s=Math.sin(a),m=e.mir?-1:1,vx=p[0]-e.p[0],vy=p[1]-e.p[1];const x=c*vx+s*vy,y=-s*vx+c*vy;return[x/m+w/2,d/2-y]}
H.down.unshift((e,p)=>{if(!inPlan()||C.tool!=='sel'||e.button!==0||e.shiftKey||!C.sel||!C.moebel)return false;const el=C.findAny(C.sel);if(!C.moebel.isK(el))return false;const y0=C.moebel.yo(el);
 if(e.target.closest&&e.target.closest('[data-zg],[data-tx],.grip'))return false;
 const q=kLokal(el,p);const [w]=Z.symSize(el);if(q[0]<0||q[0]>w||q[1]<y0-.05||q[1]>y0+.65)return false;const i=C.moebel.modAt(el,p);if(i<0||!C.reihe||C.reihe.modul(el.id)!==i)return false;
 KD={e:el,i,j:i,p0:p,q0:q,moved:false};C.svg.setPointerCapture(e.pointerId);return true});
H.move.unshift((e,p)=>{if(!KD)return false;const q=kLokal(KD.e,p);if(!KD.moved&&dist(p,KD.p0)*C.pv.s<4)return true;KD.moved=true;KD.q=q;
 const n=C.moebel.modsOf(KD.e).length;KD.j=Math.max(0,Math.min(n-1,Math.floor((q[0]-(KD.e.pl||0))/.6)));C.renderPlan();return true});
H.up.unshift((e,p)=>{if(!KD)return false;const k=KD;KD=null;if(!k.moved){C.renderPlan();return true}
 const [w]=Z.symSize(k.e),ms=C.moebel.modsOf(k.e,w).slice();const m=ms.splice(k.i,1)[0];ms.splice(k.j,0,m);k.e.mods=ms;k.e.kl=w;C.commit();
 C.say(k.i===k.j?'Modul bleibt.':'Modul '+(C.moebel.MODS[m]||{n:m}).n+' an Stelle '+(k.j+1)+' – die anderen sind nachgerückt.');return true});
H.planDraw.push(lv=>{if(!KD||!KD.moved||KD.e.lv!==lv)return '';const e=KD.e,X=Z.symXf(e),[w,d]=Z.symSize(e);
 // Einfügestelle und gezogenes Modul (Vorschau)
 const ms=C.moebel.modsOf(e,w),xi=(e.pl||0)+KD.j*.6+(KD.j>KD.i?.6:0),Y=C.moebel.yo(e),A=C.W2S(X([xi,Y])),B=C.W2S(X([xi,Y+.6]));
 const x0=Math.max(0,Math.min(w-.6,KD.q[0]-.3)),pts=[[x0,Y],[x0+.6,Y],[x0+.6,Y+.6],[x0,Y+.6]].map(X).map(C.W2S);
 const nm=(C.moebel.MODS[ms[KD.i]]||{n:''}).n;const c=C.W2S(X([x0+.3,Y+.3]));
 return`<g pointer-events="none" class="hint"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${BLAU}" stroke-width="3"/>`+
  `<polygon points="${pts.map(q=>q.join(',')).join(' ')}" fill="${BLAU}" fill-opacity=".18" stroke="${BLAU}" stroke-width="1.5"/>`+
  `<text x="${c[0]}" y="${c[1]+4}" text-anchor="middle" font-size="11" fill="${BLAU}" font-family="${C.FONT}">${esc(nm)}</text></g>`});


/* ================= 4. Masskette quer durchs Gebäude ================= */
const isAWw=w=>/^AW/.test(w.type)||!!(C.WT[w.type]&&(C.WT[w.type].aw||(C.WT[w.type].layers||[]).some(l=>l[0]==='daemm')));
// Punkte auf der Strecke a→b: Schnitt mit allen Wandflächen (beide Seiten jeder Wand, Öffnungen im Schnitt: Leibungen),
// dazu Leibungen der Öffnungen in Wänden parallel zur Strecke (bis 2.5 m daneben). Sortiert, doppelte weg.
function querPunkte(lv,a,b){const u=nrm(sub(b,a)),L=dist(a,b),nn=[-u[1],u[0]],out=[];
 const opsW=w=>(C.M.open||[]).filter(o=>o.wall===w.id&&o.art!=='nische');
 for(const w of C.M.walls){if(w.lv!==lv||w.arc||w.bg)continue;const I=winfo(w);const den=cr(u,I.u);
  if(Math.abs(den)>.05){// Wand wird geschnitten
   for(const dd of [Math.max(...I.d),Math.min(...I.d)]){const A=add(I.a,mul(I.n,dd));const t=cr(sub(A,a),I.u)/den,sw=cr(sub(A,a),u)/den;if(t<-.01||t>L+.01||sw<-.02||sw>I.L+.02)continue;
    const inOp=opsW(w).some(o=>sw>o.t-o.w/2+.005&&sw<o.t+o.w/2-.005);if(inOp)continue;out.push(add(a,mul(u,t)))}
   // Öffnung im Schnitt: Leibungen
   for(const o of opsW(w)){for(const sv of [o.t-o.w/2,o.t+o.w/2]){const A=add(I.a,mul(I.u,sv));const tt=cr(sub(A,a),I.n)/cr(u,I.n);if(!isFinite(tt))continue;const X=add(a,mul(u,tt));
     const sw=dot(sub(X,I.a),I.u);if(tt<.02||tt>L-.02)continue;const cx=add(I.a,mul(I.u,Math.max(o.t-o.w/2,Math.min(o.t+o.w/2,sw))));if(Math.abs(dot(sub(X,I.a),I.n))>I.T/2+.01)continue;out.push(A)}}}
  if(Math.abs(den)<=.05||!out.length||true){// nicht geschnittene Wand in der Nähe (parallel oder schräg daneben): Leibungen ihrer Öffnungen
   const cut=Math.abs(den)>.05&&(()=>{const t=cr(sub(I.a,a),I.u)/den,sw=cr(sub(I.a,a),u)/den;return t>-.01&&t<L+.01&&sw>-.02&&sw<I.L+.02})();if(cut)continue;
   const hs=[I.a,I.b].map(q=>dot(sub(q,a),nn));const h=hs[0]*hs[1]<0?0:Math.min(...hs.map(Math.abs));if(h>3)continue;
   for(const o of opsW(w))for(const sv of [o.t-o.w/2,o.t+o.w/2]){const A=add(I.a,mul(I.u,sv));if(Math.abs(dot(sub(A,a),nn))>3)continue;const t=dot(sub(A,a),u);if(t<.02||t>L-.02)continue;out.push(A)}}}
 const all=[a,b,...out].sort((p,q)=>dot(sub(p,a),u)-dot(sub(q,a),u)),res=[];
 for(const q of all){if(res.length&&Math.abs(dot(sub(q,res[res.length-1]),u))<.01)continue;res.push(q.map(r4))}
 return res}
// Von Hand gezogene Kette mit zwei Punkten, die Wände quert → alle Wandkanten und Öffnungen dazwischen
H.dimSet=H.dimSet||[];
H.dimSet.push(d=>{try{if(!d||d.quer||d.auto||!d.pts||d.pts.length!==2||!d.dir)return;const [a,b]=d.pts;if(dist(a,b)<1)return;
 const P=querPunkte(d.lv||C.M.cur,a,b);if(P.length<=3)return;// nur wenn mindestens eine Wand quer dazwischen liegt
 d.pts=P;d.quer=1;setTimeout(()=>C.say('Masskette quer: '+(P.length-1)+' Masse – alle Wände und Öffnungen dazwischen bemasst.'),0)}catch(e){console.warn('bad3 quer',e)}});
// Schräge Gebäudeteile: Kette rechtwinklig zu den Querwänden, parallel zur schrägen Wand, quer durchs Gebäude
function querKette(w){const lv=w.lv,I=winfo(w);
 // innen = Seite mit Räumen
 const mid=add(I.a,mul(I.u,I.L/2));let sg=1;const tst=add(mid,mul(I.n,I.T/2+.5));if(!(C.M.rooms||[]).some(r=>r.lv===lv&&C.inPoly(tst,r.poly)))sg=-1;
 const inn=mul(I.n,sg),O=add(mid,mul(inn,-(Math.max(...I.d.map(Math.abs))+.001)));// Aussenkante der Wand, Mitte
 // quer durchs Gebäude (rechtwinklig zur schrägen Wand) bis zur äussersten Aussenwand
 let tmax=0;for(const x of C.M.walls){if(x.lv!==lv||x===w||x.arc||!isAWw(x))continue;const J=winfo(x),den=cr(inn,J.u);if(Math.abs(den)<.05)continue;
  for(const dd of [Math.max(...J.d),Math.min(...J.d)]){const A=add(J.a,mul(J.n,dd)),t=cr(sub(A,O),J.u)/den,sw=cr(sub(A,O),inn)/den;if(sw<-.02||sw>J.L+.02||t<.3||t>60)continue;tmax=Math.max(tmax,t)}}
 if(tmax<1)return null;const a=O,b=add(O,mul(inn,tmax));
 const P=querPunkte(lv,a,b);if(P.length<3)return null;
 // Kette ausserhalb, neben dem Wandende (auf der Seite von a)
 const end=dot(sub(I.a,mid),I.u)<0?I.a:I.b,eu=nrm(sub(end,mid)),base=add(end,mul(eu,1.6));
 const d={id:C.nid('D'),lv,pts:P,dir:inn.slice(),base,quer:1};C.M.dims.push(d);return d}
function schraeg(w){const I=winfo(w),a=((Math.atan2(I.u[1],I.u[0])/DEG)%90+90)%90;return a>3&&a<87}
function querAlle(){const lv=C.M.cur;let n=0;const ws=C.M.walls.filter(w=>w.lv===lv&&!w.arc&&!w.vw&&isAWw(w)&&schraeg(w)&&winfo(w).L>=2);
 const seen=[];for(const w of ws){const I=winfo(w);if(seen.some(u=>Math.abs(cr(u,I.u))<.02))continue;// je Richtung eine Kette
  if((C.M.dims||[]).some(d=>d.quer&&d.lv===lv&&d.dir&&Math.abs(cr(d.dir,I.u))<.02))continue;if(querKette(w)){n++;seen.push(I.u)}}
 if(n)C.commit();return n}
H.commands.push(s=>{if(/^(masskette quer|quer bemassen|massketten quer|mass quer)$/.test(s)){const n=querAlle();return n?n+(n===1?' Masskette':' Massketten')+' quer durchs Gebäude (schräge Teile): alle Wände und Öffnungen dazwischen.':'Keine schräge Aussenwand ohne Querkette gefunden. Von Hand: Masskette mit zwei Punkten quer durchs Gebäude ziehen.'}});
H.ctx.push((el,id)=>{if(!el||!id||C.kindOf(id)!=='wall'||el.vw||!inPlan()||!schraeg(el))return null;return[{t:'Masskette quer durchs Gebäude',f:()=>{const d=querKette(el);if(d){C.commit();C.say('Masskette quer: '+(d.pts.length-1)+' Masse.')}else C.say('Hier liegt nichts quer dazu.')}}]});

/* ================= 5. Winkelfang für Linie (Anzeige; Fang selbst in mod/zeichnen2d.js mySnap) ================= */
H.planDraw.push(lv=>{const r=C.bad3F2;if(!r||!r.f2||C.tool!=='zeichnen'||!inPlan()||lv!==C.M.cur)return '';const {a,u,par}=r.f2;
 const A=C.W2S(add(a,mul(u,-200))),B=C.W2S(add(a,mul(u,200))),q=C.W2S(r.p);
 return`<g class="hint" pointer-events="none" data-bad3f2="${par?'par':'perp'}"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#e8590c" stroke-width="1" stroke-dasharray="6 4"/><text x="${q[0]+12}" y="${q[1]-10}" font-size="13" font-weight="700" fill="#e8590c" font-family="${C.FONT}">${par?'∥':'⟂'}</text></g>`});
H.toolOpt.push(t=>{if(t!=='zeichnen')C.bad3F2=null;return ''});
C.bad3={querPunkte,querKette,querAlle,get PC(){return PC},raeume,vorwandAn,setTiefe,face,appsAt,notch,ausrichten,wandVon,VWD,ensureT,cuts,einWC/* mod:vorwandstd */};
