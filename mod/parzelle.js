// mod:parzelle – Projektstart über die Parzelle (Christian 21.12.2026: «Basis für das Projekt … amtliche Vermessung … Ich müsste
// genau sagen können, welche Parzelle das ist … Wenn ich die Parzellennummer eingegeben habe, dann habe ich wenigstens mal
// Grundriss rundherum … wenn wir die Höhenlinien dazu haben, dann haben wir ja dort auch referenzierte Punkte. Das muss auch dann
// eingelesen werden.» – «Die Parzellennummer kommt ja eigentlich aus dem BAUZENTRO schon raus. Also muss ich sie im CAD nicht eingeben.»)
//  1. Quelle: Projektdaten (BAUZENTRO: parzelle, gemeinde, bfs, egrid; im Prototyp der Dialog Projektdaten › «im Prototyp
//     bearbeiten»). Steht eine Parzellennummer (oder EGRID) drin, sucht das CAD von selbst die Parzelle bei geo.admin.ch
//     (SearchServer origins=parcel, Identify ch.kantone.cadastralwebmap-farbe). Die Adresse ist nur noch Suchhilfe (die
//     automatische Adresssuche von mod/georef.js ruht, solange die Parzelle bekannt ist; nur wenn die Parzelle nicht gefunden wird).
//  2. Georeferenz: Gebäudemitte (leeres Projekt: Modell 0/0) = Parzellenmitte, über C.geo (mod/georef.js), danach von selbst
//     Nachbarparzellen, Gebäude, Strassen, Gelände über mod/umgebung.js (HOOKS.geoGefunden). Grenzpunkte in der Situation.
//     Was geo.admin.ch nicht liefert (Bodenbedeckung, Einzelobjekte, Höhenkoten der AV – nur kantonal/Geometer), steht da,
//     mit «Geometerplan laden».
//  3. Geometerplan (DXF in LV95, mod/unterlage3.js): Höhenkoten («T 476.18», «476.18», Fixpunkte «LFP3 471.22»), Punkte mit Z und
//     Höhenlinien (Elevation oder Beschriftung) → Geländepunkte im gewachsenen Terrain (C.GEL, M.gel.tp.gew); die Punkte des
//     Geländemodells in der Nähe (3 m) weichen. M.gel.geoPkt {on, pts:[[E,N,z,txt]], ks:[[E,N,z]], weg:[[E,N,z]], src, dz}.
//     Register Gelände › Geometer › «Geometer-Höhen» schaltet sie ein/aus; sichtbar in Situation und Grundriss (EG).
//  4. Deckung: Parzelle aus geo.admin.ch ↔ Liegenschaft im Geometerplan (grösste Abweichung der Grenzpunkte) und Höhenkoten ↔
//     swissALTI3D (Mittel) in der Situation rechts und in der Prüfung.
const C=window.CAD,H=C.HOOKS;
const API='https://api3.geo.admin.ch/rest/services';
const $=s=>document.querySelector(s);
const G=()=>C.GEL.G();
const esc=s=>C.esc(String(s??''));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const toLV=p=>{const g=G();return g.o?add(g.o,RT(p,g.rot||0)):null};
const toLoc=E=>{const g=G();return RT(sub(E,g.o),-(g.rot||0))};
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const mitte=P=>{let A=0,x=0,y=0;const o=P[0];for(let i=0;i<P.length;i++){const a=sub(P[i],o),b=sub(P[(i+1)%P.length],o),c=a[0]*b[1]-b[0]*a[1];A+=c;x+=(a[0]+b[0])*c;y+=(a[1]+b[1])*c}
 if(Math.abs(A)<1e-9){const s=P.reduce((s,q)=>add(s,q),[0,0]);return mul(s,1/P.length)}return add(o,[x/(3*A),y/(3*A)])};
