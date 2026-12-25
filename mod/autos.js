import {pcLaden} from './pcladen.js';
// mod:autos – aktuelle Automodelle als Muster (Christian 22.12.2026: «lieber ein paar aktuelle Modelle … Draufsicht oder auch in der
// Seitenansicht»). Kein neues Werkzeug: Symbol › Fahrzeuge. Ein Modell = Masse + wenige Profilpunkte; daraus entstehen Draufsicht
// (Grundriss, Situation), Ansicht aus jeder Richtung (Fassade, Schnitt) und der Körper im 3D. Alles aus derselben Form, darum passt es zusammen.
// Eigene, vereinfachte Zeichnungen nach den Massen: keine fremden CAD-Blöcke oder Bilder, keine Markenlogos.
//
// Formdaten je Modell samt Quellen: autoformen.js
//
// Lokal wie alle Symbole: x quer (0…B), y längs (0 = Heck, L = Front), z ab Standfläche.
import {MOD} from './autoformen.js';
import {BAU,STOFF,bau,stoff} from './autobau.js';
import {relief} from './autorelief.js';
import {eckig,querschnitt,querkanten,stossfaenger} from './autokaross.js';
const C=window.CAD,H=C.HOOKS,THREE=C.THREE,Z=C.SYMB,SYM=Z&&Z.SYM||{};
const f2=v=>(+v+1e-9).toFixed(2),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

/* ================= Form ================= */
// glatte Kurve durch die Punkte ohne Überschwingen (monotone kubische Interpolation)
function kurve(P){const n=P.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]));
 m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
 return y=>{if(y<=P[0][0])return P[0][1];if(y>=P[n-1][0])return P[n-1][1];let i=0;while(y>P[i+1][0])i++;const h=P[i+1][0]-P[i][0],t=(y-P[i][0])/h,a=t*t,b=a*t;
  return(2*b-3*a+1)*P[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*P[i+1][1]+(b-a)*h*m[i+1]}}
// Haube als eine einzige ruhige Kurve (Polynom 3. Grades, Ausgleichung, Enden fest): aus den Einzelpunkten allein wird das Blech wellig
function ruhig(f,R){const S=R.filter(([a,b])=>b-a>.3).map(([a,b])=>{const n=40,A=f(a),B=f(b);let m=[[0,0],[0,0]],r=[0,0];for(let i=1;i<n;i++){const t=i/n,u=[t*(1-t),t*t*(1-t)],d=f(lerp(a,b,t))-lerp(A,B,t);for(const j of [0,1]){r[j]+=u[j]*d;for(const k of [0,1])m[j][k]+=u[j]*u[k]}}
  const D=m[0][0]*m[1][1]-m[0][1]**2,c=[(r[0]*m[1][1]-r[1]*m[0][1])/D,(r[1]*m[0][0]-r[0]*m[0][1])/D];return[a,b,y=>{const t=(y-a)/(b-a);return lerp(A,B,t)+t*(1-t)*(c[0]+c[1]*t)}]});return y=>{for(const [a,b,g] of S)if(y>a&&y<b)return g(y);return f(y)}}
