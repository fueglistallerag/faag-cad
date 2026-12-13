// mod:importe – IFC aus Revit und Archicad als bearbeitbares Modell übernehmen (Christian 13.12.2026: «Können wir auch
// Archicad-Dateien und Revit-Dateien importieren und weiter bearbeiten?»). .rvt/.pln sind geschlossene Formate; der Weg
// führt über IFC (IFC2X3 und IFC4). Eigener STEP-Leser ohne WASM (läuft auch im claude.ai-Artifact): Geschosse mit Höhen,
// Wände mit Schichten (IfcMaterialLayerSetUsage, Revit-Schichtwände zusammengeführt), Fenster/Türen in ihrer Wand,
// Deckenstärken, Räume (IfcSpace oder aus den Wänden erkannt), Treppen, Stützen; Dach und Übriges als 3D-Referenz.
// LV95-Koordinaten werden verschoben, die Hauptrichtung rechtwinklig gestellt.
const C=window.CAD;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const pl=(n,a,b)=>n+' '+(n===1?a:b);
const cm1=v=>(Math.round(v*1000)/10).toString();
const area=p=>Math.abs(C.polyArea(p));

/* ================= STEP (ISO 10303-21) lesen ================= */
function decodeStr(s){
 return s.replace(/\\X2\\([0-9A-F]*)\\X0\\/gi,(m,h)=>{let o='';for(let i=0;i+3<h.length;i+=4)o+=String.fromCharCode(parseInt(h.substr(i,4),16));return o})
  .replace(/\\X\\([0-9A-F]{2})/gi,(m,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\S\\(.)/g,(m,c)=>String.fromCharCode(c.charCodeAt(0)+128)).replace(/\\\\/g,'\\')}
function parseStep(txt){
 const E=new Map(),T=new Map();const schema=((txt.match(/FILE_SCHEMA\s*\(\s*\(\s*'([^']+)'/i)||[])[1]||'').toUpperCase();
 let i=txt.indexOf('DATA;');if(i<0)throw new Error('keine IFC-Datei (Abschnitt DATA fehlt)');i+=5;const n=txt.length;
 const NUM=/[-+]?(\d+\.?\d*|\.\d+)(E[-+]?\d+)?/iy,NAME=/[A-Za-z0-9_]+/y,ID=/\d+/y;
 const ws=()=>{for(;;){const c=txt.charCodeAt(i);if(c===32||c===10||c===13||c===9)i++;else if(c===47&&txt[i+1]==='*'){const j=txt.indexOf('*/',i+2);i=j<0?n:j+2}else break}};
 const val=()=>{ws();const c=txt[i];
  if(c==="'"){let j=i+1,out='';for(;;){const k=txt.indexOf("'",j);if(k<0){j=n;break}if(txt[k+1]==="'"){out+=txt.slice(j,k)+"'";j=k+2;continue}out+=txt.slice(j,k);j=k+1;break}i=j;return decodeStr(out)}
  if(c==='#'){i++;ID.lastIndex=i;const m=ID.exec(txt);i=ID.lastIndex;return{r:+m[0]}}
  if(c==='$'||c==='*'){i++;return null}
  if(c==='.'){const j=txt.indexOf('.',i+1);const e=txt.slice(i+1,j);i=j+1;return{e}}
  if(c==='('){i++;const L=[];ws();if(txt[i]===')'){i++;return L}for(;;){L.push(val());ws();if(txt[i]===','){i++;continue}if(txt[i]===')'){i++;break}throw new Error('STEP-Liste fehlerhaft bei Zeichen '+i)}return L}
  if(c==='"'){const j=txt.indexOf('"',i+1);i=j+1;return null}
  NUM.lastIndex=i;let m=NUM.exec(txt);if(m&&m.index===i){i=NUM.lastIndex;return +m[0]}
  NAME.lastIndex=i;m=NAME.exec(txt);if(m){i=NAME.lastIndex;ws();if(txt[i]==='('){const v=val();return{t:m[0].toUpperCase(),v:v.length===1?v[0]:v}}return{t:m[0]}}
  throw new Error('STEP unlesbar bei Zeichen '+i)};
 for(;;){ws();if(i>=n||txt.startsWith('ENDSEC',i))break;
  if(txt[i]!=='#'){const j=txt.indexOf(';',i);if(j<0)break;i=j+1;continue}
  i++;ID.lastIndex=i;const id=+ID.exec(txt)[0];i=ID.lastIndex;ws();i++;/* = */ws();NAME.lastIndex=i;const t=NAME.exec(txt)[0].toUpperCase();i=NAME.lastIndex;ws();
  let a=[];if(txt[i]==='(')a=val();ws();if(txt[i]===';')i++;
  const e={id,t,a};E.set(id,e);(T.get(t)||T.set(t,[]).get(t)).push(e)}
 return{E,T,schema}}

/* ================= Modell aus der STEP-Datei ================= */
function ifcModel(txt){
 const {E,T,schema}=parseStep(txt);const R=x=>x&&x.r?E.get(x.r):null,all=t=>T.get(t)||[],RL=x=>(Array.isArray(x)?x:[]).map(R).filter(Boolean);
 const num=x=>typeof x==='number'?x:x&&typeof x.v==='number'?x.v:NaN;
 // Einheiten
 let U=1,ANG=1;const ua=all('IFCUNITASSIGNMENT')[0];
 for(const u of ua?RL(ua.a[0]):[]){const ty=u.a[1]&&u.a[1].e||u.a[0]&&u.a[0].e;
  if(u.t==='IFCSIUNIT'){const pre=u.a[2]&&u.a[2].e,f={MILLI:.001,CENTI:.01,DECI:.1,KILO:1000}[pre]||1;if(ty==='LENGTHUNIT')U=f;if(ty==='PLANEANGLEUNIT')ANG=1}
  if(u.t==='IFCCONVERSIONBASEDUNIT'){const nm=String(u.a[2]||'').toUpperCase(),mw=R(u.a[3]);const f=mw?num(mw.a[0]):NaN;
   if(ty==='LENGTHUNIT')U=/FOOT/.test(nm)?.3048:/INCH/.test(nm)?.0254:(f>0?f:1);if(ty==='PLANEANGLEUNIT')ANG=/DEG/.test(nm)?Math.PI/180:(f>0?f:Math.PI/180)}}
 // Vektoren 3D
 const v3=(a,b,c)=>[a,b,c],vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vmul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],vdot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  vcr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],vn=a=>{const l=Math.hypot(...a)||1;return vmul(a,1/l)};
 const P=e=>{const c=e&&e.a[0]||[0,0,0];return[(c[0]||0)*U,(c[1]||0)*U,(c[2]||0)*U]},D=e=>e?vn([e.a[0][0]||0,e.a[0][1]||0,e.a[0][2]||0]):null;
 const ID3={o:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]};
 const app=(M,p)=>vadd(M.o,vadd(vmul(M.x,p[0]),vadd(vmul(M.y,p[1]),vmul(M.z,p[2]||0)))),rot=(M,d)=>vadd(vmul(M.x,d[0]),vadd(vmul(M.y,d[1]),vmul(M.z,d[2]||0)));
 const comp=(A,B)=>({o:app(A,B.o),x:rot(A,B.x),y:rot(A,B.y),z:rot(A,B.z)});
 function ax(e){if(!e)return ID3;if(e.t==='IFCAXIS2PLACEMENT2D'){const o=P(R(e.a[0]));let x=D(R(e.a[1]))||[1,0,0];x=vn([x[0],x[1],0]);return{o,x,y:[-x[1],x[0],0],z:[0,0,1]}}
  const o=P(R(e.a[0]));const z=D(R(e.a[1]))||[0,0,1];let x=D(R(e.a[2]))||(Math.abs(z[0])>.9?[0,1,0]:[1,0,0]);x=vn(vadd(x,vmul(z,-vdot(x,z))));return{o,x,y:vcr(z,x),z}}
 const PLC=new Map();
 function plc(e){if(!e)return ID3;if(PLC.has(e.id))return PLC.get(e.id);PLC.set(e.id,ID3);let M=ID3;
  if(e.t==='IFCLOCALPLACEMENT')M=comp(plc(R(e.a[0])),ax(R(e.a[1])));PLC.set(e.id,M);return M}
 function cto(e){if(!e)return ID3;const s=typeof e.a[3]==='number'?e.a[3]:1;const x=D(R(e.a[0]))||[1,0,0],z=(e.a[4]&&D(R(e.a[4])))||[0,0,1],y=D(R(e.a[1]))||vcr(z,x);
  const s2=typeof e.a[5]==='number'?e.a[5]:s,s3=typeof e.a[6]==='number'?e.a[6]:s;return{o:P(R(e.a[2])),x:vmul(x,s),y:vmul(y,s2),z:vmul(z,s3)}}
 // Kurven -> 2D-Punkte (Meter)
 const p2=e=>{const c=e.a[0]||[0,0];return[(c[0]||0)*U,(c[1]||0)*U]};
 function curve(e,depth=0){if(!e||depth>6)return[];
  if(e.t==='IFCPOLYLINE')return RL(e.a[0]).map(p2);
  if(e.t==='IFCINDEXEDPOLYCURVE'){const pl=R(e.a[0]),L=(pl&&pl.a[0]||[]).map(c=>[(c[0]||0)*U,(c[1]||0)*U]);if(!Array.isArray(e.a[1])||!e.a[1].length)return L;const o=[];
   for(const s of e.a[1]){const ix=Array.isArray(s.v)?s.v:[s.v];for(const k of ix){const q=L[k-1];if(q&&!(o.length&&o[o.length-1]===q))o.push(q)}}return o}
  if(e.t==='IFCCOMPOSITECURVE'){const o=[];for(const s of RL(e.a[0])){let q=curve(R(s.a[2]),depth+1);if(s.a[1]&&s.a[1].e==='F')q=q.slice().reverse();for(const x of q)if(!o.length||len(sub(o[o.length-1],x))>1e-6)o.push(x)}return o}
  if(e.t==='IFCTRIMMEDCURVE'){const b=R(e.a[0]),t1=e.a[1]||[],t2=e.a[2]||[],cp=L=>{const q=L.map(R).find(x=>x&&x.t==='IFCCARTESIANPOINT');return q?p2(q):null},pv=L=>{const q=L.find(x=>x&&x.t==='IFCPARAMETERVALUE');return q?num(q):NaN};
   if(b&&(b.t==='IFCCIRCLE'||b.t==='IFCELLIPSE')){const M=ax(R(b.a[0])),r=num(b.a[1])*U;let a0=pv(t1)*ANG,a1=pv(t2)*ANG;const pa=cp(t1),pb=cp(t2);
    if(!isFinite(a0)&&pa){a0=Math.atan2(pa[1]-M.o[1],pa[0]-M.o[0])}if(!isFinite(a1)&&pb){a1=Math.atan2(pb[1]-M.o[1],pb[0]-M.o[0])}if(!isFinite(a0)||!isFinite(a1))return[];
    const sense=!(e.a[3]&&e.a[3].e==='F');if(sense&&a1<a0)a1+=2*Math.PI;if(!sense&&a1>a0)a1-=2*Math.PI;const n=Math.max(2,Math.ceil(Math.abs(a1-a0)/(Math.PI/12))),o=[];
    for(let k=0;k<=n;k++){const a=a0+(a1-a0)*k/n,q=app(M,[r*Math.cos(a),r*Math.sin(a),0]);o.push([q[0],q[1]])}return o}
   const pa=cp(t1),pb=cp(t2);if(pa&&pb)return[pa,pb];
   if(b&&b.t==='IFCLINE'){const o=p2(R(b.a[0])),vec=R(b.a[1]),d=vec?D(R(vec.a[0])):[1,0,0],m=vec?num(vec.a[1])*U:1,a0=pv(t1)*m,a1=pv(t2)*m;if(isFinite(a0)&&isFinite(a1))return[[o[0]+d[0]*a0,o[1]+d[1]*a0],[o[0]+d[0]*a1,o[1]+d[1]*a1]]}
   return curve(b,depth+1)}
  if(e.t==='IFCCIRCLE'){const M=ax(R(e.a[0])),r=num(e.a[1])*U,o=[];for(let k=0;k<24;k++){const a=k/24*2*Math.PI,q=app(M,[r*Math.cos(a),r*Math.sin(a),0]);o.push([q[0],q[1]])}return o}
  return[]}
 function profile(e){if(!e)return[];const t=e.t,pos=()=>ax(R(e.a[2])),tr=(M,L)=>L.map(q=>{const r=app(M,[q[0],q[1],0]);return[r[0],r[1]]});
  if(t==='IFCARBITRARYCLOSEDPROFILEDEF'||t==='IFCARBITRARYPROFILEDEFWITHVOIDS'){const q=curve(R(e.a[2]));if(q.length>2&&len(sub(q[0],q[q.length-1]))<1e-6)q.pop();return q}
  if(t==='IFCRECTANGLEPROFILEDEF'||t==='IFCRECTANGLEHOLLOWPROFILEDEF'||t==='IFCROUNDEDRECTANGLEPROFILEDEF'){const x=num(e.a[3])*U/2,y=num(e.a[4])*U/2;return tr(pos(),[[-x,-y],[x,-y],[x,y],[-x,y]])}
  if(t==='IFCCIRCLEPROFILEDEF'||t==='IFCCIRCLEHOLLOWPROFILEDEF'){const r=num(e.a[3])*U,o=[];for(let k=0;k<16;k++){const a=k/16*2*Math.PI;o.push([r*Math.cos(a),r*Math.sin(a)])}return tr(pos(),o)}
  if(t==='IFCDERIVEDPROFILEDEF')return profile(R(e.a[2]));
  if(/SHAPEPROFILEDEF$|^IFCTRAPEZIUMPROFILEDEF$/.test(t)){const x=num(e.a[3])*U/2,y=num(e.a[4])*U/2;if(x>0&&y>0)return tr(pos(),[[-x,-y],[x,-y],[x,y],[-x,y]])}
  return[]}
 // Körper -> Teile: {k:'ex', base:[[x,y,z]], off:[dx,dy,dz]} oder {k:'tri', tris:[[p,p,p]]}
 function items(it,M,out,depth=0){if(!it||depth>8)return;const t=it.t;
  if(t==='IFCEXTRUDEDAREASOLID'||t==='IFCEXTRUDEDAREASOLIDTAPERED'){const M2=comp(M,ax(R(it.a[1]))),pr=profile(R(it.a[0]));if(pr.length<3)return;const d=D(R(it.a[2]))||[0,0,1],dep=num(it.a[3])*U;
   out.push({k:'ex',base:pr.map(q=>app(M2,[q[0],q[1],0])),off:vmul(rot(M2,d),dep)});return}
  if(t==='IFCBOOLEANCLIPPINGRESULT'||t==='IFCBOOLEANRESULT'){items(R(it.a[1]),M,out,depth+1);if(it.a[0]&&it.a[0].e==='UNION')items(R(it.a[2]),M,out,depth+1);return}
  if(t==='IFCMAPPEDITEM'){const src=R(it.a[0]);if(!src)return;const M2=comp(comp(M,cto(R(it.a[1]))),ax(R(src.a[0])));const rep=R(src.a[1]);for(const x of rep?RL(rep.a[3]):[])items(x,M2,out,depth+1);return}
  const face=(pts)=>{if(pts.length<3)return;const tris=[];for(let k=1;k+1<pts.length;k++)tris.push([pts[0],pts[k],pts[k+1]]);out.push({k:'tri',tris})};
  const faces=fs=>{for(const f of fs){const bs=RL(f.a[0]);const b=bs.find(x=>x.t==='IFCFACEOUTERBOUND')||bs[0];const loop=b&&R(b.a[0]);if(loop&&loop.t==='IFCPOLYLOOP')face(RL(loop.a[0]).map(q=>app(M,P(q))))}};
  if(t==='IFCFACETEDBREP'||t==='IFCFACETEDBREPWITHVOIDS'||t==='IFCADVANCEDBREP'){const sh=R(it.a[0]);if(sh)faces(RL(sh.a[0]));return}
  if(t==='IFCSHELLBASEDSURFACEMODEL'||t==='IFCFACEBASEDSURFACEMODEL'){for(const sh of RL(it.a[0]))faces(RL(sh.a[0]));return}
  if(t==='IFCPOLYGONALFACESET'||t==='IFCTRIANGULATEDFACESET'){const cl=R(it.a[0]),L=(cl&&cl.a[0]||[]).map(c=>app(M,[(c[0]||0)*U,(c[1]||0)*U,(c[2]||0)*U]));
   if(t==='IFCTRIANGULATEDFACESET'){const ix=it.a[3]||[];const tris=[];for(const f of ix){const a=L[f[0]-1],b=L[f[1]-1],c=L[f[2]-1];if(a&&b&&c)tris.push([a,b,c])}out.push({k:'tri',tris})}
   else for(const f of RL(it.a[2]))face((f.a[0]||[]).map(k=>L[k-1]).filter(Boolean));return}
  if(t==='IFCBOUNDINGBOX'){const o=app(M,P(R(it.a[0]))),dx=num(it.a[1])*U,dy=num(it.a[2])*U,dz=num(it.a[3])*U;
   out.push({k:'ex',base:[o,vadd(o,rot(M,[dx,0,0])),vadd(o,rot(M,[dx,dy,0])),vadd(o,rot(M,[0,dy,0]))],off:rot(M,[0,0,dz])});return}
  if(t==='IFCPOLYLINE'){const L=RL(it.a[0]).map(q=>app(M,P(q)));if(L.length>1)out.push({k:'line',pts:L})}}
 function shape(el,want='Body'){const pds=R(el.a[6]);if(!pds)return[];const reps=RL(pds.a[2]);const M=plc(R(el.a[5]));
  let rs=reps.filter(r=>String(r.a[1]||'')===want);if(!rs.length&&want==='Body')rs=reps.filter(r=>!/^(Axis|FootPrint|Box|Annotation|Profile)$/i.test(String(r.a[1]||'')));if(!rs.length&&want==='Body')rs=reps.filter(r=>/Box/i.test(String(r.a[1]||'')));
  const out=[];for(const r of rs)for(const it of RL(r.a[3]))items(it,M,out);return out}
 // Beziehungen
 const rel=(t,a,b)=>{const m=new Map();for(const r of all(t)){const A=r.a[a],B=r.a[b];const As=Array.isArray(A)?A:[A],Bs=Array.isArray(B)?B:[B];for(const x of As)for(const y of Bs)if(x&&y&&x.r&&y.r)(m.get(x.r)||m.set(x.r,[]).get(x.r)).push(y.r)}return m};
 const contained=new Map();for(const r of all('IFCRELCONTAINEDINSPATIALSTRUCTURE')){const s=r.a[5]&&r.a[5].r;for(const x of r.a[4]||[])if(x&&x.r)contained.set(x.r,s)}
 const aggr=rel('IFCRELAGGREGATES',4,5),voids=rel('IFCRELVOIDSELEMENT',4,5),fills=rel('IFCRELFILLSELEMENT',4,5);
 const fillOf=new Map();for(const [o,ws] of fills)for(const w of ws)fillOf.set(w,o);const hostOf=new Map();for(const [w,os] of voids)for(const o of os)hostOf.set(o,w);
 const matOf=new Map();for(const r of all('IFCRELASSOCIATESMATERIAL')){const m=r.a[5]&&r.a[5].r;for(const x of r.a[4]||[])if(x&&x.r)matOf.set(x.r,m)}
 const typeOf=new Map();for(const r of all('IFCRELDEFINESBYTYPE')){const ty=r.a[5]&&r.a[5].r;for(const x of r.a[4]||[])if(x&&x.r)typeOf.set(x.r,ty)}
 // Raum aus Geschoss holen (auch über Aggregation, z. B. IfcSpace im Geschoss)
 const parentOf=new Map();for(const [p,cs] of aggr)for(const c of cs)parentOf.set(c,p);
 function storeyOf(id){for(let k=0,x=id;k<8&&x;k++){const s=contained.get(x);if(s){const e=E.get(s);if(e&&e.t==='IFCBUILDINGSTOREY')return s;x=s;continue}const p=parentOf.get(x);if(p){const e=E.get(p);if(e&&e.t==='IFCBUILDINGSTOREY')return p;x=p;continue}break}return null}
 // Schichten einer Wand: {name,list:[{name,mat,t}],dir:'AXIS2',sense:1|-1,off}
 function layersOf(el){let m=E.get(matOf.get(el.id));if(!m){const ty=typeOf.get(el.id);if(ty)m=E.get(matOf.get(ty))}if(!m)return null;
  let usage=null,set=m;if(m.t==='IFCMATERIALLAYERSETUSAGE'){usage=m;set=R(m.a[0])}if(!set||set.t!=='IFCMATERIALLAYERSET')return m.t==='IFCMATERIAL'?{single:String(m.a[0]||'')}:null;
  const list=RL(set.a[0]).map(l=>{const ma=R(l.a[0]);return{name:String(ma&&ma.a[0]||l.a[3]||''),t:num(l.a[1])*U,luft:l.a[2]===true||(l.a[2]&&l.a[2].e==='T')}}).filter(l=>l.t>0);
  return{name:String(set.a[1]||''),list,dir:usage&&usage.a[1]?usage.a[1].e:'AXIS2',sense:usage&&usage.a[2]&&usage.a[2].e==='NEGATIVE'?-1:1,off:usage?num(usage.a[3])*U||0:0}}
 function matName(el){const m=E.get(matOf.get(el.id));if(!m)return'';if(m.t==='IFCMATERIAL')return String(m.a[0]||'');return''}
 // Kartenbezug (IFC4)
 let map=null;const mc=all('IFCMAPCONVERSION')[0];if(mc)map={e:num(mc.a[2]),n:num(mc.a[3]),h:num(mc.a[4])||0,xa:num(mc.a[5]),xo:num(mc.a[6])};
 const str=x=>typeof x==='string'?x:'';
 return{E,T,schema,U,R,RL,all,num,str,plc,shape,storeyOf,layersOf,matName,fillOf,hostOf,aggr,map,app}}

/* ================= Auswertung: Bauteile in Meter, verschoben und ausgerichtet ================= */
const WALLT=/^IFCWALL(STANDARDCASE|ELEMENTEDCASE)?$/;
const OPENT=/^IFC(WINDOW|DOOR)(STANDARDCASE)?$/;
function matKey(nm){const s=String(nm||'').toLowerCase();
 return /beton|concrete|stb\b|stahlbeton|zement/.test(s)?'beton':/d(ä|ae|a)mm|isolation|insulation|mineralwolle|steinwolle|glaswolle|\beps\b|\bxps\b|\bpir\b|\bpur\b|wd\b|wärme/.test(s)?'daemm'
 :/putz|plaster|render|stucco|verputz/.test(s)?'putz':/backstein|ziegel|mauerwerk|brick|masonry|kalksand|\bks\b|porenbeton|\bmw\b|block/.test(s)?'mauer':/gips|gypsum|plasterboard|fermacell|\bgk\b/.test(s)?'andere'
 :/holz|wood|timber|osb|schalung|lattung/.test(s)?'holz':/luft|air|hinterl|cavity/.test(s)?'luft':/install|ständer|staender|stud/.test(s)?'install':/glas|glass/.test(s)?'glas':'andere'}
function minRect(pts){const h=C.hull2(pts.map(q=>[Math.round(q[0]*1e4)/1e4,Math.round(q[1]*1e4)/1e4]));if(h.length<3)return null;let best=null;
 for(let i=0;i<h.length;i++){const e=sub(h[(i+1)%h.length],h[i]);if(len(e)<1e-6)continue;const u=nrm(e),n=[-u[1],u[0]];let s0=1e9,s1=-1e9,d0=1e9,d1=-1e9;for(const q of h){const s=dot(q,u),d=dot(q,n);s0=Math.min(s0,s);s1=Math.max(s1,s);d0=Math.min(d0,d);d1=Math.max(d1,d)}
  const A=(s1-s0)*(d1-d0);if(!best||A<best.A-1e-9)best={A,u,n,s0,s1,d0,d1}}
 if(!best)return null;let {u,n,s0,s1,d0,d1}=best;if(s1-s0<d1-d0){[u,n,s0,s1,d0,d1]=[n,mul(u,-1),d0,d1,-s1,-s0]}
 if(Math.abs(u[0])>=Math.abs(u[1])?u[0]<0:u[1]<0){u=mul(u,-1);n=mul(n,-1);[s0,s1]=[-s1,-s0];[d0,d1]=[-d1,-d0]}
 const c=add(mul(u,(s0+s1)/2),mul(n,(d0+d1)/2));return{u,n,c,L:s1-s0,T:d1-d0}}

function auswerten(txt,name,opt={}){
 const I=ifcModel(txt),out={name,schema:I.schema,U:I.U,storeys:[],walls:[],opens:[],slabs:[],spaces:[],stairs:[],cols:[],rest:[],notes:[],merged:0};
 // alle Bauteile mit Geometrie (Rohkoordinaten)
 const els=[];const SKIP=/^IFC(OPENINGELEMENT|SPACE|SITE|BUILDING|BUILDINGSTOREY|PROJECT|ANNOTATION|GRID|VIRTUALELEMENT)$/;
 for(const [t,L] of I.T){if(!/^IFC[A-Z]+$/.test(t)||t.endsWith('TYPE'))continue;const s=L[0];if(!s||!Array.isArray(s.a)||!(s.a[5]&&s.a[5].r&&I.E.get(s.a[5].r)&&/PLACEMENT$/.test(I.E.get(s.a[5].r).t)))continue;
  for(const e of L)els.push(e)}
 const geo=new Map();const G=e=>{if(!geo.has(e.id))geo.set(e.id,I.shape(e));return geo.get(e.id)};
 const ptsOf=parts=>{const o=[];for(const p of parts){if(p.k==='ex')for(const q of p.base){o.push(q,[q[0]+p.off[0],q[1]+p.off[1],q[2]+p.off[2]])}else if(p.k==='tri')for(const t of p.tris)o.push(...t);else if(p.k==='line')o.push(...p.pts)}return o};
 // Verschiebung (LV95) und Drehung aus den Wänden
 const wallEls=els.filter(e=>WALLT.test(e.t));
 let raw=[];for(const e of wallEls)raw.push(...ptsOf(G(e)));if(!raw.length)for(const e of els.slice(0,400))raw.push(...ptsOf(G(e)));
 let x0=1e18,y0=1e18,z0=1e18;for(const q of raw){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);z0=Math.min(z0,q[2])}
 const far=raw.length&&(Math.abs(x0)>50000||Math.abs(y0)>50000);
 const shift=far?[Math.floor(x0),Math.floor(y0)]:[0,0];
 // Hauptrichtung (Winkel mod 90°) aus den Wandachsen
 let sx=0,sy=0;for(const e of wallEls){const r=minRect(ptsOf(G(e)).map(q=>[q[0]-shift[0],q[1]-shift[1]]));if(!r)continue;const a=Math.atan2(r.u[1],r.u[0])*4;sx+=r.L*Math.cos(a);sy+=r.L*Math.sin(a)}
 let ang=(sx||sy)?Math.atan2(sy,sx)/4:0;if(Math.abs(ang)<.0005)ang=0;const turn=opt.ausrichten!==false&&ang?-ang:0;
 out.lv95=far?{e:shift[0],n:shift[1]}:I.map&&isFinite(I.map.e)&&I.map.e>100000?{e:I.map.e,n:I.map.n}:null;out.rot=ang*180/Math.PI;out.turned=!!turn;
 const cs=Math.cos(turn),sn=Math.sin(turn);
 const W=q=>{const x=q[0]-shift[0],y=q[1]-shift[1];return[cs*x-sn*y,sn*x+cs*y,q[2]]},W2=q=>{const r=W(q);return[r[0],r[1]]},WD=d=>[cs*d[0]-sn*d[1],sn*d[0]+cs*d[1],d[2]];
 const wp=e=>ptsOf(G(e)).map(W);
 const zr=P=>{let a=1e9,b=-1e9;for(const q of P){a=Math.min(a,q[2]);b=Math.max(b,q[2])}return[a,b]};
 // Geschosse
 const stE=I.all('IFCBUILDINGSTOREY').map(s=>{const M=I.plc(I.R(s.a[5]));const el=I.num(s.a[9]);return{id:s.id,name:I.str(s.a[2])||I.str(s.a[7])||'Geschoss',lang:I.str(s.a[7]),z:isFinite(M.o[2])&&(M.o[2]||!isFinite(el))?M.o[2]:el*I.U}}).sort((a,b)=>a.z-b.z);
 const stOf=e=>I.storeyOf(e.id);
 // Wände
 const ws=[];
 for(const e of wallEls){const P3=wp(e);if(P3.length<3)continue;const r=minRect(P3.map(q=>[q[0],q[1]]));if(!r||r.L<.15||r.T<.02||r.T>1.5)continue;const z=zr(P3);
  const ly=I.layersOf(e);let layers=null;
  if(ly&&ly.list&&ly.list.length){const M=I.plc(I.R(e.a[5])),o=W(M.o),yd=WD(ly.dir==='AXIS3'?M.z:ly.dir==='AXIS1'?M.x:M.y),yn=[yd[0],yd[1]];let y=ly.off;
   layers=ly.list.map(l=>{const ya=y,yb=y+ly.sense*l.t;y=yb;const da=dot(sub(add([o[0],o[1]],mul(yn,ya)),r.c),r.n),db=dot(sub(add([o[0],o[1]],mul(yn,yb)),r.c),r.n);return{name:l.name,mat:l.luft?'luft':matKey(l.name),t:l.t,d0:Math.min(da,db),d1:Math.max(da,db)}});
   const s=layers.reduce((a,l)=>a+l.t,0);if(Math.abs(s-r.T)>Math.max(.06,r.T*.4)){layers=null}else{const dm=Math.min(...layers.map(l=>l.d0)),dx=Math.max(...layers.map(l=>l.d1));if(dm<-r.T/2-.08||dx>r.T/2+.08)layers=null}
   if(!layers)out.notes.push(`Wand ${I.str(e.a[2])||e.id}: Schichten passen nicht zur Geometrie – Stärke aus der Geometrie.`)}
  if(!layers){const nm=(ly&&ly.single)||I.matName(e)||I.str(e.a[2])+' '+I.str(e.a[4]);layers=[{name:nm,mat:matKey(nm)==='andere'&&r.T>.1?'mauer':matKey(nm),t:r.T,d0:-r.T/2,d1:r.T/2}]}
  ws.push({ids:[e.id],u:r.u,n:r.n,c:r.c,s0:-r.L/2,s1:r.L/2,z0:z[0],z1:z[1],layers,st:stOf(e),name:I.str(e.a[2]),lsName:ly&&ly.name||''})}
 // Revit: Fassade als einzelne Wände je Schicht -> zu einer Wand zusammenführen
 for(let again=true;again;){again=false;
  for(let i=0;i<ws.length&&!again;i++)for(let j=i+1;j<ws.length&&!again;j++){const A=ws[i],B=ws[j];if(A.st!==B.st||Math.abs(cr(A.u,B.u))>.02)continue;if(Math.min(A.z1,B.z1)-Math.max(A.z0,B.z0)<.5)continue;
   const sg=Math.sign(dot(B.n,A.n))||1,dc=dot(sub(B.c,A.c),A.n),bl=B.layers.map(l=>({...l,d0:dc+(sg>0?l.d0:-l.d1),d1:dc+(sg>0?l.d1:-l.d0)}));
   const a0=Math.min(...A.layers.map(l=>l.d0)),a1=Math.max(...A.layers.map(l=>l.d1)),b0=Math.min(...bl.map(l=>l.d0)),b1=Math.max(...bl.map(l=>l.d1));
   const gap=Math.max(b0-a1,a0-b1);if(gap>.015||gap<-.01)continue;
   const su=dot(sub(B.c,A.c),A.u),bs0=su+Math.min(B.s0*Math.sign(dot(B.u,A.u)),B.s1*Math.sign(dot(B.u,A.u))),bs1=su+Math.max(B.s0*Math.sign(dot(B.u,A.u)),B.s1*Math.sign(dot(B.u,A.u)));
   const ov=Math.min(A.s1,bs1)-Math.max(A.s0,bs0);if(ov<.5*Math.min(A.s1-A.s0,bs1-bs0))continue;
   ws[i]={...A,ids:A.ids.concat(B.ids),s0:Math.min(A.s0,bs0),s1:Math.max(A.s1,bs1),z0:Math.min(A.z0,B.z0),z1:Math.max(A.z1,B.z1),layers:A.layers.concat(bl),lsName:''};ws.splice(j,1);out.merged++;again=true}}
 // Schichten ordnen (von +n nach −n), Luftspalten, Putz abtrennen (Rohmass nach SIA 400)
 for(const w of ws){let L=w.layers.slice().sort((a,b)=>b.d1-a.d1);const o=[];for(const l of L){if(o.length){const g=o[o.length-1].d0-l.d1;if(g>.005)o.push({name:'Luft',mat:'luft',t:g,d0:l.d1,d1:o[o.length-1].d0})}o.push(l)}
  const putz=[0,0];if(o.length>1&&o[0].mat==='putz'&&o[0].t<=.04){putz[0]=o[0].t;o.shift()}if(o.length>1&&o[o.length-1].mat==='putz'&&o[o.length-1].t<=.04){putz[1]=o[o.length-1].t;o.pop()}
  const dmax=o[0].d1,dmin=o[o.length-1].d0,cm=(dmax+dmin)/2;w.c=add(w.c,mul(w.n,cm));w.T=dmax-dmin;w.ly=o.map(l=>[l.mat,Math.round(l.t*10000)/10000,l.name]);w.putz=putz;
  // Dämmung nach rechts (wie die Bürotypen: Mauerwerk links, Dämmung rechts der Achse a→b)
  const di=w.ly.findIndex(l=>l[0]==='daemm'),ci=w.ly.findIndex(l=>l[0]==='mauer'||l[0]==='beton');
  if(di>=0&&ci>=0&&di<ci){w.ly.reverse();w.putz.reverse();w.u=mul(w.u,-1);w.n=mul(w.n,-1);[w.s0,w.s1]=[-w.s1,-w.s0]}
  w.a=add(w.c,mul(w.u,w.s0));w.b=add(w.c,mul(w.u,w.s1))}
 out.walls=ws;
 // Öffnungen
 for(const e of I.T.size?[...I.T.entries()].filter(([t])=>OPENT.test(t)).flatMap(x=>x[1]):[]){const op=I.fillOf.get(e.id),host=op?I.hostOf.get(op):null;const opE=op?I.E.get(op):null;
  let P3=opE?wp(opE):[];const own=wp(e);if(P3.length<3)P3=own;if(P3.length<3){const M=I.plc(I.R(e.a[5]));P3=[W(M.o)]}
  const oh=I.num(e.a[8])*I.U,ow=I.num(e.a[9])*I.U;out.opens.push({id:e.id,kind:/DOOR/.test(e.t)?'tuer':'fenster',host,pts:P3,own,ow:ow>0?ow:0,oh:oh>0?oh:0,st:stOf(e),name:I.str(e.a[2]),mat:I.matName(e)})}
 // Decken, Räume, Treppen, Stützen, Rest
 const foot=parts=>{let best=null,bz=0;for(const p of parts){if(p.k!=='ex')continue;if(Math.hypot(p.off[0],p.off[1])>.02*Math.abs(p.off[2]||1))continue;const b=p.base.map(W2);if(!best||area(b)>area(best)){best=b;bz=W(p.base[0])[2]}}return best?{poly:best,z:bz}:null};
 const conv=new Set();
 for(const e of I.all('IFCSPACE')){const parts=G(e),f=foot(parts),P3=ptsOf(parts).map(W);const poly=f?f.poly:(P3.length>2?C.hull2(P3.map(q=>[q[0],q[1]])):null);if(!poly||area(poly)<.5)continue;
  const ln=I.str(e.a[7]),nm=I.str(e.a[2]);out.spaces.push({poly,z:f?f.z:zr(P3)[0],name:ln||nm||'Raum',nr:ln?nm:'',st:stOf(e)})}
 for(const e of els){if(SKIP.test(e.t)||WALLT.test(e.t)||OPENT.test(e.t))continue;const parts=G(e);const P3=ptsOf(parts).map(W);
  if(e.t==='IFCSLAB'){const pt=e.a[8]&&e.a[8].e||'';if(P3.length<3)continue;const z=zr(P3);if(pt==='ROOF'||/dach|roof/i.test(I.str(e.a[2])+I.str(e.a[4]))){out.rest.push({e,parts});continue}out.slabs.push({z0:z[0],z1:z[1],t:z[1]-z[0],pt,st:stOf(e),pts:P3});continue}
  if(e.t==='IFCSTAIR'||e.t==='IFCSTAIRFLIGHT'||e.t==='IFCRAMPFLIGHT'){if(e.t==='IFCSTAIRFLIGHT'){const p=I.E.get([...I.aggr].find(([k,v])=>v.includes(e.id))?.[0]);if(p&&p.t==='IFCSTAIR')continue}
   let Q=P3;if(e.t==='IFCSTAIR')for(const c of I.aggr.get(e.id)||[]){const ce=I.E.get(c);if(ce)Q=Q.concat(wp(ce))}if(Q.length<3)continue;const M=I.plc(I.R(e.a[5]));out.stairs.push({pts:Q,st:stOf(e),xdir:WD(M.x)});continue}
  if(e.t==='IFCCOLUMN'){if(P3.length<3)continue;out.cols.push({pts:P3,st:stOf(e),rund:parts.some(p=>p.k==='ex'&&p.base.length>=16),mat:matKey(I.matName(e)||I.str(e.a[2]))});continue}
  if(parts.length)out.rest.push({e,parts})}
 // Geschosse: nur solche mit Bauteilen; Höhen aus dem Abstand
 const used=new Set([...ws.map(w=>w.st),...out.opens.map(o=>o.st),...out.spaces.map(s=>s.st),...out.stairs.map(s=>s.st),...out.cols.map(s=>s.st),...out.slabs.map(s=>s.st)].filter(Boolean));
 let st=stE.filter(s=>used.has(s.id));
 const zmin=ws.length?Math.min(...ws.map(w=>w.z0)):0;
 if(!st.length)st=[{id:null,name:'Erdgeschoss',z:Math.max(0,zmin)}];
 // Höhenbezug: Geschoss bei ±0.00 (oder das unterste über Terrain) wird EG
 let ie=st.findIndex(s=>Math.abs(s.z)<.5);if(ie<0)ie=st.findIndex(s=>s.z>=-.5);if(ie<0)ie=st.length-1;const dz=st[ie].z;out.hoehe=dz;
 const ids=st.map((s,i)=>{const k=i-ie;return k===0?'EG':k<0?(k===-1?'UG':(-k)+'UG'):(st.length-1-ie===1?'OG':k+'OG')});
 const STD=(k,i)=>k===0?'Erdgeschoss':k<0?(k===-1?'Untergeschoss':(-k)+'. Untergeschoss'):(st.length-1-ie===1?'Obergeschoss':k+'. Obergeschoss');
 out.storeys=st.map((s,i)=>{const z=s.z-dz,nx=st[i+1];const top=Math.max(...ws.filter(w=>w.st===s.id).map(w=>w.z1-s.z),0);
  const h=nx?nx.z-s.z:(top>1.8&&top<6?top:2.8);const generic=/^(level|ebene|niveau|story|storey|geschoss|etage)\s*[-+]?\d+$|^\d+$/i.test(s.name);
  return{ifc:s.id,id:ids[i],name:generic?STD(i-ie,i):s.name,z:Math.round(z*1000)/1000,h:Math.round(h*1000)/1000}});
 const stMap=new Map(out.storeys.map(s=>[s.ifc,s]));
 out.levelOf=(sid,z)=>{if(sid&&stMap.has(sid))return stMap.get(sid);let b=out.storeys[0],bd=1e9;for(const s of out.storeys){const zz=z-dz;const d=Math.abs(zz-s.z)-(zz>=s.z-.4&&zz<s.z+s.h-.4?10:0);if(d<bd){bd=d;b=s}}return b};
 out.dz=dz;out.W=W;
 out.refObjs=()=>refObjs(out.rest,W,dz);
 out.counts={w:ws.length,f:out.opens.filter(o=>o.kind==='fenster').length,t:out.opens.filter(o=>o.kind==='tuer').length,d:out.slabs.length,r:out.spaces.length,s:out.stairs.length,c:out.cols.length,
  dach:out.rest.filter(x=>x.e.t==='IFCROOF'||x.e.t==='IFCSLAB').length,rest:out.rest.length};
 return out}

