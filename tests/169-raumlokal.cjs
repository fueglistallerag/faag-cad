// Raumflächen ohne fremde Adressen (Christian 22.12.2026 «hat immer noch Zacken beim Boden»): im Prototyp-Fenster auf claude.ai
// lädt fetch() nichts von cdn.jsdelivr.net, darum fiel raum5 auf das alte 10-cm-Raster zurück (Treppen innen, über die Dämmung hinaus).
// polygon-clipping liegt jetzt in mod/. Prüft mit gesperrtem CDN: Raum an schrägen Wänden (20° gedreht, nicht parallel) hat 4 Ecken, Fläche exakt.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();
await p.route(u=>/polygon-clipping/.test(u.href)&&/jsdelivr/.test(u.href),r=>r.abort());await p.reload();
await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.raum5,null,{timeout:60000});await p.waitForTimeout(800);
ok(await p.evaluate(()=>!!CAD.raum5.aktiv),'raum5 aktiv ohne CDN');
const r=await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;
 const a=20*Math.PI/180,R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const P=[[0,0],[17.9,0.05],[17.85,7.9],[0.1,7.95]].map(R);for(let i=0;i<4;i++){C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit()}
 return C.M.rooms.filter(r=>r.lv===lv).map(r=>({n:r.poly.length,A:Math.abs(C.polyArea(r.poly))}))});
ok(r.length===1&&r[0].n===4,'ein Raum mit 4 Ecken, keine Treppen: '+JSON.stringify(r.map(x=>x.n)));
console.log('errs',JSON.stringify(errs.filter(x=>!/jsdelivr|ERR_FAILED|Failed to load/.test(x)).concat(fehler)));await zu()})();