const pts=t=>t.split(',').map(q=>q.trim().split(' ').map(Number));
const FORM=new Map();
// blech: Form fürs 3D mit den Kanten eines echten Autos (autokaross.js); sonst die einfache Form der Zeichnungen
function form(k,blech){const fk=blech?k+'|3'+blech:k;if(FORM.has(fk))return FORM.get(fk);const m=MOD[k],{L,B,H:Ho}=m,hb=B/2;
 let S0;const [ry,rz,rr]=m.rr||[0],rad=y=>rr&&y<ry,to=m.neutral||rr?kurve(pts(m.top)):ruhig(kurve(pts(m.top)),[[m.ws[0]+.12,L-.34]]),bo=kurve(pts(m.bot)),pv0=kurve(pts(m.pv)),ph0=kurve(pts(m.ph)),pv=blech&&!m.neutral?eckig(k,pv0):pv0,ph=blech&&!m.neutral?eckig(k,ph0):ph0;// rad: Reserverad am Heck
 const to3=blech&&!m.neutral?stossfaenger(S0={m,L,k,top:to}):to,top=y=>rad(y)?rz+rr:to3(y),bot=y=>rad(y)?rz-rr:bo(y),hw=y=>rad(y)?rr:hb*Math.min(pv(L-y),ph(y-ry));// halbe Breite im Grundriss
 const gu=y=>lerp(m.gu[0],m.gu[1],cl((y-m.sf[0])/(m.sf[1]-m.sf[0]),0,1));
 // Querschnitt rechts, von unten nach oben (x ab Mitte): Schweller, Flanke, Schulter, Kabine bzw. Haube, Dach
 let Q=null;const ring=y=>{if(Q)return Q.ring(y);if(rad(y))return Array.from({length:11},(_,i)=>[rr*Math.sin(i*Math.PI/10),rz-rr*Math.cos(i*Math.PI/10)]);const w=hw(y),b=bot(y),t=top(y),h=t-b,z1=b+Math.min(.1,h*.2),s=Math.max(Math.min(gu(y),t-.09),b+h*.5),z2=Math.max(z1+.001,Math.min(s-Math.min(.12,h*.12),s*.5+.2)),zk=Math.max(s+.01,t-Math.min(.065,h*.17)),
   xk=w*m.sh-m.ez*(zk-s)/(Ho-m.gu[1]);return[[w*.9,b],[w,z1],[w,z2],[w*(1-(1-m.sh)*.4),lerp(z2,s,.65)],[w*m.sh,s],[xk,zk],...[1,.8,.55,.28,0].map(u=>[Math.max(0,xk-.06)*u,t-Math.min(.03,h*.09)*u*u])]};
 const hx=(y,z)=>{const r=ring(y);if(z<=r[0][1])return r[0][0];for(let i=1;i<r.length;i++)if(z<=r[i][1])return lerp(r[i-1][0],r[i][0],(z-r[i-1][1])/(r[i][1]-r[i-1][1]||1));return 0};
 const drin=(x,z,y)=>z>=bot(y)-.14&&z<=top(y)&&hx(y,z)>=x;
 // Stelle auf der Karosserie: von vorne/hinten gesehen (x,z) → y, von oben (x,y) → z
 const trifft=(x,z,v,tief)=>{x=Math.abs(x);for(let n=0;n<40;n++,x*=.985)for(let i=0;i<(tief?120:22);i++){const y=v?L-i*.02:i*.02;if(drin(x,z,y)){let a=y,b=v?Math.min(L,y+.02):Math.max(0,y-.02);for(let j=0;j<12;j++){const c=(a+b)/2;if(drin(x,z,c))a=c;else b=c}return[x,a]}}return[x,v?L:0]};
 const seit=(y,z)=>Math.max(hx(y,Math.min(z,top(y)-.08)),hw(y)*.6);// Flanke von der Seite gesehen (y,z) → x
 const zo=(x,y)=>{const r=ring(y);x=Math.abs(x);for(let i=r.length-1;i>0;i--)if(x<=r[i-1][0])return lerp(r[i][1],r[i-1][1],(x-r[i][0])/(r[i-1][0]-r[i][0]||1));return r[3][1]};
 const Y=[];const nY=blech===2?40:64;for(let i=0;i<=nY;i++)Y.push(L*(1-Math.cos(Math.PI*i/nY))/2);if(rr)Y.push(ry-.001,ry+.001,...pts(m.top).map(q=>q[0]).filter(y=>y>ry&&y<L));Y.sort((a,b)=>a-b);// Stationen: an Front und Heck dichter
 const F={kurve,m,k,L,B,hb,H:Ho,top,bot,hw,gu,hx,zo,trifft,seit,Y,ring,rad:[m.uh,m.uh+m.R],ex:m.ex.map(e=>({p:C.hull2(pts(e.p)),x:e.x}))};if(blech){F.K=S0.K;F.stufen=S0.stufen;Q=querschnitt(F);F.ring=Q.ring;F.band=Q.band;F.nf=Q.nf;F.quer=querkanten(F);for(const y of F.quer)Y.push(y);for(const y of F.stufen)Y.push(y-.0015,y+.0015);for(const c of F.rad)for(let i=-7;i<=7;i+=blech===2?2:1)Y.push(c+i*.085);Y.sort((a,b)=>a-b);for(let i=Y.length-2;i>0;i--)if(Y[i]-Y[i-1]<(blech===2?.035:.012)&&!F.quer.includes(Y[i])&&!F.stufen.some(s=>Math.abs(s-Y[i])<.002))Y.splice(i,1)}
 F.fl=flaechen(F);FORM.set(fk,F);return F}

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
 const weg=F.K&&F.K.weg||[];for(const s of ['r','l']){for(const [t,q] of m.s)if(!weg.some(w=>q.startsWith(w)))teil(s,t,pts(q));
  for(const y of F.rad){const bo=(r,a)=>{const w=[];for(let i=0;i<=20;i++){const t=Math.PI*(a?i/20:1-i/20),z=m.r+r*Math.sin(t);w.push([y+r*Math.cos(t),z])}return w};
   const b=.27;if(m.rk)teil(s,'K',[[y-m.ra-m.rk,b]].concat(bo(m.ra+m.rk),[[y+m.ra+m.rk,b]]),{rl:y});teil(s,'D',[[y-m.ra,b]].concat(bo(m.ra),[[y+m.ra,b]]),{rl:y});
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
 for(const q of spiegel(F)){const e=C.hull2(q.alle.map(([x,y])=>[q.s*Math.max(q.s*x,hw(y)),y]));o.push(Ln(e.map(X),1,1))}// Spiegel, soweit sie über die Karosserie vorstehen
 return o}

/* ================= Lage in der Höhe ================= */
// Im Gebäude (Garage, Carport mit Raum) steht das Auto auf dem Boden des Geschosses, draussen auf dem Terrain (beide Achsen, also auch geneigt).
// Ohne Geländedaten gilt die Terrainannahme des Programms (−0.22, wie die Grundlinie in Schnitt und Fassade).
function terr(p){const G=C.GEL;if(!G)return null;const t=G.G().tp||{},k=['neu','gew','urs'].find(k=>(t[k]||[]).length);if(!k)return -.22;const h=G.hAt(k,p);return h==null||!isFinite(h)?null:h-G.G().ref}
function drinnen(e,q){for(const r of C.M.rooms||[])if(r.lv===e.lv&&r.poly&&r.poly.length>2&&C.inPoly(q,r.poly))return true;return false}
function aufGebaeude(q){try{return !!(C.GEL&&C.GEL.imHaus&&C.GEL.imHaus(q))}catch(x){return false}}/* 24.12.2026: Garage ohne Raum ist ein Loch im Umriss, zählt aber zum Haus */
function stand(e){const F=form(e.s),lv=C.M.levels.find(l=>l.id===e.lv),z0=lv?lv.z:0,X=Z.symXf(e),m=X([F.hb,F.L/2]),fest=()=>z0;
 if(!lv||drinnen(e,m)||aufGebaeude(m))return fest;const a=terr(X([F.hb,F.rad[0]])),b=terr(X([F.hb,F.rad[1]]));
 if(a==null||b==null||Math.abs((a+b)/2-z0)>1.5)return fest;return y=>a+(b-a)*(y-F.rad[0])/(F.rad[1]-F.rad[0])}
const autos=()=>(C.M.symb||[]).filter(e=>e&&e.p&&MOD[e.s]&&!e.weg);

/* ================= Ansicht und Schnitt ================= */
let PC=null;const PCU=new URL('./polygon-clipping.min.js',import.meta.url).href;
(async()=>{try{const m={exports:await pcLaden()};PC=m.exports&&m.exports.union?m.exports:null;if(PC&&autos().length&&/^(ansicht|schnitt)$/.test(C.viewMode))C.renderPlan()}catch(e){PC=null}})();
const r4=v=>Math.round(v*1e4)/1e4;
// mod:tempo Umriss je Auto merken: P ist affin (Lage und Blickrichtung), vier Punkte bestimmen ihn. Das Vereinigen brauchte bei jedem Bild rund 0.2 s
const UMR=new Map();
function umriss(F,P){const f=v=>v.toFixed(6),k=(PC?'':'-')+F.m.H+'|'+F.L+'|'+F.B+'|'+[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[0,F.L,0]].map(q=>P(...q).map(f).join()).join('|');let M=UMR.get(F);if(!M)UMR.set(F,M=new Map());let u=M.get(k);if(!u){if(M.size>40)M.clear();M.set(k,u=umriss0(F,P))}return u.map(q=>q.map(p=>p.slice()))}
function umriss0(F,P){const huelle=q=>C.hull2(q),R=F.Y.map(y=>{const r=F.ring(y);return r.map(([x,z])=>P(x,y,z)).concat(r.map(([x,z])=>P(-x,y,z)))}),T=[];
 for(let i=0;i<R.length-1;i++)T.push(huelle(R[i].concat(R[i+1])));
 for(const y of F.rad)for(const s of [1,-1]){const q=[];for(let i=0;i<32;i++){const a=i*Math.PI/16;for(const x of [F.hb,F.hb-.2])q.push(P(s*x,y+F.m.r*Math.cos(a),F.m.r+F.m.r*Math.sin(a)))}T.push(huelle(q))}
 for(const q of anbau(F))T.push(huelle(q.map(p=>P(...p))));
 const G=T.filter(q=>q.length>2&&Math.abs(C.polyArea(q))>1e-6);if(!PC)return[huelle(G.flat())];
 try{const U=PC.union(...G.map(q=>{const r=q.map(p=>[r4(p[0]),r4(p[1])]);return[r.concat([r[0]])]}));return U.map(pg=>pg[0].slice(0,-1))}catch(e){return[huelle(G.flat())]}}
const spoiler=e=>!e.x[0]&&e.x[1]>.2;
// Aussenspiegel: gerundetes Gehäuse auf einem Fuss an der Tür, unten dunkel, hinten das Spiegelglas. Aussenkante = Breite mit Spiegeln.
// [Höhe, Kantigkeit]: gross und kantig beim Geländewagen, klein und rund beim Sportwagen; ohne Angabe nach der Wagenhöhe
const SPF={fz_mb_g:[.215,5],fz_porsche_911:[.13,2.5],fz_kia_ev9:[.175,4.4],fz_kia_ev3:[.16,4.2],fz_bmw_x5:[.18,3.4],fz_tesla_y:[.14,2.8],fz_mb_cla:[.14,2.7],fz_byd_ds:[.15,3]},SPT=[0,.12,.3,.5,.68,.83,.94,1];
function spiegel(F){if(F.sp)return F.sp;const m=F.m,k=Object.keys(MOD).find(k=>MOD[k]===m),[hoch,n]=SPF[k]||[.07+.055*m.H,3.2],y0=m.sf[1]-.3,tief=.17,zu=F.gu(y0+.1)+.045,z=zu+hoch/2,xw=F.hx(y0+.08,zu+.03),x1=m.BS/2,xi=Math.min(Math.max(xw+.035,x1-.27),x1-.15),b=x1-xi,N=32;
 const p2=(c,e)=>Math.sign(c)*Math.abs(c)**(2/e);
 return F.sp=[1,-1].map(s=>{const ring=(t,f=1)=>{const g=(1-t**2.3)**(1/2.3)*f;return Array.from({length:N},(_,i)=>{const a=(i+.5)*2*Math.PI/N,u=p2(Math.cos(a),n),v=p2(Math.sin(a),n),q=(u*g+1)/2;// aussen etwas niedriger und nach hinten gezogen
   return[s*(xi+b*(q-.1*t*(1-g))),y0+tief*t-.035*q,z+v*g*hoch/2*(1-.16*q)+.012*q]})};
  const R=SPT.map(t=>ring(t)),glas=ring(0,.88).map(([x,y,h])=>[x,y+.004,h]),fy=[y0+.015,y0+.115],fuss=[[xw-.05,-.035,.02],[xi+b*.38,-.004,.03]].flatMap(([x,u,o])=>[[fy[0],u],[fy[0],o],[fy[1],o],[fy[1],u]].map(([y,h])=>[s*x,y,zu+h]));
  return{s,y:y0,R,glas,fuss,alle:R.flat()}})}
function anbau(F){return F.ex.flatMap(e=>spoiler(e)?[Object.assign([-1,1].flatMap(s=>{const b=Math.max(...e.p.map(q=>q[0]));const a=Math.min(...e.p.map(q=>q[0])),xb=F.nf?F.ring(b)[F.nf][0]-.012:0;return e.p.map(([y,z])=>[s*(xb?Math.max(.3,xb-.07*((b-y)/(b-a||1))**2):Math.max(.3,F.hx(b,Math.min(z,F.top(b)-.03))-.02)),y,z])}),{reling:0})]:(e.x[0]?[1,-1]:[0]).map(s=>Object.assign((s?[s*e.x[0],s*e.x[1]]:[-e.x[1],e.x[1]]).flatMap(x=>e.p.map(([y,z])=>[x,y,z])),{reling:s?1:0})))}
const FARBE={G:'#e3eef7',D:'#aeb3b8',K:'#d9dbdd',S:'#fff',R:'#c9cdd1',P:'#c3c7ca',F:'#fff',N:'none',l:'none'};
H.elevData.push(({E,items,U,Dp})=>{if(!/^(ansicht|schnitt)$/.test(C.viewMode))return;
 for(const e of autos()){if(e.ab)continue;const F=form(e.s),X=Z.symXf(e),h=stand(e),P=(x,y,z)=>{return[U(X([F.hb+x,y])),h(y)+z]},ds=[[0,0],[F.B,0],[F.B,F.L],[0,F.L]].map(q=>Dp(X(q))),d0=Math.min(...ds),d1=Math.max(...ds);
  // Autos werden nie geschnitten: läuft der Schnitt durch das Auto, steht es ganz dahinter (ausser es liegt fast ganz vor der Ebene)
  if(E.cut&&(d1<=0||d1/(d1-Math.min(0,d0))<.25))continue;let d=E.cut?Math.max(d0,.02):d0,n=0;const push=o=>items.push(Object.assign({t:'p',fz:e.id,d:d-(n++)*1e-5},o));
  const grob=C.scale>=200,o0=X([0,0]),dir=v=>{const q=X(v);return Dp(q)-Dp(o0)},blick={r:-dir([1,0]),l:dir([1,0]),v:-dir([0,1]),h:dir([0,1])};// > 0 = Seite schaut zum Betrachter
  const spZ=vor=>{for(const q of spiegel(F)){const da=blick.v>.2||blick[q.s>0?'r':'l']>.2;if(da!==vor)continue;const fu=C.hull2(q.fuss.map(p=>P(...p))),g=C.hull2(q.alle.map(p=>P(...p)));if(g.length<3)continue;
   if(fu.length>2)push({pts:fu,fill:FARBE.K,lw:.09});push({pts:g,lw:.13});if(blick.h>.2)push({pts:q.glas.map(p=>P(...p)),fill:FARBE.G,lw:.09})}};spZ(false);
  for(const pts of umriss(F,P)){const us=pts.map(q=>q[0]);push({pts,lw:.25,u0:Math.min(...us),u1:Math.max(...us)})}
  for(const q of F.fl){if(!(blick[q.s]>=.2)||q.y!=null&&blick[q.s]<.97)continue;if(grob&&q.t!=='G'&&q.rad!==1)continue;push({pts:q.p.map(p=>P(...p)),offen:q.zu?0:1,fill:FARBE[q.t],lw:q.rad===1?.18:/[GSR]/.test(q.t)?.13:.09})}
  if(!grob)for(const q of anbau(F)){if(blick.v>.2&&!q.reling)continue;const pts=C.hull2(q.map(p=>P(...p)));if(pts.length>2)push({pts,lw:.1})}
  spZ(true)}});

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
const MAT=new Map(),GLAS=0x3b4650,SPGLAS=0xa9b8c2,RAD=0x24272a,F3={G:GLAS,D:0x1b1e21,K:0x3a3e42,S:0xf3f6f9,R:0x8c1c20,F:0xb9bec3,l:0x4b5157,N:0x4b5157},HAUT=new Map([[F3.K,1],[F3.D,2],[F3.G,3],[F3.S,3],[F3.R,3],[F3.F,4],[F3.l,4]]);// Haut liegt im Bild immer vor der Karosserie
// Karosserie als Dreiecke {p, n, d}: n = Normale je Ecke, über stumpfe Kanten (bis 53°) gemittelt, d = Richtung fürs Abheben der Haut
// (je Ecke eindeutig, darum ohne Spalt). art: o Dach, Haube, Scheiben; f Flanke; k Bug- und Heckfläche; b Boden; s Schürze (nur Träger der Haut)
const vek=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],skal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],ein=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function koerper(F){if(F.koerper)return F.koerper;const o=[],m=F.m,ry=m.rr?m.rr[0]:0,R=F.Y.map(y=>F.ring(y).map(([x,z])=>[x,y,z])),n=R[0].length,sp=p=>[-p[0],p[1],p[2]],
  // Schürze unter der Karosserie: an Bug und Heck so tief wie die Zeichnung reicht (sichtbar, dunkel), sonst nur Träger der Radläufe
  zt=['h','v'].map(s=>Math.min(...F.fl.filter(q=>q.s===s&&q.t!=='P'&&q.y==null).flatMap(q=>q.e.map(p=>p[1])))),bug=y=>{const d=Math.min(y-ry,F.L-y),a=cl((.46-d)/.2,0,1),v=y>F.L/2?1:0;return a?Math.max(.002,(F.bot(y)-Math.max(zt[v],F.bot(v?F.L:ry+.002)-.14))*a):0},tief=p=>[p[0],p[1],p[2]-(bug(p[1])||.14)];
 let bd=0,rn=null;const tri=(art,a,b,c)=>{const k=kreuz(vek(a,b),vek(a,c)),fl=Math.hypot(...k);if(fl>1e-8)o.push({art,bd,sb:art==='s'&&[a,b,c].every(p=>bug(p[1]))&&Math.max(a[1],b[1],c[1])>=ry,p:[a,b,c],r3:rn,f:k.map(v=>v/fl),fl,rad:Math.max(a[1],b[1],c[1])<ry})},quad=(art,a,b,c,d)=>{tri(art,a,b,c);tri(art,a,c,d)};
 // Normalen aus dem Netz selbst (Tangenten quer und längs, je Blechstreifen): gemittelte Dreiecke geben entlang der Kanten kleine Wellen im Licht
 const st=(q,j)=>F.band[q]===F.band[j],kn=F.band?R.map(r=>F.quer.some(y=>Math.abs(r[0][1]-y)<1e-6)||(F.stufen||[]).some(y=>Math.abs(r[0][1]-y)<.0016)):[];
 function netzN(j,q){return p=>{const s=p[0]<0?-1:1,ab=(i,h)=>{const P=R[i][h];return Math.abs(P[0]-s*p[0])+Math.abs(P[1]-p[1])+Math.abs(P[2]-p[2])<1e-7};let i=-1,h=-1;for(const a of [j,j+1])for(const b of [q,q+1])if(i<0&&ab(a,b)){i=a;h=b}if(i<0)return null;
  const h0=h>0&&(h===q+1||st(h-1,q))?h-1:h,h1=h<n-1&&(h===q||st(h,q))?h+1:h,i0=i>0&&(i===j+1||!kn[i])?i-1:i,i1=i<R.length-1&&(i===j||!kn[i])?i+1:i;
  const u=vek(R[i][h0],R[i][h1]),v=(a,b)=>{const w=vek(R[a][h],R[b][h]),d=w[1]||1;return w.map(c=>c/d)};let w;if(i0<i&&i1>i){const a=v(i0,i),b=v(i,i1),da=R[i][h][1]-R[i0][h][1],db=R[i1][h][1]-R[i][h][1];w=a.map((c,k)=>(c*db+b[k]*da)/(da+db))}else w=v(i0,i1);
  let N=kreuz(w,u);if(h===n-1)N=kreuz(w,[-1,0,0]);const l=Math.hypot(...N);if(!(l>1e-9))return null;N=N.map(c=>c/l);if(N[0]<-.2&&N[2]<0)N=N.map(c=>-c);return[s*N[0],N[1],N[2]]}}
 const enden=[[R[0],0],[R[R.length-1],1]];// Reserverad und Karosserie sind zwei Körper
 for(let j=0;j<R.length-1;j++){const A=R[j],B=R[j+1];if(ry&&A[0][1]<ry&&B[0][1]>=ry){enden.push([B,0]);continue}for(let q=0;q<n-1;q++){const art=q<(F.nf||5)?'f':'o';bd=F.band?F.band[q]+(art==='o'?'|'+F.quer.filter(y=>A[q][1]>=y-1e-6).length:''):0;rn=F.band?netzN(j,q,bd):null;quad(art,A[q],B[q],B[q+1],A[q+1]);quad(art,sp(A[q]),sp(A[q+1]),sp(B[q+1]),sp(B[q]));rn=null}bd=0;
  quad('b',sp(A[0]),sp(B[0]),B[0],A[0]);quad('s',tief(A[0]),tief(B[0]),B[0],A[0]);quad('s',sp(A[0]),sp(B[0]),tief(sp(B[0])),tief(sp(A[0])))}
 for(const [r,vo] of enden){for(let q=0;q<n-1;q++){const a=r[q],b=r[q+1];if(vo)quad('k',a,b,sp(b),sp(a));else quad('k',a,sp(a),sp(b),b)}
  const a=r[0],b=sp(a);if(vo)quad('s',tief(a),a,b,tief(b));else quad('s',a,tief(a),tief(b),b)}
 // Normale nach aussen (Flanke und Dach sind schon richtig umlaufen)
 for(const t of o){if(t.art==='f'||t.art==='o')continue;const y=t.p[0][1],mi=t.art==='k'?[0,y>F.L/2?1:-1,0]:t.art==='b'?[0,0,-1]:[Math.sign(t.p[0][0]+t.p[1][0]+t.p[2][0]),0,0];if(t.art==='s'&&Math.abs(t.f[0])<1e-6)mi[0]=0,mi[1]=y>F.L/2?1:-1;
  if(skal(t.f,mi)<0){t.f=t.f.map(v=>-v);t.p.reverse()}}
 const E=new Map(),key=p=>p.map(v=>Math.round(v*2e4)).join();for(const t of o)if(t.art!=='s'&&t.art!=='b')for(const p of t.p){const k=key(p);(E.get(k)||E.set(k,[]).get(k)).push(t)}
 const mittel=(L,f)=>ein(L.reduce((s,u)=>s.map((v,i)=>v+u.f[i]*f(u)),[0,0,0]));
 for(const t of o){const g=p=>E.get(key(p))||[t];if(t.art==='s'||t.art==='b'){t.n=[t.f,t.f,t.f];t.d=t.p.map(p=>mittel(E.get(key(p))||E.get(key([p[0],p[1],F.bot(p[1])]))||[t],()=>1));continue}
  t.n=t.p.map(p=>{const N=t.r3&&t.r3(p);if(N){const c=skal(N,t.f);if(Math.abs(c)>.55)return c<0?N.map(v=>-v):N}return mittel(g(p).filter(u=>u.bd===t.bd&&skal(u.f,t.f)>.6),u=>u.fl)});t.d=t.p.map(p=>mittel(g(p),()=>1))}
 return F.koerper=o}
