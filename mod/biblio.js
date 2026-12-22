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
const KATF=[...KATS,'Material','Farbe'];// mod:fotobib Filter mit Materialien und Farben aus Fotos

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
function thumb(o,W=96,Hh=72){if(o.typ)return fbThumb(o,W,Hh);// mod:fotobib
const box=(w,h)=>{const k=Math.min((W-8)/Math.max(w,1e-6),(Hh-8)/Math.max(h,1e-6));return{k,x:(W-w*k)/2,y:(Hh-h*k)/2}};
 if(o.fv&&o.fv.s&&FVOK.test(o.fv.s)){const b=box(o.fv.w,o.fv.h);return`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}"><g transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${b.k.toFixed(3)})">${o.fv.s}</g></svg>`}// mod:biblio (formate3d): schattierte Ansicht
 if(o.fv&&o.fv.d&&!o.sym){const b=box(o.fv.w,o.fv.h);return`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}"><path transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${b.k.toFixed(3)})" d="${o.fv.d}" fill="#b9c6d4" stroke="#b9c6d4" stroke-width="${(.6/b.k).toFixed(2)}" stroke-linejoin="round"/></svg>`}
 const w=o.w||1,d=o.d||.5,b=box(w,d),P=(x,y)=>(b.x+x*b.k).toFixed(1)+' '+(b.y+y*b.k).toFixed(1);let s='';
 if(o.sym&&o.sym.length){let p='';for(let i=0;i+3<o.sym.length;i+=4)p+=`M${P(o.sym[i],o.sym[i+1])}L${P(o.sym[i+2],o.sym[i+3])}`;s=`<path d="${p}" fill="none" stroke="#222" stroke-width="1"/>`}
 else if(o.ol&&o.ol.length)s=o.ol.map(L=>`<path d="${L.map((q,i)=>(i?'L':'M')+P(q[0],q[1])).join('')}Z" fill="#eef2f6" stroke="#222" stroke-width="1"/>`).join('');
 else s=`<rect x="${P(0,0).split(' ')[0]}" y="${P(0,0).split(' ')[1]}" width="${(w*b.k).toFixed(1)}" height="${(d*b.k).toFixed(1)}" fill="#eef2f6" stroke="#222"/>`;
 return`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}">${s}</svg>`}
