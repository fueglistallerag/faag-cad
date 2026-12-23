// mod:autos – aktuelle Automodelle als Muster (Christian 22.12.2026: «lieber ein paar aktuelle Modelle … Draufsicht oder auch in der
// Seitenansicht»). Kein neues Werkzeug: Symbol › Fahrzeuge. Ein Modell = Masse + wenige Profilpunkte; daraus entstehen Draufsicht
// (Grundriss, Situation), Ansicht aus jeder Richtung (Fassade, Schnitt) und der Körper im 3D. Alles aus derselben Form, darum passt es zusammen.
// Eigene, vereinfachte Zeichnungen nach den Massen: keine fremden CAD-Blöcke oder Bilder, keine Markenlogos.
//
// Formdaten je Modell samt Quellen: autoformen.js
//
// Lokal wie alle Symbole: x quer (0…B), y längs (0 = Heck, L = Front), z ab Standfläche.
import {MOD} from './autoformen.js';
const C=window.CAD,H=C.HOOKS,THREE=C.THREE,Z=C.SYMB,SYM=Z&&Z.SYM||{};
const f2=v=>(+v+1e-9).toFixed(2),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

/* ================= Form ================= */
// glatte Kurve durch die Punkte ohne Überschwingen (monotone kubische Interpolation)
function kurve(P){const n=P.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]));
 m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
 return y=>{if(y<=P[0][0])return P[0][1];if(y>=P[n-1][0])return P[n-1][1];let i=0;while(y>P[i+1][0])i++;const h=P[i+1][0]-P[i][0],t=(y-P[i][0])/h,a=t*t,b=a*t;
  return(2*b-3*a+1)*P[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*P[i+1][1]+(b-a)*h*m[i+1]}}
const pts=t=>t.split(',').map(q=>q.trim().split(' ').map(Number));
const FORM=new Map();
function form(k){if(FORM.has(k))return FORM.get(k);const m=MOD[k],{L,B,H:Ho}=m,hb=B/2;
 const [ry,rz,rr]=m.rr||[0],rad=y=>rr&&y<ry,to=kurve(pts(m.top)),bo=kurve(pts(m.bot)),pv=kurve(pts(m.pv)),ph=kurve(pts(m.ph));// rad: Reserverad am Heck
 const top=y=>rad(y)?rz+rr:to(y),bot=y=>rad(y)?rz-rr:bo(y),hw=y=>rad(y)?rr:hb*Math.min(pv(L-y),ph(y-ry));// halbe Breite im Grundriss
 const gu=y=>lerp(m.gu[0],m.gu[1],cl((y-m.sf[0])/(m.sf[1]-m.sf[0]),0,1));
 // Querschnitt rechts, von unten nach oben (x ab Mitte): Schweller, Flanke, Schulter, Kabine bzw. Haube, Dach
 const ring=y=>{if(rad(y))return Array.from({length:11},(_,i)=>[rr*Math.sin(i*Math.PI/10),rz-rr*Math.cos(i*Math.PI/10)]);const w=hw(y),b=bot(y),t=top(y),h=t-b,z1=b+Math.min(.1,h*.2),s=Math.max(Math.min(gu(y),t-.09),b+h*.5),z2=Math.max(z1+.001,Math.min(s-Math.min(.12,h*.12),s*.5+.2)),zk=Math.max(s+.01,t-Math.min(.065,h*.17)),
   xk=w*m.sh-m.ez*(zk-s)/(Ho-m.gu[1]);return[[w*.9,b],[w,z1],[w,z2],[w*(1-(1-m.sh)*.4),lerp(z2,s,.65)],[w*m.sh,s],[xk,zk],...[1,.8,.55,.28,0].map(u=>[Math.max(0,xk-.06)*u,t-Math.min(.03,h*.09)*u*u])]};
 const hx=(y,z)=>{const r=ring(y);if(z<=r[0][1])return r[0][0];for(let i=1;i<r.length;i++)if(z<=r[i][1])return lerp(r[i-1][0],r[i][0],(z-r[i-1][1])/(r[i][1]-r[i-1][1]||1));return 0};
 const drin=(x,z,y)=>z>=bot(y)-.14&&z<=top(y)&&hx(y,z)>=x;
 // Stelle auf der Karosserie: von vorne/hinten gesehen (x,z) → y, von oben (x,y) → z
 const trifft=(x,z,v,tief)=>{x=Math.abs(x);for(let n=0;n<40;n++,x*=.985)for(let i=0;i<(tief?120:22);i++){const y=v?L-i*.02:i*.02;if(drin(x,z,y)){let a=y,b=v?Math.min(L,y+.02):Math.max(0,y-.02);for(let j=0;j<12;j++){const c=(a+b)/2;if(drin(x,z,c))a=c;else b=c}return[x,a]}}return[x,v?L:0]};
 const seit=(y,z)=>Math.max(hx(y,Math.min(z,top(y)-.08)),hw(y)*.6);// Flanke von der Seite gesehen (y,z) → x
 const zo=(x,y)=>{const r=ring(y);x=Math.abs(x);for(let i=r.length-1;i>0;i--)if(x<=r[i-1][0])return lerp(r[i][1],r[i-1][1],(x-r[i][0])/(r[i-1][0]-r[i][0]||1));return r[3][1]};
 const Y=[];for(let i=0;i<=64;i++)Y.push(L*(1-Math.cos(Math.PI*i/64))/2);if(rr)Y.push(ry-.001,ry+.001,...pts(m.top).map(q=>q[0]).filter(y=>y>ry&&y<L));Y.sort((a,b)=>a-b);// Stationen: an Front und Heck dichter
 const F={m,k,L,B,hb,H:Ho,top,bot,hw,gu,hx,zo,trifft,seit,Y,ring,rad:[m.uh,m.uh+m.R],ex:m.ex.map(e=>({p:C.hull2(pts(e.p)),x:e.x}))};F.fl=flaechen(F);FORM.set(k,F);return F}

