// mod:treppenloch – Treppenloch im oberen Geschoss (Christian 26.12.2026: «Griff an Treppe hat es nicht, ist nur das Treppenloch»)
// Klick auf die Stufen wählt die Treppe mit ihren Griffen, Klick in den leeren Teil oder an den Rand das Treppenloch. Das Loch ist kein eigenes Bauteil,
// es gehört zur Treppe des Geschosses darunter: gewählt ist diese (C.sel), LS merkt sich, dass das Loch gemeint ist. Länge am Griff oder als Zahl.
// Dazu die Prüfung der Absturzsicherung am Rand des Lochs (SIA 358). Geländer nie automatisch, nur über «Beheben».
const C=window.CAD,STX=C.STX,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),nrm=a=>mul(a,1/(len(a)||1));
const esc=C.esc||(s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))),BLAU='#0a84ff',f2=v=>v.toFixed(2);
const S2=p=>C.W2S(p).map(v=>v.toFixed(1)).join(',');
const oben=st=>C.M.levels[C.M.levels.findIndex(l=>l.id===st.lv)+1]||null;
const unten=lv=>{const i=C.M.levels.findIndex(l=>l.id===lv);return i>0?C.M.stairs.filter(s=>s.lv===C.M.levels[i-1].id):[]};
const polys=st=>STX.holes(st).map(b=>b.poly||[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]);
const imPlan=()=>C.viewMode==='plan'&&!C.blatt&&!C.PRINTING;

/* ================= 1. Auswahl ================= */
let LS=null,NEU=null,DR=null;
const an=()=>{if(!LS||C.sel!==LS||!imPlan())return null;const st=C.M.stairs.find(s=>s.id===LS),up=st&&oben(st);return up&&up.id===C.M.cur?st:null};
(H.vorWahl=H.vorWahl||[]).push(id=>{LS=NEU&&NEU===id?id:null});
const waehle=(id,loch)=>{NEU=loch?id:null;try{C.select(id)}finally{NEU=null}};
// Klickfläche über den Räumen, unter Wänden, Geländern und den Stufen (STX.untenHit)
H.planUnder.push(lv=>imPlan()?unten(lv).map(st=>`<g data-id="${st.id}" data-trloch="${st.id}" style="cursor:pointer">${polys(st).map(P=>`<polygon points="${P.map(S2).join(' ')}" fill="none" stroke="none" pointer-events="all"/>`).join('')}</g>`).join(''):'');

/* ================= 2. Länge ================= */
// Kante auf Laufposition s, auf den cm; von Hand gesetzt
function setzen(st,s){const G=STX.shape(st),f=st.fuge??.02,T=G.treads;let k=T.findIndex(t=>t.s0-f>=s-1e-6);if(k<0)k=T.length-1;const a=Math.max(0,Math.round((T[k].s0-f-s)*100)/100);st.lochHand=true;delete st.lochAlt;st.loch=k+1;if(a&&(k||a<1))st.lochA=a;else delete st.lochA}
const ende=st=>{const G=STX.shape(st),q=G.at(G.tot);return G.tot+Math.max(0,...polys(st).slice(-1)[0].map(p=>dot(sub(p,q.c),q.d)).filter(v=>v<.5))};
const grenze=(G,s)=>Math.max(G.treads[0].s0-.5,Math.min(G.tot-G.g*2,s));
// Laufposition, die dem Zeiger am nächsten liegt (auch um die Ecke)
function lauf(G,p){let b=0,m=1e9;const such=(a,e,d)=>{for(let s=a;s<=e+1e-9;s+=d){const l=len(sub(G.at(s).c,p));if(l<m){m=l;b=s}}};such(-.5,G.tot,.1);const c=b;such(c-.1,c+.1,.01);return b}
const kopf=st=>{const I=STX.info?STX.info(st):null;return!I||!isFinite(I.dh)?'Durchgangshöhe frei':`Durchgangshöhe ${C.fm(I.dh)} m${I.dh<2.1-1e-3?': zu klein, nötig sind 2.10 m':''}`};
H.down.unshift((e,p)=>{if(e.button!==0||!imPlan())return false;const z=q=>e.target.closest&&e.target.closest(q);
 if(z('[data-trlg]')){const st=an();if(!st)return false;e.preventDefault();try{C.svg.setPointerCapture(e.pointerId)}catch(_){}const G=STX.shape(st);
  DR={st,s0:STX.lochS(st),p0:lauf(G,p),x0:e.clientX,y0:e.clientY,o:['loch','lochA','lochHand','lochAlt'].map(k=>[k,st[k]])};return true}
 if(C.tool!=='sel'||e.shiftKey||C.kontext&&(C.kontext.MODE||C.kontext.MENU))return false;
 const l=z('[data-trloch]');if(l&&!z('[data-unten]')){e.preventDefault();waehle(l.dataset.trloch,true);return true}
 if(LS&&C.sel===LS&&C.hitId(e)===LS)waehle(LS,false);/* von hier aus auf die Stufen: jetzt ist die Treppe gewählt, weiter in mod/treppe2.js */return false});
