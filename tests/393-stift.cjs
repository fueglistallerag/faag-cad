// Stift «Eigenschaften übertragen» (mod/stift.js) und Farbe aussen je Fenster (mod/fensterfarbe.js), Christian 26.12.2026
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:900}});let rot=0;const ok=(n,b,x)=>{if(!b)rot++;console.log((b?'ok   ':'FEHLER ')+n+(b||x===undefined?'':' '+JSON.stringify(x)))};
const E=(f,a)=>p.evaluate(f,a),pause=ms=>p.waitForTimeout(ms);
const mass=()=>E(()=>JSON.stringify(CAD.M.open.map(o=>[o.id,o.wall,o.t,o.w,o.h,o.sill,o.hinge,o.swing,o.nr,o.oa])));
const punkt=id=>E(id=>{CAD.joints();const o=CAD.findAny(id),w=o.wall?CAD.M.walls.find(x=>x.id===o.wall):o,I=CAD.infC.get(w.id),s=CAD.W2S(CAD.pt(I,o.wall?o.t:I.L/2,0)),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},id);
const say=()=>E(()=>document.querySelector('#msg,#say,#cmdmsg')?.textContent||'');
// Ein kleines Haus: 8 × 6 m, sechs Fenster (eines Hebeschiebe), zwei Innentüren, zwei Räume
await E(()=>{const C=CAD,M=C.M.store,lv=C.M.cur;for(const k of ['walls','rooms','open','stairs','dims','texts','symb'])if(Array.isArray(M[k]))M[k].length=0;
 const P=[[0,0],[8,0],[8,6],[0,6]];P.forEach((q,i)=>M.walls.push({id:'W'+(i+1),lv,a:[...q],b:[...P[(i+1)%4]],type:'AW36',ph:'n'}));M.walls.push({id:'W5',lv,a:[4,0],b:[4,6],type:'IW15',ph:'n'});
 const F=(id,wall,t,w,x)=>M.open.push({id,kind:'fenster',wall,tpl:'frei',t,w,h:1.4,sill:.9,mat:'Holz',lage:'mw',hinge:'l',swing:'in',ph:'n',...x});
 F('F1','W1',2,1.2);F('F2','W1',6,1.0);F('F3','W2',3,2.0);F('F4','W3',2,1.2,{oa:'fest',nr:'7',hinge:'r'});F('F5','W4',3,1.2);
 M.open.push({id:'T1',kind:'tuer',wall:'W5',tpl:'frei',t:1.5,w:.9,h:2.1,sill:0,hinge:'l',swing:'in',ph:'n'},{id:'T2',kind:'tuer',wall:'W5',tpl:'frei',t:4,w:.8,h:2.1,sill:0,hinge:'r',swing:'out',ph:'n'});
 M.rooms.push({id:'R1',lv,name:'Bad',nutz:'Bad',poly:[[.2,.2],[3.9,.2],[3.9,5.8],[.2,5.8]]},{id:'R2',lv,name:'Zimmer',nutz:'Schlafen',poly:[[4.1,.2],[7.8,.2],[7.8,5.8],[4.1,5.8]]});
 C.setModel(JSON.parse(JSON.stringify(C.M)));const hs=C.M.store.open.find(o=>o.id==='F3');C.ftypen.applyType(hs,C.ftypen.typ('HS2'),true);hs.sill=0;hs.h=2.3;C.commit();C.fit&&C.fit()});await pause(500);
ok('Testhaus steht',await E(()=>CAD.M.open.length===7),await E(()=>CAD.M.open.length));
const da=await E(()=>['F1','F2','F3','F4','F5','T1','T2'].filter(i=>!CAD.findAny(i)));ok('alle Öffnungen da',!da.length,da);

