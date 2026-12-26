// mod:pv – PV-Modul als Bauteil in der Dachaufsicht (Christian 25.12.2026: «Das wäre sogar ein weiteres Bauteil, das man einfügen könnte.
// PV-Modul … was wir alles schon verwendet haben, wie die Aufständerung ist … ein paar Einstellungen, die man individuell anpassen kann»).
// 1. Bibliothek › «PV-Anlage»: Klick in eine Dachfläche belegt sie, Ziehen legt ein eigenes Feld. Ein Feld = ein Element (M.symb, s:'pv',
//    lv '~DA' aus mod/dachaufsicht.js): nx × ny, Modul, Montageart, Neigung, Abstände. Grösse ergibt sich daraus, nie umgekehrt.
// 2. Module, die näher als der Randabstand am Dachrand oder zu nah an Kamin, Dachfenster, Gaube, Lift liegen, fallen von selbst weg und
//    kommen wieder, sobald Platz ist. Einzelne von Hand weglassen: Doppelklick auf das Modul oder Rechtsklick.
// 3. Masse und Quellen. Module: Datenblätter und Offerten des Büros. Flachdach: K2 D-Dome 6.10 (First 0.227, Gang 0.14–0.45, Rand ≥ 0.60,
//    Höhe ca. 0.265), S-Dome; Gründach: UK Modul ≥ 0.30 über Substrat, Gang ≥ 0.60, Gegenkante ≥ 0.10 (suissetec/Gebäudehülle/Swissolar);
//    novotegra Gründach 10°, Rand 0.50 zur Brüstung, 1.50 ohne. Bürovorgabe (Christian 25.12.2026 «PV passt»): Schrägdach Rand 0.30, Höhe UK 0.12, Abstand zu Aufbauten 0.20.
// 4. Meldung statt Baubewilligung: Art. 32a RPV (Schrägdach ≤ 0.20 über Dachfläche; Flachdach ≤ 1.00 über Dachrand und 45° zurückversetzt).
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,THREE=C.THREE,DEG=Math.PI/180;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const r5=v=>Math.round(v*1e5)/1e5,f2=v=>(Math.round(v*100)/100).toFixed(2),cm=v=>String(Math.round(v*1000)/10),esc=s=>C.esc(String(s??''));
const DA=()=>C.dachaufsicht?C.dachaufsicht.id:'~DA';

/* ================= 1. Module und Montage ================= */
// L × B × t in m, wp = Leistung, kg; ziegel: Indach-Modul, B = sichtbares Mass, liegt quer
export const MODULE={
 aiko490:{n:'AIKO Neostar 3S54 (A490-MCE54Mb)',L:1.762,B:1.134,t:.03,wp:490,kg:21.1},
 aiko480:{n:'AIKO Neostar G3 (A480-MCE54Mw)',L:1.762,B:1.134,t:.03,wp:480,kg:21},
 aiko465:{n:'AIKO Neostar 2S+ Glas-Glas (A465-MAH54Db)',L:1.757,B:1.134,t:.03,wp:465,kg:24.5},
 aiko460:{n:'AIKO Neostar 2S (A460-MAH54Mb)',L:1.757,B:1.134,t:.03,wp:460},
 trina455:{n:'Trina Vertex S+ (TSM-455NEG9R.28)',L:1.762,B:1.134,t:.03,wp:455,kg:21},
 dmegc455:{n:'DMEGC 455 Black Frame',L:1.762,B:1.134,t:.03,wp:455,kg:20.6},
 ms195:{n:'3S MegaSlate L 195 (Indach)',L:1.3,B:.825,t:.0065,wp:195,kg:16.3,ziegel:1},
 ms155:{n:'3S MegaSlate Q 155 (Indach)',L:1.3,B:.67,t:.0065,wp:155,kg:13.5,ziegel:1},
 ms145:{n:'3S MegaSlate M 145 (Indach)',L:.985,B:.825,t:.0065,wp:145,kg:12.4,ziegel:1},
 ms115:{n:'3S MegaSlate S 115 (Indach)',L:.985,B:.67,t:.0065,wp:115,kg:10.3,ziegel:1},
 eigen:{n:'Eigenes Modul',L:1.762,B:1.134,t:.03,wp:450}};
export const ART={dach:'Dachparallel aufgesetzt',indach:'Indach',ow:'Flachdach Ost-West',sued:'Flachdach einseitig geneigt'};
const flachA=a=>a==='ow'||a==='sued';
// Vorgaben je Montage und Untergrund; am Element steht nur, was davon abweicht
function vor(e){const a=e.art,M=MODULE[e.mod]||MODULE.aiko490,gr=e.gr==='gruen',V={neig:0,gang:0,first:0,fuge:M.ziegel?0:.02,hu:.12,rand:.3,hind:.2};
 if(a==='indach')V.hu=0;if(flachA(a))Object.assign(V,{neig:10,gang:gr||a==='sued'?.6:.3,first:gr?.1:.227,hu:gr?.3:.08,rand:.6});return V}
const w=(e,k)=>e[k]!=null&&isFinite(+e[k])?+e[k]:vor(e)[k];
const modul=e=>{const M=MODULE[e.mod]||MODULE.aiko490;return{...M,L:+e.ml||M.L,B:+e.mb||M.B,t:+e.mt||M.t,wp:+e.wp||M.wp}};
// Raster: a = Mass entlang der Reihe, c = Tiefe eines Moduls im Grundriss, T = Teilung der Reihe, E = Tiefe einer Einheit (Ost-West: zwei Module)
function raster(e){const M=modul(e),h=e.hoch?1:0,a=h?M.B:M.L,b=h?M.L:M.B,f=w(e,'fuge'),n=flachA(e.art)?w(e,'neig')*DEG:0,phi=flachA(e.art)?0:+e.dn||0,c=b*Math.cos(n||phi);
 const E=e.art==='ow'?2*c+w(e,'first'):c,g=flachA(e.art)?w(e,'gang'):f*Math.cos(phi);return{M,a,b,c,f,n,phi,E,Ty:E+g,Tx:a+f,g}}