H.move.unshift((e,p)=>{if(!DR)return false;if(!DR.bew&&Math.hypot(e.clientX-DR.x0,e.clientY-DR.y0)<4)return true;DR.bew=true;const G=STX.shape(DR.st);
 setzen(DR.st,grenze(G,Math.round((DR.s0+lauf(G,p)-DR.p0)*100)/100));C.renderPlan();C.say(`Treppenloch ${C.fm(ende(DR.st)-STX.lochS(DR.st))} m lang, ${kopf(DR.st)}`);return true});
const zurueck=()=>{for(const [k,v] of DR.o)if(v===undefined)delete DR.st[k];else DR.st[k]=v;DR=null};
H.up.unshift(()=>{if(!DR)return false;const d=DR;if(!d.bew){DR=null;return true}DR=null;C.commit();C.say('Treppenloch von Hand gesetzt, '+kopf(d.st)+'.');return true});
const nichtWeg=()=>C.say('Das Treppenloch gehört zur Treppe und wird nicht einzeln gelöscht. Zum Löschen die Treppe auf den Stufen anklicken.');
H.keys.unshift((e,k)=>{if(k==='escape'&&DR){zurueck();C.refresh();return true}
 if((k==='delete'||k==='backspace')&&an()){e.preventDefault&&e.preventDefault();nichtWeg();return true}return false});

/* ================= 3. Bild und Eigenschaften ================= */
H.planDraw.push(lv=>{const st=an();if(!st||lv!==C.M.cur||C.tool!=='sel')return'';const G=STX.shape(st),s=STX.lochS(st),q=G.at(s),c=C.W2S(q.c),d=nrm(sub(C.W2S(add(q.c,q.d)),c)),w=Math.atan2(d[1],d[0])*180/Math.PI;
 return`<g data-trlochan="${st.id}">${polys(st).map(P=>`<polygon points="${P.map(S2).join(' ')}" fill="${BLAU}" fill-opacity=".10" stroke="${BLAU}" stroke-width="2.2" pointer-events="none"/>`).join('')}`+
  `<g class="grip" data-trlg="1" transform="translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${w.toFixed(1)})" style="cursor:move"><title>Treppenloch länger oder kürzer ziehen</title><circle r="11" fill="#fff" stroke="${BLAU}" stroke-width="2"/><path d="M-6 0H6M-3 -3L-6 0L-3 3M3 -3L6 0L3 3" fill="none" stroke="${BLAU}" stroke-width="1.7" stroke-linejoin="round" pointer-events="none"/></g></g>`});
H.props.unshift(el=>{const st=an();if(!st||el!==st)return null;const up=oben(st),I=STX.info?STX.info(st):null,zu=I&&I.dh<2.1-1e-3;
 return`<p class="ttl" data-trltitel>Treppenloch · Treppe ${esc(st.nr||st.id)}</p><p class="sub">Öffnung in der Decke unter ${esc(up.name)}.</p>`+
  C.row('Länge m',`<input data-trl="l" inputmode="decimal" value="${f2(ende(st)-STX.lochS(st))}" title="In der Laufmitte gemessen, vom Austritt zurück">`)+
  C.row('Durchgangshöhe',`<output${zu?' style="color:#b42318"':''}>${I&&isFinite(I.dh)?C.fm(I.dh)+' m':'frei'}</output>`)+
  `<div class="btns"><button class="ib${st.lochHand||st.lochAlt?'':' on'}" data-trl="auto" title="So lang, dass überall 2.10 m Kopfhöhe bleiben">Länge automatisch</button><button class="ib" data-trl="treppe">Treppe wählen</button></div>`});
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('[data-trl="l"]'),st=i&&an();if(!st)return;e.stopPropagation();const v=C.numv(i.value),E=ende(st),G=STX.shape(st);
 if(!(v>0)){C.say('Länge in Metern, zum Beispiel 3.20.');C.renderProps();return}const s=grenze(G,E-v);setzen(st,s);C.commit();C.say((Math.abs(s-(E-v))>.006?'So lang geht es nicht, gesetzt sind '+f2(ende(st)-STX.lochS(st))+' m. ':'')+kopf(st)+'.')},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-trl]'),st=b&&an();if(!st)return;if(b.dataset.trl==='treppe'){waehle(st.id,false);return}C.treppe2.lochAuto(st);C.commit();C.say('Treppenloch passt sich wieder der Treppe an, '+kopf(st)+'.')});

