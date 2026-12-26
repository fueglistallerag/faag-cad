// mod:kamera – Kameraansicht innen (Christian 22.12.2026: «Kameraansicht innen … will ich schnell die Kamera setzen können und dann von
// dort her einen Ausschnitt machen, der gerade gezeichnet worden ist … Belichtung, Visualisierung, KI-Bild»).
// Grundriss: Werkzeug «Kamera», zwei Klicks (Standort, Blickrichtung). Die Ansicht zeigt den Raum genau so, wie er gezeichnet ist.
// Ansichten liegen in M.kameras (links «Kameras»); eingestellt wird im Fenster «Visualisierung» (mod/render.js ruft C.kamera.felder()),
// dort entstehen auch Bild und KI-Bild. C.kamera.an = offene Kamera (oder null); sie bestimmt Blick, Ausschnitt, Sonne und Helligkeit.
// Kamera: {id,n,lv,p:[x,y],r (Blickrichtung °, 0 = Ost, gegen Uhrzeiger),neig (°),h (Augenhöhe ab Boden),w (Bildwinkel waagrecht °),f:'3:2',
//  senk,datum,std,hell (Blendenstufen),kunst (Licht im Raum)}
const C=window.CAD,H=C.HOOKS,T=C.THREE,$=s=>document.querySelector(s),RAD=Math.PI/180;
const FORMATE=[['16:9','16:9 breit'],['3:2','3:2 Foto'],['4:3','4:3'],['1:1','1:1'],['3:4','3:4 hoch'],['2:3','2:3 hoch']];
const setView=v=>(C.setView||window.__cad.setView)(v),on3=()=>C.viewMode==='d3'||C.viewMode==='beide',imPlan=()=>(C.viewMode==='plan'||C.viewMode==='beide')&&!C.inVP;
const liste=()=>C.M.kameras||(C.M.kameras=[]),von=id=>liste().find(k=>k.id===id);
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const klemm=(v,a,b)=>Math.max(a,Math.min(b,v)),winkel=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])/RAD;
const raumBei=(lv,p)=>C.M.rooms.find(r=>r.lv===lv&&inPoly(p,r.poly));
const formV=K=>{const [a,b]=String(K.f||'3:2').split(':').map(Number);return a/b};
let AN=null,SEL=null,VOR=null,SETZ=null,ZIEH=null,LICHT=null,BODEN={k:'',z:0};

/* ---------- Speichern: eigener Rückgängig-Schritt, ohne das 3D neu aufzubauen ---------- */
let ZM=0;
function merken(sofort){clearTimeout(ZM);const tun=()=>{ZM=0;if(!C.M.kameras)return;C.VER++;C.undoS.push(C.lastSnap);if(C.undoS.length>100)C.undoS.shift();C.redoS=[];C.lastSnap=C.snap();C.save();C.refresh(false)};sofort?tun():ZM=setTimeout(tun,500)}

/* ---------- Setzen, Name ---------- */
function neu(lv,p,r){const L=liste(),raum=raumBei(lv,p),g=raum?raum.name:'Kamera';let n=g,i=2;while(L.some(k=>k.n===n))n=g+' '+i++;
 const nr=L.reduce((m,k)=>Math.max(m,+k.id.slice(2)||0),0)+1,R=C.render.cfg(),K={id:'KA'+nr,n,lv,p:[+p[0].toFixed(3),+p[1].toFixed(3)],r:+r.toFixed(1),neig:0,h:1.6,w:74,f:'3:2',senk:true,datum:R.datum,std:R.std,hell:0,kunst:false};
 L.push(K);return K}
function loeschen(id){const K=von(id);if(!K)return;if(AN===K)zu();C.M.kameras=liste().filter(k=>k!==K);if(SEL===id)SEL=null;merken(true);C.say(`Kamera «${K.n}» gelöscht. Rückgängig mit Ctrl+Z.`)}

