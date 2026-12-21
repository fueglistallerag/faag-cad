// mod:import2 – Import ausbauen (Christian 13.12.2026):
// 1. DTM auch aus LandXML (Geometer, «DGM als XML»: <Surface><Definition><Pnts><P id>N E Z</P> … <Faces><F>1 2 3</F>,
//    dazu Bruchkanten <Breakline><PntList3D>, Höhenlinien <Contour elev><PntList2D>, <CgPoints>). Die Dreiecke des Geometers
//    werden übernommen (mod:gelaende tinOf), solange nicht ausgedünnt werden muss; sonst Triangulation wie bisher.
//    DWG: über libredwg-web (WASM, jsdelivr) nach DXF umgewandelt, dann der bestehende DXF-Weg. Klappt das nicht: Meldung.
// 2. Briefkasten aus dem Hersteller-Konfigurator (Ernst Schweizer AG gibt IFC, DWG, DXF und STEP aus): Einbauteil-Katalog
//    › Briefkästen › «Herstellerdatei laden». DXF/DWG (Ansicht oder 3D), IFC (3D) oder Bild (Ansicht) → Breite/Höhe/Tiefe
//    aus der Ausdehnung, Bezeichnung aus Datei/Text; als freistehende Anlage (M.ebk, wie bk_frei) oder eingelassen in eine Wand
//    (Öffnung ea=briefkasten). Fassade: die Ansicht aus der Datei (Linien oder Bild), Grundriss: Rechteck mit Bezeichnung.
const C=window.CAD;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cm=v=>Math.round(v*100),f1=v=>(+v).toFixed(1);
const DWGLIB='https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.9.11/';
const WIFC='https://cdn.jsdelivr.net/npm/web-ifc@0.0.81/';
const DWGHINW='DWG bitte im CAD als DXF speichern und die DXF-Datei laden.';

/* ================= DWG → DXF (libredwg-web) ================= */
let LDW=null;
async function dwgZuDxf(buf){
 if(!LDW)LDW=(async()=>{const m=await import(DWGLIB+'dist/libredwg-web.js');return m.LibreDwg.create(DWGLIB+'wasm')})();
 let lib;try{lib=await LDW}catch(e){LDW=null;throw new Error('DWG-Leser konnte nicht geladen werden. '+DWGHINW)}
 let out=null;try{out=lib.dwg_write_dxf(buf)}catch(e){out=null}
 if(!out||!out.length)throw new Error('Die DWG-Datei liess sich nicht lesen (Version oder Inhalt). '+DWGHINW);
 return new TextDecoder('utf-8').decode(out)}

/* ================= LandXML ================= */
const istXML=(name,text)=>/\.(xml|landxml)$/i.test(name||'')||/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<LandXML/i.test((text||'').slice(0,600));
function landXML(text){
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.getElementsByTagName('parsererror').length)throw new Error('Die XML-Datei ist fehlerhaft.');
 const T=(el,n)=>[...el.getElementsByTagNameNS('*',n)];const nums=s=>String(s||'').trim().split(/[\s,]+/).filter(Boolean).map(Number);
 const X=[],Y=[],Z=[],F=[];const cnt={p:0,f:0,bl:0,hl:0,cg:0};
 const add=(n,e,z)=>{if(isFinite(n)&&isFinite(e)&&isFinite(z)&&z>-500&&z<9000){X.push(e);Y.push(n);Z.push(z);return X.length-1}return -1};// LandXML: Nord Ost Höhe
 const surfs=T(doc,'Surface');
 for(const s of surfs){const map=new Map();
  for(const p of T(s,'P')){const v=nums(p.textContent);if(v.length<3)continue;const i=add(v[0],v[1],v[2]);if(i>=0){map.set(p.getAttribute('id')||String(map.size+1),i);cnt.p++}}
  for(const f of T(s,'F')){if(f.getAttribute('i')==='1')continue;const ids=String(f.textContent).trim().split(/\s+/);if(ids.length<3)continue;const q=ids.slice(0,3).map(k=>map.get(k));if(q.every(k=>k!==undefined)){F.push(q);cnt.f++}}
  for(const b of T(s,'Breakline')){for(const l of T(b,'PntList3D')){const v=nums(l.textContent);for(let i=0;i+2<v.length;i+=3)add(v[i],v[i+1],v[i+2])}cnt.bl++}
  for(const c of T(s,'Contour')){const z=+c.getAttribute('elev');for(const l of T(c,'PntList2D')){const v=nums(l.textContent);for(let i=0;i+1<v.length;i+=2)add(v[i],v[i+1],z)}for(const l of T(c,'PntList3D')){const v=nums(l.textContent);for(let i=0;i+2<v.length;i+=3)add(v[i],v[i+1],v[i+2])}cnt.hl++}}
 for(const p of T(doc,'CgPoint')){const v=nums(p.textContent);if(v.length>=3&&add(v[0],v[1],v[2])>=0)cnt.cg++}
 if(X.length<3)throw new Error('In der LandXML-Datei stehen keine Geländepunkte (Surface › Pnts › P oder CgPoints).');
 const t=[];if(cnt.p)t.push(cnt.p+' Punkte');if(cnt.f)t.push(cnt.f+' Dreiecke');if(cnt.bl)t.push(cnt.bl+(cnt.bl===1?' Bruchkante':' Bruchkanten'));if(cnt.hl)t.push(cnt.hl+(cnt.hl===1?' Höhenlinie':' Höhenlinien'));if(cnt.cg)t.push(cnt.cg+' Vermessungspunkte');
 return{X,Y,Z,F,fmt:'LandXML ('+t.join(', ')+')'}}
