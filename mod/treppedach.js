// Treppenformen (Podesttreppe L/U, viertel-/halbgewendelt, Wendeltreppe) und Dachformen (Walm, Pult, Gauben, Dachgeschoss) – mod:treppedach
// Der Kern ruft über C.STX: Treppen-Grafik, -Geometrie, -Schnitt, Deckenaussparung; Dachgeometrie (roofGeo) und Nachbearbeitung Schnitt/Fassade.
const C=window.CAD,STX=C.STX;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const DEG=Math.PI/180,DB=.28;
const FORMS=[['gerade','Gerade'],['L','Podest L (viertel)'],['U','Podest U (halb)'],['v4','Viertelgewendelt'],['v2','Halbgewendelt'],['wendel','Wendeltreppe']];
const FNAME=Object.fromEntries(FORMS);
const TURN=f=>f==='L'||f==='U'||f==='v4'||f==='v2';
let CUR={form:'gerade',dr:'l'};// Werkzeug-Einstellung für neue Treppen

/* ================= Treppen: Geometrie ================= */
STX.on=st=>!!(st&&st.fx&&st.fx.form&&st.fx.form!=='gerade');
STX.fx0=()=>CUR.form==='gerade'?undefined:{form:CUR.form,dr:CUR.dr};
const fxOf=st=>st.fx&&st.fx.form?st.fx:{form:'gerade'};
// Strahl ab C in Richtung d bis zum Rand des Kastens bx (nur die angegebenen Seiten)
function rayBox(Cp,d,bx){let t=1e9;if(bx.xmax!=null&&d[0]>1e-9)t=Math.min(t,(bx.xmax-Cp[0])/d[0]);if(bx.xmin!=null&&d[0]<-1e-9)t=Math.min(t,(bx.xmin-Cp[0])/d[0]);
 if(bx.ymax!=null&&d[1]>1e-9)t=Math.min(t,(bx.ymax-Cp[1])/d[1]);if(bx.ymin!=null&&d[1]<-1e-9)t=Math.min(t,(bx.ymin-Cp[1])/d[1]);return add(Cp,mul(d,t))}
// Teilstücke im lokalen System (Lauf 1 in +x, Drehung nach links = +y)
function Str(p,d,L){const ln=[-d[1],d[0]];return{k:'s',len:Math.max(0,L),at:(s,h)=>{const c=add(p,mul(d,s));return{c,l:add(c,mul(ln,h)),r:add(c,mul(ln,-h)),d}},brk:()=>[]}}
function Trn(Cp,ri,rl,th0,th1,outer,podest,corners,inner){return{k:'t',podest,len:(th1-th0)*rl,th0,rl,// mod:treppe2 inner: Innenrand eckig (Treppenauge)
 at:s=>{const th=th0+s/rl,d=[Math.cos(th),Math.sin(th)];return{c:add(Cp,mul(d,rl)),l:inner?inner(d):add(Cp,mul(d,ri)),r:outer(d),d:[-d[1],d[0]]}},
 // Knickstellen des Aussenrands (Ecken des Kastens) als Laufposition
 brk:()=>(corners||[]).map(q=>{let th=Math.atan2(q[1]-Cp[1],q[0]-Cp[0]);while(th<th0-1e-9)th+=2*Math.PI;return(th-th0)*rl}).filter(s=>s>1e-6&&s<(th1-th0)*rl-1e-6),arc:true}}
const cache=new Map();
function shape(st){const lv=C.lvOf(st.lv)||{h:2.8,z:0},c=C.stairCalc(st),fx=fxOf(st),key=JSON.stringify([st.a,st.dir,st.w,st.g,lv.h,lv.z,fx,st.loch]);
 if(cache.has(key))return cache.get(key);if(cache.size>200)cache.clear();
 const n=c.n,r=c.r,g=c.g,w=st.w,h=w/2,f=fx.form,t=fx.dr==='r'?-1:1,e=Math.max(.02,fx.au??.20),u=st.dir,nv=[-u[1],u[0]];
 const a0=[...st.a],Wp=q=>add(add(a0,mul(u,q[0])),mul(nv,t*q[1]));// mod:treppe: Antritt festhalten (Cache wird über den Wert geteilt, z.B. nach Rückgängig)
 let P=[],ivs=null,n1=0;
 if(f==='L'||f==='U'){n1=Math.max(2,Math.min(n-2,Math.round(fx.n1||n/2)));const L1=(n1-1)*g,L2=(n-1-n1)*g;
  if(f==='L'){const Cp=[L1,h];P=[Str([0,0],[1,0],L1),Trn(Cp,0,h,-Math.PI/2,0,d=>rayBox(Cp,d,{ymin:-h,xmax:L1+w}),true,[[L1+w,-h]]),Str([L1+h,h],[0,1],L2)]}
  else{const Cp=[L1,h+e/2];P=[Str([0,0],[1,0],L1),Trn(Cp,0,e/2+h,-Math.PI/2,Math.PI/2,d=>rayBox(Cp,d,{ymin:-h,xmax:L1+w,ymax:h+e+w}),true,[[L1+w,-h],[L1+w,h+e+w]]),Str([L1,w+e],[-1,0],L2)]}
  ivs=[];for(let i=0;i<n1-1;i++)ivs.push([i*g,(i+1)*g]);const pa=L1,pb=L1+P[1].len;ivs.push([pa,pb]);for(let j=0;j<n-1-n1;j++)ivs.push([pb+j*g,pb+(j+1)*g])}
 else if(f==='v4'||f==='v2'){const ri=f==='v4'?Math.max(.05,fx.au??.12):e/2,rl=ri+h,A=(f==='v4'?Math.PI/2:Math.PI)*rl,Wt=(n-1)*g;
  n1=Math.max(0,Math.round(fx.n1!=null?fx.n1:Math.max(0,(Wt-A)/2/g)));let L1=Math.min(fx.l1!=null?Math.max(0,+fx.l1):n1*g,Math.max(0,Wt-A)),L2=Math.max(0,Wt-A-L1);// mod:treppe2 fx.l1: genaue Länge Lauf 1 (Treppe umdrehen)
  const Cp=[L1,h+ri],eck=!fx.rund,/* mod:treppe2 Innenecke/Treppenauge eckig (Standard), rund nur auf Wunsch */
   inV4=eck?d=>rayBox(Cp,d,{ymin:Cp[1]-ri,xmax:Cp[0]+ri}):null,inV2=eck?d=>rayBox(Cp,d,{ymin:Cp[1]-ri,xmax:Cp[0]+ri,ymax:Cp[1]+ri}):null;
  if(f==='v4')P=[Str([0,0],[1,0],L1),Trn(Cp,ri,rl,-Math.PI/2,0,d=>rayBox(Cp,d,{ymin:-h,xmax:Cp[0]+ri+w}),false,[[Cp[0]+ri+w,-h]].concat(eck?[[Cp[0]+ri,Cp[1]-ri]]:[]),inV4),Str([Cp[0]+rl,Cp[1]],[0,1],L2)];
  else P=[Str([0,0],[1,0],L1),Trn(Cp,ri,rl,-Math.PI/2,Math.PI/2,d=>rayBox(Cp,d,{ymin:-h,xmax:Cp[0]+ri+w,ymax:Cp[1]+ri+w}),false,[[Cp[0]+ri+w,-h],[Cp[0]+ri+w,Cp[1]+ri+w]].concat(eck?[[Cp[0]+ri,Cp[1]-ri],[Cp[0]+ri,Cp[1]+ri]]:[]),inV2),Str([L1,Cp[1]+rl],[-1,0],L2)]}
 else if(f==='wendel'){const r0=Math.max(.05,(fx.sp??.20)/2),rl=r0+h,R=r0+w,Cp=[0,rl],sw=(n-1)*g/rl;P=[Trn(Cp,r0,rl,-Math.PI/2,-Math.PI/2+sw,d=>add(Cp,mul(d,R)),false,[])];P[0].spindel={C:Cp,r0,R}}
 else P=[Str([0,0],[1,0],(n-1)*g)];
 const offs=[];let tot=0;for(const p of P){offs.push(tot);tot+=p.len}
 const piece=s=>{let i=P.length-1;while(i>0&&s<offs[i]-1e-9)i--;return i};
 const atL=s=>{s=Math.max(0,Math.min(tot,s));const i=piece(s);const q=P[i].at(s-offs[i],h);return q};
 const at=s=>{const q=atL(s),dd=[q.d[0],t*q.d[1]],dw=add(mul(u,dd[0]),mul(nv,dd[1]));return{c:Wp(q.c),l:Wp(q.l),r:Wp(q.r),d:dw}};
 if(!ivs){ivs=[];const gg=tot/(n-1);for(let i=0;i<n-1;i++)ivs.push([i*gg,(i+1)*gg])}
 // Stützstellen zwischen s0 und s1: Teilstückgrenzen, Ecken, Bögen
 const samp=(s0,s1)=>{let ss=[s0,s1];P.forEach((p,i)=>{const o=offs[i];[o,o+p.len].forEach(x=>{if(x>s0+1e-6&&x<s1-1e-6)ss.push(x)});p.brk().forEach(b=>{const x=o+b;if(x>s0+1e-6&&x<s1-1e-6)ss.push(x)});
   if(p.arc){const a0=Math.max(s0,o),a1=Math.min(s1,o+p.len),stp=6*DEG*p.rl;for(let x=a0+stp;x<a1-1e-6;x+=stp)ss.push(x)}});/* mod:detailplan U-Treppe: am Podest springt die Innenkante vom Lauf zur Mitte des Treppenauges, darum beide Seiten der Grenze (sonst schräge Innenkante) */if(f==='U'){const G2=offs.slice(1);for(const b of G2){const i=ss.findIndex(x=>Math.abs(x-b)<1e-6);if(i<0)continue;ss=ss.filter(x=>Math.abs(x-b)>=1e-6);if(b>s0+1e-6)ss.push(b-1e-5);if(b<s1-1e-6)ss.push(b+1e-5)}}
  return[...new Set(ss.map(x=>Math.round(x*1e6)/1e6))].sort((a,b)=>a-b)};
 const dedup=pts=>pts.filter((p,i)=>i===0||len(sub(p,pts[i-1]))>1e-5).filter((p,i,a)=>i<a.length-1||len(sub(p,a[0]))>1e-5);
 const band=(s0,s1)=>{const ss=samp(s0,s1),L=ss.map(s=>at(s).l),R=ss.map(s=>at(s).r).reverse();return dedup(L.concat(R))};
 const treads=ivs.map(([s0,s1],i)=>({i,s0,s1,poly:band(s0,s1),z:(i+1)*r,podest:(f==='L'||f==='U')&&i===n1-1}));
 const outline=band(0,tot),line=samp(0,tot).map(s=>at(s).c),edgeL=samp(0,tot).map(s=>[s,at(s).l]),edgeR=samp(0,tot).map(s=>[s,at(s).r]);
 // Höhe (über Antritt) einer Laufposition: Vorderkanten der Stufen linear verbunden, Podest flach
 const nos=[[0,r]];treads.forEach((T,k)=>{if(k)nos.push([T.s0,T.z]);if(T.podest)nos.push([T.s1-1e-4,T.z])});nos.push([tot,n*r]);
 const zAtS=s=>{for(let k=1;k<nos.length;k++)if(s<=nos[k][0]){const [a,za]=nos[k-1],[b,zb]=nos[k];return za+(zb-za)*(b>a?(s-a)/(b-a):1)}return n*r};
 const cut=Math.min(n-2,Math.max(1,Math.ceil(1.2/r)-1)),sCut=(treads[cut].s0+treads[cut].s1)/2;
 const G={n,r,g,w,h,f,t,P,tot,at,treads,outline,line,edgeL,edgeR,zAtS,cut,sCut,spindel:P[0].spindel?{C:Wp(P[0].spindel.C),r0:P[0].spindel.r0,R:P[0].spindel.R}:null,n1};
 cache.set(key,G);return G}
