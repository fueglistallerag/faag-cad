import {pcLaden} from './pcladen.js';
// mod:detailplan – Treppenplan 1:20, Deckenpläne 1:100 und Küchenplan 1:20 aus dem Modell (Vergleich mit den Ausführungsplänen
// 597/617, Ablauf von Christian am 24.12.2026 bestätigt). Vorlagen: 597-096/-097 Treppe, 617-058 Decken, 597-035Z und 617-032 Küche.
// 1. Eintrag je Plan in M.dp: {id,t,el,txt}. t = 't' Treppe (el Treppe), 'd' alle Decken, 'k' Küche, 's' Einbauschränke (el erste Zeile
//    im Raum). txt = eingetippte Angaben. Das Blatt trägt S.dp = id.
// 2. Ansichten (HOOKS.vpx): «dp:<id>.<Ansicht>» 1:20, «dk:<Geschoss>» 1:100. Sie werden bei jedem Zeichnen neu aus dem Modell gerechnet.
// 3. Gezeichnet wird nur, was im Modell steht. Was es nicht kennt (Trittschall, Vorderstürze, Geräte …), steht rot «offen» in der
//    Tabelle auf dem Blatt; Doppelklick trägt es ein (C.TXX.dp).
const C=window.CAD,H=C.HOOKS,Y=C.SYMB,Z=C.z20;
const {li,po,re,da,tx,HOF,m,kote,hz,rot,wink,strecke}=Z;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],
 len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},mitte=P=>mul(P.reduce(add,[0,0]),1/P.length);
const DEG=Math.PI/180,FA=C.FA,f1=v=>(+v).toFixed(1),esc=s=>C.esc(String(s??'')),cmT=v=>String(Math.round(v*1000)/10);
const lvN=id=>{const l=C.lvOf(id);return l?l.name:id},DK=lv=>(lv&&+lv.db)||.28;
const BLAU='#0a84ff',r4=v=>Math.round(v*1e4)/1e4;
let PC=null;const pcDa=pcLaden().then(x=>{PC=x}).catch(()=>{});
const setView=v=>(C.setView||window.__cad.setView)(v);
// Masse in der Farbe der Werkpläne (grün bis 1:50)
const kette=(...a)=>{const F=C.massF();return`<g fill="${F}">${Z.kette(...a).replace(/#111/g,F)}</g>`};
const linie=(P,w,x)=>P.length>1?li(P,w,x):'';
const kasten=P=>[Math.min(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1]))];
const rand=b=>[{n:[1,0],c:b[2]},{n:[-1,0],c:-b[0]},{n:[0,1],c:b[3]},{n:[0,-1],c:-b[1]}];

/* ================= 1. Einträge ================= */
const eintrag=id=>(C.M.dp||[]).find(e=>e.id===id);
const treppe=E=>C.M.stairs.find(s=>s.id===E.el&&!s.ab);
const istK=e=>C.moebel.isK(e);// Küchenzeile oder Insel
const istZeile=(e,s)=>(e.s===s||s==='kueche'&&istK(e))&&e.p&&!e.ab&&C.lvOf(e.lv);
const zeilen=s=>(C.M.symb||[]).filter(e=>istZeile(e,s));
const zMitte=e=>mitte(Y.geoS(e).box);
const raumAn=(lv,p)=>C.M.rooms.find(r=>r.lv===lv&&!r.ab&&C.inPoly(p,r.poly));
// Küchen- bzw. Schrankzeilen, die im gleichen Raum stehen: [{r Raum oder null,lv,Z:[Zeilen]}]
function gruppen(s){const G=[];for(const e of zeilen(s)){const r=raumAn(e.lv,zMitte(e))||null,g=r&&G.find(g=>g.r===r);if(g)g.Z.push(e);else G.push({r,lv:e.lv,Z:[e]})}for(const g of G)g.Z.sort((a,b)=>C.moebel.isI(a)-C.moebel.isI(b));return G}
const symbVon=E=>E.t==='k'?'kueche':'schrank_e';
const gruppe=E=>{const G=gruppen(symbVon(E));return G.find(g=>g.Z.some(e=>e.id===E.el))||E.r&&G.find(g=>g.r&&g.r.id===E.r)/* erste Zeile gelöscht */};
// weitere Planarten (mod/dachaufsicht.js, mod/gelplan.js): EX[t]={titel (Text oder E=>Text),vp:E=>[[Ansicht,Massstab]],b3 Art des 3D-Ausschnitts,angaben:(E,z,blk)=>Notizen,…ARTEN}
const EX={};
function titel(E){if(EX[E.t]){const t=EX[E.t].titel;return typeof t==='function'?t(E):t}if(E.t==='d')return'Deckenpläne';if(E.t==='t'){const st=treppe(E);if(!st)return'Treppenplan';const i=C.M.levels.findIndex(l=>l.id===st.lv),o=C.M.levels[i+1],mehr=C.M.stairs.filter(s=>s.lv===st.lv&&!s.ab).length>1;
  return'Treppe '+lvN(st.lv)+(o?' – '+o.name:'')+(mehr?' ('+st.id+')':'')}
 const g=gruppe(E);return(E.t==='k'?'Küche':'Einbauschränke')+(g?(g.r&&!/küche/i.test(g.r.name)?' '+g.r.name:'')+' '+lvN(g.lv):'')}

/* ================= 2. Gemeinsames Zeichnen ================= */
// Ausschnitt (Christian 25.12.2026): die nächste Wand in ganzer Stärke und UEB = 15 cm in den Raum dahinter, nie mitten durch eine Wand.
// strahl: Wände der Geschosse lvs in Richtung d ab p als [von, bis, Wand]; weite: so weit läuft die Zeichnung, wenn ohne Wand e gilt
const UEB=Z.UEB,winfo=w=>C.infC.get(w.id)||C.info(w);
function strahl(lvs,p,d){const o=[];for(const w of C.M.walls){if(!lvs.includes(w.lv)||w.ab||w.arc)continue;const I=winfo(w),c=dot(d,I.n);if(Math.abs(c)<.5)continue;const h=dot(sub(p,I.a),I.n),t=[Math.min(...I.d),Math.max(...I.d)].map(x=>(x-h)/c).sort((a,b)=>a-b),s=dot(sub(add(p,mul(d,(t[0]+t[1])/2)),I.a),I.u);if(t[1]>.004&&s>-.02&&s<I.L+.02)o.push([t[0],t[1],w])}return o.sort((a,b)=>a[0]-b[0])}
function weite(lvs,P,d,e){const R=P.map(p=>strahl(lvs.slice(0,1),p,d)),A=P.flatMap(p=>strahl(lvs,p,d));let m=Math.max(...R.map(r=>{let f=r.find(x=>x[0]>-.05&&x[0]<e);if(!f)return e;let b=f[1];for(const x of r)if(x[0]<b+.03&&x[1]>b)b=x[1];return b+UEB}));for(let i=0;i<4;i++){const x=A.find(x=>x[0]<m-.001&&x[1]>m-UEB+.001);if(!x)break;m=x[1]+UEB}return m}
// Unterkante des geschnittenen Betons unter OK roh (Decke darunter oder Bodenplatte) bzw. Oberkante der Decke darüber, Höhen ab z0
const betonBei=(DA,u,ok)=>DA.cuts.filter(c=>!c.poly&&c.mat==='beton'&&c.u0<u&&c.u1>u).map(c=>[c.z0,c.z1]).filter(ok);
const unten=(DA,z0,u,sonst)=>{const L=betonBei(DA,u,([a,b])=>Math.abs(b-z0+FA)<.04&&b-a>.05);return(L.length?Math.min(...L.map(q=>q[0]))-z0:sonst)-UEB};
// Beim Bearbeiten auf dem Blatt (mod/blattedit.js): UM[Zeichnung] = Umrisse je Teil, PT Fangpunkte; beim Drucken aus
let ED=null;const UM={},PT={};
const greif=(id,P,HB)=>{if(!ED)return'';const q=HB?Z.schneid(P,HB):P;if(q.length<3)return'';(UM[ED][id]=UM[ED][id]||[]).push(q);return C.blattEdit.flaeche(id,q)};
const punkte=P=>{if(ED)PT[ED].push(...P)};
// Decken und Wände im Schnitt zum Anwählen; W = [[Lage, Richtung ±1, strahl]]
function greifSchnitt(lv,U1,Z0,HB,hh,Zo,W){if(!ED)return'';const i=li0(lv);let o=hh==null?'':greif('SDK:'+lv,re(0,U1,hh,Zo),HB);o+=greif(i>0?'SDK:'+C.M.levels[i-1].id:'SDK:BP',re(0,U1,Z0,0),HB);for(const [x,s,R,a,b] of W)for(const r of R)o+=greif(r[2].id,re(...[x+s*r[0],x+s*r[1]].sort((p,q)=>p-q),a,b),HB);return o}
// Grundriss-Ausschnitt: Wände und Öffnungen des Geschosses im Rahmen HB, gedreht mit X.L
function grund(X,HB){const lv=X.r.lv,T=[];let o='';for(const w of C.M.walls)if(w.lv===lv&&!w.ab)C.wallPieces(w,(i,p,mt)=>{const q=Z.schneid(p.map(X.L),HB);if(q.length>2)T.push({k:mt.l[0]+'|'+(mt.l[5]||'')+'|'+(C.wandTief(w)?w.id:''),mat:mt.l[0],art:mt.l[5],p:q})});
 const F=Z.flaechen(T);for(const f of F)o+=`<path d="${f.ringe.map(r=>'M'+r.map(Z.pf).join('L')+'Z').join('')}" fill="${C.fillOf(f.art&&C.HATCH[f.art]?f.art:f.mat)}" fill-rule="evenodd" stroke="none"/>`;
 for(const dick of [0,1])for(const f of F)if(Z.kern(f.mat)==!!dick)for(const r of f.ringe)r.forEach((a,i)=>{const b=r[(i+1)%r.length];if(!Z.amRand(a,b,HB))o+=li([a,b],dick?.5:.18,' stroke-linecap="square"')});
 for(const x of C.M.open){const w=C.M.walls.find(q=>q.id===x.wall);if(w&&w.lv===lv&&!w.ab&&!x.ab&&x.art!=='nische')o+=Z.oeffnung(X,x,w,HB)}
 o+=C.d20.putzGrund(lv,X.L,HB);if(ED){o+=C.blattEdit.greifGrund(lv,X.L,HB,UM[ED]);for(const w of C.M.walls)if(w.lv===lv&&!w.ab){const I=winfo(w),n=I.d.length-1;punkte([[0,0],[I.L,0],[I.L,n],[0,n]].map(([s,k])=>X.L(C.pt(I,s,I.d[k]))).filter(p=>HB.every(h=>dot(p,h.n)<=h.c)))}}return o}
// Schnittflächen (roh beschnitten auf HB), dahinter die Ansichtsflächen bis zur Tiefe tief
function schnitt(DA,z0,HB,tief,ohne){let o='';const P=c=>(c.poly||c.pts||re(c.u0,c.u1,c.z0,c.z1)).map(q=>[q[0],q[1]-z0]);
 for(const i of DA.items.filter(i=>i.d>0&&i.d<tief&&!(i.t==='s'&&i.cut)&&(i.pts||i.z1>i.z0)).sort((a,b)=>b.d-a.d)){const q=Z.schneid(P(i),HB);if(q.length>2)o+=po(q,'#fff',0)+umriss(q,HB,.13)}
 const GS=[];for(const c of DA.items.filter(i=>i.t==='s'&&i.cut).map(i=>({poly:i.pts,mat:'beton',lw:.25/* sonst deckt die Linie den Überzug zu */})).concat(DA.cuts)){if(ohne&&ohne(c))continue;const p=P(c),q=c.poly?schneidFrei(p,HB):[Z.schneid(p,HB)],mt=c.art&&C.HATCH[c.art]?c.art:c.mat,wd=c.thin?.13:c.tb&&!c.tbB?.09:c.lw?c.lw:Z.kern(c.mat)?.5:.18;
  for(const r of q)if(r.length>2)GS.push({q:r,mt,wd,eins:Z.einsMat(c)})}o+=Z.geschnitten(GS,HB);
 for(const r of C.STX.nahtR?C.STX.nahtR(DA,.0052):[]){const q=Z.schneid(r.map(p=>[p[0],p[1]-z0]),HB);if(q.length>2)o+=po(q,C.fillOf('beton'),0)}/* mod:treppebau Lauf und Decke ein Stück */return o+Z.kpaText(DA,z0,-HB[1].c,HB[0].c,-HB[3].c,HB[2].c)}
const umriss=(q,HB,w)=>q.map((a,i)=>{const b=q[(i+1)%q.length];return Z.amRand(a,b,HB)?'':li([a,b],w,' stroke-linecap="square"')}).join('');
// Treppen sind nicht konvex: liegt die Fläche ganz im Rahmen, bleibt sie, wie sie ist
function schneidFrei(p,HB){if(p.every(q=>HB.every(h=>dot(q,h.n)<=h.c+1e-9))||!PC)return[p.length&&p.every(q=>HB.every(h=>dot(q,h.n)<=h.c+1e-9))?p:Z.schneid(p,HB)];
 const b=[-HB[1].c,-HB[3].c,HB[0].c,HB[2].c];try{return PC.intersection([ring(p)],[ring(re(b[0],b[2],b[1],b[3]))]).map(g=>g[0].slice(0,-1))}catch(e){return[Z.schneid(p,HB)]}}
const ring=P=>[...P.map(q=>[Math.round(q[0]*1e5)/1e5,Math.round(q[1]*1e5)/1e5]),[Math.round(P[0][0]*1e5)/1e5,Math.round(P[0][1]*1e5)/1e5]];

