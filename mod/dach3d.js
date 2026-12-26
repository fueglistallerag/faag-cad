// mod:dach3d – Dach im 3D setzen und bearbeiten, Dachgeschoss automatisch, Wände bis unters Dach, Wandanschluss am Flachdach.
// Christian 19.12.2026: «Wenn ich auf Dach klicke und in der 3D-Ansicht die Dachform ändern will, springt er immer auf den Grundriss»,
// «aufgesetzt ist, dann müsste es ja automatisch ein Dachgeschoss geben. Wenn ich den Kniestock vergrössere, darf es nicht einfach einen
// Spalt geben», Garage mit begrüntem Flachdach an der Hauswand: «Wandanschluss mit einem Blech aufgezogen, von Mauerecke zu Mauerecke».
// 1. Dach im 3D: Dach wählen (Leiste «Dach» oder Klick aufs Dach) → am Dach Griffe (First, Traufe, Vordach) und Masse zum Antippen
//    (First, Neigung, Kniestock, Traufe, Vordach). Ziehen = sofort sichtbar, Antippen = Wert eintippen. Leiste unten: Dachform,
//    Dachgeschoss/Kaltdach, BNO-Prüfung live (mod/pruefung.js) mit Schnellkorrektur. Befehle «Firsthöhe 8.50», «Neigung 35°»,
//    «Kniestock 0.90», «Traufhöhe 6.20», «Vordach 0.60», «Dachgeschoss», «Kaltdach».
// 2. Dachgeschoss: eigenes Geschoss «Dachgeschoss» über dem obersten Geschoss, Kniestock- und Giebelwände = Aussenwände darunter
//    (gleicher Typ). Das Dach liegt auf dem Dachgeschossboden (mod/treppedach.js R.dg), die Wände gehen in 3D/Schnitt/Fassade bis
//    unter die Dachfläche – sie hängen am Dach, ändern Kniestock/Neigung/First lässt sie mitwachsen.
//    Ohne Dachgeschoss (Kaltdach/Estrich): Kniestock- und Giebelband als Dachkörper von OK Wand bis unter das Dach, nie ein Spalt.
// 3. Flachdach an aufgehender Wand (Terrassen/Flachdächer aus mod/huelle.js): Anschlussblech mit Aufbordung 15 cm über
//    Belag/Substrat (SIA 271) entlang jeder aufgehenden Wand, von Mauerecke zu Mauerecke; im 3D, im Schnitt (auch Detail 1:20) und
//    in der Fassade. Freie Ränder: Dachrandabschluss (mod/huelle.js).
import {pruefen} from './pruefung.js';
const C=window.CAD,H=C.HOOKS,STX=C.STX;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const f2=v=>(Math.round(v*100)/100).toFixed(2),esc=s=>C.esc(String(s));
const num=s=>{const v=parseFloat(String(s).replace(',','.').replace(/^\+/,''));return isFinite(v)?v:null};
const in3=()=>C.viewMode==='d3'||C.viewMode==='beide';
const R=()=>C.M.roof;
const steep=r=>r&&(r.typ==='sattel'||r.typ==='walm'||r.typ==='pult');
const topLv=()=>C.M.levels[C.M.levels.length-1];
const isAW=w=>C.WT[w.type]&&(C.WT[w.type].layers.some(l=>l[0]==='daemm')||/^AW/.test(w.type));
const isDGlv=l=>!!l&&(l.dg||/dach/i.test(l.name||'')||/^DG/i.test(l.id||''));
const floorZ=()=>{const t=topLv(),r=R();return r&&r.dg?t.z:t.z+t.h};
const under=(RG,x,y)=>RG.under?RG.under(x,y):RG.typ==='flach'?RG.zE:RG.zAt(x,y)-RG.dv;
const W2of=RG=>RG.W2||((s,c)=>RG.X?[s,c]:[c,s]);
const dz0=(x)=>Math.abs(x)<.005?'±0.00':C.kote(x);

/* ================= 2. Dachgeschoss ================= */
// Dachgeschoss anlegen: Geschoss über dem obersten, Aussenwände (Typ wie darunter) als Kniestock- und Giebelwände
function dgOn(silent){const M=C.M,r=R();if(!r)return'';if(!steep(r))r.typ='sattel';const k0=!(+r.knie);
 let top=topLv(),neu=false;
 if(!isDGlv(top)){const ws=M.walls.filter(w=>w.lv===top.id&&isAW(w));if(!ws.length){r.dg=1;C.commit();return 'Dachgeschoss: oberstes Geschoss hat keine Aussenwände.'}
  let id='DG',i=2;while(M.levels.some(l=>l.id===id))id='DG'+(i++);
  const L={id,name:'Dachgeschoss',z:+(top.z+top.h).toFixed(4),h:2.6,dg:1,auto:1};M.levels.push(L);
  for(const w of ws)M.walls.push({id:C.nid('W'),lv:id,a:[...w.a],b:[...w.b],type:w.type,dg:1});
  top=L;neu=true}
 r.dg=1;if(k0){r.knie=0;C.joints();setKnie(.9)}C.commit();// Kniestock 0.90 (gemessen wie die Prüfung)
 const RG=C.roofGeo();const t=`Dachgeschoss ${neu?'angelegt':'eingeschaltet'}: Kniestock- und Giebelwände ${C.WT[(M.walls.find(w=>w.lv===top.id&&isAW(w))||{}).type]?.kurz||''} bis unter das Dach${RG?', Traufe '+dz0(RG.zE)+', First '+dz0(RG.zF):''}.`;
 if(!silent)C.say(t);return t}
