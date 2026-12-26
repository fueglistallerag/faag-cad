// mod:bearbeiten – Bauteile in Fassade, Schnitt und 3D anwählen, ziehen und anpassen (wie im Grundriss).
// Christian 12.2026: «in der Fassade und im Schnitt die einzelnen Elemente anwählen und verschieben, das Fenster anwählen
// und schieben und auch die Grösse gerade definieren, gleich wie im Grundriss … Next Level wäre auch im 3D schieben.»
// Fassade/Schnitt:
//   Klick wählt Fenster, Tür, Wand, Kamin, Dach, Freiform (unsichtbare Trefferflächen mit data-id über der Zeichnung).
//   Fenster/Tür ziehen: waagrecht = Lage in der Wand, senkrecht = Brüstung (Fang 5 cm, mit Shift 1 cm), Masslinien zur
//   Wandkante bzw. zum Nachbarfenster und zur Brüstung. Griffe an den Ecken: Breite und Höhe. Doppelklick: Schnellfeld
//   (mod/fenstermenu.js). Rechtsklick: Kontextmenü (mod/kontext.js, über data-id). Entf löscht, Ctrl+Z holt zurück.
//   Wand: quer gesehene Wände waagrecht verschieben, Griff oben = Geschosshöhe. Kamin/Freiform waagrecht verschieben.
// 3D: Klick wählt (Kern). Das gewählte Bauteil ziehen: Fenster/Tür in der Wandebene (Lage, Brüstung), Wand senkrecht
//   zur Achse, Kamin in der Ebene. Während des Ziehens Zahl tippen + Enter = genaue Verschiebung in m. Esc bricht ab.
//   Sonst dreht die Maus wie bisher die Ansicht.
const C=window.CAD;const H=C.HOOKS;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const isElev=()=>C.viewMode==='schnitt'||C.viewMode==='ansicht';
const is3=()=>C.viewMode==='d3'||C.viewMode==='beide';
const STEP=e=>e&&e.exact?1e-4:e&&e.shiftKey?.01:.05;// getippte Werte genau
const snapV=(v,s)=>Math.round(v/s)*s;
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */;
const f2=v=>(Math.round(v*100)/100).toFixed(2);
const BL='#0a84ff';
const lvOfOpen=o=>{const w=C.M.walls.find(x=>x.id===o.wall);return w?C.lvOf(w.lv):null};

/* ---------- Geometrie in der Ansicht ---------- */
function geo(E){return{U:q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp:E.Dp||(q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1])/* mod:schnitt2 */}}
function ivCut(P,U,Dp){const us=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U(add(a,mul(sub(b,a),t))))}}return us.length>=2?[Math.min(...us),Math.max(...us)]:null}
// Trefferflächen: {id,d,u0,u1,z0,z1} oder {id,d,pts}; d = Tiefe (klein = vorne)
function hits(D){const E=D.E,{U,Dp}=geo(E),out=[];C.joints();
 for(const i of D.items){if(!i.o||(i.t!=='w'&&i.t!=='d'))continue;const l=i.lap||0;out.push({id:i.o.id,d:i.d,u0:i.u0-(i.l0??l),u1:i.u1+(i.l1??l),z0:i.z0-(i.lB||0),z1:i.z1+(i.lapT??l)})}
 // geschnittenes Fenster, geschnittene Tür: vor der Wand anklickbar (Christian 26.12.2026: «Im Schnitt wenn ich auf das Fenster klicke»)
 if(E.cut)for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall),I=w&&C.infC.get(w.id),lv=w&&C.lvOf(w.lv);if(!I||!lv)continue;const n=I.ly.length,a=o.t-o.w/2,b=o.t+o.w/2,iv=ivCut([C.pt(I,a,I.d[0]),C.pt(I,b,I.d[0]),C.pt(I,b,I.d[n]),C.pt(I,a,I.d[n])],U,Dp);if(iv)out.push({id:o.id,d:-1.1,u0:iv[0],u1:iv[1],z0:lv.z+(o.sill||0),z1:lv.z+(o.sill||0)+o.h})}
 for(const w of C.M.walls){const I=C.infC.get(w.id),lv=C.lvOf(w.lv);if(!I||!lv)continue;const n=I.ly.length;
  const P=[C.pt(I,0,I.d[0]),C.pt(I,I.L,I.d[0]),C.pt(I,I.L,I.d[n]),C.pt(I,0,I.d[n])],ds=P.map(Dp),z0=lv.z,z1=C.wandTief(w)?lv.z+w.h:lv.z+lv.h;
  if(E.cut&&Math.min(...ds)<0&&Math.max(...ds)>0){const iv=ivCut(P,U,Dp);if(iv)out.push({id:w.id,d:-1,u0:iv[0],u1:iv[1],z0,z1,wall:w});continue}
  if(E.cut&&Math.max(...ds)<=0)continue;if(E.cut&&E.tief>0&&Math.min(...ds)>E.tief)continue;/* mod:schnitt2 hinter der Sichttiefe nicht anklickbar */const us=P.map(U);if(Math.max(...us)-Math.min(...us)<.02)continue;
  out.push({id:w.id,d:Math.min(...ds),u0:Math.min(...us),u1:Math.max(...us),z0,z1,wall:w})}
 for(const i of D.items)if(i.t==='p'&&i.dach)out.push({id:'DACH',d:i.d,pts:i.pts});
 const L0=C.M.levels[0];
 for(const K of C.M.kamine||[]){const q=C.kRect(K),ds=q.map(Dp);if(E.cut&&Math.max(...ds)<=0)continue;const us=q.map(U),ok=C.kOK(K);let zl=ok-1;try{const r=C.kaminReq(K,C.roofGeo());if(r)zl=r.zl-.05}catch(_){}
  const cut=E.cut&&Math.min(...ds)<0;out.push({id:K.id,d:cut?-1:-50,u0:Math.min(...us),u1:Math.max(...us),z0:cut?L0.z:zl,z1:ok})}
 const LV=C.M.levels,li=id=>LV.findIndex(l=>l.id===id);
 for(const f of C.M.forms||[]){if(!f.art||!f.poly||f.poly.length<3)continue;const ds=f.poly.map(Dp);if(E.cut&&Math.max(...ds)<=0)continue;let a=li(f.lv),b=f.lv1?li(f.lv1):a;if(a<0)continue;if(b<0)b=a;if(b<a)[a,b]=[b,a];
  const z0=LV[a].z+(f.z0||0),z1=f.lv1?LV[b].z+LV[b].h:z0+(f.h||1),cut=E.cut&&Math.min(...ds)<0;let u0,u1;if(cut){const iv=ivCut(f.poly,U,Dp);if(!iv)continue;[u0,u1]=iv}else{const us=f.poly.map(U);u0=Math.min(...us);u1=Math.max(...us)}
  out.push({id:f.id,d:cut?-1.5:Math.min(...ds)-.01,u0,u1,z0,z1})}
 return weitere(D,out).sort((a,b)=>b.d-a.d)}
