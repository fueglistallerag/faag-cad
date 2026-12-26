// mod:status – Ansicht direkt im Plan wechseln (Christian 17.12.2026: «altbacken mit Grundriss, Fassade, 3D, einzelne Symbole …
//  man kann gerade im Plan wechseln zwischen den verschiedenen Ansichten»; «unten eine Liste, wo ich die Sachen gerade schnell
//  wechseln kann … wie Bluebeam/Autodesk»).
// 1. Ansichtswürfel oben rechts im Plan (Grundriss, Schnitt, Fassade, 3D): Oberseite = Grundriss, Seiten = Fassade Nord/Ost/Süd/West
//    (gedreht wie der Grundriss, also auch mit geografischem Norden), Ecken = 3D von dieser Ecke, Ziehen = 3D drehen.
//    Zeigt die aktuelle Ansicht (Fläche blau), im 3D dreht er mit der Kamera. Schnitt: Doppelklick auf die Schnittlinie (mod/ansichten).
// 2. Statusleiste unten am Plan: Layout (einzeln / nebeneinander / übereinander / Varianten vergleichen / Planblatt), Geschoss
//    (+ neues Geschoss, Bild auf/ab), Massstab, Phase, Variante, Darstellung, Haarlinien, Aufbauten als Tabelle, Werkplan 1:50,
//    Visualisierung, Foto, Mengen/Kosten (Klappfeld von mod/hintergrund bleibt darüber frei).
// 3. Doppelungen weg: Phase/Variante/Massstab/Darstellung/+ Geschoss oben rechts und im Register «Ansicht» die Knöpfe
//    Grundriss/Schnitt/Fassade/3D, Geschosse, Nebeneinander, Varianten vergleichen, Haarlinien, Aufbauten-Tabelle, Werkplan,
//    Visualisierung. mod:aufr: Register «Ansicht» ganz aufgelöst – Schnittlinie/Detail → Zeichnen › Erzeugen, Stifte und Muster →
//    Datei › Einstellungen: Büro, Geografischer Norden → «Plan drehen» (Rechtsklick), Bauablauf 4D → hier bei Visualisierung,
//    «Variante aus diesem Stand» → hier im Feld Variante als «+ Variante …». Dieselben <select>/Knöpfe (#phsel, #vsel2, #ssel, #vtpl, #addlv,
//    #hgmb) werden nur umgehängt; alles bleibt über Suchfeld (data-pb="st:…") und Tasten (3/Tab, I, Bild auf/ab) erreichbar.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const setView=v=>(C.setView||window.__cad.setView)(v);
const FAS={nord:'Nord',ost:'Ost',sued:'Süd',west:'West'};

/* ---------- Funktionen anderer Erweiterungen aus der Leiste übernehmen ---------- */
// RB.extra-Einträge, die jetzt in der Statusleiste stehen: aus der Leiste nehmen, Funktion (run/on) hier behalten.
const EX={};
const EXL={neben:/^Neben.?einander$/,varv:/^Varianten vergleichen$/,haar:/^Haarlinien$/,tab:/^Aufbauten als Tabelle$/,wp:/^Werkplan/};
if(C.RB&&C.RB.extra){C.RB.extra=C.RB.extra.filter(f=>{let r=null;try{r=typeof f==='function'?f():f}catch(e){return true}
  if(!r||Array.isArray(r))return true;const lab=String(r.label||'').replace(/\u00ad/g,'');
  for(const k in EXL)if(EXL[k].test(lab)){EX[k]=f;return false}return true});
 // «Variante aus diesem Stand»: mod:aufr – jetzt «+ Variante …» im Feld Variante (unten), nicht mehr in der Leiste
 C.RB.extra=C.RB.extra.map(f=>{let r=null;try{r=typeof f==='function'?f():null}catch(e){}if(r&&!Array.isArray(r)&&/Variante aus diesem Stand/.test(r.label||''))return ()=>({...f(),group:'Varianten'});return f})}
const ex=k=>{const f=EX[k];if(!f)return null;try{return typeof f==='function'?f():f}catch(e){return null}};
const exOn=k=>{const r=ex(k);try{return !!(r&&r.on&&r.on())}catch(e){return false}};
const exRun=k=>{const r=ex(k);if(r&&r.run)r.run();else C.say('Funktion nicht verfügbar.')};

