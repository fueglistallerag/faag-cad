// Test 218 (Christian 24.12.2026, Projekt 911: beim Laden verschwand der Raum «Loggia» samt Balkon, und das wurde gespeichert):
// beim Öffnen löscht oder verschmilzt das CAD keinen benannten Raum; Räume, die mehrheitlich ausserhalb der Wände liegen (Loggia), behalten ihre Form.
// Alles erfunden (Beispielhaus).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
// Raum «Loggia» aussen an der Hauswand (ragt über die Wand hinaus, wie eine herausgezogene Loggia), dazu ein zweiter benannter Raum im selben Feld
const vor=await p.evaluate(()=>{const M=CAD.M,lv=M.cur,ws=M.walls.filter(w=>w.lv===lv);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const w of ws)for(const q of [w.a,w.b]){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
 M.store.rooms.push({id:'RLG218',lv,name:'Loggia',nutz:'Aussen',poly:[[x1-0.2,y0+1],[x1+2.5,y0+1],[x1+2.5,y0+4],[x1-0.2,y0+4]]});
 const r0=M.rooms.find(r=>r.lv===lv&&r.name&&!/Raum \?/.test(r.name));if(r0)M.store.rooms.push({id:'RZW218',lv,name:'Ankleide',nutz:'Wohnen',poly:r0.poly.map(q=>[q[0]*0.5+r0.poly[0][0]*0.5,q[1]*0.5+r0.poly[0][1]*0.5])});
 localStorage.setItem('bzcad-proto-v4',CAD.snap());return {n:M.store.rooms.length,ids:M.store.rooms.map(r=>r.id+':'+JSON.stringify(r.poly)).sort()}});
await p.reload();await p.waitForFunction(()=>window.__cadStart,null,{timeout:40000});await p.waitForTimeout(2500);
const nach=await p.evaluate(()=>({raw:(localStorage.getItem('bzcad-proto-v4')||'').includes('RLG218'),n:CAD.M.store.rooms.length,ids:CAD.M.store.rooms.map(r=>r.id+':'+JSON.stringify(r.poly)).sort(),say:document.querySelector('#ans').textContent,gesp:JSON.parse(localStorage.getItem('bzcad-proto-v4')||'{}')}));
ok(nach.ids.some(t=>t.startsWith('RLG218:')),'Loggia nach dem Öffnen noch da');
ok(nach.ids.some(t=>t.startsWith('RZW218:')),'zweiter Raum im selben Feld nicht verschmolzen');
const idv=vor.ids.map(t=>t.split(':')[0]),idn=nach.ids.map(t=>t.split(':')[0]);const weg=idv.filter(i=>!idn.includes(i));ok(!weg.length,'kein Raum gelöscht ('+weg.join(',')+')');console.log('umgeformt',vor.ids.filter(t=>!nach.ids.includes(t)).map(t=>t.slice(0,60)).join(' | '));
const lg0=vor.ids.find(t=>t.startsWith('RLG218:')),lg1=nach.ids.find(t=>t.startsWith('RLG218:'));ok(lg0===lg1,'Loggia behält ihre Form');
ok(!/entfernt|zusammengelegt/.test(nach.say),'keine Meldung «entfernt/zusammengelegt»: «'+nach.say.slice(0,100)+'»');
const gs=JSON.stringify(nach.gesp);ok(gs.includes('RLG218'),'gespeicherter Stand enthält die Loggia');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
