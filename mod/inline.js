// Inline: Texte direkt im Plan ändern und Bauteile mit Grösse setzen.
// 1. Doppelklick (oder Klick auf den Text eines gewählten Elements) auf Raumname, Raumnummer, Boden/Wand/Decke im Raumstempel,
//    freien Text, Tür-/Fensternummer, Türmass, Bauteil-Beschriftung, Plankopf-Feld oder Ansichtstitel: Eingabe an dieser Stelle.
//    Enter übernimmt, Esc bricht ab, Tab springt zum nächsten Feld desselben Elements. Texte tragen dafür data-tx="art:id:feld".
// 2. Werkzeug Bauteil (B): Stütze, Unterzug, Aussparung, Sonderbauteil, Kamin fragen nach dem Setzen die Grösse am Cursor ab
//    (Vorgabe = zuletzt verwendet). Tippen ändert sofort, Enter übernimmt. Beschriftung im Plan «Stütze 25×25» (1:50) bzw. «ST 25/25» (1:100).
// 3. Aussparung und Sonderbauteil als Rechteck (L×B), Kreis (Ø) oder Polygon (Punkte klicken, Seitenlänge tippen).
const C=window.CAD;
const $=s=>document.querySelector(s);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const cmv=x=>Math.round(x*100);
const bbox=P=>{const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
const rectP=(x0,y0,x1,y1)=>[[Math.min(x0,x1),Math.min(y0,y1)],[Math.max(x0,x1),Math.min(y0,y1)],[Math.max(x0,x1),Math.max(y0,y1)],[Math.min(x0,x1),Math.max(y0,y1)]];
const circP=(c,d,n=24)=>{const P=[];for(let i=0;i<n;i++){const a=i/n*2*Math.PI;P.push([+(c[0]+d/2*Math.cos(a)).toFixed(4),+(c[1]+d/2*Math.sin(a)).toFixed(4)])}return P};
const isRectP=P=>P.length===4&&P.every((p,i)=>{const q=P[(i+1)%4];return Math.abs(p[0]-q[0])<1e-6||Math.abs(p[1]-q[1])<1e-6});

/* ================= Grösse lesen und schreiben ================= */
// «25x25», «25/25», «25×25 cm», «0.25×0.25», «0.25 x 0.25 m», «d30», «ø30», «Ø 0.3», «rund 30», «Stütze 30×30»
function parseSize(s0){const s=String(s0||'').toLowerCase().replace(/,/g,'.').trim();if(!s)return null;
 const rund=/[øØ⌀]|(^|[^a-zäöü])d\s*=?\s*\d|rund|durchm/.test(s);
 const nums=[...s.matchAll(/(\d+(?:\.\d+)?)\s*(mm|cm|m(?![a-zäöü]))?/g)].map(m=>({n:+m[1],u:m[2]||'',dot:m[1].includes('.')}));if(!nums.length)return null;
 const last=nums[nums.length-1].u,meter=nums.some(q=>q.dot&&q.n<10&&!q.u);
 const v=nums.map(q=>{const u=q.u||last;return u==='mm'?q.n/1000:u==='cm'?q.n/100:u==='m'?q.n:meter?q.n:q.n/100});
 if(v.some(x=>!(x>=.01&&x<=40)))return null;
 return rund?{rund:true,a:v[0]}:{a:v[0],b:v.length>1?v[1]:null}}
const bk=id=>!id?'':id.startsWith('BS')?'BS':id.startsWith('BU')?'BU':id.startsWith('BA')?'BA':id.startsWith('FF')?'FF':/^K\d+$/.test(id)?'K':'';
function btSize(el,sep='×'){const k=bk(el.id);
 if(k==='BS')return el.form==='rund'?'Ø '+cmv(el.b):cmv(el.b)+sep+cmv(el.t||el.b);
 if(k==='BU')return cmv(el.bw)+sep+cmv(el.h);
 if(k==='K')return cmv(el.b)+sep+cmv(el.t);
 if((k==='BA'||k==='FF')&&el.poly){if(el.form==='rund'&&el.d)return 'Ø '+cmv(el.d);const b=bbox(el.poly);return cmv(b[2]-b[0])+sep+cmv(b[3]-b[1])}
 return ''}
// Beschriftung im Plan: 1:50 ausgeschrieben, 1:100 und kleiner kurz nach SIA-400-Gepflogenheit
function btLabel(el){const k=bk(el.id),big=C.scale<=50,poly=(k==='BA'||k==='FF')&&el.poly&&el.form!=='rund'&&!isRectP(el.poly);
 if(k==='BS')return big?'Stütze '+btSize(el)+(el.mat==='stahl'?' Stahl':el.mat==='holz'?' Holz':''):'ST '+btSize(el,'/');// mod:einbau Holz
 if(k==='BU')return big?'Unterzug '+btSize(el)+(el.mat==='stahl'?' Stahl':''):'UZ '+btSize(el,'/');
 if(k==='BA')return big?C.esc(el.name||'Aussparung')+' '+(poly?'Polygon ':'')+btSize(el):'AS '+btSize(el,'/');
 if(k==='K'){const n=C.daN?C.daN(el):'Kamin',kz={Kamin:'K','Lüftung über Dach':'LÜ','Schacht über Dach':'SCH'}[n]||'DA';return big?n+' '+btSize(el):kz+' '+btSize(el,'/')}
 if(k==='FF')return (poly?'Polygon ':'')+btSize(el,big?'×':'/');
 return ''}
C.btLabel=btLabel;C.btSize=btSize;C.parseSize=parseSize;
const NAMES={BS:'Stütze',BU:'Unterzug',BA:'Aussparung',K:'Kamin',FF:'Sonderbauteil'};
// Grösse auf ein Bauteil anwenden. Rückgabe: Fehlertext oder ''
function applySize(el,v){const k=bk(el.id);if(!v)return 'Grösse nicht erkannt. Beispiele: 25×25, 25/40, 0.6×0.4, Ø 30.';
 if(k==='BS'){if(v.rund){el.form='rund';el.b=v.a;delete el.t}else{el.form='eckig';el.b=v.a;el.t=v.b||v.a}return ''}
 if(k==='BU'){if(v.rund)return 'Ein Unterzug ist rechteckig: Breite×Höhe, z.B. 25×40.';el.bw=v.a;if(v.b)el.h=v.b;return ''}
 if(k==='K'){if(v.rund)return 'Kamin: Breite×Tiefe, z.B. 36×36.';el.b=v.a;el.t=v.b||v.a;return ''}
 if(k==='BA'||k==='FF'){const b=bbox(el.poly),ctr=[(b[0]+b[2])/2,(b[1]+b[3])/2];
  if(v.rund){el.poly=circP(el.form==='rund'?ctr:ctr,v.a);el.form='rund';el.d=v.a;return ''}
  const L=v.a,B=v.b||v.a;if(el.form==='rund'||!isRectP(el.poly))el.poly=rectP(ctr[0]-L/2,ctr[1]-B/2,ctr[0]+L/2,ctr[1]+B/2);else el.poly=rectP(b[0],b[1],b[0]+L,b[1]+B);
  delete el.form;delete el.d;return ''}
 return 'Dieses Bauteil hat keine Grösse.'}

/* ================= Eingabefeld im Plan ================= */
let ED=null;// {inp, onInput, onDone, onCancel, onTab, keep, pristine, v0}
const inp=document.createElement('input');inp.id='inlEd';inp.setAttribute('autocomplete','off');inp.spellcheck=false;
{const st=document.createElement('style');st.textContent='#inlEd{position:absolute;z-index:8;display:none;border:1.5px solid #0a84ff;border-radius:3px;background:#fff;padding:0 4px;margin:0;box-shadow:0 2px 10px #0a84ff33;outline:none;color:#0a2540;line-height:1.2;min-width:44px;box-sizing:border-box}#inlEdHint{position:absolute;z-index:8;display:none;font:11px/1.3 system-ui,sans-serif;color:#555;background:#fffd;border-radius:3px;padding:1px 4px;pointer-events:none;white-space:nowrap}';document.head.appendChild(st)}
const hintEl=document.createElement('div');hintEl.id='inlEdHint';
function mount(){const pl=$('#plan');if(pl&&inp.parentNode!==pl){pl.appendChild(inp);pl.appendChild(hintEl)}}
function edOpen(o){mount();edClose();const pl=$('#plan').getBoundingClientRect();ED=Object.assign({pristine:true,v0:o.value},o);
 const fs=Math.max(11,Math.min(26,o.fs||13)),h=Math.round(fs*1.45+4),w=Math.max(o.w||0,44);
 Object.assign(inp.style,{display:'block',left:Math.round(o.x-pl.left)+'px',top:Math.round(o.y-pl.top)+'px',width:Math.round(w)+'px',height:h+'px',fontSize:fs+'px',fontFamily:o.font||C.FONT||'inherit',fontWeight:o.weight||'400'});
 inp.value=o.value;if(o.hint){hintEl.textContent=o.hint;Object.assign(hintEl.style,{display:'block',left:Math.round(o.x-pl.left)+'px',top:Math.round(o.y-pl.top+h+2)+'px'})}else hintEl.style.display='none';
 inp.focus();inp.select();setTimeout(()=>{if(ED&&document.activeElement!==inp){inp.focus();inp.select()}},0)}
function edClose(){const e=ED;ED=null;inp.style.display='none';hintEl.style.display='none';if(document.activeElement===inp)inp.blur();return e}
function edDone(){const e=ED;if(!e)return;const v=inp.value;edClose();e.onDone&&e.onDone(v,v!==e.v0,false,!e.pristine)}
function edCancel(){const e=ED;if(!e)return;edClose();e.onCancel&&e.onCancel()}
const SIZEKEY=/^[0-9.,x×*\/øØ⌀dmc ]$/i;
inp.addEventListener('keydown',ev=>{if(!ED)return;
 if(ED.passKeys&&ED.pristine&&ev.key.length===1&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&!SIZEKEY.test(ev.key)){// Werkzeugtaste direkt nach dem Setzen: Feld zu, Taste geht weiter
  ev.preventDefault();ev.stopPropagation();edDone();document.body.dispatchEvent(new KeyboardEvent('keydown',{key:ev.key,bubbles:true,cancelable:true}));return}
 ev.stopPropagation();
 if(ev.key==='Enter'){ev.preventDefault();if(ED.onEnter&&ED.onEnter(inp.value)===true)return;edDone();return}
 if(ev.key==='Escape'){ev.preventDefault();edCancel();return}
 if(ev.key==='Tab'&&ED.onTab){ev.preventDefault();const e=ED,v=inp.value;edClose();e.onDone&&e.onDone(v,v!==e.v0,true);e.onTab(ev.shiftKey);return}});
inp.addEventListener('input',()=>{if(!ED)return;ED.pristine=false;ED.onInput&&ED.onInput(inp.value)});
inp.addEventListener('blur',()=>{if(!ED)return;if(ED.keep){setTimeout(()=>{if(ED&&ED.keep&&document.activeElement===document.body)inp.focus()},0);return}edDone()});
// Klicks im Feld nicht an den Plan weitergeben
inp.addEventListener('pointerdown',e=>e.stopPropagation());

/* ================= 1. Texte direkt ändern ================= */
const split=key=>{const i=key.indexOf(':'),j=key.indexOf(':',i+1);return[key.slice(0,i),key.slice(i+1,j),key.slice(j+1)]};
const today=()=>new Date().toLocaleDateString('de-CH');
const AUTO={massstab:'Der Massstab kommt aus den Ansichten auf dem Blatt.',format:'Das Format stellst du beim Blatt ein (rechts).'};
function txGet(key){const [k,id,f]=split(key),M=C.M;if(C.TXX&&C.TXX[k])return C.TXX[k].get(id,f);/* mod:symbole2 eigene Felder (C.TXX[art]={get,set}) */
 if(k==='r'){const r=M.rooms.find(x=>x.id===id);if(!r)return null;if(f==='name')return r.name;if(f==='nr')return C.roomNr(r);const i='bwd'.indexOf(f);return i>=0?C.bwd(r)[i]:null}
 if(k==='t'){const t=M.texts.find(x=>x.id===id);return t?t.txt:null}
 if(k==='o'){const o=M.open.find(x=>x.id===id);if(!o)return null;if(f==='nr')return o.nr||'';if(f==='w')return C.fmD(C.tuerMass(o,'w')).replace(/<[^>]+>/g,'');if(f==='h')return C.fmD(C.tuerMass(o,'h')).replace(/<[^>]+>/g,'');/* mod:einbau ohne Hochzahl-Markup */if(f==='rw'||f==='rh')return C.fmD(o[f[1]]).replace(/<[^>]+>/g,'');/* mod:leibung Rohmass in der Innenkette */return null}
 if(k==='bt'){const el=C.findAny(id);return el?btSize(el):null}
 if(k==='vp'){const S=C.shCur(),vp=S&&S.vps[+id];return vp?C.vpTitle(vp):null}
 if(k==='pk'){const P=C.pkGet();if(AUTO[f])return null;
  if(id==='S'){const S=C.shCur();if(!S)return null;if(f==='inhalt')return S.inhalt||'';if(f==='plannr')return S.nr||'';if(f==='datum')return S.datum||today();if(f==='planart')return S.planart||'Werkplan';if(f==='index')return S.idx||P.index||'';return P[f]||''}
  if(['inhalt','datum','planart'].includes(f))return null;return P[f]||''}
 return null}
function txSet(key,v){let [k,id,f]=split(key),M=C.M,t=String(v).trim();if(C.TXX&&C.TXX[k])return C.TXX[k].set(id,f,t);/* mod:symbole2 */
 if(k==='r'){const r=M.rooms.find(x=>x.id===id);if(!r)return;if(f==='name'){if(!t)return C.say('Der Raum braucht einen Namen.');r.name=t}else if(f==='nr')r.nr=t||undefined;else{const i='bwd'.indexOf(f);r['f'+'bwd'[i]]=t||undefined}C.commit();return C.say('Raum '+r.name+' geändert.')}
 if(k==='t'){const x=M.texts.find(q=>q.id===id);if(!x)return;if(!t){M.texts=M.texts.filter(q=>q!==x);C.commit();return C.say('Text gelöscht.')}x.txt=t;C.commit();return}
 if(k==='o'){const o=M.open.find(x=>x.id===id);if(!o)return;if(f==='nr'){o.nr=t||undefined;C.commit();return}
  let n=C.numv(t);if(isNaN(n))return C.say('Mass nicht erkannt.');if(n>=20)n/=100;
  const roh=f==='rw'||f==='rh';if(roh)f=f[1];/* mod:leibung in der Innenkette steht das Rohmass */if(f==='w'){const s0=C.sel;C.sel=o.id;const z=roh?0:C.tuerZu(o).w;if(z)o.dg=1;/* mod:leibung getippt = Durchgang */C.edApply('ow',n+z);if(s0!==o.id)C.sel=s0;return}
  if(f==='h'){if(n<.2||n>4)return C.say('Höhe zwischen 0.20 und 4.00 m.');{const z=roh?0:C.tuerZu(o).h;if(z)o.dg=1;o.h=Math.round((n+z)*1e5)/1e5}o.tpl='frei';C.commit();return}}
 if(k==='bt'){const el=C.findAny(id);if(!el)return;const err=applySize(el,parseSize(t));if(err)return C.say(err);rememberSize(el);C.commit();return C.say(NAMES[bk(id)]+' '+btSize(el)+'.')}
 if(k==='vp'){const S=C.shCur(),vp=S&&S.vps[+id];if(!vp)return;delete vp.tt;const auto=C.vpTitle(vp);vp.tt=t&&t!==auto?t:undefined;C.commit();return}
 if(k==='pk'){const P=C.pkGet();
  if(id==='S'){const S=C.shCur();if(!S)return;const m={inhalt:'inhalt',plannr:'nr',datum:'datum',planart:'planart',index:'idx'}[f];if(m)S[m]=t||undefined;else P[f]=t}
  else P[f]=t;C.commit();return C.say('Plankopf geändert.')}}
function hitTx(cx,cy){let best=null,ba=1e12;for(const el of C.svg.querySelectorAll('[data-tx]')){const r=el.getBoundingClientRect();if(!r.width)continue;const p=3;if(cx<r.left-p||cx>r.right+p||cy<r.top-p||cy>r.bottom+p)continue;const a=r.width*r.height+(cx<r.left||cx>r.right||cy<r.top||cy>r.bottom?1e9:0);/* genau getroffen geht vor «knapp daneben»: in Tabellen auf dem Blatt stehen die Zeilen nur 4 px auseinander */if(a<ba){ba=a;best=el}}return best}
function txOpen(el){const key=el.dataset.tx,[k,id,f]=split(key);const v=txGet(key);
 if(v==null){if(k==='pk'&&AUTO[f])C.say(AUTO[f]);else if(k==='pk')C.say('Kommt automatisch. Auf dem Planblatt (Pläne) lässt es sich ändern.');return false}
 const r=el.getBoundingClientRect(),cs=getComputedStyle(el),m=el.getScreenCTM(),sc=m?Math.hypot(m.a,m.b):1,fs=(parseFloat(cs.fontSize)||12)*sc;
 let tw=0;try{tw=el.getComputedTextLength()*sc}catch(_){tw=r.width}
 const w=Math.max(tw,String(v).length*fs*.6)+fs*2,anc=cs.textAnchor||el.getAttribute('text-anchor')||'start',rot=Math.abs(r.width-tw)>4&&r.height>fs*1.8;
 const cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2,hh=fs*1.45+4;
 const x=rot||anc==='middle'?cx-w/2:anc==='end'?r.right-w+fs:r.left-4;
 const grp=[...C.svg.querySelectorAll('[data-tx]')].map(e=>e.dataset.tx).filter((q,i,a)=>q.startsWith(k+':'+id+':')&&a.indexOf(q)===i&&txGet(q)!=null);
 edOpen({x,y:cy-hh/2,w,fs,weight:cs.fontWeight,value:String(v),key,hint:k==='bt'?'z.B. 30×30, 25/40, 0.6×0.4, Ø 30 · Enter':grp.length>1?'Enter übernimmt · Tab nächstes Feld · Esc':'Enter übernimmt · Esc',
  onDone:(val,ch,tab,getippt)=>{if(ch)txSet(key,val);else if(getippt&&C.belag&&/^r:.*:[bw]$/.test(key))C.belag.nochmals(split(key)[1],split(key)[2])},/* gleicher Belag nochmals getippt: Produkt aus dem Auswahlschein übernehmen (mod/belag.js) */
  onTab:back=>{const i=grp.indexOf(key),nx=grp[(i+(back?grp.length-1:1))%grp.length];if(!nx||nx===key)return;requestAnimationFrame(()=>{const e2=C.svg.querySelector(`[data-tx="${CSS.escape(nx)}"]`);if(e2)txOpen(e2)})}});
 return true}
C.inlineEdit=key=>{const e=C.svg.querySelector(`[data-tx="${CSS.escape(key)}"]`);return e?txOpen(e):false};
const ownerOf=key=>{const [k,id]=split(key);if(k==='vw'&&(C.M.symb||[]).some(s=>s.id===C.sel&&s.vw===id))return C.sel;/* mod:bad3 Tiefe der Vorwand gehört auch dem Apparat daran */if(k==='balk'&&C.sel&&(C.M.terrasse||[]).some(t=>t.id===C.sel))return C.sel;/* mod:balkon Klick auf den Balkon wählt die Terrasse: Zahl gehört auch ihr */return k==='pk'&&id===''?'PK':k==='pk'||k==='vp'?null:id};
document.addEventListener('dblclick',e=>{if(!C.svg||!C.svg.contains(e.target))return;if(ED){e.stopImmediatePropagation();e.preventDefault();return}
 if(C.viewMode!=='layout'&&C.tool!=='sel')return;if(document.elementsFromPoint(e.clientX,e.clientY).some(x=>x.closest('[data-ka]')))return;/* Kamera über dem Raumnamen: Kamera öffnen */const el=hitTx(e.clientX,e.clientY);if(!el)return;
 if(txOpen(el)){e.stopImmediatePropagation();e.preventDefault()}},true);
// Klick auf den Text eines schon gewählten Elements öffnet das Feld sofort
// Eigene Doppelklick-Erkennung: der erste Klick wählt oft ein Element, der Plan wird neu gezeichnet und der Browser meldet dann kein dblclick
let LASTD={t:-1e4,x:0,y:0};
document.addEventListener('pointerdown',e=>{if(e.button!==0||!C.svg||!C.svg.contains(e.target)||e.shiftKey)return;if(e.target.closest&&e.target.closest('[data-hgm],[data-t3],[data-g6g],[data-ka]'))return;// Griffe von Entwässerung und Gefällepfeil (auch zusätzliche Abläufe, Christian 25.12.2026) gehen dem Text darunter vor; mod:plausi Prüfmarke über dem Text des gewählten Bauteils: Marke geht vor
 if(ED&&!ED.keep&&!ED.live){edDone()}
 const now=e.timeStamp/* Zeitpunkt des Klicks, nicht der Verarbeitung */,dbl=now-LASTD.t<450&&Math.hypot(e.clientX-LASTD.x,e.clientY-LASTD.y)<6;LASTD={t:dbl?-1e4:now,x:e.clientX,y:e.clientY};
 const elev=C.tool==='sel'&&(C.viewMode==='schnitt'||C.viewMode==='ansicht');if(!(C.viewMode==='plan'&&C.tool==='sel')&&!(dbl&&C.viewMode==='layout')&&!elev)return;const el=hitTx(e.clientX,e.clientY);if(!el)return;if(elev&&!/^hp:/.test(el.dataset.tx))return;/* Schnitt/Ansicht: Brüstungshöhe antippen */
 if(!dbl&&!/^hp:/.test(el.dataset.tx)/* Brüstungshöhe im Schnitt: ein Klick genügt */&&(!C.sel||ownerOf(el.dataset.tx)!==C.sel||/^t:/.test(el.dataset.tx)))return;// mod:fehler freier Text: Einzelklick wählt/zieht, erst Doppelklick ändert
 if(txOpen(el)){e.stopImmediatePropagation();e.preventDefault()}},true);

/* ================= 2./3. Bauteile mit Grösse ================= */
const LAST={BS:{a:.25,b:.25},BSR:{rund:true,a:.3}/* mod:einbau */,BU:{a:.25,b:.4},BA:{a:.6,b:.6},FF:{a:.6,b:.6},K:{a:.36,b:.36}};
C.btLAST=LAST;// mod:einbau
function rememberSize(el){const k=bk(el.id);if(!LAST[k])return;if(k==='BS'){if(el.form==='rund')LAST.BSR={rund:true,a:el.b};else LAST.BS={a:el.b,b:el.t||el.b}}/* mod:einbau */else if(k==='BU')LAST.BU={a:el.bw,b:el.h};else if(k==='K')LAST.K={a:el.b,b:el.t};
 else if(el.form==='rund')LAST[k]={rund:true,a:el.d};else{const b=bbox(el.poly);LAST[k]={a:b[2]-b[0],b:b[3]-b[1]}}}
const fmtV=v=>v.rund?'Ø '+cmv(v.a):cmv(v.a)+'×'+cmv(v.b||v.a);
let FORM='rect';// Aussparung/Sonderbauteil: rect | rund | poly
let MYBM=null,PEND=null,cur=null;// PEND: {bm, a:[x,y]} (zweiter Punkt) oder {bm,poly:[..]}
const MINE=['sonder','kamin'];
function curBm(){const on=[...document.querySelectorAll('[data-bm].on')].map(b=>b.dataset.bm);return on.find(b=>!MINE.includes(b))||on[0]||MYBM||'stuetze'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bm]');if(b){MYBM=b.dataset.bm;PEND=null;edClose()}
 const f=e.target.closest&&e.target.closest('[data-ilf]');if(f){FORM=f.dataset.ilf;PEND=null;edClose();C.toolOpt();C.renderPlan()}},true);