/* ================= 4. Prüfung SIA 358 am Rand des Lochs ================= */
const Q='SIA 358 (Absturzsicherung ab Absturzhöhe 1.00 m, Schutzhöhe 1.00 m)',R4=/Treppenloch der Treppe \S+ nicht gesichert/;
const drin=(p,PS)=>PS.some(P=>C.inPoly(p,P));
const abst=(p,a,b)=>{const u=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),u)/(dot(u,u)||1)));return len(sub(p,add(a,mul(u,t))))};
// offene Stücke [{a,b,n (vom Loch weg),hA}]: Austritt, Wände, Brüstungen, Geländer, Stellen ohne begehbaren Boden und bis 1.00 m Höhe ausgenommen
function offen(st,ab=1.001){const up=oben(st),lv=C.lvOf(st.lv);if(!up||!lv||st.ab)return[];const M=C.M,PS=polys(st),alle=unten(up.id).flatMap(polys),G=STX.shape(st),E=G.at(G.tot),HH=up.z-lv.z,out=[];
 const nahe=w=>PS.some(P=>P.some((q,i)=>Math.min(abst(q,w.a,w.b),abst(w.a,q,P[(i+1)%P.length]),abst(w.b,q,P[(i+1)%P.length]))<1.2)),WP=[];
 for(const w of M.walls)if(w.lv===up.id&&!w.ab&&nahe(w))C.wallPieces(w,(i,p)=>WP.push(p));
 const RP=M.rooms.filter(r=>r.lv===up.id).map(r=>r.poly),TP=M.stairs.filter(s=>s.lv===up.id&&!s.ab).flatMap(s=>STX.shape(s).treads.map(t=>t.poly)),GL=(M.gelaender||[]).filter(g=>g.lv===up.id&&!g.st&&!g.ab);
 const frei=(q,n)=>{const a=d=>add(q,mul(n,d));if(drin(a(.03),alle)||!drin(a(.35),RP)&&!drin(a(.12),RP)||drin(a(.10),TP))return 0;
  const v=sub(q,E.c);if(dot(n,E.d)>.9&&Math.abs(dot(v,[-E.d[1],E.d[0]]))<G.h+.1&&Math.abs(dot(v,E.d))<.3)return 0;/* Austritt */
  for(let d=-.05;d<.31;d+=.05)if(drin(a(d),WP))return 0;if(GL.some(g=>abst(q,g.a,g.b)<.35))return 0;
  const i=a(-.15),T=G.treads.find(t=>C.inPoly(i,t.poly)),h=HH-(T?T.z:0);return h>ab?h:0};
 for(const P of PS){let A2=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];A2+=p[0]*q[1]-q[0]*p[1]});
  P.forEach((a,i)=>{const b=P[(i+1)%P.length],L=len(sub(b,a));if(L<.02)return;const u=mul(sub(b,a),1/L),n=A2>0?[u[1],-u[0]]:[-u[1],u[0]],N=Math.max(1,Math.round(L/.1));let r=null;
   for(let k=0;k<=N;k++){const h=k<N?frei(add(a,mul(u,L*(k+.5)/N)),n):0;if(h){r=r||{s:L*k/N,hA:0};r.hA=Math.max(r.hA,h)}else if(r){out.push({a:add(a,mul(u,r.s)),b:add(a,mul(u,L*k/N)),n,L:L*k/N-r.s,hA:r.hA});r=null}}})}
 return out}
const melde=st=>{const o=offen(st),L=o.reduce((s,x)=>s+x.L,0);return L<.3?null:{o,L,hA:Math.max(...o.map(x=>x.hA))}};
H.checks.push(()=>{const out=[];if(!C.M.stairs.length)return out;C.joints();for(const st of C.M.stairs){let m=null;try{m=melde(st)}catch(e){console.error('treppenloch',e)}if(m)out.push(['f',`${oben(st).name}: Treppenloch der Treppe ${st.nr||st.id} nicht gesichert, ${f2(m.L)} m Rand offen, Absturzhöhe ${f2(m.hA)} m.`,st.id,Q])}return out});
if(C.hgFix)C.hgFix.push([R4,'Geländer setzen',c=>{const st=C.M.stairs.find(s=>s.id===c[2]),m=st&&melde(st);if(!m)return null;
 // durchgehend bis zum Austritt, nicht nur bis 1.00 m Absturzhöhe; 5 cm neben dem Loch, an den Ecken treffen sich zwei Geländer im gleichen Punkt
 const R=offen(st,.1).filter(x=>x.hA>1.001&&x.L>.05),eck=(q,x)=>R.some(y=>y!==x&&(len(sub(y.a,q))<.02||len(sub(y.b,q))<.02))?.05:0;let k=0;
 for(const x of R){const u=nrm(sub(x.b,x.a)),v=mul(x.n,.05);C.gelSetzen(oben(st).id,add(sub(x.a,mul(u,eck(x.a,x))),v),add(add(x.b,mul(u,eck(x.b,x))),v),{n:mul(x.n,-1)});k++}
 return`Geländer am Treppenloch gesetzt (${k} ${k===1?'Stück':'Stücke'}), Schutzhöhe 1.00 m.`}]);
if(C.pruefInfo){const v0=C.pruefInfo.vorschlag,s0=C.pruefInfo.themaOf;C.pruefInfo.vorschlag=c=>R4.test(c[1])?'Am Rand des Treppenlochs ein Geländer, eine Brüstung oder eine Wand setzen, mindestens 1.00 m hoch.':v0(c);if(s0)C.pruefInfo.themaOf=c=>R4.test(c[1])?'Plausibilität und Absturzsicherung':s0(c)}
C.treppenloch={an,nichtWeg,waehle,setzen,ende,offen};
