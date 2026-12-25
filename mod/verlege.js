// mod:verlege – Laufrichtung von Parkett, Laminat und Vinyldielen (Christian 25.12.2026: «Parkett immer parallel zu den Tritten verlegen …
// die Treppe gibt vor, in welche Richtung, und dann überall so … müssen wir angeben können … in den Plänen mit Bezeichnung»).
// Eine Quelle für Plan, 3D (UV der Böden), Einteilung (mod/auswahl.js) und Beläge fürs Devis (mod/belag.js).
// 1. Projekt: M.belRi={w,t} von Hand; t=1: Winkel ab den Tritten, sonst ab Projekt-X. Ohne Angabe parallel zu den Tritten des längsten
//    geraden Treppenlaufs. Ohne geraden Lauf ist die lange Raumseite der Vorschlag, je Raum.
// 2. Raum: r.vdr = Abweichung in Grad zur Projektrichtung. r.vlp = von Hand verschobene Lage des Symbols.
// 3. Treppe im 3D: mod/treppedach.js und stufe3 in index.html, je Tritt parallel zur Trittkante (keine Einstellung).
const C=window.CAD,H=C.HOOKS,esc=s=>C.esc(String(s==null?'':s)),DEG=Math.PI/180;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=a=>Math.hypot(a[0],a[1]),mod=(a,n)=>((a%n)+n)%n,r2=v=>Math.round(v*100)/100,win=d=>mod(Math.atan2(d[1],d[0])/DEG,180);
const ART={parkett:'Parkett',laminat:'Laminat',vinyl:'Vinyl'},aussen=r=>/loggia|balkon|terrasse|sitzplatz/i.test(r.name||'');
const art=r=>ART[C.auswahl.artVon(C.bwd(r)[0])]||'';
// Unterschied zweier Richtungen, −90 < d ≤ 90
const diff=(a,b)=>{const d=mod(a-b,180);return d>90?d-180:d};
// Richtung der Tritte: quer zum geraden Lauf; mehrere Treppen und Läufe: die Richtung mit der grössten Lauflänge
function treppe(){const L=[];for(const st of C.M.stairs||[]){if(st.ab)continue;const zu=(d,l)=>{if(l<.5)return;const w=mod(win(d)+90,180),g=L.find(x=>Math.abs(diff(x.w,w))<1);if(g)g.l+=l;else L.push({w,l})};
  try{const G=C.STX.shape(st);let o=0;for(const p of G.P){if(p.k==='s'&&p.len>0)zu(G.at(o+p.len/2).d,p.len);o+=p.len}}catch(_){zu(st.dir,1)}}
 return L.length?L.reduce((a,b)=>b.l>a.l+1e-6?b:a).w:null}
function lang(r){let m=null;r.poly.forEach((a,i)=>{const d=sub(r.poly[(i+1)%r.poly.length],a),l=len(d);if(!m||l>m.l+1e-6)m={l,d}});return win(m.d)}
// Projektrichtung in Grad: {w, q:'treppe'|'hand'|'raum'}
function projekt(r){const t=treppe(),b=C.M.belRi;if(b)return{w:mod(b.w+(b.t&&t!=null?t:0),180),q:'hand',t};return t!=null?{w:t,q:'treppe',t}:{w:r?lang(r):0,q:'raum',t}}
const raum=r=>mod(projekt(r).w+(r.vdr||0),180);
const vektor=r=>{const w=raum(r)*DEG;return[Math.cos(w),Math.sin(w)]};
// Richtung in Worten, für Eigenschaften und Devis
function text(r){const p=projekt(r),w=raum(r),g=(d,n,k)=>Math.abs(d)<.5?'parallel zu '+n:Math.abs(d)>89.5?'quer zu '+n:r2(Math.abs(d))+'° zu '+n;return p.t!=null?g(diff(w,p.t),'den Treppentritten'):g(diff(w,lang(r)),'der langen Raumseite')}

