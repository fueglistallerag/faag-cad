// Fensterbeschriftung im Grundriss (Christian 26.12.2026 «Text Fenster»): Bei gedrehtem Plan standen die Texte an Fenstern und Türen quer und
// aufeinander. Schrift folgt der Drehung (C.txtW), Zeilen stehen untereinander, der Block weicht Linien und Zahlen aus und springt beim Zoomen nicht.
const {oeffnen}=require('./hilfe.cjs');const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const C=CAD;C.setModel(C.blank());C.M.cur='EG';const W=(id,a,b)=>C.addWall('EG',a,b,'AW36'),F=(id,wall,t,w,x)=>C.M.open.push({id,wall,kind:'fenster',t,w,h:1.4,sill:.9,hinge:'l',swing:'in',...x});
 W('W1',[0,0],[10,0]);W('W2',[10,0],[10,6]);W('W3',[10,6],[2,8]);W('W4',[2,8],[0,0]);
 F('F1','W1',2.5,1.2);F('F2','W1',6.5,2,{h:2.2,sill:0,fl:2});F('F3','W2',3,1.2);F('F4','W3',4,1.6);F('F5','W4',4,1.2);
 C.M.open.push({id:'T1',wall:'W2',kind:'tuer',t:5,w:.9,h:2.1,hinge:'l',swing:'in'});C.scale=50;C.commit();__cad.setView('plan')});await p.waitForTimeout(400);
