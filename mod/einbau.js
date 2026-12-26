// Einbauelemente: Katalog mit Vorschaubildern (Werkzeug «Einbauteile», Taste E) für Elemente in Wänden:
// Garagentor (Sektional-, Kipp-, Rolltor), Haustür mit Seitenteil, Briefkastenanlage (eingelassen oder freistehend),
// Kellerfenster mit Lichtschacht, Lüftungsgitter, Kernbohrung rund, Glasbausteinfeld, dazu Nische/Durchbruch, Dachfenster
// und Stützen (aus mod/bauteile.js). Elemente in der Wand sind Öffnungen (M.open) mit Feld ea=<Art>:
// Garagentor/Haustür kind 'tuer', Kellerfenster kind 'fenster', übrige kind 'einbau'. Freistehende Briefkästen: M.ebk (EB…).
// Darstellung Grundriss 1:100/1:50, Fassade/Schnitt (elevData/elevDraw), 3D (Haken open3 im Kern).
const C=window.CAD;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const cmv=x=>Math.round(x*100),f2=x=>(+x).toFixed(2);
const CUTZ=1.0;// Schnitthöhe Grundriss über OK FB
const angOf=u=>C.txtW(u);

/* ================= Katalog ================= */
const BKF={w:.38,h:.30};// Briefkasten-Fach (Modul) inkl. Rahmen
const bkGrid=n=>{n=Math.max(1,Math.min(24,n|0||1));const rows=n<=3?1:n<=8?2:Math.ceil(n/4),cols=Math.ceil(n/rows);return{n,rows,cols}};
// Feld der Sonnerie (Christian 26.12.2026): ein freies Feld gehört ihr von selbst, sonst auf Wunsch ein eigenes. e.son: leer = automatisch, 's' Sonnerie, 'g' mit Gegensprechanlage, 'n' keine
const bkG=e=>{const n=bkGrid(e.n).n,s=e.son,w=s==='s'||s==='g';let g=bkGrid(n);if(w&&g.rows*g.cols<=n)g=bkGrid(n+1);const da=!e.her&&s!=='n'&&g.rows*g.cols>n;return{n,rows:g.rows,cols:g.cols,son:da?n:null,sprech:da&&s==='g'}};
const bkMass=e=>{const g=bkG(e);return{w:+(g.cols*BKF.w+.04).toFixed(2),h:+(g.rows*BKF.h+.04).toFixed(2)}};
// Teile der Front ab unten links: oben die Einwurfklappe (Brieffach innen mind. 10 cm), darunter die Tür des Ablagefachs (mind. 15 cm, Vorgaben der Post), beim Sonneriefeld eine Platte mit einer Taste je Fach.
function bkTeile(w,h,g){const fw=(w-.04)/g.cols,fh=(h-.04)/g.rows,o=[],f=.004,kl=Math.min(.11,fh*.36);for(let k=0;k<g.rows*g.cols;k++){const x=.02+(k%g.cols)*fw,z=h-.02-(Math.floor(k/g.cols)+1)*fh,q=(art,x0,z0,x1,z1)=>o.push({art,k,x0:x+x0,z0:z+z0,x1:x+x1,z1:z+z1});
  if(k<g.n){q('ablage',f,f,fw-f,fh-kl-f);q('klappe',f,fh-kl+f,fw-f,fh-f);q('schild',.03,fh-kl*.5-.01,Math.min(.12,fw*.4),fh-kl*.5+.01)}
  else if(k===g.son){q('platte',f,f,fw-f,fh-f);const n=g.n,sp=n>8?2:1,ze=Math.ceil(n/sp),dz=Math.min(.032,(fh-.05)/ze),bx=fw-.045-(sp-1)*.075;for(let i=0;i<n;i++){const X=bx+(i%sp?.075:0),Z=fh/2+ze*dz/2-(Math.floor(i/sp)+1)*dz;q('taste',X,Z+dz*.15,X+.02,Z+dz*.85);q('name',X-.05,Z+dz*.15,X-.005,Z+dz*.85)}if(g.sprech)q('sprech',.035,fh*.5,.105,fh*.5+.07)}
  else q('platte',f,f,fw-f,fh-f)}return{fw,fh,T:o}}
const bkSize=n=>{const g=bkGrid(n);return{w:+(g.cols*BKF.w+.04).toFixed(2),h:+(g.rows*BKF.h+.04).toFixed(2)}};
const CAT=[
 {id:'gt_sek',grp:'Tore',name:'Sektionaltor',kind:'tuer',ea:'garage',w:2.5,h:2.125,sill:0,x:{typ:'sek'}},
 {id:'gt_kipp',grp:'Tore',name:'Kipptor',kind:'tuer',ea:'garage',w:2.5,h:2.125,sill:0,x:{typ:'kipp'}},
 {id:'gt_roll',grp:'Tore',name:'Rolltor',kind:'tuer',ea:'garage',w:2.5,h:2.125,sill:0,x:{typ:'roll'}},
 {id:'ht_st',grp:'Türen',name:'Haustür mit Seitenteil',kind:'tuer',ea:'haustuer',w:1.4,h:2.2,sill:0,x:{st:.4,sts:'r'}},
 {id:'bk_wand',grp:'Briefkästen',name:'Briefkastenanlage eingelassen',kind:'einbau',ea:'briefkasten',...bkSize(4),sill:.9,x:{n:4}},
 {id:'bk_frei',grp:'Briefkästen',name:'Briefkastenanlage freistehend',frei:true,x:{n:4}},
 {id:'kf_ls',grp:'Fenster und Schächte',name:'Kellerfenster mit Lichtschacht',kind:'fenster',ea:'kellerfenster',w:1,h:.6,sill:1.6,x:{oa:'k',lsT:.4}},
 {id:'df',grp:'Fenster und Schächte',name:'Dachfenster',link:['bauteil','dachfenster']},
 {id:'lg',grp:'Lüftung und Durchbrüche',name:'Lüftungsgitter',kind:'einbau',ea:'gitter',w:.3,h:.2,sill:2,x:{}},
 {id:'kb',grp:'Lüftung und Durchbrüche',name:'Kernbohrung rund',kind:'einbau',ea:'kernbohrung',w:.15,h:.15,sill:.5,x:{}},
 {id:'ni',grp:'Lüftung und Durchbrüche',name:'Nische',tpl:'NI60'},
 {id:'ni30',grp:'Lüftung und Durchbrüche',name:'Nische Dusche (Shampoo)',tpl:'NI30'},
 {id:'db',grp:'Lüftung und Durchbrüche',name:'Wanddurchbruch',tpl:'DBW100'},
 {id:'gb',grp:'Glas',name:'Glasbausteinfeld',kind:'einbau',ea:'glasbaustein',w:.95,h:.95,sill:.9,x:{}}];
// mod:bedien2 – Stützen gehören zu «Bauteil» (Rohbau: Stütze, Unterzug, Aussparung), nicht in den Einbauteile-Katalog (Christian 14.12.2026: doppelt).
// Für alte Aufrufe (Befehle, Knöpfe «Stütze eckig/rund») bleiben die Einträge über cat() erreichbar.
const CAT_LINK=[{id:'st_e',grp:'Stützen',name:'Stütze eckig',link:['bauteil','stuetze']},{id:'st_r',grp:'Stützen',name:'Stütze rund',link:['bauteil','stuetze_r']}];
const NAME={garage:'Garagentor',haustuer:'Haustür mit Seitenteil',briefkasten:'Briefkastenanlage',kellerfenster:'Kellerfenster',gitter:'Lüftungsgitter',kernbohrung:'Kernbohrung',glasbaustein:'Glasbausteinfeld'};
const GTYP={sek:'Sektionaltor',kipp:'Kipptor',roll:'Rolltor'};
// Vorschaubilder (Fassade, 48×36)
const TH={
 gt_sek:'<rect x="6" y="6" width="36" height="28"/><path d="M6 13h36M6 20h36M6 27h36" stroke-width=".8"/>',
 gt_kipp:'<rect x="6" y="6" width="36" height="28"/><path d="M14 6v28M22 6v28M30 6v28M38 6v28" stroke-width=".6"/><path d="M6 6l18 9 18-9" stroke-dasharray="2 1.5" stroke-width=".7"/>',
 gt_roll:'<rect x="6" y="6" width="36" height="28"/><path d="M6 9h36M6 12h36M6 15h36M6 18h36M6 21h36M6 24h36M6 27h36M6 30h36" stroke-width=".5"/>',
 ht_st:'<rect x="9" y="3" width="20" height="31"/><rect x="31" y="3" width="9" height="31" fill="#e3eef7"/><circle cx="25" cy="19" r="1.2"/>',
 bk_wand:'<rect x="8" y="10" width="32" height="20"/><path d="M24 10v20M8 20h32M11 13h10M27 13h10M11 23h10M27 23h10" stroke-width=".7"/>',
 bk_frei:'<rect x="10" y="5" width="28" height="16"/><path d="M24 5v16M13 9h8M27 9h8" stroke-width=".7"/><path d="M15 21v13M33 21v13M10 34h28"/>',
 kf_ls:'<path d="M2 24h44" stroke-width=".7"/><rect x="12" y="8" width="24" height="13" fill="#e3eef7"/><path d="M8 24v8h32v-8" stroke-dasharray="2 1.5" stroke-width=".8"/>',
 df:'<path d="M4 32L24 6l20 26" stroke-width=".8"/><path d="M19 21l7-9 6 4-6 9z" fill="#e3eef7"/>',
 lg:'<rect x="14" y="10" width="20" height="16"/><path d="M14 14h20M14 18h20M14 22h20" stroke-width=".8"/>',
 kb:'<rect x="4" y="4" width="40" height="28" stroke-width=".4" stroke-dasharray="2 1.5"/><circle cx="24" cy="18" r="7"/><path d="M15 18h18M24 9v18" stroke-width=".4" stroke-dasharray="3 1 1 1"/>',
 ni:'<rect x="12" y="10" width="24" height="18" fill="#f1f1f1"/><path d="M12 10l4 3h16l4-3M16 13v15M32 13v15" stroke-width=".6"/>',
 db:'<rect x="4" y="4" width="40" height="28" stroke-width=".4" stroke-dasharray="2 1.5"/><rect x="12" y="10" width="24" height="12"/><path d="M12 10l24 12M36 10L12 22" stroke-width=".5"/>',
 gb:'<rect x="10" y="4" width="28" height="28" fill="#e3eef7"/><path d="M17 4v28M24 4v28M31 4v28M10 11h28M10 18h28M10 25h28" stroke-width=".6"/>',
 st_e:'<rect x="18" y="4" width="12" height="28" fill="#fff"/><path d="M18 4l12 28M30 4L18 32" stroke="#19b23b" stroke-width=".6"/>',
 st_r:'<ellipse cx="24" cy="6" rx="6" ry="2"/><path d="M18 6v26M30 6v26"/><path d="M18 32a6 2 0 0 0 12 0"/>'};
