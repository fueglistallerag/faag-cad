// mod:typen – Bauteiltyp-Katalog: Wand-/Decken-/Dach-/Untersichtstypen, Typ-Editor, Rechtsklick › Typ wechseln,
// Deckentyp je Geschoss mit Schichten im Schnitt, Untersicht je Raum gestrichelt, Bodenaufbau = Nettofläche, Export/Import
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 let box=await p.locator('#svg').boundingBox();
 const view=async(x,y,s)=>{await p.evaluate(([x,y,s])=>{__cad.pv.cx=x;__cad.pv.cy=y;__cad.pv.s=s;__cad.renderPlan()},[x,y,s]);await p.waitForTimeout(100)};
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 const pick=async t=>{await p.locator('#kxMenu .it',{hasText:t}).first().click();await p.waitForTimeout(150)};
 const rclick=async(x,y)=>{await p.mouse.click(...await S(x,y),{button:'right'});await p.waitForTimeout(150)};

 // 1) Katalog: alle Vorgaben von Marc, alte Kürzel lesbar
 const k=await p.evaluate(()=>({wt:Object.keys(CAD.WT),all:Object.values(CAD.typen.all()).map(d=>d.cat+':'+d.k)}));
 for(const x of ['AW36','AW38','IW15','IW20','LW10','AWZ','AWU','AWB','AWC','AWS','GS12','GS24','GS35','IB10','IB175','IC25','HLU','HFA','HIW12','HDS','HWP'])ok(k.wt.includes(x),'Wandtyp '+x);
 for(const x of ['decke:D28S','decke:D28','decke:DUG','decke:DBK','decke:DFU','dach:DAG','dach:DAK','dach:DST','unter:UAD','unter:UGK'])ok(k.all.includes(x),'Typ '+x);
 ok(await p.evaluate(()=>CAD.WT.AWB.layers.map(l=>l[2]).join('/')==='Backstein/Steinwolle'&&CAD.WT.AWB.putz[0]>0),'Schichten mit Bezeichnung, Putz nur als Angabe');

 // 2) Wand: Rechtsklick › Typ wechseln › Aussen › AW 37 BS
 await view(5,4,60);await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 await rclick(5.2,0);
 await pick('Typ wechseln');await pick('Aussen');await pick('AW 37 BS');
 ok(await p.evaluate(()=>CAD.M.walls.find(w=>w.id==='W1').type==='AWB'),'Wand W1 ist jetzt AW 37 BS (Backstein 15 / Steinwolle 22)');
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);
 ok(await p.evaluate(()=>CAD.M.walls.find(w=>w.id==='W1').type==='AW36'),'Ctrl+Z holt den alten Typ');

 // 3) Typ-Editor über die Leiste: duplizieren, umbenennen, Schicht dazu, Dicke tippen, umsortieren, entfernen
 await p.click('.rbb[title^="Bauteiltypen"]');await p.waitForTimeout(200);
 ok(await p.locator('#tyDlg').isVisible(),'Typ-Editor offen');
 await p.click('#tyDlg [data-tk="AWB"]');await p.click('#tyDlg [data-ta="dup"]');await p.waitForTimeout(150);
 const nk=await p.evaluate(()=>Object.keys(CAD.M.typen||{})[0]);ok(/^PW\d/.test(nk),'Kopie '+nk+' im Projekt');
 await p.fill('#tyDlg input[data-f="name"]','Aussenwand Backstein 17.5 / Steinwolle 20');await p.press('#tyDlg input[data-f="name"]','Tab');
 await p.fill('#tyDlg input[data-f="kurz"]','AW 37.5 BS');await p.press('#tyDlg input[data-f="kurz"]','Tab');
 await p.fill('#tyDlg tr[data-li="0"] input[data-f="t"]','17.5');await p.press('#tyDlg tr[data-li="0"] input[data-f="t"]','Tab');
 await p.fill('#tyDlg tr[data-li="1"] input[data-f="t"]','20');await p.press('#tyDlg tr[data-li="1"] input[data-f="t"]','Tab');
 await p.click('#tyDlg [data-ta="lyadd"]');await p.waitForTimeout(100);
 await p.selectOption('#tyDlg tr[data-li="2"] select[data-f="m"]','holz');
 await p.fill('#tyDlg tr[data-li="2"] input[data-f="n"]','Lattung');await p.press('#tyDlg tr[data-li="2"] input[data-f="n"]','Tab');
 await p.click('#tyDlg tr[data-li="2"] [data-la="up"]');await p.waitForTimeout(100);
 let t=await p.evaluate(k=>CAD.WT[k],nk);
 ok(t&&t.kurz==='AW 37.5 BS'&&t.layers.length===3&&t.layers[1][0]==='holz'&&Math.abs(t.layers[0][1]-.175)<1e-6&&Math.abs(t.layers[2][1]-.2)<1e-6,'Kopie geändert: 17.5 / Lattung / 20 ('+(t&&t.layers.map(l=>l[0]+l[1]).join(' '))+')');
 await p.click('#tyDlg tr[data-li="1"] [data-la="del"]');await p.waitForTimeout(100);
 t=await p.evaluate(k=>CAD.WT[k],nk);ok(t.layers.length===2&&t.layers.every(l=>l[0]!=='holz'),'Schicht entfernt');
 ok(await p.evaluate(()=>CAD.WT.AWB.layers[0][1]===.15),'Vorgabe AWB unverändert');
 await p.screenshot({path:'/tmp/cadtest-typen-1.png'});
 // neuer Typ
 await p.click('#tyDlg [data-ta="neu"]');await p.waitForTimeout(100);
 ok(await p.evaluate(()=>Object.keys(CAD.M.typen).length===2),'Neuer Typ angelegt');
 await p.click('#tyDlg [data-ta="del"]');await p.waitForTimeout(100);
 ok(await p.evaluate(()=>Object.keys(CAD.M.typen).length===1),'Unbenutzter neuer Typ gelöscht');
 // Export
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#tyDlg [data-ta="exp"]')]);
 const fp='/tmp/cadtest-typen.json';await dl.saveAs(fp);const J=JSON.parse(fs.readFileSync(fp,'utf8'));
 ok(J.format==='faag-typen'&&J.typen.some(x=>x.k===nk)&&J.typen.length>=39,'Export als JSON ('+J.typen.length+' Typen)');
 await p.click('#tyDlg [data-ta="zu"]');ok(await p.locator('#tyDlg').count()===0,'Editor geschlossen');

 // 4) Wand im Plan auf den neuen Typ, Eigenschaften gruppiert
 box=await p.locator('#svg').boundingBox();// mod:btypen: Register «Ändern» ist ohne KI-Gruppe niedriger, der Plan rückt hoch – Lage neu messen
 await p.mouse.click(...await S(5.2,0));await p.waitForTimeout(150);
 ok(await p.evaluate(()=>CAD.sel==='W1'),'Wand gewählt');
 ok(await p.evaluate(()=>document.querySelectorAll('#props select[data-k="type"] optgroup').length===4),'Wandtyp-Auswahl nach Aussen/Innen/Leicht/Holz');
 await p.selectOption('#props select[data-k="type"]',nk);await p.waitForTimeout(150);
 ok(await p.evaluate(k=>CAD.M.walls.find(w=>w.id==='W1').type===k&&document.querySelector('#props').innerText.includes('Steinwolle'),nk),'Wand hat den eigenen Typ, Schichten mit Bezeichnung');

 // 5) Decke über EG: Typ Schichtex 14 / Beton 28 / Bodenaufbau 12
 await p.keyboard.press('Escape');await p.mouse.click(box.x+5,box.y+5);await p.waitForTimeout(100);await p.keyboard.press('Escape');await p.waitForTimeout(150);
 await p.click('#rb [data-rbtab="6"]');await p.waitForSelector('#grP');await p.selectOption('#grP select[data-gr="dt:EG"]','D28S');await p.waitForTimeout(150);await p.click('#grP [data-grb="x"]');// mod:grundlagen
 ok(await p.evaluate(()=>{const l=CAD.lvOf('EG');return l.dt==='D28S'&&Math.abs(l.db-.28)<1e-6}),'Decke über EG: D28S, Beton 28');
 // Untersicht: Rechtsklick in den Raum › Untersicht › abgehängte Decke
 await rclick(2,2);await pick('Untersicht');await pick('Abgehängte Decke');
 ok(await p.evaluate(()=>CAD.M.rooms.find(r=>r.name==='Wohnen/Essen').us==='UAD'),'Raum hat abgehängte Decke');
 const pl=await p.evaluate(()=>{const g=document.querySelector('#svg [data-tyu]');return g?{n:g.querySelectorAll('[data-tyr]').length,d:!!g.querySelector('[stroke-dasharray]'),txt:g.textContent,pe:g.getAttribute('pointer-events')}:null});
 ok(pl&&pl.n>=6&&pl.d&&pl.pe==='none','Grundriss: gestrichelt mit Raster 1×1 m ('+(pl&&pl.n)+' Linien, '+(pl&&pl.txt)+')');
 await p.screenshot({path:'/tmp/cadtest-typen-2.png'});
 // Mengen: Bodenaufbau über D28S = Nettofläche OG-Räume
 const mg=await p.evaluate(()=>{const m=CAD.typen.mengen().find(x=>x.k==='D28S');const A=CAD.M.rooms.filter(r=>r.lv==='OG').reduce((s,r)=>{const P=r.poly;let a=0;for(let i=0,j=P.length-1;i<P.length;j=i++)a+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]);return s+Math.abs(a/2)},0);return{m:m&&m.m2,A}});
 ok(mg.m&&Math.abs(mg.m-mg.A)<.02&&mg.A<80,'Bodenaufbau = Nettofläche der Räume '+mg.m+' m² (nicht bis aussen)');

 // 6) Schnitt: Schichtex unter der Decke, Platte der abgehängten Decke, Bodenaufbau endet an der Wand
 await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);
 await p.evaluate(()=>{const S=CAD.secGet();S.a=[2,-1.5];S.b=[2,9.5];CAD.renderPlan()});await p.waitForTimeout(300);
 const D=await p.evaluate(()=>CAD.elevData().cuts.map(c=>({m:c.mat,ty:c.ty,z0:c.z0,z1:c.z1,u0:c.u0,u1:c.u1,th:c.thin})));
 const un=D.filter(c=>c.ty==='unten');ok(un.length&&un.every(c=>c.m==='daemm'&&Math.abs(c.z1-c.z0-.14)<1e-3&&Math.abs(c.z1-2.40)<.01),'Schichtex 14 unter der Decke (UK 2.40)');
 const ad=D.filter(c=>c.ty==='unter');ok(ad.length===1&&Math.abs(ad[0].z0-(2.26-.2))<.01&&Math.abs(ad[0].z1-ad[0].z0-.05)<1e-3,'abgehängte Decke 5 cm, 20 cm abgehängt');
 const fa=D.filter(c=>c.th&&c.z1>2.7&&c.z1<2.81);ok(fa.length&&fa.every(c=>c.u0>.15),'Bodenaufbau endet an den Wänden');
 await p.evaluate(()=>{const c=CAD.elevData().cuts.find(c=>c.ty==='unter');CAD.pv.cx=(c.u0+c.u1)/2;CAD.pv.cy=2.4;CAD.pv.s=160;CAD.renderPlan()});await p.waitForTimeout(150);await p.screenshot({path:'/tmp/cadtest-typen-3.png'});
 ok(await p.evaluate(()=>/Schichtex/.test(document.querySelector('#svg').textContent)),'Beschriftung Boden OG nennt Schichtex');

 // 7) Flachdach-Typ: Schichten im Schnitt, Beton = Decke oberstes Geschoss
 await p.evaluate(()=>{CAD.M.roof.typ='flach';CAD.commit();CAD.select('DACH')});await p.waitForTimeout(200);
 await p.selectOption('#props select[data-ty="rt"]','DAG');await p.waitForTimeout(200);
 const R=await p.evaluate(()=>({d:CAD.M.roof.dicke,db:CAD.lvOf('OG').db,c:CAD.elevData().cuts.filter(c=>c.ty==='dach').map(c=>c.mat)}));
 ok(Math.abs(R.d-.435)<1e-6&&Math.abs(R.db-.35)<1e-6,'Flachdach: Beton 35, Aufbau 43.5 cm');
 ok(R.c.includes('substrat')&&R.c.includes('daemm')&&R.c.includes('abd'),'Schnitt zeigt Begrünung, Abdichtung, PIR ('+R.c.join(',')+')');
 await p.screenshot({path:'/tmp/cadtest-typen-4.png'});

 // 8) Gespeichert im Projekt: neu laden
 await p.evaluate(()=>CAD.save&&CAD.save());await p.waitForTimeout(300);
 await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await p.waitForTimeout(800);
 ok(await p.evaluate(k=>CAD.WT[k]&&CAD.WT[k].kurz==='AW 37.5 BS'&&CAD.M.walls.find(w=>w.id==='W1').type===k&&CAD.lvOf('EG').dt==='D28S',nk),'Eigener Typ und Deckentyp nach dem Neuladen da');

 // 9) Import Bürovorgaben
 const imp={format:'faag-typen',typen:[{k:'BX1',cat:'wand',gr:'innen',kurz:'IW 30 KS',name:'Innenwand Kalksandstein 30',ly:[['mauer',.3,'Kalksandstein']],putz:[.01,.01]}]};
 fs.writeFileSync('/tmp/cadtest-typen-imp.json',JSON.stringify(imp));
 await p.fill('#cmd','typen');await p.press('#cmd','Enter');await p.waitForTimeout(200);
 ok(await p.locator('#tyDlg').isVisible(),'Befehl «typen» öffnet den Editor');
 const [ch]=await Promise.all([p.waitForEvent('filechooser'),p.click('#tyDlg [data-ta="imp"]')]);await ch.setFiles('/tmp/cadtest-typen-imp.json');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>CAD.WT.BX1&&CAD.WT.BX1.kurz==='IW 30 KS'&&!!JSON.parse(localStorage.getItem('bzcad-typen')).BX1),'Import als Bürovorgabe');
 await p.keyboard.press('Escape');ok(await p.locator('#tyDlg').count()===0,'Esc schliesst');
}catch(e){errs.push(e.message);console.log(e.message)}
await zu();console.log('errs',JSON.stringify(errs))})();
