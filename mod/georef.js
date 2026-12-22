// mod:georef – Georeferenzierung immer (Christian 14.12.2026: «Im Projekt sollten alle immer georeferenziert sein …
// ableiten von der Projektadresse … dass wenn wir etwas zeichnen, das auch gerade die Koordinaten hat»).
// Eine Quelle: C.geo = {E,N,H,rot} liest und schreibt die Lage aus mod/gelaende.js (M.gel.o = LV95 von Modell 0/0,
// M.gel.ref = ±0.00 in m ü. M., M.gel.rot = Drehung). M.lv95 (IFC-Import/Export) wird gespiegelt.
// Adresse in den Projektdaten → geo.admin.ch (SearchServer, Identify Parzelle, swissALTI3D Höhe). Ohne Netz: E/N/H von Hand.
// Mausposition lokal/LV95, Koordinate abgreifen, Absteckpunkte als CSV, DXF in LV95, IFC mit RefLatitude/IfcMapConversion.
const C=window.CAD;
const $=s=>document.querySelector(s);
const API='https://api3.geo.admin.ch/rest/services';
const DEF_REF=452.30;// Vorgabe in mod/gelaende.js (G0)
const G=()=>C.GEL.G();
const esc=s=>C.esc(String(s??''));
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const toLV=p=>{const g=G();if(!g.o)return null;const r=RT(p,g.rot||0);return[g.o[0]+r[0],g.o[1]+r[1]]};
const toLoc=E=>{const g=G();return RT([E[0]-g.o[0],E[1]-g.o[1]],-(g.rot||0))};
const grp=s=>s.replace(/\B(?=(\d{3})+(?!\d))/g,"'");
const fLV=(v,d=0)=>{const s=(+v).toFixed(d),[i,f]=s.split('.');return grp(i)+(f?'.'+f:'')};
const f2=v=>(+v).toFixed(2);
const num=v=>{const x=parseFloat(String(v??'').replace(/[’' ]/g,'').replace(',','.'));return isFinite(x)?x:null};
const inCH=(E,N)=>E>2.4e6&&E<2.9e6&&N>1.05e6&&N<1.35e6;
const heute=()=>{const d=new Date();return d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear()};
const ST={busy:false,msg:'',q:[],hvor:null,pick:false,xy:(()=>{try{return localStorage.getItem('bzcad-geoxy')||'lokal'}catch(e){return'lokal'}})(),last:null,csv:''};

/* ---------- Lage setzen (eine Quelle: M.gel) ---------- */
// Umgebungsdaten (Parzelle, Nachbarn, Höhenpunkte …) liegen lokal; sie sollen in LV95 an ihrem Ort bleiben.
function siteMap(fn){const g=G(),P=a=>(a||[]).map(q=>{const r=fn([q[0],q[1]]);return q.length>2?[r[0],r[1],...q.slice(2)]:r});
 g.parz=P(g.parz);g.zuf=P(g.zuf);['nb','str','geb'].forEach(k=>(g[k]||[]).forEach(o=>o.poly=P(o.poly)));(g.strL||[]).forEach(o=>o.p=P(o.p));/* mod:umgebung */(g.gebT||[]).forEach(o=>o.p=P(o.p));(g.avTxt||[]).forEach(o=>o.p=fn(o.p));if(g.grpt)g.grpt=P(g.grpt);(g.nb||[]).forEach(o=>{if(o.lp)o.lp=fn(o.lp)});if(g.nrP)g.nrP=fn(g.nrP);for(const k in g.tp)g.tp[k]=P(g.tp[k]);(g.sk||[]).forEach(o=>o.p=fn(o.p))}
const hasSite=()=>{const g=G();return g.parz.length||g.nb.length||g.str.length||g.geb.length||Object.values(g.tp).some(a=>a.length)};
function setGeo(o,keep=true){const g=G();
 if(o.E!=null&&o.N!=null&&isFinite(+o.E)&&isFinite(+o.N)&&!inCH(+o.E,+o.N)){const f=paar(+o.E,+o.N);if(f)o=Object.assign({},o,{E:f[0],N:f[1]})}// mod:eingabe vertauscht/LV03 → LV95
 if(o.rot!=null&&isFinite(+o.rot)&&+o.rot!==(g.rot||0)){const r0=g.rot||0,r1=+o.rot;if(g.o&&keep)siteMap(p=>RT(p,r0-r1));g.rot=r1}
 if(o.E!=null&&o.N!=null&&isFinite(+o.E)&&isFinite(+o.N)){const n=[+o.E,+o.N];if(g.o&&Math.hypot(n[0]-g.o[0],n[1]-g.o[1])>200){keep=false;/* grosser Sprung = ganzes Projekt verlegen */if(g.parzQ||g.umg){/* Parzelle und Umgebung aus der Vermessung gehören an ihren Ort: nie mitnehmen (sonst liegt die alte Parzelle am neuen Ort), sie kommen neu */g.nb=g.nb.filter(x=>!x.auto);g.geb=g.geb.filter(x=>!x.auto);g.gebT=[];g.avTxt=[];g.grpt=[];g.nrP=null;g.strL=[];if(g.dtm&&g.dtm.auto){g.dtm=null;if(g.tp)g.tp.gew=[]}g.umg=null;if(g.parzQ){g.parz=[];g.edges=[];g.parzQ=null;g.parzLV=null;const q=C.pkGet();q.parzq=''}g.npl=null}}if(g.o&&keep&&hasSite()){const d=[n[0]-g.o[0],n[1]-g.o[1]],l=RT(d,-(g.rot||0));siteMap(p=>[p[0]-l[0],p[1]-l[1]])}g.o=n}
 if(o.H!=null&&isFinite(+o.H)){g.ref=Math.round(+o.H*100)/100;g.refHand=true;g.refProv=false}
 sync()}
const GEO={get E(){const g=G();return g.o?g.o[0]:null},get N(){const g=G();return g.o?g.o[1]:null},get H(){return G().ref},get rot(){return G().rot||0},
 get ok(){return !!G().o},set(o,keep){setGeo(o||{},keep);C.commit();head();return GEO},toLV,toLoc,text,suchen,ecken,lageAus,lageSetzen,absteckpunkte,absteckplan,plan:()=>ST.plan,csv:()=>ST.csv,dxfLV95,ifcPatch,wgs,
 get last(){return ST.last},get q(){return ST.q},get msg(){return ST.msg},get busy(){return ST.busy},get hvor(){return ST.hvor}};
Object.defineProperty(C,'geo',{get:()=>GEO,set:v=>GEO.set(v),configurable:true});
function text(){const g=G();return g.o?`LV95 ${fLV(g.o[0])} / ${fLV(g.o[1])}, ±0.00 = ${f2(g.ref)} m ü. M.`+(+g.rot?`, Drehung ${+g.rot}°`:''):'Nicht georeferenziert'}
// M.lv95 (Import/Export IFC, mod/importe.js, mod/austausch.js) spiegelt M.gel.o; eine Änderung dort wird übernommen
let LASTLV=null;
function sync(){const M=C.M;if(!M||!M.levels)return;const g=G(),L=M.lv95,lk=L&&num(L.e)>1e5&&num(L.n)>1e5?paar(num(L.e),num(L.n)):null;// mod:eingabe nur gültiges LV95 übernehmen (vertauscht/LV03 umgerechnet, sonst nicht)
 if(g.o&&!inCH(g.o[0],g.o[1])){const f=paar(g.o[0],g.o[1]);if(f)g.o=f}
 if(lk&&(!g.o||(LASTLV&&(lk[0]!==LASTLV[0]||lk[1]!==LASTLV[1]))&&(lk[0]!==g.o?.[0]||lk[1]!==g.o?.[1]))){if(!g.o)g.o=lk;else{const d=[lk[0]-g.o[0],lk[1]-g.o[1]],l=RT(d,-(g.rot||0));if(hasSite())siteMap(p=>[p[0]-l[0],p[1]-l[1]]);g.o=lk}}
 if(g.o&&inCH(g.o[0],g.o[1])/* mod:eingabe */&&(!L||num(L.e)!==g.o[0]||num(L.n)!==g.o[1]))M.lv95=Object.assign({},L||{},{e:g.o[0],n:g.o[1]});
 LASTLV=g.o?[g.o[0],g.o[1]]:null}

/* ---------- geo.admin.ch ---------- */
async function getJ0(url){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),7000);try{const r=await fetch(url,{signal:ac.signal});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(tm)}}
// mod:artif – im Artifact sperrt die CSP fetch zu fremden Hosts: dann JSONP (<script>, callback=…, 5 s); klappt beides nicht → Ersatzweg im Dialog
let NOFETCH=false,JPN=0;
function jsonp(url,ms=5000){return new Promise((ok,no)=>{const cb='__geoJP'+(++JPN),s=document.createElement('script');let t;
 const fertig=()=>{clearTimeout(t);try{delete window[cb]}catch(e){window[cb]=undefined}s.remove()};
 window[cb]=j=>{fertig();ok(j)};s.onerror=()=>{fertig();no(new Error('gesperrt'))};t=setTimeout(()=>{fertig();no(new Error('Zeitüberschreitung'))},ms);
 s.src=url+(url.includes('?')?'&':'?')+'callback='+cb;document.head.appendChild(s)})}
async function getJ(url){if(!NOFETCH){try{return await getJ0(url)}catch(e){if(!(e instanceof TypeError))throw e;NOFETCH=true}}return await jsonp(url)}
// Ersatzweg: kopierter Link (map.geo.admin.ch: center=E,N bzw. E=/N=, X=/Y= LV03, lat/lon) oder getippte Koordinaten → LV95
function wgsLV(lat,lon){const p=(lat*3600-169028.66)/1e4,l=(lon*3600-26782.5)/1e4;
 return[2600072.37+211455.93*l-10938.51*l*p-0.36*l*p*p-44.54*l*l*l,1200147.07+308807.95*p+3745.25*l*l+76.63*p*p-194.56*l*l*p+119.79*p*p*p]}
function paar(a,b){if(a==null||b==null||!isFinite(a)||!isFinite(b))return null;
 if(inCH(a,b))return[a,b];if(inCH(b,a))return[b,a];
 if(inCH(a+2e6,b+1e6))return[a+2e6,b+1e6];if(inCH(b+2e6,a+1e6))return[b+2e6,a+1e6];// LV03
 const W=(la,lo)=>la>45.6&&la<48&&lo>5.7&&lo<10.7?wgsLV(la,lo):null;return W(a,b)||W(b,a)}
function lageAus(txt){const s=String(txt||'').trim();if(!s)return null;
 if(/[?#&]/.test(s)&&/[a-z]=/i.test(s)){const Q={};s.split(/[?#&]/).forEach(kv=>{const i=kv.indexOf('=');if(i>0){let v=kv.slice(i+1);try{v=decodeURIComponent(v)}catch(e){}Q[kv.slice(0,i).toLowerCase()]=v}});
  const n=k=>num(Q[k]);let r=null;
  if(Q.center){const c=Q.center.split(/[,;\s]+/).map(num);r=paar(c[0],c[1])}
  if(!r&&Q.e!=null&&Q.n!=null)r=paar(n('e'),n('n'));
  if(!r&&Q.y!=null&&Q.x!=null)r=paar(n('y'),n('x'));
  if(!r&&Q.lat!=null&&(Q.lon!=null||Q.lng!=null))r=paar(n('lat'),Q.lon!=null?n('lon'):n('lng'));
  if(r)return r}
 const z=s.replace(/[’'`´]/g,'').match(/-?\d+(?:\.\d+)?/g);if(!z||z.length<2)return null;
 for(let i=0;i+1<z.length;i++){const r=paar(+z[i],+z[i+1]);if(r)return r}return null}
function lageSetzen(txt){const L=lageAus(txt);if(!L){ST.msg='Keine Lage erkannt. Link aus map.geo.admin.ch (Teilen › Link kopieren) oder Koordinaten wie 2\'668\'000 / 1\'245\'000 einfügen.';dlgDraw();return null}
 const g=G(),H=C.GEL.footHull(),c=H.length?H.reduce((s,q)=>[s[0]+q[0]/H.length,s[1]+q[1]/H.length],[0,0]):[0,0],rc=RT(c,g.rot||0);
 setGeo({E:L[0]-rc[0],N:L[1]-rc[1]});ST.alt=false;C.commit();head();
 ST.msg=`Lage übernommen: LV95 ${fLV(L[0],L[0]%1?2:0)} / ${fLV(L[1],L[1]%1?2:0)} (Gebäudemitte). ±0.00 und Parzelle bitte prüfen.`;C.say(ST.msg+' · '+text());dlgDraw(true);return L}
const strip=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
function parseParz(j){const rs=(j&&j.results)||[];for(const r of rs){const a=r.attributes||r.properties||{};
  const nr=a.number??a.nummer??a.parcel_number??a.label??a.realestate_number??'',egrid=a.egris_egrid??a.egrid??'',bfs=a.bfsnr??a.bfs_nr??a.bfs??'',gem=a.gemeinde??a.municipality??a.gemname??'';
  let ring=null;const gm=r.geometry;if(gm){if(gm.type==='Polygon')ring=gm.coordinates[0];else if(gm.type==='MultiPolygon')ring=gm.coordinates[0][0];else if(gm.rings)ring=gm.rings[0]}
  if(nr||egrid)return{nr:String(nr).trim(),egrid:String(egrid).trim(),bfs:String(bfs).trim(),gem:String(gem).trim(),ring:ring&&ring.length>3?ring.map(q=>[+q[0],+q[1]]):null}}
 return null}
// mod:umgebung Gemeinde (swissBOUNDARIES3D): BFS-Nr. = featureId, Name = gemname; nur Treffer dieser Ebene
function parseGem(j){for(const r of (j&&j.results)||[]){if(r.layerBodId&&!/gemeinde/.test(r.layerBodId))continue;const a=r.attributes||r.properties||{},b=a.bfs_nummer??a.gde_nr??a.bfsnr??r.featureId??r.id;if(b!=null&&/^\d{1,4}$/.test(String(b).trim()))return{bfs:String(b).trim(),gem:String(a.gemname??a.name??'').trim()}}return null}
const keyOf=p=>{const a=String(p.adresse||'').trim();return a?(a+'|'+String(p.gemeinde||'').trim()).toLowerCase():''};
function fail(t){ST.busy=false;ST.msg=t;head();dlgDraw();C.say(t);return t}
async function suchen(auto){const p=C.pkGet(),q=[p.adresse,p.gemeinde].map(x=>String(x||'').trim()).filter(Boolean).join(' ');
 if(!String(p.adresse||'').trim())return fail('Zuerst die Adresse in den Projektdaten eintragen (oder E/N von Hand unter Georeferenz).');
 p.geoq=keyOf(p);C.save&&C.save();ST.busy=true;ST.msg='Suche «'+q+'» bei geo.admin.ch …';head();dlgDraw();
 let j;try{j=await getJ(`${API}/api/SearchServer?searchText=${encodeURIComponent(q)}&type=locations&origins=address&sr=2056&limit=5&lang=de`)}
 catch(e){ST.alt=true;return fail('geo.admin.ch ist von hier aus nicht erreichbar. So geht es trotzdem: Adresse in map.geo.admin.ch suchen, dort «Teilen» › Link kopieren und unten einfügen – oder E/N von Hand eingeben.')}// mod:artif
 const r=((j&&j.results)||[])[0];if(!r)return fail(`Adresse «${q}» bei geo.admin.ch nicht gefunden. Schreibweise prüfen oder E/N von Hand eingeben.`);
 const a=r.attrs||{};let E=num(a.y),N=num(a.x);if(E!=null&&N!=null&&E<N)[E,N]=[N,E];// SearchServer: y = Ost, x = Nord
 if(E==null||!inCH(E,N))return fail('Die gefundene Lage liegt nicht in der Schweiz (LV95). Bitte E/N von Hand eingeben.');
 const label=strip(a.label);let par=null,perr='',h=null;
 try{par=parseParz(await getJ(`${API}/all/MapServer/identify?geometry=${E.toFixed(2)},${N.toFixed(2)}&geometryType=esriGeometryPoint&layers=all:ch.kantone.cadastralwebmap-farbe&mapExtent=${(E-100).toFixed(0)},${(N-100).toFixed(0)},${(E+100).toFixed(0)},${(N+100).toFixed(0)}&imageDisplay=200,200,96&tolerance=0&sr=2056&returnGeometry=true&geometryFormat=geojson&lang=de`))}catch(e){perr=e.message}
 try{const gj=await getJ(`${API}/all/MapServer/identify?geometry=${E.toFixed(2)},${N.toFixed(2)}&geometryType=esriGeometryPoint&layers=all:ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill&mapExtent=${(E-100).toFixed(0)},${(N-100).toFixed(0)},${(E+100).toFixed(0)},${(N+100).toFixed(0)}&imageDisplay=200,200,96&tolerance=0&sr=2056&returnGeometry=false&lang=de`);const gm=parseGem(gj);if(gm){if(!par)par={nr:'',egrid:'',bfs:'',gem:'',ring:null};if(!par.bfs)par.bfs=gm.bfs;if(!par.gem)par.gem=gm.gem}}catch(e){}// mod:umgebung BFS-Nr. aus den Gemeindegrenzen
 try{const hj=await getJ(`${API}/height?easting=${E.toFixed(2)}&northing=${N.toFixed(2)}&sr=2056`);h=parseFloat(hj.height);if(!isFinite(h))h=null}catch(e){}
 ST.busy=false;return anwenden({E,N,label,par,perr,h,auto})}
function anwenden({E,N,label,par,perr,h}){const g=G(),p=C.pkGet(),Q=[],done=[];
 // Lage: Adresspunkt = Mitte des Gebäudes (ohne Gebäude: Modell 0/0)
 const H=C.GEL.footHull(),c=H.length?H.reduce((s,q)=>[s[0]+q[0]/H.length,s[1]+q[1]/H.length],[0,0]):[0,0],rc=RT(c,g.rot||0),nO=[E-rc[0],N-rc[1]];
 if(!g.o){g.o=nO;done.push('Lage LV95 '+fLV(E)+' / '+fLV(N))}
 else if(!g.parzQ){const cur=toLV(c),d=Math.hypot(cur[0]-E,cur[1]-N);if(d>25)Q.push({k:'lage',t:`Lage im Projekt liegt ${Math.round(d)} m neben der Adresse. Gebäude an die Adresse setzen?`,run:()=>setGeo({E:nO[0],N:nO[1]})})}// mit Parzelle aus der Vermessung entscheidet die Parzelle über die Lage
 // Höhe: Vorschlag für ±0.00
 if(h!=null){ST.hvor=Math.round(h*100)/100;if(Math.abs(g.ref-DEF_REF)<1e-6&&!g.refOk){g.ref=ST.hvor;g.refProv=true;done.push('±0.00 = '+f2(g.ref)+' m ü. M. (Terrain swissALTI3D, bitte prüfen)')}}
 // Grundstück: nur leere Felder füllen, sonst fragen
 const F=[['parzelle','Parzelle',par&&par.nr],['egrid','EGRID',par&&par.egrid],['bfs','BFS-Nr.',par&&par.bfs],['gemeinde','Gemeinde',(label.match(/\b\d{4}\s+[^,]+$/)||[''])[0].trim()||(par&&par.gem)]];
 /* Christian 22.12.2026: «Wenn Parzelle angepasst, dann muss alles andere ja auch angepasst werden» – eine andere Parzelle an der
    Adresse ist EINE Frage (statt Lage/Parzelle/EGRID/BFS/Gemeinde einzeln): Übernehmen = Parzelle, Umgebung, Bestand, Terrain, Zone und
    Grenzabstand neu von dort; Behalten = alles bleibt bei der bisherigen Parzelle. Nie ein Gemisch. */
 const altNr=String(p.parzelle||g.nr||'').trim(),neuNr=par&&par.nr?String(par.nr).trim():'';
 if(neuNr&&altNr&&neuNr!==altNr){const gem=(par.gem||'').trim(),bz=p.quelle==='BAUZENTRO';
  Q.push({k:'parzelle',t:`Die Adresse «${label}» liegt auf Parzelle ${neuNr}${gem?' '+gem:''}, im Projekt${bz?' (aus BAUZENTRO)':''} steht Parzelle ${altNr}. «Übernehmen» lädt Parzelle ${neuNr} mit Umgebung, bestehenden Gebäuden, Terrain, Zone und Grenzabstand neu, das Gezeichnete wird auf die neue Parzelle gesetzt. «Behalten» bleibt bei Parzelle ${altNr}.${bz?' Danach in BAUZENTRO Adresse oder Parzelle richtigstellen.':''}`,
   run:()=>{const q=C.pkGet();q.parzelle=neuNr;if(par.egrid)q.egrid=String(par.egrid);if(par.bfs)q.bfs=String(par.bfs);if(gem)q.gemeinde=gem;q.parzq=''}})
  F.length=0}
 for(const [k,n,v] of F){if(!v)continue;const old=String(p[k]||'').trim();if(!old){p[k]=String(v);done.push(n+' '+v)}else if(old.toLowerCase()!==String(v).toLowerCase()&&!(k==='gemeinde'&&String(v).toLowerCase().includes(old.toLowerCase())))Q.push({k,t:`${n}: im Projekt «${old}», gefunden «${v}». Übernehmen?`,run:()=>{C.pkGet()[k]=String(v)}})}
 if(par&&par.nr&&!g.nr)g.nr=par.nr;
 if(par&&par.ring&&g.parz.length<3&&g.o){let P=par.ring.slice();if(Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<1e-6)P.pop();P=P.map(toLoc);if(C.polyArea(P)<0)P.reverse();g.parz=P;g.edges=P.map(()=>({t:'n'}));done.push('Parzellengrenze ('+Math.round(Math.abs(C.polyArea(P)))+' m²)')}
 const parzNeu=done.some(t=>/^Parzellengrenze/.test(t));// mod:umgebung
 g.adrLV=[E,N];// mod:umgebung Adresspunkt (das Gebäude dort ist das Projekt selbst)
 p.geoAdr=label;p.geoDat=heute();sync();C.commit();ST.q=Q;
 ST.msg=`Adresse gefunden: ${label}. `+(done.length?'Übernommen: '+done.join(', ')+'.':'Nichts Neues übernommen.')+(par?'':' Parzelle nicht abfragbar'+(perr?' ('+perr+')':'')+'.')+(Q.length?' Bitte '+Q.length+' Abweichung'+(Q.length>1?'en':'')+' entscheiden.':'');
 for(const f of C.HOOKS.geoGefunden||[])try{const t=f({E,N,parzNeu});if(t)ST.msg+=' '+t}catch(e){console.warn(e)}// mod:umgebung Gebäude ins Baufeld, Umgebung laden
 head();C.say(ST.msg+' · '+text());if(Q.length)dlgOpen();else dlgDraw(true);return ST.msg}

// mod:umgebung ±0.00 gilt als gesetzt, wenn bestätigt, aus der Adresse/DTM gekommen oder nicht mehr die Vorgabe
function refGesetzt(){const g=G();return !!g.refOk||Math.abs(g.ref-DEF_REF)>1e-6}
// Drehung gegen Nord aus der Parzelle: Strassengrenze (längste), sonst längste Grenze; Modellachsen parallel dazu (−45…45°)
function rotVor(){const g=G();if(!g.o||(g.parz||[]).length<3)return null;const P=g.parz,E=(g.edges||[]);let best=null;
 for(let i=0;i<P.length;i++){const a=toLV(P[i]),b=toLV(P[(i+1)%P.length]),L=Math.hypot(b[0]-a[0],b[1]-a[1]),s=(E[i]||{}).t==='s';const sc=L+(s?1e4:0);if(!best||sc>best.sc)best={sc,a,b,s}}
 let r=Math.atan2(best.b[1]-best.a[1],best.b[0]-best.a[0])*180/Math.PI;r=((r%90)+90)%90;if(r>45)r-=90;return{r:Math.round(r*10)/10,t:best.s?'Strassengrenze':'längste Grenze'}}
/* ---------- Kopfzeile ---------- */
function head(){let b=$('#geohd');if(!b){const at=$('#pjst')||$('header .brand');if(!at)return;at.insertAdjacentHTML('afterend','<button type="button" class="ib" id="geohd"></button>');b=$('#geohd');b.onclick=dlgOpen}
 const g=G();const gut=g.o&&inCH(g.o[0],g.o[1]);// mod:eingabe E 2'xxx'xxx / N 1'xxx'xxx, ungültige Werte nicht als LV95 zeigen
 b.textContent=ST.busy?'LV95 … sucht':gut?`LV95 E ${fLV(g.o[0])} / N ${fLV(g.o[1])} · `+(refGesetzt()?`±0.00 = ${f2(g.ref)}`+(g.refProv?' provisorisch':''):'Höhe fehlt'):g.o?'LV95 ungültig – prüfen':'LV95 fehlt';b.classList.toggle('warn',(!gut||!refGesetzt()||!!g.refProv)&&!ST.busy);b.title=gut?'Georeferenz: Projektnullpunkt (Modell 0/0) in LV95, EPSG:2056':g.o?`Gespeicherte Lage ${fLV(g.o[0])} / ${fLV(g.o[1])} ist kein LV95 (E 2'480'000–2'840'000, N 1'070'000–1'300'000). Klicken und neu setzen.`:'';
 b.title='Georeferenz: '+text()+(ST.q.length?' – '+ST.q.length+' offene Frage(n)':'')+' – klicken zum Ändern'}

/* ---------- Fenster Georeferenz ---------- */
const CSS=`#geohd{font-size:11.5px;padding:4px 8px;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;max-width:330px}#geohd.warn{color:#c0392b;border-color:#e6b0aa}
#geoDlg{position:fixed;inset:0;background:rgba(0,0,0,.25);display:none;align-items:center;justify-content:center;z-index:90}
#geoDlg .gb{background:#fff;border-radius:12px;padding:14px 16px;width:min(560px,94vw);max-height:90vh;overflow:auto;box-shadow:0 10px 30px rgba(0,0,0,.2);font-size:13px}
#geoDlg .gg{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}#geoDlg label{display:flex;flex-direction:column;font-size:12px;color:#555}#geoDlg input{font-size:13px;padding:4px 6px;border:1px solid #cfd6de;border-radius:6px}
#geoDlg .geolk{display:flex;gap:6px;margin-top:6px}#geoDlg .geolk input{flex:1;min-width:0}#geoDlg .geolk.alt input{border-color:var(--akzent,#1f4e79)}#geoDlg a.ib{display:inline-flex;align-items:center;color:inherit}
#geoDlg input::placeholder{color:#a3aab3;font-style:italic}/* mod:umgebung */#geoDlg .gq{background:#fef6e0;border-left:4px solid #d4a017;padding:5px 8px;margin:4px 0;border-radius:6px}#geoDlg .gm{color:#555;margin:6px 0;min-height:16px}
#geoxy{position:absolute;right:10px;bottom:10px;font:12px/1.3 ui-monospace,Menlo,monospace;background:#ffffffe0;border:1px solid #d5dbe2;border-radius:6px;padding:2px 7px;color:#333;cursor:pointer;z-index:3;user-select:none;display:none}`;
document.head.insertAdjacentHTML('beforeend',`<style>${CSS}</style>`);
function dlgOpen(){let d=$('#geoDlg');if(!d){d=document.createElement('div');d.id='geoDlg';document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target===d)return d.style.display='none';const b=e.target.closest('[data-geo]');if(b)dlgAct(b.dataset.geo,b)});
  d.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.gi)e.target.dataset.dirty='1'});// mod:umgebung
  d.addEventListener('keydown',e=>{if(e.key==='Escape')d.style.display='none';if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();dlgAct(e.target.dataset.gi==='link'?'link':'save')}})}
 d.style.display='flex';dlgDraw(true)}
