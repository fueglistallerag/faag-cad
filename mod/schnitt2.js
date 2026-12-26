// Schnitt und Fassade wie im Werkplan – mod:schnitt2 (Christian 20.12.2026, Bilder schnittlinie, schnitt-decke1/2, schnitt-alles, schnitt-tiefe)
//  1. Verdeckung: nach dem ersten Bauteil hinter der Schnittebene ist Schluss – was ganz verdeckt ist, wird nicht gezeichnet
//     (Schnitt und Fassade). Teilweise Verdecktes deckt der Kern mit weissen Flächen ab (vorne zuletzt).
//  2. Sichttiefe: Standard 1.00 m hinter der Schnittebene (die nächste Wand verdeckt den Rest von selbst). Im Grundriss als
//     Tiefenrahmen an der gewählten Schnittlinie, Griff ziehen oder die Zahl antippen und eintippen.
//  3. Schnittlinie im Grundriss: anklicken = Griffe; Enden frei ziehen (auch weit über das Gebäude hinaus); Griff in der Mitte
//     ziehen = Knick (abgesetzter Schnitt), Rechtsklick auf die Linie setzt einen Knick, Rechtsklick auf den Knickgriff
//     nimmt ihn weg; Klick aufs Dreieck dreht die Blickrichtung.
//  4. Decke im Schnitt durchgehend: gleiches Material ohne Fugen (ein Umriss je Material), Wände laufen unter der Decke an.
//  5. Im Schnitt anwählbar: Decke, Bodenplatte, Dach (geschnitten), Unterzug – Eigenschaften rechts.
//  6. Doppelte Decke: abgesenkte Terrasse über einem Raum, der kein Rechteck ist (die normale Decke wurde nicht ausgespart),
//     und Kragplatte (mod/gelaender.js) auf der Höhe des Bodenaufbaus – beides korrigiert.
//  7. Wand über Wand: Prüfmeldung «Wand steht nicht auf Wand darunter (Versatz x cm)» mit Schnellkorrektur «Bündig setzen»,
//     im Schnitt Griff «bündig» an der gewählten Wand. (Fang beim Zeichnen im OG: mod/masse2.js, «Aussen bündig».)
const C=window.CAD,H=C.HOOKS,VX=C.VX;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const DK=lv=>(lv&&+lv.db)||.28,BPD=()=>(C.M.bp&&+C.M.bp.d)||.25;
const TIEF0=1;// Sichttiefe Standard (m)
const GR='#1a9a3a',OR='#e8590c',BL='#0a84ff';
const f2=v=>(Math.round(v*100)/100).toFixed(2);
const r3=v=>Math.round(v*1000)/1000;

/* ================= Schnittgeometrie ================= */
// Schnitt S={id,a,b,k?:[{t,d}],t?}: Grundlinie a→b, Knicke k (ab Lage t entlang der Linie liegt die Schnittebene um d in Blickrichtung versetzt), t = Sichttiefe
function base(S){const d=sub(S.b,S.a),L=len(d)||1,u=[d[0]/L,d[1]/L];return{u,v:[-u[1],u[0]],L}}
const ks=S=>(S.k||[]).filter(k=>isFinite(k.t)&&isFinite(k.d)).sort((a,b)=>a.t-b.t);
function segs(S){const {L}=base(S),K=ks(S),o=[];let t0=0,d=0;for(const k of K){const t=Math.min(Math.max(k.t,0),L);if(t>t0+1e-6)o.push([t0,t,d]);t0=Math.max(t0,t);d=k.d}o.push([t0,Math.max(t0,L),d]);return o}
const P=(S,t,d)=>{const {u,v}=base(S);return add(add(S.a,mul(u,t)),mul(v,d))};
const dLast=S=>{const s=segs(S);return s[s.length-1][2]};
const tiefOf=S=>S&&+S.t>0?+S.t:TIEF0;
const secs=()=>{C.secGet();return C.M.secs||[]};
const secById=id=>secs().find(s=>s.id===id);
// Blickrichtung drehen, Knicke bleiben an ihrem Ort
function flip(S){const {L}=base(S),sg=segs(S),dl=dLast(S),A=P(S,L,dl),B=P(S,0,dl);
 const K=[];for(let i=sg.length-1;i>=0;i--){const [t0,t1,d]=sg[i];if(i<sg.length-1)K.push({t:r3(L-t1),d:r3(dl-d)})}
 S.a=A;S.b=B;if(K.length)S.k=K;else delete S.k}

// Haken im Kern (elevSetup): abgesetzter Schnitt und Sichttiefe
(H.secSetup=H.secSetup||[]).push((E,S)=>{E.sid=S.id;E.tief=tiefOf(S);const K=ks(S);if(!K.length)return;const O=E.O,u=E.u,v=E.v;
 const off=t=>{let d=0;for(const k of K){if(t>=k.t)d=k.d;else break}return d};
 E.knicke=K.map(k=>k.t);E.Dp=q=>{const x=q[0]-O[0],y=q[1]-O[1];return x*v[0]+y*v[1]-off(x*u[0]+y*u[1])};// für Trefferflächen anderer Erweiterungen
 const sg=segs(S);E.teile=sg.map(([t0,t1,d],i)=>Object.assign({},E,{O:add(O,mul(v,d)),teile:null,Dp:null,knicke:null,u0:i?t0:-1e9,u1:i<sg.length-1?t1:1e9}))});
// Haken im Kern (elevData): jeder Abschnitt wird als gerader Schnitt gerechnet und auf seinen Bereich zugeschnitten
function clipU(poly,a,b){const half=(pts,f)=>{const o=[];for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],fp=f(p),fq=f(q);if(fp>=0)o.push(p);if((fp>=0)!==(fq>=0)){const t=fp/(fp-fq);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o};
 let r=half(poly,p=>p[0]-a);if(r.length)r=half(r,p=>b-p[0]);return r.length>=3?r:null}
function clipEl(x,a,b,mitte){if(mitte){const m=(x.u0+x.u1)/2;return m>=a&&m<b?x:null}
 const y=Object.assign({},x);if(x.pts||x.poly){const k=x.pts?'pts':'poly',q=clipU(x[k],a,b);if(!q)return null;y[k]=q;const us=q.map(p=>p[0]),zs=q.map(p=>p[1]);y.u0=Math.min(...us);y.u1=Math.max(...us);if(k==='poly'){y.z0=Math.min(...zs);y.z1=Math.max(...zs)}return y}
 if(x.u0===undefined)return x;y.u0=Math.max(a,x.u0);y.u1=Math.min(b,x.u1);return y.u1-y.u0>1e-4?y:null}