const cen=P=>{const s=P.reduce((s,q)=>add(s,q),[0,0]);return P.length?mul(s,1/P.length):[0,0]};
const segD=(p,a,b)=>{const v=sub(b,a),L2=v[0]*v[0]+v[1]*v[1]||1e-12,t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/L2));return len(sub(p,add(a,mul(v,t))))};
const inCH=(E,N)=>E>2.4e6&&E<2.9e6&&N>1.05e6&&N<1.35e6;
const num=v=>{const x=parseFloat(String(v??'').replace(/[’' ]/g,'').replace(',','.'));return isFinite(x)?x:null};
const f2=v=>(+v).toFixed(2);
const heute=()=>{const d=new Date();return d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear()};
const strip=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const gemName=s=>String(s||'').replace(/^\s*\d{4}\s+/,'').replace(/\s*\([A-Z]{2}\)\s*$/,'').trim();
const yieldF=()=>new Promise(r=>setTimeout(r,0));
const ST={busy:false,msg:'',tm:null,lauf:0,fehl:false};
const FEHLT='Von geo.admin.ch kommen Parzellen, Gebäude, Strassen und das Gelände (swissALTI3D). Bodenbedeckung, Einzelobjekte und die Höhenkoten der amtlichen Vermessung gibt es nur beim Kanton (AGIS) bzw. beim Geometer: dafür den Geometerplan (DXF) laden.';

/* ================= Projektdaten ================= */
const pk=()=>C.pkGet();
const nrOf=p=>String(p.parzelle||'').replace(/^\s*(?:parz(?:elle)?\.?|nr\.?|kat\.?)\s*/i,'').trim();
const egOf=p=>String(p.egrid||'').replace(/\s+/g,'').toUpperCase();
const keyOf=p=>{const nr=nrOf(p),eg=egOf(p);if(!nr&&!eg)return'';return[nr,gemName(p.gemeinde),String(p.bfs||'').trim(),eg].join('|').toLowerCase()};
const adrKey=p=>{const a=String(p.adresse||'').trim();return a?(a+'|'+String(p.gemeinde||'').trim()).toLowerCase():''};// wie mod/georef.js keyOf
// BAUZENTRO kann die Projektdaten auch direkt in window.BZ_SERVER.projekt mitgeben
function ausServer(){const s=window.BZ_SERVER,P=s&&typeof s.projekt==='object'&&s.projekt;if(!P)return;const p=pk();let n=0;
 for(const [k,al] of [['parzelle',['parzelle','parzellennr','parzelle_nr']],['bfs',['bfs','bfsnr','bfs_nr']],['egrid',['egrid','egris_egrid']],['gemeinde',['gemeinde']]]){
  const a=al.find(x=>P[x]!=null&&String(P[x]).trim()!=='');if(a&&!String(p[k]||'').trim()){p[k]=String(P[a]).trim();n++}}
 if(!String(p.gemeinde||'').trim()&&(P.plz||P.ort)){p.gemeinde=[P.plz,P.ort].filter(Boolean).join(' ');n++}
 if(n&&!p.quelle)p.quelle='BAUZENTRO'}

/* ================= geo.admin.ch ================= */
const getJ=url=>C.georef&&C.georef.getJ?C.georef.getJ(url):fetch(url).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
const ptUrl=(layer,E,N,geom)=>`${API}/all/MapServer/identify?geometry=${E.toFixed(2)},${N.toFixed(2)}&geometryType=esriGeometryPoint&layers=all:${layer}&mapExtent=${(E-100).toFixed(0)},${(N-100).toFixed(0)},${(E+100).toFixed(0)},${(N+100).toFixed(0)}&imageDisplay=200,200,96&tolerance=0&sr=2056&returnGeometry=${geom?'true':'false'}${geom?'&geometryFormat=geojson':''}&lang=de`;
function ringOf(gm){if(!gm)return null;let r=null;if(gm.type==='Polygon')r=gm.coordinates[0];else if(gm.type==='MultiPolygon')r=gm.coordinates[0][0];else if(gm.rings)r=gm.rings[0];
 if(!r)return null;let P=r.map(q=>[+q[0],+q[1]]).filter(q=>isFinite(q[0])&&isFinite(q[1]));if(P.length>3&&len(sub(P[0],P[P.length-1]))<1e-6)P.pop();return P.length>=3?P:null}
function parzAus(j){const out=[];for(const r of (j&&j.results)||[]){if(r.layerBodId&&r.layerBodId!=='ch.kantone.cadastralwebmap-farbe')continue;const a=r.attributes||r.properties||{};
  out.push({nr:String(a.number??a.nummer??a.parcel_number??a.label??'').trim(),egrid:String(a.egris_egrid??a.egrid??'').trim().toUpperCase(),bfs:String(a.bfsnr??a.bfs_nr??a.bfs??'').trim(),gem:String(a.gemeinde??a.municipality??a.gemname??'').trim(),ring:ringOf(r.geometry)})}
 return out.filter(o=>o.ring)}
const tok=(s,t)=>new RegExp('(^|[^0-9a-z])'+String(t).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^0-9a-z])').test(String(s).toLowerCase());
async function finden(p){const nr=nrOf(p),eg=egOf(p),gem=gemName(p.gemeinde),bfs=String(p.bfs||'').trim(),V=[];let egAnders='';
 if(eg)V.push({q:eg,eg:true});if(nr)V.push({q:(gem?gem+' ':'')+nr});let gefunden=false;
 for(const v of V){const j=await getJ(`${API}/api/SearchServer?searchText=${encodeURIComponent(v.q)}&type=locations&origins=parcel&sr=2056&limit=10&lang=de`);
  const R=((j&&j.results)||[]).map(r=>r.attrs||{}).filter(a=>!a.origin||a.origin==='parcel').map(a=>{const lab=strip(a.label),det=String(a.detail||'');let s=0;
   if(v.eg){if(tok(det,eg)||String(a.featureId||'').toUpperCase()===eg)s+=10}else{if(!tok(lab,nr)&&!tok(det,nr))return null;s+=5;if(gem&&(lab.toLowerCase().includes(gem.toLowerCase())||det.toLowerCase().includes(gem.toLowerCase())))s+=3;else if(gem)s-=4;if(bfs&&tok(det,bfs))s+=3}
   return{a,lab,s}}).filter(Boolean).sort((x,y)=>y.s-x.s);
  for(const c of R.slice(0,4)){let E=num(c.a.y),N=num(c.a.x);if(E==null||N==null)continue;if(E<N)[E,N]=[N,E];if(!inCH(E,N))continue;gefunden=true;
   const L=parzAus(await getJ(ptUrl('ch.kantone.cadastralwebmap-farbe',E,N,true)));
   const par=L.find(o=>v.eg?(!o.egrid||o.egrid===eg):(!o.nr||o.nr===nr))||null;if(!par)continue;
   if(v.eg&&nr&&par.nr&&par.nr!==nr){egAnders=par.nr;continue}// EGRID gehört zu einer anderen Nummer: Nummer gilt, Hinweis
   if(!par.nr)par.nr=nr;if(!par.egrid&&v.eg)par.egrid=eg;if(!par.gem)par.gem=gem;if(!par.bfs)par.bfs=bfs;
   return{par,label:c.lab,egAnders}}}
 return{par:null,gefunden,egAnders}}
function fail(t){ST.busy=false;ST.fehl=true;ST.msg=t;C.say(t);props();if(C.ul3&&C.ul3.startZeigen)C.ul3.startZeigen();return t}
async function suchen(auto){const p=pk();ausServer();const nr=nrOf(p),eg=egOf(p);
 if(!nr&&!eg)return fail('Parzellennummer fehlt – sie kommt aus BAUZENTRO (im Prototyp: Projektdaten › «im Prototyp bearbeiten»).');
 if(ST.busy)return'Parzelle wird schon gesucht …';ST.busy=true;ST.fehl=false;const lauf=++ST.lauf;p.parzq=keyOf(p);
 const was='Parzelle '+(nr||eg)+(gemName(p.gemeinde)?' '+gemName(p.gemeinde):'');ST.msg='Suche '+was+' bei geo.admin.ch …';if(!auto)C.say(ST.msg);props();
 let r;try{r=await finden(p)}catch(e){if(lauf!==ST.lauf)return'';const t=`${was}: geo.admin.ch ist von hier aus nicht erreichbar. Lage über die Adresse (Georeferenz) oder den Geometerplan (DXF) laden.`;fail(t);if(String(p.adresse||'').trim()&&C.geo&&!C.geo.ok&&C.geo.suchen)C.geo.suchen(true);return t}
 if(lauf!==ST.lauf)return'';
 if(!r.par){const t=`${was} bei geo.admin.ch nicht gefunden${r.gefunden?' (Fläche nicht abfragbar)':''}. Gemeinde und Nummer in den Projektdaten prüfen`+(String(p.adresse||'').trim()?' – ich suche über die Adresse.':'.');
  fail(t);if(String(p.adresse||'').trim()&&C.geo&&C.geo.suchen)C.geo.suchen(true);return t}
 let bfsNeu='',gemNeu='';try{const m=mitte(r.par.ring),gj=await getJ(ptUrl('ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill',m[0],m[1],false));
  for(const x of (gj&&gj.results)||[]){if(x.layerBodId&&!/gemeinde/.test(x.layerBodId))continue;const a=x.attributes||x.properties||{},b=a.bfs_nummer??a.gde_nr??a.bfsnr??x.featureId??x.id;if(b!=null&&/^\d{1,4}$/.test(String(b).trim())){bfsNeu=String(b).trim();gemNeu=String(a.gemname??a.name??'').trim();break}}}catch(e){}
 if(lauf!==ST.lauf)return'';ST.busy=false;
 if(!r.par.bfs)r.par.bfs=bfsNeu;if(!r.par.gem)r.par.gem=gemNeu;
 return uebernehmen(r.par,r.label,r.egAnders?{eg,nr:r.egAnders}:null)}

/* ================= Übernehmen: Parzelle = Basis ================= */
function uebernehmen(par,label,egw){const g=G(),R=par.ring.slice();if(area(R)<0)R.reverse();const cLV=mitte(R),fl=Math.abs(area(R));
 const vorher=g.parzQ,anders=vorher&&(vorher.nr!==par.nr||(vorher.egrid&&par.egrid&&vorher.egrid!==par.egrid));
 const fremd=!vorher&&g.parz.length>2&&g.o&&len(sub(toLV(mitte(g.parz)),cLV))>3;
 if(anders||fremd){// andere Parzelle: automatische Umgebung der alten Lage weg, sie kommt neu
  g.nb=g.nb.filter(o=>!o.auto);g.geb=g.geb.filter(o=>!o.auto);g.strL=[];if(g.dtm&&g.dtm.auto){trennen();g.tp.gew=[];g.dtm=null}g.umg=null;g.parz=[];g.edges=[]}
 const Hh=C.GEL.footHull(),bc=Hh.length>2?cen(Hh):[0,0];let lage='';
 if(!g.o){g.o=sub(cLV,RT(bc,g.rot||0));lage=Hh.length>2?'Gebäudemitte = Parzellenmitte':'Projektnullpunkt = Parzellenmitte'}
 else{const d=len(sub(toLV(bc),cLV));if(d>25){const n=sub(cLV,RT(bc,g.rot||0));C.geo.set({E:n[0],N:n[1]});lage=`Projekt um ${Math.round(d)} m auf die Parzelle verlegt`}}
 const p=pk();// erst nach C.geo.set: pkGet() legt M.plankopf neu an
 const P=R.map(toLoc);const same=g.parz.length===P.length;g.parz=P;if(!same||!g.edges||g.edges.length!==P.length)g.edges=P.map(()=>({t:'n'}));
 g.nr=par.nr;g.parzLV=R.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)]);g.parzQ={nr:par.nr,egrid:par.egrid,bfs:par.bfs,gem:par.gem,fl:Math.round(fl),am:heute(),label:label||''};if(egw)g.parzQ.egw=egw;// EGRID der Projektdaten gehört zu einer anderen Parzelle
 for(const [k,v] of [['parzelle',par.nr],['egrid',par.egrid],['bfs',par.bfs],['gemeinde',par.gem]]){if(v&&!String(p[k]||'').trim())p[k]=String(v)}
 for(const [k,v] of [['egrid',par.egrid],['bfs',par.bfs]])if(v&&String(p[k]||'').trim().toUpperCase()!==String(v).toUpperCase())p[k]=String(v);// gefunden über Gemeinde + Nummer: EGRID/BFS der Fundstelle gelten
 p.parzq=keyOf(p);const ak=adrKey(p);if(ak)p.geoq=ak;// Adresse nur noch Suchhilfe
 C.commit();
 let t=`Parzelle ${par.nr}${par.gem?' '+par.gem:''} aus der amtlichen Vermessung (geo.admin.ch): ${Math.round(fl)} m²${par.egrid?', EGRID '+par.egrid:''}${par.bfs?', BFS '+par.bfs:''}.`+(lage?' '+lage+'.':'')+(egw?` Hinweis: das EGRID der Projektdaten (${egw.eg}) gehört zu Parzelle ${egw.nr} – wohl die Stammparzelle vor einer Abparzellierung. Es gilt die Parzellennummer ${par.nr}; EGRID in BAUZENTRO nachführen. Zeigt die Vermessung noch die alte Grenze: Grenzpunkte ziehen oder Koordinaten aus dem Mutationsplan rechts einfügen › «Als Parzelle».`:'');
 for(const f of H.geoGefunden||[])try{const x=f({E:cLV[0],N:cLV[1],parzNeu:true});if(x)t+=' '+x}catch(e){console.warn(e)}// mod:umgebung: Gebäude ins Baufeld, Umgebung laden
 ST.msg=t+' Umgebung und Gelände werden geladen.';C.say(ST.msg);props();if(C.georef&&C.georef.dlgDraw)C.georef.dlgDraw();if(C.ul3&&C.ul3.startZeigen)C.ul3.startZeigen();return ST.msg}

