// mod:bad3 – Vorwand im Bad, Apparate an der Wandflucht, Küche Module ziehen/Hochschrank, Masskette quer, Winkelfang Linie (Christian 21.12.2026)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const S=async w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const menu=async re=>{const b=await p.evaluate(src=>{const re=new RegExp(src);const b=[...document.querySelectorAll('#kxMenu button,#kxMenu [data-kx]')].find(x=>re.test(x.textContent));if(!b)return null;const r=b.getBoundingClientRect();return[r.left+10,r.top+r.height/2]},re.source);if(b){await p.mouse.click(b[0],b[1]);await p.waitForTimeout(300)}return !!b};
// Bad mit schräger Wand (wie vorwand.png): WC, Lavabo leicht verdreht, Dusche
await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;
 const P=[[0,0],[5,-1],[5.6,3],[0,3]];for(let i=0;i<4;i++){C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit()}
 const f=C.SYMB,add=(s,q,dr)=>{const pl=f.symPlace(q,{s,rot:0});C.M.symb.push({id:C.nid('ZS'),lv,s,p:pl.p,rot:pl.rot+(dr||0)})};
 add('wc',[1.8,-0.1],4);add('lavabo',[3.2,-0.4],-5);add('dusche',[0.6,0.2],0);
 C.M.symb.push({id:'ZSK1',lv,s:'kueche',p:[2.6,2.5],rot:0,w:3.6,mods:['s','g','u','h','h','k']});
 C.commit();C.scale=50;C.pv.cx=2.6;C.pv.cy=1;C.pv.s=150;C.renderPlan()});
await p.waitForTimeout(300);
// 2. Apparate an der Wandflucht (beim Speichern ausgerichtet)
{const r=await p.evaluate(()=>{const C=CAD,I=C.info(C.M.walls[0]),wa=((Math.atan2(I.u[1],I.u[0])*180/Math.PI)+360)%360;return{wa,rots:C.M.symb.filter(s=>s.s!=='kueche').map(s=>s.rot)}});
 const par=x=>{const d=((x-r.wa)%90+90)%90;return Math.min(d,90-d)<.02};
 chk(r.rots.every(par),'WC/Lavabo parallel zur schrägen Wand ('+r.rots.map(v=>v.toFixed(2)).join(', ')+' / Wand '+r.wa.toFixed(2)+'°)')}
// 1. Vorwand: Rechtsklick auf die Wand
{const q=await S([2.5,-0.5]);await p.mouse.click(q[0],q[1],{button:'right'});await p.waitForTimeout(300);
 chk(await menu(/Vorwand anstellen/),'Rechtsklick auf die Wand › «Vorwand anstellen»')}
const A0=await p.evaluate(()=>Math.abs(CAD.polyArea(CAD.M.rooms[0].vwBase||CAD.M.rooms[0].poly)));
let r1=await p.evaluate(()=>{const C=CAD,v=C.M.walls.find(w=>w.vw);if(!v)return null;const I=C.info(v);
 return{type:v.type,d:v.vw.d,L:I.L,sel:C.sel===v.id,att:C.M.symb.filter(s=>s.vw===v.id).map(s=>s.s),A:Math.abs(C.polyArea(C.M.rooms[0].poly)),wc:C.M.symb.find(s=>s.s==='wc').p,ein:C.raumname&&C.raumname.einTiefe?C.raumname.einTiefe(C.M.symb.find(s=>s.s==='wc')):null}});
chk(r1&&r1.type==='VW150'&&Math.abs(r1.d-.15)<1e-6,'Vorwand Gipsständer 15 cm ('+(r1&&r1.type)+')');
chk(r1&&r1.att.length===3,'WC, Lavabo und Dusche hängen an der Vorwand ('+(r1&&r1.att)+')');
chk(r1&&r1.L>3&&r1.L<3.9,'Vorwand über die Länge der Apparate, links bis in die Ecke ('+(r1&&r1.L.toFixed(2))+' m)');
chk(r1&&r1.ein>.1,'WC-Spülkasten steckt in der Vorwand (gestrichelt, '+(r1&&r1.ein)+')');
chk(r1&&A0-r1.A>.4&&A0-r1.A<.6,'Raumfläche nachgeführt ('+A0.toFixed(2)+' → '+(r1&&r1.A.toFixed(2))+' m²)');
await p.screenshot({path:'/tmp/146-vorwand15.png'});
// Tiefe im Plan antippen und eintippen
{const t=await p.evaluate(()=>{const e=document.querySelector('#svg [data-tx^="vw:"]');if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});
 chk(!!t,'Tiefe als Zahl an der Vorwand');if(t){await p.mouse.click(t[0],t[1]);await p.waitForTimeout(200);await p.keyboard.press('Control+A');await p.keyboard.type('25');await p.keyboard.press('Enter');await p.waitForTimeout(400)}}
