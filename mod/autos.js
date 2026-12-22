// mod:autos – aktuelle Automodelle als Muster (Christian 22.12.2026: «lieber ein paar aktuelle Modelle … Draufsicht oder auch in der
// Seitenansicht»). Kein neues Werkzeug: Symbol › Fahrzeuge. Ein Modell = Masse + wenige Profilpunkte; daraus entstehen Draufsicht
// (Grundriss, Situation), Ansicht aus jeder Richtung (Fassade, Schnitt) und der Körper im 3D. Alles aus derselben Form, darum passt es zusammen.
// Eigene, vereinfachte Zeichnungen nach den Massen: keine fremden CAD-Blöcke oder Bilder, keine Markenlogos.
//
// Masse (Meter): L Länge, B Breite ohne Spiegel, BS Breite mit Spiegeln (ausgeklappt), H Höhe, R Radstand. Abgerufen 22.12.2026:
//  Tesla Model Y Premium   Tesla Betriebsanleitung Model Y (de_ch), «Abmessungen»: 4790/1920/2129/1624, R 2890, Überhang vorne 889, hinten 1011
//  Audi A5 Avant           ADAC Autokatalog (A5 Avant 2.0 TFSI ab 09/25) 4829/1860/2099/1460, R 2892; Breiten gleich im Datenblatt Audi MediaCenter
//  Mercedes CLA            ADAC Autokatalog (CLA 250+ elektrisch ab 04/25) 4723/1855/2021/1468, R 2790
//  BYD Dolphin Surf        BYD Prospekt DE 2026: 3990/1720/1970/1590, R 2500
//  Kia EV3                 kia.com 4300/1850/1560, R 2680; Breite mit Spiegeln 2090 aus dem ADAC Autokatalog
// Nur Tesla nennt die Überhänge. Bei den anderen ist L − R sicher, die Aufteilung vorne/hinten (uh) und die Form sind angenähert.
//
// Lokal wie alle Symbole: x quer (0…B), y längs (0 = Heck, L = Front), z ab Standfläche.
const C=window.CAD,H=C.HOOKS,THREE=C.THREE,Z=C.SYMB,SYM=Z&&Z.SYM||{};
const f2=v=>(+v+1e-9).toFixed(2),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const Q_ADAC='ADAC Autokatalog';

/* ================= Modelle =================
   top: Umriss oben [y,z] von Heck bis Front; gu: Gürtellinie (UK Seitenfenster) hinten/vorne; dach: [y hinten, y vorne] der Dachfläche;
   hs: y UK Heckscheibe; ws: y UK Frontscheibe; sf: Seitenfenster [y hinten, y vorne], schraeg = Neigung hinten; tb: B-/C-Säule (y);
   ez: Einzug der Kabine je Seite; nase/heck: Rundung im Grundriss; gr: Kühleröffnung [halbe Breite, z0, z1]; r: Reifenradius */