/* ---------- Stil ---------- */
const css=document.createElement('style');css.id='stcss';css.textContent=`
#view{padding-bottom:28px;box-sizing:border-box}
#view>#stbar#stbar,#view>#vcube#vcube{grid-row:auto!important;grid-column:auto!important}
#stbar{position:absolute;left:0;right:0;bottom:0;height:28px;box-sizing:border-box;display:flex;align-items:center;gap:0;padding:0 4px;background:#f4f6f9;border-top:1px solid var(--rand);font-size:11.5px;z-index:6;white-space:nowrap;overflow:hidden;color:var(--ink)}
#stbar .stg{display:flex;align-items:center;gap:1px;padding:0 5px;border-right:1px solid #dde2e8;height:20px;flex:none}
#stbar .stg:last-child{border-right:0}#stbar .sp{flex:1}
#stbar select{height:22px;font:inherit;font-size:11.5px;border:1px solid transparent;background:transparent;border-radius:4px;padding:0 1px;max-width:128px;cursor:pointer;color:var(--ink)}
#stbar select:hover,#stbar select:focus{border-color:#c3ccd7;background:#fff}
#stbar .stb,#stbar #addlv,#stbar #hgmb{border:1px solid transparent;background:none;border-radius:4px;height:22px;padding:0 5px;display:inline-flex;align-items:center;gap:3px;cursor:pointer;color:var(--ink);font:inherit;font-size:11.5px;line-height:1}
#stbar .stb:hover,#stbar #addlv:hover,#stbar #hgmb:hover{background:var(--akz2)}
#stbar .stb.on,#stbar #hgmb.on{background:var(--akzent);color:#fff}
#stbar .stb svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
#stbar .seg{border:0;border-radius:4px;background:none}#stbar .seg button{padding:0 5px;height:22px;font-size:11px;background:none;border:0;border-radius:4px}
#stbar .seg button+button{border-left:0}#stbar .seg button.on{background:var(--akzent);color:#fff}
#stbar .stk{color:var(--leise);font-size:10.5px;margin-right:2px}
#stbar #stlv{max-width:110px}#stbar #phsel{max-width:92px}#stbar #vsel2{max-width:96px}#stbar #vtpl{max-width:150px}
#stbar.eng [data-stg="3d"] .stb>span{display:none}#stbar.eng2 .stb>span{display:none}#stbar.eng3 select{max-width:80px!important}#stbar.eng4 [data-stg="xy"]{display:none}#stbar.eng5 select{max-width:62px!important}#stbar.eng5 .seg button{padding:0 3px}#stbar.eng6{height:52px;flex-wrap:wrap;align-content:space-evenly}#view:has(>#stbar.eng6){padding-bottom:52px}/* mod:spalte zweite Zeile statt abgeschnitten */
#vcube{position:absolute;top:30px;right:10px;width:108px;height:108px;z-index:4;user-select:none;touch-action:none;cursor:pointer}
#vcube svg{width:100%;height:100%;display:block;overflow:visible}
#vcube [data-vc]{fill:#eceff3;stroke:#8592a1;stroke-width:.8;stroke-linejoin:round;transition:fill .12s}
#vcube [data-vc]:hover{fill:#dce8f5}#vcube [data-vc].on{fill:var(--akzent,#1f4e79)}
#vcube [data-vc^="c"]{fill:#dfe4ea}#vcube [data-vc="top"]{fill:#fbfcfd}#vcube [data-vc^="c"]:hover{fill:#c8dbef}
#vcube text{font:600 6.6px system-ui,Arial,sans-serif;fill:#3b4350;pointer-events:none;text-anchor:middle;dominant-baseline:central}
#vcube text.on{fill:#fff}#vcube text.vct{font-size:6.2px}#vcube svg{filter:drop-shadow(0 1px 2px #0002)}#vcube .vcn{fill:#b3261e;font-size:6px}
#vcube.drag{cursor:grabbing}
#plan #mgTab{top:172px}
/* mod:sketch – mitdrehender 3D-Würfel im 3D, Knopf Plan/3D darunter */
#vcube .c3{position:absolute;inset:0;perspective:none}#vcube .c3r{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}
#vcube .c3f{position:absolute;left:-29px;top:-29px;width:58px;height:58px;display:grid;grid-template-columns:13px 32px 13px;grid-template-rows:13px 32px 13px;backface-visibility:hidden;box-sizing:border-box;border:1px solid #8592a1;background:#eceff3}
#vcube .c3f.unten{pointer-events:none;background:#d6dbe1}
#vcube .c3f>i{display:block;font-style:normal;cursor:pointer;transition:background .1s}#vcube .c3f>i:hover,#vcube .c3f>i.hv{background:#c8dbef}
#vcube .c3f>i.mid{display:flex;align-items:center;justify-content:center;font:600 8.5px system-ui,Arial,sans-serif;color:#3b4350;text-transform:none}
#vcube .c3f.oben{background:#fbfcfd}#vcube .c3f>i.on{background:var(--akzent,#1f4e79);color:#fff}
#vcube .c3n{position:absolute;left:50%;top:4px;transform:translateX(-50%);font:700 8px system-ui,sans-serif;color:#b3261e;pointer-events:none}
#vcmode{position:absolute;z-index:4;display:flex;gap:1px;user-select:none}
#vcmode button{height:20px;border:1px solid #c3ccd7;background:#fff;border-radius:4px;font:600 11px system-ui,sans-serif;color:var(--ink);padding:0 7px;cursor:pointer}
#vcmode button:hover{background:var(--akz2)}#vcmode button[data-m="menu"]{padding:0 4px}
#vcmenu{position:absolute;z-index:8;background:#fff;border:1px solid #c3ccd7;border-radius:6px;box-shadow:0 6px 18px #0002;padding:3px;display:flex;flex-direction:column;min-width:120px}
#vcmenu button{border:0;background:none;text-align:left;padding:4px 8px;font:12px system-ui,sans-serif;border-radius:4px;cursor:pointer;color:var(--ink)}#vcmenu button:hover{background:var(--akz2)}
#view:not(.d3) #stbar [data-st="haus"]{display:none}
/* Plan ist um die Statusleiste kürzer: lange Werkzeug-Optionen scrollen in sich statt den Plan zu verschieben */
#topt{max-height:calc(100% - 20px);overflow-y:auto;box-sizing:border-box}
#stbar #geoxy{position:static;border:0;background:none;padding:0 4px;font-size:11px;line-height:22px;min-width:118px;box-sizing:border-box;text-align:right}#stbar [data-stg="xy"]:empty{display:none}#view:not(.plan):not(.sit) #stbar [data-stg="xy"]{display:none}`;
document.head.appendChild(css);

