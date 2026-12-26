import {pcLaden as pcHolen} from './pcladen.js';
// mod:fugen – Fugenplan Unterlagsboden je Geschoss, automatisch aus dem Modell (Christian 19.12.2026: «Fugenplan für die
// Fugen im Unterlagsboden und Aussparungen für Dusche oder Badwanne … automatisch erstellen»).
// Standard (Christian 19.12.2026 «meistens Anhydrit»): Anhydrit mit Bodenheizung. Schräge Wände: Fugen rechtwinklig zur längsten Raumkante, keine Zwickel.
// Regeln: SIA 251:2008 Schwimmende Estriche, suissetec 2012, Merkblatt Unternehmer (Büro «4 Admin»/Bodenbelag):
//  Zement-UB mit Bodenheizung Feld ≤ 30 m², Seite ≤ 6 m, 1:1.5; ohne 40 m², 8 m, 1:2. Anhydrit mit Bodenheizung 40 m², 8 m, 1:1.5; ohne frei.
// Einteilung (Christian 26.12.2026 am Fugenplan 911: «Fugen bei Türen dort wo der Türanschlag ist», «Raumecken, bei Räumen bis 12m2
//  keine Unterteilung», «Bei Treppenaustritt kommt eine Abschalung hin»; Muster Büro 617 (WG2) 039):
//  Bewegungsfuge an jeder Türe genau unter dem geschlossenen Türblatt; Räume bis 15 m² (Bürovorgabe, Grundlagen; Christian 26.12.2026 08:23, vorher 12) bleiben ganz,
//  grössere werden an einspringenden Raumecken geteilt. Feldgrösse und Seitenlänge werden eingehalten, das Seitenverhältnis ist ein
//  Richtwert und nur ein Hinweis. Im Treppenloch gibt es keinen Unterlagsboden, sein freier Rand ist abgeschalt, ebenso der von
//  Dusche und Wanne. Randdämmstreifen an allen Wänden.
// Ansicht «fu:<Geschoss>» (XV.fu): Grundriss gedimmt, darüber der Fugenplan; aufs Planblatt über «Ansicht platzieren».
// Bedienung im Plan: Fuge ziehen, Rechtsklick (Fuge löschen/hinzufügen, Unterlagsboden, Bodenheizung, automatisch neu einteilen).
// Abweichungen von Hand: C.M.fugen.rooms[raumId]={sig,cuts} – gelten, solange Raum und Aussparungen gleich bleiben.
const C=window.CAD,H=C.HOOKS,XV=H.views;
const esc=s=>C.esc(String(s==null?'':s)),$=s=>document.querySelector(s);
const setView=v=>(C.setView||window.__cad.setView)(v);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const f1=x=>(Math.round(x*10)/10).toFixed(1),f2=x=>(Math.round(x*100)/100).toFixed(2);
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const bbox=P=>{const x=P.map(q=>q[0]),y=P.map(q=>q[1]);return[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]};
const EPS=.025;

/* ---------- Annahmen und Grenzen ---------- */
// Grenzen je Unterlagsboden (z Zement, a Anhydrit) und Bodenheizung (1 ja, 0 nein); null = keine Begrenzung
const GR={z:{1:{A:30,L:6,R:1.5},0:{A:40,L:8,R:2}},a:{1:{A:40,L:8,R:1.5},0:null}};
const UBN={z:'Zement-UB',a:'Anhydrit-UB (Calciumsulfat)'};
function S(){const M=C.M;if(!M.fugen)M.fugen={};const o=M.fugen;if(o.ub!=='z')o.ub='a';/* Standard Anhydrit (Christian 19.12.2026: «meistens Anhydrit») */if(o.bh===undefined)o.bh=true;for(const k of ['nobh','ohne','rooms','wt'])if(!o[k]||typeof o[k]!=='object')o[k]={};return o}
const bhOf=r=>{const s=S();return!!s.bh&&!s.nobh[r.id]};
const limOf=r=>GR[S().ub][bhOf(r)?1:0];
// Räume ohne schwimmenden UB: Belag Beton/Hartbeton/roh, oder Garage/Keller/Technik ohne Belag, Aussenräume
const OHNE_N=/garage|einstell|keller|technik|heizung|tankraum|schutzraum|estrich|balkon|terrasse|loggia|sitzplatz/i,OHNE_B=/beton|hartbeton|roh|ohne/i;
function hatUB(r){const s=S().ohne[r.id];if(s===true)return false;if(s===false)return true;if(r.fb&&OHNE_B.test(r.fb))return false;if(!r.fb&&OHNE_N.test(r.name||''))return false;return true}

/* ---------- Geometrie je Raum (lokale Achsen = längste Raumkante) ---------- */
function frame(P){let best=0,ang=0;for(let i=0;i<P.length;i++){const e=sub(P[(i+1)%P.length],P[i]),l=len(e);if(l>best+1e-6){best=l;ang=Math.atan2(e[1],e[0])}}
 const q=Math.PI/2;ang=((ang%q)+q)%q;if(ang>Math.PI/4)ang-=q;if(Math.abs(ang)<1e-4)ang=0;const c=Math.cos(ang),s=Math.sin(ang),o=[0,0];
 return{ang,toL:p=>{const d=sub(p,o);return[d[0]*c+d[1]*s,-d[0]*s+d[1]*c]},toW:p=>[o[0]+p[0]*c-p[1]*s,o[1]+p[0]*s+p[1]*c]}}
// Aussparungen: Sanitärsymbole (Katalog und Apparate ap_*) Dusche bodeneben, Badewanne, Duschwanne.
// Wanne auf Wannenträger (S().wt[id]): UB läuft durch (dl), keine Aussparung.
function ausspOf(lv){const out=[],Z=C.SYMB,SY=Z&&Z.SYM;if(!SY)return out;const wt=S().wt;
 for(const s of C.M.symb||[]){if(s.lv!==lv||s.ab||s.ph==='ab')continue;const d=SY[s.s];if(!d)continue;const n=String(d.n||s.s);let art=null;
  if(/wanne/i.test(n))art=/dusch/i.test(n)?'duschwanne':'wanne';else if(/dusch/i.test(n))art='dusche';if(!art)continue;
  let b=null;try{b=Z.geoS(s).box}catch(e){}if(!b||b.length<3)continue;out.push({id:s.id,art,box:b,c:b.reduce((a,q)=>add(a,mul(q,1/b.length)),[0,0]),dl:art!=='dusche'&&!!wt[s.id]})}return out}
const AUSN={dusche:['Aussparung','Dusche bodeneben','Gefälle nach Rinne'],wanne:['Aussparung','Badewanne','Wannenträger'],duschwanne:['Aussparung','Duschwanne','Wannenträger']};
// Stützen, Kamine, Schächte und Freiformen im Raum: Aussparung im UB, nur Randstreifen ringsum
function colPoly(s){if(s.form==='rund'){const r=s.b/2,P=[];for(let i=0;i<20;i++){const a=i/20*2*Math.PI;P.push([s.p[0]+r*Math.cos(a),s.p[1]+r*Math.sin(a)])}return P}
 const a=(+s.rot||0)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),hb=s.b/2,ht=(s.t||s.b)/2;return[[-hb,-ht],[hb,-ht],[hb,ht],[-hb,ht]].map(q=>[s.p[0]+q[0]*c-q[1]*sn,s.p[1]+q[0]*sn+q[1]*c])}
function lochOf(lv){const out=[],L=C.M.levels,k=L.findIndex(l=>l.id===lv),gone=x=>x.ab||x.ph==='ab';
 for(const s of C.M.stuetzen||[])if(s.lv===lv&&s.p&&s.b&&!gone(s))out.push({id:s.id,art:'Stütze',poly:colPoly(s)});
 for(const K of C.M.kamine||[])if(!gone(K)&&K.b)out.push({id:K.id,art:'Kamin',poly:[[K.x-K.b/2,K.y-K.t/2],[K.x+K.b/2,K.y-K.t/2],[K.x+K.b/2,K.y+K.t/2],[K.x-K.b/2,K.y+K.t/2]]});
 for(const f of C.M.forms||[]){if(!f.art||!f.poly||f.poly.length<3||gone(f))continue;const a=L.findIndex(l=>l.id===f.lv),b=f.lv1?L.findIndex(l=>l.id===f.lv1):a;if(a<0||k<Math.min(a,b)||k>Math.max(a,b))continue;out.push({id:f.id,art:f.name||(f.art==='schacht'?'Schacht':'Freiform'),poly:f.poly})}
 return out.map(o=>{const P=area(o.poly)<0?o.poly.slice().reverse():o.poly;return{...o,poly:P,c:cen(P)}})}
function cen(P){let a=0,x=0,y=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],c=p[0]*q[1]-q[0]*p[1];a+=c;x+=(p[0]+q[0])*c;y+=(p[1]+q[1])*c}
 if(Math.abs(a)<1e-9){const n=P.length||1;return[P.reduce((s,q)=>s+q[0],0)/n,P.reduce((s,q)=>s+q[1],0)/n]}return[x/(3*a),y/(3*a)]}
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const nrm=a=>mul(a,1/(len(a)||1)),r3=v=>Math.round(v*1000)/1000,ccw=P=>area(P)<0?P.slice().reverse():P;
// Abschnitte einer Strecke a–b innerhalb des Vielecks P (Parameter 0…1)
function segIv(a,b,P){const d=sub(b,a),ts=[0,1];for(let i=0;i<P.length;i++){const p=P[i],e=sub(P[(i+1)%P.length],p),den=cross(d,e);if(Math.abs(den)<1e-12)continue;const w=sub(p,a),t=cross(w,e)/den,u=cross(w,d)/den;if(u>=-1e-9&&u<=1+1e-9&&t>0&&t<1)ts.push(t)}
 ts.sort((x,y)=>x-y);const o=[];for(let i=0;i<ts.length-1;i++){const t0=ts[i],t1=ts[i+1];if(t1-t0<1e-9)continue;if(!C.inPoly(add(a,mul(d,(t0+t1)/2)),P))continue;if(o.length&&Math.abs(o[o.length-1][1]-t0)<1e-9)o[o.length-1][1]=t1;else o.push([t0,t1])}return o}
// Strecken ohne die Teile, die in einem der Vielecke Q liegen
function ohneQ(segs,Q){for(const q of Q)segs=segs.flatMap(s=>{const d=sub(s[1],s[0]),o=[];let t=0;for(const [t0,t1] of segIv(s[0],s[1],q).concat([[1,1]])){if((t0-t)*len(d)>.005)o.push([add(s[0],mul(d,t)),add(s[0],mul(d,t0)),...s.slice(2)]);t=Math.max(t,t1)}return o});return segs}
function hull(pts){const p=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const q of p){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=1e-9)lo.pop();lo.push(q)}for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=1e-9)up.pop();up.push(q)}
 lo.pop();up.pop();return lo.concat(up)}
