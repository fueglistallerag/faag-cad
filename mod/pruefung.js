// mod:pruefung – Regelprüfung im CAD (ohne Solibri): BNO-Grundmasse, BauV AG/IVHB, VKF-Brandschutz, SIA 500, Wohnhygiene.
// Meldungen gehen über HOOKS.checks in die Liste rechts «Prüfung» (4. Feld = Quelle). Die Liste wird hier mit Filter,
// Quelle und Bericht neu dargestellt; ein Klick führt wie bisher zum Bauteil (Kern-Klick über data-i).
// Grundlagen (Stand 13.12.2026): «BNO-Regeltabellen (Remetschwil, Berikon, Widen, Rudolfstetten).json»,
// «brandschutz-regeln-cad.json» / «Brandschutzregeln CAD - Übersicht.md» (Büro, X:\4 Admin\Brandschutzunterlagen).
const C=window.CAD;

/* ---------- Regeln als Daten ---------- */
export const BNO={
 remetschwil_alt:{gemeinde:'Remetschwil (BNO 2002)',bfs:4039,par:'BNO Remetschwil 2002',hinweis:'gilt für Gesuche vor Inkrafttreten der revidierten BNO',zonen:{
  DS:{name:'Dorfzone Sennhof',vg:2,az:.3,gebaeudehoehe:6.5,firsthoehe:11,ga_klein:4,ga_gross:8,gebaeudelaenge:25,kniestock_max:.8,dach:{min:35,max:40}}}},
 remetschwil_neu:{gemeinde:'Remetschwil (rev. BNO, Entwurf)',bfs:4039,par:'Rev. BNO Remetschwil § 8',hinweis:'öffentliche Auflage 2026, noch nicht genehmigt',zonen:{
  D:{name:'Dorfzone',vg:2,az:null,gesamthoehe:14,ga_klein:4,gebaeudelaenge:40,kniestock_max:1.2,dach:{min:35,max:40}},
  L:{name:'Wohnzone locker',vg:2,az:.35,gesamthoehe:10.5,ga_klein:4,ga_gross:8,gebaeudelaenge:25},
  W2:{name:'Wohnzone 2',vg:2,az:.5,gesamthoehe:10.5,ga_klein:4,ga_gross:8,gebaeudelaenge:32},
  W3:{name:'Wohnzone 3',vg:3,az:.8,gesamthoehe:14,ga_klein:4,ga_gross:10,gebaeudelaenge:40},
  WA3:{name:'Wohn- und Arbeitszone 3',vg:3,az:.8,gesamthoehe:14,ga_klein:4,ga_gross:10},
  A:{name:'Arbeitszone',vg:3,az:null,gesamthoehe:14,ga_klein:4},
  OeBA:{name:'Zone für öffentliche Bauten',vg:3,az:null,gesamthoehe:14,ga_klein:4}}},
 berikon:{gemeinde:'Berikon',bfs:4062,par:'BNO Berikon § 8',azpar:'BNO Berikon § 24',zonen:{
  D:{name:'Dorfzone',vg:2,az:.55,gesamthoehe:14.7,ga_klein:5,ga_gross:5,gebaeudelaenge:30,unsicher:'AZ 0.55/0.45 und zwei Höhen je nach Fall'},
  L:{name:'Wohnzone locker',vg:2,az:.35,gesamthoehe:10,ga_klein:4,ga_gross:8,gebaeudelaenge:25},
  W2:{name:'Wohnzone 2',vg:2,az:.4,gesamthoehe:10,ga_klein:4,ga_gross:8,gebaeudelaenge:30},
  W3:{name:'Wohnzone 3',vg:3,az:.5,gesamthoehe:14,gesamthoehe_flach:12,ga_klein:5,ga_gross:10,gebaeudelaenge:40},
  WG:{name:'Wohn- und Gewerbezone',vg:3,az:.5,gesamthoehe:14,ga_klein:5,ga_gross:10,gebaeudelaenge:40},
  K:{name:'Kernzone',vg:4,az:.65,gesamthoehe:17,ga_klein:4}}},
 widen:{gemeinde:'Widen',bfs:4081,par:'BNO Widen § 8',hinweis:'BNO Juni 2014, ohne Höhen (es gilt der Kanton)',zonen:{
  D:{name:'Dorfkernzone',vg:2,az:.55,ga_klein:5},Z:{name:'Zentrumszone',vg:3,az:.6,ga_klein:5},
  W1:{name:'Wohnzone 1',vg:1,az:.4,ga_klein:5},W2:{name:'Wohnzone 2',vg:2,az:.45,ga_klein:5},
  W3:{name:'Wohnzone 3',vg:3,az:.55,ga_klein:7},WG2:{name:'Wohn- und Gewerbezone 2',vg:2,az:.45,ga_klein:5}}},
 rudolfstetten:{gemeinde:'Rudolfstetten-Friedlisberg',bfs:4075,par:'BNO Rudolfstetten-Friedlisberg § 3.1',hinweis:'neue BNO, vom Regierungsrat genehmigt am 21.10.2026',zonen:{
  Z:{name:'Zentrumszone',vg:4,az:.9,fassadenhoehe:14,gesamthoehe:17.5,gesamthoehe_flach:16.5,ga_klein:5},
  E2:{name:'Einfamilienhauszone 2',vg:2,az:.4,fassadenhoehe:8,gesamthoehe:12,gesamthoehe_flach:10.5,ga_klein:5},
  M3:{name:'Mehrfamilienhauszone 3',vg:3,az:.7,fassadenhoehe:11,gesamthoehe:16,gesamthoehe_flach:14.5,ga_klein:6},
  M5:{name:'Mehrfamilienhauszone 5',vg:5,az:.9,gesamthoehe:19.2,ga_klein:8},
  KF:{name:'Kernzone Friedlisberg',vg:2,az:.5,fassadenhoehe:7.4,gesamthoehe:12.8,gebaeudelaenge:25,ga_klein:5,dach:{min:35,max:45}}}}
};
// VKF-Brandschutz (Auszug aus brandschutz-regeln-cad.json, Wohnbau)
export const VKF={
 FW:{'2015':{q:'VKF BSR 16-15 Z. 2.3, 2.4 (AH Wohnbauten Ziff. 7.2–7.4.4)',ein:35,wohn:35},'2026':{q:'BSV 2026 E Art. 76, 77, 178–185',ein:35,wohn:50}},
 BR:{'2015':{q:'VKF BSR 16-15 Z. 2.4.5, 3.2.3 (AH Wohnbauten Ziff. 7.3.5)',kor:1.2,tuer:.9},'2026':{q:'BSV 2026 E Art. 80, 81, 179',kor:1.2,tuer:.8}},
 TR:{'2015':{q:'VKF BSR 16-15 Z. 2.4.5, 3.2.2 (AH Wohnbauten Ziff. 7.4.2)',gerade:1.2,klein:.9},'2026':{q:'BSV 2026 E Art. 187',gerade:1.2,klein:.9}},
 BA:{'2015':'VKF BSR 15-15 (AH Wohnbauten Ziff. 6.4)','2026':'BSV 2026 E Brandabschnitte'},
 WB:{'2015':'VKF AH Wohnbauten Ziff. 6.3.2; AH 1000-15','2026':'BSV 2026 E Art. 442–445'},
 ZF:'VKF BSR 15-15 (Stand 2017) Z. 3.2.3, 3.3.1, 3.4, 3.7.1, 3.7.3; BSR 10-15 «Einliegerwohnung» (AH Wohnbauten Ziff. 2.3, 6.3, 6.4)',
 KA:'BSV 2026 E Art. 502; BSR 15-15 Z. 3.6.4',FE:'VKF BSR 24-15 Z. 3.3 (AH Wohnbauten Ziff. 10.2.1)',GH:'VKF BSR 14-15 Z. 3.2 (AH Wohnbauten Ziff. 4.2.2)'
};
const DEF={gem:'berikon',zone:'W2',parz:'',ter:'',typ:'efh',reg:'2015',hf:true};
const Q={UG:'BauV AG § 23; IVHB Ziff. 6.2',DG:'BauV AG § 24; IVHB Ziff. 5.3',VG:'IVHB Ziff. 6.1',H1:'IVHB Ziff. 5.1',H2:'IVHB Ziff. 5.2',GL:'IVHB Ziff. 4.1',GA:'IVHB Ziff. 7.1',
 AZ:'Büroregel AW max. 35 cm, Treppenlauf/Luftraum nicht anrechenbar',RH:'BauV AG, Wohnhygiene (lichte Höhe Wohnräume)',
 S5T:'SIA 500 (Türen, lichte Breite 80 cm)',S5S:'SIA 500 (Schwellen max. 25 mm)',S5L:'SIA 500 (hindernisfreie Erschliessung)'};

