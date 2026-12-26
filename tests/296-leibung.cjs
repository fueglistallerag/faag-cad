// Test 296 (mod:leibung, Probeausdruck 911, Christian 25.12.2026): Leibungsdämmung an Aussentür und Garagentor, Dämmung im Schnitt bis unter die Fensterbank
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let f=0;const ok=(c,t)=>{console.log((c?'  ok ':'  FEHLER ')+t);if(!c)f++};const W=ms=>p.waitForTimeout(ms);
await p.evaluate(()=>{const C=CAD;C.setModel(C.emptyModel?C.emptyModel():Object.assign(JSON.parse(JSON.stringify(C.M)),{walls:[],open:[],rooms:[],stairs:[],roof:null,symb:[],dims:[]}));const lv=C.M.levels[0].id;C.M.cur=lv;
 C.addWall(lv,[0,0],[10,0],'AW36');C.addWall(lv,[10,0],[10,8],'AW36');C.addWall(lv,[10,8],[0,8],'AW36');C.addWall(lv,[0,8],[0,0],'AW36');C.addWall(lv,[5,0],[5,8],'IB15');C.commit();
 const w=C.M.walls[0],iw=C.M.walls[4];C.M.open=C.M.open.filter(o=>o.wall!==w.id);const O=(id,wall,t,x)=>C.M.open.push(Object.assign({id,wall:wall.id,t,sill:0,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',tpl:'frei',kind:'tuer'},x));
 O('T91',w,2.5,{ea:'garage',typ:'sek',w:3,h:2.2});O('T92',w,6.5,{w:1,h:2.1});O('T93',w,8.6,{ea:'haustuer',w:1.4,h:2.1,st:.4,sts:'r'});O('T94',iw,4,{w:.9,h:2.1});
 O('F91',C.M.walls[1],3,{kind:'fenster',w:1.2,h:1.4,sill:.9});O('F92',C.M.walls[1],6,{kind:'fenster',w:1.2,h:1.4,sill:.9});C.ftypen.applyType(C.M.open.find(o=>o.id==='F92'),C.ftypen.typ('DKS'));C.commit()});await W(400);
const r=await p.evaluate(()=>{const C=CAD,o=id=>C.M.open.find(x=>x.id===id),w=C.M.walls[0],st=[],n=[];C.wallPieces(w,(i,q,m)=>{if(m.lb)st.push([m.lb[2].id,m.s[0],m.s[1]])},{lap:true});C.wallPieces(w,(i,q,m)=>{if(m.lb)n.push(1)});
 return{gt:C.lapO(o('T91')),at:C.lapO(o('T92')),ht:C.lapO(o('T93')),it:C.lapO(o('T94')),fe:C.lapO(o('F91')),st,n:n.length,w:o('T91').w}});
const near=(a,b)=>Math.abs(a-b)<1e-6;
ok(near(r.gt,.06)&&near(r.at,.1)&&near(r.ht,.1),'Tor 6 cm, Aussentür und Haustür 10 cm');
ok(r.it===0,'Innentür ohne Leibungsdämmung');ok(near(r.fe,await p.evaluate(()=>CAD.rbStd()-.02)),'Fenster unverändert (Rahmen − 2 cm sichtbar)');ok(r.w===3,'Rohmass bleibt');
ok(r.st.length===6&&r.n===0,'je Öffnung zwei Streifen vor dem Mauerwerk, nur in der Darstellung ('+r.st.length+'/'+r.n+')');
// Grundriss 1:50: Kette «fertiges Licht»
const pl=await p.evaluate(()=>{__cad.setView('plan');CAD.scale=50;CAD.chains=true;CAD.renderPlan();return[...document.querySelectorAll('#svg [data-w50="licht"]')].map(g=>g.textContent).join('|')});
ok(/62\.886/.test(pl)&&/127612/.test(pl)&&/88/.test(pl),'Kette: Tor fertig 2.88, Aussentür Durchgang 76, Haustür Durchgang 88 ('+pl.slice(0,80)+')');
// Schnitt durch Tor und Fenster
const cut=(a,b)=>p.evaluate(([a,b])=>{CAD.M.sec={a,b};__cad.setView('schnitt');CAD.scale=50;return CAD.elevData().cuts.map(c=>({m:c.mat,z0:c.z0,z1:c.z1,u0:c.u0,u1:c.u1,poly:c.poly,lb:c.lb,bank:c.bank,ft:c.ft}))},[a,b]);
let c=await cut([2.5,-2],[2.5,10]);// vor der Wand läuft die Dämmung von oben durch, unter dem Sturz liegt nur das Stück im Mauerwerk: zusammen lückenlos ab 2.14
const dT=c.filter(x=>x.m==='daemm'&&x.u1<4&&Math.abs(x.z0-2.14)<1e-3&&x.z1>2.2-1e-3).sort((a,b)=>a.u0-b.u0),luecke=dT.some((x,i)=>i&&x.u0-dT[i-1].u1>1e-3);
ok(dT.length&&!luecke&&dT[dT.length-1].u1-dT[0].u0>.3,'Schnitt am Tor: Dämmung 6 cm unter dem Sturz lückenlos über die ganze Wandtiefe');
ok(dT.some(x=>x.z1>2.4),'Schnitt am Tor: Dämmung vor der Wand in einem Stück bis unten');
for(const [id,n] of [['F91','Fenster ohne Typ'],['F92','Fenster mit Typ']]){const y=await p.evaluate(id=>CAD.M.open.find(o=>o.id===id).t,id);c=await cut([12,y],[-2,y]);const L=c.filter(x=>x.lb);ok(L.length>=1&&L.every(x=>x.z1<.9&&x.z1>.85),n+': Dämmung läuft bis unter die Fensterbank ('+L.map(x=>x.z1.toFixed(3)).join()+')')}
// Fassade und Eingabe
const fa=await p.evaluate(()=>{CAD.M.ans='sued';__cad.setView('ansicht');const i=CAD.elevData().items.find(i=>i.eao&&i.eao.id==='T91');return i&&[i.u1-i.u0,i.z1-i.z0]});
ok(fa&&near(fa[0],2.88)&&near(fa[1],2.14),'Fassade zeigt das fertige Licht '+JSON.stringify(fa));
await p.evaluate(()=>{__cad.setView('plan');CAD.select('T92')});await W(300);
await p.fill('#props [data-lbd]','4');await p.press('#props [data-lbd]','Tab');await W(300);ok(await p.evaluate(()=>CAD.lapO(CAD.M.open.find(o=>o.id==='T92')))===.04,'Dicke von Hand 4 cm');
await p.fill('#props [data-lbd]','0');await p.press('#props [data-lbd]','Tab');await W(300);ok(await p.evaluate(()=>CAD.lapO(CAD.M.open.find(o=>o.id==='T92'))===0&&!!document.querySelector('#props [data-lbd]')),'0 = ohne, Feld bleibt');
await p.fill('#props [data-lbd]','');await p.press('#props [data-lbd]','Tab');await W(300);ok(near(await p.evaluate(()=>CAD.lapO(CAD.M.open.find(o=>o.id==='T92'))),.1),'leer = Vorgabe');
// Alte Tür (ohne dg): 1.00 roh = 76 cm → Hinweis, «Beheben» nimmt 1.00 als Durchgang = 1.24 roh, 2.10 → 2.22 hoch; Haustür mit Seitenteil 88 cm ohne Hinweis
await p.evaluate(()=>{window.FX=(id,r)=>{const C=CAD,c=C.CHK.find(c=>c[2]===id&&r.test(c[1]));if(!c)return null;const t=C.hgFix.find(([q])=>q.test(c[1]))[2](c);C.commit();return t};window.OP=id=>CAD.M.open.find(o=>o.id===id)});
const h=await p.evaluate(()=>{const C=CAD,o=OP('T92'),F=()=>C.CHK.filter(c=>/Durchgang nur/.test(c[1])),a=F(),l0=C.tuerLicht(o),w0=o.w,t=FX('T92',/Durchgang nur/);return{n:a.length,id:a[0][2],l0,w0,t,w:o.w,h:o.h,dg:o.dg,l1:C.tuerLicht(o),ht:C.tuerLicht(OP('T93')),n1:F().length}});
ok(h.n===1&&h.id==='T92'&&near(h.l0,.76)&&h.w0===1,'Bestehende Tür bleibt 1.00 m roh, Hinweis: Durchgang 76 cm');ok(near(h.w,1.24)&&near(h.l1,1)&&near(h.h,2.22)&&h.dg===1&&h.n1===0,'Beheben: '+h.t);ok(near(h.ht,.88),'Haustür mit Seitenteil 88 cm: der Pfosten steht im Seitenteil, der doppelte Rahmen (6 cm) fällt weg');
// Eingabe = Durchgang: Eigenschaften, Mass im Plan, Schnellfeld, Vorlage; andere Dämmung → Durchgang bleibt
await p.evaluate(()=>CAD.select('T92'));await W(200);
ok(await p.evaluate(()=>/Durchgang Breite/.test(document.querySelector('#props').textContent)&&document.querySelector('#props [data-k="w"]').value==='100'),'Eigenschaften: «Durchgang Breite» 100');
await p.fill('#props [data-k="w"]','90');await p.press('#props [data-k="w"]','Tab');await W(300);let e=await p.evaluate(()=>[OP('T92').w,CAD.tuerLicht(OP('T92')),OP('T92').h]);ok(near(e[0],1.14)&&near(e[1],.9)&&near(e[2],2.22),'90 eingeben = 90 cm Durchgang, 1.14 m roh '+e);
await p.fill('#props [data-lbd]','4');await p.press('#props [data-lbd]','Tab');await W(300);e=await p.evaluate(()=>[OP('T92').w,CAD.tuerLicht(OP('T92')),OP('T92').h]);ok(near(e[0],1.02)&&near(e[1],.9)&&near(e[2],2.16),'4 cm Dämmung: Durchgang bleibt 90, roh 1.02 '+e);
await p.fill('#props [data-lbd]','');await p.press('#props [data-lbd]','Tab');await W(300);
e=await p.evaluate(()=>{const C=CAD,o=OP('T92'),x=[];__cad.setView('plan');C.scale=50;C.select(null);const s0=C.pv.s;C.pv.s=150;C.renderPlan();const t=()=>[...new Set([...C.svg.querySelectorAll('[data-tx="o:T92:w"]')].map(t=>t.parentNode))].map(g=>[...g.querySelectorAll('text')].map(t=>t.textContent).join('|')).join('|');x.push(t());C.scale=100;C.renderPlan();x.push(t());C.scale=50;C.pv.s=s0;C.renderPlan();x.push([...C.svg.querySelectorAll('[data-w50="licht"]')].map(g=>g.textContent).join('/'));return x});
ok(/LD 90/.test(e[0])&&/roh 1\.14\/2\.22/.test(e[0]),'1:50: «LD 90», 2.10 und roh 1.14/2.22 '+e[0]);ok(/90/.test(e[1])&&!/roh|LD/.test(e[1]),'1:100: nur 90/2.10 '+e[1]);ok(/129012/.test(e[2]),'Kette 12 | 90 | 12');
e=await p.evaluate(()=>{const C=CAD,w=C.M.walls[2];C.M.open=C.M.open.filter(o=>o.wall!==w.id);const R=[C.placeOpening(w,'tuer','T90',3),C.placeOpening(w,'tuer','frei',7.5,{w:.9,h:2.1}),C.placeOpening(C.M.walls[4],'tuer','T90',6.5)];if(R.some(r=>r.err))return R.map(r=>r.err);const [a,b,c]=R.map(r=>r.o);C.commit();const r=[a.w,a.h,a.dg,b.w,b.h,b.dg||0,c.w,c.h,c.dg||0];C.M.open=C.M.open.filter(o=>![a,b,c].includes(o));C.commit();return r});
ok(near(e[0],1.14)&&near(e[1],2.22)&&e[2]===1,'Vorlage 90/210 in der Aussenwand: roh 1.14/2.22 '+JSON.stringify(e));ok(e[3]===.9&&e[4]===2.1&&!e[5],'übernommenes Mass aus einem Plan bleibt roh');ok(near(e[6],.98)&&e[8]===1,'Vorlage 90/210 in der Innenwand: roh 98 '+e[6]);
// Garagentor: fertige Höhe 2.12⁵ ist ein Mindestmass
e=await p.evaluate(()=>{const C=CAD,o=OP('T91');o.h=2.125;C.commit();const h0=o.h,w0=o.w,t=FX('T91',/Tor fertig nur/),r=[h0,t,o.h,C.tuerMass(o,'h'),o.w===w0,C.CHK.some(c=>c[2]==='T91'&&/Tor fertig/.test(c[1]))];o.leibd=.1;const f=[];o.h=2.125+.1;C.commit();f.push(C.CHK.some(c=>c[2]==='T91'&&/Tor fertig/.test(c[1])));delete o.leibd;o.h=2.185;C.commit();return r.concat(f)});
ok(e[0]===2.125&&near(e[2],2.185)&&near(e[3],2.125)&&e[4]&&!e[5],'Tor: '+e[1]+' Breite unverändert');ok(!e[6],'dickere Dämmung, Sturz höher: keine Meldung');
// Gang links und rechts begrenzt: Wand bei x=6.2
e=await p.evaluate(()=>{const C=CAD,o=OP('T92'),lv=C.M.levels[0].id;C.M.open=C.M.open.filter(q=>q.id!=='T93');C.addWall(lv,[6.24,0],[6.24,8],'IB15');delete o.leibd;delete o.dg;o.hinge='l';o.w=1;o.h=2.1;o.t=5.62;C.commit();
 const D=C.oDist(o),r={D:D.right-D.left,p:[C.tuerPlatz(o,.1),C.tuerPlatz(o,.04)],m:C.CHK.filter(c=>c[2]==='T92'&&/Durchgang nur/.test(c[1])).map(c=>c[1])};r.t=FX('T92',/Durchgang nur/);r.o=[o.w,C.tuerLicht(o),o.leibd,o.h];
 delete o.leibd;o.dg=1;o.w=1.14;o.t=5.62;C.commit();r.z=C.CHK.filter(c=>c[2]==='T92'&&/zu breit/.test(c[1])).map(c=>c[1]);r.t2=FX('T92',/zu breit/);r.o2=[o.w,C.tuerLicht(o),o.leibd];r.n=C.CHK.filter(c=>c[2]==='T92'&&/zu breit|Durchgang nur/.test(c[1])).length;return r});
ok(e.m.length===1&&near(e.o[0],1.04)&&near(e.o[1],.8)&&e.o[2]==null&&near(e.o[3],2.22),'enge Stelle, bestehende Tür: '+e.t);
ok(e.z.length===1&&/zu breit .*höchstens 80 cm, mit 4 cm Leibungsdämmung haben 86 cm/.test(e.z[0])&&e.n===0,'zu breit eingegeben: '+e.z[0]+' → '+e.t2);
e=await p.evaluate(()=>{const C=CAD,o=OP('T92');delete o.leibd;o.dg=1;o.w=.85+.24;o.t=5.62;C.commit();o.h=2.22;C.commit();const t=FX('T92',/zu breit/);return[t,o.w,C.tuerLicht(o),o.leibd,C.tuerMass(o,'h')]});
ok(near(e[1],.97)&&near(e[2],.85)&&e[3]===.04&&near(e[4],2.1),'mit 4 cm geht es: '+e[0]);
// Innentüren: gleiche Rechnung, überall mind. 80 cm Durchgang (Christian 25.12.2026)
e=await p.evaluate(()=>{const C=CAD,lv=C.M.cur;const wd=(x,L=4)=>{const w={id:C.nid('W'),lv,a:[x,40],b:[x+L,40],type:'IW15'};C.M.walls.push(w);return w},T=(w,t,b,x={})=>{const o=Object.assign({id:C.nid('T'),kind:'tuer',tpl:'T80',wall:w.id,t,w:b,h:2,sill:0,mat:'Holz',lage:'mw',hinge:'l',swing:'in'},x);C.M.open.push(o);return o};
 const a=T(wd(0),2,.8),b=T(wd(10),2,.9,{h:2.1}),c=T(wd(20),2,.75,{art:'durchbruch',tpl:'frei',h:2.1}),d=T(wd(30),2,.6,{art:'durchbruch',tpl:'frei',h:.6,sill:1}),s=T(wd(40),2,.88,{ft:'STZ88',tpl:'FT_STZ88',h:2.14}),g=T(wd(50,1),.5,.8);C.commit();
 const D=[a,b,c,d,s].map(o=>C.durchgang(o)),re=/Durchgang nur/,M=()=>C.CHK.filter(k=>re.test(k[1])).map(k=>k[2]),m=M(),msg=C.CHK.find(k=>k[2]===a.id&&re.test(k[1]));
 const fx=o=>{const k=C.CHK.find(k=>k[2]===o.id&&re.test(k[1]));const t=C.hgFix.find(([q])=>q.test(k[1]))[2](k);C.commit();return t};const w0=a.w,ta=fx(a),tc=fx(c),tg=fx(g);const n=M();
 return{D,m:[a,b,c,d,s].map(o=>m.includes(o.id)),msg:msg&&msg[1],w0,ta,aw:a.w,ah:a.h,tc,cw:c.w,tg,gw:g.w,n:[a,b,c].map(o=>n.includes(o.id))}});
ok(near(e.D[0],.72)&&near(e.D[1],.82)&&near(e.D[2],.75)&&e.D[3]===null&&near(e.D[4],.8),'Durchgang: 80 roh 72, 90 roh 82, Durchbruch wie gezeichnet, Wandöffnung keiner, Stahlzarge 88 gibt 80 '+JSON.stringify(e.D));
ok(e.m.join()==='true,false,true,false,false'&&/72 cm \(0\.80 m roh, Zarge 4 cm je Seite\), mind\. 80 cm/.test(e.msg),'gemeldet wird nur, was darunter liegt: '+e.msg);
ok(near(e.w0,.8)&&near(e.aw,.88)&&near(e.ah,2.04)&&near(e.cw,.8)&&!e.n.some(Boolean),'erst «Beheben» verbreitert: '+e.ta+' / '+e.tc);
ok(/^Geht nicht/.test(e.tg)&&near(e.gw,.8)||near(e.gw,.88),'kurze Wand: '+e.tg);
console.log('errs',JSON.stringify(errs));if(f||errs.length)process.exitCode=1;await zu()})();
