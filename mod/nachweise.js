// mod:nachweise – Baugesuch-Nachweispläne automatisch aus dem Modell, im Layout der Büro-Pläne (Vorlage Projekt 822):
// AZ-Berechnung, GF Attika, kubische Berechnung, Nachweis Hangneigung, Baugespann (Grundriss, Fassaden, Punktliste).
// Grundlagen: BauV AG (Stand 1.4.2025) §§ 17a, 22, 23, 25, 32, 33, 35, 53; BNO Rudolfstetten-Friedlisberg (7.11.2025) § 17 Abs. 5,
// Ziff. 4.1 (Nutzungsboni), 5.3 (Spielflächen); SIA 416. Regeln und offene Fragen: Doc «Baugesuch-Nachweispläne automatisch».
// Ansichten «nw:<art>:<arg>» (XV.nw) lassen sich wie Grundriss/Schnitt aufs Blatt setzen; «Nachweispläne erzeugen» legt die Blätter an.
import {BNO} from './pruefung.js';
const C=window.CAD,XV=C.HOOKS.views;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const f2=x=>(Math.round(x*100)/100).toFixed(2),pct=x=>(Math.round(x*100)/100).toFixed(2)+' %';
const m2=x=>f2(x).replace(/\B(?=(\d{3})+(?!\d))/g,"'")+' m²',m3=x=>f2(x).replace(/\B(?=(\d{3})+(?!\d))/g,"'")+' m³';
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const setView=v=>(C.setView||window.__cad.setView)(v);
const GEL=()=>C.GEL;

/* ---------- Einstellungen und Gemeinderegeln ---------- */
// Ergänzungen zu den BNO-Werten der Prüfung (mod/pruefung.js): Mindestausnützung, Hang-Reduktion, Ausnahmen der AZ, Boni.
const GEM={
 rudolfstetten:{q:'BNO Rudolfstetten-Friedlisberg',azMin:{Z:.6,M3:.47,M5:.6},azOhne:['UG','DG','AT'],azOhneQ:'BNO Ziff. 4.1 Abs. 1',
  hang:[[10,20,.5],[20,1e9,1]],hangQ:'BNO § 17 Abs. 5',boniQ:'BNO Ziff. 4.1 Nutzungsboni',boniTxt:'Regenwassernutzung (Tank ≥ 5000 l)',boniMax:.2,spiel:.15,spielQ:'BNO Ziff. 5.3',spielBez:'aGF',spielMFH:1,gruen:.5,gruenQ:'BNO Umgebungsgestaltung Abs. 2',gruenBez:'frei'},
 // mod:bauzone – BNO Villmergen (genehmigt 28.09.2022, Stand 26.06.2026): keine Grünflächenziffer, Spielplätze nur MFH/Reihenhaus
 villmergen:{q:'BNO Villmergen',azOhne:['UG','DG','AT'],azOhneQ:'BNO § 35',hang:[[10,20,.5],[20,1e9,1]],hangQ:'BNO § 7 (Gesamthöhe)',boniQ:'BNO § 36',boniTxt:'Parkierung unterirdisch (mind. 2/3 der Pflichtparkplätze)',boniMax:.05,spiel:.15,spielQ:'BNO § 49',spielBez:'aGF',spielMFH:1}};
// mod:velo3 – Spiel-/Grünfläche nur, wenn die BNO der Projektgemeinde sie regelt: spiel (Anteil), spielBez 'aGF', spielMFH (nur Mehrfamilienhaus), spielAb (ab n Wohnungen, sonst MFH);
//   gruen (Anteil), gruenBez 'frei' (nicht überbaute Fläche) oder 'parz' (Parzelle), gruenZ (nur in diesen Zonen). Nicht geregelt → kein Hinweis.
const DEF={boni:{minergie:false,regen:false},nebenAbz:false,winter:0,sitz:0,parz:'',bp:'',hangN:4,hangL:null,hangM:'geb',azOhne:null,bgTer:'',zuk:{A:'',p:null,txt:'Zukauf Strassenabschnitt'},be:{gruen:'',spiel:'',velo:'',zimmer:'',whg:'',klein:'',ews:false,ok:{}},hw:{f100:'',f300:'',frei:'',schaden:'',mass:['','','',''],auto:null}};
function S(){const M=C.M;if(!M.nw)M.nw={};const o=M.nw;for(const k in DEF)if(o[k]===undefined)o[k]=JSON.parse(JSON.stringify(DEF[k]));if(o.bp===.3&&!o.bpH)o.bp='';return o}
// UK Bodenplatte unter OK FB: von Hand oder aus dem Modell (Bodenaufbau + Bodenplatte, gleich wie im Schnitt; Plankontrolle 911: 0.30 statt 0.37)
function bpT(){const v=S().bp;if(v!==''&&v!=null&&isFinite(+v))return+v;return(C.faOf&&C.M.levels[0]?C.faOf(C.M.levels[0]):(+C.FA||.12))+((C.M.bp&&+C.M.bp.d)||.25)}
function zone(){const p=Object.assign({gem:'',zone:''},C.M.pruef||{}),g=BNO[p.gem],z=g&&g.zonen[p.zone];return{p,g,z,x:GEM[p.gem]||{},name:g&&z?g.gemeinde+' · '+z.name+' ('+p.zone+')':''}}
const gel=()=>GEL()&&GEL().G?GEL().G():(C.M.gel||{parz:[],ref:0,tp:{}});
function zukA(){const z=S().zuk||{};if(z.p&&z.p.length>2)return Math.abs(area(z.p));const v=parseFloat(String(z.A||'').replace(/'/g,''));return v>0?v:0}
// Zukauf (Christian 13.12.2026): zugekaufter Strassenabschnitt zählt zur anrechenbaren Grundstücksfläche und wird im AZ-Plan grün gezeigt
function parzA(){const b=parzA0(),z=zukA();if(!b)return z?{A:z,base:0,z,q:'Zukauf'}:null;return{...b,A:b.A+z,base:b.A,z}}
// Zonen in der Parzelle (Nutzungsplanung geodienste.ch, mod/bauzone): angerechnet wird nur der Teil in der Bauzone (BauV § 32 Abs. 1,
// IVHB 8.1). Vorbild 496: Parzelle in Kernzone und Landwirtschaftszone, Anteile im AZ-Plan.
// Bauzone nach Hauptnutzung (Datenmodell Nutzungsplanung Bund: 11–19 Bauzonen, z. B. 16 eingeschränkte Bauzone wie «Uferschutzzone» oder «Gewässer innerhalb Bauzone»: zählt zur Grundstücksfläche,
// 911 Villmergen 25.12.2026); nur ohne Code nach dem Namen
const NBZ=/landwirtschaft|wald|gewässer|nichtbau|freihalte|reserve|schutzzone|naturschutz|abbau|deponie/i;let ZC={k:'',v:null};
function zonen(){const g=gel(),N=g.npl;if(!PCL||!N||!(N.gn||[]).length||!(g.parz&&g.parz.length>2)||!g.o)return null;const k=(N.key||'')+'|'+JSON.stringify(g.parz)+'|'+g.o+'|'+(g.rot||0);if(ZC.k===k)return ZC.v;
 const a=-(g.rot||0)*Math.PI/180,loc=E=>{const x=E[0]-g.o[0],y=E[1]-g.o[1];return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]};let v=null;
 try{v=robust(()=>{const by=new Map();for(const z of N.gn){if(!z.R||z.R.length<3)continue;const X=PCL.intersection([ringPC(g.parz)],[ringPC(z.R.map(loc))]);if(!X.length)continue;const A=X.reduce((s,pg)=>s+Math.abs(area(pg[0].slice(0,-1)))-pg.slice(1).reduce((t,R)=>t+Math.abs(area(R.slice(0,-1))),0),0);if(A<.5)continue;
  const key=z.n||z.kt||'Zone';const o=by.get(key)||{n:key,kt:z.kt||'',A:0,P:[],bau:z.hn>0?z.hn>=11&&z.hn<=19:!NBZ.test((z.n||'')+' '+(z.kt||''))};o.A+=A;o.P.push(...X.map(pg=>pg[0].slice(0,-1)));by.set(key,o)}
  const L=[...by.values()].sort((x,y)=>y.A-x.A),T=L.reduce((s,o)=>s+o.A,0);L.forEach(o=>o.pct=T?o.A/T*100:0);return L})}catch(e){v=null}
 ZC={k,v};return v}
function parzA0(){const s=S(),v=parseFloat(String(s.parz).replace(/'/g,''));if(v>0)return{A:v,q:'von Hand'};const pp=parseFloat(String((C.M.pruef||{}).parz||'').replace(/'/g,''));if(pp>0)return{A:pp,q:'Prüfung'};
 const F=GEL()&&GEL().parzFl?GEL().parzFl():null,P=gel().parz;let r=F?{A:F.A,q:F.q}:P&&P.length>2?{A:Math.abs(area(P)),q:'Parzelle (Situation)'}:null;
 if(r){const Z=zonen(),nb=Z?Z.filter(o=>!o.bau).reduce((a,o)=>a+o.A,0):0;if(nb>=.5)r={A:Math.max(0,r.A-nb),q:r.q+', ohne Nichtbauzone '+f2(nb)+' m²',voll:r.A,nb}}return r}

/* ---------- Geometrie: Wandflächen, Umriss je Geschoss ---------- */
const isAW=w=>C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm');
// Stellen der Schichtgrenzen (Versatz quer zur Wand) und Länge an beiden Enden; Zwischenwerte linear
function faces(w){const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E)return null;const n=I.ly.length,d=I.d,e0=[],e1=[];
 for(let j=0;j<=n;j++){const L=j<n?0:1,k=j<n?j:n-1;e0.push(E[0].lay[k][L]);e1.push(E[1].lay[k][L])}
 const di=I.ly.findIndex(l=>l[0]==='daemm'),outer=di>=0&&di<n/2?0:n,inner=outer===0?n:0;return{I,d,e0,e1,n,outer,inner,T:I.T}}
function faceSeg(F,off){const {I,d}=F;let j=0;const asc=d[d.length-1]>d[0];
 const idx=d.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]);let lo=idx[0],hi=idx[idx.length-1];for(let k=0;k<idx.length-1;k++)if(off>=idx[k][0]-1e-9&&off<=idx[k+1][0]+1e-9){lo=idx[k];hi=idx[k+1];break}
 const t=hi[0]-lo[0]>1e-9?(off-lo[0])/(hi[0]-lo[0]):0,ex=a=>a[lo[1]]+(a[hi[1]]-a[lo[1]])*t;void j;void asc;
 const P=s=>add(add(I.a,mul(I.u,s)),mul(I.n,off));return[P(ex(F.e0)),P(ex(F.e1))]}
// Segmente zu geschlossenen Ringen verketten (Ecken treffen sich auf 3 cm); grösster Ring gewinnt
function chain(segs){const tol=.03,used=new Array(segs.length).fill(false),rings=[];const near=(a,b)=>len(sub(a,b))<tol;
 for(let s=0;s<segs.length;s++){if(used[s])continue;used[s]=true;const ring=[segs[s][0]];let cur=segs[s][1],guard=0;
  while(!near(cur,ring[0])&&guard++<500){let f=-1,rev=false;for(let k=0;k<segs.length;k++){if(used[k])continue;if(near(segs[k][0],cur)){f=k;break}if(near(segs[k][1],cur)){f=k;rev=true;break}}
   if(f<0)break;used[f]=true;ring.push(cur);cur=rev?segs[f][0]:segs[f][1]}
  if(near(cur,ring[0])&&ring.length>=3)rings.push(clean(ring))}
 rings.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));return rings[0]||null}
// gerade Zwischenpunkte entfernen
function clean(R){const o=[];for(let i=0;i<R.length;i++){const a=R[(i+R.length-1)%R.length],b=R[i],c=R[(i+1)%R.length],u=sub(b,a),v=sub(c,b);if(Math.abs(u[0]*v[1]-u[1]*v[0])>1e-6*Math.max(1,len(u)*len(v))||dot(u,v)<0)o.push(b)}return o.length>=3?o:R}
function hullOf(lv){const pts=[];C.M.walls.filter(w=>w.lv===lv).forEach(w=>C.wallPieces(w,(i,p)=>p.forEach(q=>pts.push(q))));return pts.length>2?C.hull2(pts):null}
// Geschoss: Umriss aussen (Geschossfläche SIA 416), Umriss für die AZ (Aussenwand höchstens 35 cm, BauV § 33), Abzüge (BauV § 32 Abs. 2)
/* nicht angerechnet (BauV § 32 Abs. 2; Loggia: Christian 21.12.2026, wie Balkon/Sitzplatz) */
// BauV § 32 Abs. 2 lit. a Ziff. 1: «zu Wohnungen gehörende Keller-, Estrich-, Wasch- und Trockenräume; in Attika-, ausgebauten Dach- und
// natürlich belichteten Vollgeschossen ist ein Abzug für solche Nebennutzflächen nicht möglich» → dort angerechnet (Entscheid 26.12.2026),
// ausser die Gemeinde regelt es abweichend (§ 32 Abs. 3): Häkchen «nebenAbz» im Nachweis, einzelner Raum über r.az.
const NEBEN=/keller|estrich|wasch|trock/i;
const NICHT=/treppenhaus|lift|aufzug|schacht|luftraum|keller|estrich|wasch|trock|velo|kinderwagen|einstell|garage|carport|unterstand|autoabstell|parkier|^gar\.?$|gemeinschaft|technik|heizung|elektro|lüftung|reduit.?keller|loggia|balkon|sitzplatz|terrasse/i;
// Fläche P geschnitten mit der anrechenbaren Fläche, ohne die Flächen Hs (polygon-clipping; ohne Bibliothek: ganze Fläche wie bisher)
let PCL=null;import('./pcladen.js').then(m=>m.pcLaden()).then(x=>{PCL=x&&x.intersection?x:null}).catch(()=>{});
let RND=1e4;const ringPC=P=>{const k=RND,r=P.map(q=>[Math.round(q[0]*k)/k,Math.round(q[1]*k)/k]);r.push(r[0].slice());return r};
// polygon-clipping scheitert selten an fast gleichen Punkten (Stapelüberlauf): mit auf 0.1 mm, dann 1 mm gerundeten Punkten wiederholen
const robust=f=>{for(const k of [1e4,1e3,2e2]){RND=k;try{const r=f();RND=1e4;return r}catch(e){}}RND=1e4;throw new Error('polygon-clipping')};
function innen(P,F,Hs){const voll={poly:P,rings:null,A:Math.abs(area(P))};if(!PCL||!F||F.length<3)return voll;
 try{return robust(()=>innen1(P,F,Hs))}catch(e){return voll}}
function innen1(P,F,Hs,G,HM){{let g=PCL.intersection(G||[ringPC(P)],[ringPC(F)]);const H=Hs.filter(h=>h&&h.length>2).map(h=>[ringPC(h)]);if(H.length&&g.length)g=PCL.difference(g,...H);if(HM&&HM.length&&g.length)g=PCL.difference(g,...HM);
  const ar=R=>Math.abs(area(R.slice(0,-1)));let A=0,big=null,bA=0;for(const pg of g){const a=ar(pg[0])-pg.slice(1).reduce((s,R)=>s+ar(R),0);A+=a;if(a>bA){bA=a;big=pg[0].slice(0,-1)}}
  g=g.filter(pg=>ar(pg[0])>.05);return{poly:big||P,rings:g.flatMap(pg=>pg.map(R=>R.slice(0,-1))),A:A<.05?0:A}}}
// Nicht angerechneter Raum samt den Wänden ringsum (Christian 26.12.2026: «die Wände ausserhalb, wo die Garage umschliessen, nach
// aussen, und bei der Loggia die einzelne Wand, die einfach nach vorne läuft, die müssen nicht zur AZ gerechnet werden. Also nur der
// beheizte Bereich»): Wandstücke, die den Raum berühren, soweit sie längs seiner Kanten liegen, in ihrer Stärke (höchstens 0.60 m).
// Die gemeinsame Wand zu einem angerechneten Raum zählt («die muss schon berechnet werden»): was im Wandband eines angerechneten
// Raums liegt (R), bleibt angerechnet. Aussenwände über 35 cm sind schon durch agfP begrenzt (BauV § 33). G für innen1(…, G).
function mitWaenden(P,WP,WI){if(!PCL)return null;const D=.6,n=P.length;
 const dps=(c,a,b)=>{const u=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(c,a),u)/Math.max(dot(u,u),1e-12)));return len(sub(c,add(a,mul(u,t))))};
 const nah=(A,B)=>A.some(c=>B.some((a,i)=>dps(c,a,B[(i+1)%B.length])<.03));
 // eine Wand ganz (alle Schichten), sobald eine ihrer Schichten den Raum berührt
 const ids=new Set(WP.map((w,i)=>nah(w,P)||nah(P,w)?WI[i]:null).filter(x=>x!=null)),T=WP.filter((w,i)=>ids.has(WI[i]));if(!T.length)return null;
 // Wandtiefe je Kante: an fünf Stellen der Kante (Tor/Tür dazwischen) nach aussen, solange eine dieser Wände getroffen wird (höchstens 0.60 m)
 const sg=area(P)>0?1:-1,nO=(a,b)=>{const u=sub(b,a),L=len(u)||1;return[u[1]/L*sg,-u[0]/L*sg]},inW=q=>T.some(w=>C.inPoly(q,w));
 const tief=[];for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],o=nO(a,b);let d=0;
  const es=[];for(const f of [.1,.3,.5,.7,.9]){const m=add(a,mul(sub(b,a),f));let e=0;for(let t=.005;t<=D;t+=.005){if(inW(add(m,mul(o,t))))e=t;else if(t>e+.03)break}if(e>0)es.push(e)}
  // Mittelwert der getroffenen Stellen (Median): Tor/Tür dazwischen gibt 0, eine anstossende Querwand zu viel
  es.sort((x,y)=>x-y);d=es.length?es[(es.length-1)>>1]:0;tief.push(d)}
 const band=[[ringPC(P)]];
 for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],d=tief[i];if(d<.01||len(sub(b,a))<1e-6)continue;const q=mul(nO(a,b),d+.003);band.push([ringPC([a,b,add(b,q),add(a,q)])])}
 // Ecken: nur das Feld ausserhalb beider Kanten, so tief wie die Wände dort (Wandecke, nicht weiter der Wand entlang)
 for(let i=0;i<n;i++){const h=(i+n-1)%n,a=P[h],b=P[i],c=P[(i+1)%n],d1=tief[h],d2=tief[i];if(d1<.01||d2<.01)continue;if((sub(b,a)[0]*sub(c,b)[1]-sub(b,a)[1]*sub(c,b)[0])*sg<=0)continue;
  const n1=mul(nO(a,b),d1+.003),n2=mul(nO(b,c),d2+.003);band.push([ringPC([b,add(b,n1),add(add(b,n1),n2),add(b,n2)])])}
 const W=PCL.union(...T.map(w=>[ringPC(w)]));return{G:PCL.intersection(PCL.union(...band),PCL.union([ringPC(P)],W)),T,R:PCL.intersection(PCL.union(...band),W)}}
