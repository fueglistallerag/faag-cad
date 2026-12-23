// mod/fang2 schliessen(): Wände um 10° gedreht, alle Anschlüsse bleiben zu (Ecke, T, Kreuz, drei und vier Wände an einem Punkt), am schrägen Grundriss 23°.
const {oeffnen}=require('./hilfe.cjs');
let rot=0;const ok=(c,t)=>{console.log(c?'ok':'FEHLER',t);if(!c)rot++};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{const ev=(f,a)=>p.evaluate(f,a);const A=23*Math.PI/180;
 const P=(x,y)=>[60+Math.cos(A)*x-Math.sin(A)*y,2+Math.sin(A)*x+Math.cos(A)*y];
 // je Fall: Wände (Index 0 = gedrehte)
 const F={ecke2:[[P(0,0),P(6,0)],[P(0,0),P(0,5)],[P(6,0),P(6,5)]],
  T_an_zwei:[[P(3,0),P(3,5)],[P(0,0),P(6,0)],[P(0,5),P(6,5)],[P(0,0),P(0,5)],[P(6,0),P(6,5)]],
  T_auf_mir:[[P(0,0),P(6,0)],[P(0,0),P(0,5)],[P(6,0),P(6,5)],[P(3,0),P(3,4)]],
  drei_am_punkt:[[P(0,0),P(4,0)],[P(0,0),P(-4,0)],[P(0,0),P(0,5)],[P(4,0),P(4,5)]],
  drei_dreh_quer:[[P(0,0),P(0,5)],[P(0,0),P(-4,0)],[P(0,0),P(4,0)]],
  vier_am_punkt:[[P(0,0),P(4,0)],[P(0,0),P(-4,0)],[P(0,0),P(0,5)],[P(0,0),P(0,-5)]],
  T_und_ecke:[[P(0,0),P(0,5)],[P(-4,0),P(4,0)],[P(0,0),P(0,-5)]],
  zwei_gedreht:[[P(0,0),P(4,0)],[P(0,0),P(0,5)],[P(0,0),P(-4,0)],[P(4,0),P(4,5)]],
  kreuz:[[P(0,-4),P(0,4)],[P(-4,0),P(4,0)],[P(-4,4),P(4,4)]]};
 let k=0;for(const [n,W] of Object.entries(F))for(const weg of ['feld','knopf']){k++;const o=[0,40*k];
  const ids=await ev(([W,o,n])=>{const r=W.map(([a,b])=>CAD.addWall(CAD.M.cur,[a[0]+o[0],a[1]+o[1]],[b[0]+o[0],b[1]+o[1]],CAD.wtype).id);CAD.commit();CAD.select(r[0]);if(n==='zwei_gedreht'){CAD.sel=null;CAD.hl=new Set([r[0],r[1]]);CAD.refresh()}const w=CAD.findAny(r[0]);CAD.pv.cx=(w.a[0]+w.b[0])/2;CAD.pv.cy=(w.a[1]+w.b[1])/2;CAD.pv.s=60;CAD.renderPlan();return r},[W,o,n]);
  await p.waitForTimeout(200);
  if(weg==='feld'){await ev(()=>CAD.fang2.dreh(10))}
  else{await p.click('[data-fx="dreh"] >> visible=true');await p.waitForTimeout(150);await p.keyboard.type('10');await p.keyboard.press('Enter')}
  await p.waitForTimeout(300);
  // Enden, die vorher an einer anderen Wand lagen: Abstand nachher zur nächsten anderen Wandachse
  const r=await ev(([ids,W,o])=>{const seg=(p,a,b)=>{const d=[b[0]-a[0],b[1]-a[1]],l=d[0]**2+d[1]**2,t=Math.max(0,Math.min(1,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/l));return Math.hypot(p[0]-a[0]-t*d[0],p[1]-a[1]-t*d[1])};const out=[];
   ids.forEach((id,i)=>['a','b'].forEach((e,j)=>{const was=Math.min(...W.map((w,x)=>x===i?9:seg(W[i][j],w[0],w[1])));if(was>.01)return;const w=CAD.findAny(id);const nun=Math.min(...ids.map((q,x)=>{if(x===i)return 9;const v=CAD.findAny(q);return seg(w[e],v.a,v.b)}));if(nun>.001)out.push(i+e+' offen '+nun.toFixed(3))}));return out},[ids,W,o,n]);
  const w=await ev(ids=>ids.map(id=>{const w=CAD.findAny(id);return (Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI-23).toFixed(1)}),ids);
  const gedr=n==='zwei_gedreht'?[0,1]:[0],soll=W.map(([a,b],i)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI-23+(gedr.includes(i)?10:0));
  ok(!r.length,n+' ('+weg+'): alle Anschlüsse zu'+(r.length?' – '+r.join(', '):''));
  ok(w.every((x,i)=>Math.abs(((x-soll[i]+540)%360)-180)<.06),n+' ('+weg+'): Winkel stimmen, Nachbarn unverändert gerichtet');
  await p.screenshot({path:'/tmp/dreh-'+n+'-'+weg+'.png',clip:{x:280,y:120,width:860,height:640}});await p.keyboard.press('Escape');await p.keyboard.press('Escape')}
}catch(e){rot++;console.log('FEHLER',e.message)}if(rot){errs.push(rot+' Prüfungen rot');process.exitCode=1}console.log('errs',errs);await zu()})();