function dlgDraw(full){const d=$('#geoDlg');if(!d||d.style.display!=='flex')return;const g=G(),p=C.pkGet();const fo=d.contains(document.activeElement)&&document.activeElement.dataset?document.activeElement.dataset.gi:null;// mod:umgebung Fokus behalten
 const keep={};if(!full)d.querySelectorAll('[data-gi]').forEach(i=>{if(i.dataset.dirty)keep[i.dataset.gi]=i.value});// mod:umgebung nur Getipptes behalten (sonst blieben leere Felder nach der Suche leer)
 const v=(k,x)=>esc(keep[k]!==undefined?keep[k]:x);
 d.innerHTML=`<div class="gb"><p style="margin:0 0 2px;font-weight:700;font-size:15px">Georeferenz (LV95, EPSG:2056)</p>
 <p class="sub" style="margin:0 0 8px">Alles, was gezeichnet wird, hat damit Landeskoordinaten: Situation, IFC, DXF, Absteckpunkte. Die Adresse wird bei geo.admin.ch gesucht.</p>
 <div class="gg"><label>Adresse<input data-gi="adresse" value="${v('adresse',p.adresse||'')}" placeholder="Musterstrasse 5"></label><label>Gemeinde (PLZ Ort)<input data-gi="gemeinde" value="${v('gemeinde',p.gemeinde||'')}" placeholder="5610 Wohlen"></label></div>
 <div class="btns" style="margin-top:6px"><button class="ib" data-geo="suchen"${ST.busy?' disabled':''}>Adresse suchen</button><a class="ib" id="geoMap" href="https://map.geo.admin.ch/?lang=de${p.adresse?'&swisssearch='+encodeURIComponent([p.adresse,p.gemeinde].filter(Boolean).join(' ')):''}" target="_blank" rel="noopener" style="text-decoration:none">Adresse in map.geo.admin.ch suchen</a></div>
 <div class="geolk${ST.alt?' alt':''}"><input data-gi="link" value="${v('link','')}" placeholder="Link oder Koordinaten einfügen (z. B. 2'668'000 / 1'245'000)"><button class="ib" data-geo="link">Übernehmen</button></div><!-- mod:artif -->
 <div class="gm" id="geoMsg">${esc(ST.msg)}</div>${ST.alt&&!/github\.io$/.test(location.hostname)?`<p class="gm" data-geopages="1">Im Vorschaufenster von claude.ai sperrt der Browser geo.admin.ch. In der GitHub-Fassung kommen Lage, Parzelle, EGRID und Höhe von selbst: <a href="https://fueglistallerag.github.io/faag-cad/" target="_blank" rel="noopener">fueglistallerag.github.io/faag-cad</a> (Projekt vorher über Datei › Speichern unter sichern und dort öffnen).</p>`:''}<!-- Christian 20.12.2026 «geo.admin geht nicht?» -->
 ${ST.q.map((q,i)=>`<div class="gq">${esc(q.t)} <button class="ib" data-geo="qok:${i}">Übernehmen</button> <button class="ib" data-geo="qno:${i}">Behalten</button></div>`).join('')}
 <p style="margin:8px 0 4px;font-weight:600">Projektnullpunkt (Modell 0/0)</p>
 <div class="gg"><label>E (Ost)<input data-gi="E" value="${v('E',g.o?g.o[0].toFixed(3):'')}" placeholder="kommt aus der Adresse"></label><label>N (Nord)<input data-gi="N" value="${v('N',g.o?g.o[1].toFixed(3):'')}" placeholder="kommt aus der Adresse"></label>
 <label>±0.00 = OK FB EG (m ü. M.)<input data-gi="H" value="${v('H',refGesetzt()?f2(g.ref):'')}" placeholder="Terrain am Gebäude, aus der Adresse"></label><label>Drehung Modell gegen Nord (°)<input data-gi="rot" value="${v('rot',+g.rot||0)}" title="0 = Plan-Nord ist Nord"></label></div>
 ${(()=>{const rv=rotVor();return rv&&Math.abs(rv.r-(+g.rot||0))>0.05?`<p class="sub" data-georot="1">Vorschlag aus der Parzelle (${rv.t}): ${rv.r.toFixed(1)}° <button class="ib" data-geo="rotvor">übernehmen</button></p>`:''})()}
 ${ST.hvor!=null&&Math.abs(ST.hvor-g.ref)>0.004?`<p class="sub">Terrain am Gebäude (swissALTI3D): ${f2(ST.hvor)} m ü. M. <button class="ib" data-geo="hvor">als ±0.00 übernehmen</button></p>`:''}
 <p class="sub" style="margin:4px 0">${esc(text())}</p>
 <p style="margin:8px 0 4px;font-weight:600">Grundstück</p>
 <p class="sub" style="margin:0">Parzelle ${esc(p.parzelle||'–')} · EGRID ${esc(p.egrid||'–')} · Gemeinde ${esc(p.gemeinde||'–')} · BFS-Nr. ${esc(p.bfs||'–')}${p.geoAdr?' · Quelle geo.admin.ch, '+esc(p.geoDat||''):''}</p>
 <p style="margin:8px 0 4px;font-weight:600">Ausgabe</p>
 <div class="btns" style="margin-top:0"><button class="ib" data-geo="abst">Absteckpunkte (CSV)</button><button class="ib" data-geo="aplan">Absteckplan Schnurgerüst</button><button class="ib" data-geo="dxf">DXF in LV95</button><button class="ib" data-geo="pick">Koordinate abgreifen</button><button class="ib" data-geo="xy">Maus: ${ST.xy==='lv'?'LV95':'lokal'}</button></div>
 <div class="btns" style="margin-top:10px"><button class="ib pri" data-geo="save">Speichern</button><button class="ib" data-geo="zu">Schliessen</button></div></div>`;if(fo){const i=d.querySelector(`[data-gi="${fo}"]`);if(i){i.focus();const n=i.value.length;try{i.setSelectionRange(n,n)}catch(e){}}}}
