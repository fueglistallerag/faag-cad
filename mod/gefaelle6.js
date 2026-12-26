// mod:gefaelle6 – Christian 21.12.2026: «Wir zeichnen NIE etwas, was nicht so gezeichnet ist. Nur immer die Realität zeichnen.»
// 1. Gefälle echt (Terrasse und Flachdach über vorspringenden Geschossen, mod/huelle.js + mod/terrasse3.js):
//    Der Gefällepfeil gehört zur Geometrie. Steht 1.5 %, hat die Oberfläche im Modell, im Schnitt und im 3D 1.5 % zum Ablauf.
//    Am Anfang und Ende des Pfeils Koten «+x.xx» ab ±0.00. Kote oder % antippen und eintippen → der Rest wird berechnet:
//      % eintippen     → Kote an der Spitze bleibt, Kote am Anfang wird berechnet
//      Kote Anfang     → Kote an der Spitze bleibt, % wird berechnet
//      Kote Spitze     → % bleibt, die ganze Fläche des Feldes verschiebt sich in der Höhe
//    Mehrere Abläufe (Rechtsklick auf die Fläche › «Ablauf hinzufügen»): je Ablauf ein Gefällefeld; Oberfläche = tiefste der Ebenen
//    → Grate (strichpunktiert) zwischen den Feldern, Kehlen (gestrichelt) durch den Ablauf, wo das Feld auf beiden Seiten liegt.
//    Höchster Punkt = OK Terrasse (Schwelle), solange keine Kote von Hand eingetippt ist.
//    Daten: Eintrag von mod/terrasse3.js (el.t3[…]) .g6 = {g0, z0, f:[{p,pf:{a,b},g,z}]}.
// 2. Fahrzeuge als Darstellungssymbole (PW, Kleinwagen, Motorrad) und Parkfelder nach VSS 40 291 (Typ, Reihe ziehen, Zählung).
// 3. Einbauschrank aufziehen (Tiefe 60, Elemente à 60, Rest als Beistoss / offenes Tablar / halber Schrank).
const C=window.CAD,H=C.HOOKS,THREE=C.THREE;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),
 nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const f1=v=>(+v).toFixed(1),r4=v=>Math.round(v*1e5)/1e5,esc=s=>C.esc(String(s??'')),BLUE='#0a84ff';
const fmG=g=>{const s=(Math.round(g*100)/100).toFixed(2).replace(/0$/,'');return s.replace(/\.0$/,'.0')};// 1.5 · 2.0 · 1.25
const numv=s=>{const v=parseFloat(String(s).replace(/[−–]/g,'-').replace(',','.').replace(/[^0-9.+-]/g,''));return isFinite(v)?v:NaN};
H.ctx=H.ctx||[];H.vorCommit=H.vorCommit||[];H.propsAdd=H.propsAdd||[];

/* ================================================================ 1. Gefälle ================================================================ */
const ana=()=>{try{return C.huelle&&C.huelle.ana()}catch(e){return null}};
const elOf=t=>(C.M.terrasse||[]).find(e=>e.lv===t.hi.id);
const inDeck=(A,t,p)=>{const k=A.at(p);return k>=0&&!!t.deck[k]};
const rectPts=r=>[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];
function deckPolys(t){const g=C.gelP?C.gelP(t):null;return(g&&g.deck&&g.deck.length?g.deck:t.deckR.map(rectPts)).filter(q=>Math.abs(C.polyArea(q))>1e-4)}
function samples(t){if(t._g6s)return t._g6s;const A=ana(),o=[];if(!A)return o;for(const k of t.cells)if(t.deck[k])o.push([A.cx(k%A.nx),A.cy((k/A.nx)|0)]);
 for(const q of deckPolys(t))for(const p of q)o.push(p);return t._g6s=o}
const g6Of=(t,make)=>{const en=C.t3&&C.t3.ent(t,!!make);if(!en)return null;if(make&&!en.g6)en.g6={};return en.g6||{}};
// Gefällefelder einer Terrasse: [{i,D (Ablauf),a (Pfeilanfang),b (Spitze),u,g (%),Zr (Kote Ablauf), h(p)}]
function felder(t){if(!C.t3)return[];const it=C.t3.items(t),da=it.find(x=>x.k==='da');if(!da)return[];const P=C.t3.pfeil(t);if(!P)return[];
 const s=g6Of(t)||{},key=JSON.stringify([s,P,da.p,t.ok,t.zd,t.s.gef,t.s.belag,t.s.dmin,C.M.grund&&C.M.grund.dmin]);if(t._g6&&t._g6.key===key)return t._g6.F;
 const g0=isFinite(+s.g0)&&s.g0!=null?+s.g0:(+t.s.gef||1.5);
 const F=[{i:0,D:da.p,a:P[0],b:P[1],g:g0,Z:s.z0,art:da.art,hp:s.hp0}];
 (s.f||[]).forEach((f,k)=>{if(!f||!f.p)return;const D=f.p;let a,b;if(f.pf&&f.pf.a&&f.pf.b){a=f.pf.a;b=f.pf.b}else{const u=nrm(sub(D,F[0].D));b=add(D,mul(u,-.45));a=add(D,mul(u,-1.45))}
  F.push({i:k+1,D,a,b,g:isFinite(+f.g)&&f.g!=null?+f.g:g0,Z:f.z,art:'einlauf',hp:f.hp})});
 for(const f of F){f.u=f.hp&&len(sub(f.D,f.hp))>.3?nrm(sub(f.D,f.hp)):nrm(sub(f.b,f.a));/* Hochpunkt von Hand: Gefälle läuft von dort zum Ablauf */const u=f.u,D=f.D,g=f.g/100;f.h=p=>g*Math.abs((p[0]-D[0])*u[0]+(p[1]-D[1])*u[1])}
 {const S=samples(t),lab=F.length>1?S.map(p=>feldAt(t,p,F)):null,mp=F.map(()=>-1e9);S.forEach((p,k)=>{const i=lab?F.findIndex(f=>f.i===lab[k]):0;if(i>=0)mp[i]=Math.max(mp[i],dot(sub(p,F[i].D),F[i].u))});
  F.forEach((f,i)=>{if(mp[i]<.6){const g=f.g/100;f.flach=1;f.h=p=>g*Math.max(0,-dot(sub(p,f.D),f.u))}})}/* je Ablauf, auch bei mehreren (Christian 25.12.2026, zweiter Ablauf) *//* Streifen hinter dem Ablauf schmaler als 60 cm: eben, keine Kehle (Christian 25.12.2026: «keine Ahnung, was das für eine gestrichelte Linie ist») */
 let mx=0;for(const p of samples(t)){let m=1e9;for(const f of F)m=Math.min(m,f.h(p));if(m>mx)mx=m}
 /* Christian 25.12.2026: «von dort her aufrechnen und nicht runter» – beim Ablauf mindestens Mindestdämmung (Bauphysik) über der Rohdecke;
    reicht der Aufbau weiter, bleibt der höchste Punkt auf OK Terrasse (wie bisher), sonst Meldung «Aufbau zu knapp» mit Beheben */
 const Zup=t.zd+(dminOf(t)||0)+(WAAG(t)?.01:(AUF_FIX[t.s.belag]||.08)),Za=Math.max(Zup,t.ok-(WAAG(t)?STZ:0)-mx);/* Stelzlager: Gefälle in der Abdichtung unter dem waagrechten Belag */for(const f of F)f.Zr=f.Z!=null&&isFinite(+f.Z)?+f.Z:Za;
 for(const f of F){let H=f.hp,hm=-1;if(!H)for(const p of samples(t)){if(feldAt(t,p,F)!==f.i)continue;const h=f.h(p);if(h>hm+1e-6){hm=h;H=p}}f.H=H||f.a}/* Hochpunkt = Anfang des Gefälles */
 t._g6={key,F};return F}
// Mindeststärke Gefällsdämmung beim Ablauf (Bauphysik): je Terrasse s.dmin, sonst Projekt M.grund.dmin; null = offen
function dminOf(t){const v=t&&t.s&&t.s.dmin;if(v!=null&&v!==''&&isFinite(+v))return +v;const g=C.M.grund&&C.M.grund.dmin;return g!=null&&g!==''&&isFinite(+g)?+g:null}
const BET=t=>!!(t&&t.s&&t.s.gefIn==='beton');
// Fallrohr je Ablauf: 'aussen' (Vorgabe, an der Fassade, Leitung vom Einlauf durch die Brüstung) oder 'innen' (senkrecht durchs Gebäude)
function frArt(t,i){const s=g6Of(t)||{};return(i===0?s.fr0:((s.f||[])[i-1]||{}).fr)==='innen'?'innen':'aussen'}
function frSetzen(t,i,v){const s=g6Of(t,true);if(!s)return;if(i===0){if(v==='innen')s.fr0='innen';else delete s.fr0}else{const g=(s.f||[])[i-1];if(!g)return;if(v==='innen')g.fr='innen';else delete g.fr}}/* Gefälle im Beton, Dämmung überall gleich dick */
// Höhe der Oberfläche (OK Belag) im Punkt p und Feld
// Platten auf Stelzlager: Belag waagrecht auf OK Terrasse, Gefälle nur in Abdichtung/Gefällsdämmung darunter (Entscheid 25.12.2026, 911: Boden eben hinaus)
const WAAG=t=>!!(t&&t.s&&t.s.belag==='platten'),STZ=.07;/* Platten 4 cm + Stelzlager mind. 3 cm */
function zBel(t,p,F){return WAAG(t)?t.ok:zAt(t,p,F)}
function zAt(t,p,F){F=F||felder(t);if(!F.length)return t.ok;let m=1e9;for(const f of F){const z=f.Zr+f.h(p);if(z<m)m=z}return m}
function feldAt(t,p,F){F=F||felder(t);let m=1e9,i=-1;for(const f of F){const z=f.Zr+f.h(p);if(z<m-1e-9){m=z;i=f.i}}return i}
const zMax=t=>{const F=felder(t);let m=-1e9;for(const p of samples(t))m=Math.max(m,zAt(t,p,F));return m},zMin=t=>{const F=felder(t);let m=1e9;for(const p of samples(t))m=Math.min(m,zAt(t,p,F));return m};

/* ---------- Eintippen: % und Koten ---------- */
const kz0=()=>C.kz0?C.kz0():0;
function setFeld(t,i,o){const s=g6Of(t,true);if(!s)return;if(i===0){if('g' in o){s.g0=o.g;const el=elOf(t),A=ana();if(el&&A&&A.terr.filter(x=>x.hi.id===t.hi.id).length===1)el.gef=o.g/* rechts «Gefälle %» zeigt dasselbe */}if('z' in o)s.z0=o.z}else{const f=(s.f||[])[i-1];if(!f)return;Object.assign(f,o)}}
// wie % oder Kote die übrigen Werte ändert (siehe Kopf)
function eintippen(t,i,was,v){const F=felder(t),f=F.find(x=>x.i===i);if(!f)return'Feld nicht gefunden.';const L=Math.abs(dot(sub(f.H,f.D),f.u))||1e-6;
 const zb=kz0()+Math.round((zAt(t,f.D,F)-kz0())*100)/100;// Kote beim Ablauf (Schluss des Gefälles)// Kote an der Spitze, wie angeschrieben (cm)
 if(was==='g'){let g=numv(v);if(!isFinite(g))return'Gefälle nicht erkannt (z. B. 1.5).';if(g<.1||g>15)return'Gefälle zwischen 0.1 % und 15 %.';
  setFeld(t,i,{g:r4(g),z:r4(zb)});C.commit();const z2=zAt(t,felder(t).find(x=>x.i===i).H);return`Gefälle ${fmG(g)} %: Kote beim Ablauf bleibt ${C.kote(zb)}, Hochpunkt neu ${C.kote(z2)}.`}
 let z=numv(v);if(!isFinite(z))return'Kote nicht erkannt (z. B. +3.12).';z+=kz0();
 if(was==='a'){const g=(z-zb)/L*100;if(g<.1)return'Der Hochpunkt muss höher liegen als der Ablauf.';if(g>15)return'Das gäbe '+fmG(g)+' % – mehr als 15 % ist kein Flachdach.';
  setFeld(t,i,{g:r4(g),z:r4(zb)});C.commit();return`Kote Hochpunkt ${C.kote(z)}: Gefälle neu ${fmG(g)} %, Ablauf bleibt ${C.kote(zb)}.`}
 if(was==='b'){setFeld(t,i,{z:r4(z)});C.commit();return`Kote Ablauf ${C.kote(z)}: Gefälle bleibt ${fmG(f.g)} %, Feld in der Höhe verschoben.`}
 return''}
