// Unterlage je Geschoss (DXF, PDF, Bild) und «Wände erkennen» (Christian 13.12.2026: «alte Pläne einlesen und dann
// abzeichnen, was ich unendlich hasse … du liest die Wände jetzt aus und wir bearbeiten es nachher»).
// Die Unterlage gehört nicht zum Modell (kein Rückgängig, eigener Speicher), erkannte Wände werden echte Bauteile.
const C=window.CAD;
const KEY='bzcad-unterlage-v1';
const PDFJS='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
let UL={};            // Geschoss-ID -> [Unterlage]
let act=null;         // aktive Unterlage (id)
let mode=null,pts=[]; // 'mass' | 'move' | 'rot'
let det=null;         // Vorschau der Erkennung
let drag=null,mpos=null;
const OPT={rooms:true,aw:null,iw:null};
const pdfDoc={};      // id -> pdf.js-Dokument (nur bis zum Neuladen)

/* ---------- kleine Geometrie ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const r2=x=>Math.round(x*100)/100;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- Speicher ---------- */
const list=(lv=C.M.cur)=>UL[lv]||(UL[lv]=[]);
const cur=()=>{for(const k in UL){const u=UL[k].find(x=>x.id===act);if(u)return u}return null};
// mod:importe – Bilder (PDF-Seiten, Scans) in IndexedDB statt localStorage (dort nur ~5 MB), Rest wie bisher
let IDBOK=null,idbP=null;
function idb(){return idbP||(idbP=new Promise((res,rej)=>{try{const r=indexedDB.open('bzcad-unterlage',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}))}
async function idbDo(mode,f){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('img',mode),q=f(t.objectStore('img'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
const imgKey=u=>u.img.src.length+'|'+(u.page||0);
function save(){const out={},put=[];
 for(const k in UL)out[k]=UL[k].map(u=>{const o={};for(const q in u)if(!q.startsWith('_'))o[q]=u[q];
  if(u.kind==='img'&&u.img&&u.img.src&&IDBOK!==false){o.img={...u.img,src:'idb:'+u.id};if(u._idb!==imgKey(u))put.push(u)}return o});
 try{localStorage.setItem(ukey(),JSON.stringify(out))}catch(e){C.say('Die Unterlage ist zu gross zum Speichern im Browser – sie bleibt bis zum Neuladen sichtbar.')}
 if(put.length)Promise.all(put.map(u=>{const key=imgKey(u);return idbDo('readwrite',st=>st.put(u.img.src,u.id)).then(()=>{u._idb=key;IDBOK=true})}))
  .catch(()=>{IDBOK=false;save()})}
// Unterlagen je Projekt (Christian 21.12.2026: «neues Blatt, leeres Blatt, neues Projekt, die Situation bleibt immer»).
// Schlüssel = M.ulKey (aus blank()); fehlt er (Rückgängig auf alten Stand, ältere Projekte), bleibt das laufende Projekt.
let ULK=null;
function ukey(){const M=C.M;if(M&&!M.ulKey)M.ulKey=ULK||('p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));return KEY+':'+M.ulKey}
function projWechsel(){const M=C.M;if(!M)return false;if(!M.ulKey&&ULK)M.ulKey=ULK;if(M.ulKey===ULK)return false;ULK=null;load();return true}
function load(){const k=ukey();ULK=C.M.ulKey;UL={};try{let s=localStorage.getItem(k);if(s==null&&localStorage.getItem(KEY)!=null){s=localStorage.getItem(KEY);localStorage.setItem(k,s);localStorage.removeItem(KEY)}/* alte Unterlagen gehören zum ersten Projekt */if(s)UL=JSON.parse(s)||{}}catch(e){UL={}}
 for(const k in UL)for(const u of UL[k]){if(u.kind==='img'&&u.img&&String(u.img.src).startsWith('idb:')){u.img.src=null;
   idbDo('readonly',st=>st.get(u.id)).then(v=>{if(!v)return;u.img.src=v;u._idb=imgKey(u);prep(u);C.renderPlan()}).catch(()=>{})}
  else prep(u)}}
function prep(u){if(u.kind==='img'&&u.img&&u.img.src&&!u._url){if(BLOBIMG===false){u._url=u.img.src;return}
 if(u.img.src.length>3e5){if(u._pend)return;u._pend=1;const s0=u.img.src;fetch(s0).then(r=>r.blob()).then(b=>{u._pend=0;if(u.img.src!==s0)return;u._url=URL.createObjectURL(b);if(BLOBIMG===null)blobCheck(u._url);C.renderPlan()}).catch(()=>{u._pend=0;u._url=u.img.src;C.renderPlan()});return}// mod:unterlage3 grosses Bild ohne Hänger (atob blockierte beim Start)
 try{const b=dataBlob(u.img.src);u._url=URL.createObjectURL(b)}catch(e){u._url=u.img.src}
 if(BLOBIMG===null&&u._url.startsWith('blob:'))blobCheck(u._url)}}
// mod:importe – zeigt der Browser blob:-Bilder nicht (Artifact-Sandbox, CSP img-src), data:-Adressen nehmen
let BLOBIMG=null,BLOBT=null;
function blobCheck(url){if(BLOBT)return;BLOBT=1;const i=new Image();i.onload=()=>{BLOBIMG=true};i.onerror=()=>{BLOBIMG=false;for(const k in UL)for(const u of UL[k])if(u._url&&u._url.startsWith('blob:')){URL.revokeObjectURL(u._url);u._url=u.img.src}C.renderPlan()};i.src=url}
function dataBlob(d){const [h,b]=d.split(',');const bin=atob(b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:h.slice(5).split(';')[0]})}

/* ---------- Transformation Datei -> Modell: m = t + s·R(r)·f ---------- */
const F2M=(u,f)=>{const c=Math.cos(u.r),s=Math.sin(u.r);return[u.t[0]+u.s*(c*f[0]-s*f[1]),u.t[1]+u.s*(s*f[0]+c*f[1])]};
const M2F=(u,m)=>{const d=mul(sub(m,u.t),1/u.s),c=Math.cos(-u.r),s=Math.sin(-u.r);return[c*d[0]-s*d[1],s*d[0]+c*d[1]]};
// mod:importe: Bildpunkte laufen nach unten (Datei y = −py), sonst stand das Bild gespiegelt neben dem Plan
function scrMatrix(u){const o=C.W2S(F2M(u,[0,0])),x=C.W2S(F2M(u,[1,0])),y=C.W2S(F2M(u,[0,u.kind==='img'?-1:1]));return[x[0]-o[0],x[1]-o[1],y[0]-o[0],y[1]-o[1],o[0],o[1]]}
// Bild: Dateikoordinaten = [px, -py]
function fileBox(u){if(u.kind==='img')return[0,-u.img.h,u.img.w,0];return u.dxf.bb}
function modelBox(u){const b=fileBox(u),q=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(p=>F2M(u,p));return[Math.min(...q.map(p=>p[0])),Math.min(...q.map(p=>p[1])),Math.max(...q.map(p=>p[0])),Math.max(...q.map(p=>p[1]))]}
function fitTo(u){const b=modelBox(u),svg=C.svg,P=290,W=Math.max(200,(svg.clientWidth||800)-P),H=svg.clientHeight||600;C.pv.s=Math.min(W/(b[2]-b[0]+2),H/(b[3]-b[1]+2));C.pv.cx=(b[0]+b[2])/2-P/2/C.pv.s;C.pv.cy=(b[1]+b[3])/2}// Platz für das Feld links

/* ---------- DXF lesen ---------- */
function parseDXF(txt){
 const L=txt.split(/\r?\n/),G=[];for(let i=0;i+1<L.length;i+=2)G.push([parseInt(L[i]),L[i+1].trim()]);
 let units=0;for(let k=0;k<G.length-1;k++)if(G[k][0]===9&&G[k][1]==='$INSUNITS'){units=+G[k+1][1];break}
 const blocks={},top=[];let sec=null,blk=null;
 for(let k=0;k<G.length;){
  const [c,v]=G[k];
  if(c!==0){k++;continue}
  if(v==='SECTION'){sec=G[k+1]&&G[k+1][1];k+=2;continue}
  if(v==='ENDSEC'){sec=null;k++;continue}
  let j=k+1;const d={type:v,g:[]};while(j<G.length&&G[j][0]!==0){d.g.push(G[j]);j++}
  if(sec==='BLOCKS'){
   if(v==='BLOCK'){blk={name:val(d,2),base:[num(d,10),num(d,20)],ents:[]};blocks[blk.name]=blk}
   else if(v==='ENDBLK')blk=null;
   else if(blk){if(v==='POLYLINE'){const r=readPoly(G,j,d);blk.ents.push(r.d);j=r.next}else blk.ents.push(d)}
  }else if(sec==='ENTITIES'){if(v==='POLYLINE'){const r=readPoly(G,j,d);top.push(r.d);j=r.next}else top.push(d)}
  k=j;
 }
 const out=[];
 const conv=(d,T,lay0,depth)=>{
  let l=val(d,8)||'0';if(l==='0'&&lay0)l=lay0;
  const P=p=>T(p);
  if(d.type==='LINE')out.push({l,p:[P([num(d,10),num(d,20)]),P([num(d,11),num(d,21)])]});
  else if(d.type==='LWPOLYLINE'||d.type==='POLYLINE'){
   const v=[];let cur=null;for(const [c,x] of d.g){if(c===10){cur={x:+x,y:0,b:0};v.push(cur)}else if(c===20&&cur)cur.y=+x;else if(c===42&&cur)cur.b=+x}
   if(d.verts)d.verts.forEach(q=>v.push(q));
   const closed=(num(d,70)&1)===1,p=[];
   for(let i=0;i<v.length;i++){const a=v[i];p.push([a.x,a.y]);const nx=v[i+1]||(closed?v[0]:null);if(a.b&&nx)p.push(...bulge([a.x,a.y],[nx.x,nx.y],a.b))}
   if(p.length>1)out.push({l,p:p.map(P),c:closed,a:v.some(q=>q.b)});
  }
  else if(d.type==='ARC'||d.type==='CIRCLE'){const c=[num(d,10),num(d,20)],r=num(d,40);let a0=d.type==='ARC'?num(d,50):0,a1=d.type==='ARC'?num(d,51):360;if(a1<=a0)a1+=360;const n=Math.max(6,Math.ceil((a1-a0)/10)),p=[];
   for(let i=0;i<=n;i++){const a=(a0+(a1-a0)*i/n)*Math.PI/180;p.push(P([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)]))}out.push({l,p,c:d.type==='CIRCLE',a:true})}
  else if(d.type==='TEXT'||d.type==='MTEXT'){let s=d.g.filter(q=>q[0]===3||q[0]===1).map(q=>q[1]).join('');s=s.replace(/\\P/g,' ').replace(/\\[A-Za-z][^;]*;/g,'').replace(/[{}]/g,'').trim();if(!s)return;
   const p=P([num(d,10),num(d,20)]),q=P([num(d,10)+num(d,40),num(d,20)]);out.push({l,x:s,p:[p],h:len(sub(q,p)),r:(num(d,50)||0)*Math.PI/180})}
  else if(d.type==='INSERT'&&depth<4){const b=blocks[val(d,2)];if(!b)return;const ip=[num(d,10),num(d,20)],sx=num(d,41)||1,sy=num(d,42)||1,an=(num(d,50)||0)*Math.PI/180,cs=Math.cos(an),sn=Math.sin(an);
   const T2=p=>{const x=(p[0]-b.base[0])*sx,y=(p[1]-b.base[1])*sy;return T([ip[0]+cs*x-sn*y,ip[1]+sn*x+cs*y])};
   for(const e of b.ents)conv(e,T2,l,depth+1)}
 };
 for(const d of top)conv(d,p=>p,null,0);
 // Einheiten und Ursprung
 let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;for(const e of out)for(const p of e.p){if(!isFinite(p[0])||!isFinite(p[1]))continue;x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
 if(x0>x1)return null;
 const W=Math.max(x1-x0,y1-y0);
 let f={1:.0254,2:.3048,4:.001,5:.01,6:1}[units];if(!f)f=W>1500?.001:W>150?.01:1;
 for(const e of out){e.p=e.p.map(p=>[(p[0]-x0)*f,(p[1]-y0)*f]);if(e.h)e.h*=f}
 const layers={};for(const e of out){layers[e.l]=layers[e.l]||{on:true,n:0};layers[e.l].n++}
 return{ents:out,layers,bb:[0,0,(x1-x0)*f,(y1-y0)*f],unit:f};
}
function readPoly(G,j,d){d.verts=[];while(j<G.length){const [c,v]=G[j];if(c!==0){j++;continue}if(v==='VERTEX'){let k=j+1;const q={x:0,y:0,b:0};while(k<G.length&&G[k][0]!==0){if(G[k][0]===10)q.x=+G[k][1];if(G[k][0]===20)q.y=+G[k][1];if(G[k][0]===42)q.b=+G[k][1];k++}d.verts.push(q);j=k;continue}if(v==='SEQEND'){j++;while(j<G.length&&G[j][0]!==0)j++}break}d.g=d.g.filter(q=>q[0]!==10&&q[0]!==20);return{d,next:j}}
const val=(d,c)=>{const q=d.g.find(x=>x[0]===c);return q?q[1]:null};
const num=(d,c)=>{const q=d.g.find(x=>x[0]===c);return q?+q[1]:0};
function bulge(a,b,bu){const th=4*Math.atan(bu),ch=len(sub(b,a));if(ch<1e-9)return[];const r=ch/(2*Math.sin(th/2)),mid=mul(add(a,b),.5),n=nrm([-(b[1]-a[1]),b[0]-a[0]]),h=r*Math.cos(th/2),c=add(mid,mul(n,h));
 const a0=Math.atan2(a[1]-c[1],a[0]-c[0]),n2=Math.max(2,Math.ceil(Math.abs(th)/(Math.PI/12))),p=[];for(let i=1;i<n2;i++){const an=a0+th*i/n2;p.push([c[0]+Math.abs(r)*Math.cos(an),c[1]+Math.abs(r)*Math.sin(an)])}return p}
// Hauptrichtung (Winkel mod 90°) aus den Linienlängen
function mainAngle(ents){let x=0,y=0;for(const e of ents){if(e.x||e.a)continue;for(let i=0;i+1<e.p.length;i++){const d=sub(e.p[i+1],e.p[i]),l=len(d);if(l<.2)continue;const a=Math.atan2(d[1],d[0])*4;x+=l*Math.cos(a);y+=l*Math.sin(a)}}return Math.atan2(y,x)/4}

/* ---------- Dateien laden ---------- */
// mod:importe – Fortschritt, klare Meldungen, nicht unterstützte Formate mit Hinweis
let BUSY='';
function busy(t){BUSY=t||'';if(t)C.say(t);if(box)panel()}
const KB=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
async function loadFile(file,welt){
 if(C.viewMode!=='plan')C.setView('plan');
 if(C.tool!=='unterlage')C.setTool('unterlage');
 const name=file.name||'Unterlage',ext=name.toLowerCase().split('.').pop();
 const base={id:'U'+Date.now().toString(36)+Math.floor(Math.random()*1e4),lv:C.M.cur,name,vis:true,lock:false,op:.5,s:1,r:0,t:[0,0]};
 let step='';
 try{
  if(ext==='dxf'&&C.ul3&&await C.ul3.nimmt(file,ext))return busy(),C.ul3.laden(file,base);// mod:unterlage3 Geometerplan (LV95) und grosse DXF: in Stücken lesen
  if((ext==='dxf'||ext==='dwg')&&C.DWGIMP)return C.DWGIMP.laden(file,base);// mod:dwgimport – DXF/DWG fremder Büros: Plan übernehmen
  if(ext==='dwg')return busy(),C.say(`«${esc(name)}» ist eine DWG-Datei. DWG kann der Browser nicht lesen – bitte im CAD als **DXF** (oder als PDF) exportieren und dann laden.`);
  if(['rvt','rfa','pln','pla','tpl','ifc','ifczip'].includes(ext)){busy();if(ext==='ifc'&&C.importe&&C.importe.oeffnen)return C.importe.oeffnen(file);return C.say(C.importe&&C.importe.hinweis?C.importe.hinweis(ext):'Revit/Archicad: bitte als IFC exportieren und über «IFC übernehmen» laden.')}
  if(ext==='dxf'){step='DXF lesen';busy(`Lese DXF «${esc(name)}» (${KB(file.size)}) …`);const d=parseDXF(await file.text());if(!d)return busy(),C.say('In dieser DXF-Datei habe ich keine Linien gefunden.');
   const u={...base,kind:'dxf',dxf:d,cal:true};const a=mainAngle(d.ents);u.r=Math.abs(a)>.003?-a:0;place(u);busy();add1(u);
   C.say(`DXF «${esc(name)}» als Unterlage im ${C.M.cur}: ${d.ents.length} Elemente, ${Object.keys(d.layers).length} Layer`+(u.r?`, um ${(u.r*180/Math.PI).toFixed(1)}° gedreht (rechtwinklig ausgerichtet)`:'')+'. '+await auto(u));}
  else if(ext==='pdf'){step='PDF-Leser laden';busy(`Lade PDF-Leser für «${esc(name)}» …`);const buf=await file.arrayBuffer();const lib=await pdfLib();
   step='PDF öffnen';busy(`Öffne PDF «${esc(name)}» (${KB(file.size)}) …`);const doc=await withTO(lib.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise,60000,'PDF öffnet nicht');
   const u={...base,kind:'img',page:1,pages:doc.numPages,msst:100,cal:true,calSrc:''};pdfDoc[u.id]=doc;
   step='Seite zeichnen';busy(`Lädt PDF Seite 1 von ${doc.numPages} …`);await withTO(pdfPage(u,1),90000,'Seite lässt sich nicht zeichnen');place(u);busy();add1(u);
   C.say(`PDF «${esc(name)}»${doc.numPages>1?` Seite 1 von ${doc.numPages}`:''} als Unterlage (gesperrt`+(u.calSrc==='text'?`, Massstab 1:${u.msst} aus dem Plan gelesen`:'')+'). '+await auto(u))}
  else if(/^(png|jpe?g|gif|webp|bmp)$/.test(ext)||(file.type||'').startsWith('image/')){step='Bild lesen';busy(`Lese Bild «${esc(name)}» (${KB(file.size)}) …`);let dpi=null;try{dpi=dpiOf(new Uint8Array(await file.slice(0,65536).arrayBuffer()))}catch(e){}
   const src0=await readURL(file),w0=(await imgOf(src0)).naturalWidth,src=await shrink(src0);const im=await imgOf(src);
   const u={...base,kind:'img',img:{src,w:im.naturalWidth,h:im.naturalHeight},cal:false};if(dpi)u.dpi=dpi*im.naturalWidth/w0;
   const e=C.extents(C.M.cur);u.s=e?Math.max(e[2]-e[0],e[3]-e[1])*1.3/Math.max(u.img.w,u.img.h):20/Math.max(u.img.w,u.img.h);
   // World-Datei (.pgw/.jgw/.wld) daneben: Bild lagerichtig in LV95 unter das Projekt (Planauskunft der Werke, geoag.ch; Christian 26.12.2026)
   const wt=welt?weltLage(await welt.text(),w0/im.naturalWidth,u):'';if(!wt)place(u);busy();add1(u);
   C.say(`Bild «${esc(name)}» als Unterlage (gesperrt). `+(wt||await auto(u)))}
  else{busy();C.say(`Das Format «.${esc(ext)}» kenne ich nicht. Möglich sind DXF, PDF, PNG und JPG (DWG bitte als DXF exportieren).`)}
 }catch(e){console.warn(e);busy();const m=String(e&&e.message||e||'');
  C.say(`Die Datei «${esc(name)}» liess sich nicht laden (${esc(step||'lesen')}${m?': '+esc(m.slice(0,120)):''}).`+(ext==='pdf'?' Tipp: PDF als PNG speichern und das Bild laden.':''))}
}
// World-Datei: A D B E C F (Pixelgrösse, Drehung, Mitte des Pixels oben links). Bildkoordinaten f = (px, −py) → LV95 = Ecke + A·f
function weltLage(txt,k,u){const v=String(txt).trim().split(/\s+/).map(Number);if(v.length<6||!v.every(isFinite))return'';const [A,D,B,E,Cx,Fy]=v;if(Math.abs(D)>1e-9||Math.abs(B)>1e-9||Math.abs(A+E)>Math.abs(A)*1e-6)return'World-Datei gedreht oder verzerrt: bitte mit «Einpassen 2 Punkte» setzen.';
 const O=[Cx-A/2,Fy-E/2];if(!(O[0]>2.4e6&&O[0]<2.9e6&&O[1]>1.05e6&&O[1]<1.35e6))return'World-Datei nicht in LV95: bitte mit «Einpassen 2 Punkte» setzen.';
 const g=C.GEL&&C.GEL.G();if(!(g&&g.o&&isFinite(g.o[0])))return'Bild hat LV95-Lage, das Projekt aber noch keine: zuerst die Parzelle laden.';
 const r=-(g.rot||0)*Math.PI/180,dx=O[0]-g.o[0],dy=O[1]-g.o[1],d=Math.hypot(dx,dy);if(d>3000)return'';
 u.s=A*k;u.r=r;u.t=[dx*Math.cos(r)-dy*Math.sin(r),dx*Math.sin(r)+dy*Math.cos(r)];u.cal=true;u.geo={art:'LV95',o:O,welt:1,lage:1};return`Mit World-Datei lagerichtig (LV95) unter das Projekt gesetzt, 1 Pixel = ${(A*100).toFixed(1)} cm.`}
// mehrere Dateien: Bild und gleichnamige World-Datei zusammen, sonst die erste Datei wie bisher
function mitWelt(fs){const st=n=>n.replace(/\.[^.]+$/,'').toLowerCase(),W=fs.filter(f=>/\.(pgw|jgw|wld|pngw|jpgw)$/i.test(f.name)),R=fs.filter(f=>!W.includes(f));if(!R.length)return C.say('Nur eine World-Datei gewählt: bitte das Bild (PNG/JPG) zusammen mit der World-Datei wählen.');
 (async()=>{for(const f of R.slice(0,W.length?R.length:1)){await loadFile(f,W.find(w=>st(w.name)===st(f.name))||(R.length===1&&W.length===1?W[0]:null))}})()}
function add1(u){prep(u);if(u.lock===false&&!u._frei)u.lock=true;/* mod:unterlage2 gleich gesperrt */u._am=Date.now();list(u.lv).push(u);act=u.id;det=null;mode=null;pts=[];save();fitTo(u);panel();C.renderPlan()}
function place(u){u.t=[0,0];const b=modelBox(u),e=C.extents(refLv());/* mod:unterlage2 leeres Geschoss: am Geschoss mit Wänden */
 if(e)u.t=[(e[0]+e[2])/2-(b[0]+b[2])/2,(e[1]+e[3])/2-(b[1]+b[3])/2];else u.t=[-b[0],-b[1]]}
// mod:unterlage2 – Datei gewählt → gesperrt, Wände sofort erkannt, am Bestand ausgerichtet (Christian 19.12.2026:
// «wenn ich den Plan auswähle, dann will ihn drin haben und dann soll er erkennen»)
function refLv(){const M=C.M,has=id=>M.walls.some(w=>w.lv===id);if(has(M.cur))return M.cur;const i=M.levels.findIndex(l=>l.id===M.cur);
 const L=M.levels.map((l,j)=>[l.id,Math.abs(j-i)+(j>i?.5:0)]).filter(x=>has(x[0])).sort((a,b)=>a[1]-b[1]);return L.length?L[0][0]:M.cur}
async function auto(u){let r='';const s0=u.s;try{r=await erkennen(u)||''}catch(e){console.warn(e);r='Die Wände liessen sich nicht erkennen ('+esc(String(e&&e.message||e).slice(0,80))+').'}
 let a='';if(det&&det.uid===u.id&&det.walls&&det.walls.length&&!det.dwg)a=ausrichten(u);
 if(Math.abs(u.s/s0-1)>.05){fitTo(u);C.renderPlan()}// Massstab aus den Wandstärken: ganzen Plan zeigen
 if(C.ul2&&C.ul2.prepInk)C.ul2.prepInk(u).catch(()=>{});
 if(det&&det.uid===u.id&&cnt().un)mitKI(u,true);panel();return r+(a?' '+a:'')}
// erkannte Vorschau mitverschieben
function shiftDet(d){if(!det)return;const S=p=>p&&[p[0]+d[0],p[1]+d[1]];for(const w of det.walls){w.a=S(w.a);w.b=S(w.b)}
 for(const o of det.open){if(o.hp)o.hp=S(o.hp);if(o.sp)o.sp=S(o.sp)}for(const st of det.stairs||[]){st.p=st.p.map(S);if(st.runs)st.runs=st.runs.map(r=>r.map(S))}
 for(const t of det.texts||[])t.p=S(t.p);for(const t of det.stamps||[])t.p=S(t.p)}
// am Bestand ausrichten: Verschiebung, bei der die erkannten Wände am besten auf den vorhandenen liegen (waagrecht/senkrecht)
function versatz(D,Rf){const ax=w=>{const v=sub(w.b,w.a),L=len(v);if(L<.5)return null;if(Math.abs(v[0])<.05*L)return{k:'v',c:(w.a[0]+w.b[0])/2,lo:Math.min(w.a[1],w.b[1]),hi:Math.max(w.a[1],w.b[1]),L};
  if(Math.abs(v[1])<.05*L)return{k:'h',c:(w.a[1]+w.b[1])/2,lo:Math.min(w.a[0],w.b[0]),hi:Math.max(w.a[0],w.b[0]),L};return null};
 const d=D.map(ax).filter(Boolean),r=Rf.map(ax).filter(Boolean);if(!d.length||!r.length)return null;
 const cand=k=>{const S=new Map();for(const p of d)if(p.k===k)for(const q of r)if(q.k===k){const v=Math.round((q.c-p.c)*25)/25;S.set(v,(S.get(v)||0)+Math.min(p.L,q.L))}return[...S.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(e=>e[0])};
 const match=(dx,dy,cb)=>{let s=0;for(const p of d){const sh=p.k==='v'?dx:dy,sl=p.k==='v'?dy:dx;let best=0,bq=null;for(const q of r){if(q.k!==p.k||Math.abs(p.c+sh-q.c)>.09)continue;const ov=Math.min(p.hi+sl,q.hi)-Math.max(p.lo+sl,q.lo);if(ov>best){best=ov;bq=q}}s+=best;if(cb&&bq)cb(p,bq,best)}return s};
 const cx=cand('v'),cy=cand('h');if(!cx.length||!cy.length)return null;let B=null;for(const dx of cx)for(const dy of cy){const s=match(dx,dy);if(!B||s>B[2])B=[dx,dy,s]}
 const acc={v:[0,0],h:[0,0]};match(B[0],B[1],(p,q,ov)=>{acc[p.k][0]+=(q.c-p.c)*ov;acc[p.k][1]+=ov});
 const dx=acc.v[1]?acc.v[0]/acc.v[1]:B[0],dy=acc.h[1]?acc.h[0]/acc.h[1]:B[1];
 return{d:[dx,dy],s:B[2],tot:d.reduce((a,p)=>a+p.L,0),rtot:r.reduce((a,p)=>a+p.L,0)}}
function ausrichten(u){const lv=refLv(),R=C.M.walls.filter(w=>w.lv===lv&&!w.arc);if(!R.length)return '';
 const V=versatz(det.walls,R);if(!V||V.s<Math.max(3,.3*Math.min(V.tot,V.rtot))||len(V.d)>60)return '';
 if(len(V.d)>.005){u.t=add(u.t,V.d);shiftDet(V.d);save();C.renderPlan()}
 return `Am Bestand ${lv===C.M.cur?'':'('+esc(C.lvOf(lv).name)+') '}ausgerichtet.`}
// gleiche Wand schon im Modell (z.B. Plan am Bestand ausgerichtet)?
function doppelt(w,lv,alt){const u=nrm(sub(w.b,w.a)),L=len(sub(w.b,w.a)),m=mul(add(w.a,w.b),.5);
 return (alt||C.M.walls).some(x=>{if(x.lv!==lv||x.arc)return false;const v=sub(x.b,x.a),Lx=len(v);if(Lx<1e-6)return false;const ux=mul(v,1/Lx);if(Math.abs(cr(u,ux))>.03)return false;
  if(Math.abs(cr(ux,sub(m,x.a)))>.09)return false;const s0=dot(sub(w.a,x.a),ux),s1=dot(sub(w.b,x.a),ux),ov=Math.min(Lx,Math.max(s0,s1))-Math.max(0,Math.min(s0,s1));return ov>=.8*L})}
// Korrekturen (Rechtsklick auf die Unterlage, mod/unterlage2.js)
function korr(u,k){act=u.id;if(C.viewMode!=='plan')C.setView('plan');if(C.tool!=='unterlage')C.setTool('unterlage');if(!u.vis||!(u.op>0)){u.vis=true;if(!(u.op>0))u.op=.5;save()}
 mode=k;pts=[];det&&det.uid!==u.id&&(det=null);panel();C.renderPlan();
 C.say({mass:'Massstab: zwei Punkte mit bekannter Länge anklicken, dann die Länge eingeben.',move:'Verschieben: Bezugspunkt auf der Unterlage, dann Zielpunkt anklicken.',rot:'Ausrichten: zwei Punkte auf einer Linie der Unterlage anklicken – sie wird waagrecht bzw. senkrecht.'}[k])}
function sperren(u,v){u.lock=!!v;if(!v)u._frei=1;else delete u._frei;save();panel();C.renderPlan();C.say(v?'Unterlage gesperrt.':'Unterlage entsperrt – sie lässt sich jetzt ziehen.')}
function msst(u,m){const c=modelBox(u),ctr=[(c[0]+c[2])/2,(c[1]+c[3])/2];
 const s=u.pk?PT*m/u.pk:u.msst&&u.cal?u.s*m/u.msst:null;if(!s){C.say('Für dieses Bild zuerst «Massstab korrigieren (2 Punkte)».');return}
 setS(u,s,ctr);u.msst=m;u.cal=true;u.calSrc='hand';save();panel();C.renderPlan();neu(u)}
function neu(u){act=u.id;if(C.tool!=='unterlage')C.setTool('unterlage');return erkennen(u).then(r=>{if(r)C.say(r);if(det&&cnt().un)mitKI(u,true)})}
function nachKorr(u){if(det&&det.uid===u.id&&!det.dwg)neu(u)}
// Scanauflösung aus dem Dateikopf (JPEG: JFIF, PNG: pHYs) – damit lässt sich der Normmassstab einrasten
function dpiOf(b){if(b[0]===0xFF&&b[1]===0xD8){for(let i=2;i+18<b.length;){if(b[i]!==0xFF)break;const m=b[i+1],L=b[i+2]*256+b[i+3];
  if(m===0xE0&&b[i+4]===0x4A&&b[i+5]===0x46&&b[i+6]===0x49&&b[i+7]===0x46){const un=b[i+11],x=b[i+12]*256+b[i+13];return un===1&&x>=50?x:un===2&&x>=20?Math.round(x*2.54):null}i+=2+L}return null}
 if(b[0]===0x89&&b[1]===0x50){for(let i=8;i+12<b.length;){const L=((b[i]<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3])>>>0,t=String.fromCharCode(b[i+4],b[i+5],b[i+6],b[i+7]);
  if(t==='pHYs'){const x=((b[i+8]<<24)|(b[i+9]<<16)|(b[i+10]<<8)|b[i+11])>>>0;return b[i+16]===1&&x>1000?Math.round(x*.0254):null}if(t==='IDAT')break;i+=12+L}}return null}
const readURL=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
const imgOf=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src});
async function shrink(src,max=4000){const im=await imgOf(src);const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));if(k>=1)return src;const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/png')}
// mod:importe – pdf.js so laden, dass es auch im claude.ai-Artifact geht (Christian 13.12.2026: «Bestandesplan reinladen
// … er kann öffnen, anwählen, aber es lädt nachher nichts rein»). Dort sind fetch() zum CDN, fremde Worker und blob:-Bilder
// gesperrt. Darum: Modul direkt vom CDN importieren (wie three.js), Worker nur wenn er wirklich antwortet, sonst pdf.js im
// Hauptthread (globalThis.pdfjsWorker), Bilder notfalls als data:-Adresse.
const blobJS=async u=>URL.createObjectURL(new Blob([await (await fetch(u)).text()],{type:'text/javascript'}));
const withTO=(pr,ms,m)=>Promise.race([pr,new Promise((_,rej)=>setTimeout(()=>rej(new Error(m||'Zeitüberschreitung')),ms))]);
async function imp(u){try{return await import(u)}catch(e){return await import(await blobJS(u))}}
let PDFL=null,PDFMODE='';
function pdfLib(){if(PDFL)return PDFL;return PDFL=(async()=>{const m=await withTO(imp(PDFJS+'pdf.min.mjs'),30000,'PDF-Leser lädt nicht');
 // 1) eigener Worker aus Blob (schnell)  2) sonst pdf.js im Hauptthread
 let w=null;try{const src=await blobJS(PDFJS+'pdf.worker.min.mjs');w=new Worker(src,{type:'module'});
  await withTO(new Promise((res,rej)=>{w.addEventListener('message',res,{once:true});w.addEventListener('error',rej,{once:true})}),8000);
  m.GlobalWorkerOptions.workerPort=w;PDFMODE='worker'}catch(e){try{w&&w.terminate()}catch(_){}
  if(!globalThis.pdfjsWorker)globalThis.pdfjsWorker=await withTO(imp(PDFJS+'pdf.worker.min.mjs'),30000,'PDF-Leser lädt nicht');PDFMODE='haupt'}
 return m})().catch(e=>{PDFL=null;throw e})}
const PT=.0254/72;// 1 pt in Metern auf Papier
async function pdfPage(u,n){const doc=pdfDoc[u.id];if(!doc)return false;const pg=await doc.getPage(n);const v0=pg.getViewport({scale:1});const k=Math.min(4,3000/Math.max(v0.width,v0.height));const vp=pg.getViewport({scale:k});
 const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:g,viewport:vp}).promise;
 const blob=await new Promise(r=>c.toBlob?c.toBlob(r,'image/png'):r(null));/* mod:unterlage3 toBlob kodiert im Hintergrund (toDataURL blockierte bei A0 > 300 ms) */const src=blob?await new Promise((r,j)=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.onerror=j;fr.readAsDataURL(blob)}):c.toDataURL('image/png');if(u._url&&u._url.startsWith('blob:'))URL.revokeObjectURL(u._url);u._url=blob&&BLOBIMG!==false?URL.createObjectURL(blob):null;u.img={src,w:c.width,h:c.height};if(u._url&&BLOBIMG===null)blobCheck(u._url);u.page=n;u.pk=k;
 // Texte der Seite: Massstab («M 1:100») und Raumnamen für die Erkennung
 u._texts=[];if(u.calSrc!=='hand')u.calSrc='';try{const tc=await pg.getTextContent();u._texts=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({x:i.str.trim(),ip:vp.convertToViewportPoint(i.transform[4],i.transform[5])}));
  const m=globalThis.BZERK&&BZERK.massstabAusText(tc.items.map(i=>i.str).join(' '));if(m&&u.calSrc!=='hand'){u.msst=m;u.calSrc='text'}u._stamps=C.ul2?C.ul2.stempelAusPdf(tc.items,vp):null/* mod:unterlage2 Raumnamen und Flächen */}catch(e){}
 if(!u.calSrc)u.calSrc='annahme';u.s=PT*(u.msst||100)/k;prep(u);return true}

