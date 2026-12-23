// Planblatt (Christian 17.12.2026): ein Knopf «Planblatt» mit FAAG-Plankopf, Faltmarken, Fangen beim Ziehen von Ansichten
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);

// 1. Blattansicht der aktuellen Ansicht (PDF/Druck) mit FAAG-Plankopf, alter Plankopf weg
await ev(()=>{CAD.setBlatt(true)});await p.waitForTimeout(400);
let r=await ev(()=>{const k=document.querySelector('#svg [data-id="PK"]');return{faag:!!document.querySelector('#svg .sheet [data-pk3logo]')&&!!document.querySelector('#svg .sheet [data-pk3]'),
 alt:!!document.querySelector('#svg [data-tx="pk::buero"]')||!!(k&&k.querySelector('rect[width="'+CAD.T(180)+'"]')),txt:k?k.textContent:'',rahmen:!!document.querySelector('#svg .sheet [data-pk3rahmen]')}});
ok(r.faag&&r.rahmen,'Blattansicht: FAAG-Plankopf (Logo) und Rahmen');ok(!r.alt,'alter generischer Plankopf weg');ok(/Grundriss Erdgeschoss/.test(r.txt),'Planname automatisch');
r=await ev(()=>{const m=CAD.sheetMarkup()||'',f=CAD.SHEET.fmt,e=CAD.planblattFang.falzPos(f[1],f[2],f[0]);return{f:f[0],n:(m.match(/data-falz="v"/g)||[]).length,soll:e.xs.length*2,logo:/data-pk3logo/.test(m)}});
ok(r.logo&&r.n>0&&r.n===r.soll,'PDF/SVG der Ansicht: FAAG-Plankopf und Faltmarken '+JSON.stringify(r));
await ev(()=>{CAD.setBlatt(false)});await p.waitForTimeout(300);

// 2. Ein Knopf «Planblatt»
r=await ev(()=>({liste:[...document.querySelectorAll('#pbtree [data-pb="p+:"]')].filter(b=>b.getBoundingClientRect().height>0).map(b=>b.textContent.trim()),rb:[...document.querySelectorAll('#rb .rbb')].map(b=>b.textContent.replace(/\u00ad/g,'').trim()).filter(t=>/blatt/i.test(t))}));
ok(r.liste.length===1&&r.liste[0]==='+ Planblatt'&&!r.rb.length,'ein Knopf «+ Planblatt» links unter Pläne, keiner in den Registern '+JSON.stringify(r));
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelector('#blatt').click());await p.waitForTimeout(700);
r=await ev(()=>{const S=CAD.shCur();return{vm:CAD.viewMode,n:CAD.sheets().length,v:S&&S.vps.map(q=>q.v),faag:!!document.querySelector('#svg [data-pk3logo]'),name:S&&S.name,fmt:S&&S.fmt}});
ok(r.vm==='layout'&&r.n===1&&r.v.join()==='l:EG'&&r.faag,'Planblatt aus dem Grundriss: Blatt mit EG und FAAG-Plankopf '+JSON.stringify(r));
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('#blatt').click());await p.waitForTimeout(500);
ok(await ev(()=>CAD.sheets().length===1&&CAD.viewMode==='layout'),'nochmals aus dem EG: dasselbe Blatt geöffnet, kein zweites');
await p.evaluate(()=>document.querySelector('#blatt').click());/* mod:aufr */await p.waitForTimeout(400);
ok(await ev(()=>CAD.sheets().length===2&&CAD.shCur().vps.length===0&&!!document.querySelector('#svg [data-pk3logo]')),'im Planblatt: neues leeres Blatt mit FAAG-Plankopf');
await ev(()=>{const L=CAD.sheets();CAD.M.sheets=[L[0]];CAD.M.curSheet=L[0].id;CAD.commit();CAD.pbUI()});await p.waitForTimeout(300);

