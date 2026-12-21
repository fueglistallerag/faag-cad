// mod:velo3 – Veloabstellplatz als Bauteil mit Typwahl (ersetzt das alte Symbol «velo» 0.60×1.90, gleiche Id, alte Elemente bleiben gültig).
// Masse nach Herstellerunterlagen (Christian 21.12.2026, Bilder velo-*.png):
//  Rack einseitig 90°: Achsabstand 450–500, Randabstand 350, Tiefe ca. 1900 (Bügel 205 + 368 ab Wand)
//  Rack doppelseitig 90°: Achsabstand 450 je Seite, versetzt, Tiefe ca. 3200
//  Rack schräg 45°: Tiefe 1400, Abstand ca. 550
//  Etage zweistöckig: Tiefe 2200 + Ausziehbereich 2200, Abstand 450, je Platz 2 Velo, Raumhöhe mind. 2750
//  Karussell 12 Velo: Ø ca. 2700, Platzbedarf ca. 4000
//  Wand-/Deckenhaken: Abstand 350 oder 450, Platzbedarf 350 an den Enden, Tiefe ca. 1100, Raumhöhe min. 2200 (Decke) / 2300 (Wand)
//  E-Boxen (Akku-Ladefächer): 370 × 450 je Fach (Plan 4 E-Boxen = 1480)
// Reihe: im Werkzeug Symbol «Veloabstellplatz» klicken und ziehen → Anzahl aus der Länge; die Anzahl zählt im Nachweis Veloplätze.
const C=window.CAD;
const SY=()=>C.SYMB,ST=()=>C.SYMB&&C.SYMB.st;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=v=>Math.hypot(v[0],v[1]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const esc=s=>C.esc(s);
export const VT={
 r90:{n:'Rack einseitig 90°',k:'Rack 90°',a:.45,amin:.45,amax:.5,d:1.9,r:.35,def:6},
 r180:{n:'Rack doppelseitig 90°',k:'Rack doppelseitig',a:.45,amin:.45,amax:.5,d:3.2,r:.35,def:12,frei:1},
 r45:{n:'Rack schräg 45°',k:'Rack 45°',a:.55,amin:.5,amax:.6,d:1.4,def:6},
 etage:{n:'Etage zweistöckig',k:'Etage',a:.45,amin:.4,amax:.5,d:2.2,ausz:2.2,r:.3,def:16,hmin:2.75},
 kar:{n:'Karussell 12 Velo',k:'Karussell',d:4,def:12,frei:1},
 haken:{n:'Wand-/Deckenhaken',k:'Haken',a:.35,amin:.35,amax:.45,d:1.1,r:.35,def:6,hmin:2.2,hminW:2.3},
 ebox:{n:'E-Boxen (Ladefächer)',k:'E-Boxen',a:.37,d:.45,def:4,box:1}
};
const VS={vt:'r90',n:6,a:null};// Werkzeug: gewählter Typ und Anzahl (für Klick ohne Ziehen)
const stored=e=>!!(e&&e.lv!==undefined&&e.id);// gespeichertes Element (sonst Vorschau/Werkzeug)
const vtOf=e=>{const v=e&&e.vt||(stored(e)?'r90':VS.vt);return VT[v]?v:'r90'};
const nOf=e=>Math.max(1,Math.round(+((e&&e.n)||(stored(e)?1:VS.n))||1));
const aOf=(e,T)=>{const v=+((e&&e.a)||(!stored(e)&&VS.a)||T.a);return T.amin?Math.min(T.amax,Math.max(T.amin,v)):v};
// Plätze (Positionen) aus der Velozahl
const pos=(vt,n)=>vt==='etage'?Math.ceil(n/2):vt==='kar'?Math.ceil(n/12):n;
function size(e){const vt=vtOf(e),T=VT[vt],n=nOf(e),a=aOf(e,T)||0,P=pos(vt,n);
 if(vt==='r90'||vt==='haken')return[2*T.r+(P-1)*a,T.d];
 if(vt==='r180'){const nA=Math.ceil(P/2),nB=P-nA;return[2*T.r+(nA-1)*a+(nB===nA?a/2:0),T.d]}
 if(vt==='r45')return[1.237+.2+(P-1)*a+.25,T.d];
 if(vt==='etage')return[2*T.r+(P-1)*a,T.d+T.ausz];
 if(vt==='kar')return[4*P,4];
 if(vt==='ebox')return[P*a,T.d];
 return[.7,1.9]}
// Länge einer Reihe → Anzahl (Ziehen)
function nFromLen(vt,L,a){const T=VT[vt];a=a||T.a;let P=1;
 if(vt==='r90'||vt==='haken'||vt==='etage')P=Math.floor((L-2*T.r)/a+1e-6)+1;
 else if(vt==='r180')P=Math.floor((L-2*T.r)/(a/2)+1e-6)+1;
 else if(vt==='r45')P=Math.floor((L-1.687)/a+1e-6)+1;
 else if(vt==='kar')P=Math.floor(L/4+1e-6);
 else if(vt==='ebox')P=Math.floor(L/a+1e-6);
 P=Math.max(1,P);return vt==='etage'?P*2:vt==='kar'?P*12:P}
/* ---------- Zeichnung (lokal: x entlang der Reihe, y von der Wand weg) ---------- */
const Rr=(x,y,w,h,thin)=>['r',x,y,w,h,thin,0],Ln=(pts,zu,thin)=>['l',pts,zu,thin],Ci=(x,y,r,thin)=>['c',x,y,r,thin],Tx=(x,y,s,h)=>['t',x,y,s,h];
// Velo vereinfacht in der Draufsicht: Vorderrad am Punkt f, Hinterrad bei b; Lenker hb ab vorne, Sattel sd ab vorne
function velo(f,b,o={}){const u0=sub(b,f),L=len(u0)||1,u=mul(u0,1/L),v=[-u[1],u[0]],P=(s,t)=>add(add(f,mul(u,s)),mul(v,t)),R=Math.min(.66,L*.38),tw=.025,out=[];
 const rad=s0=>Ln([P(s0,-tw),P(s0+R,-tw),P(s0+R,tw),P(s0,tw)],1,1);
 out.push(rad(0),rad(L-R),Ln([P(R*.5,0),P(L-R*.5,0)],0,1));
 const hb=o.hb!=null?o.hb:Math.min(.62,L*.34),lw=o.lw||.28;out.push(Ln([P(hb,-lw),P(hb,lw)],0,1));
 const sd=o.sd!=null?o.sd:L*.68;out.push(Ln([P(sd-.1,-.035),P(sd+.1,-.035),P(sd+.1,.035),P(sd-.1,.035)],1,1));
 return out}
function draw(w,d,e){const vt=vtOf(e),T=VT[vt],n=nOf(e),a=aOf(e,T)||0,P=pos(vt,n),o=[];
 const h=C.pm?C.pm(2.5):2.5*(C.scale||100)/1000;// Beschriftung 2.5 mm auf dem Plan
 if(vt==='r90'){for(let i=0;i<P;i++){const x=T.r+i*a;o.push(...velo([x,.02],[x,1.88]),Rr(x-.03,.205,.06,.368,1))}
  o.push(Ln([[.1,.205],[w-.1,.205]],0,0),Ln([[.1,.573],[w-.1,.573]],0,0),Rr(0,0,w,d,2))}
 else if(vt==='r180'){const nA=Math.ceil(P/2);for(let i=0;i<P;i++){const A=i<nA,j=A?i:i-nA,x=T.r+j*a+(A?0:a/2);
   o.push(...(A?velo([x,1.85],[x,.05]):velo([x,1.35],[x,3.15])),Rr(x-.03,A?1.6:1.35,.06,.25,1))}
  o.push(Ln([[.1,1.35],[w-.1,1.35]],0,0),Ln([[.1,1.85],[w-.1,1.85]],0,0),Ln([[.1,1.6],[w-.1,1.6]],0,1),Rr(0,0,w,d,2))}
 else if(vt==='r45'){const x0=1.437;for(let i=0;i<P;i++){const x=x0+i*a;o.push(...velo([x,.1],[x-1.237,1.337]),Ln([[x-.04,.2],[x+.04,.45]],0,1))}
  o.push(Ln([[x0-.25,.2],[w-.05,.2]],0,0),Ln([[x0-.25,.45],[w-.05,.45]],0,0),Rr(0,0,w,d,2))}
 else if(vt==='etage'){for(let i=0;i<P;i++){const x=T.r+i*a;o.push(Rr(x-.05,.1,.1,2,0),...velo([x,.15],[x,2.05],{lw:.22}),Ci(x,2.1,.03,1))}
  o.push(Ln([[.1,1.15],[w-.1,1.15]],0,0),Rr(0,T.d,w,T.ausz,2),Tx(w/2,T.d+T.ausz/2,'Ausziehbereich',h*.8))}
 else if(vt==='kar'){for(let k=0;k<P;k++){const c=[2+k*4,2];o.push(Ci(c[0],c[1],1.35,0),Ci(c[0],c[1],.2,0),['e',c[0],c[1],2,2,2]);
   for(let i=0;i<12;i++){const t=i/12*2*Math.PI,u=[Math.cos(t),Math.sin(t)];o.push(...velo(add(c,mul(u,.25)),add(c,mul(u,1.32)),{hb:.3,lw:.16,sd:.75}))}}}
 else if(vt==='haken'){for(let i=0;i<P;i++){const x=T.r+i*a;o.push(Rr(x-.02,0,.04,.06,0),...velo([x,.02],[x,1.08],{hb:i%2?.82:.62,lw:.26,sd:.9}))}
  o.push(Rr(0,0,w,d,2))}
 else if(vt==='ebox'){for(let i=0;i<P;i++){o.push(Rr(i*a,0,a,d,0),Ln([[i*a+.06,d-.06],[i*a+a-.06,d-.06]],0,1))}}
 const lab=vt==='ebox'?`${P} E-Box${P>1?'en':''}`:`${n} Velo · ${T.k}`;
 o.push(Tx(w/2,d+h*1.1,lab,h));
 return o}
/* ---------- Symbol ersetzen (gleiche Id «velo») ---------- */
function install(){const S=SY().SYM;S.velo={g:'Umgebung',n:'Veloabstellplatz',velo3:1,get w(){return size(null)[0]},get d(){return size(null)[1]},get wand(){return !VT[VS.vt].frei},size,draw};}
install();
C.HOOKS.start.push(()=>{for(const e of C.M.symb||[])if(e.s==='velo'&&!e.vt){e.vt='r90';e.n=e.n||1}});
/* ---------- Anzahl für den Nachweis ---------- */
function veloEls(){const out=[];for(const e of C.M.symb||[])if(e.s==='velo'&&!e.ab)out.push(e);return out}
function count(){let n=0,eb=0;for(const e of veloEls()){if(vtOf(e)==='ebox')eb+=pos('ebox',nOf(e));else n+=nOf(e)}return{n,eb}}
/* ---------- Typwahl mit Bildchen (rechts, ein Ort für Werkzeug und gewähltes Element) ---------- */
function icon(vt){const e={id:'_i',vt,n:vt==='kar'?12:vt==='etage'?6:3,s:'velo'},[w,d]=size(e),sc=34/Math.max(w,d+.4),o=[];
 const tx=q=>[(q[0]*sc+(38-w*sc)/2).toFixed(1),(q[1]*sc+(38-d*sc)/2).toFixed(1)].join(',');
 const sv=C.scale;for(const q of draw(w,d,e)){let pts=null,zu=1;if(q[0]==='r')pts=[[q[1],q[2]],[q[1]+q[3],q[2]],[q[1]+q[3],q[2]+q[4]],[q[1],q[2]+q[4]]];else if(q[0]==='l'){pts=q[1];zu=q[2]}else if(q[0]==='c'||q[0]==='e'){const r=q[0]==='c'?q[3]:q[3];pts=[];for(let i=0;i<20;i++){const t=i/20*2*Math.PI;pts.push([q[1]+r*Math.cos(t),q[2]+r*Math.sin(t)])}}
  if(!pts)continue;const th=q[0]==='c'?q[4]:q[0]==='e'?q[5]:q[0]==='r'?q[5]:q[3];
  o.push(`<${zu?'polygon':'polyline'} points="${pts.map(tx).join(' ')}" fill="none" stroke="${th===2?'#4a90d9':'#333'}" stroke-width="${th?.5:.9}"${th===2?' stroke-dasharray="2 1.5"':''}/>`)}
 return`<svg viewBox="0 0 38 38" width="38" height="38" style="flex:none;background:#fff;border-radius:4px">${o.join('')}</svg>`}
function typList(cur,n,a,el){const T=VT[cur];
 let h=`<h4 style="margin:8px 0 2px">Veloabstellplatz – Typ</h4><div class="vtpal" data-velo3="typ" style="display:grid;grid-template-columns:1fr 1fr;gap:4px">`+Object.entries(VT).map(([k,t])=>`<button class="tpl ${k===cur?'on':''}" data-vt="${k}" title="${esc(t.n)}" style="display:flex;gap:4px;align-items:center;text-align:left;font-size:11px">${icon(k)}<span>${esc(t.n)}</span></button>`).join('')+`</div>`;
 h+=C.row(cur==='ebox'?'Anzahl Fächer':'Anzahl Velo',`<input type="number" min="1" step="${cur==='etage'?2:cur==='kar'?12:1}" data-vn="1" value="${n}">`);
 if(T.amin)h+=C.row(cur==='haken'?'Abstand':'Achsabstand',cur==='haken'?`<select data-va="1"><option value="0.35" ${a<.4?'selected':''}>35 cm</option><option value="0.45" ${a>=.4?'selected':''}>45 cm</option></select>`:`<input type="number" step="0.5" min="${T.amin*100}" max="${T.amax*100}" data-va="1" value="${Math.round(a*1000)/10}">`);
 h+=`<p class="sub" data-velo3="info">${esc(info(cur,el))}</p>`;
 if(!el)h+=`<p class="sub">Im Plan klicken setzt ${n} ${cur==='ebox'?'Fächer':'Velo'}; klicken und ziehen legt eine Reihe, die Anzahl ergibt sich aus der Länge. An der Wand richtet es sich selbst aus.</p>`;
 return h}
function info(vt,el){const T=VT[vt],e=el||{vt,n:VS.n},[w,d]=size(el||{id:null,vt,n:VS.n,a:VS.a});
 let t=`Platzbedarf ${fm(w)} × ${fm(d)} m`;if(T.ausz)t+=` (davon Ausziehbereich ${fm(T.ausz)} m)`;if(vt==='kar')t+=', Karussell Ø 2.70 m';if(T.hmin)t+=`, Raumhöhe mind. ${fm(vt==='haken'?T.hmin:T.hmin)} m${T.hminW?' (an der Wand '+fm(T.hminW)+' m)':''}`;
 const c=count();t+=`. Im Modell: ${c.n} Veloplätze`+(c.eb?`, ${c.eb} E-Boxen`:'')+'.';return t}
const fm=x=>(Math.round(x*100)/100).toFixed(2);
const isVeloTool=()=>C.tool==='symbol'&&ST()&&ST().sym==='velo';
C.HOOKS.propsAdd=C.HOOKS.propsAdd||[];
C.HOOKS.propsAdd.push((el,id)=>{if(el&&id&&id.startsWith('ZS')&&el.s==='velo')return typList(vtOf(el),nOf(el),aOf(el,VT[vtOf(el)]),el);
 if(!el&&isVeloTool()){queueMicrotask(()=>{const b=document.querySelector('#props [data-velo3="box"]');if(b&&b.parentNode&&b.parentNode.firstElementChild!==b){b.parentNode.prepend(b)}if(b)for(let n=b.parentElement;n;n=n.parentElement)if(n.scrollTop)n.scrollTop=0});return`<div data-velo3="box" style="border-bottom:1px solid #ddd;padding-bottom:6px;margin-bottom:6px">${typList(VS.vt,VS.n,aOf(null,VT[VS.vt]),null)}</div>`}return''});// Typwahl zuoberst, über der Symbol-Palette
const $p=()=>document.getElementById('props');
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('#props [data-vt]');if(!b)return;const vt=b.dataset.vt,el=C.sel&&C.findAny(C.sel);
 if(el&&el.s==='velo'){const old=vtOf(el);el.vt=vt;if(old!==vt){el.n=VT[vt].def;delete el.a}C.commit();C.renderProps();C.say(VT[vt].n+': '+nOf(el)+(vt==='ebox'?' Fächer':' Velo')+'.');return}
 VS.vt=vt;VS.n=VT[vt].def;VS.a=null;C.renderProps();C.renderPlan();C.say(VT[vt].n+' gewählt. Klicken setzt '+VS.n+', ziehen legt eine Reihe.')});
