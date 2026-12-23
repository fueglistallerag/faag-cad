// mod:zoomhoehe – «Alles zeigen» und Höhenlinien ohne Gebäude (Christian 20.12.2026).
// 1. «Wenn ich so reinzoome oder reinscrolle, dass ich auch sagen kann, jetzt zeigen wir wieder alles»: wie AutoCAD/Revit
//    Doppelklick aufs Mausrad, Taste Pos1 (Home), Kürzel ZE/ZA/ZF (mod:plankopf2) und Knopf «Alles» in der Statusleiste neben dem
//    Massstab. Gilt in Grundriss, Schnitt, Fassade, Situation, Planblatt und 3D (Kamera auf das ganze Modell), Rand ca. 5 %.
//    Die Taste Z allein bleibt das Werkzeug Sperrzone (belegt).
// 2. «Aus dem Höhenmodell werden alle Punkte übernommen und nicht unterschieden, ob das Punkte von einem Gebäude oder Höhenlinien
//    sind … nur die Höhenlinie übernehmen und wo das Gebäude steht, echt ausblenden.»
//    · Geländemodell (TIN, mod:gelaende tinOf): Punkte in Gebäudegrundrissen (eigenes Gebäude, Nachbargebäude g.geb aus
//      mod:umgebung/Geometer/AV) zählen nicht – das Terrain wird unter den Gebäuden aus der Umgebung interpoliert (3D, Schnitt).
//      Die Rohdaten in g.tp bleiben unverändert (gilt auch für swissALTI3D aus der Adresse).
//    · Höhenlinien (Situation und Grundriss) werden an den Fassaden abgeschnitten (Clip mit Loch), keine Höhenpunkte im Gebäude.
//    · Import (mod:dtm, mod:geometer): Punkte in Gebäuden und Ausreisser (Sprung > 1.5 m zum Median der Nachbarn, Dach/Mauer)
//      werden verworfen, Hinweis «n Punkte auf Gebäuden/Mauern weggelassen».
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s);
const setView=v=>(C.setView||window.__cad.setView)(v);

/* =================================================================== 1) Gebäudegrundrisse */
const RAND=0.3;// Punkte bis 30 cm vor der Fassade gehören noch zum Gebäude (Dachvorsprung, Mischzellen im Raster)
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const segD=(p,a,b)=>{const vx=b[0]-a[0],vy=b[1]-a[1],L=vx*vx+vy*vy||1e-12,t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/L));return Math.hypot(a[0]+vx*t-p[0],a[1]+vy*t-p[1])};
const bb=P=>{let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;for(const q of P){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1]}return[x0,y0,x1,y1]};
let FP={key:null,L:[],B:null};
function gel(){return C.M&&C.M.gel}
let KQ={};
function fpKey(){const g=gel(),M=C.M;const geb=g&&g.geb||[];if(KQ.k&&KQ.v===C.VER&&KQ.J===C.J&&KQ.M===M&&KQ.g===(g&&g.geb)&&KQ.n===geb.length)return KQ.k;/* mod:tempo je Punkt gefragt: solange sich nichts gerührt hat, der gleiche Schlüssel */let s=C.tempo.geoKey()+'#';for(const o of geb)if(o)s+=(o.weg?'w':'')+(o.poly||[]).join(';')+'|';KQ={k:s,v:C.VER,J:C.J,M,g:g&&g.geb,n:geb.length};return s}// mod:tempo nur Geometrie, nicht jede Änderung (Tür, Möbel, Text)
// Liste {P,b}: Teile des eigenen Gebäudes (Wände, Räume über Terrain) und Nachbargebäude
function fuesse(){const k=fpKey();if(FP.key===k)return FP.L;const L=[],M=C.M;
 try{C.joints();for(const lv of M.levels){if(lv.z+lv.h<0.05)continue;
   M.walls.filter(w=>w.lv===lv.id).forEach(w=>C.wallPieces(w,(i,p)=>{if(p&&p.length>2)L.push(p.map(q=>[q[0],q[1]]))},{ganz:true}/* mod:tempo auch in Türen und Fenstern steht das Gebäude */));
   M.rooms.filter(r=>r.lv===lv.id&&r.poly&&r.poly.length>2).forEach(r=>L.push(r.poly.map(q=>[q[0],q[1]])))}}catch(e){console.warn(e)}
 const nE=L.length,g=gel();for(const o of (g&&g.geb)||[])if(o&&o.poly&&o.poly.length>2&&!o.weg)L.push(o.poly.map(q=>[q[0],q[1]]));
 FP={key:k,L:L.map((P,i)=>({P,b:bb(P),k:i>=nE?P.join(';'):''})),B:L.length?bb(L.flat()):null};return FP.L}