const MOD={
 fz_tesla_y:{n:'Tesla Model Y',art:'SUV',L:4.79,B:1.92,BS:2.129,H:1.624,R:2.89,uh:1.011,r:.356,q:'Tesla Betriebsanleitung',f:0xd9dcdf,
  top:[[0,.86],[.06,1.04],[.2,1.13],[.8,1.4],[1.35,1.56],[2.05,1.624],[2.6,1.58],[3.1,1.4],[3.7,1.1],[4.15,1.0],[4.5,.9],[4.68,.8],[4.76,.7],[4.79,.58]],
  gu:[1.1,.98],dach:[1.1,2.72],hs:.24,ws:3.68,sf:[.72,3.5],schraeg:.38,tb:[2.22,1.3],ez:.24,nase:.42,heck:.24,gr:[.55,.24,.33],kw:'suv elektro'},
 fz_audi_a5:{n:'Audi A5 Avant',art:'Kombi',L:4.829,B:1.86,BS:2.099,H:1.46,R:2.892,uh:1.06,r:.34,q:Q_ADAC+', Audi MediaCenter',f:0x7d858d,
  top:[[0,.84],[.05,.97],[.16,1.04],[.62,1.34],[.85,1.385],[1.6,1.44],[2.2,1.46],[2.7,1.42],[3.15,1.26],[3.6,1.035],[4.15,.96],[4.55,.885],[4.72,.81],[4.8,.71],[4.829,.58]],
  gu:[.99,.93],dach:[.78,2.72],hs:.2,ws:3.56,sf:[.48,3.38],schraeg:.36,tb:[2.2,1.28],ez:.23,nase:.34,heck:.2,gr:[.42,.32,.6],kw:'kombi'},
 fz_mb_cla:{n:'Mercedes CLA',art:'Limousine',L:4.723,B:1.855,BS:2.021,H:1.468,R:2.79,uh:1.055,r:.33,q:Q_ADAC,f:0xb7bcc2,
  top:[[0,.86],[.05,1.0],[.14,1.06],[.5,1.12],[1.0,1.3],[1.55,1.43],[2.1,1.468],[2.6,1.43],[3.05,1.28],[3.53,1.045],[4.05,.965],[4.42,.88],[4.61,.8],[4.69,.7],[4.723,.57]],
  gu:[1.0,.93],dach:[1.4,2.66],hs:.52,ws:3.5,sf:[.86,3.32],schraeg:.42,tb:[2.14,1.3],ez:.24,nase:.42,heck:.32,gr:[.42,.36,.57],kw:'limousine coupe elektro'},
 fz_byd_ds:{n:'BYD Dolphin Surf',art:'Kleinwagen',L:3.99,B:1.72,BS:1.97,H:1.59,R:2.5,uh:.71,r:.305,q:'BYD Prospekt 2026',f:0xc9d2c4,
  top:[[0,.9],[.05,1.08],[.13,1.16],[.36,1.5],[.6,1.545],[1.2,1.585],[1.7,1.59],[2.2,1.53],[2.65,1.33],[3.11,1.09],[3.5,1.0],[3.76,.9],[3.89,.8],[3.96,.69],[3.99,.57]],
  gu:[1.07,.94],dach:[.5,2.26],hs:.17,ws:3.08,sf:[.36,2.94],schraeg:.16,tb:[1.72,.86],ez:.21,nase:.36,heck:.2,gr:[.42,.24,.34],kw:'kleinwagen elektro'},
 fz_kia_ev3:{n:'Kia EV3',art:'Kompakt-SUV',L:4.3,B:1.85,BS:2.09,H:1.56,R:2.68,uh:.78,r:.345,q:'kia.com, '+Q_ADAC,f:0x9aa79f,
  top:[[0,.92],[.04,1.06],[.12,1.12],[.42,1.43],[.62,1.5],[1.3,1.555],[1.85,1.56],[2.4,1.51],[2.85,1.35],[3.34,1.13],[3.8,1.07],[4.09,1.0],[4.21,.92],[4.28,.78],[4.3,.62]],
  gu:[1.06,1.02],dach:[.58,2.46],hs:.17,ws:3.31,sf:[.42,3.14],schraeg:.26,tb:[1.95,1.06],ez:.22,nase:.24,heck:.15,gr:[.5,.24,.34],kw:'suv elektro kompakt'},
 // bisherige Symbole ohne Marke: gleiche Masse wie vorher, neu auch in Ansicht und Schnitt
 fz_pw:{n:'Personenwagen (PW)',neutral:1,L:4.7,B:1.8,BS:2.04,H:1.48,R:2.75,uh:1.02,r:.33,f:0xb9c2cc,
  top:[[0,.84],[.05,.97],[.16,1.03],[.7,1.3],[1.2,1.42],[1.95,1.48],[2.5,1.44],[2.95,1.29],[3.48,1.05],[4.03,.97],[4.42,.88],[4.6,.8],[4.67,.7],[4.7,.57]],
  gu:[.99,.93],dach:[1.05,2.58],hs:.24,ws:3.43,sf:[.66,3.25],schraeg:.36,tb:[2.1,1.24],ez:.23,nase:.36,heck:.24,gr:[.46,.25,.35],kw:'personenwagen'},
 fz_klein:{n:'Kleinwagen',neutral:1,L:3.7,B:1.65,BS:1.88,H:1.5,R:2.4,uh:.6,r:.3,f:0xc9b8a6,
  top:[[0,.88],[.05,1.03],[.12,1.1],[.34,1.41],[.55,1.46],[1.1,1.5],[1.6,1.49],[2.05,1.42],[2.45,1.26],[2.89,1.04],[3.24,.95],[3.48,.86],[3.61,.77],[3.68,.67],[3.7,.55]],
  gu:[1.02,.92],dach:[.46,2.12],hs:.16,ws:2.86,sf:[.34,2.72],schraeg:.16,tb:[1.6,.8],ez:.2,nase:.34,heck:.2,gr:[.4,.24,.34],kw:'kleinwagen'}};

