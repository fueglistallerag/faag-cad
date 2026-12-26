// Test 177 (mod:autos): aktuelle Automodelle aus Symbol › Fahrzeuge: Draufsicht, Fassade, Schnitt, Situation und 3D aus derselben Form,
// Masse stimmen, Auto auf dem Terrain bzw. auf dem Garagenboden, Garage zählt sie, Reduktion ab 1:200. BILD=ordner legt Bilder ab.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)},nah=(a,b,t=.011)=>Math.abs(a-b)<=t;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);let fehl=null;
const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w),bild=n=>process.env.BILD?p.screenshot({path:process.env.BILD+'/'+n+'.png'}):0;
const view=(cx,cy,s)=>ev(([cx,cy,s])=>{const C=CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
try{
// Haus mit Garage rechts, Terrain fällt nach Süden (y −1: −0.10, y −11: −1.10 → 10 %)
await ev(()=>{const C=CAD,M=C.M;for(const k of ['walls','rooms','open','stairs'])(M[k]||[]).length=0;(M.symb=M.symb||[]).length=0;C.setLevel('EG');
 const Wl=P=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv:'EG',a:P[i],b:P[(i+1)%P.length],type:'AW36'})};Wl([[0,0],[10,0],[10,9],[0,9]]);Wl([[14,0],[20.4,0],[20.4,7],[14,7]]);
 const g=C.GEL.G(),r=g.ref;g.tp={urs:[],neu:[],gew:[[-20,-1,r-.1],[40,-1,r-.1],[-20,-11,r-1.1],[40,-11,r-1.1],[-20,20,r-.1],[40,20,r-.1]]};C.commit();C.select(null);C.renderPlan()});
await W(500);await view(9,-1,38);
await p.click('[data-t="symbol"]');await W(200);
const n=await ev(()=>[...document.querySelectorAll('#topt [data-zsym^="fz_"]')].map(b=>b.textContent.trim()));console.log('  Liste',n.join(' | '));
ok(['Audi A5 Avant 1.86×4.83','Audi Q5 1.90×4.72','BMW X1 1.85×4.50','BMW X5 2.00×4.99','BYD Dolphin Surf 1.72×3.99','Kia EV3 1.85×4.30','Kia EV9 1.98×5.01','Mercedes CLA 1.86×4.72','Mercedes GLC 1.89×4.72','Mercedes G-Klasse 1.98×4.87','Porsche 911 Turbo 1.90×4.55','Porsche Cayenne 1.98×4.93','Skoda Kodiaq 1.86×4.76','Tesla Model Y 1.92×4.79','VW Golf 1.79×4.28','VW Tiguan 1.84×4.54'].every((x,i)=>n[i]===x),'sechzehn Modelle nach Marke zuoberst unter «Fahrzeuge»');
ok(n.some(x=>/^Personenwagen/.test(x))&&n.some(x=>/^Kleinwagen/.test(x))&&n.some(x=>/^Motorrad/.test(x)),'Personenwagen, Kleinwagen, Motorrad bleiben');
for(const [w,k] of [['audi','fz_audi_a5,fz_audi_q5'],['kodiak','fz_skoda_kodiaq'],['volkswagen','fz_vw_golf,fz_vw_tiguan']]){await p.fill('#topt [data-s3q]',w);await W(150);
 const v=await ev(()=>[...document.querySelectorAll('#topt [data-zsym]')].filter(b=>b.style.display!=='none').map(b=>b.dataset.zsym).join());ok(v===k,`Suche «${w}» findet ${v}`)}
