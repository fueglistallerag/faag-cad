// mod:treppenwand – Treppenwand ohne Absatz (Christian 23.12.2026: «Schnitt durch Beton im UG und Backstein im EG entlang einer
// Treppe gibt einen Absatz, welchen wir nicht wollen. Dort kommt eine Fehlermeldung. Wand aufdoppeln oder auch Beton oder Backstein
// 25 cm machen»).
// · Prüfung: Wand im unteren und Wand im oberen Geschoss laufen parallel an derselben Treppe entlang, verschieden stark, Gegenseite
//   (meist aussen) bündig, Flächen zur Treppe nicht bündig → Meldung «Absatz x cm an der Treppenwand».
// · Schnellkorrektur (Prüfliste und Eigenschaften der Wand), immer an der Wand, die zurückspringt bzw. vorsteht:
//   «Backstein/Beton N cm» (dünnere Wand dicker, Backstein nur in Steinstärken, nie aufgedoppelt; Beton auch «Aufdoppeln» an der Wand),
//   «Kern auf N cm» der dickeren Wand (dünner, nur wenn tragend genug: Beton ≥ 18 cm, Mauerwerk ≥ 12.5 cm).
//   Die Gegenseite der Wand (meist die Aussenseite) bleibt, wo sie ist; der Typ wird als Projekttyp abgeleitet.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cm1=v=>String(Math.round(v*1000)/10),MATN={beton:'Beton',mauer:'Backstein'};
const tragend=(m,t)=>m==='beton'?t>=.18-1e-6:m==='mauer'?t>=.125-1e-6:true;

// Fläche einer Wand auf der Seite s (+1 = +n): Abstand von der Achse
const face=(I,s)=>s>0?Math.max(...I.d):Math.min(...I.d);
// Ausdehnung eines Polygons in Wandkoordinaten
function ext(I,P){let a0=1e9,a1=-1e9,d0=1e9,d1=-1e9;for(const q of P){const r=sub(q,I.a),a=dot(r,I.u),d=dot(r,I.n);a0=Math.min(a0,a);a1=Math.max(a1,a);d0=Math.min(d0,d);d1=Math.max(d1,d)}return{a0,a1,d0,d1}}
// Seite, auf der die Treppe an der Wand liegt (±1), oder 0
function seite(I,P){const e=ext(I,P),o=Math.min(I.L,e.a1)-Math.max(0,e.a0);if(o<.3)return 0;
 if(e.d0>=face(I,1)-.02&&e.d0-face(I,1)<.15)return 1;if(e.d1<=face(I,-1)+.02&&face(I,-1)-e.d1<.15)return -1;return 0}

function absaetze(){const M=C.M,out=[];try{C.joints()}catch(_){}
 for(const st of M.stairs||[]){const li=M.levels.findIndex(l=>l.id===st.lv);if(li<0||!M.levels[li+1])continue;const hi=M.levels[li+1];let P;try{P=C.stairGeo(st).poly}catch(_){continue}
  for(const w of M.walls){if(w.lv!==st.lv||w.ab||w.arc)continue;const I=C.infC.get(w.id);if(!I)continue;const s=seite(I,P);if(!s)continue;
   for(const x of M.walls){if(x.lv!==hi.id||x.ab||x.arc)continue;const J=C.infC.get(x.id);if(!J||Math.abs(dot(I.u,J.u))<.999)continue;
    // gleiche Flucht (Achsen nahe), Überlappung entlang der Treppe
    const dJ=dot(sub(J.a,I.a),I.n);if(Math.abs(dJ)>.3)continue;const e=ext(I,P),j0=dot(sub(J.a,I.a),I.u),j1=dot(sub(J.b,I.a),I.u);
    const ov=Math.min(I.L,e.a1,Math.max(j0,j1))-Math.max(0,e.a0,Math.min(j0,j1));if(ov<.3)continue;
    const sJ=s*Math.sign(dot(I.n,J.n)),fw=s*face(I,s);// Abstand der Flächen von der Achse von w, positiv zur Treppe
    const fxx=s*(dJ+face(J,sJ)*Math.sign(dot(I.n,J.n)));const off=fxx-fw;if(Math.abs(off)<=.005)continue;
    // nur der Fall Material-/Stärkenwechsel: Gegenseite (meist aussen) bündig, die Wände verschieden stark; versetzte gleiche Wände prüft mod:wandanschluss
    const gw=-s*face(I,-s),gx=-s*(dJ+face(J,-sJ)*Math.sign(dot(I.n,J.n)));if(Math.abs(gw-gx)>.01||Math.abs(I.T-J.T)<.005)continue;
    out.push({st,w,x,I,J,s,sJ,off,lo:M.levels[li],hi})}}}
 return out}

