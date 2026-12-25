import {pcLaden} from './pcladen.js';
// mod:gelbau – Geländer-Baukasten: Tragwerk, Füllung, Handlauf, eigenes Muster (Christian 22.12.2026: «Glas mit Pfosten und
// Glaseinsätzen, spezielles Metall, Streckmetall, Drahtgeflecht, eigene Struktur entwickeln und dann einpassen»).
// Eine Quelle für alles: teile(g) liefert die Einzelteile in der Geländerebene (s entlang der Kante, z Höhe, d Tiefe nach aussen);
// daraus entstehen Ansicht, Schnitt, 3D, Mengen und die Prüfung. Kein Teil wird nur gezeichnet, ohne im Modell zu sein.
// Prüfung: SIA 358:1996 Ziffer 3 13/3 14 (Höhe 1.00 m, 0.90 m nur für die Brüstung ≥ 20 cm selbst), 3 22 (keine Kugel Ø 12 cm; Norm bis 0.75 m, im Büro auf der ganzen Höhe; Beklettern
// erschweren) und BFU-Fachdokumentation 2.003 (2020), Kap. 3.3, 5.4, 5.6, 6 (Lochblech ≤ Ø 5 cm, Netze ≤ 4 cm, waagrechte Fugen ≤ 2 cm,
// 75 cm ab dem besteigbaren Bauteil). Beide liegen in «4 Admin › Normen und Richtlinien».
// Element GL…: {art, mont, h, sp:{nur Abweichungen von der Vorgabe}, begr:'Begründung bei bewusster Abweichung'}.
// Eigene Typen und Muster: C.M.geltypen [{id,name,art?,sp?,mu:{w,h,mod:'stab'|'blech',fit:'ganz'|'rand',t,el:[…]}}]; Büro: localStorage bzcad-geltypen.
const C=window.CAD;
const f2=v=>(Math.round(v*100)/100).toFixed(2),cm1=v=>String(Math.round(v*1000)/10),mm1=v=>String(Math.round(v*10000)/10);
export const ART={stak:'Staketen',glas:'Glas',streck:'Streckmetall',geflecht:'Drahtgeflecht',loch:'Lochblech',blech:'Blech geschlossen',seil:'Seile',muster:'Eigenes Muster'};
export const TRAG={pf:'mit Pfosten',ohne:'ohne Pfosten (an der Stirne)'};
export const HL={rohr:'Rechteckrohr 50/50',flach:'Flachstahl 50/10',rund:'Rundrohr Ø 42',holz:'Holz 60/40',ohne:'ohne (nur Abschluss)'};
const HLM={rohr:[.05,.05],flach:[.05,.01],rund:[.042,.042],holz:[.06,.04],ohne:[.02,.01]};// Breite, Höhe
export const FARBE={anth:['Anthrazit',0x3b4048],verz:['feuerverzinkt',0xaeb4b8],cns:['Chromstahl',0xc9cdd0],schw:['Schwarz RAL 9005',0x15171a],weiss:['Weiss RAL 9010',0xf1efe8],rost:['Corten (Rost)',0x8a4b2a],mess:['Messing/Bronze',0x9a7640]};
const BASIS={trag:'pf',pa:1.3,pb:.04,hl:'rohr',fa:'anth',ff:'',mb:.11,mh:.11};
const FD={stak:{sb:.016,sa:.12},glas:{gd:.016},streck:{ml:.062,mk:.023,ms:.003},geflecht:{gw:.04,gs:.003,gf:'diag'},loch:{ld:.01,lt:.015},blech:{bd:.003},seil:{ea:.1,ed:.005,er:'v'},muster:{ra:1}};
const JC=o=>JSON.parse(JSON.stringify(o));
// Montageplatte am Pfosten: Dicke; Grösse 110/110 wie die Büropläne 462 (Geländer Attika, Schnitt 1-1), am Geländer änderbar (sp.mb, sp.mh, 0 = keine)
export const PLATTE=.01;
export const vorgabe=art=>Object.assign({},BASIS,FD[art]||{});
export const typen=()=>(C.M&&C.M.geltypen)||[];
export const musterOf=id=>{const t=typen().find(x=>x.id===id);return t&&t.mu||null};
export function spec(el){const art=ART[el.art]?el.art:'stak',s=Object.assign(vorgabe(art),el.sp||{});s.art=art;s.m=art==='muster'?el._mu||musterOf(s.mu):null;/* _mu: Vorschau im Zeichenfenster */
 s.pa=Math.max(.3,+s.pa||1.3);s.pb=Math.max(.01,+s.pb||.04);if(!HLM[s.hl])s.hl='rohr';if(!FARBE[s.fa])s.fa='anth';if(!FARBE[s.ff])s.ff='';return s}
export const farbeF=s=>FARBE[s.ff||s.fa][1],farbeT=s=>FARBE[s.fa][1],hlMass=s=>HLM[s.hl];
export function text(el,lang){const s=spec(el),b={stak:'Staketen',glas:'Glas',streck:'Streckmetall',geflecht:'Drahtgeflecht',loch:'Lochblech',blech:'Blech',seil:s.er==='h'?'Seile waagrecht':'Seile senkrecht',muster:(typen().find(t=>t.id===s.mu)||{}).name||'Muster'}[s.art];
 if(!lang)return b;const m={stak:` ${mm1(s.sb)} mm, licht ≤ ${cm1(s.sa)} cm`,glas:` VSG ${mm1(s.gd)} mm`,streck:` ${mm1(s.ml)}×${mm1(s.mk)} mm`,geflecht:` Maschenweite ${mm1(s.gw)} mm`,loch:` Ø ${mm1(s.ld)}/${mm1(s.lt)} mm`,blech:` ${mm1(s.bd)} mm`,seil:` Ø ${mm1(s.ed)} mm alle ${cm1(s.ea)} cm`,muster:''}[s.art];
 return `${b}${m}, ${s.trag==='pf'?`Pfosten ${mm1(s.pb)} mm ≤ ${f2(s.pa)} m`:'ohne Pfosten'}, ${s.hl==='ohne'?'ohne Handlauf':'Handlauf '+HL[s.hl]}, ${FARBE[s.fa][0]}${s.ff&&s.ff!==s.fa?', Füllung '+FARBE[s.ff][0]:''}`}

