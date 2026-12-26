// mod:terrasse3 – Terrasse nach Christian (21.12.2026, Bilder terrasse, terrasse-ecke-unten/-oben, terrasse-flaeche):
// 1. Brüstung bis an die Fassade darüber (mod/huelle.js: Achsrichtungen statt Diagonalen), Wandstummel unter der Terrasse kein «Nocken».
//    Gleiche Wände in einer Flucht mit kleiner Lücke (≤ 25 cm, freies Ende) werden verbunden – Schichten laufen durch, nie überlagert.
// 2. Notüberlauf (NÜ) liegt unter der Brüstung: nur gestrichelt, Pfeil und «NÜ» draussen. Griff: frei auf jeder freien Kante verschieben.
// 4. Gefällepfeil kurz, Text «1.5 %» darauf; Griffe: Spitze (Ziel/Winkel, Fang an den Ecken der Fläche), Ende, Mitte (verschieben).
// 5. Entwässerung: Rechtsklick auf Ablauf/NÜ › «Art: Einlauf / Speier / Notüberlauf». Speier und NÜ gehen durch die Brüstung.
// 6. Terrassenfläche endet an der Fassade (Fang nur an Wandoberflächen); Loggia nur, wenn gedeckt und mehrheitlich umschlossen.
// 7. «AK Dach · …» steht ausserhalb, wo nichts gezeichnet ist (C.akPos, Kern roofPlan).
// Daten: C.M.terrasse[…].t3 = [{ref:[x,y], da:{art,p}, nue:{art,p}, pf:{a,b}}] (ref = Punkt in der Terrasse).
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const f1=v=>(+v).toFixed(1),r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */,esc=s=>C.esc(String(s??'')),BLUE='#0a84ff';
const ART={einlauf:'Einlauf (Dachwasser)',speier:'Speier',nue:'Notüberlauf (NÜ)'};
const ana=()=>{try{return C.huelle&&C.huelle.ana()}catch(e){return null}};
const elOf=t=>(C.M.terrasse||[]).find(e=>e.lv===t.hi.id);
const inSet=(A,t,p,deck)=>{const k=A.at(p);return k>=0&&!!(deck?t.deck[k]:t.set[k])};
const deckPt=(A,t)=>{for(const k of t.cells)if(t.deck[k])return[r4(A.cx(k%A.nx)),r4(A.cy((k/A.nx)|0))];return[(t.bx[0]+t.bx[2])/2,(t.bx[1]+t.bx[3])/2]};
function ent(t,make){const A=ana(),el=elOf(t);if(!A||!el)return null;let e=(Array.isArray(el.t3)?el.t3:[]).find(q=>q&&q.ref&&inSet(A,t,q.ref));
 if(!e&&make){if(!Array.isArray(el.t3))el.t3=[];e={ref:deckPt(A,t)};el.t3.push(e);el.fix=1}return e}
// freie Kanten (genaues Polygon von mod/gelaender.js), sonst Zellränder
function edges(t){const g=C.gelP?C.gelP(t):null;if(g&&g.free&&g.free.length)return g.free.map(e=>({a:e.a,b:e.b,n:e.n}));return(t.outer||[]).map(e=>({a:e.a,b:e.b,n:e.n}))}
function onEdge(t,p){let best=null,bd=1e9;for(const e of edges(t)){const u=sub(e.b,e.a),L=len(u);if(L<.3)continue;const v=mul(u,1/L),s=Math.max(.12,Math.min(L-.12,dot(sub(p,e.a),v))),q=add(e.a,mul(v,s)),d=len(sub(q,p));if(d<bd){bd=d;best={p:q,n:e.n,v}}}
 if(best)best.w=parW(t,best.p,best.n);return best}
