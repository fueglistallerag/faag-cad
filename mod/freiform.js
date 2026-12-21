// mod:freiform – Freiform (Werkzeug J) als Rechteck, Kreis oder Vieleck, über mehrere Geschosse, mit Bezeichnung.
// Christian 12.2026: «wie 'n Viereck machen, mit Shift gerade Linie, Grösse definieren von dieser Freiform, dann eine
// Extrusion daraus machen, über alle Stöcke ziehen und eine Bezeichnung geben wie Schacht, dann ist klar, dass dort der
// Schacht durchgeht.»
// Baut auf der Freiform aus mod/team.js auf (C.M.forms, Präfix FF). Zusätzliche Felder einer Freiform:
//   art: 'koerper' | 'schacht'   (ohne art = alte Freiform, zeichnet weiter mod/team.js)
//   lv1: oberstes Geschoss (lv = unterstes). Gesetzt = Höhe folgt den Geschossen (z0=0, h bis OK oberstes Geschoss).
//   offen: Schacht geht auch durch die Decke über dem obersten Geschoss (z.B. bis über Dach).
//   form:'rund', d: Kreis (wie mod/inline.js).
// Schacht: spart die Decken aller durchlaufenen Geschosse aus (HOOKS.holes → Grundriss, Schnitt, 3D),
// Grundriss mit Diagonalkreuz (SIA 400) und Bezeichnung in jedem Geschoss, Schnitt mit Bezeichnung.
const C=window.CAD;const H=C.HOOKS;
C.freiform=true;// mod/team.js blendet damit seinen alten Werkzeughinweis aus
const $=s=>document.querySelector(s);
const esc=s=>C.esc(String(s??''));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const r4=v=>+v.toFixed(5)/* mod:genau 0.01 mm */,cmv=x=>Math.round(x*100);
const bbox=P=>{const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
const rectP=(a,b)=>[[Math.min(a[0],b[0]),Math.min(a[1],b[1])],[Math.max(a[0],b[0]),Math.min(a[1],b[1])],[Math.max(a[0],b[0]),Math.max(a[1],b[1])],[Math.min(a[0],b[0]),Math.max(a[1],b[1])]];
const circP=(c,d,n=32)=>{const P=[];for(let i=0;i<n;i++){const a=i/n*2*Math.PI;P.push([r4(c[0]+d/2*Math.cos(a)),r4(c[1]+d/2*Math.sin(a))])}return P};
const isRect=P=>P.length===4&&P.every((p,i)=>{const q=P[(i+1)%4];return Math.abs(p[0]-q[0])<1e-6||Math.abs(p[1]-q[1])<1e-6});
const NAMEN=['Schacht','Steigzone','Lüftungsschacht','Lift','Sonderbauteil'];
const FORMEN=[['rect','Rechteck'],['rund','Kreis'],['poly','Vieleck']];
const forms=()=>C.M.forms||[];
const mine=f=>f&&!!f.art;
const LV=()=>C.M.levels;
const li=id=>LV().findIndex(l=>l.id===id);
// Geschossbereich einer Freiform als Indizes
function span(f){const a=li(f.lv);if(!f.lv1)return[a,a];const b=li(f.lv1);if(b<0)return[a,a];return[Math.min(a,b),Math.max(a,b)]}
function sync(f){if(!f.lv1)return;const [a,b]=span(f),L0=LV()[a],L1=LV()[b];if(!L0||!L1)return;if(LV()[a].id!==f.lv){f.lv1=f.lv;f.lv=L0.id}// Reihenfolge richten
 f.z0=0;f.h=r4(L1.z+L1.h-L0.z)}
const syncAll=()=>{for(const f of forms())if(mine(f))sync(f)};
function sizeTxt(f){if(f.form==='rund'&&f.d)return 'Ø '+cmv(f.d);const b=bbox(f.poly);return (isRect(f.poly)?'':'Polygon ')+cmv(b[2]-b[0])+'×'+cmv(b[3]-b[1])}
function spanTxt(f){const [a,b]=span(f),L=LV();if(a<0)return '';return a===b?L[a].name:L[a].name+' bis '+L[b].name+(f.offen&&f.art==='schacht'?' (oben offen)':'')}

/* ---------- Grösse lesen ---------- */
// «1.20 x 0.80», «120x80», «Ø 0.80», «r 0.40», «0.4»
function parse(s0,form){const s=String(s0||'').trim().toLowerCase().replace(/,/g,'.');if(!s)return null;
 const r=s.match(/^r\s*=?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m)?$/);
 if(r){let v=+r[1];v=r[2]==='mm'?v/1000:r[2]==='cm'?v/100:r[2]==='m'?v:(r[1].includes('.')&&v<10?v:v>=10?v/100:v);return v>=.01&&v<=40?{rund:true,a:2*v}:null}
 const v=C.parseSize?C.parseSize(s):null;if(!v)return null;
 if(form==='rund'&&!v.rund)return{rund:true,a:2*v.a};// beim Kreis ist eine nackte Zahl der Radius
 return v}

