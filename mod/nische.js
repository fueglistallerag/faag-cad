// mod:nische – Aussparungen, die nicht durch die Wand gehen (Christian 25.12.2026: «den Spiegelschrank kann man auch versenken … in dieser Vorwand»,
// «Bei den Duschen und Badwannen machen wir noch viele Nischen … ca. 30 auf 30 cm gross und 10-12 cm tief»).
//  · Nische = die bestehende Öffnung art:'nische' (mod/bauteile.js) mit Vorlage NI30. Sie sitzt in der Wand, geht beim Kopieren und Löschen mit ihr mit.
//  · Versenkter Spiegelschrank = Merkmal t.ein am Ausstattungsteil (mod/nassaus.js); die Aussparung folgt dem Schrank: 3 cm breiter, 3.2 cm höher,
//    Schrank steht 1.5 cm vor (Einbaurahmen im Büroplan 617 WG3-036: Schrank 60 × 74.5 × 12, Rahmen 63 × 77.7 × 10.5).
//  · Beide ergeben denselben Rücksprung für Grundriss, Ansichten, Schnitt, 3D, Platten und Mengen: von(w) = [{id,wall,t,w,h,sill,tief,seite,kast}].
//  · Was nicht geht (Vorwand zu wenig tief oder zu niedrig, Spülkasten, Armatur, Wand zu dünn), wird gemeldet; der Schrank bleibt dann vor der Wand gezeichnet.
//  · Aussenwand und Betonwand gehen mit Hinweis (597 32Z: Nische im Backstein der Aussenwand), Vorgabe bleibt die Vorwand; siehe hinweise().
// Annahmen ohne Vorlage: in der Aussenwand bleiben hinter der Nische 3 cm Mauerwerk oder Beton vor der Dämmung, hinter der Aussparung bleiben in der Vorwand 2.5 cm, Spülkasten 50 cm breit und bis 1.14 hoch, Nische bei der Wanne UK 90.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const r4=v=>Math.round(v*1e4)/1e4,cm=v=>String(Math.round(v*1000)/10),REST=.025,VOR=.015,UK={du:1.17,wa:.90},WCB=.25,WCH=1.14;
const info=w=>C.infC.get(w.id)||C.info(w),wand=id=>C.M.walls.find(w=>w.id===id);
const istAW=w=>{const T=C.WT[w.type]||{};return/^AW/.test(w.type||'')||!!T.aw||(T.layers||[]).some(l=>l[0]==='daemm')};
const vorn=(I,s)=>s==='a'?I.d[I.ly.length]:I.d[0],rein=(I,s)=>Math.sign(I.d[I.ly.length]-I.d[0])*(s==='a'?-1:1);// Lage der Fläche und Richtung in die Wand hinein, längs I.n
const plan=o=>({id:o.id,o,wall:o.wall,t:o.t,w:o.w,h:o.h,sill:o.sill||0,tief:+o.tief||.15,seite:o.seite||'i'});
/* ---------- Spiegelschrank ---------- */
function kastR(e,t){const W=C.ausst.wand(e);if(!W||!W.v)return null;const I=info(W.v),X=Z.symXf(e),[w]=Z.symSize(e);
 return{id:e.id,e,kast:1,wall:W.v.id,t:dot(sub(X([w/2+t.x,W.y]),I.a),I.u),w:r4(t.w+.03),h:r4(t.h+.032),sill:r4(t.z-.016),tief:r4(Math.max(.02,t.d-VOR)),seite:'i'}}
