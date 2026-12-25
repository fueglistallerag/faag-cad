// Planausgabe: Planliste, Änderungswolke mit Index, Freigabe mit Prüfung der Pflichtangaben, Stapel-PDF/Druck/SVG-ZIP.
// SIA 400: Plankopf mit Plan-Nr., Massstab, Datum, Index; Änderungen werden mit Index (a, b, c …) im Plankopf nachgeführt.
const C=window.CAD;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const heute=()=>new Date().toLocaleDateString('de-CH');
const isoHeute=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const isoCh=iso=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(iso||'');return m?`${m[3]}.${m[2]}.${m[1]}`:(iso||heute())};
const ROT='#d0021b';
const GRUENDE=['Wunsch Bauherrschaft','Auflage Behörde','Fachplaner','Korrektur','Ausführung / Unternehmer','Kosten'];

// ---------- Hilfen ----------
const wolken=()=>{if(!C.M.wolken)C.M.wolken=[];return C.M.wolken};
const shs=()=>C.sheets();
const pidx=()=>{const i=C.pkGet().index;return i&&i!=='-'?i:'–'};
const idxOf=S=>S.idx||pidx();
function nextIdx(i){if(!i||i==='–'||i==='-')return'a';if(/^[a-y]$/.test(i))return String.fromCharCode(i.charCodeAt(0)+1);if(i==='z')return'aa';if(/^[a-z]+$/.test(i)){const a=i.split('');let k=a.length-1;while(k>=0&&a[k]==='z'){a[k]='a';k--}if(k<0)a.unshift('a');else a[k]=String.fromCharCode(a[k].charCodeAt(0)+1);return a.join('')}return'a'}
const msOf=S=>[...new Set(S.vps.filter(q=>!C.vpOhneM(q)).map(q=>'1:'+q.sc))].join(' / ')||'–';
const datOf=S=>S.adat||S.fdat||S.cdat||'–';
const statOf=S=>S.status==='frei'?'Definitiv '+(S.fdat||''):'Vorabzug';/* Christian 25.12.2026: «definitiv», nicht «freigegeben»; «Entwurf weglassen und Vorabzug schreiben»: es gibt nur diese zwei */
const fmtOf=S=>S.fmt+(S.hoch?' hoch':' quer');
function viewKey(){const vm=C.viewMode;if(vm==='plan')return'l:'+C.M.cur;if(vm==='schnitt')return's:A';if(vm==='ansicht')return'a:'+(C.M.ans||'sued');if(vm==='layout'){const S=C.shCur();return S?'p:'+S.id:null}return null}
const viewName=v=>{if(!v)return'–';const [k,a]=v.split(':');if(k==='p'){const S=shs().find(q=>q.id===a);return S?'Blatt '+S.nr:'Blatt'}return C.vpTitle({v})};
// Blätter, die eine Ansicht tragen (bzw. das Blatt selbst)
function sheetsFor(v){if(!v)return[];if(v.startsWith('p:'))return shs().filter(S=>S.id===v.slice(2));return shs().filter(S=>S.vps.some(q=>q.v===v))}

// ---------- Wolkenlinie ----------
// Rechteck x0,y0,x1,y1 (Bildschirm bzw. mm, y nach unten), Bogenlänge st; Bögen zeigen nach aussen.
function cloudPath(x0,y0,x1,y1,st){const xa=Math.min(x0,x1),xb=Math.max(x0,x1),ya=Math.min(y0,y1),yb=Math.max(y0,y1);
 const P=[[xa,ya],[xb,ya],[xb,yb],[xa,yb]];let d=`M${xa.toFixed(2)} ${ya.toFixed(2)}`;
 for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/st)),c=L/n,r=(c*.62).toFixed(2);
  for(let j=1;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;d+=`A${r} ${r} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`}}
 return d+'Z'}
// k = Pixel bzw. Einheiten je Papier-mm
function cloudSvg(x0,y0,x1,y1,k,idx,prev){const st=Math.max(4,6*k),sw=Math.max(.6,.5*k);let o=`<g class="pa-wolke" pointer-events="none"><path d="${cloudPath(x0,y0,x1,y1,st)}" fill="none" stroke="${ROT}" stroke-width="${sw.toFixed(2)}"${prev?` stroke-dasharray="${(2*k).toFixed(1)} ${(1.5*k).toFixed(1)}"`:''}/>`;
 if(idx&&!prev){const tx=Math.max(x0,x1)+st*.4,ty=Math.min(y0,y1)-st*.4,s=3.4*k;o+=`<path d="M${tx} ${ty-s}L${tx+s} ${ty+s*.75}L${tx-s} ${ty+s*.75}Z" fill="#fff" stroke="${ROT}" stroke-width="${sw.toFixed(2)}"/><text x="${tx}" y="${ty+s*.55}" text-anchor="middle" font-size="${(2.6*k).toFixed(2)}" font-family="${C.FONT}" font-weight="700" fill="${ROT}">${esc(idx)}</text>`}
 return o+'</g>'}
function drawWorld(v){const k=C.ppmm();let o='';for(const w of wolken())if(w.v===v){const a=C.W2S(w.a),b=C.W2S(w.b);o+=cloudSvg(a[0],a[1],b[0],b[1],k,w.i||'');if(w.id===WS)o+=wSelSvg(a,b,1,k)/* mod:fehler */}
 if(DR&&DR.v===v){const a=C.W2S(DR.a),b=C.W2S(DR.b);o+=cloudSvg(a[0],a[1],b[0],b[1],k,'',true)}return o}