// Felge als Flächen in Einheiten des Reifenradius (Rand bei .74), je Modell anders
const FELGEN={
 tesla:()=>stern(5,a=>bogen([[.14,-.5],[.3,-.28],[.5,-.2],[.7,-.22],[.72,.35],[.72,.75],[.5,.62],[.3,.55],[.16,.6]],a)),
 audi:()=>stern(10,a=>bogen([[.14,-.1],[.42,-.06],[.71,-.24],[.71,-.15],[.5,0],[.71,.15],[.71,.24],[.42,.06],[.14,.1]],a)),
 cla:()=>stern(14,a=>bogen([[.16,-.12],[.71,-.07],[.71,.07],[.16,.12]],a)),
 byd:()=>stern(5,a=>bogen([[.14,-.4],[.36,-.13],[.71,-.42],[.71,-.27],[.46,0],[.71,.27],[.71,.42],[.36,.13],[.14,.4]],a)),
 ev3:()=>stern(5,a=>bogen([[.5,-.34],[.62,-.38],[.64,.36],[.53,.3]],a)).concat([bogen([[.3,0],[.3,1.257],[.3,2.513],[.3,3.77],[.3,5.027]],.6)]),
 ev9:()=>stern(5,a=>bogen([[.4,-.36],[.7,-.5],[.71,-.25],[.71,0],[.71,.25],[.7,.5],[.4,.36]],a)).concat([bogen([[.24,0],[.24,1.257],[.24,2.513],[.24,3.77],[.24,5.027]],.6)]),
 golf:()=>stern(5,a=>bogen([[.14,-.45],[.4,-.3],[.71,-.5],[.71,-.02],[.45,.02],[.14,.35]],a)),
 tiguan:()=>stern(5,a=>bogen([[.14,-.25],[.4,-.12],[.71,-.36],[.71,-.24],[.47,0],[.71,.24],[.71,.36],[.4,.12],[.14,.25]],a)),
 kodiaq:()=>stern(5,a=>bogen([[.16,-.5],[.38,-.24],[.44,-.5],[.71,-.4],[.71,-.1],[.5,.02],[.44,.3],[.16,.5]],a)),
 glc:()=>stern(10,a=>bogen([[.16,-.17],[.71,-.1],[.71,.13],[.16,.1]],a)),
 x1:()=>stern(9,a=>bogen([[.14,-.2],[.71,-.17],[.71,.03],[.14,.18]],a)),
 x5:()=>stern(5,a=>bogen([[.14,-.3],[.42,-.2],[.71,-.52],[.71,-.4],[.5,-.08],[.71,.1],[.71,.24],[.42,.14],[.14,.3]],a)),
 q5:()=>stern(5,a=>bogen([[.14,-.4],[.71,-.3],[.71,-.17],[.3,-.05],[.3,.05],[.71,.17],[.71,.3],[.14,.4]],a)),
 cayenne:()=>stern(10,a=>bogen([[.14,-.16],[.5,-.05],[.71,-.13],[.71,.13],[.5,.05],[.14,.16]],a)),
 p911:()=>stern(10,a=>bogen([[.14,-.05],[.38,-.03],[.71,-.29],[.71,-.21],[.45,0],[.71,.21],[.71,.29],[.38,.03],[.14,.05]],a)),
 gk:()=>stern(6,a=>bogen([[.14,-.42],[.34,-.2],[.71,-.36],[.71,-.13],[.36,0],[.71,.13],[.71,.36],[.34,.2],[.14,.42]],a)),
 neutral:()=>stern(5,a=>bogen([[.14,-.5],[.71,-.16],[.71,.16],[.14,.5]],a))};
