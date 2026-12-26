// mod:viz8 – ein Fenster «Visualisierung» (Christian 22.12.2026) mit zwei Wahlen:
//  Blick:  3D-Ansicht · eigenes Foto (mod/fotoab.js)      Bild: Exakt (Modell) · Stimmungsbild (KI)
// «Exakt» zeigt nur das Modell; «mit echtem Licht» rechnet der eigene PC (Pathtracing, mod/render.js). «Stimmungsbild» malt die KI
// des Büros (mod/bzserver.js): sie bekommt die Ansicht und dazu eine Karte (vorgabe) mit den Fenstern, Türen, Dächern und
// Nachbarhäusern, und das Ergebnis wird mit dem Modell verglichen (mod/vizpruef.js).
// C.vis: aufnahme() = Bild + Karte der aktuellen Ansicht; durchgang(cam,W,H,art) = ein Bild aus three (farbe, kat, normal, schatten, linien).
import {vergleichen,satzDe} from './vizpruef.js';
const C=window.CAD,H=C.HOOKS,T=C.THREE;
const V={art:'exakt',still:false};
// Seitenverhältnisse, die beide Bildmaschinen kennen – sonst schneiden oder strecken sie das Bild
export const FORM=[[16,9],[3,2],[4,3],[1,1],[3,4],[2,3],[9,16]];
const form=a=>FORM.reduce((b,f)=>Math.abs(Math.log(f[0]/f[1]/a))<Math.abs(Math.log(b[0]/b[1]/a))?f:b);
const masse=(a,lang)=>{const f=form(a),k=lang/Math.max(...f);return[Math.round(f[0]*k),Math.round(f[1]*k)]};
const KAT={wand:[1,0,0,1],dach:[0,1,0,2],oeff:[0,0,1,3],rahmen:[1,1,0,4],nwand:[1,0,1,5],ndach:[0,1,1,6],rest:[1,1,1,7]};
const KM={};for(const [k,c] of Object.entries(KAT)){KM[k]=new T.MeshBasicMaterial({color:new T.Color(c[0],c[1],c[2]),side:T.DoubleSide,fog:false,toneMapped:false})}
const NM=new T.MeshNormalMaterial({side:T.DoubleSide,flatShading:true}),TIEF=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,fog:false}),WEISS=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false,toneMapped:false}),
 SCHAT=new T.ShadowMaterial({opacity:.5,side:T.DoubleSide,fog:false,toneMapped:false});
const wurzel=o=>{while(o.parent&&o.parent!==C.scene)o=o.parent;return o};
function katVon(o,eigen){
 // mod:kamera im Raum gibt es nur Wand, Decke, Öffnung und Rahmen; Möbel, Böden und Treppen sind keine Wand
 if(C.kamera&&C.kamera.an&&(o.userData.sym2d||['floor','tile','hart','stair','holz','slab','roof'].some(k=>C.vmC.get(k)===(o.userData.std||o.material))))return'rest';
 if(o.name==='umw-wand'||o.name==='nachbargebaeude'||o.userData.nb!=null)return'nwand';if(o.name==='umw-dach')return'ndach';if(!eigen)return'rest';
 const m=o.userData.std||o.material;for(const [k,v] of C.vmC)if(v===m&&k.startsWith('fa_'))return'rahmen';/* mod:fensterfarbe */
 for(const [k,n] of[['glass','oeff'],['door','oeff'],['frame','rahmen'],['dach','dach'],['ziegel','dach'],['roof','dach'],['slab','rahmen'],['kamin','rahmen']])if(C.vmC.get(k)===m)return n;
 if(m&&(m.transparent||m.transmission>0))return'oeff';const c=m&&m.color;if(c&&!m.map&&.3*c.r+.59*c.g+.11*c.b<.12)return'rahmen';return'wand'}
