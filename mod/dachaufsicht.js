import {pcLaden} from './pcladen.js';
// mod:dachaufsicht – Dachaufsicht 1:50 aus dem Modell (Christian 25.12.2026: «Es bräuchte noch einen Plan, Dachaufsicht. Den müssen wir
// automatisch generieren, wenn man ein Attika-Geschoss hat oder ein Dachgeschoss»). Vorlage: 617 (WG3) 013.
// Christian 25.12.2026 06:50: «noch nicht unter Plänen, sondern bei den Grundrissen, dass ich dort noch reinzeichnen kann».
// 1. Sobald über dem obersten Geschoss ein Dach liegt, steht links zuoberst bei den Grundrissen «Dachaufsicht» (Ebene '~DA', C.lvOf kennt
//    sie, M.levels nicht). Darin: Dachrand ziehen (dach4), Dachfenster, Kamin, Masse, Text, Symbole. Was lv '~DA' trägt, gehört dorthin.
// 2. «Planblatt» legt sie 1:50 mit Tabelle aufs Blatt (M.dp {id:'a',t:'a',txt}, S.dp='a', mod/detailplan.js EX). Gezeichnet wird von unten
//    nach oben, was von oben sichtbar ist: Terrassen und Balkone (mod/huelle, tuer5, terrasse3, gefaelle6), darüber das Dach.
// 3. Nur was im Modell steht. Dachrand, Abläufe des Flachdachs, PV, Schneefang … stehen rot «offen» in der Tabelle.
const C=window.CAD,H=C.HOOKS,Z=C.z20,DP=C.detailplan,Y=C.SYMB;
const {li,po,re,da,tx,HOF,m,rot,kanten,sauber}=Z,{ring,glatt,platz,kette,umrissMasse}=DP;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],
 len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},mitte=P=>mul(P.reduce(add,[0,0]),1/P.length),F=P=>Math.abs(C.polyArea(P));
const esc=s=>C.esc(String(s??'')),f1=v=>(+v).toFixed(1),kz=z=>C.kote(z).replace(/^\+0\.00$/,'±0.00'),cmT=v=>String(Math.round(v*1000)/10),MI=' text-anchor="middle" dominant-baseline="central"';
let PC=null;pcLaden().then(x=>{PC=x;C.pbUI&&C.pbUI()}).catch(()=>{});
const top=()=>C.M.levels[C.M.levels.length-1];
const dach=()=>{if(!C.M||!C.M.levels.length||!C.M.roof||C.M.roof.typ==='kein')return null;const R=C.roofGeo();return R&&!R.fail&&R.solids.some(s=>s.dach)?R:null};
const xy=P=>P.map(p=>[p[0],p[1]]);
const pfad=(R,fill,w,x='')=>`<path d="${R.map(r=>'M'+r.map(Z.pf).join('L')+'Z').join('')}" fill="${fill}" fill-rule="evenodd" stroke="${w?'#111':'none'}"${w?` stroke-width="${C.lw(w)}" stroke-linejoin="round"`:''}${x}/>`;
const verein=L=>{L=L.filter(R=>F(R[0])>1e-4);if(!L.length)return[];if(PC)try{return PC.union(...L.map(R=>R.map(ring))).map(g=>g.map(r=>glatt(r.slice(0,-1))).filter((r,i)=>!i||F(r)>.01))}catch(e){}return L};
// Schlitze ohne Breite (Stoss zweier Brüstungsstücke): Spitze, an der der Umriss umkehrt, weg
const spitzWeg=P=>{const Q=glatt(P);for(let ch=true;ch&&Q.length>3;){ch=false;for(let i=0;i<Q.length;i++){const a=Q[(i+Q.length-1)%Q.length],b=Q[i],c=Q[(i+1)%Q.length],u=sub(b,a),v=sub(c,b);if(len(v)<.004||dot(nrm(u),nrm(v))<-.985){Q.splice(i,1);ch=true;break}}}return Q},klar=A=>A.map(R=>R.map(spitzWeg).filter((r,i)=>r.length>2&&(!i||F(r)>.01)));
const ohne=(A,B)=>{if(!PC||!A.length||!B.length)return A;try{return PC.difference(A.map(R=>R.map(ring)),...B.map(R=>[R.map(ring)])).map(g=>g.map(r=>glatt(r.slice(0,-1)))).filter(g=>g[0].length>2&&F(g[0])>.02)}catch(e){return A}};
const drin=(p,A)=>A.some(R=>C.inPoly(p,R[0])&&!R.slice(1).some(r=>C.inPoly(p,r)));

