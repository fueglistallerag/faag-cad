// mod:bnoregeln – Gemeinderegeln neben der Zonentabelle (Christian 22.12.2026: «Wieso prüft CAD nicht Gemeinderegeln? … was man dürfte. Plus
// auch, wie viel das man abgraben dürfte. Das steht überall in diesen BNOs drinnen.»)
//  Quelle: BAUZENTRO, Einstellungen › Akquise › Gemeinderegeln (/api/cad/projekt → regeln), je Regel Wert, Paragraf, Wortlaut, Herkunft
//  (BNO · KANTON = BNO sagt nichts, es gilt die BauV · KEINE = keine Vorgabe · OFFEN = niemand hat nachgesehen) und ob das Büro sie bestätigt
//  hat. ERSATZ unten nur fürs CAD ohne BAUZENTRO (gelesen am 22.12.2026, gleiche Werte wie dort).
//  Geprüft: Abgrabung am Untergeschoss je Fassade, Kniestock und Hangabzug (über mod/pruefung.js), Geschosshöhe wo die BNO keine Höhen kennt.
//  Abgrabung (BauV AG § 23 Abs. 2): «Soweit die Gemeinde nichts anderes festlegt, dürfen Untergeschosse auf höchstens einem Drittel der
//  Fassadenlänge abgegraben werden.» Gilt je einzelne Fassade; Freilegen für Türen, Fenster und Garagentore zählt (Voser Rechtsanwälte,
//  lexpress Baurecht 23). Kellerfenster mit Lichtschacht zählen hier nicht, die Praxis dazu ist offen.
//  Abgegraben = neues Terrain tiefer als das massgebende, höchstens bis OK Boden des Geschosses darüber. Öffnungen im UG, die unter dem
//  massgebenden Terrain beginnen, zählen mit, auch wenn noch kein neues Terrain gezeichnet ist.
import {BNO} from './pruefung.js';
const C=window.CAD,H=C.HOOKS,esc=s=>C.esc(String(s??'')),f2=v=>(+v).toFixed(2);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const G=()=>C.GEL.G(),TOL=.05;
const ART={abgrabungAnteil:['Abgrabung UG je Fassade','%',33.33,'BauV § 23 Abs. 2'],abgrabungAnteilTal:['Abgrabung UG talseitig am Hang','%'],abgrabungHoehe:['Abgrabung UG Höhe','m'],
 kniestock:['Kniestock','m',1.2,'BauV § 24 Abs. 1 lit. a'],geschosshoehe:['Geschosshöhe im Durchschnitt','m',3.2,'BauV § 22 Abs. 2'],
 hangAbzug10:['Hang 10–20 %: Gesamthöhe weniger','m'],hangAbzug20:['Hang über 20 %: Gesamthöhe weniger','m'],stuetzmauer:['Stützmauer Höhe','m',1.8,'BauV § 28 Abs. 1'],
 boeschung:['Böschung, steilste Neigung','1:n'],spielflaeche:['Spielfläche, mind. Anteil aGF','%'],gruenflaeche:['Grünfläche, mind. Anteil der unbebauten Fläche','%'],
 vorsprungTiefe:['Balkon/Erker im Grenzabstand: Tiefe ab Fassade','m',1.5,'BauV § 21 Abs. 1'],vorsprungAnteil:['Balkon/Erker im Grenzabstand: Anteil je Fassade','%',33.33,'BauV § 21 Abs. 1']};
