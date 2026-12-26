// Test 406 (Christian 26.12.2026: «Dusche mit Breite 1.20 geht nicht in Öffnung mit 1.20», «Dicke Linie und Ecke nicht schön und sauber»,
// «Waschtisch mit Spiegelschrank kann kein Fenster darüber haben»): gedrehter, erfundener Grundriss
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)process.exitCode=1};const ev=(f,a)=>p.evaluate(f,a);
const nahe=(a,b,t=.0006)=>Math.abs(a-b)<t;
const ruhe=()=>ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const bau=licht=>ev(licht=>{const C=CAD,a=-.21;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id,R=window.R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const P=[[0,0],[9,0],[9,6],[0,6]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();
 const T=C.info(Object.assign({},C.M.walls[0],{type:'IW15'})).T;window.T=T;const w=x=>{C.addWall(lv,R([x,0]),R([x,1.8]),'IW15');return C.M.walls[C.M.walls.length-1].id};
 window.W1=w(2);window.W2=w(2+T+licht);C.commit();const c=R([3,1.2]);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=140;C.renderPlan()},licht);
const S=async q=>{const box=await p.locator('#svg').boundingBox(),s=await ev(q=>CAD.W2S(R(q)),q);return[box.x+s[0],box.y+s[1]]};
const setz=async(k,q)=>{await ev(k=>CAD.SYMB.pick(k),k);const s=await S(q);await p.mouse.move(s[0]+3,s[1]+3);await p.mouse.move(...s);await p.mouse.click(...s);await ruhe();return ev(()=>{CAD.setTool('sel');return CAD.M.symb[CAD.M.symb.length-1].id})};
const el=id=>ev(id=>{const C=CAD;C.joints();const e=C.findAny(id),a=C.reihe.wandEnde(e,'a'),b=C.reihe.wandEnde(e,'b'),[w,d]=C.SYMB.symSize(e);return{w,d,ls:-a.x,rs:b.x-w}},id);
const mitte=await (async()=>{await bau(1.2);return ev(()=>2+T/2+.6)})();

// 1. Öffnung genau 1.20, gesetzt: füllt sie
let id=await setz('dusche',[mitte,.6]),e=await el(id);
chk(nahe(e.w,1.2)&&nahe(e.ls,0)&&nahe(e.rs,0),'Dusche gesetzt: 1.20 von Wand zu Wand '+JSON.stringify(e));
// 2. schmaler gemacht, dann 120 eingetippt (Eigenschaften)
await ev(id=>{CAD.select(id);CAD.renderPlan()},id);const inp=p.locator('[data-zk="w"]:visible').first();
await inp.fill('90');await inp.press('Enter');await ruhe();e=await el(id);chk(nahe(e.w,.9),'90 eingetippt '+JSON.stringify(e));
await inp.fill('120');await inp.press('Enter');await ruhe();e=await el(id);chk(nahe(e.w,1.2)&&nahe(e.ls,0)&&nahe(e.rs,0),'120 eingetippt: passt, wächst nicht in die Wand '+JSON.stringify(e));
// 3. Öffnung an der engsten Stelle 1.197, als 1.20 angeschrieben
await bau(1.197);id=await setz('dusche',[mitte,.6]);await ev(id=>{const C=CAD,e=C.findAny(id);delete e.ein;e.w=.9;C.commit()},id);
const m=await ev(id=>{const m=CAD.symbole2.setGr(CAD.findAny(id),1.2,null);CAD.commit();return m},id);e=await el(id);
chk(nahe(e.w,1.197)&&nahe(e.ls,0)&&nahe(e.rs,0)&&/engsten Stelle 119,7/.test(m),'Öffnung 1.197: eingepasst und gesagt '+m);
// 4. viel zu breit: bleibt wie getippt und sagt, wie breit die Öffnung ist
const z=await ev(id=>CAD.symbole2.setGr(CAD.findAny(id),1.5,null)+' w '+CAD.findAny(id).w,id);chk(/nur 119,7 cm breit/.test(z),'1.50 geht nicht: '+z);

// 4b. eingepasst: keine Glaswand an der Mauer; ohne Einpassung steht sie da
const gl=await ev(id=>{const C=CAD,e=C.findAny(id),S=C.SYMB.SYM.dusche,n=()=>[S.draw(e.w,.9,e).length,S.b3(e.w,.9,e).length];C.symbole2.setGr(e,1.2,null);const a=n(),k=e.ein;delete e.ein;const b=n();e.ein=k;return{a,b,ein:!!k}},id);
chk(gl.ein&&gl.b[0]===gl.a[0]+1&&gl.b[1]===gl.a[1]+1,'eingepasst ohne Glaswand an der Mauer '+JSON.stringify(gl));
// 4c. Apparat in der Öffnung: die Dusche füllt sie nicht, sie wächst auch später nicht hinein
await bau(1.45);await ev(()=>{const C=CAD,l=C.SYMB.symPlace(R([2+T/2+1.2,.3]),{s:'wc',rot:0});C.M.symb.push({id:'ZWC',lv:C.M.levels[0].id,s:'wc',p:[l.p[0]+R([.2,0])[0],l.p[1]+R([.2,0])[1]],rot:l.rot});C.commit()});
id=await setz('dusche',[2+(await ev(()=>T))/2+.45,.6]);const nb=await ev(id=>{const C=CAD,e=C.findAny(id);C.checks();return{w:C.SYMB.symSize(e)[0],ein:!!e.ein,m:C.CHK.filter(c=>/in der Dusche|Glaswand der Dusche/.test(c[1])).map(c=>c[1])}},id);
chk(nahe(nb.w,.9)&&!nb.ein&&!nb.m.length,'WC in der Öffnung: Dusche bleibt 90, keine Überschneidung '+JSON.stringify(nb));
await bau(1);id=await setz('dusche',[mitte-.1,.6]);const wa=await ev(id=>{const C=CAD,e=C.findAny(id),w0=e.w,l=R([2+T+1.35,.5]);C.M.symb.push({id:'ZWC',lv:e.lv,s:'wc',p:l,rot:e.rot});const w=C.findAny(W2),u=R([.7,0]);for(const k of ['a','b'])w[k]=[w[k][0]+u[0],w[k][1]+u[1]];C.commit();return{w0,w:C.SYMB.symSize(e)[0]}},id);
chk(nahe(wa.w0,1)&&nahe(wa.w,1),'Wand weiter weg, WC in der grösseren Öffnung: Dusche wächst nicht hinein '+JSON.stringify(wa));

// 5. Vorwand stösst stumpf an eine Wand mit innerer Schicht und lässt deren Schichten ganz
const v=await ev(()=>{const C=CAD;C.setModel(C.blank());const lv=C.M.levels[0].id;C.WT.PROBE2={...C.WT.AW36,name:'Probe',layers:[['mauer',.075],...C.WT.AW36.layers]};
 const R=window.R,P=[[0,0],[6,0],[6,5],[0,5]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'PROBE2');C.commit();
 C.addWall(lv,R([0,2.5]),R([6,2.5]),'IW15');C.commit();C.joints();const h=C.M.walls[4],B=C.bad3||{};
 const I=C.info(h),n=I.n,u=I.u,O=C.info(C.M.walls[1]),d=Math.max(...O.d.map(Math.abs)),q=(t,k)=>[h.a[0]+u[0]*t+n[0]*k,h.a[1]+u[1]*t+n[1]*k];
 const w={id:C.nid('W'),lv,a:q(d,I.T/2+.075),b:q(6-d,I.T/2+.075),type:'VW150',vw:{h:h.id,s:1,d:.15}};if(!C.WT.VW150&&B.ensureT)w.type=B.ensureT(.15);C.M.walls.push(w);C.commit();C.joints();
 let tief=-1e9,zahl={};C.wallPieces(w,(i,pp)=>{for(const p of pp){const t=(p[0]-h.a[0])*u[0]+(p[1]-h.a[1])*u[1];tief=Math.max(tief,d-t,t-(6-d))}});
 for(const o of [C.M.walls[1],C.M.walls[3]])C.wallPieces(o,(i,pp)=>{zahl[o.id+i]=(zahl[o.id+i]||0)+1});
 C.scale=50;C.renderPlan();return{tief,zahl:Object.values(zahl),t:!!C.WT[w.type]}});
chk(v.t&&v.tief<.002,'Vorwand endet an der Wandfläche (höchstens '+(v.tief*1000).toFixed(1)+' mm darin)');
chk(v.zahl.every(n=>n<=2),'die Wand dahinter bleibt ganz: '+v.zahl);

// 6. Spiegelschrank vor dem Fenster: nur bei Überdeckung in Lage und Höhe
const f=await ev(()=>{const C=CAD,lese=()=>{C.checks();return C.CHK.filter(c=>/Spiegelschrank steht vor/.test(c[1])).map(c=>c[1])};C.setModel(C.blank());const lv=C.M.levels[0].id,R=window.R,P=[[0,0],[6,0],[6,5],[0,5]].map(R);
 C.addRoom(lv,P,'Bad','Wohnen','AW36');C.commit();const l=C.SYMB.symPlace(R([3,.1]),{s:'lavabo',rot:0}),e={id:C.nid('ZS'),lv,s:'lavabo',p:l.p,rot:l.rot};C.M.symb.push(e);C.commit();
 if(!e.ausst)C.ausst.setzen(e);C.commit();const o={id:C.nid('F'),kind:'fenster',wall:C.ausst.wand(e).F.w.id,t:3,w:1.2,h:1.3,sill:.9},r={spiegel:(e.ausst||[]).some(t=>t.k==='spiegel'),ohne:lese()};
 C.M.open.push(o);C.commit();r.vor=lese();o.sill=2;o.h=.3;C.commit();r.hoch=lese();o.sill=.9;o.h=1.3;o.t=1;C.commit();r.neben=lese();o.t=3;C.commit();
 C.checks();const c=C.CHK.find(c=>/Spiegelschrank steht vor/.test(c[1]));if(!c)return r;const F=C.hgFix.filter(([x])=>x.test(c[1]));r.n=F.length;r.t=F[0][1];F[0][2](c);C.commit();r.nach=lese();r.rest=(e.ausst||[]).length;return r});
chk(f.spiegel&&!f.ohne.length,'Waschtisch mit Spiegelschrank, ohne Fenster keine Meldung');
chk(f.vor.length===1&&/cm in der Breite und .* cm in der Höhe/.test(f.vor[0]),'davor: '+f.vor);
chk(!f.hoch.length&&!f.neben.length,'hohes Fenster und Fenster daneben: keine Meldung');
chk(f.n===1&&f.t==='Ohne Spiegelschrank'&&!f.nach.length&&f.rest>0,'«Beheben» lässt nur den Spiegelschrank weg');
console.log('errs',JSON.stringify(errs));await zu();process.exit(process.exitCode||(errs.length?1:0))})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,500)+'"]');process.exit(1)});
