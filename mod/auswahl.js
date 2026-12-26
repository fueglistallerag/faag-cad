// mod:auswahl – Auswahlschein des Platten- oder Parkettlieferanten laden (Christian 24.12.2026: «Die Platteneinteilung können wir von einem
// Plattenlieferant … reinladen, und dann werden die gerade auch so angepasst. Das gleiche auch beim Parkett vom Boden»).
// 1. Lesen: PDF mit Text, Excel, CSV, TXT oder eingefügter Text → Positionen mit Format, Stärke, Artikel, Raumtext, Boden/Wand, Verlegeart.
//    Geprüft an Scheinen von vier Lieferanten (Aufbau siehe tests/260). Preise und Kundendaten werden nicht gespeichert.
// 2. Zeigen: Was erkannt ist, steht vor dem Übernehmen da und lässt sich korrigieren. Mehrere Varianten für dieselbe Fläche: keine ist
//    vorgewählt. Steht kein Raum im Schein, ist keiner angekreuzt. Fehlt die Fuge, bleibt sie «offen».
// 3. Daten: M.bel=[{id,art,nr,name,b,h,d,lief}] Produkte (m), Raum r.bod={p,b,h,fu,vb,w,dr,ax,ox,ay,oy} Boden, r.pl/r.plf Wand (mod/mengen.js).
//    Platten, Parkett, Laminat, Vinyl, Linoleum, Teppich und fugenlose Beläge; Produkte ohne Raum bleiben in der Auswahl und gelten, sobald
//    der Belag im Plan steht (mod/belag.js). Bürostandard Wand (Christian 25.12.2026): raumhoch, 30/60 quer; Höhe je Projekt, Bad, Wand
//    und in der Ansicht ziehen. r.plA={m,z} = Flächen folgen dem Raum, bis eine von Hand geändert wird; r.pl[].f = eigene Platte (Mosaik, Sujet).
// 4. Einteilung am Boden: im Grundriss 1:20 immer, 1:50 nur mit M.belDruck oder beim Verschieben (Baustellenpläne
//    zeigen sie nicht). Laufrichtung der Dielen: mod/verlege.js. Verschieben mit der Maus, Fang ganze Platte / Fuge / Platte in der Mitte.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const DEG=Math.PI/180,dot=(a,b)=>a[0]*b[0]+a[1]*b[1],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=a=>Math.hypot(a[0],a[1]);
const mod=(a,n)=>((a%n)+n)%n,r4=v=>Math.round(v*1e4)/1e4,cm=v=>String(Math.round(v*1000)/10);
const VB={kreuz:'Kreuzfugen',halb:'Halbverband',drittel:'Drittelverband',schiff:'Schiffsboden',fisch:'Fischgrät (nicht gezeichnet)'};
const ARTN={platten:'Platten',parkett:'Parkett',laminat:'Laminat',vinyl:'Vinyl',linoleum:'Linoleum',teppich:'Teppich',fugenlos:'Fugenloser Belag'};
const FREI=new Set(['vinyl','linoleum','teppich','fugenlos']),DIELE=new Set(['parkett','laminat','vinyl']);// ohne Format möglich; Dielen mit Laufrichtung
const RUTSCH=['R9','R10','R11','R12','R13'];
const FUGENLOS=/fugenlos|naturofl|naturofin|mi[ck]rozement|mi[ck]rotopping|kunstharz|epox|giessharz|steinteppich/i;
// Belagsart aus dem Text im Raumstempel oder im Schein
export function artVon(t){t=String(t||'');return FUGENLOS.test(t)?'fugenlos':/kerami|feinstein|fstz|fliese|mosaik/i.test(t)?'platten':/laminat/i.test(t)?'laminat':/vinyl|designbelag|pvc|kautschuk/i.test(t)?'vinyl':/linol/i.test(t)?'linoleum':/teppich|nadelfilz/i.test(t)?'teppich':/parkett|holz|dielen|kork/i.test(t)?'parkett':/platt|stein|klinker|terrazzo/i.test(t)?'platten':''}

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
const FREIA=/^\W*(\d[\w.\/-]*\s+){0,2}(linoleum|teppich|spannteppich|nadelfilz|fugenlos|naturofl|naturofin|mi[ck]rozement|steinteppich|kautschuk)/i,FREIW=/\b(linoleum|teppich|spannteppich|nadelfilz|fugenlos\w*|naturofl\w*|naturofin\w*|mi[ck]rozement|steinteppich|kautschuk)/i;
const VBT=t=>/fischgr[äa]t/i.test(t)?'fisch':/schiffsboden|wilde[rnm]? verband|unregelm[äa]ssige/i.test(t)?'schiff':/halb(er )?\s*-?verband|1\/2[\s-]*verband/i.test(t)?'halb':/drittel\s*-?verband|1\/3[\s-]*verband/i.test(t)?'drittel':/kreuzfug/i.test(t)?'kreuz':'';
export function lesen(Z){Z=Z.map(z=>String(z).replace(/\s+/g,' ').trim()).filter(Boolean);const all=Z.join('\n'),lief=(LIEF.find(l=>l[0].test(all))||[])[1]||'',vbAll=(/verlege-?bild:?\s*(.+)/i.exec(all)||[])[1]||'';
 // Boden/Wand ohne Klammern: bei HUG steht es nach dem Artikel, sonst als Titel davor
 const nach=/HUG/.test(lief),P=[];let vor=[];let K={raum:'',fl:'',va:'',frisch:true},cur=null,seit=9;
 const neu=()=>{const p={nr:'',t:[],kon:{...K},f:null};P.push(p);K.frisch=false;return p};
 for(const z of Z){const f=format(z),a=RART.exec(z),kl=/^\((.+)\)$/.exec(z);seit++;
  if(a&&!RAUS.test(z)&&(!f||!cur||cur.f||cur.nr)){cur=neu();cur.nr=a[1];cur.t.push(z.slice(a.index+a[0].length));if(f)cur.f=f;seit=0;continue}
  if(f){if(!cur||seit>6||cur.frei){cur=neu();cur.t=vor.slice(-4).filter(t=>HOLZ.test(t)).map(t=>t.replace(/^.*?(?=parkettgalerie|\beiche|\besche|landhaus)/i,''))}else if(cur.f){const v=cur;cur=neu();cur.nr=v.nr;cur.t=v.t0.slice();cur.kon=v.kon}
   cur.t0=cur.t.slice();vor=[];cur.f=f;cur.t.push(z);seit=0;continue}
  if(/^sockel(leisten?)?:?$/i.test(z)){cur=null;continue}
  // Linoleum, Teppich, fugenlose Beläge haben kein Format
  if(FREIW.test(z)&&!RAUS.test(z)&&z.length<120&&!/:$|optik|geeignet|reinig|sockel|leiste/i.test(z)&&!(cur&&(cur.f||cur.frei)&&seit<4&&!FREIA.test(z))){if(!cur||cur.f||cur.frei||seit>3)cur=neu();cur.frei=true;cur.t.push(z);seit=0;continue}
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
 return P.filter(p=>p.f||p.frei||FREIW.test(p.t.join(' '))).map((p,i)=>{p.f=p.f||{b:0,h:0,d:0,s:'\u0000'};let t=p.t.join(' ').replace(/\s+/g,' ');const kon=[p.kon.raum,p.kon.fl].filter(Boolean).join('\n'),al=t+' '+kon,st=/st[äa]rke:?\s*(\d+(?:[.,]\d+)?)\s*mm/i.exec(t);
  const art=/sockel/i.test(al)?'sockel':/feinstein|fstz|keram|mosaik/i.test(t)?'platten':/laminat/i.test(t)?'laminat':/vinyl/i.test(t)?'vinyl':FREIW.test(t)&&!/optik/i.test(t)?artVon(t):(lief==='Parkettgalerie'||/parkett|landhausdiele|schiffsboden|massivholz|\b(eiche|esche|buche|nussbaum|lärche)\b/i.test(t)&&!/optik/i.test(t))?'parkett':'platten';
  const d=p.f.d||(st?parseFloat(st[1].replace(',','.'))/1000:0),aussen=!(d>0&&d<.015)&&/aussenplatt|gartenplatt|terrasse|balkon|splitt|stelzlager/i.test(al);
  const fl=p.kon.fl||'',q=fl||p.kon.raum,wand=/wand|wände/i.test(q),boden=/b[oö]den/i.test(q);
  const vb=VBT(t)||(DIELE.has(art)?VBT(vbAll):''),fu=/fugen?(?:breite)?:?\s*(?:[a-zäöü]+\s+)?(\d+(?:[.,]\d+)?)\s*mm/i.exec(t);
  const tr=t.replace(/\bR9 ?- ?R13.*$/,''),rg=/\bR ?(9|1[0-3])\b/.exec(tr),abc=/\bR ?(?:9|1[0-3])(?: ?\/ ?| )([ABC](?: ?\+ ?[ABC])*)(?![\wäöü])/.exec(tr)||/\b([ABC]) ?\/ ?R ?(?:9|1[0-3])\b/.exec(tr);
  const fuf=/fugenfarbe:?\s*([a-zäöü][a-zäöü -]*[a-zäöü])/i.exec(t)||/\bfugen?\s*(?:\d+(?:[.,]\d+)?\s*mm\s*,?\s*)?([a-zäöü-]*(?:grau|weiss|beige|anthrazit|schwarz|braun|sand))\b/i.exec(t);
  const name=t.replace(p.f.s,' ').replace(/st[äa]rke:?\s*\d+(?:[.,]\d+)?\s*mm/i,'').replace(/(ca\. ?)?\d+[.,]\d{2,3}\s*(m2|st)?\s*\/?\s*(m2|st)?/gi,' ').replace(/\b(m2|chf)\b/gi,' ').replace(/,?\s*\bfugen?(farbe|breite)?\b:?\s.*$/i,'').replace(/,?\s*\b(nicht )?rekt(ifiziert\b|\.)/gi,' ').replace(/frost(sicher|:).*$/i,'').replace(/\b1 ?(pk|pa|m2)\b.*$/i,'').replace(/\br\d+\b.*$/i,'').replace(/\b[A-Z]\d{1,2} ?[a-d]?\b/g,' ').replace(/\bNS ca\b.*?(mm|$)/i,' ').replace(/aktuell.*?lager/i,' ').replace(/\bX{3,}\b/g,' ').replace(/\(\s*\)/g,' ').replace(/\s+,/g,',').replace(/,(\s*,)+/g,',').replace(/\s+/g,' ').replace(/^[\s,/]+|[\s,/]+$/g,'').slice(0,90);
  return{i,nr:p.nr.replace(/[oO]/g,'0'),name,b:p.f.b,h:p.f.h,d:r4(d),art,aussen,wand:wand&&art==='platten',boden:boden||((!wand||art!=='platten')&&art!=='sockel'),flO:!wand&&!boden,vb,fu:fu?parseFloat(fu[1].replace(',','.'))/1000:null,
   liegend:/liegend/i.test(t),stehend:/stehend/i.test(t),rek:/nicht rekt/i.test(t)?false:/\brekt(\.|ifiz)/i.test(t)?true:null,rg:rg?'R'+rg[1]:'',abc:abc?abc[1].replace(/ /g,''):'',fuf:fuf?fuf[1].trim():'',akz:art==='platten'&&/mosaik|dekor|sujet|grafik/i.test(t),raum:p.kon.raum.replace(/\n/g,' '),rt:p.kon.raum,va:p.kon.va,lief}})}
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
.awrow{display:flex;gap:5px;align-items:center;font-size:12px;margin:3px 0}.awrow input[type=number]{width:62px}.awrow select{flex:1;min-width:0}.awrow label{display:inline-flex;gap:3px;align-items:center;white-space:nowrap}.awfl{border:1px solid #e1e6ec;border-radius:7px;padding:3px 6px;margin:5px 0}.awfl.an{border-color:#0a84ff;background:#f1f7ff}#awd .awf input.kurz{width:110px}#awd .awk2{display:flex;gap:8px;align-items:baseline}#awd .awk2 b{white-space:nowrap}#awd .awk2 span{color:#667;font-size:12px;flex:1}
</style>`)}
function zeig(h){css();if(!box){box=document.createElement('div');box.id='awd';document.body.appendChild(box);box.addEventListener('click',klick);box.addEventListener('change',aendern);box.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')zu()});
  const an=(e,v)=>{e.preventDefault();const z=box.querySelector('.apdrop');if(z)z.classList.toggle('on',v)};box.addEventListener('dragover',e=>an(e,true));box.addEventListener('dragleave',e=>an(e,false));box.addEventListener('drop',e=>{an(e,false);const f=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(f.length)laden(f)})}
 box.innerHTML=`<div role="dialog" aria-label="Auswahlschein laden">${h}</div>`;box.style.display='flex'}
const zu=()=>{if(box)box.style.display='none';D=null};
function oeffnen(){D=null;zeig(`<h3>Auswahlschein laden</h3><p class="sub">Auswahlschein für Platten, Parkett, Laminat, Linoleum, Teppich oder fugenlose Beläge. Gelesen werden Format, Stärke, Artikel, Räume, Verlegeart, rektifiziert, Rutschfestigkeit und Fuge. Danach zeigt das CAD, was es erkannt hat, und du korrigierst vor dem Übernehmen.</p>
 <div class="apdrop">Auswahlschein hierher ziehen</div><div class="btns"><button class="ib go" data-aw="datei">Datei wählen …</button><button class="ib" data-aw="hand">Ohne Schein eintippen</button><span class="sub">PDF, Excel, CSV, Text</span></div>
 <p style="margin:12px 0 4px">oder Text einfügen:</p><textarea data-awtxt></textarea><div class="btns"><button class="ib" data-aw="text">Text lesen</button><button class="ib" data-aw="zu">Abbrechen</button></div>${projektListe()}`)}
async function laden(F){zeig(`<h3>Auswahlschein laden</h3><p>Lese ${F.map(f=>'«'+esc(f.name)+'»').join(', ')} …</p>`);const L=[],leer=[];
 try{for(const f of F){const z=await dateiLesen(f);if(z.join('').replace(/\s/g,'').length<20)leer.push(f.name);else L.push(...lesen(z))}}catch(e){console.warn('auswahl',e);return pruefen([],'Datei konnte nicht gelesen werden: '+(e&&e.message||e))}
 pruefen(L,leer.length?`«${leer.join('», «')}» ist ein Scan ohne lesbaren Text. Die Angaben bitte unten eintippen.`:L.length?'':'Kein Belag gefunden. Die Angaben bitte unten eintippen.')}
const leerPos=()=>({nr:'',name:'',b:0,h:0,d:0,art:'platten',boden:true,wand:false,vb:'',fu:null,rek:null,rg:'',abc:'',fuf:'',akz:false,rt:'',raum:'',va:'',lief:'',hand:true});
const M_=()=>C.M.bel||(C.M.bel=[]);
// Räume, in denen der Belag schon im Plan steht (Stempel) und noch kein Produkt hat
const steht=(art,wand)=>C.M.rooms.filter(r=>!r.ab&&!freiR(r)&&(wand?nass(r)&&artVon(C.bwd(r)[1])===art&&!(r.plf&&r.plf.p):artVon(C.bwd(r)[0])===art&&!gilt(r))).map(r=>r.id);
const benutzt=q=>({b:C.M.rooms.filter(r=>r.bod&&r.bod.p===q.id&&gilt(r)),w:C.M.rooms.filter(r=>r.plf&&r.plf.p===q.id&&r.pl||(r.pl||[]).some(x=>x.f&&x.f.p===q.id))});
const masse=q=>q.b&&q.h?cm(Math.min(q.b,q.h))+' / '+cm(Math.max(q.b,q.h))+' cm':ARTN[q.art];
function projektListe(){const L=C.M.bel||[];if(!L.length)return'';return`<p style="margin:12px 0 4px"><b>Beläge in diesem Projekt</b></p>`+L.map(q=>{const u=benutzt(q);return`<div class="awp awk2"><b>${esc(masse(q))}</b><span>${esc([q.b?ARTN[q.art]:'',q.name,eigen(q),u.b.length&&'Boden: '+u.b.map(r=>r.name).join(', '),u.w.length&&'Wand: '+u.w.map(r=>r.name).join(', '),!u.b.length&&!u.w.length&&'noch in keinem Raum'].filter(Boolean).join(' · '))}</span><button class="ib" data-aw="q:${q.id}">Ändern</button><button class="ib rot" data-aw="x:${q.id}" title="Aus dem Projekt entfernen">×</button></div>`}).join('')}
// Eigenschaften für Text und Devis: nur was bekannt ist
export const eigen=q=>[q.rek===true?'rektifiziert':q.rek===false?'nicht rektifiziert':'',[q.rg,q.abc].filter(Boolean).join(' '),q.fuf?'Fuge '+q.fuf:''].filter(Boolean).join(', ');
function bearbeiten(id){const q=M_().find(x=>x.id===id);if(!q)return;const u=benutzt(q);D={I:[{...leerPos(),...q,ex:id,on:true,vb:q.vb||'',fu:q.fu===undefined?null:q.fu,lage:q.lage||'l',rb:new Set(u.b.map(r=>r.id)),rw:new Set(C.M.rooms.filter(r=>r.plf&&r.plf.p===id).map(r=>r.id))}],meld:'',sockel:0,...basis()};malen()}
const basis=()=>{const b=C.M.belH||{};return{wm:b.m||'hoch',wz:b.z||2.1}};
function pruefen(L,meld,raum){const I=L.filter(p=>p.art!=='sockel').map(p=>({...p,rb:new Set(p.boden?raeumeAus(p,false):[]),rw:new Set(p.wand?raeumeAus(p,true):[])}));
 // Vorwahl nur, wenn für eine Fläche genau ein Produkt in Frage kommt
 const key=(p,k)=>[...(k?p.rw:p.rb)].map(r=>r+k);for(const p of I){const m=[...key(p,0),...key(p,1)];p.on=!!m.length&&!p.va&&!I.some(q=>q!==p&&[...key(q,0),...key(q,1)].some(x=>m.includes(x)))}
 if(!I.length){const p=leerPos();p.on=true;p.rb=new Set(raum?[raum]:[]);p.rw=new Set();I.push(p)}
 for(const p of I){p.lage=p.stehend?'s':'l'}// Bürostandard quer
 D={I,meld,sockel:L.filter(p=>p.art==='sockel').length,...basis()};malen()}
function malen(){const M=C.M,sc=box&&box.firstChild?box.firstChild.scrollTop:0,rl=(p,i,k)=>{const S=k==='rw'?p.rw:p.rb;return`<div class="awr" data-awrl="${i}:${k}"><b>${k==='rw'?'Wände':'Boden'}:</b>${M.levels.map(l=>{const R=M.rooms.filter(r=>r.lv===l.id&&!r.ab&&(k==='rb'||nass(r)||S.has(r.id)));return R.length?`<i>${esc(l.id)}</i>`+R.map(r=>`<label><input type="checkbox" data-awx="${i}:${k}:${esc(r.id)}" ${S.has(r.id)?'checked':''}>${esc(r.name)}${R.filter(q=>q.name===r.name).length>1?' <small>'+C.fm(Math.abs(C.polyArea(r.poly)))+' m²</small>':''}</label>`).join(''):''}).join('')||'<span class="sub">keine Räume gezeichnet</span>'}</div>`};
 const vars=D.I.length>1&&!D.I.some(p=>p.on);
 zeig(`<h3>Auswahlschein: erkannt</h3>${D.meld?`<p class="warn">${esc(D.meld)}</p>`:''}<p class="sub">${vars?'Mehrere Varianten für dieselbe Fläche oder keine Räume im Schein: bitte ankreuzen, was gewählt ist.':'Ankreuzen, was gilt, und wo nötig korrigieren. Pro Raum und Fläche ein Belag.'}${D.sockel?' Sockelleisten im Schein werden nicht gezeichnet.':''}</p>
 ${D.I.map((p,i)=>`<div class="awp${p.on?'':' aus'}" data-awp="${i}"><label class="awk"><input type="checkbox" data-awo="${i}" ${p.on?'checked':''}><b>${p.b?cm(p.b)+' / '+cm(p.h)+' cm':FREI.has(p.art)?ARTN[p.art]:'Format eintippen'}</b><span>${esc([p.b||!FREI.has(p.art)?ARTN[p.art]:'',p.name,eigen(p),p.nr,p.va,p.raum&&'Schein: '+p.raum,p.aussen&&'Aussenplatte'].filter(Boolean).join(' · '))}</span></label>
  <div class="awf"><label>Art<select data-awi="${i}:art">${Object.entries(ARTN).map(([k,n])=>`<option value="${k}" ${p.art===k?'selected':''}>${n}</option>`).join('')}</select></label><label>Bezeichnung<input type="text" data-awi="${i}:name" value="${esc(p.name)}"></label>
  <label>Breite cm<input type="number" step="0.1" min="0" data-awi="${i}:b" value="${p.b?cm(p.b):''}"></label><label>Länge cm<input type="number" step="0.1" min="0" data-awi="${i}:h" value="${p.h?cm(p.h):''}"></label>${p.b?`<label>Verlegung<select data-awi="${i}:vb"><option value="">${DIELE.has(p.art)?'offen (Schiffsboden)':'offen (Kreuzfugen)'}</option>${Object.entries(VB).map(([k,n])=>`<option value="${k}" ${p.vb===k?'selected':''}>${n}</option>`).join('')}</select></label>`:''}
  ${p.art==='platten'?`<label>Rektifiziert<select data-awi="${i}:rek">${[['','offen'],['1','ja'],['0','nein']].map(([k,n])=>`<option value="${k}" ${(p.rek===true?'1':p.rek===false?'0':'')===k?'selected':''}>${n}</option>`).join('')}</select></label><label>Fuge mm<input type="number" step="0.5" min="0" data-awi="${i}:fu" value="${p.fu==null?'':r4(p.fu*1000)}" placeholder="offen"></label><label>Fugenfarbe<input type="text" class="kurz" data-awi="${i}:fuf" value="${esc(p.fuf)}" placeholder="offen"></label>`:''}
  ${p.art==='parkett'||p.art==='laminat'?'':`<label>Rutschfestigkeit<select data-awi="${i}:rg"><option value="">offen</option>${RUTSCH.map(k=>`<option ${p.rg===k?'selected':''}>${k}</option>`).join('')}</select></label><label>barfuss<select data-awi="${i}:abc"><option value="">offen</option>${['A','B','C','A+B','A+B+C'].map(k=>`<option ${p.abc===k?'selected':''}>${k}</option>`).join('')}</select></label>`}
  ${p.vor?`<p class="sub" style="flex-basis:100%;margin:0">Räume vorgeschlagen, weil dort im Plan «${esc(ARTN[p.art])}» steht.</p>`:''}${rl(p,i,'rb')}${p.art==='platten'&&!p.aussen?`<label style="flex-basis:100%"><input type="checkbox" data-awi="${i}:akz" ${p.akz?'checked':''}>Nur für einzelne Flächen an der Wand (Mosaik, Platte mit Sujet). Du zeichnest sie im Nasszellenplan auf die Wand.</label>`+(p.akz?'':rl(p,i,'rw'))+((p.rw.size||p.akz)&&p.b!==p.h?`<label>Platten an der Wand<select data-awi="${i}:lage"><option value="l" ${p.lage==='l'?'selected':''}>quer</option><option value="s" ${p.lage==='s'?'selected':''}>hoch</option></select></label>`:''):''}${!p.rb.size&&!p.rw.size&&!p.akz?`<p class="sub" style="flex-basis:100%;margin:0">Ohne Raum bleibt der Belag im Projekt und gilt, sobald du im Plan «${esc(ARTN[p.art])}» schreibst.</p>`:''}</div></div>`).join('')}
 <div class="btns"><button class="ib" data-aw="dazu">+ Belag von Hand</button></div>
 ${D.I.some(p=>p.on&&p.art==='platten'&&p.rw.size&&!p.akz)?`<div class="awp"><b>Plattenhöhe an den Wänden (Basis für das Projekt)</b><div class="awf" style="margin-left:0"><select data-awm="wm"><option value="hoch" ${D.wm==='hoch'?'selected':''}>alle Wände raumhoch</option><option value="bis" ${D.wm==='bis'?'selected':''}>alle Wände bis</option><option value="bad" ${D.wm==='bad'?'selected':''}>Dusche und Wanne raumhoch, hinter WC und Waschtisch bis</option></select>${D.wm==='hoch'?'':`<label><input type="number" step="0.01" min="0.1" data-awm="wz" value="${D.wz}"> m</label>`}<span class="sub">Je Bad und je Wand änderst du die Höhe in der Wandansicht des Nasszellenplans. Was du dort von Hand gesetzt hast, bleibt.</span></div></div>`:''}
 <p class="warn" data-awe hidden></p><div class="btns"><button class="ib go" data-aw="ok">Übernehmen</button><button class="ib" data-aw="neu">Anderer Schein</button><button class="ib" data-aw="zu">Abbrechen</button></div>`);box.firstChild.scrollTop=sc}
function aendern(e){const t=e.target,d=t.dataset;if(!D)return;
 if(d.awo!==undefined){const p=D.I[+d.awo];p.on=t.checked;
  // Schein ohne Räume: dort vorschlagen, wo der Belag im Plan schon steht und kein anderer angekreuzter Belag gewählt ist
  if(p.on&&!p.rb.size&&!p.rw.size&&!p.aussen&&!p.akz){const frei=(L,k)=>L.filter(id=>!D.I.some(q=>q!==p&&q.on&&q[k].has(id)));if(p.boden)p.rb=new Set(frei(steht(p.art,false),'rb'));if(p.wand)p.rw=new Set(frei(steht(p.art,true),'rw'));p.vor=p.rb.size+p.rw.size}}
 else if(d.awx){const [i,k,...r]=d.awx.split(':');D.I[+i][k][t.checked?'add':'delete'](r.join(':'));D.I[+i].on=true}
 else if(d.awm)D[d.awm]=d.awm==='wz'?Math.max(.1,parseFloat(t.value)||2.1):t.value;
 else if(d.awi){const [i,k]=d.awi.split(':'),p=D.I[+i],n=parseFloat(t.value);if(k==='b'||k==='h')p[k]=n>0?r4(n/100):0;else if(k==='fu')p.fu=isFinite(n)&&n>=0?n/1000:null;else if(k==='rek')p.rek=t.value===''?null:t.value==='1';else if(k==='akz'){p.akz=t.checked;if(p.akz)p.rw.clear()}else p[k]=t.value.trim();if(k==='art'&&p.art!=='platten')p.rw.clear()}
 else return;malen()}
function waehlen(){const i=document.createElement('input');i.type='file';i.accept='.pdf,.xlsx,.xls,.csv,.tsv,.txt';i.multiple=true;i.id='awfile';i.style.display='none';document.body.appendChild(i);i.onchange=()=>{const F=[...i.files];i.remove();if(F.length)laden(F)};i.click()}
function klick(e){const b=e.target.closest('[data-aw]');if(!b)return;const a=b.dataset.aw;
 if(a==='zu')zu();else if(a==='neu')oeffnen();else if(a==='datei')waehlen();else if(a==='hand')pruefen([],'');else if(a==='text')pruefen(lesen(box.querySelector('[data-awtxt]').value.split(/\r?\n/)),'');
 else if(a==='dazu'){D.I.push({...leerPos(),on:true,lage:'s',rb:new Set(),rw:new Set()});malen()}else if(a==='ok')uebernehmen();else if(a.startsWith('q:'))bearbeiten(a.slice(2));
 else if(a.startsWith('x:')){entfernen(a.slice(2));oeffnen()}else if(a.startsWith('w:')){const F=FRAGE;FRAGE=null;zu();if(F&&a!=='w:')F.f(a.slice(2))}}
let FRAGE=null;
// Mehrere Beläge derselben Art geladen: kurz fragen statt raten
export function fragen(titel,L,f){FRAGE={f};zeig(`<h3>${esc(titel)}</h3><p class="sub">Im Projekt sind mehrere passende Beläge. Welcher gilt hier?</p>${L.map(q=>`<div class="btns"><button class="ib" data-aw="w:${esc(q.id)}" style="text-align:left"><b>${esc(masse(q))}</b> ${esc([q.name,eigen(q)].filter(Boolean).join(', '))}</button></div>`).join('')}<div class="btns"><button class="ib" data-aw="w:">Noch offen lassen</button></div>`)}
function entfernen(id){for(const r of C.M.rooms){if(r.bod&&r.bod.p===id)delete r.bod;if(r.plf&&r.plf.p===id){delete r.plf.p;delete r.plf.vbo}if(r.pl){for(const q of r.pl)if(q.f&&q.f.p===id)delete q.f.p}}C.M.bel=M_().filter(q=>q.id!==id);C.commit()}
// Produkt in einen Raum: Boden bzw. Wand. Verschobene Einteilung bleibt, Masse und Verlegung kommen vom Produkt
export function bodenSetzen(r,q){const alt=r.bod||{},D1=DIELE.has(q.art);r.bod={p:q.id,b:q.b||0,h:q.h||0,fu:q.fu==null?null:q.fu,vb:q.vb||(D1?'schiff':'kreuz'),w:alt.w!==undefined?alt.w:richtung(r),dr:alt.dr||0,ax:alt.ax||'l',ox:alt.ox||0,ay:alt.ay||'l',oy:alt.oy||0};if(!q.vb)r.bod.vbo=1;
 if(artVon(C.bwd(r)[0])!==q.art){r.fb=ARTN[q.art];r.belag=q.art==='platten'?'Platten':q.art==='parkett'||q.art==='laminat'?'Parkett':'Hart'}}
const wandF=q=>{const b=Math.min(q.b,q.h),h=Math.max(q.b,q.h),hoch=q.lage==='s',f={fb:hoch?b:h,fh:hoch?h:b,fu:q.fu||0,p:q.id,vb:q.vb==='halb'||q.vb==='drittel'?q.vb:'kreuz'};if(q.fu==null)f.fuo=1;if(!q.vb)f.vbo=1;return f};
export function wandSetzen(r,q){const {sx,sz}=r.plf||{};r.plf={sx:sx||'a',sz:sz||'u',...wandF(q)};if(artVon(C.bwd(r)[1])!=='platten')r.fw='Platten';if(!haupt(r).length){const b=basis();r.plA={m:b.wm,z:b.wz};folgen(r)}}
// Bürostandard ohne Produkt: raumhoch bzw. Basis des Projekts, 30/60 quer
export function standard(r){const L=wandProdukte();if(L.length===1)return wandSetzen(r,L[0]);if(!r.plf)r.plf={fb:.6,fh:.3,fu:0,fuo:1,sx:'a',sz:'u',vb:'kreuz',vbo:1};if(!haupt(r).length){const b=basis();r.plA={m:b.wm,z:b.wz};folgen(r)}}
// Bürostandard Boden ohne Produkt: 60/60, Kreuzfugen (597 31Z, 617 WG3-036/037); Beginn so, dass am Rand keine schmalen Streifen bleiben
export function bodenStandard(r){if(r.bod||artVon(C.bwd(r)[0])!=='platten')return;const L=bodenProdukte('platten');if(L.length===1)bodenSetzen(r,L[0]);else r.bod={b:.6,h:.6,fu:null,vb:'kreuz',vbo:1,w:richtung(r),dr:0,ax:'l',ox:0,ay:'l',oy:0};const b=r.bod;if(!(b.b>0&&b.h>0)||b.vb!=='kreuz')return;
 for(const [a,o,k,p] of [['ax','ox','ru',b.h],['ay','oy','rv',b.b]]){let best=null;for(const [an,ve] of [['l',0],['m',0],['m',r4(p/2)]]){b[a]=an;b[o]=ve;const B=boden(r);if(!B)return;const g=Math.min(...B[k]);if(!best||g>best.g+.01)best={g,an,ve}}b[a]=best.an;b[o]=best.ve}}
export const bodenProdukte=a=>(C.M.bel||[]).filter(q=>q.art===a&&!q.akz&&!(q.wo==='w')),wandProdukte=()=>(C.M.bel||[]).filter(q=>q.art==='platten'&&!q.akz&&q.wo!=='b'&&q.b>0&&q.h>0);
const haupt=r=>(r.pl||[]).filter(q=>!q.f);
// Flächen nach Basis führen dem Raum nach (Wand verschoben, Vorwand, Raumhöhe); eigene Flächen (Mosaik, Sujet) bleiben obenauf
function folgen(r){const a=r.plA;if(a){const extra=(r.pl||[]).filter(q=>q.f),t={id:r.id,lv:r.lv,poly:r.poly};flaechen(t,a.m,a.z);const alt=(r.pl||[]).filter(q=>!q.f);for(const q of t.pl||[]){const v=alt.find(x=>x.w===q.w&&Math.abs(x.x0-q.x0)<.01);if(v)for(const k of ['ox','oz'])if(v[k])q[k]=v[k]}const n=[...(t.pl||[]),...extra];if(JSON.stringify(n)!==JSON.stringify(r.pl||[])){if(n.length)r.pl=n;else delete r.pl}}
 if((r.pl||[]).some(q=>q.rh||q.gb)&&(!a||r.pl.some(q=>q.f))){const W=C.abwWalls({room:r.id});if(W)for(const q of r.pl){const w=W.ws[q.w];if(!w)continue;if(q.rh)q.z1=r4(W.H);if(q.gb)q.x1=r4(w.L)}}}
C.HOOKS.vorCommit=C.HOOKS.vorCommit||[];C.HOOKS.vorCommit.push(()=>{for(const r of C.M.rooms||[])if(r.pl||r.plA)try{folgen(r)}catch(e){console.warn('platten',e)}});
function uebernehmen(){const L=D.I.filter(p=>p.on),err=t=>{const q=box.querySelector('[data-awe]');q.textContent=t;q.hidden=false;q.scrollIntoView({block:'nearest'})},N=id=>{const r=C.M.rooms.find(q=>q.id===id);return r?r.name:id};
 if(!L.length)return err('Zuerst einen Belag ankreuzen.');
 const da={};for(const p of L){if(!(p.b>0&&p.h>0)&&!FREI.has(p.art))return err('Breite und Länge fehlen bei «'+(p.name||'Belag von Hand')+'».');for(const [S,k] of [[p.rb,'Boden'],[p.akz?new Set():p.rw,'Wände']])for(const r of S){if(da[r+k])return err(N(r)+', '+k+': zwei Beläge angekreuzt. Bitte einen wählen. Für einzelne Flächen an der Wand gibt es das Häkchen beim Belag.');da[r+k]=1}}
 const M=C.M;M_();let nb=0,nw=0,frei=0;const ohne=[];
 if(D.wm!==basis().wm||D.wz!==basis().wz){M.belH={m:D.wm,z:D.wz};for(const r of M.rooms)if(r.plA)r.plA={m:D.wm,z:D.wz}}
 for(const p of L){const mit=p.b>0&&p.h>0,b=mit?Math.min(p.b,p.h):0,h=mit?Math.max(p.b,p.h):0;let q=p.ex?M.bel.find(x=>x.id===p.ex):M.bel.find(x=>x.art===p.art&&x.nr===p.nr&&x.name===p.name&&x.b===b&&x.h===h);const vor=q&&{...q};
  if(!q){let n=1;while(M.bel.some(x=>x.id==='B'+n))n++;q={id:'B'+n};M.bel.push(q)}
  Object.assign(q,{art:p.art,nr:p.nr,name:p.name,b,h,d:p.d||0,lief:p.lief||''});const opt={fu:p.fu,vb:p.vb,rek:p.rek,rg:p.rg,abc:p.abc,fuf:p.fuf,akz:p.akz?1:'',lage:p.lage==='s'?'s':'',wo:p.wand&&!p.boden&&!p.rb.size?'w':p.boden&&!p.wand&&!p.rw.size&&!p.hand&&!p.flO?'b':''};for(const [k,v] of Object.entries(opt))if(v===null||v===undefined||v==='')delete q[k];else q[k]=v;
  if(p.ex)for(const r of M.rooms){if(r.bod&&r.bod.p===q.id&&!p.rb.has(r.id))delete r.bod;if(r.plf&&r.plf.p===q.id&&!p.rw.has(r.id)){delete r.plf;const e=(r.pl||[]).filter(x=>x.f);delete r.plA;if(e.length)r.pl=e;else delete r.pl}for(const x of r.pl||[])if(x.f&&x.f.p===q.id)x.f=wandF(q)}
  for(const id of p.rb){const r=M.rooms.find(x=>x.id===id);if(!r)continue;const a=vor&&r.bod&&r.bod.p===q.id?r.bod:null;bodenSetzen(r,q);
   if(a){if(a.fu!==(vor.fu==null?null:vor.fu))r.bod.fu=a.fu;if(!a.vbo&&a.vb!==vor.vb){r.bod.vb=a.vb;delete r.bod.vbo}}nb++}// im Raum von Hand geänderte Fuge und Verlegung bleiben
  if(!p.akz)for(const id of p.rw){const r=M.rooms.find(x=>x.id===id);if(!r)continue;wandSetzen(r,q);if(haupt(r).length)nw++;else ohne.push(r.name)}
  if(!p.rb.size&&!p.rw.size)frei++}
 zu();const erst=L.flatMap(p=>[...p.rb,...p.rw])[0],r=M.rooms.find(x=>x.id===erst);C.commit();
 if(C.viewMode==='plan'&&r){if(M.cur!==r.lv)C.setLevel(r.lv);C.sel=r.id;C.refresh()}else C.renderProps();
 C.say([nb&&(nb===1?'1 Boden':nb+' Böden')+' zugeordnet',nw&&'Wände in '+(nw===1?'1 Raum':nw+' Räumen')+' eingeteilt',frei&&(frei===1?'1 Belag':frei+' Beläge')+' ohne Raum im Projekt',ohne.length&&'keine Plattenflächen in '+ohne.join(', ')+' (dort steht kein Apparat an der Wand)'].filter(Boolean).join(', ')+'.'+(nb?' Raum anklicken › «Einteilung verschieben».':''))}

/* ---------- Plattenflächen aus den Apparaten (Muster 617, WG3 036/037) ---------- */
export function flaechen(r,art,z){const W=C.abwWalls({room:r.id});if(!W)return;const Hh=r4(W.H),out=[];let P=r.poly.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length,ord=[0];for(let i=n-1;i>0;i--)ord.push(i);
 const S=(C.M.symb||[]).filter(e=>e.lv===r.lv&&e.p&&!e.ab&&C.inPoly(e.p,r.poly)).map(e=>({a:C.raumname.art(e),B:C.SYMB.geoS(e).box,m:C.SYMB.symXf(e)}));
 W.ws.forEach((w,j)=>{const L=r4(w.L);if(L<.02)return;if(art!=='bad'){out.push({w:j,x0:0,x1:L,z0:0,z1:art==='hoch'?Hh:Math.min(z,Hh),gb:1,...(art==='hoch'||z>=Hh?{rh:1}:{})});return}
  const i=ord[j],A=P[i],B=P[(i+1)%n],u=[(A[0]-B[0])/w.L,(A[1]-B[1])/w.L],aus=[-u[1],u[0]],iv=[];let tief=0;// aus = vom Raum weg
  for(const s of S){const X=s.B.map(q=>dot(sub(q,B),u)),Y=s.B.map(q=>-dot(sub(q,B),aus)),x0=Math.max(0,Math.min(...X)),x1=Math.min(L,Math.max(...X)),ab=Math.min(...Y);if(x1-x0<.15)continue;
   if((s.a==='du'||s.a==='wa')&&ab<.08)iv.push([x0<.35?0:r4(x0),L-x1<.35?L:r4(x1)]);
   else if((s.a==='wc'||s.a==='lv')&&ab<.12){const dd=sub(s.m([0,0]),s.m([0,1]));if(dot(dd,aus)/(len(dd)||1)>.9)tief=1}}
  iv.sort((a,b)=>a[0]-b[0]);const J=[];for(const v of iv){const q=J[J.length-1];if(q&&v[0]<=q[1]+.01)q[1]=Math.max(q[1],v[1]);else J.push(v.slice())}
  for(const [a,b] of J)out.push({w:j,x0:a,x1:b,z0:0,z1:Hh,rh:1});
  if(tief){let t=0;for(const [a,b] of [...J,[L,L]]){if(a-t>.02)out.push({w:j,x0:r4(t),x1:a,z0:0,z1:Math.min(z,Hh)});t=b}}});
 if(out.length)r.pl=out;else delete r.pl}

/* ================= 3. Einteilung am Boden ================= */
const prod=id=>(C.M.bel||[]).find(q=>q.id===id)||null;
const gilt=r=>{const b=r&&r.bod;if(!b)return false;const q=prod(b.p);return q?q.art===artVon(C.bwd(r)[0]):b.b>0&&b.h>0};// anderer Belag gewählt: Einteilung gilt nicht mehr
function richtung(r){let m=null;r.poly.forEach((a,i)=>{const d=sub(r.poly[(i+1)%r.poly.length],a),l=len(d);if(!m||l>m.l+1e-6)m={l,d}});return r4(mod(Math.atan2(m.d[1],m.d[0])/DEG,180))}
function rahmen(r){const b=r.bod,D=DIELE.has(artVon(C.bwd(r)[0]));let w=b.w||0,best=null;if(D)w=C.verlege.raum(r);/* Dielen: mod/verlege.js */else r.poly.forEach((a,i)=>{const d=sub(r.poly[(i+1)%r.poly.length],a),l=len(d);if(l<.4)return;let x=mod(Math.atan2(d[1],d[0])/DEG-w,90);if(x>45)x-=90;if(Math.abs(x)<12&&(!best||l>best.l))best={l,x}});if(best)w+=best.x;w=(w+(D?0:b.dr||0))*DEG;
 const u=[Math.cos(w),Math.sin(w)],v=[-u[1],u[0]],U=r.poly.map(p=>dot(p,u)),V=r.poly.map(p=>dot(p,v));return{u,v,u0:Math.min(...U),u1:Math.max(...U),v0:Math.min(...V),v1:Math.max(...V)}}
const start=(ax,o,a,b,p)=>(ax==='r'?b:ax==='m'?(a+b)/2:a)+(o||0);
// Strecke s=konst (Richtung t) auf das Raumpolygon schneiden
function schnitt(Q,k,s,a,b){s+=1.3e-5;const T=[];for(let i=0;i<Q.length;i++){const p=Q[i],q=Q[(i+1)%Q.length],x=p[k]-s,y=q[k]-s;if((x<=0)!==(y<=0))T.push(p[1-k]+(q[1-k]-p[1-k])*x/(x-y))}T.sort((x,y)=>x-y);const o=[];for(let i=0;i+1<T.length;i+=2){const c=Math.max(a,T[i]),d=Math.min(b,T[i+1]);if(d-c>.002)o.push([c,d])}return o}
const CACHE=new WeakMap();
export function boden(r){if(!gilt(r)||!(r.bod.b>0&&r.bod.h>0)||r.bod.vb==='fisch')return null;const TN=C.tuerBelag?C.tuerBelag.von(r).map(t=>t.P):[],sig=JSON.stringify([r.poly,r.bod,TN,DIELE.has(artVon(C.bwd(r)[0]))?C.verlege.raum(r):0]),c=CACHE.get(r);if(c&&c.sig===sig)return c.v;
 const b=r.bod,R=rahmen(r),f=b.fu||0,PU=b.h+f,PV=b.b+f,Q=r.poly.map(p=>[dot(p,R.u),dot(p,R.v)]),W=R.u1-R.u0,S=[],VO=[],su=start(b.ax,b.ox,R.u0,R.u1),sv=start(b.ay,b.oy,R.v0,R.v1),welt=(x,y)=>[x*R.u[0]+y*R.v[0],x*R.u[1]+y*R.v[1]];
 const i0=Math.floor((R.v0-sv)/PV+1e-6),i1=Math.ceil((R.v1-sv)/PV-1e-6);if((i1-i0)*(W/PU+1)>40000)return null;// Mosaik in grossen Räumen
 const waag=(y)=>{if(y>R.v0+.001&&y<R.v1-.001)for(const [a,c] of schnitt(Q,1,y,R.u0,R.u1))S.push([welt(a,y),welt(c,y)])},senk=(x,a,c)=>{if(x>R.u0+.001&&x<R.u1-.001)for(const [p,q] of schnitt(Q,0,x,a,c))S.push([welt(x,p),welt(x,q)])};
 for(let i=i0;i<=i1;i++)waag(sv+i*PV);
 if(b.vb==='kreuz')for(let x=su+Math.ceil((R.u0-su)/PU-1e-6)*PU;x<R.u1;x+=PU)senk(x,R.v0,R.v1);
 else{let vor=null;const mv=Math.min(.4,b.h/4),me=Math.min(.3,b.h/4),zy=(x,y)=>{const d=mod(x-y,PU);return Math.min(d,PU-d)};
  for(let i=i0;i<i1;i++){let o;if(b.vb==='halb')o=mod(i,2)*PU/2;else if(b.vb==='drittel')o=mod(i,3)*PU/3;
   else{// Schiffsboden: der Rest der letzten Diele beginnt die nächste Reihe, wenn Länge und Versatz stimmen, sonst Zuschnitt
    const rest=vor==null?PU:PU-mod(W-vor,PU),gut=s=>s>=me&&(vor==null||zy(s,vor)>=mv-1e-9),ende=s=>{const e=mod(W-s,PU);return e<.005||e>=me},K=[rest,PU*.62,PU*.35,PU*.8,PU/2,PU*.2,PU];o=K.find(s=>gut(s)&&ende(s));if(o===undefined)o=K.find(gut);if(o===undefined)o=PU/2;vor=o}
   VO.push(o);const y=sv+i*PV;for(let x=su+o+Math.ceil((R.u0-su-o)/PU-1e-6)*PU;x<R.u1;x+=PU)senk(x,Math.max(R.v0,y),Math.min(R.v1,y+PV))}}
 // mod:tuerbelag Türöffnungen: das Raster des Raums läuft weiter
 const TS=[];for(const P of TN){const N=P.map(p=>[dot(p,R.u),dot(p,R.v)]),X=N.map(p=>p[0]),Y=N.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),j0=Math.floor((y0-sv)/PV+1e-6),j1=Math.ceil((y1-sv)/PV-1e-6);
  for(let i=j0;i<=j1;i++){const y=sv+i*PV;if(y>y0+.001&&y<y1-.001)for(const [a,c] of schnitt(N,1,y,x0,x1))TS.push([welt(a,y),welt(c,y)]);if(i===j1)continue;const o=b.vb==='kreuz'?0:VO[mod(i-i0,VO.length)]||0;
   for(let x=su+o+Math.ceil((x0-su-o)/PU-1e-6)*PU;x<x1;x+=PU)if(x>x0+.001&&x<x1-.001)for(const [p,q] of schnitt(N,0,x,Math.max(y0,y),Math.min(y1,y+PV)))TS.push([welt(x,p),welt(x,q)])}}
 const rand=(s,a,c,p,fug)=>{const e=mod(s-a,p),z=mod(c-s,p),g=x=>x<.0015||p-x<.0015?p-fug:x;return[g(e),g(z)]};
 const v={S,T:TS/* Stücke in Türöffnungen */,R,PU,PV,ru:b.vb==='kreuz'?rand(su,R.u0,R.u1,PU,f):null,rv:rand(sv,R.v0,R.v1,PV,f),welt};CACHE.set(r,{sig,v});return v}
// Lage des Rasters (mod/tuerbelag.js: laufen die Fugen durch die Türe weiter?)
export function raster(r){if(!gilt(r)||!(r.bod.b>0&&r.bod.h>0)||r.bod.vb==='fisch')return null;const b=r.bod,R=rahmen(r),f=b.fu||0,x=start(b.ax,b.ox,R.u0,R.u1),y=start(b.ay,b.oy,R.v0,R.v1);return{vb:b.vb,PU:b.h+f,PV:b.b+f,u:R.u,v:R.v,o:[x*R.u[0]+y*R.v[0],x*R.u[1]+y*R.v[1]]}}
const GRAU='#8d8d8d';
const pfad=(S,abb)=>S.map(([a,b])=>{const p=abb(a),q=abb(b);return'M'+p[0].toFixed(1)+' '+p[1].toFixed(1)+'L'+q[0].toFixed(1)+' '+q[1].toFixed(1)}).join('');
// Zeichnung für den Grundriss 1:20 (mod/nasszelle.js), L = Welt → Blattlage in m
C.HOOKS.nzBoden=X=>{const B=boden(X.r);return B&&B.S.length?`<path data-awb="${esc(X.r.id)}" d="${pfad(B.S.concat(B.T),p=>C.W2S(X.L(p)))}" fill="none" stroke="${DIELE.has(artVon(C.bwd(X.r)[0]))?GRAU:'#bcbcbc'}" stroke-width="${C.lw(.1)}"/>`:''};
let EV=null;// Verschieben: {r, art:'b'} im Grundriss oder in der Nasszelle, {r,art:'w'} Wandansicht
H.planUnder.push(lv=>{let o='';for(const r of C.M.rooms){if(r.lv!==lv||!r.bod)continue;const B=boden(r),an=EV&&EV.r===r.id&&!C.PRINTING;if(!B)continue;
  if(an||C.scale<=20||C.scale<=50&&C.M.belDruck)o+=`<path data-awb="${esc(r.id)}" d="${pfad(B.S.concat(B.T),C.W2S)}" fill="none" stroke="${an?'#0a84ff':GRAU}" stroke-width="${an?1:C.lw(.09)}" pointer-events="none"/>`}return o});
H.planDraw.push(lv=>{let o='';const r=EV&&EV.art==='b'&&!C.PRINTING&&raum(EV.r);if(r&&r.lv===lv){const B=boden(r);if(B)o+=randmasse(B,C.W2S)}return o});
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
 else{if(C.viewMode!=='nz')return false;const g=document.elementsFromPoint(e.clientX,e.clientY).map(t=>t.closest('[data-nzpl]')).find(Boolean),q=g&&r.pl&&r.pl[+g.dataset.nzpl];if(!q)return false;DR={p,q,ox:q.ox||0,oz:q.oz||0,bew:false};EV.i=+g.dataset.nzpl;C.renderProps()}
 try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(!DR)return false;const w=sub(p,DR.p),r=raum(EV&&EV.r);if(!r)return false;if(!DR.bew&&len(w)*C.pv.s<3)return true;DR.bew=true;const tol=7/C.pv.s;
 if(DR.q){wandSetz(r,DR.q,DR.ox+w[0],DR.oz+w[1],tol,e.altKey)}else{const d=DR.d(w);setzB(r,DR.su+dot(d,DR.R.u),DR.sv+dot(d,DR.R.v),tol,e.altKey)}neuMalen();return true});
H.up.unshift(()=>{if(!DR)return false;const d=DR;DR=null;if(d.bew){C.commit();C.renderPlan();C.renderProps()}return true});
H.keys.unshift((e,k)=>{if(!EV)return false;if(k==='escape'){ende();return true}const D4={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,1],arrowdown:[0,-1]}[k],r=raum(EV.r);if(!D4||!r)return false;e.preventDefault&&e.preventDefault();const s=e.shiftKey?.05:.005,w=EV.art==='w'?[D4[0]*s,D4[1]*s]:C.schirm.zuModell([D4[0]*s,D4[1]*s]);
 if(EV.art==='w'){const q=r.pl&&r.pl[EV.i];if(!q)return true;wandSetz(r,q,(q.ox||0)+w[0],(q.oz||0)+w[1],0,true)}else{const b=r.bod,R=rahmen(r),N=nzX(),d=N?C.z20.rot(w,-N.X.a):w;setzB(r,start(b.ax,b.ox,R.u0,R.u1)+dot(d,R.u),start(b.ay,b.oy,R.v0,R.v1)+dot(d,R.v),0,true)}C.commit();C.renderPlan();C.renderProps();return true});
H.modelSet.push(()=>{EV=null;DR=null});
// Versatz einer Wandfläche ab dem Start des Raums (sx/sz in mod/mengen.js)
function wandSetz(r,q,ox,oz,tol,frei){const f={fu:0,...C.plattenForm(r,q)},p=f.fb+(f.fu||0),h=f.fh+(f.fu||0),n=(o,W,k)=>{if(!frei){const s0=k==='x'?(f.sx==='a'&&f.xa!==undefined?f.xa-q.x0:f.sx==='m'?W/2:f.sx==='p'?W/2-p/2:0):(f.sz==='o'?W:0),P=k==='x'?p:h,c=[0,W,W/2,W/2+P/2];let b=null;for(const x of c){const d=mod(s0+o-x,P),e=Math.min(d,P-d),v=d<P-d?-d:P-d;if(e<tol&&(!b||e<b.e-1e-9))b={e,v}}if(b)o+=b.v}const P=k==='x'?p:h;o=mod(o,P);return o<5e-5||P-o<5e-5?0:r4(o)};
 const x=n(ox,q.x1-q.x0,'x'),z=n(oz,q.z1-q.z0,'z');if(x)q.ox=x;else delete q.ox;if(z)q.oz=z;else delete q.oz}

/* ================= 5. Eigenschaften rechts ================= */
// Text für Tabelle und Eigenschaften: Format, Lage, Produkt, Eigenschaften, Verlegung, Artikel
const lage=f=>f.fb>f.fh?' quer':f.fb<f.fh?' hoch':'';
function wtext(f){const q=prod(f.p);return[masse({b:f.fb,h:f.fh})+lage(f),q?q.name:'Produkt offen',q&&eigen({...q,fuf:''}),f.vbo?'':VB[f.vb],q&&[q.lief,q.nr].filter(Boolean).join(' ')].filter(Boolean).join(', ')}
export function text(r,art){if(art!=='b')return r.plf&&(r.plf.p||r.plf.vb)?wtext(r.plf):'';const b=r.bod,q=b&&prod(b.p);if(!gilt(r))return'';if(!q)return masse(b)+', Produkt offen'+(b.vbo?'':', '+VB[b.vb]);return[b.b?cm(b.b)+' / '+cm(b.h)+' cm':'',q.name,eigen({...q,fuf:''}),!b.b||b.vbo?'':VB[b.vb],[q.lief,q.nr].filter(Boolean).join(' ')].filter(Boolean).join(', ')}
export const kurz=q=>{const p=prod(q.f&&q.f.p);return p?(p.name||'Platte')+' '+masse(p).replace(' cm',''):'Platte offen'};
export const weitere=r=>[...new Set((r.pl||[]).filter(q=>q.f).map(q=>wtext(q.f)))].join(' | ');
export const prodText=id=>{const q=prod(id);return q&&(q.name||q.nr)?' '+(q.name||q.nr):''},mengText=r=>(r.bod.b?' '+cm(r.bod.b)+'×'+cm(r.bod.h):'')+prodText(r.bod.p);
export function fuge(r){const a=[],z=(n,mm,q)=>{const t=[mm==null?'':r4(mm*1000)+' mm',q&&q.fuf].filter(Boolean).join(' ');if(t)a.push(n+' '+t)};if(r.bod&&gilt(r)&&(prod(r.bod.p)||{art:'platten'}).art==='platten')z('Boden',r.bod.fu,prod(r.bod.p));if(r.plf&&(r.pl||[]).some(q=>!q.f)&&(r.plf.p||r.plf.vb))z('Wand',r.plf.fuo?null:r.plf.fu,prod(r.plf.p));return a.join(', ')}
const wahl=(k,v,O)=>`<select data-awe2="${k}">${O.map(([a,n])=>`<option value="${a}" ${a===v?'selected':''}>${n}</option>`).join('')}</select>`,zahl=(k,v,x='')=>`<input type="number" step="0.1" data-awe2="${k}" value="${v}"${x}>`;
function bodenProps(r){const a=artVon(C.bwd(r)[0]);if(!a)return'';const L=bodenProdukte(a),ok=gilt(r),b=r.bod,q=ok&&prod(b.p),B=ok&&boden(r),an=EV&&EV.art==='b',T='<p class="sub" style="margin-top:10px"><b>Bodenbelag aus dem Auswahlschein</b></p>';
 const pw=L.length?C.row('Produkt',`<select data-awpb><option value="">${q?'– keines –':'wählen …'}</option>${L.map(x=>`<option value="${x.id}" ${q&&q.id===x.id?'selected':''}>${esc([x.b?masse(x):'',x.name].filter(Boolean).join(' ')||ARTN[x.art])}</option>`).join('')}</select>`):'';
 if(!ok)return T+pw+`<div class="btns"><button class="ib" data-awp2="neu">${L.length?'Anderer Belag …':'Belag festlegen …'}</button></div>`+C.verlege.props(r);
 return T+pw+`<p class="sub">${esc(text(r,'b'))}${fuge(r)?'. '+esc('Fuge: '+fuge(r)):''}</p>`+(b.b?C.row('Breite cm',zahl('b',cm(b.b)))+C.row('Länge cm',zahl('h',cm(b.h)))+(a==='platten'?C.row('Fuge mm',zahl('fu',b.fu==null?'':r4(b.fu*1000),' placeholder="offen"')):'')+C.row('Verlegung',wahl('vb',b.vb,Object.entries(VB)))+(DIELE.has(a)?'':C.row('Drehen °',zahl('dr',r4(b.dr||0)))):'')+
  (B?`<p class="sub">Randstreifen: ${B.ru?'längs '+cm(B.ru[0])+' und '+cm(B.ru[1])+' cm, ':''}quer ${cm(B.rv[0])} und ${cm(B.rv[1])} cm</p>`:'')+
  `<div class="btns">${b.b?`<button class="ib${an?' on':''}" data-awp2="zieh">Einteilung verschieben</button>${DIELE.has(a)?'':'<button class="ib" data-awp2="d90">90° drehen</button>'}`:''}${q?'<button class="ib" data-awp2="angb">Angaben …</button>':''}<button class="ib rot" data-awp2="weg">Entfernen</button></div>${b.b?`<label class="sub" style="display:flex;gap:6px;margin-top:6px"><input type="checkbox" data-awe2="druck" ${C.M.belDruck?'checked':''}> Einteilung auch im Plan 1:50 zeigen</label>`:''}`+C.verlege.props(r)}
const PLH={hoch:'raumhoch',bis:'bis',bad:'Dusche raumhoch, sonst bis'};
function wandProps(X,v){const r=X.r,L=(r.pl||[]).map((q,i)=>({q,i})).filter(o=>C.nasszelle.wandIn(X,v,o.q)),an=EV&&EV.art==='w',T='<p class="sub" style="margin-top:10px"><b>Wandplatten</b></p>';
 if(!(r.pl||[]).some(q=>!q.f)&&!L.length)return T+'<div class="btns"><button class="ib go" data-awp2="std">Platten nach Bürostandard</button><button class="ib" data-awp2="stda">In allen Nasszellen</button></div><p class="sub">'+(basis().wm==='hoch'?'Raumhoch':'Höhe nach Basis des Projekts')+(wandProdukte().length===1?', Platte aus dem Auswahlschein':', 30/60 quer')+'. Danach je Wand änderbar.</p><div class="btns"><button class="ib" data-awp2="pz">Fläche zeichnen</button></div>';
 const a=r.plA,P=(C.M.bel||[]).filter(q=>q.art==='platten'&&q.b>0),hw=wandProdukte();
 return T+`<p class="sub">${esc(text(r,'w'))}</p>`+(hw.length?C.row('Platte im Bad',`<select data-awpw><option value="">wählen …</option>${hw.map(q=>`<option value="${q.id}" ${r.plf&&r.plf.p===q.id?'selected':''}>${esc(masse(q)+' '+q.name)}</option>`).join('')}</select>`):'')+
  C.row('Höhe im Bad',`<select data-awh="m">${a?'':'<option value="" selected>je Wand</option>'}${Object.entries(PLH).map(([k,n])=>`<option value="${k}" ${a&&a.m===k?'selected':''}>${n}</option>`).join('')}</select>${a&&a.m!=='hoch'?` <input type="number" step="0.01" min="0.1" data-awh="z" value="${a.z}" style="width:62px"> m`:''}`)+
  `<div class="btns"><button class="ib" data-awp2="wdreh">${r.plf&&r.plf.fb>r.plf.fh?'Hoch statt quer':'Quer statt hoch'}</button>${r.plf&&r.plf.p?'<button class="ib" data-awp2="angw">Angaben …</button>':''}${a?'<button class="ib" data-awp2="alle" title="Diese Höhe als Basis für alle Bäder, die noch nicht von Hand geändert sind">Höhe für alle Bäder</button>':''}</div>`+
  `<p class="sub" style="margin-top:10px"><b>Diese Wand</b></p>`+L.map(({q,i},n)=>`<div class="awfl${FS&&FS.i===i?' an':''}" data-awfl="${i}"><div class="awrow"><b>${n+1}</b><select data-awq="${i}"><option value="">Platte des Bads</option>${q.f&&!q.f.p?'<option value="-" selected>andere Platte, offen</option>':''}${P.map(x=>`<option value="${x.id}" ${q.f&&q.f.p===x.id?'selected':''}>${esc(masse(x)+' '+x.name)}</option>`).join('')}<option value="+">neue Platte …</option></select><button class="ib rot" data-awp2="pw:${i}" title="Plattenfläche entfernen">×</button></div>
   <div class="awrow">von <input type="number" step="1" data-aww="${i}:x0" value="${cm(q.x0)}"> bis <input type="number" step="1" data-aww="${i}:x1" value="${cm(q.x1)}"> cm</div><div class="awrow">Höhe <input type="number" step="1" data-aww="${i}:z0" value="${cm(q.z0)}"> bis <input type="number" step="1" data-aww="${i}:z1" value="${cm(q.rh?X.H:q.z1)}"> cm</div><div class="awrow"><label><input type="checkbox" data-awrh="${i}" ${q.rh?'checked':''}> raumhoch</label></div>${q.f?`<div class="awrow"><button class="ib" data-awp2="bild:${i}">${q.img?'Anderes Bild …':'Sujet-Bild …'}</button>${q.img?`<button class="ib" data-awp2="bildx:${i}">Bild weg</button>`:''}${q.f.fb!==q.f.fh?`<button class="ib" data-awp2="fdreh:${i}">90° drehen</button>`:''}</div>`:''}</div>`).join('')+
  `<div class="btns"><button class="ib${ZF?' on':''}" data-awp2="pz">Fläche zeichnen</button>${L.length?`<button class="ib${an?' on':''}" data-awp2="ziehw">Einteilung verschieben</button>`:''}</div><p class="sub">Fläche anklicken und am Rand ziehen ändert Breite und Höhe. «Fläche zeichnen» setzt Mosaik oder eine Platte mit Sujet auf die Wand.</p>`}
/* ---------- Flächen in der Wandansicht: anklicken, am Rand ziehen, neu zeichnen ---------- */
let FS=null,ZF=null,KZ=null,GEZ=null;// FS gewählte Fläche {r,i}, ZF neue Fläche {p0,p1}, KZ Kante wird gezogen
const BLAU='#0a84ff';
C.HOOKS.nzAnsicht=C.HOOKS.nzAnsicht||[];C.HOOKS.nzAnsicht.push(o=>{GEZ={r:o.X.r.id,F:o.X.plF,app:o.X.app,H:o.Hh,B:o.V.B};let s='';const q=FS&&FS.r===o.X.r.id&&o.X.plF.find(x=>x.i===FS.i);
 if(q&&!EV){s+=o.po(o.re(q.a,q.b,q.z0,q.z1),BLAU,0,' fill-opacity=".10" pointer-events="none"');const t=5/C.pv.s,k=(n,a,b,z0,z1,cu)=>o.po(o.re(a,b,z0,z1),BLAU,0,` fill-opacity=".55" data-awgr="${n}" style="cursor:${cu}"`);s+=k('a',q.a-t*.6,q.a+t*.6,q.z0,q.z1,'ew-resize')+k('b',q.b-t*.6,q.b+t*.6,q.z0,q.z1,'ew-resize')+k('z0',q.a,q.b,q.z0-t*.6,q.z0+t*.6,'ns-resize')+k('z1',q.a,q.b,q.z1-t*.6,q.z1+t*.6,'ns-resize')}
 if(ZF&&ZF.p0&&ZF.p1)s+=o.po(o.re(Math.min(ZF.p0[0],ZF.p1[0]),Math.max(ZF.p0[0],ZF.p1[0]),Math.min(ZF.p0[1],ZF.p1[1]),Math.max(ZF.p0[1],ZF.p1[1])),BLAU,.18,' fill-opacity=".18" pointer-events="none"');return s});
const wandAn=()=>{const N=nzX();return N&&N.v!=='G'&&!C.nasszelle.zeichnet()?N:null};
// Fang: Wandende, Decke, andere Flächen, Apparate, ganze Platte ab der Einteilung; sonst auf 1 cm. Alt = frei auf 1 mm
function fangK(w,achse,q,frei){if(frei)return Math.round(w*1000)/1000;const G=GEZ,x=achse==='x',K=x?[0,G.B]:[0,G.H],t=7/C.pv.s;for(const f of G.F)if(!q||f.i!==q.i)K.push(...(x?[f.a,f.b]:[f.z0,f.z1]));for(const a of G.app||[])if(x)K.push(a.a,a.b);else K.push(a.z1);let b=null;for(const k of K){const d=Math.abs(k-w);if(d<t&&(!b||d<b.d))b={d,k}}
 if(!b){const r=raum(G.r),g=q&&G.F.find(f=>f.i===q.i),h=r.pl[q?q.i:-1]||(r.pl||[]).find(p=>!p.f);if(h){const f=C.plattenForm(r,h),P=x?f.fb+(f.fu||0):f.fh+(f.fu||0),s=x?(g?(g.f1>g.f0?g.a:g.b):0):(h.z0||0)+(h.oz||0);if(P>.04){const k=s+Math.round((w-s)/P)*P;if(Math.abs(k-w)<t*.7)return r4(k)}}}
 return b?r4(b.k):Math.round(w*100)/100}
function kanteSetzen(r,i,k,w){const q=r.pl[i],g=GEZ.F.find(f=>f.i===i);if(!q||!g)return;if(k==='z0'||k==='z1'){const z=Math.max(0,Math.min(GEZ.H,w)),n={z0:q.z0,z1:q.rh?GEZ.H:q.z1,[k]:z};if(n.z1-n.z0<.02)return;q.z0=r4(n.z0);q.z1=r4(n.z1);if(q.z1>=GEZ.H-.003)q.rh=1;else delete q.rh}
 else{const s=g.f1>g.f0?1:-1,x=r4(Math.max(0,Math.min(1e3,(Math.max(0,Math.min(GEZ.B,w))-g.f0)*s))),e=(k==='a')===(s>0)?'x0':'x1',n={x0:q.x0,x1:q.x1,[e]:x};if(n.x1-n.x0<.02)return;q[e]=x;const W=C.nasszelle.wandLage(nzX().X,nzX().v).find(l=>l.w===q.w);if(W&&q.x0<.003&&q.x1>W.L-.003)q.gb=1;else delete q.gb}
 if(!q.f)delete r.plA}
function neueFlaeche(N,p0,p1){const u0=Math.min(p0[0],p1[0]),u1=Math.max(p0[0],p1[0]),z0=Math.min(p0[1],p1[1]),z1=Math.max(p0[1],p1[1]),r=N.X.r;if(u1-u0<.03||z1-z0<.03){C.say('Ein Rechteck auf der Wand aufziehen (mindestens 3 cm).');return}
 let n=0;r.pl=r.pl||[];const A=(C.M.bel||[]).filter(q=>q.akz&&q.b>0),f=A.length===1?wandF(A[0]):{...(r.plf||{fb:.6,fh:.3,fu:0,fuo:1,vb:'kreuz',vbo:1})};delete f.sx;delete f.sz;if(A.length!==1)delete f.p;
 for(const w of C.nasszelle.wandLage(N.X,N.v)){const s=w.f1>w.f0?1:-1,a=(u0-w.f0)*s,b=(u1-w.f0)*s,x0=r4(Math.max(0,Math.min(a,b))),x1=r4(Math.min(w.L,Math.max(a,b)));if(x1-x0<.02)continue;const q={w:w.w,x0,x1,z0:r4(Math.max(0,z0)),z1:r4(Math.min(N.X.H,z1)),f:{...f}};if(q.z1>=N.X.H-.003)q.rh=1;r.pl.push(q);FS={r:r.id,i:r.pl.length-1};n++}
 if(!n){if(!r.pl.length)delete r.pl;return C.say('Keine Wand getroffen.')}C.commit();C.renderPlan();C.renderProps();C.say(A.length===1?kurz(r.pl[FS.i])+' gesetzt. Am Rand ziehen ändert die Grösse.':'Fläche gesetzt. Rechts die Platte wählen, am Rand ziehen ändert die Grösse.')}
async function bildLaden(r,i){const e=document.createElement('input');e.type='file';e.accept='image/png,image/jpeg,image/webp';e.id='awbild';e.style.display='none';document.body.appendChild(e);e.onchange=async()=>{const f=e.files[0];e.remove();if(!f)return;try{const u=URL.createObjectURL(f),im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(new Error('Das ist kein lesbares Bild.'));im.src=u});
  const k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);const q=raum(r)&&raum(r).pl&&raum(r).pl[i];if(!q)return;q.img={u:c.toDataURL('image/jpeg',.78),w:c.width,h:c.height};C.commit();C.renderPlan();C.renderProps()}catch(x){C.say('Sujet-Bild: '+esc(x&&x.message||x))}};e.click()}
H.down.unshift((e,p)=>{if(EV||e.button!==0||C.viewMode!=='nz')return false;const N=wandAn();if(!N)return false;const fang=e.target.closest?s=>e.target.closest(s):()=>null;
 if(ZF){ZF.p0=ZF.p1=[fangK(p[0],'x',null,e.altKey),fangK(p[1],'z',null,e.altKey)];try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
 const g=FS&&fang('[data-awgr]');if(g){KZ={k:g.dataset.awgr,bew:false,p};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
 const t=!fang('[data-nzaus]')&&!fang('[data-nzapp]')&&!fang('[data-nza]')&&fang('[data-nzpl]'),n=t?{r:N.X.r.id,i:+t.dataset.nzpl}:null;if(JSON.stringify(n)!==JSON.stringify(FS)){FS=n;if(n)C.nasszelle.los();C.renderPlan();C.renderProps()}return false});
H.move.unshift((e,p)=>{if(ZF&&ZF.p0){ZF.p1=[fangK(p[0],'x',null,e.altKey),fangK(p[1],'z',null,e.altKey)];C.renderPlan();return true}if(!KZ)return false;const r=raum(FS&&FS.r);if(!r)return false;if(!KZ.bew&&len(sub(p,KZ.p))*C.pv.s<3)return true;KZ.bew=true;const x=KZ.k==='a'||KZ.k==='b';kanteSetzen(r,FS.i,KZ.k,fangK(p[x?0:1],x?'x':'z',{i:FS.i},e.altKey));C.renderPlan();return true});
H.up.unshift(()=>{if(ZF&&ZF.p0){const z=ZF,N=wandAn();ZF=null;if(N)neueFlaeche(N,z.p0,z.p1);C.renderPlan();C.renderProps();return true}if(!KZ)return false;const b=KZ.bew;KZ=null;if(b){C.commit();C.renderPlan();C.renderProps()}return true});
H.keys.unshift((e,k)=>{if(C.viewMode!=='nz'||EV)return false;if(k==='escape'&&(ZF||FS)){ZF=null;FS=null;C.renderPlan();C.renderProps();return true}if((k==='delete'||k==='backspace')&&FS){e.preventDefault&&e.preventDefault();const r=raum(FS.r);if(r)flWeg(r,FS.i);return true}return false});
function flWeg(r,i){const q=r.pl[i];if(!q)return;r.pl.splice(i,1);if(!q.f)delete r.plA;if(!r.pl.length)delete r.pl;EV=null;FS=null;C.commit();C.renderPlan();C.renderProps();C.say('Plattenfläche entfernt. Ctrl+Z holt sie zurück.')}
H.modelSet.push(()=>{FS=ZF=KZ=GEZ=null});
H.propsAdd.push((el,id)=>{css();if(C.viewMode==='nz'){const N=nzX();return N?N.v==='G'?bodenProps(N.X.r):wandProps(N.X,N.v):''}return C.viewMode==='plan'&&el&&C.kindOf(id)==='room'?bodenProps(el):''});
const cur=()=>{const N=nzX();return N?N.X.r:raum(C.sel)};
$('#props').addEventListener('change',e=>{const t=e.target,d=t.dataset;if(!d.awe2&&!d.aww&&d.awpb===undefined&&d.awpw===undefined&&!d.awq&&!d.awrh&&!d.awh)return;const r=cur();if(!r)return;const n=parseFloat(t.value);
 if(d.awpb!==undefined){const q=prod(t.value);if(q)bodenSetzen(r,q);else delete r.bod}
 else if(d.awpw!==undefined){const q=prod(t.value);if(q)wandSetzen(r,q)}
 else if(d.awh){const a=r.plA||{m:'hoch',z:basis().wz};if(d.awh==='m'){if(!t.value)return;r.plA={m:t.value,z:a.z||2.1}}else if(n>0)r.plA={m:a.m,z:r4(n)}}
 else if(d.awrh){const q=r.pl[+d.awrh];if(!q)return;if(t.checked)q.rh=1;else{delete q.rh;q.z1=Math.max(q.z0+.1,Math.min(q.z1,basis().wz))}if(!q.f)delete r.plA}
 else if(d.awq){const q=r.pl[+d.awq];if(!q)return;if(t.value==='+'){C.renderProps();const p=leerPos();D={I:[{...p,akz:true,boden:false,wand:true,on:true,lage:'l',rb:new Set(),rw:new Set()}],meld:'',sockel:0,...basis()};return malen()}if(t.value==='-')return;const x=prod(t.value);if(x)q.f=wandF(x);else{delete q.f;delete q.img;delete r.plA}}
 else
 if(d.aww){const [i,k]=d.aww.split(':'),q=r.pl[+i];if(!q||!isFinite(n))return;const v=Math.max(0,n/100),z={...q,[k]:r4(v)};if(k==='z1')delete q.rh;if(k==='x0'||k==='x1')delete q.gb;if(!q.f)delete r.plA;if(z.x1-z.x0<.02||z.z1-z.z0<.02){C.say('Die Plattenfläche wäre leer.');C.renderProps();return}q[k]=z[k]}
 else{const b=r.bod,k=d.awe2;if(k==='druck'){if(t.checked)C.M.belDruck=1;else delete C.M.belDruck}else if(k==='vb'){b.vb=t.value;delete b.vbo}else if(k==='fu')b.fu=isFinite(n)&&n>=0?n/1000:null;else if(k==='dr')b.dr=isFinite(n)?r4(n):0;else if(n>0)b[k]=r4(n/100)}
 C.commit();C.renderPlan();C.renderProps()});
$('#props').addEventListener('click',e=>{const t=e.target.closest('[data-awp2]');if(!t)return;const a=t.dataset.awp2,r=cur();if(!r)return;
 if(a==='neu')return pruefen([],'',r.id);if(a==='zieh')return modus(r,'b');if(a==='ziehw')return modus(r,'w');
 if(a==='d90'){r.bod.w=r4(mod((r.bod.w||0)+90,180));r.bod.ax=r.bod.ay='l';r.bod.ox=r.bod.oy=0}else if(a==='weg'){delete r.bod;EV=null}else if(a.startsWith('pw:'))return flWeg(r,+a.slice(3));
 else if(a==='angb')return bearbeiten(r.bod.p);else if(a==='angw')return bearbeiten(r.plf.p);else if(a.startsWith('bild:'))return bildLaden(r.id,+a.slice(5));
 else if(a.startsWith('bildx:'))delete r.pl[+a.slice(6)].img;else if(a.startsWith('fdreh:')){const f=r.pl[+a.slice(6)].f;[f.fb,f.fh]=[f.fh,f.fb]}
 else if(a==='wdreh'){const f=r.plf=r.plf||{fb:.6,fh:.3,fu:0,fuo:1,sx:'a',sz:'u',vb:'kreuz',vbo:1};[f.fb,f.fh]=[f.fh,f.fb];for(const q of r.pl||[])if(!q.f){delete q.ox;delete q.oz}}
 else if(a==='std')standard(r);else if(a==='stda'){for(const x of C.nasszelle.raeume())if(!haupt(x).length&&artVon(C.bwd(x)[1])==='platten')standard(x)}
 else if(a==='alle'){C.M.belH={...r.plA};for(const x of C.M.rooms)if(x.plA)x.plA={...r.plA};C.say('Plattenhöhe gilt jetzt als Basis für alle Bäder, die nicht von Hand geändert sind.')}
 else if(a==='pz'){ZF=ZF?null:{};FS=null;EV=null;C.nasszelle.los();C.renderPlan();C.renderProps();if(ZF)C.say('Rechteck auf der Wand aufziehen. Es rastet an Wandenden, Decke, Apparaten und anderen Flächen ein, Alt = frei.');return}
 C.commit();C.renderPlan();C.renderProps()});

if(C.RB)C.RB.extra.push(()=>({tab:'Einfügen',group:'Apparate',icon:'<path d="M4 4h16v16H4zM4 12h16M12 4v8M8 12v8M16 12v8"/>',label:'Auswahlschein laden',title:'Auswahlschein für Platten, Parkett und andere Beläge laden (PDF, Excel, Text): Format, Verlegung und Eigenschaften gehen in die Räume, die Einteilung wird gezeichnet',run:oeffnen}));
H.commands.push(s=>/^(auswahlschein( laden)?|platteneinteilung|platten laden|parkett laden)$/.test(s)?(setTimeout(oeffnen,0),'Auswahlschein laden: Datei wählen oder Text einfügen.'):null);
C.auswahl={ARTN,malen,artVon,prod,eigen,kurz,weitere,prodText,mengText,bodenProdukte,wandProdukte,bodenSetzen,wandSetzen,standard,bodenStandard,fragen,bearbeiten,VB,lesen,format,raeumeAus,pruefen,oeffnen,laden,boden,flaechen,text,fuge,gilt,raster,rahmen,get D(){return D},get EV(){return EV}};