// ---------- Zeichnen mit dem Werkzeug ----------
let DR=null;
C.TOOLS.push(['wolke','Wolke','C','<path d="M5 15a3 3 0 0 1 1-5 4 4 0 0 1 7-2 3.5 3.5 0 0 1 6 3 3 3 0 0 1-1 5.5H7A3 3 0 0 1 5 15z"/><path d="M15 3l2 3h-4z"/>']);C.toolsUI();
C.HOOKS.toolOpt.push(t=>t==='wolke'?'<h4>Änderungswolke</h4><p class="sub">Rahmen um die Änderung aufziehen (Grundriss, Schnitt, Fassade oder direkt auf dem Blatt). Danach Datum, Text und Grund eingeben: die Blätter mit dieser Ansicht bekommen den nächsten Index.</p>':'');
function wolkeTool(){C.tool='wolke';C.drawPts=[];C.preview=null;document.querySelectorAll('.tool').forEach(b=>b.classList.toggle('on',b.dataset.t==='wolke'));C.toolOpt();C.renderPlan()}
// Im Schnitt/in der Fassade würde der Kern auf den Grundriss wechseln: dort direkt einschalten
$('#tools').addEventListener('click',e=>{const b=e.target.closest('.tool');if(b&&b.dataset.t==='wolke'&&(C.viewMode==='schnitt'||C.viewMode==='ansicht')){e.stopImmediatePropagation();wolkeTool()}},true);
C.HOOKS.keys.push((e,k)=>{if(k==='q'&&(C.viewMode==='schnitt'||C.viewMode==='ansicht')){wolkeTool();return true}return false});
C.HOOKS.down.push((e,p)=>{if(C.tool!=='wolke'||e.button!==0)return false;const v=viewKey();if(!v)return false;DR={v,a:p,b:p};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
C.HOOKS.move.push((e,p)=>{if(!DR||DR.v.startsWith('p:'))return false;DR.b=p;C.renderPlan();return true});
C.HOOKS.up.push((e,p)=>{if(!DR||DR.v.startsWith('p:'))return false;DR.b=p;finishDrag();return true});
C.HOOKS.planDraw.push(lv=>drawWorld('l:'+lv));
C.HOOKS.elevDraw.push(()=>drawWorld(C.viewMode==='schnitt'?'s:A':'a:'+(C.M.ans||'sued')));
// Auf dem Blatt (Layout): vor dem Kern abfangen (Elternelement, Capture)
{const host=$('#plan');
 host.addEventListener('pointerdown',e=>{if(C.viewMode!=='layout'||C.tool!=='wolke'||e.button!==0||!C.shCur())return;e.stopPropagation();e.preventDefault();const p=C.lmm(e);DR={v:'p:'+C.shCur().id,a:p,b:p};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}C.renderPlan()},true);
 host.addEventListener('pointermove',e=>{if(!DR||!DR.v.startsWith('p:')||C.viewMode!=='layout')return;e.stopPropagation();DR.b=C.lmm(e);C.renderPlan()},true);
 host.addEventListener('pointerup',e=>{if(!DR||!DR.v.startsWith('p:')||C.viewMode!=='layout')return;e.stopPropagation();DR.b=C.lmm(e);finishDrag()},true);}
function finishDrag(){const d=DR;const lay=d.v.startsWith('p:');const dx=Math.abs(d.a[0]-d.b[0]),dy=Math.abs(d.a[1]-d.b[1]);
 const min=lay?5:.05*C.scale/50;if(dx<min||dy<min){DR=null;C.renderPlan();C.say('Wolke: einen Rahmen um die Änderung aufziehen (Maus gedrückt halten).');return}
 C.renderPlan();openForm(d)}

// ---------- mod:fehler – Wolke wählen wie andere Elemente (Christian 17.12.2026: «ich kann sie gar nicht mehr anklicken») ----------
// Klick auf den Wolkenrand, aufs Index-Dreieck oder ins Innere (wo kein Bauteil ausser einem Raum liegt) wählt sie.
// Eckgriffe = Grösse, ziehen = verschieben, Doppelklick = Datum/Text/Grund, Entf = löschen (Änderungsliste und Index nachgeführt).
let WS=null,WD=null,WLAST={t:0,id:null,x:0,y:0};
const isLay=v=>!!v&&v.startsWith('p:');
const wScr=(w,q)=>{if(isLay(w.v)){const L=C.LPV;return[L.ox+q[0]*L.s,L.oy+q[1]*L.s]}return C.W2S(q)};
const wFrom=(w,x,y)=>{if(isLay(w.v)){const L=C.LPV;return[(x-L.ox)/L.s,(y-L.oy)/L.s]}return C.S2W(x,y)};
function wRect(w){const a=wScr(w,w.a),b=wScr(w,w.b);return[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]}
// u = Zeichnungseinheiten je Pixel (Grundriss 1, Blatt 1/LPV.s), k = Einheiten je Papier-mm
function wSelSvg(a,b,u,k){const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]),g=5*u,m=Math.max(4,6*k)*.7;
 let o=`<g data-wsel="1" pointer-events="none"><rect x="${(x0-m).toFixed(2)}" y="${(y0-m).toFixed(2)}" width="${(x1-x0+2*m).toFixed(2)}" height="${(y1-y0+2*m).toFixed(2)}" fill="#0a84ff" fill-opacity=".05" stroke="#0a84ff" stroke-width="${(1*u).toFixed(3)}" stroke-dasharray="${(5*u).toFixed(2)} ${(3*u).toFixed(2)}"/>`;
 for(const [x,y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]])o+=`<rect x="${(x-g).toFixed(2)}" y="${(y-g).toFixed(2)}" width="${(2*g).toFixed(2)}" height="${(2*g).toFixed(2)}" fill="#fff" stroke="#0a84ff" stroke-width="${(1.5*u).toFixed(3)}"/>`;
 return o+'</g>'}