// Umriss ohne geschlossene Fassade (Plankontrolle 911, 24.12.2026: Loggia im OG gegen aussen offen, Balkon davor → Umriss fiel auf die
// konvexe Hülle zurück und schnitt schräg ab). Umriss = Vereinigung von Wänden, Räumen und Loggias, soweit diese im Hausvolumen
// (innerhalb der Hülle der Wände) liegen; ein Balkon über die Fassade hinaus zählt nicht (Christian 24.12.2026). Für die AZ wird an
// Aussenwänden über 35 cm der äussere Streifen abgezogen (BauV § 33).
function vereint(lv,Fs,cap){if(!PCL)return null;try{return robust(()=>vereint1(lv,Fs,cap))}catch(e){return null}}
function vereint1(lv,Fs,cap){{const W=[];C.M.walls.filter(w=>w.lv===lv).forEach(w=>C.wallPieces(w,(i,p)=>{if(p&&p.length>2)W.push(p)},{ganz:true}));if(!W.length)return null;
 const pts=W.flat(),H=C.hull2(pts),R=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2);
 // Räume um 5 cm vergrössert: schliesst Fugen zwischen Raum und Wand (gezeichnet statt eingerastet)
 const gr=P=>[[-.05,-.05],[.05,-.05],[.05,.05],[-.05,.05]].map(d=>[ringPC(P.map(q=>[q[0]+d[0],q[1]+d[1]]))]),grU=P=>PCL.union(...gr(P));
 const teile=W.map(P=>[ringPC(P)]).concat(...R.filter(r=>!/loggia|balkon|terrasse|sitzplatz/i.test(r.name||'')).map(r=>grU(r.poly)));
 const L0=lvs(),li=L0.findIndex(l=>l.id===lv),gu=li>0?levelGeo(L0[li-1].id).gf:null,HV=gu&&gu.length>2?PCL.union([ringPC(H)],[ringPC(gu)]):[[ringPC(H)]];/* Hausvolumen: Hülle der Wände und Grundriss des Geschosses darunter */
 for(const r of R.filter(r=>/loggia/i.test(r.name||'')))teile.push(...PCL.intersection(grU(r.poly),HV));
 const U=PCL.union(...teile),ar=X=>Math.abs(area(X.slice(0,-1)));if(!U.length)return null;U.sort((a,b)=>ar(b[0])-ar(a[0]));const gf=clean(U[0][0].slice(0,-1));
 cap.length=0;const str=[];for(const [w,F] of Fs){const di=F.d[F.inner],dO=F.d[F.outer],T=Math.abs(dO-di);if(T<=.35+.005)continue;const off=di+Math.sign(dO-di)*.35,a=faceSeg(F,dO),b=faceSeg(F,off);
  const ex=mul(sub(a[1],a[0]),.02/Math.max(.01,len(sub(a[1],a[0]))));str.push([ringPC([sub(a[0],ex),add(a[1],ex),add(b[1],ex),sub(b[0],ex)])]);cap.push({p:mul(add(b[0],b[1]),.5),T,w:w.id})}
 let A=str.length?PCL.difference([ringPC(gf)],...str):[[ringPC(gf)]];A.sort((a,b)=>ar(b[0])-ar(a[0]));return{gf,agfP:A.length?clean(A[0][0].slice(0,-1)):gf}}}
// Loggia im Hausvolumen, aber ausserhalb des Umrisses (eingezogen hinter die Fassade): zählt zur Geschossfläche unter der Attika.
// Ein Balkon über die Fassade hinaus zählt nicht (Christian 24.12.2026). Hausvolumen = Hülle der Wände und Grundriss des Geschosses darunter.
function loggiaVol(lv,gf){if(!PCL)return 0;try{return robust(()=>{const W=[];C.M.walls.filter(w=>w.lv===lv).forEach(w=>C.wallPieces(w,(i,p)=>{if(p&&p.length>2)W.push(p)},{ganz:true}));if(!W.length)return 0;
 const L0=lvs(),li=L0.findIndex(l=>l.id===lv),gu=li>0?levelGeo(L0[li-1].id).gf:null,H=C.hull2(W.flat()),HV=gu&&gu.length>2?PCL.union([ringPC(H)],[ringPC(gu)]):[[ringPC(H)]];
 const ar=g=>g.reduce((s,pg)=>s+Math.abs(area(pg[0].slice(0,-1)))-pg.slice(1).reduce((t,R)=>t+Math.abs(area(R.slice(0,-1))),0),0);let A=0;
 for(const r of C.M.rooms.filter(r=>r.lv===lv&&/loggia/i.test(r.name||'')&&r.poly&&r.poly.length>2)){let g=PCL.intersection([ringPC(r.poly)],HV);if(gf&&gf.length>2&&g.length)g=PCL.difference(g,[ringPC(gf)]);A+=ar(g)}
 return A<.05?0:A})}catch(e){return 0}}
function levelGeo(lv){C.joints();const aw=C.M.walls.filter(w=>w.lv===lv&&isAW(w)),Fs=aw.map(w=>[w,faces(w)]).filter(x=>x[1]);
 const out=chain(Fs.map(([w,F])=>faceSeg(F,F.d[F.outer]))),cap=[],caps=chain(Fs.map(([w,F])=>{const di=F.d[F.inner],dO=F.d[F.outer],T=Math.abs(dO-di);if(T>.35+.005){const off=di+Math.sign(dO-di)*.35,sg=faceSeg(F,off);cap.push({p:mul(add(sg[0],sg[1]),.5),T,w:w.id});return sg}return faceSeg(F,dO)}));
 let gf=out,agfP=caps||out;if(!out){const U=vereint(lv,Fs,cap);if(U){gf=U.gf;agfP=U.agfP}else gf=agfP=hullOf(lv)}const kind=levelKind(C.lvOf(lv)),abz=[];
 const RS=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2),nvg=r=>kind!=='UG'&&!S().nebenAbz&&NEBEN.test(r.name)&&!/techn|heiz|velo|kinderwagen|garage|einstell/i.test(r.name)&&r.nutz!=='Technik',
  isN=r=>r.az===false||(r.az!==true&&!nvg(r)&&(NICHT.test(r.name)||r.nutz==='Technik'||(kind==='UG'&&r.nutz==='Abstellen')));
 // Abzug nur, was innerhalb der anrechenbaren Fläche liegt und nicht zu einem angerechneten Raum gehört (Plankontrolle 911: Abzug Loggia
 // enthielt den Balkon ausserhalb der Fassade und einen Streifen Essbereich → Nachweis zu günstig)
 const ja=RS.filter(r=>!isN(r)),WP=[],WI=[];C.M.walls.filter(w=>w.lv===lv).forEach(w=>C.wallPieces(w,(i,p)=>{if(p&&p.length>2){WP.push(p);WI.push(w.id)}},{ganz:true}));for(const r of RS.filter(isN)){const H=ja.map(x=>x.poly).concat(abz.flatMap(a=>a.rings||[a.poly]));let k=null;
  if(PCL&&agfP&&agfP.length>2)try{k=robust(()=>{const M=mitWaenden(r.poly,WP,WI);if(!M)return null;
   // gemeinsame Wände: Wandband der angerechneten Räume in der Nähe bleibt angerechnet
   const bb=P=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}return[x0,y0,x1,y1]},B=bb(r.poly),zu=P=>{const b=bb(P);return b[0]<B[2]+1&&b[2]>B[0]-1&&b[1]<B[3]+1&&b[3]>B[1]-1};
   const GM=ja.filter(x=>zu(x.poly)).map(x=>mitWaenden(x.poly,WP,WI)).filter(Boolean).map(m=>m.R);
   const H2=ja.map(x=>x.poly).concat(abz.flatMap(a=>a.rings||[a.poly]));return innen1(r.poly,agfP,H2,M.G,GM)})}catch(e){k=null}
  if(!k)k=innen(r.poly,agfP,H.concat(WP));abz.push({name:r.name,poly:k.poly,rings:k.rings,A:k.A,id:r.id,voll:Math.abs(C.polyArea(r.poly))})}
 const L0=lvs(),li=L0.findIndex(l=>l.id===lv),below=li>0?L0[li-1].id:null;
 for(const s of C.M.stairs.filter(s=>s.lv===lv||s.lv===below)){const P=C.stairGeo(s).poly,c=C.centroid?C.centroid(P):P.reduce((a,q)=>add(a,mul(q,1/P.length)),[0,0]);if(abz.some(a=>C.inPoly(c,a.poly)))continue;const k=innen(P,agfP,[]);abz.push({name:s.lv===lv?'Treppe':'Treppenloch',poly:k.poly,rings:k.rings,A:k.A,id:s.id})}
 const GF=gf?Math.abs(area(gf)):0,AG=agfP?Math.abs(area(agfP)):0,ab=abz.reduce((s,a)=>s+a.A,0);
 return{lv,kind,gf,GF,agfP,AG,abz,ab,agf:Math.max(0,AG-ab),cap,ok:!!out,neben:RS.filter(r=>r.az!==true&&r.az!==false&&nvg(r)).map(r=>r.name)}}
// Geschossart: UG (OK FB darüber im Mittel ≤ 0.80 m über Terrain, BauV § 23), AT (Attika), DG (Dach), VG
function terMittel(){try{const G=GEL();if(!G||!G.footHull)return null;const H=G.footHull();if(!H.length)return null;const g=gel();const k=g.mass||'gew';if(!(g.tp&&g.tp[k]&&g.tp[k].length))return null;const z=H.map(q=>G.hAt(k,q)).filter(v=>v!=null);return z.length?z.reduce((a,b)=>a+b,0)/z.length-g.ref:null}catch(e){return null}}
function levelKind(l){if(!l)return'VG';if(/attika/i.test(l.id+' '+l.name))return'AT';if(/dach|^dg/i.test(l.id+' '+l.name))return'DG';const U=UGK.size?null:ugCalc();if(U&&U.lv===l.id)return U.ok?'UG':'VG';const t=terMittel();if(t!=null)return(l.z+l.h)-t<=.80?'UG':'VG';return l.z<-.01?'UG':'VG'}
const KN={UG:'Untergeschoss',VG:'Vollgeschoss',AT:'Attikageschoss',DG:'Dachgeschoss'};
const lvs=()=>C.M.levels.slice().sort((a,b)=>a.z-b.z);

/* ---------- Berechnungen ---------- */
function azCalc(){const s=S(),Z=zone(),pa=parzA(),ohne=s.azOhne||Z.x.azOhne||['UG','DG','AT'];
 const rows=lvs().map(l=>{const g=levelGeo(l.id);return{l,g,zaehlt:!ohne.includes(g.kind)}});const sum=rows.filter(r=>r.zaehlt).reduce((a,r)=>a+r.g.agf,0);
 const az=Z.z&&Z.z.az!=null?Z.z.az:null,bon=(s.boni.minergie?(+s.miProz||10)/100:0)+(s.boni.regen?.05:0),komm=(s.boni.regen?.05:0);
 const zul=pa&&az!=null?pa.A*az*(1+bon):null,azMin=Z.x.azMin&&Z.x.azMin[Z.p.zone],zmin=pa&&azMin?pa.A*azMin:null;
 const status=zul==null?'offen':sum<=zul+1e-6&&(zmin==null||sum>=zmin-1e-6)?'erfüllt':'nicht erfüllt';
 return{rows,sum,az,bon,komm,zul,azMin,zmin,pa,ohne,Z,status,rest:zul!=null?zul-sum:null,ist:pa?sum/pa.A:null}}
// Vollgeschoss unter der Attika inkl. Loggias, soweit im Hausvolumen; Balkone nicht (BauV § 25, Christian 13.12. und 24.12.2026)
function atCalc(){const L=lvs(),i=L.findIndex(l=>levelKind(l)==='AT');if(i<1)return null;const at=levelGeo(L[i].id),vg=levelGeo(L[i-1].id);
 const lo=loggiaVol(L[i-1].id,vg.gf),vgA=vg.GF+lo,max=vgA*.6;
 // Rückversetzung (§ 25 Abs. 1bis): je Kante des Geschosses darunter der kleinste Abstand der Attika; eine Längs- oder Breitseite mind. Attikahöhe
 let best=0,bk=-1;const P=vg.gf||[];for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length],u=sub(b,a),Lk=len(u);if(Lk<2)continue;const n=[-u[1]/Lk,u[0]/Lk];const ds=(at.gf||[]).map(q=>Math.abs(dot(sub(q,a),n)));const d=ds.length?Math.min(...ds):0;if(d>best){best=d;bk=k}}
 const h=L[i].h;return{at,vg,lo,vgA,lAt:L[i],lVg:L[i-1],max,ok:at.GF<=max+1e-6,rv:best,rvOk:best>=h-.005,h,kante:bk}}
// Volumen unter der Dachhaut über z0 (Raster 20 cm über die Geschossfläche aussen)
function dachVol(P,z0,RG){if(!P||P.length<3)return null;const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),st=.2;let V=0,zMax=z0;for(let x=Math.min(...xs)+st/2;x<Math.max(...xs);x+=st)for(let y=Math.min(...ys)+st/2;y<Math.max(...ys);y+=st){if(!C.inPoly([x,y],P))continue;const z=RG.zAt(x,y);if(z!=null&&z>z0){V+=(z-z0)*st*st;if(z>zMax)zMax=z}}return{V,zMax}}
function kubCalc(){const s=S(),L=lvs(),RG=C.roofGeo(),out=[];L.forEach((l,i)=>{const g=levelGeo(l.id);let z0=l.z,z1=l.z+l.h,notiz='OK FB bis OK FB';
  if(i===0){z0=l.z-bpT();notiz='UK Bodenplatte bis OK FB'}if(i===L.length-1){if(RG&&RG.typ==='flach'&&RG.zTop!=null){z1=RG.zTop;notiz=(i===0?'UK Bodenplatte':'OK FB')+' bis OK Dach'}else{z1=l.z+l.h;notiz=(i===0?'UK Bodenplatte':'OK FB')+' bis OK Decke'}}
  // Teil, über dem kein Geschoss steht (z. B. UG ausserhalb des EG, Vorbild 496 «UG Terrain» / «UG unter EG»): nur bis OK Terrasse/Dach dieses Teils (C.huelle.terr), sonst wie bisher bis OK FB darüber
  const up=i<L.length-1&&PCL&&g.gf?levelGeo(L[i+1].id).gf:null;let fr=null;
  if(up&&up.length>2){try{const cov=robust(()=>innen1(g.gf,up,[])),rest=robust(()=>innen1(g.gf,g.gf,[up]));if(rest.A>.5&&cov.A>.5&&Math.abs(cov.A+rest.A-g.GF)<.05*g.GF+.1)fr={cov,rest}}catch(e){}}
  let zF=null;if(fr){try{const T=(C.huelle&&C.huelle.terr?C.huelle.terr(L[i+1].id):[]).filter(t=>t.lo&&t.lo.id===l.id&&isFinite(t.ok));if(T.length)zF=Math.max(...T.map(t=>t.ok))}catch(e){}if(zF==null&&levelKind(l)==='UG')zF=z1-(+C.FA||.12)/* UG ausserhalb: darüber Erde/Garten, nicht Gebäude (SIA 416) → bis OK Decke */;if(zF==null||Math.abs(zF-z1)<.005)fr=null}
  if(fr){const nx=L[i+1].name;out.push({l,g:{gf:fr.cov.poly,GF:fr.cov.A},teil:'unter '+nx,h:z1-z0,z0,z1,V:fr.cov.A*(z1-z0),notiz:notiz});
   out.push({l,g:{gf:fr.rest.poly,GF:fr.rest.A,rings:fr.rest.rings},teil:'nicht überbaut',frei:true,h:zF-z0,z0,z1:zF,V:fr.rest.A*(zF-z0),notiz:(i===0?'UK Bodenplatte':'OK FB')+' bis OK Terrasse/Dach darüber'})}
  else out.push({l,g,h:z1-z0,z0,z1,V:g.GF*(z1-z0),notiz})});
 if(RG&&RG.typ!=='flach'&&RG.zAt){const top=L[L.length-1],g=levelGeo(top.id),z0=top.z+top.h,d=dachVol(g.gf,z0,RG);if(d&&d.V>.01)out.push({l:{id:'DACH',name:'Dachgeschoss'},g,h:d.V/g.GF,z0,z1:d.zMax,V:d.V,dach:true,notiz:'OK Decke bis Dachhaut, ganze Schräge (SIA 416), h = mittlere Höhe'})}
 return{rows:out,V:out.reduce((a,r)=>a+r.V,0)}}
// Hangneigung: Linien in Fallrichtung über die Parzelle, Terrain vereinfacht von Grenze zu Grenze (Vorlage 822 BP 008)
// Flächen nach SIA 416 je Geschoss (standen vorher rechts in der Spalte): GF aus der kubischen Berechnung, Räume im Gebäude (nicht Balkon, Loggia, Terrasse), KF = GF − NGF
function sia416(K){const by=new Map();for(const r of K.rows){if(r.dach)continue;by.set(r.l,(by.get(r.l)||0)+r.g.GF)}
 return [...by].map(([l,GF])=>{const z={l,GF,HNF:0,NNF:0,VF:0,FF:0},g=levelGeo(l.id).gf||[];for(const r of C.M.rooms){if(r.lv!==l.id||/balkon|loggia|terrasse|sitzplatz/i.test(r.name||''))continue;const n=r.poly.length,c=r.poly.reduce((s,q)=>[s[0]+q[0]/n,s[1]+q[1]/n],[0,0]);if(g.length>2&&!C.inPoly(c,g))continue;const u=C.NUTZ[r.nutz];if(z[u]!=null)z[u]+=Math.abs(area(r.poly))}
  z.NGF=z.HNF+z.NNF+z.VF+z.FF;z.KF=z.NGF?z.GF-z.NGF:null;return z})}
function hangKind(){const g=gel();if(g.mass&&g.tp&&g.tp[g.mass]&&g.tp[g.mass].length>2)return g.mass;for(const k of ['urs','gew','neu'])if(g.tp&&g.tp[k]&&g.tp[k].length>2)return k;return null}
function fallDir(k){const P=gel().tp[k];let n=P.length,sx=0,sy=0,sz=0;P.forEach(q=>{sx+=q[0];sy+=q[1];sz+=q[2]});const mx=sx/n,my=sy/n,mz=sz/n;let a11=0,a12=0,a22=0,b1=0,b2=0;
 P.forEach(q=>{const x=q[0]-mx,y=q[1]-my,z=q[2]-mz;a11+=x*x;a12+=x*y;a22+=y*y;b1+=x*z;b2+=y*z});const D=a11*a22-a12*a12;if(Math.abs(D)<1e-9)return[0,-1];
 const gx=(b1*a22-b2*a12)/D,gy=(a11*b2-a12*b1)/D,l=Math.hypot(gx,gy);return l<1e-6?[0,-1]:[-gx/l,-gy/l]}
function clipLine(P,o,u){const ts=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],e=sub(b,a),D=u[0]*e[1]-u[1]*e[0];if(Math.abs(D)<1e-12)continue;const w=sub(a,o),t=(w[0]*e[1]-w[1]*e[0])/D,s=(w[0]*u[1]-w[1]*u[0])/D;if(s>=-1e-9&&s<=1+1e-9)ts.push(t)}
 ts.sort((a,b)=>a-b);let best=null;for(let i=0;i+1<ts.length;i+=2){if(!best||ts[i+1]-ts[i]>best[1]-best[0])best=[ts[i],ts[i+1]]}return best?[add(o,mul(u,best[0])),add(o,mul(u,best[1]))]:null}