/* ================= Referenz-Körper für 3D (ohne WASM) ================= */
function refObjs(list,W,dz){const T=C.THREE,objs=[];
 for(const {e,parts} of list){const arr=[];const push=(a,b,c)=>{for(const q of [a,b,c]){const r=W(q);arr.push(r[0],r[2]-dz,-r[1])}};
  for(const p of parts){if(p.k==='tri')for(const t of p.tris)push(...t);
   else if(p.k==='ex'){const b=p.base,t=b.map(q=>[q[0]+p.off[0],q[1]+p.off[1],q[2]+p.off[2]]);let tri=[];
    try{const loc=b.map(q=>new T.Vector2(q[0],q[1]));tri=T.ShapeUtils.triangulateShape(loc,[])}catch(_){tri=[]}if(!tri.length)for(let k=1;k+1<b.length;k++)tri.push([0,k,k+1]);
    for(const f of tri){push(b[f[0]],b[f[2]],b[f[1]]);push(t[f[0]],t[f[1]],t[f[2]])}
    for(let k=0;k<b.length;k++){const j=(k+1)%b.length;push(b[k],b[j],t[j]);push(b[k],t[j],t[k])}}}
  if(!arr.length)continue;const pos=new Float32Array(arr),bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<pos.length;i+=3){const X=pos[i],Y=-pos[i+2],Z=pos[i+1];bb[0]=Math.min(bb[0],X);bb[1]=Math.min(bb[1],Y);bb[2]=Math.min(bb[2],Z);bb[3]=Math.max(bb[3],X);bb[4]=Math.max(bb[4],Y);bb[5]=Math.max(bb[5],Z)}
  const roof=e.t==='IFCROOF'||e.t==='IFCSLAB';objs.push({eid:e.id,typ:e.t,guid:String(e.a[0]||''),name:String(e.a[2]||''),kurz:String(e.a[2]||''),pos,col:roof?[.72,.42,.3,1]:[.7,.72,.75,1],bb})}
 return objs}

