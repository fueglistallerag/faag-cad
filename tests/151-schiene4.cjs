// mod:schiene4 – (1) Vorhangschiene nur als gestrichelte Linien, Beschriftung frei von Linien, Abstand ab Wandfläche;
// (2) Schnittlinie: Klick auf die Linie › «Absatz einfügen», beide Teilstücke parallel verschiebbar; (3) «Briefkasten (Hersteller)»
// nicht mehr in Import/Export, sondern Bauteil ▾ › Einbauteile
const {oeffnen}=require('./hilfe.cjs');const path=require('path');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
p.setDefaultTimeout(30000);
const fail=m=>{errs.push(m);console.log('FEHLER',m)},ok=(c,m)=>{if(!c)fail(m);else console.log('ok',m)};
const W=t=>p.waitForTimeout(t);
try{
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);

/* ---------- 1) Vorhangschiene ---------- */
await p.click('[data-pb="l:EG"]');await W(300);await view(8,1.5,180);
await p.mouse.click(...await S(8,-.15),{button:'right'});await W(200);
await p.locator('#kxMenu .it',{hasText:'Vorhangschiene'}).first().click();await W(150);
await p.locator('#kxMenu .it',{hasText:/^2-läufig$/}).click();await W(250);
await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');await W(150);
const chk=()=>p.evaluate(()=>{const R=e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]},X=(a,b)=>a[0]<b[2]-.5&&a[2]>b[0]+.5&&a[1]<b[3]-.5&&a[3]>b[1]+.5;
 const g=document.querySelector('#svg [data-vsplan]'),rails=[...document.querySelectorAll('#svg line[data-vs="F2"]')],lab=document.querySelector('#svg [data-vslab="F2"]');
 const lb=lab&&R(lab),obst=[...rails,...document.querySelectorAll('#svg [data-id="F2"] path,#svg [data-id="F2"] line,#svg [data-id="F2"] polygon')].filter(e=>e.getBoundingClientRect().width+e.getBoundingClientRect().height>1);
 const hit=lb?obst.filter(e=>X(lb,R(e))).map(e=>e.tagName+(e.getAttribute('data-d50')||'')):['ohne Text'];
 const o=CAD.M.open.find(o=>o.id==='F2'),G=CAD.schienen.geo(o),I=G.I,n=I.d.length-1;
 return{lines:g?g.querySelectorAll('line').length:0,rails:rails.length,dash:rails.every(l=>!!l.getAttribute('stroke-dasharray')),txt:lab&&lab.textContent,hit,ab:G.offs[0]-G.f,face:Math.max(I.d[0],I.d[n])}});
let r=await chk();console.log(JSON.stringify(r));
ok(r.rails===2&&r.lines===2&&r.dash,'1:100: zwei gestrichelte Linien, keine Querstriche ('+r.lines+' Linien)');
await p.evaluate(()=>CAD.setScale(50));await view(8,.8,180);await W(150);
r=await chk();console.log(JSON.stringify(r));
ok(r.rails===2&&r.lines===2&&r.dash,'1:50: nur zwei gestrichelte Linien, keine Querstriche an den Enden');
ok(/^VS 2-läufig L=1\.70$/.test(r.txt||''),'Beschriftung «'+r.txt+'»');
ok(r.hit.length===0,'Beschriftung überdeckt weder Schienen noch Flügelaufschlag noch Rahmen ('+r.hit.join()+')');
ok(Math.abs(r.ab-.08)<1e-6,'erste Schiene 8 cm ab der Wandfläche (Schichten der Wand)');
// Wand mit Bezugslinie an der Seite: Schiene trotzdem 8 cm ab der Fläche
const off=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(o=>o.id==='F2'),G=C.schienen.geo(o),I=G.I;const d0=I.d.slice();I.d=I.d.map(x=>x+.05);try{const g=C.schienen.geo(o);return[g.offs[0]-Math.max(I.d[0],I.d[I.d.length-1]),g.f]}finally{I.d=d0}});
ok(Math.abs(off[0]-.08)<1e-6,'Wand nicht mittig zur Achse: Abstand bleibt 8 cm ab Fläche');
await p.screenshot({path:'/tmp/schiene4-vs.png',clip:{x:box.x+300,y:box.y+150,width:700,height:420}});
// schmaler Raum: kein Platz neben dem Fenster → Text hinter dem Flügelaufschlag
const lp=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(o=>o.id==='F2'),g=C.schienen.geo(o),g2=Object.assign({},g,{L0:g.o0-.05,L1:g.o1+.05});return C.schienen.labPos(o,g2,10,'VS 2-läufig L=1.30')});
ok(lp.seite==='m'&&lp.d>=1.2,'kein Platz seitlich: Text hinter dem Aufschlag ('+lp.d.toFixed(2)+' m ab Achse)');
await p.evaluate(()=>CAD.setScale(100));

