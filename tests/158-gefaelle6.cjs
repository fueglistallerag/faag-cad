// Test 158 (mod:gefaelle6): Gefälle echt – Pfeil 1.5 % über 4 m → Kotendifferenz 0.06 m im Plan, im Modell, im Schnitt und im 3D;
// % und Koten antippen und eintippen; zweiter Ablauf → zwei Gefällefelder mit Grat. Fahrzeuge als Symbole, Parkfelder (VSS 40 291) mit Zählung,
// Einbauschrank aufziehen (Elemente à 60, Rest Beistoss/Tablar/halber Schrank, Rechtsklick umstellen, Module ziehen).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
p.setDefaultTimeout(60000);
const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t),W=ms=>p.waitForTimeout(ms);
const S=async w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const ctr=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sel);
const tippen=async(sel,txt)=>{const q=await ctr(sel);if(!q)return false;await p.mouse.click(q[0],q[1]);await W(250);
 const vis=await p.evaluate(()=>{const e=document.getElementById('inlEd');return !!e&&e.style.display!=='none'});if(!vis){await p.mouse.dblclick(q[0],q[1]);await W(250)}
 await p.keyboard.press('Control+A');await p.keyboard.type(txt);await p.keyboard.press('Enter');await W(400);return true};
const T=()=>'CAD.huelle.ana().terr[0]';
try{
await W(800);
/* ================= 1. Gefälle ================= */
await p.evaluate(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,10],[0,10]]);Wl('OG',[[0,4.5],[7,4.5],[7,0],[12,0],[12,10],[0,10]]);C.commit();C.select(null);C.setLevel('OG');C.renderPlan()});
await W(600);
// Ablauf bei x 5.5, Pfeil 4 m von x 1 nach x 5 (1.5 %)
await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0],en=C.t3.ent(t,true);en.da={art:'einlauf',p:[5.6,2]};en.pf={a:[1,2],b:[5,2]};C.commit();C.renderPlan()});
await W(400);
const m1=await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0],F=C.gef6.felder(t);return{n:F.length,g:F[0].g,za:C.gef6.zAb(t,[1,2]),zb:C.gef6.zAb(t,[5,2]),ok:t.ok,max:C.gef6.zMax(t)}});
ok(m1.n===1&&Math.abs(m1.g-1.5)<1e-9,'ein Gefällefeld mit 1.5 %');
ok(Math.abs((m1.za-m1.zb)-.06)<1e-6,'Modell: Pfeil 1.5 % über 4 m → Kotendifferenz '+(m1.za-m1.zb).toFixed(4)+' m');
ok(Math.abs(m1.max-(m1.ok-.07))<1e-6,'höchster Punkt der Abdichtung = OK Terrasse − 7 cm (Platten auf Stelzlager waagrecht) ('+m1.max.toFixed(3)+')');
await view(3.5,2.3,110);await W(300);
const kt=await p.evaluate(()=>[...document.querySelectorAll('#svg text[data-tx^="g6:"]')].map(e=>e.dataset.tx.split(':')[2]+'='+e.textContent));
console.log('  Plantexte',JSON.stringify(kt));
/* Christian 25.12.2026: Koten am Hochpunkt (Anfang) und beim Ablauf (Schluss) */const kA=await p.evaluate(()=>{const t=CAD.huelle.ana().terr[0];return CAD.kote(CAD.gef6.zAb(t,CAD.gef6.felder(t)[0].H))}),kB=await p.evaluate(()=>{const t=CAD.huelle.ana().terr[0];return CAD.kote(CAD.gef6.zAb(t,CAD.gef6.felder(t)[0].D))});
ok(kt.some(s=>/\.0\.a=/.test(s)&&s.endsWith(kA))&&kt.some(s=>/\.0\.b=/.test(s)&&s.endsWith(kB)),'Plan: Koten am Hochpunkt '+kA+' und beim Ablauf '+kB);
ok(kt.some(s=>/\.0\.g=(Abdichtung )?1\.5 %/.test(s)),'Plan: «1.5 %» am Pfeil, antippbar');
// Schnitt durch y 2
await p.evaluate(()=>{const M=CAD.M;M.secs=[{id:'A',a:[-1,2],b:[13,2]}];M.secA='A';CAD.commit()});
const sc=await p.evaluate(()=>{const C=CAD,v=C.viewMode;C.viewMode='schnitt';try{const D=C.elevData(),tp=D.cuts.filter(c=>c.g6&&c.poly);if(!tp.length)return null;
 const top=(tp.find(c=>c.mat==='andere')||tp[0]).poly,/* Platten auf Stelzlager: Belag waagrecht, geneigt ist die Abdichtung (25.12.2026) */zu=u=>{let b=null,bd=1e9;for(const q of top){const d=Math.abs(q[0]-u);if(d<bd){bd=d;b=q[1]}}return b};const O=D.E.O,uu=D.E.u,U=x=>(x-O[0])*uu[0];
 return{n:tp.length,za:zu(U(1)),zb:zu(U(5))}}finally{C.viewMode=v}});
