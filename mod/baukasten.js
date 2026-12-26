// mod:baukasten – Wand-Baukasten statt Scrollliste (Christian 19.12.2026: «Beton, Backstein, Holz klicken, Zentimeter eingeben
// 15, 20, 25, Installation hinzufügen, Putz aussen innen, 2-3 Klicks und ich habe meine Wand. Unten dran die Wandliste zum Suchen»).
// Eine Komponente für die Werkzeuge Wand und Raum (Haken HOOKS.wtBox im Kern, toolOpt):
// · Kern als Knöpfe (Beton, Backstein, Kalksandstein, Holzrahmen, Leichtbau), Stärke 12.5/15/17.5/20/25 oder eintippen,
//   Zusätze Dämmung aussen (cm), Putz aussen, Putz innen, Installationsschicht, Vorsatzschale.
// · Oder tippen: «BA 17.5 + WD 16», «BE 20», «KS 15 + PI», «GK 10 + INST» – wird sofort erkannt.
// · Der Typ benennt sich selbst (AW/IW + Rohmass + Kürzel, z. B. «AW 33.5 BA»). Gleicher Aufbau wie ein Bürotyp → der Bürotyp.
//   Neue Typen liegen im Projekt (M.typen, mod/typen.js) und, sobald eine Wand damit gezeichnet ist, unter «Zuletzt benutzt»
//   (localStorage bzcad-bk-zuletzt, mit Aufbau – so gibt es sie auch im nächsten Projekt).
// · Darunter die Büroliste (C.WT, Marcs Typen) kompakt einzeilig mit Suchfeld.
// · Raum: kein «Automatisch» mehr; der zuletzt gewählte Typ ist vorausgewählt (Wand und Raum teilen die Wahl).
// · Hinweise: Beton tragend ≥ 18 cm, Mauerwerk ≥ 12.5 cm, Brandschutz-Annahme wie mod/brandschutz2.js (Beton ≥ 12 cm EI 90,
//   Mauerwerk ≥ 10 cm EI 60, Leichtbau ohne). Schraffuren/Linien je Material wie bisher (Material der Schichten).
// · Rohmass nach SIA 400: Putz zählt nicht zur Wandstärke, steht nur in «putz» (erst 1:20 sichtbar).
const C=window.CAD;const H=C.HOOKS;
H.wtBox=H.wtBox||[];
const esc=s=>C.esc(String(s==null?'':s)),$=s=>document.querySelector(s);
const cm1=v=>String(Math.round(v*1000)/10);
const KERN={
 beton:{n:'Beton',c:'BE',lang:'Beton'},
 mauer:{n:'Backstein',c:'BA',lang:'Backstein'},
 ks:{n:'KS',c:'KS',lang:'Kalksandstein'},
 holz:{n:'Holz',c:'HR',lang:'Holzrahmen'},
 gips:{n:'Gips',c:'GK',lang:'Gipsständer'}};// Knopf kurz, Name im Typ lang
const DS=[.125,.15,.175,.2,.25];
const SK='bzcad-bk-stand',RK='bzcad-bk-zuletzt';
const lsGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let BK=Object.assign({k:'mauer',d:.175,wd:.16,pa:true,pi:true,inst:false,vs:false},lsGet(SK,{}));
let WDL=BK.wd||.16;// letzte Dämmstärke (Knopf aus/ein behält sie)
let MSG='';// Rückmeldung der Eingabe

/* ---------- Aufbau → Schichten, Name, Schlüssel ---------- */
function layers(b){const L=[],aw=b.wd>0;
 if(b.inst)L.push(['andere',.0125,'Gipsplatte 12.5'],['install',.0475,'Installationsschicht']);
 if(b.vs&&!aw)L.push(['andere',.0125,'Gipsplatte 12.5'],['install',.0375,'Vorsatzschale']);
 const d=b.d;
 if(b.k==='beton')L.push(['beton',d,'Beton '+cm1(d)]);
 else if(b.k==='mauer')L.push(['mauer',d,'Backstein '+cm1(d)]);
 else if(b.k==='ks')L.push(['mauer',d,'Kalksandstein '+cm1(d)]);
 else if(b.k==='holz')L.push(['holzw',.015,'Holzwerkstoffplatte'],['install',Math.max(.04,d-.03),'Holzständer / Dämmung'],['holzw',.015,'Holzwerkstoffplatte']);
 else L.push(['andere',.0125,'Gipsplatte 12.5'],['install',Math.max(.03,d-.025),'Ständer / Mineralwolle'],['andere',.0125,'Gipsplatte 12.5']);
 if(aw)L.push(['daemm',b.wd,'Wärmedämmung '+cm1(b.wd)]);
 if(b.vs&&aw)L.push(['luft',.04,'Luftschicht'],['mauer',.125,'Vormauerung Backstein 12.5']);
 return L.map(l=>[l[0],Math.round(l[1]*10000)/10000,l[2]])}
