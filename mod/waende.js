// mod:waende – Vieleck- und L-Räume, Zauberstab für beliebige Flächen, Bogenwände, Stösse nach Schichtpriorität
// Kern: addRoom (Ecken bei beliebigem Winkel), joints (Bogen-Gehrung, Kreuz-Stoss), wallPieces (Kreuz-Stoss je Schicht).
const C=window.CAD;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const $=s=>document.querySelector(s);

/* ---------- Zustand ---------- */
let RF='rect';          // Raumform: rect | poly | L
let PTS=[],CUR=null;    // gesetzte Punkte, Cursor (gerastet)
let ARC=[];             // Bogenwand: Anfang, Ende
const busy=()=>PTS.length>0;

/* ---------- Werkzeug Bogenwand ---------- */
C.TOOLS.push(['bogen','Bogenwand','O','<path d="M4 19a9.5 9.5 0 0 1 16 0"/><path d="M7.5 19a6 6 0 0 1 9 0" opacity=".5"/>']);
C.toolsUI();

/* ---------- Hilfe-Zeile ---------- */
function tip(t){const h=$('#hint');if(!h)return;h.textContent=t;h.style.opacity=1;clearTimeout(tip.tm);tip.tm=setTimeout(()=>{h.style.opacity=0},9000)}
function hintW(){
 if(C.tool==='room'&&RF==='poly')tip(PTS.length?PTS.length+' Ecken · nächste Ecke klicken · Länge tippen + Enter · Doppelklick, Enter oder erste Ecke = Raum schliessen · Rücktaste = letzte Ecke weg':'Erste Ecke des Raums anklicken (Nettomass innen) · Alt = freier Winkel');
 else if(C.tool==='room'&&RF==='L')tip(PTS.length===0?'L-Raum: erste Ecke des umschliessenden Rechtecks anklicken':PTS.length===1?'Gegenüberliegende Ecke anklicken':'Innere Ecke des L anklicken – das Stück zur nächsten Rechteckecke fällt weg');
 else if(C.tool==='bogen')tip(ARC.length===0?'Bogenwand: Anfang anklicken (Wandachse)':ARC.length===1?'Ende anklicken':'Punkt auf dem Bogen anklicken oder Stich in m tippen + Enter');
}

/* ---------- Optionen links ---------- */
C.HOOKS.toolOpt.push(t=>{
 if((t==='room'&&RF!=='rect')||t==='bogen')setTimeout(hintW,0);
 if(t==='room')return '<h4>Raumform</h4><div class="seg" id="wa_rf">'+[['rect','Rechteck'],['poly','Vieleck'],['L','L-Form']].map(([k,n])=>`<button data-rf="${k}" class="${RF===k?'on':''}">${n}</button>`).join('')+'</div><p class="sub">Doppelklick in eine umschlossene Fläche = Raum automatisch, auch schräg und mit Ecken.</p>';
 if(t==='bogen')return '<h4>Wandtyp</h4>'+Object.entries(C.WT).map(([k,x])=>`<button class="tpl ${k===C.wtype?'on':''}" data-wt="${k}">${x.kurz}<small>${x.name}</small></button>`).join('')+'<p class="sub">Anfang, Ende, dann Punkt auf dem Bogen. Fenster und Türen setzt du wie gewohnt hinein: die Wand bekommt dort ein gerades Stück.</p>';
});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rf]');if(!b||!b.closest('#topt'))return;RF=b.dataset.rf;PTS=[];C.toolOpt();hintW();C.renderPlan()},true);

/* ---------- Raster für Raumecken ---------- */
function rsnap(p,e){const s=C.snapPoint(p,{faces:true});let q=s.p;
 if(PTS.length&&!(e&&e.altKey)&&!s.kind){const a=PTS[PTS.length-1],d=sub(q,a),an=Math.atan2(d[1],d[0]),st=Math.PI/4,r=Math.round(an/st)*st;
  if(Math.abs(an-r)<.12){const g=C.gs(),L=Math.round(len(d)/g)*g;q=add(a,[Math.cos(r)*L,Math.sin(r)*L])}}
 return q}
const lPoly=(A,B,Q)=>{const x0=Math.min(A[0],B[0]),x1=Math.max(A[0],B[0]),y0=Math.min(A[1],B[1]),y1=Math.max(A[1],B[1]);
 if(!(Q[0]>x0+.3&&Q[0]<x1-.3&&Q[1]>y0+.3&&Q[1]<y1-.3))return null;const cx=Q[0]-x0<x1-Q[0]?x0:x1,cy=Q[1]-y0<y1-Q[1]?y0:y1;
 const R=[Math.min(cx,Q[0]),Math.min(cy,Q[1]),Math.max(cx,Q[0]),Math.max(cy,Q[1])];const o=C.orthoDiff([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],R);return o[0]||null};