/* ---------- Hilfen ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const f2=x=>(+x).toFixed(2),cm=x=>Math.round(x*100);
/* Gebäudeart (Christian 25.12.2026: «911 ist ein ZFH, Handlauf erst ab MFH»): von Hand gewählt, sonst aus Wohnungszahl, Projektdaten oder Küchen im Modell.
   typ = Auswahl «bis 2 Wohnungen» / Mehrfamilienhaus (Brandschutz); mfh = Mehrfamilienhaus nach BauV AG § 18 (vier und mehr Wohneinheiten),
   erst dort gilt SIA 500 (BauV § 37) und der Handlauf auf beiden Seiten. */
C.gebArt=()=>{const M=C.M,pr=M.pruef||{},be=M.nw&&M.nw.be,w=parseFloat(String(be&&be.whg||'').replace(',','.')),n0=isFinite(w)?w:null,pk=C.pkGet?C.pkGet():{},
  tx=[pk.projekt,pk.art,pk.gebaeudeart].filter(Boolean).join(' '),kue=(M.rooms||[]).filter(r=>/küche|kochen/i.test(r.name||'')).length;
 const txM=/\bMFH\b|mehrfamilien/i.test(tx),txE=/\b(EFH|DEFH|ZFH|REFH|RFH)\b|(ein|zwei)[- ]?familien|doppel/i.test(tx);
 const whg=n0!=null?n0:txE&&!txM?(/\bZFH\b|zwei[- ]?familien/i.test(tx)?2:null):(kue||null);
 const a=n0!=null?{typ:n0>=3?'mfh':'efh',mfh:n0>=4,q:n0+' Wohnungen'}:txM?{typ:'mfh',mfh:true,q:'MFH (Projektdaten)'}:txE?{typ:'efh',mfh:false,q:(whg===2?'ZFH':'EFH')+' (Projektdaten)'}:{typ:kue>=3?'mfh':'efh',mfh:kue>=4,q:kue+' Wohnungen im Modell'};
 if(!pr.typ)return{...a,whg};
 return{typ:pr.typ,mfh:pr.typ==='mfh'&&(n0==null||n0>=4),q:pr.typ==='mfh'?'Mehrfamilienhaus':'kein MFH',whg}};
C.sia500=()=>C.gebArt().mfh&&(C.M.pruef||{}).hf!==false;
const P=()=>{const M=C.M;if(!M.pruef)M.pruef={};const p=Object.assign({},DEF,M.pruef);if(!M.pruef.typ)p.typ=C.gebArt().typ;return p};
const zoneOf=p=>{const g=BNO[p.gem];return g&&g.zonen[p.zone]?{g,z:g.zonen[p.zone]}:null};
const isAW=w=>C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm');
const segDist=(p,a,b)=>{const ab=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),ab)/(dot(ab,ab)||1)));return len(sub(p,add(a,mul(ab,t))))};
const num=v=>v===''||v==null||isNaN(+v)?null:+v;
// Gelände: von Hand (Einstellungen) oder vom Team «gelaende» (M.site / M.gelaende), falls vorhanden
function terrain(p){const v=num(p.ter);if(v!=null)return{z:v,q:'von Hand'};const M=C.M,s=M.site||M.gelaende||M.terrain;if(s){const z=num(s.mittel??s.terrainMittel??s.ter??s.z);if(z!=null)return{z,q:'Gelände'}}
 /* mod:bnoregeln Terrain aus der Situation (Mittel an der Fassadenlinie, BauV § 23): vorher stand «Terrain fehlt», obwohl es geladen war */
 try{const E=C.GEL,H=E&&E.hoehen&&E.hoehen();if(H&&H.src){const F=E.footHull(),z=F.map((a,i)=>{const b=F[(i+1)%F.length];return[E.tMass([(a[0]+b[0])/2,(a[1]+b[1])/2]),Math.hypot(b[0]-a[0],b[1]-a[1])]}),L=z.reduce((n,q)=>n+q[1],0);if(L>0)return{z:z.reduce((n,q)=>n+q[0]*q[1],0)/L,q:'Gelände',gel:H}}}catch(e){}return null}
function parcel(){const M=C.M,s=M.site||M.parzelle||{};const c=[s.parz,s.poly,s.parzelle&&s.parzelle.poly,s.parzelle,s.grenze,M.parzelle&&M.parzelle.poly];for(const x of c)if(Array.isArray(x)&&x.length>=3&&Array.isArray(x[0]))return x;/* Parzelle aus Situation/Geometerplan (gleiche Quelle wie der Grenzabstand dort) */try{const g=C.GEL&&C.GEL.G();if(g&&g.parz&&g.parz.length>=3)return g.parz}catch(e){}return null}
const isDG=l=>/dach|attika|^dg/i.test(l.id+' '+l.name);
function levelKind(l,t){if(isDG(l))return'DG';if(t)return(l.z+l.h)-t.z<=0.80?'UG':'VG';return l.z<-0.01?'UG':'VG'}
const anyId=lv=>{const w=C.M.walls.find(x=>x.lv===lv);return w?w.id:'lv:'+lv};
function outline(lvs){const pts=[];C.M.walls.filter(w=>lvs.includes(w.lv)).forEach(w=>C.wallPieces(w,(i,p)=>p.forEach(q=>pts.push(q))));return pts}
// anrechenbare Geschossfläche eines Geschosses: Räume netto + Wände (Aussenwand höchstens 35 cm ab Innenkante) – Treppenlauf – Luftraum
function agf(lv){const M=C.M,J=C.J;let rooms=0,luft=0,schacht=0;
 for(const r of M.rooms.filter(r=>r.lv===lv)){const A=Math.abs(C.polyArea(r.poly));if(/luftraum|galerie.?luft/i.test(r.name))luft+=A;else if(/schacht/i.test(r.name)&&A>=1)schacht+=A;else rooms+=A}
 let walls=0;M.walls.filter(w=>w.lv===lv).forEach(w=>{const I=C.infC.get(w.id),E=J.get(w.id);if(!I||!E)return;let a=0;I.ly.forEach((l,i)=>{const s0=(E[0].lay[i][0]+E[0].lay[i][1])/2,s1=(E[1].lay[i][0]+E[1].lay[i][1])/2;a+=Math.max(0,s1-s0)*l[1]});walls+=isAW(w)&&I.T>.35?a*.35/I.T:a});
 let trep=0;M.stairs.filter(s=>s.lv===lv).forEach(s=>{const c=C.stairCalc(s);trep+=s.w*c.L});
 return{rooms,walls,trep,luft,schacht,A:Math.max(0,rooms+walls-trep)}}

