// mod:geometer – Gelände und Höhen aus Geometer-Daten (Christian 16.12.2026: «Gelände und Höhen. Dort müsste ich sicher auch
// das DTM oder die Angaben vom Geometer einlesen.»; 13.12.: zwei Terrains, gewachsen heute und ursprünglich gewachsen ~1950,
// massgebend je nach BNO).
// Register «Gelände» › «Geometer-Daten»: Datei ziehen oder wählen → Vorschau (Punkte, Höhenkurven, Höhenbereich, Lage zur
// Parzelle) → übernehmen als «gewachsenes Terrain heute» oder «ursprünglich gewachsen», wahlweise massgebend.
// Formate: DXF (POINT, INSERT mit Z oder mit Kote als Text daneben, TEXT allein, LWPOLYLINE/POLYLINE mit Elevation, LINE,
// 3DFACE), LandXML (über mod:import2), Punktliste CSV/TXT (Nr E N H, Trenner ; , Tab Leerzeichen, LV95 oder lokal, auch Y X H),
// DWG über mod:import2 (libredwg), sonst Meldung. Lage, Ausschnitt, Ausdünnen und Übernahme: mod:dtm (C.dtm.vorbereiten /
// uebernehmen), TIN, Terrainlinien, Höhen nach IVHB: mod:gelaende. Hier zusätzlich: Koten m ü. M. an den Gebäudeecken im
// Grundriss (Erdgeschoss) und in der Fassade, Umschalten massgebend, Höhen nach BauV AG in der Leiste.
const C=window.CAD;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f2=v=>(+v).toFixed(2),f1=v=>(+v).toFixed(1),nf=v=>(+v).toLocaleString('de-CH');
const GEL=()=>C.GEL,G=()=>C.GEL.G();
const TK={gew:'gewachsenes Terrain heute',urs:'ursprünglich gewachsenes Terrain'};
const TKK={gew:'gewachsen heute',urs:'ursprünglich gewachsen'};