// von selbst: Parzellennummer (BAUZENTRO/Projektdaten) neu oder geändert
function planen(){const p=pk(),k=keyOf(p);if(!k)return;const ak=adrKey(p);
 const g=G();if(k===p.parzq)return;
 // Parzelle liegt schon da (z. B. über die Adresse gekommen): nicht nochmals suchen
 if(g.parz.length>2&&g.nr&&g.nr===nrOf(p)&&(!egOf(p)||!g.parzQ||!g.parzQ.egrid||g.parzQ.egrid===egOf(p))){p.parzq=k;return}
 if(ak)p.geoq=ak;if(ST.busy||ST.tm)return;ST.tm=setTimeout(()=>{ST.tm=null;const q=pk();if(keyOf(q)&&keyOf(q)!==q.parzq&&!ST.busy)suchen(true)},500)}
H.refresh.push(()=>{planen();heilen()});
H.start.push(()=>{ST.lauf++;ST.busy=false;ST.msg='';ST.fehl=false;clearTimeout(ST.tm);ST.tm=null;ausServer()});

/* ================= Geometerplan: Höhen lesen ================= */
const KOTE=/^(?:([A-Za-z]{1,4})\s*\d{0,3}\s*[:=]?\s*)?\+?(\d{3,4}[.,]\d{1,3})\s*(?:m(?:\s*ü\.?\s*M\.?)?)?$/;
const hkLay=l=>/^0?14\d\d(?!\d)/.test(String(l).trim())||(C.ul3&&C.ul3.avKat&&C.ul3.avKat(l)==='hk');
const zOk=z=>isFinite(z)&&z>200&&z<4800;
async function hoehenLesen(text){
 const N=text.length;let i=0,code=0,val='',sec=null,cur=null,poly=null,n=0,t0=performance.now();
 const next=()=>{if(i>=N)return false;let e=text.indexOf('\n',i);if(e<0)e=N;code=parseInt(text.slice(i,e));i=e+1;e=text.indexOf('\n',i);if(e<0)e=N;val=text.slice(i,e).trim();i=e+1;return true};
 const K=[],INT=[],SYM=[],PZ=[],KV=[],KO=[];// Koten-Texte, ganze Zahlen (Kurvenbeschriftung), Symbole ohne Z, Punkte mit Z, Kurven mit Z, Kurven ohne Z
 const fin=()=>{const d=cur;cur=null;if(!d)return;const t=d.t,l=d.l||'0';
  if(t==='TEXT'||t==='MTEXT'||t==='ATTRIB'){const s=String(d.s||'').replace(/\\P/g,' ').replace(/\\[A-Za-z][^;]*;/g,'').replace(/[{}]/g,'').replace(/[’']/g,'').trim();if(!s||!inCH(d.x,d.y))return;
   const m=s.match(KOTE);if(m){const z=+m[2].replace(',','.');if(zOk(z))K.push({x:d.x,y:d.y,z,h:d.h||1,s,pre:(m[1]||'').toUpperCase()})}else if(/^\d{3,4}$/.test(s)&&zOk(+s))INT.push({x:d.x,y:d.y,z:+s,hk:hkLay(l)})}
  else if(t==='POINT'||t==='INSERT'){if(!inCH(d.x,d.y))return;if(zOk(d.z))PZ.push({x:d.x,y:d.y,z:d.z});else{const k=C.ul3&&C.ul3.avKat?C.ul3.avKat(l):'';if(!/^(gp|parz|geb|hg)$/.test(k))SYM.push([d.x,d.y,k==='hk'||k==='fix'?0.7:1])}}// Grenzpunkte/Gebäude tragen keine Kote
  else if(t==='LINE'){if(!hkLay(l)||!inCH(d.x,d.y))return;const P=[[d.x,d.y],[d.x1,d.y1]];if(zOk(d.z)&&Math.abs((d.z1??d.z)-d.z)<0.01)KV.push({z:d.z,P});else KO.push({P})}
  else if(t==='LWPOLYLINE'){if(!hkLay(l)||!d.v||d.v.length<2||!inCH(d.v[0][0],d.v[0][1]))return;const P=d.v.map(q=>[q[0],q[1]]);if(d.f&1)P.push(P[0]);if(zOk(d.e))KV.push({z:d.e,P});else KO.push({P})}
  else if(t==='POLYLINE'){poly={l,e:d.z,f:d.f||0,v:[]}}
  else if(t==='VERTEX'&&poly){if(!((d.f||0)&128&&!((d.f||0)&64)))poly.v.push([d.x,d.y,d.z])}
  else if(t==='SEQEND'&&poly){const q=poly;poly=null;if(!hkLay(q.l)||q.v.length<2||!inCH(q.v[0][0],q.v[0][1]))return;const zs=q.v.map(v=>zOk(v[2])?v[2]:q.e);const P=q.v.map(v=>[v[0],v[1]]);if(q.f&1)P.push(P[0]);
   if(zs.every(z=>zOk(z)&&Math.abs(z-zs[0])<0.01))KV.push({z:zs[0],P});else if(zs.every(zOk))q.v.forEach((v,k)=>PZ.push({x:v[0],y:v[1],z:zs[k],k:1}));else KO.push({P})}};
 while(next()){
  if(++n%4000===0&&performance.now()-t0>12){await yieldF();t0=performance.now()}
  if(code===0){fin();if(val==='SECTION'){next();sec=val;continue}if(val==='ENDSEC'){sec=null;continue}if(sec==='ENTITIES')cur={t:val,x:NaN,y:NaN};continue}
  if(!cur)continue;
  switch(code){case 8:cur.l=val;break;
   case 10:if(cur.t==='LWPOLYLINE')(cur.v=cur.v||[]).push([+val,NaN]);else cur.x=+val;break;
   case 20:if(cur.t==='LWPOLYLINE'){if(cur.v&&cur.v.length)cur.v[cur.v.length-1][1]=+val}else cur.y=+val;break;
   case 30:cur.z=+val;break;case 11:cur.x1=+val;break;case 21:cur.y1=+val;break;case 31:cur.z1=+val;break;
   case 38:cur.e=+val;break;case 40:if(cur.t==='TEXT'||cur.t==='MTEXT'||cur.t==='ATTRIB')cur.h=+val;break;case 70:cur.f=+val;break;
   case 1:case 3:if(cur.t==='TEXT'||cur.t==='MTEXT'||cur.t==='ATTRIB')cur.s=(cur.s||'')+val;break}}
 fin();
 // Koten-Text an das nächste Symbol (Punkt/Block ohne Z) hängen
 const pts=[];for(const k of K){const r=Math.max(2.5,k.h*4);let b=null,bd=r;for(const q of PZ){const d=Math.hypot(q.x-k.x,q.y-k.y);if(d<bd&&Math.abs(q.z-k.z)<0.02){bd=d;b=[q.x,q.y]}}// Punkt mit derselben Höhe
  if(!b){bd=r;for(const s of SYM){const d=Math.hypot(s[0]-k.x,s[1]-k.y)*s[2];if(d<bd){bd=d;b=s}}}const q=b||[k.x,k.y];pts.push([q[0],q[1],k.z,k.s])}
 for(const q of PZ){if(pts.some(o=>Math.hypot(o[0]-q.x,o[1]-q.y)<3&&Math.abs(o[2]-q.z)<0.02))continue;pts.push([q.x,q.y,q.z,q.k?'':f2(q.z)])}
 // Kurven ohne Höhe: nächste Beschriftung (ganze Zahl) bis 4 m daneben
 for(const c of KO){let b=null,bd=4;for(const t of INT){for(let j=1;j<c.P.length;j++){const d=segD([t.x,t.y],c.P[j-1],c.P[j]);if(d<bd){bd=d;b=t}}}if(b)KV.push({z:b.z,P:c.P,lab:1})}
 // Kurven als Punkte alle 2 m (höchstens 3000)
 let tot=0;for(const c of KV)for(let j=1;j<c.P.length;j++)tot+=len(sub(c.P[j],c.P[j-1]));const st=Math.max(2,tot/3000),ks=[];
 for(const c of KV){let rest=0;for(let j=1;j<c.P.length;j++){const a=c.P[j-1],b=c.P[j],L=len(sub(b,a));let s=rest;while(s<=L){const q=add(a,mul(sub(b,a),L?s/L:0));ks.push([+q[0].toFixed(3),+q[1].toFixed(3),c.z]);s+=st}rest=s-L}}
 return{pts:pts.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3),Math.round(q[2]*1000)/1000,q[3]]),ks,nk:KV.length}}

