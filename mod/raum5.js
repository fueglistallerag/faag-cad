import {pcLaden} from './pcladen.js';
// mod:raum5 – Raumflächen exakt aus den Wänden (Christian 21.12.2026: «die Raumflächen hat es recht verrissen»)
// Vorher: Räume aus einem Zellraster (10 cm, Treppenstufen an schrägen Wänden), alte Rechteck-Räume blieben stehen,
// ein Raum über mehreren Feldern wurde nur auf das grösste Feld gekürzt → Flächen über Wänden, ausserhalb, Felder leer.
// Jetzt: Feld = Loch in der Vereinigung aller Wandumrisse (Rohbau, mit Gehrung, auch schräg), mit polygon-clipping genau gerechnet.
//  • Ein Polygon pro Raum, genau bis zur rohen Wandfläche; nie über einer Wand, nie ausserhalb.
//  • Jedes geschlossene Feld hat genau einen Raum; Name/Werte bleiben beim Raum, der am meisten im Feld liegt (mod:ug6 auch mit eben gezeichnetem Raum).
//  • Lücke < 5 cm zwischen Wänden (nicht ganz angeschlossen) gilt als geschlossen.
//  • Läuft, wenn sich die Wände eines Geschosses ändern (HOOKS.vorCommit, gleicher Rückgängig-Schritt),
//    und einmal beim Laden, wenn Räume über Wänden/ausserhalb liegen oder Felder leer sind (bereinigen).
const C=window.CAD;const H=C.HOOKS;H.vorCommit=H.vorCommit||[];
const RAUM0='Raum ?',GAP=.025/* halbe Lücke: < 5 cm schliesst */,AMIN=.3;
let PC=null;const PCU=new URL('./polygon-clipping.min.js',import.meta.url).href/* lokal (claude.ai-Fenster lädt keine fremden Adressen) */;
const laden=(async()=>{try{const m={exports:await pcLaden()};PC=m.exports&&m.exports.union?m.exports:null}catch(e){PC=null}return PC})();

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const r5=v=>Math.round(v*1e5)/1e5;
const open_=R=>{const P=R.slice();if(P.length>1&&P[0][0]===P[P.length-1][0]&&P[0][1]===P[P.length-1][1])P.pop();return P};
const close_=P=>P.concat([P[0]]);
function clean(P){let Q=open_(P).filter((p,i,a)=>{const q=a[(i+1)%a.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-6});
 let ch=true;while(ch&&Q.length>3){ch=false;for(let i=0;i<Q.length;i++){const a=Q[(i-1+Q.length)%Q.length],p=Q[i],b=Q[(i+1)%Q.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;if(Math.abs(cr(sub(p,a),sub(b,a)))/L<1e-6){Q.splice(i,1);ch=true;break}}}return Q}
// Ring um d nach aussen versetzen (Gehrung); Ring wird gegen den Uhrzeigersinn ausgerichtet
function offset(P0,d){let P=clean(P0);if(P.length<3)return P;if(area(P)<0)P=P.slice().reverse();const n=P.length,out=[];
 const nl=(a,b)=>{const e=sub(b,a),L=Math.hypot(e[0],e[1])||1;return[e[1]/L,-e[0]/L]};
 for(let i=0;i<n;i++){const a=P[(i-1+n)%n],p=P[i],b=P[(i+1)%n],n1=nl(a,p),n2=nl(p,b);const a1=[a[0]+n1[0]*d,a[1]+n1[1]*d],u1=sub(p,a),a2=[p[0]+n2[0]*d,p[1]+n2[1]*d],u2=sub(b,p),den=cr(u1,u2);
  let q;if(Math.abs(den)<1e-12*Math.hypot(...u1)*Math.hypot(...u2)+1e-14)q=a2;else{const t=cr(sub(a2,a1),u2)/den;q=[a1[0]+u1[0]*t,a1[1]+u1[1]*t]}
  const m=Math.hypot(q[0]-p[0],q[1]-p[1]);if(m>8*Math.abs(d)){const bx=(n1[0]+n2[0]),by=(n1[1]+n2[1]),bl=Math.hypot(bx,by)||1;q=[p[0]+bx/bl*8*d,p[1]+by/bl*8*d]}out.push(q)}
 return out}
// Umriss einer Wand (Rohbau, ohne Öffnungen): je Schicht ein Viereck mit den Schichtenden aus den Wandanschlüssen
// (bei Schichtenverschnitt enden Kern und Dämmung verschieden; nur die äusseren Kanten liessen Keile offen)
function wallRings(w){const I=C.infC.get(w.id)||C.info(w),E=C.J&&C.J.get(w.id);
 if(I&&E&&E[0]&&E[1]&&I.ly&&I.d){const n=I.ly.length,out=[];try{for(let i=0;i<n;i++){const R=[C.pt(I,E[0].lay[i][0],I.d[i]),C.pt(I,E[1].lay[i][0],I.d[i]),C.pt(I,E[1].lay[i][1],I.d[i+1]),C.pt(I,E[0].lay[i][1],I.d[i+1])];if(R.every(q=>isFinite(q[0])&&isFinite(q[1])))out.push(R)}}catch(e){}if(out.length)return out}
 if(!I||!I.n)return[];const h=I.T/2;return[[[w.a[0]+I.n[0]*h,w.a[1]+I.n[1]*h],[w.b[0]+I.n[0]*h,w.b[1]+I.n[1]*h],[w.b[0]-I.n[0]*h,w.b[1]-I.n[1]*h],[w.a[0]-I.n[0]*h,w.a[1]-I.n[1]*h]]]}
const wallsOf=lv=>C.M.walls.filter(w=>w.lv===lv&&!w.bg);
const geo=P=>[close_(P.map(q=>[r5(q[0]),r5(q[1])]))];
const mpArea=mp=>{let s=0;for(const pg of mp){s+=Math.abs(area(open_(pg[0])));for(const h of pg.slice(1))s-=Math.abs(area(open_(h)))}return s};
const bb=P=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}return[x0,y0,x1,y1]};
const bbOv=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
// Felder eines Geschosses: [{poly, A, bb}] und Vereinigung der Wände (U0, MultiPolygon)
const FC=new Map();
function felder(lv){if(!PC)return null;C.joints();const ws=wallsOf(lv);const sig=ws.map(w=>w.id+':'+w.a+':'+w.b+':'+(w.type||'')).join('|');const c=FC.get(lv);if(c&&c.sig===sig)return c.res;
 const res=rechnen(ws.flatMap(wallRings));FC.set(lv,{sig,res});return res}
