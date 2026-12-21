// mod:raster – Achsraster als Ganzes: Rechteck aufziehen (oder Masse tippen), Achsen je Richtung gleichmässig «5×4.20»
// oder unregelmässig «3.60 4.20 4.20 3.60», Achsabstände als Masskette (anklicken = ändern), einzelne Achse ziehen.
// Das Raster gilt für alle Geschosse (Achsen ohne Geschoss, aus mod/fang.js) und erscheint in Schnitt/Fassade.
// Fang auf Achsen und Schnittpunkte macht mod/fang.js (Achsen sind dort Fanglinien).
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const r3=v=>Math.round(v*1e5)/1e5/* mod:genau Achsen auf 0.01 mm */,f2=v=>(Math.round(v*100)/100).toFixed(2),f1=v=>v.toFixed(1);
const BLAU='#0a84ff';
C.raster=true;// mod/fang.js zeigt dann seine Werkzeug-Hilfe für «achse» nicht mehr

/* ---------- Daten ---------- */
// C.M.raster=[{id:'RG1',o:[x,y],xs:[Abstände Achsen 1,2,3 …],ys:[Abstände Achsen A,B,C …],ov:Überstand,n0:erste Zahl,l0:erster Buchstabe}]
// Die Achsen selbst stehen in C.M.axes (mod/fang.js) mit rg (Raster), k ('x' senkrecht/Zahlen, 'y' waagrecht/Buchstaben), i (Nummer).
const grids=()=>C.M.raster||(C.M.raster=[]);
const axes=()=>C.M.axes||(C.M.axes=[]);
H.start.push(()=>{grids();axes()});
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ';// ohne I und O (Verwechslung mit 1 und 0)
const letter=i=>i<LET.length?LET[i]:LET[i%LET.length]+Math.floor(i/LET.length);
const xid=(arr,pre)=>{let m=0;for(const x of arr){const n=+String(x.id).slice(pre.length);if(n>m)m=n}return pre+(m+1)};
const pos=(o,sp)=>{const P=[o];for(const s of sp)P.push(P[P.length-1]+s);return P};
const gOf=id=>grids().find(g=>g.id===id);
function axName(g,k,i){return k==='x'?String((g.n0||1)+i):letter((g.l0||0)+i)}
function freeStarts(){let n=1,l=0;for(const a of axes()){if(/^\d+$/.test(a.name))n=Math.max(n,+a.name+1);const j=LET.indexOf(a.name[0]);if(j>=0&&a.name.length===1)l=Math.max(l,j+1)}return{n,l}}
// Achsen des Rasters neu setzen (Namen bleiben, wenn von Hand vergeben)
function sync(g){const X=pos(g.o[0],g.xs),Y=pos(g.o[1],g.ys),ov=g.ov??1.5,keep=new Set();
 const put=(k,i,a,b)=>{let x=axes().find(q=>q.rg===g.id&&q.k===k&&q.i===i);if(!x){x={id:xid(axes(),'AXS'),rg:g.id,k,i};axes().push(x)}x.a=a.map(r3);x.b=b.map(r3);if(!x.own)x.name=axName(g,k,i);keep.add(x)};
 X.forEach((x,i)=>put('x',i,[x,Y[0]-ov],[x,Y[Y.length-1]+ov]));Y.forEach((y,i)=>put('y',i,[X[0]-ov,y],[X[X.length-1]+ov,y]));
 C.M.axes=axes().filter(q=>q.rg!==g.id||keep.has(q))}