/* ================= Gelände: Geometer-Höhen ins gewachsene Terrain ================= */
const KEY=q=>Math.round(q[0]*50)+'|'+Math.round(q[1]*50);// 2 cm
function geoLoc(X){return X.pts.map(q=>[...toLoc([q[0],q[1]]),q[2]]).concat(X.ks.map(q=>[...toLoc([q[0],q[1]]),q[2]])).map(q=>[+q[0].toFixed(3),+q[1].toFixed(3),q[2]])}
function trennen(){const g=G(),X=g.geoPkt;if(!X||!g.o||!X.drin)return;const S=new Set(geoLoc(X).map(KEY));
 g.tp.gew=g.tp.gew.filter(q=>!S.has(KEY(q))).concat((X.weg||[]).map(q=>[...toLoc([q[0],q[1]]),q[2]]).map(q=>[+q[0].toFixed(3),+q[1].toFixed(3),q[2]]));X.weg=[];X.drin=false;if(g.dtm)g.dtm.n=g.tp.gew.length}
function mischen(){const g=G(),X=g.geoPkt;if(!X||!X.on||!g.o)return;if(X.drin)trennen();const L=geoLoc(X);if(!L.length)return;
 const cell=3,grid=new Map(),k=(x,y)=>Math.floor(x/cell)+'|'+Math.floor(y/cell);for(const q of L){const kk=k(q[0],q[1]);if(!grid.has(kk))grid.set(kk,[]);grid.get(kk).push(q)}
 const nahe=q=>{const i=Math.floor(q[0]/cell),j=Math.floor(q[1]/cell);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const A=grid.get((i+a)+'|'+(j+b));if(A)for(const o of A)if(Math.hypot(o[0]-q[0],o[1]-q[1])<3)return true}return false};
 const bleibt=[],weg=[];for(const q of g.tp.gew){if(nahe(q)){const E=toLV(q);weg.push([+E[0].toFixed(3),+E[1].toFixed(3),q[2]])}else bleibt.push(q)}
 g.tp.gew=bleibt.concat(L);X.weg=weg;X.drin=true;X.sig=KEY(L[0])+'#'+L.length;if(g.dtm)g.dtm.n=g.tp.gew.length}
