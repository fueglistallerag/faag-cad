// mod:plankopf2 – Vorgaben Marc (14.12.2026) Punkte 4 und 5, baut auf mod/plankopf.js, mod/planausgabe.js, mod/ansichten.js,
// mod/fang.js und mod/georef.js auf:
//  a) Plankopf-Vorlagen «FAAG offizieller Plankopf» (A0–A4 hoch/quer), «FAAG A3 hoch», «FAAG nur A4», «Präsentation»
//     (ohne Technik, schmaler Plankopf). Änderungsliste Index / Datum / Kürzel / Beschreibung; «Neuer Index» setzt Datum und
//     Initialen selbst, der Plankopf zeigt den aktuellen Index. Schrift Arial (C.FONT). Elemente zu-/wegschaltbar (Kern, PKEL).
//  b) Exportprofile: PDF «AP» Ausführung, «BP» Baueingabe, «VP» Vorprojekt (Massstab, Wände schraffiert/schwarz/grau,
//     Umbau rot/gelb, Massketten), DXF «MuMZ ProR» mit Layernamen je Bauteil (Tabelle anpassbar).
//  c) Stifte 1–9 mit Breite je Massstab (Stift 3 = 0.25 mm bei 1:100, 0.35 mm bei 1:50); Materialien verweisen auf Stifte.
//     Linienstile und Füllmuster als erweiterbare Liste (Grundstock + eigene), nutzbar beim Zeichnen (mod/zeichnen2d.js).
//  d) Revit-Kürzel: zwei Buchstaben kurz nacheinander (WA, DR, WN, RM, DI, AL, MV, CO, RO, MM, TR, SL, OF, TX, TG, VV,
//     ZA, RP, CM, GR, LL …). Einzeltasten bleiben, wie sie sind.
//  e) Projektnorden / geografischer Norden: Grundriss gerade oder gedreht wie LV95 (C.geo.rot aus mod/georef.js).
//  f) Referenzlinien (Revit «Referenzebene»): Werkzeug P, mit Namen, in allen Geschossen, nicht im Druck, fangbar.
const C=window.CAD,H=C.HOOKS,VX=C.VX;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??''));
const heute=()=>new Date().toLocaleDateString('de-CH');
const LSG=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const LSS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const r2=v=>Math.round(v*100)/100;
const DEG=Math.PI/180;

/* =================================================================== a) Plankopf-Vorlagen */
const FMTS=['A4','A3','A2','A1','A0'];
const TECH=['projnr','plannr','format','gez','planart','index','legende','phasen','aend','ort','balken'];
const VORL={
 faag:{name:'FAAG offizieller Plankopf',info:'A0–A4 hoch oder quer, wie die Büropläne (Logo, Projekt/Bauherr/Planname, Legende, Nordpfeil, Massstabsbalken, OK FB, Polygonpunkt, Unterschriften, Änderungsliste)',fmt:null,off:['legende']}/* mod:plankopf3 */,
 a3h:{name:'FAAG A3 hoch',info:'A3 hochformatig',fmt:'A3',hoch:true,off:[]},
 a4:{name:'FAAG nur A4',info:'A4 hoch, Legende über dem Plankopf',fmt:'A4',hoch:true,off:[]},
 praes:{name:'Präsentation A0–A4',info:'ohne Technik: nur Büro, Projekt, Planinhalt, Massstab, Datum',fmt:null,off:TECH}};
const vorlOf=S=>VORL[S&&S.vorl]?S.vorl:'faag';
function applyVorl(S,id){const V=VORL[id];if(!S||!V)return;S.vorl=id;if(V.fmt)S.fmt=V.fmt;if(V.hoch!=null)S.hoch=V.hoch;
 for(const [k] of C.PKEL)S.pk[k]=!V.off.includes(k);if(id==='a4'){S.pk.legende=true}
 C.LPV.fit=false;C.commit();C.renderProps();C.say('Plankopf-Vorlage «'+V.name+'»: '+V.info+'. Felder lassen sich rechts einzeln zu- und wegschalten.')}

// Änderungsliste (M.aend des Kerns, je Eintrag {i,d,t,k,sh})
const aendAll=()=>C.M.aend||(C.M.aend=[]);
const aendOf=S=>aendAll().map((a,n)=>[a,n]).filter(([a])=>!a.sh||a.sh.includes(S.id));
function nextIdx(i){if(!i||i==='–'||i==='-')return'a';if(/^[a-y]$/.test(i))return String.fromCharCode(i.charCodeAt(0)+1);if(i==='z')return'aa';
 if(/^[a-z]+$/.test(i)){const a=i.split('');let k=a.length-1;while(k>=0&&a[k]==='z'){a[k]='a';k--}if(k<0)a.unshift('a');else a[k]=String.fromCharCode(a[k].charCodeAt(0)+1);return a.join('')}return'a'}
const idxOf=S=>S.idx||(C.pkGet().index&&C.pkGet().index!=='-'?C.pkGet().index:'–');
const kuerzel=()=>{try{return C.projektDaten(null).gezeichnet||''}catch(e){return''}};
function neuerIndex(S,text){const i=nextIdx(idxOf(S)),d=heute();S.idx=i;S.adat=d;S.pk.aend=true;S.pk.index=true;if(S.status==='frei')S.status='';
 aendAll().push({i,d,k:kuerzel(),t:String(text||'').trim(),sh:[S.id]});C.commit();return i}
C.plankopf2={nextIdx,neuerIndex,applyVorl,VORL};

H.pkVals.unshift((S,c)=>{if(!S)return{};const r={aend:false};// eigene Änderungsliste (4 Spalten) statt der des Kerns
 if(vorlOf(S)==='praes'){const y0=c.H-10-26;c.Y0=y0;r.Y0=y0;r.kopf=praesKopf(S,c.X0,y0)}
 if(c.W<300)r.legOff=[184,-53];// A4 hoch: Legende rechts über dem Plankopf
 return r});
function inhaltVon(S){return String(S.inhalt||'').trim()||[...new Set(S.vps.map(C.vpTitle))].join(', ')||S.name}
function praesKopf(S,X0,Y0){const P=C.pkGet(),F=C.FONT,v=k=>S.pk[k]!==false,ms=[...new Set(S.vps.filter(q=>!C.vpOhneM(q)).map(q=>'1:'+q.sc))].join(' / ');
 const t=(x,y,s,h,o='')=>`<text x="${x}" y="${y}" font-size="${h}" font-family="${F}" ${o}>${esc(s)}</text>`;
 let o=`<g data-pk="1" data-pk2praes="1"><line x1="${X0}" y1="${Y0}" x2="${X0+180}" y2="${Y0}" stroke="#111" stroke-width=".35"/>`;
 if(v('projekt'))o+=t(X0,Y0+9,P.projekt||'',4.6,'font-weight="700"');
 if(v('buero'))o+=t(X0+180,Y0+8,P.buero||'',2.6,'text-anchor="end" font-weight="700" letter-spacing=".3"');
 if(v('inhalt'))o+=t(X0,Y0+17,inhaltVon(S).slice(0,80),3.2);
 const rz=[v('massstab')&&ms?ms:'',v('datum')?(S.datum||heute()):''].filter(Boolean).join('  ·  ');
 if(rz)o+=t(X0+180,Y0+17,rz,2.8,'text-anchor="end"');
 if(v('bauherr')&&P.bauherr)o+=t(X0,Y0+23,P.bauherr,2.2,'fill="#555"');
 return o+'</g>'}