/* ---------- Eingabefeld am Cursor ---------- */
let FLD=null;
const inp=document.createElement('input');inp.id='ffIn';inp.setAttribute('autocomplete','off');inp.spellcheck=false;inp.setAttribute('list','ffNamen');
const hintEl=document.createElement('div');hintEl.id='ffInHint';
const dl=document.createElement('datalist');dl.id='ffNamen';dl.innerHTML=NAMEN.map(n=>`<option value="${n}">`).join('');document.body.appendChild(dl);
{const st=document.createElement('style');st.textContent=`#ffIn{position:absolute;z-index:9;display:none;border:1.5px solid #0a84ff;border-radius:3px;background:#fff;padding:0 5px;font-size:13px;height:24px;box-shadow:0 2px 10px #0a84ff33;outline:none;box-sizing:border-box}
#ffInHint{position:absolute;z-index:9;display:none;font:11px/1.3 system-ui,sans-serif;color:#555;background:#fffd;border-radius:3px;padding:1px 4px;pointer-events:none;white-space:nowrap}
.ffo{display:flex;flex-direction:column;gap:6px;padding:2px 0}.ffo .seg{display:flex;gap:3px}.ffo .seg button{flex:1;border:1px solid #d5dbe2;background:#fff;border-radius:6px;padding:5px 2px;font-size:12px;cursor:pointer}
.ffo .seg button.on{background:#0a84ff;color:#fff;border-color:#0a84ff}.ffo label{font-size:11.5px;color:#6b7280}.ffo .r{display:flex;gap:4px;align-items:center}.ffo select,.ffo input{font-size:12px;min-width:0;flex:1}
.ffchips{display:flex;flex-wrap:wrap;gap:3px;margin:2px 0 4px}.ffchips button{border:1px solid #d5dbe2;background:#fff;border-radius:10px;padding:1px 7px;font-size:11.5px;cursor:pointer}.ffchips button.on{border-color:#0a84ff;color:#0a84ff}`;document.head.appendChild(st)}
function fldOpen(o){const pl=$('#plan');if(!pl)return;if(inp.parentNode!==pl){pl.appendChild(inp);pl.appendChild(hintEl)}
 const R=pl.getBoundingClientRect();FLD=o;Object.assign(inp.style,{display:'block',left:Math.round(o.x-R.left)+'px',top:Math.round(o.y-R.top)+'px',width:(o.w||110)+'px'});
 inp.value=o.value||'';inp.placeholder=o.ph||'';if(o.names)inp.setAttribute('list','ffNamen');else inp.removeAttribute('list');
 hintEl.textContent=o.hint||'';Object.assign(hintEl.style,{display:o.hint?'block':'none',left:Math.round(o.x-R.left)+'px',top:Math.round(o.y-R.top+27)+'px'});
 inp.focus();inp.select()}
function fldClose(){FLD=null;inp.style.display='none';hintEl.style.display='none';if(document.activeElement===inp)inp.blur()}
inp.addEventListener('keydown',e=>{if(!FLD)return;e.stopPropagation();
 if(e.key==='Enter'){e.preventDefault();const f=FLD;if(f.enter&&f.enter(inp.value)===true)return;fldClose();return}
 if(e.key==='Escape'){e.preventDefault();const f=FLD;fldClose();f.cancel&&f.cancel();return}});
inp.addEventListener('input',()=>{if(FLD&&FLD.input)FLD.input(inp.value)});
inp.addEventListener('blur',()=>{if(!FLD)return;if(FLD.keep){setTimeout(()=>{if(FLD&&FLD.keep&&document.activeElement===document.body)inp.focus()},0);return}const f=FLD;fldClose();f.blur&&f.blur(inp.value)});
inp.addEventListener('pointerdown',e=>e.stopPropagation());