// Bild in der Grösse W×H mit der Kamera cam; art siehe oben. Läuft in einem Zug, die Ansicht am Bildschirm merkt nichts davon.
function durchgang(cam,W,H2,art,o={}){const rd=C.renderer,sc=C.scene,pr=rd.getPixelRatio(),alt=[],bg=sc.background,fog=sc.fog,auto=rd.shadowMap.autoUpdate;const farbeKI=art==='farbe'||art==='ansicht';
 const setz=(m,k,v)=>{alt.push([m,k,m[k]]);m[k]=v};
 sc.traverse(m=>{if(m===sc)return;if(m.isLine||m.isLineSegments||m.isSprite||m.isPoints){if(m.visible&&!(o.linien&&m.userData.fotolinie))setz(m,'visible',false);return}if(!m.isMesh)return;const w=wurzel(m),eigen=w===C.model3;
  if(art==='ansicht')return;const baum=w.name==='baeume'||w.name==='deko',boden=w.name==='gelaende'||m.name==='umw-boden'||m===C.ground;
  // im Foto stehen die Bäume schon drin: nicht verdecken lassen (Vordergrund wird von Hand gemalt)
  if(o.foto&&baum){setz(m,'visible',false);return}
  if(art==='farbe'){if(!eigen)setz(m,'material',TIEF)}
  else if(art==='maske')setz(m,'material',eigen?WEISS:TIEF);
  else if(art==='schatten'){if(boden)setz(m,'material',SCHAT);else{setz(m,'material',TIEF);if(!eigen)setz(m,'castShadow',false)}}
  else if(art==='kat')setz(m,'material',KM[katVon(m,eigen)]);
  else if(art==='normal')setz(m,'material',NM);
  else if(art==='linien')setz(m,'material',TIEF)});
 const c=document.createElement('canvas');c.width=W;c.height=H2;
 try{if(art!=='ansicht'){sc.fog=null;sc.background=new T.Color(art==='schatten'?0xffffff:0x000000)}
  rd.setPixelRatio(1);rd.setSize(W,H2,false);rd.shadowMap.needsUpdate=true;cam.updateMatrixWorld();
  if(art==='ansicht'&&C.composer&&C.viz&&cam===C.cam){C.composer.setPixelRatio&&C.composer.setPixelRatio(1);C.composer.setSize(W,H2);C.composer.render()}else rd.render(sc,cam);
  c.getContext('2d').drawImage(rd.domElement,0,0)}
 finally{for(const [m,k,v] of alt.reverse())m[k]=v;sc.background=bg;sc.fog=fog;rd.shadowMap.autoUpdate=auto;rd.shadowMap.needsUpdate=true;rd.setPixelRatio(pr);if(C.composer&&C.composer.setPixelRatio)C.composer.setPixelRatio(pr);if(!V.still)zurueck()}
 return c}
// Grösse und Bild der Ansicht am Bildschirm wieder herstellen; V.still: das eigene Foto liegt darüber, erst beim Schliessen nötig
function zurueck(){C.size3();if(C.viewMode==='d3'||C.viewMode==='beide'){if(C.composer&&C.viz)C.composer.render();else C.renderer.render(C.scene,C.cam)}}
const daten=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
// Karte des Modells: Bauteilart und Fassade je Bildpunkt
function karte(cam,W,H2,o){const a=daten(durchgang(cam,W,H2,'kat',o)),n=daten(durchgang(cam,W,H2,'normal',o)),kat=new Uint8Array(W*H2),seite=new Uint8Array(W*H2),R=new Map();
 const tab={};for(const c of Object.values(KAT))tab[c[0]*4+c[1]*2+c[2]]=c[3];
 for(let i=0;i<W*H2;i++){const r=a[4*i],g=a[4*i+1],b=a[4*i+2],ok=v=>v<3||v>252;if(!(ok(r)&&ok(g)&&ok(b)))continue;const k=tab[(r>127)*4+(g>127)*2+(b>127)]||0;kat[i]=k;
  if(k===1||k===5){const q=(n[4*i]>>4)*256+(n[4*i+1]>>4)*16+(n[4*i+2]>>4);let s=R.get(q);if(!s&&R.size<250)R.set(q,s=R.size+1);seite[i]=s||0}}
 return{kat,seite,W,H:H2}}