/* ---------- DXF ---------- */
const KOTE=/^[+]?(\d{3,4}(?:[.,]\d{1,3})?)$/;// Kote als Text, z. B. 451.23
function dxf(text){const L=text.split(/\r?\n/),X=[],Y=[],Z=[];const P=(x,y,z)=>{if(isFinite(x)&&isFinite(y)&&isFinite(z)&&z>200&&z<4800){X.push(x);Y.push(y);Z.push(z);return true}return false};
 const cnt={pkt:0,ins:0,txt:0,kurv:0,flaech:0,lin:0,ohne:0};const ohne=[],txt=[];let sec=null,ent=null,g=[],pl=null;
 const v=(k,d)=>{const r=g.find(q=>q[0]===k);return r?+r[1]:d},s=k=>{const r=g.find(q=>q[0]===k);return r?r[1]:''};
 const fin=()=>{if(!ent)return;const t=ent;
  if(t==='POINT'||t==='INSERT'){const x=v('10',NaN),y=v('20',NaN),z=v('30',0);if(z&&P(x,y,z))cnt[t==='POINT'?'pkt':'ins']++;else ohne.push([x,y])}
  else if(t==='TEXT'||t==='MTEXT'){const m=s('1').replace(/\\[A-Za-z][^;]*;|[{}]/g,'').trim().replace(/[’']/g,'').match(KOTE);if(m)txt.push([v('10',NaN),v('20',NaN),+m[1].replace(',','.'),Math.max(.2,v('40',.5))])}
  else if(t==='LWPOLYLINE'){const e=v('38',NaN),q=[];for(const [k,w] of g){if(k==='10')q.push([+w,NaN]);else if(k==='20'&&q.length)q[q.length-1][1]=+w}let ok=0;if(isFinite(e)&&e)for(const p of q)ok+=P(p[0],p[1],e)?1:0;if(ok)cnt.kurv++}
  else if(t==='POLYLINE')pl={e:v('30',0),n:0};
  else if(t==='VERTEX'&&pl){const fl=v('70',0);if(!(fl&128&&!(fl&64))){const z=v('30',0)||pl.e;if(z&&P(v('10',NaN),v('20',NaN),z))pl.n++}}
  else if(t==='SEQEND'&&pl){if(pl.n)cnt.kurv++;pl=null}
  else if(t==='LINE'){const a=P(v('10',NaN),v('20',NaN),v('30',0)),b=P(v('11',NaN),v('21',NaN),v('31',0));if(a||b)cnt.lin++}
  else if(t==='3DFACE'){const seen=new Set();let ok=0;for(const d of [0,1,2,3]){const x=v(String(10+d),NaN),y=v(String(20+d),NaN),k=x+','+y;if(!seen.has(k)){seen.add(k);ok+=P(x,y,v(String(30+d),0))?1:0}}if(ok)cnt.flaech++}};
 for(let i=0;i+1<L.length;i+=2){const c=L[i].trim(),w=L[i+1].trim();
  if(c==='0'){fin();ent=null;g=[];if(w==='SECTION'){sec='?';continue}if(w==='ENDSEC'){sec=null;continue}if(w==='EOF')break;if(sec==='ENTITIES')ent=w;continue}
  if(sec==='?'&&c==='2'){sec=w.toUpperCase();continue}
  if(ent)g.push([c,w])}
 fin();
 // Koten als Text: zum nächsten Punkt ohne Höhe (bis 6 Texthöhen bzw. 3 m), sonst am Textort
 const used=new Set();for(const [x,y,z,h] of txt){let best=-1,bd=Math.min(3,h*6);ohne.forEach((q,k)=>{if(used.has(k))return;const d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;best=k}});
  if(best>=0){used.add(best);P(ohne[best][0],ohne[best][1],z)}else P(x,y,z);cnt.txt++}
 cnt.ohne=ohne.length-used.size;
 const nPts=cnt.pkt+cnt.ins+cnt.txt,parts=[];if(cnt.pkt)parts.push(cnt.pkt+' Punkte');if(cnt.ins)parts.push(cnt.ins+' Blöcke mit Höhe');if(cnt.txt)parts.push(cnt.txt+' Koten als Text');if(cnt.kurv)parts.push(cnt.kurv+' Höhenkurven');if(cnt.lin)parts.push(cnt.lin+' Linien');if(cnt.flaech)parts.push(cnt.flaech+' 3D-Flächen');
 if(X.length<3)throw new Error('In der DXF stehen keine Höhen (Punkte mit Z, Koten als Text, Höhenkurven mit Elevation oder 3D-Flächen).'+(cnt.ohne?' '+cnt.ohne+' Punkte ohne Höhe.':''));
 return{X,Y,Z,fmt:'DXF ('+parts.join(', ')+')',nPts,nKurv:cnt.kurv+cnt.lin,nFl:cnt.flaech,ohne:cnt.ohne}}

/* ---------- Punktliste CSV/TXT ---------- */
function liste(text){const X=[],Y=[],Z=[];let sep=null,dec=null,map=null,skip=0;
 for(const raw of text.split(/\r?\n/)){const l=raw.trim();if(!l||l[0]==='#'||l.startsWith('//'))continue;
  if(sep===null){sep=l.includes(';')?';':l.includes('\t')?'\t':/\d,\d+\s*,/.test(l)||/[^\d\s],|,[^\d\s]/.test(l)||(l.match(/,/g)||[]).length>=2?',':'ws'}
  if(dec===null&&/\d/.test(l))dec=(sep===';'||sep==='\t'||sep==='ws')&&/\d,\d/.test(l)&&!/\d\.\d/.test(l);
  const tok=(sep==='ws'?l.split(/\s+/):l.split(sep)).map(t=>t.trim().replace(/^"|"$/g,''));
  const num=t=>{t=t.replace(/[’'\s]/g,'');if(dec)t=t.replace(',','.');return /^[-+]?\d+(\.\d+)?$/.test(t)?+t:NaN};const vals=tok.map(num);
  if(vals.filter(isFinite).length<3){if(!X.length&&!map){const nm=tok.map(t=>t.toLowerCase());const f=re=>nm.findIndex(x=>re.test(x));
    let ie=f(/^(e|ost|east|easting|rechts|rechtswert|e_lv95|lv95_e)$/),in_=f(/^(n|nord|north|northing|hoch|hochwert|n_lv95|lv95_n)$/);const iz=f(/^(h|z|höhe|hoehe|height|kote|elev|elevation|alt)$/);
    if(ie<0&&in_<0){ie=f(/^y$/);in_=f(/^x$/)}// Schweizer Vermessung: Y = Ost, X = Nord
    if(ie>=0&&in_>=0&&iz>=0)map=[ie,in_,iz]}skip++;continue}
  let e,n,h;if(map){e=vals[map[0]];n=vals[map[1]];h=vals[map[2]]}
  else{const w=vals.map((x,i)=>[x,i]).filter(q=>isFinite(q[0]));const nr=w.length>=4&&w[0][1]===0&&Number.isInteger(w[0][0])&&!/[.,]/.test(tok[0]);const o=nr?1:0;e=w[o][0];n=w[o+1][0];h=w[o+2][0]}
  if(isFinite(e)&&isFinite(n)&&isFinite(h)&&h>200&&h<4800){X.push(e);Y.push(n);Z.push(h)}else skip++}
 if(X.length<3)throw new Error('In der Punktliste stehen keine Höhenpunkte (je Zeile Nr E N H oder E N H).');
 return{X,Y,Z,fmt:'Punktliste ('+(sep==='ws'?'Leerzeichen':sep==='\t'?'Tab':sep)+(dec?', Dezimalkomma':'')+')',nPts:X.length,nKurv:0,skip}}

/* ---------- Datei lesen ---------- */
async function lesen(file){const name=file.name||'',ext=name.toLowerCase().split('.').pop();
 if(ext==='dwg'){const fx=(C.DTMFMT||[]).find(f=>f.datei&&f.test(name,''));if(!fx)throw new Error('DWG bitte als DXF speichern und die DXF-Datei laden.');
  try{const R=await fx.datei(file);R.nPts=R.X.length;R.nKurv=0;return R}catch(e){throw new Error((e&&e.message)||'DWG bitte als DXF speichern.')}}
 const t=await file.text();
 if(ext==='dxf'||/^\s*0\s*\r?\n\s*SECTION/.test(t.slice(0,200))){const R=dxf(t);return R}
 if(/^(xml|landxml)$/.test(ext)||/<LandXML/i.test(t.slice(0,800))){const R=C.dtm.lesen(t,name.endsWith('.xml')||name.endsWith('.landxml')?name:name+'.xml');const m=R.fmt.match(/(\d+) Höhenlinie/),b=R.fmt.match(/(\d+) Bruchkante/);R.nPts=R.X.length;R.nKurv=(m?+m[1]:0)+(b?+b[1]:0);R.nFl=R.F?R.F.length:0;return R}
 if(/^(tif|tiff|asc|xyz)$/.test(ext)){const R=C.dtm.lesen(t,name);R.nPts=R.X.length;R.nKurv=0;return R}
 return liste(t)}

/* ---------- Vorschau ---------- */
let box=null,CUR=null,MSG='';
function css(){if($('#geoxcss'))return;const st=document.createElement('style');st.id='geoxcss';
 st.textContent=`#geox{position:fixed;inset:0;background:#0004;display:none;align-items:center;justify-content:center;z-index:60}#geox>div{background:#fff;border-radius:14px;box-shadow:0 10px 40px #0003;padding:16px 18px;max-width:620px;width:94vw;max-height:90vh;overflow:auto;font-size:13px}
#geox h3{margin:0 0 6px;font-size:16px}#geox table{border-collapse:collapse;margin:6px 0}#geox td{padding:2px 10px 2px 0;vertical-align:top}#geox td:first-child{color:#555;white-space:nowrap}#geox label{display:block;margin:5px 0}
#geox .zone{border:2px dashed #b9c4d0;border-radius:10px;padding:16px;text-align:center;color:#555;margin:8px 0;background:#f8fafc}#geox .zone.on{border-color:#0a84ff;background:#eef5ff}
#geox .btns{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#geox .go{background:var(--akzent,#1f4e79);color:#fff;border-color:var(--akzent,#1f4e79)}#geox .warn{color:#b3261e}#geox .sub{color:#555;font-size:12px}
#geox svg{border:1px solid #e3e6ea;border-radius:8px;background:#fbfbf8;display:block;margin:6px 0}#geox .ter{display:flex;justify-content:space-between;gap:8px;align-items:center;border-top:1px solid #eee;padding:5px 0}`;document.head.appendChild(st)}
function dlg(h){css();if(!box){box=document.createElement('div');box.id='geox';document.body.appendChild(box);box.addEventListener('click',klick);
  box.addEventListener('change',e=>{if(e.target.id==='geofile'){const f=e.target.files&&e.target.files[0];e.target.value='';if(f)oeffnen(f)}});
  box.addEventListener('dragover',e=>{if(e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files')){e.preventDefault();const z=box.querySelector('.zone');if(z)z.classList.add('on')}});
  box.addEventListener('dragleave',()=>{const z=box.querySelector('.zone');if(z)z.classList.remove('on')});
  box.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)oeffnen(f)})}
 box.innerHTML=`<div>${h}</div>`;box.style.display='flex'}
const zu=()=>{if(box)box.style.display='none'};
const offen=()=>!!box&&box.style.display==='flex';
function terrListe(){const g=G(),im=g.geoImp||{};const ks=['gew','urs'].filter(k=>(g.tp[k]||[]).length);if(!ks.length)return'<p class="sub">Noch kein Terrain im Modell.</p>';
 return ks.map(k=>{const i=im[k]||(g.dtm&&g.dtm.kind===k?g.dtm:null),zs=g.tp[k].map(q=>q[2]);return`<div class="ter" data-geoter="${k}"><label style="margin:0"><input type="radio" name="geomass" data-geom="${k}" ${massK()===k?'checked':''}> <b>${TK[k]}</b> <span class="sub">${g.tp[k].length} Punkte, ${f2(Math.min(...zs))}–${f2(Math.max(...zs))} m ü. M.${i&&i.name?' · '+esc(i.name):''}</span></label><button class="ib" data-geo="weg:${k}" title="Dieses Terrain aus dem Modell entfernen">Entfernen</button></div>`}).join('')+`<p class="sub">Massgebend für Fassaden- und Gesamthöhe (BauV AG, IVHB) ist das gewählte Terrain – je nach BNO das heutige oder das ursprünglich gewachsene.</p>`}
function start(){CUR=null;dlg(`<h3>Geometer-Daten → Terrain</h3><p class="sub">Höhenpunkte und Höhenkurven vom Geometer: DXF, LandXML, Punktliste (CSV/TXT: Nr E N H), DWG. LV95 oder lokal.</p>
 <div class="zone">Datei hierher ziehen<br><label class="ib" style="display:inline-block;margin-top:8px;cursor:pointer">Datei wählen …<input id="geofile" type="file" accept=".dxf,.dwg,.xml,.landxml,.csv,.txt,.xyz,.pts" style="position:absolute;width:1px;height:1px;opacity:0"></label></div>
 ${MSG?`<p class="warn">${esc(MSG)}</p>`:''}<p class="ttl" style="margin:10px 0 2px"><b>Terrains im Modell</b></p>${terrListe()}<div class="btns"><button class="ib" data-geo="zu">Schliessen</button></div>`);MSG=''}
async function oeffnen(file){dlg(`<h3>Geometer-Daten</h3><p>Lese «${esc(file.name)}» …</p>`);await new Promise(r=>setTimeout(r,20));
 try{const R=await lesen(file);const X=C.dtm.vorbereiten(R);CUR=Object.assign(X,{name:file.name,R});vorschau()}
 catch(e){CUR=null;MSG=(e&&e.message)||String(e);C.say('Geometer-Daten: '+esc(MSG));start()}}
function lage(X){const g=G(),P=X.P,par=g.parz,H=GEL().footHull();const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),b=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
 const inB=q=>q[0]>=b[0]-.01&&q[0]<=b[2]+.01&&q[1]>=b[1]-.01&&q[1]<=b[3]+.01;const t=[];
 if(H.length)t.push(H.every(inB)?'Gebäude liegt im Datenbereich':'<span class="warn">Gebäude liegt nicht ganz im Datenbereich (Terrain dort geschätzt)</span>');
 if(par.length>2){const n=par.filter(inB).length;t.push(n===par.length?'Parzelle ganz abgedeckt':n?`Parzelle teilweise abgedeckt (${n} von ${par.length} Ecken)`:'<span class="warn">Parzelle ausserhalb der Daten</span>')}else t.push('noch keine Parzelle');
 return{t:t.join(' · '),b}}
function mini(X,b){const g=G(),H=GEL().footHull(),par=g.parz,all=[...X.P,...par,...H],xs=all.map(q=>q[0]),ys=all.map(q=>q[1]),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys);
 const W=560,Hh=200,s=Math.min((W-20)/((x1-x0)||1),(Hh-20)/((y1-y0)||1)),ox=(W-(x1-x0)*s)/2,oy=(Hh-(y1-y0)*s)/2,M=q=>[(ox+(q[0]-x0)*s).toFixed(1),(Hh-oy-(q[1]-y0)*s).toFixed(1)];
 const z0=X.zr[0],z1=X.zr[1]||z0+1,col=z=>{const t=Math.max(0,Math.min(1,(z-z0)/((z1-z0)||1)));return`hsl(${(200-170*t).toFixed(0)} 55% 45%)`};
 const st=Math.max(1,Math.ceil(X.P.length/1500));let o='';for(let i=0;i<X.P.length;i+=st){const q=M(X.P[i]);o+=`<circle cx="${q[0]}" cy="${q[1]}" r="1.6" fill="${col(X.P[i][2])}"/>`}
 if(par.length>2)o+=`<polygon points="${par.map(q=>M(q).join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="1.4"/>`;
 if(H.length)o+=`<polygon points="${H.map(q=>M(q).join(',')).join(' ')}" fill="#e10600" fill-opacity=".75" stroke="#111" stroke-width=".8"/>`;
 return`<svg data-geomini="1" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}">${o}<text x="8" y="${Hh-8}" font-size="10" fill="#555">${f2(z0)}</text><text x="${W-8}" y="${Hh-8}" font-size="10" fill="#555" text-anchor="end">${f2(z1)} m ü. M.</text></svg>`}
function vorschau(){const X=CUR,g=G(),R=X.R,def=Math.abs(g.ref-452.30)<1e-6,has=k=>(g.tp[k]||[]).length>0,kind=has('gew')&&!has('urs')?'urs':'gew';const L=lage(X);
 const rows=[['Datei',esc(X.name)+' · '+esc(X.fmt)],['Höhenpunkte',`<b data-geon="${R.nPts||X.n0}">${nf(R.nPts||X.n0)}</b>`+(R.nKurv?` · Höhenkurven <b data-geok="${R.nKurv}">${nf(R.nKurv)}</b>`:'')+(R.nFl?` · ${nf(R.nFl)} Dreiecke/Flächen`:'')+(R.ohne?` · <span class="warn">${R.ohne} Punkte ohne Höhe</span>`:'')],
  ['Übernommen',nf(X.P.length)+' Punkte'+(X.cut&&X.nCut<X.n0?' (Ausschnitt Parzelle/Gebäude + 30 m)':'')+(X.s?', ausgedünnt ≈ '+f1(X.s)+' m':'')],['Höhenbereich',`<b data-geoz="1">${f2(X.zr[0])} – ${f2(X.zr[1])}</b> m ü. M.`],
  ['Lage',esc(X.sys)+(X.lv?(X.neuO?' · Projektnullpunkt neu: Mitte der Daten = Mitte Gebäude':' · über den Projektnullpunkt (LV95)'):'')+'<br>'+L.t]];
 dlg(`<h3>Geometer-Daten → Terrain</h3><table>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>${X.note?`<p class="sub">${esc(X.note)}</p>`:''}${mini(X,L.b)}
 <p style="margin:8px 0 2px"><b>Übernehmen als</b></p><label><input type="radio" name="geokind" value="gew" ${kind==='gew'?'checked':''}> gewachsenes Terrain heute</label><label><input type="radio" name="geokind" value="urs" ${kind==='urs'?'checked':''}> ursprünglich gewachsenes Terrain (z. B. Geometer ~1950)</label>
 <label><input type="checkbox" data-geo-mass ${!has('gew')&&!has('urs')?'checked':''}> massgebend für die Höhen (BNO)</label>
 <label>±0.00 = OK FB EG <input data-geo-ref type="number" step="0.01" style="width:96px" value="${f2(def?Math.round((X.hBau+0.15)*100)/100:g.ref)}"> m ü. M. <span class="sub">${def?'Vorschlag: Terrain am Gebäude '+f2(X.hBau)+' + 0.15':'bisheriger Bezug'}</span></label>
 <label><input type="checkbox" data-geo-hl checked> Höhenkurven im Grundriss (fein grau)</label>
 <p class="sub">Ein bestehendes Terrain derselben Art wird ersetzt.</p>
 <div class="btns"><button class="ib go" data-geo="ok">Übernehmen</button><button class="ib" data-geo="neu">Andere Datei</button><button class="ib" data-geo="zu">Abbrechen</button></div>`)}
function klick(e){const b=e.target.closest('[data-geo],[data-geom]');if(!b){if(e.target===box)zu();return}
 if(b.dataset.geom){massSetzen(b.dataset.geom);return}const a=b.dataset.geo;
 if(a==='zu')return zu();if(a==='neu')return start();
 if(a.startsWith('weg:')){const k=a.slice(4),g=G();g.tp[k]=[];if(g.geoImp)delete g.geoImp[k];if(g.tri&&g.tri.kind===k)delete g.tri;if(g.dtm&&g.dtm.kind===k)delete g.dtm;C.commit();C.say(TK[k]+' entfernt.');return start()}
 if(a==='ok'){const k=box.querySelector('[name="geokind"]:checked').value,ref=parseFloat(box.querySelector('[data-geo-ref]').value),m=box.querySelector('[data-geo-mass]').checked,hl=box.querySelector('[data-geo-hl]').checked;zu();C.say(uebernehmen(CUR,{kind:k,ref,mass:m,hl}))}}
function uebernehmen(X,{kind='gew',ref,mass=false,hl=true}={}){if(!X)return'Keine Geometer-Daten gelesen.';
 const keep=G().dtm&&G().dtm.kind!==kind?{...G().dtm}:null;
 C.dtm.uebernehmen(X,{kind,ref,hl});const g=G();g.geoImp=g.geoImp||{};const R=X.R||{};
 g.geoImp[kind]={name:X.name,fmt:X.fmt,n0:X.n0,n:X.P.length,pts:R.nPts||X.n0,kurv:R.nKurv||0,zr:X.zr,sys:X.sys,am:new Date().toISOString().slice(0,10)};
 if(keep)g.dtm.hl=keep.hl||hl;// Höhenkurven bleiben eingeschaltet, wenn das erste Terrain sie hatte
 if(mass||!(g.tp[g.mass]||[]).length)g.mass=kind;if(g.geoKoten===undefined)g.geoKoten=true;
 C.commit();if(C.undoS&&C.undoS.length)C.undoS.pop();// ein Rückgängig-Schritt für den ganzen Import (mod:dtm hat schon einmal gespeichert)
 const h=GEL().hoehen();
 return TK[kind]+' übernommen: '+nf(X.P.length)+' Punkte, '+f2(X.zr[0])+'–'+f2(X.zr[1])+' m ü. M.'+(g.mass===kind?' (massgebend)':'')+'.'+(h&&h.fh?' Fassadenhöhe '+C.fm(h.fh.h)+' m, Gesamthöhe '+C.fm(h.gh.h)+' m ab '+TK[h.src]+'.':'')}
function massK(){const g=G(),has=k=>(g.tp[k]||[]).length>0;return g.mass==='urs'&&has('urs')?'urs':has('gew')?'gew':has('urs')?'urs':null}
function massSetzen(k){const g=G();if(!(g.tp[k]||[]).length)return C.say('Es gibt noch kein '+TK[k]+'.');g.mass=k;C.commit();if(offen()&&!CUR)start();const h=GEL().hoehen();C.say('Massgebend: '+TK[k]+'.'+(h&&h.fh?' Fassadenhöhe '+C.fm(h.fh.h)+' m, Gesamthöhe '+C.fm(h.gh.h)+' m (BauV AG, IVHB).':''))}
function massUm(){const g=G(),has=k=>(g.tp[k]||[]).length>0;if(!(has('gew')&&has('urs')))return C.say(has('gew')||has('urs')?'Massgebend ist das '+TK[has('gew')?'gew':'urs']+': davon werden Fassaden- und Gesamthöhe gemessen. Zum Umschalten braucht es auch das '+TK[has('gew')?'urs':'gew']+' (Register Gelände › Geometer-Daten).':'Noch kein Gelände – aus der Adresse laden (Register Gelände › Umgebung laden) oder Geometer-Daten.');/* mod:umgebung */massSetzen(massK()==='urs'?'gew':'urs')}

/* ---------- Koten an den Gebäudeecken ---------- */
function terrK(){const g=G();if(g.geoKoten===false)return null;return massK()}
function grundLv(){const L=C.M.levels;let b=L[0];for(const l of L)if(Math.abs(l.z)<Math.abs(b.z))b=l;return b&&b.id}
// Hüllpunkte, die näher als 0.6 m beieinander liegen (Schichtenden an einer Ecke), zu einer Ecke zusammenfassen:
// Schnitt der beiden langen Kanten (Christian 22.12.2026: «T 443.33» zweimal an derselben Hausecke)
function eckZus(H){const n=H.length;if(n<4)return H;const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let s=0;for(let i=0;i<n;i++)if(d(H[i],H[(i+n-1)%n])>=.6){s=i;break}
 const R=[...H.slice(s),...H.slice(0,s)],G=[];for(const p of R){const g=G[G.length-1];if(g&&d(g[g.length-1],p)<.6)g.push(p);else G.push([p])}
 if(G.length>2&&d(G[G.length-1][G[G.length-1].length-1],G[0][0])<.6){G[0]=G.pop().concat(G[0])}if(G.length<3)return H;
 const X=(a1,a2,b1,b2)=>{const u=[a2[0]-a1[0],a2[1]-a1[1]],v=[b2[0]-b1[0],b2[1]-b1[1]],den=u[0]*v[1]-u[1]*v[0];if(Math.abs(den)<1e-9)return null;const t=((b1[0]-a1[0])*v[1]-(b1[1]-a1[1])*v[0])/den;return[a1[0]+u[0]*t,a1[1]+u[1]*t]};
 return G.map((g,i)=>{if(g.length===1)return g[0];const pv=G[(i+G.length-1)%G.length],nx=G[(i+1)%G.length];const q=X(pv[pv.length-1],g[0],g[g.length-1],nx[0]);
  return q&&d(q,g[0])<1.2?q:[g.reduce((s,p)=>s+p[0],0)/g.length,g.reduce((s,p)=>s+p[1],0)/g.length]})}
function ecken(){const H=eckZus(GEL().footHull());if(H.length<3)return[];const out=[];for(let i=0;i<H.length;i++){const a=H[(i+H.length-1)%H.length],p=H[i],b=H[(i+1)%H.length];
  const u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v);if(lu<.3||lv<.3)continue;if(Math.abs((u[0]*v[1]-u[1]*v[0])/(lu*lv))<.2)continue;// nur echte Ecken
  const n1=[u[1]/lu,-u[0]/lu],n2=[v[1]/lv,-v[0]/lv],d=[n1[0]+n2[0],n1[1]+n2[1]],ld=Math.hypot(...d)||1;out.push({p,d:[d[0]/ld,d[1]/ld]})}
 // Hülle gegen den Uhrzeigersinn → Normale (u.y,−u.x) zeigt nach aussen; sonst umkehren
 let A=0;for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length];A+=a[0]*b[1]-b[0]*a[1]}if(A<0)out.forEach(o=>{o.d=[-o.d[0],-o.d[1]]});return out}