/* ================= Form ================= */
// glatte Kurve durch die Punkte ohne Überschwingen (monotone kubische Interpolation)
function kurve(P){const n=P.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]));
 m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
 return y=>{if(y<=P[0][0])return P[0][1];if(y>=P[n-1][0])return P[n-1][1];let i=0;while(y>P[i+1][0])i++;const h=P[i+1][0]-P[i][0],t=(y-P[i][0])/h,a=t*t,b=a*t;
  return(2*b-3*a+1)*P[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*P[i+1][1]+(b-a)*h*m[i+1]}}
const FORM=new Map();
function form(k){if(FORM.has(k))return FORM.get(k);const m=MOD[k],{L,B,H:Ho}=m,hb=B/2;
 const top=kurve(m.top),bot=kurve([[0,.44],[.05,.32],[.3,.23],[.7,.19],[L-.75,.18],[L-.3,.19],[L-.05,.23],[L,.33]]);
 // halbe Breite im Grundriss: Mitte voll, Front und Heck gerundet (Ellipsenviertel)
 const rund=(t,e)=>Math.pow(Math.max(0,1-Math.pow(1-cl(t,0,1),2.4)),e);
 const hw=y=>{const v=1-m.nase*(1-rund((L-y)/.95,.62)),h=1-m.heck*(1-rund(y/.7,.62));return hb*Math.min(v,h)};
 const gu=y=>lerp(m.gu[0],m.gu[1],cl((y-m.sf[0])/(m.sf[1]-m.sf[0]),0,1));
 const zb=y=>Math.min(gu(y),top(y)-.09);// Schulterlinie, vorne = Kante der Haube
 const hx=(y,z)=>{const b=zb(y);return z<=b?hw(y):hw(y)-m.ez*(z-b)/(Ho-m.gu[1])};// halbe Breite in der Höhe z
 // Stationen: an Front und Heck dichter
 const Y=[];for(let i=0;i<=44;i++)Y.push(L*(1-Math.cos(Math.PI*i/44))/2);
 // Querschnitt rechts, von unten nach oben (x ab Mitte)
 const ring=y=>{const w=hw(y),b=bot(y),s=zb(y),t=top(y),zk=Math.max(s+.03,t-.05);return[[w*.9,b],[w,b+.1],[w,Math.max(b+.12,s)],[hx(y,zk),zk],[Math.max(0,hx(y,zk)-.13),t-.008],[0,t]]};
 // vorderste/hinterste Stelle der Karosserie bei halber Breite x
 const yF=x=>{let a=L-1,b=L;for(let i=0;i<30;i++){const c=(a+b)/2;if(hw(c)>=x)a=c;else b=c}return a},yR=x=>{let a=0,b=.8;for(let i=0;i<30;i++){const c=(a+b)/2;if(hw(c)>=x)b=c;else a=c}return b};
 const F={m,k,L,B,hb,H:Ho,top,bot,hw,gu,zb,hx,Y,ring,yF,yR,rad:[m.uh,m.uh+m.R]};F.fl=flaechen(F);FORM.set(k,F);return F}
