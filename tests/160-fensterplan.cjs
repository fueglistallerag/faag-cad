// Fensterplan (mod/fensterplan.js): Knopf legt ein Blatt mit Liste, Ansicht je Typ und 3D je Geschoss an; Positionen, Bandseite
// wie in der Fassade, live mit dem Modell, Anordnung von Hand bleibt, Umbau nur neue Fenster, Ansicht aufs Blatt ziehen, PDF-Blatt.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const F=()=>p.evaluate(()=>{const S=CAD.shCur(),P=CAD.fensterplan.positionen();return{vm:CAD.viewMode,n:CAD.sheets().filter(s=>s.fenplan).length,fmt:S&&S.fmt,vps:S?S.vps.map(v=>[v.v,v.sc,v.x,v.y]):[],lt:S&&S.ltabs,fen:CAD.fensterplan.fenster().length,summe:P.reduce((s,q)=>s+q.L.length,0),nr:P.map(q=>q.nr),d3:document.querySelectorAll('#svg [data-fen3d],#plan [data-fen3d]').length,pos:document.querySelectorAll('#plan [data-fenpos]').length}});
const knopf=()=>p.click('#rb .rbb[title^="Fensterplan "]');

// 1) Knopf → Blatt
await knopf();await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().fenplan);
let s=await F();ok(s.n===1&&s.fen>5&&s.summe===s.fen,'Blatt '+s.fmt+', '+s.fen+' Fenster in '+s.nr.length+' Typen');
ok(s.d3===s.fen&&s.pos===s.nr.length,'jedes Fenster einmal im 3D ('+s.d3+'), jeder Typ einmal als Ansicht ('+s.pos+')');
ok(new Set(s.nr).size===s.nr.length,'Kennzeichen eindeutig '+s.nr.join(' '));
ok(s.lt.length===1&&await p.locator('#plan [data-lstab]').count()===1,'Liste auf dem Blatt');
// nichts überdeckt sich, nichts liegt im Plankopf
let q=await p.evaluate(()=>{const S=CAD.shCur(),[W,H]=CAD.shDim(S),R=S.vps.map(v=>{const r=CAD.renderVP(v);return[v.x-r.w/2,v.y-r.h/2,v.x+r.w/2,v.y+r.h/2+16]});R.push([W-190,H-70,W-10,H-10]);const x=[];R.forEach((a,i)=>R.forEach((b,j)=>{if(i<j&&a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])x.push([i,j])}));return{x,raus:R.some(a=>a[0]<20||a[1]<10||a[2]>W-9||a[3]>H-9)}});
ok(!q.x.length&&!q.raus,'keine Überdeckung, alles im Rahmen '+JSON.stringify(q.x));

// 2) Fläche und Stück der Liste = Modell
q=await p.evaluate(()=>{const L=CAD.fensterplan.liste(),M=CAD.fensterplan.fenster();return{n:L.reduce((a,r)=>a+r.v.n,0),A:L.reduce((a,r)=>a+r.v.A,0),soll:M.reduce((a,d)=>a+d.o.w*d.o.h,0),m:M.length}});
ok(q.n===q.m&&Math.abs(q.A-q.soll)<.02,'Liste '+q.n+' Stück, '+q.A.toFixed(2)+' m²');

