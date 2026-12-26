// Schlusskontrolle (mod/schluss.js): sauberes Haus ohne Fehlalarm, eingebaute Fehler werden gefunden, am Modell ändert sich nichts.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();await baueTesthaus(p);
const fertig=()=>p.waitForFunction(()=>CAD.schluss.R&&CAD.schluss.R.v===CAD.VER&&!document.querySelector('[data-skneu]').disabled);
const lies=()=>p.evaluate(()=>Object.fromEntries(CAD.schluss.R.P.map(q=>[q.n,{s:CAD.schluss.stand(q),L:q.L.map(c=>c[0]+' '+c[1])}])));
const W='Wände überschneiden sich nicht',T='Treppen sind frei',D='Nichts liegt doppelt',G='Gesetzte Masse enden an einem Bauteil',PL='Plan und Liste stimmen überein',NR='Nummern sind eindeutig',B='Blätter sind vollständig';
// 1) sauber: Tür, Treppe, Möbel und Mass richtig gesetzt
await p.evaluate(()=>{const M=CAD.M,st=M.store,A=8*Math.PI/180;st.walls.find(w=>w.id==='TW14').b=[...st.walls.find(w=>w.id==='TW11').a];// offene Ecke der Attika schliessen
 const R=q=>[q[0]*Math.cos(A)-q[1]*Math.sin(A),q[0]*Math.sin(A)+q[1]*Math.cos(A)];window.__R=R;
 M.open.length=0;M.open.push({id:'X1',kind:'tuer',wall:'TW5',tpl:'T90',t:3,w:.9,h:2.1,sill:0,hinge:'l',swing:'in',ph:'n'},{id:'X2',kind:'fenster',wall:'TW1',tpl:'F120',t:3,w:1.2,h:1.4,sill:.9,ph:'n'});
 M.symb.push({id:'XS1',lv:'EG',s:'tisch4',p:R([8,5]),rot:8,ph:'n'});
 const w=M.walls.find(x=>x.id==='TW1');M.dims.push({id:'XD1',lv:'EG',pts:[[...w.a],[...w.b]],base:R([0,-2]),dir:8,ph:'n'});CAD.commit()});
const vor=await p.evaluate(()=>JSON.stringify(CAD.M)),plan=()=>p.evaluate(()=>{const s=CAD.svg.cloneNode(true);s.querySelectorAll('.hint').forEach(h=>h.remove());return s.innerHTML}),bild=await plan();
await p.click('[data-pb="sk:auf"]');await fertig();let r=await lies();
for(const n of [W,T,D,G,PL,NR])ok(r[n].s==='ok','sauber: '+n+' '+r[n].L.join(' / '));
ok(vor===await p.evaluate(()=>JSON.stringify(CAD.M)),'Modell unverändert');{const b=await plan();let i=0;while(i<b.length&&b[i]===bild[i])i++;ok(b===bild,'Plan am Bildschirm unverändert'+(b===bild?'':` ${bild.slice(i-80,i+80)} → ${b.slice(i-80,i+80)}`))}
await p.screenshot({path:'/tmp/t340-sauber.png'});
// 2) je Punkt ein Fehler
await p.evaluate(()=>{const M=CAD.M,st=M.store,R=window.__R,IW=M.walls.find(w=>w.id==='TW5').type,N=(id,lv,a,b)=>st.walls.push({id,lv,a:R(a),b:R(b),type:IW,ph:'n'});
 N('W91','OG',[6.03,1],[6.08,8]);// auf der Mittelwand
 N('W92','EG',[8,3],[5.7,3]);// ragt durch die Mittelwand
 M.stairs.push(Object.assign(CAD.mkStair('EG',R([2,1.5]),R([2,6]),1),{id:'FT'}));
 M.symb.push({...M.symb.find(s=>s.id==='XS1'),id:'FS'});
 M.open.push({...M.open.find(o=>o.id==='X2'),id:'FO',t:3.8});
 const d=M.dims.find(q=>q.id==='XD1');M.dims.push({...d,id:'FD',pts:[d.pts[0],[d.pts[1][0]-.4,d.pts[1][1]+.9]]});CAD.commit()});
await p.evaluate(()=>{const s=CAD.M.stairs.find(x=>x.id==='FT'),h=CAD.STX.holes(s)[0],P=h.poly||[[h[0],h[1]],[h[2],h[1]],[h[2],h[3]],[h[0],h[3]]],m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],T=CAD.STX.shape(s).treads.slice(-3)[0].poly;
 const c=CAD.centroid(T),q=window.__R([1,0]);CAD.M.store.walls.push({id:'W93',lv:'OG',a:[c[0]-q[0]*.9,c[1]-q[1]*.9],b:[c[0]+q[0]*.9,c[1]+q[1]*.9],type:CAD.M.walls.find(w=>w.id==='TW5').type,ph:'n'});CAD.commit()});
