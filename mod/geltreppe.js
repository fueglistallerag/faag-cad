// mod:geltreppe – Geländer an der Treppe aus demselben Baukasten wie an Terrasse und Balkon (Christian 25.12.2026: Detailplan für Staketen- und
// Glasgeländer, auch an der Treppe). Bauteil in M.gelaender: {id,lv,st:Treppe,seite:'l'|'r',art,sp}. Lage und Neigung folgen der Treppe.
//  - Das Geländer steht aussen neben dem Lauf, Montageplatten seitlich an der Laufplatte. Der Handlauf bleibt das Rohr aus treppebau.js (STX.hand),
//    die Pfosten tragen ihn mit einem Halter; ein zweiter Handlauf wird nicht gezeichnet.
//  - Gerechnet wird jedes gerade Stück waagrecht mit gelbau.js teile() und dann in die Steigung geschoben: Stäbe und Pfosten bleiben senkrecht.
//  - 1.00 m über den Stufenvorderkanten (Bürovorgabe Christian 25.12.2026, SIA 358 verlangt 90 cm), der Handlauf bleibt auf 90 cm; keine Öffnung über 12 cm; der Untergurt liegt darum unter der Linie der Vorderkanten.
import {spec,teile,text,pruefen,hlMass,ART,PLATTE} from './gelbau.js';
const C=window.CAD,H=C.HOOKS,STX=C.STX;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>mul(a,1/(len(a)||1));
const f2=v=>C.fm(v),cm=v=>String(Math.round(v*1000)/10),esc=s=>C.esc(String(s??''));
const HOCH=1,HAND=.9,UNTEN=-.07;// Schutzhöhe an der Treppe; Oberkante Untergurt unter der Linie der Stufenvorderkanten
const treppe=el=>(C.M.stairs||[]).find(s=>s.id===el.st&&!s.ab)||null;
C.gelVonTreppe=(st,k)=>(C.M.gelaender||[]).find(e=>e.st===st.id&&e.seite===k&&!e.ab)||null;
// Treppe umgedreht oder gespiegelt: links wird rechts, das Geländer bleibt an seinem Rand
C.gelSeiten=st=>{if(st.lochB)st.lochB={l:st.lochB.r||0,r:st.lochB.l||0};for(const e of C.M.gelaender||[])if(e.st===st.id)e.seite=e.seite==='l'?'r':'l'};

/* ================= Lage ================= */
// Aussenkante der Treppe als gerade Strecken mit gleicher Neigung: [{p,s,z}]
function kante(G,k){const E=k==='l'?G.edgeL:G.edgeR,S=[...new Set([0,...E.map(q=>q[0]).filter(s=>s>1e-6&&s<G.tot-1e-6),G.tot])],Q=S.map(s=>{const q=G.at(Math.min(G.tot-1e-6,Math.max(1e-6,s)));return{p:q[k],c:q.c,s,z:G.zAtS(s)}});
 const o=[Q[0]];for(let i=1;i<Q.length-1;i++){const a=o[o.length-1],b=Q[i],c=Q[i+1],u=sub(b.p,a.p),v=sub(c.p,b.p);if(len(u)>1e-4&&len(v)>1e-4&&Math.abs(cr(nrm(u),nrm(v)))<1e-3&&Math.abs((b.z-a.z)/len(u)-(c.z-b.z)/len(v))<1e-3)continue;o.push(b)}o.push(Q[Q.length-1]);return o}
