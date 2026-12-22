// mod:unterlage3 – Geometerplan als Basis, grosse Unterlagen ohne Hänger (Christian 20.12.2026, Projekt 911:
// «CAD hängt … habe eine Unterlage reingeladen», «nicht mehr zoomen … sehe nicht mal das ganze Haus», «Rechtsklick alles
// zeigen zeigt nur das, was ich selber gezeichnet habe», «Der Geometerplan sollte immer die Basis sein», «Projekt würde ich an
// dieser dunkelgrauen Diagonallinie ausrichten … der Hintergrund müsste drehen, der Norden müsste sich auch drehen»).
//  1. DXF/DWG in LV95 oder grösser als 6 MB: eigener Leser in Stücken (nie > ~15 ms am Stück, Fortschritt mit «Abbrechen»),
//     Daten kompakt (Float64Array) in IndexedDB, beim Start verzögert nachgeladen; gezeichnet als Bild in Bildschirmauflösung,
//     in Stücken gerechnet (Ausschnitt, Punkte < 1 px weggelassen); beim Zoomen/Verschieben wird das letzte Bild mitgeführt.
//  2. Zoom-Grenzen nach Gesamtumfang (Modell + Unterlagen + Umgebung), «Alles zeigen» mit allen sichtbaren Unterlagen.
//  3. Koordinaten > 2'000'000 → LV95 in m: liegt über die Georeferenz (C.geo, M.gel.o/rot) von selbst am richtigen Ort.
//     Ohne Georeferenz: Projektnullpunkt aus der Parzelle in der Mitte des Plans vorschlagen. Layer nach GEOBAU-DXF
//     (SN 612 020, 01ttg: 011 Fixpunkte, 012 Bodenbedeckung (01211 Gebäude), 013 Einzelobjekte, 014 Höhen, 015 Namen,
//     016 Liegenschaften (0161–0164 Grenzen, 0165 Grenzpunkte), 017 Leitungen, 018 Hoheitsgrenzen, Endziffer 9 = Nummer/Text)
//     und nach Namen (Gebaeude, Liegenschaft, Grenzpunkt, Hoehenkurve …) zugeordnet – Werkplan-Darstellung je Art.
//  4. Unterlage einpassen mit 2 Punkten, auf Koordinaten setzen, Massstab 1:500/1:1000 (Rechtsklick auf die Unterlage).
//  5. «An Linie ausrichten»: Linie im Geometerplan/in der Unterlage, dann Modellkante (oder waagrecht/senkrecht) → Unterlagen
//     und Umgebung drehen, das Modell bleibt rechtwinklig, M.gel.rot (Projektnorden) folgt.
//  6. Start-Hinweis im leeren Projekt: Lage/Adresse → amtliche Vermessung, Geometerplan laden, an Linie ausrichten.
//  7. Linie einer Unterlage als Baulinie/Abstandslinie übernehmen (M.baul), Live-Prüfung mit Mass im Plan.
const C=window.CAD,H=C.HOOKS;
const U=()=>window.UNTERLAGE;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const RT=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const f2=v=>(+v).toFixed(2);
const grp=v=>{const [i,f]=(+v).toFixed(2).split('.');return i.replace(/\B(?=(\d{3})+(?!\d))/g,"'")+'.'+f};
const inCH=(E,N)=>E>2.4e6&&E<2.9e6&&N>1.05e6&&N<1.35e6;
const G=()=>C.GEL&&C.GEL.G();
const geoOk=()=>!!(C.geo&&C.geo.ok);
const DEG=Math.PI/180;
const segD=(p,a,b)=>{const v=sub(b,a),L2=dot(v,v)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,a),v)/L2));return{d:len(sub(p,add(a,mul(v,t)))),q:add(a,mul(v,t)),t}};
const yieldF=()=>new Promise(r=>setTimeout(r,0));

/* =================================================================== Arten (AV-Layer) */
const KAT={
 bb:{n:'Bodenbedeckung',st:'#8c8c8c',w:.7},eo:{n:'Einzelobjekte',st:'#5c5c5c',w:.8,dash:[5,3]},hk:{n:'Höhen',st:'#a47148',w:.6},
 leit:{n:'Leitungen',st:'#c05621',w:.6,dash:[7,3]},and:{n:'übrige',st:'#8a94a3',w:.6},fix:{n:'Fixpunkte',st:'#2b6cb0',w:.8},
 geb:{n:'Gebäude',st:'#3a3a3a',w:1.6,fill:'#d6d6d6'},parz:{n:'Parzellengrenze',st:'#111',w:1.3},hg:{n:'Hoheitsgrenze',st:'#6b46c1',w:1.5,dash:[12,3,2,3]},
 gp:{n:'Grenzpunkte',st:'#111',w:1},nr:{n:'Nummern/Namen',st:'#333',w:.6}};
const ORDER=['bb','eo','hk','leit','and','fix','geb','parz','hg','gp','nr'];
function avKat(name){const s=String(name||'').toUpperCase().trim();
 if(/HEIGHT|H(OE|Ö|O)HE|KOTE|HOHE/.test(s)&&!/^01[2368]/.test(s))return'hk';
 const m=s.match(/^0?1(\d)(\d)(\d)(?!\d)/);
 if(m){const t=m[1],g=m[2],e=m[3];if(e==='9')return'nr';
  if(t==='1')return'fix';if(t==='2')return g==='1'?'geb':'bb';if(t==='3')return'eo';if(t==='4')return'hk';if(t==='5')return'nr';
  if(t==='6')return g==='5'?'gp':'parz';if(t==='7')return'leit';if(t==='8')return'hg';return'and'}
 if(/GRENZP|GRENZ_P|\bGP\b|MARCHSTEIN|GRENZZEICHEN/.test(s))return'gp';
 if(/GEB(Ä|AE|A)UDE|GEBAEUDE|BUILDING|^GEB\b|HAUS/.test(s))return'geb';
 if(/LIEGENSCH|PARZ|GRUNDST|PARCEL|GRENZE|GRENZ\b|KATASTER/.test(s))return/GEMEINDE|KANTON|HOHEIT/.test(s)?'hg':'parz';
 if(/NUMMER|^NR|_NR|TEXT|NAME|BESCHR|NOMENKL|LABEL|SCHRIFT/.test(s))return'nr';
 if(/KURVE|CONTOUR|H(OE|Ö)HENL/.test(s))return'hk';
 if(/BODENBED|^BB|STRASSE|TROTTOIR|WIESE|WALD|GEW(Ä|AE)SSER/.test(s))return'bb';
 if(/EINZELOBJ|^EO|MAUER|TREPPE|BRUNNEN/.test(s))return'eo';
 if(/FIXP|LFP|HFP/.test(s))return'fix';
 if(/LEITUNG|ROHR/.test(s))return'leit';
 return'and'}

