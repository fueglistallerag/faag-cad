// mod:listen – Listen aus dem Modell (Vorgabe Marc 14.12.2026, Punkt 3): Tür-, Fenster-, Raum-, Plan-, AZ- und GF-Liste,
// Materiallisten Wände/Decken/Teile. Spalten ein-/ausblenden und verschieben, sortieren, filtern, eigene Liste aus der
// Spaltenvorlage speichern. Zeile anklicken zeigt das Bauteil im Plan. Export CSV/Excel, als Tabelle aufs Planblatt (ziehbar).
// Flächen nach SIA 416 (HNF/NNF/VF/FF, NGF, KF, GF), anrechenbare Geschossflächen nach BauV AG aus mod/nachweise.js (C.NW).
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000,cmv=x=>Math.round(x*100);
const area=P=>Math.abs(C.polyArea(P));
const setView=v=>(C.setView||window.__cad.setView)(v);
const XLSX='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs';
const DK=lv=>(lv&&+lv.db)||.28;
const isAW=w=>{const T=C.WT[w.type];return!!(T&&T.layers.some(l=>l[0]==='daemm'))};
const lvName=id=>{const l=C.lvOf(id);return l?l.name:id||''};
const lvSort=id=>{const i=C.M.levels.findIndex(l=>l.id===id);return i<0?99:i};

/* ---------- Werte der Öffnungen ---------- */
const OAN={dk:'Dreh-Kipp',d:'Dreh',k:'Kipp',fest:'Fest',s:'Schiebe'};
function tplName(o){const L=o.kind==='fenster'?C.FTPL:C.TTPL,t=(L||[]).find(q=>q.id===o.tpl);return o.typName||o.fam||(o.li?'Schachttüre Lift':'')||(t?t.name.replace(/\s*\d+\/\d+$/,''):o.kind==='fenster'?'Fenster':'Tür')}
function oaOf(o){if(o.kind==='fenster'){const a=o.oa||(o.tpl==='HS300'?'s':'dk');if(a==='fest')return 'Fest'+(o.teil&&+o.fl>1?', '+o.fl+' Felder':'');/* mod:baukasten */return(a==='s'&&o.sill<.05?'Hebeschiebe':OAN[a]||a)+((+o.fl||(o.w>1.6?2:1))>1?' '+(+o.fl||2)+'-flg.'+(o.fest?', Festteil '+(o.fest==='l'?'links':'rechts'):''):'')}/* mod:raumfenster Festteil */
 if(o.li)return'Teleskop-Schiebetür';/* mod:liftschacht */return({schiebe:'Schiebetür',durchbruch:'Durchbruch',nische:'Nische'})[o.art]||('Drehflügel'+(o.swing==='aus'?', nach aussen':''))}
const bandOf=o=>o.kind==='fenster'&&!o.hinge?'':o.hinge==='l'?'links':o.hinge==='r'?'rechts':o.kind==='tuer'?'rechts':'';
const bsOf=o=>o.bsk?String(o.bsk).replace(/^EI(\d)/,'EI $1').replace(/^E(\d)/,'E $1'):'';
const glasOf=o=>o.glas||(o.kind==='fenster'?'3-fach IV':(o.art==='durchbruch'||o.art==='nische'?'':''));
const uOf=o=>{const u=o.uw!=null?o.uw:o.u;return u!=null&&u!==''?+u:''};

/* ---------- Listen (Spalten: k Schlüssel, n Name, z Zahl, s Summe, d Nachkommastellen, aus = anfangs ausgeblendet) ---------- */
function oeffnungen(kind){const H=o=>C.rohF?C.rohF(o).h:o.h;/* mod:rahmenverb Rohmass wie gezeichnet */C.joints();const out=[];
 for(const o of C.M.open){if(o.kind!==kind||o.art==='nische'&&C.nische&&C.nische.imBad(o))continue;const w=C.M.walls.find(x=>x.id===o.wall);if(!w)continue;const r=C.roomOfOpen?C.roomOfOpen(o):null;
  out.push({id:o.id,lv:w.lv,v:{nr:o.nr||(C.werk50?kind==='tuer'?C.werk50.tuerNr(o):C.d50.posNr(o):'')/* mod:werk50 gleiche Nummer wie im Plan */,gs:lvName(w.lv),raum:r?r.name:'',typ:tplName(o),b:cmv(o.w),h:cmv(H(o)),dg:kind==='tuer'&&C.durchgang&&C.durchgang(o)!=null?cmv(C.durchgang(o))+'/'+cmv(C.durchgang(o,'h')):''/* mod:leibung */,br:kind==='fenster'?cmv(o.sill||0):cmv(o.sill||0),oa:oaOf(o),band:bandOf(o),
   bs:bsOf(o),glas:glasOf(o),u:uOf(o),mat:o.mat||'',wand:(C.WT[w.type]||{}).kurz||'',lage:o.kind==='fenster'?({mw:'aussen bündig',daemm:'aussen bündig (Dämmung)',innen:'innen bündig'})[o.lage||'mw']:'',bem:[o.bem||(o.ab?'Abbruch':''),C.rahmenverb?C.rahmenverb.text(o):''].filter(Boolean).join(', ')}})}
 return out}
const OCOLS=kind=>[{k:'nr',n:'Nr.'},{k:'gs',n:'Geschoss'},{k:'raum',n:'Raum'},{k:'typ',n:'Typ'},{k:'b',n:'MLM B cm',z:1},{k:'h',n:'MLM H cm',z:1},...(kind==='tuer'?[{k:'dg',n:'Durchgang cm'}]:[]),{k:'br',n:kind==='fenster'?'Brüstung cm':'Schwelle cm',z:1,aus:kind!=='fenster'},
 {k:'oa',n:'Öffnungsart'},{k:'band',n:'Bandseite'},{k:'bs',n:'Brandschutz'},{k:'glas',n:'Glas',aus:kind!=='fenster'},{k:'u',n:'U-Wert W/m²K',z:1,d:2,aus:kind!=='fenster'},{k:'mat',n:'Material',aus:kind!=='fenster'},{k:'wand',n:'Wand',aus:true},{k:'lage',n:'Lage',aus:true},{k:'bem',n:'Bemerkung'}];
const SIA={HNF:'HNF',NNF:'NNF',VF:'VF',FF:'FF'};
function raeume(){return C.M.rooms.map(r=>{const lv=C.lvOf(r.lv),A=area(r.poly),u=C.NUTZ[r.nutz]||'HNF',[b,w,d]=C.bwd(r);
 const v={nr:C.roomNr?C.roomNr(r):'',name:r.name,gs:lvName(r.lv),nutz:r.nutz||'',sia:u,A:r2(A),hnf:u==='HNF'?r2(A):'',nnf:u==='NNF'?r2(A):'',vf:u==='VF'?r2(A):'',ff:u==='FF'?r2(A):'',
  boden:b,wand:w,decke:d,hoehe:lv?r2(lv.h-(+C.FA||.12)-DK(lv)):'',umf:r2(r.poly.reduce((s,p,i)=>{const q=r.poly[(i+1)%r.poly.length];return s+Math.hypot(q[0]-p[0],q[1]-p[1])},0))};
 return{id:r.id,lv:r.lv,v}})}
