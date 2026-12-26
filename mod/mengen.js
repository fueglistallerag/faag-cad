// Aufbauten, Oberflächen und Mengen (mod:mengen)
// 1. Aufbauten-Legende: «im Plan beschriften» (wie bisher) oder «als Tabelle» – dann im Plan nur Kürzel (AW1, IW1, B1, D1)
//    und eine Tabelle neben dem Plan bzw. auf dem Planblatt mit allen Schichten (Material, Stärke mm).
// 2. Oberflächen je Raum (Boden/Wand/Decke) aus dem Katalog, Vorgaben je Nutzung, mehrere Räume aufs Mal.
// 3. Plattenflächen auf Wänden in der Wandabwicklung (bis 2.10 m, raumhoch, aufziehen) mit Format, Fuge, Startpunkt, Fugenplan.
// 4. Mengenliste nach BKP (SN 506 500): m² je Raum und Oberfläche, Wände je Typ, Stück Fenster/Türen; Export CSV/XLSX.
// 5. IFC: Raumoberflächen und Plattenflächen als IfcCovering (FLOORING/CLADDING/CEILING) mit Material und Fläche.
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??''));
const mm=x=>String(Math.round(x*1000)),f2=v=>(Math.round(v*100)/100).toFixed(2);
const DB=.28;// Betondecke wie im Kern
H.stampRows=H.stampRows||[];H.ifcLevel=H.ifcLevel||[];H.abwGeo=H.abwGeo||[];H.ctx=H.ctx||[];

/* ---------- Katalog ---------- */
// [Name, BKP, Arbeitsgattung, Stärke m]
const KAT={
 b:[['Parkett','281.7','Bodenbeläge aus Holz',.015],['Platten','281.6','Bodenbeläge Plattenarbeiten',.015],['Naturstein','281.6','Bodenbeläge Plattenarbeiten',.02],['Laminat','281.7','Bodenbeläge aus Holz',.01],['Vinyl','281.2','Bodenbeläge Kunststoff/Textil',.005],['Linoleum','281.2','Bodenbeläge Kunststoff/Textil',.004],['Teppich','281.2','Bodenbeläge Kunststoff/Textil',.008],['Fugenloser Belag','281.1','Fugenlose Bodenbeläge',.004],['Kunstharz','281.1','Fugenlose Bodenbeläge',.004],['Hartbeton','281.1','Fugenlose Bodenbeläge',.02],['Zementüberzug','281.1','Fugenlose Bodenbeläge',.02]],
 w:[['Abrieb','271.0','Innere Verputzarbeiten',.015],['Weissputz','271.0','Innere Verputzarbeiten',.01],['Gipsglattstrich','271.0','Innere Verputzarbeiten',.003],['Anstrich','285.1','Innere Malerarbeiten',0],['Platten','282.4','Wandbeläge Plattenarbeiten',.01],['Tapete/Vlies','285.1','Innere Malerarbeiten',0],['Sichtbeton','','ohne Belag',0],['Sichtmauerwerk','','ohne Belag',0],['roh','','ohne Belag',0]],
 d:[['Weissputz','271.0','Innere Verputzarbeiten',.01],['Gipsglattstrich','271.0','Innere Verputzarbeiten',.003],['Abrieb','271.0','Innere Verputzarbeiten',.01],['Anstrich','285.1','Innere Malerarbeiten',0],['Gipsdecke abgehängt','271.1','Spezielle Gipserarbeiten',.0125],['Holz','283.0','Deckenbekleidungen',.02],['Sichtbeton','','ohne Belag',0],['roh','','ohne Belag',0]]};
const katOf=(f,n)=>KAT[f].find(k=>k[0]===n)||(f==='b'&&C.auswahl&&(k=>k&&[n,...k.slice(1)])(KAT.b.find(k=>C.auswahl.artVon(k[0])&&C.auswahl.artVon(k[0])===C.auswahl.artVon(n))))/* «Parkett Eiche geölt» zählt wie Parkett */||[n,f==='b'?'281.0':f==='w'?'271.0':'271.0',f==='b'?'Bodenbeläge':'Oberflächen',.01];
const BKPN={'211':'Baumeisterarbeiten','221':'Fenster, Aussentüren','271':'Gipserarbeiten','272':'Metallbauarbeiten','273':'Schreinerarbeiten (Innentüren)','276':'Innere Abschlüsse, Vorhangschienen',/* mod:schienen */'281':'Bodenbeläge','282':'Wandbeläge, Wandbekleidungen','283':'Deckenbekleidungen','285':'Innere Oberflächenbehandlungen'};
const FORMATE=['60×30','30×60','60×60','30×30','20×20','10×10','60×120','20×40','15×15'];
const plf=r=>Object.assign({fb:.6,fh:.3,fu:.003,sx:'l',sz:'u'},r.plf||{});// Bürostandard 30/60 quer (Christian 25.12.2026)
const pform=(r,q)=>{if(q.f)return{sx:'l',sz:'u',fu:0,...q.f};const f=plf(r);if(f.sx==='a')f.xa=plStart(r,q,f);return f};// eigene Platte einer Fläche (Mosaik, Sujet), sonst die des Raums
// spätere Flächen mit eigener Platte liegen über den früheren und sparen sie aus
const ueber=(r,q)=>{const i=r.pl.indexOf(q);return r.pl.filter((x,j)=>j>i&&x.f&&x.w===q.w).map(x=>({x0:x.x0,x1:x.x1,z0:x.z0,z1:x.z1}))};
const kurzF=f=>{const a=Math.min(f.fb,f.fh),b=Math.max(f.fb,f.fh),c=v=>+(v*100).toFixed(1);return c(a)+'×'+c(b)};
const ofl=r=>{const [b,w,d]=C.bwd(r);return{b,w,d,w2:r.fw2||'Abrieb'}};
const KOST={Parkett:'Parkett',Laminat:'Parkett',Platten:'Platten',Naturstein:'Platten'};// für «Kosten nach BKP» (mod/austausch.js liest r.belag)

