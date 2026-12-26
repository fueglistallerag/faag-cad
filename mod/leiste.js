// mod:leiste – Register «Zeichnen» vereinfacht (Christian 17.12.2026: «Die Liste oben dran müssen wir irgendwie kürzer machen …
//  Zahnrädchen für Einstellungen, dass man selber kann wählen, was man dort oben noch in dieser Liste angezeigt haben …
//  Ich würde alles mit Symbol oder mit einer optischen Darstellung viel besser finden … doppelklicken auf alles»).
// 1. Kurze Leiste: Wählen, Raum, Wand, Freiform | Fenster, Tür | Treppe, Bauteil | Dach | Zeichnen, Symbol | Referenzlinie.
//    Ausgeblendet (bleiben im DOM, über Galerie, Suchfeld und Tasten erreichbar): Vorhangfassade (→ Wand), Einbauteile,
//    Garagentor, Briefkasten (→ Bauteil, Garagentor/Haustür auch unter Tür), Fenster/Tür-Typen (→ Fenster/Tür), Stützen (→ Bauteil),
//    Dachaufbau (→ Dach und Bauteil).
// 2. Zahnrad am Ende der Leiste: alle Werkzeuge mit Symbol, Häkchen = in der Leiste, Reihenfolge ziehen oder ↑↓, «Standard».
//    Gespeichert pro Benutzer (localStorage bzcad-leiste).
// 3. Pfeil ▾ neben Wand, Fenster, Tür, Bauteil, Dach, Symbol: Galerie mit Vorschaubild je Typ. Klick wählt und setzt,
//    Doppelklick oder ✎ öffnet den Typ-Dialog: Fenster/Tür → Fenster- und Türtypen (mod/fenstertueren.js), Wand → Bauteiltypen
//    (mod/typen.js). Das Schnellfeld im Plan (Doppelklick, mod/fenstermenu.js) bekommt «Typ bearbeiten …» → derselbe Dialog.
// 4. Typenlisten links (Fenster-, Tür-, Wand-, Bauteilvorlagen) und die Typenliste im Fenster-/Türdialog mit Symbol.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const KEY='bzcad-leiste';

/* ---------- Standard der Leiste ---------- */
const DEF=['t:messen','t:mass'/* mod:innenmass Vermassen neben Messen */,'t:room','t:wall','t:ff','t:fenster','t:tuer','t:treppe','t:bauteil','pb:r:','t:zeichnen','t:symbol',// mod:bedienung2 Messen vorne
 't:stutzen','t:runden','t:abbr','x:Bauteiltypen','x:Übertragen','t:text','x:Beschriftung','t:kote','t:achse','t:hilfsl','t:refl','t:schnitt','t:detail','t:kamera','t:kanal','t:wolke','pb:pal:aend','x:Freeze','pb:beall:','x:Listen','x:Fensterplan','x:Fenster fürs Devis','x:Beläge fürs Devis'];
// Zeichnen, Ändern und Beschriften in einem Register (Christian 26.12.2026): Zeichnen gross, der Rest klein in zwei Reihen.
// Was auf schmalen Bildschirmen keinen Platz hat, steht von hinten her unter «Mehr ▾»; die Leiste bleibt gleich hoch.
const GRP={};for(const [g,L] of [['Messen','t:messen t:mass'],['Ändern','t:stutzen t:runden t:abbr x:Bauteiltypen x:Übertragen'],['Beschriften','t:text x:Beschriftung t:kote t:achse t:hilfsl t:refl'],['Schnitt und Detail','t:schnitt t:detail t:kamera t:kanal'],['Revision','t:wolke pb:pal:aend x:Freeze pb:beall:']])for(const k of L.split(' '))GRP[k]=g;
const GROSS=new Set(DEF.slice(2,12).concat('pb:tm:vf','t:einbau','t:gelaender','pb:k+:'));
// Jeder Knopf mit Text (Christian 26.12.2026 nachmittags «überall Text», ersetzt «klare Symbole ohne Text» vom Morgen)
const DEFHID=['x:Rückgängig','x:Wiederholen'/* stehen oben in der Kopfzeile */,'pb:tm:vf','t:einbau','t:gelaender'/* mod:gelaender unter Bauteil ▾ */,'x:Garagentor','x:Briefkasten','x:Fenster/Tür','x:Stütze eckig','x:Stütze rund','pb:k+:'];
const GAL={'t:wall':'wand','t:fenster':'fenster','t:tuer':'tuer','t:bauteil':'bauteil','pb:r:':'dach','t:symbol':'symbol'};
let CFG=null;// {o:[Schlüssel in Reihenfolge], h:[ausgeblendet]}
function cfgLoad(){try{const c=JSON.parse(localStorage.getItem(KEY));if(c&&Array.isArray(c.o)&&Array.isArray(c.h)){if(!c.v){c.v=2;/* eigene Leiste von vor dem 26.12.2026: Neues hinten anfügen */for(const k of DEF)if(!c.o.includes(k))c.o.push(k);c.h.push('x:Rückgängig','x:Wiederholen')}return c}}catch(e){}return std()}
function std(){return{v:2,o:DEF.concat(DEFHID),h:DEFHID.slice()}}
function cfgSave(){try{localStorage.setItem(KEY,JSON.stringify(CFG))}catch(e){}}
CFG=cfgLoad();

