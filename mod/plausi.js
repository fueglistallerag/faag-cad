// mod:plausi – Plausibilitätsprüfung (Christian 19.12.2026, Bilder nach «Geschoss duplizieren»): Garagentor, Aussentür
// oder bodentiefes Fenster in einem Geschoss über Terrain ohne Balkon/Terrasse/Absturzsicherung, Treppe ins Leere.
// Meldungen gehen in die Live-Prüfung (HOOKS.checks → mod/hintergrund.js: Marke im Plan, Klick = Schnellkorrektur).
// Absturzsicherung (SIA 358, Annahme Büro): nötig ab Absturzhöhe > 1.00 m und Brüstung < 1.00 m, Schutzhöhe 1.00 m;
// massive Brüstung ab 20 cm Wandstärke: 0.90 m genügen. Abhilfe mit einem Klick: französischer Balkon (Glas),
// Staketengeländer (beide aussen vor der Öffnung) oder Brüstung innen (Glas mit Handlauf). Gespeichert an der Öffnung
// (o.asi = 'glas' | 'stak' | 'bru'), dargestellt in Grundriss, Fassade/Schnitt und 3D.
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const f2=v=>(Math.round(v*100)/100).toFixed(2),cmv=v=>Math.round(v*100);
const SH=1.0;// Schutzhöhe
const QA='SIA 358 (Absturzsicherung: ab Absturzhöhe 1.00 m, Schutzhöhe 1.00 m; Annahme Büro)';
const QZ='Plausibilität (Büroregel: Tor/Aussentür braucht Zufahrt bzw. Balkon/Terrasse)';
const QT='Plausibilität (Büroregel: Treppe braucht oben ein Geschoss mit Raum)';
export const ASI={glas:'Französischer Balkon (Glas)',stak:'Staketengeländer',bru:'Brüstung innen (Glas)'};

