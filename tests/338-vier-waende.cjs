// Vier Wände mit Maus und Tastatur zeichnen (Christian 26.12.2026: «Ich kann nicht mal den einfachen Grundriss mit 4 Wänden zeichnen»,
// «ich gebe ein 10.56, gezeichnet wird es mit 10.555»): Eingabe = Modell = Anzeige = Vermassung, in jeder Reihenfolge und Richtung,
// auch nach Löschen und Neuzeichnen; Dämmung immer aussen; «Beheben» in einem gefüllten Grundriss.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)},nah=(a,b,e=1e-4)=>Math.abs(a-b)<e;
const S=(x,y)=>ev(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);
const mov=async(x,y)=>{await p.mouse.move(...await S(x,y),{steps:4});await W(50)},kl=async(x,y)=>{await mov(x,y);await p.mouse.down();await p.mouse.up();await W(300)};
const leer=()=>ev(()=>{for(const k of ['walls','rooms','open','stairs','dims','texts','symb'])if(CAD.M.store[k])CAD.M.store[k]=[];for(const k of CAD.XK)if(Array.isArray(CAD.M.store[k.k]))CAD.M.store[k.k]=[];CAD.M.cur='EG';CAD.sel=null;CAD.aussenmass.vergessen();CAD.setTool('sel');CAD.wtype='AW36';CAD.commit();CAD.pv.cx=9;CAD.pv.cy=5;CAD.pv.s=46;CAD.renderPlan()});
const P={A:[0,0],B:[17.575,0],C:[17.575,7.05],D:[0,10.56]},MASS={AB:'17.575',BC:'7.05',AD:'10.56'};
const zug=async pts=>{await ev(()=>{CAD.setTool('sel');CAD.setTool('wall');CAD.wtype='AW36'});await W(80);await kl(...P[pts[0]]);
 for(let i=1;i<pts.length;i++){const a=P[pts[i-1]],b=P[pts[i]],m=MASS[pts[i-1]+pts[i]]||MASS[pts[i]+pts[i-1]];if(m){await mov(a[0]+(b[0]-a[0])*.6+(a[0]===b[0]?.06:0),a[1]+(b[1]-a[1])*.6+(a[1]===b[1]?.06:0));await p.keyboard.type(m);await p.keyboard.press('Enter');await W(150)}else await kl(...b)}
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(150)};
const pruef=async t=>{const r=await ev(()=>{CAD.joints();CAD.renderPlan();const A=CAD.aussenmass,R=[8,4];return{W:CAD.M.walls.map(w=>{const I=CAD.info(w);let m=0;I.ly.forEach((l,i)=>{if(l[0]==='daemm')m+=(I.d[i]+I.d[i+1])/2});const zu=CAD.pt(I,I.L/2,0),d=[R[0]-zu[0],R[1]-zu[1]];
   return{v:A.wlVal(w,'aussen'),g:((Math.atan2(I.u[1],I.u[0])*180/Math.PI)%180+180)%180,aus:Math.sign(m)*(d[0]*I.n[0]+d[1]*I.n[1])<0}}),R:CAD.M.rooms.length,T:[...document.querySelectorAll('#svg text')].map(x=>x.textContent)}});
 const v=r.W.map(w=>w.v).sort((a,b)=>a-b),soll=[7.05,10.56,17.575,17.9221];
 ok(v.length===4&&v.every((x,i)=>nah(x,soll[i])),t+': aussen '+v.map(x=>x.toFixed(4)).join(' / '));
 ok(r.W.filter(w=>nah(w.g,0,1e-3)||nah(w.g,180,1e-3)||nah(w.g,90,1e-3)).length===3&&r.W.some(w=>nah(w.g,168.706,2e-3)),'   Winkel 90°, 78.71°/101.29°');
 ok(r.W.every(w=>w.aus),'   Dämmung überall aussen');ok(['7.05','10.56','17.575','17.92'].every(z=>r.T.some(x=>x.replace('⁵','5')===z)),'   Vermassung zeigt die eingetippten Zahlen');ok(r.R===1,'   ein Raum')};
const wege=[['A','B','C','D','A'],['A','D','C','B','A'],['B','A','D','C','B'],['D','A','B','C','D'],['C','B','A','D','C'],['B','C','D','A','B']];
// A–D–C…: C ist dort erst durch 7.05 von B aus bekannt; geklickt wird die Hausecke
for(const w of wege){await leer();const i=w.join('').includes('DC')||w.join('').includes('CD')?1:0;// die schräge Seite zuletzt: alle getippten zuerst
 const k=[];for(let j=0;j<w.length-1;j++){const s=w[j]+w[j+1];if(s!=='CD'&&s!=='DC')k.push([w[j],w[j+1]])}
 const z=[];for(const s of k){const l=z[z.length-1];if(l&&l[l.length-1]===s[0])l.push(s[1]);else z.push([...s])}
 for(const s of z)await zug(s);const sch=w.join('').includes('CD')?['C','D']:['D','C'];await zug(sch);await pruef(w.join('–')+' ('+z.map(x=>x.join('')).join(',')+','+sch.join('')+')')}