/* ---------- Blick ---------- */
// OK Boden am Standort aus dem Modell (Podest, Absatz, Terrasse), Möbel zählen nicht
function boden(K){const k=[K.id,K.lv,K.p,C.VER,C.model3.uuid].join();if(BODEN.k===k)return BODEN.z;const lv=C.lvOf(K.lv)||C.M.levels[0];let z=lv.z;
 try{const rc=new T.Raycaster(C.T3(K.p[0],K.p[1],lv.z+1.2),new T.Vector3(0,-1,0),0,2.5),t=rc.intersectObjects(C.model3.children.filter(m=>m.isMesh&&!m.userData.sym2d))[0];if(t)z=t.point.y}catch(e){}
 BODEN={k,z};return z}
// Kamera auf K stellen. bild: genau der Ausschnitt (Bildformat); sonst passt der Ausschnitt als Rahmen in die Ansicht
// Rahmen in Bildpunkten: rechts vom Fenster «Visualisierung», damit es das Bild nicht verdeckt
const PANEL=350,LEISTE=46;
function rahmen(K){const W=C.host.clientWidth,Hh=C.host.clientHeight,a=formV(K),x0=W-PANEL>W*.45?PANEL:10,bw=W-x0-10,bh=Hh-LEISTE-10;let w=bw,h=w/a;if(h>bh){h=bh;w=h*a}return{W,H:Hh,w,h,x:x0+(bw-w)/2,y:LEISTE+(bh-h)/2}}
function stellen(K,asp,bild){const cam=C.cam,r=K.r*RAD,n=K.neig*RAD,tw=Math.tan(K.w*RAD/2);let f;
 if(bild){f=tw/formV(K);cam.clearViewOffset()}else{const R=rahmen(K);f=tw*R.H/R.w;cam.setViewOffset(R.W,R.H,-(R.x+R.w/2-R.W/2),-(R.y+R.h/2-R.H/2),R.W,R.H)}
 const fov=2*Math.atan(f)/RAD;if(cam.near!==.05||Math.abs(cam.fov-fov)>1e-6||Math.abs(cam.aspect-asp)>1e-6){cam.near=.05;cam.fov=fov;cam.aspect=asp}
 cam.position.copy(C.T3(K.p[0],K.p[1],boden(K)+K.h));C.ctl.target.copy(cam.position).add(C.T3(Math.cos(r)*Math.cos(n),Math.sin(r)*Math.cos(n),Math.sin(n)).multiplyScalar(4));
 cam.up.set(0,1,0);cam.lookAt(C.ctl.target);cam.updateProjectionMatrix();cam.updateMatrixWorld()}

/* ---------- Licht ---------- */
const tag=()=>{const a=C.render.sonne().alt,t=klemm((a+6)/16,0,1);return .02+.98*t*t*(3-2*t)};
// Leuchten: gezeichnete Deckenleuchten, Einbauleuchten, Lampendübel und Wandleuchten; Räume ohne Leuchte haben ein Licht in der Raummitte
function leuchten(K){const lv=C.lvOf(K.lv),out=[],L=(C.M.symb||[]).filter(s=>s.lv===K.lv&&s.p&&/^(lampe|einbau|auslass|wandleuchte|wandauslass)$/.test(s.s||''));
 for(const r of C.M.rooms.filter(r=>r.lv===K.lv)){const S=L.filter(s=>inPoly(s.p,r.poly));
  if(S.length)for(const s of S)out.push({r,p:s.p,k:1/Math.sqrt(S.length),wand:/^wand/.test(s.s)});
  else{const xs=r.poly.map(q=>q[0]),ys=r.poly.map(q=>q[1]);let p=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];if(!inPoly(p,r.poly))p=innen(r.poly)||p;out.push({r,p,k:1})}}
 // nur der eigene Raum und was offen daran anschliesst: durch die Fuge einer geschlossenen Tür soll kein Licht fallen
 const eig=raumBei(K.lv,K.p),offen=new Set(eig?[eig]:[]);if(eig)for(let n=0;n<3;n++)for(const o of C.M.open.filter(o=>o.art==='durchbruch')){const w=C.M.walls.find(w=>w.id===o.wall),I=w&&w.lv===K.lv&&C.infC.get(w.id);if(!I)continue;const A=raumBei(K.lv,C.pt(I,o.t,I.d[0]+.2)),B=raumBei(K.lv,C.pt(I,o.t,I.d[I.d.length-1]-.2));if(A&&B&&(offen.has(A)||offen.has(B))){offen.add(A);offen.add(B)}}
 return out.filter(q=>!eig||offen.has(q.r)).map(q=>({...q,z:q.wand?lv.z+1.9:null,d:Math.hypot(q.p[0]-K.p[0],q.p[1]-K.p[1])-(q.r===eig?1000:0)})).sort((a,b)=>a.d-b.d).slice(0,4)}