/* ---------- Aufbauten mit Kürzeln ---------- */
const isAW=t=>C.WT[t]&&C.WT[t].layers.some(l=>l[0]==='daemm');
let AC=null;
function aufbauten(){if(AC&&AC.v===C.VER&&AC.n===C.M.rooms.length+'/'+C.M.walls.length)return AC;
 const W=[],B=[],D=[],kz=new Map(),room=new Map();const used=new Set(C.M.walls.map(w=>w.type));let a=0,i=0;
 for(const [k,t] of Object.entries(C.WT)){if(!used.has(k))continue;const aw=isAW(k),pz=t.putz||[0,0],L=[];
  if(pz[0])L.push([aw?'Innenputz':'Putz',pz[0]]);for(const l of t.layers)L.push([l[2]||C.MATNAME[l[0]]||l[0],l[1]]);/* mod:typen Schichtbezeichnung */if(pz[1])L.push([aw?'Aussenputz':'Putz',pz[1]]);
  const x={kz:aw?'AW'+(++a):'IW'+(++i),art:'Wand',name:t.name,L};W.push(x);kz.set('W:'+k,x.kz)}
 const LV=C.M.levels;
 LV.forEach((lv,li)=>{for(const r of C.M.rooms.filter(r=>r.lv===lv.id)){
  // Boden: wie die Schnittbeschriftung (mod/details.js), damit das Kürzel dort dasselbe ist
  let L=[];for(const [,t,n] of C.FAUF)L.push([n==='Belag'?C.bwd(r)[0]:n,t]);const st=li===0?.25:DB;L.push([li===0?'Bodenplatte Beton':'Betondecke',st]);if(li>0)L.push(['Weissputz',.01]);
  let key='B:'+L.map(q=>q[0]+' '+mm(q[1])).join('|');
  if(C.bodenZeilen){/* gleiche Zeilen wie die Schnittbeschriftung (Bodenaufbau je Geschoss, Plattentyp, Teil ohne Keller) */const c=C.polyCentroid?C.polyCentroid(r.poly):r.poly.reduce((a,q)=>[a[0]+q[0]/r.poly.length,a[1]+q[1]/r.poly.length],[0,0]);
   const gr=!!(C.unterbau&&li>0&&C.unterbau.grund(li).some(P=>C.inPoly(c,P[0])&&!P.slice(1).some(h=>C.inPoly(c,h))));const Z=C.bodenZeilen(r,li,gr).L;
   key='B:'+Z.join('|');L=Z.map(z=>{const m=z.match(/^(.*)\s(\d+)$/);return m?[m[1],+m[2]/1000]:[z,0]})}let x=B.find(q=>q.key===key);if(!x){x={kz:'B'+(B.length+1),art:'Boden',key,name:'Boden '+C.bwd(r)[0]+(li===0?' auf Bodenplatte':''),L};B.push(x);kz.set(key,x.kz)}
  const fd=ofl(r).d,kd=katOf('d',fd),LD=(kd[3]?[[fd,kd[3]]]:[[fd,0]]).concat([['Betondecke',DB]]),dk='D:'+fd;let y=D.find(q=>q.key===dk);if(!y){y={kz:'D'+(D.length+1),art:'Decke',key:dk,name:'Decke '+fd,L:LD};D.push(y);kz.set(dk,y.kz)}
  room.set(r.id,{B:x.kz,D:y.kz})}});
 const R=C.M.roof,RG=C.roofGeo&&C.roofGeo();if(R&&RG&&RG.typ==='sattel'){const L=C.RAUF.slice().reverse().map(([m,t,n])=>[n,t||Math.max(.08,(R.dicke||.3)-.17)]);const x={kz:'DA1',art:'Dach',name:'Steildach '+Math.round(R.neig||0)+'°',L};D.push(x);kz.set('DA',x.kz)}
 // Flachdach mit Dachtyp: gleiche Schichten wie im Schnitt, Dämmung im Gefälle mit kleinster und grösster Stärke
 else if(R&&RG&&C.flachdach){const t=C.flachdach.typ();if(t){const p=C.typen.parts(t),E=RG.entw,L=[...p.oben,p.trag,...p.unten].filter(l=>+l[1]>0).map(l=>{const n=l[2]||C.MATNAME[l[0]]||l[0];return E&&l[0]==='daemm'?[n+' im Gefälle '+Math.round(E.g*1000)/10+' %, '+mm(E.mind+C.dachw.RINNE.t)+' bis '+mm(E.dMax),0]:[n,+l[1]]});
  const x={kz:'DA1',art:'Dach',name:t.name||'Flachdach',L};D.push(x);kz.set('DA',x.kz)}}
 return AC={v:C.VER,n:C.M.rooms.length+'/'+C.M.walls.length,list:[...W,...B,...D],kz,room}}
C.aufTab=()=>C.M&&C.M.aufMode==='tab';
C.aufKz=key=>aufbauten().kz.get(key)||null;
function setMode(tab){C.M.aufMode=tab?'tab':undefined;C.commit();C.say(tab?'Aufbauten als Tabelle: im Plan nur Kürzel (AW1, IW1, B1, D1), die Schichten in der Tabelle daneben und auf dem Planblatt.':'Aufbauten wieder im Plan beschriftet.');if(C.RB&&C.RB.render)C.RB.render()}
// Raumstempel: B und D als Kürzel
H.stampRows.push((r,rows)=>{if(!C.aufTab())return;const k=aufbauten().room.get(r.id);if(!k)return;rows[0][1]=k.B;rows[2][1]=k.D});
// Grundriss: Wandkürzel als kleine Fahne auf der Wandachse
H.planDraw.push(lv=>{if(!C.aufTab()||C.scale>100||C.viewMode!=='plan')return'';const A=aufbauten(),T=C.T,fs=Math.max(7,T(2)),lw=C.lw(.13);let o='';
 for(const w of C.M.walls){if(w.lv!==lv||w.bg||w.ab)continue;const I=C.info(w);if(!I||I.L<1)continue;const k=A.kz.get('W:'+w.type);if(!k)continue;
  const ops=(C.opsOf(w)||[]);let t=null;for(const f of [.5,.3,.7,.2,.8,.12,.88]){const s=I.L*f;if(!ops.some(q=>Math.abs(q.t-s)<q.w/2+.35)){t=s;break}}if(t===null)continue;
  const p=C.W2S([w.a[0]+I.u[0]*t,w.a[1]+I.u[1]*t]),bw=k.length*fs*.62+fs*.6,bh=fs*1.3;
  o+=`<g data-aufk="${esc(k)}" pointer-events="none"><rect x="${(p[0]-bw/2).toFixed(1)}" y="${(p[1]-bh/2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="#fff" stroke="#111" stroke-width="${lw}"/><text x="${p[0].toFixed(1)}" y="${(p[1]+fs*.36).toFixed(1)}" font-size="${fs.toFixed(1)}" font-weight="700" text-anchor="middle" font-family="${C.FONT}">${esc(k)}</text></g>`}
 return o});

// Tabelle neben dem Plan (Bildschirm, Grundriss und Schnitt)
function tabHtml(){const A=aufbauten();return`<div class="mgth"><b data-mgt="zu" style="cursor:pointer" title="ein-/ausklappen">${TZU?'▸':'▾'} Aufbauten</b><button data-mgt="aus" title="Aufbauten wieder im Plan beschriften">im Plan beschriften</button></div>`+(TZU?'':'<table>'+
 A.list.map(x=>`<tr class="k"><td><b>${esc(x.kz)}</b></td><td colspan="2"><b>${esc(x.name)}</b></td></tr>`+x.L.map(l=>`<tr><td></td><td>${esc(l[0])}</td><td class="n">${l[1]?mm(l[1]):'–'}</td></tr>`).join('')).join('')+'</table><p>Stärken in mm, von innen nach aussen bzw. von oben nach unten.</p>')}
let TZU=false;
function tabBox(){let d=$('#mgTab');const on=C.aufTab()&&['plan','schnitt'].includes(C.viewMode);
 if(!on){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='mgTab';$('#plan').appendChild(d);d.addEventListener('click',e=>{const b=e.target.closest('[data-mgt]');if(!b)return;if(b.dataset.mgt==='zu'){TZU=!TZU;tabBox()}else setMode(false)});d.addEventListener('pointerdown',e=>e.stopPropagation())}
 const h=tabHtml();if(d.dataset.h!==h){d.innerHTML=h;d.dataset.h=h}}
