// mod:befehle – Befehle des gewählten Bauteils fix in der Leiste oben (Christian 26.12.2026)
// «Diese Befehle sollen auch gleich in der fixen Menüleiste oben angezeigt werden … nur die auswählbaren sind farbig, die anderen grau.»
// 1. Eine Zeile unter den Registern, in jedem Register gleich und immer gleich hoch: der Plan springt nie.
// 2. Links die allgemeinen Befehle (Verschieben, Kopieren, Drehen, Spiegeln, Löschen) immer am gleichen Ort, grau wenn sie nicht gehen.
// 3. Daneben die Befehle des gewählten Bauteils, sie wechseln mit der Auswahl. Was keinen Platz hat, steht unter «Mehr ▾».
// Quelle ist das Rechtsklick-Menü selbst (C.kontext.itemsFor): keine zweite Liste, ein neuer Eintrag dort erscheint auch hier.
const C=window.CAD,H=C.HOOKS,K=C.kontext,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));

/* ---------- Allgemeine Befehle: Beschriftung, Eintrag im Rechtsklick-Menü, Symbol ---------- */
const ALLG=[
 ['mv','Verschieben',/^Verschieben$/,'M8 1v14M1 8h14M8 1l-2.5 2.5M8 1l2.5 2.5M8 15l-2.5-2.5M8 15l2.5-2.5M1 8l2.5-2.5M1 8l2.5 2.5M15 8l-2.5-2.5M15 8l-2.5 2.5'],
 ['co','Kopieren',/^Kopieren$/,'M5 5h9v9H5zM2 11V2h9'],
 ['r9','Drehen 90°',/^Drehen 90°$/,'M13 8a5 5 0 1 1-1.5-3.6M13 2v3h-3'],
 ['ro','Drehen frei',/^Drehen frei/,'M2 14L13 5M2 14h12M9.5 14a7 7 0 0 0-2-4.5'],
 ['mm','Spiegeln',/^Spiegeln ↔$/,'M8 1v14M6 4L2 8l4 4zM10 4l4 4-4 4z'],
 ['del','Löschen',/^(Löschen|Abbruch \(gelb\))$/,'M3 4h10M6 4V2h4v2M4.5 4l.8 10h5.4l.8-10']];
// Reihenfolge der Bauteil-Befehle: Wichtiges zuerst, Seltenes zuletzt (landet bei wenig Platz unter «Mehr»)
const VORN=[/^Typ wechseln/,/^Tiefe Vorwand/,/^Aufbau umkehren/,/^Als Brüstung/,/^Öffnungsart/,/^Flügel/,/^Masse und Öffnung/,/^Aufgehrichtung/,/^Anschlag/,/^Form /,/^Wand teilen/];
const HINTEN=[/Projektnorden/,/^An Linie ausrichten/,/^Bad-Trennwand/,/^Nur dieses Stück/,/^Vorhangfassade/,/^Abbruch \(Stück\)/];
const rang=t=>{let i=VORN.findIndex(r=>r.test(t));if(i>=0)return i;i=HINTEN.findIndex(r=>r.test(t));return i>=0?200+i:100};
const kurz=t=>t.length>24?t.replace(/\s*\([^)]*\)\s*$/,''):t;

/* ---------- Gerüst ---------- */
document.head.insertAdjacentHTML('beforeend',`<style id="bflcss">
#bfl{display:flex;align-items:center;gap:1px;height:32px;padding:0 8px;border-top:1px solid #e6e9ee;background:#fafbfd;overflow:hidden;white-space:nowrap;user-select:none}
#bfl button{border:1px solid transparent;background:none;border-radius:6px;height:26px;padding:0 7px;display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:12px;color:var(--ink);cursor:pointer;flex:none}
#bfl button svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none;color:var(--akzent)}
#bfl button:hover:not(:disabled){background:var(--akz2);border-color:#cfe0f2}
#bfl button:focus-visible{outline:2px solid var(--sel);outline-offset:-1px}
#bfl button.rot,#bfl button.rot svg{color:var(--rot)}
#bfl button:disabled,#bfl button:disabled svg{color:#b3b9c2;cursor:default}
#bfl .bfsep{width:1px;height:18px;background:var(--rand);margin:0 7px;flex:none}
#bfl .bfn{font-size:12px;font-weight:700;color:var(--akzent);margin-right:5px;flex:none;max-width:210px;overflow:hidden;text-overflow:ellipsis}
#bfl .bfn.leer{font-weight:400;color:var(--leise);max-width:none}
#bfl i{font-style:normal;font-size:10px;color:var(--leise)}
#bfK{display:flex;align-items:center;gap:1px;flex:1 1 0;min-width:0;overflow:hidden}
@media(max-width:1250px){#bfl .bfa span{display:none}#bfl .bfa{padding:0 6px}}
</style>`);
const Z=document.createElement('div');Z.id='bfl';Z.setAttribute('role','toolbar');Z.setAttribute('aria-label','Befehle zum gewählten Bauteil');
Z.innerHTML=ALLG.map(([k,n,,d])=>`<button type="button" class="bfa${k==='del'?' rot':''}" data-bfa="${k}" title="${n}" disabled><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg><span>${n}</span></button>`).join('')+'<span class="bfsep"></span><div id="bfK"></div>';
$('#rb').appendChild(Z);
const F=$('#bfK');