function innen(P){let best=null,bd=0;const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 for(let i=1;i<12;i++)for(let j=1;j<12;j++){const p=[x0+(x1-x0)*i/12,y0+(y1-y0)*j/12];if(!inPoly(p,P))continue;let d=1e9;for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length],l=(b[0]-a[0])**2+(b[1]-a[1])**2||1,t=klemm(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l,0,1);d=Math.min(d,Math.hypot(p[0]-a[0]-t*(b[0]-a[0]),p[1]-a[1]-t*(b[1]-a[1])))}if(d>bd){bd=d;best=p}}return best}
let LK='';
function lampen(){const K=AN,k=K&&K.kunst?[K.id,K.lv,K.p,C.VER,C.model3.uuid].join():'';if(k===LK)return;LK=k;if(LICHT){C.scene.remove(LICHT);LICHT.traverse(o=>{if(o.isLight)o.dispose()});LICHT=null}if(!k)return;
 LICHT=new T.Group();LICHT.name='kamera-licht';const M=C.model3.children.filter(m=>m.isMesh&&!m.userData.sym2d),lv=C.lvOf(K.lv);
 for(const q of leuchten(K)){let z=q.z;if(z==null){const t=new T.Raycaster(C.T3(q.p[0],q.p[1],lv.z+1.2),new T.Vector3(0,1,0),0,6).intersectObjects(M)[0];z=(t?t.point.y:lv.z+2.4)-.22}
  const l=new T.PointLight(0xffdcb4,9*q.k,0,2);l.position.copy(C.T3(q.p[0],q.p[1],z));l.castShadow=!C.TOUCH;l.shadow.mapSize.set(512,512);l.shadow.camera.near=.05;l.shadow.camera.far=15;l.shadow.bias=-.004;l.shadow.radius=4;LICHT.add(l)}
 C.scene.add(LICHT);C.renderer.shadowMap.needsUpdate=true;if(window.__render)window.__render.dirty=true}
// Helligkeit und Tageslicht; exp: Grundbelichtung des Bildes (Raster/gerechnetes Licht)
function belichten(exp){const K=AN,d=tag(),sc=C.scene;C.renderer.toneMappingExposure=exp*(1+.6*(1-d))*Math.pow(2,K.hell);sc.environmentIntensity=.6*d;sc.backgroundIntensity=d;return d}

// Innen sind Wände und Decken glatt gestrichen: das Relief des Aussenputzes nur ganz fein
const GLATT=new Map();function glatt(an){for(const k of['putz','slab','roof','kamin']){const m=C.vmC.get(k);if(!m||!m.normalScale)continue;if(an){if(!GLATT.has(m))GLATT.set(m,m.normalScale.x);m.normalScale.set(.05,.05)}else if(GLATT.has(m))m.normalScale.setScalar(GLATT.get(m))}if(!an)GLATT.clear()}

