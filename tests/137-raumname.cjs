// mod:raumname – Raumname aus dem Inhalt, Name von Hand bleibt fix, WC in die Wand schieben
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});const ev=(f,a)=>p.evaluate(f,a);const W=(t=250)=>p.waitForTimeout(t);
await p.click('#ssel [data-s="100"]');await W(200);const s0=await ev(()=>{CAD.pv.cx=19;CAD.pv.cy=3.4;CAD.renderPlan();return CAD.pv.s});await W();
const box=await p.locator('#svg').boundingBox();
const S=(x,y)=>ev(([x,y])=>{const q=CAD.W2S([x,y]),b=CAD.svg.getBoundingClientRect();return[b.left+q[0],b.top+q[1]]},[x,y]);// Lage des Plans jedes Mal neu: die linke Spalte ändert ihre Breite
const raumBei=(x,y)=>ev(([x,y])=>{const r=CAD.M.rooms.find(r=>r.lv===CAD.M.cur&&CAD.inPoly([x,y],r.poly));return r&&{id:r.id,name:r.name,nutz:r.nutz,fix:!!r.nameFix}},[x,y]);
const zeichneRaum=async(a,b)=>{await p.click('[data-t="room"]');await W(200);await p.mouse.move(...await S(...a));await p.mouse.click(...await S(...a));await W(150);
 await p.mouse.move(...await S(...b),{steps:5});await p.mouse.click(...await S(...b));await W(400);await p.keyboard.press('Escape');await W(150)};
const setze=async(k,x,y)=>{await ev(k=>CAD.SYMB.pick(k),k);await W(150);const s=await S(x,y);await p.mouse.move(s[0]-15,s[1]-8);await p.mouse.move(...s,{steps:4});await W(120);await p.mouse.click(...s);await W(300);
 return ev(()=>{const a=CAD.M.symb;return a[a.length-1]})};

// 0. Beispielhaus: bestehende Namen bleiben, auch mit Symbol (Bett im «Wohnen/Essen»)
await ev(s0=>{CAD.pv.cx=5;CAD.pv.cy=4;CAD.renderPlan()});await W();
await setze('bett90',3,2);ok(await ev(()=>CAD.M.rooms.some(r=>r.lv==='EG'&&r.name==='Wohnen/Essen'&&r.nameAuto==null)),'Beispielhaus: «Wohnen/Essen» bleibt trotz Bett (bestehender Name)');
await p.keyboard.press('Escape');
await p.click('#dmenu');await p.click('#dmenuL [data-dm="neu-leer"]');await W(400);
await ev(s0=>{CAD.pv.cx=19;CAD.pv.cy=3.4;CAD.pv.s=s0;CAD.renderPlan()},s0);await W();
// 1. Raum zeichnen, Dusche + Lavabo + WC → «DU/WC»
await zeichneRaum([14,0],[16.4,2.4]);
let r=await raumBei(15.2,1.2);ok(r&&/^Zimmer \d+$|^Raum \?$/.test(r.name),'Raum gezeichnet: '+JSON.stringify(r));
let e=await setze('dusche',14.5,.5);ok(e&&e.s==='dusche','Dusche gesetzt');
r=await raumBei(15.2,1.2);ok(r.name==='Dusche'&&r.nutz==='Bad/WC','nur Dusche → «Dusche», Nutzung Bad/WC: '+r.name+' / '+r.nutz);
e=await setze('lavabo',15.9,2.1);ok(e&&e.s==='lavabo','Lavabo gesetzt');
const wc=await setze('wc',15.9,.5);ok(wc&&wc.s==='wc','WC gesetzt (an der Wand)');
r=await raumBei(15.2,1.2);ok(r.name==='DU/WC','Dusche + Lavabo + WC → «DU/WC» (Christian 21.12.2026): '+r.name);
ok(await ev(id=>{const t=document.querySelector(`#svg [data-tx="r:${id}:name"]`);return t&&t.textContent},r.id)==='DU/WC','Stempel zeigt «DU/WC»');
ok(await ev(id=>CAD.bwd(CAD.findAny(id))[0],r.id)==='Platten','Bodenbelag folgt: Platten');
// Wanne dazu → «Bad», wieder weg → «Dusche»
const wa=await setze('wanne',14.9,2.0);r=await raumBei(15.2,1.2);ok(r.name==='Bad','mit Wanne → «Bad»: '+r.name);
await ev(id=>{CAD.select(id)},wa.id);await p.keyboard.press('Shift+Delete');await W(300);
r=await raumBei(15.2,1.2);ok(r.name==='DU/WC','Wanne gelöscht → wieder «DU/WC»: '+r.name);