/* ---------- Zeichnen ---------- */
function underSvg(lv){
 let o='';
 for(const u of UL[lv]||[]){if(!u.vis)continue;const m=scrMatrix(u).map(x=>+x.toFixed(4)).join(' ');
  if(u.kind==='img'&&u.img&&(u._url||(u.img.src&&(u.img.src.length<3e5||BLOBIMG===false))))/* mod:unterlage3 grosse data:-Adresse nicht bei jedem Zeichnen */o+=`<image data-ul="${u.id}" href="${u._url||u.img.src}" width="${u.img.w}" height="${u.img.h}" preserveAspectRatio="none" transform="matrix(${m})" opacity="${u.op}" pointer-events="none"/>`;
  else if(u.kind==='dxf'){const by={};for(const e of u.dxf.ents){if(e.x||!u.dxf.layers[e.l]||!u.dxf.layers[e.l].on)continue;let d='M'+e.p.map(p=>p[0].toFixed(3)+' '+p[1].toFixed(3)).join('L');if(e.c)d+='Z';by[e.l]=(by[e.l]||'')+d}
   o+=`<g data-ul="${u.id}" transform="matrix(${m})" fill="none" stroke="${act===u.id&&C.tool==='unterlage'?'#3b6fb6':'#5a6b80'}" stroke-width="1" opacity="${Math.min(1,u.op+.25)}" pointer-events="none">`+Object.entries(by).map(([l,d])=>`<path data-lay="${esc(l)}" d="${d}" vector-effect="non-scaling-stroke"/>`).join('')+'</g>';
   for(const e of u.dxf.ents){if(!e.x||!u.dxf.layers[e.l]||!u.dxf.layers[e.l].on)continue;const fs=e.h*u.s*C.pv.s;if(fs<3)continue;const c=C.W2S(F2M(u,e.p[0]));
    o+=`<text x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}" font-size="${fs.toFixed(1)}" fill="#5a6b80" opacity="${Math.min(1,u.op+.25)}" transform="rotate(${(-(e.r+u.r)*180/Math.PI).toFixed(2)} ${c[0].toFixed(1)} ${c[1].toFixed(1)})" pointer-events="none">${esc(e.x)}</text>`}}
 }
 return o;
}
const TCOL={AW:'#e8590c',IW:'#1971c2',LW:'#7048e8'};
function overSvg(lv){
 let o='';
 if(det&&det.lv===lv){
  det.walls.forEach((w,i)=>{const u=nrm(sub(w.b,w.a)),n=[-u[1],u[0]],h=WTof(w).T/2,q=[add(w.a,mul(n,h)),add(w.b,mul(n,h)),add(w.b,mul(n,-h)),add(w.a,mul(n,-h))].map(C.W2S);
   const col=w.src==='bild'?(w.ext?TCOL.AW:TCOL.IW):TCOL[w.type.slice(0,2)]||'#e8590c',un=!!w.pruef;
   o+=`<polygon data-det="${i}" ${un?'data-un="1"':''} points="${q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="${col}" fill-opacity="${un?.3:.55}" stroke="${un?'#e03131':col}" stroke-width="${un?2:1.5}" ${un?'stroke-dasharray="5 3"':''} pointer-events="none"/>`});
  for(const s of det.stairs||[]){for(const r of s.runs||[]){const q=r.map(C.W2S);o+=`<polygon data-dst="lauf" points="${q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="#15aabf" fill-opacity=".18" stroke="#0b7285" stroke-width="1.5" pointer-events="none"/>`}const q=s.p.map(C.W2S);o+=`<polygon data-dst="1" points="${q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="#15aabf" fill-opacity=".15" stroke="#15aabf" stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>`}
  for(const p of det.open){const w=det.walls[p.wi];if(!w)continue;const u=nrm(sub(w.b,w.a)),n=[-u[1],u[0]],h=WTof(w).T/2+.05,c=add(w.a,mul(u,p.t)),a=add(c,mul(u,-p.wd/2)),b=add(c,mul(u,p.wd/2));
   const q=[add(a,mul(n,h)),add(b,mul(n,h)),add(b,mul(n,-h)),add(a,mul(n,-h))].map(C.W2S);const oc=p.pruef?'#e03131':'#2f9e44';o+=`<polygon data-dop="${p.kind}" points="${q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="#fff" stroke="${oc}" stroke-width="2" ${p.pruef?'stroke-dasharray="4 3"':''} pointer-events="none"/>`;
   if(p.hp&&!p.dbl){const hs=C.W2S(p.hp),ss=C.W2S(p.sp);o+=`<line x1="${hs[0].toFixed(1)}" y1="${hs[1].toFixed(1)}" x2="${ss[0].toFixed(1)}" y2="${ss[1].toFixed(1)}" stroke="${oc}" stroke-width="1.2" pointer-events="none"/>`}
   const s=C.W2S(c);o+=`<text x="${s[0].toFixed(1)}" y="${(s[1]+4).toFixed(1)}" font-size="11" text-anchor="middle" fill="${oc}" font-weight="600" pointer-events="none">${p.art==='durchbruch'?'D':p.kind==='tuer'?'T':'F'}${p.pruef?'?':''}</text>`}
 }
 if(C.tool==='unterlage'&&mode){const u=cur();
  const ps=pts.slice();if(mpos&&ps.length<2)ps.push(mpos);
  for(let i=0;i<ps.length;i++){const s=C.W2S(ps[i]);o+=`<circle cx="${s[0]}" cy="${s[1]}" r="5" fill="#fff" stroke="#d6336c" stroke-width="2" pointer-events="none"/>`;if(i){const a=C.W2S(ps[i-1]);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${s[0]}" y2="${s[1]}" stroke="#d6336c" stroke-width="2" stroke-dasharray="6 4" pointer-events="none"/>`}}
  if(mode==='mass'&&ps.length===2){const m=C.W2S(mul(add(ps[0],ps[1]),.5));o+=`<text x="${m[0]}" y="${m[1]-8}" font-size="12" fill="#d6336c" text-anchor="middle" pointer-events="none">${C.fm(len(sub(ps[1],ps[0])))} m</text>`}
  if(u&&mode==='move'&&pts.length===1&&mpos){const d=sub(mpos,pts[0]),b=modelBox(u).map((x,i)=>x+d[i%2]),a=C.W2S([b[0],b[1]]),c=C.W2S([b[2],b[3]]);o+=`<rect x="${Math.min(a[0],c[0])}" y="${Math.min(a[1],c[1])}" width="${Math.abs(c[0]-a[0])}" height="${Math.abs(c[1]-a[1])}" fill="none" stroke="#d6336c" stroke-dasharray="5 4" pointer-events="none"/>`}
 }
 return o;
}

/* ---------- Fang auf DXF-Endpunkte und Linien ---------- */
function segsOf(u){const sig=u.s+'|'+u.r+'|'+u.t+'|'+Object.values(u.dxf.layers).map(l=>l.on?1:0).join('');if(u._sig===sig)return u._seg;
 const S=[],P=[];for(const e of u.dxf.ents){if(e.x||!u.dxf.layers[e.l].on)continue;const q=e.p.map(p=>F2M(u,p));if(e.c&&q.length>2)q.push(q[0]);
  if(!e.a){P.push(q[0],q[q.length-1]);for(let i=1;i<q.length-1;i++)P.push(q[i])}else P.push(q[0],q[q.length-1]);for(let i=0;i+1<q.length;i++)S.push([q[i],q[i+1]])}
 u._sig=sig;u._seg={S,P};return u._seg}
function ulSnap(p,tol,only){let best=null,bd=tol,line=null,ld=tol*.7;
 for(const u of UL[C.M.cur]||[]){if(!u.vis||u.kind!=='dxf')continue;if(only&&u.id!==only)continue;if(mode==='move'&&pts.length===1&&u.id===act)continue;const {S,P}=segsOf(u);
  for(const q of P){const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<bd){bd=d;best=q}}
  if(!best)for(const [a,b] of S){const v=sub(b,a),L2=dot(v,v);if(L2<1e-12)continue;const t=Math.max(0,Math.min(1,dot(sub(p,a),v)/L2)),q=add(a,mul(v,t)),d=len(sub(p,q));if(d<ld){ld=d;line=q}}}
 return best?{p:best,k:'pt'}:line?{p:line,k:'line'}:null}

/* ---------- Bedienung im Plan ---------- */
function down(e,p){
 if(C.tool!=='unterlage'||C.viewMode!=='plan'||e.button!==0)return false;
 const u=cur();
 if(mode){if(!u)return true;const tol=10/C.pv.s;
  let q=p;if(mode==='move'&&pts.length===1){const s=C.snapPoint(p,{ends:true,faces:true});q=s.kind?s.p:p}else{const s=ulSnap(p,tol,u.id);if(s)q=s.p}
  pts.push([...q]);
  if(mode==='mass'&&pts.length===2){panel();setTimeout(()=>{const i=document.querySelector('#ul_len');if(i){i.focus();i.select()}},30)}
  if(mode==='move'&&pts.length===2){const d=sub(pts[1],pts[0]);u.t=add(u.t,d);if(det&&det.uid===u.id)shiftDet(d);save();C.say('Unterlage verschoben.');mode=null;pts=[];panel()}/* mod:unterlage2 Korrektur geht auch gesperrt */
  if(mode==='rot'&&pts.length===2){const d=sub(pts[1],pts[0]);if(len(d)<1e-6){pts.pop();return true}const a=Math.atan2(d[1],d[0]),tg=Math.round(a/(Math.PI/2))*(Math.PI/2),da=tg-a;rotAbout(u,pts[0],da);save();
   C.say(Math.abs(da)<1e-6?'Die Linie ist schon rechtwinklig.':`Unterlage um ${(da*180/Math.PI).toFixed(2)}° gedreht – die Linie liegt jetzt ${Math.abs(Math.sin(tg))>.5?'senkrecht':'waagrecht'}.`);mode=null;pts=[];panel();if(Math.abs(da)>1e-6)nachKorr(u)}
  C.renderPlan();return true}
 // ohne Modus: aktive Unterlage ziehen (wenn nicht gesperrt)
 if(u&&u.vis){const b=modelBox(u);if(p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3]){if(u.lock)return false;/* mod:unterlage2 gesperrt: Klick geht an den Plan, Korrektur über Rechtsklick */drag={p0:p,t0:[...u.t],moved:false};C.svg.setPointerCapture(e.pointerId);return true}}
 return false}
