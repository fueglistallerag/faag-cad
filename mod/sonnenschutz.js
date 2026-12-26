// mod:sonnenschutz – Sonnenschutz am Fenster und im Freien (Christian 25.12.2026).
// 1. Am Fenster (o.sk): Rafflamellen, Rollladen, Senkrechtmarkise mit Storenkasten; Schiebeladen und Faltladen ohne Kasten.
//    Der Kasten liegt in der Aussendämmung (Nische ab UK fertig Sturz), vorne nur eine Blechblende, die Restdämmung dahinter. Reicht die
//    Dämmung dafür nicht, sitzt er vor der Fassade und ist sichtbar. Kastenhöhe nach Hersteller aus der lichten Höhe (HS), übersteuerbar (o.skh, o.skm).
// 2. Stellung nur für 3D und Visualisierung (M.sonnst): 0 = oben/offen, 1 = unten/geschlossen, für alle und je Fenster.
//    Grundriss, Schnitt und Fassade zeigen den Sonnenschutz immer versorgt: Storen im Kasten, Läden neben dem Fenster.
// 3. Im Freien (Bibliothek): Gelenkarmmarkise, Sonnensegel, Lamellendach. Das Bewegliche zeichnet dieses Modul, damit der Regler nur dieses neu baut.
// Tiefe d wie im Kern: aussen = I.d[n], nach aussen kleiner.
const C=window.CAD,H=C.HOOKS,T=C.THREE;
H.ctx=H.ctx||[];H.fenster3=H.fenster3||[];
const esc=s=>C.esc(String(s)),$=s=>document.querySelector(s),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),cm1=v=>Math.round(v*1000)/10,f1=v=>v.toFixed(1);
const FS=.02,FW=.003;// Führungsschiene U 20 × 20 (Schenker, Planungshilfe VR 90: Aluminium U-Profil 20 × 20 × 2), Wand gezeichnet 3 mm; für Rollladen und Senkrechtmarkise gleich angenommen

/* ================= Arten ================= */
// HS: [lichte Höhe bis, Sturzhöhe]. Raff: Schenker VR 90 mit Motor (Griesser Lamisol 90 bis 1 cm höher), mindestens 27 cm wie die Details des Büros.
// Rollladen: Griesser Rolpac. Senkrechtmarkise: Griesser Solozip Intro 130.
const ART={
 raff:{n:'Rafflamellen',lang:'Rafflamellenstoren',kurz:'RAF',kasten:1,tief:.13,wm:4.5,hm:4.25,am:11,HS:[[2.5,.27],[2.75,.285],[3,.3],[3.25,.32],[3.5,.335],[3.75,.35],[4,.37],[9,.385]]},
 roll:{n:'Rollladen',lang:'Rollladen',kurz:'RL',kasten:1,tief:.13,wm:3.1,hm:2.7,am:7,HS:[[1.05,.23],[1.32,.26],[1.6,.29],[1.87,.32],[2.15,.35],[2.425,.38],[9,.41]]},
 zip:{n:'Senkrechtmarkise',lang:'Senkrechtmarkise (Zip)',kurz:'SM',kasten:1,tief:.155,HS:[[9,.18]]},
 schieb:{n:'Schiebeladen',lang:'Schiebeladen',kurz:'SL'},
 falt:{n:'Faltladen',lang:'Faltladen',kurz:'FL'}};
const FARBEN=[['#a9adb0','Weissaluminium'],['#e9e9e5','Weiss'],['#6d6a64','Quarzgrau'],['#3c4146','Anthrazit'],['#8a6f55','Holzbraun']];
const fen=o=>o&&o.kind==='fenster'&&!o.art&&!o.ea,hat=o=>fen(o)&&!!ART[o.sk],kastenArt=o=>hat(o)&&!!ART[o.sk].kasten;

/* ================= Geometrie ================= */
function lapVon(o,I){return C.deckt(o,I)?C.lapO(o):0}
const hoeheAuto=(o,lap)=>{const h=o.h-C.rvO(o)-C.rvS(o,'u')-lap;return ART[o.sk].HS.find(q=>h<=q[0]+1e-6)[1]};
const vonHand=o=>+o.skh>0&&(o.skm||Math.abs(o.skh-.25)>1e-6);// .25 war die alte Vorgabe und gilt nur, wenn von Hand eingetippt
function hoehe(o){if(!kastenArt(o))return 0;const w=C.M.walls.find(x=>x.id===o.wall),I=w&&(C.infC.get(w.id)||C.info(w));return vonHand(o)?+o.skh:hoeheAuto(o,I?lapVon(o,I):C.lapO(o))}
function geo(o){const w=C.M.walls.find(x=>x.id===o.wall),lv=w&&C.lvOf(w.lv);if(!w||!lv)return null;const I=C.infC.get(w.id)||C.info(w),n=I.ly.length,a=I.d[n];
 const f0=o.lage==='innen'?I.d[I.core]-.07:o.lage==='daemm'?I.d[I.ly[n-1][0]==='putz'?n-1:n]:C.kF(o,I),lap=lapVon(o,I),lo=o.t-o.w/2,hi=o.t+o.w/2,zu=lv.z+(o.sill||0),zb=zu+C.rvS(o,'u')/* mod:rahmenverb */,zt=zu+o.h;
 return{o,w,lv,I,n,a,f0,lap,da:o.lage!=='innen'&&I.ly.slice(I.core+1).some(l=>l[0]==='daemm'),lo,hi,v0:lo+(lap?C.lapS(o,'l'):0),v1:hi-(lap?C.lapS(o,'r'):0),zb,zt,zf:zt-lap-C.rvO(o)/* mod:rahmenverb */}}
// Kasten: in der Dämmung mit fassadenbündiger Blechblende, die ganze Restdämmung liegt dahinter auf Fensterrahmen und Beton
// (Christian 25.12.2026, 13:23); reicht die Tiefe nicht, sichtbar vor der Fassade. rest = Dämmung hinter dem Kasten.
const BL=.002,RESTB=.06;// Blende 2 mm (Annahme); Bürodetails: 6 cm (597, Details 9/47/53), 6.5 cm (617, Details 2-02/6-03)
function kasten(o,G){if(!kastenArt(o))return null;G=G||geo(o);if(!G)return null;const {I,a}=G,A=ART[o.sk],h=hoehe(o),hin=Math.min(G.f0,I.d[I.core+1]),rest=hin-a-BL-A.tief;
 if(o.skl!=='sicht'&&G.da&&rest>-1e-6){const kF=a+BL;return{kF,kB:kF+A.tief,z0:G.zf,z1:G.zf+h,h,rest:Math.max(0,rest),sicht:false}}
 return{kF:a-A.tief-.01,kB:a,z0:G.zf,z1:G.zf+h,h,sicht:true}}
// Bürovorgabe A (Christian 25.12.2026, 13:44). A: Fensterrahmen bis zur Decke hinter dem Kasten, B: Kasten vor dem Beton mit dickerer Dämmung. Projekt M.sonnk, je Fenster o.skv
const ausf=o=>o.skv||C.M.sonnk||'A';
const ukDecke=lv=>lv.z+lv.h-(C.faOf?C.faOf(lv):C.FA)-(+lv.db||.28);
// Beton hinter dem Kasten: Höhe über UK Decke; sitzt das Fenster tiefer als 35 cm unter der Decke, bleibt der Sturz (mod/bauteile.js)
function beton(o,G,K){if(!K||K.sicht)return null;const uk=ukDecke(G.lv),st=o.rvo!=null/* Verbreiterung von Hand */||uk-G.zt>.35+1e-6,z=st?G.zt:uk,h=K.z1-z;return h>.005?{h,st}:null}
function tiefer(o){let n=0,d=0;const h0=o.h;while(n++<4){const G=geo(o),K=kasten(o,G),B=beton(o,G,K);if(!B||B.st)break;d+=B.h;o.h=Math.round((o.h-B.h)*1e4)/1e4}const r=o.h;return{h0,h:r,d}}