const putzOf=b=>{const leicht=b.k==='holz'||b.k==='gips';return[b.pi?(leicht&&!b.inst&&!(b.vs&&!(b.wd>0))?.005:.015):0,b.pa?(b.wd>0&&!b.vs?.01:b.wd>0?.02:leicht?.005:.015):0]};// [innen, aussen]
const sum=L=>L.reduce((s,l)=>s+(+l[1]||0),0);
const isAW=b=>b.wd>0||(b.vs&&b.wd>0);
function kurzOf(b){return (isAW(b)?'AW ':'IW ')+cm1(sum(layers(b)))+' '+KERN[b.k].c}
function nameOf(b){const z=[];if(b.wd>0)z.push('WD '+cm1(b.wd));if(b.inst)z.push('Installation');if(b.vs)z.push(b.wd>0?'Vormauerung':'Vorsatzschale');
 const p=b.pa&&b.pi?(isAW(b)?'Putz aussen/innen':'Putz beidseitig'):b.pa?'Putz aussen':b.pi?'Putz innen':'';if(p)z.push(p);
 return (isAW(b)?'Aussenwand ':'Innenwand ')+KERN[b.k].lang+' '+cm1(b.d)+(z.length?' + '+z.join(' + '):'')}
const grOf=b=>isAW(b)?'aussen':b.k==='gips'?'leicht':b.k==='holz'?'holz':'innen';
const keyOf=b=>'BK_'+b.k+Math.round(b.d*1000)+(b.wd>0?'w'+Math.round(b.wd*1000):'')+(b.pi?'i':'')+(b.pa?'a':'')+(b.inst?'n':'')+(b.vs?'v':'');
// gleicher Aufbau wie ein vorhandener Typ (Schichten gleich, Putz vorhanden/nicht vorhanden gleich) → diesen nehmen
function sameAs(b){const L=layers(b),P=putzOf(b);
 for(const [k,t] of Object.entries(C.WT)){if(!t||t.bestand||k==='VF'||k.startsWith('BK_')||!t.layers||t.layers.length!==L.length)continue;
  if(!t.layers.every((l,i)=>l[0]===L[i][0]&&Math.abs(l[1]-L[i][1])<.0006))continue;const tp=t.putz||[0,0];
  if((tp[0]>0)!==(P[0]>0)||(tp[1]>0)!==(P[1]>0))continue;
  if(b.k==='ks'&&!/kalksand/i.test(t.name||''))continue;if(b.k==='mauer'&&/kalksand/i.test(t.name||''))continue;
  return k}return null}
function defOf(b){return{k:keyOf(b),cat:'wand',gr:grOf(b),kurz:kurzOf(b),name:nameOf(b),ly:layers(b),putz:putzOf(b),bk:Object.assign({},b)}}
// Typ in C.WT bereitstellen (noch nicht im Projekt; das geschieht beim ersten Zeichnen, siehe refresh)
function ensure(def){if(!C.WT[def.k]||C.WT[def.k].name!==def.name)C.WT[def.k]={name:def.name,kurz:def.kurz,layers:def.ly.map(l=>l.slice()),putz:def.putz.slice(),gr:def.gr,ty:1,bk:def.bk};return def.k}
// zurück: Aufbau aus einem Typ lesen (Bürotyp oder Baukasten-Typ), sonst null
const FMEMO=new Map();
// wandbau2: mod/typen.js baut C.WT aus M.typen ohne «bk» neu → Aufbau aus dem Projekt oder aus dem Schlüssel lesen
// (sonst war nach dem ersten Zeichnen keine Taste mehr aktiv und Putz aussen/innen kippten gegenseitig, Christian 21.12.2026)
function fromKey(k){const m=String(k).match(/^BK_(beton|mauer|ks|holz|gips)(\d+)(?:w(\d+))?(i?)(a?)(n?)(v?)$/);if(!m)return null;
 return {k:m[1],d:+m[2]/1000,wd:m[3]?+m[3]/1000:0,pi:!!m[4],pa:!!m[5],inst:!!m[6],vs:!!m[7]}}