const ERSATZ={
 4080:{g:'Villmergen',s:'BNO genehmigt 28.09.2022, Stand 26.06.2026',r:{hangAbzug10:[.5,'§ 7 Abs. 1 Fussnote **'],hangAbzug20:[1,'§ 7 Abs. 1 Fussnote **'],spielflaeche:[15,'§ 49 Abs. 1']}},
 4062:{g:'Berikon',s:'BNO genehmigt 04.11.2015',r:{kniestock:[.95,'§ 30 Abs. 1'],stuetzmauer:[1.8,'§ 44 Abs. 3'],spielflaeche:[15,'§ 41 Abs. 2']}},
 4081:{g:'Widen',s:'BNO Juni 2014',r:{abgrabungAnteilTal:[100,'§ 39 Abs. 1'],boeschung:[1.5,'§ 38 Abs. 1'],stuetzmauer:[1.8,'§ 38 Abs. 1'],spielflaeche:[20,'§ 50 Abs. 1']}},
 4075:{g:'Rudolfstetten-Friedlisberg',s:'BNO beschlossen 07.11.2025, genehmigt 21.10.2026',r:{abgrabungAnteil:[50,'§ 73 Abs. 1'],abgrabungHoehe:[3,'§ 73 Abs. 1'],hangAbzug10:[.5,'§ 17 Abs. 5'],hangAbzug20:[1,'§ 17 Abs. 5'],
  stuetzmauer:[1.8,'§ 72 Abs. 2'],boeschung:[1.5,'§ 72 Abs. 3'],spielflaeche:[15,'§ 62 Abs. 1'],gruenflaeche:[50,'§ 71 Abs. 2']}}};
const wt=(w,e)=>w==null?'–':e==='m'?f2(w)+' m':e==='%'?(Math.abs(w-33.33)<.01?'1/3':+(+w).toFixed(2)+' %'):Math.abs(w-1.5)<.001?'2:3':'1:'+(+w);

/* ================= Welche Regeln gelten ================= */
let BZ=null;// {bfs, gemeinde, fassung, hinweis, regeln}
function setzen(R,bfs){BZ=R&&Array.isArray(R.regeln)&&R.regeln.length?Object.assign({bfs:String(bfs||'')},R):null;AC=null;return!!BZ}
const bfsAkt=()=>{const g=G(),p=(C.pkGet&&C.pkGet())||{},t=BNO[(C.M.pruef||{}).gem];return String((g.parzQ&&g.parzQ.bfs)||p.bfs||(t&&t.bfs)||'').trim()};
function stand(){const bfs=bfsAkt(),E=ERSATZ[bfs],ag=!bfs||(+bfs>=4001&&+bfs<=4350);
 const T=Object.values(BNO).find(t=>String(t.bfs)===bfs),g=G(),gem=E?E.g:(g.parzQ&&g.parzQ.gem)||(T&&T.gemeinde)||'';
 const R={};for(const k in ART){const a=ART[k],b=E&&E.r[k];R[k]=b?{art:k,wert:b[0],herkunft:'BNO',paragraf:b[1],bestaetigt:false}:{art:k,wert:ag&&a[2]!=null?a[2]:null,herkunft:E?(a[2]!=null?'KANTON':'KEINE'):'OFFEN',paragraf:ag?a[3]||null:null,bestaetigt:false}}
 // Regeln aus BAUZENTRO gehen vor; eine Art, die ein älterer Stand dort noch nicht liefert, kommt aus R
 if(BZ&&(!bfs||!BZ.bfs||BZ.bfs===bfs))return{bfs,gemeinde:BZ.gemeinde,fassung:BZ.fassung||'',hinweis:BZ.hinweis||'',quelle:'BAUZENTRO',R:Object.assign(Object.fromEntries(Object.entries(R).map(([k,r])=>[k,{...r,ersatz:true}])),Object.fromEntries(BZ.regeln.map(r=>[r.art,r])))};
 return{bfs,gemeinde:gem,fassung:E?E.s:'',hinweis:'',quelle:E?'CAD':'',R}}
// Von Hand übersteuert (Näherbaurecht, Ausnahme …) nur mit Begründung; steht in der Meldung
const hand=k=>{const o=C.M.bnoR&&C.M.bnoR[k];return o&&o.wert!=null&&o.grund?o:null};
function regel(k,S){S=S||stand();const r=S.R[k]||{art:k,wert:null,herkunft:'OFFEN'},o=hand(k);return o?{...r,wert:o.wert,herkunft:'HAND',grund:o.grund}:r}
function quelle(r,S){S=S||stand();const g=S.gemeinde||'Gemeinde';return r.herkunft==='HAND'?`von Hand: ${r.grund}`:r.herkunft==='BNO'?`BNO ${g} ${r.paragraf||'(Paragraf fehlt)'}`:r.herkunft==='KANTON'?`${r.paragraf}; BNO ${g} sagt nichts`:r.herkunft==='OFFEN'?`${r.paragraf||'keine Regel'}; BNO ${g} nicht nachgesehen`:`BNO ${g}`}
const hang=()=>{try{const h=C.NW&&C.NW.hangCalc&&C.NW.hangCalc();return h&&h.mittel!=null?h:null}catch(e){return null}};
// Abzug an der Gesamthöhe am Hang
function hangAbzug(){const S=stand(),h=hang();if(!h||h.mittel<10)return{m:0,p:h?h.mittel:null,offen:!h&&regel('hangAbzug10',S).wert!=null};const r=regel(h.mittel>20?'hangAbzug20':'hangAbzug10',S);return{m:+r.wert||0,p:h.mittel,q:r.wert!=null?quelle(r,S):''}}