let r2=await p.evaluate(()=>{const C=CAD,v=C.M.walls.find(w=>w.vw);return{d:v.vw.d,type:v.type,A:Math.abs(C.polyArea(C.M.rooms[0].poly)),wc:C.M.symb.find(s=>s.s==='wc').p}});
const mv=Math.hypot(r2.wc[0]-r1.wc[0],r2.wc[1]-r1.wc[1]);
chk(Math.abs(r2.d-.25)<1e-6&&r2.type==='VW250','Tiefe 25 cm eingetippt ('+r2.type+')');
chk(Math.abs(mv-.10)<.005,'WC ist 10 cm mitgerückt ('+mv.toFixed(3)+')');
chk(r1.A-r2.A>.25,'Raumfläche kleiner ('+r2.A.toFixed(2)+' m²)');
await p.keyboard.press('Control+z');await p.waitForTimeout(300);
chk(await p.evaluate(()=>CAD.M.walls.find(w=>w.vw).vw.d===.15),'Ctrl+Z: wieder 15 cm');
// Bild 1:50 / 1:100
await p.evaluate(()=>{CAD.select(null);CAD.scale=50;CAD.pv.cx=2.2;CAD.pv.cy=0.2;CAD.pv.s=260;CAD.renderPlan()});await p.waitForTimeout(300);await p.screenshot({path:'/tmp/146-bad-50.png'});
await p.evaluate(()=>{CAD.scale=100;CAD.pv.s=150;CAD.renderPlan()});await p.waitForTimeout(300);await p.screenshot({path:'/tmp/146-bad-100.png'});
// Drehpfeil: Klick +90° behält die Wandflucht
await p.evaluate(()=>{CAD.scale=50;CAD.pv.cx=2.2;CAD.pv.cy=0.6;CAD.pv.s=200;CAD.renderPlan()});await p.waitForTimeout(200);
{const lid=await p.evaluate(()=>CAD.M.symb.find(s=>s.s==='lavabo').id);await p.evaluate(id=>CAD.select(id),lid);await p.waitForTimeout(200);
 const r0=await p.evaluate(id=>CAD.findAny(id).rot,lid);
 const g=await p.evaluate(()=>{const e=document.querySelector('#svg [data-zg="rot"] circle');if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});
 if(g){await p.mouse.click(g[0],g[1]);await p.waitForTimeout(300)}
 const r=await p.evaluate(id=>CAD.findAny(id).rot,lid);chk(g&&Math.abs(((r-r0)%360+360)%360-90)<.02,'Drehpfeil-Klick: +90° genau ('+r0+' → '+r+')');
 await p.keyboard.press('Control+z');await p.waitForTimeout(200)}
// 3. Küche: Hochschrank sichtbar, Modul ziehen
await p.evaluate(()=>{CAD.select(null);CAD.pv.cx=2.6;CAD.pv.cy=2.4;CAD.pv.s=200;CAD.renderPlan()});await p.waitForTimeout(200);
{const r=await p.evaluate(()=>{const C=CAD,e=C.findAny('ZSK1'),o=C.SYMB.SYM.kueche.draw(3.6,.6,e);return{diag:o.filter(q=>q[0]==='l'&&q[1].length===2&&Math.abs(q[1][0][1]-q[1][1][1])>.5&&Math.abs(q[1][0][0]-q[1][1][0])>.5).length,gs:o.some(q=>q[0]==='t'&&q[3]==='GS'),svg:document.querySelectorAll('#svg g[data-sym="kueche"] *').length}});
 chk(r.diag===4&&r.gs,'Küche zeigt die Module: 2 Hochschränke mit Kreuz, GS ('+JSON.stringify(r)+')')}
