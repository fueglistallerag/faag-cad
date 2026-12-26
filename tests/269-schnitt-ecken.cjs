// Test 269 (mod:schnitt2, huelle, unterbau; Christian 26.12.2026): Schnitt sauber.
// «Ecken sind nicht sauber. Die Überlappung der beiden Decken auch vermassen und verschiebbar machen. Würde mal als Standard 40cm nehmen.»
// «Diese Ecke hat es noch viel» → gleiches Material als eine Fläche, geschlossener Umriss mit Gehrung, keine feine Fugenlinie.
// «Magerbeton kann gleichbreit wie Beton und Isolation zusammen gezeichnet werden und mit einer feinen Linie»
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const chk=re=>ev(r=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>new RegExp(r).test(c[1])).map(c=>c[1]),re);
try{
await W(800);
ok(await ev(()=>CAD.blank().deckUeb===.4),'neues Projekt: Überlappung am Deckenversatz 40 cm');
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,12],[0,12]]);Wl('OG',[[0,6],[12,6],[12,12],[0,12]]);C.commit();C.M.secs[0].a=[6,1];C.M.secs[0].b=[6,10];C.commit()});await W(300);
await p.click('#pbtree >> text=Schnitt A');await W(1200);await ev(()=>CAD.setScale(50));await W(800);
const BK=()=>ev(()=>{const D=CAD.elevData(),B=D.cuts.filter(c=>c.uzV);return B.length?Math.max(...B.map(c=>c.u1))-Math.min(...B.map(c=>c.u0)):0});
let b=await BK();ok(Math.abs(b-.4)<.002,'Betonbalken am Deckenversatz 40 cm breit ('+b.toFixed(3)+')');
// Mass im Schnitt anklicken und eintippen wie ein Mensch
await ev(()=>{const C=CAD,D=C.elevData(),B=D.cuts.find(c=>c.uzV);C.pv.cx=B.u0+.2;C.pv.cy=B.z0;C.pv.s=300;C.renderElev()});await W(600);
const g=p.locator('#svg [data-ed^="dueb:"]');ok(await g.count()===1,'Überlappung im Schnitt vermasst');
ok((await g.locator('text').textContent())==='40','Masszahl 40');
await g.click();await W(200);await p.keyboard.press('Control+A');await p.keyboard.type('55');await p.keyboard.press('Enter');await W(600);
b=await BK();ok(Math.abs(b-.55)<.002,'eingetippt 55 cm: Balken 55 cm ('+b.toFixed(3)+')');
ok(await ev(()=>(CAD.M.terrasse||[]).some(e=>Math.abs(e.ueb-.55)<1e-6)),'gilt für diese Terrasse (M.terrasse[].ueb)');
// Fenstertür auf die Terrasse: Rahmen bis auf die abgesenkte Decke, Dämmung bis an den Rahmen («Fensterrahmen bis Beton … sonst haben wir eine Wärmebrücke»)
await ev(()=>{const C=CAD,M=C.M,w=M.walls.find(x=>x.lv==='OG'&&x.a[1]===6&&x.b[1]===6);M.open.push({id:'FT1',kind:'fenster',wall:w.id,t:6,w:1.2,h:2.3,sill:0});C.commit();C.renderElev()});await W(500);
const FT=await ev(()=>{const D=CAD.elevData(),fr=D.cuts.find(c=>c.ftUnten===2),x=D.cuts.find(c=>c.ftUnten===1);if(!fr||!x)return{fr:!!fr,x:!!x};
 const a=Math.min(fr.u0,x.u0),b=Math.max(fr.u1,x.u1),zL=fr.z0;const unten=D.cuts.find(c=>c.mat==='beton'&&!c.poly&&Math.abs(c.z1-zL)<.003&&c.u0<a+.003&&c.u1>b-.003);
 const drin=D.cuts.filter(c=>c.mat==='beton'&&!c.poly&&!c.thin&&c.u1>a+.003&&c.u0<b-.003&&c.z1>zL+.01&&c.z0<fr.z1-.01);return{fr:true,x:true,unten:!!unten,drin:drin.length,xps:x.art,hz:+(fr.z1-fr.z0).toFixed(3)}});
