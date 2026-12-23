// mod:balkon – Brüstung einer Loggia nach aussen schieben (Christian 23.12.2026: «die Brüstung kann schon nach aussen geschoben werden,
// dann wird es irgendwann zu einem Balkon. Die Verbindung zur Decke statisch muss dann einfach funktionieren und seitlich muss der
// Anschluss auch zu sein. Sowie soll die Brüstung, wenn ich sie schiebe an der Hausecke gefangen werden und dort genau platziert werden können.»)
// – Die offene Kante der Loggia (keine Wand) bekommt im Grundriss eine Trefferlinie. Ziehen verschiebt die Kante senkrecht: der Raum wird
//   grösser oder kleiner, Boden und Decke darüber gehen mit (mod/huelle), die Brüstung steht am neuen Rand und seitlich geschlossen (mod/tuer5).
// – Fang: Ecken und Fassadenfluchten des Hauses (Geschoss darunter und eigenes Geschoss), sonst auf 5 cm.
// – Kragt die Loggia aus (Balkon): Meldung, dass Kragplatte und Anschluss vom Bauingenieur nachzuweisen sind. Das CAD rechnet keine Statik.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const r4=v=>Math.round(v*1e4)/1e4,f2=v=>(+v).toFixed(2),esc=s=>C.esc(String(s??''));
const AUSSEN=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;
const near=(q,w)=>{const J=C.infC.get(w.id);if(!J)return 9;const al=Math.max(0,Math.min(J.L,dot(sub(q,J.a),J.u)));return len(sub(q,C.pt(J,al,0)))-J.T/2};
const cen=P=>P.reduce((s,q)=>add(s,mul(q,1/P.length)),[0,0]);
// offene Kanten (ganz ohne Wand) eines Aussenraums
function kanten(r){const P=r.poly,out=[];if(!P||P.length<3)return out;const c=cen(P);
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=len(sub(b,a));if(L<.5)continue;const u=mul(sub(b,a),1/L);let f=0;const N=8;
  for(let k=0;k<N;k++){const q=add(a,mul(u,(k+.5)*L/N));if(!C.M.walls.some(w=>w.lv===r.lv&&!w.ab&&near(q,w)<.08))f++}
  if(f<N-1)continue;let n=[u[1],-u[0]];if(dot(sub(c,a),n)>0)n=mul(n,-1);out.push({i,a,b,u,n,L})}return out}
const loggien=lv=>C.M.rooms.filter(r=>r.lv===lv&&AUSSEN.test(r.name||'')&&r.poly&&r.poly.length>2&&C.lvOf(lv)&&(C.lvOf(lv).z||0)>=1);
// Fangpunkte: Ecken der Wände (Aussenseiten) im Geschoss und darunter
function fang(lv){const li=C.M.levels.findIndex(l=>l.id===lv),ids=[lv,(C.M.levels[li-1]||{}).id].filter(Boolean),pts=[];
 for(const w of C.M.walls){if(!ids.includes(w.lv)||w.ab)continue;const I=C.infC.get(w.id);if(!I)continue;for(const s of [0,I.L])for(const o of [I.T/2,-I.T/2])pts.push(C.pt(I,s,o))}return pts}

// Auskragung: wie weit die Kante vor der Aussenseite der Fassade im Geschoss darunter liegt
function ausk(r,i){const P=r.poly,a=P[i],b=P[(i+1)%P.length],L=len(sub(b,a));if(L<.1)return 0;const u=mul(sub(b,a),1/L),c=cen(P);let n=[u[1],-u[0]];if(dot(sub(c,a),n)>0)n=mul(n,-1);
 const li=C.M.levels.findIndex(l=>l.id===r.lv),lo=(C.M.levels[li-1]||{}).id;if(!lo)return 0;let fo=-1e9;
 for(const w of C.M.walls){if(w.lv!==lo||w.ab)continue;const I=C.infC.get(w.id);if(!I)continue;for(const s of [0,I.L])for(const o of [I.T/2,-I.T/2]){const q=C.pt(I,s,o),sl=dot(sub(q,a),u);if(sl<-.5||sl>L+.5)continue;fo=Math.max(fo,dot(sub(q,a),n))}}
 return fo<-1e8?0:Math.max(0,-fo)}
