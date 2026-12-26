// mod:schnittmass – Bleibende Masse in Schnitt und Fassade («Vermassen»)
// Christian 26.12.2026: «Vermessen sollte auch gehen im Schnitt.»
//  · Gleich wie im Grundriss: Punkte anklicken, Enter oder Doppelklick, dann die Lage der Masslinie klicken.
//    Zwei Punkte schräg zueinander: Maus darunter/darüber = waagrecht, daneben = senkrecht, dazwischen = schräg von Punkt zu Punkt.
//  · Element SM…: {v:'s:A'|'a:sued', e:[ux,uy], pts:[[s,z]…], r:[[Bezug u,Bezug z]…], g:[1|0…], dir, base}. s = Lage entlang der Ansicht im Modell
//    (unabhängig davon, wo die Schnittlinie anfängt), z = Höhe über ±0.00.
//  · Läuft mit: r nennt Wand, Öffnung oder Geschoss und den Abstand dazu, beim Zeichnen wird daraus die heutige Lage. Fehlt der Bezug,
//    bleibt der Punkt stehen. Lag er an einer Kante und dort ist keine mehr, zeigt der Bildschirm einen orangen Ring und die
//    Schlusskontrolle meldet es (C.schnittmass.lose).
const C=window.CAD,H=C.HOOKS,MM=C.messen;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const r5=v=>Math.round(v*1e5)/1e5,ORANGE='#e8590c',GENAU=.002;
C.KINDS.push('smass');C.XK.push({k:'smass',pre:'SM',name:'Mass in Schnitt oder Fassade'});
H.start.push(()=>{const M=C.M;if(M.store&&!M.store.smass)M.store.smass=[];if(!M.smass)M.smass=M.store?M.store.smass:[]});
const alle=()=>C.M.smass||[],elev=()=>C.viewMode==='schnitt'||C.viewMode==='ansicht',hier=()=>alle().filter(d=>d.v===MM.blick());
const an=()=>C.tool==='mass'&&elev()&&!C.PRINTING;

/* ---------- Bezüge ---------- */
const null0=E=>dot(E.O,E.u);// s = u + null0
function bezuege(D){const o=null0(D.E),T=new Map();
 for(const h of C.ansichtTreffer(D)){if(h.pts||h.x)continue;const t=T.get(h.id);if(!t)T.set(h.id,{id:h.id,wand:!!h.wall,cut:h.d<0,s0:h.u0+o,s1:h.u1+o,z0:h.z0,z1:h.z1});else{t.s0=Math.min(t.s0,h.u0+o);t.s1=Math.max(t.s1,h.u1+o);t.z0=Math.min(t.z0,h.z0);t.z1=Math.max(t.z1,h.z1)}}
 // geschnittene Fenster und Türen selbst bestimmen: Das Mass vom Sturz hängt an der Öffnung, auch wenn sie im Schnitt nicht anklickbar ist
 if(D.E.cut){const E=D.E,U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],v=E.v||[-E.u[1],E.u[0]],Dp=E.Dp||(q=>(q[0]-E.O[0])*v[0]+(q[1]-E.O[1])*v[1]);
  for(const x of C.M.open){if(T.has(x.id))continue;const w=C.M.walls.find(w=>w.id===x.wall),I=w&&C.infC.get(w.id),lv=w&&C.lvOf(w.lv);if(!I||!lv||w.ab||x.ab)continue;const n=I.ly.length,a=x.t-x.w/2,b=x.t+x.w/2,P=[[a,0],[b,0],[b,n],[a,n]].map(([t,i])=>C.pt(I,t,I.d[i])),us=[];
   for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4],da=Dp(p),db=Dp(q);if(da<=0!==db<=0){const t=da/(da-db);us.push(U(p)+(U(q)-U(p))*t)}}
   if(us.length>1){const z0=lv.z+(x.sill||0);T.set(x.id,{id:x.id,wand:false,cut:true,s0:Math.min(...us)+o,s1:Math.max(...us)+o,z0,z1:z0+x.h})}}}
 const Z=[];for(const l of C.M.levels)Z.push([l.id+':ok',l.z],[l.id+':uk',l.z+l.h-C.FA-(+l.db||.28)],[l.id+':ob',l.z+l.h]);if(isFinite(D.zTop))Z.push(['DACH:ob',D.zTop]);
 return{T,Z:new Map(Z)}}
