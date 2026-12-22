// mod:buerostd – Bürostandards des CAD zentral im BAUZENTRO (Christian 22.12.2026: «Grundlagen sind dann für jedes Projekt
// gleich oder einfach nur immer für das eine Projekt? Weil wenn ich das dort anpassen und es nur immer für ein Projekt ist, dann
// macht es keinen Sinn. Wenn ich noch eine Frage habe … dann soll die überall dann vorkommen»).
// Bisher lagen die Bürostandards nur im Browser (localStorage): Bauteiltypen/Aufbauten «bzcad-typen», Bürodaten im Plankopf
// «bzcad-buero», Plankopfvorlage «bzcad-vorlage». Dieses Modul gleicht diese drei mit BAUZENTRO ab (Brücke buero.holen/sichern →
// /api/cad/buero, je Büro und Schlüssel mit Version, faag-automate docs/CAD-IM-BAUZENTRO.md; der Weg gehört dem Thread «Projektstart», Schlüssel typen/buero/vorlage):
// 1. Beim Start holen; liegt im BAUZENTRO noch nichts, geht der Browser-Stand einmal hinein (Übernahme).
// 2. Ändert sich hier einer der drei Werte, geht er nach 1.5 s ins BAUZENTRO, nur auf die Version, auf der dieses Fenster aufbaut.
//    Hat inzwischen jemand anders gespeichert (409), wird nichts überschrieben: der neuere Stand kommt herein, die eigenen geänderten
//    Typen werden darauf gesetzt und nochmals gesendet; so geht keine Änderung verloren und keine wird still überschrieben.
// 3. Beim Zurückkehren ins Fenster (Fokus) und alle 2 Minuten den neuesten Stand holen.
// Ohne BAUZENTRO (GitHub Pages, Datei) bleibt alles wie bisher im Browser.
// Ob ein Projekt einen geänderten Bürostandard übernimmt, entscheidet die Person (mod/typen.js, Hinweis «Bürostandard geändert»).
const C=window.CAD,H=C.HOOKS;
const TEILE={typen:'bzcad-typen',buero:'bzcad-buero',vorlage:'bzcad-vorlage',geltypen:'bzcad-geltypen'/* Geländertypen, mod:gelbau */};
const MK='bzcad-buero-std';// Merkzettel je Teil {v Version im BAUZENTRO, s Inhalt beim letzten Abgleich}
const jp=s=>{try{return s?JSON.parse(s):null}catch(e){return null}};
const lsG=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
const api=()=>{const b=C.bauzentro||window.BZ_BRUECKE;return b&&b.buero||null};
const ist=v=>v&&typeof v==='object'&&!Array.isArray(v);
const lok=t=>{const v=jp(lsG(TEILE[t]));return ist(v)?v:{}};
const S={v:{},s:{},am:null,von:null,laeuft:{},nochmal:{},fehler:null,bereit:false};
(()=>{const m=jp(lsG(MK));if(ist(m)&&ist(m.v)){S.v=m.v;S.s=m.s||{}}})();
const merken=()=>lsS(MK,JSON.stringify({v:S.v,s:S.s}));
const sOf=t=>S.s[t]||'{}',vOf=t=>+S.v[t]||0;
let NEU=false;
function anzeigen(){if(!NEU)return;NEU=false;try{C.typen&&C.typen.sync&&C.typen.sync()}catch(e){}C.refresh?C.refresh():C.renderPlan&&C.renderPlan()}
// was sich gegenüber dem letzten Abgleich geändert hat (null = gelöscht)
function unterschied(a,b){const d={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(JSON.stringify(a[k])!==JSON.stringify(b[k]))d[k]=k in b?b[k]:null;return d}
function darauf(t,wert,eig){const o=JSON.parse(JSON.stringify(ist(wert)?wert:{}));for(const [k,v] of Object.entries(eig||{})){if(v===null)delete o[k];else o[k]=v}return o}
// Stand aus dem BAUZENTRO übernehmen, eigene noch nicht gesendete Änderungen darauf setzen; true = danach senden
function einlesen(t,srv){const l=lok(t),ls=JSON.stringify(l);let eig={};
 if(vOf(t)>0&&ls!==sOf(t))eig=unterschied(jp(sOf(t))||{},l);/* hier geändert, noch nicht gesendet */
 else if(vOf(t)===0&&ls!=='{}'){const w=ist(srv.wert)?srv.wert:{};for(const [k,v] of Object.entries(l))if(!(k in w))eig[k]=v}/* dieser Browser kommt dazu: was nur hier liegt, kommt dazu */
 S.v[t]=srv.version;S.s[t]=JSON.stringify(ist(srv.wert)?srv.wert:{});const neu=darauf(t,srv.wert,eig),ns=JSON.stringify(neu);
 if(ns!==ls){lsS(TEILE[t],ns==='{}'?null:ns);NEU=true}merken();return Object.keys(eig).length>0}
async function holen(){const a=api();if(!a)return;let j;try{j=await a.holen()}catch(e){S.fehler=(e&&e.message)||String(e);return}S.fehler=null;
 const W=(j&&(j.werte||j))||{};
 for(const t of Object.keys(TEILE)){if(S.laeuft[t])continue;const srv=W[t]&&W[t].version?W[t]:null;const ls=JSON.stringify(lok(t));
  if(!srv){if(ls!=='{}'&&(vOf(t)===0||ls!==sOf(t)))senden(t,'Die Bürostandards dieses Browsers sind jetzt im BAUZENTRO und gelten an jedem PC.');continue}
  if(srv.version===vOf(t)){if(ls!==sOf(t))senden(t);continue}
  if(einlesen(t,srv))senden(t)}
 S.bereit=true;anzeigen()}
async function senden(t,msg){const a=api();if(!a)return;if(S.laeuft[t]){S.nochmal[t]=true;return}S.laeuft[t]=true;const wert=lok(t),s=JSON.stringify(wert);
 try{const st=await a.sichern(t,wert,vOf(t));S.v[t]=st.version;S.am=st.am;S.von=st.von;S.s[t]=s;merken();S.fehler=null;if(msg)C.say(msg)}
 catch(e){S.laeuft[t]=false;
  if(e&&e.status===409&&e.aktuell){einlesen(t,e.aktuell);anzeigen();C.say('Bürostandards: '+(e.aktuell.von||'jemand')+' hat inzwischen auch etwas geändert. Beides ist jetzt drin.');return senden(t)}
  S.fehler=(e&&e.message)||String(e);C.say('Bürostandards konnten nicht ins BAUZENTRO gespeichert werden ('+S.fehler+'). Sie bleiben in diesem Browser und gehen beim nächsten Mal mit.');return}
 S.laeuft[t]=false;if(S.nochmal[t]){S.nochmal[t]=false;senden(t)}}
let T=0;const plane=()=>{if(T)return;T=setTimeout(()=>{T=0;for(const t of Object.keys(TEILE))if(JSON.stringify(lok(t))!==sOf(t))senden(t)},1500)};
const offen=()=>Object.keys(TEILE).some(t=>JSON.stringify(lok(t))!==sOf(t));
H.refresh.push(()=>{if(api()&&S.bereit&&offen())plane()});
// Änderungen, die ohne Neuzeichnen geschehen (Plankopf-Dialog), fängt der Zeitgeber
setInterval(()=>{if(api()&&S.bereit&&offen())plane()},5000);
setInterval(()=>{if(document.visibilityState==='visible')holen()},120000);
window.addEventListener('focus',()=>holen());
H.start.push(()=>{if(api())holen()});
setTimeout(()=>{if(api()&&!S.bereit)holen()},1500);
C.bueroStd={get stand(){return{versionen:Object.assign({},S.v),am:S.am,von:S.von,fehler:S.fehler,bereit:S.bereit,zentral:!!api()}},holen,senden};