ok(sc&&Math.abs((sc.za-sc.zb)-.06)<.002,'Schnitt: Abdichtung geneigt, Differenz über 4 m '+(sc?(sc.za-sc.zb).toFixed(4):'–')+' m ('+(sc&&sc.n)+' Schichten)');
await p.click('#pbtree >> text=Schnitt A');await W(900);
const sk=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-g6schnitt] text')].map(t=>t.textContent));
ok(sk.length>=2&&sk.some(t=>/Gefälle 1\.5 %/.test(t)),'Schnitt: Koten an der Oberfläche und «Gefälle 1.5 %» angeschrieben '+JSON.stringify(sk));
await p.screenshot({path:'/tmp/158-schnitt.png'});
// 3D: Belag geneigt
await p.click('#pbtree >> text=3D-Ansicht');await W(1800);
const d3=await p.evaluate(()=>{let zs=[];CAD.scene.traverse(o=>{if(o.isMesh&&o.name==='huelle_tile'){const a=o.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3)zs.push(a[i+1])}});return zs.length?{mn:Math.min(...zs),mx:Math.max(...zs)}:null});
ok(d3&&d3.mx-d3.mn<.045,'3D: Platten auf Stelzlager waagrecht, nur 4 cm Plattenstärke (Höhenunterschied '+(d3?(d3.mx-d3.mn).toFixed(3):'–')+' m)');
await p.screenshot({path:'/tmp/158-gefaelle-3d.png'});
await p.click('#pbtree >> text=Obergeschoss');await W(800);
await W(400);await view(3.5,2.3,110);await W(300);
// % antippen und 2 eintippen → Spitze bleibt, Anfang neu
await p.evaluate(()=>{const C=CAD,el=C.M.terrasse[0];C.select(el.id);C.renderPlan()});await W(300);
/* Christian 25.12.2026: Koten am Hochpunkt (a) und beim Ablauf (b) */
const HD=()=>p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0],f=C.gef6.felder(t)[0];return{g:f.g,za:C.gef6.zAb(t,f.H),zb:C.gef6.zAb(t,f.D),L:Math.abs((f.H[0]-f.D[0])*f.u[0]+(f.H[1]-f.D[1])*f.u[1]),txt:(document.querySelector('#svg text[data-t3pf]')||{}).textContent}});
const m1b=await HD(),zb0=m1b.zb;
ok(await tippen('#svg text[data-tx$=".0.g"]','2'),'Gefälle-Text im Plan angetippt');
const m2=await HD();
ok(Math.abs(m2.g-2)<1e-9&&Math.abs(m2.zb-zb0)<.006&&Math.abs(m2.za-m2.zb-.02*m2.L)<1e-3,'2 % eingetippt: Ablauf bleibt, Hochpunkt '+(.02*m2.L).toFixed(3)+' höher ('+m2.txt+')');
// Kote Hochpunkt eintippen → % wird berechnet
const neuA=await p.evaluate(([z,L])=>CAD.kote(z+.03*L),[m2.zb,m2.L]);
await tippen('#svg text[data-tx$=".0.a"]',neuA);
const m3=await HD();
ok(Math.abs(m3.g-3)<.15/* Kote auf cm gerundet */&&Math.abs(m3.zb-zb0)<.006,'Kote Hochpunkt '+neuA+' eingetippt: Gefälle neu '+m3.g.toFixed(2)+' %');
// Kote Ablauf eintippen → % bleibt, Fläche verschoben
const neuB=await p.evaluate(z=>CAD.kote(z-.02),zb0);
await tippen('#svg text[data-tx$=".0.b"]',neuB);
const m4=await HD();
ok(Math.abs(m4.g-m3.g)<1e-6&&Math.abs(m4.zb-(zb0-.02))<.006&&Math.abs((m4.za-m4.zb)-(m3.za-m3.zb))<1e-3,'Kote Ablauf '+neuB+' eingetippt: Gefälle bleibt, Fläche 2 cm tiefer');
// zurück auf 1.5 % und Rechtsklick › Ablauf hinzufügen bei x 0.6 → zwei Felder, Grat
await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0];const s=C.t3.ent(t,true).g6;delete s.z0;s.g0=1.5;C.commit()});
{const q=await S([.6,2.4]);await p.mouse.click(q[0],q[1],{button:'right'});await W(300)}
let mt=await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||'').replace(/\n/g,' | '));
if(!/Ablauf hinzuf/.test(mt)){const m=p.locator('#kxMenu .it',{hasText:'Mehr'});if(await m.count()){await m.first().click();await W(200);mt=await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||'').replace(/\n/g,' | '))}}
ok(/Ablauf hinzuf/.test(mt),'Rechtsklick auf die Fläche: «Ablauf hinzufügen» – '+mt.slice(0,140));
await p.locator('#kxMenu .it',{hasText:'Ablauf hinzuf'}).first().click();await W(500);
const m5=await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0],F=C.gef6.felder(t),L=C.gef6.linien(t,F);return{n:F.length,grat:L.grat.length,f2:C.gef6.feld(t,[.8,2],F),f1:C.gef6.feld(t,[5,2],F),
 zg:C.gef6.zAb(t,[.6,2.4]),z1:C.gef6.zAb(t,[5.6,2]),pl:!!document.querySelector('#svg [data-g6l="grat"]'),pf:document.querySelectorAll('#svg text[data-tx$=".1.g"]').length}});
