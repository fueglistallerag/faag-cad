// mod:einstein – Einsteinmauerwerk am Deckenrand und über den Öffnungen (Christian 26.12.2026, Kommentare zu Muster-Planarten-2):
// «Detail mit Isolation und aussenliegendem Backstein, sowie dann Anschlagstein und Sturz ausserhalb Türe bis an den Rahmen», «Kein Beton ausserhalb der Isolation».
// 1. Deckenstirn: die Betondecke liegt nur innen auf, davor Dämmung, aussen ein Deckenvormauerstein bündig mit der Wand.
//    Vorlage Büroplan 617, Details 5-06 und 5-07 (Wand 42.5): Auflager 17.5, Dämmung 10, Stein 15. Dünnere Wände: Auflager 17.5 bleibt, der Rest teilt sich.
// 2. Öffnung mit Anschlag (o.ans): aussen ein Stahltonsturz 6.5 cm hoch vor dem Rahmen, darüber Stein, dahinter Dämmung (617, Detail 5-06). Bemessung Bauingenieur.
// 3. Eine Stelle für Schnitt (H.elevPost), 3D und Deckenplan (C.einst.baender), Mengen. Bestehende Zeichnungen behalten ihren Stand, bis jemand «Beheben» klickt (M.estn).
const C=window.CAD,H=C.HOOKS,FA=C.FA,cm=v=>String(Math.round(v*1000)/10),r4=v=>Math.round(v*1e4)/1e4;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const STURZ=.065,AUF=.175,QE='Büroplan 617, Details 5-06 und 5-07';
C.HATCH.stahlton={g:'#fff',m:'voll'};if(C.MATNAME)C.MATNAME.stahlton='Stahltonsturz';
const winfo=w=>C.infC.get(w.id)||C.info(w),ein=w=>!!w&&!w.ab&&!w.arc&&C.einW(w)&&winfo(w).ly.length===1;
const hat=()=>C.M.walls.some(ein);
// Aufteilung der Wandstärke am Deckenrand: st Stein aussen, wd Dämmung, au Auflager
function teil(T){let st=.15,wd=.10;if(T-st-wd<AUF-1e-6){st=.125;wd=Math.max(.05,Math.min(.10,r4(T-AUF-st)))}return{st,wd,au:r4(T-st-wd)}}
const on=()=>!!C.M.estn;

/* ---------- neue und bestehende Zeichnungen ---------- */
let ALT=false;H.modelSet.push(()=>{try{ALT=!C.M.estn&&hat()}catch(e){ALT=false}});
H.vorCommit=H.vorCommit||[];H.vorCommit.push(()=>{const M=C.M;if(M.estn==null&&!ALT&&hat())M.estn=1});

/* ---------- Lage im Grundriss ---------- */
// Wandkörper samt Gehrung auf den Bereich zwischen den Tiefen d0 und d1 zugeschnitten
function halb(Q,I,k,s){const t=p=>dot(sub(p,I.a),I.n),o=[];Q.forEach((p,i)=>{const q=Q[(i+1)%Q.length],u=(t(p)-k)*s,v=(t(q)-k)*s;if(u>=-1e-9)o.push(p);if(u>1e-9&&v<-1e-9||u<-1e-9&&v>1e-9){const f=u/(u-v);o.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}});return o}
const flaeche=Q=>Math.abs(Q.reduce((s,p,i)=>{const q=Q[(i+1)%Q.length];return s+p[0]*q[1]-p[1]*q[0]},0))/2,gut=Q=>Q.length>2&&flaeche(Q)>1e-4?Q:null;
function streifen(w,d0,d1){const I=winfo(w),P=[];try{C.wallPieces(w,(i,p)=>P.push(...p),{ganz:true})}catch(e){return null}if(P.length<4)return null;let Q=P.slice(0,4);const a=Math.min(d0,d1),b=Math.max(d0,d1);
 for(const [k,s] of [[a,1],[b,-1]])Q=halb(Q,I,k,s);return Q.length>2?Q:null}