function rotAbout(u,c,da){const cs=Math.cos(da),sn=Math.sin(da),d=sub(u.t,c);u.t=add(c,[cs*d[0]-sn*d[1],sn*d[0]+cs*d[1]]);u.r+=da}
function move(e,p){if(C.tool!=='unterlage')return false;mpos=p;
 if(drag){const u=cur();if(!u)return true;u.t=add(drag.t0,sub(p,drag.p0));drag.moved=true;C.renderPlan();return true}
 if(mode){const u=cur();const tol=10/C.pv.s;let q=p;if(mode==='move'&&pts.length===1){const s=C.snapPoint(p,{ends:true,faces:true});if(s.kind)q=s.p}else if(u){const s=ulSnap(p,tol,u.id);if(s)q=s.p}mpos=q;C.renderPlan();return true}
 return false}
function up(e){if(drag){const d=drag;drag=null;if(d.moved){const u=cur();if(u&&det&&det.uid===u.id)shiftDet(sub(u.t,d.t0));save();C.say('Unterlage verschoben.')}C.renderPlan();return true}return false}
function keys(e,k){if(C.tool!=='unterlage')return false;if(k==='escape'&&(mode||det)){if(mode){mode=null;pts=[]}else det=null;panel();C.renderPlan();return true}return false}

