// mod:innenmass – Innenvermassung (Christian 22.12.2026: «Vermassung im Innenbereich … noch nicht optimal oder gar nicht vorhanden»,
// «Oder du setzt ein Mass, wenn es nicht 90 Grad ist»). Vorbild: Werkpläne des Büros 802, 597, 617.
//  · Automatisch, bei jedem Zeichnen aus dem Modell gerechnet (nichts wird gespeichert, darum immer aktuell):
//    bis 1:50   Ketten durch die Räume mit Lichtmassen und Wandstärken, je Innenwand die Türkette (Breite oben, Höhe unten)
//    1:100      nur die Lichtmasse der Räume · kleiner als 1:100: keine Innenmasse
//    schräg     Ketten laufen mit der Wand; Kanten, die keine rechtwinklige Kette misst, bekommen ihr eigenes Mass
//    Winkel     nur wenn nicht 90°, je Richtungspaar und Geschoss einmal
//  · Kein Mass doppelt: was schon eine gesetzte Kette (M.dims) oder ein Winkelmass (M.angs) zeigt, fällt weg.
//  · Anpassen: Masslinie anklicken (blau), ziehen = wird zu einer bleibenden Kette am neuen Ort, Entf = bleibt weg (M.innenAus).
//  · Gesetzte Ketten laufen mit: jeder Masspunkt merkt sich seine Öffnung/Wandflucht (d._r) und wird beim Speichern neu gelesen.
const C=window.CAD,H=C.HOOKS,NS='http://www.w3.org/2000/svg';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const DEG=Math.PI/180,SENK=.002,WANDMAX=.65;// SENK: Toleranz rechtwinklig (0.1°), WANDMAX: dickste Wand zwischen zwei Räumen einer Kette
const mod=(a,m)=>((a%m)+m)%m;
const infOf=w=>C.infC.get(w.id)||C.info(w);

/* ---------- Räume: Kanten mit ihrer Wand ---------- */
// Wandflucht zu einer Raumkante: parallel, Kante liegt an der Wand
function wandAn(a,b,W){const u=nrm(sub(b,a)),m=mul(add(a,b),.5);let best=null;
 for(const w of W){const I=infOf(w);if(Math.abs(cr(I.u,u))>.004)continue;const v=sub(m,I.a),s=dot(v,I.u),d=dot(v,I.n),L=dist(a,b)/2;
  if(s+L<.02||s-L>I.L-.02||Math.abs(d)>I.T/2+.03)continue;const g=I.T/2-Math.abs(d);if(!best||g<best.g)best={w,g,f:d>0?0:1}}
 return best}
function saeubern(P){let Q=P.filter((p,i)=>dist(p,P[(i+1)%P.length])>.004);
 for(let ch=true;ch&&Q.length>3;){ch=false;for(let i=0;i<Q.length;i++){const a=Q[(i-1+Q.length)%Q.length],b=Q[i],c=Q[(i+1)%Q.length];
  if(Math.abs(cr(nrm(sub(b,a)),nrm(sub(c,b))))<.001&&dot(sub(b,a),sub(c,b))>0){Q.splice(i,1);ch=true;break}}}
 let A=0;for(let i=0;i<Q.length;i++)A+=cr(Q[i],Q[(i+1)%Q.length]);return A<0?Q.reverse():Q}
function raeume(lv){const W=C.M.walls.filter(w=>w.lv===lv&&!w.ab),out=[];
 for(const r of C.M.rooms){if(r.lv!==lv||!r.poly||r.poly.length<3)continue;const P=saeubern(r.poly);if(P.length<3)continue;
  const E=P.map((a,i)=>{const b=P[(i+1)%P.length],u=nrm(sub(b,a)),h=wandAn(a,b,W);return{i,a,b,u,n:[-u[1],u[0]],L:dist(a,b),w:h&&h.w,f:h?h.f:0}});
  // Bogenstücke sind keine Wandkanten zum Vermassen
  for(const e of E)e.bg=!!(e.w&&e.w.bg);
  out.push({r,P,E,A:Math.abs(C.polyArea(r.poly))})}
 return out}
const kw=e=>e.w?e.w.id:'e'+e.i;
// Lichtmasse eines Raums in Richtung u: überall dort, wo beide Kanten rechtwinklig dazu stehen
function lichte(R,u){const n=[-u[1],u[0]],V=[...new Set(R.P.map(p=>Math.round(dot(p,n)*1000)/1000))].sort((a,b)=>a-b),S=[];
 for(let k=0;k+1<V.length;k++){const v0=V[k],v1=V[k+1];if(v1-v0<.01)continue;const c=(v0+v1)/2,X=[];
  for(const e of R.E){const a=dot(e.a,n)-c,b=dot(e.b,n)-c;if((a<0)===(b<0))continue;X.push({t:dot(e.a,u)+(dot(e.b,u)-dot(e.a,u))*a/(a-b),e})}
  X.sort((a,b)=>a.t-b.t);
  for(let j=0;j+1<X.length;j+=2){const A=X[j],B=X[j+1];if(A.e.bg||B.e.bg||Math.abs(dot(A.e.u,u))>SENK||Math.abs(dot(B.e.u,u))>SENK||B.t-A.t<.3)continue;
   const z=S.find(s=>Math.abs(s.t0-A.t)<.003&&Math.abs(s.t1-B.t)<.003&&Math.abs(s.v1-v0)<.002);
   if(z)z.v1=v1;else S.push({t0:A.t,t1:B.t,v0,v1,R,key:'s:'+R.r.id+':'+[kw(A.e),kw(B.e)].sort().join(':')})}}
 return S.filter(s=>s.v1-s.v0>.3)}

