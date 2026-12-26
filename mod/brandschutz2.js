// mod:brandschutz2 – weitere VKF-Brandschutzregeln in der Prüfliste (HOOKS.checks), ergänzt mod/pruefung.js.
// Grundlage: «brandschutz-regeln-cad.json» (39 Regeln, Büro, Stand 13.12.2026). Abgleich: abgleich-pruefliste.md im selben Ordner.
// Neu: Fluchtweg bis ins Freie (Wohnhaus), Brandschutzabstand zu Nachbargebäuden, Garage ↔ Wohnen, Heizraum, Treppenhaus,
// Türen/Korridore in Fluchtwegen (Höhe), Podest nach 20 Stufen, Treppenhäuser ab 900 m², Kamin: begehbares Flachdach,
// grosse Feuerung, Holzfeuerung neben höherem Nachbarhaus, Lage auf dem Dach, Mündung unter dem Dachvorsprung, brennbare Fassade > 11 m.
// Angaben, die das Modell nicht kennt (Feuerung, Fassade brennbar, Nachbarhaus), stehen unter «Brandschutz-Angaben» über der Prüfliste;
// Feuerwiderstand je Tür und Wand rechts im Eigenschaftenfeld (Feld «bsk»). Gebäudetyp und Rechtsstand kommen aus mod/pruefung.js.
const C=window.CAD;

/* ---------- Quellen ---------- */
const Q={
 FWE:{'2015':['VKF BSR 16-15 Z. 2.3','VKF BSR 16-15 Z. 2.3, 2.4 (AH Wohnbauten Ziff. 7.2–7.4.4)','FW-01'],'2026':['BSV 2026 E Art. 440 Abs. 2','BSV 2026 E Art. 76, 77, 440 Abs. 2 (Wohnhaus ≤ 2 NE: max. 35 m bis ins Freie)','FW-02, WB-01']},
 TH:{'2015':['VKF BSR 16-15 Z. 2.4','VKF BSR 16-15 Z. 2.4 (AH Wohnbauten Ziff. 7.4.4: ab 900 m² zwei Treppenhäuser)','FW-01'],'2026':['BSV 2026 E Art. 178','BSV 2026 E Art. 178, 181','FW-02']},
 TU:{'2015':['VKF BSR 16-15 Z. 2.4.5','VKF BSR 16-15 Z. 2.4.5, 3.2.3 (AH Wohnbauten Ziff. 7.3.5, 7.4.6)','FW-03'],'2026':['BSV 2026 E Art. 80','BSV 2026 E Art. 80, 81, 179','FW-04']},
 PO:['BSV 2026 E Art. 187','BSV 2026 E Art. 187 (Podest spätestens nach 20 Stufen)','TR-02'],
 TW:{'2015':['VKF BSR 16-15 Z. 2.4.5','VKF BSR 16-15 Z. 2.4.5, 3.2.2 (AH Wohnbauten Ziff. 7.4.2)','TR-01'],'2026':['BSV 2026 E Art. 187','BSV 2026 E Art. 187, 444 Abs. 2 Bst. c','TR-02']},
 AB:{'2015':['VKF BSR 15-15 Z. 2.2','VKF BSR 15-15 Z. 2.2, 2.3 (AH Wohnbauten Ziff. 5.1, 5.2)','AB-01'],'2026':['BSV 2026 E Art. 130','BSV 2026 E Art. 59, 130, 132, 134, 444 Abs. 1','AB-02, AB-03']},
 BA:{'2015':['VKF BSR 15-15 Z. 3.3','VKF BSR 15-15 Z. 3.3–3.7 (AH Wohnbauten Ziff. 6.3–6.4.7)','BA-01'],'2026':['BSV 2026 E Art. 61','BSV 2026 E Art. 61, 151, 444, 445','BA-02']},
 GA:{'2015':['VKF BSR 15-15 Z. 3.7.12','VKF BSR 15-15 Z. 3.7.12 (Einstellraum eigener Brandabschnitt); beim Einfamilienhaus nicht verlangt, dort Büroregel','Garage'],'2026':['BSV 2026 E Art. 61','BSV 2026 E Art. 61 (Brandabschnitte, Abschlüsse EI 30) – Büroregel, Ziffer im Original prüfen','Garage']},
 FE:['VKF BSR 24-15 Z. 3.3','VKF BSR 24-15 Z. 3.3 (AH Wohnbauten Ziff. 10.2.1)','FE-01'],
 K2:['BSV 2026 E Abb. 38; LRV Ziff. 3.2','BSV 2026 E Anhang 5 Abb. 38; BAFU Kamin-Empfehlungen 2018 Ziff. 3.2 Tab. 1','KA-02, KA-04'],
 K3:['BSV 2026 E Art. 498 Abs. 4','BSV 2026 E Art. 498 Abs. 3 und 4','KA-03'],
 K6:['LRV Ziff. 3.2 Abs. 3','BAFU Kamin-Empfehlungen 2018 Ziff. 3.2 Abs. 3, Anhang A1 Abb. 3','KA-06'],
 K7:['LRV Ziff. 4.2','BAFU Kamin-Empfehlungen 2018 Ziff. 4.2, Tab. 6','KA-07'],
 K8:['LRV Ziff. 2.3','BAFU Kamin-Empfehlungen 2018 Ziff. 2.3','KA-08'],
 GH:{'2015':['VKF BSR 14-15 Z. 3.2','VKF BSR 14-15 Z. 3.2 (AH Wohnbauten Ziff. 4.2.2)','GH-01'],'2026':['BSV 2026 E Art. 66','BSV 2026 E Art. 66, 444 Abs. 1 Bst. b','GH-02']}
};
const qq=(x,reg)=>Array.isArray(x)?x:x[reg];

