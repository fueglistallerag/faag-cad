// mod:vorhang – Vorhangfassade als eigenes, einstellbares Bauteil vor einer Aussenwand.
// Christian 12.2026: «Vorhangfassade finde ich ein komisches Element, du müsstest irgendetwas definieren oder einstellen können,
// was es genau ist. Ich kann nicht so eine Fassade vorne anhängen.»
// Arten: Pfosten-Riegel (Glas), Elementfassade, hinterlüftete Bekleidung (Holzschalung, Faserzement, Metall), Glasbrüstung.
// Anhängen: Rechtsklick auf eine Aussenwand › «Vorhangfassade davor …», oder Werkzeug (Zeichnen › Vorhangfassade): zwei Punkte
// entlang der Fassade. Die Fassade folgt der Wand (Länge, Ecken), Höhe über wählbar viele Geschosse, sitzt aussen vor der Dämmung
// (Abstand = Hinterlüftung); bei Bekleidungen ersetzt sie den Aussenputz. Ändern: Rechtsklick › «Art und Raster …» oder Klick auf
// den Rastertext im Plan («PR 1.25/1.50»). Darstellung: Grundriss 1:100 Linie mit Pfostenpunkten, 1:50 Profile geschnitten und Glas,
// Fassade mit Raster/Glas/Paneel/Fugenbild, Schnitt geschnitten, 3D mit Profilen und Glas.
// Der alte Wandtyp VF (mod/team.js) bleibt für bestehende Modelle.
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const esc=s=>C.esc(String(s)),f2=v=>(+v).toFixed(2),cmv=v=>Math.round(v*1000)/10,$=s=>document.querySelector(s);
const SEL='#0a84ff';

/* ---------- Arten ---------- */
const ART={
 pr:{name:'Pfosten-Riegel-Fassade (Glas)',kurz:'PR',fam:'glas',d:{ax:1.25,az:1.5,pb:.05,pt:.15,fill:'glas',abst:.05,uk:'Stahlkonsolen an der Decke'}},
 el:{name:'Elementfassade',kurz:'EF',fam:'glas',d:{ax:1.5,az:0,pb:.08,pt:.18,fill:'glas',abst:.05,uk:'Konsolen an der Deckenstirn'}},
 holz:{name:'Holzschalung hinterlüftet',kurz:'HS',fam:'bekl',d:{ax:.14,az:0,pb:.01,pt:.024,fill:'holz',abst:.04,uk:'Lattung/Konterlattung Holz'}},
 fz:{name:'Faserzement hinterlüftet',kurz:'FZ',fam:'bekl',d:{ax:1.25,az:1.4,pb:.008,pt:.012,fill:'fz',abst:.05,uk:'Alu-Unterkonstruktion'}},
 met:{name:'Metallbekleidung hinterlüftet',kurz:'MB',fam:'bekl',d:{ax:.43,az:0,pb:.025,pt:.02,fill:'metall',abst:.04,uk:'Alu-Unterkonstruktion'}},
 gb:{name:'Glasbrüstung',kurz:'GB',fam:'gb',d:{ax:1.0,az:1.0,pb:.04,pt:.04,fill:'glas',abst:.1,uk:'Punkthalter Edelstahl'}}};
const UKS={glas:['Stahlkonsolen an der Decke','Konsolen an der Deckenstirn','Alu-Konsolen','Pfosten auf Decke gestellt'],bekl:['Lattung/Konterlattung Holz','Alu-Unterkonstruktion','Holz-UK mit Distanzschrauben'],gb:['Punkthalter Edelstahl','Klemmprofil an Deckenstirn']};
const FILLS={glas:[['glas','Glas'],['paneel','Paneel opak'],['bruest','Glas, Brüstung opak']],gb:[['glas','Glas (VSG)']]};
const FCOL={glas:'#d6ecf8',paneel:'#c9ccd0',holz:'#e8cfa0',fz:'#c4c6c3',metall:'#9aa3ab'};
const fam=V=>(ART[V.art]||ART.pr).fam;
const lab=V=>{const A=ART[V.art]||ART.pr;return A.kurz+' '+f2(V.ax)+(fam(V)==='gb'?' H '+f2(V.az):V.az>0?'/'+f2(V.az):'')};

/* ---------- Bauteilart ---------- */
C.KINDS.push('vorh');C.XK.push({k:'vorh',pre:'VH',name:'Vorhangfassaden'});
H.start.push(()=>{const M=C.M;if(!M.store)return;if(!M.store.vorh)M.store.vorh=[];if(!M.vorh)M.vorh=M.store.vorh});
const list=()=>C.M.vorh||[];
const isMine=id=>!!id&&/^VH\d+$/.test(id);
const lvIdx=id=>C.M.levels.findIndex(l=>l.id===id);

