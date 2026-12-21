// mod:ausschnitt – Geometerplan und Projekt zusammensetzen (Christian 21.12.2026: «wie setzen wir dies zusammen? Der Geometerplan
// ist meist zu gross, diesen müssten wir zuschneiden können und das Projekt dort richtig einsetzen können? Ist der Geometerplan
// schon georeferenziert? Wenn ich die Parzelle angebe … und nicht die Adresse, da wir für das Projekt in Villmergen die Parzelle
// zwar wissen, aber noch keine Adresse haben.»)
//  1. Geometerplan in LV95 (mod/unterlage3.js erkennt das selbst): liegt das Projekt neben dem Plan (Gebäudemitte mehr als 20 m
//     ausserhalb), setzt es das CAD von selbst auf die Parzelle: zuerst die Parzelle aus geo.admin.ch (mod:parzelle), sonst die
//     Parzellennummer der Projektdaten (BAUZENTRO) im Plan (Text in einer geschlossenen Liegenschaft). Noch keine Georeferenz:
//     dieselbe Suche ersetzt die Rückfrage «Projektnullpunkt aus dem Geometerplan» (HOOKS.ul3Ziel).
//  2. Ausschnitt: grosse Pläne (über 300 m) werden auf Parzelle + 50 m zugeschnitten (u.g3.clip, Dateikoordinaten). Der Rest bleibt
//     in den Daten, ist nur ausgeblendet; «Alles zeigen», Fang und Zoomgrenzen zählen nur den Ausschnitt (mod/unterlage3.js).
//     Rahmen anklicken → Griffe an Ecken und Seiten ziehen. Rechtsklick in den Plan: «Geometerplan: ganz zeigen / Ausschnitt
//     Parzelle + 50 m / Ausschnitt anpassen», Befehle «ausschnitt», «ganzer geometerplan», «projekt auf parzelle».
const C=window.CAD,H=C.HOOKS;
const U=()=>window.UNTERLAGE;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],len=a=>Math.hypot(a[0],a[1]);
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const G=()=>C.GEL&&C.GEL.G();
const RAND=50,GROSS=300,WEIT=20;
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const mitte=P=>{let A=0,x=0,y=0;const o=P[0];for(let i=0;i<P.length;i++){const a=sub(P[i],o),b=sub(P[(i+1)%P.length],o),c=a[0]*b[1]-b[0]*a[1];A+=c;x+=(a[0]+b[0])*c;y+=(a[1]+b[1])*c}
 if(Math.abs(A)<1e-9)return P.reduce((s,q)=>[s[0]+q[0]/P.length,s[1]+q[1]/P.length],[0,0]);return add(o,[x/(3*A),y/(3*A)])};
const boxP=P=>[Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1])),Math.max(...P.map(q=>q[0])),Math.max(...P.map(q=>q[1]))];
const nrOf=p=>String((p&&p.parzelle)||'').replace(/^\s*(?:parz(?:elle)?\.?|nr\.?|kat\.?)\s*/i,'').trim();
const alle=()=>{const A=U()&&U().UL;return A?Object.values(A).flat():[]};
const geoUL=()=>alle().filter(u=>u.g3&&u.g3.lv95);
const DATA=()=>(C.ul3&&C.ul3.DATA)||{};
const save=()=>{try{U().save()}catch(e){}};

/* ---------------- Projekt und Parzelle in LV95 ---------------- */
function toLV(p){const g=G();return g&&g.o?add(g.o,RT(p,g.rot||0)):null}
function projMitte(){const Hh=C.GEL?C.GEL.footHull():[];if(Hh.length>2)return mitte(Hh);const e=C.M.walls.length?C.extents(C.M.cur):null;return e?[(e[0]+e[2])/2,(e[1]+e[3])/2]:[0,0]}
// geschlossene Liegenschaften des Plans (Dateikoordinaten)
function ringe(D){const out=[];for(const e of (D.by&&D.by.parz)||[]){const s=D.ES[e],n=D.EN[e];if(n<3)continue;const R=[];for(let k=0;k<n;k++)R.push([D.P[2*(s+k)],D.P[2*(s+k)+1]]);
  if(!D.EC[e]&&len(sub(R[0],R[n-1]))>.05)continue;if(!D.EC[e])R.pop();const A=Math.abs(area(R));if(A<5)continue;out.push({R,A})}return out}