// 3. Faltmarken je Format
const ERW={A3:{x:[210],y:[]},A2:{x:[384,174],y:[123]},A1:{x:[631,421,211],y:[297]},A0:{x:[979,769,559,349,139],y:[544,247]},A4:{x:[],y:[]}};
for(const f of ['A4','A3','A2','A1','A0']){
 r=await ev(f=>{const S=CAD.shCur();S.fmt=f;S.hoch=false;const [W,H]=CAD.shDim(S);const b=document.createElement('div');b.style.cssText='position:absolute;left:-30000px';document.body.appendChild(b);
  b.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${CAD.paperSvg(S,true)}</svg>`;const L=[...b.querySelectorAll('[data-falz]')].map(l=>({t:l.dataset.falz,x1:+l.getAttribute('x1'),y1:+l.getAttribute('y1'),x2:+l.getAttribute('x2'),y2:+l.getAttribute('y2'),sw:+l.getAttribute('stroke-width')}));b.remove();return{W,H,L}},f);
 const v=r.L.filter(l=>l.t==='v'),h=r.L.filter(l=>l.t==='h'),E=ERW[f];
 const xs=[...new Set(v.map(l=>l.x1))].sort((a,b)=>b-a),ys=[...new Set(h.map(l=>l.y1))].sort((a,b)=>b-a);
 const lage=v.every(l=>l.x1===l.x2&&Math.abs(l.y2-l.y1)===5&&(l.y1===0||l.y2===r.H))&&h.every(l=>l.y1===l.y2&&Math.abs(l.x2-l.x1)===5&&(l.x1===0||l.x2===r.W))&&r.L.every(l=>l.sw<=.2);
 ok(v.length===E.x.length*2&&h.length===E.y.length*2&&JSON.stringify(xs)===JSON.stringify(E.x)&&JSON.stringify(ys)===JSON.stringify(E.y)&&lage,`${f}: Faltmarken ${v.length} senkrecht bei x=${xs}, ${h.length} waagrecht bei y=${ys} (5 mm, dünn, am Rand)`);}
await ev(()=>{const S=CAD.shCur();S.fmt='A1';CAD.LPV.fit=false;CAD.commit()});await p.waitForTimeout(400);
ok(await ev(()=>document.querySelectorAll('#svg [data-falz="v"]').length===6&&document.querySelectorAll('#svg [data-falz="h"]').length===2),'Faltmarken auch am Bildschirm');
await p.screenshot({path:'/tmp/pb-falz.png'});

// 4. Zweite Ansicht ziehen: rastet an der ersten ein (gleiche Höhe/Achse), mit Alt frei
await p.selectOption('#lvadd','l:OG');await p.click('[data-la="vadd"]');await p.waitForTimeout(500);
const st=()=>ev(()=>{const S=CAD.shCur(),F=CAD.planblattFang,[A,B]=S.vps,a=F.info(A),b=F.info(B);const o=(vp,i)=>({X0:vp.x-i.dx-i.m.cx*i.k,Y0:vp.y-i.dy+i.m.cy*i.k});
 const r=document.getElementById('svg').getBoundingClientRect();return{A:o(A,a),B:o(B,b),bx:B.x,by:B.y,s:CAD.LPV.s,ox:CAD.LPV.ox+r.left,oy:CAD.LPV.oy+r.top,h:b.r.h,w:b.r.w}});
const zieh=async(dxmm,dymm,alt,pruef)=>{const s=await st();const x0=s.ox+s.bx*s.s,y0=s.oy+(s.by-s.h/2+8)*s.s;await p.mouse.move(x0,y0);if(alt)await p.keyboard.down('Alt');await p.mouse.down();
 for(let i=1;i<=8;i++){await p.mouse.move(x0+dxmm*s.s*i/8,y0+dymm*s.s*i/8);await p.waitForTimeout(30)}let g=null;if(pruef)g=await pruef();await p.mouse.up();if(alt)await p.keyboard.up('Alt');await p.waitForTimeout(300);return g};
let s=await st();ok(s.A&&s.B&&Math.abs(s.A.Y0-s.B.Y0)>3,'OG liegt neben dem EG, noch nicht ausgerichtet ('+(s.B.Y0-s.A.Y0).toFixed(1)+' mm)');
// so ziehen, dass das OG 1.4 mm neben der Höhe des EG landet → rastet auf gleiche Höhe (Wandkanten in einer Linie)
let g=await zieh(0,s.A.Y0-s.B.Y0+1.4,false,()=>ev(()=>({n:document.querySelectorAll('#svg [data-fangl] [data-fang="modell"]').length})));
s=await st();ok(Math.abs(s.A.Y0-s.B.Y0)<.01,'OG rastet auf die Höhe des EG ein (gleiche Modellkoordinate, Abweichung '+(s.B.Y0-s.A.Y0).toFixed(3)+' mm)');
ok(g&&g.n>=1,'Fanglinie während des Ziehens sichtbar');
ok(await ev(()=>!document.querySelector('#svg [data-fangl]')),'Fanglinie nach dem Loslassen weg');
// in x: unter das EG auf die gleiche Achse (1.3 mm daneben)
s=await st();g=await zieh(s.A.X0-s.B.X0+1.3,0,false);s=await st();
ok(Math.abs(s.A.X0-s.B.X0)<.01,'OG rastet auf die gleiche Achse (x) wie das EG ein');
// mit Alt: frei
s=await st();await zieh(0,6,false);s=await st();const d0=s.B.Y0-s.A.Y0;
g=await zieh(0,-d0+1.4,true);s=await st();
ok(Math.abs((s.B.Y0-s.A.Y0)-1.4)<.6,'mit Alt kein Einrasten (bleibt '+(s.B.Y0-s.A.Y0).toFixed(2)+' mm daneben)');
ok(await ev(()=>{const v=CAD.shCur().vps[1];return Math.abs(v.y/5-Math.round(v.y/5))>1e-6||Math.abs(v.x/5-Math.round(v.x/5))>1e-6}),'kein starres 5-mm-Raster mehr');
// aus der Liste aufs Blatt fallen lassen: rastet ebenfalls ein
{const z=await ev(()=>{const S=CAD.shCur(),F=CAD.planblattFang,[A,B]=S.vps,a=F.info(A),b=F.info(B);const r=document.getElementById('svg').getBoundingClientRect();
  const Y0=A.y-a.dy+a.m.cy*a.k,x=A.x+340,y=Y0+b.dy-b.m.cy*b.k+1.2;return{px:CAD.LPV.ox+x*CAD.LPV.s,py:CAD.LPV.oy+y*CAD.LPV.s,top:r.top,left:r.left}});
 await p.dragAndDrop('#pbtree [data-pb="l:OG"]','#svg',{targetPosition:{x:z.px,y:z.py}});await p.waitForTimeout(500);
 const d=await ev(()=>{const S=CAD.shCur(),F=CAD.planblattFang,C3=S.vps[S.vps.length-1],c=F.info(C3),Y=vp=>{const i=F.info(vp);return vp.y-i.dy+i.m.cy*i.k};return{n:S.vps.length,d:Math.min(...S.vps.slice(0,-1).map(v=>Math.abs(Y(C3)-Y(v))))}});
 ok(d.n===3&&d.d<.01,'aus der Liste fallen gelassen: rastet auf die Höhe der anderen Grundrisse ein '+JSON.stringify(d))}
await p.screenshot({path:'/tmp/pb-fang.png'});
ok(await ev(()=>CAD.undoS.length>0),'Verschieben ist rückgängig machbar');
console.log(fehler.length?'FEHLER '+fehler.length:'alles ok');
console.log('errs',errs);await zu()})();
