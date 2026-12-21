// mod:luftbild – Luftbild und Bäume der Umgebung (Christian 21.12.2026, Vorbild Geolokalisierungsassistent Vectorworks 2027:
//  «Luftbild bzw. Orthofoto von swisstopo als Hintergrund, im 3D auch Gebäude und Bäume der Umgebung»; Ein-/Ausblenden über die
//  Statusleiste, nicht über ein Einstellfenster).
// 1. Luftbild: SWISSIMAGE (swisstopo, wms.geo.admin.ch, LV95) unter Situation und Grundriss des Erdgeschosses. Knopf «Luftbild» in
//    der Statusleiste (gemerkt im Browser, nicht im Projekt, kein Rückgängig-Schritt). Ausschnitt = Parzelle bzw. Projekt + 100 m,
//    auf 10 m gerundet (gleicher Ausschnitt = gleiches Bild aus dem Browser-Cache), etwa 25 cm pro Bildpunkt. Gedreht wie der Plan
//    (Projektnorden). Nur am Bildschirm (Klasse «hint»): Planblatt, PDF und SVG-Export bleiben ohne Luftbild.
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
const grundLv=()=>{const L=C.M.levels.slice().sort((a,b)=>a.z-b.z);return(L.find(l=>Math.abs(l.z)<0.01)||L.find(l=>l.z+l.h>0.05)||L[0]||{}).id};
H.sitUnter=H.sitUnter||[];
H.sitUnter.unshift(({W})=>bild(W,.9,'sit')+baeumeSit(W));// zuunterst
H.planUnder.unshift(lv=>{if(C.viewMode!=='plan'&&C.viewMode!=='beide')return'';if(lv!==grundLv())return'';return bild(C.W2S,.55,'pl')});

/* ---------------- Statusleiste ---------------- */
const ICO='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/></svg>';
function knopf(){const bar=$('#stbar');if(!bar||bar.querySelector('[data-luft]'))return;const grp=bar.querySelector('[data-stg="ds"]')||bar;
 const b=document.createElement('button');b.type='button';b.className='stb';b.dataset.luft='1';b.dataset.pb='st:luft';
 b.title='Luftbild (swisstopo SWISSIMAGE) unter Situation und Grundriss ein/aus – nur am Bildschirm';b.innerHTML=ICO+'<span>Luftbild</span>';
 b.addEventListener('click',e=>{e.stopPropagation();setAn(!AN)});grp.appendChild(b);sync()}
function sync(){const b=$('#stbar [data-luft]');if(!b)return;b.classList.toggle('on',AN);b.setAttribute('aria-pressed',AN)}
H.refresh.push(()=>{knopf();planeBaeume()});
H.start.push(()=>setTimeout(knopf,0));
H.commands.push(s=>{if(/^(luftbild|orthofoto)( (ein|an|zeigen))?$/.test(s)){setAn(true);return' '}if(/^(luftbild|orthofoto) (aus|weg)$/.test(s)){setAn(false);return' '}return null});

/* ---------------- Bäume ---------------- */
const ST={busy:false,key:'',fehl:false};
const getJ=u=>C.georef&&C.georef.getJ?C.georef.getJ(u):fetch(u).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
function keyB(){const b=boxLV();return b?b.join(','):''}
function planeBaeume(){if(!geoOk()||ST.busy)return;const k=keyB(),g=G();if(!k||(g.baeume&&g.baeume.key===k)||ST.key===k)return;ST.key=k;setTimeout(()=>ladeBaeume(k),400)}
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
function baeumeSit(W){const g=G();if(!g||!g.baeume||!g.baeume.L.length)return'';const s=C.pv?C.pv.s:1;let o='';
 for(const t of g.baeume.L){const c=W(t.p);o+=`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(t.r*s).toFixed(1)}" fill="${AN?'none':'#e3efd9'}" fill-opacity=".55" stroke="#4d7c3a" stroke-width="1"/><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="1.5" fill="#4d7c3a"/>`}
 return`<g class="hint" data-baeume="${g.baeume.L.length}" pointer-events="none">${o}</g>`}
let BG=null;
H.build3.push(()=>{const T=C.THREE,sc=C.scene;if(!T||!sc)return;if(BG){sc.remove(BG);BG.traverse(o=>{if(o.geometry)o.geometry.dispose()});BG=null}
 const g=G();if(!g||!g.baeume||!g.baeume.L.length)return;BG=new T.Group();BG.name='baeume';
 const mS=new T.MeshLambertMaterial({color:0x6b4f36}),mL=new T.MeshLambertMaterial({color:0x5e8f3e}),mN=new T.MeshLambertMaterial({color:0x2f5d34});
 const tz=p=>{try{return C.GEL.tMass(p)}catch(e){return 0}};
 for(const t of g.baeume.L){const z0=tz(t.p),baum=t.b!==false;
  // Form: Einzelbaum = Stamm + Krone (Krone nie flacher als 0.7 × Radius, Stamm mind. 1 m); Gebüsch/Hecke = Busch am Boden, ohne Stamm
  let r=t.r,a,hs;if(baum){r=Math.min(r,.45*t.h+1);if(t.ev){a=Math.max(t.h*.75,1)/2;hs=t.h-2*a}else{a=Math.min(Math.max((t.h*.6)/2,.7*r),(t.h-1)/2);hs=t.h-2*a}}else{a=Math.min(t.h/2,r);hs=0;r=Math.min(r,4)}
  hs=Math.max(hs,0);const hk=2*a,A=C.T3(t.p[0],t.p[1],z0),B=C.T3(t.p[0],t.p[1],z0+Math.max(hs,.01)),K=C.T3(t.p[0],t.p[1],z0+hs+a);
  const st=new T.Mesh(new T.CylinderGeometry(.12,.18,Math.max(hs,.01),6),mS);st.position.set((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);st.visible=hs>.2;
  const kr=t.ev?new T.Mesh(new T.ConeGeometry(r,hk,10),mN):new T.Mesh(new T.SphereGeometry(1,12,8),mL);
  if(!t.ev)kr.scale.set(r,a,r);kr.position.set(K.x,K.y,K.z);
  // Achse «oben» der Szene (T3 rechnet z = Höhe in die Szenen-Achse um)
  const up=new T.Vector3(B.x-A.x,B.y-A.y,B.z-A.z).normalize();if(up.lengthSq()>0){const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),up);st.quaternion.copy(q);kr.quaternion.copy(q)}
  st.castShadow=kr.castShadow=true;st.userData.baum=kr.userData.baum=1;BG.add(st,kr)}
 sc.add(BG)});

C.luftbild={url,boxLV,setAn,get an(){return AN},ladeBaeume:()=>{ST.key='';const g=G();if(g)g.baeume=null;planeBaeume()},ST};