// Kaltdach/Estrich: Dachgeschoss weg (nur das automatisch angelegte, nach Rückfrage, wenn darin gezeichnet wurde)
async function dgOff(){const M=C.M,r=R(),top=topLv();if(!r)return'';
 if(top&&top.auto&&top.dg){const own=['rooms','open','stairs','dims','texts'].reduce((n,k)=>n+(M[k]||[]).filter(e=>e.lv===top.id||(k==='open'&&M.walls.some(w=>w.id===e.wall&&w.lv===top.id))).length,0)+M.walls.filter(w=>w.lv===top.id&&!w.dg).length;
  if(own){const ok=C.frage?await C.frage({titel:'Dachgeschoss entfernen?',text:`Im Dachgeschoss ist schon etwas gezeichnet (${own} Bauteil${own===1?'':'e'}). Ganz entfernen?`,ok:'Entfernen',abbr:'Behalten',gefahr:true}):true;
   if(!ok){r.dg=0;C.commit();return 'Kaltdach: Dachgeschoss bleibt als Geschoss mit Decke.'}}
  const ids=new Set(M.walls.filter(w=>w.lv===top.id).map(w=>w.id));
  for(const k of ['walls','rooms','stairs','dims','texts'])if(M[k])M[k]=M[k].filter(e=>e.lv!==top.id);
  M.open=M.open.filter(o=>!ids.has(o.wall));M.levels=M.levels.filter(l=>l!==top);if(M.cur===top.id)M.cur=topLv().id}
 r.dg=0;C.commit();const t='Kaltdach (Estrich): kein Dachgeschoss, Kniestock und Giebel geschlossen bis unter das Dach.';C.say(t);return t}
// mod/treppedach.js ruft das beim Knopf «Dachgeschoss» und beim Befehl
function dg(on){return on?dgOn():dgOff()}

/* ---------- Kaltdach: Kniestock- und Giebelband von OK Wand bis unter das Dach (sonst Spalt) ---------- */
{const orig=STX.roof;STX.roof=()=>{let g=orig?orig():undefined;if(g===undefined)g=C.roofGeo();const r=R();
 if(!g||!g.solids||!r||r.dg||!(g.a>0)||!g.e)return g;try{return Object.assign({},g,{solids:g.solids.concat(band(g,r))})}catch(e){console.warn(e);return g}}}
function band(g,r){const t=topLv(),zb=t.z+t.h,e=g.e,X=g.X!==false,aw=g.aw||.36,W=(s,c,z)=>X?[s,c,z]:[c,s,z];
 const sa=X?e[0]:e[1],sb=X?e[2]:e[3],c0=X?e[1]:e[0],c1=X?e[3]:e[2],zE=g.zE,out=[],ph=g.ph||1;
 const zt=(s,c)=>{const p=X?[s,c]:[c,s];return Math.max(zb+.005,under(g,p[0],p[1]))};
 const box=(s0,s1,cA,cB,top)=>{const bot=[W(s0,cA,zb),W(s1,cA,zb),W(s1,cB,zb),W(s0,cB,zb)],tp=bot.map(p=>{const s=X?p[0]:p[1],c=X?p[1]:p[0];return[p[0],p[1],top?top(s,c):zt(s,c)]});
  if(tp.every((p,i)=>p[2]-bot[i][2]<.006))return;out.push({mat:'mauer',giebel:1,kn:1,bot,top:tp})};
 const typ=g.typ;
 // Traufseiten (Kniestock): Wanddicke an der Traufe, Oberkante = Unterseite Dach
 const eaveC=typ==='pult'?[ph>0?[c0,c0+aw]:[c1-aw,c1]]:[[c0,c0+aw],[c1-aw,c1]];
 for(const [cA,cB] of eaveC)box(sa,sb,cA,cB);
 if(typ==='walm'){const cm=(c0+c1)/2;for(const [s0,s1] of [[sa,sa+aw],[sb-aw,sb]]){box(s0,s1,c0+aw,cm);box(s0,s1,cm,c1-aw)}}
 // Giebelseiten: Band bis Traufhöhe, darüber das Giebeldreieck (Kern/treppedach)
 else if(zE>zb+.005){const cA=typ==='pult'?(ph>0?c0+aw:c0):c0+aw,cB=typ==='pult'?(ph>0?c1:c1-aw):c1-aw;for(const [s0,s1] of [[sa,sa+aw],[sb-aw,sb]])box(s0,s1,cA,cB,()=>zE);
  if(typ==='pult'){const cs=ph>0?[c1-aw,c1]:[c0,c0+aw];box(sa+aw,sb-aw,cs[0],cs[1],()=>zE)}}
 return out}

/* ================= Werte setzen (Griffe, Masse, Befehle) ================= */
const rg=()=>C.roofGeo();
function setNeig(n){const r=R();if(!steep(r))r.typ='sattel';r.neig=Math.max(5,Math.min(60,Math.round(n*100)/100))}
// Firsthöhe (absolute Kote OK Dach am First): Neigung suchen, Traufe/Kniestock bleiben
function setFirst(zF){const r=R();if(!steep(r))r.typ='sattel';const n0=r.neig,f=n=>{r.neig=n;const g=rg();return g?g.zF:NaN};
 const lo=f(5),hi=f(60);if(!(zF>=lo-1e-4&&zF<=hi+1e-4)){r.neig=n0;return `First ${f2(zF)} geht mit dieser Traufe nicht (zwischen ${dz0(lo)} und ${dz0(hi)}) – Kniestock ändern.`}
 let a=5,b=60;for(let i=0;i<40;i++){const m=(a+b)/2;if(f(m)<zF)a=m;else b=m}r.neig=Math.round((a+b)/2*100)/100;return null}
