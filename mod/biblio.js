// mod:biblio – Büro-Bibliothek mit Herstellerdaten-Import (Christian 17.12.2026: «einen Weg, damit man BIMobject und CADENAS
// oder dwg / dxf etc. importieren kann und in die Bibliothek einfügen kann»).
// Rechtlich (cad/hersteller/hersteller-cad-daten.md): Herstellerdaten nur in eigenen Projekten, nicht als Katalog an Dritte.
// Darum: kein vorbefüllter Katalog, der Nutzer lädt selbst; gespeichert pro Büro im Browser (IndexedDB), Austausch im Büro als .bzlib.
// Import: IFC (Name, Hersteller, Masse und Kennwerte aus den PropertySets, 3D-Körper über web-ifc/mod:sanitas, Umriss von oben
// als Grundrisssymbol), DXF/DWG (2D-Block, Einheit, Einfügepunkt; DWG über mod:import2), ZIP von BIMobject/CADENAS
// (beste Datei IFC > DWG > DXF), PDF-Datenblatt (Kennwerte Uw/Ug/g/Rw/EI/RC aus dem Text). RFA/RVT: klare Meldung.
// Einsetzen: Fenster/Tür/Tor als echte Öffnung (M.open mit Feld bib), übrige als Objekt M.bib (BB…), an Wand ausgerichtet.
const C=window.CAD,H=C.HOOKS;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cm=v=>Math.round(v*100),r3=v=>+(+v).toFixed(3);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const FFLATE='https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js';
const PDFJS='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
const KATS=['Fenster','Tür','Tor','Storen','Sanitär','Küche','Möbel','Lift','Kragplatte','Detail','Diverses'];
const OEFF={Fenster:'fenster','Tür':'tuer',Tor:'tuer'};
const HDEF={Fenster:1.4,'Tür':2.1,Tor:2.125,Storen:.3,'Sanitär':.85,'Küche':.9,'Möbel':.75,Lift:2.3,Kragplatte:.2,Detail:0,Diverses:1};
const UNIT={1:.0254,2:.3048,4:.001,5:.01,6:1};

/* ================= Speicher (IndexedDB, Rückfall localStorage) ================= */
const DBN='bzcad-biblio';let LIB=[],DB=null;
const idb=()=>DB||(DB=new Promise((res,rej)=>{const r=indexedDB.open(DBN,1);r.onupgradeneeded=()=>r.result.createObjectStore('o',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
const tx=(mode,f)=>idb().then(db=>new Promise((res,rej)=>{const t=db.transaction('o',mode),s=t.objectStore('o');const q=f(s);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)}));
const sortLib=()=>LIB.sort((a,b)=>(a.kat+a.hs+a.prod).localeCompare(b.kat+b.hs+b.prod,'de'));
const READY=(async()=>{try{LIB=(await tx('readonly',s=>s.getAll()))||[]}catch(e){try{LIB=JSON.parse(localStorage.getItem(DBN)||'[]')}catch(_){LIB=[]}}sortLib();
 if(C.M&&C.M.bib&&C.M.bib.length)try{C.refresh()}catch(_){}})();
async function libPut(o){const i=LIB.findIndex(x=>x.id===o.id);if(i>=0)LIB[i]=o;else LIB.push(o);sortLib();
 try{await tx('readwrite',s=>s.put(o));return true}catch(e){try{localStorage.setItem(DBN,JSON.stringify(LIB));return true}catch(_){return false}}}
async function libDel(id){LIB=LIB.filter(x=>x.id!==id);try{await tx('readwrite',s=>s.delete(id))}catch(e){try{localStorage.setItem(DBN,JSON.stringify(LIB))}catch(_){}}}
const libOf=id=>LIB.find(x=>x.id===id);

/* ================= Kategorie, Kennwerte ================= */
function katVon(cls,t){t=String(t||'').toLowerCase();cls=String(cls||'').toUpperCase();
 if(/isokorb|kragplatte|balkonanschluss|kragarm/.test(t))return'Kragplatte';
 if(/sektional|garagentor|kipptor|rolltor|\btor\b/.test(t))return'Tor';
 if(/^IFCDOOR/.test(cls)||/\btür|tuer|door\b|haustür/.test(t))return'Tür';
 if(/^IFCWINDOW/.test(cls)||/fenster|window|dachfenster/.test(t))return'Fenster';
 if(/^IFCSHADINGDEVICE/.test(cls)||/storen|raffstore|rollladen|markise|lamellen|sonnenschutz|blind/.test(t))return'Storen';
 if(/^IFCTRANSPORTELEMENT/.test(cls)||/\blift|aufzug|elevator/.test(t))return'Lift';
 if(/küche|kueche|kochfeld|backofen|steamer|kühl|geschirrspül|dunstabzug|kitchen|oven/.test(t))return'Küche';
 if(/^IFC(SANITARYTERMINAL|FLOWTERMINAL)/.test(cls)||/waschtisch|lavabo|\bwc\b|klosett|dusch|badewanne|wanne|urinal|bidet|armatur|sanitär/.test(t))return'Sanitär';
 if(/^IFCFURNI/.test(cls)||/tisch|stuhl|bett|schrank|sofa|sessel|fauteuil|couch|regal|möbel|chair|table|armchair/.test(t))return'Möbel';
 if(/detail|anschluss|schnitt/.test(t))return'Detail';
 return'Diverses'}
// Kennwerte als Liste [[Name, Wert]]
const KWN=[[/^(thermaltransmittance|uw|u-?wert fenster)$/i,'Uw','W/m²K'],[/^(ug|u-?wert glas|glazingthermaltransmittance)$/i,'Ug','W/m²K'],[/^(uvalue|u-?wert|u)$/i,'U','W/m²K'],
 [/^(solarheatgaintransmittance|g-?wert|g)$/i,'g',''],[/^(acousticrating|rw|schalldämmmass|schalldaemmung|soundreduction)$/i,'Rw','dB'],[/^(firerating|brandschutz|feuerwiderstand)$/i,'EI',''],
 [/^(securityrating|einbruchschutz|widerstandsklasse)$/i,'RC',''],[/^(weight|gewicht|nettogewicht)$/i,'Gewicht','kg']];
function kwAus(props){const o=[];for(const [k,p] of Object.entries(props)){const m=KWN.find(q=>q[0].test(k.trim()));if(!m||o.some(q=>q[0]===m[1]))continue;let v=String(p.v).trim();if(!v)continue;
 v=v.replace(new RegExp('^'+m[1]+'\\s*[:=]?\\s*','i'),'');if(/^[0-9.]+$/.test(v)&&m[2])v=v+' '+m[2];o.push([m[1],v])}return o}
const kwText=kw=>(kw||[]).map(q=>q[0]+' '+q[1]).join(' · ');
const kwParse=s=>String(s||'').split(/\n|;/).map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^([^=:]+?)\s*[=:]\s*(.+)$/)||l.match(/^(\S+)\s+(.+)$/);return m?[m[1].trim(),m[2].trim()]:[l,'']});
const kwZahl=(kw,k)=>{const q=(kw||[]).find(x=>x[0].toLowerCase()===k.toLowerCase());if(!q)return null;const n=parseFloat(String(q[1]).replace(',','.'));return isFinite(n)?n:null};
const hsTeilen=s=>{const m=String(s||'').match(/^(.*?\b(?:AG|GmbH|SA|Sàrl|S\.A\.|Ltd|KG))\b[\s,:–-]*(.*)$/);return m?{hs:m[1].trim(),prod:m[2].trim()}:null};
const stamm=n=>String(n||'Objekt').split('/').pop().replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim();
const quelleVon=s=>/bimobject/i.test(s)?'BIMobject':/cadenas|partcommunity|partserver|bimcatalogs/i.test(s)?'CADENAS':/warema/i.test(s)?'WAREMA CAD':/schindler/i.test(s)?'Schindler Plan & Design':'';