// 2. WC in die Wand schieben: gegen die Wand ziehen
await p.keyboard.press('Escape');await p.waehlen().catch(()=>{});await W(100);
await ev(id=>{CAD.vorwandstd.weglassen(CAD.findAny(id));CAD.commit()},wc.id);await W(200);// ohne Vorwand (steht seit 24.12.2026 von selbst dahinter, Test 230)
const g=await ev(id=>{const e=CAD.findAny(id),Z=CAD.SYMB,[w,d]=Z.symSize(e),X=Z.symXf(e),B=X([w/2,0]),F=X([w/2,d]),l=Math.hypot(F[0]-B[0],F[1]-B[1]);return{c:X([w/2,d*.75]),u:[(B[0]-F[0])/l,(B[1]-F[1])/l],p:e.p,t:CAD.raumname.einTiefe(e)}},wc.id);
ok(g.t===0,'WC zuerst an der Wandkante (nicht in der Wand)');
{const a=await S(...g.c),b=await S(g.c[0]+g.u[0]*.2,g.c[1]+g.u[1]*.2);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+(b[0]-a[0])*.5,a[1]+(b[1]-a[1])*.5,{steps:4});await p.mouse.move(...b,{steps:4});await W(150);await p.mouse.up();await W(300)}
let t=await ev(id=>CAD.raumname.einTiefe(CAD.findAny(id)),wc.id);
ok(Math.abs(t-.15)<.005,'WC gegen die Wand gezogen → Spülkasten 15 cm in der Wand: '+t);
ok(await ev(id=>{const g=[...document.querySelectorAll('#svg [data-sym="wc"] path')];return g.filter(x=>x.getAttribute('stroke-dasharray')).length>=2},wc.id),'Teil in der Wand gestrichelt');
await ev(id=>{CAD.sel=id;CAD.pv.cx=15.9;CAD.pv.cy=.6;CAD.pv.s=260;CAD.refresh()},wc.id);await W(300);await p.screenshot({path:'/tmp/raumname-wc.png'});
r=await raumBei(15.2,1.2);ok(r.name==='DU/WC','WC in der Wand zählt weiter zum Raum: '+r.name);
// Rechtsklick-Eintrag «Vor die Wand»
const ct=await ev(id=>CAD.HOOKS.ctx.flatMap(f=>{try{return f(id)||[]}catch(e){return[]}}).map(x=>x.t),wc.id);
ok(ct.includes('Vor die Wand'),'Rechtsklick bietet «Vor die Wand»');
await ev(id=>CAD.raumname.schieben(id,false),wc.id);t=await ev(id=>CAD.raumname.einTiefe(CAD.findAny(id)),wc.id);ok(t===0,'«Vor die Wand»: WC wieder an der Wandkante');
await ev(id=>CAD.raumname.schieben(id,true),wc.id);t=await ev(id=>CAD.raumname.einTiefe(CAD.findAny(id)),wc.id);ok(Math.abs(t-.15)<.005,'«In die Wand schieben»: 15 cm');
await ev(s0=>{CAD.sel=null;CAD.pv.cx=19;CAD.pv.cy=3.4;CAD.pv.s=s0;CAD.refresh()},s0);await W(300);

// 3. Bett in anderem Raum → «Zimmer 1»
await zeichneRaum([14,3.2],[18,6.8]);
r=await raumBei(16,5);ok(r&&r.id,'zweiter Raum gezeichnet: '+JSON.stringify(r));
e=await setze('bett160',16,5);ok(e&&e.s==='bett160','Bett gesetzt');
r=await raumBei(16,5);ok(r.name==='Zimmer 1'&&r.nutz==='Schlafen','Bett → «Zimmer 1», Nutzung Schlafen: '+r.name+' / '+r.nutz);

