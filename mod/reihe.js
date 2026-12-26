// mod:reihe – Reihenmöbel (Küche, Einbauschrank) an den Enden ziehen, Schränke unter der Treppe (Christian 22.12.2026: «in der Küche an der
// einen Seite ziehen und dann die bis zur Wand verlängern», «Schränke aufziehen, nicht nur reduzieren, sondern auch ergänzen», «die Schränke
// sollten unter der Treppe kommen … entlang vom Treppenlauf oder der Treppenhöhe»).
// 1. Griff an jedem Ende: das andere Ende bleibt stehen, es kommen ganze Elemente à 60 dazu oder weg (Anzeige Anzahl und Länge). An der Wand
//    rastet das Ende ein, der Rest wird Passstück/Abschluss. Kochfeld, Spüle und Hochschränke behalten Platz und Grösse. Alt = Küche frei lang.
//    Länge eintippen (blaues Mass): das freie Ende wandert.
// 2. Schräge Wand: Schränke bleiben rechtwinklig, die Arbeitsplatte läuft bis zur Wand (e.xa/e.xb = Überstand hinten/vorne), davor eine Blende.
// 3. Eingerastete Enden stehen in der Wandbindung (s.wb.e, mod/schieben6.js) und gehen mit, wenn sich die Wand verschiebt.
// 4. Ziehen am Körper verschiebt die ganze Reihe. Umsortieren: Element zuerst anklicken (blau), dann ziehen.
// 5. Unter der Treppe (e.ut = {t: Treppe, k: Teilstück, sd: Frontseite, s: tiefes Ende, ob}): Richtung und Tiefe = Lauf, Front an der freien
//    Laufkante, Höhe je Element aus der Untersicht. Schränke gehen bis an die Treppe
//    (Christian 23.12.2026): schräg direkt, abgestuft mit Blende darüber. Am hohen Ende lässt sich die Reihe über den Lauf hinaus ziehen, dort
//    geht sie bis unter die Decke. Unter 1.00 m Auszug, unter 35 cm hört die Reihe auf. Gerade Läufe
//    (auch bei Podest- und gewendelten Treppen); unter Podest und Wendelung nicht.
// 6. Schnitt: Küche und Einbauschränke mit ihrer Höhe (geschnitten und dahinter), gleiche Körper wie im 3D.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,MB=C.moebel;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>mul(a,1/(len(a)||1));
const EW=.6,DEG=Math.PI/180,BLAU='#0a84ff',r9=v=>Math.round(v*1e9)/1e9,r6=v=>Math.round(v*1e6)/1e6,fm=v=>(Math.round(v*1000)/1000).toFixed(3).replace(/0$/,'');
const ZMIN=.35,ZAUSZ=1,HMAX=2.3,BLD=.02;// HMAX nur frei stehende Einbauschränke; BLD = Stärke der Blende
// UK Rohdecke über OK Boden (wie die Kote «UK Decke» im Schnitt)
const ukDecke=lv=>lv.h-C.FA-(+lv.db||.28);
const ist=e=>!!(e&&(MB.isK(e)||e.s==='schrank_e')),isK=MB.isK,nK=e=>MB.isI(e)?'Insel':isK(e)?'Küche':'Einbauschrank',alle=()=>(C.M.symb||[]).filter(e=>ist(e)&&e.p&&e.lv!=null);
const lokal=MB.lokal,W=e=>Z.symSize(e)[0],D=e=>Z.symSize(e)[1];
H.vorCommit=H.vorCommit||[];H.ctx=H.ctx||[];H.symPlaceNach=H.symPlaceNach||[];
const same=(a,b)=>a&&b&&Math.abs(a[0]-b[0])<1e-6&&Math.abs(a[1]-b[1])<1e-6;

/* ================= Wand am Ende ================= */
// Wandfläche, auf die das Ende stösst: lokales x an der Rückseite (b, y=0) und an der Front (f, y=60 cm). nur = nur diese Wand/Seite
function wandEnde(e,end,nur){const X=Z.symXf(e),w=W(e),sg=end==='a'?-1:1,o=X([0,0]),ux=sub(X([1,0]),o),uy=sub(X([0,1]),o),d=mul(ux,sg),T=D(e);let best=null;
 for(const wa of C.M.walls){if(wa.lv!==e.lv||wa.arc||(nur&&wa.id!==nur.w))continue;const I=C.infC.get(wa.id)||C.info(wa);if(!I||!I.d)continue;
  for(const s of [1,-1]){if(nur&&nur.s!==s)continue;const n=mul(I.n,s),dn=dot(d,n);if(dn>-.35)continue;// Fläche muss dem Ende zugewandt sein, höchstens rund 70° schräg
   const P=add(I.a,mul(I.n,s>0?Math.max(...I.d):Math.min(...I.d)));
   const xb=y=>{const q=X([w/2,y]);return{t:dot(sub(P,q),n)/dn,q}},ok=y=>{const h=xb(y),p=add(h.q,mul(d,h.t)),t=dot(sub(p,I.a),I.u);return h.t>.02&&t>-.02&&t<I.L+.02};
   if(!nur&&!ok(.03)&&!ok(T-.03))continue;const b=w/2+sg*xb(0).t,f=w/2+sg*xb(.6).t,fd=w/2+sg*xb(T).t,x=sg>0?Math.min(b,fd):Math.max(b,fd);
   if(!nur&&sg*(x-w/2)<=0)continue;if(!best||sg*(x-best.x)<0)best={w:wa.id,s,b,f,x,nr:wa.nr||wa.id}}}
 return best}