/* =================================================================== 1) DXF in Stücken lesen */
const UNITF={1:.0254,2:.3048,4:.001,5:.01,6:1};
async function lesen(text,prog,ab){
 const N=text.length;let i=0,code=0,val='';
 const next=()=>{if(i>=N)return false;let e=text.indexOf('\n',i);if(e<0)e=N;code=parseInt(text.slice(i,e));i=e+1;e=text.indexOf('\n',i);if(e<0)e=N;val=text.slice(i,e).trim();i=e+1;return true};
 const P=[],EL=[],ES=[],EN=[],EC=[],Q=[],T=[],LAY=new Map(),lay=n=>{let k=LAY.get(n);if(k==null){k=LAY.size;LAY.set(n,k)}return k};
 let sec=null,ins=0,cur=null,poly=null,n=0,t0=performance.now();
 const pushPts=(pts,l,c)=>{if(pts.length<2)return;ES.push(P.length/2);EN.push(pts.length);EL.push(l);EC.push(c?1:0);for(const q of pts)P.push(q[0],q[1])};
 const arcPts=(cx,cy,r,a0,a1)=>{if(a1<=a0)a1+=360;const k=Math.max(4,Math.ceil((a1-a0)/8)),o=[];for(let j=0;j<=k;j++){const a=(a0+(a1-a0)*j/k)*DEG;o.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}return o};
 const bul=(a,b,bu,o)=>{const th=4*Math.atan(bu),ch=len(sub(b,a));if(ch<1e-9)return;const r=ch/(2*Math.sin(th/2)),mid=mul(add(a,b),.5),nn=[-(b[1]-a[1])/ch,(b[0]-a[0])/ch],h=r*Math.cos(th/2),c=add(mid,mul(nn,h)),a0=Math.atan2(a[1]-c[1],a[0]-c[0]),k=Math.max(2,Math.ceil(Math.abs(th)/(Math.PI/12)));for(let j=1;j<k;j++){const an=a0+th*j/k;o.push([c[0]+Math.abs(r)*Math.cos(an),c[1]+Math.abs(r)*Math.sin(an)])}};
 const fin=()=>{const d=cur;cur=null;if(!d)return;const l=lay(d.l||'0');
  if(d.t==='LINE')pushPts([[d.x,d.y],[d.x1,d.y1]],l,0);
  else if(d.t==='LWPOLYLINE'){const v=d.v,o=[];for(let j=0;j<v.length;j++){o.push([v[j][0],v[j][1]]);const nx=v[j+1]||((d.f&1)?v[0]:null);if(v[j][2]&&nx)bul(v[j],nx,v[j][2],o)}pushPts(o,l,d.f&1)}
  else if(d.t==='CIRCLE')pushPts(arcPts(d.x,d.y,d.r,0,360),l,1);
  else if(d.t==='ARC')pushPts(arcPts(d.x,d.y,d.r,d.a0||0,d.a1||360),l,0);
  else if(d.t==='POINT'||d.t==='INSERT')Q.push(d.x,d.y,l);
  else if((d.t==='TEXT'||d.t==='MTEXT')&&d.s){const s=d.s.replace(/\\P/g,' ').replace(/\\[A-Za-z][^;]*;/g,'').replace(/[{}]/g,'').trim();if(s)T.push({l,x:d.x,y:d.y,h:d.h||1,r:d.r||0,s})}
  else if(d.t==='POLYLINE'){poly={l,f:d.f||0,v:[]}}
  else if(d.t==='VERTEX'&&poly){if(!((d.f||0)&128&&!((d.f||0)&64)))poly.v.push([d.x,d.y,d.b||0])}
  else if(d.t==='SEQEND'&&poly){const v=poly.v,o=[];for(let j=0;j<v.length;j++){o.push([v[j][0],v[j][1]]);const nx=v[j+1]||((poly.f&1)?v[0]:null);if(v[j][2]&&nx)bul(v[j],nx,v[j][2],o)}pushPts(o,poly.l,poly.f&1);poly=null}};
 while(next()){
  if(++n%4000===0&&performance.now()-t0>12){if(ab&&ab.v)throw new Error('abgebrochen');prog&&prog(i/N);await yieldF();t0=performance.now()}
  if(code===0){fin();
   if(val==='SECTION'){next();sec=val;continue}if(val==='ENDSEC'){sec=null;continue}
   if(sec==='ENTITIES')cur={t:val,x:0,y:0};continue}
  if(sec==='HEADER'&&code===9&&val==='$INSUNITS'){next();ins=+val;continue}
  if(!cur)continue;
  switch(code){
   case 8:cur.l=val;break;
   case 10:if(cur.t==='LWPOLYLINE'){(cur.v=cur.v||[]).push([+val,0,0])}else cur.x=+val;break;
   case 20:if(cur.t==='LWPOLYLINE'){if(cur.v&&cur.v.length)cur.v[cur.v.length-1][1]=+val}else cur.y=+val;break;
   case 11:cur.x1=+val;break;case 21:cur.y1=+val;break;
   case 42:if(cur.t==='LWPOLYLINE'){if(cur.v&&cur.v.length)cur.v[cur.v.length-1][2]=+val}else cur.b=+val;break;
   case 40:if(cur.t==='TEXT'||cur.t==='MTEXT')cur.h=+val;else cur.r=+val;break;
   case 50:if(cur.t==='ARC')cur.a0=+val;else cur.r=+val*DEG;break;
   case 51:cur.a1=+val;break;
   case 70:cur.f=+val;break;
   case 1:case 3:cur.s=(cur.s||'')+val;break}}
 fin();if(cur)fin();
 if(!EN.length&&!Q.length)return null;
 // LV95? Mehrheit der Punkte in der Schweiz (E 2.4–2.9 Mio, N 1.05–1.35 Mio)
 let nin=0,ns=0;const st=Math.max(1,Math.floor(P.length/2/4000));for(let j=0;j<P.length;j+=2*st){ns++;if(inCH(P[j],P[j+1]))nin++}
 const lv95=ns>0&&nin/ns>.6;
 // Rahmen ohne Ausreisser (1 %/99 %)
 const xs=[],ys=[];for(let j=0;j<P.length;j+=2*st)if(!lv95||inCH(P[j],P[j+1])){xs.push(P[j]);ys.push(P[j+1])}
 for(let j=0;j<Q.length;j+=3)if(!lv95||inCH(Q[j],Q[j+1])){xs.push(Q[j]);ys.push(Q[j+1])}
 xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);const q=(A,t)=>A[Math.min(A.length-1,Math.max(0,Math.round(t*(A.length-1))))];
 const tx0=q(xs,.005),tx1=q(xs,.995),ty0=q(ys,.005),ty1=q(ys,.995),mg=Math.max(tx1-tx0,ty1-ty0)*.3;
 const x0=Math.max(xs[0],tx0-mg),y0=Math.max(ys[0],ty0-mg),x1=Math.min(xs[xs.length-1],tx1+mg),y1=Math.min(ys[ys.length-1],ty1+mg);
 let f,fsrc;if(lv95){f=1;fsrc='LV95, Meter'}else if(UNITF[ins]){f=UNITF[ins];fsrc='aus der Datei'}else{const W=Math.max(x1-x0,y1-y0);f=W>1500?.001:W>150?.01:1;fsrc='aus der Grösse'}
 const ne=EN.length,PP=new Float64Array(P.length),EB=new Float32Array(ne*4);
 for(let j=0;j<P.length;j+=2){PP[j]=(P[j]-x0)*f;PP[j+1]=(P[j+1]-y0)*f}
 for(let e=0;e<ne;e++){let a=1e18,b=1e18,c=-1e18,d=-1e18;for(let k=ES[e],K=ES[e]+EN[e];k<K;k++){const x=PP[2*k],y=PP[2*k+1];if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}EB[4*e]=a;EB[4*e+1]=b;EB[4*e+2]=c;EB[4*e+3]=d}
 const QQ=new Float64Array(Q.length);for(let j=0;j<Q.length;j+=3){QQ[j]=(Q[j]-x0)*f;QQ[j+1]=(Q[j+1]-y0)*f;QQ[j+2]=Q[j+2]}
 const names=[...LAY.keys()];
 return{P:PP,EL:Int32Array.from(EL),ES:Int32Array.from(ES),EN:Int32Array.from(EN),EC:Uint8Array.from(EC),EB,Q:QQ,T:T.map(t=>({l:t.l,x:(t.x-x0)*f,y:(t.y-y0)*f,h:t.h*f,r:t.r,s:t.s})),names,
  o:[x0*f,y0*f],bb:[0,0,(x1-x0)*f,(y1-y0)*f],f,fsrc,lv95,ne}}

