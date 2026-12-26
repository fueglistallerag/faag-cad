// mod:fang – Fang wie Revit/Archicad (Endpunkt, Mitte, Schnittpunkt, Lot, Kante, Spur, Winkelfang, Achsraster, Hilfslinien),
// Bearbeiten (Drehen, Spiegeln, Versatz, Stutzen/Verlängern, Teilen, Reihe, Ausrichten) und Abbruch in Abschnitten.
const C=window.CAD;
const H=C.HOOKS;H.snap=H.snap||[];H.wsnap=H.wsnap||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const r2=v=>Math.round(v*100)/100,fm=v=>C.fm(v),esc=s=>C.esc(String(s));
const DEG=Math.PI/180;
const ORANGE='#e8590c',BLAU='#0a84ff';

/* ---------- Einstellungen ---------- */
const F={step:15,lock:null};
try{const s=JSON.parse(localStorage.getItem('bzcad-fang')||'{}');if(s.step!==undefined)F.step=s.step}catch(_){}
const saveF=()=>{try{localStorage.setItem('bzcad-fang',JSON.stringify({step:F.step}))}catch(_){}};

/* ---------- Achsraster und Hilfslinien als eigene Bauteilarten ---------- */
C.XK.push({k:'axes',pre:'AXS',name:'Achsen'},{k:'hlines',pre:'HLN',name:'Hilfslinien'});
H.start.push(()=>{if(!C.M.axes)C.M.axes=[];if(!C.M.hlines)C.M.hlines=[]});
const axes=()=>C.M.axes||(C.M.axes=[]),hlines=()=>C.M.hlines||(C.M.hlines=[]);
const xid=(arr,pre)=>{let m=0;for(const x of arr){const n=+x.id.slice(pre.length);if(n>m)m=n}return pre+(m+1)};
function nextAxisName(vert){const ns=axes().map(a=>a.name);
 if(vert){let i=1;while(ns.includes(String(i)))i++;return String(i)}
 const L='ABCDEFGHIJKLMNOPQRSTUVWXYZ';for(const c of L)if(!ns.includes(c))return c;let i=1;while(ns.includes('A'+i))i++;return 'A'+i}
function addAxis(a,b,name){if(dist(a,b)<0.2)return null;const vert=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);
 const x={id:xid(axes(),'AXS'),a:[...a],b:[...b],name:name||nextAxisName(vert)};axes().push(x);return x}
function addHline(a,b){if(dist(a,b)<0.02)return null;const x={id:xid(hlines(),'HLN'),lv:C.M.cur,a:[...a],b:[...b]};hlines().push(x);return x}

/* ---------- Fanglinien ---------- */
function fangLines(lv){const L=[],M=C.M;
 for(const w of M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id)||C.info(w),E=C.J&&C.J.get(w.id),n=I.ly.length;
  L.push({a:w.a,b:w.b,k:'achse',w});
  let f0,f1;if(E&&E[0]&&E[0].lay&&E[1]){f0=[C.pt(I,E[0].lay[0][0],I.d[0]),C.pt(I,E[1].lay[0][0],I.d[0])];f1=[C.pt(I,E[0].lay[n-1][1],I.d[n]),C.pt(I,E[1].lay[n-1][1],I.d[n])]}
  else{f0=[C.pt(I,0,I.d[0]),C.pt(I,I.L,I.d[0])];f1=[C.pt(I,0,I.d[n]),C.pt(I,I.L,I.d[n])]}
  L.push({a:f0[0],b:f0[1],k:'kante',w},{a:f1[0],b:f1[1],k:'kante',w})}
 for(const x of axes())L.push({a:x.a,b:x.b,k:'raster',x});
 for(const h of hlines())if(h.lv===lv)L.push({a:h.a,b:h.b,k:'hilfs',inf:true,x:h});
 for(const f of H.fangLines||[])f(lv,L);// mod:plankopf2 Referenzlinien
 return L}
/* 2D-Zeichnung als Konstruktionshilfe (Christian 26.12.2026: «habe einen Kreis gezeichnet zur Konstruktion, es hat aber keinen Fangpunkt»):
   Linien, Rechtecke, Schraffurkanten als Fanglinien; Kreise und Bogen mit Mittelpunkt, Quadranten und Schnittpunkten. */
const zeich=lv=>(C.M.zeich||[]).filter(z=>z.lv===lv&&Array.isArray(z.pts)&&!(C.tool==='sel'&&C.sel===z.id));
(H.fangLines=H.fangLines||[]).push((lv,L)=>{for(const z of zeich(lv)){let P=z.pts,zu=false;if(z.t==='rechteck'){const [a,b]=P;if(!b)continue;P=[a,[b[0],a[1]],b,[a[0],b[1]]];zu=true}else if(z.t==='schraff')zu=true;else if(z.t!=='linie'&&z.t!=='pline')continue;
 for(let i=0;i<P.length-(zu?0:1);i++){const a=P[i],b=P[(i+1)%P.length];if(dist(a,b)<1e-6)continue;L.push({a,b,k:'hilfs',lab:'Linie',pts:[[a,'end',1],[b,'end',1],[mul(add(a,b),.5),'mid',1.25]]})}}});
function kreise(lv){const o=[];for(const z of zeich(lv)){const P=z.pts;if(z.t==='kreis'&&P[1]){const r=dist(P[0],P[1]);if(r>1e-4)o.push({c:P[0],r,drauf:()=>true})}
  else if(z.t==='bogen'&&P[2]){const [a,b,c]=P,d=2*cr(sub(b,a),sub(c,a));if(Math.abs(d)<1e-9)continue;const B=sub(b,a),D=sub(c,a),x=(D[1]*dot(B,B)-B[1]*dot(D,D))/d,y=(B[0]*dot(D,D)-D[0]*dot(B,B))/d,m=add(a,[x,y]),s=Math.sign(d);
   // auf dem Bogen: auf derselben Seite der Sehne wie der mittlere Punkt
   o.push({c:m,r:Math.hypot(x,y),ends:[a,c],drauf:q=>cr(sub(q,a),sub(c,a))*s>-1e-6})}}
 for(const f of H.fangKreise||[])for(const k of f(lv)||[])o.push({c:k.c,r:k.r,lab:k.lab,drauf:()=>true});// mod:messen Rohre, Schächte
 return o}
function xKreisLinie(k,l){const d=sub(l.b,l.a),L=len(d)||1,u=mul(d,1/L),t0=dot(sub(k.c,l.a),u),h=cr(u,sub(k.c,l.a)),q=k.r*k.r-h*h;if(q<-1e-9)return[];const w=Math.sqrt(Math.max(0,q));
 return[t0-w,t0+w].filter(t=>l.inf||(t>-.02&&t<L+.02)).map(t=>add(l.a,mul(u,t))).filter(k.drauf)}
function xKreise(k,m){const v=sub(m.c,k.c),d=len(v);if(d<1e-9||d>k.r+m.r+1e-9||d<Math.abs(k.r-m.r)-1e-9)return[];const a=(d*d+k.r*k.r-m.r*m.r)/(2*d),h=Math.sqrt(Math.max(0,k.r*k.r-a*a)),u=mul(v,1/d),P=add(k.c,mul(u,a));
 return[add(P,[-u[1]*h,u[0]*h]),add(P,[u[1]*h,-u[0]*h])].filter(q=>k.drauf(q)&&m.drauf(q))}
// nächster Punkt auf Linie; t = Parameter
function foot(p,l){const d=sub(l.b,l.a),dd=dot(d,d)||1e-12;let t=dot(sub(p,l.a),d)/dd;if(!l.inf)t=Math.max(0,Math.min(1,t));return{q:add(l.a,mul(d,t)),t}}
function xLine(l1,l2){const d1=sub(l1.b,l1.a),d2=sub(l2.b,l2.a),den=cr(d1,d2);if(Math.abs(den)<1e-9*len(d1)*len(d2))return null;
 const t=cr(sub(l2.a,l1.a),d2)/den,u=cr(sub(l2.a,l1.a),d1)/den,e1=l1.inf?1e9:.02/len(d1),e2=l2.inf?1e9:.02/len(d2);
 if(t<-e1||t>1+e1||u<-e2||u>1+e2)return null;return add(l1.a,mul(d1,t))}
const LAB={gegen:'Durchmesser',end:'Endpunkt',ecke:'Ecke',mid:'Mitte',int:'Schnittpunkt',zentrum:'Mittelpunkt',quad:'Quadrant',perp:'Lot',kante:'Kante',achse:'Wandachse',raster:'Achse',hilfs:'Hilfslinie',spur:'Spur'};
let FXBASE=null;// Bezugspunkt für Lot bei Bearbeiten-Befehlen