let TC=new Map(),TV=null,TM=null;
// alle geraden Stücke des Geländers el; leer, wenn die Form (gewendelt) sich nicht aus geraden Stücken bauen lässt
C.gelStuecke=el=>{if(TV!==C.VER||TM!==C.M){TC.clear();TV=C.VER;TM=C.M}const st=treppe(el);if(!st)return[];const key=el.id+JSON.stringify([el,st.hl||0]);let r=TC.get(key);if(!r){r=rechnen(el,st);TC.set(key,r)}return r};
C.gelTreppe=st=>(C.M.gelaender||[]).filter(e=>e.st===st.id&&!e.ab).flatMap(C.gelStuecke);
function rechnen(el,st){const lv=C.lvOf(st.lv);if(!lv)return[];const G=STX.shape(st),B=STX.bau(st),k=el.seite,K=kante(G,k),e1={...el,sp:{...(el.sp||{}),...(st.hl&&st.hl[k]?{hl:'ohne'}:{})}};if(el.art==='loch')e1.art='blech';/* Lochblech in der Steigung: noch nicht */
 const s=spec(e1),off=(s.trag==='pf'?s.pb/2+PLATTE:.03),R=[];
 for(let i=0;i<K.length-1;i++){const a=K[i],b=K[i+1],L=len(sub(b.p,a.p));if(L<1e-3)continue;const u=mul(sub(b.p,a.p),1/L);let n=[u[1],-u[0]];if(dot(n,sub(a.p,a.c))<0)n=mul(n,-1);R.push({a:a.p,b:b.p,s0:a.s,s1:b.s,z0:a.z,m:(b.z-a.z)/L,L,u,n})}
 if(!R.length||R.some(r=>r.L<.2))return[];
 // Achsen nach aussen versetzt, an Ecken bis zum Schnittpunkt; dort ein gemeinsamer Pfosten, er gehört dem oberen Stück
 const ax=R.map(r=>({a:add(r.a,mul(r.n,off)),b:add(r.b,mul(r.n,off))}));for(let i=1;i<R.length;i++){const p=R[i-1],q=R[i],c=cr(p.u,q.u);let x=ax[i].a;if(Math.abs(c)>1e-3){const A=ax[i-1].a,t=cr(sub(ax[i].a,A),q.u)/c;x=add(A,mul(p.u,t))}ax[i-1].b=x;ax[i].a=x}
 const hd=st.hl&&st.hl[k]?B.hd:0;
 // Platte in die Mitte der sichtbaren Laufplatte: unter dem tiefsten Tritt, über der Untersicht
 const cosA=1/Math.hypot(1,G.r/G.g),oben=-G.r-B.t,un=-(B.t+B.lp/cosA),mitte=(oben+un)/2,zPost=mitte-s.mh/2-.02;
 return R.map((r,i)=>{const {a,b}=ax[i],L=len(sub(b,a));if(L<.05)return null;const m=(r.m*r.L)/L*1,eck=(q)=>{const w=add(r.n,q.n),d=dot(w,r.n);return Math.abs(d)<1e-6?0:dot(w,r.u)/d},pb=s.trag==='pf'?s.pb:0;
  const g={el:e1,E:{e:{hA:0}},t:null,a,b,u:nrm(sub(b,a)),n:r.n,L,base:0,zP:0,zu:un,hP:0,wP:0,ueb:0,need:HOCH,top:Math.max(HOCH,+el.h||0),rest:HOCH,kind:'voll',mont:'stirn',zPost,zFill:UNTEN,off,art:e1.art,massiv:false,bru:false};
  if(i)g.e0={k:eck(R[i-1]),eig:true,pb};if(i<R.length-1)g.e1={k:eck(R[i+1]),eig:false,pb};
  let eng=0;const F=teile(g),z0=lv.z+r.z0,dz=x=>z0+m*x,sch=p=>p.map(q=>[q[0],q[1]+dz(q[0])]),o=F.o.map(t=>t.k==='strich'?{...t,seg:t.seg.map(q=>[q[0],q[1]+dz(q[0]),q[2],q[3]+dz(q[2])])}:{...t,p:sch(t.p),h:t.h&&t.h.map(sch),flach:t.p});
  // Montageplatte und Glasklemme sitzen lotrecht. Platte mitten in der Seitenfläche der Laufplatte: unter dem tiefsten Tritt, über Untersicht und
  // Boden am Antritt; der Pfosten endet 2 cm darunter, nie im Boden
  const wo=x=>r.s0+(r.s1-r.s0)*Math.min(1,Math.max(0,x/L)),tritt=x=>{const s=wo(x),q=G.treads.find(q=>s<=q.s1+1e-6)||G.treads[G.treads.length-1];return lv.z+q.z},mi=t=>{const a=t.flach.map(q=>q[0]);return(Math.min(...a)+Math.max(...a))/2},gerad=(t,h)=>{t.p=t.flach.map(q=>[q[0],q[1]+h])};
  for(const t of o)if(t.r==='klemme')gerad(t,dz(mi(t)));
  if(F.stiel){const PL=o.filter(t=>t.r==='platte');for(const t of o)if(t.r==='pfosten'){const c=mi(t),q=PL.reduce((a,b)=>Math.abs(mi(b)-c)<(a?Math.abs(mi(a)-c):.12)?b:a,null),h=s.mh>0?s.mh:.11,x0=q?Math.min(...q.flach.map(v=>v[0])):c-.055,x1=q?Math.max(...q.flach.map(v=>v[0])):c+.055,ob=Math.min(tritt(x0),tritt(c),tritt(x1))-B.t,uk=Math.max(lv.z,lv.z+STX.ukS(st)(wo(x0)),lv.z+STX.ukS(st)(wo(x1))),z=Math.max(lv.z+.02,(ob+uk)/2-h/2);
    if(ob-uk<h)eng=1;if(q)gerad(q,z-Math.min(...q.flach.map(v=>v[1])));const zf=Math.max(lv.z,z-.02),y0=Math.min(...t.flach.map(v=>v[1]));t.p=t.flach.map((v,i)=>v[1]===y0?[v[0],zf]:t.p[i]);t.fuss=zf}}
  // Halter: vom Pfosten unter das Rohr, 5 cm frei zum Lauf (gleiche Lage wie STX.hand)
  if(hd&&F.stiel)for(const c of F.posten)o.push({k:'poly',p:sch([[c-.006,HAND-hd-.012],[c+.006,HAND-hd-.012],[c+.006,HAND-hd],[c-.006,HAND-hd]]),d0:-(off+.05+hd/2),d1:-s.pb/2,m:'trag',r:'halter'});
  const T={...F,o,dz:x=>m*x,zF:F.zF+z0,zT:F.zT+z0,m,z0};
  return{...g,el,flach:g,T,base:z0,zP:z0,zu:g.zu+z0,top:g.top+z0,zPost:g.zPost+z0,zFill:g.zFill+z0,s0:r.s0,s1:r.s1,st,treppe:true,teil:i,eng,E:null}}).filter(Boolean)}
