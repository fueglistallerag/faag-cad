// mod:umgebung – Echte Umgebung aus der Adresse (Christian 20.12.2026: «Wenn ich die Koordinaten oder die Adresse eingebe,
// müsste ich die Höhenlinien und das Geländemodell auch integrieren können, plus im Situationsplan müssten die ganzen Gebäude
// rundherum sein, plus im 3D alle Gebäude rundherum. Steht jetzt alles ein bisschen leer da.»).
// Sobald die Lage steht (Adresse, E/N von Hand, Link), holt BAUZENTRO von selbst bei api3.geo.admin.ch:
//  · Nachbarparzellen (ch.kantone.cadastralwebmap-farbe, Identify mit Rechteck) → g.nb (auto:true)
//  · Nachbargebäude: Grundriss aus swissBUILDINGS3D bzw. Gebäude der Landeskarte, Höhe aus den Attributen, sonst GWR
//    (ch.bfs.gebaeude_wohnungs_register: Geschosse × 3 m); ohne Grundriss ein Quadrat aus der Gebäudefläche des GWR → g.geb
//  · Strassen (swissTLM3D, Achse mit Breite aus der Objektart) → g.strL {p,b}
//  · Geländemodell swissALTI3D über profile.json (Zellmitten des 2-m-Rasters, höchstens 91 × 91) → g.tp.gew + g.dtm (auto) →
//    Höhenlinien in der Situation, Terrain in Schnitt/Fassade/3D, Koten an den Gebäudeecken (mod:geometer).
// Beim Laden der echten Parzelle setzt es das Gebäude mittig ins Baufeld, wenn es über der Grenze oder zu nah liegt (Rückgängig).
// Im Vorschaufenster von claude.ai sperrt der Browser geo.admin.ch → Hinweis mit Link auf die GitHub-Fassung.
const C=window.CAD;
const API='https://api3.geo.admin.ch/rest/services';
const RAND=40,RAND_DTM=30;
const G=()=>C.GEL.G();
const esc=s=>C.esc(String(s??''));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,s)=>[a[0]*s,a[1]*s],len=a=>Math.hypot(a[0],a[1]);
const cen=P=>{let x=0,y=0;P.forEach(p=>{x+=p[0];y+=p[1]});return P.length?[x/P.length,y/P.length]:[0,0]};
const inPoly=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const segD=(p,a,b)=>{const v=sub(b,a),L2=v[0]*v[0]+v[1]*v[1]||1e-9,t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/L2));return len(sub(p,add(a,mul(v,t))))};
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const toLV=p=>{const g=G();return g.o?add(g.o,RT(p,g.rot||0)):null};
const toLoc=E=>{const g=G();return RT(sub(E,g.o),-(g.rot||0))};
const f2=v=>(+v).toFixed(2);
const GH='https://fueglistallerag.github.io/faag-cad/';
const ST={busy:false,msg:'',key:null,tm:null,gesperrt:false,lauf:0};

/* ---------- Gebäude mittig ins Baufeld ---------- */
// Grösster Abstand aller Gebäudeecken zur Parzellengrenze (innen positiv). Grob 0.5 m, dann fein 0.1 m.
function mittig(force,ohneCommit){const g=G(),H=C.GEL.footHull(),P=g.parz;if(P.length<3||H.length<3)return'';
 const gr=C.GEL.grenz(),drin=H.every(v=>inPoly(v,P));if(!force&&drin&&gr.every(r=>r.ok))return'';
 const sd=q=>{let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,segD(q,P[i],P[(i+1)%P.length]));return inPoly(q,P)?d:-d};
 const score=t=>{let m=1e9;for(const v of H){const s=sd([v[0]+t[0],v[1]+t[1]]);if(s<m)m=s}return m};
 const c=cen(H),xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);let best=null;
 for(let x=Math.min(...xs);x<=Math.max(...xs);x+=0.5)for(let y=Math.min(...ys);y<=Math.max(...ys);y+=0.5){if(!inPoly([x,y],P))continue;const t=[x-c[0],y-c[1]],s=score(t);if(!best||s>best.s)best={t,s}}
 if(!best)return'';for(let k=0;k<2;k++){const st=k?0.05:0.1,b0=best.t;for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){const t=[b0[0]+i*st,b0[1]+j*st],s=score(t);if(s>best.s+1e-9)best={t,s}}}
 const T=best.t;if(len(T)<0.05)return'';C.GEL.siteMove(mul(T,-1));if(!ohneCommit)C.commit();
 return best.s>0?`Gebäude mittig ins Baufeld gesetzt (${f2(best.s)} m bis zur nächsten Grenze; Ctrl+Z: zurück).`:'Das Gebäude passt nicht ganz auf die Parzelle – so gut wie möglich gesetzt (Ctrl+Z: zurück).'}