// Ring ohne Doppelpunkte (< 3 mm) und ohne Punkte auf einer Geraden
function sauber(P){let Q=P.filter((q,i)=>len(sub(q,P[(i+P.length-1)%P.length]))>.003);for(let k=0;k<3;k++)Q=Q.filter((q,i)=>{const a=Q[(i+Q.length-1)%Q.length],b=Q[(i+1)%Q.length],u=nrm(sub(q,a)),v=nrm(sub(b,q));return Math.abs(cross(u,v))>.004||dot(u,v)<0});return Q}
/* ---------- Felder: der Raum (Vieleck mit Löchern) wird an freien Strecken getrennt ---------- */
// Christian 26.12.2026 (Fugenplan 911): Fugen liegen dort, wo das Büro sie setzen würde, auch senkrecht in einem Raum mit schräger
// Wand. Eine Fuge ist darum eine freie Strecke {p,q}; Felder entstehen durch Trennen (hauchdünner Schnitt, 0.2 mm).
const B4=MP=>MP.map(pg=>pg.map(R=>R.map(q=>[Math.round(q[0]*1e4)/1e4,Math.round(q[1]*1e4)/1e4])));
function op(n,...a){if(!PC)return null;try{return PC[n](...a)}catch(e){try{return PC[n](...a.map(B4))}catch(e2){return null}}}
const teile=MP=>(MP||[]).map(pg=>({o:ccw(pg[0].slice(0,-1)),h:pg.slice(1).map(R=>R.slice(0,-1))}));
const tA=t=>Math.abs(area(t.o))-t.h.reduce((s,h)=>s+Math.abs(area(h)),0);
const inT=(q,t)=>C.inPoly(q,t.o)&&!t.h.some(h=>C.inPoly(q,h));
const mpT=T=>T.map(t=>[ring(t.o),...t.h.map(ring)]);
function trennen(T,cuts){if(!cuts.length||!PC)return T;const S=cuts.map(c=>{const u=nrm(sub(c.q,c.p)),n=[-u[1]*1e-4,u[0]*1e-4],a=add(c.p,mul(u,-.001)),b=add(c.q,mul(u,.001));return[ring([add(a,n),sub(a,n),sub(b,n),add(b,n)])]});
 const r=op('difference',mpT(T),...S.map(s=>[s]));return r?teile(r).filter(t=>tA(t)>.004):T}
// Kennzahlen: kleinstes umschriebenes Rechteck (längs einer Kante), schmalste Breite, spitze Winkel an Fugen (ohne Raumecken P)
function mass(t,P){const R=sauber(t.o),A=tA(t),Hh=hull(R),hA=Math.abs(area(Hh));let best=null,minW=1e9,minAng=180;
 for(let i=0;i<Hh.length;i++){const a=Hh[i],b=Hh[(i+1)%Hh.length],e=sub(b,a),l=len(e);if(l<.003)continue;const u=mul(e,1/l),n=[-u[1],u[0]];let x0=1e9,x1=-1e9,y1=0;for(const q of Hh){const d=sub(q,a),x=dot(d,u);x0=Math.min(x0,x);x1=Math.max(x1,x);y1=Math.max(y1,dot(d,n))}
  minW=Math.min(minW,y1);const F=(x1-x0)*y1;if(!best||F<best.F-1e-4)best={F,u,n,a,x0,x1,y1}}
 for(let i=0;i<R.length;i++){const a=R[i];if(P.some(v=>len(sub(v,a))<.02))continue;const u=sub(R[(i+R.length-1)%R.length],a),v=sub(R[(i+1)%R.length],a);if(cross(v,u)<0)continue;minAng=Math.min(minAng,Math.acos(Math.max(-1,Math.min(1,dot(nrm(u),nrm(v)))))*180/Math.PI)}
 const bb=bbox(t.o),w=best?best.x1-best.x0:0,h=best?best.y1:0;return{A,bb,w,h,ob:best,rect:Math.abs(A-w*h)<.02,konvex:hA-A<=Math.max(.02,.005*A),minW:minW>1e8?0:minW,minAng}}
// Einspringende Raumecken; Wandstirnen und kleine Vorsprünge (Kante unter 40 cm) zählen nicht
function ecken(P){const Q=sauber(P),o=[];for(let i=0;i<Q.length;i++){const a=Q[(i+Q.length-1)%Q.length],v=Q[i],b=Q[(i+1)%Q.length],e=sub(v,a),f=sub(b,v);if(len(e)<.4||len(f)<.4)continue;if(cross(nrm(e),nrm(f))>-.12)continue;o.push({v,e:nrm(e),f:nrm(f)})}return o}
// Liegt die Ecke im Feld noch einspringend? (Anteil der Richtungen, die im Feld liegen)
function eckIn(v,t){let k=0;for(let i=0;i<60;i++){const a=(i+.5)/60*2*Math.PI;if(inT([v[0]+.03*Math.cos(a),v[1]+.03*Math.sin(a)],t))k++}return k*6}
// Strahl ab a in Richtung d bis zum Rand des Felds
function strahl(a,d,t){if(!inT(add(a,mul(d,.03)),t))return null;let m=1e9;for(const R of [t.o,...t.h])for(let i=0;i<R.length;i++){const p=R[i],e=sub(R[(i+1)%R.length],p),den=cross(d,e);if(Math.abs(den)<1e-12)continue;const w=sub(p,a),s=cross(w,e)/den,u=cross(w,d)/den;if(u>=-1e-7&&u<=1+1e-7&&s>.02&&s<m)m=s}return m<1e8?add(a,mul(d,m)):null}
// wie schräg trifft die Fuge am Ende auf (0 = rechtwinklig)
function schief(c,t){const u=nrm(sub(c.q,c.p));for(const R of [t.o,...t.h])for(let i=0;i<R.length;i++){const a=R[i],e=sub(R[(i+1)%R.length],a),l=len(e);if(l<.1)continue;const s=dot(sub(c.q,a),e)/l;if(s>-.01&&s<l+.01&&Math.abs(cross(e,sub(c.q,a))/l)<.01)return Math.abs(dot(u,e)/l)}return 0}
const hart=(m,g)=>!!g&&(m.A>g.A+.005||Math.max(m.w,m.h)>g.L+.005);
const verh=m=>Math.max(m.w,m.h)/Math.max(.01,Math.min(m.w,m.h));
// Automatisch (Christian 26.12.2026: «Raumecken, bei Räumen bis 12m2 keine Unterteilung»): Räume bis kl m² bleiben ganz. Grössere
// werden an den einspringenden Raumecken geteilt, je Ecke die kürzeste Fuge ohne schmale Reste (Verlängerung einer Wandkante oder
// rechtwinklig zur Gegenwand). Weiter geteilt wird nur, wenn ein Feld die Feldgrösse oder die Seitenlänge überschreitet, zuerst ab
// einer Raumecke, sonst gleichmässig. Ein Raum ohne Ecken wird auch wegen des Seitenverhältnisses geteilt.
function autoCuts(T,P,g,kl,TS){const cuts=[];if(!PC||T.reduce((s,t)=>s+tA(t),0)<=kl+.005)return cuts;const E=ecken(P),Q=T.slice();
 const tuer=q=>(TS||[]).some(([a,b])=>{const u=sub(b,a),l=len(u),s=dot(sub(q,a),u)/l;return s>-.1&&s<l+.1&&Math.abs(cross(u,sub(q,a))/l)<.05});
 const note=(c,t,ex)=>{const ps=trennen([t],[c]);if(ps.length<2)return null;let s=len(sub(c.q,c.p))+ex+(tuer(c.p)||tuer(c.q)?2:0)+2*schief(c,t);
  for(const x of ps){const m=mass(x,P);if(m.minW<.5)s+=20;if(m.minAng<44.5)s+=6;if(m.A<1.5)s+=4;if(hart(m,g))s+=3;if(g&&m.A>kl)s+=Math.min(2,Math.max(0,verh(m)/g.R-1)*2);if(m.A>kl)s+=3*E.filter(k=>eckIn(k.v,x)>195).length}
  return{c,s,ps}};
 for(let guard=0;Q.length&&guard<80;guard++){const t=Q.shift(),m=mass(t,P),hd=hart(m,g);if(m.A<=kl+.005)continue;const ce=E.filter(k=>eckIn(k.v,t)>195);
  const vh=!hd&&!ce.length&&!E.length&&!cuts.length&&!!g&&verh(m)>g.R+.005,K=[];if(!ce.length&&!hd&&!vh)continue;
  const los=(v,d,ex)=>{const q=strahl(v,d,t);if(!q)return;const c={p:v,q};if(K.some(k=>len(sub(k.c.p,c.p))<.01&&len(sub(k.c.q,c.q))<.03))return;const n=note(c,t,ex);if(n)K.push(n)};
  for(const k of ce.length?ce:hd?E.filter(k=>eckIn(k.v,t)>0):[]){los(k.v,k.e,0);los(k.v,mul(k.f,-1),0);const R=sauber(t.o);
   for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],u=nrm(sub(b,a)),l=len(sub(b,a)),s=dot(sub(k.v,a),u);if(l<.4||s<.02||s>l-.02)continue;const f=add(a,mul(u,s)),d=sub(f,k.v);if(len(d)>.3)los(k.v,nrm(d),0)}}
  if(hd||vh){const o=m.ob,lg=m.w>=m.h,L=Math.max(m.w,m.h),B=Math.min(m.w,m.h),n=Math.max(2,Math.ceil(L/g.L-1e-6),Math.ceil(m.A/g.A-1e-6),vh?Math.ceil(L/B/g.R-1e-6):0);
   for(const off of [0,.3,-.3,.6,-.6]){const x=L/n+off,M0=lg?add(add(o.a,mul(o.u,o.x0+x)),mul(o.n,-1)):add(add(o.a,mul(o.n,x)),mul(o.u,o.x0-1)),d=lg?o.n:o.u,M1=add(M0,mul(d,B+2));
    for(const [t0,t1] of segIv(M0,M1,t.o).filter(q=>(q[1]-q[0])*(B+2)>.5)){const c={p:add(M0,mul(d,(B+2)*t0)),q:add(M0,mul(d,(B+2)*t1))},nn=note(c,t,1.5+Math.abs(off));if(nn)K.push(nn)}}}
  if(!K.length)continue;K.sort((a,b)=>a.s-b.s);const b=K[0];if(b.s>=20&&!hd)continue;cuts.push(b.c);Q.push(...b.ps)}
 return cuts}
// Beschriftungspunkt: Schwerpunkt, wenn er gut im Feld liegt, sonst die freiste Stelle
function labP(t){const dR=q=>{let m=1e9;for(const R of [t.o,...t.h])for(let i=0;i<R.length;i++){const a=R[i],e=sub(R[(i+1)%R.length],a),l2=dot(e,e)||1,s=Math.max(0,Math.min(1,dot(sub(q,a),e)/l2));m=Math.min(m,len(sub(q,add(a,mul(e,s)))))}return m};
 const b=bbox(t.o),c=cen(t.o);let best=null,bd=-1;for(let i=1;i<14;i++)for(let j=1;j<14;j++){const q=[b[0]+(b[2]-b[0])*i/14,b[1]+(b[3]-b[1])*j/14];if(!inT(q,t))continue;const d=dR(q);if(d>bd){bd=d;best=q}}return inT(c,t)&&dR(c)>=bd*.6?c:best||c}
