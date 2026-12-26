// mod:masse3 – Automatische Vermassung aussen (Christian 20.12.2026):
//  1. Schräge Fassade: parallele Massketten entlang der schrägen Wand (Öffnungen, Wandenden, Gesamt), Wände auf derselben
//     Flucht bilden eine Kette. Fehlt danach rechtwinklig eine Gesamtkette über das ganze Gebäude (x oder y), kommt sie dazu –
//     auf der Seite, an der die äussersten Punkte liegen.
//  2. Ketten richten sich nach der Fassade des Geschosses, das sie vermassen, nicht nach Terrasse, Brüstung oder Dachrand
//     (Christian 22.12.2026: «Masslinien sollen etwa bei der blauen Linie sein, wie die Vermassung auf der Rückseite»; ersetzt
//     die Regel vom 20.12.2026). Abstand zur Fassade und zwischen den Linien: Bürostandard (C.massAbst, Einstellungen).
//     Der Terrassenstempel weicht aus (C.masse3.frei). Einzelne Kette ziehen: bleibt dort (M.kettenLage, Papier-mm ab Fassade).
//  3. Regeln des Bestands bleiben: keine Doppelketten (gleiche Masse nur einmal), rechtwinklig zur Fassade, Rohmass
//     (Öffnungen an der Tragschicht, Wandenden an der Aussenkante wie im Kern).
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const r3=v=>Math.round(v*1000)/1000;
const uniq=a=>[...new Set(a.map(r3))].sort((x,y)=>x-y);
const aussen=w=>{const T=C.WT[w.type];return T&&!w.bg&&(T.aw||T.layers.some(l=>l[0]==='daemm'))};

/* ================= Elemente vor der Fassade ================= */
// Linienzüge (geschlossen oder offen) aller Elemente, die vor der Fassade liegen können
let OC={k:null,v:null};
function obstacles(lv){const M=C.M;
 const key=lv+'|'+C.scale+'|'+M.walls.length+'|'+JSON.stringify(M.terrasse||[]).length+'|'+(M.gelaender||[]).length+'|'+JSON.stringify(M.roof||{})+'|'+(C.huelle&&C.huelle.ana?(C.huelle.ana()||{}).terr?.length:0)+'|'+C.undoS.length;
 if(OC.k===key)return OC.v;const P=[];
 try{if(C.huelle&&C.huelle.terr)for(const t of C.huelle.terr(lv)){const g=C.gelP?C.gelP(t):null;
   if(g&&g.set&&g.set.length)for(const L of g.set)P.push({p:L,z:1});else if(t.bx){const b=t.bx;P.push({p:[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]],z:1})}}}catch(e){}
 for(const g of (M.gelaender||[]))if(g.lv===lv&&g.a&&g.b)P.push({p:[g.a,g.b],z:0});
 try{const top=M.levels[M.levels.length-1];if(top&&top.id===lv){const RG=C.roofGeo();if(RG&&RG.s0!=null){const X=RG.X,W=(s,c)=>X?[s,c]:[c,s];
   P.push({p:[W(RG.s0,RG.ce0),W(RG.s1,RG.ce0),W(RG.s1,RG.ce1),W(RG.s0,RG.ce1)],z:1,dach:1})}}}catch(e){}
 OC={k:key,v:P};return P}
// wie weit ragen Linienzüge (in Richtung n) über base hinaus, nur im Streifen lo..hi entlang u
function protrude(P,u,n,lo,hi,base){let m=-1e9;
 const take=q=>{const v=dot(q,n)-base;if(v>m)m=v};
 for(const o of P){const L=o.p,k=L.length,cnt=o.z?k:k-1;
  for(let i=0;i<cnt;i++){const a=L[i],b=L[(i+1)%k],ua=dot(a,u),ub=dot(b,u);
   const s0=Math.max(lo,Math.min(ua,ub)),s1=Math.min(hi,Math.max(ua,ub));if(s1<s0-1e-9)continue;
   if(Math.abs(ub-ua)<1e-9){take(a);take(b);continue}
   for(const s of [s0,s1]){const t=(s-ua)/(ub-ua);take(add(a,mul(sub(b,a),t)))}}}
 return m}
/* ================= Schräge Fassaden ================= */
function wallHits(lv,p,dir,skip){let n=0;for(const w of C.M.walls){if(w.lv!==lv||w.id===skip)continue;const seg=sub(w.b,w.a),den=cr(dir,seg);if(Math.abs(den)<1e-9)continue;
  const t=cr(sub(w.a,p),seg)/den,s=cr(sub(w.a,p),dir)/den;if(t>0.02&&t<60&&s>=-1e-6&&s<=1+1e-6)n++}return n}