const stern=(n,f)=>Array.from({length:n},(_,i)=>f(Math.PI/2+i*2*Math.PI/n)),bogen=(P,a)=>P.map(([r,w])=>[r*Math.cos(a+w),r*Math.sin(a+w)]);
const kreis=(y,z,r,n=36)=>Array.from({length:n},(_,i)=>[y+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);
// stumpfe Ecken (bis 38°) zu Rundungen, scharfe Ecken bleiben
const weich=(P,zu)=>{for(let k=0;k<2;k++){const n=P.length,o=[];P.forEach((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n];if(!zu&&(!i||i===n-1))return o.push(p);
 const u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],w=Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]));if(w>.66||w<.03)return o.push(p);o.push([p[0]-u[0]*.27,p[1]-u[1]*.27],[p[0]+v[0]*.27,p[1]+v[1]*.27])});P=o}return P};
const fein=(P,zu,d)=>{const o=[];P.forEach((p,i)=>{if(i===P.length-1&&!zu)return o.push(p);const q=P[(i+1)%P.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/d));for(let j=0;j<n;j++)o.push([lerp(p[0],q[0],j/n),lerp(p[1],q[1],j/n)])});return o};

// Alles auf der Karosserie. s: Seite (r rechts, l links, v vorne, h hinten, t oben), t: Art (wie in autoformen.js, dazu P Reifen), e: eben [a,b] (Seite y z, vorne/hinten x z, oben x y),
// p: dasselbe im Raum [x ab Mitte, y, z], zu geschlossen, u auch in der Draufsicht, rad: Rad (liegt vor der Karosserie)
function flaechen(F){const {m,L,hb,top,hx,zo,trifft,seit}=F,o=[];
 const teil=(s,t,e,x={})=>{const zu=t!=='l';if(!x.rad&&t!=='P')e=weich(e,zu);const q=fein(e,zu,s==='r'||s==='l'?.2:.1),sx=s==='l'?-1:1;
  o.push(Object.assign({s,t,zu,e,p:q.map(([a,b])=>s==='t'?[a,b,zo(a,b)]:s==='v'||s==='h'?x.y!=null?[a,x.y,b]:(([u,y])=>[Math.sign(a)*u,y,b])(trifft(a,b,s==='v',x.tief)):[sx*(x.rad?hb:seit(a,b)),a,b])},x))};
 // Front und Heck: rechte Hälfte gespiegelt; was in der Mitte beginnt, wird zusammengehängt
 for(const s of ['v','h'])for(const [t0,q,u0] of m[s]){let e=pts(q),t=t0;if(t==='O'){e=kreis(e[0][0],e[0][1],e[1][0],18);t='N'}const u=u0||/[SR]/.test(t)&&e[0][0]?1:0,tief=!!u0,sp=e.map(([a,b])=>[-a,b]).reverse(),n=e.length-1;
  if(!e[0][0]&&(!e[n][0]||t==='l'))teil(s,t,(t==='l'?sp:e[n][1]===e[0][1]?sp.slice(1):sp).concat(e.slice(t==='l'?1:0)),{u,tief});else if(t==='l'&&!e[n][0])teil(s,t,e.concat(sp.slice(1)),{u,tief});else{teil(s,t,e,{u,tief});teil(s,t,sp,{u,tief})}}
 // Reifen unter dem Stossfänger
 for(const [s,y] of [['v',F.rad[1]],['h',F.rad[0]]])for(const k of [1,-1]){const b=F.bot(s==='v'?L-.25:(m.rr?m.rr[0]:0)+.25)-.01;teil(s,'P',[[k*(hb-.22),0],[k*hb*.995,0],[k*hb*.995,b],[k*(hb-.22),b]],{y})}
 // Front-, Heckscheibe, Dachglas: in der Mitte vor- bzw. zurückgewölbt
 const scheibe=(yu,yo,s,bug)=>{bug*=m.wb||1;const n=8,xu=hx(yu,top(yu)-.05)-.05,xo=hx(yo,top(yo)-.05)-.07,R=(a,b,f)=>Array.from({length:n+1},(_,i)=>f(lerp(a,b,i/n)));
  const e=R(-xu,xu,x=>[x,yu-bug*(x/xu)**2]).concat(R(xo,-xo,x=>[x,yo-bug*.4*(x/xo)**2]));o.push({s,t:'G',zu:1,u:1,oben:1,e,p:e.map(([x,y])=>[x,y,zo(x,y)])})};
 scheibe(m.ws[0],m.ws[1],'v',.16);scheibe(m.hs[0],m.hs[1],'h',-.06);if(m.dg)scheibe(m.dg[1],m.dg[0],'t',.05);
 // Reserverad: deckt von hinten die Heckscheibe ab
 if(m.rr)for(const [t,f] of [['K',1],['N',.86],['N',.3]])teil('h',t,kreis(0,m.rr[1],m.rr[2]*f),{y:0});
 // Seite, darüber Radlauf und Rad
 const felge=FELGEN[m.rad]();
 for(const s of ['r','l']){for(const [t,q] of m.s)teil(s,t,pts(q));
  for(const y of F.rad){const bo=(r,a)=>{const w=[];for(let i=0;i<=20;i++){const t=Math.PI*(a?i/20:1-i/20),z=m.r+r*Math.sin(t);w.push([y+r*Math.cos(t),z])}return w};
   const b=.27;if(m.rk)teil(s,'K',[[y-m.ra-m.rk,b]].concat(bo(m.ra+m.rk),[[y+m.ra+m.rk,b]]));teil(s,'D',[[y-m.ra,b]].concat(bo(m.ra),[[y+m.ra,b]]));
   teil(s,'P',kreis(y,m.r,m.r,48),{rad:1});teil(s,'D',kreis(y,m.r,m.r*.74),{rad:2});for(const f of felge)teil(s,'F',f.map(([a,z])=>[y+a*m.r,m.r+z*m.r]),{rad:3});teil(s,'F',kreis(y,m.r,m.r*.13,14),{rad:3})}}
 return o}