H.elevTeile=(E,run)=>{const items=[],cuts=[];let zTop=-1e9,RG=null,s2={tief:0,verdeckt:0};
 for(const T of E.teile){const D=run(T),a=T.u0,b=T.u1;zTop=Math.max(zTop,D.zTop);RG=RG||D.RG;if(D.s2){s2.tief+=D.s2.tief;s2.verdeckt+=D.s2.verdeckt}
  for(const c of D.cuts){const k=clipEl(c,a,b,false);if(k)cuts.push(k)}
  for(const i of D.items){const k=clipEl(i,a,b,i.t==='w'||i.t==='d'||i.t==='k');if(k)items.push(k)}}
 return{E,items,cuts,zTop,RG,s2}};

/* ================= Schnittkennzeichnung im Grundriss ================= */
VX.secMark=S=>{const {u,v,L}=base(S),T=C.T,pm=C.pm,sg=segs(S),A=P(S,0,0),dl=dLast(S),B=P(S,L,dl);
 const Ln=(p,q,w,x='')=>{const a=C.W2S(p),b=C.W2S(q);return`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke-width="${w}" ${x}/>`};
 const pts=[];sg.forEach(([t0,t1,d])=>{pts.push(P(S,t0,d),P(S,t1,d))});const PL=pts.map(q=>C.W2S(q).map(x=>x.toFixed(1)).join(',')).join(' ');
 let o=`<g data-sec="${C.esc(S.id)}" style="cursor:move" stroke="${C.legF()}" font-family="${C.FONT}"><polyline points="${PL}" fill="none" stroke="transparent" stroke-width="14"/>`;
 o+=`<polyline points="${PL}" fill="none" stroke-width="${C.lw(.18)}" stroke-dasharray="${T(6).toFixed(1)} ${T(1.5).toFixed(1)} ${T(.6).toFixed(1)} ${T(1.5).toFixed(1)}" opacity=".7"/>`;
 // Knick: kräftig wie die Enden (SIA 400)
 for(let i=1;i<sg.length;i++){const t=sg[i][0];o+=Ln(P(S,t-pm(3),sg[i-1][2]),P(S,t,sg[i-1][2]),C.lw(.35))+Ln(P(S,t,sg[i-1][2]),P(S,t,sg[i][2]),C.lw(.35))+Ln(P(S,t,sg[i][2]),P(S,t+pm(3),sg[i][2]),C.lw(.35))}
 const fs=Math.max(8,T(2.5));// Christian 25.12.2026 Probeausdruck: Schnittmarke «weniger fett» (Striche 0.35, Dreieck und Buchstabe kleiner, nicht fett)
 for(const [q,dir] of [[A,1],[B,-1]]){
  o+=Ln(q,add(q,mul(u,dir*pm(10))),C.lw(.35),'stroke-linecap="butt"');
  const m=add(q,mul(u,dir*pm(5))),t1=C.W2S(add(m,mul(u,-pm(1.5)))),t2=C.W2S(add(m,mul(u,pm(1.5)))),t3=C.W2S(add(m,mul(v,pm(3))));
  o+=Ln(m,add(m,mul(v,pm(2))),C.lw(.18));
  // Dreieck anklicken = Blickrichtung drehen (grössere unsichtbare Trefferfläche)
  const c=C.W2S(add(m,mul(v,pm(2))));o+=`<g data-s2flip="${C.esc(S.id)}" style="cursor:pointer"><title>Klick: Blickrichtung drehen</title><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.max(7,T(2.8)).toFixed(1)}" fill="transparent" stroke="none"/><polygon points="${t1} ${t2} ${t3}" fill="${C.legF()}" stroke="none"/></g>`;
  const tl=C.W2S(add(add(q,mul(u,-dir*pm(4))),mul(v,pm(2))));
  o+=`<text x="${tl[0]}" y="${tl[1]}" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" font-weight="400" fill="${C.legF()}" stroke="none">${C.esc(S.id)}</text>`}
 return o+'</g>'};

/* ================= Griffe und Tiefenrahmen (gewählte Schnittlinie) ================= */
let SEL=null,DR=null;
const grip=(q,k,id,shape,title)=>{const c=C.W2S(q),s=6;const t=title?`<title>${title}</title>`:'';
 if(shape==='d')return`<g data-s2g="${k}" data-s2sec="${C.esc(id)}" style="cursor:move">${t}<polygon points="${c[0]},${c[1]-s-2} ${c[0]+s+2},${c[1]} ${c[0]},${c[1]+s+2} ${c[0]-s-2},${c[1]}" fill="#fff" stroke="${GR}" stroke-width="1.6"/></g>`;
 return`<g data-s2g="${k}" data-s2sec="${C.esc(id)}" style="cursor:move">${t}<rect x="${(c[0]-s).toFixed(1)}" y="${(c[1]-s).toFixed(1)}" width="${2*s}" height="${2*s}" fill="#fff" stroke="${GR}" stroke-width="1.6"/></g>`};