/* ---------- Abfragen ---------- */
const getJ=url=>C.georef&&C.georef.getJ?C.georef.getJ(url):fetch(url).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
const idUrl=(layer,env)=>`${API}/all/MapServer/identify?geometry=${env.map(v=>v.toFixed(1)).join(',')}&geometryType=esriGeometryEnvelope&layers=all:${layer}&mapExtent=${env.map(v=>v.toFixed(1)).join(',')}&imageDisplay=1000,1000,96&tolerance=0&sr=2056&returnGeometry=true&geometryFormat=geojson&limit=200&lang=de`;
// nur Treffer der gefragten Ebene (eine Attrappe oder ein Proxy kann anderes liefern)
const res=(j,layer)=>((j&&j.results)||[]).filter(r=>!r.layerBodId||r.layerBodId===layer);
function rings(gm){if(!gm)return[];if(gm.type==='Polygon')return[gm.coordinates[0]];if(gm.type==='MultiPolygon')return gm.coordinates.map(p=>p[0]);if(gm.rings)return gm.rings.slice(0,1);return[]}
function lines(gm){if(!gm)return[];if(gm.type==='LineString')return[gm.coordinates];if(gm.type==='MultiLineString')return gm.coordinates;if(gm.paths)return gm.paths;return[]}
function punkt(gm){if(!gm)return null;if(gm.type==='Point')return gm.coordinates;if(gm.type==='MultiPoint')return gm.coordinates[0];if(gm.x!=null)return[gm.x,gm.y];return null}
const ring=r=>{let P=(r||[]).map(q=>[+q[0],+q[1]]).filter(q=>isFinite(q[0])&&isFinite(q[1]));if(P.length>3&&len(sub(P[0],P[P.length-1]))<1e-6)P.pop();return P.length>=3?P:null};
const attr=r=>r.attributes||r.properties||{};
function hoeheAus(a){for(const k of ['gesamthoehe','gebaeudehoehe','hoehe','height','total_height','h_tot']){const v=parseFloat(a[k]);if(isFinite(v)&&v>1.5&&v<200)return v}
 const top=parseFloat(a.dach_max??a.roof_max??a.z_max??a.h_max),bot=parseFloat(a.gelaendepunkt??a.terrain_min??a.dtm_min??a.z_min??a.h_min);if(isFinite(top)&&isFinite(bot)&&top-bot>1.5&&top-bot<200)return top-bot;return null}
function breite(a){const t=String(a.objektart??a.objektart_text??a.art??'');const m=t.match(/(\d+(?:[.,]\d+)?)\s*m\b/i);if(m)return Math.max(1.5,parseFloat(m[1].replace(',','.')));
 if(/autobahn/i.test(t))return 22;if(/autostrasse/i.test(t))return 14;if(/weg|pfad/i.test(t))return 2;if(/platz/i.test(t))return 0;return 5}
async function pool(items,n,fn){const out=new Array(items.length);let i=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(i<items.length){const k=i++;try{out[k]=await fn(items[k],k)}catch(e){out[k]=null}}}));return out}
// Ausschnitt in lokalen Metern: Parzelle + Gebäude, Rand r
function box(r){const g=G(),Q=[...g.parz,...C.GEL.footHull()];if(!Q.length)Q.push([0,0]);const xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]);return[Math.min(...xs)-r,Math.min(...ys)-r,Math.max(...xs)+r,Math.max(...ys)+r]}
function envLV(b){const C4=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(toLV),xs=C4.map(q=>q[0]),ys=C4.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}
// Lage, an der die Umgebung hängt (auf 20 m gerundet): Parzellenmitte, sonst Modell 0/0
// (ohne footHull: läuft nach jedem Neuzeichnen und darf nichts kosten)
function lageKey(){const g=G();if(!g.o)return null;const c=toLV(g.parz.length>2?cen(g.parz):[0,0]);return Math.round(c[0]/20)+'|'+Math.round(c[1]/20)}

