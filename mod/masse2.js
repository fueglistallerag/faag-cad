// mod:masse2 – Masse und Wände (Christian 20.12.2026):
//  1. Hilfsmasse beim Anwählen einer Wand: Abstand zu den Nachbarwänden auf beiden Seiten (auch schräge Wände),
//     gemessen bis zur raumseitigen Rohbau-Oberfläche der Nachbarwand. Tab oder Klick auf den Masspunkt schaltet
//     um: Rohbau innen → Achse → aussen (gilt auch für Öffnungen und Bauteile). Mass antippen, Wert tippen,
//     Enter: das Element verschiebt sich.
//  2. Öffnungen bleiben in ihrer Wand: zwischen den anstossenden Wänden, mit 10 cm Abstand zur Ecke (Tor stoppt,
//     rote Meldung). Gesperrtes Mass (Schloss, antippen = sperren/lösen) hält: Verschieben, das es verletzt, wird
//     abgelehnt («Mass gesperrt»); beide Seiten gesperrt → die Breite passt sich an, wenn die Wand sich ändert.
//  3. Rechtsklick auf ein Mass einer Masskette: welche Kante gemessen wird (aussen, Achse, Rohbau innen) und
//     «Mass eintippen …» – die Wand verschiebt sich (Mass treibt Geometrie).
//  4. Tür an schräger Wand: Öffnungswinkel automatisch begrenzt, Blatt und Bogen enden an der Wand; Prüfung mit
//     Schnellkorrektur «Anschlag wechseln».
//  5. Fang aufs Geschoss darunter: Aussenkante, Rohbau, Achse und «aussen bündig» der Wände darunter.
//  6. Warm/kalt: Räume aus dem Raumtyp (Garage, Keller, Technik, Abstellraum … kalt; Rechtsklick umstellbar),
//     Wand warm/kalt ohne Dämmung oder Dämmung auf der warmen Seite → Prüfmeldung mit Schnellkorrektur;
//     «Aufbau umkehren» im Rechtsklick und mit der Leertaste.
//  7. Begriff «Hebeschiebefenster» (alte Modelle laden weiter).
const C=window.CAD,H=C.HOOKS;
H.vorCommit=H.vorCommit||[];H.planPost=H.planPost||[];H.ctx=H.ctx||[];H.fangLines=H.fangLines||[];H.fitLim=H.fitLim||[];H.propsAdd=H.propsAdd||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */,fm=v=>C.fmPlan?C.fmPlan(v):C.fm(v)/* halbe cm hochgestellt (Christian 21.12.2026: 17.575 statt 17.58) */,esc=s=>C.esc(String(s??''));
const BLAU='#0a84ff',ROT='#c0392b',MIN_ECKE=0.10;
const onm=o=>o.ea==='garage'?'Garagentor':C.on(o);
const inPlan=()=>C.viewMode==='plan'&&!C.blattLayout;
const numv=s=>{const v=parseFloat(String(s).replace(',','.').replace(/[^0-9.\-]/g,''));return isNaN(v)?null:v};
const info=w=>C.infC.get(w.id)||C.info(w);
const wallsLv=lv=>C.M.walls.filter(w=>w.lv===(lv||C.M.cur));
function sayRot(t){C.say(t);try{const x=document.querySelector('#ans .txt');if(x){x.style.color=ROT;x.dataset.m2='rot'}}catch(_){}}
let SAYT=0,NACH=null;const sayRotMal=t=>{if(C.still)return;/* mod:leibung */NACH=t;const n=Date.now();if(n-SAYT>900){SAYT=n;sayRot(t)}};
// beim Loslassen die rote Meldung nochmals zeigen (andere Module melden «verschoben»)
document.addEventListener('pointerdown',()=>{NACH=null},true);
document.addEventListener('pointerup',()=>{if(NACH){const t=NACH;NACH=null;setTimeout(()=>sayRot(t),30)}});

{const st=document.createElement('style');st.textContent=
 '.m2box{border:1px solid #f0c36d;background:#fffaf0;border-radius:8px;padding:6px 8px;margin:6px 0;font-size:12px}.m2box b{display:block;margin-bottom:2px}'+
 '.m2box .r{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}.m2box button{font:inherit;font-size:11.5px;border:1px solid #0a84ff;color:#0a84ff;background:#fff;border-radius:6px;padding:3px 8px;cursor:pointer}';
 document.head.appendChild(st)}

/* ================= Referenzlinien einer Wand ================= */
// Modus: roh = raumseitige Rohbau-Oberfläche (Fläche zum Element hin), achse, aussen = Fläche auf der anderen Seite
const MODES=['roh','achse','aussen'],MN={roh:'Rohbau innen',achse:'Achse',aussen:'aussen'};
let MODE='roh';
function cycleMode(){MODE=MODES[(MODES.indexOf(MODE)+1)%3];C.renderPlan();C.say('Hilfsmasse bis: '+MN[MODE]+' (Masspunkt antippen wechselt).')}// mod:tab5 Tab bei Wand = Kette
// Strecke einer Wandfläche (an den Ecken gestutzt)
function faceSeg(w,side){const I=info(w),n=I.ly.length,E=C.J&&C.J.get(w.id);const li=side>0?0:n-1,sd=side>0?0:1,d=side>0?I.d[0]:I.d[n];
 let s0=0,s1=I.L;if(E&&E[0]&&E[0].lay&&E[1]&&E[1].lay&&E[0].lay[li]){s0=E[0].lay[li][sd];s1=E[1].lay[li][sd]}return{a:C.pt(I,s0,d),b:C.pt(I,s1,d),d,s0,s1}}
// Strahl gegen eine Strecke: t entlang dir, oder null
function rayHit(p,dir,a,b){const seg=sub(b,a),den=cr(dir,seg);if(Math.abs(den)<1e-9)return null;const t=cr(sub(a,p),seg)/den,u=cr(sub(a,p),dir)/den;return(u>=-1e-6&&u<=1+1e-6)?t:null}
// nächste Wand in Richtung dir ab p; Rückgabe {w,near,far,axis} als t-Werte
function nextWall(p,dir,skip,lv,max=25){let best=null;
 for(const w of wallsLv(lv)){if(skip&&skip.has(w.id))continue;const I=info(w);const f0=faceSeg(w,1),f1=faceSeg(w,-1);
  const t0=rayHit(p,dir,f0.a,f0.b),t1=rayHit(p,dir,f1.a,f1.b);const ts=[t0,t1].filter(t=>t!=null&&t>-1e-4&&t<max);if(!ts.length)continue;
  const ta=rayHit(p,dir,w.a,w.b);let near=Math.min(...ts),far=t0!=null&&t1!=null?Math.max(t0,t1):near+I.T*Math.abs(1/(Math.abs(dot(dir,I.n))||1));
  const axis=ta!=null?ta:(near+far)/2;if(!best||near<best.near)best={w,near,far:Math.max(far,near),axis}}
 return best}
