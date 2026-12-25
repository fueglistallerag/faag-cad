// mod:autokaross – Blechform der Autos im 3D (Christian 25.12.2026: «alle Autos sind noch zu rund … noch genauer wie die G-Klasse»).
// Die Zeichnungen (Grundriss, Fassade) bleiben bei der einfachen Form aus autos.js. Im 3D bekommt jeder Querschnitt die Kanten eines echten
// Autos: Schweller, eingezogene Türen, Charakterlinie, Schulter, Gürtellinie, Dachkante, Haube mit Falz und Kuppe. Die Radhäuser stehen vor.
// Kanten sind echt: das Licht bricht dort (Band je Blechstreifen, siehe koerper in autos.js), dazwischen bleibt das Blech gewölbt.
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
// Angaben je Modell, Längen in m:
//  kz  Höhe der Charakterlinie [Heck, Front], kt ihre Tiefe (0 = keine Kante), ta Einzug der Türen gegenüber den Radhäusern,
//  fl  Breite des ausgestellten Radhauses, sch Tiefe der Schulter unter dem Fenster (Höhe), sw Schweller zurückgesetzt,
//  weg Seitenflächen (Anfang der Zeichnung), die im 3D schon die Front oder das Heck um die Ecke zeigt
//  ku  Haube: Kuppe [Höhe, Anteil der Breite], kot Kotflügel höher als die Haube, wo Wölbung der Seitenscheiben, dk Rundung der Dachkante
const STD={kz:[.98,.92],kt:.013,ta:.028,fl:.2,sch:.055,sw:.05,ku:[.022,.62],kot:.006,wo:.012,dk:.05,dv:0,dh:0,eck:.26};
// Bug und Heck von oben: Front flacher und breiter, dafür enger Eckradius (eck = Länge, auf der die Rundung ausläuft)
export const eckig=(k,p)=>{const K={...STD,...KAROSS[k]};return u=>1-(1-p(u))*.88*Math.exp(-Math.max(0,u)/K.eck)};
// Eigene Teile je Modell (Christian 25.12.2026: «es hat viele so gleiche Elemente … nicht genau weiss, ob es jetzt das ein oder andere Auto ist»):
//  gi Kühlergrill, lu Grund der Scheinwerfer, ru Grund der Rückleuchten, vorn/hinten Lichtlinien, Linsen und Zierteile [Werkstoff, 'x z, …', Linienbreite, Tiefe]
//  (ein Punkt 'x z r' = Kreis), felge Werkstoffe des Rads, reling, spoiler, zier (Chromrahmen der Fenster)
const GRAU={sattel:'bremse'},SCHWARZ={farbe:'felged',sattel:'bremse'},ZWEI={farbe:'felge',rand:'felged',sattel:'bremse'};
export const KAROSS={
 fz_porsche_911:{lippe:1,rohr:1,lampe:'rund',griff:'flach',ohneAnt:1,kz:[.74,.68],kt:0,ta:.02,fl:.34,sch:.1,sw:.035,ku:[.006,.56],kot:0,wo:.02,dk:.09,weichS:1,eck:.55,mu:[.016,3.05,3.7,4.25],vo:[.115,3.82,4.13,4.13],dv:0,dh:0,
  felge:{farbe:'felged'},ru:'glanz',hinten:[['rot','0 0.757, 0.5 0.758, 0.93 0.772',.018]]},
 fz_tesla_y:{dh:0,dv:0,griff:'flach',nurV:1,kz:[.93,.86],kt:.004,ta:.035,fl:.26,sch:.07,sw:.055,ku:[.012,.66],kot:.016,wo:.018,dk:.07,weichS:1,
  felge:SCHWARZ,lu:'licht',vorn:[['klar','0.74 0.608, 0.79 0.622, 0.79 0.59, 0.74 0.585'],['klar','0.81 0.625, 0.86 0.635, 0.86 0.6, 0.81 0.592']],
  ru:'rotd',hinten:[['rot','0.63 1.12, 0.81 1.12, 0.835 1.03, 0.80 1.005, 0.74 1.015',.018]]},
 fz_audi_a5:{weg:['4.605 0.338','0.32 0.353'],kz:[.86,.8],kt:.016,fl:.3,kot:.012,ku:[.018,.46],reling:'glanz',
  gi:['wabe'],lu:'lampe',felge:ZWEI,vorn:[['licht','0.585 0.692, 0.625 0.706, 0.615 0.684, 0.58 0.674'],['licht','0.65 0.714, 0.69 0.728, 0.68 0.704, 0.645 0.694'],['licht','0.715 0.738, 0.755 0.754, 0.745 0.728, 0.71 0.716'],['licht','0.78 0.764, 0.82 0.78, 0.81 0.752, 0.775 0.74'],['klar','0.63 0.65 0.016'],['klar','0.71 0.672 0.018'],['chrom','0.775 0.55, 0.66 0.19',.014]],
  ru:'rotd',hinten:[['rot','0 0.847, 0.45 0.847, 0.7 0.862',.012],['rot','0.72 0.885, 0.735 0.82',.014],['rot','0.755 0.887, 0.77 0.81',.014],['rot','0.79 0.889, 0.805 0.802',.014],['rot','0.825 0.89, 0.84 0.8',.014],['chrom','0 0.415, 0.45 0.415, 0.63 0.485, 0.83 0.485',.01],['chrom','0.52 0.335, 0.76 0.345, 0.74 0.275, 0.55 0.265'],['dunkel','0.54 0.325, 0.74 0.333, 0.725 0.287, 0.56 0.277']]},
 fz_audi_q5:{weg:['4.53 0.76','0.22 0.72'],kz:[1,.95],kt:.016,fl:.24,ku:[.026,.52],reling:'glanz',
  gi:['wabe','glanz','chrom'],lu:'lampe',felge:ZWEI,vorn:[['licht','0.62 0.843, 0.8 0.886, 0.94 0.896',.012],['licht','0.66 0.838, 0.65 0.8',.01],['licht','0.72 0.852, 0.71 0.803',.01],['licht','0.78 0.866, 0.77 0.803',.01],['klar','0.86 0.845 0.02'],['chrom','0 0.33, 0.68 0.33, 0.9 0.38',.022]],
  ru:'rotd',hinten:[['rot','0 1.043, 0.45 1.048, 0.7 1.075, 0.93 1.07',.012],['rot','0.72 1.055, 0.72 1.01',.014],['rot','0.78 1.055, 0.78 1.01',.014],['rot','0.84 1.055, 0.84 1.01',.014],['rot','0.9 1.055, 0.9 1.01',.014]]},
 fz_bmw_x1:{weg:['4.49 0.43','0.03 0.46'],un:[.6,.5,.04],kz:[.99,.94],kt:.02,ku:[.034,.42],reling:'chrom',
  lu:'lampe',felge:ZWEI,vorn:[['licht','0.6 0.84, 0.645 0.925, 0.715 0.932',.016],['licht','0.735 0.84, 0.775 0.93, 0.845 0.925',.016],['klar','0.69 0.875 0.022'],['klar','0.815 0.875 0.02']],
  ru:'rotd',hinten:[['rot','0.4 0.985, 0.8 0.985, 0.825 1.08',.022],['rot','0.42 0.955, 0.83 0.955',.01]]},
 fz_bmw_x5:{weg:['4.97 0.74'],griff:'flach',lu:'lampe',kz:[1.06,1],kt:0,ta:.024,eck:.2,sch:.11,ku:[.02,.26],reling:'glanz',felge:SCHWARZ,
  vorn:[['chrom','0.046 1.035, 0.12 1.035, 0.16 0.99, 0.16 0.74, 0.12 0.695, 0.046 0.695, 0.013 0.73, 0.013 1, 0.046 1.035',.01]],
  ru:'glanz',hinten:[['rot','0.15 1.15, 0.55 1.148, 0.66 1.178, 0.875 1.18',.014],['rot','0.15 1.128, 0.64 1.122, 0.86 1.13',.014]]},
 fz_byd_ds:{weg:['3.956 0.6'],kz:[.95,.86],kt:.02,sch:.09,ku:[.024,.4],felge:ZWEI,spoiler:'glanz',
  lu:'lampe',vorn:[['licht','0.39 0.818, 0.54 0.773, 0.71 0.777, 0.765 0.8, 0.765 0.93',.018],['klar','0.6 0.825, 0.66 0.845, 0.66 0.8, 0.6 0.795']],
  ru:'glanz',hinten:[['rot','0 1.15, 0.7 1.15',.012],['rot','0.42 1.12, 0.70 1.12, 0.715 1.085, 0.42 1.09']]},
 fz_kia_ev3:{griff:'flach',kz:[.98,.9],kt:0,eck:.2,sch:.1,ku:[.012,.7],reling:'glanz',felge:ZWEI,
  lu:'lampe',vorn:[['licht','0.565 0.848, 0.765 0.885, 0.875 0.928, 0.88 0.75, 0.855 0.6',.014],['klar','0.785 0.86, 0.835 0.87, 0.835 0.825, 0.785 0.82'],['klar','0.785 0.8, 0.835 0.805, 0.835 0.76, 0.785 0.76'],['klar','0.785 0.74, 0.835 0.74, 0.83 0.695, 0.785 0.7']],
  ru:'glanz',hinten:[['rot','0.735 1.03, 0.8 0.97, 0.835 0.92, 0.84 0.74',.02]]},
 fz_kia_ev9:{griff:'flach',weg:['0.414 1.47'],kz:[1.08,1.02],kt:0,eck:.2,sch:.12,ku:[.012,.72],reling:'glanz',felge:ZWEI,spoiler:'glanz',
  lu:'lampe',vorn:[['licht','0.79 0.995, 0.9 1.015, 0.9 0.72',.012],...[.94,.89,.84,.79].map(z=>['klar',`0.81 ${z}, 0.85 ${z}, 0.85 ${(z-.032).toFixed(3)}, 0.81 ${(z-.032).toFixed(3)}`]),...[0,1,2,3].flatMap(i=>[0,1,2].slice(0,3-(i>>1)).map(j=>{const x=.735-i*.05-j*.012,z=.875-j*.045;return['glanz',`${x.toFixed(3)} ${z}, ${(x-.03).toFixed(3)} ${z}, ${(x-.034).toFixed(3)} ${(z-.026).toFixed(3)}, ${(x-.004).toFixed(3)} ${(z-.026).toFixed(3)}`]})),['chrom','0 0.35, 0.5 0.35, 0.56 0.28, 0 0.28']],
  ru:'glanz',hinten:[['rot','0.69 1.42, 0.76 1.19, 0.88 1.07, 0.895 0.86',.02],['chrom','0 0.36, 0.42 0.36, 0.5 0.3, 0 0.3']]},
 fz_mb_cla:{weg:['4.685 0.5'],griff:'flach',un:[.42,.34,.03],kz:[.84,.78],kt:0,fl:.28,sch:.07,weichS:1,ku:[.02,.34],felge:{farbe:'felged',rand:'felge',sattel:'bremse'},
  gi:['stern','chrom','chrom'],lu:'lampe',vorn:[['licht','0 0.697, 0.44 0.699, 0.73 0.752, 0.86 0.778',.012],['licht','0.71 0.69 0.032'],['lampe','0.71 0.69 0.02'],['licht','0.8 0.71 0.03'],['lampe','0.8 0.71 0.018']],
  ru:'rotd',hinten:[['rotd','0 0.975, 0.635 0.975, 0.635 0.875, 0.368 0.9, 0 0.935'],['rot','0 0.96, 0.62 0.965',.012],['rot','0.7 0.915 0.036'],['rotd','0.7 0.915 0.022',0,.002],['rot','0.8 0.9 0.034'],['rotd','0.8 0.9 0.02',0,.002]]},
 fz_mb_glc:{rohr:1,weg:['4.52 0.45','4.68 0.38','0.02 0.44'],griff:'flach',un:[.5,.36,.034],kz:[.98,.92],kt:0,fl:.26,sch:.1,weichS:1,ku:[.032,.32],zier:1,reling:'chrom',felge:GRAU,
  gi:['quer','chrom','chrom',2],lu:'lampe',vorn:[['licht','0.545 0.765, 0.7 0.845, 0.88 0.862',.013],['klar','0.66 0.785, 0.74 0.812, 0.74 0.755, 0.66 0.742'],['klar','0.77 0.818, 0.85 0.83, 0.84 0.77, 0.77 0.76']],
  ru:'rotd',hinten:[['chrom','0 1.062, 0.385 1.066',.018],['rot','0.45 1.072, 0.62 1.076, 0.65 1.02, 0.52 1.036'],['rot','0.68 1.076, 0.89 1.068, 0.89 1.012, 0.8 0.992, 0.7 1.008'],['chrom','0 0.33, 0.5 0.33, 0.56 0.3, 0 0.3']]},
 fz_porsche_cayenne:{rohr:1,weg:['4.85 0.73','4.86 0.69','0.05 0.42'],griff:'flach',un:[.52,.4,.026],kz:[1,.93],kt:0,fl:.32,sch:.085,kot:.034,ku:[.034,.5],dk:.07,weichS:1,reling:'glanz',felge:{farbe:'felged',rand:'felge'},
  gi:['quer','glanz',0,4],lu:'lampe',vorn:[...[[.63,.852],[.73,.878],[.65,.815],[.75,.838]].map(([x,z])=>['licht',`${x-.032} ${z-.012}, ${x+.032} ${z+.002}, ${x+.032} ${z-.014}, ${x-.032} ${z-.026}`]),['klar','0.82 0.878 0.024'],['licht','0.55 0.69, 0.86 0.7',.018]],
  ru:'glanz',hinten:[['rot','0 1.072, 0.48 1.066, 0.875 1.1',.014]]},
 fz_skoda_kodiaq:{weg:['4.6 0.85','4.74 0.5'],un:[.56,.56,.036],kz:[1.02,.98],kt:.024,eck:.22,ku:[.032,.48],zier:1,reling:'chrom',felge:GRAU,
  gi:['laengs','chrom','chrom',.062],lu:'lampe',vorn:[['licht','0.53 0.9, 0.845 0.9, 0.85 0.95',.014],['klar','0.6 0.94, 0.67 0.945, 0.67 0.918, 0.6 0.918'],['klar','0.7 0.948, 0.77 0.952, 0.77 0.918, 0.7 0.918'],['licht','0.7 0.846, 0.735 0.846, 0.735 0.806, 0.7 0.806'],['licht','0.765 0.846, 0.8 0.846, 0.8 0.806, 0.765 0.806']],
  ru:'rotd',hinten:[['rot','0.41 1.15, 0.86 1.155, 0.86 1.065, 0.69 1.055',.022],['rot','0 1.04, 0.65 1.04',.012]]},
 fz_vw_golf:{kz:[.86,.82],kt:.022,sch:.08,ku:[.016,.6],felge:GRAU,
  gi:['quer','kunststoff',0,3],lu:'lampe',vorn:[['licht','0 0.714, 0.44 0.715',.014],['licht','0.46 0.705, 0.52 0.66, 0.6 0.642, 0.775 0.65, 0.805 0.69',.014],['klar','0.65 0.695 0.026'],['klar','0.74 0.7 0.022']],
  ru:'rotd',hinten:[['rot','0.41 0.945, 0.8 0.95',.016],['rot','0.56 0.915, 0.8 0.915',.016],['rot','0.6 0.88, 0.8 0.885',.016]]},
 fz_vw_tiguan:{kz:[.99,.94],kt:.022,ta:.03,fl:.2,sch:.05,sw:.05,ku:[.026,.68],kot:.01,dv:.035,dh:.035,wo:.01,dk:.05,reling:'chrom',felge:GRAU,
  gi:['quer','chrom',0,4],lu:'lampe',vorn:[['licht','0.08 0.932, 0.48 0.932, 0.86 0.93',.014],['klar','0.58 0.905, 0.66 0.908, 0.66 0.858, 0.58 0.856'],['klar','0.69 0.908, 0.77 0.91, 0.77 0.86, 0.69 0.858'],['licht','0.84 0.92, 0.835 0.86',.012]],
  ru:'glanz',hinten:[['rot','0.05 1.095, 0.46 1.095',.01],...[.5,.6,.7,.79].map(x=>['rot',`${x} 1.125, ${(x+.055).toFixed(3)} 1.125, ${(x+.055).toFixed(3)} 1.06, ${x} 1.06`])]}};