function dlgAct(a,b){const d=$('#geoDlg'),val=k=>{const i=d.querySelector(`[data-gi="${k}"]`);return i?i.value.trim():''};
 if(a==='zu'){d.style.display='none';return}
 if(a==='link'){if(lageSetzen(val('link'))){const i=d.querySelector('[data-gi="link"]');if(i)i.value=''}return}// mod:artif
 if(a==='suchen'||a==='save'){const p=C.pkGet(),ad=val('adresse'),ge=val('gemeinde'),chg=ad!==String(p.adresse||'')||ge!==String(p.gemeinde||'');p.adresse=ad;p.gemeinde=ge;
  if(a==='save'){const E=num(val('E')),N=num(val('N')),H=num(val('H')),r=num(val('rot'));if((E!=null)!==(N!=null)||(E!=null&&!inCH(E,N))){ST.msg='E und N als LV95 eingeben (E 2\'480\'000–2\'840\'000, N 1\'070\'000–1\'300\'000).';return dlgDraw()}
   const g=G();if(H!=null&&Math.abs(H-g.ref)>1e-6)g.refOk=true;setGeo({E,N,H,rot:r});C.commit();head();ST.msg='Gespeichert. '+text();C.say(ST.msg);if(!chg||!ad){d.style.display='none';return}}
  C.commit();suchen(false);return}
 if(a.startsWith('qok:')||a.startsWith('qno:')){const i=+a.slice(4),q=ST.q[i];if(!q)return;if(a.startsWith('qok:')){q.run();C.commit()}ST.q.splice(i,1);head();dlgDraw(true);return}
 if(a==='rotvor'){const rv=rotVor();if(rv){setGeo({rot:rv.r});const t=C.umgebung&&C.umgebung.mittig?C.umgebung.mittig(true,true):'';C.commit();head();ST.msg='Drehung '+rv.r.toFixed(1)+'° aus der Parzelle übernommen.'+(t?' '+t:'');C.say(ST.msg);dlgDraw(true)}return}// mod:umgebung
 if(a==='hvor'){const g=G();g.ref=ST.hvor;g.refOk=true;g.refProv=false;C.commit();head();dlgDraw(true);return}
 if(a==='abst'){C.say(absteckpunkte(true));return}
 if(a==='aplan'){C.say(absteckplan(true));return}
 if(a==='dxf'){dxfLV95(true).then(t=>C.say(t));return}
 if(a==='pick'){d.style.display='none';pickStart();return}
 if(a==='xy'){setXY(ST.xy==='lv'?'lokal':'lv');dlgDraw();return}}