/* ---------- Geometrie ---------- */
// s entlang der Wandachse, d quer (aussen = Seite der letzten Schicht, d<0)
function geo(V){const w=C.M.walls.find(x=>x.id===V.wall);if(!w)return null;const I=C.infC.get(w.id)||C.info(w),n=I.ly.length,dO=I.d[n];
 let e0=0,e1=I.L;const Jw=C.J&&C.J.get(w.id);const off=(+V.abst||0)+(+V.pt||0);
 if(Jw&&Jw[0]&&Jw[1]){e0=Jw[0].lay[n-1][1];e1=Jw[1].lay[n-1][1];
  if(Jw[0].kind!=='free'&&Jw[0].kind!=='cont')e0+=e0<-1e-4?-off:e0>1e-4?off:0;
  if(Jw[1].kind!=='free'&&Jw[1].kind!=='cont')e1+=e1>I.L+1e-4?off:e1<I.L-1e-4?-off:0}
 let s0=e0,s1=e1;if(V.a0!=null&&V.a1!=null){s0=Math.max(e0,Math.min(V.a0,V.a1));s1=Math.min(e1,Math.max(V.a0,V.a1))}
 if(s1-s0<.1)return null;
 const li=Math.max(0,lvIdx(w.lv)),lvs=C.M.levels.slice(li,li+Math.max(1,+V.nlv||1));
 const dA=dO-(+V.abst||0),dB=dA-(+V.pt||.02);
 return{w,I,s0,s1,dO,dA,dB,lvs,z0:lvs[0].z,z1:lvs[lvs.length-1].z+lvs[lvs.length-1].h}}
const Q=(G,a,b,dA,dB)=>[C.pt(G.I,a,dA),C.pt(G.I,b,dA),C.pt(G.I,b,dB),C.pt(G.I,a,dB)];
function posts(G,V){const L=G.s1-G.s0,n=Math.max(1,Math.round(L/Math.max(.05,+V.ax||1)));return Array.from({length:n+1},(_,i)=>G.s0+L*i/n)}
// Riegel (z) je Geschoss; Glasbrüstung: Unterkante/Oberkante je Geschoss
function rails(G,V){const z=[];for(const lv of G.lvs){if(fam(V)==='gb'){z.push(lv.z);continue}const m=V.az>0?Math.max(1,Math.round(lv.h/V.az)):1;for(let j=0;j<m;j++)z.push(lv.z+lv.h*j/m);if(V.fill==='bruest'&&!z.some(q=>Math.abs(q-(lv.z+.9))<.2))z.push(lv.z+.9)}
 z.push(G.z1);return[...new Set(z.map(v=>Math.round(v*1000)/1000))].sort((a,b)=>a-b)}
// Öffnungen der Wände dahinter (alle überdeckten Geschosse), in s/z der Fassade
function holes(G){const out=[],I=G.I;for(const lv of G.lvs)for(const w of C.M.walls.filter(x=>x.lv===lv.id)){const J=C.infC.get(w.id)||C.info(w);if(Math.abs(cr(I.u,J.u))>.03||dot(I.n,J.n)<0)continue;
  const dl=dot(sub(C.pt(J,0,J.d[J.ly.length]),I.a),I.n);if(Math.abs(dl-G.dO)>.06)continue;
  for(const o of C.opsOf(w)){const s=dot(sub(C.pt(J,o.t,0),I.a),I.u),a=Math.max(G.s0,s-o.w/2),b=Math.min(G.s1,s+o.w/2);if(b-a>.02)out.push({a,b,za:lv.z+(o.sill||0),zb:lv.z+(o.sill||0)+o.h})}}
 return out}
const span=V=>{const G=geo(V);return G?G.lvs.map(l=>l.id):[]};