// Aussenseite einer Wand: -I.n wie im Kern, ausser dort liegt ein Raum bzw. dahinter noch eine Wand
function outSide(w,I,lv){const m=C.pt(I,I.L/2,0),no=mul(I.n,-1),T=I.T||0.3;
 const rooms=C.M.rooms.filter(r=>r.lv===lv),inR=q=>rooms.some(r=>C.inPoly(q,r.poly));
 const qa=add(m,mul(no,T/2+0.3)),qb=add(m,mul(no,-(T/2+0.3)));
 if(inR(qa)&&!inR(qb))return -1;if(inR(qb)&&!inR(qa))return 1;
 const ha=wallHits(lv,add(m,mul(no,T/2)),no,w.id),hb=wallHits(lv,add(m,mul(no,-T/2)),mul(no,-1),w.id);
 if(ha&&!hb)return -1;return 1}
function slantGroups(lv){const out=new Map();
 for(const w of C.M.walls){if(w.lv!==lv||w.arc||!aussen(w))continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E||!E[0]||!E[1])continue;
  const n0=mul(I.n,-1);if(Math.max(Math.abs(n0[0]),Math.abs(n0[1]))>=0.99)continue;// rechtwinklig: macht der Kern
  const sd=outSide(w,I,lv),n=mul(n0,sd),u=[-n[1],n[0]],nl=I.ly.length;
  let A,B;if(sd>0){const f=I.d[nl];A=C.pt(I,E[0].lay[nl-1][1],f);B=C.pt(I,E[1].lay[nl-1][1],f)}else{const f=I.d[0];A=C.pt(I,E[0].lay[0][0],f);B=C.pt(I,E[1].lay[0][0],f)}
  const c=dot(A,n),ang=Math.round(Math.atan2(n[1],n[0])*180/Math.PI*2)/2,key=ang+'|'+Math.round(c/0.03);
  let G=out.get(key);if(!G){G={n,u,c,ends:[],ops:[],hs:new Map(),walls:[]};out.set(key,G)}G.walls.push(w.id);
  G.ends.push(dot(A,u),dot(B,u));const fm2=I.d[I.core+1];
  for(const o of C.opsOf(w)){const a=dot(C.pt(I,o.t-o.w/2,fm2),u),b=dot(C.pt(I,o.t+o.w/2,fm2),u);G.ops.push(a,b);G.hs.set(Math.round((a+b)*500),o)}}
 return[...out.values()]}
let LAST=null;// für Tests: zuletzt gezeichnete Ketten
function slanted(lv,e){const groups=slantGroups(lv),pts=[],info=[];let s='';
 for(const G of groups){const ends=uniq(G.ends),lo=ends[0],hi=ends[ends.length-1];if(hi-lo<0.05)continue;
  const Pq=(t,off)=>add(add(mul(G.u,t),mul(G.n,G.c)),mul(G.n,off));
  const LL=C.chains?[[G.ends.concat(G.ops),true,0]]:[];if(C.chains&&ends.length>2)LL.push([G.ends,false,1]);LL.push([[lo,hi],false,2]);
  const seen=new Set(),fe=[...G.hs.values()].some(o=>o.kind==='fenster'||C.leibO(o)/* mod:leibung */);let k=0;const rows=[];
  for(const [ts0,lab,ro] of LL){const ts=uniq(ts0),key=ts.join(',');if(seen.has(key))continue;seen.add(key);const ak='s:'+G.walls[0]+':'+ro,off=C.kettenLage(lv,ak,k,fe);k++;rows.push({off,ts});let z='';
   for(let i=0;i<ts.length-1;i++){if(ts[i+1]-ts[i]<0.004)continue;const A=Pq(ts[i],off),B=Pq(ts[i+1],off),o=lab?G.hs.get(Math.round((ts[i]+ts[i+1])*500)):null;
    z+=C.dimSeg(A,B,Pq(ts[i],0),Pq(ts[i+1],0),'#111',C.fmD(Math.round((ts[i+1]-ts[0])*200)/200-Math.round((ts[i]-ts[0])*200)/200)/* mod:ug6 Summe = Gesamtmass */,o?C.fmD(C.rohF(o).h):'');pts.push(A,B)}
   s+=C.ketteSvg(ak,Pq(ts[0],off),Pq(ts[ts.length-1],off),G.n,G.c,z,ts.map(t=>Pq(t,0)))}
  info.push({walls:G.walls,n:G.n,rows})}
 return{s,pts,info}}

