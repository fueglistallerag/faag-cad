// mod:vorwandstd – Vorwand steht beim Setzen von selbst dahinter, lässt sich weglassen, Hinweis mit «Beheben» in bestehenden Bädern (Christian 24.12.2026)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)process.exitCode=1};
const S=w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const klick=async(w,o)=>{const q=await S(w);await p.mouse.move(q[0],q[1]);await p.mouse.click(q[0],q[1],o);await p.waitForTimeout(250)};
const menu=async re=>{const b=await p.evaluate(src=>{const re=new RegExp(src);const b=[...document.querySelectorAll('#kxMenu button,#kxMenu [data-kx]')].find(x=>re.test(x.textContent));if(!b)return null;const r=b.getBoundingClientRect();return[r.left+10,r.top+r.height/2]},re.source);if(!b)return false;await p.mouse.click(b[0],b[1]);await p.waitForTimeout(300);return true};
// erfundenes Bad 3.00 × 2.40 (innen), Tür in der Wand unten
const bau=(L=3,T=2.4)=>p.evaluate(([L,T])=>{const C=CAD;C.select(null);C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id,P=[[0,0],[L,0],[L,T],[0,T]];
 for(let i=0;i<4;i++){C.addWall(lv,P[i],P[(i+1)%4],'IW15');C.commit()}C.scale=50;C.pv.cx=L/2;C.pv.cy=T/2;C.pv.s=170;C.renderPlan();
 const r=C.M.rooms[0];const xs=r.poly.map(q=>q[0]),ys=r.poly.map(q=>q[1]);return{x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}},[L,T]);
const setz=async(s,w)=>{await p.evaluate(s=>{CAD.setTool('symbol');CAD.SYMB.st.sym=s;CAD.SYMB.st.rot=0},s);await klick(w);await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(150)};
const st=()=>p.evaluate(()=>{const C=CAD;return{vw:C.M.walls.filter(w=>w.vw).map(w=>({id:w.id,L:C.info(w).L,d:w.vw.d,type:w.type})),sy:C.M.symb.map(s=>({s:s.s,p:s.p,vw:s.vw||null,ovw:s.ovw||0,rot:s.rot})),A:Math.abs(C.polyArea(C.M.rooms[0].poly)),hin:(C.checks(),C.CHK||[]).filter(c=>/ohne Vorwand/.test(c[1])).map(c=>c[1]),say:(document.querySelector('#ans .txt')||{}).textContent||''}});
let R=await bau();
// 1. WC setzen → Vorwand dahinter
await setz('wc',[1.2,R.y0+.3]);let a=await st();
chk(a.sy.length===1&&a.vw.length===1&&a.vw[0].type==='VW150'&&a.sy[0].vw===a.vw[0].id,'WC gesetzt: Vorwand 15 cm steht dahinter '+JSON.stringify([a.sy,a.vw]));
chk(/Ohne Vorwand/.test(a.say),'Meldung nennt das Weglassen: '+a.say);
// 2. Lavabo daneben → dieselbe Vorwand, verlängert
await setz('lavabo',[2.2,R.y0+.3]);let b=await st();
chk(b.vw.length===1&&b.vw[0].id===a.vw[0].id&&b.vw[0].L>a.vw[0].L+.3&&b.sy.every(s=>s.vw===a.vw[0].id),'Lavabo verlängert dieselbe Vorwand ('+a.vw[0].L.toFixed(2)+' → '+b.vw[0].L.toFixed(2)+')');
chk(Math.abs(b.vw[0].L-(R.x1-R.x0))<.02,'zwei Apparate: Vorwand über die ganze Wand ('+b.vw[0].L.toFixed(2)+')');
{const l=await p.evaluate(()=>{const C=CAD,v=C.M.walls.find(w=>w.vw),I=C.info(v),y=d=>C.W2S(C.pt(I,I.L/2,d))[1],Y=I.d.map(y),lo=Math.min(...Y)+1,hi=Math.max(...Y)-1;return{f:C.lw(.18),in:[...document.querySelectorAll('#plan line')].map(q=>['x1','y1','x2','y2'].map(k=>+q.getAttribute(k))).filter(q=>Math.abs(q[1]-q[3])<.5&&Math.abs(q[2]-q[0])>250&&q[1]>lo&&q[1]<hi).length,d:[...document.querySelectorAll('#plan line')].filter(q=>Math.abs(+q.getAttribute('y1')-+q.getAttribute('y2'))<.5&&Y.some(v=>Math.abs(v-q.getAttribute('y1'))<.3)&&Math.abs(q.getAttribute('x2')-q.getAttribute('x1'))>250).map(q=>[+q.getAttribute('stroke-width'),!!q.closest('[clip-path]')])}});
 chk(l.in===0&&l.d.some(q=>Math.abs(q[0]/(q[1]?2:1)-l.f)<.02),'1:50: Vorwand mit feinem Umriss, ohne Plattenschichten '+JSON.stringify(l))}