function hangLines(){const s=S(),g=gel(),P=g.parz||[],k=hangKind();if(s.hangL&&s.hangL.length)return s.hangL;if(P.length<3||!k)return[];const u=fallDir(k),n=[-u[1],u[0]],c=P.reduce((a,q)=>add(a,mul(q,1/P.length)),[0,0]);
 const ps=P.map(q=>dot(sub(q,c),n)),p0=Math.min(...ps),p1=Math.max(...ps),N=Math.max(1,Math.min(8,+s.hangN||4)),out=[];
 for(let i=0;i<N;i++){const t=p0+(p1-p0)*(i+.5)/N,seg=clipLine(P,add(c,mul(n,t)),u);if(seg&&len(sub(seg[1],seg[0]))>2)out.push(seg)}return out}
// Massgebend meist (Christian 13.12.2026): Neigung zwischen höchstem und tiefstem Terrainpunkt im Bereich des Gebäudes, Höhe = Mittel der beiden
function hangGeb(k){const G=GEL();if(!G||!k)return null;const F=G.footHull?G.footHull():[];if(F.length<3)return null;const pts=[];
 for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length],L=len(sub(b,a)),n=Math.max(1,Math.ceil(L/.5));for(let j=0;j<n;j++)pts.push(add(a,mul(sub(b,a),j/n)))}
 const xs=F.map(q=>q[0]),ys=F.map(q=>q[1]);for(let x=Math.min(...xs)+.5;x<Math.max(...xs);x+=1)for(let y=Math.min(...ys)+.5;y<Math.max(...ys);y+=1)if(C.inPoly([x,y],F))pts.push([x,y]);
 const hs=pts.map(p=>({p,h:G.hAt(k,p)})).filter(q=>q.h!=null);if(hs.length<2)return null;const hx=Math.max(...hs.map(q=>q.h)),hn=Math.min(...hs.map(q=>q.h));
 const lo0=hs.find(q=>q.h<=hn+.01),hi=hs.filter(q=>q.h>=hx-.01).reduce((a,q)=>len(sub(q.p,lo0.p))<len(sub(a.p,lo0.p))?q:a),lo=hs.filter(q=>q.h<=hn+.01).reduce((a,q)=>len(sub(q.p,hi.p))<len(sub(a.p,hi.p))?q:a);
 const d=len(sub(hi.p,lo.p));return{hi,lo,dh:hi.h-lo.h,d,p:d>.01?(hi.h-lo.h)/d*100:0,hm:(hi.h+lo.h)/2}}
function hangCalc(){const k=hangKind(),Z=zone(),G=GEL();if(!k||!G)return{k,lines:[],mittel:null};const lines=hangLines().map((sg,i)=>{const h0=G.hAt(k,sg[0]),h1=G.hAt(k,sg[1]),L=len(sub(sg[1],sg[0]));return{i,a:sg[0],b:sg[1],h0,h1,L,p:h0!=null&&h1!=null&&L>0?Math.abs(h1-h0)/L*100:null}}).filter(x=>x.p!=null);
 const lin=lines.length?lines.reduce((a,x)=>a+x.p,0)/lines.length:null,geb=hangGeb(k),meth=S().hangM==='linien'||!geb?'linien':'geb',mittel=meth==='geb'?geb.p:lin;let red=0;const R=Z.x.hang;if(R&&mittel!=null)for(const [a,b,r] of R)if(mittel>=a&&mittel<=b)red=r;if(R&&mittel!=null&&mittel>R[R.length-1][0])red=R[R.length-1][2];
 return{k,lines,mittel,lin,geb,meth,hang:mittel!=null&&mittel>10,red,R,Z}}
// Baugespann: Profilpunkte an den Ecken (oberstes Geschoss «Dach», Terrassen der Geschosse darunter «Belag»), im Uhrzeigersinn ab Norden
function bgCalc(){const L=lvs().filter(l=>levelKind(l)!=='UG'),RG=C.roofGeo(),pts=[],G=GEL(),g=gel();if(!L.length)return{pts};
 const geo=L.map(l=>levelGeo(l.id)),top=L[L.length-1];
 const zDach=q=>RG?(RG.typ==='flach'&&RG.zTop!=null?RG.zTop:RG.zAt(q[0],q[1])):top.z+top.h;
 // Stangen näher als 40 cm sind eine (Plankontrolle 911: Punkt 04 stand 23 cm neben der Fassade): die höhere zählt, Lage aussen
 const g0=(geo[0].gf||[]).reduce((a,q,_,A)=>add(a,mul(q,1/A.length)),[0,0]);
 const addP=(p,z,art,lu)=>{const f=pts.find(x=>len(sub(x.p,p))<.40);if(f){if(len(sub(p,g0))>len(sub(f.p,g0))+1e-6)f.p=p;if(z>f.z){f.z=z;f.art=art;f.lu=lu}return}pts.push({p,z,art,lu})};
 (geo[geo.length-1].gf||[]).forEach(q=>addP(q,zDach(q),'Dach'));
 if(RG&&RG.typ==='sattel'&&RG.e){const X=RG.X!==false,e=RG.e;const cm=RG.cm!=null?RG.cm:(X?(e[1]+e[3])/2:(e[0]+e[2])/2);[X?[e[0],cm]:[cm,e[1]],X?[e[2],cm]:[cm,e[3]]].forEach(q=>addP(q,RG.zTop,'First'))}
 // Plankontrolle 911 (24.12.2026): Profile auf OK Brüstung statt OK Terrasse, Balkonecken mit Profil, keine Stange knapp neben der Fassade
 const ter=id=>{try{return(C.huelle&&C.huelle.terr?C.huelle.terr(id):[])[0]||null}catch(e){return null}},randD=(q,P)=>{let m=1e9;for(let j=0;j<P.length;j++){const a=P[j],b=P[(j+1)%P.length],u=sub(b,a),L2=dot(u,u),t=L2?Math.max(0,Math.min(1,dot(sub(q,a),u)/L2)):0;m=Math.min(m,len(sub(q,add(a,mul(u,t)))))}return m};
 for(let i=geo.length-2;i>=0;i--){const up=geo[i+1].gf,T=ter(L[i+1].id),bru=T&&T.s&&T.s.rand==='bruestung'&&T.zp!=null;
  (geo[i].gf||[]).forEach(q=>{if(up&&C.inPoly(q,up))return;if(up&&randD(q,up)<.10)return;addP(q,bru?T.zp:L[i+1].z,bru?'Brüstung':'Belag',L[i])})}
 // Balkon: Teil einer Loggia/eines Balkons ausserhalb des Hausvolumens; Profil an den äusseren Ecken auf OK Brüstung
 L.forEach((l,i)=>{if((l.z||0)<1||!PCL)return;const gf=geo[i].gf;if(!gf)return;const T=ter(l.id),zB=T&&T.zp!=null?T.zp:l.z+1;
  for(const r of C.M.rooms.filter(r=>r.lv===l.id&&/loggia|balkon/i.test(r.name||'')&&r.poly&&r.poly.length>2)){let D=[];try{D=robust(()=>PCL.difference([ringPC(r.poly)],[ringPC(gf)]))}catch(e){}
   for(const pg of D){const R=pg[0].slice(0,-1);if(Math.abs(area(R))<.5)continue;clean(R).forEach(q=>{if(randD(q,gf)<.10)return;addP(q,zB,'Brüstung',l)})}}});
 for(let ch=true;ch;){ch=false;for(let i=0;i<pts.length&&!ch;i++)for(let j=i+1;j<pts.length;j++){const A=pts[i],B=pts[j];if(len(sub(A.p,B.p))<.40){if(len(sub(B.p,g0))>len(sub(A.p,g0)))A.p=B.p;if(B.z>A.z){A.z=B.z;A.art=B.art;A.lu=B.lu}pts.splice(j,1);ch=true;break}}}
 const c=pts.reduce((a,x)=>add(a,mul(x.p,1/(pts.length||1))),[0,0]),ang=p=>{const a=Math.atan2(p[0]-c[0],p[1]-c[1]);return a<0?a+2*Math.PI:a};pts.sort((a,b)=>ang(a.p)-ang(b.p));
 const k=g.mass&&g.tp&&g.tp[g.mass]&&g.tp[g.mass].length?g.mass:hangKind(),rot=g.rot||0,o=g.o;
 pts.forEach((x,i)=>{x.nr=String(i+1).padStart(2,'0');const t=k&&G?G.hAt(k,x.p):null;x.ter=t!=null?t-g.ref:null;x.hT=x.ter!=null?x.z-x.ter:null;x.abs=x.z+(g.ref||0);
  if(o){const a=rot*Math.PI/180;x.E=o[0]+x.p[0]*Math.cos(a)-x.p[1]*Math.sin(a);x.N=o[1]+x.p[0]*Math.sin(a)+x.p[1]*Math.cos(a)}});
 // Eckpunkte UG (bzw. unterstes Geschoss) für den Geometer/Baugespann in Schweizer Koordinaten (Christian 13.12.2026)
 const all=lvs(),u=all[0],ug=u?levelGeo(u.id):null,ecken=[];if(ug&&ug.gf)ug.gf.forEach((q,i)=>{const e={nr:'U'+(i+1),art:levelKind(u)==='UG'?'UG':'Ecke '+u.name,p:q,z:u.z-bpT()};e.abs=e.z+(g.ref||0);if(o){const a=rot*Math.PI/180;e.E=o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a);e.N=o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)}ecken.push(e)});
 // mod:blatt7 – «Belag»/«Dach» heisst, worauf die Stange steht (Christian 21.12.2026: «In Villmergen ist alles eine Wiese»): x.unter
 //   Wiese/Belag/Dach (C.bgUnter, mod/blatt7.js), x.zeigt = welche Höhe sie zeigt, x.lang = Stangenlänge ab Untergrund
 const terr=lv=>(C.M.terrasse||[]).some(t=>t.lv===lv);
 pts.forEach(x=>{x.zeigt=x.art==='First'?'First':x.art==='Brüstung'?'OK Brüstung':x.art==='Dach'?(RG&&RG.typ!=='flach'?'Traufe':'OK Dach'):'OK '+(x.lu&&(terr(x.lu.id)||terr((L[L.indexOf(x.lu)+1]||{}).id))?'Terrasse':'Flachdach')+'';
  if(C.bgUnter)C.bgUnter(x,{S,levelGeo,levelKind});else x.unter='Wiese';x.fussZ=x.unter==='Dach'&&x.dachZ!=null?x.dachZ:x.ter;x.lang=x.fussZ!=null?x.z-x.fussZ:null});
 const hs=pts.map(x=>x.lang).filter(h=>h!=null),menge={n:pts.length,lfm:hs.reduce((a,h)=>a+h,0),max:hs.length?Math.max(...hs):null};
 return{pts,k,ecken,menge}}

/* ---------- Darstellung ---------- */
const FARB_AZ=['#f3d4f1','#d8d8f6','#f7d9c8','#d6efd2','#f6f1c4','#d1eef0'];
const FARB_KUB={UG:'#f5b400',0:'#9b59d0',1:'#e07ad8',2:'#a9b4f0',3:'#5fd6b8',4:'#8fd14f',5:'#f0a35e'};
const VIOL='#6a1fd1',GRUEN='#1d9a2c',ROT='#d0021b';
let NWR=null;// laufende Nachweis-Darstellung {art,lv}
const PLs=ps=>ps.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
const fs=mm=>Math.max(8,C.T(mm));
const txt=(p,s,h,o='')=>`<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" font-size="${fs(h)}" font-family="${C.FONT}" ${o}>${esc(s)}</text>`;
function kubCol(l){const k=levelKind(l);if(k==='UG')return FARB_KUB.UG;const vg=lvs().filter(x=>levelKind(x)!=='UG'),i=vg.indexOf(l);return FARB_KUB[Math.min(5,Math.max(0,i))]}
function azCol(l){const vg=lvs().filter(x=>levelKind(x)!=='UG'),i=Math.max(0,vg.indexOf(l));return FARB_AZ[i%FARB_AZ.length]}
// Fläche über allem (Christian 14.12.2026: violette Fläche über Wände und Raumstempel, keine weissen Aussparungen)
function nwOver(lv){const l=C.lvOf(lv),g=levelGeo(lv),sw=C.lw(.5);let o='';
 if(NWR.art==='hwp')return hwOver(lv,g);if(NWR.art==='ug')return ugOver(lv);
 if(NWR.art==='az'){const A=azCalc(),r=A.rows.find(x=>x.l.id===lv),col=r&&r.zaehlt?azCol(l):'#cfcfcf';
  if(g.agfP)o+=`<g data-nw="az-fl"><polygon points="${PLs(g.agfP)}" fill="${col}" fill-opacity=".55" stroke="none"/></g>`;
  if(g.agfP)o+=`<polygon points="${PLs(g.agfP)}" fill="none" stroke="${VIOL}" stroke-width="${sw}"/>`;
  g.abz.filter(a=>a.A>.05).forEach(a=>{const c=labelAt(a.poly);o+=a.rings?`<path d="${a.rings.map(R=>'M'+PLs(R).replace(/ /g,'L')+'Z').join('')}" fill-rule="evenodd" fill="#fff" fill-opacity=".8" stroke="${VIOL}" stroke-width="${C.lw(.35)}" stroke-dasharray="${C.T(1.5)} ${C.T(.8)}"/>`:`<polygon points="${PLs(a.poly)}" fill="#fff" fill-opacity=".8" stroke="${VIOL}" stroke-width="${C.lw(.35)}" stroke-dasharray="${C.T(1.5)} ${C.T(.8)}"/>`;{const t='nicht angerechnet',xs=PLs(a.poly).split(' ').map(q=>+q.split(',')[0]);if(c&&a.A>2&&Math.max(...xs)-Math.min(...xs)>t.length*fs(1.5)*.55)o+=txt([c[0],c[1]+fs(3.5)],t,1.5,'text-anchor="middle" fill="#555" font-style="italic"')}});/* mod:blatt7 kurz, nur wenn Platz (Raumname bleibt lesbar) */
  g.cap.forEach(c=>{o+=txt(C.W2S(c.p),'35',1.8,`fill="${GRUEN}" text-anchor="middle" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="2" data-nw35="1"`)});
  const c=labelAt(g.agfP||g.gf);if(c)o+=cap(c,r&&r.zaehlt?'aGF '+m2(g.agf)+' (Aussenwände bis 35 cm)':'zählt nicht zur Ausnützung');
  return`<g data-nw="az">${o}</g>`}
 if(NWR.art==='ga'||NWR.art==='kub'){const col=NWR.art==='ga'?'#7a1046':kubCol(l);if(!g.gf)return'';o+=`<g data-nw="${NWR.art}-fl"><polygon points="${PLs(g.gf)}" fill="${col}" fill-opacity="${NWR.art==='ga'?.55:.5}" stroke="${VIOL}" stroke-width="${sw}"/></g>`;
  if(NWR.art==='kub'){const fr=kubCalc().rows.find(r=>r.frei&&r.l.id===l.id);if(fr){(fr.g.rings||[fr.g.gf]).forEach(R=>{o+=`<polygon points="${PLs(R)}" fill="#fff" fill-opacity=".55" stroke="${VIOL}" stroke-width="${sw}" stroke-dasharray="${C.T(2)} ${C.T(1)}" data-nwkubfrei="1"/>`});const cf=labelAt(fr.g.gf);if(cf)o+=txt([cf[0],cf[1]+C.T(5)],'nicht überbaut '+m2(fr.g.GF)+' · h '+f2(fr.h),2,'text-anchor="middle" fill="'+VIOL+'"')}}
  const c=labelAt(g.gf);if(c)o+=cap(c,(NWR.art==='ga'?'Geschossfläche ':'Fläche ')+l.name+' '+m2(g.GF));return`<g data-nw="${NWR.art}">${o}</g>`}
 return''}
C.HOOKS.planPost=C.HOOKS.planPost||[];C.HOOKS.planPost.push(lv=>{if(!NWR||!['az','ga','kub','hwp','ug'].includes(NWR.art))return;try{const o=nwOver(NWR.lv);if(o)C.svg.insertAdjacentHTML('beforeend',o)}catch(e){console.warn(e)}});
// mod:blatt7 – Flächenangabe als Legende unter der Zeichnung statt über den Raumstempeln (mod/blatt7.js schiebt sie unter den Inhalt)
function cap(c,t){return`<g data-nwcap="1">${txt([c[0],0],t,2.6,'text-anchor="middle" font-weight="700" fill="'+VIOL+'"')}</g>`}
function labelAt(P){if(!P||P.length<3)return null;const x=P.map(q=>q[0]),y=P.map(q=>q[1]);let c=[(Math.min(...x)+Math.max(...x))/2,(Math.min(...y)+Math.max(...y))/2];if(!C.inPoly(c,P))c=P.reduce((a,q)=>add(a,mul(q,1/P.length)),[0,0]);return C.W2S(c)}
// Schnitt/Fassade: Volumen je Geschoss (kubisch) oder Profilstangen (Baugespann)
C.HOOKS.elevDraw.push(D=>{if(!NWR||!D||!D.E)return'';const E=D.E,U=q=>dot(sub(q,E.O),E.u),Dp=q=>dot(sub(q,E.O),E.v);let o='';
 if(NWR.art==='kubs'){const K=kubCalc();K.rows.forEach(r=>{if(!r.g.gf)return;let us;if(E.cut){us=[];const P=r.g.gf;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U(add(a,mul(sub(b,a),t))))}}}else us=r.g.gf.map(U);if(us.length<2)return;
  const u0=Math.min(...us),u1=Math.max(...us),A=C.W2S([u0,r.z1]),B=C.W2S([u1,r.z0]),col=r.l.id==='DACH'?'#8fd14f':kubCol(r.l);
  if(r.dach){const RG=C.roofGeo(),n=60,pr=[];for(let k=0;k<=n;k++){const u=u0+(u1-u0)*k/n,q=add(E.O,mul(E.u,u)),z=RG.zAt(q[0],q[1]);pr.push([u,Math.max(r.z0,z!=null?z:r.z0)])}
   const pts=[[u0,r.z0],...pr,[u1,r.z0]].map(q=>C.W2S(q)),c=C.W2S([(u0+u1)/2,r.z0+(Math.max(...pr.map(q=>q[1]))-r.z0)/3]);o+=`<polygon points="${pts.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="${col}" fill-opacity=".55" stroke="${VIOL}" stroke-width="${C.lw(.35)}" data-nwdach="1"/>`+txt(c,'Fläche '+r.l.name+' · '+m3(r.V),2.2,'text-anchor="middle"');return}
  o+=`<rect x="${A[0].toFixed(1)}" y="${A[1].toFixed(1)}" width="${(B[0]-A[0]).toFixed(1)}" height="${(B[1]-A[1]).toFixed(1)}" fill="${col}" fill-opacity=".55" stroke="${VIOL}" stroke-width="${C.lw(.35)}"/>`+txt([(A[0]+B[0])/2,(A[1]+B[1])/2],'Fläche '+r.l.name+' · h '+f2(r.h),2.2,'text-anchor="middle"')});return`<g data-nw="kubs">${o}</g>`}
 if(NWR.art==='bga'){const B=bgCalc(),grp=[];B.pts.forEach(x=>{const u=U(x.p);let g=grp.find(q=>Math.abs(q.u-u)<.05);if(!g){g={u,xs:[]};grp.push(g)}g.xs.push(x)});
  grp.forEach(gr=>{const x=gr.xs.reduce((a,q)=>q.z>a.z?q:a),u=gr.u,z0=x.fussZ!=null?x.fussZ:Math.min(0,x.z)/* mod:blatt7 Fuss auf dem Untergrund */,A=C.W2S([u,z0]),T=C.W2S([u,x.z]);
  // eine Stange je Lage in der Fassade, Nummern der verdeckten dahinter mit «/»; tiefere Punkte als Marke an derselben Stange
  const lab=gr.xs.filter(q=>Math.abs(q.z-x.z)<.01).map(q=>q.nr).join('/')+' '+x.unter/* mod:blatt7 Nummer und worauf die Stange steht */
  o+=`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${T[0].toFixed(1)}" y2="${T[1].toFixed(1)}" stroke="${GRUEN}" stroke-width="${C.lw(.5)}" data-nwstange="${x.nr}"/>`+
   `<text transform="translate(${(T[0]-fs(.8)).toFixed(1)} ${(T[1]+fs(1)).toFixed(1)}) rotate(-90)" text-anchor="end" font-size="${fs(1.7)}" font-family="${C.FONT}" fill="${GRUEN}" paint-order="stroke" stroke="#fff" stroke-width="2.5" data-nwlab="1">${esc(lab)}</text>`;
  gr.xs.filter(q=>q.z<x.z-.01).forEach(q=>{const M=C.W2S([u,q.z]);o+=`<line x1="${(M[0]-fs(1)).toFixed(1)}" y1="${M[1].toFixed(1)}" x2="${(M[0]+fs(1)).toFixed(1)}" y2="${M[1].toFixed(1)}" stroke="${GRUEN}" stroke-width="${C.lw(.35)}"/>`+txt([M[0]+fs(1.3),M[1]-fs(.4)],q.nr,1.5,`fill="${GRUEN}" paint-order="stroke" stroke="#fff" stroke-width="2.5"`)});
  if(x.lang!=null)o+=`<text transform="translate(${(A[0]+fs(1.4)).toFixed(1)} ${((A[1]+T[1])/2).toFixed(1)}) rotate(-90)" text-anchor="middle" font-size="${fs(1.8)}" font-family="${C.FONT}" fill="${GRUEN}" paint-order="stroke" stroke="#fff" stroke-width="2.5">${f2(x.lang)}</text>`});
  const top=B.pts.reduce((a,x)=>x.z>a.z?x:a,{z:-1e9});if(top.p){const T=C.W2S([U(top.p),top.z]);o+=txt([T[0]+fs(1.5),T[1]-fs(1)],f2(top.abs)+' m ü. M.'+(gel().refProv?' prov.':''),2.2,`fill="${GRUEN}" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3"`)}return`<g data-nw="bga">${o}</g>`}
 return''});

