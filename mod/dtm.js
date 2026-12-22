// mod:dtm – Digitales Terrainmodell (DTM) laden → Terrain (Christian 13.12.2026: «Wenn ich ein DTM-Modell habe, kann ich das
// reinladen und dann erzeugt es mir ein Terrain»). Formate: swissALTI3D XYZ (x y z, auch Komma/Semikolon, mit/ohne Kopfzeile),
// CSV mit Punkten, ESRI ASCII Grid (.asc), DXF (3DFACE, POINT, LINE, POLYLINE/LWPOLYLINE als Höhenlinien). GeoTIFF: Hinweis.
// LV95 (auch LV03 genähert) wird auf den Projektnullpunkt (Gelände-Ursprung g.o, sonst Mitte der Daten = Mitte Gebäude) bezogen.
// Ausschnitt Parzelle/Gebäude + 30 m, Ausdünnen auf ein Raster (≤ 3000 Punkte) und Übernahme als Höhenpunkte in mod:gelaende
// (g.tp.gew …). mod:gelaende macht daraus das TIN: Terrainlinie in Fassade und Schnitt, Geländefläche im 3D, Höhenlinien in der
// Situation. Hier zusätzlich: Höhenlinien fein grau im Grundriss des Erdgeschosses.
const C=window.CAD;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f2=v=>(+v).toFixed(2),f1=v=>(+v).toFixed(1);
const RAND=30,LIMIT=3000;
const TN={gew:'gewachsenes Terrain (heute)',urs:'ursprünglich gewachsenes Terrain',neu:'neues Terrain'};
const GEL=()=>C.GEL;
const RT=(p,deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};

