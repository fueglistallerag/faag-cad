import {pcLaden} from './pcladen.js';
// mod:kanalisation – Kanalisationsplan aus dem Modell (Christian 26.12.2026: «Dies beginnt in den Nasszellen, von dort hat es
// Steigleitungen, welche bis ins UG gehen. Im UG gibt es einen Anschluss an die Kanalisation. Von dort wird es dann gesammelt und
// in einen Schacht geführt … Die Leitungen müssen immer mit Material, Durchmesser und Gefälle eingezeichnet werden. Bei den Schächten
// ist der Deckel, Einlauf, Auslauf, Sohle, Durchmesser Schacht, mit Konus, Tiefe gesamt. … mit einer Linie vorzeichnen, die korrekte
// Darstellung, Beschriftung, Vermassung kommt dann von CAD» und «Perfekt wäre es natürlich, wenn es die Leitungen automatisch erstellt»).
// Vorbild: Kanalisationsplan des Büros (Farben orange Schmutzwasser, cyan Regenwasser; «2 % PP 150 →»; Schachtkasten D/E/A/S/H).
// 1. Quellen: Apparate (WC, Dusche, Wanne, Lavabo, Küche) aus allen Geschossen, übereinander zu Fallsträngen gruppiert (FS 1, FS 2 …),
//    Strang an der nächsten Wand (Vorwand); Dachwasser aus den Fallrohren (C.huelle.pipes()).
// 2. Netz automatisch: Schmutzwasser unter der Bodenplatte rechtwinklig zum Hausaustritt, dort Einstiegschacht (ES) aussen;
//    Dachwasser im Ring 1 m vor der Fassade zum eigenen ES (Trennsystem) bzw. in den ES Schmutzwasser (Mischsystem, erst ausserhalb
//    des Gebäudes zusammen, SN 592 000). Grundstücksleitung zum Anschlusspunkt (Lage von Hand, sonst rot «offen»).
// 3. Linien von Hand (Werkzeug «Kanalleitung», M.kanal.lt) ersetzen das automatische Netz ihrer Art; Quellen hängen sich an.
// 4. Rechnung nach der Regeltabelle des Büros (cad/kanalisation/kanalisation-regeln-cad.json, SN 592 000:2012, Geberit): DU je Apparat,
//    Q = 0.5·√ΣDU, Regen Q = A·r·C (r 0.03, «2024 prüfen»), DN aus der Tabelle der Grundleitungen nach Gefälle, nie kleiner in
//    Fliessrichtung, Fallleitung mit WC mind. DN 100, Grundstücksleitung mind. DN 125 (Kanton AG, prüfen). Koten ab der Tiefe unter FB
//    (Annahme 0.85 m, prüfen), Gefälle in Fliessrichtung; Schacht D/E/A/S/H, Ø nach Tiefe und Einläufen (VSA 2012).
// 5. Grundrisse › «Kanalisation» (unterstes Geschoss mit Netz), Planblatt «Kanalisationsplan» 1:100, Prüfung (checks).
// Gezeichnet wird nur, was gerechnet ist; Annahmen stehen im Plan als «prüfen», Unbekanntes rot «offen».
const C=window.CAD,H=C.HOOKS;
H.vpx=H.vpx||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const f2=v=>(Math.round(v*100)/100).toFixed(2),esc=s=>C.esc(String(s??''));
let PC=null;H.start.push(()=>{pcLaden().then(x=>{PC=x;FP.k=null})});

/* ================= Regeln (Regeltabelle des Büros) ================= */
const DU={wc:2.0,du:0.6,wa:0.8,lv:0.5,ku:0.8,gs:0.8},KURZ={wc:'WC',du:'DU',wa:'BW',lv:'LAV',ku:'KÜ',gs:'GS'},ORD=['wc','du','wa','lv','ku','gs'];
const FALL=[[1,60],[9,70],[29,90],[64,100],[135,125],[361,150]];// Fallleitung, Eckabzweiger 88.5°, K 0.5 (Geberit Tab. 181)
const GEF=[1,1.5,2,2.5,3,3.5,4,4.5,5],QMAX={100:[4.2,5.1,5.9,6.7,7.3,7.9,8.4,8.9,9.4],125:[6.8,8.3,9.6,10.8,11.8,12.8,13.7,14.5,15.3],
 150:[12.8,15.7,18.2,20.3,22.3,24.1,25.8,27.3,28.8],200:[23.7,29.1,33.6,37.6,41.2,44.5,47.6,50.5,53.3],250:[44.9,55,63.6,71.1,77.9,84.2,90,95.5,100.7],
 300:[80.6,98.8,114.2,127.7,140,151.2,161.7,171.5,180.8]};// Grund-/Sammelleitungen l/s, h/d 0.7 (SN 592 000:2012, VSA)
const DNS=[100,125,150,200,250,300],R_SPENDE=.03,SCHACHT_DROP=.03,ES_MAX=40;
// Christian 26.12.2026: «Kanalisation gibt es leider nicht einen Standard. Je nach bestehender Kanalisationsleitung und Schächten muss die Höhe
// angepasst werden. Die Position vom Schacht zur Fassade ebenfalls.» → Startwerte; Schacht im Plan ziehen (es/esR), Abstand abst,
// Sohle der bestehenden Leitung zA/zAR (m ü. M.): Netz und Gefälle der Grundstücksleitung richten sich danach.
const KADEF={sys:'trenn',mat:'PP',gef:2,t0:.85,ueb:.8,abst:1,es:null,esR:null,zA:null,zAR:null,anschl:null,anschlR:null,lt:[],gem:null,gemdn:null,wl:[],zAq:''};// zAq: Quelle der Sohle/Deckel bestehend ('', 'Gemeinde', 'Geometer')
const K=()=>Object.assign({},KADEF,C.M.kanal||{});
const KS=()=>{if(!C.M.kanal)C.M.kanal={};if(!Array.isArray(C.M.kanal.lt))C.M.kanal.lt=[];return C.M.kanal};
function qmax(dn,g){const T=QMAX[dn];if(!T)return 0;const x=Math.max(1,Math.min(5,g));for(let i=1;i<GEF.length;i++)if(x<=GEF[i]){const k=(x-GEF[i-1])/(GEF[i]-GEF[i-1]);return T[i-1]+k*(T[i]-T[i-1])}return T[T.length-1]}
const dnFall=(du,wc)=>{let d=150;for(const [m,dn] of FALL)if(du<=m){d=dn;break}return wc?Math.max(100,d):d};
function esD(h,n){if(h<=.6)return .8;if(h<=1.5)return n>=3?1:.8;return 1}
const FARBE={s:'#e07b00',r:'#00a6d6',m:'#8e44ad',g:'#555'},NAME={s:'Schmutzwasser',r:'Regenwasser',m:'Mischabwasser',g:'Gemeindekanalisation'},
 KZ={s:'WAS',r:'WAR-R',m:'WA'},
 // Werkleitungen: Farben nach SIA-Merkblatt 2015 GEO405 (Wasser blau, Elektrizität rot, Telekommunikation/Kabelkommunikation grün, Gas ocker, Fernwärme orange)
 WL={wasser:{n:'Wasser',c:'#0000ff'},elektro:{n:'Elektra',c:'#ff0000'},swisscom:{n:'Swisscom',c:'#00a000'},upc:{n:'UPC',c:'#00a000',da:1},gas:{n:'Gas',c:'#b8860b'},fw:{n:'Fernwärme',c:'#ff8c00'}},WL4=['wasser','elektro','swisscom','upc'],
 farbe=a=>a&&a.startsWith('w:')?(WL[a.slice(2)]||{}).c||'#555':FARBE[a];// Kürzel der Leitungsart an der Linie (SIA 400 B.8.10.3)

/* ================= Zustand ================= */
const KA={an:false,vp:false,draw:null,art:'s',anschl:0,maus:null,hov:null,sel:null};
const L0=()=>C.M.levels[0];
const zeigen=lv=>{if(!C.M||!L0()||lv!==L0().id)return false;if(C.PRINTING)return KA.vp;return KA.an};

/* ================= Hausumriss am Boden ================= */
const FP={k:null,v:null};
function sauber(P0){let P=P0.slice();if(C.polyArea(P)<0)P.reverse();for(let ch=true;ch&&P.length>3;){ch=false;for(let i=0;i<P.length;i++){const a=P[(i+P.length-1)%P.length],b=P[i],c=P[(i+1)%P.length],u=nrm(sub(b,a));
 if(dist(b,c)<.03||Math.abs(u[0]*(c[1]-b[1])-u[1]*(c[0]-b[0]))<.004){P.splice(i,1);ch=true;break}}}return P}
const bodenLv=()=>{const L=C.M.levels.filter(l=>l.z<=.05);return(L.length?L:[L0()]).map(l=>l.id)};
function umriss(){const key=(C.tempo&&C.tempo.geoKey?C.tempo.geoKey():C.VER)+'|'+!!PC;if(FP.k===key)return FP.v;const lvs=bodenLv(),polys=[];
 for(const w of C.M.walls)if(lvs.includes(w.lv)&&!w.ab)try{C.wallPieces(w,(i,p)=>{if(p&&p.length>=3)polys.push(p)},{ganz:true})}catch(e){}
 for(const r of C.M.rooms)if(lvs.includes(r.lv)&&!r.ab&&r.nutz!=='Aussen'&&r.poly&&r.poly.length>=3)polys.push(r.poly);
 let F=null;const rd=v=>Math.round(v*1e4)/1e4,ring=p=>{const R=p.map(q=>[rd(q[0]),rd(q[1])]);R.push(R[0].slice());return[R]};
 if(PC&&polys.length)try{const U=PC.union(...polys.filter(p=>Math.abs(C.polyArea(p))>1e-4).map(ring));let ba=0;for(const P of U){const R=P[0].slice(0,-1),a=Math.abs(C.polyArea(R));if(a>ba){ba=a;F=R}}}catch(e){F=null}
 if(!F&&polys.length)F=C.hull2(polys.flat());if(F&&F.length>=3)F=sauber(F);else F=null;FP.k=key;FP.v=F;return F}
// Achsen des Hauses: längste Kante
function achsen(F){let u=[1,0],b=0;for(let i=0;i<F.length;i++){const d=sub(F[(i+1)%F.length],F[i]),l=len(d);if(l>b){b=l;u=nrm(d)}}return{u,v:[-u[1],u[0]]}}
// Umriss für den Ring ohne kleine Vorsprünge (< 30 cm, z. B. Kellerwand 911): sonst Zickzack mit 10-cm-Stücken
function glatt(P0){let P=P0.slice();for(let ch=true;ch&&P.length>3;){ch=false;for(let i=0;i<P.length;i++){const a=P[(i+P.length-1)%P.length],b=P[i],c=P[(i+1)%P.length];
 if((dist(a,b)<.3||dist(b,c)<.3)&&Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2<.06){P.splice(i,1);ch=true;break}}}return P}
// Ring im Abstand d vor dem Umriss (Umriss im Gegenuhrzeigersinn, aussen = rechts der Laufrichtung)
function versatz(R,d){const n=R.length,o=[];for(let i=0;i<n;i++){const a=R[(i+n-1)%n],b=R[i],c=R[(i+1)%n],e1=nrm(sub(b,a)),e2=nrm(sub(c,b)),n1=[e1[1],-e1[0]],n2=[e2[1],-e2[0]],m=nrm(add(n1,n2));o.push(add(b,mul(m,d/Math.max(dot(m,n1),.35))))}return o}
function aufRing(R,p){let best=null,s0=0;for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],d=sub(b,a),L=len(d)||1e-9,t=Math.max(0,Math.min(1,dot(sub(p,a),d)/(L*L))),q=add(a,mul(d,t)),e=dist(p,q);
 if(!best||e<best.e)best={e,q,i,s:s0+t*L};s0+=L}best.L=s0;return best}
function ringStueck(R,s1,s2){// Polylinie entlang des Rings von s1 nach s2 (vorwärts)
 const n=R.length,cum=[0];for(let i=0;i<n;i++)cum.push(cum[i]+dist(R[i],R[(i+1)%n]));const T=cum[n],at=s=>{s=((s%T)+T)%T;for(let i=0;i<n;i++)if(s<=cum[i+1]+1e-9){const k=(s-cum[i])/((cum[i+1]-cum[i])||1);return add(R[i],mul(sub(R[(i+1)%n],R[i]),k))}return R[0]};
 let a=((s1%T)+T)%T,b=((s2%T)+T)%T;if(b<a)b+=T;const P=[at(a)];for(let k=0;k<2*n;k++){const i=k%n,sv=cum[i]+(k>=n?T:0);if(sv>a+1e-6&&sv<b-1e-6)P.push(R[i].slice())}P.push(at(b));return P}
const imHaus=(F,p)=>!!F&&C.inPoly(p,F);
function nahAmUmriss(F,p){let best=null;for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length],d=sub(b,a),L=len(d)||1e-9,t=Math.max(0,Math.min(1,dot(sub(p,a),d)/(L*L))),q=add(a,mul(d,t)),e=dist(p,q);if(!best||e<best.e)best={e,q,n:nrm([d[1],-d[0]])}}return best}

/* ================= Höhen ================= */
function terrain(p){const G=C.GEL;try{if(G){const t=G.G().tp||{},k=['neu','gew','urs'].find(k=>(t[k]||[]).length);if(k){const h=G.hAt(k,p);if(h!=null&&isFinite(h))return{z:h-G.G().ref,ok:true}}}}catch(e){}
 const m=C.M.s50,ter=m&&m.ter;return{z:ter==='ann'?-.22:isFinite(+ter)?+ter:0,ok:false}}
function boden(p){// OK fertig Boden des untersten Geschosses über p
 const L=C.M.levels.slice().sort((a,b)=>a.z-b.z).filter(l=>l.z<=.05);for(const l of L)if(C.M.rooms.some(r=>r.lv===l.id&&!r.ab&&r.nutz!=='Aussen'&&r.poly&&C.inPoly(p,r.poly)))return{z:l.z,lv:l};
 const l=L.find(l=>l.z>-.05)||L[L.length-1]||L0();return{z:l.z,lv:l}}