function fang(p,opts){
 const M=C.M;if(!M||C.viewMode!=='plan')return null;
 const tol=10/C.pv.s,lv=M.cur,lines=fangLines(lv),von=opts&&opts.von||(C.drawPts&&C.drawPts.length?C.drawPts[C.drawPts.length-1]:null);
 // Punkte
 const pts=[];
 for(const l of lines){if(l.k==='achse'){pts.push([l.a,'end',1],[l.b,'end',1],[mul(add(l.a,l.b),.5),'mid',1.25])}
  else if(l.k==='kante'){pts.push([l.a,'ecke',1],[l.b,'ecke',1],[mul(add(l.a,l.b),.5),'mid',1.25])}
  else if(l.k==='raster'){pts.push([l.a,'end',1.1],[l.b,'end',1.1])}
  if(l.pts)for(const q of l.pts)pts.push(q)}// mod:plankopf2 Endpunkte der Referenzlinien
 const near=lines.filter(l=>dist(foot(p,l).q,p)<tol*1.5);
 for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){if(near[i].w&&near[i].w===near[j].w||near[i].tr&&near[i].tr===near[j].tr)continue;const X=xLine(near[i],near[j]);if(X)pts.push([X,'int',1.02])}
 const KR=kreise(lv),kn=KR.filter(k=>Math.abs(dist(p,k.c)-k.r)<tol*1.5);
 for(const k of KR)if(dist(p,k.c)<tol)pts.push([k.c,'zentrum',1]);
 for(let i=0;i<kn.length;i++){const k=kn[i];for(const l of near)for(const X of xKreisLinie(k,l))pts.push([X,'int',.9]);for(let j=i+1;j<kn.length;j++)for(const X of xKreise(k,kn[j]))pts.push([X,'int',.9]);
  for(const q of [[1,0],[0,1],[-1,0],[0,-1]]){const X=add(k.c,mul(q,k.r));if(k.drauf(X))pts.push([X,'quad',1.1])}
  if(von&&Math.abs(dist(von,k.c)-k.r)<.002){const X=sub(mul(k.c,2),von);if(k.drauf(X))pts.push([X,'gegen',.8])}/* gegenüber dem ersten Punkt = Durchmesser */for(const q of k.ends||[])pts.push([q,'end',1])}
 let best=null,bd=tol;
 for(const [q,k,wt,lab] of pts){const d=dist(q,p)*wt;if(d<bd){bd=d;best={p:[...q],fk:k,lab}}}
 const base=C.snapPoint(p,{...opts,_nf:1});
 if(base&&base.kind==='pt'){const d=dist(base.p,p);if(!best||d<bd-1e-9)best={p:base.p,fk:'ecke'}}
 if(best)return{p:best.p,kind:'pt',fang:true,fk:best.fk,lab:best.lab||LAB[best.fk]};
 if(base&&(base.kind==='below'||base.kind==='belowedge'))return base;
 // Lot vom letzten Punkt
 const B=FXBASE||von;
 if(B)for(const l of near){const f=foot(B,{...l,inf:true});if(!l.inf&&(f.t<-.001||f.t>1.001))continue;if(dist(f.q,p)<tol&&dist(f.q,B)>tol)return{p:f.q,kind:null,fang:true,fk:'perp',lab:'Lot',from:B}}
 // Kante
 let ed=null,edd=tol,KQ=null,KL='';for(const l of near){const f=foot(p,l),d=dist(f.q,p);if(d<edd){edd=d;ed={l,q:f.q}}}
 for(const k of kn){const v=sub(p,k.c),q=add(k.c,mul(nrm(v),k.r)),d=dist(q,p);if(d<edd&&k.drauf(q)){edd=d;ed=null;KQ=q;KL=k.lab}}
 if(KQ&&!ed)return{p:KQ,kind:null,fang:true,fk:'kante',lab:KL||'Kreis'};
 // Spur: waagrecht/senkrecht von Endpunkten und Ecken, Verlängerung der Wände
 const src=[];for(const l of lines){if(l.k==='achse'||l.k==='kante')src.push(l.a,l.b)}
 if(C.drawPts)C.drawPts.forEach(q=>src.push(q));if(FXBASE)src.push(FXBASE);
 const tr=[];
 for(const c of src){const dx=p[0]-c[0],dy=p[1]-c[1];if(Math.abs(dx)>25||Math.abs(dy)>25)continue;
  if(Math.abs(dy)<tol&&Math.abs(dx)>tol*1.5)tr.push({c,u:[1,0],d:Math.abs(dy)});
  if(Math.abs(dx)<tol&&Math.abs(dy)>tol*1.5)tr.push({c,u:[0,1],d:Math.abs(dx)})}
 for(const l of lines){if(l.k!=='achse'&&l.k!=='kante')continue;const u=nrm(sub(l.b,l.a));if(Math.abs(u[0])<1e-6||Math.abs(u[1])<1e-6)continue;// schräge Wände
  for(const [c,s] of [[l.b,1],[l.a,-1]]){const r=sub(p,c),al=dot(r,u)*s,pp=Math.abs(cr(u,r));if(al>tol*1.5&&al<25&&pp<tol)tr.push({c,u,d:pp})}}
 tr.sort((a,b)=>a.d-b.d);
 const tline=t=>({a:t.c,b:add(t.c,t.u),inf:true});
 if(ed&&tr.length){const X=xLine(tline(tr[0]),{...ed.l});if(X&&dist(X,p)<tol*1.5)return{p:X,kind:null,fang:true,fk:'spur',lab:'Spur · '+(ed.l.lab||LAB[ed.l.k]),/* mod:plankopf2 */track:[[tr[0].c,X]]}}
 if(ed)return{p:ed.q,kind:null,fang:true,fk:ed.l.k,lab:ed.l.lab||LAB[ed.l.k],edge:ed.l};// mod:plankopf2 eigene Bezeichnung
 if(tr.length>=2){for(let j=1;j<tr.length;j++){if(Math.abs(cr(tr[0].u,tr[j].u))<.2)continue;const X=xLine(tline(tr[0]),tline(tr[j]));if(X&&dist(X,p)<tol*1.5)return{p:X,kind:null,fang:true,fk:'spur',lab:'Spur',track:[[tr[0].c,X],[tr[j].c,X]]}}}
 if(tr.length){const t=tr[0],q=add(t.c,mul(t.u,dot(sub(p,t.c),t.u)));const g=C.gs();const s=Math.round(dot(sub(q,t.c),t.u)/g)*g;const q2=add(t.c,mul(t.u,s));return{p:q2,kind:null,fang:true,fk:'spur',lab:'Spur '+fm(Math.abs(s)),track:[[t.c,q2]]}}
 return base;
}
H.snap.push((p,opts)=>fang(p,opts));

/* Wand zeichnen: Winkelfang, Winkel halten */
const amB=r=>{const w=C.schirm.vonWinkel(r/DEG);return Math.round((((w+180)%360+360)%360-180)*1e4)/1e4||0};// Winkel, wie er am Bildschirm steht
function polarDir(a,q){const d=sub(q,a);let an=Math.atan2(d[1],d[0]);return{an,L:len(d)}}
H.wsnap.push((p,e)=>{
 if(C.viewMode!=='plan')return null;
 const dp=C.drawPts;let s=C.snapPoint(p,{ends:true,faces:false});
 if(!dp.length)return s&&s.fang?s:null;
 const a=dp[dp.length-1],g=C.gs();
 if(F.lock!=null){const u=C.schirm.zuModell([Math.cos(F.lock*DEG),Math.sin(F.lock*DEG)]);let L=dot(sub(s.p,a),u);if(s.kind!=='pt')L=Math.round(L/g)*g;const q=add(a,mul(u,L));return{p:q,kind:null,fang:true,fk:'lock',lab:'Winkel '+fmA(F.lock)+' gehalten',polar:[a,q]}}
 if(s.kind==='pt'){const zu=dp.length>2&&dist(s.p,dp[0])<1e-6,AW=C.aussenmass&&C.aussenmass.isAW({type:C.wtype});return !zu&&!AW&&C.fang2&&C.fang2.geradeAus(a,s,e)||s}// Ecke knapp neben ∥/⟂: Richtung gilt
 if(C.fang2){const r=C.fang2.richt(a,s,e,p);if(r)return r}// mod:fang2 Richtung bestehender Wände (∥/⟂) vor den festen Schritten
 if(e&&e.altKey||!F.step){return s.fang?s:{...s,fang:true,fk:'frei',lab:'frei'}}
 const {an}=polarDir(a,s.p),st=F.step*DEG;let r=Math.round(an/st)*st;
 if(F.step===90&&Math.abs(an-r)>.14)return s.fang?s:{...s,fang:true,fk:'frei',lab:'frei'};
 const u=[Math.cos(r),Math.sin(r)];
 if(s.fang&&(s.edge||s.track)){const ln=s.edge?{...s.edge}:{a:s.track[0][0],b:s.track[0][1],inf:true};const X=xLine({a,b:add(a,u),inf:true},{...ln,inf:!!ln.inf||!s.edge});
  if(X&&dot(sub(X,a),u)>0&&dist(X,s.p)<30/C.pv.s)return{p:X,kind:null,fang:true,fk:s.fk,lab:s.lab+' · '+fmA(amB(r)),polar:[a,X],track:s.track}}
 const L=Math.round(dot(sub(s.p,a),u)/g)*g,q=add(a,mul(u,L));
 return{p:q,kind:null,fang:true,fk:'polar',lab:fmA(amB(r)),polar:[a,q]};
});
const fmA=d=>{let x=((d%360)+360)%360;return (Math.round(x*10)/10)+'°'};