/* ---------- Grundriss ---------- */
const angOf=u=>{let a=Math.atan2(-u[1],u[0])*180/Math.PI;if(a>90)a-=180;if(a<=-90)a+=180;return a};
H.planDraw.push(lv=>{let o='';const lw=C.lw,big=C.scale<=50;
 for(const V of list()){if(!span(V).includes(lv))continue;const G=geo(V);if(!G)continue;const isS=C.sel===V.id||C.hl.has(V.id),col=isS?SEL:'#111',F=fam(V);
  const PG=(P,fill,st,wd,ex='')=>`<polygon points="${C.PL(P)}" fill="${fill}" stroke="${st}" stroke-width="${wd}"${ex} pointer-events="none"/>`;
  const LN=(a,b,wd,c=col)=>{const p=C.W2S(a),q=C.W2S(b);return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${c}" stroke-width="${wd}" pointer-events="none"/>`};
  let s=`<polygon points="${C.PL(Q(G,G.s0,G.s1,G.dO,G.dB-.03))}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.5:.01}" stroke="none"/>`;// Trefferfläche
  if(F==='bekl'){const fc=FCOL[V.fill]||'#ddd';
   if(big){// Lattung geschnitten (alle 60 cm), Hinterlüftung, Bekleidung
    for(let x=G.s0+.1;x<G.s1-.05;x+=.6)s+=PG(Q(G,x,x+.05,G.dO,G.dA),'#e8cfa0','#555',lw(.13));
    s+=PG(Q(G,G.s0,G.s1,G.dA,G.dB),fc,col,lw(.25))}
   else s+=LN(C.pt(G.I,G.s0,G.dB),C.pt(G.I,G.s1,G.dB),lw(.35))+LN(C.pt(G.I,G.s0,G.dA),C.pt(G.I,G.s1,G.dA),lw(.13));
  }else{const P=posts(G,V),pb=Math.max(.02,+V.pb||.05),dg=F==='gb'?(G.dA+G.dB)/2:G.dB+.025;
   if(big){s+=PG(Q(G,G.s0,G.s1,dg+.012,dg-.012),FCOL.glas,col,lw(.13));
    for(const x of P){const a=Math.max(G.s0,x-pb/2),b=Math.min(G.s1,x+pb/2);
     if(V.art==='el'&&x>G.s0+1e-6&&x<G.s1-1e-6){s+=PG(Q(G,x-pb/2,x-.005,G.dA,G.dB),'#333',col,lw(.25))+PG(Q(G,x+.005,x+pb/2,G.dA,G.dB),'#333',col,lw(.25))}
     else s+=PG(Q(G,a,b,F==='gb'?dg+pb/2:G.dA,F==='gb'?dg-pb/2:G.dB),'#333',col,lw(.25))}}
   else{s+=LN(C.pt(G.I,G.s0,dg),C.pt(G.I,G.s1,dg),lw(.25));const r=Math.max(pb,C.pm(.6))/2;for(const x of P){const c=C.pt(G.I,x,dg);s+=PG([[c[0]-r,c[1]-r],[c[0]+r,c[1]-r],[c[0]+r,c[1]+r],[c[0]-r,c[1]+r]],col,'none',0)}}}
  o+=`<g data-id="${V.id}">${s}</g>`;
  // Rastertext, anklickbar
  const fs=C.T(big?2:1.8);if(fs>=4){const m=C.W2S(C.pt(G.I,(G.s0+G.s1)/2,G.dB-C.pm(2.2))),t=lab(V);
   o+=`<text data-vhl="${V.id}" transform="translate(${m[0].toFixed(1)},${m[1].toFixed(1)}) rotate(${angOf(G.I.u)})" font-size="${fs}" font-family="${C.FONT}" fill="${isS?SEL:'#1f4e79'}" text-anchor="middle" dominant-baseline="middle" style="cursor:pointer" text-decoration="underline">${esc(t)}</text>`}}
 // Werkzeug: Vorschau
 if(C.tool==='vorh'&&T0&&CUR){const G=geo({wall:T0.w,a0:T0.s,a1:T0.proj(CUR),abst:.05,pt:.15,nlv:1});if(G)o+=`<polygon points="${C.PL(Q(G,G.s0,G.s1,G.dA,G.dB))}" fill="rgba(10,132,255,.15)" stroke="${SEL}" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"/>`}
 return o});

/* ---------- Fassade und Schnitt ---------- */
function facing(G,E){const nO=mul(G.I.n,-1);return dot(nO,E.v)<-.5}
H.elevDraw.push(D=>{if(!D||!D.E||D.E.cut)return'';const E=D.E,U=q=>dot(sub(q,E.O),E.u);let o='';const lw=C.lw;
 for(const V of list()){const G=geo(V);if(!G||!facing(G,E))continue;const F=fam(V),isS=C.sel===V.id,stc=isS?SEL:'#222';
  const uu=s=>U(C.pt(G.I,s,G.dB)),ua=Math.min(uu(G.s0),uu(G.s1)),ub=Math.max(uu(G.s0),uu(G.s1)),dir=uu(G.s1)>uu(G.s0)?1:-1;
  const R=(a,b,za,zb,f,sw,ex='')=>{const p=C.W2S([Math.min(a,b),Math.max(za,zb)]),q=C.W2S([Math.max(a,b),Math.min(za,zb)]);return `<rect x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" width="${(q[0]-p[0]).toFixed(1)}" height="${(q[1]-p[1]).toFixed(1)}" fill="${f}" stroke="${stc}" stroke-width="${lw(sw)}"${ex}/>`};
  const LZ=(a,za,b,zb,sw)=>{const p=C.W2S([a,za]),q=C.W2S([b,zb]);return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`};
  let s='';
  if(F==='bekl'){const HO=holes(G).map(h=>({a:Math.min(uu(h.a),uu(h.b)),b:Math.max(uu(h.a),uu(h.b)),za:h.za,zb:h.zb}));
   const rp=(a,b,za,zb)=>{const p=C.W2S([a,za]),q=C.W2S([b,zb]);return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}H${q[0].toFixed(1)}V${q[1].toFixed(1)}H${p[0].toFixed(1)}Z`};
   const path=rp(ua,ub,G.z0,G.z1)+HO.map(h=>rp(h.a,h.b,h.za,h.zb)).join('');const cid='vhc'+V.id;
   s+=`<clipPath id="${cid}"><path d="${path}" clip-rule="evenodd"/></clipPath><path d="${path}" fill="${FCOL[V.fill]||'#ddd'}" fill-rule="evenodd" stroke="${stc}" stroke-width="${lw(.25)}"/>`;
   let d='';const ax=Math.max(.05,+V.ax||.14);if(V.art!=='fz'||ax>0)for(let x=ua+ax;x<ub-1e-3;x+=ax){d+=LZ(x,G.z0,x,G.z1);if(V.art==='met')d+=LZ(x+.02,G.z0,x+.02,G.z1)}
   if(V.az>0)for(const lv of G.lvs){const m=Math.max(1,Math.round(lv.h/V.az));for(let j=1;j<=m;j++){const z=lv.z+lv.h*j/m;if(z<G.z1-1e-3)d+=LZ(ua,z,ub,z)}}
   s+=`<path d="${d}" clip-path="url(#${cid})" fill="none" stroke="#333" stroke-width="${lw(V.art==='holz'?.1:.13)}"/>`;
  }else{const P=posts(G,V).map(uu),Z=rails(G,V),pb=Math.max(.02,+V.pb||.05);
   if(F==='gb'){for(const lv of G.lvs){const za=lv.z,zb=lv.z+(+V.az||1);s+=R(ua,ub,za,zb,FCOL.glas,.18,' fill-opacity=".85"');for(const x of P)s+=R(x-pb/2,x+pb/2,za,zb,'#666',.13);s+=R(ua,ub,zb-.04,zb,'#666',.13)}}
   else{for(let k=0;k<Z.length-1;k++){const za=Z[k],zb=Z[k+1],lv=G.lvs.find(l=>za>=l.z-1e-6&&za<l.z+l.h-1e-6),op=V.fill==='paneel'||(V.fill==='bruest'&&lv&&za<lv.z+.89);s+=R(ua,ub,za,zb,op?FCOL.paneel:FCOL.glas,.13)}
    for(const x of P){if(V.art==='el'&&Math.abs(x-ua)>1e-6&&Math.abs(x-ub)>1e-6){s+=R(x-pb/2,x-.005,G.z0,G.z1,'#555',.13)+R(x+.005,x+pb/2,G.z0,G.z1,'#555',.13)}else s+=R(Math.max(ua,x-pb/2),Math.min(ub,x+pb/2),G.z0,G.z1,'#555',.13)}
    for(const z of Z){const za=Math.max(G.z0,Math.min(G.z1-pb,z-pb/2));s+=R(ua,ub,za,za+pb,'#555',.13)}}
   s+=R(ua,ub,G.z0,G.z1,'none',.35)}
  // Rastertext in der Fassade
  const fs=C.T(2),c=C.W2S([(ua+ub)/2,G.z1]);if(fs>=4)s+=`<text data-vhl="${V.id}" x="${c[0].toFixed(1)}" y="${(c[1]-fs*.7).toFixed(1)}" font-size="${fs}" font-family="${C.FONT}" text-anchor="middle" fill="${isS?SEL:'#1f4e79'}" style="cursor:pointer" text-decoration="underline">${esc(lab(V))}</text>`;
  o+=`<g data-vhe="${V.id}" pointer-events="visiblePainted">${s}</g>`}
 return o});