const ref=()=>{try{const g=C.GEL&&C.GEL.G();return g&&isFinite(g.ref)?{v:+g.ref,prov:!!g.refProv}:null}catch(e){return null}};
const kote=z=>{const r=ref(),rel=Math.abs(z)<5e-4?'±0.00':(z>0?'+':'−')+f2(Math.abs(z));return r?f2(r.v+z)+'  '+rel:rel};

/* ================= Quellen ================= */
function naechsteWand(p,lvs){let best=null;for(const w of C.M.walls){if(!lvs.includes(w.lv)||w.ab||!w.a||!w.b)continue;const d=sub(w.b,w.a),L=len(d);if(L<.2)continue;const t=Math.max(0,Math.min(1,dot(sub(p,w.a),d)/(L*L))),q=add(w.a,mul(d,t)),e=dist(p,q);
 if(!best||e<best.e)best={e,q,w,n:nrm([-d[1],d[0]])}}return best}
// Vorwand (bad3: Wand mit w.vw, Achse in der Mitte): Fallstrang hinter dem WC in der Vorwand (Christian 26.12.2026)
function vorwand(p,lvs){let best=null;for(const w of C.M.walls){if(!w.vw||!lvs.includes(w.lv)||w.ab||!w.a||!w.b)continue;const d=sub(w.b,w.a),L=len(d);if(L<.2)continue;const m=Math.min(.1,L/4)/L,t=Math.max(m,Math.min(1-m,dot(sub(p,w.a),d)/(L*L))),q=add(w.a,mul(d,t)),e=dist(p,q);if(e<1.2&&(!best||e<best.e))best={e,q,w}}return best}
// Küchenzeile/Insel: Ablauf nur, wo Spüle oder Geschirrspüler steht (C.insel.ablauf, Weltkoordinaten); ohne Wasseranschluss kein Apparat.
// Insel: Anschluss im Boden an der Spüle, nicht an der nächsten Wand
const istInsel=e=>e.s==='herdinsel'||!!(C.moebel&&C.moebel.isI&&C.moebel.isI(e)),artOf=e=>e._art||C.raumname.art(e);
function apparate(){const out=[];for(const e of C.M.symb||[]){if(!e.p||e.ab)continue;const a=C.raumname.art(e);if(!DU[a])continue;
  if(a==='ku'&&C.insel&&C.insel.ablauf){let L=[];try{L=C.insel.ablauf(e)||[]}catch(x){L=[]}const isK=!!(C.moebel&&C.moebel.isK&&C.moebel.isK(e));
   if(L.length){for(const x of L)out.push({id:e.id+':'+x.art,p:x.p.slice(),lv:e.lv,_art:x.art==='geschirrspueler'?'gs':'ku',insel:istInsel(e)});continue}if(isK)continue}
  out.push(e)}return out}
function quellen(){const A=apparate(),n=A.length,par=A.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(dist(A[i].p,A[j].p)<=1.6)par[f(i)]=f(j);
 const G=new Map();A.forEach((e,i)=>{const k=f(i);if(!G.has(k))G.set(k,[]);G.get(k).push(e)});
 const lvZ=id=>{const l=C.lvOf(id);return l?l.z:0},FS=[];
 for(const g of G.values()){const cnt={};let du=0,mx=0;for(const e of g){const a=artOf(e);cnt[a]=(cnt[a]||0)+1;du+=DU[a];mx=Math.max(mx,DU[a])}
  const wc=g.find(e=>artOf(e)==='wc'),anker=wc||g.find(e=>e._art==='ku'),p0=anker?anker.p:mul(g.reduce((s,e)=>add(s,e.p),[0,0]),1/g.length),lvs=[...new Set(g.map(e=>e.lv))],W=naechsteWand(p0,lvs);
  let p=p0;const VW=vorwand(p0,lvs);if(VW)p=VW.q;else if(W&&W.e<1.5&&!g.some(e=>e.insel)){const t=(C.tw?C.tw(W.w):.2)||.2,sg=dot(sub(p0,W.q),W.n)>=0?1:-1;p=add(W.q,mul(W.n,sg*(t/2+.1)))}
  const top=lvs.map(id=>C.lvOf(id)).filter(Boolean).sort((a,b)=>b.z-a.z)[0];
  FS.push({k:'fs',p,vw:!!VW,du,mx,cnt,wc:!!wc,lvs,zTop:top?top.z+top.h:0,top:top?top.name:'',ids:g.map(e=>e.id)})}
 FS.sort((a,b)=>b.p[1]-a.p[1]||a.p[0]-b.p[0]);FS.forEach((s,i)=>{s.n=i+1;s.dn=dnFall(s.du,s.wc)});
 // Dachwasser: Fläche des Dachs (waagrecht) gleich auf die Fallrohre am Dach verteilt; Terrassen: Fläche offen
 const P=(C.huelle&&C.huelle.pipes?C.huelle.pipes():[]),dachP=P.filter(x=>x.g.via==='rinne'||x.g.via==='flachdach');let AD=0;
 try{const G=C.dachaufsicht&&C.dachaufsicht.geo();if(G&&G.D)AD=G.D.reduce((s,x)=>s+x.R.reduce((q,r)=>q+Math.abs(C.polyArea(r[0]))-r.slice(1).reduce((v,h)=>v+Math.abs(C.polyArea(h)),0),0),0)}catch(e){}
 const DW=P.map((x,i)=>{const dach=dachP.includes(x),A=isFinite(x.g.flaeche)?+x.g.flaeche:dach&&AD?AD/dachP.length:null;/* Fusspunkt: Verzug unter auskragender Platte (g.weg.p2), sonst Lage am Ablauf; Fläche je Fallrohr g.flaeche */return{k:'dw',n:i+1,p:((x.g.weg&&x.g.weg.p2)||x.g.p).slice(),id:x.e.id,via:x.g.via,innen:x.g.via==='innen',A,q:A!=null?A*R_SPENDE:0}});
 // Fallrohr, das auf einer Terrasse oder einem tieferen Dach endet (g.terr, Ende über dem Gelände): kein Anschluss an die Kanalisation,
 // seine Fläche geht an den nächsten Terrassenablauf, der bis zum Boden führt (911 Attikadach auf die Attikaterrasse, 26.12.2026)
 const amBoden=x=>!x.g.terr&&!(isFinite(x.g.zBot)&&x.g.zBot>1),D2=[];DW.forEach((d,i)=>{if(amBoden(P[i])){D2.push(d);return}d.auf=1});
 for(const d of DW.filter(d=>d.auf)){const z=D2.filter(x=>x.via==='terrasse'||x.via==='innen');const t=(z.length?z:D2).sort((a,b)=>dist(a.p,d.p)-dist(b.p,d.p))[0];if(t&&d.A!=null){t.A=(t.A||0)+d.A;t.q=t.A*R_SPENDE;(t.von=t.von||[]).push(d.id)}}
 D2.forEach((d,i)=>d.n=i+1);
 return{FS,DW:D2,AD}}

/* ================= Netz (automatisch oder von Hand) ================= */
// Rechtwinklig (Hausachsen) von p an den Baum; nur Ziele im Haus (unter der Bodenplatte)
// Anschluss mit 45° in Fliessrichtung: senkrecht auf die Leitung zu, das letzte Stück schräg (Christian 26.12.2026: «Fallstrang auch mit 45° in Hauptleitung»)
const SCHRAEG=.5,FASE=.3;function schraeg(p,a,b){const d=sub(b,a),L=len(d);if(L<.3)return null;const u=mul(d,1/L),n=[-u[1],u[0]],h=dot(sub(p,a),n),t=dot(sub(p,a),u);if(Math.abs(h)<.03)return null;
 const dl=Math.min(Math.abs(h),SCHRAEG),tq=t+dl;if(t<-.01||tq>L-.05)return null;const q=add(a,mul(u,tq)),c=sub(p,mul(n,Math.sign(h)*(Math.abs(h)-dl)));return dist(p,c)>.01?[p,c,q]:[p,q]}
function anBaum(p,segs,F,ax,erlaubt){let best=null;for(const s of segs){if(!erlaubt(s))continue;const d=sub(s.b,s.a),L2=dot(d,d)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,s.a),d)/L2)),q=add(s.a,mul(d,t));
  const du=dot(sub(q,p),ax.u),dv=dot(sub(q,p),ax.v);let wege;const sw=schraeg(p,s.a,s.b);if(sw)wege=[sw];else if(Math.abs(du)<.02||Math.abs(dv)<.02)wege=[[p,q]];else{const c1=add(p,mul(ax.u,du)),c2=add(p,mul(ax.v,dv));wege=[[p,c1,q],[p,c2,q]];
   // über Eck auf eine Leitung: zuerst rechtwinklig bis vor die Leitung, dann 45°
   for(const c of [c1,c2]){const w2=schraeg(c,s.a,s.b);if(w2)wege.push([p,...w2])}}
  for(const W of wege){let aus=0;for(let i=0;i+1<W.length;i++){const m=mul(add(W[i],W[i+1]),.5);if(F&&!C.inPoly(m,F))aus+=10}const c=W.reduce((s,x,i)=>i?s+dist(W[i-1],x):0,0)+aus;if(!best||c<best.c)best={c,W}}}
 return best?best.W:null}
// Schmutzwasser direkt: der entfernteste Fallstrang gerade zum Schacht (Hauptleitung), jeder weitere auf dem kürzesten Weg in eine
// bestehende Leitung, Einmündung höchstens 45° in Fliessrichtung. Kosten = Länge + 1 m je Bogen; eine gerade Linie hat keinen Bogen,
// zwei Stücke (rechtwinklig, dann 45°) einen. Unter der Bodenplatte bleiben (Strecke ganz im Haus, nur die Hauptleitung tritt aus).
const BOGEN=3;function imF(F,a,b){if(!F)return true;for(let t=.1;t<.95;t+=.1)if(!C.inPoly(add(a,mul(sub(b,a),t)),F))return false;return true}
function direkt(FS,F,ES,X){if(!FS.length||!F)return null;const ord=FS.slice().sort((a,b)=>dist(b.p,ES)-dist(a.p,ES)),seg=[];
 const p0=ord[0].p;{const n=20;let raus=-1;for(let i=1;i<=n;i++){const q=add(p0,mul(sub(ES,p0),i/n));if(!C.inPoly(q,F)){if(raus<0)raus=i}else if(raus>=0)return null}if(raus<0&&C.inPoly(ES,F))return null}// Hauptleitung muss einmal austreten
 seg.push({a:p0,b:ES,art:'s'});
 for(const fs of ord.slice(1)){const p=fs.p;let best=null;const tryW=(W,c)=>{if(!best||c<best.c)best={W,c}};
  for(const g of seg){const d=sub(g.b,g.a),L=len(d);if(L<.2)continue;const u=mul(d,1/L),n=[-u[1],u[0]],h=dot(sub(p,g.a),n),t=dot(sub(p,g.a),u);
   // gerade, 45° zur Fliessrichtung (kürzeste zulässige gerade Einmündung); weiter unten auch flacher
   for(const tq of [t+Math.abs(h),t+Math.abs(h)*1.5,t+Math.abs(h)*2.5]){if(tq<.05||tq>L-.05)continue;const q=add(g.a,mul(u,tq));if(dist(p,q)<.05||!C.inPoly(q,F))continue;
    if(imF(F,p,q))tryW([p,q],dist(p,q))}
   // rechtwinklig, dann 45°
   const sw=schraeg(p,g.a,g.b);if(sw&&sw.every((x,i)=>!i||imF(F,sw[i-1],x)))tryW(sw,sw.reduce((s2,x,i)=>i?s2+dist(sw[i-1],x):0,0)+BOGEN*(sw.length-2))}
  // direkt in den Schacht (eigener Einlauf)
  {const W=[p,ES];tryW(W,dist(p,ES)+2)}
  if(!best)return null;for(let i=0;i+1<best.W.length;i++)seg.push({a:best.W[i],b:best.W[i+1],art:'s'})}
 // Tritt eine Leitung aus dem Teil ohne Keller in den Keller, geht sie an der Kellerwand senkrecht hinunter (Fallleitung an der Wand, nie frei im Raum;
 // Coordinator 26.12.2026: «An der Decke bis zur Wand, dort senkrecht hinunter, dann als Grundleitung unter der Bodenplatte weiter»)
 const out=[],t0=+K().t0||.85;X.falls=[];for(const g of seg){const zb=t=>boden(add(g.a,mul(sub(g.b,g.a),t))).z,L=dist(g.a,g.b),n=Math.max(4,Math.ceil(L/.05));let a=g.a,prev=zb(0),t1=0;
  for(let i=1;i<=n;i++){const t=i/n,z=zb(t);if(prev-z>.5){let lo=(i-1)/n,hi=t;for(let j=0;j<12;j++){const m=(lo+hi)/2;if(prev-zb(m)>.5)hi=m;else lo=m}const c=add(g.a,mul(sub(g.b,g.a),hi));
    if(dist(a,c)>.02){out.push({a,b:c,art:'s'});a=c}X.falls.push({p:c.slice(),z:z-t0})}prev=z}
  out.push({a,b:g.b,art:'s'})}
 return out}
