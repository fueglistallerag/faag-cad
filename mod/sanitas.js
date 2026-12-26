// mod:sanitas – Apparateliste (Sanitas Troesch u. a.) → Produkte im Plan (Christian 13.12.2026: «Wir bekommen in der Ausstellung
// eine Liste, wo zu jedem Produkt ein Link ist zur Detailseite, dort hat es Masszeichnungen als PDF oder CAD-Dateien … wir haben
// das Lavabo als Platzhalter gezeichnet, wenn du die Liste hast, weisst du, da kommt jetzt das Lavabo rein, dann kannst du das ersetzen»).
// 1. «Apparateliste laden» (Einfügen): PDF (Text und Link-Annotationen), CSV/XLSX oder eingefügter Text → Positionen mit Raum,
//    Art.-Nr., Bezeichnung, Hersteller, Masse, Preis, Link; Typ erkannt (Lavabo, WC, Dusche, Showerpipe, Wanne, Armatur, Spiegel …).
// 2. Zuordnung zu den Platzhalter-Symbolen (mod/zeichnen2d.js SYM) im passenden Raum: Liste mit Häkchen und Auswahl, ein Klick
//    «Übernehmen». Haupt-Apparate ersetzen das Symbol (echte Masse, Wandseite bleibt), Armaturen/Showerpipe/Spiegel hängen am
//    Apparat (e.app), ohne Platzhalter «im Raum platzieren». Jedes Produkt wird ein eigenes Symbol (SYM.ap_<id>, Palette «Apparateliste»).
// 3. CAD: Produktseite abrufen (meist CORS-gesperrt → Meldung), sonst CAD-Zip/IFC hineinziehen; Zuordnung über Nummer/Namen im
//    Dateinamen oder IFC. Ausdehnung → Masse, Umriss von oben → Symbol, 3D-Körper (vereinfacht) statt Platzhalter.
//    Die 3D-Körper liegen getrennt vom Modell im Browser (localStorage «bzcad-sanitas-cad»), damit Rückgängig schlank bleibt.
// 4. Liste «Apparate» (Ausgabe): Raum, Typ, Art.-Nr., Bezeichnung, Preis, Summe; CSV; JSON für BAUZENTRO (BKP 251), auch in «Kosten nach BKP».
import {ausOfferte,mszSeiten,istOfferte,istMsz,linkSauber,ziffern} from './sennhof-offerte.js';// mod:sennhof
const C=window.CAD,H=C.HOOKS;
const esc=s=>C.esc(String(s??'')),$=s=>document.querySelector(s);
const WIFC='https://cdn.jsdelivr.net/npm/web-ifc@0.0.81/';
const PDFJS='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
const FFLATE='https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js';
const XLSXU='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs';
const cm=v=>Math.round(v*100),chf=v=>v==null||!isFinite(v)?'':(Math.round(v*100)/100).toFixed(2);
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
const blobJS=async u=>URL.createObjectURL(new Blob([await (await fetch(u)).text()],{type:'text/javascript'}));
async function imp(u){try{return await import(u)}catch(e){return await import(await blobJS(u))}}

/* ================= Typen ================= */
// haupt: ersetzt einen Platzhalter (keys = Symbole aus zeichnen2d), host: hängt an einem Apparat dieser Typen
const TYP={
 lavabo:{n:'Lavabo',k:'WT',keys:['lavabo','lavabo2'],base:'lavabo',haupt:1},
 wc:{n:'WC',k:'WC',keys:['wc'],base:'wc',haupt:1},
 dusche:{n:'Dusche',k:'DU',keys:['dusche','dusche120'],base:'dusche',haupt:1},
 wanne:{n:'Badewanne',k:'BW',keys:['wanne'],base:'wanne',haupt:1},
 urinal:{n:'Urinal',k:'UR',keys:['urinal'],base:'urinal',haupt:1},
 trog:{n:'Waschtrog',k:'WTR',keys:['trog'],base:'trog',haupt:1},// mod:sennhof
 spuele:{n:'Küchenspüle',k:'SPÜ',keys:['spuele'],base:'spuele',haupt:1},
 aussenhahn:{n:'Gartenventil',k:'AH',keys:['ah'],base:'ah',haupt:1},
 trennwand:{n:'Duschtrennwand',k:'DTW',host:['dusche','wanne']},
 showerpipe:{n:'Showerpipe',k:'SP',host:['dusche','wanne'],chrom:1},
 armatur:{n:'Armatur',k:'AR',host:['lavabo','wanne','dusche'],chrom:1},
 spiegel:{n:'Spiegel',k:'SPI',host:['lavabo']},
 moebel:{n:'Waschtischmöbel',k:'WTM',host:['lavabo']},
 wczub:{n:'WC-Zubehör',k:'WCZ',host:['wc']},
 accessoire:{n:'Accessoire',k:'ACC',host:null,chrom:1},
 zubehoer:{n:'Zubehör',k:'',host:null,zub:1},// mod:sennhof: Sifon, Ventile, Garnituren … nur Liste/Kosten, am Hauptapparat
 set:{n:'Set (Kopf)',k:'',host:null,zub:1},
 sonst:{n:'Übriges',k:'',host:null}};
const TYPRE=[// Reihenfolge zählt: Zubehör vor dem Apparat
 ['aussenhahn',/gartenventil|aussenhahn|aussenwasserhahn|aussenarmatur/],// mod:sennhof
 ['zubehoer',/si(?:f|ph)on|verschraubung|anschlussstutzen|garnitur|schallschutz|iso-?set|einbaukosten|pauschale|massaufnahme|ablaufgeh[aä]use|befestigungssatz|wannentr[aä]ger|dichtband|montageschaum|brauseschlauch|ab- und [uü]berlauf|[uü]berlauf-?set|ablaufventil|eckventil|regulierventil|doppelventil|absperrventil|vorabsperr|spuelrohr|sp[uü]lrohr|montagerahmen|rosette/],
 ['trennwand',/seitenwand|duschtrennwand|trennwand|duschwand|duschabtrennung|pendelt[uü]r|walk-?in|glaswand/],
 ['trog',/waschtrog|ausgussbecken|ausguss|trog\b/],
 ['spuele',/sp[uü]le\b|sp[uü]lbecken|sp[uü]ltisch(?!mischer|batterie|armatur)|einbausp[uü]le|k[uü]chenbecken/],
 ['showerpipe',/showerpipe|duschsystem|duschs[aä]ule|duschpaneel|brausesystem/],
 ['accessoire',/papier(rollen)?halter|reserverollenhalter|b[uü]rstengarnitur|wc-b[uü]rste/],
 ['wczub',/wc-?sitz|sitz mit deckel|klosettsitz|bet[aä]tigungsplatte|dr[uü]ckerplatte|sp[uü]lkasten|installationselement|montageelement|wc-element|klosettelement|duofix/],
 ['spiegel',/spiegel/],
 ['moebel',/unterbau|waschtischm[oö]bel|m[oö]belwaschtisch.*unterschrank|unterschrank|hochschrank|seitenschrank/],
 ['spiegel',/spiegelschrank|lichtspiegel/],
 ['armatur',/mischer|armatur|batterie|thermostat|ablaufgarnitur|siphon|ablaufventil|eckventil|brausegarnitur|handbrause|kopfbrause|regenbrause|brausestange|wandauslauf/],
 ['dusche',/duschwanne|duschfl[aä]che|duschrinne|duschtasse|duschboden|duschelement|rinne\b/],
 ['wanne',/badewanne|\bwanne\b|einbauwanne|freistehende wanne/],
 ['urinal',/urinal/],
 ['wc',/\bwc\b|wand-?wc|tiefsp[uü]l|klosett|closet|toilette/],
 ['lavabo',/lavabo|waschtisch|waschbecken|handwaschbecken|aufsatzbecken|waschschale/],
 ['accessoire',/halter|haken|seifen|ablage|griff|b[uü]rstengarnitur|papierrollen|handtuch|glas|becher|stange|korb/]];
function typOf(title,text){const t=norm(title),a=norm(text);for(const [k,re] of TYPRE)if(re.test(t))return k;for(const [k,re] of TYPRE)if(re.test(a))return k;return'sonst'}
function armHost(P){const t=norm(P.bez+' '+P.text);if(/waschtisch|lavabo|waschbecken/.test(t))return['lavabo'];if(/wanne/.test(t))return['wanne','dusche'];if(/brause|dusch/.test(t))return['dusche','wanne'];if(/sp[uü]lt|k[uü]che/.test(t))return['spuele','lavabo'];return['lavabo','trog','spuele','wanne','dusche']}// mod:sennhof: Wandbatterie auch am Waschtrog
const hostOf=P=>P.typ==='armatur'?armHost(P):(TYP[P.typ]||{}).host||null;
const HERST=['Alterna','Romay','Schaco','Hafner','Nussbaum','Duscholux','Hansgrohe','Axor','Geberit','Laufen','Duravit','Villeroy & Boch','Villeroy+Boch','Keramag','Grohe','KWC','Similor','Kaldewei','Bette','Franke','Dornbracht','Keuco','Ideal Standard','Alape','Talsee','Burgbad','Kludi','Hansa','Emco','Decor Walther','Saniswiss','Inda','Schell','Viega','TECE','Repabad','Duscholux','Koralle','Kermi','Hüppe','Antonio Lupi','Arwa','Pressalit','Sanitas Troesch','Hatria','Catalano','Geberit Sigma'];

