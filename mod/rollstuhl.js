// mod:rollstuhl – Rollstuhl-Freiflächen (Christian 23.12.2026: «Rollstuhlfreiflächen könnten wir als ein- und ausschaltbaren Button
// machen, welcher immer gleich angezeigt wird bei den jeweiligen Elementen und auch eine Rückmeldung gibt, wenn etwas nicht passt.»)
//  1. Statusleiste «Rollstuhl»: im Grundriss bei jedem Element seine Freifläche. Blau = passt, rot = passt nicht; am Knopf steht,
//     wie viele nicht passen. Nichts wird gespeichert, die Flächen folgen dem Modell.
//  2. Meldungen in der Prüfung mit Grund und Quelle, wenn der Knopf ein ist oder das Haus ein Mehrfamilienhaus ist (SIA 500 Pflicht,
//     BauV AG § 18 und 37: ab 4 Wohnungen). Sonst ist es freiwillig.
//  3. Quellen: SIA 500:2009 (Ziffer) = Norm; Richtlinie «Wohnungsbau hindernisfrei – anpassbar» (2009, S. 26) = Empfehlung;
//     «Annahme» = in beiden nicht vermasst.
// Hindernisse: Wände, Stützen, Schächte, Treppen, Apparate, Küchen, Einbauschränke. Keine: lose Möbel (lassen sich verschieben),
// bodenebene Dusche (befahrbar), Elektro. Die Flächen dürfen sich überlagern.
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),nrm=a=>mul(a,1/(len(a)||1));
const f2=v=>v.toFixed(2),mass=(w,t)=>f2(w)+' × '+f2(t);
const N='SIA 500:2009 Ziff. ',RL='Richtlinie Wohnungsbau hindernisfrei S. 26 (Empfehlung zu SIA 500)';
const EPS=.01;// 1 cm Spiel, damit anstossende Kanten nicht zählen

/* ---------- Geometrie ---------- */
const kreuz=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
const mitte=P=>mul(P.reduce(add,[0,0]),1/P.length);
// Überschneiden sich zwei Vielecke? (Treppen sind nicht konvex, darum keine Trennachsen)
function trifft(P,Q){for(let i=0;i<P.length;i++)for(let j=0;j<Q.length;j++)if(kreuz(P[i],P[(i+1)%P.length],Q[j],Q[(j+1)%Q.length]))return true;
 return C.inPoly(mitte(P),Q)||P.some(p=>C.inPoly(p,Q))||Q.some(q=>C.inPoly(q,P))}
// Rechteck vor einer Front: o = Mitte der Front, u = längs, v = in den Raum; e = Verkleinerung für die Prüfung
const viereck=(F,s,w,t,y=0,e=0)=>[[s-w/2+e,y+e],[s+w/2-e,y+e],[s+w/2-e,y+t-e],[s-w/2+e,y+t-e]].map(q=>add(F.o,add(mul(F.u,q[0]),mul(F.v,q[1]))));

/* ---------- Hindernisse eines Geschosses ---------- */
const KEIN=/^(pp|velo|rw|da|ah|speier|ba|kb|ks|dusche)/;
const symVon=s=>C.SYMB&&C.SYMB.SYM[s.s];
// Grundart eines Symbols; Apparate aus der Apparateliste (ap_…) über ihren Typ
function art(s){let k=String(s.s||'');if(k.startsWith('ap_')){const p=C.M.apparate&&(C.M.apparate.items||[]).find(x=>x.id===s.ap||'ap_'+x.id===k);k=String(s.s0||p&&p.typ||k)}
 for(const [a,r] of [['wc',/^wc/],['lavabo',/^lavabo/],['dusche',/^dusche/],['wanne',/^wanne/],['wm',/^(wm|tu)(\d|_|$)/],['kueche',/^kueche$/],['spuele',/^spuele/],['herd',/^herd/],['lift',/lift|aufzug/i]])if(r.test(k))return a;return ''}
