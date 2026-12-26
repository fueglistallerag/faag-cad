// mod:fenstertueren – Fenster und Türen als parametrische Typen wie die Revit-Familien des Büros (Marc, Mail 14.12.2026).
// Drei Standardtypen: «FE 2tlg DrehKipp mit Stulp» 2000×1400 (3-fach-IV), «FE 2tlg Hebeschiebefenster» (Schienen, fester und
// HS-Flügel, Höhe ab FBOK, Schwelle/Dichtung), «Stahlzarge Innentür flächenbündig» ML 1080×2140 und 880×2140 (EI 30, Grösse
// über Mauerlichtmass oder lichten Durchgang, Bandseite, DIN-Richtung).
// - Typ = Parametersatz (Einbau, Rahmen, Flügel/Stulp, Glas, Griff, Leibung, Fensterbank innen/aussen, Storen, Material,
//   HS-Schienen, Zarge). Standardtypen im Code, eigene und angepasste in M.ftypen (gleiche Id überschreibt den Standard).
// - Öffnung: Feld ft = Typ-Id. Grösse, Brüstung, Lage, Flügel, Öffnungsart, Storen bleiben Felder der Öffnung (wie bisher)
//   und werden beim Zuweisen und beim Ändern des Typs nachgeführt. Öffnungen ohne ft zeichnen sich wie bisher.
// - Setzen: Typen stehen als Vorlagen «FT_<id>» in der Fenster-/Türvorlage (Kern FTPL/TTPL, T.x). Rechtsklick › Typ,
//   rechts in den Eigenschaften, Typ bearbeiten/duplizieren im Dialog (Leiste Zeichnen › Öffnungen › «Fenster-/Türtypen»).
// - Darstellung: 1:100 zwei Linien, 1:50 Rahmenprofil, Anschlag, Flügel und Öffnungsart gestrichelt, Fensterbänke,
//   Leibungsschräge, Zarge mit Falz; Masse als Bruch Breite/Höhe. Fassade und Schnitt aus denselben Parametern.
const C=window.CAD;const H=C.HOOKS;
H.ctx=H.ctx||[];H.winElev=H.winElev||[];H.openFit=H.openFit||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const esc=s=>C.esc(String(s==null?'':s)),cmv=x=>Math.round(x*1000)/10,f1=v=>(+v).toFixed(1);
const BR='#9a5b13';
const angOf=I=>C.txtW(I.u);
C.HATCH.fbstein={g:'#dcd6cc',m:'voll'};C.MATNAME.fbstein='Naturstein';if(C.COL3)C.COL3.fbstein=0xdcd6cc;

/* ================= Typen ================= */
const DEF={
 fe:{kind:'fenster',art:'fe',w:1.2,h:1.4,sill:.9,fl:1,stulp:false,oa:'dk',lage:'mw',frei:.02,rb:.07,rt:.078,fb:.055,glas:'3-fach-IV 4/16/4/16/4, Ug 0.6',griff:'Olive Alu',leib:0,
  fbiMat:'Stein',fbiUe:.03,fbaMat:'Metall',fbaUe:.04,fbaTropf:true,fbaNeig:5,sk:'',skh:.25,mat:'Holz-Metall'},
 hs:{kind:'fenster',art:'hs',w:3.0,h:2.3,sill:0,fl:2,stulp:false,oa:'s',lage:'mw',frei:.02,rb:.08,rt:.167,fb:.07,glas:'3-fach-IV 4/16/4/16/4, Ug 0.6',griff:'HS-Griff Alu',leib:0,
  fbiMat:'keine',fbiUe:0,fbaMat:'Metall',fbaUe:.04,fbaTropf:true,fbaNeig:3,sk:'',skh:.25,mat:'Holz-Metall',sch:2,schw:.02,dicht:'Bürstendichtung, schwellenlos (SIA 500)'},
 stz:{kind:'tuer',art:'stz',w:1.08,h:2.14,zf:.04,zfo:.035,blatt:.04,ei:'EI 30',besch:'Drückergarnitur Edelstahl, Bänder 3D verstellbar',mb:'ml',mat:'Stahl'}};
const STD=[
 {id:'DKS',art:'fe',name:'FE 2tlg DrehKipp mit Stulp',w:2.0,h:1.4,sill:.9,fl:2,stulp:true,oa:'dk'},
 {id:'HS2',art:'hs',name:'FE 2tlg Hebeschiebefenster'},
 {id:'STZ108',art:'stz',name:'Stahlzarge Innentür flächenbündig ML 1080×2140',w:1.08,h:2.14},
 {id:'STZ88',art:'stz',name:'Stahlzarge Innentür flächenbündig ML 880×2140',w:.88,h:2.14}];
const userT=()=>(C.M&&Array.isArray(C.M.ftypen))?C.M.ftypen:[];
function typ(id){if(!id)return null;const b=userT().find(t=>t.id===id)||STD.find(t=>t.id===id);if(!b)return null;const art=b.art||STD.find(t=>t.id===id)?.art||'fe';const T=Object.assign({},DEF[art]||DEF.fe,STD.find(t=>t.id===id)||{},b,{art});
 if(T.kind==='fenster'&&art!=='hs'&&b.rb==null&&(STD.find(t=>t.id===id)||{}).rb==null&&C.rbStd)T.rb=C.rbStd();/* Rahmenbreite aus dem Projekt (Bürovorgabe 8 cm), eigener Wert im Typ bleibt */
 if(T.kind==='fenster'){/* ans = Überdeckung aus Rahmenbreite und sichtbarem Rahmen (C.lapO). Ältere Zeichnungen führen ans: 8 cm war die alte Vorgabe und gilt nicht mehr, ein eigener Wert bleibt */if(b.frei==null&&b.ans!=null&&Math.abs(b.ans-.08)>1e-6)T.frei=Math.max(0,T.rb-b.ans);T.ans=Math.max(0,T.rb-T.frei)}return T}
function allTypes(kind){const L=STD.map(t=>typ(t.id));for(const u of userT())if(!STD.some(t=>t.id===u.id))L.push(typ(u.id));return L.filter(T=>T&&(!kind||T.kind===kind))}
const isStd=id=>STD.some(t=>t.id===id);
const users=id=>C.M.open.filter(o=>o.ft===id);
// Grösse lichter Durchgang (Stahlzarge): LD = ML − 2 × Zargenfalz, Höhe LD = ML − Falz oben
const ld=(o,T)=>({w:Math.max(.1,o.w-2*T.zf),h:Math.max(.1,o.h-T.zfo)});

/* Vorlagen im Kern (Fenster F / Tür T): «FT_<id>» */
function tplX(T){const x={ft:T.id};if(T.kind==='fenster'){x.fl=T.fl;x.oa=T.oa;x.lage=T.lage;x.mat=T.mat;if(T.sk){x.sk=T.sk;x.skh=T.skh}}else x.mb=T.mb;return x}
let TSIG='';
function syncTpl(force){const sig=JSON.stringify(allTypes().map(T=>[T.id,T.name,T.w,T.h,T.sill,T.fl,T.oa,T.lage,T.sk,T.mb]));if(!force&&sig===TSIG)return;TSIG=sig;
 for(const L of [C.FTPL,C.TTPL])for(let i=L.length-1;i>=0;i--)if(String(L[i].id).startsWith('FT_'))L.splice(i,1);
 for(const T of allTypes())(T.kind==='fenster'?C.FTPL:C.TTPL).push({id:'FT_'+T.id,name:T.name,w:T.w,h:T.h,sill:T.kind==='fenster'?T.sill:0,x:tplX(T)})}
syncTpl(true);
C.HOOKS.start.push(()=>{if(C.M&&C.M.ftypen&&!Array.isArray(C.M.ftypen))C.M.ftypen=[];syncTpl(true)});
// Vorlage im Kern gewechselt (Eigenschaften «Vorlage») → Typ passt nicht mehr: ft weg
H.refresh.push(()=>{syncTpl();if(!C.M||!C.M.open)return;for(const o of C.M.open)if(o.ft&&o.tpl&&o.tpl!=='frei'&&!String(o.tpl).startsWith('FT_'))delete o.ft});