function parW(t,q,n){const A=ana();if(!A)return .3;for(let d=.01;d<1.2;d+=.01){const k=A.at(add(q,mul(n,-d)));if(k<0)continue;if(t.deck[k])return d}return .3}
// Elemente einer Terrasse: Ablauf (da) und Notüberlauf (nue), Art umschaltbar
function items(t){const e=ent(t,false)||{},out=[];
 const zk=(()=>{try{return C.t3zk?C.t3zk(t):null}catch(_){return null}})();
 for(const k of ['da','nue']){const s=e[k]||{},art=s.art||(k==='da'?'einlauf':'nue');let p=s.p||(k==='da'?daIn(t):(zk&&zk.p)||(t.nue0||t.nue||{}).p);if(!p||k==='nue'&&!s.p&&C.randWeg&&C.randWeg(t,p))continue;
  if(art==='einlauf'){out.push({k,art,p})}else{const q=onEdge(t,p);if(q)out.push({k,art,p:q.p,n:q.n,v:q.v,w:q.w})}}
 return out}
// Ablauf automatisch: mindestens 30 cm von jedem Rand (sonst lag er auf der Brüstung)
// Ablauf ganz auf der Fläche, in der Ecke 20 cm von beiden Rändern (Christian 25.12.2026: «kann nicht in der Betonwand rein sein»)
function inP(p,R){let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function dSeg(p,a,b){const v=sub(b,a),L=dot(v,v)||1e-12,r=Math.max(0,Math.min(1,dot(sub(p,a),v)/L));return len(sub(p,add(a,mul(v,r))))}
function daEcke(t,q,m=.2){const G=C.gelP?C.gelP(t):null;if(!G||!G.deck||!G.deck.length||!q)return null;let best=null,bd=1e9;
 const ring=P=>Array.isArray(P[0]&&P[0][0])?P[0]:P,D=G.deck.map(ring).filter(R=>R&&R.length>2),Pa=(G.par||[]).map(ring).filter(R=>R&&R.length>2),all=D.concat(Pa);
 const odd=(x,Rs)=>Rs.reduce((c,R)=>c!==inP(x,R),false),ok=x=>odd(x,D)&&!odd(x,Pa)&&all.every(h=>h.every((a,i)=>dSeg(x,a,h[(i+1)%h.length])>m-.005));
 for(const R of D){const ar=R.reduce((s,a,i)=>s+cr(a,R[(i+1)%R.length]),0)/2,sg=ar>0?1:-1,n=R.length;
  for(let i=0;i<n;i++){const a=R[(i+n-1)%n],c=R[i],b=R[(i+1)%n],e1=nrm(sub(c,a)),e2=nrm(sub(b,c));if(cr(e1,e2)*sg<=1e-6)continue;/* nur konvexe Ecken */
   const n1=[-e1[1]*sg,e1[0]*sg],n2=[-e2[1]*sg,e2[0]*sg],k=m/(1+dot(n1,n2)),x=add(c,add(mul(n1,k),mul(n2,k)));if(!ok(x))continue;const d=len(sub(x,q));if(d<bd){bd=d;best=x}}}
 return best}
function frei(t,x){const G=C.gelP?C.gelP(t):null;if(!G)return true;const ring=P=>Array.isArray(P[0]&&P[0][0])?P[0]:P;return !(G.par||[]).map(ring).filter(R=>R&&R.length>2).reduce((c,R)=>c!==inP(x,R),false)}
function daIn(t){if(t._t3da)return t._t3da;const A=ana();if(!t.da0)t.da0=t.da;let q=t.da0;if(!A||!q)return q;{const e=daEcke(t,q);if(e&&len(sub(e,q))<1.5){t._t3da=e;return e}}let c=[0,0],n=0;for(const k of t.cells)if(t.deck[k]){c=add(c,[A.cx(k%A.nx),A.cy((k/A.nx)|0)]);n++}c=mul(c,1/(n||1));
 const ok=p=>{for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!inSet(A,t,add(p,[Math.cos(a)*.32,Math.sin(a)*.32]),true))return false}return true};
 for(let i=0;i<60&&!ok(q);i++)q=add(q,mul(nrm(sub(c,q)),.05));t._t3da=q;return q}