const masse=o=>o.typ==='material'?'Kachel '+cm(o.gr||.6)+' cm'+(o.format?' · Format '+o.format:'')+' · '+o.hex:o.typ==='farbe'?o.hex+(o.ral?' · '+o.ral:''):OEFF[o.kat]?cm(o.w)+'/'+cm(o.h)+' cm':cm(o.w)+'×'+cm(o.d)+(o.h?'×'+cm(o.h):'')+' cm';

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
 <div class="tb"><input type="search" data-bibq placeholder="Suchen: Hersteller, Produkt, Kennwert …" value="${esc(FILT)}"><button class="ib go" data-bib="laden">Datei laden …</button><button class="ib go" data-bib="foto" title="Foto machen oder laden: Material, Farbe oder Objekt (Möbel, Bauelement) in die Bibliothek">Aus Foto …</button><button class="ib" data-bib="export">Exportieren</button><button class="ib" data-bib="import">Bibliothek laden …</button></div>
 <div class="kt">${['',...KATF].map(k=>`<button data-bibk="${esc(k)}" class="${k===KAT?'on':''}">${k||'Alle'}</button>`).join('')}</div><div data-bibl></div>
 <p class="note">Herstellerdaten (BIMobject, CADENAS, Herstellerseiten) gelten für eigene Projekte des Büros; die Bibliothek nicht an Dritte weitergeben. Gespeichert in diesem Browser; «Exportieren» gibt eine .bzlib-Datei für die Kolleginnen und Kollegen im Büro.</p></div>`;
 box.classList.add('on');liste()}
const zuP=()=>{if(box)box.classList.remove('on')};
function treffer(){const q=FILT.trim().toLowerCase().split(/\s+/).filter(Boolean);return LIB.filter(o=>(!KAT||o.kat===KAT)&&q.every(w=>[o.kat,o.hs,o.prod,o.name,o.datei,o.quelle,kwText(o.kw),o.hex,o.ral,o.format].join(' ').toLowerCase().includes(w)))}
function liste(){if(!box)return;const L=treffer(),el=box.querySelector('[data-bibl]');box.querySelector('[data-bibn]').textContent=LIB.length+(LIB.length===1?' Objekt':' Objekte');
 if(!LIB.length){el.innerHTML='<div class="drop">Noch keine Objekte. Herstellerdatei hierher ziehen (IFC, DWG, DXF, STEP, GLB, FBX, OBJ, 3DS, DAE, STL oder ZIP von BIMobject/CADENAS) oder «Datei laden …».</div>';return}
 el.innerHTML=(L.length?'':'<p class="sub">Nichts gefunden.</p>')+`<div class="gr">`+L.map(o=>`<div class="it" data-bibo="${o.id}"><button class="th" data-bibset="${o.id}" title="In den Plan setzen">${thumb(o)}</button><div class="tx"><b>${esc(o.prod||o.name)}</b>
  <small>${esc(o.typ?(o.hs||'aus Foto'):(o.hs||'Hersteller ?'))} · ${esc(o.kat)}</small><small>${esc(masse(o))}${o.kw&&o.kw.length?' · '+esc(kwText(o.kw)):''}</small><small title="${esc(o.datei)}">${esc([o.quelle,o.fmt,o.datei].filter(Boolean).join(' · '))}${o.pdf?' · PDF':''}</small>
  <div class="bt">${FLAECHE(o)?'<small>Wählbar beim Raum (Boden/Wand)</small>':`<button class="ib go" data-bibset="${o.id}">Einsetzen</button>`}${o.pdf&&o.pdf.data?`<button class="ib" data-bibpdf="${o.id}">Datenblatt</button>`:''}<button class="ib" data-bibdel="${o.id}" title="Aus der Bibliothek löschen">Löschen</button></div></div></div>`).join('')+'</div><div class="drop">Weitere Dateien hierher ziehen.</div>'}
function wahl(accept,cb,multi){const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=!!multi;i.style.display='none';document.body.appendChild(i);i.addEventListener('change',()=>{const f=[...(i.files||[])];i.remove();if(f.length)cb(f)});i.click()}
const ACC='.ifc,.dxf,.dwg,.zip,.rfa,.rvt,.pdf,.skp,.stp,.step,.igs,.iges,.glb,.gltf,.fbx,.obj,.3ds,.dae,.stl,.ply,.3mf,.wrl';
async function klick(e){const t=e.target.closest('[data-bib],[data-bibk],[data-bibset],[data-bibdel],[data-bibpdf]');if(!t){if(e.target===box)zuP();return}
 if(t.dataset.bibk!=null){KAT=t.dataset.bibk;panel();return}
 if(t.dataset.bibset){const o=libOf(t.dataset.bibset);if(o&&FLAECHE(o)){C.say('«'+esc(o.prod)+'»: Raum wählen, dann rechts unter «Belag aus Bibliothek» als Boden oder Wand wählen.');return}/* mod:fotobib */if(o){zuP();starten(o)}return}
 if(t.dataset.bibpdf){const o=libOf(t.dataset.bibpdf);if(o&&o.pdf&&o.pdf.data){const w=window.open();if(w)w.document.write(`<iframe src="${o.pdf.data}" style="border:0;width:100%;height:100%"></iframe>`)}return}
 if(t.dataset.bibdel){const o=libOf(t.dataset.bibdel);if(o&&await C.frage('«'+(o.prod||o.name)+'» aus der Büro-Bibliothek löschen? Gesetzte Objekte bleiben im Plan.',{ok:'Löschen',gefahr:true})){/* mod:artif */await libDel(o.id);liste();C.say('«'+esc(o.prod||o.name)+'» aus der Bibliothek gelöscht.')}return}
 const a=t.dataset.bib;if(a==='zu')return zuP();if(a==='laden')return wahl(ACC,dateien,true);if(a==='foto')return fotoWahl();// mod:fotobib
if(a==='export')return exportieren();if(a==='import')return wahl('.bzlib,.json',f=>importieren(f[0]))}
async function dateien(fs){const L=[...fs];const pdf=L.filter(f=>/\.pdf$/i.test(f.name)),cad=L.filter(f=>!/\.pdf$/i.test(f.name));
 if(!cad.length&&pdf.length&&DLG){return pdfDazu(pdf[0])}
 if(/\.bzlib$/i.test((cad[0]||{}).name||''))return importieren(cad[0]);
 if(/\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test((cad[0]||{}).name||''))/* nicht nach MIME: .dxf ist image/vnd.dxf */return fotoLaden(cad[0]);// mod:fotobib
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
  w:o.w||1,d:o.d||.3,h:o.h||HDEF[o.kat]||1,uk:o.kat==='Storen'?Math.max(0,((lv&&lv.h)||2.8)-.45):0,bib:bibInfo(o)};if(o.foto)e.kreuz=1;/* mod:fotobib */if(o.sym)e.sym=o.sym;else if(o.ol)e.ol=o.ol;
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
 if(e.kreuz)s+=`<path d="M${C.PL([box[0],box[2]])}M${C.PL([box[1],box[3]])}" fill="none" stroke="${col}" stroke-width="${(wd*.5).toFixed(2)}" pointer-events="none"/>`;// mod:fotobib Kreuz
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
function geoOf(lib){const o=libOf(lib);if(!o||!o.geo||!o.geo.v)return null;/* mod:fotobib geo:{format:'billboard'|'glb'} ohne Netz */if(GEO.has(lib))return GEO.get(lib);const g={v:unb64(o.geo.v,Int16Array),ix:unb64(o.geo.i,o.geo.i32?Uint32Array:Uint16Array),m:o.geo};GEO.set(lib,g);return g}
// Dreiecke in einen Eimer des Kerns: map(x,y,z lokal in m) → [x,y,z] Welt
function triIn(bk,id,g,map){const v=g.v,ix=g.ix;for(let k=0;k+2<ix.length;k+=3){for(let q=0;q<3;q++){const j=ix[k+q]*3,P=map(v[j]/1000,v[j+1]/1000,v[j+2]/1000),V=C.T3(P[0],P[1],P[2]);bk.a.push(V.x,V.y,V.z)}bk.ids.push(id)}}
function oeff3(o,{I,lo,hi,z0,B,isO}){if(!o.bib)return false;const g=geoOf(o.bib.lib);if(!g)return false;const m=g.m,n=I.ly.length,kx=o.w/(m.w||1),kz=o.h/(m.h||1);
 let f0;if(o.kind==='fenster'){if(o.lage==='innen')f0=I.d[I.core]-.07;else if(o.lage==='daemm'){const kk=I.ly[n-1][0]==='putz'?n-1:n;f0=I.d[kk]}else f0=I.d[I.core+1];f0+=.035}else f0=I.d[I.core]-.035;
 const zb=z0+(o.kind==='fenster'?(o.sill||0):0);triIn(B(isO?'sel':o.kind==='fenster'?'frame':'door'),o.id,g,(x,y,z)=>{const q=C.pt(I,lo+x*kx,f0+(y-m.d/2));return[q[0],q[1],zb+z*kz]});return true}
H.open3=H.open3||[];H.open3.push(oeff3);
H.fenster3=H.fenster3||[];H.fenster3.push(oeff3);
H.build3.push((model3,{li,pick})=>{const M=C.M,THREE=C.THREE;if(!M.bib||!M.bib.length)return;const a=[],ids=[];
 for(const e of M.bib){const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const z=M.levels[i].z+(+e.uk||0),X=xf(e),g=e.bib&&geoOf(e.bib.lib);if(e.bib&&FOTO3(e.bib.lib))continue;// mod:fotobib Kiste mit Foto in eigenem Haken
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
C.biblio={lesen,ifcText,dxfObjekt,kwAusText,katVon,panel,starten,speichern,exportieren,importieren,ablegen:libPut/* mod:bzspeicher */,get LIB(){return LIB},READY,get PLACE(){return PLACE},
 form,frontView,hsTeilen,stamm,quelleVon,get DLG(){return DLG}};// mod:biblio (formate3d)

/* ================= Aus Foto (mod:fotobib) =================
   Christian 17.12.2026: «wenn ich ein Foto mache und dann das auflade … gibt es ein Bibliothekselement. Müsste halt auch 3D dann gerade sein.»
   Material: Ausschnitt ziehen → kachelbare Textur 512 px (Ränder überblendet), mittlere Farbe, ca. RAL; im Raum als Boden-/Wandbelag, 3D mit Textur.
   Farbe: Pipette (Mittel 9×9 px). Objekt: Masse (oder Referenzmass im Foto), 3D als Kiste mit dem Foto vorne (freigestellt),
   Grundriss Rechteck mit Kreuz und Name. Später ersetzt ein glTF vom BAUZENTRO-Server die Kiste: o.geo={format:'glb',…}. */
const FLAECHE=o=>!!o&&(o.typ==='material'||o.typ==='farbe');
const FOTO3=lib=>{const o=libOf(lib);return!!(o&&o.foto&&!(o.geo&&o.geo.v))};
const OKATS=['Möbel','Küche','Sanitär','Storen','Lift','Diverses'];
const RAL=[['9010','Reinweiss',[241,236,225]],['9016','Verkehrsweiss',[241,240,234]],['9001','Cremeweiss',[233,224,210]],['1013','Perlweiss',[227,217,198]],['1015','Hellelfenbein',[230,210,181]],
 ['1001','Beige',[208,176,132]],['1019','Graubeige',[162,148,128]],['7035','Lichtgrau',[203,208,204]],['7040','Fenstergrau',[157,161,170]],['7037','Staubgrau',[125,127,125]],['7016','Anthrazitgrau',[56,62,66]],
 ['7021','Schwarzgrau',[47,50,52]],['7022','Umbragrau',[75,76,70]],['9005','Tiefschwarz',[14,14,16]],['9006','Weissaluminium',[161,161,160]],['9007','Graualuminium',[135,133,129]],['3000','Feuerrot',[171,43,32]],
 ['3009','Oxidrot',[100,36,36]],['5010','Enzianblau',[19,68,123]],['5015','Himmelblau',[34,113,179]],['6005','Moosgrün',[15,67,54]],['6011','Resedagrün',[88,114,70]],['8017','Schokoladenbraun',[68,47,41]],['8019','Graubraun',[61,54,53]],['8003','Lehmbraun',[126,75,38]]];
const hexOf=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const dist=(a,b)=>{const r=(a[0]+b[0])/2,d=[a[0]-b[0],a[1]-b[1],a[2]-b[2]];return Math.sqrt((2+r/256)*d[0]*d[0]+4*d[1]*d[1]+(2+(255-r)/256)*d[2]*d[2])};
function ralVon(c){let b=null,bd=1e9;for(const q of RAL){const d=dist(c,q[2]);if(d<bd){bd=d;b=q}}return b&&bd<45?'ca. RAL '+b[0]+' '+b[1]:''}
function fbThumb(o,W,Hh){const st=`width:${W}px;height:${Hh}px;display:block;border-radius:5px`;
 if(o.typ==='farbe')return`<span data-fbsw style="${st};background:${esc(o.hex)}"></span>`;
 if(o.typ==='material'&&o.tex)return`<span style="${st};background:url(${o.tex}) 0 0/${Math.round(Hh/1.5)}px ${Math.round(Hh/1.5)}px repeat"></span>`;
 if(o.foto)return`<span style="${st};background:#eef2f6 url(${o.foto}) center/contain no-repeat"></span>`;return''}
/* ---------- Bild laden ---------- */
let FB=null;
function fotoWahl(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.setAttribute('capture','environment');i.style.display='none';i.dataset.fbfile='1';document.body.appendChild(i);
 i.addEventListener('change',()=>{const f=i.files&&i.files[0];i.remove();if(f)fotoLaden(f)});i.click()}
async function fotoLaden(f){css();dialog(`<h3>Aus Foto</h3><p>Lese «${esc(f.name)}» …</p>`);
 try{const url=URL.createObjectURL(f),img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(new Error('Bild nicht lesbar'));img.src=url});
  const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(img.naturalWidth*k));cv.height=Math.max(1,Math.round(img.naturalHeight*k));
  cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(url);
  FB={src:cv,datei:f.name,art:null,rect:null,pick:null,ref:[],mode:'rect',name:'',gr:60,format:'',kat:'Möbel',w:0,d:0,h:0,frei:true,refCm:0,ki:''};artDlg()}
 catch(e){FB=null;dialog(`<h3>Aus Foto</h3><p class="warn">${esc(e.message||e)} – JPG, PNG oder WebP wählen.</p><div class="btns"><button class="ib" data-bibd="zu">Schliessen</button></div>`)}}
const klein=(cv,mx)=>{const k=Math.min(1,mx/Math.max(cv.width,cv.height)),c=document.createElement('canvas');c.width=Math.round(cv.width*k);c.height=Math.round(cv.height*k);c.getContext('2d').drawImage(cv,0,0,c.width,c.height);return c};
function artDlg(){dialog(`<h3>Aus Foto: was zeigt es?</h3><div class="vw"><img src="${klein(FB.src,400).toDataURL('image/jpeg',.8)}" style="max-width:100%;max-height:220px"></div>
 <div class="btns"><button class="ib go" data-fb="art:material" title="Ausschnitt wählen, daraus wird eine nahtlose Textur (Bodenbelag, Wandbelag)">Material</button><button class="ib go" data-fb="art:farbe" title="Ins Foto klicken nimmt die Farbe">Farbe</button>
 <button class="ib go" data-fb="art:objekt" title="Möbel, Bauelement: Masse eingeben, im 3D als Kiste mit dem Foto">Objekt (Möbel, Bauelement)</button><button class="ib" data-bibd="zu">Abbrechen</button></div>`)}
/* ---------- Bildbearbeitung ---------- */
const fullRect=()=>[0,0,FB.src.width,FB.src.height];
const normR=r=>r?[Math.min(r[0],r[2]),Math.min(r[1],r[3]),Math.max(r[0],r[2]),Math.max(r[1],r[3])]:null;
function rectOf(){const r=normR(FB.rect);return r&&r[2]-r[0]>=4&&r[3]-r[1]>=4?r:fullRect()}
function mittel(cv,r){const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(cv,r[0],r[1],r[2]-r[0],r[3]-r[1],0,0,32,32);const D=g.getImageData(0,0,32,32).data;let s=[0,0,0],n=0;
 for(let i=0;i<D.length;i+=4){if(D[i+3]<128)continue;s[0]+=D[i];s[1]+=D[i+1];s[2]+=D[i+2];n++}return n?s.map(v=>v/n):[200,200,200]}
function pipette(x,y){const g=FB.src.getContext('2d'),x0=Math.max(0,Math.round(x)-4),y0=Math.max(0,Math.round(y)-4),D=g.getImageData(x0,y0,Math.min(9,FB.src.width-x0),Math.min(9,FB.src.height-y0)).data;
 let s=[0,0,0],n=0;for(let i=0;i<D.length;i+=4){s[0]+=D[i];s[1]+=D[i+1];s[2]+=D[i+2];n++}return s.map(v=>v/Math.max(1,n))}
// nahtlose Kachel: Ausschnitt auf 512 px, je Richtung mit der um die halbe Breite verschobenen Kopie überblendet (Ränder = Bildmitte)
function kachel(r){const N=512,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.drawImage(FB.src,r[0],r[1],r[2]-r[0],r[3]-r[1],0,0,N,N);
 const id=g.getImageData(0,0,N,N);let A=id.data;const w=t=>{const d=Math.abs((t+.5)/N-.5)*2;return Math.min(1,Math.max(0,(1-d)*2))};
 for(const ax of [0,1]){const O=new Uint8ClampedArray(A.length);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const sx=ax?x:(x+N/2)%N,sy=ax?(y+N/2)%N:y,s=(sy*N+sx)*4,t=(y*N+x)*4,k=w(ax?y:x);
  O[t]=A[t]*k+A[s]*(1-k);O[t+1]=A[t+1]*k+A[s+1]*(1-k);O[t+2]=A[t+2]*k+A[s+2]*(1-k);O[t+3]=255}A=O}
 id.data.set(A);g.putImageData(id,0,0);return c}
// Objekt: Ausschnitt, Hintergrund vom Rand her freistellen (Farbe ähnlich dem Rand), höchstens 512 px
function objBild(r,frei){const k=Math.min(1,512/Math.max(r[2]-r[0],r[3]-r[1])),W=Math.max(1,Math.round((r[2]-r[0])*k)),Hh=Math.max(1,Math.round((r[3]-r[1])*k)),c=document.createElement('canvas');c.width=W;c.height=Hh;
 const g=c.getContext('2d');g.drawImage(FB.src,r[0],r[1],r[2]-r[0],r[3]-r[1],0,0,W,Hh);if(!frei)return c;const id=g.getImageData(0,0,W,Hh),D=id.data;
 let rb=[0,0,0],n=0;const add_=i=>{rb[0]+=D[i];rb[1]+=D[i+1];rb[2]+=D[i+2];n++};for(let x=0;x<W;x++){add_(x*4);add_(((Hh-1)*W+x)*4)}for(let y=0;y<Hh;y++){add_(y*W*4);add_((y*W+W-1)*4)}rb=rb.map(v=>v/n);
 const tol=60,seen=new Uint8Array(W*Hh),st=[];const ok=j=>dist([D[j*4],D[j*4+1],D[j*4+2]],rb)<tol*3;
 for(let x=0;x<W;x++)st.push(x,(Hh-1)*W+x);for(let y=0;y<Hh;y++)st.push(y*W,y*W+W-1);let weg=0;
 while(st.length){const j=st.pop();if(seen[j])continue;seen[j]=1;if(!ok(j))continue;D[j*4+3]=0;weg++;const x=j%W,y=(j-x)/W;if(x>0)st.push(j-1);if(x<W-1)st.push(j+1);if(y>0)st.push(j-W);if(y<Hh-1)st.push(j+W)}
 if(weg>W*Hh*.92)return objBild(r,false);// fast alles weg: Freistellen taugt nicht, ganzes Bild
 g.putImageData(id,0,0);return c}
/* ---------- Dialog je Art ---------- */
const CVW=520,CVH=320;
function cvK(){return Math.min(CVW/FB.src.width,CVH/FB.src.height)}
function artForm(){const a=FB.art,k=cvK(),W=Math.round(FB.src.width*k),Hh=Math.round(FB.src.height*k);
 const tip=a==='material'?'Rechteck über eine typische Stelle ziehen (z. B. 1–4 Platten mit Fugen).':a==='farbe'?'Ins Foto klicken: nimmt die Farbe (Mittel aus 9×9 Bildpunkten).':
  FB.mode==='ref'?'Referenz: Anfang und Ende einer bekannten Länge anklicken, dann die Länge eintippen.':'Rechteck um das Objekt ziehen (sonst gilt das ganze Foto).';
 let f='';
 if(a==='material')f=`<div class="r"><span>Name</span><input type="text" data-fbf="name" value="${esc(FB.name)}" placeholder="z. B. Feinsteinzeug grau"></div>
  <div class="r"><span>Ausschnitt = cm</span><input type="number" data-fbf="gr" value="${FB.gr}" title="So gross ist der gewählte Ausschnitt in Wirklichkeit (Seitenlänge der Kachel)"><span class="sub">Seitenlänge in Wirklichkeit</span></div>
  <div class="r"><span>Format</span><input type="text" data-fbf="format" value="${esc(FB.format)}" placeholder="optional, z. B. 60×60"></div>`;
 else if(a==='farbe')f=`<div class="r"><span>Name</span><input type="text" data-fbf="name" value="${esc(FB.name)}" placeholder="z. B. Wand Wohnen"></div>`;
 else f=`<div class="btns" style="margin-top:0"><button class="ib${FB.mode==='rect'?' go':''}" data-fb="mode:rect">Ausschnitt ziehen</button><button class="ib${FB.mode==='ref'?' go':''}" data-fb="mode:ref" title="Zwei Punkte im Foto und die bekannte Länge: Breite und Höhe ergeben sich">Referenzmass</button>
  <label class="sub"><input type="checkbox" data-fbf="frei" ${FB.frei?'checked':''}> Hintergrund freistellen</label></div>
  ${FB.mode==='ref'?`<div class="r"><span>Länge Referenz cm</span><input type="number" data-fbf="refCm" value="${FB.refCm||''}" placeholder="z. B. 90"><span class="sub" data-fbref>${FB.ref.length}/2 Punkte</span></div>`:''}
  <div class="r"><span>Kategorie</span><select data-fbf="kat">${OKATS.map(q=>`<option${q===FB.kat?' selected':''}>${q}</option>`).join('')}</select></div>
  <div class="r"><span>Name</span><input type="text" data-fbf="name" value="${esc(FB.name)}" placeholder="z. B. Sofa 3-plätzig"></div>
  <div class="r"><span>B × T × H cm</span><input type="number" data-fbf="w" value="${FB.w||''}"> × <input type="number" data-fbf="d" value="${FB.d||''}"> × <input type="number" data-fbf="h" value="${FB.h||''}"></div>
  <p class="sub" data-fbki>${esc(FB.ki)}</p>
  <p class="sub">Echtes 3D-Modell aus Foto kommt mit dem BAUZENTRO-Server (Bild-zu-3D-Dienst). Bis dahin: Kiste in den Massen, vorne das Foto; im Grundriss Rechteck mit Kreuz und Name.</p>`;
 dialog(`<h3>Aus Foto: ${a==='material'?'Material':a==='farbe'?'Farbe':'Objekt'}</h3><p class="sub">${esc(FB.datei)} · ${esc(tip)}</p>
 <div class="vw"><canvas data-fbcv width="${W}" height="${Hh}" style="cursor:crosshair;touch-action:none;max-width:100%"></canvas></div>
 <div data-fbprev style="display:flex;gap:10px;align-items:center;min-height:40px"></div>${f}
 <div class="btns"><button class="ib go" data-fb="ok">In Bibliothek speichern</button>${a==='objekt'?'<button class="ib" data-fb="okset">Speichern und einsetzen</button>':''}<button class="ib" data-fb="zurueck">Zurück</button><button class="ib" data-bibd="zu">Abbrechen</button></div>`);
 const cv=dbox.querySelector('[data-fbcv]');let dn=null;const im=e=>{const b=cv.getBoundingClientRect(),s=cv.width/b.width;return[(e.clientX-b.left)*s/k,(e.clientY-b.top)*s/k]};
 cv.addEventListener('pointerdown',e=>{const q=im(e);if(FB.art==='farbe'){FB.pick=q;malen();prev();return}if(FB.art==='objekt'&&FB.mode==='ref'){if(FB.ref.length>=2)FB.ref=[];FB.ref.push(q);malen();refRechnen();prev();return}
  dn=q;FB.rect=[q[0],q[1],q[0],q[1]];try{cv.setPointerCapture(e.pointerId)}catch(_){}malen()});
 cv.addEventListener('pointermove',e=>{if(!dn)return;const q=im(e);FB.rect=[dn[0],dn[1],q[0],q[1]];malen()});
 cv.addEventListener('pointerup',e=>{if(!dn)return;dn=null;FB.rect=normR(FB.rect).map((v,i)=>Math.max(0,Math.min(i%2?FB.src.height:FB.src.width,v)));malen();if(FB.art==='objekt')refRechnen();prev()});
 malen();prev()}
function malen(){const cv=dbox&&dbox.querySelector('[data-fbcv]');if(!cv)return;const g=cv.getContext('2d'),k=cvK();g.drawImage(FB.src,0,0,cv.width,cv.height);
 const r=normR(FB.rect);if(r&&FB.art!=='farbe'){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,0,cv.width,r[1]*k);g.fillRect(0,r[3]*k,cv.width,cv.height-r[3]*k);g.fillRect(0,r[1]*k,r[0]*k,(r[3]-r[1])*k);g.fillRect(r[2]*k,r[1]*k,cv.width-r[2]*k,(r[3]-r[1])*k);
  g.strokeStyle='#0a84ff';g.lineWidth=2;g.strokeRect(r[0]*k,r[1]*k,(r[2]-r[0])*k,(r[3]-r[1])*k)}
 if(FB.pick&&FB.art==='farbe'){const [x,y]=FB.pick.map(v=>v*k);g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(x-7,y-7,14,14);g.strokeStyle='#000';g.lineWidth=1;g.strokeRect(x-7,y-7,14,14)}
 if(FB.art==='objekt'&&FB.ref.length){g.strokeStyle='#e8625a';g.fillStyle='#e8625a';g.lineWidth=2;g.beginPath();FB.ref.forEach((p,i)=>{const x=p[0]*k,y=p[1]*k;i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();for(const p of FB.ref){g.beginPath();g.arc(p[0]*k,p[1]*k,4,0,7);g.fill()}}}
function refRechnen(){const el=dbox.querySelector('[data-fbref]');if(el)el.textContent=FB.ref.length+'/2 Punkte';if(FB.ref.length<2||!(FB.refCm>0))return;
 const px=Math.hypot(FB.ref[1][0]-FB.ref[0][0],FB.ref[1][1]-FB.ref[0][1]);if(px<3)return;const m=FB.refCm/px,r=rectOf();FB.w=Math.round((r[2]-r[0])*m);FB.h=Math.round((r[3]-r[1])*m);
 for(const k of ['w','h']){const i=dbox.querySelector(`[data-fbf="${k}"]`);if(i)i.value=FB[k]}
 const ki=dbox.querySelector('[data-fbki]');if(ki)ki.textContent='Aus dem Referenzmass: Breite '+FB.w+' cm, Höhe '+FB.h+' cm. Tiefe eintippen.'}
// Vorschau unter dem Foto: Kachel 2×2, Farbe, freigestelltes Objekt
function prev(){const el=dbox&&dbox.querySelector('[data-fbprev]');if(!el)return;const a=FB.art;let h='';
 if(a==='material'){const r=rectOf(),t=kachel(r),c=mittel(FB.src,r);FB.tex=t;FB.rgb=c;const u=t.toDataURL('image/jpeg',.85);FB.texUrl=u;
  h=`<span title="Kachel 2×2 (nahtlos)" style="width:96px;height:96px;display:block;border:1px solid #ccc;background:url(${u}) 0 0/48px 48px repeat" data-fbtile></span><span style="width:40px;height:40px;display:block;border:1px solid #ccc;background:${hexOf(c)}"></span><span class="sub">Mittlere Farbe <b data-fbhex>${hexOf(c)}</b> · RGB ${c.map(Math.round).join(' ')}${ralVon(c)?' · '+ralVon(c):''}<br>Kachel 512 px, Ränder überblendet (nahtlos).</span>`}
 else if(a==='farbe'){if(!FB.pick)h='<span class="sub">Noch keine Farbe: ins Foto klicken.</span>';else{const c=pipette(...FB.pick);FB.rgb=c;
  h=`<span data-fbsw style="width:56px;height:40px;display:block;border:1px solid #ccc;background:${hexOf(c)}"></span><span class="sub"><b data-fbhex>${hexOf(c)}</b> · RGB ${c.map(Math.round).join(' ')}${ralVon(c)?' · '+ralVon(c):''}</span>`}}
 else{const b=objBild(rectOf(),FB.frei);FB.obj=b;h=`<span style="width:110px;height:80px;display:block;border:1px solid #ccc;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/12px 12px"><img src="${b.toDataURL('image/png')}" style="width:100%;height:100%;object-fit:contain"></span><span class="sub">Vorderseite der Kiste${FB.frei?' (freigestellt)':''}.</span>`}
 el.innerHTML=h}
/* ---------- Vorschlag von Claude (nur in claude.ai) ---------- */
async function kiVorschlag(){const set=t=>{FB.ki=t;const e=dbox&&dbox.querySelector('[data-fbki]');if(e)e.innerHTML=t};let sm=null;
 try{sm=window.claude&&window.claude.use?await window.claude.use('sample'):null}catch(e){sm=null}
 if(!sm){set(esc('Ohne Claude (nur in claude.ai): Name und Masse selbst eintippen.'));return}
 set('Claude schaut das Foto an …');const r=rectOf(),b=klein(objBild(r,false),384),data=b.toDataURL('image/jpeg',.8).split(',')[1],c=mittel(FB.src,r);
 const q=`Du bist Architekt in einem Schweizer Architekturbüro. Das Foto zeigt ein Möbel oder Bauelement für die CAD-Bibliothek. Antworte NUR mit JSON {"kat":"Möbel|Küche|Sanitär|Storen|Lift|Diverses","name":"kurzer deutscher Name (Schweiz, ss statt ß)","b_cm":Zahl,"t_cm":Zahl,"h_cm":Zahl} mit typischen Massen.`;
 let t='';try{const x=await sm(q,{modelTier:'default',cache:false,images:[{type:'base64',media_type:'image/jpeg',data}]});t=(x&&x.text)||''}catch(e){
  try{const x=await sm(q+` Das Bild lässt sich nicht übertragen: Seitenverhältnis Breite:Höhe ${((r[2]-r[0])/(r[3]-r[1])).toFixed(2)}, mittlere Farbe ${hexOf(c)}, Dateiname «${FB.datei}».`,{modelTier:'default',cache:false});t=(x&&x.text)||''}catch(_){}}
 try{const j=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));FB.vor={kat:OKATS.includes(j.kat)?j.kat:'Diverses',name:String(j.name||'').slice(0,60),w:+j.b_cm||0,d:+j.t_cm||0,h:+j.h_cm||0};
  set(`Vorschlag von Claude: <b>${esc(FB.vor.name)}</b> (${esc(FB.vor.kat)}), ${FB.vor.w}×${FB.vor.d}×${FB.vor.h} cm <button class="ib" data-fb="kiok">Übernehmen</button>`)}
 catch(e){set(esc('Claude hat keinen brauchbaren Vorschlag gegeben – Name und Masse selbst eintippen.'))}}
/* ---------- Klicks und Eingaben ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-fb]');if(!b||!FB)return;const a=b.dataset.fb;
 if(a.startsWith('art:')){FB.art=a.slice(4);FB.rect=null;FB.mode='rect';FB.name=FB.art==='objekt'?'':FB.name;artForm();if(FB.art==='objekt')kiVorschlag();return}
 if(a.startsWith('mode:')){FB.mode=a.slice(5);if(FB.mode==='ref')FB.ref=[];artForm();return}
 if(a==='zurueck'){artDlg();return}
 if(a==='kiok'&&FB.vor){Object.assign(FB,{kat:FB.vor.kat,name:FB.vor.name,w:FB.vor.w||FB.w,d:FB.vor.d||FB.d,h:FB.vor.h||FB.h});FB.ki='Vorschlag übernommen – bitte prüfen.';artForm();return}
 if(a==='ok'||a==='okset'){const o=await fbSpeichern();if(!o)return;FB=null;DLG=null;zuD();if(a==='okset'){zuP();starten(o)}else panel()}});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.fbf;if(!k||!FB)return;const t=e.target;
 if(k==='frei'){FB.frei=t.checked;prev();return}if(k==='kat'||k==='name'||k==='format'){FB[k]=t.value;return}
 const v=parseFloat(String(t.value).replace(',','.'));FB[k]=v>0?v:0;if(k==='refCm')refRechnen()});
async function fbSpeichern(){const a=FB.art,name=(FB.name||'').trim(),id='BL'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),datum=new Date().toISOString().slice(0,10);
 const base={id,hs:'',kw:[],quelle:'Foto',datei:FB.datei,fmt:'Foto',datum};let o;
 if(a==='material'){if(!FB.texUrl)prev();const gr=(FB.gr>0?FB.gr:60)/100;o={...base,typ:'material',kat:'Material',prod:name||'Material '+hexOf(FB.rgb),name,w:r3(gr),d:r3(gr),h:0,gr:r3(gr),format:(FB.format||'').trim(),tex:FB.texUrl,rgb:FB.rgb.map(Math.round),hex:hexOf(FB.rgb),ral:ralVon(FB.rgb)}}
 else if(a==='farbe'){if(!FB.rgb){C.say('Zuerst ins Foto klicken: die Pipette nimmt die Farbe.');return null}const ral=ralVon(FB.rgb);o={...base,typ:'farbe',kat:'Farbe',prod:name||(ral?ral.replace(/^ca\. /,''):'Farbe '+hexOf(FB.rgb)),name,w:0,d:0,h:0,rgb:FB.rgb.map(Math.round),hex:hexOf(FB.rgb),ral}}
 else{const w=FB.w/100,d=FB.d/100,h=FB.h/100;if(!(w>0&&d>0&&h>0)){C.say('Breite, Tiefe und Höhe eintippen (oder Referenzmass im Foto, dann Tiefe).');const i=dbox.querySelector('[data-fbf="'+(w>0?d>0?'h':'d':'w')+'"]');if(i)i.focus();return null}
  if(!FB.obj)prev();const c=mittel(FB.obj,[0,0,FB.obj.width,FB.obj.height]);
  o={...base,typ:'objekt',kat:FB.kat||'Möbel',prod:name||'Objekt aus Foto',name,w:r3(w),d:r3(d),h:r3(h),foto:FB.obj.toDataURL('image/png'),rgb:c.map(Math.round),hex:hexOf(c),
   geo:{format:'billboard',hinweis:'Echtes 3D-Modell aus Foto kommt mit dem BAUZENTRO-Server (Bild-zu-3D-Dienst); dann geo:{format:"glb",…}'}}}
 const ok=await libPut(o);C.say('«'+esc(o.prod)+'» ('+o.kat+') aus dem Foto in der Büro-Bibliothek gespeichert.'+(ok?'':' Achtung: Speicher des Browsers voll.'));return o}
/* ---------- Raum: Belag aus der Bibliothek ---------- */
const flOf=(r,f)=>{const id=f==='b'?r.bibB:r.bibW;if(!id)return null;const o=libOf(id);if(!o||!FLAECHE(o))return null;const [b,w]=C.bwd(r);return(f==='b'?b:w)===o.prod?o:null};
H.propsAdd.push((el,id)=>{if(!el||C.kindOf(id)!=='room'||C.viewMode==='abw')return'';const M=LIB.filter(o=>o.typ==='material'),F=LIB.filter(o=>o.typ==='farbe');
 const opt=(L,v)=>L.map(o=>`<option value="${o.id}"${o.id===v?' selected':''}>${esc(o.prod)}</option>`).join('');const B=flOf(el,'b'),W=flOf(el,'w');
 return`<div data-fbraum="1"><p class="sub" style="margin-top:8px"><b>Belag aus Bibliothek</b>${M.length||F.length?'':' – noch nichts: Bibliothek › «Aus Foto …»'}</p>`+
  C.row('Boden',`<select data-fbr="b"><option value="">– Katalog –</option>${opt(M,B&&B.id)}</select>`)+
  C.row('Wand',`<select data-fbr="w"><option value="">– Katalog –</option>${M.length?`<optgroup label="Materialien">${opt(M,W&&W.id)}</optgroup>`:''}${F.length?`<optgroup label="Farben">${opt(F,W&&W.id)}</optgroup>`:''}</select>`)+'</div>'});
document.addEventListener('change',e=>{const f=e.target.dataset&&e.target.dataset.fbr;if(!f)return;const r=C.M.rooms.find(x=>x.id===C.sel);if(!r)return;const o=libOf(e.target.value);
 if(f==='b'){if(o){r.bibB=o.id;r.fb=o.prod;r.belag=/platte|stein|fliese|keramik/i.test(o.prod+' '+o.format)||o.format?'Platten':'Hart'}else{delete r.bibB;delete r.fb;delete r.belag}}
 else{if(o){r.bibW=o.id;r.fw=o.prod}else{delete r.bibW;delete r.fw}}
 C.commit();C.say(o?'«'+esc(o.prod)+'» als '+(f==='b'?'Bodenbelag':'Wandbelag')+' für '+esc(r.name)+'. Im 3D und in der Visualisierung sichtbar.':'Belag wieder aus dem Katalog.')});
// Auswahl «Oberflächen» (mod:mengen) kennt den Namen aus der Bibliothek nicht: als Eintrag ergänzen, damit die Anzeige stimmt
H.refresh.push(()=>{const r=C.sel&&C.M.rooms.find(x=>x.id===C.sel);if(!r)return;for(const [f,k] of [['b','fb'],['w','fw']]){const s=document.querySelector(`#props select[data-mgr="${f}"]`);if(!s||!r[k]||!flOf(r,f))continue;
 if(![...s.options].some(o=>o.value===r[k]||o.textContent===r[k])){const op=document.createElement('option');op.textContent=r[k];s.appendChild(op)}s.value=r[k]}});