/* Typ einer Öffnung zuweisen, Parameter in die Öffnung übernehmen */
function fitW(o){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return;const f=C.fitOpening(w,o.t,o.w,o);if(f&&f.err){if(H.openFit.length)H.openFit.forEach(g=>g(o))}else if(f&&f.t!==undefined)o.t=f.t}
function applyType(o,T,keepSize){o.ft=T.id;o.tpl='FT_'+T.id;if(!keepSize){o.w=T.w;o.h=T.h}
 if(T.kind==='fenster'){if(!keepSize){o.sill=T.sill;C.rahmenverb.dazu(o)}o.fl=T.fl;o.oa=T.oa;o.lage=T.lage;o.mat=T.mat;if(T.sk){o.sk=T.sk;o.skh=T.skh}else delete o.sk}
 else{o.sill=0;if(!o.mb)o.mb=T.mb;delete o.art}
 fitW(o)}
// Änderung am Typ → alle Öffnungen mit diesem Typ nachführen (nur die Felder, die die Öffnung selbst trägt)
const INST={w:'w',h:'h',sill:'sill',fl:'fl',oa:'oa',lage:'lage',mat:'mat',sk:'sk',skh:'skh'};
function propagate(T,k){if(!INST[k])return;for(const o of users(T.id)){if(T.kind!=='fenster'&&!['w','h'].includes(k))continue;if(k==='sk'&&!T.sk)delete o.sk;else o[INST[k]]=k==='h'?T.h+(+o.rvo||0)+(+o.rvu||0):k==='w'?T.w+(+o.rvl||0)+(+o.rvr||0):k==='sill'?Math.max(0,T.sill-(+o.rvu||0)):T[k];/* mod:rahmenverb */if(k==='w')fitW(o)}}
function ownType(id){if(!C.M.ftypen)C.M.ftypen=[];let u=C.M.ftypen.find(t=>t.id===id);if(!u){const T=typ(id);u=JSON.parse(JSON.stringify(T));C.M.ftypen.push(u)}return u}
function setParam(id,k,v){const u=ownType(id);u[k]=v;propagate(typ(id),k);syncTpl(true)}
function dupType(id){const T=typ(id);if(!T)return null;let n=1;const ids=new Set(allTypes().map(t=>t.id));while(ids.has('U'+n))n++;const u=JSON.parse(JSON.stringify(T));u.id='U'+n;u.name=T.name+' Kopie';
 if(!C.M.ftypen)C.M.ftypen=[];C.M.ftypen.push(u);syncTpl(true);return u}
function delType(id){if(isStd(id)){const i=userT().findIndex(t=>t.id===id);if(i>=0){C.M.ftypen.splice(i,1);syncTpl(true);return 'Standardwerte wiederhergestellt'}return null}
 if(users(id).length)return null;const i=userT().findIndex(t=>t.id===id);if(i>=0)C.M.ftypen.splice(i,1);syncTpl(true);return 'gelöscht'}
// DIN-Richtung (DIN 107 / SN EN 12519): Blick auf die Seite, zu der die Tür aufgeht; Bänder rechts = DIN rechts
function dinOf(o){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return'';const I=C.infC.get(w.id)||C.info(w);const g=o.swing==='out'?-1:1,v=mul(I.n,-g),r=[v[1],-v[0]],hd=o.hinge==='r'?I.u:mul(I.u,-1);return dot(hd,r)>0?'r':'l'}
function setDin(o,d){if(dinOf(o)!==d)o.hinge=o.hinge==='r'?'l':'r'}

/* ================= Grundriss ================= */
const colOf=(x,w,isS)=>{const pc=C.phCol(x);return isS?'#0a84ff':(pc&&pc!==C.phCol(w))?pc:'#111'};
function fgeo(x,I,T){const n=I.ly.length,si=Math.sign(I.d[0]-I.d[n])||1,rt=T.rt,lg=x.lage||T.lage||'mw';let f0;
 if(lg==='innen')f0=I.d[I.core]-si*rt;else if(lg==='daemm'){const k=I.ly[n-1][0]==='putz'?n-1:n;f0=I.d[k]}else f0=C.kF(x,I);
 const hasD=C.deckt(x,I);return{n,si,f0,f1:f0+si*rt,lap:hasD?C.lapO(x):0,din:I.d[0],dout:I.d[n],lg}}
function bruch(c,ang,fs,isS,x,wt,ht,extra,tx){return `<g pointer-events="none" data-ft="bruch" font-family="${C.FONT}" font-size="${f1(fs)}" fill="${isS?'#0a84ff':'#111'}" text-anchor="middle" transform="translate(${f1(c[0])},${f1(c[1])}) rotate(${f1(ang)})">`+
 (x.kind==='tuer'&&C.scale<=50?C.werk50.tuerText(x,fs,BR,1):x.nr?`<text y="${f1(-fs*1.3)}" fill="${BR}" data-tx="o:${x.id}:nr">${esc(x.nr)}</text>`:'')+`<text y="${f1(-fs*.15)}"${tx?` data-tx="o:${x.id}:w"`:''}>${wt}</text><line x1="${f1(-fs*1.3)}" x2="${f1(fs*1.3)}" y1="${f1(fs*.2)}" y2="${f1(fs*.2)}" stroke="currentColor" stroke-width="${C.lw(.13)}"/><text y="${f1(fs*1.15)}"${tx?` data-tx="o:${x.id}:h"`:''}>${ht}</text>`+(extra?`<text y="${f1(fs*2.3)}" font-size="${f1(fs*.85)}">${esc(extra)}</text>`:'')+'</g>'}

