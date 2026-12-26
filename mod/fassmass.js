// mod:fassmass – Fassaden mit Horizontalmassen und Materialangabe (Plankontrolle 911 A12, 24.12.2026:
// «Fassaden haben keine Horizontalmasse und keine Materialangaben»).
// – Unter dem Terrain zwei Massketten: Eckpunkte der Fassade (jede sichtbare Fassadenfläche, Vor- und Rücksprünge)
//   und die Gesamtlänge. Nur Ansichten, nicht im Schnitt.
// – Material je Fassadenfläche aus dem Wandtyp: verputzte Wand → «Aussenputz», sonst die äusserste Schicht.
//   Gleiches Material wird einmal angeschrieben, auf der grössten Fläche.
const C=window.CAD,H=C.HOOKS;
const T=mm=>C.T(mm),lw=w=>C.lw?C.lw(w):1,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fm=v=>C.fmD?C.fmD(v):(+v).toFixed(2);
function material(wid){const w=(C.M.walls||[]).find(x=>x.id===wid);if(!w)return null;const t=C.WT&&C.WT[w.type];if(!t||!t.layers||!t.layers.length)return null;
 if(t.gr&&t.gr!=='aussen'&&!t.ty)return null;
 if(t.putz&&+t.putz[1]>0)return 'Aussenputz';const L=t.layers[t.layers.length-1];return L&&L[2]?L[2]:null}
function punkte(D){const all=D.items.filter(i=>i.t==='f'&&i.u1>i.u0&&i.z1>i.z0);if(!all.length)return null;
 // Stücke derselben Wand (durch Fenster geteilt) zu einer Fläche zusammenfassen
 const G=new Map();all.forEach(i=>{const k=(i.wid||'?'+i.z0.toFixed(1))+'|'+i.d.toFixed(1);const g=G.get(k);if(!g)G.set(k,{...i});else{g.u0=Math.min(g.u0,i.u0);g.u1=Math.max(g.u1,i.u1);g.z0=Math.min(g.z0,i.z0);g.z1=Math.max(g.z1,i.z1)}});
 const F=[...G.values()];let a=Math.min(...F.map(i=>i.u0)),b=Math.max(...F.map(i=>i.u1));
 // Umriss von vorne: wo wechselt die vorderste Fläche (Vor-/Rücksprung) oder beginnt/endet das Gebäude
 const P=[],st=.02;let prev;for(let u=a;u<=b+st/2;u+=st){const h=F.filter(i=>i.u0<=u+1e-6&&i.u1>=u-1e-6);const d=h.length?Math.min(...h.map(i=>i.d)):null;
  if(prev===undefined||(d===null)!==(prev===null)||(d!==null&&Math.abs(d-prev)>.1))P.push(d===null?u-st:u);prev=d}
 if(!P.length||Math.abs(P[P.length-1]-b)>.05)P.push(b);
 const Wf=F.filter(i=>i.wid);if(Wf.length){P.push(Math.min(...Wf.map(i=>i.u0)),Math.max(...Wf.map(i=>i.u1)))}// Wandenden (Balkon, Vordach ragen darüber hinaus)
 const Q=[];P.sort((x,y)=>x-y).forEach(u=>{if(!Q.length||u-Q[Q.length-1]>.1)Q.push(u)});
 const vis=F.filter(i=>i.wid&&i.u1-i.u0>.25&&i.z1-i.z0>1&&!F.some(j=>j!==i&&j.d<i.d-.05&&j.u0<=i.u0+.02&&j.u1>=i.u1-.02&&j.z0<=i.z0+.05&&j.z1>=i.z1-.05));
 return{P:Q,fl:vis,all:F,z:Math.min(...F.map(i=>i.z0))}}