/* ================= polygon-clipping (Ausschnitte im Blech vereinigen) ================= */
let PC=null;(async()=>{try{const mod={exports:await pcLaden()};PC=mod.exports.default||mod.exports;CACHE.clear();if(typen().length&&C.renderPlan)C.refresh()}catch(e){console.warn('gelbau',e)}})();

/* ================= Geometrie in der Ebene ================= */
const area=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
function clipSeg(q,R){let t0=0,t1=1;const dx=q[2]-q[0],dz=q[3]-q[1];for(const [p,r] of [[-dx,q[0]-R[0]],[dx,R[1]-q[0]],[-dz,q[1]-R[2]],[dz,R[3]-q[1]]]){if(Math.abs(p)<1e-12){if(r<-1e-9)return null;continue}const t=r/p;if(p<0){if(t>t1)return null;if(t>t0)t0=t}else{if(t<t0)return null;if(t<t1)t1=t}}
 if(t1-t0<1e-6)return null;return[q[0]+dx*t0,q[1]+dz*t0,q[0]+dx*t1,q[1]+dz*t1]}
function clipPoly(P,R){let o=P;for(const [ax,v,sg] of [[0,R[0],1],[0,R[1],-1],[1,R[2],1],[1,R[3],-1]]){const n=[];for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length],da=sg*(a[ax]-v),db=sg*(b[ax]-v);if(da>=0)n.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);n.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}o=n;if(!o.length)return null}
 return Math.abs(area(o))>1e-8?o:null}
export function segPoly(q,w){const dx=q[2]-q[0],dz=q[3]-q[1],L=Math.hypot(dx,dz)||1,nx=-dz/L*w/2,nz=dx/L*w/2;return[[q[0]+nx,q[1]+nz],[q[0]-nx,q[1]-nz],[q[2]-nx,q[3]-nz],[q[2]+nx,q[3]+nz]]}
const kreis=(x,y,r,n=32)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(2*Math.PI*i/n),y+r*Math.sin(2*Math.PI*i/n)]);
// Eckpunkte und geschlossen?/voll? eines Muster-Elements
export function umriss(e){if(e.t==='r')return{p:rect(Math.min(e.x,e.x+e.b),Math.max(e.x,e.x+e.b),Math.min(e.y,e.y+e.h),Math.max(e.y,e.y+e.h)),zu:1,f:e.f};if(e.t==='k')return{p:kreis(e.x,e.y,e.r),zu:1,f:e.f};return{p:e.p,zu:e.zu,f:e.f}}
// Muster in ein Feld [s0,s1]×[z0,z1] einpassen → {seg:Map(Breite→Strecken), poly:[…]}
export function einpassen(mu,s0,s1,z0,z1){const W=s1-s0,Hh=z1-z0,seg=new Map(),poly=[];if(!mu||!mu.el||!mu.el.length||W<.02||Hh<.02)return{seg,poly,n:0,k:1};
 const w=Math.max(.02,+mu.w||.2),ganz=mu.fit!=='rand',n=ganz?Math.max(1,Math.round(W/w)):Math.max(1,Math.ceil(W/w-1e-6)),k=ganz?W/(n*w):1,o0=ganz?0:(W-n*w)/2,kz=Hh/(+mu.h||1),R=[s0,s1,z0,z1];
 let x0=0,x1=w;const E=mu.el.map(e=>{const u=umriss(e);for(const q of u.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0])}return{u,w:Math.max(.001,+e.w||.008)}});
 const mL=Math.ceil((x1-w)/w-1e-6),mR=Math.ceil(-x0/w-1e-6),blech=mu.mod==='blech';
 for(let i=-mL;i<n+mR;i++){const X=q=>[s0+o0+(i*w+q[0])*k,z0+q[1]*kz];
  for(const {u,w:b} of E){const P=u.p.map(X);if(u.zu&&(u.f||blech)){const c=clipPoly(P,R);if(c)poly.push(c);continue}
   const m=u.zu?P.length:P.length-1;for(let j=0;j<m;j++){let a=P[j],c=P[(j+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<1e-6)continue;const v=[(c[0]-a[0])/L*b/2,(c[1]-a[1])/L*b/2];
    // an Knicken um die halbe Stabbreite verlängern, damit keine Kerbe bleibt
    if(u.zu||j>0)a=[a[0]-v[0],a[1]-v[1]];if(u.zu||j<m-1)c=[c[0]+v[0],c[1]+v[1]];const q=clipSeg([a[0],a[1],c[0],c[1]],R);if(!q)continue;
    if(blech){const cp=clipPoly(segPoly(q,b),R);if(cp)poly.push(cp)}else{if(!seg.has(b))seg.set(b,[]);seg.get(b).push(q)}}}}
 return{seg,poly,n,k}}
// Ausschnitte vereinigen (überlappende Formen = ein Loch); Inseln fallen heraus, weil sie nichts mehr hält
function vereinigen(L){if(L.length<2||!PC)return L;try{return PC.union(...L.map(p=>[[p.concat([p[0]])]])).map(m=>m[0].slice(0,-1))}catch(e){return L}}