function winSym(x,w,isS,T){const I=C.infC.get(w.id);if(!I)return null;const G=fgeo(x,I,T),{si,f0,f1:fi,din,dout}=G,LO=x.t-x.w/2,HI=x.t+x.w/2,FL=C.fenL(x)/* mod:rahmenverb */,lo=FL.t-FL.w/2,hi=FL.t+FL.w/2,lapL=G.lap?C.lapS(x,'l'):0,lapR=G.lap?C.lapS(x,'r'):0,Q=(t,d)=>C.pt(I,t,d),lw=C.lw,col=colOf(x,w,isS),big=C.scale<=50,T_=C.T;
 const P=(pts,fill,wd,at='')=>`<polygon points="${C.PL(pts.map(q=>Q(q[0],q[1])))}" fill="${fill}" stroke="${wd?col:'none'}" stroke-width="${wd||0}" stroke-linejoin="miter"${at}/>`;
 const L=(a,b,wd,da='')=>{const p=C.W2S(Q(a[0],a[1])),q=C.W2S(Q(b[0],b[1]));return `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${col}" stroke-width="${wd}"${da?` stroke-dasharray="${da}"`:''}/>`};
 const R=(t0,t1,d0,d1)=>[[t0,d0],[t1,d0],[t1,d1],[t0,d1]];
 let s=`<polygon data-id="${x.id}" points="${C.PL(R(LO,HI,din,dout).map(q=>Q(q[0],q[1])))}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.6:.01}" stroke="none"/>`;
 const hs=T.art==='hs'||x.oa==='s',oa=x.oa||T.oa,fest=oa==='fest',nf=fest&&!x.teil&&T.oa!=='fest'?1:Math.max(1,Math.min(6,+x.fl||T.fl||1))/* mod:raumfenster bis 6 */,da=`${T_(1.2)} ${T_(.8)}`,rt=Math.abs(fi-f0);// mod:baukasten Festverglasung ohne Teilung
 let e=C.rvPlan(x,I,f0,fi,col);
 if(!big){// 1:100: zwei Linien (Rahmen aussen und innen), Enden geschlossen
  e+=L([lo,f0],[hi,f0],lw(.25))+L([lo,fi],[hi,fi],lw(.25))+L([lo,f0],[lo,fi],lw(.13))+L([hi,f0],[hi,fi],lw(.13));
 }else{
  const sill=x.sill||0;
  // Leibungsschräge innen
  if(+T.leib>0){const off=Math.abs(din-fi)*Math.tan(Math.min(45,+T.leib)*Math.PI/180);for(const [t0,k] of [[LO,1],[HI,-1]]){e+=P([[t0,fi],[t0,din],[t0-k*off,din]],'#fff',0)+L([t0,fi],[t0-k*off,din],lw(.25))}}
  // Fensterbank innen und aussen (unter der Schnittebene, dünn), sonst Brüstungslinien
  if(sill>.05){
   if(T.fbiMat&&T.fbiMat!=='keine')e+=P(R(LO,HI,fi,din+si*(+T.fbiUe||0)),'#fff',lw(.18),' data-ft="fbi"');else e+=L([LO,din],[HI,din],lw(.18));
   if(T.fbaMat&&T.fbaMat!=='keine'){const dB=dout-si*(+T.fbaUe||0);e+=P(R(LO+lapL,HI-lapR,f0,dB),'#fff',lw(.18),' data-ft="fba"');if(T.fbaTropf)e+=L([LO+lapL,dB+si*.012],[HI-lapR,dB+si*.012],lw(.1))}
   else e+=L([LO+lapL,dout],[HI-lapR,dout],lw(.18))}
  // Blendrahmen (Rahmenbreite rb, Einbautiefe rt) mit Falz für den Flügel
  const rb=Math.min(+T.rb,FL.w/4),fb=Math.min(+T.fb,FL.w/6),fm=f0+si*rt*.5;
  e+=P(R(lo+rb*.5,hi-rb*.5,f0+si*.002,fi-si*.002),'#fff',0);
  if(!hs){
   for(const [t0,k] of [[lo,1],[hi,-1]]){const t1=t0+k*rb,tm=t0+k*rb*.55;e+=P([[t0,f0],[t1,f0],[t1,fm],[tm,fm],[tm,fi],[t0,fi]],'#fff',lw(.18),' data-ft="rahmen"')}
   const W=FL.w-2*rb*.55,stulp=!!T.stulp&&nf>1&&!fest,mull=!stulp&&nf>1?rb:0,ww=(W-(nf-1)*mull)/nf,a0=fm-si*.012,a1=fi-si*.004,edges=[];
   for(let j=0;j<nf;j++){const a=lo+rb*.55+j*(ww+mull),b=a+ww;
    if(j>0&&mull){const m0=a-mull;e+=P(R(m0,a,f0,fi),'#fff',lw(.18),' data-ft="pfosten"')}
    if(!fest){e+=P(R(a,a+fb,a0,a1),'#fff',lw(.13),' data-ft="fluegel"')+P(R(b-fb,b,a0,a1),'#fff',lw(.13),' data-ft="fluegel"');edges.push([a+fb,b-fb])}else edges.push([a,b])}
   if(stulp){for(let j=1;j<nf;j++){const tm=lo+rb*.55+j*ww;e+=P(R(tm-.015,tm+.015,fi-si*.012,fi+si*.004),'#fff',lw(.13),' data-ft="stulp"')}}
   const gm=(a0+a1)/2,gd=/3-fach|3fach|dreifach/i.test(T.glas||'')?.022:.012;
   for(const [a,b] of edges)if(b-a>.02){e+=P(R(a,b,gm-si*gd,gm+si*gd),'#8e959c',lw(.1),' data-ft="glas"');if(gd>.015)e+=L([a,gm],[b,gm],lw(.07)).replace(col,'#fff')}
   // Öffnungsart: Flügel 90° geöffnet und Bogen gestrichelt (nur Dreh/Dreh-Kipp)
   if(oa==='dk'||oa==='d'||oa==='k'){const inD=mul(I.n,si);
    for(let j=0;j<nf;j++){if(nf>1&&((x.fest==='l'&&j===0)||(x.fest==='r'&&j===nf-1)))continue;/* mod:raumfenster Festteil */const a=lo+rb*.55+j*(ww+mull),b=a+ww,hl=nf>=2?(j===0?'l':j===nf-1?'r':(x.hinge||'l')):(x.hinge||'l'),ht=hl==='l'?a:b,ot=hl==='l'?b:a,h0=Q(ht,din),le=add(h0,mul(inD,ww)),o0=Q(ot,din);
     if(C.kippAn(x,j,nf,oa))e+=C.kippSym(Q(ht,fi),Q(ot,fi),inD,col);if(oa==='k')continue;/* mod:zeichen */
     const A=C.W2S(h0),B=C.W2S(le),O=C.W2S(o0),r=ww*C.pv.s,sw=(cr(sub(le,h0),sub(o0,h0))>0)?0:1;
     e+=`<line data-ft="aufschlag" x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="${col}" stroke-width="${lw(.13)}" stroke-dasharray="${da}"/><path d="M${f1(B[0])} ${f1(B[1])}A${f1(r)} ${f1(r)} 0 0 ${sw} ${f1(O[0])} ${f1(O[1])}" fill="none" stroke="${col}" stroke-width="${lw(.13)}" stroke-dasharray="${da}"/>`}}
  }else{// Hebe-Schiebe: Blendrahmen, fester Flügel aussen, HS-Flügel innen, Pfeil in Laufrichtung
   e+=L([lo+rb,f0],[hi-rb,f0],lw(.13))+L([lo+rb,fi],[hi-rb,fi],lw(.13));// Rahmen unten / Schwelle (unter der Schnittebene)
   for(const [t0,k] of [[lo,1],[hi,-1]])e+=P(R(Math.min(t0,t0+k*rb),Math.max(t0,t0+k*rb),f0,fi),'#fff',lw(.18),' data-ft="rahmen"');
   const tA0=f0+si*rt*.08,tA1=f0+si*rt*.46,tB0=f0+si*rt*.54,tB1=fi-si*rt*.08,toL=(x.hinge||'l')==='l',ov=.04;
   const fix=toL?[lo+rb,FL.t+ov]:[FL.t-ov,hi-rb],mov=toL?[FL.t-ov,hi-rb]:[lo+rb,FL.t+ov];
   for(const [[a,b],d0,d1,k] of [[fix,tA0,tA1,'fest'],[mov,tB0,tB1,'hs']]){e+=P(R(a,b,d0,d1),'#fff',lw(.13),` data-ft="${k}"`)+P(R(a+fb,b-fb,(d0+d1)/2-si*.01,(d0+d1)/2+si*.01),'#8e959c',lw(.1),' data-ft="glas"')}
   const yA=fi+si*.06,a=mov[0]+(mov[1]-mov[0])*(toL?.75:.25),b=mov[0]+(mov[1]-mov[0])*(toL?.25:.75),A=C.W2S(Q(a,yA)),B=C.W2S(Q(b,yA)),u=[B[0]-A[0],B[1]-A[1]],l=Math.hypot(u[0],u[1])||1,k=Math.min(8,l*.25),ux=u[0]/l,uy=u[1]/l;
   e+=`<path data-ft="hspfeil" d="M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}M${f1(B[0]-ux*k-uy*k*.6)} ${f1(B[1]-uy*k+ux*k*.6)}L${f1(B[0])} ${f1(B[1])}L${f1(B[0]-ux*k+uy*k*.6)} ${f1(B[1]-uy*k-ux*k*.6)}" fill="none" stroke="${col}" stroke-width="${lw(.18)}"/>`}
  // Storenkasten / Rahmenverbreiterung in der Dämmung: über der Schnittebene, gestrichelt
  const NI=x.sk&&C.sonne&&C.sonne.nische(x);/* mod:sonnenschutz Kasten liegt über der Schnittebene: gestrichelt */if(NI){const dA=NI.kF,dB=NI.kB;{e+=P(R(lo+lap,hi-lap,dA,dB),'none',lw(.13),` data-ft="sk" stroke-dasharray="${da}"`);
   const fs=C.T(1.8);if(fs>=4){const c=C.W2S(Q(x.t,(dA+dB)/2));e+=`<text pointer-events="none" transform="translate(${f1(c[0])},${f1(c[1])}) rotate(${f1(angOf(I))})" text-anchor="middle" dominant-baseline="middle" font-family="${C.FONT}" font-size="${f1(Math.min(fs,Math.abs(dB-dA)*C.pv.s*.8))}" fill="#111">${C.sonne.ART[x.sk].kurz}</text>`}}}
 }
 // Beschriftung wie im Werkplan (braun Nummer und Typ, Koten) und Mass als Bruch innen
 const fs=C.T(2.0),ang=angOf(I);
 if(big&&C.fbs&&(C.chains||x.nr))e+=C.d50.fbsBlock(x,w,I,T.name,C.chains,isS,k=>C.W2S(Q(x.t,dout-si*C.pm(k)))).replace('data-d50="fbs"','data-ft="fbs"');
 // Bruch Breite/Höhe nur ohne Masskette (die Kette zeigt ihn schon), aussen vor der Fassade
 if(fs>=5&&!C.chains){const c=C.W2S(Q(x.t,dout-si*C.pm(big&&C.fbs?11:4.5)));e+=bruch(c,ang,fs,isS,{id:x.id},C.fmD(x.w),C.fmD(C.rohF(x).h),'',true)}
 return `<g data-id="${x.id}" data-ftyp="${esc(T.id)}">${s}${e}</g>`}