H.planDraw.push(()=>{if(C.viewMode!=='plan')return'';const S=SEL&&secById(SEL);if(!S)return'';const {L}=base(S),sg=segs(S),T0=tiefOf(S);let o='<g data-s2="1">';
 // Tiefenrahmen
 for(const [t0,t1,d] of sg){const q=[P(S,t0,d),P(S,t1,d),P(S,t1,d+T0),P(S,t0,d+T0)].map(p=>C.W2S(p).map(x=>x.toFixed(1)).join(',')).join(' ');
  o+=`<polygon data-s2rahmen="1" points="${q}" fill="${GR}" fill-opacity=".06" stroke="${GR}" stroke-width="1" stroke-dasharray="6 4" pointer-events="none"/>`}
 let bi=0;sg.forEach((s,i)=>{if(s[1]-s[0]>sg[bi][1]-sg[bi][0])bi=i});const [b0,b1,bd]=sg[bi],tm=(b0+b1)/2;
 o+=grip(P(S,tm,bd+T0),'tf',S.id,'q','Ziehen: Sichttiefe');
 {const c=C.W2S(P(S,tm,bd+T0)),fs=12,txt='Sichttiefe '+f2(T0)+' m';const w=txt.length*fs*.56+10;
  o+=`<g data-s2g="tz" data-s2sec="${C.esc(S.id)}" style="cursor:text"><title>Antippen und eintippen</title><rect x="${(c[0]+10).toFixed(1)}" y="${(c[1]-fs-2).toFixed(1)}" width="${w.toFixed(1)}" height="${fs+8}" rx="3" fill="#fff" stroke="${GR}"/><text x="${(c[0]+15).toFixed(1)}" y="${(c[1]+1).toFixed(1)}" font-size="${fs}" font-family="${C.FONT}" fill="${GR}">${txt}</text></g>`}
 // Enden, Mitte (Knick setzen), Knicke
 o+=grip(P(S,0,0),'a',S.id,'q','Ende ziehen')+grip(P(S,L,dLast(S)),'b',S.id,'q','Ende ziehen');
 sg.forEach(([t0,t1,d],i)=>{if(t1-t0<.2)return;o+=grip(P(S,(t0+t1)/2,d),i?'kd:'+i:sg.length>1?'k0'/* mod:schiene4 erstes Teilstück parallel */:'m',S.id,'d',i||sg.length>1?'Ziehen: Teilstück parallel verschieben':'Ziehen: Knick setzen (abgesetzter Schnitt)')});
 for(let i=1;i<sg.length;i++){const t=sg[i][0];o+=grip(P(S,t,(sg[i-1][2]+sg[i][2])/2),'kt:'+i,S.id,'q','Knick entlang ziehen · Rechtsklick entfernt')}
 return o+'</g>'});

const snapG=x=>{const g=C.gs?C.gs():.05;return Math.round(x/g)*g};
/* Schnittlinie drehen (Christian 25.12.2026 «ja gerne so anpassen»): jeder Winkel; rastet nur eng (2°) auf waagrecht/senkrecht
   und parallel oder rechtwinklig zu den Wänden des Geschosses (schräge Wände wie in 911). Früher sprang sie bis 7° auf gerade zurück. */
