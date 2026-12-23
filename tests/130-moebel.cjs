// mod:moebel – Symbolsuche, Möbel, Phase neuer Elemente, Küche aus Modulen, 3D-Stühle mit Beinen, Fensterliste ohne Doppel
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
const box=await p.locator('#svg').boundingBox();
const S=(x,y)=>ev(([x,y])=>{const q=CAD.W2S([x,y]),b=CAD.svg.getBoundingClientRect();return[b.left+q[0],b.top+q[1]]},[x,y]);// Lage des Plans jedes Mal neu: die linke Spalte ändert ihre Breite
const setzen=async(x,y)=>{const s=await S(x,y);await p.mouse.move(s[0]-20,s[1]-10);await p.mouse.move(s[0],s[1],{steps:4});await W(150);return s};
const galerie=async q=>{await p.click('#rb .lsdd[data-lsgal="symbol"]');await W(250);const f=await ev(()=>document.activeElement&&document.activeElement.closest('.mbsuch')?1:0);await p.keyboard.type(q,{delay:20});await W(120);return f};
const sichtbar=()=>ev(()=>[...document.querySelectorAll('#lsGal .lsgi')].filter(b=>b.style.display!=='none').map(b=>b.querySelector('span').textContent));
const letztes=()=>ev(()=>{const a=CAD.M.store.symb;return a[a.length-1]});

// 1. Symbolsuche: Fokus beim Öffnen, Synonyme, Enter setzt den ersten Treffer
let f=await galerie('Kochherd');ok(f===1,'Galerie Symbol: Suchfeld hat den Fokus');
let v=await sichtbar();ok(v.length>=1&&/Kochfeld/.test(v[0]),'«Kochherd» findet Kochfeld: '+v.join(' | '));
for(const [q,re] of [['Abwasch',/Spüle/],['Spülbecken',/Spüle/],['Kühlschrank',/Kühlschrank/],['Couch',/sofa/i],['TV',/TV-Möbel/]]){
 await p.fill('#lsGal .mbsuch input',q);await W(80);v=await sichtbar();ok(v.length&&re.test(v[0])&&v.every(x=>!/Kontrollschacht|links/.test(x)||re.test(x)),'«'+q+'» → '+v.slice(0,3).join(' | '))}
await p.fill('#lsGal .mbsuch input','xyzq');await W(80);ok((await sichtbar()).length===0&&await ev(()=>/Nichts gefunden/.test(document.querySelector('#lsGal').textContent)),'kein Treffer: Hinweis');
await p.fill('#lsGal .mbsuch input','Kochherd');await p.keyboard.press('Enter');await W(300);
ok(await ev(()=>CAD.tool==='symbol'&&!document.querySelector('#lsGal').classList.contains('on')),'Enter: Kochfeld gewählt, Galerie zu');
await setzen(9.5,3);await p.mouse.click(...(await S(9.5,3)));await W(300);
let e=await letztes();ok(e&&e.s==='herd'&&e.ph==='n','Kochfeld gesetzt (Umbau → Neu)');
await p.keyboard.press('Escape');await W(100);

