// Test 193 (mod:reihe, Christian 22.12.2026): Küche und Einbauschrank an den Enden ziehen, schräge Wand mit Blende, ganze Küche schieben,
// Enden gehen mit der Wand mit, Schränke unter dem Treppenlauf (Plan, Schnitt, 3D)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)process.exitCode=1};const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await ev(()=>{const C=CAD,a=-.21;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;const R=window.R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const P=[[0,0],[7,1.6],[7,9],[0,9]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();const I=C.infC.get(C.M.walls[3].id),inn=window.INN=Math.max(...I.d.map(Math.abs));
 C.M.stairs.push({id:'S1',lv,a:R([inn+.52,2.8]),dir:R([0,1]),w:1,g:.28});
 C.M.symb.push({id:'ZSK',lv,s:'kueche',p:R([7-inn-.3,5]),rot:-90-.21*180/Math.PI,mir:false,w:3.6,mods:['h','k','s','h','g','u']});C.commit();
 const c=R([3.5,4.6]);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=62;C.select('ZSK');C.renderPlan()});await W(200);
const box=await p.locator('#svg').boundingBox(),S=async q=>{const s=await ev(q=>CAD.W2S(R(q)),q);return[box.x+s[0],box.y+s[1]]};
const zug=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await W(200)};
const griff=async(k,q)=>{const g=await p.locator(`#svg [data-rh="${k}"]`).boundingBox();await zug([g.x+g.width/2,g.y+g.height/2],await S(q))};
// Lage in Raumkoordinaten (Drehung herausgerechnet), Orte der Module s/k
const K=()=>ev(()=>{const e=CAD.findAny('ZSK'),X=CAD.SYMB.symXf(e),S=CAD.moebel.kSeg(e,e.w);return{w:e.w,mods:e.mods.join(''),xb:e.xb,xa:e.xa,pl:e.pl,e:!!(e.wb&&e.wb.e),ort:S.filter(s=>/[sk]/.test(s.m)&&s.m.length===1).map(s=>X([s.x0,0]).map(v=>+v.toFixed(5))),p:e.p,L:['a','b'].map(k=>{const w=CAD.reihe.wandEnde(e,k);return w&&(k==='a'?-w.x:w.x-e.w)})}});
const D=await ev(()=>{const e=CAD.findAny('ZSK'),o=CAD.SYMB.SYM.kueche.draw(3.6,.6,e);return{kreuz:o.filter(q=>q[0]==='l'&&q[1].length===2&&Math.abs(q[1][0][0]-q[1][1][0])>.5&&Math.abs(q[1][0][1]-q[1][1][1])>.5).length,platten:CAD.moebel.laeufe(CAD.moebel.kSeg(e,3.6)).map(q=>q.map(v=>+v.toFixed(2)))}});
chk(D.kreuz===4&&JSON.stringify(D.platten)==='[[0.6,1.8],[2.4,3.6]]','Plan folgt der Modulliste: 2 Hochschränke mit Kreuz, Platte nur dazwischen '+JSON.stringify(D));
let k0=await K(),k;
await griff('b',[6.4,2.1]);k=await K();chk(k.mods==='hkshgu'+'u'.repeat(k.mods.length-6)&&k.mods.length>6&&Math.abs(k.w-k.mods.length*.6)<1e-6&&JSON.stringify(k.ort)===JSON.stringify(k0.ort),'frei gezogen: ganze Module dazu, Kochfeld und Spüle bleiben ('+k.mods+' '+k.w+')');
await griff('b',[6.4,.6]);k=await K();chk(k.e&&Math.abs(k.L[1])<1e-6&&k.xb&&k.xb.f>.1&&JSON.stringify(k.ort)===JSON.stringify(k0.ort),'bis zur schrägen Wand: eingerastet, Platte bis zur Wand, Blende vorne '+Math.round(k.xb.f*1000)+' mm');
const k1=k;await p.screenshot({path:'/tmp/193-kueche.png'});
// Wand verschieben: Ende geht mit
await ev(()=>{const w=CAD.M.walls[0],v=[w.b[1]-w.a[1],w.a[0]-w.b[0]],l=Math.hypot(...v);for(const q of [w.a,w.b]){q[0]+=v[0]/l*.5;q[1]+=v[1]/l*.5}for(const [i,k,j,m] of [[3,'b',0,'a'],[1,'a',0,'b']])CAD.M.walls[i][k]=[...CAD.M.walls[j][m]];CAD.commit()});k=await K();
chk(Math.abs(k.L[1])<1e-6&&Math.abs(k.w-k1.w)>.3&&k.ort.every((q,i)=>Math.hypot(q[0]-k0.ort[i][0],q[1]-k0.ort[i][1])<.12),'Wand 50 cm verschoben: Küche reicht wieder bis zur Wand ('+k1.w.toFixed(3)+' → '+k.w.toFixed(3)+' m)');
await p.keyboard.press('Control+z');await W(200);await ev(()=>{CAD.select('ZSK');CAD.renderPlan()});k=await K();chk(Math.abs(k.w-k1.w)<1e-6,'Ctrl+Z zurück');
// Länge eintippen: freies Ende (a) wandert, zu lang → Meldung
let r=await ev(()=>CAD.symbole2.setGr(CAD.findAny('ZSK'),5.6));k=await K();chk(Math.abs(k.w-5.6)<1e-6&&Math.abs(k.L[1])<1e-6&&JSON.stringify(k.ort)===JSON.stringify(k1.ort),'5.60 getippt: eingerastetes Ende bleibt an der Wand ('+r+')');
r=await ev(()=>CAD.symbole2.setGr(CAD.findAny('ZSK'),11));k=await K();chk(/Kein Platz/.test(r)&&Math.abs(k.w-5.6)<1e-6,'zu lang: '+r);
await ev(()=>{const e=CAD.findAny('ZSK');CAD.reihe.laenge(e,'b',3.6);delete e.wb;Object.assign(e,{w:2.4,mods:['s','g','u','k'],pl:undefined,p:R([7-INN-.3,5])});delete e.pl;CAD.commit();CAD.select('ZSK');CAD.renderPlan()});
// ganze Küche am Körper entlang der Wand ziehen, auch bis in die schräge Ecke
k0=await K();const m=await ev(()=>{const e=CAD.findAny('ZSK');return CAD.W2S(CAD.SYMB.symXf(e)([.3,.3]))});let A=[box.x+m[0],box.y+m[1]];const v=await S([0,0]),v1=await S([0,1]);
await zug(A,[A[0]+(v1[0]-v[0]),A[1]+(v1[1]-v[1])]);k=await K();const dq=await ev(([a,b])=>{const u=R([0,1]);const d=[b[0]-a[0],b[1]-a[1]];return[d[0]*u[0]+d[1]*u[1],d[0]*u[1]-d[1]*u[0]]},[k0.p,k.p]);
chk(Math.abs(dq[0]-1)<.12&&Math.abs(dq[1])<.002&&k.w===2.4&&k.mods==='sguk','ganze Küche 1 m entlang der Wand geschoben, Module bleiben '+JSON.stringify(dq.map(x=>+x.toFixed(3)))+' '+JSON.stringify(k));
{const m=await ev(()=>{const e=CAD.findAny('ZSK');return CAD.W2S(CAD.SYMB.symXf(e)([.3,.3]))});A=[box.x+m[0],box.y+m[1]];await zug(A,[A[0]+3.5*(v[0]-v1[0]),A[1]+3.5*(v[1]-v1[1])]);k=await K();chk(Math.abs(k.L[1])<1e-6&&k.w===2.4,'zu weit in die schräge Ecke geschoben: steht genau an der Wand (Abstand '+(+k.L[1]).toFixed(4)+')');await p.screenshot({path:'/tmp/193-ecke.png'})}
// Schränke unter der Treppe
await ev(()=>{CAD.select(null);CAD.SYMB.pick('schrank_e')});await zug(await S([1,4.7]),await S([1,5.7]));await p.keyboard.press('Escape');await p.keyboard.press('Escape');
const id=await ev(()=>{const e=CAD.M.symb.find(s=>s.s==='schrank_e');CAD.setTool('sel');CAD.select(e.id);CAD.renderPlan();return e.id});
const E=()=>ev(id=>{const e=CAD.findAny(id),st=CAD.findAny('S1'),c=CAD.stairCalc(st),O=CAD.STX.shape(st).outline,b=CAD.SYMB.geoS(e).box,u=st.dir,sv=q=>(q[0]-st.a[0])*u[0]+(q[1]-st.a[1])*u[1],X=CAD.SYMB.symXf(e),H=CAD.reihe.hoehen(e);
 const q=b.map(q=>[sv(q),(q[0]-st.a[0])*-u[1]+(q[1]-st.a[1])*u[0]]);
 return{w:e.w,d:e.d,ut:e.ut&&e.ut.t,quer:Math.max(...q.map(x=>Math.abs(x[1]))),h:st.w/2,s:[Math.min(...q.map(x=>x[0])),Math.max(...q.map(x=>x[0]))],L:c.L,hoch:H.map(s=>s.zm),art:H.map(s=>s.art||'').join(),
  frei:Math.min(...H.flatMap(s=>s.top.map(t=>CAD.STX.ukS(st)(sv(X([t[0],0])))-t[1]))),n:H.length}},id);
