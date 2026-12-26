// mod:raster – Achsraster aus Rechteck, Masskette ändern, Achse ziehen, Fang, Schnitt; Aufbau-Beschriftung zusammengefasst;
// Prüfliste zum Abarbeiten; Details öffnen genau das gewählte Detail (auch aus anderem Schnitt)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,m)=>{if(!c){errs.push('FEHLT: '+m);console.log('FEHLT',m)}else console.log('ok',m)};
const scr=async w=>p.evaluate(w=>{const r=document.querySelector('#svg').getBoundingClientRect(),q=__cad.W2S(w);return[r.left+q[0],r.top+q[1]]},w);
const ziehen=async(a,c)=>{const A=await scr(a),Z=await scr(c);await p.mouse.move(A[0],A[1]);await p.mouse.down();await p.mouse.move((A[0]+Z[0])/2,(A[1]+Z[1])/2,{steps:4});await p.mouse.move(Z[0],Z[1],{steps:4});await p.mouse.up();await p.waitForTimeout(400)};
const near=(a,b)=>Math.abs(a-b)<1e-3;

/* 1) Achsraster: Rechteck aufziehen, Abstände eingeben */
await p.keyboard.press('g');await p.waitForTimeout(200);
ok(await p.isVisible('#topt [data-rgm="raster"]'),'Werkzeug Achsraster (G) mit Modus Raster');
const e=await p.evaluate(()=>CAD.extents(CAD.M.cur));
await ziehen([e[0],e[1]],[e[2],e[3]]);
ok(await p.isVisible('#rgdlg'),'Eingabe nach dem Rechteck');
await p.fill('#rg_x','3.60 3×2.20');await p.fill('#rg_y','2×4.17');await p.waitForTimeout(200);
ok(/5 Achsen/.test(await p.textContent('#rg_xi')),'Anzeige: 5 Achsen');
await p.screenshot({path:'/tmp/cadtest-raster1.png'});
await p.click('#rgdlg [data-rgd="ok"]');await p.waitForTimeout(300);
let st=await p.evaluate(()=>({g:CAD.M.raster,n:CAD.M.axes.map(a=>a.name).join(',')}));
ok(st.g.length===1&&st.g[0].xs.join()==='3.6,2.2,2.2,2.2'&&st.g[0].ys.join()==='4.17,4.17','Raster gespeichert '+JSON.stringify(st.g));
ok(st.n==='1,2,3,4,5,A,B,C','Achsen 1–5 und A–C');
// gleichmässig «5» = 5 Achsen über die Länge (Befehlszeile prüft die Leseweise)
ok(await p.evaluate(()=>{const r=CAD.rasterMod.parseSpans('5',16);return r.sp.length===4&&r.sp[0]===4}),'«5» = 5 Achsen gleichmässig');
await p.keyboard.press('v');await p.waitForTimeout(200);
// in jedem Geschoss sichtbar
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-raster] [data-rgspan]').length===6&&document.querySelectorAll('#svg [data-fang="achse"]').length===8),'Raster und Masskette im Obergeschoss');
await p.screenshot({path:'/tmp/cadtest-raster2.png'});
// Abstand in der Masskette anklicken und ändern
let bb=await p.locator('#svg [data-rgspan="RG1:x:0"] rect').boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(200);
ok(await p.isVisible('#rgin'),'Eingabefeld beim Achsabstand');
await p.fill('#rgin','4.00');await p.press('#rgin','Enter');await p.waitForTimeout(300);
st=await p.evaluate(()=>({xs:CAD.M.raster[0].xs,x2:CAD.M.axes.find(a=>a.name==='2').a[0],x5:CAD.M.axes.find(a=>a.name==='5').a[0]}));
ok(near(st.xs[0],4)&&near(st.x2-e[0],4),'Abstand 1–2 = 4.00, Achse 2 gewandert '+JSON.stringify(st));
// einzelne Achse ziehen (Achse 3 um 0.5 m nach rechts): nur Nachbarabstände ändern sich
const x3=await p.evaluate(()=>CAD.M.axes.find(a=>a.name==='3').a[0]),ym=(e[1]+e[3])/2+2;// mod:praezis – nicht neben dem Kamin loslassen (dessen Kantenmitte ist jetzt fangbar)
await ziehen([x3,ym],[x3+.5,ym]);
st=await p.evaluate(()=>CAD.M.raster[0].xs);ok(near(st[1],2.7)&&near(st[2],1.7)&&near(st[3],2.2),'Achse 3 gezogen: '+st.join(' '));
ok(await p.evaluate(()=>CAD.sel&&CAD.findAny(CAD.sel).name==='3'),'Achse 3 gewählt');
await p.screenshot({path:'/tmp/cadtest-raster3.png'});
// Wand fängt am Schnittpunkt der Achsen
const X=await p.evaluate(()=>{const a=CAD.M.axes,x=a.find(q=>q.name==='4').a[0],y=a.find(q=>q.name==='B').a[1];return[x,y]});
await p.keyboard.press('w');await p.waitForTimeout(150);
let s=await scr(X);await p.mouse.move(s[0]+3,s[1]-3,{steps:3});await p.mouse.click(s[0]+3,s[1]-3);await p.waitForTimeout(150);
s=await scr([X[0],X[1]+2]);await p.mouse.move(s[0],s[1],{steps:3});await p.mouse.click(s[0],s[1]);await p.waitForTimeout(150);await p.keyboard.press('Escape');await p.waitForTimeout(200);
st=await p.evaluate(X=>{const w=CAD.M.walls[CAD.M.walls.length-1];return{a:w.a,lv:w.lv}},X);ok(near(st.a[0],X[0])&&near(st.a[1],X[1]),'Wand beginnt genau im Achsschnittpunkt 4/B '+JSON.stringify(st.a));
await p.keyboard.press('Control+z');await p.waitForTimeout(200);await p.keyboard.press('v');
// Schnitt: senkrechte Achslinien mit Kreis
await p.click('[data-pb="s:A"]');await p.waitForTimeout(700);
st=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-rasterelev] text')].map(t=>t.textContent));ok(['1','2','3','4','5'].every(n=>st.includes(n)),'Achsen 1–5 im Schnitt A '+st.join(','));