const FANGW=2*Math.PI/180;
const ortho=(a,b)=>{const d=sub(b,a),L=len(d);if(L<1e-6)return b;const w=Math.atan2(d[1],d[0]);const R=[0];
 for(const x of C.M.walls)if(x.lv===C.M.cur&&x.a&&x.b){const v=sub(x.b,x.a);if(len(v)>.3)R.push(Math.atan2(v[1],v[0]))}
 let best=null,bd=FANGW;for(const r of R)for(let k=0;k<4;k++){const t=r+k*Math.PI/2;let dd=Math.abs(((w-t)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);if(dd<bd){bd=dd;best=t}}
 if(best==null)return b;const u=[Math.cos(best),Math.sin(best)],l=d[0]*u[0]+d[1]*u[1];return[a[0]+u[0]*l,a[1]+u[1]*l]};
const snapP=p=>[snapG(p[0]),snapG(p[1])];
function knickNeu(S,t,d){const K=ks(S);K.push({t:r3(t),d:r3(d)});S.k=K.sort((a,b)=>a.t-b.t)}
function tiefFrage(S){Promise.resolve(C.frage?C.frage('Sichttiefe Schnitt '+S.id+' in m (Standard 1.00, bis zur nächsten Wand):',{wert:f2(tiefOf(S)),ok:'Übernehmen'}):null).then(v=>{if(v==null)return;const x=parseFloat(String(v).replace(',','.'));if(!(x>0))return C.say('Keine gültige Zahl.');setTief(S,x)})}
function setTief(S,x){x=Math.max(.1,Math.min(100,x));if(Math.abs(x-TIEF0)<1e-6)delete S.t;else S.t=r3(x);C.commit();C.say('Schnitt '+S.id+': Sichttiefe '+f2(x)+' m. Was weiter hinten liegt, wird nicht gezeichnet.')}

H.down.unshift((e,p)=>{if(C.viewMode!=='plan'||C.tool!=='sel')return false;const t=e.target;if(!t||!t.closest)return false;
 const g=t.closest('[data-s2g]');
 if(g&&(e.button===0||e.button===2)){const S=secById(g.dataset.s2sec);if(!S)return false;const k=g.dataset.s2g;e.preventDefault();
  if(e.button===2){if(k.startsWith('kt:')){const i=+k.slice(3),sg=segs(S),t0=sg[i][0];S.k=ks(S).filter(q=>Math.abs(q.t-t0)>1e-6);if(!S.k.length)delete S.k;C.commit();C.say('Knick entfernt.')}return true}
  if(k==='tz'){window.addEventListener('pointerup',()=>setTimeout(()=>tiefFrage(S),20),{once:true});return true}
  try{C.svg.setPointerCapture(e.pointerId)}catch(_){}
  DR={S,k,p0:p,a0:[...S.a],b0:[...S.b],k0:JSON.parse(JSON.stringify(S.k||null)),moved:false,x0:e.clientX,y0:e.clientY};return true}
 const fl=t.closest('[data-s2flip]');if(fl&&e.button===0){const S=secById(fl.dataset.s2flip);if(!S)return false;flip(S);SEL=S.id;C.commit();C.say('Schnitt '+S.id+': Blickrichtung gedreht.');return true}
 const sl=t.closest('#svg [data-sec]');
 if(sl){const S=secById(sl.dataset.sec);if(!S)return false;
  if(e.button===2){const {u,v}=base(S),tt=dot(sub(p,S.a),u),sg=segs(S),s=sg.find(q=>tt>=q[0]&&tt<=q[1])||sg[0];if(tt>s[0]+.1&&tt<s[1]-.1){knickNeu(S,tt,s[2]);SEL=S.id;C.commit();C.say('Knick gesetzt: den Abschnitt rechts davon am Rautengriff quer ziehen.')}return true}
  if(e.button===0){ABS={id:S.id,p,x:e.clientX,y:e.clientY};// mod:schiene4 Klick ohne Ziehen → «Absatz einfügen»
   if(SEL!==S.id){SEL=S.id;C.say('Schnitt '+S.id+': Linie ziehen = verschieben, Enden und Rautengriff ziehen, Dreieck = Blickrichtung, Sichttiefe am grünen Rahmen.')}return false}}
 if(SEL&&e.button===0&&!t.closest('[data-s2]'))SEL=null;
 return false});
H.move.push((e,p)=>{if(!DR)return false;const d=DR,S=d.S;if(!d.moved&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<3)return true;d.moved=true;
 S.a=[...d.a0];S.b=[...d.b0];if(d.k0)S.k=JSON.parse(JSON.stringify(d.k0));else delete S.k;
 const {u,v,L}=base(S),rel=sub(p,S.a),tt=dot(rel,u),dd=dot(rel,v);
 if(d.k==='a'){let q=snapP(p);const B=P(S,L,dLast(S));q=ortho(B,q);if(len(sub(B,q))>.3){const dl=dLast(S);S.a=q;const bb=base({a:q,b:B});S.b=sub(B,mul(bb.v,dl))}}
 else if(d.k==='b'){let q=snapP(p);q=ortho(S.a,q);if(len(sub(q,S.a))>.3){const dl=dLast(S),bb=base({a:S.a,b:q});S.b=sub(q,mul(bb.v,dl))}}
 else if(d.k==='tf'){const sg=segs(S),s=sg.find(q=>tt>=q[0]&&tt<=q[1])||sg[0];S.t=r3(Math.max(.1,snapG(dd-s[2])));if(Math.abs(S.t-TIEF0)<1e-6)delete S.t}
 else if(d.k==='m'){const sg=segs(S),tm=(sg[0][0]+sg[0][1])/2,del=snapG(dd-sg[0][2]);if(Math.abs(del)>1e-6){const K=ks(S).map(q=>({t:q.t,d:r3(q.d+del)}));K.push({t:r3(tm),d:r3(sg[0][2]+del)});S.k=K.sort((a,b)=>a.t-b.t)}}
 else if(d.k==='k0'){const del=snapG(dd);if(Math.abs(del)>1e-6){S.a=add(S.a,mul(v,del));S.b=add(S.b,mul(v,del));S.k=ks(S).map(q=>({t:q.t,d:r3(q.d-del)}))}}// mod:schiene4 erstes Teilstück parallel, die übrigen bleiben
 else if(d.k.startsWith('kd:')){const i=+d.k.slice(3),sg=segs(S),t0=sg[i][0],nd=snapG(dd);S.k=ks(S).map(q=>Math.abs(q.t-t0)<1e-6?{t:q.t,d:r3(nd)}:q)}
 else if(d.k.startsWith('kt:')){const i=+d.k.slice(3),sg=segs(S),t0=sg[i][0],lo=sg[i-1][0]+.1,hi=sg[i][1]-.1,nt=Math.max(lo,Math.min(hi,snapG(tt)));S.k=ks(S).map(q=>Math.abs(q.t-t0)<1e-6?{t:r3(nt),d:q.d}:q)}
 C.renderPlan();return true});
H.up.push(()=>{if(!DR)return false;const d=DR;DR=null;if(d.moved){C.commit();const S=d.S;
  C.say(d.k==='tf'?'Sichttiefe '+f2(tiefOf(S))+' m.':d.k==='m'||d.k.startsWith('k')?'Abgesetzter Schnitt '+S.id+': '+(ks(S).length)+' Knick'+(ks(S).length>1?'e':'')+'. Rechtsklick auf den Knickgriff nimmt ihn weg.':'Schnitt '+S.id+' angepasst.')}
 else if(d.k==='m')C.say('Rautengriff quer ziehen: der Schnitt wird ab der Mitte versetzt (abgesetzter Schnitt).');else C.renderPlan();return true});
// Knöpfe oben im Schnitt: «Blickrichtung drehen» mit Knicken, «Längs / quer» ohne Knicke
document.querySelector('#etb').addEventListener('click',e=>{const a=e.target&&e.target.dataset&&e.target.dataset.e;if(a!=='flip'&&a!=='rot')return;const S=C.secGet();if(!S||!ks(S).length)return;
 if(a==='rot'){delete S.k;return}e.stopImmediatePropagation();flip(S);C.save();C.etbUI();C.fitElev();C.renderPlan()},true);

/* ================= mod:schiene4 Absatz einfügen (Christian 21.12.2026) ================= */
// «Schnittlinie auch mit Absatz möglich, normale gerade Linie zeichnen und dann auf Linie klicken, Absatz einfügen. Beide Linien
//  verschiebbar»: Klick auf die Linie (ohne Ziehen) zeigt an der Klickstelle «Absatz einfügen»; das Stück ab dort springt 50 cm in
//  Blickrichtung, die Verbindung ist rechtwinklig. Jedes Teilstück hat einen Rautengriff und lässt sich parallel verschieben.
let ABS=null;const ABSD=.5;
function absZu(){const b=document.getElementById('s2abs');if(b)b.remove()}
function absatz(S,tt){const sg=segs(S),s=sg.find(q=>tt>=q[0]&&tt<=q[1]);if(!s||tt<s[0]+.1||tt>s[1]-.1)return false;
 knickNeu(S,tt,s[2]+ABSD);SEL=S.id;C.commit();// versetzt bis zum nächsten Knick (dessen Lage bleibt)
 C.say('Schnitt '+S.id+': Absatz eingefügt. Beide Teilstücke am Rautengriff parallel verschieben, Rechtsklick auf den Knickgriff nimmt ihn weg.');return true}
document.addEventListener('pointerup',e=>{const a=ABS;ABS=null;if(!a||e.button!==0||Math.hypot(e.clientX-a.x,e.clientY-a.y)>4)return;const S=secById(a.id);if(!S)return;
 const {u}=base(S),tt=r3(snapG(dot(sub(a.p,S.a),u)));absZu();
 const b=document.createElement('div');b.id='s2abs';b.innerHTML='<button type="button" data-s2abs="1">Absatz einfügen</button>';
 Object.assign(b.style,{position:'fixed',left:(a.x+10)+'px',top:(a.y+10)+'px',zIndex:2100,background:'#fff',border:'1px solid #1a9a3a',borderRadius:'6px',padding:'3px',boxShadow:'0 2px 8px rgba(0,0,0,.18)'});
 b.firstChild.style.cssText='border:0;background:#e9f7ee;color:#11692a;font:600 12px system-ui,sans-serif;padding:4px 9px;border-radius:4px;cursor:pointer';
 b.firstChild.addEventListener('click',ev=>{ev.stopPropagation();absZu();const S2=secById(a.id);if(!S2)return;if(!absatz(S2,tt))C.say('Zu nahe am Ende oder an einem Knick – etwas weiter innen auf die Linie klicken.')});
 document.body.appendChild(b)});
document.addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('#s2abs'))absZu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')absZu()});