let e=await E();chk(e.ut==='S1'&&Math.abs(e.quer-e.h)<1e-6&&Math.abs(e.d-1)<1e-6,'gesetzt genau unter dem Lauf: gleiche Richtung und Breite '+JSON.stringify(e));
chk(e.frei>=-1e-4&&e.frei<.0101&&e.hoch.every((h,i)=>!i||h>e.hoch[i-1]||h<e.hoch[i-1]),'Höhen folgen der Untersicht: '+e.hoch.join(' / ')+', bis an die Laufplatte (Rundung '+e.frei.toFixed(3)+')');
const n0=e.n;await griff('b',[1,7.05]);e=await E();chk(e.n>n0&&Math.abs(e.s[1]-e.L)<.001,'am Griff bis ans Ende des Laufs: '+n0+' → '+e.n+' Schränke');
// Christian 23.12.2026: «sollen bis zur Treppe gehen und bis zur Decke, die obersten Fächer allenfalls mit einer Blende»
const BL=()=>ev(id=>{const e=CAD.findAny(id),st=CAD.findAny('S1'),c=CAD.stairCalc(st),lv=CAD.M.levels[0],ud=lv.h-CAD.FA-(lv.db||.28),X=CAD.SYMB.symXf(e),u=st.dir,sv=x=>{const q=X([x,0]);return(q[0]-st.a[0])*u[0]+(q[1]-st.a[1])*u[1]},K=CAD.reihe.koerper(e);
 let m=0,n=0;for(const s of CAD.reihe.hoehen(e))for(let i=0;i<=8;i++){const x=s.x0+.003+(s.x1-s.x0-.006)*i/8,o=Math.max(...K.filter(k=>x>=k.x[0]-1e-9&&x<=k.x[1]+1e-9).map(k=>k.z[0]+(k.z[1]-k.z[0])*(x-k.x[0])/(k.x[1]-k.x[0]))),z=sv(x)>c.L?ud:Math.min(ud,CAD.STX.ukS(st)(sv(x)));m=Math.max(m,Math.abs(o-z));n++}
 return{luft:m,n,ud,bl:K.filter(k=>k.bl).length,hoch:Math.max(...CAD.reihe.hoehen(e).map(s=>s.zm))}},id);