C.ansichtTreffer=hits;// mod:schnittmass
// Alles andere Gezeichnete (Christian 25.12.2026: «dass ich hier alles anwählen kann, also z.B. auch die Brüstung und das Dachwasser»).
// Die zeichnenden Erweiterungen schreiben die Id des Bauteils an ihre Teile: bid (teil 'bru' = Brüstung für sich), gl, fz, reihe, tb, eao, eab.
const idVon=i=>[i.bid,i.gl,i.fz,i.reihe,i.tb,i.eao&&i.eao.id,i.eab&&i.eab.id].find(x=>typeof x==='string'&&C.findAny(x));
const eckig=i=>i.pts||i.poly||(i.z0!==undefined&&i.u0!==undefined?[[i.u0,i.z0],[i.u1,i.z0],[i.u1,i.z1],[i.u0,i.z1]]:null);
function huelle(P){const Q=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=L=>{const r=[];for(const q of L){while(r.length>1&&cr(r[r.length-2],r[r.length-1],q)<=1e-12)r.pop();r.push(q)}r.pop();return r};return h(Q).concat(h(Q.reverse()))}
function weitere(D,out){const E=D.E,G=new Map(),W=out.filter(h=>h.wall&&h.d>=0);
 // Fassade: liegt die Fläche überall hinter Wänden, ist sie nicht zu sehen und nicht anwählbar
 const hinten=(P,d)=>{if(E.cut)return false;const V=W.filter(w=>w.d<d-.3);if(!V.length)return false;const us=P.map(q=>q[0]),zs=P.map(q=>q[1]),a=Math.min(...us),b=Math.max(...us),c=Math.min(...zs),e=Math.max(...zs);
  for(const u of [.1,.5,.9]){const x=a+(b-a)*u,Q=V.filter(w=>w.u0<=x&&w.u1>=x);if(!Q.length)return false;const z0=Math.min(...Q.map(w=>w.z0))/* darunter Sockel und Boden */;
   for(let k=1;k<10;k++){const z=c+(e-c)*k/10;if(z>z0&&!Q.some(w=>w.z0-.01<=z&&w.z1+.01>=z))return false}}return true};
 const nimm=(i,d)=>{const id=idVon(i),P=id&&eckig(i);if(!P||P.length<2||P.some(q=>!isFinite(q[0]+q[1])))return;const teil=i.teil||null;
  if(i.bid){if(P.length>2&&!hinten(P,d))out.push({id,teil,d,pts:P,x:1});return}// Brüstung, Rohr, Stütze: jede Fläche genau
  const g=G.get(id)||{id,d:1e9,P:[]};g.d=Math.min(g.d,d);for(const q of P)g.P.push(q);G.set(id,g)};// Geländer, Möbel, Storen: Umriss über alle Teile
 for(const i of D.items)if(i.d!==undefined)nimm(i,i.d);if(E.cut)for(const c of D.cuts||[])nimm(c,-1.2);
 for(const g of G.values()){const pts=huelle(g.P);if(pts.length<3)continue;
  if(!E.cut){const us=pts.map(q=>q[0]),zs=pts.map(q=>q[1]),a=Math.min(...us),b=Math.max(...us),c=Math.min(...zs),e=Math.max(...zs);
   if(W.some(w=>w.d<g.d-.3&&w.u0<=a+.01&&w.u1>=b-.01&&w.z0<=c+.2&&w.z1>=e-.01))continue}// ganz hinter einer Wand: nicht zu sehen
  out.push({id:g.id,d:g.d,pts,x:1})}
 if(C.gelBand)for(const pts of C.gelBand(D))out.push({id:'TERR:',d:E.cut?1e6:-40,pts,x:1});
 return out}
C.XK.push({k:'terrain',pre:'TERR:',name:'Terrain'});
H.props.push((el,id)=>id==='TERR:'?'<p class="ttl">Terrain</p><p class="sub">Das Terrain kommt aus dem Geländemodell der Situation. Höhenpunkte dort setzen oder verschieben, alle Fassaden und Schnitte ziehen mit.</p>':'');
H.keys.unshift((e,k)=>{if((k==='delete'||k==='backspace')&&C.sel==='TERR:'&&!/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement||{}).tagName)){C.say('Das Terrain kommt aus der Situation und wird hier nicht gelöscht.');return true}return false});
// gewählt: bei der Terrasse entweder nur die Brüstung (C.selTeil) oder die Terrasse
const gewaehlt=h=>h.id===C.sel&&(!/^GT/.test(h.id)||(h.teil==='bru')===(C.selTeil==='bru')||C.selTeil!=='bru'&&!LH.some(x=>x.id===h.id&&!x.teil));

