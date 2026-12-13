// Details 1:20, Typdetails, Detailverweise, Aufbau-Beschriftung im Schnitt, Wandabwicklung (mod/details.js)
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,m)=>{if(!c){errs.push('FEHLT: '+m);console.log('FEHLT',m)}else console.log('ok',m)};
const scr=async w=>p.evaluate(w=>{const r=document.querySelector('#svg').getBoundingClientRect(),q=__cad.W2S(w);return[r.left+q[0],r.top+q[1]]},w);
const ziehen=async(a,c)=>{const A=await scr(a),Z=await scr(c);await p.mouse.move(A[0],A[1]);await p.mouse.down();await p.mouse.move((A[0]+Z[0])/2,(A[1]+Z[1])/2,{steps:4});await p.mouse.move(Z[0],Z[1],{steps:4});await p.mouse.up();await p.waitForTimeout(500)};
// 1) Grundriss: Werkzeug Detail, über Fensterleibung West EG ziehen (Fenster bei y 1.7..2.9)
await p.click('[data-t="detail"]');await p.waitForTimeout(200);
await ziehen([-.6,2.55],[.75,3.3]);
let st=await p.evaluate(()=>({n:__cad.M.details.length,v:document.querySelector('#view').className,auto:__cad.M.details[0]&&__cad.M.details[0].auto}));
ok(st.n===1&&st.v==='det','Detail aus Grundriss angelegt und geöffnet '+JSON.stringify(st));ok(st.auto==='leibung','Vorlage Leibung erkannt');
await p.screenshot({path:'/tmp/cadtest-det1.png'});
await p.selectOption('[data-dk="vorlage"]','modell');await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelector('#svg').innerHTML.includes('Backstein 175')),'Ausschnitt aus Modell mit Schichtbeschriftung');
await p.screenshot({path:'/tmp/cadtest-det2.png'});
// 2) Schnitt: Aufbauten beschriftet, Detail am Sockel aufziehen
await p.click('[data-pb="s:A"]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-aufbau]').length>=3&&document.querySelector('#svg').innerHTML.includes('Unterlagsboden 60')),'Aufbauten im Schnitt beschriftet');
await p.screenshot({path:'/tmp/cadtest-det3.png'});
await p.click('#detbar [data-db="rect"]');await p.waitForTimeout(200);
const u=await p.evaluate(()=>{const S=CAD.secGet();return Math.min(S.a[0],S.b[0])});const uw=-u;// Westwand-Aussenkante bei u≈1.5
await ziehen([1.5-.6,.5],[1.5+.8,-.6]);
st=await p.evaluate(()=>({n:__cad.M.details.length,d:__cad.M.details[1]}));ok(st.n===2&&st.d.auto==='sockel','Detail Sockel im Schnitt erkannt '+(st.d&&st.d.auto));
await p.screenshot({path:'/tmp/cadtest-det4.png'});
// Masse ändern: Dämmung 20 cm
ok(await p.evaluate(()=>__cad.M.details[1].vorlage==='modell'),'Neues Detail zeigt die markierte Stelle (Ausschnitt aus Modell)');
await p.click('[data-da="tdauto"]');await p.waitForTimeout(300);// mod:raster Typdetail auf Wunsch
await p.fill('[data-dp="td"]','20');await p.press('[data-dp="td"]','Enter');await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelector('#svg').innerHTML.includes('Wärmedämmung 200')),'Parameter Dämmung wirkt');
// Traufe
await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);await p.click('#detbar [data-db="kreis"]');
const zE=await p.evaluate(()=>__cad.M.levels[1].z+__cad.M.levels[1].h);await ziehen([1.2,zE],[1.2+.9,zE]);
st=await p.evaluate(()=>__cad.M.details[2]&&__cad.M.details[2].auto);ok(st==='traufe','Traufe erkannt '+st);
await p.screenshot({path:'/tmp/cadtest-det5.png'});
// 2D-Ergänzung Text
await p.fill('#dtx','Kittfuge');await p.click('[data-da="txt"]');const bb=await p.locator('#svg').boundingBox();await p.mouse.click(bb.x+120,bb.y+120);await p.waitForTimeout(300);
ok(await p.evaluate(()=>__cad.M.details[2].add.length===1),'2D-Text gesetzt');
// 3) Wandabwicklung Dusche/WC EG
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);await p.click('[data-pb="abw+:"]');await p.waitForTimeout(300);
const r=await scr([4.95,6.3]);await p.mouse.click(r[0],r[1]);await p.waitForTimeout(500);
st=await p.evaluate(()=>({v:document.querySelector('#view').className,n:(__cad.M.abw||[]).length,wc:document.querySelector('#svg').innerHTML.includes('>WC<')}));ok(st.v==='abw'&&st.n===1&&st.wc,'Abwicklung mit WC '+JSON.stringify(st));
await p.screenshot({path:'/tmp/cadtest-det6.png'});
// 4) Detail 2 aufs Blatt, Grundriss dazu, Verweis klickbar und im SVG als Link
await p.click('[data-pb^="det:D2"]');await p.waitForTimeout(400);await p.click('[data-da="blatt"]');await p.waitForTimeout(600);
st=await p.evaluate(()=>__cad.M.sheets[0].vps.map(v=>v.v+'@'+v.sc));ok(st.some(x=>x.startsWith('det:')&&x.endsWith('@20')),'Detail 1:20 auf Blatt '+st);
await p.click('[data-pb^="det:D1"]');await p.waitForTimeout(300);await p.click('[data-da="blatt"]');await p.waitForTimeout(500);
await p.mouse.click(300,700);await p.waitForTimeout(200);
await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(500);
await p.screenshot({path:'/tmp/cadtest-det7.png'});
const [d]=await Promise.all([p.waitForEvent('download'),(async()=>{await p.click('#exp');await p.click('[data-ex=svg]')})()]);const s=fs.readFileSync(await d.path(),'utf8');fs.writeFileSync('/tmp/cadtest-det.svg',s);
ok(/<a href="[^"]+\.svg" data-detlink/.test(s)&&s.includes('data-detref'),'Detailverweis im SVG als Link');
// Verweis im Grundriss anklicken öffnet Detail
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(500);const ref=p.locator('#svg [data-detref] circle').first();const rb=await ref.boundingBox();await p.mouse.click(rb.x+rb.width/2,rb.y+rb.height/2);await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelector('#view').className==='det'),'Verweis im Grundriss öffnet Detail');
// 5) Detailbibliothek
await p.click('[data-pb="dbib:"]');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cadtest-det8.png'});
const c=await p.locator('[data-tdk="balkon"] rect').first().boundingBox();await p.mouse.click(c.x+c.width/2,c.y+c.height/2);await p.waitForTimeout(500);
st=await p.evaluate(()=>{const d=__cad.M.details[__cad.M.details.length-1];return d.auto});ok(st==='balkon','Typdetail Balkon aus Bibliothek');
await p.screenshot({path:'/tmp/cadtest-det9.png'});
console.log('errs',errs);await zu()})();