// mod/umgebung.js ersetzt beim Neuladen das Gelände (swissALTI3D): Geometer-Höhen dann wieder einmischen
let HEIL=false;
function heilen(){const g=G(),X=g.geoPkt;if(!X||!X.on||!g.o||HEIL||(C.umgebung&&C.umgebung.busy))return;const A=X.pts.concat(X.ks);if(!A.length)return;
 const k0=KEY(toLoc(A[0])),k1=KEY(toLoc(A[A.length-1]));let a=false,b=false;for(const q of g.tp.gew){const k=KEY(q);if(k===k0)a=true;if(k===k1)b=true;if(a&&b)return}HEIL=true;setTimeout(()=>{HEIL=false;const X2=G().geoPkt;if(!X2||!X2.on)return;X2.drin=false;X2.weg=[];mischen();C.commit()},0)}
async function ausPlan(text,name){const g=G();if(!g.o)return'';const R=await hoehenLesen(text);if(!R.pts.length&&!R.ks.length)return'';
 // Vergleich mit dem Geländemodell (vorher, ohne Geometer-Höhen)
 const alt=g.geoPkt;if(alt&&alt.drin)trennen();const dz=[];if(g.tp.gew.length>8)for(const q of R.pts){const z=C.GEL.hAt('gew',toLoc([q[0],q[1]]));if(z!=null&&isFinite(z))dz.push(q[2]-z)}
 // offensichtlich Falsches weglassen (Fläche, Nummer …): mehr als 30 m neben dem Geländemodell
 const med=dz.length?dz.slice().sort((a,b)=>a-b)[dz.length>>1]:0;let pts=R.pts;if(dz.length>=3){pts=R.pts.filter((q,i)=>Math.abs(dz[i]-med)<30)}
 const am=dz.length?dz.reduce((s,v)=>s+Math.abs(v),0)/dz.length:null;
 g.geoPkt={on:true,src:name,am:heute(),pts,ks:R.ks,nk:R.nk,weg:[],drin:false,dz:am==null?null:Math.round(am*100)/100};
 mischen();C.commit();props();
 return`Geometer-Höhen ins Gelände übernommen: ${pts.length} Höhenpunkte${R.nk?', '+R.nk+' Höhenlinien':''}`+(am!=null?` (im Mittel ${f2(am)} m neben swissALTI3D)`:'')+'. Register Gelände › «Geometer-Höhen» schaltet sie aus.'}