const findT=(id,ci)=>{const el=C.findAny(id),A=ana();if(!el||!A)return null;return A.terr.find(x=>x.hi.id===el.lv&&String(x.ci)===String(ci))};
C.TXX=C.TXX||{};
C.TXX.g6={get:(id,f)=>{const [ci,i,w]=String(f).split('.'),t=findT(id,ci);if(!t)return null;const F=felder(t),x=F.find(q=>q.i===+i);if(!x)return null;
  return w==='g'?fmG(x.g):C.kote(zAt(t,w==='a'?x.H:x.D,F))},
 set:(id,f,v)=>{const [ci,i,w]=String(f).split('.'),t=findT(id,ci);if(!t)return;const r=eintippen(t,+i,w,v);if(r)C.say(r)}};

// rechts «Gefälle %» (mod/huelle.js) geändert: gilt für das erste Feld jeder Fläche des Geschosses, eingetippte Werte im Plan weichen
document.addEventListener('change',ev=>{const t0=ev.target;if(!t0||!t0.dataset||t0.dataset.hu!=='gef')return;setTimeout(()=>{const el=C.sel&&C.findAny(C.sel),A=ana();if(!el||!A)return;let ch=false;
 for(const t of A.terr){if(t.hi.id!==el.lv)continue;const s=g6Of(t);if(s&&(s.g0!=null||s.z0!=null)){delete s.g0;delete s.z0;ch=true}}if(ch)C.commit()},0)});
/* ---------- Grate und Kehlen ---------- */
function linien(t,F){const A=ana();if(!A||F.length<1)return{grat:[],kehle:[]};const bx=t.bx,s=.1,nx=Math.ceil((bx[2]-bx[0])/s)+1,ny=Math.ceil((bx[3]-bx[1])/s)+1;
 const grat=[],kehle=[];
 if(F.length>1){const lab=new Int16Array(nx*ny),ins=new Uint8Array(nx*ny),P=(i,j)=>[bx[0]+i*s,bx[1]+j*s];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=P(i,j);ins[j*nx+i]=inDeck(A,t,p)?1:0;lab[j*nx+i]=feldAt(t,p,F)}
  for(let j=0;j+1<ny;j++)for(let i=0;i+1<nx;i++){const ks=[j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i];if(ks.some(k=>!ins[k]))continue;const L=[...new Set(ks.map(k=>lab[k]))];if(L.length<2)continue;
   const fa=F.find(f=>f.i===L[0]),fb=F.find(f=>f.i===L[1]),c=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],d=c.map(p=>(fa.Zr+fa.h(p))-(fb.Zr+fb.h(p))),X=[];
   for(let e=0;e<4;e++){const e2=(e+1)%4;if((d[e]<0)!==(d[e2]<0)){const r=d[e]/(d[e]-d[e2]);X.push(add(c[e],mul(sub(c[e2],c[e]),r)))}}
   if(X.length>=2)grat.push([X[0],X[1]])}}
 for(const f of F){if(f.flach||(f.art&&f.art!=='einlauf'))continue;const v=[-f.u[1],f.u[0]];// Kehle: Linie durch den Ablauf quer zum Pfeil, nur wo das Feld beidseits liegt
  let neg=0,pos=0;for(const p of samples(t)){if(feldAt(t,p,F)!==f.i)continue;const d=dot(sub(p,f.D),f.u);if(d<-.25)neg++;if(d>.25)pos++}if(!neg||!pos)continue;
  const R=Math.hypot(bx[2]-bx[0],bx[3]-bx[1]);let run=null;for(let q=-R;q<=R;q+=.05){const p=add(f.D,mul(v,q)),ok=inDeck(A,t,p)&&feldAt(t,p,F)===f.i;
   if(ok){if(!run)run=[p,p];else run[1]=p}else if(run){if(len(sub(run[1],run[0]))>.15)kehle.push(run);run=null}}if(run&&len(sub(run[1],run[0]))>.15)kehle.push(run);
  f.beid=true}
 return{grat,kehle}}

/* ---------- Grundriss ---------- */
const W2S=p=>C.W2S(p),PS=ps=>ps.map(q=>W2S(q).map(f1).join(',')).join(' ');
function arrowSvg(a,b,col){const A=W2S(a),B=W2S(b),u=nrm(sub(B,A)),h=Math.max(5,C.T(2)),n=[-u[1],u[0]];
 return`<path d="M${f1(A[0])} ${f1(A[1])}L${f1(B[0]-u[0]*h*.6)} ${f1(B[1]-u[1]*h*.6)}" stroke="${col}" stroke-width="${C.lw(.18)}" fill="none"/><path d="M${f1(B[0])} ${f1(B[1])}l${f1(-u[0]*h+n[0]*h*.35)} ${f1(-u[1]*h+n[1]*h*.35)}l${f1(-n[0]*h*.7)} ${f1(-n[1]*h*.7)}z" fill="${col}"/>`}
function daSym(p,col){const r=.15,q=W2S(p),R=r*C.pv.s,c=.08*C.pv.s;return`<rect x="${f1(q[0]-R)}" y="${f1(q[1]-R)}" width="${f1(2*R)}" height="${f1(2*R)}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.25)}"/><circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(c)}" fill="none" stroke="${col}" stroke-width="${C.lw(.18)}"/><path d="M${f1(q[0]-c*.7)} ${f1(q[1]-c*.7)}L${f1(q[0]+c*.7)} ${f1(q[1]+c*.7)}M${f1(q[0]+c*.7)} ${f1(q[1]-c*.7)}L${f1(q[0]-c*.7)} ${f1(q[1]+c*.7)}" stroke="${col}" stroke-width="${C.lw(.13)}"/>`}
// Text längs eines Pfeils (side +1 = über, −1 = unter der Linie), at: Punkt in Weltkoordinaten
function lblAlong(a,b,at,side,s,col,tx,anc='middle'){const A=W2S(a),B=W2S(b),u=nrm(sub(B,A));let an=Math.atan2(u[1],u[0])*180/Math.PI,fl=1;if(an>90){an-=180;fl=-1}if(an<=-90){an+=180;fl=-1}
 const fs=Math.max(7,C.T(1.8)),nn=[Math.sin(an*Math.PI/180),-Math.cos(an*Math.PI/180)],q=add(W2S(at),mul(nn,side>0?fs*.45:-fs*1.15));
 return`<text x="${f1(q[0])}" y="${f1(q[1])}" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${col}" text-anchor="${anc}" transform="rotate(${an.toFixed(2)} ${f1(q[0])} ${f1(q[1])})" pointer-events="none"${tx?` data-tx="${tx}"`:''}>${s}</text>`}
function feldSvg(t,f,F,col,id,extra){const tx=w=>`g6:${esc(id)}:${t.ci}.${f.i}.${w}`;let o='';
 // Christian 25.12.2026 22:00: «Abdichtung 1.5 %», «DA», Pfeil und Kote lagen übereinander → DA hinter dem Ablauf (in Pfeilrichtung weiter), Kote am Ablauf unter dem Pfeil
 const pA=W2S(f.a),pB=W2S(f.b),pu=nrm(sub(pB,pA));let pan=Math.atan2(pu[1],pu[0]);if(pan>Math.PI/2)pan-=Math.PI;if(pan<=-Math.PI/2)pan+=Math.PI;const nUeber=[Math.sin(pan),-Math.cos(pan)]/* Seite des Pfeiltexts */;
 if(extra){const dq0=W2S(f.D),R0=.15*C.pv.s,fs0=Math.max(7,C.T(1.8)),vv=len(sub(pB,pA))>1?pu:[1,0],tp=add(dq0,mul(vv,R0+fs0*.35));o+=daSym(f.D,col)+`<text data-g6da="1" x="${f1(tp[0])}" y="${f1(tp[1]+fs0*.35)}" font-size="${f1(fs0)}" font-family="${C.FONT}" fill="${col}" text-anchor="${Math.abs(vv[0])<.35?'middle':vv[0]>0?'start':'end'}" pointer-events="none">DA</text>`;
  o+=arrowSvg(f.a,f.b,col)+lblAlong(f.a,f.b,mul(add(f.a,f.b),.5),1,fmG(f.g)+' %',col,tx('g'))}
 // Koten am Anfang und an der Spitze (unter der Linie, nach aussen)
/* Stelzlager: Koten am Pfeil = Höhe der Abdichtung (Pfeiltext «Abdichtung …»), Belag waagrecht im Stempel */
 // Christian 25.12.2026: «Ich muss Koten haben, wo der Anfang ist und wo der Schluss» – Kote am Hochpunkt und beim Ablauf, nicht an den Pfeilenden
 const fs=Math.max(7,C.T(1.8));
 const H=f.H,hq=W2S(H),dq=W2S(f.D),r=Math.max(2.5,C.T(.8)),R=.15*C.pv.s,v=nrm(sub(dq,hq));/* Text ins Feld hinein, nie über die Brüstung */
 o+=`<path data-g6hp="${f.i}" d="M${f1(hq[0]-r)} ${f1(hq[1]-r)}L${f1(hq[0]+r)} ${f1(hq[1]+r)}M${f1(hq[0]-r)} ${f1(hq[1]+r)}L${f1(hq[0]+r)} ${f1(hq[1]-r)}" stroke="${col}" stroke-width="${C.lw(.18)}"/>`;
 /* nicht auf eine Schnittlinie: Richtung drehen, bis der Text frei liegt */
 const segs=(C.M.secs||[]).filter(x=>x&&x.a&&x.b).map(x=>{const A=W2S(x.a),B=W2S(x.b),u=nrm(sub(B,A)),E=1e4;return[sub(A,mul(u,E)),add(B,mul(u,E))]}),
  dseg=(q,[A,B])=>{const ab=sub(B,A),k=Math.max(0,Math.min(1,dot(sub(q,A),ab)/(dot(ab,ab)||1)));return len(sub(q,add(A,mul(ab,k))))},
  frei=(q,w,d)=>{const c=[q[0]+w[0]*d,q[1]+w[1]*d];return segs.every(S=>dseg(c,S)>C.T(1.8)*1.1)},
  rot=(w,a)=>[w[0]*Math.cos(a)-w[1]*Math.sin(a),w[0]*Math.sin(a)+w[1]*Math.cos(a)],
  wahl=(q,w,d)=>{for(const a of [0,.6,-.6,1.2,-1.2,1.57,-1.57]){const w2=rot(w,a);if(frei(q,w2,d))return w2}return w};
 const at=(q,w,d)=>{const x=q[0]+w[0]*d,y=q[1]+w[1]*d+fs*.35;return[x,y]},kp=(q,txt,w,ww,d)=>{const [x,y]=at(q,ww,d);return`<text x="${f1(x)}" y="${f1(y)}" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${col}" text-anchor="${Math.abs(ww[0])<.35?'middle':ww[0]>0?'start':'end'}" pointer-events="none" data-g6kt="${w}" data-tx="${tx(w)}">${txt}</text>`};
 {const k1=C.ruhelage?C.ruhelage.k():1/* fester Abstand auf dem Papier, gleicher Ort bei jedem Zoom */,dA=Math.max(12*k1,r*2)+C.T(1.8)*1.1,dB=Math.max(14*k1,R+8*k1)+C.T(1.8)*1.1;const unter=mul(nUeber,-1),auf=Math.abs(dot(v,pu))>.7/* liegt der Pfeil auf der Linie Hochpunkt–Ablauf: Kote unter den Pfeil */,vb=auf?unter:mul(v,-1),va=auf?unter:v;o+=kp(hq,C.kote(zAt(t,H,F)),'a',wahl(hq,va,dA),dA);
  if(auf&&len(sub(pB,pA))>fs*3){/* Kote am Ablauf unter die Pfeilspitze vor dem Ablauf, Schrift endet dort (frei von DA, Brüstung und Pfeiltext) */const q=add(add(dq,mul(pu,-(R+4*k1))),mul(unter,fs*1.05)),an=pu[0]>=0?'end':'start';o+=`<text x="${f1(q[0])}" y="${f1(q[1]+fs*.35)}" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${col}" text-anchor="${an}" pointer-events="none" data-g6kt="b" data-tx="${tx('b')}">${C.kote(zAt(t,f.D,F))}</text>`}
  else o+=kp(dq,C.kote(zAt(t,f.D,F)),'b',wahl(dq,vb,dB),dB)}
 return o}