// Linien auf der Karosserie, 3D [x ab Mitte, y, z]; s: Seite (r rechts, l links, v vorne, h hinten), zu geschlossen, g Glas, u auch in der Draufsicht
function flaechen(F){const {m,L,top,hw,hx,gu,yF,yR}=F,o=[],reihe=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(lerp(a,b,i/n)));
 // Seite
 const [sR,sV]=m.sf,ob=y=>Math.max(gu(y)+.0,Math.min(top(y)-.085,gu(sR)+Math.max(0,(y-sR)/m.schraeg)*(top(sR+m.schraeg)-.085-gu(sR)))),un=y=>gu(y)+.025;
 const fenster=(a,b)=>{const u=reihe(a,b,14,y=>[y,un(y)]),v=reihe(a,b,14,y=>[y,Math.max(un(y),ob(y))]).reverse();return u.concat(v).filter((p,i,A)=>!i||Math.hypot(p[0]-A[i-1][0],p[1]-A[i-1][1])>1e-4)};
 const [tB,tC]=m.tb,sei=[];
 for(const [a,b] of [[sR,tC-.03],[tC+.03,tB-.04],[tB+.04,sV]])if(b-a>.12)sei.push({p:fenster(a,b),zu:1,g:1});
 const zS=.3,[aR,aV]=F.rad,rk=m.r+.045,tV=Math.min(sV-.12,aV-rk-.1);
 sei.push({p:[[tB,un(tB)],[tB,zS]],f:1},{p:[[tV,gu(tV)-.02],[tV+.02,.62],[tV-.02,zS],[tC+.12>aR+rk?tC:aR+rk+.03,zS]],f:1});
 {const yh=tC,p=[[yh,un(yh)],[yh,.72]];const q=[];for(let i=0;i<=8;i++){const a=(90-i*9.5)*Math.PI/180,y=aR+(rk+.03)*Math.cos(a),z=m.r+(rk+.03)*Math.sin(a);if(y>yh-.02&&z>zS)q.push([y,z])}sei.push({p:p.concat(q),f:1})}
 for(const y of [tB+.1,tC+.1])sei.push({p:[[y,gu(y)-.1],[y+.2,gu(y)-.1]],f:1});
 for(const y of F.rad){// Radlauf und Rad
  const bo=[];for(let i=0;i<=16;i++){const a=Math.PI*(1-i/16)*1.12-.06*Math.PI,q=[y+rk*Math.cos(a),m.r+rk*Math.sin(a)];if(q[1]>F.bot(y)-.01)bo.push(q)}sei.push({p:bo});
  const kr=(r,n=28)=>Array.from({length:n},(_,i)=>[y+r*Math.cos(i*2*Math.PI/n),m.r+r*Math.sin(i*2*Math.PI/n)]);
  sei.push({p:kr(m.r,40),zu:1,rad:1,w:.18},{p:kr(m.r*.7),zu:1,f:1},{p:kr(m.r*.16,14),zu:1,f:1});for(let i=0;i<5;i++){const a=Math.PI/2+i*2*Math.PI/5;sei.push({p:[[y+m.r*.16*Math.cos(a),m.r+m.r*.16*Math.sin(a)],[y+m.r*.7*Math.cos(a),m.r+m.r*.7*Math.sin(a)]],f:1})}}
 {const v=top(L-.12),h=top(.04);sei.push({p:[[L-.4,v-.05],[L-.09,v-.165],[L-.07,v-.09],[L-.2,v-.045]],zu:1,f:1},{p:[[.3,h-.13],[.05,h-.2],[.04,h-.1],[.24,h-.09]],zu:1,f:1})}
 for(const s of [1,-1])for(const q of sei)o.push({s:s>0?'r':'l',zu:q.zu,g:q.g,f:q.f,rad:q.rad,w:q.w,p:q.p.map(([y,z])=>[s*(q.rad?F.hb:hx(y,z)),y,z])});
 // Front- und Heckscheibe
 const scheibe=(yu,yo,s,bug)=>{const n=8,xu=hx(yu,top(yu)-.03)-.07,xo=hx(yo,top(yo)-.05)-.09,u=reihe(-xu,xu,n,x=>{const y=yu+bug*(1-(x/xu)**2);return[x,y,top(y)+.004]}),v=reihe(xo,-xo,n,x=>{const y=yo+bug*.45*(1-(x/xo)**2);return[x,y,top(y)-.012]});return{s,zu:1,g:1,u:1,p:u.concat(v)}};
 o.push(scheibe(m.ws-.12,m.dach[1],'v',.13),scheibe(m.hs+.06,m.dach[0],'h',-.05));
 // Leuchten, Kühleröffnung, Schild, Haube/Heckklappe
 const lampe=(s,yy,x0,x1,z0,z1,d)=>{for(const k of [1,-1]){const u=reihe(x0,x1,5,x=>[k*x,yy(x),lerp(z0,z0+d,(x-x0)/(x1-x0))]),v=reihe(x1,x0,5,x=>[k*x,yy(x),lerp(z1,z1+d,(x-x0)/(x1-x0))]);o.push({s,zu:1,f:1,p:u.concat(v)})}};
 const zv=top(L-.12),wv=hw(L-.14),wh=hw(.12),zh=top(.04);
 lampe('v',yF,wv*.56,wv*.985,zv-.2,zv-.11,.045);lampe('h',yR,wh*.5,wh*.985,zh-.2,zh-.1,.02);
 const [g,g0,g1]=m.gr;o.push({s:'v',zu:1,f:1,p:[[-g*.86,L,g0],[g*.86,L,g0],[g,L,g1],[-g,L,g1]]});
 o.push({s:'h',zu:1,f:1,p:[[-.26,0,.62],[.26,0,.62],[.26,0,.73],[-.26,0,.73]]},{s:'v',zu:1,f:1,p:[[-.26,L,.4],[.26,L,.4],[.26,L,.51],[-.26,L,.51]]});
 o.push({s:'h',f:1,p:[[-wh*.93,.02,.5],[wh*.93,.02,.5]]});
 return o}

