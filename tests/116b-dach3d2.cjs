// Test 116b (mod:dach3d): Kaltdach ohne Spalt (Kniestock-/Giebelband bis unters Dach), Dachgeschoss per Knopf rechts und
// Rückgängig, Flachdach der Garage an der Hauswand: Anschlussblech 15 cm von Mauerecke zu Mauerecke (3D, Schnitt). Im Plan, ohne 3D-Bild.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();p.setDefaultTimeout(60000);
const F=m=>console.log('FEHLER',m),ok=(c,m)=>{if(!c)F(m);else console.log('ok',m)};
const cmd=async q=>{await p.fill('#cmd',q);await p.press('#cmd','Enter');await p.waitForTimeout(400);if(await p.locator('#kiPrev button:has-text("Ausführen")').count())await p.click('#kiPrev button:has-text("Ausführen")');await p.waitForTimeout(300);return p.textContent('#ans')};
// 1. Kaltdach: Kniestock 1.10 ohne Dachgeschoss → Band von OK Wand bis unter das Dach
console.log(await cmd('kniestock 1.10'));
const kb=await p.evaluate(()=>{const C=CAD,RG=C.roofGeo(),top=C.M.levels[C.M.levels.length-1],zb=top.z+top.h,b=RG.solids.filter(s=>s.kn);
 const tr=b.find(s=>s.top.every(q=>q[2]>RG.zE-.01)&&Math.abs(s.top[0][2]-s.top[2][2])>.05);// Traufseite (schräge Oberkante)
 const und=(x,y)=>RG.zAt(x,y)-RG.dv;return{n:b.length,bot:Math.min(...b.flatMap(s=>s.bot.map(q=>q[2]))),zb,zE:RG.zE,dev:tr?Math.max(...tr.top.map(q=>Math.abs(q[2]-und(q[0],q[1])))):9,dg:!!C.M.roof.dg,lv:C.M.levels.length}});
console.log(JSON.stringify(kb));ok(kb.n>=4&&!kb.dg&&kb.lv===2,'Kaltdach: Kniestock- und Giebelband, kein Dachgeschoss');ok(Math.abs(kb.bot-kb.zb)<.001&&kb.dev<.01,'Band schliesst von OK Wand bis Unterseite Dach (kein Spalt)');
await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);
const cutBand=await p.evaluate(()=>{const D=CAD.elevData();return D.cuts.filter(c=>c.poly&&c.mat==='mauer'&&c.z0>5.55&&c.z1<7).length});ok(cutBand>=1,'Band im Schnitt geschnitten ('+cutBand+')');
// 2. Dachgeschoss per Knopf rechts (Dach gewählt), dann Rückgängig
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await p.click('[data-pb="r:"]');await p.waitForTimeout(400);
ok(await p.evaluate(()=>CAD.viewMode==='plan'),'im Plan bleibt Plan');
await p.click('[data-txa="rdg"]');await p.waitForTimeout(600);
let d=await p.evaluate(()=>({lv:CAD.M.levels.map(l=>l.id+':'+l.name),w:CAD.M.walls.filter(w=>w.lv==='DG').length,dg:CAD.M.roof.dg,kn:CAD.dach3d.kniestock()}));console.log(JSON.stringify(d));
ok(d.dg&&d.w===4&&d.lv.includes('DG:Dachgeschoss'),'Knopf Dachgeschoss legt Geschoss mit Kniestock-/Giebelwänden an');
await p.click('[data-pb="l:DG"]');await p.waitForTimeout(500);
ok(await p.evaluate(()=>CAD.M.cur==='DG'&&document.querySelectorAll('#svg [data-id^="W"]').length>=4),'Grundriss Dachgeschoss mit den Wänden');
await p.keyboard.press('Control+z');await p.waitForTimeout(600);
d=await p.evaluate(()=>({lv:CAD.M.levels.length,dg:!!CAD.M.roof.dg}));ok(d.lv===2&&!d.dg,'Rückgängig entfernt das Dachgeschoss');
// 3. Garage mit begrüntem Flachdach an der Hauswand (Ost): Anschlussblech
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
await cmd('wand von 10/0 bis 16/0 bis 16/6 bis 10/6');await p.waitForTimeout(500);
let g=await p.evaluate(()=>({t:CAD.huelle.ana().terr.length,gt:(CAD.M.terrasse||[]).map(e=>e.id)}));console.log(JSON.stringify(g));ok(g.t===1,'Garage: Flachdach entsteht');
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(400);
// Flachdach anklicken (Trefferfläche im Grundriss OG) und begrünt wählen
const hit=await p.evaluate(()=>{const s=CAD.W2S([13,3]),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]});await p.mouse.click(hit[0],hit[1]);await p.waitForTimeout(400);
ok(await p.evaluate(()=>String(CAD.sel).startsWith('GT')),'Flachdach gewählt');
await p.selectOption('[data-hu="belag"]','gruen');await p.waitForTimeout(500);
const wa=await p.textContent('#props [data-d3dwa]').catch(()=>'');console.log(wa);ok(/Anschlussblech/.test(wa)&&/Substrat/.test(wa),'Eigenschaften: Wandanschluss mit Aufbordung über Substrat');
const rs=await p.evaluate(()=>CAD.dach3d.runs().map(x=>({a:x.a,b:x.b,h:x.z1-x.t.ok})));console.log(JSON.stringify(rs));
ok(rs.length===1&&Math.abs(rs[0].h-.15)<1e-6,'ein durchgehendes Anschlussblech, 15 cm über Substrat');
ok(rs.length&&Math.min(rs[0].a[1],rs[0].b[1])<-.15&&Math.max(rs[0].a[1],rs[0].b[1])>6.15,'von Mauerecke zu Mauerecke (über den Dachrand)');
ok(await p.evaluate(()=>{CAD.build3();return !!CAD.model3.getObjectByName('dach3d_blech')}),'Anschlussblech im 3D');
await p.click('[data-pb="s:A"]');await p.waitForTimeout(600);
const sx=await p.evaluate(()=>({t:[...document.querySelectorAll('#svg text')].some(t=>/^Aufbordung 15 cm über Substrat$/.test(t.textContent)),c:CAD.elevData().cuts.filter(c=>c.blech).length}));
ok(sx.t&&sx.c>=1,'Schnitt: Abdichtung geschnitten, beschriftet «Aufbordung 15 cm über Substrat» (Christian 25.12.2026: «Anschlussblech» und «SIA 271» gestrichen)');
await p.screenshot({path:'/tmp/cadtest-116b.png'});
console.log('errs',errs);await zu()})();
