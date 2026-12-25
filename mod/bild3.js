// mod:bild3 – 3D-Bilder auf dem Planblatt (Christian 25.12.2026: «Zeichnungsstand machen und dann für den Plan die Visualisierung verbessert
// für den Ausdruck oder den Plan export erstellen»).
// Ansicht «vis:<id>»: id = Kamera (M.kameras, KA1 …) oder gespeicherter Standpunkt aussen (M.render.views mit id, SP1 …).
// Auf dem Blatt steht das schnelle Bild. Vor PDF, Druck, SVG, PNG und ZIP rechnet C.bild3.vorExport(Blätter) die schöne Fassung (C.fein.bild)
// in Druckauflösung, mit Restzeit und Abbrechen. Dieselbe Rechnung läuft nach dem Aufsetzen im Hintergrund, während weitergezeichnet wird. Der Schlüssel eines Bildes enthält Modell, Kamera, Sonne und Grösse: hat sich davon etwas geändert,
// wird neu gerechnet, nie ein altes Bild gedruckt. Bilder liegen nur im Arbeitsspeicher, nicht in der Datei.
const C=window.CAD,H=C.HOOKS,VX=C.VX,$=s=>document.querySelector(s),setView=v=>(C.setView||window.__cad.setView)(v);
const DPI=220,MAXPX=3600,SCHNELL=900,ZEIT=180000,BREITE=170;
const B=new Map();// `${id}` → {k,url,fein,w} letztes Bild je Ansicht
let ZAEHL=0,LAUF=null,CUR=null;
H.vpx=H.vpx||[];H.view=H.view||[];

const teil=v=>v.startsWith('vis:')?v.slice(4):null;
const punkte=()=>C.render.cfg().views;
function ziel(id){const K=(C.M.kameras||[]).find(k=>k.id===id);if(K)return{K,n:K.n,a:C.kamera.formV(K)};const V=punkte().find(v=>v.id===id);return V?{V,n:V.n,a:V.a||1.5}:null}
const breite=vp=>Math.max(30,Math.min(1100,+vp.bb||BREITE));

/* ================= Schlüssel: was das Bild bestimmt ================= */
const OHNE=new Set(['sheets','curSheet','kameras','render','cur','ans','secA']);
let MK={v:-1,m:null,k:''};
function hz(s){let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=(b*33^c)|0}return(a>>>0).toString(36)+(b>>>0).toString(36)+s.length}
function modell(){if(MK.v===C.VER&&MK.m===C.M)return MK.k;const kin=C.KINDS||[],m=C.M;MK={v:C.VER,m,k:hz(JSON.stringify(m,function(k,v){return this===m&&(OHNE.has(k)||kin.includes(k))?undefined:v}))};return MK.k}
function schluessel(id){const Z=ziel(id);if(!Z)return'';const r=C.render.cfg(),U=C.umwelt;const nur=o=>{const{n,zus,...q}=o;return q};
 return[modell(),JSON.stringify(nur(Z.K||Z.V)),r.ort,r.nord,Z.V?r.datum+'/'+r.std:'',U&&U.an&&U.an()?'u':''].join('|')}
const px=vp=>Math.min(MAXPX,Math.round(breite(vp)/25.4*DPI));

/* ================= Ansicht auf dem Blatt ================= */
const f2=v=>(+v).toFixed(2);
H.vpx.push({k:'vis',sc:100,ohneMst:true,
 list:()=>[...(C.M.kameras||[]).map(K=>['vis:'+K.id,'3D-Bild '+K.n]),...punkte().filter(v=>v.id).map(v=>['vis:'+v.id,'3D-Bild '+v.n])],
 title:a=>{const Z=ziel(a);return Z?Z.n:'3D-Bild'},setup(a,vp){CUR=[a,vp];C.viewMode='vis'}});