const segX=(a,b,c,d)=>{const r=sub(b,a),s=sub(d,c),den=cr(r,s);if(Math.abs(den)<1e-12)return false;const t=cr(sub(c,a),s)/den,u=cr(sub(c,a),r)/den;return t>1e-6&&t<1-1e-6&&u>1e-6&&u<1-1e-6};
function cleanPoly(ps){let q=ps.filter((p,i)=>len(sub(p,ps[(i+1)%ps.length]))>.005);
 for(let ch=true;ch&&q.length>2;){ch=false;for(let i=0;i<q.length;i++){const a=q[(i-1+q.length)%q.length],b=q[i],c=q[(i+1)%q.length];
  const u=sub(b,a),v=sub(c,b);if(Math.abs(cr(nrm(u),nrm(v)))<1e-4||len(sub(a,c))<.005){q.splice(i,1);ch=true;break}}}
 return q}
function makeRoom(poly){
 poly=cleanPoly(poly);if(poly.length<3){C.say('Ein Raum braucht mindestens drei Ecken.');return null}
 const N=poly.length;for(let i=0;i<N;i++)for(let j=i+2;j<N;j++){if(i===0&&j===N-1)continue;if(segX(poly[i],poly[(i+1)%N],poly[j],poly[(j+1)%N])){C.say('Die Seiten des Raums kreuzen sich – so geht es nicht.');return null}}
 if(Math.abs(C.polyArea(poly))<.5){C.say('Der Raum ist zu klein.');return null}
 const r=C.addRoom(C.M.cur,poly,null,'Wohnen',C.rtype);PTS=[];CUR=null;
 if(!r){C.say('Raum konnte nicht angelegt werden.');return null}
 C.commit();C.select(r.id);C.say('Raum '+r.name+' angelegt: '+C.fm(Math.abs(C.polyArea(r.poly)))+' m² (SIA 416, Nettomass). Die Wand rundherum ist gezeichnet.');hintW();return r}

/* ---------- Zauberstab: Fläche zwischen beliebigen Wänden ---------- */
function faceSegs(lv){C.joints();const S=[];
 for(const w of C.M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id),E=C.J.get(w.id),n=I.ly.length;
  const A0=C.pt(I,E[0].lay[0][0],I.d[0]),B0=C.pt(I,E[1].lay[0][0],I.d[0]),A1=C.pt(I,E[0].lay[n-1][1],I.d[n]),B1=C.pt(I,E[1].lay[n-1][1],I.d[n]);
  S.push([A0,B0],[A1,B1],[A0,A1],[B0,B1])}
 return S}
function faceAt(lv,p){const S=faceSegs(lv),V=[],vid=q=>{for(let i=0;i<V.length;i++)if(Math.abs(V[i][0]-q[0])<2e-4&&Math.abs(V[i][1]-q[1])<2e-4)return i;V.push(q);return V.length-1};
 const ts=S.map(()=>[0,1]);
 for(let i=0;i<S.length;i++){const [a,b]=S[i],r=sub(b,a),L2=dot(r,r);if(L2<1e-10)continue;
  for(let j=0;j<S.length;j++){if(i===j)continue;const [c,d]=S[j],s=sub(d,c),den=cr(r,s);
   if(Math.abs(den)>1e-12){const t=cr(sub(c,a),s)/den,u=cr(sub(c,a),r)/den;if(t>-1e-7&&t<1+1e-7&&u>-1e-7&&u<1+1e-7)ts[i].push(Math.min(1,Math.max(0,t)))}
   for(const q of [c,d]){const t=dot(sub(q,a),r)/L2;if(t>0&&t<1&&Math.abs(cr(r,sub(q,a)))/Math.sqrt(L2)<2e-4)ts[i].push(t)}}}
 const adj=new Map(),ek=new Set();const link=(x,y)=>{if(x===y)return;const k=x<y?x+'_'+y:y+'_'+x;if(ek.has(k))return;ek.add(k);(adj.get(x)||adj.set(x,[]).get(x)).push(y);(adj.get(y)||adj.set(y,[]).get(y)).push(x)};
 S.forEach(([a,b],i)=>{const t=[...new Set(ts[i])].sort((x,y)=>x-y);let prev=null;for(const q of t){const v=vid(add(a,mul(sub(b,a),q)));if(prev!==null)link(prev,v);prev=v}});
 const ang=(x,y)=>Math.atan2(V[y][1]-V[x][1],V[y][0]-V[x][0]);for(const [x,l] of adj)l.sort((y,z)=>ang(x,y)-ang(x,z));
 // Strahl nach rechts (leicht schräg), Treffer der Reihe nach
 const dir=[1,0.0123],hits=[];for(const k of ek){const [x,y]=k.split('_').map(Number),a=V[x],b=V[y],s=sub(b,a),den=cr(dir,s);if(Math.abs(den)<1e-12)continue;const t=cr(sub(a,p),s)/den,u=cr(sub(a,p),dir)/den;if(t>1e-6&&t<60&&u>=0&&u<=1)hits.push([t,x,y])}
 hits.sort((a,b)=>a[0]-b[0]);
 for(const [,x,y] of hits){let u=x,v=y;if(cr(sub(V[v],V[u]),sub(p,V[u]))<0)[u,v]=[v,u];
  const loop=[u],u0=u,v0=v;let ok=false;for(let k=0;k<4000;k++){const l=adj.get(v),i=l.indexOf(u),w=l[(i-1+l.length)%l.length];loop.push(v);u=v;v=w;if(u===u0&&v===v0){ok=true;break}}
  if(!ok)continue;loop.pop();let poly=loop.map(i=>V[i]);
  // Stichlinien (hin und zurück) entfernen
  for(let ch=true;ch&&poly.length>2;){ch=false;for(let i=0;i<poly.length;i++){const a=poly[(i-1+poly.length)%poly.length],c=poly[(i+1)%poly.length];if(len(sub(a,c))<1e-6){poly.splice(i,1);poly.splice(i%poly.length,1);ch=true;break}}}
  poly=cleanPoly(poly);if(poly.length>=3&&C.polyArea(poly)>0&&C.inPoly(p,poly))return poly}
 return null}