const AVW='https://geodienste.ch/db/av_0/deu';
const avUrl=(t,b)=>`${AVW}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ms:${t}&BBOX=${b.map(v=>v.toFixed(1)).join(',')},urn:ogc:def:crs:EPSG::2056&SRSNAME=urn:ogc:def:crs:EPSG::2056&OUTPUTFORMAT=geojson&COUNT=3000`;
/* eigener Abruf (nicht über georef.getJ: dessen JSONP-Ausweichweg darf nicht wegen geodienste.ch umschalten) */
async function avJ(url){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),15000);try{const r=await fetch(url,{signal:ac.signal});if(!r.ok)return null;return await r.json()}catch(e){return null}finally{clearTimeout(tm)}}
async function avLaden(env){const out={parz:[],geb:[],teil:[],txt:[],gp:[],lnr:{},q:''};const [jr,jl,js,jo,jn,jg,jh,jc,jb]=await Promise.all(['RESF','LCSF','SOLI','SOSF','OSNR','LCOBJ','HADR','LOCPOS','OSBP'].map(t=>avJ(avUrl(t,t==='LOCPOS'?[env[0]-120,env[1]-120,env[2]+120,env[3]+120]:env))));/* Strassennamen stehen nur alle 100–200 m: weiter suchen */
 /* Beschriftung wie im Katasterplan: Liegenschaftsnummern an der amtlichen Stelle, Gebäudenummern, Hausnummern, Strassennamen, Grenzpunkte */
 const pt=f=>f&&f.geometry&&f.geometry.type==='Point'?f.geometry.coordinates:null;
 for(const f of (jn&&jn.features)||[]){const c=pt(f),n=String((f.properties||{}).Nummer||'').trim();if(c&&n&&!out.lnr[n])out.lnr[n]=toLoc([+c[0],+c[1]])}
 for(const f of (jg&&jg.features)||[]){const a=f.properties||{},c=pt(f);if(c&&a.Text&&a.Typ==='Nummer')out.txt.push({p:toLoc([+c[0],+c[1]]),t:String(a.Text),k:'gnr',o:+a.Ori||0})}
 for(const f of (jh&&jh.features)||[]){const a=f.properties||{},c=pt(f);if(c&&a.Hausnummer)out.txt.push({p:toLoc([+c[0],+c[1]]),t:String(a.Hausnummer),k:'hnr',o:+a.Ori||0})}
 for(const f of (jc&&jc.features)||[]){const a=f.properties||{},c=pt(f);if(c&&a.Strassenname)out.txt.push({p:toLoc([+c[0],+c[1]]),t:String(a.Strassenname),k:'str',o:+a.Ori||0})}
 for(const f of (jb&&jb.features)||[]){const c=pt(f);if(c)out.gp.push(toLoc([+c[0],+c[1]]))}
 const polys=geo=>!geo?[]:geo.type==='Polygon'?[geo.coordinates[0]]:geo.type==='MultiPolygon'?geo.coordinates.map(c=>c[0]):[];
 const lin=geo=>!geo?[]:geo.type==='LineString'?[geo.coordinates]:geo.type==='MultiLineString'?geo.coordinates:[];
 const loc=R=>{const P=R.map(c=>toLoc([+c[0],+c[1]]));if(P.length>2&&len(sub(P[0],P[P.length-1]))<1e-3)P.pop();return P};
 const qs=new Set();
 for(const f of (jr&&jr.features)||[]){const a=f.properties||{};for(const R of polys(f.geometry)){const P=loc(R);if(P.length<3)continue;if(area(P)<0)P.reverse();out.parz.push({poly:P,nr:String(a.Nummer||'').trim(),egrid:String(a.EGRIS_EGRID||'').trim(),fl:+a.Flaeche||null,src:'AV'})}}
 for(const f of (jl&&jl.features)||[]){const a=f.properties||{};if(a.Art!=='Gebaeude')continue;if(a.Qualitaet)qs.add(a.Qualitaet);for(const R of polys(f.geometry)){const P=loc(R);if(P.length<3||Math.abs(area(P))<2)continue;if(area(P)<0)P.reverse();out.geb.push({poly:P,h:null,src:'AV Bodenbedeckung',egid:a.GWR_EGID||''})}}
/* übrige Bodenbedeckung wie im Plan für das Grundbuch (Christian 22.12.2026: «Der Pool wird in CAD nicht angezeigt»): Grenzen fein, Wasserbecken (Pool) hellblau */
 for(const f of (jl&&jl.features)||[]){const a=(f.properties||{}).Art||'';if(a==='Gebaeude')continue;for(const R of polys(f.geometry)){const P=loc(R);if(P.length>2&&Math.abs(area(P))>=0.5)out.teil.push({p:P.concat([P[0]]),art:a==='Wasserbecken'?'wb':'bb',a})}}
 for(const f of (js&&js.features)||[]){const a=(f.properties||{}).Art||'';if(/Mast|Antenne/.test(a))continue;for(const L of lin(f.geometry)){const P=L.map(c=>toLoc([+c[0],+c[1]]));if(P.length>1)out.teil.push({p:P,art:/Treppe/.test(a)?'tr':/Mauer/.test(a)?'ml':/Hochspannung|Leitung/.test(a)?'hs':'teil',a})}}
 for(const f of (jo&&jo.features)||[]){const a=(f.properties||{}).Art||'';const k=/unterirdisch/.test(a)?'u':/Unterstand/.test(a)?'s':/Mauer/.test(a)?'m':/Treppe/.test(a)?'tr':/Sockel|Bruecke|Passerelle|Uferverbauung|Rampe/.test(a)?'bb':null;if(!k)continue;for(const R of polys(f.geometry)){const P=loc(R);if(P.length>2)out.teil.push({p:P.concat([P[0]]),art:k,a})}}
 out.q=[...qs].join(', ');return out}