/* ================= Teile ================= */
const CACHE=new Map();
const keyOf=(g,s)=>JSON.stringify([g.L,g.zP,g.top,g.base,g.zPost,g.zFill,g.kind,g.e0||0,g.e1||0,g.mont,g.off,g.hP,g.zu,g.ueb||0,!!g.E,s]);
export function teile(g){const s=spec(g.el),key=keyOf(g,s);let T=CACHE.get(key);if(T)return T;if(CACHE.size>300)CACHE.clear();T=bauen(g,s);CACHE.set(key,T);return T}
// Platte zwischen Pfosten und Bauteil [z0,z1,d0,d1]; nur wo dahinter etwas steht (Deckenstirn oder Brüstung)
// Glashalterung: 3 cm vor der Glasachse, dahinter bis an den Beton (innen an der Brüstung läuft das Glas vor dem Blech durch)
export const halterTief=g=>g.E&&g.mont==='seit'&&g.hP>.02?Math.max(.03,-g.off-g.wP):.03;
export function platteAn(g,s){if(!g.E||g.mont==='kons'||!(s.mb>0&&s.mh>0)||s.trag!=='pf'&&g.kind!=='handlauf')return null;const r=s.pb/2,innen=g.mont==='seit';if(innen&&g.hP<.1)return null;
 const z1=innen?Math.min(g.zP-.04,g.zPost+.02+s.mh):g.zPost+.02+s.mh;return innen?[z1-s.mh,z1,r,r+PLATTE+(g.ueb||0)/* Distanz bis an den Beton, Pfosten steht vor dem Blech */]:[z1-s.mh,z1,-r-PLATTE,-r]}