STX.shape=shape;
// Ersatz für stairGeo bei Sonderformen (Kern: Aussparung, DXF, Auswahl)
STX.geo=st=>{const G=shape(st),c=C.stairCalc(st);return{c:{...c,L:G.tot},u:st.dir,n:[-st.dir[1],st.dir[0]],h:G.h,P:(s,d)=>{const q=G.at(s);return add(q.c,mul([-q.d[1],q.d[0]],d))},poly:G.outline}};
// Deckenaussparung: ab Stufe st.loch (1 = ganze Treppe), je Teilstück ein Rechteck
STX.holes=st=>{const G=shape(st),k0=Math.max(0,Math.min(G.treads.length-1,(+st.loch||1)-1)),grp=new Map();
 const offs=[];let t=0;for(const p of G.P){offs.push(t);t+=p.len}
 for(const T of G.treads.slice(k0)){const m=(T.s0+T.s1)/2;let i=G.P.length-1;while(i>0&&m<offs[i])i--;if(G.f==='wendel')i=0;if(!grp.has(i))grp.set(i,[]);grp.get(i).push(...T.poly)}
 return[...grp.values()].map(ps=>{if(STX.holeBox)return STX.holeBox(ps,st);/* mod:treppe3 Loch = Umriss des Laufs (.poly) */const xs=ps.map(q=>q[0]),ys=ps.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})};

/* ================= Treppen: Grundriss (SIA 400) ================= */
const S2=p=>C.W2S(p).map(v=>v.toFixed(1)).join(',');
const PLn=pts=>pts.map(S2).join(' ');
STX.svg=(st,isS,above)=>{const G=shape(st),T=C.T,lw=C.lw,col=isS?'#0a84ff':'#111',gc=above?'#5a6472':col,da=`${T(1.2)} ${T(.8)}`;let s='';
 const pl=(pts,wd,dash,c=gc)=>pts.length>1?`<polyline points="${PLn(pts)}" fill="none" stroke="${c}" stroke-width="${wd}"${dash?` stroke-dasharray="${da}"`:''} stroke-linejoin="round"/>`:'';
 const part=(arr,a,b)=>arr.filter(([x])=>x>=a-1e-6&&x<=b+1e-6).map(q=>q[1]);
 const sC=G.sCut,edge=(E,a,b)=>{const q=part(E,a,b),A=G.at(a),B=G.at(b);return[]};
 // Lage auf Kante bei Laufposition s
 const eL=s=>G.at(s).l,eR=s=>G.at(s).r;
 const seg=(E,side,a,b)=>{const pts=part(E,a,b);pts.unshift(side(a));pts.push(side(b));return pts};
 if(!above){
  s+=`<polygon data-id="${st.id||''}" points="${PLn(G.outline)}" fill="${isS?'#dbeafe':'#fff'}" stroke="none"/>`;
  // Stufen: unter der Schnittebene voll, darüber gestrichelt
  G.treads.forEach((Tq,k)=>{if(k===0)s+=pl([eL(0),eR(0)],lw(.25));const vis=Tq.s1<=sC+1e-6;s+=pl([eL(Tq.s1),eR(Tq.s1)],vis?lw(.18):lw(.13),!vis&&Tq.s0>=sC-1e-6)});
  // Wangen/Lauf-Rand
  for(const [E,side] of [[G.edgeL,eL],[G.edgeR,eR]]){s+=pl(seg(E,side,0,sC),lw(.35));s+=pl(seg(E,side,sC,G.tot),lw(.18),true)}
  s+=pl([eL(G.tot),eR(G.tot)],lw(.18),true);
  if(G.spindel){const c=C.W2S(G.spindel.C),rr=G.spindel.r0*C.pv.s;s+=`<circle cx="${c[0]}" cy="${c[1]}" r="${rr}" fill="#fff" stroke="${col}" stroke-width="${lw(.35)}"/>`}
  // Schnittlinie (Bruchlinie) schräg über den Lauf
  {const a=G.at(sC-.12),b=G.at(sC+.12),A=a.l,B=b.r,m=mul(add(A,B),.5),dv=nrm(sub(B,A)),nn=[-dv[1],dv[0]],k=Math.min(.08,len(sub(B,A))*.08);
   const z=[A,add(add(m,mul(dv,-k)),mul(nn,0)),add(add(m,mul(dv,-k*.3)),mul(nn,k)),add(add(m,mul(dv,k*.3)),mul(nn,-k)),add(m,mul(dv,k)),B];s+=`<polyline points="${PLn(z)}" fill="none" stroke="${col}" stroke-width="${lw(.25)}"/>`}
 }else{
  // oberes Geschoss: sichtbarer Teil ab Schnittebene, Rand des Treppenlochs
  G.treads.forEach(Tq=>{if(Tq.s1>sC)s+=pl([eL(Tq.s1),eR(Tq.s1)],lw(.13))});
  for(const [E,side] of [[G.edgeL,eL],[G.edgeR,eR]])s+=pl(seg(E,side,sC,G.tot),lw(.18));
  {const a=G.at(sC-.12),b=G.at(sC+.12);s+=pl([a.l,b.r],lw(.18))}
  s+=STX.holeSvg?STX.holeSvg(STX.holes(st),lw(.35),'#111'):holeOutline(STX.holes(st),lw(.35),'#111');// mod:treppe3
 }
 // Lauflinie mit Pfeil, Kreis am Antritt
 {const L0=G.line.length?G.line:[G.at(0).c],pts=[];for(let k=0;k<=60;k++){const x=G.tot*k/60;pts.push([x,G.at(x).c])}
  const a=above?sC:0,low=part(pts,a,Math.min(sC,G.tot)),high=part(pts,Math.max(a,sC),G.tot-.08);
  if(!above&&low.length>1)s+=pl(low,lw(.18),false,col);if(high.length>1)s+=pl(high,lw(.18),!above,above?gc:col);
  const end=G.at(G.tot-.06),pE=C.W2S(end.c),dd=C.W2S(add(end.c,end.d)),ux=nrm(sub(dd,pE)),ar=Math.max(5,T(1.6));
  const q=[pE[0]-ux[0]*ar*1.7-ux[1]*ar*.6,pE[1]-ux[1]*ar*1.7+ux[0]*ar*.6],q2=[pE[0]-ux[0]*ar*1.7+ux[1]*ar*.6,pE[1]-ux[1]*ar*1.7-ux[0]*ar*.6];
  s+=`<polygon points="${pE[0]},${pE[1]} ${q[0]},${q[1]} ${q2[0]},${q2[1]}" fill="${above?gc:col}"/>`;
  if(!above){const c0=C.W2S(G.at(.1).c);s+=`<circle cx="${c0[0]}" cy="${c0[1]}" r="${Math.max(2.5,T(.9))}" fill="none" stroke="${col}" stroke-width="${lw(.18)}"/>`}}
 // Handlauf (alle Formen)
 if(!above)for(const [k,side,E] of [['l',1,G.edgeL],['r',-1,G.edgeR]])if(st.hl&&st.hl[k]){const off=s0=>{const q=G.at(s0),p=k==='l'?q.l:q.r;return add(p,mul(nrm(sub(q.c,p)),.05))};
  const ss=E.map(([x])=>x),lo=[0,...ss.filter(x=>x<sC),sC].map(off),hi=[sC,...ss.filter(x=>x>sC),G.tot].map(off);s+=pl(lo,lw(.35),false,col)+pl(hi,lw(.18),true,col);const e0=C.W2S(off(0));s+=`<circle cx="${e0[0]}" cy="${e0[1]}" r="${Math.max(1.5,T(.5))}" fill="${col}"/>`}
 // Stufennummern auf der Lauflinie
 const fs=Math.max(T(1.7),3.5);if(T(1.7)>=2.5)G.treads.forEach((Tq,k)=>{if(above&&Tq.s1<=sC)return;const m=G.at((Tq.s0+Tq.s1)/2),p=add(m.c,mul(sub(m.r,m.c),Tq.podest?0:.45));const q=C.W2S(p);
  s+=`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" font-family="${C.FONT}" fill="${above?gc:isS?'#0a84ff':'#333'}" pointer-events="none">${k+1}</text>`});
 if(!above&&C.pv.s>25){const c=C.stairCalc(st),m=G.at(Math.min(G.tot*.25,G.sCut*.5)),p=C.W2S(add(m.c,mul(sub(m.l,m.c),.5)));s+=`<text x="${p[0]}" y="${p[1]}" text-anchor="middle" dominant-baseline="middle" font-size="${Math.max(8,T(1.7))}" font-family="${C.FONT}" fill="${isS?'#0a84ff':'#555'}" pointer-events="none">${c.n} × ${(c.r*100).toFixed(1)} / ${(c.g*100).toFixed(1)}</text>`}
 return above?s:`<g data-id="${st.id||''}">${s}</g>`};
