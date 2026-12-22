// mod:kontext – Rechtsklick-Menü im Plan, einheitliches Wählen/Löschen/Verschieben für alle Elementarten,
// Fenster/Türen entlang der Wand ziehen (mit Live-Massen, auch in eine andere Wand), Bogen aus einer geraden Wand.
// Christian 12.2026: «Befehle mit Rechtsklick, dann hat man das gerade dort, wo man es braucht» · «Mit Delete muss ich das
// unbedingt löschen … bei allen immer gleich» · «Sonderbauteil … nicht verschieben» · «Fenster verschieben geht nicht» ·
// Bogenwand nicht als eigenes Symbol, sondern Rechtsklick auf die gerade Wand › «Bogen erstellen» und ziehen.
const C=window.CAD;const H=C.HOOKS;
H.ctx=H.ctx||[];H.boxIds=H.boxIds||[];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const DEG=Math.PI/180,r6=v=>Math.round(v*1e9)/1e9/* mod:genau 0.01 mm: Drehen/Spiegeln nur Rechenrauschen weg */,fm=v=>C.fm(v),esc=s=>C.esc(String(s));
const isPt=q=>Array.isArray(q)&&q.length===2&&typeof q[0]==='number'&&typeof q[1]==='number';
const isPts=q=>Array.isArray(q)&&q.length>0&&q.every(isPt);
const $=s=>document.querySelector(s);

/* ---------- Bogenwand ist kein eigenes Werkzeug mehr ---------- */
{const i=C.TOOLS.findIndex(t=>t[0]==='bogen');if(i>=0){C.TOOLS.splice(i,1);C.toolsUI()}}

/* ---------- Elemente ---------- */
// Arten mit eigenem Ziehen in ihrem Modul (Stütze/Unterzug/Aussparung, 2D, Symbol, Fallrohr) oder nicht verschiebbar (Terrasse folgt dem Bau)
const OWN=['BS','BU','BA','ZE','ZS','GR'],FIXED=['GT'];
const xk=id=>id?C.XK.find(x=>id.startsWith(x.pre)):null;
const exists=id=>{if(!id||id==='PK')return false;try{const e=C.findAny(id);return e!==undefined&&e!==null}catch(_){return false}};
const symList=()=>C.M.symbole||C.M[(C.XK.find(x=>x.pre==='ZS')||{}).k]||[];
const isSperr=id=>/^ZS\d/.test(id)&&!symList().some(e=>e.id===id)&&(C.M.sperr||[]).some(z=>z.id===id);
function selIds(){const s=C.hl.size?[...C.hl]:C.sel?[C.sel]:[];return s.filter(id=>exists(id)||isSperr(id))}
// Bogenwand: ein Stück gewählt = ganze Bogenwand
function expand(ids){const out=new Set(ids);for(const id of ids){const w=C.M.walls.find(x=>x.id===id);if(w&&w.bg)C.M.walls.filter(x=>x.bg===w.bg).forEach(x=>out.add(x.id))}return[...out]}
const XN={BS:'Stütze',BU:'Unterzug',BA:'Aussparung',AXS:'Achse',HLN:'Hilfslinie',FF:'Sonderbauteil',ZE:'2D-Linie',ZS:'Symbol',GT:'Terrasse',GR:'Fallrohr'};
function nameOf(id){if(isSperr(id))return 'Sperrzone';const el=C.findAny(id),k=C.kindOf(id),x=xk(id);
 if(x)return(XN[x.pre]||x.name)+(el&&el.name&&x.pre!=='FF'?' '+el.name:el&&el.name?' «'+el.name+'»':'');
 if(k==='wall')return(el.bg?'Bogenwand ':'Wand ')+((C.WT[el.type]||{}).kurz||'');if(k==='open')return C.on(el);if(k==='room')return 'Raum '+(el.name||'');
 return({stair:'Treppe',dim:'Mass',text:'Text',kamin:'Kamin',roof:'Dach'})[k]||id}

// Klick auf eine Fenster-/Türöffnung trifft immer die Öffnung, nie die Wand dahinter
function openAt(p){if(!p)return null;C.joints();for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==C.M.cur)continue;const I=C.infC.get(w.id);if(!I)continue;
  const rel=sub(p,I.a),al=dot(rel,I.u),pp=Math.abs(cr(I.u,rel));if(pp<=I.T/2+.02&&Math.abs(al-o.t)<=o.w/2)return o}return null}
function hitAt(e,p){let id=null;try{id=C.hitId(e)}catch(_){}
 if(C.viewMode==='plan'&&(!id||C.kindOf(id)==='wall')){const o=openAt(p);if(o)return o.id}
 return id}

/* ---------- Geometrie: Verschieben, Drehen, Spiegeln (alle Arten) ---------- */
// Schnappschuss der betroffenen Elemente (inkl. Öffnungen der Wände) zum Zurücksetzen
function snapOf(ids){const els=[];for(const id of expand(ids)){const e=C.findAny(id);if(e&&typeof e==='object')els.push([e,JSON.parse(JSON.stringify(e)),id])}
 const wid=new Set(els.filter(x=>C.kindOf(x[2])==='wall').map(x=>x[2]));for(const o of C.M.open)if(wid.has(o.wall))els.push([o,JSON.parse(JSON.stringify(o)),o.id]);
 for(const id of ids)if(isSperr(id)){const z=C.M.sperr.find(q=>q.id===id);els.push([z,JSON.parse(JSON.stringify(z)),id])}
 return els}
function restore(S){for(const [e,o] of S){Object.keys(e).forEach(k=>delete e[k]);Object.assign(e,JSON.parse(JSON.stringify(o)))}}
// fp: Punkt, fv: Richtung, an: Drehwinkel in ° (Bauteile mit «rot»), mir: Spiegelachse in ° oder null
function xfEl(e,id,fp,fv,an,mir){const k=C.kindOf(id);
 if(k==='open')return;// Öffnungen wandern mit ihrer Wand
 if(k==='wall'){e.a=fp(e.a);e.b=fp(e.b);if(e.arc){e.arc={...e.arc,a:fp(e.arc.a),b:fp(e.arc.b)}}
  if(mir!=null){[e.a,e.b]=[e.b,e.a];const L=len(sub(e.b,e.a));C.M.open.forEach(o=>{if(o.wall===e.id){o.t=L-o.t;if(o.hinge)o.hinge=o.hinge==='l'?'r':'l'}});
   if(e.arc){const A=e.arc,sw=C.waende.arcGeo(A).sw;e.arc={...A,a:A.b,b:A.a,fix:(A.fix||[]).map(x=>({...x,t:sw-x.t}))}}}return}
 if(k==='room'){e.poly=e.poly.map(fp);if(mir!=null)e.poly.reverse();return}
 if(k==='stair'){e.a=fp(e.a);e.dir=nrm(fv(e.dir));if(mir!=null&&e.hl)[e.hl.l,e.hl.r]=[e.hl.r,e.hl.l];return}
 if(k==='dim'){C.chainNorm(e);e.pts=e.pts.map(fp);e.base=fp(e.base);e.dir=nrm(fv(e.dir));return}
 if(k==='text'){e.p=fp(e.p);return}
 if(k==='kamin'){const q=fp([e.x,e.y]);e.x=q[0];e.y=q[1];const v=fv([1,0]);if(Math.abs(v[1])>.7)[e.b,e.t]=[e.t,e.b];return}
 // Erweiterungen: alle Punktfelder
 for(const key of Object.keys(e)){const v=e[key];if(key==='n'||key==='dir'||key==='u')continue;if(isPt(v))e[key]=fp(v);else if(isPts(v))e[key]=v.map(fp)}
 if(isPt(e.n))e.n=nrm(fv(e.n));
 if(typeof e.rot==='number'||/^(ZS|BS)/.test(id)){const r=+e.rot||0;if(mir!=null){e.rot=((2*mir-r)%360+360)%360;if('mir' in e||id.startsWith('ZS'))e.mir=!e.mir}else if(an)e.rot=((r+an)%360+360)%360}
 if(mir!=null&&Array.isArray(e.poly)&&e.poly.length>2)e.poly.reverse()}
