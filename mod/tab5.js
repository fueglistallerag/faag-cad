// mod:tab5 – Tab-Taste wie in Revit (Christian 21.12.2026)
// 1. Wand gewählt, Maus auf der Wand (oder nicht im Plan) + Tab: alle verbundenen Wände (Kette über Enden und T-Stösse)
//    werden gewählt. Nochmals Tab: zurück zur einzelnen Wand.
// 2. Beim Zeichnen bleibt Tab beim Werkzeug (Länge → Winkel usw.). Tab wechselt nicht mehr ins 3D (dafür Taste 3 / Würfel).
// 3. Maus über einer Stelle + Tab (ohne Klick): durch die übereinanderliegenden Bauteile schalten (Wand → Geschossdecke →
//    Raum → …). Das vorgemerkte ist blau gestrichelt, sein Name steht im Schild an der Maus; Klick wählt es, Esc oder
//    Maus wegbewegen beendet. Geht im Grundriss und im Schnitt (Decke, Wand, Bodenplatte).
//    Kandidaten: C.unterMaus(clientX, clientY) → [{id, name, umriss?()}]; jede Erweiterung ergänzt über
//    (C.HOOKS.unterMaus=C.HOOKS.unterMaus||[]).push((liste,{cx,cy,p,vm})=>{…liste ändern…}).
const C=window.CAD,H=C.HOOKS;
H.unterMaus=H.unterMaus||[];
const BLUE='#0a84ff',f1=v=>(+v).toFixed(1),esc=s=>C.esc(String(s??''));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const VIEWS=new Set(['plan','schnitt','ansicht']);
const inView=()=>VIEWS.has(C.viewMode)&&!C.blatt;
const isInput=t=>!!(t&&t.matches&&(t.matches('input,select,textarea')||t.isContentEditable));

/* ---------- Maus ---------- */
const MS={x:-1,y:-1,over:false,down:null};
window.addEventListener('pointermove',e=>{MS.x=e.clientX;MS.y=e.clientY;MS.over=!!(C.svg&&e.target&&C.svg.contains(e.target));
 if(PRE&&Math.hypot(e.clientX-PRE.x,e.clientY-PRE.y)>12)endPre(true);if(PRE)tagPos()},true);
window.addEventListener('pointerdown',e=>{MS.down={x:e.clientX,y:e.clientY}},true);
const overSvg=()=>{if(!C.svg||MS.x<0)return false;const r=C.svg.getBoundingClientRect();return MS.x>=r.left&&MS.x<=r.right&&MS.y>=r.top&&MS.y<=r.bottom};

/* ---------- Namen ---------- */
const KN={wall:'Wand',room:'Raum',stair:'Treppe',kamin:'Kamin',dim:'Masskette',text:'Text',roof:'Dach'};
C.nameVon=id=>nameOf(id);// auch für Meldungen anderer Erweiterungen (mod:blattedit)
function nameOf(id){if(id==='TERR:')return'Terrain';if(/^SDK:/.test(id)){const k=id.slice(4);if(k==='BP')return'Bodenplatte';const lv=C.lvOf(k);return'Geschossdecke über '+(lv?lv.name:k)}
 const k=C.kindOf(id),el=C.findAny(id);
 if(k==='wall')return'Wand '+id+(el&&el.type?' · '+el.type:'');
 if(k==='room')return'Raum '+((el&&el.name)||id);
 if(k==='open')return(el&&el.kind==='tuer'?'Tür ':'Fenster ')+((el&&el.nr)||id);
 if(C.btLabel&&/^(BS|BU|BA)/.test(id)&&el){const t=C.btLabel(el);if(t)return String(t).replace(/<[^>]*>/g,'')}
 const x=(C.XK||[]).find(q=>q.k===k);let n=KN[k]||(x?x.name.replace(/(en|n)$/,''):k);if(x&&x.pre==='ZS')n='Symbol';
 return n+(el&&el.name&&k!=='roof'?' '+el.name:'')+(id!=='DACH'?' '+id:'')}