/* ================= 3. Treppe ================= */
// Gerade Läufe [{s0,s1,j,T Stufen}], Podeste und gewendelte Teile stehen nur im Grundriss
function laeufe(G){const o=[];let s=0;for(const p of G.P){if(p.k==='s'&&p.len>.4){const T=G.treads.filter(t=>t.s0>=s-1e-4&&t.s1<=s+p.len+1e-4&&!t.podest);if(T.length)o.push({s0:T[0].s0,s1:T[T.length-1].s1,T})}s+=p.len}return o}
const stufen=(L,G)=>{const a=L.T[0].i+1,z=L.T[L.T.length-1].i+1;return{von:a,bis:z,stg:z-a+1+(z===G.n-1||G.treads[z]&&G.treads[z].podest?1:0)}};
// Lage eines Grundrisses: um a gedreht, Rahmen B um b mit den Rändern e = [links, unten, rechts, oben]
function rahmen(lv,a,b,e){const p=(x,y)=>rot([x,y],-a),T=[.08,.3,.5,.7,.92],X=T.map(t=>b[0]+(b[2]-b[0])*t),Y=T.map(t=>b[1]+(b[3]-b[1])*t),w=(P,d,m)=>weite([lv],P,rot(d,-a),m);return[b[0]-w(Y.map(y=>p(b[0],y)),[-1,0],e[0]),b[1]-w(X.map(x=>p(x,b[1])),[0,-1],e[1]),b[2]+w(Y.map(y=>p(b[2],y)),[1,0],e[2]),b[3]+w(X.map(x=>p(x,b[3])),[0,1],e[3])]}
const winkelT=st=>-Math.atan2(st.dir[1],st.dir[0]);
// Text in Richtung d (Bildsystem), nie auf dem Kopf; ab = Abstand über der Linie in mm
function txD(p,d,t,mm,ab,x=''){const a=C.W2S(p),b=C.W2S(add(p,d));let w=Math.atan2(b[1]-a[1],b[0]-a[0])/DEG;if(w>89.5)w-=180;if(w<=-90.5)w+=180;return`<text transform="translate(${f1(a[0])},${f1(a[1])}) rotate(${f1(w)})" y="${f1(-C.T(ab))}" text-anchor="middle" font-size="${f1(C.T(mm))}" font-family="${C.FONT}" paint-order="stroke" stroke="#fff" stroke-width="${f1(C.T(1.8))}"${x}>${t}</text>`}
// «17 Stg. × 17.9 / 28» (Christian 25.12.2026: einen Tritt vermassen und anschreiben, wie viele Stufen)
const stgText=(n,G,a)=>`${n} Stg. × ${cmT(G.r)} / ${cmT(a)}`;
function zTreppeG(E,st){const G=C.STX.shape(st),a=winkelT(st),L=p=>rot(p,a),X={r:{lv:st.lv},L,a,S:[]},b=kasten(G.outline.map(L)),B=rahmen(st.lv,a,b,[.9,.5,G.f==='gerade'?.9:.5,.5]),HB=rand(B),r2=b[0]-B[0];let o=grund(X,HB);
 // Stufen vollständig (Detailplan: keine Schnittebene), Nummern neben der Lauflinie
 for(const t of G.treads)o+=po(t.poly.map(L),'#fff',.18);o+=po(G.outline.map(L),'none',.35)+greif(st.id,G.outline.map(L));punkte(G.treads.flatMap(t=>t.poly.map(L)));
 if(G.spindel){const c=L(G.spindel.C);o+=po(Array.from({length:32},(_,i)=>add(c,[Math.cos(i*Math.PI/16)*G.spindel.r0,Math.sin(i*Math.PI/16)*G.spindel.r0])),C.fillOf('beton'),.35)}
 const um=G.spindel?2*Math.PI*(G.spindel.r0+G.h):1e9,/* zweite Umdrehung der Wendeltreppe innen anschreiben */
  N=(s,t)=>{const q=G.at(s),k=s>um-G.g?mul(sub(q.l,q.c),.35):mul(sub(q.r,q.c),.5);return tx(L(add(q.c,k)),t,2.5,' text-anchor="middle" dominant-baseline="central" data-dpnr="1"')};
 for(const t of G.treads)o+=N((t.s0+t.s1)/2,t.i+1);{const q=G.at(G.tot);o+=tx(L(add(add(q.c,G.tot>um-G.g?mul(sub(q.l,q.c),.35):mul(sub(q.r,q.c),.5)),mul(q.d,.14))),G.n,2.5,' text-anchor="middle" dominant-baseline="central" data-dpnr="1"')}
 const LL=[];for(let i=0,k=Math.ceil(G.tot/.08);i<=k;i++)LL.push(L(G.at(G.tot*i/k).c));o+=li(LL,.25);{const e=LL[LL.length-1],d=nrm(sub(e,LL[LL.length-2])),n=[-d[1],d[0]];o+=linie([add(sub(e,mul(d,m(2.5))),mul(n,m(1.2))),e,sub(sub(e,mul(d,m(2.5))),mul(n,m(1.2)))],.25)}
 const lo=C.STX.holes(st);for(const h of lo)o+=po((h.poly||re(h[0],h[2],h[1],h[3])).map(L),'none',.25,da(2,1)+' data-dploch="1"');
 for(const h of C.STX.hand(st)){const V=h.P.filter(q=>q.s<=G.tot+1e-6).map(q=>L(q.p)),R=C.STX.rohr(V,h.d),e=h.P[h.P.length-1];if(R.length)o+=po(R,'#fff',.18,` data-dphand="${h.k}"`);if(e.s>G.tot)o+=li([V[V.length-1],L(e.p)],.18,da(2,1));/* über dem Geschoss darüber */punkte(R)}// mod:treppebau rund Ø 4 cm
 // Anzahl Steigungen und ein Tritt vermasst, neben der Lauflinie
 {const l=laeufe(G)[0];if(l){const q=G.at((l.s0+l.s1)/2),ne=mul(sub(q.l,q.c),.5),d=L(q.d),k=l.T[Math.max(0,l.T.length-2)],A=G.at(k.s0+1e-6),B=G.at(k.s1-1e-6),a=(l.s1-l.s0)/l.T.length;o+=txD(L(add(q.c,ne)),d,stgText(G.n,G,a),Z.zt(),-1.2,' data-dpstg="G"');const u=nrm(d),p=L(add(A.c,mul(sub(A.l,A.c),.5))),v=L(B.c);o+=`<g data-dptritt="G">${kette(sub(p,mul(u,dot(p,u))),u,[dot(p,u),dot(v,u)])}</g>`}}
 // Schnittmarken und Masse je Lauf
 laeufe(G).forEach((l,i,A)=>{const p=L(G.at(l.s0+1e-6).c),q=L(G.at(l.s1-1e-6).c),d=nrm(sub(q,p)),n=nrm(sub(L(G.at((l.s0+l.s1)/2).r),L(G.at((l.s0+l.s1)/2).c))),nm=String(i+1);
  for(const [e,k] of [[p,-1],[q,1]]){const f=add(e,mul(d,k*(k>0&&A.length>1?.12:.55)));if(A.length>1&&k>0)continue;o+=li([f,add(f,mul(d,k*m(5)))],.5)+tx(add(f,mul(d,k*m(8))),nm,2.6,' text-anchor="middle" dominant-baseline="central" font-weight="700"')}
  const h=Math.max(...[[B[0],B[1]],[B[2],B[1]],[B[2],B[3]],[B[0],B[3]]].map(q=>dot(q,n)))+m(8),u=d;o+=kette(mul(n,h),u,[dot(p,u),dot(q,u)],()=>l.T.length+' × '+cmT((l.s1-l.s0)/l.T.length))});
 {const q0=G.at(1e-6),q1=G.at(G.tot-1e-6),d=L(q0.d),n=[-d[1],d[0]],T=[dot(L(q0.l),n),dot(L(q0.r),n)];if(dot(q0.d,q1.d)<-.9)T.push(dot(L(q1.l),n),dot(L(q1.r),n));o+=kette(mul(d,dot(L(q0.c),d)-r2-m(7)),n,T)}
 return o}
// Schnitt je Lauf: Lage 0 = linker Rand, eL/eR Ränder vor und hinter dem Lauf
function lageS(st,j){const G=C.STX.shape(st),l=laeufe(G)[j];if(!l)return null;const lv=C.lvOf(st.lv),up=C.M.levels[li0(st.lv)+1],lvs=[st.lv,...(up?[up.id]:[])],a=G.at(l.s0+1e-6),b=G.at(l.s1-1e-6),u=nrm(sub(b.c,a.c)),LG=l.s1-l.s0,v=mul(u,-1),eL=weite(lvs,[a.c],v,.9),eR=weite(lvs,[b.c],u,.9);return{G,l,lv,up,a,b,u,v,LG,eL,eR,U1:LG+eL+eR,o:sub(a.c,mul(u,eL)),W:s=>eL+s-l.s0}}
// Loch: Lage der Kante in der Decke, wo man anschlägt
const lochDa=(st,G,l)=>{const s=C.STX.lochS(st);return s>l.s0-.6&&s<l.s1+.01&&!(C.STX.info(st).dach)?s:null};
function zTreppeS(E,st,j){const S0=lageS(st,j);if(!S0)return'';const {G,l,lv,up,a,b,u,v,LG,eL,eR,U1,W}=S0,DA=Z.schnittdaten(S0.o,add(S0.o,mul(u,U1))),I=C.STX.info(st),h=G.n*G.r,n=stufen(l,G);
 const Z0=unten(DA,lv.z,Math.min(.3,eL/2),-FA-.28),Z1=h+(C.treppebau.bau(st).hl?1.05:.55)/* ganzer Handlauf */,HB=rand([0,Z0,U1,Z1]);let o=schnitt(DA,lv.z,HB,2.5);
 // Verputz und Sockelleiste an den geschnittenen Wänden, je Geschoss
 const WD=[];for(const [L_,zu,zo,z] of [[lv,0,h-FA-DK(lv),0],...(up?[[up,h,Z1,h]]:[])]){const A=strahl([L_.id],a.c,v)[0],B=strahl([L_.id],b.c,u)[0],xa=A&&A[0]>-.05&&A[0]<eL?eL-A[0]:null,xb=B&&B[0]>-.05&&B[0]<eR?U1-eR+B[0]:null,p=x=>add(S0.o,mul(u,x)),so=s=>{const r=raumAn(L_.id,p(s?xb-.1:xa+.1)),q=r?C.d20.sockel(r):0;so.h=q;return q>0};o+=C.d20.putzSchnitt(DA,L_.id,lv.z,p,xb,u,zo,HB,so,xa,zu);WD.push([eL,-1,strahl([L_.id],a.c,v).filter(q=>q[0]<eL),zu,zo],[U1-eR,1,strahl([L_.id],b.c,u).filter(q=>q[0]<eR),zu,zo])}
 punkte([[W(l.s0),0],[W(l.s1),h],...l.T.flatMap(t=>[[W(t.s0),t.z],[W(t.s0),t.z-G.r]])]);
 for(const t of l.T)o+=tx([W((t.s0+t.s1)/2),t.z],t.i+1,2.5,` text-anchor="middle"${HOF()} data-dpnr="1"`,0,-1.2);
 // mod:treppebau Laufplatte: rechtwinklig ab roher Innenecke bis zur Untersicht, nur das Mass (Christian 25.12.2026)
 const PR=laufProfil(st,G,l),lp=laufplatte(PR,l),F=C.massF(),X2=P=>P.map(q=>[W(q[0]),q[1]]);if(lp){const [p,q]=X2([lp.p,lp.q]),d=nrm(sub(q,p)),v=add(q,mul(d,m(7))),sl=x=>li([add(x,mul(nrm([-d[1]+d[0],d[0]+d[1]]),m(1.2))),sub(x,mul(nrm([-d[1]+d[0],d[0]+d[1]]),m(1.2)))],.35);
  o+=`<g fill="${F}" data-dplp="1">${(li([sub(p,mul(d,m(1.5))),v],.13)+sl(p)+sl(q)).replace(/#111/g,F)}${tx(v,cmT(lp.t),Z.zt(),'',1,2.2)}</g>`}
 // Durchgangshöhe lotrecht ab der Linie der Stufenvorderkanten, genau dort, wo man anschlägt (meist die Deckenkante; wie 597-097/-098)
 {const t=l.T,a=[W(t[0].s0),t[0].z],b=[W(l.s1),t[t.length-1].z+G.r];o+=li([a,b],.13,da(2,1));
  if(I.s>=l.s0-1e-6&&I.s<=l.s1+1e-6&&I.dh<4){const k=kette([W(I.s),0],[0,1],[I.zD-I.dh,I.zD],I.dach?()=>'Dach':undefined);o+=`<g data-dpdh="${I.dh.toFixed(3)}">${I.dh<2.1-1e-3?k.replace(new RegExp(F,'g'),'#d00000'):k}</g>`}}
 // ein Tritt mit Auftritt und Steigung, dazu die Anzahl Steigungen des Laufs über der Linie der Stufenvorderkanten
 {const T=l.T,k=T[Math.min(T.length-1,Math.max(1,Math.floor(T.length*.3)))],x0=W(k.s0),x1=W(k.s1),y=k.z+G.r,ho=y+m(5),li_=x0-m(4),i=Math.floor(T.length*.68),q=T[Math.min(i,T.length-1)],a=(l.s1-l.s0)/T.length;
  o+=`<g data-dptritt="S">${li([[x0,k.z],[x0,ho]],.09)+li([[x1,y],[x1,ho]],.09)+li([[x0,k.z],[li_,k.z]],.09)+li([[x1,y],[li_,y]],.09)+kette([0,ho],[1,0],[x0,x1])+kette([li_,0],[0,1],[k.z,y]).replace(/(<text data-nzm[^>]*>).*?<\/text>/,(_,q)=>q+cmT(G.r)+'</text>')/* gleich wie angeschrieben, nicht auf halbe cm */}</g>`;
  o+=txD([W(q.s0),q.z],[a,G.r],stgText(n.stg,G,a),Z.zt(),3.5,` data-dpstg="${j+1}"`)}
 // Antritt: Höhe der senkrechten Fläche hinten; Schräge der Decke: Restdicke an der Lochkante
 const fz=PR.fz;if(fz&&!fz.loch&&!fz.asc&&fz.zh-fz.zR>.02)o+=kette([W(fz.uh)+m(7),0],[0,1],[fz.zR,fz.zh]);
 // mod:schraeg schräger Schnitt: Höhe am Rücken, Auflage auf der Rohdecke
 {const A=l.s0<1e-4&&C.STX.asc(st);if(A){const x=W(Math.max(A.E[0],A.dk?A.dk.sH:0))+m(7),z=[...new Set([A.B[1],A.R[1],A.E[1]])];o+=`<g data-dpasc="1">${kette([x,0],[0,1],z)}${A.dk?kette([0,A.B[1]-m(5)],[1,0],[W(A.B[0]),W(A.dk.sH)]):''}</g>`}}
 {const S=C.STX.schr(st);if(S&&S.k>=l.s0-.5&&S.k<=l.s1)o+=kette([W(S.k)+m(7),0],[0,1],[S.uk+S.D-S.rest,S.uk+S.D])}
 // Handlauf: Rohr hinter der Schnittebene (sonst das andere), im Bereich dieses Laufs
 if(PR.B.hl){const A=C.STX.hand(st,true),n=[-u[1],u[0]],h=A.find(q=>dot(sub(q.P[1].p,a.c),n)>0)||A[0],e0=l.s0<1e-4?-9:l.s0-1e-4,e1=l.s1>G.tot-1e-4?1e9:l.s1+1e-4,Q=h?h.P.filter(q=>q.s>=e0&&q.s<=e1).map(q=>[eL+dot(sub(q.p,a.c),u),q.z]):[],R=C.STX.rohr(Q,h?h.d:0);
  if(R.length){const i=Math.max(1,Math.floor(Q.length/2)),q=mul(add(Q[i-1],Q[i]),.5);o+=po(R,'#fff',.18,` data-dphand="${h.k}"`)+tx(q,'Handlauf Ø '+cmT(h.d),2.5,HOF()+' text-anchor="end"',-2,-2)}}
 // Masse: Auftritte unten, Steigungen und Höhen rechts, Koten roh und fertig
 const za=G.zAtS(l.s0+1e-6)-G.r,ze=za+n.stg*G.r;
 o+=kette([0,Z0-m(7)],[1,0],[W(l.s0),W(l.s1)],()=>l.T.length+' × '+cmT(LG/l.T.length));
 o+=kette([U1+m(8),0],[0,1],[za,ze],()=>n.stg+' × '+cmT(G.r));o+=kette([U1+m(20),0],[0,1],[-FA,0,h-FA,h]);
 o+=kote(U1+m(29),0)+kote(U1+m(29),-FA,{voll:1,unter:1})+kote(U1+m(29),h)+kote(U1+m(29),h-FA,{voll:1,unter:1});
 for(const t of G.treads)if(t.podest&&(Math.abs(t.s0-l.s1)<.01||Math.abs(t.s1-l.s0)<.01))o+=kote(Math.abs(t.s0-l.s1)<.01?W(l.s1)+.5:Math.max(m(4),eL-.5),t.z);
 if(ED){const zo=h-FA,zu=zo-DK(lv),k=lochDa(st,G,l);o+=greifSchnitt(st.lv,U1,Z0,HB,null,0,WD);const lo=k===null?W(l.s0):W(k),P=PR.beton.map(q=>[W(q[0]),q[1]]);o+=greif('SDK:'+st.lv,re(0,Math.max(.01,lo),zu,zo),HB);if(l.T[l.T.length-1].i===G.treads.length-1)o+=greif('SDK:'+st.lv,re(W(G.tot)+.03,U1,zu,zo),HB);o+=greif(st.id,P);
  if(k!==null){const x=W(k),r=m(1.6);o+=`<g data-dpg="loch" style="cursor:ew-resize"><title>Ziehen: Treppenloch länger oder kürzer</title>${po(re(x-m(2.5),x+m(2.5),zu,zo),'#fff',0,' fill-opacity="0" pointer-events="all"')}${po(re(x-r/2,x+r/2,(zu+zo)/2-r*1.6,(zu+zo)/2+r*1.6),'#fff',.35).replace(/#111/g,BLAU)}</g>`}}
 return o}