/* ---------- Läden ---------- */
// Schiebeladen: 1 Flügel bis 1.30 m Lichtmass, sonst 2; versorgt daneben, wo Platz ist (nächste Öffnung, Wandende)
function platz(G){const {o,w,I}=G;let l=0,r=I.L;for(const x of C.opsOf(w)){if(x.id===o.id||x.art==='nische')continue;if(x.t<o.t)l=Math.max(l,x.t+x.w/2-C.lapS(x,'r'));else r=Math.min(r,x.t-x.w/2+C.lapS(x,'l'))}return[G.v0-l,r-G.v1]}
function schieb(G){const W=G.v1-G.v0,[pl,pr]=platz(G),ue=.03,zwei=W>1.3,b=(zwei?W/2:W)+ue;let S;
 if(zwei)S=pl>=b-ue&&pr>=b-ue?['l','r']:pl>=2*b?['l','l']:pr>=2*b?['r','r']:['l','r'];else S=[G.o.sks==='r'&&pr>=b-ue?'r':pl>=b-ue?'l':pr>=b-ue?'r':'l'];
 const F=S.map((s,i)=>{const zu=zwei?(i?G.v1-W/2:G.v0-ue):G.v0-ue/2,reihe=S.length>1&&S[0]===S[1]?i:0;return{s,b,zu,auf:s==='l'?G.v0-ue-b-(S[0]===S[1]&&zwei&&s==='l'?(1-i)*b:0):G.v1+ue+(S[0]===S[1]&&zwei?i*b:0),reihe}});
 return{F,passt:zwei?S[0]!==S[1]?pl>=b-ue&&pr>=b-ue:true:(S[0]==='l'?pl:pr)>=b-ue}}
const ladenZ=G=>[G.zb+((G.o.sill||0)>.05?-.02:.03),G.zf+.03];

/* ================= Körper ================= */
// {p:[[t,d]…],z0,z1} Prisma, {v:[8 Punkte t,d,z]} schräg; k: b = Behang (Farbe wählbar), m = Metall, g = Gehäuse; lw Strich in der Ansicht
const R=(t0,t1,d0,d1,z0,z1,k,x)=>Object.assign({p:[[t0,d0],[t1,d0],[t1,d1],[t0,d1]],z0,z1,k},x);
const kipp=(t0,t1,d,z,b,s,w,k)=>{const c=Math.cos(w)*b/2,y=Math.sin(w)*b/2,q=[[-c,-y],[c,y]].map(([u,v])=>[d+u,z+v]);return{v:[[t0,...q[0]],[t1,...q[0]],[t1,...q[1]],[t0,...q[1]]].flatMap((p,i,A)=>i?[]:[...A.map(e=>[e[0],e[1],e[2]-s/2]),...A.map(e=>[e[0],e[1],e[2]+s/2])]),k}};
function ladenblatt(P,z0,z1,fein,w=.05){// P(s,t): Lage im Blatt, s = 0…1 der Breite, t = Tiefe; Rahmen mit Lamellen
 const o=[],Q=(a,b,x,y,c,d)=>o.push({p:[P(a,x),P(b,x),P(b,y),P(a,y)],z0:c,z1:d,k:'b'}),S=P.b,r=.055/S,D=.035;Q(0,r,0,D,z0,z1);Q(1-r,1,0,D,z0,z1);Q(r,1-r,0,D,z0,z0+.08);Q(r,1-r,0,D,z1-.08,z1);
 if(fein){const n=Math.max(1,Math.floor((z1-z0-.16)/w)),h=(z1-z0-.16)/n;for(let i=0;i<n;i++){const z=z0+.08+i*h;const a=[P(r,.004),P(1-r,.004),P(1-r,D-.006),P(r,D-.006)];o.push({v:[[...a[0],z+.03],[...a[1],z+.03],[...a[2],z],[...a[3],z],[...a[0],z+.036],[...a[1],z+.036],[...a[2],z+.006],[...a[3],z+.006]],k:'b'})}}
 return o}
// pos 0…1, wi = Lamellenwinkel 0 (offen) … 1 (geschlossen); fein = 3D
function koerper(o,pos,wi,fein){const G=geo(o);if(!G)return[];const out=[],K=kasten(o,G);
 if(K){const m=(K.kF+K.kB)/2,z1=K.z0,zh=z1-G.zb-.01;if(zh<.2)return[];
  if(K.sicht){const b=.04;out.push(R(G.v0-b,G.v1+b,K.kF,K.kB,K.z0,K.z1,'g',{gh:1}))}
  else out.push(R(G.v0,G.v1,G.a-(fein?.002:0),K.kF,K.z0,K.z1,'g',{bl:1}));// Blende
  for(const [a,b] of [[G.v0,G.v0+FS],[G.v1-FS,G.v1]])out.push(R(a,b,m-FS/2,m+FS/2,G.zb,z1,'m',{fs:1,li:a===G.v0}));
  if(!fein||pos<=.005)return out;const zu=z1-zh*pos,t0=G.v0+.022,t1=G.v1-.022;
  if(o.sk==='raff'){const w=(-4-68*wi)*Math.PI/180;out.push(R(t0,t1,m-.03,m+.03,zu,zu+.018,'b'));for(let z=zu+.055;z<z1+.02;z+=.08)out.push(Object.assign(kipp(t0,t1,m,Math.min(z,z1),.088,.003,-w,'b')))}
  else if(o.sk==='roll'){out.push(R(t0,t1,m-.007,m+.007,zu,zu+.05,'b'));for(let z=zu+.053;z<z1;z+=.041)out.push(R(t0,t1,m-.005,m+.005,z,Math.min(z1,z+.038),'b'))}
  else out.push(R(t0-.01,t1+.01,m-.002,m+.002,zu+.03,z1,'b'),R(t0,t1,m-.015,m+.015,zu,zu+.03,'m'));
  return out}
 const [z0,z1]=ladenZ(G),a=G.a-.045;if(z1-z0<.3)return[];
 if(o.sk==='schieb'){const S=schieb(G),t=[];for(const F of S.F){const x=F.auf+(F.zu-F.auf)*pos,d=a-F.reihe*.045;t.push(F.auf,F.zu,F.auf+F.b,F.zu+F.b);const P=(s,q)=>[x+s*F.b,d-q];P.b=F.b;if(fein)out.push(...ladenblatt(P,z0,z1,1));else out.push(R(x,x+F.b,d,d-.035,z0,z1,'b',{blatt:1}))}
  out.push(R(Math.min(...t)-.02,Math.max(...t)+.02,G.a,G.a-.09-(S.F.length>1&&S.F[1].reihe?.045:0),z1,z1+.07,'g',{schiene:1}));return out}
 if(o.sk==='falt'){const W=G.v1-G.v0,nh=Math.max(1,Math.round(W/2/.5)),b=W/2/nh,th=(1-pos)*87*Math.PI/180,c=Math.max(Math.cos(th),.05/b),s=Math.sin(th);
  for(const sg of [1,-1]){const x0=sg>0?G.v0:G.v1;for(let i=0;i<nh;i++){const A=[x0+sg*i*b*c,a-(i%2?b*s:0)],B=[x0+sg*(i+1)*b*c,a-(i%2?0:b*s)],L=Math.hypot(B[0]-A[0],B[1]-A[1])||1,u=[(B[0]-A[0])/L,(B[1]-A[1])/L],nn=[-u[1],u[0]],k=nn[1]>0||(Math.abs(nn[1])<1e-6&&nn[0]*sg>0)?-1:1,P=(q,y)=>[A[0]+u[0]*q*L+nn[0]*k*y,A[1]+u[1]*q*L+nn[1]*k*y];P.b=b;
    if(fein)out.push(...ladenblatt(P,z0,z1,1));else out.push({p:[P(0,0),P(1,0),P(1,.035),P(0,.035)],z0,z1,k:'b',blatt:1})}}
  out.push(R(G.v0-.03,G.v1+.03,G.a,G.a-.09,z1,z1+.07,'g',{schiene:1}));return out}
 return out}