chk(b.sy[0].p[0]===a.sy[0].p[0]&&b.sy[0].p[1]===a.sy[0].p[1],'das WC bleibt, wo es war');
const front=await p.evaluate(()=>CAD.M.symb.map(s=>Math.min(...CAD.SYMB.geoS(s).box.map(c=>c[1]))));
chk(Math.abs(front[1]-R.y0-.15)<.006,'Lavabo steht vor der Vorwand ('+(front[1]-R.y0).toFixed(3)+')');
chk(b.hin.length===0,'kein Hinweis');await p.screenshot({path:'/tmp/cadtest-230a.png'});
// 3. ein Rückgängig-Schritt nimmt Lavabo und Verlängerung zurück
await p.keyboard.press('Control+z');await p.waitForTimeout(300);let c=await st();chk(c.sy.length===1&&Math.abs(c.vw[0].L-a.vw[0].L)<1e-6,'Ctrl+Z: Lavabo weg, Vorwand wie vorher');
await p.keyboard.press('Control+y');await p.waitForTimeout(300);
// 4. Rechtsklick auf das WC › Ohne Vorwand; weitere Apparate an der Wand ebenso
{const w=(await st()).sy[0].p;await klick(w,{button:'right'});chk(await menu(/^\s*Ohne Vorwand/),'Rechtsklick auf das WC › «Ohne Vorwand»')}
c=await st();chk(c.vw.length===0&&c.sy.every(s=>s.ovw&&!s.vw)&&c.hin.length===0,'Vorwand weg, Verzicht gemerkt, kein Hinweis '+JSON.stringify([c.sy,c.hin]));
const back=await p.evaluate(()=>CAD.M.symb.map(s=>Math.min(...CAD.SYMB.geoS(s).box.map(c=>c[1]))));chk(back.every(y=>Math.abs(y-R.y0)<.006),'Apparate wieder an der Wand '+back.map(y=>(y-R.y0).toFixed(3)));
await p.evaluate(()=>{CAD.del(CAD.M.symb[1].id);CAD.commit()});await setz('lavabo',[2.2,R.y0+.3]);c=await st();chk(c.vw.length===0&&c.sy[1].ovw===1,'neues Lavabo daneben: ebenfalls ohne');
// 5. Vorwand löschen = bewusst ohne
{const w=(await st()).sy[0].p;await klick(w,{button:'right'});chk(await menu(/Vorwand anstellen \(15/),'Rechtsklick › «Vorwand anstellen»')}
c=await st();chk(c.vw.length===1&&c.sy[0].vw,'wieder angestellt');
await p.evaluate(()=>{const v=CAD.M.walls.find(w=>w.vw);CAD.del(v.id);CAD.commit()});c=await st();chk(c.vw.length===0&&c.sy[0].ovw===1&&!c.sy[0].vw&&c.hin.length===0,'Vorwand gelöscht: WC zurück an der Wand, bleibt ohne');
// 6. bestehendes Bad: nur Hinweis, Beheben stellt sie an
R=await bau();await p.evaluate(()=>{const C=CAD,lv=C.M.levels[0].id,add=(s,q)=>{const l=C.SYMB.symPlace(q,{s,rot:0});C.M.symb.push({id:C.nid('ZS'),lv,s,p:l.p,rot:l.rot})};add('wc',[1.2,.2]);add('lavabo',[2.1,.2]);C.commit()});
c=await st();chk(c.vw.length===0&&c.hin.length===1&&/WC und Lavabo ohne Vorwand/.test(c.hin[0]),'bestehendes Bad unverändert, ein Hinweis: '+c.hin);
c=await p.evaluate(()=>{const C=CAD,k=(C.checks(),C.CHK||[]).find(c=>/ohne Vorwand/.test(c[1])),f=C.hgFix.filter(x=>x[0].test(k[1])),t=f[0][2](k);C.commit();return{t,n:f.map(x=>x[1])}});const d=await st();
chk(d.vw.length===1&&d.sy.every(s=>s.vw)&&!d.hin.length&&c.n.length===2,'«Beheben» '+JSON.stringify(c));
// 7. Fenster hinter dem Lavabo / enger Raum: nichts zeichnen, sagen warum
R=await bau();await p.evaluate(()=>{const C=CAD,w=C.M.walls[0];C.M.open.push({id:C.nid('F'),kind:'fenster',wall:w.id,t:1.7,w:.9,h:1.2,sill:1});C.commit()});
await setz('lavabo',[2.15,R.y0+.3]);c=await st();chk(c.sy.length===1&&!c.vw.length&&/Fenster steht im Weg/.test(c.say),'Fenster: keine Vorwand davor ('+c.say+')');
await setz('wc',[.7,R.y0+.3]);c=await st();chk(c.vw.length===1&&c.vw[0].L<1.75,'WC neben dem Fenster: Vorwand endet davor ('+(c.vw[0]&&c.vw[0].L.toFixed(2))+')');
R=await bau(3,.7);await setz('lavabo',[1.5,R.y0+.2]);c=await st();chk(!c.vw.length&&/Platz/.test(c.say),'zu eng: keine Vorwand ('+c.say+')');
// 8. Dusche in der Ecke an der Nachbarwand bleibt stehen, Vorwand endet davor
R=await bau();await p.evaluate(x0=>{const C=CAD;C.M.symb.push({id:C.nid('ZS'),lv:C.M.levels[0].id,s:'dusche',p:[x0+.45,.55],rot:270});C.commit()},R.x0);const du=(await st()).sy[0];
await setz('wc',[1.6,R.y0+.3]);c=await st();chk(c.vw.length===1&&JSON.stringify(c.sy[0].p)===JSON.stringify(du.p)&&c.sy[0].rot===du.rot,'Dusche an der Nachbarwand unverändert, Vorwand '+(c.vw[0]&&c.vw[0].L.toFixed(2))+' m');
await p.screenshot({path:'/tmp/cadtest-230b.png'});
// 8b. Apparat verschieben: Vorwand geht mit, an der Nachbarwand neu; von Hand geänderte Länge bleibt
R=await bau();await setz('wc',[1.0,R.y0+.3]);await p.evaluate(()=>CAD.setTool('sel'));
const zieh=async(a,b)=>{const A=await S(a),B=await S(b);await p.mouse.move(...A);await p.mouse.down();await p.mouse.move(...B,{steps:8});await p.mouse.up();await p.waitForTimeout(300)};
await zieh([1.0,R.y0+.45],[1.9,R.y0+.5]);c=await st();const v0=c.vw[0];const lg=await p.evaluate(()=>{const v=CAD.M.walls.find(w=>w.vw),s=CAD.M.symb[0];return{m:(v.a[0]+v.b[0])/2-s.p[0],h:Math.min(...CAD.SYMB.geoS(s).box.map(q=>q[1]))}});
chk(c.vw.length===1&&c.sy[0].p[0]>1.7&&Math.abs(lg.m)<.01&&Math.abs(lg.h-R.y0)<.01&&Math.abs(v0.L-.6)<.01,'WC der Wand entlang gezogen: Vorwand geht mit '+JSON.stringify([c.sy[0].p,lg,v0.L]));
await zieh([c.sy[0].p[0],R.y0+.5],[R.x1-.45,1.3]);c=await st();const h2=await p.evaluate(()=>CAD.M.walls.filter(w=>w.vw).map(w=>Math.abs(w.a[0]-w.b[0])<1e-6));
chk(c.vw.length===1&&h2[0]===true&&c.sy[0].vw===c.vw[0].id,'an die Nachbarwand gezogen: dort eine Vorwand, die alte ist weg '+JSON.stringify([c.sy[0],c.vw,h2]));
await p.screenshot({path:'/tmp/cadtest-230c.png'});
await p.evaluate(()=>{const v=CAD.M.walls.find(w=>w.vw);const k=v.a[1]<v.b[1]?'a':'b';v[k]=[v[k][0],v[k][1]-.4];CAD.commit()});const lh=(await st()).vw[0].L;
await zieh([c.sy[0].p[0],c.sy[0].p[1]],[c.sy[0].p[0],c.sy[0].p[1]-.2]);c=await st();chk(c.vw.length===1&&c.vw[0].L>=lh-1e-6,'von Hand verlängerte Vorwand bleibt '+lh.toFixed(2)+' → '+c.vw[0].L.toFixed(2));
// 9. Geschoss kopieren: Apparate hängen an der kopierten Vorwand
c=await p.evaluate(()=>{const C=CAD;C.bedienung.geschossNeu(1,true);const M=C.M,lv=M.cur,s=M.symb.find(x=>x.lv===lv&&x.vw),v=s&&M.walls.find(w=>w.id===s.vw),h=v&&M.walls.find(w=>w.id===v.vw.h);return{lv,v:v&&v.lv,h:h&&h.lv}});chk(c.v===c.lv&&c.h===c.lv,'Geschosskopie: eigene Vorwand '+JSON.stringify(c));
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('FEHLER',e.stack);process.exit(1)});
