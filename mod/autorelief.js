// mod:autorelief – Autos mit gerundeter Karosserie im 3D (Christian 25.12.2026: «nicht so wie Spielzeugautos … realistischer»).
// Die gezeichneten Flächen (Scheiben, Leuchten, Öffnungen, Fugen) werden nicht aufgeklebt, sondern in die Karosserie eingelassen: jedes Dreieck
// der Karosserie wird in Stücke geteilt, jedes Stück hat Werkstoff und Tiefe, dazwischen stehen Wände. Radkästen sind offen, die Räder stehen darin.
const THREE=window.CAD.THREE,lerp=(a,b,t)=>a+(b-a)*t;
const vek=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const flae=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
// konvexes Vieleck an der Geraden a→b teilen: [links, rechts]
const teil=(P,a,b)=>{const L=[],R=[],s=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],u=s(p),v=s(q);if(u>=0)L.push(p);if(u<=0)R.push(p);if(u*v<0){const w=u/(u-v),m=[lerp(p[0],q[0],w),lerp(p[1],q[1],w)];L.push(m);R.push(m)}}return[L,R]};
// Strecke im konvexen Vieleck (gegen den Uhrzeiger): [t0,t1] oder null
const strecke=(a,b,P)=>{let t0=0,t1=1;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],s=v=>(q[0]-p[0])*(v[1]-p[1])-(q[1]-p[1])*(v[0]-p[0]),u=s(a),v=s(b);if(u<0&&v<0)return null;if(u<0)t0=Math.max(t0,u/(u-v));else if(v<0)t1=Math.min(t1,u/(u-v))}return t1-t0>1e-6?[t0,t1]:null};
// Umriss nach innen versetzen (Rahmen); spitze Ecken begrenzt
const innen=(P,d)=>{if(flae(P)<0)P=P.slice().reverse();const n=P.length;return P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1,m=[-u[1]/lu-v[1]/lv,u[0]/lu+v[0]/lv],l=Math.hypot(...m)||1,f=Math.min(2.2,2/l);return[p[0]+m[0]/l*d*f,p[1]+m[1]/l*d*f]})};
const ohneDoppel=P=>P.filter((p,i)=>{const q=P[(i+P.length-1)%P.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-4});
const kreis=(x,z,r,n=18)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);
const spanne=(e,x)=>{let a=1e9,b=-1e9;e.forEach((p,i)=>{const q=e[(i+1)%e.length];if((p[0]<=x)!==(q[0]<=x)){const z=lerp(p[1],q[1],(x-p[0])/(q[0]-p[0]));a=Math.min(a,z);b=Math.max(b,z)}});return b>a?[a,b]:null};
const eckig=(a,b,c,d,r=.35)=>{const k=(d-c)*r;return[[a+k,c],[b-k,c],[b,c+k],[b,d-k],[b-k,d],[a+k,d],[a,d-k],[a,c+k]]};
export function relief(B,F,felge,{koerper,ecken,traeger,anbau,EBENE}){const {m,L,hb}=F,K=koerper(F),EC=ecken(F),T={},fein=B.fein,r=m.r,NR=new Map(K.map((t,i)=>[t,i]));
 // Stücke je Dreieck in den Koordinaten [Anteil Ecke 2, Anteil Ecke 3]
 const ST=K.map(t=>[{P:[[0,0],[1,0],[0,1]],rolle:t.art==='b'||t.art==='s'?'kunststoff':'lack',tief:0,id:0}]);
 const ort=(t,[v,w],tief)=>{const u=1-v-w;return[0,1,2].map(i=>u*(t.p[0][i]+t.d[0][i]*tief)+v*(t.p[1][i]+t.d[1][i]*tief)+w*(t.p[2][i]+t.d[2][i]*tief))},norm=(t,[v,w])=>{const u=1-v-w,n=[0,1,2].map(i=>u*t.n[0][i]+v*t.n[1][i]+w*t.n[2][i]),l=Math.hypot(...n)||1;return n.map(q=>q/l)};
 let ID=0;
 // Fläche malen: e Umriss in ihrer Ebene, rolle (null = offen), tief (+ aussen), nur = nur auf Stücke dieser Fläche; gibt ihre Nummer
 const malen=(G,e,rolle,tief,{nur,ohne,wand='gummi',linie,wx}={})=>{const id=++ID,S=[],R=[];e=ohneDoppel(e);// S konvexe Teile, R Randstrecken
  if(linie){for(let i=0;i<e.length-1;i++){const [a,b]=[e[i],e[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l*linie/2,(b[1]-a[1])/l*linie/2],v=[-u[1],u[0]],A=[a[0]-u[0]*.5,a[1]-u[1]*.5],Z=[b[0]+u[0]*.5,b[1]+u[1]*.5];S.push([[A[0]-v[0],A[1]-v[1]],[Z[0]-v[0],Z[1]-v[1]],[Z[0]+v[0],Z[1]+v[1]],[A[0]+v[0],A[1]+v[1]]]);R.push([S[S.length-1][0],S[S.length-1][1]],[S[S.length-1][2],S[S.length-1][3]])}}
  else{if(e.length<3)return id;for(const t of THREE.ShapeUtils.triangulateShape(e.map(p=>new THREE.Vector2(...p)),[]))S.push(t.map(i=>e[i]));e.forEach((p,i)=>R.push([p,e[(i+1)%e.length]]))}
  const BB=S.map(Q=>[Math.min(...Q.map(p=>p[0])),Math.max(...Q.map(p=>p[0])),Math.min(...Q.map(p=>p[1])),Math.max(...Q.map(p=>p[1]))]);
  for(const g of G){if(g.t.art==='s'&&!g.t.sb)continue;const [a,b,c]=g.D,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(det)<1e-9)continue;const i=NR.get(g.t),um=([x,z])=>[((x-a[0])*(c[1]-a[1])-(z-a[1])*(c[0]-a[0]))/det,((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/det];
   if(!BB.some(q=>!(g.b[0]>=q[1]||g.b[1]<=q[0]||g.b[2]>=q[3]||g.b[3]<=q[2])))continue;
   // Wände entlang dem Umriss, von der Tiefe des bisherigen Stücks auf die neue
   for(const w of R){const p=um(w[0]),q=um(w[1]);for(const s of ST[i]){if(nur&&s.id!==nur||ohne&&ohne.has(s.rolle)||!s.rolle&&!rolle||Math.abs(s.tief-tief)<1e-5&&rolle)continue;const t=strecke(p,q,s.P);if(!t)continue;const [A,Z]=t.map(w=>[lerp(p[0],q[0],w),lerp(p[1],q[1],w)]),P=[ort(g.t,A,s.tief),ort(g.t,Z,s.tief),ort(g.t,Z,tief),ort(g.t,A,tief)];if(rolle&&Math.abs(P[0][0])>hb*.6&&[P[0],P[1]].every(o=>F.rad.some(c=>Math.hypot(o[1]-c,o[2]-r)<ra+.003)))continue;/* im offenen Radkasten gibt es kein Blech */if(wx)for(const h of [2,3]){const o=P[3-h];P[h]=[o[0]-Math.sign(o[0])*wx,o[1],o[2]]}
     const N=[0,1,2].map(h=>{const u=[P[1][h]-P[0][h]];return u[0]}),V=[0,1,2].map(h=>P[3][h]-P[0][h]),n=[N[1]*V[2]-N[2]*V[1],N[2]*V[0]-N[0]*V[2],N[0]*V[1]-N[1]*V[0]],l=Math.hypot(...n);if(l<1e-12)continue;const w=n.map(x=>x/l),ro=rolle&&tief>s.tief?rolle:wand;B.roh(ro,[P[0],P[1],P[2]],[w,w,w]);B.roh(ro,[P[0],P[2],P[3]],[w,w,w])}}
   S.forEach((Q,k)=>{const q=BB[k];if(g.b[0]>=q[1]||g.b[1]<=q[0]||g.b[2]>=q[3]||g.b[3]<=q[2])return;let U=Q.map(um);if(flae(U)<0)U.reverse();const neu=[];
    for(const s of ST[i]){if(nur&&s.id!==nur||ohne&&ohne.has(s.rolle)){neu.push(s);continue}let P=s.P;const weg=[];for(let h=0;h<U.length&&P.length>2;h++){const [l,z]=teil(P,U[h],U[(h+1)%U.length]);if(z.length>2&&flae(z)>1e-9)weg.push(z);P=l}
     if(P.length<3||flae(P)<1e-8){neu.push(s);continue}for(const z of weg)neu.push({...s,P:z});neu.push({P,rolle,tief,id})}ST[i]=neu})}
  return id};
 const FL=F.fl.filter(q=>q.t!=='P'&&!EC.get(q).weg&&!(q.rad)&&q.y==null),G=q=>q.G||(q.G=traeger(F,T,q,EC.get(q)));
 const gr=e=>Math.abs(flae(e)),stufe=q=>q.t==='K'?1:q.t==='D'?2:/[GSR]/.test(q.t)?3:4;
 /* --- Radläufe: Kante bzw. Kunststoffrand steht vor, der Radkasten ist offen --- */
 const ra=m.ra,arc=(y,R,z)=>[[y+R,z],...Array.from({length:fein?41:19},(_,i,)=>{const a=Math.PI*i/(fein?40:18);return[y+R*Math.cos(a),r+R*Math.sin(a)]}),[y-R,z]],offen=[],kante2=[],schild={};
 for(const q of FL.filter(q=>q.rl!=null&&q.t==='D')){const g=G(q);if(m.rk)malen(g,arc(q.rl,ra+m.rk,-.05),'kunststoff',.012,{wand:'kunststoff'});else{const kr=FL.some(o=>o.t==='K'&&o.s===q.s&&window.CAD.inPoly([q.rl,r+ra+.02],o.e))?'kunststoff':'lack';malen(g,arc(q.rl,ra+.022,-.05),kr,.006,{wand:kr});if(kr!=='lack')kante2.push([g,arc(q.rl,ra+.022,-.05)])}offen.push([g,arc(q.rl,ra,-.05)])}
 /* --- Flächen von gross nach klein, Linien zuletzt --- */
 const W=FL.filter(q=>q.rl==null).sort((a,b)=>stufe(a)-stufe(b)||gr(b.e)-gr(a.e)),seite=q=>!q.oben&&(q.s==='r'||q.s==='l');
 const LEU=new Set(['lampe','licht','klar']),inLeuchte=q=>W.some(o=>/[SR]/.test(o.t)&&o.s===q.s&&q.e.filter(p=>window.CAD.inPoly(p,o.e)).length>=q.e.length*(q.t==='F'?.12:.5));// Zierlinien in den Leuchten ersetzt das Licht
 // Lichtstäbe in einem dunklen Frontfeld (BMW X5): nur der leuchtende Stab, kein eigenes Gehäuse
 // Zeichenstriche an den Stossfängerecken: am Körper wirken sie wie Kratzer, dort zeigt die Wölbung die Form
 const kurz=q=>seite(q)&&q.t==='l'&&Math.hypot(q.e[0][0]-q.e.at(-1)[0],q.e[0][1]-q.e.at(-1)[1])<.22;
 const ecklinie=q=>kurz(q)||!q.oben&&q.e.every(p=>p[1]<.8)&&(seite(q)?q.e.every(p=>p[0]<.8)||q.e.every(p=>p[0]>L-.8):q.e.every(p=>Math.abs(p[0])>.32));
 // Striche in dunklen Öffnungen werden Lamellen, solche im Kunststoff und ganz unten am Stossfänger entfallen
 const inArt=(q,t)=>W.some(d=>d.t===t&&d.s===q.s&&q.e.filter(p=>window.CAD.inPoly(p,d.e)).length>=q.e.length*(t==='D'?.3:.6)),tiefl=q=>!q.oben&&!seite(q)&&!inArt(q,'D')&&(q.e.every(p=>p[1]<.4)||inArt(q,'K'));
 const teilIn=(q,d)=>q.e.filter(p=>window.CAD.inPoly(p,d.e)).length/q.e.length,imFeld=q=>q.s==='v'&&W.some(d=>d.t==='D'&&d.s==='v'&&teilIn(q,d)>=.5&&W.some(o=>o.t==='S'&&o.s==='v'&&teilIn(o,d)>=.5&&gr(o.e)<gr(d.e)*.3));
 // Kühlergrill (grösste Öffnung vorne) je Modell anders: gi = [Art, Werkstoff der Stäbe, Rahmen]; Art wabe, stern, quer, laengs, glatt
 const GI=F.K&&F.K.gi,GR=GI&&W.filter(q=>q.s==='v'&&/[DK]/.test(q.t)&&!q.oben).sort((a,b)=>gr(b.e)-gr(a.e))[0];
 const grill=(g,e)=>{const [art,ro='glanz',rahmen]=GI;if(rahmen){const o=malen(g,e,rahmen,.004,{wand:rahmen});e=innen(e,.016);malen(g,e,'dunkel',-.035,{nur:o,wand:'kunststoff'})}else malen(g,e,'dunkel',-.035,{wand:'kunststoff'});const id=ID;
  const X=e.map(p=>p[0]),Zz=e.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),z0=Math.min(...Zz),z1=Math.max(...Zz),h=z1-z0,o={nur:id,wand:ro},drin=(x,z,s)=>[[s,s],[-s,s],[s,-s],[-s,-s]].every(([a,b])=>window.CAD.inPoly([x+a,z+b],e));
  if(art==='quer'){const n=GI[3]||Math.max(2,Math.round(h/.06)),d=ro==='chrom'?.009:.012;for(let i=1;i<=n;i++){const z=lerp(z0,z1,i/(n+1));malen(g,[[x0,z-d],[x1,z-d],[x1,z+d],[x0,z+d]],ro,-.012,o)}}
  else if(art==='laengs'){const d=GI[3]||.07;for(let k=0;k*d<x1;k++)for(const s of k?[1,-1]:[1]){const x=s*k*d;malen(g,[[x-.009,z0],[x+.009,z0],[x+.009,z1],[x-.009,z1]],ro,-.008,o)}}
  else if(fein&&art==='wabe'){const d=.062,k=d*.866,s=d*.43;malen(g,e,ro,-.012,o);const pl=ID;for(let j=0,z=z0+k*.5;z<z1;z+=k,j++)for(let i=-Math.ceil(x1/d);i<=x1/d;i++){const x=(i+(j%2?.5:0))*d;if(drin(x,z,s*.75))malen(g,Array.from({length:6},(_,h)=>[x+s*1.08*Math.cos(Math.PI/6+h*Math.PI/3),z+s*1.08*Math.sin(Math.PI/6+h*Math.PI/3)]),'dunkel',-.034,{nur:pl,wand:'glanz'})}}
  else if(fein&&art==='stern'){const d=.058;for(let j=0,z=z0+d*.5;z<z1;z+=d*.62,j++)for(let i=-Math.ceil(x1/d);i<=x1/d;i++){const x=(i+(j%2?.5:0))*d;if(drin(x,z,.012))malen(g,[[x-.012,z],[x,z-.009],[x+.012,z],[x,z+.009]],ro,-.02,o)}}};
 // Schwelle in Kunststoff zwischen den Radläufen (nur Modelle mit Kunststoffrand)
 if(m.rk)for(const s of ['r','l']){const q=FL.find(q=>q.s===s&&q.rl!=null&&q.t==='D'),g=G(q),[ya,yb]=F.rad,P=[];for(let i=0;i<=12;i++){const y=lerp(ya+ra-.01,yb-ra+.01,i/12);P.push([y,F.bot(y)+.085])}malen(g,[[ya+ra-.01,F.bot(ya+ra)-.03],[yb-ra+.01,F.bot(yb-ra)-.03],...P.reverse()],'kunststoff',.004,{wand:'kunststoff'})}
 for(const q of W){if(/[FlN]/.test(q.t)&&inLeuchte(q)||q.t==='F'&&imFeld(q)||q.t==='l'&&!(q.s==='v'&&inArt(q,'D'))&&(ecklinie(q)||tiefl(q)))continue;const g=G(q),e=EC.get(q).e,a=gr(e);
  if(q===GR)grill(g,e);
  else if(q.t==='l'&&q.s==='v'&&(GR&&q.e.every(p=>[0,1].every(i=>p[i]>Math.min(...GR.e.map(v=>v[i]))-.02&&p[i]<Math.max(...GR.e.map(v=>v[i]))+.02))||(q.u||q.oben)&&(Math.min(...e.map(p=>p[0]))>=0||Math.max(...e.map(p=>p[0]))<=0)))continue;// im Grill zeichnet grill(), Falten der Haube zeigt das Blech
  else if(q.t==='K')malen(g,e,'kunststoff',-.003,{wand:'kunststoff'});
  else if(q.t==='D'){const mz=e.reduce((s,p)=>s+p[1],0)/e.length,my=e.reduce((s,p)=>s+p[0],0)/e.length;if(seite(q)&&mz>F.gu(my)-.03)malen(g,e,'glanz',-.004);
   else{const id=malen(g,e,'dunkel',a>.02?-.035:-.014,{wand:'kunststoff'}),z0=Math.min(...e.map(p=>p[1])),z1=Math.max(...e.map(p=>p[1])),x0=Math.min(...e.map(p=>p[0]))-.01,x1=Math.max(...e.map(p=>p[0]))+.01;
    if(fein&&!seite(q)&&q.s==='v'&&a>.02&&x1-x0>.3&&!W.some(o=>o.s===q.s&&/[Fl]/.test(o.t)&&o.e.every(p=>p[0]>x0-.03&&p[0]<x1+.03&&p[1]>z0-.03&&p[1]<z1+.03))){const n=Math.max(1,Math.round((z1-z0)/.055));for(let i=1;i<n;i++){const z=lerp(z0,z1,i/n);malen(g,[[x0,z-.005],[x1,z-.005],[x1,z+.005],[x0,z+.005]],'glanz',-.016,{nur:id,wand:'glanz'})}}}}
  else if(q.t==='G'){const zier=F.K&&F.K.zier&&!q.oben,zi=zier?malen(g,e,'chrom',.003,{wand:'chrom'}):0,id=malen(g,zier?innen(e,.011):e,'gummi',-.004,zier?{nur:zi,wand:'gummi'}:{wand:'gummi'});malen(g,innen(e,q.oben?.03:zier?.027:.018),'glas',-.013,{nur:id})}
  else if(q.t==='S'&&F.K&&F.K.lampe==='rund'&&q.oben!==1&&!seite(q)){// runder Scheinwerfer: Rand, dunkles Gehäuse, Linse in der Mitte, vier Lichtpunkte
   const id=malen(g,e,'glanz',.004,{wand:'lack'}),in2=malen(g,innen(e,.009),'lampe',-.004,{nur:id,wand:'chrom'}),cx=(Math.min(...e.map(p=>p[0]))+Math.max(...e.map(p=>p[0])))/2,cz=(Math.min(...e.map(p=>p[1]))+Math.max(...e.map(p=>p[1])))/2,rz=(Math.max(...e.map(p=>p[1]))-Math.min(...e.map(p=>p[1])))/2;
   const c=malen(g,kreis(cx,cz,rz*.4),'chrom',-.012,{nur:in2,wand:'dunkel'});malen(g,kreis(cx,cz,rz*.32),'klar',-.006,{nur:c,wand:'klar'});
   for(const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const x=cx+u*rz*.56,z=cz+v*rz*.46;malen(g,[[x-.021,z-.009],[x+.021,z-.009],[x+.021,z+.009],[x-.021,z+.009]],'licht',.001,{nur:in2,wand:'licht'})}}
  else if(q.t==='S'&&F.K&&(F.K.lampe==='rund'||F.K.nurV)&&seite(q)){}// die vordere Leuchte reicht schon um die Ecke
  else if(q.t==='S'&&F.K&&F.K.lu&&!imFeld(q))malen(g,e,F.K.lu,F.K.lu==='licht'?.002:-.006,{wand:'gummi'});
  else if(q.t==='S'&&imFeld(q))malen(g,innen(e,.008),'licht',.002,{wand:'lampe'});
  else if(q.t==='S'){// Leuchte: dunkles Gehäuse, Lichtband der Oberkante entlang, zwei Linsen
   const id=malen(g,e,'licht',-.003,{wand:'lampe'}),dz=Math.min(.016,.4*a/(Math.max(...e.map(p=>p[0]))-Math.min(...e.map(p=>p[0]))||1)),in2=dz>.009?malen(g,e.map(([x,z])=>[x,z-dz]),'lampe',-.014,{nur:id,wand:'licht'}):0;// ganz schmale Leuchten sind nur Licht
   if(in2&&!seite(q)&&!q.oben){const x0=Math.min(...e.map(p=>p[0])),x1=Math.max(...e.map(p=>p[0]));if(x0*x1>0)for(const w of [.36,.66]){const x=lerp(x0,x1,w),h=spanne(e,x);if(!h)continue;const R=Math.min(.036,(h[1]-h[0]-dz)*.4,(x1-x0)*.14),z=(h[0]+h[1]-dz)/2;if(R<.011||q.s==='v'&&EC.get(q).ab&&Math.abs(x)+R*1.15>F.hx(EC.get(q).ab[x<0?-1:1],z))continue;// Linse nicht über die Fahrzeugecke
    const k=kreis(x,z,R),c=malen(g,k,'chrom',-.01,{nur:in2,wand:'dunkel'}),l=malen(g,kreis(x,z,R*.82),'dunkel',-.02,{nur:c,wand:'chrom'});malen(g,kreis(x,z,R*.6),'klar',-.012,{nur:l,wand:'klar'})}}}
  else if(q.t==='R'&&F.K&&F.K.ru)malen(g,e,F.K.ru,-.002,{wand:'gummi'});
  else if(q.t==='R'){const id=malen(g,e,'rot',-.002,{wand:'rot'});malen(g,innen(e,.012),'rotd',-.0035,{nur:id,wand:'rot'})}
  else if(q.t==='F'&&q.s==='h'&&F.K&&F.K.rohr&&a>.012&&Math.max(...e.map(p=>p[1]))<.52){const X=e.map(p=>p[0]),Zz=e.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),z=(Math.min(...Zz)+Math.max(...Zz))/2,s=Math.sign(x0+x1)||1,cx=s*(Math.min(Math.abs(x0),Math.abs(x1))+.085),o=f=>kreis(0,0,1,28).map(([a,b])=>[cx+a*.092*f,z+b*.05*f]),id=malen(g,o(1),'chrom',.003,{wand:'chrom'});malen(g,o(.84),'dunkel',-.07,{nur:id,wand:'bremse'})}// Endrohr
  else if(q.t==='F')malen(g,seite(q)?e.map(([y,z])=>{for(const c of F.rad)if(z<r+ra&&Math.abs(y-c)<ra+.05)y=c+(y<c?-1:1)*(ra+.05);return[y,z]}):e,'chrom',.003,{wand:'chrom',ohne:LEU});
  else if(q.t==='N'){const X=e.map(p=>p[0]),Z=e.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),z0=Math.min(...Z),z1=Math.max(...Z);
   if(seite(q)&&x1-x0>.1&&x1-x0<.4&&z1-z0<.11&&z0>.55&&x0>F.rad[0]&&x1<F.rad[1]-.3){// Türgriff: bündig mit Fuge oder als Bügel vor einer Mulde
    if(F.K&&F.K.griff==='flach')malen(g,e.concat([e[0]]),'dunkel',-.004,{linie:.005});else{const zm=(z0+z1)/2+.006,h=.015,sx=q.s==='l'?-1:1;malen(g,eckig(x0+.05,x1-.04,zm-.034,zm+.026),'lack',-.016,{wand:'lack'});if(fein||1)B.blech('lack','x',eckig(x0,x1,zm-h,zm+h),.012,.03,{f:.007,form:p=>[sx*(F.hx(p[1],zm)+p[0]-.004*((p[1]-x0)/(x1-x0)*2-1)**2),p[1],p[2]]});for(const y of [x0+.012,x1-.012])B.kasten('lack',sx*F.hx(y,zm)-.01,sx*F.hx(y,zm)+.02,y-.012,y+.012,zm-h*.8,zm+h*.8,{f:.003})}}
   else if(!seite(q)&&!q.oben&&Math.abs(x0+x1)<.02&&x1-x0>.34&&x1-x0<.75&&z1-z0>.07&&z1-z0<.24)schild[q.s]=[g,(z0+z1)/2,e];else if(!q.oben&&a>.004&&z1<.63&&(q.s==='v'?x0*x1>0:seite(q)&&(x0>L-.7||x1<.7)))malen(g,e,'dunkel',-.02,{wand:'kunststoff'});else if(!ecklinie(q))malen(g,e.concat([e[0]]),'dunkel',-.006,{linie:.006,ohne:LEU})}
  else{const dy=Math.max(...e.map(p=>p[0]))-Math.min(...e.map(p=>p[0])),dz=Math.max(...e.map(p=>p[1]))-Math.min(...e.map(p=>p[1]));
   // lange flache Linien an der Seite sind Sicken im Blech (die Wölbung zeigt schon das Licht), alle anderen Fugen
   if(q.s==='v'&&q.t==='l'&&!q.oben&&inArt(q,'D')){malen(g,e,'kunststoff',-.006,{linie:.018,wand:'kunststoff'});continue}
   if(!(seite(q)&&dy>.7&&dz<.24&&e.every(p=>p[1]>.24)))malen(g,e,'dunkel',-.005,{linie:.008,ohne:LEU})}}
 // Eigene Teile je Modell (vorn, hinten in autokaross.js): Lichtlinien, Linsen, Zierstäbe, Rahmen; rechte Hälfte, wird gespiegelt
 const TF={licht:.002,lampe:-.004,chrom:.004,lack:.004,rot:.001,rotd:-.002,glanz:-.003,klar:-.004,dunkel:-.02,kunststoff:.002};
 for(const [s,Q] of [['v',F.K&&F.K.vorn],['h',F.K&&F.K.hinten]])if(Q){const g=traeger(F,T,{s,t:'D',tief:1},{});for(const [ro,z,li,ti] of Q){const e=z.split(',').map(p=>p.trim().split(' ').map(Number)),mitte=e[0][0]===0&&!li,o={wand:ro==='dunkel'?'kunststoff':ro};if(li)o.linie=li;
  if(e.length===1){const [x,h,R]=e[0];for(const k of x?[x,-x]:[0])malen(g,kreis(k,h,R,fein?20:10),ro,ti??TF[ro],{wand:o.wand})}
  else if(e[0][0]===0){const sp=e.map(([a,b])=>[-a,b]).reverse();malen(g,li?sp.slice(0,-1).concat(e):sp.concat(e),ro,ti??TF[ro],o)}
  else for(const k of [1,-1])malen(g,e.map(([a,b])=>[k*a,b]),ro,ti??TF[ro],o)}}
 // Kontrollschild (leer): im gezeichneten Feld, sonst nach Angabe ks [vorne, hinten]
 for(const s of ['v','h']){let [g,z,e]=schild[s]||[];if(!g){z=(m.ks||[])[s==='v'?0:1];if(!z)continue;g=traeger(F,T,{s,t:'N',tief:0},{})}const w=s==='v'?.15:.25,h=s==='v'?.04:.055;malen(g,[[-w-.01,z-h-.01],[w+.01,z-h-.01],[w+.01,z+h+.01],[-w-.01,z+h+.01]],'kunststoff',.002,{wand:'kunststoff'});malen(g,[[-w,z-h],[w,z-h],[w,z+h],[-w,z+h]],'schild',.004,{wand:'schild'})}
 for(const [g,e] of kante2)malen(g,e,'kunststoff',.006,{wand:'kunststoff'});
 for(const [g,e] of offen)malen(g,e,null,0,{wand:'kunststoff',wx:.05});
 // Stücke zeichnen. Ecken der Nachbarn, die auf einer Kante liegen, werden eingesetzt, sonst blitzt an den Stössen der Hintergrund durch
 const KA=new Map(),sl=p=>p.map(v=>Math.round(v*2e4)).join(),EK=[[0,0],[1,0],[0,1]],kante=(t,k,f)=>{const a=sl(t.p[k]),b=sl(t.p[(k+1)%3]);return f(a<b?a+'|'+b:b+'|'+a,a<b)};
 if(fein)K.forEach((t,i)=>{if(ST[i].length>1)for(let k=0;k<3;k++)kante(t,k,(key,vor)=>{for(const s of ST[i])for(const p of s.P){const w=k===0?(Math.abs(p[1])<1e-6?p[0]:-1):k===1?(Math.abs(p[0]+p[1]-1)<1e-6?p[1]:-1):Math.abs(p[0])<1e-6?1-p[1]:-1;if(w>1e-4&&w<1-1e-4)(KA.get(key)||KA.set(key,[]).get(key)).push(vor?w:1-w)}})});
 K.forEach((t,i)=>{if(t.art==='s'&&!t.sb)return;const V=fein&&ST[i].length>1?ST[i].flatMap(s=>s.P):[];if(fein)for(let k=0;k<3;k++)kante(t,k,(key,vor)=>{for(let w of KA.get(key)||[]){if(!vor)w=1-w;V.push([lerp(EK[k][0],EK[(k+1)%3][0],w),lerp(EK[k][1],EK[(k+1)%3][1],w)])}});for(const s of ST[i]){if(!s.rolle)continue;let Q=[],mehr=0;
   s.P.forEach((a,k)=>{Q.push(a);if(!V.length)return;const b=s.P[(k+1)%s.P.length],u=[b[0]-a[0],b[1]-a[1]],l=u[0]*u[0]+u[1]*u[1];if(l<1e-10)return;const Z=[];for(const p of V){const w=((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/l;if(w<1e-4||w>1-1e-4)continue;if(Math.abs((p[0]-a[0])*u[1]-(p[1]-a[1])*u[0])/Math.sqrt(l)<1e-6)Z.push([w,p])}
    Z.sort((p,q)=>p[0]-q[0]);let v=-1;for(const [w,p] of Z)if(w-v>1e-4){Q.push(p);v=w;mehr=1}});
   if(mehr){const m=[0,1].map(k=>s.P.reduce((h,p)=>h+p[k],0)/s.P.length);Q=[m,...Q,Q[0]]}
   const P=Q.map(p=>ort(t,p,s.tief)),N=Q.map(p=>norm(t,p));for(let k=1;k<P.length-1;k++)B.roh(s.rolle,[P[0],P[k],P[k+1]],[N[0],N[k],N[k+1]])}});
 /* --- Kleinteile: Scheibenwischer, Dachantenne --- */
 if(fein){const h=y=>F.zo(0,y),y0=m.ws[0]-.035;for(const [xa,xb,l] of [[.62,.02,.17],[-.02,-.58,.15]]){const n=8,P=Array.from({length:n+1},(_,i)=>{const t=i/n,x=lerp(xa,xb,t),y=y0-.16*(x/.7)**2*0-l*Math.sin(t*1.2)*.5;return[x,y,F.zo(x,y)+.016]});for(let i=0;i<n;i++){const a=P[i],b=P[i+1],w=.011,u=(p,o,z)=>[p[0],p[1]+o,p[2]+z];const A=u(a,-w,0),Z=u(a,w,-.004),C2=u(b,w,-.004),D=u(b,-w,0),N=[0,.4,.92];B.roh('gummi',[A,Z,C2],[N,N,N]);B.roh('gummi',[A,C2,D],[N,N,N])}}
  if(!m.rr&&!(F.K&&F.K.ohneAnt)&&!F.ex.some(e=>!e.x[0]&&e.x[1]<.1)){const y=m.hs[1]+.18,z=h(y)-.006;B.blech('lack','x',[[y-.09,z],[y+.11,z],[y-.03,z+.052],[y-.075,z+.058]],-.014,.014,{f:.012})}}
 /* --- Radkästen und Räder --- */
 const b=Math.min(.26,B0(hb));function B0(h){return h*.27}
 for(const y of F.rad){const xa=Math.min(...[-.6,-.3,0,.3,.6].map(t=>F.seit(y+t*r,r*1.15)))-.008,x0=xa-b-.04,x1=u=>Math.max(x0+.05,F.seit(u[0],Math.min(u[1],r+ra))-.02),R=ra-.002,q=arc(y,R,Math.max(F.bot(y-R),F.bot(y+R))+.004),o=[];
  for(let i=0;i<q.length-1;i++){const [u,v]=[q[i],q[i+1]];o.push({p:[[x0,...u],[x1(u),...u],[x1(v),...v]],s:1},{p:[[x0,...u],[x1(v),...v],[x0,...v]],s:1});o.push({p:[[x0,y,r],[x0,...u],[x0,...v]],s:1})}B.dazu('dunkel',o,1);
  B.rad(y,r,xa,b,{F:felge,rf:.74,...(F.K&&F.K.felge)})}
 // Dachreling: schlanke Stange auf ruhiger Kurve statt Brett
 for(const e of F.ex)if(e.x[0]){const P=e.p.slice().sort((a,b)=>a[0]-b[0]),n=fein?28:12,ro=F.K&&F.K.reling||'chrom',y0=P[0][0],y1=P.at(-1)[0],O=Array.from({length:n+1},(_,i)=>{const y=lerp(y0,y1,i/n);return[y,F.kurve(P)(y)]}),xm=(e.x[0]+e.x[1])/2,d=O.map(([y,z],i)=>[y,z-.03*Math.min(1,Math.min(i,n-i)/2+.25)]);for(const s of [1,-1])B.blech(ro,'x',O.concat(d.reverse().slice()),s*xm-.016,s*xm+.016,{f:.007}),d.reverse()}
 // Heckspoiler: Verlängerung des Dachs, wächst bündig aus dem Blech und läuft dünn aus; seitliche Blenden neben der Heckscheibe
 for(const e of F.ex)if(!e.x[0]&&e.x[1]>.2&&!(F.K&&F.K.weichS&&m.neutral)&&F.K&&!F.K.lippe){const P=e.p,b=Math.max(...P.map(q=>q[0]))+.06,a=Math.min(...P.map(q=>q[0])),H=P.filter(q=>q[0]<a+.06).reduce((u,q)=>q[1]>u[1]?q:u),nx=fein?16:8,ny=fein?7:4,xb=F.ring(b)[F.nf][0]-.02,ro=F.K.spoiler||'lack';
  const y0=t=>a+.075*Math.abs(t)**3,g=(F.zo(0,b+.05)-F.zo(0,b))/.05,ob=(t,u)=>{const x=t*xb*(1-.03*u),y=lerp(b,y0(t),u),zb=F.zo(x,b),ze=Math.min(zb-.01,H[1]-(F.zo(0,b)-zb)*.8),d=b-y0(t),z=zb-g*d*u*.75+(ze-zb+g*d*.75)*u*u+.003;return[x,y,u<.6?Math.max(z,F.zo(x,y)+.004*(1-u)):z]},un=(t,u)=>{const p=ob(t,u);return[p[0],p[1]+.012*u,p[2]-lerp(.05,.02,u)]};
  const netz=(f,s,r)=>{const o=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([i,j])=>f(i/nx*2-1,j/ny)),n=(t,u)=>{const h=.02,A=f(Math.max(-1,t-h),u),Z=f(Math.min(1,t+h),u),C=f(t,Math.max(0,u-h)),D=f(t,Math.min(1,u+h));const v=kreuz(vek(A,Z),vek(D,C)),l=Math.hypot(...v)||1;return v.map(c=>s*c/l)},N=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([i,j])=>n(i/nx*2-1,j/ny));const w=s>0?[[0,3,2],[0,2,1]]:[[0,1,2],[0,2,3]];for(const k of w)B.roh(r,k.map(c=>q[c]),k.map(c=>N[c]))}};
  netz(ob,1,ro);netz(un,-1,'glanz');
  for(let i=0;i<nx;i++){const A=ob(i/nx*2-1,1),Z=ob((i+1)/nx*2-1,1),C=un((i+1)/nx*2-1,1),D=un(i/nx*2-1,1),N=[0,-1,0];B.roh(ro,[A,D,C],[N,N,N]);B.roh(ro,[A,C,Z],[N,N,N])}
  for(const s of [1,-1])for(let j=0;j<ny;j++){const q=[ob(s,j/ny),ob(s,(j+1)/ny),un(s,(j+1)/ny),un(s,j/ny)],N=[s,0,0];for(const k of s>0?[[0,1,2],[0,2,3]]:[[0,2,1],[0,3,2]])B.roh(ro,k.map(c=>q[c]),[N,N,N])}
  if(F.K.flosse!==0){const auf=z=>{let y=a;while(F.zo(xb-.06,y)<z&&y<b)y+=.004;return y},z1=H[1]-.05,z0=Math.max(z1-.3,F.gu(0)+.05),pr=[[y0(1)+.03,z1-.0],[auf(z0)-.004,z0],[auf(z0)+.03,z0],[auf(z1)+.06,z1]];if(pr[3][0]-pr[0][0]>.05)for(const s of [1,-1])B.blech('glanz','x',s>0?pr:pr,s*(xb-.035)-.009,s*(xb-.035)+.009,{f:.004})}}
 for(const q of anbau(F)){if(q.reling||F.K&&!F.K.lippe&&q.some(p=>Math.abs(p[0])>.1))continue;const h=q.length/2,o=[],ro=q.reling?F.K&&F.K.reling||'chrom':F.K&&F.K.spoiler||'lack',v=(...i)=>o.push({p:i.map(j=>q[j]),s:1});for(let i=0;i<h;i++){const j=(i+1)%h;v(i,j,h+j);v(i,h+j,h+i);if(i>1){v(0,i-1,i);v(h,h+i,h+i-1)}}
  // Richtung nach aussen: Vieleck einheitlich umlaufen
  const M=[0,1,2].map(i=>q.reduce((s,p)=>s+p[i],0)/q.length);for(const t of o){const [a,c,d]=t.p,u=c.map((x,i)=>x-a[i]),w=d.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(n.reduce((s,x,i)=>s+x*(a[i]-M[i]),0)<0)t.s=-1}B.dazu(ro,o)}}