function magic(p){const lv=C.M.cur;if(C.M.rooms.some(r=>r.lv===lv&&C.inPoly(p,r.poly)))return null;const poly=faceAt(lv,p);if(!poly||C.polyArea(poly)<.5||C.polyArea(poly)>2000)return null;
 return C.addRoom(lv,poly.map(q=>[+q[0].toFixed(5),+q[1].toFixed(5)]),null,'Wohnen',C.rtype)}

/* ---------- Bogenwand ---------- */
function arcGeo(S){const a=S.a,b=S.b,f=S.f,c=len(sub(b,a)),u=nrm(sub(b,a)),n=[-u[1],u[0]],m=mul(add(a,b),.5);
 const R=(c*c/4+f*f)/(2*Math.abs(f)),Z=add(m,mul(n,f-Math.sign(f)*R)),dir=f>0?-1:1,sw=4*Math.atan(2*Math.abs(f)/c),t0=Math.atan2(a[1]-Z[1],a[0]-Z[0]);
 const P=t=>add(Z,[R*Math.cos(t0+dir*t)*1,R*Math.sin(t0+dir*t)]),T=q=>{let d=(Math.atan2(q[1]-Z[1],q[0]-Z[0])-t0)*dir;d=((d%(2*Math.PI))+2*Math.PI)%(2*Math.PI);return d>sw+(2*Math.PI-sw)/2?d-2*Math.PI:d};
 return{R,Z,sw,P,T,L:R*sw}}
function arcBreaks(S){const G=arcGeo(S),mx=Math.min(6*Math.PI/180,.6/G.R),fx=(S.fix||[]).map(x=>{const h=Math.asin(Math.min(1,x.ch/2/G.R));return[Math.max(0,x.t-h),Math.min(G.sw,x.t+h)]}).sort((a,b)=>a[0]-b[0]);
 const br=[0],fixed=[];let cur=0;const fill=to=>{const n=Math.max(1,Math.ceil((to-cur)/mx-1e-9));for(let k=1;k<=n;k++)br.push(cur+(to-cur)*k/n);cur=to};
 for(const [s,e] of fx){if(s<cur+.01)continue;if(s-cur>1e-4)fill(s);fixed.push(br.length-1);br.push(e);cur=e}
 if(G.sw-cur>1e-4)fill(G.sw);return{G,br,fixed}}
function arcBuild(S,lv,type,keep={}){const {G,br}=arcBreaks(S),id=S.id,out=[];
 for(let k=0;k<br.length-1;k++){const a=G.P(br[k]),b=G.P(br[k+1]);const w={id:C.nid('W'),lv,a:k===0?[...S.a]:a,b:k===br.length-2?[...S.b]:b,type,bg:id,arc:{a:S.a,b:S.b,f:S.f,fix:S.fix||[]}};Object.assign(w,keep);C.M.walls.push(w);out.push(w)}
 return out}