function hindernisse(lv){const M=C.M,out=[];
 for(const w of M.walls){if(w.lv!==lv||w.ab)continue;// Abbruch steht nicht mehr im Weg
 const I=C.infC.get(w.id)||C.info(w);if(!I||!I.L)continue;const n=I.ly.length;
  if(w.bg){C.wallPieces(w,(i,p)=>out.push({id:w.id,name:'die Wand',poly:p,wand:1}));continue}
  const q=(a,b)=>[C.pt(I,a,I.d[0]),C.pt(I,b,I.d[0]),C.pt(I,b,I.d[n]),C.pt(I,a,I.d[n])];
  // Türen trennen die Wand; das Türloch selbst ist für die WC-Freifläche offen (Ziff. 10.2.2), sonst zählt es als Wand
  let x=0;for(const o of M.open.filter(o=>o.wall===w.id&&o.kind==='tuer').sort((a,b)=>a.t-b.t)){const a=o.t-o.w/2,b=o.t+o.w/2;if(a>x)out.push({id:w.id,name:'die Wand',poly:q(x,a),wand:1});out.push({id:w.id,name:'die Wand',poly:q(a,b),wand:1,tuer:1});x=Math.max(x,b)}
  if(x<I.L)out.push({id:w.id,name:'die Wand',poly:q(x,I.L),wand:1})}
 const i=M.levels.findIndex(l=>l.id===lv),unten=i>0?M.levels[i-1].id:null;
 for(const s of M.stairs)if(s.lv===lv||s.lv===unten){let P=null;try{P=C.STX.shape(s).outline}catch(e){}out.push({id:s.id,name:s.lv===lv?'die Treppe':'das Treppenloch',poly:P||C.stairGeo(s).poly})}
 const sy=new Map((M.symb||[]).map(s=>[s.id,s]));
 for(const h of C.aufschlag.obstacles(lv)){const s=sy.get(h.id);if(s){const S=symVon(s),a=art(s);if(s.ab||KEIN.test(s.s)||a==='dusche'||a==='lift'||S.g==='Umgebung'||(C.symbole3&&C.symbole3.lose(s)))continue;
   out.push({id:h.id,name:'«'+String(h.name).split(/[,(]/)[0].trim()+'»',poly:h.poly,art:a,sym:s});continue}
  out.push({id:h.id,name:'«'+h.name+'»',poly:h.poly})}
 for(const s of lifte(lv))out.push({id:s.id,name:'der Lift',poly:C.SYMB.geoS(s).box});
 return out}
// Ein Lift steht in allen Geschossen von/bis (mod/aussen.js); ohne diese Angabe nur auf seinem Geschoss
function lifte(lv){const i=C.M.levels.findIndex(l=>l.id===lv);return(C.M.symb||[]).filter(s=>{if(!s.p||s.ab||art(s)!=='lift'||!symVon(s))return false;const r=C.aussen&&C.aussen.spanne&&C.aussen.spanne(s);return r?i>=r[0]&&i<=r[1]:s.lv===lv})}

/* ---------- Eine Fläche suchen ---------- */
// varianten: [{w,t,s:[Verschiebungen]}]; die erste, die frei ist, gilt. Sonst die mit der grössten freien Tiefe, samt Grund.
function suche(F,varianten,hin,y=0){let best=null;const R=Math.max(...varianten.map(v=>v.w+v.t))+3,H0=hin.filter(h=>h.poly.some(p=>len(sub(p,F.o))<R)||h.wand||h.poly.length>4);
 for(const v of varianten)for(const s of v.s){const im=H0.find(h=>trifft(viereck(F,s,v.w,v.t,y,EPS),h.poly));if(!im)return{ok:true,poly:viereck(F,s,v.w,v.t,y),w:v.w,t:v.t};
  // wie tief ist es bei dieser Breite frei?
  let a=0,b=v.t;for(let k=0;k<8;k++){const m=(a+b)/2;if(H0.some(h=>trifft(viereck(F,s,v.w,m,y,Math.min(EPS,m/4)),h.poly)))b=m;else a=m}
  const seitlich=a<.05,g=H0.find(h=>trifft(viereck(F,s,v.w,Math.min(v.t,a+.03),y,EPS),h.poly))||im;
  if(!best||a>best.frei+.005)best={ok:false,poly:viereck(F,s,v.w,v.t,y),w:v.w,t:v.t,frei:a,seitlich,durch:g}}
 return best}
const reihe=(a,b,mitteZuerst)=>{const o=[];for(let x=a;x<=b+1e-6;x+=.05)o.push(+x.toFixed(3));return mitteZuerst?o.sort((p,q)=>Math.abs(p)-Math.abs(q)):o.sort((p,q)=>Math.abs(q)-Math.abs(p))};
const front=(e,x)=>{const [w,d]=C.SYMB.symSize(e),X=C.SYMB.symXf(e),m=x==null?w/2:x;return{o:X([m,d]),u:nrm(sub(X([m+1,d]),X([m,d]))),v:nrm(sub(X([m,d+1]),X([m,d]))),w,d}};
const raumBei=(p,lv)=>C.M.rooms.find(r=>r.lv===lv&&r.poly&&r.poly.length>2&&C.inPoly(p,r.poly));
const flaeche=r=>Math.abs(C.polyArea(r.poly));
// kleinste und grösste Ausdehnung in Richtung der längsten Kante
function breiten(P){let u=[1,0],l=0;P.forEach((a,i)=>{const d=sub(P[(i+1)%P.length],a);if(len(d)>l){l=len(d);u=nrm(d)}});const n=[-u[1],u[0]],w=ax=>{const t=P.map(q=>q[0]*ax[0]+q[1]*ax[1]);return Math.max(...t)-Math.min(...t)};const a=w(u),b=w(n);return{u,n,min:Math.min(a,b),max:Math.max(a,b)}}
const lvName=lv=>{const l=C.lvOf(lv);return l?l.id:lv};
const ort=(r,lv)=>r?`${lvName(lv)} · ${r.name}`:lvName(lv);

/* ---------- Türen ---------- */
const nr=o=>o.nr||o.id;
const isAW=w=>/^AW/.test(w.type||'')||!!(C.WT[w.type]&&(C.WT[w.type].aw||(C.WT[w.type].layers||[]).some(l=>l[0]==='daemm')));
const dreh=o=>o.kind==='tuer'&&!o.art&&o.ea!=='garage'&&o.oa!=='s'&&!/schiebe|HS/i.test(o.tpl||'');
function seiten(o,w){const I=C.infC.get(w.id)||C.info(w),n=I.ly.length;return[raumBei(C.pt(I,o.t,I.d[0]+.3),w.lv)||raumBei(C.pt(I,o.t,I.d[0]-.3),w.lv),raumBei(C.pt(I,o.t,I.d[n]+.3),w.lv)||raumBei(C.pt(I,o.t,I.d[n]-.3),w.lv)]}
// Haus- und Wohnungseingangstüren (nur dort verlangt Ziff. 9.2.3 Platz neben dem Griff)
function eingang(o,w){if(o.ea==='haustuer')return'Haustür';const [a,b]=seiten(o,w),th=r=>r&&/treppenhaus|laubengang/i.test(r.name||'');
 if(th(a)!==th(b)&&(a&&b))return'Wohnungstür';const r=a||b;if(!(a&&b)&&r&&isAW(w)&&r.nutz==='Verkehr')return'Haustür';return''}
function tuerFront(o,w){const I=C.infC.get(w.id)||C.info(w),n=I.ly.length,sg=o.swing==='out'?-1:1,face=sg>0?I.d[0]:I.d[n],lo=o.t-o.w/2,hi=o.t+o.w/2,hs=o.hinge==='r'?hi:lo,os=o.hinge==='r'?lo:hi;
 return{o:C.pt(I,hs,face),u:mul(I.u,os>hs?1:-1),v:mul(I.n,sg)}}

/* ---------- Alle Flächen eines Geschosses ---------- */
const KEY=lv=>{const M=C.M;return lv+'|'+C.VER+'|'+M.walls.length+'|'+(M.symb||[]).filter(s=>s.lv===lv||art(s)==='lift').map(s=>[s.id,s.s,s.p,s.rot,s.w,s.d,s.mir,s.mods,s.kb,s.zw,s.lv].join()).join(';')+'|'+M.open.map(o=>[o.id,o.t,o.w,o.swing,o.hinge].join()).join(';')};
const CACHE=new Map();
function flaechen(lv){const k=KEY(lv),c=CACHE.get(lv);if(c&&c.k===k)return c.v;const v=rechne(lv);CACHE.set(lv,{k,v});return v}
function rechne(lv){const M=C.M,out=[],hin=hindernisse(lv);if(!M.walls.some(w=>w.lv===lv))return out;
 const S=(M.symb||[]).filter(s=>s.lv===lv&&s.p&&!s.ab&&symVon(s));
 const put=(id,name,wo,r,q,x)=>out.push(Object.assign({id,name,wo,q},r,x));
 const ohne=(...ids)=>hin.filter(h=>!ids.includes(h.id));
 for(const e of S){const a=art(e);if(!a||a==='kueche'||a==='spuele'||a==='herd'||a==='wm'||a==='lift')continue;const F=front(e),r=raumBei(add(F.o,mul(F.v,.1)),lv)||raumBei(e.p,lv),wo=ort(r,lv),h=ohne(e.id);
  if(a==='wc'){// im Bad mit Platz zum Umsteigen (Figur der Richtlinie), im kleinen WC das Mindestmass der Norm; dort darf die Fläche durch die offene Tür ragen
   const bad=r&&flaeche(r)>=3.8,offen=h.filter(x=>!x.tuer),nm=suche(F,[{w:.8,t:1.2,s:reihe(-.2,.2,1)}],offen);
   if(!bad){put(e.id,'WC',wo,nm,N+'10.2.2');continue}
   const g=suche(F,[{w:1.2,t:1.1,s:reihe(-.6,.6)}],h);put(e.id,'WC',wo,g,g.ok||nm.ok?RL:N+'10.2.2; '+RL,g.ok?null:{zusatz:nm.ok?'Das Mindestmass der Norm (0.80 × 1.20 m) ist erfüllt.':'Auch das Mindestmass der Norm (0.80 × 1.20 m) fehlt.'})}
  else if(a==='lavabo')put(e.id,'Lavabo',wo,suche(F,[{w:.8,t:1.2,s:reihe(-.2,.2,1)}],h),RL+'; Tiefe 1.20 m = Annahme');
  else if(a==='wanne')put(e.id,'Badewanne',wo,suche(F,[{w:1.4,t:1.2,s:reihe(-Math.max(0,(F.w-1.4)/2),Math.max(0,(F.w-1.4)/2),1)}],h),RL);
  else if(a==='dusche'){const sp=Math.abs(1-F.w)/2;put(e.id,'Dusche',wo,suche({...F,o:sub(F.o,mul(F.v,F.d))},[{w:1,t:1,s:reihe(-sp,sp,1)}],h),RL)}}
 // Lift: vor jeder Schachttüre (Mitte der Kabine; Kabine e.kb breit, 10 cm neben der rechten Schachtwand); e.zw = zweiter Zugang gegenüber (y = 0)
 for(const e of lifte(lv)){const [w,d]=C.SYMB.symSize(e),kb=e.kb||1.1,F=front(e,Math.max(.02,w-kb-.1)+kb/2),T=[F];if(e.zw)T.push({...F,o:sub(F.o,mul(F.v,d)),v:mul(F.v,-1)});
  // mod:liftschacht die Fläche beginnt vor der Schachtwand, nicht im Schacht
  const D=C.liftschacht?C.liftschacht.dicke(e,C.M.levels.findIndex(l=>l.id===lv)):[];T.forEach((G,i)=>{G.o=add(G.o,mul(G.v,D[i?2:0]||0))});
  T.forEach((G,i)=>put(e.id,i?'Lift, zweiter Zugang':'Lift',ort(raumBei(add(G.o,mul(G.v,.1)),lv),lv),suche(G,[{w:1.4,t:1.4,s:reihe(-.3,.3,1)}],ohne(e.id)),N+'3.7.2 (im Wohnbau als Annahme)'))}
 // Waschmaschine und Tumbler nebeneinander oder übereinander teilen sich die Fläche
 {const W=S.filter(s=>art(s)==='wm'),weg=new Set();for(const e of W){if(weg.has(e.id))continue;const F=front(e),G=[e,...W.filter(x=>x!==e&&!weg.has(x.id)&&len(sub(x.p,e.p))<.75)];G.forEach(x=>weg.add(x.id));
   const c=mitte(G.map(x=>front(x).o)),r=raumBei(add(F.o,mul(F.v,.1)),lv);put(e.id,G.length>1?'Waschmaschine und Tumbler':/^tu/.test(e.s)?'Tumbler':'Waschmaschine',ort(r,lv),suche({...F,o:c},[{w:1.4,t:1.4,s:reihe(-.4,.4,1)}],ohne(...G.map(x=>x.id))),N+'10.5.3')}}
 kueche(lv,S,hin,put);
 // Haus- und Wohnungstüren: x neben dem Griff, y hinter dem ganz geöffneten Flügel, x + y ≥ 1.20 m
 for(const o of M.open){const w=M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==lv||!dreh(o))continue;const nm=eingang(o,w);if(!nm)continue;const F0=tuerFront(o,w),V=[];
  for(const x of [.6,.7,.8,.9,1,1.1,1.2,.5,.4,.3,.2]){const b=o.w+x;V.push({w:b-.03,t:o.w+Math.max(0,1.2-x),s:[b/2+.015],b,x})}// auf der Bandseite 3 cm Spiel: dort verlangt die Norm nichts
  let g=null;for(const v of V){const t=Object.assign(suche(F0,[v],hin),{w:v.b,poly:viereck(F0,v.b/2,v.b,v.t)});if(t.ok){g=t;break}if(!g)g=t}
  const [a,b]=seiten(o,w);put(o.id,nm+' '+nr(o),ort(a&&b?a:a||b,lv),g,N+'9.2.3',g.ok?null:{text:`${nm} ${nr(o)}: auf der Seite, auf die sie aufgeht, fehlt Platz neben dem Griff (mind. 0.60 m, zusammen mit der freien Länge hinter dem offenen Flügel 1.20 m); im Weg ist ${g.durch.name}.`})}
 // Liftschacht als Raum: Freifläche vor der Schachttüre
 for(const r of M.rooms)if(r.lv===lv&&/lift|aufzug/i.test(r.name||'')&&!lifte(lv).length)for(const o of M.open){const w=M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==lv||o.kind!=='tuer')continue;const [a,b]=seiten(o,w);if((a!==r)===(b!==r))continue;
   const I=C.infC.get(w.id)||C.info(w),n=I.ly.length,s=a===r?-1:1,F={o:C.pt(I,o.t,a===r?I.d[n]:I.d[0]),u:I.u,v:mul(I.n,s)};put(o.id,'Lift',ort(a===r?b:a,lv),suche(F,[{w:1.4,t:1.4,s:reihe(-.3,.3,1)}],hin),N+'3.7.2 (im Wohnbau als Annahme)')}
 // Korridor: eine Wendefläche 1.40 × 1.70 m
 for(const r of M.rooms)if(r.lv===lv&&r.nutz==='Verkehr'&&!/treppe|lift|aufzug|garage|windfang/i.test(r.name||'')){const g=wende(r,hin);if(g.ok)put(r.id,'Wendefläche',ort(r,lv),g,N+'9.3.3');
   else put(r.id,'Wendefläche',ort(r,lv),g,N+'9.3.3',{text:`${ort(r,lv)}: keine Wendefläche 1.40 × 1.70 m frei (Korridor ${f2(breiten(r.poly).min)} m breit).`})}
 return out}
