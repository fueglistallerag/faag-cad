// mod:schraeg – Beton am Antritt schräg abschneiden (Christian 25.12.2026: «wie kann ich dies so zeichnen und anpassen, wenn ich im Plan sehe …»)
// Rote Linie in seinem Bild: von der Oberkante der senkrechten Fläche hinten am Lauf über die Deckenecke bis UK Decke. Was dahinter liegt, fällt weg.
// Der Schnitt gehört zur Treppe: st.asc={p:[[s,z] oben,[s,z] unten]}, s = Laufposition ab Antritt, z = Höhe über OK fertig Boden unten.
// Es zählt die Gerade durch die zwei Punkte: Sie läuft immer ganz durch den Beton, vom Rücken des Laufs bis auf die Rohdecke; liegt der untere Punkt
// tiefer als die Rohdecke, auch durch die Decke darunter bis zu deren Unterkante oder Stirn (auf Treppenbreite). Form des Laufs: profil() in mod/treppebau.js.
// Ohne st.asc bleibt alles wie bisher (30 cm senkrecht). Schnitt, Treppenplan, 3D, Deckenplan und Mengen lesen dasselbe: STX.asc(st).
const C=window.CAD,STX=C.STX,H=C.HOOKS,$=q=>document.querySelector(q);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const FA=C.FA,DK=lv=>(lv&&+lv.db)||.28,FUGE=st=>Math.max(.005,st.fuge??.02),r4=v=>Math.round(v*1e4)/1e4,cm=v=>C.cm(Math.round(v*200)/200),BL='#0a84ff',ROT='#d00000';

/* ================= 1. Form ================= */
const unten=st=>C.M.levels[C.M.levels.findIndex(l=>l.id===st.lv)-1]||null;
const welt=(st,s,d=0)=>add(add(st.a,mul(st.dir,s)),mul([-st.dir[1],st.dir[0]],d));
// Decke, auf der der Lauf steht, mit der Kante des Treppenlochs dahinter; null, wenn dort keine Kante liegt
function decke(st,ab,bis){const lo=unten(st);if(!lo)return null;const HO=C.M.stairs.filter(s=>s.lv===lo.id&&s!==st&&!s.ab).flatMap(STX.holes),drin=s=>HO.some(b=>STX.inHole(b,welt(st,s)));
 if(!HO.length||drin(ab))return null;let a=ab,b=null;for(let s=ab+.02;s<=bis;s+=.02){if(drin(s)){b=s;break}a=s}if(b===null)return null;for(let i=0;i<20;i++){const m=(a+b)/2;if(drin(m))b=m;else a=m}
 return{lo,sH:b,zO:-FA,zU:-FA-DK(lo)}}
// {E Austritt am Rücken, R auf der Rohdecke, B unteres Ende, s(z), k, winkel, rest kleinste Betonstärke, dk Decke|null} oder {nein: Grund}
function asc(st,roh=st.asc){if(!roh||!roh.p)return null;const alt=st.asc;let P;st.asc=roh;try{P=STX.profil(st)}finally{if(alt)st.asc=alt;else delete st.asc}
 const L=STX.ascLinie({asc:roh}),fz=P.fz;if(!L)return{nein:'Die Linie muss von oben hinten nach unten vorne laufen.'};if(!fz||fz.loch)return{nein:'Dieser Lauf steht nicht auf einer Rohdecke.'};
 const R=[L.s(fz.zR),fz.zR],E=fz.asc||null,tief=roh.p[1][1]<fz.zR-.01,D=tief?decke(st,fz.x0+.02,Math.max(fz.a,fz.b,R[0])+1.5):null;
 if(R[0]<fz.x0+.05)return{nein:'So stünde der Lauf nicht mehr auf der Decke. Den Schnitt weiter hinten setzen.'};
 let dk=null;if(D&&L.s(D.zU)<D.sH-1e-4){const sU=L.s(D.zU);dk={...D,sU,sO:Math.min(D.sH,R[0]),zK:R[0]>D.sH?D.zU+(D.sH-sU)/Math.max(L.k,1e-9):D.zO}}
 if(!E&&!dk)return{nein:'Die Linie trifft den Beton nicht.'};
 const B=dk?[dk.sU,D.zU]:R,O=E||[dk.sO,dk.zK],v=sub(O,B),l=len(v)||1;// Abstand der einspringenden Ecken der Stufen und des Fusspunkts vorne
 const ab=p=>{const t=Math.max(0,Math.min(1,dot(sub(p,B),v)/(l*l)));return len(sub(p,add(B,mul(v,t))))},ob=P.beton.filter(p=>!P.un.some(u=>len(sub(u,p))<1e-6)).concat([[fz.x0,fz.zR]]);
 return{E:O,R,B,s:L.s,k:L.k,winkel:Math.atan2(1,L.k)*180/Math.PI,rest:Math.min(...ob.map(ab)),dk,fz,lauf:!!E,P}}