function g6Plan(t,col,id){const F=felder(t);if(!F.length)return'';let o='<g pointer-events="none" data-g6="'+esc(id)+'">';const {grat,kehle}=linien(t,F);
 const T=C.T,dashG=`stroke-dasharray="${f1(Math.max(3,T(4)))} ${f1(Math.max(1.5,T(.8)))} ${f1(Math.max(.6,T(.3)))} ${f1(Math.max(1.5,T(.8)))}"`,dashK=`stroke-dasharray="${f1(Math.max(2,T(1.5)))} ${f1(Math.max(1.5,T(.8)))}"`;
 if(grat.length)o+=`<path data-g6l="grat" d="${grat.map(([a,b])=>{const A=W2S(a),B=W2S(b);return`M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}`}).join('')}" stroke="${col}" stroke-width="${C.lw(.18)}" fill="none" ${dashG}/>`;
 for(const [a,b] of kehle){const A=W2S(a),B=W2S(b);o+=`<path data-g6l="kehle" d="M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}" stroke="${col}" stroke-width="${C.lw(.18)}" fill="none" ${dashK}/>`}
 if(kehle.length){/* angeschrieben, sonst ist die gestrichelte Linie nicht lesbar (Christian 25.12.2026) */const [a,b]=kehle.reduce((m,k)=>len(sub(k[1],k[0]))>len(sub(m[1],m[0]))?k:m,kehle[0]);if(len(sub(b,a))>.6){const u=nrm(sub(b,a));o+=lblAlong(a,b,add(a,mul(u,Math.min(.8,len(sub(b,a))*.3))),1,'Kehle',col,'')}}
 for(const f of F){o+=feldSvg(t,f,F,col,id,f.i>0);
  if(f.beid){// andere Seite der Kehle: gleiches Gefälle zum Ablauf hin, Pfeil gespiegelt (sonst stünde dort kein Gefälle)
   const A=ana(),v=[-f.u[1],f.u[0]],sa=Math.sign(dot(sub(mul(add(f.a,f.b),.5),f.D),f.u))||-1,so=-sa;let far=0;
   for(const p of samples(t)){const d=dot(sub(p,f.D),f.u)*so;if(d>far&&feldAt(t,p,F)===f.i)far=d}
   const L2=Math.min(Math.abs(dot(sub(f.a,f.D),f.u)),far-.15);if(L2>.5){let lat=dot(sub(f.a,f.D),v);const mk=l=>[add(add(f.D,mul(f.u,so*L2)),mul(v,l)),add(add(f.D,mul(f.u,so*Math.min(.4,L2*.4))),mul(v,l))];
    let [a2,b2]=mk(lat);if(!(A&&inDeck(A,t,a2)&&feldAt(t,a2,F)===f.i))[a2,b2]=mk(0);if(A&&inDeck(A,t,a2))o+=arrowSvg(a2,b2,col)+lblAlong(a2,b2,mul(add(a2,b2),.5),1,fmG(f.g)+' %',col,'')}}}
 return o+'</g>'}
// Pfeiltext von mod/terrasse3.js: gleiches Gefälle wie das Feld, antippbar
if(C.t3){const orig=C.t3.plan;C.t3.plan=(t,A,col,id)=>{const F=felder(t);if(F.length)t.s.gef=F[0].g;let o=orig(t,A,col,id);
 if(F.length&&id)o=o.replace('data-t3pf="txt"',`data-t3pf="txt" data-tx="g6:${esc(id)}:${t.ci}.0.g"`).replace(/>([0-9.]+) %<\/text>/,`>${WAAG(t)?'Abdichtung ':''}${fmG(F[0].g)} %</text>`);return o}}
H.planDraw.push(lv=>{if(C.viewMode!=='plan')return'';const A=ana();if(!A)return'';let o='';
 for(const t of A.terr){if(t.hi.id!==lv)continue;const el=elOf(t);if(!el)continue;const isS=C.sel===el.id||(C.hl&&C.hl.has(el.id)),col=isS?BLUE:'#111';o+=g6Plan(t,col,el.id);
  if(isS&&!C.blatt)o+=griffe(t,el,lv)}
 return o});
/* ---------- Griffe der zusätzlichen Abläufe ---------- */
function griffe(t,el,lv){const s=g6Of(t)||{},F=felder(t);let o='';const key=`${esc(lv)}|${t.ci}`;
 const G=(p,k,tt,r=6)=>{const c=W2S(p);return`<g data-id="${esc(el.id)}" data-g6g="${key}|${k}" style="cursor:move"><title>${tt}</title><circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${r}" fill="#fff" fill-opacity=".85" stroke="${BLUE}" stroke-width="1.5"/></g>`};
 for(const f of F)o+=G(f.H,f.i+'|h','Hochpunkt – ziehen: an eine Ecke, von dort fällt das Feld zum Ablauf. Rechtsklick: Hochpunkt automatisch',7);
 for(const f of F){if(!f.i)continue;{const a=W2S(f.a),b=W2S(f.b);o+=`<g data-id="${esc(el.id)}" data-g6g="${key}|${f.i}|m" style="cursor:move"><title>Gefällepfeil – ziehen: verschieben</title><line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="transparent" stroke-width="10"/></g>`}/* ganzer Pfeil greifbar wie beim ersten Ablauf */o+=G(f.D,f.i+'|d','Ablauf – ziehen: verschieben · Rechtsklick: entfernen',7)+G(f.a,f.i+'|a','Gefällepfeil Anfang – ziehen')+G(f.b,f.i+'|b','Gefällepfeil Spitze – ziehen')}
 return o}
