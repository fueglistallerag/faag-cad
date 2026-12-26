// Test 405 (26.12.2026): Klick auf Möbel. Küche: zweiter Klick an derselben Stelle wählt das Modul, erst der dritte schaltet zum Raum weiter.
// Raumstempel über einem Möbel: Linien unterbrochen, Klick und Rechtsklick treffen trotzdem das Möbel (mod/stempelluecke, mod/zargeklick, mod/reihe).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)process.exitCode=1},ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await ev(()=>{const C=CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id,P=[[0,0],[7,0],[7,5.5],[0,5.5]];for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();C.pv.cx=3.5;C.pv.cy=2.4;C.pv.s=110;C.renderPlan()});
const S=async q=>{const b=await p.locator('#svg').boundingBox(),s=await ev(q=>CAD.W2S(q),q);return[b.x+s[0],b.y+s[1]]},ans=()=>ev(()=>document.getElementById('ans').textContent);
const s=await S([3.5,.5]);await ev(()=>CAD.SYMB.pick('kueche'));await p.mouse.move(s[0]+3,s[1]+3);await p.mouse.move(...s);await p.mouse.click(...s);await ev(()=>CAD.setTool('sel'));await W(600);
const id=await ev(()=>CAD.M.symb.at(-1).id),q=await S(await ev(id=>CAD.SYMB.symXf(CAD.findAny(id))([.3,.45]),id));
const klick=async()=>{await p.mouse.click(...q);await W(600)};
await klick();ok(await ev(id=>CAD.sel===id,id),'erster Klick: Küche');
await klick();ok(await ev(id=>CAD.sel===id,id)&&/Modul 1/.test(await ans()),'zweiter Klick: Modul 1 '+await ans());
await klick();ok(await ev(()=>CAD.kindOf(CAD.sel)==='room'),'dritter Klick: Raum dahinter');
// Stempel künstlich über die Küche legen
const r=await ev(id=>{const C=CAD;C.select(null);C.renderPlan();const svg=C.svg,h=svg.querySelector(`[data-id="${id}"]`),b=h.getBoundingClientRect(),v=svg.getBoundingClientRect(),g=document.createElementNS('http://www.w3.org/2000/svg','g');
 svg.querySelectorAll('[data-stluecke]').forEach(e=>e.replaceWith(...[...e.childNodes].filter(x=>x.localName!=='clipPath')));
 g.setAttribute('pointer-events','none');g.innerHTML=`<text data-tx="r:X:name" x="${(b.left+b.right)/2-v.left}" y="${(b.top+b.bottom)/2-v.top}" font-size="14">Stempel</text>`;svg.appendChild(g);C.stempelluecke.luecken(svg);C.stempelluecke.luecken(svg);
 const t=g.getBoundingClientRect(),m=[(t.left+t.right)/2,(t.top+t.bottom)/2],G=h.closest('[data-sym]'),w=G.querySelectorAll('[data-stluecke]');
 return{treffer:(document.elementFromPoint(...m).closest('[data-id]')||{dataset:{}}).dataset.id,n:w.length,linien:w[0]?w[0].querySelectorAll('path').length-1:0,frei:[...G.children].filter(e=>e.localName==='path').length}},id);
ok(r.treffer===id,'Klick unter dem Stempel trifft die Küche: '+r.treffer);ok(r.n===1&&r.linien>5&&r.frei===0,'alle Linien im Zuschnitt, einmal: '+JSON.stringify(r));
console.log('errs',errs);if(errs.length)process.exitCode=1;await zu()})();