/* ---------- Inhalt ---------- */
let M0=null,BEF=[],REST=[],KEY='',WO=null;// Menü der Auswahl, sichtbare Befehle, Rest für «Mehr»
document.addEventListener('pointerdown',e=>{if(e.button===0&&e.target.closest&&e.target.closest('#svg')){const r=C.svg.getBoundingClientRect();WO=C.viewMode==='plan'?C.S2W(e.clientX-r.left,e.clientY-r.top):null}},true);
const ANS=['plan','schnitt','ansicht','d3'];
function menue(){if(!ANS.includes(C.viewMode)||C.blatt||C.tool!=='sel')return null;const ids=K.selIds();if(!ids.length)return null;
 // Bezugspunkt wie beim Rechtsklick: dort, wo das Bauteil angeklickt wurde
 return K.itemsFor({id:ids[0],p:WO||K.center(ids)||[0,0]})}
const allg=(m,re)=>m&&m.L.find(r=>r&&r.t&&re.test(r.t))||null;
function zeichne(){const m=menue();M0=m;
 for(const [k,n,re] of ALLG){const b=Z.querySelector(`[data-bfa="${k}"]`),r=allg(m,re);b.disabled=!r;b.title=r?r.t.replace(/ …$/,'')+(r.key?' ('+r.key+')':''):n+(m?': geht bei diesem Bauteil nicht':': zuerst ein Bauteil anklicken')}
 const eig=m?m.L.filter(r=>r&&r!=='-'&&r.t&&!r.t.startsWith('Mehr')&&!ALLG.some(a=>a[2].test(r.t))):[];
 const mehr=m?m.L.find(r=>r&&r.t&&r.t.startsWith('Mehr')&&r.sub):null,ph=m?m.L.filter(r=>r&&r.ph!==undefined):[];
 const S=eig.map((r,i)=>[rang(r.t),i,r]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
 const rot=S.filter(r=>r.cls==='rot');BEF=S.filter(r=>r.cls!=='rot');
 const immer=[...ph,...(mehr?mehr.sub():[]),...rot];
 const h=m?`<span class="bfn" title="${esc(m.hd)}">${esc(m.hd)}</span>`+BEF.map((r,i)=>`<button type="button" data-bf="${i}" title="${esc(r.t)}${r.key&&r.key!=='›'?' ('+esc(r.key)+')':''}">${esc(kurz(r.t))}${r.sub?'<i>▾</i>':''}</button>`).join('')+'<button type="button" data-bfm="1" title="Weitere Befehle">Mehr<i>▾</i></button>'
  :'<span class="bfn leer">Bauteil anklicken: hier stehen seine Befehle</span>';
 if(h!==KEY){KEY=h;F.innerHTML=h}
 passe(immer)}
let IMM=[];
function passe(immer){if(immer)IMM=immer;REST=IMM;const mb=F.querySelector('[data-bfm]');if(!mb)return;
 const bs=[...F.querySelectorAll('[data-bf]')];for(const b of bs)b.hidden=false;mb.hidden=false;mb.style.display='';
 bs.forEach(b=>b.style.display='');const W=F.clientWidth;let x=F.firstElementChild.offsetWidth+6;const w=bs.map(b=>b.offsetWidth+1),wm=mb.offsetWidth+2,sum=w.reduce((a,b)=>a+b,0);
 const alle=x+sum+(IMM.length?wm:0)<=W;let n=bs.length;if(!alle){n=0;for(const v of w){if(x+v+wm>W)break;x+=v;n++}}
 bs.forEach((b,i)=>{if(i>=n)b.style.display='none'});
 const zu=BEF.slice(n);REST=zu.length&&IMM.length?[...zu,'-',...IMM]:[...zu,...IMM];mb.style.display=REST.length?'':'none'}
// Erst nach dem Bild: das Anwählen wartet nie auf die Leiste
let RQ=0;function bald(){if(RQ)return;RQ=requestAnimationFrame(()=>{RQ=0;if(C.drag||K.MODE)return;try{zeichne()}catch(e){console.warn('Befehlsleiste',e)}})}
H.refresh.push(()=>{/* mod:befehle */bald()});
new ResizeObserver(()=>passe()).observe(F);

/* ---------- Bedienung ---------- */
Z.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const q=b.getBoundingClientRect(),d=b.dataset;
 b.blur();// sonst löst Enter nach dem getippten Abstand den Knopf nochmals aus
 if(K.MODE)K.modeCancel();if(C.schieben6&&C.schieben6.MV)C.schieben6.cancel();// ein angefangenes Verschieben/Drehen zuerst abbrechen
 zeichne();if(!M0)return;const m=M0;
 const auf=(hd,L)=>K.menu({hd,L,id:m.id,ids:m.ids},q.left-2,q.bottom+1);
 if(d.bfm)return auf(m.hd,REST);
 if(d.bfa==='del'){K.delSel(false);bald();return}// wie Entf, im Umbau mit der Frage Abbruch/Löschen
 const r=d.bfa?allg(m,ALLG.find(a=>a[0]===d.bfa)[2]):BEF[+d.bf];if(!r)return;
 if(r.sub)return auf(m.hd+' · '+kurz(r.t),r.sub());
 if(r.f)r.f();
 if((d.bfa==='mv'||d.bfa==='co')&&!(m.ids.length===1&&C.kindOf(m.ids[0])==='open'))C.say((d.bfa==='co'?'Kopieren':'Verschieben')+': Richtung mit der Maus zeigen, Abstand tippen «1.20» + Enter. Klick setzt ab, Esc bricht ab.');
 bald()});
C.befehle={zeichne,get m(){return M0},get rest(){return REST}};
bald();