ok(m5.n===2&&m5.f2===1&&m5.f1===0,'zweiter Ablauf: zwei Gefällefelder');
ok(m5.grat>3&&m5.pl,'Grat zwischen den Feldern berechnet und gezeichnet ('+m5.grat+' Stücke)');
ok(Math.abs(m5.zg-m5.z1)<1e-6&&m5.pf===1,'beide Abläufe gleich hoch, Gefälle Feld 2 angeschrieben');
await p.evaluate(()=>CAD.select(null));await W(300);await view(3.5,2.3,95);await W(300);
await p.screenshot({path:'/tmp/158-gefaelle.png'});

// Flachdach (Kies) über dem Geschoss: gleiches Werkzeug
const fk=await p.evaluate(()=>{const C=CAD;C.M.terrasse[0].belag='kies';C.commit();const t=C.huelle.ana().terr[0],F=C.gef6.felder(t);const v=C.viewMode;C.viewMode='schnitt';let n=0;try{n=C.elevData().cuts.filter(c=>c.g6).length}finally{C.viewMode=v}
 return{nm:C.zkName?C.zkName(t):'',n:F.length,dz:C.gef6.zAb(t,[4,2])-C.gef6.zAb(t,[5,2]),cuts:n}});
ok(fk.n===2&&fk.cuts>=3&&Math.abs(fk.dz-.015)<1e-4,'Flachdach Kies: gleiche Gefällefelder, 1.5 % (1 m → '+fk.dz.toFixed(4)+' m), Schnitt geneigt');
await p.evaluate(()=>{CAD.M.terrasse[0].belag='platten';CAD.commit()});
/* ================= 2. Fahrzeuge und Parkfelder ================= */
const klick=async q=>{const [x,y]=await S(q);await p.mouse.move(x-3,y-3);await p.mouse.move(x,y);await p.mouse.click(x,y);await W(120)};
const zieh=async(a,b)=>{const [x0,y0]=await S(a),[x1,y1]=await S(b);await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move((x0+x1)/2,(y0+y1)/2,{steps:4});await p.mouse.move(x1,y1,{steps:4});await p.mouse.up();await W(250)};
// Doppelgarage 6.50 × 6.00 (Achsen) im EG, Abstellraum 4.00 breit daneben
await p.evaluate(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.symb.length=0;if(M.store&&M.store.symb)M.store.symb.length=0;
 const Wl=(lv,P,ty)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:ty})};
 Wl('EG',[[0,0],[6.5,0],[6.5,6],[0,6]],'AW36');M.walls.push({id:'W77',lv:'EG',a:[6.5,0],b:[10.7,0],type:'AW36'},{id:'W78',lv:'EG',a:[10.7,0],b:[10.7,3],type:'AW36'},{id:'W79',lv:'EG',a:[10.7,3],b:[6.5,3],type:'AW36'});
 C.commit();C.select(null);C.setLevel('EG');C.renderPlan()});
