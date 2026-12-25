// Ansichten: mehrere Schnitte (Schnittkennzeichnung SIA 400), Massstäbe 1:200 / 1:20, Strichstärken je Material und
// Massstab (Bürostandard), Darstellungen (Ansichtsvorlagen) mit Filterregeln je Empfänger.
// Der Kern ruft dafür C.VX.* auf (Stellen mit «mod:ansichten» markiert); hier wird VX gefüllt.
const C=window.CAD,VX=C.VX,$=s=>document.querySelector(s),esc=C.esc;

/* ---------- Strichstärken je Material und Massstab (mm auf Papier), SIA 400 ---------- */
// Massiv tragend (Beton, Backstein) kräftig, Dämmung fein, Schichtgrenzen nach dem kräftigeren Nachbarn.
const SCS=[200,100,50,20];
const LWDEF={
 // Christian 25.12.2026 (Probeausdruck 1:50 «feiner»): wie Büropläne 597/617, geschnittene Bauteile 1:50 = 0.35 mm
 beton:[.18,.25,.35,.5],mauer:[.18,.25,.35,.5],holz:[.13,.18,.25,.35],andere:[.10,.13,.18,.25],
 daemm:[.13,.13,.18,.25],install:[.13,.13,.13,.18],putz:[.13,.13,.13,.18],ub:[.10,.13,.18,.25],
 ziegel:[.13,.13,.18,.25],luft:[.13,.13,.13,.13],glas:[.13,.13,.13,.18]};
let LWT=null;
function lwTab(){if(!LWT){let u=null;try{u=JSON.parse(localStorage.getItem('bzcad-strich'))}catch(e){}LWT=JSON.parse(JSON.stringify(LWDEF));if(u)for(const k in u)if(LWT[k]&&Array.isArray(u[k]))LWT[k]=LWT[k].map((v,i)=>+u[k][i]>0?+u[k][i]:v)}return LWT}
const scIdx=s=>s>=150?0:s>=75?1:s>=30?2:3;
VX.mlw=(m,d)=>{const t=lwTab()[m];return t?t[scIdx(C.scale)]:d};
VX.wb=(I,b,d)=>{const n=I.ly.length,L=i=>VX.mlw(I.ly[i][0],d);return b<=0?L(0):b>=n?L(n-1):Math.max(L(b-1),L(b))};
VX.scName=s=>s>=200?'Übersicht':s>=100?'Baueingabe':s>=50?'Werkplan':'Detail';

/* ---------- Putz im 1:20 (Masse bleiben Rohmass) ---------- */
C.HOOKS.planUnder.push(lv=>{
 if(C.scale>20)return'';let a='',f='';
 for(const w of C.M.walls){if(w.lv!==lv||C.wandhoehe&&C.wandhoehe.inAnsicht(w))continue;const P=C.WT[w.type]&&C.WT[w.type].putz;if(!P)continue;const g=VX.gx('walls',w);if(g&&g.hide)continue;
  const RD=w.bg&&C.waende?C.waende.rund(w):null;
  C.wallPieces(w,(i,p,m)=>{if(m.lb)return;/* mod:leibung */const I=m.I,n=I.ly.length;
   const strip=(s0,s1,d,t,sg)=>{if(RD){const [a,b]=sg>0?[p[0],p[1]]:[p[3],p[2]],Z=RD.G.Z,off=q=>{const v=[q[0]-Z[0],q[1]-Z[1]],r=Math.hypot(v[0],v[1]),o=(v[0]*I.n[0]+v[1]*I.n[1]>0?1:-1)*sg*t;return[Z[0]+v[0]*(r+o)/r,Z[1]+v[1]*(r+o)/r]};return C.PL(RD.kante(a,b).concat(RD.kante(off(b),off(a))))}// Bogenwand rund
    const q=[C.pt(I,s0,d),C.pt(I,s1,d),C.pt(I,s1,d+sg*t),C.pt(I,s0,d+sg*t)];return C.PL(q)};
   if(i===0&&P[0]>0){const t=P[0];const pp=strip(m.s[0]-(m.A.s===null?t:0),m.s[1]+(m.B.s===null?t:0),I.d[0],t,1);a+=`<polygon points="${pp}"/>`;f+=`<polygon points="${pp}"/>`}
   if(i===n-1&&P[1]>0){const t=P[1];const pp=strip(m.s[3]-(m.A.s===null?t:0),m.s[2]+(m.B.s===null?t:0),I.d[n],t,-1);a+=`<polygon points="${pp}"/>`;f+=`<polygon points="${pp}"/>`}
  },{lap:true});/* Aussenputz bis an die Dämmkante */
 }
 if(!a)return'';const sw=C.lw(VX.mlw('putz',.13));
 // Umriss der Vereinigung: erst mit doppeltem Strich, dann Flächen ohne Strich darüber
 return `<g data-putz="1" pointer-events="none"><g fill="#f1efe9" stroke="#111" stroke-width="${(2*sw).toFixed(2)}" stroke-linejoin="miter">${a}</g><g fill="#f1efe9">${f}</g></g>`});