// Überstand Platte/Blende an einem Ende, das die Wand berührt
function ueber(e){const w=W(e);for(const [end,k] of [['a','xa'],['b','xb']]){const L=wandEnde(e,end),x=end==='a'?0:w,sg=end==='a'?-1:1;
  if(L&&Math.abs(L.x-x)<(e.ut?.03:.004)/* unter der Treppe hält der Lauf 1 cm Abstand zur Wand */){const b=Math.max(0,sg*(L.b-x)),f=Math.max(0,sg*(L.f-x));if(b>.002||f>.002){const v={b:r6(b),f:r6(f)};if(JSON.stringify(e[k])!==JSON.stringify(v))e[k]=v;continue}}
  if(e[k])delete e[k]}}

/* ================= Länge ändern ================= */
// fest: das andere Ende bleibt an seinem Ort
function neuW(e,w,end){const q=end==='a'?[W(e),0]:[0,0],P=Z.symXf(e)(q);e.w=r9(w);const P2=Z.symXf(e)(end==='a'?[e.w,0]:[0,0]);e.p=add(e.p,sub(P,P2)).map(r9)}
// Reihe am Ende end auf die Länge L bringen. zu = bis an die Wand (Rest als Passstück/Abschluss), frei = genau diese Länge. {n, rest, halt}
function laenge(e,end,L,zu,frei){const w0=W(e);
 if(isK(e)){const ms=MB.modsOf(e,w0).slice(),pl=e.pl>0?e.pl:0,re=Math.max(0,w0-pl-ms.length*EW),fix=end==='b'?pl:re>.005?re:0,fx=ms.map((m,i)=>m!=='u'?i:-1).filter(i=>i>=0);
  const nm=Math.max(1,fx.length?(end==='b'?fx[fx.length-1]+1:ms.length-fx[0]):1);let n=zu||frei?Math.floor((L-fix)/EW+1e-6):Math.round((L-fix)/EW),halt=false;
  if(n<nm){if(zu)return{err:1,n:nm};n=nm;halt=true}
  const rest=(zu||frei)&&!halt?Math.max(0,L-fix-n*EW):0;
  while(ms.length<n)end==='b'?ms.push('u'):ms.unshift('u');while(ms.length>n)end==='b'?ms.pop():ms.shift();
  neuW(e,fix+n*EW+rest,end);if(end==='a'){if(rest>.005)e.pl=r9(rest);else delete e.pl}e.mods=ms;e.kl=e.w;return{n,rest,halt}}
 let n=Math.max(1,zu?Math.floor(L/EW+1e-6):Math.round(L/EW));const rest=zu?Math.max(0,L-n*EW):0;if(zu&&L<EW)return{err:1,n:1};
 const S=Array(n).fill('s');if(rest>.005)end==='b'?S.push('r'):S.unshift('r');
 neuW(e,n*EW+rest,end);e.seq=S;e.es=1;if(rest>.005)e.ww=1;else delete e.ww;return{n,rest,halt:false}}
const text=(e,r)=>`${r.n} ${isK(e)?(r.n===1?'Modul':'Module'):(r.n===1?'Schrank':'Schränke')} à 60${r.rest>.005?' + '+(isK(e)?'Passstück':'Abschluss')+' '+(Math.round(r.rest*1000)/10).toString().replace('.',',')+' cm':''} · ${fm(W(e))} m`;
// Grenze am Ende: Wand oder (unter der Treppe) Ende des Laufs
function grenze(e,end){const g=wandEnde(e,end);if(!e.ut)return g;const u=utLage(e);if(!u)return g;const hoch=(u.dir>0)===(end==='b'),x=hoch?u.xh:end==='a'?u.xa:u.xb,sg=end==='a'?-1:1;// hohes Ende: am Laufende rasten (xl), weiter bis zur Wand
 if(g&&sg*(g.x-x)<.03)return{...g,x:sg*(g.x-x)<0?g.x:x,xl:hoch?u.s2x(u.B[1]):null,treppe:hoch&&u.B[2]-u.B[1]<.005?1:0,ut:1};return{x,treppe:1,xl:hoch?u.s2x(u.B[1]):null}}
// eingetippt: das freie Ende wandert
function tippen(e,L){if(!(L>=.3&&L<=12))return{err:1,t:'Länge zwischen 30 und 1200 cm.'};const E=e.wb&&e.wb.e,platz=k=>{const g=grenze(e,k);return g?(k==='b'?g.x:W(e)-g.x):1e9};let end=e.ut?(utLage(e).dir>0?'a':'b'):E&&E.b&&!E.a?'a':'b';
 if(!e.ut&&!(E&&(E.a||E.b))&&L>platz(end)+.005&&platz('a')>platz('b'))end='a';// steht rechts schon an der Wand: links wachsen
 const G=grenze(e,end),mx=platz(end);
 if(L>mx+.005)return{err:1,t:`Kein Platz für ${Math.round(L*1000)/10} cm: bis zur ${G.treppe?'Grenze unter der Treppe':'Wand '+G.nr} sind es ${(Math.floor(mx*1000+1e-6)/10).toString().replace('.',',')} cm.`};
 const zu=mx-L<.005&&!(G&&G.treppe&&!(L%EW>.005)),v=JSON.parse(JSON.stringify(e));let r;
 if(!isK(e)&&!zu){const n=Math.max(1,Math.floor(L/EW+1e-6));r=laenge(e,end,n*EW)}else r=laenge(e,end,zu?mx:L,zu,true);
 if(r.err||r.halt){// kürzer als bis zum letzten Apparat: Module wie bisher zusammenrücken
  Object.assign(e,v);neuW(e,L,end);delete e.pl;e.mods=MB.fitMods(e.mods,L);e.kl=e.w;r={n:e.mods.length,rest:L-e.mods.length*EW}}
 bind(e,end,zu&&!G.treppe&&!G.ut?G:null);C.commit();return{t:nK(e)+': '+text(e,r)+'.'}}