// Scheiben, Leuchten, Öffnungen und Fugen: jede Fläche wird in ihrer Blickrichtung auf die Dreiecke der Karosserie zugeschnitten und liegt genau
// darauf (wenige mm abgehoben). So bleibt jeder Rand so gerade oder rund wie gezeichnet und nichts verschwindet in der Karosserie.
const schnitt=(P,D)=>{for(let i=0;i<3&&P.length;i++){const a=D[i],b=D[(i+1)%3],s=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]),o=[];for(let j=0;j<P.length;j++){const p=P[j],q=P[(j+1)%P.length],u=s(p),v=s(q);if(u>=0)o.push(p);if(u>=0!==v>=0){const w=u/(u-v);o.push([lerp(p[0],q[0],w),lerp(p[1],q[1],w)])}}P=o}return P};
// Was vorne bzw. hinten und an der Seite gezeichnet ist (Leuchte, Stossfänger), stösst an der Fahrzeugecke an einer Station zusammen: dort,
// wo beide Höhen am besten passen; der Seitenteil wird auf die Höhe des vorderen gezogen. Gibt je Fläche {e, von, bis} (y-Bereich je Seite).
const hoehe=(e,x)=>{let a=1e9,b=-1e9;e.forEach((p,i)=>{const q=e[(i+1)%e.length];if((p[0]<=x)!==(q[0]<=x)){const z=lerp(p[1],q[1],(x-p[0])/(q[0]-p[0]));a=Math.min(a,z);b=Math.max(b,z)}});return b-a>.004?[a,b]:null};
function ecken(F){const {L,Y,hw,hx}=F,ry=F.m.rr?F.m.rr[0]:0,steil=y=>Math.abs(hw(Math.min(L,y+.004))-hw(Math.max(ry,y-.004)))/(Math.min(L,y+.004)-Math.max(ry,y-.004)),O=new Map(),mi=(ry+L)/2,St=Y.filter(y=>y>=ry+.003||!ry&&y>=0);
 const ende=(s,k)=>{const V=St.filter(y=>s==='v'?y>mi:y<mi);if(s==='h')V.reverse();return V.find(y=>steil(y)>k)??(s==='v'?L:ry)};// Station, ab der die Ecke steiler als k einzieht
 const lim={v:ende('v',.25),h:ende('h',.25),vL:ende('v',.25),hL:ende('h',F.m.eck||.25),V:ende('v',4),H:ende('h',4)};
 for(const q of F.fl)O.set(q,q.s==='v'||q.s==='h'?{e:q.e,ab:q.tief||q.y!=null?null:{1:lim[q.s+(/[SR]/.test(q.t)?'L':'')],[-1]:lim[q.s+(/[SR]/.test(q.t)?'L':'')]}}:{e:q.e,von:lim.H,bis:lim.V});
 const VH=F.fl.filter(q=>(q.s==='v'||q.s==='h')&&/[KDSRF]/.test(q.t)&&q.y==null),SE=F.fl.filter(q=>(q.s==='r'||q.s==='l')&&!q.rad&&/[KDSRF]/.test(q.t)),P=[];
 const zz=e=>[Math.min(...e.map(p=>p[1])),Math.max(...e.map(p=>p[1]))];
 const kosten=(a,b,y,sx)=>{const g=hoehe(b.e,y);if(!g)return null;const f=hoehe(a.e,sx*hx(y,(g[0]+g[1])/2));if(!f)return null;const u=Math.min(f[1],g[1])-Math.max(f[0],g[0]),ys=b.e.map(p=>p[0]),ex=Math.max(0,a.s==='v'?Math.max(...ys)-y:y-Math.max(ry,Math.min(...ys)))+Math.max(0,Math.min(F.hb,Math.max(...a.e.map(p=>sx*p[0])))-hx(y,(g[0]+g[1])/2));// ex: was an der Ecke wegfiele
  if(u<.3*Math.min(f[1]-f[0],g[1]-g[0]))return null;return{y,f,g,k:(Math.abs(f[0]-g[0])+Math.abs(f[1]-g[1])+.01)/Math.max(f[1]-f[0],g[1]-g[0])+.06*Math.abs(Math.log(steil(y)||1e-3))+4*ex}};
 for(const b of SE)for(const a of VH){if(a.t!==b.t)continue;const sx=b.s==='l'?-1:1;
  if(a.tief){const u=zz(a.e),v=zz(b.e),ys=b.e.map(p=>p[0]);if(Math.min(u[1],v[1])>Math.max(u[0],v[0])&&(a.s==='v'?Math.max(...ys)>L-.7:Math.min(...ys)<ry+.7))O.get(b).weg=1;continue}
  let best=null;for(const y of St){if(a.s==='v'?y<mi:y>mi)continue;const s=steil(y);if(s<.1||s>6)continue;const c=kosten(a,b,y,sx);if(c&&(!best||c.k<best.k))best=c}// kleine Öffnungen und Reflektoren, die vorne und seitlich schlecht passen: nur die Front bzw. das Heck zeichnen
  if(best&&best.k>1.3&&(b.t==='D'||b.t==='R'&&b.e.length<5)&&b.e.length<13){O.get(b).weg=1;continue}
  if(best&&!(F.m.eck&&a.s==='h'&&/[SR]/.test(a.t)))P.push({a,b,sx,c:best})}
 const vorn=new Set();P.sort((p,q)=>p.c.k-q.c.k);
 for(const {a,b,sx,c:c0} of P){const A=O.get(a),B=O.get(b),id=a.s;if((B.da=B.da||{})[id])continue;let c=c0;if(vorn.has(a.s+sx+F.fl.indexOf(a))){c=kosten(a,b,A.ab[sx],sx);if(!c)continue}else{vorn.add(a.s+sx+F.fl.indexOf(a));A.ab={...A.ab,[sx]:c.y}}
  B.da[id]=1;if(a.s==='v')B.bis=c.y;else B.von=c.y;const {g,y}=c,f=c.f.map((z,j)=>{for(let i=0;i<4;i++){const h=hoehe(a.e,sx*hx(y,z));if(!h)break;z=h[j]}return z}),w=v=>cl(1-(a.s==='v'?y-v:v-y)/.35,0,1);
  B.e=fein(B.e,1,.05).map(([v,z])=>[v,lerp(z,f[0]+(z-g[0])*(f[1]-f[0])/(g[1]-g[0]),w(v)**2*(3-2*w(v)))])}
 return O}
