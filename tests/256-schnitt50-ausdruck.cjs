// Test 256: Ausdruck 1:50 von Christian (25.12.2026). Schnitt: Abdichtung als gestrichelte Linie über der Dämmung, an Wand und Brüstung hochgezogen;
// Text am Wandanschluss nur «Aufbordung 15 cm über Belag»; Sturz reicht bis UK Decke, wenn darüber weniger als 12 cm Mauerwerk bliebe, und kein
// Mauerwerk-Umriss darin; Bodenaufbau läuft durch die Türöffnung, endet an der Wand darüber (Wandfuss auf der Rohdecke); Schnittflächen decken
// Ansichtslinien dahinter. Grundriss: Fallrohr 5 cm vor der Fassade (Achse 10 cm).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
try{
await W(800);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,12],[0,12]]);Wl('OG',[[0,6],[12,6],[12,12],[0,12]]);
 // Innenwand EG mit Tür (bei x=6), darüber Innenwand OG
 const wi={id:C.nid('W'),lv:'EG',a:[3,6],b:[9,6],type:'IB175'};M.walls.push(wi);M.walls.push({id:C.nid('W'),lv:'OG',a:[3,9],b:[9,9],type:'IB175'});
 M.open.push({id:C.nid('T'),wall:wi.id,kind:'tuer',t:3,w:.9,h:2.1,sill:0});
 // Fenster im EG unter dem Ablauf: das Fallrohr darf nicht davor stehen
 const ws=M.walls.find(w=>w.lv==='EG'&&w.a[1]===0&&w.b[1]===0);M.open.push({id:'FX',wall:ws.id,kind:'fenster',t:6,w:1.2,h:1.4,sill:.9});
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Zimmer',poly:[[.36,.36],[11.64,.36],[11.64,5.91],[.36,5.91]]},{id:C.nid('R'),lv:'EG',name:'Gang',poly:[[.36,6.09],[11.64,6.09],[11.64,11.64],[.36,11.64]]},
  {id:C.nid('R'),lv:'OG',name:'Zimmer OG',poly:[[.36,6.36],[11.64,6.36],[11.64,8.91],[.36,8.91]]},{id:C.nid('R'),lv:'OG',name:'Bad',poly:[[.36,9.09],[11.64,9.09],[11.64,11.64],[.36,11.64]]});
 if(!M.secs||!M.secs.length)M.secs=[{id:'A',name:'Schnitt A',a:[6,-3],b:[6,13]}];else{M.secs[0].a=[6,-3];M.secs[0].b=[6,13]}
 C.commit();C.select(null);C.setLevel('OG');C.renderPlan()});await W(600);
// Fallrohr: Achse 10 cm vor der Fassade
await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],en=C.t3.ent(t,true);en.da={art:'einlauf',p:[6,.6]};C.commit();C.renderPlan()});await W(500);
const dwf=await p.$('[data-dwfehlt]');if(dwf){await dwf.click();await W(500)}
const F=await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],e=(C.M.fallrohr||[]).find(e=>/^T\|/.test(e.key||''));if(!e)return null;let d=1e9;for(const s of t.outer){const u=[s.b[0]-s.a[0],s.b[1]-s.a[1]],L=Math.hypot(...u);if(L<.6)continue;const v=[u[0]/L,u[1]/L],w=[e.p[0]-s.a[0],e.p[1]-s.a[1]],k=w[0]*v[0]+w[1]*v[1];if(k<0||k>L)continue;d=Math.min(d,Math.abs(w[0]*v[1]-w[1]*v[0]))}return{p:e.p,d}});
ok(F&&(F.p[0]<6-.6-.25+1e-6||F.p[0]>6+.6+.25-1e-6),'Fallrohr nicht vor dem Fenster darunter (25 cm daneben oder in der Ecke) '+JSON.stringify(F));
ok(F&&Math.abs(F.d-.10)<.005,'Fallrohr Achse 10 cm vor der Fassade, 5 cm Luft '+JSON.stringify(F));
await p.click('#pbtree >> text=Schnitt A');await W(1200);
await ev(()=>CAD.setScale(50));await W(800);
const S=await ev(()=>{const D=CAD.elevData(),svg=document.getElementById('svg');const g=svg.querySelector('[data-abd]');const pl=g&&g.querySelector('polyline,path');
 return{abd:!!g,dash:pl?pl.getAttribute('stroke-dasharray'):null,
  andere:D.cuts.filter(c=>c.mat==='andere'&&c.thin).map(c=>[c.art||'',!!c.abdL]),kapp:D.cuts.filter(c=>c.blech===1&&(c.mat==='frame'||c.mat==='stahl')&&c.u1-c.u0>1e-6).length,
  text:[...svg.querySelectorAll('text')].map(t=>t.textContent).filter(t=>/Aufbordung|Anschlussblech|SIA 271/.test(t))}});