// Gefällepfeil: [Ende, Spitze]
function pfeil(t){const e=ent(t,false);if(e&&e.pf&&e.pf.a&&e.pf.b)return[e.pf.a,e.pf.b];const A=ana();if(!A)return null;
 const it=items(t),x0=it.find(x=>x.art==='einlauf')||it[0]||{p:t.da},rand=x0.art&&x0.art!=='einlauf'&&x0.n,/* Speier/NÜ: Pfeil auf der Fläche davor, rechtwinklig zum Rand, nie auf der Brüstung */
  da=rand?add(x0.p,mul(x0.n,-(x0.w||.3))):x0.p,bx=t.bx,w=bx[2]-bx[0],h=bx[3]-bx[1];
 const dir=rand?mul(x0.n,-1):w>=h?[Math.sign((bx[0]+bx[2])/2-da[0])||1,0]:[0,Math.sign((bx[1]+bx[3])/2-da[1])||1];
 const head=add(da,mul(dir,.4));let L=1.0;while(L>.4){if(inSet(A,t,add(head,mul(dir,L)),true))break;L-=.1}return[add(head,mul(dir,L)),head]}
const W2S=p=>C.W2S(p),PS=ps=>ps.map(q=>W2S(q).map(f1).join(',')).join(' ');
function txt(p,s,mm,extra=''){const q=W2S(p),fs=Math.max(7,C.T(mm));return`<text x="${f1(q[0])}" y="${f1(q[1])}" font-size="${f1(fs)}" font-family="${C.FONT}" ${extra} pointer-events="none">${s}</text>`}
function arrowSvg(a,b,col){const A=W2S(a),B=W2S(b),u=nrm(sub(B,A)),h=Math.max(5,C.T(2)),n=[-u[1],u[0]];
 return`<path d="M${f1(A[0])} ${f1(A[1])}L${f1(B[0]-u[0]*h*.6)} ${f1(B[1]-u[1]*h*.6)}" stroke="${col}" stroke-width="${C.lw(.18)}" fill="none"/><path d="M${f1(B[0])} ${f1(B[1])}l${f1(-u[0]*h+n[0]*h*.35)} ${f1(-u[1]*h+n[1]*h*.35)}l${f1(-n[0]*h*.7)} ${f1(-n[1]*h*.7)}z" fill="${col}"/>`}
function daSym(p,col){const r=.15,q=W2S(p),R=r*C.pv.s,c=.08*C.pv.s;return`<rect x="${f1(q[0]-R)}" y="${f1(q[1]-R)}" width="${f1(2*R)}" height="${f1(2*R)}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.25)}"/><circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(c)}" fill="none" stroke="${col}" stroke-width="${C.lw(.18)}"/><path d="M${f1(q[0]-c*.7)} ${f1(q[1]-c*.7)}L${f1(q[0]+c*.7)} ${f1(q[1]+c*.7)}M${f1(q[0]+c*.7)} ${f1(q[1]-c*.7)}L${f1(q[0]-c*.7)} ${f1(q[1]+c*.7)}" stroke="${col}" stroke-width="${C.lw(.13)}"/>`}
const dash=()=>`stroke-dasharray="${f1(Math.max(2,C.T(1)))} ${f1(Math.max(1.5,C.T(.6)))}"`;
// Text neben einem Auslass: in Richtung n, Ausrichtung nach Richtung
function lblAt(p,n,s,col){const q=W2S(p),dn=[n[0],-n[1]],fs=Math.max(7,C.T(2.2)),anc=Math.abs(dn[0])>.5?(dn[0]>0?'start':'end'):'middle',dy=dn[1]>.5?fs*.9:dn[1]<-.5?-fs*.2:fs*.35;
 return`<text x="${f1(q[0]+dn[0]*fs*.3)}" y="${f1(q[1]+dy)}" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${col}" text-anchor="${anc}" pointer-events="none" data-t3l="1">${s}</text>`}