// Parzelle mit der Nummer nr im Plan: Text = Nummer in einer geschlossenen Liegenschaft (kleinste, die den Text enthält)
function parzImPlan(D,nr){if(!nr||!D||!D.T)return null;const want=String(nr).trim().toLowerCase();const R=ringe(D);let best=null;
 for(const t of D.T){const s=String(t.s||'').trim().toLowerCase().replace(/^(?:parz\.?|nr\.?)\s*/,'');if(s!==want)continue;const p=[t.x,t.y];
  const r=R.filter(o=>inPoly(p,o.R)).sort((a,b)=>a.A-b.A)[0];const c=r?{m:mitte(r.R),R:r.R,A:r.A,nr:String(nr)}:{m:p,R:null,A:0,nr:String(nr)};
  if(!best||(c.R&&!best.R))best=c}
 return best}
// Parzelle aus geo.admin.ch (mod:parzelle) in Dateikoordinaten
function parzLVinFile(u){const g=G();if(!g||!g.parzLV||g.parzLV.length<3)return null;return g.parzLV.map(q=>sub(q,u.g3.o))}
const inBox=(p,b,r=0)=>p[0]>=b[0]-r&&p[0]<=b[2]+r&&p[1]>=b[1]-r&&p[1]<=b[3]+r;
function planBoxLV(u,D){const b=D.bb,o=u.g3.o;return[b[0]+o[0],b[1]+o[1],b[2]+o[0],b[3]+o[1]]}

/* ---------------- 1) Projekt auf die Parzelle ---------------- */
// ohne Georeferenz (mod/unterlage3.js lv95Setzen): Parzelle der Projektdaten im Plan → dorthin, ohne Rückfrage
H.ul3Ziel=H.ul3Ziel||[];
H.ul3Ziel.push((u,D)=>{const z=parzImPlan(D,nrOf(C.pkGet()));if(!z)return null;if(z.R)NEUPARZ={u,R:z.R,nr:z.nr};const g=G();return{...z,o:E=>sub(E,RT(projMitte(),(g&&g.rot)||0))}});
let NEUPARZ=null;
function parzAusPlan(){// Liegenschaft aus dem Plan als Parzelle übernehmen, wenn keine da ist
 const x=NEUPARZ;NEUPARZ=null;const g=G();if(!x||!g||!g.o||(g.parz.length>2&&g.parzQ))return'';
 const P=x.R.map(q=>{const E=add(q,x.u.g3.o);return RT(sub(E,g.o),-(g.rot||0))});if(area(P)<0)P.reverse();
 g.parz=P;g.edges=P.map(()=>({t:'n'}));if(!g.nr)g.nr=x.nr;return`Parzelle ${x.nr} aus dem Geometerplan übernommen (${Math.round(Math.abs(area(P)))} m²).`}
function setzen(u,D,warum){const g=G();if(!g||!g.o)return'';const pm=projMitte(),E0=toLV(pm),pb=planBoxLV(u,D);
 if(inBox(E0,pb,WEIT)&&!warum)return'';
 let z=null,q='';const PZ=parzLVinFile(u);
 if(PZ&&inBox(add(mitte(PZ),u.g3.o),pb)){z={m:mitte(PZ),nr:(g.parzQ&&g.parzQ.nr)||g.nr};q='geo.admin.ch'}
 if(!z){const f=parzImPlan(D,nrOf(C.pkGet())||g.nr);if(f){z=f;q='Geometerplan';if(f.R&&!g.parzQ)NEUPARZ={u,R:f.R,nr:f.nr}}}
 if(!z){const d=len(sub(E0,[(pb[0]+pb[2])/2,(pb[1]+pb[3])/2]));
  return`Das Projekt liegt ${d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m'} neben dem Geometerplan, und die Parzelle ${nrOf(C.pkGet())||''} ist darin nicht zu finden. Rechtsklick in die Parzelle › «Projekt hierher setzen».`}
 if(g.parzQ&&q==='Geometerplan')return'';// Parzelle aus geo.admin.ch liegt nicht im Plan: Projekt bleibt dort (Deckung meldet es)
 const ziel=add(u.g3.o,z.m),d=len(sub(E0,ziel));if(d<1)return'';
 const o=sub(ziel,RT(pm,g.rot||0));verlegen(o);
 const t=parzAusPlan();return`Projekt ${d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m'} verschoben: auf Parzelle ${z.nr||''} (${q}).`+(t?' '+t:'')+' Rückgängig mit Ctrl+Z.'}