const thumb=id=>`<svg viewBox="0 0 48 36" width="48" height="36" fill="#fff" stroke="#222" stroke-width="1.2">${TH[id]||''}</svg>`;
let CUR='gt_sek',SIZE={};// SIZE[id] = {w,h,n,d} zuletzt verwendet / getippt
const cat=id=>CAT.find(c=>c.id===id)||CAT_LINK.find(c=>c.id===id);
const isEa=o=>!!(o&&o.ea&&NAME[o.ea]);

/* ================= Daten ================= */
C.KINDS.push('ebk');C.XK.push({k:'ebk',pre:'EB',name:'Briefkästen frei'});
C.HOOKS.start.push(()=>{const M=C.M;if(!M.store)return;if(!M.store.ebk)M.store.ebk=[];if(!M.ebk)M.ebk=M.store.ebk});
C.HOOKS.open3=C.HOOKS.open3||[];
const ebks=()=>C.M.ebk||[];
function specOf(c){const s=SIZE[c.id]||{},o={w:s.w||c.w,h:s.h||c.h,sill:c.sill};if(c.ea==='briefkasten'){const n=s.n||c.x.n;Object.assign(o,bkSize(n))}if(c.ea==='kernbohrung')o.h=o.w;return o}
function extraOf(c){const s=SIZE[c.id]||{},x=JSON.parse(JSON.stringify(c.x||{}));if(c.ea==='briefkasten')x.n=s.n||x.n;const sp=specOf(c);return Object.assign(x,{ea:c.ea,w:sp.w,h:sp.h,sill:sp.sill,tpl:'frei'},c.kind==='fenster'?{mat:'Kunststoff'}:{})}
// Element in eine Wand setzen. Rückgabe {o} oder {err}
function placeIn(w,c,t){
 if(c.tpl){const r=C.placeOpening(w,'tuer',c.tpl,t);return r}
 const x=extraOf(c);if(c.ea==='garage')x.dg=1;/* mod:leibung Höhe = fertig */const r=C.placeOpening(w,c.kind,'frei',t,x);if(r.o&&c.kind==='tuer')r.o.hinge=c.ea==='haustuer'?(x.sts==='r'?'l':'r'):'l';return r}
function bkFrei(p,n){const s=bkSize(n),e={id:C.nid('EB'),lv:C.M.cur,p:[+p[0].toFixed(3),+p[1].toFixed(3)],rot:0,n:bkGrid(n).n,w:s.w,d:.4,h:s.h,uk:.9};C.M.ebk.push(e);return e}
const labelOf=o=>{const e=o.ea;if(e==='garage')return 'GT';if(e==='haustuer')return 'HT';if(e==='briefkasten')return 'BK';if(e==='kellerfenster')return 'KF';if(e==='gitter')return 'LG';if(e==='kernbohrung')return 'KB';if(e==='glasbaustein')return 'GB';return ''};
// Beschriftung als Teile [Text, data-tx-Schlüssel]
function labParts(o){const W=['o:'+o.id+':w'],H=['o:'+o.id+':h'],k=labelOf(o);
 if(o.ea==='garage'||o.ea==='haustuer')return[[k+' '],[C.leibO(o)&&o.ea==='haustuer'?C.fmD(C.tuerMass(o,'w')).replace(/<[^>]+>/g,''):f2(o.w),...W],['/'],[C.leibO(o)?C.fmD(C.tuerMass(o,'h')).replace(/<[^>]+>/g,''):f2(o.h),...H]];/* mod:leibung */
 if(o.ea==='kernbohrung')return[[k+' Ø '],[String(cmv(o.w)),...W]];
 if(o.ea==='briefkasten'&&o.her)return[[k+' '+o.her.name+' '],[String(cmv(o.w)),...W],['/'],[String(cmv(o.h)),...H]];// mod:import2
 if(o.ea==='briefkasten')return[[k+' '+(o.n||1)+' Fächer '],[String(cmv(o.w)),...W],['/'],[String(cmv(o.h)),...H]];
 return[[k+' '],[String(cmv(o.w)),...W],['/'],[String(cmv(o.h)),...H]]}
const labTxt=o=>labParts(o).map(p=>p[0]).join('');

/* ================= Werkzeug und Katalog ================= */
const t=['einbau','Einbauteile','E','<rect x="3" y="5" width="18" height="15"/><path d="M3 9.5h18M3 14h18" opacity=".55"/><rect x="9" y="1.5" width="6" height="3.5"/>'];t.tab='Zeichnen';t.group='Öffnungen';C.TOOLS.push(t);C.toolsUI();
let LASTT=null,NOKAT=false,PV=null;
C.HOOKS.toolOpt.push(tl=>{const was=LASTT;LASTT=tl;if(tl!=='einbau')return'';
 if(was!=='einbau'&&!NOKAT)setTimeout(()=>{if(C.tool==='einbau')katOpen()},0);NOKAT=false;
 const c=cat(CUR),sp=c.frei?bkSize((SIZE[c.id]||{}).n||c.x.n):specOf(c);
 let h=`<h4>Einbauteil</h4><button class="tpl on" data-eakat="1" style="display:flex;gap:8px;align-items:center;text-align:left">${thumb(c.id)}<span>${C.esc(c.name)}<small>Katalog öffnen</small></span></button>`;
 if(c.ea==='briefkasten'||c.frei)h+=`<div class="row"><label>Fächer</label><input type="number" min="1" max="24" data-eao="n" value="${(SIZE[c.id]||{}).n||c.x.n}"></div><p class="sub">Grösse ${cmv(sp.w)}/${cmv(sp.h)} cm (Fach ${cmv(BKF.w)}/${cmv(BKF.h)}).</p>`;
 else if(c.ea==='kernbohrung')h+=`<div class="row"><label>Ø cm</label><input type="number" data-eao="w" value="${cmv(sp.w)}"></div>`;
 else if(c.ea)h+=`<div class="row"><label>Breite cm</label><input type="number" data-eao="w" value="${Math.round(sp.w*1000)/10}"></div><div class="row"><label>Höhe cm</label><input type="number" data-eao="h" value="${Math.round(sp.h*1000)/10}"></div>`;
 return h+`<p class="sub">${c.frei?'In den Plan klicken setzt die Anlage.':'Über eine Wand fahren und klicken.'} Grösse danach am Text im Plan anklicken.</p>`});
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('[data-eao]');if(!i)return;const c=cat(CUR),k=i.dataset.eao,v=parseFloat(String(i.value).replace(',','.'));if(!(v>0))return;
 const s=SIZE[c.id]=SIZE[c.id]||{};if(k==='n')s.n=Math.round(v);else s[k]=v/100;C.toolOpt();C.renderPlan()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-eakat]');if(b){katOpen();return}
 const it=e.target.closest&&e.target.closest('[data-eac]');if(it){choose(it.dataset.eac);katClose();return}
 if(e.target.closest&&e.target.closest('[data-eax]')){katClose();return}
 const k=document.getElementById('eakat');if(k&&e.target===k)katClose()});
function choose(id){const c=cat(id);if(!c)return;
 if(c.run){katClose();return c.run()}// mod:import2 (Herstellerdatei laden)
 if(c.link){katClose();NOKAT=true;C.setTool(c.link[0]);setTimeout(()=>{const b=document.querySelector(`[data-bm="${c.link[1]}"]`);if(b)b.click()},0);C.say(c.name+': '+(c.link[1]==='dachfenster'?'auf die Dachfläche im obersten Geschoss klicken.':'in den Plan klicken, dann Grösse tippen.'));return}
 CUR=id;if(C.tool!=='einbau'){NOKAT=true;C.setTool('einbau')}else C.toolOpt();C.say(c.name+(c.frei?': in den Plan klicken.':': über eine Wand fahren und klicken.'))}