const RCOLS=[{k:'nr',n:'Nr.'},{k:'name',n:'Name'},{k:'gs',n:'Geschoss'},{k:'nutz',n:'Nutzung',aus:true},{k:'sia',n:'SIA 416'},{k:'A',n:'Fläche m²',z:1,s:1,d:2},{k:'hnf',n:'HNF m²',z:1,s:1,d:2},{k:'nnf',n:'NNF m²',z:1,s:1,d:2},{k:'vf',n:'VF m²',z:1,s:1,d:2},{k:'ff',n:'FF m²',z:1,s:1,d:2},
 {k:'boden',n:'Bodenbelag'},{k:'wand',n:'Wand'},{k:'decke',n:'Decke'},{k:'hoehe',n:'Lichte Höhe m',z:1,d:2},{k:'umf',n:'Umfang m',z:1,d:2,aus:true}];
const shs=()=>C.sheets?C.sheets():(C.M.sheets||[]);
function plaene(){const P=C.pkGet?C.pkGet():{};const pi=P.index&&P.index!=='-'?P.index:'';
 return shs().map(S=>({id:S.id,sheet:1,v:{nr:S.nr,name:S.name,inhalt:[...new Set(S.vps.map(q=>C.vpTitle?C.vpTitle(q):q.v))].join(', ')||S.name,ms:[...new Set(S.vps.filter(q=>!C.vpOhneM(q)).map(q=>'1:'+q.sc))].join(' / '),
  fmt:S.fmt+(S.hoch?' hoch':' quer'),idx:S.idx||pi,dat:S.adat||S.fdat||S.datum||S.cdat||'',art:S.planart||'Werkplan',stat:S.status==='frei'?'Definitiv':'Vorabzug'}}))}
const PCOLS=[{k:'nr',n:'Plan-Nr.'},{k:'name',n:'Name',aus:true},{k:'inhalt',n:'Planinhalt'},{k:'ms',n:'Massstab'},{k:'fmt',n:'Format'},{k:'idx',n:'Index'},{k:'dat',n:'Datum'},{k:'art',n:'Planart',aus:true},{k:'stat',n:'Status',aus:true}];
const KN={UG:'Untergeschoss',VG:'Vollgeschoss',AT:'Attikageschoss',DG:'Dachgeschoss'};
function azListe(){if(!C.NW)return[];const A=C.NW.azCalc();return A.rows.map(r=>({id:null,lv:r.l.id,v:{gs:r.l.name,art:KN[r.g.kind]||r.g.kind,gf:r2(r.g.GF),ag:r2(r.g.AG),ab:r2(r.g.ab),agf:r2(r.g.agf),zaehlt:r.zaehlt?'ja':'nein',anr:r.zaehlt?r2(r.g.agf):0}}))}
function azFuss(){if(!C.NW)return'AZ-Berechnung nicht verfügbar.';const A=C.NW.azCalc(),f=x=>x==null?'–':r2(x).toFixed(2);
 return`Grundstücksfläche ${A.pa?f(A.pa.A)+' m² ('+A.pa.q+')':'fehlt'} · Summe aGF ${f(A.sum)} m² · AZ ist ${A.ist!=null?A.ist.toFixed(3):'–'}${A.az!=null?' · AZ zulässig '+A.az+(A.bon?' + Bonus '+Math.round(A.bon*100)+' %':'')+' = '+f(A.zul)+' m²':' · AZ der Zone fehlt (Prüfung: Gemeinde/Zone)'} · ${A.status} · nicht angerechnet: ${A.ohne.join(', ')} (BauV AG § 32)`}
const ACOLS=[{k:'gs',n:'Geschoss'},{k:'art',n:'Geschossart'},{k:'gf',n:'GF m²',z:1,s:1,d:2},{k:'ag',n:'aGF brutto m²',z:1,s:1,d:2},{k:'ab',n:'Abzüge m²',z:1,s:1,d:2},{k:'agf',n:'aGF m²',z:1,s:1,d:2},{k:'zaehlt',n:'angerechnet'},{k:'anr',n:'anrechenbar m²',z:1,s:1,d:2}];
function gfListe(){return C.M.levels.map(l=>{const R=C.M.rooms.filter(r=>r.lv===l.id),by={HNF:0,NNF:0,VF:0,FF:0};let ngf=0;for(const r of R){const a=area(r.poly);ngf+=a;by[C.NUTZ[r.nutz]||'HNF']+=a}
 let gf=0;try{gf=C.NW?C.NW.levelGeo(l.id).GF:0}catch(e){gf=0}if(!gf){const e=C.extents(l.id);gf=e?(e[2]-e[0])*(e[3]-e[1]):0}const kf=Math.max(0,gf-ngf);
 return{id:null,lv:l.id,v:{gs:l.name,hnf:r2(by.HNF),nnf:r2(by.NNF),vf:r2(by.VF),ff:r2(by.FF),ngf:r2(ngf),kf:r2(kf),gf:r2(gf),kfp:gf?Math.round(kf/gf*100):0}}})}
const GCOLS=[{k:'gs',n:'Geschoss'},{k:'hnf',n:'HNF m²',z:1,s:1,d:2},{k:'nnf',n:'NNF m²',z:1,s:1,d:2},{k:'vf',n:'VF m²',z:1,s:1,d:2},{k:'ff',n:'FF m²',z:1,s:1,d:2},{k:'ngf',n:'NGF m²',z:1,s:1,d:2},{k:'kf',n:'KF m²',z:1,s:1,d:2},{k:'gf',n:'GF m²',z:1,s:1,d:2},{k:'kfp',n:'Anteil KF %',z:1}];
// Materialliste Wände: je Wandtyp, Schicht und Geschoss Fläche (Achslänge × lichte Höhe ohne Öffnungen) und Volumen
function matWaende(){C.joints();const ix=new Map(),out=[];
 for(const w of C.M.walls){if(w.ab)continue;const lv=C.lvOf(w.lv),I=C.info(w),T=C.WT[w.type];if(!lv||!I||!T)continue;const hw=C.wandHm(w,lv.h-DK(lv)),ops=C.opsOf(w)||[],A=Math.max(0,I.L*hw-ops.reduce((s,o)=>s+o.w*Math.min(o.h,hw),0));
  const pz=T.putz||[0,0],aw=isAW(w),L=[];if(pz[0])L.push([aw?'Innenputz':'Putz',pz[0]]);for(const l of T.layers)L.push([C.MATNAME[l[0]]||l[0],l[1],l[0]==='daemm']);if(pz[1])L.push([aw?'Aussenputz':'Putz',pz[1]]);
  // mod:frostterrain Wanddämmung bis 60 cm über Terrain ist XPS (Sockel), eigene Zeile
  const As=aw&&C.frostT?Math.min(A,C.frostT.sockelA(w,lv.z,lv.z+hw)):0;
  L.forEach(([m,t,isD],i)=>{if(isD&&As>1e-6){const k='xps|'+t+'|'+w.lv;let r=ix.get(k);if(!r){r={id:null,ids:[],lv:w.lv,v:{typ:'Sockel',name:'Sockeldämmung bis 60 cm über Terrain',gs:lv.name,pos:'',schicht:'Wärmedämmung XPS',st:r2(t*100),A:0,V:0}};ix.set(k,r);out.push(r)}r.v.A+=As;r.v.V+=As*t;r.ids.push(w.id)}
   const A0=A;{const A=isD?A0-As:A0;const k=w.type+'|'+i+'|'+w.lv;let r=ix.get(k);if(!r){r={id:null,ids:[],lv:w.lv,v:{typ:T.kurz,name:T.name,gs:lv.name,pos:i+1,schicht:m,st:r2(t*100),A:0,V:0}};ix.set(k,r);out.push(r)}r.v.A+=A;r.v.V+=A*t;r.ids.push(w.id)}})}
 out.forEach(r=>{r.v.A=r2(r.v.A);r.v.V=r3(r.v.V)});return out}
