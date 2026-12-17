// mod:varvergleich – Varianten vergleichen (Kernliste Nr. 11, Christian 16.12.2026: «Varianten auch gut.»)
// Baut auf mod/vergleich.js auf (zwei Hälften): aktive Hälfte = Variante B (hier wird weiter geändert), Kopie = A (meist Basis).
// Darunter eine Tabelle mit Flächen (SIA 416), AZ (mod/nachweise.js), Zimmer, Fensterfläche, Kosten (eigene Annahme GF × CHF/m²)
// und Prüfmeldungen, je Spalte und Differenz (grün besser, rot schlechter), dazu die Liste der Unterschiede (klickbar).
// Im Plan: in der Variante neue/geänderte Bauteile grün umrandet, in der Basis entfernte rot (geänderte: alte Lage rot gestrichelt).
// «Variante aus diesem Stand» zweigt den aktuellen Stand als neue Variante ab (Name-Vorschlag «B», «C» …).
const C=window.CAD;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const VV={on:false,a:'Basis',b:null,kw:3200,diff:[],ma:null,mb:null,focus:null,t:0,down:false};
const GR='#14953a',RT='#d62828';
const vname=v=>v==='Basis'?'Basis':'Variante '+v;
const f1=x=>x==null||!isFinite(x)?'–':(Math.round(x*10)/10).toLocaleString('de-CH',{minimumFractionDigits:1,maximumFractionDigits:1});
const f2=x=>x==null||!isFinite(x)?'–':x.toFixed(2);
const chf=x=>x==null||!isFinite(x)?'–':"CHF "+Math.round(x/1000).toLocaleString('de-CH')+"'000";
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return Math.abs(s/2)};
const vis=(e,v)=>(!e.var||e.var===v)&&!(e.hide||[]).includes(v);
const clean=e=>JSON.stringify(e,(k,x)=>k==='var'||k==='hide'?undefined:x);
const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

document.addEventListener('pointerdown',()=>{VV.down=true},true);
document.addEventListener('pointerup',()=>{VV.down=false},true);

// ---------- Unterschiede ----------
function setOf(v){const M=C.M,o={};
 for(const k of C.KINDS){const m=new Map();for(const e of M.store[k]||[])if(e&&e.id&&vis(e,v))m.set(e.id,e);o[k]=m}
 if(o.open&&o.walls)for(const [id,e] of o.open)if(!o.walls.has(e.wall))o.open.delete(id);return o}
function label(k,e){if(k==='walls')return 'Wand '+((C.WT&&C.WT[e.type]&&C.WT[e.type].kurz)||e.type||'')+' '+e.id;
 if(k==='open')return(e.kind==='fenster'?'Fenster ':e.kind==='tuer'?'Tür ':'Öffnung ')+e.id;
 if(k==='rooms')return 'Raum '+(e.name||e.id);if(k==='stairs')return 'Treppe '+e.id;if(k==='dims')return 'Mass';if(k==='texts')return 'Text';
 const x=(C.XK||[]).find(q=>q.k===k);return(x?x.name:k)+' '+e.id}
function what(k,o,n){const ch=[];
 if(k==='walls'){if(clean({a:o.a,b:o.b})!==clean({a:n.a,b:n.b})){const da=len(o.a,n.a),db=len(o.b,n.b),l0=len(o.a,o.b),l1=len(n.a,n.b);
   if(Math.abs(da-db)<0.005&&da>0.004)ch.push('verschoben '+Math.round(da*100)+' cm');else if(Math.abs(l1-l0)>0.004)ch.push('Länge '+f2(l0)+' → '+f2(l1)+' m');else ch.push('Lage geändert')}
  if(o.type!==n.type)ch.push('Typ '+o.type+' → '+n.type)}
 if(k==='rooms'&&o.poly&&n.poly){const A0=area(o.poly),A1=area(n.poly);if(Math.abs(A1-A0)>0.05)ch.push('Fläche '+f1(A0)+' → '+f1(A1)+' m²');if(o.name!==n.name)ch.push('Name '+o.name+' → '+n.name);if(o.nutz!==n.nutz)ch.push('Nutzung '+o.nutz+' → '+n.nutz)}
 if(k==='open'){if(o.w!==n.w)ch.push('Breite '+Math.round(o.w*100)+' → '+Math.round(n.w*100)+' cm');if(o.h!==n.h)ch.push('Höhe '+Math.round(o.h*100)+' → '+Math.round(n.h*100)+' cm');if(Math.abs((o.t||0)-(n.t||0))>0.004)ch.push('verschoben '+Math.round(Math.abs(n.t-o.t)*100)+' cm')}
 if(!!o.ab!==!!n.ab)ch.push(n.ab?'Abbruch':'kein Abbruch mehr');
 return ch.join(', ')||'geändert'}