// AZ Situation: Parzelle, Zukauf grün schraffiert und beschriftet, Gebäude
function azSit(){const g=gel(),G=GEL(),z=S().zuk,P=g.parz||[],pa=parzA();let o='',o_='';const hid='nwzh';
 o+=`<defs><pattern id="${hid}" patternUnits="userSpaceOnUse" width="${C.T(2)}" height="${C.T(2)}" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="${C.T(2)}" stroke="#2e8b3e" stroke-width="${C.lw(.18)}"/></pattern></defs>`;
 if(P.length>2)o+=`<polygon points="${PLs(P)}" fill="#fff" stroke="#111" stroke-width="${C.lw(.5)}"/>`;
 const F=G&&G.footHull?G.footHull():[];if(F.length>2)o+=`<polygon points="${PLs(F)}" fill="#e8e8e8" stroke="#111" stroke-width="${C.lw(.35)}"/>`;
 if(P.length>2){let c=P.reduce((a,q)=>add(a,mul(q,1/P.length)),[0,0]);if(F.length>2&&C.inPoly(c,F)){const yb=Math.min(...F.map(q=>q[1]))-2.5,c2=[c[0],yb];if(C.inPoly(c2,P))c=c2}/* mod:blatt7 Beschriftung nicht auf dem Gebäude */o+=txt(C.W2S(c),(g.nr?'Parz. '+g.nr+' · ':'')+m2(pa&&pa.voll?pa.voll:pa?pa.base||Math.abs(area(P)):Math.abs(area(P))),3,'font-weight="700" text-anchor="middle"')}
 {const Z=zonen();if(Z&&Z.length>1)Z.filter(o=>!o.bau).forEach((o,i)=>{o.P.forEach(R=>{o_+=`<polygon data-nwnbz="1" points="${PLs(R)}" fill="#f3e7a1" fill-opacity=".8" stroke="#8a7a2a" stroke-width="${C.lw(.18)}" stroke-dasharray="${C.T(1)} ${C.T(.6)}"/>`});const R=o.P.slice().sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0],c=labelAt(R);if(c)o_+=txt([c[0],c[1]],o.n+' '+m2(o.A)+' nicht anrechenbar',1.8,'text-anchor="middle" fill="#6b5d12" paint-order="stroke" stroke="#fff" stroke-width="2"')});o+=o_;o_=''}
 const zp=ZD?ZD:z.p;if(zp&&zp.length){const A=zukA();o+=`<polygon points="${PLs(zp)}" fill="#bfe6c3" fill-opacity=".6" stroke="#2e8b3e" stroke-width="${C.lw(.5)}" data-nwzuk="1"/><polygon points="${PLs(zp)}" fill="url(#${hid})" stroke="none"/>`;
  if(zp.length>2){const c=zp.reduce((a,q)=>add(a,mul(q,1/zp.length)),[0,0]);o+=txt(C.W2S(c),(z.txt||'Zukauf')+' '+m2(A),2.6,'text-anchor="middle" fill="#1d5e28" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3"')}}
 else if(zukA())o+=txt([40,40],(z.txt||'Zukauf')+' '+m2(zukA())+' (Fläche nicht gezeichnet: rechts «Zukauffläche zeichnen»)',2.4,'fill="#1d5e28"');
 if(ZD)o+=`<text x="20" y="${C.svg.clientHeight-20}" font-size="13" font-family="${C.FONT}" fill="#0a84ff">Ecken der Zukauffläche anklicken, Doppelklick oder Enter beendet, Esc bricht ab</text>`;
 return o}
let ZD=null;// Zeichnen der Zukauffläche
function zdEnd(ok){if(!ZD)return;const p=ZD;ZD=null;if(ok&&p.length>2){S().zuk.p=p;C.commit()}C.renderPlan();C.renderProps()}
C.svg.addEventListener('mousedown',e=>{if(!ZD||C.viewMode!=='nw'||e.button!==0)return;e.stopPropagation();e.preventDefault();if(e.detail>1){zdEnd(true);return}ZD.push(zdSnap(C.evW(e)));C.renderPlan()},true);
// Fang: Ecken und Kanten der Parzelle (8 px), sonst auf 1 cm
function zdSnap(w){const P=gel().parz||[],tol=8/C.pv.s;let best=null,bd=tol;for(const q of P){const d=len(sub(q,w));if(d<bd){bd=d;best=q}}if(best)return[...best];bd=tol;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],e=sub(b,a),L2=dot(e,e);if(!L2)continue;const t=Math.max(0,Math.min(1,dot(sub(w,a),e)/L2)),q=add(a,mul(e,t)),d=len(sub(q,w));if(d<bd){bd=d;best=q}}
 return best||w.map(v=>Math.round(v*100)/100)}
document.addEventListener('keydown',e=>{if(!ZD)return;if(e.key==='Enter'){e.preventDefault();zdEnd(true)}else if(e.key==='Escape'){e.preventDefault();zdEnd(false)}},true);
// Eigene Zeichnungen (Hangneigung): Situation mit Linien, Profile je Linie
function hangSit(){const H=hangCalc(),g=gel(),G=GEL();let o='';const P=g.parz||[];
 if(P.length>2)o+=`<polygon points="${PLs(P)}" fill="none" stroke="#111" stroke-width="${C.lw(.5)}"/>`;
 (g.nb||[]).forEach(n=>{const q=n.poly||n;if(Array.isArray(q)&&q.length>2&&Array.isArray(q[0]))o+=`<polygon points="${PLs(q)}" fill="none" stroke="#777" stroke-width="${C.lw(.18)}"/>`});
 const F=G&&G.footHull?G.footHull():[];if(F.length>2)o+=`<polygon points="${PLs(F)}" fill="#e8e8e8" stroke="#111" stroke-width="${C.lw(.35)}"/>`;
 if(g.nr&&P.length>2){const c=P.reduce((a,q)=>add(a,mul(q,1/P.length)),[0,0]);o+=txt(C.W2S(c),g.nr,4,'font-weight="700" text-anchor="middle"')}
 H.lines.forEach(x=>{const A=C.W2S(x.a),B=C.W2S(x.b),ang=Math.atan2(B[1]-A[1],B[0]-A[0])*180/Math.PI,a2=Math.abs(ang)>90?ang+180:ang,m=[(A[0]+B[0])/2,(A[1]+B[1])/2];
  o+=`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${GRUEN}" stroke-width="${C.lw(.35)}" data-nwhang="${x.i+1}"/>`+
  `<text transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) rotate(${a2.toFixed(1)})" y="${-fs(1)}" text-anchor="middle" font-size="${fs(2.2)}" font-family="${C.FONT}" fill="${GRUEN}">Hangneigung ${x.i+1} · ${pct(x.p)}</text>`});
 if(H.geb){const A=C.W2S(H.geb.hi.p),B=C.W2S(H.geb.lo.p),r=Math.max(3,C.T(1));o+=`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#c0392b" stroke-width="${C.lw(.5)}" stroke-dasharray="${C.T(2)} ${C.T(1)}" data-nwgeb="1"/>`;
  for(const [q,l] of [[A,'höchster Punkt '+f2(H.geb.hi.h)],[B,'tiefster Punkt '+f2(H.geb.lo.h)]])o+=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r}" fill="#c0392b"/>`+txt([q[0]+r*1.5,q[1]-r],l,2.2,'fill="#c0392b"');
  o+=txt([(A[0]+B[0])/2,(A[1]+B[1])/2+fs(4)],'Gebäude: '+pct(H.geb.p)+' · Mittel '+f2(H.geb.hm)+' m ü. M.'+(H.meth==='geb'?' (massgebend)':''),2.4,'text-anchor="middle" fill="#c0392b" font-weight="700"')}
 if(!H.k)o+=`<text x="${C.svg.clientWidth/2}" y="${C.svg.clientHeight/2}" text-anchor="middle" font-size="14" font-family="${C.FONT}" fill="#555">Kein Terrain: in der Situation Höhenpunkte oder das DTM laden.</text>`;
 else if(!P.length)o+=`<text x="${C.svg.clientWidth/2}" y="${C.svg.clientHeight/2}" text-anchor="middle" font-size="14" font-family="${C.FONT}" fill="#555">Keine Parzelle: in der Situation die Parzelle einfügen.</text>`;
 return o}
// Profil: x = Länge ab Grenze, y = Höhe relativ ±0.00 (Welt-Koordinaten der Ansicht)
function hangProf(i){const H=hangCalc(),x=H.lines[i],g=gel(),G=GEL();if(!x)return`<text x="40" y="60" font-size="14" font-family="${C.FONT}" fill="#555">Linie ${i+1} fehlt.</text>`;
 const pr=[],n=120;for(let k=0;k<=n;k++){const p=add(x.a,mul(sub(x.b,x.a),k/n)),h=G.hAt(H.k,p);if(h!=null)pr.push([x.L*k/n,h-g.ref])}
 const z0=x.h0-g.ref,z1=x.h1-g.ref,A=C.W2S([0,z0]),B=C.W2S([x.L,z1]);let o=`<polyline points="${PLs(pr)}" fill="none" stroke="#2a6f6f" stroke-width="${C.lw(.25)}" stroke-dasharray="${C.T(2)} ${C.T(1)}"/>`+
  `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#1e7bf0" stroke-width="${C.lw(1.4)}" data-nwprof="${i+1}"/>`;
 for(const P0 of [A,B])o+=`<line x1="${P0[0]}" y1="${P0[1]-C.T(6)}" x2="${P0[0]}" y2="${P0[1]+C.T(3)}" stroke="#111" stroke-width="${C.lw(.18)}"/><text transform="translate(${(P0[0]-C.T(1)).toFixed(1)} ${(P0[1]-C.T(7)).toFixed(1)}) rotate(-90)" font-size="${fs(1.8)}" font-family="${C.FONT}">Grenze</text>`;
 const m=[(A[0]+B[0])/2,(A[1]+B[1])/2],ang=Math.atan2(B[1]-A[1],B[0]-A[0])*180/Math.PI;
 o+=`<text transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) rotate(${ang.toFixed(2)})" y="${-fs(3)}" text-anchor="middle" font-size="${fs(2.4)}" font-family="${C.FONT}">${pct(x.p)} →</text><text transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) rotate(${ang.toFixed(2)})" y="${fs(3.2)}" text-anchor="middle" font-size="${fs(2)}" font-family="${C.FONT}">bestehendes Terrain vereinfacht von Grenze zu Grenze</text>`;
 return o}
function hangBox(i){const H=hangCalc(),x=H.lines[i],g=gel();if(!x)return[0,0,10,5];return[0,Math.min(x.h0,x.h1)-g.ref-1,x.L,Math.max(x.h0,x.h1)-g.ref+2]}
// Baugespann Grundriss: Umrisse aller Geschosse, Profilpunkte mit Nummer und Art, Massketten aussen
function bgPlan(){const B=bgCalc(),L=lvs().filter(l=>levelKind(l)!=='UG'),g=gel();let o='';const P=g.parz||[];
 if(P.length>2)o+=`<polygon points="${PLs(P)}" fill="none" stroke="#111" stroke-width="${C.lw(.35)}" stroke-dasharray="${C.T(3)} ${C.T(1)}"/>`;
 L.forEach((l,i)=>{const G=levelGeo(l.id);if(G.gf)o+=`<polygon points="${PLs(G.gf)}" fill="${i===L.length-1?'#ece9df':'none'}" stroke="#111" stroke-width="${C.lw(i===L.length-1?.5:.25)}"/>`;
  // Balkon ausserhalb des Hausvolumens (Plankontrolle 911: fehlte im Baugespann)
  if(G.gf&&PCL&&(l.z||0)>=1)for(const r of C.M.rooms.filter(r=>r.lv===l.id&&/loggia|balkon/i.test(r.name||'')&&r.poly&&r.poly.length>2)){let D=[];try{D=robust(()=>PCL.difference([ringPC(r.poly)],[ringPC(G.gf)]))}catch(e){}
   for(const pg of D){const R=pg[0].slice(0,-1);if(Math.abs(area(R))>=.5)o+=`<polygon data-nwbalkon="1" points="${PLs(R)}" fill="none" stroke="#111" stroke-width="${C.lw(.25)}"/>`}}});
 // Beschriftung vom Gebäude weg und ohne Überlappung (Prüfung 911: 04/05 lagen übereinander)
 const cS=C.W2S(B.pts.reduce((a,x)=>add(a,mul(x.p,1/B.pts.length)),[0,0])),boxes=[],hit=b=>boxes.some(c=>b[0]<c[2]&&c[0]<b[2]&&b[1]<c[3]&&c[1]<b[3]);
 B.pts.forEach(x=>{const q=C.W2S(x.p),r=Math.max(2.5,C.T(.8)),l1=x.nr+' '+x.unter,l2=x.zeigt||'',w=Math.max(l1.length*fs(1.8),l2.length*fs(1.5))*.56,h=fs(1.8)+fs(1.8)+fs(.4);
  const sx=q[0]>=cS[0]?1:-1,sy=q[1]>=cS[1]?1:-1;let pos=null;
  for(const k of [1,1.8,2.8,4,5.5])for(const [dx,dy] of [[sx,sy],[sx,-sy],[-sx,sy],[-sx,-sy]]){const x0=dx>0?q[0]+r*1.6*k:q[0]-r*1.6*k-w,y0=dy>0?q[1]+r*k:q[1]-r*k-h,bx=[x0,y0,x0+w,y0+h];if(!hit(bx)){pos=bx;break}if(pos)break}
  if(!pos)pos=[q[0]+r*1.6,q[1]-r*1.4-fs(1.8),q[0]+r*1.6+w,q[1]+fs(1.8)];boxes.push(pos);
  o+=`<g data-nwpkt="${x.nr}" style="cursor:pointer"><title>Profilstange ${x.nr} steht auf ${x.unter}${x.unterHand?' (von Hand)':''} – anklicken: Wiese / Belag / Dach</title><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r}" fill="${GRUEN}"/>`+txt([pos[0],pos[1]+fs(1.8)],l1,1.8,`fill="${GRUEN}" data-nwunter="${x.unter}" paint-order="stroke" stroke="#fff" stroke-width="2"`)/* mod:blatt7 worauf die Stange steht */+txt([pos[0],pos[1]+fs(1.8)*2],l2,1.5,`fill="${GRUEN}" paint-order="stroke" stroke="#fff" stroke-width="2"`)+'</g>'});
 // Massketten: Profilpunkte auf die Achsen x und y
 if(B.pts.length>1){const xs=[...new Set(B.pts.map(x=>Math.round(x.p[0]*100)/100))].sort((a,b)=>a-b),ys=[...new Set(B.pts.map(x=>Math.round(x.p[1]*100)/100))].sort((a,b)=>a-b),ymax=ys[ys.length-1]+2.5,xmax=xs[xs.length-1]+2.5;
  const ch=(arr,fix,hor)=>{let s='';for(let k=0;k+1<arr.length;k++){if(arr[k+1]-arr[k]<.05)continue;const a=C.W2S(hor?[arr[k],fix]:[fix,arr[k]]),b=C.W2S(hor?[arr[k+1],fix]:[fix,arr[k+1]]);s+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.13)}"/>`;
    for(const q of [a,b])s+=`<line x1="${q[0]-3}" y1="${q[1]+3}" x2="${q[0]+3}" y2="${q[1]-3}" stroke="#111" stroke-width="${C.lw(.35)}"/>`;const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],v=C.fm(arr[k+1]-arr[k]);s+=hor?txt([m[0],m[1]-3],v,1.8,'text-anchor="middle"'):`<text transform="translate(${(m[0]-3).toFixed(1)} ${m[1].toFixed(1)}) rotate(-90)" text-anchor="middle" font-size="${fs(1.8)}" font-family="${C.FONT}">${v}</text>`}return s};
  o+=`<g data-nwmass="1">${ch(xs,ymax,true)+ch(ys,xmax,false)}</g>`}
 return o}
function bgBox(){const B=bgCalc(),pts=B.pts.map(x=>x.p).concat(gel().parz||[]);if(!pts.length)return C.extents(lvs()[0].id)||[0,0,10,8];const x=pts.map(q=>q[0]),y=pts.map(q=>q[1]);return[Math.min(...x)-1,Math.min(...y)-1,Math.max(...x)+4,Math.max(...y)+4]}

/* ---------- Ansicht «nw» (XV) ---------- */
const ART={ug:'Nachweis UG',ugf:'UG',hwgk:'Gefahrenkarte Hochwasser HQ100',hwoa:'Gefährdungskarte Oberflächenabfluss',hwp:'Plan Überschwemmungsschutz',azsit:'AZ Situation',az:'AZ Berechnung',ga:'Geschossfläche',kub:'Geschossfläche',kubs:'Kubischer Schnitt',hangsit:'Hangneigung Situation',hang:'Hangneigung',bg:'Baugespann Grundriss',bga:'Baugespann'};
const FASN={nord:'Nord',ost:'Ost',sued:'Süd',west:'West'};
let CUR='az.'+((C.M&&C.M.cur)||'EG'),VPK=null;
function title(a){const [art,x]=String(a).split(/\.(.*)/s);const l=C.lvOf&&C.M&&C.M.levels.find(q=>q.id===x);
 if(art==='az'||art==='ga'||art==='kub')return ART[art]+' '+(l?l.name:x);if(art==='kubs')return'Kubischer Schnitt '+x;if(art==='hang')return'Hangneigung '+(+x+1);if(art==='bga')return'Baugespann Fassade '+(FASN[x]||x);if(art==='hwp')return ART.hwp+' '+(l?l.name:x);if(art==='ug')return'Nachweis UG '+(l?l.name:x);if(art==='ugf')return'UG '+(+x+1);return ART[art]||'Nachweis'}