function fromWT(k){const t=C.WT[k];if(!t)return null;if(t.bk)return Object.assign({},t.bk);
 {const pt=C.M&&C.M.typen&&C.M.typen[k];const pb=pt&&pt.bk||fromKey(k);if(pb){t.bk=Object.assign({},pb);return Object.assign({},pb)}}const sig=k+'|'+JSON.stringify([t.layers,t.putz,t.name]);if(FMEMO.has(sig)){const r=FMEMO.get(sig);return r&&Object.assign({},r)}const r=fromWT0(k);FMEMO.set(sig,r);return r&&Object.assign({},r)}
function fromWT0(k){
 for(const kk of Object.keys(KERN))for(const d of [...DS,.1,.12,.18,.22,.3])for(const wd of [0,.12,.14,.16,.18,.2,.22,.24])for(const pv of [[1,1],[1,0],[0,1],[0,0]]){
  const b={k:kk,d,wd,pi:!!pv[0],pa:!!pv[1],inst:false,vs:false};if(sameAs(b)===k)return b}
 return null}

/* ---------- Auswahl ---------- */
function choose(k,msg){C.wtype=k;C.rtype=k;lsSet('bzcad-bk-typ',k);if(msg!==false)C.say((C.WT[k]?C.WT[k].kurz+' – '+C.WT[k].name:k)+(msg?' '+msg:'')+(C.tool==='room'?' Raum: zwei Ecken anklicken.':' Wand: Punkte anklicken.'))}
function pickBK(say){if(!(BK.d>0))return;lsSet(SK,BK);const ex=sameAs(BK),k=ex||ensure(defOf(BK));choose(k,say===false?false:ex?'(Bürotyp).':'');C.toolOpt();C.hint&&C.hint()}

/* ---------- Eingabe «BA 17.5 + WD 16» ---------- */
const KW=[[/^(ba|bs|bst|backstein|mauerwerk|mw|ziegel|mauer)$/,'mauer'],[/^(be|beton|stb|stahlbeton|bet)$/,'beton'],[/^(ks|kss|kalksandstein|kalksand)$/,'ks'],
 [/^(hr|hrb|holz|holzrahmen|holzbau|hst)$/,'holz'],[/^(gk|gips|gsw|lb|leichtbau|gipsständer|gipsstaender|ständer|staender|leicht)$/,'gips']];
const num=s=>{const n=parseFloat(String(s).replace(',','.'));return isFinite(n)?n:null};
function parse(txt){const s=String(txt||'').toLowerCase().replace(/cm/g,' ').trim();if(!s)return null;
 const b=Object.assign({},BK,{wd:0,pa:false,pi:false,inst:false,vs:false});let kern=false,any=false,putz=false;
 const parts=s.split(/\s*[+\/;]\s*|\s*,\s+/).filter(Boolean);
 for(const p of parts){const toks=p.split(/\s+/).filter(Boolean);let word=toks.filter(t=>num(t)==null).join(' '),n=toks.map(num).find(x=>x!=null);
  const m=p.match(/^([a-zäöü]+)\s*(\d+(?:[.,]\d+)?)$/);if(m){word=m[1];n=num(m[2])}
  const v=n!=null?(n>=1?n/100:n):null;// Zahl in cm (17.5) oder m (0.175)
  const kw=KW.find(([r])=>r.test(word));
  if(kw||(!word&&v!=null&&!kern)){if(kw)b.k=kw[1];if(v!=null)b.d=v;kern=true;any=true;continue}
  if(/^(wd|wärmedämmung|waermedaemmung|dämmung|daemmung|d|eps|xps|sw|steinwolle|mineralwolle|iso)$/.test(word)){b.wd=v!=null?v:(WDL||.16);any=true;continue}
  if(/^(pa|putz aussen|aussenputz|ap)$/.test(word)){b.pa=true;putz=true;any=true;continue}
  if(/^(pi|putz innen|innenputz|ip)$/.test(word)){b.pi=true;putz=true;any=true;continue}
  if(/^(p|putz)$/.test(word)){b.pa=b.pi=true;putz=true;any=true;continue}
  if(/^(inst|is|installation|installationsschicht|i)$/.test(word)){b.inst=true;any=true;continue}
  if(/^(vs|vorsatz|vorsatzschale|vormauerung|vm)$/.test(word)){b.vs=true;any=true;continue}
  return {err:'«'+p+'» nicht erkannt'}}
 if(!any||!kern)return {err:'Kern fehlt (z. B. BA 17.5, BE 20, KS 15, HR 16, GK 10)'};
 if(!(b.d>=.05&&b.d<=.6))return {err:'Kernstärke 5–60 cm'};
 if(!putz&&b.k!=='gips'&&b.k!=='holz'){b.pi=true;b.pa=b.wd>0||b.vs?true:false;if(b.wd>0)b.pa=true}// Massivbau: Putz wie üblich
 return {b}}

