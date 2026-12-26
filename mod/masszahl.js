// mod:masszahl – Masszahlen immer sichtbar (Christian 23.12.2026: «Vermassungszahlen müssen immer sichtbar sein und sollen
// verschoben werden, wenn sie über Linien liegen und verdeckt werden»).
//  · Läuft als letzte Nachbearbeitung im Grundriss: für alle Zahlen der Aussenketten, Innenmasse und gesetzten Ketten.
//  · Liegt eine Linie oder ein Text auf der Zahl, rutscht sie der Masslinie entlang an die nächste freie Stelle in ihrem Feld.
//    Breite und Höhe einer Öffnung rutschen gemeinsam. Hilft das nicht, wechselt sie die Seite der Linie (nie in Ketten mit Öffnungshöhen).
//  · Bleibt kein freier Platz, unterbricht ein weisser Hof die Linie unter der Zahl.
//  · Schnitt und Fassade: Kotenspalte rückt von Fassade und Masslinie weg, sonst weisser Hof.
//  · Fensterkoten, Kamin, First und Dachfenster bleiben an ihrem Bauteil und bekommen auf einer Linie den weissen Hof.
//  · Raumstempel: mod/ug6.js stempelFrei, mit denselben Hindernissen.
//  · Prüfmarken am Bildschirm rücken neben die Zahl.
//  · Nur die Darstellung ändert, das Mass nie.
const C=window.CAD,H=C.HOOKS;
let RAND=2,ZELLE=48;// Luft um die Zahl und Rasterzelle der Suche (Bildpunkte); die Zelle wächst mit der Schrift, damit die Suche beim Hineinzoomen gleich schnell bleibt
const zahl=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
const TEXTE='[data-autodim] text[data-mz],[data-innen] text[data-mz],[data-id] text[data-mz]';

/* ---------- Hindernisse: alle sichtbaren Linien und Texte als Strecken ---------- */
const sichtbar=c=>c&&c!=='none'&&c!=='transparent'&&!/^rgba\([^)]*,\s*0?\.?0*\)$/.test(c);
function geerbt(e,k){for(let x=e;x&&x.getAttribute&&x.tagName!=='svg';x=x.parentNode){const v=x.getAttribute(k);if(v!=null&&v!=='inherit')return v}return null}
function punkte(s){const z=(s||'').match(/-?\d*\.?\d+(?:e-?\d+)?/gi)||[],P=[];for(let i=0;i+1<z.length;i+=2)P.push([+z[i],+z[i+1]]);return P}
// Umriss eines Elements als Streckenzüge in seinen eigenen Koordinaten
function zuege(e){switch(e.tagName){
 case'line':return[[[zahl(e.getAttribute('x1')),zahl(e.getAttribute('y1'))],[zahl(e.getAttribute('x2')),zahl(e.getAttribute('y2'))]]];
 case'polyline':return[punkte(e.getAttribute('points'))];
 case'polygon':{const P=punkte(e.getAttribute('points'));return P.length?[[...P,P[0]]]:[]}
 case'rect':{const x=zahl(e.getAttribute('x')),y=zahl(e.getAttribute('y')),b=zahl(e.getAttribute('width')),h=zahl(e.getAttribute('height'));return[[[x,y],[x+b,y],[x+b,y+h],[x,y+h],[x,y]]]}
 case'circle':case'ellipse':{const x=zahl(e.getAttribute('cx')),y=zahl(e.getAttribute('cy')),a=zahl(e.getAttribute('r')||e.getAttribute('rx')),b=zahl(e.getAttribute('r')||e.getAttribute('ry')),P=[];for(let i=0;i<=16;i++){const w=i*Math.PI/8;P.push([x+a*Math.cos(w),y+b*Math.sin(w)])}return[P]}
 case'path':{const d=e.getAttribute('d')||'';
  if(!/[^MLHVZ\d\s.,e-]/.test(d)){const out=[];let P=null,c=[0,0];for(const m of d.matchAll(/([MLHVZ])([^MLHVZ]*)/g)){const z=(m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g)||[]).map(Number);
    if(m[1]==='Z'){if(P&&P.length){P.push(P[0]);c=P[0]}}else if(m[1]==='H')for(const x of z){c=[x,c[1]];P&&P.push(c)}else if(m[1]==='V')for(const y of z){c=[c[0],y];P&&P.push(c)}
    else for(let i=0;i+1<z.length;i+=2){c=[z[i],z[i+1]];if(m[1]==='M'&&!i)out.push(P=[c]);else P&&P.push(c)}}return out}
  try{const L=e.getTotalLength();if(!(L>0))return[];const n=Math.min(80,Math.max(6,Math.ceil(L/(2.5*RAND)))),P=[];for(let i=0;i<=n;i++){const q=e.getPointAtLength(L*i/n);P.push([q.x,q.y])}return[P]}catch(x){return[]}}}
 return[]}