const MWCOLS=[{k:'typ',n:'Typ'},{k:'name',n:'Bezeichnung',aus:true},{k:'gs',n:'Geschoss'},{k:'pos',n:'Pos.',z:1,aus:true},{k:'schicht',n:'Schicht'},{k:'st',n:'Stärke cm',z:1,d:1},{k:'A',n:'Fläche m²',z:1,s:1,d:2},{k:'V',n:'Volumen m³',z:1,s:1,d:3}];
// Materialliste Decken: Betondecke je Geschoss (Umriss GF ohne Aussparungen), Bodenaufbau je Raum (netto), Bodenplatte
function matDecken(){const out=[],M=C.M,L=M.levels.slice().sort((a,b)=>a.z-b.z),flach=M.roof&&M.roof.typ==='flach';
 const put=(bt,lv,sch,t,A,ids)=>{if(A<=1e-6)return;const k=bt+'|'+sch+'|'+lv;let r=out.find(q=>q.k===k);if(!r){r={k,id:null,ids:[],lv,v:{bt,gs:lvName(lv),schicht:sch,st:r2(t*100),A:0,V:0}};out.push(r)}r.v.A+=A;r.v.V+=A*t;r.ids.push(...ids)};
 L.forEach((l,i)=>{let gf=0;try{gf=C.NW?C.NW.levelGeo(l.id).GF:0}catch(e){}if(!gf){const e=C.extents(l.id);gf=e?(e[2]-e[0])*(e[3]-e[1]):0}
  // mod:lift Schacht ausgespart, Grube und Überfahrt eigene Bauteile
  const k0=M.levels.indexOf(l),LM=C.lift?C.lift.alle().map(e=>[e,C.lift.mengen(e)]):[],loch=LM.reduce((s,[,m])=>s+(k0>=m.a&&(k0<m.b||m.kopf)&&k0<=m.b?m.innen:0),0);
  for(const [e,m] of LM){if(m.grube&&m.a===k0){const g=m.grube;put('Liftgrube',l.id,'Beton Boden',...g.boden,[e.id]);for(const [t,A] of g.waende)put('Liftgrube',l.id,'Beton Wand '+cmv(t)+' cm',t,A,[e.id]);for(const [t,A] of g.daemm)put('Liftgrube',l.id,'Wärmedämmung XPS',t,A,[e.id])}
   if(m.kopf&&m.b===k0){const g=m.kopf;for(const [t,A] of g.waende)put('Liftüberfahrt',l.id,'Beton Wand '+cmv(t)+' cm',t,A,[e.id]);put('Liftüberfahrt',l.id,'Beton Decke',...g.deckel,[e.id]);for(const [mt,t,A] of g.ly)put('Liftüberfahrt',l.id,(C.MATNAME[mt]||mt)+' '+cmv(t)+' cm',t,A,[e.id])}}
  if(i===0){const gr=LM.filter(([,m])=>m.grube&&m.a===k0),bp=M.bp||{};put('Bodenplatte',l.id,'Beton',(+bp.d)||.25,gf-gr.reduce((s,[,m])=>s+m.innen,0),[]);const x=bp.xps!=null?+bp.xps:.12;if(x>0)put('Bodenplatte',l.id,'Wärmedämmung XPS',x,gf-gr.reduce((s,[,m])=>s+m.grube.loch,0),[]);const ub=C.unterbau&&C.unterbau.par();if(ub){if(ub.kies>0)put('Bodenplatte',l.id,'Kies',ub.kies,gf,[]);if(ub.mb>0)put('Bodenplatte',l.id,'Magerbeton',ub.mb,gf,[])}}
  else if(C.unterbau){/* mod:unterbau Bodenplatte im Teil ohne Keller (Teilunterkellerung) */const Ag=C.unterbau.grund(i).reduce((s,P)=>s+Math.abs(area(P[0]))-P.slice(1).reduce((t,h)=>t+Math.abs(area(h)),0),0);if(Ag>.1){const bp=M.bp||{},ub=C.unterbau.par(),nm='Bodenplatte ohne Keller';put(nm,l.id,'Beton',(+bp.d)||.25,Ag,[]);if(ub.xps>0)put(nm,l.id,'Wärmedämmung XPS',ub.xps,Ag,[]);if(ub.kies>0)put(nm,l.id,'Kies',ub.kies,Ag,[]);if(ub.mb>0)put(nm,l.id,'Magerbeton',ub.mb,Ag,[])}}
  if(i<L.length-1||flach){const asp=(M.aussp||[]).filter(a=>a.lv===l.id).reduce((s,a)=>s+area(a.poly),0);put('Decke über '+l.name,l.id,'Beton',DK(l),Math.max(0,gf-asp-loch),[]);if(C.treppebau)for(const s of M.stairs)if(s.lv===l.id&&s.schr){const V=C.treppebau.keil(s),r=out.find(q=>q.v.bt==='Decke über '+l.name);if(r)r.v.V-=V}/* mod:treppebau Schräge am Loch */if(C.schraeg)for(const q of C.schraeg.decke(l.id)){const r=out.find(x=>x.v.bt==='Decke über '+l.name);if(r)r.v.V-=q.V}/* mod:schraeg */}
  for(const r of M.rooms.filter(r=>r.lv===l.id&&r.name!=='Lift')){const A=area(r.poly);for(const [m,t,n] of (C.FAUF||[]))put('Bodenaufbau',l.id,n==='Belag'?C.bwd(r)[0]:n,t,A,[r.id])}});
 // mod:frostterrain Frostriegel: Unterkante je Wand ab dem tiefsten Terrain entlang der Wand − Frosttiefe (Christian 26.12.2026)
 if(C.frostT){const mb=C.unterbau&&C.unterbau.par?(+C.unterbau.par().mb||0):0;for(const g of C.frostT.riegel()){const lv=C.lvOf(g.lv);if(!lv)continue;put('Frostriegel',g.lv,'Beton',g.b,g.L*(g.zT-g.uk),[g.w.id]);if(g.t>0)put('Frostriegel',g.lv,'Wärmedämmung XPS',g.t,g.L*(lv.z-g.uk),[g.w.id]);if(mb>0)put('Frostriegel',g.lv,'Magerbeton',mb,g.L*(g.b+g.t),[g.w.id])}}
 // mod:dachwasser Flachdach: Schichten, Vordachplatte, Kragplatte
 const DW=flach&&C.dachw&&C.dachw.mengen();if(DW){const l=L[L.length-1].id;for(const q of DW.lagen)put('Flachdach',l,q.n,q.t,q.A,[]);if(DW.vd>.01)put('Vordach',l,'Dreischichtplatte, mit Auflage auf der Decke',C.flachdach.plD(M.roof),DW.vd+DW.auf,[]);if(DW.kr>.01)put('Kragplatte Dach',l,'Beton',C.flachdach.kragD(M.roof),DW.kr,[])}
 out.forEach(r=>{r.v.A=r2(r.v.A);r.v.V=r3(r.v.V)});return out}