// Kniestock wie die Prüfung: OK Dachgeschossboden bis Schnitt Fassadenflucht / OK Dach
function kniestock(g){g=g||rg();if(!g||!(g.a>0))return null;const e=g.e,X=g.X!==false,lo=g.typ==='pult'&&(g.ph||1)<0;// Pultdach: an der tiefen Traufe
 const p=lo?(X?[e[0],e[3]]:[e[2],e[1]]):[e[0],e[1]];return g.zAt(p[0],p[1])-floorZ()}
function setKnie(k){const r=R(),g=rg(),k0=kniestock(g);if(k0==null)return 'Kein Steildach.';const v=(+r.knie||0)+(k-k0);if(v<-.005)return `Kniestock ${f2(k)} geht nicht: kleinster Wert ${f2(k0-(+r.knie||0))}.`;r.knie=Math.round(Math.max(0,v)*1000)/1000;return null}
function setTraufe(z){const r=R(),g=rg();if(!g)return 'Kein Dach.';const v=(+r.knie||0)+(z-g.zE);if(v<-.005)return `Traufe ${f2(z)} liegt unter der Decke – tiefste Traufe ${dz0(g.zE-(+r.knie||0))}.`;r.knie=Math.round(Math.max(0,v)*1000)/1000;return null}
function setVor(v){const r=R();r.vor=Math.max(0,Math.min(3,Math.round(v*100)/100))}
const cmOrM=v=>v>5?v/100:v;
function apply(k,v,quiet){if(v==null||!R())return 'Zahl fehlt.';let err=null;
 if(k==='first')err=setFirst(v);else if(k==='neig')setNeig(v);else if(k==='knie')err=setKnie(cmOrM(v));else if(k==='traufe')err=setTraufe(v);else if(k==='vor')setVor(cmOrM(v));
 if(err){C.say(err);return err}C.commit();const g=rg();const t=g?`${lbl(g)}: Neigung ${f2(+R().neig||0).replace(/\.00$/,'')}°, Traufe ${dz0(g.zE)}, First ${dz0(g.zF)}${kniestock(g)!=null?', Kniestock '+f2(kniestock(g)):''}, Vordach ${f2(+R().vor||0)}.`:'Dach geändert.';
 if(!quiet)C.say(t);return t}
const TYPN={sattel:'Satteldach',walm:'Walmdach',pult:'Pultdach',flach:'Flachdach'};
const lbl=g=>TYPN[g.typ]||'Dach';
function form(k){const r=R(),war=steep(r);r.typ=k;if(k==='pult'&&(+r.neig||35)>20)r.neig=12;if(k!=='flach'&&(!r.neig||(k!=='pult'&&r.neig<15)))r.neig=35;
 if(k==='flach'&&r.dg)r.dg=0;
 // Dach aufsetzen: Steildach auf ein Haus ohne Steildach → Dachgeschoss von selbst
 if(steep(r)&&!war&&!r.dg&&!r.kalt){C.select('DACH');return dgOn()}
 C.commit();C.select('DACH');const t=(TYPN[k]||'Dach')+(steep(r)?' '+r.neig+'°':'')+'.';C.say(t);return t}

/* ================= Befehle ================= */
H.commands.unshift((s)=>{const r=R();if(!r)return null;let m;
 if((m=s.match(/^(?:dach)?neigung\s+(\d+(?:[.,]\d+)?)\s*(?:°|grad)?$/)))return apply('neig',num(m[1]));
 if((m=s.match(/^first(?:h[öo]e?he)?\s+\+?(\d+(?:[.,]\d+)?)\s*m?$/)))return apply('first',num(m[1]));
 if((m=s.match(/^knie(?:stock)?\s+(\d+(?:[.,]\d+)?)\s*(m|cm)?$/))){let v=num(m[1]);if(m[2]==='cm')v/=100;return apply('knie',v)}
 if((m=s.match(/^trauf(?:e|h[öo]e?he)\s+\+?(\d+(?:[.,]\d+)?)\s*m?$/)))return apply('traufe',num(m[1]));
 if((m=s.match(/^(?:dach)?(?:vordach|vorsprung)\s+(\d+(?:[.,]\d+)?)\s*(m|cm)?$/))){let v=num(m[1]);if(m[2]==='cm')v/=100;return apply('vor',v)}
 if(/^dachgeschoss( ein| neu| anlegen)?$/.test(s)){r.kalt=0;return dgOn(true)}
 if(/^(dachgeschoss aus|kaltdach|estrich|dach ohne dachgeschoss)$/.test(s)){r.kalt=1;dgOff();return 'Kaltdach (Estrich): kein Dachgeschoss, Wände geschlossen bis unter das Dach.'}
 if(/^dach (im )?3d$/.test(s)){show3d();return 'Dach im 3D: Griffe ziehen oder Masse antippen.'}
 return null});