function xform(S,fp,fv,an,mir){for(const [e,,id] of S){if(id!==e.id&&!isSperr(id))continue;if(C.kindOf(id)==='open'&&S.some(x=>x[0].id===e.wall))continue;xfEl(e,id,fp,fv,an,mir)}}
const movF=d=>({fp:q=>[q[0]+d[0],q[1]+d[1]],fv:v=>v});// mod:genau nur der Verschiebevektor rastet, Endpunkte nie einzeln (sonst kippt eine schräge Wand)
const rotF=(c,an)=>{const co=Math.cos(an*DEG),si=Math.sin(an*DEG),R=v=>[v[0]*co-v[1]*si,v[0]*si+v[1]*co];return{fp:q=>{const r=R(sub(q,c));return[r6(c[0]+r[0]),r6(c[1]+r[1])]},fv:R}};
const mirF=(c,ax)=>{const u=[Math.cos(ax*DEG),Math.sin(ax*DEG)],M2=v=>{const d=dot(v,u);return[2*d*u[0]-v[0],2*d*u[1]-v[1]]};return{fp:q=>{const r=M2(sub(q,c));return[r6(c[0]+r[0]),r6(c[1]+r[1])]},fv:M2}};
function ptsOf(e,id){const k=C.kindOf(id);if(k==='open'){const w=C.M.walls.find(x=>x.id===e.wall);return w?[C.pt(C.info(w),e.t,0)]:[]}
 if(k==='kamin')return[[e.x,e.y]];if(k==='dim'){C.chainNorm(e);return e.pts}const out=[];
 for(const key of ['p','a','b','c','poly','pts'])if(isPt(e[key]))out.push(e[key]);else if(isPts(e[key]))out.push(...e[key]);return out}
function center(ids){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const id of expand(ids)){const e=isSperr(id)?C.M.sperr.find(z=>z.id===id):C.findAny(id);if(!e)continue;for(const q of ptsOf(e,id)){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}}
 return x0<=x1?[(x0+x1)/2,(y0+y1)/2]:null}

/* ---------- Löschen (überall gleich) ---------- */
function delIds(ids){let n=0;const all=expand(ids).sort((a,b)=>(/^R\d+$/.test(a)?1:0)-(/^R\d+$/.test(b)?1:0));/* mod:raumfenster Räume zuletzt: mit den Wänden weg, sonst bleibt der Raum (nur Name weg) */
 for(const id of all){if(isSperr(id)){C.M.sperr=C.M.sperr.filter(z=>z.id!==id);n++;continue}
  if(C.kindOf(id)==='open'){const k=C.M.open.length;C.M.open=C.M.open.filter(o=>o.id!==id);if(C.M.open.length!==k)n++;continue}// nur die Öffnung, nie die Wand
  if(C.del(id))n++}
 C.sel=null;C.hl.clear();C.commit();return n}
/* Löschen im Umbau (Christian 16.12.2026): Bestand löschen heisst meist Abbruch (gelb), manchmal ist es ein Fehler und kommt ganz weg → wählen */
const PHK=['wall','open','stair','kamin'];
function bestOf(ids){if(C.M.pv==='bestand')return[];const st=C.M.store||C.M;if(!(st.walls||[]).some(w=>w.ph==='b'))return[];
 return expand(ids).filter(id=>{if(isSperr(id))return false;const e=C.findAny(id);if(!e||typeof e!=='object')return false;const k=C.kindOf(id),x=xk(id);if(!(PHK.includes(k)||(x&&!FIXED.includes(x.pre))))return false;return e.ph==='b'&&!e.ab})}
function abbrIds(ids){const b=bestOf(ids),bs=new Set(b),rest=expand(ids).filter(id=>!bs.has(id));
 for(const id of b){const e=C.findAny(id);e.ph='b';e.ab=true}
 let n=0;if(rest.length){C.sel=null;C.hl.clear();for(const id of rest){if(isSperr(id)){C.M.sperr=C.M.sperr.filter(z=>z.id!==id);n++;continue}if(C.kindOf(id)==='open'){const k=C.M.open.length;C.M.open=C.M.open.filter(o=>o.id!==id);if(C.M.open.length!==k)n++;continue}if(C.del(id))n++}}
 if(C.M.pv==='neu')C.M.pv='umbau';C.sel=null;C.hl.clear();C.commit();if(C.varUI)C.varUI();
 C.say(b.length+(b.length===1?' Bauteil':' Bauteile')+' als Abbruch (gelb) markiert'+(n?', '+n+' neue gelöscht':'')+'. Ctrl+Z holt zurück.');return b.length}
let DELBOX=null,MXY=[innerWidth/2,innerHeight/2];
document.addEventListener('pointermove',e=>{MXY=[e.clientX,e.clientY]},true);
function delBoxClose(){if(DELBOX){DELBOX.remove();DELBOX=null}}
function delAsk(ids,nm){delBoxClose();const b=bestOf(ids),d=document.createElement('div');d.id='kxDel';
 d.innerHTML=`<div class="hd">${esc(nm||(b.length+' Bestand-Bauteile'))} löschen</div><div class="tx">Ist Bestand. Was soll damit geschehen?</div>`+
  `<button data-d="ab" class="ab"><b>Abbruch</b> (gelb markiert)<kbd>Enter</kbd></button><button data-d="weg"><b>Ganz weg</b> (Fehler / Korrektur)<kbd>Shift+Entf</kbd></button><button data-d="x">Abbrechen<kbd>Esc</kbd></button>`;
 document.body.appendChild(d);DELBOX=d;DELBOX.ids=ids;DELBOX.nm=nm;
 const r=d.getBoundingClientRect();d.style.left=Math.max(4,Math.min(MXY[0]+12,innerWidth-r.width-6))+'px';d.style.top=Math.max(4,Math.min(MXY[1]+12,innerHeight-r.height-6))+'px';
 d.onpointerdown=ev=>ev.stopPropagation();d.querySelector('[data-d="ab"]').focus();
 d.onclick=ev=>{const x=ev.target.closest('[data-d]');if(!x)return;ev.stopPropagation();delPick(x.dataset.d)};C.say('Bestand löschen: Abbruch (gelb) oder ganz weg?')}
function delPick(v){if(!DELBOX)return;const {ids,nm}=DELBOX;delBoxClose();if(v==='ab')abbrIds(ids);else if(v==='weg'){const n=delIds(ids);C.say((nm?nm:n+' Elemente')+' ganz gelöscht (nicht als Abbruch). Ctrl+Z holt zurück.')}else C.say('Nichts gelöscht.')}
function delSel(hart){const ids=selIds();if(!ids.length)return false;if(!hart&&bestOf(ids).length){delAsk(ids,ids.length===1?nameOf(ids[0]):null);return true}const nm=ids.length===1?nameOf(ids[0]):null,n=delIds(ids);C.say(n?(nm?nm+' gelöscht.':n+' Elemente gelöscht.')+' Ctrl+Z holt zurück.':'Nichts gelöscht.');return true}

/* ---------- Zustand ---------- */
let MENU=null,RC=null,MODE=null,OD=null,GD=null;
const LIVE={txt:'',p:null};

