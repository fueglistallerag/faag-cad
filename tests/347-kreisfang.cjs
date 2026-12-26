// Fang an Kreis und Bogen als Konstruktionshilfe (Christian 26.12.2026): Schnittpunkt mit Wandkante, Linie, Referenzlinie, Kreis; Mittelpunkt; Quadranten.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
const ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)},W=t=>p.waitForTimeout(t);
await ev(()=>{const C=CAD;C.setModel(C.blank());const S=C.M.store,E=o=>({lv:'EG',...o});S.walls.push({id:'W1',lv:'EG',a:[0,0],b:[8,-1.6],type:'IW15'});
 S.zeich.push(E({id:'ZE1',t:'kreis',pts:[[2,1],[4.4,1]]}),E({id:'ZE2',t:'kreis',pts:[[5,2],[6.5,2]]}),E({id:'ZE3',t:'linie',pts:[[0,2.5],[8,2.5]]}),E({id:'ZE4',t:'bogen',pts:[[9,0],[10,1],[11,0]]}));
 C.M.refl=C.M.refl||[];C.M.refl.push({id:'RL1',lv:'EG',name:'x',a:[1,-4],b:[1,6]});C.commit();C.pv.cx=5;C.pv.cy=1;C.pv.s=110;C.renderPlan();C.setTool('wall')});
const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
// Sollpunkte: Kreis × obere Wandkante
const X=await ev(()=>{const w=CAD.findAny('W1'),I=CAD.info(w),o=[];for(const d of [I.d[0],I.d[I.d.length-1]]){const a=CAD.pt(I,0,d),r=[2-a[0],1-a[1]],t=r[0]*I.u[0]+r[1]*I.u[1],h=I.u[0]*r[1]-I.u[1]*r[0];o.push(CAD.pt(I,t+Math.sqrt(2.4*2.4-h*h),d))}return o});
const y=Math.sqrt(2.4*2.4-1.5*1.5),F=[['Kreis × Wandkante oben',X[0],'Schnittpunkt'],['Kreis × Wandkante unten',X[1],'Schnittpunkt'],['Kreis × Linie',[2+y,2.5],'Schnittpunkt'],['Kreis × Referenzlinie',[1,1+Math.sqrt(2.4*2.4-1)],'Schnittpunkt'],
 ['Mittelpunkt',[2,1],'Mittelpunkt'],['Quadrant',[2,3.4],'Quadrant'],['Bogen Mittelpunkt',[10,0],'Mittelpunkt'],['Bogen Scheitel',[10,1],'Quadrant']];
{const d=Math.hypot(3,1),a=(d*d+2.4*2.4-2.25)/(2*d),h=Math.sqrt(2.4*2.4-a*a),u=[3/d,1/d];F.push(['Kreis × Kreis',[2+u[0]*a+u[1]*h,1+u[1]*a-u[0]*h],'Schnittpunkt'])}
for(const [t,q,lab] of F){const s=await S(q);await p.mouse.move(s[0]+40,s[1]+30);await p.mouse.move(s[0]+3,s[1]+(t.includes('unten')?4:-3),{steps:3});await W(60);const r=await ev(()=>{const s=CAD.snapPoint(CAD.cursor,{ends:true,faces:false});return{p:s.p,lab:s.lab,svg:[...document.querySelectorAll('#svg text')].map(x=>x.textContent)}});
 ok(r.lab===lab&&Math.hypot(r.p[0]-q[0],r.p[1]-q[1])<1e-6,t+': '+r.lab+' '+r.p.map(v=>v.toFixed(4)));if(t.includes('oben')){ok(r.svg.includes('Schnittpunkt'),'   steht am Zeiger');await p.screenshot({path:'/tmp/t347.png'})}}
// kein Fang am Bogen, wo keiner ist
const g=await ev(()=>CAD.snapPoint([10,-1.01],{ends:true}).lab);ok(g!=='Quadrant'&&g!=='Kreis','unter dem Bogen kein Fang ('+g+')');
// Wand beginnt genau dort
const s=await S(X[0]);await ev(()=>{CAD.wtype='IW15';CAD.setTool('sel');CAD.setTool('wall')});await p.mouse.move(s[0]+4,s[1]-3,{steps:3});await p.mouse.click(s[0]+4,s[1]-3);const dp=await ev(()=>CAD.drawPts[0]);ok(dp&&Math.hypot(dp[0]-X[0][0],dp[1]-X[0][1])<1e-6,'Klick setzt den Wandanfang genau auf den Schnittpunkt');
const ms=await ev(()=>{for(let i=0;i<60;i++)CAD.M.store.zeich.push({id:'ZX'+i,lv:'EG',t:'kreis',pts:[[i*.1,2],[i*.1+1,2]]});CAD.commit();const t=performance.now();for(let i=0;i<200;i++)CAD.snapPoint([3+i*.001,1],{ends:true});return(performance.now()-t)/200});ok(ms<4,'Fang mit 60 Kreisen '+ms.toFixed(2)+' ms');
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
