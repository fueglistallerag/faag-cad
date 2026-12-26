// Treppenformen (L, U, gewendelt, Wendel) und Dachformen (Walm, Pult, Gauben, Dachgeschoss) – mod:treppedach
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
p.setDefaultTimeout(120000);
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
const cmd=async q=>{await p.fill('#cmd',q);await p.press('#cmd','Enter');await p.waitForTimeout(300);return (await p.textContent('#ans'))};
const chk=async()=>p.evaluate(()=>[...document.querySelectorAll('#checks li, #chk li, .chk li')].map(l=>l.textContent).join(' | '));
const fail=m=>{errs.push(m);console.log('FEHLER',m)};
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
// 1) bestehende Treppe anklicken und auf Podest L umstellen
const st0=await p.evaluate(()=>CAD.M.stairs[0]);const c0=await S(st0.a[0]-1.0,st0.a[1]);
await p.mouse.click(...c0);await p.waitForTimeout(250);
if(!/Treppe/.test(await p.textContent('#props .ttl')))fail('Treppe nicht gewählt');
await p.selectOption('[data-tx="stf"]','L');await p.waitForTimeout(300);
console.log('L',await p.evaluate(()=>JSON.stringify(CAD.M.stairs[0].fx)),await p.textContent('#props .sub'));
if(await p.evaluate(()=>CAD.M.stairs[0].fx.form)!=='L')fail('Form L nicht gesetzt');
await p.selectOption('[data-tx="stdr"]','r');await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/cadtest-td1.png'});
const nums=await p.evaluate(()=>[...document.querySelectorAll('#svg g[data-id="S1"] text')].map(t=>t.textContent).filter(t=>/^\d+$/.test(t)).length);
console.log('Stufennummern',nums);if(nums<10)fail('Stufennummern fehlen');
// Obergeschoss: Treppenloch und sichtbarer Teil
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-td2.png'});
// 2) Werkzeug Treppe: U-Treppe und Wendeltreppe setzen (OG, Zimmer 2)
await p.keyboard.press('s');await p.waitForTimeout(200);await p.click('[data-stfx="U"]');await p.waitForTimeout(150);
let a=await S(1.0,0.9),d=await S(2.5,0.9);await p.mouse.move(...a);await p.waitForTimeout(150);await p.mouse.click(...a);await p.waitForTimeout(300);// mod:treppe3 Vorschau am Fadenkreuz: ein Klick setzt
let last=await p.evaluate(()=>{const s=CAD.M.stairs[CAD.M.stairs.length-1];return s.lv+' '+(s.fx&&s.fx.form)});console.log('neu',last);if(!/OG U/.test(last))fail('U-Treppe nicht gesetzt');
await p.keyboard.press('s');await p.click('[data-stfx="wendel"]');a=await S(7.5,1.5);d=await S(8.5,1.5);await p.mouse.move(...a);await p.mouse.click(...a);await p.waitForTimeout(300);// mod:treppe3
last=await p.evaluate(()=>{const s=CAD.M.stairs[CAD.M.stairs.length-1];return s.fx&&s.fx.form});if(last!=='wendel')fail('Wendeltreppe nicht gesetzt');
await p.selectOption('[data-tx="stdr"]','r').catch(()=>{});await p.waitForTimeout(200);
await p.keyboard.press('Escape');await p.screenshot({path:'/tmp/cadtest-td3.png'});
// gewendelt
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(200);await p.mouse.click(...c0);await p.waitForTimeout(200);
for(const f of ['v4','v2','U','wendel','gerade','L']){await p.selectOption('[data-tx="stf"]',f);await p.waitForTimeout(250);if(f==='v4')await p.screenshot({path:'/tmp/cadtest-td4.png'})}
const pr=await p.textContent('#props');console.log('Prüfwerte',pr.match(/Schrittmass[^D]*/)?.[0],pr.match(/Durchgangshöhe[\d. m]*/)?.[0]);
// Deckenloch kürzen -> Durchgangshöhe prüfen
await p.fill('[data-tx="stloch"]','8');await p.press('[data-tx="stloch"]','Enter');await p.waitForTimeout(300);
console.log('Loch ab 8:',(await p.textContent('#props')).match(/Durchgangshöhe[\d. a-z]*/)?.[0]);
console.log('Prüfung',(await cmd('treppen prüfen')).slice(0,300));
const ch=await p.evaluate(()=>{const o=[];for(const f of CAD.HOOKS.checks)(f()||[]).forEach(c=>o.push(c[1]));return o.join(' | ')});console.log('checks',ch.slice(0,400));
if(!/Durchgangshöhe/.test(ch))fail('Durchgangshöhe nicht geprüft');
await p.fill('[data-tx="stloch"]','1');await p.press('[data-tx="stloch"]','Enter');await p.waitForTimeout(200);
// Schnitt und 3D
await p.evaluate(()=>{CAD.M.sec={a:[-1,7.27],b:[12,7.27]}});await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cadtest-td5.png'});
const nCut=await p.evaluate(()=>CAD.elevData().cuts.filter(c=>c.poly&&c.mat==='beton').length);console.log('Treppe im Schnitt',nCut);if(!nCut)fail('Treppe nicht im Schnitt');