/* ---------- Angaben (Vorgaben: Wohnbau, Öl/Gas-Feuerung klein, Fassade nicht brennbar) ---------- */
const DEF={feu:'klein',beg:false,fbr:false,nbr:false,nbz:'',hoehe:'auto'};
const FEU=[['keine','keine (Wärmepumpe)'],['klein','Öl/Gas ≤ 350 kW'],['holz','Holz ≤ 70 kW'],['gross','gross (Holz > 70 / Öl, Gas > 350 kW)']];
const S=()=>{const M=C.M;M.pruef=M.pruef||{};return Object.assign({},DEF,M.pruef.bs2||{})};
const P=()=>Object.assign({typ:C.gebArt().typ,reg:'2015',ter:''},C.M.pruef||{});
const num=v=>v===''||v==null||isNaN(+v)?null:+v;

/* ---------- Hilfen ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const f2=x=>(+x).toFixed(2),cm=x=>Math.round(x*100);
const segDist=(p,a,b)=>{const ab=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),ab)/(dot(ab,ab)||1)));return len(sub(p,add(a,mul(ab,t))))};
const polyDist=(A,B)=>{let d=1e9;for(const p of A)for(let i=0;i<B.length;i++)d=Math.min(d,segDist(p,B[i],B[(i+1)%B.length]));for(const p of B)for(let i=0;i<A.length;i++)d=Math.min(d,segDist(p,A[i],A[(i+1)%A.length]));return d};
const isAW=w=>C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm');
const isGar=r=>r&&/garage|einstell|carport/i.test(r.name||'');
const isHeiz=r=>r&&/heiz|feuer/i.test(r.name||'');
const isTH=r=>r&&/treppenhaus/i.test(r.name||'');
const EIV={'':0,ohne:0,E30:0,EI30:30,EI60:60,EI90:90};
// Feuerwiderstand einer Wand: von Hand (bsk) oder aus dem Wandtyp (Annahme: Beton ≥ 12 cm EI 90, Mauerwerk ≥ 10 cm EI 60, Leichtbau ohne)
function wallEI(w){if(w.bsk!=null&&w.bsk!=='')return EIV[w.bsk]||0;const L=(C.WT[w.type]||{layers:[]}).layers;let e=0;for(const [m,t] of L){if(m==='beton'&&t>=.12)e=Math.max(e,90);else if((m==='mauer'||m==='beton')&&t>=.1)e=Math.max(e,60)}return e}
const wallEItxt=w=>{const e=wallEI(w);return e?'EI '+e:'ohne Feuerwiderstand'};
const roomAt=(q,lv)=>C.M.rooms.find(r=>r.lv===lv&&C.inPoly(q,r.poly));
// Räume beidseits einer Wand (Stichproben entlang der Achse): [[RaumA, RaumB], …], null = aussen/kein Raum
function sides(w){const I=C.infC.get(w.id)||C.info(w),out=[];if(!I||!I.L)return out;const o=I.T/2+.15;
 for(let k=1;k<10;k++){const s=I.L*k/10;out.push([roomAt(C.pt(I,s,o),w.lv),roomAt(C.pt(I,s,-o),w.lv)])}return out}
function doorSides(o){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;const I=C.infC.get(w.id)||C.info(w),c=C.pt(I,o.t,0),d=I.T/2+.3;return[roomAt(add(c,mul(I.n,d)),w.lv),roomAt(add(c,mul(I.n,-d)),w.lv),w,I]}
const doors=()=>C.M.open.filter(o=>o.kind==='tuer'&&o.art!=='nische'&&o.art!=='durchbruch');
const lvsSorted=()=>C.M.levels.slice().sort((a,b)=>a.z-b.z);
function heights(){const lvs=lvsSorted(),top=lvs[lvs.length-1];let RG=null;try{RG=C.roofGeo()}catch(_){}const zTop=RG?RG.zTop:(top?top.z+top.h:0),ter=num(P().ter)??0;return{RG,zTop,H:zTop-ter}}
function hoeheKlasse(H){const s=S();if(s.hoehe==='gering')return'gering';if(s.hoehe==='mittel')return'mittel';return H<=11+1e-6?'gering':'mittel'}

/* ---------- Fluchtweg bis ins Freie (Luftlinie im Geschoss + Treppenlauf) ---------- */
function fluchtFrei(){const M=C.M,lvs=lvsSorted(),por=new Map(lvs.map(l=>[l.id,[]]));let nEx=0;
 for(const o of doors()){if(o.ea==='garage')continue;const w=M.walls.find(x=>x.id===o.wall);if(!w||!isAW(w))continue;const I=C.infC.get(w.id)||C.info(w);if(!por.has(w.lv))continue;por.get(w.lv).push({p:C.pt(I,o.t,0),c:0});nEx++}
 const links=[];for(const s of M.stairs){const i=lvs.findIndex(l=>l.id===s.lv);if(i<0||!lvs[i+1])continue;const G=C.stairGeo(s),L=G.c.L,a=s.a,b=G.P(L,0);
  const A={p:a,c:1e9},B={p:b,c:1e9};por.get(lvs[i].id).push(A);por.get(lvs[i+1].id).push(B);links.push({A,B,L,la:lvs[i].id,lb:lvs[i+1].id})}
 const D=(lv,q)=>Math.min(1e9,...por.get(lv).map(x=>x.c+len(sub(q,x.p))));
 for(let it=0;it<lvs.length+2;it++)for(const k of links){k.A.c=Math.min(k.A.c,k.L+D(k.lb,k.B.p));k.B.c=Math.min(k.B.c,k.L+D(k.la,k.A.p))}
 const res=[];for(const l of lvs){let worst=null;for(const r of M.rooms.filter(r=>r.lv===l.id))for(const q of r.poly){const d=D(l.id,q);if(!worst||d>worst.d)worst={d,r}}if(worst)res.push({l,...worst})}
 return{nEx,res}}

