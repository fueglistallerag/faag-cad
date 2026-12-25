// mod:luftbild – Luftbild und Bäume der Umgebung (Christian 21.12.2026, Vorbild Geolokalisierungsassistent Vectorworks 2027:
//  «Luftbild bzw. Orthofoto von swisstopo als Hintergrund, im 3D auch Gebäude und Bäume der Umgebung»; Ein-/Ausblenden über die
//  Statusleiste, nicht über ein Einstellfenster).
// 1. Luftbild: SWISSIMAGE (swisstopo, wms.geo.admin.ch, LV95) unter Situation und Grundriss des Erdgeschosses. Knopf «Luftbild» in
//    der Statusleiste (gemerkt im Browser, nicht im Projekt, kein Rückgängig-Schritt). Ausschnitt = Parzelle bzw. Projekt + 100 m,
//    auf 10 m gerundet (gleicher Ausschnitt = gleiches Bild aus dem Browser-Cache), etwa 25 cm pro Bildpunkt. Gedreht wie der Plan
//    (Projektnorden). Nur am Bildschirm (Klasse «hint»): Planblatt, PDF und SVG-Export bleiben ohne Luftbild.
// 1b. Katasterplan (Christian 21.12.2026: «am liebsten den ganzen Katasterplan, nicht nur unseren Ausschnitt», Vorbild AGIS): Knopf
//    «Kataster» in der Statusleiste. Farbiger Katasterplan der Kantone (wms.geo.admin.ch, ch.kantone.cadastralwebmap-farbe: alle
//    Parzellen mit Nummern, Gebäude, Strassen, Gewässer) über den Zonenfarben der Nutzungsplanung (geodienste.ch, Grundnutzung, in
//    den Farben nach Hauptnutzung wie im AGIS), Umkreis 400 m um die Parzelle. Mit Luftbild zusammen: Katasterlinien über dem Foto,
//    ohne Zonenfarben. Der Zuschnitt Parzelle + 50 m gilt nur für den Geometerplan (Planblatt), nicht für diesen Hintergrund.
// 2. Bäume: Einzelbäume und Gehölze aus der Lebensraumkarte der Schweiz (BAFU, aus Lidar: Kronenfläche, Höhe, immergrün) über
//    api3.geo.admin.ch, von selbst geladen, sobald das Projekt eine Lage hat. Im 3D Stamm und Krone (Laubbaum Kugel, Nadelbaum
//    Kegel) in echter Höhe auf dem Gelände; in der Situation als Kronenkreis (nur am Bildschirm). Nachbargebäude im 3D kommen
//    weiterhin aus mod:umgebung (swissBUILDINGS3D-Grundriss mit Höhe).
const C=window.CAD,H=C.HOOKS;
const WMS='https://wms.geo.admin.ch/';
const API='https://api3.geo.admin.ch/rest/services/api/MapServer/identify';
const KEY='bzcad-luftbild';
const RAND=100,PX=.25,BRAND=80;
const $=s=>document.querySelector(s);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const G=()=>C.GEL&&C.GEL.G();
const geoOk=()=>{const g=G();return !!(g&&g.o&&isFinite(g.o[0])&&isFinite(g.o[1]))};
const toLV=p=>{const g=G();return add(g.o,RT(p,g.rot||0))};
const toLoc=E=>{const g=G();return RT(sub(E,g.o),-(g.rot||0))};
const esc=s=>C.esc(String(s??''));

/* ---------------- Ein/Aus ---------------- */
let AN=false;try{AN=localStorage.getItem(KEY)==='1'}catch(e){}
const KEYK='bzcad-kataster';let KAT=false;try{KAT=localStorage.getItem(KEYK)==='1'}catch(e){}
function setKat(v){KAT=!!v;try{localStorage.setItem(KEYK,KAT?'1':'0')}catch(e){}if(KAT)planeZonen();C.renderPlan();sync();
 C.say(KAT?(geoOk()?'Katasterplan (alle Parzellen, Gebäude, Strassen, Gewässer, Zonenfarben, 400 m Umkreis) eingeblendet – nur am Bildschirm.':'Katasterplan: zuerst die Parzelle laden.'):'Katasterplan ausgeblendet.')}