await p.fill('#topt [data-s3q]','');
const setze=async(k,q)=>{await p.click(`#topt [data-zsym="${k}"]`);await W(120);const s=await S(q);await p.mouse.move(s[0]-12,s[1]-6);await p.keyboard.down('Alt');await p.mouse.move(...s,{steps:3});await p.mouse.click(...s);await p.keyboard.up('Alt');await W(200);return ev(()=>CAD.M.symb[CAD.M.symb.length-1])};
const T=await setze('fz_tesla_y',[2,-5]);await setze('fz_audi_a5',[5,-5]);await setze('fz_mb_cla',[8,-5]);await setze('fz_byd_ds',[11,-5]);await setze('fz_kia_ev3',[15.8,3.4]);await setze('fz_byd_ds',[18.6,3.4]);await setze('fz_kia_ev9',[-3,-5]);
await p.keyboard.press('Escape');await W(300);
ok(await ev(()=>CAD.M.symb.length===7),'sieben Autos im Plan gesetzt');
ok(await ev(()=>{const r=CAD.M.rooms.find(r=>CAD.inPoly([17,3.4],r.poly));return r&&r.name==='Doppelgarage'}),'zwei Modelle in der Garage → «Doppelgarage»');
// Draufsicht: gezeichnete Breite/Länge = Herstellermass, Spiegel = Breite mit Spiegeln
const mass=await ev(()=>Object.fromEntries(Object.entries(CAD.autos.MOD).map(([k,m])=>{const d=CAD.autos.draw(k),b=P=>{const x=P.map(q=>q[0]),y=P.map(q=>q[1]);return[Math.max(...x)-Math.min(...x),Math.max(...y)-Math.min(...y)]};return[k,{o:b(d[0][1]),a:b(d.flatMap(q=>q[1])),m}]})));
ok(Object.values(mass).every(({o,a,m})=>nah(o[0],m.B,.002)&&nah(o[1],m.L,.002)&&nah(a[0],m.BS,.002)),'Draufsicht: Länge, Breite, Breite mit Spiegeln stimmen bei allen Modellen');
ok(await ev(()=>[...document.querySelectorAll('#svg [data-sym^="fz_"] path')].every(x=>x.getAttribute('stroke')==='#111')),'Autos auch im Umbau schwarz, nie rot');
await bild('grundriss');
await p.click('#ssel [data-s="200"]');await W(250);const l200=await ev(id=>document.querySelectorAll('#svg [data-sym="fz_tesla_y"] path').length);await p.click('#ssel [data-s="100"]');await W(250);const l100=await ev(()=>document.querySelectorAll('#svg [data-sym="fz_tesla_y"] path').length);
ok(l200===3&&l100>10,`1:200 nur Umriss und Scheiben (${l200} Linien), 1:100 ganz (${l100})`);
// SUV gleicher Grösse haben echt fast denselben Umriss (GLC/Q5: grösster Unterschied 2.4 cm), ein gestrecktes Modell hätte gar keinen.
// Jedes Modell sieht anders aus: eigene Silhouette, Fenster, Leuchten (Seite, Front, Heck) und Felge; nie nur gestreckt
const gl=await ev(()=>{const A=CAD.autos,ks=Object.keys(A.MOD).filter(k=>!A.MOD[k].neutral),T={Seitenfenster:['r','G'],Scheinwerfer:['v','S'],'Rückleuchte':['h','R'],'Scheinwerfer seitlich':['r','S'],'Rückleuchte seitlich':['r','R'],Felge:['r','F']},n=(k,[s,t])=>{const m=A.MOD[k];return JSON.stringify(A.form(k).fl.filter(q=>q.s===s&&q.t===t).map(q=>q.e.map(([a,b])=>[(a-(s==='r'?m.uh:0))/(s==='r'?(t==='F'?m.r:m.L):m.B),b/(t==='F'?m.r:m.H)].map(v=>v.toFixed(2)))))},o=[];
 for(const [w,q] of Object.entries(T)){const v=ks.map(k=>n(k,q));if(v.some(x=>x==='[]')||new Set(v).size!==ks.length)o.push(w)}
 const sil=ks.map(k=>{const F=A.form(k);return Array.from({length:19},(_,i)=>F.top(F.L*(i+1)/20)/F.L)});for(let i=0;i<ks.length;i++)for(let j=0;j<i;j++)if(Math.max(...sil[i].map((v,q)=>Math.abs(v-sil[j][q])))<.004)o.push('Silhouette '+ks[j]+'/'+ks[i]);return o});