// Felder aus Wandumrissen; mod/loggia ruft es mit einem Stück mehr (geschlossene offene Seite) auf
function rechnen(R0){const R=R0.map(clean).filter(P=>P.length>=3&&Math.abs(area(P))>1e-6);let res={F:[],U0:[],walls:R};
 if(R.length>=3){try{
  const U0=PC.union(...R.map(geo)),U=PC.union(...R.map(P=>geo(offset(P,GAP))));res.U0=U0;
  for(const pg of U)for(const h of pg.slice(1)){const hr=open_(h);if(Math.abs(area(hr))<AMIN*.5)continue;
   let g=PC.union(geo(offset(hr,GAP)));g=PC.difference(g,U0);let best=null,ba=0;for(const q of g){const a=Math.abs(area(open_(q[0])));if(a>ba){ba=a;best=q}}
   if(!best||ba<AMIN)continue;let poly=clean(open_(best[0])).map(q=>[r5(q[0]),r5(q[1])]);if(area(poly)<0)poly.reverse();
   res.F.push({poly,A:mpArea([best]),geo:[best],bb:bb(poly)})}}catch(e){console.warn('raum5 Felder',e);res={F:[],U0:[],walls:R,err:1}}}
 return res}
// Fast deckungsgleiche Flächen (Rest in der 7. Stelle) lassen die Bibliothek scheitern; 0 hiess «kein Raum im Feld» und gab einen zweiten «Raum ?» über dem Zimmer
const runde=(g,n)=>g.map(x=>Array.isArray(x[0])?runde(x,n):[Math.round(x[0]*n)/n,Math.round(x[1]*n)/n]);
const inter=(a,b)=>{for(const n of [0,1e5,1e4,1e3]){try{return mpArea(PC.intersection(n?runde(a,n):a,n?runde(b,n):b))}catch(e){}}return 0};
const named=r=>r.name&&!r.name.startsWith(RAUM0);
// Aussenräume (Loggia, Balkon, Terrasse …) haben eine offene Seite und eigene Grenzen (Balkon ausgezogen): nie an Wandfelder anpassen,
// nie löschen oder mit einem Innenraum verschmelzen (Christian 24.12.2026: Loggia samt Balkon verschwand bei 911)
const AUSSEN=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i,aussen=r=>AUSSEN.test(r.name||'');
const base=n=>String(n||'').replace(/ [b-z]$/,'');
// Räume eines Geschosses an die Felder anpassen. Rückgabe: {neu, weg, form}
// Aussenraum über einer Wand oder in einem Innenraum (Raum verschoben, Balkon zur Seite gezogen): auf die Wandflucht zurückschneiden, nie löschen
// (Christian 24.12.2026, 911: Loggia war um 94.5 cm über die Wand ins Wohnen gerutscht)
function kappen(lv,fx){fx=fx||felder(lv);if(!fx||fx.err||!fx.F.length||!PC)return 0;const F=fx.F;let n=0;
 const axR=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>=3&&aussen(r));if(!axR.length)return 0;
 const gOf=r=>geo(area(r.poly)<0?r.poly.slice().reverse():r.poly),FA=new Set(F.filter(f=>axR.reduce((s2,r)=>s2+inter(gOf(r),f.geo),0)>f.A/2));
 for(const r of axR){try{const cut=[...fx.U0,...F.filter(f=>!FA.has(f)).flatMap(f=>f.geo)];if(!cut.length)continue;const g=gOf(r),A1=Math.abs(area(open_(g[0])));
  if(cut.reduce((s2,c)=>s2+inter(g,[c]),0)<.05)continue;const D=PC.difference(g,...cut.map(x=>[x]));
  let best=null,ba=0;for(const q of D){const a=Math.abs(area(open_(q[0])));if(a>ba){ba=a;best=q}}
  if(best&&A1-ba>.05&&ba>A1*.4){let poly=clean(open_(best[0]).map(q=>[r5(q[0]),r5(q[1])]).filter((q,i,A)=>{const o=A[(i+1)%A.length];return Math.hypot(q[0]-o[0],q[1]-o[1])>.002}));if(area(poly)<0)poly.reverse();r.poly=poly;n++}}catch(e){console.warn('raum5 aussen',e)}}
 return n}