/* ---------- Zeichnen (Fassade/Schnitt) ---------- */
let DRAG=null,LASTD=null;
const RC=(u0,u1,z0,z1)=>{const a=C.W2S([u0,z1]),b=C.W2S([u1,z0]);return `x="${Math.min(a[0],b[0]).toFixed(1)}" y="${Math.min(a[1],b[1]).toFixed(1)}" width="${Math.abs(b[0]-a[0]).toFixed(1)}" height="${Math.abs(b[1]-a[1]).toFixed(1)}"`};
const PTS=pts=>pts.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
// Masslinie in der Ansicht (u,z), waagrecht oder senkrecht, Text in cm/m
function dimE(a,b,txt){const A=C.W2S(a),B=C.W2S(b),L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<2)return '';const ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,t=5;
 const tick=P=>`<line x1="${(P[0]-t*(ux+uy)*.7).toFixed(1)}" y1="${(P[1]-t*(uy-ux)*.7).toFixed(1)}" x2="${(P[0]+t*(ux+uy)*.7).toFixed(1)}" y2="${(P[1]+t*(uy-ux)*.7).toFixed(1)}"/>`;
 const m=[(A[0]+B[0])/2,(A[1]+B[1])/2],vert=Math.abs(ux)<.5,tx=vert?`x="${(m[0]-5).toFixed(1)}" y="${m[1].toFixed(1)}" transform="rotate(-90 ${(m[0]-5).toFixed(1)} ${m[1].toFixed(1)})"`:`x="${m[0].toFixed(1)}" y="${(m[1]-5).toFixed(1)}"`;
 return `<g stroke="${BL}" stroke-width="1"><line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}"/>${tick(A)}${tick(B)}</g><text ${tx} text-anchor="middle" font-size="12" font-family="${C.FONT}" fill="${BL}" paint-order="stroke" stroke="#fff" stroke-width="3">${txt}</text>`}
const mtx=v=>v<1?String(Math.round(v*100)):f2(v);// unter 1 m in cm, sonst m (SIA 400)
// Öffnung: Lage u(t) in der Ansicht und Masse zur Wandkante/Nachbarfenster und Brüstung
function openFrame(o,E){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;C.joints();const I=C.infC.get(w.id);if(!I)return null;const {U}=geo(E),n=I.ly.length,ut=t=>U(C.pt(I,t,I.d[n])),k=dot(I.u,E.u);return{w,I,ut,kf:k,lv:C.lvOf(w.lv)}}
function openDims(o,D){const F=openFrame(o,D.E);if(!F||Math.abs(F.kf)<.2)return '';const Q=C.oDist(o);if(!Q)return '';const z0=F.lv.z,zs=z0+(o.sill||0),zt=zs+o.h,zd=zt+.3;let s='';
 const seg=(t0,t1)=>{if(t1-t0<.005)return;const a=F.ut(t0),b=F.ut(t1);s+=`<g pointer-events="none" data-bbm="h">${dimE([Math.min(a,b),zd],[Math.max(a,b),zd],mtx(t1-t0))}</g>`};
 seg(Q.left,Q.lo);seg(Q.hi,Q.right);
 const ua=Math.min(F.ut(Q.lo),F.ut(Q.hi))-.3;if((o.sill||0)>.005)s+=`<g pointer-events="none" data-bbm="v">${dimE([ua,z0],[ua,zs],mtx(o.sill))}</g>`;
 s+=`<g pointer-events="none" data-bbm="o">${dimE([ua-.35,zs],[ua-.35,zt],mtx(o.h))}</g>`;return s}
// Trefferflächen zuerst (unter den Zeichnungen anderer Erweiterungen, deren Bedienelemente bleiben anklickbar),
// Hervorhebung, Masse und Griffe zuletzt (oben)
let LH=[];
H.elevDraw.unshift(D=>{LH=[];if(!isElev()||!D||!D.E)return '';try{LH=hits(D)}catch(e){return ''}LASTD=D;
 return `<g data-hit="1" class="grip" data-bhit="1">`+LH.map(h=>h.pts?`<polygon data-id="${h.id}"${h.teil==='bru'?' data-terrbru="1"':''} points="${PTS(h.pts)}" fill="transparent" stroke="none" style="cursor:pointer"/>`:`<rect data-id="${h.id}" ${RC(h.u0,h.u1,h.z0,h.z1)} fill="transparent" stroke="none" style="cursor:${h.wall?'pointer':'move'}"/>`).join('')+'</g>'});
