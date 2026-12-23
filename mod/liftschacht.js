// mod:liftschacht – Lift und Schacht sind ein Bauteil (Christian 23.12.2026: «wenn die Liftwand auch eine Wohnungstrennwand ist, dann soll
// die Wand 25cm sein. sonst 20cm ok. … Masse von Schacht anpassbar und es verschiebt alles rundum auch gleich. Lift und Schacht alles
// miteinander gleich setzen. Dann muss ich dies nicht zeichnen»).
// 1. Schachtwände (Beton) und Türöffnungen gehören zum Lift, in jedem Geschoss von/bis. Es sind gewöhnliche Wände mit w.li={h:Lift,s:Seite}
//    (Seite 0 Türe, 1 rechts, 2 hinten, 3 links), darum rechnen Räume, Schnitt, 3D, Listen und Mengen sie von selbst mit.
// 2. Steht an einer Seite schon eine Wand bündig, dient sie als Schachtwand (keine doppelte). Beim Setzen und Ziehen rastet der Schacht daran ein.
// 3. Stärke 20 cm; 25 cm, wo in einem Geschoss eine Wohnung anstösst (nur Mehrfamilienhaus). Eine Seite ist über alle Geschosse gleich stark.
// 4. Neue Schachtmasse: angrenzende Innenwände und Räume gehen mit, in allen Geschossen. Aussenwände bleiben stehen, der Schacht wächst auf
//    die andere Seite; sind beide Seiten Aussenwände, bleibt das alte Mass mit Meldung.
// Felder am Lift: sch 1 = Schacht automatisch, sz = Stand nach dem letzten Abgleich {p,rot,mir,w,d,t:[4],zw}.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,A=C.aussen;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const r9=v=>Math.round(v*1e9)/1e9,EPS=1e-4,NORM=.2,TRENN=.25,TUERH=2,FL=.015;
const SN=['Türseite','rechts','hinten','links'];
const alle=()=>(C.M.symb||[]).filter(e=>e.s==='lift'&&e.p&&e.sch&&!e.weg);
const own=(e,lv,s)=>C.M.walls.filter(w=>w.li&&w.li.h===e.id&&(lv==null||w.lv===lv)&&(s==null||w.li.s===s));
const typ=t=>'IC'+Math.round(t*100),aussenwand=w=>!w.li&&C.stummel.aussen(w);

/* ---------- Seiten des Schachts: Innenfläche a→b, Richtung u, nach aussen n ---------- */
function seiten(e){const X=Z.symXf(e),[w,d]=Z.symSize(e),c=X([w/2,d/2]);
 return[[[0,d],[w,d]],[[w,d],[w,0]],[[w,0],[0,0]],[[0,0],[0,d]]].map(([p,q])=>{const a=X(p),b=X(q),u=nrm(sub(b,a));let n=[-u[1],u[0]];if(dot(sub(a,c),n)<0)n=mul(n,-1);return{a,b,u,n,L:len(sub(b,a)),m:mul(add(a,b),.5)}})}
// Lage einer Wand zur Seite S: Abstand der zugewandten Fläche (g, + = Luft zwischen Schacht und Wand), Achse, Überdeckung
function zur(w,S){if(w.arc||w.bg||w.ab)return null;const I=C.info(w);if(I.L<.05||Math.abs(cr(I.u,S.u))>.005)return null;const n=I.ly.length,sg=dot(I.n,S.n)>0?1:-1,h=dot(sub(I.a,S.a),S.n),f=[h+sg*I.d[0],h+sg*I.d[n]],
 x0=dot(sub(I.a,S.a),S.u),x1=dot(sub(I.b,S.a),S.u),lo=Math.min(x0,x1),hi=Math.max(x0,x1);return{w,g:Math.min(...f),ax:h,T:I.T,lo,hi,ue:Math.min(hi,S.L)-Math.max(lo,0)}}
const fremde=(e,lv)=>C.M.walls.filter(w=>w.lv===lv&&!(w.li&&w.li.h===e.id));
// Bestehende Wand, die als Schachtwand dient
function geteilt(e,lv,S){let b=null;for(const w of fremde(e,lv)){const z=zur(w,S);if(z&&Math.abs(z.g)<FL&&z.ax>0&&z.ue>.85*S.L&&(!b||z.ue>b.ue))b=z}return b}