/* ---------- Mausposition, Koordinate abgreifen ---------- */
function setXY(m){ST.xy=m;try{localStorage.setItem('bzcad-geoxy',m)}catch(e){}xyShow(LASTP)}
let LASTP=null;
function xyEl(){let e=$('#geoxy');if(!e){const pl=$('#plan');if(!pl)return null;pl.insertAdjacentHTML('beforeend','<div id="geoxy" title="Mausposition – klicken: lokal / LV95 umschalten"></div>');e=$('#geoxy');e.onclick=()=>setXY(ST.xy==='lv'?'lokal':'lv')}return e}
function xyShow(p){const e=xyEl();if(!e)return;const vm=C.viewMode;if(vm!=='plan'&&vm!=='sit'||C.blatt){e.style.display='none';return}e.style.display='block';
 if(!p){e.textContent=ST.xy==='lv'?'LV95':'lokal';return}
 if(ST.xy==='lv'){const L=toLV(p);e.textContent=L?`E ${fLV(L[0],2)}  N ${fLV(L[1],2)}`:'LV95: nicht georeferenziert'}else e.textContent=`x ${p[0].toFixed(2)}  y ${p[1].toFixed(2)}`}
function pickStart(){ST.pick=true;C.say('Koordinate abgreifen: Punkt im Grundriss oder in der Situation anklicken (Esc bricht ab).')}
function pick(p){const g=G(),vm=C.viewMode;let q=p;if(vm==='plan'){try{q=C.snapPoint(p,{ends:true,faces:true}).p||p}catch(e){}}
 const lv=vm==='plan'?(C.M.levels.find(l=>l.id===C.M.cur)||{z:0}):{z:0},L=toLV(q);ST.pick=false;
 if(!L){ST.last={x:q[0],y:q[1]};return C.say(`Punkt lokal x ${q[0].toFixed(3)} / y ${q[1].toFixed(3)} – noch nicht georeferenziert: Adresse in den Projektdaten eintragen oder E/N unter Georeferenz.`)}
 const H=g.ref+(lv.z||0),t=`${L[0].toFixed(3)} ${L[1].toFixed(3)} ${H.toFixed(2)}`;ST.last={E:L[0],N:L[1],H,x:q[0],y:q[1],t};
 try{navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}
 C.say(`Punkt LV95: E ${fLV(L[0],3)} / N ${fLV(L[1],3)} / H ${f2(H)} m ü. M. – kopiert («${t}»).`)}

