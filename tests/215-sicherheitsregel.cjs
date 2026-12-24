// Im BAUZENTRO läuft das CAD mit einer Sicherheitsregel (CSP, faag-automate src/lib/csp.ts CSP_CAD) ohne «unsafe-eval». Bis 24.12.2026
// fehlte dort polygon-clipping: Räume an schiefen Wänden kamen als Treppenstufen, jede Stufe bekam ein Innenmass (911 EG).
const {oeffnen}=require('./hilfe.cjs');
const CSP=["default-src 'self'","script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://api3.geo.admin.ch blob:","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
 "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net","img-src 'self' data: blob: https:","connect-src 'self' https: blob: data:","worker-src 'self' blob: https://cdn.jsdelivr.net","frame-src 'self' blob: data:","object-src 'none'"].join('; ');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:1000}});
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
try{
await p.context().route(u=>/\/(index\.html)?(\?.*)?$/.test(u.pathname+u.search)&&u.hostname==='127.0.0.1',async r=>{const a=await r.fetch();await r.fulfill({response:a,headers:{...a.headers(),'content-security-policy':CSP}})});
const rs=await p.reload();console.log(rs.headers()['content-security-policy']?'CSP da':'keine CSP');await p.waitForFunction(()=>window.CAD&&CAD.raum5&&CAD.M);
const eigen=await p.evaluate(async()=>{await CAD.raum5.bereit();const s=document.createElement('script');s.textContent="setTimeout(()=>{try{new Function('return 1')();window._ev=1}catch(e){window._ev=0}},0)";document.head.appendChild(s);await new Promise(r=>setTimeout(r,60));return[window._ev,CAD.raum5.aktiv]});
ok(eigen[0]===0,'die Regel gilt wirklich (Text ausführen ist gesperrt)');ok(eigen[1],'Räume exakt aus den Wänden laufen trotzdem');
}catch(e){console.log(e.message);process.exitCode=1;errs.push(e.message)}
console.log('errs',errs);await zu()})();