function wHit(e){const v=viewKey();if(!v)return null;const r=C.svg.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null;
 const sel=wolken().find(w=>w.id===WS&&w.v===v);
 if(sel){const R=wRect(sel),G=[[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]]];for(let i=0;i<4;i++)if(Math.abs(x-G[i][0])<9&&Math.abs(y-G[i][1])<9)return{w:sel,h:'g'+i}}
 for(const w of wolken()){if(w.v!==v)continue;const R=wRect(w),k=isLay(v)?C.LPV.s:C.ppmm(),st=Math.max(4,6*k);
  const tx=R[2]+st*.4,ty=R[1]-st*.4,s=3.4*k;if(w.i&&x>tx-s-4&&x<tx+s+4&&y>ty-s-4&&y<ty+s*.75+4)return{w,h:'idx'};
  const po=Math.max(7,st*.7),pi=7,inO=x>R[0]-po&&x<R[2]+po&&y>R[1]-po&&y<R[3]+po,inI=x>R[0]+pi&&x<R[2]-pi&&y>R[1]+pi&&y<R[3]-pi;
  if(inO&&!inI)return{w,h:'rand'};if(inI&&!best)best={w,h:'innen'}}
 if(best){const id=C.hitId(e);if(id&&C.kindOf(id)!=='room')return null}
 return best}
function wDown(e,p){if(C.tool!=='sel'||e.button!==0||e.shiftKey)return false;const h=wHit(e);
 if(!h){if(WS){WS=null;C.renderPlan()}return false}
 const now=Date.now(),dbl=WLAST.id===h.w.id&&now-WLAST.t<450&&Math.hypot(e.clientX-WLAST.x,e.clientY-WLAST.y)<6;WLAST={t:dbl?0:now,id:h.w.id,x:e.clientX,y:e.clientY};
 const neu=WS!==h.w.id;if(C.sel||C.hl.size){C.hl.clear();C.select(null)}WS=h.w.id;
 if(dbl){WD=null;C.renderPlan();openForm({v:h.w.v,a:h.w.a,b:h.w.b},h.w);return true}
 WD={w:h.w,h:h.h,R0:wRect(h.w),moved:false,x0:e.clientX,y0:e.clientY};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}
 C.renderPlan();if(neu)C.say('Wolke «'+(h.w.t||'')+'» gewählt: Ecken ziehen = Grösse, Wolke ziehen = verschieben, Doppelklick = ändern, Entf = löschen.');return true}
function wMove(e){if(!WD)return false;const dx=e.clientX-WD.x0,dy=e.clientY-WD.y0;if(!WD.moved&&Math.hypot(dx,dy)<4)return true;
 const R=WD.R0.slice(),w=WD.w;
 if(WD.h[0]==='g'){const i=+WD.h[1];if(i===0||i===3)R[0]=Math.min(R[2]-12,R[0]+dx);else R[2]=Math.max(R[0]+12,R[2]+dx);if(i<2)R[1]=Math.min(R[3]-12,R[1]+dy);else R[3]=Math.max(R[1]+12,R[3]+dy)}
 else{R[0]+=dx;R[2]+=dx;R[1]+=dy;R[3]+=dy}
 w.a=wFrom(w,R[0],R[1]);w.b=wFrom(w,R[2],R[3]);WD.moved=true;C.renderPlan();return true}
function wUp(){if(!WD)return false;const d=WD;WD=null;if(d.moved){C.commit();C.say(d.h[0]==='g'?'Wolke angepasst.':'Wolke verschoben.')}return true}
function wDel(id){const w=wolken().find(q=>q.id===id);if(!w)return'';C.M.wolken=wolken().filter(q=>q!==w);if(WS===id)WS=null;
 const n0=(C.M.aend||[]).length;if(C.M.aend)C.M.aend=C.M.aend.filter(a=>a.w!==id);const nA=n0-(C.M.aend||[]).length,ix=[];
 for(const S of shs()){if(!(w.sh||[]).includes(S.id))continue;if((C.M.aend||[]).some(a=>a.sh&&a.sh.includes(S.id)&&a.i===S.idx))continue;// Index noch von anderer Änderung belegt
  let v=w.i0&&w.i0.hasOwnProperty(S.id)?w.i0[S.id]:undefined;if(v===undefined){const L=(C.M.aend||[]).filter(a=>a.sh&&a.sh.includes(S.id));v=L.length?L[L.length-1].i:null}
  if(v)S.idx=v;else delete S.idx;ix.push('Plan '+S.nr+' → '+idxOf(S))}
 C.commit();return'Wolke «'+(w.t||'')+'» gelöscht'+(nA?', Eintrag aus der Änderungsliste entfernt':'')+(ix.length?', Index '+ix.join(', '):'')+'. Rückgängig mit Ctrl+Z.'}
C.HOOKS.down.push((e,p)=>wDown(e,p));
C.HOOKS.move.push(e=>wMove(e));
C.HOOKS.up.push(()=>wUp());
C.HOOKS.keys.push((e,k)=>{if(!WS)return false;if(k==='delete'||k==='backspace'){e.preventDefault();C.say(wDel(WS));return true}if(k==='escape'){WS=null;C.renderPlan();return true}return false});
C.HOOKS.refresh.push(()=>{if(WS&&(C.sel||C.tool!=='sel'||!wolken().some(w=>w.id===WS)))WS=null});
{const host=$('#plan');// Blatt (Layout): vor dem Kern
 host.addEventListener('pointerdown',e=>{if(C.viewMode!=='layout'||!C.shCur())return;if(wDown(e,null)){e.stopPropagation();e.preventDefault()}},true);
 host.addEventListener('pointermove',e=>{if(!WD||C.viewMode!=='layout')return;e.stopPropagation();wMove(e)},true);
 host.addEventListener('pointerup',e=>{if(!WD||C.viewMode!=='layout')return;e.stopPropagation();wUp()},true);}