const NX=e=>Math.max(1,Math.min(80,Math.round(+e.nx||1))),NY=e=>Math.max(1,Math.min(80,Math.round(+e.ny||1)));
function groesse(e){if(!e||!e.art)return[1.762,1.134];const r=raster(e);return[NX(e)*r.Tx-r.f,NY(e)*r.Ty-r.g]}
// Plätze: {i,j,k,x0,x1,y0,y1 (Feldmass, y nach unten = Falllinie), h0,h1 = Höhe UK an y0/y1}
function plaetze(e){const r=raster(e),o=[],hu=w(e,'hu'),s=r.b*Math.sin(r.n);for(let j=0;j<NY(e);j++)for(let i=0;i<NX(e);i++){const x0=i*r.Tx,x1=x0+r.a,y=j*r.Ty;
 if(e.art==='ow')o.push({i,j,k:0,x0,x1,y0:y,y1:y+r.c,h0:hu,h1:hu+s},{i,j,k:1,x0,x1,y0:y+r.E-r.c,y1:y+r.E,h0:hu+s,h1:hu});
 else o.push({i,j,k:0,x0,x1,y0:y,y1:y+r.c,h0:hu+s,h1:hu})}return o}

/* ================= 2. Dachflächen und Belegung ================= */
const gruenDach=()=>{const r=C.M.roof,t=r&&r.dt&&C.typen&&C.typen.get(r.dt);return!!t&&/begr[üu]n|substrat|gr[üu]ndach/i.test([t.name,...(t.layers||t.ly||[]).map(l=>l[2]||'')].join(' '))};
function flaechen(){let G;try{G=C.dachaufsicht&&C.dachaufsicht.geo()}catch(x){}if(!G)return[];const o=[];
 if(G.RG.entw)/* mod:dachwasser Gefälle in der Dämmung: ein Feld über beide Seiten, Füsse auf dem Belag */o.push({R:[G.RG.innen.slice()],z:G.RG.entw.zS,g:[0,0],steil:false,gr:gruenDach()?'gruen':'kies',dach:1,ra:Math.max(0,G.RG.zR-G.RG.zF)});
 else for(const x of G.D)for(const R of x.R)o.push({R,z:x.z,g:x.g,steil:len(x.g)>.09,gr:gruenDach()?'gruen':'kies',dach:1,ra:G.RG.rand&&len(x.g)<=.09?Math.max(0,G.RG.zR-x.z(R[0][0])):0/* OK Dachrand über OK Belag */});
 for(const s of G.S)for(const R of s.sicht)o.push({R,z:()=>s.t.ok,g:[0,0],steil:false,gr:s.t.s.belag==='gruen'?'gruen':'kies',terr:s});return o}
const imR=(p,R)=>C.inPoly(p,R[0])&&!R.slice(1).some(r=>C.inPoly(p,r));
const flaecheBei=(p,F)=>(F||flaechen()).find(f=>imR(p,f.R))||null;
const winkelZu=g=>{const l=len(g);if(l<1e-6)return 0;const D=mul(g,-1/l);return((Math.atan2(D[0],-D[1])/DEG)%360+360)%360};
const pvs=()=>(C.M.symb||[]).filter(e=>e.s==='pv'&&e.p&&!e.weg);
// Hindernisse: Aufbauten, Gauben, Symbole auf dem Dach, vorher gesetzte Felder
function hindernisse(e){const G=C.dachaufsicht&&C.dachaufsicht.geo(),o=[];if(!G)return o;for(const t of G.T)o.push({P:t.P});for(const P of G.GB)o.push({P});
 for(const s of C.M.symb||[])if(s.lv===DA()&&s.s!=='pv'&&s.p&&!s.ab){const b=Z.geoS(s).box;if(b)o.push({P:b})}
 for(const q of pvs()){if(e&&q.id===e.id)break;if(q.ab)continue;for(const m of module(q).M)if(!m.off)o.push({P:m.W,d:.02})}return o}
// Rechteck [x0,x1]×[y0,y1] (Feldmass) gegen Vieleck
function kreuzt(P,x0,x1,y0,y1){for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];let t0=0,t1=1,ok=true;for(const [p,d,lo,hi] of [[a[0],b[0]-a[0],x0,x1],[a[1],b[1]-a[1],y0,y1]]){if(Math.abs(d)<1e-12){if(p<=lo||p>=hi){ok=false;break}continue}let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>=t1){ok=false;break}}if(ok)return true}return false}
const EPS=1e-3;
function frei(m,R,HI,rand,hind){const x=(m.x0+m.x1)/2,y=(m.y0+m.y1)/2,r=Math.max(0,rand)-EPS;if(!imR([x,y],R)||R.some(q=>kreuzt(q,m.x0-r,m.x1+r,m.y0-r,m.y1+r)))return false;
 for(const h of HI){const d=(h.d??hind)-EPS;if(kreuzt(h.L,m.x0-d,m.x1+d,m.y0-d,m.y1+d)||C.inPoly([x,y],h.L)||C.inPoly(h.L[0],[[m.x0,m.y0],[m.x1,m.y0],[m.x1,m.y1],[m.x0,m.y1]]))return false}return true}
// Weltpunkt → Feldmass (y nach unten)
function lokal(e){const a=(e.rot||0)*DEG,ux=[Math.cos(a),Math.sin(a)],dv=[Math.sin(a),-Math.cos(a)],[W,D]=groesse(e);return p=>{const v=sub(p,e.p);return[dot(v,ux)+W/2,dot(v,dv)+D/2]}}
const CA=new Map();let CV='';
function module(e){const v=C.VER+'|'+(C.M.symb||[]).length;if(v!==CV){CV=v;CA.clear()}const key=JSON.stringify(e);let r=CA.get(key);if(r)return r;
 const X=Z.symXf({...e,mir:false}),L=lokal(e),F=flaecheBei(e.p),P=plaetze(e),aus=new Set(e.aus||[]);
 const HI=F?hindernisse(e).map(h=>({...h,L:h.P.map(L)})):[],R=F?F.R.map(q=>q.map(L)):null,rand=w(e,'rand'),hind=w(e,'hind');
 for(const m of P){m.hand=aus.has(m.i+','+m.j);m.off=m.hand||!F||!frei(m,R,HI,rand,hind);m.W=[[m.x0,m.y0],[m.x1,m.y0],[m.x1,m.y1],[m.x0,m.y1]].map(X)}
 // Ost-West: die beiden Module eines Dachs stehen aneinander, eines allein geht nicht
 if(e.art==='ow')for(let k=0;k<P.length;k+=2)if(P[k].off||P[k+1].off)P[k].off=P[k+1].off=true;
 r={F,M:P,n:P.filter(m=>!m.off).length};if(CA.size>200)CA.clear();CA.set(key,r);return r}