const lies=(rot,z)=>ev(([rot,z])=>{const C=CAD;C.M.planRot=rot||undefined;C.VROT=rot;C.fitPlan();C.pv.s*=z;C.renderPlan();
 const R=[];for(const g of document.querySelectorAll('#svg g[data-fb]')){const o=C.M.open.find(x=>x.id===g.dataset.fbo),I=C.infC.get(o.wall),a=C.W2S(I.a),b=C.W2S(I.b||C.pt(I,I.L,0)),v=g.transform.baseVal.consolidate(),dx=v?v.matrix.e:0,dy=v?v.matrix.f:0;
  const A=[...g.querySelectorAll('text')].map(t=>{const m=t.getAttribute('transform').match(/translate\(([-\d.]+),([-\d.]+)\) rotate\(([-\d.]+)\)/).slice(1).map(Number);return{t:t.textContent,x:m[0]+dx,y:m[1]+dy,w:m[2],nr:/:nr$/.test(t.dataset.tx||''),f:+t.getAttribute('font-size')}}),N=A.find(t=>t.nr),T=A.filter(t=>!t.nr),r=T[0].w*Math.PI/180,k=g.querySelector('circle');
  const q=T.map(t=>-(t.x-T[0].x)*Math.sin(r)+(t.y-T[0].y)*Math.cos(r)),fs=+g.getAttribute('font-size'),c=C.S2W(T[0].x,T[0].y);
  // Kreis: Nummer in der Mitte, Abstand zu jeder Zeile (entlang und quer zur Schrift)
  const lok=(x,y)=>[(x-T[0].x)*Math.cos(r)+(y-T[0].y)*Math.sin(r),-(x-T[0].x)*Math.sin(r)+(y-T[0].y)*Math.cos(r)],kr=k&&+k.getAttribute('r'),kp=k&&lok(+k.getAttribute('cx')+dx,+k.getAttribute('cy')+dy),np=N&&lok(N.x,N.y);
  const frei=k&&Math.min(...T.map(t=>{const p=lok(t.x,t.y),h=t.t.length*t.f*.26;return Math.hypot(Math.max(0,Math.abs(kp[0]-p[0])-h),Math.max(0,Math.abs(kp[1]-p[1])-t.f*.5))-kr})),mitte=k&&N&&Math.abs(np[0]-kp[0])<.3&&np[1]-kp[1]>0&&np[1]-kp[1]<N.f*.5&&N.w===T[0].w;
  R.push({id:o.id,nr:N&&N.t,frei,mitte:!!mitte,w:((Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI-T[0].w)%180+180)%180,ab:Math.min(...q.slice(1).map((v,i)=>v-q[i]))/fs,t:T.map(t=>t.t).join(' | '),w0:T[0].w,ort:c.map(v=>+v.toFixed(2))})}
 const d=document.querySelector('#svg [data-tx="o:T1:w"]').closest('g[transform]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)[1],I=C.infC.get('W2'),a=C.W2S(I.a),b=C.W2S(C.pt(I,I.L,0));
 return{R,tuer:((Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI-d)%180+180)%180}},[rot,z]);
const gerade=v=>Math.min(v,180-v)<.2;let r;
for(const rot of [0,90,37,180,-120]){r=await lies(rot,1.5);ok(r.R.length===5&&r.R.every(f=>gerade(f.w)),`Plan ${rot}°: Schrift parallel zur Wand `+r.R.map(f=>f.w0).join(' '));
 ok(r.R.every(f=>f.ab>.85),`Plan ${rot}°: Zeilen untereinander, von oben nach unten gelesen `+JSON.stringify(r.R.map(f=>[f.id,+f.ab.toFixed(2),f.t])));ok(r.R.every(f=>f.mitte&&f.frei>0),`Plan ${rot}°: Nummer im Kreis, Kreis berührt keinen Text `+r.R.map(f=>f.id+' '+(+f.frei).toFixed(1)).join(', '));ok(gerade(r.tuer),`Plan ${rot}°: Türmass dreht mit`);ok(r.R.every(f=>f.w0>-90.01&&f.w0<=90.01),`Plan ${rot}°: nie auf dem Kopf`)}
r=await lies(0,1.5);ok(r.R.every(f=>/^\d+$/.test(f.nr)&&/^[^|]*tlg[^|]*( \| [^|]+)? \| UK\.F\.ST\. \S+ \| UK\.R\.ST\. \S+ \| OK\.(R\.BR|F\.SW)\. \S+$/.test(f.t)),'Nummer im Kreis, Typ, darunter die Koten in der Reihenfolge der Werkpläne');
// schmale Öffnung: Text breiter als das Licht, der Block rückt neben die Masshilfslinien und bleibt vor der ersten Masskette
await ev(()=>{const C=CAD;C.M.open.find(o=>o.id==='F3').w=.6;C.commit()});for(const rot of [0,90,180]){const f=(await lies(rot,1.5)).R.find(f=>f.id==='F3');ok(f.mitte&&f.frei>0&&f.ab>.85&&f.ort[0]<10.95&&Math.abs(f.ort[1]-3)>.3,`Plan ${rot}°: schmales Fenster, Text neben der Öffnung `+f.ort)}
await ev(()=>{CAD.M.open.find(o=>o.id==='F3').w=1.2;CAD.commit()});
for(const rot of [0,90]){const a=await lies(rot,1.5),b=await lies(rot,3.2);ok(a.R.every((f,i)=>Math.hypot(f.ort[0]-b.R[i].ort[0],f.ort[1]-b.R[i].ort[1])<.03),`Plan ${rot}°: beim Zoomen gleicher Ort`)}
// Bodenplatten: Fugen folgen der Drehung und enden vor dem Text
for(const rot of [0,30]){const g=await ev(rot=>{const C=CAD;__cad.setView('plan');C.M.planRot=rot||undefined;C.VROT=rot;C.fitPlan();C.pv.s*=1.5;C.renderPlan();const f=document.querySelector('#svg g[data-fb]'),b=f.getBBox(),v=f.transform.baseVal.consolidate(),c=[b.x+b.width/2+(v?v.matrix.e:0),b.y+b.height/2+(v?v.matrix.f:0)],w=C.S2W(...c),P=(x,y)=>C.W2S([w[0]+x,w[1]+y]),S=[P(-3,.02),P(3,.02)],e=document.createElementNS('http://www.w3.org/2000/svg','path');
  const roh='M'+S[0].map(z=>z.toFixed(1)).join(' ')+'L'+S[1].map(z=>z.toFixed(1)).join(' ');e.setAttribute('data-platten','1');e.setAttribute('d',roh);C.svg.appendChild(e);const n=C.stempelluecke.fugen(),d=e.getAttribute('d');C.stempelluecke.fugen();const r={n,teile:d.split('M').length-1,gleich:e.getAttribute('d')===d};e.remove();return r},rot);ok(g.n>=1&&g.teile>=2&&g.gleich,`Plan ${rot}°: Fuge vor dem Text unterbrochen `+JSON.stringify(g))}
// Planblatt und PDF: gleicher Block, Planblatt steht immer gerade
const n=await ev(()=>{const C=CAD,S=C.newSheet('A1');S.vps=[{id:'v1',v:'l:EG',sc:50,x:250,y:250}];return(C.paperSvg(S,true).match(/data-fbo=/g)||[]).length});ok(n===5,'Planblatt mit allen Fenstern');
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log(e.message);console.log('errs',JSON.stringify([e.message]));process.exit(1)});
