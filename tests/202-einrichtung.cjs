// Test 202 (mod:einrichtung, Christian 23.12.2026): Bibliothek Wohnung, Deko, Bad/Küche, Technik, Brandschutz, Personen, Gartenmöbel, Baustelle.
// Mit der Maus gesetzt: Blumenstrauss steht auf dem Tisch, Kellerabteile gezogen und Breite getippt, Batterie an der Wand, Kran mit Ausladung in der
// Farbe von BAUZENTRO und Warnung über die Parzelle, Bauzaun gezogen; Person im Umbau nie rot; 3D-Körper für jedes Objekt. BILD=ordner legt Bilder ab.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('  ok',m)},nah=(a,b,t=.011)=>Math.abs(a-b)<=t;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w),bild=n=>process.env.BILD?p.screenshot({path:process.env.BILD+'/'+n+'.png'}):0;
const letzt=()=>ev(()=>{const e=CAD.M.symb[CAD.M.symb.length-1];return e&&{...e,g:CAD.SYMB.symSize(e)}}),el=id=>ev(id=>{const e=CAD.findAny(id);return{...e,g:CAD.SYMB.symSize(e)}},id);
const wahl=async k=>{if(await ev(()=>CAD.tool!=='symbol')){await p.click('[data-t="symbol"]');await W(150)}await p.click(`#topt [data-zsym="${k}"]`);await W(100)};
const setz=async(k,q)=>{await wahl(k);await p.mouse.click(...await S(q));await W(150);const e=await letzt();ok(e&&e.s===k,k+' gesetzt');return e};
const zug=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:3});await p.mouse.move(...b,{steps:3});await p.mouse.up();await W(150)};
const nimm=async(id,q)=>{await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.mouse.click(...await S(q));await W(150);ok(await ev(()=>CAD.sel)===id,'Klick wählt '+id)};
const tipp=async(k,v)=>{await p.fill(`#props [data-auk="${k}"]`,v);await p.keyboard.press('Enter');await W(150)};
try{
await ev(()=>{const C=CAD,M=C.M;for(const k of ['walls','rooms','open','stairs','kamine'])(M[k]||[]).length=0;M.symb.length=0;C.setLevel('EG');const P=[[0,0],[12,0],[12,8],[0,8]];
 for(let i=0;i<4;i++)M.walls.push({id:C.nid('W'),lv:'EG',a:P[i],b:P[(i+1)%4],type:'AW36'});C.GEL.G().parz=[[-10,-20],[35,-20],[35,15],[-10,15]];C.commit();C.select(null);C.pv.cx=6;C.pv.cy=1;C.pv.s=42;C.renderPlan()});await W(300);
await p.click('[data-t="symbol"]');await W(200);
const L=await ev(()=>({n:Object.keys(CAD.aussen.AU).length,fehlt:Object.keys(CAD.aussen.AU).filter(k=>!document.querySelector(`#topt [data-zsym="${k}"]`)),bau:CAD.einrichtung.KATALOG.length}));ok(!L.fehlt.length&&L.n>=95,'alle '+L.n+' Objekte stehen in der Liste '+L.fehlt);
for(const [q,k] of [['stehlampe','staenderlampe'],['blumen','blumenstrauss'],['akku','batterie'],['notausgang','fluchtweg'],['baubüro','bi_cont_bl'],['toitoi','bi_bauwc'],['liegestuhl','liege'],['massstab','person_a']]){await p.fill('#topt [data-s3q]',q);await W(80);ok(await ev(k=>{const b=document.querySelector(`#topt [data-zsym="${k}"]`);return b&&b.style.display!=='none'},k),`Suche «${q}» findet ${k}`)}await p.fill('#topt [data-s3q]','');
// jedes Objekt: Grundriss ohne NaN, Körper mit endlichen Koordinaten
const kap=await ev(()=>{const C=CAD,o=[];for(const [k,A] of Object.entries(C.aussen.AU)){const e={id:'_',s:k,lv:'EG',p:[5,5],rot:30,mir:false},G=C.SYMB.geoS(e),B=C.aussen.koerper(e),z=JSON.stringify([G,B]);if(/null|NaN/.test(z)||!G.L.length)o.push(k);if(!B.length&&!A.fb&&k!=='spielflaeche')o.push(k+' ohne Körper');for(const b of B)if(b.p&&!(b.z1>b.z0))o.push(k+' Höhe')}return o});ok(!kap.length,'jedes Objekt hat Grundriss und Körper '+kap);
// Deko auf dem Tisch
const ti=await setz('tisch_e',[4,4]);const bl=await setz('blumenstrauss',ti.p);const z=id=>ev(id=>{const e=CAD.findAny(id),K=CAD.aussen.koerper(e);return Math.min(...K.filter(q=>q.r).flatMap(q=>q.r[2].map(v=>v[1])))},id);
ok(nah(await z(bl.id),.76),'Blumenstrauss steht auf dem Tisch (76 cm)');const bo=await setz('vase',[8,5]);ok(nah(await z(bo.id),0),'Vase daneben steht am Boden');
await nimm(bo.id,bo.p);await tipp('hz','90');ok(nah(await z(bo.id),.9),'Höhe ab Boden 90 cm eingetippt');
// Batterie an der Wand, Rückseite an der Wandfläche
const ba=await setz('batterie',[9,7.5]);ok(ba.rot===0&&ba.p[1]!==7.5,'Batteriespeicher richtet sich an der Nordwand aus '+ba.rot+' '+ba.p);
// Kellerabteile
await wahl('kellerabteil');await zug(await S([1,3]),await S([7,3]));const ka=await letzt();ok(ka.s==='kellerabteil'&&ka.n===3&&ka.g[0]>=6&&ka.g[1]>=2.5&&await p.evaluate(id=>{const g=CAD.abteilplan.luecken(CAD.findAny(id));return[g.l,g.r,g.h].every(v=>v==null||v>1.9)},ka.id),'Kellerabteile gezogen: 3 Stück, bis an die Wand, wo weniger als ein Abteil frei ist '+ka.g);
await nimm(ka.id,[1.5,1]);await tipp('rb','150');let k=await el(ka.id);ok(nah(k.g[0],4.5),'Breite je Abteil 150 cm: 4.50 m');await p.keyboard.press('Control+z');await W(150);await bild('wohnen');
// Person nie rot, auch im Umbau; Möbel nicht in der Fassade, Person schon
const pe=await setz('person_a',[-3,-2]);ok(await ev(id=>{const M=CAD.M,a=M.pv;M.pv='umbau';const c=CAD.SYMB.symCol(CAD.findAny(id));M.pv=a;return c},pe.id)==='#111','Person im Umbau schwarz');
// Baustelle
await p.keyboard.press('Escape');await ev(()=>{const C=CAD;C.pv.cx=12;C.pv.cy=-5;C.pv.s=26;C.renderPlan()});
const kr=await setz('bi_kran',[17,-6]);ok(nah(kr.g[0],4.5)&&await ev(id=>CAD.SYMB.symCol(CAD.findAny(id)),kr.id)==='#ea580c','Kran mit Fundament 4.50 m, orange wie in BAUZENTRO');
ok(await ev(id=>CAD.CHK.some(x=>x[2]===id&&/Zustimmung der Nachbarn/.test(x[1])),kr.id),'Kran 40 m schwenkt über die Parzelle: Warnung');
await nimm(kr.id,[18.5,-7.5]);await tipp('r','12');ok(await ev(id=>!CAD.CHK.some(x=>x[2]===id&&/Zustimmung/.test(x[1])),kr.id),'Ausladung 12 m bleibt auf der Parzelle: keine Warnung');
ok(await ev(id=>{const e=CAD.findAny(id),l=CAD.SYMB.geoS(e).L[0].pts;return l.length>=180&&l.every(q=>Math.abs(Math.hypot(q[0]-e.p[0],q[1]-e.p[1])-12)<1e-6)},kr.id),'Schwenkkreis r = 12 m, rund');
await wahl('bi_bauzaun');await zug(await S([1,-12]),await S([13,-12]));const bz=await letzt();ok(bz.s==='bi_bauzaun'&&nah(bz.w,12,.06),'Bauzaun 12 m gezogen');const bc=await setz('bi_cont_auf',[5,-8]);ok(nah(bc.g[0],6.06)&&nah(bc.g[1],2.44),"Container 20' 6.06 × 2.44");await setz('bi_matlager',[25,-14]);await setz('bi_signal',[27,-3]);await p.keyboard.press('Escape');await p.keyboard.press('Escape');await bild('baustelle');
await ev(()=>{CAD.select(null);__cad.setView('ansicht')});await W(500);ok(await ev(([a,b,c])=>{const I=CAD.elevData().items;return I.some(i=>i.fz===a)&&!I.some(i=>i.fz===b||i.fz===c)},[pe.id,kr.id,ti.id]),'Fassade zeigt die Person, nicht Baustelle und Möbel');await bild('fassade2');
await ev(()=>CAD.GEL.openSit());await W(500);ok(await ev(([a,b,c])=>!!document.querySelector(`#svg [data-saussen="${a}"]`)&&!document.querySelector(`#svg [data-saussen="${b}"],#svg [data-saussen="${c}"]`),[kr.id,pe.id,bl.id]),'Situation zeigt den Kran, nicht Person und Deko');await bild('situation2');
await ev(()=>{__cad.setView('d3')});await p.waitForFunction(()=>{let n=0;CAD.scene.traverse(o=>{if(o.name==='aussen')n++});return n>5});ok(true,'3D gebaut');await W(600);await bild('3d2');
}catch(x){console.log('FEHLER',x.message.split('\n').slice(0,4).join(' '));process.exitCode=1}
await zu();console.log('errs',JSON.stringify(errs))})();