function bezug([s,z],B){const L=[...B.T.values()].sort((a,b)=>a.wand-b.wand),nah=(a,b)=>Math.abs(a-b)<GENAU,inn=(v,a,b,t)=>v>a-t&&v<b+t;let rs=null,rz=null;
 for(const t of L)if(!rs&&inn(z,t.z0,t.z1,.05))for(const k of ['s0','s1'])if(!rs&&nah(t[k],s))rs=[t.id,k,r5(s-t[k])];
 // Schichtgrenze in einer geschnittenen Wand: fester Abstand zur Wandfläche
 for(const t of L)if(!rs&&t.wand&&t.cut&&inn(s,t.s0,t.s1,.03)&&inn(z,t.z0,t.z1,.6)){const k=s-t.s0<t.s1-s?'s0':'s1';rs=[t.id,k,r5(s-t[k])]}
 for(const t of L)if(!rs)for(const k of ['s0','s1'])if(!rs&&nah(t[k],s))rs=[t.id,k,r5(s-t[k])];
 // Rahmen, Führung, Glas: fester Abstand zur Leibung derselben Öffnung
 for(const t of L)if(!rs&&!t.wand&&inn(s,t.s0,t.s1,.25)&&inn(z,t.z0,t.z1,.05)){const k=s-t.s0<t.s1-s?'s0':'s1';if(Math.abs(s-t[k])<.25)rs=[t.id,k,r5(s-t[k])]}
 for(const t of L)if(!rz&&!t.wand&&inn(s,t.s0,t.s1,.05))for(const k of ['z0','z1'])if(!rz&&nah(t[k],z))rz=[t.id,k,r5(z-t[k])];
 for(const t of L)if(!rz&&!t.wand&&inn(s,t.s0,t.s1,.05)&&inn(z,t.z0,t.z1,.15)&&![...B.Z.values()].some(v=>nah(v,z))){const k=z-t.z0<t.z1-z?'z0':'z1';if(Math.abs(z-t[k])<.15)rz=[t.id,k,r5(z-t[k])]}
 for(const [k,v] of B.Z)if(!rz&&nah(v,z))rz=[k,'z',r5(z-v)];
 // Schicht im Bodenaufbau oder in der Decke: fester Abstand zum Geschoss
 if(!rz){let b=null;for(const [k,v] of B.Z){const d=z-v;if((/:ok$/.test(k)&&d<0&&d>-.3||/:uk$/.test(k)&&d>0&&d<.4)&&(!b||Math.abs(d)<Math.abs(b[2])))b=[k,'z',r5(d)]}rz=b}
 return[rs,rz]}
function lage(d,B){return d.pts.map((p,i)=>{const [a,b]=(d.r&&d.r[i])||[],t=a&&B.T.get(a[0]),z=b&&(b[1]==='z'?B.Z.get(b[0]):(B.T.get(b[0])||{})[b[1]]);return[t?t[a[1]]+a[2]:p[0],z!=null?z+b[2]:p[1]]})}
const passt=(d,E)=>!d.e||Math.abs(dot(d.e,E.u)-1)<1e-6;// Schnitt gedreht oder umgekehrt: die Lage gilt nicht mehr
// Kette in Ansichtskoordinaten. Die Masslinie behält ihren Abstand, wenn das Vermasste wandert
function kette(d,D,B){const o=null0(D.E),P=lage(d,B),n=[-d.dir[1],d.dir[0]],m=L=>L.reduce((s,q)=>s+dot(q,n),0)/L.length,v=m(P)-m(d.pts),u=P.length===2&&d.frei?(()=>{const w=sub(P[1],P[0]),l=Math.hypot(...w)||1;return mul(w,1/l)})():d.dir;
 return{id:d.id,pts:P.map(q=>[q[0]-o,q[1]]),dir:u,base:sub(add(d.base,mul(n,v)),[o,0])}}
const amBau=(q,K)=>K.some(k=>{const u=sub(k.b,k.a),l=dot(u,u)||1e-12,t=Math.max(0,Math.min(1,dot(sub(q,k.a),u)/l));return dist(q,add(k.a,mul(u,t)))<.005});