/* ---------- Schrift und Hindernisse (in Metern) ---------- */
const FS=()=>C.pm(2.2),breite=t=>String(t).replace(/<[^>]*>/g,'').length*FS()*.56;
// Rechteck in Richtung u: Mitte c, halbe Länge a, halbe Höhe b
const box=(c,u,a,b)=>({c,u,a,b});
const LUFT=()=>FS()*.18;// Abstand zwischen zwei Beschriftungen
function treffen(A,B){for(const ax of [A.u,[-A.u[1],A.u[0]],B.u,[-B.u[1],B.u[0]]]){const r=o=>Math.abs(dot(o.u,ax))*o.a+Math.abs(cr(o.u,ax))*o.b;if(Math.abs(dot(sub(B.c,A.c),ax))>=r(A)+r(B)-1e-4)return false}return true}
const linie=(p,q)=>box(mul(add(p,q),.5),nrm(sub(q,p)),dist(p,q)/2,.001);
// Fläche, die eine Tür beim Öffnen braucht, und die Seite, auf die sie aufgeht (Vorzeichen auf I.n)
function schwenk(o,I){const n=I.ly.length,g=o.swing==='out'?-1:1,f=g>0?I.d[0]:I.d[n];return{g,b:box(C.pt(I,o.t,f+g*o.w/2),I.u,o.w/2,o.w/2)}}
// Türgrösse am Türblatt (Breite über Höhe): je nach Massstab und Zargenart aus Kern oder Modul, immer mit data-tx="o:<id>:w"
const brueche=svg=>[...svg.querySelectorAll('[data-tx^="o:"][data-tx$=":w"]')].filter(t=>!t.closest('[data-innen]')).map(t=>({t,g:t.closest('g'),id:t.getAttribute('data-tx').split(':')[1]}));
const HIND=new Set(['symb','ebk','bib','stair','stuetzen','forms','kamin','moebel']);
// am Bildschirm gezeichnete Apparate, Treppen und Raumstempel als Rechtecke in Metern
function hindernisse(lv){const out=[],svg=C.svg;for(const q of C.M.secs||[])if(q.a&&q.b)out.push({...linie(q.a,q.b),art:'schnitt'});
 // First läuft als Strichpunktlinie durch den obersten Grundriss: keine Zahlenreihe darauf
 {const RG=lv===C.M.levels[C.M.levels.length-1].id&&C.roofGeo?C.roofGeo():null;if(RG&&RG.typ==='sattel'&&!RG.d4f&&isFinite(RG.cm)){const W=(s,c)=>RG.X?[s,c]:[c,s];out.push({...linie(W(RG.s0,RG.cm),W(RG.s1,RG.cm)),art:'schnitt'})}}
 if(!svg||lv!==C.M.cur)return out;const sr=svg.getBoundingClientRect(),VR=C.VROT||0;
 const nimm=(el,art,p=0)=>{const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return;const a=C.S2W(r.left-sr.left-p,r.top-sr.top-p),b=C.S2W(r.right-sr.left+p,r.bottom-sr.top+p);if(VR)return;
  out.push({...box(mul(add(a,b),.5),[1,0],Math.abs(b[0]-a[0])/2,Math.abs(b[1]-a[1])/2),art})};
 for(const e of svg.querySelectorAll('[data-id]')){const id=e.getAttribute('data-id'),k=C.kindOf(id);if(!HIND.has(k))continue;const el=C.findAny(id);if(el&&el.lv&&el.lv!==lv)continue;nimm(e,'ding')}
 for(const r of C.M.rooms){if(r.lv!==lv)continue;const nm=svg.querySelector(`[data-tx="r:${r.id}:name"]`);if(!nm)continue;let g=nm.closest('g[pointer-events="none"]');if(!g||!g.contains(nm)||g.querySelector('[data-id]'))g=nm;nimm(g,'stempel',2)}
 for(const e of svg.querySelectorAll('[data-bdf]'))nimm(e,'ding');
 for(const e of svg.querySelectorAll('text'))if(/[A-Za-z]{2}/.test(e.textContent)&&!e.closest('[data-id],[data-tx],[data-autodim],[data-innen],.hint,.sheet,defs')&&!(e.parentNode.querySelector&&e.parentNode!==svg&&e.parentNode.querySelector('[data-tx^="r:"]')))nimm(e,'text',1);
 for(const {t,g,id} of brueche(svg)){const n=out.length;nimm(g&&g.contains(t)&&!g.getAttribute('data-id')?g:t,'bruch',1);if(out.length>n)out[n].oid=id}
 return out}

/* ---------- Anordnen ---------- */
const HCACHE=new Map();
function sig(lv,HI){const M=C.M,L=x=>x.lv===lv;return JSON.stringify([C.scale,C.massAbst().wand,lv,M.pv,M.av,M.walls.filter(L).map(w=>[w.id,w.type,w.a,w.b,w.ab,w.bg]),M.rooms.filter(L).map(r=>[r.id,r.poly,r.name,r.lp]),
 M.open.map(o=>[o.id,o.wall,o.t,o.w,o.h,o.swing,o.hinge,o.kind]),M.dims.filter(L).map(d=>[d.pts,d.dir,d.base,d.ia]),(M.angs||[]).filter(L).map(a=>[a.r,a.L,a.s]),M.innenAus,HI.map(h=>[Math.round(h.c[0]*10),Math.round(h.c[1]*10),Math.round(h.a*10),Math.round(h.b*10),h.oid])])}
function layout(lv,ohneCache){const HI=hindernisse(lv),s=sig(lv,HI),z=HCACHE.get(lv+'|'+C.scale);if(z&&z.s===s&&z.M===C.M&&!ohneCache)return z.L;C.joints();let L=[];try{L=rechnen(lv,HI)}catch(e){console.warn('innenmass',e)}
 HCACHE.set(lv+'|'+C.scale,{s,L,M:C.M});return L}
const weg=()=>{const s=new Set(C.M.innenAus||[]);for(const d of C.M.dims)for(const k of d.ia||[])s.add(k);for(const a of C.M.angs||[])for(const k of a.ia||[])s.add(k);return s};

