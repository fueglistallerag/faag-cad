// mod:stempelluecke – Raumstempel über Autos und Möbeln lesbar (Christian 25.12.2026, Probeausdruck 1:50, Doppelgarage eingekreist).
// mod/ug6 stempelFrei sucht zuerst eine freie Stelle im Raum. Findet es keine (Garage voll mit zwei Autos), werden die Linien
// der Autos, Möbel und Apparate unter dem Stempel unterbrochen: Zuschnitt (clipPath) mit 1 mm Luft, keine weisse Fläche darüber.
// Wände, Masse und Raumgrenzen bleiben unberührt. Gilt am Bildschirm, auf dem Planblatt und im PDF.
const C=window.CAD,H=C.HOOKS,NS='http://www.w3.org/2000/svg';
const ARTEN=new Set(['symb','ebk','bib']);
let NR=0;
function stempel(svg){const L=[];for(const t of svg.querySelectorAll('text[data-tx^="r:"][data-tx$=":name"]')){
  let g=t.closest('g[pointer-events="none"]');if(!g||g===svg||g.querySelector('[data-id]')||g.closest('[data-id]'))g=t;L.push(g)}return L}
function kasten(el,luft){const r=el.getBoundingClientRect();return{x0:r.left-luft,y0:r.top-luft,x1:r.right+luft,y1:r.bottom+luft}}
const ueber=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0;
function luecken(svg){svg=svg||C.svg;if(!svg||C.viewMode!=='plan')return 0;
 const ppmm=C.ppmm?+C.ppmm()||2:2,luft=Math.max(2,1.5*ppmm);// 1.5 mm auf dem Papier
 const S=stempel(svg).map(g=>kasten(g,luft)).filter(b=>b.x1-b.x0>2&&b.y1-b.y0>2);if(!S.length)return 0;let n=0;
 const seen=new Set();
 for(const e of svg.querySelectorAll('[data-id]')){const id=e.getAttribute('data-id');if(seen.has(id))continue;
  let k='';try{k=C.kindOf(id)}catch(_){}if(!ARTEN.has(k))continue;seen.add(id);if(e.closest('[data-stluecke]')||(e.parentNode.matches('g[data-sym]')&&e.parentNode.querySelector('[data-stluecke]')))continue;
  const B=kasten(e,0),hit=S.filter(s=>ueber(s,B));if(!hit.length)continue;
  const par=e.parentNode,m=par.getScreenCTM&&par.getScreenCTM();if(!m)continue;const inv=m.inverse();
  const P=(x,y)=>{const q=new DOMPoint(x,y).matrixTransform(inv);return q.x.toFixed(2)+' '+q.y.toFixed(2)};
  // aussen gegen den Uhrzeiger, Löcher im Uhrzeiger: wirkt mit nonzero und evenodd gleich
  let d='M-1e6 -1e6L-1e6 1e6L1e6 1e6L1e6 -1e6Z';
  for(const s of hit){const pts=[[s.x0,s.y0],[s.x1,s.y0],[s.x1,s.y1],[s.x0,s.y1]].map(q=>new DOMPoint(q[0],q[1]).matrixTransform(inv));
   let a=0;for(let i=0;i<4;i++){const p=pts[i],q=pts[(i+1)%4];a+=p.x*q.y-q.x*p.y}if(a<0)pts.reverse();
   d+='M'+pts.map(q=>q.x.toFixed(2)+' '+q.y.toFixed(2)).join('L')+'Z'}
  const id2='stl'+(++NR),cp=document.createElementNS(NS,'clipPath');cp.setAttribute('id',id2);cp.setAttribute('clipPathUnits','userSpaceOnUse');
  const pa=document.createElementNS(NS,'path');pa.setAttribute('d',d);pa.setAttribute('clip-rule','evenodd');cp.appendChild(pa);
  const w=document.createElementNS(NS,'g');w.setAttribute('data-stluecke',id);w.setAttribute('clip-path',`url(#${id2})`);
  // Symbol (mod/zeichnen2d drawS): e ist nur die unsichtbare Trefferfläche, die Linien folgen als Geschwister. Zugeschnitten werden die Linien,
  // die Trefferfläche bleibt ganz, sonst trifft ein Klick unter dem Stempel den Raum statt das Möbel (26.12.2026, Test 403)
  if(e.localName!=='g'&&par.matches('g[data-sym]')){const L=[];for(let x=e.nextSibling;x;x=x.nextSibling)L.push(x);if(!L.length)continue;par.appendChild(w);w.append(cp,...L);n++;continue}
  par.insertBefore(w,e);w.appendChild(cp);w.appendChild(e);n++}
 return n}