/* ---------- Zeichnen (Bildschirm, Planblatt, PDF) ---------- */
const gewaehlt=id=>!C.PRINTING&&(C.sel===id||C.hl.has(id));
H.start.push(()=>setTimeout(()=>H.elevDraw.push(D=>{if(!D||!D.E||!elev())return'';const L=hier().filter(d=>passt(d,D.E));if(!L.length)return'';const B=bezuege(D),K=C.PRINTING||C.inVP?null:MM.kanten().K;let o='';
 for(const d of L){const c=kette(d,D,B);o+=C.chainSvg(c,gewaehlt(d.id));
  if(K)c.pts.forEach((q,i)=>{if(!d.g||!d.g[i]||amBau(q,K))return;const s=C.W2S(q);o+=`<circle class="hint" data-smlos="${d.id}" cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="6" fill="none" stroke="${ORANGE}" stroke-width="2" pointer-events="none"/>`})}
 return`<g data-schnittmass="1">${o}</g>`}),0));

/* ---------- Setzen ---------- */
let W=null,F=null;// {v,pts:[{p,g}],place}
const HINT={0:'Punkte nacheinander anklicken (Ecken, Kanten)',1:'Weitere Punkte anklicken · Esc bricht ab',2:'Punkte · weitere anklicken, Enter oder Doppelklick = fertig',p:'Maus bewegen = Lage der Masslinie, klicken = setzen · Esc bricht ab'};
function hinweis(){const h=document.getElementById('hint');if(!h||!an())return;const n=W?W.pts.length:0,t=W&&W.place?HINT.p:n>1?n+' '+HINT[2]:HINT[n];if(h.textContent!==t){h.textContent=t;h.style.opacity=1}}
function richtung(p){const P=W.pts.map(q=>q.p),xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const dx=Math.max(x0-p[0],p[0]-x1,0),dy=Math.max(y0-p[1],p[1]-y1,0),g=C.gs(),flachX=x1-x0<.004,flachY=y1-y0<.004;let dir,frei=false;
 if(flachX)dir=[0,1];else if(flachY)dir=[1,0];else if(P.length===2&&!dx&&!dy){const w=sub(P[1],P[0]),l=Math.hypot(...w);dir=mul(w[0]<0?mul(w,-1):w,1/l);frei=true}else dir=dy>=dx?[1,0]:[0,1];
 const n=[-dir[1],dir[0]],o=Math.round(dot(p,n)/g)*g;W.place={dir,frei,base:mul(n,o)}}
function fertig(p){if(!W||W.pts.length<2){C.say('Mindestens zwei Punkte anklicken.');return}richtung(p);F=null;MM.zeigen();hinweis()}
function setzen(p){richtung(p);const D=C.elevData(),o=null0(D.E),B=bezuege(D),pl=W.place,pts=W.pts.map(q=>[q.p[0]+o,q.p[1]]);
 const d={id:C.nid('SM'),v:W.v,e:D.E.u.map(v=>Math.round(v*1e9)/1e9),pts:pts.map(q=>q.map(r5)),r:pts.map((q,i)=>W.pts[i].g?bezug(q,B):[null,null]),g:W.pts.map(q=>q.g),dir:pl.dir.map(v=>Math.round(v*1e9)/1e9),base:add(pl.base,[o,0]).map(r5)};if(pl.frei)d.frei=1;
 W=null;F=null;C.M.smass.push(d);C.commit();hinweis();const G=C.chainGeo({pts:d.pts,dir:d.dir,base:d.base}).ts;C.say('Mass gesetzt: '+C.fm(G[G.length-1]-G[0])+' m.')}
function klick(p,alt){const v=MM.blick();if(W&&W.v!==v)W=null;if(W&&W.place)return setzen(p);
 const l=W&&W.pts[W.pts.length-1],f=MM.fang(p,l&&l.p,alt);if(W&&W.pts.some(q=>dist(q.p,f.p)<.005))return fertig(p);
 if(!W)W={v,pts:[],place:null};W.pts.push({p:f.p.slice(),g:/^(ecke|kante|lot)$/.test(f.k)?1:0});F=null;MM.zeigen();hinweis()}