const refT=(h,m)=>m==='achse'?h.axis:m==='aussen'?h.far:h.near;

/* ================= 1. Hilfsmasse Wand ================= */
function wallHilfs(w){const I=info(w),out=[];
 for(const sg of [1,-1]){const dir=mul(I.n,sg);let best=null;
  for(const f of (I.L>1.2?[.3,.7]:[.5])){const s=I.L*f,p0=C.pt(I,s,0);const h=nextWall(p0,dir,new Set([w.id]),w.lv);if(h&&h.near>I.T/2+0.004&&(!best||h.near<best.h.near))best={h,s}}
  if(!best)continue;const own=MODE==='achse'?0:I.T/2,tt=refT(best.h,MODE),g=tt-own;if(g<0.004)continue;
  out.push({sg,s:best.s,g,a:C.pt(I,best.s,sg*own),b:C.pt(I,best.s,sg*tt),nb:best.h.w})}
 return out}
function mdim(a,b,key,col=BLAU){const p=C.W2S(a),q=C.W2S(b),L=dist(a,b);if(L<0.004)return'';const t=fm(L),c=C.W2S(mul(add(a,b),.5)),wd=t.length*7.4+12;
 return `<g class="hint" data-m2dim="${esc(key)}"><g pointer-events="none"><line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="1.2"/></g>`+
  `<circle data-m2pt="${esc(key)}" cx="${q[0]}" cy="${q[1]}" r="5" fill="#fff" stroke="${col}" stroke-width="1.6" style="cursor:pointer"><title>Bezug wechseln (${MN[MODE]})</title></circle><circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="${col}" pointer-events="none"/>`+
  `<g data-m2ed="${esc(key)}" style="cursor:text"><title>Mass antippen und neuen Wert tippen</title><rect x="${c[0]-wd/2}" y="${c[1]-10}" width="${wd}" height="20" rx="5" fill="#fff" stroke="${col}" stroke-width="1.5"/><text x="${c[0]}" y="${c[1]+4.5}" text-anchor="middle" font-size="13" font-weight="600" fill="${col}" font-family="${C.FONT}">${esc(t)}</text></g></g>`}
function modePill(p){const t='bis '+MN[MODE]+' · Tab',w=t.length*6.2+12,c=C.W2S(p);
 return `<g class="hint" pointer-events="none" data-m2mode="${MODE}"><rect x="${c[0]+12}" y="${c[1]+12}" width="${w}" height="18" rx="9" fill="#16181d" opacity=".82"/><text x="${c[0]+18}" y="${c[1]+25}" font-size="11" font-weight="600" fill="#fff" font-family="${C.FONT}">${esc(t)}</text></g>`}

/* Öffnungen: Abstände entlang der Wand (nur Achse/aussen; Rohbau zeigt der Kern) */
function crossRefs(o){// links/rechts nächste anstossende Wand: Werte entlang der Wand (near, axis, far)
 const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;const I=info(w),lo=o.t-o.w/2,hi=o.t+o.w/2,res={w,I};
 for(const [k,dir,start] of [['l',mul(I.u,-1),lo],['r',I.u,hi]]){const p=C.pt(I,start,0);const h=nextWall(p,dir,new Set([w.id]),w.lv,40);
  if(h)res[k]={near:h.near,axis:h.axis,far:h.far,nb:h.w}}
 return res}
function openHilfs(o){if(MODE==='roh')return[];const R=crossRefs(o);if(!R)return[];const I=R.I,f=I.d[0]+.45,out=[];
 for(const k of ['l','r']){const h=R[k];if(!h)continue;const g=refT(h,MODE);if(g<0.004)continue;const e=k==='l'?o.t-o.w/2:o.t+o.w/2,sg=k==='l'?-1:1;
  out.push({k,g,a:C.pt(I,e,f),b:C.pt(I,e+sg*g,f)})}
 return out}
/* Bauteile (Treppe, Stütze, Symbol …): vier Richtungen, nur Achse/aussen (Rohbau zeigt mod/bedienung2) */
const DIRS={xp:[1,0],xm:[-1,0],yp:[0,1],ym:[0,-1]};
function btHilfs(id){if(MODE==='roh'||!C.bedienung2||!C.bedienung2.footprint)return[];const P=C.bedienung2.footprint(id);if(!P)return[];
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),B=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],c=[(B[0]+B[2])/2,(B[1]+B[3])/2],out=[];
 const half={xp:(B[2]-B[0])/2,xm:(B[2]-B[0])/2,yp:(B[3]-B[1])/2,ym:(B[3]-B[1])/2};
 for(const k of Object.keys(DIRS)){const d=DIRS[k],p=add(c,mul(d,half[k]));const h=nextWall(p,d,null,C.M.cur,15);if(!h||h.near<-0.001)continue;const g=refT(h,MODE);if(g<0.004)continue;out.push({k,g,a:p,b:add(p,mul(d,g))})}
 return out}
const BT=id=>{if(!id||typeof id!=='string'||id==='DACH')return false;const k=C.kindOf(id);return !['wall','open','room','dim','text','pk','roof',null,undefined].includes(k)};
function hilfsDraw(){const id=C.sel;if(!id||C.hl.size>1||C.drag||!inPlan())return'';const el=C.findAny(id);if(!el)return'';const k=C.kindOf(id);let o='',P=null;
 if(k==='wall'){for(const g of wallHilfs(el)){o+=mdim(g.a,g.b,'w:'+g.sg);P=P||g.b}}
 else if(k==='open'){for(const g of openHilfs(el)){o+=mdim(g.a,g.b,'o:'+g.k);P=P||g.b}if(!P){const D=C.oDist(el);if(D)P=C.pt(D.I,el.t,D.I.d[0]+.9)}}
 else if(BT(id)){for(const g of btHilfs(id)){o+=mdim(g.a,g.b,'b:'+g.k);P=P||g.b}if(!P&&C.bedienung2&&C.bedienung2.footprint){const F=C.bedienung2.footprint(id);if(F)P=F[2]}}
 else return'';
 if(P)o+=modePill(P);
 return o?`<g data-m2hilfs="${esc(id)}">${o}</g>`:''}