/* ================= IFC (Text-Leser für Name, Psets; Körper über mod:sanitas/web-ifc) ================= */
const dec=s=>s.replace(/\\X2\\([0-9A-F]+)\\X0\\/gi,(m,h)=>h.match(/.{4}/g).map(x=>String.fromCharCode(parseInt(x,16))).join('')).replace(/\\S\\(.)/g,(m,c)=>String.fromCharCode(c.charCodeAt(0)+128));
function args(s){let i=0;const rd=()=>{const out=[];while(i<s.length){const c=s[i];
  if(c==="'"){let j=i+1,v='';while(j<s.length){if(s[j]==="'"){if(s[j+1]==="'"){v+="'";j+=2;continue}break}v+=s[j++]}i=j+1;out.push({s:dec(v)})}
  else if(c==='('){i++;out.push(rd())}else if(c===')'){i++;return out}else if(c===','||c===' '||c==='\n'||c==='\r'||c==='\t')i++;
  else{let j=i;while(j<s.length&&!/[,()]/.test(s[j]))j++;const tok=s.slice(i,j).trim();i=j;if(s[i]==='('&&/^[A-Z]/.test(tok)){i++;const inn=rd();out.push({t:tok,v:inn[0]})}else out.push(tok)}}return out};return rd()}
const PRODS=['IFCWINDOW','IFCWINDOWSTANDARDCASE','IFCDOOR','IFCDOORSTANDARDCASE','IFCSHADINGDEVICE','IFCTRANSPORTELEMENT','IFCSANITARYTERMINAL','IFCFLOWTERMINAL','IFCFURNISHINGELEMENT','IFCFURNITURE','IFCDISCRETEACCESSORY','IFCMECHANICALFASTENER','IFCBUILDINGELEMENTPROXY','IFCELEMENTASSEMBLY','IFCMEMBER','IFCPLATE','IFCBEAM','IFCCOVERING','IFCRAILING'];
function ifcText(txt){const E=new Map();
 for(const m of txt.matchAll(/#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(([\s\S]*?)\)\s*;(?=\s*(?:#\d+\s*=|ENDSEC))/g))E.set('#'+m[1],{t:m[2],raw:m[3]});
 const A=new Map(),ar=id=>{if(!A.has(id)){const e=E.get(id);A.set(id,e?args(e.raw):[])}return A.get(id)};
 let f=1;for(const [id,e] of E)if(e.t==='IFCSIUNIT'&&/\.LENGTHUNIT\./.test(e.raw)){f=/\.MILLI\./.test(e.raw)?.001:/\.CENTI\./.test(e.raw)?.01:/\.DECI\./.test(e.raw)?.1:1;break}
 let pid=null;for(const t of PRODS){for(const [id,e] of E)if(e.t===t){pid=id;break}if(pid)break}
 if(!pid)throw new Error('In der IFC-Datei steht kein Bauteil (IfcWindow, IfcDoor, IfcFurnishingElement …).');
 const P=ar(pid),cls=E.get(pid).t,S=x=>x&&x.s!=null?x.s:'';
 const o={cls,name:S(P[2]),desc:S(P[3]),otyp:S(P[4]),tag:S(P[7]),props:{},f};
 if(/^IFC(WINDOW|DOOR)/.test(cls)){const hh=parseFloat(P[8]),ww=parseFloat(P[9]);if(hh>0)o.oh=hh*f;if(ww>0)o.ow=ww*f}
 const val=x=>{if(x==null)return null;if(typeof x==='object'&&x.t){const v=x.v;let n=typeof v==='string'?parseFloat(v):v&&v.s!=null?v.s:v;
   if(typeof v==='string'&&/^\.(T|F)\.$/.test(v))return{v:v==='.T.'?'ja':'nein'};if(typeof n==='number'&&isFinite(n)){const len=/LENGTHMEASURE/.test(x.t);return{v:String(+(len?n*f:n).toFixed(4)),n:len?n*f:n,len}}return{v:String(n??'')}}
  if(x&&x.s!=null)return{v:x.s};return null};
 const pset=id=>{const e=E.get(id);if(!e)return;const a=ar(id);
  if(e.t==='IFCPROPERTYSET'){for(const r of a[4]||[]){const pe=E.get(r);if(!pe)continue;const pa=ar(r);if(pe.t==='IFCPROPERTYSINGLEVALUE'){const v=val(pa[2]);if(v&&!o.props[S(pa[0])])o.props[S(pa[0])]=v}}}
  else if(e.t==='IFCELEMENTQUANTITY'){for(const r of a[5]||[]){const pe=E.get(r);if(!pe)continue;const pa=ar(r);const n=parseFloat(pa[3]);if(isFinite(n)&&!o.props[S(pa[0])])o.props[S(pa[0])]=/LENGTH/.test(pe.t)?{v:String(+(n*f).toFixed(4)),n:n*f,len:1}:{v:String(n),n}}}};
 for(const [id,e] of E){if(e.t==='IFCRELDEFINESBYPROPERTIES'){const a=ar(id);if((a[4]||[]).includes(pid))pset(a[5])}
  else if(e.t==='IFCRELDEFINESBYTYPE'){const a=ar(id);if((a[4]||[]).includes(pid)){const ta=ar(a[5]);if(S(ta[2]))o.typ=S(ta[2]);for(const r of ta[5]||[])pset(r)}}}
 const head=(txt.match(/FILE_NAME\s*\(([\s\S]*?)\);/)||[])[1]||'';o.quelle=quelleVon(head+' '+txt.slice(0,4000));
 const org=args(head);o.orgs=[].concat(org[3]||[]).map(S).filter(Boolean);return o}
const pv=(props,re)=>{for(const [k,p] of Object.entries(props))if(re.test(k.trim()))return p;return null};
async function ifcObjekt(buf,datei){const txt=new TextDecoder('latin1').decode(new Uint8Array(buf));const T=ifcText(txt);let G=null,geoErr='';
 try{if(C.sanitas&&C.sanitas.ifcLesen)G=await C.sanitas.ifcLesen(buf,datei)}catch(e){geoErr=e&&e.message||String(e)}
 const P=T.props,num=re=>{const p=pv(P,re);return p&&p.n>0?p.n:null};
 const w=num(/^(breite|width|overallwidth|nominalwidth|b)$/i)||T.ow||(G&&G.w)||1,h=num(/^(höhe|hoehe|height|overallheight|nominalheight|h)$/i)||T.oh||(G&&G.h)||1,d=num(/^(tiefe|depth|thickness|nominaldepth|bautiefe|t)$/i)||(G&&G.d)||.1;
 const hsP=pv(P,/^(manufacturer|hersteller|brand|marke)$/i),prodP=pv(P,/^(modellabel|modelreference|productname|produktname|produkt|artikel|model)$/i);
 let hs=hsP?hsP.v:'',prod=prodP?prodP.v:(T.typ||T.name||stamm(datei));const sp=!hs&&hsTeilen(T.name);if(sp){hs=sp.hs;if(!prodP)prod=sp.prod||prod}
 const kat=katVon(T.cls,[T.name,T.desc,T.otyp,T.typ,prod,datei].join(' '));
 const A={fmt:'IFC',datei,kat,hs,prod,name:T.name,w,h,d,kw:kwAus(P),quelle:T.quelle,props:Object.fromEntries(Object.entries(P).slice(0,40).map(([k,p])=>[k,p.v])),cls:T.cls};
 if(G){A.geo={v:G.v,i:G.i,i32:G.i32,w:G.w,d:G.d,h:G.h};A.ol=G.ol;A.fv=frontView(G)}else A.geoErr=geoErr||'kein 3D-Körper';
 if(kat==='Fenster'&&A.sill==null)A.sill=h>=2?0:.9;return A}
// Ansicht von vorne (x, z) aus dem Körper, für das Vorschaubild: Pfad im Kasten 0..100
const unb64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
function frontView(G){try{const v=unb64(G.v,Int16Array),ix=unb64(G.i,G.i32?Uint32Array:Uint16Array),W=G.w*1000||1,Hh=G.h*1000||1,k=100/Math.max(W,Hh);let d='',n=0;
 for(let t=0;t+2<ix.length&&n<900;t+=3){const P=[0,1,2].map(q=>{const j=ix[t+q]*3;return[(v[j]*k).toFixed(1),((Hh-v[j+2])*k).toFixed(1)]});
  const ar=(P[1][0]-P[0][0])*(P[2][1]-P[0][1])-(P[1][1]-P[0][1])*(P[2][0]-P[0][0]);if(Math.abs(ar)<.05)continue;d+=`M${P[0]}L${P[1]}L${P[2]}Z`;n++}
 return{d,w:+(W*k).toFixed(1),h:+(Hh*k).toFixed(1)}}catch(e){return null}}

/* ================= DXF / DWG ================= */
function dxfObjekt(text,datei,fmt){if(!C.import2||!C.import2.dxfGeo)throw new Error('DXF-Leser fehlt.');const g=C.import2.dxfGeo(text);
 const b=[1e18,1e18,1e18,-1e18,-1e18,-1e18];for(const s of g.seg)for(const p of s)for(let k=0;k<3;k++){if(p[k]<b[k])b[k]=p[k];if(p[k]>b[k+3])b[k+3]=p[k]}
 const ex=[b[3]-b[0],b[4]-b[1],b[5]-b[2]],mx=Math.max(...ex),f=UNIT[g.units]||(mx>=50?.001:mx>=5?.01:1);
 // Grundriss: von oben (x, y); y=0 an der Hinterkante (oben in der Zeichnung) = Wandseite
 let S=g.seg.map(s=>[(s[0][0]-b[0])*f,(b[4]-s[0][1])*f,(s[1][0]-b[0])*f,(b[4]-s[1][1])*f]).filter(q=>Math.hypot(q[2]-q[0],q[3]-q[1])>1e-5);
 if(S.length>3000)S=S.sort((a,c)=>Math.hypot(c[2]-c[0],c[3]-c[1])-Math.hypot(a[2]-a[0],a[3]-a[1])).slice(0,3000);
 const sym=[];for(const q of S)for(const x of q)sym.push(r3(x));
 // Einfügepunkt: genau ein INSERT im Abschnitt ENTITIES → dessen Punkt (= Basispunkt des Blocks)
 let ip=null;{const L=(text.split(/\r?\n\s*ENTITIES\s*\r?\n/)[1]||'').split(/\r?\n/),I=[];let cur=null;
  for(let i=0;i+1<L.length;i+=2){const c=L[i].trim(),v=L[i+1].trim();if(c==='0'){if(v==='ENDSEC')break;cur=v==='INSERT'?{}:null;if(cur)I.push(cur)}else if(cur&&(c==='10'||c==='20'))cur[c]=+v}
  if(I.length===1&&I[0]['10']!=null&&I[0]['20']!=null)ip=[r3((I[0]['10']-b[0])*f),r3((b[4]-I[0]['20'])*f)]}
 const txt=g.txt.find(t=>hsTeilen(t))||g.txt.find(t=>t.length>4)||'',sp=hsTeilen(txt);
 const prod=sp?(sp.prod||stamm(datei)):(txt||stamm(datei)),kat=katVon('',txt+' '+datei),w=ex[0]*f,d=ex[1]*f,d3=ex[2]>mx*.02;
 return{fmt,datei,kat,hs:sp?sp.hs:'',prod,name:txt||stamm(datei),w,d,h:d3?ex[2]*f:HDEF[kat]??1,kw:[],quelle:'',sym,ip,einheit:UNIT[g.units]?'aus der Datei':'geschätzt',d3}}

/* ================= Datei lesen ================= */
const NICHT=/^(rfa|rvt|rte|rft)$/;
const SKP='SketchUp-Dateien (.skp) kann der Browser nicht lesen. In SketchUp als DAE, OBJ oder 3DS exportieren (Datei › Exportieren › 3D-Modell) oder beim Hersteller als IFC herunterladen.';
async function lesen(file){const n=file.name,ext=n.toLowerCase().split('.').pop();
 if(ext==='ifc')return ifcObjekt(await file.arrayBuffer(),n);
 if(ext==='dxf')return dxfObjekt(await file.text(),n,'DXF');
 if(ext==='dwg'){if(!C.import2)throw new Error('DWG-Leser fehlt. Bitte als DXF speichern.');return dxfObjekt(await C.import2.dwgZuDxf(await file.arrayBuffer()),n,'DWG')}
 if(ext==='zip')return zipObjekt(new Uint8Array(await file.arrayBuffer()),n);
 if(C.formate3d&&C.formate3d.kann(ext))return C.formate3d.lesen(n,new Uint8Array(await file.arrayBuffer()));// mod:biblio (formate3d)
 if(NICHT.test(ext))throw new Error('Revit-Familien (.'+ext+') kann der Browser nicht lesen. Bitte beim Hersteller als IFC oder DWG herunterladen.');
 if(ext==='skp')throw new Error(SKP);
 if(/^(gsm|max|pln)$/.test(ext))throw new Error('Format «.'+ext+'» kann der Browser nicht lesen. Bitte als IFC, DWG, GLB, OBJ oder 3DS herunterladen.');
 if(ext==='pdf')throw new Error('Ein PDF-Datenblatt zuerst an ein Objekt hängen: CAD-Datei laden, dann im Dialog «PDF-Datenblatt …».');
 throw new Error('Format «.'+ext+'» unbekannt. Möglich: IFC, DWG, DXF, STEP, GLB/glTF, FBX, OBJ, 3DS, DAE, STL, PLY, 3MF, WRL, ZIP (BIMobject, CADENAS).')}
// ZIP: beste Datei (IFC > STEP > GLB/glTF > FBX > OBJ > 3DS > DAE > DWG > DXF > übrige 3D)
const ZORD=['ifc','stp','step','glb','gltf','fbx','obj','3ds','dae','dwg','dxf','3mf','stl','ply','wrl','igs','iges'].filter(e=>/^(ifc|dwg|dxf)$/.test(e)||!C.formate3d||C.formate3d.kann(e));
async function zipObjekt(u8,datei){const F=await import(FFLATE),z=F.unzipSync(u8),L=Object.entries(z).filter(([k,v])=>v&&v.length&&!/\/$/.test(k)&&!/__MACOSX/.test(k));
 const ex=k=>k.toLowerCase().split('.').pop(),best=ZORD.map(e=>L.find(([k])=>ex(k)===e)).find(Boolean);
 const alle=[...new Set(L.map(([k])=>ex(k).toUpperCase()))].join(', ');
 if(!best){if(L.some(([k])=>NICHT.test(ex(k))))throw new Error('Im ZIP «'+datei+'» steht nur eine Revit-Familie (RFA). Bitte beim Hersteller als IFC oder DWG herunterladen.');if(L.some(([k])=>ex(k)==='skp'))throw new Error('Im ZIP «'+datei+'» steht nur eine SketchUp-Datei. '+SKP);throw new Error('Im ZIP «'+datei+'» ist keine lesbare CAD-Datei ('+alle+').')}
 const [k,u]=best,buf=u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength),nm=k.split('/').pop(),e=ex(k);
 // mod:biblio (formate3d): 3D-Formate mit den übrigen Dateien des ZIP (MTL, .bin, Texturen)
 const A=e==='ifc'?await ifcObjekt(buf,nm):e==='dxf'?dxfObjekt(new TextDecoder().decode(u),nm,'DXF'):e==='dwg'?dxfObjekt(await C.import2.dwgZuDxf(buf),nm,'DWG'):await C.formate3d.lesen(nm,u,new Map(L.map(([kk,v])=>[kk.split('/').pop().toLowerCase(),v])));
 A.zip='aus ZIP «'+datei+'»: '+e.toUpperCase()+' gewählt (enthält '+alle+')';A.quelle=A.quelle||quelleVon(datei+' '+L.map(q=>q[0]).join(' '));
 const pdf=L.find(([kk])=>ex(kk)==='pdf');if(pdf)try{await pdfAnhaengen(A,pdf[1],pdf[0].split('/').pop())}catch(_){}
 return A}
// PDF-Datenblatt: Text lesen, Kennwerte suchen; das PDF selbst wird gespeichert (bis 3 MB)
let PDFL=null;
async function pdfLib(){if(PDFL)return PDFL;return PDFL=(async()=>{const m=await import(PDFJS+'pdf.min.mjs');if(!m.GlobalWorkerOptions.workerPort&&!m.GlobalWorkerOptions.workerSrc&&!globalThis.pdfjsWorker)globalThis.pdfjsWorker=await import(PDFJS+'pdf.worker.min.mjs');return m})().catch(e=>{PDFL=null;throw e})}
function kwAusText(t){const o=[],f=(re,k,u='')=>{const m=t.match(re);if(m&&!o.some(q=>q[0]===k))o.push([k,m[1].replace(',','.')+(u?' '+u:'')])};
 f(/\bU\s?w\s*(?:=|:|≤|<=)?\s*([0-9][.,][0-9]{1,2})/i,'Uw','W/m²K');f(/\bU\s?g\s*(?:=|:|≤)?\s*([0-9][.,][0-9]{1,2})/i,'Ug','W/m²K');f(/\bg[- ]?(?:Wert)?\s*(?:=|:)\s*([0-9][.,][0-9]{1,2})/i,'g');
 f(/\bR\s?w\s*(?:\([^)]*\))?\s*(?:=|:)?\s*([0-9]{2})\s*dB/i,'Rw','dB');f(/\bEI\s?(\d{2,3})/,'EI');f(/\bRC\s?([1-6])\b/,'RC');return o}