const EBENE={r:[1,2],l:[1,2],v:[0,2],h:[0,2],t:[0,1]},dreh=D=>(D[1][0]-D[0][0])*(D[2][1]-D[0][1])-(D[1][1]-D[0][1])*(D[2][0]-D[0][0])<0?[D[0],D[2],D[1]]:D;
// Träger einer Fläche: die Dreiecke der Karosserie, die in ihre Blickrichtung schauen (T merkt sich die Auswahl je Seite)
function traeger(F,T,q,ec){const K=koerper(F),{L}=F,ry=F.m.rr?F.m.rr[0]:0;
  const s=q.oben?'t':q.s,[i0,i1]=EBENE[s],ri=s==='r'?[0,1]:s==='l'?[0,-1]:s==='v'?[1,1]:s==='h'?[1,-1]:[2,1],vh=s==='v'||s==='h',weit=q.tief?2.4:.46,linie=q.t==='l'||q.t==='N',id=s+(q.t==='D'?'D':'')+(q.y!=null?'r':q.tief?'t':'')+(linie?'l':'');
  const G0=T[id]=T[id]||K.filter(t=>{if(t.art==='b'||t.art==='s'&&(linie||s==='t')||(s==='t'?t.art!=='o':s==='r'||s==='l'?t.art!=='f'&&!(t.art==='s'&&(q.t==='D'||t.sb)):0))return false;if(t.rad!==(q.y!=null))return false;if(t.f[ri[0]]*ri[1]<(s==='t'?.004:.015))return false;
   if(vh){const y=(t.p[0][1]+t.p[1][1]+t.p[2][1])/3;if(s==='v'?y<L-weit:y>ry+weit)return false}return true}).map(t=>{const D=t.p.map(p=>[p[i0],p[i1]]),xs=D.map(p=>p[0]),zs=D.map(p=>p[1]);return{t,D,b:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]}});
  return G0.filter(({t})=>{if(s==='t'||t.art==='k'||vh&&t.art==='o')return true;const y=(Math.min(t.p[0][1],t.p[1][1],t.p[2][1])+Math.max(t.p[0][1],t.p[1][1],t.p[2][1]))/2;if(!vh)return y>=ec.von&&y<=ec.bis;if(!ec.ab)return true;const g=ec.ab[t.p[0][0]+t.p[1][0]+t.p[2][0]<0?-1:1];return s==='v'?y>=g:y<=g});}