function kappen(a,b,x0,y0,x1,y1){let t0=0,t1=1;const d=[b[0]-a[0],b[1]-a[1]];for(const [i,lo,hi] of [[0,x0,x1],[1,y0,y1]]){if(Math.abs(d[i])<1e-9){if(a[i]<lo||a[i]>hi)return null;continue}let u=(lo-a[i])/d[i],v=(hi-a[i])/d[i];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>=t1)return null}return[[a[0]+d[0]*t0,a[1]+d[1]*t0],[a[0]+d[0]*t1,a[1]+d[1]*t1]]}
function hindernisse(svg,eigene,nurText){let fs=0;for(const t of eigene)if(t.tagName==='text')fs=Math.max(fs,zahl(t.getAttribute('font-size')));const K1=svg===C.svg&&C.viewMode==='plan'&&C.ruhelage?C.ruhelage.k():1;/* im Grundriss wachsen die festen Abstände mit dem Zoom (mod/ruhelage.js) */const MESS=K1!==1?'[data-edl],[data-ed]':'';/* blaue Hilfsmasse des angewählten Bauteils zählen nicht */RAND=2*K1;ZELLE=Math.max(48*K1,fs*5);
 const G=new Map(),EX=K1!==1&&C.extents&&C.extents(C.M.cur),EP=EX?[[EX[0],EX[1]],[EX[2],EX[1]],[EX[2],EX[3]],[EX[0],EX[3]]].map(C.W2S):null,bw=svg.clientWidth||0,bh=svg.clientHeight||0,
  // was zählt: rund um das Haus, nicht der gerade sichtbare Ausschnitt
  FE=EP?[Math.min(...EP.map(q=>q[0]))-800*K1,Math.min(...EP.map(q=>q[1]))-800*K1,Math.max(...EP.map(q=>q[0]))+800*K1,Math.max(...EP.map(q=>q[1]))+800*K1]:[-2*bw,-2*bh,3*bw,3*bh],leg=(a,b,g,wem,bogen)=>{
  if(bw&&Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))>ZELLE*40){const K=kappen(a,b,...FE);if(!K)return;[a,b]=K}// weit über das Bild hinaus: nur der Teil beim Bild
  const x0=Math.floor(Math.min(a[0],b[0])/ZELLE),x1=Math.floor(Math.max(a[0],b[0])/ZELLE),y0=Math.floor(Math.min(a[1],b[1])/ZELLE),y1=Math.floor(Math.max(a[1],b[1])/ZELLE);
  if((x1-x0)>400||(y1-y0)>400)return;const o={a,b,g,wem,bogen};
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){// lange schräge Strecken nur in die Zellen, die sie wirklich berühren
   if(x1>x0&&y1>y0&&!schneidet(a,b,(x+.5)*ZELLE,(y+.5)*ZELLE,1,0,ZELLE/2,ZELLE/2))continue;const k=x+','+y;let z=G.get(k);if(!z)G.set(k,z=[]);z.push(o)}};
 // Matrix bis zum Blatt, je Gruppe einmal (geht auch für ein Blatt ausserhalb der Seite: Planansicht, PDF)
 const MX=new Map(),lage=e=>{if(!e||e===svg||!e.getAttribute)return null;if(MX.has(e))return MX.get(e);const v=lage(e.parentNode),b=e.hasAttribute('transform')&&e.transform&&e.transform.baseVal.consolidate(),m=b&&b.matrix,r=m?(v?v.multiply(m):m):v;MX.set(e,r);return r};
 const ort=(M,q)=>M?[M.a*q[0]+M.c*q[1]+M.e,M.b*q[0]+M.d*q[1]+M.f]:q;
 if(!nurText)for(const e of svg.querySelectorAll('line,polyline,polygon,rect,circle,ellipse,path')){
  if(e.closest('defs,clipPath,pattern,.hint,.grip,[data-hit],.sheet,.blmask')||MESS&&e.closest(MESS)||e.getAttribute('clip-path')||e.parentNode===svg&&e.tagName==='rect'&&!e.hasAttribute('data-id')&&zahl(e.getAttribute('width'))>=svg.clientWidth-1)continue;// Schraffuren zählen nicht
  if(eigene.has(e)||eigene.has(e.parentNode)||e.hasAttribute('data-platten')/* Belagsfugen enden vor dem Text, mod/stempelluecke.js */||!sichtbar(geerbt(e,'stroke'))||geerbt(e,'display')==='none')continue;
  const Z=zuege(e);let n=0;for(const P of Z)n+=P.length;if(n>400)continue;const M=lage(e),fein=Z.length>12?.4:1,rund=e.tagName==='path'&&/[ACQSTacqst]/.test(e.getAttribute('d')||'');// Plattenraster: weniger wichtig als eine Bauteillinie
  for(const P of Z)for(let i=1;i<P.length;i++){const a=ort(M,P[i-1]),b=ort(M,P[i]);if(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])>.3*K1)leg(a,b,fein,null,rund)}}
 // Texte: Mittellinien ihres Kastens, schwerer als Linien
 for(const t of svg.querySelectorAll('text')){if(eigene.has(t)||eigene.has(t.parentNode)||t.closest('defs,.hint,.sheet,.blmask')||MESS&&t.closest(MESS)||!t.textContent.trim())continue;const b=kasten(t);if(!b)continue;const M=lage(t);
  for(const k of [.25,.5,.75])leg(ort(M,[b.x,b.y+b.height*k]),ort(M,[b.x+b.width,b.y+b.height*k]),2,t)}
 return{G,leg,lage,ort}}
function kasten(t){let b=null;try{b=t.getBBox()}catch(x){}if(b&&b.width)return b;const f=zahl(geerbt(t,'font-size')),w=t.textContent.length*f*.54,x=zahl(t.getAttribute('x')),a=geerbt(t,'text-anchor');return f?{x:x-(a==='middle'?w/2:a==='end'?w:0),y:zahl(t.getAttribute('y'))-f*.8,width:w,height:f}:null}
// Strecke a–b schneidet das gedrehte Rechteck (Mitte cx/cy, Richtung ux/uy, halbe Länge hl, halbe Höhe hh)
function schneidet(a,b,cx,cy,ux,uy,hl,hh){const p=(a[0]-cx)*ux+(a[1]-cy)*uy,q=-(a[0]-cx)*uy+(a[1]-cy)*ux,r=(b[0]-cx)*ux+(b[1]-cy)*uy,s=-(b[0]-cx)*uy+(b[1]-cy)*ux;
 let t0=0,t1=1;for(const [d,o,h] of [[r-p,p,hl],[s-q,q,hh]]){if(Math.abs(d)<1e-9){if(Math.abs(o)>=h)return false;continue}let u=(-h-o)/d,v=(h-o)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>=t1)return false}return true}

/* ---------- Zahlen setzen ---------- */
function lesen(t){const m=(t.getAttribute('transform')||'').match(/translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)\s*rotate\(([-\d.e]+)\)/);if(!m)return null;
 const w=+m[3]*Math.PI/180,fs=zahl(t.getAttribute('font-size'))||7,txt=t.firstChild&&t.firstChild.nodeType===3?t.firstChild.data:'',sup=t.querySelector('tspan')?1:0;
 let b=(txt.length*.556-(txt.match(/[.,]/g)||[]).length*.278+sup*.39)*fs;return{t,x:+m[1],y:+m[2],g:m[3],ux:Math.cos(w),uy:Math.sin(w),fs,b,dy:zahl(t.getAttribute('y')),mz:zahl(t.getAttribute('data-mz'))}}
const mitte=(z,s,dy)=>{const v=dy-z.fs*.36;return[z.x+z.ux*s-z.uy*v,z.y+z.uy*s+z.ux*v]};
function treffer(R,[cx,cy],ux,uy,hl,hh,nurText,ohneText,eins){const ex=Math.abs(ux)*hl+Math.abs(uy)*hh,ey=Math.abs(uy)*hl+Math.abs(ux)*hh,seen=new Set();let k=0;
 for(let x=Math.floor((cx-ex)/ZELLE);x<=Math.floor((cx+ex)/ZELLE);x++)for(let y=Math.floor((cy-ey)/ZELLE);y<=Math.floor((cy+ey)/ZELLE);y++)for(const o of R.G.get(x+','+y)||[]){if(seen.has(o)||nurText&&!o.wem||ohneText&&o.wem)continue;seen.add(o);if(schneidet(o.a,o.b,cx,cy,ux,uy,hl,hh)){if(eins)return 1;k+=o.g}}
 return k}