const MDCOLS=[{k:'bt',n:'Bauteil'},{k:'gs',n:'Geschoss'},{k:'schicht',n:'Schicht'},{k:'st',n:'Stärke cm',z:1,d:1},{k:'A',n:'Fläche m²',z:1,s:1,d:2},{k:'V',n:'Volumen m³',z:1,s:1,d:3}];
// Materialliste Teile: Stützen, Unterzüge, Treppen, Kamine, Fenster und Türen je Grösse
function matTeile(){const out=[],M=C.M;const put=(teil,bez,lv,mat,n,L,V,id)=>{const k=teil+'|'+bez+'|'+lv+'|'+mat;let r=out.find(q=>q.k===k);if(!r){r={k,id:null,ids:[],lv,v:{teil,bez,gs:lvName(lv),mat,n:0,L:0,V:0}};out.push(r)}r.v.n+=n;r.v.L+=L;r.v.V+=V;if(id)r.ids.push(id)};
 for(const s of M.stuetzen||[]){const lv=C.lvOf(s.lv);if(!lv)continue;const h=lv.h-DK(lv),q=s.form==='rund'?Math.PI*(s.b/2)**2:s.b*(s.t||s.b);put('Stütze',s.form==='rund'?'Ø '+cmv(s.b):cmv(s.b)+'/'+cmv(s.t||s.b),s.lv,C.MATNAME[s.mat]||s.mat||'Beton',1,h,q*h,s.id)}
 for(const u of M.unterzuege||[]){const L=Math.hypot(u.b[0]-u.a[0],u.b[1]-u.a[1]);put('Unterzug',cmv(u.bw)+'/'+cmv(u.h),u.lv,C.MATNAME[u.mat]||u.mat||'Beton',1,L,L*u.bw*u.h,u.id)}
 for(const s of M.stairs||[]){const c=C.stairCalc?C.stairCalc(s):null;put('Treppe',c?c.n+' Steigungen '+(c.r*100).toFixed(1)+'/'+cmv(c.g):'Treppe',s.lv,s.mat?C.MATNAME[s.mat]||s.mat:'Beton',1,c?c.L:0,C.STX.menge?C.STX.menge(s).V:0,s.id);
  if(C.STX.menge){const m=C.STX.menge(s);if(m.be>1e-4)put('Treppenbelag',(C.treppebau.txt(s,'bel')||'Belag offen')+' '+(m.be*100).toFixed(1)+' cm, '+m.A.toFixed(1)+' m²',s.lv,C.treppebau.txt(s,'bel'),1,0,m.A*m.be,s.id)}/* mod:treppebau */}
 for(const k of M.kamine||[])put('Kamin',k.name||'Kamin',k.lv||'',k.mat||'',1,0,0,k.id);
 for(const o of M.open){const w=M.walls.find(x=>x.id===o.wall);if(!w||o.ab)continue;put(o.kind==='fenster'?'Fenster':'Tür',tplName(o)+' '+cmv(o.w)+'/'+cmv(o.h),w.lv,o.kind==='fenster'?o.mat||'':bsOf(o),1,0,0,o.id)}
 const DW=M.roof&&M.roof.typ==='flach'&&C.dachw&&C.dachw.mengen();if(DW){const l=M.levels.reduce((a,b)=>b.z>a.z?b:a).id;put('Dachrand','Konstruktionsbrett mit Blechabdeckung',l,'Holz / Blech',1,DW.rand,0);if(DW.abl)put('Dachablauf','mit Kieskorb, gedämmt',l,'nach Sanitärplaner',DW.abl,0,0);if(DW.nue)put('Notüberlauf',cmv(C.dachw.NUE.b)+'/'+cmv(C.dachw.NUE.h),l,'nach Sanitärplaner',DW.nue,0,0)}/* mod:dachwasser */
 out.forEach(r=>{r.v.L=r2(r.v.L);r.v.V=r3(r.v.V);if(!r.v.L)r.v.L='';if(!r.v.V)r.v.V=''});return out}
const MTCOLS=[{k:'teil',n:'Teil'},{k:'bez',n:'Bezeichnung'},{k:'gs',n:'Geschoss'},{k:'mat',n:'Material / Klasse'},{k:'n',n:'Anzahl',z:1,s:1},{k:'L',n:'Länge m',z:1,s:1,d:2},{k:'V',n:'Volumen m³',z:1,s:1,d:3}];

const LISTS={
 tuer:{name:'Türliste',cols:OCOLS('tuer'),rows:()=>oeffnungen('tuer'),sort:'nr'},
 fenster:{name:'Fensterliste',cols:OCOLS('fenster'),rows:()=>oeffnungen('fenster'),sort:'nr'},
 raum:{name:'Raumliste',cols:RCOLS,rows:raeume,sort:'nr'},
 plan:{name:'Planliste',cols:PCOLS,rows:plaene,sort:'nr'},
 az:{name:'AZ-Liste (BauV AG)',cols:ACOLS,rows:azListe,fuss:azFuss},
 gf:{name:'GF-Liste (SIA 416)',cols:GCOLS,rows:gfListe,fuss:()=>'Geschossfläche GF = NGF + KF nach SIA 416; GF aus dem Aussenumriss der Aussenwände.'},
 mw:{name:'Materialliste Wände',cols:MWCOLS,rows:matWaende,sort:'typ',fuss:()=>'Fläche: Achslänge × lichte Höhe (Geschosshöhe − Decke), ohne Öffnungen. Volumen = Fläche × Schichtstärke.'},
 md:{name:'Materialliste Decken',cols:MDCOLS,rows:matDecken,fuss:()=>'Decke und Bodenplatte über die Geschossfläche (Umriss), ohne Aussparungen und Liftschacht; Bodenaufbau je Raum netto.'},
 mt:{name:'Materialliste Teile',cols:MTCOLS,rows:matTeile,sort:'teil'}};

