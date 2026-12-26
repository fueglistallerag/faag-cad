// mod:leiste – kurze Leiste «Zeichnen», Zahnrad (ein-/ausblenden, Reihenfolge, bleibt nach Neuladen), Galerie mit Bildern,
// Klick setzt ein Fenster, Doppelklick öffnet den Typ-Dialog, Vorhangfassade über Wand, Garagentor über Tür-Galerie.
const {oeffnen}=require('./hilfe.cjs');
const fs=require('fs');fs.mkdirSync('/tmp/ls',{recursive:true});
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const W=t=>p.waitForTimeout(t);
 const reihe=()=>p.evaluate(()=>[...document.querySelectorAll('#rb .rbp[data-rbp="0"] .rbg .rbb:not(#lsMehr)')].sort((a,b)=>(a.id==='lsGear')-(b.id==='lsGear')).map(b=>b.querySelector('span').textContent.replace(/\u00ad/g,'')).join(','));
 await p.click('#rb [data-rbtab="0"]');await W(150);
 const r0=await reihe();console.log(r0);
 ok(r0==='Messen,Vermassen,Raum,Wand,Freiform,Fenster,Tür,Treppe,Bauteil,Dach,Zeichnen,Bibliothek,Stutzen / Verlängern,Abrunden,Abbruch,Bauteiltypen,Text,Beschriftung,Kote,Achsraster,Hilfslinie,Referenzlinie,Schnittlinie,Detail,Kamera,Kanalleitung,Wolke,Änderungsliste,Freeze,Baueingabe,Listen,Fensterplan,Fenster fürs Devis,Beläge fürs Devis,Eigenschaften übertragen,Leiste anpassen','kurze Reihe: '+r0);
 ok(await p.evaluate(()=>!!document.querySelector('[data-pb="tm:vf"]')&&!!document.querySelector('[data-pb="k+:"]')&&[...document.querySelectorAll('[data-rbx]')].some(b=>/Garagentor/.test(b.textContent))),'ausgeblendete Knöpfe bleiben im Hintergrund (Suchfeld, Befehle)');
 await p.screenshot({path:'/tmp/ls/leiste.png',clip:{x:0,y:30,width:1100,height:110}});

 // 1. Zahnrad: Einbauteile einblenden, Tür ausblenden, Reihenfolge ↑
 await p.click('#lsGear');await W(200);
 ok(await p.evaluate(()=>document.querySelector('#lsDlg.on')&&document.querySelectorAll('#lsDlg li svg').length>=15),'Dialog mit allen Werkzeugen und Symbol');
 await p.screenshot({path:'/tmp/ls/dialog.png'});
 await p.click('#lsDlg [data-lsc="t:einbau"]');await W(150);
 await p.click('#lsDlg [data-lsc="t:tuer"]');await W(150);
 await p.click('#lsDlg li[data-lsr="t:ff"] [data-lsm="-1"]');await W(150);
 let r1=await reihe();console.log(r1);ok(/Einbauteile/.test(r1)&&!/Tür,/.test(r1)&&/^Messen,Vermassen,Raum,Freiform,Wand/.test(r1),'Einbauteile ein, Tür aus, Freiform vor Wand');
 // ziehen: Zeichnen ganz nach vorn
 await p.dragAndDrop('#lsDlg li[data-lsr="t:zeichnen"] .grip','#lsDlg li[data-lsr="t:room"]');await W(200);
 r1=await reihe();console.log(r1);ok(/^(Messen,Vermassen,)?Zeichnen,(Messen,Vermassen,)?Raum/.test(r1),'Ziehen ändert die Reihenfolge');
 await p.click('#lsDlg .pri');await W(150);
 await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await W(900);
 await p.click('#rb [data-rbtab="0"]');await W(150);
 const r2=await reihe();console.log(r2);ok(r2===r1,'bleibt nach Neuladen');
 await p.click('#lsGear');await W(150);await p.click('#lsDlg [data-lsstd]');await W(150);await p.click('#lsDlg .pri');await W(150);
 ok(await reihe()===r0,'«Standard» setzt zurück');

 // 2. Galerie Fenster: Bilder je Eintrag, Klick wählt und setzt ein Fenster in eine Wand
 await p.click('[data-lsgal="fenster"]');await W(200);
 const g=await p.evaluate(()=>{const t=[...document.querySelectorAll('#lsGal.on .lsgi')];return{n:t.length,svg:t.filter(b=>b.querySelector('svg')).length,txt:t.map(b=>b.querySelector('span').textContent)}});
 console.log(g.txt.join(' | '));ok(g.n>=8&&g.svg===g.n,'Fenster-Galerie: '+g.n+' Einträge, jedes mit Bild');
 await p.screenshot({path:'/tmp/ls/gal-fenster.png'});
 await p.click('#lsGal .lsgi:has-text("Fenster 100/140")');await W(400);
 ok(await p.evaluate(()=>CAD.tool==='fenster'&&CAD.ftpl==='F100'&&!document.querySelector('#lsGal.on')),'Klick wählt «Fenster 100/140», Galerie zu');
 const box=await p.locator('#svg').boundingBox();
 await p.evaluate(()=>{__cad.pv.cx=7;__cad.pv.cy=3;__cad.pv.s=45;__cad.renderPlan()});await W(100);
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 const n0=await p.evaluate(()=>CAD.M.open.length);let hit=null;
 for(let x=1;x<13&&!hit;x+=.4){await p.mouse.move(...await S(x,-.15));await W(30);if(await p.evaluate(()=>CAD.preview&&CAD.preview.type==='open'&&!CAD.preview.bad))hit=x}
 ok(hit!=null,'freie Stelle in der Südwand bei x='+hit);
 await p.mouse.click(...await S(hit,-.15));await W(250);
 const nf=await p.evaluate(()=>{const o=CAD.M.open[CAD.M.open.length-1];return{n:CAD.M.open.length,tpl:o.tpl,w:o.w}});
 ok(nf.n===n0+1&&nf.tpl==='F100'&&Math.abs(nf.w-1)<1e-6,'Fenster 100/140 in der Wand gesetzt');
 await p.keyboard.press('Escape');await W(100);

 // 3. Doppelklick in der Galerie öffnet den Typ-Dialog (derselbe wie «Typ bearbeiten …» im Plan)
 await p.click('[data-lsgal="fenster"]');await W(200);
 await p.dblclick('#lsGal .lsgi:has-text("Drehkipp mit Stulp")');await W(300);
 ok(await p.evaluate(()=>!!document.querySelector('#ftDlg')&&/DrehKipp/.test(document.querySelector('#ftDlg [data-ftd-sel].on').textContent)),'Doppelklick: Fenster- und Türtypen mit diesem Typ');
 ok(await p.evaluate(()=>document.querySelectorAll('#ftDlg [data-ftd-sel] svg').length>=4),'Typenliste im Dialog mit Symbol');
 await p.screenshot({path:'/tmp/ls/ftdlg.png'});
 await p.click('#ftDlg [data-ftd="x"]');await W(150);
 // Vorlage → Typ: Doppelklick auf «Badfenster 60/60»
 await p.click('[data-lsgal="fenster"]');await W(200);
 await p.dblclick('#lsGal .lsgi:has-text("Badfenster 60/60")');await W(300);
 ok(await p.evaluate(()=>{const on=document.querySelector('#ftDlg [data-ftd-sel].on');return on&&/Badfenster 60\/60/.test(on.textContent)&&CAD.ftpl.startsWith('FT_')}),'Vorlage wird beim Bearbeiten zum Typ');
 await p.click('#ftDlg [data-ftd="x"]');await W(150);
 // Schnellfeld im Plan: «Typ bearbeiten …» öffnet denselben Dialog
 await p.keyboard.press('Escape');await p.keyboard.press('v');await W(100);
 const fp=await S(hit,-.15);await p.mouse.dblclick(...fp);await W(400);
 ok(await p.evaluate(()=>!!document.querySelector('#fmQuick [data-lsfq]')),'Schnellfeld mit «Typ bearbeiten …»');
 await p.click('#fmQuick [data-lsfq]');await W(300);
 ok(await p.evaluate(()=>!!document.querySelector('#ftDlg')&&!document.querySelector('#fmQuick')),'«Typ bearbeiten …» öffnet die Fenster- und Türtypen');
 await p.click('#ftDlg [data-ftd="x"]');await W(150);

 // 4. Tür-Galerie: Garagentor
 await p.click('[data-lsgal="tuer"]');await W(200);
 ok(await p.evaluate(()=>[...document.querySelectorAll('#lsGal .lsgi')].every(b=>b.querySelector('svg'))),'Tür-Galerie mit Bildern');
 await p.screenshot({path:'/tmp/ls/gal-tuer.png'});
 await p.click('#lsGal .lsgi:has-text("Garagentor Sektional")');await W(300);
 ok(await p.evaluate(()=>CAD.tool==='einbau'&&!document.querySelector('#eakat.on')),'Garagentor über Tür-Galerie gewählt (Werkzeug Einbauteile)');
 await p.keyboard.press('Escape');await W(100);

 // 5. Vorhangfassade über Wand: Galerie und Wandtypen links
 await p.click('[data-lsgal="wand"]');await W(200);
 await p.screenshot({path:'/tmp/ls/gal-wand.png'});
 await p.click('#lsGal .lsgi:has-text("Vorhangfassade")');await W(300);
 ok(await p.evaluate(()=>CAD.tool==='vorh'),'Vorhangfassade über Wand-Galerie');
 await p.keyboard.press('Escape');await p.keyboard.press('w');await W(200);
 ok(await p.evaluate(()=>!!document.querySelector('#topt [data-lsvf]')&&document.querySelectorAll('#topt .tpl.lsic svg').length>=10),'Wandtypen links mit Symbol, Eintrag Vorhangfassade');
 await p.click('#topt [data-lsvf]');await W(200);ok(await p.evaluate(()=>CAD.tool==='vorh'),'Vorhangfassade über die Wandtypen');
 await p.keyboard.press('Escape');

 // 6. Bauteil-Galerie: Stütze rund, Briefkasten; Dach-Galerie: Walmdach
 await p.click('[data-lsgal="bauteil"]');await W(200);await p.screenshot({path:'/tmp/ls/gal-bauteil.png'});
 await p.click('#lsGal .lsgi:has-text("Stütze rund")');await W(300);
 ok(await p.evaluate(()=>CAD.tool==='bauteil'&&!!document.querySelector('#topt [data-bm="stuetze_r"].on')),'Stütze rund über Bauteil-Galerie');
 ok(await p.evaluate(()=>!!document.querySelector('#topt [data-bm="stuetze_r"] svg')),'Bauteilliste links mit Symbol');
 await p.click('[data-lsgal="bauteil"]');await W(200);await p.click('#lsGal .lsgi:has-text("Briefkasten eingelassen")');await W(300);
 ok(await p.evaluate(()=>CAD.tool==='einbau'),'Briefkasten über Bauteil-Galerie');
 await p.keyboard.press('Escape');
 await p.click('[data-lsgal="dach"]');await W(200);await p.screenshot({path:'/tmp/ls/gal-dach.png'});
 await p.click('#lsGal .lsgi:has-text("Walmdach")');await W(300);
 ok(await p.evaluate(()=>CAD.M.roof.typ==='walm'&&CAD.sel==='DACH'),'Walmdach über Dach-Galerie');
 await p.keyboard.press('Control+z');await W(150);
 await p.click('[data-lsgal="symbol"]');await W(200);await p.screenshot({path:'/tmp/ls/gal-symbol.png'});
 const ns=await p.evaluate(()=>document.querySelectorAll('#lsGal .lsgi svg').length);ok(ns>=10,'Symbol-Galerie mit Bildern ('+ns+')');
 await p.keyboard.press('Escape');await W(100);ok(await p.evaluate(()=>!document.querySelector('#lsGal.on')),'Esc schliesst die Galerie');
 // Taste E geht weiter
 await p.mouse.move(box.x+400,box.y+300);await p.keyboard.press('e');await W(200);ok(await p.evaluate(()=>CAD.tool==='einbau'),'Taste E (Einbauteile) bleibt');
 await p.keyboard.press('Escape');
}catch(e){console.log(e.message.startsWith('FEHLER')?e.message:'FEHLER '+e.stack)}
console.log('errs',errs);await zu()})();
