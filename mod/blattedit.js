// mod:blattedit – Detailpläne 1:20 direkt auf dem Blatt bearbeiten (Christian 25.12.2026: «ich will es eigentlich gerade im
// Detailplan und nicht immer wieder zurück in einen anderen Plan springen … dass es auch im 1:50 Plan … so angepasst wird»).
// 1. Eine Zeichnung des Blatts ist «aktiv»: sie wird an Ort lebend gezeichnet (#beakt), das übrige Blatt bleibt als Bild darunter. C.viewMode ist
//    dann die Art der Zeichnung ('nz', 'dp' …), C.pv so gestellt, dass Bildschirm und Blatt genau aufeinander liegen. Kein Sprung, kein Zoom.
// 2. Teile des Modells tragen data-be="<id>" (Wand, Türe, Fenster, Decke «SDK:<Geschoss>») oder data-nzapp="<id>" (Apparat, Möbel). Klick wählt sie,
//    rechts stehen dieselben Eigenschaften wie im Grundriss, Ziehen und Entf ändern das Modell, also auch 1:50, Schnitt, 3D und Listen.
// 3. Ergänzungen (Text, Linie, Rechteck, Mass, Kote) gehören allein zur Zeichnung: E.add, geheftet an den nächsten Apparat.
// 4. Eine Art meldet sich an mit C.blattEdit.an(art,A). A: sc Massstab, zeichne(a,offen) ohne Hintergrund, mitte(a) = Mitte wie in vpx.setup,
//    akt(a) → {E Eintrag mit add, v Name der Zeichnung, X {pts Fangpunkte, S Apparate, lv, r Raum}}, ankPkt(X,v,e) → [x,y,x0,x1] oder null, ansichten(a) → [[a,Name]],
//    ort(a) → {pkt(Welt)→Blattlage, um(d)→Weltvektor zu Bildvektor, grund:true|false} oder null, titel(a), props(a) → HTML, los(), sig(S,f) f() ausführen, ohne dass
//    die Anordnung als «von Hand verschoben» gilt; kote: true, wenn Höhenkoten gesetzt werden können.
const C=window.CAD,H=C.HOOKS,$=q=>document.querySelector(q);H.view=H.view||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),
 nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},mitte=P=>mul(P.reduce(add,[0,0]),1/P.length);
const BLAU='#0a84ff',f1=v=>(+v).toFixed(1),r4=v=>Math.round(v*1e4)/1e4,esc=s=>C.esc(String(s??'')),r5=v=>Math.round(v*200)/200;
const setView=v=>(C.setView||window.__cad.setView)(v);
const ART={};
let K=null,IP=null;// K {k Art,a Zeichnung} offen; IP {sh,vp Nummern, q Blattlage des Ankers, w Anker in der Welt} auf dem Blatt
let SEL=null,ADD=null,DR=null,PAN=null,MAUS=null,BASE=null;