let DR=null;
H.down.unshift((e,p)=>{if(C.viewMode!=='plan'||e.button!==0||C.tool!=='sel')return false;const g=e.target.closest&&e.target.closest('[data-g6g]');if(!g)return false;
 const [lv,ci,i,k]=g.dataset.g6g.split('|'),A=ana(),t=A&&A.terr.find(x=>x.hi.id===lv&&String(x.ci)===ci);if(!t)return false;DR={lv,ci,i:+i,k,p0:p,moved:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(!DR)return false;const A=ana(),t=A&&A.terr.find(x=>x.hi.id===DR.lv&&String(x.ci)===DR.ci);if(!t)return true;if(!DR.moved&&len(sub(p,DR.p0))*C.pv.s<3)return true;DR.moved=true;
 if(DR.k==='h'){const q=hpFang(t,p);if(inDeck(A,t,q)||deckPolys(t).some(P=>P.some(v=>len(sub(v,q))<1e-6)))hpSetzen(t,DR.i,q);C.renderPlan();return true}
 const s=g6Of(t,true),f=(s.f||[])[DR.i-1];if(!f)return true;const F=felder(t),x=F.find(q=>q.i===DR.i);
 if(DR.k==='d'){if(inDeck(A,t,p)){const d=sub(p,f.p);f.p=[r4(p[0]),r4(p[1])];if(f.pf)f.pf={a:add(f.pf.a,d).map(r4),b:add(f.pf.b,d).map(r4)}}}
 else if(DR.k==='m'){if(!DR.P0)DR.P0=[x.a,x.b];const d=sub(p,DR.p0);f.pf={a:add(DR.P0[0],d).map(r4),b:add(DR.P0[1],d).map(r4)}}
 else{const a=DR.k==='a'?p:x.a,b=DR.k==='b'?p:x.b;if(len(sub(b,a))>.25)f.pf={a:a.map(r4),b:b.map(r4)}}
 C.renderPlan();return true});
H.up.unshift((e,p)=>{if(!DR)return false;const d=DR;DR=null;if(d.moved){if(d.k==='d'){const A=ana(),t=A&&A.terr.find(x=>x.hi.id===d.lv&&String(x.ci)===d.ci);if(t)pfeileInsFeld(t)}C.commit();C.say(d.k==='h'?'Hochpunkt gesetzt – das Feld fällt von dort zum Ablauf, Koten am Hochpunkt und beim Ablauf.':d.k==='d'?'Ablauf verschoben – Gefällefelder, Grate und Koten neu.':'Gefällepfeil geändert – Gefälle und Koten gelten in dieser Richtung.')}else C.renderPlan();return true});
// Hochpunkt: fängt an Ecken der Terrasse (14 px), sonst frei; setzt Richtung und Pfeil des Feldes (Pfeil vom Hochpunkt Richtung Ablauf)
function hpFang(t,p){let b=null,bd=14/C.pv.s;for(const P of deckPolys(t))for(const v of P){const d=len(sub(v,p));if(d<bd){bd=d;b=v}}return b?[b[0],b[1]]:p}
function hpSetzen(t,i,q){const s=g6Of(t,true),F=felder(t),f=F.find(x=>x.i===i);if(!f||!s)return;const hp=[r4(q[0]),r4(q[1])],L=len(sub(f.D,hp));if(L<.6)return;
 const u=mul(sub(f.D,hp),1/L),a=add(hp,mul(u,Math.min(.4,L*.15))),b=add(hp,mul(u,Math.min(L-.3,Math.max(1,L*.55)))),pf={a:a.map(r4),b:b.map(r4)};
 if(i===0){s.hp0=hp;const en=C.t3&&C.t3.ent(t,true);if(en)en.pf=pf}else{const g=(s.f||[])[i-1];if(!g)return;g.hp=hp;g.pf=pf}}
function hpWeg(t,i){const s=g6Of(t,true);if(!s)return;if(i===0){delete s.hp0;const en=C.t3&&C.t3.ent(t,true);if(en)delete en.pf}else{const g=(s.f||[])[i-1];if(g){delete g.hp;delete g.pf}}}
// Pfeil gehört in sein Feld: liegt der Anfang nach dem Hinzufügen/Verschieben eines Ablaufs im Nachbarfeld, rückt er auf der Pfeillinie
// ins eigene Feld (Richtung und Gefälle bleiben) – sonst stünde «1.5 %» über einer Fläche mit anderem Gefälle.
function pfeileInsFeld(t){const A=ana(),F=felder(t),s=g6Of(t,true),en=C.t3&&C.t3.ent(t,true);if(!A||!en)return;const neu=[];
 for(const f of F){const L=len(sub(f.b,f.a));if(L<.3)continue;const u=mul(sub(f.b,f.a),1/L);let a=f.a,k=0;
  while(k<L-.3&&!(inDeck(A,t,a)&&feldAt(t,a,F)===f.i)){a=add(a,mul(u,.05));k+=.05}if(k<1e-9||L-k<.5)continue;neu.push([f.i,{a:a.map(r4),b:f.b.map(r4)}])}
 for(const [i,pf] of neu){if(i===0)en.pf=pf;else if(s.f&&s.f[i-1])s.f[i-1].pf=pf}}
/* ---------- Rechtsklick: Ablauf hinzufügen / entfernen ---------- */
H.ctx.push((el,id,p)=>{if(!el||!id||C.kindOf(id)!=='terrasse'||!p)return[];const A=ana();if(!A)return[];const t=A.terr.find(x=>x.hi.id===el.lv&&inDeck(A,x,p));if(!t)return[];
 const s=g6Of(t)||{},F=felder(t),L=[];if(!F.length)return L;const near=F.find(f=>f.i>0&&len(sub(f.D,p))<Math.max(.35,14/C.pv.s));
 if(near)L.push({t:'Ablauf entfernen (Gefällefeld '+(near.i+1)+')',f:()=>{const s2=g6Of(t,true);s2.f.splice(near.i-1,1);C.commit();C.say('Ablauf entfernt – Gefällefelder neu verteilt.')}});
 else L.push({t:'Ablauf hinzufügen (Gefällefeld)',f:()=>{const s2=g6Of(t,true);s2.f=s2.f||[];s2.f.push({p:[r4(p[0]),r4(p[1])]});pfeileInsFeld(t);C.commit();
  C.say('Ablauf hinzugefügt: '+(s2.f.length+1)+' Gefällefelder, Grat dazwischen. Koten und % antippen zum Eintippen.')}});
 const nd=F.find(f=>len(sub(f.D,p))<Math.max(.35,14/C.pv.s));if(nd){const a=frArt(t,nd.i);L.push({t:a==='innen'?'Fallrohr aussen an der Fassade (Leitung vom Einlauf)':'Fallrohr innen (senkrecht durchs Gebäude)',f:()=>{frSetzen(t,nd.i,a==='innen'?'aussen':'innen');C.commit();C.say(a==='innen'?'Fallrohr aussen an der Fassade, Leitung vom Einlauf durch den Rand – geht beim Verschieben des Ablaufs mit.':'Fallrohr innen: senkrecht unter dem Einlauf durchs Gebäude (Lage im Geschoss darunter mit Sanitär abstimmen).')}})}
 const nh=F.find(f=>f.hp&&len(sub(f.H,p))<Math.max(.35,14/C.pv.s));if(nh)L.push({t:'Hochpunkt automatisch (Gefällefeld '+(nh.i+1)+')',f:()=>{hpWeg(t,nh.i);C.commit();C.say('Hochpunkt automatisch: weitester Punkt des Feldes.')}});
 if(s.z0!=null||(s.f||[]).some(f=>f.z!=null))L.push({t:'Koten wieder automatisch (Ablauf mit Mindestdämmung, höchster Punkt bis OK Terrasse)',f:()=>{const s2=g6Of(t,true);delete s2.z0;(s2.f||[]).forEach(f=>delete f.z);C.commit();C.say('Koten automatisch.')}});
 return L});
/* ---------- Schnitt (Haken in mod/huelle.js elevData) ---------- */
// v = [u0,u1] Schnittstrecke, L = Schichten von oben (mod/huelle.js layersOf), liefert true = selbst ausgegeben
function schnitt(t,v,L,{E,cuts}){const F=felder(t);if(!F.length)return false;const O=E.O,u=E.u;if(!O||!u)return false;
 const P=w=>[O[0]+u[0]*w,O[1]+u[1]*w],n=Math.max(2,Math.ceil((v[1]-v[0])/.05)),us=[];for(let k=0;k<=n;k++)us.push(v[0]+(v[1]-v[0])*k/n);
 const top=us.map(w=>zAt(t,P(w),F));let dz=0,L2=L;
 if(WAAG(t)&&L.length){const b0=L[0],th0=b0.z1-b0.z0,ok=t.ok;cuts.push({poly:[[v[0],ok],[v[1],ok],[v[1],ok-th0],[v[0],ok-th0]],mat:b0.mat,thin:1,g6:1,u0:v[0],u1:v[1],z0:ok-th0,z1:ok});L2=L.slice(1);
  if(L2[0]&&/luft/.test(L2[0].mat)){const a=us.map(w=>[w,ok-th0]),b=us.map((w,k)=>[w,top[k]]).reverse(),poly=a.concat(b),zs=poly.map(q=>q[1]);cuts.push({poly,mat:L2[0].mat,thin:1,g6:1,u0:v[0],u1:v[1],z0:Math.min(...zs),z1:Math.max(...zs)});L2=L2.slice(1)}}
 L2.forEach(l=>{const th=l.mat==='daemm'&&l.n&&/Gefäll/.test(l.n)?null:l.z1-l.z0;let poly;
  if(th==null&&BET(t)){/* Gefälle im Beton: Dämmung gleich dick (Mindestdämmung), darunter Beton im Gefälle bis auf die Rohdecke */const dm=Math.max(.02,dminOf(t)||0),a=us.map((w,k)=>[w,top[k]-dz]),bb=us.map((w,k)=>[w,Math.max(t.zd,top[k]-dz-dm)]);poly=a.concat(bb.slice().reverse());
   const be=bb.concat(us.map(w=>[w,t.zd]).reverse()),zb=be.map(q=>q[1]);if(Math.max(...zb)-t.zd>.003)cuts.push({poly:be,mat:'beton',g6:1,g6b:1,u0:v[0],u1:v[1],z0:Math.min(...zb),z1:Math.max(...zb)})}
  else if(th==null){const a=us.map((w,k)=>[w,top[k]-dz]),b=us.map(w=>[w,t.zd]).reverse();poly=a.concat(b)}
  else{const a=us.map((w,k)=>[w,top[k]-dz]),b=us.map((w,k)=>[w,top[k]-dz-th]).reverse();poly=a.concat(b);dz+=th}
  const zs=poly.map(q=>q[1]);cuts.push({poly,mat:l.mat,thin:1,g6:1,u0:v[0],u1:v[1],z0:Math.min(...zs),z1:Math.max(...zs)})});
 (E._g6=E._g6||[]).push({t,us,top,ab:WAAG(t)});return true}
// Koten an der Oberfläche im Schnitt (beide Enden der geschnittenen Fläche)
H.elevDraw.push(D=>{const E=D&&D.E;if(!E||!E._g6||!E._g6.length)return'';let o='<g pointer-events="none" data-g6schnitt="1">';const k=C.T(1),fs=Math.max(8,C.T(2));
 const kote=(uu,z,anc)=>{const c=C.W2S([uu,z]);return`<path d="M${f1(c[0]-k*1.2)} ${f1(c[1]-k*1.8)}h${f1(k*2.4)}l${f1(-k*1.2)} ${f1(k*1.8)}z" fill="#fff" stroke="#111" stroke-width="${C.lw(.18)}"/>${/* mod:legende fertig = offen */''}<text x="${f1(c[0]+(anc==='start'?k*1.6:anc==='end'?-k*1.6:0))}" y="${f1(c[1]-k*2.2)}" font-size="${f1(fs)}" font-family="${C.FONT}" text-anchor="${anc}" data-g6k="${z.toFixed(4)}">${C.kote(z)}</text>`};
 for(const x of E._g6){const {us,top}=x,n=us.length-1;if(us[n]-us[0]<.8)continue;
  // Abschnitte gleicher Neigung (Knick an Grat, Kehle, Ablauf)
  const seg=[];let s0=0;const sl=i=>(top[i+1]-top[i])/((us[i+1]-us[i])||1e-9);for(let i=1;i<=n;i++){if(i===n||Math.abs(sl(i)-sl(s0))>2e-4){seg.push([s0,i]);s0=i}}
  const pts=[[us[0]+.2,top[0],'start']];for(const [a,b] of seg.slice(0,-1)){const m=b;if(us[m]-us[0]>.7&&us[n]-us[m]>.7)pts.push([us[m],top[m],'middle'])}pts.push([us[n]-.2,top[n],'end']);for(let i=pts.length-2;i>0;i--)if(pts[i][0]-pts[i-1][0]<.5)pts.splice(i,1);
  if(!x.ab)for(const [uu,z,anc] of pts)o+=kote(uu,z,anc);/* Stelzlager: Gefälle der Abdichtung ohne Koten (der Belag ist waagrecht) */
  for(const [a,b] of seg){const L=us[b]-us[a];if(L<.9)continue;const g=Math.abs(top[b]-top[a])/L*100;if(g<.05)continue;const m=(us[a]+us[b])/2,zm=(top[a]+top[b])/2,c=C.W2S([m,zm+.05]);
   const dn=top[b]<top[a]?1:-1;// Pfeil zeigt nach unten (Fliessrichtung)
   const A=C.W2S([m-dn*.3,zm+.05+.13]),B=C.W2S([m+dn*.3,zm+.05+.13]);
   o+=`<text x="${f1(c[0])}" y="${f1(c[1]-fs*.2)}" font-size="${f1(fs*.9)}" font-family="${C.FONT}" text-anchor="middle">${x.ab?'Abdichtung ':''}Gefälle ${fmG(g)} %</text><path d="M${f1(A[0])} ${f1(A[1]-fs*1.2)}L${f1(B[0])} ${f1(B[1]-fs*1.2)}" stroke="#111" stroke-width="${C.lw(.18)}"/><path d="M${f1(B[0])} ${f1(B[1]-fs*1.2)}l${f1(-dn*k*1.4)} ${f1(-k*.5)}v${f1(k)}z" fill="#111"/>`}}
 return o+'</g>'});
/* ---------- 3D (Haken in mod/huelle.js build3) ---------- */
// Polygon mit Ober-/Unterseite als Funktion z(x,y), in Zellen von 25 cm zerlegt (genug für die Knicke an Grat und Kehle)
function clipCell(P,x0,y0,x1,y1){let o=P;for(const [ax,v,sg] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]){const I=o;o=[];if(!I.length)break;for(let i=0;i<I.length;i++){const a=I[i],b=I[(i+1)%I.length],ia=(a[ax]-v)*sg>=0,ib=(b[ax]-v)*sg>=0;
  if(ia)o.push(a);if(ia!==ib){const r=(v-a[ax])/(b[ax]-a[ax]);o.push([a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r])}}}return o}