/* =================================================================== Speicher (eigene IndexedDB, kompakt) */
const DATA={};// id -> kompakte Daten (+ Gruppen je Art)
let dbP=null;
function db(){return dbP||(dbP=new Promise((res,rej)=>{try{const r=indexedDB.open('bzcad-unterlage3',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}))}
async function dbDo(mode,f){const d=await db();return new Promise((res,rej)=>{const t=d.transaction('d',mode),q=f(t.objectStore('d'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})}
function bereit(u,D){// Gruppen je Art aus den Layern der Unterlage
 const L=u.dxf.layers,kat=D.names.map(n=>(L[n]&&L[n].kat)||avKat(n));const by={};for(const k of ORDER)by[k]=[];
 for(let e=0;e<D.ne;e++)by[kat[D.EL[e]]].push(e);D.by={};for(const k in by)D.by[k]=Int32Array.from(by[k]);D.kat=kat;DATA[u.id]=D;return D}
const alle=()=>{const A=U()&&U().UL;return A?Object.values(A).flat():[]};
let LADEN=0;
async function nachladen(){const L=alle().filter(u=>u.g3&&!DATA[u.id]);if(!L.length)return;LADEN=L.length;
 for(const u of L){try{const D=await dbDo('readonly',s=>s.get(u.id));if(D)bereit(u,D);else u.g3.fehlt=1}catch(e){u.g3.fehlt=1}LADEN--;C.renderPlan()}
 // verwaiste Einträge aufräumen
 try{const ids=new Set(alle().map(u=>u.id));/* Unterlagen anderer Projekte behalten (bis 22.12.2026 löschte ein Projektwechsel deren Geometerplan) */for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('bzcad-unterlage-v1'))for(const a of Object.values(JSON.parse(localStorage.getItem(k))||{}))for(const u of a)ids.add(u.id)}const keys=await dbDo('readonly',s=>s.getAllKeys());for(const k of keys||[])if(!ids.has(k))dbDo('readwrite',s=>s.delete(k)).catch(()=>{})}catch(e){}}

/* =================================================================== Fortschritt */
let PROG=null;
function prog(t,frac,ab){let d=$('#ul3prog');if(!t){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='ul3prog';d.innerHTML='<div class="t"></div><div class="b"><i></i></div><button type="button" data-ul3="abbr">Abbrechen</button>';($('#plan')||document.body).appendChild(d);
  d.querySelector('button').addEventListener('click',()=>{if(PROG)PROG.v=true})}
 d.querySelector('.t').textContent=t;d.querySelector('i').style.width=Math.round((frac||0)*100)+'%'}

/* =================================================================== Laden */
async function nimmt(file,ext){// Geometerplan (LV95) oder grosse Datei? Nur die ersten 256 KB ansehen.
 if(ext!=='dxf')return false;if(file.size>6e6)return true;return istLV95(await file.slice(0,262144).text())}
function istLV95(s){s=s.slice(0,262144);const m=s.match(/\n\s*(?:10|20)\s*\r?\n\s*(-?\d+(?:\.\d+)?)/g)||[];let n=0,k=0;
 for(let j=0;j+1<m.length&&k<400;j+=2){const x=+m[j].split(/\r?\n/).pop(),y=+m[j+1].split(/\r?\n/).pop();k++;if(inCH(x,y)||inCH(y,x))n++}
 if(!(k>0&&n/k>.5))return false;
 // Geometerplan erst mit Layern der amtlichen Vermessung (Architektenpläne in LV95 bleiben bei der Plan-Übernahme, mod/dwgimport)
 const L=new Set((s.match(/\n\s*8\s*\r?\n([^\r\n]+)/g)||[]).map(x=>x.split(/\r?\n/).pop().trim()));let av=0;for(const l of L)if(/^0?1[1-8]\d\d(?!\d)/.test(l)||/LIEGENSCH|BODENBED|EINZELOBJ|GRENZP|FIXP|H(OE|Ö)HENKURV|PARZELLE|AMTLICHE.?VERM/i.test(l))av++;return av>=2}
async function laden(file,base,text){
 const name=file.name||'Plan';PROG={v:false};const ab=PROG;
 try{
  prog(`Lese «${name}» …`,0,ab);if(text==null)text=await file.text();
  const D=await lesen(text,f=>prog(`Lese «${name}» … ${Math.round(f*100)} %`,f,ab),ab);text=null;
  if(!D){prog();C.say('In dieser Datei habe ich keine Linien gefunden.');return true}
  prog(`Bereite «${name}» vor …`,1,ab);await yieldF();
  const layers={};const cnt=new Array(D.names.length).fill(0);for(let e=0;e<D.ne;e++)cnt[D.EL[e]]++;for(let j=0;j<D.Q.length;j+=3)cnt[D.Q[j+2]]++;for(const t of D.T)cnt[t.l]++;
  D.names.forEach((n,i)=>{layers[n]={on:true,n:cnt[i],kat:avKat(n)}});
  const u={...base,kind:'dxf',name,dxf:{ents:[],layers,bb:D.bb,unit:D.f},cal:true,op:.75,lock:true,g3:{o:D.o,lv95:D.lv95,fsrc:D.fsrc,ne:D.ne}};
  bereit(u,D);
  try{await dbDo('readwrite',s=>s.put({P:D.P,EL:D.EL,ES:D.ES,EN:D.EN,EC:D.EC,EB:D.EB,Q:D.Q,T:D.T,names:D.names,ne:D.ne},u.id))}catch(e){C.say('Hinweis: Der Plan liess sich im Browser nicht dauerhaft speichern – er bleibt bis zum Neuladen sichtbar.')}
  prog();U().add(u);
  let msg=`«${esc(name)}»: ${D.ne.toLocaleString('de-CH')} Linien, ${D.names.length} Layer, Einheit m (${D.fsrc}).`;
  const zu=Object.values(layers).filter(l=>l.kat!=='and').length;if(zu)msg+=` ${zu} Layer nach der amtlichen Vermessung zugeordnet.`;
  if(D.lv95){msg+=' '+await lv95Setzen(u,D)}else{U().fitTo(u)}
  U().save();U().panel();C.renderPlan();C.say(msg);startZeigen();return true
 }catch(e){prog();if(String(e&&e.message)==='abgebrochen'){C.say(`Laden von «${esc(name)}» abgebrochen.`);return true}console.warn(e);C.say(`Die Datei «${esc(name)}» liess sich nicht lesen (${esc(String(e&&e.message||e).slice(0,120))}).`);return true}
 finally{PROG=null}}

/* =================================================================== 3) LV95: lagerichtig über die Georeferenz */
// Datei (relativ zu u.g3.o, Meter) → LV95: E = o + f; Modell lokal = R(−rot)(E − geo.o)
function geoPlace(u){if(!u.g3||!u.g3.lv95||!geoOk())return false;const g=G(),r=-(g.rot||0)*DEG;u.s=1;u.r=r;u.t=RT(sub(u.g3.o,g.o),r);u._sig=null;delete RC[u.id];return true}
function parzMitte(D){// Liegenschaft, die die Mitte der Datei enthält (sonst die nächste), sonst Mitte
 const c=[(D.bb[0]+D.bb[2])/2,(D.bb[1]+D.bb[3])/2];let best=null,bd=1e18;
 for(const e of D.by.parz||[]){if(!D.EC[e]&&D.EN[e]<4)continue;const s=D.ES[e],n=D.EN[e],R=[];for(let k=0;k<n;k++)R.push([D.P[2*(s+k)],D.P[2*(s+k)+1]]);
  if(len(sub(R[0],R[n-1]))>.05&&!D.EC[e])continue;let A=0,cx=0,cy=0;for(let k=0;k<n;k++){const a=R[k],b=R[(k+1)%n],x=a[0]*b[1]-b[0]*a[1];A+=x;cx+=(a[0]+b[0])*x;cy+=(a[1]+b[1])*x}if(Math.abs(A)<1)continue;
  const m=[cx/(3*A),cy/(3*A)],inn=inPoly(c,R),d=inn?-1/Math.abs(A):len(sub(m,c));if(d<bd){bd=d;best={m,R,A:Math.abs(A/2)}}}
 return best||{m:c}}
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
async function lv95Setzen(u,D){
 const lage=()=>{let x='';for(const f of H.ul3Lage||[])try{const t=f(u,D);if(t)x+=' '+t}catch(e){console.warn(e)}return x};// mod:ausschnitt: Projekt auf die Parzelle, Ausschnitt
 if(geoOk()){geoPlace(u);const x=lage();zeigeBox(gesamtBox(true));return`Lagerichtig über LV95 (Projektnullpunkt E ${grp(C.geo.E)} / N ${grp(C.geo.N)}).`+x}
 // Parzelle aus den Projektdaten im Plan gefunden (mod:ausschnitt): ohne Rückfrage dorthin
 const zf=(H.ul3Ziel||[]).map(f=>{try{return f(u,D)}catch(e){return null}}).find(Boolean);
 if(zf){const E=add(u.g3.o,zf.m),o=zf.o?zf.o(E):sub(E,C.ausschnitt?C.ausschnitt.projMitte():[0,0]);
  C.geo.set({E:o[0],N:o[1]});geoPlace(u);for(const x of alle())if(x!==u&&x.g3)geoPlace(x);const x=lage();zeigeBox(gesamtBox(true));
  return`Parzelle ${zf.nr} im Geometerplan gefunden – Projekt daraufgesetzt (Projektnullpunkt E ${grp(o[0])} / N ${grp(o[1])}, Rückgängig mit Ctrl+Z).`+x}
 const pm=parzMitte(D),E=add(u.g3.o,pm.m),e=C.M.walls.length?C.extents(C.M.cur):null,mc=e?[(e[0]+e[2])/2,(e[1]+e[3])/2]:[0,0],o=sub(E,mc);
 const ok=await C.frage({titel:'Projektnullpunkt aus dem Geometerplan',text:`Noch keine Georeferenz. Vorschlag: ${pm.R?'Parzelle in der Mitte des Plans':'Mitte des Plans'} – E ${grp(E[0])} / N ${grp(E[1])}${pm.A?` (${Math.round(pm.A)} m²)`:''}. Das Gebäude kommt in die Mitte dieser Parzelle; Lage, Höhen und Umgebung rechnen damit.`,ok:'Übernehmen',abbr:'Nur anzeigen'});
 if(ok===true){C.geo.set({E:o[0],N:o[1]});geoPlace(u);for(const x of alle())if(x!==u&&x.g3)geoPlace(x);const x=lage();zeigeBox(gesamtBox(true));return`Projektnullpunkt gesetzt: E ${grp(o[0])} / N ${grp(o[1])} (Rückgängig mit Ctrl+Z). Liegt lagerichtig.`+x}
 u.s=1;u.r=0;u.t=sub(mc,pm.m);U().fitTo(u);return'Ohne Georeferenz angezeigt (Parzelle in der Mitte beim Gebäude).'}

/* =================================================================== Zeichnen als Bild (in Stücken) */
const RC={};let JOB=null,JT=null,BLOBOK=null;
const scr3=()=>{const a=C.W2S([0,0]),b=C.W2S([1,0]),c=C.W2S([0,1]);return[b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]]};
function rKey(u){const L=u.dxf.layers;return scr3().map(v=>v.toFixed(3)).join(',')+'|'+(C.svg.clientWidth)+'x'+(C.svg.clientHeight)+'|'+u.s+'|'+u.r+'|'+u.t+'|'+Object.keys(L).map(k=>L[k].on?1:0).join('')+'|'+Object.keys(L).map(k=>L[k].kat).join(',')+'|'+(clipOf(u)||'')}
const drawOk=()=>(C.viewMode==='plan'||C.viewMode==='beide')&&!C.blatt&&!C.printing;
function under(lv){if(!drawOk())return'';let o='';
 for(const u of (U()&&U().UL[lv])||[]){if(!u.g3||!u.vis)continue;const D=DATA[u.id];
  if(!D){const s=C.W2S(U().F2M(u,[(u.dxf.bb[2])/2,(u.dxf.bb[3])/2]));o+=`<text x="${s[0].toFixed(0)}" y="${s[1].toFixed(0)}" font-size="12" fill="#8a94a3" text-anchor="middle" pointer-events="none" data-ul3wait="1">${u.g3.fehlt?'Geometerplan nicht mehr im Speicher – bitte nochmals laden':'Geometerplan wird geladen …'}</text>`;continue}
  const rc=RC[u.id],k=rKey(u);
  if(rc&&rc.url){const a=C.W2S(rc.w0),b=C.W2S(rc.wx),c=C.W2S(rc.wy),m=[(b[0]-a[0])/rc.cw,(b[1]-a[1])/rc.cw,(c[0]-a[0])/rc.ch,(c[1]-a[1])/rc.ch,a[0],a[1]].map(v=>+v.toFixed(5)).join(' ');
   o+=`<image data-ul3="${u.id}" href="${rc.url}" width="${rc.cw}" height="${rc.ch}" preserveAspectRatio="none" transform="matrix(${m})" opacity="${Math.min(1,u.op+.15).toFixed(2)}" pointer-events="none"/>`}
  if(!rc||rc.key!==k)plane(u,k)}
 return o}
function plane(u,k){if(JOB&&JOB.u===u&&JOB.k===k)return;clearTimeout(JT);JT=setTimeout(()=>{if(JOB)JOB.stop=true;JOB={u,k,stop:false};raster(JOB).catch(e=>console.warn(e))},RC[u.id]?110:0)}
async function raster(job){const u=job.u,D=DATA[u.id];if(!D)return;
 const sv=C.svg,W=sv.clientWidth||800,Hh=sv.clientHeight||600,dpr=Math.min(2,window.devicePixelRatio||1),cw=Math.round(W*dpr),ch=Math.round(Hh*dpr);
 const S=scr3().map(v=>v*dpr),c=Math.cos(u.r)*u.s,s=Math.sin(u.r)*u.s;// Datei → Modell → Leinwand
 const A=[S[0]*c+S[2]*s,S[1]*c+S[3]*s,-S[0]*s+S[2]*c,-S[1]*s+S[3]*c],B=[S[0]*u.t[0]+S[2]*u.t[1]+S[4],S[1]*u.t[0]+S[3]*u.t[1]+S[5]];
 const X=(x,y)=>A[0]*x+A[2]*y+B[0],Y=(x,y)=>A[1]*x+A[3]*y+B[1];
 const det=A[0]*A[3]-A[1]*A[2],sc=Math.sqrt(Math.abs(det));// px je Dateimeter
 // sichtbarer Bereich in Dateikoordinaten
 const inv=(px,py)=>{const x=px-B[0],y=py-B[1];return[(A[3]*x-A[2]*y)/det,(-A[1]*x+A[0]*y)/det]};const cs=[inv(0,0),inv(cw,0),inv(0,ch),inv(cw,ch)];
 let vx0=Math.min(...cs.map(q=>q[0])),vx1=Math.max(...cs.map(q=>q[0])),vy0=Math.min(...cs.map(q=>q[1])),vy1=Math.max(...cs.map(q=>q[1]));
 const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const g=cv.getContext('2d');g.lineJoin='round';g.lineCap='round';
 // Ausschnitt (mod:ausschnitt): nur innerhalb zeichnen, der Rest bleibt in den Daten
 const kc=clipOf(u);if(kc){vx0=Math.max(vx0,kc[0]);vy0=Math.max(vy0,kc[1]);vx1=Math.min(vx1,kc[2]);vy1=Math.min(vy1,kc[3]);
  g.beginPath();g.moveTo(X(kc[0],kc[1]),Y(kc[0],kc[1]));g.lineTo(X(kc[2],kc[1]),Y(kc[2],kc[1]));g.lineTo(X(kc[2],kc[3]),Y(kc[2],kc[3]));g.lineTo(X(kc[0],kc[3]),Y(kc[0],kc[3]));g.closePath();g.clip()}
 const L=u.dxf.layers,on=D.names.map(n=>!L[n]||L[n].on!==false),kat=D.names.map(n=>(L[n]&&L[n].kat)||avKat(n));
 const P=D.P,EB=D.EB,ES=D.ES,EN=D.EN,EC=D.EC,minPx=.6/sc;
 let t0=performance.now();const pause=async()=>{if(performance.now()-t0>10){await yieldF();t0=performance.now();return job.stop}return false};
 const wf=Math.max(.5,Math.min(1,sc/2));
 for(const kk of ORDER){const K=KAT[kk],I=D.by[kk];if(!I||!I.length)continue;
  g.strokeStyle=K.st;g.lineWidth=K.w*dpr*wf;g.setLineDash(K.dash&&sc>.5?K.dash.map(v=>v*dpr):[]);
  let path=new Path2D(),fill=K.fill?new Path2D():null,cnt=0;
  const flush=()=>{if(fill){g.fillStyle=K.fill;g.fill(fill,'evenodd');fill=new Path2D()}g.stroke(path);path=new Path2D();cnt=0};
  for(let j=0;j<I.length;j++){const e=I[j];if(!on[D.EL[e]]||kat[D.EL[e]]!==kk)continue;
   const a=EB[4*e],b=EB[4*e+1],cc=EB[4*e+2],d=EB[4*e+3];if(cc<vx0||a>vx1||d<vy0||b>vy1)continue;if(cc-a<minPx&&d-b<minPx)continue;
   let k0=ES[e],n=EN[e],lx=X(P[2*k0],P[2*k0+1]),ly=Y(P[2*k0],P[2*k0+1]);path.moveTo(lx,ly);if(fill&&EC[e])fill.moveTo(lx,ly);
   for(let k=1;k<n;k++){const x=X(P[2*(k0+k)],P[2*(k0+k)+1]),y=Y(P[2*(k0+k)],P[2*(k0+k)+1]);if(k<n-1&&Math.abs(x-lx)+Math.abs(y-ly)<.8)continue;path.lineTo(x,y);if(fill&&EC[e])fill.lineTo(x,y);lx=x;ly=y}
   if(EC[e]){path.closePath();if(fill)fill.closePath()}
   if(++cnt>3000){flush();if(await pause())return}}
  flush();if(await pause())return}
 g.setLineDash([]);
 // Punkte (Grenz-/Fixpunkte) erst ab ca. 1:2000
 if(sc>.8){const Q=D.Q;g.strokeStyle='#111';g.lineWidth=dpr;for(let j=0;j<Q.length;j+=3){const l=Q[j+2];if(!on[l])continue;const x=Q[j],y=Q[j+1];if(x<vx0||x>vx1||y<vy0||y>vy1)continue;const px=X(x,y),py=Y(x,y),r=Math.max(1.5,Math.min(4,.25*sc))*dpr;g.beginPath();g.arc(px,py,r,0,7);g.stroke();if(j%9000===0&&await pause())return}}
 // Texte (Nummern, Namen)
 const rot=Math.atan2(A[1],A[0]);g.fillStyle='#333';g.textBaseline='alphabetic';let nt=0;
 for(const t of D.T){if(!on[t.l])continue;if(t.x<vx0||t.x>vx1||t.y<vy0||t.y>vy1)continue;const fs=t.h*sc;if(fs<5*dpr||fs>400)continue;if(++nt>6000)break;
  g.save();g.translate(X(t.x,t.y),Y(t.x,t.y));g.rotate(rot-t.r);g.font=`${fs.toFixed(1)}px Inter, Arial, sans-serif`;g.fillText(t.s,0,0);g.restore();if(nt%400===0&&await pause())return}
 if(job.stop)return;
 const mw=p=>C.S2W(p[0]/dpr,p[1]/dpr);
 const url=await bild(cv);if(job.stop||!url)return;
 const old=RC[u.id];if(old&&old.url&&old.url.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(old.url),2000);
 RC[u.id]={url,key:job.k,cw,ch,w0:mw([0,0]),wx:mw([cw,0]),wy:mw([0,ch])};if(JOB===job)JOB=null;C.renderPlan()}
// Leinwand → Bildadresse ohne Hänger: toBlob (Kodieren im Hintergrund); zeigt der Browser blob: nicht (Artifact), data:
function bild(cv){return new Promise(res=>{const dataUrl=()=>{try{res(cv.toDataURL('image/png'))}catch(e){res(null)}};
 if(BLOBOK===false||!cv.toBlob)return dataUrl();
 cv.toBlob(b=>{if(!b)return dataUrl();const url=URL.createObjectURL(b);if(BLOBOK)return res(url);const i=new Image();i.onload=()=>{BLOBOK=true;res(url)};i.onerror=()=>{BLOBOK=false;URL.revokeObjectURL(url);dataUrl()};i.src=url},'image/png')})}


/* =================================================================== 1) Wanderkennung im Hintergrund (Worker) */
// BZERK.ausBild (mod/erkennung.js, reine Rechnung) blockierte bei einer A0-Seite 11 s. Hier läuft es in einem Worker aus dem
// Quelltext von erkennung.js; geht das nicht (Artifact ohne Worker), wie bisher im Hauptthread.
let WK=null,WKN=0;const WKP=new Map();
async function worker(){if(WK)return WK;return WK=(async()=>{const src=await (await fetch(new URL('./erkennung.js',import.meta.url))).text();
 const code=src+'\n;onmessage=e=>{const d=e.data;let r,err=null;try{r=BZERK.ausBild(null,d.w,d.h,d.o)}catch(x){err=String(x&&x.message||x)}postMessage({id:d.id,r,err})};';
 const w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
 w.onmessage=e=>{const q=WKP.get(e.data.id);if(!q)return;WKP.delete(e.data.id);e.data.err?q.rej(new Error(e.data.err)):q.res(e.data.r)};
 w.onerror=e=>{for(const q of WKP.values())q.rej(new Error('Worker'));WKP.clear();WK=Promise.reject(new Error('Worker'));WK.catch(()=>{})};return w})()}
async function ausBild(g,w,h,o){try{const W=await worker();const id=++WKN,o2={...o};if(o2.rgba)o2.rgba=o2.rgba.slice();
  return await new Promise((res,rej)=>{WKP.set(id,{res,rej});W.postMessage({id,w,h,o:o2},o2.rgba?[o2.rgba.buffer]:[])})}
 catch(e){return globalThis.BZERK.ausBild(g,w,h,o)}}
/* =================================================================== Fang auf Geometer-Linien */
function nahe(p,tol,nurU){let best=null;// nächste Strecke einer Unterlage (Geometerplan oder DXF), Modellkoordinaten
 for(const u of ((U()&&U().UL[C.M.cur])||[])){if(!u.vis||(nurU&&u!==nurU))continue;
  if(u.g3){const D=DATA[u.id];if(!D)continue;const f=U().M2F(u,p),tf=tol/u.s,L=u.dxf.layers,kc=clipOf(u);if(kc&&(f[0]<kc[0]-tf||f[0]>kc[2]+tf||f[1]<kc[1]-tf||f[1]>kc[3]+tf))continue;
   for(let e=0;e<D.ne;e++){if(D.EB[4*e]>f[0]+tf||D.EB[4*e+2]<f[0]-tf||D.EB[4*e+1]>f[1]+tf||D.EB[4*e+3]<f[1]-tf)continue;const ln=L[D.names[D.EL[e]]];if(ln&&ln.on===false)continue;
    const s=D.ES[e],n=D.EN[e];for(let k=0;k+1<n+(D.EC[e]?1:0);k++){const a=[D.P[2*(s+k)],D.P[2*(s+k)+1]],kb=(k+1)%n,b=[D.P[2*(s+kb)],D.P[2*(s+kb)+1]],r=segD(f,a,b);
     if(r.d<tf&&(!best||r.d*u.s<best.d))best={d:r.d*u.s,u,e,a:U().F2M(u,a),b:U().F2M(u,b),q:U().F2M(u,r.q),kat:D.kat[D.EL[e]]}}}}
  else if(u.kind==='dxf'&&U().segsOf){const S=U().segsOf(u).S;for(const [a,b] of S){const r=segD(p,a,b);if(r.d<tol&&(!best||r.d<best.d))best={d:r.d,u,a,b,q:r.q}}}}
 return best}
function linieVon(h){// ganze Polylinie eines Geometer-Elements (Modellkoordinaten), sonst die Strecke
 if(h.u.g3&&h.e!=null){const D=DATA[h.u.id],s=D.ES[h.e],n=D.EN[h.e],o=[];for(let k=0;k<n;k++)o.push(U().F2M(h.u,[D.P[2*(s+k)],D.P[2*(s+k)+1]]));if(D.EC[h.e])o.push(o[0]);return o}
 return[h.a,h.b]}
H.snapPts.push((p,tol)=>{if(C.tool==='unterlage'||!(C.pv.s>3))return[];const h=nahe(p,tol);if(!h)return[];const o=[h.q];for(const q of [h.a,h.b])if(len(sub(q,p))<tol)o.unshift(q);return o});

/* =================================================================== 2) Zoom-Grenzen, Alles zeigen */
// Ausschnitt eines Geometerplans (Dateikoordinaten relativ zu u.g3.o): [x0,y0,x1,y1] oder null
function clipOf(u){const c=u&&u.g3&&u.g3.clip;return c&&c.length===4&&c.every(isFinite)&&c[2]>c[0]&&c[3]>c[1]?c:null}
function boxOf(u){try{const c=clipOf(u);if(c){const q=[[c[0],c[1]],[c[2],c[1]],[c[2],c[3]],[c[0],c[3]]].map(p=>U().F2M(u,p));return[Math.min(...q.map(p=>p[0])),Math.min(...q.map(p=>p[1])),Math.max(...q.map(p=>p[0])),Math.max(...q.map(p=>p[1]))]}return U().modelBox(u)}catch(e){return null}}
function gesamtBox(nurUL){let b=nurUL?null:C.extents(C.M.cur);const un=q=>{if(!q||!q.every(isFinite))return;b=b?[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])]:q.slice()};
 for(const u of (U()&&U().UL[C.M.cur])||[])if(u.vis&&u.op>0)un(boxOf(u));
 const g=G();if(!nurUL&&g){for(const P of [g.parz,...(g.nb||[]).map(o=>o.poly),...(g.geb||[]).map(o=>o.poly)])if(P&&P.length){let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}un([x0,y0,x1,y1])}}
 return b}