function doorSym(x,w,isS,T){const I=C.infC.get(w.id);if(!I)return null;const n=I.ly.length,lo=x.t-x.w/2,hi=x.t+x.w/2,Q=(t,d)=>C.pt(I,t,d),lw=C.lw,col=colOf(x,w,isS),big=C.scale<=50;
 const P=(pts,fill,wd,at='')=>`<polygon points="${C.PL(pts.map(q=>Q(q[0],q[1])))}" fill="${fill}" stroke="${wd?col:'none'}" stroke-width="${wd||0}" stroke-linejoin="miter"${at}/>`;
 const L=(a,b,wd)=>{const p=C.W2S(Q(a[0],a[1])),q=C.W2S(Q(b[0],b[1]));return `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${col}" stroke-width="${wd}"/>`};
 let s=`<polygon data-id="${x.id}" points="${C.PL([Q(lo,I.d[0]),Q(hi,I.d[0]),Q(hi,I.d[n]),Q(lo,I.d[n])])}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.6:.01}" stroke="none"/>`;
 const g=x.swing==='out'?-1:1,f=g>0?I.d[0]:I.d[n],fo=g>0?I.d[n]:I.d[0],zf=Math.min(+T.zf,x.w/4),bl=+T.blatt||.04,hs=x.hinge==='r'?hi:lo,os=x.hinge==='r'?lo:hi,k=x.hinge==='r'?-1:1;
 s+=L([lo,I.d[0]],[lo,I.d[n]],lw(.25))+L([hi,I.d[0]],[hi,I.d[n]],lw(.25));
 const wl=Math.max(.2,big?x.w-.028:x.w-2*zf),ht=hs+k*(big?.012:zf),d0=big?f+g*.012:f;// mod:zargeklick Türblatt im Falz (Aufschlagseite)
 if(big){// Stahlzarge (Umfassungszarge): Spiegel auf beiden Wandseiten, Falz für das flächenbündige Türblatt
  for(const [t0,kk] of [[lo,1],[hi,-1]])s+=P([[t0-kk*.025,f+g*.012],[t0+kk*.012,f+g*.012],[t0+kk*.012,f-g*(bl+.004)],[t0+kk*zf,f-g*(bl+.004)],[t0+kk*zf,fo-g*.012],/* mod:zargeklick Falz (schmale Seite) auf der Aufschlagseite */[t0-kk*.025,fo-g*.012],[t0-kk*.025,fo],[t0,fo],[t0,f],[t0-kk*.025,f]],'#fff',lw(.18),' data-ft="zarge"');
  s+=P([[ht,d0],[ht+k*bl,d0],[ht+k*bl,d0+g*wl],[ht,d0+g*wl]],'#fff',lw(.25),' data-ft="blatt"');
  s+=L([lo+zf,f],[hi-zf,f],lw(.13))}
 else s+=L([ht,d0],[ht,d0+g*wl],lw(.35));
 const h0=Q(ht,d0),leaf=Q(ht,d0+g*wl),o0=Q(os-k*(big?.012:zf),d0),A=C.W2S(leaf),B=C.W2S(o0),r=wl*C.pv.s,sw=cr(sub(leaf,h0),sub(o0,h0))>0?0:1;
 s+=C.griffSym(h0,mul(I.n,g),mul(I.u,k),wl,big?bl:0,col);
 s+=`<path data-ft="bogen" d="M${f1(A[0])} ${f1(A[1])}A${f1(r)} ${f1(r)} 0 0 ${sw} ${f1(B[0])} ${f1(B[1])}" fill="none" stroke="${col}" stroke-width="${lw(.13)}"/>`;
 // Mass als Bruch auf der Aufschlagseite: Mauerlicht (ML) oder lichter Durchgang (LD)
 const fs=C.T(2.0);if(fs>=5){const mb=x.mb||T.mb,L2=mb==='ld'?ld(x,T):{w:C.tuerMass(x,'w'),h:C.tuerMass(x,'h')}/* mod:leibung */,c=C.W2S(Q(x.t,f+g*C.pm(big?5.4:4.5)));
  s+=bruch(c,angOf(I),fs,isS,x,(mb==='ld'?'LD ':C.tuerLD(x))+C.fmD(L2.w),C.fmD(L2.h),big?T.ei:'',mb!=='ld')}
 return `<g data-id="${x.id}" data-ftyp="${esc(T.id)}">${s}</g>`}

H.openSym.unshift((x,w,isS)=>{if(!x.ft||x.art||x.ea)return null;const T=typ(x.ft);if(!T||T.kind!==x.kind)return null;
 try{return x.kind==='fenster'?winSym(x,w,isS,T):doorSym(x,w,isS,T)}catch(e){console.warn(e);return null}});

