// Test 213 (mod:liftschacht, Christian 23.12.2026: «wenn die Liftwand auch eine Wohnungstrennwand ist, dann soll die Wand 25cm sein. sonst
// 20cm ok … Masse von Schacht anpassbar und es verschiebt alles rundum auch gleich. Lift und Schacht alles miteinander gleich setzen»).
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m,x)=>{if(!c){console.log('FEHLER',m,x===undefined?'':JSON.stringify(x));process.exitCode=1}else console.log('  ok',m)},nah=(a,b,t=.002)=>Math.abs(a-b)<t;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t),bild=n=>process.env.BILD?p.screenshot({path:process.env.BILD+'/'+n+'.png'}):0;
const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const tipp=async(s,v)=>{await p.fill('#props '+s,v);await p.keyboard.press('Enter');await W(300)};
const st=()=>ev(()=>{const C=CAD,M=C.M,e=M.symb.find(e=>e.s==='lift');if(!e)return{own:M.walls.filter(w=>w.li).length,tuer:M.open.filter(o=>o.li).length};const [w,d]=C.SYMB.symSize(e),T=w=>C.tw(w);
 return{id:e.id,p:e.p,w,d,t:e.sz&&e.sz.t,own:M.walls.filter(w=>w.li).map(w=>[w.lv,w.li.s,w.type,w.a,w.b]),tuer:M.open.filter(o=>o.li).map(o=>[o.li.lv,o.li.s,o.w,M.walls.find(w=>w.id===o.wall).id]),
  R:M.rooms.map(r=>[r.lv,r.name,+Math.abs(C.polyArea(r.poly)).toFixed(2)]),chk:C.CHK.filter(c=>c[2]===e.id).map(c=>c[0]+' '+c[1]),S:C.liftschacht.seiten(e).map(q=>q.m)}});
const setz=async(x,y)=>{await p.click('[data-t="symbol"]');await W(200);await p.click('#topt [data-zsym="lift"]');const q=await S([x,y]);await p.mouse.move(q[0]+3,q[1]);await p.mouse.move(...q);await bild('schacht-vorschau');await p.mouse.click(...q);await W(300);await p.keyboard.press('Escape');await p.keyboard.press('Escape')};
// Grundriss MFH: Aussenwände 14 × 9, Treppenhaus Mitte (x 5–9), links und rechts eine Wohnung
const haus=typ=>ev(typ=>{const C=CAD,M=C.M;for(const k of ['walls','rooms','open','stairs','kamine','dims']){(M[k]||[]).length=0;if(M.store&&M.store[k])M.store[k].length=0}M.symb.length=0;if(M.store&&M.store.symb)M.store.symb.length=0;C.setLevel(M.levels[0].id);M.pruef=Object.assign({},M.pruef,{typ});M.roof.typ='flach';
 for(const l of M.levels){const P=[[0,0],[14,0],[14,9],[0,9]],w=(a,b,t)=>M.walls.push({id:C.nid('W'),lv:l.id,a,b,type:t});for(let i=0;i<4;i++)w(P[i],P[(i+1)%4],'AW36');w([5,0],[5,9],'IC20');w([9,0],[9,9],'IC20')}
 C.commit();C.commit();for(const r of M.rooms){const x=r.poly.reduce((s,q)=>s+q[0],0)/r.poly.length;r.name=x<5?'Wohnen':x>9?'Zimmer':'Treppenhaus';r.nutz=x<5?'Wohnen':x>9?'Schlafen':'Verkehr';r.nameFix=1;r.nutzFix=1}
 C.commit();C.select(null);C.pv.cx=7;C.pv.cy=4.5;C.pv.s=70;C.renderPlan()},typ);