/* ---------- Seitenfeld ---------- */
let box=null;
function panel(){
 if(!box){box=document.createElement('div');box.id='ulp';document.querySelector('#plan').appendChild(box);
  const st=document.createElement('style');st.textContent=`#ulp{position:absolute;top:10px;left:10px;width:272px;max-height:calc(100% - 60px);overflow:auto;background:#fff;border:1px solid var(--rand,#ddd);border-radius:12px;box-shadow:0 4px 18px #0001;padding:10px;z-index:4;font-size:12px;display:none}
#ulp h4{margin:0 0 6px;font-size:13px}#ulp .r{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0;align-items:center}#ulp button{font:inherit;padding:4px 7px;border:1px solid #ccd;border-radius:7px;background:#f7f8fa;cursor:pointer}
#ulp button.on{background:#dbe7ff;border-color:#3b6fb6}#ulp button.go{background:#1f6feb;color:#fff;border-color:#1f6feb}#ulp .u{border:1px solid #e4e6ea;border-radius:8px;padding:5px 6px;margin:4px 0;cursor:pointer}#ulp .u.on{border-color:#3b6fb6;background:#f3f7ff}
#ulp .ly{max-height:110px;overflow:auto;border:1px solid #eee;border-radius:6px;padding:3px}#ulp .ly label{display:block;white-space:nowrap}#ulp small{color:#667}#ulp .warn{color:#b35c00}#ulp input[type=number]{width:70px}#ulp .det{background:#f8f9fb;border-radius:8px;padding:6px;margin-top:6px}#ulp .un{display:flex;align-items:center;gap:4px}#ulp .un b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ulp button.ic{padding:2px 4px;line-height:0;background:#fff;color:#667}#ulp button.ic:hover{color:#c92a2a;border-color:#e03131}#ulp button.kl{font-size:11px;padding:3px 7px;color:#445}#ulp details summary{cursor:pointer;color:#445}`;
  document.head.appendChild(st);
  const fi=document.createElement('input');fi.type='file';fi.id='ul_file';fi.accept='.dxf,.pdf,.png,.jpg,.jpeg,.gif,.webp,.dwg,.ifc,.rvt,.pln,.pgw,.jgw,.wld,image/*,application/pdf';fi.multiple=true;fi.style.display='none';fi.onchange=()=>{const fs=[...fi.files];fi.value='';mitWelt(fs)};document.body.appendChild(fi);
  box.addEventListener('click',onClick);box.addEventListener('change',onChange);box.addEventListener('input',onInput);
  box.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='ul_len'){e.preventDefault();applyLen()}});
 }
 const on=C.tool==='unterlage'&&C.viewMode==='plan';box.style.display=on?'block':'none';if(!on)return;
 const lv=C.M.cur,L=list(lv);if(act&&!L.some(u=>u.id===act))act=L.length?L[L.length-1].id:null;if(!act&&L.length)act=L[L.length-1].id;const u=cur();
 // mod:unterlage2 – schlank: Datei, Seite, Deckkraft (0 = aus), Papierkorb, Ergebnis mit «Übernehmen». Massstab, Verschieben,
 // Ausrichten, Sperren nur als Korrektur über Rechtsklick auf die Unterlage (mod/unterlage2.js).
 let h=`<h4>Unterlage · ${esc(C.lvOf(lv).name)}</h4><div class="r"><button data-u="laden" class="${L.length?'':'go'}">Datei laden …</button></div>`+(L.length?'':'<small>DXF, PDF, PNG oder JPG – oder Datei auf den Plan ziehen. Der Plan wird gesperrt und gleich erkannt.</small>')+(BUSY?`<div class="warn" id="ul_busy">${esc(BUSY)}</div>`:'');
 for(const x of L)h+=`<div class="u ${x.id===act?'on':''}" data-u="wahl" data-id="${x.id}"><div class="un"><b title="${esc(x.name)}">${esc(x.name)}</b><button data-u="del" data-id="${x.id}" class="ic" title="Unterlage löschen (erkannte Wände bleiben)" aria-label="Unterlage löschen"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg></button></div><small>${x.kind==='dxf'?'DXF':x.pages?'PDF':'Bild'}${x.msst&&x.cal&&x.calSrc!=='annahme'?' · 1:'+x.msst:''}${x.vis&&x.op>0?'':' · ausgeblendet'}${x.lock?' · gesperrt':''}</small></div>`;
 if(u){
  if(u.pages>1)h+=`<div class="r">Seite <select id="ul_pg">${Array.from({length:u.pages},(_,i)=>`<option value="${i+1}" ${u.page===i+1?'selected':''}>${i+1}</option>`).join('')}</select> <small>von ${u.pages}</small></div>`;
  const opv=u.vis?Math.round(u.op*100):0;h+=`<div class="r">Deckkraft <input type="range" id="ul_op" min="0" max="100" value="${opv}" style="width:120px" title="0 = ausgeblendet"> <small>${opv?opv+' %':'aus'}</small></div>`;
  if(!u.cal)h+='<div class="warn">Massstab unbekannt – Rechtsklick auf den Plan › «Massstab korrigieren».</div>';
  if(mode==='mass')h+=pts.length<2?`<div class="det"><b>Massstab korrigieren</b><br><small>Zwei Punkte mit bekannter Länge anklicken (${pts.length}/2). Esc bricht ab.</small></div>`:`<div class="det"><b>Massstab korrigieren</b><div class="r">Länge <input type="number" id="ul_len" step="0.01" value="${r2(len(sub(pts[1],pts[0])))}"> m <button data-u="len" class="go">OK</button></div></div>`;
  if(mode==='move')h+=`<div class="det"><b>Verschieben</b><br><small>${pts.length?'Zielpunkt im Plan anklicken (fängt auf Wände).':'Bezugspunkt auf der Unterlage anklicken.'} Esc bricht ab.</small></div>`;
  if(mode==='rot')h+=`<div class="det"><b>Ausrichten</b><br><small>Zwei Punkte auf einer Linie der Unterlage anklicken – die Linie wird waagrecht bzw. senkrecht. Esc bricht ab.</small></div>`;
  if(u.g3&&C.ul3)h+=C.ul3.panel(u);/* mod:unterlage3 */else if(u.kind==='dxf'&&u.dwg&&C.DWGIMP)h+=C.DWGIMP.panel(u);/* mod:dwgimport */else if(u.kind==='dxf'){h+=`<details style="margin-top:4px"><summary>Layer</summary><div class="ly">`+Object.entries(u.dxf.layers).sort().map(([k,l])=>`<label><input type="checkbox" data-lay="${esc(k)}" ${l.on?'checked':''}> ${esc(k)} <small>${l.n}</small></label>`).join('')+'</div></details>'}
  if(det&&det.uid===u.id){const c=cnt(),nr=(det.stamps||[]).filter(t=>t.fl).length;h+=`<div class="det"><b>Erkannt:</b> ${c.w} Wände (${c.aw} Aussen, ${c.iw} Innen), ${c.o} Öffnungen (${c.f} Fenster, ${c.t} Türen)${c.s?', '+c.s+' Treppen':''}${nr?`, ${nr} Raumnamen aus dem Plan`:''}`+(det.ki?' <small>· mit KI</small>':'')+
   (det.src==='bild'?`<div id="ul_info"><small>${(det.info||[]).map(esc).join('. ')}${c.un?`<br><span class="warn">${c.un} unsicher (rot gestrichelt) – nach dem Übernehmen mit «?» markiert.</span>`:''}</small></div>`:(det.dwg&&C.DWGIMP?C.DWGIMP.detHtml(det):/* mod:dwgimport */'')+`<div class="r">Aussenwände <select id="ul_aw">${Object.keys(C.WT).filter(k=>k.startsWith('AW')).map(k=>`<option value="${k}" ${OPT.aw===k?'selected':''}>${C.WT[k].kurz}</option>`).join('')}<option value="" ${!OPT.aw?'selected':''}>nach Stärke</option></select></div><div class="r">Innenwände <select id="ul_iw">${Object.keys(C.WT).filter(k=>!k.startsWith('AW')).map(k=>`<option value="${k}" ${OPT.iw===k?'selected':''}>${C.WT[k].kurz}</option>`).join('')}<option value="" ${!OPT.iw?'selected':''}>nach Stärke</option></select></div>`)+`<div class="r"><button data-u="ok" class="go">Übernehmen</button><button data-u="weg">Verwerfen</button></div><small>Orange = Aussenwand, blau = Innenwand, grün = Öffnung. Korrekturen: Rechtsklick auf den Plan.</small></div>`}
  if(!u.g3)/* mod:unterlage3 Geometerplan: keine Wanderkennung */h+=`<div class="r" style="margin-top:6px"><button data-u="erk" class="kl" title="Erkennt Wände, Türen und Fenster nochmals (z.B. nach dem Hinzoomen auf einen anderen Plan des Blatts).">${det&&det.uid===u.id?'Nochmals erkennen':'Wände erkennen'}</button></div>`;
 }
 if(box._h!==h){box.innerHTML=h;box._h=h}// nur neu aufbauen, wenn sich etwas ändert (sonst geht ein Klick verloren)
}
function cnt(){const w=det.walls;return{w:w.length,aw:w.filter(x=>x.ext).length,iw:w.filter(x=>!x.ext).length,un:w.filter(x=>x.pruef).length+det.open.filter(x=>x.pruef).length,s:(det.stairs||[]).length,o:det.open.length,f:det.open.filter(x=>x.kind==='fenster').length,t:det.open.filter(x=>x.kind==='tuer').length}}
function onClick(e){const b=e.target.closest('[data-u]');if(!b||b.disabled)return;const k=b.dataset.u,u=cur();
 if(k==='laden'){document.querySelector('#ul_file').click();return}
 if(k==='del'&&b.dataset.id){e.stopPropagation();const x=Object.values(UL).flat().find(q=>q.id===b.dataset.id);if(x){const L=list(x.lv);L.splice(L.indexOf(x),1);delete pdfDoc[x.id];idbDo('readwrite',st=>st.delete(x.id)).catch(()=>{});if(act===x.id)act=null;if(det&&det.uid===x.id)det=null;mode=null;pts=[];save();C.say('Unterlage gelöscht. Erkannte und übernommene Wände bleiben.')}panel();C.renderPlan();return}// mod:unterlage2 Papierkorb je Unterlage
 if(k==='wahl'){act=b.dataset.id;mode=null;pts=[];const w=cur();if(w&&w.vis)fitTo(w);/* mod:importe: gewählte Unterlage zeigen */panel();C.renderPlan();return}
 if(!u)return;
 if(k==='vis'){u.vis=!u.vis;save()}
 if(k==='lock'){u.lock=!u.lock;if(u.lock){mode=null;pts=[]}save();C.say(u.lock?'Unterlage gesperrt – sie lässt sich nicht mehr verschieben.':'Unterlage entsperrt.')}
 if(k==='del'){const L=list(u.lv);L.splice(L.indexOf(u),1);delete pdfDoc[u.id];idbDo('readwrite',st=>st.delete(u.id)).catch(()=>{});/* mod:importe */act=null;det=null;mode=null;pts=[];save();C.say('Unterlage gelöscht. Erkannte und übernommene Wände bleiben.')}
 if(k==='mass'||k==='move'||k==='rot'){mode=mode===k?null:k;pts=[];if(mode&&!u.vis)u.vis=true}
 if(k==='len'){applyLen();return}
 if(k==='erk'){erkennen(u).then(r=>{if(r)C.say(r);if(det&&(cnt().un||C.bzserver&&C.bzserver.aktiv()))mitKI(u,true)});return}/* mod:bzserver im BAUZENTRO liest die KI des Büros immer mit (Raumnamen, Türen) *//* ein Knopf: KI zieht sich bei unsicheren Stellen selbst zu (Christian 19.12.2026) */
 if(k==='msst'){msst(u,+b.dataset.m);return}
 if(k==='ki'){mitKI(u);return}
 if(k==='ok'){uebernehmen();return}
 if(k==='weg'){det=null;C.say('Erkennung verworfen.')}
 panel();C.renderPlan()}