// Schnitt: geschnittene Profile, Glas, Bekleidung, Lattung, Konsolen
H.elevData.push(({E,cuts,ivCut})=>{if(!E.cut)return;
 for(const V of list()){const G=geo(V);if(!G)continue;const F=fam(V),C2=(dA,dB,za,zb,mat)=>{const iv=ivCut(Q(G,G.s0,G.s1,dA,dB));if(iv&&zb>za&&iv[1]-iv[0]>1e-4)cuts.push({u0:iv[0],u1:iv[1],z0:za,z1:zb,mat})};
  if(!ivCut(Q(G,G.s0,G.s1,G.dO,G.dB)))continue;
  if(F==='bekl'){C2(G.dA,G.dB,G.z0,G.z1,V.fill==='holz'?'holz':V.fill==='metall'?'stahl':'andere');for(let z=G.z0+.1;z<G.z1-.05;z+=.6)C2(G.dO,G.dA,z,z+.05,V.uk&&/Alu/.test(V.uk)?'stahl':'holz');continue}
  const pb=Math.max(.02,+V.pb||.05),dg=F==='gb'?(G.dA+G.dB)/2:G.dB+.025;
  if(F==='gb'){for(const lv of G.lvs){C2(dg+.011,dg-.011,lv.z-.1,lv.z+(+V.az||1),'glas');C2(G.dO,dg+.011,lv.z-.08,lv.z-.02,'stahl')}continue}
  const Z=rails(G,V);C2(dg+.012,dg-.012,G.z0,G.z1,'glas');for(const z of Z){const za=Math.max(G.z0,Math.min(G.z1-pb,z-pb/2));C2(G.dA,G.dB,za,za+pb,'stahl')}
  if(V.abst>.01)for(const lv of G.lvs)C2(G.dO,G.dA,lv.z-.12,lv.z-.02,'stahl')}});