/* ---------- Schnitte: Kennzeichnung SIA 400, zeichnen, löschen ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
VX.secMark=S=>{const u=nrm(sub(S.b,S.a)),v=[-u[1],u[0]],A=C.W2S(S.a),B=C.W2S(S.b),T=C.T,pm=C.pm,act=C.viewMode==='plan'&&false;
 const L=(p,q,w,x='')=>{const a=C.W2S(p),b=C.W2S(q);return`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke-width="${w}" ${x}/>`};
 let o=`<g data-sec="${esc(S.id)}" style="cursor:move" stroke="#111" font-family="${C.FONT}"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="transparent" stroke-width="14"/>`;
 // Schnittlinie: dünn strichpunktiert, an den Enden kräftig (SIA 400)
 o+=L(S.a,S.b,C.lw(.18),`stroke-dasharray="${T(6).toFixed(1)} ${T(1.5).toFixed(1)} ${T(.6).toFixed(1)} ${T(1.5).toFixed(1)}" opacity=".7"`);
 const fs=Math.max(9,T(3.5));
 for(const [q,dir] of [[S.a,1],[S.b,-1]]){
  o+=L(q,add(q,mul(u,dir*pm(10))),C.lw(.7),'stroke-linecap="butt"');
  // Pfeil in Blickrichtung
  const m=add(q,mul(u,dir*pm(5))),t1=C.W2S(add(m,mul(u,-pm(2.2)))),t2=C.W2S(add(m,mul(u,pm(2.2)))),t3=C.W2S(add(m,mul(v,pm(4.5))));
  o+=L(m,add(m,mul(v,pm(2))),C.lw(.35));
  o+=`<polygon points="${t1} ${t2} ${t3}" fill="#111" stroke="none"/>`;
  const tl=C.W2S(add(add(q,mul(u,-dir*pm(4))),mul(v,pm(2))));
  o+=`<text x="${tl[0]}" y="${tl[1]}" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" font-weight="700" fill="#111" stroke="none">${esc(S.id)}</text>`}
 return o+'</g>'};
const nextId=()=>{const used=new Set((C.secGet(),C.M.secs).map(s=>s.id));for(let i=0;i<26;i++){const c=String.fromCharCode(65+i);if(!used.has(c))return c}return 'S'+used.size};
let SP=[],SCUR=null;
C.TOOLS.push(['schnitt','Schnitt','Q','<path d="M2 13h4M9 13h6M18 13h4" /><path d="M4 13V7M20 13V7" stroke-width="2.6"/><path d="M4 7h4M20 7h-4"/><path d="M7 5l2 2-2 2M17 5l-2 2 2 2"/>']);C.toolsUI();
const snapPt=p=>{const g=C.gs();return[Math.round(p[0]/g)*g,Math.round(p[1]/g)*g]};
const ortho=(a,b)=>{const d=sub(b,a);return Math.abs(d[0])>Math.abs(d[1])*8?[b[0],a[1]]:Math.abs(d[1])>Math.abs(d[0])*8?[a[0],b[1]]:b};
const sideOf=(a,b,p)=>{const u=nrm(sub(b,a));return (-u[1])*(p[0]-a[0])+u[0]*(p[1]-a[1])};
C.HOOKS.toolOpt.push(t=>t==='schnitt'?'<h4>Schnitt</h4><p class="sub">1. Anfang klicken, 2. Ende klicken, 3. auf die Seite klicken, in die man schaut. Name A, B, C … automatisch. Esc bricht ab.</p>':'');
C.HOOKS.down.push((e,p)=>{if(C.tool!=='schnitt'||C.viewMode!=='plan'||e.button!==0)return false;
 if(SP.length<2){let q=snapPt(p);if(SP.length===1)q=ortho(SP[0],q);if(SP.length===1&&len(sub(q,SP[0]))<.3){C.say('Schnittlinie zu kurz.');return true}SP.push(q);C.say(SP.length===1?'Ende der Schnittlinie klicken.':'Auf die Seite klicken, in die man schaut.');C.renderPlan();return true}
 let [a,b]=SP;if(sideOf(a,b,p)<0)[a,b]=[b,a];const id=nextId();C.secGet();C.M.secs.push({id,a,b});C.M.secA=id;SP=[];SCUR=null;C.setTool('sel');C.commit();
 C.say('Schnitt '+id+' angelegt. Links unter «Schnitte» öffnen, Doppelklick auf die Linie öffnet ihn auch.');return true});
C.HOOKS.move.push((e,p)=>{if(C.tool!=='schnitt'||!SP.length)return false;SCUR=p;C.renderPlan();return false});
C.HOOKS.keys.push((e,k)=>{if(C.tool==='schnitt'&&e.key==='Escape'){SP=[];SCUR=null;C.setTool('sel');C.renderPlan();return true}return false});
C.HOOKS.planDraw.push(()=>{if(C.tool!=='schnitt'||!SP.length||!SCUR)return'';
 const a=SP[0],b=SP.length>1?SP[1]:ortho(a,snapPt(SCUR));let o='';
 if(SP.length>1&&len(sub(b,a))>.01){let [p,q]=[a,b];if(sideOf(a,b,SCUR)<0)[p,q]=[b,a];o+=VX.secMark({id:nextId(),a:p,b:q}).replace(/data-sec="[^"]*"/,'pointer-events="none" opacity=".6"')}
 else{const A=C.W2S(a),B=C.W2S(b);o+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#0a84ff" stroke-width="1.5" stroke-dasharray="8 3 2 3" pointer-events="none"/>`}
 return o});
C.HOOKS.dbl.push(e=>{const g=e.target&&e.target.closest&&e.target.closest('[data-sec]');if(!g||C.viewMode!=='plan')return false;C.M.secA=g.dataset.sec;C.save();C.setView('schnitt');return true});
C.HOOKS.pbClick.push(k=>{if(k!=='s+')return false;if(C.viewMode!=='plan')C.setView('plan');C.setTool('schnitt');SP=[];C.say('Neuer Schnitt: Anfang der Schnittlinie im Grundriss klicken.');return true});
VX.etb=b=>(C.secGet(),C.M.secs.length>1)?b('sdel','Schnitt '+esc(C.secGet().id)+' löschen'):'';
$('#etb').addEventListener('click',e=>{if(e.target.dataset.e!=='sdel')return;const id=C.secGet().id;C.frage('Schnitt '+id+' löschen?',{ok:'Löschen',gefahr:true}).then(ok=>{if(!ok)return;// mod:artif
 C.M.secs=C.M.secs.filter(s=>s.id!==id);C.M.secA=C.M.secs[0].id;(C.M.sheets||[]).forEach(S=>{S.vps=S.vps.filter(v=>v.v!=='s:'+id)});C.commit();C.etbUI();C.fitElev();C.renderPlan();C.say('Schnitt '+id+' gelöscht.')})});

/* ---------- Darstellungen (Ansichtsvorlagen) und Filterregeln ---------- */
const KIND={walls:'Wände',open:'Fenster/Türen',rooms:'Räume',stairs:'Treppen',dims:'Masse'};
const phOf=e=>e.ab?'ab':(e.ph||'n'),PHV=[['n','Neu'],['b','Bestand'],['ab','Abbruch']];
const leicht=w=>{const L=(C.WT[w.type]||{layers:[]}).layers;return!L.some(l=>l[0]==='mauer'||l[0]==='beton')};
const coreMat=w=>{const I=C.infC&&C.infC.get(w.id);return I?I.ly[I.core][0]:((C.WT[w.type]||{layers:[['andere']]}).layers[0][0])};
const PROPS={
 walls:{type:['Wandtyp',w=>w.type,()=>Object.entries(C.WT).map(([k,t])=>[k,t.kurz])],ph:['Phase',phOf,()=>PHV],bauart:['Bauart',w=>leicht(w)?'leicht':'massiv',()=>[['massiv','Massivbau'],['leicht','Leichtbau']]],mat:['Material tragend',coreMat,()=>Object.entries(C.MATNAME).map(([k,n])=>[k,n])]},
 open:{kind:['Art',o=>o.kind,()=>[['fenster','Fenster'],['tuer','Tür']]],mat:['Material',o=>o.mat,()=>C.FMAT.map(m=>[m,m])],tpl:['Vorlage',o=>o.tpl,()=>C.FTPL.concat(C.TTPL).map(t=>[t.id,t.name])],ph:['Phase',phOf,()=>PHV]},
 rooms:{nutz:['Nutzung',r=>r.nutz,()=>Object.keys(C.NUTZ).map(k=>[k,k])]},
 stairs:{ph:['Phase',phOf,()=>PHV]},
 dims:{}};