function fieldsOf(T,P,cuts){const F=trennen(T,cuts).map(t=>({t,...mass(t,P),lab:labP(t),geo:mpT([t])}));F.sort((a,b)=>(b.bb[3]-a.bb[3])||(a.bb[0]-b.bb[0]));return{F}}
// Grenzen: Fehler nur bei Feldgrösse und Seitenlänge (und schmalen Resten durch eine Fuge von Hand); Richtwerte als Hinweis
function probs(f,g,kl,ganz){const o=[];if(!ganz){if(f.minW<.495)o.push('Zwickel: '+f2(f.minW)+' m breit (min. 0.50 m)');if(f.minAng<44.5)o.push('spitzer Zwickel '+Math.round(f.minAng)+'° (min. 45°)')}
 if(!g||f.A<=kl+.005)return o;const mx=Math.max(f.w,f.h);if(f.A>g.A+.005)o.push(f1(f.A)+' m² > '+g.A+' m²');if(mx>g.L+.005)o.push('Seite '+f2(mx)+' m > '+g.L+' m');return o}
const CACHE=new Map();
// mod:pruef7 Feldflächen genau (Christian 21.12.2026 «Zickzack … die Fehler sind ein Witz»): polygon-clipping wie mod/raum5.js.
// Jedes Feld = eine Fläche (Zellen vereinigt und mit dem Raum geschnitten), nie Treppchen. Ist der Raum selbst noch ein
// Zellraster-Umriss (alte Räume, Zickzack an schrägen Wänden), gilt für den Unterlagsboden die genaue Fläche zwischen den Wänden.
let PC=null;const PCU=new URL('./polygon-clipping.min.js',import.meta.url).href/* lokal (claude.ai-Fenster lädt keine fremden Adressen) */;
const pcLaden=(async()=>{try{const m={exports:await pcHolen()};PC=m.exports&&m.exports.union?m.exports:null}catch(e){PC=null}
 CACHE.clear();EXC.clear();if(PC&&C.viewMode==='fu'){try{C.renderPlan();C.renderProps()}catch(e){}}return PC})();
const ring=P=>{const Q=P.map(q=>[Math.round(q[0]*1e6)/1e6,Math.round(q[1]*1e6)/1e6]);return Q.concat([Q[0]])};
const mpA=mp=>{let t=0;for(const pg of mp){t+=Math.abs(area(pg[0].slice(0,-1)));for(const h of pg.slice(1))t-=Math.abs(area(h.slice(0,-1)))}return t};
const EXC=new Map();
function exactPoly(r){if(!PC||!C.raum5||!C.raum5.felder)return r.poly;let fx=null;try{fx=C.raum5.felder(r.lv)}catch(e){}if(!fx||fx.err||!fx.F||!fx.F.length)return r.poly;
 const k=r.lv+'|'+JSON.stringify(r.poly);if(EXC.has(k)&&EXC.get(k).fx===fx){const e=EXC.get(k);return e.p||r.poly}
 let out=r.poly;try{const P=area(r.poly)<0?r.poly.slice().reverse():r.poly,g=[[ring(P)]],A0=Math.abs(area(P)),b=bbox(P);let best=null,bA=0;
  for(const f of fx.F){if(f.bb[0]>b[2]||f.bb[2]<b[0]||f.bb[1]>b[3]||f.bb[3]<b[1])continue;const a=mpA(PC.intersection(g,f.geo));if(a>bA){bA=a;best=f}}
  // gleiche Fläche (≥ 80 % gegenseitig), aber anderer Umriss: die genaue Fläche zwischen den Wänden
  if(best&&bA>=.8*A0&&bA>=.8*best.A&&(A0+best.A-2*bA)>.01)out=best.poly}catch(e){out=r.poly}
 if(EXC.size>200)EXC.clear();EXC.set(k,{fx,p:out===r.poly?null:out});return out}
// Aussparung oder Treppenloch an die Wand gerückt (Abstand bis 15 cm): bis hinter die Wandfläche, sonst entsteht ein schmaler Streifen
function anWand(Q0,P){const Q=ccw(sauber(Q0)),n=Q.length;if(n<3)return Q0;const L=[];for(let i=0;i<n;i++){const a=Q[i],b=Q[(i+1)%n],u=nrm(sub(b,a)),no=[u[1],-u[0]];let off=0;
  for(const d of [0,.02,.04,.06,.08,.1,.12,.15]){let k=0;for(let j=0;j<10;j++)if(!C.inPoly(add(add(a,mul(sub(b,a),(j+.5)/10)),mul(no,d+.002)),P))k++;if(k>=8){off=d+.004;break}}L.push({p:add(a,mul(no,off)),u,frei:off===0})}
 const out=[];for(let i=0;i<n;i++){const A=L[(i+n-1)%n],B=L[i],den=cross(A.u,B.u);out.push(Math.abs(den)<1e-6?B.p:add(A.p,mul(A.u,cross(sub(B.p,A.p),B.u)/den)))}return out}
// Treppen im Geschoss: Loch der Treppe von unten (dort gibt es keinen Boden) und Fuss der Treppe nach oben (Beton steht auf der
// Rohdecke, UB läuft nur bis dorthin; unter dem Lauf geht er weiter)
function treppenOf(lv){const o=[],L=C.M.levels.slice().sort((a,b)=>a.z-b.z),k=L.findIndex(l=>l.id===lv),da=s=>!s.ab&&s.ph!=='ab',un=k>0?L[k-1].id:null;
 for(const st of C.M.stairs||[]){if(!da(st))continue;if(st.lv===un){let H0=[];try{H0=C.STX.holes(st)}catch(e){}const Q=H0.map(h=>h.poly||[[h[0],h[1]],[h[2],h[1]],[h[2],h[3]],[h[0],h[3]]]),u=Q.length>1&&op('union',...Q.map(q=>[[ring(q)]]));
   for(const q of u?teile(u).map(t=>t.o):Q)o.push({id:st.id,art:'treppe',poly:q})}
  if(st.lv===lv)try{const G=C.STX.shape(st),z=C.STX.profil(st).fz;if(!z||z.loch)continue;const s1=Math.min(1.6,Math.max(z.a,z.ascR||0,z.asc?0:z.b)),A=G.at(0),B=G.at(s1);if(s1>.05&&A.l&&B.l)o.push({id:st.id,art:'antritt',poly:[A.l,A.r,B.r,B.l]})}catch(e){}}
 return o}
const klein=()=>{const v=+(S().klein);if(v>=0&&S().klein!=null)return v;return C.fugKlein()};
// Bürovorgabe (Grundlagen): Räume bis zu dieser Fläche ohne Unterteilung, Standard 15 m² (Christian 26.12.2026: «sollte auch bis 15m2 gehen», ersetzt 12)
C.fugKlein=neu=>{let b={};try{b=JSON.parse(localStorage.getItem('bzcad-buero'))||{}}catch(e){}if(neu!==undefined){if(neu===15)delete b.fugKlein;else b.fugKlein=neu;try{localStorage.setItem('bzcad-buero',JSON.stringify(b))}catch(e){}}const v=+b.fugKlein;return b.fugKlein!=null&&v>=0?v:15};
const achse=(c,F)=>{const a=F.toL(c.p),b=F.toL(c.q);if(Math.abs(a[0]-b[0])<.004)return{...c,a:'x',c:r3((a[0]+b[0])/2),s0:r3(Math.min(a[1],b[1])),s1:r3(Math.max(a[1],b[1]))};if(Math.abs(a[1]-b[1])<.004)return{...c,a:'y',c:r3((a[1]+b[1])/2),s0:r3(Math.min(a[0],b[0])),s1:r3(Math.max(a[0],b[0]))};return{...c,a:'s'}};
const vonAlt=(c,F)=>c.p?{p:c.p.slice(),q:c.q.slice()}:c.a==='x'?{p:F.toW([c.c,c.s0]),q:F.toW([c.c,c.s1])}:{p:F.toW([c.s0,c.c]),q:F.toW([c.s1,c.c])};
function roomPlan(r,A,HL,TR,TS){const P=ccw(r.poly),F=frame(P),L=P.map(F.toL).map(q=>q.map(r3)),g=limOf(r),kl=klein();
 const rect=L.every((q,i)=>{const n=L[(i+1)%L.length];return Math.abs(n[0]-q[0])<.005||Math.abs(n[1]-q[1])<.005}),sl=!rect,box=bbox(L);
 const snap=lb=>{lb=[Math.max(lb[0],box[0]),Math.max(lb[1],box[1]),Math.min(lb[2],box[2]),Math.min(lb[3],box[3])];
  if(lb[0]-box[0]<.15)lb[0]=box[0];if(lb[1]-box[1]<.15)lb[1]=box[1];if(box[2]-lb[2]<.15)lb[2]=box[2];if(box[3]-lb[3]<.15)lb[3]=box[3];return lb};
 const holes=(HL||[]).map(h=>{const lp=h.poly.map(F.toL),lb=bbox(lp);return{...h,lp,lb,big:Math.max(lb[2]-lb[0],lb[3]-lb[1])>1.2}});
 const ax=A.filter(a=>!a.dl).map(a=>({...a,lb:snap(bbox(a.box.map(F.toL))),po:anWand(a.box,P)})).concat(holes.filter(h=>h.big).map(h=>({id:h.id,art:'loch',lb:snap(h.lb.slice()),po:anWand(h.poly,P)}))).filter(a=>a.lb[2]-a.lb[0]>.1&&a.lb[3]-a.lb[1]>.1);
 const wt=A.filter(a=>a.dl);
 // Treppen, die den Raum schneiden
 const tr=(TR||[]).map(t=>({...t,po:anWand(t.poly,P)})).filter(t=>{const i=op('intersection',[[ring(P)]],[[ring(t.po)]]);t.im=i?teile(i):[];return i&&mpA(i)>.02});
 const sig0=JSON.stringify([L.map(q=>q.map(v=>Math.round(v*100))),ax.map(a=>a.lb.map(v=>Math.round(v*100)))]),sig=tr.length?sig0+JSON.stringify(tr.map(t=>t.po.map(q=>q.map(v=>Math.round(v*100))))):sig0,ov=S().rooms[r.id],man=!!(ov&&(ov.sig===sig||ov.sig===sig0)&&Array.isArray(ov.cuts));
 const ts=(TS||[]).filter(([a,b])=>[a,b].some(q=>P.some((p,i)=>{const e=sub(P[(i+1)%P.length],p),l=len(e)||1,s=dot(sub(q,p),e)/l;return s>-.01&&s<l+.01&&Math.abs(cross(e,sub(q,p))/l)<.08})));
 const key=r.id+'|'+sig+'|'+kl+JSON.stringify(g)+'|'+(man?JSON.stringify(ov.cuts):'')+'|'+JSON.stringify(holes.map(h=>[h.id,h.lb.map(v=>Math.round(v*100))]))+'|'+wt.map(a=>a.id)+JSON.stringify(ts.map(s=>s.map(q=>q.map(r3))))+tr.map(t=>t.id+t.art);
 if(CACHE.has(key))return{...CACHE.get(key),r};
 let T=[{o:P,h:[]}];const weg=ax.concat(tr);if(weg.length){const d=op('difference',[[ring(P)]],...weg.map(a=>[[ring(a.po)]]));if(d)T=teile(d).filter(t=>tA(t)>.02&&mass(t,P).minW>.06)}
 // Durch das Treppenloch abgetrennter Rest ohne Türe: nicht erreichbar, kein Unterlagsboden
 let rest=[];if(T.length>1&&tr.some(t=>t.art==='treppe')){const hat=t=>ts.some(([a,b])=>{const m=mul(add(a,b),.5);return[[.12,0],[-.12,0],[0,.12],[0,-.12]].some(d=>inT(add(m,d),t))}),gr=T.reduce((a,b)=>tA(b)>tA(a)?b:a);rest=T.filter(t=>t!==gr&&!hat(t));T=T.filter(t=>!rest.includes(t))}
 const cuts=(man?ov.cuts.map(c=>vonAlt(c,F)):autoCuts(T,P,g,kl,ts)).map(c=>achse(c,F)),FF=fieldsOf(T,P,cuts),UA=T.reduce((s,t)=>s+tA(t),0);
 // kleine Stützen/Kamine: Fläche vom Feld abziehen, Teilung bleibt
 for(const h of holes){if(h.big)continue;const f=FF.F.find(f=>inT(h.c,f.t));if(f)f.A=Math.max(0,f.A-Math.abs(area(h.lp)))}
 FF.F.forEach(f=>{f.bad=probs(f,g,kl,!cuts.length);f.hin=g&&!f.bad.length&&verh(f)>g.R+.05?'1:'+verh(f).toFixed(1):''});
 const E=ecken(P);FF.F.forEach(f=>{if(f.A>kl&&E.some(k=>eckIn(k.v,f.t)>195))f.hin=(f.hin?f.hin+', ':'')+'Raumecke ohne Fuge'});
 const out={F,L,P,rect,sl,ax,tr,rest,T,UA,kl,cuts,FF,g,sig,man,holes,wt};if(CACHE.size>300)CACHE.clear();CACHE.set(key,out);return{...out,r}}
