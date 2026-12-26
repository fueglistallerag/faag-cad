// Test 273 (mod:pv, Christian 25.12.2026): PV-Anlage aus der Bibliothek in die Dachaufsicht setzen, mit der Maus.
// Flachdach Ost-West (Klick belegt, Kamin wird ausgespart, Griff, Mass eintippen, Montage und Modul wechseln, Modul weglassen, Meldung 45°),
// Satteldach dachparallel und Indach, 3D, Fassade, Schnitt, Liste. BILD=ordner legt Bilder ab.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('  ok',m)},nah=(a,b,t=.011)=>Math.abs(a-b)<=t;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w),bild=n=>process.env.BILD?p.screenshot({path:process.env.BILD+'/'+n+'.png'}):0;
const pv=()=>ev(()=>CAD.M.symb.filter(e=>e.s==='pv').map(e=>{const D=CAD.pvAnlage.module(e);return{...e,g:CAD.pvAnlage.groesse(e),anz:D.n,M:D.M.filter(m=>!m.off).map(m=>({W:m.W,i:m.i,j:m.j,k:m.k})),ok:CAD.pvAnlage.okUeber(e)}}));
const haus=(typ,x)=>ev(([typ,x])=>{const C=CAD,M=C.M;for(const k of ['walls','rooms','open','stairs','kamine','dims','terrasse'])((M.store&&M.store[k])||M[k]||[]).length=0;M.symb.length=0;C.setLevel('EG');
 for(const l of M.levels){const P=[[0,0],[12,0],[12,8],[0,8]];for(let i=0;i<4;i++)M.store.walls.push({id:C.nid('W'),lv:l.id,a:P[i],b:P[(i+1)%4],type:'AW36'})}
 Object.assign(M.roof,{typ,vk:[],df:[]},x);C.commit();C.select(null);C.dachaufsicht.oeffnen();C.pv.cx=6;C.pv.cy=4;C.pv.s=62;C.renderPlan()},[typ,x]);
