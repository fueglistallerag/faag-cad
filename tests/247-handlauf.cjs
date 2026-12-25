// Christian 25.12.2026 (Kommentare zum Treppenplan 911): Untersicht ohne Absatz bis an die Deckenkante, über die Treppe ausgeglichen;
// Handlauf rund Ø 4 cm nach bfu (5 cm frei, OK 90, 30 cm über An- und Austritt), Mehrfamilienhaus beidseitig; Schränke bis an die Unterkante
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,zu,errs}=await oeffnen({viewport:{width:1500,height:900}});let f=0;const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c){f++;process.exitCode=1}},ev=(g,a)=>p.evaluate(g,a);
await ev(async()=>{await CAD.detailplan.bereit;{const M=CAD.M,st=M.stairs[0];M.walls=M.walls.filter(w=>/^W([1-4]|9|1[0-2])$/.test(w.id));M.open=M.open.filter(o=>M.walls.some(w=>w.id===o.wall));st.a=[8,6.5];delete st.ph;CAD.commit()}
 window.UN=st=>{const P=CAD.STX.profil(st),c=Math.cos(Math.atan2(CAD.STX.shape(st).r,CAD.STX.shape(st).g)),u=P.un,B=P.B;return{ende:u[u.length-1][1]-B.putz/c-P.zUK,flach:u.slice(1).some((q,i)=>Math.abs(q[1]-u[i][1])<1e-6&&Math.abs(q[0]-u[i][0])>.005),lp:B.lp}}});