/* ---------- Kopieren ---------- */
function newId(pre){let n=1;while(exists(pre+n))n++;return pre+n}
function cloneIds(ids){const out=[],bgMap={};
 for(const id of expand(ids)){const k=C.kindOf(id);if(k==='open'||isSperr(id))continue;const e=C.findAny(id);if(!e)continue;const c=JSON.parse(JSON.stringify(e));delete c.hide;delete c.nr;
  const x=xk(id);let arr;
  if(x){c.id=newId(x.pre);arr=C.M[x.k]=C.M[x.k]||[]}
  else{const pre={wall:'W',room:'R',stair:'S',text:'TX',dim:'D',kamin:'K'}[k];if(!pre)continue;c.id=newId(pre);arr=C.M[{wall:'walls',room:'rooms',stair:'stairs',text:'texts',dim:'dims',kamin:'kamine'}[k]]=C.M[{wall:'walls',room:'rooms',stair:'stairs',text:'texts',dim:'dims',kamin:'kamine'}[k]]||[]}
  if(k==='wall'&&e.bg){c.bg=bgMap[e.bg]=bgMap[e.bg]||('BG'+Date.now().toString(36)+Math.floor(Math.random()*1e3))}
  if(k==='room')c.name=(e.name||'Raum')+' Kopie';
  arr.push(c);out.push(c.id);
  if(k==='wall')for(const o of C.M.open.filter(q=>q.wall===e.id)){const oc=JSON.parse(JSON.stringify(o));delete oc.hide;delete oc.nr;oc.id=newId(o.kind==='fenster'?'F':'T');oc.wall=c.id;C.M.open.push(oc)}}
 return out}

/* ---------- Modi: Verschieben, Drehen, Bogen ---------- */
function setSel(ids){C.hl=new Set(ids.filter(exists));C.sel=null;if(C.hl.size===1){C.sel=[...C.hl][0];C.hl.clear()}C.refresh()}
function startMove(ids,p0,copy){if(C.schieben6&&C.schieben6.start(ids,p0,copy))return;// mod:schieben6 Basispunkt/Zielpunkt mit Fang, Anschlüsse bleiben
 if(C.tool!=='sel')C.setTool('sel');ids=expand(ids);
 if(ids.length===1&&C.kindOf(ids[0])==='open'){const o=C.findAny(ids[0]);startOpenDrag(null,p0,o,false,true);C.say('Fenster/Tür der Wand entlang verschieben: klicken setzt, Esc bricht ab. Über eine andere Wand fahren = dorthin.');return}
 const sp=C.snapPoint(p0,{ends:true,faces:true}).p;MODE={k:'mov',ids,S:snapOf(ids),p0:sp,copy,d:[0,0]};LIVE.p=p0;LIVE.txt='';
 C.say((copy?'Kopie':'Verschieben')+': Richtung mit der Maus zeigen, Abstand tippen «1.20» + Enter (oder «x y»). Klick setzt ab, Esc bricht ab.'/* mod:kontext3 */);C.renderPlan()}
function startRot(ids,p){if(C.tool!=='sel')C.setTool('sel');ids=expand(ids);const c=center(ids);if(!c){C.say('Nichts zum Drehen.');return}
 MODE={k:'rot',ids,S:snapOf(ids),c,a0:len(sub(p,c))>.15?Math.atan2(p[1]-c[1],p[0]-c[0]):null,an:0};LIVE.p=p;
 C.say('Drehen: Maus um den Mittelpunkt bewegen (rastet 15°, Alt = frei), klicken setzt. Winkel tippen «30» + Enter. Esc bricht ab.');C.renderPlan()}
function modeMove(e,p){if(!MODE)return;LIVE.p=p;
 if(MODE.k==='mov'){const q=C.snapPoint(p,{ends:true,faces:true}).p;let d=sub(q,MODE.p0);if(e&&e.shiftKey){if(Math.abs(d[0])>Math.abs(d[1]))d[1]=0;else d[0]=0}
  MODE.d=d;restore(MODE.S);const T=movF(d);xform(MODE.S,T.fp,T.fv,0,null);C.joints();LIVE.txt='Δx '+fm(d[0])+' · Δy '+fm(d[1])+' · '+fm(len(d))+' m'}
 else if(MODE.k==='rot'){const c=MODE.c;if(len(sub(p,c))<.15){C.renderPlan();return}const a=Math.atan2(p[1]-c[1],p[0]-c[0]);if(MODE.a0===null)MODE.a0=a;
  let an=(a-MODE.a0)/DEG;an=((an+540)%360)-180;const st=e&&e.altKey?1:15;an=Math.round(an/st)*st;rotTo(an)}
 else if(MODE.k==='bend')bendMove(p);
 C.renderPlan()}
function rotTo(an){MODE.an=an;restore(MODE.S);const T=rotF(MODE.c,an);xform(MODE.S,T.fp,T.fv,an,null);C.joints();LIVE.txt=fmA(an)}
const fmA=a=>(Math.round(a*10)/10).toString().replace('.',',')+'°';
function modeDone(){const m=MODE;MODE=null;LIVE.txt='';if(!m)return;
 if(m.k==='bend'){bendDone(m);return}
 C.refitRooms=true;C.commit();setSel(m.ids);
 C.say(m.k==='rot'?'Um '+fmA(m.an)+' gedreht.':(m.copy?'Kopie':'Verschoben')+': '+fm(m.d[0])+' / '+fm(m.d[1])+' m.')}
function modeCancel(){const m=MODE;MODE=null;LIVE.txt='';if(!m)return;
 if(m.k!=='bend'){restore(m.S);if(m.copy){const ids=new Set(m.ids);for(const id of m.ids){C.M.open=C.M.open.filter(o=>!ids.has(o.wall));C.del(id,true)/* mod:raumfenster Kopie ganz weg */}C.sel=null;C.hl.clear()}}
 C.joints();C.refresh();C.say('Abgebrochen.')}

/* ---------- Bogen aus gerader Wand ---------- */
function bendStart(w,drag){if(C.tool!=='sel')C.setTool('sel');const W=C.waende;
 if(w.bg){const A=w.arc;MODE={k:'bend',w,src:'bogen',a:A.a,b:A.b,f:A.f,f0:A.f,type:w.type,drag}}
 else MODE={k:'bend',w,src:'gerade',a:[...w.a],b:[...w.b],f:0,f0:0,type:w.type,drag};
 C.say(drag?'Bogen ziehen: Stich folgt der Maus, loslassen setzt.':'Bogen: Wandmitte mit der Maus ziehen, klicken setzt. Stich tippen «80» (cm) + Enter. Esc bricht ab.');C.renderPlan()}
function bendF(p){const m=MODE,u=nrm(sub(m.b,m.a)),n=[-u[1],u[0]],mid=mul(add(m.a,m.b),.5),c=len(sub(m.b,m.a));let f=dot(sub(p,mid),n);f=Math.round(f/.01)*.01;
 const mx=c/2-.01;if(Math.abs(f)>mx)f=Math.sign(f)*mx;return f}