/* 2) Aufbau-Beschriftung zusammengefasst */
st=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-aufgilt]')].map(g=>g.dataset.aufgilt));
ok(st.filter(x=>/^Aussenwand/.test(x)).length===1&&st.includes('Aussenwand EG bis OG:'),'Aussenwand einmal «EG bis OG» '+st.join(' | '));
ok(st.includes('Boden EG:')&&st.includes('Boden OG:'),'Böden je Aufbau einmal');
const ueber=await p.evaluate(()=>{const B=[...document.querySelectorAll('#svg [data-aufbau]')].map(g=>{let r=null;g.querySelectorAll('text').forEach(t=>{const b=t.getBBox();r=r?[Math.min(r[0],b.x),Math.min(r[1],b.y),Math.max(r[2],b.x+b.width),Math.max(r[3],b.y+b.height)]:[b.x,b.y,b.x+b.width,b.y+b.height]});return r}).filter(Boolean);
 let n=0;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(a[0]<b[2]-1&&a[2]>b[0]+1&&a[1]<b[3]-1&&a[3]>b[1]+1)n++}return n});
ok(ueber===0,'keine Beschriftung überlappt eine andere');
await p.screenshot({path:'/tmp/cadtest-raster4.png'});

/* 3) Prüfliste */
ok(await p.evaluate(()=>/^Anklicken zeigt/.test(document.querySelector('#pq .pqk').textContent)&&/\d/.test(document.querySelector('#pq .pqb').textContent)&&document.querySelectorAll('#checks .pqg').length>=1),'Kopf mit Zähler und Gruppen');
const idx=await p.evaluate(()=>{const L=CAD.CHK;const i=L.findIndex(c=>c[2]&&!String(c[2]).startsWith('lv:')&&c[2]!=='DACH'&&CAD.kindOf(c[2])!=='dim');return i});
ok(idx>=0,'Eintrag mit Bauteil vorhanden');
const cid=await p.evaluate(i=>CAD.CHK[i][2],idx);
await p.click(`#checks .chk[data-i="${idx}"] .ct`);await p.waitForTimeout(400);
st=await p.evaluate(()=>({v:document.querySelector('#view').className,sel:CAD.sel,bl:!!document.querySelector('#svg [data-pqblink]')}));
ok(st.v==='plan'&&st.sel===cid&&st.bl,'Klick im Schnitt: zum Grundriss, Bauteil gewählt und blinkt '+JSON.stringify(st));
await p.screenshot({path:'/tmp/cadtest-raster5.png'});
const txt=await p.evaluate(i=>CAD.CHK[i][0]+'|'+CAD.CHK[i][1],idx);
await p.click(`#checks .chk[data-i="${idx}"] [data-pqa="ok"]`);await p.waitForTimeout(300);
// mod:symbole3 (Christian 21.12.2026): abgehakt = verschwindet, bis sich das Bauteil ändert; gespeichert in M.pruefQuitt
await p.waitForTimeout(500);
ok(await p.evaluate(t=>!CAD.CHK.some(c=>c[0]+'|'+c[1]===t)&&![...document.querySelectorAll('#checks .chk .ct')].some(x=>t.endsWith('|'+x.textContent))&&Object.keys(CAD.M.pruefQuitt||{}).length===1&&localStorage.getItem('bzcad-proto-v4').includes('pruefQuitt'),txt),'erledigt abgehakt: verschwindet, gespeichert');
const n0=await p.evaluate(()=>document.querySelectorAll('#checks .chk').length);
const j=await p.evaluate(()=>+document.querySelector('#checks .chk:not(.erl):not(.ok)[data-i]').dataset.i);
await p.click(`#checks .chk[data-i="${j}"] [data-pqa="aus"]`);await p.waitForTimeout(300);
await p.waitForTimeout(500);
ok(await p.evaluate(n0=>document.querySelectorAll('#checks .chk').length===n0-1&&/2 abgehakt/.test(document.querySelector('#checks .s3q').textContent),n0),'ausgeblendet (= abgehakt, «2 abgehakt · zeigen»)');
await p.screenshot({path:'/tmp/cadtest-raster6.png',clip:{x:1170,y:300,width:270,height:560}});