async function laden(opt={}){const g=G();if(!g.o){const t='Umgebung: zuerst die Lage setzen – Adresse unter Georeferenz (Kopfzeile «LV95») eintragen.';C.say(t);return t}
 if(ST.busy)return'Umgebung wird schon geladen …';ST.busy=true;ST.msg='Lade Umgebung bei geo.admin.ch …';ST.lauf++;const lauf=ST.lauf;ST.key=lageKey();if(!opt.still)C.say(ST.msg);props();
 const env=envLV(box(RAND)),own=C.GEL.footHull(),p=C.pkGet();let fehl=0,anz=0;const note=[];
 const q=async url=>{anz++;try{return await getJ(url)}catch(e){fehl++;return null}};
 // 1) Parzellen
 const jp=await q(idUrl('ch.kantone.cadastralwebmap-farbe',env));
 const parz=[];for(const r of res(jp,'ch.kantone.cadastralwebmap-farbe')){const a=attr(r);for(const rg of rings(r.geometry)){const P0=ring(rg);if(!P0)continue;const P=P0.map(toLoc);if(area(P)<0)P.reverse();parz.push({poly:P,nr:String(a.number??a.nummer??a.label??'').trim(),egrid:String(a.egris_egrid??a.egrid??'').trim()})}}
 // 1b) Amtliche Vermessung (geodienste.ch av_0, GeoJSON, CORS offen; Christian 21.12.2026: «muss genau sein, die Häuser richtig gestellt»):
 //     Parzellen RESF, Gebäude = Bodenbedeckung «Gebaeude» (echter Grundriss), übrige Gebäudeteile (Vordach, Pergola) SOLI, Unterstand/
 //     unterirdisch SOSF → gestrichelt. Geht vor den generalisierten Grundrissen der Landeskarte und den GWR-Quadraten.
 const av=await avLaden(env);if(av.parz.length){parz.length=0;parz.push(...av.parz)}
 // 2) Gebäude: Grundrisse (erste Ebene mit Treffern), GWR-Punkte
 let geb=av.geb.slice(),gsrc=av.geb.length?'AV (geodienste.ch)':'';if(!geb.length)for(const L of ['ch.swisstopo.swissbuildings3d_3_0','ch.swisstopo.vec25-gebaeude']){const j=await q(idUrl(L,env));const R=res(j,L);
  for(const r of R){const a=attr(r);for(const rg of rings(r.geometry)){const P0=ring(rg);if(!P0)continue;const P=P0.map(toLoc);if(area(P)<0)P.reverse();if(Math.abs(area(P))<4)continue;geb.push({poly:P,h:hoeheAus(a),src:L.includes('buildings3d')?'swissBUILDINGS3D':'Landeskarte'})}}
  if(geb.length){gsrc=L;break}}
 const jw=await q(idUrl('ch.bfs.gebaeude_wohnungs_register',env));const gwr=[];
 for(const r of res(jw,'ch.bfs.gebaeude_wohnungs_register')){const a=attr(r),pt=punkt(r.geometry);if(!pt)continue;gwr.push({p:toLoc([+pt[0],+pt[1]]),gs:parseInt(a.gastw??a.geschosse??a.anzahl_geschosse),fl:parseFloat(a.garea??a.flaeche),egid:a.egid??'',adr:[a.strname??a.strname_deinr??'',a.deinr??''].join(' ').trim()})}
 // eigenes Gebäude (Modell) nicht doppelt
 // und das Gebäude am Adresspunkt ist das Projekt selbst (Bestand im Modell oder Ersatz)
 /* Christian 22.12.2026 («jetzt ist das bestehende Haus weg»): das bestehende Gebäude am Adresspunkt gilt nur als «das Projekt selbst», wenn schon gezeichnet ist; ohne Modell bleibt es sichtbar (nie etwas weglassen, was so ist) */
 const adr=g.adrLV&&own.length>2?toLoc(g.adrLV):null,ueber=P=>(own.length>2&&(inPoly(cen(P),own)||inPoly(cen(own),P)||own.some(v=>inPoly(v,P))))||(adr&&inPoly(adr,P));
 const weg=geb.filter(b=>ueber(b.poly));geb=geb.filter(b=>!ueber(b.poly));
 for(const w of gwr){if(own.length>2&&inPoly(w.p,own))continue;if(adr&&len(sub(w.p,adr))<4)continue;if(weg.some(b=>inPoly(w.p,b.poly)))continue;const b=geb.find(b=>inPoly(w.p,b.poly));
  if(b){if(b.h==null&&w.gs>0){b.h=w.gs*3;b.hsrc='GWR '+w.gs+' Geschosse'}if(!b.egid)b.egid=w.egid;continue}
  if(!av.geb.length&&(w.fl>0||w.gs>0)){const s=Math.sqrt(w.fl>0?w.fl:100)/2,P=[[-s,-s],[s,-s],[s,s],[-s,s]].map(d=>add(w.p,d));if(!ueber(P))geb.push({poly:P,h:w.gs>0?w.gs*3:null,hsrc:w.gs>0?'GWR '+w.gs+' Geschosse':'',src:'GWR (Grundriss angenähert)',egid:w.egid})}}
 geb.forEach(b=>{if(b.h==null){b.h=7;b.hsrc='angenommen 7 m'}});
 // 3) Strassen
 const js=await q(idUrl('ch.swisstopo.swisstlm3d-strassen',env));const str=[];
 for(const r of res(js,'ch.swisstopo.swisstlm3d-strassen')){const a=attr(r),b=breite(a);if(!b)continue;for(const l of lines(r.geometry)){const P=l.map(q=>toLoc([+q[0],+q[1]])).filter(q=>isFinite(q[0]));if(P.length>1)str.push({p:P,b,name:String(a.name??a.strassenname??'').trim(),auto:true})}}
 // 4) Geländemodell swissALTI3D (nur wenn noch kein eigenes DTM/Geometer-Terrain da ist)
 let dtm=null;const eigen=(g.tp.gew||[]).length&&!(g.dtm&&g.dtm.auto);
 if(!eigen){/* swissALTI3D liefert über geo.admin.ch Zellen von 2 × 2 m (Zelle ab gerader LV95-Koordinate, Wert auf 0.1 m gerundet).
   Abgefragt wird genau in den Zellmitten (ungerade Koordinaten) und der Wert dort hingesetzt: so stimmt das Gelände an jeder Zelle
   mit swisstopo überein (Christian 22.12.2026: «0,1 Meter wäre super»). Vorher lagen die Abfragepunkte irgendwo in der Zelle → bis 0.3 m daneben. */
  const b=box(RAND_DTM),C4=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(toLV),mi=v=>Math.floor((v-1)/2)*2+1,ma=v=>Math.ceil((v-1)/2)*2+1;
  let E0=mi(Math.min(...C4.map(q=>q[0]))),E1=ma(Math.max(...C4.map(q=>q[0]))),N0=mi(Math.min(...C4.map(q=>q[1]))),N1=ma(Math.max(...C4.map(q=>q[1])));
  const kap=v=>Math.min(v,180);/* höchstens 91 × 91 Zellen (180 m) */{const m=(E0+E1)/2;E0=mi(m-kap(E1-E0)/2);E1=E0+Math.round(kap(E1-E0)/2)*2}{const m=(N0+N1)/2;N0=mi(m-kap(N1-N0)/2);N1=N0+Math.round(kap(N1-N0)/2)*2}
  const n=Math.round((E1-E0)/2)+1,rows=[];for(let y=N0;y<=N1;y+=2)rows.push([[E0,y],[E1,y]]);
  const out=await pool(rows,6,async(r)=>{const geom=JSON.stringify({type:'LineString',coordinates:[r[0],r[1]]});anz++;
   let j;try{j=await getJ(`${API}/profile.json?geom=${encodeURIComponent(geom)}&sr=2056&nb_points=${n}&distinct_points=true`)}catch(e){fehl++;return null}
   return Array.isArray(j)?j:null});
  const P=[];out.forEach(a=>(a||[]).forEach(o=>{const al=o.alts||{},z=parseFloat(al.COMB??al.DTM2??al.DTM25??o.height),E=Math.floor(+o.easting/2)*2+1,N=Math.floor(+o.northing/2)*2+1;if(isFinite(z)&&isFinite(E)&&isFinite(N)&&z>-100&&z<5000)P.push([...toLoc([E,N]),z])}));
  if(P.length>=9){// Raster leicht entzerren (regelmässige Gitter sind für die Triangulation entartet), ±1 mm
   dtm=P.map((q,i)=>[+(q[0]+((i*7919)%97/97-.5)*.002).toFixed(3),+(q[1]+((i*104729)%89/89-.5)*.002).toFixed(3),+q[2].toFixed(2)])}}
 if(lauf!==ST.lauf){ST.busy=false;return''}
 ST.busy=false;ST.gesperrt=anz>0&&fehl===anz;
 if(ST.gesperrt){ST.msg=C.georef&&C.georef.gesperrt&&C.georef.gesperrt()?'Umgebung: geo.admin.ch ist im Vorschaufenster von claude.ai gesperrt. In der GitHub-Fassung kommen Nachbargebäude, Strassen und Gelände von selbst.':'Umgebung: geo.admin.ch ist von hier aus nicht erreichbar (kein Netz?). Später nochmals «Umgebung laden».';props();if(!opt.still)C.say(ST.msg);return ST.msg}
 // Übernehmen: frühere automatische Daten ersetzen, Eigenes bleibt
 const nbs=parz.filter(o=>!((p.egrid&&o.egrid===p.egrid)||(g.nr&&o.nr===g.nr&&g.parz.length>2)||(g.parz.length>2&&inPoly(C.labelPt?C.labelPt(o.poly):cen(o.poly),g.parz))));
 /* eigene Parzelle aus der AV (geo.admin liefert sie vereinfacht, bei 911 bis 6 cm daneben): gleiche Nr./EGRID, Grenzarten der nächsten alten Kante übernehmen */
 let parzAV=false;{const o=av.parz.find(x=>(p.egrid&&x.egrid===p.egrid)||(g.nr&&x.nr===g.nr));if(o&&g.parz.length>2&&JSON.stringify(o.poly)!==JSON.stringify(g.parz)){const mid=(P,i)=>mul(add(P[i],P[(i+1)%P.length]),.5),old=g.parz,E=g.edges||[];
  const ne=o.poly.map((q,i)=>{const m=mid(o.poly,i);let bi=0,bd=1e9;old.forEach((r,j)=>{const d=segD(m,old[j],old[(j+1)%old.length]);if(d<bd){bd=d;bi=j}});const e=E[bi]||{t:'n'};return{...e}});
  const dev=Math.max(...o.poly.map(q=>Math.min(...old.map((r,j)=>segD(q,old[j],old[(j+1)%old.length])))));if(dev<2){g.parz=o.poly;g.edges=ne;g.parzAV={am:new Date().toISOString().slice(0,10),dev:Math.round(dev*1000)/1000,fl:o.fl};parzAV=true}else if(o&&o.fl&&(!g.parzAV||g.parzAV.fl!==o.fl)){g.parzAV={...(g.parzAV||{am:new Date().toISOString().slice(0,10)}),fl:o.fl};parzAV=true}}
  const i=nbs.findIndex(x=>x===o);if(o&&i>=0)nbs.splice(i,1)}
 let parzNeu=false;if(g.parz.length<3&&own.length>2){const m=cen(own),eig=parz.find(o=>inPoly(m,o.poly));if(eig){g.parz=eig.poly;g.edges=eig.poly.map(()=>({t:'n'}));if(!g.nr)g.nr=eig.nr;parzNeu=true;const i=nbs.indexOf(eig);if(i>=0)nbs.splice(i,1)}}
 const vorher=JSON.stringify([g.nb.filter(o=>o.auto),g.geb.filter(o=>o.auto),g.strL||[],dtm?1:0]);
 if(parz.length||geb.length||str.length||dtm||(g.umg&&anz>fehl)){g.nb=g.nb.filter(o=>!o.auto).concat(nbs.map(o=>({...o,auto:true})));g.geb=g.geb.filter(o=>!o.auto).concat(geb.map(o=>({poly:o.poly,h:Math.round(o.h*10)/10,hsrc:o.hsrc||'',src:o.src,egid:String(o.egid||''),auto:true})));g.strL=str;g.gebT=av.teil;g.avTxt=av.txt;g.grpt=av.gp;g.nb.forEach(o=>{if(o.auto&&o.nr&&av.lnr[o.nr])o.lp=av.lnr[o.nr]});g.nrP=g.nr&&av.lnr[g.nr]?av.lnr[g.nr]:null}
 let refHinweis='';
 const dtmNeu=!!dtm&&JSON.stringify(g.tp.gew)!==JSON.stringify(dtm);
 if(dtm){g.tp.gew=dtm;const zs=dtm.map(q=>q[2]),b=box(RAND_DTM);g.dtm={name:'swissALTI3D (geo.admin.ch)',fmt:'Profil',kind:'gew',n0:dtm.length,n:dtm.length,ext:[b[2]-b[0],b[3]-b[1]],zr:[Math.min(...zs),Math.max(...zs)],sys:'LV95',hl:true,am:new Date().toISOString().slice(0,10),auto:true};
  if(g.geoKoten===undefined)g.geoKoten=true;const bez=own.length>2?own:(g.parz||[]).length>2?g.parz:null;if(bez){const z=Math.round(C.GEL.hAt('gew',cen(bez))*100)/100;if(isFinite(z)){if(C.georef&&C.georef.setHvor)C.georef.setHvor(z);if(!g.refOk)g.ref=z}}}
 refHinweis=refPruefen(own);
 const geaendert=parzNeu||parzAV||vorher!==JSON.stringify([g.nb.filter(o=>o.auto),g.geb.filter(o=>o.auto),g.strL||[],dtm?1:0]);
 let mt='';if(parzNeu)mt=mittig(false,true);
 ST.key=lageKey();g.umg={am:new Date().toISOString().slice(0,10),key:ST.key,nb:nbs.length,geb:geb.length,str:str.length,dtm:dtm?dtm.length:0,gsrc,teil:fehl>0,av:av.parz.length||av.geb.length?{am:new Date().toISOString().slice(0,10),q:av.q}:null};
 if(geaendert||dtmNeu)C.commit();
 const T=[];if(nbs.length)T.push(nbs.length+' Nachbarparzellen');if(geb.length)T.push(geb.length+' Nachbargebäude');if(str.length)T.push(str.length+' Strassenstücke');if(dtm)T.push('Gelände swissALTI3D ('+dtm.length+' Punkte, '+f2(g.dtm.zr[0])+'–'+f2(g.dtm.zr[1])+' m ü. M.)');
 ST.msg=T.length?'Umgebung geladen: '+T.join(', ')+'.'+(fehl?' Ein Teil kam nicht ('+fehl+' von '+anz+' Abfragen).':'')+(mt?' '+mt:''):'Umgebung: geo.admin.ch hat hier nichts geliefert.';
 if(eigen&&T.length)ST.msg+=' Gelände: eigenes Terrain bleibt.';
 if(refHinweis)ST.msg+=' '+refHinweis;
 props();if(C.georef&&C.georef.dlgDraw)C.georef.dlgDraw();if(!opt.still||T.length)C.say(ST.msg);return ST.msg}