function wende(r,hin){const B=breiten(r.poly),c=C.polyCentroid?C.polyCentroid(r.poly):mitte(r.poly),P=r.poly.map(q=>sub(q,c)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1],us=P.map(q=>dot(q,B.u)),vs=P.map(q=>dot(q,B.n)),K=[];
 const H0=hin.filter(h=>h.wand||trifft(h.poly,r.poly));
 for(const [w,t] of [[1.7,1.4],[1.4,1.7]])for(const x of stufen(Math.min(...us)+w/2,Math.max(...us)-w/2))for(const y of stufen(Math.min(...vs)+t/2,Math.max(...vs)-t/2))K.push({w,t,x,y,d:x*x+y*y});
 K.sort((a,b)=>a.d-b.d);const F={o:c,u:B.u,v:B.n};
 for(const k of K){const q=viereck(F,k.x,k.w,k.t,k.y-k.t/2,EPS);if(!C.inPoly(mitte(q),r.poly)||H0.some(h=>trifft(q,h.poly)))continue;return{ok:true,poly:viereck(F,k.x,k.w,k.t,k.y-k.t/2),w:k.w,t:k.t}}
 return{ok:false,poly:viereck(F,0,1.7,1.4,-.7),w:1.7,t:1.4,frei:0}}
const stufen=(a,b)=>{if(b<a-1e-6)return[];const o=[];for(let x=a;x<b;x+=.1)o.push(x);o.push(b);return o};
// Küche: vor Spüle und Kochfeld je 1.40 × 1.70 m, eine gemeinsame Fläche, wenn beide davor liegen; gegenüberliegende Front: 1.20 m genügen
function kueche(lv,S,hin,put){const T=[];
 for(const e of S){const a=art(e);if(a==='spuele'||a==='herd')T.push({e,n:a==='herd'?'Kochfeld':'Spüle',F:front(e)});
  else if(a==='kueche'&&C.moebel)for(const g of C.moebel.kSeg(e,C.SYMB.symSize(e)[0]))if(g.m==='s'||g.m==='k')T.push({e,n:g.m==='k'?'Kochfeld':'Spüle',F:front(e,(g.x0+g.x1)/2)})}
 // Einzelne Spüle/Kochfelder liegen auf einer Küchenzeile: deren Front zählt
 for(const t of T)if(art(t.e)!=='kueche'){const z=S.find(k=>art(k)==='kueche'&&C.inPoly(t.e.p,C.SYMB.geoS(k).box));if(z){const f=front(z),d=(t.F.o[0]-f.o[0])*f.v[0]+(t.F.o[1]-f.o[1])*f.v[1];t.F={...t.F,o:sub(t.F.o,mul(f.v,d)),u:f.u,v:f.v};t.z=z}}
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],weg=new Set(),kArt=/^(kueche|spuele|herd)$/;
 for(const t of T){if(weg.has(t))continue;weg.add(t);const p=T.find(x=>!weg.has(x)&&x.n!==t.n&&dot(x.F.v,t.F.v)>.99&&Math.abs(dot(sub(x.F.o,t.F.o),t.F.v))<.15&&len(sub(x.F.o,t.F.o))<=1.7-.3);// beide liegen mit der halben Breite vor der Fläche
  let F=t.F,n=t.n,sp=.55;if(p){weg.add(p);F={...t.F,o:mul(add(t.F.o,p.F.o),.5)};n='Spüle und Kochfeld';sp=Math.max(0,(1.7-.3-len(sub(p.F.o,t.F.o)))/2)}
  // Teile derselben Zeile (Symbole, die auf ihr liegen) stehen nicht im Weg, weil die Fläche erst an der Front beginnt
  const h=hin.filter(x=>x.id!==t.e.id&&!(t.z&&x.id===t.z.id)&&!(p&&x.id===p.e.id)),r=raumBei(add(F.o,mul(F.v,.1)),lv);
  let g=suche(F,[{w:1.7,t:1.4,s:reihe(-sp,sp,1)},{w:1.4,t:1.7,s:reihe(-Math.max(0,sp-.15),Math.max(0,sp-.15),1)}],h),q=N+'10.3.1';
  // Zweifrontenküche: gegenüber steht eine Küche, 1.20 m zwischen den Fronten
  if(!g.ok){const ge=h.filter(x=>kArt.test(x.art||'')&&dot(front(x.sym).v,F.v)<-.99),g2=ge.length&&ge.some(x=>trifft(viereck(F,0,1.7,1.4),x.poly))?suche(F,[{w:1.7,t:1.2,s:reihe(-sp,sp,1)}],h):null;if(g2)g=g2,q=N+'10.3.1 (Zweifrontenküche)'}
  put(t.e.id,n,ort(r,lv),g,q)}}

