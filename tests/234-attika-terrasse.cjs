// Attika-Terrasse 911 (Christian 25.12.2026): Brüstung bis UK Platte (keine zurückversetzte Platte darunter), kein Loch im Terrain unter
// einem Balkon, Platten auf Stelzlager waagrecht (Gefälle in der Abdichtung), Ablauf ganz auf der Fläche, keine Kehle hinter dem Ablauf,
// Pfeil eines zweiten Ablaufs greifbar.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;if(M.roof)M.roof.typ='flach';M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;
 if(!M.levels.find(l=>l.id==='DG'))M.levels.push({id:'DG',name:'Attika',kurz:'AT',z:M.levels[M.levels.length-1].z+2.8,h:2.8});
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[i],P[(i+1)%P.length])};
 for(const l of M.levels.slice(0,-1))ring(l.id,[[0,0],[10,0],[10,10],[0,10]]);ring(M.levels[M.levels.length-1].id,[[0,0],[6,0],[6,10],[0,10]]);
 const lo=M.levels[M.levels.length-2];M.rooms.push({id:'R1',lv:lo.id,name:'Zimmer',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]});
 M.cur=M.levels[M.levels.length-1].id;C.tool='sel';C.commit()});await W(1000);
const r=await ev(()=>{const C=CAD,M=C.M,hi=M.levels[M.levels.length-1],A=C.huelle.ana(),t=A.terr.find(t=>t.hi===hi),G=C.gelP(t),F=C.gef6.felder(t);
 const items=C.t3.items(t),da=items.find(x=>x.k==='da'),ring=P=>Array.isArray(P[0]&&P[0][0])?P[0]:P,Pa=G.par.map(ring);
 const dS=(q,a,b)=>{const v=[b[0]-a[0],b[1]-a[1]],L=v[0]*v[0]+v[1]*v[1],r=Math.max(0,Math.min(1,((q[0]-a[0])*v[0]+(q[1]-a[1])*v[1])/L));return Math.hypot(q[0]-a[0]-v[0]*r,q[1]-a[1]-v[1]*r)};
 const dmin=Math.min(...Pa.map(R=>Math.min(...R.map((a,i)=>dS(da.p,a,R[(i+1)%R.length])))));
 return{waag:C.gef6.waag(t),zb:C.gef6.z(t,[9,1]),zb2:C.gef6.z(t,[7,9]),ok:t.ok,za:C.gef6.zAb(t,[9,1]),za2:C.gef6.zAb(t,[7,9]),dmin,kehle:C.gef6.linien(t,F).kehle.length,zu:t.zu,zOG:t.zOG}});
ok(r.waag&&Math.abs(r.zb-r.ok)<1e-9&&Math.abs(r.zb2-r.ok)<1e-9,'Platten auf Stelzlager: Belag überall auf OK Terrasse '+JSON.stringify([r.zb,r.zb2,r.ok]));
ok(Math.abs(r.za-r.za2)>.03&&Math.max(r.za,r.za2)<=r.ok-.07+1e-6,'Abdichtung im Gefälle, höchster Punkt 7 cm unter dem Belag '+JSON.stringify([r.za,r.za2]));
ok(r.dmin>=.195,'Ablauf ganz auf der Fläche, mind. 20 cm von der Brüstung ('+r.dmin.toFixed(3)+' m)');
ok(r.kehle===0,'keine Kehle hinter dem Ablauf');
// 3D: Brüstung reicht bis UK Platte
await p.click('#pbtree >> text=3D-Ansicht');await W(1800);
const b3=await ev(zu=>{let mn=1e9;CAD.scene.traverse(o=>{if(o.isMesh&&o.name==='huelle_putz'){const a=o.geometry.attributes.position.array;for(let i=1;i<a.length;i+=3)mn=Math.min(mn,a[i])}});return mn},r.zu);
ok(b3<=r.zu+.005,'3D: Brüstung bis Unterkante Platte ('+b3.toFixed(3)+' ≤ '+r.zu.toFixed(3)+')');
// Terrain: Balkon im Obergeschoss spart das Terrain nicht aus
const um=await ev(()=>{const C=CAD,M=C.M,lo=M.levels[M.levels.length-2];M.rooms.push({id:'RB',lv:lo.id,name:'Balkon',poly:[[10,2],[12,2],[12,6],[10,6]]});C.commit();const U=C.GEL.umriss(null,'hoch'),U2=C.GEL.umriss();
 return[C.GEL.inUmriss([11,4],U),C.GEL.inUmriss([11,4],U2)]});
ok(um[0]===false&&um[1]===true,'Terrain-Aussparung ohne Balkon im OG '+JSON.stringify(um));
await ev(()=>{const M=CAD.M;M.rooms=M.rooms.filter(r=>r.id!=='RB');CAD.commit()});
// zweiter Ablauf: Pfeil greifbar, auch wo die Kote darunter steht
await p.click('#pbtree >> text=Attika');await W(800);
await ev(()=>{const el=CAD.M.terrasse.find(e=>e.lv==='DG');CAD.select(el.id);for(const f of CAD.HOOKS.ctx){try{const L=f(el,el.id,[9,8.5])||[];const it=L.find(x=>/Ablauf hinzufügen/.test(x.t));if(it){it.f();return}}catch(e){}}});await W(600);
await ev(()=>CAD.select(CAD.M.terrasse.find(e=>e.lv==='DG').id));await W(500);
const pos=()=>ev(()=>{const g=[...document.querySelectorAll('[data-g6g]')].find(g=>/\|1\|a$/.test(g.dataset.g6g));if(!g)return null;const r=g.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
let h=await pos();ok(!!h,'Griff am Pfeil des zweiten Ablaufs');
if(h){await p.mouse.move(h[0],h[1]);await W(250);h=await pos();const b0=await ev(()=>JSON.stringify(CAD.M.terrasse.find(e=>e.lv==='DG').t3));
 await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(h[0]+i*5,h[1]-i*3);await W(30)}await p.mouse.up();await W(400);
 const b1=await ev(()=>JSON.stringify(CAD.M.terrasse.find(e=>e.lv==='DG').t3));ok(b0!==b1,'Pfeil des zweiten Ablaufs lässt sich ziehen');}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('234-attika-terrasse.cjs: errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