// Türöffnungen (Christian 26.12.2026: «Fugen bei Türen dort wo der Türanschlag ist»): die Fuge liegt unter dem geschlossenen Türblatt,
// Mitte Blatt (Merkblatt Edelmann «Mitte Türblatt»), 2 cm hinter der Wandfläche der Aufschlagseite; der Belag wechselt am selben Ort.
// Ohne Blatt (Durchgang, Schiebetür): Wandmitte. Liegt nur auf einer Seite Unterlagsboden, endet er dort mit Randstreifen (keine Fuge).
const BLATT=.02,ohneBlatt=op=>op.kind!=='tuer'||!!op.art||op.oa==='s'||/schiebe/i.test(op.tpl||'');
function tuerOf(lv){const o=[];for(const op of C.M.open){if(op.ph==='ab'||op.ab)continue;if(!(op.kind==='tuer'||(op.kind!=='fenster'&&(op.sill||0)<.03)))continue;
  const w=C.M.walls.find(x=>x.id===op.wall);if(!w||w.lv!==lv||w.ph==='ab')continue;const I=C.infC.get(w.id)||C.info(w),n=I.d.length-1,d0=I.d[0],dn=I.d[n],h=op.w/2,sg=op.swing==='in'?1:-1;
  o.push({op,I,d0,dn,h,df:ohneBlatt(op)?(d0+dn)/2:sg>0?d0-Math.sign(d0-dn)*BLATT:dn+Math.sign(d0-dn)*BLATT,f:[[C.pt(I,op.t-h,d0),C.pt(I,op.t+h,d0)],[C.pt(I,op.t-h,dn),C.pt(I,op.t+h,dn)]],
   side:[C.pt(I,op.t,d0+Math.sign(d0-dn)*.1),C.pt(I,op.t,dn+Math.sign(dn-d0)*.1)]})}return o}
function doorJ(TL,R){const o=[],ub=R.filter(x=>!x.ohne);for(const t of TL){const {op,I,h}=t,sx=t.side.map(q=>ub.find(x=>x.T.some(k=>inT(q,k)))||null);if(!sx[0]&&!sx[1])continue;
  const art=sx[0]&&sx[1]?'fuge':'rand';let df=t.df;if(art==='rand'){/* Aussentür oder Raum ohne UB: bis zum Blatt, liegt es auf der anderen Wandseite, bis Wandmitte */const di=sx[0]?t.d0:t.dn;if(Math.abs(df-di)>Math.abs(t.d0-t.dn)/2)df=(t.d0+t.dn)/2}
  const q=(s,d)=>C.pt(I,op.t+s*h,d),st=[];[t.d0,t.dn].forEach((d,k)=>{if(sx[k])st.push({x:sx[k],P:[q(-1,d),q(1,d),q(1,df),q(-1,df)],d,k})});
  o.push({op,I,art,df,a:q(-1,df),b:q(1,df),f:t.f.filter((_,k)=>sx[k]),st,L:op.w})}return o}
// Randstreifen: Raumumriss um off nach innen, an Türöffnungen unterbrochen; Leibungen der Öffnungen
function offPoly(P,off){const n=P.length,o=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],u1=sub(b,a),u2=sub(c,b),l1=len(u1)||1,l2=len(u2)||1,n1=[-u1[1]/l1,u1[0]/l1],n2=[-u2[1]/l2,u2[0]/l2];
  const A=add(a,mul(n1,off)),B=add(b,mul(n2,off)),d1=mul(u1,1/l1),d2=mul(u2,1/l2),den=d1[0]*d2[1]-d1[1]*d2[0];
  if(Math.abs(den)<1e-9){o.push(add(b,mul(n1,off)));continue}const t=((B[0]-A[0])*d2[1]-(B[1]-A[1])*d2[0])/den;o.push(add(A,mul(d1,t)))}return o}
function randOf(x,D,off){const P=area(x.r.poly)<0?x.r.poly.slice().reverse():x.r.poly,Q=offPoly(P,off),segs=[];
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],e=sub(b,a),L=len(e);if(L<1e-6)continue;const u=mul(e,1/L),nn=[-u[1],u[0]],gaps=[];
  for(const d of D)for(const f of d.f){const da=dot(sub(f[0],a),nn),db=dot(sub(f[1],a),nn),uf=sub(f[1],f[0]);if(Math.abs(da)>.08||Math.abs(db)>.08||Math.abs(uf[0]*u[1]-uf[1]*u[0])>.02*len(uf))continue;
   const ta=dot(sub(f[0],a),u),tb=dot(sub(f[1],a),u),g0=Math.min(ta,tb)+off,g1=Math.max(ta,tb)-off;if(g1>0&&g0<L)gaps.push([Math.max(0,g0),Math.min(L,g1)])}
  gaps.sort((p,q)=>p[0]-q[0]);const A2=Q[i],B2=Q[(i+1)%Q.length],e2=sub(B2,A2),L2=len(e2),u2=L2>1e-9?mul(e2,1/L2):u,sh=dot(sub(A2,a),u);let t=0;
  for(const [g0,g1] of gaps){const s0=g0-sh;if(s0>t+.005)segs.push([add(A2,mul(u2,t)),add(A2,mul(u2,Math.min(s0,L2)))]);t=Math.max(t,g1-sh)}if(L2>t+.005)segs.push([add(A2,mul(u2,t)),B2])}
 return segs}

/* ---------- Geschoss ---------- */
// mod:pruef7 Meldungen je Raum zusammengefasst, in Alltagssprache: was ist das Problem, was tun
function ursachen(f,g){const o=[],mx=Math.max(f.w,f.h);
 if(f.bad.some(b=>/^Zwickel/.test(b)))o.push('schmale Spitze unter 50 cm');
 if(f.bad.some(b=>/spitzer Zwickel/.test(b)))o.push('Ecke spitzer als 45°');
 if(g&&f.A>g.A+.005)o.push('Feld grösser als '+g.A+' m²');if(g&&mx>g.L+.005)o.push('Feldseite länger als '+g.L+' m');
 return o}
function roomWarn(lv,R){const l=C.M.levels.find(q=>q.id===lv),out=[];
 for(const x of R){if(x.ohne)continue;const fs=x.FF.F.filter(f=>f.bad.length),zz=!!x.r._r;if(!fs.length&&!zz)continue;const U=[];for(const f of fs)for(const u of ursachen(f,x.g))if(!U.includes(u))U.push(u);
  const n=fs.length,nr=fs.map(f=>'F'+f.nr).join(', '),rn=x.r.name||'Raum';
  // Raum noch als Treppchen-Umriss (altes Zellraster): Fugenplan rechnet mit der Fläche zwischen den Wänden, «Beheben» passt den Raum an
  const t='Fugenplan '+(l?l.name:lv)+', '+rn+': '+(zz?'Raumfläche folgt nicht genau den Wänden (Treppchen) – der Fugenplan rechnet mit der Fläche zwischen den Wänden. ':'')+
   (n?(n===1?'Feld '+nr+' reisst':n+' Felder ('+nr+') reissen')+' leicht – '+(U.join(', ')||'Feldform')+'. ':'')+
   (zz?'«Beheben» passt den Raum an die Wände an.':x.man?'«Beheben» teilt den Raum wieder automatisch ein.':'Fuge im Fugenplan ziehen oder mit Rechtsklick eine Fuge hinzufügen.');
  out.push({x,fs,t,man:x.man,zz})}
 return out}
// Kanten eines Vielecks im Raum, soweit davor Unterlagsboden liegt
function kanten(x,a,art,Q){const P=ccw(a.po),o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],d=sub(q,p),u=nrm(d),n=[u[1],-u[0]];for(const [t0,t1] of segIv(p,q,x.P)){const s=[add(p,mul(d,t0)),add(p,mul(d,t1)),a.id,art];if(len(sub(s[1],s[0]))>.06)o.push(...ohneQ([s],Q.filter(z=>z!==a).map(z=>z.po)))}
  for(let k=o.length-1;k>=0;k--){const s=o[k];if(s.ok)continue;const m=add(mul(add(s[0],s[1]),.5),mul(n,.03));if(x.T.some(t=>inT(m,t)))s.ok=true;else o.splice(k,1)}}return o}