/* ---------- 3D ---------- */
let MT=null;const mats=()=>MT||(MT=(o=>({prof:o({color:0x3b4048,roughness:.5,metalness:.3}),glas:o({color:0xa9d3f0,transparent:true,opacity:.35,roughness:.05,metalness:.1,depthWrite:false}),paneel:o({color:0xb9bdc2,roughness:.7}),holz:o({color:0xc9a26b,roughness:.85}),fz:o({color:0xb5b8b4,roughness:.9}),metall:o({color:0x8e979f,roughness:.4,metalness:.5}),sel:o({color:0x7fb6ff})}))(o=>new C.THREE.MeshStandardMaterial(o)));
H.build3.push((model3,ctx)=>{const T=C.THREE,MC=mats(),grp={},Gq=k=>grp[k]=grp[k]||{a:[],ids:[]},li=ctx.li;
 for(const V of list()){const G=geo(V);if(!G)continue;const isS=C.sel===V.id||C.hl.has(V.id),F=fam(V),k=x=>isS?'sel':x;
  const lvs=G.lvs.filter(l=>!(C.cutTop&&lvIdx(l.id)>li));if(!lvs.length)continue;const z1=C.cutTop?lvs[lvs.length-1].z+lvs[lvs.length-1].h:G.z1;
  const box=(a,b,dA,dB,za,zb,key)=>{if(zb-za<1e-4||b-a<1e-4)return;const g=Gq(key);C.prism(g.a,g.ids,V.id,Q(G,a,b,dA,dB),za,zb)};
  if(F==='bekl'){const HO=holes(G),xs=[...new Set([G.s0,G.s1,...HO.flatMap(h=>[h.a,h.b])])].sort((a,b)=>a-b),zs=[...new Set([G.z0,z1,...HO.flatMap(h=>[h.za,h.zb]).filter(z=>z>G.z0&&z<z1)])].sort((a,b)=>a-b);
   for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const cx=(xs[i]+xs[i+1])/2,cz=(zs[j]+zs[j+1])/2;if(HO.some(h=>cx>h.a&&cx<h.b&&cz>h.za&&cz<h.zb))continue;box(xs[i],xs[i+1],G.dA,G.dB,zs[j],zs[j+1],k(V.fill))}continue}
  const pb=Math.max(.02,+V.pb||.05),dg=F==='gb'?(G.dA+G.dB)/2:G.dB+.025,P=posts(G,V);
  if(F==='gb'){for(const lv of lvs){const zb=lv.z+(+V.az||1);box(G.s0,G.s1,dg+.01,dg-.01,lv.z,zb,k('glas'));for(const x of P)box(Math.max(G.s0,x-pb/2),Math.min(G.s1,x+pb/2),dg+pb/2,dg-pb/2,lv.z,zb,k('prof'));box(G.s0,G.s1,dg+pb/2,dg-pb/2,zb-.04,zb,k('prof'))}continue}
  for(const x of P)box(Math.max(G.s0,x-pb/2),Math.min(G.s1,x+pb/2),G.dA,G.dB,G.z0,z1,k('prof'));
  const Z=rails(G,V).filter(z=>z<=z1+1e-6);for(const z of Z){const za=Math.max(G.z0,Math.min(z1-pb,z-pb/2));box(G.s0,G.s1,G.dA+.02,G.dB+.01,za,za+pb,k('prof'))}
  for(let i=0;i<Z.length-1;i++){const lv=lvs.find(l=>Z[i]>=l.z-1e-6&&Z[i]<l.z+l.h-1e-6),op=V.fill==='paneel'||(V.fill==='bruest'&&lv&&Z[i]<lv.z+.89);box(G.s0,G.s1,dg+.01,dg-.01,Z[i],Z[i+1],k(op?'paneel':'glas'))}}
 for(const [key,b] of Object.entries(grp)){if(!b.a.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.a,3));g.computeVertexNormals();
  const m=new T.Mesh(g,MC[key]||MC.paneel);m.userData.ids=b.ids;m.userData.std=MC[key]||MC.paneel;m.userData.vorh=1;m.castShadow=key!=='glas';m.receiveShadow=true;m.name='vorhang_'+key;if(key==='glas')m.renderOrder=2;model3.add(m);ctx.pick.push(m)}});

/* ---------- Anlegen und Ändern ---------- */
function mk(wall,art,o={}){const w=C.M.walls.find(x=>x.id===wall);const A=ART[art]||ART.pr;
 return Object.assign({id:C.nid('VH'),lv:w?w.lv:C.M.cur,wall,art,nlv:1},JSON.parse(JSON.stringify(A.d)),o)}
function setArt(V,art){const A=ART[art];if(!A)return;V.art=art;Object.assign(V,JSON.parse(JSON.stringify(A.d)));}
function isOuter(w){return C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm')}
function create(wall,art,o){const V=mk(wall,art,o);C.M.vorh.push(V);C.commitSel(V.id);const w=C.M.walls.find(x=>x.id===wall);
 C.say((ART[art]||ART.pr).name+' vor Wand '+wall+(w&&!isOuter(w)?' (keine Dämmung – ist das eine Aussenwand?)':'')+': '+lab(V)+'. Rechts oder Rechtsklick › «Art und Raster …» ändert.');return V}

/* ---------- Fenster «Vorhangfassade» (Dialog) ---------- */
let DLG=null;// {mode:'neu'|'edit', wall, id, D}
const css=`#vhDlg{position:fixed;z-index:60;background:#fff;border:1px solid #c9d2dc;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:10px 12px;width:330px;font-size:12px}
#vhDlg h4{margin:0 0 6px;font-size:13px}#vhDlg .vhart{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:8px}#vhDlg .vhart button{text-align:left;padding:5px 6px;border:1px solid #d5dbe2;border-radius:5px;background:#f7f9fb;cursor:pointer;font-size:11.5px}
#vhDlg .vhart button.on{border-color:#0a84ff;background:#e8f2ff;font-weight:600}#vhDlg .row{display:flex;align-items:center;gap:6px;margin:3px 0}#vhDlg .row label{flex:0 0 150px;color:#444}#vhDlg .row input,#vhDlg .row select{flex:1;min-width:0;padding:3px 4px}
#vhDlg .btns{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}#vhDlg .btns button{padding:5px 10px;border-radius:5px;border:1px solid #c9d2dc;background:#fff;cursor:pointer}#vhDlg .btns .go{background:#0a84ff;color:#fff;border-color:#0a84ff}#vhDlg .sub{color:#666;margin:4px 0}`;
{const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)}
function fields(V,attr){const F=fam(V),lvMax=(()=>{const w=C.M.walls.find(x=>x.id===V.wall);return w?C.M.levels.length-Math.max(0,lvIdx(w.lv)):1})(),w=C.M.walls.find(x=>x.id===V.wall),li=w?Math.max(0,lvIdx(w.lv)):0;
 const r=(l,h)=>`<div class="row"><label>${l}</label>${h}</div>`,n=(k,v,st='1')=>`<input type="number" ${attr}="${k}" value="${v}" step="${st}">`,sel=(k,v,arr)=>`<select ${attr}="${k}">${arr.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select>`;
 let h='';
 if(F==='bekl')h+=r(V.art==='holz'?'Brettbreite (Achsmass) m':V.art==='met'?'Profilbreite (Achsmass) m':'Plattenbreite (Achsmass) m',n('ax',f2(V.ax),'0.01'))+r(V.art==='fz'?'Plattenhöhe m (0 = Geschoss)':'Stösse horizontal m (0 = keine)',n('az',f2(V.az),'0.01'))+r('Bekleidung Dicke cm',n('pt',cmv(V.pt),'0.1'));
 else h+=r(F==='gb'?'Pfostenabstand m':'Raster horizontal (Achsmass) m',n('ax',f2(V.ax),'0.05'))+r(F==='gb'?'Brüstungshöhe m':'Raster vertikal m (0 = Geschoss)',n('az',f2(V.az),'0.05'))+r('Profilbreite cm',n('pb',cmv(V.pb),'0.5'))+r(F==='gb'?'Glas/Halter Tiefe cm':'Profiltiefe cm',n('pt',cmv(V.pt),'0.5'))+r('Füllung',sel('fill',V.fill,FILLS[F]||FILLS.glas));
 h+=r(F==='bekl'?'Hinterlüftung + Lattung cm':'Abstand zur Wand cm',n('abst',cmv(V.abst),'0.5'))+r('Unterkonstruktion',sel('uk',V.uk,(UKS[F]||[]).concat(UKS[F].includes(V.uk)?[]:[V.uk]).map(x=>[x,x])));
 h+=r('Höhe über',sel('nlv',V.nlv||1,Array.from({length:Math.max(1,lvMax)},(_,i)=>[i+1,(i+1)+' Geschoss'+(i?'e':'')+' ('+C.M.levels.slice(li,li+i+1).map(l=>l.id).join('–')+')'])));
 if(F==='bekl')h+=`<p class="sub">Ersetzt den Aussenputz; Fenster bleiben ausgespart.</p>`;
 if(F==='gb'&&+V.az<1)h+=`<p class="sub" style="color:#c0392b">Unter 1.00 m: Absturzsicherung nach SIA 358 prüfen.</p>`;
 return h}
