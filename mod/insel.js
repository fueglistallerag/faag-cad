// mod:insel – Kücheninsel (Christian 26.12.2026: «Insel mit Kochfeld, sollte das Kochfeld bei der Küchenzeile wegkommen und der Abstand … ist 1,20 Meter
// Standard, aber auch verschiebbar», «am Rand … mit einem Abstand von 5 cm», «auch ein Waschbecken oder auch Geschirrwaschmaschine»).
// 1. Aufgebaut aus denselben Modulen wie die Küchenzeile (mod/moebel.js, ohne Hochschränke), Bedienung wie dort: Module wählen, tauschen, ziehen, Endgriffe.
//    Die Module stehen an der Front (lokal y = d−60 … d), das Kochfeld 5 cm vom Rand.
// 2. Setzen: parallel zur nächsten Küchenzeile, Front zu ihr, 1.20 m Durchgang. Beim Verschieben rastet sie nur nahe bei 1.20 m ein (Alt = frei).
//    Der Abstand steht als Masslinie im Plan (bis 1:50 oder wenn die Insel gewählt ist), Zahl anklicken und eintippen.
// 3. Ein Kochfeld auf der Insel ersetzt das der Küchenzeile (dort Unterschrank mit Arbeitsfläche), im gleichen Rückgängig-Schritt. Verliert die Insel
//    das Kochfeld oder wird sie gelöscht, kommt es in der Zeile zurück. Merker: Zeile z.kins {id,i}, Insel e.kz. Von Hand gewählte zweite Kochfelder bleiben.
// 4. e.us = Überstand der Platte hinten (Sitzplatz), Vorgabe keiner.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,MB=C.moebel,SYM=Z.SYM,A=C.aussen;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const AB=1.2,AMIN=.6,AMAX=5,US=.3,r9=v=>Math.round(v*1e9)/1e9,isI=MB.isI,cm=v=>String(Math.round(v*1000)/10).replace('.',',');
H.vorCommit=H.vorCommit||[];H.ctx=H.ctx||[];H.symPlaceNach=H.symPlaceNach||[];H.symGesetzt=H.symGesetzt||[];C.TXX=C.TXX||{};
const inseln=()=>(C.M.symb||[]).filter(e=>isI(e)&&e.p&&!e.ab),zeilen=lv=>(C.M.symb||[]).filter(e=>e.s==='kueche'&&e.p&&!e.ab&&(lv==null||e.lv===lv));
const raum=(lv,p)=>C.M.rooms.find(r=>r.lv===lv&&!r.ab&&r.poly&&C.inPoly(p,r.poly))||null;
const achsen=e=>{const X=Z.symXf(e),o=X([0,0]);return{X,x:sub(X([1,0]),o),y:sub(X([0,1]),o)}};

/* ================= Lage zur Küchenzeile ================= */
// Front der Zeile z gegenüber dem Element e: F Punkt auf der Front, v weg von der Wand, u entlang, b Breite; ab = lichter Abstand, t = Lage von e entlang der Front
function zu(z,e){const Q=achsen(z),[w,d]=Z.symSize(z),I=achsen(e),[iw,id]=Z.symSize(e),F=Q.X([0,d]),h=n=>(Math.abs(dot(I.x,n))*iw+Math.abs(dot(I.y,n))*id)/2,r=sub(e.p,F);
 return{z,F,v:Q.y,u:Q.x,b:w,ab:dot(r,Q.y)-h(Q.y),t:dot(r,Q.x),h:h(Q.x),par:Math.max(Math.abs(dot(I.x,Q.y)),Math.abs(dot(I.y,Q.y)))>.9999}}