/* ================= BNO live ================= */
const BNORE=/Kniestock|Dachneigung|Firsthöhe|Gesamthöhe|Fassadenhöhe|Gebäudehöhe/;
let BN={t:0,list:[]};
function bno(force){const now=performance.now();if(!force&&now-BN.t<220)return BN.list;BN.t=now;let L=[];try{L=pruefen().filter(x=>(x[2]==='DACH'||!x[2])&&BNORE.test(x[1]))}catch(e){}BN.list=L;return L}
// Schnellkorrektur aus der Meldung
function fixOf(x){const t=x[1];let m;if(x[0]!=='f')return null;
 if((m=t.match(/^Kniestock ([\d.]+) m über ([\d.]+) m/)))return{key:'knie',lab:'Kniestock '+m[2],run:()=>apply('knie',+m[2])};
 if((m=t.match(/^Dachneigung (\d+(?:\.\d+)?)°, BNO verlangt (\d+)–(\d+)°/))){const v=+m[1]<+m[2]?+m[2]:+m[3];return{key:'neig',lab:'Neigung '+v+'°',run:()=>apply('neig',v)}}
 if((m=t.match(/^Dachneigung (\d+(?:\.\d+)?)° über 45°/)))return{key:'neig',lab:'Neigung 45°',run:()=>apply('neig',45)};
 if((m=t.match(/^(Gesamthöhe|Firsthöhe) ([\d.]+) m über ([\d.]+) m/))){const g=rg();if(!g)return null;const z=g.zF+(+m[3]-+m[2]);return{key:'first',lab:'First '+dz0(z),run:()=>apply('first',Math.floor(z*100)/100)}}
 if((m=t.match(/^(Fassadenhöhe|Gebäudehöhe) \(traufseitig\) ([\d.]+) m über ([\d.]+) m/))){const g=rg();if(!g)return null;const z=g.zE+(+m[3]-+m[2]);return{key:'traufe',lab:'Traufe '+dz0(z),run:()=>apply('traufe',Math.floor(z*100)/100)}}
 return null}

/* ================= 1. Dach im 3D: Griffe und Masse ================= */
const CSS=`#d3dOv{position:fixed;inset:0;pointer-events:none;z-index:1550}
#d3dOv .d3l{position:fixed;transform:translate(-50%,-50%);pointer-events:auto;cursor:text;background:#fff;border:1.5px solid #0a84ff;border-radius:6px;padding:1px 6px;font:600 12px system-ui,sans-serif;color:#0a2540;white-space:nowrap;box-shadow:0 2px 8px rgba(10,37,64,.12)}
#d3dOv .d3l:hover{background:#e8f2ff}#d3dOv .d3l.bad{border-color:#d92d20;color:#b42318;background:#fff1f0}
#d3dOv .d3h{position:fixed;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#0a84ff;border:2px solid #fff;box-shadow:0 0 0 1px #0a84ff,0 2px 6px rgba(0,0,0,.25);pointer-events:auto;cursor:ns-resize}
#d3dOv .d3h[data-h="vor"]{border-radius:3px;cursor:ew-resize;background:#2fb344;box-shadow:0 0 0 1px #1d7a2c,0 2px 6px rgba(0,0,0,.25)}
#d3dOv input.d3i{position:fixed;transform:translate(-50%,-50%);width:74px;pointer-events:auto;font:600 12px system-ui,sans-serif;border:2px solid #0a84ff;border-radius:6px;padding:1px 4px;text-align:center}
#d3dBar{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:32;display:none;background:rgba(255,255,255,.96);border:1px solid #c9d6e6;border-radius:9px;padding:5px 8px;font:12px system-ui,sans-serif;color:#0a2540;box-shadow:0 4px 14px rgba(10,37,64,.1);max-width:calc(100% - 40px)}
#d3dBar .r{display:flex;gap:4px;align-items:center;flex-wrap:wrap}#d3dBar button{font:12px system-ui,sans-serif;border:1px solid #c9d6e6;background:#fff;border-radius:6px;padding:2px 7px;cursor:pointer}
#d3dBar button.on{background:#0a84ff;color:#fff;border-color:#0a84ff}#d3dBar .sep{width:1px;height:18px;background:#d5dde8;margin:0 3px}
#d3dBar .bno{margin-top:4px;display:flex;flex-direction:column;gap:2px}#d3dBar .bno div{display:flex;gap:6px;align-items:center}#d3dBar .bno .f{color:#b42318}#d3dBar .bno .i{color:#4b5563}
#d3dBar .bno button{padding:0 6px;border-color:#d92d20;color:#b42318}`;
let OV=null,BAR=null,EDIT=null,DRAG=null;
function dom(){if(OV)return;const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 OV=document.createElement('div');OV.id='d3dOv';document.body.appendChild(OV);
 BAR=document.createElement('div');BAR.id='d3dBar';(C.host||document.querySelector('#three')||document.body).appendChild(BAR);
 OV.addEventListener('pointerdown',ovDown);BAR.addEventListener('click',barClick);BAR.addEventListener('pointerdown',e=>e.stopPropagation())}