function umschalten(on){const g=G(),X=g.geoPkt;if(!X){C.say('Noch keine Höhen aus einem Geometerplan – zuerst den Geometerplan (DXF) laden.');return}
 X.on=on==null?!X.on:!!on;if(X.on)mischen();else trennen();C.commit();props();C.say(X.on?'Geometer-Höhen im Gelände (Höhenlinien, Schnitt, 3D).':'Geometer-Höhen ausgeschaltet – Gelände nur aus swissALTI3D.')}
// Geometerplan laden (mod/unterlage3.js): danach die Höhen lesen
function wrapLaden(){const u3=C.ul3;if(!u3||!u3.laden||u3.laden._pz)return;const o=u3.laden;
 const w=async function(file,base,text){if(text==null){try{text=await file.text()}catch(e){text=null}}const vor=new Set(alleUL().map(u=>u.id));const r=await o.call(this,file,base,text);
  try{const neu=alleUL().find(u=>!vor.has(u.id)&&u.g3&&u.g3.lv95);if(neu&&text){if(!G().o){C.say('Geometer-Höhen: zuerst die Lage (Parzelle) setzen, dann den Geometerplan nochmals laden.');}else{const t=await ausPlan(text,file.name||'Geometerplan');if(t){const d=deckung();C.say(t+(d?' '+d.t:''))}}}}catch(e){console.warn(e)}
  return r};w._pz=1;u3.laden=w}
const alleUL=()=>{const A=window.UNTERLAGE&&window.UNTERLAGE.UL;return A?Object.values(A).flat():[]};

/* ================= Deckung geo.admin.ch ↔ Geometerplan ↔ Gelände ================= */
function deckung(){const g=G();if(!g.parzLV||!g.parzLV.length)return null;const D3=C.ul3&&C.ul3.DATA;if(!D3)return null;
 let best=null;for(const u of alleUL()){if(!u.g3||!u.g3.lv95)continue;const D=D3[u.id];if(!D||!D.by||!D.by.parz||!D.by.parz.length)continue;const o=u.g3.o;
  const ds=g.parzLV.map(q=>{let m=1e9;for(const e of D.by.parz){const b=D.EB;if(q[0]<b[4*e]+o[0]-5||q[0]>b[4*e+2]+o[0]+5||q[1]<b[4*e+1]+o[1]-5||q[1]>b[4*e+3]+o[1]+5)continue;const s=D.ES[e],n=D.EN[e];
   for(let k=1;k<n;k++){const a=[D.P[2*(s+k-1)]+o[0],D.P[2*(s+k-1)+1]+o[1]],c=[D.P[2*(s+k)]+o[0],D.P[2*(s+k)+1]+o[1]];const d=segD(q,a,c);if(d<m)m=d}
   if(D.EC[e]&&n>2){const a=[D.P[2*(s+n-1)]+o[0],D.P[2*(s+n-1)+1]+o[1]],c=[D.P[2*s]+o[0],D.P[2*s+1]+o[1]];const d=segD(q,a,c);if(d<m)m=d}}return m});
  const mx=Math.max(...ds);if(!best||mx<best.mx)best={mx,u}}
 if(!best)return null;const X=g.geoPkt,mx=best.mx;
 const t=mx>50?'Die Parzelle aus geo.admin.ch liegt nicht im Geometerplan – anderer Ausschnitt oder anderes Koordinatensystem?':
  `Parzelle geo.admin.ch ↔ Geometerplan: ${mx<0.005?'deckungsgleich':'bis '+f2(mx)+' m'}`+(X&&X.dz!=null?` · Höhen ↔ swissALTI3D: im Mittel ${f2(X.dz)} m`:'')+'.';
 return{mx,t,warn:mx>0.5&&mx<=50,weit:mx>50,dz:X&&X.dz}}

