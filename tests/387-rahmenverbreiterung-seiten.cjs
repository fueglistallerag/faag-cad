// Test 387 (mod:rahmenverb, Christian 26.12.2026 «Rahmenverbreiterung einstellen»): auch links, rechts und unten. Das Fenster bleibt
// gleich gross und am gleichen Ort, die Öffnung wächst; Grundriss, Schnitt, Fassade, 3D, Fensterplan, Liste und Mengen gehen mit
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>console.log((c?'  ok ':'  FEHLER ')+t);const W=ms=>p.waitForTimeout(ms);const near=(a,b,e=1e-3)=>Math.abs(a-b)<e;
await p.evaluate(()=>{const C=CAD,M=C.M,lv=M.levels[0];for(const k of ['walls','open','rooms','stairs'])M.store[k].length=0;M.levels.length=1;M.roof=null;C.buildView();M.cur=lv.id;lv.h=2.8;
 C.addWall(lv.id,[0,0],[10,0],'AW36');C.addWall(lv.id,[10,0],[10,8],'AW36');C.addWall(lv.id,[10,8],[0,8],'AW36');C.addWall(lv.id,[0,8],[0,0],'AW36');C.commit();
 const O=(id,t,x)=>M.store.open.push(Object.assign({id,wall:M.walls[0].id,t,sill:.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',tpl:'frei',kind:'fenster',w:1.2,h:1.2},x));O('F1',2.5);O('F2',6,{ft:'DKS',fl:2,w:1.4});O('F3',8.3,{sill:0,h:2.2,w:.9});C.buildView();C.commit()});await W(500);
const F=id=>p.evaluate(id=>{const C=CAD,o=C.M.open.find(o=>o.id===id),f=C.fenL(o),I=C.infC.get(o.wall);return{w:o.w,h:o.h,t:o.t,sill:o.sill,l:o.rvl||0,r:o.rvr||0,u:o.rvu||0,o:o.rvo||0,f:{w:f.w,h:f.h,t:f.t,sill:f.sill},lap:C.lapO(o),S:C.rahmenverb.seiten(o)}},id);
const setz=async(id,n,v)=>{await p.evaluate(id=>CAD.select(id),id);await W(250);await p.fill(`#props [data-rv="${n}"]`,String(v));await p.keyboard.press('Tab');await W(350);return F(id)};
await p.evaluate(()=>__cad.setView('plan'));
// 1. Eingabe: Fenster bleibt am Ort
for(const id of ['F1','F2']){const a=await F(id);await setz(id,'links',6);await setz(id,'rechts',10);const b=await setz(id,'unten',12);
 ok(near(b.w,a.w+.16)&&near(b.h,a.h+.12)&&near(b.sill,a.sill-.12)&&near(b.S.links,.06)&&near(b.S.rechts,.1)&&near(b.S.unten,.12),`${id}: Öffnung wächst um 16 cm in der Breite und 12 cm nach unten`);
 ok(['w','h','t','sill'].every(k=>near(b.f[k],a.f[k])),`${id}: das Fenster selbst bleibt gleich gross und am gleichen Ort`)}
// von aussen gesehen: die Südfassade zeigt links die 6 cm
const an=await p.evaluate(()=>{const C=CAD;C.M.ans='sued';__cad.setView('ansicht');C.scale=50;return C.elevData().items.filter(i=>i.t==='w').map(i=>({id:i.o.id,u0:i.u0,u1:i.u1,z0:i.z0,z1:i.z1,l0:i.l0,l1:i.l1,un:i.un}))});
{const a=an.find(i=>i.id==='F1'),f=await F('F1');ok(near(a.l0,f.lap+.06)&&near(a.l1,f.lap+.1)&&near(a.u1-a.u0,1.2-2*f.lap)&&near(a.z0,.9)&&a.un.every(v=>Math.abs(v)<1e-6),'Fassade: links 6, rechts 10 cm unter der Dämmung, sichtbares Fenster unverändert '+JSON.stringify(a))}
// 2. Grundriss: volle Holzstücke neben dem Rahmen, mit und ohne Typ, 1:50 und 1:100
for(const sc of [50,100]){const n=await p.evaluate(sc=>{__cad.setView('plan');CAD.scale=sc;CAD.renderPlan();return document.querySelectorAll('#svg [data-rv="plan"]').length},sc);ok(n===4,`Grundriss 1:${sc}: vier seitliche Verbreiterungen (${n})`)}
const lk=await p.evaluate(()=>{CAD.scale=50;CAD.chains=true;CAD.renderPlan();return[...document.querySelectorAll('#svg [data-w50="licht"]')].map(g=>g.textContent).join('|')});
ok(/12(1\.08|108)16/.test(lk)&&/12(1\.28|128)16/.test(lk),'Kette fertiges Licht: 12 | 1.08 | 16 und 12 | 1.28 | 16 ('+lk+')');
const dt=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F1');return[CAD.d50.lapSe(o,'l'),CAD.d50.lapSe(o,'r')].sort()});ok(near(dt[1]-dt[0],.04),'Überdeckung je Seite verschieden');
// 3. Schnitt: unten Holz unter dem Fenster, Dämmung davor bis zur Fensterbank; Schnitt durch die seitliche Verbreiterung zeigt volles Holz
const schnitt=t=>p.evaluate(t=>{const C=CAD;C.M.sec={a:[t,-2],b:[t,3]};__cad.setView('schnitt');C.scale=50;C.renderPlan();return C.elevData().cuts.filter(c=>!c.thin).map(c=>{const P=c.poly;return{m:c.mat,z0:P?Math.min(...P.map(q=>q[1])):c.z0,z1:P?Math.max(...P.map(q=>q[1])):c.z1,u0:P?Math.min(...P.map(q=>q[0])):c.u0,u1:P?Math.max(...P.map(q=>q[0])):c.u1}})},t);
for(const [id,t] of [['F1',2.5],['F2',6.2]]){const c=(await schnitt(t)).filter(x=>x.u1<3);ok(c.some(x=>x.m==='frame'&&near(x.z0,.78)&&near(x.z1,.9)),`${id}: Verbreiterung unten im Schnitt 0.78 bis 0.90`);
 ok(c.some(x=>x.m==='daemm'&&x.z1>.84&&x.z1<.9&&x.z0<.61),`${id}: Dämmung davor bis unter die Fensterbank ${JSON.stringify(c.filter(x=>x.m==='daemm').map(x=>[x.u0,x.u1,x.z0,x.z1]))}`);ok(c.some(x=>x.m==='glas'&&x.z0>.9&&x.z1<2.1),`${id}: Glas am gleichen Ort`)}
for(const id of ['F1','F2']){const f=await F(id),t=f.f.t+f.f.w/2+f.r/2,c=(await schnitt(t)).filter(x=>x.u1<3);ok(!c.some(x=>x.m==='glas')&&c.some(x=>x.m==='frame'&&near(x.z0,.78)&&near(x.z1,2.1)),`${id}: Schnitt durch die seitliche Verbreiterung zeigt volles Holz, kein Glas`)}
// 4. Fensterplan, Liste, Mengen
const T=await p.evaluate(()=>{const s=document.createElement('div');s.innerHTML=CAD.renderVP({id:'x',v:'fen:380',sc:50}).inner;const L=CAD.listen.LISTS;const rows=L.fensterpos.rows();const M=CAD.mengen.mengen();return{t:s.textContent,typ:rows.map(r=>r.v.typ).join('|'),nx:CAD.rahmenverb.stuecke(CAD.M.open.find(o=>o.id==='F1')),M:M.filter(r=>/Rahmenverb/.test(r.text)).map(r=>[r.text,r.menge])}});
ok(/unten 12 cm, links 6 cm, rechts 10 cm/.test(T.t),'Fensterplan nennt unten, links, rechts');ok(/Rahmenverbreiterung unten 12 cm, links 6 cm, rechts 10 cm/.test(T.typ),'Fensterliste und Devis nennen sie');
ok(T.nx.length===3&&near(T.nx[0][1],1.36)&&near(T.nx[1][1],1.2)&&T.M.some(r=>/12 cm/.test(r[0])&&r[1]>1.3),'Mengen: Laufmeter je Breite '+JSON.stringify(T.nx)+' '+JSON.stringify(T.M));
// 5. Grenzen
let f=await setz('F1','unten',200);ok(near(f.sill,0)&&near(f.u,.9)&&near(f.f.sill,.9),'unten höchstens bis zum Boden');f=await setz('F1','unten',0);ok(near(f.sill,.9)&&near(f.h,1.2)&&!f.u,'0 = ohne, Brüstung wieder wie vorher');
f=await setz('F3','unten',5);ok(!f.u&&near(f.h,2.2),'Fenstertür: unten nicht einstellbar, bleibt wie sie ist');
const v=await F('F3');f=await setz('F3','rechts',300);ok(near(f.f.t,v.f.t)&&near(f.f.w,.9)&&f.w>.9&&f.t+f.w/2<10,'zu breit: endet, wo Platz ist, das Fenster rutscht nicht weg ('+f.r.toFixed(3)+'/'+f.l.toFixed(3)+')');
// 6. Wand umdrehen: von aussen gesehen bleibt links links; Typwechsel und oben zusammen
const m=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(o=>o.id==='F2'),a=C.rahmenverb.seiten(o);C.rahmenverb.tausch(o);const b=C.rahmenverb.seiten(o);C.rahmenverb.tausch(o);const w0=C.fenL(o).w;C.ftypen.applyType(o,C.ftypen.typ('DKS'));const T=C.ftypen.typ('DKS');return{a,b,w:C.fenL(o).w-T.w,h:C.fenL(o).h-T.h,s:C.fenL(o).sill-T.sill}});
ok(near(m.a.links,m.b.rechts)&&near(m.a.rechts,m.b.links),'Tausch der Seiten beim Umdrehen');ok(near(m.w,0)&&near(m.h,0)&&near(m.s,0),'Typwechsel: Fenster hat das Mass des Typs, Verbreiterungen kommen dazu');
f=await setz('F1','cm',10);ok(near(f.f.w,1.2)&&near(f.f.h,1.2)&&near(f.o,.1),'oben zusammen mit den Seiten');
const g=await p.evaluate(()=>{__cad.setView('3d');return CAD.pick.length});ok(g>0,'3D baut');
console.log('errs',JSON.stringify(errs));await zu()})();