C.HOOKS.toolOpt.push(t=>{if(t!=='bauteil')return'';const bm=MYBM||curBm();// beim Neuzeichnen ist das DOM noch alt
 let h=[['sonder','Sonderbauteil','Körper aus Rechteck, Kreis oder Polygon (Höhe rechts).'],['kamin','Dachaufbau','Klick setzt Kamin, Lüftung oder Schacht über Dach; Grösse eintippen, Art rechts.']].map(m=>`<button class="tpl ${bm===m[0]?'on':''}" data-bm="${m[0]}">${m[1]}<small>${m[2]}</small></button>`).join('');
 if(bm==='aussp'||bm==='sonder')h+=`<div class="ilf" style="display:flex;gap:4px;margin:6px 0 2px">${[['rect','Rechteck'],['rund','Kreis'],['poly','Polygon']].map(([k,n])=>`<button class="tpl ${FORM===k?'on':''}" data-ilf="${k}" style="flex:1;text-align:center">${n}</button>`).join('')}</div>`;
 return h+'<p class="sub">Nach dem Setzen Grösse eintippen: 25×25, 25/40, 0.6×0.4, Ø 30 – Enter übernimmt.</p>'});
const snapP=p=>{try{return C.snapPoint(p,{faces:true}).p}catch(_){return p}};
const fieldAt=e=>({x:e.clientX+16,y:e.clientY+10});
// Grössenfeld für ein eben gesetztes Bauteil: Tippen ändert sofort
function liveField(el,e){const k=bk(el.id),orig=JSON.parse(JSON.stringify(el));const at=fieldAt(e);
 edOpen({x:at.x,y:at.y,w:96,fs:13,weight:'600',value:btSize(el),live:true,passKeys:true,hint:NAMES[k]+': Grösse tippen (z.B. '+(k==='BU'?'25×40':k==='BS'?'30×30, Ø 30':k==='K'?'36×36':'60×40, Ø 60')+') · Enter',
  onInput:v=>{const s=parseSize(v);if(!s)return;const t=JSON.parse(JSON.stringify(orig));Object.keys(el).forEach(q=>delete el[q]);Object.assign(el,t);if(!applySize(el,s))C.renderPlan()},
  onDone:(v,ch)=>{if(ch){const s=parseSize(v);Object.keys(el).forEach(q=>delete el[q]);Object.assign(el,JSON.parse(JSON.stringify(orig)));const err=applySize(el,s);if(err){C.renderPlan();return C.say(err)}rememberSize(el);C.commitSel(el.id);C.say(NAMES[k]+' '+btSize(el)+' gesetzt.')}},
  onCancel:()=>{Object.keys(el).forEach(q=>delete el[q]);Object.assign(el,orig);C.renderPlan()}})}
