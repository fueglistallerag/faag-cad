// Bauteile: Decke/Bodenplatte (Typ je Geschoss, Aussparungen), Stütze, Unterzug, Sturz,
// Öffnungen (Durchbruch, Nische, Schiebetür, Öffnungsart Fenster, Storenkasten) und Dachfenster als Bauteil.
const C=window.CAD;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const DB0=.28,FA=()=>C.FA,DK=lv=>(lv&&+lv.db)||DB0,UKD=lv=>lv.z+lv.h-FA()-DK(lv),bpOf=()=>({d:(C.M.bp&&+C.M.bp.d)||.25,xps:C.M.bp&&C.M.bp.xps!=null?+C.M.bp.xps:.12});
const cmv=x=>Math.round(x*100);

/* ---------- Bauteilarten ---------- */
C.KINDS.push('stuetzen','unterzuege','aussp');
C.XK.push({k:'stuetzen',pre:'BS',name:'Stützen'},{k:'unterzuege',pre:'BU',name:'Unterzüge'},{k:'aussp',pre:'BA',name:'Aussparungen'});
C.HATCH.stahl={g:'#111',m:'voll'};C.MATNAME.stahl='Stahl';C.COL3.stahl=0x555a60;
// mod:einbau Holz geschnitten (Stütze): Kreuz braun
C.HATCH.holzst={g:'#f6ead2',m:'kreuz',w:45,a:2.4,s:'#8a5a2b',st:.15};C.MATNAME.holzst='Holz';C.COL3.holzst=0xd9b98a;
const stM=m=>m==='holz'?'holzst':m==='stahl'?'stahl':'beton';
const isMine=id=>!!id&&/^B[SUA]\d+$/.test(id);
const lvIdx=id=>C.M.levels.findIndex(l=>l.id===id);

// Vorlagen für Öffnungen (x = zusätzliche Eigenschaften beim Setzen)
C.TTPL.push(
 {id:'DB90',name:'Durchbruch 90/210',w:.9,h:2.1,x:{art:'durchbruch'}},
 {id:'DBW100',name:'Wanddurchbruch 100/60 (Brüstung 100)',w:1,h:.6,x:{art:'durchbruch',sill:1}},
 {id:'NI60',name:'Nische 60/80, Tiefe 10',w:.6,h:.8,x:{art:'nische',sill:1,tief:.1,seite:'i'}},
 {id:'NI30',name:'Nische Dusche 30/30, Tiefe 10',w:.3,h:.3,x:{art:'nische',sill:1.17,tief:.1,seite:'i'}},// mod:nische
 {id:'SW90',name:'Schiebetür 90/210 in der Wand',w:.9,h:2.1,x:{art:'schiebe',lauf:'wand'}},
 {id:'SV90',name:'Schiebetür 90/210 vor der Wand',w:.9,h:2.1,x:{art:'schiebe',lauf:'vor'}});
C.FTPL.push(
 {id:'F120R',name:'Fenster 120/140 mit Raffstorenkasten',w:1.2,h:1.4,sill:.9,x:{sk:'raff',skh:.25}},
 {id:'FF120',name:'Festverglasung 120/140',w:1.2,h:1.4,sill:.9,x:{oa:'fest'}},
 {id:'FK80',name:'Kippfenster 80/60',w:.8,h:.6,sill:1.5,x:{oa:'k'}});

C.HOOKS.start.push(()=>{const M=C.M;if(!M.store)return;for(const k of ['stuetzen','unterzuege','aussp']){if(!M.store[k])M.store[k]=[];if(!M[k])M[k]=M.store[k]}});

/* ---------- Geometrie ---------- */
function colPoly(s){if(s.form==='rund'){const r=s.b/2,P=[];for(let i=0;i<20;i++){const a=i/20*2*Math.PI;P.push([s.p[0]+r*Math.cos(a),s.p[1]+r*Math.sin(a)])}return P}
 const a=(+s.rot||0)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),hb=s.b/2,ht=(s.t||s.b)/2;return[[-hb,-ht],[hb,-ht],[hb,ht],[-hb,ht]].map(q=>[s.p[0]+q[0]*c-q[1]*sn,s.p[1]+q[0]*sn+q[1]*c])}
function uzPoly(u){const d=nrm(sub(u.b,u.a)),n=[-d[1],d[0]],h=u.bw/2;return[add(u.a,mul(n,h)),add(u.b,mul(n,h)),add(u.b,mul(n,-h)),add(u.a,mul(n,-h))]}
const bbox=P=>{const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
const rect=(a,b)=>[[Math.min(a[0],b[0]),Math.min(a[1],b[1])],[Math.max(a[0],b[0]),Math.min(a[1],b[1])],[Math.max(a[0],b[0]),Math.max(a[1],b[1])],[Math.min(a[0],b[0]),Math.max(a[1],b[1])]];
const list=k=>C.M[k]||[];

// Aussparungen schneiden die Decke über ihrem Geschoss (Kern: Treppenlöcher funktionieren gleich)
C.HOOKS.holes.push(id=>list('aussp').filter(a=>a.lv===id).map(a=>bbox(a.poly)));

/* ---------- Werkzeug ---------- */
let bm='stuetze',pts=[],cur=null,drag=null,dfSel=-1;
C.TOOLS.push(['bauteil','Bauteil','B','<rect x="9" y="3" width="6" height="18"/><path d="M3 5h18M3 19h18" opacity=".6"/>']);C.toolsUI();
const MODES=[['stuetze','Stütze eckig','Klick setzt die Stütze (Mitte), dann Grösse eintippen (25×25). Material rechts.'],['stuetze_r','Stütze rund','Klick setzt die runde Stütze, dann Ø eintippen (Ø 30). Material rechts.'],/* mod:einbau */['unterzug','Unterzug','Anfang und Ende anklicken. Liegt unter der Decke, im Grundriss gestrichelt.'],['aussp','Aussparung','Zwei Ecken anklicken: Loch in der Decke über diesem Geschoss (Schacht). Treppenlöcher entstehen von selbst.'],['dachfenster','Dachfenster','Im obersten Geschoss auf die Dachfläche klicken.']];
C.HOOKS.toolOpt.push(t=>{if(t!=='bauteil')return'';return '<h4>Bauteil</h4>'+MODES.map(m=>`<button class="tpl ${m[0]===bm?'on':''}" data-bm="${m[0]}">${m[1]}<small>${m[2]}</small></button>`).join('')+'<p class="sub">Decke und Bodenplatte: nichts wählen, rechts den Deckentyp einstellen. Die Decke endet aussen am Mauerwerk, die Dämmung läuft durch.</p>'});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bm]');if(!b)return;bm=b.dataset.bm;pts=[];C.toolOpt();C.renderPlan()});
const snapP=p=>{try{return C.snapPoint(p,{faces:true}).p}catch(_){return p}};

