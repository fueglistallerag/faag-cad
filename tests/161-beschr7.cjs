// Test 161 (mod:beschr7): Beschriftungen liegen über Belag/Plattenraster (Grundriss 1:50/1:100, Planblatt, SVG-Export),
// Kote auf der Terrasse = OK Belag an der Stelle (mit Gefälle), stimmt nach Geschosshöhe/EG verschieben (Grundlagen),
// Garage automatisch: Raum mit Garagentor → «Garage», mit 2 Autos → «Doppelgarage», AZ zieht beide ab.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
p.setDefaultTimeout(60000);
const S=async w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const view=(cx,cy,s)=>ev(([cx,cy,s])=>{const C=CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const ctr=sel=>ev(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sel);
const tippen=async(sel,txt)=>{const q=await ctr(sel);if(!q)return false;await p.mouse.click(q[0],q[1]);await W(250);
 const vis=await ev(()=>{const e=document.getElementById('inlEd');return !!e&&e.style.display!=='none'});if(!vis){await p.mouse.dblclick(q[0],q[1]);await W(250)}
 await p.keyboard.press('Control+A');await p.keyboard.type(txt);await p.keyboard.press('Enter');await W(400);return true};
// Lage im SVG und Sichtbarkeit: Beschriftung nach dem Belag und zuoberst an ihrer Stelle (alle Elemente kurz anklickbar gemacht)
const pruefe=lab=>ev(lab=>{const svg=CAD.svg,bel=svg.querySelector('g[clip-path^="url(#hucl_"]');if(!bel)return{err:'kein Belag'};
 const st=document.createElement('style');st.textContent='#svg *{pointer-events:auto!important}';document.head.appendChild(st);const out={};
 try{for(const [k,sel] of Object.entries(lab)){const e=svg.querySelector(sel);if(!e){out[k]='fehlt';continue}const nach=!!(bel.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING);
  const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2),top=x=>{while(x&&x.parentNode!==svg)x=x.parentNode;return x};
  out[k]=nach&&h&&(h===e||e.contains(h)||top(h)===top(e))?'ok':'nach '+nach+' / oben '+(h&&(h.tagName+' '+(h.getAttribute('data-id')||h.getAttribute('class')||'')))}}
 finally{st.remove()}return out},lab);
try{
await W(800);
/* ================= 1. Terrasse mit Text, Höhenkote, Gefälle ================= */
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,10],[0,10]]);Wl('OG',[[0,4.5],[7,4.5],[7,0],[12,0],[12,10],[0,10]]);C.commit();C.select(null);C.setLevel('OG');C.renderPlan()});
await W(600);
await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],en=C.t3.ent(t,true);en.da={art:'einlauf',p:[5.6,2]};en.pf={a:[1.4,1.2],b:[5,1.2]};C.commit();C.renderPlan()});
await p.click('#ssel [data-s="50"]');await W(300);await view(3.5,2.3,120);await W(300);
// Text mit dem Werkzeug Text setzen
await p.click('[data-t="text"]');await W(200);{const q=await S([1.6,3.0]);await p.mouse.click(q[0],q[1]);await W(250)}
await p.keyboard.type('Sitzplatz');await p.keyboard.press('Enter');await W(400);await p.keyboard.press('Escape');await W(150);
ok(await ev(()=>CAD.M.texts.some(t=>t.txt==='Sitzplatz'&&t.lv==='OG')),'Text «Sitzplatz» auf der Terrasse gesetzt');
// Höhenkote mit dem Werkzeug Kote
await p.click('[data-t="kote"]');await W(200);{const q=await S([3.4,3.4]);await p.mouse.click(q[0],q[1]);await W(400)}
await p.keyboard.press('Escape');await W(150);await p.click('[data-t="sel"]').catch(()=>{});await W(150);
const hk=await ev(()=>{const g=CAD.M.gel.koten,k=g[g.length-1];return k&&{id:k.id,p:k.p}});ok(hk&&hk.p,'Höhenkote auf der Terrasse gesetzt');
await ev(()=>{CAD.select(null);CAD.renderPlan()});await W(300);
const LAB={text:'text[data-id^="TX"]',kote:`[data-hk="${hk.id}"] text`,stempel:'text[data-tx^="tn:"]',gefKote:'text[data-tx$=".0.a"]',pfeil:'text[data-t3pf]',da:'[data-t3h], text[data-t3pf]'};
for(const sc of [50,100]){await p.click(`#ssel [data-s="${sc}"]`);await W(300);await view(3.5,2.3,sc===50?120:60);await W(400);
 const r=await pruefe({text:LAB.text,kote:LAB.kote,stempel:LAB.stempel,gefKote:LAB.gefKote,pfeil:LAB.pfeil});
 ok(Object.values(r).every(v=>v==='ok'),`1:${sc}: Text, Höhenkote, Stempel, Gefällekote und Pfeiltext liegen über dem Belag und sind sichtbar `+JSON.stringify(r));
 const daOk=await ev(()=>{const svg=CAD.svg,bel=svg.querySelector('g[clip-path^="url(#hucl_"]'),t=[...svg.querySelectorAll('text')].find(x=>x.textContent==='DA');return !!t&&!!(bel.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING)});
 ok(daOk,`1:${sc}: Ablauf «DA» über dem Belag`);
 const ovl=await ev(()=>{const t=[...CAD.svg.querySelectorAll('text')].find(x=>x.textContent==='DA'),r=t.getBoundingClientRect();
  return [...CAD.svg.querySelectorAll('[data-g6] text, text[data-t3pf]')].filter(x=>{const q=x.getBoundingClientRect();return q.left<r.right-.5&&q.right>r.left+.5&&q.top<r.bottom-.5&&q.bottom>r.top+.5}).map(x=>x.textContent)});
 ok(!ovl.length,`1:${sc}: «DA» überdeckt keine Kote `+JSON.stringify(ovl));
 // Griffe bleiben zuoberst, Flächen unter den Wänden
 const ord=await ev(()=>{const svg=CAD.svg,k=[...svg.children],bel=k.findIndex(e=>/^url\(#hucl_/.test(e.getAttribute('clip-path')||'')),wa=k.findIndex(e=>e.querySelector&&e.querySelector('polygon[data-id^="W"]')),tx=k.findIndex(e=>(e.getAttribute('data-id')||'').startsWith('TX'));return{bel,wa,tx}});
 ok(ord.bel>=0&&ord.bel<ord.wa&&ord.tx>ord.wa,`1:${sc}: Reihenfolge Belag (${ord.bel}) < Wände (${ord.wa}) < Beschriftung (${ord.tx})`);
 await p.screenshot({path:`/tmp/161-terrasse-${sc}.png`})}
// Text anklicken wählt ihn (liegt nicht mehr unter der Trefferfläche der Terrasse)
{await p.click('#ssel [data-s="50"]');await W(200);await view(3.5,2.3,120);await W(300);const q=await ctr('text[data-id^="TX"]');await p.mouse.click(q[0],q[1]);await W(300);
 ok(await ev(()=>(CAD.sel||'').startsWith('TX')),'Klick auf den Text wählt den Text (nicht die Terrasse): '+await ev(()=>CAD.sel));await p.keyboard.press('Escape');await ev(()=>{CAD.select(null);CAD.renderPlan()});await W(200)}

/* ================= 2. Kote = OK Belag ================= */
const werte=()=>ev(id=>{const C=CAD,t=C.huelle.ana().terr[0],k=C.M.gel.koten.find(x=>x.id===id),st=document.querySelector('text[data-tx^="tn:"]'),
 hk=document.querySelector(`[data-hk="${id}"] text`),F=C.gef6.felder(t);
 return{ok:t.ok,soll:C.kote(C.gef6.z(t,k.p)),hk:hk&&hk.textContent,hk2:hk&&hk.nextElementSibling&&hk.nextElementSibling.textContent,
  stSoll:'OK '+C.kote(C.gef6.z(t,t.lblC)),st:st&&st.nextElementSibling&&st.nextElementSibling.textContent,
  a:(document.querySelector('text[data-tx$=".0.a"]')||{}).textContent,b:(document.querySelector('text[data-tx$=".0.b"]')||{}).textContent,
  aSoll:C.kote(C.gef6.zAb(t,F[0].a)),bSoll:C.kote(C.gef6.zAb(t,F[0].b)),zb:C.gef6.zAb(t,F[0].b),max:C.gef6.zMax(t)}},hk.id);
let v=await werte();
ok(v.hk===v.soll&&/OK Belag/.test(v.hk2||''),'Höhenkote = OK Belag an dieser Stelle: '+v.hk+' ('+v.hk2+'), nicht ±0.00/Terrain');
ok(v.hk!=='±0.00'&&Math.abs(v.max-(v.ok-.07))<1e-6,'Kote real «+x.xx» (OK Terrasse '+v.ok.toFixed(2)+')');
ok(v.st&&v.st.endsWith(v.stSoll),'Stempel der Terrasse: '+v.st+' = OK Belag am Stempel ('+v.stSoll+')');
ok(v.a===v.aSoll&&v.b===v.bSoll,'Gefällekoten '+v.a+' / '+v.b+' = Modell');
// Kote an der Spitze von Hand eintippen (2 cm tiefer), dann Geschosshöhe EG ändern (Grundlagen): alles geht mit
const neuB=await ev(z=>CAD.kote(z-.02),v.zb);await tippen('text[data-tx$=".0.b"]',neuB);await W(200);
v=await werte();ok(v.b===neuB,'Kote Spitze von Hand '+neuB);const rel0={b:v.b,hk:v.hk,st:v.st};
await p.click('#rb [data-rbtab="6"]');await W(300);
await p.fill('#grP [data-gr="z:OG"]','3.20');await p.press('#grP [data-gr="z:OG"]','Enter');await W(400);
await p.click('#grP [data-grb="x"]').catch(()=>{});await W(200);await ev(()=>{CAD.setLevel('OG');CAD.renderPlan()});await view(3.5,2.3,120);await W(300);
v=await werte();const d=(a,b)=>Math.round((parseFloat(a.replace('−','-'))-parseFloat(b.replace('−','-')))*100)/100;
ok(Math.abs(v.ok-3.17)<1e-6,'Geschosshöhe EG 3.20: OK Terrasse '+v.ok.toFixed(2));
ok(v.hk===v.soll&&v.st.endsWith(v.stSoll)&&v.b===v.bSoll,'nach Geschosshöhe: Höhenkote '+v.hk+', Stempel '+v.st+', Spitze '+v.b+' stimmen mit dem Modell');
ok(d(v.b,rel0.b)===.4&&d(v.hk,rel0.hk)===.4,'eingetippte Kote wandert mit der Terrasse (+0.40): '+rel0.b+' → '+v.b);
// EG um 30 cm verschieben: ±0.00 folgt dem EG → relative Koten bleiben
await p.click('#rb [data-rbtab="6"]');await W(300);
await p.fill('#grP [data-gr="z:EG"]','+0.30');await p.press('#grP [data-gr="z:EG"]','Enter');await W(400);
await p.click('#grP [data-grb="x"]').catch(()=>{});await W(200);await ev(()=>{CAD.setLevel('OG');CAD.renderPlan()});await view(3.5,2.3,120);await W(300);
const v2=await werte();
ok(v2.b===v.b&&v2.hk===v.hk&&v2.st===v.st&&v2.b===v2.bSoll,'EG +0.30 (±0.00 geht mit): Koten unverändert '+v2.hk+' / '+v2.b+' / '+v2.st);
await p.screenshot({path:'/tmp/161-koten.png'});

/* ================= Planblatt und SVG-Export ================= */
await p.click('[data-pb="p+:"]');await W(500);await p.selectOption('#lvadd','l:OG');await p.click('[data-la="vadd"]');await W(600);
await ev(()=>{const S=CAD.M.sheets[CAD.M.sheets.length-1],v=S.vps[S.vps.length-1];v.x=300;v.y=250;CAD.renderPlan()});await W(500);// Lage auf dem Blatt (Vorgabe lag ausserhalb)
const bl=await ev(()=>{const svg=CAD.svg,bel=svg.querySelector('[clip-path*="hucl_"]'),t=[...svg.querySelectorAll('text')].find(x=>x.textContent==='Sitzplatz');
 return{bel:!!bel,t:!!t,nach:!!(bel&&t&&bel.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING)}});
ok(bl.bel&&bl.t&&bl.nach,'Planblatt: Text nach dem Belag '+JSON.stringify(bl));
await p.screenshot({path:'/tmp/161-planblatt.png'});
{const t=await ev(()=>{const e=[...CAD.svg.querySelectorAll('text')].find(x=>x.textContent==='Sitzplatz');const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});
 await p.mouse.move(t[0],t[1]);for(let k=0;k<4;k++){await p.mouse.wheel(0,-240);await W(60)}await W(400);await p.screenshot({path:'/tmp/161-planblatt-zoom.png'})}
{const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#rb [data-rbk="ex:svg"]')]);const s=require('fs').readFileSync(await dl.path(),'utf8');
 const ib=s.search(/clip-path="url\(#hucl_/),it=s.indexOf('>Sitzplatz<');ok(ib>0&&it>ib,'SVG-Export: Text nach dem Belag ('+ib+' < '+it+')')}
await p.click('#pbtree >> text=Obergeschoss');await W(500);

/* ================= 3. Garage ================= */
await ev(()=>{const C=CAD,M=C.M;C.setLevel('EG');const Wl=(P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv:'EG',a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl([[20,0],[23.6,0],[23.6,6.4],[20,6.4]]);Wl([[30,0],[35.4,0],[35.4,6.4],[30,6.4]]);Wl([[40,0],[46.2,0],[46.2,6.4],[40,6.4]]);C.commit();C.select(null);C.renderPlan()});
await W(800);await p.click('#ssel [data-s="100"]');await W(200);await view(33,3.2,40);await W(400);
const raumBei=(x,y)=>ev(([x,y])=>{const r=CAD.M.rooms.find(r=>r.lv==='EG'&&CAD.inPoly([x,y],r.poly));return r&&{id:r.id,name:r.name,nutz:r.nutz,fix:!!r.nameFix}},[x,y]);
let r1=await raumBei(21.8,3.2),r2=await raumBei(32.7,3.2),r3=await raumBei(43.1,3.2);
ok(r1&&r2&&r3&&[r1,r2,r3].every(r=>r.name==='Raum ?'),'drei Räume aus den Wänden: '+JSON.stringify([r1,r2,r3]));
// Garagentor: Wand anklicken, «garagentor» in die Befehlszeile
{const q=await S([21.8,0]);await p.mouse.click(q[0],q[1]);await W(300)}
ok(await ev(()=>CAD.kindOf(CAD.sel||'')==='wall'),'Südwand gewählt');
await p.fill('#cmd','garagentor');await p.press('#cmd','Enter');await W(600);
ok(await ev(()=>CAD.M.open.some(o=>o.ea==='garage')),'Garagentor gesetzt');
r1=await raumBei(21.8,3.2);ok(r1.name==='Garage'&&r1.nutz==='Abstellen','Raum mit Garagentor heisst «Garage» (Nutzung '+r1.nutz+'): '+r1.name);
ok(await ev(id=>{const t=document.querySelector(`#svg [data-tx="r:${id}:name"]`);return t&&t.textContent},r1.id)==='Garage','Stempel zeigt «Garage»');
// zwei Autos in den zweiten Raum
await p.keyboard.press('Escape');await ev(()=>CAD.select(null));
const setze=async(k,x,y)=>{await ev(k=>CAD.SYMB.pick(k),k);await W(150);const s=await S([x,y]);await p.mouse.move(s[0]-15,s[1]-8);await p.mouse.move(...s,{steps:4});await W(120);await p.mouse.click(...s);await W(300);
 return ev(()=>{const a=CAD.M.symb;return a[a.length-1]})};
const a1=await setze('fz_pw',31.6,3.2);r2=await raumBei(32.7,3.2);ok(a1&&a1.s==='fz_pw'&&r2.name==='Garage','ein Auto (Breite 5.04 m) → «Garage»: '+r2.name);
await p.keyboard.press('Escape');
const a2=await setze('fz_pw',33.8,3.2);await p.keyboard.press('Escape');await W(300);r2=await raumBei(32.7,3.2);
ok(a2&&a2.s==='fz_pw'&&r2.name==='Doppelgarage','zwei Autos → «Doppelgarage»: '+r2.name);
// dritter Raum 5.84 m breit mit Garagentor → «Doppelgarage» (Breite ≥ 5.50 m)
await ev(()=>CAD.select(null));{const q=await S([43.1,0]);await p.mouse.click(q[0],q[1]);await W(300)}
await p.fill('#cmd','garagentor 5.0');await p.press('#cmd','Enter');await W(600);await p.keyboard.press('Escape');
r3=await raumBei(43.1,3.2);ok(r3.name==='Doppelgarage','Garagentor, Breite 5.84 m → «Doppelgarage»: '+r3.name);
// AZ zieht beide ab
const az=await ev(()=>{const g=CAD.NW.levelGeo('EG');return{abz:g.abz.map(a=>a.name+' '+a.A.toFixed(2)),ab:g.ab,AG:g.AG,agf:g.agf,rows:CAD.NW.azCalc().rows.map(r=>[r.l.id,r.zaehlt,r.g.agf.toFixed(2)])}});
ok(az.abz.some(s=>/^Garage /.test(s))&&az.abz.some(s=>/^Doppelgarage /.test(s)),'AZ: Garage und Doppelgarage werden abgezogen '+JSON.stringify(az.abz));
// Abzug nur innerhalb der anrechenbaren Fläche (Plankontrolle 911): die Garagen liegen hier ausserhalb des Hausumrisses, zählen also gar nicht
ok(Math.abs(az.agf-Math.max(0,az.AG-az.ab))<1e-6&&az.agf<=az.AG+1e-6,'AZ EG: anrechenbar '+az.agf.toFixed(2)+' = '+az.AG.toFixed(2)+' − '+az.ab.toFixed(2));
// Name von Hand bleibt
await ev(id=>{const r=CAD.findAny(id);r.name='Werkstatt';CAD.commit()},r1.id);r1=await raumBei(21.8,3.2);
ok(r1.name==='Werkstatt'&&r1.fix,'von Hand umbenannt: bleibt «Werkstatt»');
await p.screenshot({path:'/tmp/161-garage.png'});
}catch(e){console.log('FEHLER Ausnahme',e.message);fehler.push(e.message);process.exitCode=1}
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