// Achsen sind die Wahrheit: wurden sie von anderen Werkzeugen verschoben/gelöscht, Raster nachführen
function reconcile(){let ch=false;for(const g of grids().slice()){const ax=axes().filter(a=>a.rg===g.id);
  if(!ax.length){C.M.raster=grids().filter(x=>x!==g);ch=true;continue}
  const vx=ax.filter(a=>a.k==='x'),vy=ax.filter(a=>a.k==='y');
  if(vx.some(a=>Math.abs(a.a[0]-a.b[0])>1e-3)||vy.some(a=>Math.abs(a.a[1]-a.b[1])>1e-3)||!vx.length||!vy.length){// gedreht oder halb gelöscht: freie Achsen
   ax.forEach(a=>{delete a.rg;delete a.k;delete a.i;a.own=1});C.M.raster=grids().filter(x=>x!==g);ch=true;continue}
  const X=pos(g.o[0],g.xs),Y=pos(g.o[1],g.ys),px=vx.map(a=>a.a[0]).sort((p,q)=>p-q),py=vy.map(a=>a.a[1]).sort((p,q)=>p-q);
  const same=(A,B)=>A.length===B.length&&A.every((v,i)=>Math.abs(v-B[i])<1e-3);
  if(!same(px,X)||!same(py,Y)){g.o=[r3(px[0]),r3(py[0])];g.xs=px.slice(1).map((v,i)=>r3(v-px[i]));g.ys=py.slice(1).map((v,i)=>r3(v-py[i]));
   vx.sort((p,q)=>p.a[0]-q.a[0]).forEach((a,i)=>a.i=i);vy.sort((p,q)=>p.a[1]-q.a[1]).forEach((a,i)=>a.i=i);sync(g);ch=true}}
 return ch}

/* ---------- Abstände lesen und schreiben ---------- */
// «5×4.20» = 5 Felder à 4.20 (6 Achsen) · «3.60 4.20 4.20 3.60» · «3.60 2×4.20» · «5» (eine Zahl ohne Komma) = 5 Achsen gleichmässig über die Länge
function parseSpans(s,total){s=String(s||'').trim().replace(/(\d),(\d)/g,'$1.$2').replace(/\s*[x×*]\s*/gi,'×');if(!s)return{err:'Abstände eingeben, z. B. «5×4.20» oder «3.60 4.20 4.20».'};
 const tk=s.split(/[\s;+\/]+/).filter(Boolean);
 if(tk.length===1&&/^\d+$/.test(tk[0])&&+tk[0]>=2&&+tk[0]<=40&&total>0.2){const n=+tk[0],a=total/(n-1);return{sp:Array(n-1).fill(r3(a)),txt:n+' Achsen, Abstand '+f2(a)}}
 const sp=[];for(const t of tk){let m;if((m=t.match(/^(\d+)×(\d+(?:\.\d+)?)$/))){const n=+m[1],a=+m[2];if(n<1||n>60||!(a>0))return{err:'«'+t+'» verstehe ich nicht.'};for(let i=0;i<n;i++)sp.push(a)}
  else if(/^\d+(?:\.\d+)?$/.test(t)&&+t>0)sp.push(+t);else return{err:'«'+t+'» verstehe ich nicht. Beispiel: «5×4.20» oder «3.60 4.20».'}}
 if(sp.some(v=>v<.1))return{err:'Achsabstand mindestens 0.10 m.'};if(sp.length>80)return{err:'Zu viele Achsen.'};
 return{sp:sp.map(r3),txt:(sp.length+1)+' Achsen, Länge '+f2(sp.reduce((a,b)=>a+b,0))+' m'}}
function fmtSpans(sp){const out=[];for(let i=0;i<sp.length;){let j=i;while(j<sp.length&&Math.abs(sp[j]-sp[i])<1e-4)j++;const n=j-i;out.push(n>1?n+'×'+f2(sp[i]):f2(sp[i]));i=j}return out.join(' ')}
function suggest(L){if(L<.2)return'';const n=Math.max(1,Math.round(L/5)),a=L/n;return n>1?n+'×'+f2(a):f2(a)}

/* ---------- Raster anlegen ---------- */
function makeGrid(o,xs,ys,ov){const st=freeStarts(),g={id:xid(grids(),'RG'),o:o.map(r3),xs,ys,ov:ov??1.5,n0:st.n,l0:st.l};grids().push(g);sync(g);return g}