function planKoten(lv){if(C.viewMode!=='plan'||lv!==grundLv())return'';const k=terrK();if(!k)return'';const g=G(),W=C.W2S,fs=Math.max(8,C.T(1.8)),r=Math.max(3,C.T(1));let o='';
 for(const e of ecken()){const z=GEL().hAt(k,e.p);if(z==null||!isFinite(z))continue;const off=C.T(3.2),q=W(e.p),s=[q[0]+e.d[0]*off,q[1]-e.d[1]*off];
  const left=e.d[0]<0,tx=s[0]+(left?-r*1.6:r*1.6),txt='T '+f2(z);
  o+=`<path d="M${q[0].toFixed(1)} ${q[1].toFixed(1)}L${s[0].toFixed(1)} ${s[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.13)}"/>`+
   `<path d="M${(s[0]-r).toFixed(1)} ${(s[1]-r*1.5).toFixed(1)}h${(2*r).toFixed(1)}l${(-r).toFixed(1)} ${(r*1.5).toFixed(1)}z" fill="none" stroke="#111" stroke-width="${C.lw(.18)}"/>`+
   `<text x="${tx.toFixed(1)}" y="${(s[1]-r*.3).toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="#111" text-anchor="${left?'end':'start'}" paint-order="stroke" stroke="#fff" stroke-width="2.5">${txt}</text>`}
 return o?`<g data-geokote="plan" pointer-events="none">${o}</g>`:''}