/* ================= Schnitt/Fassade nachbearbeiten (zuletzt) ================= */
H.elevPost.push(D=>{const E=D&&D.E;if(!E)return;
 if(E.cut){try{deckeDoppelt(D)}catch(err){console.warn('schnitt2 decke',err)}}
 try{verdeckung(D)}catch(err){console.warn('schnitt2 verdeckung',err)}
 // Rechteckige Polygone (Sturz, abgesenkte Decke) als Rechteck: sonst bekommen sie einen eigenen Rand und zwischen Sturz und Decke aus
 // demselben Beton steht eine Linie (Hinweis Grundlagen-Thread 25.12.2026, Ausdruck 911)
 for(const c of D.cuts){if(!c.poly||c.poly.length!==4||c.rg)continue;const P=c.poly,ach=P.every((q,i)=>{const r=P[(i+1)%4];return Math.abs(q[0]-r[0])<1e-6||Math.abs(q[1]-r[1])<1e-6});if(!ach)continue;
  const us=P.map(q=>q[0]),zs=P.map(q=>q[1]);c.u0=Math.min(...us);c.u1=Math.max(...us);c.z0=Math.min(...zs);c.z1=Math.max(...zs);if(c.u1-c.u0<1e-4||c.z1-c.z0<1e-4)continue;delete c.poly}
 for(const c of D.cuts)if(!c.poly&&!c.thin&&!['frame','glas','luft','holz'].includes(c.mat))c.us=1});

// 6. doppelte Decke
function deckeDoppelt(D){const M=C.M,FA=C.FA,cuts=D.cuts,E=D.E,U=q=>dot(sub(q,E.O),E.u),Dp=E.Dp||(q=>dot(sub(q,E.O),E.v));
 // Kragplatte (mod/gelaender.js) lag bis OK Fertigboden, 2 cm unter der Decke: gleiche Höhe wie die Decke
 for(let i=1;i<M.levels.length;i++){const lv=M.levels[i],dk=DK(M.levels[i-1]);
  for(const c of cuts)if(!c.poly&&c.mat==='beton'&&Math.abs(c.z1-lv.z)<1e-4&&Math.abs(c.z0-(lv.z-dk-.02))<1e-4){c.z0=lv.z-FA-dk;c.z1=lv.z-FA;c.s2='krag'}}
 // abgesenkte Terrasse: normale Decke darüber aussparen (auch über Räumen, die kein Rechteck sind)
 const A=C.huelle&&C.huelle.ana&&C.huelle.ana();if(!A||!A.terr)return;
 const ivc=p=>{const us=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U(add(a,mul(sub(b,a),t))))}}return us.length>=2?[Math.min(...us),Math.max(...us)]:null};
 for(const t of A.terr){const lo=t.lo;if(!lo||!t.deckR)continue;const top=lo.z+lo.h-FA-DK(lo);if(Math.abs(t.zd-(top+DK(lo)))<.005)continue;
  const ivs=C.huelle.deckIv?C.huelle.deckIv(t,U,Dp):t.deckR.map(r=>[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]]).filter(q=>{const ds=q.map(Dp);return Math.min(...ds)<0&&Math.max(...ds)>0}).map(ivc).filter(Boolean);if(!ivs.length)continue;
  for(let k=cuts.length-1;k>=0;k--){const c=cuts[k];if(c.poly||c.thin||c.mat!=='beton'||Math.abs(c.z0-top)>.005||Math.abs(c.z1-top-DK(lo))>.005)continue;
   let parts=[[c.u0,c.u1]];for(const [a,b] of ivs){const nx=[];for(const [p,q] of parts){if(b<=p+1e-3||a>=q-1e-3){nx.push([p,q]);continue}if(a>p)nx.push([p,a]);if(b<q)nx.push([b,q])}parts=nx}
   parts=parts.filter(([p,q])=>q-p>.005);if(parts.length===1&&Math.abs(parts[0][0]-c.u0)<1e-6&&Math.abs(parts[0][1]-c.u1)<1e-6)continue;
   cuts.splice(k,1,...parts.map(([p,q])=>Object.assign({},c,{u0:p,u1:q,s2:'terr'})))}}}

// 1./2. Verdeckung und Sichttiefe
const OPAK=new Set(['f','w','d','k']);
function bbOf(i){if(i.pts&&i.pts.length){const us=i.pts.map(q=>q[0]),zs=i.pts.map(q=>q[1]);return[Math.min(...us),Math.max(...us),Math.min(...zs),Math.max(...zs)]}
 if(i.u0===undefined||i.z0===undefined)return null;return[i.u0,i.u1,i.z0,i.z1]}
const rectPts=pts=>{if(!pts||pts.length!==4)return false;const us=new Set(pts.map(q=>r3(q[0]))),zs=new Set(pts.map(q=>r3(q[1])));return us.size===2&&zs.size===2};
function covered(b,occ){const e=2e-3,u0=b[0]+e,u1=b[1]-e,z0=b[2]+e,z1=b[3]-e;if(u1<=u0||z1<=z0)return false;
 const R=occ.filter(o=>o.u0<u1&&o.u1>u0&&o.z0<z1&&o.z1>z0);if(!R.length)return false;
 for(const o of R)if(o.u0<=u0&&o.u1>=u1&&o.z0<=z0&&o.z1>=z1)return true;
 if(R.length>300)return false;
 const us=[...new Set([u0,u1,...R.flatMap(o=>[o.u0,o.u1]).filter(x=>x>u0&&x<u1)])].sort((a,b)=>a-b),zs=[...new Set([z0,z1,...R.flatMap(o=>[o.z0,o.z1]).filter(x=>x>z0&&x<z1)])].sort((a,b)=>a-b);
 for(let a=0;a<us.length-1;a++){const cu=(us[a]+us[a+1])/2;for(let c=0;c<zs.length-1;c++){const cz=(zs[c]+zs[c+1])/2;if(!R.some(o=>cu>o.u0&&cu<o.u1&&cz>o.z0&&cz<o.z1))return false}}return true}