/* ---------- Ohne Gelände: fragen statt nichts tun ---------- */
async function ohneGelaende(was){const g=G();
 if(!g.o){C.say(`${was}: Noch kein Gelände – zuerst die Adresse eintragen (Kopfzeile «LV95»), dann kommt das Gelände von selbst.`);
  const ok=await C.frage({titel:'Noch kein Gelände',text:`«${was}» braucht ein Geländemodell. Es kommt aus der Adresse (swissALTI3D). Adresse jetzt eintragen?`,ok:'Adresse eintragen',abbr:'Später'});if(ok===true){const b=document.querySelector('#geohd');if(b)b.click()}return}
 C.say(`${was}: Noch kein Gelände – aus der Adresse laden?`);
 const ok=await C.frage({titel:'Noch kein Gelände',text:`«${was}» braucht ein Geländemodell. Aus der Adresse laden (swissALTI3D, geo.admin.ch)?`,ok:'Gelände laden',abbr:'Abbrechen'});if(ok===true)return laden()}

/* ---------- Situation: Strassen (Achse mit Breite) unter den Parzellen ---------- */
C.HOOKS.sitUnter=C.HOOKS.sitUnter||[];
C.HOOKS.sitUnter.push(({W,LW})=>{const S=G().strL||[];if(!S.length)return'';const s=C.pv.s,d=o=>o.p.map((q,i)=>{const r=W(q);return(i?'L':'M')+r[0].toFixed(1)+' '+r[1].toFixed(1)}).join('');
 let a='',b='';for(const o of S){const D=d(o),w=o.b*s;a+=`<path d="${D}" stroke-width="${(w+2*+LW(.18)).toFixed(1)}"/>`;b+=`<path d="${D}" stroke-width="${w.toFixed(1)}"/>`}
 return`<g data-umgstr="1" pointer-events="none" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#111">${a}</g><g stroke="#fff">${b}</g></g>`});