function lvOfEl(k,e,S){if(e.lv)return e.lv;if(k==='open'){const w=S.walls.get(e.wall);return w&&w.lv}return null}
function diff(a,b){const A=setOf(a),B=setOf(b),out=[];
 for(const k of C.KINDS){const ma=A[k],mb=B[k];
  for(const [id,e] of mb){const o=ma.get(id);if(!o)out.push({k,id,was:'neu',txt:'neu',name:label(k,e),lv:lvOfEl(k,e,B)});else if(clean(o)!==clean(e))out.push({k,id,was:'geändert',txt:what(k,o,e),name:label(k,e),lv:lvOfEl(k,e,B)})}
  for(const [id,e] of ma)if(!mb.has(id))out.push({k,id,was:'entfernt',txt:'entfernt',name:label(k,e),lv:lvOfEl(k,e,A)})}
 const ord={walls:0,rooms:1,open:2};out.sort((x,y)=>(ord[x.k]??9)-(ord[y.k]??9));return out}

// ---------- Kennzahlen je Variante (Neuzustand) ----------
function inVariant(v,fn){const M=C.M,ck=$('#checks'),h=ck?ck.innerHTML:'',CHK=C.CHK;C.syncView();const st={av:M.av,pv:M.pv};
 try{M.av=v;M.pv='neu';C.buildView();C.joints();return fn()}
 finally{M.av=st.av;M.pv=st.pv;C.buildView();C.joints();if(ck)ck.innerHTML=h;C.CHK=CHK}}
function metrics(){const M=C.M;let ngf=0,kf=0,hnf=0;
 for(const r of M.rooms){const A=area(r.poly||[]);ngf+=A;if((C.NUTZ||{})[r.nutz]==='HNF')hnf+=A}
 for(const w of M.walls){try{const I=C.infC.get(w.id),E=C.J.get(w.id);I.ly.forEach((l,i)=>{const s0=(E[0].lay[i][0]+E[0].lay[i][1])/2,s1=(E[1].lay[i][0]+E[1].lay[i][1])/2;kf+=Math.max(0,s1-s0)*l[1]})}catch(e){}}
 const gf=ngf+kf;let az=null,agf=null,azBad=false;try{const r=C.NW&&C.NW.azCalc();if(r){agf=r.sum;az=r.ist;azBad=r.status==='nicht erfüllt'}}catch(e){}
 let zi=null;try{const z=C.NW&&C.NW.zimmer();zi=z?z.n:null}catch(e){}
 const fen=M.open.filter(o=>o.kind==='fenster').reduce((s,o)=>s+(o.w||0)*(o.h||0),0);
 let f=0,w=0;try{C.checks();for(const c of C.CHK||[]){if(c[0]==='f')f++;else if(c[0]==='w')w++}}catch(e){}
 return{gf,ngf,hnf,q:gf?hnf/gf:null,agf,az,azBad,zi,rn:M.rooms.length,fen,kost:gf*VV.kw,f,w}}
