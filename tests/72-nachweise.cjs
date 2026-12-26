// Nachweispläne Baugesuch (mod/nachweise.js): AZ, GF Attika, kubische Berechnung, Hangneigung, Baugespann – gerechnet und als Planblätter.
// Modell: MFH 20 × 12 m, EG + 1. OG + Attika (10.5 × 8 m), Flachdach, Parzelle 30 × 26 m, Terrain 12 % Gefälle nach Süden.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
// Nachweis-Ansicht öffnen wie im Büro: links den Nachweis (ein Blatt) wählen, dann die Ansicht auf dem Blatt doppelklicken
const nwAns=async(p,v)=>{const art=v.split('.')[0],k={az:'az',azsit:'az',ga:'ga',kub:'kub',kubs:'kub',hang:'hang',hangsit:'hang',bg:'bg',bga:'bg',hwgk:'hw',hwoa:'hw',hwp:'hw'}[art];
 if(!(await p.evaluate(k=>CAD.sheets().some(s=>s.nw===k),k))){await p.click('[data-pb="nwall:"]');await p.waitForTimeout(1200)}
 await p.click(`[data-pb="nwp:${k}"]`);await p.waitForTimeout(700);
 const i=await p.evaluate(v=>CAD.shCur().vps.findIndex(q=>q.v==='nw:'+v),v);if(i<0)throw new Error('Ansicht nicht auf dem Blatt: '+v);
 const b=await p.locator(`#svg [data-vp="${i}"]`).first().boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(700)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const C=CAD,M=C.blank();M.levels=[{id:'EG',name:'Erdgeschoss',z:0,h:3},{id:'OG',name:'1. Obergeschoss',z:3,h:3},{id:'AT',name:'Attikageschoss',z:6,h:3}];M.cur='EG';
 C.setModel(M);C.M.roof={...C.ROOFDEF,typ:'flach'};
 const rect=(lv,x0,y0,x1,y1)=>{C.addWall(lv,[x0,y0],[x1,y0],'AW36');C.addWall(lv,[x1,y0],[x1,y1],'AW36');C.addWall(lv,[x1,y1],[x0,y1],'AW36');C.addWall(lv,[x0,y1],[x0,y0],'AW36')};
 rect('EG',0,0,20,12);rect('OG',0,0,20,12);rect('AT',3,0,13.5,8);
 C.addRoom('EG',[[.2,.2],[17.8,.2],[17.8,11.8],[.2,11.8]],'Wohnen','Wohnen','IW15');C.addRoom('OG',[[2,12.4],[6,12.4],[6,14.2],[2,14.2]],'Loggia','Wohnen','IW15');C.addRoom('OG',[[.2,.2],[8,.2],[8,6],[.2,6]],'Zimmer 1','Schlafen','IW15');C.addRoom('OG',[[8.2,.2],[12,.2],[12,3],[8.2,3]],'Keller/Reduit','Abstellen','IW15');C.addRoom('EG',[[18,.2],[19.8,.2],[19.8,2.2],[18,2.2]],'Technik','Technik','IW15');
 C.M.stairs.push(C.mkStair('EG',[16,6],[12,6],1.2));
 C.M.pruef={gem:'rudolfstetten',zone:'M3',typ:'mfh'};
 const g=C.GEL.G();g.ref=450;g.mass='gew';g.nr='999';g.parz=[[-5,-8],[25,-8],[25,18],[-5,18]];g.tp.gew=[];
 for(let x=-10;x<=30;x+=5)for(let y=-12;y<=22;y+=4)g.tp.gew.push([x,y,449.5+.12*y]);
 C.commit()});
await p.waitForTimeout(500);

// 1) Rechnungen
let r=await ev(()=>{const N=CAD.NW,A=N.azCalc(),T=N.atCalc(),K=N.kubCalc(),H=N.hangCalc(),B=N.bgCalc();
 return{rows:A.rows.map(x=>[x.l.id,x.g.kind,x.zaehlt,+x.g.agf.toFixed(2),+x.g.GF.toFixed(2)]),sum:A.sum,zul:A.zul,zmin:A.zmin,status:A.status,
  at:T&&{gf:T.at.GF,lo:T.lo,max:T.max,ok:T.ok,rv:T.rv,rvOk:T.rvOk},kub:K.rows.map(x=>[x.l.id,+x.h.toFixed(2),x.teil||'']),V:K.V,hang:{n:H.lines.length,m:H.mittel,red:H.red,meth:H.meth,geb:H.geb&&+H.geb.p.toFixed(2),lin:H.lin},
  bg:B.pts.map(x=>x.art),bgH:B.pts.map(x=>x.hT)}});