function auto(Q,F,X){const k=K(),ax=F?achsen(F):{u:[1,0],v:[0,1]},R=F?versatz(glatt(F),Math.max(.3,+k.abst||1)):null,out=[];
 // Anschlusspunkt: von Hand oder vorläufig 4 m vor der längsten Südseite («offen»)
 let Aq=k.anschl,offen=!Aq;const GP=k.gem&&k.gem.P&&k.gem.P.length>1?k.gem.P:null;X.gem=GP;
 // bestehende Gemeindeleitung eingegeben: Anschluss am nächsten Punkt der Leitung (fix, nicht ziehbar)
 if(!Aq&&GP&&F){const c=mul(F.reduce((s,q)=>add(s,q),[0,0]),1/F.length);let b=null;for(let i=0;i+1<GP.length;i++){const a=GP[i],d=sub(GP[i+1],a),t=Math.max(0,Math.min(1,dot(sub(c,a),d)/(dot(d,d)||1e-12))),q=add(a,mul(d,t)),e=dist(c,q);if(!b||e<b.e)b={e,q}}Aq=b.q;offen=false;X.gemAuto=true}
 if(!Aq){if(F){let b=null;for(let i=0;i<F.length;i++){const a=F[i],c=F[(i+1)%F.length],d=sub(c,a),n=nrm([d[1],-d[0]]),w=len(d)*(.5-n[1]);if(!b||w>b.w)b={w,p:add(mul(add(a,c),.5),mul(n,4))}}Aq=b.p}else Aq=[0,-4]}
 const sS=R?aufRing(R,k.es||Aq):null,ES=k.es?k.es.slice():sS?sS.q:Aq;X.ES=ES;X.esHand=!!k.es;X.Aq=Aq;X.offen=offen;X.R=R;
 // Schmutzwasser: Hausaustritt → Baum unter der Bodenplatte
 if(Q.FS.length){const ex=F?nahAmUmriss(F,ES).q:ES,segs=[{a:ex,b:ES,art:'s',aus:1}];
  const D=direkt(Q.FS,F,ES,X);if(D)out.push(...D);// kurze Leitungen, wenig Bögen (Christian 26.12.2026: «Ziel kurze Leitungen, möglichst wenig Bögen»)
  else{for(const s of Q.FS.slice().sort((a,b)=>dist(a.p,ex)-dist(b.p,ex))){const W=anBaum(s.p,segs,F,ax,g=>!g.aus)||anBaum(s.p,segs,F,ax,()=>true);if(W)for(let i=0;i+1<W.length;i++)if(dist(W[i],W[i+1])>.01)segs.push({a:W[i],b:W[i+1],art:'s'})}
   out.push(...segs)}}
 // Regenwasser: im Ring zum ES (Trennsystem eigener ES 1.5 m daneben, Mischsystem in den ES Schmutzwasser)
 const DW=Q.DW;if(DW.length){let ER=ES,sR=sS;if(k.sys!=='misch'&&R&&Q.FS.length){if(k.esR){sR=aufRing(R,k.esR);ER=k.esR.slice()}else{sR=aufRing(R,ringStueck(R,sS.s,sS.s+1.5).pop());ER=sR.q}}X.ER=ER;
  if(R&&dist(sR.q,ER)>.02)out.push({a:sR.q,b:ER,art:'r'});// Schacht von Hand neben dem Ring: Stich vom Ring
  if(R){const T=sR.L;for(const d of DW){const pr=aufRing(R,d.p);let ds=pr.s-sR.s;ds=((ds%T)+T)%T;
    let W=ds<=T/2?ringStueck(R,sR.s,pr.s).reverse():ringStueck(R,pr.s,sR.s);// W fliesst vom Fallrohr zum Schacht
    const sw=W.length>1&&dist(d.p,pr.q)>.03?schraeg(d.p,W[0],W[1]):null;if(sw){for(let i=0;i+1<sw.length;i++)out.push({a:sw[i],b:sw[i+1],art:'r'});W=[sw[sw.length-1],...W.slice(1)]}else if(dist(d.p,pr.q)>.01)out.push({a:d.p,b:pr.q,art:'r'});
    for(let i=0;i+1<W.length;i++)if(dist(W[i],W[i+1])>.01)out.push({a:W[i],b:W[i+1],art:'r'})}}
  else for(const d of DW)out.push({a:d.p,b:ER,art:'r'})
  // Trennsystem: Regenwasser nie durch den Schmutzwasserschacht (Coordinator 26.12.2026); mit Abstand aussen daran vorbei, Ein- und Ausschwenken ≤ 45°
  if(k.sys!=='misch'&&Q.FS.length&&ES){const clr=.8,cen=F?mul(F.reduce((s2,q)=>add(s2,q),[0,0]),1/F.length):null;for(let i=out.length-1;i>=0;i--){const g=out[i];if(g.art!=='r')continue;const d=sub(g.b,g.a),L=len(d);if(L<.1)continue;const u=mul(d,1/L),t=dot(sub(ES,g.a),u);if(t<-.05||t>L+.05)continue;
    const f=add(g.a,mul(u,Math.max(0,Math.min(L,t))));if(dist(f,ES)>=clr)continue;let n=[-u[1],u[0]];if(cen&&dot(sub(f,cen),n)<0)n=mul(n,-1);const off=clr+.1-Math.max(0,dot(sub(f,ES),n)),
     t1=Math.max(0,t-off-.1),t2=Math.min(L,t+off+.1),P=[g.a,add(add(g.a,mul(u,t1)),[0,0]),add(add(g.a,mul(u,Math.max(t1,t-.1))),mul(n,off)),add(add(g.a,mul(u,Math.min(t2,t+.1))),mul(n,off)),add(g.a,mul(u,t2)),g.b].filter((q,j,A)=>!j||dist(q,A[j-1])>.02);
    out.splice(i,1,...P.slice(1).map((q,j)=>({a:P[j],b:q,art:'r',umg:1})))}}}
 return out}
// Linien von Hand (M.kanal.lt: {id,art:'s'|'r',P}) als Strecken
const handSegs=art=>(K().lt||[]).filter(l=>l.art===art&&l.P&&l.P.length>1).flatMap(l=>l.P.slice(1).map((q,i)=>({a:l.P[i],b:q,art,hand:l.id})));

/* ================= Graph, Abfluss, DN, Koten ================= */
function rechnen(){const key=[C.VER,C.tempo&&C.tempo.geoKey?C.tempo.geoKey():'',!!PC,JSON.stringify(C.M.kanal||{})].join('|');if(RC.k===key)return RC.v;
 const k=K(),F=umriss(),Q=quellen(),X={},A=auto(Q,F,X),W=[];
 const segs=[];for(const art of ['s','r']){const h=handSegs(art);segs.push(...(h.length?h:A.filter(s=>s.art===art)))}
 if(!Q.FS.length&&!Q.DW.length&&!segs.length){RC.k=key;RC.v=null;return null}
 // Knoten zusammenführen, Strecken an Knoten teilen
 const N=[],knoten=(p,art)=>{for(let i=0;i<N.length;i++)if(N[i].art===art&&dist(N[i].p,p)<.03)return i;N.push({p:p.slice(),art,src:[],in:[],out:null});return N.length-1};
 let E=[];for(const s of segs){const a=knoten(s.a,s.art),b=knoten(s.b,s.art);if(a!==b)E.push({a,b,art:s.art,hand:s.hand})}
 // Quellen anhängen: am Knoten, sonst an die nächste Strecke (gerade Leitung, «von Hand» bleibt sichtbar)
 const haengen=(s,art)=>{let best=null;for(let i=0;i<N.length;i++)if(N[i].art===art){const e=dist(N[i].p,s.p);if(!best||e<best.e)best={e,i}}
  if(best&&best.e<.05){N[best.i].src.push(s);return}let bs=null;for(const e of E){if(e.art!==art)continue;const a=N[e.a].p,b=N[e.b].p,d=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(s.p,a),d)/(dot(d,d)||1e-12))),q=add(a,mul(d,t)),dd=dist(s.p,q);if(!bs||dd<bs.dd)bs={dd,q,e}}
  if(!bs){const i=knoten(s.p,art);N[i].src.push(s);return}const i=knoten(s.p,art);N[i].src.push(s);
  {const zi=art==='s'?X.ES:(X.ER||X.ES),[a,b]=dist(N[bs.e.a].p,zi)<dist(N[bs.e.b].p,zi)?[N[bs.e.b].p,N[bs.e.a].p]:[N[bs.e.a].p,N[bs.e.b].p],sw=zi?schraeg(s.p,a,b):null;
   if(sw){let v=i;for(let m=1;m<sw.length;m++){const w=knoten(sw[m],art);if(w!==v)E.push({a:v,b:w,art,auto:1});v=w}return}}
  const j=knoten(bs.q,art);if(i!==j)E.push({a:i,b:j,art,auto:1})};
 for(const s of Q.FS)haengen(s,'s');for(const d of Q.DW)haengen(d,'r');
 for(let ch=true;ch;){ch=false;for(const e of E){const a=N[e.a].p,b=N[e.b].p,d=sub(b,a),L2=dot(d,d);for(let i=0;i<N.length;i++){if(i===e.a||i===e.b||N[i].art!==e.art)continue;const t=dot(sub(N[i].p,a),d)/L2;if(t<=.001||t>=.999)continue;
  if(dist(add(a,mul(d,t)),N[i].p)<.03){E=E.filter(x=>x!==e);E.push({a:e.a,b:i,art:e.art,hand:e.hand},{a:i,b:e.b,art:e.art,hand:e.hand});ch=true;break}}if(ch)break}}
 {const seen=new Set();E=E.filter(e=>{const k=e.art+(e.a<e.b?e.a+'-'+e.b:e.b+'-'+e.a);if(seen.has(k))return false;seen.add(k);return true})}// doppelte Strecken (Ringstücke übereinander)
 // Richtungswechsel 50°–150° als zwei Bogen (90° = 2 × 45°, Christian 26.12.2026: «Ecken 2x45° Bogen»), nicht am Schacht und nicht an einer Quelle
 {const fest=[X.ES,X.ER,k.es,k.esR].filter(Boolean);for(let i=0,n0=N.length;i<n0;i++){const nd=N[i];if(fest.some(q=>dist(q,nd.p)<.05))continue;const es=E.filter(e=>e.a===i||e.b===i);if(es.length!==2)continue;
  const o=es.map(e=>N[e.a===i?e.b:e.a].p),L1=dist(o[0],nd.p),L2=dist(o[1],nd.p);if(L1<.1||L2<.1)continue;const u1=mul(sub(o[0],nd.p),1/L1),u2=mul(sub(o[1],nd.p),1/L2),wk=Math.acos(Math.max(-1,Math.min(1,dot(u1,u2))))*180/Math.PI,dreh=180-wk;
  if(dreh<50||dreh>150)continue;const r=Math.min(FASE,.4*L1,.4*L2),p1=add(nd.p,mul(u1,r)),p2=add(nd.p,mul(u2,r));N.push({p:p1,art:nd.art,src:[],in:[],out:null,fase:1},{p:p2,art:nd.art,src:[],in:[],out:null,fase:1});const j1=N.length-2,j2=N.length-1;
  for(const [e,j] of [[es[0],j1],[es[1],j2]]){if(e.a===i)e.a=j;else e.b=j}if(nd.src.length){/* Fallstrang genau auf der Ecke: Bogen bleibt, der Strang mündet in der Bogenmitte (unter dem Kreis) */const m=N.length;N.push({p:mul(add(p1,p2),.5),art:nd.art,src:[],in:[],out:null,fase:1});E.push({a:j1,b:m,art:nd.art,bogen:1},{a:m,b:j2,art:nd.art,bogen:1},{a:i,b:m,art:nd.art,stich:1})}
  else{E.push({a:j1,b:j2,art:nd.art,hand:es[0].hand||es[1].hand,bogen:1});nd.leer=1}}}
 // Wurzel je Art: Schacht aussen; Mischsystem: Regen endet im ES Schmutzwasser
 const wurzel=art=>{const cand=N.map((n,i)=>({n,i})).filter(x=>x.n.art===art&&!x.n.leer);if(!cand.length)return -1;const ziel=art==='s'?X.ES:(X.ER||X.ES);
  const aus=cand.filter(x=>!imHaus(F,x.n.p));return(aus.length?aus:cand).sort((a,b)=>dist(a.n.p,ziel)-dist(b.n.p,ziel))[0].i};
 const RT={s:wurzel('s'),r:wurzel('r')},ord=[];
 const bfs=()=>{ord.length=0;for(const n of N){n.in=[];n.out=null}for(const e of E){delete e.dn;delete e.up}
  for(const art of ['s','r']){const r=RT[art];if(r<0)continue;const seen=new Set([r]),qq=[r];while(qq.length){const i=qq.shift();ord.push(i);for(const e of E){const j=e.a===i?e.b:e.b===i?e.a:-1;if(j<0||seen.has(j))continue;seen.add(j);N[j].out=e;e.dn=i;e.up=j;N[i].in.push(e);qq.push(j)}}}};
 bfs();
 // Abzweig mit 45° in Fliessrichtung: kommt eine Leitung quer (> 46°) in eine durchgehende, wird ihr letztes Stück schräg nach unten geführt (Christian 26.12.2026)
 {let neu=false;const dir=(a,b)=>nrm(sub(N[b].p,N[a].p));for(const i of ord.slice()){const n=N[i],o=n.out;if(!o||n.sch||n.in.length<2||[X.ES,X.ER].some(q=>q&&dist(q,n.p)<.05))continue;const od=dir(i,o.dn),Lo=dist(n.p,N[o.dn].p);
   const ws=n.in.map(e=>({e,w:Math.acos(Math.max(-1,Math.min(1,dot(dir(e.up,i),od))))*180/Math.PI})).sort((x,y)=>x.w-y.w);let mid=null;
   for(const {e,w} of ws.slice(1)){if(w<=46||w>=150)continue;const Le=dist(N[e.up].p,n.p),dl=Math.min(SCHRAEG,.4*Le,.4*Lo);if(dl<.1)continue;
    if(mid===null){mid=N.length;N.push({p:add(n.p,mul(od,dl)),art:n.art,src:[],in:[],out:null});const j=o.dn;E=E.filter(x=>x!==o);E.push({a:i,b:mid,art:o.art,hand:o.hand},{a:mid,b:j,art:o.art,hand:o.hand})}
    const c=N.length;N.push({p:add(n.p,mul(dir(i,e.up),dl)),art:n.art,src:[],in:[],out:null});if(e.a===i)e.a=c;else e.b=c;E.push({a:c,b:mid,art:n.art,hand:e.hand,bogen:1});neu=true}}
  if(neu)bfs()}
 // Strecke, deren beide Enden schon am Netz sind (Ring an kleinen Hausvorsprüngen doppelt, 911 Kellertreppe 26.12.2026): überzählig, nicht «abgehängt»
 {const am=new Set(ord);for(const e of E)if(e.dn===undefined){if(am.has(e.a)&&am.has(e.b))e.red=1;else W.push(['w','Kanalisation: '+(e.hand?'gezeichnete ':'')+'Leitung '+NAME[e.art]+' hängt nicht am Netz.'])}}
 // Abfluss von oben nach unten
 const RE=ord.slice().reverse();for(const i of RE){const n=N[i];n.du=0;n.mx=0;n.qr=0;n.wc=false;n.fh=0;n.dnU=0;
  for(const s of n.src){if(s.k==='fs'){n.du+=s.du;n.mx=Math.max(n.mx,s.mx);n.wc=n.wc||s.wc;n.fh=Math.max(n.fh,s.zTop-L0().z);n.dnU=Math.max(n.dnU,s.dn)}else{n.qr+=s.q;n.dnU=Math.max(n.dnU,90)}}
  for(const e of n.in){const u=N[e.up];n.du+=u.du;n.mx=Math.max(n.mx,u.mx);n.qr+=u.qr;n.wc=n.wc||u.wc;n.fh=Math.max(n.fh,u.fh);n.dnU=Math.max(n.dnU,e.DN||0)}
  const e=n.out;if(e){const qw=n.du>0?Math.max(.5*Math.sqrt(n.du),n.mx):0;e.q=(e.art==='s'?qw:n.qr);e.L=dist(N[e.a].p,N[e.b].p);e.gef=k.gef;const min=e.art==='s'&&n.fh>=10?125:100;
   let dn=DNS.find(d=>d>=Math.max(min,n.dnU)&&qmax(d,e.gef)>=e.q)||300;e.DN=dn;e.voll=qmax(dn,e.gef)?e.q/qmax(dn,e.gef):0;e.aus=!imHaus(F,mul(add(N[e.a].p,N[e.b].p),.5))}}
 // Schächte: Wurzeln aussen, Zusammenschlüsse aussen, alle 40 m
 for(const art of ['s','r']){const r=RT[art];if(r>=0&&!imHaus(F,N[r].p))N[r].sch='ES'}
 for(const n of N)if(!n.sch&&n.in.length>=2&&!imHaus(F,n.p)&&n.art==='s')n.sch='ES';
 {const lauf=new Map();for(const i of ord){const n=N[i];const e=n.out;let d=0;if(e){const dn=N[e.dn];d=(lauf.get(e.dn)||0)+e.L;if(dn.sch)d=e.L}lauf.set(i,n.sch?0:d);if(d>ES_MAX&&!imHaus(F,n.p)){n.sch='ES';lauf.set(i,0)}}}
 // Koten: Anfang Tiefe unter FB bzw. Überdeckung, dann in Fliessrichtung mit Gefälle
 for(const i of RE){const n=N[i];let z0=null;for(const s of n.src){const zs=s.k==='fs'?boden(s.p).z-k.t0:terrain(s.p).z-k.ueb-.11;z0=z0==null?zs:Math.min(z0,zs)}
  n.E=n.in.map(e=>({e,z:N[e.up].z-e.L*e.gef/100}));let z=z0;for(const x of n.E)z=z==null?x.z:Math.min(z,x.z);if(z==null)z=imHaus(F,n.p)?boden(n.p).z-k.t0:terrain(n.p).z-k.ueb-.11;
  if(n.sch&&n.E.length)z=Math.min(...n.E.map(x=>x.z))-SCHACHT_DROP;n.z=z;
  {const fa=(X.falls||[]).find(f=>dist(f.p,n.p)<.03);if(fa&&!n.sch&&n.E.length)z=Math.min(z,fa.z);n.z=z}
  // Höhensprung > 30 cm an einer Einmündung (Strang aus dem Teil ohne Keller in die Grundleitung unter dem UG): Fallleitung, im Plan angeschrieben
  n.ab=n.sch||!imHaus(F,n.p)?[]:n.E.filter(x=>x.z-z>.3).map(x=>({e:x.e,von:x.z,bis:z}));
  if(n.sch){const t=terrain(n.p);n.D=t.z;n.Dok=t.ok;n.H=n.D-n.z;n.dm=esD(n.H,n.E.length);if(n.H>1.2)n.steig=true}}
 // Leitung über dem Boden des Geschosses darunter (z. B. Strang aus dem Teil ohne Keller über dem Keller): an der Decke geführt, nicht unter der Bodenplatte
 for(const e of E){if(e.dn===undefined||e.red)continue;const zu=N[e.up].z,ze=zu-(e.L||0)*(e.gef||0)/100,m=mul(add(N[e.a].p,N[e.b].p),.5),b=boden(m);e.decke=!!b&&Math.min(zu,ze)>b.z-.15&&imHaus(F,m)}
 // Mischsystem: Regen endet im ES Schmutzwasser: dort einordnen
 if(k.sys==='misch'&&RT.r>=0&&RT.s>=0){const ns=N[RT.s],nr=N[RT.r];if(dist(ns.p,nr.p)<.05){nr.sch=null;ns.Ezu=nr;ns.z=Math.min(ns.z,nr.z-SCHACHT_DROP);ns.H=ns.D-ns.z;ns.dm=esD(ns.H,(ns.E||[]).length+1)}}
 // Grundstücksleitung zum Anschlusspunkt
 const GL=[];const gl=(art,from,to)=>{if(!from||!to||dist(from.p,to)<.05)return;const n=from,qw=n.du>0?Math.max(.5*Math.sqrt(n.du),n.mx):0,q=art==='s'?(k.sys==='misch'?qw+(N[RT.r]?N[RT.r].qr:0):qw):n.qr,g=Math.max(k.gef,2),L=dist(n.p,to);
  const dn=DNS.find(d=>d>=Math.max(125,n.dnU||0,(n.out&&n.out.DN)||0,...n.in.map(e=>e.DN||0))&&qmax(d,g)>=q)||300;GL.push({art:art==='s'&&k.sys==='misch'?'m':art,a:n.p,b:to,q,DN:dn,gef:g,L,z0:n.z,z1:n.z-L*g/100})};
 if(RT.s>=0)gl('s',N[RT.s],X.Aq);if(RT.r>=0&&k.sys!=='misch'){const to=k.anschlR||(X.Aq?add(X.Aq,mul(nrm(sub(N[RT.r].p,N[RT.s>=0?RT.s:RT.r].p)),1.5)):null);gl('r',N[RT.r],RT.s>=0?to:X.Aq)}
 // Sohle der bestehenden Leitung (von Hand, m ü. M.): Gefälle der Grundstücksleitung daraus; reicht es nicht, ganzes Netz höher
 {const rf=ref();for(const g of GL){const zA=g.art==='r'?(k.zAR??k.zA):k.zA;if(zA==null||!isFinite(+zA)||!rf)continue;const za=+zA-rf.v,gmin=g.art==='r'?1:2,need=(g.z0-za)/g.L*100;g.zA=za;
  if(need>=gmin){g.gef=Math.round(need*10)/10;g.z1=za;if(need>5)W.push(['w',`Kanalisation: Grundstücksleitung ${g.gef} % Gefälle (über 5 %): Absturzschacht vor dem Anschluss vorsehen (VSA).`])}
  else{const d=za+g.L*gmin/100-g.z0,arts=g.art==='m'?['s','r']:[g.art];for(const n of N){if(!arts.includes(n.art))continue;n.z+=d;for(const x of n.E||[])x.z+=d;if(n.D!=null){n.H=n.D-n.z;n.dm=esD(n.H,(n.E||[]).length+(n.Ezu?1:0));n.steig=n.H>1.2}}
   g.z0+=d;g.gef=gmin;g.z1=za;g.hoch=d;for(const n of N)for(const s of n.src)if(s.k==='fs'&&arts.includes(n.art)){const t=boden(s.p).z-n.z;if(t<.3)W.push(['f',`Kanalisation: bestehende Leitung zu hoch – FS ${s.n} liegt nur ${f2(t)} m unter FB. Hebeanlage (Pumpe) oder tieferer Anschluss nötig (SN 592 000).`])}}}}
 // Prüfungen
 for(const e of E){if(e.dn===undefined)continue;const n=N[e.up];if(e.aus){const m=mul(add(N[e.a].p,N[e.b].p),.5),t=terrain(m).z,zr=(n.z+N[e.dn].z)/2+e.DN/1000;if(t-zr<k.ueb-.005)W.push(['w',`Kanalisation: Überdeckung ${NAME[e.art]} ${f2(t-zr)} m < ${f2(k.ueb)} m (Frost, SN 592 000).`])}}
 if(k.gef<1)W.push(['f','Kanalisation: Gefälle unter 1 % (Grundleitung Schmutzwasser mind. 2 %, Regenwasser mind. 1 %).']);else if(k.gef<2&&Q.FS.length)W.push(['w','Kanalisation: Grundleitung Schmutzwasser bis DN 200 mind. 2 % Gefälle (SN 592 000).']);
 if(X.offen)W.push(['w','Kanalisation: Lage und Tiefe der öffentlichen Leitung offen. «Anschluss setzen» und Tiefe beim Werkhof erfragen.']);
 for(const g of GL){if(g.z1<-6)W.push(['w','Kanalisation: Anschluss tiefer als 6 m unter ±0.00 – Höhe der öffentlichen Leitung prüfen.'])}
 const v={F,Q,X,N,E,GL,W,RT,k};RC.k=key;RC.v=v;return v}
