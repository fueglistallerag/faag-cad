// Test 385 (Christian 26.12.2026: «Kein Blech, kein Abschluss. Das Vordach benötigt die Isolation nicht mehr und möchte ich dünner haben.
// Abschluss Abdichtung auf Dach, Wasserführende Schicht, Dachablauf, Notüberlauf fehlt alles»): neu gezeichnetes Haus, nur der Dachtyp gewählt.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)},nah=(a,b,e=.002)=>Math.abs(a-b)<e;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:950}});const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const C=CAD,M=C.M,st=M.store,AW=Object.keys(C.WT).find(k=>/^AW/.test(k));
 M.levels.splice(0,M.levels.length,{id:'EG',name:'Erdgeschoss',z:0,h:2.8},{id:'OG',name:'Obergeschoss',z:2.8,h:2.8});
 for(const k of ['walls','rooms','open','stairs','terrasse','gelaender','symb','dims','texts'])if(Array.isArray(st[k]))st[k]=[];
 let n=0;const Q=[[0,0],[11,0],[11,8],[0,8]];for(const lv of ['EG','OG'])for(let k=0;k<4;k++)st.walls.push({id:'TW'+(++n),lv,a:Q[k],b:Q[(k+1)%4],type:AW,ph:'n'});
 for(const [a,b] of [[[-2.1,2],[0,2]],[[-2.1,6],[-2.1,2]],[[0,6],[-2.1,6]]])st.walls.push({id:'TW'+(++n),lv:'EG',a,b,type:AW,ph:'n'});st.rooms.push({id:'RB',lv:'EG',name:'Büro',poly:[[-1.9,2.2],[-.2,2.2],[-.2,5.8],[-1.9,5.8]]});
 for(const lv of ['EG','OG'])st.rooms.push({id:'R'+lv,lv,name:'Zimmer',poly:[[.2,.2],[10.8,.2],[10.8,7.8],[.2,7.8]]});
 st.rooms.push({id:'RL',lv:'OG',name:'Loggia',poly:[[-2.3,1.8],[-.2,1.8],[-.2,6.2],[-2.3,6.2]]});
 M.roof={typ:'flach',vor:.6,vorEig:1,d4:1,t4:'flach',vk:[],df:[],dicke:.435,dt:'DAK'};M.cur='OG';C.commit()});
await p.waitForFunction(()=>CAD.roofGeo()&&CAD.roofGeo().entw);
// 1. Gefälle, Ablauf, Notüberlauf ohne weitere Eingabe
const g=await ev(()=>{const C=CAD,G=C.roofGeo(),E=G.entw,A=C.dachw.abl(G),ed=G.edges;return{g:E.g,mind:E.mind,d:E.d,D:A.D.length,N:A.N.length,dw:A.D.every(a=>a.id),zE:G.zE,zF:G.zF,zR:G.zR,z1:E.z1,ab:Math.hypot(A.D[0].D[0]-A.N[0].p[0],A.D[0].D[1]-A.N[0].p[1]),
 fr:C.huelle.pipes().map(x=>[x.g.via,x.g.flaeche,x.g.flaecheArt]),base:Math.abs(C.polyArea(G.base)),pl:G.platten.length}});
ok(nah(g.g,.015)&&g.mind>=.12,'Gefälle 1.5 %, Dämmung beim Ablauf mindestens 12 cm ('+g.mind+')');
ok(g.D===1&&g.N===1&&g.dw,'ein Dachablauf mit Fallrohr und ein Notüberlauf');ok(g.ab>5,'Notüberlauf am anderen Ende der Rinne');
ok(nah(g.zR,g.zF+.04),'Dachrand 4 cm über OK Dachaufbau');const f=g.fr.filter(q=>q[0]==='flachdach');ok(f.length===1&&Math.abs(f[0][1]-g.base)<4,'Fallrohr trägt die Dachfläche ohne Vordach ('+JSON.stringify(f)+', '+g.base+')');
// 2. Schnitt durch den Ablauf und durch den Notüberlauf
const schnitt=(a,b)=>ev(([a,b])=>{window.__cad.setView('schnitt');const S=CAD.secGet();S.a=a;S.b=b;CAD.commit();CAD.setScale(20);const D=CAD.elevData(),G=D.RG;return{ty:D.cuts.map(c=>c.ty).filter(Boolean),gef:D.cuts.filter(c=>c.gef).map(c=>[c.mat,c.poly.map(q=>q[1])]),
 vd:D.cuts.filter(c=>c.mat==='daemm'&&(c.poly?Math.min(...c.poly.map(q=>q[0])):c.u0)<0&&0).length,holz:D.cuts.filter(c=>c.rg&&c.mat==='holz').length,frame:D.cuts.filter(c=>c.rg&&c.mat==='frame').length,txt:CAD.svg.textContent,krag:D.cuts.filter(c=>c.ty==='krag'&&c.kpa).length,
 iso:(()=>{const us=D.cuts.filter(c=>c.ty==='dach').flatMap(c=>c.poly?c.poly.map(q=>q[0]):[c.u0,c.u1]),a=Math.min(...us),b=Math.max(...us);return D.cuts.filter(c=>c.mat==='daemm'&&c.z1>G.zE+.05).every(c=>{const q=c.poly?c.poly.map(x=>x[0]):[c.u0,c.u1];return Math.min(...q)>a-.01&&Math.max(...q)<b+.01})})()}},[a,b]);