/* ---------- Wandstärke ---------- */
const GEMEIN=/treppenh|treppe|lift|aufzug|schacht|keller|estrich|wasch|trock|velo|kinderwagen|einstell|garage|technik|heizung|elektro|vorplatz|laubengang|podest|hauseingang|windfang|gemeinschaft|allgemein|hauswart|container|terrasse|balkon|sitzplatz/i;
const raum=(p,lv)=>C.M.rooms.find(r=>r.lv===lv&&r.poly&&r.poly.length>2&&C.inPoly(p,r.poly));
function wohnung(r,lv){if(!r||r.nutz==='Technik'||GEMEIN.test(r.name||''))return false;if(/^Raum \?/.test(r.name||''))return false;
 // Wo man aus dem Lift tritt, ist Erschliessung
 for(const e of alle()){const [a,b]=A.spanne(e),k=C.M.levels.findIndex(l=>l.id===lv);if(k<a||k>b)continue;const S=seiten(e);for(const s of e.zw?[0,2]:[0])if(raum(add(tuerMitte(e,s),mul(S[s].n,.7)),lv)===r)return false}return true}
function tuerMitte(e,s){const X=Z.symXf(e),[w,d]=Z.symSize(e),kb=+e.kb||1.1,m=Math.max(.02,w-kb-.1)+kb/2;return X([m,s?0:d])}
function staerken(e){const o=[NORM,NORM,NORM,NORM];if(((C.M.pruef||{}).typ)!=='mfh')return o;const S=seiten(e),[a,b]=A.spanne(e);
 for(let k=a;k<=b;k++){const lv=C.M.levels[k].id;S.forEach((q,s)=>{if(o[s]===TRENN)return;for(const t of [.15,.5,.85])if(wohnung(raum(add(add(q.a,mul(q.u,q.L*t)),mul(q.n,.4)),lv),lv)){o[s]=TRENN;return}})}
 return o}

/* ---------- Neue Masse: Umgebung nachführen ---------- */
const stand=e=>{const [w,d]=Z.symSize(e);return{p:e.p.slice(),rot:e.rot||0,mir:!!e.mir,w,d,t:e.sz&&e.sz.t,zw:e.zw?1:0}};
const wie=(e,z)=>({id:e.id,s:'lift',lv:e.lv,lv1:e.lv1,kb:e.kb,kt:e.kt,p:z.p,rot:z.rot,mir:z.mir,w:z.w,d:z.d,zw:z.zw,sz:z});
let MELD='';
// Von Hand verschobene Schachtwand = neues Schachtmass
function vonHand(e){const z=e.sz,S=seiten(wie(e,z));for(const w of own(e,C.M.cur)){const q=S[w.li.s],h=dot(sub(mul(add(w.a,w.b),.5),q.a),q.n),dl=h-z.t[w.li.s]/2;if(Math.abs(dl)<.002||Math.abs(dl)>3)continue;
  if(Math.abs(cr(nrm(sub(w.b,w.a)),q.u))>.01)continue;const k=w.li.s%2?'w':'d',v=r9(z[k]+dl);if(v<.9)continue;e[k]=v;e.p=add(e.p,mul(q.n,dl/2)).map(r9);return}}
