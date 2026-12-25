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
ok(r.it===0,'Innentür ohne Leibungsdämmung');ok(near(r.fe,.05),'Fenster unverändert 5 cm');ok(r.w===3,'Rohmass bleibt');
ok(r.st.length===6&&r.n===0,'je Öffnung zwei Streifen vor dem Mauerwerk, nur in der Darstellung ('+r.st.length+'/'+r.n+')');
// Grundriss 1:50: Kette «fertiges Licht»
const pl=await p.evaluate(()=>{__cad.setView('plan');CAD.scale=50;CAD.chains=true;CAD.renderPlan();return[...document.querySelectorAll('#svg [data-w50="licht"]')].map(g=>g.textContent).join('|')});
ok(/2\.88/.test(pl)&&/80/.test(pl)&&/1\.20/.test(pl),'Kette fertiges Licht: Tor 2.88, Tür 80, Haustür 1.20 ('+pl.slice(0,80)+')');
// Schnitt durch Tor und Fenster
const cut=(a,b)=>p.evaluate(([a,b])=>{CAD.M.sec={a,b};__cad.setView('schnitt');CAD.scale=50;return CAD.elevData().cuts.map(c=>({m:c.mat,z0:c.z0,z1:c.z1,u0:c.u0,u1:c.u1,poly:c.poly,lb:c.lb,bank:c.bank,ft:c.ft}))},[a,b]);
let c=await cut([2.5,-2],[2.5,10]);ok(c.some(x=>x.m==='daemm'&&Math.abs(x.z1-2.2)<1e-3&&Math.abs(x.z0-2.14)<1e-3&&x.u1-x.u0>.3),'Schnitt am Tor: Dämmung 6 cm unter dem Sturz über die ganze Wandtiefe');
for(const [id,n] of [['F91','Fenster ohne Typ'],['F92','Fenster mit Typ']]){const y=await p.evaluate(id=>CAD.M.open.find(o=>o.id===id).t,id);c=await cut([12,y],[-2,y]);const L=c.filter(x=>x.lb);ok(L.length>=1&&L.every(x=>x.z1<.9&&x.z1>.85),n+': Dämmung läuft bis unter die Fensterbank ('+L.map(x=>x.z1.toFixed(3)).join()+')')}
// Fassade und Eingabe
const fa=await p.evaluate(()=>{CAD.M.ans='sued';__cad.setView('ansicht');const i=CAD.elevData().items.find(i=>i.eao&&i.eao.id==='T91');return i&&[i.u1-i.u0,i.z1-i.z0]});
ok(fa&&near(fa[0],2.88)&&near(fa[1],2.14),'Fassade zeigt das fertige Licht '+JSON.stringify(fa));
await p.evaluate(()=>{__cad.setView('plan');CAD.select('T92')});await W(300);
await p.fill('#props [data-lbd]','4');await p.press('#props [data-lbd]','Tab');await W(300);ok(await p.evaluate(()=>CAD.lapO(CAD.M.open.find(o=>o.id==='T92')))===.04,'Dicke von Hand 4 cm');
await p.fill('#props [data-lbd]','0');await p.press('#props [data-lbd]','Tab');await W(300);ok(await p.evaluate(()=>CAD.lapO(CAD.M.open.find(o=>o.id==='T92'))===0&&!!document.querySelector('#props [data-lbd]')),'0 = ohne, Feld bleibt');
await p.fill('#props [data-lbd]','');await p.press('#props [data-lbd]','Tab');await W(300);ok(near(await p.evaluate(()=>CAD.lapO(CAD.M.open.find(o=>o.id==='T92'))),.1),'leer = Vorgabe');
// Durchgang zwischen den Rahmen: 1.00 roh = 76 cm → Hinweis, «Beheben» auf 1.20 roh; Haustür mit Seitenteil 1.40 = 82 cm ohne Hinweis
const h=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(o=>o.id==='T92'),F=()=>C.CHK.filter(c=>/Durchgang nur/.test(c[1])),a=F(),l0=C.tuerLicht(o),x=C.hgFix.find(([r])=>r.test(a[0][1])),t=x[2](a[0]);C.commit();return{n:a.length,id:a[0][2],l0,t,w:o.w,l1:C.tuerLicht(o),ht:C.tuerLicht(C.M.open.find(o=>o.id==='T93')),n1:F().length,tpl:C.TTPL.some(t=>t.w===1.2)}});
ok(h.n===1&&h.id==='T92'&&near(h.l0,.76),'Hinweis bei 1.00 m roh: Durchgang 76 cm');ok(h.w===1.2&&near(h.l1,.96)&&h.n1===0,'Beheben: '+h.t);ok(near(h.ht,.82)&&h.tpl,'Haustür mit Seitenteil 82 cm, Vorlage 1.20 vorhanden');
// Gang 1.06 m breit, Querwand 8 cm neben der rohen Öffnung: der Anschlag zählt ab Band (Rahmen 12 cm), «Beheben» nimmt das grösste Mass, das Platz hat und keine neue Meldung bringt
const q=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(o=>o.id==='T92');o.w=1;o.t=5.655;C.commit();const F=r=>C.CHK.filter(c=>c[2]==='T92'&&r.test(c[1])),N=/Anschlag nur|geht nur/,a=F(/Durchgang nur/),n0=F(N).length,an=C.anschlag(o),t=C.hgFix.find(([r])=>r.test(a[0][1]))[2](a[0]);C.commit();return{t,w:o.w,an,n0,n1:F(N).map(c=>c[1])}});
ok(near(q.an,.188)&&q.n0===0,'Anschlag ab Band: '+q.an);ok(q.w===1.04&&!q.n1.length,'Enge Stelle: '+q.t+JSON.stringify(q.n1));
console.log('errs',JSON.stringify(errs));if(f||errs.length)process.exitCode=1;await zu()})();