// Zeichnen: die Stücke sind Sehnen, auf dem Plan ist der Bogen rund (Christian 22.12.2026: «jede Linie exakt, nie gezackt»).
// rund(w) → {poly(p), kante(a,b), G} oder null. Stücke mit Fenster/Tür bleiben gerade. kante: Punkte a…b auf dem Kreis um das Zentrum.
function kreis(G,a,b){const va=sub(a,G.Z),vb=sub(b,G.Z),ra=len(va),rb=len(vb),wa=Math.atan2(va[1],va[0]);let d=Math.atan2(vb[1],vb[0])-wa;d=Math.atan2(Math.sin(d),Math.cos(d));
 const n=Math.max(1,Math.ceil(Math.abs(d)/Math.min(Math.PI/180,Math.sqrt(8e-4/Math.max(ra,.1))))),o=[a];for(let i=1;i<n;i++){const t=wa+d*i/n,r=ra+(rb-ra)*i/n;o.push([G.Z[0]+r*Math.cos(t),G.Z[1]+r*Math.sin(t)])}o.push(b);return o}
function rund(w){if(!w||!w.bg||!w.arc||C.M.open.some(o=>o.wall===w.id))return null;const G=arcGeo(w.arc),am=p=>Math.abs(len(sub(p,G.Z))-G.R)<.002;if(!am(w.a)||!am(w.b))return null;
 const kante=(a,b)=>kreis(G,a,b);const strahlen=(p,st)=>{const T=p.map(G.T),t0=Math.min(...T),t1=Math.max(...T),r=p.map(q=>len(sub(q,G.Z))),ri=(r[0]+r[1])/2,ra=(r[2]+r[3])/2,dt=st/((ri+ra)/2),o=[];
  for(let k=Math.ceil(t0/dt-1e-6);k*dt<t1-1e-6;k++){const v=nrm(sub(G.P(k*dt),G.Z));o.push([add(G.Z,mul(v,ri)),add(G.Z,mul(v,ra))])}return o};
 return{G,kante,strahlen,poly:p=>p.length===4?kante(p[0],p[1]).concat(kante(p[2],p[3])):p}}
// Raumfläche: Kanten entlang einer Bogenwand ebenso rund
function rundPoly(lv,poly){const B=C.M.walls.filter(w=>w.lv===lv&&w.bg).map(w=>({w,r:rund(w)})).filter(x=>x.r);if(!B.length)return poly;const o=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];let hit=null;const m=mul(add(a,b),.5);
  for(const {w,r} of B){const I=C.infC.get(w.id)||C.info(w),v=sub(m,I.a),s=dot(v,I.u),q=Math.abs(cr(I.u,v));if(s<0||s>I.L||q>I.T/2+.01||Math.abs(cr(I.u,nrm(sub(b,a))))>.01)continue;
   if(len(sub(b,a))<I.L+I.T*.2){hit=r;break}}
  const k=hit?hit.kante(a,b):[a,b];k.pop();o.push(...k)}return o}
function arcOf(w){return w&&w.bg?C.M.walls.filter(x=>x.bg===w.bg):[]}
function arcRebuild(w,S){const segs=arcOf(w);if(!segs.length)return null;C.joints();const G0=arcGeo({...segs[0].arc,id:w.bg});
 const ops=C.M.open.filter(o=>segs.some(s=>s.id===o.wall)).map(o=>{const s=segs.find(x=>x.id===o.wall),I=C.infC.get(s.id);return{o,t:G0.T(C.pt(I,o.t,0))}});
 const keep={};for(const k of ['ph','ab','var','h'])if(segs[0][k]!==undefined)keep[k]=segs[0][k];
 if(segs.some(x=>x.id===C.sel))C.sel=null;C.M.walls=C.M.walls.filter(x=>x.bg!==w.bg);const sp={...segs[0].arc,...S,id:w.bg},G1=arcGeo(sp);
 // Öffnungen halten ihren Winkelanteil
 if(sp.f!==segs[0].arc.f){ops.forEach(x=>{x.t=x.t/G0.sw*G1.sw});sp.fix=(sp.fix||[]).map(x=>({...x,t:x.t/G0.sw*G1.sw}))}
 sp.fix=(sp.fix||[]).filter(x=>ops.some(y=>Math.abs(y.t-x.t)<1e-3)||x.neu).map(x=>({t:x.t,ch:x.ch}));
 const nw=arcBuild(sp,segs[0].lv,S.type||segs[0].type,keep);C.joints();
 for(const x of ops){const q=G1.P(x.t);let best=null,bd=1e9;for(const s of nw){const I=C.infC.get(s.id),al=dot(sub(q,I.a),I.u),d=Math.abs(cr(I.u,sub(q,I.a)))+(al<0?-al:al>I.L?al-I.L:0);if(d<bd){bd=d;best=[s,Math.max(0,Math.min(I.L,al))]}}
  if(best){x.o.wall=best[0].id;x.o.t=best[1]}}
 return nw}