function nachfuehren(e){const z=e.sz;if(!z||!z.t)return;if(z.w===e.w&&z.d===e.d&&len(sub(z.p,e.p))<1e-7&&z.rot===(e.rot||0)&&z.mir===!!e.mir)vonHand(e);
 const [w,d]=Z.symSize(e);if((Math.abs(w-z.w)<EPS&&Math.abs(d-z.d)<EPS&&z.t.every((t,i)=>t===e.sz.tn?.[i]||!e.sz.tn))||z.rot!==(e.rot||0)||z.mir!==!!e.mir)return;
 const alt=wie(e,z),S0=seiten(alt),[a,b]=A.spanne(e),V=C.M.levels.slice(a,b+1).map(l=>l.id);
 // Aussenwände bleiben stehen
 const fest=S0.map(q=>V.some(lv=>{const g=geteilt(alt,lv,q);return g&&aussenwand(g.w)}));
 for(const [k,i,j] of [['w',1,3],['d',0,2]]){const v=k==='w'?w:d;if(Math.abs(v-z[k])<EPS||!fest[i]&&!fest[j])continue;
  if(fest[i]&&fest[j]){const S1=seiten(e),m=dot(sub(mul(add(S0[i].m,S0[j].m),.5),mul(add(S1[i].m,S1[j].m),.5)),S0[i].n);e[k]=z[k];e.p=add(e.p,mul(S0[i].n,m)).map(r9);MELD='Schacht steht zwischen zwei Aussenwänden: Mass bleibt. Zuerst die Aussenwand versetzen.';continue}
  const s=fest[i]?i:j,S1=seiten(e);e.p=add(e.p,mul(S0[s].n,dot(sub(S0[s].a,S1[s].a),S0[s].n))).map(r9)}
 const S1=seiten(e),tn=e.sz.tn||z.t;
 for(const lv of V)for(let s=0;s<4;s++){const q=S0[s],di=dot(sub(S1[s].a,q.a),q.n),g=geteilt(alt,lv,q),mit=[];let dl;
  if(g){if(aussenwand(g.w))continue;dl=di;mit.push(g.w)}
  else{dl=di+(tn[s]-z.t[s])/2;const ow=own(e,lv,s);mit.push(...ow);
   // Innenwand in der Flucht der Schachtwand, an der Schachtecke angeschlossen
   for(const x of fremde(e,lv)){if(aussenwand(x))continue;const y=zur(x,q);if(!y||Math.abs(y.ax-z.t[s]/2)>.04)continue;const am=v=>Math.abs(v)<.32||Math.abs(v-q.L)<.32;if((am(y.lo)||am(y.hi))&&y.ue<.32)mit.push(x)}}
  if(Math.abs(dl)<EPS||!mit.length)continue;
  const dv=mul(q.n,dl),M0=new Map();for(const x of C.M.walls)M0.set(x.id,{a:x.a.slice(),b:x.b.slice(),m:mit.includes(x)});
  // Lage der eigenen Wand vor der Änderung (von Hand verschoben ist sie schon am neuen Ort)
  for(const x of mit)if(x.li&&x.li.h===e.id){const l=soll(alt,lv,s,z.t);M0.set(x.id,{a:l[0],b:l[1],m:true})}
  const vorher=new Map(mit.map(x=>[x.id,{a:x.a.slice(),b:x.b.slice()}]));for(const x of mit){const o=M0.get(x.id);x.a=add(o.a,dv).map(r9);x.b=add(o.b,dv).map(r9)}
  const L=C.schieben6.folgen(mit.map(x=>x.id),M0,dv);
  for(const f of L){const x=f.w;if(x.li&&x.li.h===e.id)continue;const o=M0.get(x.id),a0=(o.m?add(o.a,dv):x.a.slice());if(aussenwand(x)&&!o.m&&f.P&&len(sub(f.P,x[f.k]))>1e-6&&Math.abs(cr(nrm(sub(x.b,x.a)),q.u))<.05)continue;
   x[f.k]=f.P.map(r9);if(f.k==='a'){const da=dot(sub(x.a,a0),nrm(sub(x.b,x.a)));if(Math.abs(da)>1e-9)for(const op of C.M.open)if(op.wall===x.id)op.t-=da}}
  if(vorher.size)GEAENDERT.add(lv)}}

/* ---------- Abgleich: Wände und Türöffnungen ---------- */
let GEAENDERT=new Set();
// Achse der Schachtwand s; Enden auf den Achsen der Nachbarseiten
function soll(e,lv,s,t){const S=seiten(e),q=S[s],ax=k=>{const g=geteilt(e,lv,S[k]);return g?g.ax:t[k]/2};const vor=(s+3)%4,nach=(s+1)%4,h=ax(s);
 return[add(add(q.a,mul(q.n,h)),mul(S[vor].n,ax(vor))),add(add(q.b,mul(q.n,h)),mul(S[nach].n,ax(nach)))].map(p=>p.map(r9))}
function oeffnung(e,lv,s,w){let o=C.M.open.find(o=>o.li&&o.li.h===e.id&&o.li.s===s&&o.li.lv===lv);const I=C.info(w),t=dot(sub(tuerMitte(e,s),I.a),I.u),b=+e.tb||Math.min(.9,(+e.kb||1.1)-.1);
 if(!o){o={id:C.nid('T'),kind:'tuer',wall:w.id,tpl:'frei',art:'durchbruch',t,w:b,h:TUERH,sill:0,mat:'Metall',lage:'mw',hinge:'l',swing:'in',li:{h:e.id,s,lv}};if(e.ph)o.ph=e.ph;C.M.open.push(o)}
 o.wall=w.id;o.t=t;o.w=b;return o}