function haut(F){if(F.haut)return F.haut;const o=[],{hb,L}=F,K=koerper(F),EC=ecken(F),ry=F.m.rr?F.m.rr[0]:0,T={};
 F.fl.forEach((q,nr)=>{if(q.t==='P'||EC.get(q).weg)return;const ec=EC.get(q),qe=ec.e,c=F3[q.t],st=q.t==='l'||q.t==='N'?4:/[SRGF]/.test(q.t)?3:q.t==='D'?2:1,d=.002+.0012*st+nr*4e-6,S=[];
  const dreiecke=P=>{const V=P.map(p=>new THREE.Vector2(...p));for(const t of THREE.ShapeUtils.triangulateShape(V,[]))S.push(dreh(t.map(i=>P[i])))};
  if(q.t==='l'||q.t==='N'){const e=q.zu?qe.concat([qe[0]]):qe,w=.004;for(let i=0;i<e.length-1;i++){const [a,b]=[e[i],e[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6)continue;const u=[(b[0]-a[0])/l*w,(b[1]-a[1])/l*w],v=[-u[1],u[0]],A=[a[0]-u[0]*.4,a[1]-u[1]*.4],B=[b[0]+u[0]*.4,b[1]+u[1]*.4];
   const P=[[A[0]-v[0],A[1]-v[1]],[B[0]-v[0],B[1]-v[1]],[B[0]+v[0],B[1]+v[1]],[A[0]+v[0],A[1]+v[1]]];S.push([P[0],P[1],P[2]],[P[0],P[2],P[3]])}}else dreiecke(qe);
  if(q.rad){const sx=q.s==='l'?-1:1,x=sx*(hb+.012+.003*q.rad);for(const t of S)o.push({c,p:t.map(([a,b])=>[x,a,b]),n:t.map(()=>[sx,0,0])});return}
  const linie=q.t==='l'||q.t==='N',G=traeger(F,T,q,ec);
  const legen=(g,P)=>{const [A,B,C3]=g.D,det=(B[0]-A[0])*(C3[1]-A[1])-(B[1]-A[1])*(C3[0]-A[0]);if(P.length<3||Math.abs(det)<1e-9)return;
   const E=P.map(([x,z])=>{const v=((x-A[0])*(C3[1]-A[1])-(z-A[1])*(C3[0]-A[0]))/det,w=((B[0]-A[0])*(z-A[1])-(B[1]-A[1])*(x-A[0]))/det,u=1-v-w,m3=H3=>[0,1,2].map(i=>u*H3[0][i]+v*H3[1][i]+w*H3[2][i]),p=m3(g.t.p),h=m3(g.t.d);return[p.map((c,i)=>c+h[i]*d),ein(m3(g.t.n))]});
   for(let i=1;i<E.length-1;i++)o.push({c,p:[E[0][0],E[i][0],E[i+1][0]],n:[E[0][1],E[i][1],E[i+1][1]]})};
  // Dreiecke ganz innerhalb der Fläche bleiben ganz, nur am Rand wird geschnitten
  const ganz=new Set();if(!linie)for(const g of G){if(!g.D.every(v=>C.inPoly(v,qe)))continue;if(!qe.some((a,i)=>{const b=qe[(i+1)%qe.length];return schnitt([a,b],dreh(g.D)).length>0}))ganz.add(g)}
  for(const g of ganz)legen(g,g.D);
  for(const Q of S){const xs=Q.map(p=>p[0]),zs=Q.map(p=>p[1]),b=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
   for(const g of G){if(ganz.has(g)||g.b[0]>=b[1]||g.b[1]<=b[0]||g.b[2]>=b[3]||g.b[3]<=b[2])continue;legen(g,schnitt(schnitt(g.D,Q),dreh(g.D)))}}});
 return F.haut=o}
// Dreiecke je Farbe, Umlaufsinn passend zur Normale (Haut und Karosserie ohne Spiegel, Räder, Anbauteile)
// Modelle aus einzelnen Teilen (autobau.js) kommen je Fassung: leicht zum Zeichnen, fein für Bilder (C.viz oder C.autos.stufe('fein'))
let STUFE='leicht';const istFein=()=>STUFE==='fein'||!!C.viz;
function netz(F,fein){if(!BAU[F.k]&&!F.m.neutral)F=form(F.k,fein?1:2);const teile=BAU[F.k],nb=teile||!F.m.neutral,nk=nb&&fein?'netzF':'netz';if(F[nk])return F[nk];const by=new Map(),dazu=(c,P,n)=>{const [a,b,d]=P,u=b.map((v,i)=>v-a[i]),v=d.map((w,i)=>w-a[i]),k=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],um=n.reduce((s,q)=>s+k[0]*q[0]+k[1]*q[1]+k[2]*q[2],0)<0,x=by.get(c)||by.set(c,{p:[],n:[]}).get(c);for(const i of um?[0,2,1]:[0,1,2]){x.p.push(...P[i]);x.n.push(...n[i])}};
 if(nb){const B=bau(fein);const fg=(FELGEN[F.m.rad]||FELGEN.neutral)();if(teile)teile(B,F,fg);else relief(B,F,fg,{koerper,ecken,traeger,anbau,EBENE});for(const t of B.T)dazu(t.rolle,t.p,t.n)}else{
 for(const t of koerper(F))if(t.art!=='s'||t.sb)dazu(t.sb||t.art==='b'||t.rad?RAD:F.m.f,t.p,t.n);for(const t of haut(F))dazu(t.c,t.p,t.n)}
 const SPL=nb?'lack':F.m.f,SPK=nb?'kunststoff':F3.K;
 if(!teile)for(const q of spiegel(F)){const {R,glas,fuss}=q,N=R[0].length,M=[0,1,2].map(i=>q.alle.reduce((s,p)=>s+p[i],0)/q.alle.length),nn=R.map(r=>r.map(()=>[0,0,0])),T=[];
  for(let i=0;i<R.length-1;i++)for(let j=0;j<N;j++){const k=(j+1)%N,V=[[i,j],[i,k],[i+1,k],[i+1,j]],unten=(j+1)/N>.55&&(j+1)/N<.95;for(const D of [[0,1,2],[0,2,3]]){const I=D.map(d=>V[d]),P=I.map(([a,b])=>R[a][b]);let n=kreuz(vek(P[0],P[1]),vek(P[0],P[2]));if(Math.hypot(...n)<1e-9)continue;if(skal(n,vek(M,P[0]))<0)n=n.map(v=>-v);I.forEach(([a,b])=>n.forEach((v,h)=>nn[a][b][h]+=v));T.push([unten?SPK:SPL,I,P])}}
  const sp=ein(nn[R.length-1].reduce((s,n)=>s.map((v,i)=>v+n[i]),[0,0,0]));nn[R.length-1]=nn[R.length-1].map(()=>sp);// vorderster Punkt
  for(const [c,I,P] of T)dazu(c,P,I.map(([a,b])=>ein(nn[a][b])));
  const h=[0,-1,0],mi=[0,1,2].map(i=>glas.reduce((s,p)=>s+p[i],0)/N);for(let j=0;j<N;j++){const k=(j+1)%N,g=[h,h,h];dazu(SPK,[R[0][j],R[0][k],glas[k]],g);dazu(SPK,[R[0][j],glas[k],glas[j]],g);dazu(nb?'klar':SPGLAS,[mi,glas[j],glas[k]],g)}
  const fm=[0,1,2].map(i=>fuss.reduce((s,p)=>s+p[i],0)/8);for(const Q of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]]){const P=Q.map(i=>fuss[i]);let n=ein(kreuz(vek(P[0],P[1]),vek(P[0],P[2])));if(skal(n,vek(fm,P[0]))<0)n=n.map(v=>-v);dazu(SPK,[P[0],P[1],P[2]],[n,n,n]);dazu(SPK,[P[0],P[2],P[3]],[n,n,n])}}
 for(const x of by.values()){x.p=new Float32Array(x.p);x.n=new Float32Array(x.n)}return F[nk]=by}