/* ================= Zeichnen: Grenzpunkte, Geometer-Höhen ================= */
H.sitUnter=H.sitUnter||[];
H.sitUnter.push(({W,LW,Tm,Fs,vp})=>{const g=G();let o='';
 if(g.parzQ&&g.parz.length>2){const r=Math.max(2.2,Tm(.45));o+=`<g data-grenzpkt="1" pointer-events="none" fill="#fff" stroke="#111" stroke-width="${LW(.18)}">`+g.parz.map(q=>{const s=W(q);return`<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="${r.toFixed(1)}"/>`}).join('')+'</g>'}
 const X=g.geoPkt;if(X&&X.on&&X.drin&&g.o&&g.dtm){const r=Math.max(2.5,Tm(.6)),fs=Fs(1.6);o+=`<g data-geohp="sit" pointer-events="none">`+X.pts.map(q=>{const s=W(toLoc([q[0],q[1]]));
  return`<path d="M${(s[0]-r).toFixed(1)} ${s[1].toFixed(1)}h${(2*r).toFixed(1)}M${s[0].toFixed(1)} ${(s[1]-r).toFixed(1)}v${(2*r).toFixed(1)}" stroke="#7a4a1f" stroke-width="${LW(.18)}"/><text x="${(s[0]+r+1).toFixed(1)}" y="${(s[1]-2).toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT||'Arial'}" fill="#7a4a1f" paint-order="stroke" stroke="#fff" stroke-width="2">${f2(q[2])}</text>`}).join('')+'</g>'}
 return o});
const grundLv=()=>{const L=C.M.levels.slice().sort((a,b)=>a.z-b.z);return(L.find(l=>Math.abs(l.z)<0.01)||L.find(l=>l.z+l.h>0.05)||L[0]||{}).id};
H.planDraw.push(lv=>{if(C.viewMode!=='plan'&&C.viewMode!=='beide')return'';const g=G(),X=g.geoPkt;if(!X||!X.on||!g.o||lv!==grundLv())return'';
 const W=C.W2S,r=Math.max(3,C.T(.8)),fs=Math.max(7,C.T(1.6)),vw=C.svg.clientWidth,vh=C.svg.clientHeight,mitText=!alleUL().some(u=>u.g3&&u.vis&&u.lv===lv);let o='';// Geometerplan sichtbar: dessen Kote steht schon da, nur Markierung
 for(const q of X.pts){const s=W(toLoc([q[0],q[1]]));if(s[0]<-20||s[1]<-20||s[0]>vw+20||s[1]>vh+20)continue;
  o+=`<path d="M${(s[0]-r).toFixed(1)} ${s[1].toFixed(1)}h${(2*r).toFixed(1)}M${s[0].toFixed(1)} ${(s[1]-r).toFixed(1)}v${(2*r).toFixed(1)}" stroke="#7a4a1f" stroke-width="${C.lw(.18)}"/>`+(mitText?`<text x="${(s[0]+r+1).toFixed(1)}" y="${(s[1]-2).toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT||'Arial'}" fill="#7a4a1f">${f2(q[2])}</text>`:`<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="${(r*.9).toFixed(1)}" fill="none" stroke="#7a4a1f" stroke-width="${C.lw(.18)}"/>`)}
 return o?`<g data-geohp="plan" pointer-events="none">${o}</g>`:''});

/* ================= Situation rechts, Start-Hinweis ================= */
function boxHtml(){if(C.viewMode!=='sit')return'';const g=G(),p=pk(),q=g.parzQ,nr=nrOf(p),X=g.geoPkt,d=deckung();
 const kopf=q?`Parzelle ${esc(q.nr)}${q.gem?' · '+esc(q.gem):''}${q.bfs?' (BFS '+esc(q.bfs)+')':''} · ${esc(q.fl)} m²${q.egrid?' · EGRID '+esc(q.egrid):''} · geo.admin.ch, ${esc(q.am)}`:
  nr?`Parzelle ${esc(nr)}${gemName(p.gemeinde)?' · '+esc(gemName(p.gemeinde)):''} – ${ST.busy?'wird gesucht …':'noch nicht geladen'}`:'Parzellennummer fehlt – sie kommt aus BAUZENTRO (im Prototyp: Projektdaten).';
 return`<div data-pzbox="1"><p class="ttl" style="margin-top:10px">Parzelle (amtliche Vermessung)</p><p class="sub" data-pzkopf="1">${kopf}</p>${ST.msg&&!ST.busy?`<p class="sub" data-pzmsg="1">${esc(ST.msg)}</p>`:''}
 ${q&&q.egw?`<p class="sub" data-pzegw="1" style="color:#b45309">Das EGRID aus den Projektdaten (${esc(q.egw.eg)}) gehört zu Parzelle ${esc(q.egw.nr)} (vermutlich Stammparzelle vor der Abparzellierung). Es gilt Parzelle ${esc(q.nr)}; EGRID in BAUZENTRO nachführen. Alte Grenze in der Vermessung? Punkte ziehen oder Koordinaten des Mutationsplans unten einfügen › «Als Parzelle».</p>`:''}${q?`<p class="sub" data-pzfehlt="1">${esc(FEHLT)}</p>`:''}${d?`<p class="sub" data-pzdeck="1" style="color:${d.warn||d.weit?'#b45309':'#2f7a3a'}">${esc(d.t)}</p>`:''}
 ${X?`<label class="sub" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-pz="hoehen" ${X.on?'checked':''}> Geometer-Höhen: ${X.pts.length} Punkte${X.nk?', '+X.nk+' Höhenlinien':''} aus «${esc(X.src)}»</label>`:''}
 <div class="btns">${nr||egOf(p)?`<button class="ib" data-pz="suchen"${ST.busy?' disabled':''}>${q?'Parzelle neu laden':'Parzelle laden'}</button>`:'<button class="ib" data-pz="pk">Projektdaten</button>'}<button class="ib" data-pz="geometer" title="Geometerplan (DXF/DWG in LV95): Bodenbedeckung, Einzelobjekte, Höhenkoten">Geometerplan laden</button></div></div>`}