H.view.push(vm=>{if(vm!=='vis')return false;const [a,vp]=CUR,Z=ziel(a),W=C.svg.clientWidth,Hd=C.svg.clientHeight,w=C.T(breite(vp)),h=w/(Z?Z.a:1.5),x=(W-w)/2,y=(Hd-h)/2,b=B.get(a);
 const text=(t,dy=0)=>`<text x="${f2(W/2)}" y="${f2(Hd/2+C.T(dy))}" text-anchor="middle" font-size="${f2(C.T(3.5))}" font-family="${C.FONT}" fill="#555">${C.esc(t)}</text>`;
 C.svg.innerHTML=`<rect width="${W}" height="${Hd}" fill="#fff"/>`+(Z&&b?`<image x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" preserveAspectRatio="xMidYMid slice" href="${b.url}"/>`:
  `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="#eef1f4"/>`+(Z?text(Z.n)+text('3D-Bild, wird beim Export gerechnet',6):text('Diese Kamera gibt es nicht mehr')));return true});
{const o0=VX.vpOut,k0=VX.key,u0=VX.vpUI;VX.vpOut=()=>{CUR=null;if(o0)o0()};
 VX.key=()=>(k0?k0():'')+'/vis:'+ZAEHL;
 VX.vpUI=vp=>{const a=teil(vp.v);if(!a)return u0?u0(vp):'';const b=B.get(a),alt=b&&b.k!==schluessel(a);
  return C.row('Breite',`<input type="number" data-b3="bb" min="30" max="1100" step="5" value="${breite(vp)}" style="width:70px"> mm`)+
   `<p class="sub">${!b?'Noch kein Bild.':alt?'Das Modell hat sich seither geändert.':b.fein?'Fertig gerechnetes Bild.':'Schnelles Bild.'} Beim PDF, Drucken und Export rechnet das CAD die schöne Fassung von selbst.</p>
   <div class="btns"><button class="ib" data-b3="schnell">Vorschau auffrischen</button><button class="ib" data-b3="fein">Jetzt schön rechnen</button></div>`}}
H.views=H.views||{};H.views.vis={sc:100,title:a=>{const Z=ziel(a);return Z?Z.n:'3D-Bild'},hdr:()=>'3D-Bild',open:a=>oeffne(a),prep(){},render(){}};
async function oeffne(a){const Z=ziel(a);if(!Z)return;if(Z.K)return C.kamera.oeffnen(a);setView('d3');await C.setViz(true);C.render.standpunkt(a);C.render.sun();C.render.panel('viz')}

/* ================= Rechnen ================= */
// Aufnehmen: öffnet die Ansichten kurz wie von Hand und stellt alles zurück. Danach rechnet C.fein.auftrag an der Momentaufnahme, ohne die Ansicht.
async function aufnehmen(L,schnell){// L: [{a,w}] → [{a,w,k,url}] schnell, sonst [{a,w,k,J}]
 if(LAUF)throw new Error('Es wird schon ein 3D-Bild aufgenommen.');LAUF=true;const out=[];
 const vorher={v:C.viewMode,viz:C.viz,cur:C.M.cur,s:C.M.curSheet,l:C.LSEL,ka:C.kamera.an&&C.kamera.an.id},feinAn=C.fein.an,cam=C.cam,merk={p:cam.position.clone(),t:C.ctl.target.clone(),f:cam.fov,pol:C.ctl.maxPolarAngle,senk:C.render.cfg().senk};C.fein.an=false;
 try{for(const {a,w} of L){const Z=ziel(a);if(!Z)continue;const k=schluessel(a),h=Math.round(w/Z.a);
   if(C.kamera.an)C.kamera.zu();await oeffne(a);await new Promise(r=>setTimeout(r,60));C.scene;// 3D fertig aufbauen
   await C.render.mitGroesse(w,h,async(W,Hh)=>{if(schnell||!C.fein.geht())out.push({a,w,k,url:C.vis.durchgang(C.cam,W,Hh,'ansicht').toDataURL('image/jpeg',.93)});else out.push({a,w,k,J:C.fein.auftrag(C.cam,W,Hh)})})}
  return out}
 catch(e){for(const o of out)if(o.J)o.J.frei();throw e}
 finally{LAUF=null;if(C.kamera.an)C.kamera.zu();else C.render.panel('');cam.position.copy(merk.p);C.ctl.target.copy(merk.t);cam.fov=merk.f;C.ctl.maxPolarAngle=merk.pol;C.render.cfg().senk=merk.senk;cam.updateProjectionMatrix();
  C.fein.an=feinAn;if(C.viz!==vorher.viz)await C.setViz(vorher.viz);C.M.cur=vorher.cur;C.M.curSheet=vorher.s;if(vorher.ka)await C.kamera.oeffnen(vorher.ka);else{setView(vorher.v);C.LSEL=vorher.l;C.renderProps();C.renderPlan()}}}
