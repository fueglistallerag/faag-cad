// Test 280 (mod:formen3, Christian 25.12.2026 «moderner als Holzstühle», WC «nicht wie viereckige Klötze»): Möbel und Badapparate als echte Formen im 3D.
// Aussenmasse wie im Grundriss, WC gleich wie in der Wandansicht (C.ausst.WC), Farbe mit echten Klicks (Eigenschaften, «Für alle», Rechtsklick), Klick im 3D wählt. BILD=ordner legt Bilder ab.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('  ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w),bild=n=>process.env.BILD?p.screenshot({path:process.env.BILD+'/'+n+'.png'}):0;
try{
await ev(()=>{const C=CAD,M=C.M;for(const k of ['walls','rooms','open','stairs','kamine'])(M[k]||[]).length=0;M.symb.length=0;C.setLevel('EG');let i=0;
 const a=(s,x,y,o={})=>M.symb.push({id:'ZS90'+(i++),lv:'EG',s,p:[x,y],rot:0,mir:false,...o});a('tisch6',2,3);a('stuhl',5,3);a('sofa',8,3);a('sessel',11,3);a('wc',2,-1);a('lavabo2',5,-1);a('dusche',8,-1);a('wanne',11,-1);
 C.commit();C.select(null);C.pv.cx=6;C.pv.cy=1;C.pv.s=70;C.renderPlan()});await W(300);
// Jede Form: endliche Zahlen, im Aussenmass des Grundrisses, nicht zu schwer
const F=await ev(()=>{const C=CAD,o=[];for(const s of [...Object.keys(C.formen3.FORM),'wc','wcsk','lavabo','lavabo2','lavabom','dusche','wanne']){const e={id:'_',s,lv:'EG',p:[0,0],rot:0,mir:false},[w,d]=C.SYMB.symSize(e);let n=0,x0=9,x1=-9,y0=9,y1=-9,z0=9,nan=0;
 for(const q of C.formen3.form(e).values()){n+=q.p.length/9;for(let i=0;i<q.p.length;i+=3){const [x,y,z]=q.p.slice(i,i+3);if(![x,y,z].every(Number.isFinite))nan++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z)}if(q.n.some(v=>!Number.isFinite(v)))nan++}
 if(nan||!n||n>7500||x0<-.03||y0<-.03||x1>w+.03||y1>d+.03||z0<-.001)o.push([s,w,d,n,x0,x1,y0,y1,z0,nan].join(' '))}return o});
ok(!F.length,'alle Formen im Aussenmass des Grundrisses '+F.join(' | '));
// Vorderseiten aussen (auch bei gespiegelten Stühlen), sonst fleckige Schatten in der Visualisierung: jedes Teilvolumen ist positiv
const V=await ev(()=>['tisch6','stuhl','buerostuhl','ecksofa','bett160','wc','handtuchhalter'].flatMap(s=>[...CAD.formen3.form({id:'_',s,lv:'EG',p:[0,0],rot:0,mir:false})].map(([k,{p}])=>{let v=0;for(let i=0;i<p.length;i+=9){const [a,b,c,d,e,f,g,h,l]=p.slice(i,i+9);v+=a*(e*l-f*h)-b*(d*l-f*g)+c*(d*h-e*g)}return v>0?'':s+' '+k})).filter(Boolean));
ok(!V.length,'Vorderseiten aussen '+V.join(', '));
// WC im 3D = WC in der Wandansicht
const wc=await ev(()=>{const C=CAD,e=C.M.symb.find(q=>q.s==='wc'),o=C.ausst.mass(e).ok,P=C.formen3.form(e).get('keramik').p;let z=9;for(let i=2;i<P.length;i+=3)z=Math.min(z,P[i]);const f=C.ausst.formen(e),t=(f.alle||f.teile||f.koerper||Object.values(f).flat()).find(q=>q&&!q.t&&q.z0!=null);return{o,z,a:t&&t.z0}});
ok(Math.abs(wc.o-wc.z-.28)<.002&&Math.abs(wc.a-wc.z)<.002,'WC-Schüssel 28 cm hoch, gleich wie in der Wandansicht '+JSON.stringify(wc));
// Ausstattung nur, wenn sie am Apparat steht
const au=await ev(()=>{const C=CAD,e=C.M.symb.find(q=>q.s==='lavabo2'),a=C.formen3.form(e).has('chrom'),n=C.formen3.form({...e,ausst:[{k:'arm',x:0,z:.9,w:.04,h:.13,d:.17},{k:'spiegel',x:0,z:1.17,w:1.2,h:.745,d:.12}]});return[C.formen3.form(e).has('spiegel'),n.has('spiegel'),n.has('chrom')]});
ok(!au[0]&&au[1]&&au[2],'Spiegelschrank nur mit Ausstattung');
// Duschrinne aus C.ausst.rinne (falls vorhanden), WC-Bürste als eigenes Teil
const ri=await ev(()=>{const C=CAD,A=C.ausst,alt=A.rinne,e={id:'_',s:'dusche',lv:'EG',p:[0,0],rot:0,mir:false},f=r=>{A.rinne=()=>r;const p=(C.formen3.form(e).get('chrom')||{p:[]}).p,x=p.filter((_,i)=>i%3===0);return x.length?[Math.min(...x),Math.max(...x)].map(v=>+v.toFixed(3)):0};
 const o=[f({v:'wand',x0:0,x1:.89,y0:0,y1:.055}),f({v:'links',x0:0,x1:.055,y0:0,y1:.9}),f(null)];if(alt)A.rinne=alt;else delete A.rinne;return JSON.stringify(o)});