const schrank=e=>e&&e.ausst&&!e.ab&&e.p?C.ausst.teile(e).find(t=>t.k==='spiegel'):null;
// Grund, warum der Schrank nicht in die Vorwand passt; '' = geht
function grund(e,t){const R=kastR(e,t);return R?pruefen(R)[0]||'':'keine Vorwand dahinter'}
// Tiefe, um die der Schrank in der Wand steckt (0 = davor)
const ein=(e,t)=>t&&t.ein&&!grund(e,t)?r4(Math.max(.02,t.d-VOR)):0;
const kaesten=lv=>(C.M.symb||[]).flatMap(e=>{if(e.lv!==lv)return[];const t=schrank(e);if(!t||!t.ein||grund(e,t))return[];return[kastR(e,t)]});
const nischen=w=>C.M.open.filter(o=>o.wall===w.id&&o.art==='nische'&&!o.ab).map(plan);
const von=w=>w.ab?[]:nischen(w).concat(w.vw?kaesten(w.lv).filter(k=>k.wall===w.id):[]);
/* ---------- Prüfung ---------- */
const auf=(a,b,c,d,s=.002)=>Math.min(b,d)-Math.max(a,c)>s;
// Restdicke hinter dem Rücksprung: Aussenwand = Tragschicht bis zur Dämmung, sonst bis zur anderen Wandseite
const RESTA=.03,rest=(R,I)=>{const b=vorn(I,R.seite)+rein(I,R.seite)*R.tief;return istAW(wand(R.wall))?(I.d[I.core+1]-b)*rein(I,'i'):I.T-R.tief};
// Geht, muss aber jemand wissen (Coordinator 25.12.2026: in der Aussenwand zulassen, mit Hinweis)
function hinweise(R){const w=wand(R.wall);if(!w||w.vw||pruefen(R).length)return[];const I=info(w),L=I.ly[I.core]||[],o=[],r=cm(rest(R,I))+' cm';
 if(istAW(w))o.push('in der Aussenwand: Wärmebrücke, Restdicke dahinter '+r+' bis zur Dämmung');
 if(L[0]==='beton')o.push((istAW(w)?'':'in der Betonwand, Restdicke '+r+': ')+'mit Bauingenieur klären');return o}
function pruefen(R){const w=wand(R.wall),o=[];if(!w)return['keine Wand'];const I=info(w),a=R.t-R.w/2,b=R.t+R.w/2,z0=R.sill,z1=R.sill+R.h;
 if(w.vw){if(R.tief>I.T-REST+1e-4)o.push('die Vorwand ist mit '+cm(I.T)+' cm zu wenig tief (nötig '+cm(R.tief+REST)+' cm)')}
 else if(istAW(w)){if(R.seite==='a')o.push('Aussenseite der Aussenwand');else if(rest(R,I)<RESTA-1e-4)o.push('in der Aussenwand bliebe zu wenig vor der Dämmung ('+cm(Math.max(0,rest(R,I)))+' cm, nötig '+cm(RESTA)+' cm)')}
 else if(R.tief>I.T-.06+1e-4)o.push('die Wand ist mit '+cm(I.T)+' cm zu dünn');
 if(C.wandTief(w)&&z1>w.h-.02+1e-4)o.push((w.vw?'die Vorwand':'die Wand')+' ist mit '+C.fm(w.h)+' m zu niedrig');
 if(a<-.002||b>I.L+.002)o.push('steht über das Ende der '+(w.vw?'Vorwand':'Wand')+' hinaus');
 for(const q of C.M.open)if(q.wall===w.id&&q.id!==R.id&&!q.ab&&auf(a,b,q.t-q.w/2,q.t+q.w/2)&&auf(z0,z1,q.sill||0,(q.sill||0)+q.h))o.push('überschneidet '+(q.art==='nische'?'eine andere Nische':'eine Öffnung'));
 for(const s of C.M.symb||[]){if(s.lv!==w.lv||!s.p||s.ab)continue;const k=C.raumname.art(s);if(!/^(wc|du|wa|lv)$/.test(k))continue;const [sw]=Z.symSize(s),X=Z.symXf(s),W=C.ausst.wand(s);if(!W)continue;
  if(!R.kast&&k==='lv'){const t=schrank(s),q=t&&t.ein&&kastR(s,t);if(q&&q.wall===w.id&&auf(a,b,q.t-q.w/2,q.t+q.w/2)&&auf(z0,z1,q.sill,q.sill+q.h))o.push('überschneidet den Spiegelschrank')}
  const lg=x=>{const p=sub(X([x,W.y]),I.a);return[dot(p,I.u),Math.abs(dot(p,I.n)-vorn(I,R.seite))]};
  if(k==='wc'&&w.vw&&W.v&&W.v.id===w.id){const [t]=lg(sw/2);if(auf(a,b,t-WCB,t+WCB)&&z0<WCH)o.push('dort sitzt der Spülkasten')}
  if(k==='du'||k==='wa'){const A=(s.ausst||[]).find(t=>t.k==='arm');if(!A)continue;const [t,d]=A.r!=null?(p=>[dot(p,I.u),Math.abs(dot(p,I.n)-vorn(I,R.seite))])(sub(X([A.x,A.y]),I.a)):lg(sw/2+A.x);if(d<.06&&auf(a,b,t-A.w/2,t+A.w/2)&&auf(z0,z1,A.z-.1,A.z+(k==='du'?A.h:.05)))o.push('dort ist die Armatur')}}
 return[...new Set(o)]}
