// mod:abteilplan – Keller- und Estrichabteile 1:50 (Christian 25.12.2026, Vorlage Büro «Estrichabteile»: Grundriss mit Massen, Ansicht vom Gang).
// Je Geschoss ein Blatt, nur wenn Abteile gezeichnet sind (Bibliothek «Kellerabteile (Lattenwände)»). Lattung, Pfosten, Türhöhe, Schloss und
// Zuteilung zu den Wohnungen stehen nicht im Modell: rot «offen», nicht gezeichnet.
const C=window.CAD,Z=C.z20,DP=C.detailplan,PA=C.planart,Y=C.SYMB,{box,kz}=PA,{li,po,re,da,tx,m,rot,zt}=Z,kette=C.detailplan.kette,FA=C.FA;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),nrm=a=>mul(a,1/(len(a)||1));
const alle=()=>(C.M.symb||[]).filter(e=>e.s==='kellerabteil'&&!e.ab&&e.ph!=='b'&&C.lvOf(e.lv)),geschosse=()=>C.M.levels.filter(l=>alle().some(e=>e.lv===l.id)),buch=i=>String.fromCharCode(65+i);
// ein Block: Abteile von links nach rechts beim Blick vom Gang
function block(e,ab){const f=Y.symXf(e),[w,d]=Y.symSize(e),n=Math.max(1,Math.round(+e.n||3)),hin=nrm(sub(f([0,0]),f([0,1]))),r=[hin[1],-hin[0]],sp=dot(sub(f([1,0]),f([0,0])),r)<0,b=w/n,x=v=>sp?w-v:v,ts=Math.min(.8,b-.16);
 const T=Array.from({length:n},(_,i)=>{const a=x(b*i+.08),c=x(b*i+.08+ts);return[Math.min(a,c),Math.max(a,c)]}).sort((p,q)=>p[0]-q[0]);return{e,f,w,d,n,b,hin,r,sp,x,ts,T,h:+e.h||2.2,ab}}
function lage(E){const lv=C.M.levels.find(l=>l.id===E.el);if(!lv)return null;C.joints();let ab=0;const B=alle().filter(e=>e.lv===lv.id).map(e=>{const q=block(e,ab);ab+=q.n;return q});if(!B.length)return null;const g=B.reduce((a,b)=>b.w>a.w+.01?b:a);
 let a=-Math.atan2(g.r[1],g.r[0]);const P=B.flatMap(q=>[[0,0],[q.w,0],[q.w,q.d],[0,q.d]].map(p=>rot(q.f(p),a))),K=[0,1].map(i=>[Math.min(...P.map(p=>p[i])),Math.max(...P.map(p=>p[i]))]),mi=K.map(k=>(k[0]+k[1])/2);return{E,lv,B,a,K:K.map((k,i)=>[k[0]-mi[i],k[1]-mi[i]]),L:p=>sub(rot(p,a),mi),r:{lv:lv.id},anz:ab}}
