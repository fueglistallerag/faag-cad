// Prüfung Türaufschlag: steht ein Bauteil oder Objekt im Schwenkbereich einer Tür,
// geht die Tür nicht mehr ganz auf (Christian 13.12.2026: «Kamin nicht vor der Tür stehen,
// sonst bringt man die Türen nicht mehr auf»).
const C=window.CAD;

const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const pt=(I,s,d)=>add(add(I.a,mul(I.u,s)),mul(I.n,d));
const inPoly=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];
 if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const rect=(x,y,b,t)=>[[x-b/2,y-t/2],[x+b/2,y-t/2],[x+b/2,y+t/2],[x-b/2,y+t/2]];
const colPoly=s=>{if(s.form==='rund'){const r=s.b/2,P=[];for(let i=0;i<16;i++){const a=i/16*2*Math.PI;P.push([s.p[0]+r*Math.cos(a),s.p[1]+r*Math.sin(a)])}return P}
 const b=s.b||.3,t=s.t||s.b||.3,a=(s.rot||0)*Math.PI/180,c=Math.cos(a),n=Math.sin(a);
 return [[-b/2,-t/2],[b/2,-t/2],[b/2,t/2],[-b/2,t/2]].map(q=>[s.p[0]+c*q[0]-n*q[1],s.p[1]+n*q[0]+c*q[1]])};

// Schwenkbereich einer Drehtür als Punkte (Viertelkreis, ohne Streifen direkt an der Wand)
function swingPts(o,w){const I=C.infC&&C.infC.get(w.id);if(!I)return null;const n=I.ly.length;
 const lo=o.t-o.w/2,hi=o.t+o.w/2,sg=o.swing==='in'?1:-1,face=sg>0?I.d[0]:I.d[n];
 const hs=o.hinge==='l'?lo:hi,os=o.hinge==='l'?hi:lo,h0=pt(I,hs,face);
 const cd=mul(I.u,os>hs?1:-1),ld=mul(I.n,sg),R=o.w,P=[];
 for(let i=1;i<=6;i++){const r=R*i/6;for(let j=1;j<=9;j++){const a=j/9*Math.PI/2;
  P.push(add(h0,add(mul(cd,r*Math.cos(a)),mul(ld,r*Math.sin(a)))))}}
 return P}

// so viele cm ragt das Hindernis in den Schwenkbereich (Türbreite minus Abstand zum Band)
function fehlt(o,w,poly){const I=C.infC.get(w.id),n=I.ly.length,sg=o.swing==='in'?1:-1,l=o.hinge==='l',h=pt(I,o.t+(l?-1:1)*o.w/2,sg>0?I.d[0]:I.d[n]),c=mul(I.u,l?1:-1),v=mul(I.n,sg);let m=o.w;
 poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.01));for(let j=0;j<k;j++){const x=a[0]+(b[0]-a[0])*j/k-h[0],y=a[1]+(b[1]-a[1])*j/k-h[1];if(x*c[0]+y*c[1]>-.001&&x*v[0]+y*v[1]>-.001)m=Math.min(m,Math.hypot(x,y))}});
 return Math.round((o.w-m)*200)/2}

function obstacles(lvId){const M=C.M,out=[],L=M.levels||[],ix=id=>L.findIndex(l=>l.id===id),here=ix(lvId);
 for(const k of M.kamine||[]){if(k.lv&&k.lv!==lvId)continue;
  const nm=k.art==='lueftung'?'Lüftung':k.art==='schacht'?'Schacht':k.art&&k.art!=='kamin'?'Dachaufbau':'Kamin';
  out.push({poly:rect(k.x,k.y,k.b||.36,k.t||.36),name:nm,id:k.id,sev:'f'})}
 for(const s of M.stuetzen||[])if(s.lv===lvId&&s.p)out.push({poly:colPoly(s),name:'Stütze',id:s.id,sev:'f'});
 for(const f of M.forms||[]){if(!f.poly||f.poly.length<3)continue;const a=ix(f.lv),b=f.lv1?ix(f.lv1):a;
  if(here<Math.min(a,b)||here>Math.max(a,b))continue;out.push({poly:f.poly,name:f.name||'Freiform',id:f.id,sev:'f'})}
 for(const e of M.ebk||[])if(e.lv===lvId&&e.p)out.push({poly:rect(e.p[0],e.p[1],e.w||.8,e.d||.4),name:'Briefkasten',id:e.id,sev:'f'});
 const SY=C.SYMB;if(SY)for(const s of M.symb||[]){if(s.lv!==lvId)continue;const S=SY.SYM[s.s];if(!S||S.el)continue;
  const g=SY.geoS(s);if(g&&g.box)out.push({poly:g.box,name:S.n||'Objekt',id:s.id,sev:'w'})}
 return out}

function check(){const M=C.M,out=[];if(!M||!M.open)return out;
 for(const o of M.open){if(o.kind!=='tuer')continue;if(o.art||o.ea==='garage')continue;
  if(/schiebe|HS/i.test(o.tpl||'')||o.oa==='s')continue;
  const w=M.walls.find(x=>x.id===o.wall);if(!w)continue;const P=swingPts(o,w);if(!P)continue;
  for(const ob of obstacles(w.lv)){if(P.some(p=>inPoly(p,ob.poly))){
   out.push([ob.sev,`Tür ${o.nr||o.id}: ${ob.name} steht im Aufschlag, die Tür geht nicht ganz auf.${(x=>x>0?` Es fehlen ${x} cm.`:'')(fehlt(o,w,ob.poly))}`,o.id]);break}}}
 return out}

C.HOOKS.checks.push(check);
C.aufschlag={check,swingPts,obstacles};

// Büro-Standard (Christian 13.12.2026): Beton nie unter 18 cm, Mauerwerk nie unter 12.5 cm.
// Darauf beruht auch die Annahme Feuerwiderstand (Beton EI 90, Mauerwerk EI 60).
function standard(){const M=C.M,out=[];if(!M||!M.walls)return out;
 for(const w of M.walls){const T=C.WT&&C.WT[w.type];if(!T||!T.layers)continue;
  for(const [m,d] of T.layers){
   if(m==='beton'&&d<.1795){out.push(['i',`Wand ${w.id}: Beton ${(d*100).toFixed(1)} cm – Büro-Standard mind. 18 cm (Annahme EI 90 gilt sonst nicht).`,w.id]);break}
   if(m==='mauer'&&d<.1245){out.push(['i',`Wand ${w.id}: Mauerwerk ${(d*100).toFixed(1)} cm – Büro-Standard mind. 12.5 cm (Annahme EI 60 gilt sonst nicht).`,w.id]);break}}}
 return out}
C.HOOKS.checks.push(standard);
C.aufschlag.standard=standard;