/* ---------- Ansichtswürfel ---------- */
// Draufsicht auf einen Würfel: Mitte = Oberseite (Grundriss), vier Seiten (Fassaden), vier Ecken (3D von dort). Bildschirm oben = Norden.
const A=17,B=38,E=23;// innere Halbbreite, äussere Halbbreite, halbe Kantenlänge aussen
const SIDES={nord:[[-A,-A],[A,-A],[E,-B],[-E,-B]],ost:[[A,-A],[A,A],[B,E],[B,-E]],sued:[[A,A],[-A,A],[-E,B],[E,B]],west:[[-A,A],[-A,-A],[-B,-E],[-B,E]]};
const CORN={cne:[[A,-A],[E,-B],[B,-E]],cse:[[A,A],[B,E],[E,B]],csw:[[-A,A],[-E,B],[-B,E]],cnw:[[-A,-A],[-B,-E],[-E,-B]]};
const CDIR={cne:[1,1],cse:[1,-1],csw:[-1,-1],cnw:[-1,1]};// Weltrichtung (x Ost, y Nord)
const CNAME={cne:'Nordost',cse:'Südost',csw:'Südwest',cnw:'Nordwest'};
const ctr=P=>[P.reduce((s,p)=>s+p[0],0)/P.length,P.reduce((s,p)=>s+p[1],0)/P.length];
const pts=P=>P.map(p=>p.join(',')).join(' ');
let CUBE=null,CK='',CROT=0;
function cubeState(){const vm=C.viewMode,M=C.M;if(!M)return{on:'',rot:0};
 if(vm==='plan'||vm==='beide')return{on:'top',rot:-(C.VROT||0)};
 if(vm==='ansicht')return{on:M.ans||'sued',rot:-(C.VROT||0)};
 if(vm==='schnitt')return{on:'',rot:-(C.VROT||0)};
 if(vm==='d3'){const c=C.cam,t=C.ctl&&C.ctl.target;if(!c||!t)return{on:'',rot:0};
  const ox=c.position.x-t.x,oy=-(c.position.z-t.z);// Kamera relativ zum Ziel, Weltkoordinaten (y Nord)
  const af=Math.atan2(-oy,-ox)*180/Math.PI;// Blickrichtung
  const ac=Math.atan2(oy,ox)*180/Math.PI;let best='',bd=1e9;for(const k in CDIR){const d=CDIR[k],a=Math.atan2(d[1],d[0])*180/Math.PI;let x=Math.abs(((ac-a)%360+540)%360-180);if(x<bd){bd=x;best=k}}
  return{on:best,rot:Math.round((af-90)*2)/2}}
 return{on:'',rot:0}}
function cubeSVG(st){const r=st.rot,up=(x,y,t,cls,ttl)=>`<text x="${x}" y="${y}" transform="rotate(${-r} ${x} ${y})"${cls?` class="${cls}"`:''}>${t}</text>`;
 let o=`<svg viewBox="-44 -44 88 88" role="group" aria-label="Ansichtswürfel"><g transform="rotate(${r})">`;
 o+=`<rect data-vc="top" x="${-A}" y="${-A}" width="${2*A}" height="${2*A}" class="${st.on==='top'?'on':''}"><title>Grundriss (Aufsicht)</title></rect>`;
 for(const k in SIDES)o+=`<polygon data-vc="${k}" points="${pts(SIDES[k])}" class="${st.on===k?'on':''}"><title>Fassade ${FAS[k]}</title></polygon>`;
 for(const k in CORN)o+=`<polygon data-vc="${k}" points="${pts(CORN[k])}" class="${st.on===k?'on':''}"><title>3D von ${CNAME[k]}</title></polygon>`;
 o+=up(0,0,'Grundriss',st.on==='top'?'on vct':'vct');
 for(const k in SIDES){const c=ctr(SIDES[k]);o+=up(c[0],c[1],FAS[k],st.on===k?'on':'')}
 o+=up(0,-B-4.5,'▲','vcn');
 return o+'</g></svg>'}
function cubeKey(st){return st.on+'|'+st.rot}
function cubeDraw(force){const vm=C.viewMode,show=['plan','schnitt','ansicht','d3','beide'].includes(vm);
 if(!CUBE){CUBE=document.createElement('div');CUBE.id='vcube';CUBE.title='Ansicht wechseln: Oberseite = Grundriss, Seite = Fassade, Ecke = 3D, ziehen = 3D drehen';wire()}
 // Würfel hängt an #view (nicht im Plan-SVG-Behälter), steht aber oben rechts über der aktiven Ansicht (Plan bzw. 3D)
 const host=vm==='d3'?$('#three'):$('#plan'),vw=$('#view');
 if(!show||!host||!vw){CUBE.style.display='none';modeDraw(false);return}
 if(CUBE.parentNode!==vw)vw.appendChild(CUBE);CUBE.style.display='';cubePos(host,vw);modeDraw(true);
 const st=cubeState();
 if(vm==='d3'){if(CK!=='3d'||force){CK='3d';CUBE.innerHTML=cube3HTML();CUBE.title='Ansicht drehen: Fläche, Kante oder Ecke anklicken (Oben = Draufsicht), ziehen = drehen'}CUBE.dataset.on=st.on;cube3Rot();return}// mod:sketch
 CUBE.title='Ansicht wechseln: Oberseite = Grundriss, Seite = Fassade, Ecke = 3D, ziehen = 3D drehen';
 const k=cubeKey(st);if(k===CK&&!force)return;CK=k;CROT=st.rot;CUBE.innerHTML=cubeSVG(st);CUBE.dataset.on=st.on}