/* ---------- Hilfen ---------- */
const isAW=w=>!!(w&&C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm'));
const num=v=>v===''||v==null||isNaN(+v)?null:+v;
// Terrain: Grundlagen der Prüfung (Terrain mittel) oder Gelände, sonst ±0.00
function terrain(){const M=C.M,v=num(M.pruef&&M.pruef.ter);if(v!=null)return v;const s=M.site||M.gelaende||M.terrain;if(s){const z=num(s.mittel??s.terrainMittel??s.ter??s.z);if(z!=null)return z}return 0}
function geo(o){const M=C.M,w=M.walls.find(x=>x.id===o.wall);if(!w)return null;const I=C.infC.get(w.id)||C.info(w),L=C.lvOf(w.lv);if(!I||!L)return null;
 const n=I.ly.length,sgIn=Math.sign(I.d[0]-I.d[n])||1;return{w,I,L,n,sgIn,sgO:-sgIn,dIn:I.d[0],dOut:I.d[n],lo:o.t-o.w/2,hi:o.t+o.w/2,T:Math.abs(I.d[n]-I.d[0])}}
let ANA;// Umriss je Geschoss (mod/huelle.js), während einer Prüfung nur einmal geholt
const ana=()=>{if(ANA!==undefined)return ANA;try{return C.huelle&&C.huelle.ana()}catch(e){return null}};
// liegt vor der Öffnung (aussen) ein Balkon, eine Terrasse oder ist die Wand gar keine Fassade?
function davor(o,g){const M=C.M,li=M.levels.indexOf(g.L),P=C.pt(g.I,o.t,g.dOut+g.sgO*.6);
 if(M.rooms.some(r=>r.lv===g.L.id&&/balkon|terrass|loggia|sitzplatz|laube|veranda/i.test(r.name||'')&&C.inPoly(P,r.poly)))return'balkon';
 const A=ana();
 if(A){const k=A.at(P);if(k>=0){if(A.IN[li]&&A.IN[li][k])return'innen';// Wand liegt innen (anderer Gebäudeteil davor)
   for(let j=li-1;j>=0;j--){const lj=M.levels[j];if(A.IN[j]&&A.IN[j][k]&&Math.abs(lj.z+lj.h-g.L.z)<.35)return'terrasse'}}}
 return null}
const isGar=o=>o.ea==='garage';
const isTuer=o=>o.kind==='tuer'&&o.art!=='nische';
const isFen=o=>o.kind==='fenster'&&o.ea!=='kellerfenster';
function need(o,g){return g.T>=.2-1e-3?.9:SH}// massive Brüstung ab 20 cm: 0.90 m
function befund(o){if(!(isGar(o)||isTuer(o)||isFen(o)))return null;const g=geo(o);if(!g||!isAW(g.w))return null;
 const hA=g.L.z-terrain();if(hA<=1.0+1e-3)return null;const d=davor(o,g);if(d)return null;
 if(isGar(o))return{k:'gar',g,hA};
 if(o.asi)return null;
 if(isTuer(o))return{k:'tuer',g,hA};
 const sill=(+o.sill||0)+C.rvS(o,'u')/* mod:rahmenverb UK Fenster */;if(sill<need(o,g)-.005)return{k:'fen',g,hA,sill,bt:sill<.3};
 return null}
const nm=o=>C.on(o);
function msg(b,o){const L=b.g.L;
 if(b.k==='gar')return['f',`${L.name} · Garagentor ${nm(o)}: keine Zufahrt – liegt ${f2(b.hA)} m über Terrain.`,o.id,QZ];
 if(b.k==='tuer')return['f',`${L.name} · ${nm(o)}: Aussentür führt ${f2(b.hA)} m über Terrain ins Freie – kein Balkon, keine Terrasse.`,o.id,QZ+'; '+QA];
 return['f',`${L.name} · ${nm(o)}: Absturzsicherung fehlt – ${b.bt?'bodentiefes Fenster':'Brüstung '+cmv(b.sill)+' cm'}, Absturzhöhe ${f2(b.hA)} m, kein Balkon (Schutzhöhe 1.00 m).`,o.id,QA]}
function stairEnd(st){try{const G=C.STX.shape(st),E=G.at(G.tot);return{c:E.c,d:E.d}}catch(e){}try{const G=C.stairGeo(st);return{c:G.P(G.c.L,0),d:st.dir}}catch(e){return null}}
function stairMsg(st){const M=C.M,li=M.levels.findIndex(l=>l.id===st.lv);if(li<0)return null;const up=M.levels[li+1];
 if(!up)return['w',`Treppe ${st.id}: führt oben ins Leere – über ${C.lvOf(st.lv).name} gibt es kein Geschoss.`,st.id,QT];
 const E=stairEnd(st);if(!E)return null;const P=add(E.c,mul(E.d||[0,0],.3));
 const inRoom=M.rooms.some(r=>r.lv===up.id&&C.inPoly(P,r.poly));if(inRoom)return null;
 const A=ana();if(!A)return null;const k=A.at(P),ui=M.levels.indexOf(up);
 if(k>=0&&A.IN[ui]&&A.IN[ui][k])return null;
 return['w',`Treppe ${st.id}: führt oben ins Leere – im ${up.name} ist an dieser Stelle kein Raum.`,st.id,QT]}

/* ---------- Prüfung ---------- */
export function pruefen(){const M=C.M,out=[];C.joints();ANA=undefined;ANA=ana()||null;try{
 for(const o of M.open){try{const b=befund(o);if(b)out.push(msg(b,o))}catch(e){console.warn('plausi',e)}}
 for(const st of M.stairs||[]){try{const m=stairMsg(st);if(m)out.push(m)}catch(e){console.warn('plausi',e)}}
 }finally{ANA=undefined}return out}
H.checks.push(pruefen);

/* ---------- Schnellkorrekturen ---------- */
const opOf=c=>C.M.open.find(o=>o.id===c[2]);
function setAsi(o,t){o.asi=t;return `${ASI[t]} 1.00 m vor ${nm(o)} eingesetzt.`}
function zuFenster(o){const top=(+o.sill||0)+o.h;o.kind='fenster';for(const k of ['ea','art','typ','ft','nr','tpl'])delete o[k];o.tpl='frei';o.sill=SH;o.h=Math.max(.6,Math.round((top-SH)*100)/100);o.lage=o.lage||'mw';o.mat=o.mat||'Holz-Metall';
 return `In ein Fenster umgewandelt: ${cmv(o.w)}/${cmv(o.h)} cm, Brüstung 1.00 m.`}
function bruestung(o){const top=(+o.sill||0)+o.h;o.sill=SH;o.h=Math.max(.4,Math.round((top-SH)*100)/100);return `${nm(o)}: Brüstung auf 1.00 m erhöht.`}
function weg(id){const el=C.findAny(id),t=el&&el.kind?nm(el):'Treppe '+id;if(C.sel===id)C.sel=null;if(C.hl&&C.hl.delete)C.hl.delete(id);return C.del(id)?`${t} gelöscht.`:null}
const RA=/: Absturzsicherung fehlt/,RT=/: Aussentür führt .* ins Freie/,RG=/· Garagentor .*: keine Zufahrt/,RS=/^Treppe \S+: führt oben ins Leere/;
export const FIXES=[
 [new RegExp(RA.source+'|'+RT.source),'Französischer Balkon (Glas)',c=>{const o=opOf(c);return o?setAsi(o,'glas'):null}],
 [new RegExp(RA.source+'|'+RT.source),'Staketengeländer',c=>{const o=opOf(c);return o?setAsi(o,'stak'):null}],
 [RA,'Brüstung innen (Glas)',c=>{const o=opOf(c);return o?setAsi(o,'bru'):null}],
 [RA,'Brüstung auf 1.00 m erhöhen',c=>{const o=opOf(c);return o?bruestung(o):null}],
 [new RegExp(RT.source+'|'+RG.source),'In Fenster umwandeln',c=>{const o=opOf(c);return o?zuFenster(o):null}],
 [new RegExp(RT.source+'|'+RG.source),'Löschen',c=>weg(c[2])],
 [RS,'Treppe löschen',c=>weg(c[2])]];
if(C.hgFix)C.hgFix.push(...FIXES);
if(C.pruefInfo){const v0=C.pruefInfo.vorschlag,s0=C.pruefInfo.themaOf;
 C.pruefInfo.vorschlag=c=>RA.test(c[1])?'Französischer Balkon, Staketengeländer oder Brüstung innen einsetzen (Fenster anklicken, rechts) oder die Brüstung auf 1.00 m erhöhen.':
  RT.test(c[1])?'Balkon/Terrasse vorsehen, eine Absturzsicherung einsetzen, die Tür in ein Fenster umwandeln oder löschen.':
  RG.test(c[1])?'Garagentor ins Erdgeschoss setzen, in ein Fenster umwandeln oder löschen.':
  RS.test(c[1])?'Geschoss darüber anlegen bzw. dort einen Raum zeichnen, oder die Treppe löschen.':v0(c);
 if(s0)C.pruefInfo.themaOf=c=>RA.test(c[1])||RT.test(c[1])||RG.test(c[1])||RS.test(c[1])?'Plausibilität und Absturzsicherung':s0(c)}

/* ---------- Eigenschaften rechts: Meldung mit Knöpfen, Art der Absturzsicherung ---------- */
const css=document.createElement('style');css.textContent=`
.plabox{margin:8px 0;padding:7px 8px;border:1px solid #d0021b;border-left-width:4px;border-radius:8px;background:#fff5f5;font-size:12px;line-height:1.35}
.plabox.ok{border-color:#9bbad6;background:#f4f8fc}.plabox b{display:block;margin-bottom:3px}.plabox .r{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.plabox button{font:inherit;font-size:11.5px;padding:3px 7px;border:1px solid #bbb;border-radius:6px;background:#fff;cursor:pointer}.plabox button:hover{border-color:var(--akzent,#0a84ff);color:var(--akzent,#0a84ff)}
.plabox button.on{background:var(--akzent,#0a84ff);border-color:var(--akzent,#0a84ff);color:#fff}`;
document.head.appendChild(css);
H.propsAdd.push((el,id)=>{if(!el||C.kindOf(id)==null)return'';
 if(C.kindOf(id)==='stair'){const m=stairMsg(el);return m?`<div class="plabox" data-plab="${C.esc(id)}"><b>Treppe führt ins Leere</b>${C.esc(m[1].replace(/^Treppe \S+: /,''))}<div class="r"><button data-pla="del">Treppe löschen</button></div></div>`:''}
 if(C.kindOf(id)!=='open')return'';const b=befund(el);
 if(b){const m=msg(b,el),L=FIXES.filter(([r])=>r.test(m[1]));
  return `<div class="plabox" data-plab="${C.esc(id)}"><b>${b.k==='fen'?'Absturzsicherung fehlt':b.k==='gar'?'Garagentor ohne Zufahrt':'Aussentür ins Freie'}</b>${C.esc(m[1].replace(/^[^:]*: /,''))}<div class="r">${L.map((F,i)=>`<button data-pla="fix" data-i="${FIXES.indexOf(F)}">${C.esc(F[1])}</button>`).join('')}</div></div>`}
 if(el.asi){const g=geo(el);if(!g)return'';
  return `<div class="plabox ok" data-plab="${C.esc(id)}"><b>Absturzsicherung 1.00 m</b><div class="r">${Object.entries(ASI).filter(([k])=>k!=='bru'||isFen(el)).map(([k,v])=>`<button data-pla="asi" data-v="${k}" class="${el.asi===k?'on':''}">${C.esc(v)}</button>`).join('')}<button data-pla="asi" data-v="">Entfernen</button></div></div>`}
 return''});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pla]');if(!b)return;const box=b.closest('[data-plab]'),id=box&&box.dataset.plab,el=id&&C.findAny(id);if(!el)return;e.stopPropagation();
 let r=null;const a=b.dataset.pla;
 if(a==='asi'){if(b.dataset.v){el.asi=b.dataset.v;r=ASI[el.asi]+' eingesetzt.'}else{delete el.asi;r='Absturzsicherung entfernt.'}}
 else if(a==='del'){r=weg(id);if(r)C.select(null)}
 else if(a==='fix'){const F=FIXES[+b.dataset.i],m=C.kindOf(id)==='open'?(()=>{const bf=befund(el);return bf&&msg(bf,el)})():null;if(!F||!m)return;r=F[2](m);if(/gelöscht/.test(r||''))C.select(null)}
 if(r==null)return;C.commit();C.refresh&&C.refresh();C.say(r)},true);