/* ---------- Zeichnen ---------- */
function sym(c,k){const [x,y]=c,s=8;// mod:plankopf2 Fangsymbole grösser (vorher 6)
 if(k==='end'||k==='ecke')return `<rect x="${x-s}" y="${y-s}" width="${2*s}" height="${2*s}" fill="none"/>`;
 if(k==='mid')return `<path d="M${x} ${y-s-1}L${x+s+1} ${y+s}H${x-s-1}Z" fill="none"/>`;
 if(k==='int')return `<path d="M${x-s} ${y-s}L${x+s} ${y+s}M${x+s} ${y-s}L${x-s} ${y+s}" fill="none"/>`;
 if(k==='zentrum')return `<circle cx="${x}" cy="${y}" r="${s}" fill="none"/><path d="M${x-3} ${y}H${x+3}M${x} ${y-3}V${y+3}" fill="none"/>`;
 if(k==='quad'||k==='gegen')return `<path d="M${x} ${y-s}L${x+s} ${y}L${x} ${y+s}L${x-s} ${y}Z" fill="none"/>`;
 if(k==='perp')return `<path d="M${x-s} ${y+s}H${x+s}M${x} ${y+s}V${y-s}" fill="none"/><rect x="${x}" y="${y+s-4}" width="4" height="4" fill="none" stroke-width="1"/>`;
 if(k==='kante'||k==='achse'||k==='raster'||k==='hilfs')return `<path d="M${x} ${y-s}L${x+s} ${y}L${x} ${y+s}L${x-s} ${y}Z" fill="none"/>`;
 if(k==='spur')return `<path d="M${x-4} ${y-4}L${x+4} ${y+4}M${x+4} ${y-4}L${x-4} ${y+4}" fill="none" stroke-width="1.4"/>`;
 return `<circle cx="${x}" cy="${y}" r="3" fill="none"/>`}