/* ================= Symbol im Plan ================= */
let DR=null,AW=null;// ziehen: {r, art:'dreh'|'lage'}; AW = Raum, dessen Pfeil angeklickt ist: nur dort sind die Drehpunkte zu sehen (Christian 25.12.2026: «die blauen Punkte stören mich»)
function kasten(c,u,l,h){const v=[-u[1],u[0]],P=(a,b)=>[c[0]+u[0]*a+v[0]*b,c[1]+u[1]*a+v[1]*b];return{P,ecken:[P(-l,-h),P(l,-h),P(l,h),P(-l,h)]}}
function trifft(K,l,h,Q){for(const a of [-1,-.5,0,.5,1])for(const b of [-1,0,1])if(C.inPoly(K.P(a*l,b*h),Q))return true;return Q.some(q=>C.inPoly(q,K.ecken))}
function lageVon(r,u,mm){// freier Platz, möglichst nah beim Raumstempel: nicht auf Stempel, Apparaten, Möbeln oder Treppen
 if(r.vlp&&C.inPoly(r.vlp,r.poly))return{c:r.vlp,l:13};
 const s=r.lp&&C.inPoly(r.lp,r.poly)?r.lp:C.labelPt(r.poly),k=C.VROT||0,ex=[Math.cos(k*DEG),-Math.sin(k*DEG)],b=C.bbox(r.poly),st=Math.max(.2,Math.max(b[2]-b[0],b[3]-b[1])/28),K=[];
 const F=(C.M.symb||[]).filter(e=>e.lv===r.lv&&e.p&&!e.ab).map(e=>{try{return C.SYMB.geoS(e).box}catch(_){return null}}).filter(q=>q&&q.length>2).concat((C.M.stairs||[]).filter(t=>t.lv===r.lv).map(t=>C.stairGeo(t).poly)),ST=kasten([s[0]+ex[1]*4*mm,s[1]-ex[0]*4*mm],ex,15*mm,9*mm);
 for(let x=b[0]+st/2;x<b[2];x+=st)for(let y=b[1]+st/2;y<b[3];y+=st)K.push([x,y]);K.sort((p,q)=>len(sub(p,s))-len(sub(q,s)));
 for(const [l,frei] of [[13,1],[9,1],[13,0],[9,0]]){const L=(l+1)*mm,h=2.6*mm;for(const c of K){const B=kasten(c,u,L,h);if(!B.ecken.every(q=>C.inPoly(q,r.poly))||trifft(B,L,h,ST.ecken))continue;if(frei&&F.some(q=>trifft(B,L,h,q)))continue;return{c,l}}}
 return{c:s,l:7}}