// Rechtsklick auf die Öffnung
H.ctx=H.ctx||[];
H.ctx.push((el,id)=>{if(!el||C.kindOf(id)!=='open')return null;const b=befund(el);const L=[];
 if(b){const m=msg(b,el);for(const F of FIXES.filter(([r])=>r.test(m[1])))L.push({t:F[1],f:()=>{const r=F[2](m);if(r==null)return;if(/gelöscht/.test(r))C.select(null);C.commit();C.say(r)}})}
 else if(el.asi)L.push({t:'Absturzsicherung entfernen',f:()=>{delete el.asi;C.commit();C.say('Absturzsicherung entfernt.')}});
 return L.length?L:null});

/* ---------- Grundriss ---------- */
H.planDraw.push(lv=>{const M=C.M;let o='';
 for(const x of M.open){if(!x.asi)continue;const g=geo(x);if(!g||g.w.lv!==lv)continue;const {I,lo,hi,dOut,dIn,sgO,sgIn}=g,P=(t,d)=>C.W2S(C.pt(I,t,d)),isS=C.sel===x.id||(C.hl&&C.hl.has(x.id)),col=isS?'#0a84ff':'#111',lw=C.lw;
  const rect=(t0,t1,d0,d1,fill,wd)=>`<polygon points="${[P(t0,d0),P(t1,d0),P(t1,d1),P(t0,d1)].map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="${fill}" stroke="${col}" stroke-width="${lw(wd)}"/>`;
  const line=(t0,d0,t1,d1,wd)=>{const a=P(t0,d0),b=P(t1,d1);return`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="${lw(wd)}"/>`};
  let s='';
  if(x.asi==='glas'){s+=rect(lo-.03,hi+.03,dOut+sgO*.04,dOut+sgO*.07,'#d6e8f5',.25)}
  else if(x.asi==='stak'){s+=line(lo-.03,dOut+sgO*.055,hi+.03,dOut+sgO*.055,.35);if(C.scale<=50){const n=Math.max(2,Math.round((hi-lo)/.12));for(let k=0;k<=n;k++){const t=lo+(hi-lo)*k/n,c=P(t,dOut+sgO*.055),r=Math.max(.6,.012*C.pv.s);s+=`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${col}"/>`}}
   for(const t of [lo-.03,hi+.03])s+=line(t,dOut,t,dOut+sgO*.055,.25)}
  else if(x.asi==='bru'){s+=rect(lo,hi,dIn+sgIn*.02,dIn+sgIn*.05,'#d6e8f5',.25)}
  o+=`<g class="plasi" data-plasi="${x.id}" pointer-events="none">${s}</g>`}
 return o});