function bauen(g,s){const L=g.L,o=[],[hb,hh]=HLM[s.hl],zT=g.top-hh,pf=s.trag==='pf',P=(p,d0,d1,m,r,h)=>o.push({k:'poly',p,h:h||null,d0,d1,m,r}),R=(a,b,c,d,dd,m,r)=>P(rect(a,b,c,d),-dd,dd,m,r);
 const T={o,s,posten:[],felder:[],zF:0,zT,gurt:0};
 // Ecken (geo in gelaender.js): e0/e1 = {k: Gehrung, eig: der Eckpfosten gehört diesem Geländer, pb: Breite des Eckpfostens oder 0}. Die Achsen
 // laufen bis zum Schnittpunkt, dort steht EIN Pfosten; Handlauf und Profile stossen auf Gehrung zusammen.
 const E0=g.e0,E1=g.e1,aus=(E,w)=>E?Math.abs(E.k)*w:0,lang=(z0,z1,w,m,r,w1=w)=>{const wm=Math.max(w,w1);P(rect(-aus(E0,wm),L+aus(E1,wm),z0,z1),-w,w1,m,r);o[o.length-1].ge=[E0?E0.k:0,E1?E1.k:0]};if(g.kind==='keins')return T;
 lang(zT,g.top,hb/2,s.hl==='holz'?'holz':'trag','handlauf');
 const pb=Math.min(s.pb,L/2),c0=E0?0:pb/2,c1=E1?L:L-pb/2,h0=E0&&E0.pb?E0.pb/2:pb/2,h1=E1&&E1.pb?E1.pb/2:pb/2,nP=Math.max(1,Math.ceil((c1-c0)/s.pa-1e-6)),alle=[];
 const stiel=pf||g.kind==='handlauf';// nur Handlauf auf der Brüstung: braucht immer Stiele
 T.stiel=stiel;if(stiel)for(let k=0;k<=nP;k++){const c=c0+(c1-c0)*k/nP;alle.push(c);if(k===0&&E0&&!E0.eig||k===nP&&E1&&!E1.eig)continue;T.posten.push(c);R(c-pb/2,c+pb/2,g.zPost,zT,pb/2,'trag','pfosten');const M=platteAn(g,s);if(M){const x=Math.max(E0?-pb/2:0,Math.min(E1?L+pb/2:L,c+s.mb/2)-s.mb)/* an der Ecke nicht über die Bauteilkante hinaus */;P(rect(x,x+s.mb,M[0],M[1]),M[2],M[3],'trag','platte')}}
 if(g.kind==='handlauf')return T;
 // Felder zwischen den Pfosten; ohne Pfosten ein Feld über die ganze Länge, unten an der Stirne gehalten
 // Ohne Pfosten beginnt die Füllung an der Ecke beim Pfosten des Nachbarn, sonst flächige Füllungen mit offener Fuge
 const stab=['stak','seil'].includes(s.art),fuge=E=>!E?0:E.pb?E.pb/2:stab?0:.01;
 const F=pf?alle.slice(0,-1).map((c,i)=>[c+(i?pb/2:h0),alle[i+1]-(i+2<alle.length?pb/2:h1)]):[[fuge(E0),L-fuge(E1)]];T.felder=F;let zF;
 if(pf){zF=g.zFill}else if(s.art==='glas'){zF=g.zPost+.02;lang(g.zPost,g.zPost+.12,.03,'trag','profil',halterTief(g))}else{zF=g.zPost+.06;lang(g.zPost,zF,.006,'trag','gurt')}
 T.zF=zF;const netz=['streck','geflecht','loch'].includes(s.art),rahmen=netz||(s.art==='muster'&&+s.ra);
 if(pf&&s.art!=='glas'&&!rahmen&&s.art!=='blech'){for(const [a,b] of F)R(a,b,zF-.03,zF,.012,'trag','gurt');T.gurt=1}
 for(const [a0,b0] of F){let a=a0,b=b0,c=zF,d=zT;if(b-a<.02)continue;
  if(s.art==='glas'){const n=pf?1:Math.max(1,Math.ceil(L/1.5-1e-6)),W=(b-a)/n;// ohne Pfosten: Scheiben ≤ 1.50 m
   for(let i=0;i<n;i++){const x=a+i*W+(pf?.01:i?.005:0),y=a+(i+1)*W-(pf?.01:i<n-1?.005:0),z1=pf?d-.01:d;P(rect(x,y,c,z1),-s.gd/2,s.gd/2,'glas','glas');
    if(pf)for(const e of [.18,.82])for(const [k0,k1] of [[a,a+.045],[b-.045,b]]){const z=c+(z1-c)*e;R(k0,k1,z-.0225,z+.0225,s.gd/2+.006,'trag','klemme')}}continue}
  if(rahmen){const r=.02,dd=.01;R(a,b,c,c+r,dd,'trag','rahmen');R(a,b,d-r,d,dd,'trag','rahmen');R(a,a+r,c+r,d-r,dd,'trag','rahmen');R(b-r,b,c+r,d-r,dd,'trag','rahmen');a+=r;b-=r;c+=r;d-=r;T.gurt=1;if(b-a<.02||d-c<.02)continue}
  const Rk=[a,b,c,d],W=b-a,ST=(seg,w,dd)=>{if(seg.length)o.push({k:'strich',seg,w,d0:-dd,d1:dd,m:'fuell',r:'fuellung'})};
  if(s.art==='stak'){const sb=Math.max(.004,+s.sb||.016),sa=Math.max(.01,+s.sa||.12);
   if(pf){const n=Math.max(0,Math.ceil((W-sa)/(sa+sb)-1e-6)),lu=(W-n*sb)/(n+1),q=[];for(let i=0;i<n;i++){const x=a+lu*(i+1)+sb*(i+.5);q.push([x,c,x,d])}ST(q,sb,sb/2);T.licht=lu}
   else{const r0=E0?0:sb/2,r1=E1?0:sb/2,x0=E0&&E0.pb?a+sb/2+sa*.9:a+r0,x1=E1&&E1.pb?b-sb/2-sa*.9:b-r1,n=Math.max(1,Math.ceil((x1-x0)/(sa+sb)-1e-6)),e=(x1-x0)/n,q=[];for(let i=0;i<=n;i++){if(i===0&&E0&&!E0.eig&&!E0.pb||i===n&&E1&&!E1.eig&&!E1.pb)continue;const x=x0+e*i;q.push([x,c,x,d])}ST(q,sb,sb/2);T.licht=e-sb}}
  else if(s.art==='seil'){const ea=Math.max(.02,+s.ea||.1),q=[];if(s.er==='h'){const n=Math.max(1,Math.ceil((d-c)/ea-1e-6));for(let i=1;i<n;i++){const z=c+(d-c)*i/n;q.push([a,z,b,z])}}else{const n=Math.max(1,Math.ceil(W/ea-1e-6));for(let i=pf||E0&&(E0.pb||!E0.eig)?1:0;i<n+(pf||E1&&(E1.pb||!E1.eig)?0:1);i++){const x=a+W*i/n;q.push([x,c,x,d])}}ST(q,+s.ed||.005,(+s.ed||.005)/2)}
  else if(s.art==='streck'||(s.art==='geflecht'&&s.gf!=='quad')){// zwei Scharen paralleler Stege = Rautennetz
   const la=s.art==='streck'?Math.max(.01,+s.ml):Math.max(.01,+s.gw)*Math.SQRT2,sa=s.art==='streck'?Math.max(.006,+s.mk):la,w=s.art==='streck'?+s.ms||.003:+s.gs||.003,m=sa/la,q=[];
   for(const sg of [1,-1])for(let i=-Math.ceil((d-c)/m/la)-1;i<=Math.ceil((W+(d-c)/m)/la)+1;i++){const x=a+i*la,q0=clipSeg(sg>0?[x,c,x+(d-c)/m,d]:[x,c,x-(d-c)/m,d],Rk);if(q0)q.push(q0)}ST(q,w,w/2)}
  else if(s.art==='geflecht'){const gw=Math.max(.01,+s.gw),q=[],nx=Math.max(1,Math.round(W/gw)),nz=Math.max(1,Math.round((d-c)/gw));for(let i=1;i<nx;i++)q.push([a+W*i/nx,c,a+W*i/nx,d]);for(let i=1;i<nz;i++)q.push([a,c+(d-c)*i/nz,b,c+(d-c)*i/nz]);ST(q,+s.gs||.003,(+s.gs||.003)/2)}
  else if(s.art==='loch')o.push({k:'loch',p:rect(a,b,c,d),R:Rk,dm:Math.max(.002,+s.ld||.01),te:Math.max((+s.ld||.01)*1.1,+s.lt||.015),d0:-.0015,d1:.0015,m:'fuell',r:'fuellung'});
  else if(s.art==='blech')P(rect(a,b,c,d),-s.bd/2,+s.bd/2,'fuell','fuellung');
  else if(s.art==='muster'&&s.m){const mu=s.m,t=Math.max(.002,+mu.t||.008);
   if(mu.mod==='blech'){const e=einpassen(mu,a+.02,b-.02,c+.02,d-.02);P(rect(a,b,c,d),-t/2,t/2,'fuell','fuellung',vereinigen(e.poly))}
   else{const e=einpassen(mu,a,b,c,d);for(const [w,q] of e.seg)ST(q,w,t/2);for(const p of e.poly)P(p,-t/2,t/2,'fuell','fuellung')}}}
 return T}