/* 4) Details: genau das gewählte öffnen */
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
await p.click('[data-t="detail"]');await p.waitForTimeout(400);await p.evaluate(()=>{CAD.pv.cx-=3;CAD.renderPlan()});/* Werkzeug-Optionen liegen oben links über dem Plan */await ziehen([-.6,2.55],[.75,3.3]);
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await p.click('[data-t="detail"]');await p.waitForTimeout(400);await ziehen([6,-.6],[7.4,.6]);
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
for(const k of [1,0,1]){const g=p.locator('#svg [data-detref]').nth(k),id=await g.getAttribute('data-detref');const b2=await g.locator('circle').boundingBox();await p.mouse.click(b2.x+b2.width/2,b2.y+b2.height/2);await p.waitForTimeout(300);
 const nr=await p.evaluate(id=>CAD.M.details.find(d=>d.id===id).nr,id);ok(await p.evaluate(nr=>document.querySelector('#plbl').textContent.startsWith('Detail '+nr+' '),nr),'Marke öffnet Detail '+nr);await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300)}
ok(await p.evaluate(()=>CAD.M.details.every(d=>d.vorlage==='modell')),'Detail zeigt die markierte Stelle (Ausschnitt aus Modell)');
// Detail in einem zweiten Schnitt B: bleibt beim eigenen Schnitt, auch wenn Schnitt A aktiv ist
await p.evaluate(()=>{CAD.secGet();CAD.M.secs.push({id:'B',a:[3,-2],b:[3,10]});CAD.commit()});
await p.click('[data-pb="s:B"]');await p.waitForTimeout(500);await p.click('#detbar [data-db="rect"]');
const uB=await p.evaluate(()=>{const S=CAD.secGet(),u=[S.b[0]-S.a[0],S.b[1]-S.a[1]],l=Math.hypot(...u);return(-.17-S.a[1])*u[1]/l});
await ziehen([uB-.7,.6],[uB+.8,-.6]);
st=await p.evaluate(()=>{const d=CAD.M.details[CAD.M.details.length-1];return{src:d.src,svg:document.querySelector('#svg').innerHTML.length}});
ok(st.src==='s:B','Detail aus Schnitt B gemerkt ('+st.src+')');
await p.click('[data-pb="s:A"]');await p.waitForTimeout(400);
await p.click(`[data-pb^="det:D3_"]`);await p.waitForTimeout(400);
const s2=await p.evaluate(()=>document.querySelector('#svg').innerHTML.length);ok(Math.abs(s2-st.svg)<50,'Detail 3 gleich, obwohl Schnitt A aktiv war ('+st.svg+'/'+s2+')');
await p.screenshot({path:'/tmp/cadtest-raster7.png'});
console.log('errs',errs);await zu()})();