const ACTS=[['farbe','Farbe'],['grau','Grau'],['aus','Ausblenden'],['leer','ohne Raumstempel']];
const BUILTIN=[
 {id:'be',name:'Baueingabe',sc:100,chains:true,fbs:false,rules:[]},
 {id:'wp',name:'Werkplan',sc:50,chains:true,fbs:true,rules:[]},
 {id:'el',name:'Unternehmer Elektro',sc:50,chains:false,fbs:false,rules:[{k:'walls',p:'',v:'*',a:'grau'},{k:'open',p:'',v:'*',a:'grau'},{k:'stairs',p:'',v:'*',a:'grau'},{k:'rooms',p:'',v:'*',a:'leer'},{k:'dims',p:'',v:'*',a:'aus'}]},
 {id:'bh',name:'Bauherr',sc:100,chains:false,fbs:false,rules:[{k:'dims',p:'',v:'*',a:'aus'}]}];
let TPL=null,TV=0;
function tpls(){if(!TPL){try{TPL=JSON.parse(localStorage.getItem('bzcad-darst'))}catch(e){}if(!Array.isArray(TPL))TPL=JSON.parse(JSON.stringify(BUILTIN))}return TPL}
function tplSave(){try{localStorage.setItem('bzcad-darst',JSON.stringify(TPL))}catch(e){}TV++}
const tplOf=id=>id&&tpls().find(t=>t.id===id);
let OVR=null;// Vorlage einer Planblatt-Ansicht während renderVP
const activeRules=()=>{const t=OVR!==null?OVR:tplOf(C.M&&C.M.vt);return t&&t.rules||[]};
function match(r,k,e){if(r.k!==k)return false;if(!r.p||r.v==='*'||r.v===undefined)return true;const P=PROPS[k]&&PROPS[k][r.p];if(!P||!e)return false;return String(P[1](e))===String(r.v)}
VX.gx=(k,e)=>{const R=activeRules();if(!R.length)return null;let g=null;
 for(const r of R){if(!match(r,k,e))continue;g=g||{};
  if(r.a==='aus')g.hide=true;else if(r.a==='grau'){g.col='#9a9a9a';g.fill=k==='rooms'?'#fff':'#ececec'}else if(r.a==='leer'){g.nostamp=true;if(k==='rooms')g.fill='#fff'}
  else if(r.a==='farbe'){g.col=r.col||'#0a84ff';if(k==='rooms')g.fill=(r.col||'#0a84ff')+'33'}}
 return g};