/* ---------- Hinweise ---------- */
function hints(b){const out=[],L=layers(b);
 if(b.k==='beton'&&b.d<.18)out.push(['w','Beton unter 18 cm: als tragende Wand knapp (Annahme tragend ≥ 18 cm).']);
 if((b.k==='mauer'||b.k==='ks')&&b.d<.125)out.push(['w','Mauerwerk unter 12.5 cm: nur nichttragend.']);
 if(isAW(b)&&b.wd<.14)out.push(['i','Dämmung unter 14 cm: Wärmeschutz (SIA 380/1) prüfen.']);
 if(b.k==='gips'&&b.d<.075)out.push(['w','Ständerwand unter 7.5 cm: kaum Platz für Installationen.']);
 let e=0;for(const [m,t] of L){if(m==='beton'&&t>=.12)e=Math.max(e,90);else if((m==='mauer'||m==='beton')&&t>=.1)e=Math.max(e,60)}
 out.push(['i','Brandschutz (Annahme): '+(e?'EI '+e:'ohne Feuerwiderstand – Nachweis Hersteller')+'.']);
 return out}

/* ---------- Oberfläche ---------- */
{const s=document.createElement('style');s.textContent=`
#topt:has(.bk){max-width:256px;width:256px;max-height:calc(100% - 24px);overflow:auto}
.bk h4{margin:0 0 2px}.bk .bkr{display:flex;flex-wrap:wrap;gap:3px;margin:1px 0 3px;align-items:center}.bk .bkl{font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#667;margin:3px 0 0}
.bk button.bkb{border:1px solid var(--rand,#d5dbe2);background:#fff;border-radius:6px;padding:2px 5px;font-size:11.5px;cursor:pointer;color:#0a2540;line-height:1.25}
.bk button.bkb.on{background:var(--akzent,#0a84ff);border-color:var(--akzent,#0a84ff);color:#fff}.bk button.bkb:hover:not(.on){background:#eef4ff}
.bk input{font:12px system-ui,sans-serif;border:1px solid #c9d2dc;border-radius:5px;padding:3px 5px;color:#0a2540}.bk input:focus{outline:none;border-color:#0a84ff;box-shadow:0 0 0 2px #0a84ff33}
.bk input.bkn{width:36px;text-align:right;padding:2px 4px}.bk input.bktx{width:100%;box-sizing:border-box}
.bk .bkres{border:1.5px solid var(--akzent,#0a84ff);background:var(--akz2,#eef4ff);border-radius:8px;padding:4px 6px;margin:3px 0}.bk .bkres b{font-size:13px}.bk .bkres small{display:block;color:#445;font-size:11px}
.bk .bkly{display:flex;height:9px;border:1px solid #333;margin-top:4px}.bk .bkly span{display:block;height:100%}
.bk .bkh{font-size:10.5px;margin:2px 0 0;color:#445;line-height:1.25}.bk .bkh.w{color:#a15c00}.bk .bkmsg{font-size:10.5px;color:#667}.bk .bkmsg:empty{display:none}.bk .bkmsg.err{color:#c0392b}
.bk .bkz{display:flex;flex-wrap:wrap;gap:3px;align-items:center;margin:2px 0 3px}.bk .bkz .bkl{margin:0 2px 0 0}.bk .bku{font-size:11px;color:#667}.bk .bkz button{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bk .bkli{max-height:150px;overflow:auto;border:1px solid #e3e6ea;border-radius:6px;margin-top:3px}
.bk .bkli button{display:flex;gap:6px;width:100%;border:0;border-bottom:1px solid #f0f2f5;background:#fff;padding:2px 6px;font-size:11.5px;cursor:pointer;text-align:left;white-space:nowrap;color:#0a2540}
.bk .bkli button b{flex:0 0 auto;min-width:74px}.bk .bkli button span{overflow:hidden;text-overflow:ellipsis;color:#556}.bk .bkli button.on{background:var(--akz2,#eef4ff);font-weight:600}.bk .bkli button:hover{background:#f3f7ff}
#topt .bk .bkli.tyscr{display:none;max-height:170px;}#topt .bk .bkli.tyscr.open{display:block;margin-right:0;padding-right:0}#topt .bk .bkli button.tpl{display:flex;margin:0;padding:2px 6px;border:0;border-bottom:1px solid #f0f2f5;border-radius:0;font-weight:400;width:100%}#topt .bk .bkli button.tpl.on{font-weight:600;background:var(--akz2,#eef4ff)}#topt .bk .bkli button.tpl>svg{display:block;width:26px;height:14px;flex:0 0 26px;align-self:center}
.bk .bkli i{display:block;font-style:normal;font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#889;padding:3px 6px 1px;background:#fafbfc}`;document.head.appendChild(s)}
const COLM={beton:'#cfe9d4',mauer:'#f3c6c2',daemm:'#f3eaa0',install:'#e4e4e4',andere:'#c4c4c4',holzw:'#e3c79a',luft:'#ffffff',holz:'#e8cfa0'};
function lyBar(t){if(!t||!t.layers)return'';const T=sum(t.layers)||1;return '<div class="bkly" title="Schichten innen → aussen">'+t.layers.map(l=>`<span style="width:${(l[1]/T*100).toFixed(1)}%;background:${(C.HATCH[l[0]]&&C.HATCH[l[0]].m!=='voll'?COLM[l[0]]:(C.HATCH[l[0]]||{}).g)||COLM[l[0]]||'#ddd'};${l===t.layers[0]?'':'border-left:1px solid #333'}" title="${esc(l[2]||C.MATNAME[l[0]]||l[0])} ${cm1(l[1])} cm"></span>`).join('')+'</div>'}
// mod:spalte Schichten mit Stärke und Total (stand vorher rechts)
const rohmass=t=>!t.layers||!t.layers.length?'':(t.layers.length>1?t.layers.map(l=>(l[2]||C.MATNAME[l[0]]||l[0])+' '+cm1(l[1])).join(' + ')+' = ':'')+'Rohmass '+cm1(sum(t.layers))+' cm';
const GRN={aussen:'Aussen',innen:'Innen',leicht:'Leicht',holz:'Holz'};
function grOfWT(k){const t=C.WT[k];if(!t)return'innen';if(t.gr)return t.gr;if(t.layers.some(l=>l[0]==='daemm')||t.aw)return'aussen';if(t.layers.some(l=>l[0]==='install'))return'leicht';return'innen'}
function zuletzt(){return lsGet(RK,[]).filter(z=>z&&z.k&&(C.WT[z.k]||z.def))}
let FIND='',LASTB=null,LOPEN=false;
function box(tool){const cur=tool==='room'?C.rtype:C.wtype,t=C.WT[cur],b=t&&(t.bk||fromWT(cur)),same=!!b;LASTB=b;
 if(b)Object.assign(BK,b);
 const on=(c)=>c?' on':'',B=BK;
 let h=`<div class="bk"><h4>${tool==='room'?'Wände rund um den Raum':'Wand zusammenstellen'}</h4>`;
 h+=`<div class="bkr" title="Kern (tragende Schicht)">`+Object.entries(KERN).map(([k,x])=>`<button type="button" class="bkb${on(same&&B.k===k)}" data-bkk="${k}" title="${x.lang}">${x.n}</button>`).join('')+'</div>';
 h+=`<div class="bkr" title="Stärke Kern in cm (Rohmass)">`+DS.map(d=>`<button type="button" class="bkb${on(same&&Math.abs(B.d-d)<1e-4)}" data-bkd="${d}">${cm1(d)}</button>`).join('')+`<input class="bkn" data-bkf="d" value="${cm1(B.d)}" title="Stärke Kern in cm eintippen, Enter"><span class="bku">cm</span></div>`;
 h+=`<div class="bkr"><button type="button" class="bkb${on(same&&B.wd>0)}" data-bkz="wd" title="Wärmedämmung aussen, Stärke rechts (cm)">Dämmung aussen</button><input class="bkn" data-bkf="wd" value="${cm1(B.wd>0?B.wd:WDL)}" title="Dämmstärke cm"></div>`+
  `<div class="bkr">`+[['pa','Putz aussen'],['pi','Putz innen'],['inst','Installation'],['vs',B.wd>0?'Vormauerung':'Vorsatzschale']].map(([k,n])=>`<button type="button" class="bkb${on(same&&B[k])}" data-bkz="${k}" title="${k==='vs'?(B.wd>0?'Luftschicht 4 + Backstein 12.5 aussen':'Gipsplatte auf Ständer 5 cm innen'):k==='inst'?'Installationsschicht 6 cm innen (Ständer + Gipsplatte)':'Putz: Rohmass bleibt, sichtbar ab 1:20'}">${n}</button>`).join('')+(H.wandZusatz||[]).map(f=>f(tool)||'').join('')/* mod:spalte Vorhangfassade der gewählten Wand */+'</div>';
 h+=`<input class="bktx" data-bkf="tx" placeholder="oder tippen: BA 17.5 + WD 16" title="Kern: BA, BE, KS, HR, GK · Zusätze: WD 16, PA, PI, INST, VS"><div class="bkmsg${/nicht|fehlt|Kern/.test(MSG)?' err':''}">${esc(MSG)}</div>`;
 if(t)h+=`<div class="bkres" data-bkres="${esc(cur)}"><b>${esc(t.kurz||cur)}</b><small>${esc(t.name||'')}</small>${lyBar(t)}<small class="bkm">${esc(rohmass(t))}</small>`+(b?hints(b).map(([k,x])=>`<div class="bkh ${k}">${k==='w'?'⚠ ':''}${esc(x)}</div>`).join(''):'')+'</div>';
 const Z=zuletzt();if(Z.length)h+=`<div class="bkz"><span class="bkl">Zuletzt</span>`+Z.map(z=>{const tt=C.WT[z.k]||{kurz:z.def.kurz,name:z.def.name};return `<button type="button" class="bkb${on(z.k===cur)}" data-bkt="${esc(z.k)}" title="${esc(tt.name)}">${esc(tt.kurz||z.k)}</button>`}).join('')+'</div>';
 const ks=Object.keys(C.WT).filter(k=>!k.startsWith('BK_')&&C.WT[k]&&!C.WT[k].bestand);
 h+=`<input class="bktx" data-bkf="find" placeholder="Büroliste: suchen oder anklicken ▾" value="${esc(FIND)}"><div class="bkli tyscr${FIND||LOPEN?' open':''}">`+// tyscr: mod/typen.js gruppiert nicht nochmals; data-wt/data-rt + .tpl: alte Klickwege bleiben gültig

  ['aussen','innen','leicht','holz'].map(g=>{const q=FIND.toLowerCase().trim().split(/\s+/).filter(Boolean),hit=k=>{const s=((C.WT[k].kurz||k)+(C.WT[k].name||'')).toLowerCase();return q.every(w=>s.includes(w))};
   const m=ks.filter(k=>grOfWT(k)===g);const nv=m.filter(hit).length;return m.length?`<i${nv?'':' style="display:none"'}>${GRN[g]}</i>`+m.map(k=>`<button type="button" data-bkt="${esc(k)}" data-${tool==='room'?'rt':'wt'}="${esc(k)}" class="tpl${k===cur?' on':''}"${hit(k)?'':' style="display:none"'} title="${esc(C.WT[k].name)}"><b>${esc(C.WT[k].kurz||k)}</b><span>${esc(C.WT[k].name)}</span></button>`).join(''):''}).join('')+'</div>';
 return h+'</div>'}