// Höhe über Meereshöhe des Modells: Eckpunkte UK (4) und OK (4)
function koerper(e,m,F){const t=modul(e).t,h=[m.h0,m.h0,m.h1,m.h1],b=m.W.map((p,i)=>[p[0],p[1],F.z(p)+h[i]+(e.art==='indach'?.005:0)]);return b.concat(b.map(p=>[p[0],p[1],p[2]+t]))}
const okUeber=e=>{const r=raster(e);return w(e,'hu')+r.b*Math.sin(r.n)+r.M.t};
const nordVon=p=>{const a=C.georef&&C.georef.toLV&&C.georef.toLV(p),b=a&&C.georef.toLV(add(p,[1,0]));if(!a||!b)return[0,1];const u=sub(b,a);return[u[1],u[0]]};// Modellrichtung, die nach Norden zeigt
const HR=['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'];
function richtung(p,v){const n=nordVon(p),az=Math.atan2(-cr(n,v),dot(n,v))/DEG;return HR[((Math.round(az/45)%8)+8)%8]}
function ausrichtung(e){const a=(e.rot||0)*DEG,d=[Math.sin(a),-Math.cos(a)];return e.art==='ow'?richtung(e.p,mul(d,-1))+'/'+richtung(e.p,d):richtung(e.p,d)}

// Vorgaben des Werkzeugs (zuletzt gewählt); lage 'auto' = was mehr Module gibt
const WZ={mod:'aiko490',art:'auto',lage:'auto'};
function neu(F,extra){const M=MODULE[WZ.mod],e={s:'pv',lv:DA(),mod:WZ.mod,mir:false,nx:1,ny:1};let a=WZ.art;if(a==='auto'||flachA(a)===F.steil)a=F.steil?(M.ziegel?'indach':'dach'):'ow';if(M.ziegel&&F.steil)a='indach';
 e.art=a;if(!F.steil||flachA(a))e.gr=F.gr;e.dn=flachA(a)?0:Math.atan(len(F.g));for(const k of ['ml','mb','mt','wp'])if(WZ[k]&&WZ.mod==='eigen')e[k]=WZ[k];Object.assign(e,extra);return e}
// Richtung auf dem Flachdach: gleichlaufend mit der längsten Kante; Ost-West bzw. Süd so gut es das Gebäude erlaubt
function drehung(F,art){if(F.steil)return r5(winkelZu(F.g));let b=0,u=[1,0];const q=F.R[0];q.forEach((p,i)=>{const v=sub(q[(i+1)%q.length],p);if(len(v)>b){b=len(v);u=v}});const w0=Math.atan2(u[1],u[0])/DEG,n=nordVon(q[0]),s=mul(n,-1/len(n)),o=[-s[1],s[0]];
 let best=0,bk=-9;for(let k=0;k<4;k++){const r=((w0+k*90)%360+360)%360,d=[Math.sin(r*DEG),-Math.cos(r*DEG)],v=art==='ow'?dot(d,o):dot(d,s);if(v>bk+1e-6){bk=v;best=r}}return r5(best)}
const lagen=e=>MODULE[e.mod].ziegel||flachA(e.art)&&WZ.lage==='auto'?[0]:WZ.lage==='auto'?[1,0]:[WZ.lage==='hoch'?1:0];
// Ganze Fläche belegen: Raster in mehreren Lagen versuchen, die mit den meisten Modulen gilt (bei gleich vielen die mittigste)
function belegen(F,basis){let best=null;const art=basis.art;for(const hoch of basis.hoch!=null?[basis.hoch]:lagen(basis)){const e={...basis,hoch,rot:F.steil||basis.rot==null?drehung(F,art):basis.rot,aus:undefined};
  const r=raster(e),a=e.rot*DEG,ux=[Math.cos(a),Math.sin(a)],dv=[Math.sin(a),-Math.cos(a)],Lo=p=>[dot(p,ux),dot(p,dv)],R=F.R.map(q=>q.map(Lo)),xs=R[0].map(p=>p[0]),ys=R[0].map(p=>p[1]),rd=w(e,'rand'),hi=w(e,'hind');
  const x0=Math.min(...xs)+rd,x1=Math.max(...xs)-rd,y0=Math.min(...ys)+rd,y1=Math.max(...ys)-rd,HI=hindernisse(e.id?e:null).map(h=>({...h,L:h.P.map(Lo)}));
  const nx=Math.min(80,Math.floor((x1-x0+r.f+EPS)/r.Tx)),ny=Math.min(80,Math.floor((y1-y0+r.g+EPS)/r.Ty));if(nx<1||ny<1)continue;
  const voll=R[0].length===4&&R.length===1&&!HI.length,N=voll?1:9,P=plaetze({...e,nx:nx+(voll?0:1),ny:ny+(voll?0:1)}),sx=x1-x0-(nx*r.Tx-r.f),sy=y1-y0-(ny*r.Ty-r.g);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const ox=N===1?x0+sx/2:x0+sx/2+(i-4)/8*r.Tx,oy=N===1?y0+sy/2:y0+sy/2+(j-4)/8*r.Ty;const ok=P.map(m=>frei({x0:m.x0+ox,x1:m.x1+ox,y0:m.y0+oy,y1:m.y1+oy},R,HI,rd,hi));if(art==='ow')for(let k=0;k<ok.length;k+=2)ok[k]=ok[k+1]=ok[k]&&ok[k+1];
   const S=P.filter((m,k)=>ok[k]);if(!S.length)continue;const k=S.length*1000-Math.abs(i-4)-Math.abs(j-4);const lw=S.length*r.M.wp;if(best&&(lw<best.lw||lw===best.lw&&k<=best.k))continue;
   const i0=Math.min(...S.map(m=>m.i)),i1=Math.max(...S.map(m=>m.i)),j0=Math.min(...S.map(m=>m.j)),j1=Math.max(...S.map(m=>m.j)),q={...e,nx:i1-i0+1,ny:j1-j0+1},[W,D]=groesse(q),cx=ox+i0*r.Tx+W/2,cy=oy+j0*r.Ty+D/2;q.p=add(mul(ux,cx),mul(dv,cy)).map(r5);best={lw,k,e:q}}}
 if(best)delete best.e.aus;return best&&best.e}
// Eigenes Feld: von der Ecke a Richtung b, so viele Module wie ins gezogene Rechteck passen
function ziehen(F,a,b){const e=neu(F);e.rot=drehung(F,e.art);e.hoch=lagen(e)[0];const r=raster(e),t=e.rot*DEG,ux=[Math.cos(t),Math.sin(t)],dv=[Math.sin(t),-Math.cos(t)],v=sub(b,a),X=dot(v,ux),Y=dot(v,dv);
 e.nx=Math.max(1,Math.floor((Math.abs(X)+r.f+EPS)/r.Tx));e.ny=Math.max(1,Math.floor((Math.abs(Y)+r.g+EPS)/r.Ty));const [W,D]=groesse(e);e.p=add(a,add(mul(ux,Math.sign(X||1)*W/2),mul(dv,Math.sign(Y||1)*D/2))).map(r5);return e}

