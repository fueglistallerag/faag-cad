// mod:projektwahl – oben eine klare Reihe: Projekt · Variante · Plan (Christian 22.12.2026: «Oben will ich das Projekt umstellen,
// dass ich dort von Plan zu Plan von Projekt zu Projekt wechseln kann»; «Beispielhaus, ein leeres Blatt braucht sie oben nicht»;
// «wegen der Variante, wie ich das einstelle … nicht gesehen»; Planblatt-Knopf oben doppelt).
// · Projekt ▾ neben dem Namen: Liste mit Suche nach Nummer und Name. Im BAUZENTRO die laufenden Projekte (BZ_SERVER.projekte),
//   sonst die im Browser gespeicherten. Vor dem Wechsel wird gespeichert (bzSpeicher.vorWechsel, sonst im Browser).
//   Klick auf den Namen selbst = Projektdaten wie bisher.
// · Variante: dieselben Varianten wie bisher (M.variants/M.av, Feld #vsel2 unten), hier nur sichtbar; «+ Variante» legt eine an.
// · Plan: alle Pläne links (Situation, Grundrisse, Schnitte, Fassaden, 3D, Planblätter) in einer Auswahl, «+ Neues Planblatt».
// Die alte Auswahl «Beispielhaus / Leeres Blatt» und der Knopf «Planblatt» sind weg (neu nur über Datei › Neu, Planblatt links).
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RB=()=>C.RB&&C.RB.datei;
const bz=()=>{const S=window.BZ_SERVER;return S&&Array.isArray(S.projekte)&&S.projekte.length?S:null};

/* ---------- alte Bedienelemente oben aus dem Weg (bleiben im DOM für Befehle und Tests) ---------- */
function alteWeg(){for(const id of ['proj','bzProj']){const e=document.getElementById(id);if(e)e.classList.add('pw-alt')}const b=$('#blatt');if(b)b.style.display='none'}

/* ---------- Projekt ---------- */
let PM=null;
function liste(){const S=bz(),cur=C.M&&C.M.bzId;if(S)return S.projekte.map(p=>({id:p.id,nr:p.nummer||'',name:p.name||'',ort:p.ort||'',bz:true,on:p.id===cur}));
 const L=(RB()&&RB().list())||[],pid=C.M&&C.M.projId,pk=C.pkGet?C.pkGet():{};const out=L.map(x=>({id:x.id,nr:x.nr||'',name:x.name||'Projekt',ort:'',bz:false,on:x.id===pid}));
 if(!out.some(x=>x.on))out.unshift({id:pid||'',nr:pk.projnr||'',name:pk.projekt||'Aktuelles Projekt',ort:'',bz:false,on:true});return out}
function projMenu(){if(PM){zu();return}const b=$('#pwProj').getBoundingClientRect(),d=document.createElement('div');d.id='pwMenu';
 d.innerHTML=`<input id="pwSuch" placeholder="Nummer oder Name suchen" autocomplete="off"><div class="pwl"></div><div class="pwf">${bz()?'Laufende Projekte aus BAUZENTRO':'Im Browser gespeicherte Projekte'} · <a href="#" data-pwneu="1">Neues Projekt (frei zeichnen)</a></div>`;
 document.body.appendChild(d);d.style.left=Math.max(4,Math.min(b.left-120,innerWidth-380))+'px';d.style.top=(b.bottom+4)+'px';PM=d;
 const draw=()=>{const q=d.querySelector('#pwSuch').value.trim().toLowerCase(),L=liste().filter(p=>!q||(p.nr+' '+p.name+' '+p.ort).toLowerCase().includes(q));
  d.querySelector('.pwl').innerHTML=L.length?L.map(p=>`<div class="it${p.on?' on':''}" data-pwid="${esc(p.id)}" data-pwbz="${p.bz?1:0}"><b>${esc(p.nr)}</b> ${esc(p.name)}${p.ort?` <small>${esc(p.ort)}</small>`:''}${p.on?' <small>· offen</small>':''}</div>`).join(''):'<div class="leer">Nichts gefunden.</div>'};
 draw();const s=d.querySelector('#pwSuch');s.oninput=draw;s.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')zu();if(e.key==='Enter'){const f=d.querySelector('.it');if(f)f.click()}};setTimeout(()=>s.focus(),0);
 d.onpointerdown=e=>e.stopPropagation();
 d.onclick=async e=>{if(e.target.closest('[data-pwneu]')){e.preventDefault();zu();if(RB())RB().neu('leer');return}
  const it=e.target.closest('[data-pwid]');if(!it||it.classList.contains('on'))return;zu();await wechseln(it.dataset.pwid,it.dataset.pwbz==='1')}}
function zu(){if(PM){PM.remove();PM=null}}
async function wechseln(id,ausBZ){
 if(ausBZ){try{if(C.bzSpeicher&&C.bzSpeicher.vorWechsel)await Promise.race([C.bzSpeicher.vorWechsel(),new Promise(r=>setTimeout(r,2000))])}catch(e){}
  try{if(C.M&&C.M.bzId)localStorage.setItem('bzcad-bz-'+C.M.bzId,C.snap())}catch(e){}
  const u=new URL(location.href);u.searchParams.set('projekt',id);location.href=u.toString();return}
 if(RB())RB().zuletzt(id)}