/* ---------- Klartext ---------- */
function text(x){if(x.text)return x.text;const z=x.zusatz?' '+x.zusatz:'';
 if(x.seitlich)return`${x.wo}: Freifläche vor «${x.name}» ${mass(x.w,x.t)} m passt in der Breite nicht, im Weg ist ${x.durch.name}.${z}`;
 return`${x.wo}: Freifläche ${x.name==='Dusche'?'in der':'vor'} «${x.name}» ${mass(x.w,x.t)} m passt nicht: nur ${f2(Math.floor(x.frei*100+.5)/100)} m tief frei, im Weg ist ${x.durch.name}.${z}`}

/* ---------- Je Wohnung mindestens … (Räume) ---------- */
function raeume(){const M=C.M,out=[],bn=M.nw&&M.nw.be,n=Math.max(1,Math.round(parseFloat(bn&&bn.whg))||1),je=n>1?`je Wohnung (${n})`:'je Wohnung';
 const R=M.rooms.filter(r=>r.poly&&r.poly.length>2),pr=(L,gut,t,q)=>{if(!L.length)return;const k=L.filter(gut).length;if(k>=n)return;const g=L.slice().sort((a,b)=>flaeche(b)-flaeche(a))[0],b=breiten(g.poly);
  out.push(['w',`${t} ${je}: ${k?`erst ${k} von ${n}`:'keines'} erfüllt; am grössten ist ${ort(g,g.lv)} mit ${f2(flaeche(g))} m², ${f2(b.min)} m breit.`,g.id,q])};
 pr(R.filter(r=>r.nutz==='Bad/WC'),r=>flaeche(r)>=3.8-.005&&breiten(r.poly).min>=1.7-.005,'Ein Bad mit WC ab 3.80 m² und 1.70 m Breite',N+'10.2.1');
 pr(R.filter(r=>r.nutz==='Schlafen'),r=>flaeche(r)>=14-.005&&breiten(r.poly).min>=3-.005,'Ein Schlafzimmer ab 14 m² und 3.00 m Breite',N+'10.4');
 return out}