function katOpen(){let k=document.getElementById('eakat');if(!k){k=document.createElement('div');k.id='eakat';document.body.appendChild(k)}
 const grps=[...new Set(CAT.map(c=>c.grp))];
 k.innerHTML=`<div class="eak"><div class="eakh"><b>Einbauteile</b><button class="ib" data-eax="1" title="Schliessen">×</button></div>`+grps.map(g=>`<h5>${g}</h5><div class="eakg">`+CAT.filter(c=>c.grp===g).map(c=>`<button class="eaki${c.id===CUR?' on':''}" data-eac="${c.id}" title="${C.esc(c.name)}">${thumb(c.id)}<span>${C.esc(c.name)}</span><small>${c.w?(c.ea==='kernbohrung'?'Ø '+cmv(c.w):c.ea==='garage'||c.ea==='haustuer'?f2(c.w)+'/'+f2(c.h):cmv(c.w)+'/'+cmv(c.h)):c.sm?C.esc(c.sm)/* mod:import2 */:c.frei?(c.x.n+' Fächer'):c.tpl?C.esc((C.TTPL.find(x=>x.id===c.tpl)||{}).name||'').replace(/^\S+\s/,''):''}</small></button>`).join('')+'</div>').join('')+'</div>';
 k.classList.add('on')}
function katClose(){const k=document.getElementById('eakat');if(k)k.classList.remove('on')}
C.eaKatalog=katOpen;
C.EA={CAT,TH,bkGrid,bkG,bkTeile,katClose,choose};// mod:import2
{const st=document.createElement('style');st.textContent='[data-eakat] svg{width:48px;height:36px;flex:none}#eakat{position:fixed;inset:0;background:#0005;display:none;align-items:center;justify-content:center;z-index:11}#eakat.on{display:flex}'+
 '#eakat .eak{background:#fff;border-radius:14px;padding:14px 18px;max-width:680px;width:94%;max-height:86vh;overflow:auto;box-shadow:0 10px 40px #0003}#eakat .eakh{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}#eakat .eakh b{font-size:17px}'+
 '#eakat h5{margin:10px 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#666}#eakat .eakg{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}'+
 '#eakat .eaki{display:flex;flex-direction:column;align-items:center;gap:2px;border:1px solid #e3e6ea;border-radius:8px;background:#fff;padding:6px 4px;cursor:pointer;font-size:12px;line-height:1.2;text-align:center}#eakat .eaki:hover{border-color:#0a84ff;background:#f3f8ff}#eakat .eaki.on{border-color:#0a84ff;box-shadow:0 0 0 2px #0a84ff33}#eakat .eaki small{color:#777;font-size:10.5px}';document.head.appendChild(st)}
C.HOOKS.keys.push((e,k)=>{const kk=document.getElementById('eakat');if(k==='escape'&&kk&&kk.classList.contains('on')){katClose();return true}if(k==='e'&&C.tool==='einbau'&&!e.ctrlKey&&!e.metaKey){katOpen();return true}return false});
document.addEventListener('keydown',e=>{const kk=document.getElementById('eakat');if(e.key==='Escape'&&kk&&kk.classList.contains('on')){katClose();e.stopPropagation()}},true);

// Setzen im Grundriss
C.HOOKS.move.push((e,p)=>{if(C.tool!=='einbau'||C.viewMode!=='plan')return false;const c=cat(CUR);PV=p;
 if(c.frei){C.preview=null;C.renderPlan();return true}
 const h=C.wallAt(p,.4);if(!h){C.preview=null;C.renderPlan();return true}
 const sp=c.tpl?(C.TTPL.find(x=>x.id===c.tpl)||{w:1}):specOf(c),tt=Math.round(h.al/C.gs())*C.gs(),f=C.fitOpening(h.w,tt,sp.w);
 C.preview={type:'open',w:h.w,t:f.t??tt,wd:sp.w,bad:f.err};C.renderPlan();return true});
C.HOOKS.down.push((e,p)=>{if(C.tool!=='einbau'||C.viewMode!=='plan'||e.button!==0)return false;const c=cat(CUR);
 if(c.frei){let q=p;try{q=C.snapPoint(p,{faces:true}).p}catch(_){}const el=bkFrei(q,(SIZE[c.id]||{}).n||c.x.n);C.commit();if(!e.shiftKey){PV=null;C.setTool('sel')}/* mod:bedien2 */C.select(el.id);C.say('Briefkastenanlage freistehend, '+el.n+' Fächer gesetzt. Ziehen verschiebt, rechts drehen.');return true}
 const pr=C.preview;if(!pr||pr.type!=='open'){C.say('Über eine Wand fahren und klicken.');return true}if(pr.bad){C.say(pr.bad);return true}
 const r=placeIn(pr.w,c,pr.t);if(r.err){C.say(r.err);return true}C.preview=null;C.commit();
 /* mod:bedien2 nach dem Setzen zurück zum Auswählen (Christian 14.12.2026: «muss ich nicht dort bleiben»); Shift = weiter setzen */
 if(!e.shiftKey){PV=null;C.setTool('sel')}C.select(r.o.id);C.say((c.tpl?c.name:labTxt(r.o))+' gesetzt. Grösse am Text anklicken.'+(e.shiftKey?'':' Mit Shift-Klick setzt du mehrere.'));return true});
C.HOOKS.planDraw.push(()=>{if(C.tool!=='einbau'||!PV||C.viewMode!=='plan')return'';const c=cat(CUR);if(!c.frei)return'';const s=bkSize((SIZE[c.id]||{}).n||c.x.n);
 return `<polygon points="${C.PL([[PV[0]-s.w/2,PV[1]-.2],[PV[0]+s.w/2,PV[1]-.2],[PV[0]+s.w/2,PV[1]+.2],[PV[0]-s.w/2,PV[1]+.2]])}" fill="rgba(10,132,255,.08)" stroke="#0a84ff" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"/>`});

