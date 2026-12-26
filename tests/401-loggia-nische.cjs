// Test 401 (mod:loggia, Christian 26.12.2026, 911: «Brüstung bei Loggia fehlt. Loggia ist auch komplett rausgefallen und es hat keine
// Raumbezeichnung mehr. Die Brüstung hört einfach auf.»): offene Nische im OG, Terrasse der Attika darüber gezogen. Erfundenes Haus.
// Geprüft: Loggia mit Name und Fläche auch beim Öffnen einer bestehenden Zeichnung, beide Brüstungen geschlossen (Grundriss, Fassade, Schnitt, 3D),
// grosse gezogene Fläche schluckt die Loggia nicht, Löschen bleibt, Zumauern, benannter Raum mit offener Kante bleibt und wird gemeldet.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);let bad=0;const ok=(c,m)=>{console.log((c?'  ok ':'FEHLER ')+m);if(!c)bad++};
const haus=(ext,attika=true)=>ev(async([ext,attika])=>{const C=CAD,M=C.M,st=M.store;await C.raum5.bereit();const ty=Object.keys(C.WT),AW=ty.find(k=>/^AW/.test(k)),IW=ty.find(k=>/^IW|^IB/.test(k));
 M.levels.splice(0,M.levels.length,{id:'EG',name:'Erdgeschoss',z:0,h:2.8},{id:'OG',name:'Obergeschoss',z:2.8,h:2.8},...(attika?[{id:'AT',name:'Attika',z:5.6,h:2.8}]:[]));
 for(const k of ['walls','rooms','open','stairs','terrasse','gelaender','symb','dims','texts','fallrohr'])if(Array.isArray(st[k]))st[k]=[];M.huelle={done:[]};M.kamine=[];
 let n=0;const W=(id,lv,a,b,t)=>st.walls.push({id:id||'X'+(++n),lv,a,b,type:t||AW,ph:'n'});const Q=[[0,0],[17.6,0],[17.6,7],[0,10.4]];
 for(let k=0;k<4;k++)W('','EG',Q[k],Q[(k+1)%4]);
 W('WS','OG',[0,0],[1.03,0]);W('WF','OG',[6.9,0],Q[1]);for(let k=1;k<4;k++)W('','OG',Q[k],Q[(k+1)%4]);W('','OG',[6.9,0],[6.9,3.6]);W('','OG',[0,3.6],[6.9,3.6]);W('WI','OG',[12.8,0],[12.8,8],IW);
 if(attika){const A=[[4.9,3.2],[17.4,3.2],[17.4,7],[4.9,9.4]];for(let k=0;k<4;k++)W('','AT',A[k],A[(k+1)%4]);
  st.terrasse=[{id:'GT1',lv:'AT',belag:'platten',rand:'bruestung',auf:.3,abs:.03,tief:1,gef:1.5,fix:1,...(ext?{ext}:{})}]}
 M.roof=Object.assign(M.roof||{},{typ:'flach',d4:1,t4:'flach',vor:0,vk:[],df:[],dicke:.41});M.cur='OG';
 localStorage.setItem('bzcad-proto-v4',C.snap())},[ext,attika]);
const laden=async()=>{await p.reload();await p.waitForFunction(()=>window.__cadStart&&CAD.raum5&&CAD.raum5.aktiv,null,{timeout:40000});await W(1500)};
const lg=(x0=1.1)=>ev(x0=>{const C=CAD,r=C.M.rooms.filter(r=>/Loggia/.test(r.name)),A=C.huelle.ana(),q=(lv,x,y)=>A.terr.some(t=>t.hi.id===lv&&((k=>k>=0&&t.set[k])(A.at([x,y]))));
 // Brüstung auf der Fassadenflucht: überall Körper zwischen x0 und x1
 const bru=(lv,x0,x1)=>{const P=A.terr.filter(t=>t.hi.id===lv).flatMap(t=>{const g=C.tuer5.bruGeo(t);return t.s.rand==='bruestung'&&g?g.koerper:[]});let l=0;for(let x=x0;x<x1;x+=.02)if(!P.some(R=>C.inPoly([x,0],R[0].slice(0,-1))))l++;return l*.02};
 return{n:r.length,A:r[0]?+Math.abs(C.polyArea(r[0].poly)).toFixed(2):0,fix:r[0]&&r[0].nameFix,boden:q('OG',3,1.8),decke:q('AT',3,1.8),brO:bru('OG',x0,6.6),brA:bru('AT',.1,17.4),chk:C.CHK.map(c=>c[1])}},x0);