/* ---------- Werkzeug ---------- */
let MODE='raster';// raster | achse (einzelne Achse, mod/fang.js)
let R=null;// {a, b, down:{x,y}} Rechteck beim Aufziehen
let DLG=null;// {o,W,H,xs,ys,ov} offenes Eingabefeld nach dem Rechteck
let DRAG=null;// {g,k,i,p0,sp0,o0,moved} Achse ziehen
const snapAt=p=>{const s=C.snapPoint(p,{ends:true,faces:true});C.snapInfo=s;return s.p};
H.toolOpt.unshift(t=>{if(t!=='achse')return'';
 return '<h4>Achsraster</h4><div class="seg">'+[['raster','Raster'],['achse','Einzelne Achse']].map(([k,n])=>`<button data-rgm="${k}" class="${MODE===k?'on':''}">${n}</button>`).join('')+'</div><p class="sub">'+
  (MODE==='raster'?'Rechteck über das Gebäude aufziehen, dann Abstände eingeben: «5×4.20» (gleich) oder «3.60 4.20 4.20 3.60». Gilt für alle Geschosse und erscheint im Schnitt. Befehl: «Raster 5×4.20 / 3×5.00».'
   :'Zwei Punkte klicken. Senkrechte Achsen heissen 1, 2, 3, waagrechte A, B, C.')+'</p>'});
function dlgShow(){let d=$('#rgdlg');if(!d){d=document.createElement('div');d.id='rgdlg';$('#plan').appendChild(d);
  d.addEventListener('input',()=>{dlgRead();C.renderPlan()});
  d.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();dlgOk()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dlgClose()}});
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rgd==='ok')dlgOk();else dlgClose()})}
 const D=DLG;d.style.cssText='position:absolute;z-index:6;top:52px;left:50%;transform:translateX(-50%);background:#fff;border:1px solid #c9d3de;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:10px 12px;font-size:12.5px;width:360px';
 d.innerHTML=`<b style="font-size:13.5px">Achsraster ${f2(D.W)} × ${f2(D.H)} m</b>
 <div style="display:grid;grid-template-columns:120px 1fr;gap:5px 8px;align-items:center;margin-top:8px">
 <label for="rg_x">Achsen 1, 2, 3 …<br><span style="color:#777">von links nach rechts</span></label><input id="rg_x" value="${esc(D.xs)}" style="font:inherit;padding:4px 6px">
 <span></span><span id="rg_xi" style="color:#555"></span>
 <label for="rg_y">Achsen A, B, C …<br><span style="color:#777">von unten nach oben</span></label><input id="rg_y" value="${esc(D.ys)}" style="font:inherit;padding:4px 6px">
 <span></span><span id="rg_yi" style="color:#555"></span>
 <label for="rg_ov">Überstand [m]</label><input id="rg_ov" type="number" step="0.1" value="${f2(D.ov)}" style="font:inherit;padding:4px 6px;width:80px">
 </div><p style="color:#666;margin:6px 0">«5×4.20» = 5 Abstände à 4.20 m · «3.60 4.20 4.20 3.60» = unregelmässig · «5» = 5 Achsen gleichmässig</p>
 <div style="display:flex;gap:6px;justify-content:flex-end"><button class="ib" data-rgd="x">Abbrechen</button><button class="ib" data-rgd="ok" style="background:var(--akzent);color:#fff">Raster erstellen</button></div>`;
 dlgRead();setTimeout(()=>{const i=$('#rg_x');if(i){i.focus();i.select()}},0)}
function dlgRead(){if(!DLG)return;const x=$('#rg_x'),y=$('#rg_y'),o=$('#rg_ov');if(!x)return;DLG.xs=x.value;DLG.ys=y.value;DLG.ov=Math.max(0,+o.value||0);
 const a=parseSpans(DLG.xs,DLG.W),b=parseSpans(DLG.ys,DLG.H);DLG.px=a.sp||null;DLG.py=b.sp||null;
 $('#rg_xi').textContent=a.err||a.txt;$('#rg_xi').style.color=a.err?'#c0392b':'#555';$('#rg_yi').textContent=b.err||b.txt;$('#rg_yi').style.color=b.err?'#c0392b':'#555'}