// Gewähltes Element geht vor: läuft eine Schnittlinie darüber, zieht man das Element und nicht die Linie
{const st=document.createElement('style');st.textContent='#svg.symbVor [data-sec]{pointer-events:none}';document.head.appendChild(st);
 C.svg.addEventListener('pointermove',e=>{if(e.buttons)return;const s=C.tool==='sel'&&C.viewMode==='plan'&&C.sel&&(C.M.symb||[]).find(x=>x.id===C.sel);let in_=false;
  if(s&&C.SYMB.SYM[s.s]){const p=C.evW(e),b=C.SYMB.geoS(s).box;let v=0;in_=b.every((a,i)=>{const c=b[(i+1)%b.length],k=(c[0]-a[0])*(p[1]-a[1])-(c[1]-a[1])*(p[0]-a[0]);if(Math.abs(k)<1e-9)return true;if(!v)v=Math.sign(k);return Math.sign(k)===v})}
  C.svg.classList.toggle('symbVor',!!in_)},true)}

/* ================= Bindung der Enden (s.wb.e) ================= */
function bind(e,end,G){const wb=e.wb=e.wb||{},E=wb.e=wb.e||{};if(G)E[end]={w:G.w,s:G.s};else delete E[end];if(!E.a&&!E.b)delete wb.e;else merk(e);if(!Object.keys(wb).length)delete e.wb}
function merk(e){const E=e.wb&&e.wb.e;if(E){E.p=e.p.slice();E.r=e.rot||0;E.l=W(e)}}
function enden(e){const E=e.wb&&e.wb.e;if(!E)return;
 if(!same(E.p,e.p)||E.r!==(e.rot||0)||Math.abs(E.l-W(e))>1e-6){// von Hand verschoben oder gedreht: nur behalten, was noch anliegt
  for(const k of ['a','b'])if(E[k]){const L=wandEnde(e,k,E[k]);if(!L||Math.abs(L.x-(k==='a'?0:W(e)))>.004)delete E[k]}
  if(!E.a&&!E.b)delete e.wb.e;else merk(e);return}
 for(const k of ['a','b'])if(E[k]){const w=C.M.walls.find(x=>x.id===E[k].w),L=w&&w.lv===e.lv&&wandEnde(e,k,E[k]);if(!L){delete E[k];continue}
  const x=k==='a'?0:W(e);if(Math.abs(L.x-x)<1e-6)continue;const ziel=k==='a'?W(e)-L.x:L.x,r=laenge(e,k,ziel,true);
  if(r.err){const o=k==='a'?'b':'a';if(!E[o]){const X=Z.symXf(e);e.p=add(e.p,sub(X([L.x,0]),X([x,0]))).map(r9)}// Kochfeld/Spüle/Hochschrank stehen am Ende: ganze Küche rückt mit
   else{delete E[k];setTimeout(()=>C.say(`${isK(e)?'Küche':'Einbauschrank'}: zwischen den Wänden ist kein Platz mehr. Bitte ein Modul weglassen.`),0)}}}
 if(!E.a&&!E.b)delete e.wb.e;else merk(e)}

/* ================= Schränke unter der Treppe ================= */
// Untersicht: Höhe über OK Boden bei Laufposition s, je Teilstück eine Gerade (wie Schnitt und 3D, tiefere der beiden)
function uk(st,G,k){const lv=C.lvOf(st.lv),off=G.P.slice(0,k).reduce((a,p)=>a+p.len,0),end=off+G.P[k].len;
 if(G.f==='gerade'){if(C.STX.ukS)return C.STX.ukS(st);/* mod:treppebau */const c=C.stairCalc(st);return s=>C.stairUK(c,s)}
 const T=G.treads.filter(t=>t.s1<=end+.02&&!t.podest).pop();if(!T)return()=>0;const g=T.s1-T.s0,top=T.i===G.treads.length-1;
 const z1=Math.min(T.z-G.r-.17,top?G.n*G.r-Math.max(C.FA+(+lv.db||.28),.2):1e9);return s=>z1-(T.s1-s)*G.r/g}
// nutzbarer Bereich eines geraden Teilstücks: [s tief, s hoch]
function bereich(st,G,k){const off=G.P.slice(0,k).reduce((a,p)=>a+p.len,0),end=off+G.P[k].len,f=uk(st,G,k),m=f(1)-f(0);if(!(m>0))return null;const s0=Math.max(off,(ZMIN-f(0))/m);return end-s0>=EW-1e-6?[s0,end,k===G.P.length-1?end+frei(st.lv,G,end):end]:null}
// freie Länge hinter dem oberen Ende des Laufs bis zur nächsten Wand (höchstens 6 m)
function frei(lv,G,end){const A=G.at(end-1e-6),d=A.d,n=[-d[1],d[0]];let m=6;for(const w of C.M.walls){if(w.lv!==lv||w.arc)continue;const I=C.infC.get(w.id)||C.info(w);if(!I||!I.d)continue;const c=dot(d,I.n);if(Math.abs(c)<.05)continue;
  for(const h of [-1,-.5,0,.5,1]){const p=add(A.c,mul(n,h*(G.h-.01))),t0=dot(sub(p,I.a),I.n),t=Math.min(...[Math.min(...I.d),Math.max(...I.d)].map(q=>(q-t0)/c)),q=dot(sub(add(p,mul(d,t)),I.a),I.u);
   if(t>-.3&&q>-.02&&q<I.L+.02)m=Math.min(m,Math.max(0,t))}}
 return Math.floor(m*1e4)/1e4}