/* ---------- Kandidaten an einem Bildschirmpunkt ---------- */
const flaeche=id=>{const k=C.kindOf(id);return k==='room'||k==='terrasse'||id==='DACH'||/^(FF|ZE|BA)/.test(id)};
const pip=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]+1e-12)+a[0])c=!c}return c};
function deckeId(){const M=C.M,i=M.levels.findIndex(l=>l.id===M.cur);if(i<0)return null;return i>0?'SDK:'+M.levels[i-1].id:'SDK:BP'}
function unterMaus(cx,cy){const out=[];if(!C.svg||!C.M)return out;const vm=C.viewMode,seen=new Set();
 const r=C.svg.getBoundingClientRect(),p=C.S2W?C.S2W(cx-r.left,cy-r.top):null;
 for(const e of document.elementsFromPoint(cx,cy)){if(!C.svg.contains(e)||e.closest('#t5ov'))continue;const g=e.closest('[data-id]');if(!g)continue;const id=g.dataset.id;
  if(!id||seen.has(id)||id==='PK')continue;if(!(C.findAny(id)||/^(SDK|TERR):/.test(id)||id==='DACH'))continue;seen.add(id);out.push({id,name:nameOf(id)})}
 // Grundriss: die Geschossdecke unter dem Punkt (Boden dieses Geschosses = Decke über dem Geschoss darunter bzw. Bodenplatte)
 if(vm==='plan'&&p){const lv=C.M.cur,inR=C.M.rooms.some(q=>q.lv===lv&&q.poly&&q.poly.length>2&&pip(p,q.poly)),inW=out.some(c=>C.kindOf(c.id)==='wall');
  const did=deckeId();if(did&&(inR||inW)&&!seen.has(did)){seen.add(did);out.push({id:did,name:nameOf(did),umriss:()=>deckeUmriss(lv)})}}
 // Reihenfolge: Bauteile (Wand, Öffnung, Symbol …) → Decke → Flächen (Raum, Terrasse …)
 const rang=c=>/^SDK:/.test(c.id)?1:flaeche(c.id)?2:0;out.sort((a,b)=>rang(a)-rang(b));
 for(const f of H.unterMaus)try{f(out,{cx,cy,p,vm})}catch(err){console.warn(err)}
 return out}
C.unterMaus=unterMaus;

/* ---------- Umriss der Decke im Grundriss ---------- */
const PTS=P=>P.map(q=>C.W2S(q).map(f1).join(',')).join(' ');
function deckeUmriss(lv,stark){let o='';const M=C.M;
 for(const w of M.walls){if(w.lv!==lv)continue;try{C.wallPieces(w,(k,P)=>{if(P&&P.length>2)o+=`<polygon points="${PTS(P)}" fill="${BLUE}" fill-opacity="${stark?.16:.12}" stroke="none"/>`})}catch(_){}}
 for(const r of M.rooms){if(r.lv!==lv||!r.poly||r.poly.length<3)continue;o+=`<polygon points="${PTS(r.poly)}" fill="${BLUE}" fill-opacity="${stark?.1:.07}" stroke="${BLUE}" stroke-width="${stark?2:1.6}"${stark?'':' stroke-dasharray="6 4"'}/>`}
 return o}
// gewählte Decke im Grundriss sichtbar machen
H.planDraw.push(lv=>{const s=C.sel;if(C.viewMode!=='plan'||!s||!/^SDK:/.test(s)||s!==deckeId())return'';return`<g data-t5dk="1" pointer-events="none">${deckeUmriss(lv,true)}</g>`});

/* ---------- Vormerken (Tab über einer Stelle) ---------- */
let PRE=null;
function tag(){let d=document.getElementById('t5tag');if(!d){d=document.createElement('div');d.id='t5tag';
 d.style.cssText='position:fixed;z-index:60;pointer-events:none;background:#fff;border:1px solid '+BLUE+';color:#0b3d75;border-radius:4px;padding:2px 7px;font:12px/1.35 system-ui,sans-serif;box-shadow:0 1px 4px #0003;white-space:nowrap;display:none';document.body.appendChild(d)}return d}