/* ---------- Absteckpunkte (Gebäudeecken aussen, OK Dach/First) ---------- */
const isAW=w=>{const T=C.WT[w.type];return T&&T.layers.some(l=>l[0]==='daemm')};
function egLevel(){const L=C.M.levels.slice().sort((a,b)=>a.z-b.z);return L.find(l=>Math.abs(l.z)<0.01)||L.find(l=>l.z+l.h>0.05)||L[0]}
// roh: nur Rohbau (tragende Schicht und innen), ohne Dämmung/Putz aussen = Bezug fürs Schnurgerüst
function ecken(lv,roh){C.joints();const W=C.M.walls.filter(w=>w.lv===lv.id),ws=W.some(isAW)?W.filter(isAW):W,P=[];ws.forEach(w=>{const I=C.infC.get(w.id),J=C.J.get(w.id);if(!I||!J)return;const da=I.ly.map((l,i)=>l[0]==='daemm'?i:-1).filter(i=>i>=0),aus=da.length&&da[0]<I.core?-1:1;I.ly.forEach((l,i)=>roh&&I.core>=0&&(i-I.core)*aus>0?0:P.push([C.pt(I,J[0].lay[i][0],I.d[i]),C.pt(I,J[1].lay[i][0],I.d[i]),C.pt(I,J[1].lay[i][1],I.d[i+1]),C.pt(I,J[0].lay[i][1],I.d[i+1])].map(q=>[q[0],q[1]])))});// ganze Wand ohne Öffnungen
 if(!P.length)return[];const bb=p=>{const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]},B=P.map(bb);
 const all=B.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]),st=0.05,x0=all[0]-1,y0=all[1]-1,nx=Math.ceil((all[2]-all[0]+2)/st)+1,ny=Math.ceil((all[3]-all[1]+2)/st)+1;
 const R=new Uint8Array(nx*ny);// 1 = Wand, 2 = aussen
 P.forEach((p,k)=>{const b=B[k];for(let j=Math.max(0,Math.floor((b[1]-y0)/st));j<=Math.min(ny-1,Math.ceil((b[3]-y0)/st));j++)for(let i=Math.max(0,Math.floor((b[0]-x0)/st));i<=Math.min(nx-1,Math.ceil((b[2]-x0)/st));i++)if(C.inPoly([x0+i*st,y0+j*st],p))R[j*nx+i]=1});
 const stack=[0];R[0]=2;while(stack.length){const c=stack.pop(),i=c%nx,j=(c-i)/nx;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b2=j+dj;if(a<0||b2<0||a>=nx||b2>=ny)continue;const n=b2*nx+a;if(!R[n]){R[n]=2;stack.push(n)}}}
 const out=(q)=>{const i=Math.round((q[0]-x0)/st),j=Math.round((q[1]-y0)/st);return i>=0&&j>=0&&i<nx&&j<ny&&R[j*nx+i]===2};
 const inW=q=>P.some((p,k)=>{const b=B[k];return q[0]>=b[0]-1e-6&&q[0]<=b[2]+1e-6&&q[1]>=b[1]-1e-6&&q[1]<=b[3]+1e-6&&C.inPoly(q,p)});
 const V=[];for(const p of P)for(const q of p)if(!V.some(v=>Math.hypot(v[0]-q[0],v[1]-q[1])<0.01))V.push(q);
 const res=[];for(const v of V){let n=0,ox=0,oy=0;for(let k=0;k<16;k++){const a=(k+.5)*Math.PI/8,d=[Math.cos(a),Math.sin(a)],q=[v[0]+d[0]*.02,v[1]+d[1]*.02];if(inW(q))n++;else{ox+=d[0];oy+=d[1]}}
  if(!((n>=3&&n<=5)||(n>=11&&n<=13)))continue;const l=Math.hypot(ox,oy)||1;if(out([v[0]+ox/l*.1,v[1]+oy/l*.1]))res.push(v)}
 if(res.length<3)return res;const c=res.reduce((s,q)=>[s[0]+q[0]/res.length,s[1]+q[1]/res.length],[0,0]);
 return res.sort((a,b)=>Math.atan2(b[1]-c[1],b[0]-c[0])-Math.atan2(a[1]-c[1],a[0]-c[0]))}// im Uhrzeigersinn