const treppen=lv=>(C.M.stairs||[]).filter(s=>s.lv===lv&&!s.ab);
// Lauf über dem Punkt p
function utFind(lv,p){for(const st of treppen(lv)){const G=C.STX.shape(st);let off=0;for(let k=0;k<G.P.length;k++){const L=G.P[k].len;if(G.P[k].k==='s'&&L>=EW){const A=G.at(off+1e-6),s=off+dot(sub(p,A.c),A.d),h=Math.abs(cr(A.d,sub(p,A.c)));
    if(h<=G.h+.001&&s>=off-.001&&s<=off+L+.001){const B=bereich(st,G,k);if(B)return{st,G,k,s,B,A,off}}}off+=L}}return null}
// Frontseite: die Laufkante, vor der keine Wand steht; sonst die zum Zeiger
function seite(u,p,lv){const nah=sd=>{const E=sd>0?u.A.l:u.A.r,n=nrm(sub(E,u.A.c));let m=0;const mid=(u.B[0]+u.B[1])/2-u.off;for(const t of [.05,.2,.4]){const q=add(add(E,mul(u.A.d,mid)),mul(n,t));
   if(C.M.walls.some(w=>{if(w.lv!==lv)return false;const I=C.infC.get(w.id)||C.info(w),r=sub(q,I.a),a=dot(r,I.u),h=dot(r,I.n);return a>-.02&&a<I.L+.02&&h>Math.min(...I.d)-.001&&h<Math.max(...I.d)+.001}))m=1}return m};
 const l=nah(1),r=nah(-1);if(l!==r)return l?-1:1;return p&&cr(u.A.d,sub(p,u.A.c))<0?-1:1}
// Lage aus der Bindung: Richtung, Bereich als lokale x-Grenzen
function utLage(e){const q=e.ut,st=q&&(C.M.stairs||[]).find(s=>s.id===q.t);if(!st||st.lv!==e.lv||st.ab)return null;const G=C.STX.shape(st),P=G.P[q.k];if(!P||P.k!=='s')return null;const B=bereich(st,G,q.k);if(!B)return null;
 const off=G.P.slice(0,q.k).reduce((a,p)=>a+p.len,0),A=G.at(off+1e-6),E=q.sd>0?A.l:A.r,n=nrm(sub(E,A.c)),ux=[-n[1],n[0]],dir=dot(ux,A.d)>0?1:-1,w=e.w||1.2;
 const s2x=s=>dir>0?s-q.s:w-(s-q.s),x2s=x=>dir>0?q.s+x:q.s+w-x,x0=s2x(B[0]),x1=s2x(B[1]);
 return{st,G,B,off,A,E,n,dir,s2x,x2s,xa:Math.min(x0,x1),xb:Math.max(x0,x1),xh:s2x(B[2]),uk:(f=>s=>s>B[1]+1e-6?ukDecke(C.lvOf(st.lv)):f(s))(uk(st,G,q.k)),rot:Math.round((Math.atan2(n[0],-n[1])/DEG+360)%360*1e6)/1e6}}
function utSetz(e){const u=utLage(e);if(!u)return false;const w=e.w,d=D(e);e.rot=u.rot;e.mir=false;const F=add(u.E,mul(u.A.d,e.ut.s+w/2-u.off));e.p=sub(F,mul(u.n,d/2)).map(r9);return true}
function utMerk(e){e.ut.P=e.p.slice();e.ut.R=e.rot;e.ut.W=e.w}
function utLoesen(e){const d=D(e),X=Z.symXf(e),R=X([e.w/2,0]),n=nrm(sub(X([e.w/2,d]),R));delete e.ut;delete e.d;if(!e.ww)e.es=1;e.p=add(R,mul(n,D(e)/2)).map(r9)}
// n Elemente im Bereich; tiefes Ende s
function utEin(e,u,p){const q0=e.ut,uber=q0&&q0.t===u.st.id&&q0.k===u.k&&q0.s+(q0.W||0)>u.B[1]+1e-6,E1=uber?u.B[2]:u.B[1],sd=seite(u,p,e.lv),L=E1-u.B[0];if(!(W(e)<=L+1e-6)){const n=Math.floor(L/EW+1e-6);e.w=n*EW;delete e.ww;delete e.seq}
 const w=W(e);e.w=w;e.d=r6(2*u.G.h);e.ut={t:u.st.id,k:u.k,sd,s:r9(Math.max(u.B[0],Math.min(E1-w,u.s-w/2))),tw:e.d,ob:(e.ut&&e.ut.ob)||'schraeg'};utSetz(e);utMerk(e)}
function utPflege(e){if(e.s!=='schrank_e')return;
 if(!e.ut){const u=utFind(e.lv,e.p);if(u){const a=((e.rot||0)*DEG),d=[Math.cos(a),Math.sin(a)];if(Math.abs(cr(d,u.A.d))<.02)utEin(e,u,add(e.p,mul([Math.sin(a),-Math.cos(a)],.01)))}return}
 const q=e.ut,hand=!same(q.P,e.p)||Math.abs((q.R||0)-(e.rot||0))>1e-4;
 if(hand&&Math.abs(q.W-e.w)<1e-6){const u=utFind(e.lv,e.p);if(!u){utLoesen(e);return}const d=e.d;utEin(e,u,e.p);if(u.st.id===q.t&&d!==q.tw)e.d=d;}
 const st=(C.M.stairs||[]).find(s=>s.id===q.t);if(!st||!utLage(e)){utLoesen(e);return}
 if(e.ut.tw!==st.w){if(e.d===e.ut.tw)e.d=st.w;e.ut.tw=st.w}if(e.d>st.w)e.d=st.w;
 const u=utLage(e),L=u.B[2]-u.B[0];if(e.w>L+1e-6){const n=Math.max(1,Math.floor(L/EW+1e-6));e.w=n*EW;delete e.ww;delete e.seq}
 e.ut.s=r9(Math.max(u.B[0],Math.min(u.B[2]-e.w,e.ut.s)));utSetz(e);utMerk(e)}