// liegt ein Punkt des Bildes in einer Wand des Geschosses?
function inWand(x,y){if(C.viewMode!=='plan'||!C.M)return false;const q=C.S2W(x,y);return C.M.walls.some(w=>{if(w.lv!==C.M.cur)return false;const I=C.infC.get(w.id);if(!I)return false;const d=[q[0]-I.a[0],q[1]-I.a[1]],l=d[0]*I.u[0]+d[1]*I.u[1];return l>-I.T/2&&l<I.L+I.T/2&&Math.abs(d[0]*I.u[1]-d[1]*I.u[0])<I.T/2})}
const kosten=(R,z,s,dy)=>treffer(R,mitte(z,s,dy),z.ux,z.uy,z.b/2+RAND,z.fs*.36+RAND*.5);
// Türgrösse am Türblatt (Breite über Höhe): als Ganzes an die nächste freie Stelle rücken
function tuergroessen(R,D){const TL=[];for(const g of D){const m=(g.getAttribute('transform')||'').match(/translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)\s*rotate\(([-\d.e]+)\)/),fs=zahl(g.getAttribute('font-size'));if(!m||!fs)continue;
  const X=[...g.querySelectorAll('text')],ys=X.map(t=>zahl(t.getAttribute('y'))),o=Math.min(...ys)-fs*.75,u=Math.max(...ys)+fs*.05,hl=Math.max(1.1*fs,...X.map(t=>t.textContent.length*(zahl(t.getAttribute('font-size'))||fs)*.27))+RAND,hh=(u-o)/2+RAND*.5,w=+m[3]*Math.PI/180,ux=Math.cos(w),uy=Math.sin(w);
  const an=(s,v)=>{const q=v+(o+u)/2;return[+m[1]+ux*s-uy*q,+m[2]+uy*s+ux*q]};
  const ko=(s,v)=>treffer(R,an(s,v),ux,uy,hl,hh);let best={k:ko(0,0),s:0,v:0};
  if(best.k>0){const C2=[];for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++)if(a||b)C2.push([a*fs*.4,b*fs*.4]);C2.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
   for(const [s,v] of C2){const k=ko(s,v)+Math.hypot(s,v)/fs*.15;if(k<best.k-1e-6){best={k,s,v}}if(best.k<Math.hypot(s,v)/fs*.15)break}}
  if(best.s||best.v)g.setAttribute('transform',`translate(${(+m[1]+ux*best.s-uy*best.v).toFixed(2)},${(+m[2]+uy*best.s+ux*best.v).toFixed(2)}) rotate(${m[3]})`);
  TL.push([tuerKey(g),{ort:C.S2W(+m[1],+m[2]),s:best.s/C.pv.s,v:best.v/C.pv.s}]);
  const c=an(best.s,best.v);for(const k of [-.8,-.4,0,.4,.8])R.leg([c[0]-ux*hl-uy*k*hh,c[1]-uy*hl+ux*k*hh],[c[0]+ux*hl-uy*k*hh,c[1]+uy*hl+ux*k*hh],2,g)}return TL}
// Fensterbeschriftung (mod/detail50.js fbsBlock): als Ganzes an die nächste freie Stelle vor der Öffnung. Seitlich bleibt sie im Licht der Öffnung,
// nach aussen 3 mm; nur wenn dort eine Linie durch den Text liefe, weiter (höchstens 17 mm). Die Masszahlen der Ketten zählen als Hindernis.
const fbSetzen=(g,x,y)=>x||y?g.setAttribute('transform',`translate(${x.toFixed(2)},${y.toFixed(2)})`):g.removeAttribute('transform');
function fbLesen(g){const X=[...g.querySelectorAll('text')].map(lesen).filter(Boolean),d=(g.getAttribute('data-fb')||'').split(',').map(Number);if(!X.length||d.length!==3)return null;
 const z=X[0],G=zahl(g.getAttribute('font-size')),B=[],quer=(x,y)=>[(x-z.x)*z.ux+(y-z.y)*z.uy,-(x-z.x)*z.uy+(y-z.y)*z.ux];// Kasten um alle Zeilen und den Nummernkreis, entlang und quer zur Schrift
 for(const t of X){if(/:nr$/.test(t.t.getAttribute('data-tx')||''))continue;/* steht im Kreis */const f=zahl(t.t.getAttribute('font-size'))||G,h=t.t.textContent.length*f*.26,[p,q]=quer(t.x,t.y);B.push([p-h,p+h,q-f*.65,q+f*.5])}/* «middle» meint die halbe x-Höhe, Grossbuchstaben ragen weiter hinauf */
 for(const k of g.querySelectorAll('circle')){const r=zahl(k.getAttribute('r')),[p,q]=quer(zahl(k.getAttribute('cx')),zahl(k.getAttribute('cy')));B.push([p-r,p+r,q-r,q+r])}
 const l=Math.min(...B.map(b=>b[0])),r=Math.max(...B.map(b=>b[1])),o=Math.min(...B.map(b=>b[2])),u=Math.max(...B.map(b=>b[3])),p=(l+r)/2,q=(o+u)/2;
 return{x:z.x,y:z.y,ux:z.ux,uy:z.uy,fs:G,hl:(r-l)/2,hh:(u-o)/2,m:[z.x+z.ux*p-z.uy*q,z.y+z.uy*p+z.ux*q],aus:d,key:'f:'+g.getAttribute('data-fbo')}}
function fensterbloecke(R,E,T){const FL=[],MZ=T.map(lesen).filter(Boolean).map(z=>({m:mitte(z,0,z.dy),r:z.b/2+z.fs*.4}));
 for(const g of E){const f=fbLesen(g);if(!f)continue;const an=(s,v)=>[f.m[0]+f.ux*s+f.aus[0]*v,f.m[1]+f.uy*s+f.aus[1]*v],nah=MZ.filter(z=>Math.hypot(z.m[0]-f.m[0],z.m[1]-f.m[1])<f.hl*2+f.hh*2+f.aus[2]+f.fs*9),
   ko=(s,v)=>{const c=an(s,v);return treffer(R,c,f.ux,f.uy,f.hl+RAND*.5,f.hh+RAND*.75)+2*nah.filter(z=>{const p=[z.m[0]-c[0],z.m[1]-c[1]];return Math.abs(p[0]*f.ux+p[1]*f.uy)<f.hl+z.r&&Math.abs(-p[0]*f.uy+p[1]*f.ux)<f.hh+f.fs*.5}).length};
  let best={k:ko(0,0),s:0,v:0};if(best.k>0){const sm=Math.max(f.fs,f.aus[2]-f.hl),C2=[];for(let i=-8;i<=8;i++)for(let j=-2;j<=6;j++)if(i||j)C2.push([sm*i/8,j*f.fs*.25]);C2.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
   for(const [s,v] of C2){const e=Math.hypot(s,v)/f.fs*.05,k=ko(s,v)+e;if(k<best.k-1e-6)best={k,s,v};if(best.k<=e)break}
   // schmale Öffnung, Text breiter als das Licht: gleich daneben, ausserhalb der Masshilfslinien
   if(best.k>=1&&f.hl>f.aus[2])for(let j=-2;j<=6;j++)for(let i=0;i<=6;i++)for(const a of [1,-1]){const s=a*(f.aus[2]+f.hl+f.fs*(1+i*.25)),v=j*f.fs*.25,k=ko(s,v)+Math.hypot(i*.25,j*.25)*.05;if(k<best.k-1e-6)best={k,s,v}}
   // eine Masskette läuft mitten durch (Loggia): über die Kette hinaus, wenn dort Platz ist
   if(best.k>=1)for(let j=7;j<=34&&best.k>=1;j++)for(const i of [0,1,-1,2,-2]){const v=j*f.fs*.25,s=sm*i/2,k=ko(s,v)+Math.hypot(s,v)/f.fs*.02;if(k<best.k-.2)best={k,s,v}}}
  const x=f.ux*best.s+f.aus[0]*best.v,y=f.uy*best.s+f.aus[1]*best.v;fbSetzen(g,x,y);FL.push([f.key,{ort:C.S2W(f.x,f.y),x:x/C.pv.s,y:y/C.pv.s}]);
  const c=an(best.s,best.v);for(const k of [-.9,-.45,0,.45,.9])R.leg([c[0]-f.ux*f.hl-f.uy*k*f.hh,c[1]-f.uy*f.hl+f.ux*k*f.hh],[c[0]+f.ux*f.hl-f.uy*k*f.hh,c[1]+f.uy*f.hl+f.ux*k*f.hh],2,g)}return FL}