/* Christian 22.12.2026 («bin in Villmergen nicht Manhattan»): ±0.00 eines anderen Orts (Parzellenwechsel, alter Stand) passt nicht
   zum Gelände hier (swissALTI3D oder Geometer): neu aus dem Terrain beim Gebäude bzw. in der Parzellenmitte, mit Hinweis */
function refPruefen(own){const g=G(),P=(g.tp&&g.tp.gew)||[];if(P.length<3)return'';const zs=P.map(q=>+q[2]).filter(isFinite);if(!zs.length)return'';
 const z0=Math.min(...zs),z1=Math.max(...zs);
 const bez=own&&own.length>2?own:(g.parz||[]).length>2?g.parz:null;let z=bez?C.GEL.hAt('gew',cen(bez)):NaN;if(!isFinite(z))z=(z0+z1)/2;z=Math.round(z*100)/100;
 /* von Hand gesetzt: nur grob prüfen (±20 m um das Gelände); sonst muss ±0.00 zum Terrain beim Gebäude passen (±3 m, Hang/UG),
    z. B. 911 Villmergen mit 452.30 vom Beispielhaus bei Terrain 443.7 (Christian 22.12.2026) */
 if((g.refHand||g.refOk)?(g.ref>=z0-20&&g.ref<=z1+20):Math.abs(g.ref-z)<=3)return'';
 const t=`±0.00 war ${f2(g.ref)} m ü. M. und passt nicht zum Gelände hier (${f2(z0)}–${f2(z1)} m ü. M.): neu ${f2(z)} m ü. M. aus dem Terrain, bitte prüfen (provisorisch, bestätigen unter Grundlagen › Startfragen).`;
 g.ref=z;g.refOk=false;g.refProv=true;if(C.georef&&C.georef.setHvor)C.georef.setHvor(z);C.commit();return t}