const RC={k:null,v:null};

/* ================= Zeichnen ================= */
const fsR=n=>rohrB((n.out&&n.out.DN)||100)/2,T=mm=>C.T(mm),LW=mm=>C.lw(mm),S=p=>C.W2S(p),rohrB=dn=>(+dn||100)/1000;// gezeichnete Rohrbreite in m (DN 100 = 10 cm)
function txt(p,s,o={}){const q=S(p),fs=T(o.fs||2.2),r=o.rot?` transform="rotate(${o.rot.toFixed(2)} ${q[0].toFixed(1)} ${q[1].toFixed(1)})"`:'';return`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${fs}" font-family="${C.FONT||'Inter,Arial'}" fill="${o.fill||'#111'}" text-anchor="${o.anchor||'middle'}"${o.bold?' font-weight="600"':''}${r} dominant-baseline="${o.base||'middle'}">${esc(s)}</text>`}
function linie(a,b,c,w,da){const p=S(a),q=S(b);return`<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${c}" stroke-width="${LW(w)}"${da?` stroke-dasharray="${da}"`:''} stroke-linecap="round"/>`}
// Kasten mit Zeilen (Papier-mm), Hinweislinie zum Punkt
let BOX=[],HIND=[];// HIND: Leitungen und Schächte (Bildschirm), die ein Kasten nicht zudecken darf; belegte Flächen der Kästen (Bildschirm), damit sie sich nicht überdecken
function kasten(p,an,zeilen,farbe){const fs=T(2),lh=fs*1.25,w=Math.max(...zeilen.map(z=>String(z.t||z).length))*fs*.56+fs*1.2,h=zeilen.length*lh+fs*.6,P=S(p),d0=sub(an,p);
 const cand=[];for(const k of [1,1.4,1.9,2.5,3.2,4])for(let j=0;j<8;j++){const a=j*Math.PI/4*(j%2?-1:1),c=Math.cos(a),si=Math.sin(a);cand.push(add(p,mul([d0[0]*c-d0[1]*si,d0[0]*si+d0[1]*c],k)))}
 // frei: kein anderer Kasten, keine Leitung, kein Schacht unter dem Kasten (Coordinator 26.12.2026: «Textkästen decken Leitungen und Schächte zu»)
 const rect=q=>{const Q=S(q);return{q:Q,x:Q[0]-(Q[0]<P[0]?w:0),y:Q[1]-h/2}},pad=fs*.3,innen=(R,x,y)=>x>R.x-pad&&x<R.x+w+pad&&y>R.y-pad&&y<R.y+h+pad,
  frei=R=>!BOX.some(b=>R.x<b.x+b.w&&R.x+w>b.x&&R.y<b.y+b.h&&R.y+h>b.y)&&!HIND.some(o=>o.r!=null?(Math.max(R.x-pad,Math.min(o.c[0],R.x+w+pad))-o.c[0])**2+(Math.max(R.y-pad,Math.min(o.c[1],R.y+h+pad))-o.c[1])**2<o.r*o.r
   :(()=>{const n=Math.max(2,Math.ceil(Math.hypot(o.b[0]-o.a[0],o.b[1]-o.a[1])/3));for(let i=0;i<=n;i++){const t=i/n;if(innen(R,o.a[0]+(o.b[0]-o.a[0])*t,o.a[1]+(o.b[1]-o.a[1])*t))return true}return false})());
 let R=null;for(const q of cand){const r=rect(q);if(frei(r)){R=r;break}}if(!R){for(const q of cand){const r=rect(q);if(!BOX.some(b=>r.x<b.x+b.w&&r.x+w>b.x&&r.y<b.y+b.h&&r.y+h>b.y)){R=r;break}}}if(!R)R=rect(an);BOX.push({x:R.x,y:R.y,w,h});const q=R.q,x=R.x,y=R.y;
 let o=`<line x1="${P[0].toFixed(1)}" y1="${P[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${farbe}" stroke-width="${LW(.13)}"/>`;
 o+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="#fff" fill-opacity=".92" stroke="${farbe}" stroke-width="${LW(.18)}"/>`;
 zeilen.forEach((z,i)=>{const t=typeof z==='string'?{t:z}:z;o+=`<text x="${(x+fs*.6).toFixed(1)}" y="${(y+fs*.3+lh*(i+.5)).toFixed(1)}" font-size="${fs}" font-family="${C.FONT||'Inter,Arial'}" fill="${t.rot?'#d70015':'#111'}" dominant-baseline="middle"${i===0?' font-weight="600"':''}>${esc(t.t)}</text>`});return o}
// Mass von a nach b (Papier: Strich, Schrägstriche, Zahl in cm)
function mass(a,b,off){const d=sub(b,a),L=len(d);if(L<.05)return'';const u=nrm(d),n=[-u[1],u[0]],A=add(a,mul(n,off)),B=add(b,mul(n,off)),ang=Math.atan2(S(B)[1]-S(A)[1],S(B)[0]-S(A)[0])*180/Math.PI,rot=ang>90||ang<-90?ang+180:ang,tk=.06;
 let o=linie(A,B,'#111',.13)+linie(a,A,'#111',.1)+linie(b,B,'#111',.1);for(const P of [A,B])o+=linie(add(P,mul(add(u,n),-tk)),add(P,mul(add(u,n),tk)),'#111',.25);
 const m=add(mul(add(A,B),.5),mul(n,.12));o+=txt(m,L<1?String(Math.round(L*100)):f2(L),{fs:1.8,rot});return`<g data-kamass="1">${o}</g>`}
function wandMass(p,lv){const lvs=[lv],ax=achsen(umriss()||[[0,0],[1,0],[1,1]]);let o='';for(const d of [ax.u,ax.v]){let best=null;for(const sg of [1,-1]){const r=mul(d,sg);
  for(const w of C.M.walls){if(w.lv!==lv||w.ab||!w.a||!w.b)continue;const t=(C.tw?C.tw(w):.2)/2,wd=sub(w.b,w.a),wn=nrm([-wd[1],wd[0]]);for(const s of [1,-1]){const a=add(w.a,mul(wn,s*t)),b=add(w.b,mul(wn,s*t)),e=sub(b,a),den=r[0]*e[1]-r[1]*e[0];if(Math.abs(den)<1e-6)continue;
   const ap=sub(a,p),tt=(ap[0]*e[1]-ap[1]*e[0])/den,uu=(ap[0]*r[1]-ap[1]*r[0])/den;if(tt>.02&&tt<4&&uu>=0&&uu<=1&&(!best||tt<best.t))best={t:tt,q:add(p,mul(r,tt))}}}}if(best)o+=mass(p,best.q,0)}return o}
function zeichne(){const v=rechnen();if(!v)return`<g data-kanal="1">${txt(C.S2W?C.S2W([C.svg.clientWidth/2,60]):[0,0],'Kanalisation: keine Apparate und keine Fallrohre im Modell.',{fill:'#d70015'})}</g>`;
 const {N,E,GL,Q,X,k}=v;let o='';BOX=[];
 // Hausumriss am Boden (auch Teil ohne Keller), damit Stränge ausserhalb des Kellers nicht frei stehen
 if(v.F)o+=`<path data-kaumriss="1" d="M${v.F.map(q=>S(q).map(x=>x.toFixed(1)).join(' ')).join('L')}Z" fill="none" stroke="#333" stroke-width="${LW(.25)}"/>`;
 // Leitungen
 // Leitungen in wahrer Breite (Christian 26.12.2026: «Die Leitung 100 müsste dann auch 10cm gezeichnet sein»): DN 100 = 10 cm, massstäblich; nie dünner als die bisherige Linie
 for(const e of E){if(e.red)continue;const a=N[e.a].p,b=N[e.b].p,c=FARBE[e.art],P=S(a),Q2=S(b),w=Math.max(+LW(e.DN>=150?.7:.5),rohrB(e.DN)*C.pv.s);
  o+=`<line data-karohr="${e.DN||''}" x1="${P[0].toFixed(1)}" y1="${P[1].toFixed(1)}" x2="${Q2[0].toFixed(1)}" y2="${Q2[1].toFixed(1)}" stroke="${c}" stroke-width="${w.toFixed(2)}"${e.dn===undefined?` stroke-dasharray="${T(1.2)} ${T(.8)}"`:e.decke?` stroke-dasharray="${T(2.5)} ${T(1.2)}" data-kadecke="1"`:''} stroke-linecap="butt"/>`}
 for(const g of GL)o+=linie(g.a,g.b,FARBE[g.art],.6,X.offen?`${T(2)} ${T(1)}`:'');
 // Linien von Hand: Punkte als Griffe, gewählte Leitung blau (nur am Bildschirm)
 if(!C.PRINTING&&(k.lt||[]).length){for(const l of k.lt){const P=l.P.map(S);if(l.id===KA.lsel)o+=`<polyline data-kalsel="${l.id}" points="${P.map(q=>q.map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#0a84ff" stroke-opacity=".45" stroke-width="${Math.max(8,rohrB(100)*C.pv.s+6).toFixed(1)}" stroke-linecap="round"/>`;
   for(const q of P)o+=`<rect data-kapt="1" x="${(q[0]-2.5).toFixed(1)}" y="${(q[1]-2.5).toFixed(1)}" width="5" height="5" fill="#fff" stroke="${l.id===KA.lsel?'#0a84ff':FARBE[l.art]}" stroke-width="1"/>`}}
 const KR=[];// Kreuzungen Schmutz-/Regenwasser: Höhenunterschied angeschrieben (Coordinator 26.12.2026: «Kreuzungen nur mit angeschriebenem Höhenunterschied»)
 {const L=[...E.filter(e=>!e.red&&e.dn!==undefined).map(e=>({art:e.art,a:N[e.up].p,b:N[e.dn].p,za:N[e.up].z,g:e.gef||0})),...GL.map(g=>({art:g.art,a:g.a,b:g.b,za:g.z0,g:g.gef}))].filter(l=>l.za!=null),zAt=(l,q)=>l.za-dist(l.a,q)*l.g/100;
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const A=L[i],B=L[j];if((A.art==='r')===(B.art==='r'))continue;const r=sub(A.b,A.a),s2=sub(B.b,B.a),den=r[0]*s2[1]-r[1]*s2[0];if(Math.abs(den)<1e-9)continue;
   const w=sub(B.a,A.a),t=(w[0]*s2[1]-w[1]*s2[0])/den,u=(w[0]*r[1]-w[1]*r[0])/den;if(t<=.02||t>=.98||u<=.02||u>=.98)continue;const q=add(A.a,mul(r,t)),dz=Math.abs(zAt(A,q)-zAt(B,q));
   KR.push({q,dz})}}
 HIND=[...E.filter(e=>!e.red).map(e=>({a:S(N[e.a].p),b:S(N[e.b].p)})),...GL.map(g=>({a:S(g.a),b:S(g.b)})),...N.filter(n=>n.sch||n.Ezu).map(n=>({c:S(n.p),r:Math.max(3,(n.dm||.8)/2*C.pv.s)+3})),...N.flatMap(n=>n.src.map(q=>({c:S(q.p),r:Math.max(3,.15*C.pv.s)})))];
 // Beschriftung der Leitungen: Gefälle, Material, DN, Fliessrichtung
 const kz=(a,b,s,c)=>{const d=sub(b,a),P=S(a),Q2=S(b),ang=Math.atan2(Q2[1]-P[1],Q2[0]-P[0])*180/Math.PI,flip=ang>90||ang<-90,n=nrm([-d[1],d[0]]),m=add(add(a,mul(d,.5)),mul(n,-.22*(flip?-1:1)));return txt(m,s,{fs:1.8,rot:flip?ang+180:ang,fill:c})};
 const lab=(a,b,s,c)=>{const d=sub(b,a),L=len(d);if(L<1.2)return'';const P=S(a),Q2=S(b),ang=Math.atan2(Q2[1]-P[1],Q2[0]-P[0])*180/Math.PI,flip=ang>90||ang<-90,rot=flip?ang+180:ang,n=nrm([-d[1],d[0]]),m=add(mul(add(a,b),.5),mul(n,.22*(flip?-1:1)));
  return txt(m,flip?'← '+s:s+' →',{fs:2,rot,fill:c})};
 // je gerade Strecke einmal (an Knoten geteilte Linien von Hand bekommen sonst nur kurze Stücke ohne Text)
 {const gl=(e,f)=>{if(!e||!f||e.red||f.red||e.DN!==f.DN||e.gef!==f.gef||e.art!==f.art||!!e.decke!==!!f.decke)return false;const u=nrm(sub(N[e.dn].p,N[e.up].p)),v=nrm(sub(N[f.dn].p,N[f.up].p));return dot(u,v)>.9986};
  for(const e of E){if(e.dn===undefined||e.red)continue;if(N[e.up].in.some(x=>gl(x,e))&&!N[e.up].sch)continue;let f=e;for(let g=0;g<500;g++){const nx=N[f.dn];if(nx.sch||!gl(f,nx.out))break;f=nx.out}
   o+=lab(N[e.up].p,N[f.dn].p,`${e.gef} % ${k.mat} ${e.DN}${e.decke?' an Decke':''}`,FARBE[e.art]);if(dist(N[e.up].p,N[f.dn].p)>=2.5)o+=kz(N[e.up].p,N[f.dn].p,KZ[e.art],FARBE[e.art])}}
 for(const g of GL){o+=lab(g.a,g.b,`${g.gef} % ${k.mat} ${g.DN}`,FARBE[g.art]);if(g.L>=2.5)o+=kz(g.a,g.b,KZ[g.art],FARBE[g.art])}
 // Fallstränge: Kreis mit Kreuz, Kasten mit Apparaten und Sohle
 const ax=X.R?achsen(umriss()):{u:[1,0],v:[0,1]};
 for(const n of N)for(const s of n.src){if(s.k!=='fs')continue;const q=S(s.p),r=Math.max(2,fsR(n)*C.pv.s),dd=r*.7;o+=`<g data-kafs="${s.n}"><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" stroke="${FARBE.s}" stroke-width="${LW(.35)}"/><path d="M${q[0]-dd} ${q[1]-dd}L${q[0]+dd} ${q[1]+dd}M${q[0]+dd} ${q[1]-dd}L${q[0]-dd} ${q[1]+dd}" stroke="${FARBE.s}" stroke-width="${LW(.25)}"/>`;
  const ap=ORD.filter(a=>s.cnt[a]).map(a=>s.cnt[a]+' '+KURZ[a]).join(' '),an=add(s.p,add(mul(ax.v,.9),mul(ax.u,.6)));
  o+=kasten(s.p,an,[`FS ${s.n}  ${k.mat} ${s.dn}`,ap,`ΣDU ${s.du.toFixed(1)} · bis ${s.top}`,`S = ${kote(n.z)}`,...(n.out&&n.out.DN>s.dn?[`Grundleitung ${k.mat} ${n.out.DN}${n.fh>=10&&n.out.DN===125?' (Fallhöhe ≥ 10 m)':''}`]:[])],FARBE.s);o+=wandMass(s.p,boden(s.p).lv.id)+'</g>'}
 // Dachwasser: Anschluss am Fallrohr
 for(const n of N)for(const s of n.src){if(s.k!=='dw')continue;const q=S(s.p),r=Math.max(1.6,.08*C.pv.s);o+=`<circle data-kadw="${s.n}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${FARBE.r}" stroke="#fff" stroke-width="${LW(.1)}"/>`+txt(add(s.p,mul(ax.v,-.35)),'DW',{fs:1.8,fill:FARBE.r})}
 // Fallleitungen an Höhensprüngen: Kreis mit Punkt und Kasten mit Durchmesser und beiden Koten (Coordinator 26.12.2026: «Wie kommt er hinunter?»)
 for(const n of N)for(const x of n.ab||[]){const q=S(n.p),r=Math.max(2.5,rohrB(x.e.DN)/2*C.pv.s);o+=`<g data-kafall="1"><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" stroke="${FARBE[n.art]}" stroke-width="${LW(.35)}"/><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(r*.3).toFixed(1)}" fill="${FARBE[n.art]}"/>`;
  o+=kasten(n.p,add(n.p,[.9,.9]),[`Fallleitung ${k.mat} ${x.e.DN}`,`von ${kote(x.von)} auf ${kote(x.bis)}`],FARBE[n.art])+'</g>'}
 // Schächte
 let nES=0;for(const n of N){if(!n.sch&&!n.Ezu)continue;nES++;const q=S(n.p),r=Math.max(3,(n.dm||.8)/2*C.pv.s),c=FARBE[n.Ezu?'m':n.art];
  const hk=n.art==='r'?'esR':'es',hl=!C.PRINTING&&!n.Ezu&&(KA.hov===hk||KA.sel===hk);if(hl)o+=`<circle data-kahl="${hk}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(r+6).toFixed(1)}" fill="#0a84ff" fill-opacity=".18" stroke="#0a84ff" stroke-width="2"/>`+(KA.hov===hk&&KA.sel!==hk?`<text x="${(q[0]+r+9).toFixed(1)}" y="${(q[1]-r-6).toFixed(1)}" font-size="12" fill="#0a84ff" style="paint-order:stroke" stroke="#fff" stroke-width="3">Schacht ziehen zum Verschieben</text>`:'');
  o+=`<g data-kaes="${nES}"><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" stroke="${c}" stroke-width="${LW(.5)}"/><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(r*.6/((n.dm||.8)/1)).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${LW(.18)}"/>`;
  const Ein=(n.E||[]).map(x=>x.z).concat(n.Ezu?[n.Ezu.z]:[]).sort((a,b)=>b-a),Z=[{t:`ES ${nES} Konus Ø 60/${Math.round((n.dm||.8)*100)}`},{t:`D = ${kote(n.D)}`+(n.Dok?'':' (Terrain prüfen)'),rot:!n.Dok}];
  Ein.forEach((z,i)=>Z.push(`E${Ein.length>1?i+1:''} = ${kote(z)}`));Z.push(`A = S = ${kote(n.z)}`,`H = ${f2(n.H)} m${n.steig?' · Steigeisen':''}`);
  const nh=X.R?nahAmUmriss(umriss(),n.p).n:[0,-1];o+=kasten(n.p,add(n.p,add(mul(nh,1.4),mul([-nh[1],nh[0]],1.2))),Z,c);
  const F=umriss();if(F){const h=nahAmUmriss(F,n.p);if(h.e<6)o+=mass(h.q,n.p,0)}o+='</g>'}
 // bestehende Gemeindeleitung (nur aus Eingabe): Doppellinie, Ø oder rot «offen»
 if(X.gem){const P=X.gem,c=FARBE[k.sys==='misch'?'m':'s'];for(let i=0;i+1<P.length;i++){const d=sub(P[i+1],P[i]),n=mul(nrm([-d[1],d[0]]),.1);o+=`<g data-kagem="1">`+linie(add(P[i],n),add(P[i+1],n),c,.35)+linie(sub(P[i],n),sub(P[i+1],n),c,.35)+'</g>'}
  let b=0;for(let i=1;i+1<P.length;i++)if(dist(P[i],P[i+1])>dist(P[b],P[b+1]))b=i;const a=P[b],e=P[b+1],dd=sub(e,a),Pa=S(a),Pe=S(e),ang=Math.atan2(Pe[1]-Pa[1],Pe[0]-Pa[0])*180/Math.PI,fl=ang>90||ang<-90,nn=nrm([-dd[1],dd[0]]);
  o+=txt(add(add(a,mul(dd,.3)),mul(nn,.35*(fl?-1:1))),'bestehende Kanalisation '+(k.gemdn?'Ø '+k.gemdn:'Ø offen'),{fs:1.8,rot:fl?ang+180:ang,fill:k.gemdn?c:'#d70015'})}
 // Anschlusspunkt
 if(X.Aq){const q=S(X.Aq),r=Math.max(3,.2*C.pv.s),c=X.offen?'#d70015':FARBE[k.sys==='misch'?'m':'s'];o+=`<g data-kaanschl="1"><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="${c}" stroke-width="${LW(.35)}"/>`;
  const g=GL.find(x=>x.art!=='r');o+=kasten(X.Aq,add(X.Aq,[1.2,-1]),[{t:'Anschluss Gemeindekanalisation (bestehend, fix)'},X.offen?{t:'Lage und Tiefe offen',rot:true}:{t:k.sys==='misch'?'Mischsystem':'Trennsystem'},...(g?[g.zA!=null?`Sohle bestehend = ${kote(g.zA)}${k.zAq?' ('+k.zAq+')':''}`:{t:`Sohle ca. ${kote(g.z1)} – bestehend offen${k.zAq?' (von '+k.zAq+')':''}`,rot:true}]:[])],c)+'</g>'}
 // Werkleitungen (nachgezeichnet aus den Planauskünften der Werke): bestehend gestrichelt, neu ausgezogen
 const WLs=k.wl||[];
 for(const w of WLs){const m=WL[w.med];if(!m)continue;if(w.k==='k'){const q=S(w.p);o+=`<circle data-kawlg="${w.med}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${Math.max(1.5,w.r*C.pv.s).toFixed(1)}" fill="none" stroke="${m.c}" stroke-width="${LW(.25)}"/>`}
  else if(w.k==='t'){const q=S(w.p),a=(w.a||0)*Math.PI/180,q2=S(add(w.p,[Math.cos(a),Math.sin(a)])),ang=Math.atan2(q2[1]-q[1],q2[0]-q[0])*180/Math.PI;o+=`<text data-kawlg="${w.med}" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${Math.max(6,(w.h||.3)*C.pv.s).toFixed(1)}" font-family="${C.FONT||'Inter,Arial'}" fill="${m.c}" transform="rotate(${ang.toFixed(2)} ${q[0].toFixed(1)} ${q[1].toFixed(1)})">${esc(w.t)}</text>`}}
 for(const w of WLs){const m=WL[w.med];if(!m||w.k||!w.P||w.P.length<2)continue;if(w.imp){const neu=w.st==='neu';for(let i=0;i+1<w.P.length;i++)o+=`<g data-kawlg="${w.med}">`+linie(w.P[i],w.P[i+1],m.c,.3,m.da?`${T(1.5)} ${T(.6)} ${T(.4)} ${T(.6)}`:'')+'</g>';continue}const P=w.P,neu=w.st==='neu',da=neu?(m.da?`${T(3)} ${T(.6)} ${T(.6)} ${T(.6)}`:''):(m.da?`${T(1.5)} ${T(.6)} ${T(.4)} ${T(.6)}`:`${T(1.5)} ${T(.8)}`);
  o+=`<g data-kawlg="${w.med}" data-kawlid="${w.id}">`;for(let i=0;i+1<P.length;i++)o+=linie(P[i],P[i+1],m.c,neu?.5:.3,da);
  let b=0;for(let i=1;i+1<P.length;i++)if(dist(P[i],P[i+1])>dist(P[b],P[b+1]))b=i;const a=P[b],e=P[b+1],dd=sub(e,a),Pa=S(a),Pe=S(e),ang=Math.atan2(Pe[1]-Pa[1],Pe[0]-Pa[0])*180/Math.PI,fl=ang>90||ang<-90,nn=nrm([-dd[1],dd[0]]);
  o+=txt(add(add(a,mul(dd,.5)),mul(nn,.25*(fl?-1:1))),`${m.n} ${neu?'neu':'bestehend'}${w.dn?' Ø '+w.dn:''}`,{fs:1.8,rot:fl?ang+180:ang,fill:m.c})+'</g>'}
 // Legende, Annahmen
 const e0=C.extents(L0().id)||[0,0,10,8],lp=[e0[2]+3,e0[3]],r=ref(),L=[{t:'Kanalisation'},`orange ${NAME.s}`,`cyan ${NAME.r}`+(k.sys==='misch'?'':' (Versickerung/Anschluss nach GEP prüfen)'),...(k.sys==='misch'?['violett Mischabwasser']:[]),
  `Leitungen ${k.mat}, Gefälle ${k.gef} %, Grundleitung ${f2(k.t0)} m unter FB (Annahme, prüfen)`,`Werte SN 592 000:2012 / Geberit (Ausgabe 2024 prüfen)`,`Regen r = ${R_SPENDE} l/(s·m²), C = 1.0 (Regenspende 2024 prüfen)`,
  ...(r?[r.prov?{t:`±0.00 = ${f2(r.v)} m ü. M. provisorisch`,rot:true}:`±0.00 = ${f2(r.v)} m ü. M.`]:[{t:'±0.00 m ü. M. offen',rot:true}]),
  {t:'Werkleitungen (nach Planauskunft der Werke, SIA GEO405)'},...WL4.map(m=>WLs.some(w=>w.med===m)?`${WL[m].n}: ${[...new Set(WLs.filter(w=>w.med===m).map(w=>w.st==='neu'?'neu':'bestehend'))].join(', ')}`:{t:`${WL[m].n}: Lage offen (Planauskunft fehlt)`,rot:true}),
  ...Object.keys(WL).filter(m=>!WL4.includes(m)&&WLs.some(w=>w.med===m)).map(m=>`${WL[m].n}`)];
 for(const x of KR)o+=`<g data-kakreuz="${x.dz.toFixed(2)}">`+kasten(x.q,add(x.q,[-1,-1]),[x.dz<.2?{t:`Kreuzung Δh ${x.dz.toFixed(2)} m – zu knapp`,rot:true}:`Kreuzung Δh ${x.dz.toFixed(2)} m`],'#333')+'</g>';
 o+=`<g data-kalegende="1">${kasten(lp,lp,L,'#555').replace(/^<line[^>]*\/>/,'')}</g>`;
 // Zeichnen von Hand: Vorschau
 if(KA.draw&&KA.draw.P.length){const P=KA.draw.P.concat(KA.maus?[KA.maus]:[]);for(let i=0;i+1<P.length;i++)o+=linie(P[i],P[i+1],farbe(KA.draw.art),.5,`${T(1.5)} ${T(.8)}`)}
 return`<g data-kanal="1" pointer-events="none">${o}</g>`}