/* ---------- Fassade / Schnitt ---------- */
H.elevData.push(({items})=>{const add_=[];for(const it of items){if((it.t!=='w'&&it.t!=='d')||!it.o||!it.o.asi)continue;const o=it.o,g=geo(o);if(!g)continue;
  const z0=g.L.z,z1=z0+SH,vor=o.asi==='bru'?!it.aus:it.aus,ex=o.asi==='bru'?0:.03,u0=it.u0-ex-(it.l0??it.lap??0),u1=it.u1+ex+(it.l1??it.lap??0);
  add_.push({t:'p',d:vor?it.d-.04:it.d+.02,pts:[[u0,z0+.02],[u1,z0+.02],[u1,z1],[u0,z1]],u0,u1,z0,z1,fill:o.asi==='stak'?'none':'#d6e8f5',plasi:o,vor})}
 items.push(...add_)});
H.elevDraw.push(D=>{let s='';const lw=C.lw,P=(u,z)=>C.W2S([u,z]).map(v=>v.toFixed(1)).join(','),L=(a,b,c,d,wd)=>`<path d="M${P(a,b)}L${P(c,d)}" fill="none" stroke="#222" stroke-width="${lw(wd)}" pointer-events="none"/>`;
 for(const i of D.items||[]){if(!i.plasi||!i.vor)continue;const {u0,u1,z0,z1}=i;s+=L(u0,z1,u1,z1,.5);// Handlauf
  if(i.plasi.asi==='stak'){const n=Math.max(2,Math.round((u1-u0)/.12));s+=L(u0,z0+.1,u1,z0+.1,.25);for(let k=0;k<=n;k++){const u=u0+(u1-u0)*k/n;s+=L(u,z0+.02,u,z1,.13)}}}
 return s});