function verdeckung(D){const E=D.E,its=D.items;if(!its||!its.length)return;const T=E.cut&&E.tief>0?E.tief:Infinity;
 const occ=[];if(E.cut)for(const c of D.cuts){if(c.poly||c.u0===undefined)continue;occ.push({u0:c.u0,u1:c.u1,z0:c.z0,z1:c.z1,d:-Infinity})}
 const ord=its.map((it,k)=>[it,k]).filter(([it])=>isFinite(it.d)).sort((a,b)=>a[0].d-b[0].d),weg=new Set();let nT=0,nV=0;
 for(const [it,k] of ord){if(it.t==='s'&&it.cut)continue;
  if(it.d>T+1e-6){weg.add(k);nT++;continue}
  const b=bbOf(it);if(!b)continue;const near=occ.filter(o=>o.d<it.d-.01);
  if(covered(b,near)){weg.add(k);nV++;continue}
  if(OPAK.has(it.t)||(it.t==='p'&&it.fill!=='none'&&rectPts(it.pts)))occ.push({u0:b[0],u1:b[1],z0:b[2],z1:b[3],d:it.d})}
 for(let k=its.length-1;k>=0;k--)if(weg.has(k))its.splice(k,1);D.s2={tief:nT,verdeckt:nV}}

/* ================= Zeichnen im Schnitt ================= */
// 4. ein Umriss je Material (gleiches Material ohne Fuge) – direkt über den Schnittflächen, unter allen Beschriftungen
H.elevDraw.unshift(D=>{if(!D||!D.cuts)return'';const g=new Map();for(const c of D.cuts){if(!c.us)continue;if(!g.has(c.mat))g.set(c.mat,[]);g.get(c.mat).push(c)}
 let o='';for(const [mat,arr] of g){const d=umriss(arr);if(!d)continue;
  // Dicke Linie ganz innerhalb des Bauteils (Christian 25.12.2026: «kein Absatz beim Fenster nach aussen und in der Decke nach oben»): doppelt so breit, auf die Schnittfläche zugeschnitten → Aussenkante der Linie = Bauteilkante
  const fl=flaeche(arr),id='s2c'+hs2(mat+fl);o+=`<clipPath id="${id}"><path d="${fl}"/></clipPath><path data-s2um="${mat}" d="${d}" fill="none" stroke="#111" stroke-width="${(2*C.lw(VX.mlw(mat,C.scale>=100?.35:.13))).toFixed(3)}" clip-path="url(#${id})" pointer-events="none"/>`}
 // Knick des abgesetzten Schnitts: dünne Strichpunktlinie
 const E=D.E;if(E&&E.cut&&E.knicke&&E.knicke.length){let z0=1e9,z1=-1e9;for(const c of D.cuts){z0=Math.min(z0,c.z0);z1=Math.max(z1,c.z1)}if(z0<z1)for(const t of E.knicke)for(const [za,zb] of [[z0-.8,z0-.15],[z1+.15,z1+.8]]){/* Christian 25.12.2026 «?»: Knick nur oben und unten markieren, nie durch Bauteile */const a=C.W2S([t,za]),b=C.W2S([t,zb]);o+=`<line data-s2knick="1" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.13)}" stroke-dasharray="${C.T(6).toFixed(1)} ${C.T(1.5).toFixed(1)} ${C.T(.6).toFixed(1)} ${C.T(1.5).toFixed(1)}" pointer-events="none"/>`}}
 return o});
const hs2=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return (h>>>0).toString(36)};
// Schnittflächen eines Materials als Pfad (Rechtecke, nonzero = Vereinigung), für den Zuschnitt der dicken Linie
function flaeche(arr){const SN=x=>Math.round(x*500)/500;let d='';for(const c of arr){const p=C.W2S([SN(c.u0),SN(c.z0)]),q=C.W2S([SN(c.u1),SN(c.z1)]),x0=Math.min(p[0],q[0]),x1=Math.max(p[0],q[0]),y0=Math.min(p[1],q[1]),y1=Math.max(p[1],q[1]);d+=`M${x0.toFixed(1)} ${y0.toFixed(1)}H${x1.toFixed(1)}V${y1.toFixed(1)}H${x0.toFixed(1)}Z`}return d}
function umriss(arr){const SN=x=>Math.round(x*500)/500;// auf 2 mm
 const us=[...new Set(arr.flatMap(c=>[SN(c.u0),SN(c.u1)]))].sort((a,b)=>a-b),zs=[...new Set(arr.flatMap(c=>[SN(c.z0),SN(c.z1)]))].sort((a,b)=>a-b);
 const nu=us.length-1,nz=zs.length-1;if(nu<1||nz<1)return'';if(nu*nz>250000)return'';
 const iu=new Map(us.map((x,i)=>[x,i])),iz=new Map(zs.map((x,i)=>[x,i])),F=new Uint8Array(nu*nz);
 for(const c of arr){const a0=iu.get(SN(c.u0)),a1=iu.get(SN(c.u1)),b0=iz.get(SN(c.z0)),b1=iz.get(SN(c.z1));for(let a=a0;a<a1;a++)for(let b=b0;b<b1;b++)F[a*nz+b]=1}
 const G=(a,b)=>a>=0&&b>=0&&a<nu&&b<nz&&F[a*nz+b];let d='';
 const L=(u0,z0,u1,z1)=>{const p=C.W2S([u0,z0]),q=C.W2S([u1,z1]);d+=`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`};
 // senkrechte Kanten zusammenhängend
 for(let a=0;a<=nu;a++){let s=-1;for(let b=0;b<=nz;b++){const e=b<nz&&(!!G(a-1,b)!==!!G(a,b));if(e&&s<0)s=b;if(!e&&s>=0){L(us[a],zs[s],us[a],zs[b]);s=-1}}}
 for(let b=0;b<=nz;b++){let s=-1;for(let a=0;a<=nu;a++){const e=a<nu&&(!!G(a,b-1)!==!!G(a,b));if(e&&s<0)s=a;if(!e&&s>=0){L(us[s],zs[b],us[a],zs[b]);s=-1}}}
 return d}