/* ================= Stellung (nur 3D) ================= */
const S=()=>C.M.sonnst||{},Sw=()=>C.M.sonnst||(C.M.sonnst={alle:0,je:{}}),FREI={markise:0,sonnensegel:1,lamellendach:1,lamellendach_w:1};
const wand=o=>C.M.walls.find(w=>w.id===o.wall);
const stellung=o=>{const s=S(),j=s.je&&s.je[o.id];return j!=null?+j:s.alle!=null&&!(o.s&&s.vor!==1)?+s.alle:o.s?FREI[o.s]:0};
const winkel=()=>S().lam!=null?+S().lam:.35,farbe=()=>S().farbe||FARBEN[0][0];
const frei=()=>(C.M.symb||[]).filter(e=>FREI[e.s]!=null&&e.p&&!e.ab&&!e.weg),amFenster=()=>C.M.open.filter(hat),alle=()=>amFenster().concat(frei());
const merken=()=>{try{localStorage.setItem('bzcad-proto-v4',C.snap())}catch(_){}};// wie die Sonne in mod/render.js: keine Planänderung, kein Neurechnen
function setzen(ids,v){const s=Sw();v=Math.round(cl(v,0,1)*100)/100;if(!ids){s.alle=v;s.je={};s.vor=1}else for(const i of ids)(s.je||(s.je={}))[i]=v}
// «Spiel»: je Fenster eine übliche Stellung, Nachbarn verschieden
function spiel(){const s=Sw(),W=[0,0,.35,.6,1,1,0,.8];s.je={};let alt=-1;for(const o of alle()){let k;do k=Math.floor(Math.random()*W.length);while(W[k]===W[alt]);alt=k;s.je[o.id]=o.s?(W[k]>.5?1:.5):W[k]}}

/* ================= 3D ================= */
const MATS=new Map(),mat=(c,x)=>{const k=c+JSON.stringify(x||{});return MATS.get(k)||MATS.set(k,new T.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:.15,side:T.DoubleSide},x))).get(k)};
function bauen(m3,li,pick){for(const c of m3.children.filter(c=>c.name==='sonnenschutz')){m3.remove(c);c.geometry.dispose();const i=pick.indexOf(c);if(i>=0)pick.splice(i,1)}
 const by={},B=k=>by[k]||(by[k]={a:[],ids:[]}),LV=C.M.levels;
 for(const o of amFenster()){const w=wand(o),i=w?LV.findIndex(l=>l.id===w.lv):-1;if(i<0||C.cutTop&&i>li||w.ab||o.ab)continue;if(C.noIso&&C.WT[w.type].layers.some(l=>l[0]==='daemm'))continue;const I=C.infC.get(w.id)||C.info(w);
  for(const K of koerper(o,stellung(o),winkel(),true)){const b=B(C.sel===o.id?'s':K.k);if(K.v){const V=K.v.map(q=>[...C.pt(I,q[0],q[1]),q[2]]);C.solid3(b.a,b.ids,o.id,V.slice(0,4),V.slice(4))}else C.prism(b.a,b.ids,o.id,K.p.map(q=>C.pt(I,q[0],q[1])),K.z0,K.z1)}}
 for(const e of frei()){const i=LV.findIndex(l=>l.id===e.lv);if(i<0||C.cutTop&&i>li)continue;const X=C.SYMB.symXf(e);for(const K of tuch(e,stellung(e))){const b=B(C.sel===e.id?'s':K.k),V=K.v.map(q=>[...X([q[0],q[1]]),q[2]]);C.solid3(b.a,b.ids,e.id,V.slice(0,4),V.slice(4))}}
 for(const k in by){const b=by[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.a,3));g.computeVertexNormals();
  const m=k==='s'?mat('#7fb6ff'):k==='b'?mat(farbe()):k==='t'?mat('#e8e1d3',{roughness:.95,metalness:0}):k==='m'?mat('#8d9296',{metalness:.4}):mat('#4a4f54'),o=new T.Mesh(g,m);o.name='sonnenschutz';o.castShadow=o.receiveShadow=true;o.userData.ids=b.ids;o.userData.std=m;o.userData.cap=C.capMat(m,'so'+k);m3.add(o);pick.push(o)}}
H.build3.push(function sonnenschutz(m3,{li,pick}){bauen(m3,li,pick)});
function neu3(){if(!['d3','beide'].includes(C.viewMode)&&!C.model3)return;bauen(C.model3,C.M.levels.findIndex(l=>l.id===C.M.cur),C.pick);if(C.shadow3)C.shadow3();if(C.wake3)C.wake3()}
// Dämmung und Putz überdecken den Rahmen oben 8 cm, wie seitlich (fehlte im 3D) – darunter kommt der Storen heraus
H.fenster3.unshift((o,{I,lo,hi,z0,B,prism,isO})=>{if(!fen(o)||C.noIso)return false;const l=lapVon(o,I)&&C.lapU(o),n=I.ly.length;if(!l)return false;const f0=o.lage==='daemm'?I.d[I.ly[n-1][0]==='putz'?n-1:n]:C.kF(o,I),zt=z0+(o.sill||0)+o.h;
 for(let k=I.core+1;k<n;k++){const i=Math.min(I.d[k],f0);if(i-I.d[k+1]<.002)continue;const b=B(isO?'sel':I.ly[k][0]);prism(b.a,b.ids,o.wall,[[lo,i],[hi,i],[hi,I.d[k+1]],[lo,I.d[k+1]]].map(q=>C.pt(I,q[0],q[1])),zt-l,zt);const u=C.ansF(o)||o.lage==='daemm'?0:C.rvS(o,'u'),zs=z0+(o.sill||0);if(u>.03)prism(b.a,b.ids,o.wall,[[lo,i],[hi,i],[hi,I.d[k+1]],[lo,I.d[k+1]]].map(q=>C.pt(I,q[0],q[1])),zs,zs+u-.03)/* mod:rahmenverb unten bis unter die Fensterbank */}
 return false});

/* ================= Grundriss ================= */
H.planDraw.push(lv=>{if(!['plan','beide'].includes(C.viewMode))return'';let s='';const lw=C.lw;
 for(const o of amFenster()){const w=wand(o);if(!w||w.lv!==lv)continue;const I=C.infC.get(w.id)||C.info(w),on=C.sel===o.id,col=on?'#0a84ff':w.ab||o.ab?'#c9a000':(C.M.pv==='umbau'&&(o.ph||w.ph||'n')==='n')?'#e10600':'#222',Q=P=>C.PL(P.map(q=>C.pt(I,q[0],q[1])));let e='';
  for(const K of koerper(o,0,0,false)){if(K.blatt)e+=`<polygon points="${Q(K.p)}" fill="#fff" stroke="${col}" stroke-width="${lw(.18)}"/>`;
   else if(K.fs&&C.scale<=50)e+=`<polygon data-ss-fs="1" points="${Q(uProfil(K))}" fill="#fff" stroke="${col}" stroke-width="${lw(.13)}"/>`;
   else if(K.gh||K.schiene)e+=`<polygon points="${Q(K.p)}" fill="none" stroke="${col}" stroke-width="${lw(.13)}" stroke-dasharray="${f1(C.T(1.2))} ${f1(C.T(.8))}"/>`}
  if(e)s+=`<g data-ss="${o.id}" data-ssart="${o.sk}" pointer-events="none">${e}</g>`}
 return s});
// Führungsschiene im Grundriss: U, offen zur Fenstermitte; fs = 0 linke, 1 rechte Schiene
function uProfil(K){const [[t0,d0],[t1],[,d1]]=K.p,a=K.li?t0:t1,b=K.li?t1:t0,s=Math.sign(b-a),e=Math.sign(d1-d0);return[[a,d0],[b,d0],[b,d0+e*FW],[a+s*FW,d0+e*FW],[a+s*FW,d1-e*FW],[b,d1-e*FW],[b,d1],[a,d1]]}
const schienen=o=>koerper(o,0,0,false).filter(K=>K.fs).map(uProfil);
// Umriss des Kastens für mod/fenstertueren.js und mod/detail50.js (gestrichelt, liegt über der Schnittebene)
const nische=(o,I)=>{const K=kasten(o);return K&&!K.sicht?K:null};