function anpassen(lv,NEU,nurNeu){NEU=NEU||new Set();const fx=felder(lv);if(!fx||fx.err||!fx.F.length)return null;const M=C.M,F=fx.F;let neu=0,weg=0,form=0,zus=0;
 if(!nurNeu)form+=kappen(lv,fx);
 const rs=M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>=3&&!aussen(r)),ax=M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>=3&&aussen(r)).map(r=>geo(area(r.poly)<0?r.poly.slice().reverse():r.poly));const home=new Map(),ov=new Map();
 for(const r of rs){const g=geo(area(r.poly)<0?r.poly.slice().reverse():r.poly),b=bb(r.poly);let best=-1,ba=0;
  F.forEach((f,i)=>{if(!bbOv(b,f.bb))return;const a=inter(g,f.geo);if(a>ba+1e-9){ba=a;best=i}});
  ov.set(r,ba);if(best>=0&&ba>.05)home.set(r,best)}
 const st=(M.stairs||[]).filter(s=>s.lv===lv);const stOf=s=>{try{return s.poly||(C.stairGeo&&C.stairGeo(s).poly)}catch(e){return null}};
 const drop=new Set();
 F.forEach((f,i)=>{const H0=rs.filter(r=>home.get(r)===i);let keep;
  if(!H0.length){if(f.A<1)return;if(ax.reduce((s2,g)=>s2+inter(g,f.geo),0)>f.A/2)return;/* Feld gehört zur Loggia */if(nurNeu&&M.rooms.some(r=>r.lv===lv&&r.poly&&C.inPoly(C.labelPt(f.poly),r.poly)))return;const c=C.labelPt(f.poly);if(st.some(s=>{const p=stOf(s);return p&&C.inPoly(c,p)})&&f.A<6)return;
   M.rooms.push({id:C.nid('R'),lv,name:RAUM0,nutz:'Wohnen',poly:f.poly.map(q=>[...q])});neu++;return}
  // Name: der benannte Raum mit dem grössten Anteil im Feld; Teilstücke «Zimmer 2 b» zählen zum Grundnamen
  // eben neu gezeichneter Raum (Werkzeug Raum, KI) geht vor und verschwindet nie
  // (nur wenn er das Feld zur Hälfte füllt oder kein älterer benannter Raum drin ist; sonst bleibt er, wie er ist)
  // mod:ug6 nie zwei Räume (Stempel) in einem Feld (Christian 21.12.2026 «1.6 und 1.7 im selben Raum»): ein eben gezeichneter Raum mit Namen
  // übernimmt das Feld, ein neuer «Raum ?» weicht dem benannten; alle übrigen Räume im Feld gehen im Raum auf
  const N=H0.filter(r=>named(r)&&!NEU.has(r.id)).sort((a,b)=>ov.get(b)-ov.get(a)),nuA=H0.filter(r=>NEU.has(r.id)),nu=nuA.filter(r=>named(r)||!N.length);
  keep=nu.length?nu[nu.length-1]:N[0]||H0.filter(r=>!NEU.has(r.id)).sort((a,b)=>ov.get(b)-ov.get(a))[0]||nuA[nuA.length-1];
  if(!keep)return;
  // beim Laden (nurNeu): nur Reste desselben Raums («Zimmer b») und «Raum ?» aufgeben, nie einen anderen benannten Raum (Christian 24.12.2026: Loggia bei 911 verschwunden)
  for(const r of H0)if(r!==keep){if(nurNeu&&named(r)&&base(r.name)!==base(keep.name))continue;drop.add(r);if(named(r)&&named(keep))zus++}
  if(keep.name&&keep.name.startsWith(RAUM0))keep.name=RAUM0;
  if(keep.name&&/ [b-z]$/.test(keep.name)&&!N.some(x=>x!==keep&&base(x.name)===base(keep.name))&&!M.rooms.some(x=>x!==keep&&!drop.has(x)&&x.lv===lv&&x.name===base(keep.name)))keep.name=base(keep.name);
  if(nurNeu&&named(keep)&&ov.get(keep)<.5*Math.abs(area(keep.poly)))return;/* liegt mehr als die Hälfte ausserhalb (Loggia, Balkon): Form bleibt */
  if(JSON.stringify(keep.poly)!==JSON.stringify(f.poly)){keep.poly=f.poly.map(q=>[...q]);form++;delete keep.vwBase;delete keep.vwPoly}});
 // Räume ohne Feld: über Wänden/ausserhalb liegende Reste weg; frei gezeichnete Räume ohne Wände ringsum bleiben
 // Raum mit Namen, dessen Wände aufgegangen sind (Wand gelöscht, gekürzt, verschoben): Name und Angaben bleiben, die Lücke meldet mod/loggia
 // (Christian 26.12.2026, 911: «Loggia ist auch komplett rausgefallen und es hat keine Raumbezeichnung mehr»)
 for(const r of rs){if(home.has(r)||drop.has(r)||NEU.has(r.id))continue;const g=geo(area(r.poly)<0?r.poly.slice().reverse():r.poly);const aw=fx.U0.length?inter(g,fx.U0):0;
  if(named(r)&&ov.get(r)+aw<.3*Math.abs(area(r.poly)))continue;
  if(!named(r)||(!nurNeu&&(aw>.02||ov.get(r)>0)))drop.add(r)}
 if(drop.size){if(C.sel&&[...drop].some(r=>r.id===C.sel))C.sel=null;M.rooms=M.rooms.filter(r=>!drop.has(r));weg=drop.size-zus}
 return{neu,weg,form,zus}}
