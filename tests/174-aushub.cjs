// mod:aushub – LV95 für Profile, Baumeister und Aushub (Christian 22.12.2026). Gelände › Lage: «Aushub» (CSV Sohle/Böschungskante mit Höhe)
// und «Baugespann»; Absteckplan bleibt. Terrain und Lage erfunden.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});const g=CAD.GEL.G();g.ref=450;g.refHand=true;const T=[];for(let x=-30;x<=30;x+=5)for(let y=-30;y<=30;y+=5)T.push([x,y,449.80]);g.tp.gew=T;CAD.commit()});
const dl=[];await ev(()=>{window.__dl=[];const o=CAD.dl;CAD.dl=(n,d,t)=>{window.__dl.push({n,d:String(d)});return o?undefined:undefined}});
await p.click('#rb [data-rbtab]:has-text("Gelände")');await W(200);
const KO='#rb [data-rbk="x:Gelände/Koordinaten"]';ok(await p.locator(KO).count()>0,'Gelände › Lage: Knopf «Koordinaten»');
await p.click(KO);await p.waitForSelector('#koMenu');ok(await p.locator('#koMenu [data-ko]').count()===6,'Koordinaten ▾: Absteckplan, Absteckpunkte, Aushub, Baugespann, Einfügepunkt setzen, Koordinate abgreifen');
await p.click('#koMenu [data-ko="aush"]');await W(300);
const r=await ev(()=>{const c=CAD.aushub.calc(),d=window.__dl.find(x=>/aushub/.test(x.n));return{sohle:c.sohle,t:c.t,bo:c.bo,nS:c.S.length,V:c.V,csv:d?d.d:'',lv:c.lv.name,R:c.R.length}});
console.log(JSON.stringify({...r,csv:r.csv.slice(0,300)}));
ok(r.csv.includes('S1;2')&&r.csv.includes('B1;2')&&/;Baugrubensohle/.test(r.csv),'CSV mit Sohlen- und Randpunkten in LV95 (E 2…)');
ok(r.nS===r.R&&r.t>0,'Sohle hat so viele Ecken wie der Rohbau, Tiefe '+r.t.toFixed(2)+' m');
// Arbeitsraum 0.60: Sohle liegt 0.60 m ausserhalb der Rohbauecken (rechtwinkliges Haus: Diagonale 0.85)
const d=await ev(()=>{const c=CAD.aushub.calc();return Math.hypot(c.S[0][0]-c.R[0][0],c.S[0][1]-c.R[0][1])});ok(Math.abs(d-0.6*Math.SQRT2)<0.01,'Arbeitsraum 0.60 m an der Ecke ('+d.toFixed(3)+')');
// Befehl ändert Annahmen
await p.fill('#cmd','aushub 0.80 1:1 0.05');await p.press('#cmd','Enter');await W(400);
const p2=await ev(()=>CAD.GEL.G().aushub||{});ok(p2.ar===0.8&&p2.bn===1,'Befehl «aushub 0.80 1:1 0.05» setzt Arbeitsraum und Böschung');
// Parzelle knapp ums Haus: Rand der Baugrube auf dem Nachbargrundstück → Warnung mit Grenze und Mass
{const r=await ev(()=>{const g=CAD.GEL.G(),c=CAD.aushub.calc(),R=c.R,xs=R.map(q=>q[0]),ys=R.map(q=>q[1]),x0=Math.min(...xs)-.3,x1=Math.max(...xs)+.3,y0=Math.min(...ys)-.3,y1=Math.max(...ys)+3;
 g.parz=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];g.edges=g.parz.map(()=>({t:'n'}));CAD.commit();const d=CAD.aushub.calc();return{bn:d.p.bn,w:d.warn.join(' | ')}});console.log(r.w);
 ok(r.bn===0.8||r.bn===1,'Vorgabe Böschung 1:1');ok(/Achtung: Böschung .*Grenze \d+ um 0\.50 m aufs Nachbargrundstück.*Geologe/.test(r.w),'Warnung: Grenze und Mass aufs Nachbargrundstück, Geologe');}
await p.click(KO);await p.waitForSelector('#koMenu');await p.click('#koMenu [data-ko="bg"]');await W(300);ok(await ev(()=>window.__dl.some(x=>/Baugespann/.test(x.n))),'Baugespann-CSV aus Gelände › Lage');
console.log('errs',errs);if(fehler.length)console.log('FEHLER gesamt',fehler);await zu()})();
