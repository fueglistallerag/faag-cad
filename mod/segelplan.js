// mod:segelplan – Sonnensegelplan 1:50 (Christian 25.12.2026, Vorlage Büro «Sonnensegel»: Grundriss mit Segelfläche und Abständen der Masten, Ansicht
// mit Höhen). Je Segel ein Blatt, nur wenn eines gezeichnet ist. Masten und Tuch kommen aus mod/sonnenschutz.js; Fundamente, Tuch und Beschläge: «offen».
const C=window.CAD,Z=C.z20,DP=C.detailplan,PA=C.planart,{box,kz,cm}=PA,{li,po,re,da,tx,m,rot,zt}=Z,kette=DP.kette,mn=Math.min,mx=Math.max;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const alle=()=>(C.M&&C.M.symb||[]).filter(e=>e.s==='sonnensegel'&&e.p&&!e.weg&&!e.ab&&e.ph!=='b'&&C.lvOf(e.lv)),TIEF=.8;// zwei Ecken 80 cm tiefer (mod/sonnenschutz.js)
// Bild gleich gerichtet wie das Segel, 0/0 = Mitte
function lage(E){const e=alle().find(q=>q.id===E.el);if(!e)return null;C.joints();const X=C.SYMB.symXf(e),[w,d]=C.SYMB.symSize(e),p0=X([w/2,d/2]),r=mul(sub(X([w,d/2]),X([0,d/2])),1/w),a=-Math.atan2(r[1],r[0]),L=p=>rot(sub(p,p0),a),lv=C.lvOf(e.lv),bo=C.aussen.boden(e),zb=bo(w/2,d/2),h=+e.h||C.aussen.AU.sonnensegel.h[0],f=C.sonne.segelP(w,d,zb+h),N=24;
 const M=C.sonne.eck(w,d).map((q,i)=>({p:L(X(q)),z:zb+h-(i%2?TIEF:0),b:bo(...q),n:i+1})),rand=C.sonne.segelKante(e).map((K,i)=>i<2?K:K.slice().reverse()).flat().map(q=>[...L(X([q[0],q[1]])),q[2]]);let A3=0;
 const kr=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2};
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a_=f(i/N,j/N),b=f((i+1)/N,j/N),c=f((i+1)/N,(j+1)/N),q=f(i/N,(j+1)/N);A3+=kr(a_,b,c)+kr(a_,c,q)}
 return{E,e,w,d,p0,r,a,L,lv,M,rand,A3,A2:Math.abs(C.polyArea(rand.map(q=>[q[0],q[1]]))),zb,h}}
// nächste Wand in Richtung u ab p (Bildsystem), höchstens 8 m
function wandAb(X,p,u){let b=8;for(const w of C.M.walls)if(w.lv===X.lv.id&&!w.ab)C.wallPieces(w,(i,P)=>{const Q=P.map(X.L);Q.forEach((a,k)=>{const c=Q[(k+1)%Q.length],s=sub(c,a),n=u[0]*s[1]-u[1]*s[0];if(Math.abs(n)<1e-9)return;const v=sub(a,p),t=(v[0]*s[1]-v[1]*s[0])/n,q=(v[0]*u[1]-v[1]*u[0])/n;if(t>.02&&t<b&&q>=0&&q<=1)b=t})});return b<8?b:null}
function zGrund(X,greif){const {e,M}=X,xs=M.map(q=>q.p[0]),ys=M.map(q=>q.p[1]),x0=mn(...xs),x1=mx(...xs),y0=mn(...ys),y1=mx(...ys),W={};
 // Abstand zum Haus: je Richtung der kleinste ab einem Mast
 for(const [k,u,F] of [['o',[0,1],q=>q[1]>y1-.01],['u',[0,-1],q=>q[1]<y0+.01],['l',[-1,0],q=>q[0]<x0+.01],['r',[1,0],q=>q[0]>x1-.01]]){const t=M.filter(q=>F(q.p)).map(q=>({q,t:wandAb(X,q.p,u)})).filter(q=>q.t!=null).sort((a,b)=>a.t-b.t)[0];if(t)W[k]={...t,u}}
 const g=k=>W[k]?mn(W[k].t+.6,5):.8,HB=box(x0-g('l'),x1+g('r'),y0-g('u'),y1+g('o'));let q=DP.grund({r:{lv:X.lv.id},L:X.L},HB);
 q+=po(X.rand.map(p=>[p[0],p[1]]),'#d00000',.25,' fill-opacity=".12"')+greif(e.id,re(x0,x1,y0,y1));for(const c of M)q+=po(Array.from({length:16},(_,i)=>[c.p[0]+.045*Math.cos(i*Math.PI/8),c.p[1]+.045*Math.sin(i*Math.PI/8)]),'#111',.18)+tx(c.p,'M'+c.n,3,' font-weight="700"',c.p[0]>0?-6:1.8,c.p[1]>0?5:-2);
 q+=tx([0,0],C.fm(X.A3)+' m²',3,' text-anchor="middle"');for(const k in W){const {q:c,t,u}=W[k];q+=u[0]?kette([0,c.p[1]],[1,0],[c.p[0],c.p[0]+u[0]*t].sort((a,b)=>a-b)):kette([c.p[0],0],[0,1],[c.p[1],c.p[1]+u[1]*t].sort((a,b)=>a-b))}
 return q+kette([0,-HB[3].c-m(7)],[1,0],[x0,x1])+kette([HB[0].c+m(7),0],[0,1],[y0,y1])+PA.zeiger([-X.w*.25,y0-m(6)],[0,1],'A')}
