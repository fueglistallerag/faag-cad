// Zeichnungen bleiben ganz auf dem Blatt (mod/blattpass.js) und die Dämmung trennt die durchlaufende Decke (mod/deckenband.js), Christian 25.12.2026
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});const ok=(b,t)=>{if(!b)errs.push('FEHLER '+t);console.log((b?'ok  ':'FEHLER ')+t)};
await p.evaluate(()=>{const C=CAD,D=C.detailplan,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 for(const [id,s,ty] of [['ZS1','wc',y0+.45],['ZS2','lavabo',y0+1.25],['ZS3','dusche',y1-.45]]){const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false},b=C.SYMB.geoS(e).box;e.p=[x1-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)}C.commit();for(const r of C.nasszelle.raeume())C.nasszelle.plan(r);D.plan('t');D.plan('d')});
await p.waitForTimeout(500);
// alle Blätter: frisch aufgeteilt passt alles; mit alter, zu knapper Lage teilt sich das Blatt beim Öffnen selbst neu auf
const A=await p.evaluate(()=>{const C=CAD,o=[];for(const S of C.sheets()){if(!S.nz&&!S.dp)continue;const k=S.nz?'nzs':'dps';C.M.curSheet=S.id;C.viewMode='layout';C.renderPlan();const frisch=C.blattpass.mass(S).o.length;
 for(const v of S.vps)v.y-=40;S[k]=C.z20.sig(S);const alt=C.blattpass.mass(S).o.length;C.commit();C.renderPlan();const B=C.blattpass.mass(S),[W,H]=C.shDim(S);o.push({n:S.name,frisch,alt,neu:B.o.length,rand:B.B.every(b=>b.x0>=5&&b.y0>=5&&b.x1<=W-5&&b.y1<=H-5),sig:C.z20.sig(S)===S[k]})}return o});
ok(A.length>=3&&A.some(a=>/Nasszelle/.test(a.n))&&A.some(a=>/Treppe/.test(a.n)),A.length+' Detailblätter: '+A.map(a=>a.n).join(', '));
for(const a of A)ok(!a.frisch&&a.alt>0&&!a.neu&&a.rand&&a.sig,`${a.n}: frisch ${a.frisch}, alte Lage ${a.alt} über dem Rand, beim Öffnen neu aufgeteilt ${a.neu}`);
// von Hand verschoben: bleibt, Prüfung meldet, «Beheben» teilt neu auf
const V=await p.evaluate(()=>{const C=CAD,S=C.sheets().find(s=>s.nz);C.M.curSheet=S.id;S.vps[0].y=20;C.commit();C.renderPlan();C.blattFit(S);const y=S.vps[0].y;C.checks();const c=C.CHK.find(q=>q[2]===S.id),F=c&&C.hgFix.find(f=>f[0].test(c[1]));const t=c&&c[1],r=F&&F[2](c);C.commit();C.renderPlan();C.checks();return{y,t,k:F&&F[1],r,y2:S.vps[0].y,rest:C.CHK.filter(q=>q[2]===S.id).length}});
ok(V.y===20,'von Hand verschoben bleibt stehen');ok(/ragt oben über den Rand/.test(V.t||''),'Prüfung: '+V.t);ok(V.k==='Blatt neu aufteilen'&&V.y2>20&&!V.rest,'Beheben: '+V.r);
// Planblatt: nur melden, Einpassen rückt hinein
const P=await p.evaluate(()=>{const C=CAD,S=C.newSheet('A1');C.vpAdd('l:'+C.M.levels[0].id,[60,30]);const v=S.vps[0];C.commit();C.renderPlan();const x=v.x,m=C.blattpass.mass(S).o.map(q=>q[1]).join();const r=C.blattpass.beheben(S.id);return{x,m,r,n:C.blattpass.mass(S).o.length}});
ok(P.x===60&&/ragt/.test(P.m)&&!P.n,'Planblatt: '+P.m+' / '+P.r);
// Dämmband
const D=await p.evaluate(()=>{const b=(o)=>({mat:'beton',z0:2.4,z1:2.68,...o}),t=(u0,u1)=>({mat:'ub',thin:1,u0,u1,z0:2.72,z1:2.78}),d=()=>({mat:'daemm',u0:3,u1:3.16,z0:0,z1:2.8}),run=c=>{CAD.deckenband({E:{cut:1},cuts:c});return c};
 const a=run([b({u0:0,u1:3}),b({u0:3.16,u1:8}),d(),t(0,3),t(3.16,8)]),e=run([b({u0:0,u1:3}),d()]);return{a,e}});
const kp=D.a.find(c=>c.kpa),bo=D.a.filter(c=>c.thin),un=D.a.find(c=>c.mat==='daemm'&&!c.kpa);
ok(kp&&kp.z0===2.4&&kp.z1===2.68&&kp.kpaL.art==='kpa','Kragplattenanschluss füllt die Decke zwischen beiden Teilen');ok(un.z1===2.4,'Dämmung der Wand schliesst an UK Decke an');ok(bo.length===1&&bo[0].u1===8,'Bodenaufbau darüber läuft durch');
ok(D.e.length===2&&D.e[1].z1===2.8,'Aussenwand am Deckenrand: Dämmung läuft vor der Deckenstirn durch');
await p.screenshot({path:'/tmp/294.png'});console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,500)+'"]');process.exit(1)});