/* ================= Liste lesen ================= */
const ARTRE=/^(?:pos\.?\s*\d+\s+)?(\d{4}\s?\d{3}\.\d{3}\.\d{3}|\d{3}\.\d{3}\.\d{3}|\d{6,10})(?=\s|$)/i;
const PREISRE=/(?:^|\s)(?:chf\s*)?((?:\d{1,3}(?:['’]\d{3})+|\d+)\.\d{2})(?=\s|$)/gi;
const MENGRE=/(?:^|\s)(\d+(?:\.\d+)?)\s*(st|stk\.?|st[uü]ck|pce|pcs)(?=\s|$)/i;
const ROOMRE=/\b(bad|badezimmer|dusche|du\/wc|dusche\/wc|bad\/wc|wc|g[aä]ste-?wc|k[uü]che|waschk[uü]che|wk|reduit|keller|garage|aussen|garten|zimmer|eltern|kinder|ug|eg|og|dg|attika|geschoss|wohnung|whg|raum|bereich|lavaboraum|nasszelle)\b/i;
const preisN=s=>+String(s).replace(/['’]/g,'');
function masse(t){const o={};let m=t.match(/(?<![\d.,]|[Øø]\s?)(\d{2,4}(?:[.,]\d)?)\s*[x×\/]\s*(\d{2,4}(?:[.,]\d)?)(?:\s*[x×\/]\s*(\d{2,4}(?:[.,]\d)?))?\s*(mm|cm)\b/i);// mod:sennhof: «Ø 50 / 56 mm» ist kein Grundmass
 const u=v=>+String(v).replace(',','.')/(m&&/mm/i.test(m[4])?1000:100);
 if(m){o.w=u(m[1]);o.d=u(m[2]);if(m[3])o.h=u(m[3])}
 const one=(re)=>{const q=t.match(re);return q?+q[1].replace(',','.')/(/mm/i.test(q[2])?1000:100):null};
 const h=one(/h[oö]he\s*(?:ca\.?\s*)?(\d{2,4}(?:[.,]\d)?)\s*(mm|cm)\b/i);if(h)o.h=h;
 const b=one(/breite\s*(\d{2,4}(?:[.,]\d)?)\s*(mm|cm)\b/i);if(b)o.w=b;
 const d=one(/(?:tiefe|ausladung)\s*(\d{2,4}(?:[.,]\d)?)\s*(mm|cm)\b/i);if(d&&!(m&&o.d))o.d=d;// mod:sennhof: «180 x 80 cm, Tiefe 41 cm» (Wanne) – Tiefe ist dort die Wannentiefe
 for(const k of ['w','d','h'])if(o[k]!=null&&!(o[k]>.02&&o[k]<4))delete o[k];return o}
function hersteller(t){const a=norm(t);for(const h of HERST)if(new RegExp('\\b'+norm(h).replace(/[+&]/g,'\\$&')+'\\b').test(a))return h.replace('Villeroy+Boch','Villeroy & Boch');return''}
const roomNames=()=>new Set((C.M.rooms||[]).map(r=>norm(r.name)));
function istTitel(s,cur,rn){if(/\d+\.\d{2}(\s|$)/.test(s)||s.length>40)return false;const n=norm(s).trim();
 if(rn.has(n)||/^(raum|bereich|ort)\s*:/i.test(s))return true;if(cur&&!cur.lines.length)return false;
 if(/g[aä]ste|du\/wc|dusche\/wc|bad\/wc/i.test(s))return true;
 return ROOMRE.test(s)&&typOf(s,'')==='sonst'&&s.split(/\s+/).length<=5}
// Zeilen: [{t,link}] → Positionen
function ausZeilen(lines){const rn=roomNames(),out=[];let cur=null,raum='';
 for(const L of lines){let s=String(L.t||'').replace(/\s+/g,' ').trim();if(!s)continue;
  if(/^seite\s+\d+|^\d+\s*\/\s*\d+$|^(zwischen)?total\b|^[uü]bertrag\b|^summe\b/i.test(s))continue;
  const m=s.match(ARTRE);
  if(m){cur={raum,artnr:m[1].trim(),lines:[],preise:[],link:L.link||'',menge:null};out.push(cur);s=s.slice(m[0].length).trim()}
  else if(istTitel(s,cur,rn)){raum=s.replace(/^(raum|bereich|ort)\s*:\s*/i,'').trim();cur=null;continue}
  if(!cur)continue;if(L.link&&!cur.link)cur.link=L.link;
  const mg=s.match(MENGRE);if(mg){cur.menge=+mg[1];s=s.replace(mg[0],' ')}
  s=s.replace(PREISRE,(x,p)=>{cur.preise.push(preisN(p));return' '}).replace(/\b(PG|WA)\s?\d+\b/g,' ').replace(/\s+/g,' ').trim();
  if(s)cur.lines.push(s)}
 return out.map(fertig)}
function fertig(q){const l=q.lines;let bez=q.bez||l[0]||'';if(!q.bez&&l[1]&&l[1].length<40&&!/\d+\s*(mm|cm|l\/min)|\d+\/\d+"|½/.test(l[1])&&!ROOMRE.test(l[1]))bez+=' '+l[1];
 const text=q.text||l.join(' ');const P={raum:q.raum||'',artnr:q.artnr||'',bez:bez.trim(),text,link:linkSauber(q.link||''),hs:q.hs||hersteller(bez+' '+text)};
 for(const k of ['pos','gs','haus','set','setKopf','sub','einheit','seite'])if(q[k]!=null&&q[k]!=='')P[k]=q[k];// mod:sennhof: Offerte Sanitas Troesch
 const pr=q.preise||[];P.preis=q.preis!=null?q.preis:pr.length?pr[0]:null;P.total=q.total!=null?q.total:pr.length>1?pr[pr.length-1]:null;
 P.menge=q.menge||(P.preis&&P.total?Math.max(1,Math.round(P.total/P.preis)):1);if(P.total==null&&P.preis!=null)P.total=Math.round(P.preis*P.menge*100)/100;
 P.typ=q.typ&&TYP[q.typ]?q.typ:q.setKopf?'set':typOf(bez,text);Object.assign(P,masse(text),q.w?{w:q.w}:{},q.d?{d:q.d}:{},q.h?{h:q.h}:{});
 if(P.typ==='spiegel'&&P.d&&!P.h){P.h=P.d;delete P.d}// Spiegel: Breite × Höhe
 return P}
// CSV / Tabelle
function csvZeilen(t){const first=t.split(/\r?\n/).slice(0,5).join('\n'),dl=[';','\t',','].map(d=>[d,first.split(d).length]).sort((a,b)=>b[1]-a[1])[0][0];const rows=[];let r=[],c='',q=false;
 for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch;continue}
  if(ch==='"')q=true;else if(ch===dl){r.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(c);rows.push(r);r=[];c=''}else c+=ch}
 if(c||r.length){r.push(c);rows.push(r)}return rows.map(r=>r.map(x=>String(x).trim()))}
const KOPF={raum:/^(raum|bereich|ort|lage|zimmer)/i,artnr:/art.*nr|artikel(nummer)?$|^nr\.?$|^nummer/i,bez:/bezeichnung|beschreibung|^text|produkt|artikelbez/i,hs:/hersteller|marke|fabrikat/i,preis:/einzel|^preis|e-?preis|st[uü]ckpreis/i,total:/total|betrag|summe|gesamt/i,link:/link|url|webseite|produktseite/i,menge:/menge|anz|st[uü]ck$/i,typ:/^typ|^art$|kategorie/i,masse:/masse|abmessung|gr[oö]sse/i};
function ausTabelle(rows){rows=rows.filter(r=>r.some(x=>x!==''));let hi=-1,map=null;
 for(let i=0;i<Math.min(6,rows.length);i++){const m={};rows[i].forEach((x,j)=>{for(const [k,re] of Object.entries(KOPF))if(m[k]==null&&re.test(String(x).trim())){m[k]=j;break}});if(Object.keys(m).length>=2&&(m.bez!=null||m.artnr!=null)){hi=i;map=m;break}}
 if(!map)return ausZeilen(rows.map(r=>({t:r.join(' ')})));
 const out=[];let raum='';const g=(r,k)=>map[k]!=null?String(r[map[k]]||'').trim():'';
 for(const r of rows.slice(hi+1)){const filled=r.filter(x=>x!=='');if(filled.length===1&&!g(r,'artnr')&&!/\d+\.\d{2}/.test(filled[0])){raum=filled[0];continue}
  const bez=g(r,'bez'),art=g(r,'artnr');if(!bez&&!art)continue;const num=v=>v===''?null:preisN(v.replace(/chf/i,'').replace(',','.').trim());
  const lines=bez.split(/\s*[\n|]\s*/).filter(Boolean);
  const q={raum:g(r,'raum')||raum,artnr:art,lines,preise:[],link:g(r,'link'),hs:g(r,'hs'),preis:num(g(r,'preis')),total:num(g(r,'total')),menge:+g(r,'menge').replace(/[^\d.]/g,'')||null,text:[bez,g(r,'masse')].filter(Boolean).join(' ')};
  const ty=norm(g(r,'typ'));if(ty){const k=Object.keys(TYP).find(k=>norm(TYP[k].n)===ty||k===ty);if(k)q.typ=k}
  if(!isFinite(q.preis))q.preis=null;if(!isFinite(q.total))q.total=null;out.push(fertig(q))}
 return out}
// PDF: Zeilen nach Höhe, Links aus den Annotationen
let PDFL=null;
async function pdfLib(){if(PDFL)return PDFL;return PDFL=(async()=>{const m=await imp(PDFJS+'pdf.min.mjs');if(!m.GlobalWorkerOptions.workerPort&&!m.GlobalWorkerOptions.workerSrc&&!globalThis.pdfjsWorker)globalThis.pdfjsWorker=await imp(PDFJS+'pdf.worker.min.mjs');return m})().catch(e=>{PDFL=null;throw e})}
// mod:sennhof: Seiten mit Textstücken (x, y), Link- und Notiz-Annotationen
async function pdfSeiten(buf){const lib=await pdfLib(),doc=await lib.getDocument({data:new Uint8Array(buf.slice(0)),isEvalSupported:false}).promise,P=[];
 for(let n=1;n<=doc.numPages;n++){const pg=await doc.getPage(n),tc=await pg.getTextContent(),an=await pg.getAnnotations();
  P.push({n,h:pg.view[3],items:tc.items.filter(it=>it.str&&it.str.trim()).map(it=>({x:it.transform[4],y:it.transform[5],s:it.str,w:it.width||0})),
   links:an.filter(a=>a.subtype==='Link'&&(a.url||a.unsafeUrl)).map(a=>({u:a.url||a.unsafeUrl,r:a.rect})),
   notes:an.filter(a=>a.subtype==='FreeText'||a.subtype==='Text').map(a=>({s:(a.contentsObj&&a.contentsObj.str)||a.contents||'',r:a.rect}))})}
 try{doc.destroy()}catch(e){}return P}
function pdfZeilen(P){const lines=[];
 for(const pg of P){const L=[];
  for(const it of pg.items){let l=L.find(l=>Math.abs(l.y-it.y)<2.5);if(!l){l={y:it.y,it:[]};L.push(l)}l.it.push(it)}
  L.sort((a,b)=>b.y-a.y);
  for(const l of L){l.it.sort((a,b)=>a.x-b.x);let t='',ex=null;for(const i of l.it){t+=(ex!=null&&i.x-ex>1.5?' ':'')+i.s;ex=i.x+i.w}
   const k=pg.links.find(a=>l.y>=a.r[1]-2&&l.y<=a.r[3]+2&&l.it.some(i=>i.x>=a.r[0]-2&&i.x<=a.r[2]+2));lines.push({t,link:k?k.u:''})}}
 return lines}
// Zubehör (Sifon, Ventile, Garnituren …) gehört zum Hauptapparat: im selben Set, sonst im selben Raum davor bzw. danach
function zubehoerZu(L){const sek=P=>(P.haus||'')+'|'+(P.gs||'')+'|'+(P.raum||'');
 L.forEach((P,i)=>{if(!TYP[P.typ].zub||P.typ==='set')return;let h=-1;
  if(P.set!=null)h=L.findIndex(Q=>Q.set===P.set&&TYP[Q.typ].haupt);
  if(h<0)for(let j=i-1;j>=0&&sek(L[j])===sek(P);j--)if(TYP[L[j].typ].haupt){h=j;break}
  if(h<0)for(let j=i+1;j<L.length&&sek(L[j])===sek(P);j++)if(TYP[L[j].typ].haupt){h=j;break}
  if(h>=0)P.zuI=h});return L}
async function listeLesen(file){const n=file.name||'',ext=n.toLowerCase().split('.').pop();
 if(ext==='pdf'){const buf=await file.arrayBuffer(),P=await pdfSeiten(buf);// mod:sennhof
  if(istMsz(P))return{msz:mszSeiten(P),buf,fmt:'Masszeichnungen',seiten:P.length};
  if(istOfferte(P)){const R=ausOfferte(P);return{items:zubehoerZu(R.items.map(fertig)),fmt:'Offerte Sanitas Troesch',bauseits:R.bauseits,notizen:R.notizen,summe:R.summe}}
  return{items:ausZeilen(pdfZeilen(P)),fmt:'PDF'}}
 if(ext==='xlsx'||ext==='xls'){const X=await import(XLSXU),wb=X.read(new Uint8Array(await file.arrayBuffer()),{type:'array'}),rows=X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});return{items:ausTabelle(rows.map(r=>r.map(x=>String(x)))),fmt:'Excel'}}
 const t=await file.text();return textLesen(t,ext==='csv'?'CSV':'Text')}
function textLesen(t,fmt){const rows=csvZeilen(t);const tab=rows.filter(r=>r.length>=3).length>=Math.max(2,rows.length*.5);return tab?{items:ausTabelle(rows),fmt:fmt==='Text'?'Tabelle':fmt}:{items:ausZeilen(t.split(/\r?\n/).map(t=>({t}))),fmt}}

/* ================= Produkte im Modell ================= */
const items=()=>{const M=C.M;if(!M.apparate)M.apparate={items:[]};return M.apparate.items};
const prod=id=>(C.M.apparate&&C.M.apparate.items||[]).find(p=>p.id===id);
const kurz=P=>{if(P.kurz)return P.kurz;let s=P.bez||'';if(P.hs)s=s.replace(new RegExp(P.hs.replace(/[.*+?^${}()|[\]\\&]/g,'\\$&'),'i'),'');
 for(const [k,re] of TYPRE)if(k===P.typ)s=s.replace(new RegExp(re.source.replace(/\\b/g,''),'i'),'');s=s.replace(/(^|\s)[a-zäöü]+-(?=\s|$)/gi,' ').replace(/\s+/g,' ').replace(/^[\s,\-–]+|[\s,\-–]+$/g,'').trim();if(!s)s=TYP[P.typ].n;/* mod:sennhof: «Wand-» ohne «Klosett» */if(s.length<=18)return s;const w=s.split(' ');let o='';for(const x of w){if((o+' '+x).trim().length>18)break;o=(o+' '+x).trim()}return(o||s.slice(0,17))+'…'};
const label=P=>(TYP[P.typ].k?TYP[P.typ].k+' ':'')+kurz(P);
function ukDef(P){const g=P.cad&&geoMeta(P.cad),h=(g&&g.h)||P.h||0;
 switch(P.typ){case'showerpipe':return g&&P.h&&g.h>P.h?+(1.10-(g.h-P.h)).toFixed(3):1.10;case'wc':return g&&h<.6?Math.max(0,+(.42-h).toFixed(3)):0;case'lavabo':return h?Math.max(0,+(0.85-h).toFixed(3)):0.70;case'spiegel':return 1.10;case'armatur':return .85;case'accessoire':return 1.0;case'moebel':return h?Math.max(0,+(0.85-h).toFixed(3)):.30;default:return 0}}
const uk=P=>P.uk!=null?P.uk:ukDef(P);
const SDEF={showerpipe:[.30,.47,1.2],armatur:[.06,.18,.2],spiegel:[.6,.03,.8],moebel:[.6,.45,.5],wczub:[.25,.1,.15],accessoire:[.2,.1,.1],sonst:[.3,.3,.3]};
function grund(P){const T=TYP[P.typ],B=T.base&&C.SYMB.SYM[T.base],D=SDEF[P.typ]||[.4,.4,.4];return{w:P.w||(B?B.w:D[0]),d:P.d||(B?B.d:D[1]),h:P.h||(B?null:D[2])}}
// Primitive skalieren (Zeichnen und 3D)
const scP=(q,kx,ky)=>{switch(q[0]){case'r':return['r',q[1]*kx,q[2]*ky,q[3]*kx,q[4]*ky,q[5],(q[6]||0)*Math.min(kx,ky)];case'l':return['l',q[1].map(p=>[p[0]*kx,p[1]*ky]),q[2],q[3]];
 case'e':return['e',q[1]*kx,q[2]*ky,q[3]*kx,q[4]*ky,q[5]];case'c':return['e',q[1]*kx,q[2]*ky,q[3]*kx,q[3]*ky,q[4]];case'f':return['f',q[1].map(p=>[p[0]*kx,p[1]*ky])];case't':return['t',q[1]*kx,q[2]*ky,q[3],q[4]];default:return q}};
const sc3=(q,kx,ky)=>q[0]==='b'?['b',q[1]*kx,q[2]*ky,q[3]*kx,q[4]*ky,q[5],q[6],q[7]]:['e',q[1]*kx,q[2]*ky,q[3]*kx,q[4]*ky,q[5],q[6],q[7]];
function prims(P,w,d){const T=TYP[P.typ],g=P.cad&&geoMeta(P.cad);
 if(g&&g.ol&&g.ol.length){const kx=w/g.w,ky=d/g.d;return g.ol.map(l=>['l',l.map(p=>[p[0]*kx,p[1]*ky]),1,0])}
 const B=T.base&&C.SYMB.SYM[T.base];if(B)return B.pd?B.draw(w,d):B.draw(B.w,B.d).map(q=>scP(q,w/B.w,d/B.d));// mod:sennhof: parametrische Symbole mit echten Massen
 if(P.typ==='showerpipe'){const r=Math.min(.12,w/2,d/3);return[['r',w/2-.02,0,.04,.04,0,0],['l',[[w/2,.04],[w/2,d-r]],0,1],['e',w/2,d-r,r,r,1]]}
 if(P.typ==='spiegel')return[['r',0,0,w,Math.min(d,.03),1,0]];
 return[['r',0,0,w,d,1,0]]}
function prims3(P,w){const T=TYP[P.typ],B=T.base&&C.SYMB.SYM[T.base],G=grund(P),d=G.d,u=uk(P),col=T.chrom?0xc9ccd0:0xfafafa;
 if(B&&B.b3){const k=w/B.w,kd=d/B.d;return B.b3(B.w).map(q=>sc3(q,k,kd))}
 const h=G.h||.3;
 if(P.typ==='showerpipe'){const r=Math.min(.12,w/2,d/3);return[['b',w/2-.012,0,w/2+.012,.03,u,u+h,col],['b',w/2-.08,0,w/2+.08,.07,u,u+.07,col],['e',w/2,d-r,r,r,u+h-.015,u+h,col]]}
 return[['b',0,0,w,d,u,u+h,col]]}
// eigenes Symbol je Produkt (liest die Produktdaten jedes Mal neu)
function ensureSym(P){const SYM=C.SYMB&&C.SYMB.SYM;if(!SYM)return;const key='ap_'+P.id,id=P.id;let last={...P};
 const cur=()=>{const q=prod(id);if(q)last=q;return last};
 if(SYM[key])return;SYM[key]={g:'Apparateliste',wand:1,get sy(){const B=TYP[cur().typ].base&&SYM[TYP[cur().typ].base];return B?!!B.sy:1},
  get n(){const q=cur();return label(q)+(q.artnr?' · '+q.artnr:'')},get w(){return grund(cur()).w},get d(){return grund(cur()).d},
  draw:(w,d)=>prims(cur(),w,d),b3:(w)=>{const q=cur();return q.cad&&geoMeta(q.cad)?[]:prims3(q,w)},ap:id}}
const syncSyms=()=>{const U=new Set(((C.M&&C.M.symb)||[]).map(e=>e.ap).filter(Boolean));for(const P of (C.M&&C.M.apparate&&C.M.apparate.items)||[])if(!TYP[P.typ].zub||U.has(P.id))ensureSym(P)};// mod:sennhof: Zubehör nicht in der Palette
H.start.push(syncSyms);
const symsAll=()=>(C.M.symb||[]);
const roomOf=e=>(C.M.rooms||[]).find(r=>r.lv===e.lv&&inPoly(e.p,r.poly));
function inPoly(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const lvName=id=>{const l=C.lvOf(id);return l?l.id:id};
const ortTxt=e=>{const r=e.lv?roomOf(e):null;return(e.lv?lvName(e.lv)+' · ':'')+(r?r.name:'ohne Raum')};
const GSN={UG:'untergeschoss',EG:'erdgeschoss',OG:'obergeschoss',DG:'dachgeschoss',AT:'attika'};
function gsPasst(lv,gs){const a=norm(lv.id).replace(/[\s.]/g,''),g=norm(gs).replace(/[\s.]/g,''),n=norm(lv.name);return a===g||(GSN[gs]&&n.startsWith(GSN[gs]))||(/^\d+og$/.test(g)&&(a===g||n.startsWith(g[0]+'. obergeschoss')))}
// mod:sennhof: Raumname der Liste («Dusche - WC», «Bad - WC») ↔ Raum im Plan («Dusche/WC», «Bad»); Geschoss der Liste (gs) muss passen
function raumPunkte(r,raum,gs){if(!raum&&!gs)return 0;const a=norm(raum),n=norm(r.name),ca=a.replace(/[^a-z0-9]/g,''),cn=n.replace(/[^a-z0-9]/g,'');let s=0;
 if(raum){if(a===n||(ca&&ca===cn))s+=4;else if(ca&&cn&&(a.includes(n)||n.includes(a.replace(/\s+(ug|eg|og|dg|\d\.?\s?og)$/,''))||ca.includes(cn)||cn.includes(ca)))s+=2;
  else{const ta=a.split(/[\s\/,\-]+/).filter(x=>x.length>1),tn=n.split(/[\s\/,\-]+/).filter(x=>x.length>1);if(ta.some(x=>tn.includes(x)))s+=1}
  if(!s)return 0}
 const lv=C.lvOf(r.lv);if(gs&&lv)return gsPasst(lv,gs)?s+1.5:0;
 if(lv&&raum&&(new RegExp('\\b'+norm(lv.id)+'\\b').test(a)||a.includes(norm(lv.name))))s+=1.5;return s}
const symTyp=e=>{if(e.ap){const P=prod(e.ap);if(P)return P.typ}for(const [k,T] of Object.entries(TYP))if(T.keys&&T.keys.includes(e.s0||e.s))return k;return null};
const symName=e=>{const S=C.SYMB.SYM[e.s];return e.ap&&prod(e.ap)?label(prod(e.ap)):(S?S.n:e.s)};

/* ================= Zuordnung ================= */
let DLG=null;// {items,fmt,quelle,rows:[{i,k,on,zu,typ}]}
function vorschlag(D){const used=new Set(),rows=[];
 D.items.forEach((P,i)=>{const n=TYP[P.typ].haupt?Math.min(8,Math.max(1,Math.round(P.menge||1))):1;for(let k=0;k<n;k++)rows.push({i,k,on:P.typ!=='set',zu:'',typ:P.typ})});
 const main=rows.filter(r=>TYP[r.typ].haupt),rest=rows.filter(r=>!TYP[r.typ].haupt&&!TYP[r.typ].zub&&r.typ!=='accessoire'),planned=new Map();// mod:sennhof: Zubehör/Accessoires nur Liste
 for(const r of main){const P=D.items[r.i],c=kandidaten(P,r.typ).filter(c=>!used.has(c.e.id));c.sort((a,b)=>b.sc-a.sc);
  if(c.length&&!falscherRaum(P,c[0].e)){r.zu='sym:'+c[0].e.id;used.add(c[0].e.id);planned.set(c[0].e.id,r.typ)}else r.zu=raumVorschlag(P)}
 for(const r of rest){const P=Object.assign({},D.items[r.i],{typ:r.typ}),c=hosts(P,planned);c.sort((a,b)=>b.sc-a.sc);r.zu=c.length&&!falscherRaum(P,c[0].e)?'an:'+c[0].e.id:raumVorschlag(P)}
 return rows}
// Raum in der Liste genannt, der Platzhalter steht aber in einem anderen Raum, und es gibt einen passenden Raum → dort platzieren
function falscherRaum(P,e){if(!P.raum&&!P.gs)return false;const r=roomOf(e);if(r&&raumPunkte(r,P.raum,P.gs)>0)return false;return(C.M.rooms||[]).some(x=>raumPunkte(x,P.raum,P.gs)>=2)}
function kandidaten(P,typ){const T=TYP[typ];if(!T.haupt)return[];return symsAll().filter(e=>T.keys.includes(e.s0||e.s)||(e.ap&&prod(e.ap)&&prod(e.ap).typ===typ)).map(e=>{const r=roomOf(e);return{e,sc:(r?raumPunkte(r,P.raum,P.gs)*10:0)+(e.ap?-3:0)+(r&&/bad|wc|dusch/i.test(r.nutz+' '+r.name)?1:0)}})}
function hosts(P,planned){const hs=hostOf(P);if(!hs)return[];return symsAll().filter(e=>{const t=planned&&planned.get(e.id)||symTyp(e);return hs.includes(t)}).map(e=>{const r=roomOf(e),t=planned&&planned.get(e.id)||symTyp(e);return{e,sc:(r?raumPunkte(r,P.raum,P.gs)*10:0)+(hs.length-hs.indexOf(t))-((e.app||[]).length?.5:0)}})}
function raumVorschlag(P){const rs=(C.M.rooms||[]).map(r=>({r,sc:raumPunkte(r,P.raum,P.gs)})).filter(x=>x.sc>0).sort((a,b)=>b.sc-a.sc);return rs.length?'raum:'+rs[0].r.id:''}
function optionen(P,typ,zu){const T=TYP[typ],o=[['',T.zub||typ==='accessoire'?'nur Liste/Kosten':'– nicht übernehmen –']];if(T.zub)return o;
 if(T.haupt||typ==='accessoire'||!T.host)o.push(['klick:','per Klick in den Plan setzen']);// mod:sennhof
 if(T.haupt)for(const c of kandidaten(P,typ))o.push(['sym:'+c.e.id,'ersetzt '+symName(c.e)+' · '+ortTxt(c.e)]);
 else for(const c of hosts(Object.assign({},P,{typ}),null))o.push(['an:'+c.e.id,'an '+symName(c.e)+' · '+ortTxt(c.e)]);
 for(const r of C.M.rooms||[])o.push(['raum:'+r.id,'im Raum platzieren: '+lvName(r.lv)+' · '+r.name]);
 if(zu&&!o.some(x=>x[0]===zu))o.push([zu,zu]);return o}
function mergeItems(neu){const L=items(),ids=[];let n=0;for(const q of neu){// mod:sennhof: in einer Offerte gleiche Art.-Nr. in mehreren Räumen → je Position ein Produkt
  let P=q.artnr&&L.find(p=>p.artnr&&p.artnr.replace(/\D/g,'')===q.artnr.replace(/\D/g,'')&&(q.pos==null||p.pos===q.pos)&&!ids.includes(p.id));
  if(P){const keep={id:P.id,cad:P.cad,uk:P.uk,kurz:P.kurz};Object.assign(P,q,keep);if(P.cad){const g=geoMeta(P.cad);if(g){P.w=g.w;P.d=g.d}}}else{P=Object.assign({id:nextId()},q);L.push(P);n++}if(!TYP[P.typ].zub)ensureSym(P);ids.push(P.id)}return ids}
function nextId(){let m=0;for(const p of items())m=Math.max(m,+String(p.id).replace(/\D/g,'')||0);return'AP'+(m+1)}
// Symbol durch Produkt ersetzen: Wandseite bleibt, Tiefe wächst in den Raum
function keepWall(es,f){const Z=C.SYMB;es=[].concat(es);const W=es.map(e=>{const [,d0]=Z.symSize(e),a=(e.rot||0)*Math.PI/180;return[Math.sin(a),Math.cos(a),d0]}).map(([s,c,d0],i)=>[s,c,[es[i].p[0]-s*d0/2,es[i].p[1]+c*d0/2]]);f();
 es.forEach((e,i)=>{const [s,c,wp]=W[i],[,d1]=Z.symSize(e);e.p=[+(wp[0]+s*d1/2).toFixed(4),+(wp[1]-c*d1/2).toFixed(4)]})}
function ersetzen(e,P){ensureSym(P);if(TYP[P.typ].haupt&&(!P.w||!P.d)){const [w0,d0]=C.SYMB.symSize(e);if(!P.w)P.w=+w0.toFixed(3);if(!P.d)P.d=+d0.toFixed(3)}// mod:sennhof: ohne Masse in der Liste (Duschrinne, WC) gilt das Mass des Platzhalters
 keepWall(e,()=>{if(!e.s0&&!String(e.s).startsWith('ap_'))e.s0=e.s;e.s='ap_'+P.id;e.ap=P.id;delete e.w})}
function zurueck(e){if(!e.ap)return;keepWall(e,()=>{e.s=e.s0||TYP[(prod(e.ap)||{}).typ||'lavabo'].base||'lavabo';delete e.ap;delete e.s0})}
function platzieren(P,r){ensureSym(P);const Z=C.SYMB,key='ap_'+P.id,poly=r.poly,taken=symsAll().filter(e=>e.lv===r.lv).map(e=>e.p);const cen=poly.reduce((s,q)=>[s[0]+q[0]/poly.length,s[1]+q[1]/poly.length],[0,0]);
 const ed=poly.map((q,i)=>[q,poly[(i+1)%poly.length]]).sort((A,B)=>Math.hypot(B[1][0]-B[0][0],B[1][1]-B[0][1])-Math.hypot(A[1][0]-A[0][0],A[1][1]-A[0][1]));
 const cur=C.M.cur;C.M.cur=r.lv;let best=null;
 try{for(const [a,b] of ed){for(const t of [.5,.25,.75]){const m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],v=[cen[0]-m[0],cen[1]-m[1]],l=Math.hypot(...v)||1,q=[m[0]+v[0]/l*.15,m[1]+v[1]/l*.15];
    const pl=Z.symPlace(q,{s:key,rot:0});if(!inPoly(pl.p,poly))continue;if(taken.some(p=>Math.hypot(p[0]-pl.p[0],p[1]-pl.p[1])<.7))continue;best=pl;break}if(best)break}}finally{C.M.cur=cur}
 if(!best)best={p:cen,rot:0};const e={id:C.nid('ZS'),lv:r.lv,s:key,ap:P.id,p:best.p,rot:best.rot||0,mir:false};C.M.symb.push(e);for(const f of C.HOOKS.symGesetzt||[])f(e);/* mod:vorwandstd */return e}
function uebernehmen(){const D=DLG;if(!D)return;const ids=mergeItems(D.items);let nE=0,nA=0,nP=0;const by=id=>symsAll().find(e=>e.id===id);
 D.items.forEach((q,i)=>{const P=prod(ids[i]);const rs=D.rows.filter(r=>r.i===i);if(rs.length)P.typ=rs[0].typ;delete P.zuI;delete P.zu});
 D.items.forEach((q,i)=>{const P=prod(ids[i]);if(TYP[P.typ].zub&&q.zuI!=null&&ids[q.zuI]&&TYP[prod(ids[q.zuI]).typ].haupt)P.zu=ids[q.zuI]});// mod:sennhof: Zubehör am Hauptapparat
 const klickQ=[];
 for(const r of D.rows){if(!r.on||!r.zu)continue;const P=prod(ids[r.i]);const [k,v]=[r.zu.slice(0,r.zu.indexOf(':')),r.zu.slice(r.zu.indexOf(':')+1)];
  if(k==='sym'){const e=by(v);if(e){ersetzen(e,P);nE++}}
  else if(k==='an'){const e=by(v);if(e){e.app=e.app||[];if(!e.app.includes(P.id))e.app.push(P.id);nA++}}
  else if(k==='raum'){const rm=(C.M.rooms||[]).find(x=>x.id===v);if(rm){platzieren(P,rm);nP++}}
  else if(k==='klick')klickQ.push(P.id)}
 C.M.apparate.quelle=D.quelle;if(D.summe!=null)C.M.apparate.summe=D.summe;if(D.bauseits)C.M.apparate.bauseits=D.bauseits;C.M.apparate.am=new Date().toISOString().slice(0,10);
 C.commit();zu();const t=[nE&&nE+' Platzhalter ersetzt',nA&&nA+' am Apparat (Armatur/Zubehör)',nP&&nP+' im Raum platziert'].filter(Boolean).join(', ');
 C.say('Apparateliste übernommen: '+(t||'nur in die Liste')+'. CAD-Dateien: Ausgabe › Apparate oder Datei hineinziehen.');if(klickQ.length)setTimeout(()=>setzenStart(klickQ),0)}

/* ================= Dialog ================= */
let box=null;
function css(){if($('#apcss'))return;const s=document.createElement('style');s.id='apcss';s.textContent=`
#apd{position:fixed;inset:0;background:#0004;display:none;align-items:center;justify-content:center;z-index:61}#apd>div{background:#fff;border-radius:14px;box-shadow:0 10px 40px #0003;padding:16px 18px;max-width:1080px;width:95vw;max-height:90vh;overflow:auto;font-size:13px}
#apd h3{margin:0 0 6px;font-size:16px}#apd textarea{width:100%;box-sizing:border-box;height:150px;font:12px/1.35 ui-monospace,monospace;border:1px solid #ddd;border-radius:8px;padding:6px}
#apd table,#apl table{width:100%;border-collapse:collapse}#apd td,#apd th,#apl td,#apl th{padding:3px 4px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}#apd th,#apl th{font-weight:600;color:#666;font-size:12px}
#apd td.n,#apl td.n,#apl th.n,#apd td.a,#apl td.a{text-align:right;white-space:nowrap}#apd td.a,#apl td.a{text-align:left}#apd select{max-width:300px;font-size:12px}#apd select.t{max-width:120px}#apd .sub,#apl .sub{color:#555;font-size:12px}#apd .warn,#apl .warn{color:#b3261e}
#apd .btns,#apl .btns{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center}#apd .go{background:var(--akzent,#1f4e79);color:#fff;border-color:var(--akzent,#1f4e79)}
.apdrop{border:2px dashed #b9c4d0;border-radius:10px;padding:10px;text-align:center;color:#555;margin:8px 0;background:#f8fafc}.apdrop.on{border-color:#0a84ff;background:#eef5ff}
#apl{position:absolute;top:10px;right:10px;bottom:10px;width:min(760px,calc(100% - 20px));background:#fff;border:1px solid var(--rand,#ddd);border-radius:12px;box-shadow:0 6px 24px #0002;z-index:6;display:flex;flex-direction:column;font-size:13px}
#apl .aph{display:flex;align-items:center;padding:8px 12px;border-bottom:1px solid var(--rand,#ddd)}#apl .aph button{margin-left:auto;border:0;background:none;font-size:18px;cursor:pointer}#apl .apb{overflow:auto;padding:10px 12px;flex:1}
#apl tr.tot td{font-weight:700;border-top:2px solid #333}#apl tr[data-apsel]{cursor:pointer}#apl tr[data-apsel]:hover{background:#f3f7fc}#apl .cadok{color:#1b7f3b}
#apd tr.sek td{background:#f3f6f9;font-weight:600;border-bottom:1px solid #dde3ea;padding-top:6px}#apd tr.zub td{color:#666;font-size:12px;border-bottom:1px solid #eee;padding-top:0}#apd tr.aus td{color:#999}#apd details{margin-top:10px}#apd summary{cursor:pointer;font-weight:600}
#apd td.pos,#apl td.pos{color:#777;font-size:12px;white-space:nowrap}#apmz{position:fixed;inset:0;background:#0005;display:flex;align-items:center;justify-content:center;z-index:63}#apmz>div{background:#fff;border-radius:12px;box-shadow:0 10px 40px #0004;padding:12px 14px;max-width:min(980px,96vw);max-height:92vh;overflow:auto;font-size:13px}
#apmz img{display:block;max-width:100%;border:1px solid #e3e3e3;margin-top:8px}#apmz h3{margin:0 0 4px;font-size:15px}#apmz .btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}a.ib{text-decoration:none;display:inline-flex;align-items:center}`;document.head.appendChild(s)}// mod:sennhof
function dlg(h){css();if(!box){box=document.createElement('div');box.id='apd';document.body.appendChild(box);box.addEventListener('click',klick);box.addEventListener('change',aendern);dropZone(box,dropDlg)}
 box.innerHTML=`<div>${h}</div>`;box.style.display='flex'}
const zu=()=>{if(box)box.style.display='none';DLG=null};
function oeffnen(){DLG=null;dlg(`<h3>Apparateliste laden</h3><p class="sub">Liste aus der Ausstellung (Sanitas Troesch o. a.): PDF, CSV oder Excel wählen bzw. hierher ziehen – oder den Text der Liste unten einfügen. Gelesen werden Raum, Artikelnummer, Bezeichnung, Hersteller, Masse, Preis und der Link zum Profishop. Das PDF «Masszeichnungen» kann gleich mit (beide zusammen hierher ziehen).</p>
 <div class="apdrop">Offerte und Masszeichnungen hierher ziehen</div>
 <div class="btns"><button class="ib go" data-apd="datei">Datei wählen …</button><span class="sub">PDF (Offerte, Masszeichnungen), CSV, XLSX, TXT – auch mehrere</span></div>
 <p style="margin:10px 0 4px">oder Text einfügen:</p><textarea data-aptxt placeholder="Bad OG&#10;6410 556.501.000  Showerpipe Hansgrohe  556.00  556.00&#10;Crometta S 240&#10;Höhe 1201 mm …"></textarea>
 <div class="btns"><button class="ib" data-apd="text">Text lesen</button><button class="ib" data-apd="zu">Abbrechen</button></div>`)}
function waehlen(acc,cb){const i=document.createElement('input');i.type='file';i.accept=acc;i.multiple=true;i.style.display='none';document.body.appendChild(i);i.addEventListener('change',()=>{const fs=[...(i.files||[])];i.remove();if(fs.length)cb(fs)});i.click()}
// mod:sennhof: mehrere Dateien (Offerte + Masszeichnungen) auf einmal
async function lesenDateien(fs){const L=fs.filter(f=>!/\.(ifc|zip)$/i.test(f.name));if(!L.length)return;const keep=DLG;dlg(`<h3>Apparateliste laden</h3><p>Lese ${L.map(f=>'«'+esc(f.name)+'»').join(', ')} …</p>`);
 let liste=null,mz=null;try{for(const f of L){const R=await listeLesen(f);if(R.msz){await mszSpeichern(R,f.name);mz=R}else if(!liste)liste={R,f}}}catch(e){return fehler(e)}
 if(liste)return zeigen(liste.R,liste.f.name);
 if(keep){DLG=keep;return tabelle()}
 if(mz){const n=mz.msz.length,m=items().filter(P=>mszOf(P)).length;C.commit();dlg(`<h3>Masszeichnungen geladen</h3><p>${n} Artikel mit Masszeichnung${items().length?`, davon ${m} Produkte aus der Apparateliste`:''}. Im Plan: Apparat rechts anklicken › «Masszeichnung ansehen».</p><div class="btns"><button class="ib go" data-apd="neu">Apparateliste laden …</button><button class="ib" data-apd="zu">Schliessen</button></div>`);renderListe()}}
const lesenDatei=f=>lesenDateien([f]);
function fehler(e){dlg(`<h3>Apparateliste laden</h3><p class="warn">${esc(e&&e.message||e)}</p><div class="btns"><button class="ib" data-apd="neu">Zurück</button><button class="ib" data-apd="zu">Schliessen</button></div>`)}
function zeigen(R,quelle){if(!R.items.length)return fehler(new Error('In der Liste wurden keine Positionen gefunden (je Position eine Artikelnummer am Zeilenanfang, oder eine Tabelle mit Spalten wie «Art.-Nr.» und «Bezeichnung»).'));
 DLG={items:R.items,fmt:R.fmt,quelle,bauseits:R.bauseits||null,notizen:R.notizen||null,summe:R.summe!=null?R.summe:null};DLG.rows=vorschlag(DLG);tabelle()}
const sekOf=P=>[P.gs,P.raum].filter(Boolean).join(' · ');
function tabelle(){const D=DLG,sum=D.items.reduce((s,p)=>s+(p.total||0),0);let h='',sek=null,nz=0;
 const zubOf=new Map(),zubRows=[];D.rows.forEach((r,j)=>{if(!TYP[r.typ].zub)return;zubRows.push(j);const P=D.items[r.i];if(P.zuI!=null){if(!zubOf.has(P.zuI))zubOf.set(P.zuI,[]);zubOf.get(P.zuI).push(P)}});
 const tsel=(j,r)=>`<select class="t" data-apt="${j}">${Object.entries(TYP).map(([k,T])=>`<option value="${k}" ${k===r.typ?'selected':''}>${esc(T.n)}</option>`).join('')}</select>`;
 const art=P=>P.link?`<a href="${esc(P.link)}" target="_blank" rel="noopener" title="Im Profishop öffnen">${esc(P.artnr||'Link')}</a>`:esc(P.artnr);
 for(const [j,r] of D.rows.entries()){if(TYP[r.typ].zub)continue;const P=D.items[r.i],ms=[P.w&&P.d?cm(P.w)+'×'+cm(P.d):'',P.h?'H '+cm(P.h):''].filter(Boolean).join(' ');
  const sk=sekOf(P);if(sk!==sek){sek=sk;const bs=(D.bauseits||[]).filter(b=>sekOf(b)===sk).map(b=>b.text);h+=`<tr class="sek"><td colspan="8">${esc(P.haus?P.haus+' · ':'')}${esc(sk||'ohne Raum')}${bs.length?` <span class="sub">· bauseits: ${esc(bs.join(', '))}</span>`:''}</td></tr>`}
  const mz=mszOf(P);
  h+=`<tr data-apr="${j}" class="${r.on?'':'aus'}"><td><input type="checkbox" data-apc="${j}" ${r.on?'checked':''}></td><td class="pos">${P.pos!=null?esc(P.pos):''}</td><td>${tsel(j,r)}</td>
   <td class="a">${art(P)}</td><td>${esc(P.bez)}${r.k?` <span class="sub">(${r.k+1}.)</span>`:''}${P.hs?`<br><span class="sub">${esc(P.hs)}</span>`:''}${mz?` <span class="sub" title="Masszeichnung Seite ${mz.seite}">· MZ</span>`:''}</td><td>${esc(ms)}</td><td class="n">${r.k?'':chf(P.total!=null?P.total:P.preis)}</td>
   <td><select data-apz="${j}">${optionen(P,r.typ,r.zu).map(([v,t])=>`<option value="${esc(v)}" ${v===r.zu?'selected':''}>${esc(t)}</option>`).join('')}</select></td></tr>`;
  const zb=!r.k&&zubOf.get(r.i);if(zb&&zb.length){nz+=zb.length;h+=`<tr class="zub"><td></td><td></td><td colspan="6">+ Zubehör (nur Liste/Kosten): ${zb.map(Z=>esc(Z.bez)+' '+chf(Z.total!=null?Z.total:Z.preis)).join(' · ')}</td></tr>`}}
 const n=D.rows.filter(r=>r.on&&r.zu).length,zr=zubRows.length;
 const zt=zr?`<details><summary>Zubehör, Ventile, Sets: ${zr} Positionen (nur Liste/Kosten)</summary><table>${zubRows.map(j=>{const r=D.rows[j],P=D.items[r.i],H2=P.zuI!=null?D.items[P.zuI]:null;
  return`<tr data-apr="${j}"><td class="pos">${P.pos!=null?esc(P.pos):''}</td><td>${tsel(j,r)}</td><td class="a">${art(P)}</td><td>${esc(P.bez)}<br><span class="sub">${esc(sekOf(P))}${H2?' · zu '+esc(H2.bez):''}</span></td><td class="n">${chf(P.total!=null?P.total:P.preis)}</td></tr>`}).join('')}</table></details>`:'';
 const MZ=C.M.apparate&&C.M.apparate.msz,mzt=MZ?`Masszeichnungen: ${MZ.list.length} Artikel («${esc(MZ.datei)}»)`:'<button class="ib" data-apd="msz">Masszeichnungen-PDF dazu laden …</button>';
 const sumT=D.summe!=null?` · Total Offerte CHF ${chf(D.summe)}${Math.abs(D.summe-sum)>.05?` <span class="warn">(Positionen CHF ${chf(sum)})</span>`:''}`:` · Summe CHF ${chf(sum)}`;
 dlg(`<h3>Apparateliste: ${D.items.length} Positionen</h3><p class="sub">${esc(D.quelle||'')} · ${esc(D.fmt)}${sumT}. Vorschlag: Produkt ↔ Platzhalter nach Raum und Typ. Häkchen und Auswahl prüfen, dann «Übernehmen».</p>
 <table><tr><th></th><th>Pos.</th><th>Typ</th><th>Art.-Nr.</th><th>Bezeichnung</th><th>Masse cm</th><th class="n">CHF</th><th>Zuordnung im Plan</th></tr>${h}</table>${zt}
 ${D.notizen&&D.notizen.length?`<p class="sub">Bemerkungen in der Offerte: ${D.notizen.map(x=>'S. '+x.seite+': «'+esc(x.text)+'»').join(' · ')}</p>`:''}
 <div class="btns"><button class="ib go" data-apd="ok">Übernehmen (${n})</button><button class="ib" data-apd="neu">Andere Liste</button><span class="sub">${mzt}</span><button class="ib" data-apd="zu">Abbrechen</button></div>
 <p class="sub">Ersetzt: das Symbol bekommt die echten Masse, Artikelnummer, Bezeichnung, Preis und Link (Wandseite bleibt). Armaturen, Showerpipe, Spiegel, Möbel und Trennwand hängen am Apparat; Zubehör (Sifon, Ventile, Garnituren) steht nur in Liste und Kosten. «per Klick in den Plan setzen»: nach «Übernehmen» in den Plan klicken.</p>`)}
async function klick(e){const b=e.target.closest('[data-apd]');if(!b){if(e.target===box)zu();return}const a=b.dataset.apd;
 if(a==='zu')return zu();if(a==='neu')return oeffnen();if(a==='datei')return waehlen('.pdf,.csv,.txt,.xlsx,.xls,.tsv',lesenDateien);
 if(a==='msz')return waehlen('.pdf',lesenDateien);
 if(a==='text'){const t=box.querySelector('[data-aptxt]').value;if(!t.trim())return C.say('Zuerst den Text der Liste einfügen.');try{zeigen(textLesen(t,'Text'),'eingefügter Text')}catch(err){fehler(err)}}
 if(a==='ok')uebernehmen()}
function aendern(e){const t=e.target,D=DLG;if(!D)return;
 if(t.dataset.apc!=null){D.rows[+t.dataset.apc].on=t.checked;tabelle()}
 else if(t.dataset.apz!=null){D.rows[+t.dataset.apz].zu=t.value;tabelle()}
 else if(t.dataset.apt!=null){const j=+t.dataset.apt,r=D.rows[j],P=D.items[r.i];r.typ=t.value;const tmp=Object.assign({},P,{typ:r.typ});
  if(TYP[r.typ].zub)r.zu='';
  else if(TYP[r.typ].haupt){const used=new Set(D.rows.filter(x=>x!==r&&x.zu.startsWith('sym:')).map(x=>x.zu.slice(4))),c=kandidaten(tmp,r.typ).filter(c=>!used.has(c.e.id)).sort((a,b)=>b.sc-a.sc);r.zu=c.length?'sym:'+c[0].e.id:raumVorschlag(tmp)}
  else{const c=hosts(tmp,null).sort((a,b)=>b.sc-a.sc);r.zu=c.length?'an:'+c[0].e.id:raumVorschlag(tmp)}tabelle()}}
function dropZone(el,cb){el.addEventListener('dragover',e=>{e.preventDefault();const z=el.querySelector('.apdrop');if(z)z.classList.add('on')});el.addEventListener('dragleave',()=>{const z=el.querySelector('.apdrop');if(z)z.classList.remove('on')});
 el.addEventListener('drop',e=>{e.preventDefault();const fs=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(fs.length)cb(fs)})}
function dropDlg(fs){const cad=fs.filter(f=>/\.(ifc|zip)$/i.test(f.name));if(cad.length&&(DLG||items().length)){if(DLG)uebernehmen();return cadDateien(cad)}lesenDateien(fs)}

/* ================= CAD (IFC, Zip) ================= */
const CADK='bzcad-sanitas-cad';let CADS=null;const GEO=new Map();
const cads=()=>{if(!CADS){try{CADS=JSON.parse(localStorage.getItem(CADK)||'{}')||{}}catch(e){CADS={}}}return CADS};
function cadSpeichern(){try{localStorage.setItem(CADK,JSON.stringify(cads()));return true}catch(e){return false}}
const geoMeta=k=>cads()[k]||null;
const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const unb64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
function geoDaten(k){if(GEO.has(k))return GEO.get(k);const m=geoMeta(k);if(!m)return null;const v=unb64(m.v,Int16Array),ix=unb64(m.i,m.i32?Uint32Array:Uint16Array);const g={v,ix};GEO.set(k,g);return g}
let WI=null;
async function ifcApi(){if(!WI)WI=(async()=>{const W=await import(WIFC+'web-ifc-api.js'),a=new W.IfcAPI();a.SetWasmPath(WIFC,true);await a.Init(undefined,true);try{a.SetLogLevel&&a.SetLogLevel(6)}catch(e){}return a})().catch(e=>{WI=null;throw e});return WI}
function ifcMeta(txt){const o={};const dec=s=>s.replace(/\\X2\\([0-9A-F]+)\\X0\\/g,(m,h)=>h.match(/.{4}/g).map(x=>String.fromCharCode(parseInt(x,16))).join(''));
 for(const m of txt.matchAll(/IFCPROPERTYSINGLEVALUE\s*\(\s*'([^']*)'\s*,[^,]*,\s*IFC(?:TEXT|LABEL|IDENTIFIER)\s*\(\s*'([^']*)'\s*\)/g)){const k=m[1].toLowerCase(),v=dec(m[2]).trim();if(!v)continue;
  if(/sku|artikelnummer|article ?number|product ?code/.test(k)&&!o.sku)o.sku=v;else if(/manufactur|hersteller|^brand( |$|name)/.test(k)&&!o.hs)o.hs=v;else if(/productname|produktname|^name/.test(k)&&!o.name)o.name=v}
 const f=txt.match(/IFC(?:FLOWTERMINAL|SANITARYTERMINAL|FURNISHINGELEMENT|BUILDINGELEMENTPROXY)\s*\(\s*'[^']*'\s*,\s*[^,]*,\s*'([^']*)'/);if(f&&!o.name)o.name=dec(f[1]);return o}
// Vereinfachen: Eckpunkte auf ein Raster ziehen (bis höchstens MAXT Dreiecke)
function vereinfachen(P,MAXT=6000){let g=.002,res=null;
 for(let it=0;it<12;it++){const map=new Map(),V=[],I=[],seen=new Set();
  for(let t=0;t<P.length;t+=9){const id=[];for(let k=0;k<3;k++){const x=P[t+k*3],y=P[t+k*3+1],z=P[t+k*3+2],key=Math.round(x/g)+','+Math.round(y/g)+','+Math.round(z/g);let j=map.get(key);if(j==null){j=V.length/3;map.set(key,j);V.push(Math.round(x*1000),Math.round(y*1000),Math.round(z*1000))}id.push(j)}
   if(id[0]===id[1]||id[1]===id[2]||id[0]===id[2])continue;const sk=[...id].sort((a,b)=>a-b).join(',');if(seen.has(sk))continue;seen.add(sk);I.push(...id)}
  res={V,I,g};if(I.length/3<=MAXT)break;g*=1.6}
 return res}
// Umriss von oben: Dreiecke rastern, Rand verfolgen, vereinfachen
function umriss(P,w,d){const c=Math.max(.003,Math.max(w,d)/160),nx=Math.ceil(w/c)+3,ny=Math.ceil(d/c)+3,G=new Uint8Array(nx*ny);const set=(i,j)=>{if(i>=0&&j>=0&&i<nx&&j<ny)G[j*nx+i]=1};
 for(let t=0;t<P.length;t+=9){const A=[P[t]/c+1,P[t+1]/c+1],B=[P[t+3]/c+1,P[t+4]/c+1],D=[P[t+6]/c+1,P[t+7]/c+1];
  const x0=Math.floor(Math.min(A[0],B[0],D[0])),x1=Math.ceil(Math.max(A[0],B[0],D[0])),y0=Math.floor(Math.min(A[1],B[1],D[1])),y1=Math.ceil(Math.max(A[1],B[1],D[1]));
  const ar=(B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0]);
  if(Math.abs(ar)>1e-9)for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){const px=i+.5,py=j+.5,w0=((B[0]-px)*(D[1]-py)-(B[1]-py)*(D[0]-px))/ar,w1=((D[0]-px)*(A[1]-py)-(D[1]-py)*(A[0]-px))/ar,w2=1-w0-w1;if(w0>=-.02&&w1>=-.02&&w2>=-.02)set(i,j)}
  for(const [p,q] of [[A,B],[B,D],[D,A]]){const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])*2)+1;for(let s=0;s<=n;s++)set(Math.floor(p[0]+(q[0]-p[0])*s/n),Math.floor(p[1]+(q[1]-p[1])*s/n))}}
 const E=new Map(),add=(a,b)=>{const k=a[0]+','+a[1];if(!E.has(k))E.set(k,[]);E.get(k).push(b)},f=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&G[j*nx+i];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!f(i,j))continue;if(!f(i,j-1))add([i,j],[i+1,j]);if(!f(i+1,j))add([i+1,j],[i+1,j+1]);if(!f(i,j+1))add([i+1,j+1],[i,j+1]);if(!f(i-1,j))add([i,j+1],[i,j])}
 const loops=[];for(const [k0] of E){while(E.get(k0)&&E.get(k0).length){let s=k0.split(',').map(Number),cur=s;const L=[cur];for(let n=0;n<1e6;n++){const k=cur[0]+','+cur[1],a=E.get(k);if(!a||!a.length)break;const nx2=a.pop();if(!a.length)E.delete(k);cur=nx2;if(cur[0]===s[0]&&cur[1]===s[1])break;L.push(cur)}if(L.length>=4)loops.push(L)}}
 const area=L=>{let s=0;for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
 const dp=(pts,tol)=>{if(pts.length<3)return pts;let mx=0,ix=0;const a=pts[0],b=pts[pts.length-1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-9;for(let i=1;i<pts.length-1;i++){const p=pts[i],dd=Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/L;if(dd>mx){mx=dd;ix=i}}return mx>tol?dp(pts.slice(0,ix+1),tol).slice(0,-1).concat(dp(pts.slice(ix),tol)):[a,b]};
 const out=[];for(const L of loops){if(Math.abs(area(L))<8)continue;let far=0,fd=0;for(let i=1;i<L.length;i++){const dd=Math.hypot(L[i][0]-L[0][0],L[i][1]-L[0][1]);if(dd>fd){fd=dd;far=i}}
  const s=dp(L.slice(0,far+1),.9).slice(0,-1).concat(dp(L.slice(far).concat([L[0]]),.9).slice(0,-1));if(s.length<3)continue;out.push(s.map(p=>[+(Math.max(0,Math.min(w,(p[0]-1)*c))).toFixed(3),+(Math.max(0,Math.min(d,(p[1]-1)*c))).toFixed(3)]))}
 out.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));return out.slice(0,12)}