const pos=await ev(()=>{const A=CAD.dachw.abl(CAD.roofGeo());return{a:A.D[0].D,n:A.N[0].p}});
let s=await schnitt([pos.a[0],-4],[pos.a[0],12]);ok(s.ty.includes('dwa'),'Ablauf im Schnitt');ok(/Dachablauf mit Kieskorb/.test(s.txt),'Ablauf angeschrieben');ok(s.gef.some(q=>q[0]==='abd')&&s.gef.some(q=>q[0]==='daemm'),'Abdichtung und Dämmung im Gefälle');
ok(s.holz>=4&&s.frame>=4,'Platten, Konstruktionsbrett und Blech geschnitten ('+s.holz+'/'+s.frame+')');ok(s.iso,'keine Dämmung im Vordach');ok(/Detail 11\/27/.test(s.txt),'Detail 11/27 angeschrieben');
s=await schnitt([pos.n[0],-4],[pos.n[0],12]);ok(s.ty.includes('nue')&&/Notüberlauf, 2 cm über Abdichtung/.test(s.txt),'Notüberlauf im Schnitt');
s=await schnitt([-6,4],[15,4]);ok(g.pl===1&&s.krag===1,'Decke über der Loggia: Kragplatte mit gedämmter Fuge ('+g.pl+'/'+s.krag+')');
// 3. Vordach 7 cm aussen, einstellbar; Dachrand abschaltbar
const vd=()=>ev(()=>{const G=CAD.roofGeo(),r=CAD.M.roof;return CAD.flachdach.vordachD(r,.6).aus});ok(nah(await vd(),.07),'Vordach aussen 7 cm');await ev(()=>{CAD.M.roof.vdd=.09;CAD.commit()});ok(nah(await vd(),.09),'Vordachstärke einstellbar');
// 4. Dachaufsicht, Mengen
const da=await ev(()=>{CAD.dachaufsicht.oeffnen();CAD.setScale(50);CAD.renderPlan();const q=s=>CAD.svg.querySelectorAll(s).length;return[q('[data-dachabl]'),q('[data-dachnue]'),q('[data-dachgefp]'),q('[data-dakrag]'),[...CAD.svg.querySelectorAll('text')].filter(t=>t.textContent==='DW').length]});
ok(da[0]===1&&da[1]===1&&da[2]>=1&&da[3]>=1,'Dachaufsicht: Ablauf, Notüberlauf, Gefälle, Kragplatte ('+da+')');ok(da[4]===1,'«DW» einmal angeschrieben');
const m=await ev(()=>({d:CAD.listen.tabelle('md').map(r=>r.join('|')),t:CAD.listen.tabelle('mt').map(r=>r.join('|'))}));ok(m.d.some(r=>/Flachdach.*Gefälle/.test(r))&&m.d.some(r=>/Kragplatte Dach/.test(r))&&m.d.some(r=>/^Vordach/.test(r)),'Mengen: Schichten, Vordach, Kragplatte');ok(m.t.some(r=>/Dachrand/.test(r))&&m.t.some(r=>/Dachablauf/.test(r))&&m.t.some(r=>/Notüberlauf/.test(r)),'Mengen: Rand, Ablauf, Notüberlauf');console.log(m.d.filter(r=>/ach/.test(r)).join('\n'),'\n'+m.t.filter(r=>/ach|lauf/.test(r)).join('\n'));
// 5. langes Dach: Gefälle nach zwei Seiten, zwei Abläufe
const z=await ev(()=>{CAD.M.roof.entw={art:2};CAD.commit();const G=CAD.roofGeo(),A=CAD.dachw.abl(G);return[G.entw.art,A.D.length,A.N.length]});ok(z[0]===2&&z[1]===2&&z[2]===2,'zwei Seiten: je ein Ablauf und ein Notüberlauf ('+z+')');
ok(!errs.length,'keine Fehler '+errs.slice(0,3));await zu();console.log('errs',JSON.stringify(errs))})();