// «DA» neben dem Ablauf (Christian 25.12.2026 22:00: «Abdichtung 1.5 %», «DA», Pfeil und Kote übereinander): rechts, links, oben oder unten am Bildschirm,
// nicht auf der Brüstung und nicht auf der Seite, von der der Gefällepfeil kommt
function daTxt(x,col,t){const q=W2S(x.p),R=.15*C.pv.s,fs=Math.max(7,C.T(1.8)),b1=sub(W2S(add(x.p,[1,0])),q),b2=sub(W2S(add(x.p,[0,1])),q),det=b1[0]*b2[1]-b1[1]*b2[0]||1,
  wOf=d=>[x.p[0]+(d[0]*b2[1]-d[1]*b2[0])/det,x.p[1]+(b1[0]*d[1]-b1[1]*d[0])/det];let ar=null;
 try{const F=t&&C.gef6&&C.gef6.felder?C.gef6.felder(t):[];const f=F.find(f=>f.D&&len(sub(f.D,x.p))<.05);if(f&&f.a&&f.b){const A=W2S(f.a),B=W2S(f.b),u=sub(B,A),l=len(u);if(l>1)ar=[u[0]/l,u[1]/l]}}catch(_){}
 const K=[[[R+3,fs*.35],'start',[1,0]],[[-(R+3),fs*.35],'end',[-1,0]],[[0,-(R+4)],'middle',[0,-1]],[[0,R+fs+2],'middle',[0,1]]];let best=K[0],bs=-1e9;
 K.forEach((k,i)=>{const c=[k[0][0]+k[2][0]*fs*.6,k[0][1]-fs*.3];let sc=-i*.1;if(t&&!frei(t,wOf(c)))sc-=10;if(ar&&dot(k[2],ar)<-.5)sc-=5;if(sc>bs){bs=sc;best=k}});
 return`<text data-t3da="1" x="${f1(q[0]+best[0][0])}" y="${f1(q[1]+best[0][1])}" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${col}" text-anchor="${best[1]}" pointer-events="none">DA</text>`}
function itemSvg(x,col,t){if(x.art==='einlauf'){const fr=q=>!t||frei(t,q);/* «DA» nicht auf die Brüstung schreiben */return daSym(x.p,col)+daTxt(x,col,t)}
 const {p,n,v,w}=x,b=x.art==='nue'?.06:.05,ins=add(p,mul(n,-w)),out=add(p,mul(n,x.art==='nue'?.12:.3));
 const Q=(a,c)=>[add(a,mul(v,-b)),add(c,mul(v,-b)),add(c,mul(v,b)),add(a,mul(v,b))];let o='';
 if(x.art==='nue'){// unter der Brüstung: nur gestrichelt, nichts überdeckt
  o+=`<polygon points="${PS(Q(ins,out))}" fill="none" stroke="${col}" stroke-width="${C.lw(.18)}" ${dash()} data-t3h="nue"/>`;
  o+=arrowSvg(add(out,mul(n,.02)),add(out,mul(n,.4)),col)+lblAt(add(out,mul(n,.48)),n,'NÜ',col)}
 else{// Speier: in der Brüstung verdeckt (gestrichelt), draussen sichtbar
  o+=`<polygon points="${PS(Q(ins,p))}" fill="none" stroke="${col}" stroke-width="${C.lw(.18)}" ${dash()} data-t3h="sp"/><polygon points="${PS(Q(p,out))}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.25)}"/>`;
  o+=arrowSvg(add(out,mul(n,.03)),add(out,mul(n,.35)),col)+lblAt(add(out,mul(n,.43)),n,'Speier',col)}
 return o}
function pfSvg(t,col){const P=pfeil(t);if(!P)return'';const [a,b]=P,A=W2S(a),B=W2S(b),u=nrm(sub(B,A));let an=Math.atan2(u[1],u[0])*180/Math.PI;if(an>90)an-=180;if(an<=-90)an+=180;
 const m=mul(add(A,B),.5),fs=Math.max(7,C.T(1.8)),nn=[Math.sin(an*Math.PI/180),-Math.cos(an*Math.PI/180)],q=add(m,mul(nn,fs*.45));
 return arrowSvg(a,b,col)+`<text x="${f1(q[0])}" y="${f1(q[1])}" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${col}" text-anchor="middle" transform="rotate(${an.toFixed(2)} ${f1(q[0])} ${f1(q[1])})" pointer-events="none" data-t3pf="txt">${C.fm(+t.s.gef||1.5).replace(/0$/,'')} %</text>`}
// Kern-Haken aus mod/huelle.js terrPlan
function plan(t,A,col,id){let o='<g pointer-events="none">';for(const x of items(t))o+=itemSvg(x,col,t);o+=pfSvg(t,col)+'</g>';t.arrowLine=(()=>{const P=pfeil(t);return P?[P[0],P[1]]:null})();
 // gleiche Lage auch für Schnitt/3D
 const da=items(t).find(x=>x.k==='da'&&x.art==='einlauf');if(da){if(!t.da0)t.da0=t.da;t.da=da.p}
 return o}