// Form des Laufs aus mod/treppebau.js, Höhen ab OK fertig unten, Lage = Laufposition s
const laufProfil=(st,G,l)=>C.treppebau.profil(st,G,l.T.map(q=>({i:q.i,s0:q.s0,s1:q.s1,F:q.s0,Bk:q.s1,z:q.z})),0);
function laufplatte(PR,l){const t=PR.B.t,U=PR.un;for(const T of [l.T[Math.floor(l.T.length*.6)],...l.T]){const p=[T.s1+t,T.z-t];for(let i=0;i<U.length-1;i++){const a=U[i],d=sub(U[i+1],a),L=len(d);if(Math.abs(d[0])<.2||Math.abs(d[1])<.1)continue;const e=mul(d,1/L),k=dot(sub(p,a),e);if(k<0||k>L)continue;const q=add(a,mul(e,k));return{p,q,t:len(sub(p,q))}}}return null}

/* ================= 4. Decken ================= */
const deckenLv=()=>C.M.levels.filter((l,i)=>(i<C.M.levels.length-1||!C.M.roof||C.M.roof.typ==='flach')&&C.decken.felder(l.id).length);
const li0=lv=>C.M.levels.findIndex(l=>l.id===lv);
function loecher(lv){const o=[];for(const st of C.M.stairs)if(st.lv===lv&&!st.ab){let R=C.STX.holes(st).map(h=>h.poly||re(h[0],h[2],h[1],h[3]));
  /* Läufe und Podest einer Treppe geben eine Öffnung */if(PC&&R.length>1)try{const g=PC.union(...R.map(r=>[ring(r)]));if(g.every(q=>q.length===1))R=g.map(q=>glatt(q[0].slice(0,-1)))}catch(e){}
  for(const P of R)o.push({t:'Treppe',P})}
 const gl=(a,h)=>{const b=kasten(a);return[0,1,2,3].every(i=>Math.abs(b[i]-h[i])<.002)},quer=[...(C.M.aussp||[]),...Object.values(C.M).filter(Array.isArray).flat().filter(f=>f&&f.art==='schacht'&&f.poly)];
 for(const f of H.holes)if(f!==C.huelle.terrLoch)for(const h of f(lv)||[]){const q=!h.poly&&quer.find(a=>a.poly&&gl(a.poly,h));o.push({t:q?(q.name||(q.art==='schacht'?'Schacht':'Aussparung')):'Lift',P:h.poly||(q?q.poly:re(h[0],h[2],h[1],h[3]))})}
 return o}
let DG={k:'',v:null};
// Terrassenplatte: begehbare Fläche, dazu der Streifen unter der Brüstung, soweit er auf der Decke liegt (nicht in der Dämmung)
function terrF(g,lv){if(!PC||!g.set||!g.set.length)return g.deck;const mp=Rs=>C.huelle.mitLoch(Rs).map(P=>P.map(ring));const hi=C.M.levels[li0(lv)+1],oben=hi?C.decken.felder(hi.id).map(f=>[ring(f.poly)]):[];/* unter dem Geschoss darüber läuft die Decke durch */const feld=felder(lv).map(f=>f.ringe.map(ring));
 try{let s=PC.intersection(mp(g.set),feld);if(oben.length)s=PC.difference(s,...oben);const innen=PC.intersection(mp(g.deck),feld),alle=PC.difference(mp(g.deck),feld),breit=P=>{const F=Math.abs(C.polyArea(P[0].slice(0,-1)));return F>.3&&2*F/umf(P[0])>.3};
  // Streifen schmaler als 30 cm: aussen in der Dämmung weg, zwischen zwei Platten (Wand der Loggia) bleiben sie
  const rest=PC.union(innen,s,...alle.filter(breit)),in2=q=>[...rest,...(oben.length?PC.union(...oben):[])].some(P=>C.inPoly(q,P[0].slice(0,-1))),aussen=alle.filter(P=>{if(breit(P))return true;let n=0,t=0;const R=P[0];for(let i=0;i<R.length-1;i++){const v=sub(R[i+1],R[i]),L=len(v);if(L<.01)continue;const N=mul([-v[1]/L,v[0]/L],.03);for(let k=.5;k<Math.ceil(L/.1);k++){const q=add(R[i],mul(v,k/Math.ceil(L/.1)));t++;if([1,-1].some(d=>{const w=add(q,mul(N,d));return!C.inPoly(w,R.slice(0,-1))&&in2(w)}))n++}}return n>t*.7});
  return PC.union(innen,s,aussen).flatMap(P=>P.map((R,i)=>{const q=glatt(R.slice(0,-1));return(C.polyArea(q)>0)===(i===0)?q:q.reverse()}))}catch(e){}return g.deck}
// Deckenfelder; das automatische Feld reicht mindestens unter das ganze Geschoss darüber (Schlitze an Wänden ohne Decke geschlossen)
function felder(lv){const F=C.decken.felder(lv).map(f=>({...f,ringe:[f.poly]})),hi=C.M.levels[li0(lv)+1],O=hi?C.decken.felder(hi.id):[];if(PC&&O.length&&F.length===1&&F[0].auto)try{const U=PC.union([ring(F[0].poly)],...O.map(f=>[ring(f.poly)])).sort((a,b)=>Math.abs(C.polyArea(b[0].slice(0,-1)))-Math.abs(C.polyArea(a[0].slice(0,-1))));F[0].ringe=U[0].map(q=>glatt(q.slice(0,-1)))}catch(e){}return F}
function deckGeo(lv){const key=lv+'|'+C.VER+'|'+!!PC;if(DG.k===key)return DG.v;C.joints();const l=C.lvOf(lv),ok=l.z+l.h-FA,HO=loecher(lv),A=C.huelle.ana(),hr=HO.map(h=>[ring(h.P)]),P=[];
 const T=(A?A.terr:[]).filter(t=>t.lo.id===lv).flatMap(t=>C.huelle.mitLoch(terrF(C.gelP(t),lv)).map(R=>({ringe:R,ok:t.zd,uk:t.zu,terr:1}))),F=felder(lv).map(f=>({ringe:f.ringe,ok,uk:ok-(f.dbT||(!f.auto&&+f.db)||DK(l))}));
 const rd=(a,...b)=>{try{return b.length?PC.difference(a,...b):[a]}catch(e){return[a]}},gross=R=>R.map(g=>g.map(r=>r.slice(0,-1)).filter(r=>Math.abs(C.polyArea(r))>.005)).filter(g=>g.length&&Math.abs(C.polyArea(g[0]))>.05);
 if(PC){const tr=T.map(t=>t.ringe.map(ring));
  // Restflächen unter 0.3 m² zwischen den Platten (Wandenden) gehören zur Decke
  try{const A=[...F.map(f=>f.ringe.map(ring)),...tr],V=PC.union(...A),R=PC.difference(V.map(g=>[g[0]]),V).filter(g=>Math.abs(C.polyArea(g[0].slice(0,-1)))<.3);if(R.length&&F.length)F[0].ringe=PC.union(F[0].ringe.map(ring),R).sort((a,b)=>Math.abs(C.polyArea(b[0].slice(0,-1)))-Math.abs(C.polyArea(a[0].slice(0,-1))))[0].map(q=>q.slice(0,-1))}catch(e){}
  for(const f of F)for(const g of gross(rd(f.ringe.map(ring),...tr,...hr)))P.push({...f,ringe:g.map(glatt)});for(const t of T)for(const g of gross(rd(t.ringe.map(ring),...hr)))P.push({...t,ringe:g.map(glatt)})}
 else P.push(...F,...T);
 let U=P.map(p=>p.ringe[0]);if(PC)try{U=PC.union(...F.concat(T).map(p=>p.ringe.map(ring))).map(g=>glatt(g[0].slice(0,-1)))}catch(e){}
 DG={k:key,v:{l,P,U:U.filter(r=>Math.abs(C.polyArea(r))>.3),HO,ok}};return DG.v}
// Zwischenpunkte und Stufen unter 1 cm weg
function glatt(P){const Q=P.slice();for(let ch=true;ch&&Q.length>3;){ch=false;for(let i=0;i<Q.length;i++){const a=Q[(i+Q.length-1)%Q.length],b=Q[i],c=Q[(i+1)%Q.length];if(len(sub(b,a))<.008||Math.abs(cr(nrm(sub(c,a)),sub(b,a)))<.002){Q.splice(i,1);ch=true;break}
  /* Nase unter 10 cm Breite (Brüstungsende im Modell), hin und zurück gleich lang */const d=Q[(i+2)%Q.length];if(Q.length>5&&len(sub(c,b))<.1&&Math.abs(len(sub(b,a))-len(sub(d,c)))<.01&&len(sub(b,a))<.4&&dot(nrm(sub(b,a)),nrm(sub(d,c)))<-.99){const W=[b,c];for(const w of W)Q.splice(Q.indexOf(w),1);ch=true;break}}}return Q}
const umf=R=>R.slice(1).reduce((t,q,i)=>t+len(sub(q,R[i])),0);
// Stelle mit dem meisten Platz in einer Fläche
function platz(ringe,hin){const b=kasten(ringe[0]),s=Math.max(.15,Math.min(b[2]-b[0],b[3]-b[1])/24),ab=(p,Q)=>{let d=1e9;for(let i=0;i<Q.length;i++){const a=Q[i],v=sub(Q[(i+1)%Q.length],a),t=Math.max(0,Math.min(1,dot(sub(p,a),v)/(dot(v,v)||1)));d=Math.min(d,len(sub(p,add(a,mul(v,t)))))}return d};let best=null;
 for(let x=b[0]+s/2;x<b[2];x+=s)for(let y=b[1]+s/2;y<b[3];y+=s){const p=[x,y];if(!C.inPoly(p,ringe[0])||ringe.slice(1).some(r=>C.inPoly(p,r)))continue;let d=1e9;for(const r of ringe)d=Math.min(d,ab(p,r));for(const h of hin)d=Math.min(d,Math.max(0,ab(p,h)));if(!best||d>best.d+1e-6)best={p,d}}return best}
const wandRinge=lv=>{const W=[];for(const w of C.M.walls)if(w.lv===lv&&!w.ab&&(!C.wandDecke||C.wandDecke(w)))C.wallPieces(w,(i,p,mt)=>{if(/^(mauer|beton|kalk)/.test(mt.l[0]))W.push({k:'w',p})});
 return Z.flaechen(W).flatMap(f=>f.ringe)},wandUnten=lv=>wandRinge(lv).map(r=>po(r,'none',.13,da(1.6,1)+' data-dpwand="1"')).join('');