H.planDraw.push(lv=>{const z=zeigen(lv);if(C.PRINTING)KA.vp=false;if(!z)return'';try{return zeichne()}catch(e){console.warn('kanalisation',e);return''}});

/* ================= Werkzeug «Kanalleitung», Anschlusspunkt ================= */
const TOOL='kanal';{const t=[TOOL,'Kanalleitung','','<path d="M3 17h7v-6h7M17 8v6M14 11h6"/><circle cx="3" cy="17" r="1.6"/>'];t.tab='Beschriften';t.group='Pläne';/* Register Zeichnen › Pläne (Platz bei 1024 px, Test 122): die kurze Reihe «Zeichnen» bleibt (Test 103); zudem Knöpfe im Feld Kanalisation */C.TOOLS.push(t);C.toolsUI()}
function an(on){KA.an=on;if(on){C.say&&C.say('Kanalisationsplan: Leitungen rechts unter «Leitungen zeichnen»; Leitung im Plan anklicken und Punkte ziehen, Entf löscht.');if(C.viewMode!=='plan')(C.setView||window.__cad.setView)('plan');if(C.M.cur!==L0().id)C.setLevel(L0().id);if(C.fitPlan)try{C.fitPlan()}catch(e){}}C.renderPlan();C.renderProps&&C.renderProps();C.pbUI&&C.pbUI()}
const fang=p=>{const v=rechnen();let best=null;if(v)for(const n of v.N){const e=dist(n.p,p);if(e<.35&&(!best||e<best.e))best={e,p:n.p}}return best?best.p.slice():p};
H.toolOpt.push(t=>{if(t!==TOOL){KA.draw=null;return''}if(!KA.an)queueMicrotask(()=>an(true));
 return`<h4>Kanalleitung</h4><button class="tpl ${KA.art==='s'?'on':''}" data-kaart="s">Schmutzwasser<small>orange, unter der Bodenplatte</small></button><button class="tpl ${KA.art==='r'?'on':''}" data-kaart="r">Regenwasser<small>cyan, Dachwasser</small></button>
 <p class="sub">Punkte klicken, Doppelklick oder Enter beendet, Esc bricht ab. Eine Linie von Hand ersetzt das automatische Netz dieser Art; Apparate und Fallrohre hängen sich an. Gefälle, DN, Schächte und Beschriftung setzt das CAD.</p>`});