/* ---------- Lage zu Raum und Apparat ---------- */
// Rücksprünge an einer Raumkante k {a,b,u,d,L}: p0/p1 auf der Wandfläche
function anKante(lv,k){const o=[];for(const w of C.M.walls){if(w.lv!==lv||w.ab)continue;const A=von(w);if(!A.length)continue;const I=info(w);for(const R of A){const n=mul(I.n,rein(I,R.seite));if(dot(n,k.d)<.99)continue;
  const p=[-1,1].map(e=>C.pt(I,R.t+e*R.w/2,vorn(I,R.seite))),s=p.map(q=>dot(sub(q,k.a),k.u));if(Math.abs(dot(sub(p[0],k.a),k.d))>.03||(s[0]+s[1])/2<0||(s[0]+s[1])/2>k.L)continue;if(s[0]>s[1])p.reverse();o.push({R,w,I,k,p0:p[0],p1:p[1]})}}return o}
const kanten=r=>C.z20.kanten(C.z20.sauber(r.poly));
const imRaum=r=>kanten(r).flatMap(k=>anKante(r.lv,k));
const mitte=R=>{const I=info(wand(R.wall));return C.pt(I,R.t,vorn(I,R.seite)-rein(I,R.seite)*.1)};
// Nischen, die sich zu dieser Dusche oder Wanne öffnen
function beiApparat(e){const G=Z.geoS(e).box;return G?C.M.open.filter(o=>o.art==='nische'&&!o.ab&&(wand(o.wall)||{}).lv===e.lv).filter(o=>C.inPoly(mitte(plan(o)),G)):[]}
const imBad=o=>{const w=wand(o.wall);return!!w&&(!!w.vw||(C.M.symb||[]).some(e=>e.lv===w.lv&&e.p&&!e.ab&&/^(du|wa)$/.test(C.raumname.art(e))&&(b=>b&&C.inPoly(mitte(plan(o)),b))(Z.geoS(e).box)))};
/* ---------- Fugenraster ---------- */
let RV=-1,RM=null,RP=new Map();
function flaechen(lv){if(RV!==C.VER||RM!==C.M){RP=new Map();RV=C.VER;RM=C.M}if(!RP.has(lv)){const A=C.blatt3d&&C.blatt3d.art('nz');RP.set(lv,A?(C.M.nz||[]).flatMap(E=>{const O=A.ort(E.id);return O&&O.lv===lv?O.flaechen.filter(t=>!t.putz&&!t.sok&&(t.Z.length||t.V.length)):[]}):[])}return RP.get(lv)}
// Kanten der Nische auf die nächste Fuge ziehen; tol = [quer, Höhe]
function einrasten(R,tol){const w=wand(R.wall),I=info(w),n=mul(I.n,rein(I,R.seite)),p=C.pt(I,R.t,vorn(I,R.seite)),T=flaechen(w.lv).find(t=>{if(dot(t.d,n)<.99||Math.abs(dot(sub(p,t.a),t.d))>.03)return false;const x=dot(sub(p,t.a),t.r);return x>t.x0&&x<t.x1});if(!T)return R;
 const nah=(F,A,l)=>{let b=null;for(const f of F)for(const a of A){const d=f-a;if(Math.abs(d)<=l&&(b===null||Math.abs(d)<Math.abs(b)-1e-6))b=d}return b||0},dz=nah(T.Z,[R.sill,R.sill+R.h],tol[1]),x=dot(sub(p,T.a),T.r),z=R.sill+dz+R.h/2,
  dx=nah(T.V.filter(v=>z>v[1]-.01&&z<v[2]+.01).map(v=>v[0]),[x-R.w/2,x+R.w/2],tol[0]);return{...R,sill:r4(R.sill+dz),t:R.t+dx*dot(T.r,I.u)}}