async function pdfAnhaengen(A,u8,name){let text='';try{const lib=await pdfLib(),doc=await lib.getDocument({data:new Uint8Array(u8.slice(0)),isEvalSupported:false}).promise;
  for(let n=1;n<=Math.min(doc.numPages,6);n++){const tc=await(await doc.getPage(n)).getTextContent();text+=tc.items.map(i=>i.str).join(' ')+'\n'}}catch(e){}
 const neu=kwAusText(text);for(const q of neu)if(!A.kw.some(x=>x[0]===q[0]))A.kw.push(q);
 A.pdf={name,n:neu.length};if(u8.length<3e6){let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));A.pdf.data='data:application/pdf;base64,'+btoa(s)}return neu}

/* ================= Vorschaubild ================= */
const FVOK=/^(?:<path d="[MLZ0-9., -]+" fill="rgb\(\d+,\d+,\d+\)" stroke="rgb\(\d+,\d+,\d+\)" stroke-width="[0-9.]+"\/>)*$/;// nur eigene Vorschau (aus .bzlib)
function thumb(o,W=96,Hh=72){const box=(w,h)=>{const k=Math.min((W-8)/Math.max(w,1e-6),(Hh-8)/Math.max(h,1e-6));return{k,x:(W-w*k)/2,y:(Hh-h*k)/2}};
 if(o.fv&&o.fv.s&&FVOK.test(o.fv.s)){const b=box(o.fv.w,o.fv.h);return`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}"><g transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${b.k.toFixed(3)})">${o.fv.s}</g></svg>`}// mod:biblio (formate3d): schattierte Ansicht
 if(o.fv&&o.fv.d&&!o.sym){const b=box(o.fv.w,o.fv.h);return`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}"><path transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${b.k.toFixed(3)})" d="${o.fv.d}" fill="#b9c6d4" stroke="#b9c6d4" stroke-width="${(.6/b.k).toFixed(2)}" stroke-linejoin="round"/></svg>`}
 const w=o.w||1,d=o.d||.5,b=box(w,d),P=(x,y)=>(b.x+x*b.k).toFixed(1)+' '+(b.y+y*b.k).toFixed(1);let s='';
 if(o.sym&&o.sym.length){let p='';for(let i=0;i+3<o.sym.length;i+=4)p+=`M${P(o.sym[i],o.sym[i+1])}L${P(o.sym[i+2],o.sym[i+3])}`;s=`<path d="${p}" fill="none" stroke="#222" stroke-width="1"/>`}
 else if(o.ol&&o.ol.length)s=o.ol.map(L=>`<path d="${L.map((q,i)=>(i?'L':'M')+P(q[0],q[1])).join('')}Z" fill="#eef2f6" stroke="#222" stroke-width="1"/>`).join('');
 else s=`<rect x="${P(0,0).split(' ')[0]}" y="${P(0,0).split(' ')[1]}" width="${(w*b.k).toFixed(1)}" height="${(d*b.k).toFixed(1)}" fill="#eef2f6" stroke="#222"/>`;
 return`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}">${s}</svg>`}