const plan=async l=>{await ev(l=>{CAD.M.cur=l;window.__cad.setView('plan')},l);await W(500);return ev(()=>document.querySelector('#plan svg, svg#svg').textContent)};
// 1. bestehende Zeichnung ohne Raum in der Nische, Terrasse darüber gezogen
await haus([[0.2,0.2,6.9,3.6]]);await laden();let r=await lg();console.log('  ',JSON.stringify({...r,chk:0}));
ok(r.n===1&&r.fix===1&&Math.abs(r.A-6.564*3.264)<.3,'Loggia beim Öffnen als Raum da, '+r.A+' m²');ok(r.boden&&r.decke,'Boden der Loggia und Terrasse darüber');
ok(r.brO<.03,'Brüstung der Loggia geschlossen, Lücke '+r.brO.toFixed(2)+' m');ok(r.brA<.03,'Brüstung der Terrasse darüber geschlossen, Lücke '+r.brA.toFixed(2)+' m');
ok(/Loggia/.test(await plan('OG')),'Raumstempel im Grundriss');ok(!r.chk.some(c=>/ohne Absturzsicherung|ohne Raum/.test(c)),'keine Meldung Absturzsicherung');
await ev(()=>{CAD.M.ans='sued';window.__cad.setView('ansicht')});await W(600);ok(await ev(()=>(document.querySelector('#svg').textContent.match(/Brüstung 1\.00/g)||[]).length>=2),'Fassade: beide Brüstungen 1.00 m');
ok(await ev(()=>{const S=CAD.secGet();S.a=[4,-3];S.b=[4,13];window.__cad.setView('schnitt');const T=CAD.elevData();return T.cuts.some(c=>c.z0<3.2&&c.z1>3.6&&/beton|mauer/.test(c.mat))||/Brüstung 1\.00/.test(document.querySelector('#svg').textContent)}),'Schnitt: Brüstung der Loggia geschnitten');
const mg=await ev(()=>CAD.mengen.mengen().filter(z=>/Brüstung massiv/.test(JSON.stringify(z))).map(z=>JSON.stringify(z)));console.log('  ',mg);const lm=mg.map(z=>JSON.parse(z)).reduce((o,z)=>({...o,[z.lv]:z.menge}),{});ok(Math.abs(lm.OG-5.7)<.35&&lm.AT>33&&lm.AT<37,'Mengen: Brüstung in Laufmetern');
// 3D: von aussen trifft ein Strahl auf halber Brüstungshöhe die Brüstung, auf Augenhöhe erst die Rückwand
await ev(()=>window.__cad.setView('d3'));await W(1500);const strahl=z=>ev(z=>{const T=CAD.THREE,m=CAD.model3;m.updateMatrixWorld(true);const b=new T.Box3().setFromObject(m),o=[];
 for(const [d,f] of [['z',(v)=>new T.Vector3(4,z,v)],['y',(v)=>new T.Vector3(4,v,z)]])for(const s of [-1,1]){const h=new T.Raycaster(f(s*8),d==='z'?new T.Vector3(0,0,-s):new T.Vector3(0,-s,0)).intersectObject(m,true)[0];if(h)o.push(+h.distance.toFixed(2))}return o},z);
