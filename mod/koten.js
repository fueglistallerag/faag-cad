// mod:koten – Texte in Fassade und Schnitt entflechten (Koten, Höhenkette, Beschriftungen, Baugespann).
// Christian 14.12.2026 (Screenshot Baugespann-Fassade): «Terrain ±0.00» lag auf «OK RD −0.12», «OK RD» auf «UK Decke», «IVHB …» auf «First …».
// Läuft nach jedem Zeichnen der Ansicht direkt im SVG (Haken elevAfter im Kern). Weil Planblätter die Ansicht aus
// demselben SVG übernehmen, gilt es auch auf dem Blatt und im PDF.
// Regel: Texte, die sich überlagern, werden senkrecht auseinandergeschoben – der tiefere nach unten, bis eine Lücke
// von 15 % der Schrifthöhe bleibt. Waagrecht bleibt alles, damit die Kote bei ihrem Pfeil bleibt.
// Bedienelemente (anklickbare Masse mit Rahmen, data-ed) und Hinweise (.hint) bleiben unberührt.
const C=window.CAD,H=C.HOOKS;H.elevAfter=H.elevAfter||[];
function boxes(svg){const out=[];
 for(const t of svg.querySelectorAll('text')){if(t.closest('[data-ed],.hint,defs,clipPath,pattern,[data-nokot],[data-aufort]'))continue;if(!t.textContent.trim())continue;
  let b;try{b=t.getBBox()}catch(_){continue}if(!b||!b.width||!b.height)continue;
  const m=t.getCTM(),sm=svg.getCTM();if(!m||!sm)continue;const k=sm.inverse().multiply(m);
  // Box in SVG-Koordinaten; gedrehte Texte (z.B. senkrechte Beschriftungen) bleiben stehen und gelten als Hindernis
  const P=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>[k.a*x+k.c*y+k.e,k.b*x+k.d*y+k.f]);
  const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),fix=Math.abs(k.b)>1e-3||Math.abs(k.c)>1e-3;
  out.push({t,fix,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),sy:fix?1:k.d})}
 return out}
function entflechten(svg){svg=svg||C.svg;if(!svg)return 0;const A=boxes(svg),done=A.filter(b=>b.fix).map(b=>({x0:b.x0,x1:b.x1,y0:b.y0,y1:b.y1}));let n=0;
 const B=A.filter(b=>!b.fix).sort((a,b)=>a.y0-b.y0||a.x0-b.x0);
 for(const b of B){const h=b.y1-b.y0,gap=h*.15;let dy=0;
  for(let it=0;it<12;it++){let hit=null;
   for(const q of done){if(b.x1<=q.x0+.5||b.x0>=q.x1-.5)continue;const y0=b.y0+dy,y1=b.y1+dy;if(y1<=q.y0+gap*.2||y0>=q.y1-gap*.2)continue;
    // nur echte Überlagerung (mehr als 20 % der kleineren Höhe)
    const ov=Math.min(y1,q.y1)-Math.max(y0,q.y0);if(ov<Math.min(h,q.y1-q.y0)*.2)continue;hit=q;break}
   if(!hit)break;dy=hit.y1+gap-b.y0}
  if(dy>0){const k=b.sy||1,old=b.t.getAttribute('transform')||'';b.t.setAttribute('transform',`translate(0 ${(dy/k).toFixed(2)}) ${old}`.trim());b.t.setAttribute('data-kotdy',dy.toFixed(2));n++}
  done.push({x0:b.x0,x1:b.x1,y0:b.y0+dy,y1:b.y1+dy})}
 return n}
H.elevAfter.push(()=>{if(C.M&&C.M.kotenEntflechten===false)return;C.kotenN=entflechten()});
C.koten={entflechten};