const sL=L=>L.reduce((s,q)=>s+len(sub(q[1],q[0])),0);
function levelPlan(lv){if(!C.infC.size)C.joints();const A=ausspOf(lv),HL=lochOf(lv),TR=treppenOf(lv),TL=tuerOf(lv),TS=TL.flatMap(t=>t.f),rooms=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2&&!r.ab&&r.ph!=='ab');
 const R=rooms.map(r=>{const p=hatUB(r)?exactPoly(r):r.poly;return p===r.poly?r:{...r,poly:p,_r:r}}/* mod:pruef7 */).map(r=>hatUB(r)?roomPlan(r,A.filter(a=>C.inPoly(a.c,r.poly)),HL.filter(h=>C.inPoly(h.c,r.poly)),TR,TS):{r,ohne:true});
 R.sort((a,b)=>{const ca=bbox(a.r.poly),cb=bbox(b.r.poly);return(cb[3]-ca[3])||(ca[0]-cb[0])});
 let n=0;const U=R.filter(x=>!x.ohne);U.forEach(x=>x.FF.F.forEach(f=>f.nr=++n));const D=doorJ(TL,R),off=.02,rand=[],loch=[],ab=[];
 for(const x of U){const Q=x.ax.concat(x.tr);rand.push(...ohneQ(randOf(x,D,off),Q.map(a=>a.po).concat(x.rest.map(t=>t.o))));
  for(const a of Q)(a.art==='loch'||a.art==='antritt'?loch:ab).push(...kanten(x,a,a.art,Q));
  // Stützen, Kamine, Schächte: Randstreifen ringsum (aussen, nur soweit im Raum)
  for(const h of x.holes)if(!h.big){const H2=offPoly(h.poly,-off);for(let i=0;i<H2.length;i++){const a=H2[i],b=H2[(i+1)%H2.length];for(const [t0,t1] of segIv(a,b,x.P))loch.push([add(a,mul(sub(b,a),t0)),add(a,mul(sub(b,a),t1)),h.id])}}}
 // Leibungen der Türen bis zur Fuge; endet der Unterlagsboden in der Türe, auch quer
 const jamb=D.flatMap(d=>d.st.flatMap(z=>[-1,1].map(k=>[C.pt(d.I,d.op.t+k*(d.op.w/2-off),z.d),C.pt(d.I,d.op.t+k*(d.op.w/2-off),d.df)])).concat(d.art==='rand'?[[d.a,d.b]]:[]));
 const cutL=U.reduce((s,x)=>s+x.cuts.reduce((a,c)=>a+len(sub(c.q,c.p)),0),0),doorL=D.reduce((s,d)=>s+(d.art==='fuge'?d.L:0),0),randL=sL(rand)+sL(jamb)+sL(loch);
 const warn=[],hin=[];U.forEach(x=>{x.FF.F.forEach(f=>{if(f.bad.length)warn.push({x,f,t:'Feld '+f.nr+' ('+(x.r.name||'Raum')+'): '+f.bad.join(', ')});if(f.hin)hin.push({x,f,t:(x.r.name||'Raum')+' F'+f.nr+' '+f.hin})})});
 const rw=roomWarn(lv,R);// mod:pruef7 eine Meldung je Raum
 return{lv,R,D,rand,jamb,loch,ab,abL:sL(ab),abT:sL(ab.filter(s=>s[3]==='treppe')),hin,rest:U.flatMap(x=>x.rest.map(t=>({x,t,A:tA(t)}))),fugL:cutL+doorL,randL,warn,rw,nF:n,nA:U.reduce((s,x)=>s+x.ax.filter(a=>a.art!=='loch').length,0),nL:U.reduce((s,x)=>s+x.holes.length,0),nW:U.reduce((s,x)=>s+x.wt.length,0)}}

/* ---------- Darstellung ---------- */
let SPAET=null,FUR=null,CUR=null,VPK=null;
const RED='#d0021b',BLUE='#1f5fbf',GRUEN='#0b7a3b',ABT='Abschalung';
const fs=mm=>Math.max(8,C.T(mm)),ppm=()=>len(sub(C.W2S([1,0]),C.W2S([0,0])));
const PLs=ps=>ps.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
const ln=(a,b,o)=>{const A=C.W2S(a),B=C.W2S(b);return`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" ${o}/>`};
const txt=(p,s,h,o='')=>`<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" font-size="${fs(h).toFixed(1)}" font-family="${C.FONT}" ${o}>${esc(s)}</text>`;
const HALO='paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"';
function fugSt(){return`stroke="${RED}" stroke-width="${C.lw(.5)}" stroke-dasharray="${Math.max(6,C.T(6)).toFixed(1)} ${Math.max(2,C.T(1)).toFixed(1)} ${Math.max(1,C.T(.4)).toFixed(1)} ${Math.max(2,C.T(1)).toFixed(1)}" fill="none" pointer-events="none"`}
function overlay(lv){const P=levelPlan(lv),e=C.extents(lv)||[0,0,10,8],sw=C.lw(.18),FS=fugSt(),hid='fuHatch';let o='';
 // Grundriss gedimmt
 o+=`<polygon points="${PLs([[e[0]-3,e[1]-3],[e[2]+3,e[1]-3],[e[2]+3,e[3]+3],[e[0]-3,e[3]+3]])}" fill="#fff" fill-opacity=".62" stroke="none" pointer-events="none"/>`;
 o+=`<defs><pattern id="${hid}" patternUnits="userSpaceOnUse" width="${Math.max(4,C.T(1.5)).toFixed(1)}" height="${Math.max(4,C.T(1.5)).toFixed(1)}" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="${Math.max(4,C.T(1.5)).toFixed(1)}" stroke="#333" stroke-width="${C.lw(.18)}"/></pattern></defs>`;
 const BX=[],kasten=(x,y,w,h)=>[x-w/2,y-h/2,x+w/2,y+h/2],frei=b=>!BX.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]),dP=t=>[t.o,...t.h].map(R=>'M'+R.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z').join('');
 for(const x of P.R){if(x.ohne){o+=`<polygon points="${PLs(x.r.poly)}" fill="#ececec" fill-opacity=".7" stroke="none" pointer-events="none" data-fuohne="${x.r.id}"/>`;const c=bbox(x.r.poly);o+=txt(C.W2S([(c[0]+c[2])/2,(c[1]+c[3])/2]),'ohne Unterlagsboden',1.8,'text-anchor="middle" fill="#666" pointer-events="none" '+HALO);continue}
  for(const f of x.FF.F){const bad=f.bad.length>0,st=`fill="${bad?'#ffd9d9':'#fbf3df'}" fill-opacity="${bad?.85:.55}" stroke="none" pointer-events="none"`;o+=`<path d="${dP(f.t)}" fill-rule="evenodd" ${st} data-fufl="${f.nr}"${bad?' data-fubad="'+f.nr+'"':''}/>`;
   // in der Türe läuft der Unterlagsboden bis zur Fuge
   for(const d of P.D)for(const z of d.st)if(z.x.r.id===x.r.id&&inT(C.pt(d.I,d.op.t,z.d+Math.sign(z.d-d.df)*.05),f.t))o+=`<polygon points="${PLs(z.P)}" ${st}/>`}
  for(const t of x.rest){o+=`<path d="${dP(t)}" fill="#ececec" fill-opacity=".8" stroke="none" pointer-events="none" data-furest="1"/>`}
  for(const a of x.tr)if(a.art==='treppe')for(const t of a.im)o+=`<path d="${dP(t)}" fill="#fff" fill-opacity=".75" stroke="none" pointer-events="none" data-futr="${a.id}"/>`;
  for(const a of x.ax){if(a.art==='loch')continue;
   o+=`<polygon points="${PLs(a.po)}" fill="#fff" stroke="none" pointer-events="none"/><polygon points="${PLs(a.po)}" fill="url(#${hid})" stroke="none" pointer-events="none" data-fuauss="${a.art}"/>`;
   // Beschriftung nur, soweit sie in die Aussparung passt (auf dem Blatt 1:50 immer ganz; am Bildschirm je nach Zoom kürzer)
   const c=C.W2S(cen(a.po)),h=fs(1.4),bb=bbox(a.po.map(C.W2S)),bw=bb[2]-bb[0],bh=bb[3]-bb[1],T0=AUSN[a.art],fit=t=>t.length*.56*h<=bw*1.05;
   const T=T0.every(fit)&&bh>=h*3.6?T0:fit(T0[0])&&bh>=h*1.3?[T0[0]]:[];BX.push(bb);T.forEach((t,k)=>{o+=txt([c[0],c[1]+(k-(T.length-1)/2)*h*1.15+h*.35],t,1.4,`text-anchor="middle"${k<2?' font-weight="700"':''} pointer-events="none" data-fuausst="1" ${HALO}`)})}
  // Stützen, Kamine, Schächte: ausgespart, nur Randstreifen (keine Schraffur)
  for(const h of x.holes)o+=`<polygon points="${PLs(h.poly)}" fill="#fff" stroke="#111" stroke-width="${C.lw(.25)}" pointer-events="none" data-fuloch="${h.id}"/>`;
  // Wanne auf Wannenträger: UB läuft durch
  for(const a of x.wt){const b=bbox(a.box.map(x.F.toL)),R4=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(x.F.toW);
   o+=`<polygon points="${PLs(R4)}" fill="none" stroke="#111" stroke-width="${C.lw(.25)}" stroke-dasharray="${Math.max(3,C.T(1.5)).toFixed(1)} ${Math.max(2,C.T(.8)).toFixed(1)}" pointer-events="none" data-fuwt="${a.id}"/>`;
   const c=C.W2S(x.F.toW([(b[0]+b[2])/2,(b[1]+b[3])/2])),h=fs(1.4),bw=(b[2]-b[0])*ppm(),T0=['Wanne auf Wannenträger,','UB durchlaufend'],fit=t=>t.length*.56*h<=bw*1.05,T=T0.every(fit)?T0:[T0[0]+' '+T0[1]];BX.push(kasten(c[0],c[1],T[0].length*.56*h,T.length*h*1.2));
   T.forEach((t,k)=>{o+=txt([c[0],c[1]+(k-(T.length-1)/2)*h*1.15+h*.35],t,1.4,`text-anchor="middle" fill="#333" pointer-events="none" data-fuwtt="1" ${HALO}`)})}
  x.cuts.forEach((c,i)=>{o+=ln(c.p,c.q,FS+' data-fucutv="1"')+ln(c.p,c.q,`stroke="transparent" stroke-width="12" data-fucut="${x.r.id}:${i}" style="cursor:${c.a==='x'?'ew-resize':c.a==='y'?'ns-resize':'move'}"`)+lage(x,c,BX)})}
 for(const s of P.rand)o+=ln(s[0],s[1],`stroke="${BLUE}" stroke-width="${sw}" pointer-events="none" data-furand="1"`);
 for(const s of P.jamb)o+=ln(s[0],s[1],`stroke="${BLUE}" stroke-width="${sw}" pointer-events="none"`);
 for(const s of P.loch)o+=ln(s[0],s[1],`stroke="${BLUE}" stroke-width="${sw}" pointer-events="none" data-furandloch="${s[2]}"`);
 // Abschalung: freier Rand am Treppenloch, an Dusche und Wanne; angeschrieben auf der Seite des Lochs
 for(const s of P.ab){o+=ln(s[0],s[1],`stroke="${GRUEN}" stroke-width="${C.lw(.5)}" pointer-events="none" data-fuab="${s[3]}:${s[2]}"`);const a=C.W2S(s[0]),b=C.W2S(s[1]),l=len(sub(b,a)),h=fs(1.4),w=ABT.length*.56*h;if(l<w*1.02)continue;
  const u=nrm(sub(b,a)),m=mul(add(a,b),.5),n=mul([u[1],-u[0]],s[3]==='treppe'?1:-1),q=add(m,mul(n,h*.8));let g=Math.atan2(u[1],u[0])*180/Math.PI;if(g>90)g-=180;if(g<=-90)g+=180;const ca=Math.abs(u[0]),sa=Math.abs(u[1]);if(s[3]!=='treppe'&&!frei(kasten(q[0]+n[0]*2,q[1]+n[1]*2,h,h)))continue;BX.push(kasten(q[0],q[1],w*ca+h*sa,w*sa+h*ca));
  o+=`<text transform="translate(${q[0].toFixed(1)},${q[1].toFixed(1)}) rotate(${g.toFixed(2)})" font-size="${h.toFixed(1)}" font-family="${C.FONT}" text-anchor="middle" dominant-baseline="central" fill="${GRUEN}" font-weight="700" pointer-events="none" data-fuabt="${s[3]}" ${HALO}>${ABT}</text>`}
 for(const d of P.D)if(d.art==='fuge')o+=ln(d.a,d.b,FS+` data-fudoor="${d.op.id}"`);
 SPAET=()=>{BX.push(...stempel());let o='';
 // Texte zuletzt (andere Module rücken die Raumstempel nach dem Zeichnen zurecht): nie übereinander und nicht auf dem Raumstempel, sonst die nächste freie Stelle im Feld
 const setz=(t,p0,Z,h,st,dat)=>{const w=Math.max(...Z.map(z=>z.length))*.56*h,H=Z.length*h*1.2,K=[p0],b=bbox(t.o);for(let i=1;i<18;i++)for(let j=1;j<18;j++){const q=[b[0]+(b[2]-b[0])*i/18,b[1]+(b[3]-b[1])*j/18];if([[-w/2,-H/2],[w/2,-H/2],[w/2,H/2],[-w/2,H/2]].every(v=>inT(add(q,[v[0]/ppm(),v[1]/ppm()]),t)))K.push(q)}
  K.sort((u,v)=>len(sub(u,p0))-len(sub(v,p0)));let q=C.W2S(p0),bO=1e9;for(const k of K){const c=C.W2S(k),z=kasten(c[0],c[1],w,H),O=BX.reduce((v,g)=>v+Math.max(0,Math.min(z[2],g[2])-Math.max(z[0],g[0]))*Math.max(0,Math.min(z[3],g[3])-Math.max(z[1],g[1])),0);if(O<bO-.5){bO=O;q=c}if(O<=0)break}BX.push(kasten(q[0],q[1],w,H));Z.forEach((z,k)=>{o+=`<text x="${q[0].toFixed(1)}" y="${(q[1]+(k-(Z.length-1)/2)*h*1.15+h*.35).toFixed(1)}" font-size="${h.toFixed(1)}" font-family="${C.FONT}" text-anchor="middle" pointer-events="none" ${st}${k?'':' '+dat} ${HALO}>${esc(z)}</text>`})};
 for(const x of P.R){if(x.ohne)continue;
  for(const f of x.FF.F){const bad=f.bad.length>0,h=fs(1.7),bb=bbox(f.t.o.map(C.W2S)),wpx=bb[2]-bb[0],hpx=bb[3]-bb[1],t1='F'+f.nr+' '+f1(f.A)+' m²',fit=t=>t.length*.56*h<=wpx*.95;
   setz(f.t,f.lab,fit(t1)?[t1]:fit(f1(f.A)+' m²')&&hpx>h*2.6?['F'+f.nr,f1(f.A)+' m²']:['F'+f.nr],h,`fill="${bad?RED:'#111'}" font-weight="${bad?700:400}"`,`data-fufeld="${f.nr}"`)}
  for(const a of x.tr)for(const t of a.im)if(a.art==='treppe'&&tA(t)>1)setz(t,labP(t),['Treppenloch'],fs(1.4),'fill="#666"','data-futrt="1"');
  for(const t of x.rest)if(tA(t)>1)setz(t,labP(t),['kein Zugang,','ohne UB'],fs(1.4),'fill="#666"','data-furestt="1"')}
 return o};
 o+=legend(P,e,FUR&&FUR.vp);return`<g data-fu="${lv}">${o}</g>`}