H.build3.push((model3,{li,pick})=>{const M=C.M,by=new Map();
 for(const e of autos()){const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const F=form(e.s),m=F.m,X=Z.symXf(e),h=stand(e),mir=e.mir?-1:1;
  const T=p=>{const q=X([F.hb+p[0],p[1]]);return C.T3(q[0],q[1],h(p[1])+p[2])},B=c=>by.get(c)||by.set(c,{a:[],n:[],ids:[],J:[],m:0}).get(c),va=new THREE.Vector3(),vb=new THREE.Vector3(),vn=new THREE.Vector3();
  // n: Normalen je Ecke (weiche Karosserie), ohne: ebene Fläche
  const tri=(c,a,b,d,n)=>{const x=B(c);let P=[a,b,d].map(T),N;if(mir<0&&!n)P=[P[0],P[2],P[1]];vn.crossVectors(va.subVectors(P[1],P[0]),vb.subVectors(P[2],P[0])).normalize();
   if(n){N=n.map((v,i)=>{const p=[a,b,d][i],s=T([p[0]+v[0],p[1]+v[1],p[2]+v[2]]);return new THREE.Vector3(s.x-P[i].x,s.y-P[i].y,s.z-P[i].z).normalize()});if(vn.dot(N[0])+vn.dot(N[1])+vn.dot(N[2])<0){P=[P[0],P[2],P[1]];N=[N[0],N[2],N[1]]}}else N=[vn,vn,vn];
   P.forEach((t,i)=>{x.a.push(t.x,t.y,t.z);x.n.push(N[i].x,N[i].y,N[i].z)});x.ids.push(e.id)},quad=(c,a,b,d,f)=>{tri(c,a,b,d);tri(c,a,d,f)};
  // Karosserie und Häute liegen je Modell als fertige Zahlenreihen bereit und werden je Auto nur noch gestellt und gedreht
  const N0=X([F.hb,0]),NX=X([F.hb+1,0]),NY=X([F.hb,1]),ax=[NX[0]-N0[0],NX[1]-N0[1]],ay=[NY[0]-N0[0],NY[1]-N0[1]],r3=C.T3(0,0,0),ex=C.T3(1,0,0).sub(r3),ey=C.T3(0,1,0).sub(r3),ez=C.T3(0,0,1).sub(r3),h0=h(0),hy=h(1)-h0;
  const vx=ex.clone().multiplyScalar(ax[0]).addScaledVector(ey,ax[1]),vy=ex.clone().multiplyScalar(ay[0]).addScaledVector(ey,ay[1]).addScaledVector(ez,hy),o0=C.T3(N0[0],N0[1],h0),qy=vy.clone().addScaledVector(ez,-hy),um=vx.clone().cross(qy).dot(ez)<0;
  for(const [c0,{p,n}] of netz(F,istFein())){const c=typeof c0==='string'?c0+'|'+(c0==='lack'?m.f:STOFF[c0].color):c0,x=B(c);x.J.push({p,n,um,id:e.id,o:[o0.x,o0.y,o0.z],x:[vx.x,vx.y,vx.z],y:[vy.x,vy.y,vy.z],q:[qy.x,qy.y,qy.z],z:[ez.x,ez.y,ez.z]});x.m+=p.length}
  if(!m.neutral)continue;// Räder und Anbauteile kommen dort schon aus autobau.js
  for(const y of F.rad)for(const s of [1,-1]){const N=28,xa=s*(F.hb+.012),xi=s*(F.hb-.2),K=(x,r,i)=>{const a=i*2*Math.PI/N;return[x,y+r*Math.cos(a),m.r+r*Math.sin(a)]};
   for(let i=0;i<N;i++){const g=(c,...p)=>s>0?quad(c,...p):quad(c,p[0],p[3],p[2],p[1]);g(RAD,K(xi,m.r,i),K(xa,m.r,i),K(xa,m.r,i+1),K(xi,m.r,i+1));const c=[xa,y,m.r],a=K(xa,m.r,i),b=K(xa,m.r,i+1);if(s>0)tri(RAD,c,a,b);else tri(RAD,c,b,a)}}
  for(const [q,c] of anbau(F).map(q=>[q,q.reling?0x2b2f33:m.f])){const h=q.length/2;for(let i=0;i<h;i++){const j=(i+1)%h;quad(c,q[i],q[j],q[h+j],q[h+i]);if(i>1){tri(c,q[0],q[i-1],q[i]);tri(c,q[h],q[h+i],q[h+i-1])}}}}
 for(const [col,b] of by){const g=new THREE.BufferGeometry(),A=new Float32Array(b.m+b.a.length),N=new Float32Array(b.m+b.a.length);let h=0;
  // fertige Zahlenreihen je Auto in einem Zug stellen und drehen, danach die einzeln gezeichneten Dreiecke
  const ids=[];for(const {p,n,um,id,o,x,y,q,z} of b.J){for(let i=0;i<p.length;i+=9)for(let s=0;s<3;s++,h+=3){const k=i+(um&&s?9-3*s:3*s),u=p[k],v=p[k+1],w=p[k+2],nu=n[k],nv=n[k+1],nw=n[k+2];for(let d=0;d<3;d++){A[h+d]=o[d]+u*x[d]+v*y[d]+w*z[d];N[h+d]=nu*x[d]+nv*q[d]+nw*z[d]}}for(let i=0;i<p.length;i+=9)ids.push(id)}
  A.set(b.a,h);N.set(b.n,h);for(const i of b.ids)ids.push(i);b.ids=ids;g.setAttribute('position',new THREE.BufferAttribute(A,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));
  const [ro,fa]=typeof col==='string'?col.split('|'):[],base=ro?stoff(ro,+fa,istFein()):MAT.get(col)||MAT.set(col,new THREE.MeshStandardMaterial(Object.assign({color:col,roughness:col===GLAS?.4:col===RAD?.9:.45,metalness:0,side:THREE.DoubleSide},HAUT.has(col)&&{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-HAUT.get(col)*2}))).get(col),o=new THREE.Mesh(g,base);
  o.userData.std=base;o.userData.cap=C.capMat(base,'auto'+col);o.castShadow=true;o.receiveShadow=true;o.userData.ids=b.ids;o.userData.sym2d=1;o.name='auto';model3.add(o);pick.push(o)}});