/* ================= ins Modell übernehmen ================= */
const DB=[.2,.22,.25,.28,.3];
function wtFor(w,res){const ly=w.ly.map(l=>[l[0],l[1]]);
 const same=(A,B)=>A.length===B.length&&A.every((l,i)=>l[0]===B[i][0]&&Math.abs(l[1]-B[i][1])<.006);
 for(const [k,t] of Object.entries(C.WT)){if(same(t.layers,ly))return{k,flip:false};if(same(t.layers,ly.slice().reverse()))return{k,flip:true}}
 const M=C.M;M.wtImport=M.wtImport||{};let n=1;while(C.WT['IFC'+n])n++;const k='IFC'+n,T=ly.reduce((s,l)=>s+l[1],0),aw=ly.some(l=>l[0]==='daemm');
 const nm=w.lsName||(aw?'Aussenwand ':'Wand ')+w.ly.filter(l=>l[0]!=='luft').map(l=>(C.MATNAME[l[0]]||l[0])+' '+cm1(l[1])).join(' + ');
 let kurz=(aw?'AW ':'IW ')+cm1(T);if(Object.values(C.WT).some(t=>t.kurz===kurz))kurz+=' IFC';
 const def={name:nm,kurz,layers:ly,putz:[w.putz[0]||.01,w.putz[1]||.01],ifc:w.ly.map(l=>l[2])};M.wtImport[k]=def;C.WT[k]=def;res.neueTypen.push(kurz+' ('+nm+')');return{k,flip:false}}