function verlegen(o){const g=G(),weit=g.o&&len(sub(o,g.o))>200;
 if(weit){g.nb=g.nb.filter(x=>!x.auto);g.geb=g.geb.filter(x=>!x.auto);g.gebT=[];g.avTxt=[];g.grpt=[];g.nrP=null;g.strL=[];g.umg=null}
 C.geo.set({E:o[0],N:o[1]});for(const x of geoUL())if(C.ul3.geoPlace)C.ul3.geoPlace(x);
 if(weit)for(const f of H.geoGefunden||[])try{f({E:o[0],N:o[1]})}catch(e){console.warn(e)}}
H.ul3Lage=H.ul3Lage||[];
H.ul3Lage.push((u,D)=>{let t=setzen(u,D)||'';if(!t){const p=parzAusPlan();if(p)t=p}const k=autoClip(u,D);if(k)t+=(t?' ':'')+k;if(t)C.commit();return t});

/* ---------------- 2) Ausschnitt ---------------- */
function clipVorschlag(u,D){const g=G();let B=null;const PZ=parzLVinFile(u);
 if(PZ&&inBox(add(mitte(PZ),u.g3.o),planBoxLV(u,D)))B=boxP(PZ);
 else{const f=parzImPlan(D,nrOf(C.pkGet())||(g&&g.nr));if(f&&f.R)B=boxP(f.R);else if(f)B=[f.m[0]-15,f.m[1]-15,f.m[0]+15,f.m[1]+15]}
 if(!B&&g&&g.o){const Hh=C.GEL.footHull(),P=(g.parz.length>2?g.parz:Hh.length>2?Hh:null);if(P){const L=P.map(q=>sub(toLV(q),u.g3.o));if(inBox(mitte(L),D.bb))B=boxP(L)}}
 if(!B)return null;return[Math.max(D.bb[0],B[0]-RAND),Math.max(D.bb[1],B[1]-RAND),Math.min(D.bb[2],B[2]+RAND),Math.min(D.bb[3],B[3]+RAND)].map(v=>+v.toFixed(3))}
function autoClip(u,D){if(!u.g3||u.g3.clip||u.g3.clipAus)return'';const b=D&&D.bb;if(!b||Math.max(b[2]-b[0],b[3]-b[1])<GROSS)return'';
 const c=clipVorschlag(u,D);if(!c)return'';u.g3.clip=c;delete C.ul3.RC[u.id];save();
 return`Geometerplan zugeschnitten auf Parzelle + ${RAND} m (${Math.round(c[2]-c[0])} × ${Math.round(c[3]-c[1])} m, Rest ausgeblendet – Rahmen anklicken zum Anpassen, Rechtsklick «Geometerplan ganz zeigen»).`}
function setClip(u,c,msg){u.g3.clip=c;if(!c)u.g3.clipAus=1;else delete u.g3.clipAus;delete C.ul3.RC[u.id];save();C.renderPlan();if(msg)C.say(msg)}
function ganz(){const L=geoUL().filter(u=>u.g3.clip);if(!L.length)return'Kein zugeschnittener Geometerplan.';for(const u of L)setClip(u,null);SEL=null;if(C.allesZeigen)C.allesZeigen();return'Geometerplan ganz gezeigt (Ausschnitt aufgehoben).'}
function zuschneiden(){let n=0;for(const u of geoUL()){const D=DATA()[u.id];if(!D)continue;const c=clipVorschlag(u,D);if(c){setClip(u,c);n++}}
 if(!n)return'Keine Parzelle für den Ausschnitt: zuerst die Parzelle laden (Projektdaten) oder das Projekt auf den Plan setzen.';if(C.allesZeigen)C.allesZeigen();return`Geometerplan auf Parzelle + ${RAND} m zugeschnitten.`}