function zeigeBox(b){if(!b)return;const sv=C.svg,W=sv.clientWidth||800,Hh=sv.clientHeight||600;C.pv.cx=(b[0]+b[2])/2;C.pv.cy=(b[1]+b[3])/2;C.pv.s=Math.max(1e-3,Math.min(W*.9/Math.max(1,b[2]-b[0]),Hh*.9/Math.max(1,b[3]-b[1])));C.renderPlan()}
function zMin(){const b=gesamtBox(),sv=C.svg,W=sv.clientWidth||800,Hh=sv.clientHeight||600;if(!b)return 4;return Math.max(1e-3,Math.min(4,.25*Math.min(W/Math.max(1,b[2]-b[0]),Hh/Math.max(1,b[3]-b[1]))))}
window.addEventListener('wheel',e=>{if(!C.svg||!C.svg.contains(e.target)||e.defaultPrevented)return;if(C.viewMode!=='plan'&&C.viewMode!=='beide'&&C.viewMode!=='sit')return;
 const f=window.__wheelF?window.__wheelF(e):Math.exp(-e.deltaY*.0015),ns=C.pv.s*f;if(ns>=4&&C.pv.s>=4)return;// der Kern rechnet wie bisher
 e.preventDefault();e.stopImmediatePropagation();const r=C.svg.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,p=C.S2W(x,y);
 C.pv.s=Math.max(zMin(),Math.min(200000,ns));const q=C.S2W(x,y);C.pv.cx+=p[0]-q[0];C.pv.cy+=p[1]-q[1];C.renderPlan()},{capture:true,passive:false});
