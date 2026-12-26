// mod:bauzone – Zone, Grenzabstände und Gewässerraum in der Parzelle (Christian 21.12.2026: «In der Parzelle sollten dann auch
// gleich die Grenzabstände eingezeichnet sein oder auch die Uferzone.» – BNO-Hinweise «je nach BNO und Gemeinde»)
//  1. Sobald die Parzelle da ist (mod:parzelle aus geo.admin.ch, mod:ausschnitt aus dem Geometerplan), fragt das CAD die
//     Nutzungsplanung des Kantons ab (geodienste.ch, Modell npl_nutzungsplanung_v1_2_0, WFS, CORS offen): Grundnutzung
//     (kommunale Zone) und überlagernde Festlegungen (Flächen und Linien) in Parzelle + 60 m. M.gel.npl.
//  2. Zone der Parzelle (grösster Anteil) → BNO-Tabelle der Gemeinde (BFS-Nr. der Parzelle): mod/pruefung.js (M.pruef.gem/zone)
//     und Situation (M.gel.bno: Grenzabstand klein/gross). Gemeinde ohne hinterlegte BNO: keine fremden Werte (früher galt für alle
//     Berikon W2), Hinweis «BNO … noch nicht hinterlegt».
//  3. Einzeichnen in Situation und Grundriss (Erdgeschoss; mod:ug6 Grenzabstand nur Situation): Grenzabstandslinie = alle Punkte mit dem verlangten Abstand zur Grenze
//     (je Grenze klein/gross/Strasse, Ecken gerundet wie gemessen), Gewässerraum und Uferschutz (blau schraffiert, AGIS-Farben),
//     Hochwassergefahrenzone (orange gestrichelt). Prüfung: Gebäude im Gewässerraum / in der Uferschutzzone.
//  BNO Villmergen (BNO genehmigt 28.09.2022, Stand 26.06.2026, § 7): ein Grenzabstand je Zone (klein = gross), D/Z Gemeinderat bzw.
//  Richtwert, § 35 DG/Attika/UG nicht in der AZ, § 49 Spielplätze 15 % aGF bei MFH, § 19 Bachuferstreifen 6 m.
import {BNO} from './pruefung.js';
const C=window.CAD,H=C.HOOKS;
const WFS='https://geodienste.ch/db/npl_nutzungsplanung_v1_2_0/deu';
const RAND=60;
const $=s=>document.querySelector(s);
const esc=s=>C.esc(String(s??''));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const RT=(p,deg)=>{const a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const G=()=>C.GEL.G();
const toLV=p=>{const g=G();return g.o?add(g.o,RT(p,g.rot||0)):null};
const toLoc=E=>{const g=G();return RT(sub(E,g.o),-(g.rot||0))};
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const segD=(p,a,b)=>{const v=sub(b,a),L2=v[0]*v[0]+v[1]*v[1]||1e-12,t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/L2));return len(sub(p,add(a,mul(v,t))))};
const f2=v=>(+v).toFixed(2);
const heute=()=>{const d=new Date();return d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear()};

/* ================= BNO Villmergen, Zuordnung BFS → Tabelle ================= */
BNO.villmergen={gemeinde:'Villmergen',bfs:4080,par:'BNO Villmergen § 7',azpar:'BNO Villmergen § 7, § 35',hinweis:'BNO genehmigt 28.09.2022, Stand 26.06.2026; ein Grenzabstand je Zone',zonen:{
 D:{name:'Dorfzone',az:null,ga_klein:5,unsicher:'Masse legt der Gemeinderat im Einzelfall fest (BNO § 7 Abs. 2)'},
 Z:{name:'Zentrumszone',az:null,fassadenhoehe:12,gesamthoehe:15,ga_klein:5,unsicher:'Höhen und Grenzabstand sind Richtwerte (BNO § 7 Abs. 2)'},
 WI:{name:'Wohnzone I',az:.45,fassadenhoehe:8.5,gesamthoehe:11.5,ga_klein:4},
 WII:{name:'Wohnzone II',az:.65,fassadenhoehe:11.5,gesamthoehe:14.5,ga_klein:5},
 WAI:{name:'Wohn- und Arbeitszone I',az:.5,fassadenhoehe:8.5,gesamthoehe:11.5,ga_klein:4},
 WAII:{name:'Wohn- und Arbeitszone II',az:.8,fassadenhoehe:11.5,gesamthoehe:14.5,ga_klein:5}}};
const GBNO_V={g:'Villmergen',s:'BNO genehmigt 28.09.2022, Stand 26.06.2026 (§ 7)',z:{D:{n:'Dorfzone',gak:5,gag:5},Z:{n:'Zentrumszone',fh:12,gh:15,gak:5,gag:5},
 WI:{n:'Wohnzone I',fh:8.5,fhAt:3,fhAtQ:'BNO Villmergen § 7 Fussnote *',gh:11.5,gak:4,gag:4},WII:{n:'Wohnzone II',fh:11.5,fhAt:3,fhAtQ:'BNO Villmergen § 7 Fussnote *',gh:14.5,gak:5,gag:5},WAI:{n:'Wohn- und Arbeitszone I',fh:8.5,fhAt:3,fhAtQ:'BNO Villmergen § 7 Fussnote *',gh:11.5,gak:4,gag:4},WAII:{n:'Wohn- und Arbeitszone II',fh:11.5,fhAt:3,fhAtQ:'BNO Villmergen § 7 Fussnote *',gh:14.5,gak:5,gag:5}}};