function tagPos(){const d=tag();d.style.left=(MS.x+16)+'px';d.style.top=(MS.y+18)+'px'}
function paint(){if(!C.svg)return;const old=C.svg.querySelector('#t5ov');if(old)old.remove();if(!PRE)return;const c=PRE.L[PRE.i];if(!c)return;
 let o='';if(c.umriss){try{o=c.umriss()||''}catch(e){console.warn(e)}}
 if(!o){const inv=C.svg.getScreenCTM()&&C.svg.getScreenCTM().inverse();let n=0;
  for(const g of C.svg.querySelectorAll(`[data-id="${CSS.escape(c.id)}"]`)){if(g.closest('#t5ov'))continue;
   const shapes=g.matches('polygon,rect,path,circle,ellipse,polyline')?[g]:[...g.querySelectorAll('polygon,rect,path,circle,ellipse')];
   for(const s of shapes){if(n++>400)break;const m=inv&&s.getScreenCTM?inv.multiply(s.getScreenCTM()):null;const k=s.cloneNode(false);
    for(const a of ['data-id','class','style','id','marker-start','marker-end','clip-path','mask'])k.removeAttribute(a);
    k.setAttribute('fill',BLUE);k.setAttribute('fill-opacity','.1');k.setAttribute('stroke',BLUE);k.setAttribute('stroke-width','2');k.setAttribute('stroke-dasharray','6 4');k.setAttribute('vector-effect','non-scaling-stroke');
    if(m)k.setAttribute('transform',`matrix(${[m.a,m.b,m.c,m.d,m.e,m.f].map(v=>+v.toFixed(4)).join(' ')})`);o+=k.outerHTML}}}
 const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id='t5ov';g.setAttribute('pointer-events','none');g.setAttribute('data-t5pre',c.id);g.innerHTML=o;C.svg.appendChild(g)}
let OBS=null;function watch(){if(OBS||!C.svg)return;OBS=new MutationObserver(()=>{if(PRE&&!C.svg.querySelector('#t5ov'))paint()});OBS.observe(C.svg,{childList:true})}
function showPre(){const c=PRE.L[PRE.i],d=tag();d.innerHTML=`<b>${esc(c.name)}</b> <span style="color:#61656e">${PRE.i+1}/${PRE.L.length} · Tab weiter · Klick wählt · Esc</span>`;d.style.display='block';tagPos();watch();paint();
 C.say(`Vorgemerkt ${PRE.i+1}/${PRE.L.length}: ${c.name}. Tab = nächstes (${PRE.L.map(q=>q.name.split(' ·')[0]).join(' → ')}), Klick wählt, Esc beendet.`)}
function endPre(quiet){if(!PRE)return;PRE=null;const d=document.getElementById('t5tag');if(d)d.style.display='none';paint();if(!quiet)C.say('Durchschalten beendet.')}
function startPre(back){const L=unterMaus(MS.x,MS.y);if(!L.length)return false;PRE={x:MS.x,y:MS.y,L,i:back?L.length-1:0};showPre();return true}
function stepPre(back){PRE.i=(PRE.i+(back?PRE.L.length-1:1))%PRE.L.length;showPre()}
// Klick wählt das vorgemerkte
H.down.unshift(e=>{if(!PRE||e.button!==0)return false;const c=PRE.L[PRE.i];endPre(true);e.preventDefault();e.stopPropagation();if('teil' in c)C.selTeil=c.teil;/* Brüstung für sich */
 C.select(c.id);if(C.renderPlan)C.renderPlan();C.say(c.name+' gewählt.');return true});