/* ================= Draufsicht ================= */
const Ln=(p,zu,thin)=>['l',p,zu,thin];
function draw(k,grob){const F=form(k),{m,hb,hw,hx}=F,o=[],X=p=>[hb+p[0],p[1]];
 const Y=F.Y,re=Y.map(y=>[hb+hw(y),y]),li=Y.map(y=>[hb-hw(y),y]).reverse();o.push(Ln(re.concat(li),1,0));
 const sp=F.ex.find(e=>!e.x[0]&&e.x[1]>.2&&Math.max(...e.p.map(q=>q[0]))>m.hs[0]),ys=sp?Math.min(...sp.p.map(q=>q[0])):null;// Heckspoiler deckt die Heckscheibe von oben ab
 for(const q of F.fl)if(q.u&&q.oben&&(q.s!=='t'||!grob)){let p=q.p;if(sp&&q.s==='h'){if(ys-m.hs[0]<.05)p=null;else p=p.map(([x,y,z])=>[x,Math.min(y,ys),z])}if(p)o.push(Ln(p.map(X),1,1))}if(grob)return o;
 for(const q of F.fl)if(q.u&&!q.oben)o.push(Ln(q.p.map(X),q.zu,1));
 for(const e of F.ex){const a=Math.min(...e.p.map(q=>q[0])),b=Math.max(...e.p.map(q=>q[0])),[x0,x1]=e.x;if(x1<.1)continue;
  if(x0)for(const s of [1,-1])o.push(Ln([[hb+s*x0,a],[hb+s*x1,a],[hb+s*x1,b],[hb+s*x0,b]],1,1));else o.push(Ln([[-1,.05],[-.6,.015],[0,0],[.6,.015],[1,.05]].map(([t,d])=>[hb+t*x1,a+d]).concat([[hb+x1,b],[hb-x1,b]]),1,1))}
 const G=F.fl.filter(q=>q.t==='G'&&q.s==='r'),ganz=m.v.some(q=>q[0]==='S'&&q[2]),// Scheinwerfer liegt oben auf dem Kotflügel: von oben schon ganz gezeichnet
  S=F.fl.filter(q=>(q.t==='R'||q.t==='S'&&!ganz)&&(q.s==='r'||q.s==='l'));
 for(const q of G)for(const s of [1,-1])o.push(Ln(q.p.map(p=>[hb+s*p[0],p[1]]),1,1));// Seitenfenster
 for(const q of S)o.push(Ln(q.p.map(X),1,1));// um die Ecke gezogene Leuchten
 for(const q of m.s)if(q[0]==='D'){const e=pts(q[1]);if(e.length===4&&Math.max(...e.map(v=>v[1]))>F.gu(e[0][0])+.1)for(const s of [1,-1])o.push(Ln(e.map(([y,z])=>[hb+s*hx(y,z),y]),1,1))}// Säulen
 for(const q of spiegel(F)){const s=q[0][0]>0?1:-1,x0=F.hw(q.y),x1=m.BS/2,y=q.y;o.push(Ln([[hb+s*x0,y+.03],[hb+s*lerp(x0,x1,.5),y-.05],[hb+s*(x1-.02),y-.09],[hb+s*x1,y-.05],[hb+s*(x1-.015),y+.03],[hb+s*lerp(x0,x1,.7),y+.1],[hb+s*x0,y+.09]],0,1))}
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
 for(const q of anbau(F))T.push(huelle(q.map(p=>P(...p))));
 const G=T.filter(q=>q.length>2&&Math.abs(C.polyArea(q))>1e-6);if(!PC)return[huelle(G.flat())];
 try{const U=PC.union(...G.map(q=>{const r=q.map(p=>[r4(p[0]),r4(p[1])]);return[r.concat([r[0]])]}));return U.map(pg=>pg[0].slice(0,-1))}catch(e){return[huelle(G.flat())]}}