await W(500);
const inn=await p.evaluate(()=>{const C=CAD,f=(id,k)=>{const w=CAD.M.walls.find(x=>x.id===id),I=C.info(w),n=I.ly.length;return[C.pt(I,0,I.d[0])[k],C.pt(I,0,I.d[n])[k]]};
 const W=CAD.M.walls.filter(w=>w.lv==='EG');const s=W.find(w=>w.a[1]===0&&w.b[1]===0&&w.b[0]===6.5),wst=W.find(w=>w.a[0]===0&&w.b[0]===0);
 return{y0:Math.max(...f(s.id,1)),x0:Math.max(...f(wst.id,0)),x1:Math.min(...f('W78',0)),y1:Math.min(...f('W79',1)),xa:Math.max(...f(W.find(w=>w.a[0]===6.5&&w.b[0]===6.5&&w.b[1]===6||w.b[0]===6.5&&w.a[0]===6.5&&w.a[1]===6).id,0))}});
console.log('  Innenkanten',JSON.stringify(inn));
await view(5,3,60);await W(200);
await p.keyboard.press('Escape');await p.keyboard.press('y');await W(250);
await p.click('#topt [data-zsym="pp"]');await W(200);
ok(await p.locator('#props [data-ppt]').count()===5,'Parkfeld: 5 Anordnungen zur Wahl (senkrecht, schräg 60°/45°, längs, Motorrad)');
// Reihe senkrecht an der Südwand ab der Westwand: 5.40 m → Zuschlag an der Wand, 2 Felder
await zieh([inn.x0+.05,inn.y0+.3],[inn.x0+5.45,inn.y0+.3]);
let pp=await p.evaluate(()=>CAD.M.symb.filter(s=>s.s==='pp').map(s=>({pt:s.pt,n:s.n,zl:s.zl,zr:s.zr,nr0:s.nr0,rot:s.rot,p:s.p,sz:CAD.SYMB.symSize(s)})));
console.log('  Parkfelder',JSON.stringify(pp));
ok(pp.length===1&&pp[0].pt==='senk'&&pp[0].n===2&&(pp[0].zl||pp[0].zr)&&Math.abs(pp[0].sz[0]-5.25)<.001,'Reihe gezogen: 2 Felder senkrecht 2.50×5.00, Feld an der Wand +0.25 m');
ok(await p.evaluate(()=>!CAD.M.symb.some(s=>/^fz_/.test(s.s))),'Parkfelder ohne Auto (kein Fahrzeug automatisch)');
// Motorrad im Abstellraum: Klick setzt 3 Felder
await p.click('#props [data-ppt="moto"]');await W(200);await p.fill('#props [data-ppn]','3');await p.press('#props [data-ppn]','Tab');await W(200);
await klick([8.5,1.5]);
const cnt=await p.evaluate(()=>CAD.parkfeld.count());
ok(cnt.pw===2&&cnt.mr===3,'Zählung für den Nachweis: '+cnt.pw+' PW, '+cnt.mr+' Motorrad (separat)');
ok(await p.evaluate(()=>[...document.querySelectorAll('#svg text')].some(t=>t.textContent==='M1')&&[...document.querySelectorAll('#svg text')].some(t=>t.textContent==='2')),'Felder nummeriert (1, 2 und M1 …)');
// zwei Autos in die Garage: Symbol «Personenwagen»
await p.click('#topt [data-zsym="fz_pw"]');await W(200);
await klick([1.6,3.2]);await klick([4.6,3.2]);
const fz=await p.evaluate(()=>CAD.M.symb.filter(s=>s.s==='fz_pw').map(s=>({id:s.id,rot:s.rot||0,sz:CAD.SYMB.symSize(s)})));
ok(fz.length===2&&Math.abs(fz[0].sz[0]-1.8)<1e-6&&Math.abs(fz[0].sz[1]-4.7)<1e-6,'zwei Personenwagen 1.80×4.70 frei gesetzt');
await p.keyboard.press('Escape');await p.keyboard.press('v');await W(150);
// Auto drehen (Knopf «Drehen 90°»; «Drehen» daneben startet das freie Drehen mit wählbarem Drehpunkt, Test 357) und Rechtsklick › An Wand ausrichten
await p.evaluate(id=>CAD.select(id),fz[0].id);await W(200);
await p.click('#fxbar [data-bfa="r9"]');await W(250);
let r1=await p.evaluate(id=>CAD.findAny(id).rot||0,fz[0].id);
ok(Math.abs(r1-90)<1e-6||Math.abs(r1-270)<1e-6,'Auto gedreht: '+r1+'°');
await p.evaluate(([id,r])=>{const e=CAD.findAny(id);e.rot=r;CAD.commit()},[fz[0].id,80]);await W(200);
{await p.evaluate(()=>{CAD.select(null);CAD.renderPlan()});await W(150);const q=await S([2.3,3.3]);await p.mouse.click(q[0],q[1],{button:'right'});await W(300)}
let mt2=await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||'').replace(/\n/g,' | '));
if(!/An Wand ausrichten/.test(mt2)){const m=p.locator('#kxMenu .it',{hasText:'Mehr'});if(await m.count()){await m.first().click();await W(200)}}
await p.locator('#kxMenu .it',{hasText:'An Wand ausrichten'}).first().click();await W(300);
if(await p.evaluate(()=>/Wand anklicken/.test(document.body.innerText))){await klick([0,4.5]);await W(300)}
r1=await p.evaluate(id=>CAD.findAny(id).rot||0,fz[0].id);
ok(Math.abs(r1%90)<1e-6,'Rechtsklick › An Wand ausrichten (Wand anklicken): '+r1+'°');
await p.evaluate(()=>CAD.select(null));await view(5,3,55);await W(300);
await p.screenshot({path:'/tmp/158-parkfelder.png'});