H.elevOben.push(()=>{if(!an()){W=F=null;return''}if(W&&W.v!==MM.blick())W=null;let o='';hinweis();
 if(W&&W.place)o+=`<g data-smvorschau="1">${C.chainSvg({id:'_p',pts:W.pts.map(q=>q.p),dir:W.place.dir,base:W.place.base},true)}</g>`;
 else if(W&&F){const a=C.W2S(W.pts[W.pts.length-1].p),b=C.W2S(F.p);o+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${ORANGE}" stroke-width="1.4" stroke-dasharray="5 3"/>`}
 if(W)for(const q of W.pts){const s=C.W2S(q.p);o+=`<circle data-smpunkt="1" cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="3.5" fill="#fff" stroke="${ORANGE}" stroke-width="1.8"/>`}
 return o+(W&&W.place?'':MM.marke(F))});
H.toolAnsicht.push(t=>t==='mass'||null);
H.toolOpt.push(t=>{if(t==='mass'&&elev())return'<p class="sub">Hier: Punkte anklicken, Enter oder Doppelklick, dann die Lage klicken. Unter oder über den Punkten = waagrecht, daneben = senkrecht, dazwischen = schräg. Das Mass bleibt und wird gedruckt.</p>'});
H.keys.unshift((e,k)=>{if(!an())return false;if(k==='enter'&&W&&!W.place){e.preventDefault();fertig(C.cursor||W.pts[0].p);return true}if(k==='enter'&&W){e.preventDefault();setzen(C.cursor);return true}
 if((k==='backspace'||k==='delete')&&W){if(W.place)W.place=null;else W.pts.pop();if(!W.pts.length)W=null;MM.zeigen();hinweis();return true}
 if(k==='escape'){if(W){W=null;MM.zeigen();hinweis()}else C.setTool('sel');return true}return false});

/* ---------- Anwählen und Masslinie ziehen ---------- */
let ZUG=null;
H.start.push(()=>setTimeout(()=>{
 H.down.unshift((e,p)=>{if(e.button!==0||!elev())return false;if(an()){e.preventDefault();klick(p,e.altKey);return true}
  if(C.tool!=='sel'||e.shiftKey)return false;const g=e.target.closest&&e.target.closest('[data-schnittmass] [data-id]'),d=g&&alle().find(x=>x.id===g.dataset.id);if(!d)return false;
  try{C.svg.setPointerCapture(e.pointerId)}catch(_){}C.select(d.id);ZUG={d,p0:p,b0:d.base.slice(),moved:false};return true});
 H.move.unshift((e,p)=>{if(ZUG){if(!(e.buttons&1)){ZUG=null;return false}const {d,p0,b0}=ZUG,n=[-d.dir[1],d.dir[0]],g=C.gs();if(!ZUG.moved&&dist(p,p0)*C.pv.s<4)return true;ZUG.moved=true;d.base=add(b0,mul(n,Math.round(dot(sub(p,p0),n)/g)*g)).map(r5);C.renderPlan();return true}
  if(!an()||C.panSt)return false;C.cursor=p;if(W&&W.place){richtung(p);F=null}else F=MM.fang(p,W&&W.pts.length?W.pts[W.pts.length-1].p:null,e.altKey);MM.zeigen();return false});
 H.up.unshift(()=>{if(!ZUG)return false;const z=ZUG;ZUG=null;if(z.moved)C.commit();return true});
 H.dbl.unshift(()=>an())},0));
H.props.push((el,id)=>{if(!el||!/^SM\d/.test(id||''))return;const G=C.chainGeo({pts:el.pts,dir:el.dir,base:el.base}).ts,n=G.length-1;
 return`<p class="ttl">Mass im ${el.v[0]==='s'?'Schnitt':'Plan der Fassade'}</p><p class="sub">${n===1?'Ein Mass':n+' Masse'}. Linie ziehen verschiebt sie, Entf löscht. Das Mass läuft mit, wenn Wand, Öffnung oder Geschoss ändert.</p>`});

/* ---------- Schlusskontrolle: Masse, die an keinem Bauteil mehr enden ---------- */
function lose(){const M=C.M,alt=[C.viewMode,M.secA,M.ans],o=[];try{for(const v of new Set(alle().map(d=>d.v))){const k=v.slice(2);if(v[0]==='s'){if(!(M.secs||[]).some(s=>s.id===k)&&k!=='A'){alle().filter(d=>d.v===v).forEach(d=>o.push({d,n:d.pts.length,weg:'schnitt'}));continue}C.viewMode='schnitt';M.secA=k}else{C.viewMode='ansicht';M.ans=k}
  const D=C.elevData(),K=MM.kantenVon(D).K,B=bezuege(D);for(const d of alle())if(d.v===v){if(!passt(d,D.E)){o.push({d,n:d.pts.length,weg:'gedreht'});continue}const n=kette(d,D,B).pts.filter((q,i)=>d.g&&d.g[i]&&!amBau(q,K)).length;if(n)o.push({d,n})}}}
 finally{[C.viewMode,M.secA,M.ans]=alt}return o}
C.schnittmass={lose,bezuege,kette,get W(){return W}};