/* ================= Fassade und Schnitt ================= */
const huelle=P=>{const Q=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=L=>{const r=[];for(const q of L){while(r.length>1&&cr(r[r.length-2],r[r.length-1],q)<=1e-12)r.pop();r.push(q)}r.pop();return r};return h(Q).concat(h(Q.reverse()))};
H.elevData.push(({E,items,cuts,U,Dp,ivCut})=>{if(!/^(ansicht|schnitt)$/.test(C.viewMode))return;const fein=C.scale<=50;
 const put=(d,pts,o)=>{const us=pts.map(q=>q[0]),zs=pts.map(q=>q[1]);items.push(Object.assign({t:'p',d,pts,u0:Math.min(...us),u1:Math.max(...us),ss:1,lw:.18,fill:'#fff'},o))};
 for(const o of amFenster()){const w=wand(o);if(!w||w.ab||o.ab)continue;const G=geo(o);if(!G)continue;const I=G.I,vorn=-(I.n[0]*E.v[0]+I.n[1]*E.v[1])<-.5;
  for(const K of koerper(o,0,0,false)){if(K.fs&&!fein)continue;const P=K.p.map(q=>C.pt(I,q[0],q[1])),ds=P.map(Dp),a=Math.min(...ds),b=Math.max(...ds);
   if(E.cut&&a<0&&b>0){if(K.fs)continue;const iv=ivCut(P);if(iv)cuts.push({u0:iv[0],u1:iv[1],z0:K.z0,z1:K.z1,mat:K.blatt?'holz':K.gh?'luft':'frame',nox:1,ss:1});continue}
   if(E.cut&&b<=0||!vorn)continue;const us=P.map(U),u0=Math.min(...us),u1=Math.max(...us),r=(p,q,c,d)=>[[p,c],[q,c],[q,d],[p,d]],fl=Dp(C.pt(I,o.t,G.a)),d=Math.min(a,fl-.004),fz=o.id;
   put(d,r(u0,u1,K.z0,K.z1),{fz,lw:K.fs?.13:.18});
   if(K.blatt&&u1-u0>.2){put(d-.001,r(u0+.055,u1-.055,K.z0+.08,K.z1-.08),{fz,lw:.13});if(fein)for(let z=K.z0+.13;z<K.z1-.1;z+=.05)put(d-.002,[[u0+.055,z],[u1-.055,z]],{fz,lw:.09,offen:1,fill:'none'})}}}
 // Tuch und Lamellen im Freien: Segel gespannt, Markise eingefahren, Lamellendach geschlossen
 for(const e of frei()){const X=C.SYMB.symXf(e);for(const K of tuch(e,e.s==='markise'?0:1)){const P=K.v.map(q=>({q:X([q[0],q[1]]),z:q[2]})),D=P.map(p=>Dp(p.q)),a=Math.min(...D),b=Math.max(...D);
   if(E.cut&&a<0&&b>0){const S=[],KA=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];for(const [i,j] of KA)if((D[i]<0)!==(D[j]<0)){const t=D[i]/(D[i]-D[j]);S.push([U(P[i].q)+(U(P[j].q)-U(P[i].q))*t,P[i].z+(P[j].z-P[i].z)*t])}
    if(S.length>2){const h=huelle(S),x=h.map(q=>q[0]),z=h.map(q=>q[1]);if(h.length>2)cuts.push({poly:h,mat:'frame',u0:Math.min(...x),u1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),ss:1})}continue}
   if(E.cut&&b<=0)continue;const h=huelle(P.map(p=>[U(p.q),p.z]));if(h.length>2)put(a,h,{fz:e.id,lw:.1,ns:e.s==='sonnensegel'})}
  if(e.s==='sonnensegel')for(const K of segelKante(e)){const P=K.map(q=>[X([q[0],q[1]]),q[2]]),D=P.map(q=>Dp(q[0]));if(E.cut&&Math.min(...D)<=0)continue;put(Math.min(...D)-.01,P.map(q=>[U(q[0]),q[1]]),{fz:e.id,lw:.18,offen:1,fill:'none'})}}});

// Nische in der Dämmung aussparen (nach allen anderen Erweiterungen des Schnitts)
function ohne(c,u0,u1,z0,z1){const a=c.u0,b=c.u1,p=c.z0,q=c.z1,e=1e-4,mk=P=>{const {poly,...r}=c,x=P.map(v=>v[0]),z=P.map(v=>v[1]);return Object.assign(r,{poly:P,u0:Math.min(...x),u1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)})};
 u0=Math.max(a,u0);u1=Math.min(b,u1);z0=Math.max(p,z0);z1=Math.min(q,z1);const L=u0-a>e,Re=b-u1>e,Un=z0-p>e,Ob=q-z1>e,rk=(x0,x1,y0,y1)=>{const {poly,...r}=c;return Object.assign(r,{u0:x0,u1:x1,z0:y0,z1:y1})};
 if(L&&Re&&Ob&&!Un)return[mk([[a,p],[u0,p],[u0,z1],[u1,z1],[u1,p],[b,p],[b,q],[a,q]])];
 if(L&&!Re&&Ob&&!Un)return[mk([[a,p],[u0,p],[u0,z1],[b,z1],[b,q],[a,q]])];
 if(!L&&Re&&Ob&&!Un)return[mk([[a,z1],[u1,z1],[u1,p],[b,p],[b,q],[a,q]])];
 const o=[];if(Un)o.push(rk(a,b,p,z0));if(Ob)o.push(rk(a,b,z1,q));if(L)o.push(rk(a,u0,z0,z1));if(Re)o.push(rk(u1,b,z0,z1));return o}
let PAK=[];// Storenpaket im Kasten, gezeichnet in elevDraw
H.elevPost.push(D=>{PAK=[];const E=D.E;if(!E||!E.cut)return;const cuts=D.cuts,U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1];
 for(const o of amFenster()){const G=geo(o),K=G&&kasten(o,G);if(!K||G.w.ab||o.ab)continue;const I=G.I,q0=Dp(C.pt(I,0,K.kF)),q1=Dp(C.pt(I,1,K.kF));if(Math.abs(q1-q0)<1e-6)continue;
  const ud=d=>{const s0=Dp(C.pt(I,0,d)),s1=Dp(C.pt(I,1,d)),s=-s0/(s1-s0);return[s,U(C.pt(I,s,d))]},A=ud(K.kF),B=ud(K.kB);if(A[0]<G.v0||A[0]>G.v1||B[0]<G.v0||B[0]>G.v1)continue;
  const u0=Math.min(A[1],B[1]),u1=Math.max(A[1],B[1]);PAK.push({u0,u1,um:(A[1]+B[1])/2,z0:K.z0,z1:K.z1,sk:o.sk,h:G.zf-G.zb,zb:G.zb,rest:K.sicht?null:K.rest,ub:ud(K.kB+(K.rest||0))[1],st:(u1-u0)/(K.kB-K.kF)});if(K.sicht)continue;
  const uA=ud(G.a)[1],a0=Math.min(u0,uA),a1=Math.max(u1,uA),iso=c=>(c.mat==='daemm'||c.mat==='putz'||c.mat==='holz'||c.mat==='luft')&&!c.ss&&(!c.poly||c.poly.length===4&&c.poly.every(v=>(Math.abs(v[0]-c.u0)<1e-4||Math.abs(v[0]-c.u1)<1e-4)&&(Math.abs(v[1]-c.z0)<1e-4||Math.abs(v[1]-c.z1)<1e-4)));
  // Überdämmung unten und Dämmung darüber sind ein Stück
  for(const c of cuts.slice()){if(!iso(c)||c.mat!=='daemm'||Math.abs(c.z1-G.zt)>1e-4||Math.abs(c.z0-G.zf)>1e-3)continue;const d=cuts.find(x=>x!==c&&iso(x)&&x.mat==='daemm'&&Math.abs(x.z0-G.zt)<1e-3&&Math.abs(x.u0-c.u0)<.004&&Math.abs(x.u1-c.u1)<.004);if(d){if(d.poly)delete d.poly;d.z0=c.z0;cuts.splice(cuts.indexOf(c),1)}}
  for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(!iso(c)||c.u1<=a0+1e-4||c.u0>=a1-1e-4||c.z1<=K.z0+1e-4||c.z0>=K.z1-1e-4)continue;cuts.splice(i,1,...ohne(c,a0,a1,K.z0,K.z1))}
  cuts.push({u0,u1,z0:K.z0,z1:K.z1,mat:'luft',ss:1,nische:1})}});
