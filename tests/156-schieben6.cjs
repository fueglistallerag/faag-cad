// mod:schieben6 – Verschieben wie Revit (Basispunkt/Zielpunkt mit Fang, Anschlüsse bleiben, nur dieses Geschoss), Kopieren,
// Pfeiltasten, Drehen-Knopf, Apparate an der Wand (auch mit Vorwand), Raumname DU/WC und «Raum ? b», Küchenmodule, Prüfung Absatz.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});const ev=(f,a)=>p.evaluate(f,a);const W=(t=250)=>p.waitForTimeout(t);
 const S=async(x,y)=>ev(([x,y])=>{const s=CAD.W2S([x,y]),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},[x,y]);
 const view=(cx,cy,s)=>ev(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const ans=()=>ev(()=>(document.querySelector('#ans')||{}).textContent||'');
 const wl=(lv)=>ev(lv=>JSON.stringify(CAD.M.walls.filter(w=>!lv||w.lv===lv).map(w=>[w.id,w.a,w.b])),lv);
 const W_=id=>ev(id=>{const w=CAD.M.walls.find(x=>x.id===id);return w&&{a:w.a,b:w.b}},id);
 const near=(a,b,t=1e-6)=>Math.abs(a[0]-b[0])<t&&Math.abs(a[1]-b[1])<t;
 const modell=()=>ev(()=>JSON.stringify({w:CAD.M.walls,r:CAD.M.rooms.map(r=>[r.id,r.name,r.poly]),o:CAD.M.open,s:CAD.M.symb}));
 const kurz=async t=>{await p.keyboard.type(t)};
 try{
 await W(800);

 /* ---------- 1. OG: eine Wand verschieben – nur sie, Anschlüsse bleiben, EG unverändert, Strg+Z exakt ---------- */
 await ev(()=>{CAD.M.cur='OG';CAD.commit()});await view(5,5,62);await W(300);
 const eg0=await wl('EG'),m0=await modell(),og0=JSON.parse(await wl('OG'));
 await p.mouse.click(...await S(8.5,4.6));await W(300);
 ok(await ev(()=>CAD.sel==='W13'),'OG: Wand W13 angeklickt');
 await kurz('mv');await W(300);await view(6,4.8,150);await W(200);
 ok(await ev(()=>CAD.schieben6.MV&&CAD.schieben6.MV.stage==='base'&&CAD.schieben6.MV.ids.join()==='W13'),'MV: nur W13 im Modus, wartet auf Basispunkt');
 ok(/Basispunkt/.test(await ans()),'Meldung «Basispunkt anklicken»');
 // Basispunkt: Wandecke W13/W16 (Fang)
 await p.mouse.move(...await S(6.03,4.62),{steps:4});await W(150);
 let r=await ev(()=>({hov:CAD.schieben6.MV.hov,sym:!!document.querySelector('#svg [data-s6mv="base"] rect, #svg [data-s6mv="base"] path')}));
 ok(r.hov&&r.hov.fk&&near(r.hov.p,[6,4.6],.08)&&r.sym,'Fang am Basispunkt sichtbar ('+(r.hov&&r.hov.fk)+' '+JSON.stringify(r.hov&&r.hov.p)+')');
 const basis=r.hov.p;
 await p.mouse.click(...await S(6.03,4.62));await W(200);
 ok(await ev(()=>CAD.schieben6.MV&&CAD.schieben6.MV.stage==='ziel'),'Basispunkt gesetzt → Zielpunkt');
 ok(await wl('OG')===JSON.stringify(og0),'Vorschau ändert das Modell noch nicht');
 // Zielpunkt: 30 cm weiter auf der Achse von W16 (Fang Wandachse)
 await p.mouse.move(...await S(6.004,4.6+.3+(basis[1]-4.6)),{steps:6});await W(200);
 r=await ev(()=>({d:CAD.schieben6.MV.d,fk:CAD.schieben6.MV.hov.fk,ghost:document.querySelectorAll('#svg [data-s6mv="ziel"] polygon').length}));
 ok(r.ghost>=1,'Geisterbild der Wand sichtbar');
 await p.screenshot({path:'/tmp/schieben6-mv.png'});await p.screenshot({path:'/tmp/schieben6-ergebnis.png'});
 await p.mouse.click(...await S(6.004,4.6+.3+(basis[1]-4.6)));await W(400);
 const w13=await W_('W13');const d13=w13.a[1]-4.6;
 ok(Math.abs(w13.a[1]-w13.b[1])<1e-9&&Math.abs(d13-.3)<1e-9,'W13 verschoben (parallel) um '+d13.toFixed(4));
 ok(near(w13.a,[0,4.6+d13])&&near(w13.b,[10,4.6+d13]),'W13 bleibt zwischen den Aussenwänden (Enden gleiten der Aussenwand entlang) '+JSON.stringify(w13));
 const og1=Object.fromEntries(JSON.parse(await wl('OG')).map(x=>[x[0],x]));
 ok(near(og1.W14[2],[4.6,4.6+d13])&&near(og1.W14[1],[4.6,0]),'W14 (T-Stoss) bleibt angeschlossen: '+JSON.stringify(og1.W14));
 ok(near(og1.W15[1],[3.9,4.6+d13])&&near(og1.W15[2],[3.9,8]),'W15 bleibt angeschlossen: '+JSON.stringify(og1.W15));
 ok(near(og1.W16[1],[6,4.6+d13]),'W16 bleibt angeschlossen');
 ok(['W9','W10','W11','W12'].every(id=>JSON.stringify(og1[id])===JSON.stringify(og0.find(x=>x[0]===id))),'Aussenwände OG unverändert');
 ok(await wl('EG')===eg0,'EG: alle Wände unverändert');
 r=await ev(()=>CAD.M.rooms.filter(r=>r.lv==='OG').map(r=>r.name).sort().join(','));
 ok(r==='Bad,Elternzimmer,Gang,Zimmer 2,Zimmer 3','Räume OG bleiben (keine zusammengelegt): '+r);
 await view(5,5,62);await W(200);await p.screenshot({path:'/tmp/schieben6-og.png'});
 await p.keyboard.press('Control+z');await W(400);
 ok(await modell()===m0,'Strg+Z stellt alles exakt her');

 /* ---------- 2. Weg eintippen: «Δx Δy» und Abstand in Mausrichtung ---------- */
 await ev(()=>CAD.select('W13'));await W(200);
 await kurz('mv');await W(200);
 await p.keyboard.type('0 0.25');await p.keyboard.press('Enter');await W(400);
 let w=await W_('W13');ok(near(w.a,[0,4.85])&&near(w.b,[10,4.85]),'«0 0.25» + Enter: W13 exakt 25 cm nach Norden '+JSON.stringify(w));
 await p.keyboard.press('Control+z');await W(300);
 await ev(()=>CAD.select('W13'));await W(200);await kurz('mv');await W(200);
 await p.mouse.click(...await S(8,4.6));await W(150);await p.mouse.move(...await S(8,4.1),{steps:4});await W(150);

 await p.keyboard.type('0.4');await p.keyboard.press('Enter');await W(400);
 w=await W_('W13');ok(near(w.a,[0,4.2])&&near(w.b,[10,4.2]),'Basispunkt, Maus nach Süden, «0.4» + Enter: exakt 40 cm '+JSON.stringify(w));
 await p.keyboard.press('Control+z');await W(300);
 ok(await modell()===m0,'wieder Ausgangslage');

 /* ---------- 3. Kopieren CO: Basispunkt → Zielpunkt, Original und Anschlüsse bleiben ---------- */
 await ev(()=>CAD.select('W14'));await W(200);
 const nW=await ev(()=>CAD.M.walls.length);
 await kurz('co');await W(300);
 ok(await ev(()=>CAD.schieben6.MV&&CAD.schieben6.MV.copy),'CO: Kopieren mit Basispunkt');
 await p.mouse.click(...await S(4.6,2));await W(150);await p.mouse.move(...await S(2.6,2),{steps:5});await W(150);
 await p.screenshot({path:'/tmp/schieben6-co.png'});
 await p.mouse.click(...await S(2.6,2));await W(400);
 r=await ev(n=>{const ws=CAD.M.walls.slice(n);return{n:CAD.M.walls.length,neu:ws.map(w=>[w.a,w.b]),w14:CAD.M.walls.find(x=>x.id==='W14')}},nW);
 ok(r.n===nW+1&&r.neu[0]&&Math.abs(r.neu[0][0][0]-2.6)<.011&&Math.abs(r.neu[0][1][0]-2.6)<.011,'Kopie 2 m weiter links: '+JSON.stringify(r.neu));
 ok(near(r.w14.a,[4.6,0])&&near(r.w14.b,[4.6,4.6]),'Original W14 unverändert');
 await p.keyboard.press('Control+z');await W(300);ok(await modell()===m0,'Strg+Z: Kopie wieder weg');
 // Esc bricht ab, Kopie verschwindet
 await ev(()=>CAD.select('W14'));await W(150);await kurz('co');await W(200);await p.keyboard.press('Escape');await W(300);
 ok(await ev(n=>CAD.M.walls.length===n&&!CAD.schieben6.MV,nW),'Esc: keine Kopie');

 /* ---------- 4. Pfeiltasten: 1 cm, Shift 10 cm, eine Serie = ein Rückgängig ---------- */
 await ev(()=>CAD.select('W14'));await W(200);
 for(let i=0;i<3;i++){await p.keyboard.press('ArrowRight');await W(60)}
 w=await W_('W14');ok(Math.abs(w.a[0]-4.63)<1e-6&&Math.abs(w.b[0]-4.63)<1e-6,'3× Pfeil rechts: +3 cm (1 cm je Pfeil) '+JSON.stringify(w));
 await p.keyboard.press('Shift+ArrowUp');await W(80);
 w=await W_('W14');ok(Math.abs(w.a[0]-4.63)<1e-6,'Shift+Pfeil hoch bewegt eine senkrechte Wand nicht seitlich');
 ok(near(w.b,[4.63,4.6]),'Ende bleibt an W13 (gleitet nicht weg) '+JSON.stringify(w));
 await p.keyboard.press('Shift+ArrowLeft');await W(80);
 w=await W_('W14');ok(Math.abs(w.a[0]-4.53)<1e-6,'Shift+Pfeil links: −10 cm '+JSON.stringify(w));
 ok(await ev(()=>CAD.sel==='W14'),'Auswahl bleibt');
 await p.keyboard.press('Control+z');await W(300);

 ok(await modell()===m0,'ein Strg+Z holt die ganze Serie zurück');
 // Wand zwischen Räumen 30 cm hoch: Nachbarwände laufen mit, kein Raum verschwindet (Fehler bis 23.12.2026: Räume zusammengelegt)
 await ev(()=>CAD.select('W13'));await W(200);for(let i=0;i<3;i++)await p.keyboard.press('Shift+ArrowUp');await W(700);
 r=await ev(()=>({r:CAD.M.rooms.filter(r=>r.lv==='OG').map(r=>r.name).sort().join(','),e:['W14','W15','W16'].map(id=>{const w=CAD.M.walls.find(x=>x.id===id);return Math.min(Math.abs(w.a[1]-4.9),Math.abs(w.b[1]-4.9))<1e-6}).join()}));
 ok(r.r==='Bad,Elternzimmer,Gang,Zimmer 2,Zimmer 3'&&r.e==='true,true,true','W13 mit Pfeilen +30 cm: Anschlüsse und Räume bleiben '+JSON.stringify(r));
 await p.keyboard.press('Control+z');await W(300);ok(await modell()===m0,'Strg+Z nach den Pfeilen: Ausgangslage');

 /* ---------- 5. Minileiste: Drehen-Knopf ---------- */
 await ev(()=>{CAD.M.walls.push({id:'W90',lv:'OG',a:[12,1],b:[12,3],type:'IW15'});CAD.commit()});await view(9,3,62);await W(200);
 await p.mouse.click(...await S(12,2.4));await W(400);
 r=await ev(()=>{const b=document.querySelector('#fxbar [data-fx="dreh"]');return b&&{t:b.title,vis:!document.querySelector('#fxbar input[type=number]#fx_w')}});
 ok(r&&/Drehen \(RO\)/.test(r.t)&&r.vis,'Drehen-Knopf mit Tooltip «Drehen (RO)», kein Feld «90°» mehr '+JSON.stringify(r));
 await p.screenshot({path:'/tmp/schieben6-dreh.png'});
 // Knopf startet freies Drehen (Christian 22.12.2026 «ich will das selber drehen können»), getippter Winkel + Enter dreht sofort
 await p.click('#fxbar [data-fx="dreh"]');await W(200);await p.keyboard.type('90');await p.keyboard.press('Enter');await W(400);
 w=await W_('W90');ok(Math.abs(w.a[1]-w.b[1])<1e-6&&Math.abs(Math.abs(w.a[0]-w.b[0])-2)<1e-6,'Knopf, «90» + Enter: 90° gedreht (jetzt waagrecht) '+JSON.stringify(w));
 await p.click('#fxbar [data-fx="dreh"]');await W(200);await p.keyboard.type('45');await p.keyboard.press('Enter');await W(400);
 w=await W_('W90');{const an=Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI;ok(Math.abs(((an%90)+90)%90-45)<.01,'«45» + Enter: um 45° gedreht ('+an.toFixed(2)+'°)')}
 await ev(()=>{CAD.M.walls=CAD.M.walls.filter(w=>w.id!=='W90');CAD.select(null);CAD.commit()});await W(200);

 /* ---------- 6. Apparate an der Wand (EG Dusche/WC, Wand W8 x=6) ---------- */
 await ev(()=>{CAD.M.cur='EG';CAD.select(null);CAD.refresh()});await view(5,6.2,120);await W(300);
 const setze=async(k,x,y)=>{await ev(k=>CAD.SYMB.pick(k),k);await W(150);const s=await S(x,y);await p.mouse.move(s[0]-15,s[1]-8);await p.mouse.move(...s,{steps:4});await W(120);await p.mouse.click(...s);await W(300);
  await p.keyboard.press('Escape');await W(150);return ev(()=>{const a=CAD.M.symb;return a[a.length-1]})};
 const lav=await setze('lavabo',5.65,6.4);
 ok(lav&&lav.s==='lavabo','Lavabo gesetzt');
 await ev(id=>{CAD.vorwandstd.weglassen(CAD.findAny(id));CAD.commit()},lav.id);await W(200);// ohne Vorwand (steht seit 24.12.2026 von selbst dahinter, Test 230)
 await ev(()=>{CAD.setTool('sel');CAD.select(null)});await W(200);
 r=await ev(id=>CAD.findAny(id).wb,lav.id);ok(r&&r.w==='W8','Lavabo an Wand W8 gebunden '+JSON.stringify(r));
 const lp0=await ev(id=>CAD.findAny(id).p.slice(),lav.id);
 // Wand W8 mit MV 20 cm nach Osten
 await p.mouse.click(...await S(6,7.6));await W(300);ok(await ev(()=>CAD.sel==='W8'),'W8 gewählt');
 await kurz('mv');await W(200);await p.keyboard.type('0.2 0');await p.keyboard.press('Enter');await W(400);
 let lp=await ev(id=>CAD.findAny(id).p,lav.id);
 ok(Math.abs(lp[0]-lp0[0]-.2)<1e-6&&Math.abs(lp[1]-lp0[1])<1e-6,'Wand +20 cm → Lavabo rückt mit: '+JSON.stringify([lp0,lp]));
 // Vorwand anstellen (Rechtsklick › Vorwand anstellen), dann Wand zurück: Vorwand und Lavabo folgen, Lavabo vor der Vorwand
 await p.mouse.click(...await S(6.2,5.5),{button:'right'});await W(300);


 {const b=await ev(()=>{const b=[...document.querySelectorAll('#kxMenu button,#kxMenu [data-kx]')].find(x=>/Vorwand anstellen/.test(x.textContent));if(!b)return null;const r=b.getBoundingClientRect();return[r.left+10,r.top+r.height/2]});ok(!!b,'Rechtsklick › «Vorwand anstellen»');if(b)await p.mouse.click(...b);await W(500)}
 r=await ev(()=>{const v=CAD.M.walls.find(w=>w.vw);return v&&{id:v.id,a:v.a,b:v.b,d:v.vw.d}});ok(r&&r.id,'Vorwand angestellt '+JSON.stringify(r));
 const vid=r.id;lp=await ev(id=>CAD.findAny(id).p.slice(),lav.id);
 ok(lp[0]<lp0[0]+.2-.1,'Lavabo steht vor der Vorwand: '+JSON.stringify(lp));
 await ev(()=>CAD.select('W8'));await W(200);await kurz('mv');await W(200);await p.keyboard.type('-0.3 0');await p.keyboard.press('Enter');await W(500);
 let lp2=await ev(id=>CAD.findAny(id).p,lav.id),v2=await W_(vid);
 ok(Math.abs(lp2[0]-(lp[0]-.3))<1e-6,'Wand −30 cm → Lavabo rückt mit (vor der Vorwand): '+JSON.stringify(lp2));
 ok(Math.abs(v2.a[0]-(r.a[0]-.3))<1e-6,'Vorwand bleibt an der Wand '+JSON.stringify(v2));
 {const w6=await W_('W6');ok(near(w6.a,[6.2,0])&&near(w6.b,[6.2,4.6]),'W6 auf der anderen Seite von W5 bleibt gerade (nicht mitgezogen) '+JSON.stringify(w6))}
 r=await ev(([id,vid])=>{const s=CAD.findAny(id),b=CAD.SYMB.geoS(s).box,v=CAD.M.walls.find(w=>w.id===vid),I=CAD.info(v);return{back:Math.max(...b.map(q=>q[0])),vfront:Math.min(I.a[0],I.b[0])-I.T/2}},[lav.id,vid]);
 ok(r.back<=r.vfront+.003,'Lavabo nie in der Vorwand (Rückseite '+r.back.toFixed(3)+' ≤ Vorwand '+r.vfront.toFixed(3)+')');
 await view(5,6.2,120);await W(200);await p.screenshot({path:'/tmp/schieben6-apparate.png'});

 /* ---------- 7. Raumname: «Raum ? b» nach Teilen wird automatisch, WC + Lavabo → «WC», + Dusche → «DU/WC» ---------- */
 await ev(()=>{const r=CAD.M.rooms.find(r=>r.lv==='EG'&&r.name==='Entrée');r.name='Raum ?';delete r.nameAuto;CAD.commit()});await W(200);
 await view(8,6.2,70);await W(200);
 await p.click('[data-t="wall"]');await W(300);
 await p.mouse.click(...await S(8.6,4.6));await W(150);await p.mouse.move(...await S(8.6,8),{steps:5});await p.mouse.click(...await S(8.6,8));await W(200);await p.keyboard.press('Escape');await W(300);await p.keyboard.press('Escape');await W(200);
 r=await ev(()=>CAD.M.rooms.filter(r=>r.lv==='EG').map(r=>({n:r.name,fix:!!r.nameFix,c:r.poly.reduce((a,q)=>[a[0]+q[0]/r.poly.length,a[1]+q[1]/r.poly.length],[0,0])})));
 const rr=r.find(x=>x.c[0]>8.6);ok(rr&&!/ b$/.test(rr.n)&&!rr.fix,'geteilter Raum rechts: Name automatisch (nicht «Raum ? b», nicht fix): '+JSON.stringify(rr));
 await ev(()=>CAD.setTool('sel'));
 await view(9,6.2,110);await W(200);
 await setze('wc',9.5,7.5);await setze('lavabo',9.0,7.5);await W(200);
 r=await ev(()=>CAD.M.rooms.find(r=>r.lv==='EG'&&CAD.inPoly([9,6],r.poly)).name);ok(r==='WC','WC + Lavabo → «WC»: '+r);
 await setze('dusche',9.3,5.3);await W(200);
 r=await ev(()=>CAD.M.rooms.find(r=>r.lv==='EG'&&CAD.inPoly([9,6],r.poly)).name);ok(r==='DU/WC','+ Dusche → «DU/WC»: '+r);
 await p.screenshot({path:'/tmp/schieben6-raumname.png'});

 /* ---------- 8. Prüfung: Absatz < 2 cm, Wand läuft in ein Fenster ---------- */
 await ev(()=>{CAD.select(null);CAD.M.walls.push({id:'W91',lv:'EG',a:[12,0],b:[15,0],type:'IW15'},{id:'W92',lv:'EG',a:[15,.008],b:[17,.008],type:'IW15'});CAD.commit()});await W(300);
 r=await ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Absatz/.test(c[1])));
 ok(r.length===1&&/Absatz 8 mm/.test(r[0][1])&&r[0][2]==='W92','Prüfung: «Absatz 8 mm» '+JSON.stringify(r));
 r=await ev(()=>{const f=CAD.hgFix.find(x=>x[0].test('Absatz 8 mm zwischen Wand'));return f&&f[1]});ok(r==='bündig ziehen','Schnellkorrektur «bündig ziehen»');
 await view(15,0,140);await ev(()=>{CAD.checks&&CAD.checks()});if(await ev(()=>!!CAD.chkLater))await W(1500);await p.mouse.click(...await S(16.2,.008));await W(300);ok(await ev(()=>CAD.sel==='W92'),'W92 angeklickt');await ev(()=>CAD.renderPlan());await W(300);
 {const mk=await p.$('[data-hgm="W92"]');ok(!!mk,'Marke im Plan an der Wand W92');
  if(mk){const bb=await mk.boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await W(250);
   const fx=await p.$$('#hgpop button[data-fix]');let hit=null;for(const b of fx)if(/bündig/.test(await b.textContent()))hit=b;ok(!!hit,'Prüfung bietet «bündig ziehen» an');if(hit){await hit.click();await W(400)}}}
 r=await ans();w=await W_('W92');ok(Math.abs(w.a[1])<1e-9&&Math.abs(w.b[1])<1e-9,'bündig gezogen: '+r+' '+JSON.stringify(w));
 await ev(()=>{CAD.M.walls.push({id:'W93',lv:'EG',a:[3,0],b:[3,-2],type:'IW15'});CAD.commit()});await W(300);
 r=await ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/läuft in/.test(c[1])));
 ok(r.some(c=>/W93 läuft in Fenster/.test(c[1])&&c[2]==='F1')&&!r.some(c=>/W18/.test(c[1])),'Prüfung: Wand läuft in ein Fenster '+JSON.stringify(r));

 /* ---------- 9. Küchenmodule ziehen: Reihenfolge bleibt, Undo, nach Neuladen ---------- */
 await ev(()=>{CAD.M.walls=CAD.M.walls.filter(w=>!/^W9[1-3]$/.test(w.id));CAD.select(null);CAD.commit()});
 await view(8,1.5,110);await W(200);
 const ku=await setze('kueche',8,.55);ok(ku&&ku.s==='kueche','Küche gesetzt');
 await ev(()=>CAD.setTool('sel'));await W(150);
 const kp=async(x,y)=>S(...await ev(([id,x,y])=>{const e=CAD.findAny(id);return CAD.SYMB.symXf(e)([x,y])},[ku.id,x,y]));
 await p.mouse.click(...await kp(.3,.45));await W(300);ok(await ev(id=>CAD.sel===id,ku.id),'Küche gewählt');await W(400);
 await p.mouse.click(...await kp(.3,.45));await W(300);ok(/Modul 1/.test(await ans()),'zweiter Klick wählt Modul 1 (mod/reihe: erst anklicken, dann in der Reihe ziehen)');
 const ms0=await ev(id=>CAD.moebel.modsOf(CAD.findAny(id)).slice(),ku.id);
 {const a=await kp(.3,.45),b=await kp(1.7,.45);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:8});await W(100);await p.mouse.up();await W(400)}
 const ms1=await ev(id=>CAD.moebel.modsOf(CAD.findAny(id)).slice(),ku.id);
 ok(ms1[2]===ms0[0]&&ms1[0]===ms0[1],'Modul 1 an Stelle 3 gezogen: '+ms0.join(',')+' → '+ms1.join(','));
 await p.keyboard.press('Control+z');await W(300);r=await ev(id=>CAD.moebel.modsOf(CAD.findAny(id)).join(','),ku.id);ok(r===ms0.join(','),'Strg+Z: alte Reihenfolge '+r);
 await p.keyboard.press('Control+y');await W(300);r=await ev(id=>CAD.moebel.modsOf(CAD.findAny(id)).join(','),ku.id);ok(r===ms1.join(','),'Strg+Y: neue Reihenfolge wieder '+r);
 await W(1200);await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await W(1500);
 r=await ev(id=>{const e=CAD.findAny(id);return e&&CAD.moebel.modsOf(e).join(',')},ku.id);ok(r===ms1.join(','),'nach Neuladen noch da: '+r);
 }catch(e){console.log('FEHLER Ausnahme',e.stack||e)}
 await zu();console.log(fehler.length?'FEHLER '+fehler.length:'alles ok');console.log('errs',errs)})();