/* ================= Abgrabung am Untergeschoss ================= */
const seite=n=>{const v=RT(n,G().rot||0),w=(Math.atan2(v[0],v[1])*180/Math.PI+360)%360;return['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'][Math.round(w/45)%8]};
const flaeche=P=>{let s=0;P.forEach((a,i)=>{const b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]});return s/2};
// Kanten eines Umrisses, Normale nach aussen, gleich gerichtete Kanten = eine Fassade (Rücksprünge gehören dazu)
function seiten(P){const sg=flaeche(P)>0?1:-1,F=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],v=sub(b,a),L=len(v);if(L<.02)return;const u=mul(v,1/L),n=[u[1]*sg,-u[0]*sg];
  let f=F.find(x=>dot(x.n,n)>Math.cos(10*Math.PI/180));if(!f)F.push(f={n,k:[],L:0});f.k.push({a,b,u,L});f.L+=L});return F}
const vereint=I=>{const o=[];I.slice().sort((a,b)=>a[0]-b[0]).forEach(s=>{const l=o[o.length-1];if(l&&s[0]<=l[1]+1e-6){l[1]=Math.max(l[1],s[1]);l[2]=Math.max(l[2],s[2])}else o.push(s.slice())});return o};
let AC=null;
function abgrabung(){const M=C.M,NW=C.NW;if(!NW||!NW.levelGeo||!NW.levelKind)return null;const ug=M.levels.filter(l=>NW.levelKind(l)==='UG').sort((a,b)=>b.z-a.z)[0];if(!ug)return{kein:'Kein Untergeschoss.'};
 const geo=NW.levelGeo(ug.id),P=geo&&geo.gf;if(!P||P.length<3)return{kein:'Untergeschoss noch nicht gezeichnet.'};
 const g=G(),k=g.mass==='urs'&&(g.tp.urs||[]).length?'urs':(g.tp.gew||[]).length?'gew':null;if(!k)return{kein:'Terrain fehlt: Abgrabung am Untergeschoss nicht geprüft.'};
 const neu=(g.tp.neu||[]).length>0,zo=ug.z+ug.h,S=stand(),hg=hang(),tal=hg&&hg.mittel>10&&hg.geb?sub(hg.geb.lo.p,hg.geb.hi.p):null,tl=tal&&len(tal)>.01?mul(tal,1/len(tal)):null;
 const OE=M.open.filter(o=>o.ea!=='kellerfenster'&&(o.kind==='tuer'||o.kind==='fenster')).map(o=>({o,w:M.walls.find(w=>w.id===o.wall)})).filter(x=>x.w&&x.w.lv===ug.id&&C.infC.get(x.w.id)).map(({o})=>({id:o.id,w:+o.w,z:ug.z+(+o.sill||0),p:C.pt(C.infC.get(o.wall),o.t,0)}));
 const rA=regel('abgrabungAnteil',S),rT=regel('abgrabungAnteilTal',S),rH=regel('abgrabungHoehe',S);
 const key=JSON.stringify([P,g.ref,g.rot,k,g.tp[k].length,neu?C.GEL.tinKey?C.GEL.tinKey('neu'):g.tp.neu:0,C.GEL.tinKey?C.GEL.tinKey(k):0,zo,OE,rA,rT,rH,tl]);if(AC&&AC.key===key)return AC;
 let geb=[];try{const U=C.GEL.umriss()||[];geb=U.length?seiten(U.map(p=>p[0]).sort((a,b)=>Math.abs(flaeche(b))-Math.abs(flaeche(a)))[0]):[]}catch(e){}
 const F=seiten(P).filter(f=>f.L>.5).map(f=>{const st=.1,teile=[];let hm=0;
  for(const e of f.k){const I=[],n=Math.max(1,Math.round(e.L/st)),d=e.L/n;
   if(neu)for(let i=0;i<n;i++){const p=add(add(e.a,mul(e.u,(i+.5)*d)),mul(f.n,.05)),tm=C.GEL.hAt(k,p)-g.ref,tn=C.GEL.hAt('neu',p)-g.ref,t=Math.min(tm,zo)-tn;if(t>TOL)I.push([i*d,(i+1)*d,t])}
   for(const o of OE){const v=sub(o.p,e.a),s=dot(v,e.u),q=Math.abs(dot(v,f.n));if(q>.8||s<-.05||s>e.L+.05)continue;const p=add(e.a,mul(e.u,s)),t=Math.min(C.GEL.hAt(k,add(p,mul(f.n,.05)))-g.ref,zo)-o.z;if(t>TOL)I.push([Math.max(0,s-o.w/2),Math.min(e.L,s+o.w/2),t])}
   for(const s of vereint(I)){hm=Math.max(hm,s[2]);teile.push({a:add(e.a,mul(e.u,s[0])),b:add(e.a,mul(e.u,s[1])),L:s[1]-s[0],t:s[2]})}}
  // Länge der Fassade: die des Gebäudes über Terrain, wenn das UG (Einstellhalle) weiter reicht
  const o=geb.find(x=>dot(x.n,f.n)>Math.cos(10*Math.PI/180)),L=o?Math.min(o.L,f.L):f.L,ab=teile.reduce((s,t)=>s+t.L,0),t=!!tl&&dot(f.n,tl)>.7,r=t&&rT.wert!=null?rT:rA,max=r.wert==null?null:L*(Math.abs(r.wert-33.33)<.01?1/3:r.wert/100);
  return{n:f.n,name:seite(f.n),L,ab,hm,teile,tal:t,r,max,zuviel:max!=null&&ab>max+.01,zuhoch:rH.wert!=null&&hm>rH.wert+.01}});
 // gleiche Himmelsrichtung zweimal (schräge Grundrisse): durchnummerieren
 F.forEach((f,i)=>{const g2=F.filter(x=>x.name===f.name);if(g2.length>1&&!f.nr)g2.forEach((x,j)=>x.nr=j+1)});
 return AC={key,ug,neu,F,S,rA,rH,zo,k}}