H.down.unshift((e,p)=>{/* zuerst: Anschluss setzen und Kanalleitung sind eigene Modi */if(!KA.an||e.button!==0)return false;if(KA.anschl){const ks=KS();ks[KA.anschl===2?'anschlR':'anschl']=[+p[0].toFixed(3),+p[1].toFixed(3)];KA.anschl=0;C.commit();C.say('Anschlusspunkt gesetzt.');C.renderPlan();C.renderProps&&C.renderProps();return true}
 if(C.tool!==TOOL)return false;/* Doppelklick selbst erkennen: das Neuzeichnen nach dem ersten Klick ersetzt das Element unter der Maus, dann kommt kein dblclick */const t0=KA.last;KA.last={t:e.timeStamp,x:e.clientX,y:e.clientY};if(KA.draw&&t0&&e.timeStamp-t0.t<400&&Math.hypot(e.clientX-t0.x,e.clientY-t0.y)<6){KA.last=null;fertig();return true}const q=fang(p);if(!KA.draw)KA.draw={art:KA.art,P:[]};const P=KA.draw.P;if(!P.length||dist(P[P.length-1],q)>.02)P.push(q);C.renderPlan();return true});
// Leitungen im Plan bearbeiten (Christian 26.12.2026: «wie kann ich die Leitungen zeichnen»): Leitung anklicken = gewählt (blau), Punkt ziehen
// verschiebt ihn samt allen Leitungen, die dort anschliessen; Entf löscht die gewählte. Am automatischen Netz übernimmt das erste Ziehen das Netz als Linien.
function lgriff(p){const v=rechnen();if(!v)return null;const tol=10/(C.pv.s||1),lt=K().lt||[];let best=null;
 if(lt.length){for(const l of lt)for(let i=0;i<l.P.length;i++){const e=dist(l.P[i],p);if(e<=tol&&(!best||e<best.e))best={e,v:l.P[i].slice()}}if(best)return best;
  for(const l of lt)for(let i=0;i+1<l.P.length;i++){const a=l.P[i],b=l.P[i+1],d=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),d)/(dot(d,d)||1e-12))),e=dist(p,add(a,mul(d,t)));if(e<=tol&&(!best||e<best.e))best={e,l:l.id}}return best}
 for(const e2 of v.E){if(e2.red||e2.dn===undefined)continue;for(const i of [e2.a,e2.b]){const n=v.N[i],e=dist(n.p,p);if(e<=tol&&(!best||e<best.e))best={e,v:n.p.slice(),auto:1}}}if(best)return best;
 for(const e2 of v.E){if(e2.red||e2.dn===undefined)continue;const a=v.N[e2.a].p,b=v.N[e2.b].p,d=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),d)/(dot(d,d)||1e-12))),e=dist(p,add(a,mul(d,t)));if(e<=tol&&(!best||e<best.e))best={e,autoL:1}}return best}
H.down.unshift((e,p)=>{if(!KA.an||e.button!==0||KA.anschl||C.tool===TOOL||KA.draw)return false;const g=lgriff(p);if(!g){if(KA.lsel){KA.lsel=null;C.renderPlan()}return false}
 if(g.autoL){C.say('Automatisches Netz: einen Punkt ziehen übernimmt es als Linien zum Anpassen, oder rechts «Netz zum Anpassen übernehmen».');return true}
 if(g.l){KA.lsel=g.l;C.renderPlan();C.say('Leitung gewählt: Punkte ziehen, Entf löscht sie.');return true}
 if(g.auto){if(!uebernehmen())return false}const lt=K().lt,ref=[];for(const l of lt)l.P.forEach((q,i)=>{if(dist(q,g.v)<.02)ref.push([l,i])});if(!ref.length)return false;
 KA.lz={ref,alt:JSON.stringify(lt),neu:!!g.auto,bew:false};return true});
H.move.unshift((e,p)=>{if(!KA.lz)return false;let q=p;{const v=rechnen();if(v){let b=null;for(const n of v.N){if(!n.src.length&&!n.sch)continue;const d=n.src.length?n.src[0].p:n.p,e2=dist(d,p);if(e2<.25&&(!b||e2<b.e))b={e:e2,q:d}}if(b)q=b.q}}// fängt an Fallstrang, Fallrohr, Schacht
 for(const [l,i] of KA.lz.ref)l.P[i]=[+q[0].toFixed(3),+q[1].toFixed(3)];KA.lz.bew=true;C.renderPlan();return true});
