// mod:waende2 – Wand verschieben: Fenster anderer Wände bleiben, Ecke wird nicht mitgezogen, Öffnung bleibt in der Wand, 1:100 ohne überstehende Linien
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
p.on('pageerror',e=>console.log('STACK',e.stack));const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>window.CAD.W2S([x,y]),[x,y]);const bx=await p.locator('#svg').boundingBox();return [bx.x+q[0],bx.y+q[1]]};// Seitenleiste geht beim Anklicken auf: Rahmen jedes Mal neu lesen
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const ziehen=async(a,c,alt)=>{await p.mouse.move(...await S(...a));if(alt)await p.keyboard.down('Alt');await p.mouse.down();
 for(let i=1;i<=8;i++){const q=[a[0]+(c[0]-a[0])*i/8,a[1]+(c[1]-a[1])*i/8];await p.mouse.move(...await S(...q))}await p.mouse.up();if(alt)await p.keyboard.up('Alt');await p.waitForTimeout(150)};
const ans=()=>p.evaluate(()=>document.querySelector('#ans').textContent);

// 1) Innenwand verschieben: Fenster in der Aussenwand bleibt, Warnung kommt
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);
 C.addWall('EG',[0,0],[8,0],'AW36');C.addWall('EG',[8,0],[8,6],'AW36');C.addWall('EG',[8,6],[0,6],'AW36');C.addWall('EG',[0,6],[0,0],'AW36');
 C.addWall('EG',[4,0],[4,6],'IW15');C.joints();const w=C.M.walls[0];C.placeOpening(w,'fenster','F120',5.2);C.commit();C.setScale(50)});
await view(4,3,80);await p.keyboard.press('Escape');
const t0=await p.evaluate(()=>window.CAD.M.open[0].t);
await ziehen([4,1.6],[4.45,1.6]);
let r=await p.evaluate(()=>{const C=window.CAD;const iw=C.M.walls[4];return{t:C.M.open[0].t,a:iw.a,b:iw.b,w0:C.M.walls[0].a,w3:C.M.walls[3].a,chk:(C.checks(),C.CHK||[]).map(c=>c[0]+':'+c[1])}});
ok(Math.abs(r.t-t0)<1e-6,'Fenster in der Aussenwand bleibt stehen ('+r.t.toFixed(2)+')');
ok(Math.abs(r.a[0]-4.45)<0.011&&Math.abs(r.a[1])<1e-6&&Math.abs(r.b[1]-6)<1e-6,'Innenwand verschoben, T-Stösse bleiben '+JSON.stringify(r.a));
let m=await ans();ok(/Achtung/.test(m)&&/Leibung|trifft/.test(m),'Meldung nach dem Verschieben: '+m.slice(0,140));
ok(r.chk.some(c=>/^w:Anschluss .*Leibung/.test(c)),'Prüfung meldet knappen Anschluss: '+r.chk.filter(c=>/Anschluss/.test(c)).join(' | '));
await p.screenshot({path:'/tmp/cadtest-41a.png'});
// weiter in die Öffnung → Fehler «Wand stösst in»
await ziehen([4.45,1.6],[4.8,1.6]);
r=await p.evaluate(()=>{const C=window.CAD;return{t:C.M.open[0].t,chk:(C.checks(),C.CHK||[]).map(c=>c[0]+':'+c[1])}});
ok(Math.abs(r.t-t0)<1e-6&&r.chk.some(c=>/^f:Wand stösst in/.test(c)),'Wand in der Öffnung: Fenster bleibt, Fehler in der Prüfung');
// Alt: wie früher alles mitziehen
await p.evaluate(()=>{const C=window.CAD;C.M.walls[4].a=[4,0];C.M.walls[4].b=[4,6];C.commit()});
await ziehen([4,1.6],[4.3,1.6],true);
r=await p.evaluate(()=>window.CAD.M.open[0].t);ok(Math.abs(r-(t0+0.3))<0.011,'mit Alt wandert das Fenster mit ('+r.toFixed(2)+')');

