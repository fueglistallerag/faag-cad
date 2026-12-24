// mod:auswahl – Auswahlschein des Platten- oder Parkettlieferanten laden (Christian 24.12.2026: «Die Platteneinteilung können wir von einem
// Plattenlieferant … reinladen, und dann werden die gerade auch so angepasst. Das gleiche auch beim Parkett vom Boden»).
// 1. Lesen: PDF mit Text, Excel, CSV, TXT oder eingefügter Text → Positionen mit Format, Stärke, Artikel, Raumtext, Boden/Wand, Verlegeart.
//    Geprüft an Scheinen von vier Lieferanten (Aufbau siehe tests/260). Preise und Kundendaten werden nicht gespeichert.
// 2. Zeigen: Was erkannt ist, steht vor dem Übernehmen da und lässt sich korrigieren. Mehrere Varianten für dieselbe Fläche: keine ist
//    vorgewählt. Steht kein Raum im Schein, ist keiner angekreuzt. Fehlt die Fuge, bleibt sie «offen».
// 3. Daten: M.bel=[{id,art,nr,name,b,h,d,lief}] Produkte (m), Raum r.bod={p,b,h,fu,vb,w,dr,ax,ox,ay,oy} Boden, r.pl/r.plf Wand (mod/mengen.js).
// 4. Einteilung am Boden: im Grundriss bis 1:50 am Bildschirm, auf Blättern 1:20 immer, 1:50 nur mit M.belDruck (Werkpläne des Büros
//    zeigen sie nicht); Parkett mit Laufrichtung. Verschieben mit der Maus, Fang ganze Platte / Fuge / Platte in der Mitte.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const DEG=Math.PI/180,dot=(a,b)=>a[0]*b[0]+a[1]*b[1],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=a=>Math.hypot(a[0],a[1]);
const mod=(a,n)=>((a%n)+n)%n,r4=v=>Math.round(v*1e4)/1e4,cm=v=>String(Math.round(v*1000)/10);
const VB={kreuz:'Kreuzfugen',halb:'Halbverband',drittel:'Drittelverband',schiff:'Schiffsboden',fisch:'Fischgrät (nicht gezeichnet)'};
const ARTN={platten:'Platten',parkett:'Parkett'};

/* ================= 1. Schein lesen ================= */
const Z1='(\\d{1,4}(?:[.,]\\d{1,2})?)',TR='\\s*[x×/]\\s*';
const RE3=new RegExp('(?<![\\d/]|\\d[.,])'+Z1+TR+Z1+TR+Z1+'(?:/\\d+(?:[.,]\\d+)?)?\\s*(mm|cm)?(?![\\d/])','i'),RE2=new RegExp('(?<![\\d/]|\\d[.,])'+Z1+TR+Z1+'\\s*(mm|cm)\\b','i');
// Format in m: kleinste Zahl = Stärke, grösste = Länge
export function format(t){const n=s=>parseFloat(s.replace(',','.'));let m=RE3.exec(t);
 if(m){const v=[n(m[1]),n(m[2]),n(m[3])].sort((a,b)=>a-b);let e=(m[4]||'').toLowerCase();if(!e)e=v[2]>300?'mm':v[0]<=3&&v[1]>=5?'cm':'';
  // 13.5/240/2200 mm; Einheit fehlt und Zahlen passen zu keinem Belag → kein Format
  if(e){const k=e==='mm'?.001:.01,q=v.map(x=>x*k);if(q[0]>=.002&&q[0]<=.06&&q[1]>=.02&&q[2]<=4&&q[2]>=.05)return{b:r4(q[1]),h:r4(q[2]),d:r4(q[0]),s:m[0]}}}
 m=RE2.exec(t);if(m){const k=m[3].toLowerCase()==='mm'?.001:.01,q=[n(m[1])*k,n(m[2])*k].sort((a,b)=>a-b);if(q[0]>=.02&&q[1]<=4&&q[1]>=.05)return{b:r4(q[0]),h:r4(q[1]),d:0,s:m[0]}}
 return null}