function gbno(){const B=C.GEL&&C.GEL.BNO;if(B&&!B['4080_villmergen'])B['4080_villmergen']=GBNO_V;return B||{}}
gbno();H.start.push(gbno);
const PK={4039:'remetschwil_neu',4062:'berikon',4075:'rudolfstetten',4080:'villmergen',4081:'widen'};
const GK={4039:'4039_remetschwil_neu',4062:'4062_berikon',4075:'4075_rudolfstetten_friedlisberg',4080:'4080_villmergen',4081:'4081_widen'};
// Zonenname der Nutzungsplanung ↔ Name in der BNO-Tabelle (römisch/arabisch, «Wohn- und Arbeitszone» = WA …)
const norm=s=>' '+String(s||'').toLowerCase().replace(/wohn-?\s*(?:und|\/)\s*arbeitszone/g,'wa').replace(/wohn-?\s*und\s*gewerbezone/g,'wg').replace(/wohnzone/g,'w')
 .replace(/[-–(),.]/g,' ').replace(/\biii\b/g,'3').replace(/\bii\b/g,'2').replace(/\bi\b/g,'1').replace(/\s+/g,' ').trim()+' ';
function zoneKey(gem,name){const T=BNO[gem];if(!T||!name)return'';const n=norm(name);let best='',bl=0;
 for(const [k,z] of Object.entries(T.zonen)){for(const c of [norm(z.name),norm(k)]){if(c.trim()&&n.startsWith(c)&&c.length>bl){best=k;bl=c.length}}}return best}

/* ================= Nutzungsplanung laden ================= */
const ST={busy:false,msg:'',lauf:0};
function ringLV(){const g=G();if(g.parzLV&&g.parzLV.length>2)return g.parzLV;if(g.o&&g.parz.length>2)return g.parz.map(toLV);return null}
const keyOf=R=>R?R.length+':'+R[0].map(v=>v.toFixed(1)).join(',')+':'+(G().parzQ&&G().parzQ.bfs||''):'';
const bboxOf=(R,r)=>{const xs=R.map(q=>q[0]),ys=R.map(q=>q[1]);return[Math.min(...xs)-r,Math.min(...ys)-r,Math.max(...xs)+r,Math.max(...ys)+r]};
const url=(typ,b)=>`${WFS}?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ms:${typ}&BBOX=${b.map(v=>v.toFixed(1)).join(',')},urn:ogc:def:crs:EPSG::2056&SRSNAME=urn:ogc:def:crs:EPSG::2056&OUTPUTFORMAT=geojson&COUNT=400`;
const getJ=u=>fetch(u).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
// Polygon auf das Rechteck zuschneiden (Sutherland–Hodgman), damit grosse Zonen klein bleiben
function clipRect(P,b){let out=P;const E=[[0,b[0],1],[0,b[2],-1],[1,b[1],1],[1,b[3],-1]];
 for(const [ax,v,sg] of E){const inp=out;out=[];if(!inp.length)break;for(let i=0;i<inp.length;i++){const A=inp[i],B=inp[(i+1)%inp.length],ia=(A[ax]-v)*sg>=0,ib=(B[ax]-v)*sg>=0;
   if(ia)out.push(A);if(ia!==ib){const t=(v-A[ax])/(B[ax]-A[ax]);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}}}
 return out.length>2?out.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)]):null}