/* ================= Fassade und Schnitt ================= */
// Schnitt: Rahmen des Kerns durch die Profile des Typs ersetzen
// läuft nach mod/schnitt50.js (elevPost), ersetzt dessen allgemeines Fensterprofil bei Öffnungen mit Typ
H.elevPost.push(D0=>{const E=D0.E,cuts=D0.cuts;if(!E||!E.cut||!cuts)return;const M=C.M,pt=C.pt;
 const U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1];
 const ivCut=p=>{const us=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U(add(a,mul(sub(b,a),t))))}}return us.length>=2?[Math.min(...us),Math.max(...us)]:null};
 const rng=c=>c.poly?[Math.min(...c.poly.map(q=>q[0])),Math.max(...c.poly.map(q=>q[0])),Math.min(...c.poly.map(q=>q[1])),Math.max(...c.poly.map(q=>q[1]))]:[c.u0,c.u1,c.z0,c.z1];
 for(const o of M.open){if(!o.ft||o.art||o.ea)continue;const T=typ(o.ft);if(!T)continue;const w=M.walls.find(x=>x.id===o.wall);if(!w||!M.walls.includes(w))continue;const I=C.infC.get(w.id),lv=C.lvOf(w.lv);if(!I||!lv)continue;
  const n=I.ly.length,lo=o.t-o.w/2,hi=o.t+o.w/2,Qr=(dA,dB)=>[pt(I,lo,dA),pt(I,hi,dA),pt(I,hi,dB),pt(I,lo,dB)],full=Qr(I.d[0]-.2,I.d[n]+.2);const ds=full.map(Dp);if(!(Math.min(...ds)<0&&Math.max(...ds)>0))continue;
  const FL=T.kind==='fenster'?C.fenL(o):o,zu=lv.z+(o.sill||0),zo=zu+o.h,rv=C.rvO(o),zt=zo-rv/* mod:rahmenverb */,zb=lv.z+(+FL.sill||0),iv=ivCut(full);if(!iv)continue;
  for(let k=cuts.length-1;k>=0;k--){const c=cuts[k];if(c.ft)continue;const mine=c.s50==='fen'||(!c.poly&&['frame','glas','holz'].includes(c.mat));if(!mine)continue;const r=rng(c);
   if(r[0]>=iv[0]-.08&&r[1]<=iv[1]+.08&&r[2]>=zu-.12&&r[3]<=zo+.05)cuts.splice(k,1)}
  const A=(dA,dB,z0,z1,mat)=>{const j=ivCut(Qr(dA,dB));if(j&&z1>z0)cuts.push({u0:j[0],u1:j[1],z0,z1,mat,ft:o.id})};
  const uAt=d=>{const j=ivCut(Qr(d-.0005,d+.0005));return j?(j[0]+j[1])/2:null};
  if(T.kind==='fenster'){const G=fgeo(o,I,T),{si,f0,f1:fi,din,dout}=G,rb=+T.rb,fb=+T.fb,hs=T.art==='hs'||o.oa==='s',fest=(o.oa||T.oa)==='fest';
   if(FL!==o){const dF=[FL.t-FL.w/2,FL.t+FL.w/2].map(s=>Dp(pt(I,s,(f0+fi)/2)));if(!(Math.min(...dF)<0&&Math.max(...dF)>0)){A(f0,fi,zu,zo,'frame');continue}}// Schnitt durch die seitliche Verbreiterung
   const zr=hs?zb+(+T.schw||.02):zb;
   if(hs){A(f0,fi,zb,zr,'stahl');// Schwelle
    const ns=Math.max(1,Math.min(3,+T.sch||2));for(let j=0;j<ns;j++){const dm=f0+si*Math.abs(fi-f0)*(j+1)/(ns+1);A(dm-.005,dm+.005,zr,zr+.012,'stahl')}
    const dm=f0+si*Math.abs(fi-f0)*.7;A(dm-si*.03,dm+si*.03,zr+.014,zr+.014+fb,'frame');A(dm-si*.03,dm+si*.03,zt-rb-fb,zt-rb,'frame');A(dm-.009,dm+.009,zr+.014+fb,zt-rb-fb,'glas');
    const df=f0+si*Math.abs(fi-f0)*.3;A(df-si*.03,df+si*.03,zr+.014,zr+.014+fb,'frame');A(df-.009,df+.009,zr+.014+fb,zt-rb-fb,'glas');A(f0,fi,zt-rb,zt,'frame')}
   else{A(f0,fi,zb,zb+rb,'frame');A(f0,fi,zt-rb,zt,'frame');
    const s0=f0+si*Math.abs(fi-f0)*.18,s1=fi-si*.006,gm=(s0+s1)/2,gd=/3-fach|3fach|dreifach/i.test(T.glas||'')?.022:.012;
    if(!fest){A(s0,s1,zb+rb,zb+rb+fb,'frame');A(s0,s1,zt-rb-fb,zt-rb,'frame');A(gm-gd,gm+gd,zb+rb+fb,zt-rb-fb,'glas')}else A(gm-gd,gm+gd,zb+rb,zt-rb,'glas')}
   if(zb-zu>.002)A(f0,fi,zu,zb,'frame');if(rv>.002)A(f0,fi,zt,zo,'frame');// Rahmenverbreiterung; die Dämmung davor kommt in einem Stück aus dem Kern
   // Fensterbank aussen: Neigung, Überstand, Tropfnase
   if((+FL.sill||0)>.05&&T.fbaMat&&T.fbaMat!=='keine'){const zb=G.lap&&o.lage!=='daemm'&&!C.ansF(o)?lv.z+(+FL.sill||0):zu,st=T.fbaMat==='Stein',th=st?.04:.012,dI=f0+si*.02,dO=dout-si*(+T.fbaUe||0),uI=uAt(dI),uO=uAt(dO);
    if(uI!=null&&uO!=null){const drop=Math.abs(dI-dO)*Math.tan((+T.fbaNeig||0)*Math.PI/180),zI=zb-.003,zO=zI-drop,sg=Math.sign(uO-uI)||1,tn=T.fbaTropf?(st?.015:.03):0;
     const poly=[[uI,zI],[uO,zO],[uO,zO-th-tn],[uO-sg*Math.min(.012,th),zO-th-tn],[uO-sg*Math.min(.012,th),zO-th],[uI,zI-th]];if(!tn)poly.splice(3,2);
     cuts.push({poly,mat:st?'fbstein':'stahl',ft:o.id})}}
   // Fensterbank innen
   if((o.sill||0)>.3&&T.fbiMat&&T.fbiMat!=='keine')A(fi,din+si*(+T.fbiUe||0),zu-(T.fbiMat==='Metall'?.012:.025),zu,T.fbiMat==='Holz'?'holz':T.fbiMat==='Metall'?'stahl':'fbstein')}
  else if(T.art==='stz'){const g=o.swing==='out'?-1:1,f=g>0?I.d[0]:I.d[n],fo=g>0?I.d[n]:I.d[0],L2=ld(o,T),bl=+T.blatt||.04;
   A(f+g*.012,fo-g*.012,zt-.004,zt,'stahl');A(f+g*.012,f-g*(bl+.004),zt-T.zfo,zt-T.zfo+.004,'stahl');A(f+g*.012,f-g*(bl+.004),zt-T.zfo,zt,'frame');
   A(f+g*.012,f+g*.012-g*bl,zb+.008,zb+L2.h+.012,'holz')}}});

// Fassade/Ansicht: Fenster und Tür nach Typ zeichnen (vor den Koten/Nummern der anderen Erweiterungen)
H.elevDraw.unshift(D=>{let o='';const lw=C.lw,P=(u,z)=>C.W2S([u,z]).map(v=>v.toFixed(1)).join(','),E=D.E,big=C.scale<=50;
 const R=(u0,u1,z0,z1,fill,wd,at='')=>`<polygon${at} points="${P(u0,z0)} ${P(u1,z0)} ${P(u1,z1)} ${P(u0,z1)}" fill="${fill}" stroke="#222" stroke-width="${lw(wd)}" pointer-events="none"/>`;
 const Ln=(a,b,c,d,wd,da='')=>`<path d="M${P(a,b)}L${P(c,d)}" fill="none" stroke="#222" stroke-width="${lw(wd)}"${da?` stroke-dasharray="${da}"`:''} pointer-events="none"/>`;
 const U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1];
 // Was davor steht (Balkonbrüstung, Deckenstirn), verdeckt das Fenster: Maske aus den näheren Flächen (Plankontrolle 911 A8, 24.12.2026)
 let nM=0;const vor=i=>D.items.filter(j=>(j.t==='f'||j.t==='p'&&!j.offen&&j.fill!=='none'&&j.z0!=null)&&j.d<i.d-.01&&j.u0<i.u1&&j.u1>i.u0&&(j.z0??-1e9)<i.z1&&(j.z1??1e9)>i.z0);
 const maske=i=>{const V=vor(i);if(!V.length)return['',''];const id='ftm'+(++nM)+'_'+Math.round(i.u0*1000);return[`<mask id="${id}" maskUnits="userSpaceOnUse"><rect x="-100000" y="-100000" width="200000" height="200000" fill="#fff"/>${V.map(j=>j.pts?`<polygon points="${j.pts.map(q=>P(q[0],q[1])).join(' ')}" fill="#000"/>`:`<polygon points="${P(j.u0,j.z0)} ${P(j.u1,j.z0)} ${P(j.u1,j.z1)} ${P(j.u0,j.z1)}" fill="#000"/>`).join('')}</mask>`,` mask="url(#${id})"`]};
 for(const i of D.items){const x=i.o;if(!x||!x.ft||x.art||x.ea)continue;const T=typ(x.ft);if(!T)continue;const [mk,ma]=maske(i);o+=mk;
  if(i.t==='w'&&T.kind==='fenster'){const q=i.un||[0,0,0,0],u0=i.u0+q[0],u1=i.u1-q[1],z0=i.z0+q[2],z1=i.z1-q[3]/* mod:rahmenverb ohne die sichtbaren Verbreiterungen */,hs=T.art==='hs'||x.oa==='s',ft=(+C.fenL(x).sill||0)<.05,oa=x.oa||T.oa,fest=oa==='fest';
   const rb=Math.min(Math.max(0,+T.rb-(i.lap||0)),(u1-u0)/4)/* sichtbarer Rahmen */,rp=Math.min(+T.rb,(u1-u0)/4),fb=Math.min(+T.fb,(u1-u0)/6),zr=hs?z0+(+T.schw||.02):z0,nf=hs?2:fest&&!x.teil&&T.oa!=='fest'?1:Math.max(1,Math.min(6,+x.fl||T.fl||1))/* mod:raumfenster bis 6 */,stulp=hs||(!!T.stulp&&nf>1&&!fest),mull=!stulp&&nf>1?rp:0;// mod:baukasten
   o+=`<g data-ft="ansicht" data-ftyp="${esc(T.id)}"${ma}>`;
   if(i.bank&&T.fbaMat&&T.fbaMat!=='keine'){const lp=i.lap||0,th=T.fbaMat==='Stein'?.05:.03;o+=R(u0-lp-.02,u1+lp+.02,i.z0-th,i.z0,'#fff',.25,' data-ft="fba"');if(T.fbaTropf)o+=Ln(u0-lp-.02,i.z0-th+.012,u1+lp+.02,i.z0-th+.012,.1)}
   if(q.some(v=>v>.002))o+=R(i.u0,i.u1,i.z0,i.z1,'#fff',.25,' data-rv="ansicht"');o+=R(u0,u1,z0,z1,'#fff',.25);if(hs)o+=Ln(u0,zr,u1,zr,.18);
   const W=u1-u0-2*rb,ww=(W-(nf-1)*mull)/nf,h0=zr+rp*(hs?.5:1),h1=z1-rb;
   for(let f=0;f<nf;f++){const a=u0+rb+f*(ww+mull),b=a+ww;if(f>0&&mull)o+=R(a-mull,a,h0,h1,'#fff',.13,' data-ft="pfosten"');
    if(!fest){o+=R(a,b,h0,h1,'#fff',.13,' data-ft="fluegel"');o+=R(a+fb,b-fb,h0+fb,h1-fb,'#e3eef7',.13)}else o+=R(a,b,h0,h1,'#e3eef7',.13);
    const wx=(H.winElev||[]).map(g=>{try{return g(i,{f,nf,g0:a,g1:b,h0,h1,ft,hs})}catch(_){return null}}).find(r=>r!=null);if(wx)o+=wx}
   // mod:sonnenschutz: der Kasten liegt unsichtbar in der Dämmung und steht darum nicht in der Fassade (Christian 25.12.2026)
   o+='</g>'}
  else if(i.t==='d'&&T.art==='stz'){const u0=i.u0,u1=i.u1,z0=i.z0,z1=i.z1,zf=Math.min(+T.zf,(u1-u0)/4),zfo=+T.zfo,w=C.M.walls.find(v=>v.id===x.wall),I=w&&C.infC.get(w.id);
   o+=`<g data-ft="ansicht" data-ftyp="${esc(T.id)}"${ma}>`+R(u0-.025,u1+.025,z0,z1+.025,'#fff',.25,' data-ft="zarge"')+R(u0+zf-.012,u1-zf+.012,z0+.008,z1-zfo+.012,'#f3ead8',.13,' data-ft="blatt"');
   if(I&&big){const hu=U(C.pt(I,x.hinge==='r'?x.t+x.w/2:x.t-x.w/2,0)),hl=Math.abs(hu-u0)<Math.abs(hu-u1),hx=hl?u0+zf:u1-zf,ox=hl?u1-zf:u0+zf,zm=(z0+z1-zfo)/2,da=`${C.T(1.2)} ${C.T(.8)}`;
    o+=Ln(ox,z0+.008,hx,zm,.13,da)+Ln(hx,zm,ox,z1-zfo,.13,da)+R(ox+(hl?-.09:.03),ox+(hl?-.03:.09),z0+1.03,z0+1.06,'#fff',.13,' data-ft="griff"')}
   o+='</g>'}}
 return o});

