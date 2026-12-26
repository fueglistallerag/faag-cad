// mod:flachdach – ein Flachdach für 3D, Ansicht, Schnitt, Dachaufsicht und Höhen (Christian 25.12.2026: «In der Ansicht wie im 3D habe ich
// einen Dachvorsprung, im Schnitt … fehlt der ganze komplette Dachaufbau»).
// – Der Schnitt zeigt denselben Dachkörper wie Ansicht und 3D, über den ganzen Umriss mit Vorsprung. Mit Dachtyp (M.roof.dt) in Schichten,
//   ohne Dachtyp als Block mit rotem Hinweis «Dachaufbau offen».
// – Dachrand und Vordach nach Bürodetail 11 und 27 (597): M.roof.rand = {h: Dachrand über OK Dachaufbau}. Der Dachaufbau endet an der Fassade,
//   der Vorsprung ist eine dünne Platte auf der Decke, 60 cm auf der Decke verankert. Statik nach Angabe Bauingenieur.
// – Ohne Dachtyp Hinweis «Bürostandard Flachdach» mit «Beheben»; bestehende Zeichnungen ändern sich nie still.
import './typen.js';
const C=window.CAD,H=C.HOOKS;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const TYP='DAK',R=()=>C.M&&C.M.roof,typ=()=>{const r=R(),d=r&&r.dt&&C.typen&&C.typen.get(r.dt);return d&&d.gr==='flach'?d:null};
// Masse aus Detail 11/27: Platte UK 3 cm über OK Decke, aussen 7 cm, an der Fassade 11 cm stark; Dachrand 6 cm breit, 4 cm über OK Begrünung
const VD={uk:.03,pl:.027,aus:.07,inn:.11,anker:.60},RAND={h:.04,b:.06};
// Detail 05: Blech 5 % nach innen, 3 cm vor der Fassade, 5 cm Tropfkante, 3 cm über die Dämmung nach innen; Dämmung bis 1 cm unter das Blech
const B05={gef:.05,vor:.03,tropf:.05,inn:.03,t:.006,ueb:.02};
// Stärke ausserhalb des Tragwerks (Dämmung und Putz) der Wand im obersten Geschoss an der Kante e; Vorgabe 24 cm
function aussenD(e){const top=C.M.levels[C.M.levels.length-1];if(!top||!C.wallPieces)return .24;let best=null;
 for(const w of C.M.walls){if(w.lv!==top.id||w.ab||w.arc)continue;const I=C.infC&&C.infC.get(w.id);if(!I||Math.abs(I.u[0]*e.n[0]+I.u[1]*e.n[1])>.1)continue;
  let cmx=-1e9,smx=-1e9,hit=false;C.wallPieces(w,(k,p,m)=>{for(const q of p){const s=(q[0]-e.a[0])*e.n[0]+(q[1]-e.a[1])*e.n[1],t=(q[0]-e.a[0])*e.u[0]+(q[1]-e.a[1])*e.u[1];
   if(Math.abs(s)<.03&&t>-.1&&t<Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])+.1)hit=true;smx=Math.max(smx,s);if(k===m.I.core)cmx=Math.max(cmx,s)}});
  if(hit&&cmx>-1e8&&Math.abs(smx)<.03){const d=-cmx;if(d>.05&&d<.5&&(!best||d>best))best=d}}
 return best||.24}
const r3=v=>Math.round(v*1000)/1000,cm=v=>String(Math.round(v*1000)/10).replace('.',',');