async function ifcLesen(buf,datei){const a=await ifcApi();const mid=a.OpenModel(new Uint8Array(buf),{COORDINATE_TO_ORIGIN:false});const T=[];let col=null;
 try{a.StreamAllMeshes(mid,fm=>{const gs=fm.geometries;for(let i=0;i<gs.size();i++){const pg=gs.get(i),g=a.GetGeometry(mid,pg.geometryExpressID),v=a.GetVertexArray(g.GetVertexData(),g.GetVertexDataSize()),ix=a.GetIndexArray(g.GetIndexData(),g.GetIndexDataSize()),m=pg.flatTransformation;if(!col)col=pg.color;
   for(let k=0;k<ix.length;k++){const j=ix[k]*6,x=v[j],y=v[j+1],z=v[j+2];T.push(m[0]*x+m[4]*y+m[8]*z+m[12],-(m[2]*x+m[6]*y+m[10]*z+m[14]),m[1]*x+m[5]*y+m[9]*z+m[13])}if(g.delete)g.delete()}})}finally{a.CloseModel(mid)}
 if(!T.length)throw new Error('In «'+datei+'» stehen keine Körper.');
 const b=[1e18,1e18,1e18,-1e18,-1e18,-1e18];for(let i=0;i<T.length;i+=3)for(let k=0;k<3;k++){const p=T[i+k];if(p<b[k])b[k]=p;if(p>b[k+3])b[k+3]=p}
 const w=b[3]-b[0],d=b[4]-b[1],h=b[5]-b[2];
 // Wandseite: die Seite (Nord/Süd), an der die Geometrie über die grösste Höhe reicht (Montageschiene, Rückwand)
 const tol=Math.max(.02,d*.08),zr=f=>{let z0=1e9,z1=-1e9;for(let i=0;i<T.length;i+=3)if(f(T[i+1])){z0=Math.min(z0,T[i+2]);z1=Math.max(z1,T[i+2])}return z1-z0};
 const nord=zr(y=>y>b[4]-tol)>=zr(y=>y<b[1]+tol);
 const L=new Float32Array(T.length);for(let i=0;i<T.length;i+=3){L[i]=nord?T[i]-b[0]:b[3]-T[i];L[i+1]=nord?b[4]-T[i+1]:T[i+1]-b[1];L[i+2]=T[i+2]-b[2]}
 const S=vereinfachen(L),ol=umriss(L,w,d);const i32=S.V.length/3>65535;
 let txt='';try{txt=new TextDecoder('latin1').decode(new Uint8Array(buf))}catch(e){}const meta=ifcMeta(txt);
 return{w:+w.toFixed(3),d:+d.toFixed(3),h:+h.toFixed(3),v:b64(new Int16Array(S.V)),i:b64(i32?new Uint32Array(S.I):new Uint16Array(S.I)),i32,ol,ntri:S.I.length/3,n0:T.length/9,datei,name:meta.name||'',sku:meta.sku||'',hs:meta.hs||'',col:col?[col.x,col.y,col.z]:null}}