// 1. Start mit MA ohne Auswahl: erster Klick = Vorlage
await E(()=>CAD.select(null));await p.keyboard.press('m');await p.keyboard.press('a');await pause(300);
ok('MA öffnet das Feld',await p.isVisible('#stift')&&/anklicken, das schon richtig/.test(await p.innerText('#stift')));
await p.mouse.click(...await punkt('F1'));await pause(300);
ok('erster Klick wählt die Vorlage',await E(()=>CAD.stift.ST.src==='F1'));
ok('Fenster ohne Typ: Fensterbank lässt sich gleich festlegen',await p.isVisible('#stift [data-stf=bank]')&&await p.isDisabled('#stift [data-stg=bank]'));
// 2. Fenster einrichten
await p.click('#stift [data-stf=bank]');await pause(300);
await E(()=>{const C=CAD,o=C.findAny('F1');C.ftypen.closeDlg();C.ftypen.setParam(o.ft,'fbiMat','Holz');C.ftypen.setParam(o.ft,'fbaUe',.035);o.neuesFeld={a:1};C.commit();C.select('F1')});await pause(300);
ok('eigener Typ ändert die Grösse nicht',await E(()=>{const o=CAD.findAny('F1');return o.w===1.2&&o.h===1.4&&o.sill===.9}));
await p.selectOption('[data-fafa]','anth');await pause(200);ok('Farbe aussen gesetzt',await E(()=>CAD.findAny('F1').fa==='anth'));
await E(()=>{const o=CAD.findAny('F1');o.mat='Holz-Metall';o.bsk='EI30';CAD.commit()});
// 3. Ein Klick überträgt, Lage/Grösse/Nummer/Öffnungsart bleiben
let m0=await mass();await p.mouse.click(...await punkt('F4'));await pause(300);
let f4=await E(()=>({...CAD.findAny('F4')}));ok('Klick überträgt Typ, Farbe, Material, Brandschutz, neues Feld',f4.ft===await E(()=>CAD.findAny('F1').ft)&&f4.fa==='anth'&&f4.mat==='Holz-Metall'&&f4.bsk==='EI30'&&f4.neuesFeld&&f4.neuesFeld.a===1,f4);
ok('Lage, Grösse, Nummer, Anschlag, Öffnungsart bleiben',m0===await mass());
ok('Haken am erledigten Fenster',await E(()=>document.querySelectorAll('#svg [data-stm=ok]').length===1));
await p.keyboard.press('Control+z');await pause(300);ok('Ctrl+Z holt den Klick zurück',await E(()=>{const o=CAD.findAny('F4');return !o.fa&&!o.ft&&!o.neuesFeld}));
ok('Stift läuft nach Ctrl+Z weiter, kein falscher Haken',await E(()=>!!CAD.stift.ST&&!document.querySelector('#svg [data-stm=ok]')));
// 4. Falsche Art
await p.mouse.click(...await punkt('T1'));await pause(200);ok('Tür bekommt keine Fenstereigenschaften',await E(()=>!CAD.findAny('T1').fa));
// 5. Alle: Anzahl vorher, Hebeschiebe bleibt Hebeschiebe, ein Ctrl+Z
ok('Anzahl steht auf dem Knopf',/\(4\)/.test(await p.innerText('#stift [data-stf=lv]')),await p.innerText('#stift [data-stf=lv]'));
await p.hover('#stift [data-stf=lv]');await pause(200);ok('Ziele leuchten auf',await E(()=>document.querySelectorAll('#svg [data-stm=ziel]').length===4));
m0=await mass();await p.click('#stift [data-stf=lv]');await pause(400);
const r=await E(()=>['F2','F3','F4','F5'].map(i=>{const o=CAD.findAny(i),T=CAD.ftypen.typ(o.ft);return{i,fa:o.fa,art:T.art,fbi:T.fbiMat,fba:T.fbaUe,rt:T.rt,ft:o.ft}}));
ok('alle vier haben die Farbe',r.every(x=>x.fa==='anth'),r);ok('Fensterbank innen und aussen bei allen normalen',r.filter(x=>x.art==='fe').length===3&&r.filter(x=>x.art==='fe').every(x=>x.fbi==='Holz'&&x.fba===.035),r);
const h=r.find(x=>x.i==='F3');ok('Hebeschiebefenster bleibt eines, mit Fensterbank aussen',h.art==='hs'&&h.fba===.035&&h.rt===.167&&h.fbi==='keine',h);
ok('kein Typ je Fenster',await E(()=>CAD.M.ftypen.length===2),await E(()=>CAD.M.ftypen.map(t=>t.name)));ok('Grösse und Lage überall unverändert',m0===await mass());
await p.click('#stift [data-stf=lv]');await pause(300);ok('zweites Mal: nichts mehr zu tun, kein neuer Typ',await E(()=>CAD.M.ftypen.length===2));
await p.keyboard.press('Control+z');await pause(300);ok('ein Ctrl+Z holt alle zurück',await E(()=>['F2','F3','F4','F5'].every(i=>!CAD.findAny(i).fa)&&CAD.findAny('F1').fa==='anth'));
// 6. Haken: Fensterbank weg, Grösse dazu
await p.uncheck('#stift [data-stg=bank]');await p.check('#stift [data-stg=gross]');await pause(150);await p.mouse.click(...await punkt('F2'));await pause(300);
ok('ohne Haken keine Fensterbank, mit Haken die Grösse',await E(()=>{const o=CAD.findAny('F2'),T=CAD.ftypen.typ(o.ft);return o.w===1.2&&o.fa==='anth'&&T.fbiMat==='keine'}),await E(()=>CAD.findAny('F2')));
await p.check('#stift [data-stg=bank]');await p.uncheck('#stift [data-stg=gross]');
// 6b. Rahmenverbreiterung (mod/rahmenverb, sobald vorhanden): wird am Ziel gerechnet, das Fenster bleibt gleich gross am Ort
if(await E(()=>!!CAD.rahmenverb)){const r=await E(()=>{const C=CAD,R=C.rahmenverb,q=C.findAny('F1'),z=C.findAny('F5'),r5=v=>Math.round(v*1e4)/1e4;z.sill=.6;const l=o=>({...(C.fenL?C.fenL(o):{w:o.w,h:R.licht(o),fl:o.fl})}),S=o=>R.seiten?R.seiten(o):null;
  R.setze(q,0,true);if(R.setzeSeite){R.setzeSeite(q,'links',.05);R.setzeSeite(q,'unten',.04)}C.commit();const vor=l(z),h0=r5(z.sill+(z.rvu||0)),P=R.platz(z);C.stift.klick('F5');const n=C.findAny('F5'),L=l(n);
  const a={bis:n.rvd===1,h:r5(L.h)===r5(vor.h),w:r5(L.w)===r5(vor.w),fl:L.fl===vor.fl,fuge:Math.abs(n.h-R.platz(n))<.002,unten:r5(n.sill+(n.rvu||0))===h0,seiten:JSON.stringify(S(n))===JSON.stringify(S(q))};
  R.setze(q,0,false);if(R.setzeSeite){R.setzeSeite(q,'links',0);R.setzeSeite(q,'unten',0)}C.commit();C.stift.klick('F5');const e=C.findAny('F5');a.weg=!e.rvd&&!(e.rvo>0)&&!(e.rvl>0)&&!(e.rvr>0)&&!(e.rvu>0)&&r5(e.h)===r5(vor.h)&&r5(e.w)===r5(vor.w)&&r5(e.sill)===h0;return a});
 ok('Rahmenverbreiterung geht mit, Fenster bleibt gleich, und geht wieder weg',Object.values(r).every(Boolean),r)}