/* ================= 1. Geometrie ================= */
// Dachflächen: Körper mit gleicher Ebene zusammengefasst {R:[Ringe],z(p),g:[dz/dx,dz/dy]}
function flaechen(RG){const G=[];for(const S of RG.solids){if(!S.dach||S.lay)continue;const P=S.top,i=1;let e=null;for(let j=i+1;j<P.length;j++){const a=sub(P[1],P[0]),b=sub(P[j],P[0]),d=cr(a,b);if(Math.abs(d)>1e-6){const za=P[1][2]-P[0][2],zb=P[j][2]-P[0][2],gx=(za*b[1]-zb*a[1])/d,gy=(a[0]*zb-b[0]*za)/d;e={g:[gx,gy],c:P[0][2]-gx*P[0][0]-gy*P[0][1]};break}}if(!e)continue;
  const q=xy(P),x=G.find(x=>len(sub(x.g,e.g))<.002&&Math.abs(x.z(q[0])-P[0][2])<.01);if(x)x.T.push([q]);else G.push({...e,T:[[q]],z:p=>e.c+e.g[0]*p[0]+e.g[1]*p[1]})}
 for(const x of G)x.R=RG.typ==='flach'&&RG.poly&&(G.length===1||RG.entw)?(RG.entw&&G.length>1?[C.dachw.halb(RG.innen,RG.entw.d,RG.entw.tm,dot(x.g,RG.entw.d)<0?1:-1)]:[(RG.rand?RG.innen:RG.poly).slice()/* mod:flachdach Belag innerhalb des Dachrands */]).map(q=>[q]):verein(x.T);return G}
function lifte(){const L=[];for(const e of (C.M.symb||[]).filter(e=>e.s==='lift'&&!e.ab)){const k=C.lift&&C.lift.kopf(e);if(!k)continue;const f=Y.symXf(e),[w,d]=Y.symSize(e),[a,b,c,g]=k.t,v=k.dicke;L.push({P:re(-g-v,-c-v,w+b+v,d+a+v).map(f),ok:k.ob+v,n:'Liftüberfahrt'})}return L}
const ART={kamin:'Kamin',lueftung:'Lüftung',schacht:'Schacht'};
let GC={k:'',v:null};
function geo(){const RG=dach();if(!RG)return null;const key=C.VER+'|'+!!PC;if(GC.k===key&&PC)return GC.v;C.joints();
 const D=flaechen(RG),GB=(RG.gaub||[]).filter(g=>!g.err).map(g=>[[g.sA,g.cf],[g.sB,g.cf],[g.sB,g.cEnd],[g.sA,g.cEnd]].map(q=>g.X?q:[q[1],q[0]]));
 /* Aussparung unter einer Gaube ist von oben kein Loch */if(GB.length)for(const x of D)x.R=x.R.map(R=>R.filter((q,i)=>!i||!GB.some(g=>C.inPoly(mitte(g),q))));
 const dachR=RG.rand?(RG.platten||[]).length?verein([[RG.poly.slice()],...RG.platten.map(p=>[p.P])]):[[RG.poly.slice()]]/* mod:flachdach Vordach zählt zum Umriss */:verein(D.flatMap(x=>x.R)),A=C.huelle&&C.huelle.ana?C.huelle.ana():null,LV=C.M.levels,S=[];
 LV.forEach((l,i)=>{if(i)for(const t of (A?A.terr:[]).filter(t=>t.hi.id===l.id)){const g=C.gelP?C.gelP(t):null;if(!g||!g.deck.length)continue;const b=t.s.rand==='bruestung'&&C.tuer5&&C.tuer5.bruGeo?C.tuer5.bruGeo(t):null,deck=klar(verein(C.huelle.mitLoch(g.deck))),rd=klar(b?b.outline.map(P=>P.map(r=>len(sub(r[0],r[r.length-1]))<1e-9?r.slice(0,-1):r)):C.huelle.mitLoch(g.par||[]));S.push({i,l,t,deck,rd,alle:verein([...deck,...rd])})}});
 // was höher liegt, verdeckt: Geschosse darüber, Terrassen darüber, Dach
 const fuss=LV.map(l=>{try{const E=C.dach4.baseEdges(l.id);return E&&E.length>2?[[E.map(e=>[e.a[0],e.a[1]])]]:[]}catch(e){return[]}});
 for(const s of S)s.sicht=ohne(s.deck,[...S.filter(q=>q.i>s.i).flatMap(q=>q.alle),...fuss.filter((_,i)=>i>=s.i).flat(),...dachR,...s.rd]);
 const zeigt=S.filter(s=>s.sicht.length),U=verein([...dachR,...zeigt.flatMap(s=>s.alle)]);
 const T=[];if(RG.typ!=='flach')for(const s of RG.solids)if(s.dfen&&!s.gaube){const f=(C.M.roof.df||[])[T.filter(x=>x.df).length]||{};T.push({P:xy(s.top),n:'DF',df:1,t:cmT(f.w||.78)+' / '+cmT(f.h||1.18)})}
 for(const k of C.M.kamine||[])if(!k.ab)T.push({id:k.id,P:C.kRect(k),n:ART[k.art||'kamin']||'Dachaufbau',ok:C.kOK(k),x:1});T.push(...lifte());
 const v={RG,D,dachR,GB,S:zeigt,fuss,U,T,rinne:RG.solids.filter(s=>s.rinne).map(s=>xy(s.top)),gaub:RG.solids.filter(s=>s.gaube&&s.mat==='daemm').sort((a,b)=>Math.max(...a.top.map(p=>p[2]))-Math.max(...b.top.map(p=>p[2]))).map(s=>xy(s.top)),
  dw:(C.huelle&&C.huelle.pipes?C.huelle.pipes():[]).filter(x=>x.g.via==='rinne'||x.g.via==='flachdach')};
 GC={k:key,v};return v}