const RART=/(?:^|\s)(\d{3}\/\d{3,6}\.\d{3}-\d{2}|\d{3}\.[0-9oO]{5}|\d{7})(?=\s|$)/;// Artikelnummern der geprüften Lieferanten
const HOLZ=/parkett|diele|\b(eiche|esche|buche|nussbaum|lärche)\b|geölt|öl\b|lackiert|feinstein|platte|optik/i;// Personennamen im Schein nie übernehmen
const LIEF=[[/joho/i,'Joho'],[/hug[\s-]*baustoffe/i,'HUG Baustoffe'],[/richner|br bauhandel|bmsuisse/i,'Richner'],[/parkettgalerie/i,'Parkettgalerie'],[/holzplatten ag/i,'Holzplatten AG']];
const RAUS=/^(seite|belegnummer|pos\b|chf|- |preise|preis exkl|telefon|tel\.|fax|e-?mail|mobil|www|http|frau |herr |datum|kunden|vertreter|architekt|ansprech|strasse|ort:|plz|objekt|projekt|lieferfrist|firma|name|mwst|gu$|bauherr|adresse|auswahlschein|auswahlbest)/i;
const FLWORT='boden|böden|bodenbelag|bodenplatten?|wand|wände|wandteile|duschw[aä]nde?|wandplatten?';
const RAUMW='nassr[äa]um\\w*|nasszell\\w*|bad|bäder|dusche|du|wc|gäste-?wc|entr[ée]e|eingang|korridor|gang|diele|wohnen|wohnzimmer|essen|küche|büro|zimmer|schlafzimmer|gästezimmer|reduit|vorrat|keller|waschen|waschküche|terrasse|balkon|loggia|sitzplatz|galerie|ankleide|arbeiten|technik|treppe|treppenhaus|garage';
const RKONT=new RegExp('(^|[\\s(/,:])('+FLWORT+'|'+RAUMW+'|variante|aussenplatten?|gartenplatten?|dekor zu)(?=$|[\\s),:/.])','i');
const VBT=t=>/fischgr[äa]t/i.test(t)?'fisch':/schiffsboden|wilde[rnm]? verband|unregelm[äa]ssige/i.test(t)?'schiff':/halb(er )?\s*-?verband|1\/2[\s-]*verband/i.test(t)?'halb':/drittel\s*-?verband|1\/3[\s-]*verband/i.test(t)?'drittel':/kreuzfug/i.test(t)?'kreuz':'';
export function lesen(Z){Z=Z.map(z=>String(z).replace(/\s+/g,' ').trim()).filter(Boolean);const all=Z.join('\n'),lief=(LIEF.find(l=>l[0].test(all))||[])[1]||'',vbAll=(/verlege-?bild:?\s*(.+)/i.exec(all)||[])[1]||'';
 // Boden/Wand ohne Klammern: bei HUG steht es nach dem Artikel, sonst als Titel davor
 const nach=/HUG/.test(lief),P=[];let vor=[];let K={raum:'',fl:'',va:'',frisch:true},cur=null,seit=9;
 const neu=()=>{const p={nr:'',t:[],kon:{...K},f:null};P.push(p);K.frisch=false;return p};
 for(const z of Z){const f=format(z),a=RART.exec(z),kl=/^\((.+)\)$/.exec(z);seit++;
  if(a&&!RAUS.test(z)&&(!f||!cur||cur.f||cur.nr)){cur=neu();cur.nr=a[1];cur.t.push(z.slice(a.index+a[0].length));if(f)cur.f=f;seit=0;continue}
  if(f){if(!cur||seit>6){cur=neu();cur.t=vor.slice(-4).filter(t=>HOLZ.test(t)).map(t=>t.replace(/^.*?(?=parkettgalerie|\beiche|\besche|landhaus)/i,''))}else if(cur.f){const v=cur;cur=neu();cur.nr=v.nr;cur.t=v.t0.slice();cur.kon=v.kon}
   cur.t0=cur.t.slice();vor=[];cur.f=f;cur.t.push(z);seit=0;continue}
  if(/^sockel(leisten?)?:?$/i.test(z)){cur=null;continue}
  if(cur&&seit<4&&kl){if(new RegExp('\\b('+FLWORT+')\\b','i').test(kl[1]))cur.kon={...cur.kon,fl:kl[1]};else cur.t.push(z);continue}
  if(nach&&cur&&cur.f&&seit<5&&/^gartenplatten$/i.test(z)){cur.t.push(z);continue}
  if(nach&&cur&&cur.f&&seit<4&&/^(boden|wand)$/i.test(z)){cur.kon={...cur.kon,fl:z};continue}
  if(cur&&seit<5&&VBT(z)&&!RAUS.test(z)){cur.t.push(z);continue}
  const beschr=cur&&seit<3&&!/:$/.test(z)&&!/^variante/i.test(z)&&/\d ?mm|optik|matt|gl[äa]nz|unglas|rekt|frost|rutsch|collection|landhaus|geölt|gebürstet|1 ?p[ak]|stk|feinsteinzeug|^mm$|^cm$|foliert|fräs/i.test(z);
  if(!beschr&&z.length<90&&!RAUS.test(z)&&RKONT.test(z)&&!/anbietet|dienstleist|^eingang:|wohnung:|heizung:|\d ?%|verlegbar|beachten|empfehl|verleger|reinig|bestell|prozess|mehraufw|auf ausschr/i.test(z)){
   if(/^variante|^\d\. ?variante/i.test(z)){K={...K,va:z,frisch:true};continue}
   const nurFl=new RegExp('^('+FLWORT+'):?$','i').test(z),hatR=new RegExp('(^|[\\s(/,:])('+RAUMW+')(?=$|[\\s),:/.])','i').test(z)||/aussenplatt|gartenplatt/i.test(z);
   if(nurFl)K={...K,fl:z,frisch:true};else if(K.frisch&&K.raum&&!/^variante/i.test(K.raum))K={...K,raum:K.raum+(/,$/.test(K.raum)?' ':'\n')+z};else K={raum:z,fl:'',va:'',frisch:true};
   if(hatR||nurFl)cur=cur&&!cur.f?cur:null;continue}
  // umgebrochene Raumliste («… Gästeschlafzimmer, / Raum, Vorrat im EG:»)
  if(K.frisch&&/,$/.test(K.raum)&&!RAUS.test(z)&&!f){K.raum+=' '+z;continue}
  if(cur&&(!cur.f||cur.nr)&&seit<(cur.f?3:6)&&!RAUS.test(z))cur.t.push(z);else if(!RAUS.test(z)&&z.length<90)vor.push(z)}
 return P.filter(p=>p.f).map((p,i)=>{let t=p.t.join(' ').replace(/\s+/g,' ');const kon=[p.kon.raum,p.kon.fl].filter(Boolean).join('\n'),al=t+' '+kon,st=/st[äa]rke:?\s*(\d+(?:[.,]\d+)?)\s*mm/i.exec(t);
  const art=/sockel/i.test(al)?'sockel':(lief==='Parkettgalerie'||/parkett|landhausdiele|schiffsboden|massivholz|laminat|vinyl|\b(eiche|esche|buche|nussbaum|lärche)\b/i.test(t)&&!/optik|feinstein|fstz|keram/i.test(t))?'parkett':'platten';
  const d=p.f.d||(st?parseFloat(st[1].replace(',','.'))/1000:0),aussen=!(d>0&&d<.015)&&/aussenplatt|gartenplatt|terrasse|balkon|splitt|stelzlager/i.test(al);
  const fl=p.kon.fl||'',q=fl||p.kon.raum,wand=/wand|wände/i.test(q),boden=/b[oö]den/i.test(q);
  const vb=VBT(t)||(art==='parkett'?VBT(vbAll):''),fu=/fugen?(?:breite)?:?\s*(\d+(?:[.,]\d+)?)\s*mm/i.exec(t);
  const name=t.replace(p.f.s,' ').replace(/st[äa]rke:?\s*\d+(?:[.,]\d+)?\s*mm/i,'').replace(/(ca\. ?)?\d+[.,]\d{2,3}\s*(m2|st)?\s*\/?\s*(m2|st)?/gi,' ').replace(/\b(m2|chf)\b/gi,' ').replace(/frost(sicher|:).*$/i,'').replace(/\b1 ?(pk|pa|m2)\b.*$/i,'').replace(/\br\d+\b.*$/i,'').replace(/\b[A-Z]\d{1,2} ?[a-d]?\b/g,' ').replace(/\bNS ca\b.*?(mm|$)/i,' ').replace(/aktuell.*?lager/i,' ').replace(/\bX{3,}\b/g,' ').replace(/\(\s*\)/g,' ').replace(/\s+,/g,',').replace(/,(\s*,)+/g,',').replace(/\s+/g,' ').replace(/^[\s,/]+|[\s,/]+$/g,'').slice(0,90);
  return{i,nr:p.nr.replace(/[oO]/g,'0'),name,b:p.f.b,h:p.f.h,d:r4(d),art,aussen,wand:wand&&art==='platten',boden:boden||(!wand&&art!=='sockel'),flO:!wand&&!boden,vb,fu:fu?parseFloat(fu[1].replace(',','.'))/1000:null,
   liegend:/liegend/i.test(t),stehend:/stehend/i.test(t),raum:p.kon.raum.replace(/\n/g,' '),rt:p.kon.raum,va:p.kon.va,lief}})}