/* ================= 3. Bibliothek und Zeichnung ================= */
const zahl=e=>module(e).n,kwp=e=>zahl(e)*modul(e).wp/1000;
C.aussen.dazu({pv:{g:'Haustechnik',n:'PV-Anlage (Solarmodule)',kw:'photovoltaik pv modul solar solaranlage panel dach strom aufständerung indach',w:1.762,d:1.134,innen:1,bau:1,nosit:1,ko:(W,D,h,t,n,e)=>e&&e.art?[]/* gesetzt: eigener Körper in Abschnitt 6 */:[C.aussen.form.Q(0,0,W,D,0,.03)],
 dr:(W,D,n,e)=>{if(!e||!e.art)return[['r',0,0,W,D,0,0],['l',[[0,D/2],[W,D/2]],0,1],...[1,2,3].map(i=>['l',[[W*i/4,0],[W*i/4,D]],0,1])];
  const o=[];for(const m of module(e).M)if(!m.off)o.push(['g',[[m.x0,m.y0],[m.x1,m.y0],[m.x1,m.y1],[m.x0,m.y1]],1,.16]);return o}}});
Z.SYM.pv.size=e=>groesse(e);Z.SYM.pv.sy=1;
const el=()=>{const e=C.sel&&C.findAny(C.sel);return e&&e.s==='pv'?e:null};
const inDA=lv=>C.viewMode==='plan'&&(lv||C.M.cur)===DA();
const wk=()=>C.tool==='symbol'&&Z.st&&Z.st.sym==='pv';
// Belegte Fläche im Feldmass
function belegt(e){const S=module(e).M.filter(m=>!m.off);return S.length?[Math.min(...S.map(m=>m.x0)),Math.min(...S.map(m=>m.y0)),Math.max(...S.map(m=>m.x1)),Math.max(...S.map(m=>m.y1))]:null}
// Abstand der belegten Fläche zum Dachrand, je Seite l/r/o/u: {d,a,b} (waagrecht gemessen)
function abstaende(e){const B=belegt(e),{F}=module(e);if(!B||!F)return{};const X=Z.symXf({...e,mir:false}),a=(e.rot||0)*DEG,ux=[Math.cos(a),Math.sin(a)],dv=[Math.sin(a),-Math.cos(a)],mx=B[0]+(B[2]-B[0])*.3,my=B[1]+(B[3]-B[1])*.3/* neben den Griffen */,o={};
 for(const [k,q,v] of [['l',[B[0],my],mul(ux,-1)],['r',[B[2],my],ux],['o',[mx,B[1]],mul(dv,-1)],['u',[mx,B[3]],dv]]){const p=X(q);let d=1e9;for(const R of F.R)R.forEach((s,i)=>{const g=sub(R[(i+1)%R.length],s),n=cr(v,g);if(Math.abs(n)<1e-9)return;const t=cr(sub(s,p),g)/n,y=cr(sub(s,p),v)/n;if(t>-1e-6&&y>=-1e-9&&y<=1+1e-9)d=Math.min(d,t)});if(d<1e8)o[k]={d,a:p,b:add(p,mul(v,d)),v}}return o}
C.TXX=C.TXX||{};C.TXX.pv={get(id,f){const e=C.findAny(id);if(!e)return null;const A=abstaende(e)[f];return A?f2(A.d):null},
 set(id,f,t){const e=C.findAny(id),A=e&&abstaende(e)[f];let v=parseFloat(String(t).replace(',','.'));if(!A||!isFinite(v))return C.say('Mass nicht erkannt.');if(v>=20)v/=100;if(v<w(e,'rand')-EPS)return C.say(`Randabstand ist ${f2(w(e,'rand'))} m. Kleiner: zuerst rechts den Randabstand ändern.`);
  e.p=add(e.p,mul(A.v,A.d-v)).map(r5);C.commit();C.say('PV-Feld verschoben: '+f2(v)+' m zum Dachrand.')}};
const text=(p,s,mm,x='',px=0)=>{const c=C.W2S(p),h=Math.max(px,C.T(mm));return`<text x="${c[0].toFixed(1)}" y="${(c[1]+h*.35).toFixed(1)}" font-size="${h.toFixed(1)}" font-family="${C.FONT}" text-anchor="middle" fill="#111" stroke="#fff" stroke-width="${(h*.3).toFixed(1)}" paint-order="stroke" stroke-linejoin="round"${x}>${esc(s)}</text>`};
function schild(e){const r=raster(e),n=zahl(e),B=belegt(e);if(!B)return'';const X=Z.symXf({...e,mir:false}),c=C.W2S(X([(B[0]+B[2])/2,(B[1]+B[3])/2])),h=C.T(2),T=[n+' PV-Module, '+(Math.round(kwp(e)*10)/10).toFixed(1)+' kWp',(e.art==='dach'?'dachparallel':e.art==='indach'?'Indach':Math.round(w(e,'neig')*10)/10+'° '+ausrichtung(e))+', '+f2(r.M.L)+' × '+f2(r.M.B)];
 const b=Math.max(...T.map(t=>t.length))*h*.55+h,k=h*1.3*T.length+h*.5;return`<g pointer-events="none" data-pvtxt="${e.id}"><rect x="${(c[0]-b/2).toFixed(1)}" y="${(c[1]-k/2).toFixed(1)}" width="${b.toFixed(1)}" height="${k.toFixed(1)}" fill="#fff" fill-opacity=".9"/>`+T.map((t,i)=>`<text x="${c[0].toFixed(1)}" y="${(c[1]+h*1.3*(i-(T.length-1)/2)+h*.35).toFixed(1)}" text-anchor="middle" font-size="${h.toFixed(1)}" font-family="${C.FONT}"${i?'':' font-weight="700"'}>${esc(t)}</text>`).join('')+'</g>'}