const fn=f=>'Fassade '+f.name+(f.nr?' '+f.nr:'');

/* ================= Balkone, Erker im Grenzabstand ================= */
/* BauV AG § 21 Abs. 1 und 2: Vorspringende Gebäudeteile ragen höchstens 1.50 m über die Fassadenflucht und sind (ohne Dachvorsprünge und
   Vordächer) pro Gebäudeeinheit gesamthaft höchstens 1/3 des zugehörigen Fassadenabschnitts breit; dann dürfen sie den Grenzabstand
   unterschreiten. Gemessen ab der Fassade, nicht ab dem Grenzabstand. Wer das Mass überschreitet, ist Teil des Gebäudes (Erläuterungen BVU
   zum BNR), seine Vorderkante zählt. Im Strassenabstand gilt das Vorrecht nicht (Abs. 3).
   V = [{n, tief, von, bis, L, fk}]: fk Schlüssel der Fassade, von/bis Lage darauf, L Länge des Fassadenabschnitts.
   Übereinander liegende Balkone decken sich und zählen in der Breite einmal; ein zu tiefer zählt schon zum Gebäude und braucht keinen Anteil. */
function vorsprung(V){const S=stand(),rT=regel('vorsprungTiefe',S),rA=regel('vorsprungAnteil',S),T=rT.wert,A=rA.wert==null?null:Math.abs(rA.wert-33.33)<.01?1/3:rA.wert/100;
 const tiefOk=v=>T!=null&&v.tief<=T+.005,summe={};for(const v of V)if(tiefOk(v))(summe[v.fk]=summe[v.fk]||[]).push([Math.min(v.von,v.bis),Math.max(v.von,v.bis),0]);
 for(const k in summe)summe[k]=vereint(summe[k]).reduce((s,x)=>s+x[1]-x[0],0);
 return V.map(v=>{const maxBreit=A==null?null:v.L*A,sm=summe[v.fk]||0,r={n:v.n,fk:v.fk,tief:v.tief,maxTief:T,maxBreit,summe:sm,quelle:quelle(rT,S),ok:false};
  if(T==null||A==null)r.grund='zählt mit: für diese Gemeinde ist keine Regel erfasst';
  else if(!tiefOk(v))r.grund=`zählt mit: ${f2(v.tief)} m tief, frei sind ${f2(T)} m ab Fassade`;
  else if(sm>maxBreit+.005){r.quelle=quelle(rA,S);r.grund=`zählt mit: Vorsprünge dieser Fassade zusammen ${f2(sm)} m breit, frei sind ${wt(rA.wert,'%')} = ${f2(maxBreit)} m`}
  else{r.ok=true;r.grund=`zählt nicht: ${f2(v.tief)} m tief (max. ${f2(T)} m), zusammen ${f2(sm)} m breit (max. ${f2(maxBreit)} m)`}
  return r})}