// Aufziehen unter dem Lauf (mod/gefaelle6.js esRun)
function utRun(p0,p){const lv=C.M.cur,u=utFind(lv,p0)||utFind(lv,p);if(!u)return null;const sv=q=>u.off+dot(sub(q,u.A.c),u.A.d),B1=Math.max(sv(p0),sv(p))>u.B[1]+.3?u.B[2]:u.B[1],cl=s=>Math.max(u.B[0],Math.min(B1,s)),a=cl(Math.min(sv(p0),sv(p))),b=cl(Math.max(sv(p0),sv(p)));
 const tief=a-u.B[0]<.15,hoch=B1-b<.15,L=B1-u.B[0];let w,s,ww=0,seq;const sd=seite(u,p,lv);
 if(tief&&hoch){w=L;s=u.B[0];const n=Math.floor(L/EW+1e-6);if(L-n*EW>.005){ww=1}}else{const n=Math.max(1,Math.min(Math.floor(L/EW+1e-6),Math.round((b-a)/EW)));w=n*EW;s=hoch?B1-w:Math.min(a,B1-w)}
 const e={s:'schrank_e',lv,p:p0,w:r9(w),d:r6(2*u.G.h),ut:{t:u.st.id,k:u.k,sd,s:r9(s),tw:r6(2*u.G.h),ob:'schraeg'}};utSetz(e);utMerk(e);const U=utLage(e);
 if(ww){seq=Array(Math.floor(L/EW+1e-6)).fill('s');U.dir>0?seq.unshift('r'):seq.push('r')}// Rest am tiefen Ende
 return{p:e.p,rot:e.rot,w:e.w,d:e.d,ww:!!ww,ut:e.ut,seq}}
// Elemente mit Oberkante: top = [[x,z] …] (OK Boden = 0), zm = kleinste Höhe, art; uk = Untersicht darüber (Treppe, dahinter Decke),
// bl = über dem abgestuften Schrank bleibt Luft, die eine Blende schliesst
function hoehen(e,w){const S=C.einbau6.seg(e,w),u=e&&e.ut?utLage({...e,w:w||W(e)}):null;if(!u)return S;const L=C.lvOf(e.lv),mx=ukDecke(L),xE=u.s2x(u.B[1]),z=x=>Math.max(.05,Math.min(mx,u.uk(u.x2s(x)))),eps=1e-5;
 return S.map(s=>{const P=[[s.x0,z(s.x0+eps)],[s.x1,z(s.x1-eps)]];if(xE>s.x0+1e-4&&xE<s.x1-1e-4)P.splice(1,0,[xE,z(xE-eps*2)],[xE,z(xE+eps*2)]);
  const zm=Math.min(...P.map(q=>q[1])),st=Math.floor(zm*100+1e-3)/100,art=zm<ZAUSZ?'auszug':'schrank';if(e.ut.ob!=='absatz')/* Christian 25.12.2026: Schränke bis an die Unterkante der Treppe; abgestuft nur auf Wunsch */return{...s,zm,art,top:P,uk:P,bl:false};
  return{...s,zm:st,art,top:[[s.x0,st],[s.x1,st]],uk:P,bl:Math.max(...P.map(q=>q[1]))-st>.012}})}
// Schnittlinie der Treppe im Grundriss: links davon (Seite 1) liegen die Schränke unter ausgezogenen Stufen
function sichtX(e){const u=utLage({...e,w:W(e)});return u?[u.s2x(u.G.sCut),u.dir]:null}

/* ================= Setzen und Verschieben ================= */
// Steht eine Wand quer in der Reihe: Weg bis davor (Seite, auf der die Mitte der Reihe liegt)
function quer(e){const X=Z.symXf(e),w=W(e),D2=D(e)/2,a=X([0,D2]),b=X([w,D2]),u=mul(sub(b,a),1/w);
 for(const wa of C.M.walls){if(wa.lv!==e.lv||wa.arc)continue;const I=C.infC.get(wa.id)||C.info(wa);if(!I||!I.d)continue;const c=dot(u,I.n);if(Math.abs(c)<.35)continue;
  const t=[Math.min(...I.d),Math.max(...I.d)].map(h=>(h-dot(sub(a,I.a),I.n))/c).sort((x,y)=>x-y),m=(t[0]+t[1])/2,q=dot(sub(add(a,mul(u,m)),I.a),I.u);
  if(q<-.02||q>I.L+.02||t[1]<.01||t[0]>w-.01)continue;return mul(u,m>w/2?t[0]-w+.02:t[1]-.02)}// 2 cm in der Wand: das Anlegen rückt danach genau an die Fläche
 return null}