// Umriss: je Richtung eine Kette mit allen Ecken und das Gesamtmass
function umrissMasse(U,ab=8,min=0){let o='';const K=U.flatMap(u=>Z.kanten(Z.sauber(u)));
 for(const g of Z.gruppen(K)){if(g.L<min)continue;const n=g.d,u=[n[1],-n[0]],mx=Math.max(...U.flat().filter(p=>{const A=g.K.flatMap(k=>[dot(k.a,u),dot(k.b,u)]);return dot(p,u)>=Math.min(...A)-.01&&dot(p,u)<=Math.max(...A)+.01}).map(p=>dot(p,n))),A=g.K.filter(k=>k.L>.05).flatMap(k=>[dot(k.a,u),dot(k.b,u)]),a=Math.min(...A),b=Math.max(...A);if(b-a<.3)continue;
  const A1=[];for(const v of A.slice().sort((x,y)=>x-y))if(!A1.length||v-A1[A1.length-1]>.025)A1.push(v);else if(b-v<.001)A1[A1.length-1]=v;/* Absätze bis 2.5 cm nicht einzeln */const mehr=A1.length>2;o+=kette(mul(n,mx+m(ab)),u,A1);if(mehr)o+=kette(mul(n,mx+m(ab+7)),u,[a,b])}
 return o}
function zDecke(lv){const D=deckGeo(lv),kz=z=>C.kote(z).replace(/^\+0\.00$/,'±0.00');let o='';
 for(const p of D.P)o+=`<path data-dpdecke="${p.terr?'terrasse':'decke'}" d="${p.ringe.map(r=>'M'+r.map(Z.pf).join('L')+'Z').join('')}" fill="${p.terr?'#f6f6f6':'#e9e9e9'}" fill-rule="evenodd" stroke="#111" stroke-width="${C.lw(p.terr?.25:.35)}" stroke-linejoin="round"/>`;
 for(const u of D.U)o+=po(u,'none',.5);
 // mod:treppebau Decke am Treppenloch unten schräg abgeschalt: Beginn der Schräge gestrichelt, Restdicke am Loch
 for(const st of C.M.stairs)if(st.lv===lv&&!st.ab){const S=C.STX.schr(st);if(!S)continue;const [a,b,c,d]=S.poly,p=mul(add(a,d),.5),v=nrm(sub(b,a)),lg=Math.abs(v[0])>Math.abs(v[1]);o+=`<g data-dpschr="${esc(st.id)}">${li([a,d],.25,da(2,1))}${tx(sub(p,mul(v,m(9))),'UK schräg, am Loch '+cmT(S.rest)+' cm',1.8,HOF()+(lg?` text-anchor="${v[0]>0?'end':'start'}"`:' text-anchor="middle"'),0,0)}</g>`}
 // mod:schraeg Deckenstirn unter dem Antritt schräg: Beginn unten gestrichelt, oben (liegt die Kante weiter vorne) ausgezogen
 for(const {st,A} of C.schraeg.decke(lv)){const h=C.STX.shape(st).h,n=mul([-st.dir[1],st.dir[0]],h),q=s=>add(st.a,mul(st.dir,s)),L_=s=>[sub(q(s),n),add(q(s),n)],lg=Math.abs(st.dir[0])>Math.abs(st.dir[1]);o+=`<g data-dpasc="${esc(st.id)}">${li(L_(A.dk.sU),.25,da(2,1))}${A.dk.sO<A.dk.sH-.002?li(L_(A.dk.sO),.35):''}${tx(sub(q(A.dk.sU),mul(st.dir,m(9))),'Stirn schräg '+Math.round(A.winkel)+'°',1.8,HOF()+(lg?` text-anchor="${st.dir[0]>0?'end':'start'}"`:' text-anchor="middle"'),0,0)}</g>`}
 // tragende Wände und Unterzüge unter der Decke gestrichelt
 o+=wandUnten(lv);
 for(const u of (C.M.unterzuege||[]).filter(u=>u.lv===lv&&!u.ab)){const d=nrm(sub(u.b,u.a)),n=mul([-d[1],d[0]],u.bw/2);o+=po([add(u.a,n),add(u.b,n),sub(u.b,n),sub(u.a,n)],'none',.25,da(2.4,1))+tx(add(mul(add(u.a,u.b),.5),mul(n,2.2)),'UZ '+cmT(u.bw)+'/'+cmT(u.h),1.8,HOF()+' text-anchor="middle"')}
 for(const h of D.HO){o+=po(h.P,'#fff',.35,' data-dploch="1"');const [a,b]=[0,Math.floor(h.P.length/2)];if(h.P.length===4)o+=li([h.P[0],h.P[2]],.13)+li([h.P[1],h.P[3]],.13);else if(h.P.length<4)o+=li([h.P[a],h.P[b]],.13);const c=C.W2S(mitte(h.P)),w=C.T(h.t.length*1.05+1.5);o+=`<rect x="${f1(c[0]-w/2)}" y="${f1(c[1]-C.T(1.4))}" width="${f1(w)}" height="${f1(C.T(2.8))}" fill="#fff"/>`+tx(mitte(h.P),esc(h.t),1.8,' text-anchor="middle" dominant-baseline="central"')}
 // Beschriftung je Feld: Stärke, OK und UK roh
 for(const p of D.P){const q=platz(p.ringe,D.HO.map(h=>h.P));if(!q||q.d<m(3))continue;const T=[p.terr?'Terrasse / Balkon':'Decke über '+D.l.name,'h = '+cmT(p.ok-p.uk)+' cm','OK roh '+kz(p.ok),'UK roh '+kz(p.uk)],c=C.W2S(q.p),h=C.T(2),w=C.T(Math.max(...T.map(t=>t.length))*1.15+2);
  o+=`<rect x="${f1(c[0]-w/2)}" y="${f1(c[1]-h*2.9)}" width="${f1(w)}" height="${f1(h*5.8)}" fill="#fff"/>`+T.map((t,i)=>`<text x="${f1(c[0])}" y="${f1(c[1]-h*2.9+h*1.35*(i+1)-h*.15)}" text-anchor="middle" font-size="${f1(h)}" font-family="${C.FONT}"${i===1?' font-weight="700"':''}>${esc(t)}</text>`).join('')}
 o+=umrissMasse(D.U);
 // Öffnungen: Grösse und Abstand zum nächsten Deckenrand in beiden Richtungen
 for(const h of D.HO){const q=h.P.map((p,i)=>sub(h.P[(i+1)%h.P.length],p)).sort((a,b)=>len(b)-len(a))[0],u0=nrm(q);
  for(const u of [u0,[-u0[1],u0[0]]]){const n=[-u[1],u[0]],c=mitte(h.P),tu=h.P.map(p=>dot(p,u)),tn=h.P.map(p=>dot(p,n)),a=Math.min(...tu),b=Math.max(...tu);if(b-a<.04)continue;
   const seite=[Math.max(...tn)+m(3.5),Math.min(...tn)-m(3.5)].find(s=>D.U.some(U=>C.inPoly(add(mul(n,s),mul(u,dot(c,u))),U)&&!D.HO.some(x=>x!==h&&C.inPoly(add(mul(n,s),mul(u,dot(c,u))),x.P))))??Math.max(...tn)+m(3.5);
   const aus=(t,s)=>{let d=1e9;const p=add(mul(u,t+s*.001),mul(n,seite));for(const U of D.U)for(let i=0;i<U.length;i++){const A=U[i],v=sub(U[(i+1)%U.length],A),k=cr(mul(u,s),v);if(Math.abs(k)<1e-9)continue;const x=cr(sub(A,p),v)/k,y=cr(sub(A,p),mul(u,s))/k;if(x>0&&y>=0&&y<=1)d=Math.min(d,x)}return d},dl=aus(a,-1),dr=aus(b,1),T=[a,b];
   if(Math.min(dl,dr)<30&&Math.min(dl,dr)>.02)T.push(dl<=dr?a-dl:b+dr);o+=kette(mul(n,seite),u,T)}}
 return o}

/* ================= 5. Küche, Einbauschränke ================= */
// Richtung nach hinten (zur Wand) und nach rechts, wenn man davor steht
function lage(e){const f=Y.symXf(e),[w,d]=Y.symSize(e),b=nrm(sub(f([0,0]),f([0,1]))),r=[b[1],-b[0]],q=f([0,0]),p=f([w,0]),l=dot(q,r)<=dot(p,r)?q:p;return{f,w,d,b,r,l,sp:l!==q}}
const teile=e=>{const {w,d}=lage(e);if(!istK(e))return C.reihe.koerper(e).map(k=>({P:k.P,z0:k.z0,z1:k.z?Math.max(...k.z):k.z1,s:k.z&&k.x?{x:k.x,z:k.z}:null}));return C.moebel.k3(e,w).filter(b=>b[9]!=='griff'&&b[9]!=='ofen').map(b=>b[8]?{P:re(b[1],b[3],b[2],b[4]),z0:b[5],z1:b[6],c:b[7],fr:b[8]}:b[0]==='v'?{P:b[1],z0:b[5],z1:b[6],c:b[7]}:b[0]==='e'?{P:re(b[1]-b[3],b[1]+b[3],b[2]-b[4],b[2]+b[4]),z0:b[5],z1:b[6],c:b[7],rund:1}:{P:re(b[1],b[3],b[2],b[4]),z0:b[5],z1:b[6],c:b[7]}).filter(t=>t.z1-t.z0>.004)};
const segm=e=>istK(e)?C.moebel.kSeg(e,lage(e).w):C.reihe.hoehen(e,lage(e).w);
const KURZ={u:'Unterschrank',s:'Spüle',k:'Kochfeld, Backofen',g:'Geschirrspüler',bo:'Backofen',h:'Hochschrank',kh:'Kühlschrank',bh:'Backofen',p:''};
// Überschneidung zweier Zeilen ab 3 cm (Trennachsen)
function ueberlappt(p,q){const A=Y.geoS(p).box,B=Y.geoS(q).box;return[A,B].every(P=>[0,1].every(i=>{const n=nrm(sub(P[i+1],P[i])),a=A.map(v=>dot(v,n)),b=B.map(v=>dot(v,n));return Math.min(Math.max(...a),Math.max(...b))-Math.max(Math.min(...a),Math.min(...b))>.03}))}
const buch=i=>String.fromCharCode(65+i);
let WF=null;/* Richtung bleibt, solange ein Griff gezogen wird */const winkelK=g=>{if(WF!==null)return WF;const k=g.Z.map(lage).reduce((a,b)=>b.w>a.w+.01?b:a);return-Math.atan2(k.r[1],k.r[0])};
// Griffe an den Enden einer Zeile: weitere Elemente dazu oder weg, wie im 1:50 (mod/reihe.js); f Welt → Zeichnung
const enden=(e,x,f,z)=>['a','b'].map(k=>{const c=f(x.f([k==='a'?0:x.w,x.d/2])),q=z?[c[0],z]:c,r=m(1.6);return`<g data-dpg="${esc(e.id)}:${k}" style="cursor:ew-resize"><title>Ziehen: weitere Elemente dazu oder weg, rastet an der Wand ein</title>${po(re(q[0]-r*1.3,q[0]+r*1.3,q[1]-r*1.8,q[1]+r*1.8),'#fff',0,' fill-opacity="0" pointer-events="all"')}${po(re(q[0]-r/2,q[0]+r/2,q[1]-r*1.4,q[1]+r*1.4),'#fff',.35).replace(/#111/g,BLAU)}</g>`}).join('');
function zKuecheG(E,g){const A=g.Z.map(lage),a=winkelK(g),L=p=>rot(p,a),b=kasten(g.Z.flatMap(e=>Y.geoS(e).box.map(L)));
 const vor=1.3,hin=.55,nb=[0,1,2,3].map(()=>.45);for(const x of A){const n=rot(x.b,a);[[-1,0],[0,-1],[1,0],[0,1]].forEach((q,i)=>{const c=dot(n,q);if(c>.7)nb[i]=Math.max(nb[i],hin);if(c<-.7)nb[i]=Math.max(nb[i],vor)})}
 const B=rahmen(g.lv,a,b,nb),HB=rand(B),X={r:{lv:g.lv},L,a,S:[]};let o='',vorn='';for(const e of g.Z){o+=Z.apparat(X,e);if(ED){const q=Y.geoS(e).box.map(L);vorn+=greif(e.id,q)+enden(e,lage(e),p=>L(p));punkte(q)}}
 // Treppe darüber gestrichelt (Schränke unter der Treppe)
 for(const st of C.M.stairs)if(st.lv===g.lv&&!st.ab)for(const t of C.STX.shape(st).treads){const q=t.poly.map(L);for(let i=0;i<q.length;i++){const s=strecke(q[i],q[(i+1)%q.length],HB);if(s)o+=li(s,.13,da(1.6,1))}}
 o+=grund(X,HB);const nr=[];
 o+=vorn;
 // Abstand der Kücheninsel zur Zeile (mod/insel.js)
 for(const e of g.Z){const q=C.moebel.isI(e)&&C.insel.davor(e);if(q&&q.par&&q.ab>.02&&g.Z.includes(q.z)){const t=Math.max(0,q.t-q.h)+.25;o+=kette(L(add(q.F,mul(q.u,t))),rot(q.v,a),[0,q.ab])}}
 // Elektrosymbole im Ausschnitt
 for(const e of C.M.symb||[])if(e.lv===g.lv&&!e.ab&&e.p&&Y.SYM[e.s]&&Y.SYM[e.s].el){const p=L(e.p);if(HB.every(h=>dot(p,h.n)<h.c))o+=Z.apparat(X,e)}
 g.Z.forEach((e,i)=>{const x=A[i],n=rot(x.b,a),u=rot(x.r,a),p0=L(x.l),T=[0,x.w],S=segm(e);for(const s of S)for(const v of [s.x0,s.x1])T.push(x.sp?x.w-v:v);const aus=Math.max(...[[B[0],B[1]],[B[2],B[1]],[B[2],B[3]],[B[0],B[3]]].map(q=>dot(q,n)))+m(7+22*nr.filter(q=>dot(q,n)>.9).length);nr.push(n);
  o+=kette(add(mul(u,dot(p0,u)),mul(n,aus)),u,T);const mehr=new Set(T.map(v=>Math.round(v*500))).size>2;if(mehr)o+=kette(add(mul(u,dot(p0,u)),mul(n,aus+m(10))),u,[0,x.w]);
  const re0=add(p0,mul(u,Math.max(...[[B[0],B[1]],[B[2],B[1]],[B[2],B[3]],[B[0],B[3]]].map(q=>dot(q,u)))-dot(p0,u)+m(7)));if(!nr.slice(0,-1).some(q=>dot(q,n)>.9))o+=kette(re0,mul(n,-1),[0,x.d]);else o+=kette(add(p0,mul(u,x.w+m(6))),mul(n,-1),[0,x.d]);
  // Zeiger mit Buchstabe der Ansicht
  const c=add(add(p0,mul(u,x.w/2)),mul(n,-x.d-.55)),q=(s,t)=>add(c,add(mul(u,s),mul(n,t))),h=m(3.2);o+=po([q(-h,-h),q(h,-h),q(h,h*.4),q(0,h*1.7),q(-h,h*.4)],'#fff',.18)+tx(q(0,-h*.2),buch(i),2.6,' text-anchor="middle" dominant-baseline="central"')});
 return o}