/* ================= 5. Im Schnitt anwählen: Decke, Bodenplatte, Dach, Unterzug ================= */
C.XK.push({k:'s2decke',pre:'SDK:',name:'Decke'});
function slabHits(D){const M=C.M,FA=C.FA,E=D.E,o=[];if(!E||!E.cut)return o;const L0=M.levels[0],zBP=L0.z-(C.faOf?C.faOf(L0):FA);
 for(const c of D.cuts){if(c.mat!=='beton'||c.thin)continue;const h=c.poly?{pts:c.poly}:{u0:c.u0,u1:c.u1,z0:c.z0,z1:c.z1};
  if(c.rg)continue;
  if(Math.abs(c.z1-zBP)<.01&&c.z1-c.z0<=BPD()+.01||c.s50==='frost'){o.push(Object.assign(h,{id:'SDK:BP'}));continue}
  if(c.poly||c.z1-c.z0>.45)continue;
  const lv=M.levels.find(l=>{const top=l.z+l.h-FA-DK(l);return c.z0>=top-.6&&c.z1<=l.z+l.h+.01&&c.z1>top+.05});if(lv)o.push(Object.assign(h,{id:'SDK:'+lv.id}))}
 for(const c of D.cuts)if(c.rg&&c.poly)o.push({pts:c.poly,id:'DACH'});
 /* Bodenaufbau und Flachdachaufbau anklickbar (Christian 21.12.2026): Bodenschichten gehören zur Decke darunter (EG: Bodenplatte), Schichten über der obersten Decke zum Dach */
 const LT=M.levels[M.levels.length-1],zD=LT?LT.z+LT.h:1e9,flach=M.roof&&M.roof.typ==='flach';
 for(const c of D.cuts){if(c.poly||c.rg||c.bid/* Terrasse: mod:bearbeiten */||c.mat==='beton'||c.u1-c.u0<.3||c.z1-c.z0>.6)continue;const h={u0:c.u0,u1:c.u1,z0:c.z0,z1:c.z1};
  if(flach&&c.z0>=zD-FA-.011&&c.z1<=zD+1.2){o.push(Object.assign(h,{id:'DACH'}));continue}
  const i=M.levels.findIndex(l=>c.z1<=l.z+.011&&c.z0>=l.z-FA-.011);if(i<0)continue;o.push(Object.assign(h,{id:i===0?'SDK:BP':'SDK:'+M.levels[i-1].id}))}
 // Unterzüge (mod/bauteile.js)
 const U=q=>dot(sub(q,E.O),E.u),Dp=E.Dp||(q=>dot(sub(q,E.O),E.v));
 for(const z of M.unterzuege||[]){const lv=C.lvOf(z.lv);if(!lv||!z.a||!z.b)continue;const d=sub(z.b,z.a),l=len(d)||1,n=[-d[1]/l,d[0]/l],hb=(+z.bw||.25)/2;
  const Q=[add(z.a,mul(n,hb)),add(z.b,mul(n,hb)),add(z.b,mul(n,-hb)),add(z.a,mul(n,-hb))],ds=Q.map(Dp),z1=lv.z+lv.h-FA-DK(lv),z0=z1-(+z.h||.3);
  if(Math.min(...ds)<0&&Math.max(...ds)>0){const us=[];for(let i=0;i<4;i++){const a=Q[i],b=Q[(i+1)%4],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U(add(a,mul(sub(b,a),t))))}}if(us.length>=2)o.push({id:z.id,u0:Math.min(...us),u1:Math.max(...us),z0,z1})}
  else if(Math.max(...ds)>0&&Math.min(...ds)<=(E.tief||1e9)){const us=Q.map(U);o.push({id:z.id,u0:Math.min(...us),u1:Math.max(...us),z0,z1})}}
 return o}
const RC=(u0,u1,z0,z1)=>{const a=C.W2S([u0,z1]),b=C.W2S([u1,z0]);return`x="${Math.min(a[0],b[0]).toFixed(1)}" y="${Math.min(a[1],b[1]).toFixed(1)}" width="${Math.abs(b[0]-a[0]).toFixed(1)}" height="${Math.abs(b[1]-a[1]).toFixed(1)}"`};
const PTS=pts=>pts.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
const shape=(h,x)=>h.pts?`<polygon points="${PTS(h.pts)}" ${x}/>`:`<rect ${RC(h.u0,h.u1,h.z0,h.z1)} ${x}/>`;
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut||C.viewMode!=='schnitt')return'';let hs=[];try{hs=slabHits(D)}catch(err){console.warn(err);return''}
 const sel=C.sel,on=id=>id===sel||C.hl.has(id);let o=`<g data-hit="1" class="grip" data-bhit="1" data-s2hit="1">`+hs.map(h=>shape(h,`data-id="${C.esc(h.id)}" fill="transparent" stroke="none" style="cursor:pointer"`)).join('')+'</g>';
 const hi=hs.filter(h=>on(h.id));if(hi.length)o+=`<g pointer-events="none" data-s2sel="1">`+hi.map(h=>shape(h,`fill="${BL}" fill-opacity=".12" stroke="${BL}" stroke-width="2"`)).join('')+'</g>';
 o+=buendigGriff(D);return o});
H.props.push((el,id)=>{if(!id||typeof id!=='string'||!id.startsWith('SDK:'))return'';const M=C.M,k=id.slice(4);
 if(k==='BP'){if(C.viewMode!=='plan'&&M.cur!==M.levels[0].id)M.cur=M.levels[0].id;/* mod:tab5 */return`<p class="ttl">Bodenplatte</p><p class="sub">Stahlbeton ${Math.round(BPD()*100)} cm unter dem ganzen Gebäude, im Schnitt angewählt. Stärke und Dämmung unten:</p>`}
 const lv=C.lvOf(k);if(!lv)return'';if(C.viewMode!=='plan'&&M.cur!==lv.id)M.cur=lv.id;/* mod:tab5 im Grundriss angewählt: Geschoss bleibt */const top=lv.z+lv.h-C.FA-DK(lv);
 return`<p class="ttl">Decke über ${C.esc(lv.name)}</p><p class="sub">Stahlbeton ${Math.round(DK(lv)*100)} cm, ein Bauteil über das ganze Geschoss – die Wände darunter laufen an. UK ${C.kote?C.kote(top):f2(top)}, OK Rohdecke ${C.kote?C.kote(top+DK(lv)):f2(top+DK(lv))}.</p>`});