function setAn(v){AN=!!v;try{localStorage.setItem(KEY,AN?'1':'0')}catch(e){}C.renderPlan();sync();
 C.say(AN?(geoOk()?'Luftbild (swisstopo SWISSIMAGE) eingeblendet – nur am Bildschirm, nicht im Plan-Export.':'Luftbild: zuerst die Parzelle laden (das Projekt hat noch keine Lage).'):'Luftbild ausgeblendet.')}

/* ---------------- Ausschnitt ---------------- */
function boxLV(){const g=G();if(!geoOk())return null;let P=[];
 if(g.parz&&g.parz.length>2)P=g.parz.map(toLV);else{const Hh=C.GEL.footHull?C.GEL.footHull():[];if(Hh.length>2)P=Hh.map(toLV);else P=[g.o]}
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),r=v=>Math.round(v/10)*10;
 return[r(Math.min(...xs)-RAND),r(Math.min(...ys)-RAND),r(Math.max(...xs)+RAND),r(Math.max(...ys)+RAND)]}
function url(b){const w=Math.min(2048,Math.round((b[2]-b[0])/PX)),h=Math.min(2048,Math.round((b[3]-b[1])/PX));
 return`${WMS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=${b.join(',')}&WIDTH=${w}&HEIGHT=${h}&FORMAT=image/jpeg`}
// Bild 1×1 mit Matrix: (0,0) = links oben (E0/N1), (1,0) = rechts oben, (0,1) = links unten
function bild(W,op,wo){if(!AN||!geoOk())return'';const b=boxLV();if(!b)return'';
 const p00=W(toLoc([b[0],b[3]])),p10=W(toLoc([b[2],b[3]])),p01=W(toLoc([b[0],b[1]])),f=v=>(+v).toFixed(2);
 return`<image class="hint" data-luftbild="${wo}" href="${esc(url(b))}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" opacity="${op}" pointer-events="none" transform="matrix(${f(p10[0]-p00[0])} ${f(p10[1]-p00[1])} ${f(p01[0]-p00[0])} ${f(p01[1]-p00[1])} ${f(p00[0])} ${f(p00[1])})"/>`}
/* ---------------- Katasterplan ---------------- */
const GROSS=400,KPX=.5;
function boxGross(){const b=boxLV();if(!b)return null;const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,r=v=>Math.round(v/50)*50;return[r(cx)-GROSS,r(cy)-GROSS,r(cx)+GROSS,r(cy)+GROSS]}
function urlK(b){const w=Math.round((b[2]-b[0])/KPX),h=Math.round((b[3]-b[1])/KPX);
 return`${WMS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.kantone.cadastralwebmap-farbe&STYLES=&CRS=EPSG:2056&BBOX=${b.join(',')}&WIDTH=${w}&HEIGHT=${h}&FORMAT=image/png&TRANSPARENT=true`}