// [Titel, Schlüssel, Format, Richtung: 1 = mehr ist besser, -1 = weniger ist besser, 0 = neutral]
const ROWS=[['GF Geschossfläche (SIA 416)','gf',x=>f1(x)+' m²',1],['NGF Nettogeschossfläche','ngf',x=>f1(x)+' m²',1],['HNF Hauptnutzfläche','hnf',x=>f1(x)+' m²',1],
 ['HNF / GF','q',x=>x==null?'–':Math.round(x*100)+' %',1],['aGF (Ausnützung)','agf',x=>x==null?'–':f1(x)+' m²',0],['AZ','az',x=>x==null?'– (Parzelle fehlt)':x.toFixed(3),1],
 ['Zimmer','zi',x=>x==null?'–':String(x),1],['Räume','rn',x=>String(x),0],['Fensterfläche','fen',x=>f1(x)+' m²',1],
 ['Kosten (Annahme)','kost',chf,-1],['Prüfung: Fehler','f',x=>String(x),-1],['Prüfung: Warnungen','w',x=>String(x),-1]];
function dcell(r,a,b){const [,k,fmt,dir]=r,x=a[k],y=b[k];if(x==null||y==null)return '<td class="vvd">–</td>';const d=y-x;
 const fd={kost:v=>chf(v),q:v=>Math.round(v*100)+' %',az:v=>v.toFixed(3),f:String,w:String,zi:String,rn:String}[k]||(v=>f1(v)+' m²');
 if(Math.abs(d)<1e-6||/^[0'.,\s]*(m²|%|CHF 0'000)?$/.test(fd(Math.abs(d)).replace(/^CHF /,'CHF ')))return '<td class="vvd">=</td>';let good=dir===0?null:(d>0)===(dir>0);if(k==='az'&&b.azBad)good=false;
 const s=(d>0?'+':'−')+fd(Math.abs(d));
 return `<td class="vvd ${good==null?'':good?'gut':'schlecht'}" data-vvk="${k}" data-d="${d}">${s}</td>`}