/* gespeicherte Projekte (z. B. 911 mit 452.30 vom Beispielhaus bei Terrain 443.7): beim Öffnen einmal prüfen */
C.HOOKS.start.push(()=>setTimeout(()=>{try{const t=refPruefen(C.GEL.footHull());if(t){ST.msg=t;C.say(t)}}catch(e){}},1200));
/* ---------- 3D: Nachbargebäude als Körper, Strassen als Band auf dem Gelände ---------- */
let UG=null;
function build3(){const T=C.THREE,sc=C.scene;const g=G(),B=g.geb||[],S=g.strL||[];
 /* unverändert (Nachbarn, Strassen, Gelände gleich) → bestehende 3D-Gruppe behalten: Zeichnen darf nie ruckeln (Christian 22.12.2026) */
 let k='';try{const tk=['neu','gew','urs'].map(x=>(g.tp[x]||[]).length?C.GEL.tinOf(x).key:'').join('|');k=JSON.stringify([B.length,B.map(b=>b.poly&&b.poly[0]).slice(0,40),B.map(b=>b.h).join(','),S.length,S[0]&&S[0].p&&S[0].p[0],g.ref,g.rot,g.mass,tk])}catch(e){k=''}
 if(UG&&k&&UG.userData.k===k&&UG.parent===sc)return;
 if(UG){sc.remove(UG);UG.traverse(o=>{if(o.geometry)o.geometry.dispose()});UG=null}
 if(!B.length&&!S.length)return;const tz=p=>{const z=C.GEL.tShow?C.GEL.tShow(p):null;return z==null?C.GEL.tMass(p):z};/* auf dem gezeichneten Gelände (Christian 22.12.2026) */UG=new T.Group();UG.name='umgebung';UG.userData.k=k;
 if(B.length){const pos=[],ln=[],push=(a)=>pos.push(a.x,a.y,a.z);
  for(const b of B){const P=b.poly;if(!P||P.length<3||(C.umwelt&&C.umwelt.deckt(P)))continue;/* mod:umwelt3d echtes Haus statt Klotz */const z0=Math.min(...P.map(tz))-0.05,z1=z0+0.05+(+b.h||7);
   const ccw=area(P)>0,Q=ccw?P:P.slice().reverse();/* immer gegen den Uhrzeiger: sonst zeigen die Wände nach innen, Sonnenseite und Schatten sind vertauscht und streifig */
   for(let i=0;i<Q.length;i++){const a=Q[i],c=Q[(i+1)%Q.length],A0=C.T3(a[0],a[1],z0),A1=C.T3(a[0],a[1],z1),C0=C.T3(c[0],c[1],z0),C1=C.T3(c[0],c[1],z1);push(A0);push(C0);push(C1);push(A0);push(C1);push(A1);ln.push(A1.x,A1.y,A1.z,C1.x,C1.y,C1.z,A0.x,A0.y,A0.z,A1.x,A1.y,A1.z)}
   const F=T.ShapeUtils.triangulateShape(Q.map(q=>new T.Vector2(q[0],q[1])),[]);
   for(const f of F)for(const k of f)push(C.T3(Q[k][0],Q[k][1],z1))}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xd8d4cc,roughness:.95,metalness:0,side:T.DoubleSide,shadowSide:T.BackSide}));m.castShadow=m.receiveShadow=true;m.name='nachbargebaeude';UG.add(m);
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(ln,3));UG.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0x8a857c})))}
 if(S.length){const pos=[];for(const o of S){const w=o.b/2;for(let i=1;i<o.p.length;i++){const a=o.p[i-1],c=o.p[i],u=sub(c,a),L=len(u);if(L<0.01)continue;const nv=[-u[1]/L*w,u[0]/L*w],n=Math.max(1,Math.ceil(L/3));
   for(let k=0;k<n;k++){const A=add(a,mul(u,k/n)),B2=add(a,mul(u,(k+1)/n)),zA=tz(A)+0.04,zB=tz(B2)+0.04,q1=C.T3(...add(A,nv),zA),q2=C.T3(...sub(A,nv),zA),q3=C.T3(...sub(B2,nv),zB),q4=C.T3(...add(B2,nv),zB);pos.push(q1.x,q1.y,q1.z,q2.x,q2.y,q2.z,q3.x,q3.y,q3.z,q1.x,q1.y,q1.z,q3.x,q3.y,q3.z,q4.x,q4.y,q4.z)}}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:0xbdbdbd,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));m.receiveShadow=true;m.name='strassen';UG.add(m)}
 sc.add(UG)}