/* ---------- Knopf in der Statusleiste ---------- */
let ON=false;try{ON=localStorage.getItem('bzcad-rollstuhl')==='1'}catch(e){}
const pflicht=()=>{const p=C.M&&C.M.pruef;return !!(p&&p.typ==='mfh'&&p.hf!==false)};
const IC='<circle cx="10" cy="4.5" r="1.8"/><path d="M10 7.5v6h5l2.5 5.5"/><path d="M10 9.8h4.5"/><path d="M7.6 11.2a5 5 0 1 0 6.6 6.3"/>';
function knopf(){const g=document.querySelector('#stbar [data-stg="ds"]');if(!g||g.querySelector('[data-strs]'))return;
 g.insertAdjacentHTML('beforeend',`<button type="button" class="stb" data-strs="1" aria-pressed="${ON}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC}</svg><span>Rollstuhl</span><b data-rsn></b></button>`);
 g.querySelector('[data-strs]').addEventListener('click',e=>{e.stopPropagation();umschalten()});sync()}
function sync(){const b=document.querySelector('#stbar [data-strs]');if(!b||!C.M)return;const s=ON?flaechen(C.M.cur).filter(x=>!x.ok).length:0,z=b.querySelector('[data-rsn]');
 if(b.classList.contains('on')!==ON)b.classList.toggle('on',ON);b.setAttribute('aria-pressed',ON);const t=s?String(s):'';if(z.textContent!==t)z.textContent=t;
 const ti='Rollstuhl-Freiflächen nach SIA 500 im Grundriss zeigen und prüfen'+(ON?(s?`: ${s} ${s===1?'passt':'passen'} nicht (rot)`:': alles passt'):'');if(b.title!==ti)b.title=ti}