async function cadAusDatei(f){const ext=f.name.toLowerCase().split('.').pop();
 if(ext==='ifc')return[{name:f.name,buf:await f.arrayBuffer()}];
 if(ext==='zip'){const F=await import(FFLATE),z=F.unzipSync(new Uint8Array(await f.arrayBuffer()));const o=[];for(const [n,u] of Object.entries(z))if(/\.ifc$/i.test(n))o.push({name:n.split('/').pop(),buf:u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength)});
  if(!o.length)throw new Error('Im Zip «'+f.name+'» ist keine IFC-Datei ('+Object.keys(z).map(n=>n.split('.').pop()).filter((x,i,a)=>a.indexOf(x)===i).join(', ')+'). Gelesen wird IFC.');return o}
 throw new Error('«'+f.name+'»: gelesen werden IFC und Zip mit IFC (3DS, SKP, GSM, RFA kann der Browser nicht lesen).')}
const tok=s=>norm(s).replace(/[_\-.\/]+/g,' ').split(/\s+/).filter(x=>x.length>=3||/\d/.test(x));
function cadPasst(G,datei){const L=items();const nums=(datei+' '+G.sku).match(/\d{5,}/g)||[];let best=null,bs=0;
 for(const P of L){const pd=(P.artnr+' '+P.bez+' '+P.text).replace(/[ .]/g,'');let s=0;for(const n of nums)if(pd.includes(n))s+=10;
  const ft=new Set(tok(datei.replace(/\.(ifc|zip)$/i,'')+' '+G.name)),pt=tok(P.bez+' '+(P.hs||''));for(const t of pt)if(ft.has(t))s+=/\d/.test(t)?2:1.5;if(P.typ==='showerpipe'&&/showerpipe|dusch/i.test(datei+G.name))s+=1;
  if(s>bs){bs=s;best=P}}return bs>=3?best:null}