await p.screenshot({path:'/tmp/146-kueche.png'});
{const c=await S([2.6,2.5]);await p.mouse.click(c[0],c[1]);await p.waitForTimeout(200);
 chk(await p.evaluate(()=>CAD.sel==='ZSK1'),'Küche angeklickt');
 // Modul 1 (Spüle, x 0.8–1.4) an Stelle 4 ziehen
 const a=await p.evaluate(()=>{const X=CAD.SYMB.symXf(CAD.findAny('ZSK1'));return [X([.3,.3]),X([2.1,.3])]});
 const A=await S(a[0]),B=await S(a[1]);await p.mouse.click(A[0],A[1]);await p.waitForTimeout(450);/* mod:reihe Modul zuerst anklicken, sonst verschiebt Ziehen die ganze Küche */await p.mouse.move(A[0],A[1]);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(A[0]+(B[0]-A[0])*i/8,A[1]+(B[1]-A[1])*i/8);await p.waitForTimeout(30)}
 await p.screenshot({path:'/tmp/146-kueche-ziehen.png'});await p.mouse.up();await p.waitForTimeout(300);
 const r=await p.evaluate(()=>({mods:CAD.findAny('ZSK1').mods,p:CAD.findAny('ZSK1').p}));
 chk(JSON.stringify(r.mods)==='["g","u","h","s","h","k"]','Spüle an Stelle 4 gezogen, die anderen sind nachgerückt ('+r.mods+')');
 chk(Math.abs(r.p[0]-2.6)<1e-6&&Math.abs(r.p[1]-2.5)<1e-6,'Küche selbst bleibt stehen')}
// 4. Masskette quer (Befehl)
await p.evaluate(()=>{const C=CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;const P=[[0,0],[9,0],[11,8],[0,8]];for(let i=0;i<4;i++){C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit()}C.addWall(lv,[5,0],[7,8],'IW15');C.commit();C.addWall(lv,[0,5],[11,5],'IW15');C.commit();C.scale=100;C.allesZeigen&&C.allesZeigen();C.renderPlan()});
await p.click('#cmd');await p.keyboard.type('masskette quer');await p.keyboard.press('Enter');await p.waitForTimeout(400);
{const r=await p.evaluate(()=>CAD.M.dims.filter(d=>d.quer).map(d=>d.pts.length));chk(r.length===1&&r[0]>=5,'Befehl «masskette quer»: Kette rechtwinklig zur schrägen Wand mit Innenwand ('+r+' Punkte)')}
await p.screenshot({path:'/tmp/146-quer.png'});
// von Hand: zwei Punkte quer durchs Gebäude → alle Wände dazwischen
{const r=await p.evaluate(()=>{const C=CAD,d={id:C.nid('D'),lv:C.M.cur,pts:[[-.35,2.5],[10.2,2.5]],dir:[1,0],base:[0,-2]};C.M.dims.push(d);for(const f of C.HOOKS.dimSet)f(d);C.commit();return d.pts.length});chk(r>=6,'Masskette von Hand quer: Wandkanten dazwischen ('+r+' Punkte)')}
// 5. Linie: Winkelfang ∥ an der schrägen Wand
{await p.evaluate(()=>{CAD.setTool('zeichnen');CAD.renderPlan()});await p.waitForTimeout(200);
 const a=await S([2.5,6.5]),b=await S([2.5+1.2*Math.cos(Math.atan2(8,2))+.02,6.5+1.2*Math.sin(Math.atan2(8,2))]);
 await p.mouse.click(a[0],a[1]);await p.waitForTimeout(100);await p.mouse.move(b[0],b[1]);await p.waitForTimeout(200);
 const f=await p.evaluate(()=>!!document.querySelector('#svg [data-bad3f2]'));chk(f,'Linie zeichnen: ∥ zur schrägen Wand rastet ein');
 await p.keyboard.press('Escape');await p.keyboard.press('Escape')}
console.log('errs',errs);if(!ok)process.exitCode=1;await zu()})();