// Änderungsliste über dem Plankopf (SIA 400: Index, Datum, Kürzel, Beschreibung)
H.paper.push((S,exp,W,Hh,X0,Y0)=>{if(!S.pk.aend||vorlOf(S)==='praes'||C.pk3&&C.pk3.aktiv(S))return'';// mod:plankopf3 zeichnet die Änderungsliste selbstconst L=aendOf(S).map(x=>x[0]).slice(-5);
 const F=C.FONT,t=(x,y,s,h,o='')=>`<text x="${x}" y="${y}" font-size="${h}" font-family="${F}" ${o}>${esc(s)}</text>`,ln=(a,b,c,d,w=.18)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#111" stroke-width="${w}"/>`;
 const bw=W<300?115:180,rh=4.2,yb=Y0-(S.pk.balken!==false&&S.vps.length?15:5),hgt=9+Math.max(1,L.length)*rh,y0=yb-hgt,cx=[0,12,34,48];
 let o=`<g data-pk2aend="1">`+t(X0,y0+3,'Änderungen',2.4,'font-weight="700"')+ln(X0,y0+4.5,X0+bw,y0+4.5,.35)+
  ['Index','Datum','Kürzel','Beschreibung'].map((h,i)=>t(X0+cx[i]+.5,y0+7.8,h,1.8,'fill="#666"')).join('')+ln(X0,y0+9,X0+bw,y0+9);
 const mx=Math.floor((bw-cx[3]-1)/1.25);
 L.forEach((a,j)=>{const y=y0+9+(j+1)*rh-1.2,tx=String(a.t||'');o+=t(X0+cx[0]+.5,y,a.i,2.4,'font-weight="700"')+t(X0+cx[1]+.5,y,a.d,2.2)+t(X0+cx[2]+.5,y,a.k||'–',2.2)+t(X0+cx[3]+.5,y,tx.length>mx?tx.slice(0,mx-1)+'…':tx,2.2)});
 if(!L.length)o+=t(X0+.5,y0+9+rh-1.2,'– keine –',2.2,'fill="#888"');
 return o+ln(X0,yb,X0+bw,yb,.35)+'</g>'});

// Blatt-Eigenschaften: Vorlage, Änderungsliste
H.pkProps.push(S=>{const V=vorlOf(S),L=aendOf(S);
 return`<div class="pk2" data-pk2box="1"><p class="sub" style="margin-top:10px"><b>Plankopf-Vorlage</b></p>`+
 C.row('Vorlage',`<select data-pk2v="1">${Object.entries(VORL).map(([k,v])=>`<option value="${k}" ${k===V?'selected':''}>${esc(v.name)}</option>`).join('')}</select>`)+
 C.row('Format',`<select data-pk2f="1">${FMTS.flatMap(f=>[[f,0],[f,1]]).map(([f,h])=>`<option value="${f}:${h}" ${S.fmt===f&&!!S.hoch===!!h?'selected':''}>${f} ${h?'hoch':'quer'}</option>`).join('')}</select>`)+
 `<p class="sub" style="margin:-2px 0 4px">${esc(VORL[V].info)} · Schrift Arial.</p>`+
 `<p class="sub" style="margin-top:8px"><b>Änderungsliste</b> · aktueller Index <b data-pk2idx="1">${esc(idxOf(S))}</b></p>`+
 (L.length?`<table class="pk2t"><tr><th>Index</th><th>Datum</th><th>Kürzel</th><th>Beschreibung</th><th></th></tr>${L.map(([a,n])=>`<tr><td><b>${esc(a.i)}</b></td><td>${esc(a.d)}</td><td><input data-pk2a="k:${n}" value="${esc(a.k||'')}" style="width:34px"></td><td><input data-pk2a="t:${n}" value="${esc(a.t||'')}" placeholder="Was wurde geändert?"></td><td><button class="ib" data-pk2="adel:${n}" title="Eintrag löschen">✕</button></td></tr>`).join('')}</table>`:'<p class="sub">Noch keine Änderung.</p>')+
 `<div class="btns"><button class="ib" data-pk2="neuidx">Neuer Index</button></div><p class="sub" style="margin:-2px 0 4px">Setzt den nächsten Buchstaben, das Datum von heute und deine Initialen (${esc(kuerzel()||'Namen in den Projektdaten eintragen')}).</p></div>`});
$('#props').addEventListener('change',e=>{if(C.viewMode!=='layout')return;const d=e.target.dataset,S=C.shCur();if(!S)return;
 if(d.pk2v){applyVorl(S,e.target.value);return}
 if(d.pk2f){const [f,h]=e.target.value.split(':');S.fmt=f;S.hoch=h==='1';C.LPV.fit=false;C.commit();C.renderProps();return}
 if(d.pk2a){const [k,n]=d.pk2a.split(':'),a=aendAll()[+n];if(a){a[k]=e.target.value.trim();C.commit()}}});
$('#props').addEventListener('click',e=>{const b=e.target.closest('[data-pk2]');if(!b||C.viewMode!=='layout')return;const S=C.shCur();if(!S)return;const a=b.dataset.pk2;
 if(a==='neuidx'){const i=neuerIndex(S,'');C.renderProps();C.say('Index '+i+' am '+heute()+' ('+(kuerzel()||'–')+'). Beschreibung in der Änderungsliste eintragen.');setTimeout(()=>{const q=[...document.querySelectorAll('#props [data-pk2a^="t:"]')].pop();if(q)q.focus()},30);return}
 if(a.startsWith('adel:')){const n=+a.slice(5);aendAll().splice(n,1);const rest=aendOf(S);S.idx=rest.length?rest[rest.length-1][0].i:undefined;C.commit();C.renderProps()}});

/* =================================================================== c) Stifte, Linienstile, Füllmuster */
const SCN=[200,100,50,20],scIdx=s=>s>=150?0:s>=75?1:s>=30?2:3;// gleiche Stufen wie mod/ansichten.js
const PEN0=[[.10,.13,.18,.25],[.13,.18,.25,.35],[.18,.25,.35,.50],[.25,.35,.50,.70],[.35,.50,.70,1.0],[.50,.70,1.0,1.4],[.70,1.0,1.4,2.0],[.13,.13,.13,.18],[.18,.18,.18,.25]];
const PENN=['sehr fein','fein','mittel','kräftig','stark','sehr stark','Umriss','Hilfslinie (fest)','Beschriftung (fest)'];
const MATPEN0={beton:3,mauer:3,holz:2,andere:1,ub:1};// ergibt genau LWDEF in mod/ansichten.js (feiner seit 25.12.2026, Büropläne 597/617)
const LS0=[['punkt','punktiert',[.3,1]],['verdeckt','verdeckte Kante',[1.5,1]],['achse','Achse / Mittellinie',[8,1.5,1,1.5]],['strich2p','Strich-Zweipunkt',[6,1,.4,1,.4,1]],
 ['grenze','Parzellengrenze',[8,1.5,.4,1.5,.4,1.5]],['baulinie','Baulinie',[10,2,2,2]],['abbruchl','Abbruch',[2,1]],['lang','Strich lang',[10,3]],['feinstr','fein gestrichelt',[1,.8]],
 ['leitung','Leitung',[5,1,1,1]],['hkurve','Höhenkurve',[4,1]],['profil','Profilierung',[3,1,3,3]],['schnittl','Schnittlinie',[12,2,1,2]],['unterird','unterirdisch',[2,2]],['zaun','Zaun',[4,1,.1,1]],
 ['abstand','Grenzabstand',[6,2]],['niveau','Niveaulinie',[3,1,1,1,1,1]],['bereich','Bereichsgrenze',[1,1,4,1]]];
const FM0=[['erde','Erdreich','kreuz',45,3,'#7a5c3a'],['kies','Kies / Wandkies','punkte',0,1.6,'#111'],['sand','Sand','punkte',0,1,'#555'],['mager','Magerbeton','linie',45,3,'#19b23b'],
 ['stahlb','Stahlbeton','kreuz',45,2,'#19b23b'],['sicker','Sickerbeton','punkte',0,2.2,'#19b23b'],['ks','Kalksandstein','linie',45,1.5,'#e3261f'],['poren','Porenbeton','raster',0,2.5,'#e3261f'],
 ['natur','Naturstein','linie',135,2.5,'#555'],['xps','Dämmung hart (XPS/PIR)','linie',0,.9,'#c8b400'],['mw','Mineralwolle','linie',60,1.2,'#c8b400'],['holzw','Holzwerkstoff','linie',30,1,'#a0703a'],
 ['gk','Gipskarton','punkte',0,.8,'#777'],['stahl','Stahl','voll',0,1,'#4a4a4a'],['moertel','Mörtel / Putz','punkte',0,.7,'#777'],['fliesen','Fliesen 10×10','raster',0,2,'#555'],
 ['parkett','Parkett','linie',0,1,'#a0703a'],['rasen','Rasen','punkte',0,1.4,'#3c9a3c'],['wasser','Wasser','linie',0,1.2,'#3a7bd5'],['abdicht','Abdichtung','voll',0,1,'#222'],
 ['begr','Dachbegrünung','punkte',0,2,'#3c9a3c'],['schutt','Schüttung / Splitt','punkte',0,1.2,'#777']];