/* ================= Grundriss ================= */
function textAt(c,ang,parts,fs,col){return `<text transform="translate(${c[0].toFixed(1)},${c[1].toFixed(1)}) rotate(${ang.toFixed(1)})" font-size="${fs}" font-family="${C.FONT}" fill="${col}" text-anchor="middle" dominant-baseline="middle" pointer-events="none">${parts.map(p=>p[1]?`<tspan data-tx="${p[1]}">${C.esc(p[0])}</tspan>`:C.esc(p[0])).join('')}</text>`}
C.HOOKS.openSym.push((x,w,isS)=>{if(!isEa(x)||x.ea==='kellerfenster')return null;
 const I=C.infC.get(w.id);if(!I)return null;const pt=C.pt,lw=C.lw,T=C.T,n=I.ly.length,lo=x.t-x.w/2,hi=x.t+x.w/2,big=C.scale<=50;
 const col=isS?'#0a84ff':(C.phCol(x)&&C.phCol(x)!==C.phCol(w))?C.phCol(x):'#111';let s='';
 const L=(a,b,wd,da='')=>{const p=C.W2S(a),q=C.W2S(b);return `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${col}" stroke-width="${wd}"${da?` stroke-dasharray="${da}"`:''}/>`};
 const Poly=(P,fill,st='none',wd=0,da='')=>`<polygon points="${C.PL(P)}" fill="${fill}" stroke="${st}" stroke-width="${wd}"${da?` stroke-dasharray="${da}"`:''}/>`;
 const Q=(a,b,dA,dB)=>[pt(I,a,dA),pt(I,b,dA),pt(I,b,dB),pt(I,a,dB)],da=`${T(1.5)} ${T(.8)}`,eps=1.2/C.pv.s;
 const sgIn=Math.sign(I.d[0]-I.d[n])||1,dIn=I.d[0],dOut=I.d[n],mC=(I.d[I.core]+I.d[I.core+1])/2;
 const cuts=x.sill<CUTZ&&x.sill+x.h>CUTZ;
 // Trefferfläche
 s+=Poly(Q(lo,hi,I.d[0],I.d[n]),isS?'#dbeafe':'#fff').replace('<polygon',`<polygon data-id="${x.id}" fill-opacity="${isS?.6:.01}"`);
 const through=()=>{let r='';I.ly.forEach((l,i)=>{r+=Poly(Q(lo-eps,hi+eps,I.d[i],I.d[i+1]),l[0]==='daemm'?C.HATCH.daemm.g:C.fillOf(l[0]))});return r+L(pt(I,lo-eps,I.d[0]),pt(I,hi+eps,I.d[0]),lw(.5))+L(pt(I,lo-eps,I.d[n]),pt(I,hi+eps,I.d[n]),lw(.5))};
 const hidden=()=>L(pt(I,lo,I.d[0]),pt(I,lo,I.d[n]),lw(.18),da)+L(pt(I,hi,I.d[0]),pt(I,hi,I.d[n]),lw(.18),da);
 let lc=null,la=angOf(I.u);// Ort der Beschriftung
 const fs=T(big?2.0:1.8),outLab=k=>C.W2S(pt(I,x.t,dOut-sgIn*C.pm(k))),inLab=d=>C.W2S(pt(I,x.t,dIn+sgIn*d));
 if(x.ea==='garage'){const typ=x.typ||'sek',dep=typ==='roll'?.38:typ==='kipp'?x.h*.8:(C.torET?C.torET(x):x.h+.75);/* mod:gelaender Einbautiefe = RM + 750 */
  // Leibung, Torblatt geschlossen (innen am Mauerwerk), offen gestrichelt nach innen (unter der Decke)
  s+=Poly(Q(lo,hi,dIn,dIn+sgIn*.05),'#fff',col,lw(big?.35:.25));
  // Christian 25.12.2026 (Probeausdruck: «Linie sieht punktiert aus»): Laufschienen lagen 4 cm ausserhalb der Öffnung auf der Wandlinie und
  // doppelt neben dem gestrichelten Torblatt. Jetzt ein einziges gestricheltes Rechteck 4 cm innerhalb der Leibung: Längsseiten = Laufschienen.
  if(typ!=='roll'){/* mod:gelaender Laufschienen immer */const a0=lo+.04,a1=hi-.04,d0=dIn+sgIn*.06,d1=dIn+sgIn*dep;s+=L(pt(I,a0,dIn),pt(I,a0,d1),lw(.18),da)+L(pt(I,a1,dIn),pt(I,a1,d1),lw(.18),da)+L(pt(I,a0,d0),pt(I,a1,d0),lw(.18),da)+L(pt(I,a0,d1),pt(I,a1,d1),lw(.18),da)}
  else s+=Poly(Q(lo+.02,hi-.02,dIn+sgIn*.06,dIn+sgIn*dep),'none',col,lw(.18),da);
  if(typ==='kipp'){const a=C.W2S(pt(I,lo+.3,dIn)),b=C.W2S(pt(I,lo+.3,dIn+sgIn*dep*.5));s+=`<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${b[0].toFixed(1)} ${a[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}" fill="none" stroke="${col}" stroke-width="${lw(.13)}" stroke-dasharray="${da}"/>`}
  lc=inLab(Math.min(dep,1.2)/2+.06)}
 else if(x.ea==='haustuer'){const st=Math.max(.2,Math.min(x.w-.6,+x.st||.4)),stR=(x.sts||'r')==='r',rA=C.leibO(x)?C.tuerR(x):0/* mod:leibung Rahmen neben der Leibungsdämmung */,dLo=stR?lo+rA:lo+st,dHi=stR?hi-st:hi-rA,sLo=stR?hi-st:lo+rA,sHi=stR?hi-rA:lo+st,wd=dHi-dLo;
  const sg=x.swing==='out'?-1:1,face=mC-sgIn*sg*-C.TUERD/2/* mod:tueranschluss das Blatt hängt am Rahmen */,dir=sg>0?sgIn:-sgIn,hs=stR?dLo:dHi,os=stR?dHi:dLo;// Band auf der Gegenseite des Seitenteils
  const h0=pt(I,hs,face),leaf=pt(I,hs,face+dir*wd),o0=pt(I,os,face);const tB=C.scale<=50?C.TUERD:0,q=mul(I.u,(stR?1:-1)*tB);// bis 1:50 das Blatt in seiner Dicke, so dick wie der Rahmen
  s+=(tB?`<polygon data-ft="blatt" points="${C.PL([h0,leaf,add(leaf,q),add(h0,q)])}" fill="#fff" stroke="${col}" stroke-width="${lw(.25)}"/>`:L(h0,leaf,lw(.35)))+C.griffSym(h0,mul(I.n,dir),mul(I.u,stR?1:-1),wd,tB,col,C.tueran.griff(x)==='s'?sg:0);
  const A=C.W2S(leaf),B=C.W2S(o0),r=wd*C.pv.s,cr=(a,b)=>a[0]*b[1]-a[1]*b[0],sw=cr(sub(leaf,h0),sub(o0,h0))>0?0:1;
  s+=`<path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sw} ${B[0].toFixed(1)} ${B[1].toFixed(1)}" fill="none" stroke="${col}" stroke-width="${lw(.13)}"/>`;
  // mod:tueranschluss je Wand ein Rahmen, Pfosten zwischen Blatt und Glas (Christian 26.12.2026)
  {const R=C.tuerR(x),PF=C.tueran.PF,pA=stR?hi-st:lo+st-PF,gA=stR?hi-st+PF:lo+R,gB=stR?hi-R:lo+st-PF,rh=(a,b,sw)=>Poly(Q(a,b,mC-C.TUERD/2,mC+C.TUERD/2),'#fff',col,lw(sw));s+=rh(lo,lo+R,.25)+rh(hi-R,hi,.25)+rh(pA,pA+PF,.25);if(gB-gA>.02)s+=Poly(Q(gA,gB,mC-.015,mC+.015),'#fff',col,lw(.18))+(big?L(pt(I,gA,mC),pt(I,gB,mC),lw(.13)):'')}// Seitenteil fest verglast
  {const LB=C.leibO(x);if(!LB||stR)s+=L(pt(I,sLo,I.d[0]),pt(I,sLo,I.d[n]),lw(.13))}// mod:leibung
  lc=outLab(4)}
 else if(x.ea==='briefkasten'){const g=bkG(x);
  if(cuts){s+=Poly(Q(lo,hi,dOut,dIn),'#fff',col,lw(.35));s+=L(pt(I,lo,dOut),pt(I,hi,dOut),lw(.5));// Front aussen kräftig
   for(let i=1;i<g.cols;i++){const tt=lo+i*(x.w/g.cols);s+=L(pt(I,tt,dOut),pt(I,tt,dIn),lw(.13))}
   if(big)s+=L(pt(I,lo+.03,dIn+sgIn*.02*-1),pt(I,hi-.03,dIn-sgIn*.02),lw(.13));}
  else{s+=through()+hidden()+L(pt(I,lo,I.d[0]),pt(I,hi,I.d[n]),lw(.13),da)}
  lc=outLab(4)}
 else if(x.ea==='gitter'||x.ea==='kernbohrung'){
  if(cuts){s+=L(pt(I,lo,I.d[0]),pt(I,lo,I.d[n]),lw(.25))+L(pt(I,hi,I.d[0]),pt(I,hi,I.d[n]),lw(.25));if(x.ea==='gitter'){s+=Poly(Q(lo,hi,dOut,dOut+sgIn*.03),'#fff',col,lw(.25))}}
  else{s+=through()+hidden();if(x.ea==='kernbohrung')s+=L(pt(I,x.t,I.d[0]-sgIn*.06*-1),pt(I,x.t,I.d[n]-sgIn*.06),lw(.13),`${T(3)} ${T(.6)} ${T(.6)} ${T(.6)}`);else s+=L(pt(I,lo,I.d[0]),pt(I,hi,I.d[n]),lw(.13),da)}
  lc=outLab(4)}
 else if(x.ea==='glasbaustein'){const d0=mC-.04,d1=mC+.04;
  if(cuts){s+=Poly(Q(lo,hi,d0,d1),'#e3eef7',col,lw(.35));if(big){const nn=Math.max(1,Math.round(x.w/.19));for(let i=1;i<nn;i++){const tt=lo+i*x.w/nn;s+=L(pt(I,tt,d0),pt(I,tt,d1),lw(.13))}}
   s+=L(pt(I,lo,I.d[0]),pt(I,lo,I.d[n]),lw(.13))+L(pt(I,hi,I.d[0]),pt(I,hi,I.d[n]),lw(.13))}
  else s+=through()+hidden();
  lc=outLab(4)}
 if(lc&&fs>=4.5)s+=textAt(lc,la,labParts(x),fs,isS?'#0a84ff':'#111');
 return `<g data-id="${x.id}">${s}</g>`});