/* ================= Liste (Symbol › Fahrzeuge) und Angaben ================= */
{const alt=Object.entries(SYM),neu=Object.entries(MOD).map(([k,m])=>[k,{g:'Fahrzeuge',n:`${m.n} ${f2(m.B)}×${f2(m.L)}`,w:m.B,d:m.L,sy:1,kw:'auto pw fahrzeug garage '+(m.art||'')+' '+(m.kw||''),draw:()=>draw(k,C.scale>=200)}]);
 const rest=alt.filter(([k])=>!MOD[k]);let i=rest.findIndex(([k])=>k==='fz_moto');if(i<0)i=rest.length;rest.splice(i,0,...neu);for(const [k] of alt)delete SYM[k];for(const [k,v] of rest)SYM[k]=v}
H.propsAdd.push(el=>{const m=el&&MOD[el.s];if(!m)return'';const z=(a,b)=>`<div><span>${a}</span><b>${b}</b></div>`;
 return`<div class="layers" data-auto="${el.s}">`+(m.art?z('Fahrzeugart',m.art):'')+z('Länge',f2(m.L)+' m')+z('Breite ohne / mit Spiegeln',f2(m.B)+' / '+f2(m.BS)+' m')+z('Höhe',f2(m.H)+' m')+z('Radstand',f2(m.R)+' m')+`</div>`+(m.neutral?'':`<p class="sub">Masse: ${C.esc(m.q)}. Form nachgezeichnet, leicht vereinfacht.</p>`)});
// stufe('fein'|'leicht'): feine Fassung auch ausserhalb der Bilder (Export); ohne Angabe die geltende
C.autos={BAU,relief,stufe:s=>{if(s)STUFE=s;return istFein()?'fein':'leicht'},MOD,haut,koerper,spiegel,form,draw,stand,ist:s=>!!MOD[s]};