function filterList(root){const q=FIND.toLowerCase().trim().split(/\s+/).filter(Boolean);
 root.querySelectorAll('.bkli button').forEach(b=>{const s=b.textContent.toLowerCase();b.style.display=q.every(w=>s.includes(w))?'':'none'});
 root.querySelectorAll('.bkli i').forEach(i=>{let n=i.nextElementSibling,vis=false;while(n&&n.tagName==='BUTTON'){if(n.style.display!=='none')vis=true;n=n.nextElementSibling}i.style.display=vis?'':'none'})}
H.wtBox.push(tool=>{if(tool!=='room'&&tool!=='wall')return'';if(!C.WT[tool==='room'?C.rtype:C.wtype])return'';return box(tool)});

const topt=$('#topt');
function refocus(sel,val){const i=topt.querySelector(sel);if(!i)return;if(val!=null)i.value=val;i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(e){}}
topt.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.bk button');if(!b)return;e.stopPropagation();const d=b.dataset;if(d.vhz){C.vorhang.zusatz(d.vhz,b);return}
 if(d.bkt){const k=d.bkt;if(b.closest('.bkli'))LOPEN=false;if(!C.WT[k]){const z=zuletzt().find(x=>x.k===k);if(z&&z.def)ensure(z.def)}if(!C.WT[k])return;const bb=C.WT[k].bk||fromWT(k);if(bb)Object.assign(BK,bb);MSG='';choose(k);C.toolOpt();return}
 if(d.bkk){BK.k=d.bkk;if(BK.k==='gips'&&BK.d>.3)BK.d=.1;
  if(!LASTB){const mas=!['gips','holz'].includes(BK.k);Object.assign(BK,{inst:false,vs:false,pa:mas,pi:mas,wd:grOfWT(C.wtype)==='aussen'?(WDL||.16):0})}}// Bürotyp ohne Baukasten-Aufbau: frisch beginnen
 if(d.bkd)BK.d=+d.bkd;
 if(d.bkz){const z=d.bkz;if(z==='wd'){if(BK.wd>0){WDL=BK.wd;BK.wd=0}else BK.wd=WDL||.16}else BK[z]=!BK[z]}
 MSG='';pickBK()},true);