function makeArc(a,b,f){if(Math.abs(f)<.02){C.addWall(C.M.cur,a,b,C.wtype);C.commit();return}
 const c=len(sub(b,a));if(Math.abs(f)>c*2){C.say('Der Stich ist zu gross.');return}
 const id='BG'+Date.now().toString(36)+Math.floor(Math.random()*1e3);const w=arcBuild({id,a,b,f,fix:[]},C.M.cur,C.wtype);C.commit();
 const G=arcGeo({a,b,f});C.say('Bogenwand gesetzt: Radius '+C.fm(G.R)+' m, Bogenlänge '+C.fm(G.L)+' m, Stich '+C.fm(Math.abs(f))+' m.');C.select(w[0].id)}
// Fenster/Tür in Bogenwand: dort ein gerades Stück in Öffnungsbreite
function arcOpening(p){const h=C.wallAt(p,.1);if(!h||!h.w.bg)return false;const w=h.w;
 const tl=C.tool==='fenster'?C.FTPL.find(t=>t.id===C.ftpl):C.tuerRoh(w,C.TTPL.find(t=>t.id===C.ttpl))/* mod:leibung */;if(!tl)return false;
 C.joints();const [lo,hi]=C.clear(w);if(hi-lo>=tl.w+.1)return false;
 const G=arcGeo(w.arc),t=G.T(p),ch=tl.w+.24;
 if(G.L<ch+.1){C.say('Die Bogenwand ist zu kurz für '+tl.name+'.');return true}
 const h2=Math.asin(Math.min(1,ch/2/G.R)),tc=Math.max(h2,Math.min(G.sw-h2,t));
 if((w.arc.fix||[]).some(x=>Math.abs(x.t-tc)<h2+Math.asin(Math.min(1,x.ch/2/G.R)))){C.say('Hier sitzt schon eine Öffnung.');return true}
 const fix=(w.arc.fix||[]).map(x=>({...x,neu:true})).concat([{t:tc,ch,neu:true}]);C.preview=null;const nw=arcRebuild(w,{fix});
 const q=G.P(tc);let seg=null;for(const s of nw){const I=C.infC.get(s.id);if(Math.abs(I.L-(2*G.R*Math.sin(h2)))<.002&&len(sub(add(I.a,mul(I.u,I.L/2)),q))<.05+G.R*(1-Math.cos(h2))){seg=s;break}}
 if(!seg){C.commit();C.say('Öffnung ging nicht.');return true}
 const I=C.infC.get(seg.id),r=C.placeOpening(seg,C.tool,tl.id,I.L/2,C.tool==='tuer'?{hinge:C.doorHinge}:{});
 if(r.err){C.commit();C.say(r.err);return true}
 C.commit();C.select(r.o.id);C.say(tl.name+' in die Bogenwand gesetzt (gerades Stück '+C.fm(I.L)+' m).');return true}

/* ---------- Ereignisse ---------- */
C.HOOKS.down.push((e,p)=>{
 if(e.button!==undefined&&e.button!==0)return false;
 if(C.tool==='room'&&RF!=='rect'&&!C.roomFix){const q=rsnap(p,e);
  if(RF==='poly'){const tol=12/C.pv.s;if(PTS.length>=3&&len(sub(q,PTS[0]))<tol){makeRoom(PTS);C.renderPlan();return true}
   if(PTS.length&&len(sub(q,PTS[PTS.length-1]))<.05)return true;PTS.push(q)}
  else{if(PTS.length===1&&(Math.abs(q[0]-PTS[0][0])<.9||Math.abs(q[1]-PTS[0][1])<.9)){C.say('Das Rechteck für den L-Raum ist zu schmal.');return true}
   if(PTS.length<2)PTS.push(q);else{const L=lPoly(PTS[0],PTS[1],q);if(!L){C.say('Die innere Ecke muss im Rechteck liegen (mind. 30 cm vom Rand).');return true}makeRoom(L)}}
  hintW();C.renderPlan();return true}
 if(C.tool==='bogen'){const s=C.snapPoint(p,{ends:true,faces:false}).p;
  if(ARC.length<2){if(ARC.length&&len(sub(s,ARC[0]))<.3)return true;ARC.push(s);hintW();C.renderPlan();return true}
  const f=arcF(p);if(f===null)return true;makeArc(ARC[0],ARC[1],f);ARC=[];hintW();return true}
 if(C.tool==='fenster'||C.tool==='tuer')return arcOpening(p);
 return false});
function arcF(p){const a=ARC[0],b=ARC[1],u=nrm(sub(b,a)),n=[-u[1],u[0]],m=mul(add(a,b),.5),t=dot(sub(p,a),u),c=len(sub(b,a));
 // Punkt auf dem Bogen: Stich aus dem Kreis durch a, b, p
 const h=cr(u,sub(p,a));if(Math.abs(h)<.02)return 0;const x=t-c/2,k=(x*x+h*h-c*c/4)/(2*h),R=Math.hypot(c/2,k),f=h>0?k+R:k-R;
 return Math.abs(f)>c*2?Math.sign(f)*c*2:Math.round(f/.01)*.01}