/* Absteckplan fürs Schnurgerüst (Christian 22.12.2026): Aussenkante Rohbau in LV95 mit Punktliste und ±0.00, für den Geometer. */
function absteckplan(save){const g=G();if(!g.o)return'Absteckplan braucht die Lage in LV95: Adresse in den Projektdaten eintragen.';
 const lv=egLevel();if(!lv)return'Kein Geschoss.';const R=ecken(lv,true);if(R.length<3)return'Keine Gebäudeecken gefunden – zuerst Aussenwände zeichnen.';
 const P=(G().parz||[]).map(toLV),RL=R.map(toLV),all=[...RL,...P],xs=all.map(q=>q[0]),ys=all.map(q=>q[1]),x0=Math.min(...xs)-3,x1=Math.max(...xs)+3,y0=Math.min(...ys)-3,y1=Math.max(...ys)+3;
 const W=297,Hh=210,bx=[15,25,180,170],sc=[200,250,500,1000].find(m=>(x1-x0)*1000/m<=bx[2]&&(y1-y0)*1000/m<=bx[3])||1000,k=1000/sc,cx=(x0+x1)/2,cy=(y0+y1)/2;
 const S=q=>[(bx[0]+bx[2]/2+(q[0]-cx)*k).toFixed(2),(bx[1]+bx[3]/2-(q[1]-cy)*k).toFixed(2)],pts=Q=>Q.map(q=>S(q).join(',')).join(' '),e=C.esc,pk=C.pkGet()||{};
 let o=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${Hh}mm" viewBox="0 0 ${W} ${Hh}" font-family="Arial,sans-serif"><rect width="${W}" height="${Hh}" fill="#fff"/>`;
 o+=`<text x="15" y="14" font-size="6" font-weight="bold">Absteckplan Schnurgerüst</text><text x="15" y="20" font-size="3.2">${e([pk.projnr,pk.name||pk.projekt,pk.adresse].filter(Boolean).join(' · '))} · 1:${sc} · Koordinaten LV95</text>`;
 if(P.length>2)o+=`<polygon points="${pts(P)}" fill="none" stroke="#000" stroke-width="0.35" stroke-dasharray="4 1 1 1"/>`;
 o+=`<polygon points="${pts(RL)}" fill="#f2f2f2" stroke="#d00" stroke-width="0.5"/>`;
 RL.forEach((q,i)=>{const s=S(q);o+=`<circle cx="${s[0]}" cy="${s[1]}" r="0.8" fill="#d00"/><text x="${(+s[0]+1.5).toFixed(2)}" y="${(+s[1]-1.5).toFixed(2)}" font-size="3" fill="#d00">R${i+1}</text>`});
 const tx=200,rh=5;o+=`<text x="${tx}" y="30" font-size="3.2" font-weight="bold" font-family="Consolas,monospace" xml:space="preserve">Pkt  E (LV95)      N (LV95)</text>`;o+=`<g transform="translate(185,32)"><path d="M0,-6 L2.5,3 L0,1.5 L-2.5,3 Z" fill="#000"/><text y="-7.5" font-size="3.5" text-anchor="middle" font-weight="bold">N</text></g>`;
 R.forEach((q,i)=>{const L=toLV(q);o+=`<text x="${tx}" y="${36+i*rh}" font-size="3.2" font-family="Consolas,monospace" xml:space="preserve">R${i+1}  ${L[0].toFixed(3)}  ${L[1].toFixed(3)}</text>`});
 const yb=40+R.length*rh;
 o+=`<text x="${tx}" y="${yb}" font-size="3.2" font-weight="bold"${g.refProv?' fill="#c2410c"':''}>±0.00 = OK FB ${e(lv.name)} = ${(g.ref+lv.z).toFixed(2)} m ü. M.${g.refProv?' PROVISORISCH':''}</text>`;
 o+=`<text x="${tx}" y="${yb+6}" font-size="2.8">Bezug: Aussenkante Rohbau (tragende Wand,</text><text x="${tx}" y="${yb+10}" font-size="2.8">ohne Dämmung und Putz).</text><text x="${tx}" y="${yb+16}" font-size="2.8">Grenzabstände im Baugesuch: ab fertiger Fassade.</text>`;
 o+=`<text x="${tx}" y="${Hh-12}" font-size="2.6" fill="#555">Absteckung durch den patentierten Ingenieur-Geometer.</text></svg>`;ST.plan=o;
 if(save)C.dl((pk.projnr||'projekt')+'_absteckplan.svg',o,'image/svg+xml');
 return`Absteckplan 1:${sc}: ${R.length} Ecken Aussenkante Rohbau in LV95, ±0.00 = ${(g.ref+lv.z).toFixed(2)} m ü. M.`+(g.refProv?' – ±0.00 ist PROVISORISCH, zuerst bestätigen (Grundlagen › Startfragen)':'')+(save?' – Plan gespeichert.':'.')}