function prismF(arr,ids,id,pts,f0,f1_,s=.25,H=null){const P=pts.slice();if(C.polyArea(P)<0)P.reverse();const T3=(x,y,z)=>new THREE.Vector3(x,z,-y);
 const tri=(a,b,c)=>{arr.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);ids.push(id)};
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),X0=Math.min(...xs),Y0=Math.min(...ys),X1=Math.max(...xs),Y1=Math.max(...ys);
 for(let x=X0;x<X1-1e-9;x+=s)for(let y=Y0;y<Y1-1e-9;y+=s){const Q=clipCell(P,x,y,Math.min(X1,x+s),Math.min(Y1,y+s));if(Q.length<3||Math.abs(C.polyArea(Q))<1e-7)continue;
  const Hq=H?H.map(h=>clipCell(h,x,y,Math.min(X1,x+s),Math.min(Y1,y+s))).filter(h=>h.length>2&&Math.abs(C.polyArea(h))>1e-7):[];
  for(const F of Hq.length?C.huelle.minus(Q,Hq):[[Q]]){const V=F.flat(),v2=R=>R.map(q=>new THREE.Vector2(q[0],q[1]));let idx;try{idx=THREE.ShapeUtils.triangulateShape(v2(F[0]),F.slice(1).map(v2))}catch(_){continue}
   const tp=V.map(q=>T3(q[0],q[1],f1_(q))),bt=V.map(q=>T3(q[0],q[1],f0(q)));for(const [a,b,c] of idx){tri(tp[a],tp[b],tp[c]);tri(bt[a],bt[c],bt[b])}}}
 for(const P1 of [P].concat(H||[])){const P=P1,n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],L=len(sub(b,a)),m=Math.max(1,Math.ceil(L/s));for(let k=0;k<m;k++){const p=add(a,mul(sub(b,a),k/m)),q=add(a,mul(sub(b,a),(k+1)/m));
   const b0=T3(p[0],p[1],f0(p)),b1=T3(q[0],q[1],f0(q)),t0=T3(p[0],p[1],f1_(p)),t1=T3(q[0],q[1],f1_(q));tri(b0,b1,t1);tri(b0,t1,t0)}}}}
// Decke bis zd eben, Gefällsdämmung bis 4 cm unter der Oberfläche, Belag 4 cm – alles in der Neigung der Gefällefelder
function deck3(t,q,sb,tb,id,P,prismH){const H=P&&P.length>1?P.slice(1):null;/* mod:tempo Löcher */const F=felder(t);if(!F.length)return false;const Z=p=>zAt(t,p,F);
 if(WAAG(t)){if(H)prismH(sb.a,sb.ids,id,P,t.zu,t.zd);else C.prism(sb.a,sb.ids,id,q,t.zu,t.zd);prismF(sb.a,sb.ids,id,q,()=>t.zd,p=>Math.max(t.zd+.005,Z(p)),.25,H);if(H)prismH(tb.a,tb.ids,id,P,t.ok-.04,t.ok);else C.prism(tb.a,tb.ids,id,q,t.ok-.04,t.ok);return true}/* Belag waagrecht auf Stelzlagern */
 if(H)prismH(sb.a,sb.ids,id,P,t.zu,t.zd);else C.prism(sb.a,sb.ids,id,q,t.zu,t.zd);prismF(sb.a,sb.ids,id,q,()=>t.zd,p=>Math.max(t.zd+.005,Z(p)-.04),.25,H);prismF(tb.a,tb.ids,id,q,p=>Math.max(t.zd+.005,Z(p)-.04),p=>Math.max(t.zd+.01,Z(p)),.25,H);return true}
// zusätzliche Abläufe im 3D
H.build3.push((model3,{pick,li})=>{const A=ana();if(!A)return;const arr=[],ids=[];for(const t of A.terr){if(C.cutTop&&t.li>=li)continue;const el=elOf(t),F=felder(t);
  for(const f of F){if(!f.i)continue;const d=f.D,z=zBel(t,d,F);C.prism(arr,ids,el?el.id:'',[[d[0]-.12,d[1]-.12],[d[0]+.12,d[1]-.12],[d[0]+.12,d[1]+.12],[d[0]-.12,d[1]+.12]],z,z+.008)}}
 if(!arr.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();
 const m=new THREE.MeshStandardMaterial({color:0x5d6369,roughness:.4,metalness:.5}),o=new THREE.Mesh(g,m);o.userData.std=m;o.userData.ids=ids;o.name='g6_ablauf';model3.add(o);pick.push(o)});
/* ---------- Prüfung ---------- */
H.checks.push(()=>{const A=ana(),o=[];if(!A)return o;for(const t of A.terr){const F=felder(t);if(!F.length)continue;const el=elOf(t),id=el&&el.id,nm=t.hi.name;
  const zx=zMax(t),zn=zMin(t);if(zx>t.zOG-.0001+.005)o.push(['w',`${nm}: Gefälle – der höchste Punkt (${C.kote(zx)}) liegt über OK Boden innen (${C.kote(t.zOG)}). Gefälle oder Koten anpassen.`,id]);
  const dm=dminOf(t),obenW=WAAG(t)?t.ok-STZ:t.ok,fehlt=Math.ceil(Math.round((zx-obenW)*1000)/10-1e-6)/100;
  if(dm==null)o.push(['i',`${nm}: Mindeststärke der Gefällsdämmung beim Ablauf offen (Angabe Bauphysik) – Terrasse anwählen, rechts «Mindestdämmung beim Ablauf» eintragen.`,id]);
  if(fehlt>0&&!F.some(f=>f.Z!=null))o.push(['w',`${nm}: Aufbau zu knapp – von der Rohdecke aus gerechnet${dm!=null?` (beim Ablauf ${Math.round(dm*100)} cm Dämmung)`:''} fehlen ${Math.round(fehlt*100)} cm bis OK Terrasse. Beheben: Aufbau um ${Math.round(fehlt*100)} cm erhöhen${t.s.tief===2?' (Attika und darüber steigen mit, Decke innen dicker)':t.s.tief?' (Rohdecke unter der Terrasse tiefer)':''}.`,id,'g6auf:'+Math.round(fehlt*100)]);
  for(const f of F)if(f.g<1.5-1e-6&&t.s.belag!=='gruen')o.push(['i',`${nm}: Gefällefeld ${f.i+1} hat ${fmG(f.g)} % – für Flachdächer mit Abdichtung sind mind. 1.5 % üblich (SIA 271).`,id])}
 return o});
const AUF_FIX={platten:.08,kies:.07,gruen:.11};
// Beheben «Aufbau zu knapp»: Aufbau der Terrasse erhöhen; bei «Attika eben» die Attika neu einrichten (steigt mit, Decke innen dicker)
H.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Aufbau erhöhen'))C.hgFix.push([/Aufbau zu knapp/,'Aufbau erhöhen',c=>{const el=(C.M.terrasse||[]).find(e=>e.id===c[2]);const m=/fehlen (\d+) cm/.exec(c[1]);if(!el||!m)return null;
 const d=+m[1]/100,M=C.M,hi=M.levels.find(l=>l.id===el.lv),li=M.levels.indexOf(hi),lo=M.levels[li-1],r3=v=>Math.round(v*1e4)/1e4;el.auf=r3((+el.auf||.3)+d);el.fix=1;
 if(el.tief===2&&lo){/* Attika eben: UK Decke bleibt, Decke innen dicker, Attika und darüber steigen um d */lo.db=r3((+lo.db||.28)+d);lo.h=r3(lo.h+d);el.attD=r3((+el.attD||0)+d);for(let j=li;j<M.levels.length;j++)M.levels[j].z=r3(M.levels[j].z+d)}
 C.commit();return`Aufbau ${Math.round(el.auf*100)} cm`+(el.tief===2&&hi?`, ${hi.name} und darüber +${Math.round(d*100)} cm, Decke innen ${Math.round(lo.db*100)} cm.`:'.')}])});
/* ---------- Befehl ---------- */
H.commands.push(s=>{if(!/^gef(ä|ae)lle$/.test(s))return;const A=ana();if(!A||!A.terr.length)return'Keine Terrasse/Flachdach mit Gefälle.';
 return A.terr.map(t=>{const F=felder(t);return`${t.hi.name}: `+F.map(f=>`Feld ${f.i+1} ${fmG(f.g)} % (${C.kote(zAt(t,f.a,F))} → ${C.kote(zAt(t,f.b,F))})`).join(', ')}).join(' · ')});
C.gef6={frArt,dmin:dminOf,felder,z:zBel,zAb:zAt,waag:WAAG,feld:feldAt,schnitt,deck3,eintippen,linien,zMax,zMin,plan:g6Plan/* mod:dachaufsicht */};

/* ================================================================ 2. Fahrzeuge und Parkfelder ================================================================ */
// Fahrzeuge: reine Darstellung (Bauherrschaft sieht, dass es passt), frei setzen, drehen (Pfeil), Rechtsklick › An Wand ausrichten.
// Lokal: x quer, y Länge (y 0 = Heck). Parkfelder bekommen nie automatisch ein Auto.
const ZS=()=>C.SYMB,SYMS=()=>C.SYMB&&C.SYMB.SYM;
const Rr=(x,y,w,h,thin,rr)=>['r',x,y,w,h,thin,rr||0],Ln=(pts,zu,thin)=>['l',pts,zu,thin],Ci=(x,y,r,thin)=>['c',x,y,r,thin],El=(x,y,rx,ry,thin)=>['e',x,y,rx,ry,thin],Tx=(x,y,s,h,a)=>['t',x,y,s,h,a];
const BX=(x0,y0,x1,y1,z0,z1,c)=>['b',x0,y0,x1,y1,z0,z1,c];
function autoDraw(w,d){const o=[Rr(0,0,w,d,0,Math.min(.35,w*.2))],m=w*.08,hb=d*.24,ws=d*.62;// Karosserie, Heckscheibe, Dach, Frontscheibe, Spiegel, Räder (verdeckt)
 o.push(Ln([[m,hb],[w-m,hb],[w-m*1.6,hb+d*.07],[m*1.6,hb+d*.07]],1,1),Rr(m*1.6,hb+d*.07,w-m*3.2,ws-hb-d*.07,1,.08),Ln([[m*1.6,ws],[w-m*1.6,ws],[w-m,ws+d*.1],[m,ws+d*.1]],1,1));
 o.push(Ln([[0,ws+d*.02],[-.12,ws+d*.0],[-.12,ws+d*.06],[0,ws+d*.06]],0,1),Ln([[w,ws+d*.02],[w+.12,ws+d*.0],[w+.12,ws+d*.06],[w,ws+d*.06]],0,1));
 for(const [x,y] of [[.03,d*.17],[w-.03-.2,d*.17],[.03,d*.73],[w-.03-.2,d*.73]])o.push(Rr(x,y,.2,.62,2,.05));
 o.push(Tx(w/2,d*.9,'▲',.18));return o}
function autoB3(w,d,c=0xb9c2cc){return[BX(0,.05,w,d-.05,.15,.75,c),BX(w*.07,d*.25,w*.93,d*.72,.75,1.42,0x8e9aa6)]}
function motoDraw(w,d){const c=w/2;return[El(c,.36,.07,.33,0),El(c,d-.36,.07,.33,0),Rr(c-.15,.6,.3,d-1.2,1,.1),Ln([[c-.38,d-.62],[c+.38,d-.62]],0,0),Rr(c-.12,.72,.24,.5,1,.08),Tx(c,d*.92,'▲',.12)]}
function installFz(){const S=SYMS();if(!S)return;
 S.fz_pw={g:'Fahrzeuge',n:'Personenwagen (PW) 1.80×4.70',w:1.8,d:4.7,sy:1,kw:'auto pw personenwagen fahrzeug garage',draw:(w,d)=>autoDraw(w,d),b3:(w,d)=>autoB3(w,d)};
 S.fz_klein={g:'Fahrzeuge',n:'Kleinwagen 1.65×3.70',w:1.65,d:3.7,sy:1,kw:'auto kleinwagen fahrzeug garage',draw:(w,d)=>autoDraw(w,d),b3:(w,d)=>autoB3(w,d,0xc9b8a6)};
 S.fz_moto={g:'Fahrzeuge',n:'Motorrad 0.80×2.20',w:.8,d:2.2,sy:1,kw:'motorrad töff roller fahrzeug',draw:(w,d)=>motoDraw(w,d),b3:(w,d)=>[BX(w/2-.12,.1,w/2+.12,d-.1,.25,.95,0x55606b),BX(w/2-.04,.05,w/2+.04,d-.05,0,.6,0x2b2f33)]}}