topt.addEventListener('keydown',e=>{const i=e.target.closest&&e.target.closest('.bk input');if(!i)return;e.stopPropagation();
 if(e.key==='Enter'){e.preventDefault();const f=i.dataset.bkf,v=num(i.value);
  if(f==='d'){if(v>0){BK.d=v>=1?v/100:v;MSG='';pickBK()}else{MSG='Stärke in cm eintippen';C.toolOpt()}}
  else if(f==='wd'){if(v>0){BK.wd=WDL=v>=1?v/100:v;MSG='';pickBK()}else{BK.wd=0;pickBK()}}
  else if(f==='tx'){const r=parse(i.value);if(r&&r.b){Object.assign(BK,r.b);if(BK.wd>0)WDL=BK.wd;MSG='Erkannt: '+kurzOf(BK);pickBK()}else{MSG=r?r.err:'';C.toolOpt();refocus('[data-bkf="tx"]',i.value)}}
  else if(f==='find'){const vis=[...topt.querySelectorAll('.bkli button')].find(x=>x.style.display!=='none');if(vis)vis.click()}}
 else if(e.key==='Escape'){if(i.dataset.bkf==='find'){FIND='';LOPEN=false;i.value='';const l=topt.querySelector('.bk .bkli');if(l)l.classList.remove('open');filterList(topt)}i.blur()}},true);