function absteckpunkte(save){const g=G();if(!g.o){ST.csv='';return'Absteckpunkte brauchen die Lage in LV95: Adresse in den Projektdaten eintragen oder E/N unter Georeferenz.'}
 const lv=egLevel();if(!lv)return'Kein Geschoss.';const E=ecken(lv),R=ecken(lv,true),rows=[];
 R.forEach((q,i)=>rows.push(['R'+(i+1),q,g.ref+lv.z,'Aussenkante Rohbau (Schnurgerüst), ±0.00 '+lv.name]));
 E.forEach((q,i)=>rows.push(['E'+(i+1),q,g.ref+lv.z,'Fassadenecke fertig (Grenzabstand), ±0.00 '+lv.name]));
 const RG=C.roofGeo(),top=C.M.levels.reduce((a,b)=>b.z+b.h>a.z+a.h?b:a,C.M.levels[0]);
 if(RG){const W=(s,c)=>RG.X?[s,c]:[c,s];[[RG.s0,RG.ce0],[RG.s1,RG.ce0],[RG.s1,RG.ce1],[RG.s0,RG.ce1]].forEach((q,i)=>rows.push(['D'+(i+1),W(q[0],q[1]),g.ref+RG.zE,RG.typ==='sattel'?'Traufe (OK Dach)':'OK Dach']));
  if(RG.typ==='sattel'){rows.push(['F1',W(RG.s0,RG.cm),g.ref+RG.zF,'First']);rows.push(['F2',W(RG.s1,RG.cm),g.ref+RG.zF,'First'])}}
 else E.forEach((q,i)=>rows.push(['D'+(i+1),q,g.ref+top.z+top.h,'OK Dach (Rohbau)']));
 if(!rows.length)return'Keine Gebäudeecken gefunden – zuerst Aussenwände zeichnen.';
 const csv=(g.refProv?'Achtung;;;;Höhen provisorisch: ±0.00 noch nicht bestätigt\r\n':'')+'Punkt;E;N;H;Bezeichnung\r\n'+rows.map(([n,q,h,t])=>{const L=toLV(q);return[n,L[0].toFixed(3),L[1].toFixed(3),h.toFixed(2),t].join(';')}).join('\r\n')+'\r\n';ST.csv=csv;
 if(save)C.dl((C.pkGet().projnr||'projekt')+'_absteckpunkte.csv',csv,'text/csv');
 return(g.refProv?'Höhen PROVISORISCH (±0.00 nicht bestätigt). ':'')+`Absteckpunkte: ${R.length} Ecken Rohbau, ${E.length} Fassadenecken fertig, ${rows.length-E.length-R.length} Dachpunkte in LV95 (E;N;H)`+(save?' – CSV gespeichert.':'.')}

/* ---------- DXF in LV95 ---------- */
// nimmt den DXF des Kerns (Geschosse nebeneinander) und legt jedes Geschoss an seinen Ort in LV95, Z = Höhe ü. M.
function dxfLV95Text(){const g=G();if(!g.o||!C.dxfText)return null;const M=C.M,dx={};let x=0;
 for(const lv of M.levels){dx[lv.id]=x;const e=C.extents(lv.id)||[0,0,10,8];x+=(e[2]-e[0])+6}
 const ids=M.levels.map(l=>l.id).sort((a,b)=>b.length-a.length),lvOf=ly=>{const id=ids.find(i=>ly.startsWith(i+'_'));return id?M.levels.find(l=>l.id===id):null};
 const L=C.dxfText().split('\r\n'),out=[];let i=0,inEnt=false;
 while(i<L.length){if(L[i]==='2'&&L[i+1]==='ENTITIES')inEnt=true;
  if(inEnt&&L[i]==='0'&&L[i+1]!=='ENDSEC'&&L[i+1]!=='EOF'){let j=i+2;while(j<L.length&&L[j]!=='0')j+=2;const E=L.slice(i,j),ly=E[E.indexOf('8')+1]||'',lv=lvOf(ly),d=lv?dx[lv.id]:0,z=g.ref+(lv?lv.z:0);
   for(let k=2;k<E.length;k+=2){const c=E[k];if((c==='10'||c==='11')&&E[k+2]===String(+c+10)){const p=toLV([+E[k+1]-d,+E[k+3]]);E[k+1]=p[0].toFixed(4);E[k+3]=p[1].toFixed(4)}if(c==='30'||c==='31')E[k+1]=z.toFixed(4)}
   if(E[1]==='TEXT'&&+g.rot)E.push('50',(+g.rot).toFixed(3));out.push(...E);i=j;continue}
  if(L[i]==='0'&&L[i+1]==='ENDSEC')inEnt=false;out.push(L[i],L[i+1]);i+=2}
 return out.filter(s=>s!==undefined).join('\r\n')}
async function dxfLV95(save){const t=dxfLV95Text();if(!t)return'DXF in LV95 braucht die Lage: Adresse in den Projektdaten eintragen oder E/N unter Georeferenz.';ST.dxf=t;
 if(save)await C.dl((C.pkGet().projnr||'plan')+'_grundrisse_lv95.dxf',t,'application/dxf');return'DXF in LV95 gespeichert: alle Geschosse übereinander an ihrem Ort, Z = Höhe ü. M., Einheit Meter.'}
GEO.dxfText=()=>dxfLV95Text();
GEO.getJ=getJ;GEO.setHvor=v=>{ST.hvor=v};GEO.dlgDraw=()=>dlgDraw();GEO.gesperrt=()=>NOFETCH;GEO.refGesetzt=refGesetzt;GEO.rotVor=rotVor;// mod:umgebung

/* ---------- IFC: IfcSite RefLatitude/RefLongitude/RefElevation, IfcMapConversion EPSG:2056 ---------- */
// LV95 → WGS84 (Näherungsformeln swisstopo, Genauigkeit ~1 m)
function wgs(E,N){const y=(E-2600000)/1e6,x=(N-1200000)/1e6;
 const l=2.6779094+4.728982*y+0.791484*y*x+0.1306*y*x*x-0.0436*y*y*y,f=16.9023892+3.238272*x-0.270978*y*y-0.002528*x*x-0.0447*y*y*x-0.0140*x*x*x;return[f*100/36,l*100/36]}