H.elevDraw.unshift(D=>{if(!D.E||!D.E.cut||C.scale>50||!PAK.length)return'';let s='';const P=(u,z)=>C.W2S([u,z]).map(f1).join(','),lw=C.lw,rc=(a,b,c,d,w=.13,f='#fff')=>`<polygon points="${P(a,c)} ${P(b,c)} ${P(b,d)} ${P(a,d)}" fill="${f}" stroke="#222" stroke-width="${lw(w)}"/>`,ln=(a,b,z)=>`<path d="M${P(a,z)}L${P(b,z)}" stroke="#222" stroke-width="${lw(.1)}"/>`;
 for(const k of PAK){const m=k.um,g=k.st;s+=`<g data-ss="paket" pointer-events="none">`;
  // Führungsschiene hinter der Schnittebene, in der Achse des Kastens bis zur Fensterbank; Achse gestrichelt bis zur Welle (802 Detail 9, 597 Detail 47)
  {const r=C.W2S([m-FS/2*g,k.z0]),q=C.W2S([m+FS/2*g,k.zb]),x=C.W2S([m,k.z0]);s+=`<g data-ss="schiene"><rect x="${f1(Math.min(r[0],q[0]))}" y="${f1(r[1])}" width="${f1(Math.abs(q[0]-r[0]))}" height="${f1(q[1]-r[1])}" fill="#fff" stroke="#222" stroke-width="${lw(.13)}"/><path d="M${f1(x[0])} ${f1(r[1])}V${f1(q[1])}" stroke="#222" stroke-width="${lw(.1)}" stroke-dasharray="${f1(C.T(1.2))} ${f1(C.T(.8))}"/></g>`}
  const kr=(z,r)=>{const c=C.W2S([m,z]),p=r*C.pv.s*1.35;return`<path data-ss="kreuz" d="M${f1(c[0]-p)} ${f1(c[1])}H${f1(c[0]+p)}M${f1(c[0])} ${f1(c[1]-p)}V${f1(c[1]+p)}" stroke="#222" stroke-width="${lw(.1)}"/>`},kreis=(z,r)=>{const c=C.W2S([m,z]);return`<circle data-ss="welle" cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r*C.pv.s)}" fill="#fff" stroke="#222" stroke-width="${lw(.13)}"/>`+kr(z,r)};
  if(k.sk==='raff'){const a=m-.044*g,b=m+.044*g,zo=k.z1-.015-.058;s+=kreis(k.z1-.015-.029,.029);const zu=k.z0+.015,st=Math.max(.008,.9/C.pmm?C.pm(.5):.012);s+=rc(a,b,zu,zu+.015);for(let z=zu+.015+st;z<zo-.004;z+=st)s+=ln(a,b,z)}
  else if(k.sk==='roll'){const r=Math.min((k.u1-k.u0)/2,(k.z1-k.z0)/2,.045+.012*k.h)-.006,z=k.z1-r-.012,c=C.W2S([m,z]),ri=f=>`<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r*f*C.pv.s)}" fill="#fff" stroke="#222" stroke-width="${lw(.1)}"/>`;s+=ri(1)+ri(.75)+kreis(z,r*.45)+rc(m-.008*g,m+.008*g,k.z0+.01,k.z0+.06)}
  else s+=kreis(k.z1-.065,.045)+rc(m-.015*g,m+.015*g,k.z0+.01,k.z0+.04);
  if(k.rest>.004&&C.scale<=20){const c=C.W2S([(k.ub+(k.st>0&&k.ub<k.um?k.u0:k.u1))/2,(k.z0+k.z1)/2]);s+=`<text data-ss="rest" x="${f1(c[0])}" y="${f1(c[1])}" font-size="${f1(C.T(1.8))}" fill="#007a1f" text-anchor="middle" transform="rotate(-90 ${f1(c[0])} ${f1(c[1])})" stroke="#fff" stroke-width="${lw(.6)}" paint-order="stroke">${cm1(k.rest)}</text>`}
  s+='</g>'}
 return s});

/* ================= Bibliothek: Markise, Sonnensegel, Lamellendach ================= */
const AU=C.aussen,{Q,L,T:Tx,R:Rz,F:Fl}=AU.form,GR='Sonnenschutz',ME=0x4a4f54,PF=.15,TR=.22;// Lamellendach: Pfosten 15 × 15, Träger 22 cm hoch (Annahme)
const eck=(w,d)=>[[.05,.05],[w-.05,.05],[w-.05,d-.05],[.05,d-.05]];
const pfo=(w,d,an)=>{const ny=d>6.25?3:2,o=[];for(let i=an?1:0;i<ny;i++)for(const x of [0,w-PF])o.push([x,(d-PF)*i/(ny-1)]);return o};
const lam=an=>({g:GR,n:an?'Lamellendach an der Fassade':'Lamellendach freistehend',kw:'sonnenschutz pergola lamellen dach terrasse bioklimatisch überdachung',w:4,d:3.5,vw:1,vd:1,wand:an,bau:1,h:[2.5,2.1,3],fl:an?0:1,hl:'Höhe',
 dr:(w,d)=>{const o=[Rz(0,0,w,d,2),Rz(PF,PF,w-2*PF,d-2*PF,2),Tx(w/2,d/2,'Lamellendach')];for(const [x,y] of pfo(w,d,an))o.push(Rz(x,y,PF,PF,0));return o},
 ko:(w,d,h,t)=>{const z=t(w/2,d/2)+h,b=PF;return[...pfo(w,d,an).map(([x,y])=>Q(x,y,x+b,y+b,t(x,y),z-TR,ME,{m:'frame'})),Q(0,0,w,b,z-TR,z,ME,{m:'frame'}),Q(0,d-b,w,d,z-TR,z,ME,{m:'frame'}),Q(0,b,b,d-b,z-TR,z,ME,{m:'frame'}),Q(w-b,b,w,d-b,z-TR,z,ME,{m:'frame'})]},
 info:'Üblich bis 5.00 m Breite, 7.05 m Tiefe und 35 m² je Feld, ab 6.25 m Tiefe sechs statt vier Stützen (storen.ch LD 6). Pfosten 15 × 15 und Träger 22 cm sind Annahmen.'});
AU.dazu({
 markise:{g:GR,n:'Gelenkarmmarkise (Kassette)',kw:'sonnenschutz markise storen terrasse sitzplatz balkon knickarm',w:4,d:3,vw:1,vd:1,wand:1,h:[2.6,2,4],hl:'Oberkante Kassette',nosit:1,
  dr:(w,d)=>[Rz(0,0,w,.28,0),Rz(0,.28,w,d-.28,2),Tx(w/2,(d+.28)/2,'Markise')],ko:(w,d,h,t)=>{const z=t(w/2,d/2)+h;return[Q(0,0,w,.28,z-.16,z,ME,{m:'frame'})]},
  info:'Tiefe = ganzer Ausfall ab Fassade. Üblich 1.76 bis 6.00 m breit, Ausfall bis 4.00 m (storen.ch KGM 6, Kassette 28 × 16 cm). Im Plan eingefahren, der Ausfall ist gestrichelt.'},
 sonnensegel:{g:GR,n:'Sonnensegel',kw:'sonnenschutz segel tuch terrasse garten schatten',w:5,d:4,vw:1,vd:1,fl:1,nosit:1,h:[3,2.2,5],hl:'Höhe hohe Ecken',
  dr:(w,d)=>[L(segelRand(w,d),1,2),...eck(w,d).map(([x,y])=>['c',x,y,.05,0]),Tx(w/2,d/2,'Sonnensegel')],ko:(w,d,h,t)=>eck(w,d).map(([x,y],i)=>AU.form.rund(x,y,.045,t(x,y),t(w/2,d/2)+h-(i%2?.8:0)+.1,ME,{m:'frame'})),
  info:'Zwei Ecken hoch, zwei 80 cm tiefer. Masten und Fundamente nach Angabe des Segelmachers.'},
 lamellendach:lam(0),lamellendach_w:lam(1)});