const hasHilfs=()=>{const id=C.sel;if(!id||C.hl.size>1||!inPlan())return false;const k=C.kindOf(id);return k==='wall'||k==='open'||BT(id)};
// Eingabe
function edOpen(key,g){const inp=document.getElementById('txtin'),pl=document.getElementById('plan').getBoundingClientRect(),b=g.getBoundingClientRect();
 const id=C.sel,el=C.findAny(id);if(!el)return;const cur=valOf(key,el);if(cur==null)return;
 inp.style.left=(b.left-pl.left-4)+'px';inp.style.top=(b.top-pl.top-4)+'px';inp.style.width='90px';inp.style.display='block';inp.value=fm(cur);inp.dataset.m2='1';inp.dataset.b2='1';
 setTimeout(()=>{inp.focus();inp.select()},0);
 const close=()=>{inp.style.display='none';delete inp.dataset.m2;delete inp.dataset.b2};
 inp.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter'){ev.preventDefault();let v=numv(inp.value);close();if(v==null)return;if(v>=20)v/=100;applyVal(key,id,v)}
  if(ev.key==='Escape')close();if(ev.key==='Tab'){ev.preventDefault();close();cycleMode()}};
 inp.onblur=close}
function valOf(key,el){const [t,k]=key.split(':');
 if(t==='w'){const g=wallHilfs(el).find(x=>String(x.sg)===k);return g?g.g:null}
 if(t==='o'){const g=openHilfs(el).find(x=>x.k===k);return g?g.g:null}
 if(t==='b'){const g=btHilfs(C.sel).find(x=>x.k===k);return g?g.g:null}return null}
function applyVal(key,id,v){const el=C.findAny(id);if(!el)return;const [t,k]=key.split(':'),cur=valOf(key,el);if(cur==null)return;const d=cur-v;if(Math.abs(d)<1e-5)return;
 if(t==='w'){const sg=+k;C.joints();const dr=C.wallDragStart(el,el.a);C.wallDragMove(dr,sg*d);C.refitRooms=true;C.commit();C.say('Wand verschoben: '+fm(v)+' m bis '+MN[MODE]+' der Nachbarwand.');return}
 if(t==='o'){const w=C.M.walls.find(x=>x.id===el.wall),sg=k==='l'?-1:1;const nt=el.t+sg*d;TYPING=true;const f=C.fitOpening(w,nt,el.w,el);TYPING=false;
  if(f.err||Math.abs(f.t-nt)>0.001)return sayRot((f.err||'So viel Platz hat es nicht')+' – '+C.on(el)+' bleibt.');el.t=r4(f.t);if(k==='l')el.b2fl=1;else el.b2fr=1;TYPING=true;try{C.commit()}finally{TYPING=false}
  C.say(C.on(el)+': '+fm(v)+' m bis '+MN[MODE]+' – Mass gesperrt (Schloss).');return}
 if(t==='b'){C.bedienung2.moveBy(id,mul(DIRS[k],d));C.commit();C.say('Verschoben: '+fm(v)+' m bis '+MN[MODE]+' der Wand.')}}
H.down.unshift((e)=>{if(e.button!==0)return false;const t=e.target;if(!t.closest)return false;
 const pt=t.closest('[data-m2pt]');if(pt){e.preventDefault();cycleMode();return true}
 const g=t.closest('[data-m2ed]');if(g){e.preventDefault();const key=g.dataset.m2ed;setTimeout(()=>edOpen(key,g),0);return true}
 const lk=t.closest('[data-m2lock]');if(lk){e.preventDefault();lockToggle(lk.dataset.m2lock);return true}
 return false});
// Rechtsklick geht durch die Hilfsmasse hindurch
document.addEventListener('pointerdown',e=>{if(e.button!==2||!C.svg)return;for(const g of C.svg.querySelectorAll('[data-m2hilfs]'))g.style.pointerEvents='none'},true);

/* ================= 2. Öffnungen in der Wand halten, gesperrte Masse ================= */
let TYPING=false;
// Abschnitt der Wand zwischen anstossenden Wänden, in dem t liegt
function segOf(w,t){const I=info(w),[c0,c1]=C.clear(w);let lo=c0,hi=c1;
 for(const x of wallsLv(w.lv)){if(x===w)continue;const X=info(x);if(Math.abs(cr(I.u,X.u))<0.3)continue;
  // Schnitt der Achse von x mit dem Wandkörper von w
  const s=rayHit(X.a,X.u,C.pt(I,-1,0),C.pt(I,I.L+1,0));if(s==null)continue;const P=add(X.a,mul(X.u,s));const tx=dot(sub(P,I.a),I.u);
  // x muss den Wandkörper von w berühren (Ende in w oder hindurch)
  const ins=s>-I.T/2-0.03&&s<X.L+I.T/2+0.03;if(!ins||tx<=c0||tx>=c1)continue;const hw=X.T/2/Math.max(.2,Math.abs(cr(I.u,X.u)));
  if(tx+hw<=t)lo=Math.max(lo,tx+hw);else if(tx-hw>=t)hi=Math.min(hi,tx-hw)}
 return[lo,hi,c0,c1]}
function lockState(o){return{l:!!o.b2fl,r:!!o.b2fr}}
H.fitLim.push((w,t,wd,ig,lo,hi)=>{if(!w)return null;const ref=ig&&typeof ig.t==='number'?ig.t:t;const [s0,s1,c0,c1]=segOf(w,ref);
 let L=Math.max(lo,s0+MIN_ECKE),R=Math.min(hi,s1-MIN_ECKE);
 if(R-L<wd+0.004){L=Math.max(lo,s0);R=Math.min(hi,s1)}
 if(ig&&!TYPING&&Math.abs(wd-ig.w)<1e-6&&Math.abs(t-ig.t)>1e-4&&(ig.b2fl||ig.b2fr)){
  sayRotMal('Mass gesperrt: '+onm(ig)+' bleibt. Schloss am Mass antippen zum Lösen.');return{err:'Mass gesperrt',t:ig.t}}
 if(ig&&(t-wd/2<L-0.002||t+wd/2>R+0.002)&&R-L>=wd)sayRotMal(onm(ig)+' stoppt: bleibt in der Wand, mind. '+Math.round(MIN_ECKE*100)+' cm zur Ecke.');
 return{lo:L,hi:R}});