/* ---------- 3D: Texturen, Beläge, Kisten mit Foto ---------- */
const TEX=new Map(),MATS=new Map();
function texOf(id,url,rep){const THREE=C.THREE;let t=TEX.get(id);if(!t){t=new THREE.TextureLoader().load(url);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=8;TEX.set(id,t)}return t}
function belagMat(o){const THREE=C.THREE,k='m'+o.id;if(MATS.has(k))return MATS.get(k);const m=o.typ==='material'?new THREE.MeshStandardMaterial({map:texOf(o.id,o.tex,true),roughness:.6,metalness:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  :new THREE.MeshStandardMaterial({color:new THREE.Color(o.hex),roughness:.85,metalness:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});MATS.set(k,m);return m}
function fotoMats(o){const THREE=C.THREE,k='f'+o.id;if(MATS.has(k))return MATS.get(k);const col=new THREE.Color(o.hex||'#cccccc'),seite=new THREE.MeshStandardMaterial({color:col,roughness:.8});
 // Vorderseite: Foto über der mittleren Farbe (freigestellte Teile zeigen den Körper)
 const c=document.createElement('canvas'),img=new Image();c.width=c.height=512;const g=c.getContext('2d');g.fillStyle=o.hex||'#ccc';g.fillRect(0,0,512,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 img.onload=()=>{g.drawImage(img,0,0,512,512);t.needsUpdate=true};img.src=o.foto;
 const vorne=new THREE.MeshStandardMaterial({map:t,roughness:.8});const L=[seite,seite,seite,seite,vorne,seite];MATS.set(k,L);return L}
// Belag einer Fläche: Dreiecke + UV in Metern / Kachelgrösse
function flMesh(pos,uv,o,rid,model3,pick){const THREE=C.THREE,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const m=belagMat(o),ms=new THREE.Mesh(g,m);ms.userData.std=m;ms.userData.ids=new Array(pos.length/9).fill(rid);ms.userData.fotobib=o.id;ms.receiveShadow=true;ms.name='belag_'+rid;model3.add(ms);pick.push(ms)}
function quad(pos,uv,a,b,z0,z1,n,gr,s0){const T3=C.T3,P=[[a,z0],[b,z0],[b,z1],[a,z1]].map(([p,z])=>{const v=T3(p[0]+n[0]*.004,p[1]+n[1]*.004,z);return[v.x,v.y,v.z]}),L=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const U=[[s0,z0],[s0+L,z0],[s0+L,z1],[s0,z1]].map(q=>[q[0]/gr,q[1]/gr]);for(const i of [0,1,2,0,2,3]){pos.push(...P[i]);uv.push(...U[i])}}
H.build3.push((model3,{li,pick})=>{const M=C.M,THREE=C.THREE;
 for(const r of M.rooms||[]){const i=M.levels.findIndex(l=>l.id===r.lv);if(i<0||(C.cutTop&&i>li)||!r.poly||r.poly.length<3)continue;const lv=M.levels[i],z0=lv.z;
  const ob=flOf(r,'b');if(ob){const gr=ob.gr||.6,pos=[],uv=[],tri=THREE.ShapeUtils.triangulateShape(r.poly.map(p=>new THREE.Vector2(p[0],p[1])),[]);
   for(const t of tri)for(const j of t){const p=r.poly[j],v=C.T3(p[0],p[1],z0+.013);pos.push(v.x,v.y,v.z);uv.push(p[0]/gr,p[1]/gr)}flMesh(pos,uv,ob,r.id,model3,pick)}
  const ow=flOf(r,'w');if(ow){const gr=ow.gr||1,pos=[],uv=[],P=r.poly,n=P.length;let A=0;for(let k=0;k<n;k++){const a=P[k],b=P[(k+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const sg=A>0?1:-1,zt=z0+Math.max(2,lv.h-.22),zb=z0+.013;
   const OP=(M.open||[]).map(o=>{const w=M.walls.find(v=>v.id===o.wall);if(!w||w.lv!==r.lv)return null;const I=C.infC.get(w.id);return I?{o,I,c:C.pt(I,o.t,0)}:null}).filter(Boolean);
   for(let k=0;k<n;k++){const a=P[k],b=P[(k+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],nn=[-u[1]*sg,u[0]*sg];
    // Öffnungen in dieser Raumseite aussparen
    const cut=[];for(const {o,I,c} of OP){if(Math.abs(u[0]*I.u[1]-u[1]*I.u[0])>.05)continue;const s=(c[0]-a[0])*u[0]+(c[1]-a[1])*u[1],dd=Math.abs((c[0]-a[0])*nn[0]+(c[1]-a[1])*nn[1]);if(dd>(I.T||.4)/2+.15||s<-o.w/2||s>L+o.w/2)continue;
     const zs=z0+(o.kind==='fenster'?(+o.sill||0):0);cut.push([Math.max(0,s-o.w/2),Math.min(L,s+o.w/2),zs,zs+(+o.h||2)])}
    const xs=[0,L,...cut.flatMap(q=>[q[0],q[1]])].sort((p,q)=>p-q);
    for(let j=0;j+1<xs.length;j++){const s0=xs[j],s1=xs[j+1];if(s1-s0<1e-4)continue;const m=(s0+s1)/2,pa=[a[0]+u[0]*s0,a[1]+u[1]*s0],pb=[a[0]+u[0]*s1,a[1]+u[1]*s1],h=cut.find(q=>m>q[0]&&m<q[1]);
     if(!h)quad(pos,uv,pa,pb,zb,zt,nn,gr,s0);else{if(h[2]>zb+.01)quad(pos,uv,pa,pb,zb,Math.min(h[2],zt),nn,gr,s0);if(h[3]<zt-.01)quad(pos,uv,pa,pb,Math.max(h[3],zb),zt,nn,gr,s0)}}}
   if(pos.length)flMesh(pos,uv,ow,r.id,model3,pick)}}
 // Objekte aus Foto: Kiste in den Massen, Vorderseite (lokal y = d, weg von der Wand) mit dem Foto
 for(const e of M.bib||[]){if(!e.bib||!FOTO3(e.bib.lib))continue;const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const o=libOf(e.bib.lib),w=e.w||1,d=e.d||.3,h=e.h||1;
  const X=xf(e),c=X([w/2,d/2]),ex=sub(X([w,d/2]),c),ey=sub(X([w/2,d]),c),z=M.levels[i].z+(+e.uk||0),T3=C.T3;
  const gx=T3(ex[0]*2/w,ex[1]*2/w,0),gz=T3(ey[0]*2/d,ey[1]*2/d,0),geo=new THREE.BoxGeometry(w,h,d),ms=new THREE.Mesh(geo,fotoMats(o));
  const m4=new THREE.Matrix4().makeBasis(gx,new THREE.Vector3(0,1,0),gz),cc=T3(c[0],c[1],z+h/2);m4.setPosition(cc);ms.matrixAutoUpdate=false;ms.matrix.copy(m4);
  ms.userData.std=ms.material;ms.userData.ids=new Array(12).fill(e.id);ms.userData.fotobib=o.id;ms.castShadow=true;ms.receiveShadow=true;ms.name='fotobib_'+e.id;model3.add(ms);pick.push(ms)}});
H.commands.push(s=>{if(/^(aus foto|foto (laden|aufnehmen)|bibliothek aus foto)$/.test(s)){READY.then(()=>{panel();fotoWahl()});return'Foto wählen: Material, Farbe oder Objekt.'}return null});
C.fotobib={kachel:()=>FB&&kachel(rectOf()),get FB(){return FB},fotoLaden,ralVon,flOf};