/* ---------- mod:sketch – mitdrehender 3D-Würfel (CSS-3D) im 3D ---------- */
// Jede Fläche hat 3×3 Felder: Mitte = Fläche, Rand = Kante, Ecke = Ecke. Feld → Blickrichtung (Welt: Ost, Nord, oben).
const D2R=Math.PI/180,rY=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c]},rX=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c]};
const F3=[['sued','','Süd'],['nord','rotateY(180deg)','Nord'],['ost','rotateY(90deg)','Ost'],['west','rotateY(-90deg)','West'],['oben','rotateX(90deg)','Oben'],['unten','rotateX(-90deg)','']];
const frot=(f,v)=>f==='nord'?rY(v,180*D2R):f==='ost'?rY(v,90*D2R):f==='west'?rY(v,-90*D2R):f==='oben'?rX(v,90*D2R):f==='unten'?rX(v,-90*D2R):v;
const css2w=v=>[v[0],-v[2],-v[1]];// CSS (x rechts, y unten, z zum Betrachter) → Welt (Ost, Nord, oben)
function vcKey(d){const [e,n,u]=d;if(!e&&!n)return u>0?'top':'';if(!u)return !e?(n>0?'nord':'sued'):!n?(e>0?'ost':'west'):'h'+(n>0?'n':'s')+(e>0?'e':'w');
 if(e&&n)return 'c'+(n>0?'n':'s')+(e>0?'e':'w');return 'k'+(n>0?'n':n<0?'s':'')+(e>0?'e':e<0?'w':'')}
function vcName(d){const [e,n,u]=d;const ns=n>0?'Nord':n<0?'Süd':'',ew=e>0?'Ost':e<0?'West':'';let h=ns&&ew?ns+ew.toLowerCase():ns||ew;
 return !h?'Oben (Draufsicht)':u>0?h+' von oben':h}
function cube3HTML(){let o='<div class="c3"><div class="c3r">';
 for(const [f,rot,lab] of F3){const n=frot(f,[0,0,1]),r=frot(f,[1,0,0]),dn=frot(f,[0,1,0]);o+=`<div class="c3f ${f}" style="transform:${rot} translateZ(29px)">`;
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){const c=[0,1,2].map(q=>n[q]+(i-1)*r[q]+(j-1)*dn[q]);const w=css2w(c).map(x=>Math.round(x));if(w[2]<0)w[2]=0;
   const k=vcKey(w),mid=i===1&&j===1;o+=f==='unten'?'<i></i>':`<i data-vc="${k}" data-d="${w.join(',')}"${mid?' class="mid"':''} title="${esc(vcName(w))}">${mid?esc(lab):''}</i>`}
  o+='</div>'}
 return o+'</div></div>'}
let C3M='';
// Blick auf den Würfel wie die Kamera (Richtung), die Neigung aber zwischen 20° und 70°: so sind Oberseite und Seiten immer anklickbar
function cube3Rot(){const r=CUBE&&CUBE.querySelector('.c3r'),T=C.THREE,c=C.cam,t=C.ctl&&C.ctl.target;if(!r||!T||!c||!t)return;
 const o=c.position.clone().sub(t).normalize(),h=Math.hypot(o.x,o.z),el=Math.max(20*D2R,Math.min(70*D2R,Math.atan2(o.y,h))),az=h>1e-6?Math.atan2(o.x,o.z):0;
 const eye=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
 const m=new T.Matrix4().lookAt(eye,new T.Vector3(),new T.Vector3(0,1,0)).transpose().elements.slice();
 for(let i=0;i<16;i++){const col=i>>2,row=i&3;if((row===1)!==(col===1))m[i]=-m[i]}// S·R⁻¹·S mit S = y spiegeln (CSS y nach unten)
 const tf='matrix3d('+m.map(v=>Math.abs(v)<1e-9?0:+v.toFixed(5)).join(',')+')';if(tf!==C3M||r.style.transform!==tf){C3M=tf;r.style.transform=tf}}
// Knopf unter dem Würfel: im 3D «Plan ▾», im Plan «3D»
let MODE=null;
function modeDraw(show){const vw=$('#view');if(!vw)return;if(!MODE){MODE=document.createElement('div');MODE.id='vcmode';
  MODE.addEventListener('pointerdown',e=>e.stopPropagation());
  MODE.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();const m=b.dataset.m,S=C.sketch;
   if(m==='plan'){menuZu();if(S)S.zuPlan();else zuGrundriss()}else if(m==='3d'){menuZu();if(S)S.zu3d();else setView('d3')}else if(m==='menu')menuAuf();setTimeout(()=>{cubeDraw(true);barSync()},40)})}
 const vm=C.viewMode,on=show&&['plan','schnitt','ansicht','d3'].includes(vm);if(!on){MODE.style.display='none';menuZu();return}
 if(MODE.parentNode!==vw)vw.appendChild(MODE);MODE.style.display='';
 const h=vm==='d3'?'<button type="button" data-m="plan" title="Exakter Plan mit Massen, Stempeln, Druck (Taste 3)">Plan</button><button type="button" data-m="menu" title="Plan wählen: Grundriss oder Fassade" aria-label="Plan wählen">▾</button>':'<button type="button" data-m="3d" title="Zurück ins 3D – dort zeichnen (Tab)">3D</button>';
 if(MODE.dataset.h!==h){MODE.innerHTML=h;MODE.dataset.h=h}
 if(CUBE){const r=parseFloat(CUBE.style.right)||10,t=parseFloat(CUBE.style.top)||30;MODE.style.right=(r+4)+'px';MODE.style.top=(t+110)+'px';MODE.style.left='auto'}}