/* ================= Körper (mod/dach4.js ruft das für das Flachdach mit Dachrand) ================= */
// base/roofE: Kanten an der Fassade und am Vorsprung mit gleicher Nummer; versetzt(d): Fassadenlinie um d nach aussen
function koerper(r,{zE,z1,base,roofE,V,versetzt}){const o=[],inn=versetzt(-RAND.b),zR=z1+(r.rand.h??RAND.h),Z=(p,z)=>[p[0],p[1],z];
 base.forEach((e,i)=>{
  if(V[i]>.02&&roofE[i]){const q=[e.a,e.b,roofE[i].b,roofE[i].a],zu=zE+VD.uk;o.push({mat:'holz',vd:1,bot:q.map(p=>Z(p,zu)),top:q.map((p,j)=>Z(p,zu+(j<2?VD.inn:VD.aus)))})}
  if(inn&&inn[i]&&!(V[i]>.02)){// umstellen: Dachvorsprung der Kante eintippen (0 = Detail 05, mit Vorsprung = Detail 11/27)
// gerader Dachrand nach Bürodetail 05 (597): Fassadendämmung hochgezogen bis unter die Abdeckung, Blech 5 % nach innen,
   // Tropfkante 3 cm vor der Fassade, 5 cm hinunter (Christian 25.12.2026 16:59: «wenn es ein gerader Dachrand ist, dann braucht es das andere Detail»)
   const dT=aussenD(e),n=e.n,F=(p,d)=>[p[0]+n[0]*d,p[1]+n[1]*d],zA=zR+B05.ueb,zI=zA-B05.gef*(dT+B05.vor+B05.inn);
   const q=[e.a,e.b,F(e.b,-dT),F(e.a,-dT)];o.push({mat:'daemm',rand:1,d05:1,bot:q.map(p=>Z(p,zE)),top:q.map((p,j)=>Z(p,j<2?zA-B05.t:zI-B05.t+B05.gef*B05.inn))});
   const c=[F(e.a,B05.vor),F(e.b,B05.vor),F(e.b,-dT-B05.inn),F(e.a,-dT-B05.inn)];o.push({mat:'frame',rand:1,d05:1,blech:1,bot:c.map((p,j)=>Z(p,(j<2?zA:zI)-B05.t)),top:c.map((p,j)=>Z(p,j<2?zA:zI))});
   const t=[F(e.a,B05.vor),F(e.b,B05.vor),F(e.b,B05.vor-B05.t),F(e.a,B05.vor-B05.t)];o.push({mat:'frame',rand:1,d05:1,blech:1,bot:t.map(p=>Z(p,zA-B05.tropf)),top:t.map(p=>Z(p,zA))})}
  else if(inn&&inn[i]){const q=[e.a,e.b,inn[i].b,inn[i].a];o.push({mat:'holz',rand:1,bot:q.map(p=>Z(p,zE)),top:q.map(p=>Z(p,zR))})}});
 return{solids:o,zR,innen:inn?inn.map(e=>e.a):base.map(e=>e.a)}}

/* ================= Schnitt ================= */
const UD=E=>[q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1]];
// Schnittlinie durch einen Umriss: alle Stücke, auch bei einspringenden Ecken
function stuecke(P,E){const [U,D]=UD(E),u=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=D(a),db=D(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);u.push(U([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))}}
 u.sort((a,b)=>a-b);const o=[];for(let i=0;i+1<u.length;i+=2)if(u[i+1]-u[i]>1e-3)o.push([u[i],u[i+1]]);return o}
H.elevPost.push(D=>{const E=D.E,g=D.RG,r=R();if(!E||!E.cut||!g||g.typ!=='flach'||!g.poly||!r)return;
 const rand=!!g.rand,iv=stuecke(rand?g.base:g.poly,E);if(!iv.length)return;const d=typ(),ob=d?C.typen.parts(d).oben:null,top=C.M.levels[C.M.levels.length-1],zT=top.z+top.h;
 // Wände des obersten Geschosses enden an der Unterkante des Dachaufbaus: darüber geht die Dachdämmung durch
 for(const c of D.cuts){if(c.poly||c.mat==='andere'||!(c.z0<g.zE-.3&&c.z1>g.zE+.005&&c.z1<=zT+.02))continue;if(iv.some(v=>c.u0>=v[0]-.03&&c.u1<=v[1]+.03))c.z1=g.zE}
 // gerader Rand nach Detail 05: Dachaufbau endet an der hochgezogenen Fassadendämmung statt am 6-cm-Brett
 const kr=[];if(rand){const [U,Dp]=UD(E);g.edges.forEach((e,i)=>{if(g.vors[i]>.02)return;const da=Dp(e.a),db=Dp(e.b);if(!((da<=0&&db>0)||(da>0&&db<=0)))return;const t=da/(da-db);
  const nS=e.n[0]*E.u[0]+e.n[1]*E.u[1],nu=Math.abs(nS);if(nu<.2)return;kr.push([U([e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t]),aussenD(e)/nu,Math.sign(nS)])})}
 D.d05=kr.map(k=>({u:k[0],d:k[1],s:k[2]}));
 const rb=u=>{const k=kr.find(x=>Math.abs(x[0]-u)<.02);return k?k[1]:RAND.b};
 for(const [a,b] of iv){const u0=rand?a+rb(a):a,u1=rand?b-rb(b):b;if(u1-u0<.05)continue;
  if(!ob){D.cuts.push({u0,u1,z0:g.zE,z1:g.zF,mat:'daemm',ty:'dach',offen:1});continue}
  let z=g.zF;ob.forEach((l,j)=>{const z0=j===ob.length-1?g.zE:z-l[1];D.cuts.push({u0,u1,z0,z1:z,mat:l[0],ty:'dach',...(l[5]?{art:l[5]}:{})});z=z0})}
 if(rand){// Vordachplatte läuft unter der Dämmung bis auf die Decke (Detail 11/27: 60 cm ab Fassade innen)
  const [U,Dp]=UD(E);g.edges.forEach((e,i)=>{if(!(g.vors[i]>.02))return;const da=Dp(e.a),db=Dp(e.b);if(!((da<=0&&db>0)||(da>0&&db<=0)))return;const t=da/(da-db),u=U([e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t]),nu=e.n[0]*E.u[0]+e.n[1]*E.u[1];if(Math.abs(nu)<.2)return;
   const w=u-nu/Math.abs(nu)*(VD.anker+(+g.aw||.36)-.18)/Math.abs(nu);D.cuts.push({u0:Math.min(u,w),u1:Math.max(u,w),z0:g.zE+VD.uk,z1:g.zE+VD.uk+VD.pl,mat:'holz',ty:'dach'})})}});