// kragt das Geschoss darüber hier aus, läuft die Decke durch
function kragt(w,I,sg){const M=C.M,i=M.levels.findIndex(l=>l.id===w.lv),A=C.huelle&&C.huelle.ana&&C.huelle.ana();if(!A||i<0||i+1>=M.levels.length)return false;const p=C.pt(I,I.L/2,I.d[I.d.length-1]+sg*.4),k=A.at(p);return k>=0&&!!A.IN[i+1][k]}
function band(w){if(!on()||!ein(w)||w.h>0)return null;const I=winfo(w),n=I.d.length-1,sg=Math.sign(I.d[n]-I.d[0])||1,T=Math.abs(I.d[n]-I.d[0]),t=teil(T),a=I.d[n],m=a-sg*t.st,i=m-sg*t.wd,lv=C.lvOf(w.lv);if(!lv||kragt(w,I,sg))return null;
 const z1=lv.z+lv.h-FA,z0=z1-(+lv.db||.28);return{w,I,sg,T,t,a,m,i,lv,z0,z1}}
// Dämmung und Stein je Einsteinwand eines Geschosses als Fläche im Grundriss
// eck = Stein und Dämmung am Wandende, wo die Wand stumpf bis an die Aussenseite der Nachbarwand läuft: beides geht um die Hausecke
function baender(id){const o=[];for(const w of C.M.walls){if(w.lv!==id)continue;const B=band(w);if(!B)continue;const st=streifen(w,B.a,B.m);let wd=streifen(w,B.m,B.i),au=streifen(w,B.i,B.I.d[0]);if(!st||!wd||!au)continue;const eck=[];
  for(const N of quer(B)){for(const Q of [wd,au]){const e=gut(halb(Q,N.I,N.m,N.sg));if(e)eck.push(['mauer',e])}{const e=gut(halb(halb(au,N.I,N.i,N.sg),N.I,N.m,-N.sg));if(e)eck.push(['daemm',e])}wd=halb(wd,N.I,N.m,-N.sg);au=halb(au,N.I,N.i,-N.sg)}
  if(gut(wd))o.push({...B,pst:st,pwd:wd,eck})}return o}
// Einsteinwände, die am Ende dieser Wand abgehen
function quer(B){const I=B.I,o=[];for(const v of C.M.walls){if(v===B.w||v.lv!==B.w.lv)continue;const N=band(v);if(!N||Math.abs(dot(N.I.u,I.u))>.5)continue;
  if([[0,1],[I.L,-1]].some(([s,r])=>{const p=C.pt(I,s,(I.d[0]+B.a)/2),q=sub(p,N.I.a),x=dot(q,N.I.u),y=dot(q,N.I.n);return x>-.7&&x<N.I.L+.7&&Math.abs(y-(N.I.d[0]+N.a)/2)<N.T/2+.1&&dot(I.u,N.I.n)*r*N.sg<0}))o.push(N)}return o}
// Umriss der Wand ohne Dämmung und Stein: so weit reicht die Decke
const auflager=w=>{const B=band(w);if(!B)return null;let Q=streifen(w,B.i,B.I.d[0]);if(Q)for(const N of quer(B))Q=halb(Q,N.I,N.i,-N.sg);return Q&&gut(Q)};

/* ---------- Schnitt ---------- */
// Decke unter der Einsteinwand: steht darunter eine Wand mit Aussendämmung, endet der Beton an deren tragender Schicht und die Dämmung läuft bis unter den
// ersten Stein durch (Büroplan 617, Detail 2-05)
function sockel(w,{cuts,iv,weg,dazu}){if(!ein(w))return;const M=C.M,i=M.levels.findIndex(l=>l.id===w.lv);if(i<1)return;const lv=M.levels[i],lo=M.levels[i-1];if(Math.abs(lo.z+lo.h-lv.z)>.02)return;
 const I=winfo(w),n=I.d.length-1,sg=Math.sign(I.d[n]-I.d[0])||1,W=streifen(w,I.d[0],I.d[n]),A=streifen(w,I.d[n],I.d[n]-sg*.02),g=W&&iv(W),a=A&&iv(A);if(!g||!a)return;const r=a[0]+a[1]>g[0]+g[1]?1:-1,z1=lv.z-(C.faOf?C.faOf(lv):FA),z0=z1-(+lo.db||.28),aus=r>0?g[1]:g[0];
 const u=cuts.find(c=>c.mat==='daemm'&&!c.poly&&!c.thin&&!c.ei&&c.z1-c.z0>.5&&c.z1>z0-.03&&c.u0>g[0]-.3&&c.u1<g[1]+.3&&(r>0?c.u0>g[0]+.05:c.u1<g[1]-.05));if(!u)return;const T=r>0?[u.u0,Math.max(aus,u.u1)]:[Math.min(aus,u.u0),u.u1],art=u.art;
 if(cuts.some(c=>c.mat==='beton'&&!c.poly&&c.z0<z0+.1&&c.z1>z1-.1&&(r>0?c.u1>aus+.05:c.u0<aus-.05)&&c.u0<aus&&c.u1>aus))return;weg(T,z0,z1,['beton','daemm']);dazu(T,z0,z1,'daemm',{art,ei:'sockel'})}