// Dreiecke des Geometers auf die übernommenen Punkte abbilden (nur ohne Ausdünnen)
C.HOOKS.dtmUebernehmen=C.HOOKS.dtmUebernehmen||[];
C.HOOKS.dtmUebernehmen.push((X,g,kind)=>{const F=X.R&&X.R.F;if(g.tri&&g.tri.kind===kind)delete g.tri;if(!F||!F.length||!X.IX)return;
 const inv=new Map();X.IX.forEach((o,i)=>{if(o>=0)inv.set(o,i)});const T=[];
 for(const f of F){const a=inv.get(f[0]),b=inv.get(f[1]),c=inv.get(f[2]);if(a!==undefined&&b!==undefined&&c!==undefined&&a!==b&&b!==c&&a!==c)T.push([a,b,c])}
 if(T.length<Math.max(1,F.length*.5)){X.triNote='Dreiecke neu trianguliert (ausgedünnt oder ausgeschnitten).';return}
 g.tri={kind,key:C.GEL.tinKey(g.tp[kind]),T,n:T.length};X.triNote=T.length+' Dreiecke des Geometers übernommen.'});
C.DTMFMT=(C.DTMFMT||[]).concat([
 {test:(n,t)=>istXML(n,t),text:t=>landXML(t)},
 {test:n=>/\.dwg$/i.test(n||''),datei:async f=>{const dxf=await dwgZuDxf(await f.arrayBuffer());const R=C.dtm.lesen(dxf,'umgewandelt.dxf');R.fmt='DWG → '+R.fmt;return R}}]);