// dieselbe Karte als Bild für die KI (Farben erklärt der Auftrag in BAUZENTRO, src/lib/ki-bild.ts)
const FARB=[[0,0,0],[255,220,0],[220,40,30],[0,90,255],[90,60,160],[150,150,150],[95,95,95],[0,0,0]];
function vorgabe(K){const c=document.createElement('canvas');c.width=K.W;c.height=K.H;const g=c.getContext('2d'),im=g.createImageData(K.W,K.H);for(let i=0;i<K.kat.length;i++){const f=FARB[K.kat[i]];im.data[4*i]=f[0];im.data[4*i+1]=f[1];im.data[4*i+2]=f[2];im.data[4*i+3]=255}g.putImageData(im,0,0);return c}
const png=c=>new Promise(q=>c.toBlob(q,'image/png'));
// Die aktuelle 3D-Ansicht, wie sie dasteht, ohne Auswahlfarben, Grenz- und Hilfslinien
async function aufnahme(lang=1536){if(!C.viz)await C.setViz(true);if(C.sel||(C.hl&&C.hl.size)){C.hl&&C.hl.clear();C.sel=null;C.refresh(true)}
 const cam=C.cam,K0=C.kamera&&C.kamera.an,[W,H2]=masse(K0?C.kamera.formV(K0):cam.aspect,lang),P=cam.projectionMatrix,alt=P.clone();
 if(K0){/* nur der Ausschnitt im Rahmen */const R=C.kamera.rahmen(K0),my=1-2*(R.y+R.h/2)/R.H;P.elements[0]*=R.W/R.w;P.elements[8]=0;P.elements[5]*=R.H/R.h;P.elements[9]=(P.elements[9]+my)*R.H/R.h}else P.elements[0]=P.elements[5]*H2/W;cam.projectionMatrixInverse.copy(P).invert();
 const st=V.still;V.still=true;// zwischen den Durchgängen nicht zurückstellen, sonst hätten Bild und Karte nicht denselben Ausschnitt
 try{const bild=durchgang(cam,W,H2,'ansicht'),K=karte(cam,W,H2,{});K.ref=daten(bild);return{bild,karte:K,blob:await png(bild),vorgabe:await png(vorgabe(K))}}
 finally{P.copy(alt);cam.projectionMatrixInverse.copy(P).invert();V.still=st;if(!st)zurueck()}}
// KI-Bild gegen die Karte prüfen. anders: Seitenverhältnis verändert, dann ist kein Vergleich möglich
async function pruefen(blob,K){const b=await createImageBitmap(blob);if(Math.abs(b.width/b.height/(K.W/K.H)-1)>.02)return{anders:true};const c=document.createElement('canvas');c.width=K.W;c.height=K.H;c.getContext('2d').drawImage(b,0,0,K.W,K.H);
 const e=vergleichen(daten(c),K.kat,K.seite,K.W,K.H,K.ref);e.W=K.W;e.H=K.H;e.text=satzDe(e);return e}

/* ---------- Kopf des Fensters (mod/render.js ruft C.vis.kopf in ui()) ---------- */
function kopf(){const KA=C.kamera&&C.kamera.an,s=(k,v,on,n,t)=>`<button class="ib${on?' on':''}" data-rd="${k}:${v}" title="${t}" style="flex:1">${n}</button>`;
 return`${KA?'':`<div class="r"><label>Blick</label>${s('blick','3d',true,'3D-Ansicht','Bild aus der jetzigen Blickrichtung')}${s('blick','foto',false,'Eigenes Foto …','Foto vom Bauplatz: das Haus wird genau an seinen Platz gesetzt, die Nachbarhäuser bleiben das Foto')}</div>`}
 <div class="r"><label>Bild</label>${s('art','exakt',V.art==='exakt','Exakt (Modell)','Zeigt genau das Modell, nichts erfunden, kostenlos')}${s('art','ki',V.art==='ki','Stimmung (KI)','Stimmungsbild: die KI des Büros malt die Ansicht aus; kostet je Bild etwas')}</div>
 <div style="color:#555;margin:2px 0 4px">${V.art==='exakt'?'Genau das Modell, nichts dazu erfunden. Kostenlos.':'Für Kunden, nicht als Nachweis. '+(KA?'Raum, Fenster und Möbel bleiben wie gezeichnet, die Fenster und Türen werden danach mit dem Modell verglichen.':'Fenster, Türen und Dach werden danach mit dem Modell verglichen.')}</div>`}
C.vis={V,durchgang,zurueck,karte,vorgabe,aufnahme,pruefen,masse,form,kopf,daten,png,vergleichen,satzDe};