// Stossfänger mit Absatz: was über seiner Oberkante liegt, springt um d zurück. Oberkante aus der Zeichnung (dunkle Fläche vorne bzw. hinten)
export function stossfaenger(F0){const {m,L}=F0,K=F0.K={...STD,...KAROSS[F0.k]},T=F0.top,ry=m.rr?m.rr[0]:0,zahl=q=>q.split(',').map(p=>p.trim().split(' ').map(Number)),
  kante=(P,a,b)=>{const z=P.filter(q=>q[0]==='K'||q[0]==='D').map(q=>zahl(q[1])).filter(e=>Math.max(...e.map(p=>p[0]))>.5).map(e=>Math.max(...e.map(p=>p[1]))).filter(z=>z>a&&z<b);return z.length?Math.max(...z)+.012:(a+b)/2};
 const zv=K.zv||kante(m.v,.4,.78),zh=K.zh||kante(m.h,.38,.72),dv=K.dv??.035,dh=K.dh??.035,f=u=>1-sm((u-.25)/.6);
 F0.stufen=[];for(const [vo,z,d] of [[1,zv,dv],[0,zh,dh]]){if(!d)continue;let a=vo?L:ry;const s=vo?-1:1;while(T(a)<z&&Math.abs(a-(vo?L:ry))<.5)a+=s*.002;F0.stufen.push(a,a+s*d)}
 return y=>{const u=L-y,w=y-ry,vo=u<w,z=vo?zv:zh,d=(vo?dv:dh),e=vo?u:w;if(!d||e>1)return T(y);const q=vo?Math.min(L,y+d*f(e)):Math.max(ry,y-d*f(e)),b=T(q);return b>z&&e>=d*.98?b:Math.min(T(y),z)}}