STX.asc=st=>{const A=asc(st);return A&&!A.nein?A:null};
const mitA=lo=>C.M.stairs.filter(s=>s.asc&&!s.ab&&(unten(s)||{}).id===lo).map(s=>[s,STX.asc(s)]).filter(x=>x[1]&&x[1].dk);
const streifen=(st,a,b)=>{const h=STX.shape(st).h+FUGE(st);return[welt(st,a,-h),welt(st,b,-h),welt(st,b,h),welt(st,a,h)]};
// Weggeschnittener Beton der Decke je Treppe (Lauf: STX.menge liest profil)
C.schraeg={asc,decke:lo=>mitA(lo).map(([st,A])=>{const d=A.dk,P=[[d.sU,d.zU],[d.sH,d.zU],[d.sH,d.zK]];if(d.sO<d.sH-1e-6)P.push([d.sH,d.zO],[d.sO,d.zO]);return{st,V:Math.abs(C.polyArea(P))*(st.w+2*FUGE(st)),A}})};

/* ================= 2. 3D: Streifen aus der Decke, dafür der verbleibende Keil ================= */
const K0=STX.keile;STX.keile=lv=>(K0?K0(lv):[]).concat(mitA(lv).map(([st,A])=>{const poly=streifen(st,A.dk.sU,A.dk.sH);return Object.assign(C.bbox(poly),{poly})}));
H.build3.push((model3,{li,pick})=>{const L=C.M.levels,a=[],ids=[];L.forEach((lo,i)=>{if(C.cutTop&&i>=li)return;for(const [st,A] of mitA(lo.id)){const d=A.dk,z0=C.lvOf(st.lv).z;if(d.sO-d.sU<1e-4)continue;const P=streifen(st,d.sU,d.sO),zb=[d.zU,d.zK,d.zK,d.zU].map(z=>Math.min(z0+z,z0+d.zO-.001)),zt=lo.z+lo.h-.001;C.solid3(a,ids,st.id,P.map((p,j)=>[...p,zb[j]]),P.map(p=>[...p,zt]))}});
 if(!a.length)return;const T=C.THREE,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();C.boxUV(g);const m=new T.Mesh(g,C.viz?C.vizMat('slab'):new T.MeshStandardMaterial({color:0xe9e6e1,roughness:.9,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;m.userData.ids=ids;model3.add(m);if(pick)pick.push(m)});

/* ================= 3. Schnitt: Stirn der Decke ================= */
H.elevPost.push(D=>{const E=D.E;if(!E.cut)return;for(const lo of C.M.levels)for(const [st,A] of mitA(lo.id)){const e=dot(st.dir,E.u);if(Math.abs(e)<.2)continue;const d=A.dk,z0=C.lvOf(st.lv).z,s0=dot(sub(E.O,st.a),st.dir),us=s=>(s-s0)/e;
  const m=add(E.O,mul(E.u,us(d.sH-.005)));if(Math.abs(dot(sub(m,st.a),[-st.dir[1],st.dir[0]]))>STX.shape(st).h+FUGE(st))continue;
  const za=d.zU-1,zb=d.zO+1,q=(s,z)=>[us(s),z0+z],K=[q(A.s(za),za),q(A.s(zb),zb),q(-50,zb),q(-50,za)],uH=us(d.sH);
  for(const c of D.cuts){if(c.mat!=='beton'||c.tb||Math.abs(c.z1-z0-d.zO)>.02||Math.abs(c.z0-z0-d.zU)>.02)continue;const nah=e>0?c.u1:c.u0;if(Math.abs(nah-uH)>.03)continue;
   const P=STX.schnittP(c.poly||[[c.u0,c.z0],[c.u1,c.z0],[c.u1,c.z1],[c.u0,c.z1]],K);if(P.length<3)continue;c.poly=P;c.us=0;c.asc=st.id;const u=P.map(p=>p[0]);c.u0=Math.min(...u);c.u1=Math.max(...u)}}});

/* ================= 4. Bedienung im Schnitt und im Treppenplan ================= */
let W=null,DR=null,MAUS=null;// W {id,p:[Punkte]} zwei Punkte setzen; DR {id,g 'o'|'u',p:[oben,unten]} Griff ziehen
// Treppe und Lage der offenen Zeichnung: hin (s,z) → Zeichnung, her zurück
function ort(){if(C.PRINTING)return null;if(C.viewMode==='dp'){const q=C.detailplan.lageLauf(C.blattEdit.cur('dp'));if(!q||q.S.l.s0>1e-4)return null;const o=q.S.eL;return{st:q.st,hin:p=>[o+p[0],p[1]],her:p=>[p[0]-o,p[1]]}}
 if(C.viewMode!=='schnitt')return null;const st=C.M.stairs.find(s=>s.id===(W?W.id:DR?DR.id:C.sel));if(!st)return null;const E=C.elevSetup(),e=dot(st.dir,E.u),z=C.lvOf(st.lv).z;if(E.teile||E.Dp||Math.abs(e)<.7)return null;const s0=dot(sub(st.a,E.O),E.u);return{st,hin:p=>[s0+p[0]*e,z+p[1]],her:p=>[(p[0]-s0)/e,p[1]-z]}}
const aktiv=o=>o&&(W&&W.id===o.st.id||DR&&DR.id===o.st.id||C.sel===o.st.id);
// Punkt auf Ecken und Kanten des Betons fangen, sonst auf 0.5 cm; Alt = frei
function fang(o,p,frei){if(frei)return p.map(r4);const st=o.st,t=10/C.pv.s,alt=st.asc;delete st.asc;let P,D;try{P=STX.profil(st)}finally{if(alt)st.asc=alt}const fz=P.fz;if(!fz)return p;D=decke(st,fz.x0+.02,Math.max(fz.a,fz.b)+1.5);
 const e=[...P.un,[fz.x0,fz.zR]].concat(D?[[D.sH,D.zO],[D.sH,D.zU]]:[]);let b=null;for(const q of e){const d=len(sub(q,p));if(d<t&&(!b||d<b.d))b={d,q}}if(b)return b.q.map(r4);
 const K=P.un.slice(1).map((q,i)=>[P.un[i],q]).concat([[[fz.x0,fz.zR],[P.un[0][0],fz.zR]]],D?[[[D.sH,D.zO],[D.sH,D.zU]],[[D.sH-3,D.zU],[D.sH,D.zU]]]:[]);
 for(const [a,c] of K){const v=sub(c,a),l=len(v);if(l<.01)continue;const x=Math.max(0,Math.min(1,dot(sub(p,a),v)/l/l)),q=add(a,mul(v,x)),d=len(sub(q,p));if(d<t&&(!b||d<b.d)){const h=Math.abs(v[1])<1e-6,s=Math.abs(v[0])<1e-6,r=y=>Math.round(y*200)/200;b={d,q:h?[r(q[0]),q[1]]:s?[q[0],r(q[1])]:q}}}
 return(b?b.q:p.map(x=>Math.round(x*200)/200)).map(r4)}
const ordne=P=>P[0][1]>=P[1][1]?P:[P[1],P[0]];
function inhalt(){const o=ort();if(!aktiv(o))return'';const st=o.st,xy=p=>C.W2S(o.hin(p)).map(v=>v.toFixed(1)),ln=(a,b,c,x='')=>{const p=xy(a),q=xy(b);return`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${c}" stroke-width="2" pointer-events="none"${x}/>`},kreis=(p,x)=>{const q=xy(p);return`<circle cx="${q[0]}" cy="${q[1]}" r="6" fill="#fff" stroke="${BL}" stroke-width="2"${x}/>`};
 const text=(p,t,c)=>{const q=C.W2S(o.hin(p));return`<text x="${(q[0]+14).toFixed(1)}" y="${(q[1]-12).toFixed(1)}" font-size="13" font-family="${C.FONT}" fill="${c}" paint-order="stroke" stroke="#fff" stroke-width="4" pointer-events="none">${t}</text>`};
 if(W){let s='';if(W.p.length&&MAUS){const A=asc(st,{p:ordne([W.p[0],MAUS]).map(p=>[...p])});s+=ln(W.p[0],MAUS,ROT);s+=text(MAUS,A&&!A.nein?'Rest '+cm(A.rest)+' cm':'',ROT)}return s+W.p.concat(MAUS?[MAUS]:[]).map(p=>kreis(p,' pointer-events="none"')).join('')}
 const roh=DR?{p:DR.p}:st.asc;if(!roh)return'';const A=asc(st,roh);if(!A||A.nein)return DR?ln(DR.p[0],DR.p[1],ROT,' stroke-dasharray="6 4"')+DR.p.map(p=>kreis(p,' pointer-events="none"')).join(''):'';
 return(DR?ln(A.E,A.B,ROT)+text(DR.p[DR.g==='o'?0:1],'Rest '+cm(A.rest)+' cm',ROT):'')+[['o',A.E],['u',A.B]].map(([k,p])=>kreis(p,` data-ascg="${k}" style="cursor:move"`).replace('/>','><title>Ziehen: schräger Schnitt durch den Beton</title></circle>')).join('')}
const ov=()=>{const o=ort();return aktiv(o)?`<g data-asc="1">${inhalt()}</g>`:''},frisch=()=>{const g=C.svg.querySelector('[data-asc]');if(g)g.innerHTML=inhalt()};
C.schraeg.ov=ov;H.elevDraw.push(()=>C.viewMode==='schnitt'?ov():'');
const zeichneNeu=()=>{C.renderPlan();C.renderProps()};
function setze(st,p,sag){const roh={p:ordne(p).map(q=>q.map(r4))},A=asc(st,roh);if(!A||A.nein){C.say(A?A.nein:'So geht es nicht.');return false}st.asc=roh;C.commit();
 C.say((sag||'Beton schräg abgeschnitten')+(A.dk?', Lauf und Decke':', nur der Lauf')+'. Reststärke '+cm(A.rest)+' cm, nach Angabe Bauingenieur.');return true}
// Vorschlag wie die rote Linie: Oberkante der senkrechten Fläche, über die Ecke der Decke bis UK Decke
function vorschlag(st){const alt=st.asc;delete st.asc;let P;try{P=STX.profil(st)}finally{if(alt)st.asc=alt}const fz=P.fz;if(!fz||fz.loch)return null;const o=[fz.uh,fz.zh],D=decke(st,fz.x0+.02,fz.uh+1.5);
 let k=D&&(o[0]-D.sH)/Math.max(.05,fz.zh-fz.zR);if(!(k>.2))k=.6;k=Math.min(k,(o[0]-fz.x0-.06)/Math.max(.05,fz.zh-fz.zR));const z=D?D.zU:fz.zR;return[o,[o[0]-k*(o[1]-z),z]]}
function start(st){const o=(C.sel=st.id,ort());if(!o||o.st.id!==st.id){const v=vorschlag(st);if(!v)return C.say('Dieser Lauf steht nicht auf einer Rohdecke.');if(setze(st,v,'Vorschlag gesetzt'))C.say('Vorschlag gesetzt. Im Treppenplan oder im Schnitt an den Griffen ziehen oder rechts Masse eintippen.');return}
 W={id:st.id,p:[]};MAUS=null;zeichneNeu();C.say('Schräg abschneiden: ersten Punkt am Beton anklicken. Esc bricht ab.')}
const schluss=()=>{W=null;DR=null;MAUS=null};
H.down.unshift((e,p)=>{const o=(W||C.sel)&&ort();if(!aktiv(o)||e.button!==0)return false;
 if(W){W.p.push(fang(o,o.her(p),e.altKey));if(W.p.length<2){C.say('Zweiten Punkt anklicken. Was dahinter liegt, fällt weg.');frisch();return true}const q=W.p;schluss();if(!setze(o.st,q))W={id:o.st.id,p:[]};zeichneNeu();return true}
 const g=e.target.closest&&e.target.closest('[data-ascg]');if(!g)return false;const A=STX.asc(o.st);if(!A)return false;DR={id:o.st.id,g:g.dataset.ascg,p:[[...A.E],[...A.B]],bew:false,x:e.clientX,y:e.clientY};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(!W&&!DR)return false;const o=ort();if(!o)return false;if(W){if(e.buttons&6)return false;MAUS=fang(o,o.her(p),e.altKey);frisch();return true}
 if(!DR.bew&&Math.hypot(e.clientX-DR.x,e.clientY-DR.y)<4)return true;DR.bew=true;DR.p[DR.g==='o'?0:1]=fang(o,o.her(p),e.altKey);frisch();return true});
H.up.unshift(()=>{if(W)return true;if(!DR)return false;const d=DR,st=C.findAny(d.id);DR=null;if(d.bew&&st)setze(st,d.p,'Schnitt geändert');zeichneNeu();return true});
H.keys.unshift((e,k)=>{if(k!=='escape'||!W&&!DR)return false;schluss();zeichneNeu();C.say('Abgebrochen.');return true});
if(H.modelSet)H.modelSet.push(schluss);

const B0=STX.bauProps;STX.bauProps=el=>{const h=B0?B0(el):'',fz=STX.profil(el).fz;if(W&&W.id!==el.id)W=null;if(!fz||fz.loch)return h;const A=el.asc&&asc(el),knopf=(a,t,x='')=>`<button class="ib${x}" data-asca="${a}">${t}</button>`;
 if(!el.asc)return h+`<div class="btns">${knopf('an','Schräg abschneiden',W?' on':'')}</div>`+(W?'<p class="sub">Zwei Punkte am Beton anklicken. Was hinter der Linie liegt, fällt weg.</p>':'');
 return h+'<p class="sub" style="margin-top:8px"><b>Antritt schräg abgeschnitten</b></p>'+(A.nein?`<p class="sub" style="color:#b42318">${A.nein}</p>`:C.row('Winkel °',`<input type="number" data-ascf="w" min="20" max="90" step="1" value="${Math.round(A.winkel*10)/10}">`)+C.row('Auflage auf der Rohdecke cm',`<input type="number" data-ascf="a" min="5" step="1" value="${cmZ(A.R[0]-A.fz.x0)}">`)+C.row('Reststärke',`<output data-ascrest="1">${cm(A.rest)} cm</output>`)+`<p class="sub">Schneidet ${A.dk?(A.lauf?'Lauf und Decke':'die Decke'):'den Lauf'}. Reststärke und Bewehrung nach Angabe Bauingenieur.</p>`)+`<div class="btns">${knopf('an','Neu setzen',W?' on':'')}${knopf('weg','Schnitt entfernen',' rot')}</div>`};
const cmZ=v=>Math.round(v*1000)/10;
$('#props').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-asca]'),st=b&&C.findAny(C.sel);if(!st)return;if(b.dataset.asca==='weg'){schluss();delete st.asc;C.commit();C.say('Schnitt entfernt, Antritt wieder senkrecht.');return}if(W){schluss();zeichneNeu();return}start(st)});
$('#props').addEventListener('change',e=>{const f=e.target.dataset&&e.target.dataset.ascf,st=f&&C.findAny(C.sel),A=st&&STX.asc(st);if(!A)return;const v=+String(e.target.value).replace(',','.');if(!isFinite(v))return C.renderProps();
 // Winkel dreht um den Punkt auf der Rohdecke; die Auflage verschiebt die Linie
 const k=f==='w'?1/Math.tan(Math.max(20,Math.min(90,v))*Math.PI/180):A.k,sR=f==='a'?A.fz.x0+v/100:A.R[0],zu=st.asc.p[1][1]<A.fz.zR-.01?Math.min(st.asc.p[1][1],A.fz.zR-.1):A.fz.zR,zo=Math.max(A.E[1],A.fz.zR+.05),p=z=>[sR+k*(z-A.fz.zR),z];
 if(!setze(st,[p(zo),p(zu)],'Schnitt geändert'))C.renderProps()});
H.ctx.push((el,id)=>{if(!el||C.kindOf(id)!=='stair'||C.viewMode!=='schnitt'&&C.viewMode!=='dp')return null;const fz=STX.profil(el).fz;if(!fz||fz.loch)return null;return[{t:el.asc?'Schräger Schnitt: neu setzen':'Schräg abschneiden',f:()=>start(el)},...(el.asc?[{t:'Schrägen Schnitt entfernen',f(){delete el.asc;C.commit()}}]:[])]});
H.checks.push(()=>C.M.stairs.filter(s=>s.asc&&!s.ab).map(s=>{const A=asc(s);return A.nein?['w',`Treppe ${s.id}: Der schräge Schnitt am Antritt passt nicht mehr. ${A.nein}`,s.id]:['i',`Treppe ${s.id}: Beton am Antritt schräg abgeschnitten, Reststärke ${cm(A.rest)} cm. Vom Bauingenieur bestätigen lassen.`,s.id]}));
