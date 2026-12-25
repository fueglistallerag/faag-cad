// mod:autokaross – Blechform der Autos im 3D (Christian 25.12.2026: «alle Autos sind noch zu rund … noch genauer wie die G-Klasse»).
// Die Zeichnungen (Grundriss, Fassade) bleiben bei der einfachen Form aus autos.js. Im 3D bekommt jeder Querschnitt die Kanten eines echten
// Autos: Schweller, eingezogene Türen, Charakterlinie, Schulter, Gürtellinie, Dachkante, Haube mit Falz und Kuppe. Die Radhäuser stehen vor.
// Kanten sind echt: das Licht bricht dort (Band je Blechstreifen, siehe koerper in autos.js), dazwischen bleibt das Blech gewölbt.
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
// Angaben je Modell, Längen in m:
//  kz  Höhe der Charakterlinie [Heck, Front], kt ihre Tiefe (0 = keine Kante), ta Einzug der Türen gegenüber den Radhäusern,
//  fl  Breite des ausgestellten Radhauses, sch Tiefe der Schulter unter dem Fenster (Höhe), sw Schweller zurückgesetzt,
//  ku  Haube: Kuppe [Höhe, Anteil der Breite], kot Kotflügel höher als die Haube, wo Wölbung der Seitenscheiben, dk Rundung der Dachkante
const STD={kz:[.98,.92],kt:.013,ta:.028,fl:.2,sch:.055,sw:.05,ku:[.022,.62],kot:.006,wo:.012,dk:.05,dv:0,dh:0,eck:.26};
// Bug und Heck von oben: Front flacher und breiter, dafür enger Eckradius (eck = Länge, auf der die Rundung ausläuft)
export const eckig=(k,p)=>{const K={...STD,...KAROSS[k]};return u=>1-(1-p(u))*.88*Math.exp(-Math.max(0,u)/K.eck)};
export const KAROSS={
 fz_porsche_911:{lampe:'rund',griff:'flach',ohneAnt:1,kz:[.74,.68],kt:0,ta:.02,fl:.34,sch:.1,sw:.035,ku:[.008,.5],kot:.045,wo:.02,dk:.09,weichS:1,eck:.55,dv:0,dh:0},
 fz_tesla_y:{dh:0,dv:0,griff:'flach',nurV:1,kz:[.93,.86],kt:.004,ta:.035,fl:.26,sch:.07,sw:.055,ku:[.022,.66],kot:.016,wo:.018,dk:.07},
 fz_vw_tiguan:{kz:[.99,.94],kt:.022,gitter:1,ta:.03,fl:.2,sch:.05,sw:.05,ku:[.026,.68],kot:.01,dv:.035,dh:.035,wo:.01,dk:.05}};
// Stossfänger mit Absatz: was über seiner Oberkante liegt, springt um d zurück. Oberkante aus der Zeichnung (dunkle Fläche vorne bzw. hinten)
export function stossfaenger(F0){const {m,L}=F0,K=F0.K={...STD,...KAROSS[F0.k]},T=F0.top,ry=m.rr?m.rr[0]:0,zahl=q=>q.split(',').map(p=>p.trim().split(' ').map(Number)),
  kante=(P,a,b)=>{const z=P.filter(q=>q[0]==='K'||q[0]==='D').map(q=>zahl(q[1])).filter(e=>Math.max(...e.map(p=>p[0]))>.5).map(e=>Math.max(...e.map(p=>p[1]))).filter(z=>z>a&&z<b);return z.length?Math.max(...z)+.012:(a+b)/2};
 const zv=K.zv||kante(m.v,.4,.78),zh=K.zh||kante(m.h,.38,.72),dv=K.dv??.035,dh=K.dh??.035,f=u=>1-sm((u-.25)/.6);
 F0.stufen=[];for(const [vo,z,d] of [[1,zv,dv],[0,zh,dh]]){if(!d)continue;let a=vo?L:ry;const s=vo?-1:1;while(T(a)<z&&Math.abs(a-(vo?L:ry))<.5)a+=s*.002;F0.stufen.push(a,a+s*d)}
 return y=>{const u=L-y,w=y-ry,vo=u<w,z=vo?zv:zh,d=(vo?dv:dh),e=vo?u:w;if(!d||e>1)return T(y);const q=vo?Math.min(L,y+d*f(e)):Math.max(ry,y-d*f(e)),b=T(q);return b>z&&e>=d*.98?b:Math.min(T(y),z)}}