/* ================= Prüfung SIA 358 / BFU ================= */
const PCACHE=new Map();
export function pruefen(g){const s=spec(g.el),key=keyOf(g,s)+g.hP+g.wP+(PC?1:0);let r=PCACHE.get(key);if(!r){if(PCACHE.size>200)PCACHE.clear();r=rechnen(g,s);PCACHE.set(key,r)}
 // Höhe hängt zusätzlich an der Absturzhöhe
 const soll=Math.min(g.soll||1,1)/* höher wegen eines begehbaren Rands: eigener Hinweis in geldlg.js */,ist=g.top-g.base,hA=g.E?g.E.e.hA:0,o=[];
 if(ist<soll-.0005)o.push({a:'hoehe',s:'f',t:`Höhe ${f2(ist)} m, nötig ${f2(soll)} m ab Boden (SIA 358 Ziffer ${g.ziffer==='3 14'?'3 14':'3 13'})`});
 if(hA>12&&ist<soll+.0995)o.push({a:'hoehe12',s:'w',t:`Absturzhöhe ${f2(hA)} m: die BFU empfiehlt ab 12 m ein 10 cm höheres Geländer (${f2(soll+.1)} m)`});
 // Waagrechter Spalt zwischen Kante und vorgesetztem Geländer (BFU 2.003 Kap. III.1: höchstens 5 cm)
 const sp=spec(g.el),sl=g.E&&g.mont!=='seit'&&g.kind==='voll'?g.off-(sp.art==='glas'?sp.gd:sp.art==='stak'?sp.sb:.012)/2:0;if(sl>.0505)o.push({a:'spalt',s:'w',t:`Spalt ${cm1(sl)} cm zwischen Kante und Geländer, die BFU empfiehlt höchstens 5 cm`});
 return{...r,o:o.concat(r.o)}}