const linie=(a,b,x)=>{const p=C.W2S(a),q=C.W2S(b);return`<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" ${x}/>`};
let VS=null,DR=null;// Vorschau unter der Maus, laufendes Ziehen
const umr=(e,x)=>module(e).M.filter(m=>!m.off).map(m=>`<polygon points="${C.PL(m.W)}" ${x}/>`).join('');
H.planDraw.push(lv=>{if(lv!==DA())return'';let o='';for(const e of (C.M.symb||[]))if(e.s==='pv'&&e.lv===lv&&e.p){const S=C.sel===e.id&&!C.PRINTING;if(!e.ab&&!S)o+=schild(e);// angewählt stehen die Angaben rechts, die Mitte gehört dem Griff
   if(S)o+=module(e).M.filter(m=>m.off).map(m=>`<polygon points="${C.PL(m.W)}" fill="none" stroke="#9aa3ad" stroke-width="1" stroke-dasharray="4 3" pointer-events="none"/>`).join('');
   if((S||C.PRINTING)&&!e.ab)for(const [k,A] of Object.entries(abstaende(e))){if(A.d<.02)continue;const col=S?'#0a84ff':'#111',lwd=S?1:C.lw(.13),q=mul(A.v,0),n=[-A.v[1],A.v[0]],t=mul(n,C.pm(1));o+=`<g data-pvmass="${k}">`+linie(A.a,A.b,`stroke="${col}" stroke-width="${lwd}"`)+[A.a,A.b].map(p=>linie(sub(p,t),add(p,t),`stroke="${col}" stroke-width="${lwd}"`)).join('')+text(add(mul(add(A.a,A.b),.5),Math.abs(A.v[0])>.7?[0,S?9/C.pv.s:C.pm(1.6)]:q),f2(A.d),1.8,S?` data-tx="pv:${e.id}:${k}" style="cursor:text"`:'',S?11:0)+'</g>'}}
 if(C.PRINTING)return o;
 if(wk()&&VS)o+=`<g class="grip hint" pointer-events="none" data-pvvor="1">${umr(VS,'fill="#0a84ff22" stroke="#0a84ff" stroke-width="1"')}${schild(VS)}</g>`;
 const e=C.tool==='sel'&&el();if(e&&e.lv===lv){const X=Z.symXf({...e,mir:false}),[W,D]=groesse(e);for(const [k,q] of [['l',[0,D/2]],['r',[W,D/2]],['o',[W/2,0]],['u',[W/2,D]]]){const c=C.W2S(X(q));o+=`<circle class="grip" data-pvg="${k}" cx="${c[0]}" cy="${c[1]}" r="6.5" fill="#fff" stroke="#0a84ff" stroke-width="2" style="cursor:move"><title>Reihe dazu oder weg: ziehen</title></circle>`}}
 return o});

/* ================= 4. Maus ================= */
const hinweis=()=>C.say('PV-Anlage: Klick in eine Dachfläche belegt sie, Ziehen legt ein eigenes Feld. Esc beendet.');
function auf(){if(!C.dachaufsicht||!C.dachaufsicht.oeffnen()){C.say('Zuerst ein Dach setzen: PV-Module liegen auf dem Dach.');return false}return true}
H.toolOpt.push(t=>{if(t!=='symbol'||!Z.st||Z.st.sym!=='pv')return'';return'<div data-pvopt>'+`<h4>PV-Anlage</h4>${sel('Modul','mod',Object.entries(MODULE).map(([k,m])=>[k,m.n]),WZ.mod,'pvw')}${sel('Montage','art',[['auto','Automatisch nach Dach'],...Object.entries(ART)],WZ.art,'pvw')}${sel('Module','lage',[['auto','Automatisch'],['hoch','hochkant'],['quer','quer']],WZ.lage,'pvw')}<p class="sub">Klick in eine Dachfläche belegt sie. Ziehen legt ein eigenes Feld.</p></div>`});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-zsym="pv"]');if(b)setTimeout(()=>{if(wk()&&C.M.cur!==DA()&&auf()){if(!wk())Z.pick('pv')}if(wk()){C.toolOpt();hinweis()}},0)},true);// true: symbole3 hält den Klick in den Optionen an
function vorschau(p){const F=flaecheBei(p);if(!F)return null;const e=neu(F),k=JSON.stringify([C.VER,WZ,F.R[0][0],F.g,F.R[0].length]);if(vorschau.k!==k){vorschau.k=k;vorschau.e=belegen(F,e)}return vorschau.e}
let KL=null;// Doppelklick selbst erkennen: der erste Klick zeichnet neu, der Browser meldet dann keinen
function doppel(ev,p){const e=C.tool==='sel'&&inDA()&&el(),m=e&&modBei(e,p);if(!m){KL=null;return false}const a=KL;KL={id:e.id,t:ev.timeStamp,x:ev.clientX,y:ev.clientY};
 if(!a||a.id!==e.id||KL.t-a.t>450||Math.hypot(KL.x-a.x,KL.y-a.y)>6)return false;KL=null;einzeln(e,m);return true}
H.down.unshift((ev,p)=>{if(ev.button!==0||C.viewMode!=='plan')return false;if(!(ev.target.closest&&ev.target.closest('.grip'))&&doppel(ev,p))return true;const g=ev.target.closest&&ev.target.closest('[data-pvg]'),e=g&&el();
 if(e)DR={e,k:g.dataset.pvg,alt:JSON.parse(JSON.stringify(e))};else{if(!wk())return false;if(C.M.cur!==DA()){auf();return true}DR={a:p,F:flaecheBei(p),x:ev.clientX,y:ev.clientY,roh:p};if(DR.F&&!ev.altKey){const q=C.snapPoint(p,{faces:true,ends:true}).p;if(imR(add(q,mul(sub(p,q),.01)),DR.F.R))DR.a=q}}
 try{C.svg.setPointerCapture(ev.pointerId)}catch(_){}return true});
H.move.unshift((ev,p)=>{if(!DR){if(!wk()||!inDA())return false;if(Z.st){Z.st.cur=null;Z.st.pl=null}const v=vorschau(p);if(v!==VS){VS=v;C.renderPlan()}return true}
 if(!DR.e){if(Math.hypot(ev.clientX-DR.x,ev.clientY-DR.y)<6||!DR.F)return true;DR.zug=ziehen(DR.F,DR.a,p);VS=DR.zug;C.say(NX(VS)+' × '+NY(VS)+(VS.art==='ow'?' Doppelreihen':'')+', '+zahl(VS)+' Module');C.renderPlan();return true}
 // Griff: die Gegenseite bleibt stehen
 const e=DR.e,A=DR.alt,L=lokal(A)(p),[W,D]=groesse(A),r=raster(A),k=DR.k,qu=k==='l'||k==='r',Ty=qu?r.Tx:r.Ty,fu=qu?r.f:r.g,l=k==='l'?W-L[0]:k==='r'?L[0]:k==='o'?D-L[1]:L[1],n=Math.max(1,Math.min(80,Math.round((l+fu)/Ty))),n0=qu?NX(A):NY(A);
 setN(e,A,k,n,n0);DR.zug=true;C.say(NX(e)+' × '+NY(e)+', '+zahl(e)+' Module, '+f2(kwp(e))+' kWp');C.renderPlan();return true});