function mitUnterlagen(mit){// nach dem «Alles zeigen» des Kerns: sichtbare Unterlagen und Umgebung dazunehmen
 if(!drawOk())return;if(!mit&&C.extents(C.M.cur))return;// mod:fassade4 Gebäude im Geschoss: nur es zeigen (unsichtbare Geometer-Nachbarparzellen/-gebäude zoomten weit heraus)
 const sv=C.svg,W=sv.clientWidth||800,Hh=sv.clientHeight||600,a=C.S2W(0,0),b=C.S2W(W,Hh),c=C.S2W(W,0),d=C.S2W(0,Hh);
 const R=[Math.min(a[0],b[0],c[0],d[0]),Math.min(a[1],b[1],c[1],d[1]),Math.max(a[0],b[0],c[0],d[0]),Math.max(a[1],b[1],c[1],d[1])];
 const B=gesamtBox(!mit);/* mod:fassade4 leeres Geschoss: nur sichtbare Unterlagen, Umgebung ist im Grundriss nicht gezeichnet */if(!B)return;if(B[0]>=R[0]&&B[1]>=R[1]&&B[2]<=R[2]&&B[3]<=R[3])return;
 zeigeBox([Math.min(B[0],R[0]+(R[2]-R[0])*.05),Math.min(B[1],R[1]+(R[3]-R[1])*.05),Math.max(B[2],R[2]-(R[2]-R[0])*.05),Math.max(B[3],R[3]-(R[3]-R[1])*.05)])}
function wrapAlles(){const o=C.allesZeigen;if(!o||o._ul3)return;const w=function(){const r=o.apply(this,arguments);try{mitUnterlagen()}catch(e){console.warn(e)}return r};w._ul3=1;C.allesZeigen=w;if(C.zoomhoehe)C.zoomhoehe.allesZeigen=w}
wrapAlles();H.start.push(wrapAlles);
H.ctxLeer=H.ctxLeer||[];H.ctxLeer.push(p=>C.viewMode==='plan'?[{t:'Alles zeigen (mit Unterlagen)',f:()=>{C.allesZeigen&&C.allesZeigen();try{mitUnterlagen(true)}catch(e){console.warn(e)}}/* mod:fassade4 Pos1 zeigt nur das Gebäude */}]:[]);

/* =================================================================== 4) Einpassen mit 2 Punkten, Koordinaten, Massstab */
let MODE=null;// {k:'fit'|'linie'|'baul'|'koord', u, pts:[], ...}
const ulAt=p=>{const L=((U()&&U().UL[C.M.cur])||[]).filter(u=>u.vis);for(let i=L.length-1;i>=0;i--){const b=boxOf(L[i]);if(b&&p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3])return L[i]}return null};
const MT={fit:['Punkt in der Unterlage anklicken (1/2)','Wohin? Punkt im Modell/Geometerplan anklicken (1/2)','Zweiten Punkt in der Unterlage anklicken (2/2)','Wohin? Zweiten Punkt im Modell anklicken (2/2)'],
 linie:['Linie im Geometerplan/in der Unterlage anklicken','Jetzt eine Wand (Modellkante) anklicken – oder «waagrecht»/«senkrecht»'],koord:['Punkt in der Unterlage anklicken, dessen Koordinaten du kennst'],baul:['Punkte der Baulinie anklicken, Doppelklick oder Enter beendet']};
function modus(k,u,x){MODE=k?{k,u,pts:[],...(x||{})}:null;if(k&&C.viewMode!=='plan')C.setView('plan');hint();C.renderPlan();if(k)C.say(MT[k][0]+' (Esc bricht ab).')}
function hint(){let d=$('#ul3hint');if(!MODE){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='ul3hint';($('#plan')||document.body).appendChild(d)}
 const st=MT[MODE.k][Math.min(MODE.pts.length,MT[MODE.k].length-1)];
 d.innerHTML=`<b>${{fit:'Einpassen mit 2 Punkten',linie:'An Linie ausrichten',koord:'Auf Koordinaten setzen',baul:'Baulinie zeichnen'}[MODE.k]}</b> <span>${esc(st)}</span>`+
  (MODE.k==='linie'&&MODE.pts.length===1?' <button type="button" data-ul3="wa">waagrecht</button><button type="button" data-ul3="se">senkrecht</button>':'')+
  (MODE.k==='baul'&&MODE.pts.length>1?' <button type="button" data-ul3="bfertig">Fertig</button>':'')+' <button type="button" data-ul3="esc">Abbrechen</button>'}