H.move.unshift((e,p)=>{if(!KA.an||KA.lz||KA.zug||KA.anschl||C.tool===TOOL||KA.draw)return false;const g=lgriff(p);const h=g?(g.v?'v':'l'):null;if(h!==KA.lhov){KA.lhov=h;if(C.svg&&!KA.hov)C.svg.style.cursor=h==='v'?'move':h==='l'?'pointer':''}return false});
H.up.unshift((e,p)=>{const z=KA.lz;if(!z)return false;KA.lz=null;if(z.bew||z.neu){C.commit();C.say(z.neu?'Netz als Linien übernommen und Punkt verschoben: Gefälle, DN und Koten neu gerechnet.':'Punkt verschoben: Gefälle, DN und Koten neu gerechnet.');C.renderProps&&C.renderProps()}C.renderPlan();return true});
H.keys.unshift((e,k)=>{if(!KA.an||!KA.lsel||(e.key!=='Delete'&&e.key!=='Backspace'))return false;const ks=KS(),n=(ks.lt||[]).length;ks.lt=(ks.lt||[]).filter(l=>l.id!==KA.lsel);KA.lsel=null;if(ks.lt.length===n)return false;C.commit();C.say(ks.lt.length?'Leitung gelöscht.':'Letzte Linie gelöscht: Netz wieder automatisch.');C.renderPlan();C.renderProps&&C.renderProps();return true});
// Schacht oder Anschlusspunkt im Plan ziehen (Lage nicht genormt, Christian 26.12.2026)
function griff(p){const v=rechnen();if(!v)return null;const tol=12/(C.pv.s||1);let best=null;const t=(q,key,r)=>{const e=dist(q,p);if(e<=Math.max(r,tol)&&(!best||e<best.e))best={e,key}};
 for(const n of v.N)if(n.sch||n.Ezu)t(n.p,n.art==='r'?'esR':'es',(n.dm||.8)/2);/* Anschluss Gemeindekanalisation: fix, nur über «Anschluss setzen» (Christian 26.12.2026) */return best&&best.key}
H.down.unshift((e,p)=>{if(!KA.an||e.button!==0||KA.anschl||C.tool===TOOL)return false;const g=griff(p);if(!g){if(KA.sel){KA.sel=null;C.renderPlan()}return false}KA.sel=g;KA.zug={key:g,alt:JSON.stringify(KS()[g]??null),bew:false};C.renderPlan();return true});
// Schacht beim Überfahren und Anklicken hervorheben, Mauszeiger «verschieben» (Christian 26.12.2026: «wusste gar nicht, dass ich ihn schieben kann»)
H.move.unshift((e,p)=>{if(!KA.an||KA.zug||KA.anschl||C.tool===TOOL)return false;const g=griff(p);if(g!==KA.hov){KA.hov=g;if(C.svg)C.svg.style.cursor=g?'move':'';C.renderPlan()}return false});
H.move.unshift((e,p)=>{if(!KA.zug)return false;KS()[KA.zug.key]=[+p[0].toFixed(3),+p[1].toFixed(3)];KA.zug.bew=true;C.renderPlan();return true});
H.up.unshift((e,p)=>{const z=KA.zug;if(!z)return false;KA.zug=null;if(z.bew){C.commit();C.say(({es:'Schacht Schmutzwasser',esR:'Schacht Regenwasser'})[z.key]+' verschoben: Leitungen, Gefälle und Koten neu gerechnet.');C.renderProps&&C.renderProps()}else KS()[z.key]=JSON.parse(z.alt);C.renderPlan();return true});
H.move.push((e,p)=>{if(C.tool!==TOOL||!KA.draw)return false;KA.maus=fang(p);C.renderPlan();return false});
function fertig(){const d=KA.draw;KA.draw=null;KA.maus=null;if(!d||d.P.length<2){C.renderPlan();return}const ks=KS();
 if(d.art.startsWith('w:')){if(!Array.isArray(ks.wl))ks.wl=[];const med=d.art.slice(2);ks.wl.push({id:'WL'+Date.now().toString(36),med,st:KA.wst||'best',P:d.P.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)])});KA.art='s';C.commit();C.say(`${WL[med].n} ${KA.wst==='neu'?'neu':'bestehend'} eingetragen.`);C.setTool&&C.setTool('sel');C.renderPlan();C.renderProps&&C.renderProps();return}
 if(d.art==='g'){ks.gem={P:d.P.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)])};KA.art='s';C.commit();C.say('Bestehende Gemeindeleitung eingetragen: Anschluss daran, Ø und Sohle rechts eintragen.');C.setTool&&C.setTool('sel');C.renderPlan();C.renderProps&&C.renderProps();return}ks.lt.push({id:'KL'+Date.now().toString(36),art:d.art,P:d.P.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)])});C.commit();C.say(`Leitung ${NAME[d.art]} gezeichnet: Gefälle, DN und Schächte neu gerechnet.`);C.renderPlan()}
H.dbl.unshift((e,p)=>{if(C.tool!==TOOL||!KA.draw)return false;fertig();return true});
H.keys.unshift((e,k)=>{if(KA.anschl&&e.key==='Escape'){KA.anschl=0;C.renderProps&&C.renderProps();return true}if(!KA.draw)return false;if(e.key==='Enter'){fertig();return true}if(e.key==='Escape'){KA.draw=null;KA.maus=null;C.renderPlan();return true}return false});

/* ================= Eigenschaften: System, Annahmen, Berechnung ================= */
function liste(v){if(!v)return'<p class="sub">Keine Apparate und keine Fallrohre im Modell.</p>';const {Q,E,GL,N,k}=v,r=[];
 r.push('<p class="ttl" style="margin-top:8px">Fallstränge (Schmutzwasser)</p><table class="kat"><tr><th>FS</th><th>Apparate</th><th>ΣDU</th><th>Q l/s</th><th>DN</th></tr>');
 for(const s of Q.FS)r.push(`<tr><td>${s.n}</td><td>${esc(ORD.filter(a=>s.cnt[a]).map(a=>s.cnt[a]+' '+KURZ[a]).join(' '))}</td><td>${s.du.toFixed(1)}</td><td>${Math.max(.5*Math.sqrt(s.du),s.mx).toFixed(2)}</td><td>${s.dn}</td></tr>`);r.push('</table>');
 if(Q.DW.length){r.push(`<p class="ttl" style="margin-top:8px">Dachwasser (r ${R_SPENDE} l/(s·m²), prüfen)</p><table class="kat"><tr><th>DW</th><th>Fläche</th><th>Q l/s</th></tr>`);for(const d of Q.DW)r.push(`<tr><td>${d.n}</td><td>${d.A!=null?C.fm(d.A)+' m²':'<span style="color:#d70015">offen</span>'}</td><td>${d.A!=null?d.q.toFixed(2):'–'}</td></tr>`);r.push('</table>')}
 const rt=x=>N[x]&&N[x].out?N[x].out:null;r.push('<p class="ttl" style="margin-top:8px">Hausanschluss</p><table class="kat">');for(const g of GL)r.push(`<tr><td>${NAME[g.art]}</td><td>${k.mat} ${g.DN}</td><td>${g.gef} %</td><td>Q ${g.q.toFixed(2)} l/s</td></tr>`);r.push('</table>');
 const sch=N.filter(n=>n.sch||n.Ezu);if(sch.length){r.push('<p class="ttl" style="margin-top:8px">Schächte</p><table class="kat"><tr><th></th><th>Ø</th><th>Tiefe</th><th>Einläufe</th></tr>');sch.forEach((n,i)=>r.push(`<tr><td>ES ${i+1}</td><td>${Math.round(n.dm*100)} cm</td><td>${f2(n.H)} m</td><td>${(n.E||[]).length+(n.Ezu?1:0)}</td></tr>`));r.push('</table>')}
 if(v.W.length)r.push('<p class="ttl" style="margin-top:8px">Hinweise</p>'+v.W.map(w=>`<p class="sub" style="color:${w[0]==='f'?'#d70015':'#b35a00'}">${esc(w[1])}</p>`).join(''));return r.join('')}
H.props.push((el,id)=>{if(!KA.an||el||C.viewMode!=='plan')return null;const k=K(),v=rechnen(),hand=(k.lt||[]).length;
 return`<div data-kapanel="1"><p class="ttl">Kanalisation</p><p class="sub">Netz aus dem Modell: Apparate → Fallstränge → Grundleitung → Schacht → Anschluss. ${hand?hand+' Linie(n) von Hand.':'Automatisch.'}</p>
 <p class="ttl" style="margin-top:6px">Leitungen zeichnen</p><div class="btns"><button class="ib${C.tool===TOOL&&KA.art==='s'?' on':''}" data-kabtn="zs">Leitung Schmutzwasser</button><button class="ib${C.tool===TOOL&&KA.art==='r'?' on':''}" data-kabtn="zr">Leitung Regenwasser</button></div><p class="sub">Klick je Punkt, Doppelklick oder Enter beendet. Leitung im Plan anklicken: Punkte ziehen, Entf löscht. Am automatischen Netz einen Punkt ziehen übernimmt es zum Anpassen.</p>
 <label>System <select data-kaset="sys"><option value="trenn"${k.sys!=='misch'?' selected':''}>Trennsystem</option><option value="misch"${k.sys==='misch'?' selected':''}>Mischsystem</option></select></label>
 <label>Material <input data-kaset="mat" value="${esc(k.mat)}" size="6"></label><label>Gefälle % <input data-kaset="gef" type="number" step="0.5" min="0.5" max="5" value="${k.gef}"></label>
 <label>Grundleitung unter FB m <input data-kaset="t0" type="number" step="0.05" value="${k.t0}"></label><label>Überdeckung aussen m <input data-kaset="ueb" type="number" step="0.05" value="${k.ueb}"></label>
 <label>Schacht vor Fassade m <input data-kaset="abst" type="number" step="0.1" min="0.3" value="${k.abst}"></label>
 ${k.gem?`<label>Ø Gemeindeleitung mm <input data-kaset="gemdn" type="number" step="50" value="${k.gemdn??''}" placeholder="offen"></label>`:''}<label>Koten bestehend von <select data-kaset="zAq">${['','Gemeinde','Geometer'].map(q=>`<option value="${q}"${(k.zAq||'')===q?' selected':''}>${q||'offen'}</option>`).join('')}</select></label><label>Sohle bestehende Leitung${k.sys==='misch'?'':' Schmutzwasser'} m ü. M. <input data-kaset="zA" type="number" step="0.01" value="${k.zA??''}" placeholder="offen"></label>${k.sys==='misch'?'':`<label>Sohle bestehende Leitung Regenwasser m ü. M. <input data-kaset="zAR" type="number" step="0.01" value="${k.zAR??''}" placeholder="wie Schmutzwasser"></label>`}
 <p class="sub">Eigene Schächte im Plan anklicken und ziehen (blau hervorgehoben). Der Anschluss an die Gemeindekanalisation ist fix: Lage mit «Anschluss setzen», Sohle oben eintragen. Gefälle und Koten rechnen nach.</p>
 <div class="btns"><button class="ib${KA.anschl===1?' on':''}" data-kabtn="anschl">Anschluss setzen</button><button class="ib${C.tool===TOOL&&KA.art==='g'?' on':''}" data-kabtn="gem" title="Bestehende Leitung der Gemeinde aus dem Werkleitungsplan nachzeichnen">Gemeindeleitung zeichnen</button>${k.gem?'<button class="ib" data-kabtn="gemweg">Gemeindeleitung löschen</button>':''}${k.anschl?'<button class="ib" data-kabtn="anschlweg">Anschluss offen</button>':''}<button class="ib" data-kabtn="uebern" title="Das automatische Netz als Linien von Hand übernehmen, um es anzupassen">Netz zum Anpassen übernehmen</button>${hand?'<button class="ib" data-kabtn="handweg">Linien von Hand löschen</button>':''}${k.es||k.esR?'<button class="ib" data-kabtn="esweg">Schacht wieder automatisch</button>':''}<button class="ib" data-kabtn="blatt">Planblatt</button></div>${werkUI(k)}${liste(v)}</div>`});
// Werkleitungen: Planauskunft der Werke als Unterlage laden (Datei › Unterlage, massstäblich ausrichten), dann je Werk nachzeichnen (Christian 26.12.2026)
function werkUI(k){const W=k.wl||[];return`<p class="ttl" style="margin-top:8px">Werkleitungen</p><p class="sub">Planauskunft des Werks (PDF) als Unterlage laden und ausrichten, dann die Leitung nachzeichnen. Ohne Planauskunft steht die Leitung rot «offen».</p>
 <div class="btns"><button class="ib" data-kabtn="wlpdf">Planauskunft laden</button></div>
 <label>Zustand <select data-kawst><option value="best"${KA.wst!=='neu'?' selected':''}>bestehend</option><option value="neu"${KA.wst==='neu'?' selected':''}>neu (Hausanschluss)</option></select></label>
 <div class="btns">${Object.keys(WL).map(m=>`<button class="ib${C.tool===TOOL&&KA.art==='w:'+m?' on':''}" data-kawl="${m}" style="border-left:4px solid ${WL[m].c}">${WL[m].n}</button>`).join('')}</div>
 <div class="btns"><button class="ib" data-kabtn="wldxf" title="DXF des Werks in LV95 (z. B. Swisscom-Netzauskunft): Linien, Schächte und Texte so übernehmen, wie sie im DXF stehen">Werkleitungen aus DXF</button><label>als <select data-kawlmed>${Object.keys(WL).map(m=>`<option value="${m}"${(KA.wlmed||'swisscom')===m?' selected':''}>${WL[m].n}</option>`).join('')}</select></label></div>
 ${[...new Set(W.filter(w=>w.imp).map(w=>w.imp))].map(id=>{const g=W.filter(w=>w.imp===id),m=WL[g[0].med]||{};return`<p class="sub"><span style="color:${m.c}">■</span> ${esc(m.n||'')} aus DXF «${esc(g[0].datei||'')}»: ${g.filter(w=>!w.k).length} Linien, ${g.filter(w=>w.k==='k').length} Schächte, ${g.filter(w=>w.k==='t').length} Texte${g[0].datum?', Auskunft vom '+g[0].datum.split('-').reverse().join('.'):''}. Tiefen nicht enthalten. <button class="ib" data-kawlimpweg="${id}">Löschen</button></p>`}).join('')}
 ${W.filter(w=>!w.imp).length?'<table class="kat">'+W.filter(w=>!w.imp).map(w=>`<tr><td style="color:${(WL[w.med]||{}).c}">${esc((WL[w.med]||{}).n||w.med)}</td><td>${w.st==='neu'?'neu':'bestehend'}</td><td><input data-kawldn="${w.id}" size="4" placeholder="Ø" value="${w.dn??''}"></td><td><button class="ib" data-kawlweg="${w.id}">Löschen</button></td></tr>`).join('')+'</table>':''}`}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-kawl],[data-kawlweg]');if(!t||!KA.an)return;const ks=KS();
 if(t.dataset.kawl){KA.art='w:'+t.dataset.kawl;KA.draw=null;if(C.tool!==TOOL)C.setTool(TOOL);else C.toolOpt();C.renderProps&&C.renderProps();C.say(`${WL[t.dataset.kawl].n}: Punkte der Leitung aus der Planauskunft klicken, Doppelklick oder Enter beendet.`);return}
 ks.wl=(ks.wl||[]).filter(w=>w.id!==t.dataset.kawlweg);C.commit();C.renderPlan();C.renderProps&&C.renderProps()});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest)return;if(t.matches('[data-kawst]')){KA.wst=t.value;return}if(t.matches('[data-kawldn]')){const w=(KS().wl||[]).find(x=>x.id===t.dataset.kawldn);if(w){const v=String(t.value).trim();w.dn=v===''?null:v;C.commit();C.renderPlan()}}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-kaart],[data-kabtn]');if(!t)return;
 if(t.dataset.kaart){KA.art=t.dataset.kaart;if(KA.draw)KA.draw.art=KA.art;C.toolOpt();return}const b=t.dataset.kabtn,ks=KS();
 if(b==='zs'||b==='zr'){KA.art=b==='zs'?'s':'r';if(KA.draw)KA.draw.art=KA.art;if(C.tool!==TOOL)C.setTool(TOOL);else C.toolOpt();C.renderProps&&C.renderProps();C.say('Leitung '+NAME[KA.art]+': Punkte klicken, Doppelklick oder Enter beendet.')}
 else if(b==='anschl'){KA.anschl=1;C.say('Anschluss der öffentlichen Kanalisation in den Plan klicken (Esc bricht ab).');C.renderProps&&C.renderProps()}
 else if(b==='gem'){KA.art='g';KA.draw=null;if(C.tool!==TOOL)C.setTool(TOOL);else C.toolOpt();C.renderProps&&C.renderProps();C.say('Bestehende Gemeindeleitung: Punkte klicken (aus dem Werkleitungsplan), Doppelklick oder Enter beendet.')}
 else if(b==='wlpdf'){C.setTool&&C.setTool('unterlage');C.say('Planauskunft als Unterlage laden, mit zwei Punkten auf Mass bringen und an den Grenzpunkten ausrichten. Danach zurück zu Kanalisation.')}
 else if(b==='gemweg'){ks.gem=null;C.commit();C.renderPlan();C.renderProps&&C.renderProps()}
 else if(b==='anschlweg'){ks.anschl=null;C.commit();C.renderPlan();C.renderProps&&C.renderProps()}
 else if(b==='uebern'){if(!uebernehmen())return;C.commit();C.say('Netz übernommen: Leitung anklicken und Punkte ziehen, Entf löscht die gewählte Leitung; mit «Leitung Schmutzwasser/Regenwasser» ergänzen.');C.renderPlan();C.renderProps&&C.renderProps()}
 else if(b==='esweg'){ks.es=null;ks.esR=null;C.commit();C.renderPlan();C.renderProps&&C.renderProps()}
 else if(b==='handweg'){ks.lt=[];C.commit();C.say('Linien von Hand gelöscht: Netz wieder automatisch.');C.renderPlan();C.renderProps&&C.renderProps()}
 else if(b==='blatt')blatt()});