// ---------- Eingabe Datum / Text / Grund ----------
// mod:fehler – mit w: bestehende Wolke bearbeiten (Doppelklick auf die Wolke), mit «Löschen»
function openForm(d,w){let f=$('#paForm');if(!f){f=document.createElement('div');f.id='paForm';document.body.appendChild(f)}
 const bl=w?shs().filter(S=>(w.sh||[]).includes(S.id)):sheetsFor(d.v),gr=w&&w.g&&!GRUENDE.includes(w.g)?GRUENDE.concat([w.g]):GRUENDE;
 const iso=w?(/^(\d\d)\.(\d\d)\.(\d{4})$/.exec(w.d||'')||[]).slice(1).reverse().join('-')||isoHeute():isoHeute();
 f.innerHTML=`<div class="pa-box" style="width:380px"><p class="ttl" style="margin:0 0 4px;font-weight:700">${w?'Änderung bearbeiten':'Änderung erfassen'}</p><p class="sub" style="margin:0 0 8px">${esc(viewName(d.v))} · ${w?(w.i?'Index '+esc(w.i)+(bl.length?' auf '+bl.map(S=>'Plan '+esc(S.nr)).join(', '):''):'kein Index'):bl.length?'Index für '+bl.map(S=>'Plan '+esc(S.nr)+' → '+esc(nextIdx(idxOf(S)))).join(', '):'liegt noch auf keinem Blatt (kein Index)'}</p>
 <label>Datum<input type="date" id="paD" value="${iso}"></label><label>Text<input id="paT" placeholder="z.B. Fenster Küche 120 statt 100 breit" value="${w?esc(w.t||''):''}"></label>
 <label>Grund<select id="paG">${gr.map(g=>`<option${w&&w.g===g?' selected':''}>${esc(g)}</option>`).join('')}</select></label>
 <label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="paA" ${!w||w.aufg?'checked':''} style="width:auto">Als Aufgabe erfassen (offen bis erledigt)</label>
 <div class="btns"><button class="ib" id="paOk">Speichern</button>${w?'<button class="ib rot" id="paDel">Löschen</button>':''}<button class="ib" id="paNo">Abbrechen</button></div></div>`;
 f.style.display='flex';$('#paT').focus();
 const zu=()=>{f.style.display='none';DR=null;C.renderPlan()};
 $('#paNo').onclick=zu;$('#paT').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')$('#paOk').click();if(e.key==='Escape')zu()};
 if(w)$('#paDel').onclick=()=>{zu();C.say(wDel(w.id))};
 $('#paOk').onclick=()=>{const t=$('#paT').value.trim();if(!t){$('#paT').focus();$('#paT').style.borderColor=ROT;return}
  const o={d:isoCh($('#paD').value),t,g:$('#paG').value,aufg:$('#paA').checked};
  if(w){Object.assign(w,o);(C.M.aend||[]).forEach(a=>{if(a.w===w.id){a.t=t+(o.g?' ('+o.g+')':'');a.d=o.d}});C.commit();zu();C.say('Änderung «'+t+'» angepasst, Änderungsliste nachgeführt.');return}
  const r=addWolke(d,o);zu();C.say(r)}}
function addWolke(d,{d:dat,t,g,aufg}){const id='WK'+Date.now().toString(36);const bl=sheetsFor(d.v),notes=[],i0={};
 for(const S of bl){i0[S.id]=S.idx??null;/* mod:fehler */S.idx=nextIdx(idxOf(S));S.adat=dat;S.pk.aend=true;S.pk.index=true;if(S.status==='frei'){S.status='';notes.push('Plan '+S.nr+' ist wieder Vorabzug')}
  if(!C.M.aend)C.M.aend=[];C.M.aend.push({i:S.idx,d:dat,t:t+(g?' ('+g+')':''),sh:[S.id],w:id})}
 const w={id,v:d.v,a:[...d.a],b:[...d.b],d:dat,t,g,i:bl.length?bl[0].idx:'',sh:bl.map(S=>S.id),aufg:!!aufg,done:false,i0};/* mod:fehler i0: Index vorher, fürs Löschen */wolken().push(w);C.commit();
 return bl.length?`Änderung erfasst: Index ${bl.map(S=>'Plan '+S.nr+' → '+S.idx).join(', ')}. Änderungsliste im Plankopf nachgeführt${aufg?', Aufgabe offen':''}.${notes.length?' '+notes.join(', ')+' (neu auf Definitiv setzen).':''}`
  :'Wolke gesetzt. Diese Ansicht liegt noch auf keinem Blatt, darum kein Index.'}