function rechnen(lv,HI){const mst=C.scale;if(mst>100)return[];const gross=mst<=50,RR=raeume(lv),pm=C.pm,fs=FS(),out=[],aus=weg();
 const W=C.M.walls.filter(w=>w.lv===lv&&!w.ab),texte=[],linien=[];
 const tueren=[];for(const w of W){const I=infOf(w);for(const o of C.opsOf(w))if(o.kind==='tuer'&&!o.ab)tueren.push({o,w,I,...schwenk(o,I)})}
 const inKette=new Set();
 const kostenText=b0=>{const b=box(b0.c,b0.u,b0.a+LUFT(),b0.b+LUFT());let k=0;for(const t of texte)if(treffen(t,b))k+=6;for(const l of linien)if(treffen(l,b))k+=1.2;for(const h of HI)if(treffen(h,b))k+=h.oid&&inKette.has(h.oid)?0:{stempel:8,bruch:6,schnitt:4,text:5}[h.art]||2.5;for(const t of tueren)if(treffen(t.b,b))k+=1.2;return k};
 const eng=pm(5.5);// zwei gleichlaufende Masslinien nie dicht aufeinander
 const kostenLinie=l=>{let k=0;for(const m of linien)if(Math.abs(cr(m.u,l.u))<SENK&&Math.abs(cr(l.u,sub(m.c,l.c)))<eng&&Math.abs(dot(l.u,sub(m.c,l.c)))<m.a+l.a-.05)k+=6;for(const t of texte)if(treffen(t,l))k+=1.2;for(const h of HI)if(treffen(h,l))k+=h.oid&&inKette.has(h.oid)?0:{stempel:7,bruch:4,schnitt:0,text:1.5}[h.art]??.8;return k};
 const manuell=C.M.dims.filter(d=>d.lv===lv).map(d=>({d,G:C.chainGeo(d)}));
 const handSeg=(u,t0,t1,v0,v1)=>manuell.some(({G})=>{if(Math.abs(cr(G.u,u))>SENK)return false;const s=dot(G.u,u)>0?1:-1,ts=G.ts.map(t=>t*s),v=dot(G.on(0),[-u[1],u[0]]);
  return v>v0-.3&&v<v1+.3&&ts.some((t,i)=>i&&Math.abs(Math.min(t,ts[i-1])-t0)<.004&&Math.abs(Math.max(t,ts[i-1])-t1)<.004)});

 /* 1. Türketten: je Innenwand mit Öffnungen, entlang der Raumkante (nur bis 1:50) */
 const FAM=[];const fam=u=>{const a=mod(Math.atan2(u[1],u[0]),Math.PI/2);let f=FAM.find(x=>{const d=Math.abs(x.a-a);return Math.min(d,Math.PI/2-d)<.0018});if(!f){f={a,L:0};FAM.push(f)}return f};
 for(const R of RR)for(const e of R.E)if(!e.bg)fam(e.u).L+=e.L;
 if(gross)for(const w of W){const I=infOf(w);if(w.bg||istAussen(w))continue;const O=C.opsOf(w).filter(o=>!o.ab&&!aus.has('o:'+o.id));if(!O.length)continue;
  const offen=new Set(O);// jede Öffnung einmal; zuerst die Kante mit den meisten Öffnungen ohne Türflügel
  while(offen.size){let best=null;
   for(const R of RR)for(const e of R.E){if(e.w!==w||e.bg)continue;const s0=dot(sub(e.a,I.a),I.u),s1=dot(sub(e.b,I.a),I.u),lo=Math.min(s0,s1),hi=Math.max(s0,s1);
    const D=[...offen].filter(o=>o.t-o.w/2>lo-.01&&o.t+o.w/2<hi+.01);if(!D.length)continue;const vz=dot(e.n,I.n)>0?1:-1;
    const flgl=D.filter(o=>o.kind==='tuer'&&(o.swing==='out'?-1:1)===vz).length;const alle=C.opsOf(w).filter(o=>!o.ab&&o.t-o.w/2>lo-.01&&o.t+o.w/2<hi+.01).sort((a,b)=>a.t-b.t);
    for(const mm of [6,8,10,13,16,19]){const dd=pm(mm*C.massAbst().wand/15)/* Bürostandard: innen im Verhältnis näher als aussen */,v=(dist2=>add(dist2,mul(e.n,dd)));const P=s=>v(add(e.a,mul(I.u,s-s0)));
     let k=(mm-6)*.12+flgl*1.6-D.length*3;const ts=[lo,...alle.flatMap(o=>[o.t-o.w/2,o.t+o.w/2]),hi];k+=kostenLinie(linie(P(lo),P(hi)));
     for(let i=0;i+1<ts.length;i++)if(ts[i+1]-ts[i]>.004)k+=kostenText(box(add(P((ts[i]+ts[i+1])/2),mul(oben(I.u),fs*.7)),I.u,Math.min(breite(C.fmD(ts[i+1]-ts[i])),ts[i+1]-ts[i])/2,fs/2));
     for(const o of alle)k+=kostenText(box(add(P(o.t),mul(oben(I.u),-fs*.7)),I.u,breite(C.fmD(o.h))/2,fs/2));// Höhe unter der Linie
     if(!best||k<best.k)best={k,e,R,ts,P,D,alle,lo,hi}}}
   if(!best)break;for(const o of best.D){offen.delete(o);inKette.add(o.id)}
   const seg=[];for(let i=0;i+1<best.ts.length;i++){if(best.ts[i+1]-best.ts[i]<.004)continue;const o=best.alle.find(o=>Math.abs(o.t-o.w/2-best.ts[i])<1e-6&&Math.abs(o.t+o.w/2-best.ts[i+1])<1e-6);seg.push({a:best.P(best.ts[i]),b:best.P(best.ts[i+1]),o,art:o?'oeff':'wand'})}
   setzen({art:'kette',keys:best.D.map(o=>'o:'+o.id),u:I.u,seg,tuer:true,pts:best.ts.map(s=>add(best.e.a,mul(I.u,s-(best.e.a?dot(sub(best.e.a,I.a),I.u):0))))})}}

 /* 2. Raumketten: Lichtmasse, bis 1:50 mit den Wandstärken dazwischen */
 for(const F of FAM.sort((a,b)=>b.L-a.L))for(const w90 of [0,1]){const an=F.a+w90*Math.PI/2,u=[Math.cos(an),Math.sin(an)].map(v=>Math.abs(v)<1e-9?0:v),n=[-u[1],u[0]];
  const gesetzt=[];let need=[];for(const R of RR){if(!R.E.some(e=>Math.abs(cr(e.u,u))<SENK||Math.abs(dot(e.u,u))<SENK))continue;
   let S=lichte(R,u);if(!gross&&S.length>1){const g=Math.max(...S.map(s=>(s.t1-s.t0)*(s.v1-s.v0)));S=S.filter(s=>(s.t1-s.t0)*(s.v1-s.v0)>=g*.34)}
   need.push(...S)}
  need=need.filter(s=>!aus.has(s.key)&&!handSeg(u,s.t0,s.t1,s.v0,s.v1)&&(gross||breite(C.fmD(s.t1-s.t0))<s.t1-s.t0));
  while(need.length){let best=null;const V=new Set();const rand=pm((gross?5:3.5)*C.massAbst().wand/15);
   for(const s of need){const r=Math.min(rand,(s.v1-s.v0)/2);for(let v=s.v0+r;v<=s.v1-r+1e-9;v+=.1)V.add(Math.round(v*200)/200);V.add(Math.round((s.v0+s.v1)*100)/200)}
   for(const c of V){const Z=need.filter(s=>{const r=Math.min(rand,(s.v1-s.v0)/2)-.003;return c>s.v0+r-.003&&c<s.v1-r+.003}).sort((a,b)=>a.t0-b.t0);if(!Z.length)continue;
    let G=[[Z[0]]];for(const s of Z.slice(1)){const l=G[G.length-1],x=l[l.length-1];const d=s.t0-x.t1;if(d>-.003&&d<=WANDMAX)l.push(s);else if(d>-.003)G.push([s])}
    for(const g of G){const P=t=>add(mul(u,t),mul(n,c));let k=-g.length*3;for(let i=0;i<g.length;i++){const s=g[i],dw=Math.min(c-s.v0,s.v1-c);
      k+=Math.min(1.5,Math.abs(dw-Math.min(gross?.6:.8,(s.v1-s.v0)/2))*.5)+kostenLinie(linie(P(s.t0),P(s.t1)));const l=C.fmD(s.t1-s.t0);k+=kostenText(box(add(P((s.t0+s.t1)/2),mul(oben(u),fs*.7)),u,breite(l)/2,fs/2))}
     if(!best||k<best.k-1e-9)best={k,g,c,P,voll:k>-g.length*3+4}}}
   if(!best)break;
   // gleiches Mass zwischen denselben Wänden steht schon im Nachbarraum und hier ist kein freier Platz: einmal genügt
   if(best.voll){const tk=out.filter(K=>K.tuer&&Math.abs(cr(K.u,u))<SENK).map(K=>{const a=dot(K.a,u),b=dot(K.b,u);return{t0:Math.min(a,b),t1:Math.max(a,b),v:dot(K.a,n)}});// oder die Türkette misst den Raum schon von Wand zu Wand
    const dop=best.g.filter(s=>gesetzt.some(z=>Math.abs(z.t0-s.t0)<.004&&Math.abs(z.t1-s.t1)<.004)||tk.some(z=>Math.abs(z.t0-s.t0)<.004&&Math.abs(z.t1-s.t1)<.004&&z.v>s.v0-.01&&z.v<s.v1+.01));if(dop.length){need=need.filter(s=>!dop.includes(s));continue}}
   gesetzt.push(...best.g);const g=best.g,seg=[];g.forEach((s,i)=>{if(gross&&i&&s.t0-g[i-1].t1>.004)seg.push({a:best.P(g[i-1].t1),b:best.P(s.t0),art:'dicke'});seg.push({a:best.P(s.t0),b:best.P(s.t1),art:'raum'})});
   setzen({art:'kette',keys:g.map(s=>s.key),u,seg,pts:g.flatMap(s=>[best.P(s.t0),best.P(s.t1)])});need=need.filter(s=>!g.includes(s))}}

 /* 3. Kanten an schiefen Ecken, die keine rechtwinklige Kette misst */
 for(const R of RR)for(const e of R.E){if(e.bg||e.L<.4)continue;const N=R.E.length,v=R.E[(e.i+N-1)%N],x=R.E[(e.i+1)%N],schief=q=>Math.abs(dot(q.u,e.u))>SENK&&!q.bg;if(!schief(v)&&!schief(x))continue;
  const key='k:'+R.r.id+':'+kw(e);if(aus.has(key))continue;const t0=dot(e.a,e.u),t1=t0+e.L,vv=dot(e.a,e.n);if(!gross&&breite(C.fmD(e.L))>e.L)continue;
  if(lichte(R,e.u).some(s=>Math.abs(s.t0-t0)<.004&&Math.abs(s.t1-t1)<.004)||handSeg(e.u,t0,t1,vv,vv+.8))continue;
  if(!gross&&R.A<3)continue;let best=null;
  for(const mm of gross?[6,9,12,16,20]:[4,6,8,11,14]){const o=mul(e.n,pm(mm)),a=add(e.a,o),b=add(e.b,o),k=mm*.05+kostenLinie(linie(a,b))+kostenText(box(add(mul(add(a,b),.5),mul(oben(e.u),fs*.7)),e.u,breite(C.fmD(e.L))/2,fs/2));if(!best||k<best.k)best={k,a,b}}
  setzen({art:'kette',keys:[key],u:e.u,seg:[{a:best.a,b:best.b,art:'kante'}],pts:[e.a,e.b],hilfs:[[e.a,best.a],[e.b,best.b]]})}

 /* 4. Winkel, wo es nicht 90° ist: je Richtungspaar einmal */
 const PA=new Map(),paar=(u1,u2)=>{const a=fam(u1),b=fam(u2);return[FAM.indexOf(a),FAM.indexOf(b)].sort().join('/')};const fertig=new Set();
 for(const a of C.M.angs||[]){if(a.lv!==lv)continue;const P=C.winkel.lagen(a);fertig.add(paar(nrm(sub(P[0].L[1],P[0].L[0])),nrm(sub(P[1].L[1],P[1].L[0]))))}
 for(const R of RR)R.E.forEach((e,i)=>{const v=R.E[(i+R.E.length-1)%R.E.length];if(e.bg||v.bg||!e.w||!v.w||e.w===v.w||e.L<.3||v.L<.3)return;if(Math.abs(dot(e.u,v.u))<=SENK||Math.abs(cr(e.u,v.u))<=SENK)return;
  const inn=Math.PI-Math.atan2(cr(v.u,e.u),dot(v.u,e.u));const p=paar(e.u,v.u),key='w:'+[v.w.id,e.w.id].sort().join(':');
  if(!PA.has(p))PA.set(p,[]);PA.get(p).push({v,e,key,inn:inn/DEG,X:e.a})});
 for(const [p,K] of PA){if(fertig.has(p)||K.some(k=>aus.has(k.key)))continue;let best=null;
  for(const k of K){if(k.inn>180)continue;const d1=mul(k.v.u,-1),d2=k.e.u,m=nrm(add(d1,d2));for(const mm of [9,12,16,20]){const r=pm(mm);if(r>Math.min(k.v.L,k.e.L)*.9)continue;
    const tp=add(k.X,mul(m,r+fs)),q=[-m[1],m[0]],b=box(tp,q,breite('00.0°')/2,fs/2);const c=kostenText(b)+mm*.06+(C.inPoly(tp,k.e.__P||[])?0:0)+(k.inn<30?1:0);if(!best||c<best.c)best={c,k,r,b}}}
  if(!best)continue;const {k,r,b}=best;texte.push(b);out.push({art:'winkel',keys:[k.key],r:[{k:'w',id:k.v.w.id,f:k.v.f},{k:'w',id:k.e.w.id,f:k.e.f}],L:[[k.v.a,k.v.b],[k.e.a,k.e.b]],s:[-1,1],rad:r})}
 return out;

 // Texte festlegen: passt die Zahl nicht in ihr Feld, steht sie unter der Linie (wie im Büroplan)
 function setzen(K){let tief=false;for(const s of K.seg){const l=dist(s.a,s.b);s.t=C.fmD(l);const eng=breite(s.t)>l*1.02&&!s.o;s.unten=eng&&!tief;tief=s.unten;
   if(s.o)s.h=C.fmD(s.o.h);const m=mul(add(s.a,s.b),.5),ob=oben(K.u);texte.push(box(add(m,mul(ob,s.unten?-fs*.7:fs*.7)),K.u,breite(s.t)/2,fs/2));if(s.h)texte.push(box(add(m,mul(ob,-fs*.7)),K.u,breite(s.h)/2,fs/2))}
  const A=K.seg[0].a,B=K.seg[K.seg.length-1].b;linien.push(linie(A,B));K.a=A;K.b=B;out.push(K)}}