function matrix(W,b){const p00=W(toLoc([b[0],b[3]])),p10=W(toLoc([b[2],b[3]])),p01=W(toLoc([b[0],b[1]])),f=v=>(+v).toFixed(2);return`matrix(${f(p10[0]-p00[0])} ${f(p10[1]-p00[1])} ${f(p01[0]-p00[0])} ${f(p01[1]-p00[1])} ${f(p00[0])} ${f(p00[1])})`}
// Zonenfarben nach Hauptnutzung (VS Nutzungsplanung): wie AGIS, hell
const ZF={11:'#fdd59b',12:'#d9bde8',13:'#f5bd96',14:'#f2a3a3',15:'#c6d0ee',16:'#fde6b2',17:'#e4cff0',19:'#fddcbc',31:'#bde5b3',32:'#bde5b3',39:'#bde5b3',44:'#a9d39f'};
function zfarbe(z){const n=String(z.n||'')+' '+String(z.kt||'');if(/^Gewässer/i.test(z.n))return'#bfe0f5';if(/strasse|Verkehr|Bahn/i.test(n))return null;if(/Gewässer|Ufer|Grün|Freihalte|Natur|Schutz/i.test(n)&&!/Wohn|Kern|Dorf/i.test(n))return'#bde5b3';return ZF[z.hn]||null}
const ZST={key:'',busy:false,L:[]};
function planeZonen(){if(!KAT||!geoOk()||ZST.busy)return;const b=boxGross();if(!b)return;const k=b.join(',');if(ZST.key===k)return;ZST.key=k;ZST.busy=true;
 const u=`https://geodienste.ch/db/npl_nutzungsplanung_v1_2_0/deu?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ms:grundnutzung&BBOX=${b.join(',')},urn:ogc:def:crs:EPSG::2056&SRSNAME=urn:ogc:def:crs:EPSG::2056&OUTPUTFORMAT=geojson&COUNT=1500`;
 fetch(u).then(r=>r.ok?r.json():null).catch(()=>null).then(j=>{ZST.busy=false;if(!j||ZST.key!==k)return;const L=[];
  for(const f of j.features||[]){const a=f.properties||{},gm=f.geometry||{},PP=gm.type==='Polygon'?[gm.coordinates]:gm.type==='MultiPolygon'?gm.coordinates:[];
   const z={n:String(a.typ_kommunal_bezeichnung||a.typ_kantonal_bezeichnung||''),kt:String(a.typ_kantonal_bezeichnung||''),hn:+a.hauptnutzung_code||0};const c=zfarbe(z);if(!c)continue;
   for(const P of PP)if(P&&P[0]&&P[0].length>2)L.push({c,n:z.n,R:P.map(r=>r.map(q=>[+q[0],+q[1]]))})}
  ZST.L=L;C.renderPlan()})}
function kataster(W,op,wo){if(!KAT||!geoOk())return'';const b=boxGross();if(!b)return'';let o='';
 if(!AN&&ZST.L.length){const pp=R=>'M'+R.map(q=>{const s=W(toLoc(q));return s[0].toFixed(1)+' '+s[1].toFixed(1)}).join('L')+'Z';
  for(const z of ZST.L)o+=`<path d="${z.R.map(pp).join('')}" fill="${z.c}" fill-rule="evenodd" stroke="none"><title>${esc(z.n)}</title></path>`;
  o=`<g data-zonen="${ZST.L.length}" style="mix-blend-mode:multiply" pointer-events="none">${o}</g>`}// Katasterplan hat weisse Flächen: Zonenfarbe darüber multipliziert (Linien bleiben dunkel)
 const det=detailK(W,b);
 return`<g class="hint" data-kataster="${wo}" pointer-events="none" opacity="${AN?.9:op}" style="isolation:isolate"><rect x="-1e5" y="-1e5" width="2e5" height="2e5" fill="#fff" opacity="${AN?0:1}"/><image href="${esc(urlK(b))}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" transform="${matrix(W,b)}"/>${det}${o}</g>`}