let MENU=null;function menuZu(){if(MENU){MENU.remove();MENU=null}}
function menuAuf(){if(MENU){menuZu();return}const vw=$('#view');MENU=document.createElement('div');MENU.id='vcmenu';
 const lv=C.lvOf(C.M.cur)||{};MENU.innerHTML=`<button data-p="l">Grundriss ${esc(lv.name||'')}</button>`+Object.keys(FAS).map(k=>`<button data-p="${k}">Fassade ${FAS[k]}</button>`).join('');
 MENU.style.right=MODE.style.right;MENU.style.top=(parseFloat(MODE.style.top)+24)+'px';vw.appendChild(MENU);
 MENU.addEventListener('pointerdown',e=>e.stopPropagation());
 MENU.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();const k=b.dataset.p;menuZu();if(C.sketch)C.sketch.zuPlan(k==='l'?null:k);else if(k==='l')zuGrundriss();else zuFassade(k);setTimeout(()=>{cubeDraw(true);barSync()},40)})}
document.addEventListener('pointerdown',e=>{if(MENU&&!MENU.contains(e.target)&&!(MODE&&MODE.contains(e.target)))menuZu()},true);
function cubePos(host,vw){host=host||(C.viewMode==='d3'?$('#three'):$('#plan'));vw=vw||$('#view');if(!host||!vw||!CUBE)return;
 const hr=host.getBoundingClientRect(),vr=vw.getBoundingClientRect();if(!hr.width)return;
 const r=Math.round(vr.right-hr.right+10)+'px',t=Math.round(hr.top-vr.top+30)+'px';if(CUBE.style.right!==r)CUBE.style.right=r;if(CUBE.style.top!==t)CUBE.style.top=t}
function zuGrundriss(){const M=C.M;if(C.RB&&C.RB.pbRun)C.RB.pbRun('l:'+M.cur);else{if(C.viewMode!=='plan')setView('plan')}}
function zuFassade(k){const M=C.M;if(C.RB&&C.RB.pbRun)C.RB.pbRun('a:'+k);else{M.ans=k;C.save();setView('ansicht');C.etbUI();C.fitElev();C.renderPlan()}}
function zu3D(k){const go=()=>{const c=C.cam,t=C.ctl&&C.ctl.target;if(!c||!t)return;const d=CDIR[k],l=Math.hypot(d[0],d[1]);
  const dist=Math.max(8,c.position.distanceTo(t)),el=32*Math.PI/180,h=Math.cos(el)*dist;
  c.position.set(t.x+d[0]/l*h,t.y+Math.sin(el)*dist,t.z-d[1]/l*h);c.lookAt(t);C.ctl.update();cubeDraw()};
 if(C.viewMode!=='d3'){setView('d3');requestAnimationFrame(()=>requestAnimationFrame(go))}else go()}
function cubeAct(k,dd){if(!k)return;if(C.viewMode==='d3'&&dd&&C.sketch){C.sketch.blick(dd.split(',').map(Number));try{localStorage.setItem('bzcad-modus','3d')}catch(_){}setTimeout(barSync,30);return}// mod:sketch
 if(CDIR[k])try{localStorage.setItem('bzcad-modus','3d')}catch(_){}
 if(k==='top')zuGrundriss();else if(FAS[k])zuFassade(k);else if(CDIR[k])zu3D(k);setTimeout(()=>{cubeDraw(true);barSync()},30)}
function orbit(dx,dy){const T=C.THREE,c=C.cam,t=C.ctl&&C.ctl.target;if(!c||!t||!T)return;if(C.sketch&&C.sketch.top&&C.sketch.orbitAt){C.sketch.orbitAt(t.clone(),dx,dy);return}/* mod:sketch */const o=c.position.clone().sub(t),s=new T.Spherical().setFromVector3(o);
 s.theta-=dx*.012;s.phi=Math.max(.08,Math.min((C.ctl.maxPolarAngle||Math.PI/2)-.01,s.phi-dy*.012));o.setFromSpherical(s);c.position.copy(t).add(o);c.lookAt(t);C.ctl.update();cubeDraw()}
function wire(){let dn=null;
 CUBE.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();CUBE.setPointerCapture(e.pointerId);
  const t=e.target.closest&&e.target.closest('[data-vc]');dn={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,k:t?t.dataset.vc:'',dd:t?t.dataset.d||'':'',m:false}});
 CUBE.addEventListener('pointermove',e=>{if(!dn)return;if(!dn.m&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)>5){dn.m=true;CUBE.classList.add('drag');if(C.viewMode!=='d3')setView('d3')}
  if(dn.m){orbit(e.clientX-dn.lx,e.clientY-dn.ly);dn.lx=e.clientX;dn.ly=e.clientY}});
 const up=e=>{const d=dn;dn=null;CUBE.classList.remove('drag');if(d&&!d.m)cubeAct(d.k,d.dd)};
 // mod:sketch – Feld unter der Maus samt gleichbedeutenden Feldern der Nachbarflächen hervorheben (Kante/Ecke)
 CUBE.addEventListener('mouseover',e=>{const t=e.target.closest&&e.target.closest('i[data-vc]');for(const x of CUBE.querySelectorAll('i.hv'))x.classList.remove('hv');if(t)for(const x of CUBE.querySelectorAll(`i[data-vc="${t.dataset.vc}"]`))x.classList.add('hv')});
 CUBE.addEventListener('mouseleave',()=>{for(const x of CUBE.querySelectorAll('i.hv'))x.classList.remove('hv')});
 CUBE.addEventListener('pointerup',up);CUBE.addEventListener('pointercancel',()=>{dn=null;CUBE.classList.remove('drag')});
 for(const ev of ['wheel','dblclick','contextmenu'])CUBE.addEventListener(ev,e=>{e.stopPropagation();if(ev!=='wheel')e.preventDefault()})}
H.frame3.unshift(()=>{if(CUBE&&CUBE.parentNode&&C.viewMode==='d3'){if(CK!=='3d')cubeDraw();else{cube3Rot();const st=cubeState();if(CUBE.dataset.on!==st.on)CUBE.dataset.on=st.on}}return false});// mod:sketch Würfel dreht je Bild mit (nur transform)