function polys(gm){if(!gm)return[];if(gm.type==='Polygon')return[gm.coordinates[0]];if(gm.type==='MultiPolygon')return gm.coordinates.map(c=>c[0]);return[]}
function linien(gm){if(!gm)return[];if(gm.type==='LineString')return[gm.coordinates];if(gm.type==='MultiLineString')return gm.coordinates;return[]}
const nameOf=a=>String(a.typ_kommunal_bezeichnung||a.typ_kantonal_bezeichnung||'').trim();
async function laden(auto){const R=ringLV();if(!R){const t='Zone und Gewässerraum: zuerst die Parzelle laden.';if(!auto)C.say(t);return t}
 if(ST.busy)return'Nutzungsplanung wird schon geladen …';ST.busy=true;const lauf=++ST.lauf,b=bboxOf(R,RAND),k=keyOf(R);ST.msg='Nutzungsplanung (geodienste.ch) wird geladen …';props();
 let gn,uf,ul;try{[gn,uf,ul]=await Promise.all(['grundnutzung','ueberlagernde_nutzungsplaninhalte_flaechenbezogene_festlegungen','ueberlagernde_nutzungsplaninhalte_linienbezogene_festlegungen'].map(t=>getJ(url(t,b))))}
 catch(e){if(lauf!==ST.lauf)return'';ST.busy=false;ST.msg='Nutzungsplanung: geodienste.ch ist von hier aus nicht erreichbar – Zone rechts von Hand wählen.';const g=G();g.npl={key:k,fehl:true,am:heute(),gn:[],ue:[],ul:[]};props();if(!auto)C.say(ST.msg);return ST.msg}
 if(lauf!==ST.lauf)return'';ST.busy=false;
 const GN=[],UE=[],UL=[];
 for(const f of (gn&&gn.features)||[]){const a=f.properties||{};for(const P of polys(f.geometry)){const c=clipRect(P.map(q=>[+q[0],+q[1]]),b);if(c)GN.push({n:nameOf(a),kt:String(a.typ_kantonal_bezeichnung||''),hn:+a.hauptnutzung_code||0,R:c})}}
 for(const f of (uf&&uf.features)||[]){const a=f.properties||{};for(const P of polys(f.geometry)){const c=clipRect(P.map(q=>[+q[0],+q[1]]),b);if(c)UE.push({n:nameOf(a),kt:String(a.typ_kantonal_bezeichnung||''),R:c})}}
 for(const f of (ul&&ul.features)||[]){const a=f.properties||{};for(const L of linien(f.geometry)){const P=L.map(q=>[+(+q[0]).toFixed(3),+(+q[1]).toFixed(3)]);if(P.some(q=>q[0]>=b[0]&&q[0]<=b[2]&&q[1]>=b[1]&&q[1]<=b[3]))UL.push({n:nameOf(a),kt:String(a.typ_kantonal_bezeichnung||''),L:P})}}
 const g=G();g.npl={key:k,am:heute(),gn:GN,ue:UE,ul:UL,zone:zoneDer(R,GN)};CACHE.set(k,g.npl);
 const t=anwenden();if(auto){C.save();C.renderPlan()}else C.commit();/* von selbst geladen: kein eigener Rückgängig-Schritt */ST.msg=t;props();if(!auto)C.say(t);return t}
// Zone der Parzelle: Anteile über ein Punkteraster
function zoneDer(R,GN){const b=bboxOf(R,0),n=24,cnt=new Map();let tot=0;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const p=[b[0]+(b[2]-b[0])*(i+.5)/n,b[1]+(b[3]-b[1])*(j+.5)/n];if(!inPoly(p,R))continue;tot++;const z=GN.find(o=>inPoly(p,o.R));if(z){const k=z.n;cnt.set(k,(cnt.get(k)||0)+1)}}
 const L=[...cnt.entries()].sort((a,b)=>b[1]-a[1]).map(([n,c])=>({n,anteil:Math.round(c/tot*100)}));if(!L.length)return null;const z=GN.find(o=>o.n===L[0].n);return{n:L[0].n,kt:z&&z.kt,anteil:L[0].anteil,alle:L}}
// Zone → BNO-Tabellen (Prüfung und Situation)
function anwenden(){const g=G(),N=g.npl,z=N&&N.zone,bfs=String((g.parzQ&&g.parzQ.bfs)||C.pkGet().bfs||'').trim(),gem=PK[bfs]||'',gk=GK[bfs]||'';
 const M=C.M;M.pruef=M.pruef||{};const gemName=(g.parzQ&&g.parzQ.gem)||C.pkGet().gemeinde||'';let t='';
 if(!z){t='Nutzungsplanung: keine Zone an der Parzelle gefunden.';return t}
 const zk=zoneKey(gem,z.n);N.gem=gem;N.zk=zk;
 M.pruef.gem=gem;M.pruef.zone=zk;// unbekannte Gemeinde/Zone: leer – keine fremden BNO-Werte
 const B=gbno(),T=B[gk];
 if(T){const b=g.bno;b.gem=gk;const gz=zk&&T.z[zk]?zk:'';b.zone=gz;if(gz){const Z=T.z[gz];if(Z.gak!=null)b.gak=Z.gak;b.gag=Z.gag!=null?Z.gag:b.gak;b.gh='';b.fh=''}}
 t=`Zone ${z.n}${z.anteil<100?' ('+z.anteil+' % der Parzelle)':''}`;
 if(!gem)t+=` – BNO ${gemName||'dieser Gemeinde'} ist im CAD noch nicht hinterlegt: Grenzabstände und Höhen rechts von Hand eintragen.`;
 else if(!zk)t+=` – in der BNO-Tabelle ${BNO[gem].gemeinde} nicht gefunden, Werte von Hand.`;
 else{const Z=BNO[gem].zonen[zk];t+=` → ${BNO[gem].par}: `+[Z.az!=null?'AZ '+Z.az:'',Z.fassadenhoehe!=null?'Fassadenhöhe '+f2(Z.fassadenhoehe)+' m':'',Z.gesamthoehe!=null?'Gesamthöhe '+f2(Z.gesamthoehe)+' m':'',Z.ga_klein!=null?'Grenzabstand '+f2(Z.ga_klein)+(Z.ga_gross&&Z.ga_gross!==Z.ga_klein?' / '+f2(Z.ga_gross):'')+' m':''].filter(Boolean).join(', ')+'.'+(BNO[gem].quelle?' Werte aus '+BNO[gem].quelle+'.':'')}
 const gw=gewaesser();if(gw.length)t+=' Gewässerraum/Uferschutz in der Nähe eingezeichnet.';
 return t}