/* ---------- Stil ---------- */
document.head.insertAdjacentHTML('beforeend',`<style id="lscss">
.lsspl{display:flex;align-items:stretch}
.lsdd{border:1px solid transparent;background:none;border-radius:5px;width:13px;padding:0;margin:0 1px 0 -2px;color:var(--leise);cursor:pointer;font-size:10px;line-height:1;align-self:stretch;max-height:52px}
.lsdd:hover,.lsdd.on{background:var(--akz2);color:var(--ink)}
#rb .rbp[data-rbp="0"]{min-height:62.6px}/* flach: die Befehlszeile darunter hat zwei Reihen, die Zeichnung bleibt gleich hoch (26.12.2026) */
.rbb#lsGear svg{stroke-width:1.5}.rbb#lsGear>span{display:none}
#rb .rbp[data-rbp="0"] .rbg{padding:0 5px;flex:none}#rb .rbp[data-rbp="0"] .rbb{min-width:44px}
#rb .rbp:not([data-rbp="0"]){height:64px}#rb .rbp:not([data-rbp="0"]) .rbb,#rb .rbp .rbb#tmProj{padding-top:1px;padding-bottom:1px;gap:1px;line-height:1.05}#rb .rbp:not([data-rbp="0"]):not(.eng) .rbb{max-width:96px}#rb .rbp.eng:not([data-rbp="0"]) .rbb{max-width:70px}#rb .rbp:not(.eng) .rbb[data-rbk^="x:Einfügen/Plan übernehmen"]{max-width:112px}#rb .rbp:not([data-rbp="0"]) .rbb svg{width:20px;height:20px}/* alle Register gleich hoch: der Wechsel verschiebt den Plan nicht */
#rb .rbp[data-rbp="0"] #lsGear{min-width:36px;justify-content:center;min-height:47px}
#rb .rbk>div{display:grid;grid-template-rows:24px 24px;grid-auto-flow:column;gap:0 2px;align-content:start;justify-content:start}
#rb .rbp[data-rbp="0"] .rbk .rbb{flex-direction:row;justify-content:flex-start;gap:4px;min-width:0;max-width:none;min-height:0;height:23px;padding:0 5px;white-space:nowrap;font-size:11.5px}
#rb .rbp[data-rbp="0"] .rbk .rbb svg{width:19px;height:19px}
#lsMehr[hidden]{display:none}
#lsMehrL{display:none;position:fixed;z-index:75;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.16);padding:8px 6px;max-width:calc(100vw - 12px)}#lsMehrL.auf{display:flex;flex-direction:column;gap:8px}
#lsMehrL .rbg{border-right:0;align-items:flex-start}#lsMehrL .rbg>small{order:-1;padding:0 5px 2px}
#lsGal{position:fixed;z-index:76;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.16);width:min(600px,calc(100vw - 20px));max-height:min(70vh,560px);display:none;flex-direction:column;font-size:12px}
#lsGal.on{display:flex}
#lsGal .lsgh{display:flex;align-items:center;gap:8px;padding:8px 10px 6px;border-bottom:1px solid #eef1f4}
#lsGal .lsgh b{font-size:13px;flex:1}
#lsGal .lsgh small{color:var(--leise)}
#lsGal .lsgb{overflow:auto;padding:4px 10px 10px}
#lsGal h5{margin:10px 0 4px;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#6b7280;font-weight:600}
#lsGal .lsgg{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px}
.lsgi{position:relative;border:1px solid #e3e7ec;background:#fff;border-radius:8px;padding:6px 4px 5px;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;font:inherit;font-size:11px;line-height:1.15;color:var(--ink);text-align:center;min-height:96px}
.lsgi:hover{border-color:#9cbbe0;background:#f5f9fe}.lsgi.on{border-color:var(--akzent);background:#e9f2fc;box-shadow:inset 0 0 0 1px var(--akzent)}
.lsgi svg{width:64px;height:48px;flex:none;background:#fafbfc;border-radius:5px}
.lsgi small{color:var(--leise);font-size:10px}
.lsgi .lsed{position:absolute;top:3px;right:3px;width:18px;height:18px;border-radius:9px;font-style:normal;font-size:11px;line-height:18px;color:var(--leise);display:none}
.lsgi:hover .lsed{display:block}.lsgi .lsed:hover{background:var(--akzent);color:#fff}
#lsGal .lsgf{display:flex;gap:6px;align-items:center;padding:7px 10px;border-top:1px solid #eef1f4;color:var(--leise);font-size:11px}
#lsGal .lsgf span{flex:1}
#lsGal button.ib,#lsDlg button.ib{font-size:12px}
#lsDlg{position:fixed;inset:0;z-index:80;background:rgba(20,30,40,.28);display:none;align-items:center;justify-content:center}
#lsDlg.on{display:flex}
#lsDlg .lsd{background:#fff;border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.25);width:min(440px,94vw);max-height:86vh;display:flex;flex-direction:column;font-size:13px}
#lsDlg .lsdh{display:flex;align-items:center;padding:10px 14px 4px}#lsDlg .lsdh b{flex:1;font-size:14px}
#lsDlg .lsdh button{border:0;background:none;font-size:18px;cursor:pointer;color:var(--leise)}
#lsDlg p{margin:0 14px 6px;color:var(--leise);font-size:12px}
#lsDlg ul{list-style:none;margin:0;padding:0 8px;overflow:auto;flex:1}
#lsDlg li{display:flex;align-items:center;gap:8px;padding:3px 6px;border-radius:6px;border:1px solid transparent}
#lsDlg li:hover{background:#f5f7fa}#lsDlg li.drag{opacity:.4}#lsDlg li.over{border-top:2px solid var(--akzent)}
#lsDlg li.aus{color:#9aa1ab}#lsDlg li.aus svg{opacity:.45}
#lsDlg li .grip{cursor:grab;color:#b4bac3;font-size:13px;letter-spacing:-2px}
#lsDlg li svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
#lsDlg li label{flex:1;display:flex;align-items:center;gap:8px;cursor:pointer}
#lsDlg li small{color:var(--leise);font-size:11px}
#lsDlg li button{border:1px solid #dfe3e8;background:#fff;border-radius:5px;width:24px;height:22px;cursor:pointer;color:var(--leise);padding:0}
#lsDlg li button:hover:not(:disabled){background:var(--akz2);color:var(--ink)}#lsDlg li button:disabled{opacity:.35;cursor:default}
#lsDlg .lsdf{display:flex;gap:8px;justify-content:flex-end;padding:10px 14px;border-top:1px solid #eef1f4}
#lsDlg .lsdf .pri,#lsGal .pri{background:var(--akzent);color:#fff;border-color:var(--akzent)}
#topt .tpl.lsic{display:grid;grid-template-columns:36px 1fr;column-gap:8px;align-items:center;text-align:left}
#topt .tpl.lsic>svg{grid-row:span 2;width:36px;height:27px;background:#fff;border-radius:3px}
#topt .tpl.lsic>small{grid-column:2}
#ftDlg [data-ftd-sel].lsic{display:grid;grid-template-columns:40px 1fr;column-gap:8px;align-items:center}
#ftDlg [data-ftd-sel].lsic>svg{grid-row:span 2;width:40px;height:30px;background:#fff;border-radius:3px}
#ftDlg [data-ftd-sel].lsic>small{grid-column:2}
</style>`);

