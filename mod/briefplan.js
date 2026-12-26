// mod:briefplan – Briefkastenanlage 1:20 (Christian 25.12.2026, Vorlage Büro «Briefkasten 7- und 1-fach»: Ansicht, Grundriss, Seite, Bedienhöhe
// höchstens 1.10 m nach SIA 500). Je Anlage ein Blatt, freistehend (M.ebk) oder eingelassen in der Wand; nur wenn eine gezeichnet ist.
const C=window.CAD,Z=C.z20,DP=C.detailplan,PA=C.planart,{box,kz,cm}=PA,{li,po,re,da,tx,m,rot,zt}=Z,kette=C.detailplan.kette,FA=C.FA;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],wandVon=o=>C.M.walls.find(w=>w.id===o.wall);
const frei=()=>(C.M.ebk||[]).filter(e=>!e.ab&&e.ph!=='b'&&C.lvOf(e.lv)),ein=()=>C.M.open.filter(o=>o.ea==='briefkasten'&&!o.ab&&o.ph!=='b'&&wandVon(o)&&!wandVon(o).ab),alle=()=>[...frei(),...ein()];
// x nach rechts beim Blick auf die Front, y nach hinten, 0/0 = Mitte der Front
function lage(E){const e=alle().find(q=>q.id===E.el);if(!e)return null;C.joints();const g=C.EA.bkG(e);let p0,hin,d,lv,w=null,uk;
 if(e.wall){w=wandVon(e);const I=C.infC.get(w.id)||C.info(w),n=I.d.length-1,sg=PA.aussen(w);p0=C.pt(I,e.t,I.d.reduce((p,d)=>d*sg>p*sg?d:p));hin=mul(I.n,-sg);d=Math.abs(I.d[n]-I.d[0]);lv=C.lvOf(w.lv);uk=+e.sill||0}
 else{const a=(+e.rot||0)*Math.PI/180;hin=[-Math.sin(a),Math.cos(a)];p0=sub(e.p,mul(hin,e.d/2));d=e.d;lv=C.lvOf(e.lv);uk=e.uk!=null?+e.uk:.9}
 const r=[hin[1],-hin[0]],a=-Math.atan2(r[1],r[0]),fw=(e.w-.04)/g.cols,fh=(e.h-.04)/g.rows;return{E,e,g,w,p0,hin,d,lv,uk,a,fw,fh,L:p=>rot(sub(p,p0),a),r:{lv:lv.id},her:e.her||null,bed:uk+.02+(g.rows-1)*fh}}
function zGrund(X,greif){const {e,d,g,fw}=X,b=e.w/2,HB=box(-b-.6,b+.6,-1.2,d+.5);let q=DP.grund({r:X.r,L:X.L},HB);if(!X.w){q+=po(re(-b,b,0,d),'#fff',.35);for(const s of [-1,1])q+=po(re(s*(b-.1)-.03,s*(b-.1)+.03,d/2-.03,d/2+.03),'none',.13,da())}
 if(!X.her)for(let i=1;i<g.cols;i++)q+=li([[-b+.02+i*fw,0],[-b+.02+i*fw,d]],.13);q+=li([[-b,0],[b,0]],.5)+greif(e.id,re(-b,b,0,d));
 return q+kette([0,d+.5+m(7)],[1,0],[-b,b])+kette([b+.6+m(7),0],[0,1],[0,d])+PA.zeiger([0,-.75],[0,1],'A')}
function zAnsicht(X,greif){const {e,g,uk,fw,fh}=X,b=e.w/2,ok=uk+e.h;let q=li([[-b-.4,0],[b+.4,0]],.35);
 if(!X.w)for(const s of [-1,1])q+=po(re(s*(b-.1)-.03,s*(b-.1)+.03,0,uk),'#fff',.25);q+=po(re(-b,b,uk,ok),'#fff',.35);let k=0;
 // Einwurfklappe, Ablagefach und Sonnerie wie im Modell (C.EA.bkTeile)
 if(!X.her)for(const t of C.EA.bkTeile(e.w,e.h,g).T){const x0=-b+t.x0,x1=-b+t.x1,z0=uk+t.z0,z1=uk+t.z1,kl=/schild|name|taste|sprech/.test(t.art);q+=po(re(x0,x1,z0,z1),t.art==='taste'||t.art==='sprech'?'#ddd':'#fff',kl?.1:.25);
  if(t.art==='ablage')q+=tx([(x0+x1)/2,(z0+z1)/2],String(t.k+1),zt(),' text-anchor="middle" dominant-baseline="central"');if(t.art==='sprech')for(let i=1;i<4;i++)q+=li([[x0+.01,z0+(z1-z0)*i/4],[x1-.01,z0+(z1-z0)*i/4]],.1);if(t.art==='platte'&&t.k===g.son)q+=tx([x0+.015,z1],'Sonnerie',zt()*.7,'',0,zt())}
 q+=greif(e.id,re(-b,b,uk,ok))+kette([0,-m(7)],[1,0],X.her?[-b,b]:[-b,...Array.from({length:g.cols+1},(_,i)=>-b+.02+i*fw),b])+(g.cols>1||!X.her?kette([0,-m(12+zt())],[1,0],[-b,b]):'');
 q+=kette([b+.4+m(7),0],[0,1],[0,uk,ok])+kette([b+.4+m(12+zt()),0],[0,1],[0,ok]);if(g.rows>1&&!X.her)q+=li([[-b-.35,X.bed],[-b,X.bed]],.18,da())+kette([-b-.25,0],[0,1],[0,X.bed]);
 return q+Z.kote(-b-.4-m(8),0,{t:kz(X.lv.z)})}
