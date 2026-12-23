// Test 203 (mod:lift, Christian 23.12.2026: «Liftmasse von Otis, such noch Schindler und AS Aufzug, Kone und Thyssen Krupp»): Lift mit Herstellermassen.
// Hersteller im Feld rechts wählen: Schacht, Kabine, Türe, Grube, Schachtkopf; Türkante bleibt; zweiter Zugang; Grube und Schachtkopf im Schnitt;
// Meldungen bei zu kleinem Schacht und fehlender Höhe. BILD=ordner legt Bilder ab.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('  ok',m)},nah=(a,b)=>Math.abs(a-b)<.002;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t),bild=n=>process.env.BILD?p.screenshot({path:process.env.BILD+'/'+n+'.png'}):0;
const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const L=()=>ev(()=>{const e=CAD.M.symb.find(e=>e.s==='lift'),[w,d]=CAD.SYMB.symSize(e);return{...e,W:w,D:d,vorn:CAD.SYMB.symXf(e)([w/2,d]),chk:CAD.CHK.filter(c=>c[2]===e.id).map(c=>c[0]+' '+c[1])}});
const nimm=async(k,v)=>{await p.selectOption(`#props [data-lift="${k}"]`,v);await W(200)},tipp=async(s,v)=>{await p.fill('#props '+s,v);await p.keyboard.press('Enter');await W(200)};
try{
await ev(()=>{const C=CAD,M=C.M;for(const k of ['walls','rooms','open','stairs','kamine']){(M[k]||[]).length=0;if(M.store&&M.store[k])M.store[k].length=0}M.symb.length=0;C.setLevel(M.levels[0].id);
 for(const l of M.levels){const P=[[0,0],[10,0],[10,7],[0,7]];for(let i=0;i<4;i++)M.walls.push({id:C.nid('W'),lv:l.id,a:P[i],b:P[(i+1)%4],type:'AW36'})}
 C.commit();C.select(null);C.pv.cx=5;C.pv.cy=3.5;C.pv.s=70;C.renderPlan()});await W(300);
await p.click('[data-t="symbol"]');await W(200);await p.click('#topt [data-zsym="lift"]');await p.mouse.click(...await S([5,3.5]));await W(200);await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.mouse.click(...await S([5,3.5]));await W(200);
let l=await L();ok(l.lm==='stdefh'&&nah(l.W,1.5)&&nah(l.D,1.65)&&l.kb===1&&l.kt===1.25&&l.tb===.8&&l.gr===1.1&&l.sk===3.4&&!l.chk.some(c=>/kleiner|Platz/.test(c)),'neuer Lift im EFH: Bürostandard 1.50 × 1.65');
await ev(()=>{CAD.M.symb.length=0;CAD.M.pruef=Object.assign({},CAD.M.pruef,{typ:'mfh'});CAD.commit()});await p.click('[data-t="symbol"]');await W(200);await p.click('#topt [data-zsym="lift"]');await p.mouse.click(...await S([5,3.5]));await W(200);await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.mouse.click(...await S([5,3.5]));await W(200);
l=await L();ok(l.lm==='stdmfh'&&nah(l.W,1.7)&&nah(l.D,1.8)&&l.kb===1.1&&l.kt===1.4&&l.tb===.9&&l.gr===1.1&&l.sk===3.4,'neuer Lift im MFH: Bürostandard 1.70 × 1.80');
ok(await ev(()=>{const M=CAD.lift.MOD,f=(s,k)=>Object.values(M).filter(m=>m.kg&&!m.std&&k(m.kg)).every(m=>m.w<=s.w+1e-9&&m.d<=s.d+1e-9&&m.d2<=s.d2+1e-9&&m.gr<=s.gr&&m.sk<=s.sk);return f(M.stdmfh,k=>k===630)&&f(M.stdefh,k=>k<500)}),'Bürostandard deckt alle Hersteller, ein und zwei Zugänge');
await ev(()=>{const e=CAD.M.symb[0];e.w=1.6;CAD.commit()});await W(150);l=await L();ok(l.chk.some(c=>/^w Lift kleiner als der Bürostandard MFH/.test(c))&&!l.chk.some(c=>c[0]==='f'),'kleiner als der Standard: nur Hinweis');
await nimm('lm','');l=await L();ok(l.gr===undefined&&l.sk===undefined,'Hersteller «offen»: Grube und Schachtkopf offen');const v0=l.vorn;
const gr=await ev(()=>[...document.querySelectorAll('#props [data-lift="lm"] optgroup')].map(o=>o.label));ok(gr.join()==='Bürostandard,KONE,Schindler,Otis,TK Elevator,AS Aufzüge','Bürostandard und fünf Hersteller '+gr);
// jedes Modell einmal: Masse eingesetzt, keine Fehlermeldung, Türkante bleibt
for(const k of await ev(()=>Object.keys(CAD.lift.MOD))){await nimm('lm',k);l=await L();const m=await ev(k=>CAD.lift.MOD[k],k);
 ok((!m.kg||nah(l.W,m.w)&&nah(l.D,m.d)&&l.kb===m.kb&&l.kt===m.kt&&l.gr===m.gr)&&l.sk===m.sk&&!l.chk.some(c=>c[0]==='f')&&nah(l.vorn[0],v0[0])&&nah(l.vorn[1],v0[1]),k+' '+l.W+' × '+l.D)}
ok(l.gr===undefined,'AS Aufzüge: Grube bleibt offen');
await nimm('lm','kone630');l=await L();ok(l.chk.some(c=>/^w .*Schachtkopf 3\.40 m.*Dachaufbau/.test(c)),'Schachtkopf 3.40 m: Hinweis Dachaufbau '+l.chk.join(' | '));
await nimm('rk','1');l=await L();ok(l.sk===2.5,'reduzierter Schachtkopf 2.50 m');
await nimm('zw','1');l=await L();ok(nah(l.D,1.93)&&nah(l.vorn[1],v0[1]),'Zugang gegenüber: Tiefe 1.93 m');await bild('lift-grundriss');await nimm('zw','');l=await L();ok(nah(l.D,1.74),'wieder einseitig 1.74 m');
await tipp('[data-lift="gr"]','80');l=await L();ok(l.gr===.8&&l.chk.some(c=>/^f .*Schachtgrube 0\.80 m, nötig sind 1\.10/.test(c)),'Grube 80 cm: Fehler');await tipp('[data-lift="gr"]','');l=await L();ok(l.gr===undefined,'Grube leeren = offen');await tipp('[data-lift="gr"]','110');
await ev(()=>{const e=CAD.M.symb.find(e=>e.s==='lift');e.w=1.5;CAD.commit()});await W(150);l=await L();ok(l.chk.some(c=>/^f .*Schacht 1\.50 × 1\.74 m ist zu klein/.test(c)),'Schacht 1.50 m: Fehler');await nimm('lm','kone480');await nimm('lm','kone630');l=await L();
// Schnitt
await ev(x=>{const C=CAD;C.select(null);const S=C.secGet();S.a=[-2,x];S.b=[12,x];__cad.setView('schnitt')},l.vorn[1]+.9);await W(700);
const c=await ev(()=>{const C=CAD,D=C.elevData(),e=C.M.symb.find(e=>e.s==='lift'),z=C.M.levels[0].z,q=D.items.find(i=>i.liftgrube),m=(q.u0+q.u1)/2,imm=(u,a)=>D.cuts.filter(c=>c.u0<u-.01&&c.u1>u+.01&&c.z0<a&&c.z1>a).map(c=>c.mat);
 return{b:q.u1-q.u0,frei:[.05,.3,.6,1].map(t=>imm(m,z-t).length),boden:imm(m,z-1.2),wand:imm(q.u0-.12,z-.8),unten:imm(m,z-1.5),neben:imm(q.u0-1,z-.3),k:document.querySelectorAll('#svg [data-liftkopf]').length,t:[...document.querySelectorAll('#svg [data-liftsch] text')].map(t=>t.textContent)}});
console.log('  ',JSON.stringify(c));ok(nah(c.b,1.6)&&c.frei.every(n=>!n)&&c.unten.length===0,'Grube 1.60 m breit und frei');ok(c.boden.includes('beton')&&c.wand.includes('beton')&&c.neben.includes('beton'),'Boden und Wände der Grube in Beton, Bodenplatte daneben ganz');ok(c.k===1&&c.t.join()==='Schachtkopf 3.40,Grube 1.10','Schachtkopf gestrichelt, Masse angeschrieben '+c.t);ok(await ev(()=>{const q=CAD.elevData().items.find(i=>i.liftgrube),a=CAD.W2S([q.u0,0])[0],b=CAD.W2S([q.u1,0])[0];return[...document.querySelectorAll('#svg [data-aufgilt^="Boden"] circle')].every(c=>+c.getAttribute('cx')<a||+c.getAttribute('cx')>b)}),'Bodenaufbau neben dem Schacht beschriftet');await bild('lift-schnitt');
await ev(()=>{const C=CAD,S=C.secGet();S.b=[12,S.a[1]+.8];C.commit();__cad.setView('schnitt')});await W(400);ok(await ev(()=>CAD.elevData().items.some(i=>i.liftgrube)),'schräger Schnitt zeigt die Grube');
await ev(()=>{__cad.setView('ansicht')});await W(400);ok(await ev(()=>!CAD.elevData().items.some(i=>i.liftgrube)),'Fassade ohne Grube');
await ev(()=>{__cad.setView('plan')});await W(800);const vor=await ev(()=>JSON.stringify(CAD.M.symb));await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.symb&&CAD.M.symb.length===1);ok(await ev(()=>JSON.stringify(CAD.M.symb))===vor,'nach dem Neuladen gleich');
// umschlossener Schacht: Raum heisst «Lift», ohne Beläge
await ev(()=>{const C=CAD,M=C.M,e=M.symb[0],[w,d]=C.SYMB.symSize(e),X=C.SYMB.symXf(e),P=[[-.1,-.1],[w+.1,-.1],[w+.1,d+.1],[-.1,d+.1]].map(X);for(const l of M.levels)for(let i=0;i<4;i++)M.walls.push({id:C.nid('W'),lv:l.id,a:P[i],b:P[(i+1)%4],type:'IC20'});C.commit()});await W(400);await ev(()=>CAD.commit());/* Name folgt mit der nächsten Änderung */
const rn=await ev(()=>CAD.M.rooms.filter(r=>r.name==='Lift').map(r=>r.lv+' '+r.nutz+' '+CAD.bwd(r)[0]));ok(rn.length===2&&rn.every(t=>/Verkehr roh$/.test(t)),'Schacht heisst in jedem Geschoss «Lift» '+rn);
}catch(x){console.log('FEHLER',x.message.split('\n').slice(0,4).join(' '));process.exitCode=1}
await zu();console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1})();
