// mod:spitz – spitze Wandecken sauber (Christian 20.12.2026: «Ecken schon viel besser, gibt aber keinen Überstand der Linien»).
// Die eigentliche Korrektur steckt dort, wo die Linien entstehen (je Stelle mit «mod:spitz» markiert):
//  · mod/waendezu.js zuLinien(): Gehrungskeil an gemeinsamen Linienenden höchstens √2 × halbe Strichbreite über den
//    Eckpunkt hinaus (90° bleibt scharf, spitze Ecken bekommen eine kurze Abschrägung statt einer langen Zacke);
//    der Keil greift in die Striche hinein, damit an der Spitze keine helle Fuge bleibt.
//  · mod/waende2.js ws50(): gleiche Schicht auf der Gehrung wird auch bei dünnen Schichten (Platte, Putz) erkannt –
//    vorher blieb dort ein dicker Gehrungsstrich stehen, der mit seinen Keilen als «Fähnchen» über die Spitze ragte.
// Hier: Messung für Prüfung und Test (wie weit stehen Umrisslinien über die Wandflächen hinaus, Papier-mm).
const C=window.CAD;
const dSeg=(p,a,b)=>{const v=[b[0]-a[0],b[1]-a[1]],q=[p[0]-a[0],p[1]-a[1]],L2=v[0]*v[0]+v[1]*v[1]||1e-12,t=Math.max(0,Math.min(1,(q[0]*v[0]+q[1]*v[1])/L2));return Math.hypot(q[0]-v[0]*t,q[1]-v[1]*t)};
const inP=(q,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
// root: SVG-Element (Bildschirm oder exportiertes Blatt), c: Mittelpunkt in m, R: Radius in m.
// Liefert {aus: grösster Abstand ausserhalb aller Wandflächen, ueber: grösster Abstand über die halbe Strichbreite hinaus
// von der nächsten Schichtkante (auch innerhalb fremder Wandflächen), h: halbe Strichbreite der dicksten Linie} in Papier-mm.
function ueberstand(c,R,root){const k=C.pv.s*C.scale/1000;root=root||document.querySelector('#svg');
 const Z=C.waendezu.flaechen(C.M.cur).map(z=>z.p.map(C.W2S));
 const segs=[];for(const P of Z)for(let i=0,j=P.length-1;i<P.length;j=i++)segs.push([P[j],P[i]]);
 const dSk=p=>{let d=1e9;for(const [a,b] of segs)d=Math.min(d,dSeg(p,a,b));return d};
 const g=[...root.querySelectorAll('g[stroke-linecap][pointer-events="none"]')].pop();if(!g)return null;
 const cc=C.W2S(c),Rp=R*C.pv.s;let hmax=0;const pts=[];
 for(const el of g.children){
  if(el.tagName==='line'){const a=[+el.getAttribute('x1'),+el.getAttribute('y1')],b=[+el.getAttribute('x2'),+el.getAttribute('y2')],w=+el.getAttribute('stroke-width'),L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-6)continue;
   const cap=el.getAttribute('stroke-linecap')||g.getAttribute('stroke-linecap')||'butt',u=[(b[0]-a[0])/L,(b[1]-a[1])/L],e=cap==='square'?w/2:0,h=w/2;
   if(Math.min(Math.hypot(a[0]-cc[0],a[1]-cc[1]),Math.hypot(b[0]-cc[0],b[1]-cc[1]))<=Rp)hmax=Math.max(hmax,h);
   for(const [p,sg] of [[a,-1],[b,1]]){const q=[p[0]+sg*u[0]*e,p[1]+sg*u[1]*e];for(const s of [-1,1])pts.push({p:[q[0]-u[1]*s*h,q[1]+u[0]*s*h],h})}}
  else if(el.tagName==='polygon'){for(const s of el.getAttribute('points').trim().split(/\s+/)){const q=s.split(',').map(Number);pts.push({p:q})}}}
 let aus=0,ueber=0,wo=null,n=0;
 for(const x of pts){if(Math.hypot(x.p[0]-cc[0],x.p[1]-cc[1])>Rp)continue;n++;const h=x.h||hmax,d=dSk(x.p);
  const o=Z.some(P=>inP(x.p,P))?0:d/k,s=(d-h)/k;if(o>aus)aus=o;if(s>ueber){ueber=s;wo=C.S2W(x.p[0],x.p[1])}}
 return{aus:+aus.toFixed(3),ueber:+ueber.toFixed(3),h:+(hmax/k).toFixed(3),n,wo}}
C.spitz={ueberstand};