export function querschnitt(F){const {m,L,hb,hw,bot,top,gu}=F,K=F.K,ry=m.rr?m.rr[0]:0,ra=m.ra,rad=F.rad;
 const nahe=y=>Math.max(...rad.map(c=>sm(1-(Math.abs(y-c)-ra*.6)/(ra*.4+K.fl+.18))));
 const ring=y=>{const W=hw(y),b=bot(y),t=top(y),h=t-b,q=W/hb,e=sm(Math.min(y-ry,L-y)/.5),s=Math.max(Math.min(gu(y),t-.075),b+h*.5),ho=sm((y-m.ws[0]+.06)/.16);// ho: 1 = Haube
  const zc=cl(lerp(K.kz[0],K.kz[1],y/L),b+h*.35,s-K.sch-.05),zs=Math.max(zc+.02,s-K.sch),kt=K.kt*e,ta=K.ta*(1-nahe(y))*e;
  // Einzug je Höhe: Schweller, Türmitte leicht hohl, Kante, Schulter
  const Z=[[b,.05+K.sw],[b+Math.min(.05,h*.1),K.sw*.55],[lerp(b,zc,.32),.02+.006*e],[lerp(b,zc,.55),.016+.012*e],[lerp(b,zc,.8),.008+kt*.9],[zc-.012,kt],[zc,0],[lerp(zc,zs,.5),.003+kt*.35],[zs,.012],...(K.weichS?[.2,.4,.6,.8]:[.55]).map(t=>[lerp(zs,s,t),lerp(.012,(1-m.sh)*hb,K.weichS?1-Math.sqrt(1-(t*.92)**2)+t*.09:.5)]),[s,(1-m.sh)*hb]];
  let zv=-1;const P=Z.map(([z,d],i)=>{z=Math.max(z,zv+.0015);zv=z;const o=i<8?ta*(i<2?.5:1):i<9?ta*.6:0;let g=0;if(i>1&&i<8)for(const c of rad){const r=Math.hypot(y-c,z-m.r);g=Math.max(g,sm(1-(r-ra-.03)/K.fl)*(i<6?1:i<7?.6:.3))}
   return[Math.max(W*.3,W-q*lerp(d+o,Math.min(d,.004),g)),z]});
  // Kabine: Scheibenebene leicht gewölbt bis zur Dachkante; Haube: Kotflügel, Falz, Kuppe
  const x0=P[P.length-1][0],zk=Math.max(zv+.01,t-Math.min(K.dk,h*.15)*(1-.6*ho)),xk=x0-m.ez*(zk-s)/(F.H-m.gu[1]),N=[];
  for(const u of [.35,.7])N.push([lerp(x0,xk,u)+K.wo*4*u*(1-u)*(1-ho),lerp(s,zk,u)]);P.push(...N,[xk,zk]);const nf=P.length-1;
  const B=xk-.028*(1-ho)-.03*ho,wd=Math.min(.03,h*.09)*(1-.35*ho),k=K.ku[0]*ho*e,uk=K.ku[1],kot=K.kot*ho*sm((L-y)/.7);
  const dach=(u,o=0)=>[Math.max(0,B)*u,t-wd*u*u+o];
  P.push(dach(1,kot),dach(.9,lerp(0,kot*.75,1)),dach(uk+.05,kot*.15),dach(uk,k*.9),dach(uk*.72,k),dach(uk*.36,k*.5),dach(0));
  P.nf=nf;return P};
 // Bänder: innerhalb eines Bandes werden die Normalen gemittelt, an ihrer Grenze steht eine Kante
 const R0=ring((rad[0]+rad[1])/2),n=R0.length,kanten=[1,...(K.kt>.002?[6]:[]),...(K.weichS?[]:[8]),R0.nf-3,R0.nf,...(K.ku[0]>.01?[R0.nf+3,R0.nf+4]:[])],band=Array.from({length:n-1},(_,i)=>kanten.filter(k=>i>=k).length);
 return{ring,band,nf:R0.nf,K}}
// Stationen, an denen das Blech quer zur Fahrt knickt: Haubenvorderkante, Windlauf, Dachende, Heckkante
export function querkanten(F){const {L,top,m}=F,o=[m.ws[0]],g=y=>(top(y+.01)-top(y-.01))/.02;for(const y of F.stufen||[])o.push(y);for(let y=L-.02;y>L-1.2;y-=.01)if(g(y)>-.75){o.push(y);break}for(let y=(m.rr?m.rr[0]:0)+.02;y<1;y+=.01)if(g(y)<1.3){o.push(y);break}return o}