/* ================= Rechtwinklige Gesamtkette x / y ================= */
const SIDES=[{n:[0,-1],ax:0,k:'s'},{n:[0,1],ax:0,k:'n'},{n:[-1,0],ax:1,k:'w'},{n:[1,0],ax:1,k:'o'}];
// wie der Kern: welche Masse liegen an einer Seite (Wandenden, Öffnungen) → Anzahl Ketten und abgedeckter Bereich
function coreSide(lv,S){const t1=[],t2=[];
 for(const w of C.M.walls){if(w.lv!==lv||!aussen(w))continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E)continue;const n=I.ly.length;
  if(dot(mul(I.n,-1),S.n)<0.99)continue;const f=I.d[n],ax=q=>q[S.ax];const A=C.pt(I,E[0].lay[n-1][1],f),B=C.pt(I,E[1].lay[n-1][1],f);t1.push(ax(A),ax(B));t2.push(ax(A),ax(B));
  const fm2=I.d[I.core+1];for(const o of C.opsOf(w))t1.push(ax(C.pt(I,o.t-o.w/2,fm2)),ax(C.pt(I,o.t+o.w/2,fm2)))}
 if(!t2.length)return{k:0,lo:0,hi:0};const u2=uniq(t2),all=[u2[0],u2[u2.length-1]];
 if(!C.chains)return{k:1,lo:all[0],hi:all[1]};const keys=new Set([uniq(t1).join(',')]);if(u2.length>2)keys.add(u2.join(','));keys.add(all.join(','));
 return{k:keys.size,lo:all[0],hi:all[1]}}
// Fassadenpunkte: Enden der Aussenkante jeder Aussenwand (dieselben Punkte, die der Kern und die schrägen Ketten messen)
function facadePts(lv){const q=[];for(const w of C.M.walls){if(w.lv!==lv||w.arc||!aussen(w))continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E||!E[0]||!E[1])continue;
  const nl=I.ly.length,n0=mul(I.n,-1),sd=Math.max(Math.abs(n0[0]),Math.abs(n0[1]))>=0.99?1:outSide(w,I,lv);
  if(sd>0){const f=I.d[nl];q.push(C.pt(I,E[0].lay[nl-1][1],f),C.pt(I,E[1].lay[nl-1][1],f))}else{const f=I.d[0];q.push(C.pt(I,E[0].lay[0][0],f),C.pt(I,E[1].lay[0][0],f))}}
 return q}
// Gesamtkette x/y nur, wenn das Gebäude mindestens eine achsparallele Fassade hat; bei einem ganz gedrehten Haus sagen
// waagrechte/senkrechte Gesamtmasse nichts aus (Christian 22.12.2026: «20.60 / 14.66»)
function achsFassade(lv){return C.M.walls.some(w=>{if(w.lv!==lv||w.arc||!aussen(w))return false;const I=C.infC.get(w.id);return I&&Math.max(Math.abs(I.n[0]),Math.abs(I.n[1]))>=0.99})}
function gesamt(lv,e,SL){let s='';const dd=C.pm(C.massAbst().linie),Q=facadePts(lv),done=[];if(!Q.length||!achsFassade(lv))return{s,done};
 const X=[0,1].map(a=>[Math.min(...Q.map(q=>q[a])),Math.max(...Q.map(q=>q[a]))]);
 for(const ax of [0,1]){const sides=SIDES.filter(S=>S.ax===ax),cs=sides.map(S=>coreSide(lv,S)),lo=X[ax][0],hi=X[ax][1];
  if(cs.some(c=>c.k&&c.lo<=lo+0.10&&c.hi>=hi-0.10))continue;// mod:ug6 fast gleiches Gesamtmass schon da (bis 10 cm): kein zweites, widersprüchliches// rechtwinklige Gesamtkette gibt es schon
  // Seite, an der die äussersten Punkte liegen
  let best=null;for(let i=0;i<2;i++){const S=sides[i];
   const posS=S.n[1-ax]>0?(ax===0?e[3]:e[2]):(ax===0?e[1]:e[0]);
   const pick=v=>{let b=null,bd=1e9;for(const p of Q){if(Math.abs(p[ax]-v)>0.003)continue;const d=Math.abs(posS-p[1-ax]);if(d<bd){bd=d;b=p}}return[b,bd]};
   const [pa,da]=pick(lo),[pb,db]=pick(hi);if(!pa||!pb)continue;const sc=da+db+(cs[i].k?0:1);/* lieber dort, wo schon Ketten stehen */if(!best||sc<best.sc)best={S,i,posS,pa,pb,sc}}
  if(!best)continue;const S=best.S,u=ax===0?[1,0]:[0,1],base=S.n[1-ax]*best.posS;
  let sl=-1e9;for(const p of SL)if(dot(p,u)>=lo-0.5&&dot(p,u)<=hi+0.5)sl=Math.max(sl,dot(p,S.n)-base);
  const ak='g:'+S.k,von=(C.M.kettenLage||{})[lv+'|'+ak],off=von!=null?C.pm(von):Math.max(C.kettenLage(lv,ak,cs[best.i].k),sl>0?sl+dd:0);
  const Pq=v=>{const q=[0,0];q[ax]=v;q[1-ax]=best.posS;return add(q,mul(S.n,off))};
  s+=C.ketteSvg(ak,Pq(lo),Pq(hi),S.n,base,C.dimSeg(Pq(lo),Pq(hi),best.pa,best.pb,'#111',C.fmD(hi-lo),''),[best.pa,best.pb]);done.push({ax,side:S.k,off,len:hi-lo})}
 return{s,done}}