/* ---------- Werkzeugoptionen ---------- */
const OPT={form:'poly',art:'koerper',name:'Sonderbauteil',von:'',bis:''};// von/bis leer = aktuelles Geschoss
function lvSel(k,v){return `<select data-ffo="${k}"><option value="">aktuelles (${esc(C.lvOf(C.M.cur).name)})</option>${LV().map(l=>`<option value="${l.id}" ${v===l.id?'selected':''}>${esc(l.name)}</option>`).join('')}</select>`}
H.toolOpt.push(t=>{if(t!=='ff')return '';
 return `<div class="ffo"><h4>Freiform</h4>
 <div class="seg">${FORMEN.map(([k,n])=>`<button data-ffo="form:${k}" class="${OPT.form===k?'on':''}">${n}</button>`).join('')}</div>
 <div class="seg"><button data-ffo="art:koerper" class="${OPT.art==='koerper'?'on':''}">Körper</button><button data-ffo="art:schacht" class="${OPT.art==='schacht'?'on':''}">Aussparung/Schacht</button></div>
 <label>Bezeichnung</label><input data-ffo="name" list="ffNamen" value="${esc(OPT.name)}">
 <div class="r"><label>von</label>${lvSel('von',OPT.von)}</div><div class="r"><label>bis</label>${lvSel('bis',OPT.bis)}</div>
 <div class="seg"><button data-ffo="alle">Über alle Geschosse</button></div>
 <p class="sub">${OPT.form==='rect'?'Erste Ecke klicken, dann zweite Ecke oder Grösse tippen (1.20 x 0.80) + Enter.':OPT.form==='rund'?'Mittelpunkt klicken, dann Radius tippen (0.40) oder Ø 0.80 + Enter – oder Randpunkt klicken.':'Ecken klicken, Länge tippen + Enter. Doppelklick, Enter oder Klick auf den ersten Punkt beendet.'} Shift = rechtwinklig.</p></div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-ffo]');if(!b)return;const v=b.dataset.ffo;
 if(v.startsWith('form:')){OPT.form=v.slice(5);cancel()}
 else if(v.startsWith('art:')){OPT.art=v.slice(4);if(NAMEN.includes(OPT.name))OPT.name=OPT.art==='schacht'?'Schacht':'Sonderbauteil'}
 else if(v==='alle'){OPT.von=LV()[0].id;OPT.bis=LV()[LV().length-1].id}
 C.toolOpt();C.renderPlan()});
document.addEventListener('change',e=>{const t=e.target;if(!t.matches)return;
 if(t.matches('select[data-ffo],input[data-ffo]')){OPT[t.dataset.ffo]=t.value;if(t.dataset.ffo==='name'&&/schacht|steigzone|lift/i.test(t.value)&&OPT.art!=='schacht'){OPT.art='schacht';C.toolOpt()}return}});

/* ---------- Zeichnen ---------- */
let D=null;// {pts:[..], cur, v (getippte Grösse)}
let LT=0,LXY=[0,0];
function snap(p,e){let q;try{const s=C.snapPoint(p,{faces:true,ends:true});q=s&&(s.p||(Array.isArray(s)?s:null))}catch(_){q=null}
 if(!q){const g=C.gs();q=[Math.round(p[0]/g)*g,Math.round(p[1]/g)*g]}else q=[q[0],q[1]];
 if(e&&e.shiftKey&&D&&D.pts.length&&OPT.form!=='rund'){const a=D.pts[D.pts.length-1],d=sub(p,a);// rechtwinklig: nur die Richtung, Länge vom Cursor
  if(OPT.form==='rect'){const s=Math.max(Math.abs(d[0]),Math.abs(d[1]));q=[a[0]+Math.sign(d[0]||1)*s,a[1]+Math.sign(d[1]||1)*s]}// Quadrat
  else q=Math.abs(d[0])>=Math.abs(d[1])?[q[0],a[1]]:[a[0],q[1]]}
 return q}
function dirOf(){const P=D.pts,a=P[P.length-1];if(!D.cur)return[1,0];const d=sub(D.cur,a);if(len(d)<1e-6)return[1,0];const st=D.shift?Math.PI/2:Math.PI/12;const an=Math.round(Math.atan2(d[1],d[0])/st)*st;return[Math.cos(an),Math.sin(an)]}
function cancel(){D=null;fldClose();C.renderPlan()}
function rectFrom(a,q,v){const sx=q&&q[0]<a[0]?-1:1,sy=q&&q[1]<a[1]?-1:1,L=v.a,B=v.b||v.a;return rectP(a,[a[0]+sx*L,a[1]+sy*B])}
function range(){const cur=C.M.cur;let a=li(OPT.von||cur),b=li(OPT.bis||cur);if(a<0)a=li(cur);if(b<0)b=li(cur);return a<=b?[a,b]:[b,a]}
function create(poly,extra={}){const [a,b]=range(),L=LV();poly=poly.map(p=>[r4(p[0]),r4(p[1])]);
 const f={id:C.nid('FF'),lv:L[a].id,lv1:L[b].id,poly,z0:0,h:1,top:1,mat:'beton',name:(OPT.name||'').trim()||(OPT.art==='schacht'?'Schacht':'Sonderbauteil'),art:OPT.art,...extra};
 if(C.polyArea(f.poly)<0)f.poly.reverse();sync(f);(C.M.forms=C.M.forms||[]).push(f);D=null;fldClose();C.commit();C.setTool('sel');C.select(f.id);
 const onCur=li(C.M.cur)>=a&&li(C.M.cur)<=b;
 C.say(`${f.name} ${sizeTxt(f)} gesetzt (${spanTxt(f)})${f.art==='schacht'?', Decken ausgespart':''}.${onCur?'':' Liegt nicht im aktuellen Geschoss.'} Rechts Bezeichnung und Geschosse ändern.`);return f}
function finishPoly(){if(!D||D.pts.length<3){C.say('Vieleck: mindestens drei Punkte.');return}create(D.pts)}
const fAt=e=>({x:e.clientX+16,y:e.clientY+12});
function openFld(e,first){const at=e?fAt(e):D.at;D.at=at;
 if(OPT.form==='rect')fldOpen({...at,w:110,value:first||'',ph:'1.20 x 0.80',keep:true,hint:'Länge × Breite + Enter · oder zweite Ecke klicken · Esc',
  input:v=>{D&&(D.v=parse(v,'rect'));C.renderPlan()},
  enter:v=>{const s=parse(v,'rect');if(!s){C.say('Grösse nicht erkannt, z.B. 1.20 x 0.80 oder 120x80.');return true}
   if(s.rund)create(circP(D.pts[0],s.a),{form:'rund',d:s.a});else create(rectFrom(D.pts[0],D.cur,s));return true},cancel});
 else if(OPT.form==='rund')fldOpen({...at,w:96,value:first||'',ph:'r 0.40 / Ø 0.80',keep:true,hint:'Radius (0.40) oder Ø 0.80 + Enter · oder Randpunkt klicken · Esc',
  input:v=>{D&&(D.v=parse(v,'rund'));C.renderPlan()},
  enter:v=>{const s=parse(v,'rund');if(!s){C.say('Radius nicht erkannt, z.B. 0.40 oder Ø 0.80.');return true}create(circP(D.pts[0],s.a),{form:'rund',d:s.a});return true},cancel});
 else fldOpen({...at,w:90,value:first||'',ph:'Länge',keep:true,hint:'Länge + Enter · Enter leer = fertig · Esc',
  input:()=>C.renderPlan(),
  enter:v=>{if(!String(v).trim()){finishPoly();return true}const s=C.parseSize?C.parseSize(v):null;if(!s){C.say('Länge nicht erkannt, z.B. 1.20 oder 120.');return true}
   const a=D.pts[D.pts.length-1];D.pts.push(add(a,mul(dirOf(),s.a)));inp.value='';C.renderPlan();return true},cancel})}
H.down.unshift((e,p)=>{if(C.tool!=='ff'||C.viewMode!=='plan'||e.button!==0)return false;e.preventDefault();
 const now=Date.now(),dbl=now-LT<450&&Math.hypot(e.clientX-LXY[0],e.clientY-LXY[1])<6;LT=now;LXY=[e.clientX,e.clientY];
 if(!D){D={pts:[snap(p,null)],cur:null};openFld(e);C.renderPlan();return true}
 const q=snap(p,e),a=D.pts[0];D.shift=e.shiftKey;
 if(OPT.form==='rect'){if(D.v&&inp.value.trim()&&!dbl){D.v.rund?create(circP(a,D.v.a),{form:'rund',d:D.v.a}):create(rectFrom(a,q,D.v));return true}
  if(Math.abs(q[0]-a[0])<.05||Math.abs(q[1]-a[1])<.05){C.say('Das Rechteck ist zu schmal.');return true}create(rectP(a,q));return true}
 if(OPT.form==='rund'){const d=2*len(sub(q,a));if(d<.05){C.say('Der Kreis ist zu klein.');return true}create(circP(a,d),{form:'rund',d:r4(d)});return true}
 if(dbl){if(D.pts.length>=3)finishPoly();return true}
 if(D.pts.length>=3&&len(sub(q,D.pts[0]))*C.pv.s<8){finishPoly();return true}
 if(len(sub(q,D.pts[D.pts.length-1]))>.02)D.pts.push(q);inp.value='';C.renderPlan();if(!FLD)openFld(e);return true});
H.move.unshift((e,p)=>{if(C.tool!=='ff'||!D)return false;D.shift=e.shiftKey;D.cur=snap(p,e);C.renderPlan();return false});
H.dbl.unshift(()=>{if(C.tool!=='ff')return false;if(D&&OPT.form==='poly'&&D.pts.length>=3)finishPoly();return true});
H.keys.unshift((e,k)=>{if(C.tool!=='ff')return false;
 if(k==='escape'){if(D)cancel();else C.setTool('sel');return true}
 if(k==='enter'){if(D&&OPT.form==='poly')finishPoly();return true}
 if(D&&/^[0-9.,øØr]$/.test(e.key)){openFld(null,e.key);inp.dispatchEvent(new Event('input'));return true}
 return false});
H.refresh.push(()=>{if(C.tool!=='ff'&&D){D=null;if(FLD&&FLD.keep)fldClose()}});

/* ---------- Grundriss ---------- */
const pts=P=>P.map(C.P).join(' ');
function planOf(f,lv){const [a,b]=span(f),k=li(lv);if(k<a||k>b)return '';
 const on=C.sel===f.id||C.hl.has(f.id),col=on?'#0a84ff':f.ab?'#d4a017':'#111',T=C.T,fs=Math.max(9,T(2.5));
 let o=`<g data-id="${f.id}" data-ff="${f.art}">`;
 if(f.art==='schacht'){const cid=`ffc_${f.id}_${lv}`,B=bbox(f.poly),c=[[B[0],B[1]],[B[2],B[1]],[B[2],B[3]],[B[0],B[3]]].map(C.W2S);
  o+=`<clipPath id="${cid}"><polygon points="${pts(f.poly)}"/></clipPath><polygon points="${pts(f.poly)}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.35)}"/>`+
   `<path d="M${c[0][0].toFixed(1)} ${c[0][1].toFixed(1)}L${c[2][0].toFixed(1)} ${c[2][1].toFixed(1)}M${c[1][0].toFixed(1)} ${c[1][1].toFixed(1)}L${c[3][0].toFixed(1)} ${c[3][1].toFixed(1)}" clip-path="url(#${cid})" stroke="${col}" stroke-width="${C.lw(.18)}" pointer-events="none" data-ffkreuz="1"/>`}
 else o+=`<polygon points="${pts(f.poly)}" fill="${C.fillOf(f.mat||'beton')}" stroke="${col}" stroke-width="${C.lw(.5)}"/>`;
 // Bezeichnung: Mitte, mit weissem Grund, anklickbar zum Ändern
 const m=C.W2S(C.centroid(f.poly)),w=Math.max(String(f.name||'').length,1)*fs*.56+fs*.6;
 if(f.name&&fs>=6)o+=`<rect x="${(m[0]-w/2).toFixed(1)}" y="${(m[1]-fs*.72).toFixed(1)}" width="${w.toFixed(1)}" height="${(fs*1.44).toFixed(1)}" fill="#fff" fill-opacity=".9" pointer-events="none"/>`+
  `<text data-ffn="${f.id}" x="${m[0].toFixed(1)}" y="${m[1].toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="${on?'#0a84ff':'#222'}" style="cursor:text">${esc(f.name)}</text>`;
 return o+'</g>'}
function preview(lv){if(C.tool!=='ff'||!D||lv!==C.M.cur)return '';const st='fill="rgba(10,132,255,.08)" stroke="#0a84ff" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"';const a=D.pts[0],q=D.cur;let o='',P=null,lab='';
 const typed=D.v&&FLD&&inp.value.trim()?D.v:null;
 if(OPT.form==='rect'){if(typed)P=typed.rund?circP(a,typed.a):rectFrom(a,q,typed);else if(q)P=rectP(a,q);if(P){const B=bbox(P);lab=typed&&typed.rund?'Ø '+cmv(typed.a):cmv(B[2]-B[0])+'×'+cmv(B[3]-B[1])}}
 else if(OPT.form==='rund'){const d=typed?typed.a:q?2*len(sub(q,a)):0;if(d>.01){P=circP(a,d);lab='Ø '+cmv(d)+' · r '+cmv(d/2)}}
 else{const L=D.pts[D.pts.length-1];let nx=q;if(FLD&&inp.value.trim()){const s=C.parseSize?C.parseSize(inp.value):null;if(s)nx=add(L,mul(dirOf(),s.a))}
  const Q=nx?D.pts.concat([nx]):D.pts;o+=`<polyline points="${pts(Q)}" ${st.replace('rgba(10,132,255,.08)','none')}/>`+(D.pts.length>=2?`<polygon points="${pts(Q)}" fill="rgba(10,132,255,.08)" stroke="none" pointer-events="none"/>`:'');
  if(nx){const m=C.W2S(mul(add(L,nx),.5));o+=`<text x="${m[0]}" y="${m[1]-8}" text-anchor="middle" font-size="12" fill="#0a84ff" pointer-events="none">${cmv(len(sub(nx,L)))}</text>`}}
 if(P){o+=`<polygon points="${pts(P)}" ${st}/>`;const B=bbox(P),c=C.W2S([(B[0]+B[2])/2,B[3]]);o+=`<text x="${c[0]}" y="${c[1]-8}" text-anchor="middle" font-size="12" fill="#0a84ff" pointer-events="none">${lab}</text>`}
 o+=D.pts.map((p,i)=>{const s=C.W2S(p);return `<circle cx="${s[0]}" cy="${s[1]}" r="${i===0&&D.pts.length>=3?6:3.5}" fill="${i===0&&D.pts.length>=3?'#fff':'#0a84ff'}" stroke="#0a84ff" stroke-width="1.5" pointer-events="none"/>`}).join('');
 return o}
H.planDraw.unshift(()=>{syncAll();return ''});
H.planDraw.push(lv=>forms().filter(mine).map(f=>planOf(f,lv)).join('')+preview(lv));
H.build3.unshift(()=>syncAll());

/* ---------- Decken aussparen ---------- */
// Haken holes(lvId): Rechtecke, die die Decke über diesem Geschoss aussparen
H.holes.push(id=>{const k=li(id);if(k<0)return[];const out=[];for(const f of forms()){if(f.art!=='schacht'||!f.poly||f.poly.length<3)continue;const [a,b]=span(f);if(k>=a&&(k<b||(k===b&&f.offen)))out.push(bbox(f.poly))}return out});

/* ---------- Schnitt ---------- */
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut)return '';const E=D.E,U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp=E.Dp||(q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1])/* mod:schnitt2 */;let o='';
 for(const f of forms().filter(mine)){const P=f.poly,us=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U(add(a,mul(sub(b,a),t))))}}
  if(us.length<2)continue;const u0=Math.min(...us),u1=Math.max(...us);const [a,b]=span(f),L=LV();const z0=L[a].z+(f.z0||0),z1=f.lv1?L[b].z+L[b].h+(f.offen&&f.art==='schacht'?.3:0):z0+(f.h||1);
  const A=C.W2S([u0,z1]),B=C.W2S([u1,z0]),x=Math.min(A[0],B[0]),y=Math.min(A[1],B[1]),w=Math.abs(B[0]-A[0]),h=Math.abs(B[1]-A[1]),on=C.sel===f.id||C.hl.has(f.id),col=on?'#0a84ff':'#111';
  if(f.art==='schacht')o+=`<rect data-id="${f.id}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${C.lw(.18)}" stroke-dasharray="${C.T(3)} ${C.T(1.5)}" pointer-events="none"/>`;
  else o+=`<rect data-id="${f.id}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${C.fillOf(f.mat||'beton')}" stroke="${col}" stroke-width="${C.lw(.5)}" pointer-events="none"/>`;
  const fs=Math.max(9,C.T(2.5));if(f.name){// Bezeichnung senkrecht in der Mitte, wenn schmal; sonst waagrecht
   const cx=x+w/2,cy=y+h/2,vert=w<String(f.name).length*fs*.6;o+=`<text data-ffs="${f.id}" x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="${col}" ${vert?`transform="rotate(-90 ${cx.toFixed(1)} ${cy.toFixed(1)})"`:''} paint-order="stroke" stroke="#fff" stroke-width="3" pointer-events="none">${esc(f.name)}</text>`}}
 return o});