/* ---------- Ansicht öffnen und schliessen ---------- */
async function oeffnen(id){const K=von(id);if(!K)return;if(!C.lvOf(K.lv)){C.say('Das Geschoss dieser Kamera gibt es nicht mehr.');return}
 if(window.__render&&window.__render.on)C.render.fotoEnde();
 if(!AN){const c=C.cam;VOR={view:C.viewMode,viz:C.viz,cut:C.cutTop,sec:C.secOn,p:c.position.clone(),t:C.ctl.target.clone(),fov:c.fov,near:c.near,pol:C.ctl.maxPolarAngle,hemi:C.hemi.intensity}}
 AN=K;SEL=id;if(C.tool!=='sel')C.setTool('sel');C.sel=null;C.hl.clear();C.ctl.maxPolarAngle=Math.PI;C.cutTop=false;if(C.secOn)$('#sec').click();if(!on3())setView('d3');$('#view').classList.add('ka');
 await C.setViz(true);if(AN!==K)return;glatt(true);C.render.sun();C.render.panel('viz');bild();C.wake3();C.levelsUI?C.levelsUI():0;if(C.viewMode==='beide')C.renderPlan();C.say(`Kamera «${K.n}»: ziehen = umschauen, Mausrad = Ausschnitt enger oder weiter, Pfeiltasten = gehen. Esc = zurück.`)}
function zu(){if(!AN)return;const V=VOR;if(window.__render.on)C.render.fotoEnde();if(ZM)merken(true);AN=null;VOR=null;glatt(false);lampen();const c=C.cam;C.scene.backgroundIntensity=1;C.ctl.maxPolarAngle=V.pol;c.near=V.near;c.clearViewOffset();c.fov=V.fov;c.position.copy(V.p);C.ctl.target.copy(V.t);c.updateProjectionMatrix();
 C.cutTop=V.cut;$('#view').classList.remove('ka');const r=$('#kaR');if(r)r.style.display='none';C.render.panel('');C.render.sonneAus();C.size3();C.setViz(V.viz).then(()=>{if(V.sec&&!C.secOn)$('#sec').click()});C.wake3()}
const zurueck=()=>{const v=VOR&&VOR.view;zu();if(C.viewMode==='d3'&&v!=='d3')setView('plan')};
H.refresh.push(()=>{if(AN&&(!on3()||!von(AN.id)))zu();else if(AN)AN=von(AN.id)});// nach Rückgängig ist es ein neues Objekt
H.pb.push(()=>{if(AN&&!on3())setTimeout(()=>{if(AN&&!on3())zu()},0);return''});
// vor den übrigen Haken: Blick steht, bevor render.js die Senkrechten richtet
H.frame3.unshift(()=>{if(!AN||C.render.beschaeftigt())return false;const r=C.host.getBoundingClientRect();if(!r.width)return false;stellen(AN,C.host.clientWidth/C.host.clientHeight);if(C.secOn||C.cutTop){if(C.secOn)$('#sec').click();if(C.cutTop){C.cutTop=false;C.build3();C.applyClip()}}
 lampen();if(!window.__render.on){const d=belichten(1.1);C.hemi.intensity=.45*d}return false});

/* ---------- Rahmen des Bildes und Hinweis über der Ansicht ---------- */
function bild(){let d=$('#kaR');if(!d){d=document.createElement('div');d.id='kaR';d.innerHTML='<i></i><div class="b"><b></b><span></span><button class="ib" data-ka-zu title="Zurück (Esc)">Zurück</button></div>';C.host.appendChild(d);d.querySelector('[data-ka-zu]').onclick=zurueck;new ResizeObserver(()=>AN&&bild()).observe(C.host)}
 if(!AN){d.style.display='none';return}d.style.display='';const R=rahmen(AN);Object.assign(d.firstChild.style,{width:R.w+'px',height:R.h+'px',left:R.x+'px',top:R.y+'px'});
 d.querySelector('b').textContent=AN.n;d.querySelector('span').textContent='ziehen = umschauen · Mausrad = Ausschnitt · Pfeiltasten = gehen'}