const cmp=v=>{const s=v<0?-1:1;let a=Math.abs(v);const d=Math.floor(a);a=(a-d)*60;const m=Math.floor(a);a=(a-m)*60;const se=Math.floor(a);const mi=Math.min(999999,Math.round((a-se)*1e6));return`(${s*d},${s*m},${s*se},${s*mi})`};
const R=v=>{let s=(+v).toFixed(6).replace(/0+$/,'');if(s.endsWith('.'))s+='0';return s};
const stepS=s=>"'"+String(s??'').replace(/\\/g,'\\\\').replace(/'/g,"''").replace(/[^\x20-\x7e]/g,c=>'\\X2\\'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')+'\\X0\\')+"'";
function ifcPatch(txt){sync();const g=G();if(!g.o||typeof txt!=='string'||!/=IFCSITE\(/.test(txt)||/georef: LV95/.test(txt))return txt;
 const [lat,lon]=wgs(g.o[0],g.o[1]),p=C.pkGet(),lt=[p.parzelle?'Parz. '+p.parzelle:'',p.egrid?'EGRID '+p.egrid:''].filter(Boolean).join(' / ');
 let L=txt.split('\n');const crsIds=new Set();
 L=L.filter(l=>{const m=l.match(/^#(\d+)=IFC(MAPCONVERSION|PROJECTEDCRS)\(/);if(m){crsIds.add(m[1]);return false}return true});
 L=L.map(l=>/=IFCSITE\(/.test(l)?l.replace(/\.ELEMENT\.,\$,\$,\$,(\$|'[^']*'),/,`.ELEMENT.,${cmp(lat)},${cmp(lon)},${R(g.ref)},${lt?stepS(lt):'$'},`):l);
 const ids=L.map(l=>+((l.match(/^#(\d+)=/)||[])[1]||0)),mx=Math.max(...ids),ctx=(L.find(l=>/=IFCGEOMETRICREPRESENTATIONCONTEXT\(/.test(l))||'').match(/^#(\d+)/),lu=(L.find(l=>/=IFCSIUNIT\(\*,\.LENGTHUNIT\./.test(l))||'').match(/^#(\d+)/);
 const end=L.lastIndexOf(L.slice().reverse().find(l=>/^ENDSEC;/.test(l)));
 if(ctx&&end>0&&/FILE_SCHEMA\(\('IFC4/.test(txt)){const a=(g.rot||0)*Math.PI/180;
  L.splice(end,0,`#${mx+1}=IFCPROJECTEDCRS('EPSG:2056','CH1903+ / LV95','CH1903+','LN02',$,$,${lu?'#'+lu[1]:'$'});`,`#${mx+2}=IFCMAPCONVERSION(#${ctx[1]},#${mx+1},${R(g.o[0])},${R(g.o[1])},${R(g.ref)},${R(Math.cos(a))},${R(Math.sin(a))},1.);`,`/* georef: LV95 ${g.o[0].toFixed(3)} / ${g.o[1].toFixed(3)}, ±0.00 = ${f2(g.ref)} m ü. M. */`)}
 return L.join('\n')}
const odl=C.dl;C.dl=async(name,data,type)=>odl(name,typeof data==='string'&&/\.ifc$/i.test(name)?ifcPatch(data):data,type);
C.HOOKS.start.push(()=>{if(C.austausch&&C.austausch.ifcText&&!C.austausch.ifcText._geo){const o=C.austausch.ifcText,f=(opt)=>ifcPatch(o(opt));f._geo=1;C.austausch.ifcText=f}});

/* ---------- Haken ---------- */
let TM=null;
C.HOOKS.start.push(()=>{LASTLV=null;const L=C.M.lv95;if(L&&num(L.e)>1e5)LASTLV=[num(L.e),num(L.n)];ST.q=[];ST.msg='';ST.hvor=null;sync();head();xyShow(null)});
C.HOOKS.refresh.push(()=>{sync();head();xyShow(LASTP);const p=C.pkGet(),k=keyOf(p);
 if(k&&k!==p.geoq&&!TM&&!ST.busy)TM=setTimeout(()=>{TM=null;const p=C.pkGet(),k=keyOf(p);if(k&&k!==p.geoq&&!ST.busy)suchen(true)},700)});
C.svg.addEventListener('pointermove',e=>{const vm=C.viewMode;if(vm!=='plan'&&vm!=='sit')return;const r=C.svg.getBoundingClientRect();LASTP=C.S2W(e.clientX-r.left,e.clientY-r.top);xyShow(LASTP)});
C.HOOKS.down.unshift((e,p)=>{if(!ST.pick||e.button!==0)return false;const vm=C.viewMode;if(vm!=='plan'&&vm!=='sit')return false;pick(p);return true});
C.HOOKS.keys.unshift((e,k)=>{if(ST.pick&&e.key==='Escape'){ST.pick=false;C.say('Koordinate abgreifen abgebrochen.');return true}return false});
C.HOOKS.pb.push(({li,g})=>g('geo','Georeferenz',li('geo:dlg','Georeferenz …',false)+li('geo:pick','Koordinate abgreifen',ST.pick)+li('geo:abst','Absteckpunkte (CSV)',false)+li('geo:aplan','Absteckplan Schnurgerüst',false)+li('geo:dxf','DXF in LV95',false)));
C.HOOKS.pbClick.push((k,v)=>{if(k!=='geo')return false;const a=v;if(a==='dlg')dlgOpen();else if(a==='pick')pickStart();else if(a==='abst')C.say(absteckpunkte(true));else if(a==='aplan')C.say(absteckplan(true));else if(a==='dxf')dxfLV95(true).then(t=>C.say(t));return true});
if(C.RB&&C.RB.pb)C.RB.pb['geo:']=['Einfügen','Georeferenz'];
C.HOOKS.commands.push((s,o)=>{
 if(/^(georeferenz|georef|lv95)$/.test(s)){dlgOpen();return text()}
 if(/^(absteckplan|schnurgerüst|schnurgeruest)$/.test(s))return absteckplan(true);
 if(/^(absteckpunkte?|baugespann|abstecken)$/.test(s))return absteckpunkte(true);
 if(/^(dxf lv95|lv95 dxf)$/.test(s)){dxfLV95(true).then(t=>C.say(t));return'DXF in LV95 wird gespeichert …'}
 if(/^(koordinate|koordinaten|punkt koordinate)( abgreifen)?$/.test(s)){pickStart();return'Punkt anklicken – die LV95-Koordinate wird kopiert.'}
 if(/^(adresse suchen|georeferenzieren)$/.test(s)){suchen(false);return'Suche die Adresse bei geo.admin.ch …'}
 let m=String(o||s).match(/^lv95\s+([0-9'’ .,]+?)\s*[\/;]\s*([0-9'’ .,]+?)(?:\s*[\/;]\s*([0-9.,]+))?$/i)||String(o||s).match(/^lv95\s+([0-9'’.]+)\s+([0-9'’.]+)(?:\s+([0-9.,]+))?$/i);
 if(m){const E=num(m[1]),N=num(m[2]),H=m[3]?num(m[3]):null;if(E==null||N==null||!inCH(E,N))return'LV95: E 2\'4xx\'xxx–2\'8xx\'xxx, N 1\'0xx\'xxx–1\'3xx\'xxx eingeben, z. B. «lv95 2668150 / 1251120 / 452.30».';if(H!=null)G().refOk=true;GEO.set({E,N,H});return'Georeferenz gesetzt: '+text()}
});
C.georef=GEO;Object.defineProperty(GEO,'PICK',{get:()=>ST.pick,configurable:true});