const masse=o=>OEFF[o.kat]?cm(o.w)+'/'+cm(o.h)+' cm':cm(o.w)+'×'+cm(o.d)+(o.h?'×'+cm(o.h):'')+' cm';

/* ================= Oberfläche: Bibliothek ================= */
let box=null,FILT='',KAT='',DLG=null;
function css(){if(document.getElementById('bibcss'))return;const st=document.createElement('style');st.id='bibcss';st.textContent=`
#bibp,#bibd{position:fixed;inset:0;background:#0005;display:none;align-items:center;justify-content:center;z-index:62}#bibp.on,#bibd.on{display:flex}
#bibp>div,#bibd>div{background:#fff;border-radius:14px;box-shadow:0 10px 40px #0003;padding:14px 18px;width:94vw;max-height:88vh;overflow:auto;font-size:13px}#bibp>div{max-width:900px}#bibd>div{max-width:560px}
#bibp h3,#bibd h3{margin:0;font-size:17px}#bibp .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}#bibp .hd h3{flex:1}
#bibp .tb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px}#bibp .tb input[type=search]{flex:1;min-width:160px;padding:5px 8px}
#bibp .kt{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px}#bibp .kt button{border:1px solid #d8dde3;background:#fff;border-radius:12px;padding:2px 9px;font-size:12px;cursor:pointer}#bibp .kt button.on{background:#1f4e79;color:#fff;border-color:#1f4e79}
#bibp .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}#bibp .it{display:flex;gap:8px;border:1px solid #e3e6ea;border-radius:9px;padding:6px;align-items:flex-start}#bibp .it:hover{border-color:#0a84ff}
#bibp .it .th{flex:none;border:1px solid #eef0f3;border-radius:6px;background:#fafbfc;cursor:pointer;padding:0}#bibp .it .tx{flex:1;min-width:0;line-height:1.3}#bibp .it b{display:block}#bibp .it small{display:block;color:#666;font-size:11px;overflow:hidden;text-overflow:ellipsis}
#bibp .it .bt{display:flex;gap:4px;margin-top:4px}#bibp .drop{border:2px dashed #c9d3de;border-radius:10px;padding:14px;text-align:center;color:#666;margin:6px 0}#bibp .drop.on,#bibp>div.on{background:#f3f8ff;border-color:#0a84ff}
#bibp .note{color:#777;font-size:11px;margin-top:8px}#bibd .r{display:flex;align-items:center;gap:8px;margin:5px 0}#bibd .r>span{width:120px;color:#555;flex:none}#bibd input[type=number]{width:76px}#bibd input[type=text],#bibd select,#bibd textarea{flex:1}
#bibd .vw{border:1px solid #e3e6ea;border-radius:8px;background:#fafafa;display:flex;justify-content:center;padding:6px;margin:6px 0}#bibd .sub{color:#555;font-size:12px}#bibd .warn{color:#b3261e}#bibd .btns{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
#bibp .go,#bibd .go{background:#1f4e79;color:#fff;border-color:#1f4e79}`;document.head.appendChild(st)}
function panel(){css();if(!box){box=document.createElement('div');box.id='bibp';document.body.appendChild(box);box.addEventListener('click',klick);box.addEventListener('input',e=>{if(e.target.dataset.bibq!=null){FILT=e.target.value;liste()}});
  box.addEventListener('dragover',e=>{e.preventDefault();box.firstChild&&box.firstChild.classList.add('on')});box.addEventListener('dragleave',e=>{if(e.target===box)box.firstChild&&box.firstChild.classList.remove('on')});
  box.addEventListener('drop',e=>{e.preventDefault();box.firstChild&&box.firstChild.classList.remove('on');const fs=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(fs.length)dateien(fs)})}
 box.innerHTML=`<div><div class="hd"><h3>Büro-Bibliothek</h3><span class="sub" data-bibn></span><button class="ib" data-bib="zu" title="Schliessen">×</button></div>
 <div class="tb"><input type="search" data-bibq placeholder="Suchen: Hersteller, Produkt, Kennwert …" value="${esc(FILT)}"><button class="ib go" data-bib="laden">Datei laden …</button><button class="ib" data-bib="export">Exportieren</button><button class="ib" data-bib="import">Bibliothek laden …</button></div>
 <div class="kt">${['',...KATS].map(k=>`<button data-bibk="${esc(k)}" class="${k===KAT?'on':''}">${k||'Alle'}</button>`).join('')}</div><div data-bibl></div>
 <p class="note">Herstellerdaten (BIMobject, CADENAS, Herstellerseiten) gelten für eigene Projekte des Büros; die Bibliothek nicht an Dritte weitergeben. Gespeichert in diesem Browser; «Exportieren» gibt eine .bzlib-Datei für die Kolleginnen und Kollegen im Büro.</p></div>`;
 box.classList.add('on');liste()}