function onChange(e){const t=e.target,u=cur();if(!u)return;
 if(t.dataset.lay!==undefined){u.dxf.layers[t.dataset.lay].on=t.checked;save();C.renderPlan();return}
 if(t.id==='ul_pg'){if(det&&det.uid===u.id)det=null;pdfPage(u,+t.value).then(ok=>{if(!ok)C.say('Die PDF-Datei ist nach dem Neuladen nicht mehr im Speicher – bitte nochmals laden.');save();panel();C.renderPlan();if(ok)auto(u).then(r=>r&&C.say(r))/* mod:unterlage2 neue Seite gleich erkennen */});return}
 if(t.id==='ul_ms'){const c=modelBox(u),m=[(c[0]+c[2])/2,(c[1]+c[3])/2],f=M2F(u,m);u.msst=+t.value;u.s=PT*u.msst/(u.pk||1);u.cal=true;u.calSrc='hand';const m2=F2M(u,f);u.t=add(u.t,sub(m,m2));save();C.renderPlan();return}
 if(t.id==='ul_rooms'){OPT.rooms=t.checked;return}
 if(t.id==='ul_aw'||t.id==='ul_iw'){OPT[t.id.slice(3)]=t.value||null;if(det)retype();panel();C.renderPlan()}}
function onInput(e){const t=e.target,u=cur();if(u&&t.id==='ul_op'){u.op=+t.value/100;u.vis=u.op>0;/* mod:unterlage2 Deckkraft 0 = ausgeblendet */save();C.renderPlan();const sm=t.parentElement&&t.parentElement.querySelector('small');if(sm)sm.textContent=u.op>0?Math.round(u.op*100)+' %':'aus'}}
function applyLen(){const u=cur(),i=document.querySelector('#ul_len');if(!u||pts.length<2||!i)return;const L=parseFloat(String(i.value).replace(',','.'));const d=len(sub(pts[1],pts[0]));
 if(!(L>0)||d<1e-6){C.say('Bitte eine Länge in Metern eingeben.');return}
 const f=L/d,c=pts[0];u.s*=f;u.t=add(c,mul(sub(u.t,c),f));u.cal=true;u.calSrc='hand';if(u.msst&&u.pk)u.msst=Math.round(u.s*u.pk/PT);mode=null;pts=[];save();panel();C.renderPlan();C.say(`Massstab gesetzt: die Strecke misst jetzt ${C.fm(L)} m.`);nachKorr(u)}

/* ---------- Erkennung ---------- */
const SKIP=/PUTZ|GLAS|FENSTER|WINDOW|T(U|UE|Ü)R|DOOR|TEXT|MASS|DIM|BEMASS|RAUM|ROOM|SCHRAFF|HATCH|MOEB|MÖB|FURN|ACHS|AXIS|RASTER|GRID/i;
const DOORL=/T(U|UE|Ü)R|DOOR/i,WINL=/FENSTER|WINDOW|GLAS/i;
const TMIN=.07,TMAX=.6;
// Stärke -> Wandtyp
function typeFor(t,ext,mat,src){if(ext)return OPT.aw||(src==='bild'?bTyp(t,true):mat==='beton'?'AW38':'AW36');return OPT.iw||(src==='bild'?bTyp(t,false):t<.11?'LW10':(mat==='beton'||t>=.16)?'IW20':'IW15')}
// Bestand aus Scan/PDF: Wand in der gemessenen Stärke (Rohmass auf den cm), Aussenwand als solche markiert (Vermassung)
function bTyp(t,ext){const cm=Math.max(6,Math.round(t*100)),k='B'+(ext?'A':'I')+cm;
 if(!C.WT[k])C.WT[k]={name:`Bestand ${ext?'Aussenwand':'Wand'} ${cm} cm (aus Plan erkannt)`,kurz:`${ext?'AW':'W'} ${cm} Bestand`,layers:[['mauer',cm/100]],putz:[0,0],aw:!!ext,bestand:1};return k}
function WTof(w){const T=C.WT[w.type];return{T:T?T.layers.reduce((s,l)=>s+l[1],0):w.t}}
function retype(){for(const w of det.walls)w.type=typeFor(w.t,w.ext,w.mat,w.src)}
// Rechteck-Darstellung einer Wand: Richtung u, Lage o (Ursprung), along [s0,s1], across [c0,c1] (in u/n-Koordinaten)
function band(a,b,c0,c1,info={}){const u=nrm(sub(b,a)),n=[-u[1],u[0]];return{u,n,o:a,s0:0,s1:len(sub(b,a)),c0,c1,...info}}
function rel(B,A){// B in Koordinaten von A
 const p=q=>[dot(sub(q,A.o),A.u),dot(sub(q,A.o),A.n)];const a=p(add(B.o,mul(B.u,B.s0))),b=p(add(B.o,mul(B.u,B.s1)));const cm=dot(sub(B.o,A.o),A.n);
 return{s0:Math.min(a[0],b[0]),s1:Math.max(a[0],b[0]),c0:cm+B.c0*Math.sign(dot(B.n,A.n)||1),c1:cm+B.c1*Math.sign(dot(B.n,A.n)||1),cm:(a[1]+b[1])/2}}
const par=(A,B,tol=.02)=>Math.abs(cr(A.u,B.u))<tol;
function stack(items){// gestapelte Schichten (Beton+Dämmung …) zu einer Wand vereinen
 const n=items.length,P=items.map((_,i)=>i),f=i=>P[i]===i?i:(P[i]=f(P[i]));
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const A=items[i],B=items[j];if(!par(A,B))continue;const r=rel(B,A);const c0=Math.min(r.c0,r.c1),c1=Math.max(r.c0,r.c1);
  const ov=Math.min(A.s1,r.s1)-Math.max(A.s0,r.s0),mn=Math.min(A.s1-A.s0,r.s1-r.s0);if(ov<.5*mn)continue;const gap=Math.max(c0-A.c1,A.c0-c1);if(gap>.03)continue;P[f(j)]=f(i)}
 const G={};items.forEach((x,i)=>{(G[f(i)]=G[f(i)]||[]).push(x)});
 return Object.values(G).map(g=>{const A=g.reduce((a,b)=>(b.s1-b.s0)>(a.s1-a.s0)?b:a);let s0=1e9,s1=-1e9,c0=1e9,c1=-1e9;const mats=new Set(),lays=new Set();
  for(const x of g){const r=x===A?{s0:A.s0,s1:A.s1,c0:A.c0,c1:A.c1}:rel(x,A);s0=Math.min(s0,r.s0);s1=Math.max(s1,r.s1);c0=Math.min(c0,r.c0,r.c1);c1=Math.max(c1,r.c0,r.c1);(x.mats||[]).forEach(m=>mats.add(m));(x.lays||[]).forEach(m=>lays.add(m))}
  const cm=(c0+c1)/2,a=add(add(A.o,mul(A.u,s0)),mul(A.n,cm)),b=add(add(A.o,mul(A.u,s1)),mul(A.n,cm));return{a,b,t:c1-c0,mats:[...mats],lays:[...lays]}})}
function matOf(l){return /BETON|CONC|STB|ST\.?B/i.test(l)?'beton':/D(A|AE|Ä)MM|ISO|INSUL|WD/i.test(l)?'daemm':/MAUER|BACK|BRICK|MW|ZIEGEL|KS/i.test(l)?'mauer':/LEICHT|GIPS|GK|DRY/i.test(l)?'leicht':''}
function fromDXF(u){
 const rects=[],segs=[],cover=[],evid=[];
 for(const e of u.dxf.ents){if(!u.dxf.layers[e.l].on||e.x)continue;const q=e.p.map(p=>F2M(u,p));
  if(DOORL.test(e.l)||e.a)evid.push({k:'tuer',p:q});else if(WINL.test(e.l))evid.push({k:'fenster',p:q});
  if(SKIP.test(e.l)||e.a)continue;
  let v=q.slice();if(e.c&&v.length>1&&len(sub(v[0],v[v.length-1]))<1e-4)v.pop();
  if(e.c&&v.length===4){const d=[0,1,2,3].map(i=>sub(v[(i+1)%4],v[i]));if(d.every((x,i)=>Math.abs(dot(nrm(x),nrm(d[(i+1)%4])))<.03)){
   const l0=len(d[0]),l1=len(d[1]),i0=l0>=l1?0:1,L=Math.max(l0,l1),T=Math.min(l0,l1),a=v[i0],b=v[i0+1],nn=nrm(d[i0+1]);
   const mid=mul(nn,T/2),A=add(a,mid),B=add(b,mid);const m=matOf(e.l);
   if(T>=.02&&T<=TMAX)(L>=1.3*T?rects:cover).push(band(A,B,-T/2,T/2,{mats:m?[m]:[],lays:[e.l]}));continue}}
  const n=e.c?v.length:v.length-1;for(let i=0;i<n;i++){const a=v[i],b=v[(i+1)%v.length];if(len(sub(b,a))>=.25)segs.push([a,b,e.l])}}
 // Linienpaare (ohne Layer-Wissen): parallele Linien im Abstand einer Wandstärke
 const pr=[];const S=segs.slice(0,3000).map(([a,b,l])=>({a,b,l,u:nrm(sub(b,a)),L:len(sub(b,a))}));
 for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const A=S[i],B=S[j];if(Math.abs(cr(A.u,B.u))>.017)continue;const n=[-A.u[1],A.u[0]];const d=dot(sub(B.a,A.a),n);if(Math.abs(d)<TMIN||Math.abs(d)>TMAX)continue;
  const sb0=dot(sub(B.a,A.a),A.u),sb1=dot(sub(B.b,A.a),A.u),s0=Math.max(0,Math.min(sb0,sb1)),s1=Math.min(A.L,Math.max(sb0,sb1));if(s1-s0<Math.max(.3,Math.abs(d)))continue;
  const m=[matOf(A.l),matOf(B.l)].filter(Boolean);pr.push(band(add(A.a,mul(A.u,s0)),add(A.a,mul(A.u,s1)),Math.min(0,d),Math.max(0,d),{mats:m,lays:[A.l,B.l]}))}
 // nur die engsten Paare behalten (drei Linien = eine Wand, nicht drei)
 const all=stack(rects.concat(pr));
 return{c:all,cover:cover.map(x=>({a:add(x.o,mul(x.n,(x.c0+x.c1)/2)),b:add(add(x.o,mul(x.u,x.s1)),mul(x.n,(x.c0+x.c1)/2)),t:x.c1-x.c0})),evid,texts:u.dxf.ents.filter(e=>e.x&&u.dxf.layers[e.l].on).map(e=>({x:e.x,p:F2M(u,e.p[0])}))}}
async function fromImg(u){
 const im=await imgOf(u._url||u.img.src);const mpp=u.s;// Meter je Bildpunkt
 const k=Math.min(1,mpp/.015,4000/Math.max(u.img.w,u.img.h));const W=Math.max(1,Math.round(u.img.w*k)),H=Math.max(1,Math.round(u.img.h*k));
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(im,0,0,W,H);
 const D=g.getImageData(0,0,W,H).data;let dk=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const l=.299*D[i*4]+.587*D[i*4+1]+.114*D[i*4+2];dk[i]=l<110?1:0}
 const m=mpp/k;// Meter je Rechenpunkt
 const rC=Math.max(1,Math.round(.02/m));dk=erode(dilate(dk,W,H,rC),W,H,rC);// kleine Lücken in Schraffuren schliessen
 const out=[];const P=(x,y)=>F2M(u,[x/k,-y/k]);
 const run=(get,A,B,hor)=>{// A = Länge der Zeile, B = Anzahl Zeilen
  const minR=Math.max(3,Math.round(.25/m)),tol=Math.max(2,Math.round(.06/m)),tmin=Math.max(2,Math.round(TMIN/m)),tmax=Math.round(TMAX/m);let act=[];
  for(let y=0;y<=B;y++){const rs=[];if(y<B){let x=0;while(x<A){if(get(x,y)){const x0=x;while(x<A&&get(x,y))x++;if(x-x0>=minR)rs.push([x0,x])}else x++}}
   const nx=[];for(const r of rs){const i=act.findIndex(b=>Math.abs(b.x0-r[0])<=tol&&Math.abs(b.x1-r[1])<=tol);if(i>=0){const b=act.splice(i,1)[0];b.y1=y+1;nx.push(b)}else nx.push({x0:r[0],x1:r[1],y0:y,y1:y+1})}
   for(const b of act){const h=b.y1-b.y0;if(h>=tmin&&h<=tmax&&(b.x1-b.x0)>h){const yc=(b.y0+b.y1)/2;out.push(hor?{a:P(b.x0,yc),b:P(b.x1,yc),t:h*m}:{a:P(yc,b.x0),b:P(yc,b.x1),t:h*m})}}
   act=nx}};
 run((x,y)=>dk[y*W+x],W,H,true);run((x,y)=>dk[x*W+y],H,W,false);
 // eng nebeneinander liegende Balken (Schichten, weisse Trennlinie) zu einer Wand vereinen
 return{c:stack(out.map(w=>band(w.a,w.b,-w.t/2,w.t/2,{mats:[],lays:[]}))),cover:[],evid:[],texts:[]}}
function dilate(a,W,H,r){const b=new Uint8Array(W*H),c=new Uint8Array(W*H);for(let y=0;y<H;y++){let n=0;for(let x=-r;x<W+r;x++){if(x+r<W&&x+r>=0)n+=a[y*W+x+r];if(x-r-1>=0&&x-r-1<W)n-=a[y*W+x-r-1];if(x>=0&&x<W)b[y*W+x]=n>0?1:0}}
 for(let x=0;x<W;x++){let n=0;for(let y=-r;y<H+r;y++){if(y+r<H&&y+r>=0)n+=b[(y+r)*W+x];if(y-r-1>=0&&y-r-1<H)n-=b[(y-r-1)*W+x];if(y>=0&&y<H)c[y*W+x]=n>0?1:0}}return c}