const spoiler=e=>!e.x[0]&&e.x[1]>.2;
// Prisma: Profil [y,z] zwischen x0 und x1; Aussenspiegel, Spoiler, Dachreling, Antenne
const SPV=[[-.1,.01],[-.1,.14],[.03,.15],[.11,.06],[.07,0]];
function spiegel(F){const m=F.m,y=m.sf[1]-.2,z=F.gu(y)+.03;return[1,-1].map(s=>Object.assign([[F.hx(y,z+.06)-.02,.4],[m.BS/2,1]].flatMap(([x,f])=>SPV.map(([a,b])=>[s*x,y+a*f,z+.02+(b-.02)*f])),{y}))}
function anbau(F){return F.ex.flatMap(e=>spoiler(e)?[Object.assign([-1,1].flatMap(s=>{const b=Math.max(...e.p.map(q=>q[0]));return e.p.map(([y,z])=>[s*Math.max(.3,F.hx(b,Math.min(z,F.top(b)-.03))-.02),y,z])}),{reling:0})]:(e.x[0]?[1,-1]:[0]).map(s=>Object.assign((s?[s*e.x[0],s*e.x[1]]:[-e.x[1],e.x[1]]).flatMap(x=>e.p.map(([y,z])=>[x,y,z])),{reling:s?1:0})))}
const FARBE={G:'#e3eef7',D:'#aeb3b8',K:'#d9dbdd',S:'#fff',R:'#c9cdd1',P:'#c3c7ca',F:'#fff',N:'none',l:'none'};
H.elevData.push(({E,items,U,Dp})=>{if(!/^(ansicht|schnitt)$/.test(C.viewMode))return;
 for(const e of autos()){if(e.ab)continue;const F=form(e.s),X=Z.symXf(e),h=stand(e),P=(x,y,z)=>{return[U(X([F.hb+x,y])),h(y)+z]},ds=[[0,0],[F.B,0],[F.B,F.L],[0,F.L]].map(q=>Dp(X(q))),d0=Math.min(...ds),d1=Math.max(...ds);
  // Autos werden nie geschnitten: läuft der Schnitt durch das Auto, steht es ganz dahinter (ausser es liegt fast ganz vor der Ebene)
  if(E.cut&&(d1<=0||d1/(d1-Math.min(0,d0))<.25))continue;let d=E.cut?Math.max(d0,.02):d0,n=0;const push=o=>items.push(Object.assign({t:'p',fz:e.id,d:d-(n++)*1e-5},o));
  const grob=C.scale>=200,o0=X([0,0]),dir=v=>{const q=X(v);return Dp(q)-Dp(o0)},blick={r:-dir([1,0]),l:dir([1,0]),v:-dir([0,1]),h:dir([0,1])};// > 0 = Seite schaut zum Betrachter
  for(const q of spiegel(F)){const pts=C.hull2(q.map(p=>P(...p)));if(pts.length>2)push({pts,lw:.13})}
  for(const pts of umriss(F,P)){const us=pts.map(q=>q[0]);push({pts,lw:.25,u0:Math.min(...us),u1:Math.max(...us)})}
  for(const q of F.fl){if(!(blick[q.s]>=.2)||q.y!=null&&blick[q.s]<.97)continue;if(grob&&q.t!=='G'&&q.rad!==1)continue;push({pts:q.p.map(p=>P(...p)),offen:q.zu?0:1,fill:FARBE[q.t],lw:q.rad===1?.18:/[GSR]/.test(q.t)?.13:.09})}
  if(!grob)for(const q of anbau(F)){if(blick.v>.2&&!q.reling)continue;const pts=C.hull2(q.map(p=>P(...p)));if(pts.length>2)push({pts,lw:.1})}}});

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
const MAT=new Map(),GLAS=0x3b4650,RAD=0x24272a,F3={G:GLAS,D:0x1b1e21,K:0x3a3e42,S:0xf3f6f9,R:0x8c1c20,F:0xb9bec3,l:0x4b5157,N:0x4b5157};
// Scheiben, Leuchten, Öffnungen und Fugen liegen als dünne Haut auf der Karosserie: Fläche in schmale Streifen geteilt, jede Ecke auf die Form gelegt
function haut(F){if(F.haut)return F.haut;const o=[],{hb,seit,zo,trifft}=F;
 for(const q of F.fl){if(q.t==='P')continue;const sx=q.s==='l'?-1:1,d=.007+.0012*(q.t==='l'||q.t==='N'?4:/[SRG]/.test(q.t)?3:q.t==='D'?2:1);
  const auf=q.oben?([a,b])=>[a,b,zo(a,b)+d]:q.s==='v'||q.s==='h'?([a,b])=>{const [u,y]=trifft(a,b,q.s==='v',q.tief);return[Math.sign(a)*u,y+(q.s==='v'?d:-d)*.75,b]}:([a,b])=>[sx*(q.rad?hb+.012+.003*q.rad:seit(a,b)+d),a,b],c=F3[q.t];
  if(q.rad){const V=q.e.map(p=>new THREE.Vector2(...p));for(const t of THREE.ShapeUtils.triangulateShape(V,[]))o.push([c,...t.map(i=>auf(q.e[i]))]);continue}
  if(q.t==='l'||q.t==='N'){const e=q.zu?q.e.concat([q.e[0]]):q.e,w=.004,f=fein(e,0,.12);for(let i=0;i<f.length-1;i++){const [a,b]=[f[i],f[i+1]];if((q.s==='v'||q.s==='h')&&Math.min(a[1],b[1])<F.bot(q.s==='v'?F.L-.1:.1))continue;const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l*w,(b[0]-a[0])/l*w];o.push([c,auf([a[0]+n[0],a[1]+n[1]]),auf([a[0]-n[0],a[1]-n[1]]),auf([b[0]-n[0],b[1]-n[1]]),auf([b[0]+n[0],b[1]+n[1]])])}continue}
  const xs=q.e.map(p=>p[0]),x0=Math.min(...xs),x1=Math.max(...xs),vh=!q.oben&&(q.s==='v'||q.s==='h'),N=Math.max(2,Math.ceil((x1-x0)/(vh?.045:.07))),S=[...new Set(Array.from({length:N+1},(_,i)=>lerp(x0,x1,i/N)).concat(xs))].sort((a,b)=>a-b);
  const quer=(x,y0)=>{const r=[];q.e.forEach((a,i)=>{const b=q.e[(i+1)%q.e.length];if((a[0]<=y0)!==(b[0]<=y0))r.push([a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]),a[1]+(b[1]-a[1])*(y0-a[0])/(b[0]-a[0])])});return r.sort((a,b)=>a[1]-b[1]).map(v=>v[0])};
  for(let i=0;i<S.length-1;i++){const a=S[i],b=S[i+1];if(b-a<1e-5)continue;const mi=(a+b)/2,A=quer(a,mi),B=quer(b,mi);for(let j=0;j+1<A.length;j+=2){const n=Math.max(1,Math.ceil(Math.max(A[j+1]-A[j],B[j+1]-B[j])/(vh?.045:.1)));
   for(let k=0;k<n;k++)o.push([c,auf([a,lerp(A[j],A[j+1],k/n)]),auf([b,lerp(B[j],B[j+1],k/n)]),auf([b,lerp(B[j],B[j+1],(k+1)/n)]),auf([a,lerp(A[j],A[j+1],(k+1)/n)])])}}}
 return F.haut=o}