/* ---------- Bezeichnung im Plan ändern ---------- */
function nameEdit(id,el){const f=C.findAny(id);if(!f)return;const r=el.getBoundingClientRect();
 fldOpen({x:(r.left+r.right)/2-70,y:(r.top+r.bottom)/2-12,w:140,value:f.name||'',names:true,hint:'Bezeichnung + Enter · Vorschläge: '+NAMEN.join(', '),
  enter:v=>{setName(f,v);return false},blur:v=>setName(f,v)})}
function setName(f,v){const t=String(v||'').trim();if(!t||t===f.name)return;f.name=t;if(!f.art)f.art='koerper';C.commit();C.select(f.id);C.say('Bezeichnung: '+t+'.')}
H.down.unshift((e,p)=>{if(e.button!==0||C.viewMode!=='plan'||C.tool!=='sel')return false;const t=e.target.closest&&e.target.closest('[data-ffn]');if(!t)return false;
 const id=t.dataset.ffn;if(C.sel!==id)return false;NP={id,x:e.clientX,y:e.clientY};return false});// Ziehen bleibt möglich: Feld erst beim Loslassen ohne Bewegung
let NP=null;
H.up.unshift(e=>{const n=NP;NP=null;if(!n||Math.hypot(e.clientX-n.x,e.clientY-n.y)>4)return false;
 setTimeout(()=>{const el=C.svg.querySelector(`[data-ffn="${n.id}"]`);if(el&&C.sel===n.id)nameEdit(n.id,el)},0);return false});