function mkEl(bm,poly,v){const M=C.M;
 if(bm==='aussp'){const x={id:C.nid('BA'),lv:M.cur,poly,name:'Schacht'};if(v&&v.rund){x.form='rund';x.d=v.a}M.aussp.push(x);return x}
 if(!M.forms){C.say('Sonderbauteile sind in dieser Fassung nicht verfügbar.');return null}
 const f={id:C.nid('FF'),lv:M.cur,poly,z0:0,h:1,top:1,mat:'beton',name:'Sonderbauteil'};if(v&&v.rund){f.form='rund';f.d=v.a}if(C.polyArea(f.poly)<0)f.poly.reverse();M.forms.push(f);return f}
function placed(el,e,txt){C.commitSel(el.id);rememberSize(el);C.say(txt);liveField(el,e)}
// Rechteck mit getippter Grösse von Punkt a in Richtung des Cursors
function rectFrom(a,q,v){const sx=q&&q[0]<a[0]?-1:1,sy=q&&q[1]<a[1]?-1:1,L=v.a,B=v.b||v.a;return rectP(a[0],a[1],a[0]+sx*L,a[1]+sy*B)}
function finishPoly(){const P=PEND;if(!P||!P.poly||P.poly.length<3){C.say('Polygon: mindestens drei Punkte.');return}PEND=null;edClose();const el=mkEl(P.bm,P.poly.map(p=>[+p[0].toFixed(4),+p[1].toFixed(4)]));if(!el)return;C.commitSel(el.id);C.say((P.bm==='aussp'?'Aussparung':'Sonderbauteil')+' als Polygon gesetzt ('+C.fm(Math.abs(C.polyArea(el.poly)))+' m²).');C.renderPlan()}
function polyDir(){const P=PEND.poly,a=P[P.length-1];if(!cur)return[1,0];let d=sub(cur,a);const l=len(d);if(l<1e-6)return[1,0];let an=Math.atan2(d[1],d[0]);an=Math.round(an/(Math.PI/12))*(Math.PI/12);return[Math.cos(an),Math.sin(an)]}
function polyField(e){const at=fieldAt(e);edOpen({x:at.x,y:at.y,w:90,fs:13,value:'',keep:true,hint:'Seitenlänge tippen + Enter · Enter leer = schliessen · Esc',
 onEnter:v=>{if(!PEND||!PEND.poly)return false;if(!String(v).trim()){finishPoly();return true}const s=parseSize(v);if(!s){C.say('Länge nicht erkannt, z.B. 120 oder 1.2');inp.select();return true}
  const P=PEND.poly,a=P[P.length-1];P.push(add(a,mul(polyDir(),s.a)));inp.value='';C.renderPlan();return true},
 onCancel:()=>{PEND=null;C.renderPlan()}})}