function zGrund(X,greif){const [kx,ky]=X.K,R=1.5,HB=box(kx[0]-R,kx[1]+R,ky[0]-R,ky[1]+R);let q=DP.grund({r:X.r,L:X.L},HB);const V=[];
 X.B.forEach((b,j)=>{const P=(x,y)=>X.L(b.f([x,y])),u=rot(b.r,X.a),hi=rot(b.hin,X.a),l=P(b.x(0),0),vor=mul(hi,-1);q+=po([[0,0],[b.w,0],[b.w,b.d],[0,b.d]].map(p=>P(...p)),'none',.35);
  for(let i=1;i<b.n;i++)q+=li([P(b.b*i,0),P(b.b*i,b.d)],.35);
  for(let i=0;i<b.n;i++){const x=b.b*i+.08,k=b.sp?b.n-1-i:i;q+=li([P(x,b.d),P(x,b.d+b.ts)],.35)+li(Array.from({length:13},(_,s)=>P(x+b.ts*Math.sin(s*Math.PI/24),b.d+b.ts*Math.cos(s*Math.PI/24))),.13)+tx(P(b.b*(i+.5),b.d/2),String(b.ab+k+1),4,' text-anchor="middle" font-weight="700"',0,-.6)+tx(P(b.b*(i+.5),b.d/2),(b.b*b.d).toFixed(1)+' m²',Math.min(zt(),b.b/m(1)/4.4),' text-anchor="middle"',0,4)}
  q+=greif(b.e.id,[[0,0],[b.w,0],[b.w,b.d],[0,b.d]].map(p=>P(...p)));
  // Breiten auf der Rückseite, Tiefe seitlich; ausserhalb des Ausschnitts, je Richtung eine eigene Reihe
  const E=(n,w)=>Math.max(...[[HB[1].c,HB[3].c],[HB[0].c,HB[3].c],[HB[0].c,HB[2].c],[HB[1].c,HB[2].c]].map(([a,c],i)=>[[-a,-c],[a,-c],[a,c],[-a,c]][i]).map(p=>dot(p,n)))+m(w),reihe=n=>{const c=V.filter(v=>dot(v,n)>.9).length;V.push(n);return 7+c*(2*zt()+10)},a0=dot(l,u),h1=reihe(hi);
  q+=kette(mul(hi,E(hi,h1)),u,Array.from({length:b.n+1},(_,i)=>a0+i*b.b))+(b.n>1?kette(mul(hi,E(hi,h1+zt()+5)),u,[a0,a0+b.w]):'');const rs=reihe(u),y0=dot(l,vor);q+=kette(mul(u,E(u,rs)),vor,[y0,y0+b.d]);
  q+=PA.zeiger(add(add(l,mul(u,b.w*.25)),mul(vor,b.d+1.15)),hi,buch(j))});return q}
function zAnsicht(X,j,greif){const b=X.B[j];if(!b)return'';const hh=X.lv.h-FA-(+X.lv.db||.28),h=b.h;let q=li([[-.4,0],[b.w+.4,0]],.35)+li([[-.4,hh],[b.w+.4,hh]],.35)+po(re(0,b.w,0,h),'#fff',.35);for(let i=1;i<b.n;i++)q+=li([[i*b.b,0],[i*b.b,h]],.25);
 const tb=(X.E.txt||{}).th,th=tb?parseFloat(String(tb).replace(',','.'))/100:0,to=th>1.5&&th<=h?th:h;b.T.forEach(([a,c],i)=>{q+=li([[a,0],[a,to],[c,to],[c,0]],.25);q+=tx([(a+c)/2,h*.6],String(b.ab+i+1),4,' text-anchor="middle" font-weight="700"');if(!tb)q+=tx([(a+c)/2,h*.6],'Höhe offen',Math.min(zt(),b.ts/m(1)/5),' text-anchor="middle" fill="#d00000"',0,5)});
 q+=greif(b.e.id,re(0,b.w,0,h));const y=-m(7);q+=kette([0,y],[1,0],[0,...b.T.flat(),b.w])+kette([0,y-m(zt()+5)],[1,0],Array.from({length:b.n+1},(_,i)=>i*b.b));
 return q+kette([b.w+.4+m(7),0],[0,1],[0,h,hh])+Z.kote(-.4-m(8),0,{t:kz(X.lv.z)})+Z.kote(-.4-m(8),hh,{voll:1,t:kz(X.lv.z+hh)})}
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Keine Abteile mehr in diesem Geschoss.'];const A=blk('Abteile'),F=[...new Set(X.B.map(b=>(b.b*b.d).toFixed(1)))],N=[],hh=X.lv.h-FA-(+X.lv.db||.28);
 z(A,'anz','Anzahl, Fläche je Abteil',X.anz+' Abteile, '+F.join(' / ')+' m²');z(A,'hoe','Höhe der Wände',[...new Set(X.B.map(b=>C.fm(b.h)))].join(' / ')+' m, Raumhöhe '+C.fm(hh)+' m');z(A,'zu','Zuteilung Wohnungen','');const B=blk('Ausführung');z(B,'la','Lattung, Abstand','');z(B,'pf','Pfosten, Befestigung','');z(B,'th','Türhöhe cm','');z(B,'sc','Schloss, Schliessung','');z(B,'el','Licht, Steckdose','');
 if(X.B.some(b=>b.h>hh+.005))N.push('!Wände höher als der Raum.');if(X.B.some(b=>b.ts<.795))N.push('!Tür schmaler als 80 cm: Abteile verbreitern.');N.push('Türen gehen gegen den Gang auf. Höhen ab OK fertig Boden.','!Masse vor Ort kontrollieren.');return N}