const erst=el=>{const L=C.gelStuecke(el);return L.length?L.reduce((a,b)=>b.L>a.L?b:a):null};
// grösste Öffnung zwischen Tritt und Untergurt: Dreieck aus Auftritt und Steigung, unten gekappt durch den Gurt
function dreieck(G,T0){const u=T0.gurt?T0.zF-.03:T0.zF,h=G.r+Math.min(0,u),k=h/G.r;return Math.max(0,(G.r+G.g-Math.hypot(G.r,G.g))*k)}

// Treppe gelöscht: ihr Geländer geht mit
H.vorCommit=H.vorCommit||[];H.vorCommit.push(()=>{const G=C.M.gelaender;if(!G||!G.some(e=>e.st))return;const S=new Map((C.M.stairs||[]).map(s=>[s.id,s]));for(let i=G.length-1;i>=0;i--)if(G[i].st){const s=S.get(G[i].st);if(!s)G.splice(i,1);else G[i].lv=s.lv}});

/* ================= Grundriss: im selben Zug wie der Handlauf ================= */
{const v=STX.handSvg;STX.handSvg=(st,sC,col)=>(C.M.gelaender||[]).filter(e=>e.st===st.id&&!e.ab).map(el=>planEl(el,sC)).join('')+v(st,sC,col)}
function planEl(el,sC){const isS=C.sel===el.id||(C.hl&&C.hl.has(el.id)),col=isS?'#0a84ff':'#111';let o='',tr='';const W=q=>C.W2S(q).map(v=>v.toFixed(1)).join(','),c=sC==null?1e9:sC;
 for(const g of C.gelStuecke(el)){const {T}=g,Q=(s,d)=>add(add(g.a,mul(g.u,s)),mul(g.n,d)),e=Math.max(0,Math.min(g.L,(c-g.s0)/((g.s1-g.s0)||1)*g.L)),hw=hlMass(T.s)[0]/2,PO=(a,b,d0,d1)=>[Q(a,d0),Q(b,d0),Q(b,d1),Q(a,d1)].map(W).join(' ');
  if(e>.01){for(const d of [hw,-hw])o+=`<path d="M${W(Q(g.e0?d*g.e0.k:0,d))}L${W(Q(e>=g.L&&g.e1?g.L+d*g.e1.k:e,d))}" stroke="${col}" stroke-width="${C.lw(.25)}" fill="none"/>`;
   for(const x of T.posten)if(x<=e+.001)o+=`<polygon points="${PO(x-T.s.pb/2,x+T.s.pb/2,-T.s.pb/2,T.s.pb/2)}" fill="${col}"/>`;
   for(const t of T.o)if(t.r==='halter'){const x=(t.p[0][0]+t.p[1][0])/2;if(x<=e)o+=`<path d="M${W(Q(x,t.d0))}L${W(Q(x,t.d1))}" stroke="${col}" stroke-width="${C.lw(.18)}"/>`}}
  if(e<g.L-.01)o+=`<path d="M${W(Q(e,0))}L${W(g.b)}" stroke="${col}" stroke-width="${C.lw(.18)}" stroke-dasharray="${C.T(1.2)} ${C.T(.8)}" fill="none"/>`;
  tr+=`<path d="M${W(g.a)}L${W(g.b)}" stroke="transparent" stroke-width="12" fill="none" style="cursor:pointer"/>`}
 return o?`<g data-id="${el.id}" data-gl="1" data-gltr="${el.seite}">${tr}<g pointer-events="none">${o}</g></g>`:''}