function bendMove(p){const m=MODE;m.f=bendF(p);LIVE.txt=Math.abs(m.f)<.03?'gerade':'Stich '+fm(Math.abs(m.f))+' m · R '+fm(C.waende.arcGeo({a:m.a,b:m.b,f:m.f}).R)+' m'}
function toArc(w,f){const W=C.waende,L=len(sub(w.b,w.a)),G=W.arcGeo({a:w.a,b:w.b,f});
 const ops=C.M.open.filter(o=>o.wall===w.id).sort((x,y)=>x.t-y.t);
 const fix=[];for(const o of ops){const ch=o.w+.24,h2=Math.asin(Math.min(1,ch/2/G.R));let t=o.t/L*G.sw;t=Math.max(h2,Math.min(G.sw-h2,t));const last=fix[fix.length-1];
  if(last&&t-h2<last.t+Math.asin(Math.min(1,last.ch/2/G.R))+.001)t=last.t+Math.asin(Math.min(1,last.ch/2/G.R))+h2+.002;fix.push({t,ch,o})}
 const keep={};for(const k of ['ph','ab','var'])if(w[k]!==undefined)keep[k]=w[k];
 const id='BG'+Date.now().toString(36)+Math.floor(Math.random()*1e3);if(C.sel===w.id)C.sel=null;C.M.walls=C.M.walls.filter(x=>x!==w);
 const nw=W.arcBuild({id,a:[...w.a],b:[...w.b],f,fix:fix.map(x=>({t:x.t,ch:x.ch}))},w.lv,w.type,keep);C.joints();
 for(const x of fix){const q=G.P(x.t);let best=null,bd=1e9;for(const s of nw){const I=C.infC.get(s.id),d=len(sub(add(I.a,mul(I.u,I.L/2)),q))+Math.abs(I.L-x.ch);if(d<bd){bd=d;best=s}}
  if(best){x.o.wall=best.id;const I=C.infC.get(best.id);x.o.t=I.L/2}}
 return nw}
function toLine(w){const segs=C.waende.arcOf(w);if(!segs.length)return null;const A=segs[0].arc;C.joints();
 const ops=C.M.open.filter(o=>segs.some(s=>s.id===o.wall)).map(o=>{const s=segs.find(x=>x.id===o.wall),I=C.infC.get(s.id);return{o,q:C.pt(I,o.t,0)}});
 const keep={};for(const k of ['ph','ab','var'])if(segs[0][k]!==undefined)keep[k]=segs[0][k];
 if(segs.some(s=>s.id===C.sel))C.sel=null;C.M.walls=C.M.walls.filter(x=>x.bg!==w.bg);
 const nw=Object.assign({id:C.nid('W'),lv:segs[0].lv,a:[...A.a],b:[...A.b],type:segs[0].type},keep);C.M.walls.push(nw);C.joints();
 const u=nrm(sub(A.b,A.a));for(const x of ops.sort((p,q)=>dot(p.q,u)-dot(q.q,u))){x.o.wall=nw.id;x.o.t=dot(sub(x.q,A.a),u);const f=C.fitOpening(nw,x.o.t,x.o.w,x.o);if(f.t!==undefined)x.o.t=f.t}
 return nw}
function bendDone(m){let r=null;
 if(Math.abs(m.f)<.03){if(m.src==='bogen'){r=toLine(m.w);C.commit();if(r)C.select(r.id);C.say('Wand wieder gerade.')}else{C.refresh();C.say('Wand bleibt gerade (Stich unter 3 cm).')}return}
 if(m.src==='gerade'){const nw=toArc(m.w,m.f);C.commit();if(nw&&nw[0])C.select(nw[0].id)}
 else{const nw=C.waende.arcRebuild(m.w,{f:m.f});C.commit();if(nw&&nw[0])C.select(nw[0].id)}
 const G=C.waende.arcGeo({a:m.a,b:m.b,f:m.f});C.say('Bogenwand: Stich '+fm(Math.abs(m.f))+' m, Radius '+fm(G.R)+' m, Bogenlänge '+fm(G.L)+' m. Griff in der Mitte ziehen ändert den Stich, Rechtsklick › «Gerade machen».')}

/* ---------- Fenster/Tür ziehen ---------- */
function startOpenDrag(e,p,o,door,click){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return;C.joints();const I=C.infC.get(w.id);
 if(C.sel!==o.id)C.select(o.id);
 OD={o,S:JSON.parse(JSON.stringify(o)),g:o.t-dot(sub(p,I.a),I.u),x0:e?e.clientX:0,y0:e?e.clientY:0,moved:!!click,door,click};
 if(e)try{C.svg.setPointerCapture(e.pointerId)}catch(_){}}
function openMove(e,p){const o=OD.o;if(!OD.moved&&e&&Math.hypot(e.clientX-OD.x0,e.clientY-OD.y0)<4)return;
 let w=C.M.walls.find(x=>x.id===o.wall);C.joints();let I=C.infC.get(w.id);const rel=sub(p,I.a),pp=Math.abs(cr(I.u,rel));
 // über eine andere Wand fahren: Öffnung wechselt in diese Wand
 if(pp>I.T/2+.35){const h=C.wallAt(p,.25);if(h&&h.w!==w&&h.w.lv===w.lv){const f=C.fitOpening(h.w,h.al,o.w,o);if(!f.err){o.wall=h.w.id;o.t=f.t;OD.g=0;OD.moved=true;C.joints();C.renderPlan();return}}}
 let t=dot(rel,I.u)+OD.g;const D=C.oDist(o),g=C.gs();if(D)t=D.left+Math.round((t-o.w/2-D.left)/g)*g+o.w/2;const f=C.fitOpening(w,t,o.w,o);if(f.t!==undefined&&!f.err)o.t=f.t;OD.moved=true;C.renderPlan()}
function openDone(){const d=OD;OD=null;if(!d)return;const o=d.o;
 if(!d.moved||(Math.abs(o.t-d.S.t)<1e-9&&o.wall===d.S.wall)){if(d.door&&!d.click){const seq=[['l','in'],['r','in'],['r','out'],['l','out']];const i=seq.findIndex(q=>q[0]===o.hinge&&q[1]===o.swing);const nx=seq[(i+1)%4];o.hinge=nx[0];o.swing=nx[1];C.commit();return}C.refresh();return}
 C.commit();const D=C.oDist(o);C.say(C.on(o)+' verschoben'+(D?': links '+fm(D.lo-D.left)+' m, rechts '+fm(D.right-D.hi)+' m bis zum nächsten Bezug.':'.'))}
function openCancel(){if(!OD)return;Object.assign(OD.o,OD.S);OD=null;C.refresh()}

/* ---------- Ziehen ohne eigenes Modul (Sonderbauteil, Achse, Hilfslinie, Text, Gruppen) ---------- */
function gStart(e,p,ids){GD={ids,S:snapOf(ids),p0:p,x0:e.clientX,y0:e.clientY,moved:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}}
function gMove(e,p){if(!GD.moved&&Math.hypot(e.clientX-GD.x0,e.clientY-GD.y0)<4)return;const g=C.gs();let d=sub(p,GD.p0);d=[Math.round(d[0]/g)*g,Math.round(d[1]/g)*g];
 restore(GD.S);const T=movF(d);xform(GD.S,T.fp,T.fv,0,null);GD.moved=len(d)>1e-6;GD.d=d;C.joints();LIVE.p=p;LIVE.txt=GD.moved?'Δx '+fm(d[0])+' · Δy '+fm(d[1]):'';C.renderPlan()}
function gDone(){const d=GD;GD=null;LIVE.txt='';if(d.moved){C.refitRooms=true;C.commit();C.say((d.ids.length>1?d.ids.length+' Elemente':nameOf(d.ids[0]))+' verschoben ('+fm(d.d[0])+' / '+fm(d.d[1])+' m).')}else C.refresh()}