await p.keyboard.press('Escape');await pause(200);ok('Esc beendet',!(await p.isVisible('#stift'))&&await E(()=>!CAD.stift.ST&&!document.body.classList.contains('stiftan')));
// 7. Türen
await E(()=>{const o=CAD.findAny('T1');CAD.ftypen.applyType(o,CAD.ftypen.typ('STZ88'),true);o.bsk='EI30';CAD.commit();CAD.stift.starten('T1')});await pause(200);m0=await mass();await p.mouse.click(...await punkt('T2'));await pause(300);
ok('Tür: Typ und Brandschutz, Anschlag und Breite bleiben',await E(()=>{const o=CAD.findAny('T2');return o.ft==='STZ88'&&o.bsk==='EI30'})&&m0===await mass(),await E(()=>CAD.findAny('T2')));
// 8. Wände: Aussenwand und Innenwand nicht mischen
await E(()=>{CAD.stift.ende();CAD.findAny('W1').type='AW38';CAD.commit();CAD.stift.starten('W1')});await pause(200);
ok('Innenwand bleibt',await E(()=>{CAD.stift.klick('W5');return CAD.findAny('W5').type==='IW15'}));
await E(()=>CAD.stift.klick('W2'));ok('Aussenwand übernimmt den Typ',await E(()=>CAD.findAny('W2').type==='AW38'&&CAD.findAny('W3').type==='AW36'));
// 9. Räume: Beläge, nicht Name und Nutzung
await E(()=>{CAD.stift.ende();Object.assign(CAD.M.rooms[0],{fb:'Feinsteinzeug',belag:'Platten',fw:'Platten'});CAD.commit();CAD.stift.starten(CAD.M.rooms[0].id);CAD.stift.klick(CAD.M.rooms[1].id)});await pause(200);
ok('Raum: Boden und Wand, Name bleibt',await E(()=>{const [a,b]=CAD.M.rooms;return b.fb==='Feinsteinzeug'&&b.fw==='Platten'&&a.name!==b.name&&J(a.poly)!==J(b.poly);function J(x){return JSON.stringify(x)}}),await E(()=>CAD.M.rooms));
await E(()=>{const C=CAD,[a,b]=C.M.rooms;delete a.fb;delete a.belag;b.fb='Teppich';C.commit();C.stift.klick(b.id)});await pause(200);
ok('Raum mit Vorgabe aus der Nutzung: danach gilt derselbe Boden',await E(()=>CAD.bwd(CAD.M.rooms[0])[0]===CAD.bwd(CAD.M.rooms[1])[0]),await E(()=>CAD.M.rooms.map(r=>CAD.bwd(r))));
await E(()=>CAD.stift.ende());
// 10. Möbel: Farbe, nicht Lage
await E(()=>{const C=CAD,S=C.M.symb,lv=C.M.cur;S.push({id:'ZS901',lv,s:'sofa',p:[2,2],rot:0,ph:'n',mfa:{B:'x'}},{id:'ZS902',lv,s:'sofa',p:[6,2],rot:90,ph:'n'},{id:'ZS903',lv,s:'stuhl',p:[6,4],rot:0,ph:'n'});C.stift.starten('ZS901');C.stift.klick('ZS902');C.stift.klick('ZS903')});await pause(200);
ok('Möbel: Farbe nur auf gleiches Möbel, Lage bleibt',await E(()=>{const f=i=>CAD.M.symb.find(e=>e.id===i);return f('ZS902').mfa&&f('ZS902').p[0]===6&&f('ZS902').rot===90&&!f('ZS903').mfa}),await E(()=>CAD.M.symb));await E(()=>CAD.stift.ende());
// 11. Zugänge: Leiste oben, Rechtsklick
await E(()=>CAD.select('F1'));await pause(500);ok('Befehl steht in der Leiste am Bauteil',await E(()=>!!document.querySelector('#bfl [data-bf][title^="Eigenschaften übertragen"]')));
ok('Rechtsklick führt ihn',await E(()=>CAD.kontext.itemsFor({id:'F1',p:[2,0]}).L.some(r=>r&&r.t==='Eigenschaften übertragen')));
ok('Knopf im Register Zeichnen',await E(()=>[...document.querySelectorAll('#rb button')].some(b=>/^Eigenschaften übertragen/.test(b.title))));
// 12. 3D: Farbe am Rahmen, Klick überträgt
await E(()=>{CAD.select(null);window.__cad.setView('d3')});await pause(1500);
ok('Rahmen im 3D in der Farbe',await E(()=>{CAD.build3();let n=0;CAD.model3.traverse(o=>{if(o.isMesh&&o.userData.ids&&o.userData.ids.includes('F1')&&o.material.color&&o.material.color.getHex()===0x383e42)n++});return n===1}));
const FB=(id,hex)=>E(([id,hex])=>{CAD.build3();let n=0;CAD.model3.traverse(o=>{if(o.isMesh&&o.userData.ids&&o.userData.ids.includes(id)&&o.material.color&&o.material.color.getHex()===hex)n++});return n},[id,hex]);
ok('ohne jede Farbangabe bleibt der Rahmen im 3D wie bisher',await E(()=>{const o=CAD.findAny('F1'),x={...o};delete x.fa;delete x.fi;return CAD.fenFa(x)===''&&CAD.fenFi(x)===''}));
ok('innen gilt das Material: Holz-Metall zeigt innen Holz',await FB('F1',0xd9b98a)===1);
await E(()=>{const o=CAD.findAny('F1');o.fi='weiss';CAD.commit();CAD.stift.starten('F1');CAD.stift.klick('F4');CAD.stift.ende(0)});
ok('Farbe innen geht mit und steht im 3D, aussen bleibt',await E(()=>CAD.findAny('F4').fi==='weiss')&&await FB('F4',0xf1efe8)===1&&await FB('F4',0x383e42)===1);
await E(()=>{const o=CAD.findAny('F1');o.mat='Kunststoff';o.fi='eiche';CAD.commit()});ok('Kunststoff innen weiss, nie Holz',await FB('F1',0xf6f7f5)===1&&await FB('F1',0xbd9464)===0);await E(()=>{const o=CAD.findAny('F1');o.mat='Holz-Metall';o.fi='weiss';CAD.commit()});
// echter Klick auf ein anderes Fenster im 3D
await E(()=>{delete CAD.findAny('F2').fa;delete CAD.findAny('F4').fa;delete CAD.findAny('F5').fa;CAD.commit();CAD.stift.starten('F1')});await pause(600);
const z3=await E(()=>{const C=CAD,T=C.THREE,el=C.renderer.domElement,r=el.getBoundingClientRect(),rc=new T.Raycaster();for(let y=.3;y<.95;y+=.01)for(let x=.05;x<.95;x+=.01){rc.setFromCamera(new T.Vector2(x*2-1,1-y*2),C.cam);const h=rc.intersectObjects(C.pick)[0],id=h&&h.object.userData.ids&&h.object.userData.ids[h.faceIndex];const X=r.left+x*r.width,Y=r.top+y*r.height;if(/^F[245]$/.test(id)&&document.elementFromPoint(X,Y)===el)return{id,X,Y}}return null});
if(z3){await p.mouse.click(z3.X,z3.Y);await pause(500)}
ok('Klick im 3D überträgt, Vorlage bleibt gewählt',z3&&await E(id=>CAD.findAny(id).fa==='anth'&&CAD.sel==='F1',z3.id),z3);await E(()=>CAD.stift.ende());
// Fassade: Klick überträgt ebenfalls
await E(()=>{delete CAD.findAny('F2').fa;CAD.commit();window.__cad.setView('ansicht')});await pause(900);
const zA=await E(()=>{for(const g of document.querySelectorAll('#svg [data-id]')){if(!/^F[1245]$/.test(g.dataset.id))continue;const b=g.getBoundingClientRect(),X=b.left+b.width/2,Y=b.top+b.height/2,t=document.elementFromPoint(X,Y);const i=t&&t.closest('[data-id]');if(i&&i.dataset.id===g.dataset.id)return{id:g.dataset.id,X,Y}}return null});
if(zA){await E(id=>{CAD.stift.starten(id==='F1'?'F4':'F1');const o=CAD.findAny(id),s=CAD.findAny(CAD.stift.ST.src);s.fa='alu';delete o.fa;CAD.commit()},zA.id);await pause(500);await p.mouse.click(zA.X,zA.Y);await pause(400)}
ok('Klick in der Fassade überträgt',zA&&await E(id=>CAD.findAny(id).fa==='alu',zA.id),zA);
ok('Fensterplan nennt die Farbe',await E(()=>{const o=CAD.findAny('F1');o.fa='anth';return CAD.fenFaText(o)==='Anthrazitgrau RAL 7016'}));
if(rot)process.exitCode=1;await zu();console.log('errs',JSON.stringify(errs))})();