ok(!gl.length,'jedes Modell mit eigener Silhouette, eigenen Fenstern, Leuchten und Felgen '+gl.join(', '));
// Tesla quer stellen: Seitenansicht in der Südfassade
await ev(id=>CAD.select(id),T.id);await W(200);ok(await ev(()=>/1\.92 \/ 2\.13 m/.test(document.querySelector('#props [data-auto]').textContent)),'Eigenschaften: Breite ohne / mit Spiegeln, Höhe, Quelle');await p.click('#fxbar [data-fx="dreh"]');await W(250);
// Fassade Süd
const maske=()=>ev(()=>{const D=CAD.elevData(),o={};for(const i of D.items)if(i.fz){const x=o[i.fz]=o[i.fz]||{s:CAD.M.symb.find(e=>e.id===i.fz).s,n:0};x.n++;if(i.u0!==undefined){const z=i.pts.map(q=>q[1]);x.b=i.u1-i.u0;x.z0=Math.min(...z);x.z1=Math.max(...z)}}return Object.values(o)});
await ev(()=>{CAD.select(null);CAD.M.ans='sued';window.__cad.setView('ansicht')});await W(700);await ev(()=>CAD.renderPlan());
let F=await maske();console.log('  Fassade Süd',JSON.stringify(F));const te=F.find(x=>x.s==='fz_tesla_y'),au=F.find(x=>x.s==='fz_audi_a5');
ok(te&&nah(te.b,4.79)&&nah(te.z1-te.z0,1.624),'Tesla quer: Seitenansicht 4.79 lang, 1.62 hoch');
ok(au&&nah(au.b,1.86)&&au.z1-au.z0>1.46&&au.z1-au.z0<1.95,'Audi längs: Ansicht 1.86 breit (am Hang geneigt)');
ok(te&&nah(te.z0,-.5,.03),'Auto steht auf dem Terrain an seiner Stelle ('+te.z0.toFixed(2)+')');
ok(!F.some(x=>x.s==='fz_kia_ev3'),'Auto in der Garage ist in der Fassade verdeckt');
ok(await ev(()=>document.querySelectorAll('#svg [data-fz]').length>40),'Fassade zeichnet die Autos');
ok(await ev(()=>!!document.querySelector('#svg [data-fzvor]')),'Hang: unterer Teil der Autos steht vor dem Erdreich');
await bild('fassade');
for(const [a,x] of [['ost','ost'],['nord','nord']]){await ev(a=>{CAD.M.ans=a;CAD.renderPlan()},a);await W(200)}
ok(!(await maske()).length||(await maske()).every(x=>x.s!=='fz_tesla_y'||x.n>0),'Nordfassade rechnet ohne Fehler');
await ev(()=>{CAD.M.ans='ost';CAD.renderPlan()});F=await maske();ok(F.some(x=>x.s==='fz_byd_ds'&&nah(x.b,3.99,.05)),'Ostfassade: BYD von der Seite 3.99');await bild('fassade-ost');
// Schnitt durch die Garage
await ev(()=>{const S=CAD.secGet();S.a=[-3,3.4];S.b=[24,3.4];window.__cad.setView('schnitt')});await W(700);F=await maske();console.log('  Schnitt',JSON.stringify(F));
const ki=F.find(x=>x.s==='fz_kia_ev3');ok(ki&&nah(ki.b,1.85)&&nah(ki.z0,0,.002)&&nah(ki.z1,1.56),'Schnitt: Kia ganz gezeichnet, steht auf dem Garagenboden ±0.00, Höhe 1.56');
await bild('schnitt');
// Situation: nur Autos im Freien
await ev(()=>CAD.GEL.openSit());await p.waitForFunction(()=>CAD.viewMode==='sit'&&document.querySelector('#svg [data-sauto]'));
ok(await ev(()=>document.querySelectorAll('#svg [data-sauto]').length)===5,'Situation: fünf Autos im Freien, keine unter dem Dach');await bild('situation');
// 3D: Körper mit denselben Massen
await ev(()=>window.__cad.setView('d3'));await p.waitForFunction(()=>(CAD.pick||[]).some(m=>m.name==='auto'));
const b3=await ev(id=>{const o=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const m of CAD.pick.filter(m=>m.name==='auto')){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++)if(m.userData.ids[(i/3)|0]===id){const v=[a.getX(i),a.getY(i),a.getZ(i)];v.forEach((x,j)=>{o[j]=Math.min(o[j],x);o[j+3]=Math.max(o[j+3],x)})}}return[o[3]-o[0],o[4]-o[1],o[5]-o[2]]},T.id);
ok(nah(b3[0],4.79,.02)&&nah(b3[1],1.624,.03)&&nah(b3[2],2.129,.02),'3D-Körper Tesla: '+b3.map(x=>x.toFixed(2)).join(' × '));
// Haut (Leuchten, Scheiben, Linien) liegt überall auf der Karosserie: jede Ecke höchstens 1.5 cm vom nächsten Karosseriedreieck, sonst franst die Kante aus
const haut=await ev(()=>{const A=CAD.autos,V=CAD.THREE,o=[];for(const k in A.MOD){const F=A.form(k),R=new Map(),key=(x,y,z)=>x+'/'+y+'/'+z,g=.1,T=A.koerper(F).map(t=>new V.Triangle(...t.p.map(p=>new V.Vector3(...p))));
 for(const t of T){const b=new V.Box3().setFromPoints([t.a,t.b,t.c]).expandByScalar(.02);for(let x=Math.floor(b.min.x/g);x<=b.max.x/g;x++)for(let y=Math.floor(b.min.y/g);y<=b.max.y/g;y++)for(let z=Math.floor(b.min.z/g);z<=b.max.z/g;z++){const q=key(x,y,z);R.has(q)?R.get(q).push(t):R.set(q,[t])}}
 const H=A.haut(F).filter(t=>!t.p.every(p=>Math.abs(Math.abs(p[0])-F.hb-.012)<.02)),v=new V.Vector3(),w=new V.Vector3();let weg=0;for(let i=0;i<H.length;i+=5)for(const p of H[i].p){v.set(...p);if(!(R.get(key(...p.map(c=>Math.floor(c/g))))||[]).some(t=>t.closestPointToPoint(v,w).distanceTo(v)<.015))weg++}if(weg||H.length<500)o.push(k+' '+weg+'/'+H.length)}return o});