installFz();

/* ---------- Parkfelder nach VSS 40 291 (Symbol «pp», gleiche Id, alte Felder bleiben gültig) ---------- */
// Masse (VSS 40 291a, Komfortstufe B): senkrecht 2.50×5.00, Fahrgasse 6.00; schräg 60° Fahrgasse 4.50; schräg 45° Fahrgasse 3.50;
// längs 2.00×6.00, Fahrgasse 3.00; Motorrad 1.00×2.20 (separat gezählt). Neben Wand/Stütze Zuschlag 0.25 m Feldbreite.
const PT={
 senk:{n:'senkrecht 90°',k:'senkrecht',b:2.5,l:5,fg:6,a:90},
 s60:{n:'schräg 60°',k:'schräg 60°',b:2.5,l:5,fg:4.5,a:60},
 s45:{n:'schräg 45°',k:'schräg 45°',b:2.5,l:5,fg:3.5,a:45},
 laengs:{n:'längs',k:'längs',b:2,l:6,fg:3,a:0},
 moto:{n:'Motorrad',k:'Motorrad',b:1,l:2.2,fg:3,a:90,mr:1}};
const ZUS=.25;
const PS0={pt:'senk',n:1,b:null};// Klick = ein Feld (Kante an Kante fangen), Ziehen = Reihe
const ppStored=e=>!!(e&&e.lv!==undefined&&e.id);
const ptOf=e=>{const v=e&&e.pt||(ppStored(e)?'senk':PS0.pt);return PT[v]?v:'senk'};
const pnOf=e=>Math.max(1,Math.round(+((e&&e.n)||(ppStored(e)?1:PS0.n))||1));
const pbOf=(e,T)=>{const v=+((e&&e.b)||(!ppStored(e)&&PS0.b)||T.b);return isFinite(v)&&v>.5?v:T.b};
function ppGeo(e){const k=ptOf(e),T=PT[k],n=pnOf(e),b=pbOf(e,T),zl=e&&e.zl?ZUS:0,zr=e&&e.zr?ZUS:0,F=[];// Felder als Vierecke lokal (x entlang, y 0 = hinten)
 if(k==='laengs'){for(let i=0;i<n;i++){const x=i*T.l;F.push([[x,0],[x+T.l,0],[x+T.l,b],[x,b]])}return{F,w:n*T.l,d:b,T,b}}
 if(T.a===90){let x=0;for(let i=0;i<n;i++){const bw=b+(i===0?zl:0)+(i===n-1?zr:0);F.push([[x,0],[x+bw,0],[x+bw,T.l],[x,T.l]]);x+=bw}return{F,w:x,d:T.l,T,b}}
 const a=T.a*Math.PI/180,p=b/Math.sin(a),D=T.l*Math.sin(a),sh=T.l*Math.cos(a);for(let i=0;i<n;i++){const x=i*p;F.push([[x+sh,0],[x+sh+p,0],[x+p,D],[x,D]])}return{F,w:n*p+sh,d:D,T,b}}
const ppSize=e=>{const g=ppGeo(e);return[g.w,g.d]};
function ppDraw(w,d,e){const g=ppGeo(e),o=[],mr=g.T.mr;let nr=+(e&&e.nr0)||+(e&&e.nr)||0;
 g.F.forEach((q,i)=>{o.push(Ln([q[3],q[0],q[1],q[2]],0,0),Ln([q[2],q[3]],0,2));const c=mul(q.reduce((s,v)=>add(s,v),[0,0]),.25);if(nr)o.push(Tx(c[0],c[1],(mr?'M':'')+(nr+i),mr?.22:.4))});
 return o}
function ppInstall(){const S=SYMS();if(!S)return;S.pp=({g:'Umgebung',n:'Parkfeld (VSS 40 291)',pp6:1,sy:1,nr:1,kw:'parkplatz parkfeld pp garage einstellhalle motorrad',get w(){return ppSize(null)[0]},get d(){return ppSize(null)[1]},wand:1,size:e=>ppSize(e),draw:(w,d,e)=>ppDraw(w,d,e)})}
ppInstall();
H.start.push(()=>{for(const e of C.M.symb||[])if(e.s==='pp'&&!e.pt){e.pt='senk';e.n=e.n||1;if(e.nr&&!e.nr0)e.nr0=e.nr}});
function ppEls(){return(C.M.symb||[]).filter(e=>e.s==='pp'&&!e.ab)}
function ppCount(){let pw=0,mr=0;for(const e of ppEls()){if(ptOf(e)==='moto')mr+=pnOf(e);else pw+=pnOf(e)}return{pw,mr}}
function ppNextNr(mr){let m=0;for(const e of ppEls())if(!!PT[ptOf(e)].mr===!!mr)m=Math.max(m,(+e.nr0||+e.nr||0)+pnOf(e)-1);return m+1}
// Länge einer Reihe → Anzahl
function ppNFromLen(k,L,b,zl,zr){const T=PT[k];b=b||T.b;if(k==='laengs')return Math.max(1,Math.floor(L/T.l+1e-6));
 if(T.a===90)return Math.max(1,Math.floor((L-zl-zr)/b+1e-6));const a=T.a*Math.PI/180,p=b/Math.sin(a),sh=T.l*Math.cos(a);return Math.max(1,Math.floor((L-sh)/p+1e-6))}
// Wandflächen (für Ende der Reihe an Wand/Stütze)
function wfaces(lv){const o=[];for(const w of C.M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id)||C.info(w);if(!I)continue;const n=I.ly.length;
 for(const [dd,sg] of [[I.d[0],1],[I.d[n],-1]])o.push({a:C.pt(I,0,dd),b:C.pt(I,I.L,dd),u:I.u,n:[I.n[0]*sg,I.n[1]*sg],L:I.L,T:I.T})}
 for(const s of C.M.bauteile||[]){if(s.lv!==lv||!/^BS/.test(s.id||''))continue;const c=s.p||s.c;if(!c)continue;const h=(+s.b||.25)/2;for(const [n,u] of [[[1,0],[0,1]],[[-1,0],[0,1]],[[0,1],[1,0]],[[0,-1],[1,0]]]){const a=add(add(c,mul(n,h)),mul(u,-h));o.push({a,b:add(a,mul(u,2*h)),u,n,L:2*h,T:0,st:1})}}
 return o}
const nearWall=(lv,q,r=.4)=>wfaces(lv).some(f=>{const t=dot(sub(q,f.a),f.u),h=dot(sub(q,f.a),f.n);return t>-.05&&t<f.L+.05&&Math.abs(h)<r});
const isPPTool=()=>C.tool==='symbol'&&ZS()&&ZS().st&&ZS().st.sym==='pp';
function ppIcon(k){const e={id:'_i',pt:k,n:k==='laengs'?2:3,s:'pp'},g=ppGeo(e),sc=34/Math.max(g.w,g.d),o=[];const tx=q=>[(q[0]*sc+(38-g.w*sc)/2).toFixed(1),(q[1]*sc+(38-g.d*sc)/2).toFixed(1)].join(',');
 for(const q of g.F)o.push(`<polygon points="${q.map(tx).join(' ')}" fill="none" stroke="#333" stroke-width=".9"/>`);return`<svg viewBox="0 0 38 38" width="38" height="38" style="flex:none;background:#fff;border-radius:4px">${o.join('')}</svg>`}
function ppBox(el){const k=ptOf(el),T=PT[k],n=pnOf(el),b=pbOf(el,T),c=ppCount();
 let h=`<h4 style="margin:8px 0 2px">Parkfeld – Anordnung (VSS 40 291)</h4><div data-pp6="typ" style="display:grid;grid-template-columns:1fr 1fr;gap:4px">`+Object.entries(PT).map(([kk,t])=>`<button class="tpl ${kk===k?'on':''}" data-ppt="${kk}" title="${esc(t.n)}" style="display:flex;gap:4px;align-items:center;text-align:left;font-size:11px">${ppIcon(kk)}<span>${esc(t.n)}</span></button>`).join('')+'</div>';
 h+=C.row('Anzahl Felder',`<input type="number" min="1" step="1" data-ppn="1" value="${n}">`)+C.row('Feldbreite m',`<input type="number" min="0.8" step="0.05" data-ppb="1" value="${b}">`);
 if(el)h+=C.row('Wand/Stütze',`<label style="font-size:12px"><input type="checkbox" data-ppz="zl" ${el.zl?'checked':''}> Anfang</label> <label style="font-size:12px"><input type="checkbox" data-ppz="zr" ${el.zr?'checked':''}> Ende</label>`);
 h+=`<p class="sub" data-pp6="info">Feld ${fm2(b)} × ${fm2(T.l)} m${T.a&&T.a!==90?', Winkel '+T.a+'°':''}, Fahrgasse mind. ${fm2(T.fg)} m. Neben Wand/Stütze +${fm2(ZUS)} m Breite. Im Modell: ${c.pw} PW-Felder${c.mr?', '+c.mr+' Motorradfelder':''} (für den Nachweis).</p>`;
 if(!el)h+=`<p class="sub">Klicken setzt ${n} Felder, ziehen legt eine Reihe – die Anzahl ergibt sich aus der Länge. Ein Auto zeichnen: Symbol «Fahrzeuge».</p>`;
 return h}
const fm2=x=>(Math.round(x*100)/100).toFixed(2);
H.propsAdd.push((el,id)=>{if(el&&id&&String(id).startsWith('ZS')&&el.s==='pp')return ppBox(el);
 if(!el&&isPPTool()){queueMicrotask(()=>{const b=document.querySelector('#props [data-pp6="box"]');if(b&&b.parentNode&&b.parentNode.firstElementChild!==b)b.parentNode.prepend(b)});return`<div data-pp6="box" style="border-bottom:1px solid #ddd;padding-bottom:6px;margin-bottom:6px">${ppBox(null)}</div>`}return''});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('#props [data-ppt]');if(!b)return;const k=b.dataset.ppt,el=C.sel&&C.findAny(C.sel);
 if(el&&el.s==='pp'){const was=!!PT[ptOf(el)].mr;el.pt=k;delete el.b;if(was!==!!PT[k].mr){el.nr0=ppNextNr(PT[k].mr);el.nr=el.nr0}C.commit();C.renderProps();C.say('Parkfeld '+PT[k].n+'.');return}
 PS0.pt=k;PS0.b=null;C.renderProps();C.renderPlan();C.say('Parkfeld '+PT[k].n+': klicken setzt '+PS0.n+', ziehen legt eine Reihe.')});
document.addEventListener('change',ev=>{const t=ev.target;if(!t.closest||!t.closest('#props'))return;if(!t.dataset.ppn&&!t.dataset.ppb&&!t.dataset.ppz)return;const el=C.sel&&C.findAny(C.sel),tg=el&&el.s==='pp'?el:null;
 if(t.dataset.ppn){const v=Math.max(1,Math.round(numv(t.value)||1));if(tg){tg.n=v;C.commit()}else PS0.n=v}
 if(t.dataset.ppb){let v=numv(t.value);if(v>20)v/=100;if(isFinite(v)&&v>=.8&&v<=4){if(tg){tg.b=v;C.commit()}else PS0.b=v}}
 if(t.dataset.ppz&&tg){tg[t.dataset.ppz]=t.checked?1:0;C.commit()}
 C.renderProps();C.renderPlan()});