/* ================= Draufsicht ================= */
const Ln=(p,zu,thin)=>['l',p,zu,thin];
function draw(k,grob){const F=form(k),{m,L,hb,hw,hx,top,gu}=F,o=[],X=p=>[hb+p[0],p[1]],n=[];
 const Y=F.Y,re=Y.map(y=>[hb+hw(y),y]),li=Y.map(y=>[hb-hw(y),y]).reverse();o.push(Ln(re.concat(li),1,0));
 for(const q of F.fl)if(q.u)o.push(Ln(q.p.map(X),1,1));if(grob)return o;
 const [a,b]=m.sf,ys=Array.from({length:19},(_,i)=>lerp(a+.05,b-.02,i/18));
 for(const s of [1,-1]){// Seitenfenster von oben, Haube, Leuchten, Spiegel
  o.push(Ln(ys.map(y=>[hb+s*(hx(y,gu(y))-.035),y]).concat(ys.slice().reverse().map(y=>{const z=Math.max(gu(y)+.02,top(y)-.085);return[hb+s*(hx(y,z)-.035),y]})),1,1));
  for(const t of m.tb)o.push(Ln([[hb+s*(hx(t,gu(t))-.035),t],[hb+s*(hx(t,top(t)-.085)-.035),t]],0,1));
  o.push(Ln([.02,.25,.5,.75,1].map(t=>{const y=lerp(m.ws-.05,L-.16,t);return[hb+s*(hw(y)*lerp(.8,.62,t)),y]}),0,1));
  const wv=hw(L-.14),wh=hw(.12),xs=[.56,.7,.84,.95,.985];
  o.push(Ln(xs.map(t=>[hb+s*wv*t,F.yF(wv*t)-.012]).concat([[hb+s*(hw(L-.42)-.012),L-.42],[hb+s*wv*.62,F.yF(wv*.56)-.13]]),1,1));
  o.push(Ln(xs.map(t=>[hb+s*wh*t,F.yR(wh*t)+.012]).concat([[hb+s*(hw(.26)-.012),.26],[hb+s*wh*.6,F.yR(wh*.5)+.09]]),1,1));
  const ym=m.sf[1]-.16,x0=hw(ym),x1=m.BS/2;o.push(Ln([[hb+s*x0,ym+.02],[hb+s*(x0+.05),ym-.045],[hb+s*(x1-.02),ym-.06],[hb+s*x1,ym-.03],[hb+s*(x1-.015),ym+.055],[hb+s*(x0+.05),ym+.1],[hb+s*x0,ym+.075]],0,1))}
 o.push(Ln([-1,-.6,0,.6,1].map(t=>[hb+t*hw(.2)*.78,m.hs-.04-.04*(1-t*t)]),0,1));
 return o}

/* ================= Lage in der Höhe ================= */
// Im Gebäude (Garage, Carport mit Raum) steht das Auto auf dem Boden des Geschosses, draussen auf dem Terrain (beide Achsen, also auch geneigt).
// Ohne Geländedaten gilt die Terrainannahme des Programms (−0.22, wie die Grundlinie in Schnitt und Fassade).
function terr(p){const G=C.GEL;if(!G)return null;const t=G.G().tp||{},k=['neu','gew','urs'].find(k=>(t[k]||[]).length);if(!k)return -.22;const h=G.hAt(k,p);return h==null||!isFinite(h)?null:h-G.G().ref}
function drinnen(e,q){for(const r of C.M.rooms||[])if(r.lv===e.lv&&r.poly&&r.poly.length>2&&C.inPoly(q,r.poly))return true;return false}
function aufGebaeude(q){try{const U=C.GEL&&C.GEL.umriss&&C.GEL.umriss();return !!(U&&U.length&&C.GEL.inUmriss(q,U))}catch(x){return false}}
function stand(e){const F=form(e.s),lv=C.M.levels.find(l=>l.id===e.lv),z0=lv?lv.z:0,X=Z.symXf(e),m=X([F.hb,F.L/2]),fest=()=>z0;
 if(!lv||drinnen(e,m)||aufGebaeude(m))return fest;const a=terr(X([F.hb,F.rad[0]])),b=terr(X([F.hb,F.rad[1]]));
 if(a==null||b==null||Math.abs((a+b)/2-z0)>1.5)return fest;return y=>a+(b-a)*(y-F.rad[0])/(F.rad[1]-F.rad[0])}