// Umriss der Vereinigung von Rechtecken (ohne innere Linien)
function holeOutline(R,wd,col){if(!R.length)return'';const xs=[...new Set(R.flatMap(r=>[r[0],r[2]]).map(v=>Math.round(v*1e4)/1e4))].sort((a,b)=>a-b),ys=[...new Set(R.flatMap(r=>[r[1],r[3]]).map(v=>Math.round(v*1e4)/1e4))].sort((a,b)=>a-b);
 const F=(i,j)=>{if(i<0||j<0||i>=xs.length-1||j>=ys.length-1)return false;const cx=(xs[i]+xs[i+1])/2,cy=(ys[j]+ys[j+1])/2;return R.some(r=>cx>r[0]&&cx<r[2]&&cy>r[1]&&cy<r[3])};let d='';
 const L=(a,b)=>{const p=C.W2S(a),q=C.W2S(b);d+=`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`};
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){if(!F(i,j))continue;if(!F(i-1,j))L([xs[i],ys[j]],[xs[i],ys[j+1]]);if(!F(i+1,j))L([xs[i+1],ys[j]],[xs[i+1],ys[j+1]]);if(!F(i,j-1))L([xs[i],ys[j]],[xs[i+1],ys[j]]);if(!F(i,j+1))L([xs[i],ys[j+1]],[xs[i+1],ys[j+1]])}
 return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linecap="square" pointer-events="none"/>`}

/* ================= Treppen: Schnitt ================= */
STX.elev=(st,{E,U,Dp,ivCut,items,cuts,z0,slabT})=>{const G=shape(st),r=G.r,cutT=[];
 for(const Tq of G.treads){const ds=Tq.poly.map(Dp),z=z0+Tq.z;
  if(E.cut&&Math.min(...ds)<0&&Math.max(...ds)>0){const iv=ivCut(Tq.poly);if(iv)cutT.push({...Tq,iv,zz:z});continue}
  if(E.cut&&Math.max(...ds)<=0)continue;const us=Tq.poly.map(U),u0=Math.min(...us),u1=Math.max(...us);if(u1-u0<.01)continue;
  items.push({t:'p',d:Math.min(...ds),pts:[[u0,z-r],[u1,z-r],[u1,z],[u0,z]],u0,u1,fill:'#fff'})}
 // geschnittene Stufen: zusammenhängende Gruppen als Laufplatte
 const grps=[];for(const q of cutT){const l=grps[grps.length-1];if(l&&q.i===l[l.length-1].i+1)l.push(q);else grps.push([q])}
 for(const gp of grps){const fr=q=>{const a=U(G.at(q.s0).c),b=U(G.at(q.s1).c);return b>=a?1:-1},sg=fr(gp[0]),F=q=>sg>0?q.iv[0]:q.iv[1],Bk=q=>sg>0?q.iv[1]:q.iv[0];
  const pts=[[F(gp[0]),gp[0].zz-r]];for(const q of gp)pts.push([F(q),q.zz],[Bk(q),q.zz]);const L=gp[gp.length-1];
  // mod:detailplan Untersicht folgt dem Lauf (überall gleich starke Laufplatte), Podest waagrecht wie im 3D. Vorher eine Gerade
  // vom ersten zum letzten Tritt samt Podest: Lauf 1 wurde 37 cm, Lauf 2 unter 2 cm stark
  const V=.17,PD=r+.04,un=[],au=(u,z)=>{const n=un.length,a=un[n-2],b=un[n-1];if(b&&Math.abs(b[0]-u)<1e-6&&Math.abs(b[1]-z)<1e-6)return;if(a&&Math.abs((b[0]-a[0])*(z-a[1])-(u-a[0])*(b[1]-a[1]))<1e-6)un.pop();un.push([u,z])},br=q=>Math.abs(Bk(q)-F(q));
  gp.forEach((q,k)=>{const v=gp[k-1],n=gp[k+1];if(!q.podest){au(F(q),q.zz-r-V);au(Bk(q),q.zz-V);return}
   const a=v?Math.min(br(q)/2,(V-.04)*br(v)/r):0,b=n?Math.min(br(q)/2,(PD-V)*br(n)/r):0;au(F(q)+sg*a,q.zz-PD);au(Bk(q)-sg*b,q.zz-PD)});
  if(L.i===G.treads.length-1){const zt=z0+G.n*r,zu=Math.min(zt-Math.max(slabT,.2),un[un.length-1][1]);pts.push([Bk(L),zt],[Bk(L),zu]);un.pop();if(!un.length||L.podest)un.push([F(L),Math.min(zu,L.zz-r-V)])}
  const uk=un.slice().reverse();
  for(const q of uk){const A=pts[pts.length-1];if(q[1]<z0-1e-6){const t=(A[1]-z0)/Math.max(1e-6,A[1]-q[1]);pts.push([A[0]+(q[0]-A[0])*t,z0]);break}pts.push(q)}
  {const A=pts[pts.length-1],fx=F(gp[0]);if(Math.abs(A[0]-fx)>1e-6)pts.push([fx,Math.abs(A[1]-z0)<1e-6?z0:A[1]])}
  const us=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);cuts.push({poly:pts,mat:'beton',u0:Math.min(...us),u1:Math.max(...us),z0:Math.min(...zs),z1:Math.max(...zs)})}};

/* ================= 3D-Hilfen ================= */
// konvexes oder einfaches Polygon als Prisma mit eigener Höhe je Ecke oben
function prismV(arr,ids,id,pts,zb,ztOf){let P=pts.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length,T3=C.T3,top=P.map(p=>T3(p[0],p[1],ztOf(p))),bot=P.map(p=>T3(p[0],p[1],zb));
 const tri=(a,b,c)=>{arr.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);ids.push(id)};const idx=C.THREE.ShapeUtils.triangulateShape(P.map(p=>new C.THREE.Vector2(p[0],p[1])),[]);
 for(const [a,b,c] of idx){tri(top[a],top[b],top[c]);tri(bot[a],bot[c],bot[b])}for(let i=0;i<n;i++){const j=(i+1)%n;tri(bot[i],bot[j],top[j]);tri(bot[i],top[j],top[i])}}
const MATS=new Map(),mat=(c,o={})=>{const k=c+JSON.stringify(o);if(!MATS.has(k))MATS.set(k,new C.THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:0},o)));return MATS.get(k)};
const MCOL={sel:0x7fb6ff,neu:0xe8625a,frame:0x3b4048,stair:0xd9c3a0};
function meshes(model3,pick,bk){for(const [k,b] of Object.entries(bk)){if(!b.a.length)continue;const THREE=C.THREE,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();C.boxUV(g,b.uv);
  if(C.viz&&k==='abbr')continue;const base=C.viz?C.vizMat(k):k==='abbr'?mat(0xf2c200,{transparent:true,opacity:.45}):mat(MCOL[k]??(C.COL3[k]||0xdddddd));
  const m=new THREE.Mesh(g,base);m.userData.std=base;m.userData.cap=C.capMat(base,k);m.castShadow=true;m.receiveShadow=true;m.userData.ids=b.ids;model3.add(m);pick.push(m)}}
function stair3(bk,st,z0,isS){const G=shape(st),B=k=>bk[k]=bk[k]||{a:[],ids:[]},b=B(isS?'sel':'stair'),r=G.r;
 if(STX.bau3)STX.bau3(st,G,z0,B,isS,prismV);/* mod:treppebau */else for(const Tq of G.treads){const zt=z0+Tq.z,zb=Math.max(z0,zt-r-(Tq.podest?.04:.16)),v=G.at(Tq.s0+1e-4);C.boxUV.ri(b,sub(v.r,v.l),[...v.l,zt-r]);/* mod:verlege Holz parallel zur Trittkante */prismV(b.a,b.ids,st.id,Tq.poly,zb,()=>zt)}
 if(G.spindel){const ps=[];for(let k=0;k<20;k++){const a=k/20*2*Math.PI;ps.push(add(G.spindel.C,[Math.cos(a)*G.spindel.r0,Math.sin(a)*G.spindel.r0]))}prismV(b.a,b.ids,st.id,ps,z0,()=>z0+G.n*r+.9)}
 // Handlauf: Rohr 5/5 cm, OK 90 cm über Stufenvorderkante, folgt der Lauflinie
 const hb=B('frame');for(const [k,E] of [['l',G.edgeL],['r',G.edgeR]])if(st.hl&&st.hl[k]){const ss=[0,...E.map(q=>q[0]).filter(x=>x>1e-6&&x<G.tot-1e-6),G.tot];
  const off=s0=>{const q=G.at(s0),p=k==='l'?q.l:q.r;return add(p,mul(nrm(sub(q.c,p)),.05))};
  for(let i=0;i<ss.length-1;i++){const a=off(ss[i]),b=off(ss[i+1]),d=nrm(sub(b,a)),nn=mul([-d[1],d[0]],.025),za=z0+G.zAtS(ss[i])+.9,zb2=z0+G.zAtS(ss[i+1])+.9;if(len(sub(b,a))<1e-4)continue;
   const q=[add(a,nn),add(b,nn),sub(b,nn),sub(a,nn)],zt=[za,zb2,zb2,za];const T3=C.T3,V=(p,z)=>T3(p[0],p[1],z),bo=q.map((p,j)=>V(p,zt[j])),to=q.map((p,j)=>V(p,zt[j]+.05));
   const tri=(x,y,z)=>{hb.a.push(x.x,x.y,x.z,y.x,y.y,y.z,z.x,z.y,z.z);hb.ids.push(st.id)},quad=(x,y,z,w)=>{tri(x,y,z);tri(x,z,w)};quad(bo[0],bo[3],bo[2],bo[1]);quad(to[0],to[1],to[2],to[3]);for(let j=0;j<4;j++){const m=(j+1)%4;quad(bo[j],bo[m],to[m],to[j])}}}}

/* ================= Dach: Walm, Pult, Gauben, Dachgeschoss ================= */
const TYPN={sattel:'Satteldach',walm:'Walmdach',pult:'Pultdach',flach:'Flachdach'};
STX.roof=()=>{const R=C.M.roof;if(!R||R.typ==='kein'||!C.M.levels.length)return undefined;
 if(R.typ==='walm'||R.typ==='pult'||(R.typ==='sattel'&&(R.dg||(R.gb&&R.gb.length))))return myRoof(R);return undefined};
// Polygon (s,c) an Halbebene a*s+b*c+k >= 0 abschneiden
function clipH(P,f){const out=[];for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],fa=f(A),fb=f(B);if(fa>=0)out.push(A);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}}return out}
const areaSC=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
function myRoof(R){const M=C.M,top=M.levels[M.levels.length-1],e=C.extents(top.id);if(!e)return null;
 const d=+R.dicke||.41,vor=R.vor===undefined?.5:+R.vor,FA=C.FA,WT=C.WT;let X=R.first!=='y';
 if(R.typ==='walm')X=(e[2]-e[0])>=(e[3]-e[1]);
 const sTop=(R.dg?top.z:top.z+top.h)-FA,SH=.16;let ins=.17,aw=.36;
 const Aw=M.walls.filter(w=>w.lv===top.id&&WT[w.type].layers.some(l=>l[0]==='daemm'));const Ts=Aw.map(w=>(C.infC.get(w.id)||C.info(w)).T);if(Ts.length)aw=Math.max(...Ts);
 if(Aw.length){const ly=WT[Aw[0].type].layers,ci=ly.findIndex(l=>l[0]==='mauer'||l[0]==='beton');ins=ly.slice(ci+1).reduce((s,l)=>s+l[1],0)}
 const a=Math.max(5,Math.min(60,+R.neig||35))*DEG,tg=Math.tan(a),dv=d/Math.cos(a),zE=sTop+SH-tg*ins+(+R.knie||0);
 const W=(s,c,z)=>X?[s,c,z]:[c,s,z],toSC=(x,y)=>X?[x,y]:[y,x];
 const sa=X?e[0]:e[1],sb=X?e[2]:e[3],c0=X?e[1]:e[0],c1=X?e[3]:e[2],cm=(c0+c1)/2,hw=(c1-c0)/2,sm=(sa+sb)/2,hs=(sb-sa)/2;
 const s0=sa-vor,s1=sb+vor,ce0=c0-vor,ce1=c1+vor,ph=R.hoch===-1?-1:1,typ=R.typ;
 // Dachflächen: Umriss in (s,c) und Höhe der Unterseite z = A + Bs*s + Bc*c
 const PLN=(poly,side,A,Bs,Bc,kind)=>({poly,side,A,Bs,Bc,kind,z:(s,c)=>A+Bs*s+Bc*c});
 let planes=[],rh=0;
 if(typ==='sattel')planes=[PLN([[s0,ce0],[s1,ce0],[s1,cm],[s0,cm]],-1,zE-tg*c0,0,tg,'lang'),PLN([[s0,cm],[s1,cm],[s1,ce1],[s0,ce1]],1,zE+tg*c1,0,-tg,'lang')];
 else if(typ==='pult')planes=[ph>0?PLN([[s0,ce0],[s1,ce0],[s1,ce1],[s0,ce1]],-1,zE-tg*c0,0,tg,'lang'):PLN([[s0,ce0],[s1,ce0],[s1,ce1],[s0,ce1]],1,zE+tg*c1,0,-tg,'lang')];
 else{rh=Math.max(0,hs-hw);const R0=[sm-rh,cm],R1=[sm+rh,cm],dd=P=>P.filter((p,i)=>i===0||Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>1e-6);
  planes=[PLN(dd([[s0,ce0],[s1,ce0],R1,R0]),-1,zE-tg*c0,0,tg,'lang'),PLN(dd([[s1,ce1],[s0,ce1],R0,R1]),1,zE+tg*c1,0,-tg,'lang'),PLN([[s0,ce1],[s0,ce0],R0],-2,zE-tg*sa,tg,0,'walm'),PLN([[s1,ce0],[s1,ce1],R1],2,zE+tg*sb,-tg,0,'walm')]}
 const zUsc=(s,c)=>Math.min(...planes.map(p=>p.z(s,c)));
 const under=(x,y)=>{let [s,c]=toSC(x,y);s=Math.max(s0,Math.min(s1,s));c=Math.max(ce0,Math.min(ce1,c));return zUsc(s,c)};
 const solids=[],gaub=[];
 // Gauben: Loch in der Dachfläche und eigene Körper
 const holesOf=new Map(),outl=[];
 for(const [gi,g] of (R.gb||[]).entries()){const pl=typ==='pult'?planes[0]:planes.find(p=>p.kind==='lang'&&p.side===(g.side<0?-1:1));if(!pl)continue;const sd=pl.side,ic=-sd,cw=sd<0?c0:c1;
  const gw=Math.max(.8,Math.min(+g.w||1.6,(sb-sa)-.8)),smid=Math.max(sa+.4+gw/2,Math.min(sb-.4-gw/2,s0+(s1-s0)*(g.s??.5)));
  if(typ==='walm'&&(smid-gw/2<sm-rh||smid+gw/2>sm+rh)){gaub.push({gi,err:'Gaube liegt im Walm – näher zur Mitte schieben oder schmaler machen.'});continue}
  const sA=smid-gw/2,sB=smid+gw/2,cf=cw+ic*.6,zr=pl.z(smid,cf),zt=zr+dv,gh=Math.max(.8,+g.h||1.3),zf=zt+gh,tw=.14,cr=sd<0?cm:cm;
  const ridgeC=typ==='pult'?(sd<0?c1:c0):cm,room=Math.abs(ridgeC-cf)-.3;let cEnd,body=[];
  if((g.typ||'schlepp')==='schlepp'){const ag=Math.min(a*.5,20*DEG),tgg=Math.tan(ag);let dist=(zf-zt)/(tg-tgg);if(dist>room){dist=room}const zm=zt+tg*dist,zf2=zm-tgg*dist,cm_=cf+ic*dist;cEnd=cm_;
   const ov=.25,os=.12,cfo=cf-ic*ov,zfo=zf2-tgg*ov,dg=.18/Math.cos(ag),bot=[W(sA-os,cfo,zfo),W(sB+os,cfo,zfo),W(sB+os,cm_,zm),W(sA-os,cm_,zm)];
   body.push({mat:'daemm',gaube:1,bot,top:bot.map(p=>[p[0],p[1],p[2]+dg])});
   for(const [x0,x1] of [[sA,sA+.08],[sB-.08,sB]]){body.push({mat:'holz',giebel:1,gaube:1,bot:[W(x0,cf,zt),W(x1,cf,zt),W(x1,cm_,zm),W(x0,cm_,zm)],top:[W(x0,cf,zf2),W(x1,cf,zf2),W(x1,cm_,zm),W(x0,cm_,zm)]})}
   body.push({mat:'holz',giebel:1,gaube:1,bot:[W(sA,cf,zt),W(sB,cf,zt),W(sB,cf+ic*tw,zt),W(sA,cf+ic*tw,zt)],top:[W(sA,cf,zf2),W(sB,cf,zf2),W(sB,cf+ic*tw,zf2),W(sA,cf+ic*tw,zf2)]});
   gaub.push({gi,typ:'schlepp',sA,sB,cf,cEnd,zf:zf2,X})}
  else{const tg2=tg,zg0=zf+tg2*gw/2;let dist_r=(zg0-zt)/tg;if(dist_r>room)dist_r=room;const zg=zt+tg*dist_r,zfe=Math.min(zf,zg-.05),c_r=cf+ic*dist_r,c_e=cf+ic*Math.max(.05,(zfe-zt)/tg);cEnd=c_r;
   const ov=.2,os=.15,cfo=cf-ic*ov,dg=.18/Math.cos(a),ze=zfe-tg2*os,c_e2=cf+ic*Math.max(.05,(ze-zt)/tg);
   for(const [xo,xi] of [[sA-os,smid],[sB+os,smid]]){const bot=[W(xo,cfo,ze),W(xi,cfo,zg),W(xi,c_r,zg),W(xo,c_e2,ze)];body.push({mat:'daemm',gaube:1,bot,top:bot.map(p=>[p[0],p[1],p[2]+dg])})}
   for(const [x0,x1] of [[sA,sA+.08],[sB-.08,sB]])body.push({mat:'holz',giebel:1,gaube:1,bot:[W(x0,cf,zt),W(x1,cf,zt),W(x1,c_e,zfe),W(x0,c_e,zfe)],top:[W(x0,cf,zfe),W(x1,cf,zfe),W(x1,c_e,zfe),W(x0,c_e,zfe)]});
   body.push({mat:'holz',giebel:1,gaube:1,bot:[W(sA,cf,zt),W(sB,cf,zt),W(sB,cf+ic*tw,zt),W(sA,cf+ic*tw,zt)],top:[W(sA,cf,zfe),W(sB,cf,zfe),W(sB,cf+ic*tw,zfe),W(sA,cf+ic*tw,zfe)]});
   body.push({mat:'holz',giebel:1,gaube:1,bot:[W(sA,cf,zfe),W(sB,cf,zfe),W(smid,cf,zg),W(smid,cf,zg)],top:[W(sA,cf+ic*tw,zfe),W(sB,cf+ic*tw,zfe),W(smid,cf+ic*tw,zg),W(smid,cf+ic*tw,zg)]});
   gaub.push({gi,typ:'giebel',sA,sB,cf,cEnd,zf:zfe,X})}
  // Fenster in der Front
  {const gf=gaub[gaub.length-1].zf,q=[W(sA+.12,cf-ic*.02,zt+.12),W(sB-.12,cf-ic*.02,zt+.12),W(sB-.12,cf,zt+.12),W(sA+.12,cf,zt+.12)];if(gf-zt>.4)body.push({mat:'glas',dfen:1,gaube:1,bot:q,top:q.map(p=>[p[0],p[1],gf-.12])})}
  solids.push(...body);if(!holesOf.has(pl))holesOf.set(pl,[]);holesOf.get(pl).push([sA,sB,Math.min(cf,cEnd),Math.max(cf,cEnd)])}
 // Dachflächen in Stücke (um Gaubenlöcher), je Stück Körper und Schichten (Schnitt)
 const asQuads=P=>{if(P.length<=4)return[P.length===3?[P[0],P[1],P[2],P[2]]:P];const out=[];for(let i=1;i<P.length-1;i+=2){const q=[P[0],P[i],P[i+1],P[Math.min(i+2,P.length-1)]];out.push(q)}return out};
 for(const pl of planes){let pieces=[pl.poly];for(const [sA,sB,cL,cH] of holesOf.get(pl)||[])pieces=pieces.flatMap(P=>[clipH(P,q=>sA-q[0]),clipH(P,q=>q[0]-sB),clipH(clipH(clipH(P,q=>q[0]-sA),q=>sB-q[0]),q=>cL-q[1]),clipH(clipH(clipH(P,q=>q[0]-sA),q=>sB-q[0]),q=>q[1]-cH)]).filter(P=>P.length>=3&&Math.abs(areaSC(P))>1e-4);
  const cutUp=pieces.length>1;if(cutUp)outl.push(pl.poly.map(([s,c])=>W(s,c,pl.z(s,c))));
  for(const P of pieces)for(const Q of asQuads(P)){let bot=Q.map(([s,c])=>W(s,c,pl.z(s,c)));const ar=C.polyArea(bot.map(p=>[p[0],p[1]]));if(ar>0)bot=bot.slice().reverse();
   solids.push({mat:'daemm',dach:1,ns:cutUp?1:undefined,bot,top:bot.map(p=>[p[0],p[1],p[2]+dv])});let off=0;for(const [m,t] of C.RAUF){const tt=t||Math.max(.08,d-.17),o1=off+tt/Math.cos(a);solids.push({mat:m,lay:1,bot:bot.map(p=>[p[0],p[1],p[2]+off]),top:bot.map(p=>[p[0],p[1],p[2]+o1])});off=o1}}}
 // Dachrinne und Fallrohre an den Traufen
 const eaves=[];if(typ==='sattel'||typ==='walm')eaves.push([ce0,-1],[ce1,1]);else eaves.push(ph>0?[ce0,-1]:[ce1,1]);
 for(const [ce,sd] of eaves){const pl=planes.find(p=>p.side===sd)||planes[0],zr=pl.z(sm,ce)+dv*.4,c1r=ce+sd*.16,q=[W(s0,Math.min(ce,c1r),zr-.12),W(s1,Math.min(ce,c1r),zr-.12),W(s1,Math.max(ce,c1r),zr-.12),W(s0,Math.max(ce,c1r),zr-.12)];solids.push({mat:'frame',rinne:1,bot:q,top:q.map(p=>[p[0],p[1],p[2]+.12])});
  const cp=(sd<0?c0:c1)+sd*.06;for(const sp of [sa+.25,sb-.25]){const b=[W(sp-.05,cp-.05,M.levels[0].z-.15),W(sp+.05,cp-.05,M.levels[0].z-.15),W(sp+.05,cp+.05,M.levels[0].z-.15),W(sp-.05,cp+.05,M.levels[0].z-.15)];solids.push({mat:'frame',rohr:1,bot:b,top:b.map(p=>[p[0],p[1],zr-.12])})}}
 if(typ==='walm')for(const [se,sd] of [[s0,-1],[s1,1]]){const zr=zE-tg*vor+dv*.4,s1r=se+sd*.16,q=[W(Math.min(se,s1r),ce0,zr-.12),W(Math.max(se,s1r),ce0,zr-.12),W(Math.max(se,s1r),ce1,zr-.12),W(Math.min(se,s1r),ce1,zr-.12)];solids.push({mat:'frame',rinne:1,bot:q,top:q.map(p=>[p[0],p[1],p[2]+.12])})}
 // Dachfenster (wie Satteldach) auf Sattel- und Pultdach
 if(typ!=='walm')for(const f of R.df||[]){const pl=typ==='pult'?planes[0]:planes.find(p=>p.side===(f.side<0?-1:1));if(!pl)continue;const ce=pl.side<0?ce0:ce1,cr=typ==='pult'?(pl.side<0?ce1:ce0):cm,cc=(ce+cr)/2,smf=s0+(s1-s0)*(f.s??.5),hw2=(f.w||.78)/2,hl=(f.h||1.18)*Math.cos(a)/2,z=c=>pl.z(smf,c)+dv+.02;
  const q=[W(smf-hw2,cc-hl,z(cc-hl)),W(smf+hw2,cc-hl,z(cc-hl)),W(smf+hw2,cc+hl,z(cc+hl)),W(smf-hw2,cc+hl,z(cc+hl))];solids.push({mat:'glas',dfen:1,bot:q,top:q.map(p=>[p[0],p[1],p[2]+.08])})}
 // Giebel (nicht im Dachgeschoss: dort gehen die Wände bis unter das Dach)
 if(!R.dg){if(typ==='sattel')for(const se of [sa,sb-aw]){const q=s=>[W(s,c0,zE),W(s,c1,zE),W(s,cm,zUsc(sm,cm)),W(s,cm,zUsc(sm,cm))];solids.push({mat:'mauer',giebel:1,bot:q(se),top:q(se+aw)})}
  if(typ==='pult'){const cH=ph>0?c1:c0,cL=ph>0?c0:c1,zH=zUsc(sm,cH);for(const se of [sa,sb-aw]){const q=s=>[W(s,cL,zE),W(s,cH,zE),W(s,cH,zH),W(s,cL,zE)];solids.push({mat:'mauer',giebel:1,bot:q(se),top:q(se+aw)})}
   const ci=cH-ph*aw,zi=zUsc(sm,ci);solids.push({mat:'mauer',giebel:1,bot:[W(sa+aw,ci,zE),W(sb-aw,ci,zE),W(sb-aw,cH,zE),W(sa+aw,cH,zE)],top:[W(sa+aw,ci,zi),W(sb-aw,ci,zi),W(sb-aw,cH,zH),W(sa+aw,cH,zH)]})}}
 const zF=typ==='pult'?zUsc(sm,ph>0?c1:c0)+dv:zE+tg*hw+dv,zTop=typ==='pult'?zUsc(sm,ph>0?ce1:ce0)+dv:zF;
 return{outl,typ,lbl:(TYPN[typ]||'Dach')+' '+(+R.neig||35)+'°'+(R.dg?' · Dachgeschoss':''),sTop,ins,zE,zF,zTop,solids,e,X,s0,s1,ce0,ce1,cm,sm,rh,a,tg,dv,aw,planes,gaub,ph,mine:1,
  under,zAt:(x,y)=>under(x,y)+dv,toSC,W2:(s,c)=>X?[s,c]:[c,s]}}
// Unterseite Dach an (x,y) für jedes Dach (auch Satteldach des Kerns)
function roofUnder(RG,x,y){if(!RG)return Infinity;if(RG.under)return RG.under(x,y);if(RG.typ==='flach')return RG.zE;return RG.zAt(x,y)-RG.dv}
// Bereich mit lichter Höhe >= H im Dachgeschoss (konvexes Polygon in x,y)
function hoehenZone(RG,H){const top=C.M.levels[C.M.levels.length-1],e=RG.e;let P=[[e[0],e[1]],[e[2],e[1]],[e[2],e[3]],[e[0],e[3]]];
 const pls=RG.planes||[];for(const pl of pls)P=clipH(P,q=>{const [s,c]=RG.toSC(q[0],q[1]);return pl.z(s,c)-(top.z+H)});return P.length>=3?P:[]}

/* ================= Dachgeschoss: Wände bis unter das Dach (Schnitt/Fassade) ================= */
STX.elevPost=D=>{const R=C.M.roof;if(!R||!D.RG||!D.RG.mine)return;
 // Dachflächen mit Gaubenloch: Stücke ohne Fugen, Umriss der ganzen Fläche (oben und unten)
 {const E=D.E,U=p=>(p[0]-E.O[0])*E.u[0]+(p[1]-E.O[1])*E.u[1],Dp=p=>(p[0]-E.O[0])*E.v[0]+(p[1]-E.O[1])*E.v[1];
  for(const ol of D.RG.outl||[]){const ds=ol.map(Dp);if(E.cut&&Math.max(...ds)<=0)continue;if(E.cut&&Math.min(...ds)<0)continue;
   for(const dz of [0,D.RG.dv]){const pts=ol.map(p=>[U(p),p[2]+dz]),us=pts.map(p=>p[0]);if(Math.abs(C.polyArea(pts))<1e-3)continue;D.items.push({t:'p',d:Math.min(...ds)-.0105,pts,u0:Math.min(...us),u1:Math.max(...us),fill:'none',dach:1})}}}
 if(!R.dg)return;const top=C.M.levels[C.M.levels.length-1],slabT=C.FA+DB,zW=top.z+top.h-slabT,tops=[zW,D.RG.sTop+.16,top.z+top.h],E=D.E;
 const isTop=i=>i.z0>=top.z-C.FA-.31&&tops.some(z=>Math.abs(i.z1-z)<.005);
 const zr=(u,dd)=>{const p=add(add(E.O,mul(E.u,u)),mul(E.v,dd));return roofUnder(D.RG,p[0],p[1])};
 const poly=(u0,u1,z0,dd)=>{const pts=[[u0,z0],[u1,z0]],n=Math.max(2,Math.ceil((u1-u0)/.05));for(let k=n;k>=0;k--){const u=u0+(u1-u0)*k/n;pts.push([u,Math.max(z0+.01,zr(u,dd))])}return pts};
 // Decke über dem Dachgeschoss entfällt
 D.cuts=D.cuts.filter(c=>!(c.mat==='beton'&&!c.poly&&Math.abs(c.z0-zW)<.005&&Math.abs(c.z1-zW-DB)<.005));
 D.items=D.items.filter(i=>!(i.t==='f'&&Math.abs(i.z0-zW)<.005&&Math.abs(i.z1-zW-DB)<.005));
 for(const c of D.cuts)if(!c.poly&&isTop(c)){c.poly=poly(c.u0,c.u1,c.z0,0);c.z1=Math.max(...c.poly.map(p=>p[1]))}
 // Ansichtsflächen der Dachgeschosswände: ohne Fugen, eine Umrisslinie je Ebene (keine Konstruktionsstriche)
 const conv=[],grp=[];D.items=D.items.map(i=>{if(i.t!=='f'||!isTop(i))return i;const pts=poly(i.u0,i.u1,i.z0-.03,i.d+.001),q={t:'p',d:i.d-.0003,pts,u0:i.u0,u1:i.u1,fill:'#fff',ns:1};conv.push(q);return q});
 for(const q of conv){const g=grp.find(g=>Math.abs(g.d-q.d)<.04);if(g){g.u0=Math.min(g.u0,q.u0);g.u1=Math.max(g.u1,q.u1);g.d=Math.min(g.d,q.d)}else grp.push({d:q.d,u0:q.u0,u1:q.u1})}
 for(const g of grp){const zb=Math.min(...D.items.filter(i=>(i.t==='f'||i.ns)&&Math.abs(i.d-g.d)<.04&&i.u1>g.u0&&i.u0<g.u1).map(i=>i.z0!==undefined?i.z0:Math.min(...i.pts.map(p=>p[1]))));
  const pts=poly(g.u0,g.u1,zb,g.d+.0013);D.items.push({t:'p',d:g.d-.0002,pts,u0:g.u0,u1:g.u1,fill:'none'})}
 D.zTop=Math.max(D.zTop,D.RG.zTop)};

/* ================= Haken ================= */
STX.chk=true;
// Decke/Dach über einem Punkt einer Treppe (Unterkante)
function decke(st){const M=C.M,li=M.levels.findIndex(l=>l.id===st.lv),lv=M.levels[li];if(!lv)return null;const holes=M.stairs.filter(x=>x.lv===lv.id).flatMap(STX.holes),last=li===M.levels.length-1,R=M.roof,RG=last?C.roofGeo():null,dg=last&&R&&R.dg&&RG&&RG.a>0;
 // mod:treppebau echte Deckenstärke (Feld, sonst Geschoss) und Schräge am Loch, vorher immer 28 cm
 let F=[];try{F=C.decken?C.decken.felder(lv.id).filter(f=>f.dbT||!f.auto&&+f.db):[]}catch(e){}const S=STX.schr?STX.schr(st):null;
 const inH=p=>holes.some(b=>STX.inHole?STX.inHole(b,p):p[0]>b[0]-1e-6&&p[0]<b[2]+1e-6&&p[1]>b[1]-1e-6&&p[1]<b[3]+1e-6);// mod:treppe3
 return{inH,z(p,s){const h=inH(p);let z=Infinity,dach=false;if(!h&&!dg){const f=F.find(f=>C.inPoly(p,f.poly));z=lv.z+lv.h-C.FA-(f?f.dbT||+f.db:+lv.db||DB);if(S&&s<=S.k+.002)z=Math.max(z,lv.z+S.z(s))}
  if(RG&&RG.a>0&&(dg||h)){const zr=roofUnder(RG,p[0],p[1]);if(zr<z){z=zr;dach=true}}return{z,dach}}}}
// Durchgangshöhe lotrecht über der Linie der Stufenvorderkanten (wie 597-097/-098), auch genau an der Deckenkante, wo man den Kopf anschlägt
function stairInfo(st){const G=shape(st),lv=C.lvOf(st.lv),c=C.stairCalc(st),D=decke(st);let dh=Infinity,at=0,dach=false,sm=0,zd=0;
 const mess=s=>{const q=G.at(s);for(const p of [q.c,add(q.l,mul(sub(q.c,q.l),.02)),add(q.r,mul(sub(q.c,q.r),.02))]){const d=D.z(p,s),h=d.z-lv.z-G.zAtS(s);if(h<dh-1e-9){dh=h;sm=s;zd=d.z-lv.z;dach=d.dach}}},offen=s=>D.inH(G.at(s).c);
 if(D){const N=Math.max(8,Math.ceil(G.tot/.07));let s0=0,h0=offen(1e-4);mess(1e-4);for(let i=1;i<=N;i++){const s=Math.min(G.tot-1e-4,G.tot*i/N),h=offen(s);mess(s);if(h!==h0){let a=s0,b=s;for(let k=0;k<14;k++){const m=(a+b)/2;if(offen(m)===h0)a=m;else b=m}mess(h?a:b)}s0=s;h0=h}for(const T of G.treads)mess(T.s0+1e-4)}
 if(isFinite(dh)){const T=G.treads.find(T=>sm<T.s1-1e-6)||G.treads[G.treads.length-1];at=T.i+1}
 let inner=Infinity;if(G.f==='v4'||G.f==='v2'||G.f==='wendel')for(const Tq of G.treads){const a=G.at(Tq.s0).l,b=G.at(Tq.s1).l;inner=Math.min(inner,len(sub(b,a)))}
 return{G,c,sm:2*c.r+c.g,dh,at,inner,dach,s:sm,zD:zd}}
STX.info=stairInfo;// mod:treppe2
C.HOOKS.checks.push(()=>{const out=[];for(const st of C.M.stairs){const I=stairInfo(st),c=I.c,f=FNAME[fxOf(st).form]||'Treppe';
 if(I.sm<0.62-1e-4||I.sm>0.64+1e-4)out.push(['w',`Treppe ${st.id}: Schrittmass ${(I.sm*100).toFixed(1)} cm ausserhalb 62–64 cm (2 h + a) – Auftritt anpassen.`,st.id]);
 if(c.r>0.19)out.push(['w',`Treppe ${st.id}: Steigung ${(c.r*100).toFixed(1)} cm zu steil (höchstens 19 cm).`,st.id]);
 if(st.w<0.9)out.push(['w',`Treppe ${st.id}: Breite ${C.cm(st.w)} cm unter 90 cm.`,st.id]);
 if(I.dh<2.1-1e-3)out.push(['f',`Treppe ${st.id}: Über Stufe ${I.at} stösst man den Kopf an ${I.dach?'der Dachschräge':'der Decke'} an (Durchgangshöhe ${C.fm(I.dh)} m statt 2.10 m) – ${I.dach?'Dach anheben oder Treppe anders legen':'Treppenloch zu kurz'}.`,st.id]);// mod:treppe2 Alltagssprache
 if(fxOf(st).form==='wendel'&&I.G.tot/(I.G.h+Math.max(.05,(fxOf(st).sp??.2)/2))>2*Math.PI-.05)out.push(['w',`Treppe ${st.id}: Wendeltreppe dreht mehr als einmal – Breite oder Spindel vergrössern, sonst stösst man oben an.`,st.id]);
 if(I.inner<0.10)out.push(['w',`Treppe ${st.id}: ${f}, schmalste Stelle der Stufen ${(I.inner*100).toFixed(0)} cm (mind. 10 cm) – Treppenauge vergrössern.`,st.id])}
 const R=C.M.roof,RG=R&&R.dg?C.roofGeo():null;if(RG&&RG.a>0){const top=C.M.levels[C.M.levels.length-1],Z=hoehenZone(RG,1.5);for(const r of C.M.rooms.filter(r=>r.lv===top.id)){const A=Math.abs(C.polyArea(r.poly)),Ah=areaHigh(r,Z);
  out.push(['i',`${r.name}: ${A.toFixed(1)} m² Fläche (SIA 416), davon ${Ah.toFixed(1)} m² mit lichter Höhe ab 1.50 m.`,r.id])}}
 if(RG&&RG.a>0){const top=C.M.levels[C.M.levels.length-1];for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==top.id)continue;const I=C.infC.get(w.id)||C.info(w),p=C.pt(I,o.t,I.d[0]),zt=top.z+o.sill+o.h,zr=roofUnder(RG,p[0],p[1]);
  if(zt>zr-.05)out.push(['w',`${o.kind==='fenster'?'Fenster':'Tür'} ${o.nr||o.id}: OK ${C.fm(zt-top.z)} m liegt über der Dachschräge (dort ${C.fm(Math.max(0,zr-top.z))} m) – tiefer setzen oder Gaube/Dachfenster.`,o.id])}}
 for(const g of (RG&&RG.gaub||[]).filter(g=>g.err))out.push(['w','Dach: '+g.err,'DACH']);
 return out});
// Raumfläche im Dachgeschoss mit lichter Höhe ab 1.50 m
function areaHigh(r,Z){if(!Z.length)return 0;const ccw=C.polyArea(Z)>0;let P=r.poly.map(p=>[...p]);for(let i=0;i<Z.length;i++){const a=Z[i],b=Z[(i+1)%Z.length];P=clipH(P,q=>{const v=(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);return ccw?v:-v});if(P.length<3)return 0}return Math.abs(C.polyArea(P))}
STX.areaHigh=r=>{const R=C.M.roof,RG=R&&R.dg?C.roofGeo():null;if(!RG||!(RG.a>0))return null;return areaHigh(r,hoehenZone(RG,1.5))};

// Grundriss: Walm-/Pultdach-Linien, Gauben, Linie 1.50 m im Dachgeschoss
C.HOOKS.planDraw.push(lv=>{const M=C.M,top=M.levels[M.levels.length-1];if(!top||lv!==top.id)return'';const RG=C.roofGeo();if(!RG)return'';const T=C.T,lw=C.lw,da=`${T(4)} ${T(1)} ${T(.6)} ${T(1)}`;let o='';
 const L=(a,b,wd=lw(.18),dash=da,c='#333')=>{const p=C.W2S(a),q=C.W2S(b);return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${c}" stroke-width="${wd}" stroke-dasharray="${dash}" pointer-events="none"/>`};
 if(RG.mine&&RG.typ==='walm'){const W=RG.W2,R0=W(RG.sm-RG.rh,RG.cm),R1=W(RG.sm+RG.rh,RG.cm);o+=L(W(RG.s0,RG.ce0),R0)+L(W(RG.s0,RG.ce1),R0)+L(W(RG.s1,RG.ce0),R1)+L(W(RG.s1,RG.ce1),R1);if(RG.rh>0)o+=L(R0,R1);
  const p=C.W2S(R0);o+=`<text x="${p[0]+T(1.5)}" y="${p[1]-T(1)}" font-size="${T(2)}" font-family="${C.FONT}" fill="#333" pointer-events="none">First +${C.fm(RG.zF)}</text>`}
 if(RG.mine&&RG.typ==='pult'){const W=RG.W2,cH=RG.ph>0?RG.ce1:RG.ce0,cL=RG.ph>0?RG.ce0:RG.ce1,m=(RG.s0+RG.s1)/2,a=W(m,cL+(cH-cL)*.25),b=W(m,cL+(cH-cL)*.6);o+=L(a,b,lw(.18),'none');const p=C.W2S(b),q=C.W2S(a),u=nrm(sub(p,q)),ar=Math.max(5,T(1.6));o+=`<polygon points="${p[0]},${p[1]} ${p[0]-u[0]*ar*1.7-u[1]*ar*.6},${p[1]-u[1]*ar*1.7+u[0]*ar*.6} ${p[0]-u[0]*ar*1.7+u[1]*ar*.6},${p[1]-u[1]*ar*1.7-u[0]*ar*.6}" fill="#333"/>`;
  o+=`<text x="${p[0]+T(1.5)}" y="${p[1]}" font-size="${T(2)}" font-family="${C.FONT}" fill="#333" pointer-events="none">steigt · hohe Seite +${C.fm(RG.zF)}</text>`}
 for(const g of RG.gaub||[]){if(g.err)continue;const W=RG.W2,q=[W(g.sA,g.cf),W(g.sB,g.cf),W(g.sB,g.cEnd),W(g.sA,g.cEnd)];o+=`<polygon points="${PLn(q)}" fill="none" stroke="#333" stroke-width="${lw(.25)}" stroke-dasharray="${da}" pointer-events="none"/>`;
  const c=C.W2S(mul(add(q[0],q[2]),.5));o+=`<text x="${c[0]}" y="${c[1]}" text-anchor="middle" dominant-baseline="middle" font-size="${T(1.8)}" font-family="${C.FONT}" fill="#333" pointer-events="none">${g.typ==='giebel'?'Giebelgaube':'Schleppgaube'}</text>`}
 if(M.roof.dg&&RG.a>0){const Z=hoehenZone(RG,1.5),e=RG.e,box=[[e[0],e[1]],[e[2],e[1]],[e[2],e[3]],[e[0],e[3]]],onBox=(p,q)=>[0,1].some(k=>Math.abs(p[k]-q[k])<1e-6&&(Math.abs(p[k]-e[k])<1e-6||Math.abs(p[k]-e[k+2])<1e-6));
  const rooms=M.rooms.filter(r=>r.lv===lv),id='tdlow'+lv;
  o+=`<defs><pattern id="${id}p" patternUnits="userSpaceOnUse" width="${Math.max(4,T(2))}" height="${Math.max(4,T(2))}" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="${Math.max(4,T(2))}" stroke="#8a96a6" stroke-width="${lw(.1)}"/></pattern><clipPath id="${id}c">${rooms.map(r=>`<polygon points="${PLn(r.poly)}"/>`).join('')}</clipPath></defs>`;
  o+=`<path d="M${PLn(box).replace(/ /g,'L')}Z${Z.length?'M'+PLn(Z).replace(/ /g,'L')+'Z':''}" fill="url(#${id}p)" fill-rule="evenodd" clip-path="url(#${id}c)" pointer-events="none" opacity=".9"/>`;
  const dd=`${T(5)} ${T(1)} ${T(.5)} ${T(1)}`;for(let i=0;i<Z.length;i++){const p=Z[i],q=Z[(i+1)%Z.length];if(onBox(p,q))continue;o+=L(p,q,lw(.25),dd,'#111');const m=C.W2S(mul(add(p,q),.5)),dir=nrm(sub(C.W2S(q),C.W2S(p)));let ang=Math.atan2(dir[1],dir[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;
   o+=`<text transform="translate(${m[0]},${m[1]}) rotate(${ang})" y="${-T(.8)}" text-anchor="middle" font-size="${T(1.8)}" font-family="${C.FONT}" fill="#111" pointer-events="none">lichte Höhe 1.50</text>`}
  for(const r of rooms){const A=Math.abs(C.polyArea(r.poly)),Ah=areaHigh(r,Z),c=C.W2S(C.labelPt(r.poly));const x0=c[0]-T(2.2)*4.5,y0=c[1]+T(15.5),fz=T(2.2)*.85;o+=`<g pointer-events="none" font-family="${C.FONT}" font-size="${fz}" fill="#555"><text x="${x0}" y="${y0}">h ≥ 1.50: ${Ah.toFixed(1)} m²</text><text x="${x0}" y="${y0+fz*1.25}">h &lt; 1.50: ${(A-Ah).toFixed(1)} m²</text></g>`}}
 return o});

