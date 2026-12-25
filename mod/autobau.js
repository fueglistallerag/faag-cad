// mod:autobau – Baukasten für Autos aus einzelnen Teilen im 3D (Christian 25.12.2026: «nicht so wie Spielzeugautos … realistischer …
// Mercedes G-Klasse eckiger, nicht überall alles abgerundet»). Statt einer Hülle: Bleche mit Dicke und Fuge, Scheiben im Rahmen, Leuchten als
// Körper, Räder mit Reifen, Felge und Bremse. Gezeichnet wird weiter in autos.js, hier entstehen nur Dreiecke je Werkstoff.
//
// Lokal wie autos.js: x quer ab Wagenmitte, y längs (0 = Heck), z ab Standfläche. Eigene Formen nach Fotos und Massen, keine fremden Modelle.
const THREE=window.CAD.THREE;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ================= Werkstoffe ================= */
// Rolle → Aussehen; lack bekommt die Wagenfarbe. leicht = zum Zeichnen, fein = Klarlack und Glanz für Bilder
export const STOFF={lack:{metalness:.35,roughness:.34,fein:{metalness:.55,roughness:.36,clearcoat:1,clearcoatRoughness:.05}},
 glas:{color:0x10161b,metalness:.1,roughness:.08,fein:{metalness:0,roughness:.06,specularIntensity:.14}},
 gummi:{color:0x17181a,roughness:.88},kunststoff:{color:0x1d1f22,roughness:.62},dunkel:{color:0x07080a,roughness:.95},
 chrom:{color:0xd4d8dc,metalness:.95,roughness:.16},felge:{color:0xa9aeb4,metalness:.8,roughness:.28},felged:{color:0x2b2e32,metalness:.6,roughness:.32},bremse:{color:0x7b7f84,metalness:.8,roughness:.42},
 sattel:{color:0x9c1c1c,roughness:.4},licht:{color:0xf4f8fc,roughness:.12,emissive:0xdfeaf5,emissiveIntensity:.3},klar:{color:0x9aa5ad,metalness:.45,roughness:.1},
 lampe:{color:0x23282e,metalness:.3,roughness:.12,fein:{clearcoat:1,clearcoatRoughness:0}},glanz:{color:0x0c0e10,metalness:.1,roughness:.15,fein:{clearcoat:1,clearcoatRoughness:.02}},
 rotd:{color:0x5c0a0d,roughness:.1,fein:{clearcoat:1,clearcoatRoughness:0}},rot:{color:0xb8141b,roughness:.14,emissive:0x7a0509,emissiveIntensity:.55},schild:{color:0xf1f1ee,roughness:.5}};
const VOR=new Map();
export function stoff(rolle,farbe,fein){const k=rolle+'|'+farbe+'|'+(fein?1:0);if(VOR.has(k))return VOR.get(k);const {fein:f,...s}=STOFF[rolle],o={color:farbe,...s,side:THREE.DoubleSide};
 const m=fein&&f?new THREE.MeshPhysicalMaterial({...o,...f}):new THREE.MeshStandardMaterial(o);m.userData.rolle=rolle;VOR.set(k,m);return m}