function einer(e){const V=C.M.levels,[a,b]=A.spanne(e),ids=V.slice(a,b+1).map(l=>l.id),t=staerken(e);
 if(e.sz)e.sz.tn=t;nachfuehren(e);for(const lv of ids)verstaerken(e,lv,t);const S=seiten(e),bleibt=new Set(),oef=new Set();
 for(const lv of ids){
  // Innenwand, die nur ein Stück weit auf der Schachtwand liegt: bis zur Schachtecke kürzen statt doppelt zeichnen
  S.forEach((q,s)=>{if(geteilt(e,lv,q))return;for(const w of fremde(e,lv)){if(w.li||aussenwand(w))continue;const z=zur(w,q);if(!z||z.ax<=0||z.g>.12||z.ax>.35||z.ue<.05)continue;const ka=dot(sub(w.a,q.a),q.u)<dot(sub(w.b,q.a),q.u);
    if(z.lo<-.05&&z.hi<q.L-.02){const k=ka?'b':'a',x=soll(e,lv,s,t)[0];kuerze(w,k,x)}else if(z.hi>q.L+.05&&z.lo>.02){const k=ka?'a':'b',x=soll(e,lv,s,t)[1];kuerze(w,k,x)}}});
  for(let s=0;s<4;s++){const g=geteilt(e,lv,S[s]);let w;
   if(g)w=g.w;
   else{const L=soll(e,lv,s,t),da=own(e,lv,s);w=da[0];if(!w){w={id:C.nid('W'),lv,a:L[0],b:L[1],type:typ(t[s]),li:{h:e.id,s}};if(e.ph)w.ph=e.ph;C.M.walls.push(w);GEAENDERT.add(lv)}
    else{if(len(sub(w.a,L[0]))>1e-7||len(sub(w.b,L[1]))>1e-7||w.type!==typ(t[s]))GEAENDERT.add(lv);w.a=L[0];w.b=L[1];w.type=typ(t[s]);if(e.ph&&w.ph!==e.ph)w.ph=e.ph}bleibt.add(w.id)}
   if(s===0||s===2&&e.zw)oef.add(oeffnung(e,lv,s,w).id)}}
 const weg=new Set(C.M.walls.filter(w=>w.li&&w.li.h===e.id&&!bleibt.has(w.id)).map(w=>w.id));
 if(weg.size)C.M.walls=C.M.walls.filter(w=>!weg.has(w.id)||(GEAENDERT.add(w.lv),false));
 C.M.open=C.M.open.filter(o=>o.li&&o.li.h===e.id?oef.has(o.id):!weg.has(o.wall));
 e.sz=stand(e);e.sz.t=t;delete e.sz.tn}
// Mitbenutzte Innenwand aus Beton ist zu dünn (Wohnungstrennwand 20 statt 25 cm): stärker, die Fläche im Schacht bleibt
function verstaerken(e,lv,t){seiten(e).forEach((q,s)=>{const g=geteilt(e,lv,q);if(!g||g.w.li||aussenwand(g.w)||!/^IC\d+$|^IW20$/.test(g.w.type)||g.T>=t[s]-.005)return;const w=g.w,dv=mul(q.n,(t[s]-g.T)/2),M0=new Map();for(const x of C.M.walls)M0.set(x.id,{a:x.a.slice(),b:x.b.slice(),m:x===w});
 w.a=add(w.a,dv).map(r9);w.b=add(w.b,dv).map(r9);for(const f of C.schieben6.folgen([w.id],M0,dv)){const x=f.w,a0=x.a.slice();x[f.k]=f.P.map(r9);if(f.k==='a'){const da=dot(sub(x.a,a0),nrm(sub(x.b,x.a)));if(Math.abs(da)>1e-9)for(const op of C.M.open)if(op.wall===x.id)op.t-=da}}
 w.type=typ(t[s]);GEAENDERT.add(lv);MELD='Wohnungstrennwand am Lift auf '+Math.round(t[s]*100)+' cm Beton verstärkt.'})}
function kuerze(w,k,x){const u=nrm(sub(w.b,w.a)),p=add(w.a,mul(u,dot(sub(x,w.a),u))).map(r9);if(k==='a'){const da=dot(sub(p,w.a),u);for(const o of C.M.open)if(o.wall===w.id)o.t-=da}w[k]=p;GEAENDERT.add(w.lv)}
// Geschoss kopiert: der mitkopierte Lift am gleichen Ort verlängert den bestehenden
function verschmelzen(){const L=alle();for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(b.weg||a.weg||len(sub(a.p,b.p))>.01||(a.rot||0)!==(b.rot||0))continue;const [a0,a1]=A.spanne(a),[b0,b1]=A.spanne(b);if(b0>a1+1||a0>b1+1)continue;
  a.lv=C.M.levels[Math.min(a0,b0)].id;a.lv1=C.M.levels[Math.max(a1,b1)].id;b.weg=1}
 if(C.M.symb.some(e=>e.s==='lift'&&e.weg))C.M.symb=C.M.symb.filter(e=>!(e.s==='lift'&&e.weg))}
