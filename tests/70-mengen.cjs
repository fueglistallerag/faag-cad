// Aufbauten als Tabelle, Oberflächen je Raum, Plattenflächen in der Wandabwicklung, Mengenliste, IfcCovering (mod/mengen.js)
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const box=async()=>p.locator('#svg').boundingBox();
const S=async(x,y)=>{const b=await box(),q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [b.x+q[0],b.y+q[1]]};
const f2=v=>(Math.round(v*100)/100).toFixed(2);

// 1) neuer Raum als Nasszelle → Platten automatisch
await p.keyboard.press('r');await p.waitForTimeout(100);
let a=await S(10.18,0.5),c=await S(12.6,2.6);await p.mouse.click(...a);await p.mouse.move(...c);await p.mouse.click(...c);await p.waitForTimeout(200);await p.keyboard.press('Escape');await p.keyboard.press('v');
const nid=await p.evaluate(()=>__cad.M.rooms[__cad.M.rooms.length-1].id);
await p.mouse.click(...await S(11.6,1.2));await p.waitForTimeout(200);
ok(await p.evaluate(id=>CAD.sel===id,nid),'neuer Raum gewählt '+nid);
await p.selectOption('#props [data-k="nutz"]','Bad/WC');await p.waitForTimeout(200);
let st=await p.evaluate(()=>({b:document.querySelector('#props [data-mgr="b"]').value,w:document.querySelector('#props [data-mgr="w"]').value,d:document.querySelector('#props [data-mgr="d"]').value}));
ok(st.b==='Platten'&&st.w==='Platten','Nasszelle: Boden und Wand Platten '+JSON.stringify(st));

// 2) Rechtsklick «Oberflächen …», mehrere Räume aufs Mal
await p.keyboard.press('Escape');
const z1=await S(1.2,6.0);await p.mouse.click(...z1,{button:'right'});await p.waitForTimeout(250);
await p.click('#kxMenu .it:has-text("Oberflächen")');await p.waitForTimeout(200);
ok(await p.isVisible('#mgOfl'),'Dialog Oberflächen offen');
await p.selectOption('#mgOfl [data-mgo="b"]','Naturstein');await p.selectOption('#mgOfl [data-mgo="d"]','Gipsglattstrich');
await p.check('#mgOfl [data-mr="R1"]');await p.click('#mgOfl [data-mo="ok"]');await p.waitForTimeout(200);
st=await p.evaluate(()=>__cad.M.rooms.filter(r=>['R1','R3'].includes(r.id)).map(r=>CAD.bwd(r).join('/')));
ok(st.every(x=>x==='Naturstein/Abrieb/Gipsglattstrich'),'zwei Räume gesetzt '+st);

// 3) Wandabwicklung Dusche/WC, Plattenfläche aufziehen, dann raumhoch
await p.mouse.click(...await S(5.2,6.2));await p.waitForTimeout(200);
ok(await p.evaluate(()=>CAD.sel==='R4'),'Dusche/WC gewählt');
await p.click('[data-pb="abw+:"]');await p.waitForTimeout(400);
await p.click('#props [data-mga="pzieh"]');await p.waitForTimeout(100);
{const A=await p.evaluate(()=>{const W=CAD.abwWalls({room:'R4'});return [W.ws[1].L,W.H]}),xo=1.955+.9;
 const q0=await S(xo+.3,.1),q1=await S(xo+1.5,1.2);await p.mouse.move(...q0);await p.mouse.down();await p.mouse.move(...q1,{steps:6});await p.mouse.up();await p.waitForTimeout(300)}
st=await p.evaluate(()=>__cad.M.rooms.find(r=>r.id==='R4').pl);ok(st&&st.length===1&&st[0].w===1&&Math.abs(st[0].z1-1.2)<.06,'Fläche aufgezogen '+JSON.stringify(st));
await p.screenshot({path:'/tmp/mg-abw1.png'});
await p.click('#props [data-mga="p210"]');await p.waitForTimeout(200);
await p.click('#props [data-mga="proh"]');await p.waitForTimeout(300);
await p.selectOption('#props [data-mgp="fmt"]','30×60');await p.fill('#props [data-mgp="fu"]','3');await p.press('#props [data-mgp="fu"]','Tab');await p.waitForTimeout(200);
const soll=await p.evaluate(()=>{const W=CAD.abwWalls({room:'R4'});let s=0;for(const w of W.ws){s+=w.L*W.H;for(const o of w.ops)s-=(o.x1-o.x0)*(Math.min(o.z1,W.H)-o.z0)}return s});
st=await p.evaluate(()=>({n:__cad.M.rooms.find(r=>r.id==='R4').pl.length,a:CAD.mengen.plArea(__cad.M.rooms.find(r=>r.id==='R4')),svg:document.querySelector('#svg').innerHTML.includes('Platten 30×60')}));
ok(st.n===4&&Math.abs(st.a-soll)<.01&&st.svg,'raumhoch '+JSON.stringify(st)+' soll '+soll.toFixed(3));
await p.screenshot({path:'/tmp/mg-abw2.png'});