function lockToggle(k){const o=C.findAny(C.sel);if(!o||C.kindOf(C.sel)!=='open')return;const f=k==='l'?'b2fl':'b2fr';
 if(o[f]){delete o[f];delete o[k==='l'?'m2l':'m2r'];C.commit();C.say('Mass '+(k==='l'?'links':'rechts')+' gelöst.')}
 else{o[f]=1;C.commit();C.say('Mass '+(k==='l'?'links':'rechts')+' gesperrt (Schloss).')}}
// gesperrte Werte merken und halten (Wand wird länger/kürzer, Nachbarwand verschoben)
function lockHold(){if(!C.M||!C.M.open)return;let any=false;for(const o of C.M.open)if(o.b2fl||o.b2fr){any=true;break}if(!any)return;C.joints();
 for(const o of C.M.open){if(!(o.b2fl||o.b2fr))continue;const D=C.oDist(o);if(!D)continue;const dl=D.lo-D.left,dr=D.right-D.hi;
  if(!o.b2fl)delete o.m2l;if(!o.b2fr)delete o.m2r;
  if(TYPING||(o.b2fl&&o.m2l==null)||(o.b2fr&&o.m2r==null)){if(o.b2fl)o.m2l=r4(dl);if(o.b2fr)o.m2r=r4(dr);if(TYPING)continue}
  if(o.b2fl&&o.b2fr){const nl=D.left+o.m2l,nr=D.right-o.m2r,nw=nr-nl;if(Math.abs(nl-D.lo)>5e-4||Math.abs(nr-D.hi)>5e-4){if(nw>=0.3){o.w=r4(nw);o.t=r4((nl+nr)/2);o.tpl='frei'}}}
  else if(o.b2fl){if(Math.abs(dl-o.m2l)>5e-4)o.t=r4(D.left+o.m2l+o.w/2)}
  else if(o.b2fr){if(Math.abs(dr-o.m2r)>5e-4)o.t=r4(D.right-o.m2r-o.w/2)}}}
// Tippen am Kern-Mass (ol/or): Wert gilt sofort, auch wenn gesperrt
let EDK=null;document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('[data-ed]');if(g)EDK=g.dataset.ed},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='txtin'&&!e.target.dataset.m2&&(EDK==='ol'||EDK==='or')){TYPING=true;setTimeout(()=>{TYPING=false},0)}},true);
// Bearbeitet man die Breite bei beiden gesperrten Seiten: Hinweis
H.vorCommit.push(()=>{try{lockHold()}catch(e){console.warn(e)}});
// Schlösser zum Antippen an den Massen links/rechts
function lockButtons(){const id=C.sel;if(!id||C.kindOf(id)!=='open'||!inPlan())return'';const o=C.findAny(id);if(!o)return'';const sr=C.svg.getBoundingClientRect();let s='';
 for(const [k,ed] of [['l','ol'],['r','or']]){const g=C.svg.querySelector(`[data-ed="${ed}"] rect`);if(!g)continue;const r=g.getBoundingClientRect(),x=r.right-sr.left-2,y=r.top-sr.top-4,on=k==='l'?o.b2fl:o.b2fr;
  s+=`<g data-m2lock="${k}" data-on="${on?1:0}" transform="translate(${x},${y})" style="cursor:pointer"><title>${on?'Mass gesperrt – antippen löst':'Mass sperren'}</title><rect x="-3" y="-3" width="15" height="15" fill="#fff" fill-opacity="${on?0:.9}" rx="3"/>`+
   (on?'':`<rect x="0" y="2" width="9" height="7" rx="1.2" fill="none" stroke="#8a96a3" stroke-width="1.2"/><path d="M2 3V1.5a2.5 2.5 0 0 1 5 0" fill="none" stroke="#8a96a3" stroke-width="1.2"/>`)+'</g>'}
 return s}

/* ================= 3. Rechtsklick auf ein Mass der Masskette ================= */
// Segment {u,act,oth,len,d?}: act = Ende näher am Klick (diese Wand bewegt sich), oth = anderes Ende
function dimSegAt(d,p){C.chainNorm(d);const u=nrm(d.dir);const P=[...d.pts].sort((a,b)=>dot(a,u)-dot(b,u));const tp=dot(p,u);let i=-1;
 for(let j=0;j<P.length-1;j++){if(tp>=dot(P[j],u)-1e-6&&tp<=dot(P[j+1],u)+1e-6){i=j;break}}if(i<0)return null;
 const A=P[i],B=P[i+1],end=Math.abs(tp-dot(A,u))<Math.abs(tp-dot(B,u))?0:1;return{u,act:end?B:A,oth:end?A:B,len:Math.abs(dot(sub(B,A),u)),d}}
// automatische Masskette (ohne Element): Segment aus der angeklickten Masszahl
let RCT=null;document.addEventListener('pointerdown',e=>{if(e.button===2)RCT=e.target},true);
function autoSegAt(p){const t=RCT;if(!t||!t.closest||t.tagName!=='text'||t.closest('[data-id]')||!C.svg.contains(t))return null;if(!/^\s*\d+[.,]?\d*/.test(t.textContent||''))return null;
 const m=/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(t.getAttribute('transform')||'');if(!m)return null;const cx=+m[1],cy=+m[2];
 let e=t.previousElementSibling,ln=null;for(let k=0;k<8&&e;k++,e=e.previousElementSibling){if(e.tagName==='line'){const x1=+e.getAttribute('x1'),y1=+e.getAttribute('y1'),x2=+e.getAttribute('x2'),y2=+e.getAttribute('y2');
  if(Math.hypot((x1+x2)/2-cx,(y1+y2)/2-cy)<1.5&&Math.hypot(x2-x1,y2-y1)>8){ln=[x1,y1,x2,y2];break}}}
 if(!ln)return null;const A=C.S2W(ln[0],ln[1]),B=C.S2W(ln[2],ln[3]),u=nrm(sub(B,A)),tp=dot(p,u),end=Math.abs(tp-dot(A,u))<Math.abs(tp-dot(B,u))?0:1;
 return{u,act:end?B:A,oth:end?A:B,len:Math.abs(dot(sub(B,A),u)),auto:true}}