function uebernehmen(X,opt={}){
 const res={w:0,o:0,r:0,s:0,c:0,neueTypen:[],raeumeErkannt:0,ref:0,db:[]};
 if(opt.neu){C.setModel(C.blank());C.M.levels=[]}
 const M=C.M;
 // Geschosse: vorhandene mit gleicher Höhe weiterverwenden
 const lvMap=new Map();
 for(const s of X.storeys){let l=M.levels.find(x=>Math.abs(x.z-s.z)<.3);if(!l){let id=s.id;while(M.levels.some(x=>x.id===id))id=id+"'";l={id,name:s.name,z:s.z,h:s.h};M.levels.push(l)}lvMap.set(s,l)}
 M.levels.sort((a,b)=>a.z-b.z);if(!M.levels.some(l=>l.id===M.cur))M.cur=M.levels[0].id;
 const LV=(sid,z)=>lvMap.get(X.levelOf(sid,z));
 // Wände
 const nw=[];const byIfc=new Map();
 for(const w of X.walls){const lv=LV(w.st,w.z0+.3);const t=wtFor(w,res);let a=w.a,b=w.b;if(t.flip)[a,b]=[b,a];
  const o={id:null,lv:lv.id,a:[a[0],a[1]],b:[b[0],b[1]],type:t.k,_T:w.T};nw.push(o);for(const id of w.ids)byIfc.set(id,o)}
 // Enden auf die Achse der anstossenden Wand (Ecken, T-Stösse)
 for(const w of nw)for(const k of ['a','b']){const Pk=w[k],u=nrm(sub(w.b,w.a));let best=null,bd=1e9;
  for(const o of nw){if(o===w||o.lv!==w.lv)continue;const uo=nrm(sub(o.b,o.a));const den=cr(u,uo);if(Math.abs(den)<.2)continue;const t=cr(sub(o.a,w.a),uo)/den,Xp=add(w.a,mul(u,t)),d=len(sub(Xp,Pk)),so=dot(sub(Xp,o.a),uo),Lo=len(sub(o.b,o.a));
   if(d<w._T/2+o._T+.05&&so>-o._T&&so<Lo+o._T&&d<bd){bd=d;best={Xp,o,so,Lo}}}
  if(best){w[k]=best.Xp;const o=best.o;if(best.so<o._T*1.01+.05)o.a=best.Xp;else if(best.so>best.Lo-o._T*1.01-.05)o.b=best.Xp}}
 for(const w of nw){if(len(sub(w.b,w.a))<.05)continue;w.id=C.nid('W');delete w._T;M.walls.push(w);res.w++}
 C.joints();
 // Fenster und Türen
 for(const o of X.opens){let w=o.host?byIfc.get(o.host):null;const lv0=LV(o.st,Math.min(...o.pts.map(q=>q[2]))+.3);
  const c=[o.pts.reduce((s,q)=>s+q[0],0)/o.pts.length,o.pts.reduce((s,q)=>s+q[1],0)/o.pts.length];
  if(!w||!w.id){let bd=1e9;w=null;for(const x of nw){if(!x.id||x.lv!==lv0.id)continue;const I=C.info(x),s=dot(sub(c,I.a),I.u),d=Math.abs(dot(sub(c,I.a),I.n));if(s<-.05||s>I.L+.05||d>I.T/2+.25)continue;if(d<bd){bd=d;w=x}}}
  if(!w)continue;const I=C.info(w),lv=C.lvOf(w.lv);let s0=1e9,s1=-1e9,z0=1e9,z1=-1e9;for(const q of o.pts){const s=dot(sub([q[0],q[1]],I.a),I.u);s0=Math.min(s0,s);s1=Math.max(s1,s);z0=Math.min(z0,q[2]);z1=Math.max(z1,q[2])}
  const width=o.ow||(s1-s0),h=o.oh||(z1-z0);if(width<.2||h<.2)continue;let zb=z0;if(o.own.length>2){zb=Math.min(...o.own.map(q=>q[2]))}
  const sill=o.kind==='fenster'?Math.max(0,Math.round((zb-X.dz-lv.z)*1000)/1000):0;
  M.open.push({id:C.nid(o.kind==='fenster'?'F':'T'),kind:o.kind,wall:w.id,tpl:'frei',t:(s0+s1)/2,w:Math.round(width*1000)/1000,h:Math.round(h*1000)/1000,sill,mat:C.FMAT.find(m=>m.toLowerCase()===String(o.mat).toLowerCase())||'Holz-Metall',lage:'mw',hinge:'l',swing:'in'});res.o++}
 // Deckenstärke je Geschoss (Decke über dem Geschoss)
 for(const s of X.slabs){if(s.pt==='BASESLAB')continue;const top=s.z1-X.dz;const l=M.levels.find(l=>Math.abs(l.z+l.h-top)<.15);if(!l||!(s.t>.1&&s.t<.5))continue;const d=DB.reduce((b,x)=>Math.abs(x-s.t)<Math.abs(b-s.t)?x:b);if(l.db!==d){l.db=d;res.db.push(l.id+' '+Math.round(d*100)+' cm')}}
 // Räume
 const NUTZ=s=>{s=(s||'').toLowerCase();return /bad|dusche|wc/.test(s)?'Bad/WC':/küche|kueche|kochen/.test(s)?'Kochen':/zimmer|schlaf/.test(s)?'Schlafen':/gang|flur|entr|korridor|treppe|vorplatz/.test(s)?'Verkehr':/keller|abstell|reduit|lager/.test(s)?'Abstellen':/technik|heiz/.test(s)?'Technik':'Wohnen'};
 for(const s of X.spaces){const lv=LV(s.st,s.z+.3);M.rooms.push({id:C.nid('R'),lv:lv.id,name:s.name,nr:s.nr||undefined,nutz:NUTZ(s.name),poly:s.poly.map(q=>[q[0],q[1]])});res.r++}
 if(!X.spaces.length&&opt.raeume!==false)for(const l of new Set(nw.filter(w=>w.id).map(w=>w.lv))){const n=raeumeErkennen(l);res.raeumeErkannt+=n;res.r+=n}
 // Treppen
 for(const s of X.stairs){const r=minRect(s.pts.map(q=>[q[0],q[1]]));if(!r||r.L<.8)continue;const z=Math.min(...s.pts.map(q=>q[2]));const lv=LV(s.st,z+.3);
  const lo=s.pts.filter(q=>q[2]<z+.25),m=lo.length&&lo.length<s.pts.length?lo.reduce((a,q)=>a+dot(sub([q[0],q[1]],r.c),r.u),0)/lo.length:(dot(s.xdir,[r.u[0],r.u[1],0])>=0?-1:1);
  const dir=m<=0?r.u:mul(r.u,-1),a=add(r.c,mul(dir,-r.L/2));const st=C.mkStair(lv.id,a,add(a,dir),Math.round(r.T*100)/100);const n=C.stairCalc(st).n;st.g=Math.max(.22,Math.min(.34,Math.round(r.L/Math.max(1,n-1)*1000)/1000));M.stairs.push(st);res.s++}
 // Stützen (wenn die Bauteil-Erweiterung da ist)
 if(Array.isArray(M.stuetzen))for(const s of X.cols){const r=minRect(s.pts.map(q=>[q[0],q[1]]));if(!r)continue;const z=Math.min(...s.pts.map(q=>q[2]));const lv=LV(s.st,z+.3);
  M.stuetzen.push({id:C.nid('BS'),lv:lv.id,p:r.c,form:s.rund?'rund':'eckig',b:Math.round(r.L*100)/100,t:Math.round(r.T*100)/100,rot:Math.round(Math.atan2(r.u[1],r.u[0])*180/Math.PI*10)/10,mat:s.mat==='holz'?'holz':s.mat==='andere'?'stahl':'beton'});res.c++}
 // Lage
 if(X.lv95&&opt.neu!==false){M.lv95=Object.assign({},M.lv95||{},{e:X.lv95.e,n:X.lv95.n})}
 if(opt.neu){M.cur=(M.levels.find(l=>l.id==='EG')||M.levels[0]).id}
 // Dach und Übriges als Referenz im 3D
 if(opt.neu&&C.austausch&&C.austausch.REFS){const RF=C.austausch.REFS;for(let i=RF.length-1;i>=0;i--)if(RF[i].ifcImport)RF.splice(i,1)}
 if(opt.neu&&X.counts.dach&&M.roof)M.roof.typ='kein';// Dach kommt als Referenz, kein zweites automatisches Dach
 if(opt.ref!==false&&X.rest.length&&C.austausch&&C.austausch.REFS){const objs=X.refObjs();if(objs.length){const RF=C.austausch.REFS;RF.push({id:'REF'+(RF.length+1),name:X.name+' (Dach, Übriges)',rolle:'arch',objs,storeys:[],show:true,ifcImport:true});res.ref=objs.length}}
 return res}