// Raumstempel des gedimmten Grundrisses: dort keine Feldnummer hinsetzen
function stempel(){const o=[];try{const S=C.svg.getBoundingClientRect(),K=(C.svg.clientWidth||S.width)/(S.width||1),W=S.width||1e4;for(const e of C.svg.querySelectorAll('[data-tx^="r:"][data-tx$=":name"]')){const g=e.parentNode,b=e.getBoundingClientRect();let q=b;if(g&&g.tagName==='g'){const G=g.getBoundingClientRect();if(G.width<W*.6&&g.querySelectorAll('[data-tx$=":name"]').length===1)q=G}if(q.width>0)o.push([(q.left-S.left)*K-5,(q.top-S.top)*K-2,(q.right-S.left)*K+5,(q.bottom-S.top)*K+2])}}catch(e){}return o}
// Liegt eine Fuge nicht an einer Raumecke, braucht der Unternehmer ihr Mass ab der näheren Wand
function lage(x,c,BX){if([c.p,c.q].some(p=>x.P.some(v=>len(sub(v,p))<.03)))return'';const u=nrm(sub(c.q,c.p)),n=[-u[1],u[0]],l=len(sub(c.q,c.p)),m=add(c.p,mul(u,Math.min(.5,l*.2))),t=x.T.find(t=>inT(add(m,mul(n,.03)),t));if(!t)return'';
 const K=[1,-1].map(k=>strahl(m,mul(n,k),t)).filter(Boolean).sort((a,b)=>len(sub(a,m))-len(sub(b,m)));if(!K.length)return'';const q=K[0],A=C.W2S(m),B=C.W2S(q),h=fs(1.5),k=C.lw(.13),d=nrm(sub(B,A)),s=[d[0]-d[1],d[1]+d[0]].map(v=>v*h*.35);let g=Math.atan2(d[1],d[0])*180/Math.PI;if(g>90)g-=180;if(g<=-90)g+=180;
 const M=mul(add(A,B),.5),up=[Math.sin(g*Math.PI/180),-Math.cos(g*Math.PI/180)],T=add(M,mul(up,h*.75)),tx=f2(len(sub(q,m))),w=tx.length*.56*h;BX.push([T[0]-w/2,T[1]-w/2*Math.abs(d[1])-h/2,T[0]+w/2,T[1]+w/2*Math.abs(d[1])+h/2]);
 return ln(m,q,`stroke="#333" stroke-width="${k}" pointer-events="none" data-fumass="1"`)+[A,B].map(p=>`<line x1="${(p[0]-s[0]).toFixed(1)}" y1="${(p[1]-s[1]).toFixed(1)}" x2="${(p[0]+s[0]).toFixed(1)}" y2="${(p[1]+s[1]).toFixed(1)}" stroke="#333" stroke-width="${k}" pointer-events="none"/>`).join('')+`<text transform="translate(${T[0].toFixed(1)},${T[1].toFixed(1)}) rotate(${g.toFixed(2)})" font-size="${h.toFixed(1)}" font-family="${C.FONT}" text-anchor="middle" dominant-baseline="central" fill="#333" pointer-events="none" ${HALO}>${tx}</text>`}
function legend(P,e,vp){const s=S(),g=GR[s.ub][s.bh?1:0],FS=fugSt(),sw=C.lw(.18);
 // Bildschirm: fest unten rechts (u = 3.9 px je Papier-mm); auf dem Planblatt im Massstab der Ansicht unter dem Grundriss rechts
 const rows=[['f','Bewegungsfuge, ganze UB-Stärke, an Türen Mitte Türblatt ('+f1(P.fugL)+' m)'],['r','Randdämmstreifen min. 8 mm ('+f1(P.randL)+' m)'],['a','Aussparung im UB']].concat(P.ab.length?[['b','Abschalung am freien Rand ('+f1(P.abL)+' m)']]:[],P.nL?[['l','Stütze, Schacht, Kamin: ringsum Randstreifen']]:[],P.nW?[['w','Wanne auf Wannenträger, UB durchlaufend']]:[],[['n','Feld-Nr. und Feldgrösse']]);
 const W=90,rh=4.4,pad=2.5,H=8+rh*(rows.length+3.55),u=vp?C.T(1):3.9,B=C.W2S([e[2],e[1]]),x0=vp?B[0]-W*u:C.svg.clientWidth-W*u-14,y0=vp?B[1]+12*u:C.svg.clientHeight-H*u-62;
 const M=v=>(v*u).toFixed(1),X=mm=>(x0+mm*u).toFixed(1),Y=mm=>(y0+mm*u).toFixed(1),T=(x,y,t,h,o='')=>`<text x="${X(x)}" y="${Y(y)}" font-size="${M(h)}" font-family="${C.FONT}" ${o}>${esc(t)}</text>`;
 let o=`<g data-fulegende="1" pointer-events="none"><rect x="${X(0)}" y="${Y(0)}" width="${M(W)}" height="${M(H)}" fill="#fff" stroke="#111" stroke-width="${vp?C.lw(.25):1}"/>`+T(pad,5.5,'Fugenplan Unterlagsboden',2.8,'font-weight="700"');
 rows.forEach(([k,t],i)=>{const y=7.5+rh*(i+1),xe=pad+12;
  if(k==='f')o+=`<line x1="${X(pad)}" y1="${Y(y-1)}" x2="${X(xe)}" y2="${Y(y-1)}" ${FS}/>`;
  if(k==='r')o+=`<line x1="${X(pad)}" y1="${Y(y-1)}" x2="${X(xe)}" y2="${Y(y-1)}" stroke="${BLUE}" stroke-width="${vp?sw:1}"/>`;
  if(k==='b')o+=`<line x1="${X(pad)}" y1="${Y(y-1)}" x2="${X(xe)}" y2="${Y(y-1)}" stroke="${GRUEN}" stroke-width="${vp?C.lw(.5):2}"/>`;
  if(k==='a')o+=`<rect x="${X(pad)}" y="${Y(y-3)}" width="${M(12)}" height="${M(3.2)}" fill="url(#fuHatch)" stroke="#111" stroke-width="${vp?C.lw(.35):1}"/>`;
  if(k==='n')o+=T(pad+6,y-.3,'F3 12.4 m²',1.9,'text-anchor="middle"');
  if(k==='l')o+=`<rect x="${X(pad+4)}" y="${Y(y-3.2)}" width="${M(3.6)}" height="${M(3.6)}" fill="#fff" stroke="#111" stroke-width="${vp?C.lw(.25):1}"/><rect x="${X(pad+3.5)}" y="${Y(y-3.7)}" width="${M(4.6)}" height="${M(4.6)}" fill="none" stroke="${BLUE}" stroke-width="${vp?sw:1}"/>`;
  if(k==='w')o+=`<rect x="${X(pad)}" y="${Y(y-3)}" width="${M(12)}" height="${M(3.2)}" fill="none" stroke="#111" stroke-dasharray="${M(1.5)} ${M(.8)}" stroke-width="${vp?C.lw(.25):1}"/>`;
  o+=T(xe+3,y-.3,t,2.2)});
 const y=7.5+rh*(rows.length+1);o+=T(pad,y,'Grundlage SIA 251:2008, '+UBN[s.ub]+' '+(s.bh?'mit':'ohne')+' Bodenheizung',2.2);
 o+=T(pad,y+rh*.95,(g?'Feld max. '+g.A+' m², Seite max. '+g.L+' m, Seitenverhältnis max. 1:'+g.R:'Feldgrösse ohne Begrenzung'),2,'fill="#444"');
 o+=T(pad,y+rh*1.9,'Räume bis '+klein()+' m² ohne Unterteilung, grössere an den Raumecken geteilt',2,'fill="#444"');
 return o+'</g>'}