/* ---------- Zeiger ---------- */
H.down.unshift((e,p)=>{
 if(MENU)closeMenu();
 if(e.button===2){RC={x:e.clientX,y:e.clientY,p,id:hitAt(e,p),ed:e.target.closest&&e.target.closest('[data-door]')};if(MODE){modeCancel();RC=null;return true}if(OD&&OD.click){openCancel();RC=null;return true}return false}
 if(e.button!==0)return false;
 if(MODE){if(MODE.k==='bend'&&MODE.drag)return true;modeMove(e,p);modeDone();return true}
 if(OD&&OD.click){openDone();return true}
 if(C.viewMode!=='plan'||C.tool!=='sel')return false;
 const bg=e.target.closest&&e.target.closest('[data-kxbg]');if(bg){const w=C.M.walls.find(x=>x.id===C.sel);if(w&&w.bg){try{C.svg.setPointerCapture(e.pointerId)}catch(_){}bendStart(w,true);return true}}
 const door=e.target.closest&&e.target.closest('[data-door]');if(door&&C.sel&&C.kindOf(C.sel)==='open'){startOpenDrag(e,p,C.findAny(C.sel),true);return true}
 if(e.target.closest&&e.target.closest('[data-grip],[data-ed],[data-sec],[data-zg],[data-bdf]'))return false;
 const id=hitAt(e,p);
 // Shift-Klick und Shift-Rahmen: bei allen Arten gleich (Kern übernimmt Rahmen und Umschalten)
 if(e.shiftKey){try{C.svg.setPointerCapture(e.pointerId)}catch(_){}C.drag={box:1,p0:p,moved:false,tog:id&&(exists(id)||isSperr(id))?id:null,x0:e.clientX,y0:e.clientY};return true}
 if(!id)return false;
 // Mehrfachauswahl gemeinsam ziehen
 if(C.hl.size>1&&C.hl.has(id)){gStart(e,p,[...C.hl]);return true}
 const k=C.kindOf(id);
 if(k==='open'){startOpenDrag(e,p,C.findAny(id),false);return true}
 const x=xk(id);
 if((x&&!OWN.includes(x.pre)&&!FIXED.includes(x.pre))||k==='text'){if(!exists(id))return false;C.select(id);gStart(e,p,[id]);return true}
 return false});
H.move.unshift((e,p)=>{
 if(MODE){modeMove(e,p);return true}
 if(OD){openMove(e,p);return true}
 if(GD){gMove(e,p);return true}
 return false});
H.up.unshift((e,p)=>{
 if(e.button===2&&RC){const r=RC;RC=null;if(Math.hypot(e.clientX-r.x,e.clientY-r.y)<6){C.panSt=null;openMenu(r,e);return false}return false}
 if(MODE&&MODE.k==='bend'&&MODE.drag){modeMove(e,p);modeDone();return true}
 if(OD&&!OD.click){openDone();return true}
 if(GD){gDone();return true}
 return false});
// Rechtsklick in Schnitt/Fassade läuft über denselben Weg (Kern: pointerdown → Haken)

/* ---------- Rahmenauswahl: auch Erweiterungen ---------- */
H.boxIds.push((In,lv,out)=>{for(const x of C.XK){if(FIXED.includes(x.pre))continue;for(const e of (C.M[x.k]||[])){if(e.lv&&e.lv!==lv)continue;if(out.includes(e.id))continue;const ps=ptsOf(e,e.id);if(ps.length&&ps.every(In))out.push(e.id)}}
 for(const z of (C.M.sperr||[])){if(z.lv&&z.lv!==lv)continue;const ps=ptsOf(z,z.id);if(ps.length&&ps.every(In)&&!out.includes(z.id))out.push(z.id)}});

/* ---------- Tasten ---------- */
H.keys.unshift((e,k)=>{
 if(DELBOX){if(k==='escape'){delPick('x');return true}if(k==='enter'){delPick('ab');return true}if(k==='delete'&&e.shiftKey){delPick('weg');return true}if(k==='delete'||k==='backspace')return true}
 if(k==='escape'){if(MENU){closeMenu();return true}if(MODE){modeCancel();return true}if(OD){openCancel();return true}return false}
 if(MENU&&k==='enter')return false;
 if(k==='delete'||k==='backspace'){if(!['plan','schnitt','ansicht','d3'].includes(C.viewMode))return false;if(MODE||OD||GD)return true;
  if(k==='backspace'&&C.tool!=='sel')return false;if(C.drawPts&&C.drawPts.length)return false;if(!C.sel&&!C.hl.size)return false;closeMenu();return delSel(e.shiftKey)}
 return false});
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||e.key.toLowerCase()!=='d')return;if(e.target&&e.target.matches&&e.target.matches('input,select,textarea'))return;
 if(C.viewMode!=='plan'||!selIds().length)return;e.preventDefault();e.stopPropagation();doCopy(C.cursor||center(selIds()))},true);