function zAnsicht(X,greif){const {e,M}=X,z0=X.lv.z,V=M.slice().sort((a,b)=>b.p[1]-a.p[1]),x0=mn(...M.map(q=>q.p[0])),x1=mx(...M.map(q=>q.p[0]));let q='';
 for(const c of V)q+=po(re(c.p[0]-.045,c.p[0]+.045,c.b-z0,c.z-z0+.1),'#fff',.25);q+=po(C.sonne.huelle(X.rand.map(p=>[p[0],p[2]-z0])),'#d00000',.25,' fill-opacity=".12"');
 q+=li([[x0-.5,X.zb-z0],[x1+.5,X.zb-z0]],.35)+greif(e.id,re(x0,x1,X.zb-z0,X.zb-z0+X.h));const v=M.filter(c=>c.p[1]<0).sort((a,b)=>a.p[0]-b.p[0]);
 if(v.length>1){const [a,b]=[v[0],v[v.length-1]];q+=kette([x0-.5-m(7),0],[0,1],[a.b-z0,a.z-z0])+kette([x1+.5+m(7),0],[0,1],[b.b-z0,b.z-z0])}
 for(const c of v)q+=tx([c.p[0],c.b-z0+.15],'M'+c.n,3,' font-weight="700"',1.5,0);return q+kette([0,X.zb-z0-m(8)],[1,0],[x0,x1])+Z.kote(x0-.5-m(20),X.zb-z0,{t:kz(X.zb)})}
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Sonnensegel nicht mehr im Modell.'];const A=blk('Sonnensegel'),N=[];z(A,'fl','Tuchfläche',C.fm(X.A3)+' m², im Grundriss '+C.fm(X.A2)+' m²');z(A,'ma','Masten',X.M.length+' Stück Ø 9 cm, Abstand '+C.fm(X.w-.1)+' × '+C.fm(X.d-.1)+' m');
 z(A,'ho','Befestigungshöhen ab Boden',X.M.map(c=>'M'+c.n+' '+C.fm(c.z-c.b)).join(', ')+' m');z(A,'or','Geschoss',X.lv.name);const B=blk('Ausführung');for(const [k,t] of [['tu','Tuch, Farbe'],['fa','Fabrikat'],['mp','Mastprofil, Neigung'],['fu','Fundamente, Befestigung'],['be','Beschläge, Spannung'],['ab','Abnehmbar, Aufrollung'],['wi','Zulässiger Wind']])z(B,k,t,'');
 N.push('!Masten, Fundamente und Zugkräfte nach Angabe des Segelmachers.','!Baubewilligung mit der Gemeinde klären.');return N}
C.planart({t:'q',k:'sg',sc:'1:50',lage,name:E=>{const L=alle(),i=L.findIndex(q=>q.id===E.el);return'Sonnensegel'+(L.length>1&&i>=0?' '+(i+1):'')},bauteil:X=>({id:X.e.id,lv:X.lv.id}),ansichten:()=>[['G','Grundriss',50],['A','Ansicht A',50]],
 zeichne:(X,v,g)=>v==='G'?zGrund(X,g):zAnsicht(X,g),L:()=>alle().map(e=>['q',e.id]),n:['Sonnensegelplan','Sonnensegelpläne'],leer:'Kein Sonnensegel gezeichnet: Bibliothek › Sonnensegel.',angaben,
 link:['so','+ Sonnensegel 1:50','Sonnensegelplan 1:50: je Segel Grundriss mit Fläche, Mastabständen und Abstand zum Haus, Ansicht mit Höhen. Nochmals klicken führt ihn nach.',()=>alle().length>0]});
C.segelplan={alle,lage};