console.log(JSON.stringify(r));
ok(r.rows.find(x=>x[0]==='AT')[1]==='AT'&&!r.rows.find(x=>x[0]==='AT')[2],'Attika zählt nicht zur AZ (BNO Rudolfstetten 4.1)');
const eg=r.rows.find(x=>x[0]==='EG');ok(Math.abs(eg[4]-20.335*12.335)<.05,'Geschossfläche EG aussen = 20.335 × 12.335 m ('+eg[4]+')');
ok(eg[3]<eg[4]-9.5&&eg[3]>eg[4]-12.5,'aGF EG ohne Technik samt Wänden ringsum und ohne Treppe ('+eg[3]+')');
// Christian 26.12.2026: Aussenwände um Garage/Loggia zählen nicht zur AZ («nur der beheizte Bereich»), die gemeinsame Wand zum
// angerechneten Raum schon («die muss schon berechnet werden»)
{const t=await ev(()=>{const g=CAD.NW.azCalc().rows.find(x=>x.l.id==='EG').g,a=g.abz.find(x=>/Technik/.test(x.name));const R=(a&&a.rings)||[];
  return a&&[+a.A.toFixed(3),+a.voll.toFixed(3),+Math.min(...R.flat().map(q=>q[0])).toFixed(3),+Math.max(...R.flat().map(q=>q[1])).toFixed(3)]});
 // Technik in der Ecke: Aussenwände oben/rechts bis Aussenkante (≈ 1.4–1.8 m²), Innenwand links zum Wohnen bleibt angerechnet (unten grenzt kein Raum an)
 ok(t&&t[0]>t[1]+1.3&&t[0]<t[1]+1.9,'Abzug Technik samt Aussenwänden bis Aussenkante: '+JSON.stringify(t));
 ok(t&&t[2]>17.9,'gemeinsame Wand zum Wohnen bleibt angerechnet (Abzug links ab '+(t&&t[2])+')')}
// BauV § 32 Abs. 2 lit. a Ziff. 1: Keller/Reduit im Obergeschoss (Vollgeschoss) zählt; Häkchen «Gemeinde regelt abweichend» zieht ihn ab
{const k=await ev(()=>{const og=()=>CAD.NW.azCalc().rows.find(x=>x.l.id==='OG').g,a=og(),r1=[a.neben,a.abz.some(x=>/Keller/.test(x.name)),+a.agf.toFixed(2)];
  CAD.NW.S().nebenAbz=true;const b=og(),r2=[b.neben,b.abz.some(x=>/Keller/.test(x.name)),+b.agf.toFixed(2)];CAD.NW.S().nebenAbz=false;return[r1,r2]});
 ok(k[0][0].includes('Keller/Reduit')&&!k[0][1],'Keller im Vollgeschoss angerechnet (BauV § 32 Abs. 2 Ziff. 1): '+JSON.stringify(k[0]));
 ok(k[1][1]&&k[1][2]<k[0][2]-9,'Gemeinde regelt abweichend: Keller abgezogen '+JSON.stringify(k[1]))}
ok(Math.abs(r.zul-780*.7)<.01,'zulässig 780 m² × 0.70 = 546 m² ('+r.zul+')');
ok(r.zmin&&Math.abs(r.zmin-780*.47)<.01,'Mindestausnützung 0.47 gerechnet');
ok(r.at&&r.at.ok&&r.at.gf<=r.at.max,'Attika unter 60 % ('+(r.at&&r.at.gf.toFixed(2))+' ≤ '+(r.at&&r.at.max.toFixed(2))+')');
ok(r.at&&r.at.rvOk&&r.at.rv>=3,'Attika um mehr als ihre Höhe zurückversetzt ('+(r.at&&r.at.rv.toFixed(2))+' m)');
ok(r.at&&r.at.lo>6&&r.at.lo<10&&Math.abs(r.at.max-(250.83+r.at.lo)*.6)<.05,'Loggia mit Wänden (im Hausvolumen) zählt zum Vollgeschoss unter der Attika ('+(r.at&&r.at.lo.toFixed(2))+' m²)');
{const at=r.kub.find(x=>x[0]==='AT'),og=r.kub.filter(x=>x[0]==='OG');ok(Math.abs(r.kub[0][1]-3.37)<.005&&at&&at[1]>3&&at[1]<3.5,'Kubisch: EG ab UK Bodenplatte 0.37 m unter OK FB (Bodenaufbau 12 + BP 25 cm, wie im Schnitt), Attika bis OK Dach');
 ok(og.length===2&&og[1][2]==='nicht überbaut'&&Math.abs(og[1][1]-og[0][1])>.01,'Kubisch: OG neben der Attika bis OK Terrasse, unter der Attika bis OK FB Attika '+JSON.stringify(og))}
ok(r.hang.n===4&&Math.abs(r.hang.lin-12)<.3,'Hangneigung 4 Linien, Mittel ~12 %');
ok(r.hang.meth==='geb'&&Math.abs(r.hang.geb-12)<.3&&r.hang.red===.5,'massgebend höchster/tiefster Punkt beim Gebäude: '+r.hang.geb+' % → Gesamthöhe − 0.50 m');
ok(r.bg.filter(a=>a==='Dach').length===4&&r.bg.filter(a=>a==='Belag').length>=4,'Baugespann: 4 Punkte Dach (Attika), Terrassen als Belag');
ok(r.bgH.every(h=>h!=null&&h>2),'Profilhöhen ab Terrain gerechnet');

