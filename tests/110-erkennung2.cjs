// Erkennung alter Pläne, zweite Runde (Christian 19.12.2026: «Der Plan hat zum Beispiel eine zweiläufige Stege. Türen sind
// echt gut verzeichnet … Fenster sind ein bisschen spezieller, weil das vorne dran Fensterfront ist»).
// Erfundener Scan 1:50 / 200 dpi: Türen mit Bogen (auch zweiflüglig), Fenster mit Leibungen, Fensterfront mit Pfosten und
// Fenstertür, zweiläufige Treppe mit Podest, Masse, Raumnamen, Rauschen, leicht schief.
const {oeffnen}=require('./hilfe.cjs');const path=require('path');
const FX=f=>path.join(__dirname,'fixtures',f);
const fail=m=>{throw new Error(m)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
const ev=f=>p.evaluate(f);
await p.selectOption('#proj','leer');await p.waitForTimeout(300);
await p.click('[data-t="unterlage"]');await p.waitForTimeout(200);
{const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await f.setFiles(FX('scan-erkennung2.png'))}
await p.waitForSelector('image[data-ul]');
await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.walls.length,null,{timeout:90000});// mod:unterlage2 erkannt gleich beim Laden
const d=await ev(()=>{const D=UNTERLAGE.det,u=UNTERLAGE.cur(),T=D.open.filter(o=>o.kind==='tuer'&&!o.art),F=D.open.filter(o=>o.kind==='fenster');
 return{msst:u.msst,src:u.calSrc,w:D.walls.length,tu:T.length,dbl:T.filter(o=>o.dbl&&o.hp).length,hp:T.filter(o=>o.hp).length,
  fe:F.filter(o=>!o.front).length,ff:F.filter(o=>o.front).map(o=>o.wd),fft:D.open.filter(o=>o.front&&o.kind==='tuer').length,
  db:D.open.filter(o=>o.art).length,st:D.stairs.map(s=>({typ:s.typ,n:s.n,runs:(s.runs||[]).length})),
  pr:D.walls.filter(w=>w.pruef).length+D.open.filter(o=>o.pruef).length}});
console.log('erkannt',JSON.stringify(d));
if(d.msst!==50||d.src!=='auto')fail('Massstab nicht 1:50 erkannt');
if(d.w<5)fail('zu wenig Wände '+d.w);
if(d.tu<3||d.hp<3)fail('Türen mit Bogen fehlen '+d.tu);if(d.dbl<1)fail('zweiflüglige Tür fehlt');
if(d.fe<3)fail('Fenster fehlen '+d.fe);
if(d.ff.length<4||!d.ff.every(x=>Math.abs(x-.8)<=.08))fail('Fensterfront: Felder '+JSON.stringify(d.ff));if(d.fft<1)fail('Fenstertür in der Front fehlt');
if(!d.st.some(s=>s.typ==='U'&&s.runs===2))fail('zweiläufige Treppe fehlt '+JSON.stringify(d.st));
if(d.db>1)fail('Fehlalarm Durchbruch '+d.db);if(d.pr>2)fail('zu viele «?» '+d.pr);
// Läufe in der Vorschau eingezeichnet, ohne Klickfläche
if(!await ev(()=>{const q=[...document.querySelectorAll('[data-dst="lauf"]')];return q.length===2&&q.every(e=>e.getAttribute('pointer-events')==='none')}))fail('Läufe in der Vorschau');
await p.screenshot({path:'/tmp/cadtest-erk2-1.png'});
// Übernehmen: U-Treppe, Öffnungen als Bestand
await p.click('[data-u="ok"]');await p.waitForTimeout(500);
const m=await ev(()=>{const M=CAD.M,S=M.stairs||[];return{w:M.walls.length,b:M.walls.every(w=>w.ph==='b'),o:M.open.length,ob:M.open.every(o=>o.ph==='b'),
 tu:M.open.filter(o=>o.kind==='tuer').length,st:S.map(s=>({f:s.fx&&s.fx.form,dr:s.fx&&s.fx.dr,au:s.fx&&s.fx.au,n1:s.fx&&s.fx.n1,w:s.w,ph:s.ph,pr:!!s.pruef}))}});
console.log('übernommen',JSON.stringify(m));
if(m.w<5||!m.b)fail('Wände nicht als Bestand');if(m.o<10||!m.ob)fail('Öffnungen '+m.o);if(m.tu<4)fail('Türen '+m.tu);
const u=m.st.find(s=>s.f==='U');if(!u)fail('keine U-Treppe übernommen');
if(Math.abs(u.w-1)>.15)fail('Laufbreite '+u.w);if(!(u.au>=0&&u.au<=.3))fail('Treppenauge '+u.au);if(!u.n1||u.n1<5)fail('Stufen Lauf 1 '+u.n1);
if(u.ph!=='b'||!u.pr)fail('Treppe nicht als Bestand mit Prüfhinweis');
await p.screenshot({path:'/tmp/cadtest-erk2-2.png'});
// rückgängig: alles weg
for(let i=0;i<3&&await ev(()=>CAD.M.walls.length);i++){await p.keyboard.press('Control+z');await p.waitForTimeout(200)}
if(await ev(()=>CAD.M.walls.length+(CAD.M.stairs||[]).length))fail('rückgängig');
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