let ST=null,STV=0;
function sti(){if(!ST){const u=LSG('bzcad-stifte',{})||{};ST={pens:PEN0.map((p,i)=>p.map((v,j)=>u.pens&&u.pens[i]&&+u.pens[i][j]>0?+u.pens[i][j]:v)),mat:Object.assign({},MATPEN0,u.mat||{}),matU:Object.assign({},u.mat||{}),
  ls:LS0.map(([id,n,d])=>({id,n,d})).concat((u.ls||[]).filter(x=>x&&x.id)),fm:FM0.map(([id,n,typ,w,a,col])=>({id:'fm_'+id,n,typ,w,a,col})).concat((u.fm||[]).filter(x=>x&&x.id))}}return ST}
function stSave(){const s=sti();LSS('bzcad-stifte',{pens:s.pens,mat:s.matU,ls:s.ls.filter(x=>x.eigen),fm:s.fm.filter(x=>x.eigen)});STV++;syncLib();C.renderPlan()}
const penW=(n,sc)=>{const p=sti().pens[n-1];return p?p[scIdx(sc==null?C.scale:sc)]:null};
C.stifte={penW,get ST(){return sti()},save:stSave};
// Materialien/Schichten → Stift (Kern und mod/ansichten.js fragen VX.mlw)
// Vorgabe-Zuordnung gilt, solange die Strichstärkentabelle (mod/ansichten.js) nicht angepasst ist; eine eigene Zuordnung gilt immer.
let LWRAW=null;const lwEigen=()=>{try{LWRAW=localStorage.getItem('bzcad-strich')}catch(e){LWRAW=null}return!!LWRAW};
{const mlw0=VX.mlw;VX.mlw=(m,d)=>{const s=sti(),n=+s.mat[m];if(n&&(m in s.matU||!lwEigen())){const w=penW(n);if(w)return w}return mlw0(m,d)}}
{const k0=VX.key;VX.key=()=>(k0?k0():'')+'/pk2:'+STV+':'+(ACT?ACT.id:'')}
// Linienstile/Füllmuster in mod/zeichnen2d.js (Auswahl «Linienart» und «Schraffur»)
C.lstilDash=la=>{const s=sti().ls.find(x=>x.id===la);if(!s||!s.d||!s.d.length)return'';return` stroke-dasharray="${s.d.map(v=>C.T(v).toFixed(2)).join(' ')}"`};
C.fmDef=(m,id,k)=>{const f=sti().fm.find(x=>x.id===m);if(!f)return'';if(!id)return true;const a=Math.max(3,(+f.a||1.5)*k),w=Math.max(.5,.13*k),col=f.col||'#111';
 const lin=(ang,cross)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${a}" height="${a}" patternTransform="rotate(${ang})"><rect width="${a}" height="${a}" fill="#fff"/><line x1="0" y1="0" x2="0" y2="${a}" stroke="${col}" stroke-width="${w}"/>${cross?`<line x1="0" y1="0" x2="${a}" y2="0" stroke="${col}" stroke-width="${w}"/>`:''}</pattern>`;
 if(f.typ==='voll')return`<pattern id="${id}" patternUnits="userSpaceOnUse" width="4" height="4"><rect width="4" height="4" fill="${col}"/></pattern>`;
 if(f.typ==='punkte'){const r=Math.max(.5,.15*k);return`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${a}" height="${a}"><rect width="${a}" height="${a}" fill="#fff"/><circle cx="${a/4}" cy="${a/4}" r="${r}" fill="${col}"/><circle cx="${a*3/4}" cy="${a*3/4}" r="${r*.8}" fill="${col}"/></pattern>`}
 return lin(+f.w||0,f.typ==='kreuz'||f.typ==='raster')};
function syncLib(){const L=C.Z2LIB;if(!L)return;const s=sti();
 for(const x of s.ls)if(!L.LA.some(q=>q[0]===x.id))L.LA.push([x.id,x.n]);for(const q of L.LA){const x=s.ls.find(y=>y.id===q[0]);if(x)q[1]=x.n}
 for(const x of s.fm)if(!L.SCH.some(q=>q[0]===x.id))L.SCH.push([x.id,x.n])}
syncLib();

/* =================================================================== b) Exportprofile */
const PROF0={AP:{id:'AP',name:'AP Ausführungspläne',planart:'Ausführung',sc:50,chains:true,fbs:true,waende:'schraffur',umbau:true},
 BP:{id:'BP',name:'BP Baueingabepläne',planart:'Baueingabe',sc:100,chains:true,fbs:false,waende:'schwarz',umbau:true},
 VP:{id:'VP',name:'VP Vorprojektpläne',planart:'Vorprojekt',sc:200,chains:false,fbs:false,waende:'grau',umbau:false}};
const WAENDE=[['schraffur','schraffiert (Material)'],['schwarz','schwarz gefüllt'],['grau','grau gefüllt']];
const DXF0={WAND_BETON:'A_Wand_Beton',WAND_MAUER:'A_Wand_Mauerwerk',WAND_DAEMM:'A_Wand_Daemmung',WAND_PUTZ:'A_Wand_Putz',WAND_HOLZ:'A_Wand_Holz',WAND_ANDERE:'A_Wand_Diverse',
 WAND_INSTALL:'A_Wand_Installation',WAND_STAHL:'A_Wand_Stahl',OEFFNUNG:'A_Oeffnung',RAUM:'A_Raum',MASS:'A_Bemassung',TREPPE:'A_Treppe',KAMIN:'A_Kamin',DACH:'A_Dach'};
let PROF=null;
function profs(){if(!PROF){const u=LSG('bzcad-exprof',{})||{};PROF={};for(const k in PROF0)PROF[k]=Object.assign({},PROF0[k],u[k]||{},{id:k});PROF.dxf=Object.assign({},DXF0,u.dxf||{});PROF.dxfG=u.dxfG!==false}return PROF}
function profSave(){const p=profs();LSS('bzcad-exprof',{AP:p.AP,BP:p.BP,VP:p.VP,dxf:p.dxf,dxfG:p.dxfG})}
let ACT=null;// aktives Profil während des Exports
{const g0=VX.gx;VX.gx=(k,e)=>{const g=g0(k,e);if(!ACT||k!=='walls'||ACT.waende==='schraffur')return g;if(g&&(g.hide||g.fill))return g;
 if(ACT.waende==='schwarz'){if(C.phCol(e))return g;return Object.assign({},g||{},{fill:'#111'})}
 return Object.assign({},g||{},{fill:'#9a9a9a'})}}
{const i0=VX.vpIn,o0=VX.vpOut;let SV=null,SR=0;
 VX.vpIn=vp=>{if(i0)i0(vp);SR=C.VROT;C.VROT=0;/* Planblatt immer Projektnorden */if(ACT){SV={chains:C.chains,fbs:C.fbs};C.chains=ACT.chains;C.fbs=ACT.fbs}};
 VX.vpOut=()=>{if(SV){C.chains=SV.chains;C.fbs=SV.fbs;SV=null}C.VROT=SR;if(o0)o0()}}
function loadScript(src){return new Promise((res,rej)=>{const s0=document.querySelector(`script[src="${src}"]`);if(s0&&s0.dataset.ok)return res();const s=document.createElement('script');s.src=src;s.onload=()=>{s.dataset.ok=1;res()};s.onerror=()=>rej(new Error(src));document.head.appendChild(s)})}
async function pdfLibs(){if(!(window.jspdf&&window.jspdf.jsPDF))await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js');
 if(!(window.jspdf.jsPDF.API&&window.jspdf.jsPDF.API.svg))await loadScript('https://cdn.jsdelivr.net/npm/svg2pdf.js@2.2.4/dist/svg2pdf.umd.min.js')}