const autos=()=>(C.M.symb||[]).filter(e=>e&&e.p&&MOD[e.s]&&!e.weg);

/* ================= Ansicht und Schnitt ================= */
let PC=null;const PCU=new URL('./polygon-clipping.min.js',import.meta.url).href;
(async()=>{try{const t=await(await fetch(PCU)).text(),m={exports:{}};new Function('module','exports',t)(m,m.exports);PC=m.exports&&m.exports.union?m.exports:null;if(PC&&autos().length&&/^(ansicht|schnitt)$/.test(C.viewMode))C.renderPlan()}catch(e){PC=null}})();
const r4=v=>Math.round(v*1e4)/1e4;
function umriss(F,P){const huelle=q=>C.hull2(q),R=F.Y.map(y=>{const r=F.ring(y);return r.map(([x,z])=>P(x,y,z)).concat(r.map(([x,z])=>P(-x,y,z)))}),T=[];
 for(let i=0;i<R.length-1;i++)T.push(huelle(R[i].concat(R[i+1])));
 for(const y of F.rad)for(const s of [1,-1]){const q=[];for(let i=0;i<32;i++){const a=i*Math.PI/16;for(const x of [F.hb,F.hb-.2])q.push(P(s*x,y+F.m.r*Math.cos(a),F.m.r+F.m.r*Math.sin(a)))}T.push(huelle(q))}
 const G=T.filter(q=>q.length>2&&Math.abs(C.polyArea(q))>1e-6);if(!PC)return[huelle(G.flat())];
 try{const U=PC.union(...G.map(q=>{const r=q.map(p=>[r4(p[0]),r4(p[1])]);return[r.concat([r[0]])]}));return U.map(pg=>pg[0].slice(0,-1))}catch(e){return[huelle(G.flat())]}}
function spiegel(F){const o=[],m=F.m,y=m.sf[1]-.16,z=F.gu(y)+.03;for(const s of [1,-1])o.push([F.hw(y)-.04,m.BS/2].flatMap(x=>[y-.06,y+.09].flatMap(yy=>[z,z+.14].map(zz=>[s*x,yy,zz]))));return o}
H.elevData.push(({E,items,U,Dp})=>{if(!/^(ansicht|schnitt)$/.test(C.viewMode))return;
 for(const e of autos()){if(e.ab)continue;const F=form(e.s),X=Z.symXf(e),h=stand(e),P=(x,y,z)=>{return[U(X([F.hb+x,y])),h(y)+z]},ds=[[0,0],[F.B,0],[F.B,F.L],[0,F.L]].map(q=>Dp(X(q))),d0=Math.min(...ds),d1=Math.max(...ds);
  // Autos werden nie geschnitten: läuft der Schnitt durch das Auto, steht es ganz dahinter (ausser es liegt fast ganz vor der Ebene)
  if(E.cut&&(d1<=0||d1/(d1-Math.min(0,d0))<.25))continue;let d=E.cut?Math.max(d0,.02):d0,n=0;const push=o=>items.push(Object.assign({t:'p',fz:e.id,d:d-(n++)*1e-5},o));
  const grob=C.scale>=200,o0=X([0,0]),dir=v=>{const q=X(v);return Dp(q)-Dp(o0)},blick={r:-dir([1,0]),l:dir([1,0]),v:-dir([0,1]),h:dir([0,1])};// > 0 = Seite schaut zum Betrachter
  for(const q of spiegel(F)){const pts=C.hull2(q.map(p=>P(...p)));if(pts.length>2)push({pts,lw:.13})}
  for(const pts of umriss(F,P)){const us=pts.map(q=>q[0]);push({pts,lw:.25,u0:Math.min(...us),u1:Math.max(...us)})}
  for(const q of F.fl){if(blick[q.s]<.2)continue;if(grob&&!q.g&&!q.rad)continue;push({pts:q.p.map(p=>P(...p)),offen:q.zu?0:1,fill:q.zu?(q.g?'#e3eef7':q.f&&!q.rad?'none':'#fff'):'none',lw:q.w||(q.f?.1:.13)})}}});