/* ---------- Lesen ---------- */
// Ergebnis: {X,Y,Z (Arrays), fmt}
function num(s){s=s.trim().replace(/[’']/g,'');return s===''?NaN:+s}
function parseXYZ(t){const X=[],Y=[],Z=[];let map=null,sep=null,dec=false,hdr=0;const L=t.split(/\r?\n/);
 for(let li=0;li<L.length;li++){const l=L[li].trim();if(!l||l[0]==='#')continue;
  if(sep===null){sep=l.includes(';')?';':l.includes('\t')?'\t':/\S\s+\S/.test(l)&&!/,\s*\S/.test(l.replace(/(\d),(\d)/g,''))?'ws':l.includes(',')?',':'ws';dec=sep===';'||(sep==='\t'&&/\d,\d/.test(l)&&!/\d\.\d/.test(l))}
  const parts=sep==='ws'?l.split(/\s+/):l.split(sep).map(x=>x.trim());
  const v=parts.map(x=>num(dec?x.replace(',','.'):x));
  if(v.filter(isFinite).length<3){// Kopfzeile: Spalten erkennen
   if(!X.length&&hdr<5){hdr++;const nm=parts.map(x=>x.toLowerCase().replace(/["']/g,''));const f=re=>nm.findIndex(x=>re.test(x));const ix=f(/^(x|e|east|easting|ost|rechts|rechtswert|y_lv95|lv95_e)$/),iy=f(/^(y|n|north|northing|nord|hoch|hochwert|x_lv95|lv95_n)$/),iz=f(/^(z|h|height|hoehe|höhe|elev|elevation|alt|altitude)$/);
    if(ix>=0&&iy>=0&&iz>=0)map=[ix,iy,iz]}continue}
  let a,b,c;if(map){a=v[map[0]];b=v[map[1]];c=v[map[2]]}else{const w=v.filter(isFinite);if(w.length>=4&&Number.isInteger(w[0])&&Math.abs(w[0])<1e5&&Math.abs(w[1])>=1e5){a=w[1];b=w[2];c=w[3]}else{a=w[0];b=w[1];c=w[2]}}
  if(isFinite(a)&&isFinite(b)&&isFinite(c)&&c>-500&&c<9000){X.push(a);Y.push(b);Z.push(c)}}
 return{X,Y,Z,fmt:sep===','||sep===';'?'CSV':'XYZ'}}
function parseASC(t){const L=t.split(/\r?\n/);const H={};let i=0;
 for(;i<L.length;i++){const m=L[i].trim().match(/^([A-Za-z_]+)\s+([-+0-9.eE]+)/);if(!m)break;H[m[1].toLowerCase()]=+m[2]}
 const nc=H.ncols,nr=H.nrows,cs=H.cellsize||H.dx;if(!(nc>0&&nr>0&&cs>0))throw new Error('ESRI-Grid ohne ncols/nrows/cellsize');
 const nd=H.nodata_value??-9999,cx=H.xllcenter??(H.xllcorner+cs/2),cy=H.yllcenter??(H.yllcorner+cs/2);
 const X=[],Y=[],Z=[];let k=0;for(;i<L.length&&k<nc*nr;i++){const s=L[i].trim();if(!s)continue;for(const tok of s.split(/\s+/)){const z=+tok,r=Math.floor(k/nc),c=k%nc;k++;if(!isFinite(z)||z===nd)continue;X.push(cx+c*cs);Y.push(cy+(nr-1-r)*cs);Z.push(z)}}
 return{X,Y,Z,fmt:'ESRI ASCII Grid',cell:cs}}
function parseDXF(t){const L=t.split(/\r?\n/),X=[],Y=[],Z=[];const P=(x,y,z)=>{if(isFinite(x)&&isFinite(y)&&isFinite(z)){X.push(x);Y.push(y);Z.push(z)}};
 let inEnt=false,ent=null,g={},plElev=0,lw=null,cnt={};
 const flush=()=>{if(!ent)return;const n=k=>g[k]!==undefined?+g[k]:NaN;
  if(ent==='3DFACE'){const seen=new Set();for(const d of [0,1,2,3]){const x=n(10+d),y=n(20+d),z=n(30+d),k=x+','+y;if(!seen.has(k)){seen.add(k);P(x,y,z)}}}
  else if(ent==='POINT')P(n(10),n(20),n(30));
  else if(ent==='LINE'){P(n(10),n(20),n(30));P(n(11),n(21),n(31))}
  else if(ent==='POLYLINE')plElev=isFinite(n(30))?n(30):0;
  else if(ent==='VERTEX'){const fl=+(g[70]||0);if(!(fl&128&&!(fl&64)))P(n(10),n(20),isFinite(n(30))&&n(30)!==0?n(30):plElev)}
  if(['3DFACE','POINT','LINE','VERTEX'].includes(ent))cnt[ent]=(cnt[ent]||0)+1};
 for(let i=0;i+1<L.length;i+=2){const code=L[i].trim(),val=L[i+1].trim();
  if(code==='2'&&ent===null&&/^ENTITIES$/i.test(val)){inEnt=true;continue}
  if(code==='0'){if(lw){const z=isFinite(lw.e)?lw.e:0;lw.p.forEach(q=>P(q[0],q[1],z));cnt.LWPOLYLINE=(cnt.LWPOLYLINE||0)+1;lw=null}
   flush();if(val==='SECTION'||val==='ENDSEC'){ent=null;g={};if(val==='ENDSEC')inEnt=false;continue}
   ent=inEnt?val:null;g={};if(ent==='LWPOLYLINE')lw={p:[],e:NaN};continue}
  if(!inEnt&&code==='2'&&/^ENTITIES$/i.test(val)){inEnt=true;continue}
  if(lw){if(code==='10')lw.p.push([+val,NaN]);else if(code==='20'&&lw.p.length)lw.p[lw.p.length-1][1]=+val;else if(code==='38')lw.e=+val;continue}
  if(ent)g[code]=val}
 return{X,Y,Z,fmt:'DXF ('+Object.entries(cnt).map(([k,v])=>v+' '+k).join(', ')+')'}}
function lesen(text,name){const ext=(name||'').toLowerCase().split('.').pop();
 for(const f of C.DTMFMT||[])if(f.text&&f.test(name,text)){const r=f.text(text,name);if(r)return r}// mod:import2 (LandXML)
 if(/^(tif|tiff|geotiff)$/.test(ext))throw new Error('GeoTIFF wird hier nicht gelesen. Bitte als XYZ exportieren (swisstopo bietet swissALTI3D auch als XYZ an; QGIS: Raster › Konvertieren › «Raster nach XYZ») oder als ESRI ASCII Grid (.asc).');
 if(/^\s*0\s*\r?\n\s*SECTION/.test(text.slice(0,200))||ext==='dxf')return parseDXF(text);
 if(ext==='asc'||/^\s*ncols\s/i.test(text.slice(0,100)))return parseASC(text);
 return parseXYZ(text)}

/* ---------- Lage, Ausschnitt, Ausdünnen ---------- */
const med=a=>{if(!a.length)return 0;const s=[];const st=Math.max(1,Math.floor(a.length/500));for(let i=0;i<a.length;i+=st)s.push(a[i]);s.sort((x,y)=>x-y);return s[s.length>>1]};
function bbox(xs,ys){let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(let i=0;i<xs.length;i++){const x=xs[i],y=ys[i];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return[x0,y0,x1,y1]}
function vorbereiten(R){const g=GEL().G();let {X,Y,Z}=R;const n0=X.length;if(n0<3)throw new Error('Keine Höhenpunkte gefunden (je Zeile x y z).');
 let mx=med(X),my=med(Y),sys='lokal',note='';
 if(mx>1e6&&mx<1.4e6&&my>2.4e6&&my<2.9e6){[X,Y]=[Y,X];[mx,my]=[my,mx];note='Spalten N/E vertauscht erkannt. '}
 if(mx>4.8e5&&mx<8.5e5&&my>5e4&&my<3.2e5){X=X.map(v=>v+2e6);Y=Y.map(v=>v+1e6);mx+=2e6;my+=1e6;sys='LV03';note+='LV03 genähert auf LV95 umgerechnet (± 1–2 m). '}
 const lv=mx>2.4e6&&mx<2.9e6&&my>1e6&&my<1.4e6;if(lv&&sys!=='LV03')sys='LV95';
 const eb=bbox(X,Y),zs=bbox(Z,Z),H=GEL().footHull(),bc=H.length?H.reduce((a,q)=>[a[0]+q[0]/H.length,a[1]+q[1]/H.length],[0,0]):[0,0];
 // Bezug: LV95 über den Gelände-Ursprung g.o (sonst neu: Mitte der Daten = Mitte des Gebäudes); lokal: unverändert
 let o=null,rot=g.rot||0,neuO=false;if(lv){if(g.o)o=g.o;else{const dc=[(eb[0]+eb[2])/2,(eb[1]+eb[3])/2];o=[dc[0]-RT(bc,rot)[0],dc[1]-RT(bc,rot)[1]];neuO=true}}
 const loc=lv?(x,y)=>RT([x-o[0],y-o[1]],-rot):(x,y)=>[x,y];
 // Ausschnitt: Parzelle und Gebäude + 30 m
 const ref=[...g.parz,...H];let cut=null;if(ref.length){const b=bbox(ref.map(q=>q[0]),ref.map(q=>q[1]));cut=[b[0]-RAND,b[1]-RAND,b[2]+RAND,b[3]+RAND]}
 let L=[];for(let i=0;i<X.length;i++){const q=loc(X[i],Y[i]);if(!cut||(q[0]>=cut[0]&&q[0]<=cut[2]&&q[1]>=cut[1]&&q[1]<=cut[3]))L.push([q[0],q[1],Z[i],i])}
 let shift=null;if(L.length<3&&cut){// Daten liegen nicht beim Gebäude: lokal → Mitte auf das Gebäude schieben
  if(lv&&!neuO&&g.o)throw new Error('Das DTM liegt nicht bei der Parzelle (LV95 '+Math.round(med(X))+' / '+Math.round(med(Y))+'). Richtiges Gebiet gewählt?');
  const dc=[(eb[0]+eb[2])/2,(eb[1]+eb[3])/2];shift=[bc[0]-dc[0],bc[1]-dc[1]];L=[];for(let i=0;i<X.length;i++){const x=X[i]+shift[0],y=Y[i]+shift[1];if(x>=cut[0]&&x<=cut[2]&&y>=cut[1]&&y<=cut[3])L.push([x,y,Z[i],i])}
  note+='Lokale Koordinaten ohne Bezug: Mitte der Daten auf das Gebäude gelegt. '}
 const nCut=L.length;if(nCut<3)throw new Error('Im Ausschnitt um Parzelle/Gebäude liegen keine Punkte.');
 // Ausdünnen: Raster, Mittelwert je Zelle (gleiche Punkte fallen dabei zusammen)
 const lb=bbox(L.map(q=>q[0]),L.map(q=>q[1])),A=Math.max(1,(lb[2]-lb[0])*(lb[3]-lb[1]));let s=nCut>LIMIT?Math.sqrt(A/LIMIT):0.02,P;
 for(let it=0;it<12;it++){const M=new Map();for(const q of L){const k=Math.floor((q[0]-lb[0])/s)+'|'+Math.floor((q[1]-lb[1])/s);let m=M.get(k);if(!m)M.set(k,m=[0,0,0,0,q[3]]);m[0]+=q[0];m[1]+=q[1];m[2]+=q[2];m[3]++}
  P=[...M.values()].map(m=>[m[0]/m[3],m[1]/m[3],m[2]/m[3],m[3]===1?m[4]:-1]);/* mod:import2 4. Wert = Index des Originalpunkts */if(P.length<=LIMIT*1.05)break;s*=1.15}
 // Raster leicht entzerren (gleichmässige Gitter sind für die Triangulation entartet), ±1 mm
 const IX=P.map(q=>q[3]);// mod:import2
 P=P.map((q,i)=>[+(q[0]+((i*7919)%97/97-.5)*.002).toFixed(3),+(q[1]+((i*104729)%89/89-.5)*.002).toFixed(3),+q[2].toFixed(3)]);
 let weg=null;for(const f of C.HOOKS.dtmFilter||[]){const r=f(P,IX,R);if(r){P=r.P;if(r.IX)IX.splice(0,IX.length,...r.IX);weg=r.txt;note+=r.txt+' '}}// mod:zoomhoehe Gebäude/Mauern/Ausreisser weg
 // Höhe am Gebäude (Vorschlag für ±0.00): Mittel der nächsten Punkte, gewichtet
 const nn=P.map(q=>[Math.hypot(q[0]-bc[0],q[1]-bc[1]),q[2]]).sort((a,b)=>a[0]-b[0]).slice(0,6);let sw=0,sh=0;for(const [d,z] of nn){const w=1/Math.max(d,.01)**2;sw+=w;sh+=w*z}
 return{P,n0,nCut,s:nCut>LIMIT?s:0,sys,lv,o,neuO,note,ext:[eb[2]-eb[0],eb[3]-eb[1]],zr:[zs[0],zs[2]],hBau:sh/sw,cut:!!cut,fmt:R.fmt,shift,IX/* mod:import2 */,weg/* mod:zoomhoehe */}}

/* ---------- Dialog ---------- */
let box=null,CUR=null;
function dlg(h){if(!box){box=document.createElement('div');box.id='dtmx';document.body.appendChild(box);const st=document.createElement('style');
  st.textContent=`#dtmx{position:fixed;inset:0;background:#0004;display:none;align-items:center;justify-content:center;z-index:60}#dtmx>div{background:#fff;border-radius:14px;box-shadow:0 10px 40px #0003;padding:16px 18px;max-width:560px;width:92vw;max-height:88vh;overflow:auto;font-size:13px}
#dtmx h3{margin:0 0 6px;font-size:16px}#dtmx table{border-collapse:collapse;margin:6px 0}#dtmx td{padding:2px 8px 2px 0;vertical-align:top}#dtmx td:first-child{color:#555}#dtmx label{display:block;margin:6px 0}
#dtmx input[type=number]{width:96px}#dtmx .btns{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}#dtmx .go{background:var(--akzent,#1f4e79);color:#fff;border-color:var(--akzent,#1f4e79)}#dtmx .warn{color:#b3261e}#dtmx .sub{color:#555;font-size:12px}`;
  document.head.appendChild(st);box.addEventListener('click',klick)}
 box.innerHTML=`<div>${h}</div>`;box.style.display='flex'}
const zu=()=>{if(box)box.style.display='none'};
function eingabe(){let i=$('#dtmfile');if(!i){i=document.createElement('input');i.type='file';i.id='dtmfile';i.accept='.xyz,.txt,.csv,.asc,.dxf,.tif,.tiff,.xml,.landxml,.dwg';/* mod:import2 */i.style.display='none';document.body.appendChild(i);
  i.addEventListener('change',()=>{const f=i.files&&i.files[0];i.value='';if(f)oeffnen(f)})}return i}
function waehlen(){eingabe().click()}
async function oeffnen(file){C.say('Lese DTM «'+esc(file.name)+'» …');dlg(`<h3>DTM laden</h3><p>Lese «${esc(file.name)}» (${(file.size/1048576).toFixed(1)} MB) …</p>`);
 await new Promise(r=>setTimeout(r,20));
 try{const fx=(C.DTMFMT||[]).find(f=>f.datei&&f.test(file.name,''));const R=fx?await fx.datei(file):lesen(await file.text(),file.name);CUR=Object.assign(vorbereiten(R),{name:file.name,R});vorschau()}// mod:import2 R (Dreiecke), DWG
 catch(e){CUR=null;dlg(`<h3>DTM laden</h3><p class="warn">${esc(e&&e.message||e)}</p><div class="btns"><button class="ib" data-dtm="zu">Schliessen</button></div>`);C.say('DTM: '+esc(e&&e.message||e))}}
function vorschau(){const X=CUR,g=GEL().G(),def=Math.abs(g.ref-452.30)<1e-6,ref=def?X.hBau:g.ref;
 const rows=[['Datei',esc(X.name)+' · '+esc(X.fmt)],['Punkte',X.n0.toLocaleString('de-CH')+' gelesen'+(X.cut?', '+X.nCut.toLocaleString('de-CH')+' im Ausschnitt (Parzelle/Gebäude + '+RAND+' m)':'')+', übernommen '+X.P.length.toLocaleString('de-CH')+(X.s?' (ausgedünnt, Raster ≈ '+f1(X.s)+' m)':'')],
  ['Ausdehnung',f1(X.ext[0])+' × '+f1(X.ext[1])+' m'],['Höhen',f2(X.zr[0])+' – '+f2(X.zr[1])+' m ü. M.'],['Lage',X.sys+(X.lv?(X.neuO?' · Projektnullpunkt neu: Mitte der Daten = Mitte Gebäude':' · auf den Projektnullpunkt (Gelände-Ursprung) bezogen'):' · Koordinaten in Metern wie das Modell')]];
 dlg(`<h3>DTM laden → Terrain</h3><table>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>${X.note?`<p class="sub">${esc(X.note)}</p>`:''}
 <label>Übernehmen als <select data-dtm="kind">${Object.entries(TN).map(([k,t])=>`<option value="${k}"${k==='gew'?' selected':''}>${t}</option>`).join('')}</select></label>
 <label>±0.00 = OK FB EG <input data-dtm="ref" type="number" step="0.01" value="${f2(ref)}"> m ü. M. <button class="ib" data-dtm="vor" title="Terrainhöhe am Gebäude als ±0.00">Terrain am Gebäude ${f2(X.hBau)}</button></label>
 <p class="sub">${def?'Vorschlag = Terrainhöhe am Gebäude. Meist liegt OK FB EG etwas darüber (z. B. +0.15 bis +0.30).':'Bisheriger Bezug des Projekts bleibt, ausser du änderst ihn.'}</p>
 <label><input type="checkbox" data-dtm="hl" checked> Höhenlinien alle 1 m im Grundriss (fein grau)</label>
 <p class="sub">Bestehende Punkte dieser Terrainart werden ersetzt. Fassaden und Schnitte zeigen danach die Terrainlinie aus dem DTM, das 3D die Geländefläche.</p>
 <div class="btns"><button class="ib go" data-dtm="ok">Übernehmen</button><button class="ib" data-dtm="zu">Abbrechen</button></div>`)}
function klick(e){const b=e.target.closest('[data-dtm]');if(!b){if(e.target===box)zu();return}const a=b.dataset.dtm;
 if(a==='zu')return zu();if(a==='vor'){const i=box.querySelector('[data-dtm="ref"]');if(i&&CUR)i.value=f2(CUR.hBau);return}
 if(a==='ok'){const k=box.querySelector('[data-dtm="kind"]').value,r=parseFloat(box.querySelector('[data-dtm="ref"]').value),hl=box.querySelector('[data-dtm="hl"]').checked;zu();C.say(uebernehmen(CUR,{kind:k,ref:r,hl}))}}
function uebernehmen(X,{kind='gew',ref,hl=true}={}){if(!X)return'Kein DTM gelesen.';const g=GEL().G();
 if(X.lv&&X.neuO&&!g.o)g.o=X.o;
 g.tp[kind]=X.P.map(q=>q.slice());if(isFinite(ref))g.ref=Math.round(ref*100)/100;
 for(const f of C.HOOKS.dtmUebernehmen||[])f(X,g,kind);// mod:import2 (Dreiecke aus LandXML)
 g.dtm={name:X.name,fmt:X.fmt,kind,n0:X.n0,n:X.P.length,ext:X.ext,zr:X.zr,sys:X.sys,hl:!!hl,am:new Date().toISOString().slice(0,10)};
 C.commit();
 return'DTM übernommen als '+TN[kind]+': '+X.P.length.toLocaleString('de-CH')+' Punkte (von '+X.n0.toLocaleString('de-CH')+'), Ausdehnung '+f1(X.ext[0])+' × '+f1(X.ext[1])+' m, Höhen '+f2(X.zr[0])+'–'+f2(X.zr[1])+' m ü. M., ±0.00 = '+f2(g.ref)+'. Fassade, Schnitt und 3D zeigen das Terrain.'+(X.weg?' '+X.weg:'')/* mod:zoomhoehe */}
// ohne Datei (Befehl, KI, Test): Text direkt
function ausText(text,name,opt){const R=lesen(text,name||'dtm.xyz');return uebernehmen(Object.assign(vorbereiten(R),{name:name||'dtm.xyz',R}),opt)}// mod:import2 R

/* ---------- Höhenlinien im Grundriss (Erdgeschoss), unter den Bauteilen ---------- */
function hlKind(){const g=GEL().G(),d=g.dtm;if(!d||!d.hl)return null;for(const k of ['neu','gew','urs'])if((g.tp[k]||[]).length>2)return k;return null}
function grundLv(){const L=C.M.levels;let b=L[0];for(const l of L)if(Math.abs(l.z)<Math.abs(b.z))b=l;return b&&b.id}
let HLC=null;
function hoehenlinien(lv){if(C.viewMode!=='plan'||lv!==grundLv())return'';const k=hlKind();if(!k)return'';const t=GEL().tinOf(k),P=t.P,g=GEL().G();if(!t.T.length)return'';
 // Linien in Metern zwischenspeichern, nur Bildschirm neu rechnen
 const H=GEL().footHull(),UM=GEL().umriss?GEL().umriss():null,IN=UM?(q=>GEL().inUmriss(q,UM)):C.huelleIn?q=>C.huelleIn(q):null,key=t.key+'|'+H.map(q=>q.join(',')).join(';')+'|'+(UM?JSON.stringify(UM).length+':'+JSON.stringify(UM).slice(0,80):'r')+(C.zoomhoehe?'|'+C.zoomhoehe.fuesse().length+':'+C.VER:'')/* mod:zoomhoehe */;
 if(!HLC||HLC.key!==key){const seg=[],lab=[];let z0=1e9,z1=-1e9;for(const q of P){z0=Math.min(z0,q[2]);z1=Math.max(z1,q[2])}
  const inH=q=>IN?IN(q):(H.length>2&&inPoly(q,H));
  for(let L=Math.ceil(z0);L<=z1;L+=1){let best=null;for(const l of GEL().hlKetten(t,L))for(let ii=0;ii<l.length-1;ii++){const c=[l[ii],l[ii+1]];/* verkettet und gerundet wie in der Situation */
    for(const [c0,c1] of (C.zhClip?C.zhClip(c[0],c[1]):[c])){/* mod:zoomhoehe an Fassaden abschneiden */const m=[(c0[0]+c1[0])/2,(c0[1]+c1[1])/2];if(!C.zhClip&&inH(m))continue;seg.push([c0,c1,L%5===0]);const l=Math.hypot(c1[0]-c0[0],c1[1]-c0[1]);if(!best||l>best.l)best={l,m,L}}}
   if(best)lab.push(best)}
  HLC={key,seg,lab}}
 const W=C.W2S,fx=v=>v.toFixed(1);let d='',d5='';for(const [a,b,f] of HLC.seg){const A=W(a),B=W(b),s=`M${fx(A[0])} ${fx(A[1])}L${fx(B[0])} ${fx(B[1])}`;if(f)d5+=s;else d+=s}
 const fs=Math.max(8,C.T(1.6));
 return`<g data-dtmhl="1" pointer-events="none"><path d="${d}" fill="none" stroke="#9a9a9a" stroke-width="${C.lw(.1)}"/><path d="${d5}" fill="none" stroke="#7d7d7d" stroke-width="${C.lw(.18)}"/>`+
  HLC.lab.map(x=>{const q=W(x.m);return`<text x="${fx(q[0])}" y="${fx(q[1]-1.5)}" font-size="${fx(fs)}" font-family="${C.FONT}" fill="#7d7d7d" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="2">${x.L.toFixed(0)}</text>`}).join('')+'</g>'}
const inPoly=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};

/* ---------- Anmeldung ---------- */
C.HOOKS.planUnder.push(hoehenlinien);
if(C.RB)C.RB.extra.push(()=>({tab:'Einfügen',group:'Modelle',icon:'laden',label:'DTM laden',title:'Digitales Terrainmodell (swissALTI3D XYZ, CSV, ESRI-Grid .asc, DXF) laden → gewachsenes Terrain',run:waehlen}));
C.EINFUEGEN=(C.EINFUEGEN||[]).concat([{id:'imp:dtm',name:'DTM laden …',info:'Terrain aus swissALTI3D XYZ, CSV, .asc, DXF',run:waehlen}]);
// Knopf im Gelände-Bereich (Situation, rechte Spalte unten)
C.HOOKS.propsAdd.push(()=>{if(C.viewMode!=='sit')return'';const d=GEL().G().dtm;
 return`<div data-dtmbox="1"><p class="ttl" style="margin-top:10px">Geländemodell (DTM)</p><p class="sub">${d?esc('DTM: '+d.name+' · '+d.n+' Punkte · '+f2(d.zr[0])+'–'+f2(d.zr[1])+' m ü. M. · '+TN[d.kind]):'swissALTI3D XYZ, CSV, ESRI-Grid (.asc) oder DXF mit Höhen → Terrain'}</p><div class="btns"><button class="ib" data-dtmbtn="1">DTM laden</button>${d?`<button class="ib${d.hl?' on':''}" data-dtmhlb="1">Höhenlinien im Grundriss</button>`:''}</div></div>`});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dtmbtn],[data-dtmhlb]');if(!t)return;if(t.dataset.dtmbtn)return waehlen();const d=GEL().G().dtm;if(d){d.hl=!d.hl;C.commit();C.renderProps();C.say('Höhenlinien im Grundriss '+(d.hl?'ein':'aus')+'.')}});
C.HOOKS.commands.push(s=>{if(/^(dtm|dtm laden|terrain laden|terrainmodell( laden)?|geländemodell( laden)?|dgm( laden)?)$/.test(s)){setTimeout(waehlen,0);return'DTM-Datei wählen (swissALTI3D XYZ, CSV, .asc oder DXF) …'}
 if(/^höhenlinien (aus|ein|an)$/.test(s)){const d=GEL().G().dtm;if(!d)return'Noch kein DTM geladen.';d.hl=/ein|an/.test(s);C.commit();return'Höhenlinien im Grundriss '+(d.hl?'ein':'aus')+'.'}return null});
C.dtm={lesen,vorbereiten,uebernehmen,ausText,waehlen,oeffnen,get CUR(){return CUR}};