// Gemeinde aus der Parzelle (BFS): BNO-Tabelle sofort wählen, auch wenn die Nutzungsplanung nicht antwortet; fremde Gemeinde → keine
function gemAus(){const g=G(),bfs=String((g.parzQ&&g.parzQ.bfs)||'').trim();if(!bfs)return;const M=C.M;M.pruef=M.pruef||{};if(M.pruef.gemBfs===bfs)return;
 M.pruef.gemBfs=bfs;const gem=PK[bfs]||'';if(M.pruef.gem!==gem){M.pruef.gem=gem;if(!gem||!BNO[gem].zonen[M.pruef.zone])M.pruef.zone=''}
 const gk=GK[bfs],B=gbno();if(gk&&B[gk]&&g.bno.gem!==gk){g.bno.gem=gk;g.bno.zone=''}}
const CACHE=new Map();// nach Ctrl+Z nicht nochmals laden
function planen(){gemAus();const R=ringLV();if(!R)return;const g=G(),k=keyOf(R);if(g.npl&&g.npl.key===k)return;
 if(CACHE.has(k)){g.npl=CACHE.get(k);anwenden();return}if(ST.busy)return;setTimeout(()=>{const R2=ringLV();if(R2&&(!G().npl||G().npl.key!==keyOf(R2))&&!ST.busy)laden(true)},300)}
H.refresh.push(planen);
H.start.push(()=>{ST.lauf++;ST.busy=false;ST.msg=''});

/* ================= Gewässerraum, Uferschutz, Hochwasser ================= */
const GW=/gewässerraum|ufer|gewässer/i,HW=/hochwasser/i;
function gewaesser(){const N=G().npl;if(!N)return[];return(N.ue||[]).filter(o=>GW.test(o.n+' '+o.kt)).concat((N.gn||[]).filter(o=>GW.test(o.n+' '+o.kt)))}
const hochwasser=()=>{const N=G().npl;return N?(N.ue||[]).filter(o=>HW.test(o.n+' '+o.kt)):[]};
const gwLinien=()=>{const N=G().npl;return N?(N.ul||[]).filter(o=>GW.test(o.n+' '+o.kt)):[]};

/* ================= Grenzabstandslinie ================= */
function reqs(){const g=G(),b=g.bno||{};return g.parz.map((_,i)=>{const e=g.edges[i]||{};return e.t==='s'?+b.str||0:e.gross&&+b.gag?+b.gag:+b.gak||0})}
let GA_C={k:'',L:[]};
// Linie aller Punkte mit dem verlangten Abstand (min über die Grenzen von Abstand − verlangt = 0), Marching Squares, verkettet
// Gerechnet im Bezug der Parzelle (Ursprung erster Grenzpunkt, Achse erste Grenze): Drehen und Schieben der Lage (siteRot) rechnet nicht neu,
// die fertige Linie wird nur mitgedreht (Christian 22.12.2026: CAD hing beim Drehen des Hauses).
function gaLinie(){const g=G(),P0=g.parz;if(P0.length<3)return[];const r=reqs();if(!r.some(v=>v>0))return[];
 const A=P0[0],an=Math.atan2(P0[1][1]-A[1],P0[1][0]-A[0]),co=Math.cos(an),si=Math.sin(an);
 const toW=q=>[A[0]+q[0]*co-q[1]*si,A[1]+q[0]*si+q[1]*co];
 const PL=P0.map(q=>{const x=q[0]-A[0],y=q[1]-A[1];return[+(x*co+y*si).toFixed(5),+(-x*si+y*co).toFixed(5)]});
 const k=JSON.stringify([PL,r]),kw=k+'|'+A[0]+','+A[1]+','+an;
 if(GA_C.k===k){if(GA_C.kw!==kw){GA_C.kw=kw;GA_C.W=GA_C.L.map(l=>({p:l.p.map(toW),zu:l.zu}))}return GA_C.W}
 const L=gaLokal(PL,r);GA_C={k,L,kw,W:L.map(l=>({p:l.p.map(toW),zu:l.zu}))};return GA_C.W}
