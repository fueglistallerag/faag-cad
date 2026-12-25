// Test 191 (mod:gelbau, mod:geldlg): Geländer-Baukasten. Füllungen (Glas mit Pfosten, Streckmetall, Drahtgeflecht …), eigenes Muster mit echten
// Klicks zeichnen und einpassen, Prüfung SIA 358 mit Schnellkorrektur und begründeter Abweichung, Projekt- und Bürotyp, Grundriss, Ansicht,
// Schnitt, 3D und Mengen aus derselben Geometrie, Befehle.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
p.setDefaultTimeout(8000);
const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)errs.push('FEHLER '+t)},bis=(f,a)=>p.waitForFunction(f,a,{timeout:20000}).then(()=>true,()=>false);
const S=w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const el=()=>p.evaluate(()=>{const e=CAD.findAny(CAD.sel);return e&&JSON.parse(JSON.stringify(e))});
const chk=()=>p.evaluate(()=>CAD.CHK.filter(c=>/^Geländer GL/.test(c[1])).map(c=>[c[0],c[1],c[2]]));
const cmd=async q=>{await p.fill('#cmd','');await p.fill('#cmd',q);await p.press('#cmd','Enter');await p.waitForTimeout(250);return p.textContent('#ans')};
const bild=n=>p.screenshot({path:`/tmp/cadtest-191-${n}.png`});
try{
// Anbau im EG → Terrasse im OG, Geländer an allen freien Kanten
await p.evaluate(()=>{const C=CAD;C.addWall('EG',[10,0],[15,0],'AW36');C.addWall('EG',[15,0],[15,5],'AW36');C.addWall('EG',[15,5],[10,5],'AW36');C.commit()});
await p.click('[data-pb="l:OG"]');console.log('  '+await cmd('geländer setzen'));
const ids=await p.evaluate(()=>CAD.M.gelaender.map(g=>g.id));ok(ids.length===3,'drei Geländer gesetzt: '+ids);
const sued=await p.evaluate(()=>CAD.M.gelaender.find(g=>Math.abs(g.a[1]-g.b[1])<.01&&g.a[1]<1).id);
await p.evaluate(()=>{const C=CAD;C.pv.cx=12.5;C.pv.cy=2.5;C.pv.s=70;C.renderPlan()});
let c=await chk();ok(c.length===0,'Staketen-Standard hält SIA 358 ein: '+JSON.stringify(c));
// Kugel Ø 12 cm auch seitlich: Geländer 20 cm zu kurz bis zur Hauswand wird gemeldet, «Beheben» verlängert es; 10 cm sind erlaubt
{const q=await p.evaluate(id=>{const C=CAD,e=C.M.gelaender.find(g=>g.id===id),a0=e.a.slice(),g=C.gelGeo(e),k=g.e0?'b':'a',alt=e[k].slice(),r=[],F=()=>C.CHK.find(c=>c[2]===id&&/Lücke/.test(c[1]));for(const d of [.1,.2]){const s=k==='a'?1:-1;e[k]=[alt[0]+g.u[0]*s*d,alt[1]+g.u[1]*s*d];C.commit();r.push(!!F())}const c=F();if(c){C.hgFix.find(q=>q[0].test(c[1]))[2](c);C.commit()}r.push(!F(),C.gelSpalt(C.gelGeo(e)[k],[g.u[0]*(k==='a'?-1:1),g.u[1]*(k==='a'?-1:1)],e.lv,e.id));e[k]=alt;C.commit();return r},sued);ok(!q[0]&&q[1]&&q[2]&&q[3]===0,'Lücke bis zur Wand: 10 cm gut, 20 cm gemeldet und behoben '+JSON.stringify(q))}
// Ecken: Achsen treffen sich, genau ein Pfosten je Ecke, Handlauf auf Gehrung
const eck=()=>p.evaluate(()=>{const G=CAD.M.gelaender.map(e=>CAD.gelGeo(e)),P=[];for(const g of G)for(const s of CAD.gelbau.teile(g).posten)P.push([g.a[0]+g.u[0]*s,g.a[1]+g.u[1]*s]);const E=G.flatMap(g=>[g.a,g.b]),K=[];for(let i=0;i<E.length;i++)for(let j=i+1;j<E.length;j++)if(Math.hypot(E[i][0]-E[j][0],E[i][1]-E[j][1])<1e-4)K.push(E[i]);
 return{ecken:K.length,pf:K.map(k=>P.filter(q=>Math.hypot(q[0]-k[0],q[1]-k[1])<.2).length),geh:G.flatMap(g=>[g.e0,g.e1]).filter(Boolean).map(e=>+Math.abs(e.k).toFixed(2))}});
let ec=await eck();ok(ec.ecken===2&&ec.pf.every(n=>n===1),'Ecken mit einem gemeinsamen Pfosten: '+JSON.stringify(ec));ok(ec.geh.length===4&&ec.geh.every(k=>k===1),'Handlauf auf 45° Gehrung');
await p.evaluate(()=>{const C=CAD;C.M.gelaender[0].sp={trag:'ohne'};C.commit()});ec=await eck();ok(ec.pf.every(n=>n===1),'eines ohne Pfosten: der Eckpfosten kommt vom Nachbarn: '+JSON.stringify(ec.pf));ok((await chk()).length===0,'Prüfung an der Ecke ohne Befund: '+JSON.stringify(await chk()));
await p.evaluate(()=>{const C=CAD;delete C.M.gelaender[0].sp;C.commit()});
// 1) anklicken, Füllung wechseln
const waehlen=async id=>{await p.keyboard.press('Escape');await p.keyboard.press('Escape');const m=await S(await p.evaluate(id=>{const e=CAD.findAny(id);return[e.a[0]*.4+e.b[0]*.6,e.a[1]*.4+e.b[1]*.6]},id));await p.mouse.click(m[0],m[1]);return bis(id=>CAD.sel===id,id)};
ok(await waehlen(sued),'Klick wählt das Geländer');ok(await p.locator('#props .gbv svg').count()===1,'Vorschau rechts');
ok(/eingehalten/.test(await p.textContent('#props .gbp')),'Prüfresultat bei der Vorschau');
const arten=await p.$$eval('#props [data-glk="art"] option',o=>o.map(x=>x.value));ok(['stak','glas','streck','geflecht','loch','blech','seil','muster'].every(a=>arten.includes(a)),'alle Füllungen wählbar: '+arten);
for(const a of ['glas','streck','geflecht','loch','blech','seil']){await p.selectOption('#props [data-glk="art"]',a);ok(await bis(a=>CAD.findAny(CAD.sel).art===a,a)&&(await chk()).length===0,a+': gesetzt, Prüfung ohne Befund')}
// 2) Glas: Pfosten mit Einsätzen, dann ohne Pfosten mit Holzhandlauf
await p.selectOption('#props [data-glk="art"]','glas');await bis(()=>CAD.findAny(CAD.sel).art==='glas');
const gl=()=>p.evaluate(()=>{const g=CAD.gelGeo(CAD.findAny(CAD.sel)),T=CAD.gelbau.teile(g);return{pf:T.posten.length,glas:T.o.filter(t=>t.m==='glas').length,holz:T.o.filter(t=>t.m==='holz').length}});
let q=await gl();ok(q.glas>=3&&q.pf>=q.glas-1&&q.pf<=q.glas+1,'Glaseinsatz zwischen je zwei Pfosten: '+JSON.stringify(q));
await p.selectOption('#props [data-gb="trag"]','ohne');await p.selectOption('#props [data-gb="hl"]','holz');q=await gl();ok(q.pf===0&&q.glas>0&&q.holz>0,'Ganzglas ohne Pfosten, Handlauf Holz: '+JSON.stringify(q));
await p.selectOption('#props [data-gb="trag"]','pf');
// 3) zu weiter Abstand → Fehler → Schnellkorrektur; waagrechte Seile → bekletterbar → begründete Abweichung
await p.selectOption('#props [data-glk="art"]','stak');await p.fill('#props [data-gb="sa"]','15');await p.press('#props [data-gb="sa"]','Tab');
c=await chk();ok(c.length===1&&c[0][0]==='f'&&/Öffnung/.test(c[0][1]),'15 cm Abstand: Fehler '+(c[0]||[])[1]);
const kn=await p.evaluate(()=>{const c=CAD.CHK.find(c=>/^Geländer GL/.test(c[1])),f=CAD.hgFix.find(f=>f[0].test(c[1]));if(!f)return null;const t=f[2](c);CAD.commit();return[f[1],t]});ok(kn&&/12 cm/.test(kn[0])&&(await chk()).length===0,'Schnellkorrektur «'+(kn&&kn[0])+'» behebt es');
await p.selectOption('#props [data-glk="art"]','seil');await p.selectOption('#props [data-gb="er"]','h');c=await chk();ok(c.length===1&&c[0][0]==='w'&&/Bekletterbar/.test(c[0][1]),'waagrechte Seile: '+(c[0]||[])[1]);
await p.fill('#props [data-gb="begr"]','Eigennutzung, Einverständnis Werkeigentümer');await p.press('#props [data-gb="begr"]','Tab');c=await chk();ok(c.length===1&&c[0][0]==='i'&&/bewusst abweichend: Eigennutzung/.test(c[0][1]),'mit Begründung nur noch Hinweis');
await p.fill('#props [data-gb="begr"]','');await p.press('#props [data-gb="begr"]','Tab');await bis(()=>!CAD.findAny(CAD.sel).begr);
// 4) eigenes Muster zeichnen (echte Klicks): Feld 20 × 80 cm, zwei schräge Stäbe
await p.selectOption('#props [data-glk="art"]','muster');ok(await bis(()=>document.querySelector('#gbDlg')),'«Eigenes Muster» öffnet das Zeichenfenster');
await p.fill('#gbDlg [data-ge="w"]','20');await p.press('#gbDlg [data-ge="w"]','Tab');await p.click('#gbDlg [data-gd="passend"]');
const F=(x,y)=>p.evaluate(([x,y])=>{const s=document.querySelector('#gbsvg'),b=s.getBoundingClientRect(),r=[...s.querySelectorAll('rect')].find(e=>e.getAttribute('stroke-dasharray')),W=+r.getAttribute('width'),H=+r.getAttribute('height');return[b.left+ +r.getAttribute('x')+W*x,b.top+ +r.getAttribute('y')+H*(1-y)]},[x,y]);
for(const [a,b] of [[[0,0],[.5,1]],[[.5,0],[1,1]]]){for(const q of [a,b]){const s=await F(...q);await p.mouse.move(s[0],s[1]);await p.mouse.click(s[0],s[1])}await p.keyboard.press('Enter')}
ok(await bis(()=>/eingehalten|Bekletterbar|Öffnung/.test(document.querySelector('#gbDlg .gbp').textContent)),'Prüfung läuft beim Zeichnen mit: '+await p.textContent('#gbDlg .gbp'));
await p.keyboard.press('Control+z');ok(await p.locator('#gbsvg polyline').count()===3,'Rückgängig nimmt den letzten Stab weg');
{for(const q of [[.5,0],[1,1]]){const s=await F(...q);await p.mouse.move(s[0],s[1]);await p.mouse.click(s[0],s[1])}await p.keyboard.press('Enter')}
await p.waitForTimeout(300);await bild('editor');
await p.fill('#gbDlg [data-gd-name]','Schrägstab Test');await p.check('#gbDlg [data-gd-buero]');await p.click('#gbDlg [data-gd="ok"]');await bis(()=>!document.querySelector('#gbDlg'));
let e=await el();const mu=await p.evaluate(()=>CAD.M.geltypen);ok(e.art==='muster'&&mu.length===1&&mu[0].name==='Schrägstab Test'&&e.sp.mu===mu[0].id&&mu[0].mu.el.length===2,'Muster gespeichert und am Geländer');
ok(Math.abs(mu[0].mu.el[0].p[1][1]-mu[0].mu.h)<1e-6&&Math.abs(mu[0].mu.el[1].p[1][0]-.2)<1e-6,'Fang auf die Feldecken: '+JSON.stringify(mu[0].mu.el.map(x=>x.p)));
ok(await p.evaluate(()=>Object.entries(JSON.parse(localStorage.getItem('bzcad-geltypen'))).map(([k,t])=>k===t.id&&t.name).join())==='Schrägstab Test','als Bürostandard abgelegt');
const pas=await p.evaluate(()=>{const g=CAD.gelGeo(CAD.findAny(CAD.sel)),T=CAD.gelbau.teile(g);let aus=0,n=0;for(const t of T.o)if(t.k==='strich')for(const s of t.seg){n++;const m=(s[0]+s[2])/2;if(!T.felder.some(f=>Math.min(s[0],s[2])>=f[0]-.02&&Math.max(s[0],s[2])<=f[1]+.02))aus++}return{n,aus}});ok(pas.n>20&&pas.aus===0,'Muster wiederholt, nichts ragt über ein Feld hinaus: '+JSON.stringify(pas));
await p.keyboard.press('Control+z');ok(await bis(()=>CAD.M.gelaender.every(g=>g.art!=='muster')),'Rückgängig im CAD');await p.keyboard.press('Control+y');ok(await bis(()=>CAD.M.gelaender.some(g=>g.art==='muster')),'Wiederholen');
// 5) Typ auf ein anderes Geländer, alle im Geschoss
await waehlen(sued);await p.click('#props [data-gba="alle"]');ok(await bis(()=>CAD.M.gelaender.every(g=>g.art==='muster')),'auf alle Geländer im Geschoss übertragen');
ok(await p.locator('#props [data-gba="bueroweg"]').count()===1,'Bürotyp lässt sich entfernen');await p.click('#props [data-gba="bueroweg"]');ok(await p.evaluate(()=>localStorage.getItem('bzcad-geltypen')==='{}'&&CAD.M.geltypen.length===1),'aus dem Bürostandard entfernt, im Projekt bleibt er');
// 6) Vorlage aus Satz, Blech mit Ausschnitten
await waehlen(ids.find(i=>i!==sued));await p.selectOption('#props [data-glk="art"]','blech');await bis(()=>CAD.findAny(CAD.sel).art==='blech');
let t=await cmd('geländer muster blech mit rauten 10x20');if(/Vorschau/.test(t)){await p.press('#cmd','Enter');await bis(()=>CAD.findAny(CAD.sel)?.art==='muster');t=await p.textContent('#ans')}e=await el();ok(e&&e.art==='muster'&&await p.evaluate(()=>CAD.M.geltypen[1].mu.mod)==='blech','Befehl «geländer muster …»: '+t);
// 7) Darstellungen
await p.evaluate(()=>{const C=CAD;C.scale=20;C.renderPlan()});ok(await p.locator('#svg [data-glf]').count()>0,'Grundriss 1:20 zeigt die Füllung');await bild('grundriss');await p.evaluate(()=>{CAD.scale=100;CAD.renderPlan()});
for(const k of ['a:sued','a:ost']){if(await p.locator(`[data-pb="${k}"]`).count()){await p.click(`[data-pb="${k}"]`);await p.waitForTimeout(500);ok(await p.evaluate(()=>CAD.elevData().items.filter(i=>i.t==='x'&&i.gl).length)>0,'Ansicht '+k+' zeigt die Teile');await p.evaluate(()=>{const C=CAD;C.pv.cx=k0();C.pv.cy=3.2;C.pv.s=170;C.renderPlan();function k0(){const i=C.elevData().items.filter(i=>i.gl);return(Math.min(...i.map(x=>x.u0))+Math.max(...i.map(x=>x.u1)))/2}});await bild('ansicht-'+k.slice(2))}else console.log('  keine Ansicht',k,await p.$$eval('[data-pb]',o=>o.map(x=>x.dataset.pb).join(' ')))}
await p.evaluate(()=>{const C=CAD;C.secGet();C.M.secs[0].a=[12.3,-2];C.M.secs[0].b=[12.3,10];C.commit()});await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);
ok(await p.evaluate(()=>CAD.elevData().cuts.filter(c=>c.thin&&c.mat==='frame').length)>0,'Schnitt durch das Geländer');await p.evaluate(()=>{const C=CAD;const x=C.elevData().cuts.filter(c=>c.thin&&c.mat==='frame');C.pv.cx=x.length?x[0].u0+.6:0;C.pv.cy=3.3;C.pv.s=300;C.renderPlan()});await bild('schnitt');
await p.click('#pbtree >> text=3D-Ansicht');ok(await bis(()=>{let n=0;CAD.scene&&CAD.scene.traverse(m=>{if(/^gelaender_frame/.test(m.name||''))n++});return n>0}),'3D: Geländer gebaut');
await p.evaluate(()=>{const C=CAD;C.ctl.enableDamping=false;C.ctl.target.copy(C.T3(12.8,1.5,3));C.cam.position.copy(C.T3(18.5,-5,5.2));C.ctl.update()});await p.waitForTimeout(1200);await bild('3d');
// 8) Mengen
const mg=await p.evaluate(()=>{const o=[];for(const h of CAD.HOOKS.mengenRows)h((b,t,ort,m,e)=>{if(b==='272.2')o.push([t,ort,+m.toFixed(2),e])});return o});ok(mg.length===3&&mg.every(r=>r[3]==='m'&&r[2]>1),'Mengen BKP 272.2 in Metern: '+JSON.stringify(mg));
// 9) Befehl ohne Auswahl → Werkzeug mit Streckmetall
await p.click('[data-pb="l:OG"]');await p.keyboard.press('Escape');await p.keyboard.press('Escape');console.log('  '+await cmd('geländer streckmetall handlauf holz'));
ok(await p.evaluate(()=>CAD.tool==='gelaender'&&CAD.gelLast.art==='streck'&&CAD.gelLast.sp.hl==='holz'),'Befehl stellt das Werkzeug ein');
// 10) Bürotypen über BAUZENTRO (mod:buerostd, Attrappe der Brücke): Marc und Christian speichern gleichzeitig, beide Typen bleiben
if(await p.evaluate(()=>!!CAD.bueroStd)){const r=await p.evaluate(async()=>{const cl=o=>JSON.parse(JSON.stringify(o)),T=(id,name)=>({id,name,art:'streck',sp:{}}),w={geltypen:{version:1,wert:{gtm1:T('gtm1','Typ A')},von:'Marc'}};
 CAD.bauzentro={buero:{holen:async()=>({werte:cl(w)}),sichern:async(t,wert,basis)=>{const x=w[t]||{version:0};if(basis!==x.version){const e=new Error('x');e.status=409;e.aktuell=cl(x);throw e}w[t]={version:x.version+1,wert:cl(wert),von:'Christian'};return{version:x.version+1}}}};
 await CAD.bueroStd.holen();const a=CAD.gelUI.buero().map(t=>t.name);
 w.geltypen={version:2,wert:{gtm1:T('gtm1','Typ A'),gtm2:T('gtm2','Typ B')},von:'Marc'};const l=JSON.parse(localStorage.getItem('bzcad-geltypen'));l.gtc=T('gtc','Typ C');localStorage.setItem('bzcad-geltypen',JSON.stringify(l));await CAD.bueroStd.senden('geltypen');
 return{a,srv:Object.keys(w.geltypen.wert).sort(),hier:CAD.gelUI.buero().map(t=>t.name).sort()}});
 ok(r.a.includes('Typ A'),'Bürotyp von einem anderen PC steht zur Wahl');ok(['gtc','gtm1','gtm2'].every(k=>r.srv.includes(k))&&r.hier.length===r.srv.length,'gleichzeitig gespeichert: kein Typ geht verloren '+JSON.stringify(r))}
else console.log('  mod:buerostd noch nicht da, Abgleich nicht geprüft');
}catch(x){errs.push(String(x));await bild('fehler')}
console.log('errs',JSON.stringify(errs));await zu()})();