ok(ri==='[[0,0.89],[0,0.055],0]','Rinne liegt, wo der Nasszellenplan sie hat '+ri);
const bu=await ev(()=>{const e={...CAD.M.symb.find(q=>q.s==='wc')},g=a=>{let n=0;for(const q of CAD.formen3.form({...e,ausst:a}).values())n+=q.p.length;return n};return g([{k:'buerste',x:-.3,z:.1,w:.09,h:.38,d:.11}])>g([])});ok(bu,'WC-Bürste im 3D');
// Farbe in den Eigenschaften
await p.mouse.click(...await S([2,3]));await W(200);ok(await ev(()=>CAD.sel)==='ZS900','Tisch gewählt');
await p.click('#props [data-fo3="P:nuss"]');await W(150);await p.click('#props [data-fo3="B:schwarz"], #props [data-fo3="B:anthrazit"]');await W(150);
ok(await ev(()=>JSON.stringify(CAD.findAny('ZS900').mfa))==='{"P":"nuss","B":"anthrazit"}','Platte Nussbaum, Stühle anthrazit');
await p.click('#props [data-fo3="alle"]');await W(150);ok(await ev(()=>JSON.stringify([CAD.findAny('ZS901').mfa,CAD.findAny('ZS902').mfa]))==='[{"B":"anthrazit"},null]','«Für alle»: Stuhl gleich, Sofa unverändert');
await p.keyboard.press('Control+z');await W(150);ok(await ev(()=>!CAD.findAny('ZS901').mfa&&!!CAD.findAny('ZS900').mfa),'rückgängig nimmt nur «Für alle» zurück');
// Rechtsklick
await p.keyboard.press('Escape');await p.mouse.click(...await S([8,3]),{button:'right'});await W(250);const zeile=p.locator('text=/^Bezug: Beige/i').first();ok(await zeile.count()>0,'Rechtsklick zeigt «Bezug»');
if(await zeile.count()){await zeile.hover();await W(150);await zeile.click();await W(200);await p.locator('text=/^Salbei/i').last().click();await W(200);ok(await ev(()=>(CAD.findAny('ZS902').mfa||{}).B)==='salbei','Sofa per Rechtsklick salbeigrün')}
await p.keyboard.press('Escape');
// 3D: Klick wählt das Möbel
await ev(()=>{CAD.select(null);(CAD.setView||__cad.setView)('d3')});await W(1500);
await ev(()=>{const c=CAD.cam;c.position.copy(CAD.T3(8,.9,1.9));CAD.ctl.target.copy(CAD.T3(8,3,.4));CAD.ctl.update();CAD.wake3&&CAD.wake3()});await W(700);await bild('280-3d');
ok(await ev(()=>{const n=[];CAD.model3.traverse(o=>/^form:/.test(o.name)&&n.push(o.name));return n.includes('form:P:nuss')&&n.includes('form:B:salbei')&&n.includes('form:keramik')}),'3D zeigt die gewählten Farben und Keramik');
const q=await ev(()=>{const v=CAD.T3(8,3,.42).project(CAD.cam),b=document.querySelector('#view canvas').getBoundingClientRect();return[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]});await p.mouse.click(...q);await W(300);ok(await ev(()=>CAD.sel)==='ZS902','Klick im 3D wählt das Sofa '+await ev(()=>CAD.sel));
}catch(e){console.log('FEHLER',e.message);process.exitCode=1}
console.log('errs',errs);if(errs.length)process.exitCode=1;await zu()})();