document.addEventListener('change',ev=>{const t=ev.target;if(!t.closest||!t.closest('#props'))return;if(!t.dataset.vn&&!t.dataset.va)return;const el=C.sel&&C.findAny(C.sel),tgt=el&&el.s==='velo'?el:null;
 if(t.dataset.vn){let v=Math.max(1,Math.round(+String(t.value).replace(',','.')||1));const vt=tgt?vtOf(tgt):VS.vt;if(vt==='etage')v=Math.ceil(v/2)*2;if(vt==='kar')v=Math.ceil(v/12)*12;if(tgt){tgt.n=v;C.commit()}else VS.n=v}
 if(t.dataset.va){let v=+String(t.value).replace(',','.');if(v>2)v/=100;if(tgt){tgt.a=v;C.commit()}else VS.a=v}
 C.renderProps();C.renderPlan()});
/* ---------- Reihe per Ziehen ---------- */
let DR=null;
function rowFor(p0,p,vt,ev){const T=VT[vt],v=sub(p,p0),mid=add(p0,mul(v,.5));
 // Wand suchen in der Mitte der gezogenen Strecke (so gilt die Wand, der entlang gezogen wird, nicht die Querwand am Anfang)
 const pl=SY().symPlace(mid,{s:'velo',rot:ST().rot,mir:ST().mir,free:ev&&ev.altKey});
 let a=(pl.rot||0)*Math.PI/180,u=[Math.cos(a),Math.sin(a)],nrm=[Math.sin(a),-Math.cos(a)],base,t;
 const wallOk=pl.wall&&Math.abs(dot(v,u))>=.7*len(v);
 if(wallOk){const d1=size({id:null,vt,n:1,a:VS.a})[1],foot=sub(pl.p,mul(nrm,d1/2));base=add(foot,mul(u,dot(sub(p0,foot),u)));t=dot(v,u)}
 else{a=Math.atan2(v[1],v[0]);u=[Math.cos(a),Math.sin(a)];nrm=[Math.sin(a),-Math.cos(a)];t=len(v);base=p0}
 const n=nFromLen(vt,Math.abs(t),VS.a||T.a),[w,d]=size({id:null,vt,n,a:VS.a});
 const dir=t<0?-1:1,c=add(add(base,mul(u,dir*w/2)),mul(nrm,T.frei&&!wallOk?0:d/2));
 const g=C.gs(),rot=Math.round(((a*180/Math.PI)%360+360)%360*100)/100;
 return{p:wallOk?c:[Math.round(c[0]/g)*g,Math.round(c[1]/g)*g].map((x,i)=>Math.abs(rot%90)<1e-9?x:c[i]),rot,n,wall:wallOk,L:Math.abs(t)}}