/* ================= 7. Wand über Wand ================= */
const hasD=w=>((C.WT[w.type]||{}).layers||[]).some(l=>l[0]==='daemm');
function aussen(I){const k=I.ly.findIndex(l=>l[0]==='daemm');if(k<0)return null;const sg=(I.d[k]+I.d[k+1])/2>0?1:-1,n=I.ly.length;return{sg,d:sg>0?Math.max(I.d[0],I.d[n]):Math.min(I.d[0],I.d[n])}}
// Versatz der Aussenkante gegenüber der Wand darunter (positiv = steht vor)
function versatzOf(w){const M=C.M,i=M.levels.findIndex(l=>l.id===w.lv);if(i<1)return null;const lo=M.levels[i-1],I=C.infC.get(w.id);if(!I)return null;const au=aussen(I);if(!au)return null;
 const nU=mul(I.n,au.sg);let best=null;
 for(const x of M.walls){if(x.lv!==lo.id||x.ab||!hasD(x))continue;const J=C.infC.get(x.id);if(!J)continue;const al=aussen(J);if(!al)continue;const nL=mul(J.n,al.sg);
  if(Math.abs(dot(I.u,J.u))<.999||dot(nU,nL)<.99)continue;
  const s0=dot(sub(C.pt(I,0,au.d),J.a),J.u),s1=dot(sub(C.pt(I,I.L,au.d),J.a),J.u),ov=Math.min(Math.max(s0,s1),J.L)-Math.max(Math.min(s0,s1),0);if(ov<.3)continue;
  const sm=(Math.max(Math.min(s0,s1),0)+Math.min(Math.max(s0,s1),J.L))/2,pU=C.pt(I,dot(sub(C.pt(J,sm,al.d),I.a),I.u),au.d),off=dot(sub(pU,C.pt(J,sm,al.d)),nL);
  if(Math.abs(off)<.3&&(!best||Math.abs(off)<Math.abs(best.off)))best={off,x,J,al,nL,sm}}
 return best}
function versaetze(){const out=[];try{C.joints()}catch(_){}for(const w of C.M.walls){if(w.ab||!hasD(w))continue;const r=versatzOf(w);if(r&&Math.abs(r.off)>.005)out.push({w,r})}return out}
const RX=/Wand steht nicht auf Wand darunter/;
H.checks.push(()=>versaetze().map(({w,r})=>{const lv=C.lvOf(w.lv);return['w',`${lv?lv.name:w.lv}, Wand ${w.id}: Wand steht nicht auf Wand darunter (Versatz ${Math.round(Math.abs(r.off)*100)} cm${r.off>0?', steht vor':', springt zurück'}). Die Dämmung läuft nicht durch.`,w.id,'Werkplan (Wand über Wand)']}));
function buendig(id){const w=C.M.walls.find(x=>x.id===id);if(!w)return null;C.joints();const r=versatzOf(w);if(!r||Math.abs(r.off)<=.005)return null;const I=C.infC.get(w.id);
 const disp=mul(r.nL,-r.off),x=dot(disp,I.n);C.refitRooms=true;const dr=C.wallDragStart(w,w.a);C.wallDragMove(dr,x);C.joints();
 return`Wand ${w.id} bündig auf die Wand darunter gesetzt (${Math.round(Math.abs(r.off)*100)} cm verschoben). Die Dämmung läuft durch.`}
const FIX=[RX,'Bündig setzen',c=>buendig(c[2])];
const fixAdd=()=>{if(C.hgFix&&!C.hgFix.includes(FIX))C.hgFix.push(FIX)};fixAdd();H.start.push(fixAdd);
// im Schnitt: Griff «bündig» an der gewählten Wand
function buendigGriff(D){const id=C.sel,w=id&&C.M.walls.find(x=>x.id===id);if(!w)return'';const r=versatzOf(w);if(!r||Math.abs(r.off)<=.005)return'';const E=D.E,U=q=>dot(sub(q,E.O),E.u),Dp=E.Dp||(q=>dot(sub(q,E.O),E.v));
 const J=r.J,f=s=>Dp(C.pt(J,s,r.al.d)),f0=f(0),f1=f(J.L);if(Math.abs(f1-f0)<1e-9)return'';const s=-f0/(f1-f0)*J.L;if(s<-.01||s>J.L+.01)return'';
 const u=U(C.pt(J,s,r.al.d)),lv=C.lvOf(w.lv),z=lv.z-C.FA,a=C.W2S([u,z-.6]),b=C.W2S([u,z+1.2]),c=C.W2S([u,z+.5]),cm=Math.round(Math.abs(r.off)*100);
 return`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${OR}" stroke-width="1.2" stroke-dasharray="5 3" pointer-events="none"/>`+
  `<g data-s2bu="${C.esc(w.id)}" style="cursor:pointer"><title>Klick: Wand bündig auf die Wand darunter setzen</title><rect x="${(c[0]-7).toFixed(1)}" y="${(c[1]-7).toFixed(1)}" width="14" height="14" fill="#fff" stroke="${OR}" stroke-width="2"/><text x="${(c[0]+11).toFixed(1)}" y="${(c[1]+4).toFixed(1)}" font-size="12" font-family="${C.FONT}" fill="${OR}" paint-order="stroke" stroke="#fff" stroke-width="3">bündig (${cm} cm)</text></g>`}
H.down.unshift(e=>{if(C.viewMode!=='schnitt'&&C.viewMode!=='ansicht')return false;const g=e.button===0&&e.target&&e.target.closest&&e.target.closest('[data-s2bu]');if(!g)return false;e.preventDefault();
 const m=buendig(g.dataset.s2bu);if(m){C.commit();C.say(m)}return true});

/* ================= Befehle ================= */
H.commands.push(s=>{const m=s.match(/^(?:sichttiefe|schnitttiefe|schnitt tiefe|tiefe)\s*([0-9]+(?:[.,][0-9]+)?)\s*(m|cm)?$/);if(m){let x=+m[1].replace(',','.');if(m[2]==='cm')x/=100;const S=C.secGet();if(!S)return'Kein Schnitt.';setTief(S,x);return'Schnitt '+S.id+': Sichttiefe '+f2(tiefOf(S))+' m.'}
 if(/^(knick weg|ohne knick|knicke entfernen)$/.test(s)){const S=C.secGet();delete S.k;C.commit();return'Schnitt '+S.id+' wieder gerade.'}
 if(/^(bündig|wand bündig|bündig setzen)$/.test(s)){const r=C.sel?buendig(C.sel):null;if(r){C.commit();return r}return'Zuerst eine Wand im Obergeschoss anwählen, die nicht auf der Wand darunter steht.'}});

// für Tests
C.schnitt2={absatz,segs,flip,tiefOf,versaetze,versatzOf,buendig,sel:()=>SEL,setSel:id=>{SEL=id}};