// Plätze neben dem Feld (Vielfache der Schriftgrösse: entlang, quer), nächster zuerst
const NEBEN=[];for(let v=1;v<=8;v+=.75)for(let s=0;s<=4.5;s+=.75)for(const a of s?[s,-s]:[0])NEBEN.push([a,-v],[a,v]);NEBEN.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
/* ---------- Gemerkte Lage (mod/ruhelage.js) ---------- */
// Schlüssel einer Zahl: Kette, Stelle in der Kette, Text. Türgrösse: Tür. Dazu der Ort im Modell, damit nie eine alte Lage an ein geändertes Mass kommt
function gruppen(T){const P=[];for(const t of T){const z=lesen(t);if(!z)continue;const v=P[P.length-1];if(v&&Math.abs(v[0].x-z.x)<.01&&Math.abs(v[0].y-z.y)<.01&&v[0].t.parentNode===z.t.parentNode)v.push(z);else P.push([z])}
 const n=new Map();for(const p of P){const g=p[0].t.closest('[data-iakey],[data-ak],[data-id]'),k=(g?g.getAttribute('data-iakey')||g.getAttribute('data-ak')||g.getAttribute('data-id'):'')+'|'+p.map(z=>z.t.textContent).join('/'),i=n.get(k)||0;n.set(k,i+1);p.key=k+'|'+i;p.ort=C.S2W(p[0].x,p[0].y)}return P}
const tuerKey=g=>(g.querySelector('text[data-tx$=":w"]')||g).getAttribute('data-tx');
const gleich=(a,b)=>Math.abs(a[0]-b[0])<.004&&Math.abs(a[1]-b[1])<.004;
function verbinden(p,F,R){// Linie von der Mitte des Feldes zum Rand der Zahl (im Kasten der Zahl gerechnet, sie kann schräg stehen)
 const z0=p[0],b=Math.max(...p.map(z=>z.b))/2+1,o=Math.min(...p.map(z=>z.dy))-z0.fs*.75,u=Math.max(...p.map(z=>z.dy))+z0.fs*.08,rx=z0.x0-z0.x,ry=z0.y0-z0.y,s=rx*z0.ux+ry*z0.uy,v=-rx*z0.uy+ry*z0.ux,qs=Math.max(-b,Math.min(b,s)),qv=Math.max(o,Math.min(u,v));
 if(Math.hypot(qs-s,qv-v)>z0.fs*.5){const q=[z0.x+z0.ux*qs-z0.uy*qv,z0.y+z0.uy*qs+z0.ux*qv],a=[z0.x0,z0.y0];z0.t.before(F.linie(a,{x0:q[0],x1:q[0],y0:q[1],y1:q[1]}));if(R)R.leg(a,q,1,null)}}
function versetzen(p,dx,dy,F,R){for(const z of p){z.s=0;z.ny=z.dy;z.x0=z.x;z.y0=z.y;z.x+=dx;z.y+=dy;z.t.setAttribute('transform',`translate(${z.x.toFixed(2)},${z.y.toFixed(2)}) rotate(${z.g})`);z.t.setAttribute('data-mzm',z.x0.toFixed(2)+','+z.y0.toFixed(2))}verbinden(p,F,R)}
function rutschen(p,s,seite){for(const z of p){z.s=s;z.ny=seite?andere(z):z.dy;if(s||seite){z.t.setAttribute('transform',`translate(${(z.x+z.ux*z.s).toFixed(2)},${(z.y+z.uy*z.s).toFixed(2)}) rotate(${z.g})`);z.t.setAttribute('y',z.ny.toFixed(2));z.t.setAttribute('data-mzv',s.toFixed(1))}}}
function tuerLage(g){const m=(g.getAttribute('transform')||'').match(/translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)\s*rotate\(([-\d.e]+)\)/);if(!m)return null;const w=+m[3]*Math.PI/180;return{x:+m[1],y:+m[2],g:m[3],ux:Math.cos(w),uy:Math.sin(w)}}
const tuerSetzen=(g,m,s,v)=>g.setAttribute('transform',`translate(${(m.x+m.ux*s-m.uy*v).toFixed(2)},${(m.y+m.uy*s+m.ux*v).toFixed(2)}) rotate(${m.g})`);
// gemerkte Lage setzen; false = es fehlt eine oder das Mass hat sich geändert, dann wird neu gesucht
function ruhe(svg,T,D,E){const L=C.viewMode==='plan'&&svg===C.svg&&C.ruhelage.lesen('zahlen');if(!L)return false;const F=C.fahne,P=gruppen(T);
 for(const p of P){if(F.fest(p[0].t))continue;const e=L.z.get(p.key);if(!e||!gleich(e.ort,p.ort))return false;p.e=e}
 const DL=[];for(const g of D){const m=tuerLage(g);if(!m)continue;const e=L.t.get(tuerKey(g));if(!e||!gleich(e.ort,C.S2W(m.x,m.y)))return false;DL.push([g,m,e])}
 const EL=[];for(const g of E){const f=fbLesen(g);if(!f)continue;const e=L.t.get(f.key);if(!e||!gleich(e.ort,C.S2W(f.x,f.y)))return false;EL.push([g,e])}
 for(const [g,e] of EL)fbSetzen(g,e.x*C.pv.s,e.y*C.pv.s);
 for(const [g,m,e] of DL){const s=C.pv.s;if(e.s||e.v)tuerSetzen(g,m,e.s*s,e.v*s)}
 P.forEach((p,i)=>p.forEach(z=>z.t.setAttribute('data-mzi',i)));
 for(const p of P){const e=p.e;if(!e)versetzen(p,...F.px(F.fest(p[0].t)),F);else if(e.d)versetzen(p,...F.px(e.d),F);else rutschen(p,e.s*C.pv.s,e.seite)}
 if(svg.querySelector('.hgm'))marken(svg,hindernisse(svg,new Set(),true));return true}