// 3D: Sonderformen der Treppen, Dachgeschoss-Wände bis unter das Dach
C.HOOKS.build3.push((model3,{li,pick})=>{const M=C.M,bk={},sel=C.sel,hl=C.hl,cutTop=C.cutTop;
 M.levels.forEach((lv,i)=>{if(cutTop&&i>li)return;for(const st of M.stairs.filter(x=>x.lv===lv.id&&(STX.bau3||STX.on(x))))stair3(bk,st,lv.z,sel===st.id||hl.has(st.id))});
 const R=M.roof,ti=M.levels.length-1,top=M.levels[ti],RG=R&&R.dg?C.roofGeo():null;
 if(RG&&RG.mine&&RG.a>0&&!(cutTop&&ti>li)){const slabT=.22,zW=top.z+top.h-slabT,ids=new Set(M.walls.filter(w=>w.lv===top.id).map(w=>w.id));
  // Kern-Geometrie der obersten Wände und der Decke darüber ausblenden
  for(const m of [...model3.children]){const I=m.userData&&m.userData.ids,pa=m.geometry&&m.geometry.attributes.position;if(!I||!pa)continue;let ch=false;
   for(let t=0;t<I.length;t++){const y0=pa.getY(3*t),y1=pa.getY(3*t+1),y2=pa.getY(3*t+2);if(ids.has(I[t])||(I[t]===''&&Math.min(y0,y1,y2)>=zW-.001)){const x=pa.getX(3*t),y=pa.getY(3*t),z=pa.getZ(3*t);for(let k=1;k<3;k++)pa.setXYZ(3*t+k,x,y,z);ch=true}}
   if(ch){pa.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingSphere()}}
  const cap=cutTop?top.z+top.h:Infinity,zt=p=>Math.min(cap,roofUnder(RG,p[0],p[1])),B=k=>bk[k]=bk[k]||{a:[],ids:[]};
  // Wandstücke an First- und Gratlinien teilen, damit die Oberkante der Dachfläche folgt
  const lines=[];const sc=(s,c)=>RG.W2(s,c);lines.push([sc(RG.s0-50,RG.cm),sc(RG.s1+50,RG.cm)]);
  if(RG.typ==='walm'){const k=RG.rh,sm=RG.sm,cm=RG.cm;for(const [a,b] of [[[sm+k,cm],[sm+k+50,cm+50]],[[sm-k,cm],[sm-k-50,cm+50]],[[sm-k,cm],[sm-k-50,cm-50]],[[sm+k,cm],[sm+k+50,cm-50]]])lines.push([sc(...a),sc(...b)])}
  const split=(P,[a,b])=>{const n=[-(b[1]-a[1]),b[0]-a[0]],f=q=>n[0]*(q[0]-a[0])+n[1]*(q[1]-a[1]);return[clipH(P,f),clipH(P,q=>-f(q))].filter(Q=>Q.length>=3&&Math.abs(C.polyArea(Q))>1e-6)};
  let WN=Infinity;/* mod:wandhoehe */const put=(k,id,P,zb)=>{let parts=[P];for(const l of lines)parts=parts.flatMap(Q=>split(Q,l));for(const Q of parts){const b=B(k);prismV(b.a,b.ids,id,Q,zb,p=>Math.max(zb+.01,Math.min(WN,zt(p))))}};
  for(const w of M.walls.filter(w=>w.lv===top.id)){const isS=sel===w.id||hl.has(w.id),hasD=C.WT[w.type].layers.some(l=>l[0]==='daemm'),z0=top.z,i0=ti===0;WN=C.wandTief(w)?z0+w.h:Infinity;
   const key=(l)=>isS?'sel':(M.pv==='umbau'&&w.ab)?'abbr':(M.pv==='umbau'&&C.hasB()&&(w.ph||'n')==='n')?'neu':l;/* mod:phasen2 */
   C.wallPieces(w,(k,p,m)=>{if(C.noIso&&hasD&&k>m.I.core)return;put(key(m.l[0]),w.id,p,k>m.I.core&&i0?z0-slabT:z0)},{lap:true});
   const I=C.infC.get(w.id);for(const o of C.opsOf(w)){const lo=o.t-o.w/2,hi=o.t+o.w/2;I.ly.forEach((l,k)=>{if(C.noIso&&hasD&&k>I.core)return;const p=[C.pt(I,lo,I.d[k]),C.pt(I,hi,I.d[k]),C.pt(I,hi,I.d[k+1]),C.pt(I,lo,I.d[k+1])],kk=key(l[0]);
    if(o.sill>0.01){const b=B(kk);prismV(b.a,b.ids,w.id,p,k>I.core&&i0?z0-slabT:z0,()=>z0+o.sill)}const zs=z0+o.sill+o.h;if(Math.min(WN,...p.map(zt))>zs+.01)put(kk,w.id,p,zs)})}}}
 meshes(model3,pick,bk)});