/* ---------- Vorschaubilder ---------- */
const SV=(inner,vb='0 0 64 48')=>`<svg viewBox="${vb}" fill="none" stroke="#222" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${inner}</svg>`;
const n1=v=>(+v).toFixed(1);
const GL='#dbe9f5';
// Fenster als Ansicht von aussen; Bodenlinie direkt darunter = ab Boden (Fenstertür), sonst mit Abstand (Brüstung)
function icWin(p){const w=Math.min(4,+p.w||1.2),h=Math.min(2.6,+p.h||1.4),sill=Math.max(0,+p.sill||0),s=Math.min(52/w,36/h);
 const W=w*s,Hh=h*s,x0=32-W/2,yb=sill>.05?41:45.5,yt=yb-Hh;const hs=p.art==='hs'||p.oa==='s',nf=hs?2:Math.max(1,Math.min(4,+p.fl||1)),fest=p.oa==='fest';
 const rb=Math.max(1.4,.075*s),stulp=hs||(p.stulp&&nf>1),mull=!stulp&&nf>1?rb:0,ww=(W-2*rb-(nf-1)*mull)/nf;
 let o=`<path d="M3 45.5H61" stroke="#9aa1ab" stroke-width=".7"/>`;
 if(p.sk)o+=`<rect x="${n1(x0)}" y="${n1(yt-3.2)}" width="${n1(W)}" height="3" stroke-dasharray="1.6 1.2" stroke-width=".7"/>`;
 o+=`<rect x="${n1(x0)}" y="${n1(yt)}" width="${n1(W)}" height="${n1(Hh)}" fill="#fff" stroke-width="1.3"/>`;
 for(let f=0;f<nf;f++){const a=x0+rb+f*(ww+mull),b=a+ww,t=yt+rb,u=yb-rb;
  o+=`<rect x="${n1(a)}" y="${n1(t)}" width="${n1(b-a)}" height="${n1(u-t)}" fill="${GL}" stroke-width=".8"/>`;
  if(fest||b-a<4)continue;const da=' stroke-dasharray="2 1.3" stroke-width=".6"';
  if(hs){const m=(t+u)/2,dir=f===1?-1:1,c=(a+b)/2;if(f===1)o+=`<path d="M${n1(c-dir*4)} ${n1(m)}H${n1(c+dir*4)}M${n1(c+dir*1.8)} ${n1(m-2)}L${n1(c+dir*4)} ${n1(m)}L${n1(c+dir*1.8)} ${n1(m+2)}" stroke-width=".8"/>`;continue}
  const left=nf===1?true:f<nf/2;// Bandseite: links aussen bzw. beim Stulp je aussen
  const hx=left?a:b,gx=left?b:a,m=(t+u)/2;
  if(p.oa!=='k')o+=`<path d="M${n1(gx)} ${n1(t)}L${n1(hx)} ${n1(m)}L${n1(gx)} ${n1(u)}"${da}/>`;
  if(p.oa==='dk'||p.oa==='k')o+=`<path d="M${n1(a)} ${n1(u)}L${n1((a+b)/2)} ${n1(t)}L${n1(b)} ${n1(u)}"${da}/>`}
 return SV(o)}
// Tür im Grundriss mit Aufschlag (Bandseite links, schlägt nach oben auf)
function icDoor(p){const s=26,w=Math.min(1.6,+p.w||.9),W=w*s,x0=32-W/2,x1=x0+W,y0=36,y1=42,hatch='#d9d9d9';
 let o=`<path d="M2 ${y0}H${n1(x0)}V${y1}H2M62 ${y0}H${n1(x1)}V${y1}H62" fill="${hatch}" stroke-width="1"/>`;
 const art=p.art||'';
 if(art==='durchbruch')o+=`<path d="M${n1(x0)} ${y0}L${n1(x1)} ${y1}M${n1(x1)} ${y0}L${n1(x0)} ${y1}" stroke-dasharray="1.6 1.2" stroke-width=".6"/>`;
 else if(art==='nische')o=`<path d="M2 ${y0}H62V${y1}H2Z" fill="${hatch}" stroke-width="1"/><rect x="${n1(x0)}" y="${y0}" width="${n1(W)}" height="3" fill="#fff" stroke-width=".9"/>`;
 else if(art==='schiebe'){const vor=p.lauf==='vor',yy=vor?y0-2.5:(y0+y1)/2-1;o+=`<rect x="${n1(x0)}" y="${n1(yy)}" width="${n1(W)}" height="2" fill="#fff" stroke-width=".9"/><path d="M${n1(x0+W*.25)} ${n1(yy-5)}H${n1(x0+W*.85)}M${n1(x0+W*.85-2.5)} ${n1(yy-7)}L${n1(x0+W*.85)} ${n1(yy-5)}L${n1(x0+W*.85-2.5)} ${n1(yy-3)}" stroke-width=".8"/>`}
 else{if(p.zarge)o+=`<path d="M${n1(x0)} ${y0}h2.2v${y1-y0}h-2.2M${n1(x1)} ${y0}h-2.2v${y1-y0}h2.2" fill="#fff" stroke-width=".7"/>`;
  const sw=p.haus?1.6:1.1;o+=`<path d="M${n1(x0)} ${y0}V${n1(y0-W)}" stroke-width="${sw}"/><path d="M${n1(x1)} ${y0}A${n1(W)} ${n1(W)} 0 0 0 ${n1(x0)} ${n1(y0-W)}" stroke-width=".6"/>`}
 return SV(o)}
const EA=()=>C.EA||{};
const icEa=id=>{const t=(EA().TH||{})[id];return t?SV(`<g fill="#fff" stroke-width="1.2">${t}</g>`,'0 0 48 36'):SV('<rect x="10" y="8" width="44" height="32"/>')};
const MATC={mauer:'#f1cdb9',beton:'#d6d6d6',daemm:'#fff4a8',holz:'#ecd6a8',holzst:'#ecd6a8',install:'#f3f3f3',andere:'#e6e6e6',stahl:'#c9d3de',luft:'#fff',putz:'#f7f7f7'};
function icWall(k){const t=C.WT&&C.WT[k];if(k==='VF'||/vorhang/i.test(t&&t.name||''))return icVorhang();
 const L=[];if(t&&t.putz)L.push(['putz',t.putz[0]||0]);for(const q of (t&&t.layers)||[['andere',.2]])L.push(q);if(t&&t.putz)L.push(['putz',t.putz[1]||0]);
 const tot=L.reduce((a,q)=>a+(+q[1]||0),0)||.2,s=Math.min(80,40/tot);let y=24-tot*s/2,o='';
 for(const [m,d] of L){const hh=(+d||0)*s;if(hh<.2){y+=hh;continue}o+=`<rect x="6" y="${n1(y)}" width="52" height="${n1(hh)}" fill="${MATC[m]||'#e6e6e6'}" stroke-width=".5"/>`;
  if(m==='daemm'&&hh>3)o+=`<path d="M6 ${n1(y+hh/2)}${Array.from({length:13},(_,i)=>`Q${n1(8+i*4)} ${n1(y+(i%2?hh*.85:hh*.15))} ${n1(10+i*4)} ${n1(y+hh/2)}`).join('')}" stroke-width=".45"/>`;
  if((m==='mauer'||m==='beton')&&hh>3)o+=`<path d="${Array.from({length:9},(_,i)=>`M${n1(8+i*6)} ${n1(y+hh)}l${n1(Math.min(hh,5))} ${n1(-Math.min(hh,5))}`).join('')}" stroke-width=".35" stroke="#7a7a7a"/>`;
  y+=hh}
 return SV(`<rect x="6" y="${n1(24-tot*s/2)}" width="52" height="${n1(tot*s)}" stroke-width="1.1"/>`+o)}