function ordnen(svg){const T=[...svg.querySelectorAll(TEXTE)],D=[...new Set([...svg.querySelectorAll('text[data-tx^="o:"][data-tx$=":w"]')].filter(t=>!t.hasAttribute('data-mz')).map(t=>t.parentNode))].filter(g=>g.tagName==='g'&&g.hasAttribute('transform'));const E=[...svg.querySelectorAll('g[data-fb]')];if(!T.length&&!D.length&&!E.length)return;if(C.ruhelage&&ruhe(svg,T,D,E))return;const R=hindernisse(svg,new Set([...T,...D,...E])),TL=tuergroessen(R,D).concat(fensterbloecke(R,E,T));
 // Breite und Höhe einer Öffnung stehen am selben Punkt: gemeinsam schieben
 const P=gruppen(T),ALLE=P.slice();
 const fest=z=>{const [cx,cy]=mitte(z,z.s,z.ny),h=z.b/2;for(const k of [-.25,0,.25])R.leg([cx-z.ux*h-z.uy*k*z.fs,cy-z.uy*h+z.ux*k*z.fs],[cx+z.ux*h-z.uy*k*z.fs,cy+z.uy*h+z.ux*k*z.fs],2,z.t)};
 // von Hand gezogen (mod/fahne.js): steht dort, mit Verbindungslinie
 P.forEach((p,i)=>p.forEach(z=>z.t.setAttribute('data-mzi',i)));const F=C.fahne,setzen=(p,dx,dy)=>{versetzen(p,dx,dy,F,R);p.d=[dx,dy]};
 for(let i=P.length-1;i>=0;i--){const d=F&&F.fest(P[i][0].t);if(d){const p=P[i];p.fest=1;P.splice(i,1);setzen(p,...F.px(d));p.forEach(z=>fest(z))}}
 const hoehen=new Set(P.filter(p=>p.length>1).map(p=>p[0].t.parentNode));
 const offen=[];for(const p of P){p.k=p.reduce((k,z)=>k+kosten(R,z,0,z.dy),0);for(const z of p){z.s=0;z.ny=z.dy}if(p.k)offen.push(p);else p.forEach(fest)}// was frei steht, bleibt in der Mitte
 for(const p of offen){const z0=p[0],w=Math.max(...p.map(z=>z.b))/2,frei=z0.mz-w-z0.fs*.35;let best={k:p.reduce((k,z)=>k+kosten(R,z,0,z.dy),0),s:0,seite:0};
  const pruef=seite=>{for(let s=0;s<=frei&&best.k>0;s+=Math.max(RAND,z0.fs*.25))for(const v of s?[s,-s]:[0]){let k=0;for(const z of p)k+=kosten(R,z,v,seite?andere(z):z.dy);k+=k?s*.002+seite*.3:0;if(k<best.k-1e-6||!k){best={k,s:v,seite};if(!k)return}}};
  pruef(0);if(best.k>0&&p.length===1&&!hoehen.has(z0.t.parentNode)&&!z0.t.closest('[data-autodim]'))pruef(1);// Aussenketten: Zahl nie auf die andere Seite, sonst steht sie zwischen zwei Ketten (Christian 25.12.2026, 7.75⁵) – daneben mit Strich// steht in der Kette eine Höhe unter der Linie, bleibt die andere Seite ihr vorbehalten
  // Zahl breiter als ihr Feld und kein Platz: daneben, mit Verbindungslinie
  // (nur wenn die Schrift am Bildschirm nicht grösser ist als auf dem Papier: weit weg passt keine Zahl, dort bleibt der Hof)
  if(best.k>0&&F&&!C.ruhelage.grob()&&/* Christian 25.12.2026 «ohne Weiss»: kein Hof mehr, darum auch bei genug Feldbreite daneben mit Verbindungslinie */(!z0.t.closest('[data-id]')||z0.t.closest('g[data-id^="D"]'))){let q=null;
   for(const wand of [false,true]){if(q)break;/* zuerst neben den Wänden, auf der Schraffur einer Wand nur, wenn sonst nirgends Platz ist */for(const [s,v] of NEBEN){const a=s*z0.fs,b=v*z0.fs,dx=z0.ux*a-z0.uy*b,dy=z0.uy*a+z0.ux*b;if((wand||!inWand(z0.x+dx,z0.y+dy))&&!p.some(z=>kosten(R,Object.assign({},z,{x:z.x+dx,y:z.y+dy}),0,z.dy))){q={dx,dy};break}}}
   if(q){setzen(p,q.dx,q.dy);for(const z of p){for(const k of ['stroke','stroke-width','stroke-linejoin','paint-order'])z.t.removeAttribute(k);fest(z)}continue}}
  p.b=best;rutschen(p,best.s,best.seite);for(const z of p){
   if(best.k>0){z.t.setAttribute('data-mzhof','1');if(!z.t.hasAttribute('paint-order')){z.t.setAttribute('stroke','#fff');z.t.setAttribute('stroke-width',(z.fs*.3).toFixed(1));z.t.setAttribute('stroke-linejoin','round');z.t.setAttribute('paint-order','stroke')}}
   fest(z)}}
 if(C.ruhelage&&C.viewMode==='plan'&&svg===C.svg){const s=C.pv.s,W=F.welt,L={z:new Map(),t:new Map(TL)};for(const p of ALLE)if(!p.fest)L.z.set(p.key,p.d?{ort:p.ort,d:W(...p.d)}:{ort:p.ort,s:(p.b?p.b.s:0)/s,seite:p.b?p.b.seite:0});C.ruhelage.merken('zahlen',L)}
 koten(svg,R);marken(svg,R)}
