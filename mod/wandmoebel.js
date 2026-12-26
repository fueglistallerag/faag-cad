// mod:wandmoebel – Garderobe, Regal und andere Wandmöbel in der Breite anpassen (Christian 26.12.2026: «Garderobe sollte auch in der
// Breite angepasst werden»).
// 1. In eine Nische gesetzt (Wände auf beiden Seiten, höchstens NMAX breit) füllen Garderobe, Regal und Einbauschrank sie von Wand zu Wand.
// 2. Griffe links und rechts: Breite ziehen, Raster 0.5 cm, rastet an der Wand ein (Alt = frei). Die andere Seite bleibt stehen.
// 3. Eingepasst = e.ein {a,b,r: Wand und Seite links/rechts/hinten, k: Lage zuletzt}. Vor jedem Speichern neu aus den Wänden gerechnet,
//    geht also mit jeder Wand mit. Von Hand geänderte Breite löst die Einpassung.
// 4. Das Möbel bleibt rechtwinklig. Ist eine Seitenwand schief, schliesst vorne eine Blende bis zur Wand (e.xa/e.xb wie bei der Küche).
//    Dusche (Christian 26.12.2026: «Dusche mit Breite 1.20 geht nicht in Öffnung mit 1.20»): gesetzt in einer Öffnung von 0.75 bis 1.50 m und mit
//    getippter Breite, die bis 2 cm über der Öffnung liegt, geht sie ebenfalls von Wand zu Wand. Ohne Blende, der Plattenboden läuft durch.
//    Beim Eintippen der Breite rückt jedes Wandmöbel von der Seitenwand weg, statt hineinzuwachsen (einrichten).
// 5. Prüfung «ragt … in die Wand» mit «Beheben» (einpassen oder zur Seite rücken). Dafür schweigt die Meldung aus mod/raumeinheit.js.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,SYM=Z.SYM;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const NMAX=2,NMIN=.4,RASTER=.005,BMIN=.2,TOL=.004,BLAU='#0a84ff';
const r6=v=>Math.round(v*1e6)/1e6,r9=v=>Math.round(v*1e9)/1e9,cm=v=>String(Math.round(v*1000)/10).replace('.',',');
const FUELLT=new Set(['garderobe','regal','schrank_e']),FEST=new Set(['hs_steamer']),GRUPPEN=new Set(['Möbel','Küche','Sanitär','Deko']);
H.vorCommit=H.vorCommit||[];H.ctx=H.ctx||[];H.symPlaceNach=H.symPlaceNach||[];
const reihe=e=>C.reihe.ist(e);
// Breite frei wählbar (Griffe): Wandmöbel, ohne Geräte mit fester Grösse und ohne Küche/Einbauschrank (eigene Griffe, mod/reihe.js)
const frei=e=>{const S=e&&SYM[e.s];return !!(S&&S.vw&&S.wand&&!S.el&&!S.lin&&!S.quad&&GRUPPEN.has(S.g)&&!FEST.has(e.s)&&!reihe(e))};
// in eine Nische einpassbar: dazu der Einbauschrank (Abschluss oder Passstück nimmt den Rest auf)
const passbar=e=>frei(e)||!!(e&&e.s==='schrank_e'&&!e.ut);
const nm=e=>SYM[e.s].n.replace(/ \(.*/,''),W=e=>Z.symSize(e)[0],D=e=>Z.symSize(e)[1],nr=id=>{const w=C.M.walls.find(x=>x.id===id);return w&&w.nr||id};

/* ================= Nische ausmessen ================= */
// Wandflächen links und rechts des Elements e (lokales x), nur wenn beide da sind
function seiten(e,E){const a=C.reihe.wandEnde(e,'a',E&&E.a),b=C.reihe.wandEnde(e,'b',E&&E.b);return a&&b?{a,b,w:b.x-a.x}:null}
// Lage eines Elements der Art e mit der Rückseite im Punkt q der Wandfläche mit Normale n
function lageAn(e,q,n,E){const d=D(e),rot=r6(((Math.atan2(n[0],-n[1])*180/Math.PI)%360+360)%360),t={s:e.s,lv:e.lv,mir:!!e.mir,d,rot,w:.1,p:add(q,mul(n,d/2))},S=seiten(t,E);if(!S||S.w<BMIN)return null;
 const m=Z.symXf(t)([(S.a.x+S.b.x)/2,d/2]);return{p:m.map(r9),rot,w:r6(S.w),a:{w:S.a.w,s:S.a.s},b:{w:S.b.w,s:S.b.s}}}
const flaeche=k=>{const w=C.M.walls.find(x=>x.id===k.w);if(!w||w.arc)return null;const I=C.infC.get(w.id)||C.info(w);if(!I||!I.d)return null;return{w,I,n:mul(I.n,k.s),P:add(I.a,mul(I.n,k.s>0?Math.max(...I.d):Math.min(...I.d)))}};
// Wandfläche, an der die Rückseite steht
function hinten(e){const X=Z.symXf(e),m=X([W(e)/2,0]),n=sub(X([W(e)/2,1]),m);let best=null,bd=.03;
 for(const w of C.M.walls){if(w.lv!==e.lv||w.arc)continue;for(const s of [1,-1]){const F=flaeche({w:w.id,s});if(!F||dot(F.n,n)<.99995)continue;const v=sub(m,F.P),h=Math.abs(dot(v,F.n)),t=dot(sub(m,F.I.a),F.I.u);if(t<-.02||t>F.I.L+.02||h>=bd)continue;bd=h;best={w:w.id,s}}}
 return best}
// Nische, in der e steht (Mitte der Rückseite zählt); null = keine
function nische(e){const r=hinten(e);if(!r)return null;const F=flaeche(r),m=Z.symXf(e)([W(e)/2,0]),L=lageAn(e,sub(m,mul(F.n,dot(sub(m,F.P),F.n))),F.n);return L&&{...L,r}}

// Dusche: steht im Platz dieser Lage schon ein anderer Apparat oder ein Möbel, füllt sie die Öffnung nicht (Lage lag = {p,rot,w})
function belegt(e,lag,ign){if(e.s!=='dusche')return[];const B=Z.geoS({s:e.s,lv:e.lv,mir:!!e.mir,d:e.d,p:lag.p,rot:lag.rot,w:lag.w}).box;
 return(C.M.symb||[]).filter(x=>x!==ign&&x.id!==e.id&&x.lv===e.lv&&x.p&&!x.ab&&SYM[x.s]&&/^(Sanitär|Möbel|Küche)$/.test(SYM[x.s].g)&&(b=>b&&C.vorwandstd.deckt(B,b))(Z.geoS(x).box)).map(x=>x.id)}

/* ================= Einpassen und mitgehen ================= */
function fest(e,L){e.p=L.p.slice();e.rot=L.rot;e.w=L.w;
 if(e.s==='schrank_e'){e.ww=1;e.es=1;delete e.seq;delete e.wbx;if(e.wb)delete e.wb.e;return}// Enden hängt mod/reihe.js an
 e.ein={a:L.a,b:L.b,r:L.r,k:{p:L.p.slice(),r:L.rot,w:L.w}};delete e.wz}
function einpassen(e){C.joints();const L=nische(e);if(!L)return null;fest(e,L);blenden(e);return L}
const nah=(e,L)=>len(sub(e.p,L.p))<1e-5&&Math.abs((e.rot||0)-L.rot)<1e-4&&Math.abs(W(e)-L.w)<1e-5;
function nachfuehren(e){const E=e.ein;if(!frei(e)){delete e.ein;return}
 const F=flaeche(E.r),k=E.k;let L=null;
 if(F&&F.w.lv===e.lv&&Math.abs(W(e)-k.w)<1e-6){const m=Z.symXf(e)([W(e)/2,0]);L=lageAn(e,sub(m,mul(F.n,dot(sub(m,F.P),F.n))),F.n,E)}
 if(L&&nah(e,L)){E.k={p:e.p.slice(),r:e.rot||0,w:e.w};return}
 // von Hand gedreht, verschoben oder in der Breite geändert, oder eine Wand der Nische ist weg
 if(!L||Math.abs((e.rot||0)-k.r)>1e-6||len(sub(e.p,L.p))>1){delete e.ein;return}
 if(L.w>W(e)+1e-6){const vor=belegt(e,{p:k.p,rot:k.r,w:k.w});if(belegt(e,L).some(i=>!vor.includes(i))){delete e.ein;return}}// wächst nicht in den Nachbarapparat
 fest(e,{...L,r:E.r})}
// Blende vorne bis zur schiefen Seitenwand
function blenden(e){if(e.s==='dusche')return;for(const [end,k] of [['a','xa'],['b','xb']]){const g=C.reihe.wandEnde(e,end),x=end==='a'?0:W(e),sg=end==='a'?-1:1;let v=null;
  if(g&&Math.abs(g.x-x)<TOL){const b=Math.max(0,sg*(g.b-x)),f=Math.max(0,sg*(g.f-x));if(b>.002||f>.002)v={b:r6(b),f:r6(f)}}
  if(!v){if(e[k])delete e[k]}else if(JSON.stringify(e[k])!==JSON.stringify(v))e[k]=v}}
H.vorCommit.push(()=>{try{const L=(C.M.symb||[]).filter(e=>e&&e.p&&e.lv!=null&&frei(e));if(!L.length)return;C.joints();for(const e of L){if(e.ein)nachfuehren(e);blenden(e)}}catch(x){console.warn('wandmoebel',x)}});

/* ================= Setzen ================= */
// neu gesetzt oder mit der Vorgabebreite verschoben: in der schmalen Nische füllen
H.symPlaceNach.push((p,o,res,f)=>{const du=o.s==='dusche';if(!f||!FUELLT.has(o.s)&&!du||(o.ign&&(o.s==='schrank_e'||!vorgabe(o.ign))))return;
 const L=lageAn({s:o.s,lv:C.M.cur,mir:o.mir,d:o.d},add(f.a,mul(f.u,dot(sub(p,f.a),f.u))),f.n);if(!L||L.w<(du?.75:NMIN)||L.w>(du?1.5:NMAX)||belegt({s:o.s,lv:C.M.cur,mir:o.mir,d:o.d},L,o.ign).length)return;
 res.p=L.p;res.rot=L.rot;res.w=L.w;res.lab='Nische '+cm(L.w)+' cm';res.nische=L});
const vorgabe=e=>!!e.ein||e.w==null||Math.abs(e.w-SYM[e.s].w)<1e-9;
// beim Verschieben (mod/zeichnen2d.js): Breite an der neuen Stelle
function zug(e,pl){if(pl.w)e.w=pl.w;else if(e.ein){delete e.ein;e.w=SYM[e.s].w}}
const zugW=e=>e.ein?SYM[e.s].w:e.w;
// nach dem Setzen oder Verschieben: an die Wände der Nische hängen
function setzen(e,pl){if(!pl||!pl.nische)return;const r=hinten({...e,p:pl.p,rot:pl.rot,w:pl.w});if(r)fest(e,{...pl.nische,r})}

// Breite wurde eingetippt: zwischen die Seitenwände rücken; gibt den Hinweis dazu ('' = alles gut)
function einrichten(e){if(!frei(e))return'';C.joints();const w=W(e),a=C.reihe.wandEnde(e,'a'),b=C.reihe.wandEnde(e,'b'),um=v=>{if(Math.abs(v)>1e-6)e.p=Z.symXf(e)([w/2+v,D(e)/2]).map(r9)};
 if(a&&b){const l=b.x-a.x;if(e.s==='dusche'&&w>l-.006&&w<l+.02){const L=einpassen(e);if(L)return`Wand zu Wand eingepasst${Math.abs(L.w-w)<.0005?'':`, die Öffnung misst an der engsten Stelle ${cm(L.w)} cm`}.`}
  if(w>l+TOL)return`Die Öffnung ist nur ${cm(l)} cm breit.`;um(a.x>0?a.x:b.x<w?b.x-w:0);return''}
 if(a&&a.x>0)um(a.x);else if(b&&b.x<w)um(b.x-w);return''}

/* ================= Breite am Rand ziehen ================= */
let DR=null;
const gew=()=>{if(C.viewMode!=='plan'||!C.sel||(C.hl&&C.hl.size>1))return null;const e=(C.M.symb||[]).find(x=>x.id===C.sel);return e&&frei(e)&&e.lv===C.M.cur?e:null};
// Breite setzen, das Ende gegenüber bleibt stehen
function breite(e,w,end){const q=()=>Z.symXf(e)([end==='a'?W(e):0,0]),P=q();e.w=r6(w);e.p=add(e.p,sub(P,q())).map(r9)}
function ziehen(p,alt){const {e,o,end}=DR;Object.assign(e,JSON.parse(JSON.stringify(o)));for(const k of ['ein','xa','xb'])delete e[k];
 const w0=W(o),x=C.moebel.lokal(o,p)[0],g=DR.G,mx=g?(end==='b'?g.x:w0-g.x):Infinity,tol=12/C.pv.s;let w=end==='b'?x:w0-x;
 DR.zu=!alt&&w>mx-tol;if(DR.zu)w=mx;else w=Math.round(w/(alt?.001:RASTER))*(alt?.001:RASTER);
 w=Math.max(BMIN,Math.min(w,mx,SYM[e.s].mx||12));breite(e,w,end);DR.t=`${nm(e)} ${cm(w)} cm breit`+(DR.zu?' · bis Wand '+g.nr:'')}
H.down.unshift((ev,p)=>{if(ev.button!==0)return false;const e=gew(),g=e&&ev.target.closest&&ev.target.closest('[data-nb]');if(!g)return false;
 DR={e,end:g.dataset.nb,o:JSON.parse(JSON.stringify(e)),G:C.reihe.wandEnde(e,g.dataset.nb),x0:ev.clientX,y0:ev.clientY,moved:false,t:''};try{C.svg.setPointerCapture(ev.pointerId)}catch(_){}return true});
H.move.unshift((ev,p)=>{if(!DR)return false;if(!DR.moved&&Math.hypot(ev.clientX-DR.x0,ev.clientY-DR.y0)<4)return true;DR.moved=true;ziehen(p,ev.altKey);C.say(DR.t);C.renderPlan();return true});
H.up.unshift(()=>{if(!DR)return false;const d=DR;DR=null;if(!d.moved){C.say('Griff ziehen: Breite ändern, an der Wand rastet das Ende ein.');C.renderPlan();return true}
 // beide Seiten an der Wand: eingepasst, geht mit den Wänden mit
 let zu=false;if(d.zu){const L=nische(d.e);if(L&&Math.abs(L.w-W(d.e))<TOL){fest(d.e,L);zu=true}}
 C.commit();C.say(d.t+(zu?', Wand zu Wand':'')+'.');return true});
function zurueck(){const {e,o}=DR;for(const k of Object.keys(e))if(!(k in o))delete e[k];Object.assign(e,o);DR=null}
document.addEventListener('keydown',ev=>{if(ev.key!=='Escape'||!DR)return;zurueck();ev.stopImmediatePropagation();ev.preventDefault();C.renderPlan();C.say('Abgebrochen.')},true);
H.planDraw.push(lv=>{const e=gew();if(!e||e.lv!==lv)return'';const X=Z.symXf(e),[w,d]=Z.symSize(e),S=q=>C.W2S(X(q)),a=S([0,0]),b=S([1,0]),dg=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;let o='';
 for(const [k,x] of [['a',0],['b',w]]){const c=S([x,d/2]);o+=`<g class="grip" data-nb="${k}" transform="translate(${c[0].toFixed(2)} ${c[1].toFixed(2)}) rotate(${dg.toFixed(3)})" style="cursor:ew-resize"><title>Ziehen: Breite ändern, rastet an der Wand ein (Alt = frei)</title><rect x="-8" y="-14" width="16" height="28" fill="transparent"/><rect x="-4" y="-9" width="8" height="18" rx="4" fill="#fff" stroke="${BLAU}" stroke-width="2"/></g>`}
 if(DR&&DR.moved&&DR.e===e){const c=S([DR.end==='a'?0:w,0]),l=DR.t.length*6.6+16;o+=`<g class="hint" data-nbtext="1" pointer-events="none"><rect x="${c[0]-l/2}" y="${c[1]-40}" width="${l}" height="22" rx="6" fill="#1f2a37"/><text x="${c[0]}" y="${c[1]-25}" text-anchor="middle" font-size="12" fill="#fff" font-family="${C.FONT}">${C.esc(DR.t)}</text></g>`}
 return o});

/* ================= Blende im Plan und im 3D ================= */
const ueb=(e,k,y)=>C.moebel.ueb(e,k,y);
const keile=(e,y0,y1)=>{const w=W(e),o=[];for(const [k,x,sg] of [['xa',0,-1],['xb',w,1]])if(e[k]&&ueb(e,k,y1)>.002)o.push([[x,y0],[x+sg*ueb(e,k,y0),y0],[x+sg*ueb(e,k,y1),y1],[x,y1]]);return o};
for(const k of Object.keys(SYM)){if(!frei({s:k}))continue;const S=SYM[k],alt=S.draw;S.draw=(w,d,e)=>e&&(e.xa||e.xb)?[...alt(w,d,e),...keile(e,Math.max(0,d-.02),d).map(P=>['l',P,1,1])]:alt(w,d,e)}
// Körper für mod/aussen.js: Blende so hoch wie das Möbel, vorne 2 cm stark
function blende3(e,K){if(!e.xa&&!e.xb||!frei(e))return[];const P=K.filter(s=>s.p&&!s.ug);if(!P.length)return[];const d=D(e),z0=Math.min(...P.map(s=>s.z0)),z1=Math.max(...P.map(s=>s.z1));return keile(e,Math.max(0,d-.02),d).map(p=>({p,z0,z1,c:P[0].c}))}

/* ================= Prüfung und «Beheben» ================= */
// wie weit das Element links/rechts in eine Wand ragt
function ragt(e){if(!passbar(e)||e.s==='dusche')return null;/* meldet mod/raumeinheit.js wie bisher */let best=null;for(const end of ['a','b']){const g=C.reihe.wandEnde(e,end);if(!g)continue;const t=end==='a'?g.x:W(e)-g.x;if(t>TOL&&(!best||t>best.t))best={t,end,g}}return best}
H.checks.push(()=>{const out=[];for(const e of C.M.symb||[]){if(!e||!e.p||e.lv!==C.M.cur)continue;const r=ragt(e);if(r)out.push(['f',`${nm(e)} ragt ${cm(r.t)} cm in die Wand ${r.g.nr}`,e.id])}return out});
function beheben(e){C.joints();const r=ragt(e);if(!r)return null;const a=C.reihe.wandEnde(e,'a'),b=C.reihe.wandEnde(e,'b');
 if(a&&b&&b.x-a.x<W(e)+TOL){const L=einpassen(e);if(L)return`${nm(e)} in die Nische eingepasst: ${cm(L.w)} cm breit.`;
  const w=W(e);e.p=Z.symXf(e)([(a.x+b.x)/2,D(e)/2]).map(r9);e.w=r6(b.x-a.x);if(e.s==='schrank_e')e.ww=1;return`${nm(e)}: Breite ${cm(w)} auf ${cm(e.w)} cm angepasst.`}
 const v=r.end==='a'?r.t:-r.t;e.p=Z.symXf(e)([W(e)/2+v,D(e)/2]).map(r9);return`${nm(e)} um ${cm(r.t)} cm aus der Wand ${r.g.nr} gerückt.`}
C.hgFix.push([/ ragt [\d,]+ cm in die Wand /,'Breite an die Nische anpassen',c=>{const e=C.findAny(c[2]);return e?beheben(e):null}]);

/* ================= Rechtsklick und Eigenschaften ================= */
H.ctx.push(x=>{const e=typeof x==='string'?C.findAny(x):x;if(!e||!e.p||!passbar(e))return[];if(e.ein)return[{t:'Einpassung lösen (Breite bleibt)',f:()=>{delete e.ein;C.commit();C.say(nm(e)+': Breite bleibt '+cm(W(e))+' cm, auch wenn sich die Wand verschiebt.')}}];
 const L=nische(e);if(!L||Math.abs(L.w-W(e))<1e-5&&e.s==='schrank_e')return[];return[{t:`In die Nische einpassen (${cm(L.w)} cm)`,f:()=>{if(einpassen(e)){C.commit();C.say(`${nm(e)}: ${cm(W(e))} cm, Wand zu Wand.`)}}}]});
H.propsAdd.push(e=>e&&e.ein&&frei(e)?`<p class="sub" data-wandmoebel>Eingepasst zwischen Wand ${C.esc(nr(e.ein.a.w))} und ${C.esc(nr(e.ein.b.w))}, geht mit den Wänden mit. Eigene Breite eintippen löst die Einpassung.</p>`:'');
C.wandmoebel={einrichten,frei,passbar,nische,einpassen,setzen,zug,zugW,ragt,beheben,blende3,cm};