export function querschnitt(F){const {m,L,hb,hw,bot,top,gu}=F,K=F.K,ry=m.rr?m.rr[0]:0,ra=m.ra,rad=F.rad;
 const nahe=y=>Math.max(...rad.map(c=>sm(1-(Math.abs(y-c)-ra*.6)/(ra*.4+K.fl+.18))));
 const ring=y=>{const W=hw(y),b=bot(y),t=top(y),h=t-b,q=W/hb,e=sm(Math.min(y-ry,L-y)/.5),vo=K.vo?K.vo[0]*cl((y-K.vo[1])/(K.vo[2]-K.vo[1]),0,1)*(1-.85*cl((y-K.vo[3])/.36,0,1)):0,s=Math.max(Math.min(gu(y),t-.075-vo),b+h*.5),ho=sm((y-m.ws[0]+.06)/.16);// ho: 1 = Haube
  const zc=cl(lerp(K.kz[0],K.kz[1],y/L),b+h*.35,s-K.sch-.05),zs=Math.max(zc+.02,s-K.sch),kt=K.kt*e,ta=K.ta*(1-nahe(y))*e;
  // un: untere Lichtkante an den Türen [Höhe hinten, vorne, Tiefe]
  const zl=K.un?cl(lerp(K.un[0],K.un[1],y/L),b+h*.12,zc-.2):0;
  // Einzug je Höhe: Schweller, Türmitte leicht hohl, Kante, Schulter
  const Z=[[b,.05+K.sw],[b+Math.min(.05,h*.1),K.sw*.55],...(K.un?[[zl,.004],[zl+.075,.004+K.un[2]*e]]:[[lerp(b,zc,.32),.02+.006*e],[lerp(b,zc,.55),.016+.012*e]]),[lerp(b,zc,.8),.008+kt*.9],[zc-.012,kt],[zc,0],[lerp(zc,zs,.5),.003+kt*.35],[zs,.012],...(K.weichS?[.2,.4,.6,.8]:[.55]).map(t=>[lerp(zs,s,t),lerp(.012,(1-m.sh)*hb,K.weichS?1-Math.sqrt(1-(t*.92)**2)+t*.09:.5)]),[s,(1-m.sh)*hb]];
  let zv=-1;const P=Z.map(([z,d],i)=>{z=Math.max(z,zv+.0015);zv=z;const o=i<8?ta*(i<2?.5:1):i<9?ta*.6:0;let g=0;if(i>1&&i<8)for(const c of rad){const r=Math.hypot(y-c,z-m.r);g=Math.max(g,sm(1-(r-ra-.03)/K.fl)*(i<6?1:i<7?.6:.3))}
   return[Math.max(W*.3,W-q*lerp(d+o,Math.min(d,.004),g)),z]});
  // Kabine: Scheibenebene leicht gewölbt bis zur Dachkante; Haube: Kotflügel, Falz, Kuppe
  const x0=P[P.length-1][0],zk=Math.max(zv+.01,t-vo-Math.min(K.dk,h*.15)*(1-.6*ho)),xk=x0-m.ez*(zk-s)/(F.H-m.gu[1]),N=[];
  for(const u of [.35,.7])N.push([lerp(x0,xk,u)+K.wo*4*u*(1-u)*(1-ho),lerp(s,zk,u)]);P.push(...N,[xk,zk]);const nf=P.length-1;
  const B=xk-.028*(1-ho)-.03*ho,wd=Math.min(.03,h*.09)*(1-.35*ho),k=K.ku[0]*ho*e,uk=K.ku[1],kot=K.kot*ho*sm((L-y)/.7);
  // mu: Haube zwischen den Kotflügeln tiefer [Tiefe, ab, bis, Ende], vo: Kotflügel fällt vorne steiler ab als die Mitte [Tiefe, ab, bis, ausgeglichen ab]
  const mu=K.mu?K.mu[0]*sm((y-K.mu[1])/.3)*(1-sm((y-K.mu[2])/(K.mu[3]-K.mu[2]))):0;
  const dach=(u,o=0)=>[Math.max(0,B)*u,t-wd*u*u+o];
  P.push(dach(1,kot-vo),dach(.9,kot*.75-vo*.8),dach(Math.min(.86,uk+.05+.12*ho),kot*.15-mu*.55-vo*.2),dach(uk,k*.9-mu*.85),dach(uk*.72,k-mu),dach(uk*.36,k*.5-mu),dach(0,-mu));
  P.nf=nf;return P};
 // Bänder: innerhalb eines Bandes werden die Normalen gemittelt, an ihrer Grenze steht eine Kante
 const R0=ring((rad[0]+rad[1])/2),n=R0.length,kanten=[1,...(K.un?[2]:[]),...(K.kt>.002?[6]:[]),...(K.weichS?[]:[8]),R0.nf-3,R0.nf,...(K.ku[0]>.01?[R0.nf+4]:[])],band=Array.from({length:n-1},(_,i)=>kanten.filter(k=>i>=k).length);
 return{ring,band,nf:R0.nf,K}}
// Stationen, an denen das Blech quer zur Fahrt knickt: Haubenvorderkante, Windlauf, Dachende, Heckkante
export function querkanten(F){const {L,top,m}=F,o=[m.ws[0]],g=y=>(top(y+.01)-top(y-.01))/.02;for(const y of F.stufen||[])o.push(y);for(let y=L-.02;y>L-1.2;y-=.01)if(g(y)>-.75){o.push(y);break}for(let y=(m.rr?m.rr[0]:0)+.02;y<1;y+=.01)if(g(y)<1.3){o.push(y);break}return o}