H.planPost=H.planPost||[];H.planPost.push(()=>{SPAET=null;if(!FUR)return;try{C.svg.insertAdjacentHTML('beforeend',overlay(FUR.lv))}catch(err){console.warn('Fugenplan',err)}});
H.start.push(()=>setTimeout(()=>H.planPost.push(()=>{const f=SPAET;SPAET=null;if(!FUR||!f)return;try{const g=[...C.svg.querySelectorAll('g[data-fu]')].pop();if(g)g.insertAdjacentHTML('beforeend',f())}catch(err){console.warn('Fugenplan',err)}}),0));

/* ---------- Ansicht «fu:<Geschoss>» ---------- */
const lvs=()=>C.M.levels.slice().sort((a,b)=>a.z-b.z);
const title=a=>{const l=C.M&&C.M.levels.find(q=>q.id===a);return'Fugenplan '+(l?l.name:a)};
function prep(a,inVP){const e=C.extents(a)||[0,0,10,8];C.pv.cx=(e[0]+e[2])/2;C.pv.cy=(e[1]+e[3])/2;if(!inVP){const Wd=C.svg.clientWidth||800,Hd=C.svg.clientHeight||600,lg=215;C.pv.s=Math.min(Wd/(e[2]-e[0]+3),(Hd-lg)/(e[3]-e[1]+2))*.92;C.pv.cy-=lg/2/C.pv.s}/* Platz für die Legende unten rechts */}
XV.fu={sc:50,title,hdr:()=>title(CUR),
 list:()=>lvs().slice().reverse().map(l=>['fu:'+l.id,'Fugenplan '+l.name]),
 prep:a=>{VPK=a;prep(a,true)},open:a=>openFU(a),
 render(){const a=VPK||CUR||C.M.cur,inVP=!!VPK;VPK=null;const sv=C.svg,cur=C.M.cur,ch=C.chains;FUR={lv:a,vp:inVP};
  try{C.viewMode='plan';C.M.cur=a;C.chains=false;C.renderPlan();sv.querySelectorAll('rect').forEach(r=>{if(+r.getAttribute('width')>=1e4)r.remove()})}
  finally{FUR=null;C.chains=ch;C.viewMode='fu';if(!inVP)C.M.cur=cur}
  if(!inVP){const l=$('#plbl');if(l)l.textContent=title(a)+' · 1:'+C.scale}}};
function openFU(a){CUR=a||C.M.cur;VPK=null;closeMenu();setView('fu');requestAnimationFrame(()=>{prep(CUR,false);C.renderPlan();C.renderProps();C.pbUI&&C.pbUI()})}
H.pb.push(({li,g,vm})=>g('fu','Fugenpläne',lvs().slice().reverse().map(l=>li('fuv:'+l.id,'Fugenplan '+l.name,vm==='fu'&&CUR===l.id)).join('')));
if(C.RB&&C.RB.keep)C.RB.keep.add('fu');
H.pbClick.push((k,v)=>{if(k==='fuv'){openFU(v);return true}return false});
H.commands.push(s=>{const m=/^fugen(plan)?\s*(.*)$/.exec(s);if(!m)return;const q=m[2].trim().toLowerCase(),l=q?C.M.levels.find(x=>x.id.toLowerCase()===q||x.name.toLowerCase().startsWith(q)):C.lvOf(C.M.cur);openFU(l?l.id:C.M.cur);return title(l?l.id:C.M.cur)+' offen. Fuge ziehen verschiebt, Rechtsklick für mehr.'});

/* ---------- Bedienung: Fuge ziehen, Rechtsklick ---------- */
let DR=null,PAN=null,RC=null,MENU=null;
const planFor=lv=>levelPlan(lv);
const roomAt=(P,p)=>P.R.find(x=>C.inPoly(p,x.r.poly));
const r4=q=>q.map(v=>Math.round(v*1e4)/1e4);
function setOv(x,cuts){S().rooms[x.r.id]={sig:x.sig,cuts:cuts.map(c=>({p:r4(c.p),q:r4(c.q)}))}}
// Fuge i um s quer verschieben: Enden folgen der Wand oder der Fuge, an der sie enden; Fugen, die an ihr enden, gehen mit
const aufF=(q,c)=>{const u=sub(c.q,c.p),l=len(u)||1,s=dot(sub(q,c.p),u)/l;return s>-EPS&&s<l+EPS&&Math.abs(cross(u,sub(q,c.p))/l)<EPS};
const schnitt=(a,u,b,v)=>{const d=cross(u,v);return Math.abs(d)<1e-6?null:add(a,mul(u,cross(sub(b,a),v)/d))};
function moveCut(x,cuts,i,s){const c=cuts[i],u=nrm(sub(c.q,c.p)),n=[-u[1],u[0]],m=add(mul(add(c.p,c.q),.5),mul(n,s)),t=x.T.find(t=>inT(m,t));if(!t)return null;
 const end=(e,k)=>{let q=strahl(m,mul(u,k),t);cuts.forEach((d,j)=>{if(j===i||!aufF(e,d))return;const z=schnitt(m,u,d.p,sub(d.q,d.p));if(z&&aufF(z,d)&&dot(sub(z,m),u)*k>0&&(!q||len(sub(z,m))<len(sub(q,m))))q=z});return q},p=end(c.p,-1),q=end(c.q,1);if(!p||!q)return null;
 return cuts.map((d,j)=>{if(j===i)return{p,q};const o={p:d.p,q:d.q},v=sub(d.q,d.p);for(const k of['p','q'])if(aufF(d[k],c)&&Math.abs(cross(u,nrm(v)))>.2){const z=schnitt(m,u,d.p,v);if(z)o[k]=z}return o})}