const css=document.createElement('style');css.textContent=`#kaR{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}#kaR>i{position:absolute;box-sizing:border-box;border:1px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 0 0 4000px rgba(20,24,30,.42)}
#kaR .b{position:absolute;right:10px;top:10px;pointer-events:auto;background:#fff;border-radius:6px;padding:4px 6px 4px 10px;font-size:12px;display:flex;gap:8px;align-items:center;box-shadow:0 2px 8px rgba(0,0,0,.2)}#kaR .b span{color:#555}
#view.ka #d3bar,#view.ka #vcube,#view.ka #vcmode,#view.ka #three>.vlabel{display:none!important}#view.ka #three canvas{cursor:grab}
.kaS{cursor:move}.kaS .g{cursor:grab}`;document.head.appendChild(css);

/* ---------- Umschauen, Ausschnitt, gehen (nur in der Kameraansicht) ---------- */
const cv=e=>AN&&e.target===C.renderer.domElement;
let BL=null;const nachher=()=>{bild();C.wake3();if(C.viewMode==='beide')C.renderPlan();merken()};
window.addEventListener('pointerdown',e=>{if(!cv(e))return;e.stopPropagation();e.preventDefault();if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();BL={x:e.clientX,y:e.clientY,r:AN.r,n:AN.neig,k:AN.w/rahmen(AN).w,b:0}},true);
window.addEventListener('pointermove',e=>{if(!AN){BL=null;return}if(!BL){if(cv(e))e.stopPropagation();return}e.stopPropagation();const dx=e.clientX-BL.x,dy=e.clientY-BL.y;if(Math.abs(dx)+Math.abs(dy)<3&&!BL.b)return;BL.b=1;AN.r=+(((BL.r+dx*BL.k)%360+360)%360).toFixed(2);AN.neig=+klemm(BL.n+dy*BL.k,-50,50).toFixed(2);C.wake3()},true);
window.addEventListener('pointerup',e=>{if(BL){const b=BL.b;BL=null;e.stopPropagation();if(b)nachher()}else if(cv(e))e.stopPropagation()},true);
for(const t of ['click','dblclick','contextmenu'])window.addEventListener(t,e=>{if(cv(e)){e.stopPropagation();e.preventDefault()}},true);
window.addEventListener('wheel',e=>{if(!cv(e))return;e.stopPropagation();e.preventDefault();AN.w=Math.round(klemm(AN.w*(e.deltaY>0?1.06:1/1.06),15,105)*10)/10;felderNeu();nachher()},{capture:true,passive:false});
const tippt=()=>{const a=document.activeElement;return a&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)&&a.type!=='range'&&a.type!=='checkbox'};
window.addEventListener('keydown',e=>{if(!AN)return;if(e.key==='Escape'){if($('#bzKiDlg')&&$('#bzKiDlg').style.display!=='none')return;e.stopPropagation();e.preventDefault();if(tippt())document.activeElement.blur();else zurueck();return}
 if(tippt()||!/^Arrow/.test(e.key)||document.activeElement&&document.activeElement.type==='range')return;e.stopPropagation();e.preventDefault();const s=e.shiftKey?.5:.1,r=AN.r*RAD+{ArrowUp:0,ArrowDown:Math.PI,ArrowLeft:Math.PI/2,ArrowRight:-Math.PI/2}[e.key];AN.p=[+(AN.p[0]+Math.cos(r)*s).toFixed(3),+(AN.p[1]+Math.sin(r)*s).toFixed(3)];nachher()},true);