// 2. Phase Bestand: Sofa am Fadenkreuz, Leertaste dreht, an der Wand; bekommt Bestand
await p.selectOption('#stbar #phsel','bestand');await W(300);ok(await ev(()=>CAD.M.pv==='bestand'),'Phase Bestand');
await galerie('Sofa 2-Pl');await p.keyboard.press('Enter');await W(250);
await setzen(3,2.4);ok(await ev(()=>!!document.querySelector('#svg .hint [data-sym="sofa2"]')),'Vorschau am Fadenkreuz vor dem Klick');
await p.keyboard.press(' ');await W(150);await p.mouse.move(...(await S(3,2.45)));await W(150);
ok(await ev(()=>CAD.zeichnen2d.st.rot===90),'Leertaste dreht 90°');
await p.mouse.click(...(await S(3,2.45)));await W(300);e=await letztes();
ok(e.s==='sofa2'&&e.ph==='b'&&e.rot===90,'Sofa in Bestand gesetzt: ph=b, 90° '+JSON.stringify([e.s,e.ph,e.rot]));
// an der Wand: Ecksofa nahe Nordwand Wohnen
await p.evaluate(()=>CAD.SYMB.pick('ecksofa'));await setzen(2.5,4.1);await p.mouse.click(...(await S(2.5,4.1)));await W(300);e=await letztes();
ok(e.s==='ecksofa'&&e.ph==='b'&&Math.round(e.rot)===0&&Math.abs(e.p[1]+.9-4.54)<.02,'Ecksofa an der Nordwand ausgerichtet, Bestand '+JSON.stringify([e.rot,e.p,e.ph]));
// auch direkt in die Liste geschriebene Elemente (Apparate, Importe) bekommen die Phase
// Ecke links: Spiegeln (Griff ⇋ am gewählten Ecksofa)
await p.keyboard.press('Escape');await W(100);await p.waehlen().catch(()=>{});await p.mouse.click(...(await S(e.p[0]-.5,e.p[1]+.5)));await W(250);
{const g=await p.locator('#svg [data-zg="mir"] circle').boundingBox();ok(!!g,'Spiegelgriff am Ecksofa');if(g){await p.mouse.click(g.x+g.width/2,g.y+g.height/2);await W(300)}}
ok(await ev(id=>CAD.findAny(id).mir===true,e.id),'Ecksofa gespiegelt: Ecke links');
await ev(()=>{CAD.M.symb.push({id:CAD.nid('ZS'),lv:CAD.M.cur,s:'wm',p:[1,1],rot:0});CAD.commit()});ok((await letztes()).ph==='b','direkt eingetragenes Symbol: Bestand');
await p.selectOption('#stbar #phsel','umbau');await W(300);
ok(await ev(()=>{const a=CAD.M.store.symb.filter(x=>x.ph==='b');return a.length>=3&&a.every(x=>CAD.SYMB.symCol(x,false)==='#111')}),'im Bestand gesetzte Symbole bleiben in Umbau schwarz');
await ev(()=>CAD.SYMB.pick('stuhl'));await setzen(1,1.5);await p.mouse.click(...(await S(1,1.5)));await W(300);e=await letztes();
ok(e.s==='stuhl'&&e.ph==='n'&&(await ev(x=>CAD.SYMB.symCol(x,false),e))==='#e10600','Stuhl in Umbau: Neu (rot)');
await p.keyboard.press('Escape');await W(100);

// 3. Tisch mit Stühlen, eckiger Tisch: Grösse eintippen
await galerie('Tisch 120');await p.keyboard.press('Enter');await W(200);await setzen(3.2,1.3);await p.mouse.click(...(await S(3.2,1.3)));await W(300);const tisch=await letztes();ok(tisch.s==='tisch4','Tisch 120/80 mit 4 Stühlen gesetzt');
await galerie('Tisch eckig');await p.keyboard.press('Enter');await W(200);await setzen(5,3);await p.mouse.click(...(await S(5,3)));await W(300);let te=await letztes();ok(te.s==='tisch_e','Tisch eckig gesetzt');
await p.keyboard.press('Escape');await W(100);await p.waehlen().catch(()=>{});await W(100);
await p.mouse.click(...(await S(5,3)));await W(300);
{const t=await p.locator(`#svg [data-tx="zs:${te.id}:w"]`).boundingBox();ok(!!t,'blaues Mass am Tisch');if(t){await p.mouse.click(t.x+t.width/2,t.y+t.height/2);await W(200);await p.keyboard.press('Control+A');await p.keyboard.type('200');await p.keyboard.press('Enter');await W(300)}}
te=await ev(id=>CAD.findAny(id),te.id);ok(Math.abs(te.w-2)<1e-6,'Tisch auf 200 cm eingetippt: '+te.w);