/* Öffnungszeichen gestrichelt, eine Regel für alles (Christian 26.12.2026: «gestricheltes Dreieck umgekehrt»): die Spitze zeigt zum Griff, die offene Seite liegt am Band.
   Band links = Spitze rechts, Klappe unten angeschlagen (Geschirrspüler, Backofen) = Spitze oben, Klappe nach oben = Spitze unten. t: l/r Band links/rechts, ab Klappe nach unten, auf Klappe nach oben.
   Tablare, Innenschubladen und Abfall gestrichelt; Griffe nur auf Wunsch, sonst Griffleiste (Körper in mod/moebel.js). */
function kuecheInnen(e,x,S,R){const M=C.moebel,D=da(2.2,1.1),I=da(1.2,.8);let o='',T0=null;
 const dreh=(a,b,z0,z1,t)=>{const g=.012;a+=g;b-=g;z0+=g;z1-=g;const P=t==='l'?[[a,z0],[b,(z0+z1)/2],[a,z1]]:t==='r'?[[b,z0],[a,(z0+z1)/2],[b,z1]]:t==='auf'?[[a,z1],[(a+b)/2,z0],[b,z1]]:[[a,z0],[(a+b)/2,z1],[b,z0]];return li(P,.13,D+` data-kart="${t}"`)},
  // Backofen wie im 3D (C.moebel.ofen): Blende, Anzeige, Regler, Glastüre mit Sichtfenster, Griff; Öffnungszeichen nur auf der Türe
  ofen=(s)=>{let r='';for(const t of M.ofen(s.a,s.b,.58,...M.OFEN[s.m])){if(t.t==='korpus'||t.t==='fuss')continue;if(t.t==='regler'){r+=po([...Array(20)].map((_,i)=>[t.x0+t.r*Math.cos(i*Math.PI/10),t.z0+t.r*Math.sin(i*Math.PI/10)]),'#fff',.13,' data-ofen="regler"');continue}
   r+=po(re(t.x0,t.x1,t.z0,t.z1),t.t==='anzeige'||t.t==='fenster'?'#e4e6e8':'#fff',t.t==='fenster'||t.t==='anzeige'?.13:.18,` data-ofen="${t.t}"`);if(t.t==='tuer')T0=t}return r+dreh(T0.x0,T0.x1,T0.z0,T0.z1,'ab')},
  tablare=(a,b,z0,z1,n)=>{let r='';for(let k=1;k<=n;k++){const z=z0+(z1-z0)*k/(n+1);r+=[z-.01,z+.01].map(v=>li([[a+.03,v],[b-.03,v]],.13,I+' data-kinn="tablar"')).join('')}return r},
  wort=(a,b,f,t)=>b-a>.35?tx([a+.035,(f.z0+f.z1)/2],t,2.2,' dominant-baseline="central"'+HOF()):'';
 for(const s of S){const hoch=s.m!=='p'&&M.MODS[s.m].hoch,q=M.opt(e,s.k||s.i,s.m);
  if(hoch){if(s.m==='bh')o+=dreh(s.a,s.b,.1,M.OFEN.bh[0],q.a)+ofen(s)+dreh(s.a,s.b,M.OFEN.bh[1],2.1,q.a)+tablare(s.a,s.b,M.OFEN.bh[1],2.1,Math.min(1,q.t));else o+=dreh(s.a,s.b,.1,2.1,q.a)+tablare(s.a,s.b,.1,2.1,q.t);continue}
  if(s.hoch){if(s.b-s.a>=M.PASS)o+=dreh(s.a,s.b,.1,2.1,q.a)+tablare(s.a,s.b,.1,2.1,4);continue}
  const {F,gr}=M.fronten(e,s);
  if(s.m==='g'){o+=dreh(s.a,s.b,.1,.86,'ab');continue}
  F.forEach((f,j)=>{const oben=!gr&&j===F.length-1;
   if(f.t==='bo'){o+=ofen(s);return}
   if(f.t==='l'||f.t==='r')o+=dreh(s.a,s.b,f.z0,f.z1,f.t)+tablare(s.a,s.b,f.z0,f.z1,q.t);
   if(oben&&(f.t==='zug'||f.t==='fest'))o+=wort(s.a,s.b,f,f.t==='fest'?'Fest':'Schublade')});
  // Innenschubladen im obersten Auszug, der hoch genug ist
  if(q.n){const f=[...F].reverse().find(f=>f.t==='zug'&&f.z1-f.z0>=.25);if(f){const h=Math.min(.11,(f.z1-f.z0-.12)/q.n-.015);for(let k=0;k<q.n;k++){const z=f.z1-.06-(k+1)*h-k*.015;o+=po(re(s.a+.03,s.b-.03,z,z+h),'none',.13,I+' data-kinn="schublade"')}}}
  if(q.ab){const a=s.a+.07,b=s.b-.07,c=(a+b)/2;for(const [p,r] of [[a,c-.01],[c+.01,b]])o+=po(re(p,r,.14,.45),'none',.18,I+' data-kinn="abfall"');o+=tx([c,.475],'Abfall',2.6,' text-anchor="middle"'+HOF())}}
 for(const q of M.ober(e,x.w))if(!q.p){const a=(x.sp?x.w-q.x1:q.x0)+R,b=(x.sp?x.w-q.x0:q.x1)+R,O=M.opt(e,q.k,''),t=O.o;o+=dreh(a,b,1.45,2.1,t==='k'?'auf':t)+tablare(a,b,1.45,2.1,O.to)}
 for(const [x0,x1,z0,z1] of M.griffe(e,x.w)){const a=(x.sp?x.w-x1:x0)+R,b=(x.sp?x.w-x0:x1)+R,h=z1-z0>.02;o+=li(h?[[(a+b)/2,z0],[(a+b)/2,z1]]:[[a,(z0+z1)/2],[b,(z0+z1)/2]],.25,' data-kart="griff"')}
 return`<g data-kinnen="${esc(e.id)}">${o}</g>`}
// Ansicht einer Zeile: 0 = linker Rand, R/RR Ränder links und rechts, Schnittebene 25 cm vor der Zeile
function lageA(g,i){const e=g.Z[i];if(!e)return null;const x=lage(e),pk=(s,t)=>add(x.l,add(mul(x.r,s),mul(x.b,-t))),v=mul(x.r,-1),up=C.M.levels[li0(g.lv)+1],lvs=[g.lv,...(up?[up.id]:[])],q=s=>[pk(s,x.d+.25),pk(s,x.d/2)],R=weite(lvs,q(0),v,.5),RR=weite(lvs,q(x.w),x.r,.5);return{e,x,pk,v,R,RR,W0:x.w+R+RR,up}}
function zKuecheA(E,g,i){const A0=lageA(g,i);if(!A0)return'';const {e,x,pk,v,R,RR,W0,up}=A0,lv=C.lvOf(g.lv),DA=Z.schnittdaten(pk(-R,x.d+.25),pk(x.w+RR,x.d+.25)),um=R+x.w/2;
 const uk=DA.cuts.filter(c=>!c.poly&&c.mat==='beton'&&c.u0<um&&c.u1>um&&c.z0-lv.z>1.5&&c.z0-lv.z<lv.h+.5).map(c=>c.z0-lv.z),hh=uk.length?Math.min(...uk):lv.h-FA-DK(lv),Z0=unten(DA,lv.z,um,-FA-.28),Z1=Math.max(hh+.2,...betonBei(DA,um,([a,b])=>Math.abs(a-lv.z-hh)<.02).map(q=>q[1]-lv.z))+UEB,HB=rand([0,Z0,W0,Z1]);
 let o='';
 // Sockelleiste auf der Wand dahinter, nicht hinter der Zeile und nicht vor Türen
 const pE=pk(x.w/2,x.d+.25),raum=raumAn(g.lv,pE),sh=raum?C.d20.sockel(raum):0,sw=[-1,1].map(s=>strahl([g.lv],pk(s<0?0:x.w,x.d+.25),mul(x.r,s))),wl=sw[0][0]&&sw[0][0][0]<R?Math.max(0,R-sw[0][0][0]):0,wr=sw[1][0]&&sw[1][0][0]<RR?Math.min(W0,R+x.w+sw[1][0][0]):W0;
 o+=li([[wl,0],[wr,0]],.35)+li([[wl,hh],[wr,hh]],.35);// nur im Raum, nicht vor der Fassade
 if(sh>0)for(const [p,q] of [[wl,R],[R+x.w,wr]])if(q-p>.01&&strahl([g.lv],pk((p+q)/2-R,x.d+.25),x.b).some(r=>r[0]<x.d+.5))o+=po(re(p,q,0,sh),'#dcdcdc',.18,' data-sockel="a"');
 // Fenster und Türen in der Wand dahinter
 for(const q of C.M.open){const w=C.M.walls.find(z=>z.id===q.wall);if(!w||w.lv!==g.lv||w.ab||q.ab||q.art==='nische')continue;const I=C.infC.get(w.id)||C.info(w);if(Math.abs(cr(I.u,x.r))>.03)continue;const t=dot(sub(C.pt(I,q.t,0),x.l),x.b);if(t<-.05||t>.7)continue;
  const A=C.pt(I,q.t-q.w/2,0),B=C.pt(I,q.t+q.w/2,0),s=[A,B].map(p=>dot(sub(p,x.l),x.r)+R).sort((a,b)=>a-b);if(s[1]<0||s[0]>W0)continue;const [p0,p1]=dot(I.u,x.r)>0?[B,A]:[A,B];const oa=Math.max(0,s[0]),ob=Math.min(W0,s[1]),zz=re(oa,ob,q.sill||0,(q.sill||0)+q.h);o+=Z.oeffAnsicht({x:q,I,p0,p1,k:{d:x.b}},oa,ob)+greif(q.id,zz);punkte(zz)}
 // Körper der Zeile von hinten nach vorn
 const T=teile(e).map(t=>{const s=t.P.map(p=>x.sp?x.w-p[0]:p[0]);return{...t,a:Math.min(...s)+R,b:Math.max(...s)+R,v:Math.max(...t.P.map(p=>p[1]))}}).filter(t=>t.b-t.a>.004).sort((a,b)=>a.v-b.v);
 // Sockel als ein Element, auch mit der Blende an der schrägen Wand
 if(istK(e)){const K=T.filter(t=>t.z0<.001&&Math.abs(t.z1-.1)<.001);if(K.length>1){K[0].a=Math.min(...K.map(t=>t.a));K[0].b=Math.max(...K.map(t=>t.b));for(const t of K.slice(1))T.splice(T.indexOf(t),1)}}
 for(const t of T)o+=po(t.s?t.s.x.map((v,i)=>[(x.sp?x.w-v:v)+R,t.s.z[i]]).reverse().concat([[(x.sp?x.w-t.s.x[0]:t.s.x[0])+R,t.z0],[(x.sp?x.w-t.s.x[1]:t.s.x[1])+R,t.z0]]):re(t.a,t.b,t.z0,t.z1),'#fff',.18);
 const S=segm(e).map(s=>({...s,a:(x.sp?x.w-s.x1:s.x0)+R,b:(x.sp?x.w-s.x0:s.x1)+R}));if(istK(e)){const H=s=>s&&s.m!=='p'&&C.moebel.MODS[s.m].hoch;S.forEach((s,i)=>{if(s.m==='p')s.hoch=!!(H(S[i-1])||H(S[i+1]))})}if(istK(e))o+=kuecheInnen(e,x,S,R);
 for(const s of S){const n=istK(e)?KURZ[s.m]:'';if(!n)continue;const hoch=C.moebel.MODS[s.m]&&C.moebel.MODS[s.m].hoch,wo=[(s.a+s.b)/2,hoch?1.25:s.m==='s'?.6:s.m==='u'?(f=>f.z0+(f.z1-f.z0)*.3)(C.moebel.fronten(e,s).F[0]):.5];n.split(', ').forEach((z,k)=>{o+=tx(wo,z,Math.min(2.8,(s.b-s.a)/m(1)/z.length*1.7),' text-anchor="middle"'+HOF(),0,k*3.6)})}
 if(ED){for(const t of T)o+=greif(e.id,re(t.a,t.b,t.z0,t.z1));for(const s of S)punkte(re(s.a,s.b,0,.9));punkte(T.flatMap(t=>re(t.a,t.b,t.z0,t.z1)))}
 o+=schnitt(DA,lv.z,HB,0,c=>c.mat==='andere'&&!c.poly&&c.u0>=R-.01&&c.u1<=W0-RR+.01);
 {const so=()=>sh>0;so.h=sh;const px=s=>pk(s-R,x.d+.25);o+=C.d20.putzSchnitt(DA,g.lv,lv.z,px,wr<W0?wr:null,x.r,hh,HB,so,wl>0?wl:null)}
 o+=greifSchnitt(g.lv,W0,Z0,HB,hh,Z1,[[R,-1,sw[0].filter(q=>q[0]<R),0,hh],[R+x.w,1,sw[1].filter(q=>q[0]<RR),0,hh]]);if(ED)o+=enden(e,x,p=>[dot(sub(p,x.l),x.r)+R,0],.45);
 // Masse: Breiten unten, Höhen rechts, Raumhöhe links
 const br=[R,x.w+R,...S.flatMap(s=>[s.a,s.b])];o+=kette([0,Z0-m(6)],[1,0],br);if(new Set(br.map(v=>Math.round(v*500))).size>2)o+=kette([0,Z0-m(15)],[1,0],[R,x.w+R]);
 const innen=t=>T.some(q=>q!==t&&q.a<=t.a+.001&&q.b>=t.b-.001&&q.z0<t.z0-.01&&q.z1>t.z1+.01);/* Türe, Glas im Schrank */
 const hz0=[...new Set(T.filter(t=>t.b-t.a>.12&&t.z1-t.z0>.03&&!t.rund&&!innen(t)).flatMap(t=>t.fr?[/u/.test(t.fr)&&t.z0,/o/.test(t.fr)&&t.z1].filter(Boolean):[t.z0,t.z1]).map(z=>Math.round(z*200)/200))].sort((p,q)=>p-q).filter((z,i,A)=>z>.02&&z<hh-.01&&!(i&&z-A[i-1]<.012));
 o+=kette([W0+m(7),0],[0,1],[0,...hz0,hh]);o+=kette([-m(7),0],[0,1],[-FA,0,hh]);o+=kote(-m(17),0)+kote(-m(17),-FA,{voll:1,unter:1})+kote(-m(17),hh,{voll:1});return o}