/* ---------- Zustand (im Projekt gespeichert: Spalten, Sortierung, Filter, eigene Listen) ---------- */
function store(){if(!C.M.listen)C.M.listen={st:{},eigene:[]};const s=C.M.listen;s.st=s.st||{};s.eigene=s.eigene||[];return s}
const eigen=id=>store().eigene.find(e=>e.id===id);
function defOf(id){if(LISTS[id])return LISTS[id];const e=eigen(id);if(!e||!LISTS[e.base])return null;return Object.assign({},LISTS[e.base],{name:e.name,eigen:true,base:e.base})}
function stOf(id){const s=store();let st=s.st[id];const d=defOf(id);if(!d)return null;
 if(!st){st=s.st[id]={order:d.cols.map(c=>c.k),hide:d.cols.filter(c=>c.aus).map(c=>c.k),sort:d.sort?[d.sort,1]:null,f:''}}
 for(const c of d.cols)if(!st.order.includes(c.k))st.order.push(c.k);// neue Spalten späterer Versionen
 return st}
function visCols(id){const d=defOf(id),st=stOf(id);return st.order.map(k=>d.cols.find(c=>c.k===k)).filter(c=>c&&!st.hide.includes(c.k))}
const cmp=(a,b)=>{const na=typeof a==='number',nb=typeof b==='number';if(na&&nb)return a-b;if(a===''||a==null)return 1;if(b===''||b==null)return-1;return String(a).localeCompare(String(b),'de',{numeric:true})};
function rowsOf(id){const d=defOf(id),st=stOf(id);let R=[];try{R=d.rows()}catch(e){console.warn('Liste',id,e);R=[]}const V=visCols(id);
 const f=(st.f||'').trim().toLowerCase();if(f){const parts=f.split(/\s+/);R=R.filter(r=>parts.every(p=>(r.lv&&String(r.lv).toLowerCase()===p)||V.some(c=>String(r.v[c.k]??'').toLowerCase().includes(p))))}
 if(st.sort){const [k,dir]=st.sort;R=R.slice().sort((a,b)=>{const x=a.v[k],y=b.v[k];if(x===''&&y!=='')return 1;if(y===''&&x!=='')return-1;return dir*cmp(x,y)||lvSort(a.lv)-lvSort(b.lv)})}
 else R=R.slice().sort((a,b)=>lvSort(a.lv)-lvSort(b.lv));return R}
const fmtCell=(c,v)=>v===''||v==null?'':c.z&&typeof v==='number'?(c.d?v.toFixed(c.d):String(v)):String(v);
function sums(id,R){const V=visCols(id);if(!V.some(c=>c.s))return null;return V.map((c,i)=>c.s?fmtCell(c,(c.d===3?r3:r2)(R.reduce((s,r)=>s+(typeof r.v[c.k]==='number'?r.v[c.k]:0),0))):i===0?'Total':'')}
function tabelle(id){const V=visCols(id),R=rowsOf(id),S=sums(id,R);return[V.map(c=>c.n),...R.map(r=>V.map(c=>{const v=r.v[c.k];return c.z&&typeof v==='number'?v:fmtCell(c,v)})),...(S?[S.map((s,i)=>V[i].s&&s!==''?+s:s)]:[])]}