// Lichtschacht vor Kellerfenstern, freistehende Briefkästen
const bkPoly=e=>{const a=(+e.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),hw=e.w/2,hd=e.d/2;return[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(q=>[e.p[0]+q[0]*c-q[1]*s,e.p[1]+q[0]*s+q[1]*c])};
const bkLoc=(e,u,v)=>{const a=(+e.rot||0)*Math.PI/180;return[e.p[0]+u*Math.cos(a)-v*Math.sin(a),e.p[1]+u*Math.sin(a)+v*Math.cos(a)]};
// Lichtschacht unter den Wänden zeichnen (Fensterbeschriftung des Kerns bleibt lesbar), Beschriftung seitlich
C.HOOKS.planUnder.push(lv=>lsSvg(lv,false));
function lsSvg(lv,labOnly){const M=C.M,lw=C.lw,T=C.T,big=C.scale<=50,fs=T(big?2.0:1.8);let o='',lab='';
 for(const x of M.open){if(x.ea!=='kellerfenster')continue;const w=M.walls.find(v=>v.id===x.wall);if(!w||w.lv!==lv)continue;const I=C.infC.get(w.id);if(!I)continue;
  const n=I.ly.length,sgO=-(Math.sign(I.d[0]-I.d[n])||1),dO=I.d[n],lsT=+x.lsT||.4,wa=.06,lo=x.t-x.w/2-.1,hi=x.t+x.w/2+.1,P=(t,d)=>C.pt(I,t,d),isS=C.sel===x.id,col=isS?'#0a84ff':'#111';
  const outer=[P(lo-wa,dO),P(lo-wa,dO+sgO*(lsT+wa)),P(hi+wa,dO+sgO*(lsT+wa)),P(hi+wa,dO)],inner=[P(lo,dO),P(lo,dO+sgO*lsT),P(hi,dO+sgO*lsT),P(hi,dO)];
  const d='M'+outer.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(' ')).join('L')+'ZM'+inner.slice().reverse().map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z';
  o+=`<g data-id="${x.id}"><path d="${d}" fill="${C.fillOf('beton')}" fill-rule="evenodd" stroke="${col}" stroke-width="${lw(.35)}"/>`;
  // Gitterrost
  const nr=Math.max(2,Math.round((hi-lo)/(big?.08:.16)));for(let i=1;i<nr;i++){const tt=lo+i*(hi-lo)/nr,a=C.W2S(P(tt,dO)),b=C.W2S(P(tt,dO+sgO*lsT));o+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="${lw(.1)}" pointer-events="none"/>`}
  o+='</g>';
  if(fs>=4.5){const rev=C.txtW.kehrt(I.u),c=C.W2S(P(rev?lo-wa-C.pm(1.5):hi+wa+C.pm(1.5),dO+sgO*lsT/2));lab+=textAt(c,angOf(I.u),[['LS '+cmv(hi-lo)+'/'+cmv(lsT)+' · KF '],[String(cmv(x.w)),'o:'+x.id+':w'],['/'],[String(cmv(x.h)),'o:'+x.id+':h']],fs,col).replace('text-anchor="middle"','text-anchor="start"')}}
 return labOnly?lab:o}
C.HOOKS.planDraw.push(lv=>{const M=C.M,lw=C.lw,T=C.T,big=C.scale<=50,fs=T(big?2.0:1.8);let o=lsSvg(lv,true);
 for(const e of ebks().filter(e=>e.lv===lv)){const isS=C.sel===e.id||C.hl.has(e.id),col=isS?'#0a84ff':'#111',P=bkPoly(e),g=bkG(e);
  o+=`<g data-id="${e.id}"><polygon points="${C.PL(P)}" fill="${isS?'#dbeafe':'#fff'}" stroke="${col}" stroke-width="${lw(.25)}"/>`;
  const fr=[bkLoc(e,-e.w/2,-e.d/2),bkLoc(e,e.w/2,-e.d/2)].map(C.W2S);o+=`<line x1="${fr[0][0].toFixed(1)}" y1="${fr[0][1].toFixed(1)}" x2="${fr[1][0].toFixed(1)}" y2="${fr[1][1].toFixed(1)}" stroke="${col}" stroke-width="${lw(.5)}"/>`;
  if(!e.her)for(let i=1;i<g.cols;i++){const u=-e.w/2+i*e.w/g.cols,a=C.W2S(bkLoc(e,u,-e.d/2))/* mod:import2 */,b=C.W2S(bkLoc(e,u,e.d/2));o+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="${lw(.13)}"/>`}
  for(const u of [-e.w/2+.1,e.w/2-.1]){const c=C.W2S(bkLoc(e,u,0)),r=Math.max(1.5,.03*C.pv.s);o+=`<rect x="${(c[0]-r).toFixed(1)}" y="${(c[1]-r).toFixed(1)}" width="${(2*r).toFixed(1)}" height="${(2*r).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${lw(.13)}" stroke-dasharray="${T(1)} ${T(.6)}"/>`}// Pfosten
  o+='</g>';if(fs>=4.5){const c=C.W2S(bkLoc(e,0,-e.d/2-C.pm(3.5)));o+=textAt(c,-(+e.rot||0)%180,[[(e.her?'BK '+e.her.name+' '/* mod:import2 */:'BK '+e.n+' Fächer ')+cmv(e.w)+'/'+cmv(e.h)]],fs,col)}}
 return o});