// 3) Dach: Walm, Pult, Gauben, Dachgeschoss
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(200);await p.click('[data-pb="r:"]');await p.waitForTimeout(300);
await p.click('#topt [data-d4f="walm"]');await p.waitForTimeout(300);
console.log('walm',await p.textContent('#props .sub'),await cmd('kamin prüfen'));
await p.screenshot({path:'/tmp/cadtest-td7.png'});
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/cadtest-td8.png'});
await p.click('[data-pb="r:"]');await p.waitForTimeout(300);await p.selectOption('#props [data-k="rtyp"]','pult');await p.waitForTimeout(300);
console.log('pult',await p.evaluate(()=>CAD.M.roof.neig),await cmd('kamin prüfen'));
await p.click('[data-pb="a:ost"]');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/cadtest-td9.png'});
await p.click('[data-pb="r:"]');await p.waitForTimeout(300);await p.selectOption('#props [data-k="rtyp"]','sattel');await p.waitForTimeout(300);
await p.fill('#props [data-k="rneig"]','38');await p.press('#props [data-k="rneig"]','Enter');await p.waitForTimeout(300);await p.click('[data-txa="gb+:schlepp"]');await p.waitForTimeout(300);await p.click('[data-txa="gb+:giebel"]');await p.waitForTimeout(300);
await p.fill('[data-tx="gb:1:s"]','75');await p.press('[data-tx="gb:1:s"]','Enter');await p.waitForTimeout(300);
console.log('gauben',await p.evaluate(()=>JSON.stringify(CAD.M.roof.gb)),await cmd('kamin prüfen'));
if(await p.evaluate(()=>(CAD.M.roof.gb||[]).length)!==2)fail('Gauben fehlen');
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/cadtest-td10.png'});
// Dachgeschoss unter Schräge
await p.click('[data-pb="r:"]');await p.waitForTimeout(300);await p.click('[data-txa="rdg"]');await p.waitForTimeout(400);
if(!await p.evaluate(()=>CAD.M.roof.dg))fail('Dachgeschoss nicht eingeschaltet');
await p.click('[data-pb="l:DG"]');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/cadtest-td12.png'});// mod:dach3d Dachgeschoss = eigenes Geschoss
const t150=await p.evaluate(()=>[...document.querySelectorAll('#svg text')].map(t=>t.textContent).filter(t=>/1\.50/.test(t)));console.log('1.50',t150.slice(0,4));if(!t150.length)fail('Linie 1.50 fehlt');
const ch2=await p.evaluate(()=>{const o=[];for(const f of CAD.HOOKS.checks)(f()||[]).forEach(c=>o.push(c[1]));return o.filter(t=>/lichter Höhe|Kamin|Durchgang/.test(t)).join(' | ')});console.log('DG',ch2.slice(0,400));
console.log(await cmd('kamin prüfen'));
await p.click('[data-pb="s:A"]');await p.waitForTimeout(400);await p.click('text=Längs / quer');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cadtest-td13.png'});
await p.click('[data-pb="a:ost"]');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/cadtest-td14.png'});
await p.click('[data-pb="3:"]');await p.waitForTimeout(1800);await p.screenshot({path:'/tmp/cadtest-td15.png'});
// Rückgängig behält Modell gültig
await p.keyboard.press('Control+z');await p.waitForTimeout(300);
await zu();
// 3D der Treppen (Oben offen) in neuer Seite mit demselben Modell
const o2=await oeffnen({viewport:{width:1440,height:860}});o2.p.setDefaultTimeout(120000);
await o2.p.evaluate(()=>{const M=CAD.M;M.stairs[0].fx={form:'v4',dr:'l'};const st=CAD.mkStair('EG',[1.2,1.0],[2.2,1.0],1);st.fx={form:'U',dr:'l',n1:8};st.hl={l:true,r:true};M.stairs.push(st);CAD.commit()});
await o2.p.click('[data-pb="3:"]');await o2.p.waitForTimeout(1500);await o2.p.click('text=Oben offen');await o2.p.waitForTimeout(1500);await o2.p.screenshot({path:'/tmp/cadtest-td6.png'});
const tri=await o2.p.evaluate(()=>{let n=0;CAD.model3.traverse(o=>{if(o.userData&&o.userData.ids)n+=o.userData.ids.filter(i=>/^S\d/.test(i)).length});return n});console.log('Treppen-Dreiecke 3D',tri);if(tri<100)fail('Treppen fehlen im 3D');
errs.push(...o2.errs);await o2.zu();
console.log('errs',errs)})();