/* ================= Teile ================= */
// Bau: sammelt Dreiecke {rolle,p,n}. fein: mehr Rundung und Kleinteile
export function bau(fein){const T=[];
 // Normalen je Ecke nach Fläche gewichtet über Kanten bis 62°: grosse Bleche bleiben eben, die Fase trägt den Lichtsaum
 const dazu=(rolle,P,sp)=>{const V=new Map(),k=p=>p.map(v=>Math.round(v*5e3)).join(),N=[];
  for(const t of P){const [a,b,c]=t.p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[(u[1]*v[2]-u[2]*v[1])*t.s,(u[2]*v[0]-u[0]*v[2])*t.s,(u[0]*v[1]-u[1]*v[0])*t.s],l=Math.hypot(...n);
   if(l<1e-10)continue;const q={p:t.p,n,e:n.map(w=>w/l)};N.push(q);for(const p of t.p){const i=k(p);V.has(i)?V.get(i).push(q):V.set(i,[q])}}
  for(const q of N){const n=q.p.map(p=>{const s=[0,0,0];for(const o of V.get(k(p)))if(o.e[0]*q.e[0]+o.e[1]*q.e[1]+o.e[2]*q.e[2]>.47)for(let i=0;i<3;i++)s[i]+=o.n[i];const l=Math.hypot(...s)||1;return s.map(v=>v/l)});
   T.push({rolle,p:q.p,n});if(sp){const m=v=>[-v[0],v[1],v[2]];T.push({rolle,p:q.p.map(m),n:n.map(m)})}}};
 // Achse der Dicke: x (Umriss y z), y (Umriss x z), z (Umriss x y); s = Umlaufsinn nach dem Umstellen
 const ACHSE={x:[(a,b,c)=>[c,a,b],1],y:[(a,b,c)=>[a,c,b],-1],z:[(a,b,c)=>[a,b,c],1]};
 const S=(P,L)=>{const s=new THREE.Shape(P.map(p=>new THREE.Vector2(...p)));for(const l of L||[])s.holes.push(new THREE.Path(l.map(p=>new THREE.Vector2(...p))));return s};
 // Dreiecke an Ebenen (Achse, Wert) teilen: nur so folgt das Blech einem Knick oder einer Wölbung ohne schiefe Falten
 const teilen=(D,i,w)=>D.flatMap(t=>{const d=t.map(p=>p[i]-w);if(d.every(v=>v>-1e-6)||d.every(v=>v<1e-6))return[t];const A=[],Z=[];t.forEach((p,j)=>{const k=(j+1)%3,q=t[k];(d[j]>=0?A:Z).push(p);if(d[j]===0)Z.push(p);if(d[j]*d[k]<0){const u=d[j]/(d[j]-d[k]),m=p.map((v,h)=>v+(q[h]-v)*u);A.push(m);Z.push(m)}});
  return[A,Z].flatMap(P=>P.slice(2).map((_,j)=>[P[0],P[j+1],P[j+2]]))});
 // Blech: Umriss P mit Löchern L, Dicke von d0 bis d1, Fase f. form(p) verformt (Neigung, Wölbung), sp = auf beiden Seiten
 const blech=(rolle,achse,P,d0,d1,{f=.008,L,form,sp,seg,an=[]}={})=>{f=Math.min(f,(d1-d0)*.45);const g=new THREE.ExtrudeGeometry(S(P,L),{depth:d1-d0-2*f,bevelEnabled:f>0,bevelThickness:f,bevelSize:f,bevelOffset:-f,bevelSegments:seg||(fein?3:1),curveSegments:6,steps:1}),a=g.attributes.position,[um,s]=ACHSE[achse],o=[];
  const pt=i=>um(a.getX(i),a.getY(i),a.getZ(i)+d0+f);let D=[];for(let i=0;i<a.count;i+=3)D.push([pt(i),pt(i+1),pt(i+2)]);for(const [i,w] of an)D=teilen(D,i,w);for(const p of D)o.push({p:form?p.map(form):p,s});g.dispose();dazu(rolle,o,sp)};
 const kasten=(rolle,x0,x1,y0,y1,z0,z1,o={})=>blech(rolle,'y',[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y0,y1,{f:.006,...o});
 // halb: nur die obere Hälfte (Radkasten)
 // Drehkörper: Profil [[r,h]…] um die Achse durch m; h läuft in Achsrichtung nach aussen (r = Vorzeichen der Richtung)
 const drehen=(rolle,achse,m,P,n,{sp,r=1,zu,form,halb}={})=>{const o=[],R=(i,[q,h])=>{const a=i*2*Math.PI/n,u=q*Math.cos(a),v=q*Math.sin(a);h*=r;const p=achse==='x'?[m[0]+h,m[1]+u,m[2]+v]:achse==='y'?[m[0]+u,m[1]+h,m[2]+v]:[m[0]+u,m[1]+v,m[2]+h];return form?form(p):p};
  const s=(achse==='y'?-1:1)*r;for(let i=0;i<(halb?n/2:n);i++)for(let j=0;j<P.length-(zu?0:1);j++){const a=P[j],b=P[(j+1)%P.length];o.push({p:[R(i,a),R(i+1,a),R(i+1,b)],s},{p:[R(i,a),R(i+1,b),R(i,b)],s})}dazu(rolle,o,sp)};
 // Rad: Reifen mit Schulter und Rillen, Felgenbett, Speichen mit Dicke, Bremsscheibe, Nabe. xa = Aussenkante, F = Speichen als Flächen in Reifenradien
 const rad=(y,r,xa,b,{F,rf=.72,farbe='felge',schuessel=.05,sattel='sattel',rand=farbe}={})=>{const n=fein?56:40,m=[xa,y,r],R=r*rf,k=r*.045;
  drehen('gummi','x',m,[[R,-.012],[R+.012,-.002],[lerp(R,r,.55),.004],[r-k,-.006],[r-.004,-k*.9],[r,-k*1.8],...(fein?[.3,.5,.7].flatMap(t=>[[r,-b*t+.008],[r-.008,-b*t+.006],[r-.008,-b*t-.006],[r,-b*t-.008]]):[]),[r,-b+k*1.8],[r-k,-b],[R,-b]],n,{sp:1});
  drehen(rand,'x',m,[[R-.016,-.02],[R-.013,-.006],[R+.002,-.004],[R+.004,-.016]],n,{sp:1});
  drehen('kunststoff','x',m,[[R-.012,-b],[R-.03,-b*.6],[R-.016,-.02]],n,{sp:1,r:1});
  drehen('dunkel','x',m,[[R-.02,-b*.75],[.001,-b*.75]],n,{sp:1});
  drehen('bremse','x',m,[[R*.74,-b*.6],[R*.74,-b*.5],[.03,-b*.5]],n,{sp:1});
  if(fein)blech(sattel,'x',Array.from({length:9},(_,i)=>{const a=-.55+i*1.1/8;return[y+R*.84*Math.cos(a),r+R*.84*Math.sin(a)]}).concat(Array.from({length:9},(_,i)=>{const a=.55-i*1.1/8;return[y+R*.5*Math.cos(a),r+R*.5*Math.sin(a)]})),xa-b*.62,xa-b*.38,{f:.006,sp:1});
  const tief=p=>{const d=Math.hypot(p[1]-y,p[2]-r)/R;return[p[0]-schuessel*(1-d)*(1.35-d*.35),p[1],p[2]]};
  for(const q of F||[])blech(farbe,'x',q.map(([a,c])=>[y+a*r*rf/.715,r+c*r*rf/.715]),xa-.055,xa-.012,{f:.007,form:tief,sp:1,seg:fein?2:1});
  drehen(farbe,'x',[xa-.012-schuessel*1.3,y,r],[[R*.27,-.03],[R*.27,.004],[R*.24,.01],[R*.15,.012],[R*.14,.018],[.001,.02]],fein?28:14,{sp:1});
  if(fein)for(let i=0;i<5;i++){const a=i*2*Math.PI/5;drehen('chrom','x',[xa-.008-schuessel*1.3,y+R*.2*Math.cos(a),r+R*.2*Math.sin(a)],[[.009,0],[.009,.008],[.001,.009]],6,{sp:1})}};
 return{T,fein,roh:(rolle,p,n)=>T.push({rolle,p,n}),blech,kasten,drehen,rad,dazu}}
export const bogen=(cy,cz,r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=lerp(a0,a1,i/n);return[cy+r*Math.cos(a),cz+r*Math.sin(a)]});
// Ecken eines Umrisses runden (r je Ecke), n Stützpunkte
export const eck=(P,r,n=3)=>P.flatMap((p,i)=>{const a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length],q=p[2]??r;if(!q)return[[p[0],p[1]]];const u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),d=Math.min(q,lu*.48,lv*.48),A=[p[0]+u[0]/lu*d,p[1]+u[1]/lu*d],B=[p[0]+v[0]/lv*d,p[1]+v[1]/lv*d];
 return Array.from({length:n+1},(_,j)=>{const t=j/n;return[0,1].map(k=>(1-t)**2*A[k]+2*t*(1-t)*p[k]+t*t*B[k])})});