ok(/Seither wurde gezeichnet/.test(await p.innerText('#sk')),'Hinweis, dass der Bericht älter ist als die Zeichnung');
await p.click('[data-skneu]');await fertig();r=await lies();const hat=(n,x)=>ok(r[n].s==='f'&&r[n].L.some(t=>x.test(t)),n+': '+x+' in '+r[n].L.join(' / '));
hat(W,/W92 ragt .* cm durch Wand/);hat(D,/W91 .*aufeinander|TW\d+ und W91 .*aufeinander/);hat(D,/liegt doppelt \(XS1 und FS\)/);hat(D,/überdecken sich um 40 cm/);hat(T,/Wand W93 steht im Treppenloch .*Tritt \d+/);hat(G,/Mass FD endet an keinem Bauteil/);
await p.screenshot({path:'/tmp/t340-fehler.png'});
// 3) Eintrag anklicken zeigt die Stelle, ✓ hakt ab
const e=p.locator('.ske',{hasText:'W92 ragt'});await e.locator('div').first().click();{const q=await p.evaluate(()=>[CAD.sel,CAD.M.cur]);ok(q[0]==='W92'&&q[1]==='EG','Klick wählt die Wand '+q)}
const n0=await p.locator('.ske').count();await p.locator('.ske',{hasText:'W92 ragt'}).locator('[data-skok]').click();ok(await p.locator('.ske').count()===n0-1&&/1 abgehakt/.test(await p.innerText('#sk')),'abgehakt');
await p.click('[data-skneu]');await fertig();ok(await p.locator('.ske',{hasText:'W92 ragt'}).count()===0,'bleibt abgehakt');
// 4) Nummer im Plan anders als in der Liste
await p.evaluate(()=>{const f=CAD.renderVP;window.__rv=f;CAD.renderVP=v=>{const q=f(v);return{...q,inner:q.inner.replace(/(data-tx="o:X1:nr"[^>]*>)[^<]*/,'$1T99')}};CAD.commit()});
await p.click('[data-skneu]');await fertig();r=await lies();hat(PL,/heisst im Plan «T99»/);await p.evaluate(()=>{CAD.renderVP=window.__rv});
// 4b) Fensternummer: im Grundriss nur verlangt, wenn der Grundriss Nummern zeigt; sonst im Fensterplan und in der Fassade
await p.evaluate(()=>{window.__f4=async(tun)=>{const f=CAD.renderVP;CAD.renderVP=v=>{const q=f(v);return{...q,inner:tun(String(v.v),q.inner)}};try{CAD.commit();const R=await CAD.schluss.kontrolle();return R.P.find(q=>q.n==='Plan und Liste stimmen überein').L.map(c=>c[1])}finally{CAD.renderVP=f}}});
const f4=(art)=>p.evaluate(a=>window.__f4({
 echt:(v,s)=>s,
 fp:(v,s)=>v.startsWith('fen3:')?s.replace(/(data-fnr="X2"[^>]*>)[^<]*/g,'$1'):s,
 fa:(v,s)=>v.startsWith('a:')?s.replace(/(data-fnr="X2"[^>]*>)[^<]*/g,'$1'):s,
 fa9:(v,s)=>v.startsWith('a:')?s.replace(/(data-fnr="X2"[^>]*>)[^<]*/g,'$1F9'):s,
 // Nummer wieder im Grundriss: an jedem Block / nur an einem fremden Block
 alle:(v,s)=>v.startsWith('l:')?s.replace(/(<g [^>]*data-fbo="([^"]*)"[^>]*>)/g,(m,g,id)=>g+'<text data-tx="o:'+id+':nr">'+CAD.d50.posNr(CAD.M.open.find(o=>o.id===id))+'</text>'):s,
 eins:(v,s)=>v.startsWith('l:')?s.replace(/(<g [^>]*data-fbo=")/,'<g data-fbo="fremd"><text data-tx="o:fremd:nr">9</text></g>$1'):s}[a]),art);
{const L={};for(const a of ['echt','fp','fa','fa9','alle','eins'])L[a]=(await f4(a)).filter(t=>/Fenster/.test(t));
 ok(!L.echt.length,'Grundriss ohne Nummer nach Büroregel: keine Meldung '+L.echt);
 ok(L.fp.length===1&&/im Fensterplan steht keine/.test(L.fp[0]),'fehlt im Fensterplan '+L.fp);ok(L.fa.length===1&&/in der Fassade steht keine/.test(L.fa[0]),'fehlt in der Fassade '+L.fa);
 ok(/heisst in der Fassade «F9»/.test(L.fa9.join()),'andere Nummer in der Fassade '+L.fa9);ok(!L.alle.length,'Nummer wieder im Grundriss: stimmt '+L.alle);ok(L.eins.length&&L.eins.every(t=>/im Plan steht keine/.test(t)),'Grundriss zeigt Nummern, eine fehlt '+L.eins)}
// 5) leeres Blatt, Klick öffnet es; «Pläne ausgeben …» zeigt das Ergebnis von selbst
await p.click('[data-pb="p+:"]');await p.waitForFunction(()=>CAD.M.sheets.length===1);await p.click('[data-skneu]');await fertig();r=await lies();hat(B,/Blatt ist leer/);
await p.click('[data-pb="l:EG"]');await p.locator('.ske',{hasText:'Blatt ist leer'}).locator('div').first().click();ok(await p.evaluate(()=>CAD.viewMode)==='layout','Klick öffnet das Blatt');
await p.click('[data-skx]');ok(await p.locator('#sk').count()===0,'Bericht zu');await p.evaluate(()=>CAD.commit());
await p.click('[data-pb="pal:liste"]');await p.waitForFunction(()=>/nicht bestanden/.test((document.querySelector('#skz')||{}).textContent||''));ok(!await p.locator('#paList [data-plx="pdf"]').isDisabled(),'Ausgabe bleibt möglich');await p.screenshot({path:'/tmp/t340-ausgabe.png'});
await p.click('[data-skzeig]');ok(await p.locator('#sk').isVisible(),'Bericht ansehen');
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e);process.exit(1)});
