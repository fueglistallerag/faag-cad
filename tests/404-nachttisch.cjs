// mod:nachttisch – zwei Nachttische 35/35 neben dem Doppelbett, gehen mit, einzeln weglassen
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});const ev=(f,a)=>p.evaluate(f,a),W=(t=250)=>p.waitForTimeout(t);
await p.click('#ssel [data-s="100"]');await p.click('#dmenu');await p.click('#dmenuL [data-dm="neu-leer"]');await W(400);
await ev(()=>{CAD.pv.cx=3;CAD.pv.cy=2.2;CAD.pv.s=75;CAD.renderPlan()});
const S=(x,y)=>ev(([x,y])=>{const q=CAD.W2S([x,y]),b=CAD.svg.getBoundingClientRect();return[b.left+q[0],b.top+q[1]]},[x,y]);
const zieh=async(a,b)=>{const A=await S(...a),B=await S(...b);await p.mouse.move(...A);await p.mouse.down();await p.mouse.move((A[0]+B[0])/2,(A[1]+B[1])/2,{steps:4});await p.mouse.move(...B,{steps:5});await W(150);await p.mouse.up();await W(300)};
const setze=async(k,x,y)=>{await ev(k=>CAD.SYMB.pick(k),k);await W(150);const s=await S(x,y);await p.mouse.move(s[0]-9,s[1]-6);await p.mouse.move(...s,{steps:4});await p.mouse.click(...s);await W(300);const id=await ev(()=>CAD.M.symb[CAD.M.symb.length-1].id);await p.keyboard.press('Escape');await p.waehlen().catch(()=>{});await W(100);return id};
const nt=()=>ev(()=>CAD.M.symb.filter(e=>e.s==='nachttisch').map(e=>({id:e.id,x:+e.p[0].toFixed(3),y:+e.p[1].toFixed(3),w:e.w,d:e.d,bt:e.bt,bs:e.bs})).sort((a,b)=>a.x-b.x));
const bett=id=>ev(id=>{const e=CAD.findAny(id);return{x:+e.p[0].toFixed(3),y:+e.p[1].toFixed(3),rot:e.rot}},id);
const paar=(N,B,m)=>ok(N.length===2&&Math.abs(B.x-N[0].x-1.025)<.002&&Math.abs(N[1].x-B.x-1.025)<.002&&N.every(n=>Math.abs(Math.abs(n.y-B.y)-.825)<.002&&n.w===.35&&n.d===.35),m+': '+JSON.stringify([B,N]));
await ev(()=>{CAD.addRoom('EG',[[0,0],[5,0],[5,4],[0,4]],null,'Wohnen',CAD.rtype);CAD.commit()});await W();
// 1. Setzen an der unteren Wand
const b=await setze('bett160',2.5,.9);let B=await bett(b),N=await nt();ok(await ev(id=>CAD.findAny(id).s,b)==='bett160','Bett bleibt das zuletzt gesetzte Element');paar(N,B,'Doppelbett gesetzt → links und rechts je ein Nachttisch 35/35');
ok(await ev(()=>[...document.querySelectorAll('#svg [data-sym="nachttisch"] path')].every(x=>x.getAttribute('stroke-dasharray'))),'gestrichelt wie das Bett');
await p.screenshot({path:'/tmp/nachttisch.png'});
ok(await ev(()=>CAD.CHK.filter(c=>/Nachttisch|Bett/.test(c[1])).length)===0,'keine Meldung zu Bett oder Nachttisch');
// 2. Ziehen: gehen mit; ganz nach links in die Ecke: links kein Platz, zurück: wieder da
await zieh([B.x,B.y+.3],[B.x+.3,B.y+.3]);B=await bett(b);paar(await nt(),B,'Bett gezogen → gehen mit');
await zieh([B.x,B.y+.3],[.95,B.y+.3]);B=await bett(b);N=await nt();ok(B.rot===90&&N.length===1&&N[0].y>B.y,'Bett dreht sich an die linke Wand, in der Ecke → nur auf der freien Seite: '+JSON.stringify([B,N]));
await zieh([B.x,B.y+.3],[2.5,B.y+.3]);B=await bett(b);paar(await nt(),B,'zurück in die Mitte → wieder beide');
// 3. einzeln löschen, bleibt weg, auch nach dem Ziehen
N=await nt();await ev(id=>CAD.select(id),N[0].id);await p.keyboard.press('Shift+Delete');await W(300);N=await nt();ok(N.length===1&&N[0].x>B.x,'linken gelöscht → nur der rechte bleibt');
await zieh([B.x,B.y+.3],[B.x+.2,B.y+.3]);N=await nt();ok(N.length===1,'bleibt nach dem Ziehen weg: '+N.length);
await p.keyboard.press('Control+z');await W(300);await p.keyboard.press('Control+z');await W(300);ok((await nt()).length===2,'Ctrl+Z holt ihn zurück');
// 4. rechts die Seite antippen
await ev(id=>CAD.select(id),b);await W(200);const kn=p.locator('[data-ntisch]').filter({hasText:'links'});ok(await kn.count()===1,'Eigenschaften: Knopf «links»');
await kn.click();await W(300);ok((await nt()).length===1,'«links» antippen lässt ihn weg');await p.locator('[data-ntisch]').filter({hasText:'links'}).click();await W(300);paar(await nt(),await bett(b),'nochmals antippen setzt ihn wieder');
// Kopie des Betts (Ctrl+D bzw. Geschoss kopieren): eigene Nachttische; Wand rückt heran: Nachttisch fällt weg
await ev(id=>{const M=CAD.M,e=JSON.parse(JSON.stringify(CAD.findAny(id)));e.id='ZS80';e.p=[2.5,3];e.rot=0;M.symb.push(e);CAD.commit()},b);await W();
ok(await ev(()=>CAD.M.symb.filter(e=>e.bt==='ZS80').length===2&&CAD.M.symb.filter(e=>e.s==='nachttisch').length===4),'Kopie bekommt eigene Nachttische');
await ev(()=>{CAD.M.symb=CAD.M.symb.filter(e=>e.id!=='ZS80');CAD.commit()});await W();ok((await nt()).length===2,'Kopie gelöscht → ihre Nachttische auch');
// 5. Nachttisch von Hand wegziehen: bleibt dort, das Bett nimmt ihn nicht mehr mit
B=await bett(b);N=await nt();await zieh([N[1].x,N[1].y],[4.5,2.6]);N=await nt();const fr=N.find(n=>!n.bt);ok(N.length===2&&!!fr,'von Hand verschoben: gehört nicht mehr zum Bett');
await zieh([B.x,B.y+.3],[B.x-.2,B.y+.3]);N=await nt();ok(N.length===2&&N.some(n=>n.id===fr.id&&n.x===fr.x),'und bleibt stehen, wenn das Bett sich bewegt');
// 6. Bett löschen: sein Nachttisch geht mit
await ev(id=>CAD.select(id),b);await p.keyboard.press('Shift+Delete');await W(300);N=await nt();ok(N.length===1&&N[0].id===fr.id,'Bett gelöscht → sein Nachttisch auch');
// 7. Bestehendes Bett bleibt unverändert, Einzelbett bekommt keine, Schrank daneben sperrt die Seite
await ev(()=>{CAD.M.symb.length=0;CAD.M.symb.push({id:'ZS90',lv:'EG',s:'bett160',p:[2.5,1],rot:180,mir:false});CAD.commit()});await W();ok((await nt()).length===0,'bestehendes Bett: nichts kommt von selbst dazu');
await ev(()=>{CAD.nachttisch.alle()});await W();ok((await nt()).length===2,'«Bei allen Doppelbetten» setzt beide');
await ev(()=>{CAD.M.symb.length=0;CAD.commit()});await setze('bett90',2.5,.9);ok((await nt()).length===0,'Einzelbett: keine Nachttische');
await ev(()=>{CAD.M.symb.length=0;CAD.M.symb.push({id:'ZS95',lv:'EG',s:'schrank',p:[4.2,.3],rot:180,mir:false,w:1.6});CAD.commit()});const c=await setze('bett160',2.5,.9);B=await bett(c);N=await nt();ok(N.length===1&&N[0].x<B.x,'Schrank steht im Weg → nur auf der freien Seite: '+JSON.stringify([B,N]));
console.log('errs',errs);await zu()})();