// Richtung «über der Linie», so wie dimSeg die Zahl dreht (senkrechte Zahl steht rechts der Linie)
function oben(u){const a=mod(Math.atan2(u[1],u[0])/DEG+90+1e-6,180)-90-1e-6;return[-Math.sin(a*DEG),Math.cos(a*DEG)]}
function istAussen(w){const T=C.WT[w.type];return !!T&&(T.aw||T.layers.some(l=>l[0]==='daemm'))}

/* ---------- Zeichnen: nach dem Kern in den Plan gelegt, vor den gesetzten Ketten ---------- */
let WAHL=null;// gewähltes automatisches Mass: {lv, keys}
const gewaehlt=(K,lv)=>!!(WAHL&&WAHL.lv===lv&&K.keys.join()===WAHL.keys.join());
function kSvg(K,i,on){const c=on?'#0a84ff':'#111';let o='';
 if(K.art==='winkel'){const g=C.winkel.geo(K.L[0],K.L[1],K.s,K.rad);if(!g)return'';const pt=[];for(let j=0;j<=16;j++){const t=g.t1+g.dt*j/16;pt.push(C.W2S(add(g.X,[Math.cos(t)*g.rad,Math.sin(t)*g.rad])).map(v=>v.toFixed(1)).join(','))}
  return `<g data-iawinkel="${g.wert.toFixed(1)}">${C.winkel.angSvg(g,K.L.map(L=>({L})),c,null,true)}<polyline data-iahit="${i}" class="grip" points="${pt.join(' ')}" fill="none" stroke="transparent" stroke-width="12" style="cursor:move"/></g>`}
 for(const s of K.seg){let z=C.dimSeg(s.a,s.b,null,null,c,s.t,s.h||'');
  if(s.unten)z=z.replace(/(<text [^>]*?) y="[-\d.]+"/,(m,a)=>`${a} y="${(Math.max(7,C.T(2.2))*1.05).toFixed(1)}"`);
  z=z.replace(/<line /g,'<line pointer-events="none" ');// Klick geht auf die breite Trefferlinie darunter
  if(s.art==='dicke')z=z.replace('<text ',`<text stroke="#fff" stroke-width="${(Math.max(7,C.T(2.2))*.3).toFixed(1)}" stroke-linejoin="round" paint-order="stroke" `);// Wandstärke lesbar auf der Schraffur
  if(s.o){let k=0;z=z.replace(/<text /g,()=>`<text data-tx="o:${s.o.id}:${k++?'h':'w'}" `)}
  o+=z}
 for(const [p,q] of K.hilfs||[]){const v=nrm(sub(q,p)),a=C.W2S(add(p,mul(v,C.pm(1.5)))),b=C.W2S(add(q,mul(v,C.pm(1.2))));o+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${c}" stroke-width="${C.lw(.1)}"/>`}
 const A=C.W2S(K.a),B=C.W2S(K.b);
 return `<g data-iakette="${K.tuer?'tuer':'raum'}" data-iakey="${K.keys[0]}"><line data-iahit="${i}" class="grip" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="transparent" stroke-width="10" style="cursor:move"/>${o}</g>`}
// Lage im Bild: gleich nach den Aussenmassen, alles Bedienbare (Schnitt, Marken, Hilfsmasse, Griffe) bleibt darüber
const OBEN='[data-b2ed],[data-m2ed],[data-amed],[data-k3ang]';
function einreihen(g,au){const L=[...C.svg.children];au.after(g);
 let nach=g;for(const e of L)if((e.matches(OBEN)||e.querySelector(OBEN))&&(e.compareDocumentPosition(g)&Node.DOCUMENT_POSITION_FOLLOWING)){nach.after(e);nach=e}}
// Wem gilt der Klick? Zahl unter der breiten Trefferlinie des Schnitts: der Zahl. Masslinie über einer Marke oder einem Griff: der Marke. Rechtsklick auf eine Masslinie: dem Bauteil darunter.
const MARKE='[data-ka],[data-detref],[data-grip],[data-ed],[data-door],[data-zg],'+OBEN;
// Dachkante gleich neben einer Aussenkette: der Klick gilt dem Dach, ausser er trifft die Masslinie genau (2 px)
function genau(e,l){const m=l.getScreenCTM(),P=k=>new DOMPoint(+l.getAttribute('x'+k),+l.getAttribute('y'+k)).matrixTransform(m),a=P(1),b=P(2),dx=b.x-a.x,dy=b.y-a.y;return Math.abs(dx*(e.clientY-a.y)-dy*(e.clientX-a.x))/(Math.hypot(dx,dy)||1)<=2}
// Möbel/Küche unter einem Innenmass: das gewählte lässt sich immer anfassen, ein nicht gewähltes, wenn der Klick die Masslinie nicht genau trifft
function symVor(x,e,t){const s=t.closest('[data-iahit]')&&x.closest('[data-sym]'),d=s&&x.closest('[data-id]');return !!d&&(d.dataset.id===C.sel||t.tagName==='line'&&!genau(e,t))}
H.start.push(()=>H.down.unshift(e=>{const t=e.target;if(C.tool!=='sel'||!imPlan()||!t||!t.closest)return false;const inn=!!t.closest('[data-innen],[data-akhit]'),da=()=>document.elementsFromPoint(e.clientX,e.clientY),ziel=x=>{if(x)Object.defineProperty(e,'target',{value:x,configurable:true})};
 if(e.button===2&&inn)ziel(da().find(x=>!x.closest('[data-innen],[data-akhit]')));
 else if(e.button===0&&inn&&t.closest('[data-iahit],[data-akhit]'))ziel(da().find(x=>!x.closest('[data-innen],[data-akhit]')&&(x.closest(MARKE)||x.closest('[data-id="DACH"]')&&t.closest('[data-akhit]')&&!genau(e,t)||symVor(x,e,t))));
 else if(e.button===0&&t.closest('[data-sec]')&&t.tagName!=='text')ziel(da().find(x=>x.tagName==='text'&&x.closest('[data-innen]')));
 return false}));
// Rechtsklick und Darüberfahren meinen das Bauteil unter dem Mass
(H.hitPick=H.hitPick||[]).unshift(e=>{if(!e||e.clientX==null||!imPlan())return undefined;if(e.button===0&&/down$/.test(e.type||'')){const t=e.target;if(!t||!t.closest)return undefined;if(t.closest('.d4hit'))return'DACH';const s=Object.hasOwn(e,'target')&&t.closest('[data-sym]')&&t.closest('[data-id]');return s?s.dataset.id:undefined}const L=document.elementsFromPoint(e.clientX,e.clientY);if(!L[0]||!L[0].closest('[data-innen],[data-akhit]'))return undefined;
 const x=L.find(y=>!y.closest('[data-innen],[data-akhit]')),g=x&&x.closest('[data-id]');return g?g.dataset.id:null});
let VOR=null;// Ketten mit übernommenen Massen beim letzten Zeichnen (gelöscht → bleiben weg)
function merken(){const m=new Map();for(const x of [...C.M.dims,...(C.M.angs||[])])if(x.ia)m.set(x.id,x.ia);VOR={M:C.M,m}}
H.planPost.push(lv=>{try{lv=lv||C.M.cur;if(C.M.dims.some(d=>d.auto))C.M.dims=C.M.dims.filter(d=>!d.auto);// frühere feste Innenmasse: ersetzt durch die laufenden
 if(!C.inVP)merken();
 const au=C.svg.querySelector('[data-autodim]');if(!au||!C.chains)return;
 const L=layout(lv);if(!L.length)return;const g=document.createElementNS(NS,'g');g.setAttribute('data-innen','1');g.innerHTML=L.map((K,i)=>kSvg(K,i,gewaehlt(K,lv))).join('');einreihen(g,au);// über der breiten Trefferlinie des Schnitts, sonst ist die Zahl nicht anklickbar
 // Türen in einer Kette tragen Breite und Höhe dort: nicht nochmals am Türblatt
 const drin=new Set(L.filter(K=>K.tuer).flatMap(K=>K.seg.filter(s=>s.o).map(s=>s.o.id)));
 for(const {t,g,id} of brueche(C.svg)){if(!drin.has(id)||!g)continue;const h=g.querySelector(`[data-tx="o:${id}:h"]`);if(g.contains(t))for(const x of [...g.children])if(x.tagName==='line')x.remove();t.remove();if(h)h.remove()}
}catch(e){console.warn('innenmass',e)}});

/* ---------- Bedienen: anklicken, ziehen, löschen ---------- */
let ZUG=null;
const imPlan=()=>C.viewMode==='plan'&&!C.inVP;
H.down.unshift(e=>{if(WAHL&&e.button===0&&!(e.target&&e.target.closest&&e.target.closest('[data-iahit]')))WAHL=null;return false});
// zuhinterst: was gerade gesetzt oder gezogen wird (Möbel, Symbol, Detail …), geht dem Mass vor
H.down.push((e,p)=>{const h=e.target&&e.target.closest&&e.target.closest('[data-iahit]');if(!h||e.button!==0||C.tool!=='sel'||!imPlan())return false;
 const K=layout(C.M.cur)[+h.dataset.iahit];if(!K)return false;C.select(null);WAHL={lv:C.M.cur,keys:K.keys};ZUG={K,p0:p,el:null};C.renderPlan();
 C.say(K.art==='winkel'?'Winkel gewählt: ziehen = anderer Ort, Entf = weg.':'Innenmass gewählt: ziehen = anderer Ort, Entf = weg. Zahl anklicken = Mass ändern.');return true});
function fest(K,lv){// automatisches Mass → bleibendes Element am gleichen Ort
 if(K.art==='winkel'){const el={id:C.nid('MW'),lv,r:K.r,s:K.s.slice(),rad:+K.rad.toFixed(4),L:K.L.map(l=>l.map(q=>q.slice())),ia:K.keys.slice()};if(!C.M.angs)C.M.angs=[];C.M.angs.push(el);return el}
 const el={id:C.nid('D'),lv,pts:K.pts.map(q=>q.slice()),dir:K.u.slice(),base:K.a.slice(),ia:K.keys.slice()};C.M.dims.push(el);return el}
H.move.unshift((e,p)=>{if(!ZUG)return false;if(!(e.buttons&1)){ZUG=null;return false}if(!ZUG.el){if(dist(p,ZUG.p0)*C.pv.s<4)return true;ZUG.el=fest(ZUG.K,C.M.cur);ZUG.b0=ZUG.el.base;WAHL=null;C.sel=ZUG.el.id}
 const el=ZUG.el;if(ZUG.K.art==='winkel'){const S=C.winkel.sektor(el.L[0],el.L[1],p);if(S){el.s=S.s;el.rad=+S.rad.toFixed(4)}}
 else{const n=[-el.dir[1],el.dir[0]],o=Math.round((dot(ZUG.b0,n)+dot(sub(p,ZUG.p0),n))/C.gs())*C.gs();el.base=add(mul(el.dir,dot(ZUG.b0,el.dir)),mul(n,o));H.dimPos.forEach(f=>f(el,el,p))}
 C.renderPlan();return true});
H.up.unshift(()=>{if(!ZUG)return false;const z=ZUG;ZUG=null;if(z.el){if(z.K.art!=='winkel')H.dimSet.forEach(f=>f(z.el));C.commit();C.say('Mass verschoben und festgehalten. Es läuft mit der Wand mit. Ctrl+Z holt zurück.')}return true});
const ausblenden=keys=>{C.M.innenAus=[...new Set([...(C.M.innenAus||[]),...keys])]};
H.keys.unshift((e,k)=>{if(!WAHL||!imPlan())return false;if(k==='escape'){WAHL=null;C.renderPlan();return true}
 if(k==='delete'||k==='backspace'){const n=WAHL.keys;WAHL=null;ausblenden(n);C.commit();C.say('Innenmass gelöscht, es kommt nicht wieder. Ctrl+Z holt zurück.');return true}return false});
// Zurückholen (Befehl «innenmasse», Rechtsklick im Plan)
const lvKeys=lv=>{const R=new Set(C.M.rooms.filter(r=>r.lv===lv).map(r=>r.id)),W=new Set(C.M.walls.filter(w=>w.lv===lv).map(w=>w.id)),O=new Set(C.M.open.filter(o=>W.has(o.wall)).map(o=>o.id));
 return k=>{const [a,x]=k.split(':');return a==='o'?O.has(x):a==='w'?W.has(x):R.has(x)}};
function zurueck(lv){const f=lvKeys(lv),v=(C.M.innenAus||[]).length;C.M.innenAus=(C.M.innenAus||[]).filter(k=>!f(k));if(!C.M.innenAus.length)delete C.M.innenAus;return v-(C.M.innenAus||[]).length}
function alleWeg(lv){const L=layout(lv);ausblenden(L.flatMap(K=>K.keys));return L.length}
H.ctxLeer=H.ctxLeer||[];H.ctxLeer.push(()=>{if(!imPlan())return[];const f=lvKeys(C.M.cur),n=(C.M.innenAus||[]).filter(f).length;return n?[{t:'Gelöschte Innenmasse zurückholen',f:()=>{zurueck(C.M.cur);C.commit();C.say('Innenmasse wieder da.')}}]:[]});

/* ---------- Gesetzte Ketten laufen mit ---------- */
// Linien einer Wand: Schichtgrenzen k = 0…n, Achse 'a'
const off=(I,k)=>k==='a'?0:I.d[k];
function bezug(p,W,O){for(const o of O){const w=W.get(o.wall);if(!w)continue;const I=infOf(w),v=sub(p,I.a),s=dot(v,I.u),d=dot(v,I.n);if(Math.abs(d)>I.T/2+.003)continue;for(const q of [-1,1])if(Math.abs(s-o.t-q*o.w/2)<.003)return{o:o.id,q,d:+d.toFixed(5)}}
 const T=[];for(const w of W.values()){if(w.bg)continue;const I=infOf(w),v=sub(p,I.a),s=dot(v,I.u),d=dot(v,I.n);if(s<-I.T-.6||s>I.L+I.T+.6)continue;for(const k of [...I.d.keys(),'a'])if(Math.abs(d-off(I,k))<.002){T.push({w,I,k});break}}
 for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)if(Math.abs(cr(T[i].I.u,T[j].I.u))>.05)return{x:[[T[i].w.id,T[i].k],[T[j].w.id,T[j].k]]};
 return T.length?{l:[T[0].w.id,T[0].k]}:null}