// Freistehende Briefkästen ziehen
let DRG=null;
C.HOOKS.down.push((e,p)=>{if(C.viewMode!=='plan'||e.button!==0||C.tool!=='sel'||e.shiftKey)return false;const id=C.hitId(e);if(!id||!/^EB\d+$/.test(id))return false;const el=C.findAny(id);if(!el)return false;C.select(id);DRG={el,p0:p,o:el.p.slice(),mv:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
C.HOOKS.move.push((e,p)=>{if(!DRG)return false;const g=C.gs();let d=sub(p,DRG.p0);d=[Math.round(d[0]/g)*g,Math.round(d[1]/g)*g];DRG.el.p=add(DRG.o,d);DRG.mv=len(d)>0;C.renderPlan();return true});
C.HOOKS.up.push(()=>{if(!DRG)return false;const m=DRG.mv;DRG=null;if(m)C.commit();else C.refresh();return true});

/* ================= Schnitt und Fassade ================= */
C.HOOKS.elevData.push(({E,items,cuts,U,Dp,ivCut})=>{const M=C.M,pt=C.pt;
 for(let i=0;i<items.length;i++){const it=items[i];if(it.t!=='d'||!isEa(it.o))continue;const o=it.o;
  let pts=[[it.u0,it.z0],[it.u1,it.z0],[it.u1,it.z1],[it.u0,it.z1]];
  if(o.ea==='kernbohrung'){const uc=(it.u0+it.u1)/2,zc=(it.z0+it.z1)/2,r=(it.u1-it.u0)/2;pts=[];for(let k=0;k<28;k++){const a=k/28*2*Math.PI;pts.push([uc+r*Math.cos(a),zc+r*Math.sin(a)])}}
  items[i]={t:'p',d:it.d,pts,u0:it.u0,u1:it.u1,z0:it.z0,z1:it.z1,fill:o.ea==='glasbaustein'?'#e3eef7':o.ea==='kernbohrung'?'#f4f4f4':'#fff',eao:o,aus:it.aus,lapT:it.lapT}}
 // Schnitt durch das Element: Rahmen des Kerns ersetzen
 for(const w of M.walls){const I=C.infC.get(w.id),lv=C.lvOf(w.lv);if(!I||!lv)continue;const n=I.ly.length,Q=(a,b,dA,dB)=>[pt(I,a,dA),pt(I,b,dA),pt(I,b,dB),pt(I,a,dB)];
  for(const o of M.open){if(o.wall!==w.id||!isEa(o)||o.ea==='kellerfenster')continue;const lo=o.t-o.w/2,hi=o.t+o.w/2,zb=lv.z+(o.sill||0),zt=zb+o.h;
   const P=Q(lo,hi,I.d[0],I.d[n]),ds=P.map(Dp);if(!(E.cut&&Math.min(...ds)<0&&Math.max(...ds)>0))continue;const full=ivCut(P);if(!full)continue;
   for(let k=cuts.length-1;k>=0;k--){const c=cuts[k];if(c.mat==='frame'&&!c.poly&&c.u0>=full[0]-1e-4&&c.u1<=full[1]+1e-4&&c.z0>=zb-1e-3&&c.z1<=zt+1e-3)cuts.splice(k,1)}
   const add=(dA,dB,z0,z1,mat)=>{const iv=ivCut(Q(lo,hi,dA,dB));if(iv&&z1>z0)cuts.push({u0:iv[0],u1:iv[1],z0,z1,mat})};
   const sgIn=Math.sign(I.d[0]-I.d[n])||1,dIn=I.d[0],dOut=I.d[n],mC=(I.d[I.core]+I.d[I.core+1])/2;
   if(o.ea==='garage'){add(dIn,dIn+sgIn*.05,zb,zt-.02,'frame');add(dIn+sgIn*.05,dIn+sgIn*.3,zt-.04,zt+.02,'luft')}
   else if(o.ea==='haustuer')add(mC-C.TUERD/2,mC+C.TUERD/2,zb,zt,'frame');/* mod:tueranschluss Rahmen in Wandmitte wie im Grundriss */
   else if(o.ea==='briefkasten'){add(dOut,dIn,zb,zb+.02,'frame');add(dOut,dIn,zt-.02,zt,'frame');add(dOut,dOut+sgIn*.02,zb,zt,'frame');add(dIn-sgIn*.02,dIn,zb,zt,'frame')}
   else if(o.ea==='gitter')add(dOut,dOut+sgIn*.03,zb,zt,'frame');
   else if(o.ea==='glasbaustein')add(mC-.04,mC+.04,zb,zt,'glas')}}
 // Freistehende Briefkästen
 for(const e of ebks()){const lv=C.lvOf(e.lv);if(!lv)continue;const P=bkPoly(e),ds=P.map(Dp),z0=lv.z+(e.uk!=null?+e.uk:.9)/* mod:import2 UK 0 */,z1=z0+e.h;
  const posts=[-e.w/2+.1,e.w/2-.1].map(u=>{const c=bkLoc(e,u,0);return[[c[0]-.03,c[1]-.03],[c[0]+.03,c[1]-.03],[c[0]+.03,c[1]+.03],[c[0]-.03,c[1]+.03]]});
  if(E.cut&&Math.min(...ds)<0&&Math.max(...ds)>0){const iv=ivCut(P);if(iv)cuts.push({u0:iv[0],u1:iv[1],z0,z1,mat:'frame'});for(const q of posts){const j=ivCut(q);if(j)cuts.push({u0:j[0],u1:j[1],z0:lv.z,z1:z0,mat:'stahl'})}continue}
  if(E.cut&&Math.max(...ds)<=0)continue;const us=P.map(U),u0=Math.min(...us),u1=Math.max(...us);
  for(const q of posts){const qu=q.map(U),a=Math.min(...qu),b=Math.max(...qu);items.push({t:'p',d:Math.min(...q.map(Dp))-.001,pts:[[a,lv.z],[b,lv.z],[b,z0],[a,z0]],u0:a,u1:b,fill:'#fff'})}
  items.push({t:'p',d:Math.min(...ds)-.002,pts:[[u0,z0],[u1,z0],[u1,z1],[u0,z1]],u0,u1,z0,z1,fill:'#fff',eab:e,hinten:Dp(bkLoc(e,0,-e.d/2))>Dp(bkLoc(e,0,e.d/2))+1e-6||Math.abs(U(bkLoc(e,e.w/2,0))-U(bkLoc(e,-e.w/2,0)))<e.w*.5})}});
C.HOOKS.elevDraw.push(D=>{let o='';const lw=C.lw,P=(u,z)=>C.W2S([u,z]).map(v=>v.toFixed(1)).join(','),L=(a,b,c,d,wd=.13,da='')=>`<path d="M${P(a,b)}L${P(c,d)}" fill="none" stroke="#222" stroke-width="${lw(wd)}"${da?` stroke-dasharray="${da}"`:''} pointer-events="none"/>`,R=(a,b,c,d,fill='none',wd=.13)=>`<polygon points="${P(a,b)} ${P(c,b)} ${P(c,d)} ${P(a,d)}" fill="${fill}" stroke="#222" stroke-width="${lw(wd)}" pointer-events="none"/>`;
 const big=C.scale<=50;
 const bk=(u0,u1,z0,z1,e,sp)=>{const {T}=bkTeile(u1-u0,z1-z0,bkG(e));let s='';/* sp = von hinten gesehen */if(sp)return s;
  for(const t of T){if(!big&&!/ablage|klappe|platte/.test(t.art))continue;const a=u0+t.x0,b=u0+t.x1;s+=R(a,z0+t.z0,b,z0+t.z1,t.art==='sprech'||t.art==='taste'?'#ddd':'#fff',/schild|name|taste|sprech/.test(t.art)?.1:.18)}
  return s};
 for(const i of D.items){if(i.t!=='p')continue;
  if(i.eab){if(!i.eab.her)o+=bk(i.u0,i.u1,i.z0,i.z1,i.eab,i.hinten);continue}// mod:import2
  const x=i.eao;if(!x)continue;const u0=i.u0,u1=i.u1,z0=i.z0,z1=i.z1;
  if(x.ea==='garage'){const fr=.06,typ=x.typ||'sek';o+=R(u0,z0,u1,z1,'#fff',.25)+R(u0+fr,z0,u1-fr,z1-fr,'#fff',.13);
   if(typ==='sek'){const np=Math.max(3,Math.round((z1-fr-z0)/.53));for(let k=1;k<np;k++){const z=z0+k*(z1-fr-z0)/np;o+=L(u0+fr,z,u1-fr,z,.13)}}
   else if(typ==='roll'){const st=big?.1:.2;for(let z=z0+st;z<z1-fr-.01;z+=st)o+=L(u0+fr,z,u1-fr,z,.1)}
   else{const nv=Math.max(4,Math.round((u1-u0)/.25));for(let k=1;k<nv;k++){const u=u0+fr+k*(u1-u0-2*fr)/nv;o+=L(u,z0,u,z1-fr,.1)}}
   if(typ!=='roll')o+=R((u0+u1)/2-.1,z0+.95,(u0+u1)/2+.1,z0+1.0,'#222',.1)}
  else if(x.ea==='haustuer'){const lb=C.lapO(x),st=Math.max(.2,Math.min(x.w-.6,+x.st||.4))-lb,hinR=(x.sts||'r')==='r'===(i.aus!==false),fr=.06,fa=C.tuerR(x)-lb/* mod:leibung sichtbarer Rahmen */,fo=C.tuerO(x).r-(i.lapT||0),PF=C.tueran.PF,gu=.1;/* mod:tueranschluss oben bis Decke, Pfosten am Seitenteil */
   const sA=hinR?u1-st:u0,sB=hinR?u1:u0+st,dA=hinR?u0:u0+st,dB=hinR?u1-st:u1;
   const d0=dA+(hinR?fa:0),d1=dB-(hinR?0:fa),zf=z1-fo;o+=R(u0,z0,u1,z1,'#fff',.25)+R(d0,z0,d1,zf,'#efe3cc',.13)+R(sA+(hinR?PF:fa),z0+gu,sB-(hinR?fa:PF),zf-.04,'#e3eef7',.13)+(fo>.2?L(u0,zf+.06,u1,zf+.06,.13):'');
   const gx=hinR?d1-.12:d0+.08;if(i.aus!==false&&C.tueran.griff(x)==='s'){const [g0,g1]=C.tueran.gz(x,zf-z0),gm=hinR?d1-.09:d0+.09;o+=R(gm-.015,z0+g0,gm+.015,z0+g1,'#fff',.18)}else o+=R(gx,z0+1.0,gx+.04,z0+1.1,'#222',.1);
   if(big){const ha=hinR?d0:d1,ox=hinR?d1:d0;o+=L(ox,z0,ha,(z0+zf)/2,.13,`${C.T(1.2)} ${C.T(.8)}`)+L(ha,(z0+zf)/2,ox,zf,.13,`${C.T(1.2)} ${C.T(.8)}`)}}
  else if(x.ea==='briefkasten'){o+=R(u0,z0,u1,z1,'#fff',.25)+(x.her?''/* mod:import2 */:bk(u0,u1,z0,z1,x,i.aus===false))}
  else if(x.ea==='gitter'){o+=R(u0,z0,u1,z1,'#fff',.18);const st=Math.max(.025,(z1-z0)/8);for(let z=z0+st;z<z1-.005;z+=st)o+=L(u0+.015,z,u1-.015,z,.13)}
  else if(x.ea==='glasbaustein'){const nu=Math.max(1,Math.round((u1-u0)/.19)),nz=Math.max(1,Math.round((z1-z0)/.19));for(let k=1;k<nu;k++){const u=u0+k*(u1-u0)/nu;o+=L(u,z0,u,z1,.1)}for(let k=1;k<nz;k++){const z=z0+k*(z1-z0)/nz;o+=L(u0,z,u1,z,.1)}o+=R(u0,z0,u1,z1,'none',.25)}
  else if(x.ea==='kernbohrung'){const uc=(u0+u1)/2,zc=(z0+z1)/2,r=(u1-u0)/2+.04;o+=L(uc-r,zc,uc+r,zc,.1,`${C.T(2)} ${C.T(.5)} ${C.T(.5)} ${C.T(.5)}`)+L(uc,zc-r,uc,zc+r,.1,`${C.T(2)} ${C.T(.5)} ${C.T(.5)} ${C.T(.5)}`)}}
 return o});

/* ================= 3D ================= */
C.HOOKS.open3.push((o,{I,lo,hi,z0,B,prism,isO})=>{if(!isEa(o)||o.ea==='kellerfenster')return false;const pt=C.pt,n=I.ly.length,sgIn=Math.sign(I.d[0]-I.d[n])||1,dIn=I.d[0],dOut=I.d[n],mC=(I.d[I.core]+I.d[I.core+1])/2;
 const R=(s0,s1,a0,a1)=>[pt(I,s0,a0),pt(I,s1,a0),pt(I,s1,a1),pt(I,s0,a1)],zb=z0+(o.sill||0),zt=zb+o.h,K=k=>B(isO?'sel':k);
 const box=(k,s0,s1,a0,a1,za,zz)=>{const b=K(k);prism(b.a,b.ids,o.id,R(s0,s1,Math.min(a0,a1),Math.max(a0,a1)),za,zz)};
 if(o.ea==='garage'){const typ=o.typ||'sek';box('frame',lo,hi,dIn,dIn+sgIn*.04,zb,zt);if(typ==='sek'){const np=Math.max(3,Math.round(o.h/.53));for(let k=1;k<np;k++){const z=zb+k*o.h/np;box('frame',lo,hi,dIn-sgIn*.005,dIn,z-.01,z+.01)}}}
 else if(o.ea==='haustuer'){/* mod:tueranschluss Rahmen je Wand, oben bis Decke oder unter die Dämmung, Pfosten am Glas, Stossgriff */
  const st=Math.max(.2,Math.min(o.w-.6,+o.st||.4)),r=(o.sts||'r')==='r',R1=C.tuerR(o),PF=C.tueran.PF,zf=zt-C.tuerO(o).r,dA=r?lo+R1:lo+st,dB=r?hi-st:hi-R1,pA=r?hi-st:lo+st-PF,gA=r?pA+PF:lo+R1,gB=r?hi-R1:pA,m0=mC-C.TUERD/2,m1=mC+C.TUERD/2;
  box('frame',lo,lo+R1,m0,m1,zb,zt);box('frame',hi-R1,hi,m0,m1,zb,zt);box('frame',lo+R1,hi-R1,m0,m1,zf,zt);box('frame',pA,pA+PF,m0,m1,zb,zf);box('door',dA,dB,m0,m1,zb,zf);
  if(gB-gA>.02){box('frame',gA,gB,m0,m1,zb,zb+.1);box('frame',gA,gB,m0,m1,zf-.04,zf);box('glass',gA,gB,mC-.005,mC+.005,zb+.1,zf-.04)}
  C.griff3(o,{I,lo:dA,hi:dB,z0:zb,d:m0,dA:m1,B,prism,isO})}
 else if(o.ea==='briefkasten'){box('aluk',lo,hi,dOut,dOut+sgIn*.03,zb,zt);box('aluk',lo,hi,dIn,dIn-sgIn*.02,zb,zt);if(!o.her){const re=sgIn*(C.pt(I,1,0)[0]-C.pt(I,0,0)[0])*I.n[1]-sgIn*(C.pt(I,1,0)[1]-C.pt(I,0,0)[1])*I.n[0]>0;/* links und rechts von aussen gesehen */for(const t of bkTeile(hi-lo,o.h,bkG(o)).T){const v=BKV(t.art);box(v[0],re?lo+t.x0:hi-t.x1,re?lo+t.x1:hi-t.x0,dOut,dOut-sgIn*v[1],zb+t.z0,zb+t.z1)}}}
 else if(o.ea==='gitter'){const st=Math.max(.025,o.h/8);for(let z=zb+st/2;z<zt;z+=st)box('frame',lo,hi,dOut,dOut+sgIn*.03,z-.005,z+.005)}
 else if(o.ea==='glasbaustein')box('glass',lo,hi,mC-.04,mC+.04,zb,zt);
 return true});
// Front der Briefkästen: Fugen und Einwurf zeigen sich als Tiefe, Aluminium farblos wie die Bürovorlage
const BKV=a=>a==='klappe'?['alu',.006]:/ablage|platte/.test(a)?['alu',.014]:a==='schild'?['putz',.009]:a==='name'?['putz',.017]:a==='taste'?['frame',.019]:['frame',.017];
let MC3=null;const mats3=()=>MC3||(MC3=((S)=>({sel:S({color:0x7fb6ff}),beton:S({color:0xbfc1c3}),frame:S({color:0x3b4048,roughness:.5}),alu:S({color:0xd9dde1,roughness:.55}),aluk:S({color:0x868c93,roughness:.6}),putz:S({color:0xffffff}),rost:S({color:0x6b7076,metalness:.4,roughness:.5})}))(o=>new C.THREE.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o))));
C.HOOKS.build3.push((model3,{li,pick})=>{const THREE=C.THREE,M=C.M,grp={};const G=k=>grp[k]=grp[k]||{a:[],ids:[]};
 M.levels.forEach((lv,i)=>{if(C.cutTop&&i>li)return;
  for(const x of M.open){if(x.ea!=='kellerfenster')continue;const w=M.walls.find(v=>v.id===x.wall);if(!w||w.lv!==lv.id)continue;const I=C.infC.get(w.id);if(!I)continue;
   const n=I.ly.length,sgO=-(Math.sign(I.d[0]-I.d[n])||1),dO=I.d[n],lsT=+x.lsT||.4,wa=.06,lo=x.t-x.w/2-.1,hi=x.t+x.w/2+.1,P=(t,d)=>C.pt(I,t,d),R=(s0,s1,a0,a1)=>{const A=Math.min(a0,a1),Bv=Math.max(a0,a1);return[P(s0,A),P(s1,A),P(s1,Bv),P(s0,Bv)]};
   const zb=lv.z+x.sill-.15,zt=lv.z+x.sill+x.h+.05,isS=C.sel===x.id,b=G(isS?'sel':'beton'),r=G(isS?'sel':'rost');
   C.prism(b.a,b.ids,x.id,R(lo-wa,lo,dO,dO+sgO*(lsT+wa)),zb,zt);C.prism(b.a,b.ids,x.id,R(hi,hi+wa,dO,dO+sgO*(lsT+wa)),zb,zt);C.prism(b.a,b.ids,x.id,R(lo,hi,dO+sgO*lsT,dO+sgO*(lsT+wa)),zb,zt);C.prism(b.a,b.ids,x.id,R(lo,hi,dO,dO+sgO*lsT),zb-.06,zb);
   C.prism(r.a,r.ids,x.id,R(lo,hi,dO,dO+sgO*lsT),zt-.03,zt)}
  for(const e of ebks().filter(e=>e.lv===lv.id)){const z0=lv.z+(e.uk!=null?+e.uk:.9)/* mod:import2 UK 0 */,isS=C.sel===e.id,g3=k=>G(isS?'sel':k),f=g3('aluk'),kasten=(b,u0,u1,v0,v1,za,zb)=>C.prism(b.a,b.ids,e.id,[bkLoc(e,u0,v0),bkLoc(e,u1,v0),bkLoc(e,u1,v1),bkLoc(e,u0,v1)],za,zb);kasten(f,-e.w/2,e.w/2,-e.d/2+(e.her?0:.014),e.d/2,z0,z0+e.h);
   if(!e.her)for(const t of bkTeile(e.w,e.h,bkG(e)).T){const v=BKV(t.art);kasten(g3(v[0]),-e.w/2+t.x0,-e.w/2+t.x1,-e.d/2+.014-v[1],-e.d/2+.014,z0+t.z0,z0+t.z1)}
   for(const u of [-e.w/2+.1,e.w/2-.1]){const c=bkLoc(e,u,0);C.prism(f.a,f.ids,e.id,[[c[0]-.03,c[1]-.03],[c[0]+.03,c[1]-.03],[c[0]+.03,c[1]+.03],[c[0]-.03,c[1]+.03]],lv.z,z0)}}});
 const MC=mats3();
 for(const [k,b] of Object.entries(grp)){if(!b.a.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();try{C.boxUV(g)}catch(_){}
  const m=new THREE.Mesh(g,MC[k]);m.userData.std=MC[k];try{m.userData.cap=C.capMat(MC[k],'ea_'+k)}catch(_){}m.castShadow=true;m.receiveShadow=true;m.userData.ids=b.ids;m.name='einbau_'+k;model3.add(m);pick.push(m)}});

/* ================= Eigenschaften ================= */
const row=C.row,o2=(k,v,arr)=>`<select data-eak="${k}">${arr.map(([a,b])=>`<option value="${a}" ${String(a)===String(v)?'selected':''}>${b}</option>`).join('')}</select>`,n2=(k,v,step=1)=>`<input type="number" data-eak="${k}" value="${v}" step="${step}">`;
C.HOOKS.props.push((el,id)=>{if(!el)return'';
 if(/^EB\d+$/.test(id)){const lv=C.lvOf(el.lv);return `<p class="ttl">Briefkastenanlage freistehend</p><p class="sub">${C.esc(lv?lv.name:'')} · ${cmv(el.w)}/${cmv(el.h)} cm, Tiefe ${cmv(el.d)} cm, auf zwei Pfosten</p>`+(el.her?''/* mod:import2 */:row('Fächer',n2('n',el.n))+row('Sonnerie',o2('son',el.son||'',[['','automatisch im freien Feld'],['s','Sonnerie'],['g','Sonnerie und Gegensprechanlage'],['n','keine (an der Haustür)']])))+row('UK über Boden cm',n2('uk',cmv(el.uk!=null?+el.uk:.9)/* mod:import2 */))+row('Drehung °',n2('rot',+el.rot||0,15))+
  `<p class="sub">Post: Einwurf zwischen 0.70 und 1.40 m über Boden. Im Plan ziehen verschiebt.</p><div class="btns"><button class="ib rot" data-act="del">Löschen</button></div>`}
 if(C.kindOf(id)!=='open'||!isEa(el))return'';const w=C.M.walls.find(x=>x.id===el.wall);if(!w)return'';
 let h=`<p class="ttl">${C.esc(NAME[el.ea])}</p><p class="sub">${C.esc(labTxt(el))} · in Wand ${w.id} (${C.esc(C.WT[w.type].kurz)})</p>`;
 if(el.ea==='garage')h+=row('Torart',o2('typ',el.typ||'sek',Object.entries(GTYP)));
 if(el.ea==='kernbohrung')h+=row('Ø cm',C.num('w',cmv(el.w)));else if(el.ea!=='briefkasten'||el.her/* mod:import2 */){const LB=el.kind==='tuer'&&C.leibO(el)/* mod:leibung */,m=k=>Math.round(C.tuerMass(el,k)*1e4)/100;h+=row(LB?el.ea==='garage'?'Breite roh cm':'Durchgang Breite cm':'Breite cm',C.num('w',m('w')))+row(LB?el.ea==='garage'?'Höhe fertig cm':'Durchgang Höhe cm':'Höhe cm',C.num('h',m('h')))}
 if(el.ea==='briefkasten'&&!el.her/* mod:import2 */)h+=row('Fächer',n2('n',el.n||1))+row('Sonnerie',o2('son',el.son||'',[['','automatisch im freien Feld'],['s','Sonnerie'],['g','Sonnerie und Gegensprechanlage'],['n','keine (an der Haustür)']]))+row('Grösse',`<output>${cmv(el.w)}/${cmv(el.h)} cm</output>`);
 if(el.ea==='haustuer')h+=row('Seitenteil cm',n2('st',cmv(+el.st||.4)))+row('Seitenteil',o2('sts',el.sts||'r',[['r','rechts'],['l','links']]))+row('Aufgehen',C.opt('swing',el.swing,[['in','zur Innenseite'],['out','zur Aussenseite']]));
 if(el.ea!=='garage'&&el.ea!=='haustuer')h+=row(el.ea==='kernbohrung'?'UK über Boden cm':'Brüstung cm',C.num('sill',cmv(el.sill||0)));
 if(el.ea==='kellerfenster')h+=row('Lichtschacht Tiefe cm',n2('lsT',cmv(+el.lsT||.4)))+row('Öffnungsart',o2('oa',el.oa||'k',[['k','Kipp'],['dk','Dreh-Kipp'],['fest','fest verglast']]));
 h+=C.phRow(el);const [lo]=[(()=>{try{return C.clear?C.clear(w)[0]:0}catch(_){return 0}})()];
 h+=row('Abstand',`<input type="number" data-k="pos" value="${cmv(el.t-el.w/2-lo)}" title="cm ab Wandecke innen">`);
 return h+`<p class="sub">Text im Plan anklicken ändert die Grösse. Im Plan ziehen verschiebt.</p><div class="btns"><button class="ib" data-eakz="1">Anderes Einbauteil …</button><button class="ib rot" data-act="del">Löschen</button></div>`});
// Grösse nach Fächern und Sonneriefeld; in der Wand nur, wenn es Platz hat (sonst Fehlertext, Grösse bleibt)
function bkNeu(el){const s=bkMass(el),w0=el.w,h0=el.h;el.w=s.w;el.h=s.h;if(!el.ea)return'';const f=C.fitOpening(C.M.walls.find(x=>x.id===el.wall),el.t,el.w,el);if(f.err){el.w=w0;el.h=h0;return f.err}el.t=f.t;return''}
{const pp=document.querySelector('#props');
 pp.addEventListener('change',e=>{const t=e.target,k=t.dataset.eak;if(!k)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;const v=t.value,nv=parseFloat(String(v).replace(',','.'));
  if(k==='typ'||k==='sts'||k==='oa')el[k]=v;
  else if(k==='son'){const a=el.son;if(v)el.son=v;else delete el.son;const f=bkNeu(el);if(f){if(a)el.son=a;else delete el.son;C.say(f)}}
  else if(!isNaN(nv)){
   if(k==='n'){const n0=el.n;el.n=bkGrid(nv).n;const f=bkNeu(el);if(f){el.n=n0;C.say(f)}}
   if(k==='uk')el.uk=Math.max(0,nv/100);if(k==='rot')el.rot=nv;if(k==='st')el.st=Math.max(.2,Math.min(el.w-.6,nv/100));if(k==='lsT')el.lsT=Math.max(.2,nv/100)}
  C.commit()});
 pp.addEventListener('click',e=>{if(e.target.dataset&&e.target.dataset.eakz){katOpen()}})}
// Kernbohrung bleibt rund: Höhe = Durchmesser
C.HOOKS.refresh.push(()=>{let ch=false;for(const o of (C.M&&C.M.open)||[])if(o.ea==='kernbohrung'&&Math.abs(o.h-o.w)>1e-6){o.h=o.w;ch=true}if(ch)C.commit()});

/* ================= Prüfung ================= */
C.HOOKS.checks.push(()=>{const out=[];const M=C.M;
 for(const o of M.open){if(!isEa(o))continue;
  if(o.ea==='garage'&&o.h<2.0)out.push(['w',`Garagentor ${f2(o.w)}/${f2(o.h)}: Durchfahrtshöhe unter 2.00 m.`,o.id]);
  if(o.ea==='garage'&&o.w<2.3)out.push(['w',`Garagentor ${f2(o.w)}/${f2(o.h)}: lichte Breite unter 2.30 m (Personenwagen, VSS 40 291).`,o.id]);
  if(o.ea==='briefkasten'){const z=o.sill+o.h;if(o.sill<.7||z>1.4+.3)out.push(['i',`Briefkastenanlage: Einwurf zwischen 0.70 und 1.40 m über Boden (Post).`,o.id])}}
 return out});

/* ================= Befehlszeile ================= */
const num=s=>{const v=parseFloat(String(s).replace(',','.'));return isNaN(v)?null:(v>=10?v/100:v)};
function viaCmd(id,size){const c=cat(id);if(size)SIZE[c.id]=Object.assign(SIZE[c.id]||{},size);CUR=id;
 const w=C.sel&&C.kindOf(C.sel)==='wall'?C.findAny(C.sel):null;
 if(w&&!c.frei){C.joints();const I=C.infC.get(w.id)||C.info(w);const r=placeIn(w,c,I.L/2);if(r.err){NOKAT=true;C.setTool('einbau');return r.err+' '+c.name+' bereit – über eine freie Stelle der Wand fahren und klicken.'}C.commitSel(r.o.id);return (c.tpl?c.name:labTxt(r.o))+' in die gewählte Wand gesetzt.'}
 NOKAT=true;C.setTool('einbau');const sp=c.frei?null:specOf(c);return c.name+(sp?' '+(c.ea==='briefkasten'?((SIZE[c.id]||{}).n||c.x.n)+' Fächer':c.ea==='kernbohrung'?'Ø '+cmv(sp.w):c.ea==='garage'||c.ea==='haustuer'?f2(sp.w)+'/'+f2(sp.h):cmv(sp.w)+'/'+cmv(sp.h)):' '+((SIZE[c.id]||{}).n||c.x.n)+' Fächer')+' bereit – '+(c.frei?'in den Plan klicken.':'über eine Wand fahren und klicken.')}
C.HOOKS.commands.push(s=>{let m;
 if(/^(einbauteile?|einbau|katalog)$/.test(s)){NOKAT=true;C.setTool('einbau');katOpen();return 'Katalog der Einbauteile geöffnet.'}
 if((m=s.match(/^(?:garagentor|garage|tor|sektionaltor|kipptor|rolltor)(?:\s+(sektional|kipp|roll)\w*)?(?:\s+([\d.,]+)(?:\s*[x×\/]\s*([\d.,]+))?)?$/))){const k0=s.startsWith('kipp')?'kipp':s.startsWith('roll')?'roll':s.startsWith('sektional')?'sek':null,k=(m[1]||k0||'sek').replace('sektional','sek');
  const sz={};if(m[2])sz.w=num(m[2]);if(m[3])sz.h=num(m[3]);return viaCmd('gt_'+k,sz)}
 if((m=s.match(/^briefkast\w*(?:\s+(\d+))?(?:\s+(?:fächer|faecher|fach))?(?:\s+(frei\w*|eingelassen|wand))?$/))){const n=m[1]?+m[1]:null,fr=m[2]&&m[2].startsWith('frei');return viaCmd(fr?'bk_frei':'bk_wand',n?{n}:{})}
 if((m=s.match(/^(?:haustür|haustuer|eingangstür)(?:\s+([\d.,]+)(?:\s*[x×\/]\s*([\d.,]+))?)?$/))){const sz={};if(m[1])sz.w=num(m[1]);if(m[2])sz.h=num(m[2]);return viaCmd('ht_st',sz)}
 if((m=s.match(/^(?:kellerfenster|lichtschacht)(?:\s+([\d.,]+)(?:\s*[x×\/]\s*([\d.,]+))?)?$/))){const sz={};if(m[1])sz.w=num(m[1]);if(m[2])sz.h=num(m[2]);return viaCmd('kf_ls',sz)}
 if((m=s.match(/^(?:lüftungsgitter|lueftungsgitter|gitter)(?:\s+([\d.,]+)(?:\s*[x×\/]\s*([\d.,]+))?)?$/))){const sz={};if(m[1])sz.w=num(m[1]);if(m[2])sz.h=num(m[2]);return viaCmd('lg',sz)}
 if((m=s.match(/^(?:kernbohrung|bohrung)(?:\s+(?:ø|d)?\s*([\d.,]+))?$/))){const sz={};if(m[1])sz.w=num(m[1]);return viaCmd('kb',sz)}
 if((m=s.match(/^glasbaustein\w*(?:\s+([\d.,]+)(?:\s*[x×\/]\s*([\d.,]+))?)?$/))){const sz={};if(m[1])sz.w=num(m[1]);if(m[2])sz.h=num(m[2]);return viaCmd('gb',sz)}
 return null});
// Register-Leiste: direkte Knöpfe unter Öffnungen
C.RB&&C.RB.extra.push(()=>({tab:'Zeichnen',group:'Öffnungen',icon:'<rect x="3" y="6" width="18" height="14"/><path d="M3 10.5h18M3 15h18" opacity=".6"/>',label:'Garagentor',run(){choose('gt_sek')},on:()=>C.tool==='einbau'&&CUR.startsWith('gt_')}),
 ()=>({tab:'Zeichnen',group:'Öffnungen',icon:'<rect x="4" y="7" width="16" height="11"/><path d="M12 7v11M4 12.5h16M6 9.5h4M14 9.5h4"/>',label:'Briefkasten',run(){choose('bk_wand')},on:()=>C.tool==='einbau'&&CUR.startsWith('bk_')}));
C.RB&&C.RB.extra.push(()=>({tab:'Zeichnen',group:'Bauteile',icon:'<rect x="8" y="3" width="8" height="18"/><path d="M8 3l8 18M16 3L8 21" opacity=".5"/>',label:'Stütze eckig',run(){choose('st_e')},on:()=>false}),
 ()=>({tab:'Zeichnen',group:'Bauteile',icon:'<ellipse cx="12" cy="5" rx="5" ry="2"/><path d="M7 5v14M17 5v14M7 19a5 2 0 0 0 10 0"/>',label:'Stütze rund',run(){choose('st_r')},on:()=>false}));