function zSeite(X,greif){const {e,d,uk}=X,ok=uk+e.h;let q='';
 if(X.w){const P=y=>add(X.p0,mul(X.hin,y)),D=Z.schnittdaten(P(-.6),P(d+.4)),v=c=>c-.6,cuts=D.cuts.map(c=>c.poly?{...c,poly:c.poly.map(p=>[v(p[0]),p[1]])}:c.pts?{...c,pts:c.pts.map(p=>[v(p[0]),p[1]])}:{...c,u0:c.u0-.6,u1:c.u1-.6});q+=DP.schnitt({cuts,items:[]},X.lv.z,box(-.6,d+.4,-FA-.1,ok+.5),0);q+=po(re(0,d,uk,ok),'none',.25)}
 else{q+=li([[-.4,0],[d+.4,0]],.35)+po(re(d/2-.03,d/2+.03,0,uk),'#fff',.25)+po(re(0,d,uk,ok),'#fff',.35)}
 return q+greif(e.id,re(0,d,uk,ok))+kette([0,ok+(X.w?.5:0)+m(7)],[1,0],[0,d])+kette([d+.4+m(7),0],[0,1],[0,uk,ok])}
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Briefkasten nicht mehr im Modell.'];const {e,g}=X,A=blk('Briefkastenanlage'),N=[];
 z(A,'fa','Fächer',X.her?X.her.name||'':g.n+(g.son!=null?' und Sonnerie':'')+' ('+g.cols+' × '+g.rows+')');if(!X.her)z(A,'kl','Je Fach','Einwurfklappe oben, Ablagefach darunter');z(A,'gr','Grösse B × H × T',cm(e.w)+' × '+cm(e.h)+' × '+cm(X.d)+' cm');z(A,'ho','UK / OK ab Boden',C.fm(X.uk)+' / '+C.fm(X.uk+e.h)+' m');if(!X.her)z(A,'be','Oberste Reihe ab',C.fm(X.bed)+' m');
 const B=blk('Ausführung');z(B,'fb','Fabrikat, Typ',X.her?X.her.name||'':'');z(B,'mat','Material, Farbe','');z(B,'so','Sonnerie, Gegensprechanlage',X.her?'':g.son!=null?g.n+' Tasten, eine je Fach'+(g.sprech?', mit Gegensprechanlage':''):e.son==='n'?'nicht an der Anlage':'');z(B,'sl','Schloss, Schliessung','');z(B,'be_','Beschriftung','');z(B,'fu',X.w?'Einbau, Dämmung dahinter':'Fundament, Befestigung','');z(B,'li','Beleuchtung','');
 if(!X.her&&X.bed>1.105&&(!C.sia500||C.sia500()))N.push('!Bedienhöhe der obersten Reihe über 1.10 m (SIA 500): tiefer setzen oder weniger Reihen.');N.push('Höhen ab OK fertig '+X.lv.name+', 0 = '+kz(X.lv.z)+'.','!Lage und Zugang mit der Post klären.');return N}
C.planart({t:'p',k:'bp',lage,name:E=>{const e=alle().find(q=>q.id===E.el);return'Briefkasten'+(e?' '+C.EA.bkG(e).n+'-fach':'')},bauteil:X=>({id:X.e.id,lv:X.lv.id}),ansichten:()=>[['G','Grundriss',20],['A','Ansicht A',20],['S',"Seite",20]],
 zeichne:(X,v,greif)=>v==='G'?zGrund(X,greif):v==='A'?zAnsicht(X,greif):zSeite(X,greif),L:()=>alle().map(e=>['p',e.id]),n:['Briefkastenplan','Briefkastenpläne'],leer:'Kein Briefkasten gezeichnet: Bibliothek › Briefkastenanlage.',angaben,
 b3:X=>{const b=X.e.w/2,q=(h=>[[-b-.7,-1.1],[b+.7,-1.1],[b+.7,h],[-b-.7,h]])(X.w?0:X.d+.3).map(p=>add(X.p0,rot(p,-X.a)));return{lv:X.lv.id,r:null,poly:q,az:Math.atan2(-X.hin[1],-X.hin[0])*180/Math.PI+30,z0:X.lv.z,z1:X.lv.z+X.uk+X.e.h+.5,flaechen:[],ohne:()=>false}},
 link:['bk','+ Briefkasten 1:20','Briefkastenplan 1:20: je Anlage Ansicht, Grundriss, Seite, Masse und Bedienhöhe. Nochmals klicken führt ihn nach.',()=>alle().length>0]});
C.briefplan={alle,lage};