function lage(r,q,W,O){if(!r)return null;if(r.o){const o=O.find(x=>x.id===r.o),w=o&&W.get(o.wall);return w?C.pt(infOf(w),o.t+r.q*o.w/2,r.d):null}
 const L=(r.x||[r.l]).map(([id,k])=>{const w=W.get(id);if(!w)return null;const I=infOf(w);if(off(I,k)===undefined)return null;return{p:add(I.a,mul(I.n,off(I,k))),u:I.u,n:I.n}});if(L.some(l=>!l))return null;
 if(L.length===1)return add(q,mul(L[0].n,dot(sub(L[0].p,q),L[0].n)));const den=cr(L[0].u,L[1].u);if(Math.abs(den)<.02)return null;return add(L[0].p,mul(L[0].u,cr(sub(L[1].p,L[0].p),L[1].u)/den))}
const gleich=(A,B)=>!!A&&!!B&&A.length===B.length&&A.every((p,i)=>dist(p,B[i])<1e-6);
H.vorCommit=H.vorCommit||[];
H.vorCommit.push(()=>{const M=C.M;
 // übernommenes Mass gelöscht → das automatische kommt nicht wieder
 if(VOR&&VOR.M===M){const da=new Set([...M.dims,...(M.angs||[])].flatMap(x=>x.ia||[])),n=[];for(const k of [...VOR.m.values()].flat())if(!da.has(k))n.push(k);if(n.length)ausblenden(n)}
 if(!M.dims.length)return;C.joints();
 for(const d of M.dims){C.chainNorm(d);const W=new Map(M.walls.filter(w=>w.lv===d.lv).map(w=>[w.id,w])),O=M.open.filter(o=>W.has(o.wall));
  if(!d._r||!gleich(d._rp,d.pts)){d._r=d.pts.map(p=>bezug(p,W,O));const w=[...W.values()].find(w=>{const u=infOf(w).u;return Math.abs(cr(u,d.dir))<.001||Math.abs(dot(u,d.dir))<.001});if(w){const I=infOf(w);d._rd=[w.id,+Math.round(Math.atan2(cr(I.u,d.dir),dot(I.u,d.dir))/(Math.PI/2))]}else delete d._rd}
  else{const P=d.pts.map((q,i)=>lage(d._r[i],q,W,O)||q);
   if(!gleich(P,d.pts)){const m=mul(P.reduce((s,q,i)=>add(s,sub(q,d.pts[i])),[0,0]),1/P.length);
    const w=d._rd&&W.get(d._rd[0]);if(w){const a=Math.atan2(infOf(w).u[1],infOf(w).u[0])+d._rd[1]*Math.PI/2,u=[Math.cos(a),Math.sin(a)];if(Math.abs(cr(u,d.dir))>1e-6){// Wand gedreht: Kette dreht mit, Abstand zum Schwerpunkt bleibt
      const z=mul(d.pts.reduce(add,[0,0]),1/d.pts.length),n0=[-d.dir[1],d.dir[0]],ab=dot(sub(d.base,z),n0);d.base=add(add(z,m),mul([-u[1],u[0]],ab));d.dir=u;d.pts=P;d._rp=P.map(q=>q.slice());continue}}
    const n=[-d.dir[1],d.dir[0]];d.base=add(d.base,mul(n,dot(m,n)));d.pts=P}}
  d._rp=d.pts.map(q=>q.slice())}});