// Fassade mit Geländedaten: das Erdreich wird in der Fassadenflucht über alles gezeichnet. Ein Auto davor steht am Hang tiefer,
// sein unterer Teil gehört vor das Erdreich (nur dort nochmals gezeichnet, Koten und Texte darüber bleiben unberührt).
let NCL=0;
H.elevDraw.push(D=>{if(!D||!D.E||D.E.cut||C.viewMode!=='ansicht')return'';const fd=D.items.filter(i=>i.t==='f').map(i=>i.d);if(!fd.length)return'';
 const tp=C.GEL&&C.GEL.G().tp||{};if(!['neu','gew','urs'].some(k=>(tp[k]||[]).length))return'';// ohne Gelände liegt das Erdreich schon darunter
 const d0=Math.min(...fd),E=D.E,I=D.items.filter(i=>i.fz&&i.d<d0);if(!I.length)return'';
 const us=I.flatMap(i=>i.pts.map(q=>q[0])),a=Math.min(...us)-.1,b=Math.max(...us)+.1,W=q=>C.W2S(q).map(v=>v.toFixed(1)).join(','),T=[];
 for(let i=0;i<=60;i++){const u=lerp(a,b,i/60),t=terr([E.O[0]+E.u[0]*u+E.v[0]*d0,E.O[1]+E.u[1]*u+E.v[1]*d0]);if(t!=null)T.push([u,t+C.pm(.3)])}
 if(T.length<2)return'';const zu=Math.min(...I.flatMap(i=>i.pts.map(q=>q[1])),...T.map(q=>q[1]))-1,id='fzcl_'+(++NCL);
 return`<clipPath id="${id}"><polygon points="${T.map(W).join(' ')} ${W([b,zu])} ${W([a,zu])}"/></clipPath><g clip-path="url(#${id})" data-fzvor="1" pointer-events="none">`+I.map(i=>`<${i.offen?'polyline':'polygon'} points="${i.pts.map(W).join(' ')}" fill="${i.fill||'#fff'}" stroke="#222" stroke-width="${C.lw(i.lw)}" stroke-linejoin="round"/>`).join('')+'</g>'});

/* ================= Situation ================= */
// nur Autos im Freien: was unter dem Dach steht, sieht man von oben nicht
H.sitUeber=H.sitUeber||[];
H.sitUeber.push(({PS,LW,vp})=>{let o='';for(const e of autos()){if(e.ab)continue;const F=form(e.s),X=Z.symXf(e);if(aufGebaeude(X([F.hb,F.L/2])))continue;const g=draw(e.s,true);
  o+=`<g data-sauto="${e.id}" pointer-events="none">`+g.map((q,i)=>`<polygon points="${PS(q[1].map(X))}" fill="${i?'none':'#fff'}" stroke="#111" stroke-width="${LW(i?.1:.18)}" stroke-linejoin="round"/>`).join('')+'</g>'}return o});