function gaLokal(P,r){
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs),y0=Math.min(...ys),W=Math.max(...xs)-x0,Hh=Math.max(...ys)-y0,st=Math.max(.04,Math.max(W,Hh)/360),nx=Math.ceil(W/st)+3,ny=Math.ceil(Hh/st)+3,ox=x0-st,oy=y0-st;
 const F=new Float64Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=[ox+i*st,oy+j*st];let m=1e9,d0=1e9;for(let e=0;e<P.length;e++){const d=segD(p,P[e],P[(e+1)%P.length]);if(d<d0)d0=d;if(r[e]>0&&d-r[e]<m)m=d-r[e]}
  F[j*nx+i]=inPoly(p,P)?(m>1e8?d0:m):-d0}
 const pt=(i,j,i2,j2)=>{const a=F[j*nx+i],b=F[j2*nx+i2],t=a/(a-b);return[ox+(i+(i2-i)*t)*st,oy+(j+(j2-j)*t)*st]};
 const segs=[],kH=(i,j)=>'h'+i+'_'+j,kV=(i,j)=>'v'+i+'_'+j;const PT=new Map();const at=(key,f)=>{if(!PT.has(key))PT.set(key,f());return key};
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=F[j*nx+i]>0,b=F[j*nx+i+1]>0,c=F[(j+1)*nx+i+1]>0,d=F[(j+1)*nx+i]>0,cs=(a?1:0)|(b?2:0)|(c?4:0)|(d?8:0);if(cs===0||cs===15)continue;
  const B=()=>at(kH(i,j),()=>pt(i,j,i+1,j)),R=()=>at(kV(i+1,j),()=>pt(i+1,j,i+1,j+1)),T=()=>at(kH(i,j+1),()=>pt(i,j+1,i+1,j+1)),L=()=>at(kV(i,j),()=>pt(i,j,i,j+1));
  const ctr=(F[j*nx+i]+F[j*nx+i+1]+F[(j+1)*nx+i+1]+F[(j+1)*nx+i])/4>0;
  switch(cs){case 1:case 14:segs.push([L(),B()]);break;case 2:case 13:segs.push([B(),R()]);break;case 3:case 12:segs.push([L(),R()]);break;case 4:case 11:segs.push([R(),T()]);break;
   case 6:case 9:segs.push([B(),T()]);break;case 7:case 8:segs.push([L(),T()]);break;
   case 5:if(ctr){segs.push([L(),T()]);segs.push([B(),R()])}else{segs.push([L(),B()]);segs.push([R(),T()])}break;
   case 10:if(ctr){segs.push([L(),B()]);segs.push([R(),T()])}else{segs.push([B(),R()]);segs.push([L(),T()])}break}}
 // verketten
 const adj=new Map();segs.forEach((s,i)=>{for(const k of s){if(!adj.has(k))adj.set(k,[]);adj.get(k).push(i)}});const used=new Uint8Array(segs.length),L=[];
 for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=1;const ch=[segs[i][0],segs[i][1]];
  for(const dir of [1,0]){for(;;){const end=dir?ch[ch.length-1]:ch[0],nx2=(adj.get(end)||[]).find(q=>!used[q]);if(nx2==null)break;used[nx2]=1;const s=segs[nx2],o=s[0]===end?s[1]:s[0];if(dir)ch.push(o);else ch.unshift(o)}}
  const pts=ch.map(k=>PT.get(k));// Punkte ausdünnen (fast gerade)
  const out=[pts[0]];for(let q=1;q<pts.length-1;q++){const a=out[out.length-1],b=pts[q],c=pts[q+1];const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));if(cr>st*st*.02)out.push(b)}out.push(pts[pts.length-1]);
  if(out.length>1)L.push({p:out,zu:ch[0]===ch[ch.length-1]})}
 return L}
// Beschriftung direkt an der Grenzabstandslinie (Christian 26.12.2026: «GA muss direkt bei der Grenze stehen»):
// je gerades Stück der Linie (Bögen zusammengefasst) ein Text in der Mitte, parallel, auf der Seite zur Grenze
function gaTexte(){const g=G(),P=g.parz,r=reqs(),out=[];if(P.length<3)return out;
 const segD=(q,a,b)=>{const v=sub(b,a),L2=v[0]*v[0]+v[1]*v[1]||1,t=Math.max(0,Math.min(1,((q[0]-a[0])*v[0]+(q[1]-a[1])*v[1])/L2));return len(sub(q,add(a,mul(v,t))))};
 for(const l of gaLinie()){const p=l.p.filter((q,k)=>k===0||len(sub(q,l.p[k-1]))>.05);if(p.length<2)continue;
  // Stücke: Richtung ändert sich weniger als 20° je Knick
  const runs=[];let cur=[p[0],p[1]];for(let k=2;k<p.length;k++){const a=sub(cur[cur.length-1],cur[cur.length-2]),b=sub(p[k],p[k-1]),c=(a[0]*b[0]+a[1]*b[1])/((len(a)*len(b))||1);if(c>Math.cos(20*Math.PI/180))cur.push(p[k]);else{runs.push(cur);cur=[p[k-1],p[k]]}}runs.push(cur);
  for(const R of runs){let L=0;for(let k=1;k<R.length;k++)L+=len(sub(R[k],R[k-1]));if(L<4)continue;
   let h=L/2,m=R[0],v=sub(R[1],R[0]);for(let k=1;k<R.length;k++){const d=len(sub(R[k],R[k-1]));if(h<=d){v=sub(R[k],R[k-1]);m=add(R[k-1],mul(v,h/d));break}h-=d}
   const u=mul(v,1/(len(v)||1));let n=[-u[1],u[0]];/* zur Grenze: weg vom bebaubaren Bereich innerhalb der Linie */if(l.zu&&inPoly(add(m,mul(n,.3)),p))n=mul(n,-1);else if(!l.zu&&inPoly(add(m,mul(n,.3)),P)&&!inPoly(add(m,mul(n,-.3)),P))n=mul(n,-1);
   let bi=0,bd=1e9;for(let k=0;k<P.length;k++){const d=segD(m,P[k],P[(k+1)%P.length]);if(d<bd){bd=d;bi=k}}if(!r[bi])continue;
   if(out.some(o=>o.r===r[bi]&&len(sub(o.m,m))<6))continue;
   const e=g.edges[bi]||{};out.push({m,n,r:r[bi],ang:Math.atan2(u[1],u[0])*180/Math.PI,t:(e.t==='s'?'Strassenabstand ':e.gross&&(g.bno||{}).gag!==(g.bno||{}).gak?'gr. GA ':'GA ')+f2(r[bi])})}}
 return out}