/* ---------- Einstellungen im Fenster «Visualisierung» ---------- */
const mm=w=>Math.round(18/Math.tan(w*RAD/2));
const blende=v=>(v>0?'+':'')+String(v);
function felder(){const K=AN;return`<div class="r"><label>Name</label><input type="text" id="ka_n" value="${C.esc(K.n)}" style="flex:1;min-width:0"><button class="ib" data-ka="weg" title="Diese Kamera löschen">Löschen</button></div>
 <div class="r"><label>Ausschnitt</label><select id="ka_f">${FORMATE.map(([k,n])=>`<option value="${k}"${K.f===k?' selected':''}>${n}</option>`).join('')}</select><input type="range" id="ka_w" min="15" max="105" step="1" value="${K.w}" style="width:86px" aria-label="Bildwinkel"><b id="ka_wt">${mm(K.w)} mm</b></div>
 <div class="r"><label>Augenhöhe</label><input type="number" id="ka_h" min="0.3" max="4" step="0.05" value="${K.h.toFixed(2)}" style="width:64px"> m <label style="min-width:0;margin-left:6px"><input type="checkbox" id="ka_senk"${K.senk?' checked':''}> Senkrechte gerade</label></div>
 <div class="r"><label>Helligkeit</label><input type="range" id="ka_hell" min="-2" max="3" step="0.25" value="${K.hell}" style="width:120px"><b id="ka_ht">${blende(K.hell)}</b></div>
 <div class="r"><label>Licht</label><label style="min-width:0"><input type="checkbox" id="ka_kunst"${K.kunst?' checked':''}> Licht im Raum eingeschaltet</label></div>`}
function felderNeu(){const w=$('#ka_w');if(w&&AN){w.value=AN.w;$('#ka_wt').textContent=mm(AN.w)+' mm'}}
function eingabe(e){const t=e.target,K=AN;if(K&&t.id==='st_vp'){K.zus=t.value.trim();merken();return true}// Ergänzung fürs KI-Bild (mod/studie.js)
 if(!K||!t.id||!t.id.startsWith('ka_'))return false;const v=t.value;
 if(t.id==='ka_n'){if(v.trim())K.n=v.trim()}else if(t.id==='ka_f')K.f=v;else if(t.id==='ka_w'){K.w=+v;$('#ka_wt').textContent=mm(K.w)+' mm'}
 else if(t.id==='ka_h'){const h=+String(v).replace(',','.');if(!(h>=.3&&h<=4)){if(e.type==='change')t.value=K.h.toFixed(2);return true}K.h=h}
 else if(t.id==='ka_senk')K.senk=t.checked;else if(t.id==='ka_hell'){K.hell=+v;$('#ka_ht').textContent=blende(K.hell);window.__render.dirty=true}else if(t.id==='ka_kunst')K.kunst=t.checked;
 nachher();return true}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ka="weg"]');if(b&&AN){const id=AN.id;zurueck();loeschen(id)}});

/* ---------- Grundriss: Symbol, setzen, verschieben, drehen ---------- */
{const t=['kamera','Kamera','','<path d="M4 8h3l1.5-2h5L15 8h2v9H4z"/><circle cx="10.5" cy="12.3" r="2.6"/><path d="M17 11l4-2v7l-4-2"/>'];t.tab='Beschriften';t.group='Erzeugen';C.TOOLS.push(t);C.toolsUI()}
H.toolOpt.push(t=>t==='kamera'?'<h4>Kamera</h4><p class="sub">1. Standort klicken, 2. in die Blickrichtung klicken. Die Ansicht aus dieser Kamera öffnet sich sofort. Augenhöhe 1.60 m, danach verstellbar. Esc bricht ab.</p>':'');
const BLAU='#1f5fbf';
function symbol(K,geist){const p=C.W2S(K.p),r=K.r*RAD,an=!geist&&(SEL===K.id||AN===K),L=46;
 const d=C.W2S([K.p[0]+Math.cos(r),K.p[1]+Math.sin(r)]),w=Math.atan2(d[1]-p[1],d[0]-p[0])/RAD;// Plan kann gedreht sein
 const R=a=>[p[0]+Math.cos(a*RAD)*L,p[1]+Math.sin(a*RAD)*L].map(v=>v.toFixed(1)),e=[p[0]+Math.cos(w*RAD)*(L+8),p[1]+Math.sin(w*RAD)*(L+8)],H2=K.w/2;
 return`<g class="hint kaS" data-ka="${K.id}"${geist?' pointer-events="none" opacity=".7"':''}><path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${R(w-H2)}A${L} ${L} 0 0 1 ${R(w+H2)}Z" fill="${BLAU}" fill-opacity="${an?.2:.1}" stroke="${BLAU}" stroke-opacity=".5" stroke-width="1" pointer-events="none"/>
 <g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${w.toFixed(1)})"><circle r="13" fill="transparent"/><rect x="-10" y="-6.5" width="14" height="13" rx="2" fill="${an?BLAU:'#fff'}" stroke="${BLAU}" stroke-width="1.5"/><path d="M4 -3L10 -6V6L4 3Z" fill="${an?BLAU:'#fff'}" stroke="${BLAU}" stroke-width="1.5" stroke-linejoin="round"/></g>
 ${an?`<circle class="g" data-kag="1" cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="6" fill="#fff" stroke="${BLAU}" stroke-width="2"/>`:''}
 ${geist?'':`<text x="${p[0].toFixed(1)}" y="${(p[1]+24).toFixed(1)}" text-anchor="middle" font-size="11" font-family="${C.FONT}" fill="${BLAU}" stroke="#fff" stroke-width="3" paint-order="stroke" pointer-events="none">${C.esc(K.n)}</text>`}</g>`}