function placeDF(p){const RG=C.roofGeo(),top=C.M.levels[C.M.levels.length-1];
 if(!RG||RG.typ!=='sattel'){C.say('Dachfenster gehen nur im Satteldach.');return}
 if(C.M.cur!==top.id&&C.M.cur!=='~DA'){C.say('Dachfenster im obersten Geschoss ('+top.name+') auf die Dachfläche setzen.');return}
 const s=RG.X?p[0]:p[1],c=RG.X?p[1]:p[0],side=c<RG.cm?-1:1,ce=side<0?RG.ce0:RG.ce1;
 const R=C.M.roof;R.df=R.df||[];R.df.push({side,s:Math.max(.05,Math.min(.95,(s-RG.s0)/(RG.s1-RG.s0))),c:Math.max(.15,Math.min(.9,(c-RG.cm)/(ce-RG.cm))),w:.78,h:1.18,oa:'ks'});
 dfSel=R.df.length-1;C.commitSel('DACH');C.say('Dachfenster 78/118 gesetzt. Grösse und Lage rechts beim Dach.')}

C.HOOKS.down.push((e,p)=>{
 if(C.viewMode!=='plan'||e.button!==0)return false;
 if(C.tool==='bauteil'){const M=C.M,sp=snapP(p);if(M.cur==='~DA'&&bm!=='dachfenster'){C.say('In der Dachaufsicht geht «Dachfenster». Stützen, Unterzüge und Aussparungen zeichnest du im Geschoss darunter.');return true}// mod:dachaufsicht
  if(bm==='stuetze'||bm==='stuetze_r'){const s=bm==='stuetze_r'?{id:C.nid('BS'),lv:M.cur,p:sp,form:'rund',b:.3,rot:0,mat:C.stMat||'beton'}:{id:C.nid('BS'),lv:M.cur,p:sp,form:'eckig',b:.25,t:.25,rot:0,mat:C.stMat||'beton'};M.stuetzen.push(s);C.commitSel(s.id);C.say('Stütze 25/25 Beton gesetzt.');return true}
  if(bm==='dachfenster'){placeDF(p);return true}
  if(!pts.length){pts=[sp];C.renderPlan();return true}
  const a=pts[0];pts=[];if(len(sub(sp,a))<.1){C.renderPlan();return true}
  if(bm==='unterzug'){const u={id:C.nid('BU'),lv:M.cur,a,b:sp,bw:.25,h:.4,mat:'beton'};M.unterzuege.push(u);C.commitSel(u.id);C.say('Unterzug 25/40 gesetzt (unter der Decke).');return true}
  if(bm==='aussp'){if(Math.abs(sp[0]-a[0])<.05||Math.abs(sp[1]-a[1])<.05){C.say('Die Aussparung ist zu schmal.');return true}const x={id:C.nid('BA'),lv:M.cur,poly:rect(a,sp),name:'Schacht'};M.aussp.push(x);C.commitSel(x.id);C.say('Aussparung in der Decke über '+C.lvOf(M.cur).name+' gesetzt.');return true}
 }
 if(C.tool==='sel'&&!e.shiftKey){const tg=e.target.closest&&e.target.closest('[data-bdf]');if(tg){dfSel=+tg.dataset.bdf;C.select('DACH');return true}
  const id=C.hitId(e);if(isMine(id)){const el=C.findAny(id);C.select(id);drag={el,p0:p,o:JSON.parse(JSON.stringify(el)),moved:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}}
 return false});
C.HOOKS.move.push((e,p)=>{cur=p;
 if(drag){let d=sub(p,drag.p0);const g=C.gs();d=[Math.round(d[0]/g)*g,Math.round(d[1]/g)*g];const A=q=>add(q,d),o=drag.o,el=drag.el;
  if(o.p)el.p=A(o.p);if(o.a){el.a=A(o.a);el.b=A(o.b)}if(o.poly)el.poly=o.poly.map(A);drag.moved=len(d)>0;C.renderPlan();return true}
 if(C.tool==='bauteil'&&C.viewMode==='plan'&&pts.length)C.renderPlan();return false});
C.HOOKS.up.push(()=>{if(!drag)return false;const m=drag.moved;drag=null;if(m)C.commit();else C.refresh();return true});
C.HOOKS.keys.push((e,k)=>{if(k==='escape'&&C.tool==='bauteil'&&pts.length){pts=[];C.renderPlan();return true}return false});

/* ---------- Grundriss ---------- */
const colOf=(el,isS)=>isS?'#0a84ff':(C.phCol(el)||'#111');
const txt=(c,s,fs,ang=0,col='#111',anchor='middle',tx='')=>`<text${tx?` data-tx="${tx}"`:''} transform="translate(${c[0].toFixed(1)},${c[1].toFixed(1)}) rotate(${ang})" font-size="${fs}" font-family="${C.FONT}" fill="${col}" text-anchor="${anchor}" dominant-baseline="middle" pointer-events="none">${s}</text>`;
const angOf=u=>{let a=Math.atan2(-u[1],u[0])*180/Math.PI;if(a>90)a-=180;if(a<=-90)a+=180;return a};
function cross(P,col,wd,da){const q=P.map(C.W2S);return `<path d="M${q[0]}L${q[2]}M${q[1]}L${q[3]}" stroke="${col}" stroke-width="${wd}" fill="none"${da?` stroke-dasharray="${da}"`:''} pointer-events="none"/>`}
C.HOOKS.planDraw.push(lv=>{const M=C.M,T=C.T,lw=C.lw;let o='';const sc=C.scale,fs=T(1.8),da=`${T(2)} ${T(1)}`;
 // Aussparungen: in diesem Geschoss gestrichelt (Decke darüber), im Geschoss darüber ausgezogen (Loch im Boden)
 const li=lvIdx(lv),below=li>0?M.levels[li-1].id:null;
 for(const a of list('aussp')){const own=a.lv===lv,up=a.lv===below;if(!own&&!up)continue;const isS=C.sel===a.id||C.hl.has(a.id),col=colOf(a,isS),b=bbox(a.poly);
  o+=`<g data-id="${a.id}"><polygon points="${C.PL(a.poly)}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${own?.01:1}" stroke="${col}" stroke-width="${lw(own?.25:.35)}"${own?` stroke-dasharray="${da}"`:''}/>${a.poly.length===4?cross(a.poly,col,lw(.18),own?da:''):a.form==='rund'&&a.poly.length>=24?cross([3,9,15,21].map(i=>a.poly[Math.round(i*a.poly.length/24)]),col,lw(.18),own?da:''):''/* mod:inline Kreis/Polygon */}</g>`;
  if(fs>=5){const c=C.W2S([(b[0]+b[2])/2,b[3]]);o+=txt([c[0],c[1]-T(1.6)],own?C.btLabel(a):'Öffnung '+C.btSize(a,'/'),fs,0,isS?'#0a84ff':'#333','middle','bt:'+a.id+':size')}}// mod:inline Beschriftung
 // Unterzüge über der Schnittebene: gestrichelt
 for(const u of list('unterzuege').filter(u=>u.lv===lv)){const isS=C.sel===u.id||C.hl.has(u.id),col=colOf(u,isS),P=uzPoly(u);
  o+=`<g data-id="${u.id}"><polygon points="${C.PL(P)}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.6:.01}" stroke="${col}" stroke-width="${lw(.25)}" stroke-dasharray="${da}"/></g>`;
  if(fs>=5){const m=C.W2S(mul(add(u.a,u.b),.5));o+=txt(m,C.btLabel(u),fs,angOf(nrm(sub(u.b,u.a))),isS?'#0a84ff':'#333','middle','bt:'+u.id+':size')}}// mod:inline
 // Stützen: geschnitten, 1:50 Schraffur, 1:100 schwarz
 for(const s of list('stuetzen').filter(s=>s.lv===lv)){const isS=C.sel===s.id||C.hl.has(s.id),col=colOf(s,isS),P=colPoly(s);
  o+=`<g data-id="${s.id}"><polygon points="${C.PL(P)}" fill="${isS&&sc===100?'#0a84ff':s.mat==='holz'?'#fff':s.mat==='stahl'?'#111':C.fillOf(s.mat)}" stroke="${col}" stroke-width="${lw(.5)}" stroke-linejoin="miter"/>${s.mat==='holz'?(s.form==='rund'?cross([P[2],P[7],P[12],P[17]],col,lw(.18)):cross(P,col,lw(.18))):''}</g>`;/* mod:einbau Holz Kreuz, Stahl schwarz voll */
  if(fs>=5){const c=C.W2S([s.p[0]+s.b/2,s.p[1]+(s.t||s.b)/2]);o+=txt([c[0]+T(1.2),c[1]-T(1.2)],C.btLabel(s),fs,0,isS?'#0a84ff':'#333','start','bt:'+s.id+':size')}}// mod:inline «Stütze 25×25» / «ST 25/25»
 // Dachfenster im obersten Geschoss
 const top=M.levels[M.levels.length-1],RG=lv===top.id||lv==='~DA'?C.roofGeo():null,auf=lv==='~DA'/* mod:dachaufsicht zeichnet sie selbst, hier nur anwählen */;
 if(RG&&RG.typ==='sattel')(M.roof.df||[]).forEach((f,i)=>{const P=dfRect(f,RG),isS=C.sel==='DACH'&&dfSel===i,col=isS?'#0a84ff':'#333';
  o+=`<g data-bdf="${i}" style="cursor:pointer"><polygon points="${C.PL(P)}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.6:.01}" stroke="${auf&&!isS?'none':col}" stroke-width="${lw(.25)}" stroke-dasharray="${da}"/>${auf?'':cross(P,col,lw(.13),da)}</g>`;
  if(fs>=5&&!auf){const b=bbox(P),c=C.W2S([(b[0]+b[2])/2,b[1]]);o+=txt([c[0],c[1]+T(1.8)],'DF '+cmv(f.w||.78)+'/'+cmv(f.h||1.18)+(f.roll?' RL':'')+(f.el?' el.':''),fs,0,col)}});
 // Vorschau
 if(C.tool==='bauteil'&&pts.length&&cur){const sp=snapP(cur),P=bm==='aussp'?rect(pts[0],sp):uzPoly({a:pts[0],b:sp,bw:.25});o+=`<polygon points="${C.PL(P)}" fill="rgba(10,132,255,.08)" stroke="#0a84ff" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"/>`}
 return o});
function dfRect(f,RG){const sd=f.side||-1,ce=sd<0?RG.ce0:RG.ce1,cc=RG.cm+(ce-RG.cm)*(f.c??.5),sm=RG.s0+(RG.s1-RG.s0)*(f.s??.5),hw=(f.w||.78)/2,hl=(f.h||1.18)*Math.cos(RG.a)/2,W=(s,c)=>RG.X?[s,c]:[c,s];
 return[W(sm-hw,cc-hl),W(sm+hw,cc-hl),W(sm+hw,cc+hl),W(sm-hw,cc+hl)]}

/* ---------- Öffnungen im Grundriss: Durchbruch, Nische, Schiebetür ---------- */
const CUTZ=1.0;// Schnitthöhe Grundriss über OK FB
C.HOOKS.openSym.push((x,w,isS)=>{if(!['durchbruch','nische','schiebe'].includes(x.art))return null;
 const I=C.infC.get(w.id);if(!I)return null;const pt=C.pt,lw=C.lw,T=C.T,n=I.ly.length,lo=x.t-x.w/2,hi=x.t+x.w/2,col=isS?'#0a84ff':(C.phCol(x)&&C.phCol(x)!==C.phCol(w))?C.phCol(x):'#111';let s='';
 const L=(a,b,wd,da='')=>{const p=C.W2S(a),q=C.W2S(b);return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="${wd}"${da?` stroke-dasharray="${da}"`:''}/>`};
 const Poly=(P,fill,st='none',wd=0,da='')=>`<polygon points="${C.PL(P)}" fill="${fill}" stroke="${st}" stroke-width="${wd}"${da?` stroke-dasharray="${da}"`:''}/>`;
 const Q=(a,b,dA,dB)=>[pt(I,a,dA),pt(I,b,dA),pt(I,b,dB),pt(I,a,dB)],da=`${T(1.5)} ${T(.8)}`,eps=1.2/C.pv.s;
 const fs=T(2.0),lab=(t1,t2)=>{if(fs<5||x.li/* mod:liftschacht Mass steht in der Kette */)return'';const sg=x.swing==='in'?1:-1,tp=C.W2S(add(pt(I,x.t,0),mul(I.n,-sg*(I.T/2+C.pm(4))))),a=angOf(I.u);return `<g pointer-events="none" font-family="${C.FONT}" font-size="${fs}" fill="${isS?'#0a84ff':'#111'}" text-anchor="middle" transform="translate(${tp[0]},${tp[1]}) rotate(${a})"><text y="${-fs*.15}">${t1}</text>${t2?`<text y="${fs*1.05}">${t2}</text>`:''}</g>`};
 s+=Poly(Q(lo,hi,I.d[0],I.d[n]),isS?'#dbeafe':'#fff').replace('<polygon',`<polygon data-id="${x.id}" fill-opacity="${isS?.6:.01}"`);
 if(x.art==='durchbruch'){
  if(x.sill>=CUTZ){// über der Schnittebene: Wand läuft durch, Öffnung gestrichelt
   I.ly.forEach((l,i)=>{s+=Poly(Q(lo-eps,hi+eps,I.d[i],I.d[i+1]),l[0]==='daemm'?C.HATCH.daemm.g:C.fillOf(l[0]))});
   s+=L(pt(I,lo-eps,I.d[0]),pt(I,hi+eps,I.d[0]),lw(.5))+L(pt(I,lo-eps,I.d[n]),pt(I,hi+eps,I.d[n]),lw(.5));
   s+=L(pt(I,lo,I.d[0]),pt(I,lo,I.d[n]),lw(.18),da)+L(pt(I,hi,I.d[0]),pt(I,hi,I.d[n]),lw(.18),da)+L(pt(I,lo,I.d[0]),pt(I,hi,I.d[n]),lw(.13),da);
  }else if(x.sill>0.01){s+=L(pt(I,lo,I.d[0]),pt(I,hi,I.d[0]),lw(.18))+L(pt(I,lo,I.d[n]),pt(I,hi,I.d[n]),lw(.18))}
  s+=lab(C.fmD(x.w),C.fmD(x.h)+(x.sill>0.01?' BRH '+cmv(x.sill):''));
 }else if(x.art==='nische'){
  const tf=Math.min(+x.tief||.15,I.T-.02),inn=(x.seite||'i')==='i',f=inn?I.d[0]:I.d[n],b=inn?f-tf:f+tf,P=Q(lo,hi,f,b);
  if(x.sill<CUTZ&&x.sill+x.h>CUTZ){s+=Poly(Q(lo,hi,inn?f+eps:f-eps,b),'#fff');s+=L(pt(I,lo,f),pt(I,lo,b),lw(.5))+L(pt(I,lo,b),pt(I,hi,b),lw(.5))+L(pt(I,hi,b),pt(I,hi,f),lw(.5))}
  else{const dd=x.sill>=CUTZ?da:'';s+=L(pt(I,lo,f),pt(I,lo,b),lw(.18),dd)+L(pt(I,lo,b),pt(I,hi,b),lw(.18),dd)+L(pt(I,hi,b),pt(I,hi,f),lw(.18),dd)}
  s+=lab('NI '+cmv(x.w)+'/'+cmv(x.h),'T '+cmv(tf)+(x.sill>0.01?' BRH '+cmv(x.sill):''));
 }else{// Schiebetür
  const toLo=(x.hinge||'l')==='l',dir=toLo?-1:1,ar=(c,d0)=>{const a=pt(I,c,d0),b=pt(I,c+dir*Math.min(.3,x.w*.35),d0),h=pt(I,c+dir*(Math.min(.3,x.w*.35)-.08),d0),u=mul(I.n,.04);return L(a,b,lw(.18))+L(b,add(h,u),lw(.18))+L(b,sub(h,u),lw(.18))};
  if(x.lauf==='vor'){const sg=x.swing==='out'?-1:1,f=sg>0?I.d[0]:I.d[n],d1=f+sg*.02,d2=f+sg*.06,o0=lo-.03,o1=hi+.03,sh=dir*x.w;
   s+=Poly(Q(o0,o1,d1,d2),'#fff',col,lw(.35))+Poly(Q(o0+sh,o1+sh,d1,d2),'none',col,lw(.13),da)+L(pt(I,o0+Math.min(0,sh),f+sg*.075),pt(I,o1+Math.max(0,sh),f+sg*.075),lw(.13));s+=ar(x.t,f+sg*.11);
  }else{const c0=I.d[I.core],c1=I.d[I.core+1],m=(c0+c1)/2,pk0=toLo?lo-x.w:hi,pk1=toLo?lo:hi+x.w;
   s+=Poly(Q(pk0,pk1,m+.03,m-.03),'#fff',col,lw(.13),da);s+=Poly(Q(lo,hi,m+.02,m-.02),'#fff',col,lw(.35));s+=ar(x.t,m+.12)}
  s+=lab(C.fmD(x.w),C.fmD(x.h));
 }
 return `<g data-id="${x.id}">${s}</g>`});

/* ---------- Schnitt und Fassade ---------- */
C.HOOKS.elevData.push(({E,items,cuts,U,Dp,ivCut})=>{const M=C.M,pt=C.pt;
 const crosses=P=>{const ds=P.map(Dp);return E.cut&&Math.min(...ds)<0&&Math.max(...ds)>0};
 const box=(P,z0,z1,mat,bid)=>{const ds=P.map(Dp);if(crosses(P)){const iv=ivCut(P);if(iv&&iv[1]-iv[0]>1e-4)cuts.push({u0:iv[0],u1:iv[1],z0,z1,mat,bid})}else if(!(E.cut&&Math.max(...ds)<=0)){const us=P.map(U),u0=Math.min(...us),u1=Math.max(...us);items.push({t:'p',d:Math.min(...ds)-.001,pts:[[u0,z0],[u1,z0],[u1,z1],[u0,z1]],u0,u1,fill:'#fff',bid})}};
 // Bodenplatte: Dämmung unten (XPS)
 const bp=bpOf(),l0=M.levels[0];if(bp.xps>0&&l0){const zA=l0.z-(C.faOf?C.faOf(l0):FA());for(const c of cuts.slice())if(c.mat==='beton'&&!c.poly&&Math.abs(c.z1-zA)<1e-6&&Math.abs(c.z0-(zA-bp.d))<1e-6)cuts.push({u0:c.u0,u1:c.u1,z0:c.z0-bp.xps,z1:c.z0,mat:'daemm'})}
 for(const s of list('stuetzen')){const lv=C.lvOf(s.lv);if(lv)box(colPoly(s),lv.z-(C.faOf?C.faOf(lv):FA()),UKD(lv),stM(s.mat),s.id)/* mod:einbau */}
 for(const u of list('unterzuege')){const lv=C.lvOf(u.lv);if(lv){const z1=UKD(lv);box(uzPoly(u),z1-u.h,z1,u.mat==='stahl'?'stahl':'beton',u.id)}}
 // Sturz, Storenkasten, Nische
 for(const w of M.walls){const I=C.infC.get(w.id),lv=C.lvOf(w.lv);if(!I||!lv)continue;const n=I.ly.length,ukd=UKD(lv),Q=(a,b,dA,dB)=>[pt(I,a,dA),pt(I,b,dA),pt(I,b,dB),pt(I,a,dB)];
  for(const o of M.open.filter(o=>o.wall===w.id).concat(C.nische&&w.vw?C.nische.von(w).filter(R=>R.kast).map(R=>({...R,art:'nische'})):[])/* mod:nische versenkter Spiegelschrank */){const lo=o.t-o.w/2,hi=o.t+o.w/2,zb=lv.z+(o.sill||0),zt=zb+o.h;
   if(o.art==='nische'){const tf=Math.min(+o.tief||.15,I.T-.02),inn=(o.seite||'i')==='i',f=inn?I.d[0]:I.d[n],b=inn?f-tf:f+tf,P=Q(lo,hi,f,b);
    if(crosses(P)){const iv=ivCut(P);if(iv)cuts.push({u0:iv[0],u1:iv[1],z0:zb,z1:zt,mat:'luft'})}
    else if(!E.cut||Math.max(...P.map(Dp))>0){const nn=mul(I.n,inn?1:-1);if(nn[0]*E.v[0]+nn[1]*E.v[1]<0){const F=Q(lo,hi,f,f),us=F.map(U),u0=Math.min(...us),u1=Math.max(...us);items.push({t:'p',d:Math.min(...F.map(Dp))-.003,pts:[[u0,zb],[u1,zb],[u1,zt],[u0,zt]],u0,u1,fill:'#f4f4f4'})}}
    continue}
   if(!crosses(Q(lo,hi,I.d[0],I.d[n])))continue;
   const full=ivCut(Q(lo,hi,I.d[0],I.d[n]));if(!full)continue;
   if(o.kind==='fenster'&&ukd-zt<=.35&&C.sonne&&C.sonne.nische(o)){// mod:sonnenschutz Rahmenverbreiterung bis Decke statt Sturz (Nische zeichnet mod/sonnenschutz.js); höher oben bleibt der Sturz
    for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(!c.poly&&(c.mat==='mauer'||c.mat==='beton')&&c.u0>=full[0]-1e-4&&c.u1<=full[1]+1e-4&&c.z0>=zt-1e-3&&c.z0<ukd-1e-4)cuts.splice(i,1)}
    let f0;if(o.lage==='daemm'){const k=I.ly[n-1][0]==='putz'?n-1:n;f0=I.d[k]}else f0=I.d[I.core+1];
    const iv=ivCut(Q(lo,hi,f0,f0+.07));if(iv&&ukd>zt)cuts.push({u0:iv[0],u1:iv[1],z0:zt,z1:ukd,mat:'frame'});
    continue}
   // Betonsturz über die ganze Mauerdicke, meist bis UK Decke: eine Regel für Schnitt, 3D und Mengen in mod/backstein.js (Christian 26.12.2026)
   const S=C.sturzO&&C.sturzO(o,w);if(S){const iv=ivCut(Q(lo,hi,S.d0,S.d1));if(iv){const z1=S.z1;
     // Mauerwerk unter dem Sturz weg, sonst liegt dessen Umriss als Strich im Sturz (Christian 25.12.2026: «Anschlüsse unsauber»)
     for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(c.poly||c.mat!=='mauer'||c.u0<iv[0]-1e-4||c.u1>iv[1]+1e-4||c.z0<zt-1e-3||c.z0>=z1-1e-4)continue;if(c.z1<=z1+1e-4)cuts.splice(i,1);else c.z0=z1}
     if(S.d1>I.d[S.b+1]+1e-4){const v=ivCut(Q(lo,hi,S.d1,I.d[S.b+1]));for(const c of cuts.slice())if(v&&!c.poly&&c.mat==='mauer'&&c.z0>=zt-1e-3&&c.z0<z1-1e-4&&c.u0<=Math.min(iv[0],v[0])+1e-4&&c.u1>=Math.max(iv[1],v[1])-1e-4){const zz=c.z1;c.z1=Math.min(zz,z1);if(zz>z1+1e-4)cuts.push({...c,z0:z1,z1:zz});c.u0=v[0];c.u1=v[1]}}// Sturz nur innen (Einsteinmauerwerk): davor bleibt das Mauerwerk
     cuts.push({u0:iv[0],u1:iv[1],z0:zt,z1,mat:'beton'})}}}}
 // Durchbruch in der Ansicht: ohne Türblatt, nur die Öffnung
 for(let i=0;i<items.length;i++){const it=items[i];if(it.t==='d'&&it.o&&it.o.art==='durchbruch')items[i]={t:'p',d:it.d,pts:[[it.u0,it.z0],[it.u1,it.z0],[it.u1,it.z1],[it.u0,it.z1]],u0:it.u0,u1:it.u1,fill:'#f4f4f4'}}
});
// Schiebepfeil in der Fassade bei Schiebetüren
C.HOOKS.elevDraw.push(D=>{let o='';for(const i of D.items){if(i.t!=='d'||!i.o||i.o.art!=='schiebe')continue;const dir=(i.o.hinge||'l')==='l'?-1:1,m=(i.z0+i.z1)/2,a=(i.u0+i.u1)/2-dir*(i.u1-i.u0)*.3,b=(i.u0+i.u1)/2+dir*(i.u1-i.u0)*.3,P=(u,z)=>C.W2S([u,z]).map(v=>v.toFixed(1)).join(',');
  o+=`<path d="M${P(a,m)}L${P(b,m)}M${P(b-dir*.12,m+.08)}L${P(b,m)}L${P(b-dir*.12,m-.08)}" fill="none" stroke="#222" stroke-width="${C.lw(.18)}" pointer-events="none"/>`}return o});

/* ---------- 3D ---------- */
let MCC=null;const mats=()=>MCC||(MCC=((S)=>({sel:S({color:0x7fb6ff}),stahl:S({color:0x555a60,metalness:.5,roughness:.5}),holz:S({color:0xc9a06a,roughness:.8})/* mod:einbau */,putz:S({color:0xf3f1ec})}))(o=>new C.THREE.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o))));
C.HOOKS.build3.push((model3,{li,pick})=>{const THREE=C.THREE,M=C.M,grp={};const G=k=>grp[k]=grp[k]||{a:[],ids:[]};
 M.levels.forEach((lv,i)=>{if(C.cutTop&&i>li)return;const top=lv.z+lv.h-DK(lv)-.02;
  for(const s of list('stuetzen').filter(s=>s.lv===lv.id)){const b=G(C.sel===s.id||C.hl.has(s.id)?'sel':s.mat==='stahl'?'stahl':s.mat==='holz'?'holz':'putz');C.prism(b.a,b.ids,s.id,colPoly(s),lv.z,C.stTop?C.stTop(s,lv,top):top)}/* mod:gelaender Stütze bis UK Terrassenplatte *//* mod:einbau holz */
  for(const u of list('unterzuege').filter(u=>u.lv===lv.id)){const b=G(C.sel===u.id||C.hl.has(u.id)?'sel':u.mat==='stahl'?'stahl':'putz');C.prism(b.a,b.ids,u.id,uzPoly(u),top-u.h,top)}});
 const MC=mats();
 for(const [k,b] of Object.entries(grp)){if(!b.a.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();try{C.boxUV(g)}catch(_){}
  const base=MC[k],m=new THREE.Mesh(g,base);m.userData.std=base;try{m.userData.cap=C.capMat(base,'bt_'+k)}catch(_){}m.castShadow=true;m.receiveShadow=true;m.userData.ids=b.ids;m.name='bauteile_'+k;model3.add(m);pick.push(m)}});

/* ---------- Eigenschaften ---------- */
const row=C.row,o2=(k,v,arr)=>`<select data-bk="${k}">${arr.map(([a,b])=>`<option value="${a}" ${String(a)===String(v)?'selected':''}>${b}</option>`).join('')}</select>`,n2=(k,v,step=1)=>`<input type="number" data-bk="${k}" value="${v}" step="${step}">`;
C.HOOKS.props.push((el,id)=>{if(!isMine(id)||!el)return'';const lv=C.lvOf(el.lv);let h='';
 if(id.startsWith('BS'))h=`<p class="ttl">Stütze ${el.id}</p><p class="sub">${C.esc(lv.name)} · von OK Rohdecke bis UK Decke (${C.fm(UKD(lv)-lv.z+FA())} m)</p>`+row('Form',o2('form',el.form,[['eckig','eckig'],['rund','rund']]))+row('Material',o2('mat',el.mat,[['beton','Beton'],['stahl','Stahl'],['holz','Holz']]))/* mod:einbau */+row(el.form==='rund'?'Durchmesser cm':'Breite cm',n2('b',cmv(el.b)))+(el.form==='rund'?'':row('Tiefe cm',n2('t',cmv(el.t||el.b)))+row('Drehung °',n2('rot',+el.rot||0,5)));
 if(id.startsWith('BU')){const L=len(sub(el.b,el.a));h=`<p class="ttl">Unterzug ${el.id}</p><p class="sub">unter der Decke über ${C.esc(lv.name)}, im Grundriss gestrichelt</p>`+row('Breite cm',n2('bw',cmv(el.bw)))+row('Höhe cm',n2('h',cmv(el.h)))+row('Material',o2('mat',el.mat,[['beton','Beton'],['stahl','Stahl']]))+row('Länge',`<output>${C.fm(L)} m</output>`)+row('Lichte Höhe',`<output>${C.fm(UKD(lv)-el.h-lv.z)} m ab OK FB</output>`)}
 if(id.startsWith('BA')){const b=bbox(el.poly);h=`<p class="ttl">Aussparung ${el.id}</p><p class="sub">Loch in der Decke über ${C.esc(lv.name)}</p>`+row('Bezeichnung',`<input data-bk="name" value="${C.esc(el.name||'')}">`)+row('Breite cm',n2('ax',cmv(b[2]-b[0])))+row('Länge cm',n2('ay',cmv(b[3]-b[1])))+row('Fläche',`<output>${C.fm((b[2]-b[0])*(b[3]-b[1]))} m²</output>`)}
 return h+C.phRow(el)+`<p class="sub">Im Plan ziehen verschiebt.</p><div class="btns"><button class="ib rot" data-act="del">Löschen</button></div>`});
const DTYP=[[.2,'Beton 20 cm'],[.22,'Beton 22 cm'],[.25,'Beton 25 cm'],[.28,'Beton 28 cm (Büro)'],[.3,'Beton 30 cm'],[.35,'Beton 35 cm (über TG)']];
C.HOOKS.propsAdd.push((el,id)=>{const M=C.M;
 if(!el){if(!id)return'';/* mod:grundlagen nichts gewählt: Decken und Bodenplatte im Register Grundlagen; hier nur, wenn die Decke im Schnitt angewählt ist */const lv=C.lvOf(M.cur),li=lvIdx(M.cur),isBP=id==='SDK:BP';if(isBP){const bp=bpOf();return`<h4 class="bt-h">Bodenplatte</h4>`+row('Beton',o2('bpd',bp.d,[[.2,'20 cm'],[.25,'25 cm'],[.3,'30 cm']]))+row('XPS unten',o2('xps',bp.xps,[[0,'keine'],[.08,'8 cm'],[.1,'10 cm'],[.12,'12 cm'],[.16,'16 cm'],[.2,'20 cm']]))}let h=`<h4 class="bt-h">Decke über ${C.esc(lv.name)}</h4>`+row('Betonstärke',o2('db',DK(lv),DTYP))+row('UK Decke',`<output>${C.fm(UKD(lv))}</output>`)+`<p class="sub">Bodenaufbau ${cmv(FA())} cm gehört zum Raum. Die Decke endet aussen am Mauerwerk, die Dämmung läuft durch.</p>`;
  if(false){const bp=bpOf();h+=`<h4 class="bt-h">Bodenplatte</h4>`+row('Beton',o2('bpd',bp.d,[[.2,'20 cm'],[.25,'25 cm'],[.3,'30 cm']]))+row('XPS unten',o2('xps',bp.xps,[[0,'keine'],[.08,'8 cm'],[.1,'10 cm'],[.12,'12 cm'],[.16,'16 cm'],[.2,'20 cm']]))}
  const nA=list('aussp').filter(a=>a.lv===M.cur).length;h+=`<p class="sub">${nA} Aussparung${nA===1?'':'en'} in dieser Decke. Werkzeug Bauteil (B) › Aussparung.</p>`;return h}
 if(C.kindOf(id)==='open'&&el.ea)return'';// mod:einbau eigene Eigenschaften
 if(C.kindOf(id)==='open'){const w=M.walls.find(x=>x.id===el.wall),I=w&&C.infC.get(w.id);let h='<h4 class="bt-h">Öffnung</h4>';
  if(el.kind==='tuer'){h+=row('Art',o2('art',el.art||'',[['','Tür'],['durchbruch','Durchbruch'],['nische','Nische'],['schiebe','Schiebetür']]));
   if(el.art==='durchbruch'||el.art==='nische')h+=row('Brüstung cm',n2('sill',cmv(el.sill||0)));
   if(el.art==='nische')h+=row('Tiefe cm',n2('tief',cmv(+el.tief||.15)))+row('Seite',o2('seite',el.seite||'i',[['i','Wandseite innen'],['a','Wandseite aussen']]));
   if(el.art==='schiebe')h+=row('Lauf',o2('lauf',el.lauf||'wand',[['wand','in der Wand'],['vor','vor der Wand']]))+`<p class="sub">Anschlag links/rechts = Richtung, in die das Blatt läuft.</p>`}
  else h+=row('Öffnungsart',o2('oa',el.oa||(el.tpl==='HS300'?'s':'dk'),[['dk','Dreh-Kipp'],['d','Dreh'],['k','Kipp'],['s','Schiebe'],['fest','fest verglast']]))+row('Sonnenschutz',o2('sk',el.sk||'',[['','keiner'],...Object.entries(C.sonne?C.sonne.ART:{}).map(([k,a])=>[k,a.n])]))+(C.sonne&&C.sonne.kastenArt(el)?row('Kastenhöhe cm',n2('skh',cmv(C.sonne.hoehe(el)))):'')/* mod:sonnenschutz */;
  if(I&&I.ly[I.core]&&I.ly[I.core][0]==='mauer'&&el.art!=='nische'&&!el.sk){const S=C.sturzO&&C.sturzO(el);if(S&&S.voll)h+=row('Sturz',`<span class="sub" data-sturz="voll">Beton bis ${el.wall&&(M.walls.find(q=>q.id===el.wall)||{}).h>0?'OK Wand':'Decke'}, ${cmv(S.z1-S.zt)} cm</span>`);else if(S)h+=row('Sturz cm',n2('sturz',cmv(+el.sturz||.2)))}
  return h}
 if(id==='DACH'&&M.roof&&M.roof.typ==='sattel'){const RG=C.roofGeo(),df=M.roof.df||[];if(!RG)return'';let h=`<h4 class="bt-h">Dachfenster (${df.length})</h4>`;
  df.forEach((f,i)=>{const ce=(f.side||-1)<0?RG.ce0:RG.ce1,L=Math.abs(ce-RG.cm),dT=(1-(f.c??.5))*L/Math.cos(RG.a),dG=(RG.s1-RG.s0)*(f.s??.5);
   h+=`<div class="bt-df${dfSel===i?' on':''}" data-bdfi="${i}"><b>DF ${i+1}</b> · ${(f.side||-1)*(RG.X?1:-1)<0?(RG.X?'Süd':'West'):(RG.X?'Nord':'Ost')}`+row('Grösse',`<select data-bdf2="${i}:wh">${[[.55,.78],[.66,1.18],[.78,.98],[.78,1.18],[.78,1.4],[.94,1.18],[1.14,1.18]].map(([w,hh])=>`<option value="${w}/${hh}" ${Math.abs((f.w||.78)-w)<.001&&Math.abs((f.h||1.18)-hh)<.001?'selected':''}>${cmv(w)}/${cmv(hh)}</option>`).join('')}</select>`)+
    row('ab Giebel m',`<input type="number" step="0.05" data-bdf2="${i}:s" value="${dG.toFixed(2)}">`)+row('ab Traufe m',`<input type="number" step="0.05" data-bdf2="${i}:c" value="${dT.toFixed(2)}">`)+
    row('Öffnung',`<select data-bdf2="${i}:oa">${[['ks','Klapp-Schwing'],['s','Schwing'],['a','Ausstieg'],['fest','fest']].map(([a,b])=>`<option value="${a}" ${a===(f.oa||'ks')?'selected':''}>${b}</option>`).join('')}</select>`)+
    row('Rollladen',`<input type="checkbox" data-bdf2="${i}:roll" ${f.roll?'checked':''}>`)+row('Elektrisch',`<input type="checkbox" data-bdf2="${i}:el" ${f.el?'checked':''}>`)+`<div class="btns"><button class="ib rot" data-bdfdel="${i}">Dachfenster löschen</button></div></div>`});
  return h+'<p class="sub">Neues Dachfenster: Werkzeug Bauteil (B) › Dachfenster, dann auf die Dachfläche klicken.</p>'}
 return''});
const pp=document.querySelector('#props');
pp.addEventListener('change',e=>{const t=e.target,M=C.M;
 if(t.dataset.bdf2){const [i,k]=t.dataset.bdf2.split(':'),f=(M.roof.df||[])[+i],RG=C.roofGeo();if(!f||!RG)return;dfSel=+i;
  if(k==='wh'){const [w,h]=t.value.split('/').map(Number);f.w=w;f.h=h}
  if(k==='s')f.s=Math.max(0,Math.min(1,(+t.value)/(RG.s1-RG.s0)));
  if(k==='c'){const ce=(f.side||-1)<0?RG.ce0:RG.ce1,L=Math.abs(ce-RG.cm);f.c=Math.max(.1,Math.min(1,1-(+t.value)*Math.cos(RG.a)/L))}
  if(k==='oa')f.oa=t.value;if(k==='roll'||k==='el')f[k]=t.checked||undefined;C.commit();return}
 const k=t.dataset.bk;if(!k)return;const v=t.value,nv=parseFloat(String(v).replace(',','.'));
 if(k==='db'){C.lvOf(M.cur).db=+v;C.commit();C.say('Decke über '+C.lvOf(M.cur).name+': Beton '+cmv(+v)+' cm.');return}
 if(k==='bpd'||k==='xps'){M.bp=Object.assign(bpOf(),M.bp||{});M.bp[k==='bpd'?'d':'xps']=+v;C.commit();return}
 const el=C.sel&&C.findAny(C.sel);if(!el)return;
 if(['form','mat','name','art','seite','lauf','oa','sk'].includes(k)){el[k]=v||undefined;if(k==='art'){el.tpl='frei';if(v==='nische'){el.tief=el.tief||.15;el.sill=el.sill||1;if(el.h>1.2)el.h=.8}else if(v==='schiebe')el.lauf=el.lauf||'wand';else if(v==='')el.sill=0}}
 if(isNaN(nv)&&!['form','mat','name','art','seite','lauf','oa','sk'].includes(k))return;
 if(['b','t','bw','h','tief','skh','sturz'].includes(k))el[k]=Math.max(.02,nv/100);if(k==='skh')el.skm=1;// mod:sonnenschutz von Hand
 if(k==='sill')el.sill=Math.max(0,nv/100);if(k==='rot')el.rot=nv;
 if(k==='ax'||k==='ay'){const b=bbox(el.poly),x1=k==='ax'?b[0]+Math.max(.05,nv/100):b[2],y1=k==='ay'?b[1]+Math.max(.05,nv/100):b[3];el.poly=rect([b[0],b[1]],[x1,y1])}
 C.commit()});
pp.addEventListener('click',e=>{const d=e.target.dataset;if(d.bdfdel!==undefined){C.M.roof.df.splice(+d.bdfdel,1);dfSel=-1;C.commit();return}
 const box=e.target.closest&&e.target.closest('[data-bdfi]');if(box&&e.target.tagName==='DIV'){dfSel=+box.dataset.bdfi;C.renderPlan()}});
{const st=document.createElement('style');st.textContent='.bt-h{margin:12px 0 4px;font-size:12px;color:#555;text-transform:uppercase;letter-spacing:.04em}.bt-df{border:1px solid #e3e6ea;border-radius:6px;padding:6px;margin:6px 0}.bt-df.on{border-color:#0a84ff}';document.head.appendChild(st)}

/* ---------- Prüfung und Kennzahlen ---------- */
C.HOOKS.checks.push(()=>{const out=[],M=C.M;
 for(const u of list('unterzuege')){const lv=C.lvOf(u.lv);if(!lv)continue;const lh=UKD(lv)-u.h-lv.z;if(lh<2.0-.005)out.push(['w',`Unterzug ${u.id}: lichte Höhe darunter nur ${C.fm(lh)} m.`,u.id])}
 for(const o of M.open.filter(o=>o.art==='nische')){const w=M.walls.find(x=>x.id===o.wall),I=w&&C.infC.get(w.id);if(!I||C.nische&&C.nische.imBad(o))continue;/* mod:nische prüft im Bad selbst */const rest=I.T-(+o.tief||.15);if(rest<.06)out.push(['w',`Nische ${cmv(o.w)}/${cmv(o.h)}: Restwand nur ${cmv(rest)} cm.`,o.id])}
 for(const a of list('aussp')){const b=bbox(a.poly),hit=list('stuetzen').find(s=>s.lv===a.lv&&s.p[0]>b[0]&&s.p[0]<b[2]&&s.p[1]>b[1]&&s.p[1]<b[3]);if(hit)out.push(['f',`Aussparung ${a.id} liegt über Stütze ${hit.id}.`,a.id])}
 return out});
C.HOOKS.refresh.push(()=>{const kz=document.querySelector('#kz');if(!kz||!C.M)return;const M=C.M,lv=C.lvOf(M.cur);if(!lv)return;
 const nA=list('aussp').filter(a=>a.lv===lv.id),aA=nA.reduce((s,a)=>{const b=bbox(a.poly);return s+(b[2]-b[0])*(b[3]-b[1])},0),nS=list('stuetzen').filter(s=>s.lv===lv.id).length,nU=list('unterzuege').filter(u=>u.lv===lv.id).length;
 kz.insertAdjacentHTML('beforeend',`<div class="kz" id="kzbt"><span>Decke darüber</span><b>Beton ${cmv(DK(lv))} cm</b>${nA.length?`<span>Aussparungen</span><b>${C.fm(aA)} m²</b>`:''}${nS?`<span>Stützen</span><b>${nS}</b>`:''}${nU?`<span>Unterzüge</span><b>${nU}</b>`:''}</div>`)});

/* ---------- Befehlszeile ---------- */
C.HOOKS.commands.push(s=>{let m=s.match(/^decke\s+(\d+)/);if(m){const d=+m[1]/100;if(![.2,.22,.25,.28,.3].includes(d))return 'Deckentypen: Beton 20, 22, 25, 28 oder 30 cm.';C.lvOf(C.M.cur).db=d;C.commit();return 'Decke über '+C.lvOf(C.M.cur).name+': Beton '+m[1]+' cm.'}
 m=s.match(/^(?:stütze|stuetze)(?:\s+(rund|eckig))?(.*)$/);if(m){// mod:einbau «stütze rund 30», «stütze 25/25 holz»
  const rest=m[2]||'',mat=(rest.match(/beton|stahl|holz/)||[])[0],v=C.parseSize?C.parseSize(rest.replace(/beton|stahl|holz/g,'')):null,rund=m[1]==='rund'||(v&&v.rund);
  if(mat)C.stMat=mat;if(v&&C.btLAST){if(rund)C.btLAST.BSR={rund:true,a:v.a};else C.btLAST.BS={a:v.a,b:v.b||v.a}}
  bm=rund?'stuetze_r':'stuetze';C.setTool('bauteil');const L=C.btLAST?(rund?C.btLAST.BSR:C.btLAST.BS):null,sz=L?(rund?'Ø '+cmv(L.a):cmv(L.a)+'/'+cmv(L.b||L.a)):'';
  return 'Stütze '+(rund?'rund ':'eckig ')+sz+' '+({beton:'Beton',stahl:'Stahl',holz:'Holz'}[C.stMat||'beton'])+' – in den Plan klicken.'}
 m=s.match(/^(unterzug|aussparung|dachfenster)\b/);if(m){bm={stütze:'stuetze',stuetze:'stuetze',unterzug:'unterzug',aussparung:'aussp',dachfenster:'dachfenster'}[m[1]];C.setTool('bauteil');return MODES.find(x=>x[0]===bm)[2]}
 return null});