VX.key=()=>TV+'/'+(C.M&&C.M.vt||'')+'/'+LWV;
VX.vpIn=vp=>{const t=tplOf(vp.tv);OVR=t||{rules:[]};if(t){SV={chains:C.chains,fbs:C.fbs};C.chains=!!t.chains;C.fbs=!!t.fbs}else SV=null};
let SV=null;VX.vpOut=()=>{OVR=null;if(SV){C.chains=SV.chains;C.fbs=SV.fbs;SV=null}};
VX.tvSc=id=>{const t=tplOf(id);return t&&t.sc};
VX.vpUI=vp=>C.row('Darstellung',`<select data-lk="tv"><option value="">wie Modell</option>${tpls().map(t=>`<option value="${esc(t.id)}" ${vp.tv===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>`);

function tbtn(id,on){const b=$(id);if(b)b.style.background=on?'var(--akz2)':''}
function apply(id){const t=tplOf(id);C.M.vt=t?t.id:undefined;TV++;
 if(t){if(t.sc)C.setScale(t.sc);C.chains=!!t.chains;tbtn('#chn',C.chains);C.fbs=!!t.fbs;tbtn('#fbs',C.fbs);
  if(t.pv&&t.pv!==C.M.pv){const s=$('#phsel');s.value=t.pv;s.dispatchEvent(new Event('change'))}}
 C.save();C.renderPlan();sync();C.say(t?'Darstellung «'+t.name+'»: 1:'+C.scale+(t.rules.length?', '+t.rules.length+' Regel'+(t.rules.length>1?'n':''):'')+'.':'Darstellung wie gezeichnet.')}

// Auswahl in der Leiste oben
{const s=document.createElement('select');s.className='ib';s.id='vtpl';s.title='Darstellung: Massstab, Massketten, Fensterbeschriftung, Phase und Filterregeln je Empfänger';
 const vb=$('#vbar'),ref=$('#chn');vb.insertBefore(s,ref);
 s.addEventListener('change',()=>{const v=s.value;s.blur();if(v==='!e'){sync();return dlg()}if(v==='!s'){sync();return saveCur()}if(v==='!l'){sync();return lwDlg()}apply(v)})}
function sync(){const s=$('#vtpl');if(!s)return;s.innerHTML=`<option value="">Darstellung: Standard</option>`+tpls().map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')+`<option disabled>──────</option><option value="!e">Darstellungen bearbeiten…</option><option value="!s">Aktuelle Ansicht als Darstellung speichern…</option><option value="!l">Strichstärken…</option>`;s.value=C.M&&C.M.vt&&tplOf(C.M.vt)?C.M.vt:''}
C.HOOKS.start.push(sync);C.HOOKS.refresh.push(sync);
async function saveCur(){const n=await C.frage('Name der Darstellung:',{wert:'Meine Darstellung',ok:'Speichern'});if(!n)return;// mod:artif – eigener Dialog statt prompt
const cur=tplOf(C.M.vt);
 const t={id:'u'+Date.now().toString(36),name:n.trim(),sc:C.scale,chains:!!C.chains,fbs:!!C.fbs,pv:C.M.pv,rules:cur?JSON.parse(JSON.stringify(cur.rules)):[]};tpls().push(t);tplSave();apply(t.id)}

/* Dialog: Darstellungen mit Regeln */
function box(html,w=760){let d=$('#vxdlg');if(!d){d=document.createElement('div');d.id='vxdlg';document.body.appendChild(d)}
 d.style.cssText='position:fixed;inset:0;background:rgba(20,30,40,.35);z-index:900;display:flex;align-items:center;justify-content:center';
 d.innerHTML=`<div style="background:#fff;border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.25);padding:16px 18px;width:${w}px;max-width:96vw;max-height:88vh;overflow:auto;font-size:13px">${html}</div>`;return d}
const close=()=>{const d=$('#vxdlg');if(d)d.remove()};
let ED=null;// in Bearbeitung
function dlg(id){const L=tpls();ED=ED&&L.find(t=>t.id===ED.id)||tplOf(id)||tplOf(C.M.vt)||L[0];const t=ED;
 const sel=(k,v,opts,st='')=>`<select data-x="${k}" style="${st}">${opts.map(([a,b])=>`<option value="${esc(a)}" ${String(v)===String(a)?'selected':''}>${esc(b)}</option>`).join('')}</select>`;
 const rows=t.rules.map((r,i)=>{const P=PROPS[r.k]||{},pr=P[r.p],vals=pr?pr[2]():[];
  return `<tr data-r="${i}"><td>${sel('k',r.k,Object.entries(KIND))}</td><td>${sel('p',r.p,[['','(alle)']].concat(Object.entries(P).map(([a,b])=>[a,b[0]])))}</td><td>${pr?sel('v',r.v,[['*','alle']].concat(vals)):'–'}</td><td>${sel('a',r.a,ACTS.filter(a=>a[0]!=='leer'||r.k==='rooms'))}</td><td>${r.a==='farbe'?`<input type="color" data-x="col" value="${esc(r.col||'#0a84ff')}" style="width:40px;padding:0">`:''}</td><td><button class="ib rot" data-y="rdel">✕</button></td></tr>`}).join('');
 box(`<p class="ttl" style="font-weight:700;font-size:15px;margin:0 0 6px">Darstellungen</p><p class="sub" style="margin:0 0 10px;color:#555">Eine Darstellung ist eine Ansichtsvorlage: Massstab, Massketten, Fensterbeschriftung, Phase und Regeln «wenn Bauteil … = …, dann Farbe / grau / ausblenden». Oben in der Leiste wählen; auf Planblättern je Ansicht rechts unter «Darstellung». Gilt fürs ganze Büro (dieser Browser).</p>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${L.map(q=>`<button class="ib" data-y="pick" data-id="${esc(q.id)}" style="${q===t?'background:var(--akzent);color:#fff':''}">${esc(q.name)}</button>`).join('')}<button class="ib" data-y="neu">+ Neu</button></div>
 <div style="display:grid;grid-template-columns:auto 1fr auto 1fr;gap:6px 10px;align-items:center;margin-bottom:10px">
  <label>Name</label><input data-x="name" value="${esc(t.name)}"><label>Massstab</label>${sel('sc',t.sc||'',[['','unverändert'],...SCS.map(s=>[s,'1:'+s])])}
  <label>Massketten</label>${sel('chains',t.chains?1:0,[[1,'ein'],[0,'aus']])}<label>Fensterbeschr.</label>${sel('fbs',t.fbs?1:0,[[1,'ein'],[0,'aus']])}
  ${!C.umbauProjekt||C.umbauProjekt()||t.pv?`<label>Phase</label>${sel('pv',t.pv||'',[['','unverändert'],['bestand','Bestand'],['umbau','Umbau'],['neu','Neu']])}<span></span><span></span>`:''}</div>
 <p style="font-weight:600;margin:6px 0">Regeln (von oben nach unten)</p>
 <table style="width:100%;border-collapse:collapse" id="vxrules"><tr style="color:#666;text-align:left"><th>Bauteil</th><th>Eigenschaft</th><th>Wert</th><th>Darstellung</th><th></th><th></th></tr>${rows||'<tr><td colspan="6" style="color:#888;padding:6px 0">Keine Regeln: alles wie gezeichnet.</td></tr>'}</table>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button class="ib" data-y="radd">+ Regel</button><span style="color:#666;align-self:center">Beispiele:</span><button class="ib" data-y="ex1">Holz-Metall-Fenster blau</button><button class="ib" data-y="ex2">Bestandswände grau</button><button class="ib" data-y="ex3">Leichtbauwände ausblenden</button></div>
 <div style="display:flex;gap:6px;justify-content:space-between;margin-top:12px"><span><button class="ib rot" data-y="tdel">Darstellung löschen</button> <button class="ib" data-y="reset">Standard wiederherstellen</button></span><span><button class="ib" data-y="zu">Schliessen</button> <button class="ib" data-y="use" style="background:var(--akzent);color:#fff">Anwenden</button></span></div>`);
 const d=$('#vxdlg');
 d.onchange=e=>{const x=e.target.dataset.x;if(!x)return;const tr=e.target.closest('[data-r]'),v=e.target.value;
  if(tr){const r=t.rules[+tr.dataset.r];if(x==='k'){r.k=v;r.p='';r.v='*';if(r.a==='leer'&&v!=='rooms')r.a='grau'}else if(x==='p'){r.p=v;r.v='*'}else r[x]=v}
  else if(x==='name')t.name=v.trim()||t.name;else if(x==='sc')t.sc=v?+v:undefined;else if(x==='chains'||x==='fbs')t[x]=v==='1';else if(x==='pv')t.pv=v||undefined;
  tplSave();if(C.M.vt===t.id)C.renderPlan();dlg()};
 d.onclick=e=>{if(e.target===d)return close();const y=e.target.dataset.y;if(!y)return;
  if(y==='zu')return close();
  if(y==='pick'){ED=tplOf(e.target.dataset.id);return dlg()}
  if(y==='neu'){const n={id:'u'+Date.now().toString(36),name:'Neue Darstellung',sc:50,chains:true,fbs:false,rules:[]};tpls().push(n);ED=n;tplSave();return dlg()}
  if(y==='radd')t.rules.push({k:'walls',p:'',v:'*',a:'grau'});
  if(y==='ex1')t.rules.push({k:'open',p:'mat',v:'Holz-Metall',a:'farbe',col:'#0a64d8'});
  if(y==='ex2')t.rules.push({k:'walls',p:'ph',v:'b',a:'grau'});
  if(y==='ex3')t.rules.push({k:'walls',p:'bauart',v:'leicht',a:'aus'});
  if(y==='rdel'){t.rules.splice(+e.target.closest('[data-r]').dataset.r,1)}
  if(y==='tdel'){C.frage('Darstellung «'+t.name+'» löschen?',{ok:'Löschen',gefahr:true}).then(ok=>{if(!ok)return;TPL=tpls().filter(q=>q!==t);if(C.M.vt===t.id)C.M.vt=undefined;ED=null;tplSave();sync();C.renderPlan();if(!TPL.length){TPL=null}dlg()});return}// mod:artif
  if(y==='reset'){C.frage('Alle Darstellungen auf den Standard zurücksetzen?',{ok:'Zurücksetzen',gefahr:true}).then(ok=>{if(!ok)return;TPL=JSON.parse(JSON.stringify(BUILTIN));ED=null;tplSave();sync();dlg()});return}// mod:artif
  if(y==='use'){close();apply(t.id);return}
  tplSave();if(C.M.vt===t.id)C.renderPlan();dlg()}}

/* Dialog: Strichstärken */
let LWV=0;
const MATS=()=>Object.keys(LWDEF);
function lwDlg(){const T=lwTab();
 box(`<p style="font-weight:700;font-size:15px;margin:0 0 6px">Strichstärken (Bürostandard)</p><p style="margin:0 0 10px;color:#555">Strich in mm auf dem Papier, je Material und Massstab, nach SIA 400 und Handzeichnung: geschnittenes tragendes Bauteil kräftig, Dämmung fein. Die Grenze zwischen zwei Schichten bekommt den kräftigeren Strich.</p>
 <table style="border-collapse:collapse;width:100%"><tr style="text-align:left;color:#666"><th>Material</th>${SCS.map(s=>`<th>1:${s}</th>`).join('')}</tr>${MATS().map(m=>`<tr><td>${esc(C.MATNAME[m]||m)}</td>${SCS.map((s,i)=>`<td><input type="number" step="0.05" min="0.05" max="2" data-lw="${m}:${i}" value="${T[m][i]}" style="width:64px"></td>`).join('')}</tr>`).join('')}</table>
 <div style="display:flex;justify-content:space-between;margin-top:12px"><button class="ib" data-z="std">Standard SIA</button><button class="ib" data-z="zu" style="background:var(--akzent);color:#fff">Fertig</button></div>`,520);
 const d=$('#vxdlg');
 d.onchange=e=>{const k=e.target.dataset.lw;if(!k)return;const [m,i]=k.split(':'),v=+e.target.value;if(!(v>0))return;T[m][+i]=v;try{localStorage.setItem('bzcad-strich',JSON.stringify(T))}catch(_){}LWV++;C.renderPlan()};
 d.onclick=e=>{if(e.target===d)return close();const z=e.target.dataset.z;if(z==='zu')close();if(z==='std'){try{localStorage.removeItem('bzcad-strich')}catch(_){}LWT=null;LWV++;C.renderPlan();lwDlg()}}}

// Befehlszeile
C.HOOKS.commands.push(s=>{
 if(/^(neuer schnitt|schnitt zeichnen|schnitt hinzufügen)$/.test(s)){if(C.viewMode!=='plan')C.setView('plan');C.setTool('schnitt');SP=[];return 'Anfang der Schnittlinie im Grundriss klicken.'}
 const t=tpls().find(q=>s==='darstellung '+q.name.toLowerCase()||s===q.name.toLowerCase());if(t){apply(t.id);return 'Darstellung «'+t.name+'».'}
 if(/^strichstärke/.test(s)){lwDlg();return 'Strichstärken je Material und Massstab.'}});

// für Tests
C.ansichten={apply,tpls,lwTab,dlg,lwDlg};