function rechnen(g,s){const o=[],r={o,oeff:0};if(g.kind==='keins')return r;
 if(g.kind==='handlauf'){const d=g.top-HLM[s.hl][1]-g.zP;r.oeff=Math.max(0,d);if(d>.1205)o.push({a:'oeff',s:g.hP<.75?'f':'w',t:`Öffnung ${cm1(d)} cm zwischen Brüstung und Handlauf: keine Kugel Ø 12 cm darf durchpassen`});return r}const T=teile(g);
 if(s.art==='muster'&&(!s.m||!s.m.el||!s.m.el.length)){o.push({a:'leer',s:'f',t:'Eigenes Muster ist noch nicht gezeichnet'});return r}
 const boden=g.zP,sR=Math.min(g.L,2.4),box=[],pol=[];
 for(const t of T.o){if(t.k==='strich'){if(s.art==='streck'||s.art==='geflecht')continue;for(const q of t.seg){if(Math.min(q[0],q[2])>sR+.2)continue;const dx=q[2]-q[0],dz=q[3]-q[1],l=Math.hypot(dx,dz)||1;box.push([(q[0]+q[2])/2,(q[1]+q[3])/2,dx/l,dz/l,l/2,t.w/2])}}
  else{const xs=t.p.map(q=>q[0]);if(Math.min(...xs)>sR+.2)continue;pol.push(t)}}
 // Eckpfosten, der zum Nachbargeländer gehört, schliesst die Öffnung mit
 for(const [E,x] of [[g.e0,0],[g.e1,g.L]])if(E&&E.pb&&!E.eig&&x<sR+.2)pol.push({p:rect(x-E.pb/2,x+E.pb/2,g.zPost,T.zT)});
 // Netze zählen für die Kugel als geschlossene Fläche, dafür gilt die Maschenweite
 if(s.art==='streck'||s.art==='geflecht')for(const [a,b] of T.felder)if(a<sR+.2)pol.push({p:rect(a,b,T.zF,T.zT)});
 const dE=(p,q,a)=>{const x=q[0]-p[0],z=q[1]-p[1],t=Math.max(0,Math.min(1,((a[0]-p[0])*x+(a[1]-p[1])*z)/(x*x+z*z||1)));return Math.hypot(a[0]-p[0]-x*t,a[1]-p[1]-z*t)};
 const inP=(a,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const p=P[i],q=P[j];if((p[1]>a[1])!==(q[1]>a[1])&&a[0]<(q[0]-p[0])*(a[1]-p[1])/(q[1]-p[1])+p[0])c=!c}return c};
 const bb=P=>{const b=[1e9,-1e9,1e9,-1e9];for(const q of P){b[0]=Math.min(b[0],q[0]);b[1]=Math.max(b[1],q[0]);b[2]=Math.min(b[2],q[1]);b[3]=Math.max(b[3],q[1])}return b};
 for(const t of pol){t._b=bb(t.p);t._hb=new Map((t.h||[]).map(h=>[h,bb(h)]))}
 // Abstand zum nächsten festen Teil (negativ = im Teil)
 const dB=(b,x,z)=>{const dx=x-b[0],dz=z-b[1],u=Math.abs(dx*b[2]+dz*b[3])-b[4],v=Math.abs(-dx*b[3]+dz*b[2])-b[5];return Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0)};
 const dP=(t,x,z,m)=>{const B=t._b,q=Math.hypot(Math.max(B[0]-x,0,x-B[1]),Math.max(B[2]-z,0,z-B[3]));if(q>=m)return q;const a=[x,z];let d=1e9,inn=inP(a,t.p);for(let i=0;i<t.p.length;i++)d=Math.min(d,dE(t.p[i],t.p[(i+1)%t.p.length],a));
  for(const h of t.h||[]){const H=t._hb.get(h);if(Math.hypot(Math.max(H[0]-x,0,x-H[1]),Math.max(H[2]-z,0,z-H[3]))>=d)continue;if(inP(a,h))inn=false;for(let i=0;i<h.length;i++)d=Math.min(d,dE(h[i],h[(i+1)%h.length],a))}return inn?-d:d};
 // Je Rasterzelle (4 cm) nur die Teile, die dort überhaupt die nächsten sein können. Ein Abstand ändert sich höchstens so stark wie der
 // Weg, darum fällt weg, was in der Zellmitte mehr als den Zelldurchmesser weiter entfernt ist als das nächste Teil: exakt, aber schnell.
 const ZW=.04,ZR=ZW*Math.SQRT2+1e-6,zellen=new Map(),zelle=(x,z)=>{const i=Math.floor(x/ZW),j=Math.floor(z/ZW),k=i*4096+j;let c=zellen.get(k);if(c)return c;const X=(i+.5)*ZW,Y=(j+.5)*ZW,bd=box.map(b=>dB(b,X,Y));let m=1e9;for(const d of bd)if(d<m)m=d;
  const pd=pol.map(t=>{const d=dP(t,X,Y,m+ZR);if(d<m)m=d;return d});c=[box.filter((b,n)=>bd[n]<=m+ZR),pol.filter((t,n)=>pd[n]<=m+ZR)];zellen.set(k,c);return c};
 const sd=(x,z)=>{let m=Math.min(z-boden,x,g.L-x);if(m<=0)return m;const c=zelle(x,z);for(const b of c[0]){const d=dB(b,x,z);if(d<m)m=d}for(const t of c[1]){const d=dP(t,x,z,m);if(d<m)m=d}return m};
 const hSt=boden-g.base<.65?boden:g.base,ref=g.hP>=.65?g.base:Math.max(boden,T.gurt?T.zF:boden),st=.01,nx=Math.floor(sR/st),nz=Math.floor((g.top-boden)/st),D=new Float32Array((nx+1)*(nz+1));
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)D[i*(nz+1)+j]=sd(i*st,boden+j*st);
 const at=(i,j)=>i<0||j<0||i>nx||j>nz?-1:D[i*(nz+1)+j];
 // 1. grösste Kugel, die durchpasst. Die Norm verlangt es bis 75 cm ab der besteigbaren Fläche, im Büro gilt es auf der ganzen Höhe (Christian 25.12.2026)
 let best=null;for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const v=at(i,j);if(v<.045||v<at(i-1,j)||v<at(i+1,j)||v<at(i,j-1)||v<at(i,j+1))continue;let x=i*st,z=boden+j*st,d=v;
   for(let h=.005;h>2e-4;){let ok=false;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){const w=sd(x+a*h,z+b*h);if(w>d+1e-7&&z+b*h<=g.top){x+=a*h;z+=b*h;d=w;ok=true;break}}if(!ok)h/=2}
   if(x>sR+.02)continue;if(!best||d>best.d)best={d,x,z,hoch:z-Math.min(d,.06)>=ref+.75-1e-4}}
 if(best){r.oeff=2*best.d;r.p=[best.x,best.z];if(2*best.d>.1205)o.push({a:'oeff',s:'f',t:`Öffnung ${cm1(2*best.d)} cm auf ${f2(best.z-g.base)} m Höhe: keine Kugel Ø 12 cm darf durchpassen (${best.hoch?'Bürovorgabe auf der ganzen Höhe, SIA 358 bis 75 cm':'SIA 358 Ziffer 3 22'})`})}
 // 2. Beklettern: wo bleibt ein Fuss (Scheibe Ø 5 cm) liegen? Steiler als 45° rutscht er ab; dazu waagrechte Fugen über 2 cm
 const Z=new Set(),steh=(R,x,z,fl)=>{let lo=z-st,hi=z;for(let k=0;k<12;k++){const m=(lo+hi)/2;if(sd(x,m)>=R)hi=m;else lo=m}const e=hi;const zf=e-R;if(fl){if(sd(x-.025,e+.001)<R-5e-4||sd(x+.025,e+.001)<R-5e-4||sd(x-.025,e-.004)>=R||sd(x+.025,e-.004)>=R)return}else if(sd(x-.0095,e-.01)>=R-2e-4||sd(x+.0095,e-.01)>=R-2e-4)return;Z.add(Math.round(zf*100)/100)};
 for(let i=0;i<=nx;i++)for(let j=1;j<=nz;j++){if(at(i,j)>=.025&&at(i,j-1)<.025)steh(.025,i*st,boden+j*st,0);if(at(i,j)>=.0105&&at(i,j-1)<.0105)steh(.0105,i*st,boden+j*st,1)}
 let reach=hSt;const tr=[];for(const z of [...Z].sort((a,b)=>a-b)){if(z<=hSt+.02||z>g.top-.1)continue;if(z-reach>.65)break;reach=z;if(g.top-z<.75-.005&&!(tr.length&&z-tr[tr.length-1]<.03))tr.push(z)}
 r.tritte=tr;if(tr.length)o.push({a:'klett',s:'w',t:`Bekletterbar: Tritt auf ${tr.slice(0,3).map(z=>f2(z-g.base)).join(', ')} m${tr.length>3?' und höher':''}. Ab einem Tritt müssen noch 75 cm Geländer bleiben (SIA 358 Ziffer 3 22, BFU 2.003)`});
 // 3. Netze und Lochblech: Richtwerte der BFU
 const mw=s.art==='geflecht'?+s.gw:s.art==='streck'?s.ml*s.mk/Math.hypot(s.ml,s.mk):0;r.masche=mw;
 if(mw>.0401)o.push({a:'masche',s:mw>.1205?'f':'w',t:`Maschenweite ${mm1(mw)} mm: bis 40 mm gilt ein Netz als schwer bekletterbar (BFU 2.003, 5.4)`});
 if(s.art==='loch'&&s.ld>.0501)o.push({a:'loch',s:s.ld>.1205?'f':'w',t:`Löcher Ø ${mm1(s.ld)} mm: bis 50 mm gilt Lochblech als schwer bekletterbar (BFU 2.003, 5.4)`});
 return r}