// Punkte in Kacheln von 4 m
const NG=new Map(),RA=new WeakMap();
function raster(P){let r=RA.get(P);if(r&&r.n===P.length)return r;const m=new Map(),q=v=>Math.floor(v/4);P.forEach((p,i)=>{const k=q(p[0])*1e6+q(p[1]);const a=m.get(k);a?a.push(i):m.set(k,[i])});
 r={n:P.length,um(b,rand,f){for(let x=q(b[0]-rand);x<=q(b[2]+rand);x++)for(let y=q(b[1]-rand);y<=q(b[3]+rand);y++)for(const i of m.get(x*1e6+y)||[])f(i)}};RA.set(P,r);return r}
function imTeil(p,f,rand){const b=f.b;if(p[0]<b[0]-rand||p[0]>b[2]+rand||p[1]<b[1]-rand||p[1]>b[3]+rand)return false;if(inPoly(p,f.P))return true;
 if(rand>0)for(let i=0;i<f.P.length;i++)if(segD(p,f.P[i],f.P[(i+1)%f.P.length])<rand)return true;return false}
// liegt p in einem Gebäude (mit Rand)?
function imGebaeude(p,rand=RAND){const L=fuesse(),B=FP.B;if(!B||p[0]<B[0]-rand||p[0]>B[2]+rand||p[1]<B[1]-rand||p[1]>B[3]+rand)return false;
 for(const f of L){const b=f.b;if(p[0]<b[0]-rand||p[0]>b[2]+rand||p[1]<b[1]-rand||p[1]>b[3]+rand)continue;if(inPoly(p,f.P))return true;
  if(rand>0)for(let i=0;i<f.P.length;i++)if(segD(p,f.P[i],f.P[(i+1)%f.P.length])<rand)return true}
 return false}
// Strecke a–b an den Gebäuden abschneiden: Stücke ausserhalb
function clip(a,b){const L=fuesse(),B=FP.B;if(!B)return[[a,b]];const sx0=Math.min(a[0],b[0]),sx1=Math.max(a[0],b[0]),sy0=Math.min(a[1],b[1]),sy1=Math.max(a[1],b[1]);
 if(sx1<B[0]||sx0>B[2]||sy1<B[1]||sy0>B[3])return[[a,b]];
 const F=L.filter(f=>!(sx1<f.b[0]||sx0>f.b[2]||sy1<f.b[1]||sy0>f.b[3]));if(!F.length)return[[a,b]];
 const dx=b[0]-a[0],dy=b[1]-a[1],T=[0,1];
 for(const f of F){const P=f.P;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],ex=q[0]-p[0],ey=q[1]-p[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-12)continue;
   const t=((p[0]-a[0])*ey-(p[1]-a[1])*ex)/den,u=((p[0]-a[0])*dy-(p[1]-a[1])*dx)/den;if(t>0&&t<1&&u>=0&&u<=1)T.push(t)}}
 T.sort((x,y)=>x-y);const out=[];let cur=null;
 for(let i=0;i+1<T.length;i++){const t0=T[i],t1=T[i+1];if(t1-t0<1e-9)continue;const m=[a[0]+dx*(t0+t1)/2,a[1]+dy*(t0+t1)/2];
  const drin=F.some(f=>m[0]>=f.b[0]&&m[0]<=f.b[2]&&m[1]>=f.b[1]&&m[1]<=f.b[3]&&inPoly(m,f.P));
  if(drin){cur=null;continue}const A=[a[0]+dx*t0,a[1]+dy*t0],Bq=[a[0]+dx*t1,a[1]+dy*t1];if(cur)cur[1]=Bq;else{cur=[A,Bq];out.push(cur)}}
 return out}

/* =================================================================== 2) Geländemodell ohne Gebäudepunkte */
const TC={};// je Terrainart: {P0,fk,ex,res}
function terrPts(kind,P0){if(kind==='neu'||!P0||P0.length<4)return P0;const tr=gel()&&gel().tri;if(tr&&tr.kind===kind&&tr.T&&tr.T.length)return P0;// Dreiecke des Geometers bleiben
const c=TC[kind],fk=fpKey();
 if(c&&c.P0===P0&&c.fk===fk)return c.res;
 const L=fuesse();if(!FP.B){TC[kind]={P0,fk,ex:'',res:P0};return P0}
 // mod:tempo je Grundriss nur die Punkte in seiner Umgebung; Nachbarhäuser je Punktwolke einmal (ändern sich beim Zeichnen nicht)
 const R=raster(P0),drin=f=>{let r=NG.get(f.k);if(r&&r.P0===P0)return r.I;const I=[];R.um(f.b,RAND,i=>{if(imTeil(P0[i],f,RAND))I.push(i)});if(f.k)NG.set(f.k,{P0,I});return I};
 if(NG.size>4000)NG.clear();const S=new Set();for(const f of L)for(const i of drin(f))S.add(i);const ex=[...S].sort((a,b)=>a-b);const ek=ex.join(',');
 if(c&&c.P0===P0&&c.ex===ek){c.fk=fk;return c.res}// gleiche Punkte weg: TIN bleibt (kein Neurechnen beim Zeichnen)
 let res=P0;if(ex.length&&P0.length-ex.length>=3){const s=new Set(ex);res=P0.filter((q,i)=>!s.has(i))}
 TC[kind]={P0,fk,ex:ek,res};return res}