// ---------- Plankopf-Ergänzungen und Planliste auf dem Blatt ----------
C.HOOKS.paper.push((S,exp,W,H,X0,Y0)=>{const F=C.FONT,t=(x,y,s,h,o='')=>`<text x="${x}" y="${y}" font-size="${h}" font-family="${F}" ${o}>${esc(s)}</text>`,L=(a,b,c,d,w=.18)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#111" stroke-width="${w}"/>`;
 let o='';for(const w of wolken())if(w.v==='p:'+S.id){o+=cloudSvg(w.a[0],w.a[1],w.b[0],w.b[1],1,w.i||'');if(w.id===WS&&!exp)o+=wSelSvg(w.a,w.b,1/C.LPV.s,1)/* mod:fehler */}
 if(DR&&DR.v==='p:'+S.id&&!exp)o+=cloudSvg(DR.a[0],DR.a[1],DR.b[0],DR.b[1],1,'',true);
 // Status über dem Plankopf
 // Christian 25.12.2026: «Entwurf weglassen und Vorabzug schreiben»; «Definitiv soll nicht auf dem Plan stehen, zumindest für den Druck nicht».
 // Vorabzug = Vorgabe, rot mit dem Datum der Ausgabe. Definitiv = Ausgabe ohne Stempel, am Bildschirm nur eine Anzeige fürs Büro.
 const sy=Y0-(S.pk&&S.pk.unterschr===true?16:0);// zwischen den Unterschriften der Baueingabe
 if(S.status!=='frei')o+=`<g data-pastat="vorab" data-vorabzug="1"${exp?'':' style="cursor:pointer"'}>`+t(X0+180,sy-2,'VORABZUG '+heute(),8,'text-anchor="end" font-weight="700" fill="#d00000"')+(exp?'':`<rect x="${X0+80}" y="${sy-10}" width="100" height="9.5" fill="transparent"/>`)+'</g>';
 else if(!exp){const s='Definitiv '+(S.fdat||'')+' · nicht auf dem Ausdruck';o+=`<g data-pastat="frei" style="cursor:pointer"><rect x="${X0+108}" y="${sy-8}" width="72" height="6" rx="3" fill="#e8f5ec" stroke="#1a7f37" stroke-width=".2"/>`+t(X0+144,sy-3.9,s,2.9,'text-anchor="middle" fill="#1a7f37"')+'</g>'}
 if(S.pliste){const cols=[['Nr.',14],['Name',58],['Format',18],['Massstab',26],['Index',12],['Datum',22],['Status',34]],x0=30,y0=22,rh=6,tw=cols.reduce((a,c)=>a+c[1],0);
  o+=`<g data-paliste="1">`+t(x0,y0-4,'Planliste',4.2,'font-weight="700"')+L(x0,y0,x0+tw,y0,.35);let x=x0;cols.forEach(c=>{o+=t(x+1,y0+4.2,c[0],2.2,'fill="#666"');x+=c[1]});o+=L(x0,y0+rh,x0+tw,y0+rh,.35);
  shs().forEach((Q,i)=>{const y=y0+rh*(i+1),vals=[Q.nr,Q.name,fmtOf(Q),msOf(Q),idxOf(Q),datOf(Q),exp&&Q.status==='frei'?'':statOf(Q)];let xx=x0;vals.forEach((v2,j)=>{const s=String(v2),mx=Math.floor(cols[j][1]/1.45);o+=t(xx+1,y+4.2,s.length>mx?s.slice(0,mx-1)+'…':s,2.5,Q===S?'font-weight="700"':'');xx+=cols[j][1]});o+=L(x0,y+rh,x0+tw,y+rh)});
  o+='</g>'}
 return o});

// ---------- Freigabe ----------
const PAERR={};
function pruefen(S){const P=C.pkGet(),pk=S.pk,v=k=>pk[k]!==false&&pk[k]!==undefined,f=[],w=[];
 if(!S.vps.length&&!S.pliste)f.push('Keine Ansicht auf dem Blatt.');
 if(S.vps.some(q=>q.v.startsWith('l:'))&&!v('nord'))f.push('Nordpfeil fehlt (Grundriss auf dem Blatt): oben «Nordpfeil» ankreuzen.');
 if(!v('massstab')||(!S.vps.length&&!S.pliste))f.push('Massstab fehlt: im Plankopf «Massstab» ankreuzen.');
 if(!v('plannr')||!String(S.nr||'').trim())f.push('Plan-Nr. fehlt.');
 if(!v('projekt')||!String(P.projekt||'').trim())f.push('Projekt fehlt.');
 if(!v('datum'))f.push('Datum fehlt: im Plankopf «Datum» ankreuzen.');
 if(!v('index'))f.push('Index fehlt: im Plankopf «Index» ankreuzen.');
 if(C.M.aend&&C.M.aend.some(a=>a.sh&&a.sh.includes(S.id))&&!v('aend'))w.push('Änderungsliste ist im Plankopf ausgeschaltet.');
 const off=wolken().filter(q=>q.aufg&&!q.done&&q.sh&&q.sh.includes(S.id));if(off.length)w.push(off.length+' Änderung'+(off.length>1?'en':'')+' noch als Aufgabe offen.');
 return{f,w}}
const vorab=S=>{delete S.status;delete S.vdat;delete PAERR[S.id]};// Vorgabe jedes Blatts
function freigeben(S){const r=pruefen(S);PAERR[S.id]=r;if(r.f.length){C.renderProps();return'Plan '+S.nr+' noch nicht definitiv: '+r.f.join(' ')}
 S.status='frei';S.fdat=heute();if(!S.datum)S.datum=S.fdat;C.commit();C.pbUI();return'Plan '+S.nr+' definitiv am '+S.fdat+' (Index '+idxOf(S)+').'+(r.w.length?' Hinweis: '+r.w.join(' '):'')}
C.HOOKS.sheetProps.push(S=>{const e=PAERR[S.id];
 return`<div class="pa-sp" style="margin-top:12px;border-top:1px solid #ddd;padding-top:8px"><p class="sub"><b>Status</b> (oder Stempel auf dem Blatt anklicken): <span data-pastatus>${esc(statOf(S))}</span> · Index ${esc(idxOf(S))}</p>`+
 (e&&(e.f.length||e.w.length)?`<ul class="pa-err" style="margin:4px 0;padding-left:18px;font-size:12px">${e.f.map(x=>`<li style="color:${ROT}">${esc(x)}</li>`).join('')}${e.w.map(x=>`<li style="color:#a66d00">${esc(x)}</li>`).join('')}</ul>`:'')+
 `<div class="btns">${S.status==='frei'?'<button class="ib" data-pa="vorab" title="Roter Stempel VORABZUG mit Datum der Ausgabe">Wieder Vorabzug</button>':'<button class="ib" data-pa="frei" title="Prüft das Blatt und nimmt den Stempel VORABZUG weg">Definitiv</button>'}<button class="ib" data-pa="liste">Planliste</button></div>`+
 `<label style="display:flex;gap:6px;align-items:center;font-size:12px;margin-top:4px"><input type="checkbox" data-pa="pliste" style="width:auto;flex:none" ${S.pliste?'checked':''}>Planliste auf diesem Blatt (Deckblatt)</label></div>`});