/* ---------- Prüfung ---------- */
export function pruefen(){const M=C.M,p=P(),out=[],add_=(s,t,id,q)=>out.push([s,t,id||null,q||'']);C.joints();
 const Z=zoneOf(p),t=terrain(p),lvs=M.levels.slice().sort((a,b)=>a.z-b.z),kind=new Map(lvs.map(l=>[l.id,levelKind(l,t)])),mfh=p.typ==='mfh',reg=p.reg==='2026'?'2026':'2015';
 const bq=(Z&&Z.g.par)||'BNO',zn=Z?Z.g.gemeinde+' '+p.zone:'';
 if(!Z)add_('i','Gemeinde und Zone fehlen: Grundlagen oben einstellen, dann werden die BNO-Werte geprüft.',null,'BNO');
 else{if(Z.g.hinweis)add_('i',`${Z.g.gemeinde}: ${Z.g.hinweis}.`,null,bq);if(Z.z.unsicher)add_('i',`Zone ${p.zone}: ${Z.z.unsicher} – im Original prüfen.`,null,bq)}
 // Untergeschoss / Vollgeschosse
 if(!t)add_('i','Kein Terrain erfasst: Untergeschoss und Höhen nur angenähert (Geschosse unter ±0.00 gelten als UG). Terrain mittel in den Grundlagen eintragen.',null,Q.UG);
 for(const l of lvs){if(!t)continue;const ue=(l.z+l.h)-t.z;if(l.z<-0.01&&kind.get(l.id)==='VG')add_('w',`${l.name}: OK FB darüber liegt im Mittel ${f2(ue)} m über dem Terrain (> 0.80 m) – zählt als Vollgeschoss.`,anyId(l.id),Q.UG);
  else if(kind.get(l.id)==='UG')add_('i',`${l.name}: Untergeschoss (OK FB darüber ${f2(ue)} m über Terrain, ≤ 0.80 m).`,anyId(l.id),Q.UG)}
 const vg=lvs.filter(l=>kind.get(l.id)==='VG');
 if(Z&&Z.z.vg!=null){if(vg.length>Z.z.vg)add_('f',`${vg.length} Vollgeschosse, zulässig ${Z.z.vg} (${zn}).`,anyId(vg[vg.length-1].id),bq+'; '+Q.VG);else add_('i',`${vg.length} Vollgeschoss${vg.length===1?'':'e'}, zulässig ${Z.z.vg}.`,null,bq+'; '+Q.VG)}
 // Dach: Neigung und Kniestock
 const RG=C.roofGeo(),R=M.roof,top=lvs[lvs.length-1];
 if(RG&&RG.typ==='sattel'){const ng=+R.neig||35;if(ng>45)add_('f',`Dachneigung ${ng}° über 45° – Dachraum zählt nicht mehr als Dachgeschoss.`,'DACH',Q.DG);
  if(Z&&Z.z.dach){if(ng<Z.z.dach.min||ng>Z.z.dach.max)add_('f',`Dachneigung ${ng}°, BNO verlangt ${Z.z.dach.min}–${Z.z.dach.max}° (${zn}).`,'DACH',bq)}
  const e=RG.e,fz=RG.X?RG.zAt(e[0],e[1]):RG.zAt(e[0],e[1]),kn=fz-(R.dg?top.z:top.z+top.h)/* mod:dach3d Dachgeschoss: ab OK Boden */,kr=C.bnor?C.bnor.regel('kniestock'):null/* mod:bnoregeln */,km=Z&&Z.z.kniestock_max!=null?Z.z.kniestock_max:kr&&kr.wert!=null?kr.wert:1.2,kq=Z&&Z.z.kniestock_max!=null?bq+'; '+Q.DG:kr&&(kr.herkunft==='BNO'||kr.herkunft==='HAND')?C.bnor.quelle(kr)+'; '+Q.DG:Q.DG;
  if(kn>km+0.005)add_('f',`Kniestock ${f2(kn)} m über ${f2(km)} m (OK Dachgeschossboden bis Fassadenflucht/OK Dach).`,'DACH',kq);else add_('i',`Kniestock ${f2(kn)} m (max. ${f2(km)} m).`,'DACH',kq)}
 // Höhen
 const zTop=RG?RG.zTop:(top?top.z+top.h:0),zF=RG?(RG.typ==='flach'?RG.zTop:RG.zAt(RG.e[0],RG.e[1])):zTop;
 if(Z){const gB=Z.z.gesamthoehe!=null&&C.bnor?C.bnor.gh(Z.z.gesamthoehe,Z.z.gesamthoehe_flach):null/* mod:bnoregeln Flachdach, Hangabzug */,gh=gB?gB.v:Z.z.gesamthoehe??Z.z.firsthoehe,fh=Z.z.fassadenhoehe??Z.z.gebaeudehoehe,gn=Z.z.gesamthoehe!=null?'Gesamthöhe':'Firsthöhe',fn=Z.z.fassadenhoehe!=null?'Fassadenhöhe':'Gebäudehöhe';
  if(gh==null&&fh==null)add_('i',`${zn}: keine Höhen in der BNO – kantonale Regeln gelten.`,null,bq);
  else if(!t)add_('i',`Höhen nicht geprüft: Terrain fehlt (${gn} ${gh!=null?'max. '+f2(gh)+' m':''}${fh!=null?', '+fn+' max. '+f2(fh)+' m':''}).`,null,Q.H1);
  else{/* t.gel: Höhen am Ort gemessen wie in der Situation; Überschreitungen meldet mod/gelaende.js */if(gh!=null&&(!t.gel||(t.gel.gh&&t.gel.gh.h<=gh+.005))){const h=t.gel?t.gel.gh.h:zTop-t.z;add_(h>gh+0.005?'f':'i',`${gn} ${f2(h)} m${h>gh+0.005?' über ':', max. '}${f2(gh)} m${gB&&gB.txt?' ('+gB.txt+')':''}.`,RG?'DACH':null,bq+'; '+Q.H1)}
   if(fh!=null&&!(t.gel&&t.gel.fh&&t.gel.fh.h>(C.GEL.bnoMax(t.gel).fh??1e9)+.005)){const HG=(!RG||RG.typ==='flach')&&C.GEL&&C.GEL.hoehen?C.GEL.hoehen():null;/* Flachdach mit Attika: je Fassade (IVHB 5.2, BauV § 25), wie Situation */const h=HG&&HG.fh?HG.fh.h:zF-t.z;let fhA=fh;{const mm=HG&&HG.fh&&HG.fh.at&&C.GEL.bnoMax?C.GEL.bnoMax(HG):null;if(mm&&mm.fhAt)fhA=fh+mm.fhAt}/* BNO Villmergen § 7 Fussnote *: Attika an der Fassadenlinie +3 m */add_(h>fhA+0.005?'f':'i',`${fn} (traufseitig) ${f2(h)} m${h>fhA+0.005?' über ':', max. '}${f2(fhA)} m${fhA!==fh?' (Attika an der Fassadenlinie +3 m, BNO § 7)':''}.`,RG?'DACH':null,bq+'; '+Q.H2)}}}
 // Gebäudelänge
 const above=lvs.filter(l=>kind.get(l.id)!=='UG').map(l=>l.id),pts=outline(above);
 if(pts.length&&Z&&Z.z.gebaeudelaenge){const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),L=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
  add_(L>Z.z.gebaeudelaenge+0.005?'f':'i',`Gebäudelänge ${f2(L)} m${L>Z.z.gebaeudelaenge+0.005?' über ':', max. '}${f2(Z.z.gebaeudelaenge)} m.`,anyId(above[0]),bq+'; '+Q.GL)}
 // Grenzabstände
 const pa=parcel(),ga=Z&&Z.z.ga_klein;
 const gelGA=(()=>{try{return C.GEL&&C.GEL.G().parz.length>=3&&C.GEL.grenz().length>0}catch(e){return false}})()/* Grenzabstand misst die Situation (Fassadenlinie, § 21 BauV) und meldet ihn selbst: hier nicht doppelt */;
 if(Z&&ga&&!gelGA){if(!pa)add_('i',`Grenzabstand nicht geprüft: keine Parzelle im Modell (klein ${f2(ga)} m${Z.z.ga_gross?', gross '+f2(Z.z.ga_gross)+' m':''}).`,null,bq+'; '+Q.GA);
  else{let best=null;for(const w of C.M.walls.filter(w=>above.includes(w.lv)&&isAW(w)))C.wallPieces(w,(i,pp)=>pp.forEach(q=>{let d=1e9;for(let k=0;k<pa.length;k++)d=Math.min(d,segDist(q,pa[k],pa[(k+1)%pa.length]));if(!C.inPoly(q,pa))d=-d;if(!best||d<best.d)best={d,w:w.id}}));
   if(best){if(best.d<0)add_('f','Gebäude ragt über die Parzellengrenze.',best.w,Q.GA);else if(best.d<ga-0.005)add_('f',`Grenzabstand ${f2(best.d)} m, mind. ${f2(ga)} m (klein).`,best.w,bq+'; '+Q.GA);else add_('i',`Grenzabstand mind. ${f2(best.d)} m (klein ${f2(ga)} m).`,best.w,bq+'; '+Q.GA)}
   if(Z.z.ga_gross&&Z.z.ga_gross>ga)add_('i',`Grosser Grenzabstand ${f2(Z.z.ga_gross)} m auf der Hauptwohnseite von Hand prüfen.`,null,bq)}}
 // Ausnützung
 let pz=num(p.parz);if(!pz)try{const f=C.GEL&&C.GEL.parzFl&&C.GEL.parzFl();pz=f&&f.A||null}catch(e){}if(!pz&&pa)pz=Math.abs(C.polyArea(pa));const nicht=new Set(['UG','DG']);
 if(Z){const rows=lvs.filter(l=>!nicht.has(kind.get(l.id))).map(l=>[l,agf(l.id)]),sum=rows.reduce((s,r)=>s+r[1].A,0),aq=(Z.g.azpar||bq)+'; '+Q.AZ;
  if(C.NW&&C.NW.azCalc){}/* AZ meldet nur noch der Nachweis (mod/nachweise, mit Abzügen Garage/Loggia/Treppe und Bonus), 25.12.2026 */
  else if(Z.z.az==null)add_('i',`${zn}: keine Ausnützungsziffer (anrechenbare Geschossfläche ${f2(sum)} m²).`,null,aq);
  else if(!pz)add_('i',`Ausnützung nicht geprüft: Parzellenfläche fehlt (anrechenbar ${f2(sum)} m², zulässig AZ ${Z.z.az}).`,null,aq);
  else{const az=sum/pz;add_(az>Z.z.az+1e-4?'f':'i',`AZ ${az.toFixed(3)} (${f2(sum)} m² / ${f2(pz)} m²)${az>Z.z.az+1e-4?' über ':', zulässig '}${Z.z.az} – ${rows.map(r=>r[0].id+' '+f2(r[1].A)).join(', ')} m².`,null,aq)}
  rows.forEach(([l,a])=>{if(a.schacht)add_('i',`${l.name}: Schächte ${f2(a.schacht)} m² abgezogen (je nach Grösse anrechenbar, von Hand prüfen).`,anyId(l.id),aq)})}
 // Wohnhygiene: lichte Raumhöhe
 const FA=C.FA!=null?C.FA:.12,DB=.28,lmin=Z&&Z.g.lichte?Z.g.lichte:2.4;
 for(const r of M.rooms){if(!['Wohnen','Schlafen','Kochen'].includes(r.nutz))continue;const l=C.lvOf(r.lv);if(!l||kind.get(l.id)==='UG')continue;const lh=l.h-FA-DB;if(lh<lmin-0.005)add_('f',`${l.id} · ${r.name}: lichte Höhe ${f2(lh)} m, Wohnräume mind. ${f2(lmin)} m.`,r.id,Z&&Z.g.lichte?bq:Q.RH)}
 // VKF Brandschutz
 if(!mfh){const zfh=reg==='2015'&&C.gebArt().whg===2;/* BSV 2026 E Art. 444: bei höchstens 2 Wohnungen ohne Trennung und ohne Vorgabe zur Treppe */
  if(!zfh)add_('i',`Wohnhaus mit höchstens 2 Wohnungen: keine VKF-Anforderung an Tragwerk, Brandabschnitte, Treppen- und Türgeometrie (Abstand, Kamin, Fassade gelten).`,null,VKF.WB[reg]);
  // Zweifamilienhaus nach geltendem Recht (BSR 15-15 Z. 3.7.3): befreit ist nur das Einfamilienhaus mit untergeordneter Einliegerwohnung, sonst ist jede Wohnung ein Brandabschnitt
  else{const nG=lvs.filter(l=>kind.get(l.id)!=='UG').length,nU=lvs.length-nG,hoch=zTop-(t?t.z:0)>11,r=hoch?60:30,zwei=nG<=2;
   add_('w',`Zweifamilienhaus: Zwei gleichwertige Wohnungen sind eigene Brandabschnitte. Wohnungstrennwände EI 30, Decken zwischen den Wohnungen ${zwei&&!hoch?'EI 30':'REI '+r}, gemeinsames Treppenhaus REI ${r}, Wohnungstüren EI 30, Tragwerk ${zwei&&!hoch?'ohne Anforderung':'R '+r+' (oberstes Geschoss ohne)'}${nU?', im UG R 60 / EI 60':''}. Nur bei untergeordneter Einliegerwohnung entfällt das; Einstufung mit der Gebäudeversicherung klären.`,null,VKF.ZF)}
  if(zfh){const nO=lvs.filter(l=>l.z>0.01&&kind.get(l.id)!=='UG').length,nU=lvs.filter(l=>kind.get(l.id)==='UG').length;
   M.stairs.forEach(s=>{const f=(s.fx&&s.fx.form)||'gerade',m=['gerade','L','U'].includes(f)&&nO<=1&&nU<=1?VKF.TR[reg].klein:VKF.TR[reg].gerade;
    if(s.w<m-0.005)add_('w',`Treppe ${s.id}: Laufbreite ${cm(s.w)} cm. Erschliesst sie beide Wohnungen, sind mind. ${cm(m)} cm verlangt; innerhalb einer Wohnung gibt es keine Vorgabe.`,s.id,VKF.TR[reg].q)})}}
 else{const fw=VKF.FW[reg],br=VKF.BR[reg],tr=VKF.TR[reg];
  // Fluchtwege: weitester Raumpunkt bis Treppe bzw. Ausgang (Luftlinie)
  for(const l of lvs){const tg=[];M.stairs.forEach(s=>{const G=C.stairGeo(s);if(s.lv===l.id){tg.push(s.a)}const i=lvs.indexOf(C.lvOf(s.lv));if(lvs[i+1]===l)tg.push(G.P(G.c.L,0))});
   M.open.filter(o=>o.kind==='tuer').forEach(o=>{const w=M.walls.find(x=>x.id===o.wall);if(w&&w.lv===l.id&&isAW(w))tg.push(C.pt(C.infC.get(w.id),o.t,0))});
   const rs=M.rooms.filter(r=>r.lv===l.id);if(!rs.length)continue;
   if(!tg.length){add_('w',`${l.name}: keine Treppe und kein Ausgang – Fluchtweg fehlt.`,anyId(l.id),fw.q);continue}
   let worst=null;for(const r of rs)for(const q of r.poly){const d=Math.min(...tg.map(x=>len(sub(q,x))));if(!worst||d>worst.d)worst={d,r}}
   if(worst.d>fw.wohn)add_('f',`${l.id} · ${worst.r.name}: Fluchtweg ${f2(worst.d)} m bis Treppe/Ausgang, max. ${fw.wohn} m.`,worst.r.id,fw.q);else add_('i',`${l.name}: Fluchtweg max. ${f2(worst.d)} m (Luftlinie, ≤ ${fw.wohn} m).`,worst.r.id,fw.q)}
  const nOG=lvs.filter(l=>l.z>0.01&&kind.get(l.id)!=='UG').length,nUG=lvs.filter(l=>kind.get(l.id)==='UG').length,tmin=nOG<=1&&nUG<=1?tr.klein:tr.gerade;
  M.stairs.forEach(s=>{if(s.w<tmin-0.005)add_('f',`Treppe ${s.id}: Laufbreite ${cm(s.w)} cm, im Fluchtweg mind. ${cm(tmin)} cm.`,s.id,tr.q)});
  M.rooms.filter(r=>r.nutz==='Verkehr').forEach(r=>{const xs=r.poly.map(q=>q[0]),ys=r.poly.map(q=>q[1]),b=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));if(b<br.kor-0.005)add_('w',`${r.lv} · ${r.name}: Korridor ${cm(b)} cm breit, Fluchtweg mind. ${cm(br.kor)} cm.`,r.id,br.q)});
  M.open.filter(o=>o.kind==='tuer').forEach(o=>{const w=M.walls.find(x=>x.id===o.wall);const lb=(C.durchgang&&C.durchgang(o))??o.w;/* mod:leibung zwischen den Rahmen */if(w&&isAW(w)&&o.ea!=='garage'&&lb<br.tuer-0.005)add_('f',`${C.on(o)} (Ausgang): lichte Breite ${cm(lb)} cm, mind. ${cm(br.tuer)} cm.`,o.id,br.q)});
  add_('i','Brandabschnitte: jede Wohnung, Treppenhaus und Korridor eigener Abschnitt; Wände EI 30, Decken REI 30 (≤ 11 m) / REI 60, Türen zum Treppenhaus EI 30 bzw. E 30.',null,VKF.BA[reg])}
 if((M.kamine||[]).length)add_('i',`Kamin: eigener Schacht EI 30, RF1, keine Fremdleitungen; nicht unter Vordach ausmünden.`,M.kamine[0].id,VKF.KA);
 M.rooms.filter(r=>/heiz|feuer/i.test(r.name)).forEach(r=>add_('i',`${r.name}: Heizraum EI 30 (über 70 kW EI 60), Tür EI 30.`,r.id,VKF.FE));
 if(t&&zTop-t.z>11)add_('w',`Gesamthöhe über 11 m: Fassade RF1 oder geprüftes System (brennbare Dämmung: Brandriegel je Geschoss).`,null,VKF.GH);
 // SIA 500 hindernisfrei (Mehrfamilienhaus)
 if(C.sia500()){
  // Freiflächen je Element, Eingangstüren, Korridore, Bad und Zimmer: mod/rollstuhl.js (Ziffern der Norm statt pauschal 1.40 × 1.40 m an jeder Tür)
  if(M.open.some(o=>o.kind==='tuer'&&isAW((M.walls.find(x=>x.id===o.wall))||{type:'x'})))add_('i','Aussentüren: Schwellen höchstens 25 mm, Zugang stufenlos (Rampe max. 6 %).',null,Q.S5S);
  if(lvs.filter(l=>kind.get(l.id)!=='UG').length>1&&!M.rooms.some(r=>/lift|aufzug/i.test(r.name))&&!(M.symb||[]).some(s=>/lift|aufzug/i.test(s.s)&&!s.ab)/* mod:aussen */)add_('w','Mehrere Geschosse ohne Lift: hindernisfreie Erschliessung (Lift oder Rampe) nachweisen.',null,Q.S5L)}
 return out}