/* Rahmen und Griffe im Grundriss */
let SEL=null,DRAG=null;
const cornersF=c=>[[c[0],c[1]],[c[2],c[1]],[c[2],c[3]],[c[0],c[3]]];
// Griffe: 0..3 Ecken, 4..7 Seitenmitten (unten, rechts, oben, links)
function griffe(u){const c=C.ul3.clipOf(u);if(!c)return[];const F=cornersF(c);return F.concat([[(c[0]+c[2])/2,c[1]],[c[2],(c[1]+c[3])/2],[(c[0]+c[2])/2,c[3]],[c[0],(c[1]+c[3])/2]]).map(f=>U().F2M(u,f))}
const zeigOk=()=>(C.viewMode==='plan'||C.viewMode==='beide')&&!C.blatt&&!C.printing;
H.planDraw.push(lv=>{if(!zeigOk())return'';let o='';
 for(const u of (U()&&U().UL[lv])||[]){if(!u.g3||!u.vis)continue;const c=C.ul3.clipOf(u);if(!c)continue;const P=cornersF(c).map(f=>C.W2S(U().F2M(u,f))),on=SEL===u.id;
  o+=`<polygon data-ausrahmen="${u.id}" points="${P.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="none" stroke="${on?'#0a84ff':'#9aa3ad'}" stroke-width="${on?1.4:1}" stroke-dasharray="6 4" pointer-events="none"/>`;
  if(on)o+=griffe(u).map((m,i)=>{const s=C.W2S(m);return`<rect data-ausgriff="${i}" x="${(s[0]-5).toFixed(1)}" y="${(s[1]-5).toFixed(1)}" width="10" height="10" fill="#fff" stroke="#0a84ff" stroke-width="1.4" pointer-events="none"/>`}).join('')}
 return o?`<g data-ausschnitt="1">${o}</g>`:''});
function aufRahmen(p){const tol=7/C.pv.s;for(const u of (U()&&U().UL[C.M.cur])||[]){if(!u.g3||!u.vis)continue;const c=C.ul3.clipOf(u);if(!c)continue;
  if(SEL===u.id){const G2=griffe(u);for(let i=0;i<G2.length;i++)if(len(sub(G2[i],p))<tol*1.3)return{u,i}}
  const P=cornersF(c).map(f=>U().F2M(u,f));for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],v=sub(b,a),L2=v[0]*v[0]+v[1]*v[1]||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/L2));if(len(sub(p,[a[0]+v[0]*t,a[1]+v[1]*t]))<tol)return{u,i:-1}}}
 return null}
const frei=()=>!C.tool||C.tool==='sel'||C.tool==='unterlage';
H.down.push((e,p)=>{if(!zeigOk()||e.button!==0||!frei())return false;const h=aufRahmen(p);
 if(!h){if(SEL){SEL=null;C.renderPlan()}return false}
 if(h.i<0||SEL!==h.u.id){SEL=h.u.id;C.renderPlan();C.say('Ausschnitt des Geometerplans: Griffe an Ecken und Seiten ziehen. Esc beendet.');return true}
 DRAG={u:h.u,i:h.i,c0:C.ul3.clipOf(h.u).slice()};return true});
H.move.push((e,p)=>{if(!DRAG)return false;const u=DRAG.u,D=DATA()[u.id];if(!D)return false;const f=U().M2F(u,p),c=DRAG.c0.slice(),i=DRAG.i,MIN=10;
 const L=i===0||i===3||i===7,R=i===1||i===2||i===5,B=i===0||i===1||i===4,T=i===2||i===3||i===6;
 if(L)c[0]=Math.min(f[0],c[2]-MIN);if(R)c[2]=Math.max(f[0],c[0]+MIN);if(B)c[1]=Math.min(f[1],c[3]-MIN);if(T)c[3]=Math.max(f[1],c[1]+MIN);
 c[0]=Math.max(c[0],D.bb[0]);c[1]=Math.max(c[1],D.bb[1]);c[2]=Math.min(c[2],D.bb[2]);c[3]=Math.min(c[3],D.bb[3]);
 u.g3.clip=c.map(v=>+v.toFixed(3));delete C.ul3.RC[u.id];C.renderPlan();return true});