H.elevDraw.push(D=>{if(!isElev()||!D||!D.E||!LH.length)return '';const L=LH;
 const sel=C.sel,on=h=>gewaehlt(h)||C.hl.has(h.id);let o=`<g data-hit="1" class="grip">`;
 // Hervorhebung
 const seen=new Set();for(const h of L){if(!on(h)||!h.x&&seen.has(h.id+h.d))continue;if(!h.x)seen.add(h.id+h.d);
  o+=h.pts?`<polygon points="${PTS(h.pts)}" fill="${BL}" fill-opacity=".10" stroke="${BL}" stroke-width="2" pointer-events="none"/>`:`<rect ${RC(h.u0,h.u1,h.z0,h.z1)} fill="${BL}" fill-opacity=".10" stroke="${BL}" stroke-width="2" pointer-events="none"/>`}
 const el=sel&&C.findAny(sel),k=sel&&C.kindOf(sel);
 if(el&&k==='open'){const h=L.find(x=>x.id===sel&&!x.wall&&!x.x);if(h){o+=openDims(el,D);
   for(const [c,u,z] of [['ul',h.u0,h.z0],['ur',h.u1,h.z0],['ol',h.u0,h.z1],['or',h.u1,h.z1]]){const s=C.W2S([u,z]);o+=`<rect data-bgrip="${c}" x="${(s[0]-5).toFixed(1)}" y="${(s[1]-5).toFixed(1)}" width="10" height="10" fill="#fff" stroke="${BL}" stroke-width="1.5" style="cursor:${c==='ul'||c==='or'?'nesw':'nwse'}-resize"/>`}}}
 if(el&&k==='wall'){const h=L.find(x=>x.id===sel);if(h){const s=C.W2S([(h.u0+h.u1)/2,h.z1]);o+=`<rect data-bgrip="top" x="${(s[0]-6).toFixed(1)}" y="${(s[1]-6).toFixed(1)}" width="12" height="12" fill="#fff" stroke="${BL}" stroke-width="1.5" style="cursor:ns-resize"><title>${C.wandTief(el)?'Ziehen: Wandhöhe':'Ziehen: Geschosshöhe'}</title></rect>`}}
 if(DRAG&&DRAG.buf!=null){const h=L.find(x=>x.id===DRAG.id&&!x.pts)||{u1:DRAG.p0[0],z1:DRAG.p0[1]},q=C.W2S([h.u1,h.z1]);// über dem Bauteil rechts, ausserhalb der Masslinien
  o+=`<text data-bbtip="1" x="${(q[0]+12).toFixed(1)}" y="${(q[1]-34).toFixed(1)}" font-size="12" font-family="${C.FONT}" fill="${BL}" paint-order="stroke" stroke="#fff" stroke-width="3" pointer-events="none">${DRAG.buf?'Verschiebung '+C.esc(DRAG.buf)+' m · Enter':'Zahl tippen = genau (m)'}</text>`}
 return o+'</g>'});

// Schichtgrenzen im Schnitt: die eigene Wand (fu) und die Wände der Geschosse darunter und darüber (tu)
function flaechen(w,E){const {U,Dp}=geo(E),li=C.M.levels.findIndex(l=>l.id===w.lv),nb=new Set([li-1,li+1].filter(i=>i>=0&&i<C.M.levels.length).map(i=>C.M.levels[i].id));
 const grenzen=x=>{const o=[];try{C.wallPieces(x,(i,P)=>{const ds=P.map(Dp);if(!(Math.min(...ds)<0&&Math.max(...ds)>0))return;const iv=ivCut(P,U,Dp);if(iv)o.push(iv[0],iv[1])},{ganz:true})}catch(_){}return o};
 const fu=grenzen(w),tu=[];for(const x of C.M.walls)if(nb.has(x.lv)&&!x.ab)tu.push(...grenzen(x));return{fu,tu}}
H.elevDraw.push(D=>{if(!DRAG||DRAG.k!=='wall'||DRAG.fangU==null||!DRAG.moved)return'';const a=C.W2S([DRAG.fangU,(D.zTop||8)+.5]),b=C.W2S([DRAG.fangU,-1]);
 return `<line data-wandfang="1" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${BL}" stroke-width="1" stroke-dasharray="6 4" pointer-events="none"/>`});