/* ================= 3D ================= */
const MAT=new Map(),GLAS=0x3b4650,RAD=0x24272a,FELGE=0xaeb4ba;
H.build3.push((model3,{li,pick})=>{const M=C.M,by=new Map();
 for(const e of autos()){const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const F=form(e.s),m=F.m,X=Z.symXf(e),h=stand(e),mir=e.mir?-1:1;
  const T=p=>{const q=X([F.hb+p[0],p[1]]);return C.T3(q[0],q[1],h(p[1])+p[2])},B=c=>by.get(c)||by.set(c,{a:[],ids:[]}).get(c);
  const tri=(c,a,b,d)=>{const x=B(c),v=mir>0?[a,b,d]:[a,d,b];for(const p of v){const t=T(p);x.a.push(t.x,t.y,t.z)}x.ids.push(e.id)},quad=(c,a,b,d,f)=>{tri(c,a,b,d);tri(c,a,d,f)};
  const R=F.Y.map(y=>F.ring(y).map(([x,z])=>[x,y,z])),n=R[0].length,sp=p=>[-p[0],p[1],p[2]];
  for(let j=0;j<R.length-1;j++){const ym=(F.Y[j]+F.Y[j+1])/2,kab=F.top(ym)-F.gu(ym)>.12&&ym>m.sf[0]&&ym<m.sf[1],sch=(ym>m.dach[1]&&ym<m.ws)||(ym<m.dach[0]&&ym>m.hs);
   for(let q=0;q<n-1;q++){const c=q===2&&kab?GLAS:q===4&&sch?GLAS:m.f,a=R[j][q],b=R[j+1][q],d=R[j+1][q+1],f=R[j][q+1];quad(c,a,b,d,f);quad(c,sp(a),sp(f),sp(d),sp(b))}
   const a=R[j][0],b=R[j+1][0];quad(RAD,sp(a),sp(b),b,a)}
  for(const [r,vo] of [[R[0],0],[R[R.length-1],1]])for(let q=0;q<n-1;q++){const a=r[q],b=r[q+1];if(vo)quad(m.f,a,sp(a),sp(b),b);else quad(m.f,a,b,sp(b),sp(a))}
  for(const y of F.rad)for(const s of [1,-1]){const N=28,xa=s*(F.hb+.004),xi=s*(F.hb-.2),K=(x,r,i)=>{const a=i*2*Math.PI/N;return[x,y+r*Math.cos(a),m.r+r*Math.sin(a)]};
   for(let i=0;i<N;i++){const g=(c,...p)=>s>0?quad(c,...p):quad(c,p[0],p[3],p[2],p[1]);g(RAD,K(xi,m.r,i),K(xa,m.r,i),K(xa,m.r,i+1),K(xi,m.r,i+1));g(RAD,K(xa,m.r*.7,i),K(xa,m.r*.7,i+1),K(xa,m.r,i+1),K(xa,m.r,i));
    const c=[xa-s*.012,y,m.r],a=K(xa,m.r*.7,i),b=K(xa,m.r*.7,i+1);if(s>0)tri(FELGE,c,a,b);else tri(FELGE,c,b,a)}}
  for(const q of spiegel(F)){const [a,b,c,d,f,g,k,l]=q,s=q[0][0]>0;for(const p of [[a,c,d,b],[f,g,l,k],[a,b,g,f],[c,k,l,d],[a,f,k,c],[b,d,l,g]])s?quad(m.f,...p):quad(m.f,p[0],p[3],p[2],p[1])}}
 for(const [col,b] of by){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();
  const base=MAT.get(col)||MAT.set(col,new THREE.MeshStandardMaterial({color:col,roughness:col===GLAS?.15:col===RAD?.9:.45,metalness:0,side:THREE.DoubleSide})).get(col),o=new THREE.Mesh(g,base);
  o.userData.std=base;o.userData.cap=C.capMat(base,'auto'+col);o.castShadow=true;o.receiveShadow=true;o.userData.ids=b.ids;o.userData.sym2d=1;o.name='auto';model3.add(o);pick.push(o)}});

/* ================= Liste (Symbol › Fahrzeuge) und Angaben ================= */
{const alt=Object.entries(SYM),neu=Object.entries(MOD).map(([k,m])=>[k,{g:'Fahrzeuge',n:`${m.n} ${f2(m.B)}×${f2(m.L)}`,w:m.B,d:m.L,sy:1,kw:'auto pw fahrzeug garage '+(m.art||'')+' '+(m.kw||''),draw:()=>draw(k,C.scale>=200)}]);
 const rest=alt.filter(([k])=>!MOD[k]);let i=rest.findIndex(([k])=>k==='fz_moto');if(i<0)i=rest.length;rest.splice(i,0,...neu);for(const [k] of alt)delete SYM[k];for(const [k,v] of rest)SYM[k]=v}
H.propsAdd.push(el=>{const m=el&&MOD[el.s];if(!m)return'';const z=(a,b)=>`<div><span>${a}</span><b>${b}</b></div>`;
 return`<div class="layers" data-auto="${el.s}">`+(m.art?z('Fahrzeugart',m.art):'')+z('Länge',f2(m.L)+' m')+z('Breite ohne / mit Spiegeln',f2(m.B)+' / '+f2(m.BS)+' m')+z('Höhe',f2(m.H)+' m')+z('Radstand',f2(m.R)+' m')+`</div>`+(m.neutral?'':`<p class="sub">Masse: ${C.esc(m.q)}. Form vereinfacht gezeichnet.</p>`)});
C.autos={MOD,form,draw,stand,ist:s=>!!MOD[s]};