function segelRand(w,d){const E=eck(w,d),o=[];for(let i=0;i<4;i++){const a=E[i],b=E[(i+1)%4];for(let j=0;j<8;j++){const s=j/8,k=.09*4*s*(1-s),m=[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s];o.push([m[0]+(w/2-m[0])*k*1.2,m[1]+(d/2-m[1])*k*1.2])}}return o}
// Fläche des Segels: zwei Ecken hoch, zwei tief, Ränder nach innen geschwungen; s, t = 0…1
const segelP=(w,d,z)=>{const E=eck(w,d),zz=E.map((q,i)=>z-(i%2?.8:0));return(s,t)=>{const k=.09*4*Math.max(s*(1-s)*(1-4*t*(1-t)),t*(1-t)*(1-4*s*(1-s)))*1.2,x=E[0][0]+(E[1][0]-E[0][0])*s,y=E[0][1]+(E[3][1]-E[0][1])*t;return[x+(w/2-x)*k,y+(d/2-y)*k,(zz[0]*(1-s)+zz[1]*s)*(1-t)+(zz[3]*(1-s)+zz[2]*s)*t]}};
const segelKante=e=>{const [w,d]=C.SYMB.symSize(e),f=segelP(w,d,AU.boden(e)(w/2,d/2)+(+e.h||AU.AU[e.s].h[0])),V=Array.from({length:13},(_,i)=>i/12);return[V.map(q=>f(q,0)),V.map(q=>f(1,q)),V.map(q=>f(q,1)),V.map(q=>f(0,q))]};
// Das Bewegliche: Tuch, Arme, Lamellen in lokalen Koordinaten {v:[8 Punkte]}, unten 4, oben 4
function tuch(e,pos){const [w,d]=C.SYMB.symSize(e),b=AU.boden(e),h=+e.h||AU.AU[e.s].h[0],z=b(w/2,d/2)+h,o=[],pl=(A,s,k)=>o.push({v:[...A.map(q=>[q[0],q[1],q[2]-s]),...A],k});
 if(e.s==='markise'){const a=.24,y=.28+Math.max(0,d-.28)*pos,tn=Math.tan(14*Math.PI/180),z0=z-.05,zv=z0-(y-a)*tn;if(pos<.02)return o;
  pl([[.06,a,z0],[w-.06,a,z0],[w-.06,y-.04,zv],[.06,y-.04,zv]],.004,'t');pl([[.03,y-.06,zv+.02],[w-.03,y-.06,zv+.02],[w-.03,y,zv+.02],[.03,y,zv+.02]],.1,'g');pl([[.06,y-.008,zv-.08],[w-.06,y-.008,zv-.08],[w-.06,y-.002,zv-.08],[.06,y-.002,zv-.08]],.18,'t');
  const arm=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,n=[-(q[1]-p[1])/l*.025,(q[0]-p[0])/l*.025];pl([[p[0]-n[0],p[1]-n[1],p[2]],[q[0]-n[0],q[1]-n[1],q[2]],[q[0]+n[0],q[1]+n[1],q[2]],[p[0]+n[0],p[1]+n[1],p[2]]],.05,'g')};
  const la=Math.min((d-.28)*.56,w/2-.15),dy=(y-a)/2,dx=Math.sqrt(Math.max(0,la*la-dy*dy)),zz=q=>z0-(q-a)*tn-.05;for(const [x,s] of [[.3,1],[w-.3,-1]]){const m=[x+s*dx,a+dy,zz(a+dy)];arm([x,a,zz(a)],m);arm(m,[x,y-.05,zz(y-.05)])}return o}
 if(e.s==='sonnensegel'){if(pos<.02)return o;const N=12,RND=segelP(w,d,z);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++)pl([RND(i/N,j/N),RND((i+1)/N,j/N),RND((i+1)/N,(j+1)/N),RND(i/N,(j+1)/N)],.004,'t');return o}
 // Lamellen quer zur Tiefe, drehen um die Längsachse: 1 = geschlossen, 0 = 90° offen
 const y0=PF,y1=d-PF,n=Math.max(1,Math.round((y1-y0)/.2)),t=(y1-y0)/n,wk=(1-pos)*Math.PI/2,c=Math.cos(wk)*t*.52,s=Math.sin(wk)*t*.52,zm=z-.09;for(let i=0;i<n;i++){const y=y0+(i+.5)*t,dy=.012*Math.sin(wk),dz=.012*Math.cos(wk);o.push({v:[[PF,y-c+dy,zm-s-dz],[w-PF,y-c+dy,zm-s-dz],[w-PF,y+c+dy,zm+s-dz],[PF,y+c+dy,zm+s-dz],[PF,y-c-dy,zm-s+dz],[w-PF,y-c-dy,zm-s+dz],[w-PF,y+c-dy,zm+s+dz],[PF,y+c-dy,zm+s+dz]],k:'b'})}return o}

/* ================= Wählen: für ein Fenster, die Auswahl, das Geschoss, das Haus ================= */
const aussenW=w=>{const t=w&&C.WT[w.type];return !!t&&!w.ab&&!w.bg&&(t.aw||t.layers.some(l=>l[0]==='daemm'))};
const passend=o=>fen(o)&&!o.ab&&o.w>=.5&&o.h>=.5&&aussenW(wand(o));
function auswahl(o){const ids=C.kontext&&C.kontext.selIds?C.kontext.selIds():[];const L=ids.map(i=>C.M.open.find(x=>x.id===i)).filter(fen);return L.includes(o)?L:[o]}
function geben(L,k,wo){for(const o of L){if(k)o.sk=k;else delete o.sk;delete o.skh;delete o.skm;delete o.skl}C.commit();C.say((k?ART[k].lang:'Kein Sonnenschutz')+': '+(L.length===1?C.on(L[0]):L.length+' Fenster'+(wo?' '+wo:''))+'. Ctrl+Z holt zurück.')}
const it=(t,f)=>({t,f}),haus=()=>C.M.open.filter(passend);
H.ctx.push((el,id)=>{if(!el||C.kindOf(id)!=='open'||!fen(el))return null;const L=auswahl(el),k=el.sk&&ART[el.sk]?el.sk:'',w=wand(el),I=C.infC.get(w.id)||C.info(w);
 const out=[{t:'Sonnenschutz: '+(k?ART[k].n:'keiner'),key:'›',sub:()=>[it('keiner'+(k?'':' ✓'),()=>geben(L,'')),...Object.entries(ART).map(([q,a])=>it(a.lang+(q===k?' ✓':''),()=>geben(L,q))),
   it('Gleich wie hier: ganzes Geschoss',()=>geben(haus().filter(o=>wand(o).lv===w.lv),k,'im Geschoss')),
   it('Gleich wie hier: ganze Fassade',()=>geben(haus().filter(o=>{const J=C.infC.get(o.wall)||C.info(wand(o));return J.n[0]*I.n[0]+J.n[1]*I.n[1]>.98}),k,'an dieser Fassade')),
   it('Gleich wie hier: ganzes Haus',()=>geben(haus(),k,'im ganzen Haus'))]}];
 if(k)out.push({t:'Im 3D: '+text(el,stellung(el)),key:'›',sub:()=>[[0,'0'],[.35,''],[.65,''],[1,'1']].map(([v])=>it(text(el,v),()=>{setzen(L.map(o=>o.id),v);merken();neu3();ui();C.say(C.on(el)+' im 3D: '+text(el,v)+'. In den Plänen bleibt der Sonnenschutz versorgt.')}))});
 return out});
function text(o,v){const p=Math.round(v*100);if(o.s==='sonnensegel')return v<.02?'abgenommen':'gespannt';if(o.s==='markise')return v<.02?'eingefahren':v>.98?'ganz ausgefahren':p+' % ausgefahren';if(o.s)return v<.02?'Lamellen offen':v>.98?'Lamellen geschlossen':'Lamellen '+Math.round((1-v)*90)+'° offen';
 return o.sk==='schieb'||o.sk==='falt'?v<.02?'offen':v>.98?'geschlossen':p+' % geschlossen':v<.02?'oben':v>.98?'unten':p+' % unten'}