// 2) Nachweispläne per Klick erzeugen
await p.click('[data-pb="nwall:"]');await p.waitForTimeout(1500);
r=await ev(()=>CAD.sheets().map(s=>({nr:s.nr,name:s.name,fmt:s.fmt,nw:s.nw,n:s.vps.length})));console.log(JSON.stringify(r));
ok(['az','ga','kub','hang','bg'].every(k=>r.some(s=>s.nw===k)),'fünf Nachweispläne: AZ, GF, Kubisch, Hangneigung, Baugespann');
ok(r.find(s=>s.nw==='hang').n===5,'Hangneigung: Situation + 4 Profile');
// Liste links: je Nachweis ein Eintrag (Christian 24.12.2026), Klick öffnet das Blatt mit allem zusammen
r=await ev(()=>({p:[...document.querySelectorAll('[data-pb^="nwp:"]')].map(e=>e.dataset.pb),v:document.querySelectorAll('[data-pb^="nwv:"]').length}));
ok(r.p.length===6&&r.p.includes('nwp:hw')&&r.v===0,'Liste: 6 Einträge (mit Hochwasserschutz) (je Nachweis einer), keine Einzelansichten '+JSON.stringify(r.p));
await p.click('[data-pb="nwp:bg"]');await p.waitForTimeout(700);
r=await ev(()=>{const S=CAD.shCur();return{vm:CAD.viewMode,nw:S.nw,v:S.vps.map(q=>q.v),csv:!!document.querySelector('#props [data-nwa="csv"]'),parz:!!document.querySelector('#props [data-nwf="parz"]')}});
ok(r.vm==='layout'&&r.nw==='bg'&&r.v.includes('nw:bg.A')&&['nord','ost','sued','west'].every(f=>r.v.includes('nw:bga.'+f))&&r.csv&&!r.parz,'Baugespann: ein Blatt mit Grundriss und allen Fassaden, rechts nur Baugespann');
await p.click('[data-pb="nwp:az"]');await p.waitForTimeout(700);
r=await ev(()=>{const S=CAD.shCur();return{nw:S.nw,v:S.vps.map(q=>q.v),parz:!!document.querySelector('#props [data-nwf="parz"]'),be:!!document.querySelector('#props [data-nwbe]'),t:document.querySelector('#svg [data-nwblatt]').textContent}});
ok(r.nw==='az'&&['EG','OG','AT'].every(l=>r.v.includes('nw:az.'+l))&&r.parz&&r.be&&/AZ Berechnung/.test(r.t),'AZ: ein Blatt mit allen Geschossen und der Berechnung, rechts Ausnützung und Prüfliste');
r=await ev(()=>document.querySelector('#svg [data-nwblatt]').textContent);
ok(/AZ Berechnung/.test(r)&&/Gesamt/.test(r)&&/Restfläche/.test(r)&&/BauV § 33/.test(r),'AZ-Blatt: Tabelle, Restfläche, Quelle');
await p.screenshot({path:'/tmp/nw-az.png'});
// alle Blätter zeichnen ohne Fehler, Inhalte vorhanden
for(const k of ['ga','kub','hang','bg']){await ev(k=>{const S=CAD.sheets().find(s=>s.nw===k);CAD.M.curSheet=S.id;CAD.LPV.fit=false;CAD.renderPlan()},k);await p.waitForTimeout(300);await p.screenshot({path:'/tmp/nw-'+k+'.png'})}
r=await ev(()=>{const S=CAD.sheets().find(s=>s.nw==='kub');CAD.M.curSheet=S.id;CAD.renderPlan();return{t:document.querySelector('#svg [data-nwblatt]').textContent,band:document.querySelectorAll('#svg [data-nw="kubs"] rect').length,fl:document.querySelectorAll('#svg [data-nw="kub-fl"]').length}});
ok(/Total/.test(r.t)&&/m³/.test(r.t),'Kubisch: Tabelle mit Total m³');ok(r.band>=3&&r.fl===3,'Kubisch: Geschossflächen farbig, Schnitt mit '+r.band+' Volumen');
r=await ev(()=>{const S=CAD.sheets().find(s=>s.nw==='hang');CAD.M.curSheet=S.id;CAD.renderPlan();return{t:document.querySelector('#svg [data-nwblatt]').textContent,l:document.querySelectorAll('#svg [data-nwhang]').length,pr:document.querySelectorAll('#svg [data-nwprof]').length,g:document.querySelectorAll('#svg [data-nwgeb]').length}});
ok(/Reduktion der Gesamthöhe um 0.50 m/.test(r.t)&&/höchster Punkt/.test(r.t)&&r.l===4&&r.pr===4&&r.g===1,'Hangneigung-Blatt: 4 Linien, 4 Profile, Schluss «Reduktion 0.50 m»');
r=await ev(()=>{const S=CAD.sheets().find(s=>s.nw==='bg');CAD.M.curSheet=S.id;CAD.renderPlan();return{p:document.querySelectorAll('#svg [data-nwpkt]').length,st:document.querySelectorAll('#svg [data-nwstange]').length,t:document.querySelector('#svg [data-nwblatt]').textContent}});
ok(r.p>=8&&r.st>=8&&/Profilpunkte Baugespann/.test(r.t),'Baugespann: Punkte im Grundriss, Stangen in den Fassaden, Liste');