// 4. Name von Hand → bleibt nach weiterem Symbol
await p.keyboard.press('Escape');await p.waehlen().catch(()=>{});await W(150);
{const b=await p.locator(`#svg [data-tx="r:${r.id}:name"]`).first().boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await W(250)}
await p.keyboard.press('Control+a');await p.keyboard.type('Gästezimmer');await p.keyboard.press('Enter');await W(300);
r=await raumBei(16,5);ok(r.name==='Gästezimmer'&&r.fix,'Name eingetippt: «Gästezimmer», fix');
await setze('sofa',15,4);await p.keyboard.press('Escape');
r=await raumBei(16,5);ok(r.name==='Gästezimmer','nach Sofa bleibt der Name von Hand: '+r.name);
// wieder automatisch (Knopf rechts)
await ev(id=>CAD.select(id),r.id);await W(250);
ok(await p.locator('#kzCtx [data-rnauto]').count()>0,'Eigenschaften: «wieder automatisch»');
await p.click('#kzCtx [data-rnauto]');await W(300);r=await raumBei(16,5);ok(r.name==='Zimmer 1'&&!r.fix,'wieder automatisch → «Zimmer 1»: '+r.name);

// 5. Küche + Tisch + Sofa, Reduit, bestehende Namen unberührt
await zeichneRaum([19,0],[24,4]);
await setze('kueche',21.5,3.5);r=await raumBei(21.5,2);ok(r.name==='Küche'&&r.nutz==='Kochen','nur Küche → «Küche»: '+r.name);
await setze('tisch_e',21.5,2);r=await raumBei(21.5,2);ok(r.name==='Küche/Essen','Küche + Tisch → «Küche/Essen»: '+r.name);
await setze('sofa',20.5,.7);r=await raumBei(21.5,2);ok(r.name==='Wohnen/Essen/Küche'&&r.nutz==='Wohnen','+ Sofa → «Wohnen/Essen/Küche»: '+r.name);
await zeichneRaum([19,5],[20.6,6.8]);r=await raumBei(19.8,6);ok(r&&r.name==='Reduit'&&r.nutz==='Abstellen','kleiner Raum ohne Symbole → «Reduit»: '+JSON.stringify(r));
// Rückgängig
await p.keyboard.press('Escape');await ev(()=>CAD.undo());await W(200);ok(!(await raumBei(19.8,6)),'Ctrl+Z nimmt den letzten Raum zurück');
await ev(s0=>{CAD.sel=null;CAD.pv.cx=19;CAD.pv.cy=3.4;CAD.pv.s=s0;CAD.refresh()},s0);await W(300);
await p.screenshot({path:'/tmp/raumname-ergebnis.png'});
// 6. Schreibtisch und Bürostuhl → «Büro» (Christian 26.12.2026), auch wo der Raum vorher «Keller» hiess; Bett → Zimmer; Name von Hand bleibt
await p.click('#dmenu');await p.click('#dmenuL [data-dm="neu-leer"]');await W(400);
await ev(s0=>{CAD.pv.cx=19;CAD.pv.cy=3.4;CAD.pv.s=s0;CAD.renderPlan()},s0);await W();
await zeichneRaum([14,0],[18,4]);
const L0=await ev(()=>{const l=CAD.lvOf(CAD.M.cur),n=l.name;l.name='Untergeschoss';CAD.commit();return n});
const da=()=>raumBei(16.9,3.6);const weg=async e=>{await ev(id=>CAD.select(id),e.id);await p.keyboard.press('Shift+Delete');await W(300)};
const belag=()=>ev(()=>CAD.bwd(CAD.M.rooms.find(r=>r.lv===CAD.M.cur&&CAD.inPoly([16.9,3.6],r.poly)))[0]);
r=await da();ok(r.name==='Keller'&&r.nutz==='Abstellen','leerer Raum im UG → «Keller»: '+JSON.stringify(r));
let wm=await setze('wm',14.5,.5);r=await da();ok(r.name==='Waschküche'&&r.nutz==='Abstellen','UG + Waschmaschine → «Waschküche»: '+r.name);
let bo=await setze('boiler',17.4,.5);r=await da();ok(r.name==='Technik'&&r.nutz==='Technik','UG + Boiler → «Technik»: '+r.name);
await weg(bo);await weg(wm);r=await da();ok(r.name==='Keller','Geräte weg → wieder «Keller»: '+r.name);
const st=await setze('schreibtisch',16,1.2);ok(st&&st.s==='schreibtisch','Schreibtisch gesetzt');const bs=await setze('buerostuhl',16,2.2);ok(bs&&bs.s==='buerostuhl','Bürostuhl gesetzt');
r=await da();ok(r.name==='Büro'&&r.nutz==='Wohnen','Schreibtisch + Bürostuhl → «Büro» statt «Keller»: '+r.name+' / '+r.nutz);
ok(await ev(id=>{const t=document.querySelector(`#svg [data-tx="r:${id}:name"]`);return t&&t.textContent},r.id)==='Büro','Stempel zeigt «Büro»');
await ev(n=>{CAD.lvOf(CAD.M.cur).name=n;CAD.commit()},L0);r=await da();ok(r.name==='Büro'&&await belag()==='Parkett','im Erdgeschoss «Büro», Belag Parkett: '+r.name+' / '+await belag());
const az=()=>ev(()=>{const g=CAD.NW.levelGeo(CAD.M.cur);return{kind:g.kind,agf:g.agf,abz:g.abz.map(a=>a.name)}});
const az1=await az();ok(az1.kind==='VG'&&!az1.abz.includes('Büro')&&az1.agf>15.9,'Büro zählt zur AZ: '+JSON.stringify(az1));
const az2=await ev(id=>{const r=CAD.findAny(id),n=r.name;r.name='Technik';const g=CAD.NW.levelGeo(r.lv);r.name=n;return g.agf},r.id);ok(az2<az1.agf-15,'als «Technik» wäre er abgezogen: '+az2);
ok(await ev(id=>CAD.CHK.some(c=>c[2]===id&&/kein Fenster/.test(c[1])),r.id),'Büro ohne Fenster wird gemeldet wie ein Wohnraum');
await p.screenshot({path:'/tmp/raumname-buero.png'});
const bt=await setze('bett90',14.8,2.6);r=await da();ok(/^Zimmer \d+$/.test(r.name)&&r.nutz==='Schlafen','mit Bett → «Zimmer n»: '+r.name);
await weg(bt);r=await da();ok(r.name==='Büro','Bett weg → wieder «Büro»: '+r.name);
await weg(st);await weg(bs);r=await da();ok(r.name!=='Büro'&&r.name!=='Keller','Möbel weg → Grundname: '+r.name);
// Waschküche auch im Wohngeschoss, zählt dort zur AZ (BauV § 32 Abs. 2); mit WC oder Küche nicht; unter 4 m² Reduit
wm=await setze('tu',14.5,.5);r=await da();ok(r.name==='Waschküche'&&r.nutz==='Abstellen','EG + Tumbler allein → «Waschküche»: '+r.name);
const az3=await az();ok(az3.kind==='VG'&&!az3.abz.includes('Waschküche')&&az3.agf>15.9,'Waschküche im Vollgeschoss zählt zur AZ: '+JSON.stringify(az3));
const wc2=await setze('wc',17.6,2);r=await da();ok(r.name==='WC','Tumbler + WC → «WC»: '+r.name);await weg(wc2);
const kue=await setze('kueche',16,.4);r=await da();ok(r.name==='Küche','Tumbler + Küche → «Küche»: '+r.name);await weg(kue);
await weg(wm);r=await da();ok(r.name!=='Waschküche','Tumbler weg → Grundname: '+r.name);
await zeichneRaum([20,0],[21.7,2]);await setze('wm',20.5,.5);r=await raumBei(21.4,1.7);ok(r&&r.name==='Reduit','Waschmaschine in 3.4 m² → «Reduit»: '+(r&&r.name));
await ev(id=>{const r=CAD.findAny(id);r.name='Archiv';CAD.commit()},(await da()).id);await setze('schreibtisch',16,1.2);r=await da();ok(r.name==='Archiv','Name von Hand bleibt trotz Schreibtisch: '+r.name);
console.log(fehler.length?'FEHLER '+fehler.length:'alles ok');
console.log('errs',errs);await zu()})();