topt.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches('.bk [data-bkf="find"]')){LOPEN=true;const l=topt.querySelector('.bk .bkli');if(l)l.classList.add('open')}});
document.addEventListener('pointerdown',e=>{if(!LOPEN||FIND)return;if(e.target.closest&&e.target.closest('.bk .bkli,.bk [data-bkf="find"]'))return;LOPEN=false;const l=topt.querySelector('.bk .bkli');if(l)l.classList.remove('open')},true);
topt.addEventListener('input',e=>{const i=e.target.closest&&e.target.closest('.bk input');if(!i)return;
 if(i.dataset.bkf==='find'){FIND=i.value;filterList(topt);return}
 if(i.dataset.bkf==='tx'){const r=parse(i.value),m=topt.querySelector('.bkmsg');if(!m)return;// sofort erkannt: Rückmeldung beim Tippen, Enter übernimmt
  if(!i.value.trim()){m.textContent='';m.className='bkmsg';return}
  if(r&&r.b){m.textContent='Erkannt: '+kurzOf(r.b)+' – '+nameOf(r.b)+' · Enter übernimmt';m.className='bkmsg'}else{m.textContent=r?r.err:'';m.className='bkmsg err'}}},true);

/* ---------- Start: «Automatisch» gibt es nicht mehr, letzte Wahl vorausgewählt ---------- */
function restoreDefs(){for(const z of lsGet(RK,[]))if(z&&z.def&&z.k&&String(z.k).startsWith('BK_')&&!C.WT[z.k])ensure(z.def)
 const M=C.M;if(M&&M.typen)for(const d of Object.values(M.typen))if(d&&d.bk&&!C.WT[d.k]&&C.typen)C.typen.apply()}