/* ================= Herstellerdatei (Briefkasten) ================= */
// Ansicht: {v:[u0,z0,u1,z1,…] als Anteile 0..1 von Breite/Höhe} oder {img:dataURL}
function dxfGeo(text){
 const L=text.split(/\r?\n/),N=L.length;let units=0;const blocks={},ents=[];let sec=null,cur=null,blk=null;
 for(let i=0;i+1<N;i+=2){const c=L[i].trim(),v=L[i+1].trim();
  if(c==='9'&&v==='$INSUNITS'){for(let j=i+2;j+1<N&&j<i+8;j+=2)if(L[j].trim()==='70'){units=+L[j+1].trim();break}}
  if(c==='0'){if(v==='SECTION'){sec=null;cur=null;continue}if(v==='ENDSEC'){sec=null;cur=null;continue}
   if(sec==='BLOCKS'){if(v==='BLOCK'){blk={name:'',base:[0,0,0],e:[]};cur={t:'BLOCK',g:[]};continue}if(v==='ENDBLK'){if(blk)blocks[blk.name]=blk;blk=null;cur=null;continue}
    cur={t:v,g:[]};if(blk)blk.e.push(cur);continue}
   if(sec==='ENTITIES'){cur={t:v,g:[]};ents.push(cur);continue}cur=null;continue}
  if(c==='2'&&sec===null&&!cur){sec=v;continue}
  if(cur){if(cur.t==='BLOCK'&&blk){if(c==='2')blk.name=v;else if(c==='10')blk.base[0]=+v;else if(c==='20')blk.base[1]=+v;else if(c==='30')blk.base[2]=+v}else cur.g.push([c,v])}}
 const seg=[],txt=[];
 const G=(e,k,d)=>{const r=e.g.find(q=>q[0]===k);return r?+r[1]:d};
 const walk=(list,tf,depth)=>{let pl=null;
  for(const e of list){const t=e.t;
   if(t==='LINE')seg.push([tf([G(e,'10',0),G(e,'20',0),G(e,'30',0)]),tf([G(e,'11',0),G(e,'21',0),G(e,'31',0)])]);
   else if(t==='LWPOLYLINE'){const P=[];const el=G(e,'38',0),cl=G(e,'70',0)&1;for(const [k,v] of e.g){if(k==='10')P.push([+v,0,el]);else if(k==='20'&&P.length)P[P.length-1][1]=+v}
    const Q=P.map(tf);for(let i=0;i+1<Q.length;i++)seg.push([Q[i],Q[i+1]]);if(cl&&Q.length>2)seg.push([Q[Q.length-1],Q[0]])}
   else if(t==='POLYLINE')pl={P:[],cl:G(e,'70',0)&1};
   else if(t==='VERTEX'&&pl){const fl=G(e,'70',0);if(!(fl&128&&!(fl&64)))pl.P.push(tf([G(e,'10',0),G(e,'20',0),G(e,'30',0)]))}
   else if(t==='SEQEND'&&pl){const Q=pl.P;for(let i=0;i+1<Q.length;i++)seg.push([Q[i],Q[i+1]]);if(pl.cl&&Q.length>2)seg.push([Q[Q.length-1],Q[0]]);pl=null}
   else if(t==='CIRCLE'||t==='ARC'){const cx=G(e,'10',0),cy=G(e,'20',0),cz=G(e,'30',0),r=G(e,'40',0);let a0=t==='ARC'?G(e,'50',0):0,a1=t==='ARC'?G(e,'51',360):360;if(a1<=a0)a1+=360;const n=Math.max(6,Math.ceil((a1-a0)/12));let pr=null;
    for(let k=0;k<=n;k++){const a=(a0+(a1-a0)*k/n)*Math.PI/180,q=tf([cx+r*Math.cos(a),cy+r*Math.sin(a),cz]);if(pr)seg.push([pr,q]);pr=q}}
   else if(t==='3DFACE'||t==='SOLID'){const P=[0,1,2,3].map(d=>tf([G(e,String(10+d),0),G(e,String(20+d),0),G(e,String(30+d),0)]));for(let k=0;k<4;k++){const a=P[k],b=P[(k+1)%4];if(a.join()!==b.join())seg.push([a,b])}}
   else if(t==='TEXT'||t==='MTEXT'){const s=e.g.filter(q=>q[0]==='1'||q[0]==='3').map(q=>q[1]).join('').replace(/\\[A-Za-z][^;]*;|[{}]|\\P/g,' ').trim();if(s)txt.push(s)}
   else if(t==='INSERT'&&depth<5){const b=blocks[e.g.find(q=>q[0]==='2')?.[1]];if(!b)continue;const ix=G(e,'10',0),iy=G(e,'20',0),iz=G(e,'30',0),sx=G(e,'41',1),sy=G(e,'42',1),sz=G(e,'43',1),ra=G(e,'50',0)*Math.PI/180,co=Math.cos(ra),si=Math.sin(ra);
    walk(b.e,p=>{const x=(p[0]-b.base[0])*sx,y=(p[1]-b.base[1])*sy,z=(p[2]-b.base[2])*sz;return tf([ix+x*co-y*si,iy+x*si+y*co,iz+z])},depth+1)}}};
 walk(ents,p=>p,0);
 if(!seg.length)throw new Error('In der DXF-Datei stehen keine Linien.');
 return{seg,txt,units}}