// Küchenzeile, vor der e steht (gleicher Raum zuerst, dann die nächste)
function davor(e){const r=raum(e.lv,e.p);return zeilen(e.lv).map(z=>zu(z,e)).filter(q=>q.ab>-.5&&q.ab<AMAX&&q.t+q.h>.05&&q.t-q.h<q.b-.05).map(q=>({...q,fr:r&&raum(e.lv,add(add(q.F,mul(q.u,q.b/2)),mul(q.v,.1)))!==r?1:0})).sort((a,b)=>a.fr-b.fr||a.ab-b.ab)[0]||null}
// Küchenzeile, zu der die Insel gehört, auch wenn sie nicht genau davor steht
function gehoert(e){const q=davor(e);if(q&&!q.fr)return q.z;const r=raum(e.lv,e.p),L=zeilen(e.lv).map(z=>({z,d:len(sub(z.p,e.p)),r:r&&raum(e.lv,achsen(z).X([Z.symSize(z)[0]/2,Z.symSize(z)[1]+.1]))===r})).filter(q=>q.r||!r&&q.d<4).sort((a,b)=>a.d-b.d);return L.length?L[0].z:null}
// Drehung, bei der die Front der Insel zur Zeile zeigt
function rotZu(q){return((q.z.rot||0)+180)%360}
// bestehende Insel ohne Module (bis 26.12.2026 Kochfeld in der Mitte): Front zur Zeile
function wenden(e){if(!e.p||e.lv==null||!C.M||!C.M.levels.some(l=>l.id===e.lv))return;const q=davor(e);if(q&&dot(achsen(e).y,q.v)>.7)e.rot=((e.rot||0)+180)%360}

H.symPlaceNach.push((p,o,res)=>{if(!isI(o)||o.free)return;const lv=C.M.cur,neu=!o.ign,e={s:o.s,lv,p:neu?p:res.p,rot:res.rot||0,mir:!!o.mir,w:o.w,d:o.d};let q=davor(e);if(!q)return;
 if(neu){e.rot=rotZu(q);q=zu(q.z,e);if(Math.abs(q.ab-AB)>.6)return}else if(!q.par||Math.abs(q.ab-AB)>Math.max(.05,8/C.pv.s))return;
 // entlang der Zeile: Mitte oder Enden bündig, sonst ganze cm
 const tol=Math.max(.05,8/C.pv.s);let t=q.t,f=null;for(const c of [q.b/2,q.h,q.b-q.h])if(Math.abs(c-q.t)<tol&&(f===null||Math.abs(c-q.t)<Math.abs(f-q.t)))f=c;t=f!==null?f:Math.round(t*100)/100;
 res.p=add(e.p,add(mul(q.v,AB-q.ab),mul(q.u,t-q.t))).map(r9);res.rot=e.rot;res.lab='1.20 m vor der Küchenzeile';res.wall=false});

/* ================= Abstand als Masslinie ================= */
const text=v=>C.fmD(v);
H.planDraw.push(lv=>{let s='';if(C.viewMode!=='plan'&&C.viewMode!=='beide'&&C.viewMode!=='blatt')return s;for(const e of inseln()){if(e.lv!==lv)continue;const on=C.sel===e.id;if(C.scale>50&&!on)continue;const q=davor(e);if(!q||q.fr||!q.par||q.ab<.02)continue;
  const a=Math.max(0,q.t-q.h),b=Math.min(q.b,q.t+q.h);if(b-a<.1)continue;const t=a+Math.min(.3,(b-a)/2),P=add(q.F,mul(q.u,t)),Q=add(P,mul(q.v,q.ab));
  const c=C.W2S(mul(add(P,Q),.5));s+=`<g data-inselab="${e.id}">${C.dimSeg(P,Q,P,Q,'#111',text(q.ab),'')}</g>`;
  s+=`<text class="hint" data-tx="ins:${e.id}:ab" x="${c[0].toFixed(1)}" y="${(c[1]+4).toFixed(1)}" text-anchor="middle" font-size="26" fill="transparent" style="cursor:text">${cm(q.ab)}<title>Abstand zur Küchenzeile anklicken und eintippen</title></text>`}return s});
