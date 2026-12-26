// Masse an der Wand immer ab Wandkante (Christian 26.12.2026: «Wieso wird auf die Achse vermasst? Es soll immer die Wandkante sein.»)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)},nah=(a,b,t=2e-4)=>Math.abs(a-b)<t;
const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const box=s=>ev(s=>{const g=document.querySelector(s);if(!g)return null;const r=g.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},s);
const klick=async s=>{const b=await box(s);ok(b,'vorhanden '+s);await p.mouse.click(...b);await W(200)};
// Länge der kürzeren Wandkante, unabhängig vom CAD gerechnet (an einer schrägen Wand sind beide Kanten verschieden lang)
const licht=id=>ev(id=>{const C=CAD;C.joints();const w=C.findAny(id),I=C.info(w),u=I.u;const K=[];
 for(const x of C.M.walls){if(x===w||x.lv!==w.lv)continue;const X=C.info(x),c=u[0]*X.u[1]-u[1]*X.u[0];if(Math.abs(c)<.3)continue;
  for(const s of [0,I.L]){const P=[I.a[0]+u[0]*s,I.a[1]+u[1]*s],r=[P[0]-X.a[0],P[1]-X.a[1]],al=r[0]*X.u[0]+r[1]*X.u[1],q=Math.abs(X.u[0]*r[1]-X.u[1]*r[0]);if(q<.02&&al>-.3&&al<X.L+.3){const d=X.T/2/Math.abs(c);K.push([s,d,(u[0]*X.u[0]+u[1]*X.u[1])/c])}}}
 return Math.min(...[-1,1].map(k=>{let lo=0,hi=I.L;for(const [s,d,t] of K){const e=k*I.T/2*t;if(s===0)lo=Math.max(lo,d+e);else hi=Math.min(hi,I.L-d+e)}return hi-lo}))},id);
// Haus mit schräger Nordwand, dazwischen zwei Innenwände, eine davon stösst an die schräge Wand
await ev(()=>{const C=CAD;C.setModel(C.blank());C.bedienung2.REF='achse';C.setTool('wall');C.wtype='AW36';const N=(t,a,b)=>{const w=C.addWall(C.M.cur,a,b,t);return w.id};
 const ids=[N('AW36',[0,0],[9,0]),N('AW36',[9,0],[9,6]),N('AW36',[9,6],[0,7.5]),N('AW36',[0,7.5],[0,0]),N('IW15',[0,3],[9,3]),N('IW15',[4,3],[4,6.8333333])];window.__i=ids;C.setTool('sel');C.commit();C.pv.cx=4.5;C.pv.cy=3.6;C.pv.s=90;C.renderPlan()});
const IW=await ev(()=>__i[5]),QW=await ev(()=>__i[4]);
const wahl=async(q)=>{await p.keyboard.press('Escape');await p.mouse.click(...await S(q));await W(300)};
await wahl([4,4.2]);ok(await ev(()=>CAD.sel===__i[5]),'Innenwand gewählt');
const zahl=()=>ev(()=>[...document.querySelectorAll('#svg [data-m2ed]')].map(g=>g.querySelector('text').textContent)),wl=()=>ev(()=>document.querySelector('#svg [data-ed="wl"]').textContent);
let L=await licht(IW),soll=await ev(v=>CAD.fmPlan(v),L);ok((await wl()).includes(soll),'blaue Länge = Wandkante '+soll+' / '+await wl());
const vor=await zahl();ok(vor.length===2,'zwei Abstände '+JSON.stringify(vor));
await p.screenshot({path:'/tmp/t398-wahl.png'});
// Punkt am Mass anklicken schaltet nicht mehr um
const pt=await box('#svg [data-m2pt]');if(pt){await p.mouse.click(...pt);await W(200);await p.keyboard.press('Escape')}
await wahl([4,4.2]);ok(JSON.stringify(await zahl())===JSON.stringify(vor),'Punkt angeklickt: Masse bleiben ab Wandkante');
ok(!await ev(()=>/Achse/.test([...document.querySelectorAll('#svg text')].map(t=>t.textContent).filter(t=>/bis /.test(t)).join())),'nirgends «bis Achse»');
// Eigenschaften links: dieselbe Zahl
ok(!await ev(()=>/Länge Achse/.test(document.body.innerText)),'Eigenschaften ohne «Länge Achse»');
// Abstand tippen: Anzeige = Eingabe = Modell
await klick('#svg [data-m2ed="w:1"]');await p.keyboard.press('Control+a');await p.keyboard.type('3.20');await p.keyboard.press('Enter');await W(300);
const x=await ev(()=>{const w=CAD.findAny(__i[5]),a=CAD.info(w),s=a.n[0]>0?1:-1;return s>0?9-CAD.info(CAD.findAny(__i[1])).T/2-(w.a[0]+a.T/2):w.a[0]-a.T/2-CAD.info(CAD.findAny(__i[3])).T/2});
ok(nah(x,3.2),'Abstand 3.20 getippt gilt ab Wandkante '+x);ok((await zahl()).includes('3.20'),'und steht so da '+JSON.stringify(await zahl()));
// Länge an der schrägen Wand tippen: Licht stimmt genau
await klick('#svg [data-ed="wl"]');ok(await ev(()=>CAD.aussenmass.ED.mode==='innen'),'Eingabe ab Wandkante');
const neu=Math.round((await licht(IW))*20)/20-.1;await p.keyboard.press('Control+a');await p.keyboard.type(neu.toFixed(2));await p.keyboard.press('Enter');await W(350);
L=await licht(IW);ok(nah(L,neu),'Länge '+neu.toFixed(2)+' getippt = Licht '+L);ok((await wl()).includes(neu.toFixed(2)),'Anzeige '+await wl());
await p.screenshot({path:'/tmp/t398-laenge.png'});
// Zeichnen: Start auf der Kante und auf der Achse der Querwand, 1.50 getippt = 1.50 ab Kante
await ev(()=>{CAD.bedienung2.REF='auto'});
for(const [x0,y0] of [[6.5,2.925],[7.8,3]]){const n=await ev(()=>{CAD.select(null);CAD.setTool('wall');CAD.wtype='IW15';CAD.renderPlan();return CAD.M.walls.length});let q=await S([x0,y0]);await p.mouse.move(q[0]+8,q[1]+8);await p.mouse.move(...q,{steps:4});await W(100);await p.mouse.click(...q);q=await S([x0,1.8]);await p.mouse.move(...q,{steps:5});await p.keyboard.type('1.50');await W(80);
 const lab=await ev(()=>CAD.preview&&CAD.preview.L);await p.keyboard.press('Enter');await W(200);await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 const r=await ev(n=>{const w=CAD.M.walls[n];CAD.joints();return[3-CAD.info(CAD.findAny(__i[4])).T/2-Math.min(w.a[1],w.b[1]),CAD.aussenmass.wlVal(w,'innen')]},n);
 ok(nah(r[0],1.5)&&nah(r[1],1.5)&&nah(lab,1.5),'gezeichnet 1.50 ab Kante, Start '+y0+': '+JSON.stringify([...r,lab]))}
ok(await ev(()=>CAD.fmPlan(4.2675)===CAD.fmPlan(4.2675-1e-9)&&CAD.fmPlan(17.575)==='17.57⁵'),'halbe Zwischenwerte überall gleich gerundet');
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log(e.message);process.exit(1)});
