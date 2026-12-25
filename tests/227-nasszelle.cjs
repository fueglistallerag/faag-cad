// Nasszellenpläne (mod/nasszelle.js): Eintrag links unter «Pläne» legt je Bad/DU/WC ein Blatt 1:20 mit Grundriss und Wandansichten an, Masse und Bandseite
// wie im Modell, Fehlendes bleibt «offen», Ergänzungen von Hand bleiben und gehen mit dem Apparat mit, Anordnung von Hand bleibt.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const knopf=()=>p.click('#pbtree [data-g="pl"] [data-pb="nz:"]');
const S=()=>p.evaluate(()=>CAD.sheets().filter(s=>s.nz).map(s=>({nr:s.nr,fmt:s.fmt,inh:s.inhalt,v:s.vps.map(v=>[v.v,v.sc,v.x,v.y])})));

// 0) ohne Apparate: kein Blatt, klare Meldung
await knopf();ok((await S()).length===0,'ohne Apparate entsteht kein Blatt');

ok(await p.evaluate(()=>!document.querySelector('#rb .rbb[title^="Nasszellen"]')),'Eintrag links unter «Pläne», kein zweiter Knopf in der Leiste');

// 1) Dusche/WC im EG einrichten: Vorwand mit WC und Lavabo an der Ostwand, Dusche in der Ecke
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,tx,ty,w,d)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false};if(w)e.w=w;if(d)e.d=d;const b=C.SYMB.geoS(e).box;e.p=[tx-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)};
 setz('ZS1','wc',x1,y0+1.1);setz('ZS2','lavabo',x1,y0+1.8);setz('ZS3','dusche',x1,y1-.45);C.commit();
 const w=C.M.walls.find(w=>{const I=C.infC.get(w.id);return w.lv===r.lv&&Math.abs(I.u[0])<.01&&Math.abs(I.a[0]-x1)<.2});C.bad3.vorwandAn(w,null,.15,I0(w));function I0(w){const I=C.infC.get(w.id);return I.n[0]<0?1:-1}});
await knopf();await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().nz);
let s=await S();ok(s.length===1&&/^Nasszelle /.test(s[0].inh),'ein Blatt: '+s[0].inh+', '+s[0].fmt);
const nzV=s[0].v.filter(v=>!v[0].startsWith('b3:'));ok(nzV.map(v=>v[0].split('.')[1]).join('')==='GABCD'&&nzV.every(v=>v[1]===20),'Grundriss und Ansichten A–D 1:20');ok(s[0].v.length===6,'dazu genau ein 3D-Ausschnitt');
let q=await p.evaluate(()=>{const S=CAD.shCur(),[W,H]=CAD.shDim(S),R=S.vps.map(v=>{const r=CAD.renderVP(v);return[v.x-r.w/2,v.y-r.h/2,v.x+r.w/2,v.y+r.h/2+14]});
 const t=document.querySelector('#plan [data-nztab]').getBBox();R.push([t.x,t.y,t.x+t.width,t.y+t.height],[W-190,H-70,W-10,H-10]);const x=[];R.forEach((a,i)=>R.forEach((b,j)=>{if(i<j&&a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])x.push([i,j])}));return{x,raus:R.some(a=>a[0]<10||a[1]<8||a[2]>W-8||a[3]>H-8)}});
ok(!q.x.length&&!q.raus,'nichts überdeckt sich, alles im Rahmen '+JSON.stringify(q));