/* ---------- Fenster ---------- */
let CUR='tuer',OPEN=false,SPALT=false;
function allIds(){return[...Object.keys(LISTS),...store().eigene.map(e=>e.id)]}
function render(){const p=$('#lsP');if(!p)return;if(!defOf(CUR))CUR='tuer';const d=defOf(CUR),st=stOf(CUR),V=visCols(CUR),R=rowsOf(CUR),S=sums(CUR,R);
 const opts=`<optgroup label="Listen">${Object.entries(LISTS).map(([k,x])=>`<option value="${k}" ${k===CUR?'selected':''}>${esc(x.name)}</option>`).join('')}</optgroup>`+(store().eigene.length?`<optgroup label="Eigene Listen">${store().eigene.map(e=>`<option value="${e.id}" ${e.id===CUR?'selected':''}>${esc(e.name)}</option>`).join('')}</optgroup>`:'');
 const sh=shs(),cs=C.shCur&&C.shCur();
 const spalten=SPALT?`<div class="lssp">${st.order.map((k,i)=>{const c=d.cols.find(q=>q.k===k);if(!c)return'';return`<span class="lsc"><label><input type="checkbox" data-lscol="${k}" ${st.hide.includes(k)?'':'checked'}> ${esc(c.n)}</label><button data-lsmv="${k}:-1" title="nach links">‹</button><button data-lsmv="${k}:1" title="nach rechts">›</button></span>`}).join('')}<button class="ib" data-ls="std">Vorgabe</button></div>`:'';
 p.querySelector('.lsb').innerHTML=`<div class="lsf"><select data-lssel>${opts}</select><input data-lsf placeholder="Filter, z.B. EG oder EI 30" value="${esc(st.f||'')}"><button class="ib${SPALT?' on':''}" data-ls="spalten" title="Spalten ein-/ausblenden und verschieben">Spalten</button>
  <button class="ib" data-ls="eigen" title="Diese Spalten, Sortierung und Filter als eigene Liste speichern">Als eigene Liste speichern</button>${d.eigen?'<button class="ib rot" data-ls="edel">Liste löschen</button>':''}</div>${spalten}
  <div class="lsf">${CUR==='tuer'||CUR==='fenster'||(d.base==='tuer'||d.base==='fenster')?`<button class="ib" data-ls="nr" title="Nummern je Geschoss im Uhrzeigersinn ab Norden (T 0.01, F 0.01 …)">Nummerieren</button>`:''}<button class="ib" data-ls="csv">Export CSV</button><button class="ib" data-ls="xlsx">Export Excel</button><span class="lsr"><select data-lsblatt>${sh.map(S=>`<option value="${S.id}" ${cs===S?'selected':''}>Plan ${esc(S.nr)} ${esc(S.name)}</option>`).join('')}<option value="+">+ neues Planblatt</option></select><button class="ib" data-ls="blatt">Auf Planblatt</button></span></div>
  <table><thead><tr>${V.map(c=>`<th data-lsort="${c.k}" class="${c.z?'n':''}" title="sortieren">${esc(c.n)}${st.sort&&st.sort[0]===c.k?(st.sort[1]>0?' ▲':' ▼'):''}</th>`).join('')}</tr></thead><tbody>
  ${R.map(r=>`<tr data-lsrow="${esc(r.id||'')}" data-lsids="${esc((r.ids||[]).join(' '))}" data-lslv="${esc(r.lv||'')}"${r.sheet?' data-lssheet="1"':''}>${V.map(c=>`<td class="${c.z?'n':''}">${esc(fmtCell(c,r.v[c.k]))}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${V.length||1}" class="leer">Keine Einträge${st.f?' (Filter)':''}.</td></tr>`}</tbody>
  ${S?`<tfoot><tr>${S.map((s,i)=>`<td class="${V[i].z?'n':''}">${esc(s)}</td>`).join('')}</tr></tfoot>`:''}</table>
  <p class="sub">${R.length} Einträge · live aus dem Modell · Zeile anklicken zeigt das Bauteil im Plan.${d.fuss?' '+esc(d.fuss()):''}</p>`}
function oeffnen(id){css();if(id)CUR=id;let p=$('#lsP');if(!p){p=document.createElement('div');p.id='lsP';p.innerHTML='<div class="lsh"><b>Listen</b><button data-ls="x" title="Schliessen">×</button></div><div class="lsb"></div>';$('#view').appendChild(p);
  p.addEventListener('click',klick);p.addEventListener('change',wechsel);p.addEventListener('input',e=>{if(e.target.dataset.lsf!==undefined){stOf(CUR).f=e.target.value;clearTimeout(FT);FT=setTimeout(()=>{render();const i=$('#lsP [data-lsf]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}C.save&&C.save()},250)}});
  p.addEventListener('pointerdown',e=>e.stopPropagation());p.addEventListener('keydown',e=>e.stopPropagation())}
 OPEN=true;render();C.RB&&C.RB.render&&C.RB.render()}
let FT=null;
function schliessen(){const p=$('#lsP');if(p)p.remove();OPEN=false;C.RB&&C.RB.render&&C.RB.render()}
async function klick(e){const b=e.target.closest('[data-ls]'),th=e.target.closest('[data-lsort]'),mv=e.target.closest('[data-lsmv]'),tr=e.target.closest('[data-lsrow]');
 if(b){const a=b.dataset.ls,st=stOf(CUR);
  if(a==='x')return schliessen();if(a==='spalten'){SPALT=!SPALT;return render()}
  if(a==='std'){delete store().st[CUR];if(eigen(CUR)){const e=eigen(CUR);store().st[CUR]=JSON.parse(JSON.stringify(e.vorlage||stOf(e.base)))}C.save&&C.save();return render()}
  if(a==='nr'){const k=(defOf(CUR).base||CUR)==='tuer'?'tuer':'fenster';const n=C.numberAll(k);C.commit();C.say(n+(k==='tuer'?' Türen':' Fenster')+' nummeriert.');return render()}if(a==='csv')return exportCsv();if(a==='xlsx')return exportXlsx();if(a==='blatt')return aufsBlatt($('#lsP [data-lsblatt]').value);
  if(a==='eigen'){const d=defOf(CUR),n=await C.frage('Name der eigenen Liste:',{wert:d.name.replace(/ \(.*\)$/,'')+' '+(store().eigene.length+1),ok:'Anlegen'});/* mod:artif */if(!n)return;const id='E'+Date.now().toString(36);
   const base=d.eigen?d.base:CUR;store().eigene.push({id,name:n.trim(),base,vorlage:JSON.parse(JSON.stringify(st))});store().st[id]=JSON.parse(JSON.stringify(st));CUR=id;C.commit();render();C.say('Eigene Liste «'+n.trim()+'» gespeichert (Spalten, Sortierung, Filter). Sie steht im Projekt und in der Auswahl oben.');return}
  if(a==='edel'){const e=eigen(CUR);if(!e)return;store().eigene=store().eigene.filter(x=>x!==e);delete store().st[CUR];for(const S of shs())if(S.ltabs)S.ltabs=S.ltabs.filter(t=>t.l!==e.id);CUR=e.base;C.commit();render();C.say('Eigene Liste «'+e.name+'» gelöscht.');return}
  return}
 if(th){const st=stOf(CUR),k=th.dataset.lsort;st.sort=st.sort&&st.sort[0]===k?(st.sort[1]>0?[k,-1]:null):[k,1];C.save&&C.save();return render()}
 if(mv){const [k,dd]=mv.dataset.lsmv.split(':'),st=stOf(CUR),i=st.order.indexOf(k),j=i+ +dd;if(j<0||j>=st.order.length)return;st.order.splice(i,1);st.order.splice(j,0,k);C.save&&C.save();return render()}
 if(tr)return zeigen(tr)}
function wechsel(e){const t=e.target;if(t.dataset.lssel!==undefined){CUR=t.value;return render()}
 if(t.dataset.lscol){const st=stOf(CUR),k=t.dataset.lscol;st.hide=t.checked?st.hide.filter(x=>x!==k):[...st.hide,k];if(!visCols(CUR).length){st.hide=st.hide.filter(x=>x!==k);t.checked=true;C.say('Mindestens eine Spalte bleibt sichtbar.')}C.save&&C.save();render()}}

/* ---------- Zeile → Bauteil im Plan ---------- */
function mitte(el,id){const k=C.kindOf(id);if(k==='room')return C.centroid?C.centroid(el.poly):el.poly[0];if(k==='open'){const w=C.M.walls.find(x=>x.id===el.wall);return w?C.pt(C.info(w),el.t,0):null}
 if(k==='wall')return[(el.a[0]+el.b[0])/2,(el.a[1]+el.b[1])/2];if(el.p)return el.p;if(el.a&&el.b)return[(el.a[0]+el.b[0])/2,(el.a[1]+el.b[1])/2];if(el.poly)return el.poly[0];if(el.a)return el.a;return null}
function zielen(c){if(!c||!C.pv)return;const sv=C.svg,P=$('#lsP'),r=sv.getBoundingClientRect(),pr=P?P.getBoundingClientRect():null;const tx=((pr&&pr.left>r.left+200?pr.left:r.right)-r.left)/2,ty=r.height/2;
 const s=C.pv.s;const p=C.W2S(c);C.pv.cx+=(p[0]-tx)/s;C.pv.cy-=(p[1]-ty)/s}
function zeigen(tr){const id=tr.dataset.lsrow,ids=tr.dataset.lsids.split(' ').filter(i=>i&&C.findAny(i)),lv=tr.dataset.lslv;
 [...tr.parentNode.children].forEach(x=>x.classList.toggle('on',x===tr));
 if(tr.dataset.lssheet){C.M.curSheet=id;if(C.LPV)C.LPV.fit=false;C.LSEL=null;setView('layout');C.renderProps();C.pbUI&&C.pbUI();C.say('Planblatt geöffnet.');return}
 const el=id&&C.findAny(id);
 if(lv&&C.lvOf(lv)){if(C.viewMode!=='plan')setView('plan');if(C.M.cur!==lv)(C.setLevel?C.setLevel(lv):(C.M.cur=lv))}
 if(el){C.hl=new Set();C.select(id);zielen(mitte(el,id));C.renderPlan();C.say((C.kindOf(id)==='room'?el.name:C.kindOf(id)==='open'?C.on(el):id)+' im Plan gezeigt ('+lvName(lv)+').');return}
 if(ids.length){C.sel=null;C.hl=new Set(ids);const e0=C.findAny(ids[0]);zielen(e0&&mitte(e0,ids[0]));C.refresh(false);C.renderPlan();C.say(ids.length+' Bauteile im Plan markiert ('+lvName(lv)+').');return}
 if(lv){C.select(null);C.say(lvName(lv)+' im Plan.')}}

/* ---------- Export ---------- */
const fname=e=>((C.pkGet&&C.pkGet().projnr)||'projekt')+'_'+defOf(CUR).name.toLowerCase().replace(/\(.*?\)/g,'').trim().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^a-z0-9]+/g,'-')+'.'+e;
function csvText(id){const q=s=>{s=typeof s==='number'?String(s).replace('.',','):String(s??'');return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};return '﻿'+tabelle(id).map(r=>r.map(q).join(';')).join('\r\n')}
async function exportCsv(){if(await C.dl(fname('csv'),csvText(CUR),'text/csv'))C.say(defOf(CUR).name+' als CSV gespeichert (Excel: Semikolon).')}
async function exportXlsx(){try{const X=await import(XLSX),T=tabelle(CUR),ws=X.utils.aoa_to_sheet(T);ws['!cols']=T[0].map((h,i)=>({wch:Math.min(40,Math.max(6,...T.map(r=>String(r[i]??'').length))+1)}));
  const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,defOf(CUR).name.replace(/[\\/?*[\]:]/g,'').slice(0,31));const buf=X.write(wb,{type:'array',bookType:'xlsx'}),mt='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if(await C.dl(fname('xlsx'),new Blob([buf],{type:mt}),mt))C.say(defOf(CUR).name+' als Excel-Datei gespeichert.')}
 catch(e){C.say('Excel-Export hier nicht möglich (Bibliothek nicht erreichbar) – stattdessen CSV gespeichert.');exportCsv()}}

/* ---------- Tabelle auf dem Planblatt ---------- */
// S.ltabs=[{l:listId,x,y}] in mm (linke obere Ecke); zeigt die Liste mit den sichtbaren Spalten, Sortierung und Filter.
function aufsBlatt(sid){let S=shs().find(q=>q.id===sid);if(!S||sid==='+'){S=C.newSheet('A3');S.name=defOf(CUR).name}
 S.ltabs=S.ltabs||[];const n=S.ltabs.length;S.ltabs.push({l:CUR,x:30+n*8,y:22+n*8});C.M.curSheet=S.id;if(C.LPV)C.LPV.fit=false;C.LSEL=null;C.commit();setView('layout');C.renderProps();C.pbUI&&C.pbUI();
 C.say(defOf(CUR).name+' als Tabelle auf Plan '+S.nr+' gelegt. Ziehen verschiebt sie; rechts beim Blatt entfernen.')}
const FS=2.2,RH=4.4;
function tabGeo(id){const V=visCols(id),R=rowsOf(id),S=sums(id,R),T=[V.map(c=>c.n),...R.map(r=>V.map(c=>fmtCell(c,r.v[c.k]))),...(S?[S]:[])];
 const w=V.map((c,i)=>Math.min(80,Math.max(8,...T.map((r,j)=>String(r[i]).length*FS*(j===0?.64:.58)+3))));return{V,T,w,W:w.reduce((a,b)=>a+b,0),S:!!S}}
function tabSvg(S,t,i,exp,Wp,Hp){const d=defOf(t.l);if(!d)return'';const G=tabGeo(t.l),F=C.FONT,x0=t.x,y0=t.y;
 const max=Math.max(2,Math.floor((Hp-12-y0-8)/RH)-1);let T=G.T,cut=0;if(T.length>max){cut=T.length-max;T=T.slice(0,max)}
 const tx=(x,y,s,o='')=>`<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${FS}" font-family="${F}" ${o}>${esc(s)}</text>`,Ln=(a,b,c,e,w)=>`<line x1="${a.toFixed(2)}" y1="${b.toFixed(2)}" x2="${c.toFixed(2)}" y2="${e.toFixed(2)}" stroke="#111" stroke-width="${w}"/>`;
 const h=T.length*RH;let o=`<g data-lstab="${i}"><rect x="${x0}" y="${y0}" width="${G.W.toFixed(2)}" height="${h.toFixed(2)}" fill="#fff" stroke="#111" stroke-width=".35"${exp?'':' style="cursor:move"'}/>`+tx(x0,y0-2.2,d.name,'font-size="3.2" font-weight="700"');
 T.forEach((r,j)=>{const y=y0+j*RH,last=G.S&&!cut&&j===T.length-1;if(j)o+=Ln(x0,y,x0+G.W,y,j===1||last?.25:.1);let x=x0;r.forEach((s,k)=>{const c=G.V[k];o+=c.z&&j?tx(x+G.w[k]-1.2,y+RH*.72,s,`text-anchor="end"${last?' font-weight="700"':''}`):tx(x+1.2,y+RH*.72,s,j===0||last?'font-weight="700"':'');x+=G.w[k]})});
 let x=x0;G.w.slice(0,-1).forEach(wd=>{x+=wd;o+=Ln(x,y0,x,y0+h,.1)});
 if(cut)o+=tx(x0,y0+h+3.2,'… '+cut+' weitere Zeilen (Filter oder Spalten anpassen, oder grösseres Blatt)','fill="#666"');
 if((d.base||t.l)==='az'&&d.fuss){const L=d.fuss().split(' · ');L.forEach((z,j)=>{o+=tx(x0,y0+h+(cut?7:3.4)+j*3.2,z,j?'':'font-weight="700"')})}
 if(!exp&&LT&&LT.S===S&&LT.i===i)o+=`<rect x="${x0-1.5}" y="${y0-6}" width="${(G.W+3).toFixed(2)}" height="${(h+7.5).toFixed(2)}" fill="none" stroke="#0a84ff" stroke-dasharray="3 2" stroke-width=".5" pointer-events="none"/>`;
 return o+'</g>'}
H.paper.push((S,exp,W,Hh)=>(S.ltabs||[]).map((t,i)=>tabSvg(S,t,i,exp,W,Hh)).join(''));
H.sheetProps.push(S=>{const L=S.ltabs||[];return`<p class="sub" style="margin-top:10px"><b>Listen auf dem Blatt</b></p>`+(L.length?L.map((t,i)=>{const d=defOf(t.l);return`<div class="lsbl"><span>${esc(d?d.name:'(gelöscht)')}</span><button class="ib" data-lsp="open:${i}" title="Liste öffnen (Spalten, Filter)">Liste</button><button class="ib rot" data-lsp="del:${i}">Entfernen</button></div>`}).join(''):'<p class="sub">Keine. Register Ausgabe › Listen › «Auf Planblatt».</p>')});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lsp]');if(!b)return;const S=C.shCur&&C.shCur();if(!S||!S.ltabs)return;const [a,i]=b.dataset.lsp.split(':'),t=S.ltabs[+i];if(!t)return;
 if(a==='del'){S.ltabs.splice(+i,1);if(!S.ltabs.length)delete S.ltabs;LT=null;C.commit();C.renderProps();C.say('Liste vom Blatt genommen.')}else if(a==='open')oeffnen(t.l)});