function abgleich(){const M=C.M;if(!M||!M.walls||!M.symb)return;GEAENDERT=new Set();const L=alle(),hat=M.walls.some(w=>w.li)||M.open.some(o=>o.li);if(!L.length&&!hat)return;
 verschmelzen();const da=new Map(alle().map(e=>[e.id,e]));
 for(const e of da.values()){if(e.ab){for(const w of own(e))w.ab=e.ab;for(const o of M.open)if(o.li&&o.li.h===e.id)o.ab=e.ab;continue}einer(e)}
 // Lift gelöscht: Schacht mit ihm; Schacht «von Hand»: Wände bleiben als gewöhnliche Wände
 const frei=new Set(M.symb.filter(e=>e.s==='lift'&&!e.sch).map(e=>e.id));for(const x of [...M.walls,...M.open])if(x.li&&frei.has(x.li.h))delete x.li;
 if(M.walls.some(w=>w.li&&!da.has(w.li.h))){const g=new Set(M.walls.filter(w=>w.li&&!da.has(w.li.h)).map(w=>(GEAENDERT.add(w.lv),w.id)));M.walls=M.walls.filter(w=>!g.has(w.id));M.open=M.open.filter(o=>!g.has(o.wall))}
 if(M.open.some(o=>o.li&&!da.has(o.li.h)))M.open=M.open.filter(o=>!o.li||da.has(o.li.h));
 if(MELD){const m=MELD;MELD='';setTimeout(()=>C.say(m),0)}}
// Vor allen anderen Abgleichen (Räume folgen den Wänden), und am Schluss nochmals, wenn ein neuer Raumname die Stärke ändert
const vorn=()=>{try{abgleich()}catch(x){console.warn('liftschacht',x)}};
const benennen=()=>{for(const r of C.M.rooms)if(!r.nameFix&&r.name!=='Lift'&&r.poly&&r.poly.length>2){let v=null;for(const f of H.raumVorschlag||[])if((v=f(r)))break;if(v==='Lift')Object.assign(r,{name0:r.name0||r.name,nutz0:r.nutz0||r.nutz,name:'Lift',nameAuto:'Lift',nutz:'Verkehr',nutzAuto:'Verkehr'})}};
const hinten=()=>{try{if(alle().length)benennen();const L=alle().filter(e=>!e.ab&&e.sz&&e.sz.t&&staerken(e).some((t,i)=>t!==e.sz.t[i]));if(!L.length)return;abgleich();if(GEAENDERT.size&&C.raum5&&C.raum5.aktiv){C.raum5.lauf([...GEAENDERT]);benennen()}}catch(x){console.warn('liftschacht',x)}};
const reihen=()=>{const V=H.vorCommit;for(const f of [vorn,hinten]){const i=V.indexOf(f);if(i>=0)V.splice(i,1)}V.unshift(vorn);V.push(hinten)};
H.vorCommit=H.vorCommit||[];reihen();H.start.push(reihen);

/* ---------- Setzen und Ziehen: an bestehenden Wänden einrasten ---------- */
(H.symPlaceNach=H.symPlaceNach||[]).push((p,o,res)=>{if(o.s!=='lift'||o.free||o.ign&&!o.ign.sch)return;const e={id:o.ign?o.ign.id:undefined,s:'lift',p:res.p,rot:res.rot||0,mir:!!o.mir,w:o.ign?o.w:undefined,d:o.ign?o.d:undefined};
 const S=seiten(e),W=fremde({id:o.ign?o.ign.id:'–'},C.M.cur),best=[null,null];
 S.forEach((q,s)=>{for(const w of W){const z=zur(w,q);if(!z||z.ax<0||z.g<-.12||z.g>.32||z.ue<.3*q.L)continue;const b=best[s%2];if(!b||Math.abs(z.g)<Math.abs(b.g))best[s%2]={g:z.g,n:q.n}}});
 for(const b of best)if(b)res.p=add(res.p,mul(b.n,b.g));if(best[0]||best[1]){res.p=res.p.map(r9);res.lab='Schacht an der Wand'}});