C.HOOKS.down.unshift((ev,p)=>{if(C.viewMode!=='plan'||ev.button!==0||!isVeloTool())return false;DR={p0:p,x0:ev.clientX,y0:ev.clientY,cur:null};try{C.svg.setPointerCapture(ev.pointerId)}catch(_){}return true});
C.HOOKS.move.unshift((ev,p)=>{if(!DR)return false;if(Math.hypot(ev.clientX-DR.x0,ev.clientY-DR.y0)<6)return true;DR.cur=rowFor(DR.p0,p,VS.vt,ev);const s=ST();if(s){s.cur=null;s.pl=null}
 C.say(`Reihe: ${DR.cur.n} ${VS.vt==='ebox'?'Fächer':'Velo'} · ${fm(size({id:null,vt:VS.vt,n:DR.cur.n,a:VS.a})[0])} m`);C.renderPlan();return true});
C.HOOKS.up.unshift((ev,p)=>{if(!DR)return false;const d=DR;DR=null;const vt=VS.vt;let pl,n;
 if(d.cur){pl=d.cur;n=d.cur.n}else{pl=SY().symPlace(d.p0,{s:'velo',rot:ST().rot,mir:ST().mir,free:ev.altKey});n=VS.n}
 const e={id:C.nid('ZS'),lv:C.M.cur,s:'velo',p:pl.p,rot:pl.rot,mir:!!ST().mir,vt,n};if(VS.a)e.a=VS.a;C.M.symb.push(e);C.commit();
 C.say(`${VT[vt].n}: ${vt==='ebox'?pos('ebox',n)+' Fächer':n+' Velo'} gesetzt${pl.wall?', an der Wand ausgerichtet':''}. Anklicken: Typ und Anzahl rechts ändern.`);return true});
