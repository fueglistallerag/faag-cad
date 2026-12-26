// mod:rechtwinklig – fast rechtwinklige Wand melden und ausrichten (Christian 26.12.2026, Sollbild 911: rechte Wand stand 0.3° schief)
// Eine Wand, die 0.05° bis 1° neben dem rechten Winkel zur Anschlusswand steht, ist nie so gewollt: auf der Baustelle fällt es erst beim
// Abstecken auf. Meldung an der Wand mit «Beheben»: sie dreht um die Ecke, an der sie rechtwinklig sein soll, die schräge Wand am anderen
// Ende passt sich an. Die Aussenmasse der ausgerichteten Wand und ihrer Nachbarn bleiben (mod/aussenmass.js laengeSetzen).
// Welche der beiden Wände schief steht: die, zu der im Haus weniger Wandlänge parallel oder rechtwinklig verläuft.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const DEG=Math.PI/180,MIN=Math.sin(.05*DEG),MAX=Math.sin(1*DEG),andere=k=>k==='a'?'b':'a';
const info=w=>C.infC.get(w.id)||C.info(w),wn=w=>w.nr||w.id;
const gr=g=>g.toFixed(g<.1?2:1);
const gerade=w=>!w.arc&&!w.bg&&!w.vw&&info(w).L>.3;
// Wandlänge im Haus, die zur Richtung u parallel oder rechtwinklig steht (ohne w selbst)
function halt(w,u){let s=0;for(const x of C.M.walls){if(x===w||!gerade(x))continue;const I=info(x);if(Math.min(Math.abs(cr(I.u,u)),Math.abs(dot(I.u,u)))<MIN)s+=I.L}return s}
function liste(lv){const A=C.aussenmass,out=new Map();if(!A||!A.wallAtEnd)return[];
 for(const w of C.M.walls){if(w.lv!==lv||!gerade(w))continue;const I=info(w);
  for(const k of ['a','b']){const at=A.wallAtEnd(w,k);if(!at||!gerade(at.o))continue;const c=Math.abs(dot(I.u,at.O.u));if(c<MIN||c>MAX)continue;
   // schief steht die schlechter eingebundene Wand; beim T-Stoss dreht die durchlaufende um ihren Anfang
   let S=w,sk=k,N=at.o;const e=A.eckeAn(w,k),wa=A.isAW(w),na=A.isAW(at.o),hw=halt(w,I.u),hn=halt(at.o,at.O.u);
   // eine Aussenwand richtet sich nie nach einer Innenwand
   if(wa===na?hn<hw-1e-6||(e&&Math.abs(hn-hw)<1e-6&&at.O.L<I.L):wa){S=at.o;sk=e?e.j:'a';N=w}
   const g=Math.asin(c)/DEG;if(!out.has(S.id)||out.get(S.id).g<g)out.set(S.id,{w:S,k:sk,N,g})}}
 return[...out.values()]}
// ausrichten: um das Ende k drehen, bis die Wand rechtwinklig zu N steht
function ausrichten(id){C.joints();const w=C.M.walls.find(x=>x.id===id);if(!w)return null;const f=liste(w.lv).find(x=>x.w===w);if(!f)return null;const A=C.aussenmass,j=andere(f.k);
 const n=info(f.N).u,P=w[f.k],F=w[j],r=sub(F,P);let q=[-n[1],n[0]];if(dot(q,r)<0)q=mul(q,-1);
 const e=A.eckeAn(w,j),t=e?null:A.wallAtEnd(w,j);let Q=add(P,mul(q,dist(P,F)));
 if(t){const O=t.O,den=cr(q,O.u);if(Math.abs(den)>1e-6)Q=add(P,mul(q,cr(sub(O.a,P),O.u)/den))}
 const nb=[w,...['a','b'].map(k=>A.eckeAn(w,k)).filter(Boolean).map(x=>x.o),...(e?['a','b'].map(k=>A.eckeAn(e.o,k)).filter(Boolean).map(x=>x.o):[])];
 const soll=[...new Set(nb)].filter(x=>A.isAW(x)).map(x=>({x,v:A.wlVal(x,'aussen')}));
 A.eckeNach(w.lv,[[...F],Q]);C.joints();
 // Aussenmasse zurückholen: schräge Wand am anderen Ende gibt nach; ohne schräge Wand nur die ausgerichtete Wand und ihre Bezugswand
 const X=e&&!A.recht(info(w).u,info(e.o).u)?e.o:null,ende=x=>{for(const k of ['a','b']){const z=A.eckeAn(x,k);if(z&&(z.o===w||(X&&z.o===X&&x!==w)))return k}return null};
 const reihe=soll.filter(z=>z.x!==X&&(X||z.x===w||z.x===f.N)).sort((p,r)=>(p.x===w)-(r.x===w));
 for(let i=0;i<3;i++)for(const z of reihe){const k=z.x===w?(e?j:null):ende(z.x);if(k&&Math.abs(A.wlVal(z.x,'aussen')-z.v)>1e-7)A.laengeSetzen(z.x,k,'aussen',z.v)}
 C.joints();C.refitRooms=true;const fm=C.fmPlan||C.fm;
 const anders=soll.filter(z=>z.x!==X&&fm(A.wlVal(z.x,'aussen'))!==fm(z.v));
 return `Wand ${wn(w)} steht rechtwinklig zu Wand ${wn(f.N)} (vorher ${gr(f.g)}° daneben).${anders.length?' Aussenmass angepasst: '+anders.map(z=>'Wand '+wn(z.x)+' '+fm(z.v)+' → '+fm(A.wlVal(z.x,'aussen'))).join(', ')+'.':' Die Aussenmasse sind gleich geblieben.'}`}
H.checks.push(()=>{const o=[];try{for(const L of C.M.levels)for(const f of liste(L.id))
 o.push(['w',`${L.name}: Wand ${wn(f.w)} steht ${gr(f.g)}° neben dem rechten Winkel zu Wand ${wn(f.N)} – wohl nicht gewollt.`,f.w.id,'Wandanschluss'])}catch(e){console.warn('rechtwinklig',e)}return o});
if(C.hgFix)C.hgFix.push([/neben dem rechten Winkel zu Wand/,'Rechtwinklig stellen',c=>ausrichten(c[2])]);
C.rechtwinklig={liste,ausrichten};