// 2) Innenwand an einer Ecke (Aussenwand mit Knick): Ecke bleibt, Wand gleitet entlang
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);
 C.addWall('EG',[0,0],[8,0],'AW36');C.addWall('EG',[8,0],[8,7],'AW36');C.addWall('EG',[8,7],[3.5,7],'AW36');C.addWall('EG',[3.5,7],[3,6],'AW36');C.addWall('EG',[3,6],[0,6],'AW36');C.addWall('EG',[0,6],[0,0],'AW36');
 C.addWall('EG',[3,0],[3,6],'IW15');C.commit()});
await view(4,3.5,75);await p.keyboard.press('Escape');
const ecke0=await p.evaluate(()=>JSON.stringify(window.CAD.M.walls.slice(0,6).map(w=>[w.a,w.b])));
await ziehen([3,2.5],[3.25,2.5]);
r=await p.evaluate(()=>{const C=window.CAD,w=C.M.walls[6],D=C.M.walls[3];const I=C.infC.get(D.id);const rel=[w.b[0]-D.a[0],w.b[1]-D.a[1]];return{e:JSON.stringify(C.M.walls.slice(0,6).map(w=>[w.a,w.b])),a:w.a,b:w.b,off:Math.abs(I.u[0]*rel[1]-I.u[1]*rel[0])}});
ok(r.e===ecke0,'Aussenwand-Ecke wird nicht mitgezogen');
ok(Math.abs(r.a[0]-3.25)<0.011&&Math.abs(r.b[0]-3.25)<0.011&&r.off<0.01&&r.b[1]>6.4,'Innenwand gleitet der schrägen Aussenwand entlang '+JSON.stringify(r.b.map(v=>+v.toFixed(3))));
await p.screenshot({path:'/tmp/cadtest-41b.png'});
await ziehen([3.25,2.5],[2.8,2.5]);
r=await p.evaluate(()=>{const C=window.CAD,w=C.M.walls[6];return{e:JSON.stringify(C.M.walls.slice(0,6).map(w=>[w.a,w.b])),b:w.b}});
ok(r.e===ecke0&&Math.abs(r.b[0]-2.8)<0.011&&Math.abs(r.b[1]-6)<1e-6,'nach links: gleitet der geraden Aussenwand entlang '+JSON.stringify(r.b));
// Aussenwand verschieben zieht die Nachbarecke weiterhin mit
await ziehen([6,0],[6,-0.4]);
r=await p.evaluate(()=>{const C=window.CAD;return[C.M.walls[0].a,C.M.walls[1].a,C.M.walls[5].b]});
ok(Math.abs(r[0][1]+0.4)<0.011&&Math.abs(r[1][1]+0.4)<0.011&&Math.abs(r[2][1]+0.4)<0.011,'Aussenwand: Ecken wandern wie bisher mit');

// 3) Hebeschiebetür statt Fenster in kurzer Wand: bleibt in der Wand
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);
 C.addWall('EG',[0,0],[0,2.5],'AW36');C.addWall('EG',[0,2.5],[-1,2.5],'AW36');C.addWall('EG',[-1,0],[0,0],'AW36');C.joints();C.placeOpening(C.M.walls[0],'fenster','F120',1.25);C.commit()});