// 4. Küche aus Modulen: Länge 3.00 → 5 Module (3.60 hat zwischen den Wänden keinen Platz: 3.57), Modul tauschen, ganze Küche verschieben
await p.keyboard.press('Escape');await galerie('Küchenkombination');v=await sichtbar();ok(/Küchenzeile/.test(v[0]||''),'«Küchenkombination» findet die Küchenzeile');
await p.keyboard.press('Enter');await W(200);await setzen(7.6,.5);await p.mouse.click(...(await S(7.6,.5)));await W(300);let k=await letztes();
ok(k.s==='kueche'&&Array.isArray(k.mods)&&k.mods.length===4&&Math.round(k.rot)===180,'Küche 2.40 an der Südwand: 4 Module '+JSON.stringify([k.mods,k.rot,k.p]));
await p.keyboard.press('Escape');await W(100);await p.waehlen().catch(()=>{});
{const c=await ev(id=>{const e=CAD.findAny(id);return CAD.SYMB.symXf(e)([1.2,.3])},k.id);await p.mouse.click(...(await S(c[0],c[1])));await W(300)}
ok(await ev(id=>CAD.sel===id,k.id),'Küche angeklickt');
{const t=await p.locator(`#svg [data-tx="zs:${k.id}:w"]`).boundingBox();if(t){await p.mouse.click(t.x+t.width/2,t.y+t.height/2);await W(200);await p.keyboard.press('Control+A');await p.keyboard.type('300');await p.keyboard.press('Enter');await W(300)}}
k=await ev(id=>CAD.findAny(id),k.id);ok(Math.abs(k.w-3)<1e-6&&k.mods.length===5,'Länge 3.00 → 5 Module: '+JSON.stringify(k.mods));
ok(await ev(()=>!!document.querySelector('#props [data-mbmod="4"]')),'Modulliste rechts');
// Rechtsklick auf Modul 2 → tauschen gegen Hochschrank
{const c=await ev(id=>{const e=CAD.findAny(id);return CAD.SYMB.symXf(e)([.9,.3])},k.id);await p.mouse.click(...(await S(c[0],c[1])),{button:'right'});await W(300)}
let menu=await ev(()=>(document.querySelector('#kxMenu')||{}).textContent||'');ok(/Modul 2 tauschen/.test(menu),'Rechtsklick: Modul 2 tauschen');
await p.click('#kxMenu .it:has-text("Modul 2 tauschen")');await W(200);await p.click('#kxMenu .it:has-text("Hochschrank")');await W(300);
k=await ev(id=>CAD.findAny(id),k.id);ok(k.mods[1]==='h'&&k.mods.length===5,'Modul 2 ist Hochschrank: '+JSON.stringify(k.mods));
// ganze Küche ziehen
{const p0=k.p.slice(),c=await ev(id=>{const e=CAD.findAny(id);return CAD.SYMB.symXf(e)([2.7,.3])},k.id);const a=await S(c[0],c[1]),b=await S(c[0]+.4,c[1]);
 await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+(b[0]-a[0])/2,a[1],{steps:3});await p.mouse.move(...b,{steps:3});await p.mouse.up();await W(300);
 const k2=await ev(id=>CAD.findAny(id),k.id);ok(Math.abs(k2.p[0]-p0[0])>.2&&JSON.stringify(k2.mods)===JSON.stringify(k.mods)&&k2.w===k.w,'ganze Küche verschoben, Module bleiben '+JSON.stringify([p0,k2.p]))}
// Leertaste dreht die gewählte Küche
{const r0=await ev(id=>CAD.findAny(id).rot,k.id);await p.keyboard.press(' ');await W(250);ok(await ev(([id,r0])=>Math.round(CAD.findAny(id).rot)===(Math.round(r0)+90)%360,[k.id,r0]),'Leertaste dreht die ganze Küche');await p.keyboard.press('Control+z');await W(300);ok(await ev(([id,r0])=>Math.round(CAD.findAny(id).rot)===Math.round(r0),[k.id,r0]),'Ctrl+Z dreht zurück')}
// alte Küchenkombination wird umgewandelt
await ev(()=>{CAD.M.symb.push({id:CAD.nid('ZS'),lv:'OG',s:'kueche',p:[5,1],rot:0,w:3});CAD.commit()});
ok(await ev(()=>{const e=CAD.M.store.symb.find(x=>x.lv==='OG'&&x.s==='kueche');return e&&e.mods&&e.mods.length===5}),'alte Küchenkombination 3.00 → 5 Module');
// 2D: Spüle und Kochfeld als Symbol, Oberschränke gestrichelt
ok(await ev(id=>{const g=[...document.querySelectorAll('#svg g[data-sym="kueche"]')].find(x=>x.querySelector(`[data-id="${id}"]`));return !!g&&g.querySelectorAll('path[stroke-dasharray]').length>=1&&g.querySelectorAll('path').length>=12},k.id),'Küche 2D: Module, Oberschränke gestrichelt');