function setField(V,k,v){const x=parseFloat(String(v).replace(',','.'));
 if(k==='ax'){if(x>0)V.ax=Math.max(.05,x)}else if(k==='az'){if(x>=0)V.az=x}else if(k==='pb'||k==='pt'||k==='abst'){if(x>=0)V[k]=Math.max(k==='abst'?0:.002,x/100)}
 else if(k==='nlv')V.nlv=Math.max(1,parseInt(v)||1);else if(k==='fill'||k==='uk')V[k]=v}
function openDlg(st,x,y){DLG=st;let d=$('#vhDlg');if(!d){d=document.createElement('div');d.id='vhDlg';document.body.appendChild(d);
  d.addEventListener('pointerdown',e=>e.stopPropagation());
  d.addEventListener('click',e=>{const b=e.target.closest('[data-vha],[data-vhb]');if(!b||!DLG)return;
   if(b.dataset.vha){setArt(DLG.D,b.dataset.vha);drawDlg();return}
   const a=b.dataset.vhb;if(a==='x'){closeDlg();return}
   if(a==='ok'){const D=DLG.D;if(DLG.mode==='neu'){closeDlg();create(D.wall,D.art,D)}else{const V=C.findAny(DLG.id);if(V){Object.assign(V,D,{id:V.id});C.commitSel(V.id);C.say('Vorhangfassade: '+(ART[V.art]||ART.pr).name+', '+lab(V)+'.')}closeDlg()}}});
  d.addEventListener('change',e=>{const t=e.target;if(!t.dataset.vhd||!DLG)return;setField(DLG.D,t.dataset.vhd,t.value);drawDlg()})}
 drawDlg();const W=window.innerWidth,Hh=window.innerHeight,r=d.getBoundingClientRect();d.style.left=Math.max(6,Math.min(x,W-r.width-8))+'px';d.style.top=Math.max(6,Math.min(y,Hh-r.height-8))+'px'}
function drawDlg(){const d=$('#vhDlg');if(!d||!DLG)return;const D=DLG.D;
 d.innerHTML=`<h4>${DLG.mode==='neu'?'Vorhangfassade vor Wand '+esc(D.wall):'Vorhangfassade '+esc(DLG.id)}</h4><div class="vhart">${Object.entries(ART).map(([k,A])=>`<button data-vha="${k}" class="${k===D.art?'on':''}">${esc(A.name)}</button>`).join('')}</div>${fields(D,'data-vhd')}
 <p class="sub">Im Plan: <b>${esc(lab(D))}</b></p><div class="btns"><button data-vhb="x">Abbrechen</button><button class="go" data-vhb="ok">${DLG.mode==='neu'?'Davor hängen':'Übernehmen'}</button></div>`}
function closeDlg(){DLG=null;const d=$('#vhDlg');if(d)d.remove()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&DLG)closeDlg()});
document.addEventListener('pointerdown',e=>{if(DLG&&!e.target.closest('#vhDlg')&&!e.target.closest('#kxMenu'))closeDlg()},true);
const scr=p=>{const q=C.W2S(p),r=C.svg.getBoundingClientRect();return[r.left+q[0]+12,r.top+q[1]+12]};
function dlgNew(wall,p,o={}){const w=C.M.walls.find(x=>x.id===wall);if(!w)return;const D=mk(wall,o.art||'pr',o);const [x,y]=p?scr(p):[300,200];openDlg({mode:'neu',D},x,y)}
function dlgEdit(id,x,y){const V=C.findAny(id);if(!V)return;if(C.sel!==id)C.select(id);openDlg({mode:'edit',id,D:JSON.parse(JSON.stringify(V))},x,y)}