const zuP=()=>{if(box)box.classList.remove('on')};
function treffer(){const q=FILT.trim().toLowerCase().split(/\s+/).filter(Boolean);return LIB.filter(o=>(!KAT||o.kat===KAT)&&q.every(w=>[o.kat,o.hs,o.prod,o.name,o.datei,o.quelle,kwText(o.kw)].join(' ').toLowerCase().includes(w)))}
function liste(){if(!box)return;const L=treffer(),el=box.querySelector('[data-bibl]');box.querySelector('[data-bibn]').textContent=LIB.length+(LIB.length===1?' Objekt':' Objekte');
 if(!LIB.length){el.innerHTML='<div class="drop">Noch keine Objekte. Herstellerdatei hierher ziehen (IFC, DWG, DXF, STEP, GLB, FBX, OBJ, 3DS, DAE, STL oder ZIP von BIMobject/CADENAS) oder «Datei laden …».</div>';return}
 el.innerHTML=(L.length?'':'<p class="sub">Nichts gefunden.</p>')+`<div class="gr">`+L.map(o=>`<div class="it" data-bibo="${o.id}"><button class="th" data-bibset="${o.id}" title="In den Plan setzen">${thumb(o)}</button><div class="tx"><b>${esc(o.prod||o.name)}</b>
  <small>${esc(o.hs||'Hersteller ?')} · ${esc(o.kat)}</small><small>${esc(masse(o))}${o.kw&&o.kw.length?' · '+esc(kwText(o.kw)):''}</small><small title="${esc(o.datei)}">${esc([o.quelle,o.fmt,o.datei].filter(Boolean).join(' · '))}${o.pdf?' · PDF':''}</small>
  <div class="bt"><button class="ib go" data-bibset="${o.id}">Einsetzen</button>${o.pdf&&o.pdf.data?`<button class="ib" data-bibpdf="${o.id}">Datenblatt</button>`:''}<button class="ib" data-bibdel="${o.id}" title="Aus der Bibliothek löschen">Löschen</button></div></div></div>`).join('')+'</div><div class="drop">Weitere Dateien hierher ziehen.</div>'}
function wahl(accept,cb,multi){const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=!!multi;i.style.display='none';document.body.appendChild(i);i.addEventListener('change',()=>{const f=[...(i.files||[])];i.remove();if(f.length)cb(f)});i.click()}
const ACC='.ifc,.dxf,.dwg,.zip,.rfa,.rvt,.pdf,.skp,.stp,.step,.igs,.iges,.glb,.gltf,.fbx,.obj,.3ds,.dae,.stl,.ply,.3mf,.wrl';
async function klick(e){const t=e.target.closest('[data-bib],[data-bibk],[data-bibset],[data-bibdel],[data-bibpdf]');if(!t){if(e.target===box)zuP();return}
 if(t.dataset.bibk!=null){KAT=t.dataset.bibk;panel();return}
 if(t.dataset.bibset){const o=libOf(t.dataset.bibset);if(o){zuP();starten(o)}return}
 if(t.dataset.bibpdf){const o=libOf(t.dataset.bibpdf);if(o&&o.pdf&&o.pdf.data){const w=window.open();if(w)w.document.write(`<iframe src="${o.pdf.data}" style="border:0;width:100%;height:100%"></iframe>`)}return}
 if(t.dataset.bibdel){const o=libOf(t.dataset.bibdel);if(o&&await C.frage({titel:'«'+(o.prod||o.name)+'» aus der Büro-Bibliothek löschen?',text:'Gesetzte Objekte bleiben im Plan.',ok:'Löschen',gefahr:true})){/* mod:fehler confirm() im Artifact gesperrt */await libDel(o.id);liste();C.say('«'+esc(o.prod||o.name)+'» aus der Bibliothek gelöscht.')}return}
 const a=t.dataset.bib;if(a==='zu')return zuP();if(a==='laden')return wahl(ACC,dateien,true);if(a==='export')return exportieren();if(a==='import')return wahl('.bzlib,.json',f=>importieren(f[0]))}
async function dateien(fs){const L=[...fs];const pdf=L.filter(f=>/\.pdf$/i.test(f.name)),cad=L.filter(f=>!/\.pdf$/i.test(f.name));
 if(!cad.length&&pdf.length&&DLG){return pdfDazu(pdf[0])}
 if(/\.bzlib$/i.test((cad[0]||{}).name||''))return importieren(cad[0]);
 const f=cad[0]||pdf[0];dialog(`<h3>Objekt importieren</h3><p>Lese «${esc(f.name)}» …</p>`);C.say('Lese «'+esc(f.name)+'» …');
 try{const A=await lesen(f);if(pdf.length)await pdfAnhaengen(A,new Uint8Array(await pdf[0].arrayBuffer()),pdf[0].name);DLG=A;form()}
 catch(e){DLG=null;const m=e&&e.message||String(e);dialog(`<h3>Objekt importieren</h3><p class="warn" data-bibwarn>${esc(m)}</p><div class="btns"><button class="ib" data-bibd="zu">Schliessen</button></div>`);C.say(esc(m))}}
async function pdfDazu(f){const A=DLG;if(!A)return;const neu=await pdfAnhaengen(A,new Uint8Array(await f.arrayBuffer()),f.name);form();C.say('Datenblatt «'+esc(f.name)+'» angehängt'+(neu.length?': '+kwText(neu):', keine Kennwerte gefunden')+'.')}

/* ---------- Import-Dialog ---------- */
let dbox=null;
function dialog(h){css();if(!dbox){dbox=document.createElement('div');dbox.id='bibd';document.body.appendChild(dbox);dbox.addEventListener('click',dklick);dbox.addEventListener('input',deing);dbox.addEventListener('change',deing);
  dbox.addEventListener('dragover',e=>e.preventDefault());dbox.addEventListener('drop',e=>{e.preventDefault();const f=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(f[0]&&/\.pdf$/i.test(f[0].name)&&DLG)pdfDazu(f[0])})}
 dbox.innerHTML=`<div>${h}</div>`;dbox.classList.add('on')}
const zuD=()=>{if(dbox)dbox.classList.remove('on')};
function darst(A){const op=!!OEFF[A.kat];if(op)return'Öffnung in der Wand'+(A.geo?', 3D aus der Datei':'')+'; Grundriss in Standarddarstellung.';
 return(A.sym?'Grundrisssymbol aus '+A.fmt:A.ol&&A.ol.length?'Grundriss: Umriss des 3D-Körpers':'Grundriss: Rechteck')+(A.geo?', 3D-Körper aus der Datei.':', 3D als Quader.')}
function form(){const A=DLG,op=!!OEFF[A.kat];
 dialog(`<h3>Objekt in die Bibliothek</h3><p class="sub">${esc(A.datei)} · ${esc(A.fmt)}${A.zip?' · '+esc(A.zip):''}${A.einheit?' · Masse '+esc(A.einheit):''}${A.geoErr?' · <span class="warn">'+esc(A.geoErr)+'</span>':''}</p>
 <div class="vw">${thumb(A,220,130)}</div>${A.raw3&&C.formate3d?C.formate3d.dlg(A):''}
 <div class="r"><span>Kategorie</span><select data-bibf="kat">${KATS.map(k=>`<option${k===A.kat?' selected':''}>${k}</option>`).join('')}</select></div>
 <div class="r"><span>Hersteller</span><input type="text" data-bibf="hs" value="${esc(A.hs)}" placeholder="z. B. Muster AG"></div>
 <div class="r"><span>Produkt</span><input type="text" data-bibf="prod" value="${esc(A.prod)}"></div>
 <div class="r"><span>Breite / ${op?'Höhe':'Tiefe'} cm</span><input type="number" data-bibf="w" value="${cm(A.w)}"> / <input type="number" data-bibf="${op?'h':'d'}" value="${cm(op?A.h:A.d)}"></div>
 <div class="r"><span>${op?'Bautiefe':'Höhe'} cm</span><input type="number" data-bibf="${op?'d':'h'}" value="${cm(op?A.d:A.h)}"></div>
 ${A.kat==='Fenster'?`<div class="r"><span>Brüstung cm</span><input type="number" data-bibf="sill" value="${cm(A.sill??.9)}"></div>`:''}
 <div class="r"><span>Kennwerte</span><textarea rows="3" data-bibf="kw" placeholder="Uw = 0.9 W/m²K&#10;Rw = 38 dB">${esc((A.kw||[]).map(q=>q[0]+' = '+q[1]).join('\n'))}</textarea></div>
 <div class="r"><span>Quelle</span><input type="text" data-bibf="quelle" value="${esc(A.quelle)}" placeholder="BIMobject, CADENAS, Herstellerseite"></div>
 <p class="sub" data-bibdar>${esc(darst(A))}${A.pdf?' Datenblatt: '+esc(A.pdf.name)+'.':''}</p>
 <div class="btns"><button class="ib go" data-bibd="ok">In Bibliothek speichern</button><button class="ib" data-bibd="okset">Speichern und einsetzen</button><button class="ib" data-bibd="pdf">PDF-Datenblatt …</button><button class="ib" data-bibd="zu">Abbrechen</button></div>`)}