// Übrige Texte mit Zahlen (Fensterkoten, Kamin, First, Dachfenster): bleiben an ihrem Bauteil, auf einer Linie mit weissem Hof
function koten(svg,R){const an=[...svg.children].filter(e=>e.matches('[data-autodim],[data-innen]')).pop(),hoch=new Set();for(const t of svg.querySelectorAll('text')){const st=t.parentNode!==svg&&!!t.parentNode.querySelector('[data-tx^="r:"]');/* Raumstempel in engen Räumen: ganzer Text */if(!st&&!/\d/.test(t.textContent)||t.hasAttribute('data-mz')||t.hasAttribute('stroke')||t.hasAttribute('paint-order')||t.closest('defs,.hint,.sheet,.blmask,.grip')||!st&&t.parentNode!==svg&&t.parentNode.querySelector(':scope>rect'))continue;/* steht im eigenen Kästchen */const b=kasten(t);if(!b)continue;
  const M=R.lage(t),a=R.ort(M,[b.x,b.y+b.height/2]),c=R.ort(M,[b.x+b.width,b.y+b.height/2]),l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1)continue;
  if(treffer(R,[(a[0]+c[0])/2,(a[1]+c[1])/2],(c[0]-a[0])/l,(c[1]-a[1])/l,l/2,l/b.width*b.height*.5,false,true)<1)continue;
  t.setAttribute('stroke','#fff');t.setAttribute('stroke-width',((zahl(geerbt(t,'font-size'))||9)*.2).toFixed(1));t.setAttribute('stroke-linejoin','round');t.setAttribute('paint-order','stroke');t.setAttribute('data-mzhof','1');
  if(!an)continue;let o=t;while(o.parentNode!==svg&&!o.parentNode.hasAttribute('data-id')&&!o.parentNode.querySelector('[data-id]'))o=o.parentNode;
  let frei=o.tagName==='g'&&o.getAttribute('pointer-events')==='none';/* nichts Anklickbares umhängen */for(let x=o.parentNode;x!==svg;x=x.parentNode)if(x.hasAttribute('transform')||x.hasAttribute('clip-path'))frei=false;
  if(frei&&o.compareDocumentPosition(an)&Node.DOCUMENT_POSITION_FOLLOWING)hoch.add(o)}
 if(hoch.size)an.after(...hoch)}// über die Hilfslinien der Massketten, sonst liefen sie durch den Hof
// Prüfmarken am Bildschirm (rot, orange, blau): neben die Zahl, nie darauf
function marken(svg,R){for(const g of svg.querySelectorAll('.hgm')){const c=g.querySelector('circle');if(!c)continue;const x=zahl(c.getAttribute('cx')),y=zahl(c.getAttribute('cy')),r=zahl(c.getAttribute('r'))+1;
  const ko=(a,b)=>treffer(R,[x+a,y+b],1,0,r,r,true);if(!ko(0,0))continue;
  suche:for(let d=4;d<=40;d+=4)for(let i=0;i<12;i++){const w=i*Math.PI/6,a=d*Math.cos(w),b=d*Math.sin(w);if(!ko(a,b)){g.setAttribute('transform',`translate(${a.toFixed(1)},${b.toFixed(1)})`);break suche}}}}
const andere=z=>z.dy<0?z.fs*1.05:-z.fs*.35;

/* ---------- Schnitt und Fassade: Höhenkoten ---------- */
// Koten stehen in Spalten (Pfeil, Text, Geschoss, kurzer Strich). Läuft ein Text über Masslinie oder Fassade, rückt die ganze Spalte waagrecht,
// was danach noch auf einer Linie liegt, bekommt einen weissen Hof.
function spalten(svg){const S=new Map();for(const e of svg.children){const m=e.tagName==='path'&&(e.getAttribute('d')||'').match(/^M([-\d.]+) ([-\d.]+)h([-\d.]+)l[-\d. ]+z$/);if(!m||!sichtbar(e.getAttribute('fill')))continue;
  const L=[e];for(let n=e.nextElementSibling;n&&L.length<4&&(n.tagName==='text'||n.tagName==='line'&&n.getAttribute('y1')===n.getAttribute('y2')&&Math.abs(zahl(n.getAttribute('x2'))-zahl(n.getAttribute('x1')))<=60);n=n.nextElementSibling)L.push(n);if(!L.some(x=>x.tagName==='text'))continue;
  const k=Math.round(+m[1]+ +m[3]/2);if(!S.has(k))S.set(k,[]);S.get(k).push(L)}return S}