/* ---------- Statusleiste ---------- */
const IC={
 einz:'<rect x="4" y="5" width="16" height="14" rx="1"/>',
 neben:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M12 5v14"/>',
 ueber:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 12h18"/>',
 varv:'<rect x="3" y="5" width="8" height="12" rx="1"/><rect x="13" y="5" width="8" height="12" rx="1"/><path d="M15 9h4M15 12h3"/>',
 blatt:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 16h8M12 16v5"/><path d="M8 7h8M8 10h5"/>',
 haar:'<path d="M3 7h18M3 12h18M3 17h18" stroke-width=".7"/>',
 tab:'<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M3 14h18M9 4v16"/>',
 wp:'<rect x="4" y="4" width="16" height="16"/><path d="M4 9h5v11M20 9h-4"/><path d="M9 9a7 7 0 0 1 7 7" stroke-dasharray="2 2"/>',
 viz:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
 foto:'<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 haus:'<path d="M4 11l8-6 8 6v9H4z"/><path d="M4 14h16" stroke-dasharray="2 2"/>',// mod:sketch
 '4d':'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
 ar:'<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3"/><path d="M8 12.5l4-3 4 3v3.5H8z"/>'};// mod:ar// mod:aufr Bauablauf 4D
const svgI=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const SB=(k,lab,title,txt)=>`<button type="button" class="stb" data-st="${k}" data-pb="st:${k}" title="${esc(title)}">${svgI(IC[k])}${txt?`<span>${esc(lab)}</span>`:`<span style="display:none">${esc(lab)}</span>`}</button>`;
let BAR=null,LAST2D='plan';
function lvOpts(){const M=C.M;return[...(C.dachaufsicht&&C.viewMode!=='d3'?C.dachaufsicht.ebene():[]),...M.levels.slice().sort((a,b)=>b.z-a.z)].map(l=>`<option value="${esc(l.id)}"${l.id===M.cur?' selected':''}>${esc(l.name||l.id)}</option>`).join('')}
function barBuild(){if(BAR)return;BAR=document.createElement('div');BAR.id='stbar';BAR.setAttribute('role','toolbar');BAR.setAttribute('aria-label','Statusleiste: Ansicht schnell wechseln');
 BAR.innerHTML=`<div class="stg" data-stg="lay">${SB('einz','Einzeln','Eine Ansicht',0)}${SB('neben','Nebeneinander','Zwei Ansichten nebeneinander (z.B. Grundriss und 3D)',0)}${SB('ueber','Übereinander','Zwei Ansichten übereinander',0)}${SB('varv','Varianten vergleichen','Basis und Variante nebeneinander: Plan, Flächen, Kosten, Unterschiede farbig',0)}${SB('blatt','Planblatt','Aktuelle Ansicht auf ein Planblatt mit FAAG-Plankopf',0)}</div>`+
  `<div class="stg" data-stg="lv"><select id="stlv" title="Geschoss (Bild auf/ab)" aria-label="Geschoss"></select><span data-stslot="addlv"></span>${SB('haus','Ganzes Haus','3D: ganzes Haus zeigen statt über dem Geschoss abschneiden (Schnitt 1.20 m über OK Rohdecke)',1)}</div>`+
  `<div class="stg" data-stg="sc"><span data-stslot="ssel"></span></div>`+
  `<div class="stg" data-stg="ph"><span data-stslot="phsel"></span><span data-stslot="vsel2"></span><span data-stslot="vtpl"></span></div>`+
 `<div class="stg" data-stg="ds">${SB('haar','Haarlinien','Alle Linien dünn zum genauen Prüfen (Taste I). Druck bleibt normal.',1)}${SB('tab','Tabelle','Aufbauten im Plan nur mit Kürzel (AW1, IW1, B1, D1) und als Tabelle daneben bzw. auf dem Planblatt',1)}</div>`+
  `<div class="stg" data-stg="3d">${SB('viz','Visualisierung','Bild für Kunden: exakt aus dem Modell, als Stimmungsbild (KI) oder in ein eigenes Foto gesetzt',1)}${SB('4d','4D','Bauablauf 4D: Etappen und Termine, Baufortschritt im 3D mit Zeitregler',1)}${SB('ar','AR','Haus in AR zeigen (Tablet/Handy): auf dem Tisch als Modell oder vor Ort 1:1 an zwei Punkten ausgerichtet',1)}</div>`+
  `<span class="sp"></span><div class="stg" data-stg="xy"></div><div class="stg" data-stg="mk"><span data-stslot="hgmb"></span></div>`;
 $('#view').appendChild(BAR);
 BAR.addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;e.stopPropagation();act(b.dataset.st);setTimeout(barSync,40);setTimeout(barSync,400)});
 BAR.addEventListener('change',e=>{if(e.target.id==='stlv'){const id=e.target.value;e.target.blur();if(C.viewMode==='d3'&&C.sketch){C.sketch.lv3(id);barSync();return}/* mod:sketch Geschoss im 3D */if(C.viewMode!=='plan'&&C.viewMode!=='beide')setView('plan');C.setLevel(id);barSync()}});
 new ResizeObserver(fitBar).observe(BAR)}
function slots(){if(!BAR)return;for(const s of BAR.querySelectorAll('[data-stslot]')){const el=document.getElementById(s.dataset.stslot);if(el){if(el.id==='addlv'){el.textContent='+';el.title='Neues Geschoss oben (Aussenwände werden übernommen)';el.classList.remove('ib')}
   if(el.id==='hgmb')el.classList.remove('ib');if(el.tagName==='SELECT')el.classList.remove('ib');s.replaceWith(el)}}}