function erode(a,W,H,r){const inv=new Uint8Array(W*H);for(let i=0;i<W*H;i++)inv[i]=a[i]?0:1;const d=dilate(inv,W,H,r);for(let i=0;i<W*H;i++)d[i]=d[i]?0:1;return d}

// gemeinsame Nachbearbeitung: Stücke in einer Flucht vereinen (Lücken = Öffnungen), Enden an Querwände führen
function refine(R){
 let W=R.c.filter(w=>w.t>=TMIN&&w.t<=TMAX&&len(sub(w.b,w.a))>=.2).map(w=>({...w}));const ops=[];
 const U=w=>nrm(sub(w.b,w.a)),inW=(p,w,ex=.02)=>{const u=U(w),L=len(sub(w.b,w.a)),r=sub(p,w.a),s=dot(r,u);return s>-ex&&s<L+ex&&Math.abs(cr(u,r))<=w.t/2+ex};
 const covered=(p,skip)=>W.some(w=>!skip.includes(w)&&inW(p,w))||R.cover.some(w=>inW(p,w));
 const merge=()=>{let ch=true;while(ch){ch=false;
  outer:for(let i=0;i<W.length;i++)for(let j=i+1;j<W.length;j++){const A=W[i],B=W[j],u=U(A);if(Math.abs(cr(u,U(B)))>.02)continue;
   const n=[-u[1],u[0]],oa=dot(sub(B.a,A.a),n),ob=dot(sub(B.b,A.a),n);if(Math.abs(oa)>.04||Math.abs(ob)>.04)continue;if(Math.abs(A.t-B.t)>.045&&!(Math.abs(oa)<.01))continue;
   const LA=len(sub(A.b,A.a)),s0=Math.min(dot(sub(B.a,A.a),u),dot(sub(B.b,A.a),u)),s1=Math.max(dot(sub(B.a,A.a),u),dot(sub(B.b,A.a),u));
   const g0=s1<0?s1:LA,g1=s1<0?0:s0,gap=g1-g0;if(gap>6)continue;
   if(gap>.05){const off0=(oa+ob)/4,c=add(add(A.a,mul(u,(g0+g1)/2)),mul(n,off0));
    // Fenster-/Türlinien in der Lücke: je Gruppe eine Öffnung (auch mehrere Fenster nebeneinander)
    const iv=[];for(const e of R.evid){let lo=1e9,hi=-1e9;for(const q of e.p){const r=sub(q,A.a),ss=dot(r,u),dd=dot(r,n)-off0;if(Math.abs(dd)<=Math.max(A.t,B.t)/2+.2&&ss>g0-.05&&ss<g1+.05){lo=Math.min(lo,ss);hi=Math.max(hi,ss)}}if(hi>lo)iv.push([Math.max(g0,lo),Math.min(g1,hi),e.k])}
    iv.sort((x,y)=>x[0]-y[0]);const gr=[];for(const v of iv){const l=gr[gr.length-1];if(l&&v[0]<l[1]-.02){l[1]=Math.max(l[1],v[1]);if(v[2]==='tuer')l[2]='tuer'}else gr.push([...v])}
    const ok=gr.filter(v=>v[1]-v[0]>=.4);
    if(ok.length){for(const v of ok){const wd=(v[2]==='tuer'||ok.length===1)&&gap<3.2?gap:v[1]-v[0],m=ok.length===1&&gap<3.2?(g0+g1)/2:(v[0]+v[1])/2;ops.push({c:add(add(A.a,mul(u,m)),mul(n,off0)),wd,t:Math.max(A.t,B.t),kind:v[2]})}}
    else if(gap>(Math.min(A.t,B.t)>=.25?6:3.2))continue;// Aussenwand: auch lange Fensterbänder
    else if(!covered(c,[A,B])){if(gap>=.5)ops.push({c,wd:gap,t:Math.max(A.t,B.t)});else continue}}
   const lo=Math.min(0,s0),hi=Math.max(LA,s1),off=(oa+ob)/4,a=add(add(A.a,mul(u,lo)),mul(n,off)),b=add(add(A.a,mul(u,hi)),mul(n,off));
   const LB=s1-s0;W[i]={a,b,t:LA>=LB?A.t:B.t,mats:[...new Set([...(A.mats||[]),...(B.mats||[])])],lays:[...new Set([...(A.lays||[]),...(B.lays||[])])]};W.splice(j,1);ch=true;break outer}}};
 merge();
 // Enden an Querwände (Achse) führen
 for(const w of W)for(const k of ['a','b']){const P=w[k],o=k==='a'?mul(U(w),-1):U(w);let best=null;
  for(const v of W){if(v===w)continue;const uv=U(v);if(Math.abs(cr(o,uv))<.7)continue;const n=[-uv[1],uv[0]];const den=dot(o,n);if(Math.abs(den)<1e-9)continue;const dlt=dot(sub(v.a,P),n)/den,X=add(P,mul(o,dlt));
   const Lv=len(sub(v.b,v.a)),sv=dot(sub(X,v.a),uv);if(sv<-(w.t/2+.15)||sv>Lv+w.t/2+.15)continue;const face=dlt-v.t/2;
   if(dlt>=-(v.t/2+.03)&&face<=.15){if(!best||Math.abs(dlt)<Math.abs(best.d))best={d:dlt,X,v,gap:0}}
   else if(face>=.55&&face<=1.6&&!best){const c=add(P,mul(o,face/2));if(!covered(c,[w,v]))best={d:dlt,X,v,gap:face,c}}}
  if(best){if(best.gap){ops.push({c:best.c,wd:best.gap,t:w.t})}w[k]=best.X}}
 merge();
 // Aussenwand auch, wenn auf einer Seite keine Wand mehr kommt (Hülle), ab 20 cm
 const hull=w=>{const u=U(w),n=[-u[1],u[0]],m=mul(add(w.a,w.b),.5);return[n,mul(n,-1)].some(d=>!W.some(v=>{if(v===w)return false;const s=sub(v.b,v.a),den=cr(d,s);if(Math.abs(den)<1e-9)return false;const t=cr(sub(v.a,m),s)/den,q=cr(sub(v.a,m),d)/den;return t>w.t/2&&q>=0&&q<=1}))};
 // Typ, Aussen/Innen
 const walls=W.filter(w=>len(sub(w.b,w.a))>=Math.max(.3,w.t)).map(w=>{const mat=(w.mats||[]).includes('beton')?'beton':(w.mats||[]).includes('mauer')?'mauer':'';const inst=(w.lays||[]).some(l=>/INSTALL|VORW/i.test(l)),ext=(w.mats||[]).includes('daemm')||(!inst&&(w.t>=.27||(w.t>=.2&&hull(w))));return{a:w.a.map(r3),b:w.b.map(r3),t:Math.round(w.t*1000)/1000,mat,ext,type:typeFor(w.t,ext,mat),lays:w.lays||[]}});
 // Öffnungen der nächstgelegenen Wand zuordnen
 const open=[];for(const p of ops){let bi=-1,bd=1e9,bt=0;walls.forEach((w,i)=>{const u=U(w),L=len(sub(w.b,w.a)),r=sub(p.c,w.a),s=dot(r,u),d=Math.abs(cr(u,r));if(s>0&&s<L&&d<w.t/2+.08&&d<bd){bd=d;bi=i;bt=s}});
  if(bi<0)continue;const w=walls[bi];const ev=R.evid.filter(e=>e.p.some(q=>len(sub(q,p.c))<p.wd/2+.4));const kind=p.kind?p.kind:ev.some(e=>e.k==='tuer')?'tuer':ev.some(e=>e.k==='fenster')?'fenster':w.ext?'fenster':'tuer';
  if(open.some(o=>o.wi===bi&&Math.abs(o.t-bt)<.1))continue;open.push({wi:bi,t:bt,wd:Math.round(p.wd*100)/100,kind})}
 return{walls,open}}
const r3=x=>Math.round(x*1000)/1000;

/* ---------- Scan, Bild, PDF: neue Erkennung (mod/erkennung.js) ----------
   Christian 14.12.2026: «Pläne einlesen. Wände, Türen, Fenster etc. erkennen und zeichnen, vermassen und dann allenfalls
   noch durch uns korrigieren.» Gelesen wird der sichtbare Ausschnitt (bei PDF neu in hoher Auflösung gezeichnet), der
   Massstab kommt aus dem PDF-Text («M 1:100»), sonst aus den Wandstärken; Unsicheres wird zum Prüfen markiert. */
const UNSICHER=.7;
// sichtbarer Ausschnitt der Unterlage in Punkten des gespeicherten Bilds [x0,y0,x1,y1]
function sichtBox(u){const sv=C.svg,W=sv.clientWidth||800,H=sv.clientHeight||600,P=box&&box.style.display!=='none'?290:0;
 const q=[[P,0],[W,0],[W,H],[P,H]].map(s=>{const f=M2F(u,C.S2W(s[0],s[1]));return[f[0],-f[1]]});
 let b=[Math.max(0,Math.min(...q.map(p=>p[0]))),Math.max(0,Math.min(...q.map(p=>p[1]))),Math.min(u.img.w,Math.max(...q.map(p=>p[0]))),Math.min(u.img.h,Math.max(...q.map(p=>p[1])))];
 if(b[2]-b[0]<60||b[3]-b[1]<60)b=[0,0,u.img.w,u.img.h];return b.map(Math.round)}
const canvasOf=(W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,W,H);return{c,g}};
async function raster(u){const b=sichtBox(u),doc=pdfDoc[u.id];
 if(doc&&u.pk){const pg=await doc.getPage(u.page||1),bw=(b[2]-b[0])/u.pk,bh=(b[3]-b[1])/u.pk;// Ausschnitt in pt
  const msst=u.calSrc!=='annahme'?u.msst:null;// Ziel ~9 mm je Punkt, höchstens 5000 Punkte und 22 Mio. Punkte
  let ks=msst?PT*msst/.009:4;ks=Math.max(Math.min(ks,8,5000/Math.max(bw,bh),Math.sqrt(2.2e7/(bw*bh))),Math.min(u.pk,5000/Math.max(bw,bh)));
  const W=Math.max(1,Math.round(bw*ks)),H=Math.max(1,Math.round(bh*ks)),{c,g}=canvasOf(W,H);
  const vp=pg.getViewport({scale:ks,offsetX:-b[0]/u.pk*ks,offsetY:-b[1]/u.pk*ks});await pg.render({canvasContext:g,viewport:vp}).promise;
  return{px:g.getImageData(0,0,W,H).data,w:W,h:H,b,r:ks/u.pk,dpi:72*ks}}
 const im=await imgOf(u._url||u.img.src),W=b[2]-b[0],H=b[3]-b[1],{g}=canvasOf(W,H);g.drawImage(im,b[0],b[1],W,H,0,0,W,H);
 return{px:g.getImageData(0,0,W,H).data,w:W,h:H,b,r:1,dpi:u.dpi||null}}