let KNOWN=null;
H.start.push(()=>{restoreDefs();
 // Wände mit Baukasten-Typen ohne Eintrag (z. B. aus «Zuletzt benutzt» eines anderen Projekts) wieder herstellen
 for(const w of C.M.walls||[])if(String(w.type).startsWith('BK_')&&C.WT[w.type]&&/^Unbekannter Typ/.test(C.WT[w.type].name||'')){const z=lsGet(RK,[]).find(x=>x.k===w.type);if(z&&z.def)C.WT[w.type]=null,ensure(z.def)}
 const last=lsGet('bzcad-bk-typ',null);let k=last&&C.WT[last]?last:null;if(!k&&last&&String(last).startsWith('BK_')){const b=lsGet(SK,null);if(b){const d=defOf(Object.assign({},BK,b));if(d.k===last)k=ensure(d)}}
 if(!k)k=C.WT[C.wtype]?C.wtype:'AW36';
 if(C.rtype==='auto'||!C.WT[C.rtype])C.rtype=k;if(last&&C.WT[k])C.wtype=k;
 KNOWN=new Set((C.M.walls||[]).map(w=>w.id))});
// neu gezeichnete Wände: Typ ins Projekt (M.typen) und unter «Zuletzt benutzt»
H.refresh.push(()=>{const M=C.M;if(!M||!M.walls)return;if(!KNOWN){KNOWN=new Set(M.walls.map(w=>w.id));return}
 const neu=[];for(const w of M.walls)if(!KNOWN.has(w.id)){KNOWN.add(w.id);if(!neu.includes(w.type))neu.push(w.type)}
 if(!neu.length)return;let chg=false;
 for(const k of neu){const t=C.WT[k];if(!t)continue;
  if(k.startsWith('BK_')&&t.bk&&!(M.typen&&M.typen[k])){if(!M.typen)M.typen={};const d=defOf(t.bk);d.ly=d.ly.map(l=>l.slice());M.typen[k]=d;chg=true}
  let Z=lsGet(RK,[]).filter(z=>z&&z.k!==k);Z.unshift(k.startsWith('BK_')&&t.bk?{k,def:defOf(t.bk)}:{k});lsSet(RK,Z.slice(0,8))}
 if(chg){if(C.typen&&C.typen.apply)C.typen.apply();if(C.save)setTimeout(()=>C.save(),0)}
 if(C.tool==='room'||C.tool==='wall')setTimeout(()=>{const a=document.activeElement;if(!(a&&a.matches('input')&&topt.contains(a)))C.toolOpt()},0)});

/* ---------- Befehl ---------- */
H.commands.push((s,orig)=>{const m=s.match(/^(?:wand|wandtyp|baukasten)\s+(.+)$/);if(!m||!KW.some(([r])=>m[1].split(/[\s+\/;]+/).some(w=>r.test(w))))return;const r=parse(m[1]);if(!r||!r.b)return;
 Object.assign(BK,r.b);if(BK.wd>0)WDL=BK.wd;pickBK(false);if(C.tool!=='wall'&&C.tool!=='room')C.setTool('wall');else C.toolOpt();return 'Wandtyp '+C.WT[C.wtype].kurz+' – '+C.WT[C.wtype].name+'. Punkte anklicken.'});
C.baukasten={parse,layers,kurzOf,nameOf,keyOf,defOf,sameAs,fromWT,hints,get BK(){return BK}};
// Testhilfe (tests/hilfe.cjs): Ziel in der zugeklappten Büroliste → zuerst das Suchfeld anklicken, wie ein Mensch
H.start.push(()=>{const prev=C.rbReveal;if(prev&&prev.bk)return;const f=sel=>{let el=null;try{el=document.querySelector(sel)}catch(e){}
 if(el&&el.closest&&el.closest('#topt .bk .bkli:not(.open)'))return '#topt .bk [data-bkf="find"]';return prev?prev(sel):null};f.bk=1;C.rbReveal=f});