H.autoDimsX=H.autoDimsX||[];
H.autoDimsX.push((lv,e)=>{if(!e)return'';const A=slanted(lv,e);let s=A.s;const B=gesamt(lv,e,A.pts);s+=B.s;
 LAST={lv,schraeg:A.info,gesamt:B.done};return s?`<g data-m3="auto" pointer-events="none">${s}</g>`:''});
{const st=document.createElement('style');st.textContent='#svg g[data-m3] text{pointer-events:auto}';document.head.appendChild(st)}

/* ================= Terrassenstempel weicht den Ketten aus ================= */
// c gewünschte Mitte, t Terrasse (deckR), w/h halbe Grösse des Stempels in px → nächste freie Stelle auf dem Belag
const treffen=(p,q,b)=>{// Strecke p–q (px) schneidet Rechteck b [x0,y0,x1,y1]
 let t0=0,t1=1;const d=[q[0]-p[0],q[1]-p[1]];for(const i of [0,1]){const lo=b[i]-p[i],hi=b[i+2]-p[i];if(Math.abs(d[i])<1e-9){if(lo>0||hi<0)return false;continue}
  const a=lo/d[i],c=hi/d[i];t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c));if(t0>t1)return false}return true};
// Rückgabe null: kein Platz ohne Überdeckung
function frei(lv,t,c,w,h,bis=2){if(!t.deckR||!t.deckR.length)return c;try{C.autoDims(lv)}catch(e){return c}const KL=C.autoDims.L||[],L=KL.map(k=>[C.W2S(k.A),C.W2S(k.B)]);
 // zwischen Fassade und Kette stehen Fensterkoten und Hilfslinien
 const davor=q=>KL.some(k=>{const u=[-k.n[1],k.n[0]],a=dot(k.A,u),b=dot(k.B,u),s=dot(q,u),v=dot(q,k.n);return s>Math.min(a,b)&&s<Math.max(a,b)&&v>k.base&&v<dot(k.A,k.n)});let stufe=0;if(!L.length)return c;
 // letzte Stufe (schmale Terrasse): wenigstens nie auf einer Masszahl
 const fz=Math.max(7,C.T(2.2)),Z=KL.flatMap(k=>k.z||[]).map(z=>{const g=Math.max(z[2]*fz*.32,fz*1.6);return[z[0]-g,z[1]-fz*1.7,z[0]+g,z[1]+fz*1.7]}),V=C.werk50?C.werk50.vorFenster(lv):[];// V: Koten und fertiges Licht vor den Fenstern (1:50)
 const rand=C.T(3.4),A=C.huelle&&C.huelle.ana(),auf=q=>{if(!A)return true;const k=A.at(q);return k>=0&&!!t.deck[k]};
 const passt=q=>{const s=C.W2S(q),b=[s[0]-w-rand,s[1]-h-rand,s[0]+w+rand,s[1]+h+rand];if(stufe<2&&L.some(l=>treffen(l[0],l[1],b))||(stufe<2?[...Z,...V]:Z).some(z=>z[0]<s[0]+w&&z[2]>s[0]-w&&z[1]<s[1]+h&&z[3]>s[1]-h))return false;
  for(const x of [-1,0,1])for(const y of [-1,0,1]){const e=C.S2W(s[0]+x*w,s[1]+y*h);if(!auf(e)||(!stufe&&davor(e)))return false}
  if(t.arrowLine){const [a,e]=t.arrowLine.map(C.W2S);if(treffen(a,e,b))return false}return true};
 for(stufe=0;stufe<=bis;stufe++){if(passt(c))return c;let best=null,bd=1e9;for(const r of t.deckR)for(let x=r[0]+.1;x<r[2];x+=.2)for(let y=r[1]+.1;y<r[3];y+=.08){const d=len(sub([x,y],c));if(d<bd&&passt([x,y])){bd=d;best=[x,y]}}
  if(best)return best}
 return null}