/* ================= Prüfung ================= */
H.checks.push(()=>{const out=[];try{const S=stand();if(!C.M.walls.length)return out;
 const A=abgrabung();
 if(A&&A.kein){if(/Terrain/.test(A.kein))out.push(['i',A.kein,null,quelle(regel('abgrabungAnteil',S),S)])}
 else if(A){const id=(C.M.walls.find(w=>w.lv===A.ug.id)||{}).id||null;
  for(const f of A.F){if(!f.ab)continue;const q=quelle(f.r,S);
   out.push([f.zuviel?'f':'i',`Untergeschoss, ${fn(f)}: ${f2(f.ab)} m von ${f2(f.L)} m abgegraben (${Math.round(f.ab/f.L*100)} %)${f.max==null?', keine Vorgabe bekannt':`, erlaubt ${f.r.wert>=100?'die ganze Länge':wt(f.r.wert,'%')+' = '+f2(f.max)+' m'}`}${f.tal&&f.r.art==='abgrabungAnteilTal'?' (talseitig)':''}.`,id,q]);
   if(f.zuhoch)out.push(['f',`Untergeschoss, ${fn(f)}: ${f2(f.hm)} m hoch abgegraben, erlaubt ${f2(A.rH.wert)} m.`,id,quelle(A.rH,S)])}
  if(!A.F.some(f=>f.ab))out.push(['i',`Untergeschoss: nichts abgegraben${A.neu?'':' (neues Terrain nicht erfasst, keine Öffnung unter Terrain)'}. Erlaubt je Fassade ${wt(A.rA.wert,'%')}: ${A.F.filter(f=>f.max!=null).map(f=>f.name+(f.nr?' '+f.nr:'')+' '+f2(f.max)+' m').join(', ')}.`,id,quelle(A.rA,S)]);
  else if(!A.neu)out.push(['i','Abgrabung nur aus Türen und Fenstern im UG gerechnet: neues Terrain noch nicht erfasst.',id,quelle(A.rA,S)])}
 // Höhe der Geschosse, wo die BNO keine Gebäudehöhe kennt
 {const T=BNO[(C.M.pruef||{}).gem],z=T&&T.zonen[(C.M.pruef||{}).zone],r=regel('geschosshoehe',S);
  if(z&&r.wert!=null&&[z.gesamthoehe,z.fassadenhoehe,z.firsthoehe,z.gebaeudehoehe].every(v=>v==null)&&C.NW&&C.NW.levelKind){const L=C.M.levels.filter(l=>C.NW.levelKind(l)==='VG');
   if(L.length){const h=L.reduce((s,l)=>s+l.h,0)/L.length;out.push([h>r.wert+.005?'f':'i',`Geschosshöhe im Durchschnitt ${f2(h)} m, erlaubt ${f2(r.wert)} m (BNO ohne Gebäudehöhe).`,null,quelle(r,S)])}}}
 // Offenes und Unbestätigtes sagen, nicht still bestehen lassen
 if(S.gemeinde||S.bfs){const L=Object.keys(ART).map(k=>regel(k,S)),of=L.filter(r=>r.herkunft==='OFFEN'),wo='BAUZENTRO, Einstellungen › Akquise';
  if(of.length===L.length)out.push(['w',`Gemeinderegeln ${S.gemeinde||'dieser Gemeinde'} (Abgrabung, Kniestock, Hang …) noch nicht aus der BNO gelesen: es ist nur mit dem Kanton gerechnet.`,null,wo]);
  else{if(of.length)out.push(['w',`Gemeinderegeln ${S.gemeinde}: nicht nachgesehen sind ${of.map(r=>(ART[r.art]||[r.art])[0]).join(', ')}.`,null,wo]);
   if(L.some(r=>r.herkunft!=='OFFEN'&&r.herkunft!=='HAND'&&!r.ersatz&&!r.bestaetigt))out.push(['i',`Gemeinderegeln ${S.gemeinde} (${S.fassung||'BNO'}) vom Büro noch nicht bestätigt.`,null,wo])}}
}catch(e){console.warn('Gemeinderegeln',e)}return out});

