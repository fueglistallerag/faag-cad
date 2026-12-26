// mod:ansichtsbefehle – Knöpfe der Ansicht (Schnitt, 3D) in der Leiste oben statt über der Zeichnung (Christian 26.12.2026)
// «Diese Menüpunkte sind neu und nur im Schnitt. Sie sollen auch in das Menü oben hineinkommen.»
// Die echten Knöpfe (#etb, #detbar, #d3bar) ziehen um, rechts in die Befehlszeile (mod/befehle.js); Nummern, Handler und
// Erweiterungen (4D, AR, Sonne, Sonnenschutz) bleiben. Zu sehen sind nur die Knöpfe der offenen Ansicht. Reicht der Platz nicht,
// bleiben die Symbole, der Name steht im Hinweis beim Darüberfahren.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s);
const Z=$('#bfl'),view=$('#view');
const IC={'[data-e="flip"]':'M2 5h11M10 2l3 3-3 3M14 11H3M6 8l-3 3 3 3','[data-e="rot"]':'M8 1v14M1 8h14M5 4l3-3 3 3M12 5l3 3-3 3','[data-e="plan"]':'M2 2h12v12H2zM2 8h12M5 6v4M11 6v4','[data-e="sdel"]':'M3 4h10M6 4V2h4v2M4.5 4l.8 10h5.4l.8-10',
 '[data-db="rect"]':'M2 3h12v10H2zM5 6h3M5 9h6','[data-db="kreis"]':'M8 2a6 6 0 1 0 .01 0M8 6v4M6 8h4','[data-db="auf"]':'M1 5h7M1 8h7M1 11h7M8 5l3-2h4M8 8h7M8 11l3 2h4',
 '#cut':'M2 6v8h12V6M2 6l3-4M14 6l-3-4','#iso':'M2 2h4v12H2zM9 2q4 2 0 4t0 4 0 4','#sec':'M8 1v14M2 4h4v8H2M10 4h4v8h-4','#fit3':'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4','#viz':'M8 5a3 3 0 1 0 .01 0M8 1v2M8 13v2M1 8h2M13 8h2',
 '#tm4d':'M8 2a6 6 0 1 0 .01 0M8 5v3l2 2','#ar_btn':'M8 2l5 3v6l-5 3-5-3V5zM3 5l5 3 5-3M8 8v6','#rd_sonne':'M8 5a3 3 0 1 0 .01 0M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13','#ss_btn':'M2 2h12M3 5h10M3 8h10M3 11h10M8 11v3'};
const bild=d=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="${d}" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`)}")`;
document.head.insertAdjacentHTML('beforeend',`<style id="bfvcss">
#bfv{display:flex;align-items:center;flex:none;margin-left:6px}
#bfv>*{display:none!important;position:static!important;align-items:center;gap:1px!important;flex-wrap:nowrap!important}
#bfv.schnitt #etb,#bfv.schnitt #detbar,#bfv.d3 #d3bar,#bfv.beide #d3bar{display:flex!important}#bfv.ka #d3bar{display:none!important}
#bfv.schnitt #etb,#bfv.schnitt #detbar,#bfv.d3:not(.ka) #d3bar,#bfv.beide:not(.ka) #d3bar{display:grid!important;grid-template-rows:21px 21px;grid-auto-flow:column}
#bfv.schnitt,#bfv.d3,#bfv.beide{border-left:1px solid var(--rand);padding-left:6px}#bfv.ka{border:0}
#bfv button::before{content:'';width:15px;height:15px;flex:none;background:currentColor;-webkit-mask:var(--b) center/contain no-repeat;mask:var(--b) center/contain no-repeat}
#bfv button{gap:4px!important;padding:0 6px!important}#bfv.eng button{font-size:0!important;gap:0!important;padding:0 5px!important}
#bfv input[type=range]{width:130px!important}#bfv.eng input[type=range]{width:80px!important}#bfv #tm4bar{border:0;background:none;padding:0 4px}
${Object.entries(IC).map(([s,d])=>`#bfv ${s}{--b:${bild(d)}}`).join('\n')}
</style>`);
const V=document.createElement('div');V.id='bfv';Z.appendChild(V);
// Platz: in der Mitte mindestens Name und «Mehr» des gewählten Bauteils. Reicht er nicht, verlieren zuerst die allgemeinen
// Befehle den Text (im Schnitt und 3D meist grau), dann die Knöpfe der Ansicht. Hängt nie von der Auswahl ab: nichts springt.
function eng(){const K=$('#bfK'),zu=()=>K.clientWidth<280;V.classList.remove('eng');Z.classList.remove('kurz');if(zu())Z.classList.add('kurz');if(V.offsetWidth&&zu())V.classList.add('eng')}
let RQ=0;const bald=()=>{if(!RQ)RQ=requestAnimationFrame(()=>{RQ=0;eng()})};
const MO=new MutationObserver(bald);
function hole(){for(const id of ['etb','detbar','d3bar']){const b=document.getElementById(id);if(b&&b.parentNode!==V){V.appendChild(b);MO.observe(b,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});bald()}}}
function stand(){const k=[...view.classList].join(' ');if(V.dataset.k===k)return;V.dataset.k=k;V.className=k;bald()}
new MutationObserver(stand).observe(view,{attributes:true,attributeFilter:['class']});
H.refresh.push(()=>{/* mod:ansichtsbefehle */hole()});H.start.push(hole);
addEventListener('resize',bald);
hole();stand();