H.down.unshift((e,p)=>{if(C.viewMode!=='fu')return false;closeMenu();
 const t=e.target.closest&&e.target.closest('[data-fucut]');if(e.button===2){RC={x:e.clientX,y:e.clientY,p,cut:t?t.dataset.fucut:null};return true}
 if(e.button===0&&t){const [rid,i]=t.dataset.fucut.split(':'),x=planFor(CUR).R.find(q=>q.r.id===rid);if(!x)return true;DR={x,i:+i,cuts0:x.cuts.map(c=>({...c})),p0:p,s:0,moved:false,x0:e.clientX,y0:e.clientY};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
 PAN={x:e.clientX,y:e.clientY,cx:C.pv.cx,cy:C.pv.cy};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(C.viewMode!=='fu')return false;
 if(DR){if(!DR.moved&&Math.hypot(e.clientX-DR.x0,e.clientY-DR.y0)<3)return true;const x=DR.x,c=DR.cuts0[DR.i],u=nrm(sub(c.q,c.p)),n=[-u[1],u[0]];let s=Math.round(dot(sub(p,DR.p0),n)/.05)*.05;
  // rastet an den Raumecken ein
  for(const v of x.P){const d=dot(sub(v,c.p),n);if(Math.abs(d-dot(sub(p,DR.p0),n))<.06)s=d}if(Math.abs(s-DR.s)<1e-6)return true;const N=moveCut(x,DR.cuts0,DR.i,s);if(!N)return true;DR.s=s;DR.cuts=N;DR.moved=true;setOv(x,N);C.renderPlan();
  const m=mul(add(N[DR.i].p,N[DR.i].q),.5),t=x.T.find(t=>inT(m,t)),D=[1,-1].map(k=>t&&strahl(m,mul(n,k),t)).map(q=>q?f2(len(sub(q,m))):'–');C.say('Fuge '+D[1]+' m ab Raumkante · '+D[0]+' m bis zur Gegenseite');return true}
 if(PAN){C.pv.cx=PAN.cx-(e.clientX-PAN.x)/C.pv.s;C.pv.cy=PAN.cy+(e.clientY-PAN.y)/C.pv.s;C.renderPlan();return true}return false});
H.up.unshift((e,p)=>{if(C.viewMode!=='fu')return false;
 if(e.button===2&&RC){const r=RC;RC=null;if(Math.hypot(e.clientX-r.x,e.clientY-r.y)<6)openMenu(r,e.clientX,e.clientY);return true}
 if(DR){const d=DR;DR=null;if(d.moved){setOv(d.x,d.cuts);C.commit();C.say('Fuge verschoben – bleibt so, solange der Raum gleich bleibt. Ctrl+Z holt zurück.')}return true}
 if(PAN){PAN=null;return true}return false});
// Fuge hinzufügen: durch das Feld unter dem Mauszeiger, von Feldrand zu Feldrand
function addCut(x,p,a){let d;if(Array.isArray(a))d=a;else{const q=x.F.toL(p),k=a==='x'?0:1;q[k]=Math.round(q[k]/.05)*.05;p=x.F.toW(q);d=sub(x.F.toW(a==='x'?[0,1]:[1,0]),x.F.toW([0,0]))}
 const f=x.FF.F.find(f=>inT(p,f.t));if(!f)return C.say('Hier ist kein Feld.');const b=strahl(p,d,f.t),c=strahl(p,mul(d,-1),f.t);if(!b||!c||len(sub(b,c))<.1)return C.say('Fuge hier nicht möglich.');
 setOv(x,x.cuts.concat([{p:c,q:b}]));C.commit();C.say('Fuge hinzugefügt. Ziehen verschiebt sie.')}
// Richtung quer zur nächsten Wand, wenn sie nicht im Raster des Raums liegt (schräge Wand)
function querW(x,p){let b=null,bd=1e9;x.P.forEach((a,i)=>{const e=sub(x.P[(i+1)%x.P.length],a),l=len(e);if(l<.4)return;const s=Math.max(0,Math.min(1,dot(sub(p,a),e)/l/l)),d=len(sub(p,add(a,mul(e,s))));if(d<bd){bd=d;b=nrm(e)}});if(!b)return null;const L=sub(x.F.toL(b),x.F.toL([0,0]));return Math.min(Math.abs(L[0]),Math.abs(L[1]))<.03?null:[-b[1],b[0]]}
function openMenu(r,cx,cy){const P=planFor(CUR),x=roomAt(P,r.p),s=S(),it=[];
 const wa=ausspOf(CUR).find(a=>a.art!=='dusche'&&C.inPoly(r.p,a.box));
 if(wa)it.push({t:wa.dl?'Wanne: Aussparung im UB':'UB unter Wanne durchlaufend (Wannenträger)',f:()=>{if(wa.dl)delete s.wt[wa.id];else s.wt[wa.id]=true;C.commit();C.say(wa.dl?'Wanne: Aussparung im Unterlagsboden.':'Wanne auf Wannenträger – Unterlagsboden läuft durch.')}});
 if(r.cut){const [rid,i]=r.cut.split(':'),xr=P.R.find(q=>q.r.id===rid);if(xr)it.push({t:'Fuge löschen',f:()=>{const c=xr.cuts.filter((_,k)=>k!==+i);setOv(xr,c);C.commit();C.say('Fuge gelöscht. Ctrl+Z holt zurück.')}})}
 if(x&&!x.ohne)it.push({t:'Fuge hinzufügen ↕',f:()=>addCut(x,r.p,'x')},{t:'Fuge hinzufügen ↔',f:()=>addCut(x,r.p,'y')});
 {const d=x&&!x.ohne&&querW(x,r.p);if(d)it.push({t:'Fuge hinzufügen, rechtwinklig zur nächsten Wand',f:()=>addCut(x,r.p,d)})}
 if(x&&x.man)it.push({t:'Raum automatisch neu einteilen',f:()=>{delete S().rooms[x.r.id];C.commit();C.say((x.r.name||'Raum')+' wieder automatisch eingeteilt.')}});
 if(x&&!x.ohne)it.push({t:s.nobh[x.r.id]?'Hier mit Bodenheizung':'Hier keine Bodenheizung',f:()=>{if(s.nobh[x.r.id])delete s.nobh[x.r.id];else s.nobh[x.r.id]=true;C.commit();C.say((x.r.name||'Raum')+(s.nobh[x.r.id]?' ohne':' mit')+' Bodenheizung.')}});
 if(x)it.push({t:x.ohne?'Hier mit Unterlagsboden':'Hier kein Unterlagsboden',f:()=>{s.ohne[x.r.id]=!!x.ohne?false:true;C.commit()}});
 if(it.length)it.push('-');
 it.push({t:'Unterlagsboden: '+(s.ub==='z'?'Anhydrit (statt Zement)':'Zement (statt Anhydrit)'),f:()=>{s.ub=s.ub==='z'?'a':'z';C.commit();C.say('Unterlagsboden '+UBN[s.ub]+' – Felder neu eingeteilt.')}},
  {t:'Bodenheizung: '+(s.bh?'nein':'ja'),f:()=>{s.bh=!s.bh;C.commit();C.say(s.bh?'Mit Bodenheizung.':'Ohne Bodenheizung.')}},
  {t:'Alles automatisch neu einteilen',f:()=>{P.R.forEach(q=>delete s.rooms[q.r.id]);C.commit();C.say('Fugenplan '+CUR+' automatisch neu eingeteilt.')}});
 showMenu(it,cx,cy,x&&!x.ohne?'Fugenplan · '+(x.r.name||'Raum'):'Fugenplan')}
function showMenu(items,x,y,hd){closeMenu();if(!$('#fuMenuCss')){const st=document.createElement('style');st.id='fuMenuCss';st.textContent='#fuMenu{position:fixed;z-index:9999;background:#fff;border:1px solid #c8ced6;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:4px 0;font:13px system-ui,sans-serif;min-width:240px}#fuMenu .it{padding:6px 14px;cursor:pointer;white-space:nowrap}#fuMenu .it:hover{background:#eef4ff}#fuMenu .sep{height:1px;background:#e3e6ea;margin:4px 0}#fuMenu .hd{padding:4px 14px 6px;color:#667;font-size:11.5px}';document.head.appendChild(st)}
 const d=document.createElement('div');d.id='fuMenu';const acts=[];d.innerHTML=`<div class="hd">${esc(hd)}</div>`+items.map(q=>q==='-'?'<div class="sep"></div>':(acts.push(q),`<div class="it" data-fum="${acts.length-1}">${esc(q.t)}</div>`)).join('');
 d.onpointerdown=e=>e.stopPropagation();d.oncontextmenu=e=>e.preventDefault();d.onclick=e=>{const b=e.target.closest('[data-fum]');if(!b)return;const a=acts[+b.dataset.fum];closeMenu();if(a&&a.f)a.f()};
 document.body.appendChild(d);MENU=d;const r=d.getBoundingClientRect();d.style.left=Math.max(4,Math.min(x+2,innerWidth-r.width-6))+'px';d.style.top=Math.max(4,Math.min(y+2,innerHeight-r.height-6))+'px'}
function closeMenu(){if(MENU){MENU.remove();MENU=null}}
document.addEventListener('pointerdown',e=>{if(MENU&&!MENU.contains(e.target))closeMenu()},true);
document.addEventListener('keydown',e=>{if(MENU&&e.key==='Escape')closeMenu()},true);

/* ---------- Rechts: Übersicht, Prüfung, Mengen ---------- */
H.props.push(()=>{if(C.viewMode!=='fu')return;const P=planFor(CUR||C.M.cur),s=S(),g=GR[s.ub][s.bh?1:0],row=(l,v)=>`<tr><td style="color:#667;padding:2px 10px 2px 0">${esc(l)}</td><td>${esc(v)}</td></tr>`;
 return`<div data-fuprops="1"><p class="sub"><b>${esc(title(P.lv))}</b></p><table style="font-size:12px;border-collapse:collapse">`+row('Unterlagsboden',UBN[s.ub])+row('Bodenheizung',s.bh?'ja':'nein')+row('Feld max.',g?g.A+' m² · '+g.L+' m · 1:'+g.R:'ohne Begrenzung')+
  row('Felder',String(P.nF))+row('Bewegungsfugen',f1(P.fugL)+' m')+row('Randdämmstreifen',f1(P.randL)+' m')+row('Aussparungen',String(P.nA))+(P.abL?row('Abschalungen',f1(P.abL)+' m'+(P.abT?', davon Treppe '+f1(P.abT)+' m':'')):'')+row('Ohne Unterteilung','Räume bis '+klein()+' m²')+(P.nL?row('Stützen, Schächte, Kamine',String(P.nL)):'')+(P.nW?row('Wannen auf Wannenträger',String(P.nW)):'')+`</table>`+
  (P.rw.length?`<p class="sub" style="color:${RED};margin-top:8px"><b>Zu prüfen</b></p>`+P.rw.map(w=>`<p class="sub" style="color:${RED}" data-furw="${esc(w.x.r.id)}">${esc(w.t.replace(/^Fugenplan [^,]*, /,''))}</p>`).join('')+`<div class="btns"><button class="ib go" data-fua="auto">Beheben (neu einteilen)</button></div>`:`<p class="sub" style="color:#1d7a2c;margin-top:8px">Feldgrösse und Seitenlänge eingehalten (SIA 251).</p>`)+
  (P.hin.length?`<p class="sub" style="margin-top:8px" data-fuhin="1"><b>Hinweis</b>: länger als der Richtwert ${g?'1:'+g.R:''} (SIA 251:2008 Ziff. 2.4.2, nach PAV-E 11:2016) oder Raumecke ohne Fuge: ${P.hin.map(h=>esc(h.t)).join('; ')}. Das CAD teilt hier nicht von selbst. Mit dem Unterlagsbodenleger klären oder mit Rechtsklick eine Fuge setzen.</p>`:'')+
  (P.rest.length?`<p class="sub" data-furestp="1">Hinter dem Treppenloch liegt ein Bodenstück ohne Zugang (${P.rest.map(q=>f1(q.A)+' m²').join(', ')}). Es ist ohne Unterlagsboden gerechnet.</p>`:'')+
  `<p class="sub" style="margin-top:8px">Fuge ziehen verschiebt sie. Rechtsklick: Fuge löschen/hinzufügen, Wanne Aussparung/durchlaufend, Unterlagsboden, Bodenheizung, Raum ohne Bodenheizung.</p></div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fua]');if(!b||C.viewMode!=='fu')return;if(b.dataset.fua==='auto'){const P=planFor(CUR);if(P.rw.some(w=>w.zz)&&C.raum5)C.raum5.anpassen(CUR);P.rw.forEach(w=>delete S().rooms[w.x.r.id]);/* mod:pruef7 */C.commit();C.renderProps();C.say('Betroffene Räume automatisch neu eingeteilt.')}});
// mod:pruef7 Fugenplan-Meldungen nur, solange der Fugenplan offen ist (Christian 21.12.2026: «Dutzende Warnungen … bringen gar nichts»), eine je Raum
const FUQ='SIA 251:2008 Schwimmende Estriche (Fugenplan)';
H.checks.push(()=>{const out=[];try{if(!C.M.fugen)return out;for(const l of C.M.levels){const P=levelPlan(l.id);for(const w of P.rw)out.push(['w',w.t,w.x.r.id,FUQ,l.id])}}catch(e){}return out});
// gezeigt wird erst beim Zusammenstellen der Liste: nur der offene Fugenplan (die Prüfung im Hintergrund kann vor dem Umschalten gerechnet haben)
(H.chkFilter=H.chkFilter||[]).push(L=>L.filter(c=>c[3]!==FUQ||((C.viewMode==='fu'||(FUR&&!FUR.vp))&&c[4]===CUR)));// FUR: während der Fugenplan zeichnet, steht viewMode kurz auf 'plan'
// Prüfliste neu rechnen, wenn der Fugenplan auf- oder zugeht (die Prüfung im Hintergrund rechnet sonst nur bei Modelländerungen)
{let VM0=null;const vmCheck=()=>{if(FUR)return;const k=C.viewMode==='fu'?'fu:'+CUR:'';if(k===VM0)return;VM0=k;if(k)S();setTimeout(()=>{try{C.checks();for(const f of H.chkDone||[])f()}catch(e){}},0)};
 H.refresh.push(vmCheck);H.planPost.push(vmCheck);H.pb.push(()=>{setTimeout(vmCheck,0);return''})}// Ansicht wechseln ruft kein refresh, aber immer pbUI
// «Beheben»: Raum wieder automatisch einteilen (Prüfliste und Marke)
if(C.hgFix)C.hgFix.push([/^Fugenplan .*«Beheben» passt den Raum an die Wände an/,'Raum an die Wände anpassen',c=>{const r=C.M.rooms.find(q=>q.id===c[2]);if(!r||!C.raum5)return null;const s=C.raum5.anpassen(r.lv);if(!s)return null;delete S().rooms[r.id];return'Raumfläche an die Wände angepasst ('+(r.name||'Raum')+').'}],[/^Fugenplan .*«Beheben» teilt den Raum/,'Raum neu einteilen',c=>{if(!c[2])return null;delete S().rooms[c[2]];const r=C.M.rooms.find(q=>q.id===c[2]);return'Fugenplan: '+((r&&r.name)||'Raum')+' wieder automatisch eingeteilt.'}]);
H.mengenRows=H.mengenRows||[];
H.mengenRows.push(put=>{for(const l of C.M.levels){const P=levelPlan(l.id);if(!P.nF)continue;put('281.0','Unterlagsboden: Bewegungsfugen (Laufmeter)',l.name+' · Fugenplan',Math.round(P.fugL*10)/10,'m',[],l.id);put('281.0','Unterlagsboden: Randdämmstreifen min. 8 mm (Laufmeter)',l.name+' · Fugenplan',Math.round(P.randL*10)/10,'m',[],l.id);if(P.abL>.05)put('281.0','Unterlagsboden: Abschalung an Treppenloch, Dusche und Wanne (Laufmeter)',l.name+' · Fugenplan',Math.round(P.abL*10)/10,'m',[],l.id)}});
C.FU={tuerOf,levelPlan,openFU,S,GR,klein,testRoom:r=>roomPlan(r,[],[],[],[]),get cur(){return CUR}};