H.build3.push((model3,{li,pick})=>{const M=C.M,by=new Map();
 for(const e of autos()){const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const F=form(e.s),m=F.m,X=Z.symXf(e),h=stand(e),mir=e.mir?-1:1;
  const T=p=>{const q=X([F.hb+p[0],p[1]]);return C.T3(q[0],q[1],h(p[1])+p[2])},B=c=>by.get(c)||by.set(c,{a:[],ids:[]}).get(c);
  const tri=(c,a,b,d)=>{const x=B(c),v=mir>0?[a,b,d]:[a,d,b];for(const p of v){const t=T(p);x.a.push(t.x,t.y,t.z)}x.ids.push(e.id)},quad=(c,a,b,d,f)=>{tri(c,a,b,d);tri(c,a,d,f)};
  const R=F.Y.map(y=>F.ring(y).map(([x,z])=>[x,y,z])),n=R[0].length,sp=p=>[-p[0],p[1],p[2]];
  for(let j=0;j<R.length-1;j++){for(let q=0;q<n-1;q++){const a=R[j][q],b=R[j+1][q],d=R[j+1][q+1],f=R[j][q+1];quad(m.f,a,b,d,f);quad(m.f,sp(a),sp(f),sp(d),sp(b))}
   const a=R[j][0],b=R[j+1][0];quad(m.rr&&b[1]-a[1]<.003?m.f:RAD,sp(a),sp(b),b,a)}
  for(const [r,vo] of [[R[0],0],[R[R.length-1],1]])for(let q=0;q<n-1;q++){const a=r[q],b=r[q+1];if(vo)quad(m.f,a,sp(a),sp(b),b);else quad(m.f,a,b,sp(b),sp(a))}
  for(const [c,...p] of haut(F))p.length===3?tri(c,...p):quad(c,...p);
  for(const y of F.rad)for(const s of [1,-1]){const N=28,xa=s*(F.hb+.012),xi=s*(F.hb-.2),K=(x,r,i)=>{const a=i*2*Math.PI/N;return[x,y+r*Math.cos(a),m.r+r*Math.sin(a)]};
   for(let i=0;i<N;i++){const g=(c,...p)=>s>0?quad(c,...p):quad(c,p[0],p[3],p[2],p[1]);g(RAD,K(xi,m.r,i),K(xa,m.r,i),K(xa,m.r,i+1),K(xi,m.r,i+1));const c=[xa,y,m.r],a=K(xa,m.r,i),b=K(xa,m.r,i+1);if(s>0)tri(RAD,c,a,b);else tri(RAD,c,b,a)}}
  for(const [q,c] of spiegel(F).map(q=>[q,m.f]).concat(anbau(F).map(q=>[q,q.reling?0x2b2f33:m.f]))){const h=q.length/2;for(let i=0;i<h;i++){const j=(i+1)%h;quad(c,q[i],q[j],q[h+j],q[h+i]);if(i>1){tri(c,q[0],q[i-1],q[i]);tri(c,q[h],q[h+i],q[h+i-1])}}}}
 for(const [col,b] of by){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();
  const base=MAT.get(col)||MAT.set(col,new THREE.MeshStandardMaterial({color:col,roughness:col===GLAS?.4:col===RAD?.9:.45,metalness:0,side:THREE.DoubleSide})).get(col),o=new THREE.Mesh(g,base);
  o.userData.std=base;o.userData.cap=C.capMat(base,'auto'+col);o.castShadow=true;o.receiveShadow=true;o.userData.ids=b.ids;o.userData.sym2d=1;o.name='auto';model3.add(o);pick.push(o)}});