// Eigenschaften: Treppe und Dach
const sel_=(k,v,arr)=>`<select data-tx="${k}">${arr.map(([a,b])=>`<option value="${C.esc(String(a))}" ${String(a)===String(v)?'selected':''}>${C.esc(b)}</option>`).join('')}</select>`;
const inp=(k,v,step=1)=>`<input type="number" data-tx="${k}" value="${v}" step="${step}">`;
C.HOOKS.props.push((el,id)=>{if(!el||!id)return;const k=C.kindOf(id);
 if(k==='stair'){const I=stairInfo(el),c=I.c,fx=fxOf(el),f=fx.form,ok=I.sm>=0.62-1e-4&&I.sm<=0.64+1e-4,G=I.G;
  let h=`<p class="ttl">Treppe ${C.esc(el.id)}</p><p class="sub">${FNAME[f]}, ${c.n} Steigungen</p>`+C.row('Form',sel_('stf',f,FORMS));
  if(TURN(f)||f==='wendel')h+=C.row('Drehung',sel_('stdr',fx.dr||'l',[['l','links (Gegenuhrzeiger)'],['r','rechts (Uhrzeiger)']]));
  if(TURN(f))h+=C.row(f==='L'||f==='U'?'Podest nach Stufe':'Stufen vor Wendelung',inp('stn1',f==='L'||f==='U'?G.n1-1:G.n1));
  if(f==='U'||f==='v2')h+=C.row('Treppenauge cm',inp('stau',Math.round((fx.au??.20)*100)));
  if(f==='v4')h+=C.row('Innenradius cm',inp('stau',Math.round((fx.au??.12)*100)));
  if(f==='wendel')h+=C.row('Spindel Ø cm',inp('stsp',Math.round((fx.sp??.20)*100)));
  h+=C.row('Breite cm',C.num('sw',C.cm(el.w)))+C.row('Auftritt cm',C.num('sg',(c.g*100).toFixed(1),.5))+C.row('Steigung',`<output>${(c.r*100).toFixed(1)} cm</output>`)+
   C.row('Schrittmass',`<output style="color:${ok?'#1a7f37':'#b42318'}">${(I.sm*100).toFixed(1)} cm ${ok?'✓':'(62–64)'}</output>`)+C.row('Lauflinie',`<output>${C.fm(G.tot)} m</output>`)+
   C.row('Durchgangshöhe',`<output style="color:${I.dh>=2.1-1e-3?'#1a7f37':'#b42318'}">${isFinite(I.dh)?C.fm(I.dh)+' m':'frei'}</output>`)+C.row('Deckenloch ab Stufe',inp('stloch',+el.loch||1))+(STX.bauProps?STX.bauProps(el):'')/* mod:treppebau */+
   `<div class="btns"><button class="ib${el.hl&&el.hl.l?' on':''}" data-act="hll">Handlauf links</button><button class="ib${el.hl&&el.hl.r?' on':''}" data-act="hlr">Handlauf rechts</button></div><div class="btns">${f==='gerade'?'<button class="ib" data-act="turn">Laufrichtung drehen</button>':'<button class="ib" data-txa="mir">Spiegeln</button>'}<button class="ib rot" data-act="del">Löschen</button></div>`+
   `<p class="sub">Schrittmass 2 h + a = 62–64 cm, Steigung höchstens 19 cm, Durchgangshöhe 2.10 m lotrecht über den Stufenvorderkanten.</p>`;return h}
 if(k==='roof'){const R=el,RG=C.roofGeo(),top=C.M.levels[C.M.levels.length-1],st=R.typ==='sattel'||R.typ==='walm'||R.typ==='pult';
  let h=`<p class="ttl">Dach</p><p class="sub">${RG?(RG.lbl||(TYPN[RG.typ]||'Dach'))+' über '+C.esc(top.name):'kein Dach'}</p>`+C.row('Dachform',C.opt('rtyp',R.typ,[['sattel','Satteldach'],['walm','Walmdach'],['pult','Pultdach'],['flach','Flachdach'],['kein','kein Dach']]));
  if(st){h+=C.row('Neigung °',C.num('rneig',R.neig));if(R.typ==='sattel')h+=C.row('First',C.opt('rfirst',R.first,[['x','Ost–West'],['y','Nord–Süd']]));
   if(R.typ==='pult')h+=C.row('Hohe Seite',sel_('rhoch',(R.first==='y'?'y':'x')+(R.hoch===-1?'-':'+'),[['x+','Nord'],['x-','Süd'],['y+','Ost'],['y-','West']]));
   if(R.typ==='walm')h+=`<p class="sub">First automatisch längs, Walme gleich geneigt.</p>`;
   h+=C.row('Vorsprung',C.num('rvor',C.cm(R.vor)))+C.row('Kniestock',C.dach3d&&C.dach3d.kniestock()!=null?`<input type="number" data-tx="d3knie" value="${Math.round(C.dach3d.kniestock()*100)}" step="1" title="OK Dachgeschossboden bis Fassadenflucht / OK Dach (wie die Prüfung)">`/* mod:dach3d gemessen */:C.num('rknie',C.cm(R.knie||0)))}
  h+=C.row('Dachstärke',C.num('rdicke',C.cm(R.dicke)));
  if(st){h+=`<div class="btns"><button class="ib${R.dg?' on':''}" data-txa="rdg">Dachgeschoss unter Schräge</button></div><p class="sub">${R.dg?'Das Dach liegt auf dem Boden von «'+C.esc(top.name)+'» (mit Kniestock). Wände gehen bis unter das Dach, Linie 1.50 m und Flächen im Grundriss.':(C.dach3d?'Ein: neues Geschoss «Dachgeschoss» mit Kniestock- und Giebelwänden (Typ der Aussenwände darunter). Aus: Kaltdach, Wände trotzdem bis unters Dach.'/* mod:dach3d */:'Ein: oberstes Geschoss ist das Dachgeschoss, ohne Decke.')}</p>`;
   if(R.typ!=='walm')h+=`<div class="btns"><button class="ib" data-act="dfs">+ Dachfenster Süd</button><button class="ib" data-act="dfn">+ Dachfenster Nord</button>${(R.df||[]).length?`<button class="ib rot" data-act="dfx">Dachfenster entfernen</button>`:''}</div>`;
   h+=`<div class="btns"><button class="ib" data-txa="gb+:schlepp">+ Schleppgaube</button><button class="ib" data-txa="gb+:giebel">+ Giebelgaube</button></div>`;
   const sides=R.typ==='pult'?[]:(RG&&RG.X!==false?[[-1,'Süd'],[1,'Nord']]:[[-1,'West'],[1,'Ost']]);
   (R.gb||[]).forEach((g,i)=>{h+=`<div class="tdgb" style="border-top:1px solid #e5e7eb;margin-top:6px;padding-top:4px"><p class="sub"><b>Gaube ${i+1}</b> <button class="ib rot" data-txa="gbx:${i}" style="float:right">×</button></p>`+C.row('Art',sel_('gb:'+i+':typ',g.typ||'schlepp',[['schlepp','Schleppgaube'],['giebel','Giebelgaube']]))+(sides.length?C.row('Dachseite',sel_('gb:'+i+':side',g.side<0?-1:1,sides)):'')+
    C.row('Lage %',inp('gb:'+i+':s',Math.round((g.s??.5)*100)))+C.row('Breite cm',inp('gb:'+i+':w',Math.round((g.w||1.6)*100)))+C.row('Höhe Front cm',inp('gb:'+i+':h',Math.round((g.h||1.3)*100)))+'</div>'})}
  if(RG)h+=C.row('Traufe',`<output>+${C.fm(RG.zE)}</output>`)+C.row(RG.a>0?(R.typ==='pult'?'Hohe Seite':'First'):'OK Dach',`<output>+${C.fm(RG.zF)}</output>`);
  return h+`<p class="sub">Masse in cm. Dachflächen und Giebel passen sich dem obersten Geschoss an. Kamin: Mindesthöhe nach VKF/LRV für jede Dachform.</p>`}});
