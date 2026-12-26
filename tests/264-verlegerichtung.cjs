// Laufrichtung Parkett (mod/verlege.js, Christian 25.12.2026): Treppe gibt sie vor, überall gleich, je Raum änderbar, Symbol im Plan,
// 3D auf jedem Tritt parallel zur Trittkante, gleiche Richtung in Einteilung und Devis.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(a,b)=>{console.log((a?'ok   ':'FEHLER ')+b);if(!a)errs.push('FEHLER '+b)},ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const C=CAD;C.M.stairs[0].fx={form:'v4',dr:'l'};C.commit();[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='1:50').click()});
const i=await ev(()=>{const C=CAD,V=C.verlege,st=C.M.stairs[0],R=C.M.rooms.filter(V.zeigt);return{n:R.length,t:V.treppe(),W:R.map(V.raum),tx:R.map(V.text),lv:C.M.cur}});
ok(i.n>1&&i.W.every(w=>Math.abs(w-i.t)<1e-6)&&i.tx.every(t=>t==='parallel zu den Treppentritten'),'alle Parketträume nach der Treppe '+JSON.stringify(i));
// 3D: UV auf jedem Tritt parallel zur Trittkante, Boden in Laufrichtung
const uv=await ev(()=>{const C=CAD,st=C.M.stairs[0],G=C.STX.shape(st),z0=C.lvOf(st.lv).z,rooms=C.M.rooms.filter(C.verlege.zeigt);C.cutTop=false;C.model3;let tr=0,trF=0,se=0,seF=0,bo=0,boF=0;
 C.model3.traverse(m=>{const I=m.userData.ids,g=m.geometry;if(!I||!g||!g.attributes.uv)return;const P=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal;
  for(let t=0;t<I.length;t++){const q=[0,1,2].map(k=>({x:P.getX(3*t+k),y:-P.getZ(3*t+k),z:P.getY(3*t+k),u:U.getX(3*t+k),v:U.getY(3*t+k)})),up=N.getY(3*t);
   const pruef=(d)=>q.every((a,k)=>{const b=q[(k+1)%3],l=(b.x-a.x)*d[0]+(b.y-a.y)*d[1];return Math.abs(Math.abs(b.u-a.u)-Math.abs(l))<2e-3});
   if(I[t]===st.id&&up>.9){const T=G.treads.find(T=>Math.abs(z0+T.z-q[0].z)<1e-3);if(!T)continue;const a=G.at(T.s0+1e-4),d=[a.r[0]-a.l[0],a.r[1]-a.l[1]],l=Math.hypot(...d);tr++;if(!pruef([d[0]/l,d[1]/l]))trF++}
   else if(I[t]===st.id&&Math.abs(up)<.1){se++;if(!q.every((a,k)=>Math.abs(Math.abs(q[(k+1)%3].v-a.v)-Math.abs(q[(k+1)%3].z-a.z))<2e-3))seF++}
   else{const r=rooms.find(r=>r.id===I[t]);if(r&&up>.9){bo++;if(!pruef(C.verlege.vektor(r)))boF++}}}});return{tr,trF,se,seF,bo,boF,w:G.treads.length}});