// 4) Mengenliste
await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#lstTabs');await p.click('#lstTabs [data-lst="mengen"]');/* mod:register Listen-Dialog */await p.waitForTimeout(400);
st=await p.evaluate(()=>{const t=[...document.querySelectorAll('#mgp tr')].map(r=>r.textContent);return{pl:t.find(x=>/^282\.4Wandbelag Platten 30×60/.test(x))||'',det:t.filter(x=>/Dusche\/WC/.test(x)),fe:t.find(x=>/^221\.0/.test(x))||'',grp:t.filter(x=>/^28[12]/.test(x)).length}});
ok(st.pl.includes(f2(soll)),'Mengen: Platten '+f2(soll)+' m² · '+st.pl);ok(st.fe.includes('Stk'),'Fenster in Stück · '+st.fe);
await p.screenshot({path:'/tmp/mg-mengen.png'});
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#mgp [data-mgx="csv"]')]);const csv=fs.readFileSync(await d1.path(),'utf8');
ok(/282\.4;Wandbeläge, Wandbekleidungen;Wandbelag Platten 30×60;EG · Dusche\/WC;/.test(csv),'CSV mit Platten');
const [d2]=await Promise.all([p.waitForEvent('download'),p.click('#mgp [data-mgx="xlsx"]')]);const xb=fs.readFileSync(await d2.path());
ok(xb.slice(0,2).toString()==='PK'&&d2.suggestedFilename().endsWith('.xlsx'),'Excel-Datei '+d2.suggestedFilename()+' '+xb.length);
await p.click('#mgp [data-mgx="x"]');

// 5) Aufbauten als Tabelle: Grundriss mit Kürzeln, Tabelle daneben
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
await p.click('.rbb[title^="Aufbauten im Plan nur"]');await p.waitForTimeout(400);
st=await p.evaluate(()=>({tab:!!document.querySelector('#mgTab'),t:(document.querySelector('#mgTab')||{}).textContent||'',k:[...document.querySelectorAll('#svg [data-aufk]')].map(g=>g.textContent),b1:[...document.querySelectorAll('#svg text')].some(t=>/^B\d$/.test(t.textContent))}));
ok(st.tab&&/AW1/.test(st.t)&&/Wärmedämmung/.test(st.t)&&st.k.includes('AW1')&&st.k.includes('IW1')&&st.b1,'Tabellenmodus Grundriss '+JSON.stringify({k:st.k.length,b1:st.b1}));
await p.screenshot({path:'/tmp/mg-plan-tab.png'});
await p.click('[data-pb="s:A"]');await p.waitForTimeout(600);
st=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-aufbau] text')].map(t=>t.textContent));
ok(st.length&&st.every(t=>/^(AW|IW|B|D|DA)\d+$/.test(t)),'Schnitt nur Kürzel '+st.join(','));
await p.screenshot({path:'/tmp/mg-schnitt-tab.png'});
// Rechtsklick auf eine Aufbaubeschriftung: zurück zu «im Plan beschriften»
{const g=await p.locator('#svg [data-aufbau] text').first().boundingBox();await p.mouse.click(g.x+g.width/2,g.y+g.height/2,{button:'right'});await p.waitForTimeout(200)}
ok(await p.isVisible('#mgMenu'),'Menü an der Aufbaubeschriftung');await p.click('#mgMenu .it:has-text("im Plan beschriften")');await p.waitForTimeout(400);
st=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-aufbau] text')].map(t=>t.textContent).join('|')+(document.querySelector('#mgTab')?'#TAB':''));ok(/Wärmedämmung/.test(st)&&!/#TAB/.test(st),'wieder ausgeschrieben');
await p.click('.rbb[title^="Aufbauten im Plan nur"]');await p.waitForTimeout(300);
// Planblatt mit Grundriss: Tabelle auf dem Blatt
await p.click('[data-pb="p+:"]');await p.waitForTimeout(500);await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(600);
st=await p.evaluate(()=>{const g=document.querySelector('#svg [data-auftab]');return g?g.textContent:''});ok(/Aufbauten/.test(st)&&/AW1/.test(st)&&/D1/.test(st),'Tabelle auf dem Planblatt');
await p.screenshot({path:'/tmp/mg-blatt.png'});
{const m=await p.evaluate(()=>__cad.sheetMarkup());const q=await b.newPage();await q.setViewportSize({width:3400,height:2400});await q.setContent('<body style="margin:0">'+String(m&&m.svg||m).replace(/<svg /,'<svg width="3400" height="2400" ')+'</body>');await q.waitForTimeout(300);await q.screenshot({path:'/tmp/mg-blatt-zoom.png',clip:{x:2600,y:1250,width:800,height:1150}}).catch(e=>console.log(e.message));await q.close()}

// 6) IFC mit IfcCovering
const ifc=await p.evaluate(()=>__cad.austausch?__cad.austausch.ifcText():CAD.austausch.ifcText());
const nC=(ifc.match(/IFCCOVERING\(/g)||[]).length;
ok(nC>20&&/\.FLOORING\.\);/.test(ifc)&&/\.CEILING\.\);/.test(ifc)&&/\.CLADDING\.\);/.test(ifc)&&/IFCRELCOVERSSPACES/.test(ifc)&&/'Platten 30x60'/.test(ifc),'IFC: '+nC+' IfcCovering');
console.log('errs',errs);await zu()})();