function punkt(p,opt){const s=C.snapPoint?C.snapPoint(p,{ends:true}):null;if(s&&s.p)return s.p;const h=nahe(p,10/C.pv.s);if(h){for(const q of [h.a,h.b])if(len(sub(q,p))<10/C.pv.s)return q;if(opt)return h.q}return p}
function fitAnwenden(u,a1,b1,a2,b2){const X=U(),f1=X.M2F(u,a1),fb=X.M2F(u,a2),df=sub(fb,f1),db=sub(b2,b1);if(len(df)<1e-9||len(db)<1e-6)return'Die zwei Punkte liegen aufeinander.';
 const r=Math.atan2(db[1],db[0])-Math.atan2(df[1],df[0]);
 if(u.g3&&u.g3.lv95){// Geometerplan: Massstab bleibt 1:1 – die Georeferenz passt sich an
  const t=sub(b1,RT(f1,r));const g=G(),rot=-r/DEG,o=sub(u.g3.o,RT(t,-r));C.geo.set({E:o[0],N:o[1],rot});for(const x of alle())if(x.g3)geoPlace(x);
  return`Geometerplan eingepasst: Projektnullpunkt E ${grp(o[0])} / N ${grp(o[1])}, Drehung ${f2(rot)}° (Rückgängig mit Ctrl+Z).`}
 const s=len(db)/len(df);u.s=s;u.r=r;u.t=sub(b1,mul(RT(f1,r),s));u.cal=true;u.calSrc='hand';if(u.kind==='img'&&u.pk)u.msst=Math.round(s*u.pk/(.0254/72));u._sig=null;delete RC[u.id];X.save();
 return`Unterlage eingepasst (Massstab ${u.kind==='img'&&u.msst?'1:'+u.msst:'×'+s.toFixed(3)}, gedreht ${f2(r/DEG)}°).`}
async function koordSetzen(u,p){if(!geoOk())return C.say('Zuerst die Georeferenz setzen (Adresse oder Geometerplan).');
 const v=await C.frage({titel:'Auf Koordinaten setzen',text:'LV95-Koordinaten dieses Punkts (E / N), z. B. 2\'660\'500.00 / 1\'245\'300.00',wert:'',ok:'Setzen'});if(!v)return;
 const n=String(v).replace(/[’' ]/g,'').match(/(\d{7}(?:[.,]\d+)?)\D+(\d{7}(?:[.,]\d+)?)/);if(!n)return C.say('Bitte zwei Koordinaten angeben, z. B. 2660500 / 1245300.');
 let E=[+n[1].replace(',','.'),+n[2].replace(',','.')];if(E[0]<E[1])E=[E[1],E[0]];const z=C.geo.toLoc(E),d=sub(z,p);u.t=add(u.t,d);u._sig=null;delete RC[u.id];U().save();C.renderPlan();C.say(`Unterlage verschoben: Punkt liegt jetzt auf E ${grp(E[0])} / N ${grp(E[1])}.`)}
function massstab(u,m){if(U().msst)U().msst(u,m);delete RC[u.id]}

/* =================================================================== 5) An Linie ausrichten (Projektnorden) */
function wandNahe(p){let best=null,bd=14/C.pv.s;for(const w of C.M.walls){if(w.lv!==C.M.cur||w.arc)continue;const r=segD(p,w.a,w.b);if(r.d<bd+(w.t||.3)/2){bd=r.d;best=w}}return best}
function ausrichten(lin,ziel){// lin, ziel: Winkel in rad; dreht Unterlagen, Umgebung, Baulinien um den Modellnullpunkt
 let d=ziel-lin;d=((d%Math.PI)+Math.PI*1.5)%Math.PI-Math.PI/2;if(Math.abs(d)<1e-7)return'Liegt schon parallel.';
 const g=G(),rot1=(g.rot||0)-d/DEG;
 for(const u of alle()){if(u.g3&&u.g3.lv95&&geoOk())continue;u.t=RT(u.t,d);u.r+=d;u._sig=null;delete RC[u.id]}
 for(const b of C.M.baul||[])b.p=b.p.map(q=>RT(q,d));
 C.geo.set({rot:Math.round(rot1*1e6)/1e6});for(const u of alle())if(u.g3)geoPlace(u);U().save();C.M.ul3a=1;C.renderPlan();startZeigen();
 return`Ausgerichtet: Hintergrund um ${f2(d/DEG)}° gedreht, das Modell bleibt rechtwinklig. Drehung Modell gegen Nord ${f2(rot1)}° (Nordpfeil, Situation, Sonne, LV95-Export rechnen damit).`}

/* =================================================================== 7) Baulinien / Abstandslinien */
function baulNeu(p,name){(async()=>{const v=await C.frage({titel:'Baulinie / Abstandslinie',text:'Welchen Abstand muss das Gebäude zu dieser Linie einhalten? (0 = Baulinie, z. B. 3.70 für den Uferschutz)',wert:'3.70',ok:'Übernehmen'});if(v==null)return;
 const d=Math.max(0,parseFloat(String(v).replace(',','.'))||0);const L=C.M.baul||(C.M.baul=[]);const id='BL'+Date.now().toString(36);
 L.push({id,p:p.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)]),d,n:name||(d>0?'Abstandslinie':'Baulinie')});C.commit();C.renderPlan();const r=baulPruef().find(x=>x.b.id===id);
 C.say(`${d>0?'Abstandslinie':'Baulinie'} übernommen (${f2(d)} m).`+(r?(r.ok?` Gebäude hält ${f2(r.dist)} m ein.`:` Gebäude zu nah: ${f2(r.dist)} m statt ${f2(d)} m.`):''))})()}
function fuss(){const Z=C.zoomhoehe&&C.zoomhoehe.fuesse;try{return Z?Z().map(f=>f.P||f):[]}catch(e){return[]}}
function baulPruef(){const out=[];const F=fuss();if(!F.length)return out;
 for(const b of C.M.baul||[]){let best={d:1e18,p:null,q:null},kreuz=false;
  for(const P of F)for(let i=0;i<P.length;i++){const a=P[i],a2=P[(i+1)%P.length];
   for(let k=0;k+1<b.p.length;k++){const r=segD(a,b.p[k],b.p[k+1]);if(r.d<best.d)best={d:r.d,p:a,q:r.q};const r2=segD(b.p[k],a,a2);if(r2.d<best.d)best={d:r2.d,p:r2.q,q:b.p[k]};
    const A=a,B=a2,C2=b.p[k],D=b.p[k+1],d1=cr(sub(B,A),sub(C2,A)),d2=cr(sub(B,A),sub(D,A)),d3=cr(sub(D,C2),sub(A,C2)),d4=cr(sub(D,C2),sub(B,C2));if(d1*d2<0&&d3*d4<0)kreuz=true}}
  const dist=kreuz?0:best.d;out.push({b,dist,p:best.p,q:best.q,kreuz,ok:!kreuz&&dist>=b.d-.005})}
 return out}
function offset(P,d){const o=[];for(let k=0;k+1<P.length;k++){const v=sub(P[k+1],P[k]),L=len(v);if(L<1e-9)continue;const n=[-v[1]/L*d,v[0]/L*d];o.push([add(P[k],n),add(P[k+1],n)])}return o}
function baulSvg(){if(!(C.viewMode==='plan'||C.viewMode==='beide')||!(C.M.baul||[]).length)return'';let o='';const R=baulPruef(),S=q=>C.W2S(q).map(v=>v.toFixed(1)).join(',');
 const F=fuss(),cen=F.length?(()=>{let x=0,y=0,n=0;for(const P of F)for(const q of P){x+=q[0];y+=q[1];n++}return[x/n,y/n]})():null;
 for(const b of C.M.baul){o+=`<polyline data-baul="${b.id}" points="${b.p.map(S).join(' ')}" fill="none" stroke="#c92a2a" stroke-width="1.8" stroke-dasharray="14 4 2 4"/>`;
  o+=`<polyline data-baulhit="${b.id}" points="${b.p.map(S).join(' ')}" fill="none" stroke="transparent" stroke-width="10"/>`;
  if(b.d>0){let sg=1;if(cen&&b.p.length>1){const v=sub(b.p[1],b.p[0]);sg=cr(v,sub(cen,b.p[0]))>=0?1:-1}
   for(const [a,c] of offset(b.p,b.d*sg)){const A=C.W2S(a),B=C.W2S(c);o+=`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#c92a2a" stroke-width=".9" stroke-dasharray="6 4" pointer-events="none"/>`}}
  const m=C.W2S(b.p[Math.floor((b.p.length-1)/2)]),m2=C.W2S(b.p[Math.floor((b.p.length-1)/2)+1]||b.p[0]),an=Math.atan2(m2[1]-m[1],m2[0]-m[0])/DEG,an2=an>90?an-180:an<-90?an+180:an,mm=[(m[0]+m2[0])/2,(m[1]+m2[1])/2];
  o+=`<text x="${mm[0].toFixed(1)}" y="${(mm[1]-5).toFixed(1)}" font-size="11" fill="#c92a2a" text-anchor="middle" transform="rotate(${an2.toFixed(1)} ${mm[0].toFixed(1)} ${mm[1].toFixed(1)})" pointer-events="none">${esc(b.n)}${b.d>0?' · '+f2(b.d)+' m':''}</text>`}
 for(const r of R){if(!r.p||!r.q)continue;const A=C.W2S(r.p),B=C.W2S(r.q),col=r.ok?'#2f9e44':'#e03131',m=[(A[0]+B[0])/2,(A[1]+B[1])/2];
  o+=`<g data-baulmass="${r.ok?'ok':'zu'}" pointer-events="none"><line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${col}" stroke-width="1.2"/><circle cx="${A[0].toFixed(1)}" cy="${A[1].toFixed(1)}" r="2.5" fill="${col}"/><circle cx="${B[0].toFixed(1)}" cy="${B[1].toFixed(1)}" r="2.5" fill="${col}"/>`+
   `<text x="${(m[0]+6).toFixed(1)}" y="${(m[1]-4).toFixed(1)}" font-size="11" font-weight="600" fill="${col}" paint-order="stroke" stroke="#fff" stroke-width="3">${r.kreuz?'über der Linie':f2(r.dist)+' m'}${r.ok?'':' < '+f2(r.b.d)+' m'}</text></g>`}
 return o}
