// mod:planblatt – Planblatt (Christian 17.12.2026), baut auf mod/plankopf.js, mod/plankopf2.js und mod/plankopf3.js auf:
// 1. Ein Knopf «Planblatt» statt «Blatt» und «Neues Planblatt»: legt die aktuelle Ansicht (Grundriss, Schnitt, Fassade)
//    auf ein Planblatt mit dem FAAG-Büroplankopf (Format A3–A0 automatisch, Liste links unter «Pläne»); liegt die Ansicht
//    im selben Massstab schon auf einem Blatt, wird dieses geöffnet. Im Planblatt selbst: neues leeres Blatt.
//    Die Blattansicht des Kerns (PDF/Drucken der aktuellen Ansicht, sheetSvg) zeigt ebenfalls den FAAG-Plankopf
//    (Haken HOOKS.blattKopf); der alte generische Plankopf ist weg.
// 2. Faltmarken: 5 mm lange, dünne Striche am Blattrand. Senkrechte Marken oben und unten alle 210 mm ab dem rechten Rand,
//    waagrechte links und rechts alle 297 mm ab dem unteren Rand – gefaltet auf A4 bleibt der Plankopf (unten rechts)
//    vorne (Faltung nach SN EN ISO 5457 / Büropraxis, Ablage in der Planmappe ohne Heftrand). A4 ohne Marken.
//    Auf dem Bildschirm, im PDF, im Druck und im SVG.
// 3. Ansichten auf dem Blatt ziehen: Fanglinien zu den anderen Ansichten des Blatts – gleiche Modellkoordinate
//    (Grundrisse gleichen Massstabs: gleiche Achse/Wandkante in x und y; Schnitte/Fassaden gleichen Massstabs: gleiche Höhe
//    ±0.00) sowie linke/rechte Kante, Mitte, Ober-/Unterkante der Rahmen. Einrasten bei ±2 mm (am Bildschirm mind. 8 px),
//    sichtbar als dünne Linie. Alt oder Shift beim Ziehen = frei. Ohne Fang auf 1 mm, kein starres Raster.
const C=window.CAD,H=C.HOOKS,VX=C.VX;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??''));
const setView=v=>(C.setView||window.__cad.setView)(v);
const n2=v=>(+v).toFixed(2);

/* ================= 2. Faltmarken ================= */
const FALZ={w:210,h:297,len:5,sw:.13,rand:10};
function falzPos(W,Hh,fmt){if(fmt==='A4'||Math.max(W,Hh)<=297.5)return{xs:[],ys:[]};
 const xs=[],ys=[];for(let k=1;W-k*FALZ.w>FALZ.rand;k++)xs.push(W-k*FALZ.w);for(let k=1;Hh-k*FALZ.h>FALZ.rand;k++)ys.push(Hh-k*FALZ.h);return{xs,ys}}
function falzSvg(W,Hh,fmt){const {xs,ys}=falzPos(W,Hh,fmt);if(!xs.length&&!ys.length)return'';const l=FALZ.len,st=`stroke="#111" stroke-width="${FALZ.sw}"`;
 let o=`<g data-falzmarken="1" pointer-events="none">`;
 for(const x of xs)o+=`<line data-falz="v" x1="${n2(x)}" y1="0" x2="${n2(x)}" y2="${l}" ${st}/><line data-falz="v" x1="${n2(x)}" y1="${n2(Hh-l)}" x2="${n2(x)}" y2="${n2(Hh)}" ${st}/>`;
 for(const y of ys)o+=`<line data-falz="h" x1="0" y1="${n2(y)}" x2="${l}" y2="${n2(y)}" ${st}/><line data-falz="h" x1="${n2(W-l)}" y1="${n2(y)}" x2="${n2(W)}" y2="${n2(y)}" ${st}/>`;
 return o+'</g>'}
H.paper.push((S,exp,W,Hh)=>falzSvg(W,Hh,S.fmt));