const scr=(p)=>{const r=C.renderer.domElement.getBoundingClientRect(),v=C.T3(p[0],p[1],p[2]).project(C.cam);if(v.z>1||v.z<-1)return null;return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height,r]};
const active=()=>in3()&&C.renderer&&C.sel==='DACH'&&R()&&R().typ!=='kein'&&!C.cutTop;
// Ankerpunkte am Dach (Weltkoordinaten x,y,z) – die dem Betrachter zugewandte Seite
function anchors(){const g=rg();if(!g)return null;const W=W2of(g),X=g.X!==false,e=g.e,sa=X?e[0]:e[1],sb=X?e[2]:e[3],c0=X?e[1]:e[0],c1=X?e[3]:e[2],sm=(sa+sb)/2,cm=(c0+c1)/2;
 const cam=C.cam.position,cp=[cam.x,-cam.z],toSC=p=>X?p:[p[1],p[0]],cs=toSC(cp),P=(s,c,z)=>{const q=W(s,c);return[q[0],q[1],z]};
 const L={g};if(g.typ==='flach'){L.ok=P(sm,cm,g.zTop+.05);return L}
 const ph=g.ph||1,sd=g.typ==='pult'?(ph>0?-1:1):(cs[1]<cm?-1:1),cf=sd<0?c0:c1,ce=sd<0?g.ce0:g.ce1,send=cs[0]<sm?g.s0:g.s1;
 let rc=cm,rs=send;if(g.typ==='pult')rc=ph>0?c1:c0;if(g.typ==='walm')rs=cs[0]<sm?(g.sm-g.rh):(g.sm+g.rh);
 const zAt=(s,c)=>{const q=W(s,c);return g.zAt(q[0],q[1])};
 // entlang der Traufe verteilt, damit sich Griffe und Masse nicht überdecken (vom Betrachter aus: Kniestock, Traufe, Vordach)
 const near=cs[0]<sm?-1:1,sT=sm+near*(sb-sm)*.15,sK=sm+near*(sb-sm)*.6,sV=sm-near*(sb-sm)*.4;
 L.first=P(rs,rc,g.zF);L.traufe=P(sT,cf,g.zE);L.vor=P(sV,ce,zAt(sV,ce));L.neig=P(sm-near*(sb-sm)*.1,(cf+rc)/2,zAt(sm,(cf+rc)/2)+.05);
 L.knie=P(sK,cf,(floorZ()+g.zE)/2);L.nOut=X?[0,sd]:[sd,0];L.sd=sd;return L}
let LAST='';
function draw(){dom();if(!active()){if(OV.childElementCount)OV.innerHTML='';BAR.style.display='none';LAST='';return}
 const A=anchors();if(!A){OV.innerHTML='';BAR.style.display='none';return}const g=A.g,r=R(),kn=kniestock(g),bad=badSet();
 const items=[];if(g.typ==='flach')items.push(['l','ok',A.ok,'OK Dach '+dz0(g.zTop)]);
 else{items.push(['l','first',A.first,(g.typ==='pult'?'Hohe Seite ':'First ')+dz0(g.zF),bad.first],['h','first',A.first],['l','neig',A.neig,'Neigung '+String(Math.round((+r.neig||0)*10)/10)+'°',bad.neig],
  ['l','traufe',A.traufe,'Traufe '+dz0(g.zE),bad.traufe],['h','traufe',A.traufe],['l','knie',A.knie,'Kniestock '+f2(kn),bad.knie],['l','vor',A.vor,'Vordach '+f2(+r.vor||0)],['h','vor',A.vor])}
 // Elemente einmal anlegen, dann nur verschieben (kein Neuaufbau je Bild)
 const sig=items.map(i=>i[0]+i[1]).join();if(sig!==LAST){OV.innerHTML=items.map(i=>i[0]==='l'?`<div class="d3l" data-l="${i[1]}" title="Antippen und Wert eintippen"></div>`:`<div class="d3h" data-h="${i[1]}" title="${i[1]==='vor'?'Ziehen: Vordach':i[1]==='first'?'Ziehen: Firsthöhe (Neigung folgt)':'Ziehen: Traufe/Kniestock'}"></div>`).join('');LAST=sig}
 const els=OV.children;const lab={first:-22,traufe:-20,vor:20};
 items.forEach((it,i)=>{const el=els[i];if(!el)return;if(EDIT&&EDIT.k===it[1]&&it[0]==='l'){el.style.display='none';return}const s=scr(it[2]);if(!s){el.style.display='none';return}
  el.style.display='';let x=s[0],y=s[1];if(it[0]==='l'&&lab[it[1]]!=null)y+=lab[it[1]];if(it[0]==='h'&&it[1]==='vor'){x+=0}
  el.style.left=x+'px';el.style.top=y+'px';if(it[0]==='l'){if(el.textContent!==it[3])el.textContent=it[3];el.classList.toggle('bad',!!it[4])}});
 bar(g)}
function badSet(){const o={};for(const x of BN.list){if(x[0]!=='f')continue;if(/Kniestock/.test(x[1]))o.knie=1;if(/Dachneigung/.test(x[1]))o.neig=1;if(/Firsthöhe|Gesamthöhe/.test(x[1]))o.first=1;if(/Fassadenhöhe|Gebäudehöhe/.test(x[1]))o.traufe=1}return o}
let BARSIG='',FIX=[];
function bar(g){const r=R();BAR.style.display='block';const L=bno();FIX=L.map(fixOf);
 const sig=[r.typ,r.dg?1:0,L.map(x=>x[0]+x[1]).join('|')].join('#');if(sig===BARSIG)return;BARSIG=sig;
 const fb=(k,t)=>`<button data-df="${k}" class="${r.typ===k?'on':''}">${t}</button>`;
 BAR.innerHTML=`<div class="r"><b style="margin-right:4px">Dach</b>${fb('sattel','Sattel')}${fb('walm','Walm')}${fb('pult','Pult')}${fb('flach','Flach')}<span class="sep"></span>`+
  (steep(r)?`<button data-dg="1" class="${r.dg?'on':''}" title="Dachgeschoss mit Kniestock- und Giebelwänden">Dachgeschoss</button><button data-dg="0" class="${r.dg?'':'on'}" title="Kein Dachgeschoss, Wände trotzdem bis unters Dach">Kaltdach</button><span class="sep"></span>`:'')+
  `<span style="color:#6b7280">Griffe ziehen · Mass antippen und eintippen</span></div>`+
  (L.length?`<div class="bno">${L.map((x,i)=>`<div class="${x[0]==='f'?'f':'i'}">${x[0]==='f'?'⚠':'✓'} ${esc(x[1])}${FIX[i]?` <button data-fix="${FIX[i].key}">${esc(FIX[i].lab)}</button>`:''}</div>`).join('')}</div>`:'')}
