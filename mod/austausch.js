// mod:austausch – Datenaustausch und Auswertung aus dem Modell
// IFC4 schreiben (STEP, im Browser), IFC laden (web-ifc, WASM) als 3D-Referenz und Wände/Öffnungen/Räume übernehmen,
// DXF für DWG-Programme, BCF 2.1 (Themen, .bcfzip), Kosten nach BKP (SN 506 500) live aus dem Modell,
// einfache Kollisionsprüfung Leitungen ∩ Wände/Träger/Sperrzonen.
const C=window.CAD;
const $=s=>document.querySelector(s);
const WIFC='https://cdn.jsdelivr.net/npm/web-ifc@0.0.81/';
const FFLATE='https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js';
const SLAB=.22;
const fmt=(v,d=2)=>(Math.round(v*10**d)/10**d).toFixed(d);
const chf=v=>Math.round(v).toLocaleString('de-CH').replace(/,/g,'’');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const setView=v=>(C.setView||window.__cad.setView)(v);
const area=p=>Math.abs(C.polyArea(p));

/* ---------- GUIDs: fest je Bauteil (gleiche ID = gleiche IFC-GUID, damit BCF-Bezüge halten) ---------- */
function h32(s,seed){let h=(seed*0x9e3779b1)>>>0;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),0x5bd1e995);h^=h>>>13}h=Math.imul(h^(h>>>15),0x2c1b3c6d);return(h^(h>>>12))>>>0}
function seed(){if(!C.M.ifcSeed){C.M.ifcSeed=Math.random().toString(36).slice(2,10);C.save()}return C.M.ifcSeed}
function hex128(key){const s=seed()+'|'+key,w=[1,2,3,4].map(i=>h32(s,i));w[1]=((w[1]&0xffff0fff)|0x4000)>>>0;w[2]=((w[2]&0x3fffffff)|0x80000000)>>>0;return w.map(x=>x.toString(16).padStart(8,'0')).join('')}
const uuidHex=h=>`${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
const GCH='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
function hexToIfc(h){let n=BigInt('0x'+h),o='';for(let i=0;i<22;i++){o+=GCH[Number((n>>BigInt((21-i)*6))&63n)]}return o}
function ifcToHex(g){let n=0n;for(const c of g)n=(n<<6n)|BigInt(Math.max(0,GCH.indexOf(c)));return n.toString(16).padStart(32,'0')}
const ifcGuid=key=>hexToIfc(hex128(key));
const uuid=()=>uuidHex(hex128('r'+Math.random()+Date.now()));

/* ---------- Geometrie aus dem Modell ---------- */
// Decke/Boden eines Geschosses wie im 3D: Kernschichten, Öffnungsflächen, Räume ohne Treppenloch
function slabParts(lv){const M=C.M,fp=[];
 M.walls.filter(w=>w.lv===lv).forEach(w=>C.wallPieces(w,(k,p,m)=>{if(k<=m.I.core)fp.push(p)}));
 M.open.forEach(o=>{const w=M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==lv)return;const I=C.infC.get(w.id);fp.push([C.pt(I,o.t-o.w/2,I.d[0]),C.pt(I,o.t+o.w/2,I.d[0]),C.pt(I,o.t+o.w/2,I.d[I.core+1]),C.pt(I,o.t-o.w/2,I.d[I.core+1])])});
 const holes=M.stairs.filter(x=>x.lv===lv).map(st=>{const ps=C.stairGeo(st).poly,xs=ps.map(q=>q[0]),ys=ps.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]});
 M.rooms.filter(r=>r.lv===lv).forEach(r=>{let parts=[r.poly];for(const hb of holes)parts=parts.flatMap(q=>C.rectCut(q,hb));parts.forEach(q=>fp.push(q))});
 return fp.filter(p=>area(p)>1e-4)}
// Längen eines Wandstücks: Kern, äusserste Schicht, beide Oberflächen
function wallLens(w){const I=C.infC.get(w.id),E=C.J.get(w.id),n=I.ly.length,L=i=>{const s0=(E[0].lay[i][0]+E[0].lay[i][1])/2,s1=(E[1].lay[i][0]+E[1].lay[i][1])/2;return Math.max(0,s1-s0)};
 return{I,core:L(I.core),out:L(n-1),f0:Math.max(0,E[1].lay[0][0]-E[0].lay[0][0]),f1:Math.max(0,E[1].lay[n-1][1]-E[0].lay[n-1][1])}}
const isAW=w=>C.WT[w.type].layers.some(l=>l[0]==='daemm');

/* ---------- IFC4 schreiben (STEP, ISO 10303-21) ---------- */
function stepStr(s){return "'"+String(s??'').replace(/\\/g,'\\\\').replace(/'/g,"''").replace(/[^\x20-\x7e]/g,c=>'\\X2\\'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')+'\\X0\\')+"'"}
function R(v){v=+v;if(!isFinite(v))v=0;let s=v.toFixed(5).replace(/0+$/,'');if(s==='-0.')s='0.';return s}
function ifcText(opt={}){
 C.joints();const M=C.M,PK=C.pkGet(),L=[];let n=0;
 const X=s=>{L.push('#'+(++n)+'='+s+';');return '#'+n},S=stepStr,G=k=>"'"+ifcGuid(k)+"'";
 const P3=(x,y,z)=>X(`IFCCARTESIANPOINT((${R(x)},${R(y)},${R(z)}))`),P2=(x,y)=>X(`IFCCARTESIANPOINT((${R(x)},${R(y)}))`),D3=(x,y,z)=>X(`IFCDIRECTION((${R(x)},${R(y)},${R(z)}))`);
 const o3=P3(0,0,0),dz=D3(0,0,1),dx=D3(1,0,0);
 const wcs=X(`IFCAXIS2PLACEMENT3D(${o3},$,$)`),ctx=X(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,${wcs},$)`),body=X(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${ctx},$,.MODEL_VIEW.,$)`);
 const lu=X('IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)'),au=X('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)'),vu=X('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)'),an=X('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)');
 const ua=X(`IFCUNITASSIGNMENT((${lu},${au},${vu},${an}))`);
 const proj=X(`IFCPROJECT(${G('PROJEKT')},$,${S(PK.projnr||'Projekt')},${S(PK.projekt||'')},$,$,$,(${ctx}),${ua})`);
 if(opt.e&&opt.n){const crs=X(`IFCPROJECTEDCRS('EPSG:2056','CH1903+ / LV95','CH1903+','LN02',$,$,${lu})`);X(`IFCMAPCONVERSION(${ctx},${crs},${R(opt.e)},${R(opt.n)},${R(opt.h||0)},$,$,$)`)}
 const plc=(rel,x,y,z,ux=1,uy=0)=>{const ax=X(`IFCAXIS2PLACEMENT3D(${P3(x,y,z)},${dz},${(ux===1&&uy===0)?dx:D3(ux,uy,0)})`);return X(`IFCLOCALPLACEMENT(${rel||'$'},${ax})`)};
 const sitePl=plc(null,0,0,0),site=X(`IFCSITE(${G('SITE')},$,'Grundstück',$,$,${sitePl},$,$,.ELEMENT.,$,$,$,$,$)`);
 const bldPl=plc(sitePl,0,0,0),bld=X(`IFCBUILDING(${G('BAU')},$,${S(PK.projekt||'Gebäude')},$,$,${bldPl},$,$,.ELEMENT.,$,$,$)`);
 X(`IFCRELAGGREGATES(${G('AGG:P')},$,$,$,${proj},(${site}))`);X(`IFCRELAGGREGATES(${G('AGG:S')},$,$,$,${site},(${bld}))`);
 const poly=pts=>{let p=pts.map(q=>[+q[0],+q[1]]).filter((q,i,a)=>i===0||Math.hypot(q[0]-a[i-1][0],q[1]-a[i-1][1])>1e-5);if(p.length>2&&Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1])<1e-5)p.pop();if(C.polyArea(p)<0)p=p.reverse();const ids=p.map(q=>P2(q[0],q[1]));return X(`IFCPOLYLINE((${ids.concat(ids[0]).join(',')}))`)};
 const ext=(pts,z0,h)=>{if(area(pts)<1e-5||h<=1e-4)return null;const pr=X(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poly(pts)})`),pos=X(`IFCAXIS2PLACEMENT3D(${P3(0,0,z0)},$,$)`);return X(`IFCEXTRUDEDAREASOLID(${pr},${pos},${dz},${R(h)})`)};
 const rectExt=(cx,cy,w,d,z0,h)=>{const pos2=X(`IFCAXIS2PLACEMENT2D(${P2(cx,cy)},$)`),pr=X(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${pos2},${R(w)},${R(d)})`),pos=X(`IFCAXIS2PLACEMENT3D(${P3(0,0,z0)},$,$)`);return X(`IFCEXTRUDEDAREASOLID(${pr},${pos},${dz},${R(h)})`)};
 const shape=(items,typ='SweptSolid')=>{items=items.filter(Boolean);if(!items.length)return '$';const rep=X(`IFCSHAPEREPRESENTATION(${body},'Body','${typ}',(${items.join(',')}))`);return X(`IFCPRODUCTDEFINITIONSHAPE($,$,(${rep}))`)};
 const matC={},matOf=nm=>matC[nm]||(matC[nm]=X(`IFCMATERIAL(${S(nm)},$,$)`)),assoc={},rel=(m,id)=>{(assoc[m]=assoc[m]||[]).push(id)};
 const lsetC={},usage=t=>{if(lsetC[t])return lsetC[t];const W=C.WT[t],ls=W.layers.map(l=>X(`IFCMATERIALLAYER(${matOf(C.MATNAME[l[0]]||l[0])},${R(l[1])},$,${S(C.MATNAME[l[0]]||l[0])},$,$,$)`)),T=W.layers.reduce((s,l)=>s+l[1],0);
  const set=X(`IFCMATERIALLAYERSET((${ls.join(',')}),${S(W.name)},$)`);return lsetC[t]=X(`IFCMATERIALLAYERSETUSAGE(${set},.AXIS2.,.NEGATIVE.,${R(T/2)},$)`)};
 const phase={},ph=(el,id)=>{const v=el.ab?'Abbruch':(el.ph==='b'?'Bestand':'Neu');(phase[v]=phase[v]||[]).push(id)};
 const ext3=[];// IsExternal
 const storeys=[];
 M.levels.forEach((lv,li)=>{
  const spl=plc(bldPl,0,0,lv.z),st=X(`IFCBUILDINGSTOREY(${G('GESCHOSS:'+lv.id)},$,${S(lv.name)},$,$,${spl},$,${S(lv.id)},.ELEMENT.,${R(lv.z)})`);storeys.push(st);
  const inS=[],spaces=[],hw=lv.h-SLAB;let spOf=null;// mod:mengen
  for(const w of M.walls.filter(w=>w.lv===lv.id)){const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E)continue;
   const loc=p=>[dot(sub(p,I.a),I.u),dot(sub(p,I.a),I.n)];
   const items=I.ly.map((l,i)=>{const pts=[[E[0].lay[i][0],I.d[i]],[E[1].lay[i][0],I.d[i]],[E[1].lay[i][1],I.d[i+1]],[E[0].lay[i][1],I.d[i+1]]];const ex=i>I.core,z0=ex&&li===0?-SLAB:0,z1=C.wandTief(w)?w.h:ex?lv.h:hw;return ext(pts,z0,z1-z0)});
   const wpl=plc(spl,I.a[0],I.a[1],0,I.u[0],I.u[1]);
   const wl=X(`IFCWALL(${G(w.id)},$,${S(C.WT[w.type].kurz)},${S(C.WT[w.type].name)},$,${wpl},${shape(items)},${S(w.id)},.STANDARD.)`);
   inS.push(wl);rel(usage(w.type),wl);ph(w,wl);if(isAW(w))ext3.push(wl);void loc;
   for(const o of C.opsOf(w)){
    const opl=plc(wpl,o.t,0,o.sill),op=X(`IFCOPENINGELEMENT(${G('OEFF:'+o.id)},$,'Öffnung',$,$,${opl},${shape([rectExt(0,0,o.w,I.T+.2,0,o.h)])},$,.OPENING.)`);
    X(`IFCRELVOIDSELEMENT(${G('VOID:'+o.id)},$,$,$,${wl},${op})`);
    const n=I.ly.length,f0=o.kind==='fenster'?(o.lage==='innen'?I.d[I.core]-.07:o.lage==='daemm'?I.d[n]:I.d[I.core+1])+.035:I.d[I.core]-.035;
    const fpl=plc(opl,0,0,0),nm=o.nr||((o.kind==='fenster'?'Fenster ':'Tür ')+Math.round(o.w*100)+'/'+Math.round(o.h*100)),shp=shape([rectExt(0,f0,o.w,o.kind==='fenster'?.07:.05,0,o.h)]);
    const fi=o.kind==='fenster'?X(`IFCWINDOW(${G(o.id)},$,${S(nm)},$,${S(o.mat||'')},${fpl},${shp},${S(o.id)},${R(o.h)},${R(o.w)},.WINDOW.,$,$)`)
     :X(`IFCDOOR(${G(o.id)},$,${S(nm)},$,$,${fpl},${shp},${S(o.id)},${R(o.h)},${R(o.w)},.DOOR.,${o.hinge==='r'?'.SINGLE_SWING_RIGHT.':'.SINGLE_SWING_LEFT.'},$)`);
    X(`IFCRELFILLSELEMENT(${G('FILL:'+o.id)},$,$,$,${op},${fi})`);inS.push(fi);ph(o,fi);if(o.kind==='fenster'&&o.mat)rel(matOf(o.mat),fi);
   }
  }
  // Decken
  const parts=slabParts(lv.id),beton=matOf(C.MATNAME.beton||'Beton');
  if(li===0&&parts.length){const sl=X(`IFCSLAB(${G('BODEN:'+lv.id)},$,'Bodenplatte',$,$,${plc(spl,0,0,0)},${shape(parts.map(p=>ext(p,-SLAB,SLAB)))},$,.BASESLAB.)`);inS.push(sl);rel(beton,sl)}
  if(parts.length){const sl=X(`IFCSLAB(${G('DECKE:'+lv.id)},$,${S('Decke über '+lv.name)},$,$,${plc(spl,0,0,0)},${shape(parts.map(p=>ext(p,hw,SLAB)))},$,.FLOOR.)`);inS.push(sl);rel(beton,sl)}
  // Räume
  for(const r of M.rooms.filter(r=>r.lv===lv.id)){const A=area(r.poly);
   const sp=X(`IFCSPACE(${G(r.id)},$,${S(r.nr||r.id)},$,${S(r.nutz||'')},${plc(spl,0,0,0)},${shape([ext(r.poly,0,hw)])},${S(r.name)},.ELEMENT.,.INTERNAL.,$)`);spaces.push(sp);(spOf||(spOf={}))[r.id]=sp;// mod:mengen
   const q=X(`IFCQUANTITYAREA('NetFloorArea',$,$,${R(A)},$)`),eq=X(`IFCELEMENTQUANTITY(${G('QTO:'+r.id)},$,'Qto_SpaceBaseQuantities',$,$,(${q}))`);X(`IFCRELDEFINESBYPROPERTIES(${G('QREL:'+r.id)},$,$,$,(${sp}),${eq})`);
   const pv=X(`IFCPROPERTYSINGLEVALUE('Nutzung SIA 416',$,IFCLABEL(${S(C.NUTZ[r.nutz]||'')}),$)`),pn=X(`IFCPROPERTYSINGLEVALUE('Raumnutzung',$,IFCLABEL(${S(r.nutz||'')}),$)`),ps=X(`IFCPROPERTYSET(${G('PSR:'+r.id)},$,'CH_Raum',$,(${pv},${pn}))`);X(`IFCRELDEFINESBYPROPERTIES(${G('PSRR:'+r.id)},$,$,$,(${sp}),${ps})`)}
  // Treppen
  for(const s of M.stairs.filter(s=>s.lv===lv.id)){const Gs=C.stairGeo(s),c=Gs.c,items=[];
   for(let k=1;k<c.n;k++){const s0=Math.max(0,(k-1)*c.g),s1=k*c.g;items.push(ext([Gs.P(s0,Gs.h),Gs.P(s1,Gs.h),Gs.P(s1,-Gs.h),Gs.P(s0,-Gs.h)],(k-1)*c.r,c.r))}
   const sx=X(`IFCSTAIR(${G(s.id)},$,${S('Treppe '+s.id)},$,$,${plc(spl,0,0,0)},${shape(items)},${S(s.id)},.STRAIGHT_RUN_STAIR.)`);inS.push(sx);ph(s,sx)}
  // Kamine
  if(li===0)for(const K of M.kamine||[]){const top=C.kOK(K);const k=X(`IFCCHIMNEY(${G(K.id)},$,${S('Kamin '+K.id)},$,$,${plc(spl,0,0,0)},${shape([ext(C.kRect(K),-SLAB,top-lv.z+SLAB)])},${S(K.id)},.NOTDEFINED.)`);inS.push(k)}
  // Dach
  if(li===M.levels.length-1){const RG=C.roofGeo();if(RG){const items=[];for(const So of RG.solids){if(!(So.dach||So.vd||So.rand))continue;/* mod:flachdach */const b=So.bot.map(p=>P3(p[0],p[1],p[2]-lv.z)),t=So.top.map(p=>P3(p[0],p[1],p[2]-lv.z));
     const face=ps=>X(`IFCFACE((${X(`IFCFACEOUTERBOUND(${X(`IFCPOLYLOOP((${ps.join(',')}))`)},.T.)`)}))`);const fs=[face([b[3],b[2],b[1],b[0]]),face([t[0],t[1],t[2],t[3]])];for(let i=0;i<4;i++){const j=(i+1)%4;fs.push(face([b[i],b[j],t[j],t[i]]))}
     items.push(X(`IFCFACETEDBREP(${X(`IFCCLOSEDSHELL((${fs.join(',')}))`)})`))}
    if(items.length){const rf=X(`IFCROOF(${G('DACH')},$,'Dach',$,$,${plc(spl,0,0,0)},${shape(items,'Brep')},'DACH',${RG.typ==='flach'?'.FLAT_ROOF.':'.GABLE_ROOF.'})`);inS.push(rf)}}}
  for(const f of C.HOOKS.ifcLevel||[])f({X,S,G,R,P2,P3,ext,shape,plc,spl,lv,li,hw,inS,matOf,rel,spOf:spOf||{}});// mod:mengen Raumoberflächen als IfcCovering
  if(inS.length)X(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${G('CONT:'+lv.id)},$,$,$,(${inS.join(',')}),${st})`);
  if(spaces.length)X(`IFCRELAGGREGATES(${G('AGGR:'+lv.id)},$,$,$,${st},(${spaces.join(',')}))`);
 });
 if(storeys.length)X(`IFCRELAGGREGATES(${G('AGG:B')},$,$,$,${bld},(${storeys.join(',')}))`);
 Object.entries(assoc).forEach(([m,ids],i)=>X(`IFCRELASSOCIATESMATERIAL(${G('MAT:'+i+':'+m)},$,$,$,(${ids.join(',')}),${m})`));
 Object.entries(phase).forEach(([v,ids])=>{const p=X(`IFCPROPERTYSINGLEVALUE('Phase',$,IFCLABEL(${S(v)}),$)`),ps=X(`IFCPROPERTYSET(${G('PSPH:'+v)},$,'CH_Bauphase',$,(${p}))`);X(`IFCRELDEFINESBYPROPERTIES(${G('PHR:'+v)},$,$,$,(${ids.join(',')}),${ps})`)});
 if(ext3.length){const p=X(`IFCPROPERTYSINGLEVALUE('IsExternal',$,IFCBOOLEAN(.T.),$)`),ps=X(`IFCPROPERTYSET(${G('PSWC')},$,'Pset_WallCommon',$,(${p}))`);X(`IFCRELDEFINESBYPROPERTIES(${G('PSWCR')},$,$,$,(${ext3.join(',')}),${ps})`)}
 const now=new Date().toISOString().slice(0,19);
 return ['ISO-10303-21;','HEADER;',"FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');",`FILE_NAME(${S((PK.projnr||'projekt')+'.ifc')},'${now}',(''),(${S(PK.buero||'')}),'BAUZENTRO CAD','BAUZENTRO CAD','');`,"FILE_SCHEMA(('IFC4'));",'ENDSEC;','DATA;',...L,'ENDSEC;','END-ISO-10303-21;'].join('\n')}