// Fugen des Bodenbelags (Platten, Holzrost) enden vor Raumstempel und Fensterkoten (26.12.2026): die Strecken selbst werden unterbrochen
function viereck(el,inv,luft){let b;try{b=el.getBBox()}catch(_){return null}if(!b||b.width<2)return null;const m=inv.multiply(el.getScreenCTM());
 return[[b.x-luft,b.y-luft],[b.x+b.width+luft,b.y-luft],[b.x+b.width+luft,b.y+b.height+luft],[b.x-luft,b.y+b.height+luft]].map(q=>[m.a*q[0]+m.c*q[1]+m.e,m.b*q[0]+m.d*q[1]+m.f])}
function drin(a,b,Q){let t0=0,t1=1,f=0;for(let i=0;i<4;i++){const p=Q[i],q=Q[(i+1)%4];f+=p[0]*q[1]-q[0]*p[1]}f=f<0?-1:1;
 for(let i=0;i<4;i++){const p=Q[i],q=Q[(i+1)%4],h=z=>f*((q[0]-p[0])*(z[1]-p[1])-(q[1]-p[1])*(z[0]-p[0])),u=h(a),v=h(b);if(u<0&&v<0)return null;if(u<0)t0=Math.max(t0,u/(u-v));else if(v<0)t1=Math.min(t1,u/(u-v))}return t1>t0?[t0,t1]:null}
function fugen(svg){svg=svg||C.svg;if(!svg||C.viewMode!=='plan')return 0;const PL=[...svg.querySelectorAll('path[data-platten]')];if(!PL.length)return 0;
 const luft=Math.max(1,.6*(C.ppmm?+C.ppmm()||2:2)),EL=[...stempel(svg),...[...svg.querySelectorAll('g[data-fb]')].flatMap(g=>[...g.children])];let n=0;
 for(const e of PL){const m=e.getScreenCTM();if(!m)continue;const inv=m.inverse(),V=EL.map(x=>viereck(x,inv,luft)).filter(Boolean),d0=e.d0||(e.d0=e.getAttribute('d'));let d='';
  for(const z of d0.matchAll(/M(\S+) ([^L]+)L(\S+) ([^M]+)/g)){const a=[+z[1],+z[2]],b=[+z[3],+z[4]],W=V.map(q=>drin(a,b,q)).filter(Boolean).sort((p,q)=>p[0]-q[0]);if(!W.length){d+=z[0];continue}n++;
   let t=0;for(const [u,v] of [...W,[1,1]]){if(u>t+1e-6)d+='M'+[t,u].map(k=>(a[0]+(b[0]-a[0])*k).toFixed(1)+' '+(a[1]+(b[1]-a[1])*k).toFixed(1)).join('L');t=Math.max(t,v)}}
  if(d!==e.getAttribute('d'))e.setAttribute('d',d)}
 return n}
H.start.push(()=>{H.planPost=H.planPost||[];H.planPost.push(()=>{try{luecken()}catch(e){console.warn('stempelluecke',e)}try{fugen()}catch(e){console.warn('fugen',e)}})});
C.stempelluecke={luecken,fugen};