function barClick(e){const b=e.target.closest('button');if(!b)return;e.stopPropagation();
 if(b.dataset.df){form(b.dataset.df);return}
 if(b.dataset.dg!=null){const r=R();r.kalt=b.dataset.dg==='0'?1:0;if(b.dataset.dg==='1'){if(!r.dg)dgOn()}else if(r.dg)dgOff();else C.commit();return}
 if(b.dataset.fix!=null){const f=FIX.find(x=>x&&x.key===b.dataset.fix);if(f)f.run()}}
// Mass antippen → Eingabe
function edit(k,el){if(k==='ok')return;const g=rg(),r=R(),v=k==='first'?g.zF:k==='neig'?(+r.neig||0):k==='knie'?kniestock(g):k==='traufe'?g.zE:+r.vor||0;
 const inp=document.createElement('input');inp.className='d3i';inp.value=k==='neig'?String(Math.round(v*10)/10):f2(v);inp.style.left=el.style.left;inp.style.top=el.style.top;OV.appendChild(inp);EDIT={k,inp};
 setTimeout(()=>{inp.focus();inp.select()},0);
 const done=ok=>{if(!EDIT||EDIT.inp!==inp)return;EDIT=null;const val=num(inp.value);inp.remove();if(ok&&val!=null)apply(k,val);LAST=''};
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();done(true)}if(e.key==='Escape'){e.preventDefault();done(false)}});
 inp.addEventListener('blur',()=>done(true))}
function ovDown(e){const l=e.target.closest('.d3l'),h=e.target.closest('.d3h');if(!l&&!h)return;e.stopPropagation();e.preventDefault();
 if(l){edit(l.dataset.l,l);return}
 const k=h.dataset.h,A=anchors();if(!A)return;const g=A.g,r=R(),P=A[k];const s0=scr(P);if(!s0)return;
 // Richtung am Bildschirm: Höhe (+1 m) bzw. nach aussen (+1 m)
 const P1=k==='vor'?[P[0]+A.nOut[0],P[1]+A.nOut[1],P[2]]:[P[0],P[1],P[2]+1],s1=scr(P1);if(!s1)return;const v=[s1[0]-s0[0],s1[1]-s0[1]],pxm=Math.max(4,len(v)),u=mul(v,1/pxm);
 DRAG={k,x0:e.clientX,y0:e.clientY,u,pxm,v0:k==='first'?g.zF:k==='traufe'?g.zE:+r.vor||0,snap:JSON.stringify(r),raf:0,last:null};
 try{h.setPointerCapture(e.pointerId)}catch(_){}
 const mv=ev=>{if(!DRAG)return;const d=dot([ev.clientX-DRAG.x0,ev.clientY-DRAG.y0],DRAG.u)/DRAG.pxm,val=Math.round((DRAG.v0+d)*100)/100;if(val===DRAG.last)return;DRAG.last=val;
  if(DRAG.raf)return;DRAG.raf=requestAnimationFrame(()=>{if(!DRAG)return;DRAG.raf=0;const x=DRAG.last;let err=null;if(DRAG.k==='first')err=setFirst(x);else if(DRAG.k==='traufe')err=setTraufe(x);else setVor(x);
   if(!err){C.build3();if(C.applyClip)C.applyClip();bno(true);BARSIG='';draw()}})};
 const up=ev=>{h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);const d=DRAG;DRAG=null;if(!d)return;if(d.raf)cancelAnimationFrame(d.raf);
  if(d.last==null)return;if(d.k==='first')setFirst(d.last);else if(d.k==='traufe')setTraufe(d.last);else setVor(d.last);C.commit();const g2=rg();
  C.say(d.k==='first'?`First ${dz0(g2.zF)}, Neigung ${Math.round(R().neig*10)/10}°.`:d.k==='traufe'?`Traufe ${dz0(g2.zE)}, Kniestock ${f2(kniestock(g2))}.`:`Vordach ${f2(+R().vor||0)} m.`)};
 h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)}
// Dach im 3D zeigen: Schnitt über dem Geschoss aus, Dach wählen
function show3d(){const r=R();if(r.typ==='kein'){form('sattel')}if(C.sketch&&C.sketch.CUT&&C.sketch.CUT.on)C.sketch.cut(false);C.select('DACH')}
H.frame3.push(()=>{if(OV||active())draw();return false});
H.refresh.push(()=>{if(in3())bno(true);/* mod:tempo im Plan zeigt es niemand */if(!in3()&&OV){OV.innerHTML='';LAST='';if(BAR)BAR.style.display='none'}});
// Dach gewählt im 3D: Schnitt über dem Geschoss würde das Dach verstecken
let selWas=null;H.refresh.push(()=>{if(C.sel==='DACH'&&selWas!=='DACH'&&in3()&&C.sketch&&C.sketch.CUT&&C.sketch.CUT.on){C.sketch.cut(false);C.say('Dach gewählt: ganzes Haus sichtbar. Griffe ziehen oder Masse antippen.')}selWas=C.sel});