async function dateiLesen(f){const x=(f.name||'').toLowerCase().split('.').pop();
 if(x==='pdf'){const P=await C.sanitas.pdfSeiten(await f.arrayBuffer());return C.sanitas.pdfZeilen(P).map(l=>l.t)}
 if(x==='xlsx'||x==='xls'){const X=await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs'),wb=X.read(new Uint8Array(await f.arrayBuffer()),{type:'array'});return wb.SheetNames.flatMap(n=>X.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''})).map(r=>r.join(' '))}
 if(/^(txt|csv|tsv)$/.test(x))return(await f.text()).split(/\r?\n/).map(z=>z.replace(/[;\t]/g,' '));
 throw new Error('«'+f.name+'»: nur PDF, Excel, CSV oder Text.')}

/* ---------- Räume aus dem Raumtext ---------- */
const nass=r=>r.nutz==='Bad/WC'||/\b(bad|dusche|du|wc|nasszelle)\b/i.test(r.name)||['wc','du','wa'].some(k=>C.raumname.inhalt(r).has(k));
const WORT=[[/nassr|nasszell|bäder/i,nass],[/\bbad\b/i,r=>/\bbad\b/i.test(r.name)],[/dusche|\bdu\b/i,r=>/dusche|\bdu\b/i.test(r.name)],[/\bwc\b/i,r=>/\bwc\b/i.test(r.name)],[/entr[ée]e|eingang|korridor|\bgang\b|diele/i,r=>/entr[ée]e|eingang|korridor|\bgang\b|diele|vorplatz/i.test(r.name)],
 [/wohnen|wohnzimmer|wohnbereich/i,r=>/wohn/i.test(r.name)],[/\bessen\b/i,r=>/essen/i.test(r.name)],[/küche/i,r=>/küche|kochen/i.test(r.name)],[/schlafzimmer|\bzimmer\b/i,r=>/zimmer|schlafen|eltern|kind/i.test(r.name)&&!/wohn/i.test(r.name)],
 [/büro|arbeit/i,r=>/büro|arbeit/i.test(r.name)],[/reduit|vorrat|abstell/i,r=>/reduit|vorrat|abstell/i.test(r.name)],[/keller/i,r=>/keller/i.test(r.name)],[/wasch/i,r=>/wasch/i.test(r.name)],[/ankleide/i,r=>/ankleide/i.test(r.name)],[/galerie/i,r=>/galerie/i.test(r.name)],
 [/terrasse/i,r=>/terrasse/i.test(r.name)],[/balkon/i,r=>/balkon/i.test(r.name)],[/loggia/i,r=>/loggia/i.test(r.name)],[/sitzplatz/i,r=>/sitzplatz/i.test(r.name)]];
const freiR=r=>/loggia|balkon|terrasse|sitzplatz/i.test(r.name);
const GES=/\b(\d?\.? ?(?:EG|OG|UG|DG)|Attika)\b/g;
function raeumeAus(p,wand){const out=new Set(),R=C.M.rooms.filter(r=>!r.ab),teile=p.rt.split(/\n|(?<=\b(?:EG|OG|UG|DG|Attika):)\s*/);
 for(const t of teile.flatMap(t=>/ganzes|gesamtes/i.test(t)?t.split(','):[t])){if(!t.trim())continue;if(!wand&&/^(wände|wand|wandteile|duschw[aä]nde?)/i.test(t)&&!/b[oö]den/i.test(t)||wand&&/^(boden|böden)/i.test(t)&&!/wand|wände/i.test(t))continue;
  const [ja,nein]=t.split(/\bausser\b/i),G=[...ja.matchAll(GES)].map(m=>m[1].replace(/[. ]/g,'').toUpperCase()),W=WORT.filter(w=>w[0].test(ja)),N=nein?WORT.filter(w=>w[0].test(nein)):[];
  const lvOk=r=>{const l=C.lvOf(r.lv);return!G.length||!!l&&G.some(g=>[l.id,l.name].some(n=>String(n||'').replace(/[. ]/g,'').toUpperCase()===g))};
  const ganz=/\b(alle böden|ganzes|gesamtes)\b/i.test(ja);
  for(const r of R){if(freiR(r)!==!!p.aussen)continue;if(wand&&!nass(r)&&!W.some(w=>w[1](r)))continue;if(N.some(w=>w[1](r)))continue;
   if(W.some(w=>w[1](r))&&(ganz||lvOk(r))||ganz&&lvOk(r)&&!/garage/i.test(r.name))out.add(r.id)}}
 return[...out]}

/* ================= 2. Fenster ================= */
let D=null,box=null;
function css(){if($('#awcss'))return;document.head.insertAdjacentHTML('beforeend',`<style id="awcss">
#awd{position:fixed;inset:0;background:rgba(20,30,40,.35);display:flex;align-items:center;justify-content:center;z-index:62}
#awd>div{background:#fff;border-radius:12px;box-shadow:0 10px 40px #0004;padding:14px 16px;width:min(980px,96vw);max-height:92vh;overflow:auto;font-size:13px;box-sizing:border-box}
#awd h3{margin:0 0 4px;font-size:16px}#awd .sub{color:#555;font-size:12px;margin:2px 0 8px}#awd .warn{color:#b3261e;margin:8px 0}#awd textarea{width:100%;box-sizing:border-box;height:110px;font:12px/1.35 ui-monospace,monospace;border:1px solid #ddd;border-radius:8px;padding:6px}
#awd .apdrop{border:2px dashed #b9c4d0;border-radius:10px;padding:14px;text-align:center;color:#555;margin:8px 0;background:#f8fafc}#awd .apdrop.on{border-color:#0a84ff;background:#eef5ff}
#awd .btns{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center}#awd .go{background:var(--akzent,#1f4e79);color:#fff;border-color:var(--akzent,#1f4e79)}
#awd .awp{border:1px solid #dde3ea;border-radius:9px;padding:8px 10px;margin:8px 0}#awd .awp.aus{background:#f7f8fa}#awd .awp.aus .awf{display:none}#awd .awk{display:flex;gap:8px;align-items:baseline;cursor:pointer}#awd .awk b{font-size:13.5px;white-space:nowrap;flex:none}#awd .awk span{color:#667;font-size:12px}
#awd .awf{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0 0 24px;align-items:center}#awd .awf label{display:inline-flex;gap:5px;align-items:center}#awd .awf input[type=number]{width:62px}#awd .awf input[type=text]{width:260px}#awd .awf input,#awd .awf select{padding:3px 5px;border:1px solid #bbb;border-radius:4px;font:inherit}
#awd .awr{flex-basis:100%;display:flex;flex-wrap:wrap;gap:3px 12px;align-items:center}#awd .awr i{font-style:normal;color:#667;font-weight:600;margin-left:4px}#awd .offen{color:#c00}
.awrow{display:flex;gap:6px;align-items:center;font-size:12px;margin:3px 0}.awrow input{width:58px}
</style>`)}
function zeig(h){css();if(!box){box=document.createElement('div');box.id='awd';document.body.appendChild(box);box.addEventListener('click',klick);box.addEventListener('change',aendern);box.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')zu()});
  const an=(e,v)=>{e.preventDefault();const z=box.querySelector('.apdrop');if(z)z.classList.toggle('on',v)};box.addEventListener('dragover',e=>an(e,true));box.addEventListener('dragleave',e=>an(e,false));box.addEventListener('drop',e=>{an(e,false);const f=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(f.length)laden(f)})}
 box.innerHTML=`<div role="dialog" aria-label="Auswahlschein laden">${h}</div>`;box.style.display='flex'}
const zu=()=>{if(box)box.style.display='none';D=null};
function oeffnen(){D=null;zeig(`<h3>Auswahlschein laden</h3><p class="sub">Auswahlschein des Platten- oder Parkettlieferanten. Gelesen werden Format, Stärke, Artikel, Räume und Verlegeart. Danach zeigt das CAD, was es erkannt hat, und du korrigierst vor dem Übernehmen.</p>
 <div class="apdrop">Auswahlschein hierher ziehen</div><div class="btns"><button class="ib go" data-aw="datei">Datei wählen …</button><button class="ib" data-aw="hand">Ohne Schein eintippen</button><span class="sub">PDF, Excel, CSV, Text</span></div>
 <p style="margin:12px 0 4px">oder Text einfügen:</p><textarea data-awtxt></textarea><div class="btns"><button class="ib" data-aw="text">Text lesen</button><button class="ib" data-aw="zu">Abbrechen</button></div>`)}
async function laden(F){zeig(`<h3>Auswahlschein laden</h3><p>Lese ${F.map(f=>'«'+esc(f.name)+'»').join(', ')} …</p>`);const L=[],leer=[];
 try{for(const f of F){const z=await dateiLesen(f);if(z.join('').replace(/\s/g,'').length<20)leer.push(f.name);else L.push(...lesen(z))}}catch(e){console.warn('auswahl',e);return pruefen([],'Datei konnte nicht gelesen werden: '+(e&&e.message||e))}
 pruefen(L,leer.length?`«${leer.join('», «')}» ist ein Scan ohne lesbaren Text. Die Angaben bitte unten eintippen.`:L.length?'':'Kein Platten- oder Parkettformat gefunden. Die Angaben bitte unten eintippen.')}
const leerPos=()=>({nr:'',name:'',b:0,h:0,d:0,art:'platten',boden:true,wand:false,vb:'',fu:null,rt:'',raum:'',va:'',lief:'',hand:true});
function pruefen(L,meld,raum){const I=L.filter(p=>p.art!=='sockel').map(p=>({...p,rb:new Set(p.boden?raeumeAus(p,false):[]),rw:new Set(p.wand?raeumeAus(p,true):[])}));
 // Vorwahl nur, wenn für eine Fläche genau ein Produkt in Frage kommt
 const key=(p,k)=>[...(k?p.rw:p.rb)].map(r=>r+k);for(const p of I){const m=[...key(p,0),...key(p,1)];p.on=!!m.length&&!p.va&&!I.some(q=>q!==p&&[...key(q,0),...key(q,1)].some(x=>m.includes(x)))}
 if(!I.length){const p=leerPos();p.on=true;p.rb=new Set(raum?[raum]:[]);p.rw=new Set();I.push(p)}
 for(const p of I){if(p.stehend)p.lage='s';else if(p.liegend)p.lage='l';else p.lage='s'}
 D={I,meld,sockel:L.filter(p=>p.art==='sockel').length,wm:'bad',wz:1.17};malen()}
function malen(){const M=C.M,sc=box&&box.firstChild?box.firstChild.scrollTop:0,rl=(p,i,k)=>{const S=k==='rw'?p.rw:p.rb;return`<div class="awr" data-awrl="${i}:${k}"><b>${k==='rw'?'Wände':'Boden'}:</b>${M.levels.map(l=>{const R=M.rooms.filter(r=>r.lv===l.id&&!r.ab&&(k==='rb'||nass(r)||S.has(r.id)));return R.length?`<i>${esc(l.id)}</i>`+R.map(r=>`<label><input type="checkbox" data-awx="${i}:${k}:${esc(r.id)}" ${S.has(r.id)?'checked':''}>${esc(r.name)}${R.filter(q=>q.name===r.name).length>1?' <small>'+C.fm(Math.abs(C.polyArea(r.poly)))+' m²</small>':''}</label>`).join(''):''}).join('')||'<span class="sub">keine Räume gezeichnet</span>'}</div>`};
 const vars=D.I.length>1&&!D.I.some(p=>p.on);
 zeig(`<h3>Auswahlschein: erkannt</h3>${D.meld?`<p class="warn">${esc(D.meld)}</p>`:''}<p class="sub">${vars?'Mehrere Varianten für dieselbe Fläche oder keine Räume im Schein: bitte ankreuzen, was gewählt ist.':'Ankreuzen, was gilt, und wo nötig korrigieren. Pro Raum und Fläche ein Belag.'}${D.sockel?' Sockelleisten im Schein werden nicht gezeichnet.':''}</p>
 ${D.I.map((p,i)=>`<div class="awp${p.on?'':' aus'}" data-awp="${i}"><label class="awk"><input type="checkbox" data-awo="${i}" ${p.on?'checked':''}><b>${p.b?cm(p.b)+' / '+cm(p.h)+' cm':'Format eintippen'}</b><span>${esc([ARTN[p.art],p.name,p.nr,p.va,p.raum&&'Schein: '+p.raum,p.aussen&&'Aussenplatte'].filter(Boolean).join(' · '))}</span></label>
  <div class="awf"><label>Art<select data-awi="${i}:art">${Object.entries(ARTN).map(([k,n])=>`<option value="${k}" ${p.art===k?'selected':''}>${n}</option>`).join('')}</select></label><label>Bezeichnung<input type="text" data-awi="${i}:name" value="${esc(p.name)}"></label>
  <label>Breite cm<input type="number" step="0.1" min="0" data-awi="${i}:b" value="${p.b?cm(p.b):''}"></label><label>Länge cm<input type="number" step="0.1" min="0" data-awi="${i}:h" value="${p.h?cm(p.h):''}"></label><label>Fuge mm<input type="number" step="0.5" min="0" data-awi="${i}:fu" value="${p.fu==null?'':r4(p.fu*1000)}" placeholder="offen"></label>
  <label>Verlegung<select data-awi="${i}:vb"><option value="">${p.art==='parkett'?'offen (Schiffsboden)':'offen (Kreuzfugen)'}</option>${Object.entries(VB).map(([k,n])=>`<option value="${k}" ${p.vb===k?'selected':''}>${n}</option>`).join('')}</select></label>
  ${rl(p,i,'rb')}${p.art==='platten'&&!p.aussen?rl(p,i,'rw')+(p.rw.size&&p.b!==p.h?`<label>Platten an der Wand<select data-awi="${i}:lage"><option value="s" ${p.lage==='s'?'selected':''}>stehend</option><option value="l" ${p.lage==='l'?'selected':''}>liegend</option></select></label>`:''):''}</div></div>`).join('')}
 <div class="btns"><button class="ib" data-aw="dazu">+ Belag von Hand</button></div>
 ${D.I.some(p=>p.on&&p.art==='platten'&&p.rw.size)?`<div class="awp"><b>Plattenflächen an den Wänden</b><div class="awf" style="margin-left:0"><select data-awm="wm"><option value="bad" ${D.wm==='bad'?'selected':''}>Dusche und Wanne raumhoch, hinter WC und Waschtisch bis</option><option value="hoch" ${D.wm==='hoch'?'selected':''}>alle Wände raumhoch</option><option value="bis" ${D.wm==='bis'?'selected':''}>alle Wände bis</option></select>${D.wm==='hoch'?'':`<label><input type="number" step="0.01" min="0.1" data-awm="wz" value="${D.wz}"> m</label>`}<span class="sub">Schon gezeichnete Plattenflächen bleiben, nur das Format ändert.</span></div></div>`:''}
 <p class="warn" data-awe hidden></p><div class="btns"><button class="ib go" data-aw="ok">Übernehmen</button><button class="ib" data-aw="neu">Anderer Schein</button><button class="ib" data-aw="zu">Abbrechen</button></div>`);box.firstChild.scrollTop=sc}
function aendern(e){const t=e.target,d=t.dataset;if(!D)return;
 if(d.awo!==undefined)D.I[+d.awo].on=t.checked;
 else if(d.awx){const [i,k,...r]=d.awx.split(':');D.I[+i][k][t.checked?'add':'delete'](r.join(':'));D.I[+i].on=true}
 else if(d.awm)D[d.awm]=d.awm==='wz'?Math.max(.1,parseFloat(t.value)||1.17):t.value;
 else if(d.awi){const [i,k]=d.awi.split(':'),p=D.I[+i],n=parseFloat(t.value);if(k==='b'||k==='h')p[k]=n>0?r4(n/100):0;else if(k==='fu')p.fu=isFinite(n)&&n>=0?n/1000:null;else p[k]=t.value;if(k==='art'&&p.art==='parkett')p.rw.clear()}
 else return;malen()}
function waehlen(){const i=document.createElement('input');i.type='file';i.accept='.pdf,.xlsx,.xls,.csv,.tsv,.txt';i.multiple=true;i.id='awfile';i.style.display='none';document.body.appendChild(i);i.onchange=()=>{const F=[...i.files];i.remove();if(F.length)laden(F)};i.click()}
function klick(e){const b=e.target.closest('[data-aw]');if(!b)return;const a=b.dataset.aw;
 if(a==='zu')zu();else if(a==='neu')oeffnen();else if(a==='datei')waehlen();else if(a==='hand')pruefen([],'');else if(a==='text')pruefen(lesen(box.querySelector('[data-awtxt]').value.split(/\r?\n/)),'');
 else if(a==='dazu'){D.I.push({...leerPos(),on:true,lage:'s',rb:new Set(),rw:new Set()});malen()}else if(a==='ok')uebernehmen()}
function uebernehmen(){const L=D.I.filter(p=>p.on),err=t=>{const q=box.querySelector('[data-awe]');q.textContent=t;q.hidden=false;q.scrollIntoView({block:'nearest'})},N=id=>{const r=C.M.rooms.find(q=>q.id===id);return r?r.name:id};
 if(!L.length)return err('Zuerst einen Belag ankreuzen.');
 const da={};for(const p of L){if(!(p.b>0&&p.h>0))return err('Breite und Länge fehlen bei «'+(p.name||'Belag von Hand')+'».');if(!p.rb.size&&!p.rw.size)return err('Bei '+cm(p.b)+' / '+cm(p.h)+' cm ist noch kein Raum angekreuzt.');for(const [S,k] of [[p.rb,'Boden'],[p.rw,'Wände']])for(const r of S){if(da[r+k])return err(N(r)+', '+k+': zwei Beläge angekreuzt. Bitte einen wählen.');da[r+k]=1}}
 const M=C.M;M.bel=M.bel||[];let nb=0,nw=0;const ohne=[];
 for(const p of L){const b=Math.min(p.b,p.h),h=Math.max(p.b,p.h);let q=M.bel.find(x=>x.art===p.art&&x.nr===p.nr&&x.name===p.name&&x.b===b&&x.h===h);if(!q){let n=1;while(M.bel.some(x=>x.id==='B'+n))n++;q={id:'B'+n,art:p.art,nr:p.nr,name:p.name,b,h,d:p.d||0,lief:p.lief||''};M.bel.push(q)}
  for(const id of p.rb){const r=M.rooms.find(x=>x.id===id);if(!r)continue;const alt=r.bod||{};r.bod={p:q.id,b,h,fu:p.fu,vb:p.vb||(p.art==='parkett'?'schiff':'kreuz'),w:alt.w!==undefined?alt.w:richtung(r),dr:alt.dr||0,ax:alt.ax||'l',ox:alt.ox||0,ay:alt.ay||'l',oy:alt.oy||0};if(!p.vb)r.bod.vbo=1;
   if(C.belagArt(C.bwd(r)[0])!==p.art){r.fb=ARTN[p.art];r.belag=p.art==='parkett'?'Parkett':'Platten'}nb++}
  for(const id of p.rw){const r=M.rooms.find(x=>x.id===id);if(!r)continue;r.plf={sx:'l',sz:'u',...(r.plf||{}),fb:p.lage==='l'?h:b,fh:p.lage==='l'?b:h,fu:p.fu||0,p:q.id,vb:p.vb==='halb'||p.vb==='drittel'?p.vb:'kreuz'};if(p.fu==null)r.plf.fuo=1;else delete r.plf.fuo;if(!p.vb)r.plf.vbo=1;else delete r.plf.vbo;
   if(!(r.pl&&r.pl.length)){flaechen(r,D.wm,D.wz);if(!(r.pl&&r.pl.length)){ohne.push(r.name);continue}}nw++}}
 const br=new Set(M.rooms.flatMap(r=>[r.bod&&r.bod.p,r.plf&&r.plf.p]));M.bel=M.bel.filter(q=>br.has(q.id));
 zu();const erst=L.flatMap(p=>[...p.rb,...p.rw])[0],r=M.rooms.find(x=>x.id===erst);C.commit();
 if(C.viewMode==='plan'&&r){if(M.cur!==r.lv)C.setLevel(r.lv);C.sel=r.id;C.refresh()}
 C.say([nb&&(nb===1?'1 Boden':nb+' Böden')+' eingeteilt',nw&&'Wände in '+(nw===1?'1 Raum':nw+' Räumen')+' eingeteilt',ohne.length&&'keine Plattenflächen in '+ohne.join(', ')+' (dort steht kein Apparat an der Wand)'].filter(Boolean).join(', ')+'. Raum anklicken › «Einteilung verschieben».')}

/* ---------- Plattenflächen aus den Apparaten (Muster 617, WG3 036/037) ---------- */
export function flaechen(r,art,z){const W=C.abwWalls({room:r.id});if(!W)return;const Hh=r4(W.H),out=[];let P=r.poly.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length,ord=[0];for(let i=n-1;i>0;i--)ord.push(i);
 const S=(C.M.symb||[]).filter(e=>e.lv===r.lv&&e.p&&!e.ab&&C.inPoly(e.p,r.poly)).map(e=>({a:C.raumname.art(e),B:C.SYMB.geoS(e).box,m:C.SYMB.symXf(e)}));
 W.ws.forEach((w,j)=>{const L=r4(w.L);if(L<.02)return;if(art!=='bad'){out.push({w:j,x0:0,x1:L,z0:0,z1:art==='hoch'?Hh:Math.min(z,Hh)});return}
  const i=ord[j],A=P[i],B=P[(i+1)%n],u=[(A[0]-B[0])/w.L,(A[1]-B[1])/w.L],aus=[-u[1],u[0]],iv=[];let tief=0;// aus = vom Raum weg
  for(const s of S){const X=s.B.map(q=>dot(sub(q,B),u)),Y=s.B.map(q=>-dot(sub(q,B),aus)),x0=Math.max(0,Math.min(...X)),x1=Math.min(L,Math.max(...X)),ab=Math.min(...Y);if(x1-x0<.15)continue;
   if((s.a==='du'||s.a==='wa')&&ab<.08)iv.push([x0<.35?0:r4(x0),L-x1<.35?L:r4(x1)]);
   else if((s.a==='wc'||s.a==='lv')&&ab<.12){const dd=sub(s.m([0,0]),s.m([0,1]));if(dot(dd,aus)/(len(dd)||1)>.9)tief=1}}
  iv.sort((a,b)=>a[0]-b[0]);const J=[];for(const v of iv){const q=J[J.length-1];if(q&&v[0]<=q[1]+.01)q[1]=Math.max(q[1],v[1]);else J.push(v.slice())}
  for(const [a,b] of J)out.push({w:j,x0:a,x1:b,z0:0,z1:Hh});
  if(tief){let t=0;for(const [a,b] of [...J,[L,L]]){if(a-t>.02)out.push({w:j,x0:r4(t),x1:a,z0:0,z1:Math.min(z,Hh)});t=b}}});
 if(out.length)r.pl=out;else delete r.pl}

/* ================= 3. Einteilung am Boden ================= */
const prod=id=>(C.M.bel||[]).find(q=>q.id===id)||null;
const gilt=r=>{const b=r&&r.bod;if(!b||!(b.b>0&&b.h>0))return false;const q=prod(b.p),a=C.belagArt(C.bwd(r)[0]);return!q||q.art===a};// anderer Belag gewählt: Einteilung gilt nicht mehr
function richtung(r){let m=null;r.poly.forEach((a,i)=>{const d=sub(r.poly[(i+1)%r.poly.length],a),l=len(d);if(!m||l>m.l+1e-6)m={l,d}});return r4(mod(Math.atan2(m.d[1],m.d[0])/DEG,180))}
function rahmen(r){const b=r.bod;let w=b.w||0,best=null;r.poly.forEach((a,i)=>{const d=sub(r.poly[(i+1)%r.poly.length],a),l=len(d);if(l<.4)return;let x=mod(Math.atan2(d[1],d[0])/DEG-w,90);if(x>45)x-=90;if(Math.abs(x)<12&&(!best||l>best.l))best={l,x}});if(best)w+=best.x;w=(w+(b.dr||0))*DEG;
 const u=[Math.cos(w),Math.sin(w)],v=[-u[1],u[0]],U=r.poly.map(p=>dot(p,u)),V=r.poly.map(p=>dot(p,v));return{u,v,u0:Math.min(...U),u1:Math.max(...U),v0:Math.min(...V),v1:Math.max(...V)}}
const start=(ax,o,a,b,p)=>(ax==='r'?b:ax==='m'?(a+b)/2:a)+(o||0);
// Strecke s=konst (Richtung t) auf das Raumpolygon schneiden
function schnitt(Q,k,s,a,b){s+=1.3e-5;const T=[];for(let i=0;i<Q.length;i++){const p=Q[i],q=Q[(i+1)%Q.length],x=p[k]-s,y=q[k]-s;if((x<=0)!==(y<=0))T.push(p[1-k]+(q[1-k]-p[1-k])*x/(x-y))}T.sort((x,y)=>x-y);const o=[];for(let i=0;i+1<T.length;i+=2){const c=Math.max(a,T[i]),d=Math.min(b,T[i+1]);if(d-c>.002)o.push([c,d])}return o}
const CACHE=new WeakMap();
export function boden(r){if(!gilt(r)||r.bod.vb==='fisch')return null;const sig=JSON.stringify([r.poly,r.bod]),c=CACHE.get(r);if(c&&c.sig===sig)return c.v;
 const b=r.bod,R=rahmen(r),f=b.fu||0,PU=b.h+f,PV=b.b+f,Q=r.poly.map(p=>[dot(p,R.u),dot(p,R.v)]),W=R.u1-R.u0,S=[],su=start(b.ax,b.ox,R.u0,R.u1),sv=start(b.ay,b.oy,R.v0,R.v1),welt=(x,y)=>[x*R.u[0]+y*R.v[0],x*R.u[1]+y*R.v[1]];
 const i0=Math.floor((R.v0-sv)/PV+1e-6),i1=Math.ceil((R.v1-sv)/PV-1e-6);if((i1-i0)*(W/PU+1)>40000)return null;// Mosaik in grossen Räumen
 const waag=(y)=>{if(y>R.v0+.001&&y<R.v1-.001)for(const [a,c] of schnitt(Q,1,y,R.u0,R.u1))S.push([welt(a,y),welt(c,y)])},senk=(x,a,c)=>{if(x>R.u0+.001&&x<R.u1-.001)for(const [p,q] of schnitt(Q,0,x,a,c))S.push([welt(x,p),welt(x,q)])};
 for(let i=i0;i<=i1;i++)waag(sv+i*PV);
 if(b.vb==='kreuz')for(let x=su+Math.ceil((R.u0-su)/PU-1e-6)*PU;x<R.u1;x+=PU)senk(x,R.v0,R.v1);
 else{let vor=null;const mv=Math.min(.4,b.h/4),me=Math.min(.3,b.h/4),zy=(x,y)=>{const d=mod(x-y,PU);return Math.min(d,PU-d)};
  for(let i=i0;i<i1;i++){let o;if(b.vb==='halb')o=mod(i,2)*PU/2;else if(b.vb==='drittel')o=mod(i,3)*PU/3;
   else{// Schiffsboden: der Rest der letzten Diele beginnt die nächste Reihe, wenn Länge und Versatz stimmen, sonst Zuschnitt
    const rest=vor==null?PU:PU-mod(W-vor,PU),gut=s=>s>=me&&(vor==null||zy(s,vor)>=mv-1e-9),ende=s=>{const e=mod(W-s,PU);return e<.005||e>=me},K=[rest,PU*.62,PU*.35,PU*.8,PU/2,PU*.2,PU];o=K.find(s=>gut(s)&&ende(s));if(o===undefined)o=K.find(gut);if(o===undefined)o=PU/2;vor=o}
   const y=sv+i*PV;for(let x=su+o+Math.ceil((R.u0-su-o)/PU-1e-6)*PU;x<R.u1;x+=PU)senk(x,Math.max(R.v0,y),Math.min(R.v1,y+PV))}}
 const rand=(s,a,c,p,fug)=>{const e=mod(s-a,p),z=mod(c-s,p),g=x=>x<.0015||p-x<.0015?p-fug:x;return[g(e),g(z)]};
 const v={S,R,PU,PV,ru:b.vb==='kreuz'?rand(su,R.u0,R.u1,PU,f):null,rv:rand(sv,R.v0,R.v1,PV,f),welt};CACHE.set(r,{sig,v});return v}
const GRAU='#8d8d8d';
const pfad=(S,abb)=>S.map(([a,b])=>{const p=abb(a),q=abb(b);return'M'+p[0].toFixed(1)+' '+p[1].toFixed(1)+'L'+q[0].toFixed(1)+' '+q[1].toFixed(1)}).join('');
// Zeichnung für den Grundriss 1:20 (mod/nasszelle.js), L = Welt → Blattlage in m
C.HOOKS.nzBoden=X=>{const B=boden(X.r);return B&&B.S.length?`<path data-awb="${esc(X.r.id)}" d="${pfad(B.S,p=>C.W2S(X.L(p)))}" fill="none" stroke="${GRAU}" stroke-width="${C.lw(.13)}"/>`:''};
function pfeil(r,B){// Laufrichtung Parkett neben dem Raumstempel
 const c=C.W2S(r.lp&&C.inPoly(r.lp,r.poly)?r.lp:C.labelPt(r.poly)),l=C.T(7),d=B.R.u,e=[d[0],-d[1]],k=C.VROT||0;let best=null;const W=q=>C.S2W(q[0],q[1]);
 for(const [x,y] of [[0,9.5],[0,-9],[17,0],[-17,0],[13,9],[-13,9],[13,-9],[-13,-9]]){const q=[c[0]+C.T(x),c[1]+C.T(y)],p=[W2(q,d,-l),W2(q,d,l)];if([q,...p].every(s=>C.inPoly(W(s),r.poly))){best=q;break}}
 function W2(q,d,t){const a=C.W2S([0,0]),b=C.W2S(d),n=len(sub(b,a))||1;return[q[0]+(b[0]-a[0])/n*t,q[1]+(b[1]-a[1])/n*t]}
 if(!best)return'';const a=W2(best,d,-l),b=W2(best,d,l),n=len(sub(b,a)),u=[(b[0]-a[0])/n,(b[1]-a[1])/n],s=C.T(1.6),sp=(p,g)=>`M${p[0]-g*u[0]*s-u[1]*s*.45} ${p[1]-g*u[1]*s+u[0]*s*.45}L${p[0]} ${p[1]}L${p[0]-g*u[0]*s+u[1]*s*.45} ${p[1]-g*u[1]*s-u[0]*s*.45}`;
 return`<path data-awl="${esc(r.id)}" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}${sp(a,-1)}${sp(b,1)}" fill="none" stroke="#111" stroke-width="${C.lw(.18)}" pointer-events="none"/>`}
let EV=null;// Verschieben: {r, art:'b'} im Grundriss oder in der Nasszelle, {r,art:'w'} Wandansicht
H.planUnder.push(lv=>{let o='';for(const r of C.M.rooms){if(r.lv!==lv||!r.bod)continue;const B=boden(r),an=EV&&EV.r===r.id&&!C.PRINTING;if(!B)continue;
  if(an||C.scale<=20||C.scale<=50&&(!C.PRINTING||C.M.belDruck))o+=`<path data-awb="${esc(r.id)}" d="${pfad(B.S,C.W2S)}" fill="none" stroke="${an?'#0a84ff':GRAU}" stroke-width="${an?1:C.lw(.09)}" pointer-events="none"/>`}return o});
H.planDraw.push(lv=>{let o='';if(C.scale<=50)for(const r of C.M.rooms){if(r.lv!==lv||!r.bod)continue;const q=prod(r.bod.p);if(!q||q.art!=='parkett')continue;const B=boden(r);if(B)o+=pfeil(r,B)}
 const r=EV&&EV.art==='b'&&!C.PRINTING&&raum(EV.r);if(r&&r.lv===lv){const B=boden(r);if(B)o+=randmasse(B,C.W2S)}return o});
// Randstreifen beim Verschieben anschreiben
function randmasse(B,abb){const R=B.R,mu=R.u0+(R.u1-R.u0)*.3,mv=R.v0+(R.v1-R.v0)*.7,T=(x,y,t)=>{const c=abb(B.welt(x,y));return`<text x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="700" fill="#0a4fa0" paint-order="stroke" stroke="#fff" stroke-width="4" pointer-events="none">${t}</text>`};let o='';
 if(B.ru)o+=T(R.u0+Math.min(B.ru[0]/2,.3),mv,cm(B.ru[0]))+T(R.u1-Math.min(B.ru[1]/2,.3),mv,cm(B.ru[1]));return'<g data-awrm="1">'+o+T(mu,R.v0+B.rv[0]/2,cm(B.rv[0]))+T(mu,R.v1-B.rv[1]/2,cm(B.rv[1]))+'</g>'}

/* ================= 4. Verschieben ================= */
const raum=id=>C.M.rooms.find(r=>r.id===id);
// Fang: ganze Platte links/rechts, Fuge oder Platte in der Mitte; sonst frei. → [Anker, Versatz]
function fangen(s,a,b,p,tol,frei){if(!frei){const K=[['l',0,a],['r',0,b],['m',0,(a+b)/2],['m',p/2,(a+b)/2]];let best=null;for(const [k,o,x] of K){const d=mod(s-x-o,p),e=Math.min(d,p-d);if(e<tol&&(!best||e<best.e-1e-9))best={e,k,o}}if(best)return[best.k,r4(best.o)]}return['l',r4(mod(s-a,p))]}
function setzB(r,su,sv,tol,frei){const b=r.bod,R=rahmen(r),f=b.fu||0;[b.ax,b.ox]=fangen(su,R.u0,R.u1,b.h+f,tol,frei);[b.ay,b.oy]=fangen(sv,R.v0,R.v1,b.b+f,tol,frei)}
const neuMalen=()=>{C.renderPlan()};
function modus(r,art){EV=EV&&EV.r===r.id&&EV.art===art?null:{r:r.id,art};DR=null;C.renderPlan();C.renderProps();if(EV)C.say('Einteilung mit der Maus ziehen. Sie rastet bei ganzer Platte am Rand und in der Mitte ein, Alt = frei. Esc beendet.')}
function ende(){if(!EV)return;EV=null;DR=null;C.renderPlan();C.renderProps()}
let DR=null;
const nzA=()=>C.viewMode==='nz'&&C.nasszelle.akt?C.nasszelle.akt():null,nzX=()=>{const a=nzA(),X=a&&a.E&&C.nasszelle.geo(a.E);return X?{X,v:a.v}:null};
H.down.unshift((e,p)=>{if(!EV||e.button!==0)return false;const r=raum(EV.r);if(!r)return false;
 if(EV.art==='b'){let d=q=>q;if(C.viewMode==='nz'){const N=nzX();if(!N||N.v!=='G'||N.X.r!==r)return false;d=q=>C.z20.rot(q,-N.X.a)}else if(C.viewMode!=='plan')return false;else if(!C.inPoly(p,r.poly)){ende();return true}
  const b=r.bod,R=rahmen(r);DR={p,d,su:start(b.ax,b.ox,R.u0,R.u1),sv:start(b.ay,b.oy,R.v0,R.v1),R,bew:false}}
 else{if(C.viewMode!=='nz')return false;const g=e.target.closest&&e.target.closest('[data-nzpl]'),q=g&&r.pl&&r.pl[+g.dataset.nzpl];if(!q)return false;DR={p,q,ox:q.ox||0,oz:q.oz||0,bew:false};EV.i=+g.dataset.nzpl;C.renderProps()}
 try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(!DR)return false;const w=sub(p,DR.p),r=raum(EV&&EV.r);if(!r)return false;if(!DR.bew&&len(w)*C.pv.s<3)return true;DR.bew=true;const tol=7/C.pv.s;
 if(DR.q){wandSetz(r,DR.q,DR.ox+w[0],DR.oz+w[1],tol,e.altKey)}else{const d=DR.d(w);setzB(r,DR.su+dot(d,DR.R.u),DR.sv+dot(d,DR.R.v),tol,e.altKey)}neuMalen();return true});
H.up.unshift(()=>{if(!DR)return false;const d=DR;DR=null;if(d.bew){C.commit();C.renderPlan();C.renderProps()}return true});
H.keys.unshift((e,k)=>{if(!EV)return false;if(k==='escape'){ende();return true}const D4={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,1],arrowdown:[0,-1]}[k],r=raum(EV.r);if(!D4||!r)return false;e.preventDefault&&e.preventDefault();const s=e.shiftKey?.05:.005,w=[D4[0]*s,D4[1]*s];
 if(EV.art==='w'){const q=r.pl&&r.pl[EV.i];if(!q)return true;wandSetz(r,q,(q.ox||0)+w[0],(q.oz||0)+w[1],0,true)}else{const b=r.bod,R=rahmen(r),N=nzX(),d=N?C.z20.rot(w,-N.X.a):w;setzB(r,start(b.ax,b.ox,R.u0,R.u1)+dot(d,R.u),start(b.ay,b.oy,R.v0,R.v1)+dot(d,R.v),0,true)}C.commit();C.renderPlan();C.renderProps();return true});