C.t3={plan,items,pfeil,ent,onEdge,ART};
// Lage des NÜ für 3D (mod/huelle.js nutzt C.zkNue)
{const zk=C.zkNue;C.t3zk=zk||null;C.zkNue=t=>{const x=(()=>{try{return items(t).find(i=>i.k==='nue'&&i.art!=='einlauf')}catch(_){return null}})();return x?{p:x.p,n:x.n,v:x.v}:(zk?zk(t):null)}}

/* ---------- Griffe ---------- */
H.planDraw.push(lv=>{if(C.viewMode!=='plan'||C.blatt)return'';const A=ana();if(!A)return'';let o='';
 for(const t of A.terr){if(t.hi.id!==lv)continue;const el=elOf(t);if(!el)continue;const isS=C.sel===el.id,key=`${esc(lv)}|${t.ci}`,G=(c,r,k,tt)=>`<g data-id="${esc(el.id)}" data-t3="${key}|${k}" style="cursor:move"><title>${tt}</title><circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${r}" fill="${isS?'#fff':'transparent'}" fill-opacity="${isS?.85:1}" stroke="${isS?BLUE:'none'}" stroke-width="1.5"/></g>`;
  for(const x of items(t)){const c=W2S(x.art==='einlauf'?x.p:add(x.p,mul(x.n,.06)));o+=G(c,isS?6:9,x.k,`${ART[x.art]} – ziehen: verschieben · Rechtsklick: Art wechseln`)}
  const P=pfeil(t);if(P){const a=W2S(P[0]),b=W2S(P[1]);
   o+=`<g data-id="${esc(el.id)}" data-t3="${key}|pfm" style="cursor:move"><title>Gefällepfeil – ziehen: verschieben</title><line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="transparent" stroke-width="10"/></g>`;
   o+=G(a,isS?5:7,'pfa','Gefällepfeil Ende – ziehen: Länge und Winkel')+G(b,isS?5:7,'pfb','Gefällepfeil Spitze – ziehen: Ziel und Winkel (Fang an den Ecken)')}}
 return o});
// Fangpunkte für den Pfeil: Ecken der Fläche, 35 cm nach innen, und die Ablaufstellen
function fangPts(t){const g=C.gelP?C.gelP(t):null,o=[];for(const L of (g&&g.deck)||[]){const n=L.length;for(let i=0;i<n;i++){const a=L[(i-1+n)%n],b=L[i],c=L[(i+1)%n],u0=nrm(sub(b,a)),u1=nrm(sub(c,b));const m=nrm(sub(u1,u0));for(const s of [1,-1]){const q=add(b,mul(m,.35*s));const A=ana();if(A&&inSet(A,t,q,true)){o.push(q);break}}}}
 for(const x of items(t))if(x.art==='einlauf')o.push(x.p);return o}