ok(S.abd&&S.dash,'1:50: Abdichtung gestrichelt '+JSON.stringify([S.abd,S.dash]));
ok(S.andere.length>0&&S.andere.every(a=>a[0]==='luft'&&a[1]),'1:50: Abdichtungsschicht ohne eigenen Umriss '+JSON.stringify(S.andere.slice(0,3)));
ok(S.kapp===0,'1:50: Wandanschluss ohne Kappleiste und ohne dicken Strich (Loggia 911), Abdichtung gestrichelt hochgezogen');
ok(!S.text.some(t=>/Anschlussblech|SIA 271/.test(t)),'Text ohne «Anschlussblech» und «(SIA 271)» '+JSON.stringify(S.text));
ok(S.text.some(t=>/^Aufbordung 15 cm über Belag$/.test(t)),'Text «Aufbordung 15 cm über Belag»');
// Tür bei y=6 im EG: Sturz und Bodenaufbau
const T=await ev(()=>{const C=CAD,D=C.elevData(),E=D.E,u=y=>(([6,y][0]-E.O[0])*E.u[0]+([6,y][1]-E.O[1])*E.u[1]);const lv=C.M.levels;const eg=lv.find(l=>l.id==='EG'),og=lv.find(l=>l.id==='OG');
 const uw=[u(5.9125),u(6.0875)].sort((a,b)=>a-b),in_=c=>c.u0>=uw[0]-.01&&c.u1<=uw[1]+.01;
 const st=D.cuts.filter(c=>!c.poly&&c.mat==='beton'&&in_(c)&&c.z0>eg.z+1.5&&c.z1<og.z+.01);
 const ma=D.cuts.filter(c=>!c.poly&&c.mat==='mauer'&&in_(c)&&c.z1>eg.z+2.05&&c.z1<og.z-.05);
 const fb=D.cuts.filter(c=>c.thin&&!c.poly&&c.z1<=eg.z+.001&&c.z0>=eg.z-.13&&c.u0<=uw[0]+.01&&c.u1>=uw[1]-.01);
 const sl=D.cuts.filter(c=>!c.poly&&c.mat==='beton'&&c.u1-c.u0>1&&c.u0<=uw[0]+.001&&c.u1>=uw[1]-.001&&c.z1<og.z+.01&&c.z1>og.z-.5);const ukd=sl.length?Math.min(...sl.map(c=>c.z0)):null;
 const uo=[u(8.9125),u(9.0875)].sort((a,b)=>a-b);
 const fo=D.cuts.filter(c=>c.thin&&!c.poly&&c.z0>=og.z-.13&&c.z1<=og.z+.001&&c.u0<uo[1]-.012&&c.u1>uo[0]+.012);
 return{st:st.map(c=>[c.z0,c.z1]),ma:ma.length,fb:fb.length,ukd,fo:fo.map(c=>[c.mat,c.u0,c.u1]),uo}});
ok(T.st.length===1&&T.ukd!=null&&Math.abs(T.st[0][1]-T.ukd)<1e-3,'Sturz bis UK Decke (Rest unter 12 cm) '+JSON.stringify([T.st,T.ukd]));
ok(T.ma===0,'kein Mauerwerk im Sturz');
ok(T.fb>0,'Bodenaufbau EG läuft durch die Türöffnung');
ok(T.fo.length===0,'Bodenaufbau OG endet an der Wand (Wandfuss auf Rohdecke) '+JSON.stringify(T.fo));
const G=await ev(()=>{const svg=document.getElementById('svg'),r=[...svg.querySelectorAll('rect')].filter(e=>/^url\(/.test(e.getAttribute('fill')||'')&&!e.hasAttribute('data-s50'));let n=0;const W=[];for(const e of r){const pr=e.previousElementSibling;if(pr&&pr.tagName==='rect'&&pr.getAttribute('fill')==='#fff'&&pr.getAttribute('x')===e.getAttribute('x')&&pr.getAttribute('y')===e.getAttribute('y'))n++;else W.push(e.outerHTML.slice(0,160))}return[n,r.length,W]});
ok(G[1]>0&&G[0]===G[1],'Schraffierte Schnittflächen mit weissem Grund '+JSON.stringify(G));
await ev(()=>{const C=CAD,D=C.elevData(),E=D.E,u=((6-E.O[0])*E.u[0]+(6-E.O[1])*E.u[1]);C.pv.cx=u;C.pv.cy=C.M.levels.find(l=>l.id==='OG').z;C.pv.s=900;C.renderElev()});await W(500);
await p.screenshot({path:'/tmp/256-sturz.png'});
}catch(e){console.log('FEHLER Ausnahme',e.message);fehler.push(e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