// 2) Masse = Modell
q=await p.evaluate(()=>{const C=CAD,E=C.M.nz[0],X=C.nasszelle.geo(E),P=X.r.poly,m=k=>{const d=document.createElement('div');d.innerHTML='<svg>'+C.renderVP({id:'_t'+k,v:'nz:'+E.id+'.'+k,sc:20}).inner+'</svg>';return{z:[...d.querySelectorAll('[data-nzm]')].map(e=>+e.dataset.nzm),k:[...d.querySelectorAll('[data-nzk]')].map(e=>+e.dataset.nzk),band:[...d.querySelectorAll('[data-nzband]')].map(e=>e.dataset.nzband),app:[...new Set([...d.querySelectorAll('[data-nzapp]')].map(e=>e.dataset.nzapp))].sort()}};
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),B=C.SYMB.geoS(X.S.find(e=>e.s==='wc')).box.map(q=>q[1]);return{B:Math.max(...xs)-Math.min(...xs),T:Math.max(...ys)-Math.min(...ys),wc:(Math.min(...B)+Math.max(...B))/2-Math.min(...ys),G:m('G'),A:m('A'),Bv:m('B'),C:m('C'),D:m('D'),H:X.lv.h-C.FA-.28,F:C.M.open.filter(o=>o.kind==='fenster').map(o=>[o.w,o.h,o.sill])}});
const hat=(L,v)=>L.some(x=>Math.abs(x-v)<.0026);await p.evaluate(()=>CAD.renderPlan());// renderVP zeichnet in dieselbe Fläche
const summe=(L,v)=>L.some((x,i)=>{let s=0;for(let j=i;j<L.length&&s<v+.01;j++){s+=L[j];if(Math.abs(s-v)<.0026)return true}return false});// Achse über mehrere Glieder der Kette
ok(hat(q.G.z,q.B)&&hat(q.G.z,q.T)&&summe(q.G.z,q.wc)&&hat(q.G.z,.15),'Grundriss: Raum '+q.B.toFixed(3)+' × '+q.T.toFixed(3)+', WC-Achse '+q.wc.toFixed(3)+', Vorwand 15');
ok(q.G.app.join()==='ZS1,ZS2,ZS3'&&q.Bv.app.join()==='ZS1,ZS2,ZS3','alle Apparate im Grundriss und in Ansicht B');
ok(hat(q.Bv.k,.9)&&hat(q.Bv.k,.43)&&hat(q.Bv.k,q.H)&&hat(q.Bv.k,-.12),'Koten Waschtisch, WC, Decke roh, Boden roh '+q.Bv.k.join(' '));
ok(hat(q.A.z,.6)&&hat(q.A.z,1.5),'Ansicht A: Fenster 60/60, Brüstung 1.50');
// Bandseite der Türe wie im Grundriss: Band in Blickrichtung Süd links oder rechts
{const b=await p.evaluate(()=>{const C=CAD,X=C.nasszelle.geo(C.M.nz[0]),y0=Math.min(...X.r.poly.map(q=>q[1])),xs=X.r.poly.map(q=>q[0]);const o=C.M.open.find(o=>{if(o.kind!=='tuer')return false;const w=C.M.walls.find(w=>w.id===o.wall),I=C.infC.get(w.id),c=C.pt(I,o.t,0);return w.lv===X.r.lv&&Math.abs(c[1]-y0)<.2&&c[0]>Math.min(...xs)&&c[0]<Math.max(...xs)}),I=C.infC.get(o.wall),h=C.pt(I,o.hinge==='r'?o.t+o.w/2:o.t-o.w/2,0),c=C.pt(I,o.t,0);return h[0]>c[0]?'l':'r'});ok(q.C.band.join()===b,'Türe Ansicht C: Band '+q.C.band+' wie im Modell '+b)}
ok(await p.evaluate(()=>[...document.querySelectorAll('#plan [data-nztab] [data-tx]')].filter(e=>e.textContent==='offen').length)>8,'nicht Bekanntes steht als «offen»');
ok(await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Dusche/WC');return !!document.querySelector('#plan [data-nzpl]')&&r.pl.every(q=>q.rh)&&r.plf.fb===.6&&r.plf.fh===.3&&!r.plf.p&&!CAD.M.bel}),'Bürostandard: 30/60 quer, raumhoch, Produkt offen');

// 3) Angabe eintragen: Doppelklick auf «offen»
{const b=await p.locator('#plan [data-tx$=":wandf"]').boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForFunction(()=>{const i=document.querySelector('#inlEd');return i&&i.style.display==='block'});await p.keyboard.type('30 × 60 cm, Muster grau');await p.keyboard.press('Enter');
 ok(await p.evaluate(()=>CAD.M.nz[0].txt.wandf==='30 × 60 cm, Muster grau'&&[...document.querySelectorAll('#plan [data-nztab] text')].some(t=>t.textContent==='30 × 60 cm, Muster grau')),'Format der Wandplatten eingetragen')}

// kleines Fenster: Zeilen nur 4 px auseinander, der Doppelklick trifft trotzdem die eigene Zeile
{await p.setViewportSize({width:1360,height:800});await p.evaluate(()=>{CAD.LPV.fit=false;CAD.renderPlan()});const f=[];
 for(const k of ['ZS1_druck','ZS1_sitz','ZS2_arm','ZS2_unter','fuge']){const lo=p.locator(`#plan [data-tx$=":${k}"]`).first();await lo.waitFor({state:'visible'});const b=await lo.boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForFunction(()=>document.querySelector('#inlEd').style.display==='block');await p.keyboard.press('Control+A');await p.keyboard.type('T '+k);await p.keyboard.press('Enter');if(!await p.evaluate(k=>CAD.M.nz[0].txt[k]==='T '+k,k))f.push(k)}
 ok(!f.length,'kleines Fenster: Doppelklick trifft die richtige Zeile '+f);await p.setViewportSize({width:1700,height:1000});await p.evaluate(()=>{CAD.LPV.fit=false;CAD.renderPlan()})}

// 4) Ansicht B öffnen, Text am Waschtisch und Linie von Hand
await p.evaluate(()=>{const S=CAD.shCur();CAD.openVP(S.vps.find(v=>v.v.endsWith('.B')))});await p.waitForFunction(()=>CAD.viewMode==='nz');
const lage=()=>p.evaluate(()=>{const r=document.querySelector('#beakt [data-nzapp="ZS2"] path').getBoundingClientRect();return[r.left+r.width/2,r.top]});
await p.waitForTimeout(200);let L=await lage();await p.click('#props [data-nzt="txt"]');L=await lage();await p.mouse.click(L[0],L[1]-60);await p.waitForTimeout(150);await p.keyboard.type('Spiegelschrank bündig');await p.keyboard.press('Enter');
await p.waitForFunction(()=>(CAD.M.nz[0].add||[]).length===1);
ok(await p.evaluate(()=>CAD.M.nz[0].add[0].an.id==='ZS2'),'Text hängt am Waschtisch');
await p.click('#props [data-nzt="lin"]');L=await lage();await p.mouse.click(L[0]-200,L[1]-150);await p.mouse.move(L[0]-120,L[1]-149);await p.mouse.click(L[0]-120,L[1]-149);await p.waitForFunction(()=>CAD.M.nz[0].add.length===2);
q=await p.evaluate(()=>CAD.M.nz[0].add[1].p);ok(Math.abs(q[0][1]-q[1][1])<1e-6,'Linie rastet waagrecht');
await p.click('#props [data-nzt="kote"]');L=await lage();await p.mouse.click(L[0]-250,L[1]-30);await p.waitForFunction(()=>CAD.M.nz[0].add.length===3);await p.keyboard.press('Delete');ok(await p.evaluate(()=>CAD.M.nz[0].add.length===2),'Entf löscht die gewählte Kote');
const txtLage=()=>p.evaluate(()=>{const g=[...document.querySelectorAll('#beakt [data-nza]')].find(g=>/Spiegelschrank/.test(g.textContent)),a=document.querySelector('#beakt [data-nzapp="ZS2"] path').getBoundingClientRect(),t=g.querySelector('text').getBoundingClientRect();return[t.left-a.left,a.left]});
const vor=await txtLage();
await p.evaluate(()=>{CAD.M.symb.find(e=>e.id==='ZS2').p[1]+=.2;CAD.commit();CAD.renderPlan()});
const nach=await txtLage();ok(Math.abs(vor[1]-nach[1])>10&&Math.abs(vor[0]-nach[0])<1,'Waschtisch verschoben: Text geht mit '+vor.map(Math.round)+' → '+nach.map(Math.round));

// 5) erneut erzeugen: selbes Blatt, Ergänzungen und Angaben bleiben, auch mit neuer Raumnummer; Anordnung von Hand bleibt
await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.id===CAD.M.nz[0].r);r.id='R99';CAD.commit()});
await knopf();await p.waitForFunction(()=>CAD.viewMode==='layout');s=await S();ok(s.length===1,'zweiter Klick: dasselbe Blatt');
ok(await p.evaluate(()=>{const E=CAD.M.nz;return E.length===1&&E[0].r==='R99'&&E[0].add.length===2&&!!E[0].txt.wandf&&/Spiegelschrank/.test(document.querySelector('#plan').textContent)}),'Ergänzungen und Angaben bleiben, stehen auf dem Blatt');
await p.evaluate(()=>{CAD.shCur().vps[1].x+=5;CAD.commit()});const h=JSON.stringify((await S())[0].v);await knopf();ok(JSON.stringify((await S())[0].v)===h,'von Hand verschoben: bleibt');