// mod:planart Schnitt durch einen Einbauschrank (Christian 25.12.2026, Vorlage Büro: Grundriss, Ansicht, Schnitt): Mitte des höchsten Elements
// der breitesten Zeile, Blick nach rechts. Gezeichnet ist der Körper aus dem Modell, der Innenausbau steht nicht im Modell und bleibt offen
function lageSS(g){const i=g.Z.reduce((b,e,k)=>lage(e).w>lage(g.Z[b]).w+.01?k:b,0),A=lageA(g,i);if(!A)return null;const {e,x,pk}=A,K=teile(e),S=segm(e),hoch=s=>{const m=(s.x0+s.x1)/2;return Math.max(0,...K.map(k=>kH(k,m)).map(q=>q?q[1]:0))};if(!K.length)return null;
 const seg=S.length?S.reduce((b,s)=>hoch(s)>hoch(b)+.01?s:b):{x0:0,x1:x.w},m=(seg.x0+seg.x1)/2,s=x.sp?x.w-m:m,vor=weite([g.lv],[pk(s,x.d+.02)],mul(x.b,-1),.9),hin=.55;return{i,e,x,pk,m,s,vor,hin,K,U1:vor+x.d+hin}}
// Körper an der Stelle m: [unten, oben, hinten, vorne] oder null
function kH(k,m){const X=k.P.map(p=>p[0]),a=Math.min(...X),b=Math.max(...X);if(m<a-1e-6||m>b+1e-6)return null;let o=k.z1;if(k.s){const [x0,x1]=k.s.x,t=x1-x0?(m-x0)/(x1-x0):0;o=k.s.z[0]+(k.s.z[1]-k.s.z[0])*Math.max(0,Math.min(1,t))}const Yk=k.P.map(p=>p[1]);return[k.z0,o,Math.min(...Yk),Math.max(...Yk)]}
function zSchrankS(E,g){const Q=lageSS(g);if(!Q)return'';const {e,x,pk,m:mi,s,vor,hin,K,U1}=Q,lv=C.lvOf(g.lv),DA=Z.schnittdaten(pk(s,x.d+vor),pk(s,-hin)),um=vor/2,U=y=>vor+x.d-y;
 const uk=DA.cuts.filter(c=>!c.poly&&c.mat==='beton'&&c.u0<um&&c.u1>um&&c.z0-lv.z>1.5&&c.z0-lv.z<lv.h+.5).map(c=>c.z0-lv.z),hh=uk.length?Math.min(...uk):lv.h-FA-DK(lv),Z0=unten(DA,lv.z,um,-FA-.28),Z1=hh+.2+UEB,HB=rand([0,Z0,U1,Z1]);
 let o=schnitt(DA,lv.z,HB,0,c=>c.mat==='andere'&&c.u0>vor-.05&&c.u1<vor+x.d+.05);
 o+=li([[0,0],[vor+x.d,0]],.35)+li([[0,hh],[vor+x.d,hh]],.35);
 const T=K.map(k=>kH(k,mi)).filter(q=>q&&q[1]-q[0]>.004&&q[3]-q[2]>.002).sort((a,b)=>(b[3]-b[2])*(b[1]-b[0])-(a[3]-a[2])*(a[1]-a[0]));
 for(const t of T)o+=po(re(U(t[3]),U(t[2]),t[0],t[1]),'#fff',.35);if(ED)for(const t of T)o+=greif(e.id,re(U(t[3]),U(t[2]),t[0],t[1]));
 const G=T[0],zo=T.length?Math.max(...T.map(t=>t[1])):0;if(G&&!(E.txt||{}).in){const c=[(U(G[3])+U(G[2]))/2,(G[0]+G[1])/2];['Innenausbau','offen'].forEach((t,i)=>{o+=tx(c,t,Math.min(Z.zt(),(G[3]-G[2])/m(1)/6.4),' text-anchor="middle" fill="#d00000"'+HOF(),0,i*4.4)})}
 // Rest bis zur Decke, der Zwischenraum hinten zeigt sich in der Tiefe
 o+=kette([0,Z0-m(6)],[1,0],[U(Math.max(...T.map(t=>t[3]))),U(Math.min(...T.map(t=>t[2])))]);
 const hz=[...new Set(T.flatMap(t=>[t[0],t[1]]).map(z=>Math.round(z*200)/200))].sort((a,b)=>a-b).filter((z,i,A)=>z>.02&&z<hh-.012&&!(i&&z-A[i-1]<.012));o+=kette([U1+m(7),0],[0,1],[0,...hz,hh]);if(hz.length)o+=kette([U1+m(17),0],[0,1],[0,hh]);
 return o+kote(-m(9),0)+kote(-m(9),-FA,{voll:1,unter:1})+kote(-m(9),hh,{voll:1})}
// Schnittlinie im Grundriss, nur vor und hinter dem Schrank
function schnittLinie(g){const Q=lageSS(g);if(!Q)return'';const {x,pk,s,vor}=Q,w=winkelK(g),L=p=>rot(p,w),r=nrm(sub(L(pk(s+1,0)),L(pk(s,0))));let o='';for(const [t0,t1] of [[x.d+.08,x.d+.08+m(6)],[-.08-m(6),-.08]]){const a=L(pk(s,t0)),b=L(pk(s,t1));o+=li([a,b],.5);const c=add(L(pk(s,(t0+t1)/2)),mul(r,m(2.6)));o+=tx(c,'S',3,' text-anchor="middle" dominant-baseline="central" font-weight="700"'+HOF())}return`<g data-dpschnitt="S">${o}</g>`}

/* ================= 6. Ansichten anmelden ================= */
const spalt=k=>{const i=String(k||'').lastIndexOf('.');return[k.slice(0,i),k.slice(i+1)]};
const ansichten=E=>{if(E.t==='t'){const st=treppe(E);return st?['G',...laeufe(C.STX.shape(st)).map((_,i)=>String(i+1))]:[]}const g=gruppe(E);return g?['G',...g.Z.map((_,i)=>buch(i)),...(E.t==='s'&&lageSS(g)?['S']:[])]:[]};
const TIT=k=>{const [id,v]=spalt(k);return v==='G'?'Grundriss':v==='S'&&id[0]==='s'?'Schnitt S':(id[0]==='t'?'Schnitt ':'Ansicht ')+v};
function zeichne(k,a,offen){const Wd=C.svg.clientWidth,Hd=C.svg.clientHeight,leer=t=>`<text x="${Wd/2}" y="${Hd/2}" text-anchor="middle" font-size="${f1(C.T(3.5))}" font-family="${C.FONT}" fill="#c00">${t}</text>`,k0=offen?'':`<rect width="${Wd}" height="${Hd}" fill="#fff"/><defs>${C.patDefs()}</defs>`;
 if(k==='dk')return k0+(C.lvOf(a)?zDecke(a):leer('Geschoss nicht mehr im Modell'));const [id,v]=spalt(a),E=eintrag(id);if(!E)return k0+leer('Plan nicht mehr im Modell');
 if(E.t==='t'){const st=treppe(E);return k0+(st?(v==='G'?zTreppeG(E,st):zTreppeS(E,st,+v-1)||leer('Diesen Lauf gibt es nicht mehr')):leer('Treppe nicht mehr im Modell'))}
 const g=gruppe(E);return k0+(g?(v==='G'?zKuecheG(E,g)+(E.t==='s'?schnittLinie(g):''):v==='S'&&E.t==='s'?zSchrankS(E,g):zKuecheA(E,g,v.charCodeAt(0)-65)||leer('Diese Zeile gibt es nicht mehr')):leer('Nicht mehr im Modell'))}
let RK=null;H.view.push(vm=>{if(vm!=='dp')return false;C.svg.innerHTML=RK?zeichne(...RK)+(RK[0]==='dp'?C.blattEdit.erg('dp',RK[1]):''):'';return true});
const oeffne=(k,a)=>{if(k==='dp')return C.blattEdit.oeffne('dp',a);const E=k==='dp'&&eintrag(spalt(a)[0]),el=E&&(E.t==='t'?treppe(E):C.M.symb.find(e=>e.id===E.el)),lv=k==='dk'?a:el&&el.lv;if(!C.lvOf(lv))return;C.M.cur=lv;setView('plan');if(el)C.select(el.id);C.renderPlan()};
for(const [k,sc] of [['dp',20],['dk',100]]){H.vpx.push({k,sc,list:()=>k==='dk'?((C.M.dp||[]).some(E=>E.t==='d')?deckenLv().map(l=>['dk:'+l.id,'Decke über '+l.name]):[]):(C.M.dp||[]).filter(E=>E.t!=='d'&&!EX[E.t]).flatMap(E=>ansichten(E).map(v=>['dp:'+E.id+'.'+v,titel(E)+': '+TIT(E.id+'.'+v)])),
  title:a=>k==='dk'?'Decke über '+lvN(a):TIT(a),setup(a){RK=[k,a];C.viewMode='dp';C.pv.cx=0;C.pv.cy=0}});
 H.views[k]={sc,title:a=>k==='dk'?'Decke über '+lvN(a):TIT(a),hdr:()=>C.blattEdit.cur('dp')?titelLang(C.blattEdit.cur('dp')):'Detailplan',open:a=>oeffne(k,a),prep(){},render(){}}}
{const VX=C.VX,o0=VX.vpOut;VX.vpOut=()=>{RK=null;if(o0)o0()}}

/* ================= 6b. Bearbeiten auf dem Blatt (mod/blattedit.js), 3D-Ausschnitt (mod/blatt3d.js) ================= */
const titelLang=a=>{const E=eintrag(spalt(a)[0]);return(E?titel(E):'Detailplan')+' · '+TIT(a)+' · 1:20'};
// Eintrag, Ansicht und was gezeichnet ist: st Treppe mit j Lauf, oder g Zeilen mit i Zeile
const wer=a=>{const [id,v]=spalt(a),E=eintrag(id);if(!E)return null;if(E.t==='t'){const st=treppe(E);return st?{E,v,st,j:+v-1,lv:st.lv}:null}const g=gruppe(E);return g?{E,v,g,i:v.charCodeAt(0)-65,lv:g.lv}:null};
// Lage der Zeichnung im Modell: Welt → Zeichnung und zurück
function ortVon(a){const q=wer(a);if(!q)return null;if(q.v==='G'){const w=q.st?winkelT(q.st):winkelK(q.g);return{grund:true,pkt:p=>rot(p,w),um:d=>rot(d,w),zurueck:d=>rot(d,-w)}}
 let o,u;if(q.st){const s=lageS(q.st,q.j);if(!s)return null;o=s.o;u=s.u}else{const s=lageA(q.g,q.i);if(!s)return null;u=s.x.r;o=sub(s.x.l,mul(u,s.R))}return{grund:false,pkt:p=>[dot(sub(p,o),u),0],um:d=>[dot(d,u),0],zurueck:d=>mul(u,d[0])}}