const werkzeug=async()=>{if(await ev(()=>CAD.tool!=='symbol')){await p.click('[data-t="symbol"]');await W(200)}await p.fill('#topt [data-s3q]','solar');await p.click('#topt [data-zsym="pv"]');await W(200)};
const waehle=async q=>{await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(80);await p.mouse.click(...await S(q));await W(200)};
const setze=async(k,v)=>{const s=`#props [data-pvk="${k}"]`;if(await ev(s=>document.querySelector(s).tagName==='SELECT',s))await p.selectOption(s,v);else{await p.fill(s,String(v));await p.keyboard.press('Enter')}await W(250)};
const zug=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await W(200)};
// Abstand eines Moduls zum Rechteck des Dachs
const rand=(m,B)=>Math.min(...m.W.map(q=>Math.min(q[0]-B[0],q[1]-B[1],B[2]-q[0],B[3]-q[1])));
try{
await haus('flach',{vor:0});await W(400);const B=await ev(()=>{const P=CAD.dachaufsicht.geo().dachR[0][0],x=P.map(q=>q[0]),y=P.map(q=>q[1]);return[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]});console.log('Dach',B);
// aus dem Erdgeschoss gewählt: Dachaufsicht öffnet sich von selbst
await ev(()=>CAD.setLevel('EG'));await werkzeug();ok(await ev(()=>CAD.M.cur==='~DA'&&CAD.tool==='symbol'),'Bibliothek «PV-Anlage» öffnet die Dachaufsicht');
await p.mouse.move(...await S([6,4]));await W(250);ok(await ev(()=>!!document.querySelector('[data-pvvor] polygon')),'Vorschau unter der Maus');
await p.mouse.click(...await S([6,4]));await W(300);let [e]=await pv();ok(e&&e.art==='ow'&&e.anz>10&&e.anz%2===0,'Klick belegt das Flachdach Ost-West: '+(e&&e.anz)+' Module, '+e.nx+' × '+e.ny);
ok(e.M.every(m=>rand(m,B)>=.599),'alle Module mind. 0.60 m vom Dachrand '+Math.min(...e.M.map(m=>rand(m,B))));
{const a=1.134*Math.cos(10*Math.PI/180);ok(nah(e.g[1],e.ny*(2*a+.227)+(e.ny-1)*.3,.002)&&nah(e.g[0],e.nx*1.762+(e.nx-1)*.02,.002),'Feldmass aus Modul, First 22.7 und Gang 30 cm '+e.g);ok(nah(e.ok,.08+1.134*Math.sin(10*Math.PI/180)+.03,.001),'OK Modul '+e.ok)}
p.setDefaultTimeout(6000);await waehle(e.M[0].W[0].map((v,i)=>v+(e.M[0].W[2][i]-v)/2));ok(await ev(()=>CAD.sel)===e.id,'Klick wählt das Feld');await bild('flach-ow');
// Kamin: betroffene Module fallen weg und kommen zurück
await ev(()=>{CAD.M.kamine.push({id:'K1',x:5.8,y:3.8,b:.6,t:.6});CAD.commit()});await W(250);let k=(await pv())[0];ok(k.anz<e.anz&&k.anz>0,'Kamin: '+e.anz+' → '+k.anz+' Module');
await bild('flach-kamin');await ev(()=>{CAD.M.kamine.length=0;CAD.commit()});await W(200);ok((await pv())[0].anz===e.anz,'Kamin weg: wieder '+e.anz);
// Modul weglassen: Doppelklick
{const m=e.M[0].W,c=[(m[0][0]+m[2][0])/2,(m[0][1]+m[2][1])/2];await p.mouse.dblclick(...await S(c));await W(250);k=(await pv())[0];ok(k.anz===e.anz-2,'Doppelklick lässt das Ost-West-Paar weg '+k.anz);await p.mouse.dblclick(...await S(c));await W(250);ok((await pv())[0].anz===e.anz,'nochmals: wieder da')}
// Griff rechts: eine Spalte weniger, linke Seite bleibt
{const g=await p.locator('#svg [data-pvg="r"]').boundingBox(),x=[g.x+g.width/2,g.y+g.height/2],s=await ev(()=>CAD.pv.s),r=e.rot*Math.PI/180;await zug(x,[x[0]-Math.cos(r)*1.78*s,x[1]+Math.sin(r)*1.78*s]);k=(await pv())[0];
 const l=q=>[q.p[0]-Math.cos(r)*q.g[0]/2,q.p[1]-Math.sin(r)*q.g[0]/2],a=l(e),b=l(k);ok(k.nx===e.nx-1&&nah(a[0],b[0],.001)&&nah(a[1],b[1],.001),'Griff: '+e.nx+' → '+k.nx+' Spalten, Gegenseite bleibt')}
// Mass zum Dachrand antippen und eintippen
{const t=await p.locator('#svg [data-pvmass="l"] text').boundingBox();await p.mouse.click(t.x+t.width/2,t.y+t.height/2);await W(200);await p.keyboard.type('75');await p.keyboard.press('Enter');await W(250);const d=await ev(()=>CAD.pvAnlage.abstaende(CAD.M.symb[0]).l.d);ok(nah(d,.75,.002),'Abstand 75 cm eingetippt: '+d)}
await bild('flach-masse');
// einseitig geneigt, begrünt, eigenes Modul
await setze('art','sued');k=(await pv())[0];ok(k.art==='sued'&&k.anz>0,'einseitig geneigt '+k.anz);await setze('gr','gruen');k=(await pv())[0];ok(nah(k.ok,.3+1.134*Math.sin(10*Math.PI/180)+.03,.001),'begrünt: UK 30 cm, OK '+k.ok);
await setze('mod','eigen');await setze('ml','200');await setze('neig','15');k=(await pv())[0];ok(nah(k.ml,2,.001)&&k.neig===15,'eigenes Modul 2.00 m, 15°');await p.click('#props [data-pvneu]');await W(300);ok((await pv())[0].anz>=k.anz,'ganz belegen '+(await pv())[0].anz);await bild('flach-sued');
ok(Math.abs(Math.abs((await pv())[0].rot%360))<.01||nah((await pv())[0].rot,360,.01),'einseitig schaut nach Süden');await setze('rand','20');await p.click('#props [data-pvneu]');await W(300);ok(await ev(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).some(c=>/45°/.test(c[1]))),'Meldung 45° bei Rand 20 cm');
await p.keyboard.press('Escape');await ev(()=>{__cad.setView('ansicht');CAD.M.ans='sued';CAD.fitElev&&CAD.fitElev();CAD.renderPlan()});await W(400);ok(await ev(()=>document.querySelectorAll('#svg [data-fz^="ZS"]').length>2),'Module in der Fassade');await bild('flach-fassade');
// Satteldach
await haus('sattel',{neig:30,first:'x',vor:.5});await W(400);await werkzeug();await p.mouse.click(...await S([6,2]));await W(300);[e]=await pv();const F=await ev(()=>{const f=CAD.pvAnlage.flaechen().filter(f=>f.dach);return{n:f.length,st:Math.atan(Math.hypot(...f[0].g))*180/Math.PI}});
ok(e&&e.art==='dach'&&nah(e.dn*180/Math.PI,30,.1)&&nah(e.rot%360,0,.01),'Satteldach: dachparallel in der Falllinie '+(e&&[e.art,e.dn*180/Math.PI,e.rot]));ok(e.anz>=8&&e.p[1]<4,'Südseite belegt mit '+e.anz);
ok(nah(e.M[0].W[1][1]-e.M[0].W[2][1],(e.hoch?1.762:1.134)*Math.cos(Math.PI/6),.002),'Modul im Grundriss verkürzt (cos 30°)');await waehle(e.p);await bild('sattel-dach');
await ev(()=>{CAD.M.roof.neig=40;CAD.commit()});await W(300);ok(nah((await pv())[0].dn*180/Math.PI,40,.1),'Dachneigung 40°: Feld geht mit');await ev(()=>{CAD.M.roof.neig=30;CAD.commit()});await W(300);
await setze('mod','ms195');k=(await pv())[0];ok(k.art==='indach'&&!k.hoch,'3S MegaSlate: Indach quer');await p.click('#props [data-pvneu]');await W(300);k=(await pv())[0];ok(k.anz>20,'Indach belegt '+k.anz);await bild('sattel-indach');
await setze('mod','aiko490');await setze('art','dach');await p.click('#props [data-pvneu]');await W(300);await setze('hu','25');ok(await ev(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).some(c=>/mehr als 20 cm/.test(c[1]))),'Meldung über 20 cm');await setze('hu','12');
k=(await pv())[0];const L=await ev(()=>{const r=CAD.listen.LISTS.pv.rows();return r.map(x=>x.v)});ok(L.length===1&&L[0].n===k.anz&&nah(L[0].kwp,k.anz*.49,.001),'Liste «PV-Module»: '+JSON.stringify(L[0]));
// eigenes Feld ziehen auf der Nordseite
await werkzeug();await zug(await S([2,7.2]),await S([7.6,4.9]));k=await pv();ok(k.length===2&&k[1].p[1]>4&&k[1].nx>=2&&Math.abs(k[1].rot-180)<.01,'eigenes Feld auf der Nordseite '+(k[1]&&[k[1].nx,k[1].ny,k[1].rot,k[1].anz]));await waehle([13.5,4]);await bild('sattel-zwei');
for(const s of ['sued','ost']){await ev(s=>{__cad.setView('ansicht');CAD.M.ans=s;CAD.fitElev&&CAD.fitElev();CAD.renderPlan()},s);await W(400);await bild('sattel-fassade-'+s)}
ok(await ev(()=>{CAD.M.ans='sued';CAD.renderPlan();const v=[...document.querySelectorAll('#svg [data-fz^="ZS"]')];return v.length>0}),'Module in der Fassade');
await ev(()=>__cad.setView('schnitt'));await W(400);ok(await ev(()=>!CAD.elevData().items.some(i=>i.pv&&i.fz===CAD.M.symb[1].id)),'Schnitt: Module auf der abfallenden Seite nicht von unten sichtbar');await bild('sattel-schnitt');
await ev(()=>__cad.setView('d3'));await W(1500);ok(await ev(()=>{let n=0;CAD.model3.traverse(o=>{if(o.name==='pv')n++});return n})===2,'im 3D');await bild('sattel-3d');
await haus('flach',{vor:0});await W(300);await ev(()=>{const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML='<g data-da="1"><path data-g6="1" d="M0 0L9 9"/></g>';CAD.svg.appendChild(g.firstChild);CAD.beschr7.ordnen()});
ok(await ev(()=>{const k=[...CAD.svg.children],d=k.map(e=>e.hasAttribute('data-da'));return d.lastIndexOf(true)<k.length/2}),'Dachfläche mit Gefällepfeil bleibt unter den Bauteilen');await werkzeug();await p.mouse.click(...await S([6,4]));await W(300);await p.keyboard.press('Escape');await ev(()=>__cad.setView('d3'));await W(1500);await bild('flach-3d');
// Flachdach mit Bürotyp, Dachrand und Vordach: belegbar ist nur die Fläche innerhalb des Dachrands
await haus('flach',{vor:.6,dt:'DAK',rand:{h:.04}});await W(300);await werkzeug();await p.mouse.click(...await S([6,4]));await W(300);
{const q=await ev(()=>{const g=CAD.roofGeo(),e=CAD.M.symb.find(e=>e.s==='pv'),D=CAD.pvAnlage.module(e),x=g.innen.map(p=>p[0]),y=g.innen.map(p=>p[1]);return{dt:CAD.typen.get('DAK').name,rand:g.rand,ra:D.F.ra,gr:e.gr,ok:CAD.pvAnlage.okUeber(e),B:[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]}}),k=(await pv())[0];
 console.log('Dachrand',JSON.stringify(q));ok(q.rand&&nah(q.ra,.04,.001),'OK Dachrand 4 cm über OK Belag');ok(k.anz>0&&k.M.every(m=>rand(m,q.B)>=.599),k.anz+' Module, mind. 0.60 m ab Innenkante Dachrand');
 await waehle(k.p);const lage=async()=>{const k=(await pv())[0];return{ue:k.ok-q.ra,ab:Math.min(...k.M.map(m=>rand(m,q.B))),t:await ev(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).map(c=>c[1]).find(c=>/45°/.test(c))||'')}};
 // das Brett steht 31 cm vor der Fassade: bei 60 cm reicht der Abstand noch, bei 80 cm nicht mehr
 await setze('hu','60');const l0=await lage();ok((l0.ab<l0.ue-1e-3)===!!l0.t,'45°-Meldung genau dann, wenn der Abstand nicht reicht '+JSON.stringify(l0));await setze('hu','80');const l1=await lage();ok(l1.ab<l1.ue&&!!l1.t,'zu hoch aufgeständert: Meldung '+JSON.stringify(l1));q.ok=(await pv())[0].ok;const t=await ev(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).map(c=>c[1]).find(c=>/45°/.test(c))||'');ok(t.includes((q.ok-q.ra).toFixed(2)+' m')&&/ab OK Dachrand/.test(t),'45° ab OK Dachrand: '+t);
 await setze('hu','8');await bild('dachrand');await ev(()=>{const S=CAD.secGet();S.a=[-3,4.6];S.b=[15,4.6];CAD.commit();__cad.setView('schnitt')});await W(500);await bild('dachrand-schnitt')}
}catch(x){ok(false,x.stack)}
await zu();console.log('errs',JSON.stringify(errs))})();