ok(!haut.length,'3D: Leuchten, Scheiben und Linien liegen bei allen Modellen auf der Karosserie '+haut.join(', '));
// Rückspiegel: links und rechts je ein Gehäuse mit Glas, Aussenkante = Breite mit Spiegeln, auf Höhe der Seitenscheibe, nicht im Türblech
const spi=await ev(()=>{const A=CAD.autos,o=[];for(const k in A.MOD){const F=A.form(k),S=A.spiegel(F);if(S.length!==2||S.some(q=>{const x=q.alle.map(p=>Math.abs(p[0])),z=q.alle.map(p=>p[2]),b=Math.max(...x)-Math.min(...x),h=Math.max(...z)-Math.min(...z);return Math.abs(Math.max(...x)-F.m.BS/2)>.002||b<.12||b>.34||h<.11||h>.24||Math.min(...z)<F.gu(q.y)||Math.max(...z)>F.m.H-.08}))o.push(k)}return o});
ok(!spi.length,'Rückspiegel bei allen Modellen: Breite mit Spiegeln, Grösse und Höhe plausibel '+spi.join(', '));
// G-Klasse aus einzelnen Teilen (autobau.js): Masse wie in der Liste, leichte Fassung zum Zeichnen, feine mit Klarlack, Glas deckend
const gk=await ev(()=>{const C=CAD,A=C.autos,f=C.HOOKS.build3.find(f=>/autos\(\)/.test(f)&&/'auto'/.test(f)),S=C.M.symb,alt=S.slice(),o={};S.length=0;S.push({id:'GK',lv:C.M.levels[0].id,s:'fz_mb_g',p:[0,0],rot:0});
 for(const s of ['leicht','fein']){A.stufe(s);const g=new C.THREE.Group();f(g,{li:0,pick:[]});g.updateMatrixWorld(true);const v=new C.THREE.Box3().setFromObject(g).getSize(new C.THREE.Vector3());o[s]={v:[v.x,v.y,v.z],n:g.children.reduce((q,m)=>q+m.userData.ids.length,0),nan:g.children.some(m=>[...m.geometry.attributes.normal.array].some(w=>!isFinite(w))),lack:g.children.some(m=>m.material.clearcoat>0),durch:g.children.some(m=>m.material.transparent),netze:g.children.length}}
 A.stufe('leicht');S.length=0;S.push(...alt);const m=A.MOD.fz_mb_g;o.soll=[m.BS,m.H,m.L];return o});