C.HOOKS.planDraw.push(lv=>{if(!DR||!DR.cur||lv!==C.M.cur)return'';const e={id:null,s:'velo',vt:VS.vt,n:DR.cur.n,a:VS.a,p:DR.cur.p,rot:DR.cur.rot},G=SY().geoS(e);
 const D=pts=>pts.map((q,i)=>(i?'L':'M')+C.P(q)).join('');let o='<g class="grip hint" pointer-events="none" data-velo3="vorschau">';
 for(const l of G.L)o+=`<path d="${D(l.pts)}${l.zu?'Z':''}" fill="none" stroke="#0a84ff" stroke-width="1"/>`;
 for(const t of G.T){const q=C.W2S(t.p),fs=t.h*C.pv.s;o+=`<text x="${q[0]}" y="${q[1]+fs*.35}" font-size="${fs}" font-family="${C.FONT}" text-anchor="middle" fill="#0a84ff">${esc(t.s)}</text>`}
 return o+'</g>'});
/* ---------- Prüfung: Raumhöhe ---------- */
C.HOOKS.checks.push(()=>{const out=[];for(const e of veloEls()){const vt=vtOf(e),T=VT[vt];if(!T.hmin)continue;const lv=C.lvOf(e.lv);if(!lv)continue;const lh=lv.h-.3;
 const need=vt==='haken'?T.hmin:T.hmin;if(lh<need-1e-6)out.push(['f',`${T.n}: Raum zu niedrig – lichte Höhe ca. ${fm(lh)} m, nötig mind. ${fm(need)} m. Anderen Typ wählen (z. B. Rack 90°) oder Geschosshöhe erhöhen.`,e.id,'Herstellerangabe']);}
 return out});
/* ---------- Befehl ---------- */
C.HOOKS.commands.push(t=>{const m=t.match(/^velo(?:abstellpl[aä]tze?|pl[aä]tze?)?$/);if(!m)return;const c=count();return `Veloplätze im Modell: ${c.n}`+(c.eb?`, E-Boxen ${c.eb}`:'')+'.'});
C.velo3={VT,VS,size,count,nFromLen,pos};