// Beschriftung: Schichten von oben nach unten, ohne Dachtyp rot «offen»
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut||C.M.aufLab===false||!D.RG||D.RG.typ!=='flach')return'';const L=D.cuts.filter(c=>c.ty==='dach'&&c.mat!=='holz');if(!L.length)return'';
 const br=Math.max(...L.map(c=>c.u1-c.u0)),b0=L.find(c=>c.u1-c.u0>br-1e-6),S=L.filter(c=>Math.abs(c.u0-b0.u0)<1e-6).sort((a,b)=>b.z1-a.z1),d=typ(),T=C.T||(v=>v*(C.pv.s/ (1000/(C.scale||50)))),fs=T(1.8),lh=fs*1.25,f=v=>v.toFixed(1),u=b0.u0+(b0.u1-b0.u0)*.62;
 const rand=D.RG.rand,mm=v=>Math.round(v*1000),ob=d?C.typen.parts(d).oben:[],Z=d?['Dach '+d.kurz+':',...ob.map(l=>(l[2]||C.MATNAME[l[0]])+' '+mm(l[1])),(C.typen.parts(d).trag[2]||'Stahlbeton')+' '+mm(C.typen.parts(d).trag[1])]:[`Dachaufbau ${cm(D.RG.zF-D.RG.zE)} cm: offen, kein Dachtyp gewählt`];
 const w=C.W2S([u,D.RG.zF]),y0=w[1]-T(4)-(Z.length-1)*lh,x=w[0]+T(6);
 // mögliche Stellen über die ganze Breite, Platz und Hinweislinie: mod/aufort
 const A=[.62,.5,.4,.3,.2,.12,.7,.8,.88].map(q=>b0.u0+(b0.u1-b0.u0)*q).filter(u=>!d||D.cuts.some(c=>c.mat==='beton'&&c.u0<u&&c.u1>u&&c.z0<D.RG.zE-.05&&c.z1>D.RG.zE-.05)).map(u=>S.map(c=>[u,+((c.z0+c.z1)/2).toFixed(3)]).concat(d?[[u,+(D.RG.zE-(+C.typen.parts(d).trag[1])/2).toFixed(3)]]:[]));if(!A.length)A.push(S.map(c=>[u,(c.z0+c.z1)/2]));
 let o=`<g data-flachd="1" pointer-events="none" font-family="${C.FONT}" font-size="${f(fs)}"><g data-aufort="${esc(JSON.stringify({id:'Dach',A,f:d?'#111':'#c00'}))}" font-size="${f(fs)}"${C.PRINTING?'':' pointer-events="visiblePainted" style="cursor:move"'}>`;
 Z.forEach((t,i)=>{o+=`<text x="${f(x)}" y="${f(y0+i*lh)}"${d&&!i?' font-weight="700"':''} fill="${d?'#111':'#c00'}" stroke="#fff" stroke-width="${f(fs*.25)}" paint-order="stroke">${esc(t)}</text>`});o+='</g>';
 if(rand&&D.RG.vors.some(v=>v>.02)){const q=D.cuts.find(c=>c.rg&&c.mat==='holz'&&c.u1-c.u0>.15);if(q){const li=q.u0<b0.u0+.1,p=C.W2S([li?q.u0:q.u1,q.z1]);o+=`<text x="${f(p[0]+(li?-1:1)*T(1.5))}" y="${f(p[1]-T(2))}" text-anchor="${li?'end':'start'}" fill="#111" stroke="#fff" stroke-width="${f(fs*.25)}" paint-order="stroke">Vordach, Befestigung nach Angabe Bauingenieur</text>`}}
 return o+'</g>'});