/* ================= 1. FAAG-Plankopf auch in der Blattansicht ================= */
const viewKey=()=>{const vm=C.viewMode,M=C.M;return vm==='plan'?'l:'+M.cur:vm==='schnitt'?'s:'+M.secA:vm==='ansicht'?'a:'+M.ans:vm==='sit'?'sit:A'/* Situation gibt auch ein Blatt (Plankontrolle 911, 24.12.2026) */:null};
H.blattKopf.push(c=>{const P=C.pkGet(),key=c.vm==='plan'?'l:'+C.M.cur:null;let tpl=null;try{tpl=C.pkTpl&&C.pkTpl()}catch(e){}
 const pk=Object.assign(Object.fromEntries(C.PKEL.map(([k])=>[k,true])),tpl&&tpl.pk||{},{legende:false,aend:true,unterschr:c.scale>=100});if(!c.nord)pk.nord=false;
 const S={id:'_blatt',nr:String(P.plannr||'').trim()||'–',name:c.title||'',fmt:c.fmt,hoch:false,vorl:'faag',pk,pk3i:1,
  planart:c.scale>=100?'Baueingabe':'Werkplan',vps:[{v:key||'_:'+c.vm,sc:c.scale}]};
 if(!key)S.inhalt=String(c.title||'');
 const X0=c.W-10-180,Y0=c.H-10-60,PX=Object.assign({},...H.pkVals.map(f=>f(S,{W:c.W,H:c.H,X0,Y0})||{}));
 if(!PX.kopf)return null;
 // Klickfläche (Plankopf anklicken = Projektdaten), Felder wie «pk::» (projektweit, nicht je Blatt)
 const hit=`<rect data-pbhit="1" x="${n2(c.W-206)}" y="${n2(c.H-78)}" width="206" height="78" fill="transparent" stroke="none"/>`;
 return{rahmen:PX.rahmen||'',kopf:hit+PX.kopf.replace(/data-tx="pk:S:/g,'data-tx="pk::'),svg:falzSvg(c.W,c.H,c.fmt)}});

/* ================= 1. Ein Knopf «Planblatt» ================= */
const FM=[['A3',420,297],['A2',594,420],['A1',841,594],['A0',1189,841]];
// Platz über dem Plankopf (ganze Breite) oder links davon (ganze Höhe); Titel unter der Ansicht 10 mm
function fmtFuer(w,h,werk){for(const [f,W,Hh] of FM){if(!werk/* mod:legende Spalte über dem Plankopf bleibt frei */&&w+40<=W&&h+30<=Hh-90)return{f,W,H:Hh,lage:'oben'};if(w+40<=W-210&&h+30<=Hh-12)return{f,W,H:Hh,lage:'links'}}const [f,W,Hh]=FM[3];return{f,W,H:Hh,lage:werk?'links':'oben'}}
function pbNeu(){const h=$('#pbtree')&&$('#pbtree').onclick;const el=document.createElement('li');el.dataset.pb='p+:';if(h)h({target:el})}
function planblatt(){if(C.blatt&&C.setBlatt)C.setBlatt(false);
 const v=viewKey();if(!v){pbNeu();return'neu'}if(v==='l:~DA'&&C.dachaufsicht){C.dachaufsicht.blatt();return'neu'}
 const sc=v.startsWith('sit:')?500:C.scale,M=C.M,alt=C.sheets().find(S=>S.vps.some(q=>q.v===v&&+q.sc===+sc));
 if(alt){M.curSheet=alt.id;C.LPV.fit=false;C.LSEL=null;setView('layout');C.renderProps();C.pbUI();
  C.say(C.vpTitle({v})+' 1:'+sc+' liegt schon auf Plan '+alt.nr+' – geöffnet. Ein weiteres leeres Blatt: hier nochmals «Planblatt».');return'offen'}
 neuBlatt(v,sc);C.LPV.fit=false;C.LSEL=null;setView('layout');C.renderProps();C.pbUI();const S=C.shCur();
 C.say('Plan '+S.nr+' «'+S.name+'» '+S.fmt+' mit FAAG-Plankopf. Weitere Ansichten aus der Liste links aufs Blatt ziehen – sie rasten an dieser ein (Alt = frei).');return'neu'}
function neuBlatt(v,sc){const M=C.M,s0=C.scale,r=C.renderVP({id:'_pbneu',v,sc}),F=fmtFuer(r.w,r.h,sc<=50&&/^[lsa]:/.test(v));
 const S=C.newSheet(F.f);S.fmt=F.f;S.hoch=false;S.name=C.vpTitle({v});if(sc>=100)S.planart='Baueingabe';M.curSheet=S.id;
 const at=F.lage==='oben'?[Math.max(20+r.w/2,(20+F.W-10)/2),Math.max(12+r.h/2,(10+F.H-90-10)/2)]:[Math.max(20+r.w/2,(20+F.W-215)/2),Math.max(12+r.h/2,(10+F.H-22)/2)];
 C.scale=sc;C.vpAdd(v,at);C.scale=s0;return S}
C.planblatt=planblatt;
// Drucken, PDF, SVG, PNG einer offenen Ansicht: immer ihr eigenes Planblatt, mit Plannummer und freiem Plankopf (Christian
// 25.12.2026: Fassade lief in den Plankopf, Plannummer «–»). Fehlt es, wird es angelegt; Ansicht und Auswahl bleiben offen.
C.direktBlatt=sc=>{const v=viewKey();if(!v)return null;
 if(v==='l:~DA'){const D=C.detailplan,q=D&&D.EX.a&&D.EX.a.L()[0];if(!q)return null;const cs=C.M.curSheet,R=D.blattFuer(...q);if(cs)C.M.curSheet=cs;if(R.neu){C.commit();C.pbUI()}return R.S}
 sc=sc||(v.startsWith('sit:')?500:C.scale);
 const da=C.sheets().find(S=>S.vps.length===1&&S.vps[0].v===v&&+S.vps[0].sc===+sc);if(da)return da;
 const cs=C.M.curSheet,S=neuBlatt(v,sc);if(cs)C.M.curSheet=cs;C.LSEL=null;C.pbUI();C.say('Plan '+S.nr+' «'+S.name+'» '+S.fmt+' angelegt (links unter «Pläne»).');return S};
/* Plannummern: doppelte melden */
const dopp=()=>{const G=new Map();for(const S of C.sheets()){const n=String(S.nr||'').trim();if(n)(G.get(n)||G.set(n,[]).get(n)).push(S)}return[...G].filter(([,L])=>L.length>1)};
H.checks.push(()=>dopp().map(([n,L])=>['w',`Plan-Nr. ${n} ist ${L.length}-mal vergeben: ${L.map(S=>S.name).join(', ')}`,null]));
H.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Neu nummerieren'))C.hgFix.push([/^Plan-Nr\. .* vergeben: /,'Neu nummerieren',()=>{const T=[];for(const [,L] of dopp())for(const S of L.slice(1)){const a=S.nr;S.nr='';S.nr=C.nrFrei(+a||101);T.push(S.name+' → '+S.nr)}if(!T.length)return null;C.pbUI();return'Neue Plannummern: '+T.join(', ')+'.'}])});
{const st=document.createElement('style');st.textContent='@media(max-width:1250px){header #blatt,header #exp{padding-left:4px;padding-right:4px}}';document.head.appendChild(st)}// längerer Name, schmale Fenster
{const b=$('#blatt');if(b){b.onclick=()=>planblatt();b.textContent='Planblatt';b.title='Planblatt: aktuelle Ansicht auf ein Blatt mit FAAG-Plankopf (im Planblatt: neues leeres Blatt)'}}
H.commands.push(s=>{if(/^(plan)?blatt$/.test(s)){const r=planblatt();return r==='offen'?'Planblatt geöffnet.':'Planblatt angelegt.'}});

/* ================= 3. Fangen beim Ziehen von Ansichten ================= */
// Ansicht → Modell: beim Rendern (renderVP) den Ansichtsmittelpunkt merken (pv am Ende von VX.vpOut)
const VPV=new Map();let CURVP=null;
{const i0=VX.vpIn,o0=VX.vpOut;VX.vpIn=vp=>{CURVP=vp;if(i0)i0(vp)};VX.vpOut=()=>{if(CURVP&&CURVP.id)VPV.set(CURVP.id,{cx:C.pv.cx,cy:C.pv.cy,vm:C.viewMode,v:CURVP.v});CURVP=null;if(o0)o0()}}
function info(vp){const r=C.renderVP(vp);let m=VPV.get(vp.id);if(!m||m.v!==vp.v){const k=vp.v.split(':');if(k[0]==='l'){const e=C.extents(k[1])||[0,0,10,8];m={cx:(e[0]+e[2])/2,cy:(e[1]+e[3])/2,vm:'plan',v:vp.v}}else m=null}
 const k=1000/vp.sc,fam=/^l:/.test(vp.v)?'plan':/^[sa]:/.test(vp.v)?'elev':null;
 // Modellursprung auf dem Blatt (mm) bei Lage vp.x/vp.y: X0 = ox − cx·k, Y0 = oy + cy·k
 return{r,k,fam,m,dx:r.x0+r.w/2,dy:r.y0+r.h/2,ext:fam==='plan'?C.extents(vp.v.slice(2)):null}}
let GD=null;// Fanglinien während des Ziehens
function snap(A,x,y,frei){const S=C.shCur();GD=null;if(!S||frei)return[Math.round(x*2)/2,Math.round(y*2)/2];
 const a=info(A),tol=Math.max(2,8/(C.LPV.s||1));let bx=null,by=null;
 const rect=(vp,i)=>[vp.x-i.r.w/2,vp.y-i.r.h/2,vp.x+i.r.w/2,vp.y+i.r.h/2];
 // gleiche Modellkoordinate geht vor Rahmen/Mitte: sonst liegen die Wände der Geschosse 1–2 mm daneben
 const tryX=(d,g,pri)=>{if(Math.abs(d)<=tol&&(!bx||pri>bx.pri||pri===bx.pri&&Math.abs(d)<Math.abs(bx.d)-1e-6))bx={d,g,pri}};
 const tryY=(d,g,pri)=>{if(Math.abs(d)<=tol&&(!by||pri>by.pri||pri===by.pri&&Math.abs(d)<Math.abs(by.d)-1e-6))by={d,g,pri}};
 for(const B of S.vps){if(B===A)continue;const b=info(B),rb=rect(B,b);
  // Rahmen: linke Kante, Mitte, rechte Kante / Oberkante, Mitte, Unterkante
  const ax=[x-a.r.w/2,x,x+a.r.w/2],bxs=[rb[0],B.x,rb[2]],ay=[y-a.r.h/2,y,y+a.r.h/2],bys=[rb[1],B.y,rb[3]];
  for(const p of ax)for(const q of bxs)tryX(q-p,{t:'x',at:q,B,mod:false},0);
  for(const p of ay)for(const q of bys)tryY(q-p,{t:'y',at:q,B,mod:false},0);
  // gleiche Modellkoordinate (gleicher Massstab, gleiche Art)
  if(a.fam&&a.fam===b.fam&&+A.sc===+B.sc&&a.m&&b.m){
   const X0b=B.x-b.dx-b.m.cx*b.k,Y0b=B.y-b.dy+b.m.cy*b.k;
   if(a.fam==='plan'){const tx=X0b+a.dx+a.m.cx*a.k;const e=b.ext||[0,0,0,0];tryX(tx-x,{t:'x',at:X0b+e[0]*b.k,B,mod:true},1)}
   const ty=Y0b+a.dy-a.m.cy*a.k;const e=b.ext;tryY(ty-y,{t:'y',at:a.fam==='plan'&&e?Y0b-e[3]*b.k:Y0b,B,mod:true},1)}}
 const nx=bx?x+bx.d:Math.round(x),ny=by?y+by.d:Math.round(y);
 if(bx||by){GD=[];const ra=[nx-a.r.w/2,ny-a.r.h/2,nx+a.r.w/2,ny+a.r.h/2];
  if(bx){const rb=rect(bx.g.B,info(bx.g.B));GD.push({t:'x',at:bx.g.at,a:Math.min(ra[1],rb[1])-6,b:Math.max(ra[3],rb[3])+6,mod:bx.g.mod})}
  if(by){const rb=rect(by.g.B,info(by.g.B));GD.push({t:'y',at:by.g.at,a:Math.min(ra[0],rb[0])-6,b:Math.max(ra[2],rb[2])+6,mod:by.g.mod})}}
 return[nx,ny]}
// vor dem Kern (document, Capture): Ziehen einer Ansicht selbst übernehmen
document.addEventListener('pointermove',e=>{if(C.viewMode!=='layout')return;const LD=C.LD;if(!LD||!LD.vp)return;
 e.stopPropagation();const p=C.lmm(e),q=snap(LD.vp,LD.x0+p[0]-LD.p0[0],LD.y0+p[1]-LD.p0[1],e.altKey||e.shiftKey);
 LD.vp.x=q[0];LD.vp.y=q[1];LD.moved=true;C.renderPlan()},true);
document.addEventListener('pointerup',()=>{if(GD){GD=null;if(C.viewMode==='layout')setTimeout(()=>C.renderPlan(),0)}},true);
// Ansicht aus der Liste aufs Blatt fallen lassen: ebenfalls einrasten (Alt/Shift = frei)
document.addEventListener('drop',e=>{if(C.viewMode!=='layout')return;const S0=C.shCur(),n0=S0?S0.vps.length:0,frei=e.altKey||e.shiftKey;
 setTimeout(()=>{const S=C.shCur();if(!S||S!==S0&&S0||S.vps.length!==n0+1||frei)return;const vp=S.vps[S.vps.length-1],q=snap(vp,vp.x,vp.y,false);GD=null;
  if(q[0]!==vp.x||q[1]!==vp.y){vp.x=q[0];vp.y=q[1];C.commit()}},0)},true);
H.paper.push((S,exp)=>{if(exp||!GD||!C.LD||!C.LD.vp)return'';const sw=n2(1.2/(C.LPV.s||1));
 return`<g data-fangl="1" pointer-events="none">`+GD.map(g=>g.t==='x'?`<line data-fang="${g.mod?'modell':'rahmen'}" x1="${n2(g.at)}" y1="${n2(g.a)}" x2="${n2(g.at)}" y2="${n2(g.b)}" stroke="#e0218a" stroke-width="${sw}"${g.mod?'':` stroke-dasharray="${n2(4/(C.LPV.s||1))} ${n2(3/(C.LPV.s||1))}"`}/>`:
  `<line data-fang="${g.mod?'modell':'rahmen'}" x1="${n2(g.a)}" y1="${n2(g.at)}" x2="${n2(g.b)}" y2="${n2(g.at)}" stroke="#e0218a" stroke-width="${sw}"${g.mod?'':` stroke-dasharray="${n2(4/(C.LPV.s||1))} ${n2(3/(C.LPV.s||1))}"`}/>`).join('')+'</g>'});
C.planblattFang={snap,info,falzPos,get GD(){return GD}};