// 3) Nachweis öffnen, Bonus anklicken → zulässige Fläche steigt
await nwAns(p,'az.EG');await p.waitForTimeout(600);
ok(await ev(()=>CAD.viewMode==='nw'&&!!document.querySelector('#svg [data-nw="az"]')),'AZ-Nachweis Erdgeschoss offen (farbige Fläche, violetter Umriss)');
const z0=await ev(()=>CAD.NW.azCalc().zul);await p.click('[data-nwk="boni.minergie"]');await p.waitForTimeout(400);const z1=await ev(()=>CAD.NW.azCalc().zul);
ok(Math.abs(z1-z0*1.1)<.01&&Math.abs(z0-546)<.01,'MINERGIE-Bonus angeklickt: +10 % ('+z0+' → '+z1+')');
// Zukauf Strassenabschnitt: Fläche im Plan zeichnen (Klicks), zählt zur Grundstücksfläche
await p.click('[data-nwa="zuk"]');await p.waitForTimeout(500);
const bx=await p.locator('#svg').boundingBox();
// mod:status – Klicks auf ganze Bildpunkte legen (Massstab 16 px/m, Ecke genau auf einem Pixel), sonst rundet der Browser je nach Planhöhe
{const q=await ev(()=>{CAD.pv.s=16;CAD.renderPlan();return CAD.W2S([0,-8])});const fx=(bx.x+q[0])%1,fy=(bx.y+q[1])%1;await ev(([fx,fy])=>{CAD.pv.cx+=fx/16;CAD.pv.cy-=fy/16;CAD.renderPlan()},[fx,fy]);await p.waitForTimeout(100)}
for(const w of [[0,-8],[20,-8],[20,-11]]){const q=await ev(w=>CAD.W2S(w),w);await p.mouse.click(bx.x+q[0],bx.y+q[1]);await p.waitForTimeout(120)}
{const q=await ev(()=>CAD.W2S([0,-11]));await p.mouse.click(bx.x+q[0],bx.y+q[1]);await p.waitForTimeout(120)}
await p.keyboard.press('Enter');await p.waitForTimeout(400);
r=await ev(()=>({A:CAD.M.nw.zuk.p&&CAD.M.nw.zuk.p.length,zul:CAD.NW.azCalc().zul,z:CAD.NW.azCalc().pa.z,el:document.querySelectorAll('#svg [data-nwzuk]').length,t:document.querySelector('#svg').textContent}));
ok(r.A===4&&Math.abs(r.z-60)<.6&&r.el===1&&/Zukauf Strassenabschnitt (59|60)\.\d\d/.test(r.t),'Zukauf 20 × 3 m gezeichnet, grün beschriftet ('+r.z+' m²)');
ok(Math.abs(r.zul-(780+r.z)*.7*1.1)<.01,'zulässig = (Parzelle + Zukauf) × AZ × Bonus ('+r.zul+')');
await p.click('[data-pb="nwall:"]');await p.waitForTimeout(800);
r=await ev(()=>{const S=CAD.sheets().find(s=>s.nw==='az');return{v:S.vps.map(v=>v.v),t:document.querySelector('#svg [data-nwblatt]').textContent}});
await p.screenshot({path:'/tmp/nw-az2.png'});ok(r.v.includes('nw:azsit.A')/* mod:blatt7 Reihenfolge: Geschosse zuerst (Massstab im Plankopf) */&&/\+ Zukauf Strassenabschnitt (59|60)\.\d\d m²/.test(r.t),'AZ-Blatt mit Situation und Rechnung «Parzelle + Zukauf»');
await nwAns(p,'az.EG');await p.waitForTimeout(500);
// Prüfliste «Baueingabe vollständig?»: Werte eintragen (echte Eingabe), Status, von Hand abhaken
await p.click('[data-pb="nwchk:"]');await p.waitForTimeout(500);
const fill=async(k,v)=>{await p.fill(`#props [data-nwf="${k}"]`,v);await p.press(`#props [data-nwf="${k}"]`,'Tab');await p.waitForTimeout(250)};
await fill('be.velo','1');await fill('be.whg','4');await fill('be.gruen','400');await fill('be.spiel','80');
r=await ev(()=>{const L=CAD.NW.bePruef(),g=k=>(L.find(x=>x.k===k)||{}).st;return{velo:g('velo'),neben:g('neben'),gruen:g('gruen'),spiel:g('spiel'),sit:g('sit'),az:g('nw:az'),zi:CAD.NW.zimmer().n,st:document.querySelector('#props [data-nwst="velo"]').textContent,
 chk:CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).map(x=>x[1]).filter(t=>/Baueingabe/.test(t))}});console.log(JSON.stringify(r));