// Treppenloch: Kante auf Laufposition s, auf den cm; von Hand gesetzt
function lochSetzen(st,s){const G=C.STX.shape(st),f=st.fuge??.02,T=G.treads;let k=T.findIndex(t=>t.s0-f>=s-1e-6);if(k<0)k=T.length-1;const a=Math.max(0,Math.round((T[k].s0-f-s)*100)/100);st.lochHand=true;delete st.lochAlt;st.loch=k+1;if(a&&(k||a<1))st.lochA=a;else delete st.lochA}
let DR=null;
const amZeiger=(e,s)=>{for(const t of document.elementsFromPoint(e.clientX,e.clientY)){const g=t.closest&&t.closest('#beakt '+s);if(g)return g}return null};
const schieb=(s,x)=>{for(const g of C.svg.querySelectorAll('#beakt '+s))g.setAttribute('transform',`translate(${f1(x*C.pv.s)} 0)`)};
const waehl=el=>{C.blattEdit.los();C.sel=el.id;C.M.cur=el.lv;C.hl.clear()};
const lageLauf=a=>{const q=a&&wer(a),S=q&&q.st&&q.v!=='G'?lageS(q.st,q.j):null;return S?{st:q.st,S}:null};// mod:schraeg
C.blattEdit.an('dp',{sc:20,mitte:()=>[0,0],titel:titelLang,blatt:a=>blattVon(spalt(a)[0]),
 box(a){const r=C.renderVP({id:'_dpb'+a,v:'dp:'+a,sc:20});return[r.x0/50,-(r.y0+r.h)/50,(r.x0+r.w)/50,-r.y0/50]},
 zeichne(a){ED=a;UM[a]={};PT[a]=[];try{return zeichne('dp',a,true)}finally{ED=null}},
 akt(a){const q=wer(a);if(!q)return{E:eintrag(spalt(a)[0]),v:spalt(a)[1],X:null};/* r: fester Punkt im Haus, damit das Haus stehen bleibt und das Teil wandert */return{E:q.E,v:q.v,X:{pts:PT[a]||[],S:q.st?[q.st]:q.v==='G'?q.g.Z:[q.g.Z[q.i]].filter(Boolean),lv:q.lv,r:{lv:q.lv,poly:[[0,0]]}}}},
 ankPkt(X,v,e){const id=C.blattEdit.cur('dp');if(e.dir){const G=C.STX.shape(e);if(v==='G'){const b=kasten(G.outline.map(p=>rot(p,winkelT(e))));return[...rot(e.a,winkelT(e)),b[0],b[2]]}const s=lageS(e,+v-1);return s?[s.eL,0,s.eL,s.eL+s.LG]:null}
  const g=C.detailplan.gruppen(istK(e)?'kueche':e.s).find(g=>g.Z.includes(e));if(!g||v==='S'&&!istK(e))return null;if(v==='G'){const b=kasten(Y.geoS(e).box.map(p=>rot(p,winkelK(g))));return[(b[0]+b[2])/2,(b[1]+b[3])/2,b[0],b[2]]}const s=lageA(g,g.Z.indexOf(e));return[s.R,0,s.R,s.R+s.x.w]},
 kote:a=>!a.endsWith('.G'),ansichten(a){const E=eintrag(spalt(a)[0]);return E?ansichten(E).map(v=>[E.id+'.'+v,TIT(E.id+'.'+v)]):[]},
 ort:ortVon,umriss:(a,id)=>UM[a]&&UM[a][id],wandRicht(a,e){const q=wer(a);return q&&q.g?rot(lage(e).r,winkelK(q.g)):null},
 sig(S,f){const g=Z.sig(S)===S.dps;f();if(g)S.dps=Z.sig(S)},los(){DR=null},
 runter(e,p,g){const a=C.blattEdit.cur('dp'),q=wer(a);if(!q)return false;const h=amZeiger(e,'[data-dpg]');
  if(h&&h.dataset.dpg==='loch'){waehl(q.st);DR={art:'loch',p,st:q.st,S:lageS(q.st,q.j)};C.blattEdit.neu();return true}
  if(h){const i=h.dataset.dpg.lastIndexOf(':'),el=C.findAny(h.dataset.dpg.slice(0,i)),k=h.dataset.dpg.slice(i+1),x=lage(el),A=q.v!=='G'&&lageA(q.g,q.i),w=winkelK(q.g);waehl(el);WF=w;C.reihe.griff.an(el,k);DR={art:'ende',p,el,k,A:!!A,welt:A?t=>A.pk(t[0]-A.R,x.d/2):t=>rot(t,-w)};C.blattEdit.neu();return true}
  if(q.st&&g&&g.dataset.be===q.st.id){waehl(q.st);DR={art:'st',p,st:q.st,a0:q.st.a.slice(),w:winkelT(q.st),grund:q.v==='G',S:q.v==='G'?null:lageS(q.st,q.j)};C.blattEdit.neu();return true}return false},
 bewegt(e,p){if(!DR)return false;const d=sub(p,DR.p),fein=e.altKey,rd=x=>fein?r4(x):Math.round(x*200)/200;if(!DR.bew&&len(d)*C.pv.s<=3)return true;DR.bew=true;const st=DR.st;
  if(DR.art==='st'){if(DR.grund){st.a=add(DR.a0,rot(d.map(rd),-DR.w));if(!fein)C.treppe2.snapWalls(st,12/C.pv.s);C.renderPlan()}else{DR.x=rd(d[0]);schieb(`[data-be="${st.id}"]`,DR.x);schieb('[data-bewahl]',DR.x);C.say('Treppe '+(DR.x<0?'−':'+')+cmT(Math.abs(DR.x))+' cm')}return true}
  if(DR.art==='loch'){const G=DR.S.G,s0=C.STX.lochS(st),s=Math.max(G.treads[0].s0-.5,Math.min(G.tot-G.g*2,Math.round((s0+d[0])*100)/100));DR.s=s;schieb('[data-dpg="loch"]',s-s0);C.say('Treppenloch '+(s<s0?cmT(s0-s)+' cm länger':cmT(s-s0)+' cm kürzer'));return true}
  C.say(C.reihe.griff.zieh(DR.welt(p),fein));if(DR.A)schieb(`[data-dpg="${DR.el.id}:${DR.k}"]`,d[0]);else C.renderPlan();return true},
 hoch(){if(!DR)return false;const D=DR,st=D.st;DR=null;WF=null;if(D.art==='ende'){C.reihe.griff.ab();C.blattEdit.neu();return true}if(!D.bew)return true;
  if(D.art==='st'){if(!D.grund)st.a=add(D.a0,mul(D.S.u,D.x||0));C.commit();C.say('Treppe verschoben, auch in Grundriss, Schnitt und 3D.')}
  else if(D.s!==undefined){lochSetzen(st,D.s);C.commit();const I=C.STX.info(st);C.say('Treppenloch von Hand gesetzt, Durchgangshöhe '+(isFinite(I.dh)?C.fm(I.dh)+' m'+(I.dh<2.1-1e-3?': zu klein, nötig sind 2.10 m':''):'frei')+'.')}
  C.blattEdit.neu();return true},
 props(a){const q=wer(a);if(!q||C.sel)return'';const A=alleA(q.E).filter(x=>!x.fest),r=q.g&&q.g.r;return(r?C.row('Sockelleiste cm',`<input class="n" data-nzsok="${esc(r.id)}" value="${cmT(C.d20.sockel(r))}" title="0 = keine. Bürostandard 4 cm">`):'')+'<p class="sub" style="margin-top:10px"><b>Angaben</b></p>'+A.map(x=>C.row(esc(x.n),`<input data-dpf="${esc(x.k)}" value="${esc(x.v)}" placeholder="offen">`)).join('')}});
// 3D-Ausschnitt: Treppe bis 1 m über den oberen Boden, Küche und Schränke mit 1.5 m davor; Rand an der nächsten Wand
function ausschnitt3(lv,a,b,e){const f=(P,d,m)=>{const t=P.flatMap(p=>{const r=strahl([lv],rot(p,-a),rot(d,-a)).find(x=>x[0]>-.05&&x[0]<m);return r?[Math.max(0,r[0])]:[]});return t.length?Math.min(...t):m},T=[.1,.5,.9],X=T.map(t=>b[0]+(b[2]-b[0])*t),V=T.map(t=>b[1]+(b[3]-b[1])*t);
 return re(b[0]-f(V.map(y=>[b[0],y]),[-1,0],e[0]),b[2]+f(V.map(y=>[b[2],y]),[1,0],e[2]),b[1]-f(X.map(x=>[x,b[1]]),[0,-1],e[1]),b[3]+f(X.map(x=>[x,b[3]]),[0,1],e[3])).map(p=>rot(p,-a))}
C.blatt3d.an('dp',{ort(id){const E=eintrag(id);if(!E||!/^[tks]$/.test(E.t))return null;const g=E.t==='t'?null:gruppe(E),st=g?null:E.t==='t'&&treppe(E);if(!g&&!st)return null;const lv=C.lvOf(g?g.lv:st.lv);
  if(st){const G=C.STX.shape(st),a=winkelT(st);return{lv:lv.id,r:raumAn(lv.id,G.at(.3).c),poly:ausschnitt3(lv.id,a,kasten(G.outline.map(p=>rot(p,a))),[.6,.4,.6,.4]),z0:lv.z,z1:lv.z+lv.h+1,flaechen:[],ohne:id=>{const e=(C.M.symb||[]).find(s=>s.id===id);return!!e&&e.lv!==lv.id}}}
  const a=winkelK(g),nb=[.4,.4,.4,.4];for(const e of g.Z){const n=rot(lage(e).b,a);[[-1,0],[0,-1],[1,0],[0,1]].forEach((q,i)=>{if(dot(n,q)<-.7)nb[i]=1.5})}
  return{lv:lv.id,r:g.r,poly:ausschnitt3(lv.id,a,kasten(g.Z.flatMap(e=>Y.geoS(e).box.map(p=>rot(p,a)))),nb),z0:lv.z,z1:lv.z+lv.h-FA-DK(lv),flaechen:[]}},
 oeffnen:id=>C.blattEdit.oeffne('dp',id+'.G'),list:()=>(C.M.dp||[]).filter(E=>/^[tks]$/.test(E.t)&&(E.t==='t'?treppe(E):gruppe(E))).map(E=>[E.id,titel(E)])});

/* ================= 7. Angaben ================= */
function angaben(E){const T={...E.txt},B=[],z=(L,k,n,auto)=>L.push({k,n,v:T[k]||auto||'',auto:auto||''}),blk=n=>{const L=[];B.push({n,L});return L};let N=[];
 if(EX[E.t])N=EX[E.t].angaben(E,z,blk);else if(E.t==='t'){const st=treppe(E);if(!st)return{B,N};const I=C.STX.info(st),G=I.G,lv=C.lvOf(st.lv),A=blk('Treppe'),kz=v=>C.kote(v).replace(/^\+0\.00$/,'±0.00');const TB=C.treppebau,B0=TB.bau(st);Object.assign(T,Object.fromEntries(TB.KEYS.map(k=>[k,TB.txt(st,k)])));
  z(A,'stg','Steigungen',G.n+' × '+cmT(G.r)+' cm');z(A,'auf','Auftritt (Lauflinie)',cmT(G.tot/(G.n-1)>0&&!G.treads.some(t=>t.podest)?G.tot/(G.n-1):G.g)+' cm');z(A,'sm','Schrittmass 2 s + a',cmT(I.sm)+' cm');z(A,'br','Laufbreite',cmT(st.w)+' cm');
  if(isFinite(I.dh))z(A,'dh','Durchgangshöhe kleinste',C.fm(I.dh)+' m bei Stufe '+I.at+(I.dh<2.1-1e-3?', nötig 2.10 m':''));z(A,'ok','OK fertig unten / oben',kz(lv.z)+' / '+kz(lv.z+lv.h));
  const F=blk('Ausführung');z(F,'kon','Konstruktion (Ortbeton, Element)','');z(F,'bel','Stufenbelag','');z(F,'belh','Stufenbelag Stärke','');z(F,'ueb','Überzug unter dem Belag',B0.ue>1e-4?cmT(B0.ue)+' cm (Belag total '+cmT(B0.t)+' cm)':'ohne');z(F,'lp','Laufplatte roh',cmT(B0.lp)+' cm, nach Angabe Bauingenieur');z(F,'hf','Antritt Höhe hinten',cmT(B0.hf)+' cm');z(F,'ra','Rand Treppenloch (Abschluss Bodenaufbau)','');z(F,'tri','Trittschall: Auflager, Fuge','');z(F,'hl','Handlauf',st.hl&&(st.hl.l||st.hl.r)?[st.hl.l&&'links',st.hl.r&&'rechts'].filter(Boolean).join(' und ')+', rund Ø '+cmT(B0.hd)+' cm, OK 90 cm':'');z(F,'gel','Geländer','');z(F,'unt','Untersicht','');
  N=['Höhen im Schnitt ab OK fertig unten: 0 = '+kz(lv.z)+'.','Stufen fertig gezeichnet, Beton um Überzug und Belag zurück.','Die Angaben unter «Ausführung» steuern die Zeichnung.'];{const A=C.STX.asc(st);if(A)N.push('Antritt schräg abgeschnitten ('+Math.round(A.winkel)+'°), Reststärke '+cmT(A.rest)+' cm, nach Angabe Bauingenieur.')}/* mod:schraeg */if(!TB.txt(st,'bel')||!TB.txt(st,'belh'))N.push('!Stufenbelag offen: mit total '+cmT(B0.t)+' cm gezeichnet.');if(B0.hl&&!B0.hlSeite)N.push('!Handlauf: Seite links oder rechts an der Treppe wählen.');if(B0.hlSeite)N.push('Handlauf rund Ø '+cmT(B0.hd)+' cm, OK 90 cm ab Stufenvorderkante, 5 cm frei zur Wand,','30 cm über An- und Austritt, soweit Platz (bfu «Treppen»).');if(TB.txt(st,'lp')&&Math.abs(B0.lp-B0.lpA)>.004||!B0.lpGenau&&G.f!=='wendel')N.push('!Untersicht mit Absatz an der Deckenkante: ohne Absatz Laufplatte '+cmT(B0.lpA)+' cm.');if(C.STX.schr(st))N.push('Decke am Treppenloch unten schräg abgeschalt: Restdicke nach Angabe Bauingenieur.');if(!laeufe(G).length)N.push('Ohne geraden Lauf: nur Grundriss, kein Schnitt.')}
 else if(E.t==='d'){const A=blk('Decken');for(const l of deckenLv())z(A,'d_'+l.id,'Decke über '+l.name,[...new Set(deckGeo(l.id).P.map(p=>cmT(p.ok-p.uk)))].join(' / ')+' cm');const F=blk('Angaben Ingenieur und Rohbau');z(F,'vs','Vorderstürze','');z(F,'kp','Kragplattenanschlüsse','');z(F,'ra','Deckenrand (Dämmung, Vormauerstein)','');z(F,'ein','Einlagen (Leuchten, Lüftung)','');
  N=['Rohmasse. Wände und Unterzüge unter der Decke gestrichelt.','Ersetzt den Schalungsplan des Ingenieurs nicht.']}
 else{const g=gruppe(E);if(!g)return{B,N};const M=new Set(g.Z.flatMap(e=>segm(e).map(s=>s.m))),el=(C.M.symb||[]).filter(e=>e.lv===g.lv&&!e.ab&&e.p&&Y.SYM[e.s]&&Y.SYM[e.s].el&&g.Z.some(q=>len(sub(e.p,zMitte(q)))<lage(q).w/2+.8)).length;
  if(E.t==='k'){const A=blk('Geräte');if(M.has('s')){z(A,'sp','Spülbecken','');z(A,'ar','Armatur','')}if(M.has('g'))z(A,'gs','Geschirrspüler','');if(M.has('k'))z(A,'kf','Kochfeld','');if(M.has('k')||M.has('bh'))z(A,'bo','Backofen','');if(M.has('k'))z(A,'da','Dunstabzug','');z(A,'ks','Kühlschrank','');
   const F=blk('Material');z(F,'ap','Arbeitsplatte','');z(F,'fr','Fronten','');z(F,'gr','Griffe',g.Z.some(e=>istK(e)&&C.moebel.griffe(e,lage(e).w).length)?'':'grifflos, Mulde 5 cm');z(F,'rw','Rückwand','');z(F,'so','Sockel','')}
  else{const F=blk('Material');z(F,'fr','Fronten','');z(F,'gr','Griffe','');z(F,'in','Innenausbau','');z(F,'so','Sockel','')}
  const D=blk('Anschlüsse, Wohnung');z(D,'el','Steckdosen, Anschlüsse',el?el+' im Grundriss gezeichnet':'');z(D,'wo','Gilt für Wohnung / gespiegelt','');N=['Schrankmasse aus dem Grundriss. Höhen ab OK fertig Boden, 0 = '+C.kote(C.lvOf(g.lv).z).replace(/^\+0\.00$/,'±0.00')+'.','Öffnungszeichen: Spitze = Griffseite. Tablare, Innenschubladen, Abfall gestrichelt (Vorgabe).','Küchenbauer bestätigt Einteilung und Öffnungsart.'];if(E.t!=='k')N.splice(1,2,'Innere Einteilung legt der Schreiner fest.');
  if(g.Z.some((e,i)=>g.Z.slice(i+1).some(q=>ueberlappt(e,q))))N.push('!Zeilen überlappen sich im Grundriss: dort verschieben.')}
 return{B,N}}
