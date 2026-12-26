// Wand quer unter dem Lauf (Christian 25.12.2026, 911): endet an der Untersicht, kein Deckenklotz im Treppenloch, Lauf und Decke ohne Linie, Warnung bei Wand im Loch
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);let n=0;const ok=(c,t,x)=>{console.log((c?'OK ':'FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)n++};
await ev(()=>{const C=CAD,M=JSON.parse(JSON.stringify(C.M));C.M.stairs.length=0;C.M.open.length=0;
 const T=C.M.walls.find(w=>w.lv==='EG').type,eg=C.M.levels.findIndex(l=>l.id==='EG');if(!C.M.levels[eg+1])throw Error('kein OG');
 for(let i=C.M.walls.length-1;i>=0;i--)C.M.walls.splice(i,1);for(let i=C.M.rooms.length-1;i>=0;i--)C.M.rooms.splice(i,1);
 for(const lv of ['EG',C.M.levels[eg+1].id]){const W=(id,a,b)=>C.M.walls.push({id:id+lv,lv,a,b,type:T});W('A',[0,0],[9,0]);W('B',[9,0],[9,6]);W('C',[9,6],[0,6]);W('D',[0,6],[0,0]);C.M.rooms.push({id:'R'+lv,lv,name:'Wohnen',poly:[[.5,.5],[8.5,.5],[8.5,5.5],[.5,5.5]]})}
 C.M.walls.push({id:'Q',lv:'EG',a:[5.2,.3],b:[5.2,5.7],type:T});C.M.walls.push({id:'S',lv:'EG',a:[1,3.8],b:[6,3.8],type:T});
 C.M.stairs.push({id:'ST',lv:'EG',a:[1.5,3],dir:[1,0],w:1,g:.28});C.commit();C.secGet();C.M.secs=[{id:'A',a:[-1,3],b:[10,3]}];C.M.secA='A';__cad.setView('schnitt')});
await p.waitForTimeout(500);
const q=()=>ev(()=>{const C=CAD,st=C.M.stairs[0],D=C.elevData(),lv=C.lvOf('EG'),I=C.infC.get('Q'),n=I.d.length-1,xs=[I.d[0],I.d[n]].map(d=>C.pt(I,1,d)[0]).sort((a,b)=>a-b),uk=C.STX.ukS(st),U=x=>{const q=[x,3];return(q[0]-D.E.O[0])*D.E.u[0]+(q[1]-D.E.O[1])*D.E.u[1]},r=[U(xs[0]),U(xs[1])].sort((a,b)=>a-b);
 const W=D.cuts.filter(c=>!c.tb&&!c.thin&&c.u0>r[0]-.01&&c.u1<r[1]+.01&&c.z1>lv.z+1.2&&c.z0<lv.z+lv.h+.05);
 return{n:W.length,zu:W.flatMap(c=>(c.poly||[[c.u0,c.z1],[c.u1,c.z1]]).filter(p=>p[1]>lv.z+1.2).map(p=>+(p[1]-lv.z-uk((D.E.u[0]>0?D.E.O[0]+p[0]:D.E.O[0]-p[0])-1.5)).toFixed(3))),naht:document.querySelectorAll('[data-naht]').length,g:C.STX.shape(st).tot,xs}});
let r=await q();ok(r.n>0&&r.zu.every(z=>z<=.006)&&r.zu.some(z=>z>-.02),'Schnitt: Wand endet an der Untersicht des Laufs, keine Decke darüber',r);
ok(r.naht===1,'Lauf und Decke ohne Trennlinie',r.naht);
await ev(()=>{CAD.M.stairs[0].bau={kon:'Element'};CAD.commit()});await p.waitForTimeout(200);r=await q();ok(r.naht===0,'Element: Linie bleibt',r.naht);
await ev(()=>{delete CAD.M.stairs[0].bau;CAD.commit()});
r=await ev(()=>{const C=CAD,st=C.M.stairs[0],w=id=>C.M.walls.find(x=>x.id===id),F=[[5.1,2.6],[5.3,2.6],[5.3,3.4],[5.1,3.4]],a=C.STX.unterLauf(w('Q'),F).reduce((s,p)=>s+Math.abs(C.polyArea(p)),0),b=C.STX.unterLauf(w('S'),F).length;const B={a:[],ids:[]};const g=C.STX.wand3(B,w('Q'),F,0,2.4,0),h=C.STX.wand3({a:[],ids:[]},w('S'),F,0,2.4,0);let m=0;for(let i=1;i<B.a.length;i+=3)m=Math.max(m,B.a[i],0);return{a,b,g,h,m,uk:C.STX.ukS(st)(5.3-1.5)}});
ok(r.a<.03&&r.b===1,'Deckenfläche: im Loch weg, Wand neben dem Lauf unverändert',r);ok(r.g&&!r.h&&Math.abs(r.m-r.uk)<.01,'3D: Wand bis zur Untersicht',r);
const W=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/quer im Treppenloch/.test(c[1])).length);
ok(await W()===0,'Keine Warnung ohne Wand im Loch');await ev(()=>{const C=CAD,o=C.M.levels[C.M.levels.findIndex(l=>l.id==='EG')+1].id;C.M.walls.push({id:'O',lv:o,a:[5,.3],b:[5,5.7],type:C.M.walls[0].type});C.commit()});ok(await W()===1,'Warnung: Wand im Obergeschoss versperrt den Lauf');
const T=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).map(c=>c[1]).find(t=>/quer im Treppenloch/.test(t))||'');
let t=await T();ok(/über Tritt 1[23]/.test(t)&&/versperrt den Lauf/.test(t),'Meldung nennt den Tritt',t);
await ev(()=>{const C=CAD,o=C.M.walls.find(w=>w.id==='O').lv;C.M.stairs.push({id:'S2',lv:o,a:[1.5,3],dir:[1,0],w:1,g:.28});C.commit()});t=await T();ok(/Abschluss unter der Treppe S2/.test(t)&&/Treppe ST kommt niemand/.test(t),'Abschluss unter der oberen Treppe: Meldung nennt beide Treppen',t);
await ev(()=>{const C=CAD;C.M.stairs.splice(C.M.stairs.findIndex(s=>s.id==='S2'),1);C.commit()});
r=await ev(()=>CAD.elevData().cuts.filter(c=>c.s50==='aufl').length);ok(r===0,'Unter dieser Wand wird keine Decke erfunden',r);
console.log(n?n+' Fehler':'alles OK');console.log('errs',JSON.stringify(errs));await zu();if(n)process.exitCode=1})()