/* ================= 2. Zeichnen ================= */
const block=(p,T,x='')=>{const c=C.W2S(p),h=C.T(2);return`<g${x}>`+T.map((t,i)=>`<text x="${f1(c[0])}" y="${f1(c[1]+h*1.35*(i-(T.length-1)/2)+h*.35)}" text-anchor="middle" font-size="${f1(h)}" font-family="${C.FONT}"${i?'':' font-weight="700"'}>${esc(t)}</text>`).join('')+'</g>'};
const kasten=(p,b,h)=>[[p[0]-b/2,p[1]-h/2],[p[0]+b/2,p[1]-h/2],[p[0]+b/2,p[1]+h/2],[p[0]-b/2,p[1]+h/2]];
function pfeil(p,g,l){const u=mul(nrm(g),-1),n=[-u[1],u[0]],a=sub(p,mul(u,l/2)),b=add(p,mul(u,l/2)),h=m(2.4);return li([a,b],.18)+po([b,add(sub(b,mul(u,h)),mul(n,h*.32)),sub(sub(b,mul(u,h)),mul(n,h*.32))],'#111',.1)}
function zeichneDach(){const G=geo();if(!G)return null;const {RG,D,T}=G,steil=RG.typ!=='flach',hin=[...G.GB];let o='';
 // Terrassen und Balkone von unten nach oben, dazwischen verdeckt der Umriss der Geschosse
 const A=C.huelle.ana();C.M.levels.forEach((l,i)=>{for(const s of G.S.filter(s=>s.i===i)){for(const R of s.deck)o+=pfad(R,s.t.s.belag==='gruen'?'#eef5e6':'#f6f6f4',.18,' data-daterr="1"');
   const el=(C.M.terrasse||[]).find(e=>e.lv===l.id);for(const R of s.rd)o+=pfad(R,'#fff',.25,' data-darand="1"');if(C.t3)o+=C.t3.plan(s.t,A,'#111','');if(C.gef6&&C.gef6.plan)o+=C.gef6.plan(s.t,'#111',el?el.id:'')}
  if(C.gelPlan)o+=C.gelPlan(l.id);if(G.S.some(s=>s.i<=i))for(const R of G.fuss[i])o+=pfad(R,'#fff',0)});
 for(const r of G.rinne)o+=po(r,'#fff',.18,' data-darinne="1"');
 if(RG.rand)o+=pfad([RG.poly],'#f0efec',.18,' data-davordach="1" data-id="DACH" pointer-events="all"');for(const p of RG.platten||[])o+=pfad([p.P],'#f0efec',.18,' data-dakrag="1" data-id="DACH" pointer-events="all"');
 for(const x of D)for(const R of x.R)o+=pfad(R,'#dedede',.25,' data-daflaeche="1" data-id="DACH" pointer-events="all"');
 if(RG.rand&&C.flachdach)for(const q of RG.solids.filter(q=>q.rand))o+=po(xy(q.top),'#fff',.18,' data-dachrand="1"');
 if(RG.entw)o+=C.dachw.plan(RG);
 o+=DP.wandUnten(top().id);
 for(const g of G.gaub)o+=po(g,'#cfcfcf',.25,' data-dagaube="1"');
 for(const R of G.dachR)o+=pfad(R,'none',.5,' data-dadach="1"').replace('#111',C.sel==='DACH'?'#0a84ff':'#111');

 // Dachfenster, Kamine, Lüftung, Liftüberfahrt
 for(const t of T){o+=po(t.P,'#fff',.35,' data-daauf="1"');if(t.x)o+=li([t.P[0],t.P[2]],.13)+li([t.P[1],t.P[3]],.13);hin.push(t.P);const b=Math.max(...t.P.map(p=>p[1])),c=mitte(t.P),z=t.df?t.t:'OK '+kz(t.ok);/* Name und Grösse des Kamins schreibt mod/inline.js an (anklickbar) */const eig=!!t.id;o+=(eig?'':tx([c[0],b],t.n,2,HOF()+' text-anchor="middle"',0,-3.4))+tx([c[0],b],z,1.8,HOF()+' text-anchor="middle"',0,eig&&!C.PRINTING?-4:-1)}
 // First, Grate und Höhen
 if(steil){let hi=null,ti=null;const Kn=D.flatMap(x=>x.R.flatMap(R=>kanten(sauber(R[0])).map(k=>({...k,za:x.z(k.a),zb:x.z(k.b)}))));const zM=Math.max(...Kn.flatMap(k=>[k.za,k.zb])),zT=Math.min(...Kn.flatMap(k=>[k.za,k.zb]));
  for(const k of Kn){if(Math.abs(k.za-zM)<.02&&Math.abs(k.zb-zM)<.02&&(!hi||k.L>hi.L+.01))hi=k;if(Math.abs(k.za-zT)<.02&&Math.abs(k.zb-zT)<.02&&(!ti||k.L>ti.L+.01))ti=k}
  if(hi){const u=hi.u[0]<-1e-6||Math.abs(hi.u[0])<1e-6&&hi.u[1]<0?mul(hi.u,-1):hi.u,a=u===hi.u?hi.a:hi.b;o+=dreh(add(a,mul(u,m(4))),u,'First '+kz(zM),1)}
  if(ti){const u=ti.u[0]<-1e-6||Math.abs(ti.u[0])<1e-6&&ti.u[1]<0?mul(ti.u,-1):ti.u,a=u===ti.u?ti.a:ti.b,innen=dot([-u[1],u[0]],ti.d)<0;o+=dreh(add(a,mul(u,m(4))),u,'Traufe '+kz(zT),innen?1:-2.8)}}
 for(const x of D)for(const R of x.R){const p=platz(R,steil?hin:[...hin,...DP.wandRinge(top().id)])||platz(R,hin);if(!p||p.d<m(5))continue;const fl=F(R[0])-R.slice(1).reduce((s,r)=>s+F(r),0);
  if(steil){const g=len(x.g);if(g>.01){const l=Math.min(2.5,p.d*1.5);o+=pfeil(p.p,x.g,l);const u=nrm(x.g),n=[-u[1],u[0]],qu=Math.abs(n[0])<=.4,s=(qu?n[1]:n[0])<0?-1:1;o+=tx(add(p.p,mul(n,s*m(qu?2.6:1.5))),Math.round(Math.atan(g)*1800/Math.PI)/10+'°',2.4,HOF()+` text-anchor="${qu?'middle':'start'}"`+' dominant-baseline="central"')}}
  else o+=block(p.p,['Flachdach','OK '+kz(x.z(p.p)),C.fm(fl)+' m²'],' data-datxt="1"')}
 // Terrassen anschreiben, wo man sie sieht
 for(const s of G.S){const g=s.sicht.slice().sort((a,b)=>F(b[0])-F(a[0]))[0],it=C.t3?C.t3.items(s.t).map(x=>kasten(x.p,1.2,.8)):[],pf=C.gef6?C.gef6.felder(s.t).flatMap(f=>[kasten(mul(add(f.a,f.b),.5),Math.max(.6,Math.abs(f.a[0]-f.b[0])+.4),Math.max(.6,Math.abs(f.a[1]-f.b[1])+.4))]):[];if(!g)continue;const p=platz(g,[...it,...pf]);if(!p||p.d<m(6))continue;
  const nm=(C.zkName&&C.zkName(s.t))||name(s);o+=block(p.p,[nm,'OK '+kz(C.okBelag?C.okBelag(s.t,p.p):s.t.ok)],' data-datxt="1"')}
 // Rinnen und Fallrohre
 G.rinne.forEach(r=>{const K=kanten(sauber(r)).sort((a,b)=>b.L-a.L)[0];if(!K||K.L<.6)return;const c=mitte(r),in0=mitte(G.dachR[0][0]),n0=sub(c,in0),n=[-K.u[1],K.u[0]],s=dot(n,n0)<0?-1:1,p=add(add(c,mul(K.u,K.L*.22)),mul(n,s*(.08+m(2.4))));let u=K.u[0]<-1e-6||Math.abs(K.u[0])<1e-6&&K.u[1]<0?mul(K.u,-1):K.u;o+=dreh(p,u,'Rinne',-.7,' text-anchor="middle"')});
 for(const {g} of G.dw){const n=g.n||[0,-1],r=.05,K=Array.from({length:20},(_,i)=>add(g.p,[Math.cos(i*Math.PI/10)*r,Math.sin(i*Math.PI/10)*r]));/* unter dem Dach gestrichelt */const u=drin(g.p,G.dachR);let k=g.p,j=0;while(j++<60&&(drin(k,G.dachR)||G.rinne.some(q=>C.inPoly(k,q))))k=add(k,mul(n,.05));k=add(k,mul(n,m(2)));o+=po(K,u?'none':'#fff',.25,(u?da(.8,.5):'')+' data-dadw="1"')+(g.da?''/* schreibt mod:huelle beim Ablauf an */:tx(k,'DW',1.8,HOF()+MI))}
 return o+masse(G)}
