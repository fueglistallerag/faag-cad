// Test 297 (mod:stempelluecke, Christian 25.12.2026 Probeausdruck 1:50): volle Garage, der Raumstempel findet keinen freien Platz.
// Die Autolinien unter dem Stempel sind unterbrochen (Zuschnitt mit Loch), keine weisse Fläche, Wände bleiben ganz.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
try{
await ev(()=>{const C=CAD,M=C.M,St=M.store||M;for(const k of ['walls','rooms','open','stairs','symb'])if(St[k])St[k].length=0;C.setLevel('EG');
 const P=[[0,0],[5.6,0],[5.6,5.6],[0,5.6]];for(let i=0;i<4;i++)St.walls.push({id:C.nid('W'),lv:'EG',a:P[i],b:P[(i+1)%4],type:'AW36'});C.commit();C.select(null);C.setScale(50);
 C.pv.cx=2.8;C.pv.cy=2.8;C.pv.s=110;C.renderPlan()});
await W(500);await p.click('[data-t="symbol"]');await W(200);
const setze=async(k,q)=>{await p.click(`#topt [data-zsym="${k}"]`);await W(120);const s=await S(q);await p.mouse.move(s[0]-12,s[1]-6);await p.keyboard.down('Alt');await p.mouse.move(...s,{steps:3});await p.mouse.click(...s);await p.keyboard.up('Alt');await W(250)};
await setze('fz_vw_tiguan',[1.2,2.8]);await setze('fz_mb_glc',[2.8,2.8]);await setze('fz_skoda_kodiaq',[4.4,2.8]);
await p.keyboard.press('Escape');await W(200);await ev(()=>{CAD.setTool&&CAD.setTool('sel');CAD.select(null);CAD.renderPlan()});await W(600);
const r=await ev(()=>{const C=CAD,svg=C.svg,room=C.M.rooms.find(r=>C.inPoly([2.8,2.8],r.poly));if(!room)return{fehl:'kein Raum'};
 const nm=svg.querySelector(`[data-tx="r:${room.id}:name"]`);if(!nm)return{fehl:'kein Stempel'};const g=nm.closest('g[pointer-events="none"]')||nm,b=g.getBoundingClientRect();
 const W=[...svg.querySelectorAll('[data-stluecke]')];const autos=[...svg.querySelectorAll('[data-id]')].filter(e=>C.kindOf(e.getAttribute('data-id'))==='symb');
 const ueber=autos.filter(e=>{const q=e.getBoundingClientRect();return q.left<b.right&&q.right>b.left&&q.top<b.bottom&&q.bottom>b.top}).length;
 // Mitte des Stempels liegt im Loch des Zuschnitts
 let imLoch=W.length>0;for(const w of W){const q0=w.getBoundingClientRect();if(!(q0.left<b.right&&q0.right>b.left&&q0.top<b.bottom&&q0.bottom>b.top))continue;const pa=w.querySelector('clipPath path');const m=w.getScreenCTM().inverse(),q=new DOMPoint((b.left+b.right)/2,(b.top+b.bottom)/2).matrixTransform(m);
  const sp=document.createElementNS('http://www.w3.org/2000/svg','svg');document.body.appendChild(sp);const c=pa.cloneNode();c.setAttribute('fill-rule','evenodd');sp.appendChild(c);const pt=sp.createSVGPoint();pt.x=q.x;pt.y=q.y;if(c.isPointInFill(pt))imLoch=false;sp.remove()}
 const weiss=[...svg.querySelectorAll('[data-stluecke] rect[fill="#fff"],[data-stluecke] rect[fill="white"]')].length;
 return{name:room.name,ueber,luecken:W.length,imLoch,weiss,waende:svg.querySelectorAll('[data-stluecke] [data-id^="W"]').length}});
console.log('  ',JSON.stringify(r));
ok(!r.fehl,'Garage mit Stempel');ok(r.ueber>0,'Stempel liegt über einem Auto (kein freier Platz)');ok(r.luecken>0,'Autolinien unter dem Stempel unterbrochen');
ok(r.imLoch,'Stempelmitte liegt im Loch des Zuschnitts');ok(r.waende===0,'Wände nicht zugeschnitten');
if(process.env.BILD)await p.screenshot({path:process.env.BILD+'/297.png'});
// Bauteiltext im Schnitt über einer Linie rückt an eine freie Stelle, Hinweislinie geht mit (mod:masszahl aufbauten)
const au=await ev(()=>{const NS='http://www.w3.org/2000/svg',sv=document.createElementNS(NS,'svg');sv.setAttribute('width','600');sv.setAttribute('height','400');sv.style.cssText='position:fixed;left:0;top:0;width:600px;height:400px';document.body.appendChild(sv);
 sv.innerHTML='<line x1="300" y1="0" x2="300" y2="400" stroke="#111" stroke-width="1"/><g data-aufbau="1"><polyline points="250,350 280,200 284,200" fill="none" stroke="#111"/><text x="285" y="190" font-size="10" text-anchor="start">Boden EG:</text><text x="285" y="202" font-size="10" text-anchor="start">Parkett 15</text></g>';
 const n=CAD.masszahl.aufbauten(sv),t=sv.querySelector('g[data-aufbau] text').getBBox(),L=sv.querySelector('g[data-aufbau] polyline').getAttribute('points');sv.remove();return{n,x0:t.x,x1:t.x+t.width,L}});
console.log('  ',JSON.stringify(au));ok(au.n===1&&(au.x1<300||au.x0>300),'Bauteiltext weicht der Linie aus');ok(/^250(\.0)?,350(\.0)? /.test(au.L)&&!/ 280(\.0)?,200/.test(au.L),'Hinweislinie: Punkt bleibt, Ende geht mit');
}catch(e){console.log('FEHLER',e.message);process.exitCode=1}
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})();