const NAM={raff:'raff(?:storen|lamellen|lamellenstoren)?|lamellenstoren|storen(?:kasten)?',roll:'roll(?:laden|läden)',zip:'senkrechtmarkisen?',schieb:'schiebel[aä]den',falt:'faltl[aä]den'};
H.commands.unshift(s=>{s=String(s).trim().toLowerCase();for(const k in NAM)if(new RegExp('^(?:'+NAM[k]+') (?:alle|überall)$').test(s)){const L=haus().filter(o=>!o.sk);for(const o of L)o.sk=k;C.commit();return L.length?ART[k].lang+` bei ${L.length} Fenstern gesetzt.`:'Alle Fenster haben schon einen Sonnenschutz.'}
 if(/^(?:storen|sonnenschutz) (?:weg|keine)$/.test(s)){const L=amFenster();for(const o of L)delete o.sk;C.commit();return 'Sonnenschutz bei '+L.length+' Fenstern entfernt.'}
 const m=s.match(/^(?:alle )?(?:storen|sonnenschutz) (rauf|hoch|auf|oben|runter|herunter|ab|unten|zu|spiel|zufällig|\d+ ?%)$/);if(m){if(/spiel|zuf/.test(m[1]))spiel();else setzen(null,/%/.test(m[1])?parseInt(m[1])/100:/rauf|hoch|auf|oben/.test(m[1])?0:1);merken();neu3();ui();return 'Sonnenschutz im 3D eingestellt. In den Plänen bleibt er versorgt.'}});

/* ---------- Eigenschaften ---------- */
const reg=(id,v,x='')=>`<input type="range" min="0" max="100" step="5" value="${Math.round(v*100)}" ${id}${x}>`;
H.propsAdd.push((el,id)=>{const F=id&&C.kindOf(id)==='open'&&hat(el),Z=el&&FREI[el.s]!=null;if(!F&&!Z)return'';let h='';
 if(F){const G=geo(el),K=kasten(el,G);if(K)h+=`<div class="row"><label>Kasten sitzt</label><select data-ssk="skl"><option value="">in der Dämmung</option><option value="sicht"${el.skl==='sicht'?' selected':''}>sichtbar vor der Fassade</option></select></div><p class="sub">Kasten ${cm1(K.h)} × ${cm1(ART[el.sk].tief)} cm${vonHand(el)?' (von Hand)':', Höhe automatisch aus der Fensterhöhe'}. ${K.sicht?el.skl==='sicht'?'Aussen sichtbar.':'Die Dämmung ist zu dünn, darum sitzt er sichtbar vor der Fassade.':'Vorne Blechblende, dahinter '+cm1(K.rest)+' cm Dämmung.'}</p>`+(K.sicht?'':`<div class="row"><label>Ausführung</label><select data-ssk="skv">${[['','wie Projekt ('+(C.M.sonnk||'A')+')'],['A','A: Rahmen hinter dem Kasten'],['B','B: Kasten vor dem Beton']].map(([v,n])=>`<option value="${v}"${(el.skv||'')===v?' selected':''}>${n}</option>`).join('')}</select></div><div class="row"><label>Im Projekt</label><select data-ssproj>${[['','A: Rahmen hinter dem Kasten (Bürovorgabe)'],['B','B: Kasten vor dem Beton']].map(([v,n])=>`<option value="${v}"${(C.M.sonnk==='B'?'B':'')===v?' selected':''}>${n}</option>`).join('')}</select></div>`);else h+=`<p class="sub">${el.sk==='schieb'?'Offen steht der Laden neben dem Fenster, so auch in Plan und Fassade.':'Offen sind die Flügel seitlich gefaltet, so auch in Plan und Fassade.'}</p>`}
 return `<div data-ss="props">${h}<div class="row"><label>Im 3D</label>${reg('data-ssp="'+esc(id)+'"',stellung(el),' style="flex:1;min-width:60px"')}<output style="width:86px;font-size:11.5px">${text(el,stellung(el))}</output></div></div>`});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.ssk;if(!k||!t.closest('#props'))return;const o=C.sel&&C.findAny(C.sel);if(!fen(o))return;for(const x of auswahl(o))if(kastenArt(x)){if(t.value)x[k]=t.value;else delete x[k]}C.commit();C.renderProps()});

document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.ssproj===undefined||!t.closest('#props'))return;if(t.value)C.M.sonnk=t.value;else delete C.M.sonnk;C.commit();C.renderProps()});

// Sichtbarer Blendrahmen: für jedes Fenster mit Aussendämmung davor, mit und ohne Sonnenschutz
H.propsAdd.push((el,id)=>{if(!id||C.kindOf(id)!=='open'||!fen(el))return'';const G=geo(el);if(!G||el.lage==='innen'||!G.I.ly.slice(G.I.core+1).some(l=>l[0]==='daemm'))return'';const T=el.ft&&C.ftypen?C.ftypen.typ(el.ft):null,rb=T?+T.rb:(C.rbStd?C.rbStd():C.RAHMEN);
 return`<div class="row" data-ss="frei"><label>Rahmen sichtbar cm</label><input type="text" data-ssfrei value="${cm1(rb-G.lap)}" title="So viel Blendrahmen bleibt aussen neben und über der Dämmung frei"></div><p class="sub">Fertiges Licht ${C.fm(G.v1-G.v0)} × ${C.fm(G.zf-G.zb)} m.</p>`});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.ssfrei===undefined||!t.closest('#props'))return;const o=C.sel&&C.findAny(C.sel);if(!fen(o))return;const v=parseFloat(String(t.value).replace(',','.'));for(const x of auswahl(o)){if(isFinite(v))x.frei=cl(v/100,0,.07);else delete x.frei}C.commit();C.renderProps()});

/* ---------- Leiste im 3D ---------- */
let AN=false;
const ziel=()=>{const ids=C.sel?[C.sel,...(C.kontext&&C.kontext.selIds?C.kontext.selIds():[])]:[];return[...new Set(ids)].map(i=>C.findAny(i)).filter(o=>o&&(hat(o)||FREI[o.s]!=null))};
function ui(){const p=$('#ssp');if(!p)return;p.style.display=AN?'block':'none';{const r=$('#rdp'),b=r&&r.offsetWidth&&r.getBoundingClientRect();p.style.left=b?r.offsetLeft+r.offsetWidth+8+'px':'10px'}const b=$('#ss_btn');if(b)b.style.background=AN?'var(--akz2)':'';if(!AN||p.contains(document.activeElement)&&document.activeElement.type==='range'&&document.activeElement.matches(':active'))return;
 const A=alle(),ohne=haus().filter(o=>!hat(o)),Zl=ziel(),W=A.map(stellung),gl=W.every(v=>v===W[0]);
 p.innerHTML=`<div class="hd"><b>Sonnenschutz im 3D</b><button type="button" data-ssb="zu" title="Schliessen" aria-label="Schliessen">×</button></div>`+
  (A.length?`<div class="z"><span>Alle</span>${reg('data-ssp="*"',gl?W[0]:.5,' aria-label="Alle"')}<output>${gl?(A.every(o=>!o.s)?text(A[0],W[0]):Math.round(W[0]*100)+' %'):'verschieden'}</output></div><div class="k"><button type="button" data-ssb="auf">Alle rauf</button><button type="button" data-ssb="ab">Alle runter</button><button type="button" data-ssb="spiel" title="Je Fenster eine andere Stellung, nochmals drücken mischt neu">Gemischt</button></div>`:'')+
  (Zl.length?`<div class="z"><span>${Zl.length>1?Zl.length+' gewählte':esc(Zl[0].s?AU.AU[Zl[0].s].n.split(' ')[0]:C.on(Zl[0]))}</span>${reg('data-ssp="sel"',stellung(Zl[0]),' aria-label="Gewählt"')}<output>${text(Zl[0],stellung(Zl[0]))}</output></div>`:A.length?'<p>Fenster im 3D anklicken, um es einzeln einzustellen.</p>':'')+
  (A.some(o=>o.sk==='raff')?`<div class="z"><span>Lamellen</span>${reg('data-ssp="lam"',winkel(),' aria-label="Lamellenwinkel"')}<output>${winkel()<.1?'offen':winkel()>.9?'zu':'schräg'}</output></div>`:'')+
  (A.length?`<div class="z"><span>Farbe</span><div class="fb">${FARBEN.map(([c,n])=>`<button type="button" data-ssf="${c}" title="${n}" aria-label="${n}" class="${c===farbe()?'on':''}" style="background:${c}"></button>`).join('')}</div></div>`:'')+
  (ohne.length?`<div class="k"><select id="ss_art" aria-label="Art">${Object.entries(ART).map(([k,a])=>`<option value="${k}">${a.lang}</option>`).join('')}</select><button type="button" data-ssb="setzen">Bei ${ohne.length} Fenstern einsetzen</button></div>`:'')+
  '<p>In den Plänen bleibt der Sonnenschutz immer versorgt.</p>'}