// Zweite Zeile einmal nötig: bei dieser Breite behalten, sonst springt die Zeichnung bei jedem Wechsel Grundriss/Fassade um 24 px und wird doppelt gezeichnet
let ZWEI=0;function fitBar(){if(!BAR)return;const W=BAR.clientWidth;if(ZWEI&&ZWEI!==W)ZWEI=0;fitStufen();if(BAR.classList.contains('eng6'))ZWEI=W;else if(ZWEI)BAR.classList.add('eng6')}
function fitStufen(){BAR.classList.remove('eng','eng2','eng3','eng4','eng5','eng6');for(const c of ['eng','eng2','eng3','eng5','eng6','eng4'])/* mod:spalte Mausposition zuletzt weglassen */{if(BAR.scrollWidth<=BAR.clientWidth+1)break;BAR.classList.add(c)}}
function layoutState(){const vg=C.vergleich,vv=C.varvergleich;if(C.viewMode==='layout')return'blatt';if(vv&&vv.st&&vv.st.on)return'varv';if(vg&&vg.on)return vg.dir==='v'?'ueber':'neben';return'einz'}
function act(k){const vm=C.viewMode,vg=C.vergleich,vv=C.varvergleich,ls=layoutState();
 const vvZu=()=>{if(vv&&vv.st&&vv.st.on)vv.close()},vgZu=()=>{if(vg&&vg.on)vg.close()},blattZu=()=>{if(C.viewMode==='layout')setView(LAST2D||'plan')};
 if(k==='einz'){vvZu();vgZu();blattZu();if(C.viewMode==='beide')setView('plan');return}
 if(k==='neben'||k==='ueber'){if(!vg)return C.say('Teilung nicht verfügbar.');vvZu();blattZu();const d=k==='ueber'?'v':'h';if(ls===k){vg.close();return}vg.dir=d;if(!vg.on)vg.open();return}
 if(k==='varv'){if(ls==='varv'){vv.close();return}blattZu();vgZu();if(vg)vg.dir='h';exRun('varv');return}// Variantenvergleich immer nebeneinander
 if(k==='blatt'){if(vm==='layout')return;vvZu();vgZu();if(C.planblatt)C.planblatt();else C.RB&&C.RB.pbRun&&C.RB.pbRun('p+:');return}
 if(k==='haar'||k==='tab'||k==='wp'){exRun(k);return}
 if(k==='haus'){const S=C.sketch;if(S){S.cut(!S.CUT.on,C.M.cur);C.say(S.CUT.on?'Über dem Geschoss abgeschnitten.':'Ganzes Haus.')}return}// mod:sketch
 if(k==='ar'){if(C.ar)C.ar.open();else C.say('AR nicht verfügbar.');return}// mod:ar
 if(k==='4d'){if(C.RB&&C.RB.pbRun)C.RB.pbRun('tm:4d');else C.local&&C.say(C.local('bauablauf'));return}// mod:aufr
 if(k==='viz'){const go=()=>{const b=$('#viz');if(b)b.click()};if(C.viewMode!=='d3'&&C.viewMode!=='beide'){setView('d3');setTimeout(go,80)}else go();return}}
function barSync(){if(!BAR||!C.M)return;const s=$('#stlv');if(s){const h=lvOpts();if(s.dataset.h!==h){s.innerHTML=h;s.dataset.h=h}s.value=C.M.cur}
 const ls=layoutState(),on={einz:ls==='einz',neben:ls==='neben',ueber:ls==='ueber',varv:ls==='varv',blatt:ls==='blatt',haar:exOn('haar'),tab:exOn('tab'),wp:exOn('wp'),viz:!!C.viz&&(C.viewMode==='d3'||C.viewMode==='beide'),foto:!!(window.__render&&window.__render.on),'4d':!!(C.team&&C.team.A4&&C.team.A4.on),haus:!!(C.sketch&&!C.sketch.CUT.on)};
 for(const b of BAR.querySelectorAll('[data-st]')){const v=!!on[b.dataset.st];if(b.classList.contains('on')!==v)b.classList.toggle('on',v);b.setAttribute('aria-pressed',v)}
 const hb=$('#hgmb');if(hb&&hb.parentNode!==BAR.querySelector('[data-stg="mk"]'))slots();fitBar()}

/* ---------- mod:aufr «+ Variante …» im Feld Variante ---------- */
// Der Kern bietet «+ Neue Variante» (leer ab Basis). Statt eines eigenen Knopfs «Variante aus diesem Stand» im Register: derselbe
// Eintrag heisst «+ Variante …», zweigt den aktuellen Stand ab (mod/varvergleich) und fragt nach dem Namen (Vorschlag B, C …).
// Programmaufrufe (sel.onchange({target:{value:'+'}}), Befehl «neue variante») laufen weiter über den Kern.
function varOpt(){const o=document.querySelector('#vsel2 option[value="+"]');if(o&&o.textContent!=='+ Variante …'){o.textContent='+ Variante …';o.title='Aktuellen Stand als neue Variante abzweigen'}}
document.addEventListener('change',async e=>{const s=e.target;if(!s||s.id!=='vsel2'||s.value!=='+')return;const vv=C.varvergleich;if(!vv||!vv.branch)return;
 e.stopImmediatePropagation();e.stopPropagation();s.value=C.M.av;s.blur();
 const nm=await C.frage('Neue Variante aus dem aktuellen Stand ('+(C.M.av==='Basis'?'Basis':'Variante '+C.M.av)+'). Name:',{wert:(vv.vorschlag&&vv.vorschlag())||'',ok:'Anlegen'});
 if(nm==null){varOpt();return}const r=vv.branch(nm);if(r&&vv.st&&vv.st.on){vv.st.b=r;vv.calc()}varOpt();barSync()},true);