// Prüfen ohne zu ändern: liegt etwas schief? (beim Laden)
function schief(lv){const fx=felder(lv);if(!fx||fx.err||!fx.F.length)return false;const rs=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>=3);
 for(const r of rs){const g=geo(area(r.poly)<0?r.poly.slice().reverse():r.poly);if(inter(g,fx.U0)>.02)return true}
 for(const r of C.M.rooms){if(r.lv!==lv||!aussen(r)||!r.poly||r.poly.length<3)continue;if(inter(geo(area(r.poly)<0?r.poly.slice().reverse():r.poly),fx.U0)>.05)return true}
 // Feld ganz ohne Raum allein gilt nicht als verrissen (neue Modelle aus Skripten); Feld mit Raumstücken schon
 for(const f of fx.F){if(f.A<1)continue;const c=C.labelPt(f.poly);const n=rs.filter(r=>C.inPoly(c,r.poly)).length;if(n>1)return true;const cov=rs.reduce((s,r)=>s+inter(geo(area(r.poly)<0?r.poly.slice().reverse():r.poly),f.geo),0);if(cov>.05&&Math.abs(cov-f.A)>.02)return true}
 return false}
let WSIG={},WM=null,AKTIV=true;
const wSig=lv=>wallsOf(lv).map(w=>w.id+':'+w.a.map(v=>v.toFixed(3))+':'+w.b.map(v=>v.toFixed(3))+':'+(w.type||'')).join('|');
function melde(s){if(!s)return;const t=[];if(s.neu)t.push(s.neu+(s.neu===1?' Raum':' Räume')+' aus den Wänden («'+RAUM0+'», Namen antippen)');if(s.zus)t.push(s.zus+(s.zus===1?' Raum':' Räume')+' mit dem Nachbarraum zusammengelegt (Wand weg)');if(s.weg)t.push(s.weg+(s.weg===1?' Raumrest':' Raumreste')+' über Wänden/ausserhalb entfernt');if(t.length)setTimeout(()=>C.say(t.join(' · ')+'.'),0)}
const summe=(a,b)=>b?{neu:a.neu+b.neu,weg:a.weg+b.weg,form:a.form+b.form,zus:a.zus+(b.zus||0)}:a;
function verschoben(lv,prev){if(!prev||!prev.store)return null;const pw=new Map((prev.store.walls||[]).map(w=>[w.id,w])),ws=wallsOf(lv);if(!ws.length)return null;let v=null;
 for(const w of ws){const o=pw.get(w.id);if(!o||!o.a||!o.b)return null;const d=[w.a[0]-o.a[0],w.a[1]-o.a[1]],d2=[w.b[0]-o.b[0],w.b[1]-o.b[1]];if(Math.hypot(d[0]-d2[0],d[1]-d2[1])>1e-6)return null;if(!v)v=d;else if(Math.hypot(d[0]-v[0],d[1]-v[1])>1e-6)return null}
 if(!v||Math.hypot(v[0],v[1])<1e-6)return null;const pr=new Map((prev.store.rooms||[]).map(r=>[r.id,r]));
 if(C.M.rooms.some(r=>{if(r.lv!==lv)return false;const o=pr.get(r.id);return !o||JSON.stringify(o.poly)!==JSON.stringify(r.poly)}))return null;return v}
