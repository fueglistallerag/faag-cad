// mod:logo – Name und Logo «BAUZENTRO CAD» (Christian 12.2026: «für so ein richtiges Programm braucht es das Logo,
// Bauzentro-Logo sicher, vielleicht CAD hinten anhängen, BZ CAD oder so»).
// Zeichen aus BAUZENTRO (faag-automate src/app/icon.svg): vier dunkle Winkel um ein goldenes Quadrat.
// Drei Wortmarken: «BAUZENTRO | CAD» (Vorgabe, Christian 14.12.2026), «BAUZENTRO CAD», «BZ CAD».
// Umschalten: Datei › Einstellungen: Logo, oder Befehl «logo bz» / «logo bauzentro» / «logo strich».
// Kopfzeile, Tab-Titel, Favicon, Hilfe und dezent auf jedem Planblatt («erstellt mit BAUZENTRO CAD»).
const C=window.CAD;const H=C.HOOKS;
const DUNKEL='#1A181D',GOLD='#B19C0F',HELL='#F4F2EC';
const PFADE=['M10,10 L46,10 L46,29.2 L29.2,29.2 L29.2,46 L10,46 Z','M54,10 L90,10 L90,46 L70.8,46 L70.8,29.2 L54,29.2 Z',
 'M10,54 L29.2,54 L29.2,70.8 L46,70.8 L46,90 L10,90 Z','M70.8,54 L90,54 L90,90 L54,90 L54,70.8 L70.8,70.8 Z'];
// Zeichen als SVG-Inhalt (viewBox 0 0 100 100); dunkel=true: Winkel hell (für dunklen Grund)
const zeichenInhalt=(dunkel=false)=>PFADE.map(d=>`<path fill="${dunkel?HELL:DUNKEL}" d="${d}"/>`).join('')+`<rect x="37.2" y="37.2" width="25.6" height="25.6" fill="${GOLD}"/>`;
const zeichenSvg=(px=22,dunkel=false)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${px}" height="${px}" aria-hidden="true">${zeichenInhalt(dunkel)}</svg>`;
const VAR={
 voll:{name:'BAUZENTRO CAD',teile:[['BAUZENTRO',0],[' ',0],['CAD',1]]},
 bz:{name:'BZ CAD',teile:[['BZ',0],[' ',0],['CAD',1]]},
 strich:{name:'BAUZENTRO | CAD',teile:[['BAUZENTRO',0],['|',2],['CAD',1]]}};
const KEY='bzcad-logo';
// Christian 14.12.2026: «logo mit trennstrich» → Vorgabe «BAUZENTRO | CAD»; die anderen bleiben wählbar
let ART='strich';// mod:menue7 Logo fest «BAUZENTRO | CAD» (Christian 21.12.2026), keine Auswahl mehr im Datei-Menü
const name=()=>VAR[ART].name;

// Wortmarke als HTML (Kopfzeile, Hilfe)
function marke(px=20){const v=VAR[ART];
 return zeichenSvg(px)+`<span class="lgw">`+v.teile.map(([t,k])=>k===1?`<b class="lgc">${t}</b>`:k===2?`<i class="lgs"></i>`:t===' '?' ':`<span>${t}</span>`).join('')+`</span>`}

const st=document.createElement('style');st.textContent=
 'header>.brand.lg{display:flex;align-items:center;gap:7px;color:'+DUNKEL+';font-weight:700;letter-spacing:.6px}'+
 '.brand.lg .lgw{display:inline-flex;align-items:center;white-space:nowrap}.lgc{color:'+GOLD+';font-weight:700;margin-left:.32em}'+
 '.lgs{display:inline-block;width:1.5px;height:1em;background:#9a978f;margin:0 .45em 0 .45em}.lgs+.lgc{margin-left:0}'+
 '.brand.lg small{font-weight:500;color:var(--leise);letter-spacing:0;margin-left:4px}'+
 '#help .lghd{display:flex;align-items:center;gap:10px;margin:0 0 10px;font-size:20px;font-weight:700;color:'+DUNKEL+';letter-spacing:.6px}'+
 '#dmenuL button.lgopt{justify-content:flex-start;align-items:center;gap:7px}#dmenuL .lgopt kbd{margin-left:auto}#dmenuL .lgopt.on{font-weight:700}#dmenuL .lgopt .lgw{font-weight:700;letter-spacing:.4px}';