/* ---------- Vorschlag und Setzen ---------- */
function vorschlag(e){C.joints();const G=Z.geoS(e).box,k=C.raumname.art(e),A=(e.ausst||[]).find(t=>t.k==='arm'),[sw]=Z.symSize(e),X=Z.symXf(e),W=C.ausst.wand(e),pa=X(A&&A.r!=null?[A.x,A.y]:[sw/2+(A?A.x:0),W?W.y:0]),O=[],nein=new Set();
 for(const w of C.M.walls){if(w.lv!==e.lv||w.ab||w.arc)continue;const I=info(w);for(const s of ['i','a']){const f=vorn(I,s),q=rein(I,s),h=G.map(p=>-(dot(sub(p,I.a),I.n)-f)*q),t=G.map(p=>dot(sub(p,I.a),I.u));if(Math.min(...h)>.12||Math.min(...h)<-.2||(h[0]+h[1]+h[2]+h[3])/4<.1)continue;
   const g=[0,1,2,3].filter(i=>h[i]<Math.min(...h)+.08);if(g.length<2)continue;// eine Seite des Apparats liegt an dieser Fläche
   const lo=Math.max(0,Math.min(...g.map(i=>t[i]))),hi=Math.min(I.L,Math.max(...g.map(i=>t[i])));if(hi-lo<.26)continue;
   if(C.M.walls.some(v=>v.vw&&v.vw.h===w.id&&(J=>{const p=C.pt(J,J.L/2,J.d[0]),x=dot(sub(p,I.a),I.u);return x>lo&&x<hi})(info(v))))continue;// Vorwand davor
   for(const br of [.3,.2])for(let m=lo+br/2+.03;m<=hi-br/2-.03+1e-6;m+=.025){let R={id:'',wall:w.id,t:m,w:br,h:.3,sill:UK[k]||1.17,tief:.1,seite:s};const c=C.pt(I,m,f-q*.05);if(!C.inPoly(add(c,mul(sub([(G[0][0]+G[2][0])/2,(G[0][1]+G[2][1])/2],c),.1)),G))continue;
    const r=einrasten(R,[.08,.151]),gut=x=>!pruefen(x).length&&x.t-x.w/2>=lo&&x.t+x.w/2<=hi;const z=gut(r)?r:einrasten(R,[0,.151]);if(gut(z))R=z;const P=pruefen(R);if(P.length){P.forEach(x=>nein.add(x));continue}
    const d=C.pt(I,R.t,f);O.push({R,pt:(w.vw?0:istAW(w)||(I.ly[I.core]||[])[0]==='beton'?3:.6)+(br<.3?.5:0)+Math.hypot(...sub(d,pa))})}}}
 O.sort((a,b)=>a.pt-b.pt);return{R:O[0]&&O[0].R,nein:[...nein]}}