H.modelSet.push(()=>{EV=null;DR=null});
// Versatz einer Wandfläche ab dem Start des Raums (sx/sz in mod/mengen.js)
function wandSetz(r,q,ox,oz,tol,frei){const f={fu:0,...r.plf},p=f.fb+(f.fu||0),h=f.fh+(f.fu||0),n=(o,W,k)=>{if(!frei){const s0=k==='x'?(f.sx==='m'?W/2:f.sx==='p'?W/2-p/2:0):(f.sz==='o'?W:0),P=k==='x'?p:h,c=[0,W,W/2,W/2+P/2];let b=null;for(const x of c){const d=mod(s0+o-x,P),e=Math.min(d,P-d),v=d<P-d?-d:P-d;if(e<tol&&(!b||e<b.e-1e-9))b={e,v}}if(b)o+=b.v}const P=k==='x'?p:h;o=mod(o,P);return o<5e-5||P-o<5e-5?0:r4(o)};
 const x=n(ox,q.x1-q.x0,'x'),z=n(oz,q.z1-q.z0,'z');if(x)q.ox=x;else delete q.ox;if(z)q.oz=z;else delete q.oz}

/* ================= 5. Eigenschaften rechts ================= */
export function text(r,art){const b=art==='b'?r.bod:r.plf,q=b&&prod(b.p);if(!q||art==='b'&&!gilt(r))return'';return[(art==='b'?cm(b.b)+' / '+cm(b.h):cm(b.fb)+' / '+cm(b.fh))+' cm',q.name,b.vbo?'':VB[b.vb],[q.lief,q.nr].filter(Boolean).join(' ')].filter(Boolean).join(', ')}
export function fuge(r){const a=[];if(r.bod&&gilt(r)&&r.bod.fu!=null)a.push('Boden '+r4(r.bod.fu*1000)+' mm');if(r.plf&&r.plf.p&&!r.plf.fuo)a.push('Wand '+r4(r.plf.fu*1000)+' mm');return a.join(', ')}
const wahl=(k,v,O)=>`<select data-awe2="${k}">${O.map(([a,n])=>`<option value="${a}" ${a===v?'selected':''}>${n}</option>`).join('')}</select>`,zahl=(k,v,x='')=>`<input type="number" step="0.1" data-awe2="${k}" value="${v}"${x}>`;
function bodenProps(r){const a=C.belagArt(C.bwd(r)[0]);if(a!=='platten'&&a!=='parkett')return'';const T='<p class="sub" style="margin-top:10px"><b>Einteilung Boden</b></p>';
 if(!gilt(r))return T+'<div class="btns"><button class="ib" data-awp2="neu">Einteilung festlegen …</button></div>';const b=r.bod,q=prod(b.p),B=boden(r),an=EV&&EV.art==='b';
 return T+`<p class="sub">${esc(text(r,'b'))}</p>`+C.row('Breite cm',zahl('b',cm(b.b)))+C.row('Länge cm',zahl('h',cm(b.h)))+C.row('Fuge mm',zahl('fu',b.fu==null?'':r4(b.fu*1000),' placeholder="offen"'))+C.row('Verlegung',wahl('vb',b.vb,Object.entries(VB)))+C.row('Drehen °',zahl('dr',r4(b.dr||0)))+
  (B?`<p class="sub">Randstreifen: ${B.ru?'längs '+cm(B.ru[0])+' und '+cm(B.ru[1])+' cm, ':''}quer ${cm(B.rv[0])} und ${cm(B.rv[1])} cm</p>`:'')+
  `<div class="btns"><button class="ib${an?' on':''}" data-awp2="zieh">Einteilung verschieben</button><button class="ib" data-awp2="d90">90° drehen</button><button class="ib rot" data-awp2="weg">Entfernen</button></div><label class="sub" style="display:flex;gap:6px;margin-top:6px"><input type="checkbox" data-awe2="druck" ${C.M.belDruck?'checked':''}> Einteilung auch auf Plänen 1:50 drucken</label>`}