function fitBox(bb){const Wd=C.svg.clientWidth||800,Hd=C.svg.clientHeight||600;C.pv.cx=(bb[0]+bb[2])/2;C.pv.cy=(bb[1]+bb[3])/2;if(!VPK)C.pv.s=Math.min(Wd/((bb[2]-bb[0])+2),Hd/((bb[3]-bb[1])+2))*.9}
function prepArt(a,inVP){const [art,x]=String(a).split(/\.(.*)/s);
if(art==='az'||art==='ga'||art==='kub'||art==='hwp'||art==='ug'){const e=C.extents(x)||[0,0,10,8];C.pv.cx=(e[0]+e[2])/2;C.pv.cy=(e[1]+e[3])/2;if(!inVP){const Wd=C.svg.clientWidth||800,Hd=C.svg.clientHeight||600;C.pv.s=Math.min(Wd/(e[2]-e[0]+4),Hd/(e[3]-e[1]+4))*.9}}
 else if(art==='kubs'||art==='bga'){const vm=C.viewMode,ans=C.M.ans,sa=C.M.secA;try{if(art==='kubs'){C.viewMode='schnitt';C.M.secA=x}else{C.viewMode='ansicht';C.M.ans=x}const s0=C.pv.s;C.fitElev();if(inVP)C.pv.s=s0}finally{C.viewMode=vm;if(art==='bga')C.M.ans=ans;if(art==='kubs')C.M.secA=sa;if(inVP){if(art==='kubs')C.M.secA=x;else C.M.ans=x}}}
 else if(art==='azsit'){const P=(gel().parz||[]).concat(S().zuk.p||[]);const pts=P.length?P:[[0,0],[20,15]];const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);fitBox([Math.min(...xs)-3,Math.min(...ys)-3,Math.max(...xs)+3,Math.max(...ys)+3])}
 else if(art==='hangsit'){const P=gel().parz||[];const pts=P.length?P:(C.extents(lvs()[0].id)?[[0,0],[10,8]]:[[0,0],[1,1]]);const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);fitBox([Math.min(...xs)-3,Math.min(...ys)-3,Math.max(...xs)+3,Math.max(...ys)+3])}
 else if(art==='hang')fitBox(hangBox(+x));else if(art==='bg')fitBox(bgBox());else if(art==='ugf')fitBox(ugBox(+x));else if(art==='hwgk'||art==='hwoa'){const P=gel().parz||[[0,0],[20,15]],xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);fitBox([Math.min(...xs)-18,Math.min(...ys)-18,Math.max(...xs)+18,Math.max(...ys)+18])}}
XV.nw={sc:200,
 title,hdr:()=>title(CUR),
 list:()=>listViews(),
 prep:a=>{VPK=a;prepArt(a,true)},
 open:a=>openNW(a),
 render(){const a=VPK||CUR,inVP=!!VPK;VPK=null;const [art,x]=String(a).split(/\.(.*)/s),sv=C.svg,Wd=sv.clientWidth,Hd=sv.clientHeight;
  if(art==='az'||art==='ga'||art==='kub'||art==='hwp'||art==='ug'){const cur=C.M.cur,ch=C.chains;NWR={art,lv:x};try{C.viewMode='plan';C.M.cur=x;C.chains=false;C.renderPlan();
   // Flächen mit Clip über ±100 m (Terrasse in huelle.js) sprengen sonst die Grösse des Planausschnitts
   sv.querySelectorAll('rect').forEach(r=>{if(+r.getAttribute('width')>=1e4)r.remove()});if(C.nwSauber)C.nwSauber(art,x)/* mod:blatt7 nur Gebäude und Flächen */}finally{NWR=null;C.chains=ch;C.viewMode='nw';if(!inVP)C.M.cur=cur}}
  else if(art==='kubs'||art==='bga'){const ans=C.M.ans,sa=C.M.secA;NWR={art};try{if(art==='kubs'){C.viewMode='schnitt';C.M.secA=x}else{C.viewMode='ansicht';C.M.ans=x}C.renderPlan();if(C.nwSauber)C.nwSauber(art,x)/* mod:blatt7 */;if(art==='bga'||art==='kubs')bgaSauber(sv)/* auch kubischer Schnitt: Eingabefelder «2.80» und Koten weg (Plankontrolle 911, A12) */}finally{NWR=null;C.viewMode='nw';if(!inVP){C.M.ans=ans;C.M.secA=sa}}}
  else{let o=`<rect width="${Wd}" height="${Hd}" fill="#fff"/>`;o+=art==='azsit'?azSit():art==='hangsit'?hangSit():art==='hang'?hangProf(+x):art==='bg'?bgPlan():art==='hwgk'||art==='hwoa'?hwKarte(art):art==='ugf'?ugProf(+x):'';sv.innerHTML=o}
  if(!inVP){const l=$('#plbl');if(l)l.textContent=title(a)+' · 1:'+C.scale}}};
// Baugespann-Fassaden nur mit Gebäude, Terrain und Stangen (Plankontrolle 911: Koten, Eingabefelder «2.80» und Fensterkoten überlagerten
// sich in 1:200, unlesbar). Bleibt: ±0.00 als Bezug; die Höhen der Stangen stehen an der Stange und in der Punktliste.
function bgaSauber(sv){const meins=e=>!!e.closest('[data-nw],[data-nwlab]'),weg=[];
 sv.querySelectorAll('[data-ed],[data-d50],[data-kotdy],[data-fahner]').forEach(e=>{if(!meins(e))weg.push(e)});
 sv.querySelectorAll('text').forEach(t=>{if(meins(t)||/^±0\.00/.test(t.textContent.trim()))return;if(!weg.some(w=>w.contains(t)))weg.push(t)});
 const bb=e=>{try{const r=e.getBBox();return r}catch(x){return null}},B=weg.map(bb).filter(Boolean);weg.forEach(e=>e.remove());
 // Kotendreiecke und kurze Hilfslinien bei den entfernten Texten
 sv.querySelectorAll('polygon,path,line,polyline').forEach(e=>{if(meins(e))return;const r=bb(e);if(!r||r.width>40||r.height>16)return;const cx=r.x+r.width/2,cy=r.y+r.height/2;
  if(B.some(q=>cx>q.x-36&&cx<q.x+q.width+36&&cy>q.y-14&&cy<q.y+q.height+14))e.remove()})}
function listViews(){const L=lvs(),o=[['nw:azsit.A','AZ Situation (Parzelle, Zukauf)']];L.forEach(l=>o.push(['nw:az.'+l.id,'AZ Berechnung '+l.name]));const at=atCalc();if(at){o.push(['nw:ga.'+at.lVg.id,'Geschossfläche '+at.lVg.name],['nw:ga.'+at.lAt.id,'Geschossfläche '+at.lAt.name])}
 L.forEach(l=>o.push(['nw:kub.'+l.id,'Geschossfläche (kubisch) '+l.name]));const secs=(C.M.secs||[]).map(s=>s.id);(secs.length?secs:['A']).forEach(s=>o.push(['nw:kubs.'+s,'Kubischer Schnitt '+s]));
 o.push(['nw:hangsit.A','Hangneigung Situation']);hangLines().forEach((x,i)=>o.push(['nw:hang.'+i,'Hangneigung '+(i+1)]));o.push(['nw:bg.A','Baugespann Grundriss']);Object.keys(FASN).forEach(k=>o.push(['nw:bga.'+k,'Baugespann Fassade '+FASN[k]]));return o}
function openNW(a){CUR=a;VPK=null;setView('nw');requestAnimationFrame(()=>{prepArt(a,false);C.renderPlan();C.renderProps();C.pbUI&&C.pbUI()})}

/* ---------- Planblätter ---------- */
// Planname im Plankopf (Plankontrolle 911: abgeschnittene Aufzählung der Ansichten statt «Ausnützungsnachweis»)
const INH={ug:'Nachweis UG IVHB 6.2',hw:'Hochwasserschutznachweis',az:'Ausnützungsnachweis',ga:'Nachweis Attikageschoss',kub:'Kubische Berechnung SIA 416',hang:'Nachweis Hangneigung',bg:'Baugespann'};
const BL={az:{name:'AZ Berechnung',fmt:'A2',nr:'003'},ga:{name:'GF Berechnung',fmt:'A3',nr:'004'},kub:{name:'Kubische Berechnung',fmt:'A1',nr:'005'},hang:{name:'Nachweis Hangneigung',fmt:'A2',nr:'008'},bg:{name:'Baugespann',fmt:'A2',nr:'022'},hw:{name:'Hochwasserschutz',fmt:'A2',nr:'007'},ug:{name:'Nachweis UG IVHB 6.2',fmt:'A2',nr:'009'}};
function vpsFor(k){const L=lvs();if(k==='az')return(gel().parz&&gel().parz.length>2||zukA()?['nw:azsit.A']:[]).concat(L.map(l=>'nw:az.'+l.id));if(k==='ga'){const at=atCalc();return at?['nw:ga.'+at.lVg.id,'nw:ga.'+at.lAt.id]:[]}
 if(k==='kub'){const secs=(C.M.secs||[]).map(s=>s.id);return L.map(l=>'nw:kub.'+l.id).concat((secs.length?secs:['A']).slice(0,2).map(s=>'nw:kubs.'+s))}
 if(k==='hang')return['nw:hangsit.A'].concat(hangLines().map((x,i)=>'nw:hang.'+i));if(k==='bg')return['nw:bg.A'].concat(Object.keys(FASN).map(f=>'nw:bga.'+f));if(k==='ug'){const U=ugCalc();return U?['nw:ug.'+U.lv].concat(U.seg.map((x,i)=>'nw:ugf.'+i)):[]}if(k==='hw'){const g=gel(),L=lvs(),u=L[0];return(g.parz&&g.parz.length>2&&g.o?['nw:hwgk.A','nw:hwoa.A']:[]).concat(u?['nw:hwp.'+u.id]:[])}return[]}
// Ansichten links in Zeilen, rechts 200 mm frei für Tabellen und Plankopf
function place(S){const [W,H]=C.shDim(S),right=W-215;let x=28,y=22,rowH=0;for(const vp of S.vps){const r=C.renderVP(vp);if(x+r.w>right&&x>28){x=28;y+=rowH+16;rowH=0}vp.x=Math.round(x+r.w/2);vp.y=Math.round(y+r.h/2);x+=r.w+18;rowH=Math.max(rowH,r.h)}return y+rowH<=H-20&&S.vps.every(vp=>{const r=C.renderVP(vp);return vp.x+r.w/2<=right+5})}
function makeSheet(k){const sh=C.sheets();let Sx=sh.find(q=>q.nw===k);const b=BL[k],v=vpsFor(k);if(!v.length)return null;
 if(!Sx){const keep=C.M.curSheet;Sx=C.newSheet(b.fmt);Sx.fmt=b.fmt;Sx.hoch=false;Sx.nw=k;Sx.name=b.name;Sx.planart='Baueingabe';Sx.inhalt=INH[k];if(!sh.some(q=>q!==Sx&&q.nr===b.nr))Sx.nr=b.nr;void keep}
 Sx.vps=v.map((vv,i)=>({id:'V'+Date.now().toString(36)+k+i,v:vv,sc:/^nw:(azsit|hangsit|hwgk|hwoa)\./.test(vv)?500:200/* mod:blatt7 Situation 1:500, Geschosse und Schnitte gleich 1:200 */,x:0,y:0}));
 for(const f of ['A3','A2','A1','A0']){Sx.fmt=f;if((C.nwPlace||place)(Sx))break}/* mod:blatt7 festes Raster */return Sx}
function makeAll(){const made=[];for(const k of Object.keys(BL)){if(k==='hang'&&!hangCalc().lines.length)continue;const s=makeSheet(k);if(s)made.push(s)}C.commit();if(made.length){C.M.curSheet=made[0].id;setView('layout');C.LPV.fit=false;C.renderPlan();C.renderProps();C.pbUI&&C.pbUI()}
 C.say(made.length?made.length+' Nachweispläne erzeugt: '+made.map(s=>s.nr+' '+s.name).join(', ')+'.':'Keine Nachweispläne: zuerst Geschosse und Aussenwände zeichnen.');return made}