// Dachgeschoss: Decken von mod/huelle.js über dem Dachgeschoss weg (das Dach ist die Decke)
H.build3.push((model3)=>{const r=R(),g=r&&r.dg?rg():null;if(!g||!g.mine||!(g.a>0))return;const t=topLv(),zW=t.z+t.h-.3;
 for(const m of model3.children){if(!m.isMesh||!/^huelle_/.test(m.name||'')||!m.userData.ids)continue;const I=m.userData.ids,pa=m.geometry.attributes.position;let ch=false;
  for(let k=0;k<I.length;k++){if(I[k]!=='')continue;const y=Math.min(pa.getY(3*k),pa.getY(3*k+1),pa.getY(3*k+2));if(y<zW)continue;const x0=pa.getX(3*k),y0=pa.getY(3*k),z0=pa.getZ(3*k);pa.setXYZ(3*k+1,x0,y0,z0);pa.setXYZ(3*k+2,x0,y0,z0);ch=true}
  if(ch){pa.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingSphere()}}});

/* ================= 3. Flachdach: Wandanschluss mit Anschlussblech ================= */
const AUFB=.15;// Aufbordung über Belag/Substrat (SIA 271, Annahme)
function runs(){const A=C.huelle&&C.huelle.ana&&C.huelle.ana();if(!A)return[];const out=[];
 for(const t of A.terr){const up=A.IN[t.li+1];if(!up)continue;let isUp=q=>{const k=A.at(q);return k>=0&&up[k]&&!t.set[k]},isPar=q=>{const k=A.at(q);return k>=0&&t.par[k]};
  // mod:huelle genau: Kanten der echten Belagsfläche statt Zellränder (sonst Blech abgetreppt an schrägen Wänden)
  let EB=t.deckB;const ex=C.huelle.terrEx?C.huelle.terrEx(t):null;
  if(ex&&ex.deck.length){const inA=(q,Rs)=>Rs.some(R=>C.inPoly(q,R));isUp=q=>inA(q,ex.up);isPar=q=>ex.par.filter(R=>C.inPoly(q,R)).length%2===1;/* mod:tempo mit Löchern */EB=[];
   for(const R of ex.deck){for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],u=sub(b,a),L=len(u);if(L<1e-4)continue;EB.push({a,b,n:[u[1]/L,-u[0]/L]})}}}
  for(const e of EB){const u0=sub(e.b,e.a),L=len(u0);if(L<.05)continue;const u=mul(u0,1/L),n=e.n,st=.05,N=Math.max(1,Math.round(L/st));let cur=null;
   const flush=()=>{if(!cur)return;let a=cur[0],b=cur[1];
     // von Mauerecke zu Mauerecke: über den Dachrand hinaus bis zur Aussenkante verlängern
     for(const [end,dir] of [['a',-1],['b',1]]){let p=end==='a'?a:b,k=0;while(k<120&&isPar(add(add(p,mul(u,dir*.006)),mul(n,-.03)))&&isUp(add(add(p,mul(u,dir*.006)),mul(n,.03)))){p=add(p,mul(u,dir*.01));k++}if(end==='a')a=p;else b=p}
     if(len(sub(b,a))>.1)out.push({t,a,b,n,u,z0:t.ok-.04,z1:t.ok+AUFB});cur=null};
   for(let i=0;i<N;i++){const s=(i+.5)*L/N,q=add(e.a,mul(u,s)),w=isUp(add(q,mul(n,.03)));const qa=add(e.a,mul(u,i*L/N)),qb=add(e.a,mul(u,(i+1)*L/N));if(w){if(cur)cur[1]=qb;else cur=[qa,qb]}else flush()}flush()}}
 return C.rinne&&C.rinne.ohneTueren?C.rinne.ohneTueren(out):out/* mod:rinne kein Blech vor Fenstertüren */}