function schnitt(D){const E=D&&D.E;if(!E||!E.cut||!on())return;const cuts=D.cuts,Dp=E.Dp||(q=>dot(sub(q,E.O),E.v)),U=q=>dot(sub(q,E.O),E.u);
 const iv=P=>{const us=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))}});return us.length>1?[Math.min(...us),Math.max(...us)]:null};
 const weg=(I,z0,z1,mats)=>{for(let k=cuts.length-1;k>=0;k--){const c=cuts[k];if(c.poly||c.pts||c.thin||c.ei||!mats.includes(c.mat)||c.u0>=I[1]-1e-4||c.u1<=I[0]+1e-4||c.z0>=z1-1e-4||c.z1<=z0+1e-4)continue;cuts.splice(k,1);
   const R=[];if(c.z0<z0-1e-4)R.push({...c,z1:z0});if(c.z1>z1+1e-4)R.push({...c,z0:z1});const a=Math.max(c.z0,z0),b=Math.min(c.z1,z1);if(c.u0<I[0]-1e-4)R.push({...c,u1:I[0],z0:a,z1:b});if(c.u1>I[1]+1e-4)R.push({...c,u0:I[1],z0:a,z1:b});cuts.push(...R)}};
 const dazu=(I,z0,z1,mat,x)=>{if(z1-z0>.004&&I[1]-I[0]>.004)cuts.push({u0:I[0],u1:I[1],z0,z1,mat,...x})};
 for(const w of C.M.walls)sockel(w,{cuts,iv,weg,dazu});
 for(const w of C.M.walls){const B=band(w);if(!B)continue;const {I,z0,z1,lv}=B,S=streifen(w,B.a,B.m),W=streifen(w,B.m,B.i);if(!S||!W)continue;const s=iv(S),d=iv(W),art=I.ly[0][5];if(!s||!d)continue;
  const zm=(z0+z1)/2,be=u=>cuts.some(c=>!c.poly&&!c.thin&&c.mat==='beton'&&c.u0<u&&c.u1>u&&c.z0<zm&&c.z1>zm),r=(s[0]+s[1])>(d[0]+d[1])?1:-1,aus=r>0?s[1]:s[0],mit=(s[0]+s[1])/2;
  const decke=be(mit)&&!be(aus+r*.04);
  // Öffnung mit Anschlag im Schnitt
  let zs=z0;for(const o of C.opsOf(w)){const L=C.leibO(o)||C.ansF(o);if(!L||!L.as)continue;const q=[[o.t-o.w/2,B.a],[o.t+o.w/2,B.a],[o.t+o.w/2,I.d[0]],[o.t-o.w/2,I.d[0]]].map(([a,b])=>C.pt(I,a,b)),v=iv(q);if(!v||mit<v[0]||mit>v[1])continue;
   const zt=lv.z+(+o.sill||0)+o.h,l=o.kind==='tuer'?C.tuerO(o).l:C.lapO(o),zl=Math.min(zt-(l-(L.p||0)),z0);if(zt>z0+.01)continue;zs=zl;
   // Frei halten bis zum Rahmen: Stein 15 cm, der Spalt bis zum Rahmen ist Dichtung und Dämmung
   weg(s,zl,z0,['mauer','beton','daemm','putz']);weg(d,zt,z0,['mauer','beton','daemm','putz']);dazu(s,zl,Math.min(zl+STURZ,z0),'stahlton',{ei:'sturz',bid:o.id});dazu(d,zt,z0,'daemm',{ei:'wd'});
   const f=[C.pt(I,0,B.m),C.pt(I,I.L,B.m),C.pt(I,I.L,L.d0),C.pt(I,0,L.d0)],g=Math.abs(L.d0-B.m)>.003&&iv(f);if(g){weg(g,zl,zt,['mauer','beton','daemm','putz']);dazu(g,zl,zt,'daemm',{ei:'wd'})}
   zs=zl+STURZ;if(!decke)dazu(s,zs,z0,'mauer',{art,ei:'stein'})}
  if(decke){weg(s,z0,z1,['beton','daemm','putz']);weg(d,z0,z1,['beton','daemm','putz']);dazu(d,z0,z1,'daemm',{ei:'wd',art:C.HATCH.d_sw?'d_sw':undefined});dazu(s,Math.min(zs,z0),z1,'mauer',{art,ei:'stein'})}}}