/* ================= Mercedes G-Klasse, leicht getunt ================= */
function gKlasse(B,F,felge){const {blech,kasten,drehen,rad,fein}=B,m=F.m,r=m.r,[ya,yv]=F.rad,PI=Math.PI,W=.9,nE=fein?4:2;
 // Seitenwand: bis zur Gürtellinie senkrecht, darüber leicht nach innen
 const neig=z=>z>1.17?-.1*(z-1.17)/.65:0,wand=p=>[p[0]+neig(p[2]),p[1],p[2]],E=(P,q)=>eck(P,q,nE);
 const ra=.468,hin=(a,b,n=fein?14:8)=>bogen(ya,r,ra,a,b,n),vor=(a,b,n=fein?14:8)=>bogen(yv,r,ra,a,b,n),zu=.44,am=Math.asin((zu-r)/ra);
 /* --- Kern: dunkel, trägt Fugen und Radkästen --- */
 blech('dunkel','x',[[.46,zu],...hin(PI-am,am),...vor(PI-am,am),[4.6,zu],[4.6,1.08],[3.44,1.18],[3.1,1.8],[.53,1.82],[.45,1.17]],-.83,.83,{f:0,an:[[2,1.17]],form:p=>[p[0]*(1+neig(p[2])/.86),p[1],p[2]]});
 kasten('dunkel',-.6,.6,.5,4.6,.36,.95,{f:0});
 /* --- Seitenteile einzeln, dazwischen echte Fugen --- */
 const f=.006,fenster=[[[.62,1.28],[1.42,1.28],[1.42,1.76],[.67,1.76]],[[1.65,1.28],[2.27,1.28],[2.27,1.76],[1.65,1.76]],[[2.49,1.29],[3.2,1.29],[3.03,1.75],[2.49,1.75]]].map(q=>E(q,.05));
 const tuer=[// hinteres Seitenteil, Tür hinten, Tür vorne
  [[.42,zu+.06],[ya-ra,zu+.06],...hin(PI-Math.asin((zu+.06-r)/ra),Math.asin(.62),fein?18:9),[1.545,.78],[1.545,1.82],[.5,1.83],[.42,1.17]],
  [[1.545+f,.8],[1.6,.66],[1.7,.52],[1.8,.475],[2.375,.475],[2.375,1.82],[1.545+f,1.82]],
  [[2.375+f,.475],[3.36,.475],[3.36,1.215],[3.4,1.25],[3.085,1.81],[2.375+f,1.82]]];
 tuer.forEach((q,i)=>blech('lack','x',i?E(q.map((p,j)=>[...p,j?.03:.02]),.03):q,W-.05,W,{f:.007,L:[fenster[i]],form:wand,an:[[2,1.17]],sp:1}));
 // Scheiben: Gummirahmen, Glas zurückversetzt
 fenster.forEach(q=>{const c=[0,1].map(k=>q.reduce((s,p)=>s+p[k],0)/q.length),kl=d=>q.map(p=>{const v=[p[0]-c[0],p[1]-c[1]],l=Math.hypot(...v);return[p[0]-v[0]/l*d,p[1]-v[1]/l*d]});
  blech('gummi','x',kl(-.004),W-.045,W-.004,{f:.004,L:[kl(.022)],form:wand,an:[[2,1.17]],sp:1});blech('glas','x',kl(.016),W-.03,W-.017,{f:.002,form:wand,an:[[2,1.17]],sp:1})});
 // Kotflügel vorne: oben flach, tiefer als die Haube
 blech('lack','x',[[3.36+f,.475],...vor(PI-Math.asin((.475-r)/ra),Math.asin((.62-r)/ra),fein?20:10),[4.62,.62],[4.62,1.105],[3.46,1.185],[3.36+f,1.2]],.7,W,{f:.014,sp:1});
 /* --- Radläufe: kantig, breiter als die Karosserie --- */
 const lauf=(cy,[a,b])=>{const i=bogen(cy,r,ra-.012,b,a,fein?20:10),o=[[cy-.585,.5],[cy-.535,.72],[cy-.33,.955],[cy+.33,.955],[cy+.535,.72],[cy+.585,.5]];return E([...o.map(p=>[...p,.03]),...i.map(p=>[...p,0])],.03)};
 for(const c of [ya,yv])blech('lack','x',lauf(c,[PI-Math.asin((.5-r)/ra),Math.asin((.5-r)/ra)]),W-.02,F.hb,{f:.016,sp:1,an:[[0,W],[2,.78]],form:p=>p[0]>W?[p[0]-Math.max(0,p[2]-.78)*.22,p[1],p[2]]:p});
 for(const c of [ya,yv])drehen('dunkel','x',[.6,c,r],[[ra-.004,.36],[ra-.004,0],[.001,0]],fein?32:18,{sp:1,halb:1});
 /* --- Dach mit Regenrinne, Wölbung nur wenige Zentimeter --- */
 const dz=y=>-.045*cl((y-2.3)/.8,0,1)**1.6-.025*cl((.9-y)/.4,0,1);
 {const q=[[-.8,1.805],[.8,1.805],[.8,1.85],[.755,1.892],[.4,1.92],[0,1.928],[-.4,1.92],[-.755,1.892],[-.8,1.85]];
  blech('lack','y',q,.5,3.1,{f:.018,an:[.6,.75,.9,2.3,2.55,2.75,2.92].map(v=>[1,v]),form:p=>[p[0],p[1],p[2]+(p[2]>1.83?dz(p[1]):0)]})}
 blech('kunststoff','x',[[.5,1.808],[3.1,1.8],[3.1,1.822],[.5,1.832]],.795,.832,{f:.005,sp:1});
 if(fein)for(const x of [.28,.52])kasten('lack',x-.014,x+.014,.75,2.8,1.9,1.93-.045*x,{sp:1,f:.006,an:[.9,2.3,2.55].map(v=>[1,v]),form:p=>[p[0],p[1],p[2]+dz(p[1])]});// Sicken im Dach
 /* --- Front- und Heckscheibe im Rahmen --- */
 const ebene=(y0,z0,y1,z1)=>{const l=Math.hypot(y1-y0,z1-z0),c=(y1-y0)/l,s=(z1-z0)/l,v=y0>2?1:-1;return p=>[p[0],y0+c*p[2]+v*s*p[1],z0+s*p[2]-v*c*p[1]]};// p: x, Dicke nach aussen, Höhe in der Scheibe
 {const e=ebene(3.42,1.215,3.1,1.812),H=.677,a=[[-.885,0],[.885,0],[.8,H],[-.8,H]],i=E([[-.8,.075],[.8,.075],[.735,H-.05],[-.735,H-.05]],.04);
  blech('lack','y',a,-.05,.0,{L:[i],f:.008,form:e});blech('gummi','y',E([[-.812,.063],[.812,.063],[.747,H-.038],[-.747,H-.038]],.045),-.03,.004,{L:[E([[-.782,.093],[.782,.093],[.72,H-.066],[-.72,H-.066]],.035)],f:.003,form:e});
  blech('glas','y',E([[-.79,.085],[.79,.085],[.727,H-.06],[-.727,H-.06]],.035),-.025,-.008,{f:.002,form:e});
  if(fein)for(const x of [-.68,.02])blech('kunststoff','y',[[x,.1],[x+.02,.092],[x+.6,.135],[x+.6,.15]],.0,.014,{f:.004,form:e});}
 {const e=ebene(.42,1.17,.5,1.83),H=.665,i=E([[-.7,.1],[.7,.1],[.67,H-.07],[-.67,H-.07]],.05);
  blech('lack','y',[[-.86,0],[.86,0],[.79,H],[-.79,H]],-.04,0,{L:[i],f:.008,form:e});blech('gummi','y',E([[-.705,.095],[.705,.095],[.675,H-.065],[-.675,H-.065]],.05),-.03,.002,{L:[E([[-.68,.12],[.68,.12],[.65,H-.09],[-.65,H-.09]],.04)],f:.003,form:e});
  blech('glas','y',E([[-.69,.11],[.69,.11],[.66,H-.08],[-.66,H-.08]],.04),-.025,-.01,{f:.002,form:e})}
 blech('lack','y',[[-.86,.56],[.86,.56],[.86,1.17],[-.86,1.17]],.415,.46,{f:.01});
 if(fein){kasten('kunststoff',.8,.835,.4,.42,.75,.8,{sp:0});for(const z of [.72,1.05])kasten('kunststoff',-.86,-.79,.395,.42,z,z+.07)}
 /* --- Haube: flach, scharfe Längskanten, über den Kotflügeln --- */
 const hz=y=>lerp(1.225,1.12,cl((y-3.44)/1.14,0,1))-(y>4.5?(y-4.5)*.12:0);
 blech('lack','y',[[-.7,-.05],[.7,-.05],[.7,.012],[.685,.026],[.56,.03],[.5,.046],[0,.054],[-.5,.046],[-.56,.03],[-.685,.026],[-.7,.012]],3.435,4.615,{f:.012,an:[[1,4.5]],form:p=>[p[0]*lerp(1,.985,(p[1]-3.4)/1.2),p[1],p[2]+hz(p[1])]});
 blech('kunststoff','y',[[-.84,1.19],[.84,1.19],[.84,1.212],[-.84,1.212]],3.385,3.44,{f:.004});
 /* --- Bug: Leuchtenträger, Kühlergrill, Scheinwerfer --- */
 const lx=.665,lz=.925,lr=.108,kr=(x,z,q,n)=>bogen(x,z,q,0,2*PI*(1-1/n),n-1);
 blech('lack','y',E([[.462,.715],[.895,.715],[.895,1.09],[.462,1.1]],.02),4.56,4.65,{L:[kr(lx,lz,lr,fein?40:20)],f:.012,sp:1});
 blech('lack','y',[[-.47,1.055],[.47,1.055],[.47,1.115],[-.47,1.115]],4.56,4.645,{f:.012});blech('lack','y',[[-.47,.715],[.47,.715],[.47,.785],[-.47,.785]],4.56,4.645,{f:.01});
 kasten('dunkel',-.46,.46,4.54,4.6,.77,1.07,{f:0});
 blech('chrom','y',E([[-.462,.782],[.462,.782],[.462,1.058],[-.462,1.058]],.045),4.61,4.662,{L:[E([[-.445,.798],[.445,.798],[.445,1.042],[-.445,1.042]],.036)],f:.005});
 for(let i=0;i<14;i++){const x=-.4+i*.8/13;kasten('chrom',x-.0085,x+.0085,4.605,4.655,.8,1.04,{f:.004})}
 kasten('kunststoff',-.445,.445,4.6,4.62,.912,.928,{f:.003});
 {const n=fein?40:20;drehen('kunststoff','y',[lx,4.65,lz],[[lr,-.075],[lr,.004],[lr-.007,.008],[lr-.014,.002],[lr-.016,-.02]],n,{sp:1});drehen('klar','y',[lx,4.65,lz],[[lr-.016,-.02],[lr-.03,-.05],[.05,-.065],[.001,-.065]],n,{sp:1});
  drehen('licht','y',[lx,4.65,lz],[[lr-.017,-.022],[lr-.019,-.01],[lr-.026,-.01],[lr-.028,-.024]],n,{sp:1});drehen('dunkel','y',[lx,4.65,lz],[[.05,-.066],[.05,-.03],[.043,-.024]],fein?28:14,{sp:1});
  drehen('klar','y',[lx,4.65,lz],[[.043,-.03],[.036,-.014],[.022,-.004],[.001,0]],fein?28:14,{sp:1});if(fein)kasten('chrom',lx-.092,lx-.046,4.6,4.615,lz-.004,lz+.004,{sp:1,f:.002});if(fein)kasten('chrom',lx+.046,lx+.092,4.6,4.615,lz-.004,lz+.004,{sp:1,f:.002})}
 // Blinker auf dem Kotflügel
 blech('kunststoff','z',E([[.735,4.36],[.865,4.36],[.875,4.59],[.725,4.59]],.02),1.105,1.128,{f:.005,sp:1,form:p=>[p[0],p[1],p[2]-(p[1]-4.45)*.06]});
 blech('klar','x',[[4.39,1.125],[4.575,1.115],[4.56,1.15],[4.52,1.172],[4.45,1.172]],.75,.855,{f:.012,sp:1});
 /* --- Stossfänger vorne: Träger mit Öffnungen in echter Tiefe --- */
 const hs=[[0,4.86],[.6,4.852],[.84,4.775],[.965,4.63],[.965,4.5],[.88,4.5],[.8,4.57],[0,4.57]],beide=(h)=>{const a=h.slice(0,5),i=h.slice(5);return a.concat(i,i.slice(0,-1).reverse().map(([x,y])=>[-x,y]),a.slice(1).reverse().map(([x,y])=>[-x,y]))};
 blech('lack','z',beide(hs),.625,.715,{f:.016});blech('lack','z',beide(hs),.43,.492,{f:.014});
 blech('dunkel','z',beide([[0,4.79],[.58,4.785],[.79,4.72],[.905,4.6],[.905,4.5],[.88,4.5],[.8,4.55],[0,4.58]]),.45,.67,{f:0});
 for(const [x0,x1,y,c] of [[.385,.475,4.862,'kunststoff'],[.475,.53,4.852,'lack']])kasten(c,x0,x1,4.7,y,.485,.632,{f:.008,sp:1});
 blech('lack','z',[[.83,4.765],[.965,4.63],[.965,4.5],[.89,4.5],[.89,4.58],[.8,4.69]],.48,.64,{f:.01,sp:1});
 for(const z of fein?[.52,.555,.59]:[.555]){kasten('kunststoff',-.39,.39,4.78,4.81,z-.004,z+.004,{f:.002});blech('kunststoff','z',[[.53,4.82],[.62,4.815],[.82,4.75],[.8,4.72],[.6,4.785],[.53,4.79]],z-.004,z+.004,{f:.002,sp:1})}
 blech('kunststoff','z',beide([[0,4.873],[.6,4.868],[.85,4.785],[.975,4.64],[.975,4.52],[.88,4.52],[.8,4.62],[0,4.66]]),.385,.428,{f:.01});
 if(fein)for(const x of [.12,.36,.6])kasten('kunststoff',x-.006,x+.006,4.72,4.862,.385,.445,{sp:1,f:.003});
 kasten('kunststoff',-.165,.165,4.8,4.868,.585,.685,{f:.004});kasten('schild',-.15,.15,4.86,4.873,.595,.675,{f:.002});
 /* --- Seite: Schutzleisten, Griffe, Scharniere, Trittbrett, Endrohre --- */
 for(const [a,b] of [[.45,1.5],[1.76,2.33],[2.66,3.3],[3.44,4.55]]){const s=a>3.4?-.03:0,q=[[a,1.0],[b,1.0+s],[b,1.038+s],[a,1.038]];blech('kunststoff','x',q,W-.004,W+.014,{f:.006,sp:1});if(fein)blech('chrom','x',[[a+.012,1.0125],[b-.012,1.0125+s],[b-.012,1.0255+s],[a+.012,1.0255]],W+.008,W+.0195,{f:.003,sp:1})}
 for(const y of [1.65,2.5]){kasten('dunkel',W-.004,W+.002,y-.075,y+.075,.985,1.05,{f:0,sp:1});blech('kunststoff','x',E([[y-.075,1.005],[y+.075,1.005],[y+.075,1.035],[y-.075,1.035]],.012),W+.024,W+.04,{f:.005,sp:1});for(const v of [-.062,.05])kasten('kunststoff',W-.002,W+.028,y+v,y+v+.014,1.01,1.03,{f:.002,sp:1});drehen('chrom','x',[W+.001,y+.105,1.02],[[.017,0],[.017,.02],[.013,.024],[.001,.024]],fein?16:8,{sp:1})}
 for(const y of [2.375,3.36])for(const z of [.6,1.1]){drehen('kunststoff','z',[W+.012,y+.012,z],[[.001,-.032],[.013,-.032],[.013,.032],[.001,.032]],fein?12:6,{sp:1});kasten('kunststoff',W-.002,W+.012,y-.03,y+.045,z-.022,z+.022,{f:.004,sp:1})}
 blech('kunststoff','x',[[1.68,.36],[3.5,.36],[3.54,.42],[1.64,.42]],.78,.965,{f:.014,sp:1});kasten('chrom',.955,.975,1.72,3.46,.384,.398,{f:.004,sp:1});blech('kunststoff','x',[[1.6,.41],[3.58,.41],[3.58,.485],[1.7,.485]],.8,W+.006,{f:.008,sp:1});
 for(const y of m.s.filter(q=>q[0]==='D').map(q=>{const v=q[1].split(',').map(t=>+t.trim().split(' ')[0]);return(Math.min(...v)+Math.max(...v))/2}).filter(y=>y<3)){const o=p=>[p[0],y+(p[1]-y)*1.45,p[2]];drehen('chrom','x',[.78,y,.31],[[.045,0],[.045,.15],[.041,.153],[.037,.15],[.037,.04]],fein?24:12,{sp:1,form:o});drehen('dunkel','x',[.78,y,.31],[[.037,.06],[.001,.06]],fein?24:12,{sp:1,form:o})}
 // Luftauslass am Kotflügel, Schrauben an den Radläufen
 if(fein){kasten('dunkel',W-.004,W+.002,3.5,3.64,1.075,1.15,{f:0,sp:1});for(let i=0;i<4;i++)kasten('kunststoff',W-.002,W+.008,3.5,3.64,1.078+i*.02,1.086+i*.02,{f:.002,sp:1});for(const c of [ya,yv])for(const [y,z] of [[-.5,.77],[-.4,.875],[-.29,.925],[-.1,.925],[.1,.925],[.29,.925],[.4,.875],[.5,.77]])drehen('kunststoff','x',[F.hb-.024,c+y,z],[[.011,0],[.011,.006],[.007,.01],[.001,.01]],8,{sp:1})}
 if(fein)blech('lack','x',E([[.98,1.06],[1.26,1.06],[1.26,1.2],[.98,1.2]],.02),W-.002,W+.003,{f:.0025,sp:1});// Tankklappe
 /* --- Rückspiegel: kantiges Gehäuse auf Fuss an der Tür --- */
 {const y0=m.sf[1]-.3,x1=m.BS/2,q=E([[.94,1.235],[x1,1.25],[x1,1.45],[.94,1.455]],.035),M=[(.94+x1)/2,1.345],k=p=>{const u=cl((p[1]-y0-.03)/.1,0,1)**2*.3;return[lerp(p[0],M[0],u),p[1],lerp(p[2],M[1],u)]};
  blech('lack','y',q,y0,y0+.13,{f:.014,sp:1,an:[[1,y0+.05],[1,y0+.09]],form:k});blech('kunststoff','y',q.map(([x,z])=>[lerp(x,M[0],.03),lerp(z,M[1],.03)]),y0-.012,y0+.004,{f:.004,sp:1});blech('klar','y',q.map(([x,z])=>[lerp(x,M[0],.14),lerp(z,M[1],.14)]),y0-.015,y0-.011,{f:.001,sp:1});
  blech('kunststoff','y',[[.86,1.2],[1.0,1.215],[1.0,1.245],[.85,1.25]],y0+.03,y0+.1,{f:.008,sp:1})}
 /* --- Heck: Reserverad, Leuchten, Stossfänger, Dachkante --- */
 {const [ry,rz,rr]=m.rr,n=fein?64:32;drehen('lack','y',[0,ry-.02,rz],[[rr-.02,0],[rr,.02],[rr,ry-.06],[rr-.012,ry-.035]],n,{r:-1});drehen('chrom','y',[0,ry-.02,rz],[[rr-.002,ry-.066],[rr+.002,ry-.062],[rr+.002,ry-.054],[rr-.011,ry-.031],[rr-.02,ry-.028]],n,{r:-1});
  drehen('kunststoff','y',[0,ry-.02,rz],[[rr-.028,ry-.035],[rr-.03,ry-.029],[rr-.05,ry-.027],[.2,ry-.022],[.001,ry-.02]],n,{r:-1});kasten('dunkel',-.18,.18,ry-.03,.43,rz-.2,rz+.2,{f:.01});drehen('kunststoff','y',[0,ry,rz],[[rr-.02,-.02],[.001,-.02]],n)}
 kasten('kunststoff',.7,.895,.345,.44,.725,.865,{f:.01,sp:1});kasten('rot',.71,.885,.335,.37,.795,.855,{f:.008,sp:1});kasten('rot',.71,.805,.335,.37,.735,.79,{f:.008,sp:1});kasten('klar',.812,.885,.335,.37,.735,.79,{f:.008,sp:1});
 blech('lack','z',[[-.93,.5],[-.93,.36],[-.88,.31],[.88,.31],[.93,.36],[.93,.5]],.47,.67,{f:.016});kasten('kunststoff',-.6,.6,.3,.34,.42,.52,{f:.01});kasten('rot',.7,.9,.3,.32,.6,.63,{f:.004,sp:1});
 kasten('kunststoff',-.165,.165,.296,.32,.525,.665,{f:.004});kasten('schild',-.15,.15,.29,.3,.53,.66,{f:.002});
 blech('lack','x',[[.86,1.9],[.55,1.935],[.4,1.976],[.385,1.962],[.44,1.9],[.55,1.875]],-.7,.7,{f:.008});
 kasten('rot',-.18,.18,.40,.42,1.895,1.915,{f:.004});
 /* --- Leuchtbalken auf dem Dach --- */
 for(const x of [.19,.45]){kasten('kunststoff',x-.115,x+.115,2.9,3.0,1.885,1.94,{f:.01,sp:1});kasten('licht',x-.1,x+.1,2.99,3.004,1.895,1.93,{f:.004,sp:1})}
 for(const y of F.rad)rad(y,r,F.hb-.012,.285,{F:felge,rf:.74})}
export const BAU={fz_mb_g:gKlasse};
