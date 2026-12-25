// Test 194 (mod:wandhoehe, Christian 22.12.2026: «Die Wand bei der Treppe soll nur eine Brüstung sein, 1 Meter hoch»):
// Rechtsklick «Als Brüstung (1.00 m)», Höhe eintippen, Teilstück, «Bis Decke»; Grundriss in Ansicht, Schnitt, 3D, Mengen,
// Raumflächen, SIA 358 am Treppenloch, Tür passt nicht mehr. Haus 23° gedreht.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const A=23*Math.PI/180,P=(x,y)=>[20+x*Math.cos(A)-y*Math.sin(A),10+x*Math.sin(A)+y*Math.cos(A)];
const ev=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const bild=n=>p.screenshot({path:'/tmp/br-'+n+'.png',clip:{x:200,y:140,width:980,height:680}});
const menue=async(q,t)=>{await ev(()=>CAD.select(null));await W(80);const [x,y]=await S(q);await p.mouse.click(x,y,{button:'right'});await W(150);const m=p.locator('#kxMenu .it').filter({hasText:t}).first();
 if(!await m.count()){console.log('Menü:',t,await ev(([x,y])=>{const e=document.elementFromPoint(x,y);return e.tagName+' '+e.id+' '+(e.dataset&&e.dataset.id)+' '+x+','+y},[x,y]),await ev(()=>(document.querySelector('#kxMenu')||{}).innerText));return false}
 await m.click();await W(200);return true};
const ids=await ev(P0=>{const C=CAD,P=(x,y)=>[20+x*Math.cos(P0)-y*Math.sin(P0),10+x*Math.sin(P0)+y*Math.cos(P0)],m=C.blank();m.levels.push({id:'OG',name:'Attika',z:2.8,h:2.8});C.setTool('sel');C.setModel(m);C.commit();
 const w=(lv,a,b,t)=>{const x={id:C.nid('W'),lv,a:P(...a),b:P(...b),type:t};C.M.walls.push(x);return x.id};
 for(const lv of ['EG','OG'])for(const [a,b] of [[[0,0],[9,0]],[[9,0],[9,6]],[[9,6],[0,6]],[[0,6],[0,0]]])w(lv,a,b,'AW36');
 const r={q:w('OG',[2,0],[2,6],'IW15'),br:w('OG',[2,4.6],[6.7,4.6],'IW15'),br2:w('OG',[6.7,4.6],[6.7,6],'IW15'),t:w('OG',[4,0],[4,4.6],'IW15'),v:w('OG',[7.5,0],[7.5,3],'IW15'),l:w('OG',[7.5,3],[9,3],'IW15')};
 const st=C.mkStair('EG',P(2.2,5.2),P(3.2,5.2),1.0);C.M.stairs.push(st);C.setLevel('OG');C.joints();
 C.commit();C.pv.cx=P(4.5,3)[0];C.pv.cy=P(4.5,3)[1];C.pv.s=62;C.renderPlan();r.st=st.id;return r},A);