let DR=null;
const findT=(lv,ci)=>{const A=ana();return A&&A.terr.find(x=>x.hi.id===lv&&String(x.ci)===String(ci))};
H.down.unshift((e,p)=>{if(C.viewMode!=='plan'||e.button!==0||C.tool!=='sel')return false;const g=e.target.closest&&e.target.closest('[data-t3]');if(!g)return false;
 const [lv,ci,k]=g.dataset.t3.split('|'),t=findT(lv,ci);if(!t)return false;const el=elOf(t);if(el&&C.sel!==el.id)C.select(el.id);
 DR={lv,ci,k,p0:p,moved:false,P0:pfeil(t)};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.push((e,p)=>{if(!DR)return false;const t=findT(DR.lv,DR.ci);if(!t)return true;if(!DR.moved&&len(sub(p,DR.p0))*C.pv.s<3)return true;DR.moved=true;const A=ana(),en=ent(t,true);if(!en)return true;
 if(DR.k==='da'||DR.k==='nue'){const s=en[DR.k]=en[DR.k]||{},art=s.art||(DR.k==='da'?'einlauf':'nue');
  if(art==='einlauf'){if(inSet(A,t,p,true))s.p=[r4(p[0]),r4(p[1])]}else{const q=onEdge(t,p);if(q)s.p=[r4(q.p[0]),r4(q.p[1])]}}
 else{const [a0,b0]=DR.P0,d=sub(p,DR.p0);let a=a0,b=b0;
  const snap=q=>{if(e.altKey)return q;let best=q,bd=12/C.pv.s;for(const f of fangPts(t)){const dd=len(sub(f,q));if(dd<bd){bd=dd;best=f}}return best};
  if(DR.k==='pfm'){a=add(a0,d);b=add(b0,d)}else if(DR.k==='pfa')a=snap(add(a0,d));else b=snap(add(b0,d));
  if(len(sub(b,a))>.25)en.pf={a:[r4(a[0]),r4(a[1])],b:[r4(b[0]),r4(b[1])]}}
 C.renderPlan();return true});
H.up.push((e,p)=>{if(!DR)return false;const d=DR;DR=null;if(!d.moved){C.renderPlan();return true}C.commit();
 C.say(d.k==='da'||d.k==='nue'?'Entwässerung verschoben. Rechtsklick darauf: Art wechseln (Einlauf / Speier / Notüberlauf).':'Gefällepfeil geändert – Spitze fängt an den Ecken der Fläche (Alt = ohne Fang).');return true});

/* ---------- Rechtsklick: Art der Entwässerung ---------- */
H.ctx=H.ctx||[];
H.ctx.push((el,id,p)=>{if(!el||!id||C.kindOf(id)!=='terrasse'||!p)return[];const A=ana();if(!A)return[];
 const ts=A.terr.filter(t=>t.hi.id===el.lv);let best=null,bd=Math.max(.45,18/C.pv.s);
 for(const t of ts)for(const x of items(t)){const c=x.art==='einlauf'?x.p:add(x.p,mul(x.n,.05)),d=len(sub(c,p));if(d<bd){bd=d;best={t,x}}}
 const L=[];
 if(best){const {t,x}=best;L.push({t:'Entwässerung: '+ART[x.art],key:'›',sub:()=>Object.entries(ART).map(([v,n])=>({t:n+(x.art===v?' ✓':''),f:()=>setArt(t,x,v)}))})}
 const near=ts.find(t=>{const P=pfeil(t);if(!P)return false;const u=sub(P[1],P[0]),L2=dot(u,u)||1,s=Math.max(0,Math.min(1,dot(sub(p,P[0]),u)/L2));return len(sub(p,add(P[0],mul(u,s))))<bd});
 if(near){const en=ent(near,false);if(en&&en.pf)L.push({t:'Gefällepfeil zurücksetzen',f:()=>{delete en.pf;C.commit();C.say('Gefällepfeil wieder automatisch.')}})}
 return L});
function setArt(t,x,v){const en=ent(t,true);if(!en)return;const s=en[x.k]=en[x.k]||{};s.art=v;
 if(v==='einlauf'){if(x.art!=='einlauf'){const q=add(x.p,mul(x.n,-(x.w||.3)-.35));s.p=inSet(ana(),t,q,true)?[r4(q[0]),r4(q[1])]:null}}
 else{const q=onEdge(t,x.p);if(q)s.p=[r4(q.p[0]),r4(q.p[1])]}
 C.commit();C.say(ART[v]+(v==='einlauf'?' – auf der Fläche, ziehen verschiebt.':' – durch die Brüstung, ziehen verschiebt ihn dem Rand entlang.'))}

/* ---------- 1. Wände in einer Flucht mit kleiner Lücke verbinden ---------- */
H.vorCommit=H.vorCommit||[];
H.vorCommit.push(()=>{const M=C.M;if(!M||!M.walls)return;const ends=new Map();const key=q=>Math.round(q[0]*200)+','+Math.round(q[1]*200);
 for(const w of M.walls)for(const q of [w.a,w.b]){const k=w.lv+'|'+key(q);ends.set(k,(ends.get(k)||0)+1)}
 let n=0;const ws=M.walls.filter(w=>!w.arc&&!w.bg&&!w.ab);
 for(let i=0;i<ws.length;i++)for(let j=0;j<ws.length;j++){if(i===j)continue;const A=ws[i],B=ws[j];if(A.lv!==B.lv||A.type!==B.type)continue;
  const ua=nrm(sub(A.b,A.a)),ub=nrm(sub(B.b,B.a));if(Math.abs(cr(ua,ub))>.003)continue;
  for(const ka of ['a','b'])for(const kb of ['a','b']){const Pa=A[ka],Pb=B[kb],g=len(sub(Pb,Pa));if(g<.003||g>.25)continue;
   if(Math.abs(cr(ua,sub(Pb,Pa)))>.004)continue;// gleiche Achse
   const oa=A[ka==='a'?'b':'a'],ob=B[kb==='a'?'b':'a'];if(dot(sub(Pb,Pa),sub(Pa,oa))<=0||dot(sub(Pa,Pb),sub(Pb,ob))<=0)continue;// Lücke zwischen den Enden
   if((ends.get(B.lv+'|'+key(Pb))||0)>1)continue;// freies Ende wird verschoben
   {const m=[(Pa[0]+Pb[0])/2,(Pa[1]+Pb[1])/2];if(M.walls.some(w=>w!==A&&w!==B&&w.lv===A.lv&&!w.bg&&(()=>{const I=C.infC&&C.infC.get(w.id)||C.info(w);if(!I)return false;const t=dot(sub(m,I.a),I.u),d=cr(I.u,sub(m,I.a));return t>-.01&&t<I.L+.01&&Math.abs(d)<I.T/2+.01})()))continue}// Lücke ist eine anstossende Wand (Ende an fremder Wand) – nicht verbinden
   B[kb]=[Pa[0],Pa[1]];n++}}
 if(n)setTimeout(()=>C.say(`${n===1?'Eine Wand':n+' Wände'} in der Flucht mit kleiner Lücke verbunden – Schichten laufen durch.`),0)});

/* ---------- 6. Loggia nur gedeckt und mehrheitlich umschlossen ---------- */
{const k0=C.zkKlass;if(k0){C.zkKlass=t=>{const r=k0(t);if(r!=='Loggia')return r;return zuAnteil(t)>=.55?'Loggia':null};
 C.zkName=(orig=>t=>{const n=orig(t);if(n==='Loggia'&&zuAnteil(t)<.55)return null;return n})(C.zkName)}}
function zuAnteil(t){const A=ana(),g=C.gelP?C.gelP(t):null;if(!A||!g||!g.deck.length)return 0;let zu=0,all=0;
 for(const L of g.deck){const n=L.length,sg=C.polyArea(L)>0?1:-1;for(let i=0;i<n;i++){const a=L[i],b=L[(i+1)%n],l=len(sub(b,a));if(l<.05)continue;const u=mul(sub(b,a),1/l),no=[u[1]*sg,-u[0]*sg];
   const N=Math.max(1,Math.round(l/.2));for(let k=0;k<N;k++){const q=add(add(a,mul(u,(k+.5)*l/N)),mul(no,.08)),kk=A.at(q);all+=l/N;if(kk>=0&&A.IN[t.li+1][kk]&&!t.set[kk])zu+=l/N}}}
 return all?zu/all:0}

/* ---------- 7. «AK Dach» frei stellen ---------- */
// Kandidaten aussen an den Ecken des Dachumrisses; nimmt den ersten, unter dem nichts vom Gebäude liegt.
C.akPos=(corners,w,h)=>{const A=ana();if(!A)return null;const busy=q=>{const k=A.at(q);if(k<0)return false;for(const I of A.IN)if(I[k])return true;return false};
 let c=[0,0];corners.forEach(q=>c=add(c,q));c=mul(c,1/corners.length);const s=C.pv.s,gap=Math.max(3,C.T(1.2))/s,ww=w/s,hh=h/s;
 for(const q of corners){const o=[Math.sign(q[0]-c[0])||1,Math.sign(q[1]-c[1])||1];
  for(const [dx,dy] of [[o[0],o[1]],[-o[0],o[1]],[o[0],-o[1]]]){// Textkasten in Weltkoordinaten (y nach oben)
   const x0=dx>0?q[0]+gap:q[0]-gap-ww,y0=dy>0?q[1]+gap:q[1]-gap-hh;let ok=true;
   for(let i=0;i<=4&&ok;i++)for(let j=0;j<=2&&ok;j++)if(busy([x0+ww*i/4,y0+hh*j/2]))ok=false;
   if(ok)return{x:x0,y:y0+hh*.15}}}
 return null};