/* ---------- Eigenschaften ---------- */
H.propsAdd.push((el,id)=>{if(!el||!id)return'';if(el.li)return`<p class="sub">Gehört zum Lift (${SN[el.li.s]}). Stärke und Lage folgen dem Schacht: 20 cm, an einer Wohnung 25 cm. Wand ziehen ändert das Schachtmass.</p>`;
 if(el.s!=='lift')return'';const t=el.sch&&el.sz&&el.sz.t;return`<div class="row"><label>Schachtwände</label><select data-liftsw="1"><option value="1"${el.sch?' selected':''}>automatisch</option><option value=""${el.sch?'':' selected'}>von Hand</option></select></div>`+(t?`<p class="sub">Beton ${SN.map((n,i)=>n+' '+Math.round(t[i]*100)).join(', ')} cm. Bestehende Wände werden mitbenutzt.</p>`:'')});
document.addEventListener('change',ev=>{const t=ev.target;if(!t.dataset||!t.dataset.liftsw||!t.closest('#props'))return;const e=C.sel&&C.findAny(C.sel);if(!e||e.s!=='lift')return;if(t.value)e.sch=1;else{delete e.sch;delete e.sz}C.commit();C.renderProps()});

/* ---------- Prüfung ---------- */
H.checks.push(()=>{const o=[];for(const e of alle()){if(e.ab)continue;const [a,b]=A.spanne(e),S=seiten(e);let kreuz=0,loch=new Set();const luft=new Set(),dick=new Set();
 for(let k=a;k<=b;k++){const l=C.M.levels[k],lv=l.id;
  for(const w of fremde(e,lv)){if(w.ab||w.arc)continue;const I=C.info(w);let in_=0;for(let i=1;i<20;i++){const p=add(I.a,mul(I.u,I.L*i/20));if(S.every(q=>dot(sub(p,q.a),q.n)<-.03))in_++}if(in_)kreuz++}
  const hat=C.M.rooms.some(r=>r.lv===lv&&r.name!=='Lift');
  S.forEach((q,s)=>{const g=geteilt(e,lv,q);if(g){for(const x of C.M.open)if(x.wall===g.w.id&&!x.li&&!x.ab){const I=C.info(g.w),m=dot(sub(add(I.a,mul(I.u,x.t)),q.a),q.u);if(m>-x.w/2+.01&&m<q.L+x.w/2-.01)loch.add(`${x.kind==='tuer'?'Türe':'Fenster'} ${l.name}`)}
     if(e.sz&&g.T<e.sz.t[s]-.005&&!aussenwand(g.w))dick.add(`${l.name} ${SN[s]} (${Math.round(g.T*1000)/10} statt ${Math.round(e.sz.t[s]*100)} cm)`)}
   else if(hat&&l.z>-.5&&![.15,.5,.85].some(t=>raum(add(add(q.a,mul(q.u,q.L*t)),mul(q.n,.5)),lv)))luft.add(SN[s])})}
 if(loch.size)o.push(['f',`Lift: ${[...loch].join(', ')} führt in den Schacht. Öffnung oder Lift versetzen.`,e.id,'']);
 if(kreuz)o.push(['f','Lift: Eine Wand läuft durch den Schacht. Wand kürzen oder Lift versetzen.',e.id,'']);
 if(luft.size)o.push(['w',`Lift: Schachtwand ${[...luft].join(', ')} liegt an der Aussenluft und ist nicht gedämmt. Lift an die Aussenwand schieben.`,e.id,'']);
 if(dick.size)o.push(['w',`Lift: Die mitbenutzte Wand ist dünner als die Schachtwand: ${[...dick].join('; ')}.`,e.id,'Bürostandard'])}return o});

C.liftschacht={seiten,staerken,geteilt,abgleich,own,
 // Wandstärke je Seite im Geschoss k (auch mitbenutzte Wand)
 // (Aussenwand: bis zur äusseren Fläche des Kerns, ohne Dämmung)
 dicke(e,k){const lv=C.M.levels[k]&&C.M.levels[k].id,S=seiten(e);return S.map((q,s)=>{const g=e.sch&&lv&&geteilt(e,lv,q);if(!g)return e.sch&&e.sz&&e.sz.t?e.sz.t[s]:null;const I=C.info(g.w),sg=dot(I.n,q.n)>0?1:-1,h=dot(sub(I.a,q.a),q.n);return I.core<0?g.T:Math.max(h+sg*I.d[I.core],h+sg*I.d[I.core+1])})}};