/* ---------- IFC laden (web-ifc) ---------- */
let WA=null;const REFS=[];// {id,name,rolle,objs:[{eid,typ,guid,name,pos:Float32Array,col,bb:[x0,y0,z0,x1,y1,z1]}],storeys,show}
async function webifc(){if(WA)return WA;const W=await import(WIFC+'web-ifc-api.js');const a=new W.IfcAPI();a.SetWasmPath(WIFC,true);await a.Init(undefined,true);try{a.SetLogLevel&&a.SetLogLevel(W.LogLevel?W.LogLevel.LOG_LEVEL_OFF:6)}catch(e){}WA={a,W};return WA}
async function loadIfc(buf,name,rolle){
 const {a,W}=await webifc();const mid=a.OpenModel(new Uint8Array(buf),{COORDINATE_TO_ORIGIN:false});
 const objs=new Map();
 const cb=fm=>{const id=fm.expressID;let o=objs.get(id);if(!o){o={eid:id,p:[],col:null};objs.set(id,o)}const gs=fm.geometries;
  for(let i=0;i<gs.size();i++){const pg=gs.get(i),g=a.GetGeometry(mid,pg.geometryExpressID),v=a.GetVertexArray(g.GetVertexData(),g.GetVertexDataSize()),ix=a.GetIndexArray(g.GetIndexData(),g.GetIndexDataSize()),m=pg.flatTransformation;
   for(let k=0;k<ix.length;k++){const j=ix[k]*6,x=v[j],y=v[j+1],z=v[j+2];o.p.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14])}
   if(!o.col)o.col=[pg.color.x,pg.color.y,pg.color.z,pg.color.w];if(g.delete)g.delete()}};
 a.StreamAllMeshes(mid,cb);
 try{a.StreamAllMeshesWithTypes(mid,[W.IFCSPACE],cb)}catch(e){}
 const out=[];
 for(const o of objs.values()){if(!o.p.length)continue;let typ='';try{typ=a.GetNameFromTypeCode(a.GetLineType(mid,o.eid))}catch(e){}
  let ln={};try{ln=a.GetLine(mid,o.eid)||{}}catch(e){}const val=k=>ln[k]&&ln[k].value!=null?String(ln[k].value):'';
  const pos=new Float32Array(o.p),bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<pos.length;i+=3){const X=pos[i],Y=-pos[i+2],Z=pos[i+1];if(X<bb[0])bb[0]=X;if(Y<bb[1])bb[1]=Y;if(Z<bb[2])bb[2]=Z;if(X>bb[3])bb[3]=X;if(Y>bb[4])bb[4]=Y;if(Z>bb[5])bb[5]=Z}
  out.push({eid:o.eid,typ:typ.toUpperCase(),guid:val('GlobalId'),name:val('LongName')||val('Name'),kurz:val('Name'),tag:val('Tag'),ot:val('ObjectType'),pos,col:o.col||[.7,.7,.7,1],bb})}
 const storeys=[];try{const ids=a.GetLineIDsWithType(mid,W.IFCBUILDINGSTOREY);for(let i=0;i<ids.size();i++){const l=a.GetLine(mid,ids.get(i));storeys.push({name:l.Name&&l.Name.value,z:l.Elevation?+l.Elevation.value:0})}}catch(e){}
 a.CloseModel(mid);
 const R0={id:'REF'+(REFS.length+1),name,rolle,objs:out,storeys,show:true};REFS.push(R0);return R0}