await leer();await zug(['C','B','A','D','C']);await pruef('ein Zug rundum');await p.screenshot({path:'/tmp/t338.png'});
// eine Wand löschen und neu zeichnen, beide Richtungen
for(const [a,b] of [['A','D'],['D','A'],['B','C'],['C','B'],['A','B'],['B','A'],['C','D']]){const m=[(P[a][0]+P[b][0])/2,(P[a][1]+P[b][1])/2];const id=await ev(m=>CAD.M.walls.slice().sort((x,y)=>{const d=w=>Math.hypot((w.a[0]+w.b[0])/2-m[0],(w.a[1]+w.b[1])/2-m[1]);return d(x)-d(y)})[0].id,m);
 await ev(id=>CAD.select(id),id);await p.keyboard.press('Delete');await W(200);ok(await ev(()=>CAD.M.walls.length===3),'gelöscht '+a+b);const rest=await ev(()=>CAD.M.walls.map(w=>CAD.aussenmass.wlVal(w,'aussen')));
 ok(rest.every(v=>[7.05,10.56,17.575,17.9221].some(s=>nah(v,s,2e-3))),'   die übrigen Masse bleiben: '+rest.map(v=>v.toFixed(3)).join(' / '));await zug([a,b]);await pruef('neu gezeichnet '+a+b)}
// gefüllter Grundriss, dessen Masse nicht aufgehen: «Beheben»
await ev(()=>{const A=CAD.aussenmass,S=CAD.M.store,w=f=>CAD.M.walls.find(f),near=(v,z)=>Math.abs(v-z)<1e-3,li=w(x=>near(A.wlVal(x,'aussen'),10.56)),re=w(x=>near(A.wlVal(x,'aussen'),7.05)),un=w(x=>near(A.wlVal(x,'aussen'),17.575)),sr=w(x=>![li,re,un].includes(x));
 for(const [x,v] of [[li,10.557],[re,7.047]]){const k=x.a[1]>x.b[1]?0:1;A.setzeMass(x.id,v,{ende:k})}
 const yo=x=>{const t=(x-sr.a[0])/(sr.b[0]-sr.a[0]);return sr.a[1]+t*(sr.b[1]-sr.a[1])};S.walls.push({id:'W91',lv:'EG',a:[9,un.a[1]],b:[9,yo(9)],type:'IW15'},{id:'W92',lv:'EG',a:[9,4],b:[re.a[0],4],type:'IW15'});
 S.open.push({id:'F91',wall:re.id,kind:'fenster',t:2,w:1.2,h:1.3,sill:.9},{id:'F92',wall:li.id,kind:'fenster',t:3,w:1.4,h:1.3,sill:.9},{id:'F93',wall:sr.id,kind:'fenster',t:5,w:1.4,h:1.3,sill:.9},{id:'T91',wall:'W91',kind:'tuer',t:2,w:.9,h:2.1,sill:0});
 CAD.commit()});await W(600);
const lage=()=>ev(()=>{CAD.joints();const o={};for(const x of CAD.M.open){const w=CAD.findAny(x.wall),I=CAD.info(w);o[x.id]={p:CAD.pt(I,x.t,0),w:x.w}}return o});const l0=await lage();
let H=await ev(()=>CAD.CHK.filter(c=>/halben cm/.test(c[1])).map(c=>c.slice(0,3)));ok(H.length===2,'zwei Hinweise: '+JSON.stringify(H.map(h=>h[1])));
for(const h of H){await ev(id=>CAD.select(id),h[2]);await W(400);const b=p.locator('button',{hasText:'Auf ganzen cm stellen'}).first();ok(await b.count()>0,'Knopf «Auf ganzen cm stellen»');await b.click();await W(500)}
const l1=await lage(),R=await ev(()=>{const A=CAD.aussenmass;return{v:CAD.M.walls.filter(w=>A.isAW(w)).map(w=>A.wlVal(w,'aussen')).sort((a,b)=>a-b),n:CAD.CHK.filter(c=>/halben cm|rechten Winkel/.test(c[1])).length,T:(()=>{const s=CAD.M.walls.find(w=>/^AW/.test(w.type)&&Math.abs(w.a[0]-w.b[0])>.1&&Math.abs(w.a[1]-w.b[1])>.1),q=CAD.findAny('W91').b,I=CAD.info(s);return Math.abs((q[0]-I.a[0])*I.n[0]+(q[1]-I.a[1])*I.n[1])})(),i:Math.abs(CAD.findAny('W91').a[0]-CAD.findAny('W91').b[0])}});
ok(nah(R.v[0],7.05)&&nah(R.v[1],10.56)&&nah(R.v[2],17.575),'behoben: '+R.v.map(x=>x.toFixed(4)).join(' / '));ok(R.n===0,'kein Hinweis mehr');ok(R.T<1e-5&&R.i<1e-6,'Innenwand bleibt senkrecht und angeschlossen');
for(const k of ['F91','F92','T91','F93'])ok(l1[k].w===l0[k].w&&Math.hypot(l1[k].p[0]-l0[k].p[0],l1[k].p[1]-l0[k].p[1])<.005,k+' bleibt am Ort');
await p.screenshot({path:'/tmp/t338-voll.png'});
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