/* ---------- Quellen für die Meldungen des Kerns ---------- */
function srcOf(c){if(c[3])return c[3];const t=c[1];
 if(/Fenster(fläche)?|kein Fenster/.test(t)&&/Bodenfläche|kein Fenster/.test(t))return'BauV AG, Wohnhygiene (Fenster ≥ 1/10 Bodenfläche)';
 if(/SIA 500/.test(t))return Q.S5T;if(/Schrittmass/.test(t))return'Schrittmassregel 2 h + a (59–65 cm)';if(/^Kamin/.test(t))return'BSV 2026 E Art. 498 Abb. 38; LRV Ziff. 3.2';
 if(/Mauerabsatz/.test(t))return'Büroregel (Mauerabsätze vermeiden)';if(/Anschlag/.test(t))return'Büroregel (Anschlag mind. 10 cm)';return'Geometrie'}

/* ---------- Oberfläche ---------- */
const FL={f:true,w:true,i:true};
const css=document.createElement('style');css.textContent=`
#pq{margin:2px 0 4px}#pq .pqb{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
#pq .pqb button{font:inherit;font-size:11px;border:1px solid #ccc;background:#fff;border-radius:12px;padding:2px 8px;cursor:pointer}
#pq .pqb button.off{opacity:.45;text-decoration:line-through}#pq .pqb button.f{border-color:#c0392b}#pq .pqb button.w{border-color:#d4a017}#pq .pqb button.i{border-color:#6a9bd1}
#zbBox label{display:grid;grid-template-columns:130px minmax(0,1fr);gap:6px;align-items:center;margin:4px 0;font-size:12px}#zbBox select,#zbBox input:not([type=checkbox]){font:inherit;width:100%;box-sizing:border-box;padding:3px 5px;border:1px solid var(--rand);border-radius:6px;background:#fff}
#zbBox .pqz{font-size:11px;color:#555;margin-top:4px;line-height:1.4}
#checks .chk small{display:block;color:#777;font-size:10px;margin-top:1px;pointer-events:none}#checks .chk b{pointer-events:none}`;
document.head.appendChild(css);

