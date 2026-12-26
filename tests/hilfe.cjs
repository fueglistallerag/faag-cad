// Testhilfe: startet einen kleinen Webserver für diesen Ordner und öffnet die Seite in Chromium.
// three.js kommt aus /tmp/three/package (npm pack three@0.170.0), falls vorhanden, sonst vom CDN.
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');
const TYP={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.css':'text/css','.dxf':'text/plain','.pdf':'application/pdf','.wasm':'application/wasm'/* mod:import2 */};
function server(){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYP[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});s.listen(0,'127.0.0.1',()=>res(s))})}
async function oeffnen(opts={}){
 const {chromium}=require('playwright');
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const p=await b.newPage({viewport:opts.viewport||{width:1440,height:860},acceptDownloads:true});
 const errs=[];p.on('pageerror',e=>{errs.push(e.message);if(process.env.STAPEL)console.log('STAPEL',e.stack)});p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const loc='/tmp/three/package';
 if(fs.existsSync(loc))await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',r=>{const u=r.request().url().split('three@0.170.0/')[1];r.fulfill({path:path.join(loc,u),contentType:'application/javascript'})});
 // weitere Bibliotheken: https://cdn.jsdelivr.net/npm/<paket>@<version>/<pfad> -> /tmp/cdn/<paket>@<version>/package/<pfad>
 // (vorher: mkdir -p /tmp/cdn/<paket>@<version> && cd $_ && npm pack <paket>@<version> && tar xzf *.tgz)
 await p.route(u=>u.href.startsWith('https://cdn.jsdelivr.net/npm/')&&!u.href.includes('three@0.170.0/'),r=>{const m=r.request().url().replace('https://cdn.jsdelivr.net/npm/','').match(/^((?:@[^/]+\/)?[^/@]+@[^/]+)\/(.*)$/);const f=m&&path.join('/tmp/cdn',m[1],'package',m[2].split('?')[0]);if(f&&fs.existsSync(f))return r.fulfill({path:f,contentType:TYP[path.extname(f)]||'application/octet-stream'});r.continue()});
 await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
 // mod:georef – geo.admin.ch ohne Netz: leere Antworten (ein eigenes page.route im Test geht vor)
 await p.route('https://api3.geo.admin.ch/**',r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"results":[]}'}));
 // mod:bauzone – Nutzungsplanung (geodienste.ch) ohne Netz: leere Antworten
 // Luftbild (mod:luftbild): kleines graues Bild statt swisstopo
 await p.route('https://wms.geo.admin.ch/**',r=>r.fulfill({contentType:'image/png',headers:{'access-control-allow-origin':'*'},body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN89+7dfwAJBgPnGFpPhwAAAABJRU5ErkJggg==','base64')}));
 // Nachbarhäuser (mod:umwelt3d): leere Kachelliste
 await p.route('https://3d.geo.admin.ch/**',r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"asset":{"version":"1.1"},"geometricError":0,"root":{"boundingVolume":{"sphere":[0,0,0,1]},"geometricError":0}}'}));
 await p.route('https://geodienste.ch/**',r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"type":"FeatureCollection","features":[]}'}));
 const s=await server();const url=`http://127.0.0.1:${s.address().port}/index.html`;
 await p.goto(url);await p.waitForFunction(()=>window.CAD&&window.CAD.M,null,{timeout:60000});
 await p.evaluate(([m,sit])=>{localStorage.clear();if(m)localStorage.setItem('bzcad-modus',m);if(!sit)localStorage.setItem('bzcad-kein-sitstart','1')},[opts.modus===undefined?'plan':opts.modus,!!opts.situationStart]);/* mod:situation8 ältere Tests zeichnen nach «Neu» im Grundriss; Test 165 prüft den Start in der Situation */await p.reload();// mod:sketch Start im Plan (Test 108: modus null = Start im 3D)
 await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels&&(!window.CAD.KINDS||window.CAD.KINDS.every(k=>Array.isArray(window.CAD.M[k]))),null,{timeout:60000});/* unter Last: erst klicken, wenn das Modell vollständig ist («M[k] is not iterable») */
 // GitHub rechnet langsamer als die Entwicklung (Software-3D, geteilte Kerne). Zwei Regeln für alle Tests, ohne an einer Prüfung etwas zu ändern:
 // 1) Wer auf ein Ergebnis wartet, wartet mindestens 30 s (kürzere Angaben im Test gelten nicht); kommt es früher, geht es sofort weiter.
 // 2) Nach einer festen Pause zeichnet die Seite zuerst fertig (zwei Bilder), bevor der Test nachschaut.
 {const MIND=30000,fn=p.waitForFunction.bind(p),sel=p.waitForSelector.bind(p),pause=p.waitForTimeout.bind(p),ev=p.evaluate.bind(p);const mind=o=>o&&o.timeout>0&&o.timeout<MIND?{...o,timeout:MIND}:o;
  p.waitForFunction=(f,a,o)=>fn(f,a,mind(o));p.waitForSelector=(q,o)=>sel(q,mind(o));
  const std=p.setDefaultTimeout.bind(p);p.setDefaultTimeout=ms=>std(ms>0?Math.max(ms,MIND):ms);// Test 191 (8 s) war davon auf GitHub zufällig rot
  p.waitForTimeout=async ms=>{await pause(ms);let t;await Promise.race([ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))).catch(()=>{}),new Promise(r=>{t=setTimeout(r,10000)})]);clearTimeout(t)}}
 // mod:oberflaeche – liegt das Ziel in einem verdeckten Register der Leiste oder in der eingeklappten rechten Spalte,
 // zuerst (echt) das Register bzw. den Streifen anklicken, wie es ein Mensch täte.
 for(const m of ['click','dblclick','fill','check','uncheck','selectOption','hover','setInputFiles']){const o=p[m].bind(p);p[m]=async(sel,...a)=>{if(typeof sel==='string'){try{for(let i=0;i<2;i++){/* Register, dann «Mehr» */const t=await p.evaluate(s=>window.CAD&&CAD.rbReveal?CAD.rbReveal(s):null,sel);if(!t||t===sel)break;await p.click(t);await p.waitForTimeout(60)}}catch(e){}}return o(sel,...a)}}
 // mod:kuerzel – eine getippte Einzeltaste, die Anfang eines Revit-Kürzels ist (W → WA), wartet auf die zweite Taste. Wie ein Mensch,
 // der kurz innehält: vor jedem Nachsehen/Klicken/Warten wird die wartende Taste aufgelöst (CAD.kuerzel.aufloesen), ohne echte 600 ms.
 {let offen=false;const kb=p.keyboard,ev0=p.evaluate.bind(p);const lauf=async()=>{if(!offen)return;offen=false;try{await ev0(()=>window.CAD&&CAD.kuerzel&&CAD.kuerzel.aufloesen())}catch(e){}};
  for(const m of ['press','down','type']){const o=kb[m].bind(kb);kb[m]=async(k,...a)=>{const r=await o(k,...a);if(m==='type'?/[a-z]/i.test(k):/^[a-z]$/i.test(k))offen=true;return r}}
  for(const m of ['evaluate','waitForFunction','waitForTimeout','screenshot','click','dblclick','fill','hover','evaluateHandle']){const o=p[m].bind(p);p[m]=async(...a)=>{await lauf();return o(...a)}}
  for(const m of ['move','click','dblclick','down','up','wheel']){const o=p.mouse[m].bind(p.mouse);p.mouse[m]=async(...a)=>{await lauf();return o(...a)}}}
 // mod:menue7 – kein Knopf «Wählen» mehr (Christian 21.12.2026): wie ein Mensch das aktive Werkzeug nochmals anklicken, sonst Esc
 p.waehlen=async()=>{const t=await p.evaluate(()=>{const C=window.CAD;if(!C||C.tool==='sel')return null;return document.querySelector(`#rb .tool[data-t="${CSS.escape(C.tool)}"]`)?C.tool:''});
  if(t===null)return;if(t){await p.click(`#rb .tool[data-t="${t}"]`);return}await p.evaluate(()=>{const a=document.activeElement;if(a&&a.blur&&a!==document.body)a.blur()});await p.keyboard.press('Escape')};
 // mod:menue7 – Werkzeug (neu) beginnen: ist es schon aktiv, beendet der erste Klick es (Christian 21.12.2026), der zweite beginnt neu
 p.werkzeug=async(t,q)=>{q=q||`[data-t="${t}"]`;if(await p.evaluate(t=>window.CAD&&CAD.tool===t,t)){await p.click(q);await p.waitForTimeout(60)}await p.click(q)};
 const zu=async()=>{await b.close();s.close()};
 return {b,p,errs,zu,url};
}
module.exports={oeffnen};