const icVorhang=()=>SV('<rect x="8" y="5" width="48" height="38" fill="#fff"/><path d="M8 5h48v38H8z" fill="'+GL+'"/><path d="M24 5v38M40 5v38M8 18h48M8 31h48" stroke-width="1.6"/>');
const BTI={unterzug:'<path d="M6 20H58M6 28H58" stroke-dasharray="3 2"/><path d="M6 24h52" stroke-width=".5" stroke-dasharray="6 2 1 2"/>',
 aussp:'<rect x="14" y="10" width="36" height="28"/><path d="M14 10l36 28M50 10L14 38" stroke-width=".7"/>',
 sonder:'<path d="M18 18l14-7 14 7v16l-14 7-14-7z" fill="#fff"/><path d="M18 18l14 7 14-7M32 25v16" stroke-width=".8"/>',
 kamin:'<path d="M4 40L32 14L60 40" stroke-width="1"/><rect x="38" y="8" width="8" height="22" fill="#fff"/><path d="M36 8h12" stroke-width="1.4"/>',
 lueftung:'<path d="M4 40L32 14L60 40" stroke-width="1"/><path d="M40 30V12M36 12h8M37 9h6" stroke-width="1.3"/>',
 schacht:'<path d="M4 40L32 14L60 40" stroke-width="1"/><rect x="36" y="12" width="12" height="18" fill="#fff"/><path d="M36 12l12 18M48 12L36 30" stroke-width=".6"/>'};
const icBt=k=>k==='stuetze'?icEa('st_e'):k==='stuetze_r'?icEa('st_r'):k==='dachfenster'?icEa('df'):SV(BTI[k]||BTI.sonder);
const ROOFI={sattel:'<path d="M6 40V26L32 8L58 26V40Z" fill="#fff"/><path d="M6 40h52" stroke-width="1.4"/>',
 walm:'<path d="M6 40V28L20 12H44L58 28V40Z" fill="#fff"/><path d="M6 40h52" stroke-width="1.4"/>',
 pult:'<path d="M6 40V24L58 12V40Z" fill="#fff"/><path d="M6 40h52" stroke-width="1.4"/>',
 flach:'<path d="M6 40V20H58V40Z" fill="#fff"/><path d="M4 20h56M6 40h52" stroke-width="1.4"/><path d="M6 17h52" stroke-width=".6"/>'};
const icRoof=k=>SV(ROOFI[k]||ROOFI.sattel);
const icSym=k=>{try{const s=C.SYMB&&C.SYMB.icon?C.SYMB.icon(k):'';if(s)return s.replace(/width="30" height="30"[^>]*>/,'>').replace('<svg ','<svg aria-hidden="true" ')}catch(e){}return SV('<rect x="12" y="8" width="40" height="32"/>')};
// Fenster-/Türvorlagen (Kern FTPL/TTPL) und parametrische Typen (FT_…)
function ftT(id){return String(id).startsWith('FT_')&&C.ftypen?C.ftypen.typ(id.slice(3)):null}
function tplIcon(t,kind){const T=ftT(t.id),x=t.x||{};
 if(T){if(T.kind==='fenster')return icWin(T);return icDoor({w:T.w,zarge:T.art==='stz'})}
 if(kind==='fenster')return icWin({w:t.w,h:t.h,sill:t.sill,fl:x.fl||(t.w>=1.6?2:1),stulp:t.w>=1.6,oa:x.oa||(t.id==='HS300'?'s':'dk'),art:t.id==='HS300'?'hs':'',sk:x.sk});
 return icDoor({w:t.w,art:x.art,lauf:x.lauf,haus:/haus/i.test(t.name)})}
C.leisteIcon={win:icWin,door:icDoor,wall:icWall,tpl:tplIcon};

/* ---------- Leiste umbauen ---------- */
const rb=$('#rb');
const P0=()=>rb&&rb.querySelector('#rbps .rbp[data-rbp="0"]');
const keyOf=b=>b.dataset.t?'t:'+b.dataset.t:b.dataset.pb?'pb:'+b.dataset.pb:b.dataset.rbx!=null?'x:'+(b.querySelector('span')||b).textContent.replace(/\u00ad/g,'').trim():null;
const labOf=b=>((b.querySelector('span')||b).textContent||'').replace(/\u00ad/g,'').trim();
let ITEMS=[];// [{k,lab,svg,grp}] für den Dialog
function apply(){const P=P0();if(!P)return;
 const bs=[...P.querySelectorAll('.rbb')].filter(b=>b.id!=='lsGear');
 const map=new Map();for(const b of bs){const k=keyOf(b);if(!k||map.has(k))continue;if(!b.dataset.lsg){const g=b.closest('.rbg');b.dataset.lsg=GRP[k]||(g&&g.querySelector(':scope>small')?g.querySelector(':scope>small').textContent:'Weitere')}map.set(k,b)}
 // Reihenfolge: gespeicherte, dann neue Werkzeuge (sichtbar) in ihrer Reihenfolge
 const ord=CFG.o.filter(k=>map.has(k));for(const k of map.keys())if(!ord.includes(k))ord.push(k);
 const hid=new Set(CFG.h);ITEMS=ord.map(k=>{const b=map.get(k);return{k,lab:labOf(b),svg:(b.querySelector('svg')||{}).outerHTML||'',grp:b.dataset.lsg}});
 const frag=document.createDocumentFragment();let g=null,gn=null;
 for(const k of ord){if(hid.has(k))continue;const b=map.get(k),gr=b.dataset.lsg,kl=!GROSS.has(k);
  if(!g||gr!==gn||kl!==g.classList.contains('rbk')){g=document.createElement('div');g.className='rbg'+(kl?' rbk':'');g.innerHTML='<div></div><small></small>';g.lastChild.textContent=gr;gn=gr;frag.appendChild(g)}
  let el=b;if(GAL[k]){el=document.createElement('span');el.className='lsspl';el.appendChild(b);el.insertAdjacentHTML('beforeend',`<button type="button" class="lsdd" data-lsgal="${GAL[k]}" title="${esc(labOf(b))}: Typen mit Bild (Galerie)" aria-label="${esc(labOf(b))}-Galerie">▾</button>`)}
  g.firstChild.appendChild(el)}
 const gg=document.createElement('div');gg.className='rbg rbend';gg.innerHTML=`<div><button type="button" class="rbb" id="lsMehr" title="Weitere Werkzeuge" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg><span>Mehr ▾</span></button><div id="lsMehrL" role="menu"></div><button type="button" class="rbb" id="lsGear" title="Leiste anpassen: Werkzeuge ein-/ausblenden, Reihenfolge"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>Leiste anpassen</span></button></div><small></small>`;frag.appendChild(gg);
 const hd=document.createElement('div');hd.className='lshid';hd.hidden=true;for(const k of ord)if(hid.has(k))hd.appendChild(map.get(k));frag.appendChild(hd);
 P.textContent='';P.appendChild(frag);P.dataset.ls='1';passe()}