// Ausschnitt am Bildschirm schärfer, sobald näher als 0.5 m pro Bildpunkt gezoomt ist (gerundet, damit Verschieben das Bild wiederverwendet)
function detailK(W,B){const sv=C.svg;if(!sv||!C.S2W)return'';const w=sv.clientWidth,h=sv.clientHeight,s=(C.pv&&C.pv.s)||1;if(1/s>=KPX*.9)return'';
 const Q=[[0,0],[w,0],[0,h],[w,h]].map(q=>toLV(C.S2W(q[0],q[1]))),xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]);const res=Math.max(.08,Math.pow(2,Math.round(Math.log2(1/s)))),g=res*256;
 let b=[Math.floor(Math.min(...xs)/g)*g,Math.floor(Math.min(...ys)/g)*g,Math.ceil(Math.max(...xs)/g)*g,Math.ceil(Math.max(...ys)/g)*g];
 b=[Math.max(b[0],B[0]),Math.max(b[1],B[1]),Math.min(b[2],B[2]),Math.min(b[3],B[3])];if(b[2]<=b[0]||b[3]<=b[1])return'';
 const nx=Math.round((b[2]-b[0])/res),ny=Math.round((b[3]-b[1])/res);if(nx>3000||ny>3000)return'';
 const u=`${WMS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.kantone.cadastralwebmap-farbe&STYLES=&CRS=EPSG:2056&BBOX=${b.map(v=>+v.toFixed(2)).join(',')}&WIDTH=${nx}&HEIGHT=${ny}&FORMAT=image/png&TRANSPARENT=true`;
 return`<image data-katdetail="1" href="${esc(u)}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" transform="${matrix(W,b)}"/>`}
const grundLv=()=>{const L=C.M.levels.slice().sort((a,b)=>a.z-b.z);return(L.find(l=>Math.abs(l.z)<0.01)||L.find(l=>l.z+l.h>0.05)||L[0]||{}).id};
H.sitUnter=H.sitUnter||[];
H.sitUnter.unshift(({W,vp})=>{if(!vp)setTimeout(planeBaeume,0);return bild(W,.9,'sit')+kataster(W,.85,'sit')+baeumeSit(W)});// zuunterst
H.planUnder.unshift(lv=>{if(C.viewMode!=='plan'&&C.viewMode!=='beide')return'';if(lv!==grundLv())return'';return bild(C.W2S,.55,'pl')+kataster(C.W2S,.45,'pl')});

/* ---------------- Statusleiste ---------------- */
const ICOK='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z"/><path d="M9 3v16M15 5v16"/></svg>';
const ICO='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/></svg>';
function knopf(){const bar=$('#stbar');if(!bar||bar.querySelector('[data-luft]'))return;const grp=bar.querySelector('[data-stg="ds"]')||bar;
 const b=document.createElement('button');b.type='button';b.className='stb';b.dataset.luft='1';b.dataset.pb='st:luft';
 b.title='Luftbild (swisstopo SWISSIMAGE) unter Situation und Grundriss ein/aus – nur am Bildschirm';b.innerHTML=ICO+'<span>Luftbild</span>';
 b.addEventListener('click',e=>{e.stopPropagation();setAn(!AN)});
 const k=document.createElement('button');k.type='button';k.className='stb';k.dataset.kat='1';k.dataset.pb='st:kataster';
 k.title='Katasterplan (alle Parzellen mit Nummern, Gebäude, Strassen, Gewässer, Zonenfarben) unter Situation und Grundriss ein/aus – nur am Bildschirm';k.innerHTML=ICOK+'<span>Kataster</span>';
 k.addEventListener('click',e=>{e.stopPropagation();setKat(!KAT)});grp.appendChild(k);grp.appendChild(b);sync()}
function sync(){const b=$('#stbar [data-luft]'),k=$('#stbar [data-kat]');if(b){b.classList.toggle('on',AN);b.setAttribute('aria-pressed',AN)}if(k){k.classList.toggle('on',KAT);k.setAttribute('aria-pressed',KAT)}}
H.refresh.push(()=>{knopf();planeBaeume();planeZonen()});
H.start.push(()=>setTimeout(knopf,0));
H.commands.push(s=>{if(/^(kataster|katasterplan)( (ein|an|zeigen))?$/.test(s)){setKat(true);return' '}if(/^(kataster|katasterplan) (aus|weg)$/.test(s)){setKat(false);return' '}if(/^(luftbild|orthofoto)( (ein|an|zeigen))?$/.test(s)){setAn(true);return' '}if(/^(luftbild|orthofoto) (aus|weg)$/.test(s)){setAn(false);return' '}return null});