// ---------- Panel ----------
function css(){if($('#vvcss'))return;const s=document.createElement('style');s.id='vvcss';s.textContent=`
#vvpanel{border-top:2px solid var(--rand,#ddd);background:#fff;display:flex;flex-direction:column;min-height:0;overflow:hidden;font-size:12px}
#vvpanel .vvh{display:flex;align-items:center;gap:6px;padding:4px 8px;background:var(--panel,#f6f7f9);border-bottom:1px solid var(--rand,#ddd);flex-wrap:wrap}
#vvpanel .vvh b{font-weight:600}#vvpanel .sp{flex:1}
#vvpanel select,#vvpanel input{border:1px solid var(--rand,#ddd);border-radius:6px;padding:2px 4px;font-size:12px;background:#fff}
#vvpanel input[type=number]{width:62px}#vvpanel input[data-vv=name]{width:70px}
#vvpanel button{border:1px solid var(--rand,#ddd);background:#fff;border-radius:6px;padding:2px 8px;font-size:12px;cursor:pointer}
#vvpanel button:hover{background:var(--akz2,#e6f0fb)}
#vvpanel .vvb{display:flex;min-height:0;flex:1}
#vvpanel .vvt{flex:0 0 auto;overflow:auto;padding:2px 8px;border-right:1px solid var(--rand,#ddd)}
#vvpanel table{border-collapse:collapse}#vvpanel td,#vvpanel th{padding:1px 8px;text-align:right;white-space:nowrap;border-bottom:1px solid #eee}
#vvpanel td:first-child,#vvpanel th:first-child{text-align:left;color:var(--leise,#555)}#vvpanel th{font-weight:600}
#vvpanel td.gut{color:${GR};font-weight:600}#vvpanel td.schlecht{color:${RT};font-weight:600}
#vvpanel .vvl{flex:1;overflow:auto;padding:2px 8px;min-width:0}
#vvpanel .vvl h5{margin:2px 0;font-size:12px}
#vvpanel .vvi{display:flex;gap:6px;padding:2px 4px;border-radius:4px;cursor:pointer;white-space:nowrap}
#vvpanel .vvi:hover,#vvpanel .vvi.on{background:var(--akz2,#e6f0fb)}
#vvpanel .vvi i{font-style:normal;width:64px;flex:0 0 64px}#vvpanel .vvi.neu i,#vvpanel .vvi.geändert i{color:${GR}}#vvpanel .vvi.entfernt i{color:${RT}}
#vvpanel .vvi span:last-child{color:var(--leise,#666);overflow:hidden;text-overflow:ellipsis}
#vvpanel .ann{color:var(--leise,#777)}`;document.head.appendChild(s)}
function vopts(cur){return C.M.variants.map(v=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(vname(v))}</option>`).join('')}
function suggest(){const M=C.M,u=new Set(M.variants.map(v=>v.toUpperCase()));for(let i=1;i<26;i++){const n=String.fromCharCode(65+i);if(!u.has(n))return n}let i=2;while(u.has('V'+i))i++;return 'V'+i}
let panel=null,mo=null;
function head(){const M=C.M;return `<b>Varianten vergleichen</b><select data-vv="a" title="Vergleich (rechte Hälfte, rot = entfernt)">${vopts(VV.a)}</select><span>↔</span>`+
 `<select data-vv="b" title="Variante (aktive Hälfte, grün = neu/geändert)">${vopts(VV.b)}</select>`+
 `<span class="ann" title="Eigene Kostenannahme: Geschossfläche × Kennwert (BKP 2, grobe Schätzung ±25 %)">Kosten: GF ×</span><input type="number" data-vv="kw" value="${VV.kw}" step="100" min="0" title="CHF pro m² GF (Annahme)"><span class="ann">CHF/m² (Annahme)</span>`+
 `<span class="sp"></span><span class="ann">Variante aus diesem Stand:</span><input data-vv="name" value="${esc(suggest())}" title="Name der neuen Variante"><button type="button" data-vv="ab" title="Aktuellen Stand (${esc(vname(M.av))}) als neue Variante abzweigen">Abzweigen</button>`+
 (VV.b&&VV.b!=='Basis'?`<button type="button" data-vv="ueb" title="Variante ${esc(VV.b)} wird die neue Basis">Variante übernehmen</button>`:'')+
 `<button type="button" data-vv="zu" title="Vergleich schliessen">✕</button>`}
function body(){const a=VV.ma,b=VV.mb;if(!a||!b)return '<div class="vvt">Rechne …</div>';
 const t=`<div class="vvt"><table><tr><th></th><th>${esc(vname(VV.a))}</th><th>${esc(vname(VV.b))}</th><th>Differenz</th></tr>`+
  ROWS.map(r=>`<tr data-vvr="${r[1]}"><td>${r[0]}</td><td>${r[2](a[r[1]])}</td><td>${r[2](b[r[1]])}</td>${dcell(r,a,b)}</tr>`).join('')+
  `</table><div class="ann">Neuzustand, alle Geschosse. Kosten = GF × ${VV.kw.toLocaleString('de-CH')} CHF/m² (Annahme, keine Offerte).</div></div>`;
 const n=VV.diff.length,l=`<div class="vvl"><h5>Unterschiede (${n})${n?' – anklicken zeigt das Bauteil':''}</h5>`+
  (n?VV.diff.map((d,i)=>`<div class="vvi ${d.was}${VV.focus===d.id?' on':''}" data-vvd="${i}"><i>${d.was}</i><span>${esc(d.name)}${d.lv?' · '+esc(d.lv):''}</span><span>${esc(d.txt)}</span></div>`).join(''):
   `<div class="ann">${VV.a===VV.b?'Zwei gleiche Varianten gewählt.':'Keine Unterschiede. Ändere etwas in der aktiven Hälfte (links).'}</div>`)+'</div>';
 return t+l}
function paint(){if(!panel)return;const h=panel.querySelector('.vvh'),bd=panel.querySelector('.vvb');
 if(!h.contains(document.activeElement))h.innerHTML=head();bd.innerHTML=body()}
function calc(){if(!VV.on)return;const M=C.M;
 if(M.av!==VV.b){if(M.av===VV.a)VV.a=VV.b;VV.b=M.av}// aktive Hälfte = Variante B
 if(!M.variants.includes(VV.a)||(VV.a===VV.b&&M.variants.length>1))VV.a=VV.b==='Basis'?(M.variants.find(v=>v!=='Basis')||'Basis'):'Basis';
 if(C.vergleich.on&&C.vergleich.cfg.av!==VV.a)C.vergleich.cfg.av=VV.a;
 const k0=JSON.stringify(VV.diff)+VV.a+VV.b;VV.diff=diff(VV.a,VV.b);VV.ma=inVariant(VV.a,metrics);VV.mb=inVariant(VV.b,metrics);paint();
 if(JSON.stringify(VV.diff)+VV.a+VV.b!==k0){C.renderPlan();C.vergleich.draw()}}
function sched(ms=350){if(!VV.on)return;clearTimeout(VV.t);VV.t=setTimeout(()=>{if(VV.down)return sched(300);try{calc()}catch(e){console.warn('varvergleich',e)}},ms)}

function layout(on){const vw=$('#view');if(on){vw.style.setProperty('grid-template-rows','32px minmax(0,1fr) 250px','important');
  panel.style.setProperty('grid-row','3','important');panel.style.setProperty('grid-column','1 / -1','important')}
 else vw.style.removeProperty('grid-template-rows')}
function setActive(v){const M=C.M;if(M.av===v||!M.variants.includes(v))return;const s=$('#vsel2');s.value=v;s.onchange({target:{value:v}})}
function open(a,b){const M=C.M;css();
 if(M.variants.length<2){VV.a='Basis';VV.b='Basis'}else{VV.b=b||(M.av!=='Basis'?M.av:M.variants[M.variants.length-1]);VV.a=a||(VV.b==='Basis'?M.variants.find(v=>v!=='Basis'):'Basis')}
 if(C.viewMode!=='plan')(C.setView||window.__cad.setView)('plan');
 setActive(VV.b);
 if(!C.vergleich.on)C.vergleich.open();
 const cfg=C.vergleich.cfg;cfg.v='l:'+C.M.cur;cfg.av=VV.a;cfg.ph=C.M.pv;
 const zk=$('#vglB input[data-vg="zk"]');if(zk&&!zk.checked){zk.checked=true;zk.dispatchEvent(new Event('change',{bubbles:true}))}
 const vw=$('#view');if(!panel){panel=document.createElement('div');panel.id='vvpanel';panel.innerHTML='<div class="vvh"></div><div class="vvb"></div>';wire()}
 vw.appendChild(panel);VV.on=true;layout(true);
 if(!mo){mo=new MutationObserver(()=>{if(VV.on&&!$('#vglpane'))close()})}mo.observe(vw,{childList:true});
 paint();C.refresh(false);calc();C.renderPlan();C.vergleich.draw();
 C.say&&C.say(M.variants.length<2?'Es gibt erst die Basis. «Abzweigen» legt eine Variante an; dann ändern und vergleichen.':'Links '+vname(VV.b)+' (hier ändern), rechts '+vname(VV.a)+'. Grün = neu oder geändert, rot = entfernt.')}
function close(){if(!VV.on)return;VV.on=false;VV.focus=null;clearTimeout(VV.t);if(mo)mo.disconnect();if(panel)panel.remove();layout(false);
 if(C.vergleich.on)C.vergleich.close();requestAnimationFrame(()=>{C.size3&&C.size3();C.renderPlan()})}
function branch(nm){const M=C.M;nm=String(nm||'').trim()||suggest();
 if(M.variants.some(v=>v.toLowerCase()===nm.toLowerCase())||/^(basis|\+|!|x)$/i.test(nm)){C.say&&C.say('Variante «'+nm+'» gibt es schon.');return null}
 C.syncView();const src=M.av;
 if(src!=='Basis')for(const k of C.KINDS){const st=M.store[k]||[],add=[];for(const e of st){
   if(e.var===src){const c=JSON.parse(JSON.stringify(e));c.var=nm;if(c.hide){c.hide=c.hide.filter(x=>x!==src);if(!c.hide.length)delete c.hide}add.push(c)}
   else if(!e.var&&(e.hide||[]).includes(src))e.hide=e.hide.concat(nm)}st.push(...add)}
 M.variants.push(nm);M.av=nm;C.sel=null;C.buildView();C.commit();
 C.say&&C.say('Variante '+nm+' aus '+vname(src)+' abgezweigt. Was du jetzt änderst, gilt nur in '+nm+'.');return nm}
function kw(t){const v=parseFloat(t.value);if(v>=0&&v!==VV.kw){VV.kw=v;calc()}}
function wire(){
 panel.addEventListener('change',e=>{const t=e.target.closest('[data-vv]');if(!t)return;const k=t.dataset.vv;
  if(k==='a'){VV.a=t.value;C.vergleich.cfg.av=VV.a;t.blur();C.refresh(false);calc()}
  else if(k==='b'){VV.b=t.value;t.blur();setActive(VV.b);calc()}
  else if(k==='kw')kw(t)});
 panel.addEventListener('input',e=>{const t=e.target.closest('[data-vv="kw"]');if(t)kw(t)});
 panel.addEventListener('keydown',e=>{if(e.target.matches('input'))e.stopPropagation();if(e.key==='Enter'&&e.target.dataset.vv==='name')panel.querySelector('[data-vv="ab"]').click()});
 panel.addEventListener('click',e=>{const b=e.target.closest('[data-vv]');if(b&&b.tagName==='BUTTON'){const k=b.dataset.vv;
   if(k==='zu')return close();
   if(k==='ab'){const inp=panel.querySelector('[data-vv="name"]'),src=C.M.av,nm=branch(inp&&inp.value);if(nm){VV.a=src;VV.b=nm;C.vergleich.cfg.av=src;document.activeElement&&document.activeElement.blur();C.refresh(false);calc()}return}
   if(k==='ueb'){const v=VV.b;if(v==='Basis')return;setActive(v);const s=$('#vsel2');s.value='!';s.onchange({target:{value:'!'}});VV.a='Basis';VV.b='Basis';C.vergleich.cfg.av='Basis';C.refresh(false);calc();C.say&&C.say('Variante '+v+' ist jetzt die Basis.');return}}
  const it=e.target.closest('[data-vvd]');if(it)show(VV.diff[+it.dataset.vvd])});
}
function center(d){const M=C.M,S=setOf(d.was==='entfernt'?VV.a:VV.b),e=S[d.k]&&S[d.k].get(d.id);if(!e)return null;const P=ptsOf(d.k,e,S,true);if(!P||!P.length)return null;
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2]}
function show(d){if(!d)return;VV.focus=d.id;if(d.lv&&C.lvOf(d.lv)){C.setLevel(d.lv);C.vergleich.cfg.v='l:'+d.lv}
 const c=center(d);if(c){C.pv.cx=c[0];C.pv.cy=c[1]}
 if(d.was!=='entfernt'&&C.findAny(d.id))C.select(d.id);else{C.sel=null;C.refresh(false)}
 C.renderPlan();C.vergleich.draw();paint();
 C.say&&C.say(d.name+': '+d.txt+(d.was==='entfernt'?' (rot in der rechten Hälfte, '+vname(VV.a)+')':''))}

// ---------- Markierung im Plan ----------
function ptsOf(k,e,S,raw){if(k==='walls'){if(raw)return[e.a,e.b];const pts=[];try{C.wallPieces(e,(i,p)=>p.forEach(q=>pts.push(q)))}catch(x){}return pts.length>2?C.hull2(pts):[e.a,e.b]}
 if(k==='open'){const w=S.walls?S.walls.get(e.wall):null;if(!w)return null;const L=len(w.a,w.b);if(!L)return null;const u=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L],n=[-u[1],u[0]];
  let mn=-.2,mx=.2;if(!raw){const pts=[];try{C.wallPieces(w,(i,p)=>p.forEach(q=>pts.push(q)))}catch(x){}if(pts.length){const pr=pts.map(q=>(q[0]-w.a[0])*n[0]+(q[1]-w.a[1])*n[1]);mn=Math.min(...pr)-.03;mx=Math.max(...pr)+.03}}
  const t0=(e.t||0)-(e.w||0)/2,t1=(e.t||0)+(e.w||0)/2,P=(t,s)=>[w.a[0]+u[0]*t+n[0]*s,w.a[1]+u[1]*t+n[1]*s];return[P(t0,mn),P(t1,mn),P(t1,mx),P(t0,mx)]}
 if(e.poly&&e.poly.length>2)return e.poly;if(e.a&&e.b)return[e.a,e.b];if(e.p)return[e.p];return null}
function mark(P,col,dash,focus,was,thin){if(!P||!P.length)return '';const sw=focus?4.5:thin?1.4:2.6;if(thin)dash=dash||false;const attr=`class="vvmk" data-vvmark="${was}" pointer-events="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"${dash?' stroke-dasharray="7 4"':''}`;
 if(P.length===1){const q=C.W2S(P[0]);return `<circle ${attr} cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="9" fill="${col}" fill-opacity=".12"/>`}
 const pts=P.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
 if(P.length===2)return `<polyline ${attr} points="${pts}" fill="none" stroke-opacity=".8"/>`;
 return `<polygon ${attr} points="${pts}" fill="${dash||thin?'none':col}" fill-opacity="${was==='entfernt'?.18:.1}"/>`}
C.HOOKS.planDraw.push(lv=>{if(!VV.on||!C.vergleich.on||C.viewMode!=='plan'||!VV.diff.length||VV.a===VV.b)return '';const av=C.M.av,side=av===VV.b?'b':av===VV.a?'a':null;if(!side)return '';
 const M=C.M,S={walls:new Map(M.walls.map(w=>[w.id,w]))};let o='';
 for(const d of VV.diff){if(d.lv&&d.lv!==lv)continue;const e=(M[d.k]||[]).find(x=>x.id===d.id);if(!e)continue;const f=VV.focus===d.id;
  const th=d.k==='rooms'&&!f;// Räume nur dünn umrandet (sonst färbt eine verschobene Wand den ganzen Plan)
  if(side==='b'&&d.was!=='entfernt')o+=mark(ptsOf(d.k,e,S),GR,false,f,d.was,th&&d.was!=='neu');
  else if(side==='a'&&d.was==='entfernt')o+=mark(ptsOf(d.k,e,S),RT,false,f,d.was);
  else if(side==='a'&&d.was==='geändert'&&d.k!=='rooms')o+=mark(ptsOf(d.k,e,S),RT,true,f,'alt')}
 return o?`<g class="vvmarks" pointer-events="none">${o}</g>`:''});

// ---------- Einbindung ----------
C.HOOKS.refresh.push(()=>{if(VV.on)sched()});
C.HOOKS.commands.push((s,orig)=>{
 if(/^(varianten\s*vergleich(en)?|variantenvergleich|vergleich(e)? varianten)$/.test(s)){open();return 'Varianten nebeneinander mit Tabelle und Unterschieden.'}
 if(/^variantenvergleich (aus|zu|schliessen)$/.test(s)){close();return 'Variantenvergleich geschlossen.'}
 const m=s.match(/^variante aus (diesem|dem aktuellen) stand(?:\s+(.+))?$/);if(m){const nm=(orig||s).trim().split(/\s+/).slice(4).join(' ');const r=branch(nm);if(r&&VV.on){VV.b=r;calc()}return r?'Variante '+r+' angelegt.':'Diesen Namen gibt es schon.'}});
const ICON='<rect x="3" y="4" width="8" height="12" rx="1"/><rect x="13" y="4" width="8" height="12" rx="1"/><path d="M3 19h18M7 19v2M17 19v2"/><path d="M15 8h4M15 11h3" stroke="#14953a"/>';
if(C.RB){C.RB.extra.push(()=>({tab:'Ansicht',group:'Ansichten',icon:ICON,label:'Varianten vergleichen',title:'Basis und Variante nebeneinander: Plan, Flächen, Kosten (Annahme) und Prüfung, Unterschiede farbig',run(){VV.on?close():open()},on:()=>VV.on}));
 C.RB.extra.push(()=>({tab:'Ansicht',group:'Ansichten',icon:'<path d="M6 3v12"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M18 8.5c0 6-12 3-12 7"/>',label:'Variante aus diesem Stand',title:'Aktuellen Stand als neue Variante abzweigen (Name-Vorschlag «B»)',run(){const r=branch(suggest());if(r&&VV.on){VV.b=r;calc()}}}))}
C.varvergleich={open,close,branch,calc,vorschlag:suggest,get st(){return VV}};// mod:aufr vorschlag (Statusleiste «+ Variante …»)