H.symPlaceNach.push((p,o,res)=>{if(o.free||!ist(o))return;const lv=C.M.cur;
 if(o.s==='schrank_e'){const u=utFind(lv,p);if(u){const e={s:o.s,lv,w:o.w||1.2,d:o.d,p,ut:o.ign&&o.ign.ut};if(!o.ign||!o.ign.ut)e.d=undefined;utEin(e,u,p);const F=add(e.p,mul(utLage(e).n,D(e)/2)),d=o.d||.6;res.p=sub(F,mul(utLage(e).n,d/2)).map(r9);res.rot=e.rot;res.lab='unter der Treppe';return}}
 if(!o._quer){const v=quer({s:o.s,lv,p:res.p,rot:res.rot,mir:!!o.mir,w:o.w,d:o.d,mods:o.ign&&o.ign.mods});if(v){Object.assign(res,Z.symPlace(add(res.p,v),{...o,_quer:1}));return}}
 if(!res.wall)return;const e={s:o.s,lv,p:res.p,rot:res.rot,mir:!!o.mir,w:o.w,d:o.d,mods:o.ign&&o.ign.mods},w=W(e);// Enden: nie in die Wand, nahe an der Wand genau anlegen
 const A=wandEnde(e,'a'),B=wandEnde(e,'b'),a=A?A.x:-1e9,b=B?B.x-w:1e9,tol=Math.max(.08,10/C.pv.s);let v=null;
 if(b-a<-.004)return;/* kein Platz zwischen den Wänden */if(a>-tol&&Math.abs(a)<=Math.abs(b))v=a;else if(b<tol)v=b;if(v==null||Math.abs(v)<1e-9)return;const X=Z.symXf(e);res.p=add(res.p,sub(X([v,0]),X([0,0]))).map(r9);res.lab='an Wand · Ende'});

/* ================= vor dem Speichern ================= */
H.vorCommit.push(()=>{try{const L=alle();if(!L.length)return;C.joints();for(const e of L){utPflege(e);if(e.ut){if(e.wb)delete e.wb}else{if(e.ww&&!(e.wb&&e.wb.e)&&!e.wbx){e.wbx=1;for(const k of ['a','b']){const G=wandEnde(e,k);if(G&&Math.abs(G.x-(k==='a'?0:W(e)))<.004)bind(e,k,G)}}enden(e)}ueber(e)}}catch(x){console.warn('reihe',x)}});

/* ================= Griffe ================= */
let DR=null,PK=null,MS=null;
const modul=id=>MS&&MS.id===id&&C.sel===id?MS.i:-1;
const gewaehlt=()=>{const e=C.viewMode==='plan'&&C.sel&&C.findAny(C.sel);return ist(e)&&e.p?e:null};
function ziehen(p,alt){const o=DR.o,e=DR.e,end=DR.end,x=lokal(o,p)[0],w0=W(o),G=DR.G,mx=G?(end==='b'?G.x:w0-G.x):1e9,L=end==='b'?x:w0-x,tol=Math.max(.12,12/C.pv.s);
 for(const k of Object.keys(e))if(!(k in o))delete e[k];Object.assign(e,JSON.parse(JSON.stringify(o)));DR.zu=false;DR.lauf=false;let r=null;
 const l0=G&&G.xl!=null?(end==='b'?G.xl:w0-G.xl):null;
 if(l0!=null&&l0<mx-.01&&Math.abs(L-l0)<tol){r=laenge(e,end,l0,true);if(r.err)r=null;else DR.zu=DR.lauf=true}
 if(!r&&L>=mx-tol){r=laenge(e,end,mx,true);if(r.err)r=null;else DR.zu=true}
 if(!r)r=laenge(e,end,Math.min(L,mx),false,alt&&isK(e));
 if(W(e)>mx+1e-6)r=laenge(e,end,r.n*EW-EW,false);
 if(e.ut){const v=W(e)-w0,hoch=(utLage(o).dir>0)===(end==='b');e.ut.s=r9(hoch?o.ut.s:o.ut.s-v);utSetz(e);utMerk(e)}
 ueber(e);DR.r=r;DR.t=text(e,r)+(DR.zu?(DR.lauf||G.treppe?' · Ende des Laufs':' · bis Wand '+G.nr):r.halt?' · '+MB.MODS[(end==='b'?e.mods[e.mods.length-1]:e.mods[0])].n+' steht am Ende':'')}
H.down.unshift((ev,p)=>{PK=null;if(ev.button!==0)return false;const e=gewaehlt();if(!e)return false;const g=ev.target.closest&&ev.target.closest('[data-rh]');
 if(g){DR={e,end:g.dataset.rh,o:JSON.parse(JSON.stringify(e)),G:grenze(e,g.dataset.rh),x0:ev.clientX,y0:ev.clientY,moved:false,t:''};try{C.svg.setPointerCapture(ev.pointerId)}catch(_){}return true}
 if(C.tool==='sel'&&!ev.shiftKey&&!(ev.target.closest&&ev.target.closest('[data-zg],[data-tx],.grip'))){const q=lokal(e,p),[w,d]=Z.symSize(e);if(q[0]>=0&&q[0]<=w&&q[1]>=0&&q[1]<=d){const i=isK(e)?MB.modAt(e,p):(C.einbau6.seg(e).find(s=>q[0]<=s.x1+1e-6)||{i:-1}).i;PK={id:e.id,i,x:ev.clientX,y:ev.clientY}}}
 return false});
H.move.unshift((ev,p)=>{if(!DR||DR.blatt)return false;if(!DR.moved&&Math.hypot(ev.clientX-DR.x0,ev.clientY-DR.y0)<4)return true;DR.moved=true;ziehen(p,ev.altKey);C.say(DR.t);C.renderPlan();return true});
const fertig=d=>{bind(d.e,d.end,d.zu&&!d.G.treppe&&!d.G.ut?d.G:null);if(!d.zu&&d.e.ww===undefined)delete d.e.ww;MS=null;C.commit();C.say(d.t+'.')};
// Griff an einem Ende, auf dem Detailplan 1:20 gezogen (mod/detailplan.js); p in Weltkoordinaten
const griff={an(e,end){DR={e,end,o:JSON.parse(JSON.stringify(e)),G:grenze(e,end),moved:true,blatt:1,t:''}},zieh(p,alt){ziehen(p,alt);return DR.t},ab(){const d=DR;DR=null;if(d&&d.t)fertig(d)}};
H.up.unshift((ev,p)=>{if(DR&&!DR.blatt){const d=DR;DR=null;if(!d.moved){C.say('Griff ziehen: weitere Elemente dazu oder weg, an der Wand rastet das Ende ein.');C.renderPlan();return true}fertig(d);return true}
 if(PK){const k=PK;PK=null;if(Math.hypot(ev.clientX-k.x,ev.clientY-k.y)<4&&k.i>=0){if(modul(k.id)!==k.i&&C.durchklicken)C.durchklicken.halt();/* neu gewähltes Modul: nicht zum Raum dahinter weiterschalten, erst der nächste Klick */MS={id:k.id,i:k.i};const e=C.findAny(k.id);setTimeout(()=>{C.renderPlan();C.say((isK(e)?'Modul '+(k.i+1)+': '+MB.MODS[MB.modsOf(e)[k.i]].n:'Element '+(k.i+1))+' gewählt. Ziehen versetzt es in der Reihe'+(isK(e)?', Rechtsklick tauscht es':'')+'.')},0)}else MS=null}
 return false});