/* ================= Liste (Symbol › Fahrzeuge) und Angaben ================= */
{const alt=Object.entries(SYM),neu=Object.entries(MOD).map(([k,m])=>[k,{g:'Fahrzeuge',n:`${m.n} ${f2(m.B)}×${f2(m.L)}`,w:m.B,d:m.L,sy:1,kw:'auto pw fahrzeug garage '+(m.art||'')+' '+(m.kw||''),draw:()=>draw(k,C.scale>=200)}]);
 const rest=alt.filter(([k])=>!MOD[k]);let i=rest.findIndex(([k])=>k==='fz_moto');if(i<0)i=rest.length;rest.splice(i,0,...neu);for(const [k] of alt)delete SYM[k];for(const [k,v] of rest)SYM[k]=v}
H.propsAdd.push(el=>{const m=el&&MOD[el.s];if(!m)return'';const z=(a,b)=>`<div><span>${a}</span><b>${b}</b></div>`;
 return`<div class="layers" data-auto="${el.s}">`+(m.art?z('Fahrzeugart',m.art):'')+z('Länge',f2(m.L)+' m')+z('Breite ohne / mit Spiegeln',f2(m.B)+' / '+f2(m.BS)+' m')+z('Höhe',f2(m.H)+' m')+z('Radstand',f2(m.R)+' m')+`</div>`+(m.neutral?'':`<p class="sub">Masse: ${C.esc(m.q)}. Form nachgezeichnet, leicht vereinfacht.</p>`)});
C.autos={MOD,form,draw,stand,ist:s=>!!MOD[s]};