// Ziehen auf dem Blatt: vor dem Kern abfangen (Elternelement, Capture)
let LT=null;
{const host=$('#plan');
 host.addEventListener('pointerdown',e=>{if(C.viewMode!=='layout'||e.button!==0||C.tool==='wolke')return;const g=e.target.closest&&e.target.closest('[data-lstab]'),S=C.shCur&&C.shCur();if(!g||!S||!S.ltabs)return;
  e.stopPropagation();e.preventDefault();const i=+g.dataset.lstab,t=S.ltabs[i];if(!t)return;LT={S,i,t,p0:C.lmm(e),x0:t.x,y0:t.y,moved:false};C.LSEL=null;try{C.svg.setPointerCapture(e.pointerId)}catch(_){}C.renderPlan();C.renderProps()},true);
 host.addEventListener('pointermove',e=>{if(!LT||!LT.p0||C.viewMode!=='layout')return;e.stopPropagation();const p=C.lmm(e);LT.t.x=Math.round(LT.x0+p[0]-LT.p0[0]);LT.t.y=Math.round(LT.y0+p[1]-LT.p0[1]);LT.moved=true;C.renderPlan()},true);
 host.addEventListener('pointerup',e=>{if(!LT||!LT.p0||C.viewMode!=='layout')return;e.stopPropagation();const m=LT.moved;LT.p0=null;if(m)C.commit();else C.renderPlan()},true);}