// Räume, die seit dem letzten Speichern dazugekommen sind (aus dem letzten Stand C.lastSnap)
function neuIds(){const ids=new Set((C.M.rooms||[]).map(r=>r.id));try{const t=C.lastSnap||'';for(const m of t.matchAll(/"id":"(R[^"]*)"/g))ids.delete(m[1])}catch(e){}return ids}
function lauf(lvs,NEU,nurNeu){let s={neu:0,weg:0,form:0,zus:0};for(const lv of lvs){try{s=summe(s,anpassen(lv,NEU,nurNeu))}catch(e){console.warn('raum5',e)}}return s}
H.vorCommit.push(()=>{if(!AKTIV||!PC)return;try{const M=C.M;if(!M||!M.walls||!M.rooms)return;let frisch=false;if(WM!==(M.ulKey||'ohne')){WM=M.ulKey||'ohne';WSIG={};for(const l of M.levels)WSIG[l.id]=wSig(l.id);frisch=true}/* neues Projekt; Rückgängig/ersetztes Modell behalten den Stand */
 const lvs=[];for(const l of M.levels){const s=wSig(l.id);if(WSIG[l.id]!==s){lvs.push(l.id);WSIG[l.id]=s}}
 // Alle Wände eines Geschosses gleich verschoben (Skript, Erweiterung), Räume nicht: Räume mitnehmen statt neu schneiden
 if(lvs.length){let prev=null;try{prev=JSON.parse(C.lastSnap||'null')}catch(e){}for(const lv of lvs.slice()){const v=verschoben(lv,prev);if(!v)continue;lvs.splice(lvs.indexOf(lv),1);
  for(const r of M.rooms)if(r.lv===lv&&r.poly){r.poly=r.poly.map(q=>[r5(q[0]+v[0]),r5(q[1]+v[1])]);if(r.lp)r.lp=[r.lp[0]+v[0],r.lp[1]+v[1]]}}}
 const NEU=frisch?new Set():neuIds();/* anderes Projekt geladen: lastSnap gehört zum alten */for(const r of M.rooms)if(NEU.has(r.id)&&!lvs.includes(r.lv))lvs.push(r.lv);// neuer Raum (von Hand/KI/Erweiterung) ersetzt «Raum ?» im selben Feld
 if(lvs.length){const s=lauf(lvs,NEU);if(s.form||s.neu||s.weg||s.zus)C.refitRooms=false;melde(s)}
 for(const l of M.levels)if(!lvs.includes(l.id)&&kappen(l.id))setTimeout(()=>C.say('Loggia/Balkon lag über einer Wand: auf die Wandflucht zurückgesetzt. Ctrl+Z holt zurück.'),0)}catch(e){console.warn('raum5',e)}});
// Beim Laden: verrissene Räume bereinigen (eigener Rückgängig-Schritt)
let LM=null;
async function nachLaden(){await laden;if(!PC||!C.M)return;const k=C.M.ulKey||'ohne';if(k===LM)return;LM=k;const M=C.M;WM=M.ulKey||'ohne';WSIG={};for(const l of M.levels)WSIG[l.id]=wSig(l.id);
 const lvs=M.levels.map(l=>l.id).filter(lv=>{try{return schief(lv)}catch(e){return false}});if(!lvs.length)return;
 let kp=0;for(const l of lvs)kp+=kappen(l);/* Loggia über einer Wand: zurückschneiden, nie löschen */const s=lauf(lvs,null,true);if(kp&&!(s.form||s.neu||s.weg||s.zus))s.form=kp;/* beim Laden nur fehlende Räume ergänzen, nie etwas löschen oder umformen (911: Loggia samt Balkon weg) */if(s.form||s.neu||s.weg||s.zus){C.commit();setTimeout(()=>C.say(s.neu&&!s.weg&&!s.zus?s.neu+(s.neu===1?' Fläche':' Flächen')+' zwischen Wänden ohne Raum: wieder als «'+RAUM0+'» eingesetzt. Namen antippen und eintippen.':'Raumflächen an die Wände angepasst ('+lvs.length+(lvs.length===1?' Geschoss':' Geschosse')+'). Ctrl+Z holt zurück.'),0)}}
H.start.push(()=>{nachLaden()});H.refresh.push(()=>{if(C.M&&(C.M.ulKey||'ohne')!==LM)setTimeout(nachLaden,0)});// anderes Projekt geladen (Rückgängig behält ulKey)
C.raum5={felder,rechnen,wallRings,inter:(a,b)=>PC?inter(a,b):0,geo:P=>geo(area(P)<0?P.slice().reverse():P),named,aussen,get PC(){return PC},anpassen,kappen,schief,lauf,bereit:()=>laden,get aktiv(){return AKTIV&&!!PC},set aktiv(v){AKTIV=!!v},offset};
// Vorschau der Befehlszeile (#kiPrev, «Ausführen») nie unter der Minileiste: solange sie offen ist, Minileiste ausblenden
// (fiel auf, als ein zusammengelegter Raum die Auswahl und damit die Lage der Minileiste änderte; Test 92)
{const s=document.createElement('style');s.textContent='body:has(#kiPrev #kiNo) #fxbar.k3bar{display:none!important}';document.head.appendChild(s)}