function props(){if(C.viewMode!=='sit')return;const b=$('[data-pzbox]');if(b)b.outerHTML=boxHtml();else C.renderProps&&C.renderProps()}
H.propsAdd.push(()=>boxHtml());
function pkOeffnen(){const b=$('#pjname');if(!b)return;b.click();setTimeout(()=>{const e=$('#pkDlg [data-pkedit]');if(e)e.click()},60)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-pz],[data-pzs]');if(!t||t.tagName==='INPUT')return;const a=t.dataset.pz||t.dataset.pzs;
 if(a==='suchen'||a==='laden'){pk().parzq='';suchen(false)}else if(a==='geometer'){if(C.ul3&&C.ul3.waehlen)C.ul3.waehlen()}else if(a==='pk')pkOeffnen()});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.pz==='hoehen')umschalten(t.checked)});
// Start-Hinweis (mod/unterlage3.js, Schritt 1): Parzelle statt Adresse; Adresse bleibt Suchhilfe
function startLi(geo,adr){const p=pk(),nr=nrOf(p),q=G().parzQ,gem=gemName(p.gemeinde);
 if(nr||egOf(p))return`<li class="${q?'ok':''}"><span>Parzelle ${esc(nr||egOf(p))}${gem?' '+esc(gem):''} → amtliche Vermessung</span><div class="r"><button type="button" data-pzs="laden"${ST.busy?' disabled':''}>${q?'Neu laden':'Laden'}</button><small style="align-self:center">${esc(p.quelle&&/BAUZENTRO/.test(p.quelle)?'aus BAUZENTRO':'aus den Projektdaten')}</small></div></li>`;
 return`<li class="${geo?'ok':''}"><span>Parzelle → amtliche Vermessung</span><div class="r"><small style="flex:1;align-self:center">Nummer kommt aus BAUZENTRO</small><button type="button" data-pzs="pk">Projektdaten</button></div>
<small>Ohne Parzellennummer: Lage / Adresse als Suchhilfe</small><div class="r"><input id="ul3adr" type="text" placeholder="Musterstrasse 5, 1234 Musterhausen" value="${esc(adr)}"><button type="button" data-ul3s="adr">Laden</button></div></li>`}

/* ================= Prüfung, Register, Befehle ================= */
H.checks.push(()=>{const out=[],d=deckung(),g=G();if(g.parzQ&&g.parzQ.egw)out.push(['w',`Projektdaten: Parzelle ${g.parzQ.nr}, das EGRID ${g.parzQ.egw.eg} gehört zu Parzelle ${g.parzQ.egw.nr} (Stammparzelle vor Abparzellierung?). Es gilt ${g.parzQ.nr}; EGRID in BAUZENTRO nachführen.`,null,'geo.admin.ch']);if(d&&d.warn)out.push(['w',`Die Parzelle aus geo.admin.ch und der Geometerplan liegen bis ${f2(d.mx)} m auseinander. Geometerplan prüfen (Massstab, Koordinatensystem) – sonst stimmen Grenzabstände nicht.`,null]);
 if(d&&d.weit)out.push(['w','Der Geometerplan zeigt nicht die Parzelle aus den Projektdaten (anderer Ausschnitt oder anderes Koordinatensystem).',null]);
 if(g.geoPkt&&g.geoPkt.on&&g.geoPkt.dz!=null&&g.geoPkt.dz>1)out.push(['w',`Die Höhen im Geometerplan liegen im Mittel ${f2(g.geoPkt.dz)} m neben dem Geländemodell swissALTI3D – Höhensystem prüfen (LN02/LHN95).`,null]);
 const p=pk();if(!g.parzQ&&nrOf(p)&&ST.fehl)out.push(['i',`Parzelle ${nrOf(p)} wurde bei geo.admin.ch nicht gefunden – Gemeinde und Nummer in den Projektdaten prüfen.`,null]);return out});
if(C.RB){if(C.RB.groups){const L=C.RB.groups['Gelände']||(C.RB.groups['Gelände']=['Geometer','Terrain','Höhen']);/* Parzelle: kommt von selbst; neu laden in der Situation rechts, im Start-Hinweis oder Befehl «parzelle» (Leiste bei 1024 px voll) */}
 C.RB.extra.push(()=>({tab:'Gelände',group:'Geometer',icon:'<path d="M4 12h16M12 4v16"/><path d="M3 20c4-6 8-6 18-2" />',label:'Geometer-Höhen',
  title:'Höhenkoten und Höhenlinien aus dem Geometerplan im Gelände ein/aus (Höhenlinien, Schnitt, Fassade, 3D)',run:()=>umschalten(),on:()=>!!(C.M&&C.M.gel&&C.M.gel.geoPkt&&C.M.gel.geoPkt.on)}))}
H.commands.push(s=>{if(/^(parzelle|parzelle laden|parzelle suchen|amtliche vermessung)$/.test(s)){pk().parzq='';suchen(false);return'Suche die Parzelle bei geo.admin.ch …'}
 if(/^(geometer[- ]?höhen|höhen aus geometer)( ein| aus)?$/.test(s)){umschalten(/ aus$/.test(s)?false:/ ein$/.test(s)?true:null);return null}return null});
H.start.push(()=>wrapLaden());wrapLaden();
C.parzelle={suchen,uebernehmen,finden,hoehenLesen,ausPlan,mischen,trennen,umschalten,deckung,startLi,get busy(){return ST.busy},get msg(){return ST.msg}};