ok(['leicht','fein'].every(s=>gk[s].v.every((v,i)=>Math.abs(v-gk.soll[i])<.012)&&!gk[s].nan&&!gk[s].durch&&gk[s].netze<16)&&gk.leicht.n<26000&&gk.fein.n>gk.leicht.n&&gk.fein.lack&&!gk.leicht.lack,'G-Klasse aus Teilen: Masse, leichte und feine Fassung '+JSON.stringify(gk));
// Die übrigen Modelle (autorelief.js): Leuchten, Scheiben, Öffnungen mit Tiefe, Räder im offenen Radkasten
const re=await ev(()=>{const C=CAD,A=C.autos,f=C.HOOKS.build3.find(f=>/autos\(\)/.test(f)&&/'auto'/.test(f)),S=C.M.symb,alt=S.slice(),o=[];
 for(const k of Object.keys(A.MOD).filter(k=>!A.MOD[k].neutral&&k!=='fz_mb_g')){const m=A.MOD[k];let n0=0;S.length=0;S.push({id:'RE',lv:C.M.levels[0].id,s:k,p:[0,0],rot:0});
  for(const s of ['leicht','fein']){A.stufe(s);const g=new C.THREE.Group();f(g,{li:0,pick:[]});g.updateMatrixWorld(true);const v=new C.THREE.Box3().setFromObject(g).getSize(new C.THREE.Vector3()),n=g.children.reduce((q,x)=>q+x.userData.ids.length,0),R=g.children.map(x=>x.userData.std.userData.rolle),e=[];
   [m.BS,m.H,m.L].forEach((w,i)=>{if(Math.abs([v.x,v.y,v.z][i]-w)>.015)e.push('Mass '+i+' '+[v.x,v.y,v.z][i].toFixed(3)+' statt '+w)});
   if(g.children.some(x=>[...x.geometry.attributes.normal.array,...x.geometry.attributes.position.array].some(w=>!isFinite(w))))e.push('NaN');if(R.some(x=>!x))e.push('Fläche ohne Werkstoff');for(const w of ['lack','glas','gummi','felge','licht','rot','dunkel'])if(!R.some(x=>x===w||w==='felge'&&x==='felged'))e.push('ohne '+w);
   if(g.children.some(x=>x.material.transparent))e.push('durchsichtig');if(g.children.length>=18)e.push(g.children.length+' Netze');if(s==='leicht'){n0=n;if(n>60000)e.push(n+' Dreiecke')}else if(n<=n0)e.push('fein nicht feiner');
   if(e.length)o.push(k+' '+s+': '+e.join(', '))}}
 A.stufe('leicht');S.length=0;S.push(...alt);return o});
ok(!re.length,'fünfzehn Modelle mit Tiefe: Masse, Werkstoffe, leichte und feine Fassung '+re.join(' | '));
// Christian 25.12.2026: «viele gleiche Elemente … nicht genau weiss, ob es jetzt das ein oder andere Auto ist»: Front und Heck je Modell eigen
const ei=await ev(()=>{const A=CAD.autos,ks=Object.keys(A.MOD).filter(k=>!A.MOD[k].neutral&&k!=='fz_mb_g'),K=ks.map(k=>A.form(k,1).K),o=[];for(const [w,f] of [['Leuchten vorne',q=>q.vorn||q.lampe],['Leuchten hinten',q=>q.hinten]]){const v=K.map(q=>JSON.stringify(f(q)));v.forEach((x,i)=>{if(!x||v.indexOf(x)!==i)o.push(ks[i]+' '+w)})}
 // Porsche: Haube in der Mitte höchstens 2 cm unter der Zeichnung und nach aussen gewölbt, keine Delle
 const F=A.form('fz_porsche_911',1);for(let y=3.2;y<3.9;y+=.1){const m=F.ring(y).at(-1);if(F.top(y)-m[1]>.02)o.push('Haube 911 bei '+y.toFixed(1)+' '+(F.top(y)-m[1]).toFixed(3))}const f=A.MOD;if(new Set(ks.map(k=>f[k].f)).size!==ks.length)o.push('gleiche Farbe');return o});
ok(!ei.length,'jedes Modell mit eigenen Leuchten vorne und hinten und eigener Farbe, Haube des 911 ohne Delle '+ei.join(', '));
await W(500);await ev(()=>{const C=CAD;C.cam.position.set(-3,5,16);C.ctl.target.set(8,.3,3);C.ctl.update()});await W(800);await bild('3d');
}catch(e){fehl=e;console.log('FEHLER',e.stack)}
await zu();if(fehl||process.exitCode)errs.push('Test 177 rot');console.log('errs',errs)})();