/* ---------- Ziehen (Fassade/Schnitt) ---------- */
function snapModel(){return C.lastSnap}
function cancelDrag(){if(!DRAG)return;const d=DRAG;DRAG=null;tip(null);if(d.moved){C.setModel(JSON.parse(snapModel()));C.sel=d.id}if(d.is3){C.ctl.enabled=true}C.refresh();C.say('Abgebrochen.')}
function startElev(e,p,id,grip){const el=C.findAny(id);if(!el)return false;const k=C.kindOf(id),E=LASTD?LASTD.E:C.elevSetup();
 const d={id,k,el,E,grip,p0:[...p],x0:e.clientX,y0:e.clientY,moved:false,buf:null,o0:JSON.parse(JSON.stringify(el))};
 if(k==='open'){const F=openFrame(el,E);if(!F)return false;Object.assign(d,F)}
 else if(k==='wall'){const I=C.infC.get(el.id);if(!I)return false;d.I=I;d.kn=dot(I.n,E.u);if(grip==='top'&&C.wandTief(el)){d.wh=el.h}else if(grip==='top'){const lv=C.lvOf(el.lv);d.lv=lv;d.h0=lv.h;d.zs=C.M.levels.map(l=>[l,l.z])}else if(Math.abs(d.kn)>.5){d.wd=C.wallDragStart(el,el.a,false);if(E.cut)Object.assign(d,flaechen(el,E))}}
 else if(id[0]==='K'&&C.M.kamine&&C.M.kamine.includes(el)){d.km=[el.x,el.y]}
 else if(el.poly&&el.art){d.poly=el.poly.map(q=>[...q])}
 else if(k==='terrasse'&&C.selTeil==='bru'){const t=C.huelle.terr(el.lv).find(t=>t.hi.id===el.lv);if(!t)return true;d.hp=t.zp-t.ok}
 else if(k==='stuetzen'&&el.p||k==='fallrohr'&&C.huelle.rohrZu)d.pp=[...el.p];
 else return true;/* anwählbar, hier nicht verschiebbar */
 DRAG=d;try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
// Verschiebung anwenden: du/dz in m (Ansicht), ax = gesperrte Achse ('h'/'v'/null)
function applyElev(d,du,dz,e,ax){const s=STEP(e),el=d.el;
 if(d.k==='open'){const o=el;if(d.grip){// Ecken: ul/ur unten, ol/or oben; die gezogene Kante folgt der Maus, die Gegenkante bleibt
   const right=d.grip[1]==='r',top=d.grip[0]==='o';
   if(Math.abs(d.kf)>.2){const w=snapV(d.o0.w+(right?du:-du),s);if(w>=.3){const t=d.o0.t+(right?1:-1)*(w-d.o0.w)/2/d.kf;const f=C.fitOpening(d.w,t,w,o);if(!f.err&&Math.abs(f.t-t)<1e-6){o.w=r4(w);o.t=r4(t);o.tpl='frei'}}}
   if(top){const h=snapV(d.o0.h+dz,s);if(h>=.2&&(o.sill||0)+h<=d.lv.h){o.h=r4(h);o.tpl='frei'}}
   else if(o.kind==='fenster'||o.art==='nische'||o.art==='durchbruch'){const top0=(d.o0.sill||0)+d.o0.h,si=Math.max(0,snapV((d.o0.sill||0)+dz,s));if(top0-si>=.2){o.sill=r4(si);o.h=r4(top0-si);o.tpl='frei'}}
   return}
  if(ax!=='v'&&Math.abs(d.kf)>.2){const Q=C.oDist(o)||{left:0};let t=d.o0.t+du/d.kf;t=Q.left+snapV(t-o.w/2-Q.left,s)+o.w/2;const f=C.fitOpening(d.w,t,o.w,o);if(f.t!==undefined&&!f.err)o.t=r4(f.t)}
  if(ax!=='h'&&(o.kind==='fenster'||o.art==='nische'||o.art==='durchbruch')){const si=Math.max(0,snapV((d.o0.sill||0)+dz,s));if(si+o.h<=d.lv.h)o.sill=r4(si)}
  return}
 if(d.k==='wall'){if(d.wh){const v=C.wandhoehe.licht(el);el.h=r4(Math.max(.1,Math.min(v-.01,snapV(d.wh+dz,s))));return}/* mod:wandhoehe */if(d.lv){const h=Math.max(2,Math.min(6,snapV(d.h0+dz,s))),dd=h-d.h0;d.lv.h=r4(h);d.zs.forEach(([l,z])=>{if(z>d.lv.z+1e-6)l.z=r4(z+dd)});return}
  if(d.wd){C.refitRooms=true;let off=snapV(du*d.kn,s);d.fangU=null;
   // Fang: eine Schichtgrenze der Wand rastet auf eine Schichtgrenze der Wand darunter/darüber ein (Christian 24.12.2026: «die Linie greifen und auf den Eckpunkt schieben, dass das exakt stimmt»)
   if(d.fu&&d.fu.length&&d.tu&&d.tu.length&&!(e&&e.exact)){const px=Math.abs(C.W2S([1,0])[0]-C.W2S([0,0])[0])||100,tol=Math.min(.015,Math.max(.004,8/px))/* Fang nur auf die letzten Zentimeter, ein bewusster Versatz bleibt */;let b=null;
    for(const f of d.fu)for(const t of d.tu){const x=t-f;if(Math.abs(x-du)<tol&&(!b||Math.abs(x-du)<Math.abs(b.x-du)))b={x,t}}
    if(b){off=r4(b.x/d.kn);d.fangU=b.t}}
   C.wallDragMove(d.wd,off);C.joints()}return}
 if(d.km){const m=snapV(du,s);el.x=r4(d.km[0]+d.E.u[0]*m);el.y=r4(d.km[1]+d.E.u[1]*m);return}
 if(d.hp!==undefined){el.hp=Math.max(.05,Math.min(2.5,Math.round(snapV(d.hp+dz,e&&e.shiftKey?.01:.05)*100)/100));return}// Brüstung: Höhe über OK Belag (mod:handauto)
 if(d.pp){const m=snapV(du,s),q=[r4(d.pp[0]+d.E.u[0]*m),r4(d.pp[1]+d.E.u[1]*m)];if(d.k==='fallrohr')C.huelle.rohrZu(el,q,true);else el.p=q;return}
 if(d.poly){const m=snapV(du,s);el.poly=d.poly.map(q=>[r4(q[0]+d.E.u[0]*m),r4(q[1]+d.E.u[1]*m)]);return}}
function axisOf(d,e){const dx=Math.abs(e.clientX-d.x0),dy=Math.abs(e.clientY-d.y0);return dx<6&&dy>=6?'v':dy<6&&dx>=6?'h':null}
function doneMsg(d){const el=d.el;if(d.k==='open')return C.on(el)+': Lage '+f2(el.t-el.w/2)+' m ab Wandanfang, Brüstung '+mtx(el.sill||0)+', '+Math.round(el.w*100)+'/'+Math.round(el.h*100)+' cm. Ctrl+Z holt zurück.';
 if(d.wh)return 'Wandhöhe '+f2(el.h)+' m ab fertig Boden. Ctrl+Z holt zurück.';if(d.lv)return d.lv.name+': Geschosshöhe '+f2(d.lv.h)+' m (alle Wände des Geschosses). Ctrl+Z holt zurück.';if(d.hp!==undefined)return 'Brüstung '+f2(el.hp)+' m über Belag. Ctrl+Z holt zurück.';return 'Verschoben. Ctrl+Z holt zurück.'}
function finish(d){DRAG=null;tip(null);if(d.is3)C.ctl.enabled=true;if(d.moved&&d.k==='fallrohr'&&Math.hypot(d.el.p[0]-d.pp[0],d.el.p[1]-d.pp[1])<.03){Object.assign(d.el,d.o0);C.refresh();C.say('Das Fallrohr steht an einer anderen Fassade oder schon an der Ecke. Dort oder im Grundriss ziehen.')}else if(d.moved){C.commit();C.say(doneMsg(d))}else C.losgelassen()}

let PDES=null,LASTCLICK={t:0,id:null,x:0,y:0},PQ=null;
H.down.push((e,p)=>{if(!isElev()||C.tool!=='sel')return false;PDES=null;
 if(e.button!==0)return false;if(DRAG)return true;
 const t=e.target;const g=t.closest&&t.closest('[data-bgrip]');
 if(g&&C.sel){LASTCLICK={t:0};return startElev(e,p,C.sel,g.dataset.bgrip)}
 const hit=t.closest&&t.closest('[data-bhit] [data-id]');
 if(!hit){if(C.sel&&!(t.closest&&t.closest('[data-ed],[data-ek]')))PDES={x:e.clientX,y:e.clientY};return false}
 const id=hit.dataset.id;if(e.shiftKey){if(C.sel&&!C.hl.size)C.hl.add(C.sel);C.hl.has(id)?C.hl.delete(id):C.hl.add(id);C.sel=null;C.refresh();return true}
 const now=Date.now(),dbl=LASTCLICK.id===id&&now-LASTCLICK.t<450&&Math.hypot(e.clientX-LASTCLICK.x,e.clientY-LASTCLICK.y)<6;LASTCLICK={t:dbl?0:now,id,x:e.clientX,y:e.clientY};
 if(id!==C.sel){const el=C.findAny(id);const lv=el&&(el.lv||(el.wall&&(C.M.walls.find(w=>w.id===el.wall)||{}).lv));if(lv&&C.M.levels.some(l=>l.id===lv))C.M.cur=lv;C.select(id)}
 PQ=dbl&&C.kindOf(id)==='open'?{id,x:e.clientX,y:e.clientY}:null;
 if(id==='DACH')return true;startElev(e,p,id,null);return true});
H.move.push((e,p)=>{if(!DRAG||DRAG.is3||!isElev())return false;const d=DRAG;if(!d.moved&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<4)return true;
 if(!d.moved){d.moved=true;d.buf='';PQ=null}Object.assign(d.el,JSON.parse(JSON.stringify(d.o0)));if(d.wd)C.wallDragMove(d.wd,0);
 d.lastE={shiftKey:e.shiftKey};d.ax=d.grip?null:axisOf(d,e);d.du=p[0]-d.p0[0];d.dz=p[1]-d.p0[1];applyElev(d,d.du,d.dz,e,d.ax);C.renderPlan();return true});
H.up.push((e,p)=>{if(PDES&&e.button===0){const q=PDES;PDES=null;if(Math.hypot(e.clientX-q.x,e.clientY-q.y)<4&&isElev()){C.select(null);return false}}
 if(!DRAG||DRAG.is3)return false;const d=DRAG;finish(d);if(PQ&&!d.moved){const q=PQ;PQ=null;const o=C.M.open.find(x=>x.id===q.id);if(o&&C.fmQuick)setTimeout(()=>C.fmQuick(o,[q.x,q.y]),0)}return true});

/* ---------- Überfahren: Bauteil unter der Maus zeigen ---------- */
// Legt nur die vorhandene Trefferfläche als Umriss über die Zeichnung, es wird nichts neu gezeichnet oder gerechnet.
let UEB=null;const uebZu=()=>{UEB=null;const g=document.getElementById('bbov');if(g)g.remove();const t=document.getElementById('bbovt');if(t)t.style.display='none'};
const nameH=h=>h.teil==='bru'?'Brüstung':C.nameVon?C.nameVon(h.id):h.id;
const formen=(id,teil)=>{let L=LH.filter(h=>h.id===id&&(h.teil||null)===teil);const w=L.filter(h=>!h.x);if(w.length)L=w;return L.map(h=>h.pts?`<polygon points="${PTS(h.pts)}"/>`:`<rect ${RC(h.u0,h.u1,h.z0,h.z1)}/>`).join('')};
C.svg.addEventListener('pointermove',e=>{if(!isElev()||C.blatt||C.tool!=='sel'||e.buttons||DRAG||C.tab5&&C.tab5.PRE){if(UEB)uebZu();return}
 const t=e.target.closest&&e.target.closest('[data-bhit] [data-id]');if(!t){if(UEB)uebZu();return}
 const id=t.dataset.id,teil=t.dataset.terrbru?'bru':null,key=id+'|'+(teil||'');let tg=document.getElementById('bbovt');
 if(UEB!==key||!document.getElementById('bbov')){uebZu();UEB=key;const s2=t.closest('[data-s2hit]');// Decken, Bodenplatte, Dach im Schnitt (mod:schnitt2)
  const s=s2?[...s2.querySelectorAll('[data-id]')].filter(q=>q.dataset.id===id).map(q=>{const c=q.cloneNode(false);for(const a of ['data-id','fill','stroke','style'])c.removeAttribute(a);return c.outerHTML}).join(''):formen(id,teil);
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id='bbov';for(const [k,v] of [['class','grip'],['data-hit','1'],['data-ueb',id],['pointer-events','none'],['fill',BL],['fill-opacity','.07'],['stroke',BL],['stroke-width','1.5']])g.setAttribute(k,v);g.innerHTML=s;C.svg.appendChild(g);
  if(!tg){tg=document.createElement('div');tg.id='bbovt';tg.style.cssText='position:fixed;z-index:59;pointer-events:none;background:#fff;border:1px solid #c9d6e6;color:#0b3d75;border-radius:4px;padding:1px 6px;font:12px/1.35 system-ui,sans-serif;white-space:nowrap';document.body.appendChild(tg)}
  tg.textContent=nameH({id,teil});tg.style.display='block'}
 tg.style.left=(e.clientX+16)+'px';tg.style.top=(e.clientY+18)+'px'});
C.svg.addEventListener('pointerleave',uebZu);C.svg.addEventListener('pointerdown',uebZu,true);
window.addEventListener('keydown',e=>{if(e.key==='Tab')uebZu()},true);
// Tab: Brüstung und Terrasse einzeln durchschalten, Umriss aus den Trefferflächen
(H.unterMaus=H.unterMaus||[]).push((L,{cx,cy})=>{if(!isElev())return;const A=[],seen=new Set();
 for(const e of document.elementsFromPoint(cx,cy)){const g=e.closest&&e.closest('[data-bhit] [data-id]');if(!g||!/^GT/.test(g.dataset.id))continue;const id=g.dataset.id,teil=g.dataset.terrbru?'bru':null;if(seen.has(id+teil))continue;seen.add(id+teil);
  A.push({id,teil,name:teil?'Brüstung':nameH({id}),umriss:()=>`<g fill="${BL}" fill-opacity=".1" stroke="${BL}" stroke-width="2" stroke-dasharray="6 4">${formen(id,teil)}</g>`})}
 if(!A.length)return;for(let j=L.length-1;j>=0;j--)if(/^GT/.test(L[j].id))L.splice(j,1);L.unshift(...A.filter(a=>a.teil));L.push(...A.filter(a=>!a.teil))});

/* ---------- Zahl tippen während des Ziehens ---------- */
window.addEventListener('keydown',e=>{if(!DRAG)return;const d=DRAG,k=e.key;
 if(k==='Escape'){e.preventDefault();e.stopPropagation();cancelDrag();return}
 if(!d.moved)return;
 if(/^[0-9.,\-]$/.test(k)){d.buf=(d.buf||'')+(k===','?'.':k);e.preventDefault();e.stopPropagation();showBuf(d);return}
 if(k==='Backspace'){d.buf=(d.buf||'').slice(0,-1);e.preventDefault();e.stopPropagation();showBuf(d);return}
 if(k==='Enter'){e.preventDefault();e.stopPropagation();const v=parseFloat(d.buf);if(isNaN(v)){finish(d);return}typed(d,v);finish(d)}},true);
function showBuf(d){if(d.is3)tip(d,d.tx,d.ty);else C.renderPlan()}
// getippter Wert = Verschiebung in m in der Richtung, in die gezogen wurde (Hauptachse)
function typed(d,v){if(d.is3){const ax=d.ax3||'h',sg=Math.sign(ax==='h'?d.du:d.dz)||1;restore(d);apply3(d,ax==='h'?v*sg:0,ax==='v'?v*sg:0,{exact:true},ax);return}
 const ax=d.grip?(Math.abs(d.dz)>Math.abs(d.du)?'v':'h'):d.ax||(Math.abs(d.dz)*C.pv.s>Math.abs(d.du)*C.pv.s?'v':'h');const sg=Math.sign(ax==='h'?d.du:d.dz)||1;
 Object.assign(d.el,JSON.parse(JSON.stringify(d.o0)));if(d.wd)C.wallDragMove(d.wd,0);applyElev(d,ax==='h'?v*sg:0,ax==='v'?v*sg:0,{exact:true},ax)}

/* ---------- 3D ---------- */
const TIP=document.createElement('div');TIP.id='bbTip';TIP.style.cssText='position:fixed;z-index:1800;display:none;background:#fff;border:1.5px solid #0a84ff;border-radius:8px;padding:4px 8px;font:12px system-ui,sans-serif;color:#0a2540;pointer-events:none;box-shadow:0 6px 18px rgba(10,132,255,.2)';
document.addEventListener('DOMContentLoaded',()=>document.body.appendChild(TIP));if(document.body)document.body.appendChild(TIP);
function tip(d,x,y){if(!d){TIP.style.display='none';return}const v=d.ax3==='v'?d.dz:d.du;TIP.innerHTML=(d.buf?`Verschiebung: <b>${d.buf}</b> m · Enter`:`${d.ax3==='v'?'Brüstung':'Verschiebung'}: <b>${f2(v||0)}</b> m`)+'<br><small style="color:#6b7280">Zahl tippen = genau · Esc bricht ab</small>';TIP.style.left=(x+16)+'px';TIP.style.top=(y+16)+'px';TIP.style.display='block'}
function ray(e){const T=C.THREE,el=C.renderer.domElement,r=el.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),C.cam);return rc}
function pickId(e){const rc=ray(e),h=rc.intersectObjects(C.pick||[])[0];if(!h||!h.object.userData.ids)return null;return{id:h.object.userData.ids[h.faceIndex],h}}
function planeHit(d,e){const rc=ray(e),P=new C.THREE.Vector3();return rc.ray.intersectPlane(d.plane,P)?P:null}
function restore(d){Object.assign(d.el,JSON.parse(JSON.stringify(d.o0)));if(d.wd)C.wallDragMove(d.wd,0)}
function apply3(d,du,dz,e,ax){const s=STEP(e),el=d.el;
 if(d.k==='open'){const o=el;if(ax!=='v'){const Q=C.oDist(o)||{left:0};let t=d.o0.t+du;t=Q.left+snapV(t-o.w/2-Q.left,s)+o.w/2;const f=C.fitOpening(d.w,t,o.w,o);if(f.t!==undefined&&!f.err)o.t=r4(f.t)}
  if(ax!=='h'&&(o.kind==='fenster'||o.art==='nische'||o.art==='durchbruch')){const si=Math.max(0,snapV((d.o0.sill||0)+dz,s));if(si+o.h<=d.lv.h)o.sill=r4(si)}return}
 if(d.k==='wall'){C.refitRooms=true;C.wallDragMove(d.wd,snapV(du,s));C.joints();return}
 if(d.km){el.x=r4(d.km[0]+snapV(du*d.dir[0],s));el.y=r4(d.km[1]+snapV(du*d.dir[1],s))}}