// steht ein Eckpunkt in einer Wand?
function inWand(e){const B=Z.geoS(e).box,M_=e.p;return C.M.walls.find(w=>{if(w.lv!==e.lv||w.arc||w.ab)return false;const I=C.infC.get(w.id)||C.info(w);if(!I||!I.d)return false;return B.some(p=>{const q=add(p,mul(sub(M_,p),.004)),r=sub(q,I.a),x=dot(r,I.u),h=dot(r,I.n);return x>0&&x<I.L&&h>Math.min(...I.d)&&h<Math.max(...I.d)})})||null}
// Wand zwischen zwei Punkten
function dazwischen(lv,a,b){return C.M.walls.find(w=>{if(w.lv!==lv||w.arc||w.ab)return false;const I=C.infC.get(w.id)||C.info(w),r=sub(a,I.a),q=sub(b,I.a),h0=dot(r,I.n),h1=dot(q,I.n);if(h0*h1>=0)return false;const t=h0/(h0-h1),x=dot(add(r,mul(sub(q,r),t)),I.u);return x>0&&x<I.L})||null}
function abstand(e,v){if(!(v>=AMIN&&v<=AMAX))return'Abstand zwischen 60 und 500 cm eintippen.';const q=davor(e);if(!q)return'Die Insel steht vor keiner Küchenzeile.';C.joints();const p=e.p,vor=inWand(e);e.p=add(p,mul(q.v,v-q.ab)).map(r9);const w=inWand(e)||dazwischen(e.lv,p,e.p);
 if(w&&!vor){e.p=p;C.renderPlan();return`Kein Platz für ${cm(v)} cm: die Insel stünde in der Wand ${w.nr||w.id}.`}C.commit();return`Insel ${cm(v)} cm vor der Küchenzeile.`}
const zahl=t=>{const n=parseFloat(String(t).replace(',','.'));return!isFinite(n)?NaN:n>=20?n/100:n};
C.TXX.ins={get:id=>{const e=C.findAny(id),q=e&&davor(e);return q?cm(q.ab):null},set:(id,f,t)=>{const e=C.findAny(id),v=zahl(t);if(!e)return;C.say(isNaN(v)?'Mass nicht erkannt (z.B. 120).':abstand(e,v))}};

/* ================= Kochfeld: Insel oder Zeile ================= */
const mods=e=>MB.modsOf(e,Z.symSize(e)[0]),hatK=e=>mods(e).includes('k');
function setz(z,i,m){const L=mods(z).slice();L[i]=m;z.mods=L;z.kl=Z.symSize(z)[0];MB.moFit(z)}
function tausch(){let t='';const I=inseln(),mitK=I.filter(hatK);
 for(const z of C.M.symb||[]){if(z.s!=='kueche'||!z.kins)continue;if(mitK.some(e=>e.id===z.kins.id))continue;const a=mitK.find(e=>gehoert(e)===z);if(a){z.kins.id=a.id;a.kz=1;continue}
  const L=mods(z),i0=z.kins.i;delete z.kins;if(L.includes('k')||z.ab)continue;const i=L.map((m,i)=>m==='u'?i:-1).filter(i=>i>=0).sort((a,b)=>Math.abs(a-i0)-Math.abs(b-i0))[0];if(i==null)continue;setz(z,i,'k');t=' Das Kochfeld ist wieder in der Küchenzeile.'}
 for(const e of I){if(!hatK(e)){delete e.kz;continue}if(e.kz)continue;const z=gehoert(e);if(!z)continue;e.kz=1;const L=mods(z),i=L.indexOf('k');if(i<0)continue;L.forEach((m,j)=>{if(m==='k')setz(z,j,'u')});z.kins={id:e.id,i};t=' Das Kochfeld der Küchenzeile ist jetzt ein Unterschrank mit Arbeitsfläche.'}
 return t}
H.symGesetzt.push(e=>{if(!isI(e)&&e.s!=='kueche')return'';if(isI(e)&&!Array.isArray(e.mods)){e.mods=mods(e).slice();e.kl=Z.symSize(e)[0]}C.joints();return tausch()});
H.vorCommit.push(()=>{try{for(const e of C.M.symb||[])if(isI(e)){const d=Z.symSize(e)[1];if(d<.6)e.d=.6;if(e.us>0){const m=Math.max(0,Z.symSize(e)[1]-.6);if(e.us>m)e.us=r9(m)}if(!(e.us>0))delete e.us}
  if(!(C.M.symb||[]).some(e=>isI(e)||e.kins))return;C.joints();const t=tausch();if(t)setTimeout(()=>C.say(t.trim()+' Ctrl+Z holt zurück.'),0)}catch(x){console.warn('insel',x)}});