const fname=s=>String(s).replace(/[^\w\-äöüÄÖÜ.]+/g,'_');
const isoD=()=>{const d=new Date();return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')};
// Seiten erzeugen (Profil aktiv); scope: 'blatt' | 'alle' | 'ansicht'
function profPages(P,scope){const keep={chains:C.chains,fbs:C.fbs,pv:C.M.pv,scale:C.scale,sel:C.sel,hl:new Set(C.hl)},pages=[],hinw=[];
 /* mod:planblatt Ansicht = ihr Planblatt, vor dem Umschalten aufs Profil anlegen */const DS=C.viewMode!=='layout'&&scope!=='alle'&&C.direktBlatt?C.direktBlatt(P.sc):null;
 ACT=P;STV++;C.chains=P.chains;C.fbs=P.fbs;if(P.umbau&&C.hasB()&&C.M.pv==='bestand')C.M.pv='umbau';if(!P.umbau&&C.hasB())C.M.pv='neu';C.sel=null;C.hl.clear();
 try{const L=DS?[DS]:scope==='ansicht'||C.viewMode!=='layout'&&scope!=='alle'?null:scope==='alle'?C.sheets():[C.shCur()].filter(Boolean);
  if(!L){if(C.viewMode==='layout')throw new Error('Kein Planblatt offen.');C.scale=P.sc;const m=C.sheetMarkup();if(!m)throw new Error('Keine Ansicht zum Exportieren.');const f=C.SHEET.fmt;pages.push({svg:m,W:f[1],H:f[2],name:C.viewMode==='plan'?'Grundriss_'+C.lvOf(C.M.cur).name:C.viewMode})}
  else for(const S of L){const pa=S.planart;S.planart=P.planart;if(C.blattFit)C.blattFit(S);/* mod:blattpass */const [W,Hh]=C.shDim(S);
   pages.push({svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" width="${W}mm" height="${Hh}mm">${C.paperSvg(S,true)}</svg>`,W,H:Hh,name:S.nr+'_'+S.name});S.planart=pa;
   const ab=S.vps.filter(q=>q.sc!==P.sc&&!C.vpOhneM(q));if(ab.length)hinw.push('Plan '+S.nr+': '+ab.map(q=>C.vpTitle(q)+' 1:'+q.sc).join(', '))}}
 finally{ACT=null;STV++;C.chains=keep.chains;C.fbs=keep.fbs;C.M.pv=keep.pv;C.scale=keep.scale;C.sel=keep.sel;C.hl=keep.hl;C.renderPlan()}
 return{pages,hinw}}
async function profPdf(id,scope){const P=profs()[id];if(!P)return'Profil unbekannt.';let r;
 if(C.bild3&&!await C.bild3.vorExport(scope==='alle'?C.sheets():C.viewMode==='layout'?[C.shCur()]:[]))return'Kein PDF erstellt.';
 try{r=profPages(P,scope||'blatt')}catch(e){return e.message}if(!r.pages.length)return'Kein Planblatt vorhanden: zuerst unter «Pläne» ein Blatt anlegen.';
 try{await pdfLibs()}catch(e){return'PDF-Bibliothek nicht erreichbar (offline?).'}
 let doc=null;const box=document.createElement('div');box.style.cssText='position:absolute;left:-30000px;top:0;width:800px;height:600px;overflow:hidden';document.body.appendChild(box);
 try{for(const pg of r.pages){box.innerHTML=pg.svg;const el=box.firstElementChild;if(C.pdfFlatten)C.pdfFlatten(el);const o=pg.W>pg.H?'landscape':'portrait';
   if(!doc)doc=new window.jspdf.jsPDF({unit:'mm',format:[pg.W,pg.H],orientation:o,compress:true});else doc.addPage([pg.W,pg.H],o);
   doc.setProperties({title:P.name+' '+pg.name,subject:P.planart});await doc.svg(el,{x:0,y:0,width:pg.W,height:pg.H})}}
 catch(e){console.warn(e);return'PDF fehlgeschlagen ('+(e&&e.message||e)+').'}finally{box.remove()}
 const nm=fname((C.pkGet().projnr||'plan')+'_'+id+'_'+(r.pages.length===1?r.pages[0].name+'_':'')+isoD())+'.pdf';LAST={id,nm,n:r.pages.length};
 const ok=await C.dl(nm,doc.output('blob'),'application/pdf');
 return ok?`${P.name}: ${nm} (${r.pages.length} Seite${r.pages.length>1?'n':''}, Wände ${WAENDE.find(w=>w[0]===P.waende)[1]}${P.umbau&&C.hasB()?', Umbau schwarz/rot/gelb':''}).`+(r.hinw.length?' Hinweis: Profil verlangt 1:'+P.sc+' – '+r.hinw.join('; ')+'.':''):'PDF konnte nicht gespeichert werden.'}
let LAST=null;
// DXF «MuMZ ProR»: Layer je Bauteil (und Geschoss)
function dxfLayer(l){const p=profs(),m=/^([^_]+)_(.+)$/.exec(l);if(!m)return l;const lv=C.lvOf(m[1]),g=lv?lv.name:m[1];
 const base=p.dxf[m[2]]||('A_'+m[2].replace(/(^|_)([A-Z])([A-Z]*)/g,(a,s,b,c)=>s+b+c.toLowerCase()));
 return(base+(p.dxfG?'_'+g:'')).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9_\-$]+/g,'_').replace(/_+/g,'_').replace(/_$/,'')}
function dxfProR(){const L=C.dxfText().split('\r\n'),out=[],seen=new Set();let inTab=false,cnt=0;
 for(let i=0;i<L.length;i+=2){const c=L[i],v=L[i+1];
  if(c==='0'&&v==='LAYER'&&L[i+2]==='2'){const n=dxfLayer(L[i+3]);let j=i+2;const rec=[];while(j<L.length&&L[j]!=='0'){rec.push(L[j],L[j]==='2'?n:L[j+1]);j+=2}
   if(!seen.has(n)){seen.add(n);out.push('0','LAYER',...rec);cnt++}i=j-2;continue}
  out.push(c,c==='8'?dxfLayer(v):v)}
 // Anzahl Layer in der Tabelle anpassen
 for(let i=0;i<out.length-3;i+=2)if(out[i]==='0'&&out[i+1]==='TABLE'&&out[i+3]==='LAYER'){if(out[i+4]==='70')out[i+5]=String(cnt);break}
 return{txt:out.join('\r\n'),layer:[...seen]}}
async function dxfExport(){const r=dxfProR(),nm=fname((C.pkGet().projnr||'plan')+'_MuMZ_ProR_'+isoD())+'.dxf';LAST={id:'DXF',nm,layer:r.layer};
 return await C.dl(nm,r.txt,'application/dxf')?`DXF «MuMZ ProR»: ${nm}, ${r.layer.length} Layer nach Bauteil${profs().dxfG?' und Geschoss':''} (z. B. ${r.layer.slice(0,3).join(', ')}). DWG: DXF in AutoCAD/BricsCAD öffnen und als DWG speichern.`:'DXF konnte nicht gespeichert werden.'}
C.exportProfil={profs,pages:(id,sc)=>profPages(profs()[id],sc).pages,pdf:profPdf,dxf:dxfExport,dxfText:()=>dxfProR().txt,get last(){return LAST},get ACT(){return ACT}};

/* =================================================================== Fenster (Stifte & Muster, Exportprofile) */
function box(id,html,w=760){let d=$('#'+id);if(!d){d=document.createElement('div');d.id=id;d.className='pk2dlg';document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-pk2x="zu"]'))d.style.display='none'})}
 d.innerHTML=`<div class="pk2box" style="width:min(${w}px,95vw)">${html}</div>`;d.style.display='flex';return d}
let STAB='stifte';
function stDlg(tab){STAB=tab||STAB;const s=sti(),th=a=>`<th>${a}</th>`;let b='';
 if(STAB==='stifte')b=`<p class="sub">Strichbreite in mm auf dem Papier je Massstab (SIA 400). Bauteile und Schichten verweisen auf einen Stift; ändert sich die Breite, ändern sich alle Pläne.</p>
 <table class="pk2t" data-pk2tab="stifte"><tr>${th('Stift')}${th('Name')}${SCN.map(n=>th('1:'+n)).join('')}</tr>${s.pens.map((p,i)=>`<tr><td><b>${i+1}</b></td><td>${esc(PENN[i])}</td>${p.map((v,j)=>`<td><input type="number" step="0.01" min="0.05" data-pen="${i}:${j}" value="${v}"></td>`).join('')}</tr>`).join('')}</table>`;
 else if(STAB==='bauteile')b=`<p class="sub">Welcher Stift zeichnet die Schnittkanten der Schicht? «–» = Strichstärkentabelle (Darstellung › Strichstärken). Ist diese angepasst, gilt sie für Materialien ohne eigene Zuordnung hier.</p>
 <table class="pk2t"><tr>${th('Material / Schicht')}${th('Stift')}${SCN.map(n=>th('1:'+n)).join('')}</tr>${Object.entries(C.MATNAME).map(([m,n])=>{const p=+s.mat[m]||0;return`<tr><td>${esc(n)}</td><td><select data-matpen="${m}"><option value="0">–</option>${s.pens.map((_,i)=>`<option value="${i+1}" ${p===i+1?'selected':''}>Stift ${i+1}</option>`).join('')}</select></td>${SCN.map(sc=>`<td>${p?penW(p,sc).toFixed(2):'–'}</td>`).join('')}</tr>`}).join('')}</table>`;
 else if(STAB==='linien')b=`<p class="sub">${s.ls.length+3} Linienstile (voll, gestrichelt, strichpunktiert und der Grundstock). Muster in mm auf dem Papier: Strich Lücke Strich …</p>
 <table class="pk2t"><tr>${th('Name')}${th('Muster (mm)')}${th('Vorschau')}${th('')}</tr>${s.ls.map((x,i)=>`<tr><td>${esc(x.n)}${x.eigen?' <small>(eigen)</small>':''}</td><td>${x.d.join(' ')}</td><td><svg width="120" height="10"><line x1="2" y1="5" x2="118" y2="5" stroke="#111" stroke-width="1.2" stroke-dasharray="${x.d.map(v=>v*3).join(' ')}"/></svg></td><td>${x.eigen?`<button class="ib" data-lsdel="${i}">✕</button>`:''}</td></tr>`).join('')}</table>
 <div class="btns"><input id="pk2lsn" placeholder="Name, z. B. Böschung" style="flex:1"><input id="pk2lsd" placeholder="Muster, z. B. 4 1 1 1" style="width:150px"><button class="ib" data-pk2x="lsadd">Linienstil hinzufügen</button></div>`;
 else b=`<p class="sub">${s.fm.length+11} Füllmuster (Kern und Grundstock). Abstand in mm auf dem Papier. Eigene Muster erscheinen beim Zeichnen unter «Schraffur».</p>
 <div class="pk2fm">${s.fm.map((f,i)=>{const pid='pk2p'+i;return`<div class="pk2fmi"><svg width="44" height="30"><defs>${C.fmDef(f.id,pid,3).replace(/patternTransform/,'patternTransform')}</defs><rect x="1" y="1" width="42" height="28" fill="url(#${pid})" stroke="#111" stroke-width=".8"/></svg><span>${esc(f.n)}${f.eigen?` <button class="ib" data-fmdel="${i}">✕</button>`:''}</span></div>`}).join('')}</div>
 <div class="btns"><input id="pk2fmn" placeholder="Name" style="flex:1"><select id="pk2fmt">${[['linie','Linien'],['kreuz','Kreuz'],['raster','Raster'],['punkte','Punkte'],['voll','voll']].map(q=>`<option value="${q[0]}">${q[1]}</option>`).join('')}</select><input id="pk2fmw" type="number" value="45" title="Winkel °" style="width:56px"><input id="pk2fma" type="number" step="0.1" value="2" title="Abstand mm" style="width:56px"><input id="pk2fmc" type="color" value="#111111"><button class="ib" data-pk2x="fmadd">Füllmuster hinzufügen</button></div>`;
 const d=box('pk2St',`<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><b style="font-size:15px">Stifte und Muster</b><div class="seg">${[['stifte','Stifte'],['bauteile','Bauteile → Stift'],['linien','Linienstile'],['muster','Füllmuster']].map(([k,n])=>`<button data-sttab="${k}" class="${STAB===k?'on':''}">${n}</button>`).join('')}</div><div style="flex:1"></div><button class="ib" data-pk2x="streset" title="Alles auf den Bürostandard">Standard</button><button class="ib" data-pk2x="zu">Schliessen</button></div>${b}`,820);
 if(!d.dataset.w){d.dataset.w=1;
  d.addEventListener('click',e=>{const t=e.target.closest('[data-sttab]');if(t)return stDlg(t.dataset.sttab);const s=sti();
   const ld=e.target.closest('[data-lsdel]');if(ld){s.ls.splice(+ld.dataset.lsdel,1);stSave();return stDlg()}
   const fd=e.target.closest('[data-fmdel]');if(fd){s.fm.splice(+fd.dataset.fmdel,1);stSave();return stDlg()}
   const x=e.target.closest('[data-pk2x]');if(!x)return;const a=x.dataset.pk2x;
   if(a==='lsadd'){const n=$('#pk2lsn').value.trim(),dd=$('#pk2lsd').value.trim().split(/[\s,;]+/).map(v=>+v.replace(',','.')).filter(v=>v>0);if(!n||!dd.length){C.say('Linienstil: Name und Muster (z. B. «4 1 1 1») eingeben.');return}
    s.ls.push({id:'ls_'+Date.now().toString(36),n,d:dd,eigen:true});stSave();C.say('Linienstil «'+n+'» angelegt: beim Zeichnen unter «Linienart».');return stDlg()}
   if(a==='fmadd'){const n=$('#pk2fmn').value.trim();if(!n){C.say('Füllmuster: Namen eingeben.');return}
    s.fm.push({id:'fm_u'+Date.now().toString(36),n,typ:$('#pk2fmt').value,w:+$('#pk2fmw').value||0,a:+$('#pk2fma').value||2,col:$('#pk2fmc').value,eigen:true});stSave();C.say('Füllmuster «'+n+'» angelegt: beim Zeichnen unter «Schraffur».');return stDlg()}
   if(a==='streset'){C.frage('Stifte und Zuordnung auf den Bürostandard zurücksetzen? Eigene Linienstile und Füllmuster bleiben.',{ok:'Zurücksetzen',gefahr:true}).then(ok=>{if(!ok)return;s.pens=PEN0.map(p=>p.slice());s.mat=Object.assign({},MATPEN0);s.matU={};stSave();stDlg()});return}/* mod:artif */});
  d.addEventListener('change',e=>{const s=sti(),t=e.target;
   if(t.dataset.pen){const [i,j]=t.dataset.pen.split(':').map(Number),v=+t.value;if(v>0){s.pens[i][j]=r2(v);stSave()}}
   if(t.dataset.matpen){s.mat[t.dataset.matpen]=s.matU[t.dataset.matpen]=+t.value||0;stSave();stDlg()}})}}
let EXSC='blatt';
function exDlg(){const p=profs(),sc=C.viewMode==='layout'?EXSC:'ansicht';
 const row=P=>`<tr data-prof="${P.id}"><td><b>${P.id}</b></td><td>${esc(P.name.replace(/^\w+ /,''))}<br><small>Planart «${esc(P.planart)}»</small></td>
 <td><select data-pf="sc">${[500,200,100,50,20].map(s=>`<option value="${s}" ${P.sc===s?'selected':''}>1:${s}</option>`).join('')}</select></td>
 <td><select data-pf="waende">${WAENDE.map(w=>`<option value="${w[0]}" ${P.waende===w[0]?'selected':''}>${w[1]}</option>`).join('')}</select></td>
 <td><input type="checkbox" data-pf="umbau" ${P.umbau?'checked':''}></td><td><input type="checkbox" data-pf="chains" ${P.chains?'checked':''}></td><td><input type="checkbox" data-pf="fbs" ${P.fbs?'checked':''}></td>
 <td><button class="ib pri" data-pk2x="pdf:${P.id}">PDF ${P.id}</button></td></tr>`;
 box('pk2Ex',`<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><b style="font-size:15px">Exportprofile</b><div style="flex:1"></div><button class="ib" data-pk2x="zu">Schliessen</button></div>
 <p class="sub">Jedes Profil stellt die Pläne beim Export selbst ein (Planart im Plankopf, Wände, Umbau-Farben, Massketten). Das Modell bleibt, wie es ist.</p>
 <div class="btns"><label class="sub">Umfang <select id="pk2sc">${(C.viewMode==='layout'?[['blatt','aktuelles Blatt'],['alle','alle Blätter ('+C.sheets().length+')']]:[['ansicht','aktuelle Ansicht']].concat(C.sheets().length?[['alle','alle Blätter ('+C.sheets().length+')']]:[])).map(q=>`<option value="${q[0]}" ${q[0]===sc?'selected':''}>${q[1]}</option>`).join('')}</select></label></div>
 <table class="pk2t" data-pk2tab="prof"><tr><th></th><th>Profil</th><th>Massstab</th><th>Wände</th><th>Umbau rot/gelb</th><th>Massketten</th><th>Fenster-Nr.</th><th></th></tr>${['AP','BP','VP'].map(k=>row(p[k])).join('')}</table>
 <p class="sub" style="margin-top:12px"><b>DWG/DXF «MuMZ ProR Export»</b> · Layer nach Bauteil${p.dxfG?' und Geschoss':''}, Einheit Meter.</p>
 <table class="pk2t"><tr><th>Bauteil</th><th>Layername</th></tr>${Object.entries(p.dxf).map(([k,v])=>`<tr><td>${esc((DXF0[k]||k).replace(/^A_/,'').replace(/_/g,' ').replace('Oeffnung','Öffnung').replace('Daemmung','Dämmung'))}</td><td><input data-dxfl="${k}" value="${esc(v)}"></td></tr>`).join('')}</table>
 <div class="btns"><label style="display:flex;gap:4px;align-items:center;font-size:12px"><input type="checkbox" id="pk2dxg" ${p.dxfG?'checked':''} style="width:auto">Geschoss anhängen (A_Wand_Beton_EG)</label><div style="flex:1"></div><button class="ib pri" data-pk2x="dxf">DXF MuMZ ProR</button></div>`,820);
 const d=$('#pk2Ex');if(!d.dataset.w){d.dataset.w=1;
  d.addEventListener('change',e=>{const t=e.target,p=profs();if(t.id==='pk2sc'){EXSC=t.value;return}if(t.id==='pk2dxg'){p.dxfG=t.checked;profSave();return}
   if(t.dataset.dxfl){p.dxf[t.dataset.dxfl]=t.value.trim()||DXF0[t.dataset.dxfl];profSave();return}
   const tr=t.closest('[data-prof]');if(tr&&t.dataset.pf){const P=p[tr.dataset.prof],k=t.dataset.pf;P[k]=t.type==='checkbox'?t.checked:k==='sc'?+t.value:t.value;profSave()}});
  d.addEventListener('click',async e=>{const x=e.target.closest('[data-pk2x]');if(!x)return;const a=x.dataset.pk2x;const scp=($('#pk2sc')||{}).value||'blatt';
   if(a.startsWith('pdf:')){C.say('PDF '+a.slice(4)+' wird erstellt …');C.say(await profPdf(a.slice(4),scp))}
   if(a==='dxf')C.say(await dxfExport())})}}

/* =================================================================== d) Revit-Kürzel */
const tool=id=>C.setTool(id);
const cmd=s=>{let r=null;try{r=C.local(s)}catch(e){console.warn(e)}if(r)C.say(r);return r};
function selIds(){return C.kontext&&C.kontext.selIds?C.kontext.selIds():(C.sel?[C.sel]:[...C.hl])}
function cur(){const c=C.cursor;if(Array.isArray(c))return c;const e=C.extents(C.M.cur)||[0,0,10,8];return[(e[0]+e[2])/2,(e[1]+e[3])/2]}
const needSel=f=>()=>{const ids=selIds();if(!ids.length){C.say('Zuerst Bauteile wählen, dann das Kürzel.');return}f(ids)};
const RK=[['WA','Wand',()=>tool('wall')],['DR','Tür',()=>tool('tuer')],['WN','Fenster',()=>tool('fenster')],['RM','Raum',()=>tool('room')],['DI','Mass',()=>tool('mass')],
 ['AL','Ausrichten',()=>cmd('ausrichten')],['MV','Verschieben',needSel(ids=>C.kontext.startMove(ids,cur(),false))],['CO','Kopieren',needSel(()=>C.kontext.doCopy(cur()))/* mod:genau wirklich kopieren */],['CC','Kopieren',needSel(()=>C.kontext.doCopy(cur()))/* mod:genau wirklich kopieren */],
 ['RO','Drehen',needSel(ids=>C.kontext.startRot(ids,cur()))],['MM','Spiegeln',()=>cmd('spiegeln')],['TR','Stutzen/Verlängern',()=>cmd('stutzen')],['SL','Teilen',()=>cmd('teilen')],['OF','Versatz',()=>cmd('versatz')],
 ['AR','Reihe',()=>cmd('reihe')],['TX','Text',()=>{tool('zeichnen');setTimeout(()=>{const b=document.querySelector('[data-zt="text"]');if(b)b.click()},0)}],['TG','Beschriften (Nummern)',()=>cmd('nummeriere fenster')],
 ['VV','Sichtbarkeit / Darstellung',()=>vis()],['VG','Sichtbarkeit / Darstellung',()=>vis()],['ZA','Alles zoomen',()=>zoomAll()],['ZE','Alles zoomen',()=>zoomAll()],['ZF','Alles zoomen',()=>zoomAll()],
 ['RP','Referenzlinie',()=>tool('refl')],['CM','Bauteil',()=>tool('bauteil')],['GR','Raster',()=>tool('achse')],['LL','Geschoss (Ebene)',()=>{const b=$('#addlv');if(b)b.click()}],
 ['ST','Treppe',()=>tool('treppe')],['EL','Höhenkote',()=>tool('kote')],['DL','Detaillinie',()=>tool('zeichnen')],['SE','Fang einstellen',()=>tool('hilfsl')],['DE','Löschen',()=>{const ids=selIds();if(!ids.length)return C.say('Nichts gewählt.');ids.forEach(C.del);C.sel=null;C.hl.clear();C.commit()}],
 ['SC','Schnitt',()=>tool('schnitt')],['KS','Kurzbefehle',()=>C.say(kurzText())]];
function vis(){const s=$('#vtpl');if(s){s.value='!e';s.dispatchEvent(new Event('change',{bubbles:true}))}else C.say('Darstellungen: Statusleiste unten › «Darstellung».')}/* mod:aufr */
function zoomAll(){if(C.allesZeigen)return C.allesZeigen();/* mod:zoomhoehe */if(C.viewMode==='layout'){C.LPV.fit=false;C.renderPlan()}else{C.fitPlan();C.renderPlan()}}
const kurzText=()=>'Revit-Kürzel (zwei Tasten kurz nacheinander): '+RK.filter((x,i)=>RK.findIndex(y=>y[1]===x[1])===i).map(x=>x[0]+' '+x[1]).join(' · ');
C.revitKuerzel=RK.map(x=>[x[0],x[1]]);
let KB={k:'',t:0};
H.keys.unshift((e,k)=>{if(C.kuerzel)return false;/* mod:kuerzel – Zweitasten-Kürzel jetzt in mod/kuerzel.js */if(!/^[a-z]$/.test(k)||e.repeat){KB={k:'',t:0};return false}const now=e.timeStamp||performance.now();// Zeit des Tastendrucks (nicht der Verarbeitung)
 if(KB.k&&now-KB.t<900){const code=(KB.k+k).toUpperCase(),r=RK.find(x=>x[0]===code);
  if(r){const s0=KB;KB={k:'',t:0};if(s0.tool&&C.tool!==s0.tool)C.setTool(s0.tool);/* Werkzeug der ersten Taste zurücknehmen */C.sel=s0.sel;C.hl=s0.hl;try{r[2]()}catch(err){console.warn(err)}kbTip(code+' '+r[1]);return true}}
 KB={k,t:now,sel:C.sel,hl:new Set(C.hl),tool:C.tool};return false});
document.addEventListener('pointerdown',()=>{KB={k:'',t:0}},true);// Klick dazwischen = keine Folge
function kbTip(t){let d=$('#pk2kb');if(!d){d=document.createElement('div');d.id='pk2kb';document.body.appendChild(d)}d.textContent=t;d.style.display='block';clearTimeout(kbTip.t);kbTip.t=setTimeout(()=>{d.style.display='none'},1400)}

/* =================================================================== e) Plan drehen (mod:aufr) */
// Christian 17.12.2026: «Es ist einfach klar, wo Norden ist, weil wir Parzellen haben und die Parzelle ist immer oben … Man kann
// höchstens den Plan kehren.» → kein Schalter «Geografischer Norden» mehr. «Plan drehen» (Rechtsklick in den leeren Plan oder Befehl
// «plan drehen 20») dreht nur die Bildschirmansicht des Grundrisses (C.M.planRot, Grad, Gegenuhrzeigersinn); Nordpfeil unten rechts
// und Ansichtswürfel folgen. Planblätter bleiben gerade. Die alte Funktion (Grundriss wie LV95) = «Plan drehen» um die Drehung der
// Georeferenz: Befehl «geografischer norden» bzw. Klick auf den Nordpfeil, wenn der Plan gerade ist.
const geoRot=()=>{try{return +(C.geo&&C.geo.rot)||0}catch(e){return 0}};
const rotNorm=a=>{a=((+a||0)%360+360)%360;if(a>180)a-=360;return Math.round(a*100)/100};
const planRot=()=>+(C.M&&C.M.planRot)||0;
function altNord(){const M=C.M;if(M&&M.nordGeo!==undefined){if(M.nordGeo&&M.planRot===undefined)M.planRot=rotNorm(geoRot());delete M.nordGeo}}
function planDrehen(a,quiet){a=rotNorm(a);C.M.planRot=a||undefined;if(!a)delete C.M.planRot;C.VROT=a;C.commit();
 const t=a?'Plan gedreht um '+r2(a)+'° (nur die Ansicht; Nordpfeil und Würfel folgen, Planblätter bleiben gerade). «plan gerade» stellt zurück.':'Plan gerade (Parzelle oben = Norden).';if(!quiet)C.say(t);return t}
async function planDrehenFrage(){const v=await C.frage('Plan drehen um … Grad (Gegenuhrzeigersinn, 0 = gerade, Parzelle oben = Norden):',{wert:String(r2(planRot())),ok:'Drehen'});
 if(v==null)return;const n=parseFloat(String(v).replace(',','.').replace(/[^\d.\-]/g,''));if(!isFinite(n))return C.say('Bitte eine Zahl in Grad eingeben, z.B. 20.');planDrehen(n)}
C.planDrehen=planDrehen;C.planDrehenFrage=planDrehenFrage;Object.defineProperty(C,'planRot',{get:planRot,configurable:true});
H.refresh.push(()=>{altNord();const want=planRot();if(want!==C.VROT){C.VROT=want;if(C.viewMode==='plan')C.renderPlan()}});
H.start.push(()=>{altNord();C.VROT=planRot()});
// Rechtsklick in den leeren Plan (mod/kontext.js, HOOKS.ctxLeer)
(H.ctxLeer=H.ctxLeer||[]).push(()=>C.viewMode!=='plan'?[]:[{t:'Plan drehen …',f:planDrehenFrage},...(planRot()?[{t:'Plan gerade',f:()=>planDrehen(0)}]:[])]);
H.planDraw.push(lv=>{const r=geoRot(),pr=planRot();if(!r&&!pr)return'';const W=C.svg.clientWidth,Hd=C.svg.clientHeight,cx=W-44,cy=Hd-92,R=15;
 // Richtung Norden am Bildschirm (Georeferenz und Drehung des Plans)
 const a=C.W2S([0,0]),b=C.W2S([Math.sin(r*DEG),Math.cos(r*DEG)]),u=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(u[0],u[1])||1,d=[u[0]/l,u[1]/l];
 const tip=[cx+d[0]*R,cy+d[1]*R],n=[-d[1],d[0]],ang=Math.round(Math.atan2(d[0],-d[1])/DEG*100)/100;
 return`<g class="hint" data-pk2nord="1" data-nordwinkel="${ang}" style="cursor:pointer"><title>${pr?'Plan gedreht um '+r2(pr)+'° – klicken: Plan gerade':'Norden – klicken: Plan nach Norden drehen'}</title><circle cx="${cx}" cy="${cy}" r="${R+5}" fill="#fff" fill-opacity=".9" stroke="#8a96a3" stroke-width="1"/>`+
  `<path d="M${tip[0]} ${tip[1]}L${cx+n[0]*5-d[0]*8} ${cy+n[1]*5-d[1]*8}L${cx-d[0]*3} ${cy-d[1]*3}L${cx-n[0]*5-d[0]*8} ${cy-n[1]*5-d[1]*8}Z" fill="#c0392b"/>`+
  `<text x="${cx}" y="${cy+R+17}" text-anchor="middle" font-size="10" font-family="${C.FONT}" fill="#333">${pr?'Plan '+r2(pr)+'°':'Norden'}</text></g>`});
H.down.unshift((e)=>{const t=e.target&&e.target.closest&&e.target.closest('[data-pk2nord]');if(!t||e.button!==0)return false;planDrehen(planRot()?0:geoRot());return true});

/* =================================================================== f) Referenzlinien */
C.XK.push({k:'refl',pre:'RL',name:'Referenzlinien'});
H.start.push(()=>{if(!C.M.refl)C.M.refl=[]});
const refl=()=>C.M.refl||(C.M.refl=[]);
function addRef(a,b,name){if(Math.hypot(b[0]-a[0],b[1]-a[1])<.05)return null;let m=0;for(const x of refl()){const n=+String(x.id).slice(2);if(n>m)m=n}
 const r5=v=>Math.round(v*1e5)/1e5;/* mod:genau Referenzlinie auf 0.01 mm */const x={id:'RL'+(m+1),a:[r5(a[0]),r5(a[1])],b:[r5(b[0]),r5(b[1])],name:name||('Ref '+(m+1))};refl().push(x);return x}
C.referenz={add:addRef,list:refl};
{const t=['refl','Referenzlinie','P','<path d="M3 19L21 5" stroke-dasharray="6 2 1 2"/><path d="M3 19l3-1M21 5l-3 1"/><text x="13" y="20" font-size="7" stroke="none" fill="currentColor">R</text>'];t.tab='Zeichnen';t.group='Arbeitsebene';C.TOOLS.push(t);C.toolsUI()}
H.toolOpt.push(t=>t==='refl'?'<h4>Referenzlinie</h4><p class="sub">Zwei Punkte klicken. Gilt in allen Geschossen, wird nicht gedruckt, Wände und Bauteile fangen daran (Kante, Endpunkte, Schnittpunkte). Anklicken: Name ändern, Entf löscht. Revit-Kürzel RP.</p>':'');
let RP=null;const snapAt=p=>{const s=C.snapPoint(p,{ends:true,faces:true});C.snapInfo=s;return s.p};
H.down.unshift((e,p)=>{if(C.tool!=='refl'||e.button!==0||C.viewMode!=='plan')return false;const q=snapAt(p);
 if(!RP){RP=q;C.referenz.ziel=null;C.drawPts=[q];C.renderPlan()}else setze(q);return true});
function setze(q){const x=addRef(RP,q);RP=null;C.referenz.ziel=null;C.drawPts=[];if(x){C.commitSel(x.id);C.say('Referenzlinie «'+x.name+'» gesetzt: in allen Geschossen sichtbar, nicht im Druck, fangbar.')}C.renderPlan()}
Object.defineProperty(C.referenz,'start',{get:()=>C.tool==='refl'?RP:null});C.referenz.setze=setze;// Länge eintippen: mod/eingabe.js
H.move.unshift((e,p)=>{if(C.tool!=='refl'||C.viewMode!=='plan')return false;C.cursor=p;snapAt(p);C.preview=null;C.renderPlan();return true});
H.keys.push((e,k)=>{if(k==='escape'&&RP){RP=null;C.drawPts=[];C.renderPlan();return true}return false});
const GR='#16a34a';
H.planDraw.push(lv=>{let o='';const L=refl();if(!L.length&&!RP)return'';
 for(const x of L){const A=C.W2S(x.a),B=C.W2S(x.b),on=C.sel===x.id||C.hl.has(x.id),u=[B[0]-A[0],B[1]-A[1]],l=Math.hypot(u[0],u[1])||1,d=[u[0]/l,u[1]/l],e=14;
  const A2=[A[0]-d[0]*e,A[1]-d[1]*e],B2=[B[0]+d[0]*e,B[1]+d[1]*e];
  o+=`<g class="hint" data-id="${x.id}" data-pk2ref="1"><line x1="${A2[0]}" y1="${A2[1]}" x2="${B2[0]}" y2="${B2[1]}" stroke="${on?'#0a84ff':GR}" stroke-width="${on?1.8:1.2}" stroke-dasharray="10 3 2 3"/>`+
   `<line x1="${A2[0]}" y1="${A2[1]}" x2="${B2[0]}" y2="${B2[1]}" stroke="rgba(0,0,0,0)" stroke-width="10" pointer-events="stroke"/>`+
   `<text x="${B2[0]+d[0]*4}" y="${B2[1]+d[1]*4+4}" font-size="11" font-family="${C.FONT}" fill="${on?'#0a84ff':GR}" pointer-events="none">${esc(x.name)}</text></g>`}
 if(RP&&C.tool==='refl'){const s=C.snapInfo,cp=C.referenz.ziel||(s?s.p:C.cursor);if(cp){const A=C.W2S(RP),B=C.W2S(cp);o+=`<line class="hint" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${GR}" stroke-width="1.2" stroke-dasharray="10 3 2 3" pointer-events="none"/>`}}
 return o});
// Fang: unendliche Linie, Endpunkte und Mitte
(H.fangLines=H.fangLines||[]).push((lv,L)=>{for(const x of refl())L.push({a:x.a,b:x.b,k:'hilfs',inf:true,x,lab:'Referenzlinie «'+x.name+'»',pts:[[x.a,'end',1],[x.b,'end',1],[[(x.a[0]+x.b[0])/2,(x.a[1]+x.b[1])/2],'mid',1.25]]})});
H.props.push((el,id)=>{if(!id||!/^RL\d+$/.test(id))return;const x=refl().find(q=>q.id===id);if(!x)return;const L=Math.hypot(x.b[0]-x.a[0],x.b[1]-x.a[1]),an=((Math.atan2(x.b[1]-x.a[1],x.b[0]-x.a[0])/DEG)+360)%180;
 return`<p class="ttl">Referenzlinie</p><p class="sub">Alle Geschosse · nicht im Druck · fangbar</p>`+C.row('Name',`<input data-pk2rn="${x.id}" value="${esc(x.name)}">`)+C.row('Länge',`<output>${C.fm(L)} m</output>`)+C.row('Winkel',`<output>${r2(an)}°</output>`)+
  `<div class="btns"><button class="ib rot" data-pk2rdel="${x.id}">Löschen</button></div>`});
$('#props').addEventListener('change',e=>{const id=e.target.dataset.pk2rn;if(!id)return;const x=refl().find(q=>q.id===id);if(x){x.name=e.target.value.trim()||x.name;C.commit()}});
$('#props').addEventListener('click',e=>{const b=e.target.closest('[data-pk2rdel]');if(!b)return;C.M.refl=refl().filter(q=>q.id!==b.dataset.pk2rdel);C.sel=null;C.commit()});

/* =================================================================== Leiste, Befehle, Projektbrowser */
C.RB.extra.push(()=>({tab:'Ausgabe',group:'Export',icon:'<path d="M5 3h10l4 4v14H5z"/><path d="M8 12h8M8 16h8M8 8h4"/>',label:'Exportprofile AP/BP/VP',run(){exDlg()}}));
C.stifteDlg=stDlg;// mod:aufr Stifte und Muster: Datei › Einstellungen: Büro (mod/btypen.js), Befehl «stifte»; Schalter «Geografischer Norden» → «Plan drehen»
H.commands.push(s=>{let m;
 if(/^(stifte|stifttabelle|linienstile|füllmuster|muster)$/.test(s)){stDlg(/linien/.test(s)?'linien':/muster/.test(s)?'muster':'stifte');return'Stifte und Muster geöffnet.'}
 if(/^(export ?profile?|exportprofile)$/.test(s)){exDlg();return'Exportprofile geöffnet.'}
 if((m=s.match(/^(?:pdf\s+)?(ap|bp|vp)(?:\s+(alle))?$/))){const id=m[1].toUpperCase();profPdf(id,m[2]?'alle':C.viewMode==='layout'?'blatt':'ansicht').then(r=>C.say(r));return'PDF '+id+' wird erstellt …'}
 if(/^(dxf|dwg) (mumz|pror|mumz pror)$/.test(s)||/^mumz( pror)?$/.test(s)){dxfExport().then(r=>C.say(r));return'DXF MuMZ ProR wird erstellt …'}
 // mod:aufr Plan drehen
 if((m=s.match(/^(?:plan|grundriss|ansicht) (?:drehen|kehren)(?: um)?(?:\s+(-?\d+(?:[.,]\d+)?)\s*°?)?$/))){if(m[1]==null){setTimeout(planDrehenFrage,0);return'Plan drehen: Winkel eingeben.'}return planDrehen(parseFloat(m[1].replace(',','.')),true)}
 if(/^(plan (gerade|zurück|nicht drehen)|projekt ?nord(en)?|nord projekt)$/.test(s))return planDrehen(0,true);
 if(/^(geo(grafisch(er)?)? ?nord(en)?|nord geo|plan nach norden)$/.test(s))return geoRot()?planDrehen(geoRot(),true):'Die Georeferenz ist nicht gedreht: Parzelle oben = Norden, der Plan steht schon richtig.';
 if(/^(kurzbefehle|tastenkürzel|revit kürzel|kürzel)$/.test(s))return kurzText();
 if(/^(neuer index|index neu)$/.test(s)){const S=C.viewMode==='layout'&&C.shCur();if(!S)return'Zuerst ein Planblatt öffnen.';const i=neuerIndex(S,'');C.renderProps();return'Index '+i+' am '+heute()+'.'}
 if((m=s.match(/^(?:plankopf|vorlage) (faag|a3 hoch|a4|nur a4|präsentation)$/))){const S=C.viewMode==='layout'&&C.shCur();if(!S)return'Zuerst ein Planblatt öffnen.';applyVorl(S,{faag:'faag','a3 hoch':'a3h',a4:'a4','nur a4':'a4','präsentation':'praes'}[m[1]]);return'Vorlage gesetzt.'}
 if(/^referenzlinien? (löschen|entfernen)$/.test(s)){const n=refl().length;C.M.refl=[];C.commit();return n+' Referenzlinien gelöscht.'}
 if(/^referenzlinie$/.test(s)){C.setTool('refl');return'Referenzlinie: zwei Punkte klicken.'}});
H.checks.push(()=>{const o=[];for(const S of C.sheets()){if(vorlOf(S)==='a4'&&S.fmt!=='A4')o.push(['w','Plan '+S.nr+': Vorlage «FAAG nur A4», Format aber '+S.fmt+'.',null])}return o});

/* =================================================================== Stil */
{const st=document.createElement('style');st.textContent=`.pk2dlg{position:fixed;inset:0;background:rgba(20,30,40,.35);display:none;align-items:center;justify-content:center;z-index:65}
.pk2box{background:#fff;border-radius:8px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-size:13px;max-height:88vh;overflow:auto}
.pk2t{border-collapse:collapse;width:100%;font-size:12px;margin:4px 0}.pk2t th{text-align:left;font-weight:600;color:#555;border-bottom:1.5px solid #333;padding:3px 4px}
.pk2t td{border-bottom:1px solid #e3e3e3;padding:2px 4px;vertical-align:middle}.pk2t input:not([type=checkbox]),.pk2t select{width:100%;padding:2px 4px;font:inherit;box-sizing:border-box}
.pk2t input[type=number]{width:64px}#props .pk2t td{padding:1px 2px}#props .pk2t input{padding:2px 3px}
.pk2fm{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:4px 10px;margin:6px 0}.pk2fmi{display:flex;gap:6px;align-items:center;font-size:12px}
.pk2box .btns input,.pk2box .btns select{padding:4px 6px;font:inherit}
#pk2kb{position:fixed;left:50%;top:84px;transform:translateX(-50%);background:#16181d;color:#fff;font:600 13px Arial,sans-serif;padding:5px 12px;border-radius:6px;z-index:70;display:none;pointer-events:none;opacity:.9}
@media print{.pk2dlg,#pk2kb{display:none!important}}`;document.head.appendChild(st)}