/* ---------- Rechtsklick ---------- */
H.ctx=H.ctx||[];
H.ctx.push((el,id,p)=>{if(!id)return[];const k=C.kindOf(id);
 if(k==='wall'&&C.viewMode==='plan'){const n=list().filter(V=>V.wall===id).length;return[{t:n?'Weitere Vorhangfassade davor …':'Vorhangfassade davor …',f:()=>dlgNew(id,p)}]}
 if(isMine(id)){const [x,y]=p&&C.viewMode==='plan'?scr(p):[320,220];return[{t:'Art und Raster …',f:()=>dlgEdit(id,x,y)}]}
 return[]});

/* ---------- Eigenschaften rechts ---------- */
H.props.unshift((el,id)=>{if(!isMine(id)||!el)return null;const G=geo(el);
 return `<p class="ttl">${esc((ART[el.art]||ART.pr).name)}</p><p class="sub">${esc(el.id)} vor Wand ${esc(el.wall)}${G?' · Länge '+C.fm(G.s1-G.s0)+' m · Höhe '+C.fm(G.z1-G.z0)+' m':' · Wand fehlt'}</p>`+
  `<div class="row"><label>Art</label><select data-vhp="art">${Object.entries(ART).map(([a,A])=>`<option value="${a}" ${a===el.art?'selected':''}>${esc(A.name)}</option>`).join('')}</select></div>`+
  fields(el,'data-vhp').replace(/<div class="row"><label>/g,'<div class="row"><label>')+
  `<p class="sub">Raster im Plan: <b>${esc(lab(el))}</b> (anklicken ändert).</p><div class="btns"><button class="ib" data-vhq="dlg">Art und Raster …</button><button class="ib" data-vhq="voll">Ganze Wand</button><button class="ib rot" data-act="del">Löschen</button></div>`});
// mod:spalte (Christian 26.12.2026): Zusatz der gewählten Wand links, neben «Vormauerung». Ist schon eine davor, wählt der Knopf sie an.
H.wandZusatz=H.wandZusatz||[];H.wandZusatz.push(tool=>{const id=C.sel;if(C.tool!=='sel'||C.kindOf(id||'')!=='wall')return'';const n=list().filter(V=>V.wall===id).length;
 return`<button type="button" class="bkb${n?' on':''}" data-vhz="${esc(id)}" title="${n?'Vorhangfassade vor dieser Wand anwählen und ändern':'Vorhangfassade vor diese Wand stellen: Art und Raster wählen'}">Vorhangfassade</button>`});
function zusatz(id,b){const V=list().find(V=>V.wall===id);if(V){C.select(V.id);return}if(!C.M.walls.some(w=>w.id===id))return;const r=b.getBoundingClientRect();openDlg({mode:'neu',D:mk(id,'pr')},r.right+12,r.top)}
const pp=$('#props');
pp.addEventListener('change',e=>{const t=e.target,k=t.dataset.vhp;if(!k)return;const V=C.sel&&C.findAny(C.sel);if(!V||!isMine(V.id))return;if(k==='art')setArt(V,t.value);else setField(V,k,t.value);C.commit()});
pp.addEventListener('click',e=>{const t=e.target;
 if(t.dataset.vhq==='dlg'&&C.sel){const r=t.getBoundingClientRect();dlgEdit(C.sel,r.right+12,r.top);return}
 if(t.dataset.vhq==='voll'&&C.sel){const V=C.findAny(C.sel);if(V){delete V.a0;delete V.a1;C.commit()}}});

/* ---------- Klick auf Rastertext, Wählen ohne Ziehen, Werkzeug zwei Punkte ---------- */
let T0=null,CUR=null;
H.down.unshift((e,p)=>{if(e.button!==0)return false;
 const lb=e.target.closest&&e.target.closest('[data-vhl]');if(lb&&(C.tool==='sel'||C.viewMode!=='plan')){dlgEdit(lb.dataset.vhl,e.clientX+10,e.clientY+10);return true}
 if(C.viewMode==='plan'&&C.tool==='sel'&&!e.shiftKey){const id=C.hitId(e);if(isMine(id)){C.select(id);return true}}
 if(C.tool!=='vorh'||C.viewMode!=='plan')return false;
 if(!T0){const h=C.wallAt(p,.8);if(!h){C.say('Auf die Aussenseite einer Wand klicken.');return true}const w=h.w,I=C.infC.get(w.id);
  T0={w:w.id,s:Math.max(-1,Math.min(I.L+1,dot(sub(p,I.a),I.u))),proj:q=>dot(sub(q,I.a),I.u)};C.say('Zweiten Punkt entlang der Fassade klicken.');C.renderPlan();return true}
 const s1=T0.proj(p),a0=Math.min(T0.s,s1),a1=Math.max(T0.s,s1),wall=T0.w;T0=null;
 if(a1-a0<.2){C.say('Zu kurz.');C.renderPlan();return true}
 const w=C.M.walls.find(x=>x.id===wall),I=C.infC.get(wall),full=a0<.3&&a1>I.L-.3;dlgNew(wall,p,full?{}:{a0,a1});return true});
