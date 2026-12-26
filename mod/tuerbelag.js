// mod:tuerbelag – Bodenbelag in Türöffnungen und Fenstertüren (Christian 26.12.2026: «in der Türe eigentlich keine weisse Fläche, da dort
// auch Platten sind»). Eine Quelle für Grundriss, Einteilung (mod/auswahl.js), 1:20 (mod/nasszelle.js), 3D und Belagsmengen.
// Der Belag läuft durch die Öffnung. Haben beide Räume denselben Belag, bleibt die Fläche ohne Linie; sonst wechselt er dort, wo auch die
// Fuge im Unterlagsboden liegt: unter dem geschlossenen Türblatt (C.FU.tuerOf in mod/fugen.js). Nach aussen endet der Innenbelag an der
// Schwelle bzw. am Rahmen. Die Raumfläche (SIA 416) bleibt r.poly, nur die Belagsmenge rechnet die Öffnung mit (C.tuerBelag.m2).
const C=window.CAD,H=C.HOOKS;
const AUSSEN=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i,PUTZ=.003;
const wand=id=>C.M.walls.find(w=>w.id===id),daemm=w=>((C.WT[w.type]||{}).layers||[]).some(l=>l[0]==='daemm');
const raumBei=(lv,q)=>C.M.rooms.find(r=>r.lv===lv&&!r.ab&&r.poly&&r.poly.length>2&&!AUSSEN.test(r.name||'')&&C.inPoly(q,r.poly))||null;
const text=r=>String(C.bwd(r)[0]||'').trim().toLowerCase();
const mod=(a,n)=>((a%n)+n)%n;
// Gleicher Belag: gleicher Text und gleiches Produkt
function gleich(a,b){if(a===b)return true;if(text(a)!==text(b))return false;const A=C.auswahl,p=r=>A&&A.gilt(r)&&r.bod.p||null;return p(a)===p(b)}
// Laufen die Fugen der Einteilung durch die Türe weiter? Sonst sind die Platten unter dem Blatt geschnitten: Linie, wo die Einteilung gezeichnet ist
function durch(a,b){const A=C.auswahl;if(a===b||!A)return true;const p=A.raster(a),q=A.raster(b);if(!p&&!q)return true;if(!p||!q||p.vb!==q.vb)return false;
 const nah=(x,n)=>{const d=mod(x,n);return Math.min(d,n-d)<.002};if(Math.abs(p.PU-q.PU)>1e-4||Math.abs(p.PV-q.PV)>1e-4||Math.abs(p.u[0]*q.u[1]-p.u[1]*q.u[0])>1e-3)return false;
 const d=[p.o[0]-q.o[0],p.o[1]-q.o[1]];return p.vb==='kreuz'&&nah(d[0]*p.u[0]+d[1]*p.u[1],p.PU)&&nah(d[0]*p.v[0]+d[1]*p.v[1],p.PV)}
// Rahmenmitte einer Fenstertür (gleiche Lage wie openSym in index.html)
function rahmen(x,I){const n=I.ly.length,fd=.07;let f;if(x.lage==='innen')f=I.d[I.core]-fd;else if(x.lage==='daemm'){const k=I.ly[n-1][0]==='putz'?n-1:n;f=I.d[k]}else f=I.d[I.core+1];return f+fd/2}
// Öffnungen des Geschosses: je Öffnung die Stücke {r, P, d, df} und der Wechsel {a, b} oder null
function liste(lv){const o=[],T=C.FU?C.FU.tuerOf(lv):[];
 for(const x of C.M.open){if(x.kind!=='fenster'||x.ab||x.ph==='ab'||x.art||x.ea||(x.sill||0)>=.05)continue;const w=wand(x.wall);if(!w||w.lv!==lv||w.ab)continue;const I=C.infC.get(w.id)||C.info(w),n=I.d.length-1,d0=I.d[0],dn=I.d[n],s=Math.sign(d0-dn);
  T.push({op:x,I,d0,dn,h:x.w/2,df:rahmen(x,I),fix:1,side:[C.pt(I,x.t,d0+s*.1),C.pt(I,x.t,dn-s*.1)]})}
 for(const t of T){const {op,I,h}=t,w=wand(op.wall);if(!w||w.ab||op.art==='nische')continue;const R=t.side.map(q=>raumBei(lv,q));if(!R[0]&&!R[1])continue;
  let df=t.df;if(!(R[0]&&R[1])&&!t.fix){const di=R[0]?t.d0:t.dn,da=R[0]?t.dn:t.d0,s=Math.sign(di-da);
   if(daemm(w)){const kI=s>0?I.d[I.core]:I.d[I.core+1],k=Math.abs(kI-di)<Math.abs(I.d[I.core]+I.d[I.core+1]-kI-di)?kI:I.d[I.core]+I.d[I.core+1]-kI;df=k-s*(op.ea==='garage'?0:C.TUERD)/* Blockrahmen innen bündig, so dick wie das Blatt (mod/kontext3.js): Schwelle; Garagentor: am Torblatt */}
   else if(Math.abs(df-di)>Math.abs(da-di)/2)df=(di+da)/2}
  const q=(s,d)=>C.pt(I,op.t+s*h,d),S=[];[t.d0,t.dn].forEach((d,k)=>{if(!R[k]||Math.abs(d-df)<.002)return;const e=d+Math.sign(d-df)*PUTZ;S.push({r:R[k],P:[q(-1,e),q(1,e),q(1,df),q(-1,df)],m2:op.w*Math.abs(d-df)})});
  const zwei=!!(R[0]&&R[1]);o.push({op,R,S,df,gleich:zwei&&gleich(R[0],R[1]),durch:zwei&&durch(R[0],R[1]),zwei,a:q(-1,df),b:q(1,df)})}
 return o}
const von=r=>r&&r.poly?liste(r.lv).flatMap(x=>x.S.filter(s=>s.r===r)):[];
const m2=r=>von(r).reduce((s,x)=>s+x.m2,0);
// Grundriss: Flächen liegen unter den Räumen, die Linie des Wechsels über ihnen und unter Wand, Zarge und Blatt
function flaechen(lv,farbe){let o='';for(const x of liste(lv))for(const s of x.S){const f=farbe(s.r);if(f)o+=`<polygon data-tb="${C.esc(x.op.id)}" data-tbr="${C.esc(s.r.id)}" points="${C.PL(s.P)}" fill="${f}" stroke="none" pointer-events="none"/>`}return o}
H.planUnder.push(lv=>{if(C.viewMode==='fu')return'';let o='';const E=C.scale<=20||C.scale<=50&&C.M.belDruck;for(const x of liste(lv)){if(!x.zwei||x.gleich&&(x.durch||!E))continue;const a=C.W2S(x.a),b=C.W2S(x.b);o+=`<line data-tbw="${C.esc(x.op.id)}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.13)}" pointer-events="none"/>`}return o});
// Zwischen zwei Räumen setzt dieses Modul die Linie; sonst bleibt die Linie der Türdarstellung
const innen=x=>{const w=wand(x.wall),t=w&&C.FU&&C.FU.tuerOf(w.lv).find(q=>q.op===x);return!!t&&t.side.every(q=>raumBei(w.lv,q))};
C.tuerBelag={liste,von,m2,flaechen,innen};