H.refresh.push(tabBox);
// Planblatt: Tabelle mit allen Aufbauten
H.paper.push((S,exp,W,Hh,X0,Y0)=>{if(!C.aufTab()||S.aufTab==='aus'||!S.vps.some(q=>/^[ls]:/.test(q.v)))return'';const A=aufbauten();if(!A.list.length)return'';
 const F=C.FONT,lh=3.1,w=78,n=A.list.reduce((s,x)=>s+1+x.L.length,0),h=n*lh+9,pos=S.aufTab||'rp';
 const x0=pos==='ol'||pos==='ul'?24:W-14-w,y0=pos==='ul'?Hh-12-h:pos==='or'?44:pos==='ol'?14:Math.max(44,Y0-50-h);
 const t=(x,y,s,o='')=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="2.2" font-family="${F}" ${o}>${esc(s)}</text>`;
 let o=`<g data-auftab="1"><rect x="${x0}" y="${y0}" width="${w}" height="${h.toFixed(1)}" fill="#fff" stroke="#111" stroke-width=".25"/>`+t(x0+2,y0+4.4,'Aufbauten',`font-weight="700" font-size="2.6"`)+t(x0+w-2,y0+4.4,'mm','text-anchor="end" fill="#666"')+`<line x1="${x0}" y1="${y0+6}" x2="${x0+w}" y2="${y0+6}" stroke="#111" stroke-width=".18"/>`;
 let y=y0+6+lh*.85;for(const x of A.list){o+=t(x0+2,y,x.kz,'font-weight="700"')+t(x0+12,y,x.name.length>44?x.name.slice(0,43)+'…':x.name,'font-weight="600"');y+=lh;
  for(const l of x.L){o+=t(x0+12,y,l[0])+t(x0+w-2,y,l[1]?mm(l[1]):'–','text-anchor="end"');y+=lh}}
 return o+'</g>'});
H.sheetProps.push(S=>!C.aufTab()?'':C.row('Aufbauten-Tabelle',`<select data-mgs="auftab">${[['rp','rechts über Plankopf'],['or','oben rechts'],['ol','oben links'],['ul','unten links'],['aus','nicht zeigen']].map(([v,n])=>`<option value="${v}" ${(S.aufTab||'rp')===v?'selected':''}>${n}</option>`).join('')}</select>`));
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.mgs!=='auftab')return;const S=C.shCur&&C.shCur();if(!S)return;S.aufTab=t.value==='rp'?undefined:t.value;C.commit();C.renderPlan()});
// Umschalter in Ansicht › Darstellung
if(C.RB)C.RB.extra.push(()=>({tab:'Ansicht',group:'Darstellung',icon:'<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M3 14h18M9 4v16"/>',label:'Aufbauten als Tabelle',title:'Aufbauten im Plan nur mit Kürzel (AW1, IW1, B1, D1) und als Tabelle daneben bzw. auf dem Planblatt',run(){setMode(!C.aufTab())},on:()=>C.aufTab()}));

/* ---------- Rechtsklick ---------- */
function menu(x,y,items){closeMenu();const d=document.createElement('div');d.id='mgMenu';d.innerHTML=items.map((it,i)=>`<div class="it" data-mi="${i}">${esc(it.t)}</div>`).join('');document.body.appendChild(d);
 d.style.left=Math.min(x,innerWidth-260)+'px';d.style.top=Math.min(y,innerHeight-30-items.length*30)+'px';d.onpointerdown=e=>e.stopPropagation();d.oncontextmenu=e=>e.preventDefault();
 d.onclick=e=>{const b=e.target.closest('[data-mi]');if(!b)return;const it=items[+b.dataset.mi];closeMenu();it.f()}}
function closeMenu(){const d=$('#mgMenu');if(d)d.remove()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('#mgMenu'))closeMenu()},true);
const modeItem=()=>({t:C.aufTab()?'Aufbauten im Plan beschriften':'Aufbauten als Tabelle',f:()=>setMode(!C.aufTab())});
let RCL=null;
const onLabel=e=>{for(const g of C.svg.querySelectorAll('[data-aufbau],[data-aufk]')){const b=g.getBoundingClientRect();if(e.clientX>=b.left-2&&e.clientX<=b.right+2&&e.clientY>=b.top-2&&e.clientY<=b.bottom+2)return true}return false};
H.down.unshift((e,p)=>{if(e.button!==2||!['plan','schnitt'].includes(C.viewMode))return false;if(!onLabel(e))return false;RCL={x:e.clientX,y:e.clientY};return true});
H.up.unshift((e,p)=>{if(e.button!==2||!RCL)return false;const r=RCL;RCL=null;menu(r.x+2,r.y+2,[...(C.aufort?C.aufort.menu(r.x,r.y):[]),modeItem()]);return true});
H.ctx.push((el,id)=>{const k=id&&C.kindOf(id);if(k==='room')return[{t:'Oberflächen …',f:()=>{const ids=[...new Set([id,...[...C.hl].filter(i=>C.kindOf(i)==='room')])];openOfl(ids)}},modeItem()];if(k==='wall')return[modeItem()];return[]});

/* ---------- Oberflächen je Raum ---------- */
const sel3=(f,v,leer)=>`<select data-mgo="${f}">${leer?'<option value="">– unverändert –</option>':''}${KAT[f==="w2"?"w":f].map(k=>`<option ${k[0]===v?'selected':''}>${esc(k[0])}</option>`).join('')}</select>`;
function applyOfl(r,o){if(o.b){r.fb=o.b;r.belag=KOST[o.b]||'Hart'}if(o.w)r.fw=o.w;if(o.d)r.fd=o.d;if(o.w2)r.fw2=o.w2}
function vorgabe(r){delete r.fb;delete r.fw;delete r.fd;delete r.fw2;delete r.belag}
function openOfl(ids){closeOfl();const rs=C.M.rooms;const on=new Set(ids&&ids.length?ids:C.sel&&C.kindOf(C.sel)==='room'?[C.sel]:[]);
 const d=document.createElement('div');d.id='mgOfl';const one=on.size===1?rs.find(r=>on.has(r.id)):null,o=one?ofl(one):{};
 d.innerHTML=`<div class="hd"><b>Oberflächen</b><button data-mo="x">×</button></div><div class="bd">
 <div class="g"><label>Boden</label>${sel3('b',o.b,!one)}<label>Wand</label>${sel3('w',o.w,!one)}<label>Wand über Platten</label>${sel3('w2',o.w2,!one).replace('data-mgo="w2"','data-mgo="w2"').replace(/<option( selected)?>(Platten|Sichtbeton|Sichtmauerwerk)<\/option>/g,'')}<label>Decke</label>${sel3('d',o.d,!one)}</div>
 <p class="sub">Räume (mehrere wählbar):</p><div class="rl">${C.M.levels.map(lv=>`<div class="lvh">${esc(lv.name)}</div>`+rs.filter(r=>r.lv===lv.id).map(r=>{const q=ofl(r);return`<label><input type="checkbox" data-mr="${r.id}" ${on.has(r.id)?'checked':''}> ${esc(r.name)} <small>${esc(r.nutz)} · ${esc(q.b)} / ${esc(q.w)} / ${esc(q.d)}</small></label>`}).join('')).join('')}</div>
 <div class="btns"><button class="ib" data-mo="ok">Übernehmen</button><button class="ib" data-mo="std" title="Boden, Wand und Decke nach der Raumnutzung (Nasszelle: Platten, Wohnen: Parkett/Abrieb)">Vorgabe je Nutzung</button><button class="ib" data-mo="alle">alle Räume</button></div></div>`;
 document.body.appendChild(d);
 d.addEventListener('click',e=>{const b=e.target.closest('[data-mo]');if(!b)return;const a=b.dataset.mo,ch=[...d.querySelectorAll('[data-mr]:checked')].map(x=>x.dataset.mr),R=rs.filter(r=>ch.includes(r.id));
  if(a==='x'){closeOfl();return}if(a==='alle'){d.querySelectorAll('[data-mr]').forEach(x=>x.checked=true);return}
  if(!R.length){C.say('Zuerst Räume ankreuzen.');return}
  if(a==='std'){R.forEach(vorgabe);C.commit();closeOfl();C.say(R.length+' Räume: Oberflächen nach Nutzung.');return}
  const v={};d.querySelectorAll('[data-mgo]').forEach(s=>{if(s.value)v[s.dataset.mgo]=s.value});R.forEach(r=>applyOfl(r,v));C.commit();closeOfl();C.say('Oberflächen für '+R.length+(R.length===1?' Raum':' Räume')+' gesetzt.')})}
function closeOfl(){const d=$('#mgOfl');if(d)d.remove()}
// Raum gewählt: Oberflächen gleich rechts
H.propsAdd.push((el,id)=>{if(C.viewMode==='abw')return abwProps();if(!el||C.kindOf(id)!=='room')return'';const o=ofl(el);
 return`<p class="sub" style="margin-top:8px"><b>Oberflächen</b>${el.fb||el.fw||el.fd?'':' (Vorgabe nach Nutzung)'}</p>`+C.row('Boden',sel3('b',o.b).replace('data-mgo','data-mgr'))+C.row('Wand',sel3('w',o.w).replace('data-mgo','data-mgr'))+C.row('Decke',sel3('d',o.d).replace('data-mgo','data-mgr'))+
  `<div class="btns"><button class="ib" data-mga="ofl">Oberflächen …</button>${el.fb||el.fw||el.fd?'<button class="ib" data-mga="std">Vorgabe je Nutzung</button>':''}</div>`});
$('#props').addEventListener('change',e=>{const t=e.target;if(t.dataset.mgr){const r=C.M.rooms.find(x=>x.id===C.sel);if(!r)return;applyOfl(r,{[t.dataset.mgr]:t.value});C.commit()}
 else if(t.dataset.mgp){abwSet(t.dataset.mgp,t.value)}});
$('#props').addEventListener('click',e=>{const b=e.target.closest('[data-mga]');if(!b)return;const a=b.dataset.mga;
 if(a==='ofl'){openOfl([C.sel]);return}if(a==='std'){const r=C.M.rooms.find(x=>x.id===C.sel);if(r){vorgabe(r);C.commit()}return}abwAct(a,b)});
// neue Räume: Vorgaben aus den Werkzeugoptionen
const NEU={b:'',w:'',d:''};let KNOWN=null;
H.toolOpt.push(t=>t!=='room'?'':`<h4>Oberflächen neuer Räume</h4><div class="mgneu">${['b','w','d'].map(f=>`<label>${{b:'Boden',w:'Wand',d:'Decke'}[f]}<select data-mgn="${f}"><option value="">nach Nutzung</option>${KAT[f].map(k=>`<option ${k[0]===NEU[f]?'selected':''}>${esc(k[0])}</option>`).join('')}</select></label>`).join('')}</div><p class="sub">Nasszelle: Platten, Wohnen: Parkett/Abrieb. Später: Raum links oder Rechtsklick «Oberflächen …».</p>`);
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.mgn!==undefined)NEU[t.dataset.mgn]=t.value});
H.start.push(()=>{KNOWN=new Set(C.M.rooms.map(r=>r.id))});
H.refresh.push(()=>{if(!KNOWN){KNOWN=new Set(C.M.rooms.map(r=>r.id));return}let ch=false;for(const r of C.M.rooms){if(KNOWN.has(r.id))continue;KNOWN.add(r.id);if(NEU.b||NEU.w||NEU.d){applyOfl(r,NEU);ch=true}}if(ch)setTimeout(()=>C.commit(),0)});

/* ---------- Plattenflächen in der Wandabwicklung ---------- */
// r.pl=[{w,x0,x1,z0,z1}] je Wand der Abwicklung (A, B, C … von innen), r.plf={fb,fh,fu,sx,sz} Format/Fuge/Start für den Raum
const curAbw=()=>{const a=C.abwOf&&C.abwOf(C.abwCur&&C.abwCur());const W=a&&C.abwWalls(a);return W?{a,W,r:W.r}:null};
const GAP=.9;
const xOff=W=>{let X=0;return W.ws.map(w=>{const x=X;X+=w.L+GAP;return x})};
// freie Teilflächen einer Plattenfläche (ohne Öffnungen): Streifen [xa,xb,za,zb]
function minus(a,b,iv){let out=[[a,b]];for(const [c,d] of iv){const n=[];for(const [p,q] of out){if(d<=p||c>=q){n.push([p,q]);continue}if(c>p)n.push([p,c]);if(d<q)n.push([d,q])}out=n}return out.filter(([p,q])=>q-p>1e-6)}
function cells(q,w,Hh,occ){const x0=Math.max(0,q.x0),x1=Math.min(w.L,q.x1),z0=Math.max(0,q.z0),z1=Math.min(Hh,q.z1);if(x1-x0<1e-4||z1-z0<1e-4)return{x0,x1,z0,z1,ops:[],R:[]};
 const ops=w.ops.concat(occ||[]).filter(o=>o.x1>x0&&o.x0<x1&&o.z1>z0&&o.z0<z1),xs=[...new Set([x0,x1,...ops.flatMap(o=>[o.x0,o.x1])].filter(v=>v>=x0&&v<=x1).map(v=>+v.toFixed(4)))].sort((a,b)=>a-b),R=[];
 for(let i=0;i<xs.length-1;i++){const xa=xs[i],xb=xs[i+1],xm=(xa+xb)/2;for(const [za,zb] of minus(z0,z1,ops.filter(o=>o.x0<xm&&o.x1>xm).map(o=>[o.z0,o.z1])))R.push([xa,xb,za,zb])}
 return{x0,x1,z0,z1,ops,R}}
const cellArea=c=>c.R.reduce((s,q)=>s+(q[1]-q[0])*(q[3]-q[2]),0);
// Fugen einer Plattenfläche für Abwicklung und Nasszellenplan: Z waagrecht, V senkrecht [x,z0,z1]; q.ox/q.oz Versatz von Hand, f.vb Verband (mod/auswahl.js)
// Start «ohne schmale Streifen» (Vorschlag, bleibt verschiebbar): Wandflächen mit gleicher Richtung, die nur ein Absatz bis 60 cm trennt (Vorwand), bekommen
// ein gemeinsames Fugenraster, möglichst mittig und mit Randstücken ab 1/3 Platte. Geht das gemeinsam nicht, wird jede Fläche für sich eingeteilt. Ergebnis ab Wandanfang
const PLS=new Map();let PLV=-1,PLM=null;
function plStart(r,q,f){if(PLV!==C.VER||PLM!==C.M){PLS.clear();PLV=C.VER;PLM=C.M}const key=JSON.stringify([r.poly,(r.pl||[]).map(p=>[p.w,p.x0,p.x1,p.f?1:0]),f.fb,f.fu,f.vb]);let T=PLS.get(key);if(!T){T=plRaster(r,f);PLS.set(key,T)}const k=(r.pl||[]).indexOf(q);return k>=0&&T[k]!==undefined?T[k]:q.x0}
function plRaster(r,f){let P=r.poly.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length,B=f.fb+(f.fu||0),out=[],K=P.map((a,i)=>{const b=P[(i+1)%n],d=[a[0]-b[0],a[1]-b[1]],L=Math.hypot(...d)||1e-9;return{b,L,u:[d[0]/L,d[1]/L]}}),gr=new Array(n).fill(-1);if(!(B>.005))return out;
 const dt=(p,q)=>p[0]*q[0]+p[1]*q[1];
 for(let i=0;i<n;i++)if(gr[i]<0){gr[i]=i;for(let j=i;;){const s=(j+1)%n,t=(j+2)%n;if(gr[s]<0&&dt(K[j].u,K[s].u)>.99){gr[s]=i;j=s;continue}if(K[s].L>.6||gr[t]>=0||dt(K[j].u,K[t].u)<.99)break;gr[t]=i;j=t}}
 {let j=0;for(const s=n-1,v=n-2;n>3&&j<1;j++)if(K[s].L<=.6&&dt(K[v].u,K[0].u)>.99&&gr[v]!==gr[0]){const g=gr[v];for(let i=0;i<n;i++)if(gr[i]===gr[0]&&i!==v)gr[i]=g}}
 if(gr[n-1]!==gr[0]&&dt(K[n-1].u,K[0].u)>.99){const g=gr[n-1];for(let i=0;i<n;i++)if(gr[i]===gr[0])gr[i]=g}
 const G=new Map();(r.pl||[]).forEach((q,k)=>{if(q.f)return;const i=q.w?n-q.w:0,e=K[i];if(!e)return;const x0=Math.max(0,q.x0),x1=Math.min(e.L,q.x1);if(x1-x0<.02)return;const g=G.get(gr[i])||{u:e.u,F:[]};const o=dt(e.b,g.u);g.F.push({k,o,a:o+x0,b:o+x1,t:dt(e.b,[-g.u[1],g.u[0]])});G.set(gr[i],g)});
 const ver=f.vb==='halb'?[0,B/2]:f.vb==='drittel'?[0,B/3,2*B/3]:[0],mo=(v,p)=>((v%p)+p)%p;
 // kleinstes Randstück der Fläche im Verhältnis zur Platte, ab halber Platte ist alles gleich gut
 const rand=(F,s)=>{let m=.5;for(const v of ver){const W=F.b-F.a,l=mo(s+v-F.a,B),e=mo(F.b-s-v,B),L=l<.0015||B-l<.0015?B:l,E=e<.0015||B-e<.0015?B:e;if(L<W-.0015)m=Math.min(m,Math.min(L,E)/Math.min(B,W))}return m};
 const beste=L=>{const a=Math.min(...L.map(F=>F.a)),b=Math.max(...L.map(F=>F.b)),X=[(a+b)/2,(a+b)/2+B/2];for(const F of L.slice().sort((p,q)=>q.b-q.a-p.b+p.a))X.push((F.a+F.b)/2,(F.a+F.b)/2+B/2,F.a,F.b);for(let x=.01;x<B;x+=.01)X.push(a+x);let w=null;for(const s of X){const m=Math.min(...L.map(F=>rand(F,s)));if(!w||m>w.m+1e-6)w={m,s}}return w};
 for(const g of G.values()){// Teilstücke in einer Flucht (Vorwand hinter mehreren Apparaten) sind eine Fläche
  const M=[];for(const F of g.F.sort((p,q)=>p.a-q.a)){const v=M.find(v=>Math.abs(v.b-F.a)<.004&&Math.abs(v.t-F.t)<.004);if(v){v.b=F.b;v.T.push(F)}else M.push({a:F.a,b:F.b,t:F.t,T:[F]})}
  const w=beste(M),s=w.m>=1/3-1e-6||M.length<2;for(const v of M){const e=s?w:beste([v]),x=e.m>w.m+.02?e.s:w.s;for(const F of v.T)out[F.k]=x-F.o}}return out}
function joints(c,f,q={}){const P=f.fb+(f.fu||0),Q=f.fh+(f.fu||0),Z=[],V=[],cx=(c.x0+c.x1)/2;if(!(P>.005&&Q>.005))return{Z,V};
 const xs=(f.sx==='a'&&f.xa!==undefined?f.xa:f.sx==='m'?cx:f.sx==='p'?cx-P/2:c.x0)+(q.ox||0),zs=(f.sz==='o'?c.z1:c.z0)+(q.oz||0),i0=Math.floor((c.z0-zs)/Q+1e-6),reihe=(o,a,b)=>{const s=xs+o;for(let x=s+Math.ceil((c.x0-s)/P)*P;x<c.x1-1e-3;x+=P)if(x>c.x0+1e-3)V.push([x,a,b])};
 for(let z=zs+i0*Q;z<c.z1-1e-3;z+=Q)if(z>c.z0+1e-3)Z.push(z);
 const n=f.vb==='halb'?2:f.vb==='drittel'?3:1;if(n===1)reihe(0,c.z0,c.z1);else for(let i=i0;zs+i*Q<c.z1-1e-3;i++)reihe((((i%n)+n)%n)*P/n,Math.max(c.z0,zs+i*Q),Math.min(c.z1,zs+(i+1)*Q));return{Z,V}}
C.plattenFugen=joints;
H.abwGeo.push((g,W,a,gap)=>{const r=W.r;const xo=xOff(W);
 if(DRAG&&DRAG.b&&a.id===(C.abwCur&&C.abwCur())){const x0=Math.min(DRAG.a[0],DRAG.b[0]),x1=Math.max(DRAG.a[0],DRAG.b[0]),z0=Math.min(DRAG.a[1],DRAG.b[1]),z1=Math.max(DRAG.a[1],DRAG.b[1]);g.R(x0,z0,x1,z1,'frame',{fill:'#cfe3ff',w:.35})}
 if(!r.pl||!r.pl.length)return;const lab={};
 const AP=C.abwApp?C.abwApp():{},app=i=>(a.app||[]).filter(p=>p.w===i&&AP[p.typ]).map(p=>{const T=AP[p.typ],b=p.b||T.b,L=W.ws[i].L,x0=Math.max(0,Math.min(L-b,p.x||0));return{x0,x1:x0+b,z0:T.z0,z1:T.z1}});
 for(const q of r.pl){const w=W.ws[q.w];if(!w)continue;const X0=xo[q.w],f=pform(r,q),ob=ueber(r,q),c=cells(q,w,W.H,app(q.w).concat(ob)),c0=cells(q,w,W.H,ob);if(!c.R.length)continue;
  for(const s of c.R)g.R(X0+s[0],s[2],X0+s[1],s[3],'frame',{fill:'#eef3ea',w:0});
  const J=joints(c,f,q),blk=(v,dir)=>c.ops.filter(o=>dir?(o.x0<v&&o.x1>v):(o.z0<v&&o.z1>v)).map(o=>dir?[o.z0,o.z1]:[o.x0,o.x1]);
  for(const [x,v0,v1] of J.V)for(const [za,zb] of minus(v0,v1,blk(x,1)))g.L([[X0+x,za],[X0+x,zb]],.1);
  for(const z of J.Z)for(const [xa,xb] of minus(c.x0,c.x1,blk(z,0)))g.L([[X0+xa,z],[X0+xb,z]],.1);
  // Rand der Plattenfläche (an Öffnungen unterbrochen)
  for(const z of [c.z0,c.z1])for(const [xa,xb] of minus(c.x0,c.x1,blk(z,0)))g.L([[X0+xa,z],[X0+xb,z]],.25);
  for(const x of [c.x0,c.x1])for(const [za,zb] of minus(c.z0,c.z1,blk(x,1)))g.L([[X0+x,za],[X0+x,zb]],.25);
  const k=q.w+'|'+fmtTxt(f);lab[k]=(lab[k]||0)+cellArea(c0)}
 const zl={};
 for(const [k,A] of Object.entries(lab)){const [i,t]=k.split('|');zl[i]=(zl[i]||0)+1;g.txt.push({p:[xo[i],-1.05-(zl[i]-1)*.18],t:'Platten '+t+' · '+f2(A)+' m²'})}});
const fmtTxt=f=>kurzF(f)+(f.fb>f.fh?' quer':f.fb<f.fh?' hoch':'')+(f.fuo?'':', Fuge '+Math.round(f.fu*1000)+' mm');
const niP=r=>C.nische?C.nische.plattenPlus(r):[];// mod:nische Leibungen dazu, versenkter Schrank weg
function plArea(r){const a={room:r.id},W=C.abwWalls&&C.abwWalls(a);if(!W||!r.pl)return 0;const N=niP(r);return r.pl.reduce((s,q,i)=>{const w=W.ws[q.w];return w?s+cellArea(cells(q,w,W.H,ueber(r,q)))+(N[i]||0):s},0)}
// Plattenflächen je Produkt/Format: [{f,A}] für Mengen, IFC und Devis (mod/belag.js)
function plTeile(r){const W=C.abwWalls&&C.abwWalls({room:r.id}),G=new Map();if(!W||!r.pl)return[];const N=niP(r);for(const q of r.pl){const w=W.ws[q.w];if(!w)continue;const f=pform(r,q),k=(f.p||'')+'|'+kurzF(f)+'|'+(q.f?1:0),g=G.get(k)||{f,A:0,extra:!!q.f};g.A+=cellArea(cells(q,w,W.H,ueber(r,q)))+(N[r.pl.indexOf(q)]||0);G.set(k,g)}return[...G.values()]}
C.plattenForm=pform;
function abwProps(){const x=curAbw();if(!x)return'';const r=x.r,f=plf(r),W=x.W,L=r.pl||[];const fm=Math.round(f.fb*100)+'×'+Math.round(f.fh*100);
 return`<p class="sub" style="margin-top:10px"><b>Plattenflächen (Wandbelag)</b></p>`+
  C.row('Format [cm]',`<select data-mgp="fmt">${(FORMATE.includes(fm)?FORMATE:[fm,...FORMATE]).map(v=>`<option ${v===fm?'selected':''}>${v}</option>`).join('')}</select>`)+
  C.row('Fuge [mm]',`<input type="number" step="0.5" min="0" data-mgp="fu" value="${+(f.fu*1000).toFixed(1)}">`)+
  C.row('Start waagrecht',`<select data-mgp="sx">${[['a','ohne schmale Streifen'],['l','links ganze Platte'],['m','Fuge in der Mitte'],['p','Platte in der Mitte']].map(([v,n])=>`<option value="${v}" ${f.sx===v?'selected':''}>${n}</option>`).join('')}</select>`)+
  C.row('Start senkrecht',`<select data-mgp="sz">${[['u','unten ganze Platte'],['o','oben ganze Platte']].map(([v,n])=>`<option value="${v}" ${f.sz===v?'selected':''}>${n}</option>`).join('')}</select>`)+
  `<div class="btns"><button class="ib" data-mga="p210">Bis 2.10 m</button><button class="ib" data-mga="proh">Raumhoch</button><button class="ib${DRAG?' on':''}" data-mga="pzieh">Fläche aufziehen</button></div>`+
  L.map((q,i)=>{const w=W.ws[q.w];const A=w?cellArea(cells(q,w,W.H,ueber(r,q))):0;return`<div style="display:flex;gap:6px;align-items:center;font-size:12px;margin:2px 0"><span style="flex:1">${w?esc(w.name):'?'}: ${f2(q.z0)}–${f2(Math.min(q.z1,W.H))} m · <b>${f2(A)} m²</b></span><button class="ib rot" data-mga="px:${i}" style="flex:none;padding:1px 9px" title="Fläche entfernen">×</button></div>`}).join('')+
  (L.length?`<p class="sub">Total Platten ${f2(plArea(r))} m² (ohne Öffnungen)</p><div class="btns"><button class="ib rot" data-mga="pdel">Alle Plattenflächen entfernen</button></div>`:`<p class="sub">Noch keine Plattenfläche: «Bis 2.10 m», «Raumhoch» oder in der Abwicklung ein Rechteck aufziehen.</p>`)}
function abwSet(k,v){const x=curAbw();if(!x)return;const r=x.r,f=r.plf=Object.assign({},plf(r));
 if(k==='fmt'){const [b,h]=String(v).split(/[×x\/]/).map(s=>+s/100);if(b>0&&h>0){f.fb=b;f.fh=h}}else if(k==='fu'){const u=parseFloat(v);if(isFinite(u)&&u>=0){f.fu=u/1000;delete f.fuo}}else{f[k]=v;for(const q of r.pl||[])delete q[k==='sx'?'ox':'oz']}C.commit()}
function fill(r,W,top){delete r.plA;r.pl=W.ws.map((w,i)=>({w:i,x0:0,x1:+w.L.toFixed(3),z0:0,z1:top==null?+W.H.toFixed(3):Math.min(top,+W.H.toFixed(3)),gb:1,...(top==null?{rh:1}:{})}))}
function abwAct(a){const x=curAbw();if(!x)return;const r=x.r;
 if(a==='p210'){fill(r,x.W,2.1);C.commit();C.say('Platten bis 2.10 m auf allen Wänden, Öffnungen ausgespart: '+f2(plArea(r))+' m².')}
 else if(a==='proh'){fill(r,x.W,null);C.commit();C.say('Platten raumhoch auf allen Wänden, Öffnungen ausgespart: '+f2(plArea(r))+' m².')}
 else if(a==='pzieh'){DRAG=DRAG?null:{};C.renderProps();if(DRAG)C.say('In der Abwicklung ein Rechteck über die Wand ziehen = Plattenfläche.')}
 else if(a==='pdel'){delete r.pl;delete r.plA;C.commit()}
 else if(a.startsWith('px:')){delete r.plA;r.pl.splice(+a.slice(3),1);if(!r.pl.length)delete r.pl;C.commit()}}
let DRAG=null;
H.down.unshift((e,p)=>{if(!DRAG||C.viewMode!=='abw'||e.button!==0)return false;try{C.svg.setPointerCapture(e.pointerId)}catch(_){}DRAG={a:p,b:null};return true});
H.move.unshift((e,p)=>{if(!DRAG||!DRAG.a||C.viewMode!=='abw')return false;DRAG.b=p;C.renderPlan();return true});
H.up.unshift((e,p)=>{if(!DRAG||!DRAG.a||C.viewMode!=='abw')return false;const d=DRAG;DRAG=null;const x=curAbw();if(!x){C.renderPlan();return true}
 const xa=Math.min(d.a[0],p[0]),xb=Math.max(d.a[0],p[0]),za=Math.max(0,Math.min(d.a[1],p[1])),zb=Math.min(x.W.H,Math.max(d.a[1],p[1]));
 if(xb-xa<.05||zb-za<.05){C.renderPlan();C.renderProps();C.say('Zum Aufziehen ein Rechteck ziehen (mindestens 5 cm).');return true}
 const xo=xOff(x.W),r=x.r,rd=v=>Math.round(v*100)/100;let n=0;r.pl=r.pl||[];delete r.plA;
 x.W.ws.forEach((w,i)=>{const lo=Math.max(0,xa-xo[i]),hi=Math.min(w.L,xb-xo[i]);if(hi-lo>.02){r.pl.push({w:i,x0:rd(lo),x1:rd(hi),z0:rd(za),z1:rd(zb)});n++}});
 if(!r.pl.length)delete r.pl;C.commit();C.renderProps();C.say(n?'Plattenfläche gesetzt: '+f2(plArea(r))+' m² Platten im Raum.':'Keine Wand getroffen.');return true});
H.keys.push((e,k)=>{if(k==='escape'&&DRAG){DRAG=null;C.renderPlan();C.renderProps();return true}});

/* ---------- Mengen ---------- */
function roomWalls(r){const W=C.abwWalls&&C.abwWalls({room:r.id});if(!W)return null;const brutto=W.ws.reduce((s,w)=>s+w.L*W.H,0),op=W.ws.reduce((s,w)=>s+w.ops.reduce((t,o)=>t+(o.x1-o.x0)*Math.max(0,Math.min(o.z1,W.H)-o.z0),0),0);return{W,netto:brutto-op}}
function mengen(){C.joints();const M=C.M,rows=[];const ix=new Map(),put=(bkp,text,ort,menge,einh,ids,lv)=>{if(menge<=1e-6)return;const k=bkp+'|'+text+'|'+ort,r=ix.get(k);if(r){r.menge+=menge;r.ids.push(...ids);return}const n={bkp,text,ort,menge,einh,ids:[...ids],lv};ix.set(k,n);rows.push(n)};
 for(const r of M.rooms){const lv=C.lvOf(r.lv);if(!lv)continue;const ort=lv.id+' · '+r.name,A=Math.abs(C.polyArea(r.poly)),o=ofl(r),kb=katOf('b',o.b),kd=katOf('d',o.d);
  if(kb[1])put(kb[1],'Bodenbelag '+o.b+(r.bod&&C.auswahl&&C.auswahl.gilt(r)?C.auswahl.mengText(r):''),ort,A+(C.tuerBelag?C.tuerBelag.m2(r):0)/* mod:tuerbelag */,'m²',[r.id],lv.id);
  const RW=roomWalls(r);if(RW){const pa=plArea(r),plat=o.w==='Platten'&&!pa?RW.netto:pa,rest=Math.max(0,RW.netto-plat),wn=o.w==='Platten'?o.w2:o.w,kw=katOf('w',wn);
   if(plat>1e-6){if(pa)for(const t of plTeile(r))put('282.4','Wandbelag Platten '+kurzF(t.f)+(C.auswahl?C.auswahl.prodText(t.f.p):''),ort,t.A,'m²',[r.id],lv.id);else put('282.4','Wandbelag Platten (raumhoch)',ort,plat,'m²',[r.id],lv.id)}
   if(kw[1])put(kw[1],'Wand '+wn,ort,rest,'m²',[r.id],lv.id)}
  if(kd[1])put(kd[1],'Decke '+o.d,ort,A,'m²',[r.id],lv.id)}
 for(const w of M.walls){if(w.ab)continue;const lv=C.lvOf(w.lv),I=C.info(w),T=C.WT[w.type];if(!lv||!I||!T)continue;const ops=C.opsOf(w)||[],hw=C.wandHm(w,lv.h-DB),A=I.L*hw-ops.reduce((s,o)=>s+o.w*Math.min(C.rohF(o).h,hw),0),core=T.layers.find(l=>l[0]==='mauer'||l[0]==='beton');
  put(core?(core[0]==='beton'?'211.5':'211.6'):'271.1','Wand '+T.kurz+' – '+T.name,lv.id,A,'m²',[w.id],lv.id)}
 for(const o of M.open){const w=M.walls.find(x=>x.id===o.wall);if(!w||o.ab||o.art==='nische')continue;/* mod:nische eigene Zeile */const nm=Math.round(o.w*100)+'/'+Math.round(C.rohF(o).h*100);
  if(o.kind==='fenster')put('221.0','Fenster '+nm+(o.mat?' '+o.mat:''),w.lv,1,'Stk',[o.id],w.lv);else if(o.li)put('261.0','Schachttüre Lift '+nm,w.lv,1,'Stk',[o.id],w.lv);/* mod:liftschacht */else if(isAW(w.type))put('221.6','Aussentür '+nm,w.lv,1,'Stk',[o.id],w.lv);else put('273.0','Innentür '+nm,w.lv,1,'Stk',[o.id],w.lv)}
 for(const o of M.open){const w=M.walls.find(x=>x.id===o.wall);if(w&&!o.ab)for(const [b,l] of C.rahmenverb.stuecke(o))put('221.0','Rahmenverbreiterung '+(Math.round(b*1000)/10)+' cm',w.lv,l,'m',[o.id],w.lv)}// mod:rahmenverb
 for(const f of H.mengenRows||[])f(put);// mod:schienen weitere Mengen (Vorhangschienen)
 rows.sort((a,b)=>a.bkp.localeCompare(b.bkp)||a.text.localeCompare(b.text,'de')||a.ort.localeCompare(b.ort,'de',{numeric:true}));return rows}
// zusammenfassen: je BKP+Text eine Summe, darunter die Räume
function gruppen(rows){const G=new Map();for(const r of rows){const k=r.bkp+'|'+r.text;if(!G.has(k))G.set(k,{bkp:r.bkp,text:r.text,einh:r.einh,menge:0,ids:[],z:[]});const g=G.get(k);g.menge+=r.menge;g.ids.push(...r.ids);g.z.push(r)}return[...G.values()]}
let MLV='',MOPEN=false;
function renderMengen(){const p=$('#mgp');if(!p)return;const rows=mengen().filter(r=>!MLV||r.lv===MLV),G=gruppen(rows);let h='',last='';
 for(const g of G){const b3=g.bkp.slice(0,3);if(b3!==last){h+=`<tr class="grp"><td>${b3}</td><td colspan="3">${esc(BKPN[b3]||'')}</td></tr>`;last=b3}
  const zs=g.einh==='Stk'?[]:g.z;h+=`<tr class="sum" data-mids="${esc(g.ids.join(' '))}"><td>${g.bkp}</td><td>${esc(g.text)}</td><td class="n">${g.einh==='Stk'?g.menge:f2(g.menge)}</td><td>${g.einh}</td></tr>`+
   (zs.length>1||g.einh!=='Stk'?zs.map(z=>`<tr class="det" data-mids="${esc(z.ids.join(' '))}"><td></td><td>${esc(z.ort)}</td><td class="n">${f2(z.menge)}</td><td>${z.einh}</td></tr>`).join(''):'')}
 p.querySelector('.mgb').innerHTML=`<div class="mgf"><label>Geschoss <select data-mgl>${[['','alle'],...C.M.levels.map(l=>[l.id,l.name])].map(([v,n])=>`<option value="${v}" ${v===MLV?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
  <button class="ib" data-mgx="csv">Export CSV</button><button class="ib" data-mgx="xlsx">Export Excel</button></div>
  <p class="sub">Live aus dem Modell, nach BKP (SN 506 500). Boden und Decke netto (Raumfläche), Wände lichte Höhe abzüglich Öffnungen, Platten aus der Wandabwicklung. Zeile anklicken markiert die Bauteile.</p>
  <table><tr><th>BKP</th><th>Bauteil / Raum</th><th class="n">Menge</th><th></th></tr>${h||'<tr><td colspan="4">Keine Mengen.</td></tr>'}</table>`}
function openMengen(){css();let p=$('#mgp');if(p){p.remove();MOPEN=false;return}MOPEN=true;p=document.createElement('div');p.id='mgp';p.innerHTML='<div class="mgh"><b>Mengen</b><button data-mgx="x" title="Schliessen">×</button></div><div class="mgb"></div>';$('#view').appendChild(p);
 p.addEventListener('click',async e=>{const b=e.target.closest('[data-mgx]');if(b){const a=b.dataset.mgx;if(a==='x'){p.remove();MOPEN=false;C.RB&&C.RB.render&&C.RB.render();return}if(a==='csv')return exportCsv();if(a==='xlsx')return exportXlsx()}
  const tr=e.target.closest('[data-mids]');if(tr){const ids=tr.dataset.mids.split(' ').filter(i=>C.findAny(i));C.sel=null;C.hl=new Set(ids);C.refresh(false)}});
 p.addEventListener('change',e=>{if(e.target.dataset.mgl!==undefined){MLV=e.target.value;renderMengen()}});
 renderMengen();if(C.RB&&C.RB.render)C.RB.render()}
let MV=-1;H.refresh.push(()=>{if(MOPEN&&MV!==C.VER){MV=C.VER;renderMengen()}});
const fname=e=>(C.pkGet().projnr||'projekt')+'_mengen.'+e;
const tabelle=()=>[['BKP','Arbeitsgattung','Bauteil','Geschoss · Raum','Menge','Einheit'],...mengen().filter(r=>!MLV||r.lv===MLV).map(r=>[r.bkp,BKPN[r.bkp.slice(0,3)]||'',r.text,r.ort,r.einh==='Stk'?r.menge:Math.round(r.menge*100)/100,r.einh])];
function csvText(){const q=s=>{s=String(s);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};return '﻿'+tabelle().map(r=>r.map(q).join(';')).join('\r\n')}
async function exportCsv(){if(await C.dl(fname('csv'),csvText(),'text/csv'))C.say('Mengenliste als CSV gespeichert (Excel: Semikolon).')}
async function exportXlsx(){try{const X=await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs');const ws=X.utils.aoa_to_sheet(tabelle());ws['!cols']=[{wch:7},{wch:28},{wch:40},{wch:26},{wch:9},{wch:6}];const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'Mengen');
  const buf=X.write(wb,{type:'array',bookType:'xlsx'});if(await C.dl(fname('xlsx'),new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'))C.say('Mengenliste als Excel-Datei gespeichert.')}
 catch(e){C.say('Excel-Export hier nicht möglich (Bibliothek nicht erreichbar) – stattdessen CSV gespeichert.');exportCsv()}}
if(C.RB)C.RB.extra.push(()=>({tab:'Ausgabe',group:'Listen',icon:'<path d="M5 3h14v18H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',label:'Mengen',title:'Mengenliste nach BKP: m² je Raum und Oberfläche, Wände je Typ, Fenster/Türen – Export CSV/Excel',run:openMengen,on:()=>MOPEN}));

/* ---------- IFC: Raumoberflächen als IfcCovering ---------- */
H.ifcLevel.push(({X,S,G,R,ext,shape,plc,spl,lv,hw,inS,matOf,rel,spOf})=>{
 for(const r of C.M.rooms.filter(q=>q.lv===lv.id)){const o=ofl(r),A=Math.abs(C.polyArea(r.poly)),RW=roomWalls(r),pa=plArea(r),covs=[];
  const cov=(k,typ,nm,mat,area,items,pset)=>{if(area<=1e-6)return;const c=X(`IFCCOVERING(${G('COV:'+k+':'+r.id)},$,${S(nm)},$,${S(mat)},${plc(spl,0,0,0)},${items?shape(items):'$'},$,.${typ}.)`);
   const q=X(`IFCQUANTITYAREA('NetArea',$,$,${R(area)},$)`),eq=X(`IFCELEMENTQUANTITY(${G('CQ:'+k+':'+r.id)},$,'Qto_CoveringBaseQuantities',$,$,(${q}))`);X(`IFCRELDEFINESBYPROPERTIES(${G('CQR:'+k+':'+r.id)},$,$,$,(${c}),${eq})`);
   if(pset){const ps=Object.entries(pset).map(([a,b])=>X(`IFCPROPERTYSINGLEVALUE(${S(a)},$,IFCLABEL(${S(b)}),$)`));X(`IFCRELDEFINESBYPROPERTIES(${G('CPR:'+k+':'+r.id)},$,$,$,(${c}),${X(`IFCPROPERTYSET(${G('CPS:'+k+':'+r.id)},$,'CH_Platten',$,(${ps.join(',')}))`)})`)}
   rel(matOf(mat),c);inS.push(c);covs.push(c)};
  cov('B','FLOORING','Boden '+o.b,o.b,A,[ext(r.poly,-.015,.015)]);
  cov('D','CEILING','Decke '+o.d,o.d,A,[ext(r.poly,hw-.01,.01)]);
  if(RW){const plat=o.w==='Platten'&&!pa?RW.netto:pa,wn=o.w==='Platten'?o.w2:o.w;
   if(pa)plTeile(r).forEach((t,i)=>{const f=t.f,n=kurzF(f).replace('×','x');cov('P'+(i||''),'CLADDING','Wandbelag Platten','Platten '+n,t.A,null,{Format:n+' cm',Lage:f.fb>f.fh?'quer':f.fb<f.fh?'hoch':'quadratisch',...(f.fuo?{}:{Fuge:Math.round(f.fu*1000)+' mm'}),Start:f.sx+'/'+f.sz})});
   else cov('P','CLADDING','Wandbelag Platten','Platten',plat,null,null);
   cov('W','CLADDING','Wand '+wn,wn,Math.max(0,RW.netto-plat),null)}
  if(covs.length&&spOf[r.id])X(`IFCRELCOVERSSPACES(${G('CSP:'+r.id)},$,$,$,${spOf[r.id]},(${covs.join(',')}))`)}});

/* ---------- Befehle ---------- */
H.commands.push(s=>{if(/^mengen(liste)?$|^bauteilliste$/.test(s)){if(!$('#mgp'))openMengen();return'Mengenliste geöffnet.'}
 if(/^aufbauten (als )?tabelle$/.test(s)){setMode(true);return'Aufbauten als Tabelle.'}if(/^aufbauten (im plan|beschriften)$/.test(s)){setMode(false);return'Aufbauten im Plan beschriftet.'}
 if(/^oberfl(ä|ae)chen$/.test(s)){openOfl(C.sel?[C.sel]:[]);return'Oberflächen: Räume ankreuzen, Boden/Wand/Decke wählen.'}});

/* ---------- Aussehen ---------- */
let CSS=false;function css(){if(CSS)return;CSS=true;const s=document.createElement('style');s.textContent=`
#mgp{position:absolute;top:10px;right:10px;bottom:10px;width:min(600px,calc(100% - 20px));background:#fff;border:1px solid var(--rand,#ddd);border-radius:12px;box-shadow:0 6px 24px #0002;z-index:6;display:flex;flex-direction:column;font-size:13px}
#mgp .mgh{display:flex;align-items:center;padding:8px 12px;border-bottom:1px solid #e5e7eb}#mgp .mgh button{margin-left:auto;border:0;background:none;font-size:18px;cursor:pointer}
#mgp .mgb{overflow:auto;padding:8px 12px;flex:1}#mgp .mgf{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#mgp .mgf label{margin-right:auto}
#mgp table{width:100%;border-collapse:collapse}#mgp td,#mgp th{padding:3px 4px;border-bottom:1px solid #eee;text-align:left}#mgp th{color:#666;font-size:12px}
#mgp .n{text-align:right;white-space:nowrap}#mgp tr.grp td{background:#f3f4f6;font-weight:700}#mgp tr.sum td{font-weight:600;cursor:pointer}#mgp tr.det td{color:#555;font-size:12px;cursor:pointer}#mgp tr.det td:nth-child(2){padding-left:16px}
`;document.head.appendChild(s)}
{const s=document.createElement('style');s.textContent=`
#mgTab{position:absolute;right:12px;top:40px;z-index:3;background:#fff;border:1px solid #c9d3de;border-radius:8px;padding:6px 8px;font-size:11.5px;max-height:calc(100% - 120px);overflow:auto;width:250px;box-shadow:0 2px 10px #0001}
#mgTab .mgth{display:flex;align-items:center;gap:6px;margin-bottom:4px}#mgTab .mgth button{margin-left:auto;font-size:11px;border:1px solid #d5dbe2;background:#f7f8fa;border-radius:6px;padding:2px 6px;cursor:pointer}
#mgTab table{border-collapse:collapse;width:100%}#mgTab td{padding:1px 3px}#mgTab tr.k td{padding-top:5px;border-top:1px solid #eee}#mgTab .n{text-align:right}#mgTab p{color:#777;margin:4px 0 0;font-size:10.5px}
#mgMenu{position:fixed;z-index:2000;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.18);padding:5px;min-width:220px;font-size:13px}#mgMenu .it{padding:6px 10px;border-radius:6px;cursor:pointer}#mgMenu .it:hover{background:#eef5ff}
#mgOfl{position:fixed;z-index:1500;left:50%;top:70px;transform:translateX(-50%);width:min(520px,94vw);max-height:calc(100vh - 140px);display:flex;flex-direction:column;background:#fff;border:1px solid #d5dbe2;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.2);font-size:13px}
#mgOfl .hd{display:flex;align-items:center;padding:8px 12px;border-bottom:1px solid #eee}#mgOfl .hd button{margin-left:auto;border:0;background:none;font-size:18px;cursor:pointer}
#mgOfl .bd{padding:8px 12px;overflow:auto}#mgOfl .g{display:grid;grid-template-columns:130px 1fr;gap:6px;align-items:center}#mgOfl select{padding:3px 4px}
#mgOfl .rl{border:1px solid #eee;border-radius:8px;padding:4px 8px;max-height:260px;overflow:auto}#mgOfl .rl label{display:block;padding:2px 0}#mgOfl .rl small{color:#777}#mgOfl .lvh{font-weight:700;margin-top:4px;color:#555}
.mgneu{display:grid;gap:4px}.mgneu label{display:flex;justify-content:space-between;gap:6px;font-size:12px;align-items:center}
`;document.head.appendChild(s)}
C.mengen={plTeile,aufbauten,mengen,plArea,roomWalls,openMengen,openOfl,setMode,csvText};