// Räume aus den Wänden (Rechtecke zwischen den Wandoberflächen)
function raeumeErkennen(lv){C.joints();const M=C.M,e=C.extents(lv);if(!e)return 0;let n=0;const st=.3;
 const rectAt=p=>{const hit=[1e9,1e9,1e9,1e9],dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  for(const w of M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E)continue;const k=I.ly.length;
   for(const [b,li,side] of [[0,0,0],[k,k-1,1]]){const s0=E[0].lay[li][side],s1=E[1].lay[li][side],A=C.pt(I,s0,I.d[b]),B=C.pt(I,s1,I.d[b]),seg=sub(B,A);
    dirs.forEach((d,i)=>{const den=cr(d,seg);if(Math.abs(den)<1e-9)return;const t=cr(sub(A,p),seg)/den,uu=cr(sub(A,p),d)/den;if(t>.01&&uu>=-1e-6&&uu<=1+1e-6&&t<hit[i])hit[i]=t})}}
  if(hit.some(h=>h>40))return null;return[p[0]-hit[1],p[1]-hit[3],p[0]+hit[0],p[1]+hit[2]]};
 for(let x=e[0]+st/2;x<e[2];x+=st)for(let y=e[1]+st/2;y<e[3];y+=st){const p=[x,y];if(M.rooms.some(r=>r.lv===lv&&C.inPoly(p,r.poly)))continue;if(C.wallAt&&C.wallAt(p,.03))continue;
  const b=rectAt(p);if(!b)continue;const [x0,y0,x1,y1]=b;if(x1-x0<.8||y1-y0<.8||(x1-x0)*(y1-y0)<1.5)continue;
  if(M.rooms.some(r=>{if(r.lv!==lv)return false;const q=C.bbox(r.poly);return Math.min(q[2],x1)-Math.max(q[0],x0)>.05&&Math.min(q[3],y1)-Math.max(q[1],y0)>.05}))continue;
  M.rooms.push({id:C.nid('R'),lv,name:C.nextName?C.nextName():'Raum',nutz:'Wohnen',poly:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]});n++}
 return n}