/* ---------- Schnitt: Doppelklick auf die Schnittlinie ---------- */
// mod/ansichten kennt den Doppelklick (HOOKS.dbl), er kommt aber nie an: beim Drücken wird die Schnittlinie zum Ziehen erfasst
// und neu gezeichnet, der Browser meldet dann kein dblclick. Hier zwei Klicks kurz nacheinander auf dieselbe Linie erkennen.
let SECK=null;
H.down.unshift(e=>{if(C.viewMode!=='plan'||C.tool!=='sel'||e.button!==0)return false;const g=e.target&&e.target.closest&&e.target.closest('#svg [data-sec]');
 if(!g){SECK=null;return false}C.secGet&&C.secGet();const S=(C.M.secs||[]).find(x=>x.id===g.dataset.sec);if(!S){SECK=null;return false}
 const now=performance.now();if(SECK&&SECK.id===S.id&&now-SECK.t<500&&Math.hypot(e.clientX-SECK.x,e.clientY-SECK.y)<8){SECK=null;C.M.secA=S.id;C.save();setView('schnitt');C.say('Schnitt '+S.id+'–'+S.id+'.');return true}
 SECK={id:S.id,t:now,x:e.clientX,y:e.clientY};return false});

/* ---------- Bild auf / Bild ab: Geschoss wechseln ---------- */
H.keys.push((e,k)=>{if(k!=='pageup'&&k!=='pagedown')return false;const L=[...C.M.levels.slice().sort((a,b)=>a.z-b.z),...(C.dachaufsicht&&C.viewMode!=='d3'?C.dachaufsicht.ebene():[])],i=L.findIndex(l=>l.id===C.M.cur);
 const j=Math.max(0,Math.min(L.length-1,i+(k==='pageup'?1:-1)));e.preventDefault();if(j!==i){if(C.viewMode==='d3'&&C.sketch)C.sketch.lv3(L[j].id);/* mod:sketch */else{C.setLevel(L[j].id);C.say((L[j].name||L[j].id)+'.')}}barSync();return true});

/* ---------- Befehle ---------- */
H.commands.push(s=>{
 if(/^(ansicht )?(einzeln|eine ansicht)$/.test(s)){act('einz');return 'Eine Ansicht.'}
 if(/^(ansichten )?übereinander$/.test(s)){act('ueber');return 'Zwei Ansichten übereinander.'}
 if(/^(grundriss|aufsicht)$/.test(s)){zuGrundriss();return 'Grundriss '+((C.lvOf(C.M.cur)||{}).name||'')+'.'}
 const m=s.match(/^fassade (nord|ost|süd|sued|west)$/);if(m){const k=m[1]==='süd'?'sued':m[1];zuFassade(k);return 'Fassade '+FAS[k]+'.'}
 const g=s.match(/^3d (nordost|südost|südwest|nordwest)$/);if(g){const k={nordost:'cne',südost:'cse',südwest:'csw',nordwest:'cnw'}[g[1]];zu3D(k);return '3D von '+CNAME[k]+'.'}});

/* ---------- Start und Nachführen ---------- */
H.start.push(()=>{barBuild();
 // Phase, Variante, Massstab, Darstellung, + Geschoss (oben rechts) und Mengen/Kosten (Kopfzeile) in die Statusleiste
 const sc=$('#ssel');if(sc)sc.title='Massstab';
 slots();const vb=$('#vbar');if(vb&&!vb.children.length)vb.style.display='none';
 barSync();cubeDraw(true);xyHer();
 {const ro=new ResizeObserver(()=>cubePos());for(const id of ['plan','three'])if($('#'+id))ro.observe($('#'+id))}
 new MutationObserver(()=>{const vm=C.viewMode;if(['plan','schnitt','ansicht','d3'].includes(vm))LAST2D=vm;cubeDraw();barSync()}).observe($('#view'),{attributes:true,attributeFilter:['class']});
 if(C.RB&&C.RB.render)C.RB.render()});
let WR=0;H.refresh.push(()=>{if(!WR)WR=requestAnimationFrame(()=>{WR=0;cubeDraw();barSync();varOpt()})});// mod:tempo misst den Bildschirm: einmal vor dem Bild, nicht mitten im Neuzeichnen
// Mauskoordinaten (mod/georef, entsteht beim ersten Bewegen im Plan) gehören in die Statusleiste wie bei AutoCAD – im Plan verdeckten sie Klicks
function xyHer(){const e=document.getElementById('geoxy'),g=BAR&&BAR.querySelector('[data-stg="xy"]');if(e&&g&&e.parentNode!==g){g.appendChild(e);fitBar()}}
new MutationObserver(xyHer).observe($('#plan'),{childList:true});
// mod:hintergrund legt «Mengen/Kosten» erst beim ersten Zeichnen an: nachholen
setTimeout(()=>{slots();barSync()},0);
// Testhilfe: verdeckte Ziele gibt es in der Statusleiste nicht; C.rbReveal bleibt unverändert.
C.status={act,cube:cubeAct,sync:barSync,get layout(){return layoutState()}};
// mod:aufr – was aus Leiste/Kopfzeile genommen wurde, bleibt über das Suchfeld (Ctrl+K) erreichbar
if(C.SF_CMDS)C.SF_CMDS.push(['Plan drehen','plan drehen'],['Plan gerade','plan gerade'],['Stifte und Muster','stifte'],['Bauablauf 4D','bauablauf'],['Variante aus diesem Stand','variante aus diesem stand']);