C.HOOKS.move.push((e,p)=>{if(C.tool==='room'&&RF!=='rect'&&PTS.length)CUR=rsnap(p,e);else if(C.tool==='bogen')CUR=ARC.length?(ARC.length===2?p:C.snapPoint(p,{ends:true,faces:false}).p):null;return false});
C.HOOKS.dbl.push((e,p)=>{
 if(C.tool==='room'){
  if(RF==='poly'&&PTS.length>=3){makeRoom(PTS);C.renderPlan();return true}
  if(RF!=='rect'&&PTS.length)return true;
  C.drawPts=[];C.preview=null;const r=magic(p);
  if(r){C.commitSel(r.id);C.say('Raum '+r.name+' aus den Wänden ringsum angelegt ('+C.fm(Math.abs(C.polyArea(r.poly)))+' m²).')}else C.say('Hier ist keine geschlossene Fläche zwischen Wänden.');
  C.hint();return true}
 if(C.tool==='bogen')return true;
 return false});
C.HOOKS.keys.push((e,k)=>{
 if(C.tool==='room'&&RF!=='rect'&&PTS.length){
  if(k==='enter'){if(RF==='poly'&&PTS.length>=3)makeRoom(PTS);C.renderPlan();return true}
  if(k==='backspace'){PTS.pop();hintW();C.renderPlan();return true}
  if(RF==='poly'&&/^[0-9.,]$/.test(e.key)){const c=$('#cmd');c.focus();c.value=e.key;e.preventDefault();return true}
  if(k==='escape'){PTS=[];CUR=null;C.renderPlan();return true}}
 if(C.tool==='bogen'&&ARC.length){
  if(ARC.length===2&&/^[0-9.,-]$/.test(e.key)){const c=$('#cmd');c.focus();c.value=e.key;e.preventDefault();return true}
  if(k==='escape'){ARC=[];CUR=null;C.renderPlan();hintW();return true}}
 return false});
const NUM=/^-?[0-9]+([.,][0-9]+)?$/;
C.HOOKS.commands.push((s,q)=>{q=(q||s).trim();
 if(C.tool==='room'&&RF==='poly'&&PTS.length&&NUM.test(q)){let L=+q.replace(',','.');if(L>=20)L/=100;const a=PTS[PTS.length-1];let d=CUR?sub(CUR,a):[1,0];if(len(d)<1e-6)d=[1,0];
  const an=Math.atan2(d[1],d[0]),r=Math.round(an/(Math.PI/4))*(Math.PI/4),A=Math.abs(an-r)<.12?r:an;PTS.push(add(a,[Math.cos(A)*L,Math.sin(A)*L]));setTimeout(()=>{$('#cmd').blur();hintW()},0);C.renderPlan();
  return 'Seite '+C.fm(L)+' m gesetzt. Weiter klicken; Enter oder Doppelklick schliesst den Raum.'}
 if(C.tool==='bogen'&&ARC.length===2&&NUM.test(q)){let f=+q.replace(',','.');const side=CUR?Math.sign(cr(nrm(sub(ARC[1],ARC[0])),sub(CUR,ARC[0])))||1:1;makeArc(ARC[0],ARC[1],Math.abs(f)*side*(f<0?-1:1));ARC=[];setTimeout(()=>$('#cmd').blur(),0);return 'Bogenwand mit Stich '+C.fm(Math.abs(f))+' m gesetzt.'}
 return null});

/* ---------- Eigenschaften der Bogenwand ---------- */
C.HOOKS.refresh.push(()=>{const w=C.sel&&C.M.walls.find(x=>x.id===C.sel);const p=$('#props');if(!p||!w||!w.bg||C.viewMode==='layout')return;if(p.querySelector('#wa_bg'))return;
 const segs=arcOf(w),G=arcGeo(w.arc);const d=document.createElement('div');d.id='wa_bg';
 d.innerHTML=`<h4 style="margin-top:12px">Bogenwand</h4><p class="sub">Radius ${C.fm(G.R)} m · Bogenlänge ${C.fm(G.L)} m · ${segs.length} Stücke</p>`+
  `<label class="row"><span>Stich cm</span><input id="wa_bgf" type="number" step="1" value="${Math.round(Math.abs(w.arc.f)*100)}"></label>`+
  `<button class="ib" id="wa_bgdel">Ganze Bogenwand löschen</button>`;
 p.appendChild(d);
 d.querySelector('#wa_bgf').addEventListener('change',ev=>{ev.stopPropagation();let v=+String(ev.target.value).replace(',','.')/100;if(!(v>.02)){C.say('Stich mind. 3 cm.');return}const nw=arcRebuild(w,{f:Math.sign(w.arc.f)*v});C.commit();if(nw&&nw[0])C.select(nw[0].id)});
 d.querySelector('#wa_bgdel').addEventListener('click',()=>{const ids=new Set(arcOf(w).map(x=>x.id));C.M.walls=C.M.walls.filter(x=>!ids.has(x.id));C.M.open=C.M.open.filter(o=>!ids.has(o.wall));C.sel=null;C.commit()})});