H.start.push(()=>setTimeout(()=>H.elevPost.push(schnitt),0));

/* ---------- 3D: Dämmung und Stein vor der Decke, Stein über der Öffnung ---------- */
H.build3.push((model3,{li,pick})=>{if(!on())return;const M=C.M,T=C.THREE,G={},g=k=>G[k]=G[k]||{a:[],ids:[]};
 M.levels.forEach((lv,i)=>{if(C.cutTop&&i>=li)return;for(const B of baender(lv.id)){const k=C.sel===B.w.id||C.hl.has(B.w.id)?'sel':'';C.prism(g(k||'mauer').a,g(k||'mauer').ids,B.w.id,B.pst,B.z0-.02,lv.z+lv.h);C.prism(g(k||'daemm').a,g(k||'daemm').ids,B.w.id,B.pwd,B.z0-.02,B.z1);for(const [m,Q] of B.eck)C.prism(g(k||m).a,g(k||m).ids,B.w.id,Q,B.z0-.02,m==='mauer'?lv.z+lv.h:B.z1)}});
 // Sturz und Stein aussen über der Öffnung bis an den Rahmen
 M.levels.forEach((lv,i)=>{if(C.cutTop&&i>=li)return;for(const w of M.walls){if(w.lv!==lv.id)continue;const B=band(w);if(!B)continue;for(const o of C.opsOf(w)){const L=C.leibO(o)||C.ansF(o);if(!L||!L.as)continue;const zt=lv.z+(+o.sill||0)+o.h,l=o.kind==='tuer'?C.tuerO(o).l:C.lapO(o);if(zt>B.z0+.01)continue;const k=C.sel===o.id?'sel':'mauer';C.prism(g(k).a,g(k).ids,o.id,[[o.t-o.w/2,B.a],[o.t+o.w/2,B.a],[o.t+o.w/2,B.m],[o.t-o.w/2,B.m]].map(([s,d])=>C.pt(B.I,s,d)),zt-l+(L.p||0),zt)}}});
 const F={mauer:0xd8a48e,daemm:0xe9d98a,sel:0x7fb6ff};for(const k in G){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(G[k].a,3));b.computeVertexNormals();const m=new T.Mesh(b,new T.MeshStandardMaterial({color:F[k],roughness:.85,metalness:0}));m.userData.ids=G[k].ids;m.castShadow=m.receiveShadow=true;model3.add(m);pick.push(m)}});

/* ---------- Mengen ---------- */
const lang=B=>{const s=B.pst.map(p=>dot(sub(p,B.I.a),B.I.u));return Math.max(...s)-Math.min(...s)};
H.mengenRows=H.mengenRows||[];H.mengenRows.push(put=>{if(on())for(const lv of C.M.levels)for(const B of baender(lv.id)){const L=lang(B);put('211.6',`Deckenvormauerstein ${cm(B.t.st)} cm, Höhe ${cm(B.z1-B.z0)} cm`,lv.id,L,'m',[B.w.id],lv.id);put('211.6',`Deckenstirndämmung ${cm(B.t.wd)} cm, Höhe ${cm(B.z1-B.z0)} cm`,lv.id,L,'m',[B.w.id],lv.id)}
 for(const o of C.M.open){if(o.ab)continue;const L=C.leibO(o)||C.ansF(o),w=L&&L.as&&C.M.walls.find(x=>x.id===o.wall);if(!w)continue;put('211.6',`Anschlagstein ${cm(L.b)} cm vorstehend`,w.lv,2*o.h,'m',[o.id],w.lv);if(on())put('211.6',`Stahltonsturz ${cm(teil(L.I.T||Math.abs(L.dn-L.I.d[0])).st)} × ${cm(STURZ)} cm, ohne Auflager`,w.lv,o.w,'m',[o.id],w.lv)}});