/* ---------- Eigenschaften (unter den Feldern aus mod/team.js) ---------- */
H.propsAdd.push((el,sel)=>{if(!el||!sel||C.kindOf(sel)!=='forms'||!el.poly)return '';const f=el,[a,b]=span(f),L=LV(),art=f.art||'koerper';
 const opt=(k,i)=>`<select data-ffx="${k}">${L.map((l,j)=>`<option value="${l.id}" ${j===i?'selected':''}>${esc(l.name)}</option>`).join('')}</select>`;
 return `<p class="ttl" style="margin-top:10px">Ausdehnung und Bezeichnung</p>
 <div class="ffchips">${NAMEN.map(n=>`<button data-ffb="name:${n}" class="${f.name===n?'on':''}">${n}</button>`).join('')}</div>
 <div class="row"><label>Art</label><select data-ffx="art"><option value="koerper" ${art==='koerper'?'selected':''}>Körper (massiv)</option><option value="schacht" ${art==='schacht'?'selected':''}>Aussparung/Schacht</option></select></div>
 <div class="row"><label>Von Geschoss</label>${opt('von',a)}</div><div class="row"><label>Bis Geschoss</label>${opt('bis',b)}</div>
 ${art==='schacht'?`<div class="row"><label>Oben offen</label><input type="checkbox" data-ffx="offen" ${f.offen?'checked':''} title="auch durch die Decke über dem obersten Geschoss"></div>`:''}
 <div class="row"><label>Grösse</label><input data-ffx="groesse" value="${esc(sizeTxt(f).replace('Polygon ',''))}" title="z.B. 120×80, 1.20 x 0.80, Ø 80"></div>
 <div class="btns"><button class="ib" data-ffb="alle">Über alle Geschosse</button></div>
 <p class="sub">${esc(spanTxt(f))}${art==='schacht'?' · Decken ausgespart, im Grundriss mit Diagonalkreuz (SIA 400)':''}${f.lv1?' · Höhe folgt den Geschossen':''}</p>`});