// Detail 05 im Schnitt: Abdichtung innen an der Dämmung hochgezogen bis unter das Blech, Bitumenkeil in der Ecke, Beschriftung
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut||!D.RG||!D.RG.rand||!(D.d05&&D.d05.length))return'';const g=D.RG,d=typ(),ob=d?C.typen.parts(d).oben:[],T=C.T||(v=>v*(C.pv.s/(1000/(C.scale||50)))),f=v=>v.toFixed(1);
 let zA=g.zF-.05;{let z=g.zF;for(const l of ob){if(/abdicht/i.test(l[2]||'')||l[0]==='abd'){zA=z;break}z-=l[1]}}
 const zR=g.zR+B05.ueb,fs=Math.max(8,T(1.8));let o='<g data-d05="1" pointer-events="none">';
 for(const k of D.d05){const ui=k.u-k.s*k.d,zI=zR-B05.gef*(k.d+B05.vor)-.01,P=[[ui-k.s*.004,zA],[ui-k.s*.004,zI]].map(q=>C.W2S(q));
  o+=`<polyline points="${P.map(q=>f(q[0])+','+f(q[1])).join(' ')}" fill="none" stroke="#111" stroke-width="${f(Math.max(1.2,T(.25)))}"/>`;
  const K=[[ui,zA],[ui-k.s*.05,zA],[ui,zA+.05]].map(q=>C.W2S(q));o+=`<polygon points="${K.map(q=>f(q[0])+','+f(q[1])).join(' ')}" fill="#333" stroke="none"/>`;
  if(C.M.aufLab!==false&&(C.scale||50)<=50){const p=C.W2S([k.u+k.s*B05.vor,zR]),an=k.s>0?'start':'end',x=f(p[0]+k.s*T(2));/* Platz und Hinweislinie: mod/aufort */
   o+=`<g data-aufort="${C.esc(JSON.stringify({id:'dachrand',n:1,A:[[[+(k.u+k.s*B05.vor*.6).toFixed(3),+(zR-.01).toFixed(3)]]]}))}" font-family="${C.FONT}" font-size="${f(fs)}" fill="#111"><text x="${x}" y="${f(p[1]-T(2.5)-fs*1.25)}" text-anchor="${an}">Dachrand gerade (Detail 05)</text><text x="${x}" y="${f(p[1]-T(2.5))}" text-anchor="${an}">Abdeckung 5 % nach innen</text></g>`}}
 return o+'</g>'});

/* ================= Bürostandard: Hinweis mit «Beheben», Eingaben am Dach ================= */
function standard(){const r=R();if(!r||r.typ!=='flach')return null;const a=C.roofGeo(),z0=a?a.zF:0;if(!typ())r.dt=TYP;if(!r.rand)r.rand={h:RAND.h};C.typen.sync();C.commit();const b=C.roofGeo(),dz=b?Math.round((b.zF-z0)*1000)/10:0;
 return `Dach: ${C.typen.get(r.dt).name}, Dachrand und Vordach nach Bürodetail 11/27. OK Dachaufbau ${dz>0?'+':''}${String(dz).replace('.',',')} cm. Ctrl+Z holt zurück.`}
H.checks.push(()=>{const o=[],r=R();if(!r||r.typ!=='flach'||!C.M.levels.length||!C.M.walls.length)return o;const g=C.roofGeo();if(!g||!g.poly)return o;
 if(!typ())o.push(['w',`Dach: kein Dachtyp gewählt, der Aufbau von ${cm(+r.dicke||.41)} cm ist offen. Bürostandard Flachdach mit Dachrand übernehmen («Beheben»).`,'DACH']);
 const v=Math.max(0,...g.vors);if(v>.02)o.push(['i',`Dachvorsprung ${C.fm(v)} m: ${r.rand?'Vordachplatte und Befestigung':'im Modell trägt ihn nichts, Tragkonstruktion'} nach Angabe Bauingenieur.`,'DACH']);return o});
H.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Bürostandard Flachdach'))C.hgFix.push([/Bürostandard Flachdach/,'Bürostandard Flachdach',()=>standard()])});
const html=()=>{const r=R();if(!r||r.typ!=='flach')return'';return `<h4>Dachrand</h4>`+(r.rand?`<div class="kzrow"><label>Dachrand über OK Dachaufbau <input data-fdr="h" value="${cm(r.rand.h??RAND.h)}"> cm</label></div><p class="sub kzsub">Vorsprung als Vordachplatte nach Bürodetail 11/27.</p>`:`<button class="tpl" data-fdstd="1">Dachrand und Vordach nach Bürodetail</button>`)};
H.toolOpt.push(t=>t==='sel'&&C.sel==='DACH'&&C.viewMode==='plan'?html():'');
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fdstd]');if(!b)return;e.stopPropagation();const t=standard();if(t)C.say(t);C.toolOpt()},true);
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.fdr!=='h')return;const v=parseFloat(String(t.value).replace(',','.'));if(!(v>=0&&v<=150)){C.say('Dachrand 0 bis 150 cm.');C.toolOpt();return}R().rand.h=r3(v/100);C.commit()});

C.flachdach={koerper,standard,typ,RAND,VD,B05,aussenD};