function setN(e,A,k,n,n0){const qu=k==='l'||k==='r',vorn=k==='l'||k==='o',r=raster(A),d=(n-n0)*(qu?r.Tx:r.Ty)/2*(vorn?-1:1),a=(A.rot||0)*DEG,v=qu?[Math.cos(a),Math.sin(a)]:[Math.sin(a),-Math.cos(a)];e[qu?'nx':'ny']=n;e.p=add(A.p,mul(v,d)).map(r5);
 if(A.aus)e.aus=A.aus.map(s=>{const q=s.split(',').map(Number);if(vorn)q[qu?0:1]+=n-n0;return q}).filter(q=>q[0]>=0&&q[1]>=0&&q[0]<NX(e)&&q[1]<NY(e)).map(q=>q.join(','))}
H.up.unshift(()=>{if(!DR)return false;const D=DR;DR=null;if(D.e){if(D.zug)C.commit();else C.renderPlan();return true}
 if(!D.F){C.say('Hier ist keine Dachfläche.');return true}const e=D.zug||belegen(D.F,neu(D.F));VS=null;vorschau.k='';if(!e||!zahl(e)){C.say('Hier hat kein Modul Platz (Randabstand '+f2(w(e||neu(D.F),'rand'))+' m).');C.renderPlan();return true}
 const x={id:C.nid('ZS'),...e};C.M.symb.push(x);C.commit();C.say(zahl(x)+' Module, '+f2(kwp(x))+' kWp. Anklicken: Griffe für Reihen, Masse antippen, rechts Modul und Aufständerung.');return true});
H.keys.unshift((ev,k)=>{if(k!=='escape')return false;if(!DR){VS=null;return false}if(DR.e){for(const x of Object.keys(DR.e))delete DR.e[x];Object.assign(DR.e,DR.alt)}DR=null;VS=null;C.renderPlan();return true});
const modBei=(e,p)=>{const q=lokal(e)(p);return module(e).M.find(m=>q[0]>=m.x0&&q[0]<=m.x1&&q[1]>=m.y0&&q[1]<=m.y1)};
function einzeln(e,m){const k=m.i+','+m.j,S=new Set(e.aus||[]);if(m.off&&!m.hand)return C.say('Hier hat kein Modul Platz: Randabstand oder Aufbau.');S.has(k)?S.delete(k):S.add(k);e.aus=[...S];if(!e.aus.length)delete e.aus;C.commit();C.say(zahl(e)+' Module, '+f2(kwp(e))+' kWp.')}
H.dbl.unshift((ev,p)=>{const e=C.tool==='sel'&&inDA()&&el(),m=e&&modBei(e,p);return!!m});
const neuBelegen=e=>{const F=flaecheBei(e.p);if(!F)return C.say('Das Feld liegt auf keiner Dachfläche.');const q=belegen(F,{...e});if(!q)return C.say('Kein Platz für ein Modul.');for(const k of ['nx','ny','p','rot'])e[k]=q[k];delete e.aus;C.commit();C.renderProps();C.say(zahl(e)+' Module, '+f2(kwp(e))+' kWp.')};
H.ctx.push((e,id,p)=>{if(!e||e.s!=='pv')return null;const m=p&&modBei(e,p),L=[];if(m&&(!m.off||m.hand))L.push({t:m.hand?'Modul wieder setzen':'Modul weglassen',f:()=>einzeln(e,m)});L.push({t:'Dachfläche ganz belegen',f:()=>neuBelegen(e)});if(e.aus)L.push({t:'Alle weggelassenen Module zurück',f:()=>{delete e.aus;C.commit()}});return L});