function alle(f){const L=LV();f.lv=L[0].id;f.lv1=L[L.length-1].id;if(!f.art)f.art='koerper';sync(f);C.commit();C.select(f.id);C.say(`${f.name||'Freiform'} geht jetzt über alle Geschosse (${spanTxt(f)}).`)}
function resize(f,s){if(!s)return 'Grösse nicht erkannt, z.B. 120×80, 1.20 x 0.80 oder Ø 80.';const B=bbox(f.poly),c=[(B[0]+B[2])/2,(B[1]+B[3])/2];
 if(s.rund){f.poly=circP(c,s.a);f.form='rund';f.d=r4(s.a);return ''}
 const W=s.a,Hh=s.b||s.a;if(f.form==='rund'||!isRect(f.poly))f.poly=rectP([c[0]-W/2,c[1]-Hh/2],[c[0]+W/2,c[1]+Hh/2]).map(p=>[r4(p[0]),r4(p[1])]);
 else f.poly=rectP([B[0],B[1]],[B[0]+W,B[1]+Hh]).map(p=>[r4(p[0]),r4(p[1])]);delete f.form;delete f.d;return ''}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-ffb]');if(!b)return;const f=C.findAny(C.sel);if(!f||C.kindOf(C.sel)!=='forms')return;const v=b.dataset.ffb;
 if(v==='alle')return alle(f);
 if(v.startsWith('name:')){f.name=v.slice(5);if(!f.art)f.art='koerper';if(/schacht|steigzone|lift/i.test(f.name))f.art='schacht';C.commit();C.select(f.id);C.say('Bezeichnung: '+f.name+(f.art==='schacht'?' (Aussparung, Decken ausgespart).':'.'))}});
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('[data-ffx]'))return;const f=C.findAny(C.sel);if(!f||C.kindOf(C.sel)!=='forms')return;const k=t.dataset.ffx,L=LV();
 if(!f.art)f.art='koerper';
 if(k==='art')f.art=t.value;
 else if(k==='von'||k==='bis'){const [a,b]=span(f);let na=k==='von'?li(t.value):a,nb=k==='bis'?li(t.value):b;if(na>nb)[na,nb]=[nb,na];f.lv=L[na].id;f.lv1=L[nb].id;sync(f)}
 else if(k==='offen')f.offen=t.checked||undefined;
 else if(k==='groesse'){const err=resize(f,parse(t.value,f.form==='rund'?'rund':'rect'));if(err){C.say(err);return}}
 C.commit();C.select(f.id)});
