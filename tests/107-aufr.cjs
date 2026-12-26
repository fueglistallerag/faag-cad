// Doppelungen weg (Christian 17.12.2026: «das haben wir zweimal drin …, die Daten kommen von dort und müssen wir nicht noch mal drin haben»):
// Kopfzeile ohne «Export ▾», kein «Geografischer Norden» (dafür «Plan drehen»), kein Register Ansicht, Fassade ohne N/O/S/W-Knöpfe,
// Listen mit einer Kopfzeile, Stifte und Muster unter Datei › Einstellungen, Verlauf ohne Namensabfrage.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:920}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const vis=s=>ev(s=>[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'}).length,s);
const cmd=async q=>{await p.fill('#cmd',q);await p.press('#cmd','Enter');await W(350);return (await p.textContent('#ans')).trim()};
try{
// ---------- 1. Kopfzeile ----------
let r=await ev(()=>{const h=document.querySelector('header');const v=e=>e&&e.getBoundingClientRect().width>0;
 return{exp:v(document.querySelector('#exp')),txt:[...h.querySelectorAll('button')].filter(v).map(b=>b.textContent.trim()),blatt:v(document.querySelector('#blatt')),mk:!!h.querySelector('#hgmb'),mkBar:!!document.querySelector('#stbar #hgmb')}});
ok(!r.exp&&!r.txt.some(t=>/^Export/.test(t)),'Kopfzeile ohne «Export ▾»: '+r.txt.join(' | '));
ok(!r.blatt,'Knopf «Planblatt» oben weg (mod:projektwahl: Planblatt links und in der Planauswahl oben)');ok(!r.mk&&r.mkBar,'Mengen/Kosten nur in der Statusleiste');
await p.screenshot({path:'/tmp/aufr-kopf.png',clip:{x:0,y:0,width:1440,height:160}});
// ---------- 2. Register ----------
const tabs=await ev(()=>[...document.querySelectorAll('#rb [data-rbtab]')].map(b=>b.textContent));
ok(!tabs.includes('Ansicht')&&tabs.includes('Zeichnen')&&!tabs.includes('Beschriften')&&!tabs.includes('Ändern')&&tabs.includes('Import/Export'),'kein Register «Ansicht»: '+tabs.join(', '));
const alle=await ev(()=>[...document.querySelectorAll('#rb .rbb')].map(b=>b.textContent.replace(/\u00ad/g,'').trim()));
ok(!alle.some(t=>/Geografischer Norden/.test(t)),'kein Schalter «Geografischer Norden»');
{const st=await ev(()=>[...document.querySelectorAll('#rb .rbb')].filter(b=>b.textContent.replace(/\u00ad/g,'').trim()==='Stifte und Muster').map(b=>b.closest('.rbp').dataset.rbp));ok(st.length===1&&st[0]==='6','«Stifte und Muster» nur im Register Grundlagen (mod:menue7) '+st.join())}
ok(alle.filter(t=>/^Schnitt/.test(t)).length===1&&alle.includes('Schnittlinie'),'Schnitt genau einmal: «Schnittlinie» ('+alle.filter(t=>/Schnitt/.test(t)).join('|')+')');
ok(!alle.includes('Variante aus diesem Stand')&&!alle.includes('Bauablauf 4D'),'Variante aus diesem Stand und Bauablauf 4D nicht mehr in der Leiste');
const ib=await ev(()=>{const i=[...document.querySelectorAll('#rb [data-rbtab]')].find(b=>b.textContent==='Zeichnen').dataset.rbtab;return [...document.querySelectorAll(`#rb [data-rbp="${i}"] .rbb`)].map(b=>b.textContent.replace(/\u00ad/g,'').trim())});
ok(ib.includes('Schnittlinie')&&ib.includes('Detail'),'Schnittlinie und Detail unter Zeichnen (ein Register, Christian 26.12.2026)');
const ix=await ev(()=>{const i=[...document.querySelectorAll('#rb [data-rbtab]')].find(b=>b.textContent==='Import/Export').dataset.rbtab;return [...document.querySelectorAll(`#rb [data-rbp="${i}"] .rbb`)].map(b=>b.textContent.replace(/\u00ad/g,'').trim())});
ok(!ix.includes('Planblatt')&&ix.includes('PDF')&&ix.includes('Drucken'),'Export ohne «Planblatt», mit PDF/Drucken: '+ix.join(' | '));
// Export über das Register (echter Klick)
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#rb [data-rbk="ex:svg"]')]);ok(/\.svg$/.test(d.suggestedFilename()),'Register Export › SVG lädt herunter');
// ---------- 3. Plan drehen ----------
await ev(()=>{CAD.setLevel('EG');CAD.fitPlan();CAD.renderPlan()});await W(200);
ok(await ev(()=>!document.querySelector('#svg [data-pk2nord]')),'ohne Drehung kein Nordpfeil im Plan (Parzelle oben = Norden)');
let a=await cmd('plan drehen 20');console.log('   ',a);
r=await ev(()=>{const n=document.querySelector('#svg [data-pk2nord]');const g=document.querySelector('#vcube svg>g');return{rot:CAD.VROT,pr:CAD.M.planRot,nw:n&&+n.dataset.nordwinkel,cube:g&&g.getAttribute('transform')}});
ok(r.rot===20&&r.pr===20,'«plan drehen 20» dreht den Plan '+JSON.stringify(r));
ok(r.nw!=null&&Math.abs(r.nw+20)<0.6,'Nordpfeil folgt (zeigt 20° nach links) '+r.nw);ok(/rotate\(-20\)/.test(r.cube||''),'Würfel folgt '+r.cube);
await p.screenshot({path:'/tmp/aufr-gedreht.png'});
// Rechtsklick in den leeren Plan
const box=await p.locator('#svg').boundingBox();
const leer=await ev(([x0,y0,w,h])=>{for(let y=y0+60;y<y0+h-60;y+=17)for(let x=x0+40;x<x0+w-150;x+=17){const e=document.elementFromPoint(x,y);if(e&&e.closest('#svg')&&!e.closest('[data-id],[data-sec],[data-pk2nord],[data-tx],text'))return[x,y]}return null},[box.x,box.y,box.width,box.height]);
await p.mouse.click(leer[0],leer[1],{button:'right'});await p.waitForSelector('#kxMenu');
const mt=await p.textContent('#kxMenu');ok(/Plan drehen …/.test(mt)&&/Plan gerade/.test(mt),'Rechtsklick in den leeren Plan: «Plan drehen …», «Plan gerade»');
await p.click('#kxMenu .it:has-text("Plan drehen …")');await p.waitForSelector('#cfFrage input');
ok(await p.inputValue('#cfFrage input')==='20','Rückfrage zeigt den aktuellen Winkel');
await p.fill('#cfFrage input','-15');await p.click('#cfFrage [data-f="ok"]');await W(250);
ok(await ev(()=>CAD.VROT===-15),'Plan drehen … −15° über die Rückfrage');
{const b=await ev(()=>{const r=document.querySelector('#svg [data-pk2nord] circle').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.mouse.click(b[0],b[1])}await W(250);ok(await ev(()=>CAD.VROT===0&&!CAD.M.planRot),'Nordpfeil anklicken: Plan wieder gerade');
a=await cmd('geografischer norden');ok(/nicht gedreht/.test(a)&&await ev(()=>CAD.VROT===0),'«geografischer norden» ohne gedrehte Georeferenz: nichts zu tun');
// Planblatt bleibt gerade
await cmd('plan drehen 30');await p.evaluate(()=>document.querySelector('#blatt').click());await W(500);ok(await ev(()=>CAD.viewMode==='layout'&&CAD.VROT===30),'Planblatt offen, Grundriss-Drehung bleibt gemerkt');
await ev(()=>{CAD.M.sheets=[];CAD.M.curSheet=null;CAD.commit()});await p.click('[data-pb="l:EG"]');await W(300);await cmd('plan gerade');ok(await ev(()=>CAD.VROT===0),'«plan gerade»');
// ---------- 4. Fassade ohne N/O/S/W-Knöpfe ----------
await p.click('#vcube [data-vc="ost"]');await W(400);
r=await ev(()=>({vm:CAD.viewMode,ans:CAD.M.ans,n:[...document.querySelectorAll('#etb button')].filter(b=>/^(Nord|Ost|Süd|West)$/.test(b.textContent.trim())).length}));
ok(r.vm==='ansicht'&&r.ans==='ost'&&r.n===0,'Fassade Ost über den Würfel, keine Knöpfe Nord/Ost/Süd/West '+JSON.stringify(r));
await p.screenshot({path:'/tmp/aufr-fassade.png'});
await p.click('#vcube [data-vc="top"]');await W(300);
// ---------- 5. Listen: eine Kopfzeile ----------
await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#lstTabs',{state:'visible'});
for(const t of ['kosten','mengen','apparate','tuer','raum']){await p.click(`#lstTabs [data-lst="${t}"]`);await W(250);
 const h=await ev(()=>{const v=e=>e&&e.getBoundingClientRect().height>0;return{kopf:['#lsP>.lsh','#mgp>.mgh','#apl>.aph','#axp>.axh'].filter(s=>v(document.querySelector(s))).length,
  x:[...document.querySelectorAll('#view button')].filter(b=>v(b)&&b.textContent.trim()==='×').length}});
 ok(h.kopf===0&&h.x===1,'Liste '+t+': nur die Reiterleiste, genau ein × '+JSON.stringify(h))}
await p.screenshot({path:'/tmp/aufr-listen.png'});
await p.click('#lstTabs .x');await W(200);ok(!(await p.isVisible('#lstTabs'))&&!(await p.$('#lsP')),'× schliesst die Listen');
// ---------- 6. Stifte und Muster im Register Grundlagen › Büro (mod:menue7) ----------
await p.click('[data-rbk="x:Grundlagen/Stifte und Muster"]');await p.waitForSelector('#pk2St',{state:'visible'});ok(true,'Stifte und Muster öffnen aus Grundlagen › Büro');
await p.screenshot({path:'/tmp/aufr-stifte.png'});await p.keyboard.press('Escape');await W(150);
await ev(()=>{const d=document.querySelector('#pk2St');if(d&&d.offsetParent)d.style.display='none'});
a=await cmd('stifte');ok(/Stifte und Muster/.test(a),'Befehl «stifte» bleibt');await ev(()=>{const d=document.querySelector('#pk2St');if(d)d.style.display='none'});
// ---------- 7. Statusleiste: 4D und + Variante ----------
ok(await vis('#stbar [data-st="4d"]')===1,'Statusleiste: 4D');
await p.click('#stbar [data-st="4d"]');await W(300);ok(/Bauablauf 4D/.test(await p.textContent('#side')),'4D öffnet den Bauablauf');
const opt=await ev(()=>[...document.querySelectorAll('#vsel2 option')].map(o=>o.textContent));ok(opt.includes('+ Variante …')&&!opt.includes('+ Neue Variante'),'Feld Variante: «+ Variante …» '+opt.join('|'));
await p.selectOption('#vsel2','+');await p.waitForSelector('#cfFrage input');ok(await p.inputValue('#cfFrage input')==='B','Name-Vorschlag B');
await p.click('#cfFrage [data-f="ok"]');await W(300);ok(await ev(()=>CAD.M.av==='B'&&CAD.M.variants.includes('B')&&document.querySelector('#vsel2').value==='B'),'«+ Variante …» zweigt Variante B ab');
await p.selectOption('#vsel2','x');await W(300);ok(await ev(()=>CAD.M.av==='Basis'),'Variante B wieder gelöscht');
// ---------- 8. Verlauf ohne Namensabfrage ----------
await p.click('[data-rbk="x:Grundlagen/Einstellungen"]');await p.evaluate(()=>{if(CAD.grundlagen&&CAD.grundlagen.offen)CAD.grundlagen.schliessen()});/* mod:menue7 Feld Grundlagen (öffnet mit dem Register) zu */await p.click('#einstDlg [data-es="edit"]');await p.fill('#einstDlg [data-esf="name"]','Christian Füglistaller');await p.click('#einstDlg [data-es="ok"]');await W(200);
await ev(()=>{CAD.fitPlan();CAD.renderPlan()});const b2=await p.locator('#svg').boundingBox();await p.mouse.click(b2.x+30,b2.y+320);/* Fokus aus dem Befehlsfeld */
await p.click('#rb .tool[data-t="room"]');await p.mouse.click(b2.x+b2.width-140,b2.y+b2.height*.55);await p.mouse.click(b2.x+b2.width-60,b2.y+b2.height*.55+80);await W(600);await p.keyboard.press('Escape');
await p.screenshot({path:'/tmp/aufr-raum.png'});const last=await ev(()=>CAD.team.H.entries.at(-1));ok(last&&last.user==='Christian Füglistaller','Verlauf: Name = angemeldeter Benutzer ('+(last&&last.user)+')');
r=await ev(()=>({inp:!!document.querySelector('#tmName'),t:(document.querySelector('#tmVu')||{}).textContent||''}));
ok(!r.inp,'keine Eingabe «Dein Name» im Verlauf');
// ---------- 9. Hilfe ----------
await p.click('#hbtn');await W(150);const hl=await p.textContent('#help');
ok(/Plan drehen/.test(hl)&&/Jede Funktion an einem Ort/.test(hl)&&!/Geografischer Norden»/.test(hl)&&!/Name einmal eingeben/.test(hl),'Hilfe nachgeführt');
await p.keyboard.press('Escape');
}catch(e){errs.push('FEHLER '+e.message);console.log(e)}
console.log('errs',errs);await zu()})();