// 5. Fensterliste: gleiche Masse und Art nur einmal, nach Art gruppiert, Revit-Name nur als Suchbegriff
await ev(()=>{CAD.FTPL.push({id:'RV1200',name:'FE 2 tlg - konfigurierbar - 1200 x 1400',w:1.2,h:1.4,sill:.9})});
await p.keyboard.press('Escape');await p.click('#rb .lsdd[data-lsgal="fenster"]');await W(300);
let L=await ev(()=>({h:[...document.querySelectorAll('#lsGal .lsgb h5')].map(h=>h.textContent),n:[...document.querySelectorAll('#lsGal .lsgi span')].map(s=>s.textContent)}));
ok(L.n.filter(x=>/120\/140$/.test(x)&&/^Fenster/.test(x)).length===1&&!L.n.some(x=>/^FE\b/.test(x)),'Fenster 120/140 nur einmal, kein Revit-Name als Zeile: '+L.n.join(' | '));
ok(L.n.filter(x=>/300\/230/.test(x)).length===1&&L.h.includes('Hebeschiebe')&&L.h.includes('Fenster'),'Hebeschiebe einmal, nach Art gruppiert: '+L.h.join(', '));
ok(await ev(()=>[...document.querySelectorAll('#lsGal .lsgi small')].some(s=>/\d+× im Projekt/.test(s.textContent))),'Anzahl im Projekt');
await p.keyboard.type('konfigurierbar');await W(120);v=await ev(()=>[...document.querySelectorAll('#lsGal .lsgi')].filter(b=>b.style.display!=='none').map(b=>b.querySelector('span').textContent));
ok(v.length===1&&v[0]==='Fenster 120/140','Revit-Name findet den Typ: '+v.join(' | '));
await p.keyboard.press('Escape');await W(100);

// 6. 3D: Stühle mit Beinen ab Boden, Lehne vom Tisch weg; Küche mit Becken und Kochfeld
await p.click('#pbtree >> text=3D-Ansicht');await W(1800);
const d3=await ev(id=>{const e=CAD.findAny(id),P=[];for(const m of CAD.model3.children){const ids=m.userData&&m.userData.ids;if(!ids||!m.geometry)continue;const a=m.geometry.attributes.position.array;
  for(let t=0;t<ids.length;t++)if(ids[t]===id)for(let j=0;j<9;j+=3)P.push([a[t*9+j],a[t*9+j+1],a[t*9+j+2]])}
 const z0=CAD.M.levels.find(l=>l.id===e.lv).z,hs=P.map(q=>q[1]-z0),ys=P.map(q=>-q[2]);
 const boden=P.filter(q=>q[1]-z0<.001),hoch=P.filter(q=>q[1]-z0>.8);
 // Beine: Punkte am Boden ausserhalb des Tischblatts (Stuhlbeine)
 const bodenStuhl=boden.filter(q=>Math.abs(-q[2]-e.p[1])>.45).length;
 return{n:P.length,min:Math.min(...hs),max:Math.max(...hs),bodenStuhl,lehneMin:Math.min(...hoch.map(q=>Math.abs(-q[2]-e.p[1])))}},tisch.id);
ok(d3.n>0&&Math.abs(d3.min)<1e-6,'3D-Tisch mit Stühlen steht auf dem Boden (min '+d3.min+')');
ok(d3.bodenStuhl>=16*3,'Stühle haben Beine bis zum Boden ('+d3.bodenStuhl+' Punkte)');
ok(d3.lehneMin>.7,'Lehnen vom Tisch weg (Abstand Mitte '+d3.lehneMin.toFixed(2)+' m)');
ok(await ev(()=>CAD.model3.children.some(m=>m.userData&&m.userData.moebel==='kueche'&&m.material&&m.material.color&&m.material.color.getHex()===0xb8bcc0)&&CAD.model3.children.some(m=>m.userData&&m.userData.moebel==='kueche'&&m.material.color.getHex()===0x1d1d1f)),'3D-Küche: Becken und Kochfeld');
await p.screenshot({path:'/tmp/moebel-3d.png'});
// Kontrollbild: aufgeräumte Szene im Grundriss
await p.click('#pbtree >> text=Erdgeschoss');await W(600);
await ev(()=>{const C=CAD;C.M.store.symb.length=0;C.M.symb.length=0;C.commit();const P=(s,x,y,o={})=>{const pl=C.SYMB.symPlace([x,y],{s,rot:o.rot||0,w:o.w});C.M.symb.push(Object.assign({id:C.nid('ZS'),lv:'EG',s,p:pl.p,rot:pl.rot,mir:false},o.w?{w:o.w}:{}));C.commit()};
 P('kueche',8,.5,{w:3});P('tisch4',8,2.8);P('ecksofa',2.5,4.1);P('tvm',2.5,.5);P('tisch_r',4.8,2.6);P('stuhl',4.8,1.7);P('sofa2',1.5,2.6,{rot:90});C.select(null);C.pv.cx=5;C.pv.cy=2.4;C.pv.s=95;C.renderPlan()});
await W(500);await p.screenshot({path:'/tmp/moebel-ergebnis.png'});
console.log(fehler.length?'FEHLER: '+fehler.join('; '):'alles ok');console.log('errs',errs);await zu()})();