H.up.push(()=>{if(!DRAG)return false;const u=DRAG.u;DRAG=null;save();const c=u.g3.clip;C.say(`Ausschnitt ${Math.round(c[2]-c[0])} × ${Math.round(c[3]-c[1])} m.`);return true});
H.keys.push((e,k)=>{if(k==='Escape'&&(SEL||DRAG)){SEL=null;DRAG=null;C.renderPlan();return true}return false});

/* Rechtsklick, Befehle */
H.ctxLeer=H.ctxLeer||[];
H.ctxLeer.push(p=>{if(C.viewMode!=='plan'||!geoUL().length)return[];const L=[],zu=geoUL().some(u=>C.ul3.clipOf(u));
 if(zu)L.push({t:'Geometerplan ganz zeigen',f:()=>C.say(ganz())},{t:'Ausschnitt anpassen (Griffe)',f:()=>{const u=geoUL().find(x=>C.ul3.clipOf(x));SEL=u&&u.id;C.renderPlan()}});
 L.push({t:`Ausschnitt Parzelle + ${RAND} m`,f:()=>C.say(zuschneiden())},{t:'Projekt hierher setzen',f:()=>C.say(hierher(p))});return L});
// «Projekt hierher setzen»: Gebäudemitte auf den Punkt (in einer Liegenschaft des Plans: auf deren Mitte)
function hierher(p){const g=G();if(!g||!g.o)return'Zuerst die Lage setzen (Parzelle oder Geometerplan laden).';let ziel=toLV(p),nr='';
 for(const u of geoUL()){const D=DATA()[u.id];if(!D)continue;const f=sub(ziel,u.g3.o),r=ringe(D).filter(o=>inPoly(f,o.R)).sort((a,b)=>a.A-b.A)[0];
  if(r){ziel=add(mitte(r.R),u.g3.o);const t=(D.T||[]).find(t=>inPoly([t.x,t.y],r.R)&&/^\d{1,5}$/.test(String(t.s).trim()));nr=t?String(t.s).trim():'';if(!g.parzQ)NEUPARZ={u,R:r.R,nr};break}}
 const pm=projMitte(),o=sub(ziel,RT(pm,g.rot||0)),d=len(sub(toLV(pm),ziel));verlegen(o);const t=parzAusPlan();C.commit();if(C.allesZeigen)C.allesZeigen();
 return`Projekt ${Math.round(d)} m verschoben${nr?' auf Parzelle '+nr:''}.`+(t?' '+t:'')+' Rückgängig mit Ctrl+Z.'}
H.commands.push(s=>{if(/^(ausschnitt|geometerplan zuschneiden|zuschneiden)$/.test(s))return zuschneiden();
 if(/^(ganzer geometerplan|geometerplan ganz( zeigen)?|ausschnitt aus)$/.test(s))return ganz();
 if(/^projekt auf (die )?parzelle( setzen)?$/.test(s)){const u=geoUL()[0],D=u&&DATA()[u.id];if(!D)return'Kein Geometerplan in LV95 geladen.';const t=setzen(u,D,true);C.commit();if(C.allesZeigen)C.allesZeigen();return t||'Das Projekt liegt schon auf der Parzelle.'}
 return null});
// bestehende Projekte: grosser Geometerplan ohne Ausschnitt → einmal zuschneiden, sobald die Daten geladen sind
const AUTO=new Set(),ALT=new Set();H.start.push(()=>{ALT.clear();for(const u of geoUL())ALT.add(u.id)});// neu geladene Pläne: H.ul3Lage
H.refresh.push(()=>{for(const u of geoUL()){if(!ALT.has(u.id)||u.g3.clip||u.g3.clipAus||AUTO.has(u.id))continue;const D=DATA()[u.id];if(!D)continue;AUTO.add(u.id);const t=autoClip(u,D);if(t)setTimeout(()=>{C.renderPlan();C.say(t)},0)}});
C.ausschnitt={projMitte,setzen,zuschneiden,ganz,hierher,parzImPlan,clipVorschlag,get SEL(){return SEL}};