C.HOOKS.down.unshift((e,p)=>{
 if(ED&&ED.live&&e.button===0)edDone();
 if(C.viewMode!=='plan'||e.button!==0||C.tool!=='bauteil')return false;
 const bm=curBm(),M=C.M,sp=snapP(p);
 if(bm==='stuetze'||bm==='stuetze_r'){const v=bm==='stuetze_r'?LAST.BSR:LAST.BS,s={id:C.nid('BS'),lv:M.cur,p:sp,form:v.rund?'rund':'eckig',b:v.a,t:v.rund?undefined:(v.b||v.a),rot:0,mat:C.stMat||'beton'};/* mod:einbau eckig/rund getrennt */if(v.rund)delete s.t;M.stuetzen.push(s);e.preventDefault();placed(s,e,'Stütze '+btSize(s)+' gesetzt. Grösse eintippen oder weiter setzen.');return true}
 if(bm==='kamin'){const v=LAST.K;let n=1;while((M.kamine||[]).some(k=>k.id==='K'+n))n++;const K={id:'K'+n,x:sp[0],y:sp[1],b:v.a,t:v.b||v.a,ok:null};(M.kamine=M.kamine||[]).push(K);e.preventDefault();placed(K,e,'Dachaufbau '+btSize(K)+' gesetzt. Höhe nach VKF/LRV wird geprüft.');return true}
 if(bm==='unterzug'){e.preventDefault();if(!PEND||PEND.bm!=='unterzug'){PEND={bm,a:sp};C.renderPlan();return true}
  const a=PEND.a;PEND=null;if(len(sub(sp,a))<.1){C.renderPlan();return true}const v=LAST.BU,u={id:C.nid('BU'),lv:M.cur,a,b:sp,bw:v.a,h:v.b||.4,mat:'beton'};M.unterzuege.push(u);placed(u,e,'Unterzug '+btSize(u)+' gesetzt (unter der Decke).');return true}
 if(bm==='aussp'||bm==='sonder'){e.preventDefault();const k=bm==='aussp'?'BA':'FF';
  if(FORM==='rund'){const v=LAST[k].rund?LAST[k]:{rund:true,a:Math.min(LAST[k].a,LAST[k].b||LAST[k].a)};const el=mkEl(bm,circP(sp,v.a),v);if(el)placed(el,e,NAMES[k]+' Ø '+cmv(v.a)+' gesetzt.');return true}
  if(FORM==='poly'){if(!PEND||!PEND.poly||PEND.bm!==bm){PEND={bm,poly:[sp]};polyField(e);C.renderPlan();return true}
   const P=PEND.poly;if(P.length>=3&&len(sub(sp,P[0]))<Math.max(.05,8/C.pv.s)){finishPoly();return true}if(len(sub(sp,P[P.length-1]))>.02)P.push(sp);C.renderPlan();if(!ED)polyField(e);return true}
  // Rechteck: erster Punkt, dann zweite Ecke klicken oder Grösse tippen
  if(!PEND||PEND.bm!==bm||!PEND.a){const v0=LAST[k].rund?{a:LAST[k].a,b:LAST[k].a}:LAST[k];PEND={bm,a:sp,v:null};const at=fieldAt(e);
   edOpen({x:at.x,y:at.y,w:96,fs:13,weight:'600',value:fmtV(v0),keep:true,hint:'Länge×Breite tippen + Enter (oder Ø) · oder zweite Ecke klicken',
    onInput:v=>{if(PEND)PEND.v=parseSize(v);C.renderPlan()},
    onEnter:v=>{if(!PEND)return false;const s=parseSize(v);if(!s){C.say('Grösse nicht erkannt, z.B. 60×40 oder Ø 30.');return true}
     const a=PEND.a,q=cur;PEND=null;edClose();let el;if(s.rund)el=mkEl(bm,circP(a,s.a),s);else el=mkEl(bm,rectFrom(a,q,s));if(!el)return true;C.commitSel(el.id);rememberSize(el);C.say(NAMES[k]+' '+btSize(el)+' gesetzt.');return true},
    onCancel:()=>{PEND=null;C.renderPlan()}});C.renderPlan();return true}
  const a=PEND.a,typed=PEND.v&&ED&&!ED.pristine?PEND.v:null;PEND=null;edClose();let el;
  if(typed)el=typed.rund?mkEl(bm,circP(a,typed.a),typed):mkEl(bm,rectFrom(a,sp,typed));
  else{if(Math.abs(sp[0]-a[0])<.05||Math.abs(sp[1]-a[1])<.05){C.say('Die Aussparung ist zu schmal.');C.renderPlan();return true}el=mkEl(bm,rectP(a[0],a[1],sp[0],sp[1]))}
  if(!el)return true;C.commitSel(el.id);rememberSize(el);C.say(bm==='aussp'?'Aussparung '+btSize(el)+' in der Decke über '+C.lvOf(M.cur).name+' gesetzt.':'Sonderbauteil '+btSize(el)+' gesetzt. Höhe rechts.');return true}
 return false});