let r=await ev(()=>{const st=CAD.M.stairs[0],lv=CAD.lvOf(st.lv),o=[];for(const db of [.28,.35,.49])for(const unt of ['','Verputzt']){lv.db=db;st.bau={unt};CAD.commit();o.push({db,unt,...UN(st)})}return o});
ok(r.every(q=>Math.abs(q.ende)<1e-6&&!q.flach),'Untersicht trifft die Deckenkante ohne Absatz, Decke 28/35/49, roh und verputzt');
ok(r[4].lp>r[2].lp&&r[2].lp>r[0].lp,'ausgeglichen über die Stärke der Laufplatte '+r.map(q=>(q.lp*100).toFixed(1)).join(' / '));
r=await ev(()=>{const st=CAD.M.stairs[0];CAD.lvOf(st.lv).db=.49;st.bau={lp:'20'};CAD.commit();return{lp:CAD.treppebau.bau(st).lp,...UN(st)}});ok(r.lp===.2,'eingetippte Stärke bleibt');
// Handlauf
r=await ev(()=>{const st=CAD.M.stairs[0],C=CAD;st.bau={};st.hl={l:true,r:true};C.commit();const G=C.STX.shape(st),H=C.STX.hand(st),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);return{n:H.length,d:H[0].d,rand:H.map(h=>{const q=h.P.find(x=>x.s===0);return d(q.p,G.at(0)[h.k])}),z0:H[0].P.find(x=>x.s===0).z-G.r,z1:H[0].P.find(x=>x.s===G.tot).z-G.n*G.r,ue:H.map(h=>[-h.P[0].s,h.P[h.P.length-1].s-G.tot]),wag:H.every(h=>h.P[0].s<0?h.P[0].z===h.P[1].z:true)}});
ok(r.n===2&&r.d===.04&&r.rand.every(x=>Math.abs(x-.07)<1e-6),'zwei Rohre Ø 4 cm, 5 cm frei zum Rand');ok(Math.abs(r.z0-.88)<1e-6&&Math.abs(r.z1-.88)<1e-6,'OK 90 cm ab Stufenvorderkante, unten und oben');
ok(r.wag&&r.ue.flat().every(x=>x<=.3+1e-9)&&r.ue.flat().some(x=>Math.abs(x-.3)<1e-9),'waagrecht bis 30 cm über An- und Austritt '+JSON.stringify(r.ue));
r=await ev(()=>{const st=CAD.M.stairs[0],b={a:[],ids:[]};CAD.STX.hand3(b,st,0);const a=b.a;let V=0;for(let i=0;i<a.length;i+=9){const [x,y,z,u,v,w,q,s,t]=a.slice(i,i+9);V+=(x*(v*t-w*s)-y*(u*t-w*q)+z*(u*s-v*q))/6}const L=CAD.STX.hand(st).reduce((t,h)=>t+h.P.slice(1).reduce((s,q,i)=>s+Math.hypot(q.p[0]-h.P[i].p[0],q.p[1]-h.P[i].p[1],q.z-h.P[i].z),0),0);return{V,soll:L*Math.PI*.02*.02}});
ok(r.V>0&&Math.abs(r.V/r.soll-1)<.08,'3D: rundes Rohr, Flächen nach aussen ('+(r.V/r.soll).toFixed(2)+')');
r=await ev(()=>{CAD.setTool('sel');CAD.renderPlan();return document.querySelectorAll('[data-hand]').length});ok(r>=2,'Grundriss zeigt beide Handläufe');
r=await ev(()=>{CAD.detailplan.plan('t');const S=CAD.sheets().find(s=>s.dp);const h=CAD.paperSvg(S,true);CAD.renderPlan();return[(h.match(/data-dphand/g)||[]).length,/Handlauf rund Ø 4 cm/.test(h)]});ok(r[0]>=3&&r[1],'Treppenplan: Rohr in Grundriss und Schnitt, Hinweis auf dem Blatt');
r=await ev(()=>{const st=CAD.M.stairs[0];st.a=[9.65,6.5];CAD.commit();return CAD.STX.hand(st).map(h=>-h.P[0].s)});ok(r.every(x=>x<.2),'vor einer Wand hört der Handlauf auf '+r.map(x=>x.toFixed(2)));
// Ein Tritt vermasst, Anzahl Steigungen, eine Schriftgrösse für alle Detailpläne 1:20
r=await ev(()=>{const S=CAD.sheets().find(s=>s.dp),d=document.createElement('div');CAD.commit();d.innerHTML='<svg>'+CAD.paperSvg(S,true)+'</svg>';CAD.renderPlan();const G=CAD.STX.shape(CAD.M.stairs[0]),f=v=>String(Math.round(v*1000)/10);return{t:[...d.querySelectorAll('[data-dpstg]')].map(e=>e.textContent),soll:G.n+' Stg. × '+f(G.r)+' / '+f(G.g),m:[...d.querySelectorAll('[data-dptritt="S"] [data-nzm]')].map(e=>+e.dataset.nzm),r:G.r,g:G.g,gr:d.querySelectorAll('[data-dptritt="G"] [data-nzm]').length}});
ok(r.t.length===2&&r.t.every(t=>t===r.soll),'Anzahl Steigungen in Grundriss und Schnitt: '+r.t[0]);ok(r.m.length===2&&Math.abs(r.m[0]-r.g)<.001&&Math.abs(r.m[1]-r.r)<.001&&r.gr===1,'ein Tritt mit Auftritt und Steigung vermasst');
// Mehrfamilienhaus: Hinweis mit Beheben
r=await ev(()=>{const st=CAD.M.stairs[0],P=()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Handlauf auf beiden Seiten/.test(c[1])&&c[2]===st.id);CAD.M.pruef={...CAD.M.pruef,typ:'mfh'};st.hl={r:true};const a=P(),F=CAD.hgFix.find(f=>f[0].test(a[0]&&a[0][1]));if(F)F[2](a[0]);const b=P().length;return[a.length,!!F,b,CAD.M.stairs[0].hl]});
ok(r[0]===1&&r[1]&&r[2]===0&&r[3].l&&r[3].r,'Mehrfamilienhaus: Hinweis, «Beheben» setzt beide Seiten');
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