/* ---------- Prüfung ---------- */
export function pruefen(){const M=C.M,p=P(),s=S(),reg=p.reg==='2026'?'2026':'2015',mfh=p.typ==='mfh',out=[];C.joints();
 const add_=(t,txt,id,q)=>out.push([t,`${txt} (${q[0]}).`,id||null,`${q[1]} · Regel ${q[2]}`]);
 const {RG,zTop,H}=heights(),hk=hoeheKlasse(H),lvs=lvsSorted();
 // Fluchtweg bis ins Freie: Wohnhaus bis 2 Wohnungen (beim MFH misst mod/pruefung.js bis zur Treppe)
 if(!mfh&&M.rooms.length){const F=fluchtFrei(),q=Q.FWE[reg];
  if(!F.nEx)add_('i','Keine Aussentür im Modell: Fluchtweg bis ins Freie nicht geprüft',null,q);
  else for(const r of F.res){if(r.d>=1e8)add_('w',`${r.l.name}: kein Weg über eine Treppe ins Freie`,r.r.id,q);else if(r.d>35+1e-6)add_('f',`${r.l.id} · ${r.r.name}: Fluchtweg bis ins Freie ${f2(r.d)} m (Luftlinie, über Treppe), max. 35 m`,r.r.id,q)}}
 if(mfh){const tu=Q.TU[reg],tmin=reg==='2026'?.8:.9,FA=C.FA!=null?C.FA:.12;
  // Treppenhäuser ab 900 m² Geschossfläche
  for(const l of lvs){const A=M.rooms.filter(r=>r.lv===l.id).reduce((a,r)=>a+Math.abs(C.polyArea(r.poly)),0);const i=lvs.indexOf(l),n=M.stairs.filter(st=>st.lv===l.id||(i>0&&st.lv===lvs[i-1].id)).length;
   if(A>900&&n<2)add_('w',`${l.name}: ${Math.round(A)} m² Geschossfläche mit ${n} Treppe – ab 900 m² zwei Treppenhäuser`,M.rooms.find(r=>r.lv===l.id).id,Q.TH[reg])}
  // Türen in Fluchtwegen: Ausgang und Türen zum Treppenhaus
  for(const o of doors()){if(o.ea==='garage')continue;const ds=doorSides(o);if(!ds)continue;const [r1,r2,w]=ds,aus=isAW(w),th=isTH(r1)||isTH(r2);if(!aus&&!th)continue;const was=aus?'Ausgang':'Tür zum Treppenhaus';
   const db=C.durchgang?C.durchgang(o):o.w,dh=C.durchgang?C.durchgang(o,'h'):o.h;/* mod:leibung lichtes Mass zwischen den Rahmen, nicht das Rohmass */if(dh<2.0-0.005)add_('f',`${C.on(o)} (${was}): lichte Höhe ${cm(dh)} cm, mind. 200 cm`,o.id,tu);
   if(th&&!aus&&db<tmin-0.005)add_('f',`${C.on(o)} (${was}): lichte Breite ${cm(db)} cm, mind. ${cm(tmin)} cm`,o.id,tu)}
  // Korridore: lichte Höhe 2.10 m
  for(const r of M.rooms.filter(r=>r.nutz==='Verkehr')){const l=C.lvOf(r.lv);if(!l)continue;const lh=l.h-FA-.20;if(lh<2.1-0.005)add_('f',`${r.lv} · ${r.name}: Fluchtweg lichte Höhe ${f2(lh)} m, mind. 2.10 m`,r.id,tu)}
  // Treppen: Podest nach 20 Stufen (BSV 2026), gewendelt über 11 m 1.50 m breit
  for(const st of M.stairs){const f=(st.fx&&st.fx.form)||'gerade',c=C.stairCalc(st);
   if(reg==='2026'&&!['L','U'].includes(f)&&c.n>20)add_('f',`Treppe ${st.id}: ${c.n} Stufen ohne Podest, spätestens nach 20 Stufen ein Podest`,st.id,Q.PO);
   if(['v4','v2','wendel'].includes(f)&&hk==='mittel'&&st.w<1.5-0.005)add_('f',`Treppe ${st.id}: gewendelt, Laufbreite ${cm(st.w)} cm, über 11 m mind. 150 cm`,st.id,qq(Q.TW,reg))}
  // Treppenhaus: eigener Brandabschnitt
  const req=hk==='gering'?30:60,ba=qq(Q.BA,reg);
  for(const r of M.rooms.filter(isTH)){for(const w of M.walls.filter(w=>w.lv===r.lv&&!isAW(w))){const sd=sides(w).find(([a,b])=>(a===r&&b&&b!==r)||(b===r&&a&&a!==r));if(sd&&wallEI(w)<req)add_('f',`Wand ${w.id} am ${r.name}: ${wallEItxt(w)}, Treppenhaus mind. ${hk==='gering'?'EI 30':'REI 60'}`,w.id,ba)}
   for(const o of doors()){const ds=doorSides(o);if(!ds)continue;const [a,b,w]=ds;if(isAW(w)||!(a===r||b===r))continue;const ot=a===r?b:a;if(!ot)continue;const v=o.bsk||'';const okE=ot.nutz==='Verkehr'?['E30','EI30','EI60','EI90']:['EI30','EI60','EI90'];
    if(!okE.includes(v))add_('f',`${C.on(o)} zwischen ${r.name} und ${ot.name}: ${v?v.replace('EI','EI ').replace(/^E3/,'E 3'):'ohne Brandschutz'}, mind. ${ot.nutz==='Verkehr'?'E 30':'EI 30'}`,o.id,ba)}}
  // Heizraum
  const fe=s.feu==='gross'?60:30;
  for(const r of M.rooms.filter(isHeiz)){for(const w of M.walls.filter(w=>w.lv===r.lv&&!isAW(w))){const sd=sides(w).find(([a,b])=>(a===r&&b&&b!==r)||(b===r&&a&&a!==r));if(sd&&wallEI(w)<fe)add_('f',`Wand ${w.id} am Heizraum «${r.name}»: ${wallEItxt(w)}, mind. EI ${fe}`,w.id,Q.FE)}
   for(const o of doors()){const ds=doorSides(o);if(!ds||isAW(ds[2]))continue;if(!(ds[0]===r||ds[1]===r))continue;if((EIV[o.bsk||'']||0)<30)add_('f',`${C.on(o)} zum Heizraum «${r.name}»: ${o.bsk?o.bsk:'ohne Brandschutz'}, mind. EI 30`,o.id,Q.FE)}}}
 // Garage / Einstellraum gegen Wohnteil (alle Gebäude)
 const gq=qq(Q.GA,reg);
 for(const r of M.rooms.filter(isGar)){for(const w of M.walls.filter(w=>w.lv===r.lv&&!isAW(w))){const sd=sides(w).find(([a,b])=>(a===r&&b&&!isGar(b))||(b===r&&a&&!isGar(a)));if(sd&&wallEI(w)<30){const ot=sd[0]===r?sd[1]:sd[0];add_('f',`Wand ${w.id} zwischen ${r.name} und ${ot.name}: ${wallEItxt(w)}, Garage zum Wohnteil mind. EI 30`,w.id,gq)}}
  for(const o of doors()){const ds=doorSides(o);if(!ds)continue;const [a,b,w]=ds;if(isAW(w)||!(a===r||b===r))continue;const ot=a===r?b:a;if(!ot||isGar(ot))continue;
   if((EIV[o.bsk||'']||0)<30)add_('f',`${C.on(o)} zwischen ${r.name} und ${ot.name}: ${o.bsk?o.bsk:'ohne Brandschutz'}, mind. EI 30 selbstschliessend`,o.id,gq)}}
 // Brandschutzabstand zu Nachbargebäuden (Situation)
 const geb=((M.gel&&M.gel.geb)||[]).filter(b=>Array.isArray(b.poly)&&b.poly.length>2);
 if(geb.length){const pcs=[];for(const w of M.walls.filter(w=>isAW(w))){const l=C.lvOf(w.lv);if(!l||l.z+l.h<0.05)continue;C.wallPieces(w,(i,pp)=>pcs.push({w:w.id,p:pp.map(q=>[q[0],q[1]])}))}
  const n=(s.fbr?1:0)+(s.nbr?1:0),q=qq(Q.AB,reg);let req;
  if(reg==='2026')req=(hk==='gering'||!mfh)?4:7;else req=(!mfh||hk==='gering')?[4,5,6][n]:[5,7.5,10][n];
  geb.forEach((b,i)=>{let best=null;for(const pc of pcs){const d=polyDist(pc.p,b.poly);if(!best||d<best.d)best={d,w:pc.w}}if(!best||best.d>=req-0.005)return;
   const mass=reg==='2026'?(best.d>4?'Aussenwand beidseitig EI 30 oder Bekleidung RF1':best.d>2?'beidseitig EI 30, Bekleidung RF1, Öffnungen 1 m versetzt':'einseitig EI 30, Öffnungen EI 30 nicht öffenbar'):'Aussenwand EI 30 mit RF1-Bekleidung, Öffnungen EI 30';
   add_('f',`Brandschutzabstand zu Nachbargebäude ${i+1}: ${f2(best.d)} m, mind. ${f2(req)} m – Ersatzmassnahme: ${mass}`,best.w,q)})}
 // Fassade brennbar über 11 m
 if(s.fbr&&hk==='mittel')add_('f',`Fassade brennbar bei mittlerer Höhe (Gesamthöhe ${f2(H)} m${s.hoehe==='mittel'?', Höhe von Hand':''}): über 11 m RF1 oder geprüftes System`,null,qq(Q.GH,reg));
 // Kamine
 const top=lvs[lvs.length-1];
 for(const K of (M.kamine||[])){if(K.art&&K.art!=='kamin')continue;if(s.feu==='keine')continue;const ok=C.kOK(K),R=C.kRect(K);let zr=-1e9;if(RG)for(const qp of R)zr=Math.max(zr,RG.zAt(qp[0],qp[1]));
  if(RG&&RG.typ==='flach'&&s.beg&&ok<zr+2.0-0.004)add_('f',`Kamin: OK +${f2(ok)} – begehbares Flachdach verlangt 2.00 m über Dach (+${f2(zr+2.0)})`,K.id,Q.K2);
  if(s.feu==='gross'&&top){const e=C.extents(top.id),B=e?Math.min(e[2]-e[0],e[3]-e[1]):10,rq=Math.max(zTop+1.0,zTop+Math.min(5,.2*B));
   if(ok<rq-0.004)add_('f',`Kamin: OK +${f2(ok)} – grosse Feuerung verlangt +${f2(rq)}: 1.00 m über höchstem Gebäudeteil bzw. 0.2 × Gebäudebreite ${f2(B)} m`,K.id,Q.K7)}
  if(s.feu==='holz'&&geb.length){const near=geb.some(b=>C.inPoly([K.x,K.y],b.poly)||b.poly.some((q,i)=>segDist([K.x,K.y],q,b.poly[(i+1)%b.poly.length])<10));const nz=num(s.nbz);
   if(near&&nz==null)add_('i','Kamin: Nachbargebäude näher als 10 m – höchsten Punkt des Nachbarhauses unter «Brandschutz-Angaben» eintragen',K.id,Q.K6);
   else if(near&&nz>zTop&&ok<nz+.5-0.004)add_('f',`Kamin: OK +${f2(ok)} – höheres Nachbarhaus näher als 10 m verlangt +${f2(nz+.5)} (First Nachbar + 0.50 m)`,K.id,Q.K6)}
  if(RG&&RG.typ!=='flach'&&RG.cm!=null){const c=RG.X?K.y:K.x,hw=(RG.ce1-RG.ce0)/2,d=Math.abs(c-RG.cm);if(hw>0&&d>hw*.5)add_('w',`Kamin ${f2(d)} m vom First entfernt – Lage am oder nahe beim First wählen`,K.id,Q.K8)}
  if(RG&&RG.typ!=='flach'&&top){const e=C.extents(top.id);if(e){const out_=K.x<e[0]||K.x>e[2]||K.y<e[1]||K.y>e[3],inR=RG.X?(K.x>=RG.s0&&K.x<=RG.s1&&K.y>=RG.ce0&&K.y<=RG.ce1):(K.y>=RG.s0&&K.y<=RG.s1&&K.x>=RG.ce0&&K.x<=RG.ce1);
   if(out_&&inR&&ok<RG.zAt(K.x,K.y)+0.1)add_('f','Kamin mündet unter dem Dachvorsprung – bis über die Dachfläche führen',K.id,Q.K3)}}}
 return out}

