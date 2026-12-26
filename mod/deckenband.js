// mod:deckenband – Dämmung einer Wand, die unter einer durchlaufenden Betondecke steht (Christian 25.12.2026: «Isolation hört einfach auf»).
// Läuft die Decke auf beiden Seiten des Dämmbands weiter (z. B. Wand Bad | Garage, darüber Wohnen), trennt das Band die Decke:
// Kragplattenanschluss wie mod/huelle.js (Vorgabe 'kpa'), gleich im Schnitt 1:50 und in allen Detailplänen 1:20 (selbe Schnittdaten).
// Das Band endet an OK Rohdecke, darüber läuft der Bodenaufbau durch. Letzter Haken: erst wenn alle Decken im Schnitt stehen.
const C=window.CAD,H=C.HOOKS;
function band(D){const E=D&&D.E;if(!E||!E.cut)return;const cuts=D.cuts,B=cuts.filter(c=>c.mat==='beton'&&!c.poly&&!c.thin&&c.u0!=null&&c.z1-c.z0>.1&&c.z1-c.z0<.8&&c.u1-c.u0>.3);if(B.length<2)return;
 for(const c of cuts.slice()){if(c.mat!=='daemm'||c.poly||c.thin||c.kpa||c.kpaU||c.ty||c.sockel||c.u0==null||c.u1-c.u0>.45||c.u1-c.u0<.03)continue;
  for(const l of B){if(Math.abs(l.u1-c.u0)>.012||l.z0<c.z0+.05||c.z1<l.z1-.012)continue;const r=B.find(q=>Math.abs(q.u0-c.u1)<.012&&Math.abs(q.z0-l.z0)<.012&&Math.abs(q.z1-l.z1)<.012);if(!r)continue;
   // darüber steht die Aussenwand weiter: dann ist es eine auskragende Decke, das Band bleibt oben stehen
   const z1=c.z1;c.z1=l.z0;cuts.push({...c,z0:l.z0,z1:l.z1,kpa:1,kpaL:{u:(c.u0+c.u1)/2,z:l.z0,art:'kpa'}});
   const auf=q=>q.thin&&!q.poly&&q.z0>=l.z1-.012&&q.z0<l.z1+.05;// Bodenaufbau darüber auf beiden Seiten
   if(z1>l.z1+.012&&!(cuts.some(q=>auf(q)&&q.u0<c.u0-.05&&q.u1>c.u0-.012)&&cuts.some(q=>auf(q)&&q.u1>c.u1+.05&&q.u0<c.u1+.012)))cuts.push({...c,z0:l.z1,z1});break}}
 boden(cuts)}
// Der Kern unterbricht den Bodenaufbau an jedem Bauteil, das hineinragt. Steht dort am Schluss nichts mehr, läuft er durch (Boden ohne Loch).
function boden(cuts){const T=cuts.filter(c=>c.thin&&!c.poly&&c.u0!=null&&c.u1-c.u0>.02).sort((a,b)=>a.u0-b.u0);
 for(const a of T){if(a.weg)continue;for(const b of T){if(b===a||b.weg||b.mat!==a.mat||Math.abs(b.z0-a.z0)>.002||Math.abs(b.z1-a.z1)>.002)continue;const g=b.u0-a.u1;if(g<.004||g>.3)continue;const z=(a.z0+a.z1)/2,u=(a.u1+b.u0)/2;
   if(cuts.some(c=>!c.weg&&(c.poly?C.inPoly([u,z],c.poly):c.u0<u&&c.u1>u&&c.z0<z&&c.z1>z)))continue;a.u1=b.u1;b.weg=1}}
 for(let i=cuts.length-1;i>=0;i--)if(cuts[i].weg)cuts.splice(i,1)}
H.start.push(()=>setTimeout(()=>H.elevPost.push(band),0));
C.deckenband=band;