let CADQ=[];// [{G,pid}] wartet auf Bestätigung
async function cadDateien(fs){listeOeffnen(true);C.say('Lese CAD-Datei …');const msg=[];
 for(const f of fs){try{for(const x of await cadAusDatei(f)){const G=await ifcLesen(x.buf,x.name);const P=cadPasst(G,x.name);CADQ.push({G,pid:P?P.id:''})}}catch(e){msg.push(e&&e.message||String(e))}}
 CADMSG=msg.join(' ');renderListe();if(CADQ.length)C.say('CAD gelesen: '+CADQ.map(q=>q.G.datei).join(', ')+' – Zuordnung prüfen und «Übernehmen».');else if(msg.length)C.say(msg[0])}
let CADMSG='';
function cadZuordnen(j){const q=CADQ[j];if(!q)return;const P=prod(q.pid);if(!P)return C.say('Zuerst ein Produkt wählen.');const G=q.G,key='cad_'+(P.artnr||P.id).replace(/\W+/g,'')+'_'+G.datei.replace(/\W+/g,'').slice(-24);
 cads()[key]=G;GEO.delete(key);const ok=cadSpeichern();
 const users=symsAll().filter(e=>e.ap===P.id);const apply=()=>{P.cad=key;P.w=G.w;P.d=G.d;P.h3=G.h;if(!P.hs&&G.hs)P.hs=G.hs.replace(/^./,c=>c.toUpperCase())};
 keepWall(users,apply);
 CADQ.splice(j,1);C.commit();renderListe();C.say('CAD «'+G.datei+'» → '+label(P)+': '+cm(G.w)+'×'+cm(G.d)+' cm, Höhe '+cm(G.h)+' cm, Umriss im Plan, 3D-Körper ('+G.ntri+' Dreiecke).'+(ok?'':' Achtung: Speicher des Browsers voll, der 3D-Körper gilt nur bis zum Neuladen.'))}