function symbol(r){const u=vektor(r),mm=C.T(1)/C.pv.s,{c,l}=lageVon(r,u,mm),T=C.T,p=C.W2S(c),q=C.W2S([c[0]+u[0],c[1]+u[1]]);let d=sub(q,p);const n=len(d)||1;d=[d[0]/n,d[1]/n];if(d[0]<-1e-6||Math.abs(d[0])<1e-6&&d[1]>0)d=[-d[0],-d[1]];
 const wk=Math.atan2(d[1],d[0])/DEG,L=T(l),s=T(1.6),y=T(1.1),an=!C.PRINTING&&C.viewMode==='plan'&&C.tool==='sel'&&(!C.sel||C.sel===r.id)/* ist etwas anderes gewählt, gehen dessen Griffe vor; Klick auf den Pfeil wählt dann den Raum */,sel=an&&AW===r.id&&C.sel===r.id,zieh=DR&&DR.r===r.id,t=zieh&&DR.art==='dreh'?DR.wo||'':'Laufrichtung'+(l>=13?' '+art(r):'');
 return`<g data-awl="${esc(r.id)}" data-vrw="${r2(raum(r))}" transform="translate(${p[0].toFixed(2)},${p[1].toFixed(2)}) rotate(${wk.toFixed(3)})"${an?' style="cursor:move"':' pointer-events="none"'}>${an?`<title class="hint">Laufrichtung: anklicken, dann am Ende ziehen zum Drehen, in der Mitte zum Verschieben</title><rect data-vr="lage" x="${-L}" y="${-T(2.8)}" width="${2*L}" height="${T(5)}" fill="#fff" fill-opacity="0"/>`:''}<path d="M${-L} ${y}H${L}M${-L+s} ${y-s*.45}L${-L} ${y}L${-L+s} ${y+s*.45}M${L-s} ${y-s*.45}L${L} ${y}L${L-s} ${y+s*.45}" fill="none" stroke="${sel?'#0a84ff':'#111'}" stroke-width="${C.lw(.18)}" pointer-events="none"/>${t?`<text y="${y-T(.8)}" text-anchor="middle" font-size="${T(1.8)}" font-family="${C.FONT}" fill="${sel?'#0a4fa0':'#111'}" pointer-events="none">${esc(t)}</text>`:''}${an?[-L,L].map(x=>`<circle class="grip" data-vr="dreh" cx="${x}" cy="${y}" r="${sel?5:Math.min(6,L*.25)}" fill="#fff" ${sel?'stroke="#0a84ff" stroke-width="1.5"':'fill-opacity="0"'} style="cursor:grab"/>`).join(''):''}</g>`}
const zeigt=r=>!r.ab&&r.poly&&!aussen(r)&&!!art(r);
H.planDraw.push(lv=>{if(AW&&C.sel!==AW)AW=null;if(C.scale>50||C.T(2.2)<5.5&&!C.PRINTING)return'';/* herausgezoomt weg wie die Angaben im Raumstempel */let o='';for(const r of C.M.rooms)if(r.lv===lv&&zeigt(r))o+=symbol(r);return o});
const fd=id=>C.M.rooms.find(r=>r.id===id);
H.down.unshift((e,p)=>{if(e.button!==0||C.viewMode!=='plan'||C.tool!=='sel'||C.auswahl.EV)return false;const g=e.target.closest&&e.target.closest('[data-vr]'),r=g&&fd(g.closest('[data-awl]').dataset.awl);if(!r){if(AW){AW=null;C.renderPlan()}return false}AW=r.id;
 const mm=C.T(1)/C.pv.s,c=lageVon(r,vektor(r),mm).c;DR={r:r.id,art:g.dataset.vr,p,c,bew:false};if(C.sel!==r.id)C.select(r.id);else C.renderPlan();try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(!DR)return false;const r=fd(DR.r);if(!r)return false;if(!DR.bew&&len(sub(p,DR.p))*C.pv.s<3)return true;DR.bew=true;
 if(DR.art==='lage'){const c=[DR.c[0]+p[0]-DR.p[0],DR.c[1]+p[1]-DR.p[1]];if(C.inPoly(c,r.poly))r.vlp=c.map(v=>Math.round(v*1e3)/1e3)}
 else{r.vlp=r.vlp||DR.c;const d=sub(p,DR.c);if(len(d)<.05)return true;const P=projekt(r).w;let w=win(d);if(!e.altKey){// Fang: Projektrichtung, quer, 45°, Raumwände; sonst ganze Grad. Alt = frei
   const t=treppe(),K=[P,P+90,P+45,P-45];if(t!=null)K.push(t,t+90);r.poly.forEach((a,i)=>{const k=sub(r.poly[(i+1)%r.poly.length],a);if(len(k)>.4)K.push(win(k),win(k)+90)});let b=null;for(const k of K){const x=Math.abs(diff(w,k));if(x<4&&(!b||x<b.x))b={x,k}}w=b?b.k:P+Math.round(diff(w,P))}
  setzen(r,diff(w,P));DR.wo=wohin(r)}
 C.renderPlan();return true});