H.checks.push(()=>baulPruef().filter(r=>!r.ok).map(r=>{const w=C.M.walls.find(w=>w.lv===C.M.cur&&r.p&&segD(r.p,w.a,w.b).d<.6);
 return['f',r.kreuz?`Das Gebäude ragt über die ${r.b.n}. Gebäude verschieben oder kleiner machen.`:`Das Gebäude steht ${f2(r.dist)} m von der ${r.b.n} – verlangt sind ${f2(r.b.d)} m. Es fehlen ${f2(r.b.d-r.dist)} m.`,w?w.id:null]}));
function baulAt(p){const tol=8/C.pv.s;for(const b of C.M.baul||[])for(let k=0;k+1<b.p.length;k++)if(segD(p,b.p[k],b.p[k+1]).d<tol)return b;return null}

/* =================================================================== Rechtsklick */
function ulItems(u,p){const it=[];
 it.push({t:'An Linie ausrichten …',f:()=>{modus('linie',u);const h=nahe(p,10/C.pv.s,u);if(h){MODE.pts.push(h);MODE.ang=Math.atan2(h.b[1]-h.a[1],h.b[0]-h.a[0]);hint();C.renderPlan();C.say(MT.linie[1])}}});
 const h=nahe(p,10/C.pv.s,u);
 if(h)it.push({t:'Linie als Baulinie/Abstandslinie übernehmen …',f:()=>baulNeu(linieVon(h))});else it.push({t:'Baulinie zeichnen …',f:()=>modus('baul',u)});
 it.push({t:'Einpassen mit 2 Punkten',f:()=>modus('fit',u)});
 if(geoOk())it.push({t:'Auf Koordinaten setzen …',f:()=>koordSetzen(u,p)});
 if(u.kind==='img'&&u.pk)it.push({t:'Massstab 1:500 / 1:1000 …',key:'›',sub:()=>[500,1000,2000].map(m=>({t:'1:'+m+(u.msst===m?' ✓':''),f:()=>massstab(u,m)}))});
 return it}
H.ctx=H.ctx||[];
H.ctxLeer.push(p=>{if(C.viewMode!=='plan'||!p)return[];const b=baulAt(p);if(b)return baulItems(b);const u=ulAt(p);return u?ulItems(u,p):[]});
H.ctx.push((el,id,p)=>{if(C.viewMode!=='plan'||!p)return[];const b=baulAt(p);if(b)return[{t:b.n,key:'›',sub:()=>baulItems(b)}];return[]});
function baulItems(b){return[{t:`${b.n}: Abstand ändern …`,f:async()=>{const v=await C.frage({titel:b.n,text:'Abstand in m',wert:f2(b.d),ok:'Ändern'});if(v==null)return;b.d=Math.max(0,parseFloat(String(v).replace(',','.'))||0);C.commit();C.renderPlan()}},
 {t:`${b.n} löschen`,f:()=>{C.M.baul=C.M.baul.filter(x=>x!==b);C.commit();C.renderPlan();C.say(b.n+' gelöscht.')}}]}

/* =================================================================== Klicks der Modi */
H.down.unshift((e,p)=>{if(!MODE||e.button!==0||C.viewMode!=='plan')return false;const m=MODE;
 if(m.k==='fit'){const q=punkt(p,true);m.pts.push(q);if(m.pts.length===4){const [a1,b1,a2,b2]=m.pts;modus(null);C.say(fitAnwenden(m.u,a1,b1,a2,b2));C.renderPlan()}else{hint();C.renderPlan();C.say(MT.fit[m.pts.length])}return true}
 if(m.k==='koord'){modus(null);koordSetzen(m.u,punkt(p,true));return true}
 if(m.k==='baul'){m.pts.push(punkt(p,true));hint();C.renderPlan();return true}
 if(m.k==='linie'){if(!m.pts.length){const h=nahe(p,12/C.pv.s)||geLinie(p);if(!h){C.say('Hier ist keine Linie der Unterlage – näher an eine Linie klicken.');return true}m.pts.push(h);m.ang=Math.atan2(h.b[1]-h.a[1],h.b[0]-h.a[0]);hint();C.renderPlan();C.say(MT.linie[1]);return true}
  const w=wandNahe(p);if(!w){C.say('Hier ist keine Wand – eine Wand anklicken oder «waagrecht»/«senkrecht» wählen.');return true}
  const a=m.ang;modus(null);C.say(ausrichten(a,Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])));return true}
 return false});
H.dbl.unshift((e,p)=>{if(MODE&&MODE.k==='baul'){baulFertig();return true}return false});
function baulFertig(){const m=MODE;if(!m)return;const P=m.pts.filter((q,i)=>!i||len(sub(q,m.pts[i-1]))>.01);modus(null);if(P.length<2)return C.say('Mindestens zwei Punkte anklicken.');baulNeu(P)}
H.keys.unshift((e,k)=>{if(!MODE)return false;if(k==='escape'){modus(null);C.say('Abgebrochen.');return true}if(k==='enter'&&MODE.k==='baul'){baulFertig();return true}return false});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ul3]');if(!b)return;const k=b.dataset.ul3;
 if(k==='esc'){modus(null);return}if(k==='bfertig'){baulFertig();return}
 if((k==='wa'||k==='se')&&MODE&&MODE.k==='linie'&&MODE.ang!=null){const a=MODE.ang;modus(null);C.say(ausrichten(a,k==='wa'?0:Math.PI/2))}});
function geLinie(p){// Linie der Umgebung (amtliche Vermessung aus der Adresse): Parzelle, Gebäude
 const g=G();if(!g)return null;let best=null,bd=12/C.pv.s;for(const P of [g.parz,...(g.geb||[]).map(o=>o.poly),...(g.nb||[]).map(o=>o.poly)]){if(!P||P.length<2)continue;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],r=segD(p,a,b);if(r.d<bd){bd=r.d;best={a:[a[0],a[1]],b:[b[0],b[1]],q:r.q,d:r.d}}}}return best}
function modeSvg(){if(!MODE)return'';let o='';const m=MODE;
 if(m.k==='linie'&&m.pts[0]){const h=m.pts[0],A=C.W2S(h.a),B=C.W2S(h.b);o+=`<line data-ul3lin="1" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#d6336c" stroke-width="4" stroke-opacity=".7" pointer-events="none"/>`}
 if(m.k==='fit')m.pts.forEach((q,i)=>{const s=C.W2S(q);o+=`<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="6" fill="${i%2?'#d6336c':'#fff'}" stroke="#d6336c" stroke-width="2" pointer-events="none"/><text x="${(s[0]+8).toFixed(1)}" y="${(s[1]-8).toFixed(1)}" font-size="11" fill="#d6336c" pointer-events="none">${i%2?'Ziel ':'Unterlage '}${(i>>1)+1}</text>`;if(i%2){const a=C.W2S(m.pts[i-1]);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${s[0]}" y2="${s[1]}" stroke="#d6336c" stroke-dasharray="5 4" pointer-events="none"/>`}});
 if(m.k==='baul'&&m.pts.length)o+=`<polyline points="${m.pts.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#c92a2a" stroke-width="1.8" stroke-dasharray="14 4 2 4" pointer-events="none"/>`;
 return o}

/* =================================================================== 6) Start-Hinweis */
let STARTWEG=false,STARTZWANG=false;
const basis=()=>alle().some(u=>u.g3&&u.vis)||!!(G()&&G().parz&&G().parz.length);
function startNoetig(){if(STARTZWANG)return true;if(STARTWEG||!C.M||C.viewMode!=='plan')return false;if(C.M.walls.length||(C.M.rooms||[]).length)return false;if(C.tool!=='sel'&&C.tool!=='unterlage')return false;if(alle().some(u=>!u.g3))return false;/* andere Unterlage (alter Plan) gewählt: nicht im Weg */return!(basis()&&C.M.ul3a)}
function startZeigen(){let d=$('#ul3start');if(!startNoetig()){if(d)d.remove();return}
 const p=C.pkGet?C.pkGet():{},adr=[p.adresse,p.gemeinde].filter(Boolean).join(' '),b=basis(),geo=geoOk();
 const h=`<div class="hd"><b>Basis für das Projekt</b><button type="button" data-ul3s="zu" title="Später (bleibt unter Gelände › Start)">×</button></div>
<ol>${C.parzelle&&C.parzelle.startLi?C.parzelle.startLi(geo,adr)/* mod:parzelle Parzelle statt Adresse */:`<li class="${geo?'ok':''}"><span>Lage / Adresse → amtliche Vermessung</span><div class="r"><input id="ul3adr" type="text" placeholder="Musterstrasse 5, 1234 Musterhausen" value="${esc(adr)}"><button type="button" data-ul3s="adr">Laden</button></div></li>`}
<li class="${alle().some(u=>u.g3)?'ok':''}"><button type="button" class="go" data-ul3s="geo">Geometerplan (DWG/DXF) laden</button></li>
<li class="${C.M.ul3a?'ok':''}"><button type="button" data-ul3s="aus" ${b?'':'disabled'}>An Linie ausrichten</button> <small>Linie im Plan, dann Wand oder waagrecht</small></li></ol><small>Danach zeichnen.</small>`;
 if(!d){d=document.createElement('div');d.id='ul3start';($('#plan')||document.body).appendChild(d);d.addEventListener('pointerdown',e=>e.stopPropagation())}
 if(d._h!==h){d.innerHTML=h;d._h=h}}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-ul3s]');if(!b)return;const k=b.dataset.ul3s;
 if(k==='zu'){STARTWEG=true;STARTZWANG=false;startZeigen();return}
 if(k==='geo'){waehlen();return}
 if(k==='aus'){STARTZWANG=false;const u=alle().find(x=>x.g3&&x.vis)||((U().UL[C.M.cur])||[])[0];modus('linie',u||null);return}
 if(k==='adr'){const v=($('#ul3adr')||{}).value||'';if(!v.trim())return C.say('Adresse eintragen, z. B. Musterstrasse 5, 1234 Musterhausen.');
  if(C.projektDaten)C.projektDaten({adresse:v.trim()});if(C.geo&&C.geo.suchen){await C.geo.suchen();if(geoOk()&&C.umgebung)C.umgebung.laden()}startZeigen()}});