// Tabellen, Rechenblock, Unterschriften und Höhenbezug auf dem Blatt (Planpapier in mm)
C.HOOKS.paper.push((Sh,exp,W,H,X0,Y0)=>{if(!Sh.nw)return'';const F=C.FONT,t=(x,y,s,h,o='')=>`<text x="${x}" y="${y}" font-size="${h}" font-family="${F}" ${o}>${esc(s)}</text>`,L=(a,b,c,d,w=.18)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#111" stroke-width="${w}"/>`;
 const g=gel(),Pk=C.pkGet(),ort=String(Pk.gemeinde||'').replace(/^\d{4}\s*/,'')||'Ort';let o=`<g data-nwblatt="${Sh.nw}">`;const bx=W-205;let y=22;
 const tab=(head,rows,cols,tot)=>{const cw=cols.reduce((a,c)=>a+c,0);let s=`<rect x="${bx}" y="${y}" width="${cw}" height="${7+5*(rows.length+1+(tot?1:0))}" fill="#fff" stroke="#111" stroke-width=".25"/>`+t(bx+cw/2,y+5,head[0],2.8,'text-anchor="middle" font-weight="700"');y+=7;
  let cx=bx;head[1].forEach((hh,i)=>{s+=t(cx+1,y+3.6,hh,2,'fill="#555"');cx+=cols[i]});s+=L(bx,y,bx+cw,y,.25);y+=5;rows.forEach(r=>{let cx2=bx;r.forEach((c,i)=>{s+=t(cx2+1,y+3.6,c,2.2);cx2+=cols[i]});s+=L(bx,y,bx+cw,y,.1);y+=5});
  if(tot){let cx3=bx;tot.forEach((c,i)=>{s+=t(cx3+1,y+3.6,c,2.3,'font-weight="700"');cx3+=cols[i]});s+=L(bx,y,bx+cw,y,.25);y+=5}y+=6;return s};
 const lines=(arr,h=2.4)=>{let s='';arr.forEach(([a,b,bold])=>{s+=t(bx,y,a,h,bold?'font-weight="700"':'')+(b!=null?t(bx+52,y,b,h,bold?'font-weight="700"':''):'');y+=h*1.7});y+=3;return s};
 if(Sh.nw==='az'){const A=azCalc();o+=tab(['AZ Berechnung',['Nr.','Name','Fläche']],A.rows.filter(r=>r.zaehlt).map((r,i)=>[String(i),r.l.name,m2(r.g.agf)]),[12,60,30],['','Gesamt',m2(A.sum)]);
  const gr=[['Grundlagen'+(A.Z.name?' · '+A.Z.name:''),null,true],['AZ',A.az!=null?String(A.az):'– (Gemeinde/Zone in der Prüfung wählen)']];if(A.azMin)gr.push(['AZ Minimum',String(A.azMin)]);
  if(S().boni.regen)gr.push(['AZ Bonus 5 %',(A.Z.x.boniTxt||'Regenwassernutzung (Tank ≥ 5000 l)')+' ('+(A.Z.x.boniQ||'BNO')+')']);if(S().boni.minergie)gr.push(['AZ Bonus '+(+S().miProz||10)+' %','MINERGIE-P (BauV § 35)'+(S().boniQ?' · '+S().boniQ:'')]);
  {const Z=zonen();if(Z&&Z.length>1){gr.push(['Zonen der Parzelle',null,true]);Z.forEach(o=>gr.push(['  '+o.n,m2(o.A)+' · '+o.pct.toFixed(1)+' %'+(o.bau?'':' nicht anrechenbar (BauV § 32)')]))}}
  {const nb=A.rows.filter(r=>r.zaehlt).flatMap(r=>(r.g.neben||[]).map(n=>n+' ('+r.l.name+')'));if(nb.length)gr.push(['Angerechnet',nb.join(', ')+': Nebennutzfläche im Vollgeschoss (BauV § 32 Abs. 2 lit. a Ziff. 1)'])}
  if(A.pa&&A.pa.z)gr.push(['Parzelle',m2(A.pa.base)+' + '+(S().zuk.txt||'Zukauf')+' '+m2(A.pa.z)+' = '+m2(A.pa.A)]);if(A.pa)gr.push(['Grundstücksfläche',m2(A.pa.A)+' × '+(A.az!=null?(A.az*(1+A.bon)).toFixed(3):'–')+' = '+(A.zul!=null?m2(A.zul):'–')]);
  if(A.zul!=null)gr.push([f2(A.zul)+' − '+f2(A.sum),'= '+m2(Math.abs(A.rest))+(A.rest>=0?' Restfläche':' zu viel'),true]);if(A.zmin!=null)gr.push(['Minimum '+m2(A.zmin),A.sum>=A.zmin?'erfüllt':'nicht erfüllt']);
  gr.push(['Nicht angerechnet',A.ohne.map(k=>KN[k]).join(', ')+' ('+(A.Z.x.azOhneQ||'Annahme')+')']);{const ab={};A.rows.filter(r=>r.zaehlt).forEach(r=>r.g.abz.forEach(x=>{const n=/garage|carport|einstell|parkier/i.test(x.name)?'Garage/Einstellraum':/loggia|balkon|sitzplatz|terrasse/i.test(x.name)?'Loggia/Balkon':/treppe/i.test(x.name)?'Treppe':/technik|heizung|elektro|lüftung/i.test(x.name)?'Technik':/keller|estrich|wasch|trock|reduit/i.test(x.name)?'Keller/Nebenraum':x.name;ab[n]=(ab[n]||0)+x.A}));for(const n in ab)if(ab[n]>.05)gr.push(['  − '+n,m2(ab[n])+' nicht angerechnet (BauV § 32 Abs. 2)'])}gr.push(['Aussenwand','max. 35 cm angerechnet (BauV § 33)']);o+=lines(gr,2.3)}
 if(Sh.nw==='ga'){const T=atCalc();if(T){o+=tab(['GF Attika Berechnung',['Nr.','Name','Fläche','Ebene']],[['1','Geschossfläche '+T.lVg.name,m2(T.vg.GF),T.lVg.name]].concat(T.lo?[['1a','Loggias '+T.lVg.name,m2(T.lo),T.lVg.name]]:[]).concat([['2','Geschossfläche '+T.lAt.name,m2(T.at.GF),T.lAt.name]]),[10,60,30,35]);
  o+=lines([['Attika Berechnung',null,true],['Geschossfläche '+T.lVg.name+(T.lo?' inkl. Loggias':''),m2(T.vgA)+' × 0.60 = max. '+m2(T.max)],['Balkone','nur zweiseitig umschlossen: nicht angerechnet'],['Geschossfläche '+T.lAt.name,m2(T.at.GF)+(T.ok?' – erfüllt':' – überschritten'),true],['Rückversetzung',f2(T.rv)+' m'+(T.rvOk?' ≥ ':' < ')+'Attikahöhe '+f2(T.h)+' m (BauV § 25 Abs. 1bis)']],2.3)}}
 if(Sh.nw==='kub'){const K=kubCalc();o+=tab(['Kubische Berechnung',['Name','Ebene','Fläche','Höhe','Volumen']],K.rows.map(r=>['Fläche '+r.l.name+(r.teil?' '+r.teil:''),r.l.id,m2(r.g.GF),f2(r.h),m3(r.V)]),[42,22,28,14,30],['Total',String(K.rows.length),'','',m3(K.V)]);
  o+=lines([['Geschossfläche aussen (SIA 416) × Geschosshöhe',null],['unterstes Geschoss ab UK Bodenplatte ('+f2(bpT())+' m unter OK FB)',null],['oberstes Geschoss bis OK Dach',null]].concat(K.rows.some(r=>r.frei)?[['Teile ohne Geschoss darüber bis OK Terrasse / Decke',null]]:[]),2.1);
  {const F=sia416(K),su=k=>F.reduce((s,z)=>s+(z[k]||0),0),v=x=>x==null?'–':m2(x);o+=tab(['Flächen SIA 416',['Ebene','HNF','NNF','VF','FF','NGF','KF','GF']],F.map(z=>[z.l.name,v(z.HNF),v(z.NNF),v(z.VF),v(z.FF),v(z.NGF),v(z.KF),v(z.GF)]),[28,17,16,16,16,17,16,18],['Total',m2(su('HNF')),m2(su('NNF')),m2(su('VF')),m2(su('FF')),m2(su('NGF')),m2(su('KF')),m2(su('GF'))])}}
 if(Sh.nw==='hang'){const Hc=hangCalc();o+=tab(['Hangneigung',['Linie','Länge','Δh','Neigung']],Hc.lines.map(x=>['Hangneigung '+(x.i+1),f2(x.L)+' m',f2(Math.abs(x.h1-x.h0))+' m',pct(x.p)]),[40,26,22,24],['Mittel Linien','','',Hc.lin!=null?pct(Hc.lin):'–']);
  if(Hc.geb)o+=lines([['Gebäude: höchster/tiefster Punkt'+(Hc.meth==='geb'?' (massgebend)':''),null,true],['höchster Punkt',f2(Hc.geb.hi.h)+' m ü. M.'],['tiefster Punkt',f2(Hc.geb.lo.h)+' m ü. M.'],['Δh / Abstand',f2(Hc.geb.dh)+' m / '+f2(Hc.geb.d)+' m = '+pct(Hc.geb.p)],['Mittel (massgebende Höhe)',f2(Hc.geb.hm)+' m ü. M.']],2.3);
  const r=[[(Hc.Z.x.hangQ?Hc.Z.g.gemeinde+' '+Hc.Z.x.hangQ:'BauV AG § 17a'),null,true]];if(Hc.R)r.push(['Hang 10–20 %','Gesamthöhe − 0.50 m'],['Hang über 20 %','Gesamthöhe − 1.00 m']);else r.push(['Hang','Neigung des massgebenden Terrains > 10 %']);
  r.push(['→ Hangneigung '+(Hc.mittel!=null?pct(Hc.mittel):'–'),Hc.R?(Hc.red?'Reduktion der Gesamthöhe um '+f2(Hc.red)+' m':'keine Reduktion'):(Hc.hang?'Hang':'kein Hang'),true]);r.push(['Terrain',{gew:'gewachsen (heute)',urs:'ursprünglich gewachsen',neu:'neu'}[Hc.k]||'–']);o+=lines(r,2.3)}
 if(Sh.nw==='bg'){const B=bgCalc(),rows=B.pts.slice(0,40).map(x=>[x.nr,x.unter,x.zeigt,f2(x.abs),x.lang!=null?f2(x.lang):'–']);o+=tab(['Profilpunkte Baugespann',['Nr.','steht auf','zeigt','m ü. M.','Länge']],rows,[10,16,40,20,16]);/* mod:blatt7 */// Höhenangaben wie im Profilplan 496: Erdgeschoss und Punkte mit gleicher Höhe zusammen
  if(B.pts.length){const gr=new Map();B.pts.forEach(x=>{const k=f2(x.abs);if(!gr.has(k))gr.set(k,[]);gr.get(k).push(x.nr)});const L0=lvs().find(l=>levelKind(l)!=='UG')||lvs()[0],ref=gel().ref;
   o+=lines([['Höhenangaben in m ü. M.',null,true]].concat(L0&&ref!=null?[[L0.name+' (OK FB)',f2(L0.z+ref)]]:[],[...gr.entries()].sort((a,b)=>+a[0]-+b[0]).map(([k,n])=>['Punkte '+n.join(' / '),k])),2.3)}
  if(B.menge.n)o+=lines([['Für die Offerte',null,true],['Profilstangen',B.menge.n+' Stk., total '+f2(B.menge.lfm)+' m, höchste '+f2(B.menge.max)+' m'],['Eckpunkte '+(B.ecken[0]?B.ecken[0].art:'UG'),B.ecken.length+' Punkte in LV95 (CSV)'],['Baugespann-Firma','erhält DWG/DXF der Pläne']],2.3);if(B.pts.length>40)o+=t(bx,y,'… '+(B.pts.length-40)+' weitere in der CSV-Liste',2.2)}
 // Unterschriften und Höhenbezug (wie Vorlage 822) über dem Plankopf
 // mod:blatt7 – zeigt der Plankopf (mod/plankopf3.js) Unterschriften bzw. OK FB schon, nicht doppelt darüberschreiben
 const pkV=k=>!!(C.pk3&&Sh.pk&&Sh.pk[k]!==false&&Sh.pk[k]!==undefined);
 const uy=Y0-48;if(!pkV('unterschr'))o+=t(X0,uy,'Bauherrschaft / Grundeigentümer',2.2)+t(X0+62,uy,ort+', ……………………………………………',2.2)+t(X0,uy+12,'Architekt',2.2)+t(X0+62,uy+12,ort+', ……………………………………………',2.2);
 const hb=Y0-22,refT='OK FB = ± 0.00 = '+f2(g.ref||0)+' m ü. M.'+(g.refProv?' PROVISORISCH':'');if(!pkV('okfb'))o+=`<rect x="${X0}" y="${hb}" width="62" height="6" fill="none" stroke="#111" stroke-width=".25"/>`+t(X0+1.5,hb+4.2,refT,2);
 if(Sh.nw==='ug'){const U=ugCalc();if(U){o+=tab(['Nachweis UG (IVHB 6.2, BauV § 23)',['','Fläche','Umfang']],U.seg.map((x,i)=>['UG'+(i+1),m2(x.A),f2(x.L)+' m']),[24,40,40],['Total',m2(U.A),f2(U.L)+' m']);
  o+=lines([['Ergebnis',null,true],[m2(U.A)+' : '+f2(U.L)+' m',f2(U.m)+' m '+(U.ok?'≤':'>')+' 0.80 m = '+(U.ok?'erfüllt':'nicht erfüllt'),true],['Die Flächenanteile des zu beurteilenden Geschosses, die oberhalb',null],['der Fassadenlinie, aber unterhalb der Oberkante des fertigen Bodens',null],['darüber liegen, werden addiert und durch den Gebäudeumfang geteilt.',null],['Das Resultat darf nicht grösser als 0.80 m sein.',null],['Terrain',U.kn],['OK FB darüber',(U.zFB>=0?'+':'')+f2(U.zFB)+' m = '+f2(U.zFB+(gel().ref||0))+' m ü. M.']],2.3)}}
 if(Sh.nw==='hw'){const E=hwErg(),A=E.a;o+=tab(['Hochwasserschutznachweis (AGV, Version Dezember 2024)',['Kap.','Angabe','Wert']],[
  ['2.1.1','Gefahrenkarte Hochwasser HQ100',E.t100],['2.1.1','Gefahrenkarte Hochwasser HQ300',E.t300],['2.2.1','Bekannte Schäden / Überschwemmungen',E.tSch],['2.2.2','Gefährdungskarte Oberflächenabfluss',E.tOa]],[12,62,118]);
  o+=lines([['Ergebnis',null,true],[E.kap,E.erg]].concat(E.kind==='hwsn'?[['Schutzhöhe inkl. Freibord',E.tSh],['Schutzhöhenbasis','Terrain Endzustand beim Gebäude (Annahme)'],['Öffnungen unter Schutzhöhe',E.op?E.op.length+' (im Plan markiert)':'offen']]:[]),2.3);
  if(E.kind==='hwsn')o+=lines([['3.1.1 Objektschutzmassnahmen',null,true]].concat(S().hw.mass.map((m,i)=>[String(i+1)+'.',m||(i===0?'offen: vom Planer anzugeben':'–')])),2.3);
  o+=lines([['Quelle',null,true],['Gefahrenkarte',A?'geodienste.ch, Abfrage '+A.d+(A.inGk?'':' (kein Erhebungsgebiet)'):'nicht abgefragt'],['Fliesstiefe','aus der Intensität (schwach < 50 cm, mittel 50–200 cm, stark > 200 cm), genau: die-agv.ch/gk'],['Formular','AGV Hochwasserschutznachweis ausfüllen und unterschreiben']],2.1)}
 if(Sh.nw==='hang'||Sh.nw==='bg'){}return o+'</g>'});

/* ---------- Bedienung ---------- */
C.HOOKS.pb.push(({li,g,vm})=>g('nw','Nachweise Baugesuch',li('nwall:','+ Nachweispläne erzeugen',false)+li('nwchk:','Baueingabe vollständig?',false)+nwBlaetter().map(k=>li('nwp:'+k,BL[k].nr+' '+BL[k].name,vm==='layout'&&(C.shCur()||{}).nw===k)).join('')+li('nwcsv:','Profilpunkte als CSV',false)));
let NWB=null;function nwBlaetter(){if(C.tempo.ruh.wahl&&NWB&&NWB.M===C.M.store)return NWB.L;/* mod:tempo Anwählen ändert die Flächen nicht */const L=nwBlaetter0();NWB={M:C.M.store,L};return L}
function nwBlaetter0(){const T=atCalc(),h=hangCalc().lines.length;return Object.keys(BL).filter(k=>(k!=='ga'||T)&&(k!=='hang'||h)&&(k!=='ug'||ugCalc()))}
// Blatt des Nachweises öffnen; fehlt es, wird es erzeugt (Grundrisse/Fassaden und Berechnung auf einem Blatt)
if(C.HOOKS.modelSet)C.HOOKS.modelSet.push(()=>{try{for(const S of C.sheets())if(S.nw&&INH[S.nw]&&S.inhalt==null)S.inhalt=INH[S.nw]}catch(e){}});
function openBlatt(k){let S=C.sheets().find(q=>q.nw===k);if(S&&S.inhalt==null)S.inhalt=INH[k];if(!S){S=makeSheet(k);C.commit()}if(!S){C.say('Für diesen Nachweis fehlen noch Geschosse oder Wände.');return}C.M.curSheet=S.id;setView('layout');C.LPV.fit=false;C.renderPlan();C.renderProps();C.pbUI&&C.pbUI()}
if(C.RB&&C.RB.keep)C.RB.keep.add('nw');
C.HOOKS.pbClick.push((k,v)=>{if(k==='nwv'){openNW(v);return true}if(k==='nwp'){openBlatt(v);return true}if(k==='nwall'){makeAll();return true}if(k==='nwchk'){openNW(CUR||'az.'+C.M.cur);setTimeout(()=>{const e=document.querySelector('#props [data-nwbe]');if(e)e.scrollIntoView({block:'center'})},120);return true}if(k==='nwcsv'){csv();return true}return false});
function csv(){const B=bgCalc(),rows=[['Nr','steht auf','zeigt','E','N','x lokal','y lokal','m ü. M.','Länge ab Untergrund']].concat(B.pts.concat(B.ecken||[]).map(x=>[x.nr,x.unter||'',x.zeigt||x.art,x.E!=null?x.E.toFixed(3):'',x.N!=null?x.N.toFixed(3):'',x.p[0].toFixed(3),x.p[1].toFixed(3),f2(x.abs),x.lang!=null?f2(x.lang):(x.hT!=null?f2(x.hT):'')]));
 const s=rows.map(r=>r.join(';')).join('\r\n'),b=new Blob(['﻿'+s],{type:'text/csv'});C.dl('Baugespann Profilpunkte.csv',b,'text/csv');/* mod:artif */C.say(B.pts.length+' Profilpunkte als CSV.');return s}
// Eigenschaften rechts in der Nachweis-Ansicht: Grundlagen, Ergebnis, Knöpfe
function nwPanel(only){const s=S(),A=azCalc(),T=atCalc(),K=kubCalc(),Hc=hangCalc(),B=bgCalc(),ck=(k,on,l)=>`<label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" data-nwk="${k}" ${on?'checked':''}>${esc(l)}</label>`;
 const res=(ok,t)=>`<p style="margin:4px 0;font-size:12px;color:${ok===true?'#1a7f37':ok===false?'#d00':'#555'}" data-nwres="1">${esc(t)}</p>`;
 const P={};P.kopf=`<p class="ttl">Nachweise Baugesuch</p><p class="sub">${esc(A.Z.name||'Gemeinde und Zone: Register Grundlagen › «Zone und Brandschutz»')}</p>`;
 P.az=`<h4>Ausnützung</h4>`+C.row('Parzelle [m²]',`<input data-nwf="parz" type="number" step="0.01" value="${esc(s.parz)}" placeholder="${A.pa?f2(A.pa.A):''}">`)+C.row('Zukauf [m²]',`<input data-nwf="zuk.A" type="number" step="0.01" value="${esc(s.zuk.p&&s.zuk.p.length>2?zukA().toFixed(2):s.zuk.A)}" ${s.zuk.p&&s.zuk.p.length>2?'disabled title="aus der gezeichneten Fläche"':''}>`)+C.row('Bezeichnung',`<input data-nwf="zuk.txt" value="${esc(s.zuk.txt)}">`)+`<div class="btns"><button class="ib" data-nwa="zuk">Zukauffläche zeichnen</button>${s.zuk.p?'<button class="ib" data-nwa="zukdel">Fläche löschen</button>':''}</div>`+ck('boni.regen',s.boni.regen,'Bonus '+((A.Z&&A.Z.x&&A.Z.x.boniTxt)||'Regenwasser')+' +5 %')+(s.boniQ?`<p class="sub" data-minergie="bz">${s.boni.minergie?'Bonus MINERGIE-P +'+(s.miProz||10)+' %':'Kein MINERGIE-P-Bonus'} (aus der BAUZENTRO-Vorkalkulation, dort ändern)</p>`:ck('boni.minergie',s.boni.minergie,'Bonus MINERGIE-P +10 %'))+(s.vkFl&&A.pa&&Math.abs(s.vkFl-A.pa.A)>0.5?`<p class="sub" data-vkfl="1" style="color:#b26b00">Vorkalkulation BAUZENTRO: Grundstück ${f2(s.vkFl)} m², hier ${f2(A.pa.A)} m² (${esc(A.pa.q)}). In der Vorkalkulation nachführen.</p>`:'')+ck('nebenAbz',s.nebenAbz,'Keller/Wasch/Trocken auch in Vollgeschossen abziehen (Gemeinde regelt abweichend, BauV § 32 Abs. 3)')+
 res(A.status==='erfüllt'?true:A.status==='nicht erfüllt'?false:null,'aGF '+m2(A.sum)+(A.zul!=null?' · zulässig '+m2(A.zul)+' · '+A.status:''));
 P.ga=(T?`<h4>Attika</h4>`+res(T.ok&&T.rvOk,`${m2(T.at.GF)} von max. ${m2(T.max)} (60 %) · Rückversetzung ${f2(T.rv)} m`):'');
 P.kub=`<h4>Kubisch</h4>`+C.row('UK Bodenplatte [m]',`<input data-nwf="bp" type="number" step="0.01" value="${esc(s.bp)}" placeholder="${f2(bpT())}" title="unter OK FB; leer = aus dem Modell (Bodenaufbau + Bodenplatte)">`)+res(null,'Gebäudevolumen '+m3(K.V))+`<table class="nw416"><tr><th>SIA 416</th><th>NGF</th><th>KF</th><th>GF</th></tr>${sia416(K).map(z=>`<tr title="HNF ${f2(z.HNF)} · NNF ${f2(z.NNF)} · VF ${f2(z.VF)} · FF ${f2(z.FF)} m²"><td>${esc(z.l.name)}</td><td>${f2(z.NGF)}</td><td>${z.KF==null?'–':f2(z.KF)}</td><td>${f2(z.GF)}</td></tr>`).join('')}</table>`;
 P.hang=`<h4>Hangneigung</h4>`+C.row('Massgebend',`<select data-nwf="hangM"><option value="geb" ${s.hangM!=='linien'?'selected':''}>höchster/tiefster Punkt Gebäude</option><option value="linien" ${s.hangM==='linien'?'selected':''}>Mittel der Linien</option></select>`)+C.row('Linien',`<input data-nwf="hangN" type="number" min="1" max="8" value="${s.hangN}">`)+res(Hc.mittel==null?null:true,Hc.mittel!=null?(Hc.meth==='geb'?'Gebäude ':'Mittel ')+pct(Hc.mittel)+(Hc.R?' → Gesamthöhe − '+f2(Hc.red)+' m':''):'kein Terrain oder keine Parzelle');
 P.bg=`<h4>Baugespann</h4>`+res(null,B.pts.length+' Profilpunkte · steht auf: '+['Wiese','Belag','Dach'].map(u=>[u,B.pts.filter(x=>x.unter===u).length]).filter(q=>q[1]).map(q=>q[1]+'× '+q[0]).join(', '))+(C.bgUnterHtml&&(only==='bg'||/^bg/.test(CUR))?C.bgUnterHtml(B):'')/* mod:blatt7 */+`<div class="btns"><button class="ib" data-nwa="csv">Profilpunkte CSV</button></div>`;
 {const h=s.hw,E=hwErg(),A=h.auto;P.hw=`<h4>Hochwasser</h4>`+res(E.kind==='keine'?true:E.kind==='hwsn'?false:null,E.kap+': '+E.erg)+C.row('Fliesstiefe HQ100 [cm]',`<input data-nwf="hw.f100" type="number" value="${esc(h.f100)}" placeholder="${A&&A.inGk?HWCM[A.i100]:''}" title="leer = aus der Gefahrenkarte (obere Grenze der Intensität)">`)+C.row('Fliesstiefe HQ300 [cm]',`<input data-nwf="hw.f300" type="number" value="${esc(h.f300)}" placeholder="${A&&A.inGk?HWCM[A.i300]:''}">`)+C.row('Freibord [cm]',`<input data-nwf="hw.frei" type="number" value="${esc(h.frei)}" placeholder="offen" title="SIA 261/1, von einer Fachperson festzulegen">`)+C.row('Bekannte Schäden',`<select data-nwf="hw.schaden"><option value="" ${!h.schaden?'selected':''}>offen</option><option value="nein" ${h.schaden==='nein'?'selected':''}>nein</option><option value="ja" ${h.schaden==='ja'?'selected':''}>ja</option></select>`)+(E.kind==='hwsn'?h.mass.map((m,i)=>C.row('Massnahme '+(i+1),`<input data-nwf="hw.mass.${i}" value="${esc(m)}">`)).join(''):'')+`<div class="btns"><button class="ib" data-nwa="hw">Gefahrenkarte abfragen</button></div>`+(HWST.msg?`<p class="sub">${esc(HWST.msg)}</p>`:'')}
 P.be=`<h4>Baueingabe vollständig?</h4>`+C.row('Grünfläche [m²]',`<input data-nwf="be.gruen" type="number" step="0.01" value="${esc(s.be.gruen)}" placeholder="${(()=>{try{const G=GEL(),F=G&&G.footHull?G.footHull():[],pa=parzA();return pa&&F.length>2?f2(Math.max(0,pa.A-Math.abs(area(F))-hartFl().A)):''}catch(e){return''}})()}" title="leer = aus dem Modell: Parzelle − Gebäude − Hartflächen">`)+C.row('Spielfläche [m²]',`<input data-nwf="be.spiel" type="number" step="0.01" value="${esc(s.be.spiel)}">`)+C.row('Veloplätze',`<input data-nwf="be.velo" type="number" value="${esc(s.be.velo)}" placeholder="${C.velo3?C.velo3.count().n||'':''}" title="leer = aus dem Modell (Veloabstellplätze)">`)+C.row('Zimmer',`<input data-nwf="be.zimmer" type="number" value="${esc(s.be.zimmer)}" placeholder="${zimmer().n}">`)+C.row('Wohnungen',`<input data-nwf="be.whg" type="number" value="${esc(s.be.whg)}">`)+C.row('davon 1–2 Zi.',`<input data-nwf="be.klein" type="number" value="${esc(s.be.klein)}">`)+ck('be.ews',s.be.ews,'mit Erdwärmesonde')+
 `<div data-nwbe>${bePruef().map(x=>`<label style="display:flex;gap:6px;align-items:flex-start;font-size:12px;margin:2px 0" title="${esc(x.q)}">${x.auto?`<span data-nwst="${x.k}" style="width:14px;color:${x.st===true?'#1a7f37':x.st===false?'#c0392b':'#999'}">${x.st===true?'✓':x.st===false?'✗':'○'}</span>`:`<input type="checkbox" data-nwc="${esc(x.k)}" ${x.st?'checked':''}>`}<span>${esc(x.t)}</span></label>`).join('')}</div>`;
 const knopf=`<div class="btns"><button class="ib" data-nwa="all">Nachweispläne erzeugen</button></div>`;
 // auf dem Planblatt nur, was zu diesem Nachweis gehört (AZ mit Prüfliste)
 if(only==='hw')return`<p class="sub"><b>Nachweis ${esc(INH.hw)}</b></p>`+P.hw;if(only)return`<p class="sub" style="margin-top:10px"><b>Nachweis ${esc(BL[only]?BL[only].name:'')}</b></p>`+(P[only]||'')+(only==='az'?P.be:'');
 return P.kopf+P.az+P.ga+P.kub+P.hang+P.bg+P.hw+P.be+knopf}
