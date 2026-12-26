// Test 384 (mod:wandmoebel, Christian 26.12.2026 «Garderobe sollte auch in der Breite angepasst werden»): gedrehter, erfundener Grundriss.
// Garderobe füllt die Nische, geht mit der Wand mit, Breite ziehen/eintippen (halbe cm), schiefe Seitenwand mit Blende, «Beheben», 3D
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)process.exitCode=1};const ev=(f,a)=>p.evaluate(f,a);
const nahe=(a,b,t=.0006)=>Math.abs(a-b)<t;
await ev(()=>{const C=CAD,a=-.21;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id,R=window.R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const P=[[0,0],[9,0],[9,6],[0,6]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();
 const T=C.info(Object.assign({},C.M.walls[0],{type:'IW15'})).T||.15;window.T=T;
 // Nische 1 rechtwinklig, licht 1.145; Nische 2 mit schiefer rechter Wand
 const w=(x0,x1)=>{C.addWall(lv,R([x0,0]),R([x1,1.8]),'IW15');return C.M.walls[C.M.walls.length-1].id};
 window.W1=w(2,2);window.W2=w(2+T+1.145,2+T+1.145);window.W3=w(5,5);/* Rückseite unten: lokales x läuft nach links, Griff «a» ist rechts */window.W4=w(6.4,6.55);C.commit();
 const c=R([4.3,1.6]);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=110;C.renderPlan()});
const S=async q=>{const box=await p.locator('#svg').boundingBox(),s=await ev(q=>CAD.W2S(R(q)),q);return[box.x+s[0],box.y+s[1]]};
const ruhe=()=>ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const zug=async(a,b,alt)=>{if(alt)await p.keyboard.down('Alt');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();if(alt)await p.keyboard.up('Alt');await ruhe()};
const setz=async(k,q)=>{await ev(k=>CAD.SYMB.pick(k),k);const s=await S(q);await p.mouse.move(s[0]+3,s[1]+3);await p.mouse.move(...s);const v=await ev(()=>CAD.SYMB.st.pl&&CAD.SYMB.st.pl.lab);await p.mouse.click(...s);await ruhe();await ev(()=>CAD.setTool('sel'));return{v,id:await ev(()=>CAD.M.symb[CAD.M.symb.length-1].id)}};
const el=id=>ev(id=>{const e=CAD.findAny(id),X=CAD.SYMB.symXf(e),[w,d]=CAD.SYMB.symSize(e);const a=CAD.reihe.wandEnde(e,'a'),b=CAD.reihe.wandEnde(e,'b');return{w,d,rot:e.rot,ein:!!e.ein,xa:e.xa,xb:e.xb,ls:a?-a.x:null,rs:b?b.x-w:null,ww:e.ww}},id);
const fehler=id=>ev(id=>{const o=[];for(const f of CAD.HOOKS.checks)for(const c of f()||[])if(c[2]===id&&/Wand/.test(c[1]))o.push(c[1]);return o},id);
const griff=async(k,q,alt)=>{const g=await p.locator(`#svg [data-nb="${k}"]`).boundingBox();await zug([g.x+g.width/2,g.y+g.height/2],await S(q),alt)};
const wahl=id=>ev(id=>{CAD.select(id);CAD.renderPlan()},id);

const mx=await ev(()=>2+T/2+1.145/2);
const g=await setz('garderobe',[mx,.45]);let e=await el(g.id);
chk(/114,5/.test(g.v||''),'Vorschau nennt die Nische: '+g.v);
chk(nahe(e.w,1.145)&&nahe(e.d,.4)&&e.ein&&nahe(e.ls,0)&&nahe(e.rs,0),'Garderobe füllt die Nische 1.145, Tiefe bleibt '+JSON.stringify(e));
chk(!(await fehler(g.id)).length,'keine Meldung');
await wahl(g.id);
const inp=p.locator('[data-zk="w"]:visible').first();chk(await inp.inputValue()==='114.5','Eigenschaften zeigen 114.5: '+await inp.inputValue());
chk(await p.locator('[data-wandmoebel]').count()===1,'Eigenschaften nennen die Einpassung');
chk((await p.locator('#svg [data-symmass="w"] text').textContent())==='114.5','Mass im Plan 114.5');
await p.screenshot({path:'/tmp/wm1.png'});

// rechte Wand 20 cm nach rechts: Garderobe geht mit
await ev(()=>{const w=CAD.findAny(W2),u=R([.2,0]);w.a=[w.a[0]+u[0],w.a[1]+u[1]];w.b=[w.b[0]+u[0],w.b[1]+u[1]];CAD.commit()});e=await el(g.id);
chk(nahe(e.w,1.345)&&nahe(e.ls,0)&&nahe(e.rs,0)&&e.ein,'Wand verschoben: Breite 1.345 '+JSON.stringify(e));

// Griff: rechte Seite auf gut 90 cm, links bleibt
await griff('a',[(await ev(()=>2+T/2))+.9,.4]);e=await el(g.id);
chk(e.w>.86&&e.w<.94&&nahe(e.w/.005,Math.round(e.w/.005),.01)&&nahe(e.rs,0)&&!e.ein,'Rand gezogen, Raster 0.5 cm, links fest '+JSON.stringify(e));
// bis nahe an die Wand: rastet ein
await griff('a',[(await ev(()=>2+T/2))+1.31,.4]);e=await el(g.id);
chk(nahe(e.w,1.345)&&e.ein,'an die Wand gezogen: rastet ein, Wand zu Wand '+JSON.stringify(e));
// eintippen: halbe cm, von Hand bleibt
await inp.fill('100.5');await inp.press('Enter');await ruhe();e=await el(g.id);chk(nahe(e.w,1.005)&&!e.ein,'100.5 eingetippt '+JSON.stringify(e));
await ev(()=>{const w=CAD.findAny(W2),u=R([.1,0]);w.a=[w.a[0]+u[0],w.a[1]+u[1]];w.b=[w.b[0]+u[0],w.b[1]+u[1]];CAD.commit()});e=await el(g.id);chk(nahe(e.w,1.005),'Handbreite bleibt beim Verschieben der Wand');
// Wand rückt in die Garderobe: Meldung mit «Beheben»
await ev(()=>{const w=CAD.findAny(W2),u=R([-.55,0]);w.a=[w.a[0]+u[0],w.a[1]+u[1]];w.b=[w.b[0]+u[0],w.b[1]+u[1]];CAD.commit()});let f=await fehler(g.id);e=await el(g.id);
chk(nahe(e.w,1.005)&&f.length===1&&/ragt/.test(f[0]),'ragt in die Wand, genau eine Meldung: '+f.join(' | '));
await ev(id=>{const c=['f',CAD.HOOKS.checks.flatMap(f=>f()||[]).find(c=>c[2]===id)[1],id],F=CAD.hgFix.filter(([r])=>r.test(c[1]));window.NF=F.length;F[0][2](c);CAD.commit()},g.id);e=await el(g.id);
chk(await ev(()=>NF)===1&&nahe(e.w,.895)&&e.ein&&!(await fehler(g.id)).length,'«Beheben» passt ein (0.895) und die Meldung ist weg '+JSON.stringify(e));
await p.keyboard.press('Control+z');await ruhe();chk(nahe((await el(g.id)).w,1.005),'Rückgängig holt die alte Breite');

// schiefe Seitenwand
const h=await setz('garderobe',[5.75,.45]);e=await el(h.id);
chk(e.ein&&nahe(e.ls,0)&&nahe(e.rs,0)&&e.xa&&e.xa.f>.02&&!e.xb,'schiefe Wand: rechtwinklig eingepasst, Blende rechts '+JSON.stringify(e));
await wahl(h.id);await p.screenshot({path:'/tmp/wm2.png'});
const box3=await ev(id=>{const e=CAD.findAny(id),K=CAD.wandmoebel.blende3(e,[{p:[[0,0],[1,0],[1,1]],z0:0,z1:2,c:1}]);return K.length},h.id);chk(box3===1,'Blende auch im 3D');

// aus der Nische gezogen: wieder Vorgabebreite; Einbauschrank füllt mit Abschluss
await ev(()=>{CAD.sel=null;CAD.M.symb=[];CAD.commit()});
const r=await setz('schrank_e',[5.75,.45]);e=await el(r.id);chk(e.ww&&nahe(e.ls,0)&&nahe(e.rs,0),'Einbauschrank beim Klick Wand zu Wand '+JSON.stringify(e));
await ev(()=>{CAD.sel=null;CAD.M.symb=[];CAD.commit()});
const q=await setz('garderobe',[5.75,.45]);await wahl(q.id);await zug(await S([5.5,.45]),await S([7.8,.45]));e=await el(q.id);chk(nahe(e.w,1.2)&&!e.ein,'aus der Nische gezogen: wieder 1.20 '+JSON.stringify(e));
await zug(await S([await ev(id=>{const e=CAD.findAny(id),a=.21;return e.p[0]*Math.cos(a)-e.p[1]*Math.sin(a)-.25},q.id),.45]),await S([5.5,.45]));e=await el(q.id);chk(e.ein&&nahe(e.ls,0)&&nahe(e.rs,0),'hineingezogen: füllt sie wieder '+JSON.stringify(e));
// breiter Raum: Vorgabebreite
const b=await setz('garderobe',[7.8,.45]);e=await el(b.id);chk(nahe(e.w,1.2)&&!e.ein,'an langer Wand 1.20');
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