function elevKoten(D){if(C.viewMode!=='ansicht'||!D||!D.E||D.E.cut)return'';const k=terrK();if(!k)return'';const E=D.E,H=GEL().footHull();if(H.length<3)return'';
 const U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],V=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1];
 const us=H.map(U),u0=Math.min(...us),u1=Math.max(...us),pick=u=>H.filter(q=>Math.abs(U(q)-u)<.05).sort((a,b)=>V(a)-V(b))[0];
 const g=G(),fs=Math.max(9,C.T(1.8)),s=Math.max(4,C.T(1.2));let o='';
 for(const [u,side] of [[u0,-1],[u1,1]]){const p=pick(u);if(!p)continue;const z=GEL().hAt(k,p);if(z==null)continue;const c=C.W2S([u,z-g.ref]),x=c[0]+side*C.T(2.5);
  o+=`<path d="M${(x-s).toFixed(1)} ${(c[1]-s*1.5).toFixed(1)}h${(2*s).toFixed(1)}l${(-s).toFixed(1)} ${(s*1.5).toFixed(1)}z" fill="none" stroke="#111" stroke-width="${C.lw(.18)}"/>`+
   `<line x1="${(x-s*1.4).toFixed(1)}" y1="${c[1].toFixed(1)}" x2="${(x+s*1.4).toFixed(1)}" y2="${c[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.13)}"/>`+
   `<text x="${(x+side*s*1.6).toFixed(1)}" y="${(c[1]-s*1.9).toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" text-anchor="${side<0?'end':'start'}" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="2.5">${f2(z)}</text>`}
 return o?`<g data-geokote="ans" pointer-events="none">${o}</g>`:''}