// Wand, auf deren Linie der Masspunkt liegt (quer zur Messrichtung; Masskette darf neben der Wand liegen)
function wallAtPt(q,u,lv){let best=null;for(const w of wallsLv(lv)){const I=info(w);if(Math.abs(dot(I.u,u))>0.75)continue;const rel=sub(q,I.a),al=dot(rel,I.u),off=dot(rel,I.n);
  if(Math.abs(off)>I.T/2+0.006)continue;const out=al<0?-al:al>I.L?al-I.L:0;if(out>6)continue;const sc=out+Math.abs(off)*.1+(Math.abs(dot(I.u,u))>.2?1:0);if(!best||sc<best.sc)best={w,I,off,al,sc}}return best}
function edgeLines(W,dirIn){// Lage (entlang n) von Aussenkante / Achse / Rohbau innen; dirIn zeigt ins Mass hinein
 const I=W.I,n=I.ly.length,sIn=Math.sign(dot(I.n,dirIn))||1,inner=sIn>0?I.d[0]:I.d[n];
 const layIn=sIn>0?I.ly[0]:I.ly[n-1];let roh=inner;if(layIn&&layIn[0]==='daemm')roh=sIn>0?I.d[I.core]:I.d[I.core+1];
 return{aussen:-inner,achse:0,innen:roh}}
const KN={aussen:'Aussenkante',achse:'Achse',innen:'Rohbau innen'};
function dimMenu(S,lv){const dirIn=nrm(sub(S.oth,S.act)),W=wallAtPt(S.act,S.u,lv),L=[];
 if(!W)return[{t:'Mass eintippen …',f(){ask(S,null,null)}}];
 const E=edgeLines(W,dirIn),curOff=dot(sub(S.act,W.I.a),W.I.n),cur=Object.keys(E).find(k=>Math.abs(E[k]-curOff)<0.004);
 if(S.d)L.push({t:'Gemessen bis: '+(cur?KN[cur]:'frei'),key:'›',sub:()=>Object.keys(E).map(k=>({t:KN[k]+(cur===k?' ✓':''),f(){dimRef(S,W,E[k]);C.commit();C.say('Mass misst jetzt bis '+KN[k]+' von Wand '+W.w.id+'.')}}))});
 L.push({t:'Mass eintippen bis …',key:'›',sub:()=>Object.keys(E).map(k=>({t:KN[k]+(cur===k?' (wie gezeichnet)':''),f(){ask(S,W,k,E)}}))});
 return L}
function ask(S,W,k,E){const cur=W?Math.abs(dot(sub(add(S.act,mul(W.I.n,E[k]-dot(sub(S.act,W.I.a),W.I.n))),S.oth),S.u)):S.len;
 C.frage({titel:'Mass bis '+(k?KN[k]:'Masspunkt')+': '+fm(cur)+' m',text:W?'Neuer Wert – Wand '+W.w.id+' verschiebt sich, das andere Ende bleibt.':'Kein Wandbezug: der Masspunkt verschiebt sich.',wert:fm(cur),ok:'Übernehmen'}).then(v=>{if(v==null)return;let x=numv(v);if(x==null)return;if(x>=20)x/=100;dimSet(S,W,k,E,cur,x)})}
function dimRef(S,W,off){const cur=dot(sub(S.act,W.I.a),W.I.n),m=mul(W.I.n,off-cur);S.d.pts=S.d.pts.map(q=>dist(q,S.act)<1e-6?add(q,m):q)}
function dimSet(S,W,k,E,cur,v){const dd=v-cur;if(Math.abs(dd)<1e-5)return;const away=nrm(sub(S.act,S.oth)),mv=mul(away,dd);
 if(W&&C.aussenmass&&Math.abs(dot(W.I.u,S.u))>0.002){const P=add(S.oth,mul(away,cur));return C.aussenmass.apply({art:'seg',key:null,A:P,B:S.oth,mi:0},v)}/* schräge Ecke: nur die Ecke bewegt sich */
 if(W){C.joints();const off=dot(mv,W.I.n);if(S.d){dimRef(S,W,E[k]);S.d.pts=S.d.pts.map(q=>{const o=dot(sub(q,W.I.a),W.I.n);return Math.abs(o)<=W.I.T/2+0.006?add(q,mul(W.I.n,off)):q})}
  const dr=C.wallDragStart(W.w,W.w.a);C.wallDragMove(dr,off);C.refitRooms=true}
 else if(S.d)S.d.pts=S.d.pts.map(q=>dist(q,S.act)<1e-6?add(q,mv):q);else return;
 C.commit();C.say('Mass '+fm(v)+' m'+(k?' bis '+KN[k]:'')+': '+(W?'Wand '+W.w.id+' verschoben.':'Masspunkt verschoben.'))}
H.ctx.push((el,id,p)=>{if(!el||C.kindOf(id)!=='dim'||!p||!inPlan())return null;const S=dimSegAt(el,p);return S?dimMenu(S,el.lv||C.M.cur):null});
(H.ctxLeer=H.ctxLeer||[]).push(p=>{if(!inPlan())return[];const S=autoSegAt(p);return S?[{t:'Mass '+fm(S.len),key:'›',sub:()=>dimMenu(S,C.M.cur)}]:[]});

/* ================= 4. Tür an schräger Wand ================= */
function doorGeo(o,hinge,swing){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;const I=info(w),n=I.ly.length,tb=C.tuerB?C.tuerB(o):0/* mod:leibung */,lo=o.t-o.w/2+tb,hi=o.t+o.w/2-tb,sg=(swing||o.swing)==='out'?-1:1,face=sg>0?I.d[0]:I.d[n];
 const hl=(hinge||o.hinge)==='r'?'r':'l',hs=hl==='l'?lo:hi,os=hl==='l'?hi:lo,h0=C.pt(I,hs,face),cd=mul(I.u,os>hs?1:-1),ld=mul(I.n,sg);return{w,I,h0,cd,ld,R:o.w-2*tb,o0:C.pt(I,os,face)}}
const isDreh=o=>o.kind==='tuer'&&!o.art&&o.ea!=='garage'&&o.oa!=='s'&&!/schiebe|HS/i.test(o.tpl||'');
function doorLimit(o,hinge,swing){const G=doorGeo(o,hinge,swing);if(!G)return 90;const F=[];
 for(const x of wallsLv(G.w.lv)){if(x===G.w)continue;for(const sd of [1,-1]){const f=faceSeg(x,sd);F.push([f.a,f.b,x])}}
 const hitAt=a=>{const r=a*Math.PI/180,dir=add(mul(G.cd,Math.cos(r)),mul(G.ld,Math.sin(r))),p=add(G.h0,mul(dir,0.015));
  for(const [A,B,x] of F){const t=rayHit(p,dir,A,B);if(t!=null&&t>0&&t<G.R-0.015)return x}return null};
 for(let a=2;a<=90;a++){const x=hitAt(a);if(x){return Math.max(0,a-1)}}return 90}
