// mod:listen8 – Listen ohne Doppel (Christian 22.12.2026 «ok so machen» zum Vorschlag):
// 1. «Fensterliste» und «Fensterliste nach Typ» sind eine Liste: in der Fensterliste oben «Einzeln | Nach Typ».
// 2. «Planliste» fällt links weg (die Pläne stehen schon in der Leiste).
// 3. Eine «Materialliste», gegliedert nach Wänden, Decken und Teilen (Spalte «Gruppe»).
// Die bisherigen Listen bleiben im Hintergrund bestehen (Blätter, die sie tragen, und der Fensterplan zeigen sie weiter).
const C=window.CAD;
export const VERSTECKT=new Set(['plan','fensterpos','mw','md','mt']);
function mat(){const L=C.listen.LISTS,o=[];const map=(k,grp,f)=>{if(L[k])for(const r of L[k].rows())o.push({...r,v:Object.assign({grp},f(r.v))})};
 map('mw','Wände',v=>({bt:v.typ,bez:v.name,gs:v.gs,mat:v.schicht,st:v.st,A:v.A,V:v.V}));
 map('md','Decken',v=>({bt:v.bt,bez:'',gs:v.gs,mat:v.schicht,st:v.st,A:v.A,V:v.V}));
 map('mt','Teile',v=>({bt:v.teil,bez:v.bez,gs:v.gs,mat:v.mat,n:v.n,L:v.L,V:v.V}));return o}
function einrichten(){const L=C.listen&&C.listen.LISTS;if(!L||L.mat)return!!L;
 L.mat={name:'Materialliste',rows:mat,cols:[{k:'grp',n:'Gruppe'},{k:'bt',n:'Bauteil / Typ'},{k:'bez',n:'Bezeichnung',aus:true},{k:'gs',n:'Geschoss'},{k:'mat',n:'Schicht / Material'},{k:'st',n:'Stärke cm',z:1,d:1},{k:'A',n:'Fläche m²',z:1,s:1,d:2},{k:'n',n:'Anzahl',z:1,s:1},{k:'L',n:'Länge m',z:1,s:1,d:2},{k:'V',n:'Volumen m³',z:1,s:1,d:3}],
  fuss:()=>'Wände: Achslänge × lichte Höhe abzüglich Öffnungen; Decken über die Geschossfläche; Teile: Stützen, Unterzüge, Treppen u. a.'};
 if(L.fenster)L.fenster.name='Fensterliste';return true}
if(!einrichten()){const t=setInterval(()=>{if(einrichten())clearInterval(t)},200)}
// Umschalter in der offenen Liste und Auswahl ohne die versteckten Doppel
function panel(){const p=document.getElementById('lsP');if(!p)return;const cur=C.listen.cur;
 const sel=p.querySelector('[data-lssel]');if(sel)for(const o of [...sel.options])if(VERSTECKT.has(o.value)&&o.value!==cur&&!(cur==='fenster'&&o.value==='fensterpos'))o.remove();
 const f=p.querySelector('.lsf');if(!f)return;let u=p.querySelector('#ls8typ');
 if(cur==='fenster'||cur==='fensterpos'){if(u&&u.parentNode!==f){u.remove();u=null}if(!u){u=document.createElement('span');u.id='ls8typ';u.style.cssText='display:inline-flex;gap:0;margin-left:6px';f.insertBefore(u,f.children[1]||null)}
  if(u.dataset.cur===cur)return;u.dataset.cur=cur;u.innerHTML=`<button class="ib${cur==='fenster'?' on':''}" data-ls8="fenster" title="Jedes Fenster einzeln">Einzeln</button><button class="ib${cur==='fensterpos'?' on':''}" data-ls8="fensterpos" title="Gleiche Fenster als Typ zusammengefasst (wie im Fensterplan)">Nach Typ</button>`}
 else if(u)u.remove()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ls8]');if(!b)return;e.stopPropagation();C.listen.oeffnen(b.dataset.ls8)},true);
new MutationObserver(()=>{const p=document.getElementById('lsP');if(p&&!p.dataset.l8){p.dataset.l8=1;new MutationObserver(panel).observe(p,{childList:true,subtree:true})}panel()}).observe(document.getElementById('view')||document.body,{childList:true});
C.listen8={VERSTECKT};
// Ausgabe/Freigabe der Pläne (PDF, Druck, ZIP) bleibt erreichbar: Eintrag in der Gruppe «Pläne» statt über die Planliste
function plaeneAusgabe(){const ul=document.querySelector('#pbtree>[data-g="pl"]>ul');if(!ul||ul.querySelector('[data-pb="pal:liste"]')||!C.planausgabe)return;
 ul.insertAdjacentHTML('beforeend','<li data-pb="pal:liste" title="Blätter freigeben, als PDF, Druck oder ZIP ausgeben">Pläne ausgeben …</li>')}
{const t=document.getElementById('pbtree');if(t){new MutationObserver(plaeneAusgabe).observe(t,{childList:true});plaeneAusgabe()}else C.HOOKS.start.push(()=>{const t2=document.getElementById('pbtree');if(t2)new MutationObserver(plaeneAusgabe).observe(t2,{childList:true});plaeneAusgabe()})}