H.commands.unshift((s,q)=>{if(!MODE&&!(OD&&OD.click))return null;const t=(q||s).trim().replace(/,/g,'.'),N=/^-?\d+(\.\d+)?$/;
 if(MODE&&MODE.k==='rot'&&N.test(t)){rotTo(+t);modeDone();return 'Gedreht um '+fmA(+t)+'.'}
 if(MODE&&MODE.k==='bend'&&N.test(t)){let v=+t;if(Math.abs(v)>=20)v/=100;const sg=Math.sign(MODE.f)||1;MODE.f=sg*Math.abs(v);modeDone();return 'Stich '+fm(Math.abs(v))+' m.'}
 if(MODE&&MODE.k==='mov'){const m=t.match(/^(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/);if(m){const d=[+m[1],+m[2]];MODE.d=d;restore(MODE.S);const T=movF(d);xform(MODE.S,T.fp,T.fv,0,null);modeDone();return 'Verschoben um '+fm(d[0])+' / '+fm(d[1])+' m.'}}
 return null});

/* ---------- Menü ---------- */
const CSS=`#kxDel{position:fixed;z-index:2100;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.2);padding:8px;width:270px;font-size:13px}#kxDel .hd{font-weight:600;margin:0 2px 2px}#kxDel .tx{color:#667;margin:0 2px 6px;font-size:12px}#kxDel button{display:flex;align-items:center;gap:6px;width:100%;text-align:left;border:1px solid transparent;background:none;border-radius:7px;padding:7px 8px;cursor:pointer;font:inherit}#kxDel button:hover,#kxDel button:focus{background:#f1f4f7;outline:none}#kxDel button.ab{border-color:#f2c200;background:#fff8d6}#kxDel kbd{margin-left:auto;font-size:11px;color:#889;font-family:inherit}
#kxMenu{position:fixed;z-index:2000;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.18);padding:5px;min-width:230px;font-size:13px;user-select:none}
#kxMenu .hd{padding:4px 10px 6px;color:#6b7280;font-size:11.5px;border-bottom:1px solid #eef0f3;margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:280px}
#kxMenu .it{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:6px 10px;border-radius:6px;cursor:pointer;white-space:nowrap}
#kxMenu .it:hover,#kxMenu .it.f{background:#eaf2ff}#kxMenu .it.rot{color:#c0392b}#kxMenu .it.dis{color:#aab;pointer-events:none}
#kxMenu kbd{font:11px/1 inherit;color:#8a93a0;background:none;border:0}#kxMenu .sep{height:1px;background:#eef0f3;margin:4px 2px}
#kxMenu .ph{display:flex;gap:4px;padding:4px 8px}#kxMenu .ph button{flex:1;border:1px solid #d5dbe2;background:#fff;border-radius:6px;padding:4px 0;font-size:12px;cursor:pointer}
#kxMenu .ph button.on{background:#0a84ff;color:#fff;border-color:#0a84ff}#kxMenu .ph span{align-self:center;color:#6b7280;font-size:11.5px;width:42px}
.kxflash{outline:2px solid #0a84ff;outline-offset:2px;transition:outline-color .8s}`;
{const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}
function closeMenu(){if(MENU){MENU.remove();MENU=null}}
function phOf(e){return e.ab?'ab':e.ph==='b'?'b':'n'}
function setPhase(ids,v){for(const id of expand(ids)){const e=C.findAny(id);if(!e||typeof e!=='object')continue;e.ph=v==='n'?'n':'b';if(v==='ab')e.ab=true;else delete e.ab}
 if(v==='ab'&&C.M.pv==='neu')C.M.pv='umbau';C.commit();C.say(({b:'Bestand',ab:'Abbruch (gelb)',n:'Neu (rot im Umbau)'})[v]+'.')}
function showProps(){const p=$('#props');if(!p)return;p.scrollIntoView({block:'nearest'});p.classList.add('kxflash');setTimeout(()=>p.classList.remove('kxflash'),900);const i=p.querySelector('input,select');if(i)i.focus()}
function doCopy(p){const ids=selIds();if(!ids.length)return;
 if(ids.length===1&&C.kindOf(ids[0])==='open'){C.CLIP=JSON.parse(JSON.stringify(C.findAny(ids[0])));C.CLIP._k='open';C.paste();return}
 const nids=cloneIds(ids);if(!nids.length){C.say('Das lässt sich nicht kopieren.');return}C.joints();setSel(nids);startMove(nids,p||center(nids),true)}
function doMirror(ids,ax){const c=center(ids);if(!c)return;const S=snapOf(ids),T=mirF(c,ax);xform(S,T.fp,T.fv,0,ax);C.refitRooms=true;C.commit();setSel(expand(ids));C.say('Gespiegelt.')}
function doRot(ids,an){const c=center(ids);if(!c)return;const S=snapOf(ids),T=rotF(c,an);xform(S,T.fp,T.fv,an,null);C.refitRooms=true;C.commit();setSel(expand(ids));C.say('Um '+fmA(an)+' gedreht.')}
const it=(t,f,key,cls)=>({t,f,key,cls});
function itemsFor(r){const id=r.id&&(exists(r.id)||isSperr(r.id))?r.id:null,p=r.p,L=[];
 if(!id){
  if(C.CLIP)L.push(it('Einfügen',()=>C.paste(),'Ctrl+V'));
  if(C.viewMode==='plan')L.push(it('Alles wählen',()=>{C.hl=new Set(C.idsInBox([-1e4,-1e4],[1e4,1e4]));C.sel=null;C.refresh();C.say(C.hl.size+' Elemente im Geschoss gewählt.')},'Ctrl+A'));
  L.push(it('Ganzes Blatt zeigen',()=>{if(C.viewMode==='plan'){C.fitPlan();C.renderPlan()}else if(C.fitElev){C.fitElev();C.renderPlan()}}));
  L.push(it('Rückgängig',()=>C.undo(),'Ctrl+Z'));
  if(C.sel||C.hl.size)L.push(it('Auswahl aufheben',()=>C.select(null),'Esc'));
  {const ex=[];for(const f of (H.ctxLeer||[])){try{const r2=f(p);if(r2&&r2.length)ex.push(...r2)}catch(err){console.warn(err)}}if(ex.length)L.push('-',...ex.map(e=>e.sub?e:it(e.t,e.f,e.key,e.cls)))}/* mod:unterlage2 Untermenü (sub) auch im leeren Plan */// mod:aufr HOOKS.ctxLeer: Einträge im leeren Plan (z.B. «Plan drehen …»)
  return{hd:C.viewMode==='plan'?C.lvOf(C.M.cur).name:'Ansicht',L,id:null}}
 if(!(C.sel===id||C.hl.has(id)))C.select(id);
 const ids=selIds(),multi=ids.length>1,k=C.kindOf(id),el=isSperr(id)?null:C.findAny(id),plan=C.viewMode==='plan';
 const hd=multi?ids.length+' Elemente':nameOf(id);
 if(plan&&!multi&&k==='wall'){const w=el;
  if(w.bg)L.push(it('Gerade machen',()=>{const r2=toLine(w);C.commit();if(r2)C.select(r2.id);C.say('Wand wieder gerade.')}),it('Stich ändern (ziehen)',()=>bendStart(w,false)));
  else L.push(it('Bogen erstellen',()=>bendStart(w,false)));
  const I=C.info(w),s=Math.max(0,Math.min(I.L,dot(sub(p,w.a),I.u)));
  if(!w.bg&&C.fang)L.push(it('Wand teilen (hier)',()=>{const g=C.gs();C.say(C.fang.opTeilen(w,Math.round(s/g)*g))}));
  if(C.fang&&!w.bg)L.push(it('Abbruch (Stück)',()=>{const [lo,hi]=C.fang.segAt(w,s);C.fang.markRange(w,lo,hi)}));
  L.push('-')}
 if(!multi&&k==='open'){const o=el;
  if(o.kind==='tuer'||o.hinge)L.push(it('Aufgehrichtung wechseln',()=>{o.swing=o.swing==='out'?'in':'out';C.commit();C.say(o.swing==='out'?'Öffnet nach aussen.':'Öffnet nach innen.')}),it('Anschlag links/rechts',()=>{o.hinge=o.hinge==='r'?'l':'r';C.commit();C.say('Anschlag '+(o.hinge==='l'?'links':'rechts')+'.')}));
  L.push(it('Vorlage …',null,'›','sub'));L.push('-')}
 const geo=plan&&!(k==='open'&&!multi)&&!(ids.every(i=>C.kindOf(i)==='open'))&&!['roof','pk'].includes(k)&&!(xk(id)&&FIXED.includes(xk(id).pre));
 if(geo){L.push(it('Verschieben',()=>startMove(ids,p,false)),it('Kopieren',()=>doCopy(p),'Ctrl+D'),it('Drehen 90°',()=>doRot(ids,90)),it('Drehen frei …',()=>startRot(ids,p)),it('Spiegeln ↔',()=>doMirror(ids,90)),it('Spiegeln ↕',()=>doMirror(ids,0)))}
 else if(plan&&k==='open'&&!multi)L.push(it('Verschieben',()=>startMove(ids,p,false)),it('Kopieren',()=>doCopy(p),'Ctrl+D'));
 if(el&&typeof el==='object'&&['wall','open','stair','kamin','room'].includes(k)||(el&&xk(id)&&!FIXED.includes(xk(id).pre)))L.push({ph:multi?'':phOf(el)});
 const extra=[];for(const f of H.ctx){try{const r2=f(el,id,p);if(r2&&r2.length)extra.push(...r2)}catch(err){console.warn(err)}}// Doppelte Einträge (z.B. «Drehen 90°» bei Symbolen) nur einmal: der Eintrag des Moduls ersetzt den allgemeinen
 {const ex=[];for(const e of extra){const i=e&&e.t?L.findIndex(q=>q&&q.t===e.t):-1;if(i>=0)L[i]={...L[i],...e};else ex.push(e)}extra.length=0;extra.push(...ex)}
 if(extra.length)L.push('-',...extra);
 if(bestOf(ids).length)L.push('-',it('Eigenschaften',()=>showProps()),it('Abbruch (gelb)',()=>abbrIds(ids),'Entf'),it('Ganz löschen (Fehler/Korrektur)',()=>{delIds(ids);C.say((multi?ids.length+' Elemente':hd)+' ganz gelöscht. Ctrl+Z holt zurück.')},'Shift+Entf','rot'));
 else L.push('-',it('Eigenschaften',()=>showProps()),it('Löschen',()=>{delIds(ids);C.say((multi?ids.length+' Elemente':hd)+' gelöscht. Ctrl+Z holt zurück.')},'Entf','rot'));
 {const fk=(H.ctxKurz||[])[0];if(fk){const n2=fk(L,{id,ids,k});if(n2&&n2!==L){L.length=0;L.push(...n2)}}}// mod:kontext3 kurzes Menü, Rest unter «Mehr …»
 return{hd,L,id,ids}}
function renderMenu(m,x,y,sub,st){const d=MENU||document.createElement('div');d.id='kxMenu';// st: Titel des Untermenüs (mod:fenstermenu)
 const rows=sub?[{hd:1},...sub]:m.L;let h=`<div class="hd">${esc(sub?(st||'Vorlage')+' · '+m.hd:m.hd)}</div>`;
 const acts=[];
 for(const r of rows){if(r.hd){h+=`<div class="it" data-kx="back">‹ Zurück</div><div class="sep"></div>`;continue}
  if(r==='-'){if(!h.endsWith('<div class="sep"></div>')&&!h.endsWith('</div>'+'')||true)h+='<div class="sep"></div>';continue}
  if(r.ph!==undefined){h+=`<div class="ph"><span>Phase</span>${[['b','Bestand'],['ab','Abbruch'],['n','Neu']].map(([v,n])=>`<button data-kxph="${v}" class="${r.ph===v?'on':''}">${n}</button>`).join('')}</div>`;continue}
  acts.push(r);h+=`<div class="it${r.cls?' '+r.cls:''}" data-kx="${acts.length-1}"><span>${esc(r.t)}</span>${r.key?`<kbd>${esc(r.key)}</kbd>`:''}</div>`}
 h=h.replace(/(<div class="sep"><\/div>)+/g,'<div class="sep"></div>').replace(/<div class="sep"><\/div>$/,'').replace(/(<\/div>)<div class="sep"><\/div>(?=<div class="it[^"]*" data-kx="0")/,'$1');
 d.innerHTML=h;if(!MENU){document.body.appendChild(d);MENU=d}
 d.onpointerdown=ev=>ev.stopPropagation();d.oncontextmenu=ev=>ev.preventDefault();
 d.onclick=ev=>{const b=ev.target.closest('[data-kx],[data-kxph]');if(!b)return;ev.stopPropagation();
  if(b.dataset.kxph){closeMenu();setPhase(m.ids||[m.id],b.dataset.kxph);return}
  if(b.dataset.kx==='back'){renderMenu(m,x,y);return}
  const a=acts[+b.dataset.kx];if(!a)return;
  if(a.sub){renderMenu(m,x,y,a.sub(),a.t);return}// mod:fenstermenu – Untermenü aus HOOKS.ctx: {t,sub:()=>[items],key:'›'}
  if(a.cls==='sub'){const o=C.findAny(m.id),list=o.kind==='fenster'?C.FTPL:C.TTPL;renderMenu(m,x,y,list.map(T=>it(T.name+(o.tpl===T.id?' ✓':''),()=>applyTpl(o,T.id))));return}
  closeMenu();if(a.f)a.f()};
 const W=window.innerWidth,Hh=window.innerHeight,r=d.getBoundingClientRect();d.style.left=Math.max(4,Math.min(x,W-r.width-6))+'px';d.style.top=Math.max(4,Math.min(y,Hh-r.height-6))+'px'}
function applyTpl(o,id){if(C.sel!==o.id)C.select(o.id);const s=document.querySelector('#props select[data-k="tpl"]');
 if(s&&[...s.options].some(x=>x.value===id)){s.value=id;s.dispatchEvent(new Event('change',{bubbles:true}))}
 else{const T=(o.kind==='fenster'?C.FTPL:C.TTPL).find(t=>t.id===id);if(!T)return;Object.assign(o,{tpl:id,w:T.w,h:T.h,sill:T.sill||0},T.x||{});C.commit()}
 C.say(C.on(o)+': Vorlage '+((o.kind==='fenster'?C.FTPL:C.TTPL).find(t=>t.id===id)||{name:id}).name+'.')}
function openMenu(r,e){if(!['plan','schnitt','ansicht','sit'].includes(C.viewMode))return;if(C.viewMode==='sit')r={...r,id:null};/* mod:ausrichten Situation: nur Einträge für die Lage (Ausrichten, Projektnorden) */closeMenu();const m=itemsFor(r);if(!m.L.length)return;renderMenu(m,e.clientX+2,e.clientY+2)}
document.addEventListener('pointerdown',e=>{if(MENU&&!MENU.contains(e.target))closeMenu()},true);
window.addEventListener('blur',closeMenu);

/* ---------- Zeichnen: Live-Masse, Vorschau Bogen, Griff, Bogenwand glatt ---------- */
function liveLab(){if(!LIVE.txt||!LIVE.p)return'';const q=C.W2S(LIVE.p),w=LIVE.txt.length*6.8+16;
 return `<g pointer-events="none"><rect x="${q[0]+14}" y="${q[1]+12}" width="${w}" height="20" rx="10" fill="#0a84ff" opacity=".93"/><text x="${q[0]+22}" y="${q[1]+26}" font-size="12" font-weight="600" fill="#fff" font-family="${C.FONT}">${esc(LIVE.txt)}</text></g>`}
function dimLine(a,b,off,lab){const u=nrm(sub(b,a)),n=[-u[1],u[0]],A=add(a,mul(n,off)),B=add(b,mul(n,off)),pa=C.W2S(a),pb=C.W2S(b),p=C.W2S(A),q=C.W2S(B),m=C.W2S(mul(add(A,B),.5)),c='#0a84ff';
 return `<g pointer-events="none"><line x1="${pa[0]}" y1="${pa[1]}" x2="${p[0]}" y2="${p[1]}" stroke="${c}" stroke-width=".8"/><line x1="${pb[0]}" y1="${pb[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${c}" stroke-width=".8"/><line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${c}" stroke-width="1.3"/><circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="${c}"/><circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="${c}"/><text x="${m[0]}" y="${m[1]-5}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${c}" stroke="#fff" stroke-width="3" paint-order="stroke" font-family="${C.FONT}">${lab}</text></g>`}
function odDims(){if(!OD)return'';const D=C.oDist(OD.o);if(!D)return'';const {I}=D,f=I.d[0];let s='';
 if(D.lo-D.left>.004)s+=dimLine(C.pt(I,D.left,f),C.pt(I,D.lo,f),.45,fm(D.lo-D.left));if(D.right-D.hi>.004)s+=dimLine(C.pt(I,D.hi,f),C.pt(I,D.right,f),.45,fm(D.right-D.hi));return s}
function arcPath(G,t0,t1,r){const n=Math.max(2,Math.ceil(Math.abs(t1-t0)/(1.5*DEG)));let s='';for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n,v=nrm(sub(G.P(t),G.Z)),q=C.W2S(add(G.Z,mul(v,r)));s+=(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)}return s}
// Bogenwand 1:100 als ein Stück zeichnen: dieselben Stücke, aber ohne Fugenlinien dazwischen (1:50 zeichnet der Kern schon fugenlos)
function arcSmooth(lv){if(!C.waende||!C.waende.arcBreaks||C.scale<100)return'';let o='';const seen=new Set();C.joints();
 for(const w of C.M.walls){if(w.lv!==lv||!w.bg||seen.has(w.bg)||!w.arc)continue;seen.add(w.bg);let B;try{B=C.waende.arcBreaks({...w.arc})}catch(_){continue}const {G,br,fixed}=B,n=br.length-1;
  const segs=C.M.walls.filter(x=>x.bg===w.bg).map(x=>{const I=C.infC.get(x.id);return I?{x,I,t:G.T(add(I.a,mul(I.u,I.L/2)))}:null});if(segs.some(q=>!q)||segs.length!==n||n<2)continue;
  segs.sort((p,q)=>p.t-q.t);const fx=new Set(fixed);
  // Läufe zwischen Öffnungsstücken; am Anfang/Ende ab Mitte des ersten/letzten Stücks (Anschlüsse bleiben vom Kern)
  const runs=[];let cur=[];segs.forEach((q,k)=>{if(fx.has(k)){if(cur.length)runs.push(cur);cur=[];return}cur.push({...q,k})});if(cur.length)runs.push(cur);
  const isS=segs.some(q=>C.sel===q.x.id||C.hl.has(q.x.id)),pc=C.phCol(w),ab=!!w.ab,lc=ab?'#c9a000':'#111',da=ab?` stroke-dasharray="${C.T(2)} ${C.T(1)}"`:'',nL=segs[0].I.ly.length;
  for(const run of runs){const L=[];for(let i=0;i<nL;i++)L.push({a:[],b:[]});
   run.forEach((q,j)=>{const P=[];C.wallPieces(q.x,(i,p)=>{P[i]=p});if(P.length!==nL)return;const fwd=G.T(q.x.b)>G.T(q.x.a);
    for(let i=0;i<nL;i++){let p=P[i];if(!p)continue;let A=p[0],Bp=p[1],D=p[3],Cp=p[2];if(!fwd){[A,Bp]=[Bp,A];[D,Cp]=[Cp,D]}
     const first=j===0&&q.k===0,last=j===run.length-1&&q.k===n-1;if(first){A=mul(add(A,Bp),.5);D=mul(add(D,Cp),.5)}if(last){Bp=mul(add(A,Bp),.5);Cp=mul(add(D,Cp),.5)}
     L[i].a.push(A,Bp);L[i].b.push(D,Cp)}});
   if(!L[0].a.length)continue;
   for(let i=0;i<nL;i++){const mat=segs[0].I.ly[i][0],fill=isS?'#0a84ff':pc?pc:mat==='daemm'?C.HATCH.daemm.g:C.fillOf(mat);
    o+=`<polygon points="${C.PL(L[i].a.concat(L[i].b.slice().reverse()))}" fill="${fill}" stroke="${fill}" stroke-width="1.2" stroke-linejoin="round" pointer-events="none"/>`}
   const line=(pts,wd,col)=>`<polyline points="${C.PL(pts)}" fill="none" stroke="${col}" stroke-width="${wd}"${da} stroke-linejoin="miter" pointer-events="none"/>`;
   for(let i=1;i<nL;i++)o+=line(L[i].a,.6,isS?'#0a84ff':pc||'#111');// wie Kern 1:100: Schichtfuge in Phasenfarbe
   o+=line(L[0].a,C.lw(.5),lc)+line(L[nL-1].b,C.lw(.5),lc)}}
 return o}
H.planDraw.push(lv=>{let o='';if(C.viewMode==='plan'||C.viewMode==='layout')o+=arcSmooth(lv);if(lv!==C.M.cur||C.viewMode!=='plan')return o;
 // Griff in der Mitte der gewählten Bogenwand
 const w=C.sel&&C.M.walls.find(x=>x.id===C.sel);if(w&&w.bg&&w.arc&&!MODE&&C.tool==='sel'){const G=C.waende.arcGeo(w.arc),q=C.W2S(G.P(G.sw/2));o+=`<g data-kxbg="1" style="cursor:move"><title>Ziehen = Stich ändern</title><circle cx="${q[0]}" cy="${q[1]}" r="8" fill="#fff" stroke="#0a84ff" stroke-width="2.5"/><circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="#0a84ff"/></g>`}
 if(MODE&&MODE.k==='bend'){const m=MODE,T=C.tw({type:m.type}),col='#0a84ff';
  if(Math.abs(m.f)<.03){const a=C.W2S(m.a),b=C.W2S(m.b);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="2" stroke-dasharray="6 4" pointer-events="none"/>`}
  else{const G=C.waende.arcGeo({a:m.a,b:m.b,f:m.f});o+=`<path d="${arcPath(G,0,G.sw,G.R+T/2)}${arcPath(G,0,G.sw,G.R-T/2).replace('M','M')}" fill="none" stroke="${col}" stroke-width="2" pointer-events="none"/><path d="${arcPath(G,0,G.sw,G.R)}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="6 4" pointer-events="none"/>`;
   const mid=mul(add(m.a,m.b),.5),top=G.P(G.sw/2);o+=dimLine(mid,top,0,'')}
  const q=C.W2S(m.f?C.waende.arcGeo({a:m.a,b:m.b,f:m.f}).P(C.waende.arcGeo({a:m.a,b:m.b,f:m.f}).sw/2):mul(add(m.a,m.b),.5));o+=`<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="#0a84ff" stroke="#fff" stroke-width="2" pointer-events="none"/>`}
 o+=odDims()+liveLab();return o});
H.refresh.push(()=>{if(MENU&&!document.body.contains(MENU))MENU=null});

/* ---------- Mehrfachauswahl rechts: alle Arten richtig benennen ---------- */
H.props.unshift((el,id)=>{if(id||C.hl.size<2||C.viewMode==='layout')return;const cnt={};for(const i of C.hl){const x=xk(i),k=C.kindOf(i);const n=x?(XN[x.pre]||x.name):({wall:'Wände',room:'Räume',open:'Öffnungen',stair:'Treppen',dim:'Masse',text:'Texte',kamin:'Kamine',roof:'Dach'})[k]||'Weitere';cnt[n]=(cnt[n]||0)+1}
 return `<p class="ttl">${C.hl.size} Elemente gewählt</p><p class="sub">${Object.entries(cnt).map(([a,b])=>b+' '+esc(a)).join(' · ')}</p>`+C.row('Phase',C.opt('mph','',[['','–'],['n','Neu'],['b','Bestand'],['ab','Abbruch']]))+
  C.row('Verschieben x',`<input id="mdx" type="number" placeholder="cm">`)+C.row('Verschieben y',`<input id="mdy" type="number" placeholder="cm">`)+`<div class="btns"><button class="ib" data-act="mmove">Verschieben</button><button class="ib rot" data-act="mdel">Alle löschen</button><button class="ib" data-act="mclr">Auswahl aufheben</button></div><p class="sub">Shift-Klick fügt hinzu oder entfernt, Shift-Ziehen wählt mit Rahmen, Ctrl+A wählt alles. Ziehen verschiebt alle, Entf löscht, Rechtsklick = Befehle.</p>`});

// für Tests und andere Erweiterungen
// mod:sketch – Rechtsklick im 3D: Element → dieselben Einträge wie im Grundriss, leer → Einträge des 3D (leer=[{t,f,key}])
function menu3(r,x,y,leer){closeMenu();const m=r.id&&(exists(r.id)||isSperr(r.id))?itemsFor(r):{hd:'3D',L:(leer||[]).map(e=>it(e.t,e.f,e.key)),id:null};if(m.L.length)renderMenu(m,x,y)}
C.kontext={menu3,get MENU(){return MENU},get MODE(){return MODE},openAt,hitAt,selIds,delIds,delSel,bestOf,abbrIds,delAsk,delPick,toArc,toLine,bendStart,startMove,startRot,modeDone,modeCancel/* mod:kontext3 */,doRot,doMirror,doCopy,setPhase,itemsFor,snapOf,restore,xform,rotF,expand,center};// mod:treppe3 snapOf…center für Drehen mit Drehpunkt/Bezug/Ziel