const alleA=E=>angaben(E).B.flatMap(b=>b.L);
C.TXX=C.TXX||{};C.TXX.dp={get:(id,f)=>{const E=eintrag(id),q=E&&alleA(E).find(q=>q.k===f);return q?q.v:null},
 set:(id,f,t)=>{const E=eintrag(id);if(!E)return;const q=alleA(E).find(x=>x.k===f);E.txt=E.txt||{};t=String(t||'').trim();const st=E.t==='t'&&C.treppebau.KEYS.includes(f)&&treppe(E);/* mod:treppebau steht an der Treppe */if(st){st.bau=st.bau||{};if(!t||t==='offen'||(q&&t===q.auto)){delete st.bau[f];delete E.txt[f]}else st.bau[f]=t;C.commit();C.renderPlan();return}if(!t||t==='offen'||(q&&t===q.auto))delete E.txt[f];else E.txt[f]=t;C.commit();C.renderPlan()}};
// Tabelle in 3.5 mm (EX.gross): Werte und Hinweise brechen um statt abzuschneiden
const ZH=4.6,GH=5.4,bruch=(s,n)=>{const o=[''];for(const w of String(s).split(' ')){const k=o.length-1;if(o[k]&&(o[k]+' '+w).length>n)o.push(w);else o[k]+=(o[k]?' ':'')+w}return o},gross=E=>!!(EX[E.t]&&EX[E.t].gross);
const tabH=E=>{const {B,N}=angaben(E);if(gross(E))return B.reduce((s,b)=>s+9+b.L.reduce((q,l)=>q+GH*bruch(l.v||'offen',58).length,0),0)+N.reduce((q,n)=>q+GH*bruch(n,86).length,0)+6;return B.reduce((s,b)=>s+8.5+b.L.length*ZH,0)+N.length*4.6+6};
function tabelle(E,x,y){const {B,N}=angaben(E),t=(a,b,s,h,q='')=>`<text x="${a}" y="${f1(b)}" font-size="${h}" font-family="${C.FONT}" ${q}>${esc(s)}</text>`;let yy=y+4,o='';
 if(gross(E)){for(const b of B){o+=t(x,yy,b.n,4,'font-weight="700"');yy+=5.8;for(const q of b.L){o+=t(x,yy,q.n,3.5);bruch(q.v||'offen',58).forEach(z=>{o+=t(x+60,yy,z,3.5,(q.v?'':'fill="#d00000" ')+`data-tx="dp:${E.id}:${q.k}"`);yy+=GH})}yy+=3.2}
  for(const n of N){const r=n[0]==='!';for(const z of bruch(r?n.slice(1):n,86)){o+=t(x,yy,z,3.5,r?'fill="#d00000"':'');yy+=GH}}return`<g data-dptab="${esc(E.id)}">${o}</g>`}
 for(const b of B){o+=t(x,yy,b.n,3.5,'font-weight="700"');yy+=5;for(const q of b.L){const v=q.v||'offen';o+=t(x,yy,q.n,2.8)+t(x+76,yy,v.length>56?v.slice(0,55)+'…':v,2.8,(q.v?'':'fill="#d00000" ')+`data-tx="dp:${E.id}:${q.k}"`);yy+=ZH}yy+=3.5}
 N.forEach((n,i)=>{o+=n[0]==='!'?t(x,yy+i*4.6,n.slice(1),2.8,'fill="#d00000"'):t(x,yy+i*4.6,n,2.8)});return`<g data-dptab="${esc(E.id)}">${o}</g>`}
H.paper.push(S=>{const E=S.dp&&eintrag(S.dp);return E&&S.dpt?tabelle(E,S.dpt[0],S.dpt[1]):''});
H.sheetProps.push(S=>{const E=S.dp&&eintrag(S.dp);if(!E)return'';const A=alleA(E),n=A.filter(q=>!q.v).length;return`<p class="sub" style="margin-top:10px"><b>${esc(titel(E))}: Angaben</b>${n?' · '+n+' offen':' · vollständig'}</p>`+A.map(q=>C.row(esc(q.n),`<input data-dpf="${esc(q.k)}" value="${esc(q.v)}" placeholder="offen">`)).join('')});
document.querySelector('#props').addEventListener('change',e=>{const f=e.target.dataset&&e.target.dataset.dpf,S=f&&C.shCur();if(S&&S.dp)C.TXX.dp.set(S.dp,f,e.target.value)});

/* ================= 8. Blatt ================= */
const FM=['A3','A2','A1','A0'],blattVon=id=>C.sheets().find(S=>S.dp===id);
const vpDa=E=>EX[E.t]?EX[E.t].vp(E):E.t==='d'?deckenLv().map(l=>['dk:'+l.id,100]):ansichten(E).map(v=>['dp:'+E.id+'.'+v,20]);
// 3D-Ausschnitt kommt einmal von selbst aufs Blatt; vom Blatt genommen bleibt er weg (E.b3). Er füllt den freien Platz, bis seine Grösse von Hand gewählt ist (E.b3w)
const b3V=E=>EX[E.t]&&EX[E.t].b3?C.blatt3d.neu(EX[E.t].b3,E.id):/^[tks]$/.test(E.t)?C.blatt3d.neu('dp',E.id):'',b3Da=(S,E)=>S.vps.find(v=>v.v===b3V(E));
function setzen(S,E,nurLage){const th=tabH(E),V=vpDa(E).map(([v,sc])=>{const r=C.renderVP({id:'_dp'+v,v,sc});return{k:v,sc,w:r.w,h:r.h+15}}),da=b3Da(S,E),hand=da&&da.b3&&da.b3.w+'x'+da.b3.h!==E.b3w;if(b3V(E)&&(!E.b3&&!nurLage||da)){const [w,h]=C.blatt3d.mass(hand?da:null);V.push({k:b3V(E),sc:20,w,h:h+15});E.b3=1}
 // dicht aufteilen, das 3D füllt den freien Platz (wie Nasszellen, mod/nasszelle.js)
 let A=null,f;const b3=V.find(v=>v.k===b3V(E)),t=b3&&(EX[E.t]&&EX[E.t].teilen||Z.teilen)(E,V.filter(v=>v!==b3),{...b3,fest:!!hand},th);if(t){A=t.A;f=t.f}else for(f of FM){A=Z.anordnen(null,f,V,th);if(A)break}
 if(A&&b3&&!hand){if(!t)Z.b3Gross(E,A,f,b3.k);const a=A.find(o=>o.k===b3.k);E.b3w=a.w+'x'+(a.h-15)}S.fmt=f;S.hoch=false;
 if(!A){let x=26;A=[{k:'T',x:C.shDim({fmt:f})[0]-194,y:20}];for(const v of V){A.push({...v,x,y:16});x+=v.w+7}S.dpeng=1}else delete S.dpeng;
 const alt=new Map(S.vps.map(v=>[v.v,v]));S.vps=[];A.forEach((a,i)=>{if(a.k==='T'){S.dpt=[Math.round(a.x),Math.round(a.y)];return}const o=alt.get(a.k);S.vps.push(Object.assign(o||{id:'V'+Date.now().toString(36)+'d'+E.id+i,v:a.k,sc:a.sc},a.b3?{b3:{...(o&&o.b3||{}),...a.b3}}:{},{x:Math.round(a.x+a.w/2),y:Math.round(a.y+(a.h-15)/2)}))});S.dps=Z.sig(S)}
function blattFuer(t,el){const L=C.M.dp=C.M.dp||[],id=t+(el||'');let E=eintrag(id);if(!E&&(t==='k'||t==='s')){const g=gruppen(t==='k'?'kueche':'schrank_e').find(g=>g.Z.some(e=>e.id===el));E=L.find(q=>q.t===t&&g.Z.some(e=>e.id===q.el))}if(!E){E={id,t,el:el||''};L.push(E)}
 {const g=(t==='k'||t==='s')&&gruppe(E);if(g&&g.r)E.r=g.r.id}let S=blattVon(E.id);const neu=!S;if(neu){S=C.newSheet('A2');while(C.sheets().some(q=>q!==S&&q.id===S.id))S.id+='d';C.M.curSheet=S.id;S.dp=E.id;S.name=titel(E);S.inhalt=S.name;S.planart=EX[t]?EX[t].planart:t==='d'?'Deckenplan':'Detailplan';S.pk3i=1;Object.assign(S.pk,{unterschr:false,polygon:false,legende:false,aend:true,phasen:false,balken:false,bueroadr:true});setzen(S,E)}
 else if(Z.sig(S)===S.dps)setzen(S,E);
 else for(const [v,sc] of [...vpDa(E),...(b3V(E)&&!E.b3?[[b3V(E),20]]:[])])if(!S.vps.some(q=>q.v===v)){const vp={id:'V'+Date.now().toString(36)+'e'+S.vps.length,v,sc,x:0,y:0},p=C.vpFree(S,C.renderVP(vp));vp.x=Math.round(p[0]);vp.y=Math.round(p[1]);S.vps.push(vp);if(v===b3V(E))E.b3=1}
 return{S,E,neu}}
const ARTEN={t:{n:['Treppenplan','Treppenpläne'],sc:'1:20',leer:'Noch keine Treppe gezeichnet.',L:()=>C.M.stairs.filter(s=>!s.ab&&C.lvOf(s.lv)).map(s=>['t',s.id])},
 d:{n:['Blatt Deckenpläne','Blätter Deckenpläne'],sc:'1:100',leer:'Noch keine Decke: zuerst Wände oder Räume zeichnen.',L:()=>deckenLv().length?[['d','']]:[]},
 k:{n:['Küchen- oder Schrankplan','Küchen- und Schrankpläne'],sc:'1:20',leer:'Noch keine Küche und kein Einbauschrank im Grundriss.',L:()=>[['k','kueche'],['s','schrank_e']].flatMap(([t,s])=>gruppen(s).map(g=>[t,g.Z[0].id]))}};
function plan(a){C.joints();const A=ARTEN[a]||EX[a],L=A.L();if(!L.length)return A.leer;const R=L.map(q=>blattFuer(...q)),n=R.filter(x=>x.neu).length,w=k=>k+' '+A.n[k===1?0:1];C.M.curSheet=(R.find(x=>x.neu)||R[0]).S.id;C.LSEL=null;C.commit();if(C.LPV)C.LPV.fit=false;setView('layout');C.renderProps();C.pbUI&&C.pbUI();
 const of=R.reduce((s,x)=>s+alleA(x.E).filter(q=>!q.v).length,0);return(n?w(n)+' '+A.sc+' gezeichnet':w(R.length)+' nachgeführt')+' (Pläne '+R.map(x=>x.S.nr).join(', ')+'). '+(of?of+' Angaben sind noch offen (rot): Doppelklick trägt sie ein. ':'')+'Teile direkt auf dem Blatt anklicken und ziehen, das Modell zieht mit.'}
// Links unter «Pläne», einziger Ort
const LINKS=[['tr','t','+ Treppen 1:20','Treppenpläne 1:20: je Treppe ein Blatt mit Grundriss, Schnitt je Lauf, Stufen, Höhen, Laufplatte und Durchgangshöhe. Nochmals klicken führt sie nach.'],['de','d','+ Decken 1:100','Deckenpläne 1:100: alle Decken mit Umriss, Öffnungen, Terrassen und Balkonen, Stärke und Höhen vermasst. Ersetzt den Schalungsplan nicht.'],['ku','k','+ Küchen und Schränke 1:20','Küchen- und Schrankpläne 1:20: je Raum ein Blatt mit Grundriss, Ansicht je Zeile, Massen, Geräte- und Materialliste. Nochmals klicken führt sie nach.']];
H.pbClick.push(k=>{const l=LINKS.find(q=>'dp'+q[0]===k);if(!l)return false;pcDa.then(()=>C.say(plan(l[1])));return true});
// ein Link mit eigener Bedingung (5. Feld) steht nur da, wenn das Projekt den Plan braucht oder er schon besteht
const linkDa=q=>!q[4]||(C.M.dp||[]).some(E=>E.t===q[1])||(()=>{try{return!!q[4]()}catch(e){return false}})();
function eintragLinks(){const u=document.querySelector('#pbtree>[data-g="pl"]>ul'),a=u&&(u.querySelector('[data-pb="nz:"]')||u.querySelector('[data-pb="p+:"]'));if(!a||!C.M)return;const soll=LINKS.filter(linkDa),k=q=>`dp${q[0]}:`,da=[...u.querySelectorAll('[data-dplink]')];if(da.map(e=>e.dataset.pb).join()===soll.map(k).join())return;da.forEach(e=>e.remove());a.insertAdjacentHTML('afterend',soll.map(q=>`<li data-dplink="1" data-pb="${k(q)}" title="${q[3]}">${q[2]}</li>`).join(''))}
{const los=()=>{const t=document.getElementById('pbtree');if(!t)return false;new MutationObserver(eintragLinks).observe(t,{childList:true});eintragLinks();return true};if(!los())H.start.push(los)}
// Verweis «siehe Plan Nr.» im Werkplan 1:50
if(C.werk50)C.werk50.VERW.push(r=>(C.M.dp||[]).flatMap(E=>{if(E.t==='d'||EX[E.t])return[];const S=blattVon(E.id);if(!S)return[];if(E.t==='t'){const st=treppe(E);return st&&st.lv===r.lv&&C.inPoly(C.STX.shape(st).at(.3).c,r.poly)?[{S,t:'Treppe'}]:[]}const g=gruppe(E);return g&&g.r===r?[{S,t:E.t==='k'?'Küche':'Schränke'}]:[]}));
C.detailplan={lageLauf,setzen,grund,schnitt,LINKS,plan:a=>plan(a),eintrag,angaben,deckGeo,laeufe,gruppen,titel,bereit:pcDa,EX,blattVon,blattFuer,wandRinge,wandUnten,umrissMasse,platz,glatt,ring,kette};