const UNIT={1:.0254,2:.3048,4:.001,5:.01,6:1};
function ansichtAusSeg(seg,txt,units,name){
 const b=[1e18,1e18,1e18,-1e18,-1e18,-1e18];for(const s of seg)for(const p of s)for(let k=0;k<3;k++){if(p[k]<b[k])b[k]=p[k];if(p[k]>b[k+3])b[k+3]=p[k]}
 const ex=[b[3]-b[0],b[4]-b[1],b[5]-b[2]],mx=Math.max(ex[0],ex[1],ex[2]);
 const f=UNIT[units]||(mx>=50?.001:mx>=5?.01:1);
 const d3=ex[2]>mx*.02;// 3D-Modell: Ansicht von vorne (x, z)
 const iu=0,iv=d3?2:1,W=ex[iu]||1,H=ex[iv]||1;
 let S=seg.map(s=>[(s[0][iu]-b[iu])/W,(s[0][iv]-b[iv])/H,(s[1][iu]-b[iu])/W,(s[1][iv]-b[iv])/H]).filter(q=>Math.hypot((q[2]-q[0])*W,(q[3]-q[1])*H)>1e-9);
 if(S.length>4000)S=S.sort((a,c)=>Math.hypot(c[2]-c[0],c[3]-c[1])-Math.hypot(a[2]-a[0],a[3]-a[1])).slice(0,4000);
 const v=[];for(const q of S)for(const x of q)v.push(+x.toFixed(4));
 const hs=txt.find(t=>/schweizer/i.test(t))?'Ernst Schweizer AG':'';
 const bez=txt.find(t=>/briefkast|paketbox|anlage/i.test(t))||'';
 return{w:W*f,h:H*f,d:d3?ex[1]*f:0,v,name:bez||name,hersteller:hs,units:UNIT[units]?'aus der Datei':'geschätzt',d3}}