/* ================= Eigenschaften, Rechtsklick, Dialog ================= */
const FIELDS=[// [Schlüssel, Bezeichnung, Art, Auswahl, für Arten, Gruppe]
 ['name','Name','txt',null,'fe hs stz','Typ'],
 ['w','Breite (ML) cm','cm',null,'fe hs stz','Grösse'],['h','Höhe (ML) cm','cm',null,'fe hs stz','Grösse'],['sill','Brüstung cm','cm',null,'fe','Grösse'],['sill','Höhe ab FBOK cm','cm',null,'hs','Grösse'],
 ['lage','Einbautiefe','sel',[['mw','aussen Mauerwerk bündig'],['innen','innen bündig'],['daemm','Dämmung bündig']],'fe hs','Einbau'],
 ['frei','Rahmen aussen sichtbar cm','cm',null,'fe hs','Einbau'],['leib','Leibungsschräge innen °','n',null,'fe hs','Einbau'],
 ['rb','Rahmenbreite cm','cm',null,'fe hs','Rahmen und Flügel'],['rt','Rahmentiefe cm','cm',null,'fe hs','Rahmen und Flügel'],['fb','Flügelrahmen cm','cm',null,'fe hs','Rahmen und Flügel'],
 ['fl','Flügel','sel',[[1,'1'],[2,'2'],[3,'3']],'fe','Rahmen und Flügel'],['stulp','mit Stulp (ohne Pfosten)','bool',null,'fe','Rahmen und Flügel'],
 ['oa','Öffnungsart','sel',[['dk','Dreh-Kipp'],['d','Dreh'],['k','Kipp'],['fest','Fest']],'fe','Rahmen und Flügel'],
 ['sch','Schienen','sel',[[1,'1'],[2,'2'],[3,'3']],'hs','Hebeschiebefenster'],['schw','Schwelle ab FBOK cm','cm',null,'hs','Hebeschiebefenster'],['dicht','Dichtung','txt',null,'hs','Hebeschiebefenster'],
 ['glas','Glasaufbau','txt',null,'fe hs','Glas und Griff'],['griff','Griff','txt',null,'fe hs','Glas und Griff'],
 ['fbiMat','Fensterbank innen','sel',[['keine','keine'],['Stein','Stein'],['Holz','Holz'],['Metall','Metall']],'fe hs','Fensterbank'],['fbiUe','Überstand innen cm','cm',null,'fe hs','Fensterbank'],
 ['fbaMat','Fensterbank aussen','sel',[['keine','keine'],['Metall','Metall'],['Stein','Stein']],'fe hs','Fensterbank'],['fbaUe','Überstand aussen cm (3–4)','cm',null,'fe hs','Fensterbank'],
 ['fbaTropf','Tropfnase','bool',null,'fe hs','Fensterbank'],['fbaNeig','Neigung aussen °','n',null,'fe hs','Fensterbank'],
 ['sk','Sonnenschutz','sel',[['','keiner'],['raff','Rafflamellen'],['roll','Rollladen'],['zip','Senkrechtmarkise'],['schieb','Schiebeladen'],['falt','Faltladen']],'fe hs','Sonnenschutz'],['skh','Kastenhöhe cm (25 = automatisch)','cm',null,'fe hs','Sonnenschutz'],
 ['zf','Zargenfalz seitlich cm','cm',null,'stz','Zarge'],['zfo','Zargenfalz oben cm','cm',null,'stz','Zarge'],['blatt','Türblatt cm','cm',null,'stz','Zarge'],
 ['ei','Feuerwiderstand (VKF)','sel',[['','keiner'],['EI 30','EI 30'],['EI 60','EI 60']],'stz','Zarge'],['mb','Grösse über','sel',[['ml','Mauerlichtmass (ML)'],['ld','lichten Durchgang (LD)']],'stz','Zarge'],['besch','Beschläge','txt',null,'stz','Zarge'],
 ['mat','Material','sel',null,'fe hs stz','Material']];