/* ---------- Variante (Spiegel von #vsel2) ---------- */
function varSync(){const src=$('#vsel2'),s=$('#pwVar');if(!src||!s)return;const sig=[...src.options].map(o=>o.value+'='+o.textContent).join('|')+'#'+src.value;if(s.dataset.sig===sig)return;s.dataset.sig=sig;
 const ohne=[...src.options].filter(o=>o.value!=='+');s.innerHTML=[...src.options].map(o=>`<option value="${esc(o.value)}"${o.value===src.value?' selected':''}>${esc(o.value==='+'?'+ Variante …':ohne.length<2&&o.value==='Basis'?'Variante: Basis':o.textContent)}</option>`).join('')}
function varWahl(){const src=$('#vsel2'),s=$('#pwVar');if(!src||!s)return;src.value=s.value;src.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(()=>{s.dataset.sig='';varSync()},50)}

/* ---------- Plan (alle Pläne der Liste links) ---------- */
function planSync(){const s=$('#pwPlan'),T=$('#pbtree');if(!s||!T)return;const G=[...T.querySelectorAll('.tg')].filter(g=>['sit','gr','sn','fa','d3','pl'].includes(g.dataset.g)||/Situation|Grundriss|Schnitt|Fassade|3D|Pläne/.test((g.firstElementChild||{}).textContent||''));
 const items=G.map(g=>({t:(g.firstElementChild||{}).textContent||'',L:[...g.querySelectorAll('li[data-pb]')].filter(li=>!/^\+/.test(li.textContent.trim())||/Planblatt/.test(li.textContent)).filter(li=>!/^pal:/.test(li.dataset.pb))}));
 const sig=items.map(g=>g.t+':'+g.L.map(li=>li.dataset.pb+(li.classList.contains('on')?'*':'')+li.textContent).join(',')).join('|');if(s.dataset.sig===sig)return;s.dataset.sig=sig;
 let on=null;s.innerHTML=items.filter(g=>g.L.length).map(g=>`<optgroup label="${esc(g.t)}">${g.L.map(li=>{const k=li.dataset.pb,o=li.classList.contains('on');if(o)on=k;return`<option value="${esc(k)}"${o?' selected':''}>${esc(/^\+/.test(li.textContent.trim())?'+ Neues Planblatt':li.textContent.trim())}</option>`}).join('')}</optgroup>`).join('');
 if(!on)s.insertAdjacentHTML('afterbegin','<option value="" selected disabled>Plan wählen …</option>')}
function planWahl(){const s=$('#pwPlan'),k=s.value;if(!k)return;const li=document.querySelector(`#pbtree li[data-pb="${CSS.escape(k)}"]`);if(li)li.click();setTimeout(()=>{s.dataset.sig='';planSync()},60)}

function bauen(){if($('#pwProj'))return;const n=$('#pjname');if(!n)return;
 n.insertAdjacentHTML('afterend',`<button type="button" class="ib pw-btn" id="pwProj" title="Projekt wechseln – Liste mit Suche">▾</button><select class="ib" id="pwVar" title="Variante: «+ Variante …» legt eine Kopie des aktuellen Stands an. Parzelle, Grundlagen und Projektdaten gelten für alle Varianten."></select><select class="ib" id="pwPlan" title="Plan wählen: Situation, Grundrisse, Schnitte, Fassaden, 3D, Planblätter"></select>`);
 $('#pwProj').onclick=e=>{e.stopPropagation();projMenu()};$('#pwVar').onchange=varWahl;$('#pwPlan').onchange=planWahl;alteWeg();varSync();planSync()}
document.addEventListener('pointerdown',e=>{if(PM&&!PM.contains(e.target)&&e.target.id!=='pwProj')zu()},true);
H.start.push(()=>{bauen();setTimeout(()=>{alteWeg();varSync();planSync()},300)});
H.refresh.push(()=>{if(!$('#pwProj'))bauen();alteWeg();varSync();planSync()});
H.commands.push(s=>{if(/^(projekt wechseln|projekte|projektliste)$/i.test(s)){projMenu();return 'Projekt wählen: Nummer oder Name tippen.'}return null});
document.head.insertAdjacentHTML('beforeend',`<style>
.pw-alt{position:absolute!important;left:0;top:0;width:2px!important;height:2px!important;opacity:0;overflow:hidden;z-index:-1}
header .pw-btn{padding:2px 6px;min-width:0;margin-left:-4px}
header #pwVar{max-width:150px}header #pwPlan{max-width:190px}
@media(max-width:1350px){header #pwVar{max-width:105px}header #pwPlan{max-width:130px}header #pjname{max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}header .stand,header #stand{display:none}}
#pwMenu{position:fixed;z-index:70;width:370px;background:#fff;border:1px solid #d6dae0;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.16);padding:6px;font-size:13px}
#pwMenu #pwSuch{width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid #cfd5dd;border-radius:6px;margin-bottom:4px}
#pwMenu .pwl{max-height:340px;overflow:auto}#pwMenu .it{padding:6px 8px;border-radius:6px;cursor:pointer}#pwMenu .it:hover{background:#eaf2ff}#pwMenu .it.on{background:#f1f4f8;cursor:default}
#pwMenu small{color:#8a93a0}#pwMenu .pwf{font-size:11px;color:#8a93a0;padding:6px 8px 2px;border-top:1px solid #eef0f3;margin-top:4px}#pwMenu .leer{padding:8px;color:#8a93a0}
</style>`);
C.projektwahl={projMenu,wechseln,liste,varSync,planSync};
