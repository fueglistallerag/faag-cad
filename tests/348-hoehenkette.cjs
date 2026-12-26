// Test 348 (mod:werk50, Christian 26.12.2026 «Vermassung könnte auch zusammengezogen werden und durchgängig sein»): Fassade 1:50 mit
// einer durchgehenden Höhenkette über alle Geschosse, die kein Fenster und keine Kote schneidet. Abweichendes Fenster: eigene Kette.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)process.exitCode=1},ev=(f,a)=>p.evaluate(f,a);
const z=await ev(()=>{const C=CAD;C.setModel(C.blank());if(!C.M.levels.some(l=>l.id==='OG')){const e=C.M.levels.find(l=>l.id==='EG');C.M.levels.push({...e,id:'OG',name:'Obergeschoss',z:e.z+e.h})}for(const lv of ['EG','OG']){const W=(a,b)=>C.addWall(lv,a,b,'AW36'),n=C.M.walls.length;W([0,0],[12,0]);W([12,0],[12,8]);W([12,8],[0,8]);W([0,8],[0,0]);const id=C.M.walls[n].id;
  (lv==='EG'?[1.5,4,9]:[2.4,8]).forEach((t,i)=>{const a=lv==='EG'&&i===2;C.M.open.push({id:'F'+lv+i,kind:'fenster',wall:id,tpl:'F120',t,w:1.2,h:a?1:1.4,sill:a?1.3:.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',ph:'n'})})}
 C.commit();C.M.ans='sued';__cad.setView('ansicht');C.scale=50;C.chains=true;C.pv.cx=6;C.pv.cy=3;C.pv.s=75;C.renderPlan();return C.lvOf('OG').z});await p.waitForTimeout(300);
const lies=()=>ev(()=>{const box=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},K=[...document.querySelectorAll('#svg [data-w50fh]')].map(g=>({t:[...g.querySelectorAll('text')].map(t=>t.textContent),b:box(g)})),
  F=[...document.querySelectorAll('#svg [data-d50="fkote"] text,#svg [data-w50="ftext"],#svg [data-id^="F"],#svg [data-fassmat]')].map(box);
 return{K:K.map(k=>k.t.join('|')),quer:K.filter(k=>F.some(f=>f[0]<k.b[2]-1&&f[2]>k.b[0]+1&&f[1]<k.b[3]-1&&f[3]>k.b[1]+1)).length}});
let r=await lies();const oben=(z-2.24)/* Fensterrahmen 8 cm (26.12.2026): fertiges Licht 1.34 statt 1.35 (roh bleibt 1.40) */.toFixed(2).replace(/^0\./,'');
ok(r.K.length===2&&r.K.some(k=>k===['90','1.34',oben,'90','1.34'].join('|')),'eine Kette durch beide Geschosse '+JSON.stringify(r.K));
ok(r.K.some(k=>k==='1.30|94'),'abweichendes Fenster mit eigener Kette');ok(r.quer===0,'keine Kette über Fenster, Koten oder Text');
const s=await ev(()=>{const C=CAD,S=C.newSheet('A1');S.vps=[{id:'v1',v:'a:sued',sc:50,x:250,y:250}];return(C.paperSvg(S,true).match(/data-w50fh/g)||[]).length});ok(s===2,'Planblatt und Druck gleich');
// Fenster auf der ganzen Breite versetzt: keine freie Linie, dann je Achse wie bisher
await ev(()=>{const C=CAD,o=C.M.open;for(const x of o){const eg=/EG/.test(x.id),i=+x.id.slice(-1);x.sill=.9;x.h=1.4;x.w=eg?3.95:5.3;/* breit genug, dass auch mit Rahmen 8 cm keine freie Linie bleibt */x.t=eg?[2,5.97,9.95][i]:[3,9.4][i]}C.commit()});await p.waitForTimeout(300);r=await lies();
ok(r.K.length===2&&r.K.join('|').split('1.34').length>=3,'ohne freie Linie bleibt jedes Mass erhalten '+JSON.stringify(r.K));
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