$('#props').addEventListener('click',e=>{const b=e.target.closest('[data-pa]');if(!b||C.viewMode!=='layout'||b.type==='checkbox')return;const S=C.shCur();if(!S)return;const a=b.dataset.pa;
 if(a==='frei')C.say(freigeben(S));else if(a==='vorab'){vorab(S);C.commit();C.say('Plan '+S.nr+' trägt den Stempel VORABZUG. «Definitiv» nimmt ihn weg.')}else if(a==='liste')openList('liste')});
$('#props').addEventListener('change',e=>{const d=e.target.dataset;if(d.pa!=='pliste'||C.viewMode!=='layout')return;const S=C.shCur();if(!S)return;S.pliste=e.target.checked;C.commit();if(S.pliste)C.say('Planliste steht oben links auf dem Blatt und führt sich selbst nach.')});

// ---------- Projektbrowser ----------
C.HOOKS.pb.push(({li,g})=>g('pa','Planausgabe',li('pal:liste','Planliste ('+shs().length+')',false)+li('pal:aend','Änderungen ('+wolken().length+')',false)));
C.HOOKS.pbClick.push((k,v)=>{if(k!=='pal')return false;openList(v);return true});
C.HOOKS.refresh.push(()=>{for(const S of shs())if(!S.cdat)S.cdat=heute()});
C.HOOKS.commands.push(s=>{if(/^plan ?liste$/.test(s)){openList('liste');return'Planliste geöffnet.'}if(/^änderungen$/.test(s)){openList('aend');return'Änderungsliste geöffnet.'}
 if(/^((blatt|plan) (freigeben|definitiv)|definitiv)$/.test(s)){if(C.viewMode!=='layout'||!C.shCur())return'Zuerst links unter «Pläne» ein Blatt öffnen.';return freigeben(C.shCur())}
 if(/^(wolke|änderungswolke)$/.test(s)){if(C.viewMode==='schnitt'||C.viewMode==='ansicht')wolkeTool();else C.setTool('wolke');return'Wolke: Rahmen um die Änderung aufziehen.'}});
C.HOOKS.checks.push(()=>wolken().filter(w=>w.aufg&&!w.done).map(w=>['i','Änderung offen: '+w.t+' ('+viewName(w.v)+(w.i?', Index '+w.i:'')+')',null]));

// ---------- Planliste / Änderungen (Fenster) ----------
let TAB='liste';const SEL=new Set();
function openList(tab){TAB=tab||TAB;let o=$('#paList');if(!o){o=document.createElement('div');o.id='paList';document.body.appendChild(o);
  o.addEventListener('click',onListClick);o.addEventListener('change',onListChange)}
 o.style.display='flex';drawList()}
function drawList(){const o=$('#paList');if(!o)return;const S0=shs();for(const id of [...SEL])if(!S0.some(S=>S.id===id))SEL.delete(id);
 const th=a=>`<th style="text-align:left;padding:3px 6px;border-bottom:1.5px solid #333;font-weight:600">${a}</th>`,td=(a,st='')=>`<td style="padding:3px 6px;border-bottom:1px solid #ddd;${st}">${a}</td>`;
 let body='';
 if(TAB==='liste'){body=S0.length?`<table style="border-collapse:collapse;width:100%;font-size:13px"><tr>${th(`<input type="checkbox" data-pl="all" ${SEL.size===S0.length?'checked':''}>`)}${['Nr.','Name','Format','Massstab','Index','Datum','Status'].map(th).join('')}</tr>`+
   S0.map(S=>`<tr data-plrow="${S.id}">${td(`<input type="checkbox" data-pl="${S.id}" ${SEL.has(S.id)?'checked':''}>`)}${td(esc(S.nr))}${td(`<a href="#" data-plopen="${S.id}">${esc(S.name)}</a>`)}${td(esc(fmtOf(S)))}${td(esc(msOf(S)))}${td(esc(idxOf(S)),'font-weight:700')}${td(esc(datOf(S)))}${td(esc(statOf(S)),S.status==='frei'?'color:#0a7d2c;font-weight:600':'color:#777')}</tr>`).join('')+'</table>'
   :'<p class="sub">Noch kein Planblatt: links unter «Pläne» auf «+ Planblatt».</p>';
  body+=`<div class="btns" style="margin-top:10px"><button class="ib" data-plx="csv">CSV herunterladen</button><button class="ib" data-plx="pdf">PDF (gewählte Blätter)</button><button class="ib" data-plx="print">Drucken (gewählte)</button><button class="ib" data-plx="zip">SVG als ZIP</button></div><p class="sub">Blätter ankreuzen, dann PDF, Drucken oder ZIP: jedes Blatt eine Seite in seinem Format.</p>`}
 else{const W=wolken();body=W.length?`<table style="border-collapse:collapse;width:100%;font-size:13px"><tr>${['Index','Datum','Blätter','Ansicht','Änderung','Grund','Aufgabe',''].map(th).join('')}</tr>`+
   W.map(w=>`<tr>${td(esc(w.i||'–'),'font-weight:700;color:'+ROT)}${td(esc(w.d))}${td(esc((w.sh||[]).map(id=>{const S=S0.find(q=>q.id===id);return S?S.nr:''}).filter(Boolean).join(', ')||'–'))}${td(esc(viewName(w.v)))}${td(esc(w.t))}${td(esc(w.g||''))}${td(w.aufg?`<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-wdone="${w.id}" ${w.done?'checked':''}>${w.done?'erledigt':'offen'}</label>`:'–')}${td(`<button class="ib" data-wdel="${w.id}" title="Wolke entfernen (Index bleibt)">✕</button>`)}</tr>`).join('')+'</table>'
   :'<p class="sub">Noch keine Änderung. Werkzeug «Wolke» (C) wählen und einen Rahmen um die Änderung aufziehen.</p>'}
 o.innerHTML=`<div class="pa-box" style="width:min(860px,94vw);max-height:86vh;overflow:auto"><div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><div class="seg"><button data-pltab="liste" class="${TAB==='liste'?'on':''}">Planliste</button><button data-pltab="aend" class="${TAB==='aend'?'on':''}">Änderungen</button></div><div style="flex:1"></div><button class="ib" data-plx="zu">Schliessen</button></div>${body}</div>`}