const doorLim=o=>{try{return isDreh(o)?Math.min(doorLimit(o),o.ang>0?o.ang:90):90}catch(_){return 90}};// mod:kontext3 Winkel von Hand (o.ang)
const angOk=o=>o.ang>0&&o.ang<=doorLimit(o)+.5;// mod:kontext3 bewusst gesetzter Winkel bis zum Anschlag: keine Warnung
let DGUARD=false;
H.openSym.unshift((x,w,isS)=>{if(DGUARD||(C.tuer5&&C.tuer5.busy)/* mod:tuer5 zeichnet Blatt und Bogen selbst */||!isDreh(x)||(C.kontext3&&C.kontext3.blockOn(x,w)))return null;/* mod:kontext3 Blockrahmen zeichnet den Winkel selbst */const a=doorLim(x);if(a>=89.5)return null;DGUARD=true;let s;try{s=C.openSym(x,w,isS)}finally{DGUARD=false}
 if(!s)return null;try{return doorPatch(s,x,a)}catch(e){console.warn(e);return s}});
function doorPatch(s,x,a){const G=doorGeo(x);if(!G)return s;const NS='http://www.w3.org/2000/svg';const doc=new DOMParser().parseFromString(`<svg xmlns="${NS}">${s}</svg>`,'image/svg+xml');const root=doc.documentElement;
 const sc=C.pv.s,H0=C.W2S(G.h0),Rpx=G.R*sc;
 root.querySelectorAll('[data-ft="bogen"],[data-ft="blatt"]').forEach(e=>e.remove());
 root.querySelectorAll('path').forEach(e=>{const d=e.getAttribute('d')||'';if(/A\s*[\d.]+\s+[\d.]+\s+0\s+0\s+[01]/.test(d))e.remove()});
 root.querySelectorAll('line').forEach(e=>{const x1=+e.getAttribute('x1'),y1=+e.getAttribute('y1'),x2=+e.getAttribute('x2'),y2=+e.getAttribute('y2'),L=Math.hypot(x2-x1,y2-y1);
  const nh=Math.min(Math.hypot(x1-H0[0],y1-H0[1]),Math.hypot(x2-H0[0],y2-H0[1]));if(L>Rpx*.55&&L<Rpx*1.05&&nh<0.12*sc){// Linie quer zur Wand = Türblatt
   const v=nrm([x2-x1,y2-y1]),ln=nrm([G.ld[0],-G.ld[1]]);if(Math.abs(v[0]*ln[0]+v[1]*ln[1])>0.9)e.remove()}});
 const r=a*Math.PI/180,dir=add(mul(G.cd,Math.cos(r)),mul(G.ld,Math.sin(r))),tip=add(G.h0,mul(dir,G.R)),T=C.W2S(tip),O=C.W2S(G.o0);
 const col=x.id===C.sel||C.hl.has(x.id)?BLAU:'#111',sw=cr(sub(tip,G.h0),sub(G.o0,G.h0))>0?0:1;
 const extra=`<g data-m2door="${a}" pointer-events="none"><line x1="${H0[0]}" y1="${H0[1]}" x2="${T[0]}" y2="${T[1]}" stroke="${col}" stroke-width="${C.lw(.35)}"/><path d="M${T[0]} ${T[1]}A${Rpx} ${Rpx} 0 0 ${sw} ${O[0]} ${O[1]}" fill="none" stroke="${col}" stroke-width="${C.lw(.13)}"/></g>`;
 const ser=new XMLSerializer();let out='';for(const c of [...root.childNodes])out+=ser.serializeToString(c);
 return out.replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g,'')+extra}
function doorFix(o){const other=o.hinge==='r'?'l':'r';const aH=doorLimit(o,other,o.swing),aS=doorLimit(o,o.hinge,o.swing==='out'?'in':'out');return{aH,aS,other}}
function doorChecks(){const out=[];for(const o of C.M.open){if(!isDreh(o))continue;let a;try{a=doorLimit(o)}catch(_){a=90}if(a>=89.5||angOk(o))continue;/* mod:kontext3 */
  const fx=doorFix(o);out.push(['w',`${C.on(o)}: Türblatt schlägt an die Wand an, geht nur ${a}° auf.`+(fx.aH>=89.5?' Schnellkorrektur: Anschlag wechseln.':''),o.id,'Büroregel (Tür mind. 90° offen)'])}return out}

/* ================= 5. Fang aufs Geschoss darunter ================= */
H.fangLines.push((lv,L)=>{const M=C.M,i=M.levels.findIndex(l=>l.id===lv);if(i<=0)return;const bl=M.levels[i-1].id;
 const Tn=(()=>{try{return C.tw({type:C.wtype})}catch(_){return 0}})();
 for(const w of M.walls){if(w.lv!==bl)continue;const I=info(w),n=I.ly.length;
  const fa=faceSeg(w,1),fb=faceSeg(w,-1);const lab=t=>t+' · über Wand darunter';
  const dIdx=I.ly.findIndex(l=>l[0]==='daemm'),aussenSide=dIdx<0?0:((I.d[dIdx]+I.d[dIdx+1])/2>0?1:-1);
  for(const [f,sd] of [[fa,1],[fb,-1]]){const k=aussenSide===sd?'Aussenkante':'Kante';L.push({a:f.a,b:f.b,k:'hilfs',lab:lab(k),pts:[[f.a,'ecke',1.05],[f.b,'ecke',1.05]],m2:'unten'})}
  L.push({a:w.a,b:w.b,k:'hilfs',lab:lab('Achse'),m2:'unten'});
  // Rohbau: Kernflächen
  for(const d of [I.d[I.core],I.d[I.core+1]])if(Math.abs(Math.abs(d)-I.T/2)>0.004)L.push({a:C.pt(I,fa.s0,d),b:C.pt(I,fa.s1,d),k:'hilfs',lab:lab('Rohbau'),m2:'unten'});
  // aussen bündig: Achse der neuen Wand so, dass die Aussenkanten übereinander liegen
  if(aussenSide&&Tn>0){const dOut=aussenSide>0?I.d[0]:I.d[n],dd=dOut-aussenSide*Tn/2;if(Math.abs(dd)>0.004)L.push({a:C.pt(I,0,dd),b:C.pt(I,I.L,dd),k:'hilfs',lab:'Aussen bündig · über Wand darunter',m2:'unten'})}}});