/* ================= Zeichnen ================= */
const COL={ga:'#c2410c',gw:'#1f78b4',uf:'#1f78b4',hw:'#e67e22'};
function zeichnen(W,lw,fs,clipId,ohneGA,druck){const g=G();let o='';const pp=R=>R.map(q=>{const s=W(q);return s[0].toFixed(1)+','+s[1].toFixed(1)}).join(' ');
 if(g.npl&&g.o){const gw=gewaesser(),hw=hochwasser(),gl=gwLinien();
  if(gw.length||hw.length||gl.length){o+=`<defs><pattern id="${clipId}gw" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="${COL.gw}" stroke-width="1.2" stroke-opacity=".7"/></pattern></defs>`;
   const P=g.parz,beruehrt=L=>P.length>2&&(L.some(q=>inPoly(q,P))||P.some(q=>inPoly(q,L)));
   for(const z of gw){const L=z.R.map(toLoc);if(druck){if(beruehrt(L))o+=`<polygon data-gewraum="druck" points="${pp(L)}" fill="none" stroke="${COL.gw}" stroke-width="${lw(.18)}"/>`;continue}o+=`<polygon data-gewraum="1" points="${pp(L)}" fill="url(#${clipId}gw)" fill-opacity=".9" stroke="${COL.gw}" stroke-width="${lw(.25)}"><title>${esc(z.n)}</title></polygon>`}
   for(const z of gl){const L=z.L.map(toLoc);o+=`<polyline data-gewlinie="1" points="${pp(L)}" fill="none" stroke="${COL.gw}" stroke-width="${lw(.5)}" stroke-dasharray="8 3 2 3"><title>${esc(z.n)}</title></polyline>`}
   for(const z of hw){const L=z.R.map(toLoc);o+=`<polygon data-hwzone="1" points="${pp(L)}" fill="${COL.hw}" fill-opacity=".08" stroke="${COL.hw}" stroke-width="${lw(.25)}" stroke-dasharray="6 3"><title>${esc(z.n)}</title></polygon>`}
   // Beschriftung: eine je Art, an der Stelle nahe der Parzelle
   const lab=new Set();for(const z of gw){if(druck||lab.has(z.n))continue;lab.add(z.n);const L=z.R.map(toLoc),c=C.labelPt?C.labelPt(L):L[0],s=W(c);o+=`<text data-gewtxt="1" x="${s[0].toFixed(1)}" y="${s[1].toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT||'Arial'}" fill="${COL.gw}" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="2.5">${esc(kurz(z.n))}</text>`}}}
 if(g.parz.length>2&&!ohneGA/* mod:ug6 Grenzabstandslinie nur in der Situation, nie im Grundriss */){for(const l of gaLinie())o+=`<polyline data-galinie="1" points="${pp(l.p)}" fill="none" stroke="${COL.ga}" stroke-width="${lw(.13)}" stroke-dasharray="5 3"/>`/* feiner, Christian 24.12.2026 */;
  for(const t of gaTexte()){const s0=W(t.m),a=W(add(t.m,RT([1,0],t.ang))),nn=W(add(t.m,t.n)),nd=[nn[0]-s0[0],nn[1]-s0[1]],nl=Math.hypot(nd[0],nd[1])||1,off=fs*.9*1.05/* eine Schrifthöhe: ganz neben der Linie, auch wo das Haus auf der Linie steht; am Bildschirm fest */,s=[s0[0]+nd[0]/nl*off,s0[1]+nd[1]/nl*off],ang=Math.atan2(a[1]-s0[1],a[0]-s0[0])*180/Math.PI,an=ang>90?ang-180:ang<-90?ang+180:ang;
   o+=`<text data-gatxt="1" x="${s[0].toFixed(1)}" y="${s[1].toFixed(1)}" transform="rotate(${an.toFixed(1)} ${s[0].toFixed(1)} ${s[1].toFixed(1)})" font-size="${(fs*.9).toFixed(1)}" font-family="${C.FONT||'Arial'}" fill="${COL.ga}" text-anchor="middle" dominant-baseline="middle">${esc(t.t)}</text>`}}
 return o?`<g data-bauzone="1" pointer-events="none">${o}</g>`:''}