await p.screenshot({path:'/tmp/nw-be.png'});ok(r.zi===2&&r.velo===false&&r.st==='✗','Velo: 2 Zimmer gezählt, 1 Platz geplant → ✗ (VSS 640 065)');
ok(r.neben===false,'Nebenräume: 2 Wohnungen × 8 m² > Keller/Reduit im Modell → nicht erfüllt');
ok(r.gruen!==null&&r.spiel===true,'Grünfläche und Spielfläche gerechnet');
ok(r.az===true&&r.sit===false,'Pläne: AZ-Blatt vorhanden, Situationsplan fehlt');
ok(r.chk.some(t=>/Fehlt für die Baueingabe: Situationsplan/.test(t))&&r.chk.some(t=>/Veloplätze.*nicht erfüllt/.test(t)),'Prüfung meldet fehlende Pläne und nicht erfüllte Nachweise');
await fill('be.velo','2');ok(await ev(()=>document.querySelector('#props [data-nwst="velo"]').textContent)==='✓','Velo 2 Plätze → ✓');
await p.click('#props [data-nwc="sicht"]');await p.waitForTimeout(250);ok(await ev(()=>CAD.M.nw.be.ok.sicht===true),'Sichtzone von Hand abgehakt');
r=await ev(()=>{const B=CAD.NW.bgCalc();return{e:B.ecken.length,E:B.ecken[0]&&B.ecken[0].E,n:B.menge.n,lfm:B.menge.lfm,bal:B.pts.filter(x=>x.art==='Brüstung'&&Math.abs(x.p[1]-14.2)<.01).map(x=>x.zeigt)}});
ok(r.e===4&&r.n===10&&r.lfm>40,'Baugespann: 4 Eckpunkte unterstes Geschoss, 10 Stangen, '+r.lfm.toFixed(1)+' m für die Offerte');
ok(r.bal.length===2&&r.bal.every(z=>z==='OK Brüstung'),'Baugespann: Balkonecken mit Profil auf OK Brüstung (Plankontrolle 911)');
await nwAns(p,'az.EG');await p.waitForTimeout(500);
// Aussenwand dicker als 35 cm: nur 35 cm angerechnet, Marke «35»
await ev(()=>{CAD.WT.AW50={name:'AW 50',kurz:'AW 50',layers:[['mauer',.2],['daemm',.3]],putz:[.015,.01]};CAD.M.walls.filter(w=>w.lv==='EG'&&w.type==='AW36').forEach(w=>w.type='AW50');CAD.commit()});await p.waitForTimeout(300);
r=await ev(()=>{const g=CAD.NW.levelGeo('EG');return{GF:g.GF,AG:g.AG,cap:g.cap.length,m:document.querySelectorAll('#svg [data-nw35]').length}});
ok(r.cap===4&&r.AG<r.GF-5&&r.m===4,'Aussenwand 50 cm: AZ-Umriss bei 35 cm, 4 Marken «35» ('+r.AG.toFixed(2)+' < '+r.GF.toFixed(2)+')');
// AZ-Fläche liegt über Wänden und Raumstempeln (zuletzt gezeichnet)
r=await ev(()=>{CAD.NW.openNW('az.EG');return new Promise(res=>setTimeout(()=>{const k=[...document.querySelectorAll('#svg > *')],i=k.findIndex(n=>n.matches('[data-nw="az"]'));res({i,n:k.length,fl:!!document.querySelector('#svg [data-nw="az"] [data-nw="az-fl"]')})},400))});
ok(r.i>=r.n-3&&r.fl,'AZ-Fläche über allem (Wände, Raumstempel) '+JSON.stringify(r));
// Satteldach: Dachgeschoss bis Dachhaut in der kubischen Berechnung, im Schnitt als Profil
r=await ev(()=>{CAD.M.roof={...CAD.ROOFDEF,typ:'sattel',neig:35,first:'x'};CAD.commit();const K=CAD.NW.kubCalc(),d=K.rows.find(x=>x.l.id==='DACH');return d&&{V:d.V,h:d.h,GF:d.g.GF}});console.log(JSON.stringify(r));
ok(r&&r.V>50&&r.h>1&&r.h<4,'Dachgeschoss mit ganzer Schräge gerechnet: '+(r&&r.V.toFixed(1))+' m³');
await nwAns(p,'kubs.A');await p.waitForTimeout(600);ok(await ev(()=>document.querySelectorAll('#svg [data-nwdach]').length===1),'Schnitt: Dachgeschoss als Dachprofil');
await nwAns(p,'bga.nord');await p.waitForTimeout(600);
r=await ev(()=>{const L=[...document.querySelectorAll('#svg [data-nwlab]')].map(n=>n.getBoundingClientRect());let ov=0;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)ov++}return{n:L.length,ov,t:[...document.querySelectorAll('#svg [data-nwlab]')].map(n=>n.textContent)}});console.log(JSON.stringify(r));
ok(r.n>=2&&r.ov===0&&r.t.some(t=>/\//.test(t)),'Baugespann Fassade: Stangen am gleichen Ort zusammengefasst, Beschriftungen ohne Überlappung');
await p.screenshot({path:'/tmp/nw-bga.png'});
// Prüfliste zeigt die Nachweise
r=await ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).map(x=>x[1]).join(' | '));
ok(/Nachweis AZ/.test(r)&&/Hangneigung/.test(r),'Prüfung: Ergebnis AZ und Hangneigung');
// CSV der Profilpunkte
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:5000}).catch(()=>null),p.click('[data-pb="nwcsv:"]')]);
ok(dl&&/Profilpunkte/.test(dl.suggestedFilename()),'Profilpunkte als CSV heruntergeladen');
// Vorbild 496: Parzelle teils in der Landwirtschaftszone → nur der Teil in der Bauzone ist anrechenbar, Anteile im AZ-Plan
r=await ev(()=>{const C=CAD,g=C.GEL.G(),P=g.parz;if(!P||P.length<3)return{fehlt:true};const o=g.o||[2600000,1200000];g.o=o;const rot=g.rot||0,a=rot*Math.PI/180,LV=q=>[o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)];
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs)-5,x1=Math.max(...xs)+5,y0=Math.min(...ys)-5,y1=Math.max(...ys)+5,ym=y1-5-3;// 3 m Streifen oben = Landwirtschaftszone
 const vor=C.NW.azCalc().pa.A;g.npl=Object.assign({},g.npl||{},{key:'test496',gn:[{n:'Wohnzone W2',kt:'Wohnzone',hn:11,R:[[x0,y0],[x1,y0],[x1,ym],[x0,ym]].map(LV)},{n:'Landwirtschaftszone',kt:'Landwirtschaftszone',hn:21,R:[[x0,ym],[x1,ym],[x1,y1],[x0,y1]].map(LV)}]});
 const Z=C.NW.zonen(),A=C.NW.azCalc();
 // 911 Villmergen: «Uferschutzzone altrechtlich» mit Hauptnutzung 16 = eingeschränkte Bauzone → zählt zur Grundstücksfläche
 g.npl=Object.assign({},g.npl,{key:'test911',gn:[{n:'Wohnzone I',kt:'Wohnzone 2',hn:11,R:[[x0,y0],[x1,y0],[x1,ym],[x0,ym]].map(LV)},{n:'Uferschutzzone',kt:'Uferschutzzone altrechtlich',hn:16,R:[[x0,ym],[x1,ym],[x1,y1],[x0,y1]].map(LV)}]});
 const A2=C.NW.azCalc();return{vor,nach:A.pa.A,nb:A.pa.nb,Z:Z&&Z.map(z=>z.n+' '+z.A.toFixed(1)+' '+z.bau),ufer:A2.pa.A,uferNb:A2.pa.nb||0}});