function deing(e){const t=e.target,k=t.dataset&&t.dataset.bibf;if(!k||!DLG)return;const A=DLG;
 if(k==='kat'){if(e.type!=='change')return;A.kat=t.value;if(A.kat==='Fenster'&&A.sill==null)A.sill=A.h>=2?0:.9;form();return}
 if(k==='kw'){A.kw=kwParse(t.value);return}if(k==='hs'||k==='prod'||k==='quelle'){A[k]=t.value;return}
 const v=parseFloat(String(t.value).replace(',','.'));if(v>0||(k==='sill'&&v>=0))A[k]=v/100}
async function dklick(e){const b=e.target.closest('[data-bibd]');if(!b){if(e.target===dbox)zuD();return}const a=b.dataset.bibd;
 if(a==='zu'){DLG=null;return zuD()}if(a==='pdf')return wahl('.pdf',f=>pdfDazu(f[0]));
 if(a==='ok'||a==='okset'){const o=await speichern(DLG);DLG=null;zuD();if(box&&box.classList.contains('on'))liste();if(a==='okset'){zuP();starten(o)}else panel()}}
async function speichern(A){const o={id:'BL'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kat:A.kat,hs:(A.hs||'').trim(),prod:(A.prod||A.name||'').trim(),name:A.name||'',w:r3(A.w),h:r3(A.h||0),d:r3(A.d||0),
  kw:A.kw||[],quelle:(A.quelle||'').trim(),datei:A.datei,fmt:A.fmt,datum:new Date().toISOString().slice(0,10)};
 for(const k of ['sill','sym','ip','ol','geo','fv','pdf','props','cls'])if(A[k]!=null)o[k]=A[k];
 const ok=await libPut(o);C.say('«'+esc(o.prod)+'» ('+o.kat+(o.hs?', '+esc(o.hs):'')+') in der Büro-Bibliothek gespeichert.'+(ok?'':' Achtung: Speicher des Browsers voll.'));return o}

/* ---------- Export / Import der Bibliothek ---------- */
async function exportieren(){await READY;const j=JSON.stringify({format:'bzlib',version:1,datum:new Date().toISOString(),hinweis:'Büro-Bibliothek BAUZENTRO CAD – Herstellerdaten nur für eigene Projekte.',objekte:LIB});
 if(await C.dl('Buero-Bibliothek.bzlib',new Blob([j],{type:'application/json'}),'application/json'))C.say('Bibliothek exportiert ('+LIB.length+' Objekte, Datei Buero-Bibliothek.bzlib).')}
async function importieren(f){try{const j=JSON.parse(await f.text());const L=Array.isArray(j)?j:j.objekte;if(!Array.isArray(L))throw new Error('keine Objekte');let n=0;
  for(const o of L){if(!o||!o.id||!o.kat)continue;await libPut(o);n++}panel();C.say(n+' Objekte aus «'+esc(f.name)+'» in die Bibliothek übernommen.')}
 catch(e){C.say('«'+esc(f.name)+'» ist keine Bibliotheksdatei (.bzlib).')}}

/* ================= Einsetzen ================= */
C.KINDS.push('bib');C.XK.push({k:'bib',pre:'BB',name:'Bibliotheksobjekte'});
H.start.push(()=>{const M=C.M;if(!M||!M.store)return;if(!M.store.bib)M.store.bib=[];if(!M.bib)M.bib=M.store.bib});
const bibs=()=>C.M.bib||[];
let PLACE=null,PV=null;
function starten(o){if(!o)return;if(C.viewMode!=='plan'){const lv=C.M.levels.find(l=>l.id===C.M.cur);const b=lv&&document.querySelector(`[data-pb="l:${lv.name}"]`);if(b)b.click()}
 if(C.tool!=='sel')C.setTool('sel');PLACE={o,rot:0,mir:false};PV=null;
 C.say('«'+esc(o.prod||o.name)+'»: '+(OEFF[o.kat]?'über eine Wand fahren und klicken.':o.kat==='Detail'?'in den Plan klicken (2D-Detail).':'in den Plan klicken, nahe einer Wand richtet es sich aus. Leertaste dreht.')+' Shift-Klick setzt mehrere, Esc bricht ab.');C.renderPlan()}
const kurz=o=>[o.hs,o.prod].filter(Boolean).join(' ');
function bibInfo(o){return{lib:o.id,kat:o.kat,hs:o.hs,prod:o.prod,kw:o.kw||[],quelle:o.quelle||'',datei:o.datei||''}}
// Lage eines Objekts: an der Wand (Hinterkante an der Wandfläche, Cursorseite) oder frei
function pose(o,p){const d=o.d||.3,h=C.wallAt(p,Math.max(.4,d+.2));if(h&&o.kat!=='Detail'){const I=C.infC.get(h.w.id);if(I){const n=I.ly.length,off=dot(sub(p,I.a),I.n),d0=I.d[0],dn=I.d[n];
  const face=Math.abs(off-d0)<Math.abs(off-dn)?d0:dn,mid=(d0+dn)/2,dir=Math.sign(face-mid)||1,al=Math.max(0,Math.min(I.L,h.al)),ey=mul(I.n,dir);
  return{c:C.pt(I,al,face+dir*d/2),rot:Math.atan2(ey[0],-ey[1])*180/Math.PI,wand:h.w.id}}}
 let c=p;try{c=C.snapPoint(p,{faces:true}).p}catch(_){}if(o.ip&&o.w){const r=(PLACE?PLACE.rot:0)*Math.PI/180,ex=[Math.cos(r),Math.sin(r)],ey=[Math.sin(r),-Math.cos(r)],dx=o.ip[0]-o.w/2,dy=o.ip[1]-(o.d||0)/2;c=sub(c,add(mul(ex,dx),mul(ey,dy)))}
 return{c,rot:PLACE?PLACE.rot:0}}
const xf=e=>{const r=(+e.rot||0)*Math.PI/180,s=e.mir?-1:1,ex=[Math.cos(r)*s,Math.sin(r)*s],ey=[Math.sin(r),-Math.cos(r)],w=e.w||1,d=e.d||.3;return q=>add(e.p,add(mul(ex,q[0]-w/2),mul(ey,q[1]-d/2)))};
function neuObj(o,ps){const lv=C.lvOf(C.M.cur);const e={id:C.nid('BB'),lv:C.M.cur,p:[r3(ps.c[0]),r3(ps.c[1])],rot:+(((ps.rot%360)+360)%360).toFixed(2),mir:!!(PLACE&&PLACE.mir),
  w:o.w||1,d:o.d||.3,h:o.h||HDEF[o.kat]||1,uk:o.kat==='Storen'?Math.max(0,((lv&&lv.h)||2.8)-.45):0,bib:bibInfo(o)};if(o.sym)e.sym=o.sym;else if(o.ol)e.ol=o.ol;
 if(!C.M.bib){C.M.store.bib=C.M.store.bib||[];C.M.bib=C.M.store.bib}C.M.bib.push(e);return e}
function oeffnungSetzen(o,pr){const kind=OEFF[o.kat],x={w:r3(o.w),h:r3(o.h),sill:kind==='fenster'?(o.sill??.9):0,tpl:'frei',typName:o.prod,bib:bibInfo(o)};
 const uw=kwZahl(o.kw,'Uw');if(uw!=null)x.uw=uw;if(kind==='fenster')x.mat=x.mat||'Holz-Metall';
 const r=C.placeOpening(pr.w,kind,'frei',pr.t,x);if(r.o&&kind==='tuer')r.o.hinge='l';return r}
H.move.unshift((e,p)=>{if(!PLACE||C.viewMode!=='plan')return false;PV=p;const o=PLACE.o;
 if(OEFF[o.kat]){const h=C.wallAt(p,.4);if(!h){C.preview=null}else{const tt=Math.round(h.al/C.gs())*C.gs(),f=C.fitOpening(h.w,tt,o.w);C.preview={type:'open',w:h.w,t:f.t??tt,wd:o.w,bad:f.err}}}
 C.renderPlan();return true});