async function ifcAnsicht(buf,name){
 const W=await import(WIFC+'web-ifc-api.js');const a=new W.IfcAPI();a.SetWasmPath(WIFC,true);await a.Init(undefined,true);try{a.SetLogLevel&&a.SetLogLevel(6)}catch(e){}
 const mid=a.OpenModel(new Uint8Array(buf),{COORDINATE_TO_ORIGIN:false});const tri=[];let nm='';
 a.StreamAllMeshes(mid,fm=>{const gs=fm.geometries;if(!nm){try{const l=a.GetLine(mid,fm.expressID);nm=(l.Name&&l.Name.value)||''}catch(e){}}
  for(let i=0;i<gs.size();i++){const pg=gs.get(i),g=a.GetGeometry(mid,pg.geometryExpressID),v=a.GetVertexArray(g.GetVertexData(),g.GetVertexDataSize()),ix=a.GetIndexArray(g.GetIndexData(),g.GetIndexDataSize()),m=pg.flatTransformation,col=pg.color;
   const P=k=>{const j=k*6,x=v[j],y=v[j+1],z=v[j+2];return[m[0]*x+m[4]*y+m[8]*z+m[12],-(m[2]*x+m[6]*y+m[10]*z+m[14]),m[1]*x+m[5]*y+m[9]*z+m[13]]};// x, y (Nord), z (oben)
   for(let k=0;k+2<ix.length;k+=3)tri.push([P(ix[k]),P(ix[k+1]),P(ix[k+2]),[col.x,col.y,col.z]]);if(g.delete)g.delete()}});
 a.CloseModel(mid);if(!tri.length)throw new Error('Die IFC-Datei enthält keine Körper.');
 const b=[1e18,1e18,1e18,-1e18,-1e18,-1e18];for(const t of tri)for(let q=0;q<3;q++)for(let k=0;k<3;k++){const p=t[q][k];if(p<b[k])b[k]=p;if(p>b[k+3])b[k+3]=p}
 const w=b[3]-b[0],d=b[4]-b[1],h=b[5]-b[2];
 // Ansicht von Süden als Bild: Dreiecke nach Tiefe, flach schattiert
 const px=Math.min(600,Math.max(120,Math.round(600*Math.min(1,w/Math.max(h,1e-6))))),py=Math.max(60,Math.round(px*h/Math.max(w,1e-6)));
 const cv=document.createElement('canvas');cv.width=px;cv.height=py;const g=cv.getContext('2d');g.fillStyle='rgba(0,0,0,0)';
 const pr=p=>[(p[0]-b[0])/w*px,(b[5]-p[2])/h*py];
 tri.map(t=>[t,(t[0][1]+t[1][1]+t[2][1])/3]).sort((A,B)=>B[1]-A[1]).forEach(([t])=>{const u=[t[1][0]-t[0][0],t[1][1]-t[0][1],t[1][2]-t[0][2]],v=[t[2][0]-t[0][0],t[2][1]-t[0][1],t[2][2]-t[0][2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
  const s=.55+.45*Math.abs((-n[1]*.8+n[2]*.4+n[0]*.3)/l),c=t[3].map(x=>Math.round(255*Math.min(1,x*s)));const A=pr(t[0]),B=pr(t[1]),D=pr(t[2]);
  g.fillStyle=g.strokeStyle=`rgb(${c})`;g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...D);g.closePath();g.fill();g.stroke()});
 return{w,h,d,img:cv.toDataURL('image/png'),name:nm||name,hersteller:'',units:'aus der Datei',d3:true}}
function bildAnsicht(file){return new Promise((res,rej)=>{const r=new FileReader();r.onerror=()=>rej(new Error('Bild nicht lesbar.'));r.onload=()=>{const im=new Image();im.onload=()=>{
  const k=Math.min(1,800/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
  const w=.8;res({w,h:w*im.height/im.width,d:0,img:cv.toDataURL(/png/i.test(file.type)?'image/png':'image/jpeg',.85),name:'',hersteller:'',units:'Bild: Breite bitte eintippen',bild:true,ar:im.height/im.width})};im.onerror=()=>rej(new Error('Bild nicht lesbar.'));im.src=r.result};r.readAsDataURL(file)})}
const stamm=n=>String(n||'Briefkasten').replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim();
async function herLesen(file){const n=file.name,ext=n.toLowerCase().split('.').pop();let A;
 if(ext==='dxf'){const g=dxfGeo(await file.text());A=ansichtAusSeg(g.seg,g.txt,g.units,stamm(n));A.fmt='DXF'}
 else if(ext==='dwg'){const g=dxfGeo(await dwgZuDxf(await file.arrayBuffer()));A=ansichtAusSeg(g.seg,g.txt,g.units,stamm(n));A.fmt='DWG'}
 else if(ext==='ifc'){A=await ifcAnsicht(await file.arrayBuffer(),stamm(n));A.fmt='IFC'}
 else if(/^(png|jpe?g|webp|gif)$/.test(ext)){A=await bildAnsicht(file);A.name=stamm(n);A.fmt='Bild'}
 else if(/^(stp|step)$/.test(ext))throw new Error('STEP kann der Browser nicht lesen. Im Konfigurator bitte IFC oder DXF wählen.');
 else if(ext==='pdf')throw new Error('PDF bitte als DXF, IFC oder Bild (PNG/JPG) laden – der Konfigurator bietet IFC und DXF an.');
 else throw new Error('Format «.'+ext+'» unbekannt. Möglich: DXF, DWG, IFC, PNG/JPG.');
 A.datei=n;if(!A.name)A.name=stamm(n);return A}

/* ---------- Dialog ---------- */
let box=null,HER=null,PLACE=null,PV=null;
function dlg(h){if(!box){box=document.createElement('div');box.id='i2her';document.body.appendChild(box);const st=document.createElement('style');
  st.textContent=`#i2her{position:fixed;inset:0;background:#0004;display:none;align-items:center;justify-content:center;z-index:61}#i2her>div{background:#fff;border-radius:14px;box-shadow:0 10px 40px #0003;padding:16px 18px;max-width:540px;width:92vw;max-height:88vh;overflow:auto;font-size:13px}
#i2her h3{margin:0 0 8px;font-size:16px}#i2her .r{display:flex;align-items:center;gap:8px;margin:5px 0}#i2her .r>span{width:130px;color:#555}#i2her input[type=number]{width:80px}#i2her input[type=text]{flex:1}
#i2her .vw{border:1px solid #e3e6ea;border-radius:8px;background:#fafafa;display:flex;justify-content:center;padding:6px;margin:6px 0}#i2her .btns{display:flex;gap:8px;margin-top:12px}#i2her .go{background:var(--akzent,#1f4e79);color:#fff;border-color:var(--akzent,#1f4e79)}#i2her .warn{color:#b3261e}#i2her .sub{color:#555;font-size:12px}`;
  document.head.appendChild(st);box.addEventListener('click',klick);box.addEventListener('input',eing)}
 box.innerHTML=`<div>${h}</div>`;box.style.display='flex'}
const zu=()=>{if(box)box.style.display='none'};
function vorschauSvg(A,W=220){const k=W/Math.max(A.w,A.h),w=A.w*k,h=A.h*k;
 if(A.img)return`<svg width="${w.toFixed(0)}" height="${h.toFixed(0)}"><image href="${A.img}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="none"/><rect width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="#999" stroke-width=".5"/></svg>`;
 let d='';const v=A.v;for(let i=0;i<v.length;i+=4)d+=`M${(v[i]*w).toFixed(1)} ${((1-v[i+1])*h).toFixed(1)}L${(v[i+2]*w).toFixed(1)} ${((1-v[i+3])*h).toFixed(1)}`;
 return`<svg width="${(w+2).toFixed(0)}" height="${(h+2).toFixed(0)}"><path transform="translate(1 1)" d="${d}" fill="none" stroke="#222" stroke-width=".7"/></svg>`}
function waehlen(){let i=document.getElementById('i2herfile');if(!i){i=document.createElement('input');i.type='file';i.id='i2herfile';i.accept='.dxf,.dwg,.ifc,.png,.jpg,.jpeg,.webp,.stp,.step,.pdf';i.style.display='none';document.body.appendChild(i);
  i.addEventListener('change',()=>{const f=i.files&&i.files[0];i.value='';if(f)oeffnen(f)})}i.click()}
async function oeffnen(file){dlg(`<h3>Briefkasten aus Herstellerdatei</h3><p>Lese «${esc(file.name)}» …</p>`);C.say('Lese Herstellerdatei «'+esc(file.name)+'» …');
 try{HER=await herLesen(file);form()}catch(e){HER=null;dlg(`<h3>Briefkasten aus Herstellerdatei</h3><p class="warn">${esc(e&&e.message||e)}</p><div class="btns"><button class="ib" data-i2="zu">Schliessen</button></div>`);C.say(esc(e&&e.message||e))}}
function vorUK(A,art){return art==='wand'?(A.h>1.1?Math.max(0,+(1.6-A.h).toFixed(2)):.9):(A.h>1.2?0:.9)}
function form(){const A=HER,art=A.art||'frei';A.art=art;if(A.uk==null)A.uk=vorUK(A,art);if(!A.d)A.d=art==='frei'?.4:.3;
 dlg(`<h3>Briefkasten aus Herstellerdatei</h3><p class="sub">${esc(A.datei)} · ${esc(A.fmt)}${A.d3?' · 3D-Modell, Ansicht von vorne':''} · Masse ${esc(A.units)}</p>
 <div class="vw" data-i2vw="1">${vorschauSvg(A)}</div>
 <div class="r"><span>Bezeichnung</span><input type="text" data-i2f="name" value="${esc(A.name)}"></div>
 <div class="r"><span>Hersteller</span><input type="text" data-i2f="hersteller" value="${esc(A.hersteller)}" placeholder="z. B. Ernst Schweizer AG"></div>
 <div class="r"><span>Breite / Höhe cm</span><input type="number" data-i2f="w" value="${cm(A.w)}"> / <input type="number" data-i2f="h" value="${cm(A.h)}"></div>
 <div class="r"><span>Tiefe cm</span><input type="number" data-i2f="d" value="${cm(A.d)}"></div>
 <div class="r"><span>Einbau</span><select data-i2f="art"><option value="frei"${art==='frei'?' selected':''}>freistehend</option><option value="wand"${art==='wand'?' selected':''}>eingelassen in eine Wand</option></select></div>
 <div class="r"><span>${art==='wand'?'Brüstung':'UK über Boden'} cm</span><input type="number" data-i2f="uk" value="${cm(A.uk)}"></div>
 <p class="sub">${A.bild?'Ein Bild hat keine Masse: Breite eintippen, die Höhe folgt dem Seitenverhältnis. ':''}Fassade zeigt diese Ansicht, der Grundriss ein Rechteck mit Bezeichnung.</p>
 <div class="btns"><button class="ib go" data-i2="setzen">Im Plan setzen</button><button class="ib" data-i2="zu">Abbrechen</button></div>`)}
function eing(e){const t=e.target,k=t.dataset&&t.dataset.i2f;if(!k||!HER)return;const v=parseFloat(String(t.value).replace(',','.'));
 if(k==='name'||k==='hersteller')HER[k]=t.value;
 else if(k==='art'){HER.art=t.value;HER.uk=vorUK(HER,HER.art);form()}
 else if(v>0||(k==='uk'&&v>=0)){HER[k]=v/100;if(k==='w'&&HER.bild){HER.h=HER.w*HER.ar;const hi=box.querySelector('[data-i2f="h"]');if(hi)hi.value=cm(HER.h)}}}
function klick(e){const b=e.target.closest('[data-i2]');if(!b){if(e.target===box)zu();return}const a=b.dataset.i2;
 if(a==='zu')return zu();if(a==='setzen'){zu();starten(HER)}}
function herObj(A){const o={name:(A.name||'Briefkasten').trim(),datei:A.datei,fmt:A.fmt};if(A.hersteller)o.hs=A.hersteller.trim();if(A.img)o.img=A.img;else o.v=A.v;return o}
function starten(A){if(!A)return;if(C.viewMode!=='plan'){const lv=C.M.levels.find(l=>l.id===C.M.cur);try{const b=document.querySelector(`[data-pb="l:${lv&&lv.name}"]`);if(b)b.click()}catch(_){}}
 if(C.tool!=='sel')C.setTool('sel');PLACE=A;C.say(A.art==='wand'?'Briefkasten «'+esc(A.name)+'»: über eine Wand fahren und klicken (Esc bricht ab).':'Briefkasten «'+esc(A.name)+'»: in den Plan klicken (Esc bricht ab).');C.renderPlan()}
function setzen(A,p){const M=C.M,her=herObj(A);
 if(A.art==='wand'){const pr=C.preview;if(!pr||pr.type!=='open'){C.say('Über eine Wand fahren und klicken.');return null}if(pr.bad){C.say(pr.bad);return null}
  const r=C.placeOpening(pr.w,'einbau','frei',pr.t,{ea:'briefkasten',w:+A.w.toFixed(3),h:+A.h.toFixed(3),sill:+A.uk.toFixed(2),tpl:'frei',n:1,her});if(r.err){C.say(r.err);return null}C.preview=null;return r.o}
 if(!M.ebk){M.store.ebk=M.store.ebk||[];M.ebk=M.store.ebk}
 let q=p;try{q=C.snapPoint(p,{faces:true}).p}catch(_){}
 const e={id:C.nid('EB'),lv:M.cur,p:[+q[0].toFixed(3),+q[1].toFixed(3)],rot:0,n:1,w:+A.w.toFixed(3),d:+A.d.toFixed(3),h:+A.h.toFixed(3),uk:+A.uk.toFixed(2),her};M.ebk.push(e);return e}
// Setzen: vor allen anderen Haken
C.HOOKS.move.unshift((e,p)=>{if(!PLACE||C.viewMode!=='plan')return false;PV=p;
 if(PLACE.art==='wand'){const h=C.wallAt(p,.4);if(!h){C.preview=null;C.renderPlan();return true}const tt=Math.round(h.al/C.gs())*C.gs(),f=C.fitOpening(h.w,tt,PLACE.w);C.preview={type:'open',w:h.w,t:f.t??tt,wd:PLACE.w,bad:f.err}}
 C.renderPlan();return true});
C.HOOKS.down.unshift((e,p)=>{if(!PLACE||C.viewMode!=='plan'||e.button!==0)return false;const A=PLACE;
 if(A.art==='wand'&&!C.preview){const h=C.wallAt(p,.4);if(h){const tt=Math.round(h.al/C.gs())*C.gs(),f=C.fitOpening(h.w,tt,A.w);C.preview={type:'open',w:h.w,t:f.t??tt,wd:A.w,bad:f.err}}}
 const el=setzen(A,p);if(!el)return true;PLACE=null;PV=null;C.commit();C.select(el.id);
 C.say('Briefkasten «'+esc(el.her.name)+'» '+cm(el.w)+'/'+cm(el.h)+' cm '+(A.art==='wand'?'in die Wand gesetzt.':'freistehend gesetzt. Ziehen verschiebt, rechts drehen.'));return true});
C.HOOKS.up.unshift(()=>!!PLACE&&C.viewMode==='plan');
C.HOOKS.keys.unshift((e,k)=>{if(PLACE&&k==='escape'){PLACE=null;PV=null;C.preview=null;C.renderPlan();C.say('Setzen abgebrochen.');return true}return false});
C.HOOKS.planDraw.push(()=>{if(!PLACE||!PV||PLACE.art==='wand'||C.viewMode!=='plan')return'';const A=PLACE,hw=A.w/2,hd=A.d/2;
 return`<polygon points="${C.PL([[PV[0]-hw,PV[1]-hd],[PV[0]+hw,PV[1]-hd],[PV[0]+hw,PV[1]+hd],[PV[0]-hw,PV[1]+hd]])}" fill="rgba(10,132,255,.08)" stroke="#0a84ff" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"/>`});

/* ---------- Fassade/Schnitt: Ansicht aus der Datei ---------- */
C.HOOKS.elevDraw.push(D=>{let o='';const lw=C.lw;
 for(const i of D.items){if(i.t!=='p')continue;const el=i.eab||i.eao;if(!el||!el.her)continue;const H=el.her,u0=i.u0,u1=i.u1,z0=i.z0,z1=i.z1;if(!(u1>u0&&z1>z0))continue;
  const mir=i.eao&&i.aus===false,U=a=>mir?u1-a*(u1-u0):u0+a*(u1-u0),Z=b=>z0+b*(z1-z0);
  if(H.img){const A=C.W2S([mir?u1:u0,z1]),B=C.W2S([mir?u0:u1,z0]),x=Math.min(A[0],B[0]),y=Math.min(A[1],B[1]),w=Math.abs(B[0]-A[0]),h=Math.abs(B[1]-A[1]);
   o+=`<g data-i2ans="${el.id}" pointer-events="none"><image href="${H.img}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="none"${mir?` transform="translate(${(2*x+w).toFixed(1)} 0) scale(-1 1)"`:''}/><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="#222" stroke-width="${lw(.25)}"/></g>`;continue}
  const v=H.v||[];let d='';for(let k=0;k+3<v.length;k+=4){const a=C.W2S([U(v[k]),Z(v[k+1])]),b=C.W2S([U(v[k+2]),Z(v[k+3])]);d+=`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`}
  o+=`<path data-i2ans="${el.id}" d="${d}" fill="none" stroke="#222" stroke-width="${lw(.13)}" stroke-linecap="round" pointer-events="none"/>`}
 return o});

/* ---------- Eigenschaften ---------- */
C.HOOKS.propsAdd.push((el,id)=>{if(!el||!el.her)return'';const H=el.her,fr=/^EB\d+$/.test(id);
 return`<div data-i2props="1"><p class="ttl" style="margin-top:10px">Herstellerdatei</p><p class="sub">${esc(H.datei||'')} · ${esc(H.fmt||'')}${H.hs?' · '+esc(H.hs):''}</p>`+
  C.row('Bezeichnung',`<input type="text" data-i2k="name" value="${esc(H.name)}">`)+(fr?C.row('Breite cm',`<input type="number" data-i2k="w" value="${cm(el.w)}">`)+C.row('Höhe cm',`<input type="number" data-i2k="h" value="${cm(el.h)}">`)+C.row('Tiefe cm',`<input type="number" data-i2k="d" value="${cm(el.d)}">`):'')+'</div>'});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.i2k;if(!k)return;const el=C.sel&&C.findAny(C.sel);if(!el||!el.her)return;
 if(k==='name'){el.her.name=t.value.trim()||el.her.name}else{const v=parseFloat(String(t.value).replace(',','.'));if(v>0)el[k]=v/100}C.commit()});