/* ---------------- Bäume ---------------- */
const ST={busy:false,key:'',fehl:false};
const getJ=u=>C.georef&&C.georef.getJ?C.georef.getJ(u):fetch(u).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
function keyB(){const b=boxLV();return b?b.join(','):''}
function planeBaeume(){if(!geoOk()||ST.busy||!['sit','d3','beide'].includes(C.viewMode))return;/* erst laden, wenn Situation oder 3D gezeigt wird */const k=keyB(),g=G();if(!k||(g.baeume&&g.baeume.key===k)||ST.key===k)return;ST.key=k;setTimeout(()=>ladeBaeume(k),400)}
function mitte(R){let A=0,x=0,y=0;for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],c=a[0]*b[1]-b[0]*a[1];A+=c;x+=(a[0]+b[0])*c;y+=(a[1]+b[1])*c}
 if(Math.abs(A)<1e-9){const n=R.length;return[R.reduce((s,q)=>s+q[0],0)/n,R.reduce((s,q)=>s+q[1],0)/n]}return[x/3/A,y/3/A]}
async function ladeBaeume(k){if(k!==keyB())return;const b=k.split(',').map(Number),e=[b[0]+RAND-BRAND,b[1]+RAND-BRAND,b[2]-RAND+BRAND,b[3]-RAND+BRAND];
 ST.busy=true;let j=null;try{j=await getJ(`${API}?geometryType=esriGeometryEnvelope&geometry=${e.join(',')}&tolerance=0&layers=all:ch.bafu.lebensraumkarte-schweiz_gehoelze&sr=2056&returnGeometry=true&geometryFormat=geojson&limit=200&lang=de`)}catch(x){ST.fehl=true}
 ST.busy=false;if(!j||k!==keyB())return;const L=[];
 for(const f of j.results||[]){const a=f.properties||f.attributes||{},gm=f.geometry||{};const R=gm.type==='Polygon'?gm.coordinates[0]:gm.type==='MultiPolygon'?gm.coordinates[0][0]:null;if(!R||R.length<3)continue;
  const m=mitte(R.map(q=>[+q[0],+q[1]])),A=+a.crown_area||0,h=+a.max_hght||0;if(!(h>1.5))continue;
  const r=Math.max(.8,Math.min(9,Math.sqrt((A||Math.PI*4)/Math.PI)));L.push({p:toLoc(m).map(v=>+v.toFixed(2)),r:+r.toFixed(2),h:+h.toFixed(1),ev:/^ja$/i.test(String(a.evergreen_de||'')),t:String(a.typoch_de||'').replace(/^[\d.]+\s*/,''),b:/^6000\b|einzelbaum/i.test(String(a.typoch_de||''))})}
 const g=G();g.baeume={key:k,quelle:'BAFU Lebensraumkarte (Gehölze, Lidar)',L};try{C.save()}catch(x){}
 if(!L.length)return;if(C.viewMode==='sit')C.renderPlan();if(C.viewMode==='d3'||C.viewMode==='beide')C.refresh(true)}
/* Situation: Bäume nur zusammen mit dem Luftbild (Christian 21.12.2026, Katasterplan als Vorbild: die Baugesuchs-Situation zeigt nur AV-Inhalt); im 3D immer */
function baeumeSit(W){const g=G();if(!AN||!g||!g.baeume||!g.baeume.L.length)return'';const s=C.pv?C.pv.s:1;let o='';
 for(const t of g.baeume.L){const c=W(t.p);o+=`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(t.r*s).toFixed(1)}" fill="${AN?'none':'#e3efd9'}" fill-opacity=".55" stroke="#4d7c3a" stroke-width="1"/><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="1.5" fill="#4d7c3a"/>`}
 return`<g class="hint" data-baeume="${g.baeume.L.length}" pointer-events="none">${o}</g>`}