const dreh=(p,u,t,dy,x='')=>{const q=C.W2S(p),w=C.txtW(u),um=C.txtW.kehrt(u)/* Plan gedreht: Schrift bleibt lesbar am gleichen Ort */,k=C.T(2);if(um&&!/text-anchor/.test(x))x+=' text-anchor="end"';return`<text transform="translate(${f1(q[0])},${f1(q[1])}) rotate(${f1(w)})" y="${f1(um?C.T(dy)+k*.72:-C.T(dy))}" font-size="${f1(k)}" font-family="${C.FONT}"${x}${HOF()}>${esc(t)}</text>`};
const AUSS=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;
function name(s){const r=C.M.rooms.find(r=>r.lv===s.l.id&&!r.ab&&AUSS.test(r.name||'')&&s.sicht.some(R=>C.inPoly(C.centroid(R[0]),r.poly)));if(r)return r.name;return s.t.s.belag==='platten'?'Terrasse':s.t.s.belag==='kies'?'Flachdach Kies':'Flachdach begrünt'}
// Dachmasse, Gesamtmasse, dazu Grösse und Abstand zum nächsten Dachrand für jeden Aufbau
function masse(G){const R=G.dachR.map(r=>r[0]),U=G.U.map(r=>r[0]),gleich=Math.abs(U.reduce((s,r)=>s+F(r),0)-R.reduce((s,r)=>s+F(r),0))<.1;let o=umrissMasse(R);if(!gleich)o+=umrissMasse(U,24,1.5);
 const Q=[];for(const P0 of [...G.T.map(t=>t.P),...G.GB]){const u0=nrm(sub(P0[1],P0[0]));for(const u of [u0,[-u0[1],u0[0]]]){const n=[-u[1],u[0]],c=mitte(P0),tu=P0.map(p=>dot(p,u)),tn=P0.map(p=>dot(p,n)),a=Math.min(...tu),b=Math.max(...tu);
  const aus=(q,k)=>{let d=1e9;const p=add(mul(u,q),mul(n,dot(c,n)));for(const P of R)for(let i=0;i<P.length;i++){const v=sub(P[(i+1)%P.length],P[i]),w=cr(mul(u,k),v);if(Math.abs(w)<1e-9)continue;const x=cr(sub(P[i],p),v)/w,y=cr(sub(P[i],p),mul(u,k))/w;if(x>0&&y>=0&&y<=1)d=Math.min(d,x)}return d};
  const l=aus(a,-1),r=aus(b,1),K=[a,b];if(Math.min(l,r)<60&&Math.min(l,r)>.02)K.push(l<=r?a-l:b+r);const t0=Math.min(...K),t1=Math.max(...K);
  // Kette dort, wo noch keine parallele Kette liegt
  const mi=Math.min(...tn),mx=Math.max(...tn),s=[mi-m(4),mi-m(10),mx+m(10),mi-m(16),mx+m(16)].find(s=>!Q.some(q=>Math.abs(cr(q.u,u))<.05&&(z=>Math.abs(z-s)<m(5))(dot(mul(q.n,q.s),n))&&(([e,f])=>Math.min(Math.max(e,f),t1)-Math.max(Math.min(e,f),t0)>.02)([q.t0,q.t1].map(t=>dot(add(mul(q.n,q.s),mul(q.u,t)),u)))))??mi-m(4);
  Q.push({u,n,s,t0,t1});o+=kette(mul(n,s),u,K)}}
 return o}