/* ================= Ansicht ================= */
const grau=v=>'#'+Math.round(255*v).toString(16).padStart(2,'0').repeat(3);
// Eine Zeichnung je Teil; Stäbe in wahrer Breite: dünner als 0.5 mm auf dem Papier als Strich, sonst mit Umriss
function pfad(P,X){return P.map((q,i)=>(i?'L':'M')+X(q)).join('')+'Z'}
export function svgTeil(t,X,ppm,mst,lw){const pap=w=>w*1000/mst,fein=(q,w)=>`<path d="${q.map(v=>`M${X([v[0],v[1]])}L${X([v[2],v[3]])}`).join('')}" fill="none" stroke="#222" stroke-width="${(w*ppm).toFixed(3)}"/>`;
 if(t.k==='strich'){if(pap(t.w)<.5)return fein(t.seg,t.w);return`<path d="${t.seg.map(q=>pfad(segPoly(q,t.w),X)).join('')}" fill="#fff" stroke="#222" stroke-width="${lw(.13)}" stroke-linejoin="round"/>`}
 if(t.m==='glas')return`<path d="${pfad(t.p,X)}" fill="#dcebf5" fill-opacity=".45" stroke="#222" stroke-width="${lw(.13)}"/>`;
 if(t.k==='loch'){const f=Math.PI*t.dm*t.dm/4/(t.te*t.te*Math.sqrt(3)/2),[a,b,c,d]=t.R;let o=`<path d="${pfad(t.p,X)}" fill="${grau(1-Math.min(.6,f*.75))}" stroke="#222" stroke-width="${lw(.13)}"/>`;
  if(mst<=20){const L=lochPkt(t);if(L.length<12000){const r=(t.dm/2*ppm);o=`<path d="${pfad(t.p,X)}" fill="#fff" stroke="#222" stroke-width="${lw(.13)}"/><path fill="#8d949b" d="${L.map(q=>{const [x,y]=X(q).split(' ').map(Number);return`M${(x-r).toFixed(2)} ${y}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2*r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2*r).toFixed(2)} 0`}).join('')}"/>`}}
  return o}
 const xs=t.p.map(q=>q[0]),zs=t.p.map(q=>q[1]),kl=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs));
 if(pap(kl)<.5&&t.p.length===4&&!t.h)return`<path d="${pfad(t.p,X)}" fill="#222"/>`;
 return`<path d="${pfad(t.p,X)}${(t.h||[]).map(h=>pfad(h,X)).join('')}" fill="#fff" fill-rule="evenodd" stroke="#222" stroke-width="${lw(t.r==='fuellung'?.13:.18)}" stroke-linejoin="round"/>`}
function lochPkt(t){const [a,b,c,d]=t.R,te=t.te,h=te*Math.sqrt(3)/2,o=[],nz=Math.max(1,Math.floor((d-c-t.dm-.01)/h)),nx=Math.max(1,Math.floor((b-a-t.dm-.01)/te)),z0=(c+d-nz*h)/2,x0=(a+b-nx*te)/2;for(let j=0;j<=nz;j++)for(let i=0;i<=nx-(j%2);i++)o.push([x0+i*te+(j%2)*te/2,z0+j*h]);return o}
const RANG={fuellung:0,glas:0,gurt:1,rahmen:1,profil:1,klemme:2,handlauf:3,pfosten:4};
export const sortiert=T=>T.o.slice().sort((x,y)=>(RANG[x.r]||0)-(RANG[y.r]||0));
// ganze Ansicht als SVG-Text (Vorschau): s0 = linker Rand
export function vorschau(g,w,h,opt={}){const T=teile(g),L=Math.min(g.L,opt.L||2.8),zu=Math.min(g.zPost,g.base)-.06,k=Math.min(w/(L+.1),h/(g.top-zu+.08)),x0=(w-L*k)/2,X=q=>`${(x0+q[0]*k).toFixed(2)} ${(h-(q[1]-zu)*k-4).toFixed(2)}`,lw=v=>Math.max(.5,v*3.2).toFixed(2);
 const P=opt.pr&&opt.pr.p&&opt.pr.oeff>.1205&&opt.pr.p[0]<L?opt.pr:null,by=(h-(g.zP-zu)*k-4),c=P&&X(P.p).split(' ');
 return`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" data-gbvs="1"><defs><clipPath id="gbvc${opt.id||''}"><rect x="${(x0-3).toFixed(1)}" y="0" width="${(L*k+(L<g.L?0:6)).toFixed(1)}" height="${h}"/></clipPath></defs><rect x="0" y="${by.toFixed(1)}" width="${w}" height="${(h-by).toFixed(1)}" fill="#e9e6e1"/><g clip-path="url(#gbvc${opt.id||''})">${sortiert(T).map(t=>svgTeil(t,X,k,1000/k*4,lw)).join('')}</g>`+
  (P?`<circle cx="${c[0]}" cy="${c[1]}" r="${(P.oeff/2*k).toFixed(1)}" fill="#d0021b33" stroke="#d0021b"/>`:'')+(opt.pr&&opt.pr.tritte||[]).slice(0,6).map(z=>{const y=X([0,z]).split(' ')[1];return`<path d="M${x0-2} ${y}h${L*k+4}" stroke="#f08c00" stroke-dasharray="5 3"/>`}).join('')+'</svg>'}

/* ================= 3D ================= */
// Vieleck in der Geländerebene als Körper von d0 bis d1
export function koerper(B,id,g,t){const T3=C.T3,V=(s,d,z)=>T3(g.a[0]+g.u[0]*s+g.n[0]*d,g.a[1]+g.u[1]*s+g.n[1]*d,z);const V2=C.THREE.Vector2,SU=C.THREE.ShapeUtils;
 // Drehsinn: u × n = nach unten oder oben, danach richten sich die Aussenseiten
 const cr=g.u[0]*g.n[1]-g.u[1]*g.n[0]>0?1:-1,tri=(a,b,c)=>{if(cr>0)[b,c]=[c,b];B.a.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);B.ids.push(id)};
 const eins=(p,h,d0,d1)=>{const P=area(p)<0?p.slice().reverse():p,Hs=(h||[]).map(q=>area(q)>0?q.slice().reverse():q),all=P.concat(...Hs),ix=SU.triangulateShape(P.map(q=>new V2(q[0],q[1])),Hs.map(q=>q.map(r=>new V2(r[0],r[1]))));
  const A0=all.map(q=>V(q[0],d0,q[1])),A1=all.map(q=>V(q[0],d1,q[1]));for(const [a,b,c] of ix){tri(A1[a],A1[c],A1[b]);tri(A0[a],A0[b],A0[c])}
  let k=0;for(const R of [P,...Hs]){const n=R.length;for(let i=0;i<n;i++){const j=(i+1)%n,a=k+i,b=k+j;tri(A0[a],A1[b],A0[b]);tri(A0[a],A1[a],A1[b])}k+=n}};
 if(t.k==='strich')for(const q of t.seg)eins(segPoly(q,t.w),null,t.d0,t.d1);else eins(t.p,t.h,t.d0,t.d1)}