/* ================= Seite wechseln, Überstand ================= */
// Front auf die andere Seite: um 180° gedreht, jedes Modul bleibt an seinem Ort entlang der Insel
function seite(e){const w=Z.symSize(e)[0],L=mods(e).slice(),pl=e.pl>0?e.pl:0,re=w-pl-L.length*.6;e.rot=((e.rot||0)+180)%360;MB.moFit(e);e.mods=L.reverse();if(Array.isArray(e.mo)){while(e.mo.length<L.length)e.mo.push(null);e.mo=e.mo.slice().reverse();e.moM=e.mods.slice()}
 if(re>.005)e.pl=r9(re);else delete e.pl;if(e.mop){const {a,b}=e.mop;e.mop={...(b?{a:b}:{}),...(a?{b:a}:{})}}if(e.wb)delete e.wb.e}
function ueberstand(e,v){const d=Z.symSize(e)[1];if(!(v>=0&&v<=.6))return'Überstand zwischen 0 und 60 cm eintippen.';if(v>0&&d-.6<v-1e-6){// die Front bleibt stehen, die Platte wächst nach hinten
  const y=achsen(e).y,n=r9(.6+v);e.p=add(e.p,mul(y,-(n-d)/2)).map(r9);e.d=n}
 if(v>0)e.us=r9(v);else delete e.us;C.commit();return v>0?`Sitzplatz: Platte ${cm(v)} cm Überstand.`:'Insel ohne Überstand.'}
H.ctx.push(x=>{const e=typeof x==='string'?C.findAny(x):x;if(!isI(e)||!e.p)return[];const q=davor(e),o=[{t:'Front auf die andere Seite',f:()=>{seite(e);C.commit();C.say('Kochfeld und Geräte sind jetzt auf der anderen Seite der Insel.')}},
  {t:e.us>0?'Sitzplatz: Überstand entfernen':'Sitzplatz mit 30 cm Überstand',f:()=>C.say(ueberstand(e,e.us>0?0:US))}];
 if(q&&q.par&&Math.abs(q.ab-AB)>.0005)o.push({t:'1.20 m Abstand zur Küchenzeile',f:()=>C.say(abstand(e,AB))});return o});
H.propsAdd.push(e=>{if(!isI(e))return'';const q=davor(e);return`<div class="mbk" data-insel>`+(q&&q.par?`<div class="mbkr"><label style="flex:1">Abstand zur Küchenzeile cm</label><input type="number" step="1" data-insab="${e.id}" value="${Math.round(q.ab*1000)/10}" style="width:70px"></div>`:'')+
 `<div class="mbkr"><label style="flex:1">Überstand für Sitzplatz cm</label><input type="number" step="5" min="0" max="60" data-insus="${e.id}" value="${Math.round((e.us||0)*1000)/10}" style="width:70px"></div></div>`});
document.getElementById('props').addEventListener('change',ev=>{const t=ev.target,id=t.dataset&&(t.dataset.insab||t.dataset.insus);if(!id)return;ev.stopPropagation();const e=C.findAny(id),v=parseFloat(String(t.value).replace(',','.'))/100;if(!isI(e))return;C.say(t.dataset.insab?abstand(e,v):ueberstand(e,v));C.renderProps()},true);

/* ================= Plan und 3D ================= */
SYM.herdinsel.draw=(w,d,e)=>MB.iDraw(w,d,e);
// Körper für mod/aussen.js aus denselben Modulen wie die Küchenzeile
if(A&&A.AU.herdinsel){const {Q,rund}=A.form;A.AU.herdinsel.ko=(w,d,h,t,n,e)=>{const z=t(0,0),E=e&&e.s?e:{s:'herdinsel',w,d};return MB.k3(E,w).map(q=>q[0]==='b'?Q(q[1],q[2],q[3],q[4],z+q[5],z+q[6],q[7]):q[0]==='v'?{p:q[1],z0:z+q[5],z1:z+q[6],c:q[7]}:rund(q[1],q[2],q[3],z+q[5],z+q[6],q[7]))}}
// Spüle und Geschirrspüler einer Zeile oder Insel in Weltkoordinaten, für den Ablauf (mod/kanalisation.js)
function ablauf(e){if(!MB.isK(e)||!e.p)return[];const X=Z.symXf(e),y=MB.yo(e)+.3;return MB.kSeg(e,Z.symSize(e)[0]).filter(s=>s.m==='s'||s.m==='g').map(s=>({art:s.m==='s'?'spuele':'geschirrspueler',p:X([(s.x0+s.x1)/2,y])}))}
C.insel={davor,gehoert,abstand,tausch,seite,ueberstand,wenden,ablauf,AB};