await view(0,1.25,120);await p.keyboard.press('Escape');
const fid=await p.evaluate(()=>window.CAD.M.open[0].id);
await p.mouse.click(...await S(0,0.9));await p.waitForTimeout(150);
ok(await p.evaluate(id=>window.CAD.sel===id,fid),'Fenster mit Klick gewählt');
await p.selectOption('#props select[data-k="tpl"]','HS300');await p.waitForTimeout(200);
r=await p.evaluate(()=>{const C=window.CAD,o=C.M.open[0],w=C.M.walls[0];C.joints();const [lo,hi]=C.clear(w);return{w:o.w,t:o.t,lo,hi,tpl:o.tpl,ans:document.querySelector('#ans').textContent,chk:(C.checks(),C.CHK||[]).filter(c=>/ragt|stösst/.test(c[1])).length}});
ok(r.tpl==='HS300'&&r.w<3&&r.t-r.w/2>=r.lo-1e-6&&r.t+r.w/2<=r.hi+1e-6&&r.chk===0,'Hebeschiebetür bleibt in der Wand: '+Math.round(r.w*100)+' cm zwischen '+r.lo.toFixed(2)+'–'+r.hi.toFixed(2));
ok(/begrenzt/.test(r.ans),'Meldung: '+r.ans.slice(0,120));
await p.screenshot({path:'/tmp/cadtest-41c.png'});
// Breite eintippen: zu breit → begrenzt statt abgewiesen
await p.fill('#props input[data-k="w"]','400');await p.press('#props input[data-k="w"]','Enter');await p.waitForTimeout(200);
r=await p.evaluate(()=>{const C=window.CAD,o=C.M.open[0],[lo,hi]=C.clear(C.M.walls[0]);return o.t-o.w/2>=lo-1e-6&&o.t+o.w/2<=hi+1e-6&&o.w>1.5});
ok(r,'Breite 400 cm getippt: bleibt in der Wand');
// kaputte Öffnung beim Laden korrigiert
r=await p.evaluate(()=>{const C=window.CAD;const o=C.M.open[0];o.w=3;o.t=1.6;C.commit();return true});
await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels);await p.waitForTimeout(800);
r=await p.evaluate(()=>{const C=window.CAD;C.joints();const o=C.M.open[0];if(!o)return'keine';if(o.w>2.9)return 'Breite '+o.w;const [lo,hi]=C.clear(C.M.walls.find(w=>w.id===o.wall));return o.t-o.w/2>=lo-1e-6&&o.t+o.w/2<=hi+1e-6});
ok(r===true,'beim Laden in die Wand gesetzt ('+r+')');

// 4) 1:100: keine Linie läuft über Ecken und Überlappungen hinaus
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);
 C.addWall('EG',[0,0],[6,0],'AW36');C.addWall('EG',[6,0],[6,4],'AW36');C.addWall('EG',[6,4],[0,4],'AW36');C.addWall('EG',[0,4],[0,0],'AW36');
 C.addWall('EG',[3,0],[3,4],'IW15');C.addWall('EG',[1,2],[4.5,2],'IW15');C.addWall('EG',[2,2],[5.5,2],'IW15');C.commit();C.setScale(100)});
await p.click('text=1:100').catch(()=>{});await view(3,2,140);await p.keyboard.press('Escape');
r=await p.evaluate(()=>{const C=window.CAD;C.joints();const sv=document.querySelector('#svg');const ls=[...sv.querySelectorAll('line[stroke-linecap="butt"]')];
 // Polygone der Wände (Bildschirm) – kein Linienende darf tief in einer Wandfläche stecken
 const ps=[];C.M.walls.forEach(w=>C.wallPieces(w,(i,q)=>ps.push(q.map(C.W2S)),{lap:true}));
 const inP=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
 const dS=(p,a,b)=>{const v=[b[0]-a[0],b[1]-a[1]],l2=v[0]*v[0]+v[1]*v[1]||1e-9,t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/l2));return Math.hypot(p[0]-a[0]-v[0]*t,p[1]-a[1]-v[1]*t)};
 const deep=p=>ps.some(P=>inP(p,P)&&P.every((q,i)=>dS(p,P[(i+P.length-1)%P.length],q)>1));
 let bad=0;for(const l of ls){const a=[+l.getAttribute('x1'),+l.getAttribute('y1')],b=[+l.getAttribute('x2'),+l.getAttribute('y2')],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<2)continue;const u=[(b[0]-a[0])/L,(b[1]-a[1])/L];
  for(const [P,s] of [[a,1],[b,-1]]){const q=[P[0]+u[0]*s*1.5,P[1]+u[1]*s*1.5];if(deep(q))bad++}
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(deep(mid))bad++}
 return{n:ls.length,sq:sv.querySelectorAll('g[stroke-linecap="square"] > line:not([stroke-linecap])').length,bad}});
ok(r.n>10&&r.bad===0,'1:100: '+r.n+' Umrisslinien, keine steckt in einer Wandfläche ('+r.bad+')');
await p.screenshot({path:'/tmp/cadtest-41d.png'});
await view(0,0,900);await p.screenshot({path:'/tmp/cadtest-41e.png'});
await view(3,2,700);await p.screenshot({path:'/tmp/cadtest-41f.png'});
console.log('errs',errs);await zu()})();