/* ---------- Meldungen ---------- */
const fensterOhne=()=>C.M.open.filter(o=>o.kind==='fenster'&&!o.ab&&!o.art&&!o.ea&&o.ph!=='b'&&(o.lage||'mw')==='mw'&&o.ans==null&&ein(C.M.walls.find(w=>w.id===o.wall)));
H.checks.push(()=>{const o=[];if(!hat())return o;if(!on()){const w=C.M.walls.find(ein);o.push(['w','Einsteinmauerwerk: Die Betondecke geht bis an die Aussenseite der Wand (Wärmebrücke). Vor die Deckenstirn gehören Dämmung und aussen ein Deckenvormauerstein.',w.id,QE])}
 const F=fensterOhne();if(F.length)o.push(['i',`${F.map(x=>C.on(x)).join(', ')}: Fenster im Einsteinmauerwerk ohne Anschlag, der Rahmen steht aussen bündig. Rahmen hinter den Anschlagstein setzen.`,F[0].id,QE]);
 for(const w of C.M.walls){const B=band(w);if(B&&B.t.au<AUF-.001){o.push(['i',`${w.id}: Wand ${cm(B.T)} cm, am Deckenrand bleiben nur ${cm(B.t.au)} cm Auflager. Bauingenieur fragen.`,w.id,QE]);break}}return o});
if(C.hgFix)C.hgFix.push([/^Einsteinmauerwerk: Die Betondecke geht bis/,'Deckenstirn dämmen',()=>{C.M.estn=1;const w=C.M.walls.find(ein),t=teil(winfo(w).T||Math.abs(winfo(w).d[0]-winfo(w).d[1]));return`Deckenstirn: Auflager ${cm(t.au)}, Dämmung ${cm(t.wd)}, Vormauerstein ${cm(t.st)} cm.`}],
 [/Fenster im Einsteinmauerwerk ohne Anschlag/,'Hinter Anschlagstein',()=>{const F=fensterOhne();for(const o of F)o.ans=1;return`${F.length} Fenster hinter den Anschlagstein gesetzt. Das Rohmass bleibt, vom Rahmen sind aussen 2 cm sichtbar.`}]);
H.propsAdd=H.propsAdd||[];H.propsAdd.push((o,id)=>{if(!id||C.kindOf(id)!=='open'||o.kind!=='fenster'||o.art||o.ea||o.lage==='innen'||!ein(C.M.walls.find(w=>w.id===o.wall)))return'';
 return`<div class="row"><label>Anschlag</label><select data-eians><option value="1"${o.ans?' selected':''}>hinter Anschlagstein</option><option value="0"${o.ans?'':' selected'}>aussen bündig</option></select></div>`});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.eians===undefined)return;const o=C.sel&&C.findAny(C.sel);if(!o)return;o.ans=+t.value;C.commit();C.renderProps()});
// neue Fenster im Einsteinmauerwerk sitzen hinter dem Anschlagstein (in bestehenden Zeichnungen erst nach «Beheben»)
let KENNT=null;H.modelSet.push(()=>{KENNT=null});
H.vorCommit.push(()=>{const S=C.M.store.open;if(!KENNT||KENNT.S!==S)KENNT={S,ids:new Set(ALT?S.map(o=>o.id):[])};for(const o of new Set([...S,...C.M.open])){/* eben gesetzte stehen zuerst nur in M.open */if(KENNT.ids.has(o.id))continue;KENNT.ids.add(o.id);if(o.kind==='fenster'&&!o.art&&!o.ea&&o.ans==null&&(o.lage||'mw')==='mw'&&on()&&ein(C.M.walls.find(w=>w.id===o.wall)))o.ans=1}KENNT.ids=new Set([...S,...C.M.open].map(o=>o.id));/* gelöschte Nummern werden wieder vergeben */});
// Aussenputz im Schnitt 1:20: Wandfläche über der Öffnung und Untersicht des Sturzes bis an den Rahmen; y ab Innenseite Wand, z ab OK fertig Boden
function putzS(o,Z,oben){const A=C.leibO(o)||C.ansF(o);if(!A||!A.as||!(A.p>0)||!on())return'';const I=A.I,w=A.w,lv=C.lvOf(w.lv),T=Math.abs(I.d[I.d.length-1]-I.d[0]),y=Math.abs(A.d0-I.d[0]),l=o.kind==='tuer'?C.tuerO(o).l:C.lapO(o),u=(+o.sill||0)+o.h-l;
 return`<g data-putz="sturz" pointer-events="none">${Z.li([[y,u],[T+A.p,u]],.13)+Z.li([[T+A.p,u],[T+A.p,oben||lv.h+.12]],.13)}</g>`}
// Betonsturz über Öffnungen (C.sturzO, mod/backstein.js): im Einsteinmauerwerk nur über dem Auflager innen, aussen steht der Stahltonsturz
C.sturzTiefe=w=>{if(!on()||!ein(w))return null;const I=winfo(w);return teil(Math.abs(I.d[I.d.length-1]-I.d[0])).au};
C.einst={putzS,on,ein,teil,band,baender,auflager,streifen,STURZ,lang};