/* ---------- Werkzeug Vermassen: Kette folgt der schrägen Wand ---------- */
H.dimPos.unshift((D,self,p)=>{if(self||D!==C.dimPlace||D.fixed||!p||D.pts.length<2)return;const W=C.M.walls.filter(w=>w.lv===C.M.cur&&!w.bg),q=D.pts,v=sub(q[q.length-1],q[0]),l=len(v);if(l<.01)return;let u=null;
 const nah=w=>{const I=infOf(w);return q.some(x=>{const r=sub(x,I.a),s=dot(r,I.u);return Math.abs(dot(r,I.n))<I.T/2+.01&&s>-I.T&&s<I.L+I.T})};
 const S=W.filter(w=>{const x=infOf(w).u;return Math.min(Math.abs(x[0]),Math.abs(x[1]))>SENK&&nah(w)});
 for(const w of S){const x=infOf(w).u,n=[-x[1],x[0]];// alle Punkte an dieser Flucht oder Strecke rechtwinklig dazu
  if(Math.abs(cr(x,v))/l<.004||Math.abs(dot(x,v))/l<.004){u=Math.abs(cr(x,v))/l<.004?x:n;break}}
 if(!u&&S.length&&W.filter(nah).every(w=>S.includes(w))){const x=infOf(S[0]).u,n=[-x[1],x[0]],e=a=>{const t=q.map(z=>dot(z,a)),m=dot(p,a);return Math.max(Math.min(...t)-m,m-Math.max(...t),0)};u=e(n)>=e(x)?x:n}
 // zwei Punkte schräg zueinander, Maus dazwischen: direkte Länge
 if(!u&&q.length===2&&Math.abs(v[0])>.05&&Math.abs(v[1])>.05){const in_=i=>p[i]>Math.min(q[0][i],q[1][i])&&p[i]<Math.max(q[0][i],q[1][i]);if(in_(0)&&in_(1))u=nrm(v)}
 if(!u)return;D.dir=u.slice();const n=[-u[1],u[0]];D.base=mul(n,dot(p,n))});