const kastenIn=t=>{const b=kasten(t);if(!b)return null;const v=t.transform.baseVal.consolidate(),m=v?v.matrix:{a:1,b:0,c:0,d:1,e:0,f:0};if(Math.abs(m.b)>1e-3||m.a<=0)return null;return{x0:m.a*b.x+m.e,x1:m.a*(b.x+b.width)+m.e,y0:m.d*b.y+m.f,y1:m.d*(b.y+b.height)+m.f}};
function hoehen(svg){const S=spalten(svg),alle=[...S.values()].flat(2),R=hindernisse(svg,new Set(alle)),ko=(b,s)=>{const h=(b.y1-b.y0)*.3;return treffer(R,[(b.x0+b.x1)/2+s,(b.y0+b.y1)/2],1,0,(b.x1-b.x0)/2+RAND,h)};
 for(const G of S.values()){const B=G.flat().filter(e=>e.tagName==='text').map(kastenIn).filter(Boolean),sum=s=>B.reduce((k,b)=>k+ko(b,s),0);let best={k:sum(0),s:0};
  for(let d=2;d<=60&&best.k>0;d+=2)for(const s of [-d,d]){const k=sum(s)+d*.004;if(k<best.k-1e-6)best={k,s}}
  if(best.s){const x=e=>{const t=e.getAttribute('transform')||'';e.setAttribute('transform',`translate(${best.s} 0) ${t}`.trim())};G.flat().forEach(x);
   for(const b of svg.querySelectorAll('rect[data-ed^="lvz:"]')){const bx=zahl(b.getAttribute('x')),by=zahl(b.getAttribute('y'))+8;if(G.some(L=>L.some(e=>{const q=e.tagName==='text'&&kastenIn(e);return q&&Math.abs(q.x0-best.s-bx)<12&&by>q.y0-8&&by<q.y1+8})))x(b)}}}
 for(const t of svg.querySelectorAll('text')){if(t.closest('defs,.hint,.sheet,.blmask,[data-ed]')||t.hasAttribute('stroke')&&!/^(#fff(fff)?|white)$/i.test(t.getAttribute('stroke'))||!t.textContent.trim()||t.parentNode!==svg&&t.parentNode.hasAttribute('transform'))continue;const b=kastenIn(t);if(!b)continue;
  const h=(b.y1-b.y0)*.3,k=treffer(R,[(b.x0+b.x1)/2,(b.y0+b.y1)/2],1,0,(b.x1-b.x0)/2,h,false,t);if(k>0){t.setAttribute('stroke','#fff');t.setAttribute('stroke-width',Math.max((b.y1-b.y0)*.4,zahl(t.getAttribute('stroke-width'))).toFixed(1));t.setAttribute('stroke-linejoin','round');t.setAttribute('paint-order','stroke');t.setAttribute('data-mzhof','1')}}}

// Schnitt und Fassade: waagrechte Masszahlen der Ketten (mod/werk50 data-w50breite). Liegt die Zahl auf Wand oder Linie, rückt sie
// der Masslinie entlang neben das Feld und bekommt einen Strich zur Massstelle (Christian 25.12.2026: «dass man die Zahl dort rausnimmt
// und nicht mit Weiss einfach hinterlegt. Sie kann ja nebendran stehen mit einem Strich»).
// Gefüllte Flächen (geschnittene Wände, Decken, Dämmung, Gelände): eine Zahl darf nicht darin stehen, auch wenn keine Linie sie kreuzt
function flaechen(svg,weiss){const F=[];for(const e of svg.querySelectorAll('path,polygon,rect')){if(e.closest('defs,clipPath,pattern,mask,.hint,.grip,[data-hit],[data-w50breite],.sheet'))continue;
  const f=geerbt(e,'fill');if(!f||!sichtbar(f)||!weiss/* mod:aufort: Weiss deckt ab, was darunter liegt */&&/^(#fff(fff)?|white)$/i.test(f)||e.getAttribute('fill-opacity')==='0')continue;if(e.closest('[transform]')&&e.closest('[transform]')!==svg)continue;F.push(e)}return F}
// mod:tempo: zuerst der Kasten der Fläche, nur Punkte darin werden genau geprüft (911: der Wechsel in den Schnitt brauchte sonst 3 Sekunden)
const fkasten=e=>{if(e.__fk===undefined){try{const b=e.getBBox();e.__fk=[b.x-.5,b.y-.5,b.x+b.width+.5,b.y+b.height+.5]}catch(err){e.__fk=null}}return e.__fk};
const inFlaeche=(F,x0,y0,x1,y1)=>{for(const e of F){const k=fkasten(e);if(k&&(x1<k[0]||x0>k[2]||y1<k[1]||y0>k[3]))continue;for(const [x,y] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1],[(x0+x1)/2,(y0+y1)/2]]){if(k&&(x<k[0]||x>k[2]||y<k[1]||y>k[3]))continue;try{if(e.isPointInFill(new DOMPoint(x,y)))return 1}catch(err){}}}return 0};
function breiten(svg){const T=[...svg.querySelectorAll('[data-w50breite] text')];if(!T.length)return 0;const R=hindernisse(svg,new Set(T)),F=flaechen(svg);let n=0;
 for(const t of T){const b=kastenIn(t);if(!b)continue;const w=(b.x1-b.x0)/2,hb=b.y1-b.y0,h=hb*.3,cy=(b.y0+b.y1)/2,cx=(b.x0+b.x1)/2,ko=(dx,dy)=>treffer(R,[cx+dx,cy+dy],1,0,w+RAND,h+RAND*.5)||inFlaeche(F,cx+dx-w,cy+dy-h,cx+dx+w,cy+dy+h);// nur ja/nein
  if(!ko(0,0))continue;let best=null;
  // zuerst der Linie entlang, dann eine und zwei Zeilen höher (über der Kette), zuletzt unter die Linie; nächste freie Stelle gewinnt
  const Z=[0,-hb*1.1,-hb*2.2,hb*1.4];for(let d=0;d<=Math.max(90,w*10)&&!best;d+=2)for(const dy of Z){for(const dx of d?[-d,d]:[0])if(!ko(dx,dy)){best=[dx,dy];break}if(best)break}
  if(!best)continue;const [dx,dy]=best;t.setAttribute('transform',`translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);t.setAttribute('data-mzneben','1');n++;
  for(const k of [-.6,0,.6])R.leg([cx+dx-w,cy+dy+k*h],[cx+dx+w,cy+dy+k*h],2,t);// steht jetzt dort: Nachbarzahl weicht ihr aus
  if(Math.abs(dx)>w+RAND||dy){const nx=cx+dx,ny=cy+dy,ex=Math.abs(dx)>w?(dx<0?nx+w+1:nx-w-1):nx,ey=Math.abs(dx)>w?ny:(dy<0?ny+hb*.55:ny-hb*.6),L=document.createElementNS('http://www.w3.org/2000/svg','line');
   L.setAttribute('x1',cx.toFixed(2));L.setAttribute('y1',(b.y1+h*.6).toFixed(2));L.setAttribute('x2',ex.toFixed(2));L.setAttribute('y2',ey.toFixed(2));
   L.setAttribute('stroke','#111');L.setAttribute('stroke-width',String(+(C.lw?+C.lw(.13):.5).toFixed(2)||.5));L.setAttribute('data-mzstrich','1');t.before(L)}}
 return n}
// Bauteiltexte im Schnitt (Boden/Aussenwand …, mehrzeilig mit Hinweislinie): ohne weissen Hof lag der Text über Wänden und Türlinien
// (Christian 25.12.2026, Ausdruck 911). Block an die nächste Stelle ohne Linien rücken, Hinweislinie geht mit, Punkt am Bauteil bleibt.
function aufbauten(svg){const G=[...svg.querySelectorAll('g[data-aufbau]:not([data-aufort])')];/* mod:aufort setzt die Texte im Schnitt */if(!G.length)return 0;
 const F=flaechen(svg),M=Math.max(RAND,C.T?+C.T(1.2)||0:0);let n=0;// 1.2 mm Luft auf dem Papier
 const kastenG=g=>{const B=[...g.querySelectorAll('text')].map(kastenIn).filter(Boolean);return B.length?{x0:Math.min(...B.map(b=>b.x0)),y0:Math.min(...B.map(b=>b.y0)),x1:Math.max(...B.map(b=>b.x1)),y1:Math.max(...B.map(b=>b.y1))}:null};
 const K=new Map();for(const g of G){const k=kastenG(g);if(k)K.set(g,k)}// andere Bauteiltexte als Hindernis: ihre Kästen
 const A=[...svg.querySelectorAll('g[data-sauto]')].map(e=>{try{const r=e.getBBox();return r.width?{x0:r.x,y0:r.y,x1:r.x+r.width,y1:r.y+r.height}:null}catch(err){return null}}).filter(Boolean);// Autos im Schnitt (Christian 25.12.2026: Text «Boden EG» lag auf dem Auto)
 const ov=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0;
 const punkte=L=>L.getAttribute('points').trim().split(/\s+/).map(q=>q.split(',').map(Number)),setzeP=(L,P)=>L.setAttribute('points',P.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' '));
 const suche=(g,k,T,P0,R,maxD)=>{const w=(k.x1-k.x0)/2+M,h=(k.y1-k.y0)/2+M,cx=(k.x0+k.x1)/2,cy=(k.y0+k.y1)/2,lh=(k.y1-k.y0)/Math.max(1,T.length);
  const ko=(dx,dy)=>{const b={x0:k.x0+dx-M,y0:k.y0+dy-M,x1:k.x1+dx+M,y1:k.y1+dy+M};// gefragt ist nur ja/nein: das Billige zuerst, beim ersten Hindernis fertig (mod:tempo)
   for(const [o,q] of K)if(o!==g&&ov(b,q))return 1;for(const q of A)if(ov(b,q))return 1;
   for(const r of [0,-.92,.92,-.6,-.3,.3,.6])if(treffer(R,[cx+dx,cy+dy+r*h],1,0,w,h*.16,false,false,true))return 1;// waagrechte Streifen über den Block
   return treffer(R,[cx+dx,cy+dy],0,1,h,w*.98,false,false,true)||inFlaeche(F,b.x0,b.y0,b.x1,b.y1)};
  // Hinweislinie (Punkt am Bauteil → Textanfang) darf den Text nicht kreuzen
  const frei=(dx,dy)=>{if(!P0||P0.length<2)return true;const A=P0[0],Q=[P0[1][0]+dx,P0[1][1]+dy],x0=k.x0+dx+2,x1=k.x1+dx-2,y0=k.y0+dy+2,y1=k.y1+dy-2;
   for(let i=1;i<20;i++){const t=i/20,x=A[0]+(Q[0]-A[0])*t,y=A[1]+(Q[1]-A[1])*t;if(Math.hypot(x-Q[0],y-Q[1])<6)break;if(x>x0&&x<x1&&y>y0&&y<y1)return false}return true};
  if(!ko(0,0)&&frei(0,0))return[0,0];
  for(let d=0;d<=(maxD||Math.max(160,w*4));d+=Math.max(3,lh*.5))for(const dy of [0,-lh,lh,-2*lh,2*lh,-3*lh,3*lh,-4*lh,4*lh,-6*lh,6*lh])for(const dx of d?[-d,d]:[0])if(frei(dx,dy)&&!ko(dx,dy))return[dx,dy];
  return null};
 // Text auf die andere Seite des Punkts spiegeln (z. B. Aussenwand: aussen statt in einem zu schmalen Raum)
 const spiegeln=(T,L,ax)=>{for(const t of T){t.setAttribute('x',(2*ax-zahl(t.getAttribute('x'))).toFixed(1));t.setAttribute('text-anchor',t.getAttribute('text-anchor')==='end'?'start':'end')}if(L){const P=punkte(L);for(let i=1;i<P.length;i++)P[i][0]=2*ax-P[i][0];setzeP(L,P)}};
 for(const g of G){let k=K.get(g);if(!k)continue;const T=[...g.querySelectorAll('text')],L=[...g.querySelectorAll('polyline')].pop();let P0=L?punkte(L):null;
  const R=hindernisse(svg,new Set([g,...g.querySelectorAll('*')]));// Hinweislinien der anderen Texte sind Hindernisse
  let r=suche(g,k,T,P0,R);if(r&&!r[0]&&!r[1])continue;
  if(!r&&P0){const ax=P0[0][0];spiegeln(T,L,ax);const k2=kastenG(g),P2=punkte(L);r=k2&&suche(g,k2,T,P2,R,(k2.x1-k2.x0)*.6);// gespiegelt nur nahe beim Punkt
if(r){k=k2;P0=P2;g.setAttribute('data-aufgespiegelt','1')}else{spiegeln(T,L,ax);continue}}
  if(!r)continue;const [dx,dy]=r;
  for(const t of T){t.setAttribute('x',(zahl(t.getAttribute('x'))+dx).toFixed(1));t.setAttribute('y',(zahl(t.getAttribute('y'))+dy).toFixed(1))}
  if(L&&P0){const P=P0.map(q=>q.slice());for(let i=1;i<P.length;i++){P[i][0]+=dx;P[i][1]+=dy}setzeP(L,P)}
  g.setAttribute('data-aufneben','1');K.set(g,{x0:k.x0+dx,y0:k.y0+dy,x1:k.x1+dx,y1:k.y1+dy});n++}
 return n}
H.elevAfter=H.elevAfter||[];
H.start.push(()=>{H.planPost.push(()=>{try{ordnen(C.svg)}catch(e){console.warn('masszahl',e)}});H.elevAfter.push(()=>{try{hoehen(C.svg)}catch(e){console.warn('masszahl',e)}try{breiten(C.svg)}catch(e){console.warn('masszahl breiten',e)}try{aufbauten(C.svg)}catch(e){console.warn('masszahl aufbauten',e)}})});// nach allen Modulen
// Konvexer Umriss eines gezeichneten Teils in Bildpunkten (o = linke obere Ecke des Plans). Im schiefen Haus ist das Rechteck um Bett oder Tür viel grösser als das Teil
function huelle(e,o,mx=new Map()){const Q=[],ort=x=>{if(x.hasAttribute('transform'))return x.getScreenCTM();let m=mx.get(x.parentNode);if(m===undefined)mx.set(x.parentNode,m=x.getScreenCTM());return m};for(const x of e.matches('line,polyline,polygon,rect,circle,ellipse,path')?[e]:e.querySelectorAll('line,polyline,polygon,rect,circle,ellipse,path')){
  if(x.closest('defs,clipPath,pattern,.hint,.grip,[data-hit]')||!sichtbar(geerbt(x,'stroke'))&&!sichtbar(geerbt(x,'fill')))continue;const M=ort(x);if(!M)continue;
  for(const z of zuege(x))for(const q of z)Q.push([M.a*q[0]+M.c*q[1]+M.e-o[0],M.b*q[0]+M.d*q[1]+M.f-o[1]])}
 if(Q.length<3)return null;Q.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const k=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),halb=P=>{const S=[];for(const q of P){while(S.length>1&&k(S[S.length-2],S[S.length-1],q)<=0)S.pop();S.push(q)}S.pop();return S};
 const U=[...halb(Q),...halb(Q.slice().reverse())];return U.length>2?U:null}
// Anteil des Rechtecks b (mit Luft m), den der konvexe Umriss U bedeckt: 0 … 1
function deckung(b,U,m=0){let P=U;const x0=b.x0-m,x1=b.x1+m,y0=b.y0-m,y1=b.y1+m;for(const [i,v,s] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]){const N=[];for(let j=0;j<P.length;j++){const p=P[j],q=P[(j+1)%P.length],a=(p[i]-v)*s,c=(q[i]-v)*s;if(a>=0)N.push(p);if(a*c<0){const t=a/(a-c);N.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}P=N;if(P.length<3)return 0}
 let A=0;for(let j=0;j<P.length;j++){const p=P[j],q=P[(j+1)%P.length];A+=p[0]*q[1]-p[1]*q[0]}return Math.abs(A)/2/((x1-x0)*(y1-y0))}
C.masszahl={geerbt,flaechen,ordnen,hoehen,aufbauten,schneidet,hindernisse,treffer,huelle,deckung};