/* ================= 3. Ebene «Dachaufsicht» über dem obersten Geschoss ================= */
// Kein Geschoss im Modell (M.levels bleibt), nur eine Zeichenebene mit eigener Kennung: Masse, Texte und Symbole darin tragen lv '~DA'.
const DA='~DA';
H.lvX=id=>{if(id!==DA)return undefined;const g=C.roofGeo(),t=top();return{id:DA,name:'Dachaufsicht',z:g&&!g.fail?(g.typ==='flach'?g.zF:g.zE)??t.z+t.h:t.z+t.h,h:1,dach:1}};
H.extX=lv=>{if(lv!==DA)return null;const G=geo();if(!G)return C.extents(top().id);const P=G.U.flatMap(r=>r[0]);return[Math.min(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1]))]};
const ebene=()=>{try{return dach()?[H.lvX(DA)]:[]}catch(e){return[]}};
H.planUnder.push(lv=>lv===DA?`<g data-da="1" data-flaeche="1" pointer-events="none">${zeichneDach()||''}</g>`:'');
// Fang: Dachrand, First, Grate, Brüstungen, Wände darunter
(H.fangLines=H.fangLines||[]).push((lv,L)=>{if(lv!==DA)return;const G=geo();if(!G)return;const R=[...G.D.flatMap(x=>x.R),...G.S.flatMap(s=>s.rd),...G.T.map(t=>[t.P]),...DP.wandRinge(top().id).map(r=>[r])];for(const r of R)for(const q of r)for(const k of kanten(q))L.push({a:k.a,b:k.b,k:'kante'})});
// Wände, Räume, Öffnungen … gehören ins Geschoss: dorthin wechseln statt unsichtbar in die Dachebene zeichnen
const NICHT=new Set(['wall','room','fenster','tuer','treppe','bogen','zeichnen','stutzen','runden','abbr','gelaender','einbau','vorh','ff','sperr']);
H.toolLv=t=>{if(C.M&&C.M.cur===DA&&NICHT.has(t)&&C.viewMode==='plan'){C.setLevel(top().id);C.say('Dieses Werkzeug zeichnet im Geschoss: '+top().name+' geöffnet.')}};
const setView=v=>(C.setView||window.__cad.setView)(v);
function oeffnen(){if(!dach())return false;if(C.viewMode!=='plan')setView('plan');C.setLevel(DA);return true}
// 3D und Modell ohne Dach: zurück ins oberste Geschoss (3D schneidet nach dem offenen Geschoss)
const weg=()=>{/* mod:dachaufsicht */if(C.M&&C.M.cur===DA&&(C.viewMode==='d3'||!dach())){C.M.cur=top().id;if(C.viewMode==='plan')C.renderPlan();C.pbUI()}};H.refresh.push(weg);
H.pbClick.unshift(k=>k==='da'?(oeffnen(),true):false);
function eintrag(){weg();const u=document.querySelector('#pbtree>[data-g="gr"]>ul');if(!u||u.querySelector('[data-pb="da:dach"]')||!ebene().length)return;const on=C.viewMode==='plan'&&C.M.cur===DA;
 const ad=u.querySelector(':scope>li.p2add');(ad||u).insertAdjacentHTML(ad?'afterend':'afterbegin',`<li data-pb="da:dach" draggable="true" class="${on?'on':''}" title="Dachaufsicht: entsteht von selbst über dem obersten Geschoss. Dach anklicken und Rand ziehen, Dachfenster, Kamin, Masse und Text setzen.">Dachaufsicht</li>`)}
{const los=()=>{const t=document.getElementById('pbtree');if(!t)return false;new MutationObserver(eintrag).observe(t,{childList:true});eintrag();return true};if(!los())H.start.push(los)}

