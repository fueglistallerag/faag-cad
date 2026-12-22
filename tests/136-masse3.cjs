// Automatische Vermassung aussen (mod/masse3.js, Christian 20.12.2026): Ketten parallel zur schrägen Fassade
// (Öffnungen, Wandenden, Gesamt), rechtwinklige Gesamtkette x/y, Ketten ausserhalb von Terrasse/Vordach, keine Doppelketten.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 const view=(cx,cy,s)=>ev(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const last=()=>ev(()=>JSON.parse(JSON.stringify(CAD.masse3.last)));
 // Masszahlen ausserhalb der Bauteile: Weltkoordinate und Text
 const texte=()=>ev(()=>[...document.querySelectorAll('#svg text')].filter(t=>!t.closest('[data-id]')&&/^\s*\d/.test(t.textContent)).map(t=>{const m=/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(t.getAttribute('transform')||'');return m?{w:CAD.S2W(+m[1],+m[2]),t:t.textContent}:null}).filter(Boolean));
 /* ---------- 1. Schräge Fassade im EG ---------- */
 // Nordwand schräg (Osten 1.50 tiefer), Südwestecke abgeschrägt
 await ev(()=>{const W=id=>CAD.M.walls.find(w=>w.id===id);W('W2').b=[10,6.5];W('W3').a=[10,6.5];W('W1').a=[1.5,0];W('W4').b=[0,1.5];
  CAD.M.walls.push({id:'W90',lv:'EG',type:'AW36',a:[0,1.5],b:[1.5,0]});CAD.refitRooms=true;CAD.commit()});
 await view(5,4,40);await p.waitForTimeout(200);
 let L=await last();const g3=L.schraeg.find(g=>g.walls.includes('W3')),g90=L.schraeg.find(g=>g.walls.includes('W90'));
 ok(g3&&g90,'Ketten an beiden schrägen Wänden '+JSON.stringify(L.schraeg.map(g=>g.walls)));
 const ops=await ev(()=>CAD.opsOf(CAD.findAny('W3')).map(o=>o.w));
 ok(g3.rows[0].ts.length===2+2*ops.length,'erste Kette: Wandenden und alle Öffnungen ('+ops.length+')');
 const d0=g3.rows[0].ts.slice(1).map((v,i)=>Math.round((v-g3.rows[0].ts[i])*1000)/1000);
 ok(ops.every(w=>d0.some(d=>Math.abs(d-w)<0.002)),'Öffnungen im Rohmass (Breite = Lichtmass Rohbau) '+d0);
 const keys=g3.rows.map(r=>r.ts.join(','));ok(new Set(keys).size===keys.length&&g3.rows.length===2,'keine Doppelkette an der schrägen Wand (Öffnungen + Gesamt)');
 ok(g90.rows.length===1,'kurze Schräge ohne Öffnung: nur eine Kette');
 // parallel zur Wand: Masslinien der schrägen Kette haben die Richtung der Wand
 const par=await ev(()=>{const w=CAD.findAny('W3'),u=[w.b[0]-w.a[0],w.b[1]-w.a[1]],a=Math.atan2(-u[1],u[0]);
  const ls=[...document.querySelectorAll('#svg [data-m3] line')].map(l=>[+l.getAttribute('x1'),+l.getAttribute('y1'),+l.getAttribute('x2'),+l.getAttribute('y2')]).filter(q=>Math.hypot(q[2]-q[0],q[3]-q[1])>60);
  return ls.some(q=>{let b=Math.atan2(q[3]-q[1],q[2]-q[0]),d=Math.abs(((b-a)%Math.PI+Math.PI)%Math.PI);return Math.min(d,Math.PI-d)<0.01})});
 ok(par,'Masslinie parallel zur schrägen Wand');
 ok((await texte()).some(t=>t.t==='10.45'),'Gesamtmass der schrägen Wand 10.45 steht im Plan');
 ok(L.gesamt.some(g=>g.ax===0&&g.side==='s')&&L.gesamt.some(g=>g.ax===1&&g.side==='w'),'rechtwinklige Gesamtkette x (Süd) und y (West) ergänzt '+JSON.stringify(L.gesamt));
 const gx=L.gesamt.find(g=>g.ax===0);ok(Math.abs(gx.len-10.335)<0.002,'Gesamt x über das ganze Gebäude 10.33⁵');
 await p.screenshot({path:'/tmp/cadtest-m3-schraeg.png'});
 // Massketten aus (Darstellung ohne Ketten, wie im Planblatt): an der Schräge nur das Gesamtmass
 await ev(()=>{CAD.chains=false;CAD.renderPlan()});L=await last();
 ok(L.schraeg.every(g=>g.rows.length===1&&g.rows[0].ts.length===2),'Massketten aus: an der Schräge nur das Gesamtmass');
 await ev(()=>{CAD.chains=true;CAD.renderPlan()});
 // Massstab unten auf 1:100: Abstände in Papier-mm bleiben (Kette rückt in Metern weiter weg)
 await p.getByText('1:100',{exact:true}).first().click();await p.waitForTimeout(300);L=await last();
 ok(await ev(()=>CAD.scale===100)&&Math.abs(L.schraeg.find(g=>g.walls.includes('W3')).rows[0].off-1.4)<1e-6,'1:100: erste Kette 14 mm neben der Fassade');
 await p.getByText('1:50',{exact:true}).first().click();await p.waitForTimeout(300);await view(5,4,40);
 // Rechtsklick auf eine Masszahl der schrägen Kette: Menü «Mass …» (mod/masse2.js)
 const tb=await ev(()=>{const t=[...document.querySelectorAll('#svg [data-m3] text')].find(t=>t.textContent==='10.45');const r=t.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
 await p.mouse.click(tb[0],tb[1],{button:'right'});await p.waitForTimeout(250);
 const men=await ev(()=>{const m=[...document.querySelectorAll('div')].find(d=>d.offsetParent&&/^Mass 10\.45/.test((d.textContent||'').trim()));return !!m});
 ok(men,'Rechtsklick auf die schräge Masszahl öffnet das Massmenü');
 await p.keyboard.press('Escape');await p.waitForTimeout(100);
 await p.keyboard.press('Control+z');await p.waitForTimeout(300);
 /* ---------- 2. Terrasse vor der Fassade (OG zurückversetzt) ---------- */
 await p.locator('#pbtree').getByText('Obergeschoss',{exact:true}).first().click();await p.waitForTimeout(300);
 ok(await ev(()=>CAD.M.cur==='OG'),'Obergeschoss im Projektbrowser geöffnet');
 await ev(()=>{const W=id=>CAD.M.walls.find(w=>w.id===id);W('W9').a=[0,2];W('W9').b=[10,2];W('W10').a=[10,2];W('W10').b=[10,6.5];W('W11').a=[10,6.5];W('W12').b=[0,2];W('W14').a=[4.6,2];W('W16').b=[6,7.2];
  CAD.refitRooms=true;CAD.commit()});
 await view(5,4,38);await p.waitForTimeout(300);
 const T=await ev(()=>CAD.huelle.terr('OG').map(t=>t.bx));const tS=T.find(b=>b[1]<0);ok(tS,'Terrasse im Süden erkannt '+JSON.stringify(T));
 const sued=(await texte()).filter(t=>t.w[1]<1.8&&t.w[0]>0&&t.w[0]<10);
 ok(sued.length>=5&&sued.every(t=>t.w[1]<tS[1]),'alle Massketten im Süden ausserhalb (unterhalb) der Terrasse '+sued.length);
 const yMax=Math.max(...sued.map(t=>t.w[1]));ok(tS[1]-yMax>0.2,'Abstand Terrassenrand – erste Kette '+(tS[1]-yMax).toFixed(2)+' m');
 L=await last();const gO=L.schraeg.find(g=>g.walls.includes('W11'));
 ok(gO&&gO.ex>0.1&&gO.rows.every(r=>r.off>gO.ex),'schräge Kette ausserhalb der Terrasse/des Vordachs davor ('+(gO&&gO.ex.toFixed(2))+' m)');
 ok(L.gesamt.length===0,'Gesamtmasse rechtwinklig schon vorhanden: keine zusätzliche Kette (keine Doppelkette)');
 // Ostseite: Ketten neben der Terrasse liegen ausserhalb der Terrasse (Osten)
 const ost=(await texte()).filter(t=>t.w[0]>10.2&&t.w[1]>2&&t.w[1]<6.5);
 const xT=Math.max(...T.map(b=>b[2]));ok(ost.length&&ost.every(t=>t.w[0]>xT),'Ketten im Osten ausserhalb der Terrasse');
 await p.screenshot({path:'/tmp/masse3-ergebnis.png'});
 console.log('errs',errs);
}catch(e){console.log(e.message);console.log('errs',errs.concat(['FEHLER '+e.message]))}
await zu()})();