document.head.appendChild(st);

function favicon(){const url='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${zeichenInhalt()}</svg>`);
 let l=document.querySelector('link[rel="icon"]');if(!l){l=document.createElement('link');l.rel='icon';document.head.appendChild(l)}
 l.type='image/svg+xml';l.href=url}
function anwenden(){const b=document.querySelector('header .brand');
 if(b){b.classList.add('lg');b.innerHTML=marke(20)+'<small>Prototyp</small>';b.title=name()+' – Architektur-CAD (Prototyp)';b.setAttribute('aria-label',name())}
 document.title=name();favicon();
 const h=document.querySelector('#help>div');if(h){let k=h.querySelector('.lghd');if(!k){k=document.createElement('div');k.className='lghd';h.insertBefore(k,h.firstChild)}k.innerHTML=marke(28)}
 if(C.viewMode==='layout'&&C.renderPlan)C.renderPlan()}
anwenden();

function setzen(a){if(!VAR[a])return null;ART=a;try{localStorage.setItem(KEY,a)}catch(_){}anwenden();return VAR[a].name}

// Planblatt: klein unten rechts im Rand unter dem Plankopf, grau (auch im PDF)
H.paper.push((S,exp,W,Hh)=>{const F=C.FONT,x=W-10,y=Hh-5.2,h=1.8,s=2.4;
 const txt='erstellt mit '+name();const w=txt.length*h*.5;
 return `<g data-lgpk="1" pointer-events="none" opacity=".75"><g transform="translate(${(x-w-s-1).toFixed(2)} ${(y-s+.35).toFixed(2)}) scale(${s/100})">${zeichenInhalt()}</g>`+
  `<text x="${x}" y="${y}" font-size="${h}" font-family="${F}" fill="#666" text-anchor="end">${C.esc(txt)}</text></g>`});

// Datei-Menü: Einstellungen › Logo (das Menü baut sich bei jedem Öffnen neu)
function menuErg(){const m=document.getElementById('dmenuL');if(!m||m.querySelector('[data-logo]'))return;
 const opt=k=>{const a=ART;ART=k;const h=`<button class="lgopt${a===k?' on':''}" data-logo="${k}" title="Name und Logo «${VAR[k].name}»">${marke(14)}${a===k?'<kbd>✓</kbd>':''}</button>`;ART=a;return h};
 m.insertAdjacentHTML('beforeend','<hr><h5>Einstellungen: Logo</h5>'+Object.keys(VAR).map(opt).join(''))}
function menuInit(){const m=document.getElementById('dmenuL');if(!m)return false;
 new MutationObserver(()=>{if(m.classList.contains('on'))menuErg()}).observe(m,{attributes:true,attributeFilter:['class'],childList:true});
 m.addEventListener('click',e=>{const b=e.target.closest('[data-logo]');if(!b)return;const n=setzen(b.dataset.logo);if(n)C.say('Name und Logo: «'+n+'».')});return true}
// mod:menue7 kein Abschnitt «Einstellungen: Logo» mehr im Datei-Menü (menuErg/menuInit bleiben ungenutzt)

H.commands.push(s=>{const m=s.match(/^(?:logo|name)(?:\s+(.+))?$/);if(!m)return;return 'Name und Logo sind fest: «'+name()+'».';/* mod:menue7 */const w=(m[1]||'').replace(/[«»"]/g,'').trim();
 const k=!w?null:/^(bz|bz ?cad|kurz)$/.test(w)?'bz':/^(strich|\||bauzentro ?\| ?cad)$/.test(w)?'strich':/^(voll|bauzentro|bauzentro ?cad|standard)$/.test(w)?'voll':null;
 if(!k)return 'Logo jetzt «'+name()+'». Umschalten: «logo bauzentro», «logo bz» oder «logo strich» (auch Datei › Einstellungen: Logo).';
 return 'Name und Logo: «'+setzen(k)+'».'});
H.start.push(anwenden);

C.logo={get art(){return ART},set:setzen,name,zeichenSvg,zeichenInhalt,VAR};