/* ================= Bedienung: Datei wählen, Vorschau, übernehmen ================= */
const HINW={rvt:'Revit',rfa:'Revit',pln:'Archicad',pla:'Archicad',tpl:'Archicad'};
function hinweis(ext){const p=HINW[ext]||'';
 return p==='Revit'?'**Revit-Dateien (.rvt) sind geschlossen** – der Browser kann sie nicht lesen. In Revit: **Datei › Exportieren › IFC**, Version «IFC 2x3 Coordination View 2.0» oder «IFC4 Reference View», unter «Einstellungen ändern» *Basismengen exportieren* und *Räume (IfcSpace)* einschalten, Massstab Meter oder Millimeter. Die .ifc-Datei dann hier mit «IFC (Revit/Archicad) übernehmen» laden.'
 :p==='Archicad'?'**Archicad-Dateien (.pln/.pla) sind geschlossen** – der Browser kann sie nicht lesen. In Archicad: **Datei › Speichern unter › IFC (.ifc)**, Übersetzer «Allgemeiner Übersetzer» oder «Coordination View 2.0», Wände mit Mehrschichtaufbau und Zonen (Räume) mitgeben. Die .ifc-Datei dann hier mit «IFC (Revit/Archicad) übernehmen» laden.'
 :'Dieses Format kann ich nicht lesen. Möglich: IFC (aus Revit, Archicad, Vectorworks, Allplan), für Unterlagen DXF, PDF, PNG, JPG.'}