function tip(c,t){const w=t.length*6.3+10;return `<rect x="${c[0]+10}" y="${c[1]+9}" width="${w}" height="17" rx="4" fill="#16181d" opacity=".85"/><text x="${c[0]+15}" y="${c[1]+21}" font-size="11" fill="#fff" font-family="${C.FONT}">${esc(t)}</text>`}
function dash(a,b,col='#e5484d',da='4 3'){const A=C.W2S(a),B=C.W2S(b);return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${col}" stroke-width="1" stroke-dasharray="${da}"/>`}
function infLine(a,b){// Gerade durch a,b über das ganze Fenster
 const A=C.W2S(a),B=C.W2S(b),d=nrm(sub(B,A)),R=C.svg.clientWidth+C.svg.clientHeight;return[sub(A,mul(d,R*2)),add(A,mul(d,R*2))]}
let PEND=null;// erster Punkt für Achse/Hilfslinie
let ABP=null,AB={mode:'abschnitt',first:null};
let FX=null;

H.planDraw.push(lv=>{let o='';const M=C.M;
 // Achsraster (wird gedruckt)
 for(const x of axes()){const A=C.W2S(x.a),B=C.W2S(x.b),on=C.sel===x.id||C.hl.has(x.id),col=on?BLAU:'#333',r=Math.max(7,C.T(4)),fs=Math.max(9,C.T(3.5)),u=nrm(sub(B,A));
  o+=`<g data-id="${x.id}" data-fang="achse"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${col}" stroke-width="${C.lw(.18)}" stroke-dasharray="${C.T(8)} ${C.T(1.5)} ${C.T(1)} ${C.T(1.5)}"/>`+
   `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="rgba(0,0,0,0)" stroke-width="10" pointer-events="stroke" data-hit="1"/>`;
  for(const [P,sg] of [[A,-1],[B,1]]){const c=add(P,mul(u,sg*r));o+=`<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.25)}"/><text x="${c[0]}" y="${c[1]+fs*.36}" text-anchor="middle" font-size="${fs}" font-family="${C.FONT}" fill="${col}">${esc(x.name)}</text>`}
  o+='</g>'}
 // Hilfslinien (nur Bildschirm)
 for(const h of hlines()){if(h.lv!==lv)continue;const [A,B]=infLine(h.a,h.b),on=C.sel===h.id||C.hl.has(h.id);
  o+=`<g class="hint" data-id="${h.id}"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${on?BLAU:'#3aa0ff'}" stroke-width="${on?1.6:1}" stroke-dasharray="7 4" opacity=".8"/><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="rgba(0,0,0,0)" stroke-width="9" pointer-events="stroke"/></g>`}
 // Abbruch-Vorschau
 if(C.tool==='abbr'&&ABP){const w=ABP.w,I=C.infC.get(w.id);if(I){const n=I.ly.length,P=[C.pt(I,ABP.s1,I.d[0]),C.pt(I,ABP.s2,I.d[0]),C.pt(I,ABP.s2,I.d[n]),C.pt(I,ABP.s1,I.d[n])].map(C.W2S);
  o+=`<g class="hint" pointer-events="none"><polygon points="${P.map(q=>q.join(',')).join(' ')}" fill="${ABP.un?'rgba(120,120,120,.25)':'rgba(255,196,0,.45)'}" stroke="#b38600" stroke-width="1.5" stroke-dasharray="5 3"/>`;
  for(const s of ABP.st||[]){const a=C.W2S(C.pt(I,s,I.d[0]+.12)),b=C.W2S(C.pt(I,s,I.d[n]-.12));o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#b38600" stroke-width="1"/>`}
  if(AB.first&&AB.first.w===w){const a=C.W2S(C.pt(I,AB.first.s,I.d[0]+.2)),b=C.W2S(C.pt(I,AB.first.s,I.d[n]-.2));o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${ORANGE}" stroke-width="2.5"/>`}
  const m=C.W2S(C.pt(I,(ABP.s1+ABP.s2)/2,0));o+=tip([m[0]-20,m[1]-34],(ABP.un?'bleibt bestehen ':'Abbruch ')+fm(ABP.s2-ABP.s1)+' m'+(ABP.ganz?' · ganze Wand'+(ABP.fr?' (keine Anschlüsse)':''):ABP.fr?' · bis Fenster/Wandende':''))+'</g>'/* mod:bedienung */}}
 // Gummiband für Achse/Hilfslinie/Bearbeiten
 const sp=C.snapInfo,cur=sp?sp.p:LASTP;
 if(PEND&&cur){if(C.tool==='hilfsl'){const [A,B]=dist(PEND,cur)>1e-4?infLine(PEND,cur):[C.W2S(PEND),C.W2S(cur)];o+=`<line class="hint" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#3aa0ff" stroke-dasharray="7 4" pointer-events="none"/>`}
  else o+=`<g class="hint" pointer-events="none">${dash(PEND,cur,'#333','10 3 2 3')}</g>`}
 if(FX&&FX.pts&&FX.pts.length&&cur)o+=`<g class="hint" pointer-events="none">${dash(FX.pts[0],cur,ORANGE,'8 4')}</g>`;
 // Winkel beim Wandzeichnen
 if(C.tool==='wall'&&C.drawPts.length&&C.preview&&C.preview.type==='wall'){const [a,b]=C.preview.pts;if(dist(a,b)>.05){const A=C.W2S(a),an=Math.atan2(b[1]-a[1],b[0]-a[0]),R=28;
  /* Christian 22.12.2026: Winkel zur Wand messen, an der die neue Wand beginnt (bzw. zur vorigen Strecke), nicht zur Waagrechten */
  let r0=0,bez=false;const dp=C.drawPts;if(dp.length>=2){const q=dp[dp.length-2],z=dp[dp.length-1];if(dist(q,z)>.05){r0=Math.atan2(q[1]-z[1],q[0]-z[0]);bez=true}}
  if(!bez){let best=null;for(const w of C.M.walls){if(w.lv!==C.M.cur||w.ab)continue;const u=sub(w.b,w.a),L=Math.hypot(u[0],u[1]);if(L<.05)continue;const t=Math.max(0,Math.min(1,dot(sub(a,w.a),u)/(L*L))),q=add(w.a,mul(u,t)),d=dist(a,q);if(d<=(C.tw?C.tw(w):.3)/2+.05&&(!best||d<best.d))best={d,r:Math.atan2(u[1],u[0])}}
   if(best){r0=best.r;bez=true;/* Schenkel auf der Seite, die den kleineren Winkel gibt */let x=((an-r0)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);if(x>Math.PI)r0+=Math.PI}}
  let rel=((an-r0)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);let sw=0;if(bez&&rel>Math.PI){rel=2*Math.PI-rel;sw=1}
  const P0=[A[0]+R*Math.cos(r0),A[1]-R*Math.sin(r0)],e=[A[0]+R*Math.cos(an),A[1]-R*Math.sin(an)],big=rel>Math.PI?1:0,ref=[A[0]+(R+10)*Math.cos(r0),A[1]-(R+10)*Math.sin(r0)],mid=r0+(sw?-1:1)*rel/2,tx=[A[0]+(R+14)*Math.cos(mid),A[1]-(R+14)*Math.sin(mid)];
  o+=`<g class="hint" pointer-events="none" data-winkelbezug="${bez?'wand':'waagrecht'}"><line x1="${A[0]}" y1="${A[1]}" x2="${ref[0]}" y2="${ref[1]}" stroke="#888" stroke-dasharray="2 2"/><path d="M${P0[0]} ${P0[1]}A${R} ${R} 0 ${big} ${sw?1:0} ${e[0]} ${e[1]}" fill="none" stroke="${ORANGE}" stroke-width="1.2"/>`+
   `<text data-winkel="${(Math.round(rel/DEG*10)/10)}" x="${tx[0]}" y="${tx[1]}" font-size="11" fill="${ORANGE}" text-anchor="middle" font-family="${C.FONT}">${fmA(rel/DEG)}</text></g>`}}
 return o});
// Fangsymbol: zuoberst wie das Messen (Christian 26.12.2026 17:39 «Mass hinter Rohr»), nicht mehr nach einem Werkzeugwechsel
(H.planOben=H.planOben||[]).push(()=>{let o='';const sp=C.snapInfo;
 if(sp&&sp.fang&&C.viewMode==='plan'){const c=C.W2S(sp.p);
  o+=`<g class="hint" pointer-events="none">`;
  for(const [a,b] of sp.track||[])o+=dash(a,b,'#e5484d','3 3');
  if(sp.polar){const [A,B]=infLine(sp.polar[0],sp.polar[1]),P0=C.W2S(sp.polar[0]),dd=nrm(sub(C.W2S(sp.polar[1]),P0));if(len(sub(C.W2S(sp.polar[1]),P0))>1){const E=add(C.W2S(sp.polar[1]),mul(dd,60));o+=`<line x1="${P0[0]}" y1="${P0[1]}" x2="${E[0]}" y2="${E[1]}" stroke="${ORANGE}" stroke-width="1" stroke-dasharray="2 3"/>`}}
  if(sp.from)o+=dash(sp.from,sp.p,ORANGE,'2 3');
  if(sp.edge){const [A,B]=sp.edge.inf?infLine(sp.edge.a,sp.edge.b):[C.W2S(sp.edge.a),C.W2S(sp.edge.b)];o+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${ORANGE}" stroke-width="1.5" opacity=".55"/>`}// mod:plankopf2 Fanglinie hervorheben
  o+=`<g stroke="#fff" stroke-width="5.5" opacity=".95">${sym(c,sp.fk)}</g><g stroke="${ORANGE}" stroke-width="2.6">${sym(c,sp.fk)}</g><circle cx="${c[0]}" cy="${c[1]}" r="2" fill="${ORANGE}" stroke="none"/>`;// mod:plankopf2 deutlicher
  if(sp.lab)o+=tip(c,sp.lab);
  o+='</g>'}
 return o});

/* ---------- Werkzeuge Achse und Hilfslinie ---------- */
C.TOOLS.push(['achse','Achsraster','G','<path d="M7 3v18M17 3v18M3 8h18M3 16h18" stroke-dasharray="5 2 1 2"/><circle cx="7" cy="3" r="2"/><circle cx="17" cy="3" r="2"/>'],
 ['hilfsl','Hilfslinie','H','<path d="M2 20L22 4" stroke-dasharray="4 3"/><circle cx="7" cy="16" r="1.5"/><circle cx="17" cy="8" r="1.5"/>']);
let LASTP=null,DOWN=null;
const snapAt=p=>{const s=C.snapPoint(p,{ends:true,faces:true});C.snapInfo=s;return s.p};
function finishLine(q){const a=PEND;PEND=null;
 if(C.tool==='achse'){const x=addAxis(a,q);if(!x){C.say('Achse zu kurz.');return}C.commit();C.say('Achse '+x.name+' gesetzt. Doppelklick auf den Namen? Nein: rechts im Feld umbenennen.')}
 else{const x=addHline(a,q);if(!x)return;C.commit();C.say('Hilfslinie gesetzt – fangbar. Anklicken und Entf löscht sie, «Hilfslinien löschen» alle.')}}

/* ---------- Abbruch in Abschnitten ---------- */
// Anschlusspunkte (T-Stösse, Kreuzungen) entlang der Wand, Parameter ab w.a
function stations(w){const I=C.info(w),out=[0,I.L];
 for(const o of C.M.walls){if(o===w||o.lv!==w.lv)continue;const O=C.info(o);
  for(const q of [o.a,o.b]){const r=sub(q,I.a),al=dot(r,I.u),pp=Math.abs(cr(I.u,r));if(pp<=I.T/2+O.T/2+.02&&al>.05&&al<I.L-.05&&Math.abs(cr(I.u,O.u))>.3){
    // Achse der anderen Wand auf dieser Achse
    const X=xLine({a:w.a,b:w.b,inf:true},{a:o.a,b:o.b,inf:true});out.push(X?dot(sub(X,I.a),I.u):al)}}
  const X=xLine({a:w.a,b:w.b},{a:o.a,b:o.b});if(X){const al=dot(sub(X,I.a),I.u);if(al>.05&&al<I.L-.05)out.push(al)}}
 return [...new Set(out.map(v=>Math.round(v*1000)/1000))].sort((a,b)=>a-b)}
function segAt(w,s){let st=stations(w);let fr=0;// mod:bedienung – freie Wand ohne Anschlüsse: Stück zwischen Öffnungen und Wandenden
 if(st.length<=2){const ops=C.opsOf(w).filter(o=>!(s>=o.t-o.w/2-1e-6&&s<=o.t+o.w/2+1e-6));fr=ops.length?2:1;if(ops.length)st=[...new Set(st.concat(...ops.map(o=>[o.t-o.w/2,o.t+o.w/2])).map(v=>Math.round(v*1000)/1000))].sort((a,b)=>a-b)}
 let lo=0,hi=C.info(w).L;for(const v of st){if(v<=s+1e-6)lo=v;if(v>s+1e-6){hi=v;break}}return[lo,hi,st,fr]}
function snapS(w,s){const st=stations(w),tol=10/C.pv.s;for(const o of C.opsOf(w))st.push(o.t-o.w/2,o.t+o.w/2);
 let b=null,bd=tol*1.2;for(const v of st)if(Math.abs(v-s)<bd){bd=Math.abs(v-s);b=v}if(b!=null)return b;const g=C.gs();return Math.round(s/g)*g}
function wallUnder(e,p){const id=C.hitId(e);if(id&&C.kindOf(id)==='wall')return C.findAny(id);if(id&&['open','stair','kamin'].includes(C.kindOf(id)))return null;const h=C.wallAt(p,.05);return h?h.w:null}
const sOf=(w,p)=>{const I=C.info(w);return Math.max(0,Math.min(I.L,dot(sub(p,I.a),I.u)))};
function same(a,b){return a.lv===b.lv&&a.type===b.type&&!!a.ab===!!b.ab&&(a.ph||'n')===(b.ph||'n')&&(a.var||'')===(b.var||'')&&(a.h||0)===(b.h||0)&&JSON.stringify(a.hide||[])===JSON.stringify(b.hide||[])}
// gleichartige Stücke in einer Flucht wieder zusammenfügen
function merge(w){let go=true;while(go){go=false;const I=C.info(w);
 for(const o of C.M.walls){if(o===w||!same(o,w))continue;const O=C.info(o);if(Math.abs(cr(I.u,O.u))>1e-4||dot(I.u,O.u)<0)continue;
  if(C.near(o.a,w.b,.002)){C.M.open.forEach(x=>{if(x.wall===o.id){x.wall=w.id;x.t+=I.L}});w.b=[...o.b];C.M.walls=C.M.walls.filter(x=>x!==o);go=true;break}
  if(C.near(o.b,w.a,.002)){C.M.open.forEach(x=>{if(x.wall===w.id)x.t+=O.L});C.M.open.forEach(x=>{if(x.wall===o.id)x.wall=w.id});w.a=[...o.a];C.M.walls=C.M.walls.filter(x=>x!==o);go=true;break}}}}
function markRange(w,s1,s2){const L=C.info(w).L;if(s1>s2)[s1,s2]=[s2,s1];s1=Math.max(0,s1);s2=Math.min(L,s2);if(s2-s1<.05)return null;
 for(const o of C.opsOf(w)){const a=o.t-o.w/2,b=o.t+o.w/2;if(a<s1&&b>s1)s1=a;if(a<s2&&b>s2)s2=b}
 if(s1<.05)s1=0;if(s2>L-.05)s2=L;
 const un=!!w.ab;let piece=w;
 if(s2<L)C.splitWallAt(w,s2);if(s1>0)piece=C.splitWallAt(w,s1)||w;
 if(un){delete piece.ab;merge(piece)}else{piece.ab=true;piece.ph='b';C.M.open.forEach(o=>{if(o.wall===piece.id){o.ab=true;o.ph='b'}})}
 if(C.M.pv!=='umbau')C.M.pv='umbau';C.commit();
 C.say(un?'Wandstück '+fm(s2-s1)+' m bleibt bestehen.':'Wandstück '+fm(s2-s1)+' m als Abbruch markiert (gelb). Die Wand ist dort geteilt.');return piece}
H.toolOpt.push(t=>{
 if(t==='abbr')return '<h4>Wand abbrechen</h4><div class="seg">'+[['abschnitt','Stück'],['punkte','2 Punkte'],['ganz','Ganz']].map(([k,n])=>`<button data-abm="${k}" class="${AB.mode===k?'on':''}">${n}</button>`).join('')+'</div><p class="sub">'+
  ({abschnitt:'Klick auf eine Wand: nur das Stück bis zu den nächsten Anschlüssen. Freie Wand: bis zum nächsten Fenster, sonst ganze Wand.',punkte:'Anfang und Ende auf der Wand anklicken; rastet an Anschlüssen, Ecken und Fenstern.',ganz:'Klick markiert die ganze Wand.'})[AB.mode]+'</p>';
 if(t==='wall')return '<h4>Winkelfang</h4><div class="seg">'+[[15,'15°'],[45,'45°'],[90,'90°'],[0,'frei']].map(([k,n])=>`<button data-wfang="${k}" class="${F.step===k?'on':''}">${n}</button>`).join('')+'</div><p class="sub">'+(F.lock!=null?'Winkel '+fmA(F.lock)+' gehalten («winkel frei» löst). ':'')+'Tippen: «4.20&lt;30» oder «L 4.20 W 30» = Länge und Winkel (0° = Osten, gegen den Uhrzeigersinn). Alt = frei.</p>';
 if(t==='achse'&&!C.raster/* mod:raster übernimmt */)return '<h4>Achsraster</h4><p class="sub">Zwei Punkte klicken. Senkrechte Achsen heissen 1, 2, 3, waagrechte A, B, C. Befehl «Achsraster 4 3 5.00» setzt ein ganzes Raster.</p>';
 if(t==='hilfsl')return '<h4>Hilfslinie</h4><p class="sub">Zwei Punkte klicken oder ziehen. Unendlich lang, fangbar, nicht im Druck. «Hilfslinien löschen» entfernt alle im Geschoss.</p>';
});
H.start.push(()=>{
 document.getElementById('topt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.abm){AB.mode=b.dataset.abm;AB.first=null;ABP=null;C.toolOpt();C.renderPlan()}
  if(b.dataset.wfang!==undefined){F.step=+b.dataset.wfang;F.lock=null;saveF();C.toolOpt();C.say(F.step?'Winkelfang '+F.step+'°.':'Winkel frei.')}});
 document.getElementById('props').addEventListener('click',onPropsClick);
 document.getElementById('props').addEventListener('change',onPropsChange);
});

/* ---------- Zeiger-Haken ---------- */
// Bearbeiten-Befehl läuft (Spiegeln, Ausrichten, Stutzen …): der Klick gehört ihm, nicht der Auswahl (sonst wählte er z. B. eine Achse)
H.start.push(()=>H.down.unshift((e,p)=>{if(!FX||C.viewMode!=='plan'||e.button!==0)return false;fxClick(e,p);return true}));// nach allen Modulen: zuvorderst
H.down.push((e,p)=>{if(C.viewMode!=='plan'||e.button!==0)return false;
 if(FX){fxClick(e,p);return true}
 if(C.tool==='achse'||C.tool==='hilfsl'){const q=snapAt(p);if(!PEND){PEND=q;C.drawPts=[q];DOWN={x:e.clientX,y:e.clientY}}else{C.drawPts=[];finishLine(q)}C.renderPlan();return true}
 if(C.tool==='abbr'&&AB.mode!=='ganz'){const w=wallUnder(e,p);if(!w){AB.first=null;return false}
  const s=sOf(w,p);
  if(AB.mode==='abschnitt'){const [lo,hi,,fr]=segAt(w,s);ABP=null;const L=C.info(w).L,un=!!w.ab;markRange(w,lo,hi);if(fr&&!un)C.say(fr===1||(lo<.05&&hi>L-.05)?'Freie Wand ohne Anschlüsse: ganze Wand '+fm(hi-lo)+' m als Abbruch markiert (gelb gestrichelt). Für ein Teilstück «2 Punkte» wählen.':'Wand ohne Anschlüsse: Stück '+fm(hi-lo)+' m bis zum nächsten Fenster bzw. Wandende als Abbruch markiert (gelb gestrichelt).');return true}// mod:bedienung Meldung
  const sn=snapS(w,s);if(!AB.first||AB.first.w!==w){AB.first={w,s:sn};C.say('Anfang gesetzt ('+fm(sn)+' m ab Wandende). Jetzt das Ende auf derselben Wand anklicken.');C.renderPlan();return true}
  const a=AB.first.s;AB.first=null;ABP=null;markRange(w,a,sn);return true}
 return false});
H.move.push((e,p)=>{LASTP=p;if(C.viewMode!=='plan'||C.panSt)return false;
 if(FX){C.cursor=p;snapAt(p);C.renderPlan();return true}
 if(C.tool==='achse'||C.tool==='hilfsl'){C.cursor=p;snapAt(p);C.preview=null;C.renderPlan();return true}
 if(C.tool==='abbr'){ABP=null;const w=AB.mode==='ganz'?null:C.wallAt(p,.05)&&C.wallAt(p,.05).w;if(w){const s=sOf(w,p);
   if(AB.mode==='abschnitt'){const [lo,hi,st,fr]=segAt(w,s);ABP={w,s1:lo,s2:hi,st,un:!!w.ab,fr,ganz:lo<.05&&hi>C.info(w).L-.05}}
   else{const sn=snapS(w,s);if(AB.first&&AB.first.w===w)ABP={w,s1:Math.min(AB.first.s,sn),s2:Math.max(AB.first.s,sn),st:stations(w),un:!!w.ab};else ABP={w,s1:Math.max(0,sn-.01),s2:sn+.01,st:stations(w),un:!!w.ab}}}
  return false}
 return false});
H.up.push((e,p)=>{if(C.viewMode!=='plan')return false;
 if((C.tool==='achse'||C.tool==='hilfsl')&&PEND&&DOWN&&Math.hypot(e.clientX-DOWN.x,e.clientY-DOWN.y)>8){DOWN=null;const q=snapAt(p);C.drawPts=[];finishLine(q);C.renderPlan();return true}
 DOWN=null;return false});
H.keys.push((e,k)=>{
 if(k==='escape'){if(FX){FX=null;FXBASE=null;C.snapInfo=null;C.say('Abgebrochen.');C.renderPlan();return true}
  if(PEND){PEND=null;C.drawPts=[];C.renderPlan();return true}
  if(AB.first){AB.first=null;C.renderPlan();return true}}
 if(C.tool==='wall'&&C.drawPts.length&&(e.key==='<'||e.key==='@'||k==='l')){const c=document.getElementById('cmd');c.focus();c.value=e.key==='l'||e.key==='L'?'L ':e.key;e.preventDefault();return true}
 return false});

/* ---------- Bearbeiten ---------- */
const ARR={wall:'walls',room:'rooms',stair:'stairs',text:'texts',dim:'dims',kamin:'kamine',axes:'axes',hlines:'hlines'};
function selIds(){const s=C.hl.size?[...C.hl]:C.sel?[C.sel]:[];return s.filter(id=>C.findAny(id)&&id!=='PK'&&id!=='DACH')}
function ptsOf(el,k){if(k==='wall'||k==='axes'||k==='hlines')return[el.a,el.b];if(k==='room')return el.poly;if(k==='stair')return[el.a];if(k==='text')return[el.p];if(k==='dim'){C.chainNorm(el);return el.pts}if(k==='kamin')return[[el.x,el.y]];
 if(k==='open'){const w=C.M.walls.find(x=>x.id===el.wall);return w?[C.pt(C.info(w),el.t,0)]:[]}return[]}
function center(ids){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const id of ids)for(const q of ptsOf(C.findAny(id),C.kindOf(id))){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}return x0<x1+1e-9?[(x0+x1)/2,(y0+y1)/2]:null}
function newId(k,el){if(k==='axes')return xid(axes(),'AXS');if(k==='hlines')return xid(hlines(),'HLN');if(k==='kamin')return xid(C.M.kamine||[],'K');
 return C.nid({wall:'W',room:'R',stair:'S',text:'TX',dim:'D'}[k])}
function cloneEl(id){const el=C.findAny(id),k=C.kindOf(id),arr=ARR[k];if(!arr)return null;const c=JSON.parse(JSON.stringify(el));delete c.hide;delete c.nr;c.id=newId(k,el);
 if(k==='axes')c.name=nextAxisName(Math.abs(c.b[1]-c.a[1])>Math.abs(c.b[0]-c.a[0]));
 (C.M[arr]=C.M[arr]||[]).push(c);
 if(k==='wall')for(const o of C.opsOf(el)){const oc=JSON.parse(JSON.stringify(o));delete oc.hide;delete oc.nr;oc.id=C.nid(o.kind==='fenster'?'F':'T');oc.wall=c.id;C.M.open.push(oc)}
 return c.id}
// fp: Punktabbildung, fv: Richtungsabbildung, mir: spiegelnd
function apply(id,fp,fv,mir){const el=C.findAny(id),k=C.kindOf(id);if(!el)return;
 if(k==='wall'){el.a=fp(el.a);el.b=fp(el.b);if(mir){[el.a,el.b]=[el.b,el.a];const L=dist(el.a,el.b);C.M.open.forEach(o=>{if(o.wall===el.id){o.t=L-o.t;C.rahmenverb.tausch(o);if(o.kind==='tuer')o.hinge=o.hinge==='l'?'r':'l'}})}}
 else if(k==='axes'||k==='hlines'){el.a=fp(el.a);el.b=fp(el.b)}
 else if(k==='room'){el.poly=el.poly.map(fp);if(mir)el.poly.reverse()}
 else if(k==='stair'){el.a=fp(el.a);el.dir=nrm(fv(el.dir));if(mir)C.treppe2.gespiegelt(el)/* mod:treppe2 samt Drehsinn, sonst springt der zweite Lauf */}
 else if(k==='text')el.p=fp(el.p);
 else if(k==='dim'){C.chainNorm(el);el.pts=el.pts.map(fp);el.base=fp(el.base);el.dir=nrm(fv(el.dir))}
 else if(k==='kamin'){const q=fp([el.x,el.y]);el.x=q[0];el.y=q[1];const v=fv([1,0]);if(Math.abs(v[1])>.7)[el.b,el.t]=[el.t,el.b]}}
const rotF=(c,an)=>{const co=Math.cos(an),si=Math.sin(an),R=v=>[v[0]*co-v[1]*si,v[0]*si+v[1]*co];return{fp:q=>{const r=R(sub(q,c));return[r2x(c[0]+r[0]),r2x(c[1]+r[1])]},fv:R}};
const r2x=v=>Math.round(v*1e9)/1e9;// mod:genau (0.01 mm: nur Rechenrauschen weg)
const mirF=(a,b)=>{const u=nrm(sub(b,a)),M2=v=>{const d=dot(v,u);return[2*d*u[0]-v[0],2*d*u[1]-v[1]]};return{fp:q=>{const r=M2(sub(q,a));return[r2x(a[0]+r[0]),r2x(a[1]+r[1])]},fv:M2}};
const movF=d=>({fp:q=>[q[0]+d[0],q[1]+d[1]],fv:v=>v});// mod:genau Endpunkte nie einzeln runden
function done(msg,ids){C.refitRooms=true;C.commit();if(ids){C.hl=new Set(ids.filter(id=>C.findAny(id)));C.sel=null;if(C.hl.size===1){C.sel=[...C.hl][0];C.hl.clear()}C.refresh()}return msg}
const movable=ids=>ids.filter(id=>C.kindOf(id)!=='open');
function opDreh(an,c){const ids=movable(selIds());if(!ids.length)return 'Zuerst Bauteile wählen (Fenster und Türen wandern mit ihrer Wand).';c=c||center(ids);const T=rotF(c,an*DEG);ids.forEach(id=>apply(id,T.fp,T.fv,false));return done('Um '+fmA(an)+' gedreht (Drehpunkt '+fm(c[0])+' / '+fm(c[1])+').',ids)}
function opSpiegel(a,b,copy){let ids=movable(selIds());if(!ids.length)return 'Zuerst Bauteile wählen.';if(dist(a,b)<1e-4)return 'Achse zu kurz.';if(copy)ids=ids.map(cloneEl).filter(Boolean);const T=mirF(a,b);ids.forEach(id=>apply(id,T.fp,T.fv,true));return done(copy?'Gespiegelte Kopie erstellt.':'Gespiegelt.',ids)}
function opVersatz(d,side){const ids=selIds().filter(id=>C.kindOf(id)==='wall');if(!ids.length)return 'Versatz geht mit Wänden: zuerst eine Wand wählen.';
 const out=[];for(const id of ids){const w=C.findAny(id),I=C.info(w);let sg=1;if(side){sg=dot(sub(side,w.a),I.n)>=0?1:-1}const c=cloneEl(id);const T=movF(mul(I.n,sg*d));apply(c,T.fp,T.fv,false);out.push(c)}
 return done(out.length+' Wand'+(out.length>1?'e':'')+' im Abstand '+fm(d)+' m kopiert.',out)}
function opReihe(n,d,dir){const ids=movable(selIds());if(!ids.length)return 'Zuerst Bauteile wählen.';n=Math.max(1,Math.min(50,Math.round(n)));
 if(!dir){const w=ids.length===1&&C.kindOf(ids[0])==='wall'?C.findAny(ids[0]):null;dir=w?C.info(w).n:C.schirm.zuModell([1,0])}dir=nrm(dir);const out=[];
 for(let i=1;i<=n;i++)for(const id of ids){const c=cloneEl(id);if(!c)continue;const T=movF(mul(dir,d*i));apply(c,T.fp,T.fv,false);out.push(c)}
 return done(n+' Kopie'+(n>1?'n':'')+' im Abstand '+fm(d)+' m.',ids)}
function opTeilen(w,s){if(!w)return 'Zuerst eine Wand wählen.';const I=C.info(w);if(s<.05||s>I.L-.05)return 'So nahe am Wandende lässt sich nicht teilen.';
 if(C.opsOf(w).some(o=>s>o.t-o.w/2-.001&&s<o.t+o.w/2+.001))return 'Hier liegt ein Fenster oder eine Tür – daneben teilen.';
 const w2=C.splitWallAt(w,s);if(!w2)return 'Teilen ging nicht.';return done('Wand geteilt: '+fm(s)+' m + '+fm(I.L-s)+' m.',[w.id,w2.id])}
function opStutzen(tw){const ids=selIds().filter(id=>C.kindOf(id)==='wall'&&id!==tw.id);if(!ids.length)return 'Zuerst die Wand wählen, die gestutzt oder verlängert werden soll, dann die Zielwand anklicken.';let n=0;
 for(const id of ids){const w=C.findAny(id);const X=xLine({a:w.a,b:w.b,inf:true},{a:tw.a,b:tw.b,inf:true});if(!X)continue;const I=C.info(w);
  const k=dist(X,w.a)<dist(X,w.b)?'a':'b';const old=[...w[k]];if(k==='a'){const da=dot(sub(X,old),I.u);C.M.open.forEach(o=>{if(o.wall===w.id)o.t-=da})}w[k]=[r2x(X[0]),r2x(X[1])];
  // Fenster ausserhalb der neuen Länge entfernen
  const L=dist(w.a,w.b);C.M.open=C.M.open.filter(o=>o.wall!==w.id||(o.t-o.w/2>-.001&&o.t+o.w/2<L+.001));n++}
 if(!n)return 'Die Wände sind parallel – nichts zu stutzen.';return done(n+' Wand'+(n>1?'e':'')+' bis an die Zielwand geführt.',ids)}
function opAusrichten(tw,p){const ids=selIds().filter(id=>C.kindOf(id)==='wall'&&id!==tw.id);if(!ids.length)return 'Zuerst die Wand wählen, die ausgerichtet werden soll, dann die Flucht der Zielwand anklicken.';
 C.joints();const TI=C.info(tw),side=dot(sub(p,TI.a),TI.n)>=0?1:-1,fl=add(TI.a,mul(TI.n,side*TI.T/2));let n=0,skip=0;
 for(const id of ids){const w=C.findAny(id),I=C.info(w);if(Math.abs(cr(I.u,TI.u))>1e-3){skip++;continue}
  // Wandseite, die in dieselbe Richtung schaut wie die gewählte Flucht
  const sg=dot(I.n,TI.n)*side>0?1:-1,face=add(I.a,mul(I.n,sg*I.T/2)),off=dot(sub(fl,face),I.n);if(Math.abs(off)<1e-5){n++;continue}
  const dr=C.wallDragStart(w,I.a);C.wallDragMove(dr,off);n++}
 if(!n)return skip?'Nur parallele Wände lassen sich an einer Flucht ausrichten.':'Nichts ausgerichtet.';return done(n+' Wand'+(n>1?'e':'')+' bündig an der Flucht ausgerichtet.',ids)}

// Bearbeiten im Plan: Punkte klicken
const FXTXT={dreh:'Drehpunkt anklicken (Esc bricht ab).',spiegeln:'Ersten Punkt der Spiegelachse anklicken.',versatz:'Seite anklicken, auf der die Kopie entstehen soll.',stutzen:'Zielwand anklicken.',teilen:'Punkt auf der Wand anklicken, wo geteilt wird.',reihe:'Richtung anklicken (vom gewählten Bauteil aus).',ausrichten:'Flucht (Wandseite) der Zielwand anklicken.'};
function fxStart(op){if((op==='stutzen'||op==='runden')&&C.abrunden)return C.abrunden.start(op);/* mod:abrunden bleibendes Werkzeug */if(!selIds().length&&op!=='teilen'){C.say('Zuerst Bauteile wählen.');return 'Zuerst Bauteile wählen.'}if(C.tool!=='sel')C.setTool('sel');
 FX={op,pts:[]};FXBASE=op==='reihe'||op==='versatz'?center(movable(selIds())):null;C.say(FXTXT[op]);C.renderPlan();if((op==='versatz'||op==='reihe')&&C.befehle)C.befehle.werte(op);/* Abstand und Anzahl eintippen */return FXTXT[op]}
function val(id,def){const e=document.getElementById(id);const v=e?C.numv(e.value):NaN;return isNaN(v)?def:v}
function fxClick(e,p){const op=FX.op,s=C.snapPoint(p,{ends:true,faces:true}),q=s.p;let r=null;
 if(op==='dreh'){FX=null;r=opDreh(val('fx_w',90),q)}
 else if(op==='spiegeln'){if(!FX.pts.length){FX.pts.push(q);FXBASE=q;C.say('Zweiten Punkt der Spiegelachse anklicken.');return}const a=FX.pts[0];FX=null;r=opSpiegel(a,q,!!(document.getElementById('fx_k')||{}).checked)}
 else if(op==='versatz'){FX=null;r=opVersatz(val('fx_d',120)/100,p)}
 else if(op==='reihe'){const c=FXBASE;FX=null;let d=C.schirm.vonModell(sub(q,c));if(len(d)<1e-3)d=[1,0];const an=Math.round(Math.atan2(d[1],d[0])/(15*DEG))*15*DEG;r=opReihe(val('fx_n',3),val('fx_a',250)/100,C.schirm.zuModell([Math.cos(an),Math.sin(an)]))}
 else if(op==='stutzen'||op==='ausrichten'){const w=wallUnder(e,p);if(!w){C.say('Dort ist keine Wand. '+FXTXT[op]);return}FX=null;r=op==='stutzen'?opStutzen(w):opAusrichten(w,p)}
 else if(op==='teilen'){let w=C.sel&&C.kindOf(C.sel)==='wall'?C.findAny(C.sel):null;const u=wallUnder(e,p);if(u)w=u;if(!w){C.say('Dort ist keine Wand. '+FXTXT.teilen);return}FX=null;r=opTeilen(w,Math.round(sOf(w,q)/C.gs())*C.gs())}
 FXBASE=null;C.snapInfo=null;if(r)C.say(r);C.renderPlan()}

// Werkzeugleiste im Eigenschaftenfeld
function bar(){const ids=selIds();if(!ids.length||C.viewMode==='layout')return '';const k=ids.map(C.kindOf),walls=k.filter(x=>x==='wall').length;if(k.every(x=>x==='open'||x==='smass'))return '';/* Schnittmasse: verschieben und löschen, sonst nichts */
 const b=(op,t,ti,w)=>`<button class="ib" data-fx="${op}" title="${ti}" style="${w?'width:96px;flex:none;':''}margin:0">${t}</button>`,inp=(id,v,t,w=52)=>`<input id="${id}" type="number" value="${v}" title="${t}" style="width:${w}px;flex:none">`,u=t=>`<span class="sub" style="margin:0">${t}</span>`,R=h=>`<div style="display:flex;gap:6px;align-items:center;margin:4px 0">${h}</div>`;
 return `<div id="fxbar" style="margin-top:10px;border-top:1px solid #e3e6ea;padding-top:8px"><p class="ttl" style="font-size:13px">Bearbeiten</p>`+
  R(b('dreh','Drehen','um einen Punkt: Knopf, dann Drehpunkt klicken',1)+inp('fx_w',90,'Winkel ° (gegen den Uhrzeigersinn)')+u('°'))+
  R(b('spiegeln','Spiegeln','an einer Achse aus zwei Punkten',1)+`<label class="sub" style="display:flex;align-items:center;gap:4px;margin:0"><input id="fx_k" type="checkbox" style="width:auto">Kopie behalten</label>`)+
  (walls?R(b('versatz','Versatz','Kopie parallel im Abstand: Knopf, dann Seite klicken',1)+inp('fx_d',120,'Abstand cm')+u('cm')):'')+
  R(b('reihe','Reihe','Kopien mit gleichem Abstand: Knopf, dann Richtung klicken',1)+inp('fx_n',3,'Anzahl Kopien',42)+u('×')+inp('fx_a',250,'Abstand cm')+u('cm'))+
  (walls?R(b('stutzen','Stutzen/Verl.','Stutzen oder Verlängern bis an eine andere Wand')+(ids.length===1?b('teilen','Teilen','an einem Punkt in zwei Wände'):'')+b('ausrichten','Ausrichten','an die Flucht einer anderen Wand')):'')+
  `<p class="sub">Knopf drücken, dann im Plan klicken. Esc bricht ab. Befehle: «dreh 90», «spiegeln», «versatz 1.20», «reihe 4 2.50», «teilen», «stutzen», «ausrichten».</p></div>`}
H.refresh.push(()=>{const p=document.getElementById('props');if(!p||document.getElementById('fxbar'))return;const h=bar();if(h)p.insertAdjacentHTML('beforeend',h)});
function onPropsClick(e){const b=e.target.closest('[data-fx],[data-fang-act]');if(!b)return;
 if(b.dataset.fx){fxStart(b.dataset.fx);return}
 const a=b.dataset.fangAct;if(a==='del'){const id=C.sel;C.del(id);C.sel=null;C.commit()}}
function onPropsChange(e){const k=e.target.dataset.fk;if(!k)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;if(k==='axname'){el.name=e.target.value.trim()||el.name;C.commit()}}
H.props.push((el,id)=>{if(!el||!id)return;const k=C.kindOf(id);
 if(k==='axes')return `<p class="ttl">Achse ${esc(el.name)}</p><p class="sub">Achsraster · gilt für alle Geschosse, fangbar</p>`+C.row('Name',`<input data-fk="axname" value="${esc(el.name)}">`)+C.row('Länge',`<output>${fm(dist(el.a,el.b))} m</output>`)+`<div class="btns"><button class="ib rot" data-fang-act="del">Löschen</button></div>`+bar();
 if(k==='hlines')return `<p class="ttl">Hilfslinie</p><p class="sub">Nur am Bildschirm, nicht im Druck. Fangbar.</p><div class="btns"><button class="ib rot" data-fang-act="del">Löschen</button></div>`;
});

/* ---------- Befehlszeile ---------- */
const N='(-?\\d+(?:[.,]\\d+)?)',nv=s=>C.numv(s);
function wallBy(L,an){const dp=C.drawPts;if(C.tool!=='wall'||!dp.length)return 'Zuerst mit dem Werkzeug Wand den Startpunkt anklicken.';const a=dp[dp.length-1],b=add(a,[Math.cos(an*DEG)*L,Math.sin(an*DEG)*L]);/* mod:genau Länge und Winkel exakt */
 if(C.bedienung2&&C.bedienung2.REF==='aussen')return C.bedienung2.placeSeg(b)?'Wand '+(C.fmMm||fm)(L)+' m aussen unter '+fmA(an)+' gesetzt.':'Länge zu klein.';
 if(C.bedienung2&&C.bedienung2.tippe&&C.bedienung2.REF==='achse'&&!C.bedienung2.istAW())return C.bedienung2.tippe(L,[Math.cos(an*DEG),Math.sin(an*DEG)])?'Wand '+(C.fmMm||fm)(L)+' m unter '+fmA(an)+' gesetzt.':'Länge zu klein.';
 const w=C.addWall(C.M.cur,a,b,C.wtype);if(C.splitRoomsByWall)C.splitRoomsByWall(w);/* mod:raumfl */dp.push(b);C.commit();return 'Wand '+fm(L)+' m unter '+fmA(an)+' gesetzt.'}
H.commands.push((s,q)=>{
 let m;
 // Wandzeichnen: Länge und Winkel
 if((m=s.match(new RegExp('^@?'+N+'\\s*<\\s*'+N+'$')))&&C.tool==='wall')return wallBy(nv(m[1]),C.schirm.winkel(nv(m[2])));
 if((m=s.match(new RegExp('^l(?:änge)?\\s*'+N+'\\s*(?:m\\s*)?w(?:inkel)?\\s*'+N+'\\s*°?$'))))return wallBy(nv(m[1]),C.schirm.winkel(nv(m[2])));
 if((m=s.match(new RegExp('^(?:<\\s*'+N+'|'+N+'\\s*<|w(?:inkel)?\\s+'+N+'\\s*°?)$')))){F.lock=nv(m[1]||m[2]||m[3]);if(C.tool==='wall')C.toolOpt();return 'Winkel '+fmA(F.lock)+' gehalten: Länge tippen oder klicken. «winkel frei» löst.'}
 if(/^winkel (frei|aus|lösen)$/.test(s)){F.lock=null;if(C.tool==='wall')C.toolOpt();return 'Winkel frei.'}
 if((m=s.match(/^winkelfang\s*(\d+|frei|aus)/))){F.step=/frei|aus/.test(m[1])?0:+m[1];F.lock=null;saveF();if(C.tool==='wall')C.toolOpt();return F.step?'Winkelfang '+F.step+'°.':'Winkelfang aus.'}
 if(C.tool==='wall'&&C.drawPts.length&&(m=s.match(/^(\d+(?:[.,]\d+)?)$/))){const L=nv(m[1]),a=C.drawPts[C.drawPts.length-1];let an;
  if(F.lock!=null)an=C.schirm.winkel(F.lock);else if(C.preview&&C.preview.type==='wall'&&dist(C.preview.pts[1],a)>.01){const d=sub(C.preview.pts[1],a);an=Math.atan2(d[1],d[0])/DEG}else an=0;return wallBy(L,an)}
 // Achsraster
 if((m=s.match(new RegExp('^achs(?:en)?raster\\s+(\\d+)\\s*(?:x|×|\\s)\\s*(\\d+)\\s+'+N+'(?:\\s+'+N+')?$')))){const nx=+m[1],ny=+m[2],sx=nv(m[3]),sy=m[4]?nv(m[4]):sx;const e=C.extents(C.M.cur)||[0,0,0,0],x0=r2(e[0]),y0=r2(e[1]),ov=1.5;
  axes().length=0;for(let i=0;i<nx;i++){const x=x0+i*sx;addAxis([x,y0-ov],[x,y0+(ny-1)*sy+ov],String(i+1))}for(let j=0;j<ny;j++){const y=y0+j*sy;addAxis([x0-ov,y],[x0+(nx-1)*sx+ov,y],'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[j]||('A'+j))}
  C.commit();return 'Achsraster '+nx+' × '+ny+' gesetzt (Abstand '+fm(sx)+(sy!==sx?' / '+fm(sy):'')+' m), beginnend an der Gebäudeecke.'}
 if((m=s.match(new RegExp('^achse\\s+(x|y)\\s*=?\\s*'+N+'$')))){const v=nv(m[2]),e=C.extents(C.M.cur)||[0,0,10,8];const x=m[1]==='x'?addAxis([v,e[1]-1.5],[v,e[3]+1.5]):addAxis([e[0]-1.5,v],[e[2]+1.5,v]);C.commit();return 'Achse '+x.name+' gesetzt.'}
 if(/^(achsen|achsraster) (löschen|entfernen)$/.test(s)){const n=axes().length;C.M.axes=[];C.commit();return n+' Achsen gelöscht.'}
 if((m=s.match(new RegExp('^hilfslinie\\s+(x|y)\\s*=?\\s*'+N+'$')))){const v=nv(m[2]);if(m[1]==='x')addHline([v,0],[v,1]);else addHline([0,v],[1,v]);C.commit();return 'Hilfslinie '+m[1]+' = '+fm(v)+' gesetzt.'}
 if(/^hilfslinien? (löschen|entfernen)$/.test(s)){const n=hlines().filter(h=>h.lv===C.M.cur).length;C.M.hlines=hlines().filter(h=>h.lv!==C.M.cur);C.commit();return n+' Hilfslinien gelöscht.'}
 // Bearbeiten
 if((m=s.match(new RegExp('^dreh(?:en)?\\s+'+N+'\\s*°?$'))))return opDreh(nv(m[1]));
 if(/^dreh(en)?$/.test(s))return fxStart('dreh');
 if((m=s.match(/^spiegeln?\s+(x|y|senkrecht|waagrecht)(\s+kopie)?$/))){const c=center(movable(selIds()));if(!c)return 'Zuerst Bauteile wählen.';const v=m[1]==='x'||m[1]==='waagrecht';return opSpiegel(c,add(c,C.schirm.zuModell(v?[1,0]:[0,1])),!!m[2])}
 if(/^spiegeln?( kopie)?$/.test(s)){const r=fxStart('spiegeln');if(/kopie/.test(s))setTimeout(()=>{const k=document.getElementById('fx_k');if(k)k.checked=true});return r}
 if((m=s.match(new RegExp('^versatz\\s+'+N+'$')))){const d=nv(m[1]);return opVersatz(Math.abs(d),C.cursor&&d>=0?C.cursor:null)}
 if(/^versatz$/.test(s))return fxStart('versatz');
 if((m=s.match(new RegExp('^reihe\\s+(\\d+)\\s+'+N+'(?:\\s+(-?x|-?y|nord|süd|ost|west))?$')))){const S=C.schirm.zuModell,D={x:S([1,0]),'-x':S([-1,0]),y:S([0,1]),'-y':S([0,-1]),ost:[1,0],west:[-1,0],nord:[0,1],'süd':[0,-1]};return opReihe(+m[1],nv(m[2]),m[3]?D[m[3]]:null)}
 if(/^reihe$/.test(s))return fxStart('reihe');
 if((m=s.match(new RegExp('^teilen\\s+'+N+'$')))){const w=C.sel&&C.kindOf(C.sel)==='wall'?C.findAny(C.sel):null;return opTeilen(w,nv(m[1]))}
 if(/^teilen$/.test(s))return fxStart('teilen');
 if(/^(stutzen|verlängern|stutzen\/verlängern)$/.test(s))return fxStart('stutzen');
 if(/^ausrichten$/.test(s))return fxStart('ausrichten');
});
// für Tests und andere Erweiterungen
C.fang={fxStart,/* mod:fang2 */F,fang,stations,segAt,markRange,merge,opDreh,opSpiegel,opVersatz,opReihe,opTeilen,opStutzen,opAusrichten,addAxis,addHline,get FX(){return FX}};