const w=id=>ev(id=>{const w=CAD.findAny(id);return w&&{h:w.h,a:w.a,b:w.b}},id);
const raum=()=>ev(()=>CAD.M.rooms.map(r=>+Math.abs(CAD.polyArea(r.poly)).toFixed(4)));
const r0=await raum();console.log('Räume',r0);
const meng=()=>ev(id=>{const C=CAD,o=C.findAny(id),lv=C.lvOf(o.lv);return C.wandHm(o,lv.h-.28)},ids.br);
chk(Math.abs(await meng()-2.52)<1e-6,'vorher raumhoch');await bild('vorher');
// 1. Rechtsklick auf die Wand am Treppenloch
chk(await menue(P(5,4.6),'Als Brüstung (1.00 m)'),'Rechtsklick zeigt «Als Brüstung (1.00 m)»');chk((await w(ids.br)).h===1,'Wand 1.00 m hoch');
chk(/1\.00 m hoch/.test(await ev(()=>document.querySelector('#ans').innerText)),'Rückmeldung in der Befehlszeile');
await menue(P(6.7,5.3),'Als Brüstung (1.00 m)');await menue(P(8.3,3),'Als Brüstung (1.00 m)');
await ev(()=>CAD.select(null));
for(const s of [100,50,20]){await ev(s=>{CAD.setScale(s);CAD.renderPlan()},s);await W(150);await bild('plan-'+s)}
await ev(()=>{CAD.setScale(50);CAD.renderPlan()});
const fl=await ev(I=>{const f=id=>[...new Set([...document.querySelectorAll('polygon[data-id="'+id+'"]')].map(e=>e.getAttribute('fill')))];return{br:f(I.br),q:f(I.q),t:document.querySelectorAll('[data-br]').length}},ids);
chk(fl.br.length===1&&fl.br[0]==='#fff'&&!fl.q.includes('#fff'),'Brüstung weiss in Ansicht, raumhohe Wand geschnitten: '+JSON.stringify(fl));chk(fl.t>=2,'Höhe angeschrieben');
chk(await ev(q=>{const C=CAD,c=C.W2S(q);return![...document.querySelectorAll('[data-stoss]')].some(e=>{const b=e.getBBox();return c[0]>b.x-1&&c[0]<b.x+b.width+1&&c[1]>b.y-1&&c[1]<b.y+b.height+1})},P(2.0625,4.6)),'Kante der raumhohen Wand läuft an der Brüstung durch');
// 2. Stösse: Brüstung endet an der Fläche der raumhohen Wand, raumhohe an der Fläche der Brüstung bzw. Ecke geschlossen
const E=await ev(I=>{const C=CAD;C.joints();const e=(id,k)=>C.J.get(id)[k].lay.flat().map(v=>+v.toFixed(4));return{a:e(I.br,0),t:e(I.t,1),v:e(I.v,1),l:e(I.l,0)}},ids);
chk(E.a.every(v=>Math.abs(v-.0625)<1e-3),'Brüstung beginnt an der Wandfläche '+E.a);chk(E.t.every(v=>Math.abs(v-4.5375)<1e-3),'raumhohe Wand endet an der Brüstung '+E.t);
chk(E.v.every(v=>Math.abs(v-3.0625)<1e-3)&&E.l.every(v=>Math.abs(v-.0625)<1e-3),'Ecke raumhoch/Brüstung geschlossen '+E.v+' / '+E.l);
// 3. Flächen und Mengen
chk(JSON.stringify(await raum())===JSON.stringify(r0),'Raumflächen unverändert');chk(Math.abs(await meng()-1.12)<1e-6,'Menge mit 1.00 m ab fertig Boden');
// 4. Schnitt quer durch die Brüstung, 3D
const cut=await ev(([a,b])=>{const C=CAD;C.M.secs=[{id:'A',a,b}];C.M.secA='A';__cad.setView('schnitt');const D=C.elevData();return D.cuts.filter(c=>c.z0<2.9&&c.z0>2.5&&c.u1-c.u0<.2&&c.mat==='mauer').map(c=>[+c.z0.toFixed(2),+c.z1.toFixed(2)])},[P(5.2,-1),P(5.2,7)]);
await W(400);await bild('schnitt');const loch=await ev(q=>{const D=CAD.elevData(),u=(q[0]-D.E.O[0])*D.E.u[0]+(q[1]-D.E.O[1])*D.E.u[1];return D.cuts.filter(c=>c.thin&&c.z1>2.6&&c.z1<2.9&&c.u0<u&&c.u1>u).length},P(5.2,5.2));chk(loch===0,'Schnitt: kein Bodenaufbau über dem Treppenloch');
chk(cut.some(c=>c[1]===3.8),'Schnitt: Brüstung bis +3.80 '+JSON.stringify(cut));
await ev(()=>__cad.setView('d3'));await W(800);await p.locator('button:has-text("Oben offen")').first().click();await W(1500);await bild('3d');
const d3=await ev(I=>{const o={},n=Object.fromEntries(Object.entries(I).map(([k,v])=>[v,k]));for(const m of CAD.pick||[]){const id=m.userData.ids,P=m.geometry.attributes.position;id&&id.forEach((x,t)=>{if(n[x])for(let k=0;k<3;k++)o[n[x]]=Math.max(o[n[x]]||0,P.getY(3*t+k))})}return o},ids);
console.log(d3);chk(Math.abs(d3.br-3.8)<1e-3&&d3.t>5,'3D: Brüstung bis +3.80, Wand bis Decke');await ev(()=>__cad.setView('plan'));await W(300);
// 5. Höhe eintippen, zu tief am Treppenloch, beheben
const klick=async q=>{const [x,y]=await S(q);await p.mouse.click(x,y);await W(200)};
await klick(P(5.4,4.6));// neben der Masskette, die die Wand bei 5.0 kreuzt
await p.fill('[data-wh]','0.85');await p.keyboard.press('Enter');await W(250);chk((await w(ids.br)).h===.85,'0.85 eingetippt');
const pr=()=>ev(()=>{const o=[];for(const f of CAD.HOOKS.checks){try{o.push(...(f()||[]).filter(c=>/Brüstung \S+ |hohe Wand/.test(c[1])))}catch(_){}}return o.map(c=>c[1])});
let c=await pr();console.log(c);chk(c.length===1&&/am Treppenloch zu tief: 0\.85 m statt mind\. 1\.00/.test(c[0]),'SIA 358 am Treppenloch gemeldet');
await ev(()=>{const c=[].concat(...CAD.HOOKS.checks.map(f=>{try{return f()||[]}catch(_){return[]}})).find(c=>/zu tief/.test(c[1])),F=CAD.hgFix.find(([r])=>r.test(c[1]));F[2](c);CAD.commit()});chk((await w(ids.br)).h===1&&!(await pr()).length,'Beheben: 1.00 m, Meldung weg');
// 6. Tür passt nicht mehr: melden, nicht löschen
const tid=await ev(I=>{const C=CAD,o={id:C.nid('T'),wall:I.v,kind:'tuer',t:1.5,w:.9,h:2.1,sill:0,hinge:'l',swing:'in',tpl:'frei'};C.M.open.push(o);C.commit();return o.id},ids);
await menue(P(7.5,.5),'Als Brüstung (1.00 m)');chk(/passt nicht mehr/.test(await ev(()=>document.querySelector('#ans').innerText)),'Hinweis: Tür passt nicht mehr');
c=await pr();chk(c.some(t=>/passt nicht in die 1\.00 m hohe Wand/.test(t))&&await ev(i=>!!CAD.findAny(i),tid),'als Fehler gemeldet, Tür bleibt: '+c.join(' | '));
await menue(P(7.5,.5),'Bis Decke');chk((await w(ids.v)).h===undefined&&!(await pr()).length,'Bis Decke');
// 7. Teilstück und wieder zusammenfügen
const n0=await ev(()=>CAD.M.walls.length);await ev(()=>CAD.select(null));chk(await menue(P(2,5.3),'Nur dieses Stück'),'Rechtsklick «Nur dieses Stück»');
let q=await ev(()=>CAD.M.walls.length);const tl=await ev(()=>{const w=CAD.findAny(CAD.sel);return[w.h,CAD.info(w).L]});chk(q===n0+1&&tl[0]===1&&tl[1]<1.6,'nur das Stück ist Brüstung '+tl);await ev(()=>{CAD.select(null);CAD.renderPlan()});await bild('stueck');
await menue(P(2,5.3),'Bis Decke');chk(await ev(()=>CAD.M.walls.length)===n0,'Bis Decke: Stücke wieder eine Wand');
// 8. Suchfeld, leeres Feld, Rückgängig
await klick(P(5.4,4.6));await p.click('#cmd');await p.keyboard.type('Wandhöhe 1.20');await p.keyboard.press('Enter');await W(400);chk((await w(ids.br)).h===1.2,'Befehl «Wandhöhe 1.20»');
await p.fill('[data-wh]','');await p.keyboard.press('Enter');await W(250);chk((await w(ids.br)).h===undefined,'Feld leer = bis Decke');await p.keyboard.press('Escape');await p.keyboard.press('Control+z');await W(200);chk((await w(ids.br)).h===1.2,'Ctrl+Z');
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