const props=document.getElementById('props');
props.addEventListener('change',e=>{const k=e.target.dataset.tx;if(!k)return;const id=C.sel,el=id&&C.findAny(id),v=e.target.value;if(!el)return;
 if(k==='stf'){if(v==='gerade'){delete el.fx}else{el.fx={...(el.fx||{}),form:v,dr:(el.fx&&el.fx.dr)||'l'};delete el.fx.n1}}
 else if(k==='stdr'){el.fx=el.fx||{form:'gerade'};el.fx.dr=v}
 else if(k==='stn1'){const f=fxOf(el).form;el.fx.n1=Math.max(0,+v||0)+(f==='L'||f==='U'?1:0)}
 else if(k==='stau'){el.fx.au=Math.max(.02,(+v||0)/100)}else if(k==='stsp'){el.fx.sp=Math.max(.1,(+v||0)/100)}
 else if(k==='stloch'){el.loch=Math.max(1,Math.round(+v||1));delete el.lochA}
 else if(k==='stschr'){const m=(+v||0)/100;if(m>0)el.schr=Math.max(.05,m);else delete el.schr}
 else if(k==='rhoch'){el.first=v[0];el.hoch=v[1]==='-'?-1:1}
 else if(k.startsWith('gb:')){const [,i,f]=k.split(':'),g=(el.gb||[])[+i];if(!g)return;if(f==='typ')g.typ=v;if(f==='side')g.side=+v;if(f==='s')g.s=Math.max(0,Math.min(1,(+v||0)/100));if(f==='w')g.w=Math.max(.8,(+v||0)/100);if(f==='h')g.h=Math.max(.8,(+v||0)/100)}
 else return;C.commit()});