function kette(P,z,fs){const W=C.W2S;let o='';const a=W([P[0],z]),b=W([P[P.length-1],z]);
 o+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${C.massF()}" stroke-width="${lw(.13)}"/>`;
 P.forEach(u=>{const c=W([u,z]),k=T(1.2);o+=`<line x1="${(c[0]-k).toFixed(1)}" y1="${(c[1]+k).toFixed(1)}" x2="${(c[0]+k).toFixed(1)}" y2="${(c[1]-k).toFixed(1)}" stroke="${C.massF()}" stroke-width="${lw(.35)}"/><line x1="${c[0].toFixed(1)}" y1="${(c[1]-T(1.5)).toFixed(1)}" x2="${c[0].toFixed(1)}" y2="${(c[1]+T(1.5)).toFixed(1)}" stroke="${C.massF()}" stroke-width="${lw(.13)}"/>`});
 for(let i=0;i+1<P.length;i++){const d=P[i+1]-P[i];if(d<.05)continue;const c=W([(P[i]+P[i+1])/2,z]);const px=Math.abs(W([P[i+1],z])[0]-W([P[i],z])[0]);
  const t=fm(d);if(px<t.length*fs*.55)continue;o+=`<text x="${c[0].toFixed(1)}" y="${(c[1]-T(.8)).toFixed(1)}" text-anchor="middle" fill="${C.massF()}" font-size="${fs.toFixed(1)}" font-family="${C.FONT||'Arial,Helvetica,sans-serif'}">${t}</text>`}
 return o}
let LETZT=0;
C.fassmassEnde=D=>{const R=punkte(D);if(!R)return 0;const dz=T(7)/(C.W2S([0,0])[1]-C.W2S([0,1])[1]||1);return R.z-dz*(R.P.length>2?2.2:1.2)};// unterste Kette; darunter die Fensterbreiten (mod:werk50)
C.fassmassZ=D=>{if(C.viewMode!=='ansicht'||!punkte(D))return 0;const dz=T(7)/(C.W2S([0,0])[1]-C.W2S([0,1])[1]||1),n=C.werk50FassZeilen?C.werk50FassZeilen(D).length:0;return C.fassmassEnde(D)-dz*(1.7+(n?n+.15:0))};
H.elevDraw.push(D=>{if(C.viewMode!=='ansicht')return'';const R=punkte(D);if(!R)return'';const{P,fl}=R;const fs=Math.max(7,T(2.2));
 const sc=C.scale||100,dz=T(7)/(C.W2S([0,0])[1]-C.W2S([0,1])[1]||1);// 7 mm auf dem Blatt in Meter
 const zg=R.z,z1=zg-dz*1.2,z2=z1-dz;LETZT=P.length>2?z2:z1;let o='<g data-fassmass="1" pointer-events="none">';
 if(P.length>2)o+=kette(P,z1,fs);o+=kette([P[0],P[P.length-1]],P.length>2?z2:z1,fs);
 // Material: je Material einmal, auf der grössten sichtbaren Fläche an einer Stelle ohne Fenster/Tor
 const HK=C.werk50Hoehe&&C.werk50Hoehe(D),br=T(1)/(C.W2S([1,0])[0]-C.W2S([0,0])[0]||1);// Höhenkette der Fenster (mod:werk50), 1 mm auf dem Blatt in Meter
 const frei=(u,z,i)=>!(HK&&Math.abs(u-HK.u)<12*br&&z>Math.min(...HK.Z)-.2&&z<Math.max(...HK.Z)+.2)&&!D.items.some(j=>j!==i&&(j.o||j.t!=='f')&&j.z0!==undefined&&j.u0-.15<u&&j.u1+.15>u&&j.z0-.15<z&&j.z1+.15>z)&&!R.all.some(j=>j!==i&&j.d<i.d-.05&&j.u0<u&&j.u1>u&&j.z0<z&&j.z1>z);
 const M=new Map();fl.forEach(i=>{const m=material(i.wid);if(!m)return;const A=(i.u1-i.u0)*(i.z1-i.z0);(M.get(m)||M.set(m,[]).get(m)).push({A,i})});
 M.forEach((L,m)=>{L.sort((a,b)=>b.A-a.A);let at=null;for(const {i} of L){for(const fz of [.75,.5,.25,.9])for(const fu of [.5,.3,.7,.15,.85]){const u=i.u0+(i.u1-i.u0)*fu,z=i.z0+(i.z1-i.z0)*fz;if(!at&&frei(u,z,i))at=[u,z]}if(at)break}
  if(!at)return;const c=C.W2S(at);o+=`<text x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}" text-anchor="middle" font-size="${fs.toFixed(1)}" font-style="italic" font-family="${C.FONT||'Arial,Helvetica,sans-serif'}" data-fassmat="1">${esc(m)}</text>`});
 return o+'</g>'});