ok(uv.tr>=uv.w&&!uv.trF&&uv.se>10&&!uv.seF&&uv.bo>3&&!uv.boF,'3D: Holz je Tritt parallel zur Trittkante, Setzstufen waagrecht, Böden in Laufrichtung '+JSON.stringify(uv));
// Symbol mit Text im Plan, auch beim Drucken, nicht 1:100
const sy=()=>ev(()=>{const C=CAD,n=C.M.rooms.filter(r=>r.lv===C.M.cur&&C.verlege.zeigt(r)).length;return{n,g:[...document.querySelectorAll('#plan [data-awl]')].map(g=>[g.dataset.awl,+g.dataset.vrw,g.textContent])}});
// herausgezoomt ist der Pfeil weg wie die Angaben im Raumstempel; für den Rest hineinzoomen
const weit=await sy();ok(weit.n>0&&!weit.g.length,'herausgezoomt kein Pfeil');await ev(()=>{const C=CAD,r=C.M.rooms.find(r=>r.lv===C.M.cur&&C.verlege.zeigt(r)),c=C.labelPt(r.poly);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=130;C.renderPlan()});
const punkte=()=>ev(()=>[...document.querySelectorAll('#plan [data-vr="dreh"]')].filter(c=>c.getAttribute('stroke')).length);
let s=await sy();ok(await punkte()===0,'im Ruhezustand keine blauen Punkte');ok(s.n>0&&s.g.length===s.n&&s.g.some(g=>/Laufrichtung Parkett/.test(g[2])),'Symbol in jedem Parkettraum '+JSON.stringify(s));await p.screenshot({path:'/tmp/t264-plan.png'});
// am Symbol anfassen: Raum gewählt, Griff ziehen dreht nur diesen Raum
const id=s.g.find(g=>/Laufrichtung/.test(g[2]))[0],mitte=async q=>{const b=await p.locator(`#plan [data-awl="${id}"] ${q}`).first().boundingBox();return[b.x+b.width/2,b.y+b.height/2]};
let o264='',n264=0,m=await mitte('[data-vr="lage"]');await p.mouse.click(m[0],m[1]);ok(await ev(id=>CAD.sel===id,id),'Klick auf das Symbol wählt den Raum');ok(await punkte()===2,'angeklickt: Drehpunkte nur an diesem Pfeil');await p.waitForTimeout(400);
const R=()=>ev(id=>{const r=CAD.M.rooms.find(r=>r.id===id);return{vdr:r.vdr||0,vlp:r.vlp||null,t:CAD.verlege.text(r),bel:CAD.M.belRi||null}},id);
{const c=await mitte('path'),g=await mitte('[data-vr="dreh"]'),d=[g[0]-c[0],g[1]-c[1]];await p.mouse.move(g[0],g[1]);await p.mouse.down();for(let k=1;k<=9;k++){const a=k*10.1*Math.PI/180;await p.mouse.move(c[0]+d[0]*Math.cos(a)-d[1]*Math.sin(a),c[1]+d[0]*Math.sin(a)+d[1]*Math.cos(a))}n264=await ev(id=>document.querySelectorAll(`#plan [data-awl="${id}"]`).length,id);o264=await ev(id=>document.querySelector(`#plan [data-awl="${id}"] text`).textContent,id);await p.mouse.up()}
ok(n264===1,'beim Drehen steht nur ein Pfeil da');ok(o264==='quer zu den Tritten','beim Drehen steht, wo es einrastet: '+o264);
let r=await R();ok(Math.abs(r.vdr)===90&&/^quer/.test(r.t),'Griff gezogen, rastet quer ein '+JSON.stringify(r));s=await sy();ok(new Set(s.g.map(g=>g[1])).size===2||s.n===1,'nur dieser Raum');await p.screenshot({path:'/tmp/t264-dreh.png'});
{const v=(await R()).vlp;m=await mitte('path');await p.mouse.move(m[0],m[1]);await p.mouse.down();await p.mouse.move(m[0]+15,m[1]+10,{steps:4});await p.mouse.up();const n=(await R()).vlp;ok(v&&n&&Math.hypot(v[0]-n[0],v[1]-n[1])>.02,'Symbol verschoben')}
// fürs ganze Projekt, zurück nach der Treppe
await p.click('#props [data-vrk="alle"]');let W=await ev(()=>CAD.M.rooms.filter(CAD.verlege.zeigt).map(CAD.verlege.text));ok(W.every(t=>/^quer/.test(t)),'«Für alle Räume»');
await ev(()=>{const C=CAD,s=C.M.stairs[0],d=s.dir;s.dir=[-d[1],d[0]];C.commit()});W=await ev(()=>CAD.M.rooms.filter(CAD.verlege.zeigt).map(CAD.verlege.text));ok(W.every(t=>/^quer/.test(t)),'Treppe gedreht: Richtung bleibt quer zu den Tritten');
await p.click('#props [data-vrk="auto"]');W=await ev(()=>CAD.M.rooms.filter(CAD.verlege.zeigt).map(CAD.verlege.text));ok(W.every(t=>/^parallel/.test(t)),'«Nach der Treppe»');
await p.fill('#props [data-vrg]','30');await p.keyboard.press('Tab');ok((await R()).vdr===30,'Winkel getippt');await p.click('#props [data-vrk="projekt"]');ok((await R()).vdr===0,'«Wie übrige Räume»');
// Einteilung aus dem Schein und Devis zeigen dieselbe Richtung
const d=await ev(id=>{const C=CAD,r=C.M.rooms.find(r=>r.id===id);C.M.bel=[{id:'B1',art:'parkett',name:'Eiche Muster',nr:'M-1',b:.18,h:2.2,d:.014}];C.auswahl.bodenSetzen(r,C.M.bel[0]);r.vdr=90;C.commit();const B=C.auswahl.boden(r),v=C.verlege.vektor(r);return{q:Math.abs(B.R.u[0]*v[0]+B.R.u[1]*v[1]),t:C.belag.devisDaten().D.belaege[0].verlegung,g:document.querySelectorAll(`#plan [data-awl="${id}"]`).length}},id);
ok(d.q>.99999&&d.t==='Laufrichtung quer zu den Treppentritten'&&d.t.length<=120&&d.g===1,'Einteilung und Devis '+JSON.stringify(d));
// Baustellenplan 1:50 ohne Parkett: keine Holzfarbe, keine Dielen; 1:20 mit beidem
const pk=await ev(id=>{const C=CAD,f=t=>{C.sel=null;[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t).click();C.renderPlan();return[C.scale,document.querySelector(`#svg polygon[data-id="${id}"]`).getAttribute('fill'),document.querySelectorAll(`#plan [data-awb="${id}"]`).length,/Laufrichtung/.test(document.querySelector(`#plan [data-awl="${id}"]`).textContent)].join()},b=f('1:20'),a=f('1:50');return{a,b}},id);
ok(pk.a==='50,#fff,0,true'&&pk.b==='20,#f3e3c8,1,true','1:50 nur Pfeil, 1:20 mit Parkett '+JSON.stringify(pk));
// Griffe des Pfeils nur, wenn nichts anderes gewählt ist (sonst lagen sie über den Griffen des gewählten Bauteils)
{const n=await ev(()=>{const z=()=>document.querySelectorAll('#svg [data-vr="dreh"]').length;CAD.setTool('sel');CAD.select(null);const a=z();CAD.select(CAD.M.walls.find(w=>w.lv===CAD.M.cur).id);const b=z();CAD.select(null);return[a,b]});ok(n[0]>0&&n[1]===0,'Griffe weichen dem gewählten Bauteil '+n)}
await ev(()=>{const C=CAD;C.select(C.M.rooms.find(r=>r.lv===C.M.cur&&C.verlege.zeigt(r)).id)});ok(await punkte()===0,'Raum gewählt, Pfeil nicht: keine Punkte');await ev(()=>CAD.select(null));
// Ausgabe ohne blaue Griffe, mit Text
{await p.click('text=Import/Export');const [dl]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.click('#rb [data-rbk="ex:svg"]')]);let t=require('fs').readFileSync(await dl.path()).toString('utf8');const bl=await ev(()=>{const s=CAD.renderVP({id:'_t',v:'l:'+CAD.M.cur,sc:50}).inner;CAD.renderPlan();return s});ok(/Laufrichtung/.test(t)&&!/data-vr="dreh"/.test(t),'Export ohne Griffe');ok(/Laufrichtung/.test(bl)&&!/data-vr="dreh"/.test(bl),'Planblatt ohne Griffe')}
// ohne Treppe: Vorschlag lange Raumseite
W=await ev(()=>{const C=CAD;C.M.store.stairs.length=0;for(const r of C.M.rooms)delete r.vdr;C.commit();return[C.verlege.treppe(),C.M.rooms.filter(C.verlege.zeigt).map(C.verlege.text)]});ok(W[0]===null&&W[1].every(t=>t==='parallel zu der langen Raumseite'),'ohne Treppe '+JSON.stringify(W));
await p.keyboard.press('Control+z');ok(await ev(()=>CAD.verlege.treppe()!==null),'Rückgängig');
await ev(()=>{const C=CAD;C.M.rooms.find(r=>C.verlege.zeigt(r)).fb='Platten';C.pv.s=130;C.commit();C.renderPlan()});s=await sy();ok(s.g.length===s.n,'Platten: kein Symbol');
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