H.up.unshift(()=>{if(!DR)return false;const {bew:b,art:a,r:id}=DR,r=fd(id);DR=null;if(b){C.commit();C.renderPlan();C.renderProps();if(a==='dreh'&&r&&r.vdr)C.say('Laufrichtung nur in diesem Raum gedreht. Rechts «Für alle Räume» übernimmt sie überall.')}return true});
H.modelSet.push(()=>{DR=AW=null});
function setzen(r,g){g=r2(diff(g,0));if(Math.abs(g)<.05)delete r.vdr;else r.vdr=g}
// Beim Drehen über dem Pfeil: wo die Richtung eingerastet ist, sonst der Winkel zu den Tritten bzw. zur Projektrichtung
function wohin(r){const w=raum(r),t=treppe(),e=(a)=>Math.abs(diff(w,a))<.06;if(t!=null&&e(t))return'parallel zu den Tritten';if(t!=null&&e(t+90))return'quer zu den Tritten';let o='';r.poly.forEach((a,i)=>{const k=sub(r.poly[(i+1)%r.poly.length],a);if(len(k)>.4&&e(win(k)))o='parallel zur Wand'});return o||r2(Math.abs(diff(w,t!=null?t:projekt(r).w)))+'°'}
function alle(r){const w=raum(r),t=treppe();C.M.belRi=t!=null?{w:r2(diff(w,t)),t:1}:{w:r2(w)};if(t!=null&&Math.abs(C.M.belRi.w)<.05)delete C.M.belRi;for(const x of C.M.rooms)delete x.vdr}

/* ================= Eigenschaften rechts (mod/auswahl.js bodenProps) ================= */
function props(r){if(!zeigt(r))return'';const p=projekt(r),ab=r.vdr||0;return`<p class="sub" style="margin-top:10px"><b>Laufrichtung ${art(r)}</b></p><p class="sub">${esc(text(r))}. ${ab?'Nur dieser Raum.':p.q==='raum'?'Vorschlag, im Projekt ist noch nichts festgelegt.':p.q==='treppe'?'Gilt für alle Räume, nach der Treppe.':'Gilt für alle Räume, von Hand festgelegt.'}</p>`+
 C.row('Drehen °',`<input type="number" step="1" data-vrg value="${r2(ab)}" title="Abweichung dieses Raums von der Projektrichtung">`)+
 `<div class="btns"><button class="ib" data-vrk="90">90° drehen</button>${ab||p.q==='raum'?'<button class="ib" data-vrk="alle">Für alle Räume</button>':''}${ab?'<button class="ib" data-vrk="projekt">Wie übrige Räume</button>':''}${p.q==='hand'?`<button class="ib" data-vrk="auto">${p.t!=null?'Nach der Treppe':'Nach Raumseite'}</button>`:''}</div>`}
const P=document.querySelector('#props'),cur=()=>C.viewMode==='nz'?((C.nasszelle.akt()||{}).E?C.nasszelle.geo(C.nasszelle.akt().E).r:null):fd(C.sel),fertig=()=>{C.commit();C.renderPlan();C.renderProps()};
P.addEventListener('change',e=>{if(e.target.dataset.vrg===undefined)return;const r=cur(),n=parseFloat(e.target.value);if(!r)return;setzen(r,isFinite(n)?n:0);fertig()});
P.addEventListener('click',e=>{const b=e.target.closest('[data-vrk]'),r=b&&cur();if(!r)return;const k=b.dataset.vrk;
 if(k==='90')setzen(r,(r.vdr||0)+90);else if(k==='projekt')delete r.vdr;else if(k==='auto')delete C.M.belRi;else alle(r);fertig();
 if(k==='alle')C.say('Laufrichtung gilt jetzt für alle Räume.')});
C.verlege={projekt,raum,vektor,text,props,treppe,zeigt,ART};