C.HOOKS.props.push(()=>C.viewMode==='nw'?nwPanel(null):undefined);
C.HOOKS.sheetProps=C.HOOKS.sheetProps||[];C.HOOKS.sheetProps.push(S=>S&&S.nw&&BL[S.nw]?nwPanel(S.nw):'');
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#props'))return;const s=S();
 if(t.dataset.nwc){s.be.ok[t.dataset.nwc]=t.checked;C.commit();C.renderProps();return}
 if(t.dataset.nwk){const [a,b]=t.dataset.nwk.split('.');if(b)s[a][b]=t.checked;else s[a]=t.checked;C.commit();C.renderProps();return}
 if(t.dataset.nwf){const k=t.dataset.nwf;if(k.startsWith('hw.')){const q=k.split('.');if(q[1]==='mass')s.hw.mass[+q[2]]=t.value;else s.hw[q[1]]=t.value;C.commit();C.renderProps();C.renderPlan();return}if(k.startsWith('zuk.')||k.startsWith('be.')){const [a,b]=k.split('.');s[a][b]=t.value;C.commit();C.renderProps();return}if(k==='bp'){s.bp=t.value===''?'':+t.value;s.bpH=t.value!=='';C.commit();C.renderProps();return}s[k]=k==='parz'||k==='hangM'?t.value:+t.value;if(k==='hangN')s.hangL=null;C.commit();C.renderProps()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-nwa]');if(!b)return;if(b.dataset.nwa==='all')makeAll();if(b.dataset.nwa==='csv')csv();if(b.dataset.nwa==='hw')hwLaden(true);if(b.dataset.nwa==='zuk'){if(CUR!=='azsit.A'||C.viewMode!=='nw')openNW('azsit.A');ZD=[];C.say('Zukauffläche: Ecken anklicken, Doppelklick oder Enter beendet.');requestAnimationFrame(()=>C.renderPlan())}if(b.dataset.nwa==='zukdel'){S().zuk.p=null;C.commit();C.renderPlan();C.renderProps()}});
// Prüfung: Ergebnisse der Nachweise in der Liste
/* ---------- Prüfliste «Baueingabe vollständig?» (Pläne + häufige Nachforderungen der Gemeinde) ---------- */
const num=v=>{const x=parseFloat(String(v==null?'':v).replace(/'/g,''));return isFinite(x)?x:null};
function zimmer(){const v=num(S().be.zimmer);if(v!=null)return{n:v,q:'von Hand'};const n=C.M.rooms.filter(r=>(r.nutz==='Wohnen'||r.nutz==='Schlafen')&&Math.abs(area(r.poly))>=6&&!/küche|bad|wc|dusche|reduit|keller|abstell|korridor|gang|entr|treppe|loggia|balkon|technik/i.test(r.name||'')).length;return{n,q:'Räume Wohnen/Schlafen im Modell'}}
// mod:velo3 Mehrfamilienhaus? Prüfung › Grundlagen (Gebäude), sonst Wohnungen (eingetippt oder Küchen im Modell), sonst Projektdaten (BAUZENTRO)
function mfh(){const g=C.gebArt();return{ja:g.mfh,whg:g.whg,q:g.q}}// ab 4 Wohneinheiten (BauV AG § 18), mod/pruefung.js
// mod:velo3 Hartflächen im Modell: Parkplätze, Veloabstellplätze, Schraffuren (Belag) und Terrassen ausserhalb der Räume im untersten Geschoss mit Terrain
function hartFl(){const M=C.M,inR=(q,lv)=>M.rooms.some(r=>r.lv===lv&&C.inPoly&&C.inPoly(q,r.poly)),cen=P=>[P.reduce((a,q)=>a+q[0],0)/P.length,P.reduce((a,q)=>a+q[1],0)/P.length];let A=0,n=0;
 for(const e of M.symb||[]){if(e.ab||!(e.s==='pp'||e.s==='velo'))continue;const G=C.SYMB&&C.SYMB.geoS(e);if(!G||!G.box||inR(cen(G.box),e.lv))continue;A+=Math.abs(area(G.box));n++}
 for(const e of M.zeich||[]){if(e.ab||e.t!=='schraff'||e.sch==='leer'||!e.pts||e.pts.length<3||inR(cen(e.pts),e.lv))continue;A+=Math.abs(area(e.pts));n++}
 return{A,n}}
function spielM(){return C.M.rooms.filter(r=>/spiel|aufenthalt/i.test(r.name||'')).reduce((a,r)=>a+Math.abs(area(r.poly)),0)}
function bePruef(){const s=S(),b=s.be,Z=zone(),A=azCalc(),T=atCalc(),G=GEL(),g=gel(),sh=C.sheets(),vs=sh.flatMap(q=>q.vps.map(v=>v.v)),L=C.M.levels,items=[];
 const it=(grp,k,t,st,q,auto=true)=>items.push({grp,k,t,st:auto?st:!!b.ok[k],q,auto});
 // Pläne vorhanden (BauV § 51)
 it('Pläne','sit','Situationsplan',vs.some(v=>v.startsWith('sit:')),'BauV § 51');
 L.forEach(l=>it('Pläne','l:'+l.id,'Grundriss '+l.name,vs.includes('l:'+l.id),'BauV § 51'));
 it('Pläne','schnitt','Schnitt',vs.some(v=>v.startsWith('s:')),'BauV § 51');
 const fa=['nord','ost','sued','west'].filter(f=>!vs.includes('a:'+f));it('Pläne','fass','Fassaden'+(fa.length&&fa.length<4?' (fehlt '+fa.map(f=>FASN[f]||f).join(', ')+')':''),!fa.length,'BauV § 51');
 it('Pläne','kanal','Kanalisationsplan',sh.some(q=>/kanal/i.test(q.name||'')),'SN 592 000');
 it('Pläne','umg','Umgebungsplan',sh.some(q=>/umgebung/i.test(q.name||'')),'BauV § 51');
 Object.keys(BL).forEach(k=>{if(k==='ga'&&!T)return;if(k==='hang'&&!hangCalc().lines.length)return;it('Pläne','nw:'+k,BL[k].nr+' '+BL[k].name,sh.some(q=>q.nw===k),'BauV § 51')});
 // Nachweise mit Zahlen
 // mod:velo3 Grünfläche aus dem Modell (Parzelle − Gebäude − Hartflächen), Eintippen übersteuert; nur wenn die BNO sie regelt
 const pa=parzA(),F=G&&G.footHull?G.footHull():[],geb=F.length>2?Math.abs(area(F)):0,frei=pa&&F.length>2?pa.A-geb:null,HF=hartFl(),gr0=num(b.gruen);
 if(Z.x.gruen&&(!Z.x.gruenZ||Z.x.gruenZ.includes(Z.p.zone))){const gq=Z.x.gruen,bz=Z.x.gruenBez==='parz'?(pa?pa.A:null):frei,gm=frei!=null?Math.max(0,frei-HF.A):null,gr=gr0!=null?gr0:gm;
  it('Nachweise','gruen','Grünfläche mind. '+Math.round(gq*100)+' % der '+(Z.x.gruenBez==='parz'?'Parzelle':'nicht überbauten Fläche')+(bz!=null?' (verlangt '+m2(bz*gq)+(gr!=null?', '+(gr0!=null?'eingetippt '+m2(gr):'im Modell '+m2(gr)+' = Parzelle − Gebäude − Hartflächen '+m2(HF.A))+'':'')+')':' – Parzelle fehlt'),gr==null||bz==null?null:gr>=bz*gq-1e-6,Z.x.gruenQ||'BNO')}
 // mod:velo3 Spiel- und Aufenthaltsfläche nur beim Mehrfamilienhaus (bzw. ab der Wohnungszahl der BNO)
 const MF=mfh();if(Z.x.spiel&&(Z.x.spielAb?MF.whg!=null&&MF.whg>=Z.x.spielAb:MF.ja)){const sq=Z.x.spiel,sp0=num(b.spiel),spm=spielM(),sp=sp0!=null?sp0:(spm>0?spm:null);
  it('Nachweise','spiel','Spiel- und Aufenthaltsfläche mind. '+Math.round(sq*100)+' % aGF, '+MF.q+' (verlangt '+m2(A.sum*sq)+(sp!=null?', '+(sp0!=null?'eingetippt ':'im Modell ')+m2(sp):'')+')',sp==null?null:sp>=A.sum*sq-1e-6,Z.x.spielQ||'BNO')}
 const zi=zimmer(),vm=C.velo3?C.velo3.count().n:0,ve=num(b.velo)!=null?num(b.velo):(vm>0?vm:null);/* mod:velo3 Veloplätze aus dem Modell (Veloabstellplatz), Eintippen übersteuert */if(C.parkfeld){const pc=C.parkfeld.count();if(pc.pw||pc.mr)it('Nachweise','ppz','Parkfelder im Modell: '+pc.pw+' PW'+(pc.mr?', '+pc.mr+' Motorrad':'')+' – Pflichtzahl nach BNO / SN 640 281 prüfen',null,'VSS 40 291',false)}/* mod:gefaelle6 Zählung Parkfelder */if(mfh().ja){it('Nachweise','velo','Veloplätze: 1 je Zimmer, alle vollen Zimmer, nicht nur Schlafzimmer (verlangt '+zi.n+(ve!=null?', geplant '+ve:'')+')',ve==null?null:ve>=zi.n,'VSS 640 065');if(ve!=null&&num(b.velo)==null){const L=items[items.length-1];L.t=L.t.replace('geplant '+ve,'im Modell '+ve)}}/* Velos nur beim MFH (Christian 21.12.2026) */
 const wh=num(b.whg),kl=num(b.klein)||0,ne=C.M.rooms.filter(r=>/keller|reduit|abstell/i.test(r.name||'')||r.nutz==='Abstellen').reduce((a,r)=>a+Math.abs(area(r.poly)),0),nv=wh!=null?(wh-kl)*8+kl*5:null;
 if(mfh().ja)it('Nachweise','neben','Nebenräume je Wohnung 8 m² (1–2 Zi. 5 m²), Keller und Reduit zusammen'+(nv!=null?' (verlangt '+m2(nv)+', im Modell '+m2(ne)+')':''),nv==null?null:ne>=nv-1e-6,'BauV § 36a Abs. 2');
 if(T)it('Nachweise','attika','Attika 60 % (Vollgeschoss inkl. Loggias, Balkone nur zweiseitig umschlossen nicht)',T.ok,'BauV § 25');
 // von Hand abhaken
 it('Abstände','pp','Parkfelder mind. 2.0 m von der Gemeindestrasse, sonst versetzen oder Ausnahmegesuch',null,'BauG § 111',false);
 it('Abstände','vordach','Vordach/Bauteile mind. 4.0 m von der Gemeindestrasse, sonst versetzen oder Ausnahmegesuch',null,'BauG § 111',false);
 it('Abstände','sicht','Sichtzone nach signalisiertem Tempo (Tempo 30: Sichtweite 25 m)',null,'VSS 640 273a',false);
 if(b.ews)it('Abstände','ews','Erdwärmesonde: Situation 1:500 mit vermassten Bohrungen, mind. 4.00 m zur Strasse, 0.50 m zum Nachbarn',null,'§ 18a ABauV',false);
 it('Abstände','profil','Bauprofile gestellt (Höhen, Umrisse, Dachneigung)',null,'BauV § 53',false);
 return items}
C.HOOKS.checks.push(()=>{const out=[];try{for(const x of bePruef()){if(x.st===true)continue;if(x.grp==='Pläne')out.push(['w','Fehlt für die Baueingabe: '+x.t+'.',null,x.q]);else if(x.auto&&x.st===false)out.push(['f','Baueingabe: '+x.t+' nicht erfüllt.',null,x.q]);else if(x.auto)out.push(['i','Baueingabe: '+x.t+(/Parzelle fehlt/.test(x.t)?' – Parzelle im Situationsplan zeichnen.':' – im Modell noch nichts gefunden; zeichnen oder rechts unter «Nachweise» eintippen.'),null,x.q])/* mod:velo3 */}}catch(e){}return out});
C.HOOKS.checks.push(()=>{const out=[];try{const A=azCalc(),T=atCalc(),Hc=hangCalc();
 // einzige AZ-Meldung der Prüfung (25.12.2026: mod/pruefung rechnete daneben ohne Abzüge und meldete eine Überschreitung)
 const azq=(A.Z.x&&A.Z.x.q?A.Z.x.q+'; ':'')+'BauV AG §§ 32, 33, 35',rz=A.rows.filter(r=>r.zaehlt).map(r=>r.l.name+' '+f2(r.g.agf)).join(', ');
 if(A.az==null)out.push(['i',`Nachweis AZ: keine Ausnützungsziffer für diese Zone (anrechenbar ${m2(A.sum)}).`,null,azq]);
 else if(!A.pa)out.push(['i',`Nachweis AZ nicht geprüft: Parzellenfläche fehlt (anrechenbar ${m2(A.sum)}, AZ ${A.az}).`,null,azq]);
 else out.push([A.sum>A.zul+1e-6?'f':'i',`Nachweis AZ: ${m2(A.sum)} von ${m2(A.zul)}${A.sum>A.zul+1e-6?' – überschritten':''} (AZ ${A.ist.toFixed(3)} bei ${m2(A.pa.A)}, zulässig ${A.az}${A.bon?' + Bonus '+Math.round(A.bon*100)+' %':''}; ${rz}).`,null,azq]);
 if(A.zmin!=null&&A.sum<A.zmin-1e-6)out.push(['f',`Mindestausnützung nicht erreicht: ${m2(A.sum)} < ${m2(A.zmin)} (AZ min. ${A.azMin}).`,null,A.Z.x.q||'BNO']);
 if(T){if(!T.ok)out.push(['f',`Attika ${m2(T.at.GF)} über 60 % des Vollgeschosses (${m2(T.max)}).`,null,'BauV AG § 25']);if(!T.rvOk)out.push(['w',`Attika nur ${f2(T.rv)} m zurückversetzt, verlangt auf einer Seite die Attikahöhe ${f2(T.h)} m.`,null,'BauV AG § 25 Abs. 1bis'])}
 if(Hc.mittel!=null&&Hc.R&&Hc.red)out.push(['i',`Hangneigung ${pct(Hc.mittel)}: zulässige Gesamthöhe ${f2(Hc.red)} m tiefer.`,null,Hc.Z.g.gemeinde+' '+Hc.Z.x.hangQ]);
}catch(e){}return out});
C.TOOLDEFS.push({name:'nachweisplaene_erzeugen',description:'Erzeugt die Baugesuch-Nachweispläne (AZ, GF Attika, kubische Berechnung, Hangneigung, Baugespann) als Planblätter aus dem Modell.',inputSchema:{type:'object',properties:{}},execute(){const m=makeAll();return C.ok?C.ok(m.length+' Nachweispläne erzeugt'):m.length+' Nachweispläne erzeugt'}});
/* ---------- Hochwasserschutznachweis (AGV, Version Dezember 2024; Vorbild 496) ----------
 Aus öffentlichen Karten: Gefahrenkarte Hochwasser (geodienste.ch, Modell der Kantone, WFS, CORS offen): Erhebungsgebiet und Intensität
 Wasser HQ100 (Jährlichkeit 30–100) und HQ300 (100–300) auf der Parzelle und 30 m darum («auf oder neben der Parzelle»);
 Gefährdungskarte Oberflächenabfluss (BAFU, wms.geo.admin.ch). Fliesstiefen in cm liefert der Aargau dort nicht: aus der Intensität
 (schwach < 0.5 m, mittel 0.5–2 m, stark > 2 m), obere Grenze als Vorschlag – wie BAUPERMO (src/app.js hwAuto).
 Was nur der Planer weiss, bleibt offen: bekannte Schäden (Gemeinde/AGV), Freibord (SIA 261/1, Fachperson), Massnahmen.
 Ergebnis wie Formular: HQ100 > 0 → Kap. 3 Hochwasserschutznachweis mit Plan Überschwemmungsschutz; HQ100 = 0 und HQ300 > 0 →
 Kap. 4 Selbstdeklaration; beides 0 → kein Nachweis. Plan Überschwemmungsschutz: Öffnungen in Aussenwänden, deren Brüstung/Schwelle
 unter Terrain + Schutzhöhe liegt, rot markiert. */
const HWI={schwach:1,mittel:2,stark:3},HWCM={0:'0',1:'50',2:'200',3:'300'},HWT={0:'0 cm',1:'bis 50 cm (Intensität schwach)',2:'bis 200 cm (Intensität mittel)',3:'über 200 cm (Intensität stark, Bauverbot prüfen)'};
const HWST={busy:false,msg:''},GKW='https://geodienste.ch/db/gefahrenkarten/deu';
function hwRing(){const g=gel();if(!(g.parz&&g.parz.length>2)||!g.o)return null;const a=(g.rot||0)*Math.PI/180;return g.parz.map(q=>[g.o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),g.o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)])}
const hwBB=(R,m)=>{const xs=R.map(q=>q[0]),ys=R.map(q=>q[1]);return[Math.min(...xs)-m,Math.min(...ys)-m,Math.max(...xs)+m,Math.max(...ys)+m]};
const inR=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
async function gkFeat(layer,bb,R){const u=`${GKW}?SERVICE=WFS&VERSION=1.1.0&REQUEST=GetFeature&TYPENAME=ms:${layer}&MAXFEATURES=200&BBOX=${bb.map(x=>x.toFixed(1)).join(',')},EPSG:2056`;
 const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);const d=new DOMParser().parseFromString(await r.text(),'text/xml');if(!d.documentElement||!/FeatureCollection/.test(d.documentElement.localName))throw new Error('keine Antwort');
 const st=Math.max(1,Math.sqrt((bb[2]-bb[0])*(bb[3]-bb[1])/6000)),pts=[];for(let x=bb[0];x<=bb[2];x+=st)for(let y=bb[1];y<=bb[3];y+=st)pts.push({p:[x,y],own:inR([x,y],R)});
 return[...d.getElementsByTagNameNS('*','featureMember')].map(m=>{const f=m.firstElementChild,o={};if(!f)return null;[...f.children].forEach(c=>{if(!/geometry|boundedBy/i.test(c.localName))o[c.localName]=c.textContent.trim()});
  const rings=[...f.getElementsByTagNameNS('*','posList')].map(pl=>{const v=pl.textContent.trim().split(/\s+/).map(Number),q=[];for(let i=0;i+1<v.length;i+=2)q.push([v[i],v[i+1]]);return q});
  const ins=p=>rings.reduce((c,rg)=>c!==inR(p,rg),false);let own=false,nb=false;for(const q of pts){if(own&&nb)break;if((q.own?!own:!nb)&&ins(q.p)){if(q.own)own=true;else nb=true}}return own||nb?{...o,own,nb}:null}).filter(Boolean)}