async function onListClick(e){const o=$('#paList');if(e.target===o){o.style.display='none';return}
 const tb=e.target.closest('[data-pltab]');if(tb){TAB=tb.dataset.pltab;drawList();return}
 const op=e.target.closest('[data-plopen]');if(op){e.preventDefault();o.style.display='none';C.M.curSheet=op.dataset.plopen;C.LPV.fit=false;C.LSEL=null;C.setView('layout');C.renderProps();C.pbUI();return}
 const wd=e.target.closest('[data-wdel]');if(wd){C.M.wolken=wolken().filter(w=>w.id!==wd.dataset.wdel);C.commit();drawList();C.say('Wolke entfernt. Index und Eintrag im Plankopf bleiben.');return}
 const x=e.target.closest('[data-plx]');if(!x)return;const a=x.dataset.plx;
 if(a==='zu'){o.style.display='none';return}
 if(a==='csv'){C.say(await csv());return}
 const L=shs().filter(S=>SEL.has(S.id));if(!L.length){C.say('Zuerst links in der Liste Blätter ankreuzen.');return}
 if(/^(pdf|print|zip)$/.test(a)&&C.bild3){o.style.display='none';let ja=false;try{ja=await C.bild3.vorExport(L)}finally{o.style.display='flex'}if(!ja)return}
 if(a==='pdf'){x.disabled=true;x.textContent='PDF wird erstellt …';try{C.say(await pdf(L))}finally{drawList()}}
 else if(a==='print'){o.style.display='none';C.say(druck(L))}
 else if(a==='zip')C.say(await zip(L))}
function onListChange(e){const d=e.target.dataset;
 if(d.pl==='all'){if(e.target.checked)shs().forEach(S=>SEL.add(S.id));else SEL.clear();drawList();return}
 if(d.pl){e.target.checked?SEL.add(d.pl):SEL.delete(d.pl);drawList();return}
 if(d.wdone){const w=wolken().find(q=>q.id===d.wdone);if(w){w.done=e.target.checked;C.commit();drawList()}}}