C.planart({t:'b',k:'ap',sc:'1:50',lage,name:E=>'Abteile '+(C.lvOf(E.el)||{name:''}).name,bauteil:X=>({id:X.B[0].e.id,lv:X.lv.id}),ansichten:X=>[['G','Grundriss',50],...X.B.map((b,i)=>[buch(i),'Ansicht '+buch(i)+' vom Gang',50])],
 zeichne:(X,v,greif)=>v==='G'?zGrund(X,greif):zAnsicht(X,v.charCodeAt(0)-65,greif),L:()=>geschosse().map(l=>['b',l.id]),n:['Abteilplan','Abteilpläne'],leer:'Keine Abteile gezeichnet: Bibliothek › Kellerabteile (Lattenwände).',angaben,
 link:['ab','+ Keller- und Estrichabteile 1:50','Keller- und Estrichabteile 1:50: Grundriss mit Nummern, Flächen und Massen, Ansicht vom Gang. Nochmals klicken führt den Plan nach.',()=>alle().length>0]});
/* ---------- Abteile bis an die Wände (Christian 26.12.2026: «Kellerräume bis an die Aussenwände») ---------- */
// Freies Mass ab der Reihe bis zur nächsten Wand: links, rechts, hinten. Steht im Zwischenraum eine Tür oder ein anderes Bauteil, bleibt er frei (null).
const wandP=w=>{const I=C.infC.get(w.id)||C.info(w),n=I.d.length-1;return[[0,I.d[0]],[I.L,I.d[0]],[I.L,I.d[n]],[0,I.d[n]]].map(p=>C.pt(I,p[0],p[1]))};
const strahl=(P,o,d)=>{let b=Infinity;for(let i=0;i<P.length;i++){const p=P[i],q=sub(P[(i+1)%P.length],p),k=d[0]*q[1]-d[1]*q[0];if(Math.abs(k)<1e-9)continue;const v=sub(p,o),t=(v[0]*q[1]-v[1]*q[0])/k,s=(v[0]*d[1]-v[1]*d[0])/k;if(t>-.02&&s>=-1e-6&&s<=1+1e-6)b=Math.min(b,t)}return b};
function luecken(e){C.joints();const f=Y.symXf(e),[w,d]=Y.symSize(e),o=f([0,0]),ux=nrm(sub(f([1,0]),o)),uy=nrm(sub(f([0,1]),o)),WP=C.M.walls.filter(q=>q.lv===e.lv&&!q.ab).map(wandP),l2=p=>[dot(sub(p,o),ux),dot(sub(p,o),uy)];
 const frei=(P,r)=>Math.min(...P.map(p=>Math.min(...WP.map(q=>strahl(q,f(p),r))))),V=[.06,.5,.94];
 const L={l:frei(V.map(v=>[0,d*v]),mul(ux,-1)),r:frei(V.map(v=>[w,d*v]),ux),h:frei([.04,.25,.5,.75,.96].map(v=>[w*v,0]),mul(uy,-1))};
 // Was im Weg steht: Türen (mit 90 cm Platz davor), Treppen, andere Bauteile
 const T=C.M.open.filter(q=>q.kind==='tuer'&&!q.ab).flatMap(q=>{const wa=C.M.walls.find(x=>x.id===q.wall);if(!wa||wa.lv!==e.lv)return[];const I=C.infC.get(wa.id)||C.info(wa),n=I.d.length-1;return[-.45,0,.45].flatMap(a=>[I.d[0],I.d[n]].map(z=>l2(C.pt(I,q.t+a*q.w,z))))}),
  B=C.M.symb.filter(q=>q!==e&&q.lv===e.lv&&!q.ab&&q.p).flatMap(q=>{const g=Y.symXf(q),[a,b]=Y.symSize(q);return[[a/2,b/2],[0,0],[a,0],[a,b],[0,b]].map(p=>l2(g(p)))}).concat((C.M.stairs||[]).filter(q=>q.lv===e.lv&&!q.ab&&q.a&&q.b).flatMap(q=>[0,.25,.5,.75,1].map(t=>l2(add(q.a,mul(sub(q.b,q.a),t))))));
 const zu=(x0,x1,y0,y1)=>T.some(p=>p[0]>x0-.1&&p[0]<x1+.1&&p[1]>y0-.1&&p[1]<y1+.1)||B.some(p=>p[0]>x0+.02&&p[0]<x1-.02&&p[1]>y0+.02&&p[1]<y1-.02),ok=(g,...R)=>g>.02&&g<8&&!zu(...R)?g:null;
 return{l:ok(L.l,-L.l,0,0,d),r:ok(L.r,w,w+L.r,0,d),h:L.h<=.6?ok(L.h,0,w,-L.h,0):null}}