const kurz=n=>String(n).replace(/\s*\((orientierend)\)/i,' (orientierend)').replace(/aus Linie abgeleitet\s*/i,'');
H.sitUnter=H.sitUnter||[];
H.sitUnter.push(({W,LW,Fs,vp})=>{const dr=!!(vp||C.PRINTING);return zeichnen(W,LW,Fs(1.8),'sit',dr,dr)});// Druck wie Büropläne: ohne Grenzabstandslinie, Gewässerraum nur fein und nur wo er die Parzelle berührt (22.12.2026)
const grundLv=()=>{const L=C.M.levels.slice().sort((a,b)=>a.z-b.z);return(L.find(l=>Math.abs(l.z)<0.01)||L.find(l=>l.z+l.h>0.05)||L[0]||{}).id};
H.planDraw.push(lv=>{if(C.viewMode!=='plan'&&C.viewMode!=='beide')return'';if(lv!==grundLv())return'';return zeichnen(C.W2S,C.lw,Math.max(8,C.T(1.8)),'pl',!!C.inVP&&C.scale<100)});// Christian 22.12.2026: beim Zeichnen im Grundriss dieselben Angaben wie in der Situation (Planblatt: Grenzabstand nur im Baugesuchsplan ab 1:100, nicht im Werkplan)

/* ================= Prüfung ================= */
H.checks.push(()=>{const out=[];try{const g=G();if(!g.npl||!g.o)return out;const Hh=C.GEL.footHull();if(Hh.length<3)return out;
 const pts=Hh.concat(Hh.map((a,i)=>mul(add(a,Hh[(i+1)%Hh.length]),.5)));
 for(const z of gewaesser()){const L=z.R.map(toLoc);if(pts.some(p=>inPoly(p,L))){out.push(['f',`Gebäude im ${/uferschutz/i.test(z.n)?'Uferschutz':'Gewässerraum'}: ${z.n}. Bauten sind dort nicht zulässig (GSchG Art. 36a, GSchV Art. 41c; BNO).`,null,'Nutzungsplanung (geodienste.ch)']);break}}
 for(const z of hochwasser()){const L=z.R.map(toLoc);if(pts.some(p=>inPoly(p,L))){out.push(['w',`Gebäude in der ${z.n}: Öffnungen erhöht oder wasserdicht, Hochwasserschutznachweis.`,null,'BNO Hochwassergefahrenzone']);break}}
 const N=g.npl;if(N.zone&&!N.gem)out.push(['i',`BNO ${(g.parzQ&&g.parzQ.gem)||'der Gemeinde'} noch nicht im CAD: Zone «${N.zone.n}» – Grenzabstände und Höhen von Hand prüfen.`,null,'BNO']);
}catch(e){console.warn(e)}return out});

/* ================= Situation rechts ================= */
function boxHtml(){if(C.viewMode!=='sit')return'';const g=G(),N=g.npl;if(!ringLV()&&!N)return'';
 let h=`<div data-bzbox="1"><p class="ttl" style="margin-top:10px">Zone und Gewässer (Nutzungsplan)</p>`;
 if(ST.busy)h+=`<p class="sub">Nutzungsplanung wird geladen …</p>`;
 else if(N&&N.fehl)h+=`<p class="sub" style="color:#b45309">${esc(ST.msg||'geodienste.ch nicht erreichbar.')}</p>`;
 else if(N){const z=N.zone;h+=`<p class="sub" data-bzzone="1">${z?'<b>'+esc(z.n)+'</b>'+(z.anteil<100?' · '+z.anteil+' % der Parzelle'+(z.alle.length>1?' (Rest '+esc(z.alle.slice(1).map(o=>o.n).join(', '))+')':''):''):'Keine Zone gefunden.'}</p>`;
  if(z){if(N.gem&&N.zk){const T=BNO[N.gem],Z=T.zonen[N.zk];h+=`<p class="sub" data-bzbno="1">${esc(T.par)} · ${esc(Z.name)}: ${[Z.az!=null?'AZ '+Z.az:'',Z.fassadenhoehe!=null?'FH '+f2(Z.fassadenhoehe)+' m':'',Z.gesamthoehe!=null?'GH '+f2(Z.gesamthoehe)+' m':'',Z.ga_klein!=null?'Grenzabstand '+f2(Z.ga_klein)+(Z.ga_gross&&Z.ga_gross!==Z.ga_klein?' / '+f2(Z.ga_gross):'')+' m':''].filter(Boolean).join(' · ')}${Z.unsicher?' – '+esc(Z.unsicher):''}</p>`}
   else h+=`<p class="sub" data-bzbno="1" style="color:#b45309">${N.gem?'Zone nicht in der BNO-Tabelle '+esc(BNO[N.gem].gemeinde):'BNO '+esc((g.parzQ&&g.parzQ.gem)||'dieser Gemeinde')+' noch nicht hinterlegt'} – Werte unten von Hand.</p>`}
  const gw=gewaesser(),gl=gwLinien(),hw=hochwasser();
  h+=`<p class="sub" data-bzgew="1">${gw.length||gl.length?'<span style="color:#1f78b4">▨</span> '+esc([...new Set(gw.concat(gl).map(o=>kurz(o.n)))].join(', ')):'Kein Gewässerraum und keine Uferschutzzone in der Nähe.'}${hw.length?' · <span style="color:#e67e22">▭</span> '+esc([...new Set(hw.map(o=>o.n))].join(', ')):''}</p>`;
  h+=`<p class="sub"><span style="color:#c2410c">- - -</span> Grenzabstand (je Grenze: klein/gross/Strasse, Grenze anklicken zum Umstellen). Nutzungsplanung AG, geodienste.ch, ${esc(N.am)}.</p>`}
 h+=`<div class="btns"><button class="ib" data-bz="laden"${ST.busy?' disabled':''}>${N?'Zone neu laden':'Zone laden'}</button></div></div>`;return h}