// ---------- Ausgabe ----------
const fname=s=>String(s).replace(/[^\w\-äöüÄÖÜ.]+/g,'_');
const base=()=>fname(C.pkGet().projnr||'plan');
async function csv(){const q=s=>{s=String(s==null?'':s);return/[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 const rows=[['Nr.','Name','Format','Massstab','Index','Datum','Status','Definitiv am']].concat(shs().map(S=>[S.nr,S.name,fmtOf(S),msOf(S),idxOf(S),datOf(S),S.status==='frei'?'Definitiv':'Vorabzug',S.status==='frei'&&S.fdat||'']));
 const txt='﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n')+'\r\n';
 return await C.dl(base()+'_Planliste.csv',new Blob([txt],{type:'text/csv;charset=utf-8'}),'text/csv')?'Planliste als CSV gespeichert (Excel: Semikolon).':'CSV konnte nicht gespeichert werden.'}
function sheetStr(S){if(C.blattFit)C.blattFit(S);/* mod:blattpass */const [W,H]=C.shDim(S);return{W,H,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm">${C.paperSvg(S,true)}</svg>`}}
function render(L){if(C.viewMode==='d3')C.setView('plan');const out=L.map(S=>Object.assign({S},sheetStr(S)));C.renderPlan();return out}
function druck(L){const R=render(L);let pb=$('#printbox');if(!pb){pb=document.createElement('div');pb.id='printbox';document.body.appendChild(pb)}
 const sz=[...new Set(R.map(r=>r.W+'x'+r.H))];
 pb.innerHTML=`<style>${sz.map((s,i)=>{const [w,h]=s.split('x');return`@page pa${i}{size:${w}mm ${h}mm;margin:0}.pa${i}{page:pa${i};width:${w}mm;height:${h}mm}`}).join('')}.pap{break-after:page;overflow:hidden}.pap:last-child{break-after:auto}.pap svg{display:block}</style>`+
  R.map(r=>`<div class="pap pa${sz.indexOf(r.W+'x'+r.H)}">${r.svg}</div>`).join('');
 setTimeout(()=>{try{window.print()}catch(e){}},50);
 return R.length+' Blätter in der Druckansicht, jedes in seinem Format. Als PDF speichern oder drucken.'}
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`)&&loadScript.ok[src])return res();const s=document.createElement('script');s.src=src;s.onload=()=>{loadScript.ok[src]=1;res()};s.onerror=()=>rej(new Error('lädt nicht: '+src));document.head.appendChild(s)})}
loadScript.ok={};
async function pdf(L){try{await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js');await loadScript('https://cdn.jsdelivr.net/npm/svg2pdf.js@2.2.4/dist/svg2pdf.umd.min.js')}
 catch(e){return'PDF-Bibliothek nicht erreichbar (offline?). Stattdessen «Drucken (gewählte)» und dort «Als PDF speichern».'}
 const {jsPDF}=window.jspdf,R=render(L);let doc=null;const box=document.createElement('div');box.style.cssText='position:absolute;left:-30000px;top:0;width:10px;height:10px;overflow:hidden';document.body.appendChild(box);
 try{for(const r of R){const o=r.W>r.H?'landscape':'portrait';if(!doc)doc=new jsPDF({unit:'mm',format:[r.W,r.H],orientation:o,compress:true});else doc.addPage([r.W,r.H],o);
   box.innerHTML=r.svg;const el=box.firstElementChild;if(C.pdfFlatten)C.pdfFlatten(el);/* mod:plankopf Schraffuren */await doc.svg(el,{x:0,y:0,width:r.W,height:r.H})}
  const bl=doc.output('blob');return await C.dl(base()+'_Plaene_'+R.length+'_Blaetter.pdf',bl,'application/pdf')?'PDF mit '+R.length+' Seiten gespeichert ('+R.map(r=>r.S.nr+' '+r.S.fmt).join(', ')+').':'PDF konnte nicht gespeichert werden.'}
 catch(e){console.warn(e);return'PDF fehlgeschlagen ('+(e&&e.message||e)+'). Bitte «Drucken (gewählte)» verwenden.'}finally{box.remove()}}
// ZIP ohne Bibliothek (gespeichert, nicht komprimiert)
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zipBlob(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;const d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xffff,dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xffff;
 for(const f of files){const nm=enc.encode(f.name),da=enc.encode(f.data),cr=crc32(da);const h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,cr,true);h.setUint32(18,da.length,true);h.setUint32(22,da.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
  parts.push(h.buffer,nm,da);const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);c.setUint32(16,cr,true);c.setUint32(20,da.length,true);c.setUint32(24,da.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
  cen.push(c.buffer,nm);off+=30+nm.length+da.length}
 const cs=cen.reduce((a,b)=>a+(b.byteLength||b.length),0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...cen,e.buffer],{type:'application/zip'})}
async function zip(L){const R=render(L);const files=R.map(r=>({name:fname(r.S.nr+'_'+r.S.name+'_'+idxOf(r.S))+'.svg',data:r.svg}));
 return await C.dl(base()+'_Plaene_SVG.zip',zipBlob(files),'application/zip')?R.length+' Blätter als SVG im ZIP gespeichert.':'ZIP konnte nicht gespeichert werden.'}

// ---------- Stil ----------
{const st=document.createElement('style');st.textContent=`#paForm,#paList{position:fixed;inset:0;background:rgba(20,30,40,.35);display:none;align-items:center;justify-content:center;z-index:60}
.pa-box{background:#fff;border-radius:8px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-size:13px}
#paForm label{display:flex;flex-direction:column;gap:2px;margin:6px 0;font-size:12px;color:#444}#paForm input:not([type=checkbox]),#paForm select{padding:5px 6px;border:1px solid #bbb;border-radius:4px;font:inherit}
@media print{#paForm,#paList{display:none!important}}`;document.head.appendChild(st)}

// Für Tests und andere Erweiterungen
// ---------- Stempel anklicken: Vorabzug / Definitiv (Christian 25.12.2026 «Wo kann ich umstellen?») ----------
const pst=document.createElement('style');pst.textContent='#paStatPop{position:fixed;z-index:90;background:#fff;border:1px solid #c9ced6;border-radius:8px;box-shadow:0 6px 18px #0003;padding:6px;width:280px;font:12px Arial,sans-serif}#paStatPop button{display:block;width:100%;text-align:left;border:0;background:none;border-radius:5px;padding:5px 8px;cursor:pointer;font:600 12px Arial,sans-serif}#paStatPop button:hover{background:#f2f4f7}#paStatPop button.on{background:#eef4ff}#paStatPop button small{display:block;font-weight:400;color:#666}#paStatPop ul{margin:4px 0 2px;padding-left:18px}';document.head.appendChild(pst);
function statPop(S,x,y){let d=document.getElementById('paStatPop');if(!d){d=document.createElement('div');d.id='paStatPop';document.body.appendChild(d);
  d.addEventListener('click',e=>{const b=e.target.closest('[data-pst]');if(!b)return;const S=C.shCur();if(!S)return;const v=b.dataset.pst;
   if(v==='frei'){const m=freigeben(S);C.say(m);if(S.status==='frei')d.remove();else statPop(S,parseFloat(d.style.left),parseFloat(d.style.top));C.renderPlan();return}
   vorab(S);C.commit();C.say('Plan '+S.nr+' trägt den Stempel VORABZUG.');d.remove();C.renderPlan()});
  setTimeout(()=>document.addEventListener('pointerdown',function f(e){if(!d.contains(e.target)){d.remove();document.removeEventListener('pointerdown',f,true)}},true),0)}
 const e=PAERR[S.id],st=S.status==='frei'?'frei':'vorab';
 d.innerHTML=`<div style="padding:2px 8px 4px;color:#666">Plan ${esc(S.nr||'')} · Status</div>`+[['vorab','Vorabzug','roter Stempel VORABZUG mit Datum der Ausgabe'],['frei','Definitiv','prüft das Blatt, der Ausdruck ist dann ohne Stempel']]
  .map(([v,t2,k])=>`<button data-pst="${v}" class="${st===v?'on':''}">${t2}<small>${k}</small></button>`).join('')+
  (e&&(e.f.length||e.w.length)?`<ul>${e.f.map(x=>`<li style="color:${ROT}">${esc(x)}</li>`).join('')}${e.w.map(x=>`<li style="color:#a66d00">${esc(x)}</li>`).join('')}</ul>`:'');
 d.style.left=Math.max(4,Math.min(innerWidth-290,x-140))+'px';d.style.top=Math.max(4,Math.min(innerHeight-d.offsetHeight-8,y-d.offsetHeight-10))+'px';return d}
$('#plan').addEventListener('pointerdown',e=>{if(C.viewMode!=='layout'||e.button!==0)return;const g=e.target.closest&&e.target.closest('[data-pastat]');if(!g||!C.shCur())return;e.stopPropagation();e.preventDefault();statPop(C.shCur(),e.clientX,e.clientY)},true);
C.planausgabe={statPop,wDel,get WS(){return WS},set WS(x){WS=x},pruefen,freigeben,addWolke,nextIdx,openList,zipBlob,crc32,cloudPath};