/* ================= Zeichnen: abgegrabene Strecken im Grundriss des UG (nur beim Arbeiten, nie auf dem Blatt) ================= */
H.planDraw.push(lv=>{if(C.inVP||(C.viewMode!=='plan'&&C.viewMode!=='beide'))return'';{const l=C.lvOf(lv),NW=C.NW;if(!l||!NW||!NW.levelKind||NW.levelKind(l)!=='UG')return''}/* mod:tempo nur im Untergeschoss */let A=null;try{A=abgrabung()}catch(e){}if(!A||A.kein||lv!==A.ug.id)return'';let o='';const fs=Math.max(9,C.T(1.8));
 for(const f of A.F){if(!f.ab)continue;const col=f.zuviel||f.zuhoch?'#c0392b':'#2e7d32',off=mul(f.n,.3);
  for(const t of f.teile){const a=C.W2S(add(t.a,off)),b=C.W2S(add(t.b,off));o+=`<line data-abgr="1" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="4" stroke-opacity=".75"/>`}
  const T=f.teile.reduce((x,t)=>t.L>x.L?t:x),m=C.W2S(add(mul(add(T.a,T.b),.5),mul(f.n,-1.05)))/* innen, aussen stehen die Massketten */,v=sub(C.W2S(T.b),C.W2S(T.a));let w=Math.atan2(v[1],v[0])*180/Math.PI;if(w>90.5)w-=180;if(w<-89.5)w+=180;
  o+=`<text data-abgrtxt="1" x="${m[0].toFixed(1)}" y="${m[1].toFixed(1)}" transform="rotate(${w.toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)})" text-anchor="middle" dominant-baseline="middle" font-size="${fs.toFixed(1)}" font-family="${C.FONT||'Arial'}" fill="${col}" paint-order="stroke" stroke="#fff" stroke-width="3">abgegraben ${f2(f.ab)} m${f.max!=null?' von erlaubt '+f2(f.max)+' m':''}</text>`}
 return o?`<g data-bnoregeln="1" pointer-events="none">${o}</g>`:''});