// Glas anklickbar: Klick auf die Scheibe wählt das Fenster statt den Raum dahinter
H.build3.push((m,{pick})=>{if(!pick)return;m.children.forEach(o=>{if(o.isMesh&&o.userData.ids&&!pick.includes(o))pick.push(o)})});
let RAF=0;function rebuild3(){if(RAF)return;RAF=requestAnimationFrame(()=>{RAF=0;C.joints();C.build3();if(C.applyClip)C.applyClip();if(C.viewMode==='beide')C.renderPlan()})}
function start3(e){if(!is3()||e.button!==0||e.shiftKey||!C.sel||DRAG)return;let r;try{r=pickId(e)}catch(_){return}if(!r||r.id!==C.sel)return;
 const id=r.id,k=C.kindOf(id),el=C.findAny(id),T=C.THREE;if(!el)return;const P0=r.h.point.clone();
 const d={id,k,el,is3:true,x0:e.clientX,y0:e.clientY,moved:false,buf:null,o0:JSON.parse(JSON.stringify(el)),du:0,dz:0};
 if(k==='open'){const w=C.M.walls.find(x=>x.id===el.wall);if(!w)return;C.joints();const I=C.infC.get(w.id);Object.assign(d,{w,I,lv:C.lvOf(w.lv)});d.plane=new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(I.n[0],0,-I.n[1]),P0);d.axis=I.u}
 else if(k==='wall'){C.joints();const I=C.infC.get(el.id);d.I=I;d.wd=C.wallDragStart(el,el.a,false);d.plane=new T.Plane(new T.Vector3(0,1,0),-P0.y);d.axis=I.n}
 else if(C.M.kamine&&C.M.kamine.includes(el)){d.km=[el.x,el.y];d.plane=new T.Plane(new T.Vector3(0,1,0),-P0.y);d.axis=null}
 else return;
 d.q0=[P0.x,-P0.z];d.z0=P0.y;DRAG=d;C.ctl.enabled=false;e.stopPropagation();e.preventDefault();try{C.renderer.domElement.setPointerCapture(e.pointerId)}catch(_){}}