let T0=0;
function regler(t,fertig){const k=t.dataset.ssp,v=+t.value/100;let o;if(k==='lam')Sw().lam=v;else if(k==='*'){setzen(null,v);o=alle()[0]}else if(k==='sel'){const Z=ziel();setzen(Z.map(x=>x.id),v);o=Z[0]}else{o=C.findAny(k);setzen(o&&fen(o)?auswahl(o).map(x=>x.id):[k],v)}
 const a=t.parentNode.querySelector('output');if(a)a.textContent=k==='lam'?(v<.1?'offen':v>.9?'zu':'schräg'):o?text(o,v):'';if(!T0)T0=requestAnimationFrame(()=>{T0=0;if(['d3','beide'].includes(C.viewMode))neu3()});if(fertig){merken();ui()}}
for(const ev of ['input','change'])document.addEventListener(ev,e=>{const t=e.target;if(t.dataset&&t.dataset.ssp)regler(t,ev==='change')});
H.start.push(()=>{const bar=$('#d3bar'),host=$('#three');if(!bar||!host||$('#ss_btn'))return;const st=document.createElement('style');
 st.textContent='#ssp{display:none;position:absolute;left:10px;top:54px;z-index:30;width:292px;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.18);padding:10px 12px;font-size:13px}#ssp .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}#ssp .hd button{border:0;background:none;font-size:18px;line-height:1;cursor:pointer;padding:2px 6px}#ssp .z{display:grid;grid-template-columns:66px 1fr 82px;gap:8px;align-items:center;margin:6px 0}#ssp input[type=range]{width:100%;min-width:0}#ssp output{font-size:11.5px;color:#556}#ssp .k{display:flex;gap:6px;margin:6px 0;flex-wrap:wrap}#ssp .k button,#ssp select{border:1px solid #d5dbe2;background:#fff;border-radius:7px;padding:5px 9px;font:inherit;cursor:pointer}#ssp .fb{display:flex;gap:6px;grid-column:2/4}#ssp .fb button{width:24px;height:24px;border-radius:50%;border:1px solid #aab;cursor:pointer;padding:0}#ssp .fb button.on{outline:2px solid #0a84ff;outline-offset:2px}#ssp p{margin:6px 0 0;color:#667;font-size:11.5px}';document.head.appendChild(st);
 bar.insertAdjacentHTML('beforeend','<button class="ib" id="ss_btn" title="Storen, Läden, Markisen im 3D rauf und runter">Sonnenschutz</button>');host.insertAdjacentHTML('beforeend','<div id="ssp"></div>');
 $('#ss_btn').onclick=()=>{AN=!AN;ui()};const p=$('#ssp');for(const ev of ['pointerdown','wheel','keydown'])p.addEventListener(ev,e=>e.stopPropagation());
 p.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.ssb;if(b.dataset.ssf)Sw().farbe=b.dataset.ssf;else if(k==='zu')AN=false;else if(k==='auf')setzen(null,0);else if(k==='ab')setzen(null,1);else if(k==='spiel')spiel();
  else if(k==='setzen'){geben(haus().filter(o=>!hat(o)),$('#ss_art').value,'im ganzen Haus');ui();return}merken();neu3();ui()})});
H.refresh.push(()=>{if(AN)ui()});
document.addEventListener('click',()=>{if(AN)setTimeout(ui,0)});// Fenster «Visualisierung» auf oder zu: daneben statt darunter

/* ================= Prüfung ================= */
// Beton hinter dem Kasten: gleiche Fälle in einer Meldung. Als Ausführung B gewählt, stört der Beton nur bei zu wenig Dämmung dahinter
function kaelte(){const L=new Map();for(const x of amFenster()){if(x.ab)continue;const G=geo(x),K=G&&kasten(x,G),B=K&&beton(x,G,K);if(!B||ausf(x)!=='A'&&K.rest>=RESTB-1e-6)continue;
  const k=[cm1(B.h),B.st,cm1(K.rest),x.lage==='daemm',cm1(G.f0-G.a),ART[x.sk].tief].join('|');if(!L.has(k))L.set(k,[]);L.get(k).push({x,G,K,B})}
 return[...L.values()]}
const kaelteText=V=>{const {x,G,K,B}=V[0],q=Object.assign({},x),t=B.st?{d:0}:tiefer(q),dn=Math.ceil((ART[x.sk].tief+BL+RESTB)*100-1e-6),f=x.lage==='daemm'?0:dn/100-(G.f0-G.a);
 return `${V.length>1?V.length+' Fenster':C.on(x)}: Hinter dem Storenkasten liegen ${cm1(B.h)} cm ${B.st?'Sturz':'Beton'} mit ${K.rest>.004?'nur '+cm1(K.rest)+' cm':'keiner'} Dämmung (Bürodetails 6 bis 6.5 cm).${t.d>0?` A: Fenster ${cm1(t.d)} cm tiefer, Licht ${V.length>1?'z. B. ':''}${C.fm(q.h-G.lap)} statt ${C.fm(x.h-G.lap)} m hoch, Rahmen bis zur Decke.`:''}${f>.001?` B: Aussendämmung mind. ${dn} cm, Fassade ${cm1(f)} cm weiter aussen (Grenzabstand prüfen).`:''}`};
H.checks.push(()=>{const o=[];for(const x of amFenster()){if(x.ab)continue;const G=geo(x);if(!G)continue;const A=ART[x.sk],b=G.v1-G.v0,h=G.zf-G.zb;
  if(A.wm&&(b>A.wm+1e-6||h>A.hm+1e-6||b*h>A.am+1e-6))o.push(['w',`${C.on(x)}: ${C.fm(b)} × ${C.fm(h)} m ist zu gross für einen Storen (${A.n} üblich bis ${C.fm(A.wm)} m breit, ${C.fm(A.hm)} m hoch, ${A.am} m²). Teilen oder beim Hersteller abklären.`,x.id,'Herstellerangaben Schenker, Griesser']);
  if(x.sk==='schieb'&&!schieb(G).passt)o.push(['w',`${C.on(x)}: Der Schiebeladen hat offen neben dem Fenster keinen Platz.`,x.id])}
 for(const e of frei()){const [w,d]=C.SYMB.symSize(e);if(/^lamellendach/.test(e.s)&&(w>5+1e-6||d>7.05+1e-6||w*d>35+1e-6))o.push(['w',`Lamellendach ${C.fm(w)} × ${C.fm(d)} m: üblich bis 5.00 × 7.05 m und 35 m² je Feld, teilen.`,e.id,'Herstellerangabe storen.ch LD 6']);if(e.s==='markise'&&(w>6+1e-6||d>4+1e-6))o.push(['w',`Markise ${C.fm(w)} × ${C.fm(d)} m: üblich bis 6.00 m breit und 4.00 m Ausfall.`,e.id,'Herstellerangabe storen.ch KGM 6'])}
 for(const V of kaelte())o.push(['w',kaelteText(V),V[0].x.id,'Bürodetails 597, 617']);
 return o});
C.sonne={segelP,segelKante,eck,huelle,ART,ausf,beton,schienen,hat,kastenArt,hoehe,kasten,nische,geo,koerper,stellung,setzen,spiel,geben,haus,neu3,ui};
if(C.hgFix)C.hgFix.push([/Hinter dem Storenkasten .* A: Fenster/,'A: Fenster tiefer setzen',c=>{const V=kaelte().find(V=>V[0].x.id===c[2]);if(!V)return null;let n=0,d=0;for(const {x} of V){const t=tiefer(x);if(t.d>0){x.tpl='frei';n++;d=t.d}}return n?`${n>1?n+' Fenster: ':''}Sturz ${cm1(d)} cm tiefer, der Rahmen reicht hinter dem Kasten bis zur Decke.`:null}]);