// Ganze Gruppen von hinten unter «Mehr», bis es passt. Es sind die echten Knöpfe, sie gehen dort genau gleich.
function passe(){const P=P0(),w=rb.querySelector('.rbw'),M=$('#lsMehr'),L=$('#lsMehrL');if(!P||!M||!P.classList.contains('on'))return;
 const end=M.closest('.rbg'),offen=L.classList.contains('auf');for(const g of [...L.children]){if(g._von){g._von.firstChild.append(...g.firstChild.children);g.remove()}else P.insertBefore(g,end)}M.hidden=false;
 const gs=[...P.querySelectorAll(':scope>.rbg:not(.rbend)')],W=w.clientWidth-14,b=gs.map(g=>g.offsetWidth),mb=M.offsetWidth;let s=b.reduce((a,x)=>a+x,0)+end.offsetWidth,n=gs.length;
 if(s-mb<=W)M.hidden=true;else while(n>1&&s>W)s-=b[--n];
 for(const g of gs.slice(n))L.appendChild(g);
 const g=gs[n];if(g&&g.classList.contains('rbk')){// ein Teil der Gruppe hat noch Platz: Spalten hinten weg
  P.insertBefore(g,end);const t=g.cloneNode(false);t.innerHTML='<div></div><small></small>';t.lastChild.textContent=g.lastChild.textContent;const frei=W-s;while(g.offsetWidth>frei&&g.firstChild.children.length>2)t.firstChild.prepend(...[...g.firstChild.children].slice(-(g.firstChild.children.length%2||2)));
  if(g.offsetWidth>frei){g.firstChild.append(...t.firstChild.children);L.prepend(g)}else if(t.firstChild.children.length){t._von=g;L.prepend(t)}}
 if(!L.children.length||!offen)L.classList.remove('auf');M.classList.toggle('on',!!L.querySelector('.rbb.on'))}
function mehrAuf(){const L=$('#lsMehrL'),q=$('#lsMehr').getBoundingClientRect();if(L.classList.toggle('auf')){L.style.top=q.bottom+3+'px';L.style.left=Math.max(6,Math.min(q.left,innerWidth-L.offsetWidth-8))+'px'}}
rb.addEventListener('click',e=>{if(e.target.closest('#lsMehr'))mehrAuf();else if(e.target.closest('#lsMehrL .rbb'))$('#lsMehrL').classList.remove('auf')});
document.addEventListener('pointerdown',e=>{const L=$('#lsMehrL');if(L&&!e.target.closest('#lsMehrL,#lsMehr'))L.classList.remove('auf')},true);
document.addEventListener('keydown',e=>{const L=$('#lsMehrL');if(e.key==='Escape'&&L)L.classList.remove('auf')},true);
if(rb){new MutationObserver(()=>{const P=P0();if(P&&!P.dataset.ls)apply()}).observe(rb.querySelector('#rbps'),{childList:true})}
H.refresh.push(()=>{const P=P0();if(P&&!P.dataset.ls)apply()});
C.leiste={apply,get cfg(){return CFG},passe,reset(){CFG=std();cfgSave();apply()},galerie:(n,el)=>galOpen(n,el),galZu:()=>galClose()};

/* ---------- Zahnrad: Leiste anpassen ---------- */
document.body.insertAdjacentHTML('beforeend','<div id="lsDlg" role="dialog" aria-label="Leiste anpassen"></div><div id="lsGal" role="dialog"></div>');
const dlg=$('#lsDlg');
function dlgDraw(){const hid=new Set(CFG.h);const n=ITEMS.length;
 dlg.innerHTML=`<div class="lsd"><div class="lsdh"><b>Leiste «Zeichnen» anpassen</b><button data-lsx="1" title="Schliessen">×</button></div>
<p>Häkchen = oben in der Leiste. Reihenfolge: Zeile ziehen oder ↑ ↓. Ausgeblendetes bleibt über die Galerie ▾, das Suchfeld und die Taste erreichbar. Gilt für dich.</p>
<ul>${ITEMS.map((it,i)=>`<li draggable="true" data-lsr="${esc(it.k)}" class="${hid.has(it.k)?'aus':''}"><span class="grip" title="ziehen">⋮⋮</span><label><input type="checkbox" data-lsc="${esc(it.k)}" ${hid.has(it.k)?'':'checked'}>${it.svg}<span>${esc(it.lab)}</span><small>${esc(it.grp)}</small></label><button data-lsm="-1" title="nach vorn" ${i?'':'disabled'}>↑</button><button data-lsm="1" title="nach hinten" ${i<n-1?'':'disabled'}>↓</button></li>`).join('')}</ul>
<div class="lsdf"><button class="ib" data-lsstd="1" title="Leiste wie vorgeschlagen (kurz)">Standard</button><button class="ib pri" data-lsx="1">Fertig</button></div></div>`}
function dlgOpen(){galClose();apply();dlgDraw();dlg.classList.add('on');C.say('Leiste anpassen: Häkchen setzen oder entfernen, Reihenfolge ziehen.')}
function dlgClose(){dlg.classList.remove('on')}
function setOrder(keys){CFG.o=keys;cfgSave();apply();dlgDraw()}
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-lsx]')){dlgClose();return}
 if(e.target.closest('[data-lsstd]')){C.leiste.reset();dlgDraw();C.say('Leiste auf Standard zurückgesetzt.');return}
 const m=e.target.closest('[data-lsm]');if(m){const k=m.closest('li').dataset.lsr,L=ITEMS.map(x=>x.k),i=L.indexOf(k),j=i+(+m.dataset.lsm);if(j<0||j>=L.length)return;L.splice(i,1);L.splice(j,0,k);setOrder(L)}});
dlg.addEventListener('change',e=>{const c=e.target.closest('[data-lsc]');if(!c)return;const k=c.dataset.lsc,h=new Set(CFG.h);if(c.checked)h.delete(k);else h.add(k);
 CFG.h=[...h];CFG.o=ITEMS.map(x=>x.k);cfgSave();apply();dlgDraw()});
dlg.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')dlgClose()});
let DRG=null;
dlg.addEventListener('dragstart',e=>{const li=e.target.closest&&e.target.closest('li[data-lsr]');if(!li)return;DRG=li.dataset.lsr;li.classList.add('drag');try{e.dataTransfer.setData('text/plain',DRG);e.dataTransfer.effectAllowed='move'}catch(_){}});
dlg.addEventListener('dragover',e=>{const li=e.target.closest&&e.target.closest('li[data-lsr]');if(!li||!DRG)return;e.preventDefault();dlg.querySelectorAll('li.over').forEach(x=>x.classList.remove('over'));li.classList.add('over')});
dlg.addEventListener('drop',e=>{const li=e.target.closest&&e.target.closest('li[data-lsr]');if(!li||!DRG)return;e.preventDefault();const L=ITEMS.map(x=>x.k).filter(k=>k!==DRG);L.splice(L.indexOf(li.dataset.lsr),0,DRG);DRG=null;setOrder(L)});
dlg.addEventListener('dragend',()=>{DRG=null;dlg.querySelectorAll('li.drag,li.over').forEach(x=>x.classList.remove('drag','over'))});