/* ================= Einzelne Kette ziehen ================= */
let ZIEH=null;
const imPlan=()=>C.viewMode==='plan'&&!C.inVP;
H.down.push((e,p)=>{const g=e.button===0&&C.tool==='sel'&&imPlan()&&e.target&&e.target.closest&&e.target.closest('[data-akhit]');if(!g)return false;
 const K=(C.autoDims.L||[]).find(k=>k.key===g.dataset.akhit);if(!K)return false;ZIEH={K,p0:p,key:C.M.cur+'|'+K.key,alt:(C.M.kettenLage||{})[C.M.cur+'|'+K.key],mv:false};return true});
const setz=(key,v)=>{const o=Object.assign({},C.M.kettenLage);if(v==null)delete o[key];else o[key]=v;if(Object.keys(o).length)C.M.kettenLage=o;else delete C.M.kettenLage};
H.move.unshift((e,p)=>{if(!ZIEH)return false;if(!(e.buttons&1)){setz(ZIEH.key,ZIEH.alt);ZIEH=null;C.renderPlan();return false}
 const {K}=ZIEH;if(!ZIEH.mv&&Math.abs(dot(sub(p,ZIEH.p0),K.n))*C.pv.s<4)return true;ZIEH.mv=true;
 const mm=Math.max(4,Math.round((dot(K.A,K.n)-K.base+dot(sub(p,ZIEH.p0),K.n))/C.pm(1)*2)/2);
 setz(ZIEH.key,null);C.autoDims(C.M.cur);const N=(C.autoDims.L||[]).find(k=>k.key===K.key),nm=N?(dot(N.A,N.n)-N.base)/C.pm(1):null;// rastet an der Lage des Bürostandards
 ZIEH.fest=!(nm!=null&&Math.abs(nm-mm)<1.5);if(ZIEH.fest)setz(ZIEH.key,mm);C.renderPlan();return true});
H.up.unshift(()=>{if(!ZIEH)return false;const z=ZIEH;ZIEH=null;if(z.mv){C.commit();C.say(z.fest?'Masskette verschoben, sie bleibt dort. Zurück an die normale Lage ziehen: sie rastet wieder ein.':'Masskette wieder an der normalen Lage.')}return true});

/* ================= Bürostandard: Abstände in den Einstellungen ================= */
function abstSet(o){let b={};try{b=JSON.parse(localStorage.getItem('bzcad-buero'))||{}}catch(e){}
 for(const k of ['massWand','massLinie'])if(k in o){const v=parseFloat(String(o[k]).replace(',','.'));if(isFinite(v)&&v>0)b[k]=v;else delete b[k]}
 try{localStorage.setItem('bzcad-buero',JSON.stringify(b))}catch(e){}C.renderPlan();return C.massAbst()}
{const orig=C.einstellungen;if(orig)C.einstellungen=function(...a){const r=orig.apply(this,a);try{const d=document.querySelector('#einstDlg'),t=d&&d.querySelector('table');if(t&&!d.querySelector('[data-mabst]')){const A=C.massAbst(),ro=C.rolle==='zeichner'?'disabled title="Rolle Zeichner: nur lesen"':'';
  const f=(k,v,min,max)=>`<input data-mabst="${k}" type="number" min="${min}" max="${max}" step="0.5" value="${v}" style="width:70px" ${ro}> mm auf dem Papier`;
  t.insertAdjacentHTML('beforeend',`<tr><th>Masslinie zur Wand</th><td>${f('massWand',A.wand,5,60)}</td></tr><tr><th>Zwischen den Masslinien</th><td>${f('massLinie',A.linie,5,30)}</td></tr>`);
  for(const i of t.querySelectorAll('[data-mabst]'))i.addEventListener('change',()=>{const v=abstSet({[i.dataset.mabst]:i.value});i.value=i.dataset.mabst==='massWand'?v.wand:v.linie;C.say('Abstand der Masslinien: Wand '+v.wand+' mm, zwischen den Linien '+v.linie+' mm. Bürostandard, gilt für alle Projekte.')})}}catch(e){console.warn(e)}return r}}

C.masse3={obstacles,protrude,frei,abstSet,slantGroups,get last(){return LAST}};