/* ---------- Import: Gebäude und Ausreisser verwerfen ---------- */
// P: [[x,y,z]…] lokal, IX: Index der Originalpunkte (mod:import2), R: gelesene Datei (R.F = Dreiecke aus LandXML). Ergebnis {P,IX,nGeb,nAus,txt} oder null
function importFilter(P,IX,R){if(!P||P.length<8)return null;if(R&&R.F&&R.F.length)return null;// Dreiecke des Geometers (LandXML): seine Triangulation gilt
const keep=new Array(P.length).fill(true);let nGeb=0,nAus=0;
 fuesse();if(FP.B)for(let i=0;i<P.length;i++)if(imGebaeude(P[i])){keep[i]=false;nGeb++}
 // Ausreisser: Median der Nachbarn im Raster (Rasterweite = Median der nächsten Abstände)
 const idx=[];for(let i=0;i<P.length;i++)if(keep[i])idx.push(i);
 if(idx.length>=8){const cs=Math.max(.5,nnMed(idx.map(i=>P[i]))),r=Math.max(2,cs*2.3),grid=new Map(),key=(x,y)=>Math.floor(x/r)+'|'+Math.floor(y/r);
  for(const i of idx){const k=key(P[i][0],P[i][1]);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(i)}
  for(let it=0;it<2;it++){const weg=[];for(const i of idx){if(!keep[i])continue;const p=P[i],gx=Math.floor(p[0]/r),gy=Math.floor(p[1]/r),zs=[];
    for(let x=gx-1;x<=gx+1;x++)for(let y=gy-1;y<=gy+1;y++)for(const j of grid.get(x+'|'+y)||[]){if(j===i||!keep[j])continue;const q=P[j];if(Math.hypot(q[0]-p[0],q[1]-p[1])<=r)zs.push(q[2])}
    if(zs.length<4)continue;zs.sort((a,b)=>a-b);const m=zs.length%2?zs[zs.length>>1]:(zs[zs.length/2-1]+zs[zs.length/2])/2;if(Math.abs(p[2]-m)>1.5)weg.push(i)}
   if(!weg.length)break;for(const i of weg)keep[i]=false;nAus+=weg.length}}
 const n=nGeb+nAus;if(!n||P.length-n<3)return null;
 const P2=[],I2=[];for(let i=0;i<P.length;i++)if(keep[i]){P2.push(P[i]);if(IX)I2.push(IX[i])}
 return{P:P2,IX:IX?I2:null,nGeb,nAus,txt:n.toLocaleString('de-CH')+' Punkte auf Gebäuden/Mauern weggelassen'+(nGeb&&nAus?' ('+nGeb+' in Gebäudegrundrissen, '+nAus+' Sprünge > 1.5 m)':nAus?' (Sprünge > 1.5 m zu den Nachbarpunkten)':'')+'.'}}
function nnMed(Q){const n=Q.length,st=Math.max(1,Math.floor(n/200)),d=[];const c=Math.max(1,Math.sqrt(((bb(Q)[2]-bb(Q)[0])*(bb(Q)[3]-bb(Q)[1])||1)/n)),g=new Map(),k=(x,y)=>Math.floor(x/c)+'|'+Math.floor(y/c);
 Q.forEach((q,i)=>{const kk=k(q[0],q[1]);let a=g.get(kk);if(!a)g.set(kk,a=[]);a.push(i)});
 for(let i=0;i<n;i+=st){const p=Q[i],gx=Math.floor(p[0]/c),gy=Math.floor(p[1]/c);let m=1e18;for(let x=gx-2;x<=gx+2;x++)for(let y=gy-2;y<=gy+2;y++)for(const j of g.get(x+'|'+y)||[]){if(j===i)continue;const e=Math.hypot(Q[j][0]-p[0],Q[j][1]-p[1]);if(e>1e-6&&e<m)m=e}if(m<1e17)d.push(m)}
 d.sort((a,b)=>a-b);return d.length?d[d.length>>1]:c}
H.dtmFilter=H.dtmFilter||[];H.dtmFilter.push(importFilter);