/* ================= Eigenschaften ================= */
H.propsAdd.push((el,id)=>{if(!el||!id||!(C.M.stairs||[]).includes(el)||C.treppenloch&&C.treppenloch.an())return'';const kn=k=>{const g=C.gelVonTreppe(el,k);return`<button class="ib${g?' on':''}" data-gelt="${k}">Geländer ${k==='l'?'links':'rechts'}</button>`};return`<div class="btns">${kn('l')}${kn('r')}</div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-gelt]');if(!b)return;const st=C.sel&&(C.M.stairs||[]).find(s=>s.id===C.sel);if(!st)return;const k=b.dataset.gelt,g=C.gelVonTreppe(st,k),wo=k==='l'?'links':'rechts';
 if(g){C.sel=g.id;C.renderPlan();C.renderProps();C.say(`Geländer ${wo}: Füllung, Pfosten und Farbe links wählen, Löschen mit der Taste Entf.`);return}
 const L=C.gelLast||{art:'stak'},el={id:C.gelNr(),lv:st.lv,st:st.id,seite:k,art:L.art==='loch'?'stak':L.art,mont:'stirn'};if(L.sp&&Object.keys(L.sp).length)el.sp=JSON.parse(JSON.stringify(L.sp));st.hl=st.hl||{};const neuH=!st.hl[k];st.hl[k]=true;C.M.gelaender=C.M.gelaender||[];C.M.gelaender.push(el);
 if(!C.gelStuecke(el).length){C.M.gelaender.pop();if(neuH)st.hl[k]=false;C.say('An gewendelten Läufen geht das Geländer noch nicht, nur an geraden Läufen und Podesten.');return}
 C.commit();C.say(`Geländer ${wo} gesetzt${neuH?', mit Handlauf':''}. Anklicken, um es zu ändern.`)});
H.props.push((el,id)=>{if(!el||!el.st||!/^GL\d/.test(id||''))return'';const g=erst(el),st=treppe(el);if(!g)return'';const L=C.gelStuecke(el).reduce((a,q)=>a+Math.hypot(q.L,q.T.m*q.L),0);
 return`<p class="ttl">Geländer ${esc(id)}</p><p class="sub">Treppe ${esc(st.id)} ${el.seite==='l'?'links':'rechts'} · ${f2(L)} m in der Steigung · Höhe ${f2(g.top-g.base)} m ab Stufenvorderkante</p>`+(C.gelUI?C.gelUI.felder(el,null):'')+
  `<p class="sub">Seitlich an der Laufplatte befestigt${st.hl&&st.hl[el.seite]?', der Handlauf der Treppe wird von den Pfosten getragen':''}. Dübel und Statik nach Angabe Metallbauer.</p><div class="btns"><button class="ib rot" data-act="del">Löschen</button></div>`});

/* ================= Prüfung und Mengen ================= */
H.checks.push(()=>{const o=[],Q='SIA 358 (Geländer und Brüstungen), BFU-Fachdokumentation 2.003';for(const el of C.M.gelaender||[]){if(!el.st||el.ab||el.ph==='b')continue;const st=treppe(el),g=erst(el);if(!st)continue;const n=`Treppengeländer ${el.id}`;
  if(!g){o.push(['w',`${n}: an dieser Treppenform (gewendelt) lässt sich das Geländer noch nicht zeichnen.`,el.id,Q]);continue}
  if(el.art==='loch')o.push(['w',`${n}: Lochblech an der Treppe wird noch als volles Blech gezeichnet.`,el.id,Q]);
  for(const x of pruefen(g.flach).o)if(!/^hoehe/.test(x.a))o.push([el.begr?'i':x.s,`${n} (${text(el)}): ${x.t}${el.begr?' – bewusst abweichend: '+el.begr:''}.`,el.id,Q]);
  const d=dreieck(STX.shape(st),teile(g.flach));if(d>.1205)o.push(['f',`${n}: Öffnung ${cm(d)} cm zwischen Tritt und Untergurt, höchstens 12 cm (SIA 358).`,el.id,Q]);
  if(teile(g.flach).stiel&&C.gelStuecke(el).some(q=>q.eng))o.push(['w',`${n}: die Montageplatte ist höher als die Seitenfläche der Laufplatte, kleinere Platte wählen.`,el.id,Q]);
  // Spalt zwischen Trittkante und Geländer höchstens 5 cm; Lücke am Antritt und Austritt bis zum nächsten Bauteil
  const sf=g.T.s,sl=g.off-(sf.art==='glas'?sf.gd:sf.art==='stak'?sf.sb:.012)/2;if(sl>.0505)o.push(['f',`${n}: Spalt ${cm(sl)} cm zwischen Tritt und Geländer, höchstens 5 cm (SIA 358 Ziffer 3 22).`,el.id,Q]);
  {const S=C.gelStuecke(el),a=S[0],b=S[S.length-1],i=C.M.levels.findIndex(l=>l.id===st.lv),up=C.M.levels[i+1];for(const [p,d,lv,wo] of [[a.a,mul(a.u,-1),st.lv,'Antritt'],[b.b,b.u,up&&up.id,'Austritt']]){const v=lv?C.gelSpalt(p,d,lv,el.id):0;if(v>.1205)o.push(['f',`${n}: Lücke ${cm(v)} cm am ${wo} bis zum nächsten Bauteil, keine Kugel Ø 12 cm darf durchpassen (SIA 358 Ziffer 3 22).`,el.id,Q])}}
  // Platz neben dem Lauf
  const br=g.off+g.T.s.pb/2;let w=null;for(const q of C.gelStuecke(el))for(const f of [.1,.3,.5,.7,.9]){const p=add(add(q.a,mul(q.u,q.L*f)),mul(q.n,g.T.s.pb/2));for(const v of C.M.walls){if(v.lv!==st.lv||v.ab||v.arc)continue;const I=C.infC.get(v.id);if(!I||!I.d)continue;const t=dot(sub(p,I.a),I.n),s=dot(sub(p,I.a),I.u);if(s>0&&s<I.L&&t>Math.min(...I.d)+.001&&t<Math.max(...I.d)-.001)w=v.id}}
  const lb=!w&&lochEng(el,st);if(lb)o.push(['w',`${n}: das Geländer steckt in der Decke, das Treppenloch muss auf dieser Seite ${cm(lb-((st.lochB||{})[el.seite]||0))} cm breiter sein.`,el.id,Q]);
  if(w)o.push(['w',`${n}: neben dem Lauf steht die Wand ${w}, das Geländer braucht dort ${cm(br)} cm.`,el.id,Q])}return o});
// Treppenloch breiter als der Lauf, damit das Geländer daneben durch die Decke passt: st.lochB={l,r} in m. Nie von selbst, nur über «Beheben».
const lochRoh=STX.holes;STX.holes=st=>{const R=lochRoh(st),B=st.lochB;if(!R.length||!B||!(B.l>0||B.r>0))return R;const G=STX.shape(st);
 return R.map(b=>{let P=(b.poly||[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]).map(p=>({p,d:[0,0]}));
  for(const k of ['l','r'])if(B[k]>0){const K=kante(G,k);for(let i=0;i<K.length-1;i++){const a=K[i],e=K[i+1],L=len(sub(e.p,a.p));if(L<1e-3)continue;const u=nrm(sub(e.p,a.p));let n=[u[1],-u[0]];if(dot(n,sub(a.p,a.c))<0)n=mul(n,-1);
   // eine Kante des Lochs, die auf der Aussenkante des Laufs liegt, wandert nach aussen
   for(let j=0;j<P.length;j++){const p=P[j].p,q=P[(j+1)%P.length].p,v=sub(q,p),t=[dot(sub(p,a.p),u),dot(sub(q,a.p),u)];if(len(v)<.02||Math.abs(cr(nrm(v),u))>.01||Math.abs(dot(sub(p,a.p),n))>.03||Math.max(...t)<.02||Math.min(...t)>L-.02)continue;
    for(const x of [P[j],P[(j+1)%P.length]])if(Math.abs(dot(x.d,n))<1e-6)x.d=add(x.d,mul(n,B[k]))}}}
  P=P.map(x=>add(x.p,x.d));const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),o=[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)];o.poly=P;return o})};
function lochEng(el,st){const S=C.gelStuecke(el),H=STX.holes(st);if(!S.length||!H.length)return 0;const drin=p=>H.some(b=>STX.inHole(b,p)),br=S[0].off+S[0].T.s.pb/2,soll=Math.ceil((br+.02)*100-1e-6)/100;
 for(const q of S)for(const f of [.05,.2,.35,.5,.65,.8,.95]){const m=add(q.a,mul(q.u,q.L*f));if(drin(add(m,mul(q.n,-q.off-.05)))&&!drin(add(m,mul(q.n,q.T.s.pb/2+.005))))return soll}return 0}
if(C.hgFix)C.hgFix.push([/^Treppengeländer \S+: das Geländer steckt in der Decke/,'Treppenloch breiter',c=>{const el=(C.M.gelaender||[]).find(e=>e.id===c[2]),st=el&&treppe(el);if(!st)return null;const b=lochEng(el,st);if(!b)return null;st.lochB={...(st.lochB||{}),[el.seite]:b};return `Treppenloch auf der Seite des Geländers ${cm(b)} cm breiter.`}]);
H.mengenRows=H.mengenRows||[];H.mengenRows.push(put=>{for(const el of C.M.gelaender||[]){if(!el.st||el.ab||el.ph==='b')continue;const L=C.gelStuecke(el).reduce((a,q)=>a+Math.hypot(q.L,q.T.m*q.L),0);if(L)put('272.2','Treppengeländer '+text(el,1),(C.lvOf(el.lv)||{}).name||el.lv,L,'m',[el.id],el.lv)}});
C.gelTreppeErst=erst;C.gelDreieck=el=>{const g=erst(el);return g?dreieck(STX.shape(g.st),teile(g.flach)):0};