// Massstab der Unterlage ändern, Bildmitte bleibt am Ort
function setS(u,s,c){const f=M2F(u,c);u.s=s;u.t=add(u.t,sub(c,F2M(u,f)))}
// liegt auf einer Seite der Wand keine Wand mehr (Gebäudehülle)?
function hullOf(W,w){const u=nrm(sub(w.b,w.a)),n=[-u[1],u[0]],m=mul(add(w.a,w.b),.5);return[n,mul(n,-1)].some(d=>!W.some(v=>{if(v===w)return false;const s=sub(v.b,v.a),den=cr(d,s);if(Math.abs(den)<1e-9)return false;const t=cr(sub(v.a,m),s)/den,q=cr(sub(v.a,m),d)/den;return t>w.t/2&&q>=0&&q<=1}))}
async function erkennenBild(u){const t0=Date.now();
 busy('Lese den Plan …');await new Promise(r=>setTimeout(r,30));
 let R,ras;try{ras=await raster(u)}catch(e){busy();return 'Der Plan liess sich nicht lesen ('+esc(String(e&&e.message||e).slice(0,80))+').'}
 const known=u.cal&&u.calSrc!=='annahme';let mpp=known?u.s/ras.r:null;
 busy(`Erkenne Wände, Türen und Fenster (${ras.w}×${ras.h} Punkte) …`);await new Promise(r=>setTimeout(r,30));
 const AB=C.ul3&&C.ul3.ausBild||((...a)=>BZERK.ausBild(...a));/* mod:unterlage3 Erkennung im Worker, Seite bleibt bedienbar */R=await AB(null,ras.w,ras.h,{rgba:ras.px,ch:4,mpp,dpi:ras.dpi});
 // PDF ohne Massstabstext: die angenommenen 1:100 nur nehmen, wenn die Wandstärken keinen Normmassstab ergeben
 if(!R.mpp&&u.calSrc==='annahme'){mpp=u.s/ras.r;R=await AB(null,ras.w,ras.h,{rgba:ras.px,ch:4,mpp,dpi:ras.dpi});R.msg.push('Massstab 1:'+u.msst+' angenommen.')}
 busy();
 if(!R.mpp){return R.msg.join(' ')}
 const c0=F2M(u,[(ras.b[0]+ras.b[2])/2,-(ras.b[1]+ras.b[3])/2]);
 let msInfo='';
 if(R.scale){setS(u,R.scale.mpp*ras.r,c0);u.cal=true;u.calSrc=R.scale.msst?'auto':'schaetz';if(R.scale.msst){u.msst=R.scale.msst;u.kopie=R.scale.kopie}save();
  msInfo=R.scale.msst?`Massstab 1:${R.scale.msst}${R.scale.kopie!==1?' (Kopie '+Math.round(R.scale.kopie*100)+' %)':''} aus den Wandstärken erkannt`:'Massstab nur geschätzt – bitte mit «Massstab» an einem bekannten Mass prüfen'}
 else if(u.calSrc==='text')msInfo=`Massstab 1:${u.msst} aus dem Plan gelesen`;
 const mp=u.s/ras.r;// Meter je Rasterpunkt
 const toM=p=>F2M(u,[ras.b[0]+p[0]/ras.r,-(ras.b[1]+p[1]/ras.r)]);
 // nur den Plan in der Mitte des Ausschnitts (ein Blatt hat oft mehrere Pläne, Plankopf, Legende)
 const cx=ras.w/2,cy=ras.h/2,G=R.groups||[];let grp=G.find(g=>cx>=g.bb[0]&&cx<=g.bb[2]&&cy>=g.bb[1]&&cy<=g.bb[3])||G[0]||null;
 const mg=.4/mp,inG=p=>!grp||(p[0]>=grp.bb[0]-mg&&p[0]<=grp.bb[2]+mg&&p[1]>=grp.bb[1]-mg&&p[1]<=grp.bb[3]+mg);
 const idx=new Map(),walls=[];
 R.walls.forEach((w,i)=>{if(!inG(w.a)||!inG(w.b))return;const a=toM(w.a),b=toM(w.b),t=w.t*mp;if(len(sub(b,a))<Math.max(.3,t))return;idx.set(i,walls.length);
  walls.push({a:a.map(r3),b:b.map(r3),t:Math.round(t*1000)/1000,mat:'',src:'bild',conf:w.conf,art:w.art,lays:[],pruef:w.conf<UNSICHER?'Wand unsicher erkannt (Stärke, Lage)':''})});
 for(const w of walls){w.ext=w.t>=.27||(w.t>=.18&&hullOf(walls,w));w.type=typeFor(w.t,w.ext,w.mat,'bild')}
 const open=[];for(const o of R.open){const wi=idx.get(o.wi);if(wi===undefined)continue;const W=walls[wi];
  const q={wi,t:Math.round(o.t*mp*100)/100,wd:Math.round(o.wd*mp*100)/100,kind:o.kind,conf:o.conf};if(o.art)q.art=o.art;
  if(o.hp){q.hp=toM(o.hp);q.sp=toM(o.sp);q.dbl=o.dbl}
  if(o.front)q.front=1;// mod:erkennung Feld einer Fensterfront
  q.pruef=o.art==='durchbruch'?'Durchbruch oder Tür ohne Bogen – prüfen':o.conf<UNSICHER?(o.kind==='fenster'?'Fenster unsicher erkannt':'Tür unsicher erkannt'):'';
  if(q.t>0&&q.t<len(sub(W.b,W.a)))open.push(q)}
 const stairs=(R.stairs||[]).filter(s=>s.p.every(inG)).map(s=>{const q={p:s.p.map(toM),g:s.g*mp,n:s.n,conf:s.conf,typ:s.typ||'gerade'};if(s.runs){q.runs=s.runs.map(r=>r.map(toM));q.rn=s.rn;q.pod=s.pod}return q});// mod:erkennung zweiläufig
 const texts=(u._texts||[]).map(t=>({x:t.x,p:F2M(u,[t.ip[0],-t.ip[1]])}));
 const stamps=u._stamps?u._stamps.map(t=>({...t,p:F2M(u,[t.ip[0],-t.ip[1]])})):null;// mod:unterlage2
 det={lv:u.lv,uid:u.id,walls,open,stairs,texts,stamps,src:'bild',info:[msInfo,...R.msg.filter(m=>!/^Massstab/.test(m))].filter(Boolean),ms:Date.now()-t0,mehr:Math.max(0,G.length-1)};
 panel();C.renderPlan();
 const c=cnt();if(!c.w)return 'Keine Wände gefunden. Ist der Plan im Bild (hinzoomen) und der Massstab richtig?';
 const nU=stairs.filter(x=>x.typ==='U').length;
 return `Erkannt: ${c.w} Wände (${c.aw} Aussen-, ${c.iw} Innenwände), ${c.t} Türen, ${c.f} Fenster${c.s?', '+c.s+(c.s>1?' Treppen':' Treppe')+(nU?' ('+(nU>1?nU+' ':'')+'zweiläufig)':''):''}. ${msInfo?msInfo+'. ':''}`+(c.un?`${c.un} Stellen sind rot gestrichelt (unsicher). `:'')+(det.mehr?`Auf dem Blatt sind noch ${det.mehr} weitere Pläne – hinzoomen und nochmals erkennen. `:'')+'Prüfen, dann «Übernehmen».'}

async function erkennen(u){
 if(!u)return 'Zuerst eine Unterlage laden.';
 if(u.dwg&&C.DWGIMP)return C.DWGIMP.erkennen(u);// mod:dwgimport
 if(u.kind==='img'&&globalThis.BZERK)return erkennenBild(u);
 if(!u.cal&&u.kind==='img')return 'Zuerst den Massstab setzen («Massstab», zwei Punkte, Länge) – sonst stimmen die Wandstärken nicht.';
 C.say('Suche Wände …');
 const R=u.kind==='dxf'?fromDXF(u):await fromImg(u);
 const r=refine(R);det={lv:u.lv,uid:u.id,walls:r.walls,open:r.open,texts:R.texts||[],src:u.kind};panel();C.renderPlan();
 const c=cnt();if(!c.w)return 'Keine Wände gefunden. '+(u.kind==='dxf'?'Sind die Wand-Layer eingeschaltet?':'Ist der Massstab richtig gesetzt und sind die Wände dunkel gefüllt?');
 return `Erkannt: ${c.w} Wände (${c.aw} Aussen-, ${c.iw} Innenwände) und ${c.o} Öffnungen – farbig in der Vorschau. Prüfen, dann «Übernehmen».`}

function uebernehmen(){
 if(!det)return 'Noch nichts erkannt.';
 if(det.dwg&&C.DWGIMP){const d=det;det=null;const m=C.DWGIMP.uebernehmen(d);panel();return m}// mod:dwgimport
 const lv=det.lv;if(C.M.cur!==lv)C.setLevel(lv);const made=[],B=det.src==='bild';
 // Bestand: eigene Wandtypen im Modell ablegen (bleiben nach dem Neuladen), Bauteile als Bestand, Unsicheres markiert
 if(B){const M=C.M;M.wtImport=M.wtImport||{};for(const w of det.walls)if(/^B[AI]\d/.test(w.type))M.wtImport[w.type]=C.WT[w.type]}
 let nd=0;const alt=C.M.walls.filter(x=>x.lv===lv);for(const w of det.walls){if(alt.length&&doppelt(w,lv,alt)){made.push(null);nd++;continue}/* mod:unterlage2 schon im Modell */const x=C.addWall(lv,w.a,w.b,w.type);if(x&&B){x.ph='b';if(w.pruef)x.pruef=w.pruef}made.push(x)}
 let no=0;for(const o of det.open){const w=made[o.wi];if(!w)continue;const d=det.walls[o.wi];const u=nrm(sub(d.b,d.a)),c=add(d.a,mul(u,o.t)),uw=nrm(sub(w.b,w.a)),t=dot(sub(c,w.a),uw);
  const L=o.kind==='fenster'?C.FTPL:C.TTPL;const tp=L.reduce((a,b)=>Math.abs(b.w-o.wd)<Math.abs(a.w-o.wd)?b:a);
  const ex={w:o.wd};if(o.kind==='fenster'&&o.wd>=2.4){ex.h=2.3;ex.sill=0}if(o.kind==='tuer'){ex.h=tp.h}
  if(o.art==='durchbruch'){ex.art='durchbruch';ex.h=2.1}
  // Anschlag und Aufschlag aus dem erkannten Türbogen: Drehpunkt-Seite entlang der Wand, Blatt auf der Seite des Bogens
  if(o.hp&&!o.dbl){ex.hinge=dot(sub(o.hp,c),uw)<0?'l':'r';ex.swing=dot(sub(o.sp,c),[-uw[1],uw[0]])>0?'in':'out'}
  if(B)ex.ph='b';if(o.pruef)ex.pruef=o.pruef;
  let r=C.placeOpening(w,o.kind,tp.id,t,ex);if(r.err&&o.wd>.6){ex.w=Math.round((o.wd-.22)*100)/100;r=C.placeOpening(w,o.kind,tp.id,t,ex)}if(!r.err)no++}// direkt aneinander: etwas schmaler, damit ein Pfosten bleibt
 let ns=0;for(const s of det.stairs||[]){if(s.typ==='U'&&s.runs){const st=stairU(lv,s);if(st){if(B)st.ph='b';C.M.stairs.push(st);ns++}continue}const e1=sub(s.p[1],s.p[0]),e2=sub(s.p[2],s.p[1]),lg=len(e1)>=len(e2);const a=lg?mul(add(s.p[0],s.p[3]),.5):mul(add(s.p[0],s.p[1]),.5),b=lg?mul(add(s.p[1],s.p[2]),.5):mul(add(s.p[3],s.p[2]),.5);
  const st=C.mkStair(lv,a,b,Math.round((lg?len(e2):len(e1))*100)/100);if(s.g>=.2&&s.g<=.35)st.g=Math.round(s.g*100)/100;st.ph='b';st.pruef='Treppe erkannt – Laufrichtung und Steigungen prüfen';C.M.stairs.push(st);ns++}
 let nr=0;if(OPT.rooms)nr=rooms(lv,det.texts||[],det.stamps,det.src);
 if(B&&nr)C.innenmasse(lv);// Innenmasse je Raum; die Aussenmasse (Ketten) kommen von selbst an den Aussenwänden
 if(B){const e=C.extents(lv);if(e){const sv=C.svg,P=290,W=Math.max(200,(sv.clientWidth||800)-P),H=sv.clientHeight||600;C.pv.s=Math.min(W/(e[2]-e[0]+3),H/(e[3]-e[1]+3));C.pv.cx=(e[0]+e[2])/2-P/2/C.pv.s;C.pv.cy=(e[1]+e[3])/2}}
 const nw=made.filter(Boolean).length,np=B?C.M.walls.concat(C.M.open,C.M.stairs).filter(e=>e.pruef).length:0;det=null;C.commit();panel();
 const m=`${nw} Wände, ${no} Öffnungen${ns?', '+ns+' Treppen':''}${OPT.rooms?' und '+nr+' Räume':''} übernommen`+(B?' (als Bestand, mit Vermassung)':'')+'. '+(nd?`${nd} Wände lagen schon im Modell und wurden nicht doppelt gesetzt. `:'')+(np?`${np} Stellen sind mit «?» zum Prüfen markiert (auch unter Prüfung). `:'')+'Alles normal bearbeitbar, Ctrl+Z macht es rückgängig.';C.say(m);return m}
// mod:erkennung – zweiläufige Treppe (Christian 19.12.2026: «Der Plan hat zum Beispiel eine zweiläufige Stege»): zwei Läufe
// nebeneinander mit Podest (180°-Wendung) als Treppe «Podest U» (mod/treppedach.js). Antritt am Ende ohne Podest; ob es dort
// hinauf oder hinunter geht, sieht man im Plan nicht sicher – darum zum Prüfen markiert.
function stairU(lv,s){const [L,R]=s.runs,m=(a,b)=>mul(add(a,b),.5),pod=s.pod?1:0;
 const near=pod?m(L[3],L[2]):m(L[0],L[1]),far=pod?m(L[0],L[1]):m(L[3],L[2]);// near = Podestseite
 const L1=len(sub(near,far));if(L1<.5)return null;const dir=nrm(sub(near,far)),nv=[-dir[1],dir[0]];
 const wL=len(sub(L[1],L[0])),wR=len(sub(R[1],R[0])),cL=m(L[0],L[2]),cR=m(R[0],R[2]),d=dot(sub(cR,cL),nv);
 const w=Math.round((wL+wR)/2*100)/100,au=Math.max(.02,Math.round((Math.abs(d)-(wL+wR)/2)*100)/100);
 const st=C.mkStair(lv,far,add(far,dir),w);if(s.g>=.2&&s.g<=.35)st.g=Math.round(s.g*100)/100;
 st.fx={form:'U',dr:d>0?'l':'r',au,n1:Math.max(2,(s.rn&&s.rn[0])||Math.round(s.n/2))};
 st.pruef='Zweiläufige Treppe erkannt – Laufrichtung (hinauf/hinunter) und Stufenzahl prüfen';return st}
// Räume per Zauberstab: Rechteck zwischen den nächsten Wandflächen, ohne neue Wände
function rooms(lv,texts,stamps,src){C.joints();const M=C.M,e=C.extents(lv);if(!e)return 0;let n=0;const st=.35;const uu=det&&det.uid?Object.values(UL).flat().find(q=>q.id===det.uid):null;
 for(let x=e[0]+st/2;x<e[2];x+=st)for(let y=e[1]+st/2;y<e[3];y+=st){const p=[x,y];if(M.rooms.some(r=>r.lv===lv&&C.inPoly(p,r.poly)))continue;if(C.wallAt(p,.03))continue;
  const b=rectAt(p,lv);if(!b)continue;const [x0,y0,x1,y1]=b;if(x1-x0<.8||y1-y0<.8||(x1-x0)*(y1-y0)<1.5)continue;
  if(M.rooms.some(r=>{if(r.lv!==lv)return false;const q=C.bbox(r.poly);return Math.min(q[2],x1)-Math.max(q[0],x0)>.05&&Math.min(q[3],y1)-Math.max(q[1],y0)>.05}))continue;
  const poly=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  // mod:unterlage2 – Name und Fläche aus dem Raumstempel des PDF; Scan ohne Text: Name leer (nicht «Zimmer n»)
  let name='',fl=null;const sx=stamps&&C.ul2?C.ul2.raumText(poly,stamps):null;
  if(sx){name=sx.name.slice(0,30);fl=sx.fl}else if(src!=='bild'||!stamps&&texts.length){const tx=texts.find(t=>C.inPoly(t.p,poly)&&(C.ul2?C.ul2.isName(t.x):/[A-Za-zÄÖÜäöü]{3,}/.test(t.x.replace(/m2|m²/g,''))));if(tx)name=tx.x.slice(0,30)}
  const r={id:C.nid('R'),lv,name,nutz:'Wohnen',poly};if(fl)r.ulFl=fl;const lp=C.ul2&&uu?C.ul2.platz(r,uu):null;if(lp)r.lp=lp;M.rooms.push(r);n++}
 return n}
function rectAt(p,lv){const hit=[1e9,1e9,1e9,1e9],dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 for(const w of C.M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E)continue;const n=I.ly.length;
  for(const [b,li,side] of [[0,0,0],[n,n-1,1]]){const s0=E[0].lay[li][side],s1=E[1].lay[li][side],A=C.pt(I,s0,I.d[b]),B=C.pt(I,s1,I.d[b]),seg=sub(B,A);
   dirs.forEach((d,i)=>{const den=cr(d,seg);if(Math.abs(den)<1e-9)return;const t=cr(sub(A,p),seg)/den,uu=cr(sub(A,p),d)/den;if(t>0.01&&uu>=-1e-6&&uu<=1+1e-6&&t<hit[i])hit[i]=t})}}
 if(hit.some(h=>h>40))return null;return[p[0]-hit[1],p[1]-hit[3],p[0]+hit[0],p[1]+hit[2]]}