/* ---------- 3D ---------- */
let MAT=null;const mats=()=>MAT||(MAT={glas:new C.THREE.MeshStandardMaterial({color:0x9cc6e2,transparent:true,opacity:.38,roughness:.08,metalness:0,depthWrite:false}),
 metall:new C.THREE.MeshStandardMaterial({color:0x3b4048,roughness:.45,metalness:.3}),sel:new C.THREE.MeshStandardMaterial({color:0x7fb6ff})});
H.build3.push((model3,{li,pick})=>{const M=C.M,grp={};const G=k=>grp[k]=grp[k]||{a:[],ids:[]};
 for(const x of M.open){if(!x.asi)continue;const g=geo(x);if(!g)continue;const i=M.levels.indexOf(g.L);if(C.cutTop&&i>li)continue;
  const {I,lo,hi,dOut,dIn,sgO,sgIn}=g,z0=g.L.z,z1=z0+SH,isS=C.sel===x.id,P=(t,d)=>C.pt(I,t,d),R=(t0,t1,a0,a1)=>{const A=Math.min(a0,a1),B=Math.max(a0,a1);return[P(t0,A),P(t1,A),P(t1,B),P(t0,B)]};
  const box=(k,t0,t1,a0,a1,za,zb)=>{const b=G(isS?'sel':k);C.prism(b.a,b.ids,x.id,R(t0,t1,a0,a1),za,zb)};
  if(x.asi==='glas'){const a=dOut+sgO*.05,b=dOut+sgO*.07;box('glas',lo-.03,hi+.03,a,b,z0+.08,z1-.04);box('metall',lo-.05,hi+.05,a-sgO*.01,b+sgO*.01,z1-.04,z1);for(const t of [lo-.05,hi+.01])box('metall',t,t+.04,dOut,a,z0+.3,z0+.36)}
  else if(x.asi==='stak'){const a=dOut+sgO*.04,b=dOut+sgO*.08,n=Math.max(2,Math.round((hi-lo)/.12));box('metall',lo-.05,hi+.05,a,b,z1-.04,z1);box('metall',lo-.05,hi+.05,a,b,z0+.08,z0+.12);
   for(let k=0;k<=n;k++){const t=lo-.03+(hi-lo+.06)*k/n;box('metall',t-.008,t+.008,a+sgO*.012,b-sgO*.012,z0+.08,z1-.04)}for(const t of [lo-.05,hi+.01])box('metall',t,t+.04,dOut,a,z0+.3,z0+.36)}
  else if(x.asi==='bru'){const a=dIn+sgIn*.03,b=dIn+sgIn*.05;box('glas',lo,hi,a,b,z0,z1-.04);box('metall',lo,hi,a-sgIn*.01,b+sgIn*.01,z1-.04,z1)}}
 const MC=mats();
 for(const [k,b] of Object.entries(grp)){if(!b.a.length)continue;const g=new C.THREE.BufferGeometry();g.setAttribute('position',new C.THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();
  const m=new C.THREE.Mesh(g,MC[k]);m.userData.std=MC[k];m.castShadow=k!=='glas';m.receiveShadow=true;m.userData.ids=b.ids;m.name='plausi_'+k;if(k==='glas')m.renderOrder=2;model3.add(m);pick.push(m)}});

/* ---------- Befehle / Claude ---------- */
H.commands.push(s=>{if(!/^(absturzsicherung|französischer balkon|gelaender|geländer)( (glas|staketen|innen|weg|entfernen))?$/.test(s))return;
 const o=C.M.open.find(x=>x.id===C.sel);if(!o||!/^(fenster|tuer)$/.test(o.kind))return 'Zuerst ein Fenster oder eine Tür anwählen.';
 if(/weg|entfernen/.test(s)){delete o.asi;C.commit();return 'Absturzsicherung entfernt.'}
 const t=/staketen|^gel/.test(s)?'stak':/innen/.test(s)?'bru':'glas';const r=setAsi(o,t);C.commit();return r});
C.plausi={pruefen,befund,ASI,FIXES,terrain};