// ganze Bogenwand hervorheben, wenn ein Stück gewählt ist
C.HOOKS.planDraw.push(lv=>{const w=C.sel&&C.M.walls.find(x=>x.id===C.sel);if(!w||!w.bg)return '';let o='';for(const s of arcOf(w)){if(s===w)continue;const I=C.infC.get(s.id);if(!I)continue;const a=C.W2S(I.a),b=C.W2S(I.b);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#0a84ff" stroke-width="3" stroke-dasharray="6 4" pointer-events="none"/>`}return o});

/* ---------- Gleiches Material läuft durch (T- und Kreuz-Stoss) ---------- */
function patches(lv){let o='';const sc=C.scale,lwF=+C.lw(.5),hw=(lwF/2+.8)/C.pv.s;
 const one=(w,I,sl,O,sg)=>{if(C.phCol(w)!==C.phCol(O.w)||w.ab||O.w.ab)return;if(C.wandhoehe&&(C.wandhoehe.inAnsicht(w)||C.wandhoehe.inAnsicht(O.w)))return;/* mod:wandhoehe Kante zur Brüstung bleibt */const nO=O.I.ly.length,mO=O.I.ly[sg>0?0:nO-1][0],n=I.ly.length;
  for(let i=0;i<n;i++){if(I.ly[i][0]!==mO)continue;const a=C.pt(I,sl[i][0],I.d[i]),b=C.pt(I,sl[i][1],I.d[i+1]),u=nrm(sub(b,a)),ins=i===0||i===n-1?(lwF/2+.3)/C.pv.s:0;
   const a2=add(a,mul(u,i===0?ins:0)),b2=sub(b,mul(u,i===n-1?ins:0)),nn=mul(O.I.n,hw);if(len(sub(b2,a2))<1e-4||dot(sub(b2,a2),u)<=0)continue;
   const pc=C.phCol(w),fill=sc===100?(pc||'#111'):C.fillOf(mO);
   o+=`<polygon points="${C.PL([add(a2,nn),add(b2,nn),sub(b2,nn),sub(a2,nn)])}" fill="${fill}" stroke="none" pointer-events="none" data-stoss="1"/>`}};
 for(const w of C.M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E)continue;
  for(const e of [0,1]){if(E[e].kind!=='T')continue;const P=e?I.b:I.a,ib=e?mul(I.u,-1):I.u;
   for(const ow of C.M.walls){if(ow===w||ow.lv!==lv)continue;const OI=C.infC.get(ow.id),rel=sub(P,OI.a),al=dot(rel,OI.u);if(Math.abs(cr(OI.u,rel))<.012&&al>.01&&al<OI.L-.01){one(w,I,E[e].lay,{w:ow,I:OI},dot(ib,OI.n)>0?1:-1);break}}}
  for(const x of E.x||[]){const ow=C.M.walls.find(q=>q.id===x.o);if(!ow)continue;const OI=C.infC.get(ow.id);one(w,I,x.lo,{w:ow,I:OI},x.sgl);one(w,I,x.hi,{w:ow,I:OI},-x.sgl)}}
 return o}
C.HOOKS.planDraw.push(lv=>C.viewMode==='plan'||C.viewMode==='layout'?patches(lv):'');

/* ---------- Vorschau ---------- */
C.HOOKS.planDraw.push(lv=>{if(lv!==C.M.cur)return '';let o='';const col='#0a84ff',fs=12;
 const lab=(a,b)=>{const m=C.W2S(mul(add(a,b),.5));return `<text x="${m[0]}" y="${m[1]-6}" text-anchor="middle" font-size="${fs}" fill="${col}" stroke="#fff" stroke-width="3" paint-order="stroke">${C.fm(len(sub(b,a)))}</text>`};
 if(C.tool==='room'&&RF!=='rect'&&PTS.length){let ps=PTS.slice();
  if(RF==='poly'&&CUR)ps.push(CUR);
  if(RF==='L'){const c=CUR||PTS[PTS.length-1];if(PTS.length===1)ps=[PTS[0],[c[0],PTS[0][1]],c,[PTS[0][0],c[1]]];else ps=lPoly(PTS[0],PTS[1],c)||[PTS[0],[PTS[1][0],PTS[0][1]],PTS[1],[PTS[0][0],PTS[1][1]]]}
  o+=`<polygon points="${C.PL(ps)}" fill="rgba(10,132,255,.08)" stroke="${col}" stroke-width="1.5" stroke-dasharray="6 4" pointer-events="none"/>`;
  if(RF==='poly'){const a=C.W2S(PTS[0]);o+=`<circle cx="${a[0]}" cy="${a[1]}" r="7" fill="none" stroke="${col}" stroke-width="2" pointer-events="none"/>`;if(CUR)o+=lab(PTS[PTS.length-1],CUR)}
  else for(let i=0;i<ps.length;i++)o+=lab(ps[i],ps[(i+1)%ps.length]);
  if(ps.length>=3)o+=(()=>{const c=C.W2S(C.centroid(ps));return `<text x="${c[0]}" y="${c[1]}" text-anchor="middle" font-size="13" fill="${col}" pointer-events="none">${C.fm(Math.abs(C.polyArea(ps)))} m²</text>`})()}
 if(C.tool==='bogen'&&ARC.length){const c=CUR||ARC[0];
  if(ARC.length===1){const a=C.W2S(ARC[0]),b=C.W2S(c);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="1.5" stroke-dasharray="6 4"/>`+lab(ARC[0],c)}
  else{ARC.length===2&&(()=>{const f=CUR?arcF(CUR):0;if(f===null||Math.abs(f)<.02){const a=C.W2S(ARC[0]),b=C.W2S(ARC[1]);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="2"/>`;return}
   const S={a:ARC[0],b:ARC[1],f},G=arcGeo(S),T=C.tw({type:C.wtype}),pl=d=>{let s='';for(let k=0;k<=48;k++){const q=G.P(G.sw*k/48),r=add(G.Z,mul(nrm(sub(q,G.Z)),G.R+d));s+=(k?'L':'M')+C.P(r)}return s};
   o+=`<path d="${pl(0)}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="6 4"/><path d="${pl(T/2)}${pl(-T/2)}" fill="none" stroke="${col}" stroke-width="2"/>`;
   const m=C.W2S(G.P(G.sw/2));o+=`<text x="${m[0]}" y="${m[1]-10}" text-anchor="middle" font-size="${fs}" fill="${col}" stroke="#fff" stroke-width="3" paint-order="stroke">R ${C.fm(G.R)} · Stich ${C.fm(Math.abs(f))}</text>`})()}}
 return o});