/* Reihe per Ziehen */
let PDR=null;
function ppRow(p0,p,ev){const k=PS0.pt,T=PT[k],v=sub(p,p0),mid=add(p0,mul(v,.5)),ST=ZS().st;
 const pl=ZS().symPlace(mid,{s:'pp',rot:ST.rot,mir:false,free:ev&&ev.altKey});let a=(pl.rot||0)*Math.PI/180,u=[Math.cos(a),Math.sin(a)],nn=[Math.sin(a),-Math.cos(a)],base,t;
 const wallOk=pl.wall&&Math.abs(dot(v,u))>=.7*len(v);const d1=ppSize({id:null,pt:k,n:1,b:PS0.b})[1];
 if(wallOk){const foot=sub(pl.p,mul(nn,d1/2));base=add(foot,mul(u,dot(sub(p0,foot),u)));t=dot(v,u)}else{a=Math.atan2(v[1],v[0]);u=[Math.cos(a),Math.sin(a)];nn=[Math.sin(a),-Math.cos(a)];t=len(v);base=p0}
 const dir=t<0?-1:1,lv=C.M.cur,e0=add(base,mul(nn,d1/2)),e1=add(e0,mul(u,t));let zl=nearWall(lv,e0)?1:0,zr=nearWall(lv,e1)?1:0;if(dir<0)[zl,zr]=[zr,zl];
 if(T.a!==90||k==='laengs'){zl=0;zr=0}
 const n=ppNFromLen(k,Math.abs(t),PS0.b,zl?ZUS:0,zr?ZUS:0),[w,d]=ppSize({id:null,pt:k,n,b:PS0.b,zl,zr});
 // Reihe von links nach rechts im lokalen System: bei Ziehen gegen die Richtung beginnt sie am Endpunkt
 const c=add(add(base,mul(u,dir*w/2)),mul(nn,d/2));const rot=Math.round(((a*180/Math.PI)%360+360)%360*100)/100;return{p:c.map(r4),rot,n,zl,zr,wall:wallOk,L:Math.abs(t)}}
H.down.unshift((ev,p)=>{if(C.viewMode!=='plan'||ev.button!==0||!isPPTool())return false;PDR={p0:p,x0:ev.clientX,y0:ev.clientY,cur:null};try{C.svg.setPointerCapture(ev.pointerId)}catch(_){}return true});
H.move.unshift((ev,p)=>{if(!PDR)return false;if(Math.hypot(ev.clientX-PDR.x0,ev.clientY-PDR.y0)<6)return true;PDR.cur=ppRow(PDR.p0,p,ev);const s=ZS().st;if(s){s.cur=null;s.pl=null}
 C.say(`Reihe: ${PDR.cur.n} Parkfelder ${PT[PS0.pt].n} · ${fm2(ppSize({id:null,pt:PS0.pt,n:PDR.cur.n,b:PS0.b,zl:PDR.cur.zl,zr:PDR.cur.zr})[0])} m`+(PDR.cur.zl||PDR.cur.zr?' (Zuschlag an Wand/Stütze)':''));C.renderPlan();return true});
H.up.unshift((ev,p)=>{if(!PDR)return false;const d=PDR;PDR=null;const k=PS0.pt;let pl,n;
 if(d.cur){pl=d.cur;n=d.cur.n}else{pl=ZS().symPlace(d.p0,{s:'pp',rot:ZS().st.rot,mir:false,free:ev.altKey});n=PS0.n}
 const nr=ppNextNr(PT[k].mr),e={id:C.nid('ZS'),lv:C.M.cur,s:'pp',p:pl.p,rot:pl.rot,mir:false,pt:k,n,nr0:nr,nr};if(PS0.b)e.b=PS0.b;if(pl.zl)e.zl=1;if(pl.zr)e.zr=1;C.M.symb.push(e);C.commit();
 const c=ppCount();C.say(`${n} Parkfeld${n>1?'er':''} ${PT[k].n} gesetzt${pl.wall?', an der Wand':''}. Im Modell ${c.pw} PW${c.mr?', '+c.mr+' Motorrad':''}.`);return true});
H.planDraw.push(lv=>{if(!PDR||!PDR.cur||lv!==C.M.cur)return'';const e={id:null,s:'pp',pt:PS0.pt,n:PDR.cur.n,b:PS0.b,zl:PDR.cur.zl,zr:PDR.cur.zr,p:PDR.cur.p,rot:PDR.cur.rot},G=ZS().geoS(e);
 const D=pts=>pts.map((q,i)=>(i?'L':'M')+C.P(q)).join('');let o='<g class="grip hint" pointer-events="none" data-pp6="vorschau">';for(const l of G.L)o+=`<path d="${D(l.pts)}${l.zu?'Z':''}" fill="none" stroke="${BLUE}" stroke-width="1"/>`;return o+'</g>'});
H.commands.push(t=>{if(!/^park(feld|felder|plätze|plaetze|platz)$/.test(t))return;const c=ppCount();return`Parkfelder im Modell: ${c.pw} PW`+(c.mr?`, ${c.mr} Motorrad`:'')+'.'});
C.parkfeld={PT,count:ppCount,geo:ppGeo,nFromLen:ppNFromLen,PS:PS0};

/* ================================================================ 3. Einbauschrank aufziehen ================================================================ */
// Symbol «schrank_e» (mod/symbole3.js) wird zum Einbauschrank aus Elementen à 60 cm, Tiefe 60.
// Ziehen entlang der Wand: frei endend → endet mit dem letzten ganzen Element; Wand zu Wand → Rest: < 10 cm Beistoss, < 40 cm offenes Tablar,
// sonst halber Schrank. Rechtsklick auf den Abschluss: umstellen. Gewählt: Element anfassen und ziehen = umsortieren.
const EW=.6,ED=.6;
const RT={b:'Beistoss',t:'offenes Tablar',h:'halber Schrank'};
const restAuto=r=>r<.1?'b':r<.4?'t':'h';
// Elemente: [{k:'s'|'r', x0, x1, rt}]
function esSeg(e,w){w=w||ZS().symSize(e)[0];const n=Math.floor(w/EW+1e-6),r=r4(w-n*EW),seq=Array.isArray(e&&e.seq)?e.seq.filter(k=>k==='s'||k==='r'):null;
 let ks=[];for(let i=0;i<n;i++)ks.push('s');if(r>.005)ks.push('r');
 if(seq&&seq.length===ks.length&&seq.filter(k=>k==='r').length===ks.filter(k=>k==='r').length)ks=seq;
 let x=0;return ks.map((k,i)=>{const ww=k==='s'?EW:r,o={k,x0:x,x1:x+ww,i,rt:k==='r'?(e&&RT[e.rt]?e.rt:restAuto(r)):null};x+=ww;return o})}
function esDraw(w,d,e){const o=[],hide=EDR&&EDR.e===e&&EDR.moved?EDR.i:-1,RH=C.reihe,xc=RH&&e&&e.ut?RH.sichtX(e):null;// mod:reihe unter der Treppe: xc = Grenze der Schnittlinie [x, Seite]
 // Linie; was unter den ausgezogenen Stufen liegt, gestrichelt
 const zu=x=>xc&&(xc[1]>0?x<xc[0]-1e-6:x>xc[0]+1e-6),ln=(a,b,thin)=>{if(!xc)return o.push(Ln([a,b],0,thin));if(zu(a[0])===zu(b[0])||Math.abs(a[0]-b[0])<1e-9)return o.push(Ln([a,b],0,zu((a[0]+b[0])/2)?2:thin));
  const t=(xc[0]-a[0])/(b[0]-a[0]),m=[xc[0],a[1]+(b[1]-a[1])*t];o.push(Ln([a,m],0,zu((a[0]+m[0])/2)?2:thin),Ln([m,b],0,zu((b[0]+m[0])/2)?2:thin))};
 const box=(x0,x1)=>{ln([x0,0],[x1,0],0);ln([x1,0],[x1,d],0);ln([x1,d],[x0,d],0);ln([x0,d],[x0,0],0)};
 for(const s of RH?RH.hoehen(e,w):esSeg(e,w)){const {x0,x1}=s;if(s.i===hide)continue;box(x0,x1);
  if(s.k==='r'&&s.rt==='t'){for(const y of [.25,.5,.75])ln([x0+.03,d*y],[x1-.03,d*y],1);continue}// offen: Tablare sichtbar
  if(s.k==='r'&&s.rt==='b'){ln([x0,0],[x1,d],1);continue}// Beistoss
  if(s.zm!=null&&s.zm<1.2){if(s.art==='auszug')ln([x0+.03,d-.05],[x1-.03,d-.05],1);continue}// niedriger als die Schnittebene: kein Kreuz; Auszug mit Frontlinie
  ln([x0,0],[x1,d],0);ln([x1,0],[x0,d],0)}// wie Hochschrank: Kontur und Kreuz
 // Blende bis an die schräge Wand
 if(C.moebel&&C.moebel.ueb)for(const [k,x,sg] of [['xa',0,-1],['xb',w,1]]){const U=y=>C.moebel.ueb(e,k,y);if(U(d)>.003)o.push(Ln([[x,d],[x+sg*U(d),d]],0,0),Ln([[x,d-.02],[x+sg*U(d-.02),d-.02]],0,1))}
 return o}
function esInstall(){const S=SYMS();if(!S||!S.schrank_e)return;Object.assign(S.schrank_e,{n:'Einbauschrank (aufziehen, à 60 cm)',w:1.2,d:ED,vw:1,vd:1,wand:1,es6:1,draw:(w,d,e)=>esDraw(w,d,e)});delete S.schrank_e.b3}
esInstall();
const isES=e=>!!(e&&e.s==='schrank_e');
const isESTool=()=>C.tool==='symbol'&&ZS()&&ZS().st&&ZS().st.sym==='schrank_e';
// Ecken entlang einer Wandfläche (Schnitt mit anderen Wandflächen) als Abstand t auf f
function ecken(lv,f){const o=[];for(const g of wfaces(lv)){if(g===f)continue;const den=cr(f.u,g.u);if(Math.abs(den)<1e-6)continue;const r=sub(g.a,f.a),t=cr(r,g.u)/den,s=cr(r,f.u)/den;
  if(t<-.05||t>f.L+.05||s<-.05||s>g.L+.05)continue;if(dot(g.n,f.u)===0)continue;o.push({t,n:g.n})}return o}
// Wandfläche, der entlang gezogen wird
function esWall(lv,p0,p){const v=sub(p,p0),L=len(v);if(L<.05)return null;const u=mul(v,1/L),mid=add(p0,mul(v,.5));let best=null,bd=.9;
 for(const f of wfaces(lv)){if(f.st)continue;if(Math.abs(dot(u,f.u))<.85)continue;const h=dot(sub(mid,f.a),f.n),t=dot(sub(mid,f.a),f.u);if(h<-.02||h>bd||t<-.1||t>f.L+.1)continue;bd=h;best=f}return best}