H.refresh.push(()=>{if(MS&&C.sel!==MS.id)MS=null});
document.addEventListener('keydown',ev=>{if(ev.key!=='Escape'||!DR)return;const {e,o}=DR;for(const k of Object.keys(e))if(!(k in o))delete e[k];Object.assign(e,o);DR=null;ev.stopImmediatePropagation();ev.preventDefault();C.renderPlan();C.say('Abgebrochen.')},true);
H.planDraw.push(lv=>{const e=gewaehlt();if(!e||e.lv!==lv)return'';const X=Z.symXf(e),[w,d]=Z.symSize(e),S=q=>C.W2S(X(q));let o='';
 const i=modul(e.id);if(i>=0){const s=(isK(e)?MB.kSeg(e,w):C.einbau6.seg(e)).find(s=>s.i===i);if(s)o+=`<polygon class="hint" data-rhmod="${i}" pointer-events="none" points="${[[s.x0,MB.yo(e)],[s.x1,MB.yo(e)],[s.x1,d],[s.x0,d]].map(q=>S(q).map(v=>v.toFixed(2)).join(',')).join(' ')}" fill="${BLAU}" fill-opacity=".16" stroke="${BLAU}" stroke-width="2"/>`}
 const a0=S([0,0]),a1=S([1,0]),dg=Math.atan2(a1[1]-a0[1],a1[0]-a0[0])/DEG;
 for(const [k,x] of [['a',0],['b',w]]){const c=S([x,d/2]);o+=`<g class="grip" data-rh="${k}" transform="translate(${c[0].toFixed(2)} ${c[1].toFixed(2)}) rotate(${dg.toFixed(3)})" style="cursor:ew-resize"><title>Ziehen: weitere Elemente dazu oder weg, rastet an der Wand ein</title><rect x="-8" y="-14" width="16" height="28" fill="transparent"/><rect x="-5" y="-12" width="10" height="24" rx="5" fill="#fff" stroke="${BLAU}" stroke-width="2"/><path d="M-1.5 -4v8M1.5 -4v8" stroke="${BLAU}" stroke-width="1.2" fill="none"/></g>`}
 if(DR&&DR.moved&&DR.e===e){const c=S([DR.end==='a'?0:w,0]),t=DR.t,b=t.length*6.6+16;o+=`<g class="hint" data-rhtext="1" pointer-events="none"><rect x="${c[0]-b/2}" y="${c[1]-40}" width="${b}" height="22" rx="6" fill="#1f2a37"/><text x="${c[0]}" y="${c[1]-25}" text-anchor="middle" font-size="12" fill="#fff" font-family="${C.FONT}">${C.esc(t)}</text></g>`}
 return o});
H.ctx.push(el=>{if(!ist(el)||!el.ut)return[];return[{t:el.ut.ob!=='absatz'?'Oberkante: abgestuft':'Oberkante: schräg, der Treppe nach',f:()=>{el.ut.ob=el.ut.ob!=='absatz'?'absatz':'schraeg';C.commit();C.say(el.ut.ob==='schraeg'?'Oberkante schräg, folgt der Untersicht der Treppe.':'Oberkante abgestuft, darüber Blende bis an die Treppe.')}}]});
H.propsAdd.push(el=>{if(!ist(el)||!el.ut)return'';const S=hoehen(el);return`<p class="sub" data-rhut><b>Unter der Treppe</b>, Höhen: ${S.map(s=>(s.art==='auszug'?'Auszug ':'')+Math.round(s.zm*100)).join(' · ')} cm${S.some(s=>s.bl)?', darüber Blende bis an Treppe oder Decke':', bis an Treppe oder Decke'}. Rechtsklick: Oberkante schräg oder abgestuft.</p>`});