function move3(e){const d=DRAG;if(!d||!d.is3)return;if(!d.moved&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<4)return;const P=planeHit(d,e);if(!P)return;
 if(!d.moved){d.moved=true;d.buf=''}const q=[P.x,-P.z],m=sub(q,d.q0);restore(d);
 if(d.k==='open'){d.du=dot(m,d.axis);d.dz=P.y-d.z0;const sx=Math.abs(e.clientX-d.x0),sy=Math.abs(e.clientY-d.y0);d.ax3=sy>=6&&sx<6?'v':sx>=6&&sy<6?'h':(Math.abs(d.dz)>Math.abs(d.du)?'v':'h');apply3(d,d.du,d.dz,e,(sx<6||sy<6)?d.ax3:null)}
 else if(d.k==='wall'){d.du=dot(m,d.axis);d.ax3='h';apply3(d,d.du,0,e,'h')}
 else{const L=Math.hypot(m[0],m[1]);d.dir=L>1e-9?[m[0]/L,m[1]/L]:[1,0];d.du=L;d.ax3='h';apply3(d,L,0,e,'h')}
 d.tx=e.clientX;d.ty=e.clientY;tip(d,e.clientX,e.clientY);rebuild3()}
function up3(e){const d=DRAG;if(!d||!d.is3)return;try{C.renderer.domElement.releasePointerCapture(e.pointerId)}catch(_){}if(d.buf){const v=parseFloat(d.buf);if(!isNaN(v))typed(d,v)}finish(d)}
function hook3(){const el=C.renderer&&C.renderer.domElement,host=el&&el.parentNode;if(!host||host.__bb)return;host.__bb=1;
 host.addEventListener('pointerdown',start3,{capture:true});window.addEventListener('pointermove',move3,true);window.addEventListener('pointerup',up3,true);
 el.addEventListener('dblclick',e=>{if(!is3())return;let r;try{r=pickId(e)}catch(_){return}if(!r)return;const o=C.M.open.find(x=>x.id===r.id);if(o&&C.fmQuick){if(C.sel!==o.id)C.select(o.id);C.fmQuick(o,[e.clientX,e.clientY])}})}
H.start.push(hook3);hook3();

/* ---------- Hinweis im Eigenschaftenfeld ---------- */
H.propsAdd.push((el,id)=>{if(!id)return '';if(isElev())return C.kindOf(id)==='open'?'<p class="sub">Fassade/Schnitt: ziehen = Lage und Brüstung, Ecken = Grösse, Doppelklick = Masse. Shift = 1-cm-Fang.</p>':C.kindOf(id)==='wall'?'<p class="sub">Fassade/Schnitt: quer gesehene Wand waagrecht ziehen, Griff oben = Geschosshöhe.</p>':'';
 if(is3()&&['open','wall'].includes(C.kindOf(id)))return '<p class="sub">3D: gewähltes Bauteil ziehen verschiebt es, Zahl tippen + Enter = genau in m.</p>';return ''});
C.bearbeiten={hits,get DRAG(){return DRAG}};
