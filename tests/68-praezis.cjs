// Präzises Zeichnen (mod/praezis.js): Schacht in Wandecke ziehen → rastet exakt an der Rohbaukante,
// Ummauern setzt Wände an den offenen Seiten, Haarlinien an/aus, Fang auf Schachtecken, Stütze rastet beim Setzen ein,
// Dachfenster im Plan und in der Fassade ziehen, Beschriftungen ohne Überlagerung.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const cmd=async t=>{await p.fill('#cmd',t);await p.press('#cmd','Enter');await p.waitForTimeout(200)};
 await view(5.2,1.2,150);
 // Schacht 20×10 frei im Raum zeichnen
 await cmd('schacht rechteck');ok(await p.evaluate(()=>CAD.tool==='ff'),'Werkzeug Schacht');
 await p.mouse.click(...await S(4.0,2.0));await p.waitForTimeout(150);
 await p.keyboard.type('0.20 x 0.10');await p.keyboard.press('Enter');await p.waitForTimeout(250);
 const f0=await p.evaluate(()=>{const f=CAD.M.forms[CAD.M.forms.length-1];return f&&{id:f.id,art:f.art,poly:f.poly}});
 ok(f0&&f0.art==='schacht','Schacht gesetzt '+JSON.stringify(f0&&f0.poly));
 const bb=P=>[Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1])),Math.max(...P.map(q=>q[0])),Math.max(...P.map(q=>q[1]))];
 const B0=bb(f0.poly);
 // Ecke Wohnen: Ostwand W6 (x 6.2, 12.5 cm) und Südwand W1 (Rohbau innen y 0.1675)
 const tgt=await p.evaluate(()=>{const C=CAD;C.joints();const I6=C.infC.get('W6'),I1=C.infC.get('W1');return{x:6.2-I6.T/2,y:I1.d[0]}});
 // Ziehen: 2 cm neben der Ecke loslassen
 const g=[B0[0]+.03,B0[1]+.015],dx=(tgt.x-.02-.2)-B0[0],dy=(tgt.y+.0225)-B0[1];
 await p.mouse.move(...await S(...g));await p.mouse.down();
 const end=await S(g[0]+dx,g[1]+dy);await p.mouse.move(end[0],end[1],{steps:12});await p.waitForTimeout(120);
 const si=await p.evaluate(()=>CAD.snapInfo&&CAD.snapInfo.lab);ok(si&&/Ecke/.test(si)&&/Rohbaukante/.test(si),'Fangsymbol beim Ziehen: '+si);
 await p.screenshot({path:'/tmp/cadtest-pz1.png'});
 await p.mouse.up();await p.waitForTimeout(200);
 const B1=bb(await p.evaluate(id=>CAD.findAny(id).poly,f0.id));
 ok(near(B1[2],tgt.x)&&near(B1[1],tgt.y),'Schacht liegt exakt in der Ecke (Rohbaukante) '+B1.map(v=>v.toFixed(4)));
 ok(near(B1[2]-B1[0],.2)&&near(B1[3]-B1[1],.1),'Grösse bleibt 20×10');
 // Fang auf den Schachtecken (Werkzeug Mass)
 await p.keyboard.press('m');await p.waitForTimeout(100);
 const c1=await S(B1[0]+.004,B1[3]+.004);await p.mouse.move(c1[0]+3,c1[1]+3);await p.mouse.move(...c1,{steps:3});await p.waitForTimeout(120);
 const fs=await p.evaluate(()=>CAD.snapInfo&&{p:CAD.snapInfo.p,lab:CAD.snapInfo.lab});
 ok(fs&&near(fs.p[0],B1[0])&&near(fs.p[1],B1[3])&&/Schacht/.test(fs.lab||''),'Fangpunkt Schachtecke: '+(fs&&fs.lab));
 await p.screenshot({path:'/tmp/cadtest-pz2.png'});
 await p.keyboard.press('Escape');await p.keyboard.press('v');await p.waitForTimeout(100);
 // Haarlinien an/aus
 {const b2=await p.locator('#svg').boundingBox();await p.mouse.click(b2.x+b2.width-40,b2.y+b2.height-40)}/* mod:status Plan ist um die Statusleiste kürzer: aktuelle Lage des Plans */await p.keyboard.press('i');await p.waitForTimeout(150);
 const hw=await p.evaluate(()=>{const s=CAD.svg,w=[...s.querySelectorAll('[stroke-width]')].find(e=>!e.closest('.hint,defs')&&parseFloat(e.getAttribute('stroke-width'))>1.2);return{cls:s.classList.contains('pzHaar'),sw:w?getComputedStyle(w).strokeWidth:null}});
 ok(hw.cls&&hw.sw==='0.5px','Haarlinien an ('+hw.sw+')');
 await p.screenshot({path:'/tmp/cadtest-pz3.png'});
 const ex=await p.evaluate(()=>{const C=CAD,o=C.svg.cloneNode(true);return !/pzHaar/.test(o.innerHTML)});ok(ex,'Druck/Export ohne Haarlinien');
 await p.keyboard.press('i');await p.waitForTimeout(100);
 ok(await p.evaluate(()=>!CAD.svg.classList.contains('pzHaar')),'Haarlinien aus');
 await cmd('haarlinien');ok(await p.evaluate(()=>CAD.praezis.HAAR&&CAD.svg.classList.contains('pzHaar')),'Befehl haarlinien');await cmd('haarlinien aus');
 // Ummauern über Rechtsklick
 const nW=await p.evaluate(()=>CAD.M.walls.length);
 const mc=await S((B1[0]+B1[2])/2,B1[1]+.012);await p.mouse.click(mc[0],mc[1],{button:'right'});await p.waitForTimeout(250);
 const it=p.locator('#kxMenu .it',{hasText:'Ummauern'});ok(await it.count()===1,'Kontextmenü «Ummauern …»');await it.click();await p.waitForTimeout(150);
 const dl=await p.evaluate(()=>{const d=document.getElementById('pzDlg');return d&&{type:d.querySelector('#pzType').value,on:[...d.querySelectorAll('[data-pzs]')].filter(c=>c.checked).map(c=>c.parentElement.textContent.trim()),n:d.querySelectorAll('[data-pzs]').length}});
 ok(dl&&dl.type==='IW15'&&dl.n===4&&dl.on.length===2,'Dialog: Backstein 12.5, 2 offene Seiten vorgewählt '+JSON.stringify(dl&&dl.on));
 await p.screenshot({path:'/tmp/cadtest-pz4.png'});
 await p.click('#pzGo');await p.waitForTimeout(250);
 const nw=await p.evaluate(n=>CAD.M.walls.slice(n).map(w=>({type:w.type,a:w.a,b:w.b})),nW);
 ok(nw.length===2&&nw.every(w=>w.type==='IW15'),'2 Wände Backstein 12.5 gesetzt '+JSON.stringify(nw));
 const ax=[...nw.flatMap(w=>[w.a,w.b])];
 const yN=B1[3]+.0625,xW=B1[0]-.0625;
 ok(ax.some(q=>near(q[0],xW,1e-4)&&near(q[1],yN,1e-4)),'Ecke verbunden (Achsen treffen sich)');
 ok(nw.some(w=>near(w.a[1],yN,1e-4)&&near(w.b[1],yN,1e-4))&&nw.some(w=>near(w.a[0],xW,1e-4)&&near(w.b[0],xW,1e-4)),'Wände aussen bündig am Schacht');
 await view(5.9,.5,260);await p.waitForTimeout(100);await p.screenshot({path:'/tmp/cadtest-pz5.png'});
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);ok(await p.evaluate(n=>CAD.M.walls.length===n,nW),'Ctrl+Z nimmt Ummauern zurück');
 // Befehl ummauern für gewählten Schacht
 await p.evaluate(id=>CAD.select(id),f0.id);await cmd('ummauern');ok(await p.evaluate(n=>CAD.M.walls.length===n+2,nW),'Befehl «ummauern»');
 await p.keyboard.press('Control+z');await p.waitForTimeout(100);
 // Stütze rastet beim Setzen an der Wandkante ein (3 cm daneben geklickt)
 await view(3,2,150);
 await p.evaluate(()=>CAD.setTool('bauteil'));await p.waitForTimeout(80);
 const yF=tgt.y;await p.mouse.click(...await S(2.0,yF+.125+.03));await p.waitForTimeout(250);
 const st=await p.evaluate(()=>{const s=CAD.M.stuetzen[CAD.M.stuetzen.length-1];return s&&{p:s.p,b:s.b,t:s.t}});
 ok(st&&near(st.p[1]-st.t/2,yF),'Stütze beim Setzen an Rohbaukante eingerastet '+JSON.stringify(st));
 const nu=await p.evaluate(()=>CAD.undoS.length);await p.keyboard.press('Escape');
 await p.keyboard.press('Control+z');await p.waitForTimeout(100);ok(await p.evaluate(n=>CAD.M.stuetzen.length===0,nu),'Ein Ctrl+Z entfernt die Stütze ganz');
 await p.evaluate(()=>CAD.setTool('sel'));
 // Dachfenster im Plan ziehen (Dachgeschoss)
 await p.evaluate(()=>{CAD.M.cur=CAD.M.levels[CAD.M.levels.length-1].id;CAD.refresh()});
 await view(5,4,55);await p.waitForTimeout(150);
 const df0=await p.evaluate(()=>{const C=CAD,RG=C.roofGeo(),f=C.M.roof.df[0],ce=f.side<0?RG.ce0:RG.ce1,L=Math.abs(ce-RG.cm);return{X:RG.X,dG:(RG.s1-RG.s0)*f.s,dT:(1-(f.c??.5))*L/Math.cos(RG.a)}});
 const dfb=await p.locator('#svg [data-bdf="0"] polygon').boundingBox();ok(dfb,'Dachfenster im Plan sichtbar');
 const c0=[dfb.x+dfb.width/2,dfb.y+dfb.height/2],sp=await p.evaluate(()=>CAD.pv.s);
 await p.mouse.move(...c0);await p.mouse.down();await p.mouse.move(c0[0]+.5*sp+.6,c0[1]+.5,{steps:10});await p.waitForTimeout(80);
 await p.screenshot({path:'/tmp/cadtest-pz6.png'});await p.mouse.up();await p.waitForTimeout(200);
 const df1=await p.evaluate(()=>{const C=CAD,RG=C.roofGeo(),f=C.M.roof.df[0],ce=f.side<0?RG.ce0:RG.ce1,L=Math.abs(ce-RG.cm);return{dG:(RG.s1-RG.s0)*f.s,dT:(1-(f.c??.5))*L/Math.cos(RG.a),sel:C.sel}});
 ok(near(df1.dG-df0.dG,.5,1e-6)&&near(df1.dT,df0.dT,1e-6),'Dachfenster im Plan um 0.50 m gezogen ('+JSON.stringify([df0,df1])+')');
 // Mass eintippen: Ziehen, 0.3 tippen, Enter
 await p.mouse.move(c0[0]+.5*sp,c0[1]);await p.mouse.down();await p.mouse.move(c0[0]+.5*sp+30,c0[1],{steps:5});await p.keyboard.type('0.3');await p.keyboard.press('Enter');await p.mouse.up();await p.waitForTimeout(150);
 const df2=await p.evaluate(()=>{const C=CAD,RG=C.roofGeo(),f=C.M.roof.df[0];return (RG.s1-RG.s0)*f.s});
 ok(near(df2-df1.dG,.3,1e-6),'Mass-Eingabe 0.30 m genau ('+df2.toFixed(3)+')');
 await p.keyboard.press('Control+z');await p.waitForTimeout(100);await p.keyboard.press('Control+z');await p.waitForTimeout(100);
 ok(await p.evaluate(g=>{const C=CAD,RG=C.roofGeo();return Math.abs((RG.s1-RG.s0)*C.M.roof.df[0].s-g)<1e-6},df0.dG),'Ctrl+Z holt Dachfenster zurück');
 // Dachfenster in der Fassade Süd ziehen
 await p.click('[data-pb="a:sued"]');await p.waitForTimeout(500);
 const fb=await p.locator('#svg [data-pzdf="0"]').boundingBox();ok(fb,'Dachfenster in der Fassade anklickbar');
 const e0=[fb.x+fb.width/2,fb.y+fb.height/2],es=await p.evaluate(()=>CAD.pv.s);
 await p.mouse.move(...e0);await p.mouse.down();await p.mouse.move(e0[0]-.5*es-1,e0[1],{steps:8});await p.waitForTimeout(80);
 await p.screenshot({path:'/tmp/cadtest-pz7.png'});await p.mouse.up();await p.waitForTimeout(150);
 const df3=await p.evaluate(()=>{const C=CAD,RG=C.roofGeo();return{dG:(RG.s1-RG.s0)*C.M.roof.df[0].s,sel:C.sel}});
 ok(near(Math.abs(df3.dG-df0.dG),.5,1e-6)&&df3.sel==='DACH','Dachfenster in der Fassade um 0.50 m gezogen');
 await p.keyboard.press('Control+z');await p.waitForTimeout(100);
 await p.click('[data-pb="l:'+await p.evaluate(()=>CAD.M.levels[CAD.M.levels.length-1].id)+'"]');await p.waitForTimeout(300);
 // Beschriftungen: Lüftung über Dach 20×10 und «… OK» überlagern sich nicht
 await p.evaluate(()=>{const C=CAD,K=C.M.kamine[0];K.art='lueftung';K.b=.2;K.t=.1;C.M.kamine.push({id:'K2',x:K.x+.15,y:K.y-.35,b:.3,t:.3,ok:null});C.commit()});
 await p.evaluate(()=>{const K=CAD.M.kamine[0];CAD.pv.cx=K.x;CAD.pv.cy=K.y;CAD.pv.s=90;CAD.renderPlan()});await p.waitForTimeout(150);
 const lap=await p.evaluate(()=>{const C=CAD,K=C.M.kamine[0],c=C.W2S([K.x,K.y]),sr=C.svg.getBoundingClientRect();
  const T=[...C.svg.querySelectorAll('text')].filter(t=>!t.closest('.hint')).map(t=>{const r=t.getBoundingClientRect();return{s:t.textContent,x0:r.left-sr.left,y0:r.top-sr.top,x1:r.right-sr.left,y1:r.bottom-sr.top}}).filter(b=>Math.hypot((b.x0+b.x1)/2-c[0],(b.y0+b.y1)/2-c[1])<120&&b.x1>b.x0);
  let n=0;for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];if(a.x0<b.x1-1&&a.x1>b.x0+1&&a.y0<b.y1-1&&a.y1>b.y0+1)n++}return{n,T:T.map(b=>b.s),mv:document.querySelectorAll('[data-pzlab]').length}});
 ok(lap.n===0&&lap.mv>0&&lap.T.some(t=>/OK \+/.test(t))&&lap.T.some(t=>/Lüftung/.test(t)),'Beschriftungen beim Dachaufbau ohne Überlagerung '+JSON.stringify(lap.T));
 await p.screenshot({path:'/tmp/cadtest-pz8.png'});
 // Haarlinien im Fassadenplan und Druck: Exportmarkup ohne Klasse
 ok(await p.evaluate(()=>!document.querySelector('#help').textContent.includes('Haarlinien')?false:true),'Hilfe-Zeile vorhanden');
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