let FI=null;
function waehlen(){if(!FI){FI=document.createElement('input');FI.type='file';FI.id='ul3_file';FI.accept='.dwg,.dxf';FI.style.display='none';document.body.appendChild(FI);
 FI.onchange=()=>{const f=FI.files[0];FI.value='';if(f)U().laden?U().laden(f):null}}if(C.tool!=='unterlage')C.setTool('unterlage');FI.click()}

/* =================================================================== Feld links (Unterlage › Geometerplan) */
function panel(u){const D=DATA[u.id],L=u.dxf.layers,by={};for(const [n,l] of Object.entries(L)){(by[l.kat]=by[l.kat]||[]).push(n)}
 const rows=ORDER.filter(k=>by[k]).map(k=>{const ns=by[k],on=ns.some(n=>L[n].on!==false);return`<label class="g3k" title="${esc(ns.join(', '))}"><input type="checkbox" data-ul3k="${k}" ${on?'checked':''}><i style="background:${KAT[k].fill||KAT[k].st}"></i>${KAT[k].n} <small>${ns.length} Layer</small></label>`}).join('');
 return`<div class="g3"><div><b>Geometerplan</b> <small>${u.g3.lv95?'LV95':'lokal'} · ${(u.g3.ne||0).toLocaleString('de-CH')} Linien · ${esc(u.g3.fsrc||'')}</small></div>${D?'':'<small class="warn">wird geladen …</small>'}
<div class="g3l">${rows}</div><div class="r"><button data-ul3p="aus" title="Linie im Plan anklicken, dann eine Wand oder waagrecht/senkrecht">An Linie ausrichten</button><button data-ul3p="fit">Einpassen 2 Punkte</button></div>
<details><summary>Layer einzeln</summary><div class="ly">${Object.entries(L).sort().map(([n,l])=>`<label><input type="checkbox" data-lay="${esc(n)}" ${l.on!==false?'checked':''}> ${esc(n)} <small>${KAT[l.kat].n}</small></label>`).join('')}</div></details></div>`}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#ulp'))return;const u=U()&&U().cur();if(!u||!u.g3)return;
 if(t.dataset.ul3k){for(const l of Object.values(u.dxf.layers))if(l.kat===t.dataset.ul3k)l.on=t.checked;U().save();C.renderPlan()}
 else if(t.dataset.lay!==undefined)setTimeout(()=>C.renderPlan(),0)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ulp [data-ul3p]');if(!b)return;const u=U().cur();if(!u)return;modus(b.dataset.ul3p==='aus'?'linie':'fit',u)});

/* =================================================================== Anmelden */
const CSS=`#ul3prog{position:absolute;left:calc(50% - 230px);top:14px;width:460px;box-sizing:border-box;z-index:30;background:#fff;border:1px solid #cfd6de;border-radius:10px;box-shadow:0 4px 18px #0002;padding:8px 12px;font-size:12px;display:flex;gap:10px;align-items:center}
#ul3prog .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ul3prog .b{width:120px;height:6px;background:#eef1f4;border-radius:3px;overflow:hidden}#ul3prog i{display:block;height:100%;background:#1f6feb;width:0}#ul3prog button,#ul3hint button,#ul3start button{font:inherit;padding:3px 9px;border:1px solid #cfd6de;border-radius:6px;background:#fff;cursor:pointer}
#ul3hint{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:25;background:#fff8fb;border:1px solid #d6336c;border-radius:10px;padding:7px 10px;font-size:12px;display:flex;gap:8px;align-items:center;box-shadow:0 4px 14px #0001}
#ul3start{position:absolute;right:14px;bottom:14px;z-index:6;width:330px;background:#fff;border:1px solid #9db7d8;border-radius:12px;box-shadow:0 6px 22px #0002;padding:10px 12px;font-size:12px}
#ul3start .hd{display:flex;justify-content:space-between;align-items:center;font-size:13px}#ul3start .hd button{border:none;font-size:16px;line-height:1;padding:0 4px}
#ul3start ol{margin:8px 0 4px;padding-left:20px}#ul3start li{margin:0 0 7px}#ul3start li.ok::marker{color:#2f9e44}#ul3start li.ok>span,#ul3start li.ok>button{opacity:.6}#ul3start .r{display:flex;gap:4px;margin-top:3px}#ul3start input{flex:1;min-width:0;font:inherit;padding:3px 6px;border:1px solid #cfd6de;border-radius:6px}
#ul3start button.go{background:#1f6feb;color:#fff;border-color:#1f6feb}#ul3start button:disabled{opacity:.45;cursor:default}
#ulp .g3l{border:1px solid #eee;border-radius:6px;padding:3px 4px;margin:4px 0}#ulp .g3k{display:flex;align-items:center;gap:5px;padding:1px 0}#ulp .g3k i{width:12px;height:4px;display:inline-block;border-radius:1px}`;
document.head.insertAdjacentHTML('beforeend',`<style>${CSS}</style>`);
H.planUnder.push(under);
let SZQ=false;H.planDraw.push(()=>{if(!SZQ){SZQ=true;queueMicrotask(()=>{SZQ=false;startZeigen()})}return baulSvg()+modeSvg()});
H.refresh.push(()=>{startZeigen();if(MODE)hint();geoNach()});
// Georeferenz geändert (Adresse, Nullpunkt, Drehung): Geometerpläne in LV95 wandern mit (Christian 21.12.2026: «Ortsangabe und Geometerplan decken sich nicht»)
let GEOSIG=null;function geoNach(){if(!geoOk())return;const g=G();if(!g||!g.o)return;const sg=g.o[0].toFixed(3)+'|'+g.o[1].toFixed(3)+'|'+(g.rot||0);if(sg===GEOSIG)return;const erst=GEOSIG===null;GEOSIG=sg;
 let n=0;for(const x of alle())if(x.g3&&x.g3.lv95){const t0=x.t&&x.t.slice(),r0=x.r;geoPlace(x);if(!t0||Math.abs(t0[0]-x.t[0])>1e-4||Math.abs(t0[1]-x.t[1])>1e-4||Math.abs(r0-x.r)>1e-9)n++}
 if(n&&!erst){C.say('Geometerplan an die neue Georeferenz angepasst.');C.renderPlan&&C.renderPlan()}else if(n&&C.renderPlan)C.renderPlan()}
H.start.push(()=>{U().nachladen=nachladen;/* mod:bzspeicher */setTimeout(()=>{(window.requestIdleCallback||(f=>setTimeout(f,200)))(()=>nachladen())},150);setTimeout(startZeigen,0)});
H.commands.push(s=>{
 if(/^(an linie ausrichten|ausrichten an linie|projekt ausrichten|norden ausrichten)$/.test(s)){const u=alle().find(x=>x.g3&&x.vis)||null;modus('linie',u);return MT.linie[0]+'.'}
 if(/^(geometerplan|geometer( plan)?|av plan|grundbuchplan)( laden)?$/.test(s)){setTimeout(waehlen,0);return'Geometerplan (DWG/DXF) wählen – er kommt über LV95 an den richtigen Ort.'}
 if(/^(start|basis|projektstart)( zeigen)?$/.test(s)){STARTZWANG=true;STARTWEG=false;startZeigen();return'Start-Hinweis: Lage, Geometerplan, an Linie ausrichten.'}
 if(/^baulinie( zeichnen)?$/.test(s)){modus('baul',null);return MT.baul[0]+'.'}
 return null});
if(C.RB){C.RB.extra.push(()=>({tab:'Gelände',group:'Basis',icon:'laden',label:'Geometerplan laden',title:'Geometerplan (DWG/DXF, LV95) als Basis laden – liegt von selbst am richtigen Ort',run:waehlen}));
 C.RB.extra.push(()=>({tab:'Gelände',group:'Basis',icon:'<path d="M4 18L20 6"/><path d="M4 18h9"/>',label:'An Linie ausrichten',title:'Linie im Geometerplan anklicken, dann eine Wand: Hintergrund und Norden drehen, Modell bleibt rechtwinklig',run:()=>{modus('linie',alle().find(x=>x.g3&&x.vis)||null)}}));
 C.RB.extra.push(()=>({tab:'Gelände',group:'Basis',icon:'<path d="M5 5h14v14H5z"/><path d="M9 12h6M12 9v6"/>',label:'Start',title:'Start-Hinweis zeigen: Lage, Geometerplan, ausrichten',run:()=>{STARTZWANG=true;STARTWEG=false;startZeigen()}}))}
C.ul3={clipOf,boxOf,zeigeBox,alle,ausBild,nimmt,istLV95,laden,lesen,avKat,panel,DATA,RC,nahe,ausrichten,fitAnwenden,baulPruef,gesamtBox,mitUnterlagen,zMin,geoPlace,startZeigen,get MODE(){return MODE},modus,waehlen};