// Lochblech im 3D als Bild mit Löchern (Zehntausende Löcher als Körper würden bremsen)
const LTX=new Map();
export function lochMat(farbe,dm,te){const k=farbe+'|'+dm+'|'+te;if(LTX.has(k))return LTX.get(k);const cv=document.createElement('canvas'),n=64,h=Math.round(n*Math.sqrt(3));cv.width=n;cv.height=128;const x=cv.getContext('2d');x.scale(1,128/h);x.fillStyle='#fff';x.fillRect(0,0,n,h);x.globalCompositeOperation='destination-out';const r=dm/te*n/2;for(const [a,b] of [[0,0],[n,0],[0,h],[n,h],[n/2,h/2]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}
 const T=C.THREE,t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;const m=new T.MeshStandardMaterial({color:farbe,map:t,alphaTest:.5,side:T.DoubleSide,roughness:.45,metalness:.4});m.userData.zelle=[te,te*Math.sqrt(3)];LTX.set(k,m);return m}

/* ================= Muster aus einem Satz ================= */
// «Rauten 10x20», «schräge Stäbe alle 8 cm 60 Grad», «Kreise 10 cm», «Wellen alle 10 cm», «Schilf», «Blech mit Schlitzen»
export function ausSatz(q,h){const t=String(q||'').toLowerCase().replace(/,(\d)/g,'.$1'),mm=/\d\s*mm/.test(t),grd=(t.match(/(\d+(?:\.\d+)?)\s*(?:°|grad)/)||[])[1],N=(t.replace(/\d+(?:\.\d+)?\s*(?:°|grad)/g,'').match(/\d+(?:\.\d+)?/g)||[]).map(v=>+v/(mm?1000:100)).filter(v=>v>=.01&&v<=2),r3=v=>Math.round(v*1000)/1000;
 const blech=/blech|gelasert|laser|ausschnitt|gestanzt/.test(t),mu={w:.1,h:r3(h||.85),mod:blech?'blech':'stab',fit:'ganz',t:blech?.004:.01,el:[]},Hh=mu.h;
 if(/raute|diamant/.test(t)){const w=N[0]||.1,z=N[1]||w*2;mu.w=w;if(blech){const n=Math.max(1,Math.round(Hh/z)),zz=Hh/n;for(let j=0;j<n;j++)mu.el.push({t:'p',zu:1,f:1,p:[[w/2,j*zz+.01],[w-.008,(j+.5)*zz],[w/2,(j+1)*zz-.01],[.008,(j+.5)*zz]].map(p=>p.map(r3))})}
  else for(let j=0;j*z<=Hh+z/2;j++){mu.el.push({t:'l',w:.008,p:[[0,r3(j*z)],[w/2,r3(j*z+z/2)],[w,r3(j*z)]]});if(j)mu.el.push({t:'l',w:.008,p:[[0,r3(j*z)],[w/2,r3(j*z-z/2)],[w,r3(j*z)]]})}}
 else if(/kreis|ring|rund|punkt|bubble|blase/.test(t)){const d=N[0]||.1;mu.w=r3(blech?d*1.3:d);const n=Math.max(1,Math.floor(Hh/mu.w)),z=Hh/n;for(let j=0;j<n;j++)mu.el.push({t:'k',x:mu.w/2,y:r3((j+.5)*z),r:r3(blech?d/2:Math.min(d,z)/2-.004),f:0,w:.008})}
 else if(/schr(ä|ae)g|diagonal/.test(t)){const e=N[0]||.1,g=Math.max(20,Math.min(89,+grd||65));mu.w=e;mu.el.push({t:'l',w:blech?.03:.01,p:[[0,0],[r3(Hh/Math.tan(g*Math.PI/180)),Hh]]})}
 else if(/well/.test(t)){const e=N[0]||.1,A=e*.25,p=[],n=24;mu.w=e;for(let i=0;i<=n;i++)p.push([r3(e/2+A*Math.sin(i/n*Math.PI*4)),r3(Hh*i/n)]);mu.el.push({t:'l',w:.01,p})}
 else if(/schilf|gras|unregelm|zuf(ä|ae)llig|(ä|ae)ste|halme/.test(t)){const L=[[.03,.06],[.12,.095],[.2,.225],[.32,.29],[.4,.42],[.51,.495]];mu.w=.6;for(const [a,b] of L)mu.el.push({t:'l',w:.01,p:[[a,0],[b,Hh]]})}
 else if(/schlitz|lamelle|stab|stäbe|staebe|senkrecht/.test(t)){const e=N[0]||.1,b=N[1]||(blech?.03:.012);mu.w=e;mu.el.push({t:'l',w:b,p:[[e/2,blech?.04:0],[e/2,r3(blech?Hh-.04:Hh)]]})}
 else return null;return mu}
export const kopie=JC;
C.gelbau={ART,TRAG,HL,FARBE,spec,teile,pruefen,text,einpassen,ausSatz,vorschau,typen,musterOf};