// Pultdach: flachere Vorgabe beim Wechsel
props.addEventListener('change',e=>{if(e.target.dataset.k!=='rtyp')return;const R=C.M.roof;if(R.typ==='pult'&&(+R.neig||35)>20){R.neig=12;C.commit()}});
props.addEventListener('click',e=>{const b=e.target.closest('[data-txa],[data-act="turn"]');if(!b)return;const a=b.dataset.txa,el=C.sel&&C.findAny(C.sel);if(!el)return;
 if(a==='mir'){el.fx.dr=el.fx.dr==='r'?'l':'r';C.commit();C.say('Treppe gespiegelt.');return}
 if(a==='rdg'){if(C.dach3d){el.kalt=el.dg?1:0;C.dach3d.dg(!el.dg);return}/* mod:dach3d eigenes Geschoss «Dachgeschoss» */el.dg=!el.dg;if(el.dg&&!(+el.knie))el.knie=.9;C.commit();C.say(el.dg?'Dachgeschoss: Dach auf dem Boden des obersten Geschosses, Kniestock '+C.cm(el.knie)+' cm.':'Dachgeschoss aus: Decke über dem obersten Geschoss.');return}
 if(a&&a.startsWith('gb+:')){addGaube(a.slice(4));return}
 if(a&&a.startsWith('gbx:')){el.gb.splice(+a.slice(4),1);C.commit();return}});