H.move.push((e,p)=>{if(C.tool==='vorh'&&T0){CUR=p;C.renderPlan()}return false});
H.keys.push((e,k)=>{if(k==='escape'&&T0){T0=null;C.renderPlan();return true}return false});
H.toolOpt.push(t=>t!=='vorh'?'':`<h4>Vorhangfassade</h4><p class="sub">Zwei Punkte entlang der Fassade klicken (Anfang, Ende). Schneller: Rechtsklick auf eine Aussenwand › «Vorhangfassade davor …» (ganze Wand).</p>`+Object.values(ART).map(A=>`<p class="sub">· ${esc(A.name)} (${A.kurz})</p>`).join(''));
// Leiste: «Vorhangfassade» startet das neue Werkzeug (der alte Wandtyp VF bleibt in der Wandtyp-Liste)
H.pbClick.unshift((k,v)=>{if(k!=='tm'||v!=='vf')return false;if(C.viewMode!=='plan'&&window.__cad&&window.__cad.setView)window.__cad.setView('plan');C.setTool('vorh');T0=null;C.say('Vorhangfassade: Rechtsklick auf eine Aussenwand › «Vorhangfassade davor …», oder zwei Punkte entlang der Fassade klicken.');return true});

/* ---------- Prüfung ---------- */
H.checks.push(()=>{const out=[];for(const V of list()){const w=C.M.walls.find(x=>x.id===V.wall);
  if(!w){out.push(['f','Vorhangfassade '+V.id+': die Wand dahinter fehlt.',V.id]);continue}
  if(!isOuter(w))out.push(['w','Vorhangfassade '+V.id+' vor Wand '+w.id+' ohne Wärmedämmung.',V.id]);
  if(fam(V)==='gb'&&+V.az<1)out.push(['f','Glasbrüstung '+V.id+': Höhe '+f2(V.az)+' m unter 1.00 m (SIA 358).',V.id]);
  if(fam(V)==='glas'&&V.ax>2.5)out.push(['w','Vorhangfassade '+V.id+': Achsmass '+f2(V.ax)+' m – Glasgrösse prüfen.',V.id]);
  if(fam(V)==='bekl'&&V.abst<.02)out.push(['w','Bekleidung '+V.id+': Hinterlüftung unter 2 cm.',V.id])}
 return out});

/* ---------- Befehlszeile ---------- */
const ARTW=[[/^(pfosten.?riegel|pr)$/,'pr'],[/^elementfassade$/,'el'],[/^holz(schalung)?$/,'holz'],[/^faserzement$/,'fz'],[/^metall(bekleidung)?$/,'met'],[/^glasbrüstung|glasbruestung$/,'gb']];
H.commands.unshift(s=>{const m=s.match(/^(?:vorhangfassade|fassade)\s*(davor)?\s*(.*)$/);const sel=C.sel&&C.findAny(C.sel),k=C.sel&&C.kindOf(C.sel);
 if(/^raster\s+/.test(s)&&isMine(C.sel)){const r=s.replace(/^raster\s+/,'').replace(/,/g,'.').split(/[\/x×\s]+/).map(Number);if(!(r[0]>0))return 'z.B. «raster 1.25/1.50».';sel.ax=r[0];if(r[1]>=0)sel.az=r[1];C.commit();return 'Raster '+lab(sel)+'.'}
 for(const [re,a] of ARTW)if(re.test(s)&&(isMine(C.sel)||k==='wall')){if(isMine(C.sel)){setArt(sel,a);C.commit();return 'Art: '+ART[a].name+'.'}create(C.sel,a);return ART[a].name+' vor Wand gehängt.'}
 if(m&&(m[1]||k==='wall'||isMine(C.sel))){let a='pr';for(const [re,x] of ARTW)if(re.test(m[2]))a=x;
  if(k==='wall'){create(C.sel,a);return ART[a].name+' vor Wand '+C.sel+' gehängt.'}
  if(isMine(C.sel)){setArt(sel,a);C.commit();return 'Art: '+ART[a].name+'.'}}
 if(m&&m[1]){C.setTool('vorh');return 'Zwei Punkte entlang der Fassade klicken, oder zuerst eine Wand wählen.'}
 return null});
C.TOOLDEFS.push({name:'vorhangfassade',description:'Hängt eine Vorhangfassade vor eine Aussenwand oder ändert sie. art: pr (Pfosten-Riegel Glas), el (Elementfassade), holz, fz (Faserzement), met (Metall), gb (Glasbrüstung). raster_h/raster_v in m, geschosse = Anzahl Geschosse ab Wand.',
 inputSchema:{type:'object',properties:{wand_id:{type:'string'},id:{type:'string'},art:{type:'string'},raster_h:{type:'number'},raster_v:{type:'number'},geschosse:{type:'number'}}},
 execute(a){let V=a.id&&C.findAny(a.id);if(!V){if(!C.M.walls.find(w=>w.id===a.wand_id))throw new Error('Wand '+a.wand_id+' fehlt');V=mk(a.wand_id,ART[a.art]?a.art:'pr');C.M.vorh.push(V)}else if(ART[a.art])setArt(V,a.art);
  if(a.raster_h>0)V.ax=a.raster_h;if(a.raster_v>=0&&a.raster_v!=null)V.az=a.raster_v;if(a.geschosse>0)V.nlv=Math.round(a.geschosse);C.commit();const r=V.id+': '+ART[V.art].name+' '+lab(V);return C.ok?C.ok(r):r}});

C.vorhang={zusatz,ART,geo,posts,rails,holes,lab,create,dlgNew,dlgEdit,closeDlg};