C.HOOKS.refresh.push(()=>{if(C.tool!=='room'&&PTS.length){PTS=[];CUR=null}if(C.tool!=='bogen'&&ARC.length){ARC=[]}});
// Werkzeugwechsel: Hinweis zeigen
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.tool');if(t&&(t.dataset.t==='bogen'||t.dataset.t==='room'))setTimeout(hintW,0)},true);

// für Tests und Claude
C.waende={get RF(){return RF},set RF(x){RF=x;PTS=[]},get PTS(){return PTS},faceAt,magic,arcGeo,arcRebuild,makeArc,arcBuild,arcBreaks,arcOf,rund,rundPoly};// mod:kontext arcBuild/arcBreaks/arcOf
C.TOOLDEFS.push({name:'raum_vieleck',description:'Legt einen Raum mit beliebigem Grundriss (Vieleck, auch L-Form oder schräg) an. Ecken als Nettomass innen in Metern, im Gegenuhrzeigersinn oder Uhrzeigersinn. Die Wand rundherum entsteht automatisch.',
 inputSchema:{type:'object',properties:{ecken:{type:'array',items:{type:'array',items:{type:'number'}}},name:{type:'string'},geschoss:{type:'string'}},required:['ecken']},
 execute(a){const lv=a.geschoss&&C.lvOf(a.geschoss)?a.geschoss:C.M.cur;const r=C.addRoom(lv,cleanPoly(a.ecken),a.name||null,'Wohnen',C.rtype);if(!r)throw new Error('Raum ging nicht');C.commit();return 'Raum '+r.name+' '+C.fm(Math.abs(C.polyArea(r.poly)))+' m²'}});
C.TOOLDEFS.push({name:'bogenwand',description:'Zeichnet eine runde Wand (Bogen) von Anfang zu Ende mit Stich (Pfeilhöhe) in Metern; positiver Stich = Bogen links der Richtung Anfang→Ende.',
 inputSchema:{type:'object',properties:{x0:{type:'number'},y0:{type:'number'},x1:{type:'number'},y1:{type:'number'},stich:{type:'number'}},required:['x0','y0','x1','y1','stich']},
 execute(a){makeArc([a.x0,a.y0],[a.x1,a.y1],a.stich);return 'Bogenwand gesetzt.'}});