function esRun(p0,p){const lv=C.M.cur,ut=C.reihe&&C.reihe.utRun(p0,p);if(ut)return ut;/* mod:reihe unter der Treppe */const f=esWall(lv,p0,p);if(!f)return null;let t0=dot(sub(p0,f.a),f.u),t1=dot(sub(p,f.a),f.u);if(t1<t0)[t0,t1]=[t1,t0];
 const E=ecken(lv,f);let s0=null,s1=null;// Raumecken: Fläche g schaut entlang f nach innen
 for(const c of E){if(dot(c.n,f.u)>.5&&Math.abs(c.t-t0)<.3&&(s0==null||Math.abs(c.t-t0)<Math.abs(s0-t0)))s0=c.t;if(dot(c.n,f.u)<-.5&&Math.abs(c.t-t1)<.3&&(s1==null||Math.abs(c.t-t1)<Math.abs(s1-t1)))s1=c.t}
 const ww=s0!=null&&s1!=null;let a=s0!=null?s0:t0,b=s1!=null?s1:t1;
 if(!ww){const n=Math.max(1,Math.floor((b-a)/EW+1e-6));if(s1!=null&&s0==null)a=b-n*EW;else b=a+n*EW}
 const xd=[-f.n[1],f.n[0]],rot=Math.round(((Math.atan2(f.n[0],-f.n[1])*180/Math.PI)%360+360)%360*100)/100;
 const A=add(f.a,mul(f.u,a)),B=add(f.a,mul(f.u,b)),m=mul(add(A,B),.5),c=add(m,mul(f.n,ED/2)),w=r4(b-a);
 const rev=dot(xd,f.u)<0;// lokales x läuft gegen f.u → Reihenfolge bleibt, der Rest liegt am Ende
 return{p:c.map(r4),rot,w,ww,f,rev}}
let EDR=null,EPULL=null;
H.down.unshift((ev,p)=>{if(C.viewMode!=='plan'||ev.button!==0||!isESTool())return false;EPULL={p0:p,x0:ev.clientX,y0:ev.clientY,cur:null};try{C.svg.setPointerCapture(ev.pointerId)}catch(_){}return true});
H.move.unshift((ev,p)=>{if(!EPULL)return false;if(Math.hypot(ev.clientX-EPULL.x0,ev.clientY-EPULL.y0)<6)return true;EPULL.cur=esRun(EPULL.p0,p);const s=ZS().st;if(s){s.cur=null;s.pl=null}
 if(EPULL.cur){const r=EPULL.cur,S=esSeg({s:'schrank_e',w:r.w},r.w),n=S.filter(x=>x.k==='s').length,rs=S.find(x=>x.k==='r');C.say(`Einbauschrank ${fm2(r.w)} m: ${n} Elemente à 60`+(rs?` + ${RT[rs.rt]} ${Math.round((rs.x1-rs.x0)*100)} cm`:'')+(r.ut?' · unter der Treppe':r.ww?' · Wand zu Wand':' · frei endend'))}
 else C.say('Einbauschrank: entlang einer Wand ziehen.');C.renderPlan();return true});
H.up.unshift((ev,p)=>{if(!EPULL)return false;const d=EPULL;EPULL=null;let e;
 if(d.cur){const r=d.cur;e={id:C.nid('ZS'),lv:C.M.cur,s:'schrank_e',p:r.p,rot:r.rot,mir:false,w:r.w,es:1};if(r.ww)e.ww=1;if(r.ut){e.ut=r.ut;e.d=r.d;if(r.seq)e.seq=r.seq}}
 else{const pl=ZS().symPlace(d.p0,{s:'schrank_e',rot:ZS().st.rot,mir:false,w:1.2,free:ev.altKey});e={id:C.nid('ZS'),lv:C.M.cur,s:'schrank_e',p:pl.p,rot:pl.rot,mir:false,w:pl.w||1.2,es:1};if(pl.w)e.ww=1;/* mod:wandmoebel */}
 C.M.symb.push(e);C.commit();const S=esSeg(e),rs=S.find(x=>x.k==='r');
 C.say(`Einbauschrank: ${S.filter(x=>x.k==='s').length} Elemente à 60 cm`+(rs?`, Abschluss ${RT[rs.rt]} ${Math.round((rs.x1-rs.x0)*100)} cm (Rechtsklick: umstellen)`:'')+'. Ziehen verschiebt die Reihe, am Griff ziehen macht sie länger.');return true});
H.planDraw.push(lv=>{if(!EPULL||!EPULL.cur||lv!==C.M.cur)return'';const r=EPULL.cur,e={id:null,lv,s:'schrank_e',w:r.w,p:r.p,rot:r.rot,...(r.ut?{ut:r.ut,d:r.d,seq:r.seq}:{})},G=ZS().geoS(e);
 const D=pts=>pts.map((q,i)=>(i?'L':'M')+C.P(q)).join('');let o='<g class="grip hint" pointer-events="none" data-es6="vorschau">';for(const l of G.L)o+=`<path d="${D(l.pts)}${l.zu?'Z':''}" fill="none" stroke="${BLUE}" stroke-width="1"/>`;return o+'</g>'});
// frei endend: Länge immer ganze Elemente (auch nach Eintippen der Länge)
H.vorCommit.push(()=>{for(const e of C.M.symb||[])if(isES(e)&&e.es&&!e.ww&&e.w){const n=Math.max(1,Math.floor(e.w/EW+1e-6));if(Math.abs(e.w-n*EW)>1e-6)e.w=r4(n*EW)}});
// lokale Koordinate x (entlang) eines Punkts
function esLokal(e,p){const [w,d]=ZS().symSize(e),a=(e.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),m=e.mir?-1:1,vx=p[0]-e.p[0],vy=p[1]-e.p[1];const x=c*vx+s*vy,y=-s*vx+c*vy;return[x/m+w/2,d/2-y]}
// Rechtsklick
H.ctx.push((el,id,p)=>{if(!isES(el)||!p)return[];const S=esSeg(el),q=esLokal(el,p),s=S.find(x=>q[0]>=x.x0-1e-6&&q[0]<=x.x1+1e-6),rs=S.find(x=>x.k==='r'),L=[];
 if(rs)L.push({t:'Abschluss: '+RT[rs.rt]+' '+Math.round((rs.x1-rs.x0)*100)+' cm',key:'›',sub:()=>Object.entries(RT).map(([k,n])=>({t:n+(rs.rt===k?' ✓':''),f:()=>{el.rt=k;C.commit();C.say('Abschluss: '+n+'.')}}))});
 L.push({t:el.ww?'Einbauschrank: frei endend (ganze Elemente)':'Einbauschrank: Wand zu Wand',f:()=>{if(el.ww){delete el.ww;el.es=1}else{el.ww=1;el.es=1}C.commit();C.say(el.ww?'Wand zu Wand: Länge frei, Rest als Abschluss.':'Frei endend: endet mit dem letzten ganzen Element.')}});
 return L});
// Element ziehen = umsortieren
H.down.unshift((ev,p)=>{if(C.viewMode!=='plan'||C.tool!=='sel'||ev.button!==0||ev.shiftKey||!C.sel)return false;const el=C.findAny(C.sel);if(!isES(el))return false;
 if(ev.target.closest&&ev.target.closest('[data-zg],[data-tx],.grip'))return false;const q=esLokal(el,p),[w,d]=ZS().symSize(el);if(q[0]<0||q[0]>w||q[1]<-.05||q[1]>d+.05)return false;
 const S=esSeg(el),i=S.findIndex(x=>q[0]>=x.x0-1e-6&&q[0]<=x.x1+1e-6);if(i<0||S.length<2||!C.reihe||C.reihe.modul(el.id)!==i)return false;/* nur ein vorher angeklicktes Element umsortieren, sonst verschiebt Ziehen die ganze Reihe */EDR={e:el,i,j:i,p0:p,q,moved:false};try{C.svg.setPointerCapture(ev.pointerId)}catch(_){}return true});
H.move.unshift((ev,p)=>{if(!EDR)return false;if(!EDR.moved&&len(sub(p,EDR.p0))*C.pv.s<4)return true;EDR.moved=true;EDR.q=esLokal(EDR.e,p);const S=esSeg(EDR.e);
 let j=S.findIndex(x=>EDR.q[0]<x.x1);if(j<0)j=S.length-1;EDR.j=j;C.renderPlan();return true});
H.up.unshift((ev,p)=>{if(!EDR)return false;const k=EDR;EDR=null;if(!k.moved){C.renderPlan();return false}const S=esSeg(k.e),ks=S.map(x=>x.k),m=ks.splice(k.i,1)[0];ks.splice(k.j,0,m);k.e.seq=ks;C.commit();
 C.say(k.i===k.j?'Element bleibt.':(m==='r'?RT[S[k.i].rt]:'Schrankelement')+' an Stelle '+(k.j+1)+' – die anderen sind nachgerückt.');return true});
H.planDraw.push(lv=>{if(!EDR||!EDR.moved||EDR.e.lv!==lv)return'';const e=EDR.e,X=ZS().symXf(e),S=esSeg(e),s=S[EDR.i],bw=s.x1-s.x0,[w,ED]=ZS().symSize(e);
 const x0=Math.max(0,Math.min(w-bw,EDR.q[0]-bw/2)),pts=[[x0,0],[x0+bw,0],[x0+bw,ED],[x0,ED]].map(X).map(C.W2S),tj=S[EDR.j],xi=EDR.j>EDR.i?tj.x1:tj.x0,A=C.W2S(X([xi,0])),B=C.W2S(X([xi,ED]));
 return`<g pointer-events="none" class="hint" data-es6="zug"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${BLUE}" stroke-width="3"/><polygon points="${pts.map(q=>q.join(',')).join(' ')}" fill="${BLUE}" fill-opacity=".18" stroke="${BLUE}" stroke-width="1.5"/></g>`});
// 3D: je Element ein Körper bis 2.30 m (Tablar offen: Seiten, Boden und Tablare)
H.build3.push((model3,{pick,li})=>{const M=C.M,by=new Map(),put=(col,poly,z0,z1,id)=>{if(!by.has(col))by.set(col,{a:[],ids:[]});const b=by.get(col);C.prism(b.a,b.ids,id,poly,z0,z1)};
 for(const e of M.symb||[]){if(!isES(e))continue;const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const L=M.levels[i],z=L.z,H2=Math.min(2.3,L.h-(+L.db||.28)-.05),X=ZS().symXf(e),ED=ZS().symSize(e)[1];if(e.ut)continue;/* mod:reihe unter der Treppe */
  const R=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(X);
  for(const [k,x,sg] of [['xa',0,-1],['xb',ZS().symSize(e)[0],1]]){const U=y=>C.moebel.ueb(e,k,y);if(U(ED)>.003)put(0xf2f0ec,[[x,ED-.02],[x+sg*U(ED-.02),ED-.02],[x+sg*U(ED),ED],[x,ED]].map(X),z,z+H2,e.id)}
  for(const s of esSeg(e)){if(s.k==='r'&&s.rt==='t'){const t=.02;put(0xd9b98a,R(s.x0,0,s.x0+t,ED),z,z+H2,e.id);put(0xd9b98a,R(s.x1-t,0,s.x1,ED),z,z+H2,e.id);for(const hz of [0,.4,.8,1.2,1.6,2.0])if(hz<H2-.05)put(0xd9b98a,R(s.x0,0,s.x1,ED-.02),z+hz,z+hz+.02,e.id)}
   else put(0xf2f0ec,R(s.x0+.002,0,s.x1-.002,ED),z,z+H2,e.id)}}
 for(const [col,b] of by){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();const m=new THREE.MeshStandardMaterial({color:col,roughness:.75});
  const o=new THREE.Mesh(g,m);o.userData.std=m;try{o.userData.cap=C.capMat(m,'es6'+col)}catch(_){}o.castShadow=true;o.receiveShadow=true;o.userData.ids=b.ids;o.userData.sym2d=1;o.name='es6_schrank';model3.add(o);pick.push(o)}});
C.einbau6={seg:esSeg,run:esRun,RT};