ok(Math.abs(r.ufer-r.vor)<.01&&!r.uferNb,'Uferschutzzone als eingeschränkte Bauzone (Code 16) zählt ganz zur Grundstücksfläche wie bei 911 ('+r.ufer+')');
await ev(()=>{const C=CAD,g=C.GEL.G(),P=g.parz,o=g.o,a=(g.rot||0)*Math.PI/180,LV=q=>[o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)],xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs)-5,x1=Math.max(...xs)+5,y0=Math.min(...ys)-5,y1=Math.max(...ys)+5,ym=y1-5-3;
 g.npl=Object.assign({},g.npl,{key:'test496',gn:[{n:'Wohnzone W2',kt:'Wohnzone',hn:11,R:[[x0,y0],[x1,y0],[x1,ym],[x0,ym]].map(LV)},{n:'Landwirtschaftszone',kt:'Landwirtschaftszone',hn:21,R:[[x0,ym],[x1,ym],[x1,y1],[x0,y1]].map(LV)}]})});
ok(!r.fehlt&&r.Z&&r.Z.length===2&&r.nb>1&&Math.abs(r.vor-r.nach-r.nb)<.01,'Nichtbauzone in der Parzelle nicht anrechenbar ('+JSON.stringify(r)+')');
await p.click('[data-pb="nwp:az"]');await p.waitForTimeout(900);
ok(await ev(()=>document.querySelectorAll('#svg [data-nwnbz]').length>0&&/Zonen der Parzelle/.test(document.querySelector('#svg').textContent)),'AZ-Plan zeigt den Teil in der Landwirtschaftszone und die Anteile');
await p.click('[data-pb="nwp:bg"]');await p.waitForTimeout(900);
ok(await ev(()=>/Höhenangaben in m ü\. M\./.test(document.querySelector('#svg').textContent)),'Baugespann: Höhenangaben je Höhe zusammengefasst (wie Profilplan 496)');
await ev(()=>{const g=CAD.GEL.G();if(g.npl&&g.npl.key==='test496')delete g.npl});
// Hochwasserschutznachweis (AGV, Vorbild 496): Gefahrenkarte geodienste.ch (Attrappe) → HQ100 mittel = bis 200 cm → Kap. 3; Freibord offen, bis der Planer ihn eingibt
{const big='2000000 1000000 3000000 1000000 3000000 1400000 2000000 1400000 2000000 1000000';
 const fc=(lay)=>`<?xml version="1.0"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs" xmlns:gml="http://www.opengis.net/gml" xmlns:ms="http://mapserver.gis.umn.edu/mapserver">`+(lay==='leer'?'':`<gml:featureMember><ms:${lay}><ms:intensitaetsklasse>mittel</ms:intensitaetsklasse><ms:msGeometry><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList srsDimension="2">${big}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></ms:msGeometry></ms:${lay}></gml:featureMember>`)+`</wfs:FeatureCollection>`;
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=','base64');
 await p.route('https://geodienste.ch/db/gefahrenkarten/**',r=>{const u=r.request().url();if(/REQUEST=GetMap/.test(u))return r.fulfill({status:200,contentType:'image/png',body:png,headers:{'access-control-allow-origin':'*'}});const m=/TYPENAME=ms:([a-z0-9_]+)/.exec(u);r.fulfill({status:200,contentType:'text/xml',body:fc(m?m[1]:'leer'),headers:{'access-control-allow-origin':'*'}})});
 await p.route('https://wms.geo.admin.ch/**',r=>r.fulfill({status:200,contentType:'image/png',body:png,headers:{'access-control-allow-origin':'*'}}));
 await ev(()=>{const g=CAD.GEL.G();g.o=g.o||[2600000,1200000];CAD.commit()});
 await p.click('[data-pb="nwall:"]');await p.waitForTimeout(1200);
 ok(await ev(()=>CAD.sheets().some(s=>s.nw==='hw')),'Blatt 007 Hochwasserschutz erzeugt');
 await p.click('[data-pb="nwp:hw"]');await p.waitForTimeout(900);
 {const sb=await p.locator('#svg').boundingBox();await p.mouse.click(sb.x+6,sb.y+sb.height-6)}await p.waitForTimeout(400);const bt=p.locator('#props [data-nwa="hw"]');ok(await bt.count()>0,'Knopf «Gefahrenkarte abfragen» im Blatt');await bt.first().click();await p.waitForFunction(()=>!CAD.NW.HWST.busy&&CAD.NW.S().hw.auto||CAD.NW.HWST.msg,null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(400);
 r=await ev(()=>{const E=CAD.NW.hwErg();return{kind:E.kind,f1:E.f1,sh:E.sh,a:E.a,t:document.querySelector('#svg').textContent}});
 ok(r.kind==='hwsn'&&r.f1===200&&r.sh==null&&r.a&&r.a.inGk,'Gefahrenkarte: HQ100 mittel → bis 200 cm, Kap. 3 Hochwasserschutznachweis ('+JSON.stringify({k:r.kind,f1:r.f1,a:r.a})+')');
 ok(/Hochwasserschutznachweis/.test(r.t)&&/offen: Freibord fehlt/.test(r.t)&&/offen: Auskunft Gemeinde oder AGV/.test(r.t)&&/offen: vom Planer anzugeben/.test(r.t),'Blatt: Freibord, Schäden und Massnahmen stehen offen, nichts erfunden');
 ok(await ev(()=>CAD.shCur().vps.some(v=>v.v==='nw:hwgk.A')&&CAD.shCur().vps.some(v=>/^nw:hwp\./.test(v.v))),'Blatt hat Gefahrenkarte und Plan Überschwemmungsschutz');
 const fr=p.locator('#props [data-nwf="hw.frei"]');await fr.fill('30');await fr.press('Tab');await p.waitForTimeout(600);
 r=await ev(()=>{const E=CAD.NW.hwErg();return{sh:E.sh,op:E.op&&E.op.length,t:document.querySelector('#svg').textContent}});
 ok(r.sh===230&&/230 cm über Terrain/.test(r.t),'Schutzhöhe = Fliesstiefe 200 + Freibord 30 cm ('+JSON.stringify({sh:r.sh,op:r.op})+')');
 await p.unroute('https://geodienste.ch/db/gefahrenkarten/**');await p.unroute('https://wms.geo.admin.ch/**');
 await ev(()=>{CAD.NW.S().hw={f100:'',f300:'',frei:'',schaden:'',mass:['','','',''],auto:null}})}
// Plankontrolle 911 (24.12.2026): Loggia im OG gegen aussen offen, Balkon 2 m vor der Fassade, darüber Attika.
// Umriss bleibt rechtwinklig (nicht konvexe Hülle), Abzug Loggia nur innerhalb, Balkon zählt nicht zur Attika-Grundlage, Balkonecken im Baugespann.
r=await ev(()=>{const C=CAD,M=C.blank();M.levels=[{id:'EG',name:'Erdgeschoss',z:0,h:3},{id:'OG',name:'1. Obergeschoss',z:3,h:3},{id:'AT',name:'Attikageschoss',z:6,h:3}];M.cur='EG';
 C.setModel(M);C.M.roof={...C.ROOFDEF,typ:'flach'};const W=(lv,a,b,t)=>C.addWall(lv,a,b,t||'AW36');
 W('EG',[0,0],[10,0]);W('EG',[10,0],[10,12]);W('EG',[10,12],[0,12]);W('EG',[0,12],[0,0]);
 // OG: Südwand durchgehend, Ostwand nur bis zur Loggia, Loggia (x 6–10, y 0–5) gegen Osten offen
 W('OG',[0,0],[9.8,0]);W('OG',[10,5],[10,12]);W('OG',[10,12],[0,12]);W('OG',[0,12],[0,0]);W('OG',[6,0],[6,5],'IW15');W('OG',[6,5],[10,5],'IW15');
 W('AT',[1,4],[6,4]);W('AT',[6,4],[6,11]);W('AT',[6,11],[1,11]);W('AT',[1,11],[1,4]);
 C.commit();C.renderPlan();return 1});
await p.waitForTimeout(1200);// Räume erst nach dem Anpassen an die Wände (mod/raum5 beim Laden), sonst verschwindet die Loggia (Plankontrolle A1, eigener Fehler)
await ev(()=>{const C=CAD;C.M.rooms=C.M.rooms.filter(r=>r.lv!=='OG');C.M.rooms.push({id:'RL',lv:'OG',name:'Loggia',nutz:'Wohnen',poly:[[6.1,.2],[12,.2],[12,4.9],[6.1,4.9]]},{id:'RW',lv:'OG',name:'Wohnen',nutz:'Wohnen',poly:[[.2,.2],[6.5,.2],[6.5,11.8],[.2,11.8]]});C.commit();C.renderPlan()});
await p.waitForTimeout(800);
r=await ev(()=>{const C=CAD,g=C.NW.levelGeo('OG'),lo=g.abz.find(a=>a.name==='Loggia'),T=C.NW.atCalc(),B=C.NW.bgCalc();
 return{ok:g.ok,GF:g.GF,pts:g.gf.length,lo:lo&&lo.A,voll:lo&&lo.voll,tlo:T&&T.lo,bal:B.pts.filter(x=>x.art==='Brüstung'&&x.p[0]>11.9).length}});
ok(Math.abs(r.GF-10.335*12.335)<.6&&r.pts<=6,'offene Loggia: Umriss OG rechtwinklig wie EG ('+r.GF.toFixed(2)+' m², '+r.pts+' Ecken)');
ok(r.lo>17&&r.lo<21&&r.voll-r.lo>8,'Abzug Loggia nur innerhalb der anrechenbaren Fläche, ohne Balkon und Wohnen ('+(r.lo||0).toFixed(2)+' statt '+(r.voll||0).toFixed(2)+' m²)');
ok(r.tlo===0,'Balkon vor der Fassade zählt nicht zur Geschossfläche unter der Attika (Christian 24.12.2026)');
ok(r.bal===2,'Baugespann: Profile an beiden Balkonecken');
// Nachweis UG IVHB 6.2 (Vorbild 496 Plan 004): UG 12 × 10 m unter EG, Terrain −1.00 (Süd) bis ±0.00 (Nord) → Mittel ca. 0.50 m ≤ 0.80
r=await ev(()=>{const C=CAD,M=C.blank();M.levels=[{id:'UG',name:'Untergeschoss',z:-3,h:3},{id:'EG',name:'Erdgeschoss',z:0,h:3}];M.cur='EG';C.setModel(M);
 const rect=(lv,x0,y0,x1,y1)=>{C.addWall(lv,[x0,y0],[x1,y0],'AW36');C.addWall(lv,[x1,y0],[x1,y1],'AW36');C.addWall(lv,[x1,y1],[x0,y1],'AW36');C.addWall(lv,[x0,y1],[x0,y0],'AW36')};rect('UG',0,0,16,10);rect('EG',0,0,12,10);
 const g=C.GEL.G();g.ref=450;g.mass='gew';g.parz=[[-6,-6],[22,-6],[22,16],[-6,16]];g.tp.gew=[];for(let x=-10;x<=26;x+=4)for(let y=-10;y<=20;y+=2)g.tp.gew.push([x,y,449+.1*y]);C.commit();
 const U=C.NW.ugCalc(),K=C.NW.kubCalc().rows.filter(r=>r.l.id==='UG').map(r=>({t:r.teil,A:r.g.GF,h:r.h}));return U&&{n:U.seg.length,m:U.m,ok:U.ok,A:U.A,L:U.L,kind:C.NW.levelKind(C.M.levels[0]),K}});
ok(r&&r.K.length===2&&r.K[1].t==='nicht überbaut'&&Math.abs(r.K[0].h-r.K[1].h-.12)<1e-6&&Math.abs(r.K[0].A-12.36*10.36)<1.5,'Kubisch: UG unter EG bis OK FB EG, Teil ausserhalb nur bis OK Decke (wie 496 «UG Terrain») '+JSON.stringify(r&&r.K));
ok(r&&r.n===4&&r.m>.4&&r.m<.6&&r.ok&&r.kind==='UG','UG-Nachweis: 4 Fassaden, Mittel '+(r&&r.m.toFixed(2))+' m ≤ 0.80 → Untergeschoss ('+JSON.stringify(r)+')');
await p.click('[data-pb="nwall:"]');await p.waitForTimeout(1500);await p.click('[data-pb="nwp:ug"]');await p.waitForTimeout(1200);
r=await ev(()=>({sh:(CAD.shCur()||{}).nw,prof:document.querySelectorAll('#svg [data-nwug]').length,lab:document.querySelectorAll('#svg [data-nw="ug"] text').length,t:/= erfüllt/.test(document.querySelector('#svg').textContent)&&/Das Resultat darf nicht grösser als 0.80 m sein/.test(document.querySelector('#svg').textContent)}));
ok(r.sh==='ug'&&r.prof===4&&r.lab===4&&r.t,'Blatt 009 Nachweis UG: Grundriss mit UG 1–4, vier Abwicklungen, Tabelle erfüllt ('+JSON.stringify(r)+')');
r=await ev(()=>{const g=CAD.GEL.G();g.tp.gew=g.tp.gew.map(q=>[q[0],q[1],q[2]-1.5]);CAD.commit();const U=CAD.NW.ugCalc();return{m:U.m,ok:U.ok,kind:CAD.NW.levelKind(CAD.M.levels[0])}});
ok(!r.ok&&r.m>1.8&&r.kind==='VG','Terrain 1.50 m tiefer: Mittel '+r.m.toFixed(2)+' m > 0.80 → zählt als Vollgeschoss');
console.log(fehler.length?'FEHLER: '+fehler.join(' / '):'errs '+JSON.stringify(errs));await zu()})();