// Produktseite abrufen (meist von Sanitas Troesch für fremde Seiten gesperrt)
async function seiteAbrufen(P){if(!P.link)return C.say('Für «'+label(P)+'» steht kein Link in der Liste.');C.say('Rufe Produktseite ab …');
 const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),8000);let html='';
 try{const r=await fetch(P.link,{signal:ac.signal});if(!r.ok)throw new Error('HTTP '+r.status);html=await r.text()}catch(e){clearTimeout(tm);P._web='gesperrt';renderListe();
  return C.say('Die Produktseite lässt sich aus dem Browser nicht abrufen (der Shop sperrt fremde Abrufe). So geht es: Link öffnen, unter «Dokumente» «CAD .zip» herunterladen und die Datei auf die Liste «Apparate» ziehen.')}
 clearTimeout(tm);const zips=[...html.matchAll(/href="([^"]+\.zip[^"]*)"/gi)].map(m=>new URL(m[1].replace(/&amp;/g,'&'),P.link).href),pdfs=[...html.matchAll(/href="([^"]+\.pdf[^"]*)"[^>]*>([^<]*)/gi)].map(m=>({u:new URL(m[1].replace(/&amp;/g,'&'),P.link).href,t:m[2].trim()}));
 const mz=pdfs.find(p=>/mass/i.test(p.t));if(mz)P.mz=mz.u;
 if(!zips.length){renderListe();return C.say('Auf der Produktseite ist keine CAD-Datei verlinkt.'+(mz?' Masszeichnung gefunden (Link in der Liste).':''))}
 try{const r=await fetch(zips[0]);const f=new File([await r.blob()],decodeURIComponent(zips[0].split('/').pop().split('?')[0]));const G=[];for(const x of await cadAusDatei(f))G.push(await ifcLesen(x.buf,x.name));CADQ.push(...G.map(g=>({G:g,pid:P.id})));renderListe()}
 catch(e){C.say('CAD-Datei der Produktseite nicht ladbar: '+(e&&e.message||e)+' – bitte herunterladen und hineinziehen.')}}

/* ================= Plan: Zubehör und Beschriftung ================= */
function attXf(host,P){const Z=C.SYMB,X=Z.symXf(host),[hw]=Z.symSize(host),pw=grund(P).w;return q=>X([hw/2-pw/2+q[0],q[1]])}
function ptsOf(q){const rr=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],el=(cx,cy,rx,ry)=>{const o=[];for(let i=0;i<32;i++){const t=i/32*2*Math.PI;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return o};
 if(q[0]==='r')return[rr(q[1],q[2],q[3],q[4]),1];if(q[0]==='l')return[q[1],!!q[2]];if(q[0]==='e')return[el(q[1],q[2],q[3],q[4]),1];if(q[0]==='c')return[el(q[1],q[2],q[3],q[3]),1];if(q[0]==='f')return[q[1],1];return[null]}
H.planDraw.push(lv=>{const M=C.M;if(!M.symb||!C.SYMB)return'';const Z=C.SYMB;let o='';const T=C.T,fs=T(1.8);
 for(const e of M.symb){if(e.lv!==lv)continue;const isS=C.sel===e.id||(C.hl&&C.hl.has(e.id)),col=Z.symCol(e,isS);
  const at=(e.app||[]).map(prod).filter(Boolean);
  for(const P of at){const X=attXf(e,P),G=grund(P);for(const q of prims(P,G.w,G.d)){const [pts,zz]=ptsOf(q);if(!pts)continue;
    o+=`<path d="${pts.map((p,i)=>(i?'L':'M')+C.P(X(p))).join('')}${zz?'Z':''}" fill="none" stroke="${col}" stroke-width="${C.lw(.13)}" stroke-dasharray="${T(1.2).toFixed(2)} ${T(.8).toFixed(2)}" pointer-events="none" data-apatt="${esc(P.id)}"/>`}}
  const main=e.ap&&prod(e.ap);if(!main&&!at.length)continue;if(fs<4.5)continue;
  const txt=[main?label(main):'',...at.map(P=>'+ '+label(P))].filter(Boolean);const [w,d]=Z.symSize(e),X=Z.symXf(e),a=(e.rot||0)*Math.PI/180,inn=[Math.sin(a),-Math.cos(a)];
  // waagrecht lesbar (SIA 400), vor der Vorderkante im Raum; Vorderkante nach Ost/West: Text daneben, sonst darunter/darüber
  const gap=C.pm(1.2),c=X([w/2,d]),seit=Math.abs(inn[0])>Math.abs(inn[1]),q0=C.W2S([c[0]+inn[0]*gap,c[1]+inn[1]*gap]),lh=fs*1.15;
  const y0=seit?q0[1]-(txt.length-1)*lh/2:inn[1]<0?q0[1]+lh*.6:q0[1]-lh*.6-(txt.length-1)*lh,anc=seit?(inn[0]>0?'start':'end'):'middle';
  txt.forEach((t,i)=>{o+=`<text x="${q0[0].toFixed(1)}" y="${(y0+i*lh).toFixed(1)}" font-size="${(fs*(i&&main?.85:1)).toFixed(2)}" font-family="${C.FONT}" text-anchor="${anc}" dominant-baseline="middle" fill="${col}" pointer-events="none" data-aplab="${e.id}">${esc(t)}</text>`})}
 return o});

// Beschriftungen nach dem Zeichnen entflechten: nicht über Raumstempel, andere Texte oder Apparate
H.planPost=H.planPost||[];H.planPost.push(()=>{try{entflechten()}catch(e){}});
function entflechten(){const svg=C.svg;if(!svg||C.viewMode!=='plan')return;const L=[...svg.querySelectorAll('text[data-aplab]')];if(!L.length)return;const sr=svg.getBoundingClientRect();if(!sr.width)return;
 const bx=el=>{const r=el.getBoundingClientRect();return{x0:r.left-sr.left,y0:r.top-sr.top,x1:r.right-sr.left,y1:r.bottom-sr.top}},ov=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0;
 const txt=[...svg.querySelectorAll('text')].filter(t=>!t.hasAttribute('data-aplab')&&!t.closest('defs,.hint,.grip')&&t.textContent.trim()).map(bx).filter(b=>b.x1>b.x0);
 const sym=[...svg.querySelectorAll('polygon[data-id^="ZS"]')].map(p=>Object.assign(bx(p),{id:p.getAttribute('data-id')}));const placed=[];const G=new Map();for(const t of L){const k=t.getAttribute('data-aplab');if(!G.has(k))G.set(k,[]);G.get(k).push(t)}
 for(const [id,ts] of G){const bs=ts.map(bx),B={x0:Math.min(...bs.map(b=>b.x0)),y0:Math.min(...bs.map(b=>b.y0)),x1:Math.max(...bs.map(b=>b.x1)),y1:Math.max(...bs.map(b=>b.y1))};
  const hin=txt.concat(sym),hit=c=>placed.some(q=>ov(c,q))||hin.some(q=>ov(c,q));if(!hit(B)){placed.push(B);continue}
  const h=(B.y1-B.y0)/ts.length+1,w=B.x1-B.x0;let best=null;
  for(let k=1;k<=8&&!best;k++)for(const [dx,dy] of [[0,k*h],[0,-k*h],[k*w*.5,0],[-k*w*.5,0],[k*w*.5,k*h],[-k*w*.5,k*h],[k*w*.5,-k*h],[-k*w*.5,-k*h]]){const c={x0:B.x0+dx,y0:B.y0+dy,x1:B.x1+dx,y1:B.y1+dy};if(c.x0<0||c.y0<0||c.x1>sr.width||c.y1>sr.height)continue;if(!hit(c)){best={c,dx,dy};break}}
  if(!best){placed.push(B);continue}for(const t of ts){t.setAttribute('x',(+t.getAttribute('x')+best.dx).toFixed(1));t.setAttribute('y',(+t.getAttribute('y')+best.dy).toFixed(1))}placed.push(best.c);
  if(Math.hypot(best.dx,best.dy)>h*1.4){// Hinweislinie zum Apparat
   const own=sym.find(q=>q.id===id),c=best.c,o=own?[(own.x0+own.x1)/2,(own.y0+own.y1)/2]:[(B.x0+B.x1)/2,(B.y0+B.y1)/2],cl=(v,a,b)=>Math.max(a,Math.min(b,v));
   const A=[cl(o[0],c.x0,c.x1),cl(o[1],c.y0,c.y1)],P=own?[cl(A[0],own.x0,own.x1),cl(A[1],own.y0,own.y1)]:o;const ln=document.createElementNS('http://www.w3.org/2000/svg','line');
   for(const [k,v] of [['x1',A[0]],['y1',A[1]],['x2',P[0]],['y2',P[1]],['stroke',ts[0].getAttribute('fill')||'#111'],['stroke-width',C.lw(.13)],['pointer-events','none'],['data-aplead',id]])ln.setAttribute(k,typeof v==='number'?v.toFixed(1):v);ts[0].parentNode.insertBefore(ln,ts[0])}}}

/* ================= 3D ================= */
const MAT3=new Map();
function mat3(chrom){const k=chrom?'c':'w';if(MAT3.has(k))return MAT3.get(k);const THREE=C.THREE,m=new THREE.MeshStandardMaterial(chrom?{color:0xd4d7db,metalness:.8,roughness:.25,side:THREE.DoubleSide}:{color:0xfafafa,metalness:0,roughness:.35,side:THREE.DoubleSide});MAT3.set(k,m);return m}
function mesh3(model3,pick,id,P,X,z0){const g=geoDaten(P.cad),meta=geoMeta(P.cad);if(!g||!meta)return false;const THREE=C.THREE,G=grund(P),kx=G.w/meta.w,ky=G.d/meta.d,v=g.v,ix=g.ix,pos=new Float32Array(ix.length*3),ids=[];
 for(let k=0;k<ix.length;k++){const j=ix[k]*3,q=X([v[j]/1000*kx,v[j+1]/1000*ky]),z=z0+v[j+2]/1000;pos[k*3]=q[0];pos[k*3+1]=z;pos[k*3+2]=-q[1]}
 for(let t=0;t<ix.length/3;t++)ids.push(id);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.computeVertexNormals();
 const base=mat3(TYP[P.typ].chrom);const m=new THREE.Mesh(geo,base);m.userData.std=base;if(C.capMat)m.userData.cap=C.capMat(base,'ap'+(TYP[P.typ].chrom?'c':'w'));m.castShadow=true;m.receiveShadow=true;m.userData.ids=ids;m.userData.sym2d=1;m.userData.apparat=P.id;m.name='apparat:'+P.id;model3.add(m);pick.push(m);return true}