function panel(){let d=document.getElementById('pq');if(!d){d=document.createElement('div');d.id='pq';const ch=document.getElementById('checks');ch.parentNode.insertBefore(d,ch);
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pf){FL[b.dataset.pf]=!FL[b.dataset.pf];draw()}})}
 return d}
// mod:spalte Gemeinde, Zone, Parzelle, Brandschutz-Angaben: Feld «Grundlagen» (Register Grundlagen), nicht mehr über der Prüfliste
const ZB=document.createElement('div');ZB.id='zbBox';ZB.dataset.grsec='zone';ZB.innerHTML='<h4>Zone und Brandschutz</h4><div id="pqs"></div>';C.zoneBox=ZB;
{const d=ZB.querySelector('#pqs');d.addEventListener('change',e=>{const k=e.target.dataset.pk;if(!k)return;const M=C.M;{const t=(M.pruef||{}).typ;M.pruef=Object.assign({},DEF,M.pruef||{});if(!t)delete M.pruef.typ/* folgt weiter dem Projekt */}M.pruef[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;
   if(k==='gem'){const g=BNO[M.pruef.gem];if(g&&!g.zonen[M.pruef.zone])M.pruef.zone=Object.keys(g.zonen)[0]}settings(true);C.commit()})}
function settings(force){const d=ZB.querySelector('#pqs'),p=P();if(!force&&d.contains(document.activeElement)&&document.activeElement.tagName!=='BUTTON')return;
 const g=BNO[p.gem],Z=zoneOf(p),o=(k,v,arr)=>`<select data-pk="${k}">${arr.map(([a,b])=>`<option value="${C.esc(a)}"${a==v?' selected':''}>${C.esc(b)}</option>`).join('')}</select>`;
 const z=Z&&Z.z,vals=z?[z.az!=null?'AZ '+z.az:'',z.vg!=null?z.vg+' VG':'',z.gesamthoehe!=null?'Gesamthöhe '+f2(z.gesamthoehe)+' m':'',z.firsthoehe!=null?'Firsthöhe '+f2(z.firsthoehe)+' m':'',z.fassadenhoehe!=null?'Fassadenhöhe '+f2(z.fassadenhoehe)+' m':'',z.gebaeudehoehe!=null?'Gebäudehöhe '+f2(z.gebaeudehoehe)+' m':'',z.ga_klein?'GA '+z.ga_klein+(z.ga_gross?' / '+z.ga_gross:'')+' m':'',z.gebaeudelaenge?'Länge '+z.gebaeudelaenge+' m':'',z.kniestock_max!=null?'Kniestock '+f2(z.kniestock_max)+' m':'',z.dach?'Dach '+z.dach.min+'–'+z.dach.max+'°':''].filter(Boolean).join(' · '):'';
 const cnt=countAll();
 panel().innerHTML=`<div class="pqb">${['f','w','i'].map(k=>`<button data-pf="${k}" class="${k}${FL[k]?'':' off'}" title="ein-/ausblenden">${{f:'Fehler',w:'Warnung',i:'Hinweis'}[k]} ${cnt[k]}</button>`).join('')}</div>`;
 d.innerHTML=`<label>Gemeinde ${o('gem',p.gem,Object.entries(BNO).map(([k,v])=>[k,v.gemeinde]))}</label>
 <label>Zone ${o('zone',p.zone,g?Object.entries(g.zonen).map(([k,v])=>[k,k+' '+v.name]):[])}</label>
 <label>Parzelle m² <input data-pk="parz" type="number" step="0.1" value="${C.esc(p.parz)}" placeholder="${parcel()?'aus Situation':'z. B. 800'}"></label>
 <label>Terrain mittel <input data-pk="ter" type="number" step="0.01" value="${C.esc(p.ter)}" placeholder="m zu ±0.00, z. B. -0.30"></label>
 <label>Gebäude ${o('typ',p.typ,[['efh','Wohnhaus bis 2 Wohnungen'],['mfh','Mehrfamilienhaus']])}</label>
 <label>Brandschutz ${o('reg',p.reg,[['2015','VKF 2015 (geltend)'],['2026','BSV 2026 (Entwurf)']])}</label>
 <label>SIA 500 <span><input data-pk="hf" type="checkbox" style="width:auto"${p.hf!==false?' checked':''}> hindernisfrei prüfen (Pflicht ab 4 Wohnungen)</span></label>
 <div class="pqz">${C.esc(g?g.par:'')}${vals?'<br>'+C.esc(vals):''}</div>`}
function countAll(){const n={f:0,w:0,i:0};(C.CHK||[]).forEach(c=>n[c[0]]=(n[c[0]]||0)+1);return n}
const ORD={f:0,w:1,i:2};
// mod:raster – Prüfliste zum Abarbeiten: Kopf mit Erklärung und Zähler, nach Thema gruppiert, Vorschlag je Eintrag,
// Klick zeigt das Bauteil (Geschoss/Ansicht wechseln, hinzoomen, blinken), «erledigt» abhaken (bleibt gespeichert), «ausblenden».
const THEMA=[['Brandschutz',/VKF|BSV|Brand|Flucht|Kamin|Heizraum|LRV/i],['Hindernisfrei (SIA 500)',/SIA 500|hindernisfrei|Bewegungsfläche|Schwelle|Lift/i],
 ['Baurecht (BNO, BauV)',/BNO|BauV|IVHB|Vollgeschoss|Untergeschoss|Grenzabstand|Ausnützung|AZ |Gemeinde|Gesamthöhe|Fassadenhöhe|Firsthöhe|Gebäudehöhe|Gebäudelänge|Kniestock|Dachneigung|Terrain|Parzelle/i],
 ['Belichtung und Raumhöhe',/Fenster(fläche)?.*Boden|kein Fenster|lichte Höhe|Wohnhygiene/i],['Treppen',/Treppe|Schrittmass/i],
 ['Pläne und Details',/Detail|Plan(blatt)?\b|Blatt/i],['Bauteile und Geometrie',/./]];
// Gruppe «Hindernisfrei» nur, wo SIA 500 gilt oder die Rollstuhl-Flächen eingeschaltet sind; Meldungen zur Treppe stehen immer bei «Treppen», auch wenn die Quelle SIA 500 oder VKF nennt
const themaOf=c=>{const t=c[1]+' '+srcOf(c),h=(C.sia500()||C.rollstuhl&&C.rollstuhl.an);if(/^Treppe /.test(c[1])&&!THEMA[0][1].test(c[1]))return'Treppen';return(THEMA.find(([n,r])=>(h||!/^Hindernisfrei/.test(n))&&r.test(t))||THEMA[THEMA.length-1])[0]};
const VOR=[[/Gemeinde und Zone fehlen/,'Register Grundlagen › «Zone und Brandschutz»: Gemeinde und Zone wählen.'],[/Kein Terrain erfasst|Terrain fehlt/,'Register Grundlagen › «Zone und Brandschutz»: «Terrain mittel» eintragen (oder Situation › Höhenpunkte).'],
 [/Parzellenfläche fehlt|keine Parzelle/,'Parzelle in der Situation zeichnen oder die Fläche in den Grundlagen eintragen.'],
 [/kein Fenster/,'Fenster einsetzen: Werkzeug Fenster (F), dann auf die Aussenwand klicken.'],[/unter 1\/10 der Bodenfläche/,'Fenster vergrössern (Breite/Höhe rechts) oder ein zweites Fenster einsetzen.'],
 [/keine Tür/,'Tür einsetzen: Werkzeug Tür (T) und auf die Wand zum Gang klicken.'],[/Anschlag nur/,'Tür an der Wand entlang ziehen, bis neben dem Band 10 cm Wand bleiben.'],
 [/ragt über die Wand/,'Öffnung schmaler machen oder an der Wand entlang verschieben.'],[/hat keine Wand/,'Öffnung löschen und neu in eine Wand setzen.'],
 [/Wand stösst in/,'Die anstossende Wand oder die Öffnung verschieben, damit die Wand neben der Öffnung anschliesst.'],[/Mauerabsatz/,'Bei beiden Wänden denselben Wandtyp wählen oder die Flucht ausrichten.'],
 [/Schrittmass/,'Treppe anklicken und Steigung oder Auftritt ändern (Regel 2 h + a = 59–65 cm).'],[/Laufbreite|Treppe .*Breite/,'Treppe anklicken und die Laufbreite erhöhen.'],
 [/lichte Breite/,'Tür anklicken und eine breitere Tür wählen.'],[/Spiegelschrank steht vor/,'Waschtisch oder Fenster verschieben, das Fenster höher setzen oder den Spiegelschrank weglassen.'],[/Zu wenig Platz/,'Apparat, Glaswand oder Tür verschieben oder einen schmaleren Apparat wählen, bis das Mass stimmt.'],[/Freifläche|neben dem Griff/,'Element, Tür oder Wand verschieben, bis die rote Fläche frei ist (Statusleiste unten «Rollstuhl»).'],[/Wendefläche/,'Korridor an einer Stelle auf 1.40 × 1.70 m erweitern.'],[/je Wohnung.*erfüllt/,'Raum vergrössern (Wand verschieben).'],
 [/Fluchtweg .* max\./,'Zweite Treppe/Ausgang vorsehen oder Raum näher an die Treppe legen.'],[/Korridor/,'Korridor auf mindestens 1.20 m verbreitern (Wand verschieben).'],
 [/Kamin .*unter der Mindesthöhe/,'Kamin anklicken und die Höhe über Dach erhöhen.'],[/lichte Höhe .* mind\./,'Geschosshöhe erhöhen (Schnitt: Höhe anklicken) oder Bodenaufbau verringern.'],
 [/Vollgeschosse, zulässig/,'Ein Geschoss als Dach- oder Untergeschoss ausbilden oder streichen.'],[/Grenzabstand .* mind\.|ragt über die Parzellengrenze/,'Gebäude von der Grenze weg verschieben (alles wählen, ziehen).'],
 [/über .*Gesamthöhe|Gesamthöhe .* über|Fassadenhöhe .* über|Firsthöhe .* über/,'Dachneigung oder Geschosshöhen verringern.'],[/Dachneigung/,'Dach anklicken und die Neigung anpassen.'],[/Kniestock .* über/,'Kniestock im Dach verringern.'],
 [/^AZ .* über/,'Geschossfläche verkleinern oder ein Geschoss als Dachgeschoss ausbilden.'],[/Gebäudelänge .* über/,'Gebäude kürzen oder in zwei Baukörper teilen.'],
 [/noch auf keinem Planblatt/,'Detail im Projektbrowser öffnen und rechts «Auf Blatt setzen».']];
const vorschlag=c=>{if(c[0]==='i'&&!/fehlt|fehlen|nicht geprüft|keinem Planblatt|keine Tür/.test(c[1]))return'';const v=VOR.find(([r])=>r.test(c[1]));return v?v[1]:''};
const keyOf=c=>c[0]+'|'+c[1];
// mod:pruef7 «Beheben» direkt in der Liste (dieselben Schnellkorrekturen wie an der Marke im Plan, C.hgFix)
const fixL=c=>(C.hgFix||[]).filter(F=>F[0].test(c[1]));
const OKS=()=>C.M.pruefOk||(C.M.pruefOk={});// {Schlüssel: 'ok'|'aus'}
let ZEIG=false;// ausgeblendete zeigen
const css2=document.createElement('style');css2.textContent=`
#pq .pqk{font-size:11px;color:#555;line-height:1.35;margin:2px 0 4px}
#checks .pqg{font-size:11px;font-weight:700;color:#444;margin:8px 0 2px;text-transform:uppercase;letter-spacing:.03em}
#checks .chk{position:relative;padding-right:52px}#checks .chk.erl{opacity:.5;filter:grayscale(1)}#checks .chk.erl .ct{text-decoration:line-through}
#checks .chk .vs{display:block;color:#1d5fa8;font-size:11px;margin-top:2px;pointer-events:none}#checks .chk .pqfx{display:inline-block;margin:3px 4px 0 0;font:inherit;font-size:11px;border:1px solid var(--akzent,#1d5fa8);color:var(--akzent,#1d5fa8);background:#fff;border-radius:6px;padding:2px 7px;cursor:pointer}
#checks .chk .ab{position:absolute;right:4px;top:4px;display:flex;gap:2px}#checks .chk .ab button{font:inherit;font-size:11px;line-height:1;border:1px solid #bbb;background:#fff;border-radius:6px;padding:2px 5px;cursor:pointer}
#checks .chk .ab button:hover{border-color:var(--akzent);color:var(--akzent)}#checks .pqm{font-size:11px;color:#666;margin:6px 0}#checks .pqm button{font:inherit;font-size:11px;border:0;background:none;color:var(--akzent);cursor:pointer;padding:0}
@keyframes pqblink{0%,100%{opacity:1}50%{opacity:.1}}#svg .pqblink{animation:pqblink .5s ease-in-out 6}`;
document.head.appendChild(css2);
function draw(){const ch=document.getElementById('checks');if(!ch)return;settings();const ok=OKS(),all=(C.CHK||[]).map((c,i)=>[c,i]);
 const st=c=>ok[keyOf(c)]||'',offen=all.filter(([c])=>!st(c)),n={f:0,w:0,i:0};offen.forEach(([c])=>n[c[0]]++);const nErl=all.filter(([c])=>st(c)==='ok').length,nAus=all.filter(([c])=>st(c)==='aus').length;
 const d=panel();let k=d.querySelector('.pqk');if(!k){k=document.createElement('div');k.className='pqk';d.appendChild(k)}
 k.textContent='Anklicken zeigt das Bauteil.'+(nErl?' '+nErl+' erledigt.':'');k.title='✓ = erledigt/geprüft, × = ausblenden';
 d.querySelectorAll('[data-pf]').forEach(b=>{const t=b.dataset.pf;b.textContent={f:'Fehler',w:'Warnung',i:'Hinweis'}[t]+' '+n[t]});
 const L=all.filter(([c])=>FL[c[0]]&&(ZEIG||st(c)!=='aus'));const G=new Map();
 for(const x of L){const t=themaOf(x[0]);if(!G.has(t))G.set(t,[]);G.get(t).push(x)}
 const rank=arr=>Math.min(...arr.map(([c])=>st(c)?9:ORD[c[0]]));const gs=[...G.entries()].sort((a,b)=>rank(a[1])-rank(b[1])||THEMA.findIndex(t=>t[0]===a[0])-THEMA.findIndex(t=>t[0]===b[0]));
 let h='';for(const [t,arr] of gs){arr.sort((a,b)=>(st(a[0])?1:0)-(st(b[0])?1:0)||ORD[a[0][0]]-ORD[b[0][0]]||a[1]-b[1]);const no=arr.filter(([c])=>!st(c)).length;
  h+=`<div class="pqg">${C.esc(t)} <span style="font-weight:400;text-transform:none">(${no} offen)</span></div>`;
  for(const [c,i] of arr){const s2=st(c),v=vorschlag(c);h+=`<div class="chk ${c[0]}${s2?' erl':''}" data-i="${i}" title="${c[2]?'Anklicken: Bauteil im Plan zeigen':'Betrifft das ganze Projekt'}"><b>${s2==='ok'?'✓ erledigt':c[0]==='f'?'Fehler':c[0]==='w'?'Warnung':'Hinweis'}:</b> <span class="ct">${C.esc(c[1])}</span>${v?`<span class="vs">Vorschlag: ${C.esc(v)}</span>`:''}${s2?'':fixL(c).map((F,k)=>`<button class="pqfx" data-pqfix="${k}" title="automatisch beheben (Ctrl+Z holt zurück)">Beheben: ${C.esc(F[1])}</button>`).join('')}<small>${C.esc(srcOf(c))}</small>`+
   `<span class="ab">${s2?`<button data-pqa="zu" title="wieder offen">↺</button>`:`<button data-pqa="ok" title="erledigt / geprüft">✓</button><button data-pqa="aus" title="ausblenden">×</button>`}</span></div>`}}
 if(!h)h=`<div class="chk ok">${(C.CHK||[]).length?'Alles erledigt oder ausgeblendet.':'Keine Meldungen.'}</div>`;
 if(nAus)h+=`<div class="pqm">${nAus} ausgeblendet · <button data-pqa="zeig">${ZEIG?'verbergen':'zeigen'}</button></div>`;
 ch.innerHTML=h}
// Bauteil zeigen: Geschoss/Ansicht wechseln, hinzoomen, blinken
let BL=null;
function bboxOf(id){const el=C.findAny(id),k=C.kindOf(id);if(!el)return null;let P=[],lv=el.lv;
 if(k==='wall')P=[el.a,el.b];else if(k==='room')P=el.poly;else if(k==='open'){const w=C.M.walls.find(x=>x.id===el.wall);if(!w)return null;lv=w.lv;const I=C.info(w);P=[C.pt(I,el.t-el.w/2,I.d[0]),C.pt(I,el.t+el.w/2,I.d[I.ly.length])]}
 else if(k==='stair')P=C.stairGeo(el).poly;else if(k==='kamin')P=[[el.x-(el.b||.4)/2,el.y-(el.t||.4)/2],[el.x+(el.b||.4)/2,el.y+(el.t||.4)/2]];
 else{for(const f of ['a','b','p'])if(Array.isArray(el[f]))P.push(el[f]);if(Array.isArray(el.poly))P.push(...el.poly);if(el.x!=null&&el.y!=null)P.push([el.x,el.y])}
 if(!P.length)return null;const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return{lv,b:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}}
function zeige(c){const id=c[2];if(!id){C.say('Diese Meldung betrifft das ganze Projekt, kein einzelnes Bauteil.');return}
 const sv=window.__cad.setView;
 if(String(id).startsWith('lv:')){if(C.viewMode!=='plan')sv('plan');C.setLevel(id.slice(3));C.say('Geschoss '+id.slice(3)+'.');return}
 if(id==='DACH'){if(C.viewMode!=='schnitt')sv('schnitt');C.select('DACH');C.say('Dach im Schnitt.');return}
 const B=bboxOf(id);if(!B){C.select(id);return}
 const fu=C.viewMode==='fu'&&/^Fugenplan /.test(c[1]);// mod:pruef7 Fugenplan-Meldung: im Fugenplan bleiben, dort zeigen
 if(fu){const b=B.b,Wd=C.svg.clientWidth||800,Hd=C.svg.clientHeight||600;C.pv.cx=(b[0]+b[2])/2;C.pv.cy=(b[1]+b[3])/2;C.pv.s=Math.min(Wd/(b[2]-b[0]+3),Hd/(b[3]-b[1]+3));BL={lv:B.lv||C.M.cur,b,t:Date.now()+3200,id};C.renderPlan();setTimeout(()=>{if(BL&&Date.now()>=BL.t){BL=null;C.renderPlan()}},3300);C.say(c[1]);return}
 if(C.viewMode!=='plan')sv('plan');if(B.lv&&B.lv!==C.M.cur)C.setLevel(B.lv);C.select(id);
 const b=B.b,Wd=C.svg.clientWidth||800,Hd=C.svg.clientHeight||600,w=Math.max(b[2]-b[0],1.5)+3,hh=Math.max(b[3]-b[1],1.5)+3;C.pv.cx=(b[0]+b[2])/2;C.pv.cy=(b[1]+b[3])/2;C.pv.s=Math.min(Wd/w,Hd/hh);
 BL={lv:B.lv||C.M.cur,b,t:Date.now()+3200,id};C.renderPlan();setTimeout(()=>{if(BL&&Date.now()>=BL.t){BL=null;C.renderPlan()}},3300);
 const lv=C.lvOf(B.lv||C.M.cur);C.say((lv?lv.name+': ':'')+c[1]+(vorschlag(c)?' – '+vorschlag(c):''))}
C.HOOKS.planDraw.push(lv=>{if(!BL||BL.lv!==lv||Date.now()>BL.t)return'';const p=.35,a=C.W2S([BL.b[0]-p,BL.b[3]+p]),b=C.W2S([BL.b[2]+p,BL.b[1]-p]);
 return`<rect class="hint pqblink" data-pqblink="${C.esc(BL.id)}" pointer-events="none" x="${a[0].toFixed(1)}" y="${a[1].toFixed(1)}" width="${(b[0]-a[0]).toFixed(1)}" height="${(b[1]-a[1]).toFixed(1)}" rx="6" fill="rgba(232,89,12,.12)" stroke="#e8590c" stroke-width="3"/>`});
function wire(){document.addEventListener('click',e=>{const ch=document.getElementById('checks');if(!ch||!ch.contains(e.target))return;e.stopPropagation();// ersetzt den Klick des Kerns
 const b=e.target.closest('[data-pqa]'),d=e.target.closest('.chk');
 if(b&&b.dataset.pqa==='zeig'){ZEIG=!ZEIG;draw();return}
 const c=d&&(C.CHK||[])[d.dataset.i];if(!c)return;
 const fx=e.target.closest('[data-pqfix]');if(fx){const F=fixL(c)[+fx.dataset.pqfix];if(!F)return;const r=C.beheben(F,c);C.say(r==null?'Nicht automatisch behebbar – Vorschlag beachten.':r);return}// mod:pruef7
 if(b){const k=keyOf(c),ok=OKS();if(b.dataset.pqa==='zu')delete ok[k];else ok[k]=b.dataset.pqa;C.save();draw();C.say(b.dataset.pqa==='ok'?'Als erledigt abgehakt (bleibt gespeichert).':b.dataset.pqa==='aus'?'Ausgeblendet. Unten «zeigen» holt sie zurück.':'Wieder offen.');return}
 zeige(c)},true)}

function bericht(){const M=C.M,p=P(),Z=zoneOf(p),L=(C.CHK||[]).slice().sort((a,b)=>ORD[a[0]]-ORD[b[0]]),n=countAll(),E=C.esc,d=new Date().toLocaleDateString('de-CH');
 const pk=(C.pkGet&&C.pkGet())||{},proj=pk.projekt||pk.proj||pk.titel||'Projekt';
 const h=`<style>@page{size:A4 portrait;margin:15mm}#printbox .pr{font:10pt Arial,sans-serif;color:#000}#printbox h1{font-size:15pt;margin:0 0 2mm}#printbox table{border-collapse:collapse;width:100%}#printbox td,#printbox th{border-bottom:.2mm solid #999;padding:1.2mm 1.5mm;vertical-align:top;text-align:left;font-size:9pt}#printbox .f{color:#b00020;font-weight:bold}#printbox .w{color:#8a6100;font-weight:bold}#printbox .q{color:#444}</style>
 <div class="pr" id="pqrep"><h1>Prüfbericht ${E(String(proj))}</h1><p>${E(d)} · ${Z?E(Z.g.gemeinde+', Zone '+p.zone+' '+Z.z.name)+' ('+E(Z.g.par)+')':'ohne Gemeinde/Zone'} · ${p.typ==='mfh'?'Mehrfamilienhaus':'Wohnhaus bis 2 Wohnungen'} · Brandschutz ${p.reg==='2026'?'BSV 2026 (Entwurf)':'VKF 2015'}<br>
 Parzelle ${p.parz?E(p.parz)+' m²':'–'} · Terrain mittel ${p.ter!==''?E(p.ter)+' m':'–'} · ${M.levels.length} Geschosse · Fehler ${n.f}, Warnungen ${n.w}, Hinweise ${n.i}</p>
 <table><tr><th>Nr.</th><th>Art</th><th>Meldung</th><th>Quelle</th></tr>${L.map((c,i)=>`<tr><td>${i+1}</td><td class="${c[0]}">${c[0]==='f'?'Fehler':c[0]==='w'?'Warnung':'Hinweis'}</td><td>${E(c[1])}</td><td class="q">${E(srcOf(c))}</td></tr>`).join('')}</table>
 <p class="q" style="font-size:8pt;margin-top:4mm">Automatische Vorprüfung aus dem Modell, ersetzt keine Fachplanung. BNO-Werte aus den Regeltabellen der Gemeinden (Stand 13.12.2026), Brandschutz aus den Büro-Unterlagen (VKF 2015, BSV 2026 Entwurf).</p></div>`;
 let pb=document.getElementById('printbox');if(!pb){pb=document.createElement('div');pb.id='printbox';document.body.appendChild(pb)}pb.innerHTML=h;
 setTimeout(()=>{try{window.print()}catch(e){C.say('Drucken ist hier gesperrt.')}},50);C.say(`Prüfbericht: ${n.f} Fehler, ${n.w} Warnungen, ${n.i} Hinweise. Im Druckfenster «Als PDF speichern» wählen.`)}

C.HOOKS.checks.push(pruefen);
C.HOOKS.refresh.push(draw);
C.HOOKS.start.push(()=>{panel();wire()});
C.HOOKS.commands.push(s=>{if(!/^(prüf|pruef)/.test(s))return;const n=countAll();if(/bericht/.test(s)){bericht();return 'Prüfbericht geöffnet.'}
 const f=(C.CHK||[]).filter(c=>c[0]==='f').slice(0,5).map(c=>'- '+c[1]).join('\n');return `Prüfung: ${n.f} Fehler, ${n.w} Warnungen, ${n.i} Hinweise.${f?'\n'+f:''}`});
C.TOOLDEFS&&C.TOOLDEFS.push({name:'pruefung',description:'Regelprüfung (BNO, BauV AG, VKF, SIA 500) ausführen und Meldungen zurückgeben',inputSchema:{type:'object',properties:{}},execute(){C.refresh(false);return (C.CHK||[]).map(c=>c[0]+': '+c[1]+' ['+srcOf(c)+']').join('\n')||'Keine Meldungen.'}});
// mod:hintergrund – Prüfung läuft entprellt im Leerlauf: nach jeder fertigen Rechnung die Liste neu zeichnen; Quelle/Vorschlag für die Marken im Plan
C.HOOKS.chkDone=C.HOOKS.chkDone||[];C.HOOKS.chkDone.push(draw);
C.pruefInfo={bericht/* mod:spalte: Knopf in der Schlusskontrolle */,srcOf,vorschlag,themaOf,zeige/* mod:schluss */};