function addGaube(typ){const R=C.M.roof;if(R.typ==='flach'||R.typ==='kein'){R.typ='sattel'}R.gb=R.gb||[];const n=R.gb.length;R.gb.push({typ,side:-1,s:Math.min(.85,.3+n*.25),w:typ==='giebel'?1.4:2.0,h:1.3});C.commit();C.say((typ==='giebel'?'Giebelgaube':'Schleppgaube')+' gesetzt – rechts Lage, Breite und Höhe anpassen.');return R.gb[n]}

// Werkzeug Treppe: Form wählen
C.HOOKS.toolOpt.push(t=>{if(t!=='treppe')return'';return '<h4>Treppenform</h4>'+FORMS.map(([k,n])=>`<button class="tpl ${CUR.form===k?'on':''}" data-stfx="${k}">${n}</button>`).join('')+
 (CUR.form!=='gerade'?`<div class="seg"><button data-stdr="l" class="${CUR.dr==='l'?'on':''}">Drehung links</button><button data-stdr="r" class="${CUR.dr==='r'?'on':''}">rechts</button></div>`:'')+(C.treppe3?'':'<p class="sub">Antritt klicken, dann Richtung des ersten Laufs.</p>')});// mod:treppe3 eigener Hinweis
document.getElementById('topt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.stfx){CUR.form=b.dataset.stfx;C.toolOpt()}if(b.dataset.stdr){CUR.dr=b.dataset.stdr;C.toolOpt()}});

// Befehle
C.HOOKS.commands.push((s)=>{const R=C.M.roof;
 let m=s.match(/^(walmdach|pultdach)(?:\s+(\d{1,2})\s*°?)?$/);if(m){R.typ=m[1]==='walmdach'?'walm':'pult';if(m[2])R.neig=+m[2];else if(R.typ==='pult'&&(+R.neig||35)>20)R.neig=12;C.commit();return (R.typ==='walm'?'Walmdach ':'Pultdach ')+R.neig+'°.'}
 if(/^dachgeschoss( ein| aus)?$/.test(s)&&!C.dach3d){/* mod:dach3d übernimmt */R.dg=!/aus$/.test(s);if(R.typ==='flach'||R.typ==='kein')R.typ='sattel';if(R.dg&&!(+R.knie))R.knie=.9;C.commit();return R.dg?'Dachgeschoss unter Schräge, Kniestock '+C.cm(R.knie)+' cm.':'Dachgeschoss aus.'}
 if(/^(schleppgaube|giebelgaube)$/.test(s)){addGaube(s.startsWith('giebel')?'giebel':'schlepp');return 'Gaube gesetzt.'}
 m=s.match(/^(gerade treppe|podesttreppe l|podesttreppe u|l-treppe|u-treppe|viertelgewendelt\w*|halbgewendelt\w*|wendeltreppe)$/);if(m){const k=/^gerade/.test(s)?'gerade':/l$/.test(s)||/^l-/.test(s)?'L':/u$/.test(s)||/^u-/.test(s)?'U':/^viertel/.test(s)?'v4':/^halb/.test(s)?'v2':'wendel';CUR.form=k;C.setTool('treppe');C.toolOpt();return 'Treppe: '+FNAME[k]+' – Antritt klicken, dann Laufrichtung.'}
 if(/^treppe\w* prüf\w*$/.test(s)){return C.M.stairs.map(st=>{const I=stairInfo(st);return `${st.id}: ${FNAME[fxOf(st).form]}, Schrittmass ${(I.sm*100).toFixed(1)} cm, Durchgangshöhe ${isFinite(I.dh)?C.fm(I.dh)+' m':'frei'}`}).join(' · ')||'Keine Treppe.'}
});