/* ================= 1. Ergänzungen von Hand ================= */
const TN={txt:'Text',lin:'Linie',re:'Rechteck',mass:'Mass',kote:'Höhenkote'},NP={txt:1,kote:1,lin:2,re:2,mass:3},HIL={txt:['Stelle für den Text anklicken'],kote:['Höhe anklicken'],lin:['Anfang anklicken','Ende anklicken'],re:['erste Ecke anklicken','zweite Ecke anklicken'],mass:['ersten Punkt anklicken','zweiten Punkt anklicken','Lage der Masslinie anklicken']};
const A=()=>K&&ART[K.k],akt=()=>{const a=A();return a&&a.akt(K.a)||{}};
const anker=(a,X,v,p)=>{let best=null;for(const e of X.S||[]){const q=a.ankPkt(X,v,e);if(!q)continue;const d=Math.max(q[2]-p[0],p[0]-q[3],0);if(d<.6&&(!best||d<best.d))best={d,e,q}}return best};
function pkte(a,X,z){let dx=0,dy=0;if(z.an){const e=(X.S||[]).find(s=>s.id===z.an.id),q=e&&a.ankPkt(X,z.v,e);if(q){dx=q[0]-z.an.p[0];dy=q[1]-z.an.p[1]}}return z.p.map(p=>[p[0]+dx,p[1]+dy])}
function binden(a,X,z){const c=mitte(z.p),b=anker(a,X,z.v,c);if(b&&(!a.nah||a.nah(z.v,b.q,c)))z.an={id:b.e.id,p:[r4(b.q[0]),r4(b.q[1])]};else delete z.an}
function massHand(P){const z=C.z20,d=sub(P[1],P[0]),u=Math.abs(d[0])>=Math.abs(d[1])?[1,0]:[0,1],s=Math.abs(d[0])>.02&&Math.abs(d[1])>.02&&P[2]?u:nrm(d),a=dot(P[0],s),b=dot(P[1],s),n=[-s[1],s[0]],h=P[2]?dot(P[2],n):dot(P[0],n),O=mul(n,h);let o='';for(const p of [P[0],P[1]]){const q=add(O,mul(s,dot(p,s)));if(len(sub(q,p))>z.m(1.5))o+=z.li([p,q],.09)}return o+z.kette(O,s,[a,b])}
// Ergänzungen einer Zeichnung, auch fürs Blatt und PDF
function erg(k,a,offen){const T=ART[k],{E,v,X}=T.akt(a)||{},z=C.z20;if(!E||!X)return'';let o='';for(const q of E.add||[]){if(q.v!==v)continue;const P=pkte(T,X,q),w=q===SEL&&offen,fb=s=>w?s.replace(/#111/g,BLAU):s;let s='';
  if(q.t==='txt')s=q.s.split('\n').map((l,i)=>z.tx(P[0],esc(l),q.h||2,`${w?` fill="${BLAU}"`:''}${z.HOF()}`,0,i*(q.h||2)*1.3)).join('');else if(q.t==='lin')s=z.li(P,.25);else if(q.t==='re')s=z.po(z.re(P[0][0],P[1][0],P[0][1],P[1][1]),'none',.25);
  else if(q.t==='mass')s=massHand(P);else if(q.t==='kote')s=z.kote(P[0][0],P[0][1]);
  o+=`<g data-nza="${esc(q.id)}"${offen?' style="cursor:move"':''}>${fb(s)}${offen&&q.t!=='txt'?fb(s).replace(/<text[\s\S]*?<\/text>/g,'').replace(/stroke="[^"]*"/g,'stroke="transparent"').replace(/stroke-width="[^"]*"/g,`stroke-width="${f1(10/KF)}"`):''}</g>`}return o}
function vorschau(){const z=C.z20,P=ADD.p.concat(MAUS?[MAUS]:[]);if(!P.length)return'';let s='';if(ADD.t==='lin'&&P.length>1)s=z.li(P,.25);else if(ADD.t==='re'&&P.length>1)s=z.po(z.re(P[0][0],P[1][0],P[0][1],P[1][1]),'none',.25);else if(ADD.t==='mass'&&P.length>1)s=massHand(P);else if(ADD.t==='kote')s=z.kote(...P[0]);
 const c=MAUS&&C.W2S(MAUS);return`<g class="hint" pointer-events="none">${s.replace(/#111/g,BLAU)}${c?`<rect x="${f1(c[0]-4)}" y="${f1(c[1]-4)}" width="8" height="8" fill="none" stroke="${BLAU}"/>`:''}</g>`}
function fang(p,frei){const {X}=akt();let q=p.slice();if(!frei&&X&&X.pts){const t=9/C.pv.s;let b=null;for(const c of X.pts){const d=len(sub(c,p));if(d<t&&(!b||d<b.d))b={d,c}}if(b)return b.c.slice();
  const l=ADD&&ADD.p[ADD.p.length-1];if(l&&ADD.t==='lin'){const d=sub(p,l);if(Math.abs(d[0])<Math.abs(d[1])*.09)q=[l[0],p[1]];else if(Math.abs(d[1])<Math.abs(d[0])*.09)q=[p[0],l[1]]}
  for(const i of [0,1]){let b2=null;for(const c of X.pts){const d=Math.abs(c[i]-q[i]);if(d<5/C.pv.s&&(!b2||d<b2.d))b2={d,x:c[i]}}if(b2)q[i]=b2.x}}return q.map(x=>Math.round(x*1000)/1000)}
const neu=()=>{C.renderPlan();C.renderProps()};
async function gesetzt(){const {E,v,X}=akt(),Q=ADD;ADD=null;MAUS=null;const a={id:'e'+Date.now().toString(36)+Math.floor(Math.random()*99),v,t:Q.t,p:Q.p.map(p=>p.map(r4))};
 if(a.t==='txt'){const s=await C.frage('Text',{wert:'',ok:'Setzen'});if(!s||!String(s).trim())return neu();a.s=String(s).trim()}
 const T=A();if(!T||!E)return;binden(T,X,a);(E.add=E.add||[]).push(a);SEL=a;C.commit();neu();C.say(TN[a.t]+' gesetzt. Steht nur auf diesem Detailplan'+(a.an?' und geht mit dem Apparat mit':'')+'.')}
async function textAendern(){const a=SEL,s=await C.frage('Text',{wert:a.s,ok:'Übernehmen'});if(s&&String(s).trim()){a.s=String(s).trim();C.commit();neu()}}
function loeschen(){const {E}=akt();if(!SEL||!E)return;E.add=(E.add||[]).filter(a=>a!==SEL);SEL=null;C.commit();neu();C.say('Ergänzung gelöscht. Ctrl+Z holt sie zurück.')}

/* ================= 2. Zeichnung an Ort auf dem Blatt ================= */
const blattVon=key=>C.sheets().find(S=>S.vps.some(v=>v.v===key)),keyOf=v=>{const i=v.indexOf(':');return{k:v.slice(0,i),a:v.slice(i+1)}};
const lage=()=>{if(!IP)return null;const S=C.sheets().find(s=>s.id===IP.sh),i=S?S.vps.findIndex(v=>v.id===IP.vp):-1;return i<0?null:{S,i,vp:S.vps[i]}};
// Blattlage (mm) des Punkts, den vpx.setup in die Mitte stellt
const nullPkt=vp=>{const r=C.renderVP(vp);return[vp.x-(r.x0+r.w/2),vp.y-(r.y0+r.h/2)]};
const zuBlatt=(vp,m,o,q)=>[o[0]+(q[0]-m[0])*1000/vp.sc,o[1]-(q[1]-m[1])*1000/vp.sc];
function ankern(){const L=lage(),T=A();if(!L)return;const {X}=akt(),O=T.ort&&T.ort(K.a),w=X&&X.r&&X.r.poly?mitte(X.r.poly):null;IP.w=O&&w||null;IP.q=zuBlatt(L.vp,T.mitte(K.a),nullPkt(L.vp),IP.w?O.pkt(IP.w):[0,0]);IP.p=IP.w?O.pkt(IP.w):[0,0];IP.v=C.VER;IP.M=C.M}
function aktiv(S,i){const vp=S.vps[i],{k,a}=keyOf(vp.v),T=ART[k];if(!T)return false;const wechsel=!K||K.k!==k||K.a!==a;if(wechsel)losAlles();const o=nullPkt(vp),m=T.mitte(a),s=C.LPV.s*1000/vp.sc,Wd=C.svg.clientWidth,Hd=C.svg.clientHeight;
 K={k,a};IP={sh:S.id,vp:vp.id};C.M.curSheet=S.id;C.LSEL=i;const px=C.LPV.ox+o[0]*C.LPV.s,py=C.LPV.oy+o[1]*C.LPV.s;C.viewMode=k;C.pv.s=s;C.pv.cx=m[0]-(px-Wd/2)/s;C.pv.cy=m[1]+(py-Hd/2)/s;{const h=$('#hint');if(h&&wechsel){h.textContent='Teil anklicken = ändern · ziehen = verschieben, das Modell zieht mit · leere Stelle ziehen = Zeichnung verschieben · Esc = ganzes Blatt';h.style.opacity=1;setTimeout(()=>{h.style.opacity=0},6000)}}
 ankern();const {X}=akt();if(X&&X.r)C.M.cur=X.r.lv;else if(X&&X.lv)C.M.cur=X.lv.id||X.lv;BASE=null;return true}
function verlassen(still){if(!IP)return;const L=lage();losAlles();K=null;IP=null;BASE=null;C.viewMode='layout';if(L)C.LSEL=L.i;if(!still)neu()}
function losAlles(){SEL=null;ADD=null;MAUS=null;DR=null;C.sel=null;for(const k in ART)if(ART[k].los)ART[k].los()}
// Blatt folgt dem Bildschirmausschnitt der aktiven Zeichnung
function folgen(L){const T=A(),m=T.mitte(K.a),o=nullPkt(L.vp),c=C.W2S(m);C.LPV.s=C.pv.s*L.vp.sc/1000;C.LPV.ox=c[0]-C.LPV.s*o[0];C.LPV.oy=c[1]-C.LPV.s*o[1];C.LPV.fit=true}
function bild(){const L=lage(),T=A();if(!L||!T){K=null;IP=null;BASE=null;C.viewMode='layout';C.renderPlan();return}
 const Wd=C.svg.clientWidth,Hd=C.svg.clientHeight,d=()=>`matrix(${C.LPV.s} 0 0 ${C.LPV.s} ${C.LPV.ox} ${C.LPV.oy})`;nachziehen(L);folgen(L);
 const key=[C.VER,C.M.pv,L.S.id,L.i,L.vp.x,L.vp.y,Wd,Hd].join('|');
 if(!BASE||BASE.key!==key||BASE.M!==C.M||!C.svg.querySelector('#beakt')){const pap=C.paperSvg(L.S,false);
  C.svg.innerHTML=`<rect width="${Wd}" height="${Hd}" fill="#d9dee4"/><g id="beblatt">${pap}</g><g id="beakt"></g>`;const g=C.svg.querySelector(`#beblatt [data-vp="${L.i}"]`);if(g&&g.firstElementChild)g.firstElementChild.remove();BASE={key,M:C.M};
  const l=$('#plbl');if(l)l.textContent='Plan '+L.S.nr+' · '+T.titel(K.a)}
 C.svg.querySelector('#beblatt').setAttribute('transform',d());const s0=C.scale;C.scale=L.vp.sc;try{C.svg.querySelector('#beakt').innerHTML=inhalt()}finally{C.scale=s0}}
// Die lebende Zeichnung wird mit den Strichstärken und Schraffuren des Drucks gerechnet (4 px je mm wie renderVP im Kern) und dann vergrössert: beim Anklicken ändert sich am Bild nichts
let KF=1;// Bildschirm : Druckrechnung
function gedruckt(f){const m=A().mitte(K.a),p=C.W2S(m),st={...C.pv},s2=4000/C.scale,pr=C.PRINTING;KF=st.s/s2;const Wd=C.svg.clientWidth,Hd=C.svg.clientHeight;let o;try{C.PRINTING=true;Object.assign(C.pv,{cx:m[0],cy:m[1],s:s2});o='<defs>'+C.patDefs()+'</defs>'+f()}finally{Object.assign(C.pv,st);C.PRINTING=pr}
 return`<g transform="matrix(${KF} 0 0 ${KF} ${p[0]-KF*Wd/2} ${p[1]-KF*Hd/2})">${o}</g>`}
function inhalt(){const T=A();return gedruckt(()=>T.zeichne(K.a,true)+erg(K.k,K.a,true)+wahl())+(C.schraeg?C.schraeg.ov():'')/* mod:schraeg */+(ADD?vorschau():'')+(DR&&DR.z?`<g pointer-events="none">${C.z20.tx(DR.zp,esc(DR.z),2.6,` fill="${BLAU}" font-weight="700"`+C.z20.HOF(),10,-10)}</g>`:'')}
H.view.unshift(vm=>{if(!K||C.PRINTING||vm!==K.k)return false;if(IP){bild();return true}const T=A(),s0=C.scale,Wd=C.svg.clientWidth,Hd=C.svg.clientHeight;C.scale=T.sc;try{C.svg.innerHTML=`<rect width="${Wd}" height="${Hd}" fill="#fff"/><g id="beakt">${inhalt()}</g>`;const l=$('#plbl');if(l)l.textContent=T.titel(K.a)}finally{C.scale=s0}return true});
// gewähltes Teil blau hinterlegt; die Linien selbst bleiben wie gedruckt
function wahl(){if(!C.sel||SEL)return'';const T=A(),P=T.umriss&&T.umriss(K.a,C.sel);return P&&P.length?`<g data-bewahl="1" pointer-events="none">${P.map(q=>C.z20.po(q,BLAU,.35,` fill-opacity=".14" stroke-opacity=".9"`).replace(/stroke="#111"/g,`stroke="${BLAU}"`)).join('')}</g>`:''}
// Öffnen einer Zeichnung: auf ihrem Blatt, bildfüllend; ohne Blatt allein wie bisher
function oeffne(k,a){const T=ART[k],S=blattVon(k+':'+a);losAlles();if(S){C.M.curSheet=S.id;if(C.viewMode!=='layout'||!IP)setView('layout');K=null;IP=null;const i=S.vps.findIndex(v=>v.v===k+':'+a),vp=S.vps[i],r=C.renderVP(vp),Wd=C.svg.clientWidth||900,Hd=C.svg.clientHeight||600,s=Math.min(Wd/(r.w+16),Hd/(r.h+26));
  C.LPV.s=s;C.LPV.ox=Wd/2-vp.x*s;C.LPV.oy=Hd/2-(vp.y+4)*s;C.LPV.fit=true;aktiv(S,i);neu();requestAnimationFrame(()=>{if(IP)C.renderPlan()});return}
 IP=null;BASE=null;K={k,a};setView(k);const b=T.box(a),W0=C.svg.clientWidth||900,H0=C.svg.clientHeight||600;C.pv.cx=(b[0]+b[2])/2;C.pv.cy=(b[1]+b[3])/2-.1;C.pv.s=Math.min(W0/(b[2]-b[0]+2.2),H0/(b[3]-b[1]+1.8));if(C.PVS)C.PVS[k]={...C.pv};neu()}
// Ändert sich das Modell, bleibt die Zeichnung auf dem Blatt und am Bildschirm am selben Ort stehen (sonst rutscht sie, sobald ihre Hülle wächst)
function nachziehen(L){if(IP.v===C.VER&&IP.M===C.M)return;if(IP.M!==C.M){ankern();return}const T=A(),O=T.ort&&T.ort(K.a),p=IP.w&&O?O.pkt(IP.w):[0,0];if(IP.w&&!O){ankern();return}
 const r=C.renderVP(L.vp),m=T.mitte(K.a),x=r4(IP.q[0]-(p[0]-m[0])*1000/L.vp.sc+r.x0+r.w/2),y=r4(IP.q[1]+(p[1]-m[1])*1000/L.vp.sc+r.y0+r.h/2);C.pv.cx+=p[0]-IP.p[0];C.pv.cy+=p[1]-IP.p[1];IP.p=p;IP.v=C.VER;
 if(Math.abs(x-L.vp.x)>.01||Math.abs(y-L.vp.y)>.01){const f=()=>{L.vp.x=x;L.vp.y=y};T.sig?T.sig(L.S,f):f();C.lastSnap=C.snap();C.save(C.lastSnap)}}
H.modelSet&&H.modelSet.push(()=>{SEL=null;DR=null;BASE=null});

/* ================= 3. Maus ================= */
const TEIL='[data-nza],[data-nzaus],[data-be],[data-nzapp]';
// Teil unter der Maus; Masslinien und Texte ohne eigenes Teil lassen durch
function treffer(e){for(const t of document.elementsFromPoint(e.clientX,e.clientY)){if(!t.closest||!t.closest('#beakt'))continue;const g=t.closest(TEIL);if(g)return g}return null}
const idVon=g=>g&&(g.dataset.be||g.dataset.nzapp)||null;
const vpBei=e=>{for(const t of document.elementsFromPoint(e.clientX,e.clientY)){const g=t.closest&&t.closest('#svg [data-vp]');if(g)return t.closest('[data-tx]')?-1:+g.dataset.vp}return-1};
window.addEventListener('pointerdown',e=>{if(!C.svg||!e.target.closest)return;
 if(!C.svg.contains(e.target)){if(IP&&e.target.closest('#rb,header,#pbtree,#cmdf,#chips'))verlassen();return}
 if(e.button!==0||ADD)return;const S=C.shCur();
 if(C.viewMode==='layout'){const i=vpBei(e);if(!S||i<0||!S.vps[i]||!ART[keyOf(S.vps[i].v).k]||C.tool==='wolke')return;if(aktiv(S,i))neu();return}
 if(!IP||C.viewMode!==K.k)return;if(treffer(e))return;const i=vpBei(e),L=lage();if(!L||i===L.i)return;if(i>=0&&ART[keyOf(L.S.vps[i].v).k]){aktiv(L.S,i);neu()}else verlassen()},true);
const offen=()=>!!K&&C.viewMode===K.k;
function waehle(id){SEL=null;const T=A();if(T.los)T.los();if(!/^SDK:/.test(id)){const el=C.findAny(id),lv=el&&(el.lv||(C.M.walls.find(w=>w.id===el.wall)||{}).lv);if(lv)C.M.cur=lv}C.sel=id;C.hl.clear()}
H.down.unshift((e,p)=>{if(!offen())return false;const T=A();if(e.button===0&&ADD){ADD.p.push(fang(p,e.altKey));if(ADD.p.length>=NP[ADD.t])gesetzt();else{C.say(TN[ADD.t]+': '+HIL[ADD.t][ADD.p.length]+'.');C.renderPlan()}return true}
 try{C.svg.setPointerCapture(e.pointerId)}catch(_){}
 if(e.button!==0){PAN={x:e.clientX,y:e.clientY,cx:C.pv.cx,cy:C.pv.cy};return true}
 if(T.runter&&T.runter(e,p,treffer(e)))return true;
 const g=treffer(e),{E}=akt();if(g&&g.dataset.nza&&E){C.sel=null;if(T.los)T.los();SEL=(E.add||[]).find(a=>a.id===g.dataset.nza)||null;if(SEL)DR={p,a:SEL,p0:SEL.p.map(q=>q.slice()),bew:false};neu();return true}
 const id=idVon(g);if(id){const war=C.sel===id,k=C.kindOf(id);waehle(id);DR=/^SDK:/.test(id)||k==='wall'&&!war?{p,nix:1}:{p,id,k,bew:false};neu();return true}
 if(SEL||C.sel){SEL=null;C.sel=null;neu()}
 const L=lage();DR=L?{p,vp:L.vp,x:e.clientX,y:e.clientY,x0:L.vp.x,y0:L.vp.y,bew:false}:null;if(!L)PAN={x:e.clientX,y:e.clientY,cx:C.pv.cx,cy:C.pv.cy};return true});
// Verschiebung im Bild → was am Modell erlaubt ist: {d Bildvektor, z Text}
function zug(d,frei){const {id,k}=DR,el=C.findAny(id),T=A(),O=T.ort&&T.ort(K.a),rd=x=>frei?r4(x):r5(x),cm=x=>(x<0?'−':'+')+String(Math.round(Math.abs(x)*1000)/10)+' cm';if(!el||!O)return null;
 if(k==='open'){const w=C.M.walls.find(q=>q.id===el.wall),I=C.infC.get(w.id)||C.info(w),u=O.um(I.u);if(O.grund){const v=rd(dot(d,u));return{d:mul(u,v),dt:v,z:cm(v)}}
  if(el.art==='nische'&&C.nische){const k=Math.sign(u[0]||1),R=C.nische.plan(el),N={...R,t:R.t+rd(d[0])*k,sill:Math.max(0,r4(R.sill+rd(d[1])))},S=frei?N:C.nische.einrasten(N,[.025,.025]);return{d:[(S.t-R.t)*k,S.sill-R.sill],dt:S.t-R.t,dz:S.sill-R.sill,z:'UK '+C.fmD(S.sill)}}// mod:nische rastet auf Fugen ein, Alt = frei
  if(el.kind==='fenster'&&el.sill>0&&Math.abs(d[1])>Math.abs(d[0])){const v=rd(Math.max(-el.sill,d[1]));return{d:[0,v],dz:v,z:'Brüstung '+C.fmD(el.sill+v)}}const v=rd(d[0]);return{d:[v,0],dt:v*Math.sign(u[0]||1),z:cm(v)}}
 if(k==='wall'){if(!O.grund)return null;const I=C.infC.get(el.id)||C.info(el),n=O.um(I.n),v=rd(dot(d,n));return{d:mul(n,v),off:v,z:cm(v)}}
 if(!el.p)return null;
 if(O.grund){const q=T.wandRicht&&T.wandRicht(K.a,el);if(q&&Math.abs(dot(d,[-q[1],q[0]]))<.12){const v=rd(dot(d,q));return{d:mul(q,v),z:cm(v)}}const v=d.map(rd);return{d:v,z:cm(v[0])+' / '+cm(v[1])}}
 if(Math.abs(d[1])>Math.abs(d[0])){if(!el.ok||!C.ausst)return{d:[0,0],z:''};const v=rd(Math.max(.1-el.ok,d[1]));return{d:[0,v],ok:r4(el.ok+v),z:'OK '+C.fmD(el.ok+v)}}const v=rd(d[0]);return{d:[v,0],z:cm(v)}}
function fertig(){const {id,k,Z}=DR,el=C.findAny(id),O=A().ort(K.a);if(!Z||!el)return;let t='';
 if(k==='open'){if(Z.dz!=null)el.sill=r4((el.sill||0)+Z.dz);if(Z.dt!=null){const w=C.M.walls.find(q=>q.id===el.wall),f=C.fitOpening(w,el.t+Z.dt,el.w,el);if(f.err)return C.say(f.err);el.t=f.t}t=C.on(el)}
 else if(k==='wall'){C.joints();const I=C.infC.get(el.id);C.refitRooms=true;C.wallDragMove(C.wallDragStart(el,I.a),Z.off);t='Wand'}
 else{if(Z.ok!=null)C.ausst.okSetzen(el,Z.ok);else el.p=add(el.p,O.zurueck(Z.d)).map(r4);t=C.nameVon?C.nameVon(id):'Teil'}
 C.commit();C.say(t+' geändert, auch in Grundriss, Schnitt und 3D.')}
H.move.unshift((e,p)=>{if(!offen())return false;if(PAN){C.pv.cx=PAN.cx-(e.clientX-PAN.x)/C.pv.s;C.pv.cy=PAN.cy+(e.clientY-PAN.y)/C.pv.s;C.renderPlan();return true}
 if(ADD){MAUS=fang(p,e.altKey);C.renderPlan();return true}const T=A();if(T.bewegt&&T.bewegt(e,p))return true;if(!DR)return true;
 if(DR.vp){const dx=e.clientX-DR.x,dy=e.clientY-DR.y;if(!DR.bew&&Math.hypot(dx,dy)<5)return true;DR.bew=true;const g=[Math.round(dx/C.LPV.s/5)*5,Math.round(dy/C.LPV.s/5)*5];DR.g=g;const t=C.svg.querySelector('#beakt');if(t)t.setAttribute('transform',`translate(${g[0]*C.LPV.s} ${g[1]*C.LPV.s})`);return true}
 if(DR.nix)return true;const d=sub(p,DR.p);if(!DR.bew&&len(d)*C.pv.s<=3)return true;DR.bew=true;if(DR.a){DR.a.p=DR.p0.map(q=>add(q,d).map(r4));C.renderPlan();return true}
 DR.Z=zug(d,e.altKey);if(!DR.Z)return true;DR.z=DR.Z.z;DR.zp=p;C.renderPlan();
 // das echte Teil wandert mit, das Modell ändert sich erst beim Loslassen
 {const s=C.pv.s,tr=`translate(${f1(DR.Z.d[0]*s)} ${f1(-DR.Z.d[1]*s)})`;for(const g of C.svg.querySelectorAll('#beakt [data-be],#beakt [data-nzapp],#beakt [data-bewahl]'))if(g.dataset.bewahl||idVon(g)===DR.id)g.setAttribute('transform',tr)}return true});
H.up.unshift(e=>{if(!offen())return false;PAN=null;const T=A();if(T.hoch&&T.hoch(e))return true;if(DR){const d=DR;if(d.bew&&d.id)fertig();DR=null;
  if(d.bew&&d.vp&&d.g&&(d.g[0]||d.g[1])){d.vp.x=d.x0+d.g[0];d.vp.y=d.y0+d.g[1];IP.q=add(IP.q,d.g);C.pv.cx-=d.g[0]*C.LPV.s/C.pv.s;C.pv.cy+=d.g[1]*C.LPV.s/C.pv.s;C.commit()}
  else if(d.bew&&d.a){const {X}=akt(),P=pkte(T,X,d.a);d.a.p=P.map(q=>q.map(r4));binden(T,X,d.a);C.commit()}if(d.bew)neu()}return true});
H.dbl.unshift(()=>{if(!offen())return false;if(SEL&&SEL.t==='txt')textAendern();else if(IP&&!SEL&&!C.sel)oeffne(K.k,K.a);return true});
H.keys.unshift((e,k)=>{if(!offen())return false;const weg=k==='delete'||k==='backspace',T=A();if(T.taste&&T.taste(e,k,weg))return true;
 if(k==='escape'){if(ADD||SEL||C.sel||(T.gewaehlt&&T.gewaehlt())){SEL=null;ADD=null;MAUS=null;DR=null;C.sel=null;if(T.los)T.los();neu()}else if(IP)verlassen();else{const S=blattVon(K.k+':'+K.a);K=null;if(S)C.M.curSheet=S.id;setView(S?'layout':'plan');C.renderProps()}return true}
 if(weg&&SEL){e.preventDefault&&e.preventDefault();loeschen();return true}
 if(weg&&C.sel){e.preventDefault&&e.preventDefault();if(/^SDK:/.test(C.sel)){C.say('Die Decke entsteht aus dem Geschoss: Stärke und Aufbau rechts ändern, nicht löschen.');return true}const n=C.nameVon?C.nameVon(C.sel):'Teil';C.del(C.sel);C.sel=null;C.commit();C.say(n+' gelöscht, auch im Grundriss. Ctrl+Z holt es zurück.');return true}return false});
// Drucken und PDF arbeiten auf dem Blatt
window.addEventListener('keydown',e=>{if(IP&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p')verlassen()},true);

/* ================= 4. Eigenschaften rechts ================= */
// Teil des Modells gewählt: dieselben Felder wie im Grundriss. Der erste Haken stellt dafür kurz auf «plan», der letzte zurück.
let VOR=null;
H.props.unshift(()=>{if(VOR){C.viewMode=VOR;VOR=null}if(!offen())return'';const T=A(),{E,v,X}=akt();if(C.sel&&!SEL&&(C.findAny(C.sel)||/^SDK:/.test(C.sel))){VOR=C.viewMode;C.viewMode='plan';return}
 if(!X)return'<p class="ttl">Detailplan</p><p class="sub">Nicht mehr im Modell.</p>';const kb=k=>`<button class="ib${ADD&&ADD.t===k?' on':''}" data-nzt="${k}">${TN[k]}</button>`,V=T.ansichten(K.a);
 return`<p class="ttl">${esc(T.titel(K.a))}</p><div class="btns">${V.map(([a,n])=>`<button class="ib${a===K.a?' on':''}" data-nzv="${esc(a)}">${esc(n)}</button>`).join('')}</div>
 <p class="sub">Teil anklicken: ziehen verschiebt, Masse rechts, Entf löscht. Wand, Türe, Fenster, Decke und Apparat ändern sich auch in Grundriss, Schnitt und 3D.</p>${T.props?T.props(K.a):''}
 <p class="sub" style="margin-top:10px"><b>Nur auf diesem Plan ergänzen</b></p><div class="btns">${['txt','lin','re','mass'].concat(T.kote&&!T.kote(K.a)?[]:['kote']).map(kb).join('')}</div>
 ${SEL?`<p class="sub" style="margin-top:8px"><b>${TN[SEL.t]} gewählt</b>${SEL.an?' · geht mit dem Apparat mit':''}</p><div class="btns">${SEL.t==='txt'?'<button class="ib" data-nzt="aendern">Text ändern</button>':''}<button class="ib rot" data-nzt="weg">Löschen</button></div>`:''}
 <div class="btns" style="margin-top:10px"><button class="ib" data-nzt="blatt">${IP?'Ganzes Blatt':'Zum Planblatt'}</button>${IP?'<button class="ib rot" data-nzt="ab">Vom Blatt nehmen</button>':''}</div>`});
H.start.push(()=>H.propsAdd.push(()=>{if(!VOR)return'';C.viewMode=VOR;VOR=null;queueMicrotask(()=>{const p=$('#props'),b=p&&p.querySelector('[data-bekopf]');if(b)p.prepend(b)});return`<div class="btns" data-bekopf="1"><button class="ib" data-nzt="zu">‹ Zurück zur Zeichnung</button></div>`}));
$('#props').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-nzt],[data-nzv]');if(!b||!offen())return;if(b.dataset.nzv){const S=IP&&lage(),i=S?S.S.vps.findIndex(v=>v.v===K.k+':'+b.dataset.nzv):-1;return oeffne(K.k,b.dataset.nzv,i)}const t=b.dataset.nzt;if(t==='weg')return loeschen();if(t==='aendern')return textAendern();if(t==='zu'){C.sel=null;return neu()}
 if(t==='blatt'){if(IP){C.LPV.fit=false;verlassen(true);C.LSEL=null;C.LPV.fit=false;setView('layout');return C.renderProps()}const S=blattVon(K.k+':'+K.a)||(A().blatt&&A().blatt(K.a));K=null;if(!S)return setView('plan');C.M.curSheet=S.id;C.LSEL=null;C.LPV.fit=false;setView('layout');return C.renderProps()}
 if(t==='ab'){const L=lage();if(!L)return;verlassen(true);L.S.vps.splice(L.i,1);C.LSEL=null;C.commit();return}
 SEL=null;C.sel=null;if(A().los)A().los();ADD=ADD&&ADD.t===t?null:{t,p:[]};MAUS=null;neu();if(ADD)C.say(TN[t]+': '+HIL[t][0]+'. Esc bricht ab.')});

/* ================= 5. Teile zum Greifen ================= */
// Wände und Öffnungen eines Geschosses im Grundriss, L Welt → Zeichnung, HB Rand
function greifGrund(lv,L,HB,um){const m=(id,s)=>{(um[id]=um[id]||[]).push(s);return flaeche(id,s)};const z=C.z20;let w='',o='';for(const q of C.M.walls){if(q.lv!==lv||q.ab)continue;C.wallPieces(q,(i,P)=>{const s=z.schneid(P.map(L),HB);if(s.length>2)w+=m(q.id,s)})}
 for(const x of C.M.open){const q=C.M.walls.find(v=>v.id===x.wall);if(!q||q.lv!==lv||q.ab||x.ab)continue;const I=C.infC.get(q.id),n=I.ly.length,P=[[x.t-x.w/2,I.d[0]],[x.t+x.w/2,I.d[0]],[x.t+x.w/2,I.d[n]],[x.t-x.w/2,I.d[n]]].map(s=>L(C.pt(I,...s))),s=z.schneid(P,HB);if(s.length>2)o+=m(x.id,s)}return w+o}
const flaeche=(id,P)=>`<g data-be="${esc(id)}" style="cursor:move">${C.z20.po(P,'#fff',0,' fill-opacity="0" pointer-events="all"')}</g>`;
C.blattEdit={an(k,a){ART[k]=a},oeffne,erg,binden,treffer,flaeche,greifGrund,neu,verlassen,cur:k=>K&&K.k===k&&C.viewMode===k?K.a:null,anOrt:()=>!!IP&&offen(),zeichnet:()=>!!ADD,ergaenzung:()=>SEL,los(){SEL=null;ADD=null;MAUS=null;C.sel=null}};