// 6) halbhohe Vorwand: Oberkante in der Ansicht, dahinter die Wand bis zur Decke
await p.evaluate(()=>{const v=CAD.M.walls.find(w=>w.vw);v.h=1.2;CAD.commit()});
q=await p.evaluate(()=>{const C=CAD,X=C.nasszelle.geo(C.M.nz[0]),d=document.createElement('div');d.innerHTML='<svg>'+C.renderVP({id:'_h',v:'nz:'+C.M.nz[0].id+'.B',sc:20}).inner+'</svg>';const k=C.LK*1000/20,Hh=[...d.querySelectorAll('path')].map(e=>(e.getAttribute('d')||'').match(/-?[\d.]+/g)||[]).filter(a=>a.length===8).map(a=>[Math.max(a[1],a[5])-Math.min(a[1],a[5]),Math.abs(a[2]-a[0])]).filter(a=>a[1]/k>1);C.renderPlan();return{n:Hh.map(a=>+(a[0]/k).toFixed(2))}});
ok(q.n.includes(1.2)&&q.n.some(v=>v>2.2),'halbhohe Vorwand 1.20 und Wand dahinter '+q.n);

// 7) speichern und laden
q=await p.evaluate(()=>{const C=CAD,m=JSON.parse(JSON.stringify(C.M));C.setModel(m);C.commit();C.renderPlan();return[C.M.nz.length,C.M.nz[0].add.length,C.sheets().filter(s=>s.nz).length]});ok(q.join()==='1,2,1','nach dem Laden alles da');
if(process.env.BILD){await p.evaluate(()=>{CAD.LPV.fit=false;CAD.renderPlan()});await p.screenshot({path:process.env.BILD})}
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
