// KI-Befehl mit Vorschau, Bürostandards, Grundriss-Vorschläge (ohne window.claude: lokale Befehle, regelbasiert)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fail=[];const ok=(c,m)=>{if(!c){fail.push(m);console.log('FEHLER',m)}};
const cmd=async q=>{await p.click('#cmd');await p.fill('#cmd',q);await p.press('#cmd','Enter');await p.waitForTimeout(400);return p.textContent('#ans')};
const nOpen=()=>p.evaluate(()=>CAD.M.open.length);
// 1) Vorschau: Fenster-Befehl ändert erst nach «Ausführen»
const n0=await nOpen();let a=await cmd('Fenster 120/140 in die Südwand von Zimmer 1');console.log('1',a);
ok(await p.isVisible('#kiPrev'),'Vorschau sichtbar');ok((await p.textContent('#kiPrev')).includes('Ich werde'),'Plan-Text');ok(await nOpen()===n0,'noch nicht ausgeführt');
ok(await p.evaluate(()=>document.querySelectorAll('#svg .kighost polygon').length>0),'Geistbild');
await p.screenshot({path:'/tmp/cadtest-ki1.png'});
await p.click('#kiGo');await p.waitForTimeout(400);ok(await nOpen()===n0+1,'ausgeführt');
ok((await p.textContent('#kiHist')).includes('KI: 1 Fenster gesetzt'),'Verlauf mit Bezeichnung');
// Rückgängig über den Verlauf: ein Schritt
await p.click('[data-kiu]');await p.waitForTimeout(400);ok(await nOpen()===n0,'rückgängig ein Schritt');
// 2) Abbrechen mit Esc
await cmd('Wand von 20/0 bis 26/0 bis 26/4 AW36');ok(await p.isVisible('#kiPrev'),'Vorschau Wand');const w0=await p.evaluate(()=>CAD.M.walls.length);
await p.keyboard.press('Escape');await p.waitForTimeout(300);ok(!(await p.isVisible('#kiPrev')),'abgebrochen');ok(await p.evaluate(()=>CAD.M.walls.length)===w0,'nichts geändert');
// Enter auf leerer Zeile führt aus
await cmd('Wand von 20/0 bis 26/0 bis 26/4 AW36');await p.click('#cmd');await p.press('#cmd','Enter');await p.waitForTimeout(400);ok(await p.evaluate(()=>CAD.M.walls.length)===w0+2,'Wandzug per Enter');
// Raum Polygon, Treppe, Werkzeug, Befehle
await cmd('Raum Polygon 30/0 34/0 34/3 32/4 30/4 Atelier');await p.click('#kiGo');await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.M.rooms.some(r=>r.name==='Atelier'&&r.poly.length===5)),'Raum Polygon');
await cmd('Treppe bei 22/2 nach Norden Breite 110');await p.click('#kiGo');await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.M.stairs.some(s=>Math.abs(s.w-1.1)<1e-6)),'Treppe');
a=await cmd('Werkzeug Abbruch');ok(await p.evaluate(()=>CAD.tool==='abbr'),'Werkzeug per Text');await p.keyboard.press('Escape');
a=await cmd('Befehle');ok(a.includes('Raum Polygon'),'Befehlsliste');
ok(await p.evaluate(()=>['wand_zeichnen','raum_polygon','planblatt_neu','variante','werkzeug_waehlen','grundriss_vorschlaege'].every(n=>CAD.TOOLDEFS.some(t=>t.name===n))),'TOOLDEFS');
// 3) Bürostandards
await p.click('[data-pb="ki:sk"]');await p.waitForTimeout(300);ok(await p.isVisible('#kiSk'),'Editor offen');
ok(await p.evaluate(()=>document.querySelectorAll('#kiSk .kisl li').length>=9),'Startbestand');
await p.click('#kiSk [data-sk="+"]');await p.fill('#kiSkT','Fenster innen');await p.selectOption('#kiSkA','Fenster');await p.click('#kiSkX');await p.keyboard.type('Testweise innen bündig.\nFensterlage = innen bündig\nGangbreite = 130 cm');await p.waitForTimeout(500);
ok((await p.textContent('#kiSkP')).includes('innen bündig'),'Parameter erkannt');await p.screenshot({path:'/tmp/cadtest-ki2.png'});
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#kiSkM')]);const md=require('fs').readFileSync(await d.path(),'utf8');ok(md.includes('## Fenster innen')&&md.includes('_Bereich: Fenster_'),'Markdown-Export');
const [d2]=await Promise.all([p.waitForEvent('download'),p.click('#kiSkJ')]);const js=JSON.parse(require('fs').readFileSync(await d2.path(),'utf8'));ok(js.skills.length>=9,'JSON-Export');
// Import (Markdown)
require('fs').writeFileSync('/tmp/ki-import.md','# Bürostandards\n\n## Plankopf\n_Bereich: Plan_\n\nLogo rechts oben, Projektnummer gross.\n');
await p.setInputFiles('#kiSkF','/tmp/ki-import.md');await p.waitForTimeout(400);ok((await p.textContent('#kiSk')).includes('Plankopf'),'Import');
await p.click('#kiSkC');
// Voreinstellung wirkt: neues Fenster innen bündig
await cmd('Fenster 100/140 in die Nordwand von Zimmer 1');await p.click('#kiGo');await p.waitForTimeout(400);
console.log('lage',await p.evaluate(()=>CAD.M.open.filter(o=>o.kind==='fenster').map(o=>o.id+o.lage).join(' ')),await p.textContent('#ans'));ok(await p.evaluate(()=>{const f=CAD.M.open.filter(o=>o.kind==='fenster').sort((a,b)=>+b.id.slice(1)-+a.id.slice(1))[0];return f.lage==='innen'}),'Fensterlage aus Standard');
// 4) Grundriss-Vorschläge
await p.click('[data-pb="ki:gr"]');await p.waitForTimeout(400);ok(await p.isVisible('#kiGr'),'Dialog');
await p.check('input[name=kigrm][value=rect]');await p.fill('#kiGrB_','13');await p.fill('#kiGrT_','10');await p.fill('#kiGrP','4.5 Zimmer, 2 Bäder, offene Küche');await p.click('#kiGrGo');await p.waitForTimeout(500);
const nv=await p.evaluate(()=>document.querySelectorAll('.kigrc').length);console.log('Varianten',nv,await p.evaluate(()=>[...document.querySelectorAll('.kigrc')].map(c=>c.innerText.replace(/\n/g,' | ')).join('\n')));ok(nv>=3&&nv<=5,'3–5 Varianten');
await p.screenshot({path:'/tmp/cadtest-ki3.png'});
const v0=await p.evaluate(()=>CAD.M.variants.length);await p.click('[data-gtake="0"]');await p.waitForTimeout(800);
const st=await p.evaluate(()=>({av:CAD.M.av,v:CAD.M.variants.length,r:CAD.M.rooms.filter(r=>r.lv===CAD.M.cur).map(r=>r.name),o:CAD.M.open.length,chk:[...document.querySelectorAll('#checks *')].map(e=>e.textContent).join(' ').slice(0,300)}));console.log(st);
ok(st.v===v0+1&&st.av!=='Basis','als Variante');ok(st.r.includes('Gang')&&st.r.filter(n=>/^Zimmer/.test(n)).length===3,'Räume');
ok((await p.textContent('#kiHist')).includes('Grundriss-Variante'),'Verlauf Grundriss');
await p.screenshot({path:'/tmp/cadtest-ki4.png'});
// aus Aussenwänden (Basis-Geschoss)
await cmd('Variante Basis');await cmd('OG');await p.click('[data-pb="ki:gr"]');await p.waitForTimeout(300);await p.check('input[name=kigrm][value=walls]');await p.fill('#kiGrP','3.5 Zimmer, 1 Bad');await p.click('#kiGrGo');await p.waitForTimeout(400);
console.log(await p.textContent('#kiGrI'));const nv2=await p.evaluate(()=>document.querySelectorAll('.kigrc').length);ok(nv2>=1,'Vorschläge aus Wänden');
await p.screenshot({path:'/tmp/cadtest-ki5.png'});
if(nv2){await p.click('[data-gtake="0"]');await p.waitForTimeout(800);await p.screenshot({path:'/tmp/cadtest-ki6.png'});ok(await p.evaluate(()=>CAD.M.av!=='Basis'),'Variante 2')}
console.log('fehler',fail);if(fail.length)errs.push(...fail);console.log('errs',errs);await zu()})();