/* ================= 6. Warm / kalt, Dämmung, Aufbau umkehren ================= */
const AUSSR=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;/* Aussenraum = nie beheizt (Plankontrolle 911 A11, 24.12.2026) */
/* Warm oder kalt (Christian 25.12.2026: «Reduit ist nicht per se kalt … im Wohnbereich normal mit Bodenheizung und beheizt»):
   Garage, Keller, Estrich, Carport usw. sind kalt. Reduit, Abstellraum, Lager, Technik, Waschküche nur dann, wenn das Geschoss
   kein Wohngeschoss ist (UG mit Keller); in einem Geschoss mit Wohnräumen liegen sie in der gedämmten Hülle und gelten als beheizt.
   Am Raum übersteuerbar (Rechtsklick «Raum warm/kalt», r.kalt). */
const KALTFEST=/garage|keller|unbeheiz|carport|schopf|velo|estrich|einstell|unterstand/i;
const KALTWOHN=/abstell|technik|lager|reduit|waschk|vorrat/i;
const WOHNR=/wohn|zimmer|schlaf|küche|kueche|kochen|essen|bad|dusche|wc|büro|buero|entr[ée]e|korridor|gang|diele/i;
const wohnGeschoss=lv=>C.M.rooms.some(q=>q.lv===lv&&!AUSSR.test(q.name||'')&&!KALTFEST.test(q.name||'')&&!KALTWOHN.test((q.name||'')+' '+(q.nutz||''))&&WOHNR.test((q.name||'')+' '+(q.nutz||'')));
const roomKalt=r=>{if(AUSSR.test(r.name||''))return true;if(r.kalt!=null)return!!r.kalt;const n=r.name||'',t=n+' '+(r.nutz||'');
 if(KALTFEST.test(n))return true;if(KALTWOHN.test(t))return!wohnGeschoss(r.lv);return false};
const hasD=w=>((C.WT[w.type]||{}).layers||[]).some(l=>l[0]==='daemm');
const isAW=w=>/^AW/.test(w.type)||(C.WT[w.type]||{}).aw;
if(!C.WT.IWD)C.WT.IWD={name:'Innenwand Backstein 12.5 + WD 10 (gegen kalt)',kurz:'IW 12.5 + WD 10',layers:[['mauer',.125],['daemm',.10]],putz:[.01,.01]};
function sideOf(w,sg){const I=info(w);for(const f of [.5,.25,.75]){const q=C.pt(I,I.L*f,sg*(I.T/2+.3));const r=C.M.rooms.find(r=>r.lv===w.lv&&C.inPoly(q,r.poly));if(r)return{k:roomKalt(r)?'k':'w',r}}
 return isAW(w)?{k:'k',r:null,aussen:true}:null}
function dSide(w){const I=info(w);let s=0;I.ly.forEach((l,i)=>{if(l[0]==='daemm')s+=(I.d[i]+I.d[i+1])/2*l[1]});return Math.sign(s)}
function thermo(w){if(C.ugHuelle&&C.ugHuelle(w.lv))return null;/* UG ganz in der Dämmhülle (Bürostandard): Innenwände dort ohne Dämmung richtig */const A=sideOf(w,1),B=sideOf(w,-1);if(!A||!B)return null;const nm=s=>s.aussen?'aussen':/\?/.test(s.r.name||'')||!s.r.name?'Raum '+(C.roomNr?C.roomNr(s.r):'')+' (ohne Namen)':s.r.name;
 if(A.k!==B.k){const warm=A.k==='w'?A:B,kalt=A.k==='w'?B:A,kS=A.k==='k'?1:-1;
  if(!hasD(w))return{art:'ohne',warm,kalt,kS,txt:`Wand ${w.id} zwischen ${nm(warm)} (warm) und ${nm(kalt)} (kalt) ohne Dämmung.`};
  const ds=dSide(w);if(ds&&ds!==kS)return{art:'falsch',warm,kalt,kS,txt:`Wand ${w.id}: Dämmung liegt auf der warmen Seite (${nm(warm)}), gehört zur kalten Seite (${nm(kalt)}).`};return null}
 if(A.k==='w'&&B.k==='w'&&hasD(w)&&!isAW(w))return{art:'unnoetig',txt:`Wand ${w.id} zwischen ${nm(A)} und ${nm(B)} (beide warm) ist gedämmt – braucht es nicht.`};
 return null}
function flipWall(w){[w.a,w.b]=[w.b,w.a];const L=len(sub(w.b,w.a));C.M.open.filter(o=>o.wall===w.id).forEach(o=>{o.t=r4(L-o.t);C.rahmenverb.tausch(o);if(o.kind==='tuer'){o.hinge=o.hinge==='r'?'l':'r';o.swing=o.swing==='out'?'in':'out'}})}
function aufbauUmkehren(w){flipWall(w);C.commit();C.say('Innen und aussen getauscht: Wand '+w.id+' – Dämmung jetzt auf der anderen Seite.')}
function thermoFix(w,T){if(T.art==='falsch'){flipWall(w);return 'Aufbau umgekehrt: Dämmung jetzt auf der kalten Seite.'}
 if(T.art==='ohne'){const nt=isAW(w)?'AW36':'IWD';w.type=nt;C.joints();const I=C.info(w);if(dSide(w)!==T.kS)flipWall(w);return 'Gedämmte Wand eingesetzt ('+C.WT[w.type].kurz+'), Dämmung auf der kalten Seite.'}
 if(T.art==='unnoetig'){w.type='IW15';return 'Ungedämmte Innenwand eingesetzt (IW 12.5).'}return null}