function umschalten(v){ON=v==null?!ON:!!v;try{localStorage.setItem('bzcad-rollstuhl',ON?'1':'0')}catch(e){}
 if(ON&&C.viewMode!=='plan'&&C.viewMode!=='beide')setView('plan');C.refresh();sync();const sag=t=>{C.say(t);return t};if(!ON)return sag('Rollstuhl-Freiflächen aus.');
 const L=flaechen(C.M.cur),s=L.filter(x=>!x.ok);
 return sag(!L.length?'Rollstuhl: auf diesem Geschoss hat noch kein Element eine Freifläche (WC, Lavabo, Dusche, Badewanne, Küche, Waschmaschine, Eingangstür, Lift, Korridor).'
  :s.length?`Rollstuhl: ${s.length} von ${L.length} Freiflächen ${s.length===1?'passt':'passen'} nicht (rot). ${text(s[0])}`:`Rollstuhl: alle ${L.length} Freiflächen passen.`)}
const setView=v=>(C.setView||window.__cad.setView)(v);
{const st=document.createElement('style');st.textContent='#stbar [data-rsn]:not(:empty){background:#c62828;color:#fff;border-radius:8px;padding:1px 5px;font-size:10.5px;font-weight:600}';document.head.appendChild(st)}

/* ---------- Zeichnen ---------- */
const FA={ja:'#1f6fd1',nein:'#c62828'};
H.planDraw.push(lv=>{if(!ON||(C.viewMode!=='plan'&&C.viewMode!=='beide'))return'';const L=flaechen(lv),fs=Math.max(9,C.T(1.8)),TX=[];if(!L.length)return'';let o='<g data-rs="1" pointer-events="none">',t='';
 // Masszahl in der Mitte; liegt dort schon eine andere, gegen den Rand der eigenen Fläche
 const platz=P=>{const m=mitte(P);for(const k of [0,.32,-.32,.4,-.4])for(const j of [1,0]){const e=mul(sub(P[j?3:1],P[0]),k),q=add(m,e);if(!TX.some(z=>Math.abs(z[0]-q[0])<fs*6&&Math.abs(z[1]-q[1])<fs*1.2)){TX.push(q);return q}}return null};
 for(const x of L.slice().sort((a,b)=>b.ok-a.ok)){const P=x.poly.map(C.W2S),c=x.ok?FA.ja:FA.nein;
  o+=`<polygon data-rsf="${C.esc(x.id)}" data-ok="${x.ok?1:0}" points="${P.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="${c}" fill-opacity="${x.ok?.1:.16}" stroke="${c}" stroke-width="${x.ok?1.2:2}" stroke-dasharray="6 3"/>`;
  const m=len(sub(P[1],P[0]))>fs*4&&platz(P);if(m)t+=`<text x="${m[0].toFixed(1)}" y="${(m[1]+fs*.35).toFixed(1)}" text-anchor="middle" font-size="${fs.toFixed(1)}" fill="${c}" stroke="#fff" stroke-width="3" paint-order="stroke">${mass(x.w,x.t)}</text>`}
 return o+t+'</g>'});
H.start.push(()=>{knopf();setTimeout(knopf,300)});
H.refresh.push(()=>{knopf();sync()});

/* ---------- Prüfung ---------- */
H.checks.push(()=>{if(!C.M||!(ON||pflicht()))return[];const out=[],frei=pflicht()?'':' – beim Haus bis 3 Wohnungen freiwillig (BauV AG § 18, 37)';C.joints&&C.joints();
 for(const l of C.M.levels)for(const x of flaechen(l.id))if(!x.ok)out.push(['w',text(x),x.id,x.q+frei]);
 for(const r of raeume())out.push([r[0],r[1],r[2],r[3]+frei]);return out});
H.commands.push(t=>{if(!/^(rollstuhl|hindernisfrei|freiflächen|freiflaechen|sia ?500)/i.test(String(t).trim()))return null;return umschalten()});
C.rollstuhl={flaechen,raeume,umschalten,text,get an(){return ON}};