function dlgOk(){dlgRead();if(!DLG)return;if(!DLG.px||!DLG.py){C.say('Abstände prüfen: '+($('#rg_xi').textContent||''));return}
 const g=makeGrid(DLG.o,DLG.px,DLG.py,DLG.ov);dlgClose(true);C.commit();C.fitPlan();C.renderPlan();
 C.say('Achsraster '+axName(g,'x',0)+'–'+axName(g,'x',g.xs.length)+' / '+axName(g,'y',0)+'–'+axName(g,'y',g.ys.length)+' gesetzt. Gilt für alle Geschosse; Wände und Stützen fangen an Achsen und Schnittpunkten. Masszahl anklicken ändert einen Abstand.')}
function dlgClose(){DLG=null;const d=$('#rgdlg');if(d)d.remove();C.renderPlan()}
H.start.push(()=>{$('#topt').addEventListener('click',e=>{const b=e.target.closest('[data-rgm]');if(!b)return;MODE=b.dataset.rgm;R=null;C.toolOpt();C.renderPlan()})});
function rectDone(a,b){R=null;C.drawPts=[];const x0=Math.min(a[0],b[0]),y0=Math.min(a[1],b[1]),W=Math.abs(b[0]-a[0]),Hh=Math.abs(b[1]-a[1]);
 if(W<.3||Hh<.3){C.say('Rechteck zu klein: über das ganze Gebäude aufziehen (oder Befehl «Raster 5×4.20 / 3×5.00»).');C.renderPlan();return}
 DLG={o:[x0,y0],W,H:Hh,xs:suggest(W),ys:suggest(Hh),ov:1.5};dlgShow();C.renderPlan();C.say('Abstände eingeben und «Raster erstellen» (Enter).')}
const onAxisTool=()=>C.tool==='achse'&&MODE==='raster'&&C.viewMode==='plan';
H.down.unshift((e,p)=>{if(C.viewMode!=='plan'||e.button!==0)return false;
 const sp=e.target.closest&&e.target.closest('[data-rgspan]');if(sp){spanEdit(sp);return true}
 if(onAxisTool()){if(DLG)return true;const q=snapAt(p);if(!R){R={a:q,b:q,down:{x:e.clientX,y:e.clientY}};C.drawPts=[q]}else rectDone(R.a,q);C.renderPlan();return true}
 if(C.tool==='sel'&&!e.shiftKey){const id=C.hitId&&C.hitId(e);const ax=id&&axes().find(a=>a.id===id&&a.rg);if(ax){const g=gOf(ax.rg);if(g){DRAG={g,ax,k:ax.k,i:ax.i,p0:p,sp0:[...(ax.k==='x'?g.xs:g.ys)],o0:[...g.o],moved:false,id};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}}}
 return false});
H.move.unshift((e,p)=>{if(C.viewMode!=='plan')return false;
 if(DRAG){const d=DRAG,j=d.k==='x'?0:1;let v=p[j]-d.p0[j];const s=C.snapPoint(p,{ends:true,faces:true});if(s&&s.kind==='pt')v=s.p[j]-d.p0[j];else{const g0=C.gs()<.05?.05:C.gs();v=Math.round(v/g0)*g0}
  if(!d.moved&&Math.abs(v)*C.pv.s<4)return true;d.moved=true;move1(d,v);sync(d.g);C.renderPlan();C.say('Achse '+d.ax.name+': '+(v>=0?'+':'')+f2(v)+' m');return true}
 if(onAxisTool()){C.cursor=p;const q=snapAt(p);if(R)R.b=q;C.preview=null;C.renderPlan();return true}
 return false});