function setzen(e){const {R,nein}=vorschlag(e);if(!R)return{err:'Keine Nische möglich'+(nein.length?': '+nein.join('; '):', kein Platz neben der Armatur')+'.'+(C.vorwandstd.vorwandVon(e)?'':' Mit einer Vorwand geht es: Rechtsklick auf den Apparat › «Vorwand anstellen».')};
 const p=C.placeOpening(wand(R.wall),'tuer','NI30',R.t,{w:R.w,h:R.h,sill:R.sill,tief:R.tief,seite:R.seite});if(p.err)return{err:p.err};const hw=hinweise(plan(p.o));return{...p,hw:hw.length?' Hinweis: '+hw.join(', ')+'.':''}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ninew]'),e=b&&C.findAny(b.dataset.ninew);if(!e)return;const r=setzen(e);if(r.err)return C.say(r.err);C.commit();C.renderPlan();C.renderProps();C.say('Nische '+cm(r.o.w)+'/'+cm(r.o.h)+', '+cm(r.o.tief)+' cm tief gesetzt. Anklicken und ziehen verschiebt sie, Masse links.'+r.hw)});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-nisel]');if(b)C.select(b.dataset.nisel)});
// Knopf und Liste am Apparat (mod/nassaus.js)
const block=e=>/^(du|wa)$/.test(C.raumname.art(e))?`<p class="sub" style="margin-top:10px"><b>Nischen</b> (Shampoo)</p>`+beiApparat(e).map(o=>`<button class="ib" data-nisel="${C.esc(o.id)}">${cm(o.w)}/${cm(o.h)}, ${cm(o.tief)} tief, UK ${C.fm(o.sill||0)}</button> `).join('')+`<button class="ib" data-ninew="${C.esc(e.id)}">+ Nische</button>`:'';
H.ctx.push((el,id)=>el&&el.p&&/^ZS/.test(id||'')&&/^(du|wa)$/.test(C.raumname.art(el))?[{t:'Nische für Shampoo setzen',f:()=>{const r=setzen(el);if(r.err)return C.say(r.err);C.select(r.o.id);C.commit();C.say('Nische gesetzt, in Grundriss, Ansicht und 3D.'+r.hw)}}]:null);
/* ---------- Hinweise ---------- */
H.checks.push(()=>{const o=[],nm=w=>{const L=C.lvOf(w.lv);return L?L.name+': ':''};for(const q of C.M.open){if(q.art!=='nische'||q.ab||!imBad(q))continue;const P=pruefen(plan(q));if(P.length)o.push(['w',nm(wand(q.wall))+`Nische ${cm(q.w)}/${cm(q.h)}: ${P.join('; ')}.`,q.id]);else{const h=hinweise(plan(q));if(h.length)o.push(['i',nm(wand(q.wall))+`Nische ${cm(q.w)}/${cm(q.h)} ${h.join(', ')}.`,q.id])}}
 for(const e of C.M.symb||[]){const t=schrank(e),g=t&&t.ein&&grund(e,t);if(g)o.push(['w',nm(e)+`Spiegelschrank lässt sich nicht versenken: ${g}. Er ist vor der Wand gezeichnet.`,e.id])}return o});
