// polygon-clipping auch unter der Sicherheitsregel von BAUZENTRO (CSP ohne 'unsafe-eval', Christian 24.12.2026:
// 911 zeigte Autos in der Situation und einen Umriss aus Wandstücken). Situation: Nordpfeil klein in fester Ecke.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
const CSP="default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net blob:; style-src 'self' 'unsafe-inline' https:; font-src 'self' data: https:; img-src 'self' data: blob: https:; connect-src 'self' https: blob: data: http://127.0.0.1:*; worker-src 'self' blob: https://cdn.jsdelivr.net";
await p.route(r0=>true,async r=>{if(r.request().resourceType()!=='document')return r.fallback();const res=await r.fetch();const t=(await res.text()).replace('<head>','<head><script>try{new Function("return 1");window.__evalOk=true}catch(e){window.__evalOk=false}</script>');r.fulfill({response:res,body:t,headers:{...res.headers(),'content-security-policy':CSP}})});
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.GEL,null,{timeout:60000});
await p.waitForFunction(()=>!!globalThis.polygonClipping,null,{timeout:20000}).catch(()=>{});
ok(await ev(()=>window.__evalOk===false),'Regel aktiv: eval verboten (wie BAUZENTRO)');
ok(await ev(()=>!!globalThis.polygonClipping),'polygon-clipping geladen ohne eval');
await p.waitForTimeout(800);
ok(await ev(()=>{const U=CAD.GEL.umriss();return !!(U&&U.length)}),'exakter Hausumriss vorhanden');
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});const g=CAD.GEL.G(),H=CAD.GEL.footHull(),cx=H.reduce((s,q)=>s+q[0],0)/H.length,cy=H.reduce((s,q)=>s+q[1],0)/H.length;g.parz=[[cx-15,cy-12],[cx+16,cy-14],[cx+18,cy+14],[cx-14,cy+15]];g.edges=g.parz.map(()=>({t:'n'}));CAD.commit();CAD.viewMode='sit';CAD.renderPlan()});
await p.waitForTimeout(500);
const r=await ev(()=>{const S=document.querySelector('#svg'),u=S.querySelector('[data-umriss]'),n=S.querySelector('[data-nord] circle'),b=S.getBoundingClientRect(),nb=n&&n.getBoundingClientRect();return{u:!!u,r:n&&+n.getAttribute('r'),rechts:nb&&b.right-nb.right<60,oben:nb&&nb.top-b.top<90,imHaus:CAD.GEL.imHaus(CAD.GEL.footHull().reduce((s,q)=>[s[0]+q[0]/CAD.GEL.footHull().length,s[1]+q[1]/CAD.GEL.footHull().length],[0,0]))}});
console.log(JSON.stringify(r));
ok(r.u,'Situation: Haus als ein Umriss');ok(r.r===13&&r.rechts&&r.oben,'Nordpfeil klein oben rechts');ok(r.imHaus,'Mitte des Hauses gilt als im Haus');
ok(!errs.filter(e=>!/Content Security Policy|unsafe-eval/i.test(e)).length,'keine Fehler');if(fehler.length)console.log('FEHLER gesamt',fehler);console.log('errs',errs.filter(e=>!/Content Security Policy|unsafe-eval/i.test(e)));await zu()})();