/* ================= Körper: 3D unter der Treppe, Schnitt ================= */
// Körper in lokalen Koordinaten: {P: Grundfläche, z0, top:[[x,z]…]} – top gilt entlang x; wb = Blende bis an die Wand
function koerper(e){const w=W(e),d=D(e),R=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
 if(isK(e))return MB.k3(e,w).filter(q=>q[0]!=='e'&&q[9]!=='griff'&&q[6]-q[5]>.015).map(q=>({P:q[0]==='v'?q[1]:R(q[1],q[2],q[3],q[4]),z0:q[5],z1:q[6]})).concat([]);
 // unter der Treppe: Schrank, darüber Blende vorne (und an den offenen Enden) bis an Treppe oder Decke
 const L=C.lvOf(e.lv),h=Math.min(HMAX,L.h-(+L.db||.28)-.05),o=[];for(const s of hoehen(e)){const T=s.top||[[s.x0,h],[s.x1,h]];for(let i=0;i<T.length-1;i++)o.push({P:R(T[i][0],0,T[i+1][0],d),z0:0,z:[T[i][1],T[i+1][1]],x:[T[i][0],T[i+1][0]],el:s.i});
  if(s.bl){const st=s.zm;for(let i=0;i<s.uk.length-1;i++){const [a,b]=[s.uk[i],s.uk[i+1]];if(b[0]-a[0]<1e-4)continue;const zz=[Math.max(st,a[1]),Math.max(st,b[1])],an=x=>zz[0]+(zz[1]-zz[0])*(x-a[0])/(b[0]-a[0]);
    o.push({P:R(a[0],d-BLD,b[0],d),z0:st,z:zz,x:[a[0],b[0]],el:s.i,bl:1});
    for(const [x0,x1] of [[0,BLD],[w-BLD,w]])if(x0>=a[0]-1e-6&&x1<=b[0]+1e-6&&Math.max(an(x0),an(x1))-st>.012)o.push({P:R(x0,0,x1,d-BLD),z0:st,z:[an(x0),an(x1)],x:[x0,x1],el:s.i,bl:1})}}}
 // Rest bis an die schräge Wand (Christian 26.12.2026: «Schrank bis ans Ende schliessen auch wenn Wand schräg ist»): Blende in der Front, so hoch wie der Schrank daneben
 for(const [k,x,sg] of [['xa',0,-1],['xb',w,1]]){const U=y=>MB.ueb(e,k,y);if(U(d)<=.003)continue;const n=o.filter(q=>q.x&&!q.bl&&Math.abs(q.x[sg<0?0:1]-x)<1e-6)[0],zz=Math.max(n?n.z[sg<0?0:1]:0,...o.filter(q=>q.bl&&Math.abs(q.x[sg<0?0:1]-x)<1e-6).map(q=>q.z[sg<0?0:1]));if(!(zz>0))continue;
  const P=[[x,d-BLD],[x+sg*U(d-BLD),d-BLD],[x+sg*U(d),d],[x,d]],xe=x+sg*Math.max(U(d),U(d-BLD)),u=e.ut&&utLage(e),ze=u?u.uk(u.x2s(xe)):zz,zw=ze>.05&&ze<zz?ze:zz;o.push({P,z0:0,z:sg>0?[zz,zw]:[zw,zz],x:sg>0?[x,xe]:[xe,x],el:-1,wb:1})}
 return o}
H.build3.push((model3,{pick,li})=>{const M=C.M,a=[],ids=[];for(const e of alle()){if(!e.ut)continue;const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const z=M.levels[i].z,X=Z.symXf(e);
  for(const k of koerper(e)){let P=k.P.map((q,j)=>[...X([q[0]+(j===0||j===3?1:-1)*Math.min(.002,(k.x[1]-k.x[0])/4),q[1]]),q[0]===k.x[0]?k.z[0]:k.z[1]]);if(C.polyArea(P)>0)P=P.reverse();C.solid3(a,ids,e.id,P.map(q=>[q[0],q[1],z+k.z0+(k.bl?.004:0)]),P.map(q=>[q[0],q[1],z+q[2]]))}}
 if(!a.length)return;const THREE=C.THREE,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();const m=new THREE.MeshStandardMaterial({color:0xf2f0ec,roughness:.75}),o=new THREE.Mesh(g,m);o.userData.std=m;try{o.userData.cap=C.capMat(m,'es6reihe')}catch(_){}
 o.castShadow=true;o.receiveShadow=true;o.userData.ids=ids;o.userData.sym2d=1;o.name='reihe_treppe';model3.add(o);pick.push(o)});
H.elevData.push(({E,items,cuts,U,Dp})=>{if(!E.cut)return;for(const e of alle()){if(e.ab)continue;const lv=C.lvOf(e.lv);if(!lv)continue;const X=Z.symXf(e),z=lv.z;
  for(const k of koerper(e)){const zt=x=>k.x?k.z[0]+(k.z[1]-k.z[0])*(x-k.x[0])/(k.x[1]-k.x[0]):k.z1,Q=k.P.map(q=>{const p=X(q);return{u:U(p),d:Dp(p),t:z+zt(q[0])}}),ds=Q.map(q=>q.d),z0=z+k.z0;
   if(Math.max(...ds)<=0)continue;
   if(Math.min(...ds)<0){const c=[];Q.forEach((A,i)=>{const B=Q[(i+1)%Q.length];if((A.d<=0)!==(B.d<=0)){const t=A.d/(A.d-B.d);c.push([A.u+(B.u-A.u)*t,A.t+(B.t-A.t)*t])}});if(c.length<2||Math.abs(c[0][0]-c[1][0])<.002)continue;const [a,b]=c;
    cuts.push({poly:[[a[0],z0],[b[0],z0],b,a],mat:'luft',lw:.3,reihe:e.id,u0:Math.min(a[0],b[0]),u1:Math.max(a[0],b[0]),z0,z1:Math.max(a[1],b[1])});continue}
   Q.forEach((A,i)=>{const B=Q[(i+1)%Q.length];if(Math.abs(A.u-B.u)<.002)return;const m=Q.reduce((s,q)=>s+q.d,0)/Q.length;if((A.d+B.d)/2>m+1e-9)return;// nur die zugewandten Seiten
    items.push({t:'p',reihe:e.id,d:Math.min(A.d,B.d),pts:[[A.u,z0],[B.u,z0],[B.u,B.t],[A.u,A.t]],u0:Math.min(A.u,B.u),u1:Math.max(A.u,B.u),lw:.18})})}}});

C.reihe={griff,ist,modul,tippen,laenge,wandEnde,utFind,utRun,utLage,hoehen,sichtX,koerper,get DR(){return DR}};