H.up.unshift((e,p)=>{if(C.viewMode!=='plan')return false;
 if(DRAG){const d=DRAG;DRAG=null;if(d.moved){C.commit();C.select(d.id);C.say('Achse '+d.ax.name+' verschoben. Abstände: '+fmtSpans(d.k==='x'?d.g.xs:d.g.ys)+'.')}else C.select(d.id);return true}
 if(onAxisTool()&&R&&R.down&&Math.hypot(e.clientX-R.down.x,e.clientY-R.down.y)>8){rectDone(R.a,snapAt(p));return true}
 if(onAxisTool()&&R)R.down=null;return false});
// eine Achse verschieben: Abstand davor und danach ändern sich, die übrigen Achsen bleiben
function move1(d,v){const g=d.g,sp=[...d.sp0],i=d.i,n=sp.length,j=d.k==='x'?0:1,o=[...d.o0];const mn=.1;
 if(i===0){v=Math.min(v,sp[0]-mn);o[j]=d.o0[j]+v;sp[0]=sp[0]-v}
 else if(i===n){v=Math.max(v,-(sp[n-1]-mn));sp[n-1]=sp[n-1]+v}
 else{v=Math.max(-(sp[i-1]-mn),Math.min(sp[i]-mn,v));sp[i-1]+=v;sp[i]-=v}
 g.o=o.map(r3);if(d.k==='x')g.xs=sp.map(r3);else g.ys=sp.map(r3)}
H.keys.unshift((e,k)=>{if(k==='escape'){if(DLG){dlgClose();return true}if(R){R=null;C.drawPts=[];C.renderPlan();return true}if(DRAG){const d=DRAG;DRAG=null;d.g.o=d.o0;if(d.k==='x')d.g.xs=d.sp0;else d.g.ys=d.sp0;sync(d.g);C.renderPlan();return true}}return false});
H.refresh.push(()=>{if(C.tool!=='achse'&&(R||DLG)){R=null;if(DLG)dlgClose()}});

/* ---------- Abstand in der Masskette ändern ---------- */
function spanEdit(el){const [gid,k,i]=el.dataset.rgspan.split(':'),g=gOf(gid);if(!g)return;const sp=k==='x'?g.xs:g.ys;
 let inp=$('#rgin');if(!inp){inp=document.createElement('input');inp.id='rgin';inp.style.cssText='position:absolute;z-index:6;width:74px;border:2px solid var(--akzent);border-radius:6px;padding:3px 5px;font-size:13px;text-align:center';$('#plan').appendChild(inp);
  const done=ok=>{const t=inp.dataset.t;inp.style.display='none';inp.dataset.t='';if(!ok||!t)return;const [g2,k2,i2]=t.split(':'),G=gOf(g2);if(!G)return;const v=C.numv?C.numv(inp.value):parseFloat(String(inp.value).replace(',','.'));
   if(!(v>=.1)){C.say('Achsabstand mindestens 0.10 m.');return}(k2==='x'?G.xs:G.ys)[+i2]=r3(v);sync(G);C.commit();C.say('Achsabstand '+(k2==='x'?axName(G,'x',+i2)+'–'+axName(G,'x',+i2+1):axName(G,'y',+i2)+'–'+axName(G,'y',+i2+1))+' = '+f2(v)+' m. Die folgenden Achsen sind mitgewandert.')};
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();done(true)}else if(e.key==='Escape'){e.preventDefault();done(false)}});
  inp.addEventListener('blur',()=>{if(inp.style.display!=='none')done(true)})}
 const r=$('#plan').getBoundingClientRect(),b=el.getBoundingClientRect();inp.dataset.t=el.dataset.rgspan;inp.style.left=(b.left-r.left+b.width/2-40)+'px';inp.style.top=(b.top-r.top+b.height/2-14)+'px';inp.style.display='block';inp.value=f2(sp[+i]);
 setTimeout(()=>{inp.focus();inp.select()},0)}