/* ---------- Anmeldung ---------- */
const TH='<rect x="10" y="5" width="28" height="22"/><path d="M14 9h20M14 13h20M14 17h20" stroke-width=".6"/><path d="M30 24l6 6M36 24v6h-6" stroke="#0a84ff" stroke-width="1.4"/>';
if(C.EA){C.EA.TH.bk_her=TH;const i=C.EA.CAT.findIndex(c=>c.id==='bk_frei');C.EA.CAT.splice(i+1,0,{id:'bk_her',grp:'Briefkästen',name:'Herstellerdatei laden …',sm:'DXF, DWG, IFC, Bild',run:waehlen})}
// mod:schiene4 (Christian 21.12.2026, Bild briefkasten): «Briefkasten (Hersteller)» nicht mehr in der Leiste Import/Export – gehört zum Bauteil:
// Bauteil ▾ › Einbauteile › «Briefkasten vom Hersteller», Einbauteile-Katalog › Briefkästen › «Herstellerdatei laden …», Befehl «briefkasten hersteller».
C.EINFUEGEN=(C.EINFUEGEN||[]).concat([{id:'imp:bkher',name:'Briefkasten aus Herstellerdatei …',info:'DXF, DWG, IFC oder Bild (Ernst Schweizer AG u. a.)',run:waehlen}]);
C.HOOKS.commands.push(s=>{if(/^(herstellerdatei|briefkasten (datei|hersteller|herstellerdatei|laden))$/.test(s)){setTimeout(waehlen,0);return'Herstellerdatei wählen (DXF, DWG, IFC oder Bild) …'}return null});
C.import2={landXML,dwgZuDxf,dxfGeo,ansichtAusSeg,herLesen,oeffnen,starten,get HER(){return HER},get PLACE(){return PLACE}};