/* ---------- DXF: Innenketten und Winkel ---------- */
H.dxf=H.dxf||[];H.dxf.push((lv,{LN,TX,O,pre})=>{const l=pre+'MASS',tk=(q,u)=>{const v=mul(nrm(add(u,[-u[1],u[0]])),.08);LN(l,O(add(q,v)),O(sub(q,v)))};
 const winkel=(L,s,rad)=>{const g=C.winkel.geo(L[0],L[1],s,rad);if(!g)return;const N=Math.max(6,Math.ceil(Math.abs(g.dt)/DEG/6)),P=t=>add(g.X,[Math.cos(t)*rad,Math.sin(t)*rad]);for(let i=0;i<N;i++)LN(l,O(P(g.t1+g.dt*i/N)),O(P(g.t1+g.dt*(i+1)/N)));
  const m=g.t1+g.dt/2;TX(l,O(add(g.X,mul([Math.cos(m),Math.sin(m)],rad+.12))),.12,(Math.round(g.wert*10)/10).toFixed(1)+'%%d')};
 for(const a of C.M.angs||[])if(a.lv===lv.id)winkel(C.winkel.lagen(a).map(x=>x.L),a.s,a.rad);
 if(!C.chains)return;for(const K of layout(lv.id)){if(K.art==='winkel'){winkel(K.L,K.s,K.rad);continue}LN(l,O(K.a),O(K.b));tk(K.seg[0].a,K.u);
  for(const s of K.seg){tk(s.b,K.u);const m=mul(add(s.a,s.b),.5),ob=oben(K.u);TX(l,O(add(m,mul(ob,s.unten?-.18:.06))),.12,s.t);if(s.h)TX(l,O(add(m,mul(ob,-.18))),.12,s.h)}}});

H.innenmasse=lv=>{zurueck(lv);HCACHE.clear();return layout(lv).filter(K=>K.art==='kette').length};H.innenWeg=alleWeg;
C.innenmass={layout,hind:hindernisse,zurueck,alleWeg,oben,get wahl(){return WAHL}};