// Grundriss der Blechkörper (Dicke 12 mm vor der Wand, Kappleiste 4 cm)
const quad=(a,b,n,d0,d1)=>{const q=[add(a,mul(n,-d0)),add(b,mul(n,-d0)),add(b,mul(n,-d1)),add(a,mul(n,-d1))];return C.polyArea(q)<0?q.reverse():q};
let BM=null;
H.build3.push((model3,{pick,li})=>{const rs=runs();if(!rs.length)return;const T=C.THREE,arr=[],ids=[],cutTop=C.cutTop;
 for(const x of rs){if(cutTop&&x.t.li>=li)continue;const id=((C.M.terrasse||[]).find(e=>e.lv===x.t.hi.id)||{}).id||'';
  C.prism(arr,ids,id,quad(x.a,x.b,x.n,.002,.014),x.z0,x.z1);C.prism(arr,ids,id,quad(x.a,x.b,x.n,.002,.045),x.z1,x.z1+.012)}
 if(!arr.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.computeVertexNormals();
 if(!BM)BM=new T.MeshStandardMaterial({color:0x5d6369,roughness:.4,metalness:.5});const m=new T.Mesh(g,BM);m.name='dach3d_blech';m.userData.ids=ids;m.userData.std=BM;try{m.userData.cap=C.capMat(BM,'d3d_blech')}catch(_){}
 m.castShadow=true;m.receiveShadow=true;model3.add(m);pick.push(m)});
// Schnitt (auch Detail 1:20) und Fassade
H.elevData.push(({E,items,cuts,U,Dp,ivCut})=>{const rs=runs();if(!rs.length)return;
 for(const x of rs){const q=quad(x.a,x.b,x.n,.002,.014),ds=q.map(Dp);
  if(E.cut&&Math.min(...ds)<0&&Math.max(...ds)>0){const iv=ivCut(q);if(iv){const iv0=ivCut(quad(x.a,x.b,x.n,.002,.008))||iv;cuts.push({u0:iv0[0],u1:iv0[1],z0:x.z0,z1:x.z1,mat:'stahl',thin:1,blech:1})/* Abdichtung hochgezogen statt zweiter Linie (Christian 25.12.2026: «Anschlussblech» gestrichen, «Dicke?») */;
    const iv2=ivCut(quad(x.a,x.b,x.n,.002,.045));if(iv2)cuts.push({u0:iv2[0],u1:iv2[1],z0:x.z1,z1:x.z1+.012,mat:'frame',thin:1,blech:1})}}
  else if(!(E.cut&&Math.max(...ds)<=0)&&!(E.cut&&(C.scale||50)>20)/* Schnitt 1:50: hinter der Schnittebene kein Blechstreifen vor der Wand (Christian 25.12.2026, Attika 911: Abdichtung liegt unter dem Wandsockel, «Anschlussblech» gestrichen) */){const us=q.map(U),u0=Math.min(...us),u1=Math.max(...us);if(u1-u0<.03)continue;const d=Math.min(...ds)-.002;
   items.push({t:'p',d,pts:[[u0,x.z0+.04],[u1,x.z0+.04],[u1,x.z1],[u0,x.z1]],u0,u1,fill:'#e9ecef'});items.push({t:'p',d:d-.001,pts:[[u0,x.z1],[u1,x.z1],[u1,x.z1+.012],[u0,x.z1+.012]],u0,u1,fill:'#cfd4da'})}}});
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut)return'';const rs=runs();if(!rs.length)return'';const E=D.E,U=q=>dot(sub(q,E.O),E.u),Dp=q=>dot(sub(q,E.O),E.v);let o='';
 for(const x of rs){const ds=[x.a,x.b].map(Dp);if(!(Math.min(...ds)<0&&Math.max(...ds)>0)){const q=quad(x.a,x.b,x.n,0,.014).map(Dp);if(!(Math.min(...q)<0&&Math.max(...q)>0))continue}
  const t=-ds[0]/(ds[1]-ds[0]),p=add(x.a,mul(sub(x.b,x.a),isFinite(t)?Math.max(0,Math.min(1,t)):.5)),u=U(add(p,mul(x.n,-.014))),s=C.W2S([u,x.z1+.006]),k=C.T(1),dir=dot(mul(x.n,-1),E.u)>=0?1:-1;
  o+=`<g data-aufort="${C.esc(JSON.stringify({id:'aufb',n:1,A:[[[+u.toFixed(3),+(x.z1+.006).toFixed(3)]]]}))}" pointer-events="none" font-family="${C.FONT}" font-size="${C.T(1.8).toFixed(1)}" fill="#111"><path d="M${s[0].toFixed(1)} ${s[1].toFixed(1)}l${(dir*k*4).toFixed(1)} ${(-k*4).toFixed(1)}h${(dir*k*3).toFixed(1)}" stroke="#111" stroke-width="${C.lw(.13)}" fill="none"/>`+
   `<text x="${(s[0]+dir*k*7.6).toFixed(1)}" y="${(s[1]-k*3.4).toFixed(1)}" text-anchor="${dir>0?'start':'end'}">Aufbordung ${Math.round(AUFB*100)} cm über ${x.t.s.belag==='gruen'?'Substrat':'Belag'}</text></g>`}
 return o});
// Eigenschaften Terrasse/Flachdach: Hinweis auf den Wandanschluss; Dach: Dachgeschoss/Kaltdach, Masse
H.propsAdd.push((el,id)=>{if(!el||!id)return'';
 if(id.startsWith('GT')){const rs=runs().filter(x=>x.t.hi.id===el.lv);if(!rs.length)return'';const Ls=rs.reduce((s,x)=>s+len(sub(x.b,x.a)),0);
  return `<p class="sub" data-d3dwa="1"><b>Wandanschluss:</b> Anschlussblech mit Aufbordung ${Math.round(AUFB*100)} cm über ${el.belag==='gruen'?'Substrat':'Belag'} (SIA 271), durchgehend von Mauerecke zu Mauerecke, ${f2(Ls)} m an ${rs.length} Wand${rs.length===1?'':'abschnitten'}. Freie Ränder: Dachrandabschluss.</p>`}
 if(id==='DACH'&&steep(el)){const g=rg(),kn=kniestock(g),t=topLv();
  return `<p class="sub" data-d3dprop="1">${el.dg?`<b>Dachgeschoss</b> «${esc(t.name)}»: Kniestock- und Giebelwände gehen bis unter das Dach und wachsen mit.`:'<b>Kaltdach</b> (Estrich): Kniestock und Giebel geschlossen bis unter das Dach.'} Kniestock ${kn!=null?f2(kn):'–'} m. Im 3D: Griffe am Dach ziehen oder Masse antippen; Befehle «Firsthöhe 8.50», «Neigung 35°», «Kniestock 0.90», «Vordach 0.60».</p>`}
 return''});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.tx!=='d3knie')return;const v=num(t.value);if(v!=null)apply('knie',v/100)});
C.dach3d={dg,dgOn,dgOff,apply,form,setFirst,kniestock,runs,anchors,show3d,bno,get active(){return active()}};