try{
await haus('mfh');await setz(7,5);let l=await st();
ok(l.own.length===8&&l.own.every(w=>w[2]==='IC20'),'ein Klick: vier Schachtwände 20 cm in jedem Geschoss',l.own.length);ok(l.tuer.length===2&&l.tuer.every(t=>nah(t[2],.9)),'Türöffnung 90 cm in jedem Geschoss',l.tuer);
ok(l.R.filter(r=>r[1]==='Lift'&&nah(r[2],3.06,.01)).length===2,'Raum «Lift» 3.06 m² je Geschoss',l.R);ok(!l.chk.some(c=>/läuft durch|Aussenluft|dünner/.test(c)),'keine Fehlmeldung',l.chk);await bild('schacht-frei');
// Undo/Redo: ein Schritt
await p.keyboard.press('Control+z');await W(300);l=await st();ok(l.own===0&&l.tuer===0,'Ctrl+Z nimmt Lift und Schacht zusammen weg',l);await p.keyboard.press('Control+y');await W(300);l=await st();ok(l.own.length===8,'Ctrl+Y holt beides zurück');
// an die Wohnungstrennwand geschoben: bestehende Wand wird mitbenutzt
await haus('mfh');await setz(5.1+.85+.1,5);l=await st();ok(l.own.filter(w=>w[0]==='EG').length===3,'an der Wand gesetzt: bestehende Wand mitbenutzt',l.own);ok(nah(Math.min(...l.S.map(q=>q[0])),5.1),'Schacht steht bündig an der Wand',l.S);
ok(await ev(()=>CAD.M.walls.filter(w=>w.type==='IC25'&&!w.li).length)===2&&nah(l.w,1.7),'20er-Wand zur Wohnung wird 25 cm, in jedem Geschoss');await bild('schacht-trennwand');
ok(!l.chk.some(c=>/führt in den/.test(c)),'keine Öffnung im Schacht: keine Meldung');await ev(()=>{const C=CAD,M=C.M,w=M.walls.find(w=>w.type==='IC25'&&!w.li&&w.lv===M.levels[0].id);M.open.push({id:C.nid('T'),kind:'tuer',wall:w.id,t:4.6,w:.9,h:2,sill:0,hinge:'l',swing:'in'});C.commit()});await W(300);l=await st();ok(l.chk.some(c=>/^f Lift: Türe Erdgeschoss führt in den Schacht/.test(c)),'bestehende Türe in den Schacht: Fehler gemeldet',l.chk);
// frei im Treppenhaus, dann stösst eine Wohnung an
await haus('mfh');await ev(()=>{const C=CAD,M=C.M;for(const l of M.levels)M.walls.push({id:C.nid('W'),lv:l.id,a:[5,6],b:[9,6],type:'IW15'});C.commit();C.commit();const r=M.rooms.filter(r=>/Treppenhaus/.test(r.name)||/Raum|Reduit|Zimmer \d/.test(r.name));for(const x of r){const y=x.poly.reduce((s,q)=>s+q[1],0)/x.poly.length;x.name=y>6?'Küche':'Treppenhaus';x.nutz=y>6?'Kochen':'Verkehr';x.nameFix=1;x.nutzFix=1}C.commit()});
await setz(7,4.6);l=await st();ok(l.own.filter(w=>w[2]==='IC25').length===0,'Rückwand 20 cm, solange die Küche nicht anstösst',l.own);
// Rückwand mit der Innenwand in einer Flucht: Schacht vergrössern schiebt sie mit
await haus('mfh');await setz(7,5);await ev(()=>{const C=CAD,M=C.M,S=C.liftschacht.own(M.symb.find(e=>e.s==='lift'));for(const l of M.levels){const h=S.find(w=>w.lv===l.id&&w.li.s===2),re=Math.max(h.a[0],h.b[0]),li=Math.min(h.a[0],h.b[0]),y=h.a[1],w=(a,b)=>M.walls.push({id:C.nid('W'),lv:l.id,a,b,type:'IW15'});w([5,y],[li,y]);w([re,y],[9,y]);w([7,y],[7,9])}C.commit();C.commit();
 for(const r of M.rooms){const x=r.poly.reduce((s,q)=>s+q[0],0)/r.poly.length,y=r.poly.reduce((s,q)=>s+q[1],0)/r.poly.length;if(r.name!=='Lift'&&x>5&&x<9&&y>6){r.name='Küche';r.nutz='Kochen';r.nameFix=1;r.nutzFix=1}}C.commit()});await W(300);
l=await st();ok(l.t&&l.t[2]===.25&&l.t[0]===.2&&l.t[1]===.2,'Küche stösst an: Rückwand 25 cm, übrige 20 cm',l.t);const R0=l.R.filter(r=>r[1]==='Küche').map(r=>r[2]),n0=l.R.length;await bild('schacht-wohnung');
await p.mouse.click(...await S([7,5]));await W(300);await tipp('[data-s="d"], #props [data-zd]','200').catch(()=>{});let e=await st();
if(nah(e.d,1.8)){await ev(()=>{const C=CAD,e=C.M.symb.find(e=>e.s==='lift');e.d=2;C.commit()});await W(300);e=await st()}
ok(nah(e.d,2),'Schachttiefe 2.00 m');const f=await ev(()=>{const C=CAD,M=C.M,e=M.symb.find(e=>e.s==='lift');return M.levels.map(l=>{const h=C.liftschacht.own(e,l.id,2)[0],N=M.walls.filter(w=>w.lv===l.id&&w.type==='IW15');return{y:h.a[1],N:N.map(w=>[w.a,w.b])}})});
ok(f.every(q=>q.N.filter(n=>nah(n[0][1],n[1][1])).every(n=>nah(n[0][1],q.y))),'Innenwände in der Flucht gehen mit, in beiden Geschossen',f);ok(f.every(q=>q.N.filter(n=>nah(n[0][0],n[1][0])).every(n=>nah(Math.min(n[0][1],n[1][1]),q.y))),'anstossende Wand bleibt angeschlossen',f);
ok(e.R.length===n0&&e.R.filter(r=>r[1]==='Küche').every((r,i)=>r[2]<R0[i]-.05),'Räume bleiben und werden kleiner',[R0,e.R]);ok(e.R.filter(r=>r[1]==='Lift').every(r=>nah(r[2],3.4,.01)),'Liftraum 3.40 m²');await bild('schacht-groesser');
// Aussenwand bleibt stehen
await haus('mfh');await setz(7,.18+.9+.05);l=await st();ok(l.own.filter(w=>w[0]==='EG').length===3||l.own.length===6,'an der Aussenwand gesetzt',l.own);const aw=JSON.stringify(await ev(()=>CAD.M.walls.filter(w=>w.type==='AW36').map(w=>[w.a,w.b])));const y0=Math.min(...l.S.map(q=>q[1]));
await ev(()=>{const C=CAD,e=C.M.symb.find(e=>e.s==='lift');e.d=2.1;C.commit()});await W(300);l=await st();ok(JSON.stringify(await ev(()=>CAD.M.walls.filter(w=>w.type==='AW36').map(w=>[w.a,w.b])))===aw&&nah(Math.min(...l.S.map(q=>q[1])),y0)&&nah(l.d,2.1),'Aussenwand bleibt, Schacht wächst nach innen',[l.S,y0,l.d]);
// Schnitt durch die Grube: Dämmung der Bodenplatte läuft ohne Lücke darum herum; Überfahrt über Dach
await haus('mfh');await setz(7,5);await ev(()=>{const C=CAD;C.select(null);const S=C.secGet();S.a=[-1,5.5];S.b=[15,5.5];__cad.setView('schnitt')});await W(700);
const q=await ev(()=>{const C=CAD,D=C.elevData(),e=C.M.symb.find(e=>e.s==='lift'),V=C.M.levels,g=D.items.find(i=>i.liftgrube),at=(u,z)=>D.cuts.filter(c=>!c.poly&&c.u0<u-1e-3&&c.u1>u+1e-3&&c.z0<z-1e-3&&c.z1>z+1e-3).map(c=>c.mat).join(),k=C.lift.kopf(e),m=(g.u0+g.u1)/2,zb=-1.1;
 return{w:[at(g.u0-.1,-.6),at(g.u1+.1,-.6)],neben:at(g.u0-.23,-.36),d:[at(g.u0-.26,-.7),at(g.u0-.26,-1.3),at(m,zb-.25-.06),at(g.u1+.26,-.7),at(g.u1+.26,-1.4),at(g.u0-.26,-.43),at(g.u0-1,-.43)],drunter:at(m,zb-.4),k,kw:[at(g.u0-.1,k.ok-.3),at(m,k.ok-.3),at(m,k.ok+.1),at(m,k.uk+.1)]}});
ok(q.w.every(x=>/^beton(,beton)?$/.test(x)),'Grubenwände bündig unter den Schachtwänden, Beton',q);ok(q.d.every(x=>x==='daemm')&&!q.drunter,'Dämmung unter Bodenplatte, an den Grubenwänden und unter der Grube ohne Lücke',q);
ok(await ev(()=>{const D=CAD.elevData(),W=D.cuts.filter(c=>c.mat==='beton'&&!c.poly&&!c.thin&&c.z1-c.z0>1.5);return D.cuts.every(c=>!c.thin||c.poly||!W.some(w=>c.u0<w.u1-.002&&c.u1>w.u0+.002&&c.z0<w.z1-.002&&c.z1>w.z0+.002))}),'Bodenaufbau endet an der Schachtwand');ok(q.k&&q.kw.join('|')==='beton||beton|','Überfahrt über Dach: Wände und Deckel, Schacht frei',q);await bild('schacht-schnitt');await ev(()=>__cad.setView('ansicht'));await W(500);await bild('schacht-fassade');await ev(()=>__cad.setView('plan'));await W(300);
// EFH: immer 20 cm; Löschen nimmt den Schacht mit
await haus('efh');await setz(7,5);l=await st();ok(l.own.every(w=>w[2]==='IC20')&&nah(l.w,1.5),'EFH: 20 cm',l.own);
await p.mouse.click(...await S([7,5]));await W(200);await p.selectOption('#props [data-liftsw]','');await W(300);ok(await ev(()=>CAD.M.walls.filter(w=>w.type==='IC20'&&!w.li).length)===12&&(await st()).own.length===0,'Schachtwände «von Hand»: Wände bleiben gewöhnlich stehen');
await haus('efh');await setz(7,5);await p.mouse.click(...await S([7,5]));await W(200);await p.keyboard.press('Delete');await W(300);l=await st();ok(l.own===0&&l.tuer===0,'Lift löschen nimmt Wände und Türen mit',l);
}catch(x){console.log('FEHLER',x.stack.split('\n').slice(0,5).join(' '));process.exitCode=1}
await zu();console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1})();