/* ---------- Leiste, Befehle, Aktualisierung ---------- */
if(C.RB)C.RB.extra.push(()=>({tab:'Ausgabe',group:'Listen',icon:'<path d="M4 4h16v16H4z"/><path d="M4 9h16M4 14h16M10 4v16"/>',label:'Listen',title:'Tür-, Fenster-, Raum-, Plan-, AZ-, GF-Liste und Materiallisten: Spalten wählen, sortieren, filtern, Export CSV/Excel, aufs Planblatt',run(){OPEN?schliessen():oeffnen()},on:()=>OPEN}));
let RV=-1;H.refresh.push(()=>{if(OPEN&&RV!==C.VER&&$('#lsP')){RV=C.VER;const a=document.activeElement;if(!(a&&a.closest&&a.closest('#lsP')&&a.matches('input,select')))render()}});
const KEYS={'tür':'tuer','tuer':'tuer','fenster':'fenster','raum':'raum','plan':'plan','az':'az','gf':'gf','geschossflächen':'gf','material wände':'mw','material decken':'md','material teile':'mt','materialliste wände':'mw','materialliste decken':'md','materialliste teile':'mt','wände':'mw','decken':'md','teile':'mt'};
H.commands.push(s=>{if(/^listen$/.test(s)){oeffnen();return'Listen geöffnet: oben die Liste wählen.'}
 let m=s.match(/^(raum|az|gf|geschossflächen)[- ]?liste$/);if(m){oeffnen(KEYS[m[1]]);return LISTS[KEYS[m[1]]].name+' geöffnet.'}
 m=s.match(/^materialliste(?:\s+(wände|waende|decken|teile))?$/);if(m){const k=m[1]?KEYS[m[1].replace('waende','wände')]:'mw';oeffnen(k);return LISTS[k].name+' geöffnet.'}
 m=s.match(/^liste\s+(.+)$/);if(m){const k=KEYS[m[1]]||Object.keys(LISTS).find(q=>LISTS[q].name.toLowerCase().startsWith(m[1]));const e=store().eigene.find(x=>x.name.toLowerCase()===m[1]);if(e){oeffnen(e.id);return'Liste «'+e.name+'» geöffnet.'}if(k){oeffnen(k);return LISTS[k].name+' geöffnet.'}}});
C.TOOLDEFS&&C.TOOLDEFS.push({name:'liste_lesen',description:'Liest eine Liste aus dem Modell als Tabelle (tuer, fenster, raum, plan, az, gf, mw = Material Wände, md = Material Decken, mt = Material Teile).',inputSchema:{type:'object',properties:{liste:{enum:Object.keys(LISTS)}},required:['liste']},
 execute(a){const k=LISTS[a.liste]?a.liste:'raum';const T=tabelle(k);return T.map(r=>r.join(' | ')).join('\n')}});

/* ---------- Aussehen ---------- */
let CSS=false;function css(){if(CSS)return;CSS=true;const s=document.createElement('style');s.textContent=`
#lsP{position:absolute;top:10px;right:10px;bottom:10px;width:min(760px,calc(100% - 20px));background:#fff;border:1px solid var(--rand,#ddd);border-radius:12px;box-shadow:0 6px 24px #0002;z-index:6;display:flex;flex-direction:column;font-size:13px}
#lsP .lsh{display:flex;align-items:center;padding:8px 12px;border-bottom:1px solid #e5e7eb}#lsP .lsh button{margin-left:auto;border:0;background:none;font-size:18px;cursor:pointer}
#lsP .lsb{overflow:auto;padding:8px 12px;flex:1}#lsP .lsf{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px}#lsP .lsf input{flex:1;min-width:140px;padding:4px 6px}#lsP .lsf select{padding:3px 4px}
#lsP .lsr{margin-left:auto;display:flex;gap:6px;align-items:center}#lsP .lsr select{max-width:200px}
#lsP .lssp{display:flex;flex-wrap:wrap;gap:4px 8px;border:1px solid #eee;border-radius:8px;padding:6px 8px;margin-bottom:6px;font-size:12px}#lsP .lsc{display:inline-flex;align-items:center;gap:2px;background:#f6f7f9;border-radius:6px;padding:1px 4px}
#lsP .lsc button{border:0;background:none;cursor:pointer;padding:0 3px;color:#555}#lsP .lsc input{margin:0 2px 0 0}
#lsP table{width:100%;border-collapse:collapse}#lsP td,#lsP th{padding:3px 5px;border-bottom:1px solid #eee;text-align:left;white-space:nowrap}#lsP th{color:#555;font-size:12px;cursor:pointer;user-select:none;position:sticky;top:-8px;background:#fff}
#lsP th:hover{color:#0a84ff}#lsP .n{text-align:right}#lsP tbody tr{cursor:pointer}#lsP tbody tr:hover td{background:#f3f8ff}#lsP tbody tr.on td{background:#dbeafe}#lsP tfoot td{font-weight:700;border-top:1.5px solid #333}#lsP td.leer{color:#888;cursor:default}
#lsP .sub{color:#666;font-size:12px;margin:6px 0 0}
.lsbl{display:flex;gap:6px;align-items:center;font-size:12px;margin:2px 0}.lsbl span{flex:1}.lsbl .ib{flex:none;padding:1px 8px}
`;document.head.appendChild(s)}
C.listen={LISTS,oeffnen,schliessen,tabelle,rowsOf,visCols,csvText,aufsBlatt,get cur(){return CUR}};