// Höhe oder Unterkante von Hand (Felder aus mod/team.js): Höhe folgt nicht mehr den Geschossen
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('[data-tf="h"],[data-tf="z0"]'))return;const f=C.findAny(C.sel);if(f&&f.lv1){if(f.lv1!==f.lv){/* bleibt im untersten Geschoss */}delete f.lv1}},true);

/* ---------- Rechtsklick ---------- */
H.ctx=H.ctx||[];
H.ctx.push((el,id)=>{if(!id||C.kindOf(id)!=='forms'||!el||!el.poly)return[];const L=LV(),[a,b]=span(el),o=[];
 if(!(a===0&&b===L.length-1&&el.lv1))o.push({t:'Über alle Geschosse ziehen',f:()=>alle(el)});
 if(el.lv1&&a!==b)o.push({t:'Nur dieses Geschoss',f:()=>{el.lv=C.M.cur;el.lv1=C.M.cur;sync(el);C.commit();C.select(el.id);C.say((el.name||'Freiform')+' nur noch im '+C.lvOf(C.M.cur).name+'.')}});
 o.push({t:(el.art==='schacht'?'Als Körper (massiv)':'Als Aussparung/Schacht'),f:()=>{el.art=el.art==='schacht'?'koerper':'schacht';if(!el.lv1){el.lv1=el.lv;sync(el)}C.commit();C.select(el.id);C.say(el.art==='schacht'?'Aussparung: Decken ausgespart.':'Körper (massiv).')}});
 return o});

/* ---------- Befehlszeile ---------- */
H.commands.push(s=>{let m=s.match(/^(schacht|freiform)\s+(rechteck|kreis|vieleck)$/);if(m){OPT.form={rechteck:'rect',kreis:'rund',vieleck:'poly'}[m[2]];if(m[1]==='schacht'){OPT.art='schacht';OPT.name='Schacht'}C.setTool('ff');C.toolOpt();return 'Freiform '+m[2]+': in den Grundriss klicken.'}
 if(/^(schacht|aussparung) über alle geschosse$|^über alle geschosse( ziehen)?$/.test(s)){const f=C.findAny(C.sel);if(f&&C.kindOf(C.sel)==='forms'){if(/schacht|aussparung/.test(s))f.art='schacht';alle(f);return 'Über alle Geschosse.'}return 'Zuerst eine Freiform wählen.'}
 return null});

C.ffx={OPT,span,sync,parse,get D(){return D}};