H.down.unshift((e,p)=>{if(!PLACE||C.viewMode!=='plan'||e.button!==0)return false;const o=PLACE.o;let el;
 if(OEFF[o.kat]){if(!C.preview){const h=C.wallAt(p,.4);if(h){const tt=Math.round(h.al/C.gs())*C.gs(),f=C.fitOpening(h.w,tt,o.w);C.preview={type:'open',w:h.w,t:f.t??tt,wd:o.w,bad:f.err}}}
  const pr=C.preview;if(!pr||pr.type!=='open'){C.say('Über eine Wand fahren und klicken.');return true}if(pr.bad){C.say(pr.bad);return true}
  const r=oeffnungSetzen(o,pr);if(r.err){C.say(r.err);return true}C.preview=null;el=r.o}
 else el=neuObj(o,pose(o,p));
 C.commit();if(!e.shiftKey){PLACE=null;PV=null}C.select(el.id);
 C.say('«'+esc(o.prod||o.name)+'» '+masse(o)+' gesetzt.'+(e.shiftKey?' Weiter klicken setzt das nächste, Esc beendet.':' Mit Shift-Klick setzt du mehrere.'));return true});
H.up.unshift(()=>!!PLACE&&C.viewMode==='plan');
H.keys.unshift((e,k)=>{if(!PLACE)return false;if(k==='escape'){PLACE=null;PV=null;C.preview=null;C.renderPlan();C.say('Setzen abgebrochen.');return true}
 if(k===' '||k==='space'){e.preventDefault();PLACE.rot=(PLACE.rot+90)%360;C.renderPlan();return true}return false});
H.planDraw.push(()=>{if(!PLACE||!PV||OEFF[PLACE.o.kat]||C.viewMode!=='plan')return'';const o=PLACE.o,ps=pose(o,PV),e={p:ps.c,rot:ps.rot,mir:PLACE.mir,w:o.w,d:o.d||.3,sym:o.sym,ol:o.ol};
 return`<g pointer-events="none" opacity=".75">${geomSvg(e,'#0a84ff',1.2,true)}</g>`});

/* ================= Grundriss ================= */
function geomSvg(e,col,wd,ghost){const X=xf(e),w=e.w||1,d=e.d||.3,box=[[0,0],[w,0],[w,d],[0,d]].map(X);let s='';
 if(ghost)s+=`<polygon points="${C.PL(box)}" fill="rgba(10,132,255,.08)" stroke="#0a84ff" stroke-width="1" stroke-dasharray="5 3"/>`;
 if(e.sym&&e.sym.length){let p='';for(let i=0;i+3<e.sym.length;i+=4){const a=C.W2S(X([e.sym[i],e.sym[i+1]])),b=C.W2S(X([e.sym[i+2],e.sym[i+3]]));p+=`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`}s+=`<path d="${p}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linecap="round"/>`}
 else if(e.ol&&e.ol.length)s+=e.ol.map(L=>`<polygon points="${C.PL(L.map(X))}" fill="none" stroke="${col}" stroke-width="${wd}"/>`).join('');
 else s+=`<polygon points="${C.PL(box)}" fill="none" stroke="${col}" stroke-width="${wd}"/>`;
 return s}