let X=null,FILE=null,OPT={ausrichten:true,raeume:true,neu:true};
function waehlen(){const i=document.createElement('input');i.type='file';i.accept='.ifc,.rvt,.rfa,.pln,.pla,.tpl,.ifczip,.ifcxml';i.style.display='none';i.id='impfile';document.body.appendChild(i);
 i.onchange=()=>{const f=i.files[0];i.remove();if(f)oeffnen(f)};i.click()}
async function oeffnen(file){const ext=(file.name||'').toLowerCase().split('.').pop();
 if(HINW[ext]){dlg(`<h3>${esc(file.name)}</h3><p>${C.md?C.md(hinweis(ext)):esc(hinweis(ext))}</p><div class="btns"><button class="ib" data-ix="zu">Schliessen</button></div>`);C.say(hinweis(ext));return}
 if(ext==='ifczip'||ext==='ifcxml'){C.say('Bitte als normale .ifc-Datei (STEP) exportieren – .ifczip und .ifcxml lese ich noch nicht.');return}
 if(ext!=='ifc'){C.say(hinweis(ext));return}
 FILE=file;C.say(`Lese IFC «${esc(file.name)}» (${(file.size/1048576).toFixed(1)} MB) …`);dlg(`<h3>${esc(file.name)}</h3><p id="ixst">Lese IFC …</p>`);
 await new Promise(r=>setTimeout(r,30));
 try{const txt=await file.text();FILE._txt=txt;X=auswerten(txt,file.name,OPT);vorschau()}
 catch(e){console.warn(e);X=null;dlg(`<h3>${esc(file.name)}</h3><p class="warn">Diese IFC-Datei liess sich nicht lesen: ${esc(e&&e.message||e)}</p><div class="btns"><button class="ib" data-ix="zu">Schliessen</button></div>`);C.say('IFC konnte nicht gelesen werden: '+esc(e&&e.message||e))}}
function zusammenfassung(X){const c=X.counts,o=[];
 o.push(pl(X.storeys.length,'Geschoss','Geschosse'),pl(c.w,'Wand','Wände')+(X.merged?` (${pl(X.merged,'Schichtwand','Schichtwände')} zusammengeführt)`:''),pl(c.f,'Fenster','Fenster'),pl(c.t,'Tür','Türen'),pl(c.d,'Decke','Decken'),
  c.r?pl(c.r,'Raum','Räume'):'Räume werden aus den Wänden erkannt');if(c.s)o.push(pl(c.s,'Treppe','Treppen'));if(c.c)o.push(pl(c.c,'Stütze','Stützen'));if(c.rest)o.push(`${pl(c.rest,'weiteres Bauteil','weitere Bauteile')}${c.dach?' (mit Dach)':''} als 3D-Referenz`);return o}
