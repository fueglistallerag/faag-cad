// mod:fassade4 – Fassade zeigt nur die sichtbare Aussenhülle (Christian 21.12.2026: «die Treppe schaut in die Fassade,
// bei den Fenstern hat es Linien»).
// Ursache in elevData(): die Ansicht malte alle Bauteile nach ihrer nächsten Tiefe übereinander (Maleralgorithmus) –
//  1. Wände ohne Aussendämmung endeten unter der Decke: in der Lücke der Deckenstirn schienen Treppen und Innenwände durch
//     (Kern, mod:fassade4: Wandfläche in der Ansicht bis zur nächsten Rohdecke bzw. über die Dachdecke).
//  2. Innenwände, die bis in die Aussenwand oder an deren Aussenkante gezeichnet sind, lagen gleich weit vorne wie die Fassade
//     und wurden als senkrechte Streifen neben den Fenstern gezeichnet; Treppen hinter Fenstern ebenso.
//  3. Erweiterungen, die nach dem Kern über alles zeichnen (Fenstertypen, Einbauten, Fallrohre), zeigten auch verdeckte Teile.
// Hier (Haken elevPost, nur Ansicht): Innenwände samt Türen und Treppen im Gebäude fallen weg, und jedes Element, das ganz
// hinter näheren Flächen liegt, wird aus der Liste genommen – dann zeichnet es auch keine Erweiterung mehr.
const C=window.CAD,H=C.HOOKS;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];

function ana(){try{return C.huelle&&C.huelle.ana&&C.huelle.ana()}catch(e){return null}}
// Punkt ausserhalb des Umrisses des Geschosses li?
function aussen(A,li,q){const k=A.at(q);return k<0||!A.IN[li]||!A.IN[li][k]}
// Wand innen = keine ihrer beiden Längsseiten liegt draussen (Proben 15 cm vor der Fläche, ohne die Enden)
const INNEN=new Map();
function innenwand(A,w){const key=w.id+'|'+w.a+'|'+w.b+'|'+w.type+'|'+A.N;if(INNEN.has(key))return INNEN.get(key);
 const I=C.infC.get(w.id),li=C.M.levels.findIndex(l=>l.id===w.lv);let r=false;
 if(I&&li>=0&&I.L>.3){const n=I.d.length-1,s0=I.d[0]>I.d[n]?1:-1,N=9;let a=0,b=0;
  for(let k=0;k<N;k++){const s=I.L*(.12+.76*k/(N-1));if(aussen(A,li,C.pt(I,s,I.d[0]+s0*.15)))a++;if(aussen(A,li,C.pt(I,s,I.d[n]-s0*.15)))b++}
  r=Math.max(a,b)<=N*.3}
 if(INNEN.size>2000)INNEN.clear();INNEN.set(key,r);return r}
const box=i=>{if(i.pts){const us=i.pts.map(q=>q[0]),zs=i.pts.map(q=>q[1]);const e=i.offen?.001:0;return[Math.min(...us)-e,Math.max(...us)+e,Math.min(...zs)-e,Math.max(...zs)+e]}// offene Linie: auch waagrecht/senkrecht eine Fläche
 return i.u0===undefined?null:[i.u0,i.u1,i.z0,i.z1]};
// ist das Rechteck r ganz von den Rechtecken R bedeckt?
function bedeckt(r,R){if(!R.length)return false;const [u0,u1,z0,z1]=r;if(!(u1>u0&&z1>z0))return false;
 const us=[u0,u1],zs=[z0,z1];for(const q of R){if(q[0]>u0&&q[0]<u1)us.push(q[0]);if(q[1]>u0&&q[1]<u1)us.push(q[1]);if(q[2]>z0&&q[2]<z1)zs.push(q[2]);if(q[3]>z0&&q[3]<z1)zs.push(q[3])}
 us.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);
 for(let a=0;a<us.length-1;a++){if(us[a+1]-us[a]<1e-5)continue;const cu=(us[a]+us[a+1])/2;
  for(let b=0;b<zs.length-1;b++){if(zs[b+1]-zs[b]<1e-5)continue;const cz=(zs[b]+zs[b+1])/2;if(!R.some(q=>cu>=q[0]-1e-4&&cu<=q[1]+1e-4&&cz>=q[2]-1e-4&&cz<=q[3]+1e-4))return false}}
 return true}

function post(D){const E=D&&D.E;if(!E||E.cut||C.viewMode!=='ansicht'||!D.items)return;const M=C.M,items=D.items,A=ana();
 const weg=new Set(),wand=new Map(M.walls.map(w=>[w.id,w]));
 if(A){
  // 1. Innenwände samt ihren Öffnungen
  for(const i of items){if(!i.wid)continue;const w=wand.get(i.wid);if(w&&innenwand(A,w))weg.add(i)}
  // 2. Treppen im Gebäude (Aussentreppen bleiben)
  const raus=[];for(const st of M.stairs||[]){const li=M.levels.findIndex(l=>l.id===st.lv);if(li<0)continue;if(aussen(A,li,st.a)){const U=q=>dot([q[0]-E.O[0],q[1]-E.O[1]],E.u);raus.push(U(st.a))}}
  for(const i of items){if(!i.stair)continue;const b=box(i);if(!raus.length||!b||!raus.some(u=>u>b[0]-6&&u<b[1]+6))weg.add(i)}}
 // 2b. eine Wand = eine Fläche: alle Stücke (neben, unter, über den Fenstern) erhalten die Tiefe der Wand. Bei schrägen
 //     Wänden hatte jedes Stück seine eigene Tiefe, so entstanden senkrechte Linien an jeder Fensterkante über alle Geschosse.
 {const dm=new Map();for(const i of items)if(i.wid&&i.t==='f'&&!weg.has(i))dm.set(i.wid,Math.min(dm.has(i.wid)?dm.get(i.wid):1e9,i.d));
  for(const i of items){if(!i.wid||!dm.has(i.wid))continue;const d=dm.get(i.wid);if(i.t==='f')i.d=d;else if(i.t==='w'||i.t==='d')i.d=d-.002}}
 // 3. ganz verdeckte Elemente (hinter näheren Wand-, Fenster- und Türflächen)
 const occ=items.filter(i=>!weg.has(i)&&(i.t==='f'||i.t==='w'||i.t==='d')&&i.u0!==undefined).map(i=>({d:i.d,r:[i.u0,i.u1,i.z0,i.z1]}));
 for(const i of items){if(weg.has(i)||i.t==='f'||i.t==='k')continue;const r=box(i);if(!r)continue;
  const R=[];for(const o of occ){if(o.d>=i.d-.02)continue;const q=o.r;if(q[1]<=r[0]||q[0]>=r[1]||q[3]<=r[2]||q[2]>=r[3])continue;R.push(q)}
  if(bedeckt(r,R))weg.add(i)}
 if(weg.size)D.items=items.filter(i=>!weg.has(i));D.f4weg=weg.size}
H.elevPost.push(post);
C.fassade4={post,innenwand:w=>{const A=ana();return A?innenwand(A,w):false}};
