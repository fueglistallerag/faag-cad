// Test 276: Weit herausgezoomt verschwinden Texte und Masse von selbst (Christian 25.12.2026: «Statt einfach Text stehen lassen, kannst du den auch
// ausblenden»). Am Bildschirm, gestuft, ohne Überdeckung; Planblatt und Druck bleiben vollständig.
const {oeffnen}=require('./hilfe.cjs');const T=require('./tempo-modell.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let bad=0;const ok=(b,t)=>{console.log(b?'  ok':'  FEHLER',t);if(!b)bad++};const ev=(f,a)=>p.evaluate(f,a);
await ev(T.bauen);await ev(()=>{const C=CAD;C.setLevel('OG');C.select(null);C.setTool('sel');__cad.fitPlan();C.renderPlan();
 window.LES=s=>{if(s){C.pv.s=s;C.renderPlan()}const S=x=>x.getClientRects().length>0,T=[...C.svg.querySelectorAll('text')].filter(t=>t.textContent.trim()&&S(t)&&!t.closest('.hint,defs'));
  const box=t=>{const b=t.getBBox(),m=t.getScreenCTM();return{t,cx:m.a*(b.x+b.width/2)+m.c*(b.y+b.height/2)+m.e,cy:m.b*(b.x+b.width/2)+m.d*(b.y+b.height/2)+m.f,ux:m.a,uy:m.b,l:b.width/2*Math.hypot(m.a,m.b),h:b.height/2*Math.hypot(m.a,m.b)}},B=T.map(box);let ueber=[];
  // Mitte eines Textes liegt in einem anderen Text
  for(const a of B)for(const b of B)if(a!==b){const n=Math.hypot(b.ux,b.uy),dx=a.cx-b.cx,dy=a.cy-b.cy,u=Math.abs(dx*b.ux+dy*b.uy)/n,v=Math.abs(-dx*b.uy+dy*b.ux)/n;if(u<b.l*.9&&v<b.h*.6)ueber.push(a.t.textContent+'/'+b.t.textContent)}
  const K=[...C.svg.querySelectorAll('[data-ak],[data-iakey]')];
  return{stufe:C.lesbar.stufe(),texte:T.length,ueber:ueber.slice(0,4),ketten:K.filter(S).length,halb:K.filter(g=>S(g)&&[...g.querySelectorAll('text')].some(t=>!S(t))||!S(g)&&[...g.querySelectorAll('line,text')].some(S)).length,
   namen:C.M.rooms.filter(r=>r.lv===C.M.cur).filter(r=>{const n=C.svg.querySelector(`[data-tx="r:${r.id}:name"]`);return n&&S(n)}).length,raeume:C.M.rooms.filter(r=>r.lv===C.M.cur).length,masse:T.filter(t=>t.hasAttribute('data-mz')).length,weg:C.svg.querySelectorAll('[data-lesb]').length}}});
const L=s=>ev(s=>LES(s),s);
console.log('1. Grundriss');
const nah=await L(40);ok(nah.stufe===0&&nah.weg===0&&nah.masse>10,'nah: alles wie bisher ('+nah.texte+' Texte)');
const mit=await L(14);ok(mit.stufe===1&&mit.ueber.length===0,'weiter weg: kein Text über einem anderen '+JSON.stringify(mit.ueber));
ok(mit.halb===0&&mit.ketten>0&&mit.ketten<nah.ketten,'Massketten verschwinden als Ganzes ('+nah.ketten+' → '+mit.ketten+')');ok(mit.namen>0,'Raumnamen bleiben ('+mit.namen+' von '+mit.raeume+')');
const fern=await L(6);ok(fern.stufe===2&&fern.masse===0&&fern.ketten===0&&fern.texte===fern.namen,'ganz weit weg: nur noch Raumnamen ('+fern.texte+')');
const ganz=await L(4);ok(ganz.texte<=fern.texte,'noch weiter: Namen, die nicht mehr in den Raum passen, sind weg ('+ganz.texte+')');
console.log('2. Kein Flackern');
{const G=await ev(()=>CAD.lesbar.GRENZE.plan[0]);await L(40);const a=await L(G*1.05);await L(G*.95);const b=await L(G*1.05);const c=await L(G*1.05);const d=await L(G*1.2);
 ok(a.stufe===0&&b.stufe===1&&d.stufe===0&&d.weg===0,'Grenze beim Heranzoomen später als beim Wegzoomen');ok(b.texte===c.texte,'zweimal gezeichnet gibt dasselbe')}
console.log('3. Angewähltes bleibt');
{const id=await ev(()=>{const C=CAD,w=C.M.walls.find(w=>w.lv==='OG'),id='D276',l=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]),u=[(w.b[0]-w.a[0])/l,(w.b[1]-w.a[1])/l];C.M.dims.push({id,lv:'OG',pts:[[...w.a],[...w.b]],dir:u,base:[w.a[0]-u[1],w.a[1]+u[0]]});C.select(id);C.pv.s=6;C.renderPlan();return id});
 const v=()=>ev(id=>{const g=CAD.svg.querySelector(`[data-id="${id}"]`);return!!g&&g.getClientRects().length>0},id);ok(await v(),'gewählte Masskette sichtbar');await ev(()=>{CAD.select(null);CAD.renderPlan()});ok(!await v(),'nicht mehr gewählt: ausgeblendet')}
console.log('4. Druck und Planblatt vollständig');
{const r=await ev(()=>{const C=CAD;C.pv.s=5;C.renderPlan();const n=(C.svg.querySelectorAll('[data-lesb]').length);C.PRINTING=true;C.renderPlan();const d=C.svg.querySelectorAll('[data-lesb]').length,t=[...C.svg.querySelectorAll('text[data-mz]')].filter(t=>t.getClientRects().length).length;C.PRINTING=false;C.renderPlan();return[n,d,t]});
 ok(r[0]>0&&r[1]===0&&r[2]>10,'Druck bei weit herausgezoomtem Bild: alle Masse ('+r+')')}
console.log('5. Schnitt und Fassade');
for(const v of ['schnitt','ansicht']){await ev(v=>__cad.setView(v),v);await p.waitForTimeout(500);const a=await L(45),b=await L(20),c=await L(7);
 ok(a.stufe===0&&a.weg===0,v+' nah: alles da ('+a.texte+')');ok(b.stufe===1&&!b.ueber.length,v+' weiter weg: nichts übereinander '+JSON.stringify(b.ueber));ok(c.stufe===2&&c.texte===0,v+' ganz weit weg: nur noch das Haus ('+c.texte+')')}
if(bad)errs.push(bad+' Fehler');console.log('errs',JSON.stringify(errs));await zu();process.exit(bad?1:0)})();