function prims3Mesh(model3,pick,id,P,X,z0){const THREE=C.THREE,G=grund(P),a=[],ids=[];const ell=(cx,cy,rx,ry)=>{const o=[];for(let i=0;i<24;i++){const t=i/24*2*Math.PI;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return o};
 for(const q of prims3(P,G.w)){const poly=q[0]==='b'?[[q[1],q[2]],[q[3],q[2]],[q[3],q[4]],[q[1],q[4]]].map(X):ell(q[1],q[2],q[3],q[4]).map(X);C.prism(a,ids,id,poly,z0+q[5],z0+q[6])}
 if(!a.length)return;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.computeVertexNormals();const base=mat3(TYP[P.typ].chrom);const m=new THREE.Mesh(geo,base);m.userData.std=base;m.userData.ids=ids;m.userData.apparat=P.id;m.name='apparat:'+P.id;model3.add(m);pick.push(m)}
H.build3.push((model3,{li,pick})=>{const M=C.M;if(!M.symb||!C.SYMB)return;
 for(const e of M.symb){const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const z=M.levels[i].z;
  const P=e.ap&&prod(e.ap);if(P&&P.cad)mesh3(model3,pick,e.id,P,C.SYMB.symXf(e),z+uk(P));
  for(const pid of e.app||[]){const A=prod(pid);if(!A||!A.cad&&C.ausst&&C.ausst.hatProdukt(e,A))continue;const X=attXf(e,A);if(!(A.cad&&mesh3(model3,pick,e.id,A,X,z+uk(A))))prims3Mesh(model3,pick,e.id,A,X,z)}}});

/* ================= Eigenschaften ================= */
H.propsAdd.push((el,id)=>{if(!el||!/^ZS/.test(id)||!(el.ap||(el.app&&el.app.length)))return'';const P=el.ap&&prod(el.ap);let h='<div data-approps="1">';
 if(P){const G=grund(P),g=P.cad&&geoMeta(P.cad);h+=`<p class="ttl" style="margin-top:10px">Produkt (Apparateliste)</p><p class="sub">${esc(TYP[P.typ].n)}${P.hs?' · '+esc(P.hs):''}${P.pos!=null?' · Pos. '+esc(P.pos):''}</p>`+
  `<div class="btns" style="margin:4px 0 6px">${profi(P)?`<a class="ib" href="${esc(profi(P))}" target="_blank" rel="noopener" data-approfi>Im Profishop öffnen</a>`:''}<button class="ib" data-apa="msz">${mszOf(P)?'Masszeichnung ansehen':'Masszeichnung …'}</button></div>`+
  C.row('Art.-Nr.',`<input data-apk="artnr" value="${esc(P.artnr)}">`)+C.row('Bezeichnung',`<input data-apk="bez" value="${esc(P.bez)}">`)+C.row('Beschriftung',`<input data-apk="kurz" value="${esc(P.kurz||'')}" placeholder="${esc(kurz(Object.assign({},P,{kurz:''})))}">`)+
  C.row('Breite cm',`<input type="number" data-apk="w" value="${cm(G.w)}">`)+C.row('Tiefe cm',`<input type="number" data-apk="d" value="${cm(G.d)}">`)+(P.h?C.row('Höhe (Liste)',`<output>${cm(P.h)} cm</output>`):'')+
  C.row('Preis CHF',`<input type="number" step="0.05" data-apk="preis" value="${P.preis??''}">`)+
  C.row('CAD',g?`<output class="cadok">${esc(g.datei)} · ${cm(g.w)}×${cm(g.d)}×${cm(g.h)} cm</output>`:'<output>keins</output>')+
  `<div class="btns"><button class="ib" data-apa="cad">CAD/IFC laden</button>${P.link?'<button class="ib" data-apa="web">Seite abrufen</button>':''}<button class="ib" data-apa="zurueck">Platzhalter zurück</button></div>`}
 if(P){const Z=items().filter(Q=>Q.zu===P.id);if(Z.length)h+=`<p class="sub" style="margin:6px 0 0"><b>Zubehör</b> (Liste/Kosten): ${Z.map(Q=>esc(Q.bez)+(Q.menge>1?' '+Q.menge+'×':'')+' '+chf(Q.total!=null?Q.total:Q.preis)).join(' · ')}</p>`}// mod:sennhof
 for(const A of (el.app||[]).map(prod).filter(Boolean))h+=`<p class="sub" style="margin:6px 0 0">+ ${esc(TYP[A.typ].n)}: ${esc(label(A))} ${A.artnr?'· '+esc(A.artnr):''} ${A.preis!=null?'· CHF '+chf(A.preis):''} ${A.cad?'· CAD ✓':''} <button class="ib" data-apa="ab:${esc(A.id)}" title="vom Apparat lösen">✕</button></p>`+
  (A.typ==='showerpipe'||A.typ==='spiegel'?C.row('UK über Boden cm',`<input type="number" data-apuk="${esc(A.id)}" value="${cm(uk(A))}">`):'');
 return h+'</div>'});
document.addEventListener('change',e=>{const t=e.target;const k=t.dataset&&t.dataset.apk,ukid=t.dataset&&t.dataset.apuk;if(!k&&!ukid)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;
 if(ukid){const A=prod(ukid),v=parseFloat(String(t.value).replace(',','.'));if(A&&isFinite(v)){A.uk=v/100;C.commit()}return}
 const P=el.ap&&prod(el.ap);if(!P)return;const v=parseFloat(String(t.value).replace(',','.'));
 if(k==='w'||k==='d'){if(v>0)keepWall(symsAll().filter(x=>x.ap===P.id),()=>{P[k]=v/100})}
 else if(k==='preis'){P.preis=isFinite(v)?v:null;P.total=P.preis!=null?Math.round(P.preis*(P.menge||1)*100)/100:null}else P[k]=t.value.trim();C.commit()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-apa]');if(!b)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;const a=b.dataset.apa,P=el.ap&&prod(el.ap);
 if(a==='zurueck'){zurueck(el);C.commit();C.say('Platzhalter wiederhergestellt; das Produkt bleibt in der Liste.')}
 else if(a.startsWith('ab:')){el.app=(el.app||[]).filter(x=>x!==a.slice(3));if(!el.app.length)delete el.app;C.commit()}
 else if(a==='cad'&&P)waehlen('.ifc,.zip',async fs=>{await cadDateien(fs);const j=CADQ.findIndex(q=>!q.pid||q.pid===P.id);if(j>=0){CADQ[j].pid=P.id;cadZuordnen(j)}})
 else if(a==='web'&&P)seiteAbrufen(P)
 else if(a==='msz'&&P){if(mszOf(P))mszZeigen(P);else waehlen('.pdf',async fs=>{try{const R=await listeLesen(fs[0]);if(!R.msz)return C.say('«'+fs[0].name+'» ist kein PDF mit Masszeichnungen.');await mszSpeichern(R,fs[0].name);C.commit();mszZeigen(P)}catch(err){C.say(String(err&&err.message||err))}})}});// mod:sennhof

/* ================= Liste «Apparate» ================= */
let LOPEN=false;
function zeilen(){const R=[],used=new Set(),uz=new Set();const lvi=id=>C.M.levels.findIndex(l=>l.id===id);
 for(const e of symsAll()){const r=roomOf(e),ort=[lvName(e.lv),r?r.name:''];const put=(P,haupt)=>{used.add(P.id);R.push({e,P,lv:ort[0],raum:ort[1],typ:TYP[P.typ].n,artnr:P.artnr,bez:P.bez,hs:P.hs||'',menge:1,preis:P.preis,total:P.preis!=null?P.preis:null,link:P.link||'',cad:!!P.cad,li:lvi(e.lv)})};
  if(e.ap&&prod(e.ap)){const M=prod(e.ap);put(M);if(!uz.has(M.id)){uz.add(M.id);for(const Z of items().filter(Q=>Q.zu===M.id)){put(Z);const r=R[R.length-1];r.menge=Z.menge||1;r.total=Z.total!=null?Z.total:Z.preis!=null?Z.preis*(Z.menge||1):null}}}// mod:sennhof: Zubehör mit dem Apparat
  for(const A of (e.app||[]).map(prod).filter(Boolean))put(A)}
 R.sort((a,b)=>a.li-b.li||a.raum.localeCompare(b.raum,'de')||a.typ.localeCompare(b.typ,'de'));return{R,offen:items().filter(P=>!used.has(P.id)&&P.typ!=='set')}}
function renderListe(){const p=$('#apl');if(!p)return;const {R,offen}=zeilen(),sum=R.reduce((s,r)=>s+(r.total||0),0),so=offen.reduce((s,P)=>s+(P.total||P.preis||0),0);
 let h=R.map(r=>`<tr data-apsel="${r.e.id}"><td>${esc(r.lv)} · ${esc(r.raum)}</td><td>${esc(r.typ)}</td><td class="a">${r.link?`<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.artnr||'Link')}</a>`:esc(r.artnr)}</td><td>${esc(r.bez)}${r.hs?' <span class="sub">'+esc(r.hs)+'</span>':''}${r.cad?' <span class="cadok" title="CAD übernommen">CAD ✓</span>':''}</td><td class="n">${r.menge}</td><td class="n">${chf(r.preis)}</td><td class="n">${chf(r.total)}</td></tr>`).join('');
 h+=`<tr class="tot"><td colspan="6">Summe im Plan (BKP 251 Sanitärapparate)</td><td class="n" data-apsum>${chf(sum)}</td></tr>`;
 const q=CADQ.map((c,j)=>`<div class="btns" data-apq="${j}"><span>«${esc(c.G.datei)}» ${cm(c.G.w)}×${cm(c.G.d)}×${cm(c.G.h)} cm${c.G.sku?' · '+esc(c.G.sku):''} →</span><select data-apqp="${j}"><option value="">– Produkt wählen –</option>${items().map(P=>`<option value="${esc(P.id)}" ${P.id===c.pid?'selected':''}>${esc(label(P))}${P.artnr?' · '+esc(P.artnr):''}</option>`).join('')}</select><button class="ib go" data-apl="cadok:${j}">Übernehmen</button><button class="ib" data-apl="cadx:${j}">Verwerfen</button></div>`).join('');
 p.querySelector('.apb').innerHTML=`<div class="btns" style="margin-top:0"><button class="ib" data-apl="csv">Export CSV</button><button class="ib" data-apl="bz">Für BAUZENTRO (BKP 251)</button><button class="ib" data-apl="laden">Apparateliste laden …</button><button class="ib" data-apl="cad">CAD/IFC laden …</button></div>
  <div class="apdrop">CAD-Zip oder IFC hierher ziehen – Zuordnung über Artikelnummer bzw. Namen im Dateinamen</div>${CADMSG?`<p class="warn">${esc(CADMSG)}</p>`:''}${q}
  <p class="sub">${C.M.apparate&&C.M.apparate.quelle?'Liste: '+esc(C.M.apparate.quelle)+(C.M.apparate.am?' ('+esc(C.M.apparate.am)+')':'')+'. ':''}Live aus dem Plan. Zeile anklicken markiert den Apparat.</p>
  <table><tr><th>Geschoss · Raum</th><th>Typ</th><th>Art.-Nr.</th><th>Bezeichnung</th><th class="n">Menge</th><th class="n">Preis</th><th class="n">Total</th></tr>${R.length?h:'<tr><td colspan="7">Noch keine Apparate aus einer Liste im Plan.</td></tr>'}</table>
  ${offen.length?`<p style="margin:12px 0 4px"><b>Noch nicht im Plan</b> <span class="sub">(CHF ${chf(so)})</span></p>${offTab(offen.filter(P=>!TYP[P.typ].zub))}${offen.some(P=>TYP[P.typ].zub)?`<details style="margin-top:6px"><summary class="sub">Zubehör ohne Apparat im Plan: ${offen.filter(P=>TYP[P.typ].zub).length} Positionen</summary>${offTab(offen.filter(P=>TYP[P.typ].zub))}</details>`:''}`:''}`}
// mod:sennhof: Hauptapparate per Klick setzen, Masszeichnung, Profishop
function offTab(L){return`<table>${L.map(P=>`<tr><td class="pos">${P.pos!=null?esc(P.pos):''}</td><td>${esc([P.gs,P.raum].filter(Boolean).join(' · '))}</td><td>${esc(TYP[P.typ].n)}</td><td class="a">${profi(P)?`<a href="${esc(profi(P))}" target="_blank" rel="noopener">${esc(P.artnr||'Link')}</a>`:esc(P.artnr)}</td><td>${esc(P.bez)}${mszOf(P)?` <a href="#" data-apl="mz:${esc(P.id)}" class="sub">Masszeichnung</a>`:''}</td><td class="n">${P.menge||1}</td><td class="n">${chf(P.total!=null?P.total:P.preis)}</td>
 <td>${TYP[P.typ].zub?'':`<button class="ib" data-apl="setz:${esc(P.id)}" title="Danach in den Plan klicken">Setzen</button>`}${!TYP[P.typ].zub&&(C.M.rooms||[]).length?`<select data-apput="${esc(P.id)}"><option value="">im Raum platzieren …</option>${C.M.rooms.map(r=>`<option value="${r.id}">${esc(lvName(r.lv)+' · '+r.name)}</option>`).join('')}</select>`:''}</td></tr>`).join('')}</table>`}
function listeOeffnen(nurAuf){css();let p=$('#apl');if(p){if(nurAuf)return;p.remove();LOPEN=false;C.RB&&C.RB.render&&C.RB.render();return}LOPEN=true;p=document.createElement('div');p.id='apl';p.innerHTML='<div class="aph"><b>Apparate</b><button data-apl="x" title="Schliessen">×</button></div><div class="apb"></div>';($('#view')||document.body).appendChild(p);
 dropZone(p,fs=>cadDateien(fs));
 p.addEventListener('click',e=>{const b=e.target.closest('[data-apl]');if(b){const a=b.dataset.apl;if(a==='x'){p.remove();LOPEN=false;C.RB&&C.RB.render&&C.RB.render();return}
   if(a==='csv')return exportCsv();if(a==='bz')return exportBz();if(a==='laden')return oeffnen();if(a==='cad')return waehlen('.ifc,.zip',cadDateien);
   if(a.startsWith('setz:')){e.preventDefault();return setzenStart([a.slice(5)])}if(a.startsWith('mz:')){e.preventDefault();return mszZeigen(prod(a.slice(3)))}// mod:sennhof
   if(a.startsWith('cadok:'))return cadZuordnen(+a.slice(6));if(a.startsWith('cadx:')){CADQ.splice(+a.slice(5),1);renderListe();return}}
  if(e.target.closest('a,select,button'))return;const tr=e.target.closest('[data-apsel]');if(tr){const el=C.findAny(tr.dataset.apsel);if(el){if(el.lv!==C.M.cur){C.M.cur=el.lv}C.select(el.id);C.refresh(false)}}});
 p.addEventListener('change',e=>{const t=e.target;if(t.dataset.apqp!=null){CADQ[+t.dataset.apqp].pid=t.value;return}
  if(t.dataset.apput!=null&&t.value){const P=prod(t.dataset.apput),r=C.M.rooms.find(x=>x.id===t.value);if(P&&r){const el=platzieren(P,r);C.commit();C.say(label(P)+' im Raum «'+r.name+'» platziert. Ziehen verschiebt.');C.select(el.id)}}});
 renderListe();if(C.RB&&C.RB.render)C.RB.render()}