/* ================= 5. Eigenschaften ================= */
const sel=(t,k,L,v,at='pvk')=>`<div class="row"><label>${t}</label><select data-${at}="${k}">${L.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${esc(b)}</option>`).join('')}</select></div>`;
const ein=(t,k,v)=>`<div class="row"><label>${t}</label><input data-pvk="${k}" value="${v}" inputmode="decimal"></div>`;
H.propsAdd.push((e,id)=>{if(!e||e.s!=='pv'||!id)return'';const r=raster(e),M=r.M,D=module(e),weg=D.M.length-D.n,F=flachA(e.art);
 let h=`<div data-pv="box"><p class="sub" data-pvsum><b>${D.n} Module, ${f2(kwp(e))} kWp</b>, ${f2(D.n*M.L*M.B)} m² Modulfläche${weg?`, ${weg} ohne Platz oder weggelassen`:''}. Ausrichtung ${ausrichtung(e)}.</p>`;
 h+=sel('Modul','mod',Object.entries(MODULE).map(([k,m])=>[k,m.n]),e.mod)+(e.mod==='eigen'?ein('Länge cm','ml',cm(M.L))+ein('Breite cm','mb',cm(M.B))+ein('Dicke cm','mt',cm(M.t)):`<p class="sub">${cm(M.L)} × ${cm(M.B)} × ${cm(M.t)} cm${M.kg?', '+M.kg+' kg':''}</p>`)+ein('Leistung Wp','wp',M.wp);
 h+=sel('Montage','art',Object.entries(ART).filter(([k])=>!D.F||flachA(k)!==D.F.steil),e.art)+sel('Module','hoch',[['1','hochkant'],['0','quer']],e.hoch?'1':'0')+ein('Module je Reihe','nx',NX(e))+ein(e.art==='ow'?'Doppelreihen':'Reihen','ny',NY(e));
 if(F)h+=sel('Untergrund','gr',[['kies','Kies oder Folie'],['gruen','begrünt']],e.gr||'kies')+ein('Neigung °','neig',w(e,'neig'))+ein('Gang zwischen den Reihen cm','gang',cm(w(e,'gang')))+(e.art==='ow'?ein('Abstand am First cm','first',cm(w(e,'first'))):'');
 h+=ein('Fuge zwischen Modulen cm','fuge',cm(w(e,'fuge')))+(e.art==='indach'?'':ein('UK Modul über Dach cm','hu',cm(w(e,'hu'))))+ein('Randabstand cm','rand',cm(w(e,'rand')))+ein('Abstand zu Aufbauten cm','hind',cm(w(e,'hind')));
 h+=`<p class="sub">OK Modul ${cm(okUeber(e))} cm über Dach. ${F?(e.gr==='gruen'?'Vorgabe begrünt: UK 30 cm über Substrat, Gang 60 cm (suissetec, Swissolar). Rand 50 cm zur Brüstung, ohne Brüstung 150 cm (novotegra Gründach).':'Vorgabe nach K2 Dome 6.10: Rand mind. 60 cm.')+' Ballast und Windlast rechnet der Lieferant.':'Bürovorgabe: Rand 30 cm, UK 12 cm über Dach. Befestigung mit dem Lieferanten abstimmen.'}</p>`;
 return h+'<button type="button" class="ib" data-pvneu="1">Dachfläche ganz belegen</button></div>'});
const GR={neig:[0,45],gang:[0,5],first:[0,2],fuge:[0,.5],hu:[0,2],rand:[0,5],hind:[0,5],ml:[.3,3],mb:[.3,2],mt:[.003,.1],wp:[10,1000],nx:[1,80],ny:[1,80]},MM=new Set(['gang','first','fuge','hu','rand','hind','ml','mb','mt']);
document.addEventListener('change',ev=>{const t=ev.target;if(t.dataset&&t.dataset.pvw){WZ[t.dataset.pvw]=t.value;vorschau.k='';VS=null;C.toolOpt();return}
 const k=t.dataset&&t.dataset.pvk,e=k&&t.closest('#props')&&el();if(!e)return;const A=JSON.parse(JSON.stringify(e));
 if(k==='mod'){e.mod=t.value;for(const q of ['ml','mb','mt','wp','fuge'])delete e[q];const M=MODULE[e.mod];if(M.ziegel)e.hoch=0;if(!flachA(e.art))e.art=M.ziegel?'indach':e.art;WZ.mod=e.mod}
 else if(k==='art'){const F=flaecheBei(e.p),[W,D]=groesse(e);e.art=t.value;for(const q of ['neig','gang','first','hu','rand'])delete e[q];
  // Flachdach: Ost-West schaut nach Ost/West, einseitig nach Süd; das Feld dreht mit und füllt die gleiche Fläche
  if(F&&!F.steil){const d=((drehung(F,e.art)-(+A.rot||0))%180+180)%180,quer=d>45&&d<135;e.rot=drehung(F,e.art);const r=raster(e),b=quer?D:W,h=quer?W:D;e.nx=Math.max(1,Math.floor((b+r.f+EPS)/r.Tx));e.ny=Math.max(1,Math.floor((h+r.g+EPS)/r.Ty));delete e.aus}}
 else if(k==='gr'){e.gr=t.value;for(const q of ['gang','first','hu','rand'])delete e[q]}
 else if(k==='hoch')e.hoch=+t.value;
 else{let v=parseFloat(String(t.value).replace(',','.'));if(MM.has(k))v/=100;const [a,b]=GR[k];if(!(v>=a-1e-9&&v<=b+1e-9)){C.say(MM.has(k)?`Zwischen ${cm(a)} und ${cm(b)} cm.`:`Zwischen ${a} und ${b}.`);C.renderProps();return}
  if(k==='nx'||k==='ny')setN(e,A,k==='nx'?'r':'u',Math.round(v),k==='nx'?NX(A):NY(A));else{e[k]=r5(v);if(k==='wp'||k.length===2&&k[0]==='m')WZ[k]=e[k]}}
 C.commit();C.renderProps()});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-pvneu]'),e=b&&el();if(e)neuBelegen(e)});
// Dach geändert: Neigung nachführen, dachparallele Felder liegen immer in der Falllinie
H.refresh.push(()=>{if(DR||!C.M)return;let neu=false;const L=pvs();if(!L.length)return;const F=flaechen();for(const e of L){const f=flaecheBei(e.p,F);if(!f||flachA(e.art))continue;const dn=r5(Math.atan(len(f.g))),rt=f.steil?r5(winkelZu(f.g)):e.rot;if(Math.abs((+e.dn||0)-dn)>1e-4||Math.abs(((e.rot||0)-rt+540)%360-180)>.01){e.dn=dn;e.rot=rt;neu=true}}if(neu&&C.viewMode==='plan')C.renderPlan()});

/* ================= 6. 3D, Fassade, Schnitt ================= */
const FL=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],KA=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
const sichtbar=()=>pvs().filter(e=>!e.ab||C.M.pv==='umbau');
// Füsse unter den Modulecken (Flachdach), schematisch: Ballast und Schienen je nach Lieferant
function fuesse(e,P,F){const o=[],r=.02;if(!flachA(e.art))return o;for(let i=0;i<4;i++){const c=P[i],g=sub(P[(i+2)%4],c),q=add(c,mul(g,.08/len(g))),z0=F.z(q),z1=c[2];if(z1-z0<.01)continue;const B=[[-r,-r],[r,-r],[r,r],[-r,r]].map(d=>add(q,d));o.push(B.map(b=>[...b,z0]).concat(B.map(b=>[...b,z1])))}return o}
let MG=null,MR=null;
H.build3.push((model3,{pick})=>{if(C.cutTop)return;const g=[],gi=[],s=[],si=[];const vier=(a,ids,id,P,i,j,k,l)=>{for(const q of [i,j,k,i,k,l]){const v=C.T3(...P[q]);a.push(v.x,v.y,v.z)}ids.push(id,id)};
 for(const e of sichtbar()){const D=module(e),t=modul(e).t;if(!D.F)continue;for(const m of D.M){if(m.off)continue;const P=koerper(e,m,D.F);vier(g,gi,e.id,P,7,6,5,4);vier(s,si,e.id,P,0,1,2,3);for(const f of FL.slice(2))vier(s,si,e.id,P,...f);
   for(const Q of fuesse(e,P,D.F))for(const f of FL.slice(2))vier(s,si,e.id,Q,...f)}}
 const mesh=(a,ids,mat,n)=>{if(!a.length)return;const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(a,3));G.computeVertexNormals();const o=new THREE.Mesh(G,mat);o.userData.std=mat;o.userData.cap=C.capMat(mat,'pv'+n);o.userData.ids=ids;o.userData.sym2d=1;o.name='pv';o.castShadow=o.receiveShadow=true;model3.add(o);pick.push(o)};
 MG=MG||new THREE.MeshStandardMaterial({color:0x12161f,roughness:.25,metalness:.2,side:THREE.DoubleSide});MR=MR||new THREE.MeshStandardMaterial({color:0x2a2d31,roughness:.6,side:THREE.DoubleSide});mesh(g,gi,MG,'g');mesh(s,si,MR,'r')});
function huelle(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=Q=>{const o=[];for(const p of Q){while(o.length>1&&cr(sub(o[o.length-1],o[o.length-2]),sub(p,o[o.length-2]))<=1e-12)o.pop();o.push(p)}o.pop();return o};return[...h(P),...h(P.slice().reverse())]}
H.elevData.push(({E,items,U,Dp})=>{if(!/^(ansicht|schnitt)$/.test(C.viewMode))return;for(const e of sichtbar()){const D=module(e);if(!D.F)continue;const fd=D.F.steil?Math.min(...D.F.R[0].map(Dp))-.02:null;
 // Schnitt: eine Dachfläche, die vom Betrachter weg fällt, sieht man nur von unten, die Module darauf nicht
 const q0=D.F.R[0][0],weg=E.cut&&D.F.steil&&Dp(sub(q0,mul(D.F.g,1/len(D.F.g))))-Dp(q0)>1e-3;
 for(const m of D.M){if(m.off)continue;const P=koerper(e,m,D.F),ds=P.map(Dp),put=(d,L,fill)=>{const pts=huelle(L);if(pts.length<3)return;const us=pts.map(q=>q[0]);items.push({t:'p',fz:e.id,pv:1,d,pts,lw:.13,fill,u0:Math.min(...us),u1:Math.max(...us)})},uz=p=>[U(p),p[2]];const mi=Math.min(...ds),ma=Math.max(...ds);
  if(E.cut&&ma<=0)continue;if(E.cut&&mi<0){const L=[];for(const [i,j] of KA)if((ds[i]<=0)!==(ds[j]<=0)){const t=ds[i]/(ds[i]-ds[j]);L.push(uz(P[i].map((v,k)=>v+(P[j][k]-v)*t)))}put(.001,L,'#333');continue}if(weg)continue;
  put(fd!=null&&!E.cut?fd:fd!=null?Math.max(.002,fd):mi,P.map(uz),'#c9d0d8');for(const Q of fuesse(e,P,D.F)){const d=Math.min(...Q.map(Dp));if(!E.cut||d>0)put(d+.001,Q.map(uz),'#8a9099')}}}});

/* ================= 7. Prüfung, Liste, Angaben ================= */
function randMin(e){const D=module(e);if(!D.F)return 1e9;let d=1e9;for(const m of D.M)if(!m.off)for(const p of m.W)for(const R of [D.F.R[0]])R.forEach((a,i)=>{const v=sub(R[(i+1)%R.length],a),t=Math.max(0,Math.min(1,dot(sub(p,a),v)/(dot(v,v)||1)));d=Math.min(d,len(sub(p,add(a,mul(v,t)))))});return d}
H.checks.push(()=>{const o=[];for(const e of pvs()){if(e.ab)continue;const D=module(e),ok=okUeber(e);if(!D.F){o.push(['f','PV-Feld liegt auf keiner Dachfläche.',e.id]);continue}if(!D.n){o.push(['f','PV-Feld: kein Modul hat Platz.',e.id]);continue}
 if(!flachA(e.art)&&ok>.2+1e-6)o.push(['w',`PV-Module ragen ${cm(ok)} cm über die Dachfläche (mehr als 20 cm): Baubewilligung statt Meldung.`,e.id,'Art. 32a Abs. 1 RPV']);
 const ue=ok-(D.F.ra||0);if(!D.F.steil&&ue>1+1e-6)o.push(['w',`PV-Module liegen ${f2(ue)} m über OK Dachrand (mehr als 1 m): Baubewilligung statt Meldung.`,e.id,'Art. 32a Abs. 1bis RPV']);
 if(!D.F.steil&&randMin(e)<ue-1e-3)o.push(['w',`PV-Module sind von unten im Winkel von 45° sichtbar: Abstand zum Dachrand mind. ${f2(ue)} m (${D.F.ra?'ab OK Dachrand':'ohne Brüstung'} gerechnet).`,e.id,'Art. 32a Abs. 1bis RPV']);
 if(!D.F.steil&&e.gr==='gruen'&&w(e,'hu')<.3-1e-6)o.push(['w',`PV über Begrünung: Unterkante Modul ${cm(w(e,'hu'))} cm, empfohlen mind. 30 cm über Substrat.`,e.id,'suissetec / Swissolar'])}return o});
const alleTxt=()=>{const L=pvs().filter(e=>!e.ab&&zahl(e));return L.length?L.reduce((s,e)=>s+zahl(e),0)+' Module, '+f2(L.reduce((s,e)=>s+kwp(e),0))+' kWp':''};
function liste(){const L=C.listen&&C.listen.LISTS;if(!L)return false;if(L.pv)return true;L.pv={name:'PV-Module',rows:()=>pvs().filter(e=>!e.ab&&zahl(e)).map((e,i)=>{const M=modul(e),n=zahl(e);return{id:e.id,v:{nr:'PV '+(i+1),mod:MODULE[e.mod]?MODULE[e.mod].n:'',mass:cm(M.L)+' × '+cm(M.B)+' × '+cm(M.t),art:ART[e.art],neig:flachA(e.art)?w(e,'neig'):Math.round((+e.dn||0)/DEG*10)/10,ri:ausrichtung(e),n,wp:M.wp,kwp:kwp(e),A:n*M.L*M.B}}}),
  cols:[{k:'nr',n:'Feld'},{k:'mod',n:'Modul'},{k:'mass',n:'Masse cm'},{k:'art',n:'Montage'},{k:'neig',n:'Neigung °',z:1,d:0},{k:'ri',n:'Ausrichtung'},{k:'n',n:'Anzahl',z:1,s:1},{k:'wp',n:'Wp je Modul',z:1,d:0},{k:'kwp',n:'kWp',z:1,s:1,d:2},{k:'A',n:'Modulfläche m²',z:1,s:1,d:2}],fuss:()=>'Leistung aus den Datenblättern der Hersteller. Ertrag, Ballast und Windlast rechnet der Lieferant.'};return true}
if(!liste())H.start.push(liste);
C.pvAnlage={MODULE,ART,module,groesse,belegen,flaechen,neu,text:alleTxt,umrisse:()=>pvs().filter(e=>!e.ab&&zahl(e)).map(e=>Z.geoS(e).box),okUeber,abstaende,WZ};
// Die gezeichnete Dachfläche gehört unter die Bauteile: mit Terrassen trägt sie Gefällepfeile, beschr7 hob sie sonst als Beschriftung über die Module
if(C.beschr7&&!C.beschr7.cfg.flaeche.includes('g[data-da]'))C.beschr7.cfg.flaeche.push('g[data-da]');