const matOpts=T=>T.kind==='fenster'?C.FMAT.map(m=>[m,m]):[['Stahl','Stahl'],['Stahl roh','Stahl roh (bauseits gestrichen)'],['Holz','Holz']];
function fieldHtml(T,f){const [k,lbl,ty,opts0]=f,v=T[k],opts=k==='mat'?matOpts(T):opts0;let inp;
 if(ty==='sel')inp=`<select data-fp="${k}">${opts.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v??'')?' selected':''}>${esc(b)}</option>`).join('')}</select>`;
 else if(ty==='bool')inp=`<input type="checkbox" data-fp="${k}"${v?' checked':''}>`;
 else if(ty==='txt')inp=`<input type="text" data-fp="${k}" value="${esc(v)}">`;
 else inp=`<input type="text" inputmode="decimal" data-fp="${k}" value="${ty==='cm'?cmv(+v||0):esc(v??0)}">`;
 return `<label class="fr"><span>${esc(lbl)}</span>${inp}</label>`}
function readField(k,ty,el){if(ty==='bool')return el.checked;if(ty==='txt')return el.value.trim();if(ty==='sel'){const v=el.value;return['fl','sch'].includes(k)?+v:v}const n=C.numv(el.value);if(isNaN(n))return null;return ty==='cm'?n/100:n}

const CSS=`#ftDlg{position:fixed;z-index:2000;left:50%;top:50%;transform:translate(-50%,-50%);width:760px;max-width:96vw;max-height:88vh;display:flex;flex-direction:column;background:#fff;border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.28);font:12.5px/1.35 system-ui,sans-serif;color:#0a2540}
#ftDlg .hd{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #e5e9ee;font-weight:600;font-size:14px}#ftDlg .hd button{border:0;background:none;font-size:18px;cursor:pointer;color:#6b7280}
#ftDlg .bd{display:flex;min-height:0;flex:1}#ftDlg .li{width:230px;border-right:1px solid #e5e9ee;overflow:auto;padding:8px}#ftDlg .li h5{margin:8px 4px 4px;font-size:11px;color:#6b7280;font-weight:600;text-transform:uppercase}
#ftDlg .li button{display:block;width:100%;text-align:left;border:1px solid transparent;background:none;border-radius:7px;padding:5px 7px;cursor:pointer;font-size:12px;color:#0a2540}#ftDlg .li button.on{background:#e8f2ff;border-color:#0a84ff}#ftDlg .li small{display:block;color:#6b7280;font-size:10.5px}
#ftDlg .fm{flex:1;overflow:auto;padding:8px 14px;display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;align-content:start}#ftDlg fieldset{border:0;border-top:1px solid #eef1f4;margin:0;padding:6px 0 2px;grid-column:span 1}#ftDlg legend{font-weight:600;font-size:11.5px;color:#0a84ff;padding:0 4px 0 0}
#ftDlg .fr{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:3px 0}#ftDlg .fr span{color:#4b5563}#ftDlg .fr input[type=text],#ftDlg .fr select{width:150px;border:1px solid #c9d2dc;border-radius:5px;padding:3px 5px;font:12.5px system-ui,sans-serif}
#ftDlg .ft{display:flex;gap:8px;align-items:center;padding:9px 14px;border-top:1px solid #e5e9ee}#ftDlg .ft span{flex:1;color:#6b7280}#ftDlg .ft button{border:1px solid #c9d2dc;background:#fff;border-radius:7px;padding:5px 11px;cursor:pointer;font-size:12px}#ftDlg .ft button:disabled{opacity:.45;cursor:default}#ftDlg .ft button.pri{background:#0a84ff;border-color:#0a84ff;color:#fff}
#ftDlg svg.pv{grid-column:span 2;width:100%;height:120px;background:#fafbfc;border:1px solid #eef1f4;border-radius:8px}`;
{const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}
let DLG=null;// {cur:id, box}
function preview(T){// kleine Ansicht aus den Parametern (Fassade von aussen)
 const W=T.w,Hh=T.h,sc=Math.min(300/W,95/Hh),ox=(700-W*sc)/2,oy=108;const X=u=>(ox+u*sc).toFixed(1),Y=z=>(oy-z*sc).toFixed(1),R=(u0,u1,z0,z1,fill,sw=1)=>`<rect x="${X(u0)}" y="${Y(z1)}" width="${(Math.max(0,u1-u0)*sc).toFixed(1)}" height="${(Math.max(0,z1-z0)*sc).toFixed(1)}" fill="${fill}" stroke="#222" stroke-width="${sw}"/>`;
 let s='';if(T.kind==='fenster'){const hs=T.art==='hs',rb=+T.rb,fb=+T.fb,nf=hs?2:+T.fl||1,fest=T.oa==='fest',stulp=hs||(T.stulp&&nf>1&&!fest),mull=!stulp&&nf>1?rb:0,zr=hs?+T.schw||.02:0,ww=(W-2*rb-(nf-1)*mull)/nf;
  if(!hs&&T.fbaMat!=='keine')s+=R(-.03,W+.03,-.04,0,'#fff',.8);s+=R(0,W,zr,Hh,'#fff',1.4);
  for(let f=0;f<nf;f++){const a=rb+f*(ww+mull),b=a+ww;if(!fest)s+=R(a,b,zr+rb*(hs?.5:1),Hh-rb,'#fff',.8);s+=R(a+(fest?0:fb),b-(fest?0:fb),zr+rb*(hs?.5:1)+(fest?0:fb),Hh-rb-(fest?0:fb),'#e3eef7',.8)}
  if(T.sk)s+=R(0,W,Hh,Hh+(+T.skh||.25),'none',.8).replace('/>',' stroke-dasharray="4 3"/>')}
 else{const zf=+T.zf;s+=R(-.025,W+.025,0,Hh+.025,'#fff',1.4)+R(zf-.012,W-zf+.012,.008,Hh-T.zfo+.012,'#f3ead8',.8)}
 const L2=T.kind==='tuer'?ld(T,T):null;
 return `<svg class="pv" viewBox="0 0 700 120"><text x="8" y="16" font-size="11" fill="#6b7280">${esc(T.name)} · ${cmv(W)}×${cmv(Hh)}${L2?' · LD '+cmv(L2.w)+'×'+cmv(L2.h):''}${T.ei?' · '+esc(T.ei):''}</text>${s}</svg>`}
function dlgHtml(){const T=typ(DLG.cur)||allTypes()[0];DLG.cur=T.id;const art=T.art,grp={};
 for(const f of FIELDS){if(!f[4].split(' ').includes(art))continue;(grp[f[5]]=grp[f[5]]||[]).push(f)}
 const li=k=>allTypes(k).map(t=>`<button data-ftd-sel="${esc(t.id)}" class="${t.id===T.id?'on':''}">${esc(t.name)}<small>${cmv(t.w)}×${cmv(t.h)}${isStd(t.id)?' · Standard':' · eigener Typ'}${users(t.id).length?' · '+users(t.id).length+'×':''}</small></button>`).join('');
 const nU=users(T.id).length,std=isStd(T.id),mod=std&&userT().some(u=>u.id===T.id);
 return `<div class="hd"><span>Fenster- und Türtypen</span><button data-ftd="x" title="Schliessen">×</button></div><div class="bd"><div class="li"><h5>Fenster</h5>${li('fenster')}<h5>Türen</h5>${li('tuer')}</div>`+
  `<div class="fm">${preview(T)}${Object.entries(grp).map(([g,fs])=>`<fieldset><legend>${esc(g)}</legend>${fs.map(f=>fieldHtml(T,f)).join('')}</fieldset>`).join('')}</div></div>`+
  `<div class="ft"><span>${nU?nU+' Öffnung'+(nU>1?'en':'')+' mit diesem Typ – Änderungen gelten für alle.':'Noch keine Öffnung mit diesem Typ.'}</span>`+
  `<button data-ftd="dup">Duplizieren</button>${std?(mod?'<button data-ftd="del">Standard wiederherstellen</button>':''):`<button data-ftd="del"${nU?' disabled title="Typ wird verwendet"':''}>Löschen</button>`}${C.sel&&C.M.open.some(o=>o.id===C.sel&&o.kind===T.kind)?'<button data-ftd="assign">Gewählter Öffnung zuweisen</button>':''}<button class="pri" data-ftd="x">Fertig</button></div>`}
function openDlg(id){if(!DLG){const d=document.createElement('div');d.id='ftDlg';document.body.appendChild(d);DLG={box:d,cur:id};
  d.addEventListener('pointerdown',e=>e.stopPropagation());d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')closeDlg();if(e.key==='Enter'&&e.target.dataset.fp)e.target.blur()});
  d.addEventListener('click',dlgClick);d.addEventListener('change',dlgChange)}
 if(id)DLG.cur=id;drawDlg();C.say('Fenster- und Türtypen: links Typ wählen, rechts Parameter ändern. Gilt für alle Öffnungen mit diesem Typ.')}
function drawDlg(){if(!DLG)return;const fm=DLG.box.querySelector('.fm'),sc=fm?fm.scrollTop:0;DLG.box.innerHTML=dlgHtml();const f2=DLG.box.querySelector('.fm');if(f2)f2.scrollTop=sc}
function closeDlg(){if(!DLG)return;DLG.box.remove();DLG=null}
function dlgClick(e){const s=e.target.closest('[data-ftd-sel]');if(s){DLG.cur=s.dataset.ftdSel;drawDlg();return}const b=e.target.closest('[data-ftd]');if(!b)return;const a=b.dataset.ftd;
 if(a==='x'){closeDlg();return}
 if(a==='dup'){const u=dupType(DLG.cur);if(u){DLG.cur=u.id;C.commit();C.say('Typ «'+u.name+'» angelegt. Namen und Parameter rechts anpassen.')}drawDlg();setTimeout(()=>{const i=DLG&&DLG.box.querySelector('[data-fp="name"]');if(i){i.focus();i.select()}},0);return}
 if(a==='del'){const id=DLG.cur,T=typ(id),r=delType(id);if(r){if(!isStd(id))DLG.cur=allTypes(T.kind)[0].id;C.commit();C.say('Typ «'+T.name+'»: '+r+'.')}drawDlg();return}
 if(a==='assign'){const o=C.M.open.find(x=>x.id===C.sel);const T=typ(DLG.cur);if(o&&T&&o.kind===T.kind){applyType(o,T);C.commit();C.say(C.on(o)+': Typ «'+T.name+'».')}drawDlg();return}}