let LV=-1;H.refresh.push(()=>{if(LOPEN&&LV!==C.VER){LV=C.VER;renderListe()}});
const fname=e=>(C.pkGet&&C.pkGet().projnr||'projekt')+'_apparate.'+e;
function tab(){const {R}=zeilen();return[['BKP','Geschoss','Raum','Typ','Art.-Nr.','Bezeichnung','Hersteller','Menge','Preis CHF','Total CHF','Link'],...R.map(r=>['251',r.lv,r.raum,r.typ,r.artnr,r.bez,r.hs,r.menge,r.preis??'',r.total??'',r.link])]}
async function exportCsv(){const q=s=>{s=String(s);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};const t='\ufeff'+tab().map(r=>r.map(q).join(';')).join('\r\n');if(await C.dl(fname('csv'),t,'text/csv'))C.say('Apparateliste als CSV gespeichert (Excel: Semikolon).')}
function bzJson(){const {R}=zeilen(),PK=C.pkGet?C.pkGet():{};const pos=R.map(r=>({bkp:'251',text:(r.typ+' '+r.bez).trim(),artnr:r.artnr,hersteller:r.hs,raum:r.lv+' · '+r.raum,menge:r.menge,einheit:'Stk',preis:r.preis,betrag:r.total,link:r.link,bauteilIds:[r.e.id]}));
 return JSON.stringify({format:'bauzentro-kv-1',quelle:'BAUZENTRO CAD – Apparateliste'+(C.M.apparate&&C.M.apparate.quelle?' ('+C.M.apparate.quelle+')':''),projekt:PK.projekt,projnr:PK.projnr,datum:new Date().toISOString().slice(0,10),waehrung:'CHF',mwst:'gemäss Liste',positionen:pos,total:Math.round(pos.reduce((s,p)=>s+(p.betrag||0),0)*100)/100},null,1)}
async function exportBz(){if(await C.dl(fname('json').replace('.json','_bkp251.json'),bzJson(),'application/json'))C.say('Apparate für BAUZENTRO gespeichert (BKP 251, Format bauzentro-kv-1). Erscheinen auch unter «Kosten nach BKP».')}
// Kosten nach BKP (mod:austausch): je Produkt eine Zeile BKP 251
H.kostenZeilen=H.kostenZeilen||[];H.kostenZeilen.push(put=>{const {R}=zeilen();for(const r of R)put('AP:'+r.P.id+':'+r.e.id,'251',('Sanitärapparat '+r.typ+' '+(r.artnr?r.artnr+' ':'')+label(r.P)).trim(),'Stk',r.preis||0,r.menge||1,[r.e.id])});

/* ================= mod:sennhof – Masszeichnungen, Profishop, per Klick setzen ================= */
// Masszeichnungen-PDF: Zuordnung im Modell (Art.-Nr. → Seite/Ausschnitt), das PDF selbst im Browser (IndexedDB), nicht im Modell
let MZBUF=null,MZDOC=null;
const idb=()=>new Promise((ok,no)=>{try{const r=indexedDB.open('bzcad-sanitas',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}});
async function idbPut(k,v){try{const db=await idb();await new Promise((ok,no)=>{const t=db.transaction('pdf','readwrite');t.objectStore('pdf').put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})}catch(e){}}
async function idbGet(k){try{const db=await idb();return await new Promise((ok,no)=>{const q=db.transaction('pdf').objectStore('pdf').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}catch(e){return null}}
async function mszSpeichern(R,datei){const M=C.M;if(!M.apparate)M.apparate={items:[]};M.apparate.msz={datei,am:new Date().toISOString().slice(0,10),list:R.msz};
 MZBUF=R.buf.slice(0);MZDOC=null;await idbPut('msz',{datei,buf:R.buf.slice(0)});
 for(const P of items()){const m=mszOf(P);if(m&&!P.link&&m.link)P.link=m.link}}
function mszOf(P){const L=C.M&&C.M.apparate&&C.M.apparate.msz&&C.M.apparate.msz.list;if(!L||!P||!P.artnr)return null;const z=ziffern(P.artnr);return z.length>=8?L.find(m=>ziffern(m.artnr)===z)||null:null}
async function mszDoc(){if(MZDOC)return MZDOC;if(!MZBUF){const o=await idbGet('msz');if(o&&o.buf&&(!C.M.apparate.msz||o.datei===C.M.apparate.msz.datei))MZBUF=o.buf}if(!MZBUF)return null;
 const lib=await pdfLib();MZDOC=await lib.getDocument({data:new Uint8Array(MZBUF.slice(0)),isEvalSupported:false,standardFontDataUrl:PDFJS.replace(/build\/$/,'standard_fonts/')}).promise;return MZDOC}
async function mszBild(m){const doc=await mszDoc();if(!doc)return null;const pg=await doc.getPage(m.seite),sc=2.2,vp=pg.getViewport({scale:sc}),cv=document.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
 const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);await pg.render({canvasContext:g,viewport:vp}).promise;
 const H=pg.view[3],y0=Math.max(0,(H-m.y0)*sc),y1=Math.min(cv.height,(H-m.y1)*sc),x0=30*sc,x1=cv.width-25*sc,o=document.createElement('canvas');o.width=Math.round(x1-x0);o.height=Math.max(10,Math.round(y1-y0));
 o.getContext('2d').drawImage(cv,-x0,-y0);return o.toDataURL('image/png')}
const profi=P=>P?(P.link||(mszOf(P)||{}).link||(/^\d{4} \d{3}\.\d{3}\.\d{3}$/.test(P.artnr||'')?'https://profishop.sanitastroesch.ch/business/search?q='+ziffern(P.artnr):'')):'';
function profiOeffnen(P){const u=profi(P);if(!u)return C.say('Für «'+label(P)+'» ist kein Link vorhanden.');window.open(u,'_blank','noopener');C.say('Profishop: '+u)}
async function mszZeigen(P){const m=mszOf(P);css();let o=$('#apmz');if(o)o.remove();
 if(!m){C.say(C.M.apparate&&C.M.apparate.msz?'Für «'+label(P)+'» steht keine Masszeichnung im geladenen PDF.':'Noch keine Masszeichnungen geladen: Einfügen › Apparateliste laden und das PDF «Masszeichnungen» wählen oder hineinziehen.');return}
 o=document.createElement('div');o.id='apmz';const u=profi(P);
 o.innerHTML=`<div><h3>Masszeichnung ${esc(m.artnr)} · ${esc(m.name||P.bez)}</h3><p class="sub" style="margin:0">${esc(C.M.apparate.msz.datei)}, Seite ${m.seite}${P.w&&P.d?' · Grundmass im Plan '+cm(grund(P).w)+'×'+cm(grund(P).d)+' cm':''}</p><div data-mzimg><p>Lade Masszeichnung …</p></div>
 <div class="btns">${u?`<a class="ib" href="${esc(u)}" target="_blank" rel="noopener" data-approfi>Im Profishop öffnen</a>`:''}<button class="ib" data-mzx>Schliessen</button></div></div>`;document.body.appendChild(o);
 o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-mzx]'))o.remove()});
 try{const src=await mszBild(m);const box2=o.querySelector('[data-mzimg]');if(!box2)return;box2.innerHTML=src?`<img src="${src}" alt="Masszeichnung ${esc(m.artnr)}" data-mzok>`:`<p class="warn">Das PDF «${esc(C.M.apparate.msz.datei)}» ist in diesem Browser nicht mehr gespeichert – bitte erneut laden (Einfügen › Apparateliste laden).</p>`}
 catch(e){const b2=o.querySelector('[data-mzimg]');if(b2)b2.innerHTML=`<p class="warn">Masszeichnung nicht darstellbar: ${esc(e&&e.message||e)}</p>`}}
// Rechtsklick auf einen Apparat
H.ctx=H.ctx||[];H.ctx.push((el,id)=>{const e=typeof el==='string'?C.findAny(el):el;if(!e||!/^ZS/.test(e.id||id||''))return[];const P=e.ap&&prod(e.ap);if(!P)return[];
 const o=[{t:'Masszeichnung ansehen',f:()=>mszZeigen(P)}];if(profi(P))o.push({t:'Im Profishop öffnen',f:()=>profiOeffnen(P)});return o});
// Hauptapparate per Klick setzen (aus dem Dialog «per Klick in den Plan setzen» oder der Liste «Noch nicht im Plan»)
let SETZ=null,SETZP=null;
function setzenStart(ids){ids=ids.filter(id=>prod(id));if(!ids.length)return;SETZ={q:ids};SETZP=null;if(C.viewMode!=='plan'&&C.setView)try{C.setView('plan')}catch(e){}
 C.say('In den Plan klicken: «'+label(prod(ids[0]))+'» setzen (an der Wand richtet es sich aus).'+(ids.length>1?' Danach '+(ids.length-1)+' weitere.':'')+' Esc bricht ab.')}
H.down.push((e,p)=>{if(!SETZ||C.viewMode!=='plan'||(e&&e.button>0))return false;const P=prod(SETZ.q[0]);if(!P){SETZ=null;return false}ensureSym(P);
 const pl=C.SYMB.symPlace(p,{s:'ap_'+P.id,rot:0}),el={id:C.nid('ZS'),lv:C.M.cur,s:'ap_'+P.id,ap:P.id,p:pl.p,rot:pl.rot||0,mir:false};C.M.symb.push(el);SETZ.q.shift();let zus='';for(const f of H.symGesetzt||[])zus+=f(el)||'';/* mod:vorwandstd */
 const next=SETZ.q.length?prod(SETZ.q[0]):null;if(!next){SETZ=null;SETZP=null}C.commitSel(el.id);C.say(label(P)+' gesetzt.'+zus+(next?' Jetzt «'+label(next)+'» setzen (Esc = fertig).':' Ziehen verschiebt, Leertaste dreht.'));return true});
H.move.push((e,p)=>{if(!SETZ||C.viewMode!=='plan'||!p)return false;SETZP=p;C.renderPlan();return false});
H.keys.push((e,k)=>{if(SETZ&&(k==='escape'||e.key==='Escape')){SETZ=null;SETZP=null;C.renderPlan();C.say('Setzen beendet.');return true}return false});
H.planDraw.push(lv=>{if(!SETZ||!SETZP||!C.SYMB)return'';const P=prod(SETZ.q[0]);if(!P)return'';const pl=C.SYMB.symPlace(SETZP,{s:'ap_'+P.id,rot:0}),G=C.SYMB.geoS({s:'ap_'+P.id,p:pl.p,rot:pl.rot||0,mir:false});
 return'<g pointer-events="none" data-apsetz="1">'+G.L.map(l=>`<path d="${l.pts.map((q,i)=>(i?'L':'M')+C.P(q)).join('')}${l.zu?'Z':''}" fill="none" stroke="#0a84ff" stroke-width="${C.lw(l.thin?.13:.25)}"/>`).join('')+'</g>'});

/* ================= Anmeldung ================= */
const IC='<path d="M5 4h10l4 4v12H5z"/><path d="M8 11h8M8 15h5"/><circle cx="17.5" cy="17.5" r="3" fill="#fff"/><path d="M16 17.5h3M17.5 16v3"/>';
const IC2='<path d="M4 10h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M12 10V5h3"/><path d="M9 21h6"/>';
if(C.RB){C.RB.extra.push(()=>({tab:'Einfügen',group:'Apparate',icon:IC,label:'Apparateliste laden',title:'Apparateliste aus der Ausstellung (Sanitas Troesch o. a.): PDF, CSV, Excel oder Text → Produkte ersetzen die Platzhalter im Plan',run:oeffnen}));
 C.RB.extra.push(()=>({tab:'Ausgabe',group:'Listen',icon:IC2,label:'Apparate',title:'Sanitärapparate aus der Liste: Raum, Typ, Art.-Nr., Preis, Summe – CSV und BAUZENTRO (BKP 251); CAD/IFC hineinziehen',run:()=>listeOeffnen(),on:()=>LOPEN}))}
C.EINFUEGEN=(C.EINFUEGEN||[]).concat([{id:'imp:apparate',name:'Apparateliste (Sanitas Troesch) …',info:'PDF, CSV, Excel oder Text',run:oeffnen}]);
H.commands.push(s=>{if(/^(apparateliste( laden)?|sanitas( troesch)?|apparate laden)$/.test(s)){setTimeout(oeffnen,0);return'Apparateliste laden: Datei wählen oder Text einfügen.'}
 if(/^(apparate|apparateliste zeigen|sanitärapparate)$/.test(s)){setTimeout(()=>listeOeffnen(true),0);return'Liste «Apparate» geöffnet.'}return null});
C.sanitas={pdfSeiten,pdfZeilen,ausZeilen,ausTabelle,textLesen,listeLesen,ifcLesen,umriss,vereinfachen,typOf,masse,oeffnen,listeOeffnen,cadDateien,cadZuordnen,seiteAbrufen,prod,items,geoMeta,label,uk,grund,get DLG(){return DLG},get SETZ(){return SETZ},get CADQ(){return CADQ}};