C.hgFix.push([/Spiegelschrank lässt sich nicht versenken/,'Vor der Wand lassen',c=>{const e=C.findAny(c[2]),t=e&&(e.ausst||[]).find(t=>t.k==='spiegel');if(!t)return null;delete t.ein;return'Der Spiegelschrank steht vor der Wand.'}]);
/* ---------- 3D: Wandstück p der Schicht k mit Rücksprung ---------- */
function prismen(w,p,k,z0,z1,zb,cb){const A=von(w);if(!A.length)return cb(p,z0,z1);const I=info(w),lo=Math.min(I.d[k],I.d[k+1]),hi=Math.max(I.d[k],I.d[k+1]),Q=A.map(R=>{const f=vorn(I,R.seite),b=f+rein(I,R.seite)*Math.min(R.tief,I.T-.005);return{a:R.t-R.w/2,b:R.t+R.w/2,u:Math.min(f,b),v:Math.max(f,b),z0:zb+R.sill,z1:zb+R.sill+R.h}}).filter(q=>q.u<hi-1e-5&&q.v>lo+1e-5);
 if(!Q.length)return cb(p,z0,z1);const S=[...new Set(Q.flatMap(q=>[q.a,q.b]).map(r4))].sort((a,b)=>a-b),D=[...new Set(Q.flatMap(q=>[q.u,q.v]).map(r4))].filter(v=>v>lo+1e-4&&v<hi-1e-4).sort((a,b)=>a-b),ss=[-1e6,...S,1e6],dd=[-1e6,...D,1e6],cu=dot(I.a,I.u),cn=dot(I.a,I.n);
 for(let i=0;i<ss.length-1;i++)for(let j=0;j<dd.length-1;j++){const q=C.z20.schneid(p,[{n:I.u,c:cu+ss[i+1]},{n:mul(I.u,-1),c:-cu-ss[i]},{n:I.n,c:cn+dd[j+1]},{n:mul(I.n,-1),c:-cn-dd[j]}]);if(q.length<3||Math.abs(C.polyArea(q))<1e-7)continue;
  const m=(ss[i]+ss[i+1])/2,h=(Math.max(lo,dd[j])+Math.min(hi,dd[j+1]))/2,L=Q.filter(x=>x.a<m&&x.b>m&&x.u<h&&x.v>h).sort((a,b)=>a.z0-b.z0);let z=z0;for(const x of L){if(x.z0>z+1e-4)cb(q,z,Math.min(z1,x.z0));z=Math.max(z,x.z1)}if(z<z1-1e-4)cb(q,z,z1)}}
/* ---------- Platten: Leibungen dazu, Schrank weg ---------- */
// Zuschlag in m² je Plattenfläche r.pl[i]
function plattenPlus(r){const o=(r.pl||[]).map(()=>0);if(!o.length)return o;let P=r.poly.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length;
 for(const {R,k} of imRaum(r)){const I=info(wand(R.wall)),p=C.pt(I,R.t,vorn(I,R.seite)),z=R.sill+R.h/2;let hit=-1;r.pl.forEach((q,j)=>{const i=q.w?n-q.w:0,A=P[i],B=P[(i+1)%n];if(!A)return;const d=sub(A,B),L=Math.hypot(...d)||1,u=[d[0]/L,d[1]/L],v=sub(p,B),x=dot(v,u);if(Math.abs(dot(v,[-u[1],u[0]]))<.04&&dot([-u[1],u[0]],k.d)>.99&&x>q.x0&&x<q.x1&&z>q.z0&&(q.rh||z<q.z1))hit=j});
  if(hit>=0)o[hit]+=R.kast?-R.w*R.h:R.w*R.h+2*(R.w+R.h)*R.tief}/* Nische ist in der Abwicklung eine Öffnung: Rückwand wieder dazu */return o}
H.mengenRows=H.mengenRows||[];H.mengenRows.push(put=>{for(const w of C.M.walls)for(const R of von(w))put(w.vw?'271.1':C.WT[w.type]&&istAW(w)?'211.6':info(w).ly[info(w).core][0]==='beton'?'211.5':info(w).ly[info(w).core][0]==='mauer'?'211.6':'271.1','Aussparung '+(R.kast?'Spiegelschrank ':'Nische ')+cm(R.w)+'/'+cm(R.h)+', '+cm(R.tief)+' cm tief',w.lv,1,'Stk',[R.id],w.lv)});
/* ---------- Nischen bleiben am Ort, wenn die Vorwand länger oder kürzer wird (mod/vorwandstd.js) ---------- */
function halten(w,f){const I=C.info(w),A=C.M.open.filter(o=>o.wall===w.id).map(o=>[o,add(I.a,mul(I.u,o.t))]);const r=f();if(A.length){const J=C.info(w);for(const [o,p] of A){const g=dot(I.u,J.u);o.t=r4(dot(sub(p,J.a),J.u));if(g<0){o.hinge=o.hinge==='l'?'r':'l';C.rahmenverb.tausch(o)}}}return r}
C.nische={von,kaesten,kastR,grund,ein,pruefen,hinweise,rest,anKante,imRaum,imBad,beiApparat,einrasten,vorschlag,setzen,block,prismen,plattenPlus,halten,plan,vorn,rein};