/* ---------- mit KI (nur in claude.ai: window.claude.use('sample')) ---------- */
async function mitKI(u,auto){
 if(!u)return;
 // mod:bzserver im BAUZENTRO (/cad): die KI des Büros über /api/plan-erkennung statt claude.ai
 if(u.kind==='img'&&C.bzserver&&C.bzserver.aktiv()&&await C.bzserver.erkennenUL(u,{raster,F2M,typeFor,erkennen,busy,cnt,getDet:()=>det,setDet:d=>{det=d;panel();C.renderPlan()}},auto))return;
 let sm=null;try{sm=window.claude&&window.claude.use?await window.claude.use('sample'):null}catch(e){sm=null}
 if(!det){const r=await erkennen(u);if(r)C.say(r)}
 if(!sm&&auto)return;
 if(!sm){C.say('Die KI-Prüfung geht nur, wenn die Seite in claude.ai offen ist. Die Erkennung ohne KI ist gemacht – farbig im Plan.');return}
 C.say(auto?'Einige Stellen sind unsicher – Claude prüft sie …':'Claude prüft die erkannten Wände …','Claude');
 // Die Schnittstelle nimmt Text: wir schicken die vermessene Erkennung (Achsen, Stärken, Lücken, Texte), kein Bild.
 const data={massstab:'Meter, Norden +y',waende:det.walls.map(w=>({a:w.a.map(r2),b:w.b.map(r2),dicke_cm:Math.round(w.t*100),aussen:w.ext})),
  oeffnungen:det.open.map(o=>({wand:o.wi,mitte_m:r2(o.t),breite_cm:Math.round(o.wd*100),art:o.kind})),texte:(det.texts||[]).slice(0,60).map(t=>({t:t.x,p:t.p.map(r2)})),
  layer:u.kind==='dxf'?Object.keys(u.dxf.layers):undefined};
 const q=`Du bist Bauzeichner in einem Schweizer Architekturbüro (Massivbau, SIA 400, Rohmass ohne Putz). Aus einem alten Grundriss wurden Wände automatisch erkannt (JSON unten). Bereinige das Ergebnis: doppelte oder falsche Wände entfernen, Wandenden an Ecken und T-Stössen auf die Achse der Querwand führen, fehlende kurze Wandstücke ergänzen, Öffnungen als Fenster (Aussenwand) oder Tür (Innenwand) einordnen, Räume mit Namen (aus den Texten) und einem Punkt im Raum angeben.
Antworte NUR mit JSON in dieser Form: {"waende":[{"a":[x,y],"b":[x,y],"dicke_cm":n,"aussen":true}],"oeffnungen":[{"wand":index,"mitte_m":n,"breite_cm":n,"art":"fenster"|"tuer"}],"raeume":[{"name":"…","x":n,"y":n}]}
Erkennung: ${JSON.stringify(data)}`;
 try{const r=await sm(q,{modelTier:'default',cache:false});const t=(r&&r.text)||'';const j=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));
  const walls=(j.waende||[]).filter(w=>w.a&&w.b).map(w=>{const tt=(+w.dicke_cm||15)/100,ext=!!w.aussen;return{a:w.a.map(Number),b:w.b.map(Number),t:tt,ext,mat:'',type:typeFor(tt,ext,''),lays:[]}});
  if(!walls.length)throw new Error('leer');
  const open=(j.oeffnungen||[]).filter(o=>walls[o.wand]).map(o=>({wi:+o.wand,t:+o.mitte_m,wd:(+o.breite_cm||90)/100,kind:o.art==='fenster'?'fenster':'tuer'}));
  const texts=(j.raeume||[]).map(r=>({x:String(r.name||''),p:[+r.x,+r.y]}));
  det={...det,walls,open,texts:texts.length?texts:det.texts,ki:true};panel();C.renderPlan();const c=cnt();C.say(`Claude: ${c.w} Wände, ${c.o} Öffnungen${texts.length?', '+texts.length+' Räume':''}. Prüfen, dann «Übernehmen».`,'Claude')}
 catch(e){C.say(e&&e.code==='not_granted'?'Claude ist für diese Seite nicht freigegeben – die Erkennung ohne KI bleibt.':'Claude hat keine brauchbare Antwort gegeben – die Erkennung ohne KI bleibt.','BAUZENTRO')}}

/* ---------- Befehle und Sprache ---------- */
function commands(s){
 if(/^(unterlage|plan|dxf|pdf|bild|scan)( laden| einlesen| importieren)?$/.test(s)||/^(alten plan|unterlage) (laden|einlesen)/.test(s)){C.setTool('unterlage');setTimeout(()=>document.querySelector('#ul_file').click(),0);return 'Datei wählen: DXF, PDF oder Bild. Du kannst sie auch direkt auf den Plan ziehen.'}
 const lvm=s.match(/^(?:nimm |nur |nimm nur |erkenne nur |nur im )+(?:das |im )?([a-z0-9.]+)$/);if(lvm){const id=C.M.levels.find(l=>l.id.toLowerCase()===lvm[1]||l.name.toLowerCase()===lvm[1]);if(id){C.setLevel(id.id);C.setTool('unterlage');const L=list(id.id);if(det&&det.lv!==id.id)det=null;panel();return L.length?`Nur ${id.name}: Unterlage «${L[L.length-1].name}». «Wände erkennen» liest jetzt nur dieses Geschoss.`:`${id.name} gewählt – hier liegt noch keine Unterlage.`}}
 const aw=s.match(/^aussenw(?:ä|ae|a)nde?\s*(?:sind\s*|=\s*)?(\d+(?:[.,]\d+)?)/);if(aw){const v=parseFloat(aw[1].replace(',','.'));const k=v>=37?'AW38':'AW36';OPT.aw=k;if(det)retype();panel();C.renderPlan();return `Aussenwände werden ${C.WT[k].kurz} (${C.WT[k].name}).`}
 const iw=s.match(/^(?:innenw(?:ä|ae|a)nde?|w(?:ä|ae|a)nde?)\s*(?:sind\s*|=\s*)?(\d+(?:[.,]\d+)?)\s*(?:cm)?$/);if(iw){const v=parseFloat(iw[1].replace(',','.'));const k=v<=11?'LW10':v<=16?'IW15':'IW20';OPT.iw=k;if(det)retype();panel();C.renderPlan();return `Innenwände werden ${C.WT[k].kurz} (${C.WT[k].name}).`}
 if(/^(w(ä|ae)nde|bauteile|plan|scan) (erkennen|auslesen|lesen)$|^erkenne (die )?w(ä|ae)nde$/.test(s)){const u=cur()||list().slice(-1)[0];if(!u)return 'Zuerst eine Unterlage laden («Unterlage laden» oder Datei auf den Plan ziehen).';act=u.id;C.setTool('unterlage');erkennen(u).then(r=>r&&C.say(r));return 'Suche Wände …'}
 if(/^((erkannte )?w(ä|ae)nde )?(übernehmen|uebernehmen)$/.test(s)&&det)return uebernehmen();
 const u=cur();if(!u)return null;
 if(/^unterlage (aus|ausblenden)$/.test(s)){u.vis=false;save();C.renderPlan();panel();return 'Unterlage ausgeblendet.'}
 if(/^unterlage (ein|einblenden|zeigen)$/.test(s)){u.vis=true;if(!(u.op>0))u.op=.5;save();C.renderPlan();panel();return 'Unterlage eingeblendet.'}
 if(/^unterlage (sperren|fixieren)$/.test(s)){u.lock=true;delete u._frei;save();panel();return 'Unterlage gesperrt.'}
 if(/^unterlage (entsperren|lösen)$/.test(s)){u.lock=false;u._frei=1;save();panel();return 'Unterlage entsperrt.'}
 if(/^unterlage (löschen|entfernen)$/.test(s)){const L=list(u.lv);L.splice(L.indexOf(u),1);act=null;det=null;save();C.renderPlan();panel();return 'Unterlage gelöscht.'}
 return null}

/* ---------- Anmelden beim Kern ---------- */
C.TOOLS.push(['unterlage','Unterlage','U','<path d="M4 6h12v12H4z" opacity=".45"/><path d="M8 3h12v12" /><path d="M7 14l3-4 2 2 3-4"/>']);
C.HOOKS.planUnder.push(lv=>underSvg(lv));
C.HOOKS.planDraw.push(lv=>overSvg(lv)+pruefSvg(lv));
// «?» an Bauteilen, die aus einem Plan erkannt und noch nicht bestätigt sind
function pruefOrt(e){const M=C.M;if(e.kind){const w=M.walls.find(x=>x.id===e.wall);if(!w)return null;return add(w.a,mul(nrm(sub(w.b,w.a)),e.t))}if(e.dir)return e.a;return mul(add(e.a,e.b),.5)}
function pruefe(lv){const M=C.M,wl=new Set(M.walls.filter(w=>w.lv===lv).map(w=>w.id));return M.walls.filter(w=>w.lv===lv&&w.pruef).concat(M.open.filter(o=>o.pruef&&wl.has(o.wall)),(M.stairs||[]).filter(s=>s.lv===lv&&s.pruef))}
function pruefSvg(lv){if(C.hg)return'';/* mod:plausi «?» zeichnet die Live-Prüfung (mod/hintergrund.js) als eine Marke je Bauteil, nur am angewählten Bauteil */let o='';for(const e of pruefe(lv)){const p=pruefOrt(e);if(!p)continue;const s=C.W2S(p);
  o+=`<g data-pruef="${e.id}" pointer-events="none"><circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="9" fill="#fff" fill-opacity=".85" stroke="#e03131" stroke-width="1.6" stroke-dasharray="3 2"/><text x="${s[0].toFixed(1)}" y="${(s[1]+4).toFixed(1)}" font-size="12" font-weight="700" text-anchor="middle" fill="#e03131">?</text></g>`}return o}
C.HOOKS.checks.push(()=>pruefe(C.M.cur).map(e=>['w',`Aus Plan erkannt, bitte prüfen: ${e.pruef}`,e.id]));
C.HOOKS.propsAdd.push((el,id)=>el&&el.pruef?`<div class="pruefbox" style="margin:8px 0;padding:7px 8px;border:1px dashed #e03131;border-radius:8px;background:#fff5f5;font-size:12px">Aus Plan erkannt – bitte prüfen: ${esc(el.pruef)}<div style="margin-top:5px"><button data-pruefok="${id}" style="font:inherit;padding:3px 8px;border:1px solid #e03131;border-radius:6px;background:#fff;cursor:pointer">Stimmt so</button> <button data-pruefall="1" style="font:inherit;padding:3px 8px;border:1px solid #ccd;border-radius:6px;background:#fff;cursor:pointer">Alle im Geschoss bestätigen</button></div></div>`:'');
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pruefok],[data-pruefall]');if(!b)return;
 const L=b.dataset.pruefall?pruefe(C.M.cur):[C.findAny(b.dataset.pruefok)].filter(Boolean);for(const x of L)delete x.pruef;C.commit();C.refresh();C.say(L.length>1?`${L.length} Stellen bestätigt.`:'Bestätigt.')});
C.HOOKS.snapPts.push((p,tol)=>{if(C.tool==='unterlage')return[];const s=ulSnap(p,tol);return s?[s.p]:[]});
C.HOOKS.down.push(down);C.HOOKS.move.push(move);C.HOOKS.up.push(up);C.HOOKS.keys.push(keys);
C.HOOKS.toolOpt.push(()=>{panel();return ''});
C.HOOKS.refresh.push(()=>{if(box&&(C.tool==='unterlage'||box.style.display!=='none'))panel()});
C.HOOKS.commands.push(commands);
C.HOOKS.refresh.push(()=>{if(ULK!==null&&projWechsel())C.renderPlan()});
C.HOOKS.start.push(()=>{load();
 const pl=document.querySelector('#plan');
 pl.addEventListener('dragover',e=>{if(e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
 pl.addEventListener('drop',e=>{const fs=e.dataTransfer&&e.dataTransfer.files?[...e.dataTransfer.files]:[];if(!fs.length)return;e.preventDefault();mitWelt(fs)});
});
C.TOOLDEFS.push({name:'unterlage',description:'Unterlage (alter Plan als DXF/PDF/Bild) im aktuellen Geschoss: aktion erkennen (Wände/Öffnungen als Vorschau), uebernehmen (als echte Wände, Öffnungen, Räume), aus, ein, sperren, loeschen. Optional aussenwand (AW36|AW38) und innenwand (IW15|IW20|LW10) für die Zuordnung.',
 inputSchema:{type:'object',properties:{aktion:{enum:['erkennen','uebernehmen','aus','ein','sperren','loeschen']},aussenwand:{type:'string'},innenwand:{type:'string'}},required:['aktion']},
 async execute(a){if(a.aussenwand&&C.WT[a.aussenwand])OPT.aw=a.aussenwand;if(a.innenwand&&C.WT[a.innenwand])OPT.iw=a.innenwand;const u=cur()||list().slice(-1)[0];
  const ok=t=>C.ok?C.ok(t):t;if(!u)return ok('Keine Unterlage im aktuellen Geschoss.');act=u.id;
  if(a.aktion==='erkennen')return ok(await erkennen(u));if(a.aktion==='uebernehmen'){if(!det)await erkennen(u);return ok(uebernehmen())}
  return ok(commands({aus:'unterlage aus',ein:'unterlage ein',sperren:'unterlage sperren',loeschen:'unterlage löschen'}[a.aktion])||'ok')}});
// für Tests und andere Erweiterungen
window.UNTERLAGE={/* mod:bzspeicher Unterlagen aus BAUZENTRO */setzen(o,seit){if(ULK!==C.M.ulKey)load();const neu={};for(const k in o)neu[k]=o[k];const ids=new Set(Object.values(neu).flat().map(u=>u.id));for(const k in UL)for(const u of UL[k])if(u._am>seit&&!ids.has(u.id))(neu[k]=neu[k]||[]).push(u);UL=neu;for(const k in UL)for(const u of UL[k])prep(u);save();if(window.UNTERLAGE.nachladen)window.UNTERLAGE.nachladen();if(box&&(C.tool==='unterlage'||box.style.display!=='none'))panel();C.renderPlan()},bild(u){prep(u);save();C.renderPlan()},save,laden:f=>loadFile(f),/* mod:unterlage3 */_raster:()=>raster(cur()),get UL(){return UL},get mode(){return mode},get pts(){return pts},get det(){return det},get act(){return act},cur,F2M,M2F,parseDXF,erkennen:()=>erkennen(cur()),uebernehmen,segsOf,/* mod:dwgimport */add:u=>{place(u);add1(u)},modelBox,korr,sperren,msst,neu,shiftDet,versatz,set mode(v){mode=v;pts=[]},setDet:d=>{det=d;panel();C.renderPlan()},panel:()=>panel(),busy,refine,band,stack,rectAt,rooms,fitTo};