function props(){if(C.viewMode!=='sit')return;const b=$('[data-bzbox]');if(b)b.outerHTML=boxHtml();else C.renderProps&&C.renderProps()}
H.propsAdd.push(()=>boxHtml());
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-bz]');if(!t)return;if(t.dataset.bz==='laden'){const g=G();if(g.npl)g.npl.key='';laden(false)}});
H.commands.push(s=>/^(zone|zone laden|nutzungsplan|bauzone)$/.test(s)?(laden(false),'Nutzungsplanung wird geladen …'):null);
/* ================= Zonenwerte aus BAUZENTRO (Einstellungen › Akquise) =================
   Christian 22.12.2026: «Ja, BAUZENTRO ist die Quelle». Führt das Büro die Gemeinde dort, gelten deren Werte
   (leer = gibt es dort nicht); die Tabellen im CAD bleiben nur Ersatz und liefern Zusätze (z. B. Villmergen § 7 Fussnote). */
const canon=c=>String(c||'').toUpperCase().replace(/[\s\-–.]/g,'').replace(/(III|II|I)$/,m=>({I:'1',II:'2',III:'3'})[m]);
const NAMEN=[[/^WG(\d)/,'Wohn- und Gewerbezone '],[/^WA(\d)/,'Wohn- und Arbeitszone '],[/^W(\d)/,'Wohnzone '],[/^K(\d)/,'Kernzone '],[/^D(\d)?$/,'Dorfzone '],[/^Z(\d)?$/,'Zentrumszone ']];
const nameAus=c=>{const k=canon(c);for(const [re,t] of NAMEN){const m=k.match(re);if(m)return(t+(m[1]||'')).trim()}return c};
// Akquise führt Zonen auch mit vollem Namen («Wohnzone I», «Wohn- / Arbeitszone WA II», «Wohnzone W1»): gleiche Zone wie das Kürzel, sonst gälten weiter die Werte im CAD
const knapp=t=>norm(t).trim().replace(/^(wa|wg|w) (?=\1)/,'').replace(/\s/g,'');
let BZ=null;
function bzZonen(D,bfs){if(!D||!Array.isArray(D.zonen)||!D.zonen.length)return false;bfs=String(bfs||(G().parzQ&&G().parzQ.bfs)||'').trim();if(!bfs)return false;
 const gem=PK[bfs]||('bz_'+bfs),gk=GK[bfs]||('bz_'+bfs),B=gbno(),q=`BAUZENTRO, Einstellungen › Akquise${D.stand?' ('+D.stand+')':''}`;
 const T=BNO[gem]||(BNO[gem]={gemeinde:D.gemeinde,bfs:+bfs,par:'BNO '+D.gemeinde,zonen:{}}),L=B[gk]||(B[gk]={g:D.gemeinde,s:'',z:{}});
 T.quelle=q;L.s=q;PK[bfs]=gem;GK[bfs]=gk;
 const v=x=>x===undefined?null:x;
 for(const z of D.zonen){const c=canon(z.code);if(!c)continue;
  const k=Object.keys(T.zonen).find(x=>canon(x)===c)||Object.keys(T.zonen).find(x=>knapp(T.zonen[x].name)===knapp(z.code))||z.code,o=T.zonen[k]||{name:nameAus(z.code)};
  Object.assign(o,{az:v(z.az),fassadenhoehe:v(z.fh),gesamthoehe:v(z.gh),gesamthoehe_flach:v(z.ghf),gebaeudehoehe:v(z.geb),firsthoehe:v(z.fi),ga_klein:v(z.gk??z.ga),ga_gross:v(z.gg??z.gk??z.ga),gebaeudelaenge:v(z.gl),vg:v(z.vg),es:z.es||o.es||null,quelle:q});
  if(z.hinweis)o.hinweisBZ=z.hinweis;T.zonen[k]=o;
  const lk=Object.keys(L.z).find(x=>canon(x)===c)||k,lo=L.z[lk]||{n:o.name};
  Object.assign(lo,{fh:v(z.fh),gh:v(z.gh),ghf:v(z.ghf),gbh:v(z.geb),fih:v(z.fi),gak:v(z.gk??z.ga),gag:v(z.gg??z.gk??z.ga),vg:v(z.vg)});L.z[lk]=lo}
 BZ={bfs,gem:D.gemeinde,n:D.zonen.length,q};
 const M=C.M;if(M&&M.pruef)M.pruef.gemBfs='';const g=G();if(g.npl&&g.npl.zone)ST.msg=anwenden()
 return true}
C.bzZonen=bzZonen;
C.bauzone={bzZonen,get bz(){return BZ},laden,anwenden,zoneKey,gaLinie,gewaesser,hochwasser,get busy(){return ST.busy},get msg(){return ST.msg}};