/* ---------- Galerien ---------- */
const gal=$('#lsGal');let GN=null,GIT=[],GTIM=null,GEL=null;
const pbRun=k=>C.RB&&C.RB.pbRun?C.RB.pbRun(k):null;
const toPlan=()=>{if(C.viewMode!=='plan'&&C.viewMode!=='beide'){const f=C.setView||(window.__cad&&window.__cad.setView);if(f)f('plan')}};
function bmPick(m){toPlan();if(C.tool!=='bauteil')C.setTool('bauteil');const b=document.querySelector(`#topt [data-bm="${m}"]`);if(b)b.click();else C.say('Bauteil «'+m+'» nicht verfügbar.')}
function eaPick(id){const E=EA();if(E.choose){toPlan();E.choose(id);if(E.katClose)setTimeout(E.katClose,0)}else C.say('Einbauteile nicht geladen.')}
let PENDART=null,NKAM=0;
H.refresh.push(()=>{if(!PENDART||!C.M)return;const L=C.M.kamine||[];if(L.length>NKAM){const K=L[L.length-1];const a=PENDART;PENDART=null;if(!K.art||K.art==='kamin'){K.art=a;C.commit()}}else if(C.tool!=='bauteil')PENDART=null});
function daPick(art){bmPick('kamin');PENDART=art==='kamin'?null:art;NKAM=(C.M.kamine||[]).length}
// Fenster-/Türvorlage zu einem Typ machen (damit es überall nur den einen Typ-Dialog gibt)
function typAusVorlage(t,kind){const F=C.ftypen;if(!F)return null;const own=(C.M.ftypen||[]).find(u=>u.von===t.id);if(own)return own.id;
 const x=t.x||{};const base=kind==='fenster'?(t.id==='HS300'?'HS2':'DKS'):'STZ108';const u=F.dupType(base);if(!u)return null;
 const fl=x.fl||(kind==='fenster'&&t.w>=1.6?2:1);Object.assign(u,{name:t.name,w:t.w,h:t.h,von:t.id},kind==='fenster'?{sill:t.sill||0,fl:t.id==='HS300'?2:fl,stulp:fl>1,oa:x.oa||(t.id==='HS300'?'s':'dk'),sk:x.sk||'',skh:x.skh||.25}:{});
 F.setParam(u.id,'name',t.name);return u.id}
function ftEdit(t,kind){const F=C.ftypen;if(!F){C.say('Fenster- und Türtypen nicht geladen.');return}
 if(String(t.id).startsWith('FT_')){F.openDlg(t.id.slice(3));return}
 const id=typAusVorlage(t,kind);if(!id)return;C.commit();if(kind==='fenster')C.ftpl='FT_'+id;else C.ttpl='FT_'+id;C.toolOpt();F.openDlg(id);
 C.say('«'+t.name+'» ist jetzt ein Typ – hier einstellen, gilt für alle Öffnungen mit diesem Typ.')}