ok(FT.fr&&FT.x&&FT.unten&&FT.drin===0&&FT.xps==='d_xps','Fenstertür: Rahmen und XPS bis auf die abgesenkte Decke, kein Beton unter der Tür '+JSON.stringify(FT));
// Umriss geschlossen, eine Fläche je Material
const U=await ev(()=>{const u=document.querySelector('#svg [data-s2um="beton"]'),d=u?u.getAttribute('d'):'';return{m:(d.match(/M/g)||[]).length,z:(d.match(/Z/g)||[]).length,lj:u&&u.getAttribute('stroke-linejoin'),f:document.querySelectorAll('#svg [data-usf="beton"]').length}});
ok(U.m>0&&U.m===U.z&&U.lj==='miter','Beton-Umriss als geschlossene Ringe mit Gehrung '+JSON.stringify(U));
ok(U.f===1,'Beton als eine Fläche gefüllt (keine Fugenlinien zwischen Wand und Decke)');
// Magerbeton: so breit wie Beton und Aussendämmung, feine Linie
const MB=await ev(()=>{const D=CAD.elevData(),mb=D.cuts.filter(c=>c.art==='mager'&&c.z1-c.z0<.2&&c.u1-c.u0<1.5);return mb.map(m=>{const dm=D.cuts.filter(c=>!c.poly&&c.mat==='daemm'&&c.z1-c.z0>.3&&Math.abs(c.z0-m.z1)<.03);const fr=D.cuts.find(c=>c.poly&&c.s50==='frost');
  const aus=dm.find(c=>Math.abs(c.u1-m.u0)<.003||Math.abs(c.u0-m.u1)<.003)?false:dm.some(c=>Math.abs(c.u0-m.u0)<.003||Math.abs(c.u1-m.u1)<.003);
  const inn=fr?fr.poly.some(q=>Math.abs(q[0]-m.u0)<.003||Math.abs(q[0]-m.u1)<.003):false;return{aus,inn,w:+(m.u1-m.u0).toFixed(3)}})});
ok(MB.length>=2&&MB.every(x=>x.aus&&x.inn),'Magerbeton unter dem Frostriegel bündig mit Aussendämmung und Beton '+JSON.stringify(MB));
await ev(()=>{const C=CAD,D=C.elevData(),m=D.cuts.find(c=>c.art==='mager'&&c.u1-c.u0<1.5);C.pv.cx=m.u0+.3;C.pv.cy=m.z0;C.pv.s=200;C.renderElev()});await W(500);
const lw=await ev(()=>{const r=document.querySelector('#svg rect[data-mager]'),u=document.querySelector('#svg [data-s2um="beton"]');return r&&u?[+r.getAttribute('stroke-width'),+u.getAttribute('stroke-width')/2]:null});
ok(lw&&lw[0]<lw[1]*.8,'Magerbeton mit feiner Linie '+JSON.stringify(lw));
// ältere Zeichnung ohne Bürovorgabe: 25 cm, Hinweis, «Beheben»
await ev(()=>{const C=CAD;delete C.M.deckUeb;C.M.terrasse.forEach(e=>delete e.ueb);C.commit();C.renderElev()});await W(400);
b=await BK();ok(Math.abs(b-.25)<.002,'ältere Zeichnung bleibt bei 25 cm ('+b.toFixed(3)+')');
let c=await chk('Überlappung am Deckenversatz');ok(c.length===1&&/Bürovorgabe ist 40 cm/.test(c[0]),'Meldung: Überlappung 25 cm, Bürovorgabe 40 cm');
const fx=await ev(()=>{const c=CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).find(c=>/Überlappung am Deckenversatz/.test(c[1]));const F=(CAD.hgFix||[]).find(f=>f[0].test(c[1]));return F?F[2](c):null});
ok(/40 cm/.test(fx||''),'Beheben: '+fx);await ev(()=>CAD.renderElev());b=await BK();ok(Math.abs(b-.4)<.002,'danach 40 cm');
c=await chk('Überlappung am Deckenversatz');ok(!c.length,'danach keine Meldung');
// Grundlagen: Feld eintippen
await ev(()=>{const b=[...document.querySelectorAll('button,[role=tab]')].find(b=>b.textContent.trim()==='Grundlagen');b&&b.click()});await W(500);
const inp=p.locator('[data-gr="deckUeb"]');ok(await inp.count()>=1,'Grundlagen: Feld «Deckenversatz Überlappung cm»');
if(await inp.count()){await inp.first().fill('30');await inp.first().press('Tab');await W(400);ok(await ev(()=>Math.abs(CAD.M.deckUeb-.3)<1e-6),'Grundlagen 30 cm übernommen')}
}catch(e){fehler.push(String(e));console.log('FEHLER',e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