function oaHit(bb,R){return new Promise(res=>{const w=Math.min(300,Math.ceil((bb[2]-bb[0])/.5)),h=Math.min(300,Math.ceil((bb[3]-bb[1])/.5)),im=new Image();im.crossOrigin='anonymous';
 im.onload=()=>{try{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h).data;let own=0,nb=0;
  for(let i=0;i<d.length;i+=4){if(!(d[i+3]>120&&!(d[i]<40&&d[i+1]>140&&d[i+2]>220)))continue;const k=i/4,p=[bb[0]+((k%w)+.5)*(bb[2]-bb[0])/w,bb[3]-(Math.floor(k/w)+.5)*(bb[3]-bb[1])/h];if(inR(p,R))own++;else nb++}res({own:own>2,nb:nb>2})}catch(e){res(null)}};
 im.onerror=()=>res(null);im.src=hwWms('oa',bb,w,h)})}
function hwWms(k,bb,w,h){const B=bb.map(x=>x.toFixed(1)).join(',');return k==='oa'?`https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.bafu.gefaehrdungskarte-oberflaechenabfluss&STYLES=&CRS=EPSG:2056&BBOX=${B}&WIDTH=${w}&HEIGHT=${h}&FORMAT=image/png&TRANSPARENT=true`
 :`${GKW}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=intensitaet_wasser_jaehrlichkeit_30_100_jahre&STYLES=&CRS=EPSG:2056&BBOX=${B}&WIDTH=${w}&HEIGHT=${h}&FORMAT=image/png&TRANSPARENT=true`}
async function hwLaden(force){const R=hwRing();if(!R){HWST.msg='Zuerst die Parzelle mit Lage (LV95) laden.';C.renderProps();return}const h=S().hw;if(HWST.busy||(!force&&h.auto))return;
 HWST.busy=true;HWST.msg='Gefahrenkarte wird abgefragt …';C.renderProps();const bb=hwBB(R,30);
 try{const [eg,i1,i3,oa]=await Promise.all([gkFeat('erhebungsgebiet_gefahrenkartierung',bb,R),gkFeat('intensitaet_wasser_jaehrlichkeit_30_100_jahre',bb,R),gkFeat('intensitaet_wasser_jaehrlichkeit_100_300_jahre',bb,R),oaHit(bb,R)]);
  const iK=o=>HWI[String(o.intensitaetsklasse||o.intensitaet||'').toLowerCase()]||0,mx=L=>L.reduce((a,o)=>Math.max(a,iK(o)),0),wo=L=>{const m=mx(L);return m?(L.some(o=>iK(o)===m&&o.own)?'auf der Parzelle':'neben der Parzelle'):''};
  const d=new Date();h.auto={d:d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear(),inGk:eg.length>0,i100:mx(i1),i300:Math.max(mx(i3),mx(i1)),w100:wo(i1),w300:wo(i3.length?i3:i1),oa:oa?(oa.own?'auf der Parzelle':oa.nb?'neben der Parzelle':'nein'):null};
  HWST.msg='';C.commit()}catch(e){HWST.msg='Gefahrenkarte zurzeit nicht abrufbar ('+e.message+'). Bitte auf die-agv.ch/gk prüfen.'}
 HWST.busy=false;C.renderProps();C.renderPlan()}
C.HOOKS.refresh&&C.HOOKS.refresh.push(()=>{try{if(C.viewMode==='layout'&&(C.shCur()||{}).nw==='hw'&&!S().hw.auto&&!HWST.busy&&!HWST.msg)hwLaden(false)}catch(e){}});
const num0=v=>{const x=parseFloat(String(v));return isFinite(x)?x:null};
function hwErg(){const h=S().hw,A=h.auto,f1=num0(h.f100)!=null?num0(h.f100):A&&A.inGk?+HWCM[A.i100]:null,f3=num0(h.f300)!=null?num0(h.f300):A&&A.inGk?+HWCM[A.i300]:null,fr=num0(h.frei);
 const tF=(v,i,w,hand)=>v==null?'offen (Gefahrenkarte nicht abgefragt oder kein Erhebungsgebiet)':(hand?v+' cm (von Hand)':HWT[i]+(w?' – '+w:''));
 const t100=tF(f1,A&&A.i100,A&&A.w100,num0(h.f100)!=null),t300=tF(f3,A&&A.i300,A&&A.w300,num0(h.f300)!=null);
 const tSch=h.schaden==='ja'?'ja (Hinweis beilegen)':h.schaden==='nein'?'nein':'offen: Auskunft Gemeinde oder AGV';
 const tOa=!A||A.oa==null?'offen (nicht abgefragt)':A.oa==='nein'?'nein':'ja, '+A.oa+' – vor Ort prüfen, freiwillige Massnahmen empfohlen';
 let kind,kap,erg;if(f1==null){kind='offen';kap='Gefahreneinstufung';erg=A&&!A.inGk?'kein Erhebungsgebiet: Gefahrenhinweiskarte prüfen (Kap. 2.1.2)':'Gefahrenkarte abfragen'}
 else if(f1>0){kind='hwsn';kap='Kap. 3 Hochwasserschutznachweis';erg='HQ100 '+f1+' cm: Objektschutz mit Plan Überschwemmungsschutz, Eigentümer und Projektverfasser unterschreiben'}
 else if(f3>0){kind='sd';kap='Kap. 4 Selbstdeklaration';erg='HQ100 0 cm, HQ300 '+f3+' cm: Eigentümer unterschreibt die Selbstdeklaration'}
 else{kind='keine';kap='Keine Gefährdung';erg='HQ100 und HQ300 0 cm: kein Nachweis nach Kap. 3/4 nötig'}
 const sh=kind==='hwsn'&&fr!=null?f1+fr:null,ref=gel().ref,G=GEL(),k=hangKind();let base=null;
 try{const F=G&&G.footHull?G.footHull():[];if(k&&F.length){const z=F.map(q=>G.hAt(k,q)).filter(v=>v!=null);if(z.length)base=Math.min(...z)}}catch(e){}
 const tSh=sh==null?(kind==='hwsn'?'offen: Freibord fehlt (SIA 261/1, Fachperson)':'–'):sh+' cm über Terrain'+(base!=null?' = '+f2(base+sh/100)+' m ü. M. (tiefster Terrainpunkt am Gebäude '+f2(base)+')':'');
 return{a:A,f1,f3,fr,sh,kind,kap,erg,t100,t300,tSch,tOa,tSh,op:sh!=null?hwOeffnungen(sh/100):null}}
// Öffnungen in Aussenwänden des untersten Geschosses (und aller Geschosse unter Terrain + Schutzhöhe): Brüstung/Schwelle unter der Schutzhöhe
function hwOeffnungen(sh){const G=GEL(),k=hangKind(),ref=gel().ref||0,out=[];if(!G||!k)return out;
 for(const o of C.M.open||[]){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||!isAW(w))continue;const l=C.lvOf(w.lv);if(!l)continue;const I=C.infC.get(w.id)||C.info(w);if(!I)continue;const q=C.pt(I,o.t||0,0),t=G.hAt(k,q);if(t==null)continue;
  const ter=t-ref,uk=l.z+(+o.sill||0);if(uk<ter+sh-1e-6)out.push({o,q,lv:l.id,uk,ter,fehlt:ter+sh-uk})}return out}
function hwOver(lv,g){const E=hwErg();let o='';if(g.gf)o+=`<polygon points="${PLs(g.gf)}" fill="#1f6fd1" fill-opacity=".10" stroke="#1f6fd1" stroke-width="${C.lw(.5)}"/>`;
 (E.op||[]).filter(x=>x.lv===lv).forEach(x=>{const s=C.W2S(x.q),r=Math.max(5,C.T(1.6));o+=`<g data-nwhwop="${esc(x.o.id)}"><circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="${r}" fill="none" stroke="#d00" stroke-width="${C.lw(.5)}"/>`+txt([s[0]+r+2,s[1]-r],(x.o.kind==='tuer'?'Tür':'Fenster')+' '+Math.round(x.fehlt*100)+' cm unter Schutzhöhe',1.6,'fill="#d00" paint-order="stroke" stroke="#fff" stroke-width="2"')+'</g>'});
 const c=g.gf&&g.gf.length>2?(()=>{const Q=g.gf.map(q=>C.W2S(q));return[(Math.min(...Q.map(q=>q[0]))+Math.max(...Q.map(q=>q[0])))/2,Math.min(...Q.map(q=>q[1]))-C.T(9)]})():null;if(c)o+=txt(c,E.kind==='hwsn'?'Schutzhöhe '+(E.sh!=null?E.sh+' cm über Terrain':'offen'):E.kap,2.2,'text-anchor="middle" font-weight="700" fill="#1f6fd1" paint-order="stroke" stroke="#fff" stroke-width="3"');return`<g data-nw="hwp">${o}</g>`}
function hwKarte(art){const g=gel(),P=g.parz||[],R=hwRing();let o='';if(!R||P.length<3)return o;const bb=hwBB(R,30),w=Math.min(800,Math.round((bb[2]-bb[0])*4)),h=Math.round(w*(bb[3]-bb[1])/(bb[2]-bb[0]));
 const a=-(g.rot||0)*Math.PI/180,loc=E=>{const x=E[0]-g.o[0],y=E[1]-g.o[1];return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]},S0=C.W2S(loc([bb[0],bb[3]])),S1=C.W2S(loc([bb[2],bb[3]])),S2=C.W2S(loc([bb[0],bb[1]]));
 const m=[(S1[0]-S0[0])/w,(S1[1]-S0[1])/w,(S2[0]-S0[0])/h,(S2[1]-S0[1])/h,S0[0],S0[1]].map(v=>v.toFixed(4)).join(' ');
 o+=`<image data-nwhwk="${art}" href="${esc(hwWms(art==='hwoa'?'oa':'gk',bb,w,h))}" width="${w}" height="${h}" preserveAspectRatio="none" transform="matrix(${m})" opacity=".85"/>`;
 o+=`<polygon points="${PLs(P)}" fill="none" stroke="#d00" stroke-width="${C.lw(.7)}"/>`;const G=GEL(),F=G&&G.footHull?G.footHull():[];if(F.length>2)o+=`<polygon points="${PLs(F)}" fill="#bbb" fill-opacity=".7" stroke="#111" stroke-width="${C.lw(.35)}"/>`;
 const E=hwErg(),t=art==='hwoa'?'Oberflächenabfluss: '+E.tOa:'HQ100: '+E.t100;const c=C.W2S([Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1]))-6]);o+=txt(c,t,1.8,'fill="#333"');return o}
/* ---------- Nachweis Untergeschoss (IVHB 6.2, BauV AG § 23; Vorbild 496 Plan 004) ----------
 Je Fassadenabschnitt des Untergeschosses die Fläche zwischen massgebendem Terrain (Fassadenlinie) und OK fertiger Boden des Geschosses
 darüber, addiert und durch den Gebäudeumfang geteilt: höchstens 0.80 m. Abschnitte = Kanten des UG-Umrisses, fast gerade Kanten (< 8°) zusammen. */
const UGK=new Set();let UGC=null;
function ugCalc(){const L=lvs();if(L.length<2)return null;const ug=L[0];if(!(ug.z<-.3))return null;
 const g=gel(),G=GEL(),k=g.mass&&g.tp&&g.tp[g.mass]&&g.tp[g.mass].length>2?g.mass:hangKind();if(!G||!k)return null;
 UGK.add(ug.id);let geo;try{geo=levelGeo(ug.id)}finally{UGK.delete(ug.id)}const P0=geo&&geo.gf;if(!P0||P0.length<3)return null;
 const key=JSON.stringify([P0,L[1].z,k,(g.tp[k]||[]).length,(g.tp[k]||[]).reduce((s,q)=>s+q[0]*1.3+q[1]*.7+q[2],0),g.ref]);if(UGC&&UGC.key===key)return UGC.r;
 let P=P0.slice();if(area(P)<0)P.reverse();const n=P.length,dir=i=>{const d=sub(P[(i+1)%n],P[i]),l=len(d);return l?mul(d,1/l):[1,0]},SK=Math.sin(8*Math.PI/180);
 const knick=i=>{const a=dir((i-1+n)%n),b=dir(i);return Math.abs(a[0]*b[1]-a[1]*b[0])>SK||a[0]*b[0]+a[1]*b[1]<0};
 let st=0;for(let i=0;i<n;i++)if(knick(i)){st=i;break}
 const seg=[];let cur=[P[st]];for(let j=1;j<=n;j++){const i=(st+j)%n;cur.push(P[i]);if(j===n||knick(i)){seg.push(cur);cur=[P[i]]}}
 const zFB=L[1].z,ref=g.ref||0;
 const out=seg.map(pl=>{let Lg=0,A=0;const pr=[];for(let q=0;q+1<pl.length;q++){const a=pl[q],b=pl[q+1],l=len(sub(b,a)),m=Math.max(2,Math.ceil(l/.25));for(let t=0;t<=m;t++){if(q&&!t)continue;const p=add(a,mul(sub(b,a),t/m)),h=G.hAt(k,p);pr.push([Lg+l*t/m,h==null?null:h-ref])}Lg+=l}
  for(let i=1;i<pr.length;i++){const a=pr[i-1],b=pr[i];if(a[1]==null||b[1]==null)continue;A+=(b[0]-a[0])*(Math.max(0,zFB-a[1])+Math.max(0,zFB-b[1]))/2}return{pl,L:Lg,A,pr}}).filter(x=>x.L>.05);
 const A=out.reduce((s,x)=>s+x.A,0),Lt=out.reduce((s,x)=>s+x.L,0),m=Lt?A/Lt:0;
 const r={lv:ug.id,l:ug,zFB,seg:out,A,L:Lt,m,ok:m<=.80+1e-9,k,kn:{urs:'Terrain 1951 / ursprünglich',gew:'gewachsenes Terrain',neu:'neues Terrain'}[k]||k};UGC={key,r};return r}
function ugBox(i){const U=ugCalc(),x=U&&U.seg[i];if(!x)return[0,0,10,5];const z=x.pr.map(q=>q[1]).filter(v=>v!=null).concat([U.zFB,U.l.z]);return[-1,Math.min(...z)-1,x.L+1,Math.max(...z)+2]}
const L1n=()=>{const L=lvs();return L[1]?L[1].name:''};
function ugProf(i){const U=ugCalc(),x=U&&U.seg[i];if(!x)return'';const pr=x.pr.filter(q=>q[1]!=null),Z=U.zFB,W=C.W2S;let o='';
 const fl=pr.map(q=>[q[0],Math.min(q[1],Z)]),poly=fl.concat(pr.slice().reverse().map(q=>[q[0],Z]));o+=`<polygon points="${PLs(poly)}" fill="#7fb8b8" fill-opacity=".55" stroke="none"/>`;
 const b=W([x.L,Z]),c=W([0,U.l.z]),a=W([0,Z]);o+=`<rect x="${Math.min(c[0],b[0]).toFixed(1)}" y="${Math.min(b[1],c[1]).toFixed(1)}" width="${Math.abs(b[0]-c[0]).toFixed(1)}" height="${Math.abs(c[1]-b[1]).toFixed(1)}" fill="none" stroke="#111" stroke-width="${C.lw(.5)}"/>`;
 o+=`<line x1="${(a[0]-C.T(8)).toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${(b[0]+C.T(8)).toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.25)}" stroke-dasharray="${C.T(2)} ${C.T(1)}"/>`+txt([b[0]+C.T(9),b[1]],'OK FB '+L1n(),1.6);
 o+=`<polyline points="${PLs(pr)}" fill="none" stroke="#2a6f6f" stroke-width="${C.lw(.35)}" data-nwug="${i+1}"/>`;const lb=W([x.L*.5,Z]);o+=txt([lb[0],lb[1]-C.T(2)],f2(x.A)+' m²',2.2,'text-anchor="middle" fill="#2a6f6f" font-weight="700"');
 const e=W([x.L*.5,U.l.z]);o+=txt([e[0],e[1]+C.T(4.5)],f2(x.L)+' m',1.8,'text-anchor="middle"');return o}
function ugOver(lv){const U=ugCalc();if(!U||U.lv!==lv)return'';let o='';const P=levelGeo(lv).gf,c=P.reduce((a,q)=>add(a,mul(q,1/P.length)),[0,0]);
 U.seg.forEach((x,i)=>{o+=`<polyline points="${PLs(x.pl)}" fill="none" stroke="#1a9e3a" stroke-width="${C.lw(1)}"/>`;const j=Math.floor((x.pl.length-1)/2),m=x.pl[j],m1=x.pl[j+1]||m,h=mul(add(m,m1),.5),d=sub(m1,m),l=len(d)||1;let nn=[d[1]/l,-d[0]/l];if(len(sub(add(h,nn),c))<len(sub(h,c)))nn=mul(nn,-1);
  o+=txt(C.W2S(add(h,mul(nn,1.6))),'UG '+(i+1),2.6,'text-anchor="middle" font-weight="700" fill="#1a9e3a" paint-order="stroke" stroke="#fff" stroke-width="3"')});return`<g data-nw="ug">${o}</g>`}
C.NW={imNachweis:()=>!!NWR,ugCalc,zonen,bpT,hwErg,hwLaden,HWST,openBlatt,nwBlaetter,bePruef,zimmer,azCalc,atCalc,kubCalc,hangCalc,bgCalc,levelGeo,levelKind,makeAll,makeSheet,csv,openNW,S};