function vorschau(){if(!X)return;const c=X.counts;
 const lyT=new Map();for(const w of X.walls){const k=w.ly.map(l=>(C.MATNAME[l[0]]||l[0])+' '+cm1(l[1])).join(' + ');lyT.set(k,(lyT.get(k)||0)+1)}
 let h=`<h3>IFC übernehmen: ${esc(X.name)}</h3><p class="sub">${esc(X.schema||'IFC')}${X.U!==1?', Einheit '+(X.U===.001?'mm':X.U===.01?'cm':X.U+' m'):''}</p>`;
 h+=`<div class="ixcols"><div><ul id="ixsum">${zusammenfassung(X).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
 h+=`<table class="ixt"><tr><th>Geschoss</th><th>Kote</th><th>Höhe</th></tr>${X.storeys.slice().reverse().map(s=>`<tr><td>${esc(s.id)} · ${esc(s.name)}</td><td>${s.z>=0?'+':''}${s.z.toFixed(2)}</td><td>${s.h.toFixed(2)}</td></tr>`).join('')}</table>`;
 h+=`<p class="sub"><b>Wandaufbauten</b> (Rohmass, Putz separat):<br>${[...lyT].map(([k,n])=>`${n}× ${esc(k)}`).join('<br>')||'–'}</p>`;
 if(X.lv95)h+=`<p class="sub">Landeskoordinaten erkannt: verschoben um E ${Math.round(X.lv95.e).toLocaleString('de-CH')} / N ${Math.round(X.lv95.n).toLocaleString('de-CH')} (bleibt im Projekt für den IFC-Export).</p>`;
 if(Math.abs(X.hoehe)>.01)h+=`<p class="sub">Höhenbezug: EG auf ±0.00 gesetzt (in der Datei ${X.hoehe.toFixed(2)} m).</p>`;
 h+=`<label><input type="checkbox" data-ix="ausrichten" ${OPT.ausrichten?'checked':''}> rechtwinklig ausrichten${Math.abs(X.rot)>.05?` (Hauptrichtung ${X.rot.toFixed(1)}°)`:''}</label>`;
 if(!c.r)h+=`<label><input type="checkbox" data-ix="raeume" ${OPT.raeume?'checked':''}> Räume aus den Wänden erkennen</label>`;
 h+=`<label><input type="radio" name="ixneu" data-ix="neu1" ${OPT.neu?'checked':''}> als neues Modell (ersetzt das aktuelle, Rückgängig möglich)</label><label><input type="radio" name="ixneu" data-ix="neu0" ${OPT.neu?'':'checked'}> zum aktuellen Modell dazu</label>`;
 if(X.notes.length)h+=`<details><summary class="sub">${X.notes.length} Hinweis${X.notes.length===1?'':'e'}</summary><p class="sub">${X.notes.slice(0,12).map(esc).join('<br>')}</p></details>`;
 h+=`</div><div>${skizze(X)}</div></div>`;
 h+=`<div class="btns"><button class="ib go" data-ix="ok">Bearbeitbar übernehmen</button><button class="ib" data-ix="ref">Nur als Referenz (3D)</button><button class="ib" data-ix="zu">Abbrechen</button></div>`;
 dlg(h)}
function skizze(X){const ws=X.walls;if(!ws.length)return'<p class="sub">Keine Wände gefunden.</p>';
 const eg=X.storeys.find(s=>s.id==='EG')||X.storeys[0];const mine=ws.filter(w=>X.levelOf(w.st,w.z0+.3)===eg);const L=mine.length?mine:ws;
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const w of L)for(const q of [w.a,w.b]){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
 const S=Math.min(300/(x1-x0+1),240/(y1-y0+1)),tx=q=>[(q[0]-x0+.5)*S,(y1-q[1]+.5)*S];
 const poly=w=>{const h=w.T/2,P=[add(w.a,mul(w.n,h)),add(w.b,mul(w.n,h)),add(w.b,mul(w.n,-h)),add(w.a,mul(w.n,-h))].map(tx);return P.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')};
 return `<svg id="ixsk" width="${Math.round((x1-x0+1)*S)}" height="${Math.round((y1-y0+1)*S)}" style="max-width:100%;background:#fff;border:1px solid var(--rand);border-radius:8px">${L.map(w=>`<polygon points="${poly(w)}" fill="${w.ly.some(l=>l[0]==='daemm')?'#d8a48e':'#bbb'}" stroke="#333" stroke-width=".8"/>`).join('')}</svg><p class="sub">${esc(eg?eg.name:'')} (Vorschau)</p>`}
let box=null;
function dlg(h){if(!box){box=document.createElement('div');box.id='impx';document.body.appendChild(box);const st=document.createElement('style');
  st.textContent=`#impx{position:fixed;inset:0;background:#0004;display:none;align-items:center;justify-content:center;z-index:60}#impx>div{background:#fff;border-radius:14px;box-shadow:0 10px 40px #0003;padding:16px 18px;max-width:780px;width:92vw;max-height:88vh;overflow:auto;font-size:13px}
#impx h3{margin:0 0 6px;font-size:16px}#impx .ixcols{display:flex;gap:16px;flex-wrap:wrap}#impx .ixcols>div{flex:1 1 300px}#impx ul{margin:6px 0;padding-left:18px}#impx label{display:block;margin:4px 0}
#impx .ixt{border-collapse:collapse;margin:6px 0}#impx .ixt td,#impx .ixt th{padding:2px 8px;border-bottom:1px solid #eee;text-align:left}#impx .btns{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}#impx .go{background:var(--akzent,#1f4e79);color:#fff;border-color:var(--akzent,#1f4e79)}#impx .warn{color:#b3261e}`;
  document.head.appendChild(st);box.addEventListener('click',klick);box.addEventListener('change',wechsel)}
 box.innerHTML=`<div>${h}</div>`;box.style.display='flex'}
const zu=()=>{if(box)box.style.display='none'};
function klick(e){if(e.target===box)return zu();const b=e.target.closest('[data-ix]');if(!b||b.tagName==='INPUT')return;const k=b.dataset.ix;
 if(k==='zu')return zu();
 if(k==='ok'||k==='ref'){if(!X)return;if(k==='ref'){if(!C.austausch){C.say('3D-Referenz nicht verfügbar.');return}
   const all=allRef();const RF=C.austausch.REFS;RF.push({id:'REF'+(RF.length+1),name:X.name,rolle:'arch',objs:all,storeys:X.storeys.map(s=>({name:s.name,z:s.z})),show:true});zu();C.refresh(true);
   C.say(`«${esc(X.name)}» als Referenz geladen: ${all.length} Körper, im 3D halbtransparent. Links «Austausch › IFC / Referenzmodelle».`);return}
  const r=uebernehmen(X,OPT);C.commit();zu();if(C.fitPlan)C.fitPlan();C.refresh(true);
  C.say(`IFC übernommen: ${pl(r.w,'Wand','Wände')}, ${r.o} Fenster/Türen, ${pl(r.r,'Raum','Räume')}${r.raeumeErkannt?` (${r.raeumeErkannt} aus den Wänden erkannt)`:''}${r.s?', '+pl(r.s,'Treppe','Treppen'):''}${r.c?', '+pl(r.c,'Stütze','Stützen'):''}`+
   `${r.neueTypen.length?`. Neue Wandtypen: ${r.neueTypen.map(esc).join('; ')}`:''}${r.db.length?`. Decken: ${r.db.join(', ')}`:''}${r.ref?`. ${pl(r.ref,'weiterer Körper','weitere Körper')} (Dach …) als 3D-Referenz`:''}. Alles ist jetzt normal bearbeitbar.`);
  LAST=r;return}}
let LAST=null;
// alle Bauteile als Referenz (eigene Dreiecke, ohne WASM)
function allRef(){if(!FILE||!FILE._txt)return[];return refObjs(ifcAll(FILE._txt).list,X.W,X.dz)}
function ifcAll(txt){const I=ifcModel(txt),list=[];const SK=/^IFC(OPENINGELEMENT|SPACE|SITE|BUILDING|BUILDINGSTOREY|PROJECT|ANNOTATION|GRID|VIRTUALELEMENT)$/;
 for(const [t,L] of I.T){if(SK.test(t)||t.endsWith('TYPE'))continue;for(const e of L){if(!Array.isArray(e.a)||!(e.a[5]&&e.a[5].r))continue;const pl=I.E.get(e.a[5].r);if(!pl||!/PLACEMENT$/.test(pl.t))continue;const parts=I.shape(e);if(parts.length)list.push({e,parts})}}
 return{list}}
function wechsel(e){const t=e.target;if(!t.dataset||!t.dataset.ix)return;const k=t.dataset.ix;
 if(k==='ausrichten'){OPT.ausrichten=t.checked;if(FILE&&FILE._txt){X=auswerten(FILE._txt,FILE.name,OPT);vorschau()}}
 if(k==='raeume')OPT.raeume=t.checked;if(k==='neu1')OPT.neu=true;if(k==='neu0')OPT.neu=false}

/* ================= Anmeldung im Programm ================= */
const EINF=[['imp:ifc','IFC (Revit/Archicad) übernehmen …','Wände mit Schichten, Fenster, Türen, Geschosse',waehlen],
 ['imp:ul','Bestandesplan (DXF/PDF/Bild) …','als Unterlage im Grundriss',()=>{C.setTool('unterlage');setTimeout(()=>{const f=$('#ul_file');if(f)f.click()},0)}]];
C.EINFUEGEN=(C.EINFUEGEN||[]).concat(EINF.map(([id,name,info,run])=>({id,name,info,run})));// für die Werkzeugleiste mit Registern («Einfügen»)
C.HOOKS.pb.push(({li,g})=>g('imp','Einfügen',EINF.map(x=>li(x[0].replace('imp:','ein:'),x[1].replace(' …',''),false)).join('')));
C.HOOKS.pbClick.push((k,v)=>{if(k!=='ein')return false;const x=EINF.find(q=>q[0]==='imp:'+v);if(x)x[3]();return true});
C.HOOKS.commands.push(s=>{if(/^(ifc|revit|archicad)( datei)?( (übernehmen|uebernehmen|importieren|einlesen|laden|öffnen))$|^(importieren|import) (ifc|revit|archicad)$|^(revit|archicad)$/.test(s)){setTimeout(waehlen,0);return 'IFC-Datei wählen (aus Revit oder Archicad exportiert) …'}return null});
C.HOOKS.start.push(()=>{const M=C.M;for(const [k,d] of Object.entries(M.wtImport||{}))if(!C.WT[k])C.WT[k]=d;
 const m=$('#expm');if(m&&!m.querySelector('[data-imp]')){m.insertAdjacentHTML('beforeend','<button data-imp="ifc">IFC (Revit/Archicad) übernehmen …<small>als bearbeitbares Modell: Geschosse, Wände mit Schichten, Fenster, Türen, Räume</small></button>');
  m.querySelector('[data-imp]').addEventListener('click',()=>{m.classList.remove('on');m.style.display='';waehlen()})}});
// Wandtypen aus einem IFC bleiben nach Rückgängig / Laden bekannt
C.HOOKS.refresh.push(()=>{const W=C.M&&C.M.wtImport;if(W)for(const [k,d] of Object.entries(W))if(!C.WT[k])C.WT[k]=d});
C.importe={parseStep,ifcModel,auswerten,uebernehmen,oeffnen,waehlen,hinweis,raeumeErkennen,get X(){return X},get LAST(){return LAST},OPT};
