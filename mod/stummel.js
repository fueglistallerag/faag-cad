// mod:stummel – Christian 22.12.2026: «eine Wand über eine Aussenwand rausgeht, dann läuft sie sicher nicht auf der anderen Seite weiter».
// Wird eine Wand gezeichnet oder verschoben und ihr Ende ragt durch eine Aussenwand hinaus (höchstens halbe Wandstärke + 1.50 m),
// endet sie an der Achse der Aussenwand; die Wandverbindung (T-Stoss) schliesst sie dort sauber. Längere Wände nach aussen
// (z. B. Mauer in den Garten) bleiben, wie sie gezeichnet sind.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const lage=w=>w.a.join(',')+'|'+w.b.join(',')+'|'+w.lv+'|'+w.type;
const ende=(w,k)=>w[k].join(',');
const aussen=w=>{if(/^AW/i.test(w.type||''))return true;const t=C.WT&&C.WT[w.type];return !!(t&&t.layers&&t.layers.some(l=>l[0]==='daemm'))};
let PREV=null;
function merk(){PREV=new WeakMap();for(const w of (C.M&&C.M.walls)||[])PREV.set(w,{l:lage(w),a:ende(w,'a'),b:ende(w,'b')})}
// Schnitt der Strecke o→e mit der Achse von A: Anteil t auf o→e (0..1) und u auf A (0..1)
function schnitt(o,e,A){const r=sub(e,o),s=sub(A.b,A.a),d=cr(r,s);if(Math.abs(d)<1e-9)return null;const q=sub(A.a,o),t=cr(q,s)/d,u=cr(q,r)/d;return{t,u}}
function kuerzen(w,ende,W){const o=ende==='b'?w.a:w.b,e=w[ende],L=len(sub(e,o));if(L<.05)return false;let best=null;
 for(const A of W){if(A===w||A.lv!==w.lv||A.ab||!aussen(A))continue;const x=schnitt(o,e,A);if(!x)continue;
  const tol=.02/L;if(x.t<=tol||x.t>=1-1e-6||x.u<-1e-6||x.u>1+1e-6)continue;// echt durch die Achse
  const ueber=(1-x.t)*L,max=(C.tw?C.tw(A):.35)/2+1.5;if(ueber<.01||ueber>max)continue;
  if(!best||x.t<best.t)best={t:x.t}}
 if(!best)return false;w[ende]=[o[0]+(e[0]-o[0])*best.t,o[1]+(e[1]-o[1])*best.t];return true}/* exakt, nicht runden */
H.vorCommit=H.vorCommit||[];
H.vorCommit.push(()=>{const M=C.M,zu=C.stummel.zu;C.stummel.zu=null;/* mod:fang2 nach dem Drehen geschlossene Enden, gilt für dieses eine Speichern */if(!M||!PREV||C.stummel.aus/* mod:abrunden ausdrücklich gestutzt/verlängert */)return;const W=M.walls||[];let n=0;
 for(const w of W){if(w.ab||!w.a||!w.b||(zu&&zu.has(w)))continue;const p=PREV.get(w);if(p&&p.l===lage(w))continue;
  // nur neu gezeichnete Wände und gezogene Wandenden; ganze Wand verschoben/gedreht/gespiegelt bleibt, wie sie ist
  const ks=!p?['a','b']:['a','b'].filter(k=>p[k]!==ende(w,k));if(p&&ks.length!==1)continue;
  for(const e of ks)if(kuerzen(w,e,W))n++}
 if(n&&C.say)C.say(n===1?'Wand endet an der Aussenwand (nicht darüber hinaus).':n+' Wandenden an der Aussenwand gekürzt.')});
H.refresh.push(merk);H.start.push(merk);
C.stummel={kuerzen,aussen};