H.planDraw.push(lv=>{if(!imPlan())return'';let o=liste().filter(k=>k.lv===lv).map(k=>symbol(k)).join('');if(C.tool==='kamera'&&SETZ&&SETZ.c)o+=symbol({id:'neu',n:'',p:SETZ.p,r:winkel(SETZ.p,SETZ.c),w:74},true);return o});
H.down.unshift((e,p)=>{if(e.button!==0||!imPlan())return false;
 if(C.tool==='kamera'){if(!SETZ){SETZ={p:p.slice(),c:null};C.say('In die Blickrichtung klicken.');C.renderPlan();return true}
  if(Math.hypot(p[0]-SETZ.p[0],p[1]-SETZ.p[1])<.1)return true;const K=neu(C.M.cur,SETZ.p,winkel(SETZ.p,p));SETZ=null;C.setTool('sel');merken(true);oeffnen(K.id);return true}
 const g=e.target.closest&&e.target.closest('[data-ka]');if(C.tool!=='sel'||!g){if(SEL&&!AN&&C.tool==='sel'){SEL=null;C.renderPlan();C.renderProps&&C.renderProps()}return false}
 const K=von(g.dataset.ka);if(!K)return false;const neuSel=SEL!==K.id;SEL=K.id;C.sel=null;C.hl.clear();ZIEH={K,dreh:!!e.target.dataset.kag,p0:p.slice(),k0:K.p.slice(),b:0};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}if(neuSel)C.refresh(false);return true});
H.move.unshift((e,p)=>{if(C.tool==='kamera'&&SETZ&&imPlan()){SETZ.c=p.slice();C.renderPlan();return true}
 if(!ZIEH)return false;const Z=ZIEH,K=Z.K;if(!Z.b&&Math.hypot(p[0]-Z.p0[0],p[1]-Z.p0[1])<.03)return true;Z.b=1;
 if(Z.dreh)K.r=+((winkel(K.p,p)+360)%360).toFixed(1);else K.p=[0,1].map(i=>+(Z.k0[i]+p[i]-Z.p0[i]).toFixed(3));C.renderPlan();if(AN)C.wake3();return true});
H.up.unshift(()=>{if(!ZIEH)return false;const Z=ZIEH;ZIEH=null;if(Z.b)merken(true);return true});
H.dbl.unshift(e=>{const t=document.elementFromPoint(e.clientX,e.clientY)/* nach dem Festhalten der Maus ist e.target der ganze Plan */,g=t&&t.closest('[data-ka]');if(!g||!imPlan()||C.tool!=='sel')return false;oeffnen(g.dataset.ka);return true});
H.keys.push((e,k)=>{if(C.tool==='kamera'&&e.key==='Escape'){if(SETZ){SETZ=null;C.renderPlan()}else C.setTool('sel');return true}
 if(SEL&&!AN&&!C.sel&&imPlan()&&(e.key==='Delete'||e.key==='Backspace')){loeschen(SEL);return true}
 if(SEL&&!AN&&e.key==='Escape'){SEL=null;C.refresh(false);return true}return false});