const N2=(v,i)=>v.N[i].p.map(x=>+x.toFixed(3));
function uebernehmen(){const v=rechnen();if(!v)return false;const L=[];for(const art of ['s','r']){const es=v.E.filter(x=>x.art===art&&x.dn!==undefined&&!x.red);for(const x of es)L.push({id:'KL'+Date.now().toString(36)+L.length,art,P:[N2(v,x.up),N2(v,x.dn)]})}KS().lt=L;return true}
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-kaset]');if(!t)return;const ks=KS(),k=t.dataset.kaset;let v=t.value;if(k!=='sys'&&k!=='mat'&&k!=='zAq'){if(String(v).trim()===''&&(k==='zA'||k==='zAR'||k==='gemdn')){ks[k]=null;C.commit();C.renderPlan();C.renderProps&&C.renderProps();return}v=parseFloat(String(v).replace(',','.'));if(!isFinite(v))return}ks[k]=v;C.commit();C.renderPlan();C.renderProps&&C.renderProps()});

/* ================= Grundrisse › Kanalisation, Planblatt, Prüfung ================= */
const hat=()=>{try{return!!rechnen()}catch(e){return false}};
// «ka:plan» ist die Kanalisation, «ka:KA1» eine Kamera (Christian 26.12.2026: «springt der Plan auf die Kanalisation»)
H.pbClick.unshift((k,v)=>{if(k==='ka'&&v==='plan'){an(true);return true}return false});
// jeder andere Eintrag links verlässt sie, auch das Geschoss selbst
document.addEventListener('click',e=>{const l=KA.an&&e.target.closest&&e.target.closest('#pbtree [data-pb]');if(l&&l.dataset.pb!=='ka:plan'){KA.an=false;KA.draw=null}},true);
function eintrag(){const u=document.querySelector('#pbtree>[data-g="gr"]>ul');if(!u||u.querySelector('[data-pb="ka:plan"]'))return;const on=KA.an&&C.viewMode==='plan';
 u.insertAdjacentHTML('beforeend',`<li data-pb="ka:plan" draggable="true" class="${on?'on':''}" title="Kanalisation: Netz von selbst aus Apparaten und Fallrohren im untersten Geschoss. Linien von Hand mit «Kanalleitung».">Kanalisation</li>`);
 if(on)u.querySelectorAll(`[data-pb="l:${L0().id}"]`).forEach(x=>x.classList.remove('on'))}
{const los=()=>{const t=document.getElementById('pbtree');if(!t)return false;new MutationObserver(eintrag).observe(t,{childList:true});eintrag();return true};if(!los())H.start.push(los)}
H.refresh.push(()=>{if(KA.an&&(C.viewMode!=='plan'||C.M.cur!==L0().id)&&!C.PRINTING){KA.an=false;KA.draw=null}});
H.vpx.push({k:'ka',sc:100,list:()=>hat()?[['ka:plan','Kanalisationsplan']]:[],title:()=>'Kanalisationsplan',setup(){C.viewMode='plan';C.M.cur=L0().id;KA.vp=true;const e=C.extents(C.M.cur)||[0,0,10,8];C.pv.cx=(e[0]+e[2])/2;C.pv.cy=(e[1]+e[3])/2}});
H.checks.push(()=>{if(!(C.M.symb||[]).some(e=>DU[C.raumname.art(e)])&&!(C.M.fallrohr||[]).length)return[];try{const v=rechnen();return v?v.W:[]}catch(e){return[]}});
function blatt(){const DP=C.detailplan;if(!DP||!DP.EX){C.say('Planblatt: Ansicht «Kanalisationsplan» unter «Planblatt» aufs Blatt ziehen.');return}
 DP.EX.kan=DP.EX.kan||{titel:'Kanalisationsplan',planart:'Werkplan',n:['Kanalisationsplan','Kanalisationspläne'],sc:'1:100',leer:'Keine Apparate und keine Fallrohre im Modell.',L:()=>hat()?[['kan','']]:[],vp:()=>[['ka:plan',100]],
  angaben:(E,z,blk)=>{const v=rechnen(),A=blk('Kanalisation'),k=K();z(A,'sys','System',k.sys==='misch'?'Mischsystem':'Trennsystem');z(A,'mat','Leitungen',k.mat+', '+k.gef+' %');z(A,'an','Anschluss',v&&!v.X.offen?'gesetzt':'');return['Werte SN 592 000:2012 / Geberit, Ausgabe 2024 prüfen.','Grundleitung '+f2(k.t0)+' m unter FB (Annahme).']}};
 DP.bereit.then(()=>C.say(DP.plan('kan')))}
// Gezeichnete Form fürs Messen und Vermassen (Fang an Mitte, Rand und Rohrkanten): Modellmeter, null wenn die Kanalisation nicht sichtbar ist
function formen(){if(!KA.an)return null;const v=rechnen();if(!v)return null;const {N,E}=v,kanten=[],kreise=[];
 for(const e of E){if(e.red)continue;const a=N[e.a].p,b=N[e.b].p,d=sub(b,a),L=len(d);if(L<1e-6)continue;const h=rohrB(e.DN)/2,n=[-d[1]/L*h,d[0]/L*h];kanten.push([add(a,n),add(b,n)],[sub(a,n),sub(b,n)])}
 for(const n of N){for(const s2 of n.src)if(s2.k==='fs')kreise.push({c:s2.p.slice(),r:fsR(n)});if(n.sch||n.Ezu)kreise.push({c:n.p.slice(),r:(n.dm||.8)/2})}
 return{kanten,kreise}}
C.kanal={rechnen,an,umriss,quellen,get offen(){return KA.an},blatt,KA,formen};

/* ================= Werkleitungen aus DXF (LV95) übernehmen ================= */
// Swisscom-Netzauskunft u. a. liefern DXF in LV95-Metern (26.12.2026). Übernommen wird nur, was im DXF steht: Linien (LWPOLYLINE, LINE),
// Schächte/Punkte (CIRCLE) und Texte (TEXT) als bestehende Leitung des gewählten Werks. Tiefen enthält das DXF nicht.
function dxfWerk(txt){const L=String(txt).split(/\r?\n/),E=[];let sec='',e=null,neuSec=false;
 for(let i=0;i+1<L.length;i+=2){const c=L[i].trim(),v=L[i+1].trim();if(c==='0'&&v==='SECTION'){neuSec=true;continue}if(c==='2'&&neuSec){sec=v;neuSec=false;continue}if(sec!=='ENTITIES')continue;
  if(c==='0'){e={t:v,g:[]};E.push(e)}else if(e)e.g.push([+c,v])}
 const out=[];for(const e of E){const g=e.g,ly=(g.find(x=>x[0]===8)||[])[1]||'',num=k=>{const x=g.find(y=>y[0]===k);return x?+x[1]:NaN};
  if(e.t==='LWPOLYLINE'){const P=[];let x=null;for(const [c,v] of g){if(c===10)x=+v;else if(c===20&&x!=null){P.push([x,+v]);x=null}}if(P.length>1)out.push({k:'',ly,P})}
  else if(e.t==='LINE'){const P=[[num(10),num(20)],[num(11),num(21)]];if(P.flat().every(isFinite))out.push({k:'',ly,P})}
  else if(e.t==='CIRCLE'){const p=[num(10),num(20)];if(p.every(isFinite))out.push({k:'k',ly,p,r:num(40)||.3})}
  else if(e.t==='INSERT'){const p=[num(10),num(20)];if(p.every(isFinite))out.push({k:'k',ly,p,r:.3})}// Schacht/Punkt als Block (Sunrise): Lage aus dem Einfügepunkt
  else if(e.t==='TEXT'||e.t==='MTEXT'){const p=[num(10),num(20)];let t=g.filter(x=>x[0]===3||x[0]===1).map(x=>x[1]).join('');if(e.t==='MTEXT')t=t.replace(/\\P/g,' ').replace(/\\[A-Za-z][^;]*;/g,'').replace(/[{}]/g,'').trim();
   if(p.every(isFinite)&&t)out.push({k:'t',ly,p,t,h:Math.min(.4,num(40)||.3),a:num(50)||0})}}
 return out}
function werkDxfLaden(file){const g=C.GEL&&C.GEL.G();if(!(g&&g.o&&isFinite(g.o[0]))){C.say('Das Projekt hat noch keine Lage in LV95: zuerst die Parzelle laden.');return}
 file.text().then(txt=>{const D=dxfWerk(txt);if(!D.length){C.say('Im DXF habe ich keine Linien gefunden.');return}
  const lv=q=>q[0]>2.4e6&&q[0]<2.9e6&&q[1]>1.05e6&&q[1]<1.35e6;const alle=D.flatMap(d=>d.P||[d.p]);if(!alle.every(lv)){C.say('Das DXF liegt nicht in LV95-Koordinaten: bitte als Unterlage laden und nachzeichnen.');return}
  const r=-(g.rot||0)*Math.PI/180,cs=Math.cos(r),sn=Math.sin(r),M=q=>{const dx=q[0]-g.o[0],dy=q[1]-g.o[1];return[+(dx*cs-dy*sn).toFixed(3),+(dx*sn+dy*cs).toFixed(3)]};
  const med=KA.wlmed||(D.some(d=>/^UPC/i.test(d.ly))?'upc':'swisscom'),imp='WD'+Date.now().toString(36),ks=KS();if(!Array.isArray(ks.wl))ks.wl=[];
  const dm=/(\d{4})-(\d{2})-(\d{2})/.exec(file.name),datum=dm?dm[0]:null;// Datum der Auskunft aus dem Dateinamen (…_JJJJ-MM-TT), für die Warnung «älter als 3 Monate»
  for(const d of D){const w={id:imp+'_'+ks.wl.length,med,st:'best',imp,datei:file.name,datum,ly:d.ly};if(d.k==='k'){w.k='k';w.p=M(d.p);w.r=d.r}else if(d.k==='t'){w.k='t';w.p=M(d.p);w.t=d.t;w.h=d.h;w.a=d.a+r*180/Math.PI}else w.P=d.P.map(M);ks.wl.push(w)}
  C.commit();C.say(`${WL[med].n} aus «${file.name}»: ${D.filter(d=>!d.k).length} Linien, ${D.filter(d=>d.k==='k').length} Schächte, ${D.filter(d=>d.k==='t').length} Texte übernommen (bestehend, lagerichtig LV95). Tiefen stehen nicht im DXF.`);C.renderPlan();C.renderProps&&C.renderProps()})}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-kabtn="wldxf"],[data-kawlimpweg]');if(!t||!KA.an)return;
 if(t.dataset.kawlimpweg){const ks=KS();ks.wl=(ks.wl||[]).filter(w=>w.imp!==t.dataset.kawlimpweg);C.commit();C.renderPlan();C.renderProps&&C.renderProps();return}
 let fi=document.getElementById('ka_wldxf');if(!fi){fi=document.createElement('input');fi.type='file';fi.id='ka_wldxf';fi.accept='.dxf';fi.style.display='none';fi.onchange=()=>{const f=fi.files[0];fi.value='';if(f)werkDxfLaden(f)};document.body.appendChild(fi)}fi.click()});
document.addEventListener('change',e=>{const t=e.target;if(t.matches&&t.matches('[data-kawlmed]'))KA.wlmed=t.value});