const isLeit=o=>/PIPE|DUCT|CABLE|FLOWSEGMENT|FLOWFITTING|FLOWTERMINAL|FLOWCONTROLLER/.test(o.typ);
const isTraeger=o=>/IFCBEAM|IFCCOLUMN|IFCMEMBER/.test(o.typ);
const TYPNAME={IFCWALL:'Wände',IFCWALLSTANDARDCASE:'Wände',IFCWINDOW:'Fenster',IFCDOOR:'Türen',IFCSLAB:'Decken',IFCSPACE:'Räume/Zonen',IFCSTAIR:'Treppen',IFCCHIMNEY:'Kamine',IFCROOF:'Dach',IFCBEAM:'Träger',IFCCOLUMN:'Stützen',IFCPIPESEGMENT:'Rohre',IFCDUCTSEGMENT:'Lüftungskanäle',IFCCABLECARRIERSEGMENT:'Kabeltrassen',IFCCABLESEGMENT:'Kabel',IFCFLOWSEGMENT:'Leitungen'};
function refSummary(R0){const c={};R0.objs.forEach(o=>{const k=TYPNAME[o.typ]||o.typ.replace(/^IFC/,'').toLowerCase();c[k]=(c[k]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>v+' '+k).join(' · ')}

// Grundriss eines Körpers: Punkte (x,y) in Metern
const planPts=o=>{const p=[];for(let i=0;i<o.pos.length;i+=3)p.push([o.pos[i],-o.pos[i+2]]);return p};
function minRect(pts){const h=C.hull2(pts.map(q=>[Math.round(q[0]*1e4)/1e4,Math.round(q[1]*1e4)/1e4]));if(h.length<3)return null;let best=null;
 for(let i=0;i<h.length;i++){const e=sub(h[(i+1)%h.length],h[i]);if(len(e)<1e-6)continue;const u=nrm(e),n=[-u[1],u[0]];let s0=1e9,s1=-1e9,d0=1e9,d1=-1e9;for(const q of h){const s=dot(q,u),d=dot(q,n);s0=Math.min(s0,s);s1=Math.max(s1,s);d0=Math.min(d0,d);d1=Math.max(d1,d)}
  const A=(s1-s0)*(d1-d0);if(!best||A<best.A-1e-9)best={A,u,n,s0,s1,d0,d1}}
 if(!best)return null;let {u,n,s0,s1,d0,d1}=best;if(s1-s0<d1-d0){[u,n,s0,s1,d0,d1]=[n,mul(u,-1),d0,d1,-s1,-s0]}
 if(Math.abs(u[0])>=Math.abs(u[1])?u[0]<0:u[1]<0){u=mul(u,-1);n=mul(n,-1);[s0,s1]=[-s1,-s0];[d0,d1]=[-d1,-d0]}
 const c=add(mul(u,(s0+s1)/2),mul(n,(d0+d1)/2));return{u,n,c,L:s1-s0,T:d1-d0}}
// Unterseite eines Körpers als Polygon (Raum aus IfcSpace)
function footprint(o){const p=o.pos;let zmin=1e9;for(let i=1;i<p.length;i+=3)zmin=Math.min(zmin,p[i]);const ek=new Map(),K=(x,y)=>Math.round(x*1000)+','+Math.round(y*1000),V=new Map();
 for(let i=0;i<p.length;i+=9){if(Math.abs(p[i+1]-zmin)>.01||Math.abs(p[i+4]-zmin)>.01||Math.abs(p[i+7]-zmin)>.01)continue;const vs=[0,3,6].map(j=>{const x=p[i+j],y=-p[i+j+2],k=K(x,y);V.set(k,[x,y]);return k});
  for(let j=0;j<3;j++){const a=vs[j],b=vs[(j+1)%3];if(a===b)continue;const k=a<b?a+'|'+b:b+'|'+a;ek.set(k,(ek.get(k)||0)+1)}}
 const adj=new Map();for(const [k,c] of ek){if(c!==1)continue;const [a,b]=k.split('|');(adj.get(a)||adj.set(a,[]).get(a)).push(b);(adj.get(b)||adj.set(b,[]).get(b)).push(a)}
 let best=null;const used=new Set();for(const s of adj.keys()){if(used.has(s))continue;const loop=[s];used.add(s);let prev=null,cur=s;for(let g=0;g<5000;g++){const nx=(adj.get(cur)||[]).find(q=>q!==prev&&(!used.has(q)||(q===s&&loop.length>2)));if(!nx||nx===s)break;loop.push(nx);used.add(nx);prev=cur;cur=nx}
  const pl=loop.map(k=>V.get(k));if(pl.length>2&&(!best||area(pl)>area(best)))best=pl}
 if(!best)return C.hull2(planPts(o));
 // kollineare Punkte weg
 const q=[];for(let i=0;i<best.length;i++){const a=best[(i-1+best.length)%best.length],b=best[i],c=best[(i+1)%best.length];if(Math.abs(cr(sub(b,a),sub(c,b)))>1e-6)q.push(b)}return q.length>2?q:best}

function levelFor(z){const M=C.M;let best=M.levels[0],bd=1e9;for(const l of M.levels){const d=Math.abs(z-l.z)-(z>=l.z-.4&&z<l.z+l.h-.4?10:0);if(d<bd){bd=d;best=l}}return best}
const NUTZRAT=s=>{s=(s||'').toLowerCase();return /bad|dusche|wc/.test(s)?'Bad/WC':/küche|kueche|kochen/.test(s)?'Kochen':/zimmer|schlaf/.test(s)?'Schlafen':/gang|flur|entr|korridor|treppe|vorplatz/.test(s)?'Verkehr':/keller|abstell|reduit|lager/.test(s)?'Abstellen':/technik|heiz/.test(s)?'Technik':'Wohnen'};
function uebernehmen(R0){const M=C.M,res={w:0,o:0,r:0,merged:0,typ:[]};
 // Wände: Rechteck je Körper, Schichtwände (Revit) zusammenführen
 let ws=R0.objs.filter(o=>/^IFCWALL/.test(o.typ)).map(o=>{const r=minRect(planPts(o));return r&&r.L>.2&&r.T>.02&&r.T<1.2?{...r,z0:o.bb[2],z1:o.bb[5],pts:planPts(o),n0:1}:null}).filter(Boolean);
 for(let again=true;again;){again=false;
  for(let i=0;i<ws.length&&!again;i++)for(let j=i+1;j<ws.length&&!again;j++){const A=ws[i],B=ws[j];if(Math.abs(cr(A.u,B.u))>.03)continue;if(Math.min(A.z1,B.z1)-Math.max(A.z0,B.z0)<.5)continue;
   const off=Math.abs(dot(sub(B.c,A.c),A.n));if(Math.abs(off-(A.T+B.T)/2)>.015)continue;const sa=dot(A.c,A.u),sb=dot(B.c,A.u),ov=Math.min(sa+A.L/2,sb+B.L/2)-Math.max(sa-A.L/2,sb-B.L/2);if(ov<.5*Math.min(A.L,B.L))continue;
   const pts=A.pts.concat(B.pts),r=minRect(pts);ws[i]={...r,z0:Math.min(A.z0,B.z0),z1:Math.max(A.z1,B.z1),pts,n0:A.n0+B.n0};ws.splice(j,1);res.merged++;again=true}}
 const types=Object.entries(C.WT).map(([k,t])=>[k,t.layers.reduce((s,l)=>s+l[1],0)]);
 const nw=ws.map(r=>{const lv=levelFor(r.z0+.3),t=types.reduce((b,q)=>Math.abs(q[1]-r.T)<Math.abs(b[1]-r.T)?q:b);if(Math.abs(t[1]-r.T)>.01)res.typ.push(`${fmt(r.T*100,1)} cm → ${C.WT[t[0]].kurz}`);
  return{id:null,lv:lv.id,a:add(r.c,mul(r.u,-r.L/2)),b:add(r.c,mul(r.u,r.L/2)),type:t[0],ph:'n',_r:r}});
 // Enden auf die Achse der anstossenden Wand führen (Ecken und T-Stösse)
 for(const w of nw)for(const k of ['a','b']){const P=w[k],u=nrm(sub(w.b,w.a));let bestX=null,bd=1e9;
  for(const o of nw){if(o===w||o.lv!==w.lv)continue;const uo=nrm(sub(o.b,o.a));const den=cr(u,uo);if(Math.abs(den)<.2)continue;const t=cr(sub(o.a,w.a),uo)/den,X=add(w.a,mul(u,t)),d=len(sub(X,P)),so=dot(sub(X,o.a),uo),Lo=len(sub(o.b,o.a));
   if(d<w._r.T/2+o._r.T+.05&&so>-o._r.T&&so<Lo+o._r.T&&d<bd){bd=d;bestX={X,o,so,Lo}}}
  if(bestX){w[k]=bestX.X;const o=bestX.o;if(bestX.so<o._r.T*1.01+.05)o.a=bestX.X;else if(bestX.so>bestX.Lo-o._r.T*1.01-.05)o.b=bestX.X}}
 for(const w of nw){w.id=C.nid('W');delete w._r;M.walls.push(w);res.w++}
 C.joints();
 // Öffnungen
 for(const o of R0.objs.filter(o=>o.typ==='IFCWINDOW'||o.typ==='IFCDOOR')){const pts=planPts(o),c=[(o.bb[0]+o.bb[3])/2,(o.bb[1]+o.bb[4])/2];let best=null,bd=1e9;
  for(const w of nw){const wl=C.lvOf(w.lv);if(o.bb[2]<wl.z-.3||o.bb[2]>=wl.z+wl.h-.1)continue;const I=C.info(w),s=dot(sub(c,I.a),I.u),d=Math.abs(dot(sub(c,I.a),I.n));if(s<0||s>I.L||d>I.T/2+.2)continue;if(d<bd){bd=d;best={w,I}}}
  if(!best)continue;const {w,I}=best;let s0=1e9,s1=-1e9;for(const q of pts){const s=dot(sub(q,I.a),I.u);s0=Math.min(s0,s);s1=Math.max(s1,s)}
  const lv=C.lvOf(w.lv),kind=o.typ==='IFCDOOR'?'tuer':'fenster',h=o.bb[5]-o.bb[2];if(s1-s0<.2||h<.2)continue;
  M.open.push({id:C.nid(kind==='fenster'?'F':'T'),kind,wall:w.id,tpl:'frei',t:(s0+s1)/2,w:s1-s0,h,sill:kind==='fenster'?Math.max(0,o.bb[2]-lv.z):0,mat:C.FMAT.includes(o.ot)?o.ot:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',ph:'n'});res.o++}
 // Räume (IfcSpace; Revit: Flächenzonen ohne echte Raumbegrenzung)
 for(const o of R0.objs.filter(o=>o.typ==='IFCSPACE')){const poly=footprint(o);if(!poly||area(poly)<.5)continue;const lv=levelFor(o.bb[2]+.3);M.rooms.push({id:C.nid('R'),lv:lv.id,name:o.name||o.kurz||'Raum',nutz:NUTZRAT(o.name+' '+o.kurz),poly:poly.map(q=>[q[0],q[1]])});res.r++}
 return res}

/* ---------- Sperrzonen und Träger (selbst gezeichnet) ---------- */
let zsArt='sperr',zsP0=null,zsCur=null;
const zsList=()=>C.M.sperr||(C.M.sperr=[]);
const zsBox=z=>{const lv=C.lvOf(z.lv)||{z:0};return[Math.min(z.a[0],z.b[0]),Math.min(z.a[1],z.b[1]),lv.z+z.u0,Math.max(z.a[0],z.b[0]),Math.max(z.a[1],z.b[1]),lv.z+z.u1]};
const zsName=z=>z.name||(z.art==='traeger'?'Träger '+z.id:'Sperrzone '+z.id);
function zsAdd(a,b){const lv=C.lvOf(C.M.cur),id=(()=>{let n=1;while(zsList().some(z=>z.id==='ZS'+n))n++;return 'ZS'+n})();
 const z={id,lv:lv.id,art:zsArt,a:[Math.min(a[0],b[0]),Math.min(a[1],b[1])],b:[Math.max(a[0],b[0]),Math.max(a[1],b[1])],u0:zsArt==='traeger'?lv.h-SLAB-.3:0,u1:zsArt==='traeger'?lv.h-SLAB:lv.h};zsList().push(z);return z}

/* ---------- Kollisionsprüfung ---------- */
let HITS=null,HV=-1;
const boxOv=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3]),Math.min(a[4],b[4]),Math.min(a[5],b[5])];
const boxOk=o=>o[3]-o[0]>.005&&o[4]-o[1]>.005&&o[5]-o[2]>.005;
function obbHit(bb,I,z0,z1){if(Math.min(bb[5],z1)-Math.max(bb[2],z0)<=.005)return false;const c=add(I.a,mul(I.u,I.L/2)),hx=(bb[3]-bb[0])/2,hy=(bb[4]-bb[1])/2,bc=[(bb[0]+bb[3])/2,(bb[1]+bb[4])/2],d=sub(bc,c);
 for(const ax of [[1,0],[0,1],I.u,I.n]){const rA=hx*Math.abs(ax[0])+hy*Math.abs(ax[1]),rB=I.L/2*Math.abs(dot(I.u,ax))+I.T/2*Math.abs(dot(I.n,ax));if(Math.abs(dot(d,ax))>=rA+rB-.005)return false}return true}
function pruefen(){C.joints();const M=C.M,hits=[],leit=[];REFS.forEach(R0=>R0.objs.forEach(o=>{if(isLeit(o))leit.push({o,R0})}));
 const ziele=[];
 for(const z of zsList())ziele.push({id:z.id,name:zsName(z),art:z.art==='traeger'?'traeger':'sperr',bb:zsBox(z)});
 REFS.forEach(R0=>R0.objs.forEach(o=>{if(isTraeger(o))ziele.push({id:o.guid,name:(o.name||o.kurz||'Träger')+' ('+R0.name+')',art:'traeger',bb:o.bb})}));
 for(const {o,R0} of leit){const nm=(o.name||o.kurz||TYPNAME[o.typ]||'Leitung');
  for(const z of ziele){const ov=boxOv(o.bb,z.bb);if(boxOk(ov))hits.push({sev:'f',art:z.art,leit:{guid:o.guid,name:nm,ref:R0.name},ziel:{id:z.id,name:z.name},box:ov})}
  for(const w of M.walls){const lv=C.lvOf(w.lv),I=C.infC.get(w.id);if(!I)continue;const z0=lv.z,z1=C.wandTief(w)?lv.z+w.h:lv.z+lv.h-SLAB;if(!obbHit(o.bb,I,z0,z1))continue;
   const ex=[Math.min(I.a[0],I.b[0])-I.T/2,Math.min(I.a[1],I.b[1])-I.T/2,z0,Math.max(I.a[0],I.b[0])+I.T/2,Math.max(I.a[1],I.b[1])+I.T/2,z1],ov=boxOv(o.bb,ex);
   hits.push({sev:'w',art:'wand',leit:{guid:o.guid,name:nm,ref:R0.name},ziel:{id:w.id,name:'Wand '+w.id+' ('+C.WT[w.type].kurz+')'},box:ov})}}
 hits.forEach((h,i)=>{h.i=i;const zc=(h.box[2]+h.box[5])/2;h.lv=(M.levels.find(l=>zc>=l.z&&zc<l.z+l.h)||M.levels[0]).id});
 HITS=hits;return hits}
const hitText=h=>h.art==='wand'?`${h.leit.name} durch ${h.ziel.name}: Durchbruch nötig`:h.art==='sperr'?`${h.leit.name} in ${h.ziel.name}: keine Durchbrüche erlaubt`:`${h.leit.name} durch ${h.ziel.name}: Konflikt mit Tragwerk`;

/* ---------- BCF 2.1 ---------- */
const bcfList=()=>C.M.bcf||(C.M.bcf=[]);
const STAT=[['Offen','Open'],['In Arbeit','In Progress'],['Erledigt','Resolved'],['Geschlossen','Closed']];
function idGuidMap(){const m=new Map(),M=C.M;[M.walls,M.open,M.rooms,M.stairs,M.kamine||[]].forEach(a=>a.forEach(e=>m.set(ifcGuid(e.id),e.id)));m.set(ifcGuid('DACH'),'DACH');return m}
function curView(){const vm=C.viewMode;if(vm==='d3'){const p=C.cam.position,t=C.ctl.target;return{mode:'d3',p:[p.x,p.y,p.z],t:[t.x,t.y,t.z],fov:C.cam.fov}}const pv=C.pv;return{mode:'plan',lv:C.M.cur,cx:pv.cx,cy:pv.cy,s:pv.s,h:(C.svg.clientHeight||600)/pv.s}}
function snapshot(){try{if(C.viewMode!=='d3')return null;if(C.composer)C.composer.render();else C.renderer.render(C.scene,C.cam);const src=C.renderer.domElement,w=480,h=Math.round(w*src.height/Math.max(1,src.width)),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(src,0,0,w,h);return c.toDataURL('image/jpeg',.82)}catch(e){return null}}
function newTopic(o={}){const ids=o.ids||(C.sel?[C.sel]:[...C.hl]);const comps=ids.filter(Boolean).map(id=>({g:/^[0-9A-Za-z_$]{22}$/.test(id)?id:ifcGuid(id),id:/^[0-9A-Za-z_$]{22}$/.test(id)?undefined:id}));
 const t={guid:uuid(),title:o.title||('Thema '+(bcfList().length+1)),desc:o.desc||'',status:'Offen',typ:o.typ||'Problem',autor:C.pkGet().gez||'Büro',datum:new Date().toISOString(),comps,view:o.view||curView(),snap:o.snap===undefined?snapshot():o.snap};
 bcfList().push(t);return t}
function showTopic(t){const v=t.view||{};const ids=(t.comps||[]).map(c=>c.id||idGuidMap().get(c.g)).filter(Boolean);
 if(v.mode==='d3'){if(C.viewMode!=='d3')setView('d3');setTimeout(()=>{C.cam.position.set(...v.p);C.ctl.target.set(...v.t);if(v.fov){C.cam.fov=v.fov;C.cam.updateProjectionMatrix()}C.ctl.update()},120)}
 else if(v.mode==='plan'){if(v.lv&&C.lvOf(v.lv))C.M.cur=v.lv;if(C.viewMode!=='plan')setView('plan');setTimeout(()=>{Object.assign(C.pv,{cx:v.cx,cy:v.cy,s:v.s||C.pv.s});C.renderPlan()},120)}
 if(ids.length===1)C.select(ids[0]);else if(ids.length){C.sel=null;C.hl=new Set(ids);C.refresh(false)}}
const xe=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const v3=(tag,a)=>`<${tag}><X>${R(a[0])}</X><Y>${R(a[1])}</Y><Z>${R(a[2])}</Z></${tag}>`;
const toIfc=p=>[p[0],-p[2],p[1]];// three (y oben) -> IFC (z oben)
function viewpointXml(t,vg){const v=t.view||{};let cam='';
 if(v.mode==='d3'){const d=[v.t[0]-v.p[0],v.t[1]-v.p[1],v.t[2]-v.p[2]];cam=`<PerspectiveCamera>${v3('CameraViewPoint',toIfc(v.p))}${v3('CameraDirection',toIfc(d))}${v3('CameraUpVector',[0,0,1])}<FieldOfView>${R(v.fov||40)}</FieldOfView></PerspectiveCamera>`}
 else if(v.mode==='plan'){const z=(C.lvOf(v.lv)||{z:0}).z+20;cam=`<OrthogonalCamera>${v3('CameraViewPoint',[v.cx,v.cy,z])}${v3('CameraDirection',[0,0,-1])}${v3('CameraUpVector',[0,1,0])}<ViewToWorldScale>${R(v.h||20)}</ViewToWorldScale></OrthogonalCamera>`}
 return `<?xml version="1.0" encoding="UTF-8"?>\n<VisualizationInfo Guid="${vg}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema"><Components><Selection>${(t.comps||[]).map(c=>`<Component IfcGuid="${xe(c.g)}"${c.id?` AuthoringToolId="${xe(c.id)}"`:''}/>`).join('')}</Selection><Visibility DefaultVisibility="true"/></Components>${cam}</VisualizationInfo>`}
function markupXml(t,vg,snapName){const st=(STAT.find(s=>s[0]===t.status)||STAT[0])[1];
 return `<?xml version="1.0" encoding="UTF-8"?>\n<Markup xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema"><Topic Guid="${t.guid}" TopicType="${xe(t.typ==='Problem'?'Issue':t.typ)}" TopicStatus="${st}"><Title>${xe(t.title)}</Title><CreationDate>${xe(t.datum)}</CreationDate><CreationAuthor>${xe(t.autor)}</CreationAuthor><Description>${xe(t.desc)}</Description></Topic><Viewpoints Guid="${vg}"><Viewpoint>viewpoint.bcfv</Viewpoint>${snapName?`<Snapshot>${snapName}</Snapshot>`:''}</Viewpoints></Markup>`}
let FF=null;const fflate=async()=>FF||(FF=await import(FFLATE));
async function bcfZip(){const F=await fflate(),files={'bcf.version':F.strToU8('<?xml version="1.0" encoding="UTF-8"?>\n<Version VersionId="2.1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><DetailedVersion>2.1</DetailedVersion></Version>')};
 const PK=C.pkGet();files['project.bcfp']=F.strToU8(`<?xml version="1.0" encoding="UTF-8"?>\n<ProjectExtension><Project ProjectId="${uuidHex(hex128('PROJEKT'))}"><Name>${xe(PK.projekt||'')}</Name></Project><ExtensionSchema></ExtensionSchema></ProjectExtension>`);
 for(const t of bcfList()){const vg=uuidHex(hex128('VP:'+t.guid));let sn=null;if(t.snap&&t.snap.startsWith('data:')){const ext=t.snap.startsWith('data:image/png')?'png':'jpg';sn='snapshot.'+ext;const b=atob(t.snap.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);files[t.guid+'/'+sn]=u}
  files[t.guid+'/markup.bcf']=F.strToU8(markupXml(t,vg,sn));files[t.guid+'/viewpoint.bcfv']=F.strToU8(viewpointXml(t,vg))}
 return F.zipSync(files,{level:6})}
async function bcfImport(buf){const F=await fflate(),z=F.unzipSync(new Uint8Array(buf)),dp=new DOMParser(),gm=idGuidMap();let n=0;
 const txt=k=>F.strFromU8(z[k]),q=(d,s)=>{const e=d.querySelector(s);return e?e.textContent:''},vec=(d,s)=>{const e=d.querySelector(s);return e?['X','Y','Z'].map(k=>+(e.querySelector(k)||{}).textContent||0):null};
 for(const k of Object.keys(z).filter(k=>/(^|\/)markup\.bcf$/.test(k))){const dir=k.replace(/markup\.bcf$/,''),d=dp.parseFromString(txt(k),'application/xml'),tp=d.querySelector('Topic');if(!tp)continue;
  const guid=tp.getAttribute('Guid')||uuid(),st=tp.getAttribute('TopicStatus')||'Open';const vpn=q(d,'Viewpoints Viewpoint')||'viewpoint.bcfv',snn=q(d,'Viewpoints Snapshot');let view=null,comps=[],snap=null;
  if(z[dir+vpn]){const v=dp.parseFromString(txt(dir+vpn),'application/xml');comps=[...v.querySelectorAll('Selection Component')].map(c=>{const g=c.getAttribute('IfcGuid');return{g,id:gm.get(g)}});
   if(v.querySelector('PerspectiveCamera')){const p=vec(v,'PerspectiveCamera CameraViewPoint'),dd=vec(v,'PerspectiveCamera CameraDirection'),T=a=>[a[0],a[2],-a[1]],P=T(p),D=T(dd),dl=Math.hypot(...D)||1;view={mode:'d3',p:P,t:[P[0]+D[0]/dl*8,P[1]+D[1]/dl*8,P[2]+D[2]/dl*8],fov:+q(v,'FieldOfView')||40}}
   else if(v.querySelector('OrthogonalCamera')){const p=vec(v,'OrthogonalCamera CameraViewPoint'),h=+q(v,'ViewToWorldScale')||20,lv=levelFor(p[2]-20);view={mode:'plan',lv:lv.id,cx:p[0],cy:p[1],s:(C.svg.clientHeight||600)/h,h}}}
  if(snn&&z[dir+snn]){const u=z[dir+snn];let b='';for(let i=0;i<u.length;i+=8192)b+=String.fromCharCode.apply(null,u.subarray(i,i+8192));snap='data:image/'+(/png$/i.test(snn)?'png':'jpeg')+';base64,'+btoa(b)}
  const t={guid,title:q(tp,'Title'),desc:q(tp,'Description'),status:(STAT.find(s=>s[1]===st)||[st])[0],typ:(tp.getAttribute('TopicType')==='Issue'?'Problem':tp.getAttribute('TopicType'))||'Problem',autor:q(tp,'CreationAuthor'),datum:q(tp,'CreationDate'),comps,view,snap};
  const L=bcfList(),i=L.findIndex(x=>x.guid===guid);if(i>=0)L[i]=t;else L.push(t);n++}
 return n}

/* ---------- Kosten nach BKP (SN 506 500) ---------- */
const BELAG={Wohnen:'Parkett',Schlafen:'Parkett',Kochen:'Platten','Bad/WC':'Platten',Verkehr:'Platten',Abstellen:'Hart',Technik:'Hart'};
const MATBKP={mauer:['211.6','Mauerwerk Backstein',t=>80+350*t],beton:['211.5','Wand Beton',t=>120+500*t]};
const FBKP={'Holz':['221.0',820],'Kunststoff':['221.1',620],'Holz-Metall':['221.2',980],'Metall':['221.4',1150]};
function kostenZeilen(){C.joints();const M=C.M,K=M.kosten||(M.kosten={p:{},nurNeu:false}),rows=new Map(),nurNeu=!!K.nurNeu;
 const put=(key,bkp,text,einheit,preis,menge,ids)=>{if(menge<=1e-6)return;let r=rows.get(key);if(!r){r={key,bkp,text,einheit,preisStd:preis,menge:0,ids:[]};rows.set(key,r)}r.menge+=menge;(ids||[]).forEach(i=>{if(!r.ids.includes(i))r.ids.push(i)})};
 const zaehlt=e=>!e.ab&&!(nurNeu&&e.ph==='b');
 for(const w of M.walls){const lv=C.lvOf(w.lv),hw=C.wandHm(w,lv.h-SLAB),W=C.WT[w.type],Lg=wallLens(w),ops=C.opsOf(w),oa=ops.reduce((s,o)=>s+o.w*o.h,0);
  if(w.ab){put('AB','112','Abbruch Wände','m²',85,Lg.core*hw-oa,[w.id]);continue}if(!zaehlt(w))continue;
  const cl=W.layers[Lg.I.core],t=cl[1],mb=MATBKP[cl[0]];
  if(mb)put('W:'+cl[0]+':'+Math.round(t*1000),mb[0],`${mb[1]} ${fmt(t*100,1).replace(/\.0$/,'')} cm`,'m²',Math.round(mb[2](t)/5)*5,Lg.core*hw-oa,[w.id]);
  else put('LW','271.1','Leichtbauwand Gips, mit Ständer','m²',125,Lg.core*hw-oa,[w.id]);
  const di=W.layers.findIndex(l=>l[0]==='daemm');if(di>=0){const dt=W.layers[di][1];put('WD:'+Math.round(dt*1000),'226.2',`Verputzte Aussenwärmedämmung ${Math.round(dt*100)} cm`,'m²',Math.round((95+4.5*dt*100)/5)*5,Lg.out*lv.h-oa,[w.id])}
  if(mb){const faces=isAW(w)?[W.layers[0][0]==='daemm'?Lg.f1:Lg.f0]:[Lg.f0,Lg.f1];put('PI','271.0','Innenputz Wände (Grundputz, Abrieb)','m²',42,faces.reduce((s,f)=>s+f*hw-oa,0),[w.id])}}
 for(const o of M.open){if(!zaehlt(o))continue;const w=M.walls.find(x=>x.id===o.wall);
  if(o.kind==='fenster'){const fb=FBKP[o.mat]||FBKP['Holz-Metall'];put('F:'+o.mat,fb[0],'Fenster '+(o.mat||'Holz-Metall'),'m²',fb[1],o.w*o.h,[o.id])}
  else if(w&&isAW(w))put('HT','221.6','Hauseingangstür','Stk',4800,1,[o.id]);else put('IT','273.0','Innentür mit Zarge','Stk',1350,1,[o.id])}
 M.levels.forEach((lv,li)=>{const A=slabParts(lv.id).reduce((s,p)=>s+area(p),0);if(li===0)put('BOD','211.5','Bodenplatte Beton 22 cm','m²',165,A,['BODEN:'+lv.id]);put('DEC','211.5','Decke Beton 22 cm','m²',175,A,['DECKE:'+lv.id])});
 for(const r of M.rooms){const A=area(r.poly),b=r.belag||(()=>{const k=C.belagArt&&C.bwd?C.belagArt(C.bwd(r)[0]):'';return k==='parkett'?'Parkett':k==='platten'?'Platten':k==='hart'?'Hart':''})()||BELAG[r.nutz]||'Platten';/* Belag aus dem Raumstempel */const AB=A+(C.tuerBelag?C.tuerBelag.m2(r):0);/* mod:tuerbelag Türöffnungen */put('UB','281.0','Unterlagsboden schwimmend mit Dämmung','m²',58,AB,[r.id]);
  put('B:'+b,{Parkett:'281.7',Platten:'281.6',Hart:'281.1'}[b]||'281.0',{Parkett:'Bodenbelag Parkett',Platten:'Bodenbelag Platten',Hart:'Bodenbelag fugenlos/Anstrich'}[b]||'Bodenbelag '+b,'m²',{Parkett:125,Platten:145,Hart:45}[b]||100,AB,[r.id]);
  put('PD','271.0','Deckenputz Weissputz','m²',38,A,[r.id])}
 for(const s of M.stairs)if(zaehlt(s))put('TR','211.5','Treppe Ortbeton, gerader Lauf','Stk',7500,1,[s.id]);
 const RG=C.roofGeo();if(RG){const A=(RG.s1-RG.s0)*(RG.ce1-RG.ce0)/(RG.typ==='flach'?1:Math.cos(RG.a));put('DA','224.0',RG.typ==='flach'?'Flachdach, Abdichtung und Dämmung':'Steildach, Ziegeleindeckung mit Unterdach','m²',RG.typ==='flach'?210:185,A,['DACH'])}
 for(const f of C.HOOKS.kostenZeilen||[])f(put);// mod:sanitas – weitere Zeilen (z. B. BKP 251 Sanitärapparate)
 const out=[...rows.values()].map(r=>{const preis=K.p[r.key]!=null?+K.p[r.key]:r.preisStd,menge=Math.round(r.menge*100)/100;return{key:r.key,bkp:r.bkp,text:r.text+(r.key.startsWith('F:')?` (${r.ids.length} Stk)`:''),menge,einheit:r.einheit,preis,betrag:Math.round(menge*preis*100)/100,bauteilIds:r.ids}});
 out.sort((a,b)=>a.bkp.localeCompare(b.bkp)||a.text.localeCompare(b.text));return out}
const kostenSumme=z=>z.reduce((s,r)=>s+r.betrag,0);
function kostenCsv(){const z=kostenZeilen(),q=s=>{s=String(s);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s},n=v=>String(v).replace('.','.');
 return '\ufeff'+['bkp;text;menge;einheit;preis;betrag;bauteilIds'].concat(z.map(r=>[r.bkp,r.text,n(r.menge),r.einheit,n(r.preis),n(r.betrag),r.bauteilIds.join(' ')].map(q).join(';'))).join('\r\n')}
function kostenJson(){const z=kostenZeilen(),PK=C.pkGet();return JSON.stringify({format:'bauzentro-kv-1',quelle:'BAUZENTRO CAD',projekt:PK.projekt,projnr:PK.projnr,datum:new Date().toISOString().slice(0,10),waehrung:'CHF',mwst:'exkl.',positionen:z.map(r=>({bkp:r.bkp,text:r.text,menge:r.menge,einheit:r.einheit,preis:r.preis,betrag:r.betrag,bauteilIds:r.bauteilIds})),total:Math.round(kostenSumme(z)*100)/100},null,1)}

/* ---------- Fenster «Austausch» ---------- */
let TAB=null;
function css(){if($('#axcss'))return;const s=document.createElement('style');s.id='axcss';s.textContent=`
#axp{position:absolute;top:10px;right:10px;bottom:10px;width:min(560px,calc(100% - 20px));background:#fff;border:1px solid var(--rand,#ddd);border-radius:12px;box-shadow:0 6px 24px #0002;z-index:6;display:flex;flex-direction:column;font-size:13px}
#axp .axh{display:flex;gap:4px;align-items:center;padding:8px 8px 0;border-bottom:1px solid var(--rand,#ddd)}
#axp .axh button{border:0;background:none;padding:7px 10px;cursor:pointer;border-bottom:2px solid transparent;font:inherit}#axp .axh button.on{border-bottom-color:#0a84ff;font-weight:600}
#axp .axh .x{margin-left:auto;font-size:18px;padding:2px 8px}
#axp .axb{overflow:auto;padding:10px 12px;flex:1}
#axp table{width:100%;border-collapse:collapse}#axp td,#axp th{padding:3px 4px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}#axp th{font-weight:600;color:#666;font-size:12px}
#axp td.n,#axp th.n{text-align:right;white-space:nowrap}#axp tr.grp td{background:#f6f6f4;font-weight:600}#axp tr.tot td{font-weight:700;border-top:2px solid #333}
#axp input.kp{width:64px;text-align:right;padding:2px 4px;border:1px solid #ddd;border-radius:5px;font:inherit}
#axp .lst>div{padding:6px 8px;border:1px solid #eee;border-radius:8px;margin:4px 0;cursor:pointer}#axp .lst>div.f{border-left:4px solid #e3261f}#axp .lst>div.w{border-left:4px solid #f2a200}#axp .lst>div.on{background:#eef5ff}
#axp .row2{display:grid;grid-template-columns:96px 1fr;gap:6px;align-items:center;margin:5px 0}#axp .row2 input,#axp .row2 select,#axp .row2 textarea{width:100%;box-sizing:border-box;padding:4px 6px;border:1px solid #ddd;border-radius:6px;font:inherit}
#axp img.snap{max-width:100%;border-radius:6px;border:1px solid #eee}#axp h4{margin:10px 0 4px;font-size:13px}`;document.head.appendChild(s)}
function openAx(tab){css();TAB=tab;let p=$('#axp');if(!p){p=document.createElement('div');p.id='axp';$('#view').appendChild(p);p.addEventListener('click',axClick);p.addEventListener('change',axChange)}renderAx()}
function closeAx(){TAB=null;const p=$('#axp');if(p)p.remove()}
const TABS=[['kosten','Kosten BKP'],['bcf','BCF-Themen'],['koll','Kollision'],['ifc','IFC / Referenz']];
let bcfSel=null;
function renderAx(){const p=$('#axp');if(!p||!TAB)return;let b='';
 if(TAB==='kosten'){const z=kostenZeilen(),K=C.M.kosten;let last='',h='';const grp={};z.forEach(r=>{const g=r.bkp.slice(0,3);grp[g]=(grp[g]||0)+r.betrag});
  z.forEach(r=>{const g=r.bkp.slice(0,3);if(g!==last){h+=`<tr class="grp"><td>${g}</td><td>${esc(BKPN[g]||'')}</td><td></td><td></td><td class="n">${chf(grp[g])}</td></tr>`;last=g}
   h+=`<tr data-kids="${esc(r.bauteilIds.join(' '))}" data-key="${esc(r.key)}"><td>${r.bkp}</td><td>${esc(r.text)}</td><td class="n">${fmt(r.menge,r.einheit==='Stk'?0:2)} ${r.einheit}</td><td class="n"><input class="kp" data-kp="${esc(r.key)}" value="${r.preis}" title="Kennwert CHF je ${r.einheit}"></td><td class="n">${chf(r.betrag)}</td></tr>`});
  b=`<p class="sub" style="margin:0 0 6px">Mengen live aus dem Modell, Kennwerte in CHF (Richtwerte, exkl. MWST). Kennwert ändern = gilt für das ganze Projekt. Zeile anklicken markiert die Bauteile.</p>
  <label style="display:block;margin:0 0 6px"><input type="checkbox" data-ax="nurneu" ${K&&K.nurNeu?'checked':''}> nur neue Bauteile (Umbau: Bestand ohne Kosten, Abbruch separat)</label>
  <table><tr><th>BKP</th><th>Arbeit</th><th class="n">Menge</th><th class="n">CHF/Einh.</th><th class="n">CHF</th></tr>${h}<tr class="tot"><td></td><td>Total Gebäude (BKP 2)</td><td></td><td></td><td class="n" id="axsum">${chf(kostenSumme(z))}</td></tr></table>
  <div class="btns"><button class="ib" data-ax="kcsv">Export CSV</button><button class="ib" data-ax="kjson">Export JSON (für BAUZENTRO-KV)</button><button class="ib" data-ax="kreset">Kennwerte zurücksetzen</button></div>`}
 if(TAB==='bcf'){const L=bcfList(),t=L.find(x=>x.guid===bcfSel);
  b=`<div class="btns" style="margin-top:0"><button class="ib" data-ax="bnew">+ Thema aus aktueller Ansicht</button><button class="ib" data-ax="bexp" ${L.length?'':'disabled'}>Export .bcfzip</button><button class="ib" data-ax="bimp">BCF laden</button></div>
  <p class="sub" style="margin:6px 0">Thema = Frage oder Problem mit Kamerastandpunkt und Bauteilen (BCF 2.1, für Fachplaner und Revit/Archicad). Gewählte Bauteile werden mitgenommen.</p>
  <div class="lst">${L.map(x=>`<div data-bt="${x.guid}" class="${x.guid===bcfSel?'on':''}"><b>${esc(x.title)}</b> · ${esc(x.status)}<br><span class="sub">${esc((x.desc||'').slice(0,90))}${x.comps&&x.comps.length?' · '+x.comps.length+' Bauteil(e)':''}</span></div>`).join('')||'<p class="sub">Noch keine Themen.</p>'}</div>
  ${t?`<h4>Thema bearbeiten</h4><div class="row2"><label>Titel</label><input data-bf="title" value="${esc(t.title)}"></div><div class="row2"><label>Beschreibung</label><textarea data-bf="desc" rows="3">${esc(t.desc)}</textarea></div>
  <div class="row2"><label>Status</label><select data-bf="status">${STAT.map(s=>`<option ${s[0]===t.status?'selected':''}>${s[0]}</option>`).join('')}</select></div><div class="row2"><label>Art</label><select data-bf="typ">${['Problem','Frage','Hinweis','Kollision'].map(s=>`<option ${s===t.typ?'selected':''}>${s}</option>`).join('')}</select></div>
  <p class="sub">${esc(t.autor||'')} · ${esc((t.datum||'').slice(0,10))} · Ansicht: ${t.view?t.view.mode==='d3'?'3D-Kamera':'Grundriss':'–'} · Bauteile: ${esc((t.comps||[]).map(c=>c.id||c.g).join(', ')||'–')}</p>
  ${t.snap?`<img class="snap" src="${t.snap}">`:''}<div class="btns"><button class="ib" data-ax="bshow">Ansicht zeigen</button><button class="ib" data-ax="bcam">Ansicht aktualisieren</button><button class="ib rot" data-ax="bdel">Löschen</button></div>`:''}`}
 if(TAB==='koll'){const H=HITS;const nf=H?H.filter(h=>h.sev==='f').length:0,nw=H?H.length-nf:0;const nl=REFS.reduce((s,R0)=>s+R0.objs.filter(isLeit).length,0);
  b=`<p class="sub" style="margin:0 0 6px">Leitungen aus Fachplaner-IFC (HLKS, Elektro) gegen Wände, Träger (Ingenieur-IFC oder selbst gezeichnet) und Sperrzonen. Prüfung über Hüllquader.</p>
  <p>${REFS.length?REFS.map(R0=>`${esc(R0.name)} (${R0.rolle==='fach'?'Fachplaner':R0.rolle==='ing'?'Ingenieur':'Architektur'})`).join(', '):'Noch kein Fachplaner-Modell geladen.'} · ${nl} Leitungen · ${zsList().length} Sperrzonen/Träger</p>
  <div class="btns" style="margin-top:0"><button class="ib" data-ax="lfach">Fachplaner-IFC laden</button><button class="ib" data-ax="ling">Ingenieur-IFC laden</button><button class="ib" data-ax="zs">Sperrzone zeichnen</button><button class="ib" data-ax="kp">Prüfen</button></div>
  ${H?`<h4>${H.length?`${nf} Konflikt(e), ${nw} Durchbruch/Durchbrüche`:'Keine Kollisionen.'}</h4><div class="lst">${H.map(h=>`<div class="${h.sev}" data-hit="${h.i}"><b>${h.sev==='f'?'Konflikt':'Durchbruch'}</b> · ${esc(C.lvOf(h.lv).name)}: ${esc(hitText(h))}<br><span class="sub">${esc(h.leit.ref)} · Höhe +${fmt(h.box[2])} bis +${fmt(h.box[5])}</span> <button class="ib" data-ax="hbcf" data-h="${h.i}" style="float:right;padding:2px 7px">als BCF-Thema</button></div>`).join('')}</div>`:''}`}
 if(TAB==='ifc'){b=`<h4>Export</h4><div class="btns" style="margin-top:0"><button class="ib" data-ax="xifc">IFC4 herunterladen</button><button class="ib" data-ax="xdxf">DXF (für DWG-Programme)</button></div>
  <div class="row2"><label>LV95 E / N</label><span><input data-ax="e" style="width:46%" placeholder="2 600 000" value="${esc(C.M.lv95?C.M.lv95.e:'')}"> <input data-ax="n" style="width:46%" placeholder="1 200 000" value="${esc(C.M.lv95?C.M.lv95.n:'')}"></span></div>
  <p class="sub">Optional: Landeskoordinaten des Nullpunkts (IfcMapConversion, EPSG:2056). DWG kann der Browser nicht schreiben – DXF öffnet jedes DWG-Programm.</p>
  <h4>Laden</h4><div class="btns" style="margin-top:0"><button class="ib" data-ax="larch">Architektur-IFC als Referenz</button><button class="ib" data-ax="lfach">Fachplaner-IFC</button><button class="ib" data-ax="ling">Ingenieur-IFC</button></div>
  <p class="sub">Referenzmodelle erscheinen im 3D halbtransparent. Revit-IFC: Schichtwände werden zu einer Wand zusammengeführt, Räume kommen aus den Flächenzonen (IfcSpace). Referenzen bleiben bis zum Neuladen der Seite.</p>
  ${REFS.map(R0=>`<div style="border:1px solid #eee;border-radius:8px;padding:6px 8px;margin:4px 0"><b>${esc(R0.name)}</b> · ${R0.rolle==='fach'?'Fachplaner':R0.rolle==='ing'?'Ingenieur':'Architektur'}<br><span class="sub" data-refsum="${R0.id}">${esc(refSummary(R0))}</span>
   <div class="btns"><label><input type="checkbox" data-ax="rshow" data-r="${R0.id}" ${R0.show?'checked':''}> im 3D zeigen</label><button class="ib" data-ax="ruse" data-r="${R0.id}">Wände, Öffnungen, Räume übernehmen</button><button class="ib rot" data-ax="rdel" data-r="${R0.id}">Entfernen</button></div></div>`).join('')}`}
 p.innerHTML=`<div class="axh">${TABS.map(t=>`<button data-tab="${t[0]}" class="${t[0]===TAB?'on':''}">${t[1]}</button>`).join('')}<button class="x" data-ax="close" title="Schliessen">×</button></div><div class="axb">${b}</div>`}
const BKPN={112:'Abbrüche',211:'Baumeisterarbeiten',221:'Fenster, Aussentüren',224:'Bedachungsarbeiten',226:'Fassadenputze',271:'Gipserarbeiten',273:'Schreinerarbeiten',281:'Bodenbeläge'};
function pick(accept,cb){const i=document.createElement('input');i.type='file';i.accept=accept;i.style.display='none';i.id='axfile';document.body.appendChild(i);i.onchange=async()=>{const f=i.files[0];i.remove();if(f)await cb(f)};i.click()}
async function ladeIfc(rolle){pick('.ifc',async f=>{C.say('IFC wird gelesen …');try{const R0=await loadIfc(await f.arrayBuffer(),f.name,rolle);C.say(`${f.name}: ${refSummary(R0)||'keine Körper'}. Im 3D als Referenz sichtbar.`);C.refresh(true);if(rolle!=='arch'&&TAB==='koll'&&HITS)pruefen();renderAx()}catch(e){C.say('IFC konnte nicht gelesen werden: '+(e&&e.message||e))}})}
async function axClick(e){const t=e.target.closest('[data-tab],[data-ax],[data-bt],[data-hit],tr[data-kids]');if(!t)return;
 if(t.dataset.tab){TAB=t.dataset.tab;return renderAx()}
 const a=t.dataset.ax;
 if(t.dataset.bt&&!a){bcfSel=t.dataset.bt;renderAx();const x=bcfList().find(q=>q.guid===bcfSel);if(x)showTopic(x);return}
 if(t.dataset.hit!==undefined&&!a){const h=HITS[+t.dataset.hit];if(h){C.M.cur=h.lv;if(C.viewMode!=='plan'&&C.viewMode!=='d3')setView('plan');if(C.viewMode==='plan'){C.pv.cx=(h.box[0]+h.box[3])/2;C.pv.cy=(h.box[1]+h.box[4])/2}if(/^W/.test(h.ziel.id)||/^ZS/.test(h.ziel.id))C.select(h.ziel.id);else C.refresh(false)}return}
 if(t.dataset.kids!==undefined&&!a){const ids=t.dataset.kids.split(' ').filter(i=>C.findAny(i));C.sel=null;C.hl=new Set(ids);C.refresh(false);return}
 if(a==='close')return closeAx();
 if(a==='kcsv'){if(await C.dl((C.pkGet().projnr||'projekt')+'_kosten_bkp.csv',kostenCsv(),'text/csv'))C.say('Kostenliste als CSV gespeichert (Felder bkp, text, menge, einheit, preis, betrag, bauteilIds).');return}
 if(a==='kjson'){if(await C.dl((C.pkGet().projnr||'projekt')+'_kosten_bkp.json',kostenJson(),'application/json'))C.say('Kostenliste als JSON gespeichert – BAUZENTRO-KV kann sie übernehmen.');return}
 if(a==='kreset'){C.M.kosten.p={};C.commit();renderAx();return}
 if(a==='bnew'){const tp=newTopic();bcfSel=tp.guid;C.commit();renderAx();C.say('Thema angelegt'+(tp.comps.length?' mit '+tp.comps.length+' Bauteil(en)':'')+'. Titel und Beschreibung unten ergänzen.');return}
 if(a==='bshow'){const x=bcfList().find(q=>q.guid===bcfSel);if(x)showTopic(x);return}
 if(a==='bcam'){const x=bcfList().find(q=>q.guid===bcfSel);if(x){x.view=curView();const s=snapshot();if(s)x.snap=s;C.commit();renderAx()}return}
 if(a==='bdel'){C.M.bcf=bcfList().filter(q=>q.guid!==bcfSel);bcfSel=null;C.commit();renderAx();return}
 if(a==='bexp'){try{const z=await bcfZip();if(await C.dl((C.pkGet().projnr||'projekt')+'_themen.bcfzip',new Blob([z],{type:'application/zip'}),'application/zip'))C.say(bcfList().length+' Thema/Themen als BCF 2.1 gespeichert.')}catch(err){C.say('BCF-Export nicht möglich: '+err.message)}return}
 if(a==='bimp'){pick('.bcfzip,.bcf,.zip',async f=>{try{const n=await bcfImport(await f.arrayBuffer());C.commit();renderAx();C.say(n+' Thema/Themen geladen.')}catch(err){C.say('BCF konnte nicht gelesen werden: '+err.message)}});return}
 if(a==='lfach')return ladeIfc('fach');if(a==='ling')return ladeIfc('ing');if(a==='larch')return ladeIfc('arch');
 if(a==='zs'){closeAx();C.setTool('sperr');C.say('Sperrzone: zwei Ecken im Grundriss anklicken. Danach links «Kollisionsprüfung».');return}
 if(a==='kp'){const H=pruefen();C.refresh(true);renderAx();C.say(H.length?`${H.filter(h=>h.sev==='f').length} Konflikt(e) und ${H.filter(h=>h.sev==='w').length} Durchbruch/Durchbrüche – rot markiert im Plan und im 3D.`:'Keine Kollisionen gefunden.');return}
 if(a==='hbcf'){e.stopPropagation();const h=HITS[+t.dataset.h];if(!h)return;const c=[(h.box[0]+h.box[3])/2,(h.box[1]+h.box[4])/2,(h.box[2]+h.box[5])/2],P=[c[0]-4,c[2]+3.5,-(c[1]-5)],T=[c[0],c[2],-c[1]];
  const ids=[h.ziel.id,h.leit.guid].filter(Boolean);const tp=newTopic({title:(h.sev==='f'?'Kollision: ':'Durchbruch: ')+h.leit.name,desc:hitText(h)+` (Höhe +${fmt(h.box[2])} bis +${fmt(h.box[5])}, ${C.lvOf(h.lv).name}).`,typ:'Kollision',ids,view:{mode:'d3',p:P,t:T,fov:40},snap:null});
  bcfSel=tp.guid;C.commit();C.say('BCF-Thema angelegt: '+tp.title);return}
 if(a==='xifc')return exportIfc();if(a==='xdxf')return C.doExport('dxf').then(r=>r&&C.say(r));
 if(a==='rdel'){const i=REFS.findIndex(R0=>R0.id===t.dataset.r);if(i>=0)REFS.splice(i,1);if(HITS)pruefen();C.refresh(true);renderAx();return}
 if(a==='ruse'){const R0=REFS.find(q=>q.id===t.dataset.r);if(!R0)return;const r=uebernehmen(R0);C.commit();renderAx();
  C.say(`Übernommen: ${r.w} Wände${r.merged?` (${r.merged} Schichtwände zusammengeführt)`:''}, ${r.o} Fenster/Türen, ${r.r} Räume.${r.typ.length?' Wandtyp angenähert: '+[...new Set(r.typ)].slice(0,4).join(', ')+'.':''}`);return}}
function axChange(e){const t=e.target,d=t.dataset;
 if(d.kp!==undefined){const v=parseFloat(String(t.value).replace(/[’' ]/g,'').replace(',','.'));if(!isFinite(v))return;const K=C.M.kosten||(C.M.kosten={p:{}});K.p[d.kp]=v;C.commit();renderAx();return}
 if(d.ax==='nurneu'){C.M.kosten.nurNeu=t.checked;C.commit();renderAx();return}
 if(d.bf){const x=bcfList().find(q=>q.guid===bcfSel);if(x){x[d.bf]=t.value;C.commit();renderAx()}return}
 if(d.ax==='rshow'){const R0=REFS.find(q=>q.id===d.r);if(R0){R0.show=t.checked;C.refresh(true)}return}
 if(d.ax==='e'||d.ax==='n'){const v=parseFloat(String(t.value).replace(/[’' ]/g,''));C.M.lv95=Object.assign({},C.M.lv95||{});C.M.lv95[d.ax]=isFinite(v)?v:'';C.save();return}}
async function exportIfc(){try{const L=C.M.lv95||{},txt=ifcText({e:+L.e||0,n:+L.n||0});if(await C.dl((C.pkGet().projnr||'projekt')+'.ifc',txt,'application/x-step')){const c=k=>(txt.match(new RegExp('='+k+'\\(','g'))||[]).length;C.say(`IFC4 gespeichert: ${c('IFCBUILDINGSTOREY')} Geschosse, ${c('IFCWALL')} Wände mit Schichtaufbau, ${c('IFCWINDOW')} Fenster, ${c('IFCDOOR')} Türen, ${c('IFCSPACE')} Räume, ${c('IFCSLAB')} Decken${c('IFCROOF')?', Dach':''}.`)}}catch(e){C.say('IFC-Export nicht möglich: '+e.message)}}

/* ---------- Anbindung an den Kern ---------- */
C.TOOLS.push(['sperr','Sperrzone','Z','<rect x="4" y="6" width="16" height="12" stroke-dasharray="3 2"/><path d="M4 6l16 12M20 6L4 18"/>']);
C.HOOKS.start.push(()=>{zsList();if(!C.M.bcf)C.M.bcf=[];
 // Export-Menü: DXF klar benennen, IFC/BCF/Kosten dazu
 const m=$('#expm');if(m&&!m.querySelector('[data-axe]')){const dxf=m.querySelector('[data-ex="dxf"]');if(dxf)dxf.innerHTML='DXF (für DWG-Programme)<small>DWG kann der Browser nicht schreiben – DXF öffnet AutoCAD, Archicad, Revit</small>';
  m.insertAdjacentHTML('beforeend','<button data-axe="ifc">IFC4 herunterladen<small>Geschosse, Wände mit Schichten, Öffnungen, Decken, Räume, Treppen, Dach</small></button><button data-axe="bcf">BCF-Themen (.bcfzip)<small>Themen mit Kamera und Bauteilen, BCF 2.1</small></button><button data-axe="kcsv">Kosten nach BKP (CSV)<small>für BAUZENTRO-KV und Excel</small></button><button data-axe="laden">IFC / BCF laden …<small>Referenzmodell, Fachplaner, Themen</small></button>');
  m.addEventListener('click',async e=>{const b=e.target.closest('[data-axe]');if(!b)return;e.stopPropagation();m.classList.remove('on');const k=b.dataset.axe;
   if(k==='ifc')return exportIfc();if(k==='bcf'){if(!bcfList().length){openAx('bcf');return C.say('Noch keine BCF-Themen – «+ Thema aus aktueller Ansicht».')}const z=await bcfZip();if(await C.dl((C.pkGet().projnr||'projekt')+'_themen.bcfzip',new Blob([z],{type:'application/zip'}),'application/zip'))C.say('BCF gespeichert.');return}
   if(k==='kcsv'){if(await C.dl((C.pkGet().projnr||'projekt')+'_kosten_bkp.csv',kostenCsv(),'text/csv'))C.say('Kostenliste als CSV gespeichert.');return}
   if(k==='laden')openAx('ifc')})}});
C.HOOKS.pb.push(({li,g})=>g('ax','Austausch',li('xa:kosten','Kosten nach BKP',TAB==='kosten')+li('xa:bcf','BCF-Themen ('+bcfList().length+')',TAB==='bcf')+li('xa:koll','Kollisionsprüfung',TAB==='koll')+li('xa:ifc','IFC / Referenzmodelle',TAB==='ifc')));
C.HOOKS.pbClick.push((k,v)=>{if(k!=='xa')return false;if(TAB===v)closeAx();else openAx(v);return true});
C.HOOKS.refresh.push(()=>{if(HITS&&HV!==C.VER){HV=C.VER;const n=JSON.stringify(HITS.map(h=>h.box));pruefen();if(n!==JSON.stringify(HITS.map(h=>h.box)))setTimeout(()=>C.refresh(true),0)}if(!TAB)return;const a=document.activeElement;if(a&&a.closest&&a.closest('#axp')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;renderAx()});
C.HOOKS.toolOpt.push(t=>t==='sperr'?`<h4>Sperrzone / Träger</h4><button class="tpl ${zsArt==='sperr'?'on':''}" data-zsart="sperr">Sperrzone<small>hier keine Durchbrüche, ganze Geschosshöhe</small></button><button class="tpl ${zsArt==='traeger'?'on':''}" data-zsart="traeger">Träger / Unterzug<small>30 cm unter der Decke</small></button><p class="sub">Zwei Ecken anklicken.</p>`:'');
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-zsart]');if(b){zsArt=b.dataset.zsart;C.toolOpt()}});
C.HOOKS.down.push((e,p)=>{if(C.tool!=='sperr'||e.button!==0)return false;const sp=C.snapPoint(p,{faces:true}).p;if(!zsP0){zsP0=sp;zsCur=sp;C.renderPlan();return true}
 if(Math.abs(sp[0]-zsP0[0])<.05||Math.abs(sp[1]-zsP0[1])<.05){C.say('Zu schmal – zweite Ecke diagonal anklicken.');return true}
 const z=zsAdd(zsP0,sp);zsP0=null;zsCur=null;C.setTool('sel');C.commitSel(z.id);C.say((z.art==='traeger'?'Träger':'Sperrzone')+' gesetzt. Höhen rechts anpassen, dann Kollisionsprüfung.');return true});
C.HOOKS.move.push((e,p)=>{if(C.tool!=='sperr'||!zsP0)return false;zsCur=C.snapPoint(p,{faces:true}).p;C.renderPlan();return false});
C.HOOKS.keys.push((e,k)=>{if(k==='escape'&&zsP0){zsP0=null;C.renderPlan();return true}if((k==='delete'||k==='backspace')&&C.sel&&/^ZS\d/.test(C.sel)&&zsList().some(z=>z.id===C.sel)){/* nur Sperrflächen; Symbole (auch ZS…) löscht ihr eigenes Modul */C.M.sperr=zsList().filter(z=>z.id!==C.sel);C.sel=null;C.commit();return true}return false});
C.HOOKS.planDraw.push(lv=>{let o='';const sw=C.lw(.35);
 for(const z of zsList().filter(z=>z.lv===lv)){const r=[[z.a[0],z.a[1]],[z.b[0],z.a[1]],[z.b[0],z.b[1]],[z.a[0],z.b[1]]],on=C.sel===z.id,col=on?'#0a84ff':z.art==='traeger'?'#555':'#e3261f',c=C.W2S([(z.a[0]+z.b[0])/2,(z.a[1]+z.b[1])/2]);
  o+=`<g data-id="${z.id}"><polygon points="${C.PL(r)}" fill="${z.art==='traeger'?'rgba(120,120,120,.10)':'rgba(227,38,31,.07)'}" stroke="${col}" stroke-width="${sw}" stroke-dasharray="${z.art==='traeger'?'8 3 2 3':'6 4'}"/>`+
   (z.art==='traeger'?'':`<polyline points="${C.PL([r[0],r[2]])}" stroke="${col}" stroke-width="${C.lw(.18)}" fill="none"/><polyline points="${C.PL([r[1],r[3]])}" stroke="${col}" stroke-width="${C.lw(.18)}" fill="none"/>`)+
   `<text x="${c[0]}" y="${c[1]-3}" text-anchor="middle" font-size="${Math.max(9,C.T(2))}" fill="${col}" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(z.art==='traeger'?'UZ UK +'+fmt((C.lvOf(z.lv).z)+z.u0):'SPERRZONE')}</text></g>`}
 if(zsP0&&zsCur&&C.tool==='sperr')o+=`<polygon points="${C.PL([zsP0,[zsCur[0],zsP0[1]],zsCur,[zsP0[0],zsCur[1]]])}" fill="rgba(227,38,31,.06)" stroke="#e3261f" stroke-width="${sw}" stroke-dasharray="6 4"/>`;
 for(const h of (HITS||[]).filter(h=>h.lv===lv)){const b=h.box,r=[[b[0],b[1]],[b[3],b[1]],[b[3],b[4]],[b[0],b[4]]],c=C.W2S([(b[0]+b[3])/2,(b[1]+b[4])/2]),rr=Math.max(8,C.T(3));
  o+=`<g data-hit="${h.i}"><polygon points="${C.PL(r)}" fill="${h.sev==='f'?'rgba(227,38,31,.55)':'rgba(242,162,0,.5)'}" stroke="#e3261f" stroke-width="${C.lw(.25)}"/><circle cx="${c[0]}" cy="${c[1]}" r="${rr}" fill="none" stroke="#e3261f" stroke-width="${C.lw(.5)}"/></g>`}
 // Leitungen aus Fachplaner-Modellen als Umriss im Grundriss
 const L=C.lvOf(lv);for(const R0 of REFS){if(!R0.show)continue;for(const ob of R0.objs){if(!isLeit(ob))continue;const zc=(ob.bb[2]+ob.bb[5])/2;if(zc<L.z||zc>=L.z+L.h)continue;const b=ob.bb;o+=`<polygon points="${C.PL([[b[0],b[1]],[b[3],b[1]],[b[3],b[4]],[b[0],b[4]]])}" fill="rgba(0,140,200,.12)" stroke="#008cc8" stroke-width="${C.lw(.18)}" stroke-dasharray="4 2"/>`}}
 return o});
C.HOOKS.props.push((el,id)=>{if(!id||!/^ZS\d/.test(id))return null;const z=zsList().find(q=>q.id===id);if(!z)return null;const lv=C.lvOf(z.lv);
 return `<p class="ttl">${esc(zsName(z))}</p><p class="sub">${z.art==='traeger'?'Träger/Unterzug (Kollisionsprüfung: Konflikt)':'Sperrzone: hier keine Durchbrüche'} · ${fmt(z.b[0]-z.a[0])} × ${fmt(z.b[1]-z.a[1])} m</p>`+
  C.row('Art',`<select data-zs="art"><option value="sperr" ${z.art==='sperr'?'selected':''}>Sperrzone</option><option value="traeger" ${z.art==='traeger'?'selected':''}>Träger / Unterzug</option></select>`)+
  C.row('Name',`<input data-zs="name" value="${esc(z.name||'')}" placeholder="${esc(zsName(z))}">`)+C.row('UK ab Boden cm',`<input type="number" data-zs="u0" value="${Math.round(z.u0*100)}">`)+C.row('OK ab Boden cm',`<input type="number" data-zs="u1" value="${Math.round(z.u1*100)}">`)+
  `<p class="sub">Absolut +${fmt(lv.z+z.u0)} bis +${fmt(lv.z+z.u1)}</p><div class="btns"><button class="ib" data-zsact="koll">Kollisionen prüfen</button><button class="ib rot" data-zsact="del">Löschen</button></div>`});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.zs;if(!k||!C.sel)return;const z=zsList().find(q=>q.id===C.sel);if(!z)return;const v=e.target.value;
 if(k==='u0'||k==='u1')z[k]=(parseFloat(v)||0)/100;else z[k]=v;C.commit()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-zsact]');if(!b)return;if(b.dataset.zsact==='del'){C.M.sperr=zsList().filter(z=>z.id!==C.sel);C.sel=null;C.commit()}else{openAx('koll');pruefen();C.refresh(true);renderAx()}});
// 3D: Referenzmodelle, Sperrzonen, Kollisionen
const matC=new Map();function m3(c,op){const T=C.THREE,k=c.join()+op;if(!matC.has(k))matC.set(k,new T.MeshStandardMaterial({color:new T.Color(c[0],c[1],c[2]),transparent:op<1,opacity:op,roughness:.7,depthWrite:op>=1,side:T.DoubleSide}));return matC.get(k)}
C.HOOKS.build3.push(model3=>{const T=C.THREE;
 for(const R0 of REFS){if(!R0.show)continue;const by=new Map();for(const o of R0.objs){if(o.typ==='IFCSPACE'||o.typ==='IFCOPENINGELEMENT')continue;const leit=isLeit(o),c=leit?[0,.55,.8]:o.col,op=leit||R0.rolle==='ing'?1:Math.min(.45,o.col[3]||1),k=c.map(x=>x.toFixed(2)).join()+op;let a=by.get(k);if(!a){a={c,op,arr:[]};by.set(k,a)}a.arr.push(o.pos)}
  for(const a of by.values()){const n=a.arr.reduce((s,p)=>s+p.length,0),buf=new Float32Array(n);let i=0;for(const p of a.arr){buf.set(p,i);i+=p.length}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(buf,3));g.computeVertexNormals();const m=new T.Mesh(g,m3(a.c,a.op));m.userData.ref=R0.id;m.renderOrder=2;model3.add(m)}}
 const box=(b,c,op)=>{const g=new T.BoxGeometry(Math.max(.01,b[3]-b[0]),Math.max(.01,b[5]-b[2]),Math.max(.01,b[4]-b[1])),m=new T.Mesh(g,m3(c,op));m.position.set((b[0]+b[3])/2,(b[2]+b[5])/2,-(b[1]+b[4])/2);m.renderOrder=3;model3.add(m);return m};
 for(const z of zsList())box(zsBox(z),z.art==='traeger'?[.62,.63,.64]:[.89,.15,.12],z.art==='traeger'?1:.22);
 for(const h of HITS||[]){const b=h.box,e=.04;box([b[0]-e,b[1]-e,b[2]-e,b[3]+e,b[4]+e,b[5]+e],h.sev==='f'?[.9,.05,.05]:[1,.55,0],1)}});
C.HOOKS.checks.push(()=>(HITS||[]).filter(h=>h.sev==='f').map(h=>['f',hitText(h),/^(W|ZS)/.test(h.ziel.id)?h.ziel.id:null]));
C.HOOKS.commands.push((s)=>{if(/^(ifc|ifc export|ifc speichern)$/.test(s)){exportIfc();return 'IFC4 wird gespeichert …'}if(/^(kosten|bkp|kostenliste)/.test(s)){openAx('kosten');const z=kostenZeilen();return `Kosten nach BKP: CHF ${chf(kostenSumme(z))} (Richtwerte, exkl. MWST). Liste rechts.`}
 if(/^(bcf|themen)/.test(s)){openAx('bcf');return 'BCF-Themen rechts.'}if(/^(kollision|kollisionen|kollisionsprüfung)/.test(s)){openAx('koll');return 'Kollisionsprüfung: zuerst Fachplaner-IFC laden, dann «Prüfen».'}return null});
C.austausch={ifcText,ifcGuid,kostenZeilen,kostenCsv,kostenJson,pruefen,REFS,get HITS(){return HITS},bcfZip,bcfImport,loadIfc,uebernehmen,openAx};