/* ================= 4. Planblatt ================= */
H.vpx.push({k:'da',sc:50,list:()=>dach()?[['da:dach','Dachaufsicht']]:[],title:()=>'Dachaufsicht',setup(){C.viewMode='plan';C.M.cur=dach()?DA:top().id;const e=C.extents(C.M.cur)||[0,0,10,8];C.pv.cx=(e[0]+e[2])/2;C.pv.cy=(e[1]+e[3])/2}});
H.views.da={sc:50,title:()=>'Dachaufsicht',hdr:()=>'Dachaufsicht',open:oeffnen,prep(){},render(){}};
function angaben(E,z,blk){const G=geo();if(!G)return['!Kein Dach im Modell.'];const {RG,D}=G,st=RG.typ!=='flach',A=blk('Dach'),R=C.M.roof,ty=R.dt&&C.typen&&C.typen.get(R.dt),n=k=>G.T.filter(k).length,zs=D.flatMap(x=>x.R.flatMap(r=>r[0].map(x.z)));
 z(A,'form','Dachform',({flach:'Flachdach',sattel:'Satteldach',walm:'Walmdach',pult:'Pultdach'})[RG.typ]+(st?' '+[...new Set(D.map(x=>Math.round(Math.atan(len(x.g))*1800/Math.PI)/10+'°'))].join(' / '):''));
 z(A,'fl','Dachfläche'+(st?' (in der Neigung'+(G.GB.length?', ohne Abzug Gauben)':')'):''),C.fm(D.reduce((s,x)=>s+x.R.reduce((q,r)=>q+F(r[0])-r.slice(1).reduce((v,h)=>v+F(h),0),0)*Math.hypot(1,...x.g),0))+' m²');
 z(A,'ok',st?'First / Traufe OK':'OK Dach',st?kz(Math.max(...zs))+' / '+kz(Math.min(...zs)):kz(RG.zF));z(A,'auf','Dachaufbau',(ty&&ty.name?ty.name+', ':'')+cmT(+R.dicke||.41)+' cm');
 const B=blk('Entwässerung');if(st)z(B,'ri','Rinne',G.rinne.length?'gezeichnet':'');else{const w=RG.entw,a=w&&C.dachw.abl(RG);z(B,'gef','Gefälle Flachdach',w?String(Math.round(w.g*1000)/10)+' % in der Dämmung ('+cmT(w.mind)+' bis '+cmT(w.dMax)+' cm)':'');z(B,'abl','Dachwasserabläufe',a?a.D.length+' Stück':'');z(B,'nue','Notüberlauf',a?a.N.length+' Stück, '+cmT(C.dachw.NUE.b)+' / '+cmT(C.dachw.NUE.h)+' cm':'')}z(B,'dw','Fallrohre (DW)',G.dw.length?G.dw.length+' Stück':'');
 const K=blk('Ausführung');if(st){z(K,'ein','Eindeckung','');z(K,'sf','Schneefang','')}else{z(K,'ra','Dachrand (Blech, Höhe)',RG.rand?cmT(RG.zR-RG.zF)+' cm über OK Dachaufbau':'');z(K,'bel','Oberfläche (Kies, begrünt)','')}z(K,'abs','Absturzsicherung','');z(K,'pv','PV-Anlage',(C.pvAnlage&&C.pvAnlage.text&&C.pvAnlage.text())||'');z(K,'en','Entlüftungen',n(t=>t.n==='Lüftung')?n(t=>t.n==='Lüftung')+' gezeichnet':'');
 const N=['Masse waagrecht gemessen. Tragende Wände darunter gestrichelt.'];if(st)N.push('Höhen: OK Dachfläche.');return N}
DP.EX.a={titel:'Dachaufsicht',planart:'Werkplan',n:['Dachaufsicht','Dachaufsichten'],sc:'1:50',leer:'Noch kein Dach im Modell: zuerst das Dach setzen.',L:()=>dach()?[['a','']]:[],vp:()=>[['da:dach',50]],angaben};
const blatt=()=>DP.bereit.then(()=>C.say(DP.plan('a')));
C.dachaufsicht={geo,ebene,oeffnen,blatt,id:DA};