C.HOOKS.move.push((e,p)=>{cur=p;if(PEND&&C.tool==='bauteil'&&C.viewMode==='plan')C.renderPlan();return false});
C.HOOKS.dbl.unshift(()=>{if(PEND&&PEND.poly&&C.tool==='bauteil'){finishPoly();return true}return false});
C.HOOKS.keys.push((e,k)=>{if(PEND&&k==='escape'){PEND=null;edClose();C.renderPlan();return true}if(PEND&&PEND.poly&&k==='enter'){finishPoly();return true}return false});
C.HOOKS.refresh.push(()=>{if(C.tool!=='bauteil'&&PEND){PEND=null;if(ED&&ED.keep)edClose()}});

/* ---------- Zeichnen: Vorschau, Beschriftung Kamin und Sonderbauteil ---------- */
const lbl=(c,s,fs,col,key,anchor='start')=>`<text data-tx="${key}" x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}" font-size="${fs}" font-family="${C.FONT}" fill="${col}" text-anchor="${anchor}" dominant-baseline="middle" pointer-events="none">${s}</text>`;
C.HOOKS.planDraw.push(lv=>{let o='';const T=C.T,fs=T(1.8),M=C.M;
 if(fs>=5){for(const K of M.kamine||[]){const c=C.W2S([K.x-K.b/2,K.y+K.t/2]);o+=lbl([c[0],c[1]-T(1.6)],btLabel(K),fs,C.sel===K.id?'#0a84ff':'#333','bt:'+K.id+':size')}
  for(const f of (M.forms||[]).filter(x=>x.lv===lv&&x.poly&&x.poly.length>2)){const b=bbox(f.poly),c=C.W2S([(b[0]+b[2])/2,b[1]]);o+=lbl([c[0],c[1]+T(2)],btLabel(f),fs,C.sel===f.id?'#0a84ff':'#333','bt:'+f.id+':size','middle')}}
 if(!PEND||C.tool!=='bauteil'||lv!==M.cur)return o;
 const st='fill="rgba(10,132,255,.08)" stroke="#0a84ff" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"';const q=cur?snapP(cur):null;
 if(PEND.bm==='unterzug'&&q){const a=PEND.a,d=sub(q,a),l=len(d)||1,n=[-d[1]/l,d[0]/l],h=LAST.BU.a/2;o+=`<polygon points="${C.PL([add(a,mul(n,h)),add(q,mul(n,h)),add(q,mul(n,-h)),add(a,mul(n,-h))])}" ${st}/>`}
 if(PEND.a&&PEND.bm!=='unterzug'){const v=PEND.v;let P=null;if(v&&ED&&!ED.pristine)P=v.rund?circP(PEND.a,v.a):rectFrom(PEND.a,q,v);else if(q)P=rectP(PEND.a[0],PEND.a[1],q[0],q[1]);
  if(P){o+=`<polygon points="${C.PL(P)}" ${st}/>`;const b=bbox(P),c=C.W2S([(b[0]+b[2])/2,b[3]]);o+=`<text x="${c[0]}" y="${c[1]-8}" text-anchor="middle" font-size="12" fill="#0a84ff" pointer-events="none">${cmv(b[2]-b[0])}×${cmv(b[3]-b[1])}</text>`}}
 if(PEND.poly){const P=PEND.poly,a=P[P.length-1];let nx=q;if(q&&ED&&inp.value.trim()){const s=parseSize(inp.value);if(s)nx=add(a,mul(polyDir(),s.a))}
  const pts=nx?P.concat([nx]):P;o+=`<polyline points="${C.PL(pts)}" ${st.replace('rgba(10,132,255,.08)','none')}/>`+(P.length>=2?`<polygon points="${C.PL(pts)}" fill="rgba(10,132,255,.08)" stroke="none" pointer-events="none"/>`:'');
  o+=P.map((p,i)=>{const s=C.W2S(p);return `<circle cx="${s[0]}" cy="${s[1]}" r="${i===0&&P.length>=3?6:3.5}" fill="${i===0&&P.length>=3?'#fff':'#0a84ff'}" stroke="#0a84ff" stroke-width="1.5" pointer-events="none"/>`}).join('');
  if(nx){const m=C.W2S(mul(add(a,nx),.5));o+=`<text x="${m[0]}" y="${m[1]-8}" text-anchor="middle" font-size="12" fill="#0a84ff" pointer-events="none">${cmv(len(sub(nx,a)))}</text>`}}
 return o});

/* ---------- Befehlszeile ---------- */
C.HOOKS.commands.push(s=>{const m=s.match(/^(sonderbauteil|kamin setzen mit grösse|kreis|polygon|rechteck)$/);if(!m)return null;
 if(m[1]==='sonderbauteil'){MYBM='sonder';C.setTool('bauteil');C.toolOpt();return 'Sonderbauteil: Rechteck, Kreis oder Polygon wählen und in den Plan klicken.'}
 if(['kreis','polygon','rechteck'].includes(m[1])&&C.tool==='bauteil'){FORM={kreis:'rund',polygon:'poly',rechteck:'rect'}[m[1]];C.toolOpt();return 'Form: '+m[1]+'.'}
 return null});