function galDef(n){const S=[];const it=(k,name,sub,svg,pick,edit,on)=>({k,name,sub,svg,pick,edit,on});
 if(n==='fenster'||n==='tuer'){const kind=n,L=kind==='fenster'?C.FTPL:C.TTPL,cur=kind==='fenster'?C.ftpl:C.ttpl;
  const mk=t=>{const T=ftT(t.id),x=t.x||{},editable=!!T||!x.art;
   return it(t.id,t.name.replace(/^FE /,'FE '),kind==='fenster'?(t.sill?'Brüstung '+Math.round(t.sill*100):'ab Boden'):(T?'Typ':x.art==='schiebe'?'Schiebetür':x.art?'':'Drehtür'),tplIcon(t,kind),
    ()=>{toPlan();if(kind==='fenster')C.ftpl=t.id;else C.ttpl=t.id;C.setTool(kind);C.toolOpt();C.say(t.name+': über eine Wand fahren und klicken.')},editable?()=>ftEdit(t,kind):null,C.tool===kind&&cur===t.id)};
  S.push({h:'Typen (einstellbar)',items:L.filter(t=>ftT(t.id)).map(mk)});
  S.push({h:kind==='fenster'?'Vorlagen':'Türen und Durchbrüche',items:L.filter(t=>!ftT(t.id)).map(mk)});
  const ea=(id,name,sub)=>it('ea:'+id,name,sub,icEa(id),()=>eaPick(id),null,false);
  if(kind==='fenster')S.push({h:'Einbau',items:[ea('kf_ls','Kellerfenster mit Lichtschacht','Einbauteil'),it('bm:dachfenster','Dachfenster','im Dach',icBt('dachfenster'),()=>bmPick('dachfenster'))]});
  else S.push({h:'Tore und Haustüren',items:[ea('gt_sek','Garagentor Sektional','2.50/2.125'),ea('gt_kipp','Garagentor Kipp','2.50/2.125'),ea('gt_roll','Garagentor Roll','2.50/2.125'),ea('ht_st','Haustür mit Seitenteil','1.40/2.20')]});
  return {t:kind==='fenster'?'Fenster':'Tür',S,foot:'Klick wählt den Typ, dann über eine Wand fahren und klicken. Doppelklick oder ✎: Typ einstellen.',btn:[['Typen bearbeiten …',()=>{const F=C.ftypen;if(F)F.openDlg(String(cur||'').startsWith('FT_')?cur.slice(3):undefined)}]]}}
 if(n==='wand'){const WT=C.WT||{},ks=Object.keys(WT);const grp=k=>/^A|HFA|HLU/.test(k)?'Aussenwände':/^I|^HIW/.test(k)?'Innenwände':'Leichtbau und Holz';
  const mk=k=>it('wt:'+k,WT[k].kurz||k,WT[k].name,icWall(k),()=>{toPlan();C.wtype=k;C.setTool('wall');C.toolOpt();C.say('Wand '+(WT[k].kurz||k)+': Punkte anklicken.')},k==='VF'?null:()=>{if(C.typen&&C.typen.open)C.typen.open(k);else C.say('Bauteiltypen nicht geladen.')},C.tool==='wall'&&C.wtype===k);
  for(const g of ['Aussenwände','Innenwände','Leichtbau und Holz']){const L=ks.filter(k=>k!=='VF'&&grp(k)===g).map(mk);if(L.length)S.push({h:g,items:L})}
  S.push({h:'Fassade',items:[it('vorh','Vorhangfassade','vor Aussenwand: Glas, Element, Bekleidung',icVorhang(),()=>{toPlan();pbRun('tm:vf')},null,C.tool==='vorh')].concat(ks.includes('VF')?[mk('VF')]:[])});
  return {t:'Wand',S,foot:'Klick wählt den Wandtyp. Doppelklick oder ✎: Aufbau im Dialog Bauteiltypen.',btn:[['Bauteiltypen …',()=>C.typen&&C.typen.open&&C.typen.open(C.wtype)]]}}
 if(n==='bauteil'){const B=[['stuetze','Stütze eckig','25/25'],['stuetze_r','Stütze rund','Ø 30'],['unterzug','Unterzug','25/40'],['aussp','Aussparung','Schacht'],['sonder','Sonderbauteil','Körper'],['kamin','Dachaufbau','Kamin, Lüftung'],['dachfenster','Dachfenster','78/118']];
  S.push({h:'Rohbau',items:B.map(([m,nm,sb])=>it('bm:'+m,nm,sb,icBt(m),()=>bmPick(m),null,false))});
  S.push({h:'Absturzsicherung',items:[it('t:gelaender','Geländer','Staketen / Glas, SIA 358',SV('<path d="M6 14h52M6 38h52"/><path d="M8 14v24M56 14v24" stroke-width="2"/><path d="M14 16v22M20 16v22M26 16v22M32 16v22M38 16v22M44 16v22M50 16v22" stroke-width=".8"/>'),()=>{toPlan();C.setTool('gelaender')},null,C.tool==='gelaender')]});// mod:gelaender
  const E=EA().CAT||[];const ea=(id,name,sub)=>it('ea:'+id,name,sub,icEa(id),()=>eaPick(id),null,false);
  const nm=id=>(E.find(c=>c.id===id)||{}).name||id;
  S.push({h:'Einbauteile',items:[['bk_wand','Briefkasten eingelassen'],['bk_frei','Briefkasten freistehend'],['bk_her','Briefkasten vom Hersteller']/* mod:schiene4 aus Import/Export hierher */,['gt_sek','Garagentor'],['ht_st','Haustür mit Seitenteil'],['kf_ls','Kellerfenster'],['lg','Lüftungsgitter'],['kb','Kernbohrung'],['ni',null],['db',null],['gb','Glasbausteine']].filter(([id])=>E.some(c=>c.id===id)).map(([id,l])=>ea(id,l||nm(id),''))});
  S[S.length-1].items.push(it('eakat','Alle Einbauteile …','Katalog',icEa('lg').replace('<g ','<g opacity=".5" '),()=>{toPlan();if(C.eaKatalog){C.setTool('einbau');C.eaKatalog()}}));
  return {t:'Bauteil',S,foot:'Klick wählt, dann in den Plan bzw. in die Wand klicken. Grösse nach dem Setzen eintippen.',btn:[]}}
 if(n==='dach'){const R=C.M&&C.M.roof||{};const TY=[['sattel','Satteldach'],['walm','Walmdach'],['pult','Pultdach'],['flach','Flachdach']];
  S.push({h:'Dachform',items:TY.map(([k,l])=>it('rf:'+k,l,'',icRoof(k),()=>{if(C.dach3d){C.dach3d.form(k);return}/* mod:dach3d: bleibt im 3D, Dachgeschoss von selbst */toPlan();C.M.roof.typ=k;C.commitSel('DACH');C.say(l+'. Neigung und Vorsprung rechts.')},()=>{C.select('DACH');C.say('Dach links einstellen (Neigung, Vorsprung, Aufbau).')},R.typ===k))});
  S.push({h:'Dachaufbau',items:[['kamin','Kamin'],['lueftung','Lüftung über Dach'],['schacht','Schacht über Dach']].map(([a,l])=>it('da:'+a,l,'',icBt(a),()=>daPick(a))).concat([it('bm:dachfenster','Dachfenster','78/118',icBt('dachfenster'),()=>bmPick('dachfenster'))])});
  return {t:'Dach',S,foot:'Dachform: Klick übernimmt. Dachaufbau/Dachfenster: Klick wählt, dann in den Plan klicken.',btn:[]}}
 if(n==='symbol'){const Y=C.SYMB&&C.SYMB.SYM||{};const gs={};for(const [k,s] of Object.entries(Y))(gs[s.g||'Weitere']=gs[s.g||'Weitere']||[]).push([k,s]);
  for(const [g,L] of Object.entries(gs))S.push({h:g,items:L.map(([k,s])=>it('sy:'+k,s.n,'',icSym(k),()=>{toPlan();if(C.SYMB.pick)C.SYMB.pick(k);else C.setTool('symbol');C.say(s.n+': in den Plan klicken.')},null,C.tool==='symbol'&&C.zeichnen2d&&C.zeichnen2d.st&&C.zeichnen2d.st.sym===k))});/* nur das gewählte Symbol blau (Christian 20.12.2026) */
  return {t:C.BIB_NAME||'Symbol',S,foot:'Klick wählt, dann in den Plan klicken. An der Wand richtet sich das Symbol von selbst aus.',btn:[]}}
 return null}
function galOpen(n,anchor){const D=galDef(n);if(!D)return;GN=n;GEL=anchor||null;GIT=[];
 const tile=x=>{const i=GIT.push(x)-1;return `<button type="button" class="lsgi${x.on?' on':''}" data-lsi="${i}" title="${esc(x.name)}${x.edit?' – Doppelklick: Typ einstellen':''}">${x.svg}<span>${esc(x.name)}</span>${x.sub?`<small>${esc(x.sub)}</small>`:''}${x.edit?'<i class="lsed" data-lsed="1" title="Typ einstellen">✎</i>':''}</button>`};
 gal.innerHTML=`<div class="lsgh"><b>${esc(D.t)}</b><small>Typ wählen</small><button class="ib" data-lsgx="1" title="Schliessen (Esc)">×</button></div><div class="lsgb">`+D.S.filter(s=>s.items.length).map(s=>`<h5>${esc(s.h)}</h5><div class="lsgg">${s.items.map(tile).join('')}</div>`).join('')+
  `</div><div class="lsgf"><span>${esc(D.foot)}</span>${D.btn.map((b,i)=>`<button class="ib" data-lsgb="${i}">${esc(b[0])}</button>`).join('')}</div>`;
 gal._btn=D.btn;gal.classList.add('on');
 const r=(anchor&&anchor.closest('.lsspl')||anchor||rb).getBoundingClientRect(),rr=rb?rb.getBoundingClientRect():r,gw=gal.offsetWidth;
 gal.style.left=Math.max(6,Math.min(r.left,innerWidth-gw-8))+'px';gal.style.top=(rr.bottom+2)+'px';
 rb&&rb.querySelectorAll('.lsdd').forEach(b=>b.classList.toggle('on',b.dataset.lsgal===n))}
function galClose(){if(GTIM){clearTimeout(GTIM);GTIM=null}gal.classList.remove('on');GN=null;rb&&rb.querySelectorAll('.lsdd.on').forEach(b=>b.classList.remove('on'))}
gal.addEventListener('pointerdown',e=>e.stopPropagation());
gal.addEventListener('click',e=>{if(e.target.closest('[data-lsgx]')){galClose();return}
 const fb=e.target.closest('[data-lsgb]');if(fb){const f=(gal._btn||[])[+fb.dataset.lsgb];galClose();if(f)f[1]();return}
 const t=e.target.closest('[data-lsi]');if(!t)return;const x=GIT[+t.dataset.lsi];if(!x)return;
 if(e.target.closest('[data-lsed]')&&x.edit){galClose();x.edit();return}
 if(e.detail>=2)return;// zweiter Klick des Doppelklicks: dblclick übernimmt
 gal.querySelectorAll('.lsgi.on').forEach(b=>b.classList.remove('on'));t.classList.add('on');
 try{x.pick()}catch(err){C.say('Nicht möglich: '+err.message)}
 if(GTIM)clearTimeout(GTIM);GTIM=setTimeout(()=>{GTIM=null;galClose()},x.edit?320:120)});