/* ================= 3. Einbauschrank ================= */
await p.evaluate(()=>{const C=CAD,M=C.M;M.symb.length=0;C.commit();C.renderPlan()});
await view(8.5,1.5,110);await W(200);
await p.keyboard.press('Escape');await p.keyboard.press('y');await W(250);
await p.click('#topt [data-zsym="schrank_e"]');await W(200);
// Abstellraum innen: Wand zu Wand an der Nordwand
const Lin=inn.x1-inn.xa;
await zieh([inn.xa+.1,inn.y1-.3],[inn.x1-.1,inn.y1-.3]);
let es=await p.evaluate(()=>{const e=CAD.M.symb.find(s=>s.s==='schrank_e');return e&&{w:e.w,ww:e.ww,seg:CAD.einbau6.seg(e).map(s=>s.k+(s.rt||'')+':'+(s.x1-s.x0).toFixed(3)),id:e.id,rot:e.rot,p:e.p}});
console.log('  Schrank',JSON.stringify(es),'innen',Lin.toFixed(4));const esId=es&&es.id;
const n60=Math.floor(Lin/.6+1e-6),rest=Lin-n60*.6,erw=rest<.1?'b':rest<.4?'t':'h';
ok(es&&es.ww&&Math.abs(es.w-Lin)<.002,'Wand zu Wand aufgezogen: Länge '+(es&&es.w.toFixed(3))+' = Innenmass');
ok(es&&es.seg.filter(s=>s[0]==='s').length===n60&&es.seg.some(s=>s.startsWith('r'+erw)),n60+' Elemente à 60 + Abschluss '+({b:'Beistoss',t:'Tablar',h:'halber Schrank'})[erw]+' '+Math.round(rest*100)+' cm');
// Rechtsklick › Abschluss umstellen auf Beistoss … halber Schrank
await p.keyboard.press('Escape');await p.keyboard.press('v');await W(150);
{const q=await S([inn.xa+.5,inn.y1-.3]);await p.mouse.click(q[0],q[1],{button:'right'});await W(300)}
let mt3=await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||'').replace(/\n/g,' | '));
if(!/Abschluss/.test(mt3)){const m=p.locator('#kxMenu .it',{hasText:'Mehr'});if(await m.count()){await m.first().click();await W(200);mt3=await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||'').replace(/\n/g,' | '))}}
ok(/Abschluss/.test(mt3),'Rechtsklick: «Abschluss …» – '+mt3.slice(0,120));
await p.locator('#kxMenu .it',{hasText:'Abschluss'}).first().click();await W(200);
const anders=erw==='h'?'Beistoss':'halber Schrank';
await p.locator('#kxMenu .it',{hasText:anders}).first().click();await W(300);
es=await p.evaluate(id=>{const e=CAD.findAny(id);return{rt:e.rt,seg:CAD.einbau6.seg(e).map(s=>s.k+(s.rt||''))}},esId);
ok(es.seg.some(s=>s===(erw==='h'?'rb':'rh')),'Abschluss umgestellt auf '+anders);
// Modul ziehen: letztes Element (Abschluss) an den Anfang
await p.evaluate(id=>{CAD.select(id);CAD.renderPlan()},esId);await W(200);
{const e=await p.evaluate(id=>{const e=CAD.findAny(id),S=CAD.einbau6.seg(e),X=CAD.SYMB.symXf(e),r=S[S.length-1];return{a:X([(r.x0+r.x1)/2,.3]),b:X([.1,.3])}},esId);{const q=await p.evaluate(a=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=CAD.W2S(a);return[r.left+s[0],r.top+s[1]]},e.a);await p.mouse.click(q[0],q[1]);await W(450)}/* mod:reihe Element zuerst anklicken */await zieh(e.a,e.b)}
es=await p.evaluate(id=>{const e=CAD.findAny(id);return{seq:e.seq,seg:CAD.einbau6.seg(e).map(s=>s.k)}},esId);
ok(es.seg[0]==='r','Abschluss nach vorne gezogen, die Elemente sind nachgerückt ('+es.seg.join('')+')');
// frei endend: ab der Westwand 2.00 m ziehen → 3 ganze Elemente (1.80 m)
await p.keyboard.press('Escape');await p.keyboard.press('y');await W(200);await p.click('#topt [data-zsym="schrank_e"]');await W(150);
await zieh([inn.xa+.1,inn.y0+.3],[inn.xa+2.0,inn.y0+.3]);
const fe=await p.evaluate(()=>{const e=CAD.M.symb.filter(s=>s.s==='schrank_e')[1];return e&&{w:e.w,ww:!!e.ww,seg:CAD.einbau6.seg(e).map(s=>s.k),box:CAD.SYMB.geoS(e).box}});
ok(fe&&!fe.ww&&Math.abs(fe.w-1.8)<1e-6&&fe.seg.join('')==='sss','frei endend: endet mit dem letzten ganzen Element (3 × 60 = 1.80 m)');
ok(fe&&Math.abs(Math.min(...fe.box.map(q=>q[0]))-inn.xa)<.003,'beginnt in der Raumecke');
await p.keyboard.press('Escape');await p.keyboard.press('v');await p.evaluate(()=>CAD.select(null));await W(200);
await p.screenshot({path:'/tmp/158-einbauschrank.png'});
}catch(e){console.log('FEHLER Ausnahme',e)}
console.log('errs',errs);await zu()})();