function thermoChecks(){const out=[];for(const w of C.M.walls){let T=null;try{T=thermo(w)}catch(_){}if(T)out.push([T.art==='unnoetig'?'i':'w',T.txt+' Schnellkorrektur in den Eigenschaften.',w.id,'Wärmeschutz SIA 180 / SIA 380/1: Dämmung zwischen beheizt und unbeheizt'])}return out}
H.checks.push(()=>{if(!C.M)return[];C.joints();return[...thermoChecks(),...doorChecks()]});
// Schnellkorrektur in den Eigenschaften
H.propsAdd.push((el,id)=>{if(!el||!id)return'';const k=C.kindOf(id);
 if(k==='wall'){const T=thermo(el);if(!T)return'';const b=T.art==='falsch'?'Aufbau umkehren':T.art==='ohne'?'Gedämmte Wand einsetzen':'Ungedämmte Innenwand';
  return `<div class="m2box" data-m2box="${esc(id)}"><b>${T.art==='unnoetig'?'Dämmung unnötig':'Dämmung warm / kalt'}</b>${esc(T.txt)}<div class="r"><button data-m2fix="therm">${esc(b)}</button></div></div>`}
 if(k==='open'&&isDreh(el)){const a=doorLimit(el);if(a>=89.5||angOk(el))return'';const fx=doorFix(el);/* mod:kontext3 */
  return `<div class="m2box" data-m2box="${esc(id)}"><b>Tür schlägt an</b>Das Türblatt geht nur ${a}° auf.<div class="r">${fx.aH>=89.5?'<button data-m2fix="hinge">Anschlag wechseln</button>':''}${fx.aS>=89.5?'<button data-m2fix="swing">Aufgehrichtung wechseln</button>':''}</div></div>`}
 return''});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-m2fix]');if(!b)return;const box=b.closest('[data-m2box]'),id=box&&box.dataset.m2box,el=id&&C.findAny(id);if(!el)return;e.stopPropagation();
 let r=null;const a=b.dataset.m2fix;
 if(a==='therm'){const T=thermo(el);if(T)r=thermoFix(el,T)}
 else if(a==='hinge'){el.hinge=el.hinge==='r'?'l':'r';r='Anschlag gewechselt: die Tür geht jetzt ganz auf.'}
 else if(a==='swing'){el.swing=el.swing==='out'?'in':'out';r='Aufgehrichtung gewechselt.'}
 if(!r)return;C.refitRooms=true;C.commit();C.refresh&&C.refresh();C.say(r)},true);
// Rechtsklick: Wand «Aufbau umkehren», Raum warm/kalt
H.ctx.push((el,id)=>{if(!el||!id)return null;const k=C.kindOf(id);
 if(k==='wall'&&C.hl.size<=1)return[{t:'Innen/Aussen tauschen',key:'Leertaste',f(){aufbauUmkehren(el)}}];
 if(k==='room'&&!AUSSR.test(el.name||'')){const kalt=roomKalt(el);return[{t:kalt?'Raum warm (beheizt)':'Raum kalt (unbeheizt)',f(){el.kalt=!kalt;C.commit();C.say(el.name+': '+(el.kalt?'kalt (unbeheizt)':'warm (beheizt)')+'. Die Prüfung zeigt, wo die Dämmung hingehört.')}}]}
 return null});
// Tasten: Leertaste = Aufbau umkehren (gewählte Wand), Tab = Bezug der Hilfsmasse
H.keys.unshift((e,k)=>{if(!inPlan()||C.tool!=='sel')return false;
 if((k===' '||k==='space')&&C.sel&&C.hl.size<=1&&C.kindOf(C.sel)==='wall'){e.preventDefault();aufbauUmkehren(C.findAny(C.sel));return true}
 if(k==='tab'&&!e.shiftKey&&hasHilfs()){e.preventDefault();cycleMode();return true}
 return false});

/* ================= 7. Hebeschiebefenster ================= */
const HS_ALT=/Hebe-?Schiebe-?T[üu]r|Hebeschiebet[üu]r|FE T[ÜU]R 2tlg Hebe-Schiebe/gi;
const hsNeu=s=>String(s).replace(/FE T[ÜU]R 2tlg Hebe-Schiebe/gi,'FE 2tlg Hebeschiebefenster').replace(/Hebe-?Schiebe-?T[üu]r|Hebeschiebet[üu]r/gi,'Hebeschiebefenster');
function hsMigrate(){const M=C.M;if(!M)return;for(const t of M.ftypen||[])if(t&&t.name&&HS_ALT.test(t.name)){HS_ALT.lastIndex=0;t.name=hsNeu(t.name)}HS_ALT.lastIndex=0;
 for(const o of M.open||[])for(const f of ['name','typ','bez'])if(typeof o[f]==='string'&&HS_ALT.test(o[f])){HS_ALT.lastIndex=0;o[f]=hsNeu(o[f])}HS_ALT.lastIndex=0}
H.start.push(hsMigrate);

/* ================= Zeichnen ================= */
H.planDraw.push(lv=>{if(lv!==C.M.cur||C.treppenloch&&C.treppenloch.an())return'';try{return hilfsDraw()}catch(e){console.warn(e);return''}});
H.planPost.push(()=>{if(!inPlan()||!C.svg)return;try{
 const id=C.sel,k=id&&C.kindOf(id);
 // eigene Hilfsmasse ersetzen die gleichen Masse von Kern/mod:bedienung2
 const mine=C.svg.querySelector('[data-m2hilfs]');
 if(mine&&k==='wall'&&mine.querySelector('[data-m2ed^="w:"]'))for(const ed of ['wgp','wgm'])C.svg.querySelectorAll(`[data-ed="${ed}"]`).forEach(g=>{const pv=g.previousElementSibling;if(pv&&pv.getAttribute('pointer-events')==='none'&&!pv.hasAttribute('data-ed'))pv.remove();g.remove()});
 if(mine&&k==='open'&&mine.querySelector('[data-m2ed^="o:"]'))for(const ed of ['ol','or'])C.svg.querySelectorAll(`[data-ed="${ed}"]`).forEach(g=>{const pv=g.previousElementSibling;if(pv&&pv.getAttribute('pointer-events')==='none'&&!pv.hasAttribute('data-ed'))pv.remove();g.style.display='none'});
 if(mine&&BT(id)&&mine.querySelector('[data-m2ed^="b:"]'))C.svg.querySelectorAll('[data-b2bt]').forEach(g=>g.style.display='none');
 const s=lockButtons();if(s){const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('data-m2locks','1');g.innerHTML=s;C.svg.appendChild(g)}
}catch(e){console.warn(e)}});
C.masse2={seite:w=>{const A=sideOf(w,1),B=sideOf(w,-1);return A&&B?{A,B}:null}/* mod:trennung */,get MODE(){return MODE},set MODE(v){MODE=v},cycleMode,wallHilfs,openHilfs,btHilfs,segOf,doorLimit,doorLim,thermo,thermoFix,flipWall,roomKalt,dimSegAt,autoSegAt,dimMenu,dimSet,hsNeu};