/* ---------- Anmeldung ---------- */
C.HOOKS.planDraw.push(planKoten);C.HOOKS.elevDraw.push(elevKoten);
// Register «Gelände» braucht Platz in der Registerzeile: bei schmalem Fenster etwas enger
{const st=document.createElement('style');st.textContent='@media(max-width:1250px){.rbt>button[data-rbtab]{padding:5px 4px}}@media(max-width:1150px){.rbt>button[data-rbtab]{padding:5px 3px;font-size:11px}}';document.head.appendChild(st)}
const IGEO='<path d="M3 18l5-7 4 4 3-5 6 8z"/><circle cx="17" cy="6" r="2"/>';
if(C.RB){if(C.RB.groups)C.RB.groups['Gelände']=['Geometer','Terrain','Höhen'];
 C.RB.extra.push(()=>{const g=C.M&&C.M.gel,has=k=>!!(g&&g.tp&&(g.tp[k]||[]).length),mk=g?massK():null;return[
  {tab:'Gelände',group:'Geometer',icon:IGEO,label:'Geometer-Daten',title:'Höhenpunkte und Höhenkurven vom Geometer laden (DXF, LandXML, CSV/TXT, DWG) → gewachsenes oder ursprüngliches Terrain',run:start},
  {tab:'Gelände',group:'Geometer',icon:'laden',label:'DTM laden',title:'swissALTI3D XYZ, ESRI-Grid, DXF → Terrain',run:()=>C.dtm.waehlen()},
  {tab:'Gelände',group:'Terrain',icon:'<path d="M3 16c4-5 7 2 11-3s5-2 7-4M3 20h18"/>',label:mk==='urs'?'Massgebend: ursprünglich':'Massgebend: heute',title:(has('gew')||has('urs')?'':'Noch kein Gelände – Klick lädt es aus der Adresse. ')+'Ab welchem Terrain Fassaden- und Gesamthöhe gemessen werden (BauV AG, IVHB): «heute» = gewachsenes Terrain heute (swissALTI3D/Geometer), «ursprünglich» = vor früheren Aufschüttungen (Geometer). Klick schaltet um.',run:()=>{if(!has('gew')&&!has('urs')&&C.umgebung)return C.umgebung.ohneGelaende('Massgebend');massUm()}/* mod:umgebung */,on:()=>has('gew')&&has('urs')},
  {tab:'Gelände',group:'Terrain',icon:'<path d="M12 4l6 9H6z"/><path d="M4 17h16"/>',label:'Koten am Gebäude',title:(has('gew')||has('urs')?'':'Noch kein Gelände – Klick lädt es aus der Adresse. ')+'Terrainhöhe m ü. M. an jeder Gebäudeecke, automatisch aus dem Geländemodell (Grundriss EG und Fassaden). Klick: ein/aus',run:()=>{if(!has('gew')&&!has('urs')&&C.umgebung)return C.umgebung.ohneGelaende('Koten am Gebäude');const g=G();g.geoKoten=g.geoKoten===false;C.commit();C.say(g.geoKoten?'Koten am Gebäude ein: Terrainhöhe m ü. M. an jeder Gebäudeecke im Grundriss EG und in den Fassaden, aus dem Geländemodell.':'Koten am Gebäude aus.')}/* mod:umgebung */,on:()=>!!g&&g.geoKoten!==false&&(has('gew')||has('urs'))},
  {tab:'Gelände',group:'Terrain',icon:'<path d="M3 8c5-3 9 3 18 0M3 13c5-3 9 3 18 0M3 18c5-3 9 3 18 0"/>',label:'Höhenkurven',title:'Höhenkurven im Grundriss des Erdgeschosses ein/aus',run:()=>{const d=G().dtm;if(!d)return C.say('Noch kein Terrain geladen.');d.hl=!d.hl;C.commit();C.say('Höhenkurven im Grundriss '+(d.hl?'ein':'aus')+'.')},on:()=>!!(g&&g.dtm&&g.dtm.hl)},
  {tab:'Gelände',group:'Terrain',icon:'<path d="M3 19h18M5 19V9l7-5 7 5v10"/>',label:'Situation',title:'Situation 1:500 mit Parzelle, Höhenkurven und Grenzabständen',run:()=>GEL().openSit()},
  {tab:'Gelände',group:'Höhen',icon:'<path d="M6 20V4M3 7l3-3 3 3M3 17l3 3 3-3M12 20h9M12 4h9"/>',label:'Höhen BauV AG',title:'Fassaden- und Gesamthöhe nach BauV AG (IVHB) ab massgebendem Terrain',run:()=>C.say(hoehenText())}]})}
function hoehenText(){const h=GEL().hoehen();if(!h)return'Noch kein Gebäude.';const t=h.src?TK[h.src]:'Annahme Terrain −0.22 (noch kein Terrain)';return'Fassadenhöhe '+(h.fh?C.fm(h.fh.h):'–')+' m, Gesamthöhe '+(h.gh?C.fm(h.gh.h):'–')+' m (BauV AG, IVHB), gemessen ab '+t+'.'}
C.HOOKS.commands.push(s=>{if(/^(geometer|geometer-daten|geometerdaten|geometer laden)$/.test(s)){setTimeout(start,0);return'Geometer-Daten: Datei ziehen oder wählen …'}
 if(/^massgebend (heute|gewachsen)$/.test(s)){massSetzen('gew');return'Massgebend: '+TK.gew+'.'}if(/^massgebend (ursprünglich|urspr\.?|1950)$/.test(s)){massSetzen('urs');return'Massgebend: '+TK.urs+'.'}
 return null});
C.geometer={dxf,liste,lesen,oeffnen,start,uebernehmen,massSetzen,massUm,ecken,get CUR(){return CUR}};