/* ---------- Angaben über der Prüfliste ---------- */
const css=document.createElement('style');css.textContent=`#bs2{margin:0 0 4px;font-size:11px}#bs2>button{font:inherit;font-size:11px;border:1px solid #ccc;background:#fff;border-radius:12px;padding:2px 8px;cursor:pointer}
#bs2 .bs2f{display:none;border:1px solid #e3e3e3;border-radius:8px;padding:6px;margin-top:4px;background:#fafafa}#bs2.open .bs2f{display:block}
#bs2 label{display:grid;grid-template-columns:84px minmax(0,1fr);gap:4px;align-items:center;margin:3px 0}#bs2 select,#bs2 input[type=number]{font:inherit;font-size:11px;width:100%;box-sizing:border-box}#bs2 .bs2z{color:#555;margin-top:4px;line-height:1.35}`;
document.head.appendChild(css);
function box(){let d=document.getElementById('bs2');const ch=document.getElementById('checks');if(!ch)return null;
 if(!d){d=document.createElement('div');d.id='bs2';ch.parentNode.insertBefore(d,ch);
  d.addEventListener('click',e=>{const b=e.target.closest('button[data-bs2a]');if(b){d.classList.toggle('open');render(true)}});
  d.addEventListener('change',e=>{const k=e.target.dataset.bs2k;if(!k)return;const M=C.M;M.pruef=M.pruef||{};const v=Object.assign({},DEF,M.pruef.bs2||{});v[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;M.pruef.bs2=v;C.commit();render(true)})}
 return d}
function render(force){const d=box();if(!d)return;if(!force&&d.contains(document.activeElement)&&document.activeElement.tagName!=='BUTTON')return;
 const s=S(),p=P(),{H}=heights(),hk=hoeheKlasse(H),o=(k,v,arr)=>`<select data-bs2k="${k}">${arr.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${C.esc(b)}</option>`).join('')}</select>`,cb=(k,t)=>`<span><input type="checkbox" data-bs2k="${k}" style="width:auto"${s[k]?' checked':''}> ${t}</span>`;
 const kurz=`Wohnen · ${p.typ==='mfh'?'MFH':'bis 2 Wohnungen'} · ${hk==='gering'?'geringe Höhe':'mittlere Höhe'} · ${(FEU.find(f=>f[0]===s.feu)||FEU[1])[1].replace(/ \(.*\)/,'')}`;
 d.innerHTML=`<button data-bs2a="1" title="Angaben, die das Modell nicht kennt">Brandschutz-Angaben</button> <span style="color:#666">${C.esc(kurz)}</span>
 <div class="bs2f"><label>Nutzung <span>Wohnen (Nutzergruppe E)</span></label>
 <label>Gebäudehöhe ${o('hoehe',s.hoehe,[['auto',`auto: ${f2(H)} m, ${hk==='gering'?'gering':'mittel'}`],['gering','gering (≤ 11 m)'],['mittel','mittel (11–30 m)']])}</label>
 <label>Feuerung ${o('feu',s.feu,FEU)}</label>
 <label>Flachdach ${cb('beg','begehbar')}</label>
 <label>Fassade ${cb('fbr','brennbar')}</label>
 <label>Nachbarbau ${cb('nbr','brennbar')}</label>
 <label>First Nachbar <input type="number" step="0.01" data-bs2k="nbz" value="${C.esc(s.nbz)}" placeholder="m über ±0.00" title="höchster Punkt des Nachbarhauses, falls näher als 10 m (Holzfeuerung)"></label>
 <div class="bs2z">Gebäudetyp und Rechtsstand (VKF 2015 / BSV 2026) unter «Grundlagen». Feuerwiderstand von Türen und Wänden rechts im Eigenschaftenfeld.</div></div>`;
}

/* ---------- Eigenschaften: Feuerwiderstand je Tür und Wand ---------- */
C.HOOKS.propsAdd.push((el,id)=>{if(!el||!id)return'';const k=C.kindOf(id);
 if(k==='open'&&el.kind==='tuer'&&el.art!=='nische'&&el.art!=='durchbruch')return C.row('Brandschutz',`<select data-bs2="bsk" title="Feuerwiderstand der Tür (VKF)">${[['','ohne Anforderung'],['E30','E 30'],['EI30','EI 30 (selbstschliessend)'],['EI60','EI 60']].map(([a,b])=>`<option value="${a}"${(el.bsk||'')===a?' selected':''}>${b}</option>`).join('')}</select>`);
 if(k==='wall'){const v=el.bsk||'',auto=(()=>{const x=Object.assign({},el,{bsk:''});return wallEItxt(x)})();return C.row('Feuerwiderstand',`<select data-bs2="bsk" title="Feuerwiderstand der Wand (VKF)">${[['',`automatisch (${auto})`],['ohne','ohne'],['EI30','EI 30'],['EI60','EI 60'],['EI90','EI 90']].map(([a,b])=>`<option value="${a}"${v===a?' selected':''}>${b}</option>`).join('')}</select>`)}
 return''});
document.querySelector('#props')&&document.querySelector('#props').addEventListener('change',e=>{const k=e.target.dataset.bs2;if(!k)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;
 const v=e.target.value;if(v)el.bsk=v;else delete el.bsk;C.commit();C.say(v?'Brandschutz: '+e.target.selectedOptions[0].textContent+'.':'Brandschutz: ohne Angabe.')});

C.HOOKS.checks.push(pruefen);
C.HOOKS.refresh.push(()=>render());
C.HOOKS.start.push(()=>render(true));
C.HOOKS.commands.push(s=>{if(!/^brandschutz\b/.test(s))return;const L=(C.CHK||[]).filter(c=>c[3]&&/Regel /.test(c[3])&&/VKF|BSV|LRV/.test(c[3]));
 return L.length?`Brandschutz: ${L.length} Meldung${L.length>1?'en':''}.\n`+L.slice(0,6).map(c=>'- '+c[1]).join('\n'):'Brandschutz: keine weiteren Meldungen.'});
