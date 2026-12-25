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
  let k='';try{k=C.kindOf(id)}catch(_){}if(!ARTEN.has(k))continue;seen.add(id);if(e.closest('[data-stluecke]'))continue;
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
  par.insertBefore(w,e);w.appendChild(cp);w.appendChild(e);n++}
 return n}
H.start.push(()=>{H.planPost=H.planPost||[];H.planPost.push(()=>{try{luecken()}catch(e){console.warn('stempelluecke',e)}})});
C.stempelluecke={luecken};