gal.addEventListener('dblclick',e=>{const t=e.target.closest('[data-lsi]');if(!t)return;const x=GIT[+t.dataset.lsi];if(GTIM){clearTimeout(GTIM);GTIM=null}galClose();
 if(x&&x.edit)x.edit();else if(x)C.say(x.name+': hat keine Typ-Einstellungen – Grösse nach dem Setzen im Plan anklicken.')});
gal.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')galClose()});
document.addEventListener('pointerdown',e=>{if(GN&&!e.target.closest('#lsGal,.lsdd'))galClose()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(GN)galClose();if(dlg.classList.contains('on'))dlgClose()}},true);
if(rb)rb.addEventListener('click',e=>{const d=e.target.closest('.lsdd');if(d){e.stopPropagation();if(GN===d.dataset.lsgal)galClose();else galOpen(d.dataset.lsgal,d);return}
 if(e.target.closest('#lsGear')){dlgOpen();return}
 if(GN&&e.target.closest('[data-rbtab]'))galClose()});

/* ---------- Typenlisten mit Symbol ---------- */
function deco(root){if(!root)return;for(const b of root.querySelectorAll('button.tpl:not(.lsic)')){let s='';const d=b.dataset;
  try{if(d.ft){const t=C.FTPL.find(x=>x.id===d.ft);if(t)s=tplIcon(t,'fenster')}else if(d.tt){const t=C.TTPL.find(x=>x.id===d.tt);if(t)s=tplIcon(t,'tuer')}
   else if(d.kzft&&d.kzft[0]!=='!'){const f=C.FTPL.find(x=>x.id===d.kzft),t=f||C.TTPL.find(x=>x.id===d.kzft);if(t)s=tplIcon(t,f?'fenster':'tuer')}// mod:phasen2 gewähltes Fenster/Tür: Vorlagen mit Symbol wie beim Werkzeug
   else if(d.wt)s=icWall(d.wt);else if(d.rt&&d.rt!=='auto')s=icWall(d.rt);else if(d.bm)s=icBt(d.bm);else if(d.lsvf)s=icVorhang()}catch(e){}
  if(s){b.classList.add('lsic');b.insertAdjacentHTML('afterbegin',s)}}}
const topt=$('#topt');if(topt)new MutationObserver(()=>deco(topt)).observe(topt,{childList:true});
// Wand: Vorhangfassade als Eintrag bei den Wandtypen
H.toolOpt.push(t=>t==='wall'?`<p class="sub" style="margin:4px 0 0"><button type="button" class="ib" data-lsvf="1" title="Vorhangfassade vor einer Aussenwand: Pfosten-Riegel, Element, Bekleidung">Vorhangfassade …</button></p>`:'');
if(topt)topt.addEventListener('click',e=>{if(e.target.closest('[data-lsvf]')){toPlan();pbRun('tm:vf')}});
// Fenster-/Türdialog: Typenliste mit Symbol; Schnellfeld im Plan: «Typ bearbeiten …» → derselbe Dialog
function decoFt(box){for(const b of box.querySelectorAll('[data-ftd-sel]:not(.lsic)')){const T=C.ftypen&&C.ftypen.typ(b.dataset.ftdSel);if(!T)continue;b.classList.add('lsic');b.insertAdjacentHTML('afterbegin',T.kind==='fenster'?icWin(T):icDoor({w:T.w,zarge:T.art==='stz'}))}}
function decoQ(box){const Q=C.fenstermenu&&C.fenstermenu.Q;if(!Q||!Q.o||box.querySelector('[data-lsfq]'))return;const o=Q.o;if(o.ea||o.art||!['fenster','tuer'].includes(o.kind))return;
 const ft=box.querySelector('.ft');if(!ft)return;const okb=ft.querySelector('[data-ok]');const b=document.createElement('button');b.type='button';b.dataset.lsfq='1';b.textContent='Typ bearbeiten …';b.title='Typ dieser Öffnung einstellen (gilt für alle mit diesem Typ)';ft.insertBefore(b,okb||null)}
const OBS=new WeakSet();
new MutationObserver(()=>{for(const [id,fn] of [['ftDlg',decoFt],['fmQuick',decoQ]]){const el=document.getElementById(id);if(el&&!OBS.has(el)){OBS.add(el);fn(el);new MutationObserver(()=>fn(el)).observe(el,{childList:true})}}}).observe(document.body,{childList:true});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lsfq]');if(!b)return;e.stopPropagation();const FM=C.fenstermenu,o=FM&&FM.Q&&FM.Q.o;if(!o)return;FM.quickOk();editOpening(o)},true);
function editOpening(o){const F=C.ftypen;if(!F)return;if(o.ft&&F.typ(o.ft)){F.openDlg(o.ft);return}
 const L=o.kind==='fenster'?C.FTPL:C.TTPL,t=L.find(x=>x.id===o.tpl)||{id:'frei_'+o.id,name:(o.kind==='fenster'?'Fenster ':'Tür ')+Math.round(o.w*100)+'/'+Math.round(o.h*100),w:o.w,h:o.h,sill:o.sill||0,x:{fl:o.fl,oa:o.oa,sk:o.sk}};
 const id=typAusVorlage(t,o.kind);if(!id)return;F.applyType(o,F.typ(id),true);C.commit();F.openDlg(id);C.say(C.on?C.on(o)+': hat jetzt den Typ «'+F.typ(id).name+'».':'Typ angelegt.')}

/* ---------- Suchfeld und Befehle ---------- */
if(C.SF_CMDS)C.SF_CMDS.push(['Garagentor (Tür-Galerie)','garagentor'],['Briefkasten','briefkasten'],['Stütze rund','stütze rund'],['Stütze eckig','stütze'],['Vorhangfassade','vorhangfassade'],['Dachaufbau: Kamin, Lüftung','dachaufbau'],['Fenster- und Türtypen','fenstertypen'],['Einbauteile','einbauteile'],['Leiste anpassen','leiste anpassen']);
H.commands.push(s=>{if(/^(dachaufbau|lüftung über dach|lueftung ueber dach)$/.test(s)){bmPick('kamin');if(/^l/.test(s))daPick('lueftung');return 'Dachaufbau: in den Plan klicken, Art rechts.'}
 if(/^(leiste anpassen|leiste)$/.test(s)){dlgOpen();return 'Leiste anpassen geöffnet.'}
 if(/^leiste standard$/.test(s)){C.leiste.reset();return 'Leiste auf Standard.'}return null});