(H.auswahlWeg=H.auswahlWeg||[]).push(()=>{const w=!!SEL&&!AN;if(w)SEL=null;return w});
(H.auswahl=H.auswahl||[]).push(()=>{const K=!AN&&SEL&&imPlan()&&von(SEL);return K&&K.lv===C.M.cur?'KA:'+SEL:null});// mod:spalte Eigenschaften links
H.props.unshift((el,sel)=>{if(sel||el||AN||!SEL||!imPlan())return'';const K=von(SEL);if(!K||K.lv!==C.M.cur)return'';
 return`<p class="ttl">Kamera «${C.esc(K.n)}»</p><p class="sub">Ziehen verschiebt, der Punkt vorne dreht. Wird nicht gedruckt.</p>${C.row('Augenhöhe',`<output>${K.h.toFixed(2)} m</output>`)}<div class="btns"><button class="ib" data-kap="auf">Ansicht öffnen</button><button class="ib rot" data-kap="weg">Löschen</button></div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-kap]');if(!b||!SEL)return;if(b.dataset.kap==='auf')oeffnen(SEL);else loeschen(SEL)});

/* ---------- Links «Kameras», Rechtsklick, Befehl ---------- */
if(C.RB)C.RB.keep.add('ka');
// gleich unter «3D»
function ordnen(){const t=$('#pbtree'),k=t&&t.querySelector(':scope>[data-g="ka"]'),d=t&&t.querySelector(':scope>[data-g="d3"]');if(k&&d&&d.nextElementSibling!==k)d.after(k);if(d)d.querySelectorAll('li').forEach(l=>{if(AN)l.classList.remove('on')})}
H.start.push(()=>{const t=$('#pbtree');if(t){new MutationObserver(ordnen).observe(t,{childList:true});ordnen()}});
H.pb.push(({li,g})=>g('ka','Kameras',liste().map(k=>li('ka:'+k.id,k.n,AN===k)).join('')+li('ka+:','+ Kamera',C.tool==='kamera')));
function beginnen(){if(AN)zu();if(!imPlan())setView('plan');SETZ=null;C.setTool('kamera');C.say('Kamera: Standort im Grundriss klicken.')}
H.pbClick.unshift((k,v)=>{if(k==='ka'){oeffnen(v);return true}if(k==='ka+'){beginnen();return true}return false});
document.addEventListener('click',e=>{const l=AN&&e.target.closest&&e.target.closest('#pbtree [data-pb]');if(l&&l.dataset.pb==='3:')zu()},true);// «3D-Ansicht» = wieder das ganze Haus
if(C.RB)C.RB.ctx.ka=v=>{const K=von(v);return K?{name:K.n,ren(n){K.n=n;merken(true)},dup(){const c={...K,p:K.p.slice(),id:'KA'+(liste().reduce((m,k)=>Math.max(m,+k.id.slice(2)||0),0)+1),n:K.n+' Kopie'};liste().push(c);merken(true)},del(){loeschen(v)},blatt:false}:{}};
H.commands.push(s=>{if(/^kamera( setzen)?$/.test(s)){beginnen();return 'Kamera: Standort klicken, dann in die Blickrichtung.'}
 const m=s.match(/^kamera (.+)$/),K=m&&liste().find(k=>k.n.toLowerCase()===m[1]);if(K){oeffnen(K.id);return 'Kamera «'+K.n+'» geöffnet.'}});
C.kamera={get an(){return AN},get sel(){return SEL},liste,oeffnen,zu,zurueck,felder,eingabe,merken,stellen,rahmen,belichten,formV,leuchten};