// Reihe bis an die Wände verlängern. klein: nur Zwischenräume unter einer Abteilbreite (beim Zeichnen), die Anzahl bleibt; sonst kommen Abteile dazu, wenn es für sie reicht
function fuellen(e,klein){const g=luecken(e),[w,d]=Y.symSize(e),n=Math.max(1,Math.round(+e.n||3)),b=w/n,nimm=v=>v!=null&&(!klein||v<b)?v:0,l=nimm(g.l),r=nimm(g.r),h=nimm(g.h);if(l+r+h<.02)return null;
 const f=Y.symXf(e),W=w+l+r,m=klein?n:Math.max(n,Math.round(W/b+.1)),r5=v=>Math.round(v*1e5)/1e5,p=f([(w+r-l)/2,(d-h)/2]);e.n=m;e.rb=r5(W/m);if(h)e.d=r5(d+h);e.p=p.map(r5);return{n0:n,n:m,b:e.rb}}
C.aussen.AU.kellerabteil.nach=e=>{const q=fuellen(e,1);return q?' Bis an die Wände gezogen, '+C.fm(q.b)+' m je Abteil.':''};
C.HOOKS.checks.push(()=>alle().map(e=>{const g=luecken(e),t=[['l','seitlich'],['r','seitlich'],['h','hinten']].filter(([k])=>g[k]!=null).map(([k,n])=>n+' '+Math.round(g[k]*100)+' cm');return t.length?['i','Abteile gehen nicht bis an die Wand: '+t.join(', ')+' frei.',e.id,'Restfläche gehört zu den Abteilen']:null}).filter(Boolean));
if(C.hgFix)C.hgFix.push([/^Abteile gehen nicht bis an die Wand/,'Bis an die Wände ziehen',c=>{const e=C.findAny(c[2]);if(!e)return null;const q=fuellen(e);return q?q.n+' Abteile bis an die Wände, '+C.fm(q.b)+' m breit'+(q.n>q.n0?' ('+(q.n-q.n0)+' dazugekommen)':'')+'.':'Kein Platz bis zur Wand.'}]);
C.abteilplan={alle,block,luecken,fuellen};