let BG=null;
// Krone unregelmässig statt glatter Kugel (Christian 22.12.2026, KI-Bild): vier Formen, Grösse und Höhe bleiben aus Lidar
const KRONE=[];function krone(i){if(KRONE[i])return KRONE[i];const T=C.THREE,g=new T.SphereGeometry(1,40,28),p=g.attributes.position,v=new T.Vector3(),f=(x,y,z,k)=>Math.sin(x*k+i*1.7)*Math.sin(y*k*1.1+i*2.3+1)*Math.sin(z*k*.9+i*.7+2);
 for(let n=0;n<p.count;n++){v.fromBufferAttribute(p,n);const r=1-.16+.2*f(v.x,v.y,v.z,3.1)+.12*f(v.y,v.z,v.x,6.7)+.07*f(v.z,v.x,v.y,14);v.multiplyScalar(Math.min(1.05,r));p.setXYZ(n,v.x,v.y,v.z)}g.computeVertexNormals();g.userData.fest=1;return KRONE[i]=g}
H.build3.push(()=>{const T=C.THREE,sc=C.scene;if(!T||!sc)return;setTimeout(planeBaeume,0);if(BG){sc.remove(BG);BG.traverse(o=>{if(o.geometry&&!o.geometry.userData.fest)o.geometry.dispose()});BG=null}
 const g=G();if(!g||!g.baeume||!g.baeume.L.length)return;BG=new T.Group();BG.name='baeume';
 const mS=new T.MeshStandardMaterial({color:0x6b4f36,roughness:1,metalness:0}),mL=new T.MeshStandardMaterial({color:0x6b8f4e,roughness:1,metalness:0}),mN=new T.MeshStandardMaterial({color:0x2f5d34,roughness:1,metalness:0});
 const tz=p=>{try{return C.GEL.tMass(p)}catch(e){return 0}};
 for(const t of g.baeume.L){const z0=tz(t.p),baum=t.b!==false;
  // Form: Einzelbaum = Stamm + Krone (Krone nie flacher als 0.7 × Radius, Stamm mind. 1 m); Gebüsch/Hecke = Busch am Boden, ohne Stamm
  let r=t.r,a,hs;if(baum){r=Math.min(r,.45*t.h+1);if(t.ev){a=Math.max(t.h*.75,1)/2;hs=t.h-2*a}else{a=Math.min(Math.max((t.h*.6)/2,.7*r),(t.h-1)/2);hs=t.h-2*a}}else{a=Math.min(t.h/2,r);hs=0;r=Math.min(r,4)}
  hs=Math.max(hs,0);const hk=2*a,A=C.T3(t.p[0],t.p[1],z0),B=C.T3(t.p[0],t.p[1],z0+Math.max(hs,.01)),K=C.T3(t.p[0],t.p[1],z0+hs+a);
  const st=new T.Mesh(new T.CylinderGeometry(.12,.18,Math.max(hs,.01),6),mS);st.position.set((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);st.visible=hs>.2;
  const kr=t.ev?new T.Mesh(new T.ConeGeometry(r,hk,10),mN):new T.Mesh(krone(Math.abs(Math.round(t.p[0]*7+t.p[1]*3))%4),mL);
  if(!t.ev)kr.scale.set(r,a,r);kr.position.set(K.x,K.y,K.z);
  // Achse «oben» der Szene (T3 rechnet z = Höhe in die Szenen-Achse um)
  const up=new T.Vector3(B.x-A.x,B.y-A.y,B.z-A.z).normalize();if(up.lengthSq()>0){const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),up);st.quaternion.copy(q);kr.quaternion.copy(q)}
  st.castShadow=kr.castShadow=true;st.userData.baum=kr.userData.baum=1;BG.add(st,kr)}
 sc.add(BG)});

C.luftbild={url,urlK,boxGross,setKat,get kat(){return KAT},ZST,boxLV,setAn,get an(){return AN},ladeBaeume:()=>{ST.key='';const g=G();if(g)g.baeume=null;planeBaeume()},ST};