function wandProps(X,v){const r=X.r,L=(r.pl||[]).map((q,i)=>({q,i})).filter(o=>C.nasszelle.wandIn(X,v,o.q));const T='<p class="sub" style="margin-top:10px"><b>Platten an dieser Wand</b></p>',an=EV&&EV.art==='w';
 return T+(r.plf&&r.plf.p?`<p class="sub">${esc(text(r,'w'))}</p>`:'')+(L.length?L.map(({q,i},n)=>`<div class="awrow"><b>${n+1}</b> von <input type="number" step="1" data-aww="${i}:x0" value="${cm(q.x0)}"> bis <input type="number" step="1" data-aww="${i}:x1" value="${cm(q.x1)}"> Höhe <input type="number" step="1" data-aww="${i}:z1" value="${cm(q.z1)}"> cm <button class="ib rot" data-awp2="pw:${i}" title="Plattenfläche entfernen">×</button></div>`).join('')+`<div class="btns"><button class="ib${an?' on':''}" data-awp2="ziehw">Einteilung verschieben</button><button class="ib" data-awp2="pn">+ Fläche</button></div>`:'<div class="btns"><button class="ib" data-awp2="pn">+ Plattenfläche</button></div>')}
H.propsAdd.push((el,id)=>{css();if(C.viewMode==='nz'){const N=nzX();return N?N.v==='G'?bodenProps(N.X.r):wandProps(N.X,N.v):''}return C.viewMode==='plan'&&el&&C.kindOf(id)==='room'?bodenProps(el):''});
const cur=()=>{const N=nzX();return N?N.X.r:raum(C.sel)};
$('#props').addEventListener('change',e=>{const t=e.target,d=t.dataset;if(!d.awe2&&!d.aww)return;const r=cur();if(!r)return;const n=parseFloat(t.value);
 if(d.aww){const [i,k]=d.aww.split(':'),q=r.pl[+i];if(!q||!isFinite(n))return;const v=Math.max(0,n/100),z={...q,[k]:r4(v)};if(z.x1-z.x0<.02||z.z1-z.z0<.02){C.say('Die Plattenfläche wäre leer.');C.renderProps();return}q[k]=z[k]}
 else{const b=r.bod,k=d.awe2;if(k==='druck'){if(t.checked)C.M.belDruck=1;else delete C.M.belDruck}else if(k==='vb'){b.vb=t.value;delete b.vbo}else if(k==='fu')b.fu=isFinite(n)&&n>=0?n/1000:null;else if(k==='dr')b.dr=isFinite(n)?r4(n):0;else if(n>0)b[k]=r4(n/100)}
 C.commit();C.renderPlan();C.renderProps()});