C.HOOKS.build3.push(build3);

/* ---------- Rechte Spalte in der Situation ---------- */
function boxHtml(){if(C.viewMode!=='sit')return'';const g=G(),u=g.umg,blk=ST.gesperrt&&C.georef&&C.georef.gesperrt&&C.georef.gesperrt()&&!/github\.io$/.test(location.hostname);
 const st=ST.busy?'Lädt bei geo.admin.ch …':u?`${u.nb} Nachbarparzellen · ${u.geb} Gebäude · ${u.str} Strassenstücke · ${u.dtm?'Gelände '+u.dtm+' Punkte':'Gelände eigenes/keins'} · ${u.am}`:g.o?'Noch nicht geladen.':'Zuerst Adresse unter Georeferenz eintragen.';
 return`<div data-umgbox="1"><p class="ttl" style="margin-top:10px">Umgebung (geo.admin.ch)</p><p class="sub" data-umgst="1">${esc(st)}</p>${ST.msg&&!ST.busy?`<p class="sub">${esc(ST.msg)}</p>`:''}${blk?`<p class="sub">GitHub-Fassung: <a href="${GH}" target="_blank" rel="noopener">${GH.replace('https://','')}</a></p>`:''}
 <div class="btns"><button class="ib" data-umgbtn="1"${ST.busy?' disabled':''}>${u?'Umgebung neu laden':'Umgebung laden'}</button>${g.parz.length>2?'<button class="ib" data-umgmitte="1" title="Gebäude so verschieben, dass es überall möglichst weit von der Grenze weg ist">Gebäude ins Baufeld</button>':''}</div></div>`}
function props(){if(C.viewMode==='sit'){const b=document.querySelector('[data-umgbox]');if(b)b.outerHTML=boxHtml();else C.renderProps&&C.renderProps()}}
C.HOOKS.propsAdd.push(()=>boxHtml());
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-umgbtn],[data-umgmitte]');if(!t)return;if(t.dataset.umgbtn)return laden();const m=mittig(true);C.say(m||'Das Gebäude liegt schon mittig im Baufeld.');C.renderProps()});

/* ---------- von selbst: sobald die Lage steht ---------- */
C.HOOKS.geoGefunden=C.HOOKS.geoGefunden||[];
C.HOOKS.geoGefunden.push(({E,N,parzNeu})=>{let t='';if(isFinite(E)&&isFinite(N))G().adrLV=[E,N];if(parzNeu){t=mittig(false,true);if(t)C.commit()}ST.key=null;planen(50);return t});
function planen(ms){clearTimeout(ST.tm);ST.tm=setTimeout(()=>{ST.tm=null;const g=G(),k=lageKey();if(!k||ST.busy)return;if(g.umg&&g.umg.key===k)return;if(ST.key===k)return;laden({still:true})},ms)}
C.HOOKS.refresh.push(()=>{const g=G();if(!g.o||ST.busy||ST.tm)return;const k=lageKey();if(k&&k!==ST.key&&!(g.umg&&g.umg.key===k))planen(900)});
C.HOOKS.start.push(()=>{ST.key=null;ST.msg='';ST.gesperrt=false;ST.lauf++;ST.busy=false;clearTimeout(ST.tm);ST.tm=null});

/* ---------- Register Gelände, Befehle ---------- */
if(C.RB){if(C.RB.groups){const L=C.RB.groups['Gelände']||(C.RB.groups['Gelände']=['Geometer','Terrain','Höhen']);if(!L.includes('Umgebung'))L.splice(0,0,'Umgebung')}
 C.RB.extra.push(()=>({tab:'Gelände',group:'Umgebung',icon:'<path d="M3 20h18M5 20v-7l4-3 4 3v7M14 20v-9h6v9M3 8c3-2 6 2 9 0s6-2 9 0"/>',label:'Umgebung laden',
  title:'Nachbarparzellen, Nachbargebäude (Situation und 3D), Strassen und Gelände swissALTI3D (Höhenlinien, 3D) aus geo.admin.ch – kommt nach dem Setzen der Adresse von selbst',run:()=>laden(),on:()=>!!(C.M&&C.M.gel&&C.M.gel.umg)}))}
C.HOOKS.commands.push(s=>{if(/^(umgebung|umgebung laden|nachbargebäude|nachbarn laden|gelände laden|gelaende laden)$/.test(s)){laden();return'Lade Umgebung bei geo.admin.ch …'}
 if(/^(ins baufeld|gebäude ins baufeld|gebäude mittig)$/.test(s))return mittig(true)||'Das Gebäude liegt schon mittig im Baufeld.';return null});
C.umgebung={laden,mittig,ohneGelaende,lageKey,get busy(){return ST.busy},get msg(){return ST.msg}};