const RX=/Absatz .* an der Treppenwand/;
let LAST=new Map();
H.checks.push(()=>{const o=[];LAST=new Map();try{for(const r of absaetze()){const zur=r.off>0?r.w:r.x,vor=r.off>0?r.x:r.w;LAST.set(zur.id,r);LAST.set(vor.id,r);
  const n=(w,I)=>`${(C.WT[w.type]||{}).kurz||w.type}`;
  o.push(['w',`${r.lo.name}/${r.hi.name}: Absatz ${cm1(Math.abs(r.off))} cm an der Treppenwand – ${r.w.id} (${n(r.w)}) und ${r.x.id} (${n(r.x)}) darüber sind zur Treppe nicht bündig. Breiteren Backstein bzw. dickeren Beton wählen.`,zur.id,'Werkplan (Treppe)'])}}catch(e){console.warn('treppenwand',e)}return o});

// Typ der Wand ändern, Gegenseite bleibt fest
function kernI(ly){let k=-1,b=-1;ly.forEach((l,i)=>{if((l[0]==='beton'||l[0]==='mauer')&&+l[1]>b){b=+l[1];k=i}});return k}
function setLy(w,s,ly,was){const M=C.M,I=C.infC.get(w.id),old=C.WT[w.type];if(!I||!old)return false;const gegen=face(I,-s);
 const T=ly.reduce((a,l)=>a+(+l[1]),0),kern=ly[kernI(ly)]||ly[0],aw=ly.some(l=>l[0]==='daemm');
 const k2=(w.type.replace(/~.*$/,''))+'~'+ly.map(l=>l[0][0]+Math.round(l[1]*1000)).join('');
 if(!C.WT[k2]){const d=C.typen&&C.typen.get(w.type);const def=Object.assign({},d?JSON.parse(JSON.stringify(d)):{cat:'wand',gr:old.gr||(aw?'aussen':'innen'),putz:(old.putz||[0,0]).slice()},
   {k:k2,ly:ly.map(l=>l.slice()),kurz:(aw?'AW ':'IW ')+cm1(T)+' '+(kern[0]==='beton'?'BE':'BA'),name:(old.name||w.type)+' – '+was});
  // Baukasten (def.bk) und Name müssen die neue Stärke tragen, sonst zeigt der Baukasten die alte
  const kt=+kern[1],kn=(MATN[kern[0]]||kern[0])+' '+cm1(kt),n0=String(old.name||w.type).replace(/ – (Backstein|Beton|aufgedoppelt) [\d.]+(?= – |$)/g,'');if(def.bk&&def.bk.k===kern[0])def.bk.d=kt;
  const n1=n0.replace(/(Backstein|Beton) \d+(?:[.,]\d+)?/,kn);def.name=/^(Backstein|Beton) /.test(was)?(n1.includes(kn)?n1:n1+' – '+kn):n0+' – '+was;
  if(!M.typen)M.typen={};M.typen[k2]=def;if(C.typen)C.typen.sync();if(!C.WT[k2])C.WT[k2]={name:def.name,kurz:def.kurz,layers:def.ly.map(l=>l.slice()),putz:def.putz.slice(),gr:def.gr,ty:1}}
 w.type=k2;C.joints();const J=C.infC.get(w.id);const dx=gegen-face(J,-s);if(Math.abs(dx)>1e-6){C.sockel.quer(w,dx);C.joints();C.refitRooms=true}return true}
// Backstein gibt es nur in ganzen Steinstärken und nie aufgedoppelt (Christian 26.12.2026: «Es gibt keine Backsteinaufdoppelung. Dann ist es
// einfach ein breiterer Backstein»). Beton geht in jeder Stärke.
const STEIN=[.125,.15,.175,.2,.25],stein=(m,t)=>m!=='mauer'||STEIN.some(x=>Math.abs(x-t)<.0015);
// Kern mit direkt anliegenden Schichten aus demselben Material (alte Aufdoppelung) als eine Schicht
function eins(ly){const k=kernI(ly);if(k<0)return ly;const m=ly[k][0];let a=k,b=k;while(a>0&&ly[a-1][0]===m)a--;while(b<ly.length-1&&ly[b+1][0]===m)b++;if(a===b)return ly;
 const t=Math.round(ly.slice(a,b+1).reduce((s,l)=>s+(+l[1]),0)*1000)/1000;return[...ly.slice(0,a),[m,t,(MATN[m]||m)+' '+cm1(t)],...ly.slice(b+1)]}