$('#props').addEventListener('click',e=>{const t=e.target.closest('[data-awp2]');if(!t)return;const a=t.dataset.awp2,r=cur();if(!r)return;
 if(a==='neu')return pruefen([],'',r.id);if(a==='zieh')return modus(r,'b');if(a==='ziehw')return modus(r,'w');
 if(a==='d90'){r.bod.w=r4(mod((r.bod.w||0)+90,180));r.bod.ax=r.bod.ay='l';r.bod.ox=r.bod.oy=0}else if(a==='weg'){delete r.bod;EV=null}else if(a.startsWith('pw:')){r.pl.splice(+a.slice(3),1);if(!r.pl.length)delete r.pl;EV=null}
 else if(a==='pn'){const N=nzX(),w=C.nasszelle.wandNr(N.X,N.v);if(!w)return;r.pl=r.pl||[];r.pl.push({w:w.w,x0:0,x1:r4(w.L),z0:0,z1:r4(Math.min(1.17,N.X.H))})}
 C.commit();C.renderPlan();C.renderProps()});

if(C.RB)C.RB.extra.push(()=>({tab:'Einfügen',group:'Apparate',icon:'<path d="M4 4h16v16H4zM4 12h16M12 4v8M8 12v8M16 12v8"/>',label:'Auswahlschein laden',title:'Auswahlschein für Platten oder Parkett laden (PDF, Excel, Text): Format und Verlegung gehen in die Räume, die Einteilung wird gezeichnet',run:oeffnen}));
H.commands.push(s=>/^(auswahlschein( laden)?|platteneinteilung|platten laden|parkett laden)$/.test(s)?(setTimeout(oeffnen,0),'Auswahlschein laden: Datei wählen oder Text einfügen.'):null);
C.auswahl={lesen,format,raeumeAus,pruefen,oeffnen,laden,boden,flaechen,text,fuge,gilt,rahmen,get D(){return D},get EV(){return EV}};