/* ================= Situation rechts: was gilt ================= */
let AUF=false;
function box(){if(C.viewMode!=='sit')return'';const S=stand();if(!S.bfs&&!S.gemeinde)return'';const A=(()=>{try{return abgrabung()}catch(e){return null}})(),rA=regel('abgrabungAnteil',S),o=(C.M.bnoR||{}).abgrabungAnteil||{};
 let h=`<div data-bnorbox="1"><p class="ttl" style="margin-top:10px">Gemeinderegeln ${esc(S.gemeinde)}</p><p class="sub">Abgraben am UG: <b>${wt(rA.wert,'%')}</b> je Fassade <span style="color:#6b7280">(${esc(quelle(rA,S))})</span></p>`;
 if(A&&A.kein)h+=`<p class="sub">${esc(A.kein)}</p>`;
 else if(A)h+=`<table class="sub" style="width:100%;border-collapse:collapse"><tr style="color:#6b7280;text-align:right"><td style="text-align:left">Fassade</td><td>Länge</td><td>abgegraben</td><td>erlaubt</td></tr>${A.F.map(f=>`<tr data-abgrf="${esc(f.name)}" style="text-align:right${f.zuviel||f.zuhoch?';color:#c0392b;font-weight:600':''}"><td style="text-align:left">${esc(f.name)}${f.nr?' '+f.nr:''}${f.tal?' (Tal)':''}</td><td>${f2(f.L)}</td><td>${f.ab?f2(f.ab):'–'}</td><td>${f.max==null?'?':f2(f.max)}</td></tr>`).join('')}</table>`;
 h+=`<details data-bnordet="1"${AUF?' open':''}><summary class="sub" style="cursor:pointer">Alle Regeln, von Hand übersteuern</summary>${Object.keys(ART).map(k=>{const r=regel(k,S);return`<p class="sub" title="${esc(r.wortlaut||'')}">${esc(ART[k][0])}: <b>${r.herkunft==='OFFEN'&&r.wert==null?'nicht nachgesehen':r.herkunft==='KEINE'?'keine Vorgabe':wt(r.wert,ART[k][1])}</b>${r.herkunft==='KEINE'?'':` <span style="color:#6b7280">${esc(quelle(r,S))}</span>`}</p>`}).join('')}
  <p class="sub">${esc(S.fassung||'BNO nicht gelesen')}${S.hinweis?' · '+esc(S.hinweis):''}. Ändern und bestätigen: BAUZENTRO, Einstellungen › Akquise.</p>
  <p class="sub">Abgrabung in diesem Projekt: <input data-bnor="wert" type="number" min="0" max="100" style="width:56px" value="${o.wert!=null?esc(o.wert):''}"> % <input data-bnor="grund" placeholder="Begründung" style="width:150px" value="${esc(o.grund||'')}"></p></details></div>`;return h}
H.propsAdd.push(box);
document.addEventListener('toggle',e=>{if(e.target.matches&&e.target.matches('[data-bnordet]'))AUF=e.target.open},true);
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-bnor]');if(!t)return;const b=t.closest('[data-bnorbox]'),w=parseFloat(b.querySelector('[data-bnor="wert"]').value.replace(',','.')),g=b.querySelector('[data-bnor="grund"]').value.trim();
 C.M.bnoR=C.M.bnoR||{};if(!isFinite(w)&&!g)delete C.M.bnoR.abgrabungAnteil;else C.M.bnoR.abgrabungAnteil={wert:isFinite(w)?Math.max(0,Math.min(100,w)):null,grund:g};
 C.commit();C.say(!isFinite(w)&&!g?'Abgrabung: es gilt wieder die Regel der Gemeinde.':hand('abgrabungAnteil')?`Abgrabung von Hand: ${w} % je Fassade (${g}).`:isFinite(w)?'Für einen eigenen Wert braucht es eine Begründung.':'Wert in % fehlt noch.')});
H.start.push(()=>{AC=null});
// Gesamthöhe, die gilt: am Flachdach der eigene Wert der Zone, am Hang abzüglich; txt sagt, warum sie vom Tabellenwert abweicht
function gh(v,flachWert){if(v==null)return{v,txt:''};let txt='';const RG=C.roofGeo&&C.roofGeo();if(flachWert!=null&&(!RG||RG.typ==='flach')&&flachWert!==v){v=flachWert;txt='Flachdach'}
 const a=hangAbzug();if(a.m){v=v-a.m;txt+=(txt?', ':'')+`Hang ${a.p.toFixed(0)} %: −${f2(a.m)} m, ${a.q}`}return{v,txt}}
C.bnor={vorsprung,setzen,stand,regel,quelle,hangAbzug,gh,abgrabung,text(){const S=stand(),r=regel('abgrabungAnteil',S),t=regel('abgrabungAnteilTal',S),h=regel('abgrabungHoehe',S);
 return`Abgraben: höchstens ${wt(r.wert,'%')} je Fassade${h.wert!=null?', '+f2(h.wert)+' m hoch':''} (${quelle(r,S)})${t.wert!=null?`, talseitig am Hang ${t.wert>=100?'die ganze Länge':wt(t.wert,'%')} (${quelle(t,S)})`:''}.`}};