function loesungen(id){const r=absaetze().find(q=>q.w.id===id||q.x.id===id);if(!r)return[];
 const d=Math.abs(r.off),zw=r.off>0?r.w:r.x,zI=r.off>0?r.I:r.J,zs=r.off>0?r.s:r.sJ,vw=r.off>0?r.x:r.w,vI=r.off>0?r.J:r.I,vs=r.off>0?r.sJ:r.s;
 const o=[],zl=eins(C.WT[zw.type].layers.map(l=>l.slice())),vl=eins(C.WT[vw.type].layers.map(l=>l.slice())),zk=kernI(zl),vk=kernI(vl);
 // Schicht auf der Treppenseite: Index 0 liegt auf +n (info im Kern)
 const seiteIdx=(I,s)=>s>0?0:-1;// d[0]=+T/2: erste Schicht auf +n
 if(zk>=0){const m=zl[zk][0],dd=Math.round(d*1000)/1000;
  if(m!=='mauer')o.push({k:'auf',t:`Aufdoppeln: ${MATN[m]||m} ${cm1(dd)} cm`+(zw.id!==id?` (${zw.lv===r.lo.id?'Wand darunter':'Wand darüber'})`:''),f:()=>{const ly=zl.map(l=>l.slice()),L=[m,dd,(MATN[m]||m)+' '+cm1(dd)+' (Aufdoppelung)'];if(seiteIdx(zI,zs)===0)ly.unshift(L);else ly.push(L);return setLy(zw,zs,ly,'aufgedoppelt '+cm1(dd))?`${zw.id} zur Treppe um ${cm1(dd)} cm aufgedoppelt (${MATN[m]||m}). Die Treppenwand läuft bündig durch.`:null}});
  const n=Math.round((+zl[zk][1]+d)*1000)/1000;if(stein(m,n))o.push({k:'dick',t:`${MATN[m]||m} ${cm1(n)} cm statt ${cm1(+zl[zk][1])}`+(zw.id!==id?` (${zw.lv===r.lo.id?'Wand darunter':'Wand darüber'})`:''),f:()=>{const ly=zl.map(l=>l.slice());ly[zk][1]=n;ly[zk][2]=(MATN[m]||m)+' '+cm1(n);return setLy(zw,zs,ly,(MATN[m]||m)+' '+cm1(n))?`${zw.id}: ${MATN[m]||m} ${cm1(n)} cm. Die Treppenwand läuft bündig durch.`:null}})}
 if(vk>=0){const m=vl[vk][0],n=Math.round((+vl[vk][1]-d)*1000)/1000;if(n>0&&tragend(m,n)&&stein(m,n))o.push({k:'duenn',t:`${MATN[m]||m} ${cm1(n)} cm statt ${cm1(+vl[vk][1])}`+(vw.id!==id?` (${vw.lv===r.lo.id?'Wand darunter':'Wand darüber'})`:''),f:()=>{const ly=vl.map(l=>l.slice());ly[vk][1]=n;ly[vk][2]=(MATN[m]||m)+' '+cm1(n);return setLy(vw,vs,ly,(MATN[m]||m)+' '+cm1(n))?`${vw.id}: ${MATN[m]||m} ${cm1(n)} cm. Die Treppenwand läuft bündig durch.`:null}})}
 return o}
// Schnellkorrektur in der Prüfliste
const loese=k=>c=>{const L=loesungen(c[2]).find(q=>q.k===k);return L?L.f():null};
const FIX=[[RX,'Breiterer Backstein bzw. dickerer Beton',loese('dick')],[RX,'Andere Wand dünner',loese('duenn')]];
const fixAdd=()=>{if(C.hgFix)for(const f of FIX)if(!C.hgFix.includes(f))C.hgFix.push(f)};fixAdd();H.start.push(fixAdd);
if(C.pruefInfo){const v0=C.pruefInfo.vorschlag;C.pruefInfo.vorschlag=c=>RX.test(c[1])?'Für die dünnere Wand einen breiteren Backstein bzw. dickeren Beton wählen (z. B. Backstein 25 cm wie der Beton darunter); die Aussenseite bleibt.':v0(c)}
// an der angewählten Wand: Knöpfe mit genauer Beschriftung
(H.propsAdd=H.propsAdd||[]).push((el,id)=>{if(!el||!id||!C.M.walls.some(w=>w.id===id))return'';const r=absaetze().find(q=>q.w.id===id||q.x.id===id);if(!r)return'';const L=loesungen(id);if(!L.length)return'';
 return`<p class="sub" data-twab="1" style="color:#b45309"><b>Absatz ${cm1(Math.abs(r.off))} cm an der Treppenwand</b> (${C.esc(r.lo.name)}/${C.esc(r.hi.name)}). Bündig machen:</p><div class="btns">${L.map((q,i)=>`<button class="ib" data-twfix="${i}">${C.esc(q.t)}</button>`).join('')}</div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-twfix]');if(!b)return;const id=C.sel;const L=loesungen(id)[+b.dataset.twfix];if(!L)return;const m=L.f();if(m){C.commit();C.say(m)}});
C.treppenwand={absaetze,loesungen,setLy};