const s1=await strahl(3.3),s2=await strahl(4.4);console.log('  ',s1,s2);ok(s1.some(d=>Math.abs(d-7.83)<.2)&&!s2.some(d=>Math.abs(d-7.83)<.2),'3D: Brüstung vor der Loggia, darüber offen');
// 2. Fläche über das ganze OG gezogen
await haus([[0.2,0.2,17.4,9]]);await laden();r=await lg();ok(r.n===1&&r.boden&&r.brO<.03&&r.brA<.03,'gezogene Fläche über das ganze Geschoss: Loggia und Brüstungen bleiben '+JSON.stringify([r.n,r.boden,r.brO,r.brA]));
// 3. gelöscht bleibt gelöscht, wird aber gemeldet und lässt sich wieder setzen
await ev(()=>{const r=CAD.M.rooms.find(r=>r.name==='Loggia');CAD.del(r.id,true);CAD.commit()});await W(1500);await laden();r=await lg();ok(r.n===0&&r.chk.some(c=>/offene Nische .* ohne Raum/.test(c)),'gelöschte Loggia kommt nicht von selbst wieder, Hinweis steht');
await ev(()=>{const c=CAD.CHK.find(c=>/offene Nische/.test(c[1])),f=CAD.hgFix.find(f=>f[1]==='Als Loggia');f[2](c);CAD.commit()});await W(300);r=await lg();ok(r.n===1&&r.brO<.03&&!r.chk.some(c=>/offene Nische/.test(c)),'«Als Loggia» setzt sie wieder, mit Brüstung');
// 4. Loggia folgt der Wand, zugemauert ist sie ein gewöhnlicher Raum
await ev(()=>{const w=CAD.M.walls.find(w=>w.id==='WS');w.b=[2,0];CAD.commit()});await W(300);r=await lg(2.05);ok(r.n===1&&r.brO<.03&&r.brA<.03,'Wandstück länger: Brüstung schliesst an '+r.brO.toFixed(2));
await ev(()=>{const w=CAD.M.walls.find(w=>w.id==='WS');w.b=[6.9,0];CAD.commit()});await W(300);r=await lg();ok(r.n===0&&await ev(()=>CAD.M.rooms.filter(r=>r.lv==='OG'&&CAD.inPoly([3,1.8],r.poly)).length)===1,'zugemauert: ein gewöhnlicher Raum');
// 5. nichts darüber: kein Raum erfinden
await haus(null,false);await laden();r=await lg();ok(r.n===0&&!r.chk.some(c=>/offene Nische/.test(c)),'ohne Geschoss darüber keine Loggia');
// 6. benannter Raum: Aussenwand weg → Name und Angaben bleiben, Lücke gemeldet; Wand zurück → wieder geschlossen
await ev(()=>{CAD.raum5.anpassen('OG');const r=CAD.M.rooms.find(r=>r.lv==='OG'&&CAD.inPoly([15,3],r.poly));r.name='Atelier';r.nameFix=1;r.fb='Parkett';CAD.commit();window.__w=JSON.parse(JSON.stringify(CAD.M.walls.find(w=>w.id==='WF')));CAD.del('WF',true);CAD.commit()});await W(400);
const at=()=>ev(()=>{const r=CAD.M.rooms.find(r=>r.name==='Atelier');return{fb:r&&r.fb,m:CAD.CHK.map(c=>c[1]).find(c=>/«Atelier» ist nicht mehr geschlossen/.test(c))}});let a=await at();ok(a.fb==='Parkett'&&a.m,'Raum mit offener Kante bleibt und wird gemeldet: '+a.m);
await ev(()=>{CAD.M.walls.push(window.__w);CAD.commit()});await W(400);a=await at();ok(a.fb==='Parkett'&&!a.m,'Wand zurück: Raum wieder geschlossen, Meldung weg');
if(bad)process.exitCode=1;console.log('errs',JSON.stringify(errs));await zu()})();