/* ---------- 2) Schnittlinie mit Absatz ---------- */
await view(5,4,48);await W(200);
const sec=()=>p.evaluate(()=>JSON.parse(JSON.stringify(CAD.secGet())));
const gripAt=async k=>{const b=await p.locator(`#svg [data-s2g="${k}"]`).first().boundingBox();return b?[b.x+b.width/2,b.y+b.height/2]:null};
const drag=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await W(250)};
const s0=await sec();console.log('Schnitt',JSON.stringify(s0));
ok(!s0.k,'Schnittlinie gerade');
const L0=Math.hypot(s0.b[0]-s0.a[0],s0.b[1]-s0.a[1]),ux=(s0.b[0]-s0.a[0])/L0,uy=(s0.b[1]-s0.a[1])/L0,tk=Math.round(L0*.45*10)/10;
await p.mouse.click(...await S(s0.a[0]+ux*tk,s0.a[1]+uy*tk));await W(300);
ok(await p.evaluate(()=>!!document.querySelector('#s2abs button')),'Klick auf die Linie: «Absatz einfügen» an der Klickstelle');
await p.screenshot({path:'/tmp/schiene4-abs1.png'});
await p.click('#s2abs button');await W(300);
let s1=await sec();console.log(JSON.stringify(s1.k));
ok(s1.k&&s1.k.length===1&&Math.abs(s1.k[0].t-tk)<.06&&Math.abs(s1.k[0].d-.5)<1e-6,'Absatz eingefügt an der Klickstelle, Stück ab dort 50 cm versetzt');
ok(await p.evaluate(()=>!document.querySelector('#s2abs')&&!!document.querySelector('#svg [data-s2g="k0"]')&&!!document.querySelector('#svg [data-s2g="kd:1"]')),'beide Teilstücke mit Rautengriff');
ok(await p.evaluate(()=>{const v=CAD.viewMode;CAD.viewMode='schnitt';try{const E=CAD.elevSetup();return !!E.teile&&E.knicke.length===1}finally{CAD.viewMode=v}}),'Schnitt rechnet mit dem Absatz');
// erstes Teilstück parallel verschieben (50 cm weg von der Blickrichtung): zweites bleibt an seinem Ort
const P2=k=>{const S=k,L=Math.hypot(S.b[0]-S.a[0],S.b[1]-S.a[1]),u=[(S.b[0]-S.a[0])/L,(S.b[1]-S.a[1])/L],v=[-u[1],u[0]],d=(S.k||[{d:0}])[0].d;return[S.b[0]+v[0]*d,S.b[1]+v[1]*d]};
const e2=P2(s1);let g=await gripAt('k0');await drag(g,[g[0]+uy*.5*48,g[1]+ux*.5*48]);// Bildschirm: y nach unten
let s2=await sec();console.log(JSON.stringify(s2));
const vx=-uy,vy=ux,mv=(s2.a[0]-s1.a[0])*vx+(s2.a[1]-s1.a[1])*vy,e2b=P2(s2);
ok(Math.abs(mv+.5)<.06,'erstes Teilstück parallel verschoben ('+mv.toFixed(2)+' m)');
ok(Math.hypot(e2b[0]-e2[0],e2b[1]-e2[1])<.01&&Math.abs(s2.k[0].t-s1.k[0].t)<1e-6,'zweites Teilstück bleibt, Verbindung rechtwinklig');
// zweites Teilstück verschieben
g=await gripAt('kd:1');await drag(g,[g[0]-uy*.3*48,g[1]-ux*.3*48]);
let s3=await sec();const dd=s3.k[0].d-s2.k[0].d;
ok(Math.abs(dd-.3)<.06&&Math.hypot(s3.a[0]-s2.a[0],s3.a[1]-s2.a[1])<1e-6,'zweites Teilstück parallel verschoben ('+dd.toFixed(2)+' m), erstes bleibt');
await p.screenshot({path:'/tmp/schiene4-abs2.png'});
await p.evaluate(()=>{const S=CAD.secGet();delete S.k;CAD.commit()});

/* ---------- 3) Briefkasten (Hersteller) ---------- */
const knopf=()=>p.evaluate(()=>[...document.querySelectorAll('#rb button,#rb .rbb')].filter(x=>x.offsetParent&&x.getBoundingClientRect().width>0).some(x=>/Briefkasten \(Hersteller\)|^Brief.?kasten$/.test(x.textContent.replace(/\u00ad/g,'').trim())));
const tabs=await p.evaluate(()=>[...document.querySelectorAll('#rb [data-rbtab]')].map(e=>[e.dataset.rbtab,e.textContent]));
const ie=tabs.find(t=>/Import/.test(t[1]));if(ie){await p.click(`#rb [data-rbtab="${ie[0]}"]`);await W(250)}
ok(!!ie&&!(await knopf()),'Import/Export ohne «Briefkasten (Hersteller)»');
await p.screenshot({path:'/tmp/schiene4-import.png',clip:{x:0,y:0,width:1500,height:200}});
await p.click('#rb [data-rbtab="0"]');await W(200);
await p.click('#rb .lsdd[data-lsgal="bauteil"]');await W(300);
ok(await p.evaluate(()=>!!document.querySelector('#lsGal.on')&&[...document.querySelectorAll('#lsGal .lsgi span')].some(s=>s.textContent==='Briefkasten vom Hersteller')),'Bauteil ▾ › Einbauteile: «Briefkasten vom Hersteller»');
await p.screenshot({path:'/tmp/schiene4-bauteil.png'});
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#lsGal .lsgi:has-text("Briefkasten vom Hersteller")')]);
await fc.setFiles(path.join(__dirname,'fixtures','briefkasten.dxf'));
await p.waitForSelector('#i2her [data-i2="setzen"]',{timeout:20000});
ok(true,'Herstellerdatei gelesen, Dialog «Briefkasten aus Herstellerdatei» offen');
}catch(e){fail(String(e&&e.stack||e))}
console.log('errs',errs);await zu()})();