/* =================================================================== 3) Alles zeigen */
function rahmen(sel){const sv=C.svg,R=sv.getBoundingClientRect();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,n=0;
 for(const el of sv.querySelectorAll(sel)){if(el.closest('[data-zhaus]'))continue;const r=el.getBoundingClientRect();if(!r.width&&!r.height)continue;if(r.width>R.width*40||r.height>R.height*40)continue;
  x0=Math.min(x0,r.left-R.left);y0=Math.min(y0,r.top-R.top);x1=Math.max(x1,r.right-R.left);y1=Math.max(y1,r.bottom-R.top);n++}
 return n?[x0,y0,x1,y1]:null}
// Bildschirm-Rahmen r (px) mit 5 % Rand einpassen
function einpassen(r){const sv=C.svg,Wd=sv.clientWidth||600,Hd=sv.clientHeight||400,w=Math.max(4,r[2]-r[0]),h=Math.max(4,r[3]-r[1]);
 const c=C.S2W((r[0]+r[2])/2,(r[1]+r[3])/2),f=Math.min(Wd*.9/w,Hd*.9/h);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=Math.max(1e-3,C.pv.s*f)}
function zweiD(){const vm=C.viewMode;
 if(vm==='sit'){if(C.GEL&&C.GEL.fitSit)C.GEL.fitSit();C.renderPlan();return}
 if(vm==='layout'){C.LPV.fit=false;C.renderPlan();return}
 if(C.blatt&&(vm==='plan'||vm==='beide')&&C.blattFit){C.blattFit();return}
 if(vm==='plan'||vm==='beide')C.fitPlan();else if((vm==='schnitt'||vm==='ansicht')&&C.fitElev)C.fitElev();
 C.renderPlan();
 // genau: alles Gezeichnete mit data-id (Bauteile, Masse, Texte) mit 5 % Rand, zweimal (Schriftgrössen hängen vom Zoom ab)
 for(let i=0;i<2;i++){const r=rahmen('[data-id]');if(!r)break;einpassen(r);C.renderPlan()}}
function allesZeigen(){const vm=C.viewMode;
 if(vm==='d3'||vm==='beide'){if(C.sketch&&C.sketch.alles)C.sketch.alles();else if(C.fit3)C.fit3()}
 if(vm!=='d3')zweiD();
 C.say('Alles zeigen ('+({plan:'Grundriss',beide:'Grundriss und 3D',schnitt:'Schnitt',ansicht:'Fassade',sit:'Situation',layout:'Planblatt',d3:'3D'}[vm]||'Ansicht')+'). Pos1 oder Doppelklick aufs Mausrad.')}
C.allesZeigen=allesZeigen;

// Doppelklick mit dem Mausrad im 2D (im 3D: mod:zeichnen3d)
let MID=null;
window.addEventListener('pointerdown',e=>{if(e.button!==1||!C.svg||!C.svg.contains(e.target))return;const now=performance.now();
 if(MID&&now-MID.t<500&&Math.hypot(e.clientX-MID.x,e.clientY-MID.y)<6){MID=null;e.preventDefault();e.stopImmediatePropagation();C.panSt=null;(C.allesZeigen||allesZeigen)();/* mod:unterlage3 mit Unterlagen */return}
 MID={t:now,x:e.clientX,y:e.clientY}},true);
window.addEventListener('mousedown',e=>{if(e.button===1&&C.svg&&C.svg.contains(e.target))e.preventDefault()},true);// kein Auto-Scroll
// Pos1 (Home)
H.keys.push((e,k)=>{if(k!=='home'||e.ctrlKey||e.metaKey||e.altKey)return false;const t=e.target;if(t&&(t.isContentEditable||(t.matches&&t.matches('input,select,textarea'))))return false;e.preventDefault();(C.allesZeigen||allesZeigen)();/* mod:unterlage3 */return true});
// Knopf «Alles» in der Statusleiste neben dem Massstab
const IC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>';
function knopf(){const g=document.querySelector('#stbar [data-stg="sc"]');if(!g||g.querySelector('#zhAlles'))return;const b=document.createElement('button');b.type='button';b.id='zhAlles';b.className='stb';
 b.title='Alles zeigen: ganzes Modell ins Bild (Pos1 oder Doppelklick aufs Mausrad)';b.innerHTML=IC+'<span>Alles</span>';
 b.addEventListener('click',e=>{e.stopPropagation();(C.allesZeigen||allesZeigen)()/* mod:unterlage3 */});g.appendChild(b)}
H.refresh.push(knopf);H.start.push(()=>setTimeout(knopf,0));
H.commands.push(s=>{if(/^(alles zeigen|zoom (alles|grenzen|extents?)|ganzes modell( zeigen)?|alles ins bild)$/.test(s)){setTimeout(()=>(C.allesZeigen||allesZeigen)(),0);/* mod:unterlage3 */return'Alles zeigen.'}return null});

/* =================================================================== Schnittstelle */
C.zoomhoehe={fuesse,imGebaeude,clip,terrPts,importFilter,allesZeigen};
C.zhClip=clip;C.terrPts=terrPts;C.zhIn=p=>imGebaeude(p);