/* ---------- Zeichnen im Grundriss: Masskette der Achsabstände, Vorschau ---------- */
function chain(P,vals,keyOf,hl){// P: Punkte am Bildschirm entlang einer Linie, vals: Abstände in m
 const T=C.T,lw=C.lw,fs=Math.max(9,T(2.5)),v=nrm(sub(P[P.length-1],P[0])),nn=[v[1],-v[0]],tk=Math.max(3,T(1.2));let o='';
 o+=`<line x1="${f1(P[0][0])}" y1="${f1(P[0][1])}" x2="${f1(P[P.length-1][0])}" y2="${f1(P[P.length-1][1])}" stroke="#111" stroke-width="${lw(.18)}" pointer-events="none"/>`;
 for(const p of P){const a=add(p,mul(add(v,nn),tk*.7)),b=sub(p,mul(add(v,nn),tk*.7));o+=`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#111" stroke-width="${lw(.35)}" pointer-events="none"/>`}
 let ang=Math.atan2(v[1],v[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;const up=[Math.sin(ang*Math.PI/180),-Math.cos(ang*Math.PI/180)];
 vals.forEach((d,i)=>{const m=mul(add(P[i],P[i+1]),.5),q=add(m,mul(up,T(1))),w=fs*2.6,on=hl&&hl(i);
  o+=`<g data-rgspan="${keyOf(i)}" style="cursor:text" transform="rotate(${ang.toFixed(1)} ${f1(q[0])} ${f1(q[1])})"><rect x="${f1(q[0]-w/2)}" y="${f1(q[1]-fs*1.05)}" width="${f1(w)}" height="${f1(fs*1.35)}" fill="${on?'#e8f2ff':'rgba(255,255,255,0)'}" rx="2"/>`+
   `<text x="${f1(q[0])}" y="${f1(q[1])}" font-size="${f1(fs)}" text-anchor="middle" font-family="${C.FONT}" fill="${on?BLAU:'#111'}">${C.fmD(d)}</text></g>`});
 return o}
function gridSvg(g,prev){const X=pos(g.o[0],g.xs),Y=pos(g.o[1],g.ys),ov=g.ov??1.5,W=C.W2S,T=C.T,on=!prev&&axes().some(a=>a.rg===g.id&&(C.sel===a.id||C.hl.has(a.id)));let o='';
 const out=2*Math.max(7,T(4))+T(4);// Masskette ausserhalb der Achskreise: frei von den Massketten der Wände
 const yb=W([0,Y[0]-ov])[1]+out,xl=W([X[0]-ov,0])[0]-out;
 if(prev){const da=`stroke-dasharray="${T(8)} ${T(1.5)} ${T(1)} ${T(1.5)}"`;
  for(const x of X){const a=W([x,Y[0]-ov]),b=W([x,Y[Y.length-1]+ov]);o+=`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${BLAU}" stroke-width="1" ${da}/>`}
  for(const y of Y){const a=W([X[0]-ov,y]),b=W([X[X.length-1]+ov,y]);o+=`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${BLAU}" stroke-width="1" ${da}/>`}}
 if(X.length>1)o+=chain(X.map(x=>[W([x,0])[0],yb]),g.xs,i=>g.id+':x:'+i,()=>on);
 if(Y.length>1)o+=chain(Y.map(y=>[xl,W([0,y])[1]]),g.ys,i=>g.id+':y:'+i,()=>on);
 return prev?`<g class="hint" pointer-events="none">${o}</g>`:`<g data-raster="${g.id}">${o}</g>`}
H.planDraw.push(lv=>{if(!C.M)return'';let o='';if(reconcile()){C.save()}
 for(const g of grids())o+=gridSvg(g);
 if(onAxisTool()&&R&&R.b){const a=C.W2S(R.a),b=C.W2S(R.b);o+=`<rect class="hint" pointer-events="none" x="${f1(Math.min(a[0],b[0]))}" y="${f1(Math.min(a[1],b[1]))}" width="${f1(Math.abs(b[0]-a[0]))}" height="${f1(Math.abs(b[1]-a[1]))}" fill="rgba(10,132,255,.06)" stroke="${BLAU}" stroke-width="1.3" stroke-dasharray="6 3"/>`+
  `<text class="hint" pointer-events="none" x="${f1(Math.max(a[0],b[0])+6)}" y="${f1(Math.min(a[1],b[1])-6)}" font-size="12" fill="${BLAU}" font-family="${C.FONT}">${f2(Math.abs(R.b[0]-R.a[0]))} × ${f2(Math.abs(R.b[1]-R.a[1]))} m</text>`}
 if(DLG&&DLG.px&&DLG.py)o+=gridSvg({id:'prev',o:DLG.o,xs:DLG.px,ys:DLG.py,ov:DLG.ov},true);
 return o});

/* ---------- Schnitt und Fassade: senkrechte Achslinien mit Kreis ---------- */
H.elevDraw.push(D=>{if(!D||!D.E||!axes().length)return'';const E=D.E,U=q=>dot(sub(q,E.O),E.u),Dp=q=>dot(sub(q,E.O),E.v),W=C.W2S,T=C.T,seen=[],L=[];
 for(const a of axes()){const d=sub(a.b,a.a),u=nrm(d);let uu=null;
  if(E.cut){const den=cr(d,E.u);if(Math.abs(cr(u,E.u))<.3)continue;const t=cr(sub(E.O,a.a),E.u)/den;if(t<-.01||t>1.01)continue;uu=U(add(a.a,mul(d,t)))}// Schnittpunkt mit der Schnittlinie
  else{if(Math.abs(dot(u,E.u))>.3)continue;uu=U(add(a.a,mul(d,.5)))}
  if(seen.some(s=>Math.abs(s-uu)<.01))continue;seen.push(uu);L.push({u:uu,n:a.name,id:a.id})}
 if(!L.length)return'';
 let zb=1e9;for(const i of D.items.concat(D.cuts))if(i.z0!==undefined)zb=Math.min(zb,i.z0);if(!isFinite(zb))zb=0;zb-=.6;const zt=(D.zTop||8)+.75,r=Math.max(7,T(4)),fs=Math.max(9,T(3.5));
 let o='<g data-rasterelev="1" pointer-events="none">';L.sort((p,q)=>p.u-q.u);
 for(const x of L){const A=W([x.u,zb]),B=W([x.u,zt]);
  o+=`<line x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="#333" stroke-width="${C.lw(.18)}" stroke-dasharray="${T(8)} ${T(1.5)} ${T(1)} ${T(1.5)}"/>`+
   `<circle cx="${f1(B[0])}" cy="${f1(B[1]-r)}" r="${f1(r)}" fill="#fff" stroke="#333" stroke-width="${C.lw(.25)}"/><text x="${f1(B[0])}" y="${f1(B[1]-r+fs*.36)}" text-anchor="middle" font-size="${f1(fs)}" font-family="${C.FONT}" fill="#333">${esc(x.n)}</text>`}
 // Achsabstände über dem Gebäude
 if(L.length>1){const y=W([0,(D.zTop||8)+.3])[1];const P=L.map(x=>[W([x.u,0])[0],y]);
  o+=chain(P,L.slice(1).map((x,i)=>Math.abs(x.u-L[i].u)),()=>'',null).replace(/data-rgspan="[^"]*"/g,'').replace(/cursor:text/g,'')}
 return o+'</g>'});

/* ---------- Eigenschaften einer Rasterachse ---------- */
H.props.unshift((el,id)=>{if(!el||!id||!el.rg)return;const g=gOf(el.rg);if(!g)return;
 const nx=axName(g,'x',0)+'–'+axName(g,'x',g.xs.length),ny=axName(g,'y',0)+'–'+axName(g,'y',g.ys.length);
 return `<p class="ttl">Achse ${esc(el.name)}</p><p class="sub">Achsraster ${nx} / ${ny} · gilt für alle Geschosse, im Schnitt sichtbar, fangbar. Achse ziehen verschiebt nur diese Achse.</p>`+
  C.row('Name',`<input data-rgp="name" value="${esc(el.name)}">`)+
  C.row('Abstände '+nx,`<input data-rgp="xs" value="${esc(fmtSpans(g.xs))}" title="z. B. 5×4.20 oder 3.60 4.20 4.20">`)+
  C.row('Abstände '+ny,`<input data-rgp="ys" value="${esc(fmtSpans(g.ys))}">`)+
  C.row('Überstand [m]',`<input data-rgp="ov" type="number" step="0.1" value="${f2(g.ov??1.5)}">`)+
  `<p class="sub">Gesamt ${f2(g.xs.reduce((a,b)=>a+b,0))} × ${f2(g.ys.reduce((a,b)=>a+b,0))} m · Masszahl im Plan anklicken ändert einen Abstand.</p>`+
  `<div class="btns"><button class="ib" data-rga="ax">Achse entfernen</button><button class="ib rot" data-rga="del">Ganzes Raster löschen</button></div>`});
H.start.push(()=>{const P=$('#props');
 P.addEventListener('change',e=>{const k=e.target.dataset.rgp;if(!k)return;const el=C.sel&&axes().find(a=>a.id===C.sel);const g=el&&gOf(el.rg);if(!g)return;
  if(k==='name'){const v=e.target.value.trim();if(v){el.name=v;el.own=1}}
  else if(k==='ov'){g.ov=Math.max(0,+e.target.value||0)}
  else{const tot=(k==='xs'?g.xs:g.ys).reduce((a,b)=>a+b,0),r=parseSpans(e.target.value,tot);if(r.err){C.say(r.err);return}if(k==='xs')g.xs=r.sp;else g.ys=r.sp}
  sync(g);C.commit();C.select(el.id)});
 P.addEventListener('click',e=>{const b=e.target.closest('[data-rga]');if(!b)return;const el=C.sel&&axes().find(a=>a.id===C.sel);const g=el&&gOf(el.rg);if(!g)return;
  if(b.dataset.rga==='del'){C.M.axes=axes().filter(a=>a.rg!==g.id);C.M.raster=grids().filter(x=>x!==g);C.sel=null;C.commit();C.say('Achsraster gelöscht.');return}
  const sp=el.k==='x'?g.xs:g.ys,i=el.i,j=el.k==='x'?0:1;if(sp.length<1){C.say('Ein Raster braucht in jeder Richtung mindestens zwei Achsen.');return}
  if(i===0){g.o[j]=r3(g.o[j]+sp[0]);sp.splice(0,1)}else if(i===sp.length)sp.splice(i-1,1);else{sp[i-1]=r3(sp[i-1]+sp[i]);sp.splice(i,1)}
  C.M.axes=axes().filter(a=>a!==el);axes().filter(a=>a.rg===g.id&&a.k===el.k&&a.i>i).forEach(a=>a.i--);sync(g);C.sel=null;C.commit();C.say('Achse '+el.name+' entfernt; die Abstände daneben sind zusammengefasst.')})});

/* ---------- Befehlszeile ---------- */
H.commands.push(s=>{let m;
 if((m=s.match(/^(?:achs)?raster\s+(.+?)\s*\/\s*(.+)$/))){const e=C.extents(C.M.cur)||[0,0,10,8],a=parseSpans(m[1],e[2]-e[0]),b=parseSpans(m[2],e[3]-e[1]);if(a.err||b.err)return a.err||b.err;
  const g=makeGrid([r3(e[0]),r3(e[1])],a.sp,b.sp,1.5);C.commit();if(C.viewMode==='plan'){C.fitPlan();C.renderPlan()}return'Achsraster gesetzt: '+a.txt+' / '+b.txt+', beginnend an der Gebäudeecke. Gilt für alle Geschosse.'}
 if(/^(achs)?raster (löschen|entfernen)$/.test(s)){const n=grids().length;C.M.axes=axes().filter(a=>!a.rg);C.M.raster=[];C.commit();return n+' Achsraster gelöscht.'}});

Object.assign(C,{rasterMod:{parseSpans,fmtSpans,makeGrid,sync,reconcile}});