/* ---------- Kette verbundener Wände ---------- */
let CH=null;
function segDist(p,a,b){const d=sub(b,a),L2=dot(d,d)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,a),d)/L2));return len(sub(p,[a[0]+d[0]*t,a[1]+d[1]*t]))}
function dick(w){const I=C.infC&&C.infC.get(w.id);return I&&I.d?Math.abs(I.d[I.d.length-1]-I.d[0]):.2}
function verbunden(a,b){const ta=dick(a)/2+.03,tb=dick(b)/2+.03;
 for(const k of ['a','b']){if(!b.arc&&segDist(a[k],b.a,b.b)<=tb)return true;if(!a.arc&&segDist(b[k],a.a,a.b)<=ta)return true;
  for(const q of ['a','b'])if(len(sub(a[k],b[q]))<=Math.max(ta,tb))return true}
 return false}
function kette(id){const M=C.M,w0=M.walls.find(w=>w.id===id);if(!w0)return[id];const L=M.walls.filter(w=>w.lv===w0.lv&&!w.ab),set=new Set([w0.id]),q=[w0];
 while(q.length){const w=q.shift();for(const x of L)if(!set.has(x.id)&&verbunden(w,x)){set.add(x.id);q.push(x)}}return[...set]}
C.wandKette=kette;
const chainOn=()=>CH&&!C.sel&&C.hl.size===CH.ids.length&&CH.ids.every(i=>C.hl.has(i));
function chainToggle(){if(chainOn()){const b=CH.base;CH=null;C.select(b);C.say('Wieder die einzelne Wand '+b+'. Tab = Kette.');return}
 const id=C.sel,ids=kette(id);if(ids.length<2){C.say('Wand '+id+' hat keine verbundenen Wände.');CH=null;return}
 CH={base:id,ids};C.sel=null;C.hl=new Set(ids);C.refresh(false);C.say(`Kette: ${ids.length} verbundene Wände gewählt. Nochmals Tab = nur Wand ${id}.`)}

/* ---------- Tasten ---------- */
H.keys.unshift((e,k)=>{if(!inView())return false;
 if(PRE&&k==='escape'){endPre();return true}
 if(e.key!=='Tab'||isInput(document.activeElement))return false;
 if(C.tool!=='sel'||(C.drawPts&&C.drawPts.length))return false;// Zeichnen: Tab gehört dem Werkzeug
 e.preventDefault();
 if(PRE){stepPre(e.shiftKey);return true}
 if(C.viewMode==='plan'&&chainOn()){chainToggle();return true}
 const ov=overSvg(),L=ov?unterMaus(MS.x,MS.y):[],onSel=!!C.sel&&L.some(c=>c.id===C.sel),onTop=!!C.sel&&L.length>0&&L[0].id===C.sel;
 if(C.viewMode==='plan'&&!e.shiftKey&&C.sel&&C.hl.size<=1&&C.kindOf(C.sel)==='wall'&&(onSel||!ov)){chainToggle();return true}
 const amKlick=MS.down&&Math.hypot(MS.x-MS.down.x,MS.y-MS.down.y)<6;
 if((onTop||onSel&&amKlick)&&!/^SDK:/.test(C.sel))return false;// gewähltes Element zuoberst unter der Maus: Hilfsmasse/Durchklicken der anderen Erweiterungen
 return startPre(e.shiftKey)||!C.sel});
// keiner hat Tab gebraucht: vormerken an der Maus, sonst nichts (kein Fokussprung, kein 3D)
H.keys.push((e,k)=>{if(e.key!=='Tab'||isInput(document.activeElement))return false;if(C.viewMode==='d3'){e.preventDefault();return true}if(!inView())return false;e.preventDefault();
 if(C.tool==='sel'&&!(C.drawPts&&C.drawPts.length)&&overSvg())startPre(e.shiftKey);return true});
// Decke (automatisch) nicht löschen
H.keys.unshift((e,k)=>{if((k==='delete'||k==='backspace')&&C.sel&&/^SDK:/.test(C.sel)&&!isInput(document.activeElement)){C.say('Die Geschossdecke entsteht automatisch aus dem Geschoss – Stärke und Aufbau rechts ändern, nicht löschen.');return true}return false});
C.tab5={unterMaus,kette,get PRE(){return PRE},endPre,get CH(){return CH}};