function dlgChange(e){const el=e.target.closest('[data-fp]');if(!el)return;const k=el.dataset.fp,f=FIELDS.find(q=>q[0]===k);if(!f)return;const v=readField(k,f[2],el);if(v==null||(f[2]==='txt'&&k==='name'&&!v)){drawDlg();return}
 if(f[2]==='cm'&&(v<0||v>8)){C.say('Wert ausserhalb des Bereichs.');drawDlg();return}
 setParam(DLG.cur,k,v);C.commit();drawDlg()}
C.ftypen={typ,allTypes,applyType,dupType,setParam,openDlg,closeDlg,dinOf,setDin,ld,get DLG(){return DLG}};

// Eigenschaften rechts: Typ, Typ bearbeiten/duplizieren, Stahlzarge: Massbezug ML/LD, DIN-Richtung
H.propsAdd.push((el,id)=>{if(!el||!id||C.kindOf(id)!=='open'||el.art||el.ea||!['fenster','tuer'].includes(el.kind))return'';const T=typ(el.ft);
 let h=`<div class="ftbox" style="margin:8px 0;padding:7px 8px;border:1px solid #d5e3f5;border-radius:8px;background:#f7fbff"><p class="ttl" style="margin:0 0 4px;font-size:12.5px">Typ (parametrisch)</p>`+
  C.row('Typ',`<select data-ftk="typ"><option value="">– ohne Typ –</option>${allTypes(el.kind).map(t=>`<option value="${esc(t.id)}"${t.id===el.ft?' selected':''}>${esc(t.name)}</option>`).join('')}</select>`);
 if(T){if(T.kind==='tuer'){const mb=el.mb||T.mb,L2=ld(el,T);
   h+=C.row('Grösse über',`<select data-ftk="mb"><option value="ml"${mb==='ml'?' selected':''}>Mauerlicht ML</option><option value="ld"${mb==='ld'?' selected':''}>lichter Durchgang LD</option></select>`);
   h+=mb==='ld'?C.row('LD Breite cm',`<input type="text" data-ftk="ldw" value="${cmv(L2.w)}">`)+C.row('LD Höhe cm',`<input type="text" data-ftk="ldh" value="${cmv(L2.h)}">`):'';
   h+=`<p class="sub" data-ft="mass">ML ${cmv(el.w)}×${cmv(el.h)} · LD ${cmv(L2.w)}×${cmv(L2.h)} (Zargenfalz ${cmv(T.zf)} cm)${T.ei?' · '+esc(T.ei):''}</p>`;
   h+=C.row('DIN-Richtung',`<select data-ftk="din"><option value="l"${dinOf(el)==='l'?' selected':''}>DIN links</option><option value="r"${dinOf(el)==='r'?' selected':''}>DIN rechts</option></select>`)}
  else h+=`<p class="sub" data-ft="info">${esc(T.glas)} · Rahmen ${cmv(T.rb)} cm · Anschlag ${cmv(T.ans)} cm${T.art==='hs'?' · '+T.sch+' Schienen, Schwelle '+cmv(T.schw)+' cm ab FBOK':''}${T.fbaMat!=='keine'?' · Fensterbank aussen '+esc(T.fbaMat):''}</p>`;
  h+=`<div class="btns"><button class="ib" data-ftb="edit">Typ bearbeiten …</button><button class="ib" data-ftb="dup">Typ duplizieren</button></div>`}
 else h+=`<p class="sub">Typ wählen: Rahmen, Glas, Fensterbank, Zarge usw. kommen aus dem Typ. <a href="#" data-ftb="edit">Typen …</a></p>`;
 return h+'</div>'});
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('[data-ftk]');if(!el)return;const o=C.M.open.find(x=>x.id===C.sel);if(!o)return;const k=el.dataset.ftk;
 if(k==='typ'){if(!el.value){delete o.ft;o.tpl='frei';C.commit();C.say(C.on(o)+': ohne Typ.');return}const T=typ(el.value);if(T){applyType(o,T);C.commit();C.say(C.on(o)+': Typ «'+T.name+'».')}return}
 const T=typ(o.ft);if(!T)return;
 if(k==='mb'){o.mb=el.value;C.commit();return}
 if(k==='din'){setDin(o,el.value);C.commit();C.say(C.on(o)+': DIN '+(el.value==='l'?'links':'rechts')+'.');return}
 if(k==='ldw'||k==='ldh'){const n=C.numv(el.value);if(isNaN(n)||n<20||n>400){C.say('Wert in cm eintippen.');C.refresh();return}
  if(k==='ldw'){o.w=n/100+2*T.zf;fitW(o)}else o.h=n/100+T.zfo;o.tpl='frei';C.commit();const L2=ld(o,T);C.say(`${C.on(o)}: LD ${cmv(L2.w)}×${cmv(L2.h)} = ML ${cmv(o.w)}×${cmv(o.h)}.`)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ftb]');if(!b)return;e.preventDefault();const o=C.M.open.find(x=>x.id===C.sel);const a=b.dataset.ftb;
 if(a==='edit')openDlg(o&&o.ft);else if(a==='dup'&&o&&o.ft){const u=dupType(o.ft);if(u){applyType(o,typ(u.id),true);C.commit();openDlg(u.id)}}});

// Rechtsklick › Typ
H.ctx.push((el,id)=>{if(!el||C.kindOf(id)!=='open'||el.art||el.ea||!['fenster','tuer'].includes(el.kind))return null;const o=el,T=typ(o.ft);
 const tg=()=>{const ids=C.kontext&&C.kontext.selIds?C.kontext.selIds():[o.id];const L=ids.map(i=>C.M.open.find(x=>x.id===i)).filter(x=>x&&x.kind===o.kind&&!x.art&&!x.ea);return L.length?L:[o]};
 return[{t:'Typ: '+(T?T.name:'ohne'),key:'›',sub:()=>[...allTypes(o.kind).map(t=>({t:t.name+(o.ft===t.id?' ✓':''),f:()=>{const L=tg();L.forEach(x=>applyType(x,t));C.commit();C.say((L.length>1?L.length+' Öffnungen':C.on(o))+': Typ «'+t.name+'». Ctrl+Z holt zurück.')}})),
  {t:'Typ bearbeiten …',f:()=>openDlg(o.ft)},...(T?[{t:'Typ duplizieren …',f:()=>{const u=dupType(o.ft);if(u){applyType(o,typ(u.id),true);C.commit();openDlg(u.id)}}}]:[])]}]});

// Werkzeug Fenster/Tür: Hinweis und Knopf zu den Typen
H.toolOpt.push(t=>t==='fenster'||t==='tuer'?`<p class="sub">Vorlagen «FE …»/«Stahlzarge …» sind parametrische Typen (wie Revit-Familien). <button class="ib" data-ftb="edit">Typen bearbeiten …</button></p>`:'');
C.RB&&C.RB.extra&&C.RB.extra.push(()=>({tab:'Zeichnen',group:'Öffnungen',icon:'<rect x="4" y="3" width="16" height="18"/><path d="M12 3v18M4 12h16" opacity=".6"/><path d="M15 21a3 3 0 0 0-3-3" stroke-dasharray="1.5 1.5"/>',label:'Fenster/Tür',title:'Fenster- und Türtypen bearbeiten, duplizieren, zuweisen',run(){openDlg(C.sel&&(C.M.open.find(o=>o.id===C.sel)||{}).ft)},on:()=>!!DLG}));
H.commands.push(s=>{if(/^(fenstertypen|türtypen|tuertypen|typen fenster|typen türen|fenster- ?und türtypen)$/.test(s)){openDlg();return 'Fenster- und Türtypen geöffnet.'}
 let m;if((m=s.match(/^typ (dks|hs2|stz108|stz88|u\d+)$/))){const o=C.M.open.find(x=>x.id===C.sel);const T=typ(m[1].toUpperCase());if(!o||!T||o.kind!==T.kind)return 'Zuerst ein passendes Fenster bzw. eine Tür wählen.';applyType(o,T);C.commit();return C.on(o)+': Typ «'+T.name+'».'}});
H.refresh.push(()=>{if(DLG&&!document.body.contains(DLG.box))DLG=null});