const ablegen=(o,url,fein)=>{B.set(o.a,{k:o.k,url,fein,w:o.w});ZAEHL++;if(C.viewMode==='layout'){C.renderPlan();if(C.LSEL!=null&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#props')))C.renderProps()}};
async function vorschau(a){for(const o of await aufnehmen([{a,w:SCHNELL}],true))ablegen(o,o.url,false)}
// Schlange: ein Bild nach dem andern, im Hintergrund nur in Pausen von Maus und Tastatur. VORNE: ein Export wartet darauf
const Q=[];let AKT=null,VORNE=false,HALT=false;
async function schlange(){if(AKT)return;while(Q.length){const o=AKT=Q.shift();let ok=false;
  try{const c=await o.J.lauf({ms:C.bild3.zeit,ruhig:()=>!VORNE,halt:()=>HALT,ab:()=>o.ab||(!VORNE&&schluesselAlt(o)),fortschritt:(f,r)=>{o.f=f;o.r=r;stand()}});if(c&&!o.ab){ablegen(o,c.toDataURL('image/jpeg',.93),true);ok=true;o.ms=c.ms}}
  catch(e){console.error('3D-Bild',e);o.fehler=e}
  finally{HALT=false;o.J.frei();AKT=null;o.fertig(ok)}}stand()}
let SA={v:-1,m:null,b:false};function schluesselAlt(o){if(SA.v!==C.VER||SA.m!==C.M||SA.o!==o)SA={v:C.VER,m:C.M,o,b:schluessel(o.a)!==o.k};return SA.b}
async function einreihen(L){const neu=await aufnehmen(L);for(const o of neu){for(const q of [...Q,AKT])if(q&&q.a===o.a)q.ab=true;
   if(o.J){o.n=(ziel(o.a)||{}).n||'';o.p=new Promise(r=>o.fertig=r);Q.push(o)}else{ablegen(o,o.url,true);o.p=Promise.resolve(true)}}schlange();stand();return neu}
const dauer=s=>s>90?'noch etwa '+Math.round(s/60)+' Min.':s>=1?'noch etwa '+Math.ceil(s)+' s':'gleich fertig';
function stand(){const o=AKT||Q[0];if(!o){balken();return}const n=Q.filter(q=>!q.ab).length;balken(o.f||0,`3D-Bild «${o.n}»: ${o.f?Math.round(o.f*100)+' %, '+dauer(o.r):'wird vorbereitet'}${n&&AKT?', danach noch '+n:''}`)}
// Fortschritt: im Hintergrund klein unten rechts, vor einem Export über dem ganzen Fenster, damit nichts gezeichnet wird, was nicht im PDF ist
function balken(f,t){let d=$('#b3bar');if(f===undefined){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='b3bar';d.innerHTML='<div class="k"><b></b><div class="s"><i></i></div><div class="z"><button class="ib" data-b3l="halt" title="Hört auf zu verfeinern und nimmt das Bild, wie es jetzt ist">So nehmen</button><button class="ib" data-b3l="ab">Abbrechen</button></div></div>';document.body.appendChild(d);
  d.addEventListener('click',e=>{const b=e.target.closest('[data-b3l]');if(!b)return;if(b.dataset.b3l==='halt')HALT=true;else abbrechen()})}
 d.classList.toggle('vorne',VORNE);d.querySelector('b').textContent=t;d.querySelector('i').style.width=Math.round(f*100)+'%'}
function abbrechen(){for(const q of [...Q,AKT])if(q)q.ab=true}
{const s=document.createElement('style');s.textContent='#b3bar{position:fixed;right:14px;bottom:120px;z-index:400}#b3bar.vorne{inset:0;background:rgba(20,24,30,.35);display:flex;align-items:center;justify-content:center}#b3bar .k{background:#fff;border-radius:10px;padding:10px 12px;width:300px;max-width:90vw;box-sizing:border-box;box-shadow:0 6px 24px rgba(0,0,0,.22);font-size:12px}#b3bar.vorne .k{width:380px;padding:16px 18px;font-size:13px}#b3bar .s{height:6px;border-radius:3px;background:#e3e7ec;margin:9px 0;overflow:hidden}#b3bar .s i{display:block;height:100%;width:0;background:var(--akz,#0a84ff)}#b3bar .z{display:flex;gap:8px;justify-content:flex-end}';document.head.appendChild(s)}
window.addEventListener('keydown',e=>{if(!VORNE)return;e.stopPropagation();e.preventDefault();if(e.key==='Escape')abbrechen()},true);

// Vor jedem Export: fehlende und veraltete Bilder der Blätter schön rechnen. false = abgebrochen, dann wird nichts exportiert
async function vorExport(S){const N=new Map(),P=[];if(VORNE)return false;for(const s of S||[])for(const vp of s.vps||[]){const a=teil(vp.v);if(!a||!ziel(a))continue;const w=px(vp),k=schluessel(a),b=B.get(a);if(b&&b.fein&&b.k===k&&b.w>=w)continue;
  const q=[AKT,...Q].find(q=>q&&!q.ab&&q.a===a&&q.k===k&&q.w>=w);if(q){P.push(q);continue}N.set(a,Math.max(w,N.get(a)||0))}
 if(!N.size&&!P.length)return true;VORNE=true;balken(0,'3D-Bild wird vorbereitet …');
 try{if(N.size)P.push(...await einreihen([...N].map(([a,w])=>({a,w}))));stand();const R=await Promise.all(P.map(o=>o.p));if(R.every(Boolean))return true;
  const F=P.find(o=>o.fehler);C.say(F?'Das 3D-Bild konnte nicht gerechnet werden, darum kein Export: '+F.fehler.message:'Export abgebrochen, das 3D-Bild ist nicht gerechnet.');return false}
 catch(e){console.error('3D-Bild',e);C.say('Das 3D-Bild konnte nicht gerechnet werden, darum kein Export: '+e.message);return false}
 finally{VORNE=false;stand()}}

/* ================= Aufs Blatt setzen, Bedienung ================= */
async function aufsBlatt(){const K=C.kamera.an;let id=K&&K.id;if(!id)id=C.render.standpunktNeu();
 if(C.kamera.an)C.kamera.zu();if(!C.shCur()){const S=C.newSheet('A3');S.name='Visualisierung';C.M.curSheet=S.id}
 C.LPV.fit=false;setView('layout');C.vpAdd('vis:'+id);C.pbUI();await vorschau(id);const S=C.shCur(),vp=S.vps.find(v=>teil(v.v)===id);C.say(`«${ziel(id).n}» liegt auf Plan ${S.nr}. Das schöne Bild rechnet im Hintergrund, du kannst weiterzeichnen.`);if(C.bild3.hinten)await einreihen([{a:id,w:px(vp)}])}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-b3]');if(!b||b.tagName!=='BUTTON')return;const k=b.dataset.b3;
 try{if(k==='blatt')return await aufsBlatt();const S=C.shCur(),vp=S&&S.vps[C.LSEL],a=vp&&teil(vp.v);if(!a)return;if(k==='schnell')await vorschau(a);else await einreihen([{a,w:px(vp)}])}
 catch(q){console.error('3D-Bild',q);C.say('3D-Bild: '+q.message)}});
document.addEventListener('change',e=>{if(!e.target.dataset||e.target.dataset.b3!=='bb')return;const S=C.shCur(),vp=S&&S.vps[C.LSEL],v=+e.target.value;if(!vp||!(v>=30&&v<=1100))return C.renderProps();vp.bb=v;ZAEHL++;C.commitSel?C.commitSel():0;C.commit&&C.commit();C.renderPlan();C.renderProps()});
C.bild3={zeit:ZEIT/* höchstens je Bild, ms */,hinten:true/* nach «Aufs Planblatt» gleich im Hintergrund schön rechnen */,vorExport,einreihen,vorschau,abbrechen,schluessel,px,get bilder(){return B},get laeuft(){return !!LAUF},get rechnet(){return !!AKT||Q.length>0}};