H.planDraw.push(lv=>{const M=C.M;let o='';const T=C.T,fs=T(C.scale<=50?1.8:1.6);
 for(const e of bibs()){if(e.lv!==lv)continue;const isS=C.sel===e.id||(C.hl&&C.hl.has(e.id)),col=isS?'#0a84ff':(C.phCol&&C.phCol(e))||'#111',X=xf(e),w=e.w||1,d=e.d||.3;
  const box=[[0,0],[w,0],[w,d],[0,d]].map(X);
  o+=`<g data-id="${e.id}"><polygon points="${C.PL(box)}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.5:.01}" stroke="none"/>`+geomSvg(e,col,C.lw(.18))+'</g>';
  if(fs>=4.5&&e.bib){const c=C.W2S(X([w/2,d+C.pm(2.5)]));o+=`<text x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}" font-size="${fs.toFixed(2)}" font-family="${C.FONT}" fill="${col}" text-anchor="middle" dominant-baseline="middle" pointer-events="none" data-biblab="${e.id}">${esc(e.bib.prod||'')}</text>`}}
 // Öffnungen aus der Bibliothek: Hersteller und Produkt ausserhalb, ohne die Beschriftung des Kerns zu überdecken
 if(C.scale<=50)for(const x of M.open){if(!x.bib)continue;const w=M.walls.find(v=>v.id===x.wall);if(!w||w.lv!==lv)continue;const I=C.infC.get(w.id);if(!I||fs<4.5)continue;
  const n=I.ly.length,sg=x.swing==='in'?1:-1,q=C.W2S(x.kind==='fenster'?C.pt(I,x.t,I.d[n]-C.pm(2.4)):add(C.pt(I,x.t,0),mul(I.n,-sg*(I.T/2+C.pm(8.6)))));/* Fenster: zwischen Wand und Fensterbeschriftung des Kerns; Tür: unter dem Türmass */let ang=Math.atan2(-I.u[1],I.u[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;
  o+=`<text transform="translate(${q[0].toFixed(1)},${q[1].toFixed(1)}) rotate(${ang.toFixed(1)})" font-size="${T(1.6).toFixed(2)}" font-family="${C.FONT}" fill="${C.sel===x.id?'#0a84ff':'#9a5b13'}" text-anchor="middle" dominant-baseline="middle" pointer-events="none" data-biblab="${x.id}">${esc(kurz(x.bib))}</text>`}
 return o});
// Ziehen
let DRG=null;
H.down.push((e,p)=>{if(C.viewMode!=='plan'||e.button!==0||C.tool!=='sel'||e.shiftKey||PLACE)return false;const id=C.hitId(e);if(!id||!/^BB\d+$/.test(id))return false;const el=C.findAny(id);if(!el)return false;C.select(id);DRG={el,p0:p,o:el.p.slice(),mv:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.push((e,p)=>{if(!DRG)return false;const g=C.gs();let d=sub(p,DRG.p0);d=[Math.round(d[0]/g)*g,Math.round(d[1]/g)*g];DRG.el.p=add(DRG.o,d);DRG.mv=Math.hypot(d[0],d[1])>0;C.renderPlan();return true});
H.up.push(()=>{if(!DRG)return false;const m=DRG.mv;DRG=null;if(m)C.commit();else C.refresh();return true});

/* ================= Eigenschaften ================= */
const kwHtml=kw=>(kw&&kw.length?kw.map(q=>C.row(esc(q[0]),`<output>${esc(q[1])}</output>`)).join(''):'');
H.props.push((el,id)=>{if(!el||!/^BB\d+$/.test(id||''))return null;const B=el.bib||{};
 return`<div data-bibprops="1"><p class="ttl">${esc(B.prod||'Bibliotheksobjekt')}</p><p class="sub">${esc(B.hs||'')}${B.hs?' · ':''}${esc(B.kat||'')} · aus der Büro-Bibliothek</p>`+
  C.row('Hersteller',`<output data-bibv="hs">${esc(B.hs||'–')}</output>`)+C.row('Produkt',`<output>${esc(B.prod||'')}</output>`)+
  C.row('Breite cm',`<input type="number" data-bibk2="w" value="${cm(el.w)}">`)+C.row('Tiefe cm',`<input type="number" data-bibk2="d" value="${cm(el.d)}">`)+C.row('Höhe cm',`<input type="number" data-bibk2="h" value="${cm(el.h)}">`)+
  C.row('UK über Boden cm',`<input type="number" data-bibk2="uk" value="${cm(el.uk||0)}">`)+kwHtml(B.kw)+(B.quelle||B.datei?`<p class="sub">Quelle: ${esc([B.quelle,B.datei].filter(Boolean).join(' · '))}</p>`:'')+
  `<div class="btns" style="margin-top:6px"><button class="ib" data-biba="rot">Drehen 90°</button><button class="ib" data-biba="mir">Spiegeln</button></div></div>`});
H.propsAdd.push((el,id)=>{if(!el||!el.bib||/^BB/.test(id||''))return'';const B=el.bib;
 return`<div data-bibprops="1"><p class="ttl" style="margin-top:10px">Herstellerobjekt (Bibliothek)</p>`+C.row('Hersteller',`<output data-bibv="hs">${esc(B.hs||'–')}</output>`)+C.row('Produkt',`<output data-bibv="prod">${esc(B.prod||'')}</output>`)+kwHtml(B.kw)+
  (B.quelle||B.datei?`<p class="sub">Quelle: ${esc([B.quelle,B.datei].filter(Boolean).join(' · '))}</p>`:'')+'</div>'});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.bibk2;if(!k)return;const el=C.sel&&C.findAny(C.sel);if(!el||!el.bib)return;const v=parseFloat(String(e.target.value).replace(',','.'));if(v>0||(k==='uk'&&v>=0)){el[k]=v/100;C.commit()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-biba]');if(!b)return;const el=C.sel&&C.findAny(C.sel);if(!el||!/^BB/.test(el.id))return;
 if(b.dataset.biba==='rot')el.rot=((+el.rot||0)+90)%360;else el.mir=!el.mir;C.commit()});

// allgemeines Drehen/Spiegeln der Leiste ausblenden: dafür stehen «Drehen 90°» und «Spiegeln» im Eigenschaftenfeld (wie mod:symbole)
H.refresh.push(()=>{const fx=document.getElementById('fxbar');if(!fx)return;const ids=C.hl&&C.hl.size?[...C.hl]:(C.sel?[C.sel]:[]);if(!ids.length||!ids.every(i=>/^BB\d+$/.test(i)))return;
 for(const op of ['dreh','spiegeln']){const b=fx.querySelector(`[data-fx="${op}"]`);if(b&&b.parentElement)b.parentElement.style.display='none'}});

/* ================= 3D ================= */
const GEO=new Map();
function geoOf(lib){const o=libOf(lib);if(!o||!o.geo)return null;if(GEO.has(lib))return GEO.get(lib);const g={v:unb64(o.geo.v,Int16Array),ix:unb64(o.geo.i,o.geo.i32?Uint32Array:Uint16Array),m:o.geo};GEO.set(lib,g);return g}
// Dreiecke in einen Eimer des Kerns: map(x,y,z lokal in m) → [x,y,z] Welt
function triIn(bk,id,g,map){const v=g.v,ix=g.ix;for(let k=0;k+2<ix.length;k+=3){for(let q=0;q<3;q++){const j=ix[k+q]*3,P=map(v[j]/1000,v[j+1]/1000,v[j+2]/1000),V=C.T3(P[0],P[1],P[2]);bk.a.push(V.x,V.y,V.z)}bk.ids.push(id)}}
function oeff3(o,{I,lo,hi,z0,B,isO}){if(!o.bib)return false;const g=geoOf(o.bib.lib);if(!g)return false;const m=g.m,n=I.ly.length,kx=o.w/(m.w||1),kz=o.h/(m.h||1);
 let f0;if(o.kind==='fenster'){if(o.lage==='innen')f0=I.d[I.core]-.07;else if(o.lage==='daemm'){const kk=I.ly[n-1][0]==='putz'?n-1:n;f0=I.d[kk]}else f0=I.d[I.core+1];f0+=.035}else f0=I.d[I.core]-.035;
 const zb=z0+(o.kind==='fenster'?(o.sill||0):0);triIn(B(isO?'sel':o.kind==='fenster'?'frame':'door'),o.id,g,(x,y,z)=>{const q=C.pt(I,lo+x*kx,f0+(y-m.d/2));return[q[0],q[1],zb+z*kz]});return true}
H.open3=H.open3||[];H.open3.push(oeff3);
H.fenster3=H.fenster3||[];H.fenster3.push(oeff3);
H.build3.push((model3,{li,pick})=>{const M=C.M,THREE=C.THREE;if(!M.bib||!M.bib.length)return;const a=[],ids=[];
 for(const e of M.bib){const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const z=M.levels[i].z+(+e.uk||0),X=xf(e),g=e.bib&&geoOf(e.bib.lib);
  if(g){const m=g.m,kx=e.w/(m.w||1),ky=e.d/(m.d||1),kz=e.h/(m.h||1);triIn({a,ids},e.id,g,(x,y,zz)=>{const q=X([x*kx,y*ky]);return[q[0],q[1],z+zz*kz]})}
  else if(e.h>0){const w=e.w||1,d=e.d||.3;C.prism(a,ids,e.id,[[0,0],[w,0],[w,d],[0,d]].map(X),z,z+e.h)}}
 if(!a.length)return;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.computeVertexNormals();
 const mt=new THREE.MeshStandardMaterial({color:0xe9ecef,roughness:.6,side:THREE.DoubleSide});const ms=new THREE.Mesh(geo,mt);ms.userData.std=mt;ms.userData.ids=ids;ms.castShadow=true;ms.receiveShadow=true;ms.name='bibliothek';model3.add(ms);pick.push(ms)});

/* ================= Listen (mod:listen) ================= */
H.start.push(()=>{const LS=C.listen&&C.listen.LISTS;if(!LS||LS.__bib)return;LS.__bib=1;Object.defineProperty(LS,'__bib',{enumerable:false});
 for(const k of ['fenster','tuer']){const L=LS[k];if(!L)continue;const rows=L.rows;L.cols=L.cols.slice();let i=L.cols.findIndex(c=>c.k==='bem');if(i<0)i=L.cols.length;L.cols.splice(i,0,{k:'hs',n:'Hersteller'},{k:'prod',n:'Produkt'});
  L.rows=()=>rows().map(r=>{const o=C.findAny(r.id),B=o&&o.bib;r.v.hs=B?B.hs||'':'';r.v.prod=B?B.prod||'':'';return r})}
 LS.bib={name:'Objekte aus der Bibliothek',cols:[{k:'kat',n:'Kategorie'},{k:'hs',n:'Hersteller'},{k:'prod',n:'Produkt'},{k:'gs',n:'Geschoss'},{k:'b',n:'Breite cm',z:1},{k:'t',n:'Tiefe cm',z:1},{k:'h',n:'Höhe cm',z:1},{k:'kw',n:'Kennwerte'},{k:'q',n:'Quelle',aus:true}],
  rows:()=>bibs().map(e=>({id:e.id,lv:e.lv,v:{kat:e.bib.kat,hs:e.bib.hs||'',prod:e.bib.prod||'',gs:(C.lvOf(e.lv)||{}).name||'',b:cm(e.w),t:cm(e.d),h:cm(e.h),kw:kwText(e.bib.kw),q:e.bib.quelle||''}})),sort:'kat'}});

/* ================= Anmeldung ================= */
const ICON='<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M16 5l3.5-1 3 15.5-3.5 1z"/>';
H.pb.push(({li,g})=>g('bib','Bibliothek',li('bib:','Büro-Bibliothek ('+LIB.length+')',!!(box&&box.classList.contains('on')))));
H.pbClick.push(k=>{if(k!=='bib')return false;READY.then(panel);return true});
if(C.RB){C.RB.keep&&C.RB.keep.add('bib');C.RB.extra.push(()=>({tab:'Einfügen',group:'Bibliothek',icon:ICON,label:'Bibliothek',title:'Büro-Bibliothek: Herstellerobjekte (IFC, DWG, DXF, STEP, GLB, FBX, OBJ, 3DS, DAE, STL, ZIP von BIMobject/CADENAS) laden und einsetzen',run:()=>READY.then(panel)}))}
C.EINFUEGEN=(C.EINFUEGEN||[]).concat([{id:'imp:biblio',name:'Büro-Bibliothek …',info:'Herstellerobjekte: IFC, DWG, DXF, STEP, GLB, FBX, OBJ, 3DS, ZIP',run:()=>READY.then(panel)}]);
H.commands.push(s=>{if(/^(bibliothek|büro-?bibliothek|buero-?bibliothek|herstellerobjekte?)$/.test(s)){READY.then(panel);return'Büro-Bibliothek geöffnet.'}return null});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(dbox&&dbox.classList.contains('on')){DLG=null;zuD();e.stopPropagation()}else if(box&&box.classList.contains('on')){zuP();e.stopPropagation()}},true);
C.biblio={lesen,ifcText,dxfObjekt,kwAusText,katVon,panel,starten,speichern,exportieren,importieren,get LIB(){return LIB},READY,get PLACE(){return PLACE},
 form,frontView,hsTeilen,stamm,quelleVon,get DLG(){return DLG}};// mod:biblio (formate3d)
