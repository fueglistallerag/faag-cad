// mod:varvergleich – Variante abzweigen, Wand verschieben, Vergleich mit Tabelle, Unterschieden und farbiger Markierung
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
const fail=m=>{errs.push(m);console.log('FEHLER',m)};const ok=(c,m)=>c?console.log('ok:',m):fail(m);
p.on('pageerror',e=>console.log('STACK',e.stack));
const knopf=async re=>{const id=await p.evaluate(src=>{const re=new RegExp(src);const b=[...document.querySelectorAll('button')].find(x=>re.test(x.textContent.replace(/­/g,'')));if(!b)return null;b.id=b.id||('k'+Math.random().toString(36).slice(2,8));return '#'+b.id},re.source);if(!id){fail('Knopf fehlt: '+re);return}await p.click(id);await p.waitForTimeout(400)};
const S=async(x,y)=>{const box=await p.locator('#svg').boundingBox();const q=await p.evaluate(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
// 1) Variante aus diesem Stand (mod:aufr: Statusleiste › Feld Variante › «+ Variante …», Name-Vorschlag B)
await p.selectOption('#vsel2','+');await p.waitForSelector('#cfFrage input');await p.click('#cfFrage [data-f="ok"]');await p.waitForTimeout(400);
let r=await p.evaluate(()=>({av:CAD.M.av,vars:CAD.M.variants}));console.log('Variante',r);ok(r.av==='B'&&r.vars.includes('B'),'Variante B angelegt und aktiv');
// 2) in B die Ostwand W2 um 1 m nach aussen ziehen (echt mit der Maus)
await p.keyboard.press('Escape');await p.evaluate(()=>{CAD.pv.cx=6;CAD.pv.cy=3;CAD.pv.s=55;CAD.renderPlan()});
const gf0=await p.evaluate(()=>CAD.M.walls.find(w=>w.id==='W2').a[0]);
const a=await S(10,2),c=await S(11,2);await p.mouse.move(...a);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(a[0]+(c[0]-a[0])*i/8,a[1]);await p.mouse.up();await p.waitForTimeout(400);
r=await p.evaluate(()=>{const C=CAD;const w=C.M.walls.find(w=>w.id==='W2');const base=C.M.store.walls.find(x=>x.id==='W2'&&!x.var);return{x:w.a[0],var:w.var,base:base.a[0],hide:base.hide}});
console.log('Wand',r);ok(r.x>10.9&&r.var==='B'&&r.base===10,'W2 nur in Variante B verschoben');
// 3) Vergleich öffnen (Register Ansicht › Varianten vergleichen)
await knopf(/^Varianten vergleichen$/);await p.waitForTimeout(900);
r=await p.evaluate(()=>{const st=CAD.varvergleich.st;const d=document.querySelector('#vvpanel td[data-vvk="gf"]');return{on:st.on,a:st.a,b:st.b,av:CAD.M.av,vgl:CAD.vergleich.on,cfg:CAD.vergleich.cfg,gf:d&&+d.dataset.d,gfc:d&&d.className,kost:(document.querySelector('#vvpanel td[data-vvk="kost"]')||{}).className,
 diff:[...document.querySelectorAll('#vvpanel .vvi')].map(x=>x.textContent),panelH:document.querySelector('#vvpanel').getBoundingClientRect().height,planH:document.querySelector('#plan').getBoundingClientRect().height,
 g1:document.querySelectorAll('#svg [data-vvmark]').length,gcol:[...document.querySelectorAll('#svg [data-vvmark]')].map(x=>x.getAttribute('stroke')),r1:[...document.querySelectorAll('#vglsvg [data-vvmark]')].map(x=>x.getAttribute('data-vvmark')+':'+x.getAttribute('stroke'))}});
console.log('Vergleich',JSON.stringify(r));
ok(r.on&&r.vgl&&r.a==='Basis'&&r.b==='B'&&r.av==='B'&&r.cfg.av==='Basis','Basis rechts, Variante B links aktiv');
ok(r.gf>0&&/gut/.test(r.gfc),'Tabelle: GF-Differenz > 0 und grün ('+r.gf+')');
ok(/schlecht/.test(r.kost||''),'Kosten höher = rot');
ok(r.diff.some(t=>/Wand .*W2/.test(t)&&/verschoben/.test(t)),'Unterschiede enthalten die Wand W2');
ok(r.g1>0&&r.gcol.every(c=>c==='#14953a'),'Variante-Hälfte grün markiert');
ok(r.r1.some(x=>/^alt:#d62828/.test(x)),'Basis-Hälfte zeigt alte Lage rot');
ok(r.panelH>150&&r.planH>300,'Tabelle unter dem Plan');
await p.screenshot({path:'/tmp/cadtest-92a.png'});
// 4) Wand in der Liste anklicken = Wand gewählt
const i=await p.evaluate(()=>[...document.querySelectorAll('#vvpanel .vvi')].findIndex(x=>/W2/.test(x.textContent)));
await p.click(`#vvpanel .vvi[data-vvd="${i}"]`);await p.waitForTimeout(400);
r=await p.evaluate(()=>({sel:CAD.sel,foc:CAD.varvergleich.st.focus}));console.log('Klick Liste',r);ok(r.sel==='W2'&&r.foc==='W2','Klick in der Liste wählt die Wand');
// 5) in B einen Raum entfernen (Shift+Entf direkt) → rot in der Basis-Hälfte
await p.keyboard.press('Escape');await p.evaluate(()=>{CAD.pv.cx=6;CAD.pv.cy=3;CAD.pv.s=45;CAD.renderPlan()});
await p.mouse.click(...await S(3.9,6.5));await p.waitForTimeout(200);const s1=await p.evaluate(()=>CAD.sel);
await p.keyboard.press('Shift+Delete');await p.waitForTimeout(1200);
r=await p.evaluate(()=>({diff:CAD.varvergleich.st.diff.filter(d=>d.was==='entfernt').map(d=>d.id),red:[...document.querySelectorAll('#vglsvg [data-vvmark="entfernt"]')].length}));
console.log('entfernt',s1,r);ok(r.diff.includes(s1)&&r.red>0,'entferntes Bauteil rot in der Basis-Hälfte');
await p.screenshot({path:'/tmp/cadtest-92b.png'});
// 6) Befehl: Variante aus diesem Stand → C, Kostenkennwert ändern
await p.fill('#cmd','variante aus diesem stand');await p.press('#cmd','Enter');await p.waitForTimeout(800);
if(await p.isVisible('#kiGo')){await p.click('#kiGo');await p.waitForTimeout(800)}
r=await p.evaluate(()=>({av:CAD.M.av,vars:CAD.M.variants,b:CAD.varvergleich.st.b,wB:CAD.M.walls.find(w=>w.id==='W2').a[0]}));console.log('Befehl',r);
ok(r.av==='C'&&r.b==='C'&&r.wB>10.9,'Variante C aus B abgezweigt (Wand bleibt verschoben)');
await p.fill('#vvpanel input[data-vv="kw"]','4000');await p.waitForTimeout(800);
r=await p.evaluate(()=>CAD.varvergleich.st.kw);ok(r===4000,'Kostenkennwert änderbar');
// 7) Schliessen
await p.click('#vvpanel [data-vv="zu"]');await p.waitForTimeout(500);
r=await p.evaluate(()=>({on:CAD.varvergleich.st.on,vgl:CAD.vergleich.on,panel:!!document.querySelector('#vvpanel'),rows:document.querySelector('#view').style.gridTemplateRows,mk:document.querySelectorAll('#svg [data-vvmark]').length}));
console.log('zu',r);ok(!r.on&&!r.vgl&&!r.panel&&!r.rows&&!r.mk,'Vergleich geschlossen, keine Markierung mehr');
console.log('errs',errs);await zu()})();