// 3) Öffnungslinien gleich wie in der Fassade (Spitze auf derselben Seite), auch mit Band rechts, 2-flüglig, Schiebe
q=await p.evaluate(()=>{const C=CAD,W=C.M.open.filter(o=>o.kind==='fenster');W[1].hinge='r';W[2].w=1.8;W[2].fl=2;W[2].flFix=1;W[2].hinge='r';W[4].oa='k';W[5].oa='fest';W[0].hinge='r';C.commit();
 const st=[C.viewMode,C.M.ans,C.scale],out=[],DD=new Map(C.fensterplan.fenster().map(d=>[d.o.id,d]));C.scale=50;C.viewMode='ansicht';
 const zahl=h=>[...String(h||'').matchAll(/<path[^>]* d="M([\d.-]+),[\d.-]+L([\d.-]+)/g)].map(m=>Math.sign(+m[2]-+m[1]));
 for(const s of ['sued','nord','ost','west']){C.M.ans=s;const D=C.elevData(),E=C.elevSetup();for(const i of D.items){if(i.t!=='w'||!i.o||!DD.has(i.o.id))continue;const d=DD.get(i.o.id),n=d.I.ly.length,sn=Math.sign(d.I.d[n]-d.I.d[0]);if((d.I.n[0]*E.v[0]+d.I.n[1]*E.v[1])*sn>-.5)continue;
  const G=C.fensterplan.felder(d);G.forEach((g,f)=>{let h=null;for(const k of C.HOOKS.winElev){h=k(i,{f,nf:G.length,g0:i.u0+g.a,g1:i.u0+g.b,h0:i.z0+g.z0,h1:i.z0+g.z1,ft:d.sill<.05,hs:d.hs});if(h!=null)break}
   const a=zahl(h).map(Math.abs).length&&zahl(h),b=g.L.filter((l,k)=>!(d.oa==='s'&&k>0)).map(l=>Math.sign(l.p[1][0]-l.p[0][0]));out.push({id:i.o.id,oa:d.oa,f,a:(a||[]).join(),b:b.join(),ok:(a||[]).join()===b.join()})})}}
 [C.viewMode,C.M.ans,C.scale]=st;C.renderPlan();return out});
ok(q.length>=s.fen&&q.every(x=>x.ok),'Öffnungsart wie in der Fassade, '+q.length+' Flügel '+JSON.stringify(q.filter(x=>!x.ok)));
ok(['k','fest','s','dk'].every(a=>q.some(x=>x.oa===a)),'alle Öffnungsarten geprüft');

// 4) live: neue Breite steht sofort auf dem Blatt, unveränderte Anordnung wird nachgeführt, verschobene bleibt
await p.evaluate(()=>{CAD.M.open.find(o=>o.kind==='fenster').h=2.05;CAD.commit()});
ok(await p.evaluate(()=>[...document.querySelectorAll('#plan [data-fenpos] text')].some(t=>/^2\.05/.test(t.textContent))),'geändertes Mass live auf dem Blatt');
await knopf();s=await F();ok(s.n===1,'zweiter Klick: dasselbe Blatt');
await p.evaluate(()=>{const v=CAD.shCur().vps[1];v.x+=7;CAD.commit()});const vor=(await F()).vps;await knopf();ok(JSON.stringify((await F()).vps)===JSON.stringify(vor),'von Hand verschoben: bleibt');

// 5) nummerierte Fenster: Nummern des Grundrisses, jede genau einmal
await p.evaluate(()=>{CAD.numberAll('fenster');CAD.commit()});
q=await p.evaluate(()=>{const a=CAD.fensterplan.positionen().flatMap(q=>q.nr.split(', ')).sort(),b=CAD.fensterplan.fenster().map(d=>d.o.nr).sort();return[a.join(),b.join()]});ok(q[0]===q[1],'Einzelnummern '+q[0].slice(0,30)+' …');
// 6) Umbau: nur die neuen Fenster
q=await p.evaluate(()=>{const o=CAD.M.open.filter(o=>o.kind==='fenster'),n=o.length;o[0].ph='n';o[1].ph='n';CAD.commit();return[n,CAD.fensterplan.fenster().length,CAD.fensterplan.fenster().every(d=>d.o.ph==='n')]});
ok(q[1]===2&&q[2],'Umbau: '+q[1]+' neue von '+q[0]);
// 7) Tabelle fürs Ausmass: Spaltennamen
q=await p.evaluate(()=>CAD.listen.csvText('fensterpos').split('\r\n')[0]);ok(/Anzahl;Geschoss;Kennzeichen;Typ;Breite \(m\);Höhe \(m\)/.test(q),'CSV '+q);
{const b=await p.locator('#plan [data-vp]').last().boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.click('#props [data-la="open"]');await p.waitForFunction(()=>CAD.viewMode==='plan');ok(true,'«Ansicht öffnen» am 3D → Grundriss')}
// 8) Fürs Devis: Knopf speichert die Datei; Stück, Masse, Nummern wie im Plan, je Typ eine Ansicht im Massstab 1:50
await p.click('#rb .rbt:has-text("Beschriften")').catch(()=>{});
{const [d]=await Promise.all([p.waitForEvent('download'),p.click('#rb .rbb[title^="Fenster fürs Devis"]')]),D=JSON.parse(require('fs').readFileSync(await d.path(),'utf8'));
 if(process.env.FENSTERDATEI)require('fs').writeFileSync(process.env.FENSTERDATEI,JSON.stringify(D));
 const soll=await p.evaluate(()=>CAD.fensterplan.positionen().map(q=>[q.nr,q.L.length,q.d.o.w,q.d.o.h,q.d.sill]));
 ok(/fenster-devis\.json$/.test(d.suggestedFilename())&&D.format==='bauzentro-fenster'&&D.version===1&&D.typen.length===soll.length,'Datei '+d.suggestedFilename()+' mit '+D.typen.length+' Typen');
 ok(D.typen.every((t,i)=>t.nr===soll[i][0]&&t.anzahl===soll[i][1]&&Math.abs(t.breite-soll[i][2])<.001&&Math.abs(t.hoehe-soll[i][3])<.001&&Math.abs(t.bruestung-soll[i][4])<.001&&t.geschosse.reduce((s,g)=>s+g.anzahl,0)===t.anzahl),'Stück und Masse wie im Plan');
 const px=D.typen.map(t=>{const b=Buffer.from(t.bild.split(',')[1],'base64');return[b.readUInt32BE(16),b.readUInt32BE(20),b.toString('latin1',37,41),b.readUInt32BE(41)]});
 ok(px.every(([w,h,c,r],i)=>c==='pHYs'&&r===11811&&Math.abs(w-(D.typen[i].breite*20+10)/25.4*300)<2&&h>D.typen[i].hoehe*20/25.4*300),'Ansichten 1:50 bei 300 dpi '+JSON.stringify(px[0]))}
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