let DR=null;
H.planDraw.push(lv=>{if(C.viewMode!=='plan'||C.blatt||C.PRINTING||C.tool!=='sel')return'';let o='';
 try{for(const r of loggien(lv))for(const e of kanten(r)){const a=C.W2S(e.a),b=C.W2S(e.b),m=C.W2S(add(mul(add(e.a,e.b),.5),mul(e.n,.35))),sel=C.sel===r.id||DR&&DR.r===r;
  o+=`<line data-balk="${esc(r.id)}|${e.i}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="transparent" stroke-width="12" pointer-events="stroke" style="cursor:move"><title>Brüstung der ${esc(r.name)} nach aussen oder innen ziehen (fängt an Hausecken)</title></line>`;
  if(sel)o+=`<g data-balk="${esc(r.id)}|${e.i}" style="cursor:move"><circle cx="${m[0].toFixed(1)}" cy="${m[1].toFixed(1)}" r="7" fill="#fff" stroke="#0a84ff" stroke-width="1.5"/><path d="M${(m[0]-4).toFixed(1)} ${m[1].toFixed(1)}h8M${m[0].toFixed(1)} ${(m[1]-4).toFixed(1)}v8" stroke="#0a84ff" stroke-width="1.2"/></g>`}
  if(DR&&DR.txt){const m=C.W2S(DR.mp);o+=`<text x="${(m[0]+10).toFixed(1)}" y="${(m[1]-10).toFixed(1)}" font-size="12" fill="#0a84ff" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(DR.txt)}</text>`}}catch(e){console.warn('balkon',e)}return o});
H.down.unshift((e,p)=>{const t=e.target&&e.target.closest&&e.target.closest('[data-balk]');if(!t||e.button!==0)return false;const [rid,ii]=t.getAttribute('data-balk').split('|');const r=C.M.rooms.find(q=>q.id===rid);if(!r)return false;
 const ed=kanten(r).find(x=>x.i===+ii);if(!ed)return false;DR={r,ed,P0:r.poly.map(q=>q.slice()),p0:p,d:0,moved:false,x0:e.clientX,y0:e.clientY,F:fang(r.lv),mp:p};return true});
H.move.push((e,p)=>{if(!DR)return false;if(!DR.moved&&Math.hypot(e.clientX-DR.x0,e.clientY-DR.y0)<4)return true;DR.moved=true;
 const ed=DR.ed,ppm=len(sub(C.W2S([1,0]),C.W2S([0,0])))||50,tol=12/ppm;let d=dot(sub(p,DR.p0),ed.n),hit=null;
 // Fang an Hausecken/Fassadenfluchten: Kante geht durch die Ecke
 let bd=tol;for(const q of DR.F){const c=dot(sub(q,ed.a),ed.n);if(Math.abs(c-d)<bd){bd=Math.abs(c-d);hit=c}}
 d=hit!=null?hit:Math.round(d/.05)*.05;const tief=Math.min(...DR.P0.map(q=>dot(sub(q,ed.a),ed.n)));if(d<tief+.6)d=tief+.6;/* Loggia bleibt mindestens 60 cm tief */
 const i=ed.i,j=(i+1)%DR.P0.length;r_setze(DR.r,DR.P0,i,j,mul(ed.n,d));DR.d=d;DR.mp=add(p,[0,0]);
 const au=ausk(DR.r,i);DR.txt=(d>=0?'+':'')+f2(d)+' m'+(hit!=null?' · an Hausecke':'')+(au>.005?` · kragt ${f2(au)} m aus (Balkon)`:hit!=null&&Math.abs(au)<.005?' · bündig':'');
 C.invalidate&&C.invalidate();C.renderPlan&&C.renderPlan();return true});
function r_setze(r,P0,i,j,v){r.poly=P0.map(q=>q.slice());r.poly[i]=add(P0[i],v).map(r4);r.poly[j]=add(P0[j],v).map(r4)}
H.up.push(()=>{if(!DR)return false;const d=DR;DR=null;if(!d.moved){C.sel=d.r.id;C.renderProps&&C.renderProps();C.renderPlan&&C.renderPlan();return true}
 const a=r4(ausk(d.r,d.ed.i));if(a>.005)d.r.ausk=a;else delete d.r.ausk;C.commit();
 C.say(a>.005?`«${d.r.name}» kragt ${f2(a)} m über die Fassade aus (Balkon): Boden, Decke und Brüstung gehen mit, seitlich geschlossen. Kragplatte und Anschluss sind vom Bauingenieur zu bemessen.`:`«${d.r.name}» ${d.d>=0?'+':''}${f2(d.d)} m: Brüstung am neuen Rand, seitlich geschlossen.`);return true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&DR){DR.r.poly=DR.P0;DR=null;C.renderPlan&&C.renderPlan()}});
// Statik: auskragende Loggia (Balkon) – nur Hinweis, kein Nachweis
H.checks.push(()=>{const o=[];try{for(const r of C.M.rooms){const a=+r.ausk||0;if(a<=.005||!AUSSEN.test(r.name||''))continue;const lv=C.lvOf(r.lv);
  o.push(['w',`${lv?lv.name:''}: ${r.name} kragt ${f2(a)} m über die Fassade aus (Balkon). Kragplatte mit thermisch getrenntem Anschluss an die Decke: Bemessung und Nachweis durch den Bauingenieur (SIA 260/262), das CAD rechnet keine Statik.`,r.id])}}catch(e){console.warn('balkon Prüfung',e)}return o});
C.balkon={kanten,fang};