let b=await BL();chk(b.luft<1e-4&&!b.bl,'Vorgabe: Schränke bis an die Unterkante der Treppe, ohne Lücke '+JSON.stringify(b));
await ev(id=>{CAD.findAny(id).ut.ob='absatz';CAD.commit()},id);e=await E();b=await BL();chk(b.luft<.0125&&b.bl>=e.n,'abgestuft: Blende schliesst bis an die Treppe, keine Luft '+JSON.stringify(b));
await griff('b',[1,8.9]);e=await E();b=await BL();chk(e.s[1]>e.L+1.2&&Math.abs(b.hoch-b.ud)<.011&&b.luft<.0125,'über den Lauf hinaus bis zur Wand: dort bis unter die Decke ('+b.hoch+' von '+b.ud.toFixed(2)+' m)');
const wa=await ev(id=>{const e=CAD.findAny(id),L=CAD.reihe.wandEnde(e,'b');return L.x-e.w},id);chk(Math.abs(wa)<.03,'steht an der Wand, nicht darin ('+wa.toFixed(4)+')');
await ev(()=>{CAD.pv.cy+=.8;CAD.renderPlan()});/* oberer Griff wieder im Bild, Plan 32 px kürzer (mod:befehle) */await griff('b',[1,7.05]);e=await E();chk(Math.abs(e.s[1]-e.L)<.001,'zurück auf das Ende des Laufs');
await griff('a',[1,2.4]);e=await E();chk(Math.min(...e.hoch)>=.35&&/auszug/.test(e.art)&&e.s[0]>.5,'tiefes Ende: Auszüge, ab 35 cm Schluss, Antritt frei ('+e.hoch.join('/')+')');
await p.screenshot({path:'/tmp/193-treppe.png'});
await ev(()=>{CAD.select('S1')});{const i=p.locator('#props [data-k="sw"]');await i.fill('120');await i.press('Tab');await W(200)}
e=await E();const g=await ev(()=>{const O=CAD.STX.shape(CAD.findAny('S1')).outline;const x=CAD.wandfix.abst(O,CAD.M.levels[0].id,O.reduce((a,q)=>[a[0]+q[0]/O.length,a[1]+q[1]/O.length],[0,0])).find(x=>x.w===CAD.M.walls[3]);return x.g});
chk(Math.abs(g-.02)<.001&&Math.abs(e.d-1.2)<1e-6&&Math.abs(e.quer-.6)<1e-6,'Treppe 1.20 m: Wandfuge bleibt 2 cm, Schränke gehen mit');
const SN=await ev(id=>{CAD.M.secs=[{id:'A',a:R([1,9.5]),b:R([1,-.5])}];const v=CAD.viewMode;CAD.viewMode='schnitt';try{CAD.commit();const D=CAD.elevData();return D.cuts.filter(c=>c.reihe===id&&Math.abs(c.z0-CAD.M.levels[0].z)<1e-6).map(c=>+(c.z1-CAD.M.levels[0].z).toFixed(3)).sort((a,b)=>a-b)}finally{CAD.viewMode=v;CAD.renderPlan()}},id);
chk(JSON.stringify(SN)===JSON.stringify(e.hoch.slice().sort((a,b)=>a-b)),'Schnitt: jeder Schrank mit seiner Höhe '+SN.join('/'));
await ev(id=>{CAD.findAny(id).ut.ob='schraeg';CAD.commit()},id);e=await E();chk(Math.abs(e.frei)<1e-4,'Oberkante schräg: Schränke stehen direkt unter der Laufplatte');
// herausziehen: wieder normaler Schrank
await ev(id=>{const e=CAD.findAny(id);e.p=R([4,6]);CAD.commit()},id);const f=await ev(id=>{const e=CAD.findAny(id);return[e.ut||null,CAD.SYMB.symSize(e)[1]]},id);chk(!f[0]&&f[1]===.6,'unter der Treppe herausgezogen: normaler Schrank, 60 tief');
console.log('errs',errs);if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
