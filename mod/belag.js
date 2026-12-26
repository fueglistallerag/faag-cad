// mod:belag – Belag im Plan schreiben und Beläge fürs Devis (Christian 25.12.2026: «wenn ich im Plan hineinschreibe Parkett, dass dann das auch
// die Daten übernimmt aus dem Auswahlschein. Und ich nicht muss das nochmal hinterlegen»; «vom Auswahlschein … übernehmen für das Devis»).
// 1. Ändert sich der Belag im Raumstempel, in den Oberflächen oder kommt ein Raum dazu, übernimmt der Raum das passende Produkt aus der Auswahl
//    (M.bel, mod/auswahl.js). Nennt der Text das Produkt («Parkett Eiche natur»), gilt dieses. Passen mehrere, fragt das CAD, wenn der Belag
//    von Hand geschrieben wurde; sonst bleibt es offen. Mosaik und Sujet-Platten kommen nie von selbst.
// 2. «Beläge fürs Devis»: Datei für BAUZENTRO (Format bauzentro-belaege 1), je Produkt, Fläche, Fuge und Verlegung eine Position in m² mit Räumen.
//    Was nicht bekannt ist, fehlt und steht unter «offen». Räume ohne Produkt sind nicht dabei und werden gemeldet.
const C=window.CAD,H=C.HOOKS,A=C.auswahl,r2=v=>Math.round(v*100)/100,r4=v=>Math.round(v*1e4)/1e4;
H.vorCommit=H.vorCommit||[];

/* ================= 1. Belag geschrieben → Produkt ================= */
let ALT=null;// Raum → [Boden, Wand] beim letzten Stand
const stand=()=>{ALT=new Map((C.M&&C.M.rooms||[]).map(r=>[r.id,[...C.bwd(r).slice(0,2),r.fb,r.fw]]))};
H.start.push(stand);H.modelSet.push(()=>{ALT=null});H.refresh.push(stand);
const woerter=t=>String(t).toLowerCase().split(/[^a-zäöüéèà0-9]+/).filter(w=>w.length>2);
const ALLG=new Set(['parkett','platten','laminat','vinyl','linoleum','teppich','fugenloser','fugenlos','belag','bodenbelag','feinsteinzeug','keramik']);
function passend(t,L){const w=woerter(t).filter(x=>!ALLG.has(x));if(!w.length)return L;const g=L.filter(q=>{const n=woerter(q.name+' '+q.nr);return w.every(x=>n.some(y=>y.startsWith(x)))});return g.length?g:L}
const aussen=r=>/loggia|balkon|terrasse|sitzplatz/i.test(r.name||'');
function zuordnen(){const M=C.M;if(!M||!M.rooms)return;if(!ALT){stand();return}if(!(M.bel||[]).length)return;const frage={b:new Map(),w:new Map()},da=[];
 for(const r of M.rooms){if(r.ab||!r.poly)continue;const n=C.bwd(r),v=ALT.get(r.id)||[];
  for(const [i,k] of [[0,'b'],[1,'w']]){if(n[i]===v[i]&&(r['f'+k]||'')===(v[i+2]||'')||aussen(r))continue;const a=A.artVon(n[i]);if(!a||(k==='w'&&a!=='platten')||(k==='b'?A.gilt(r):r.plf&&r.plf.p))continue;
   const L=passend(n[i],k==='b'?A.bodenProdukte(a):A.wandProdukte());if(L.length===1){(k==='b'?A.bodenSetzen:A.wandSetzen)(r,L[0]);da.push(r.name+': '+[L[0].name||A.ARTN[a]][0])}
   else if(L.length>1&&(k==='b'?r.fb:r.fw)){const key=L.map(q=>q.id).join();(frage[k].get(key)||frage[k].set(key,{L,R:[],a}).get(key)).R.push(r.id)}}}
 stand();
 if(da.length)setTimeout(()=>C.say((da.length>3?da.length+' Räume':da.join(', '))+' aus dem Auswahlschein übernommen.'),0);
 const F=[...frage.b.values()].map(f=>({...f,k:'b'})).concat([...frage.w.values()].map(f=>({...f,k:'w'})));if(F.length)setTimeout(()=>fragen(F),0)}
function fragen(F){const f=F.shift();if(!f)return;const R=f.R.map(id=>C.M.rooms.find(r=>r.id===id)).filter(Boolean);if(!R.length)return fragen(F);
 A.fragen('Welche'+(f.a==='platten'?' Platten':f.a==='teppich'||f.a==='fugenlos'?'r '+A.ARTN[f.a]:'s '+A.ARTN[f.a])+(f.k==='w'?' an den Wänden':'')+' in '+R.map(r=>r.name).join(', ')+'?',f.L,id=>{const q=A.prod(id);if(q){for(const r of R)(f.k==='b'?A.bodenSetzen:A.wandSetzen)(r,q);C.commit();C.renderPlan();C.renderProps();C.say((q.name||A.ARTN[q.art])+' aus dem Auswahlschein übernommen.')}fragen(F)})}
H.vorCommit.push(()=>{try{zuordnen()}catch(e){console.warn('belag',e)}});

/* ================= 2. Beläge fürs Devis ================= */
const BKP={parkett:'281.7',laminat:'281.7',platten:'281.6',vinyl:'281.2',linoleum:'281.2',teppich:'281.2',fugenlos:'281.1'};
function devisDaten(){const G=new Map(),ohne=[];C.joints();
 const zu=(r,q,fl,F,m2)=>{if(!(m2>.005))return;const k=[q.id,fl,F.fu,F.vb,F.lage].join('|');let g=G.get(k);if(!g){const offen=[];if(q.art==='platten'){if(q.rek===undefined)offen.push('rektifiziert');if(!q.rg&&fl==='Boden')offen.push('Rutschfestigkeit');if(F.fu==null)offen.push('Fugenbreite');if(!q.fuf)offen.push('Fugenfarbe')}else if(q.art==='fugenlos'&&!q.rg)offen.push('Rutschfestigkeit');if(q.b>0&&!F.vb)offen.push('Verlegung');
   g={art:A.ARTN[q.art],flaeche:fl,bkp:fl==='Boden'?BKP[q.art]:'282.4',bezeichnung:q.name||'',artikel:q.nr||'',lieferant:q.lief||'',breite:q.b||null,laenge:q.h||null,staerke:q.d||null,rektifiziert:q.rek===undefined?null:q.rek,rutschfestigkeit:q.rg||'',barfuss:q.abc||'',fugenbreite:F.fu==null||q.art!=='platten'?null:r4(F.fu),fugenfarbe:q.fuf||'',verlegung:[F.vb?A.VB[F.vb].replace(/ \(.*/,''):'',F.lage].filter(Boolean).join(', '),raeume:[],menge:0,offen};G.set(k,g)}
  const lv=C.lvOf(r.lv);g.raeume.push({geschoss:lv?lv.name||lv.id:'',raum:r.name,menge:r2(m2)})};
 for(const r of C.M.rooms){if(r.ab||!r.poly||r.ph==='b')continue;const art=A.artVon(C.bwd(r)[0]);if(r.bod&&A.gilt(r)&&A.prod(r.bod.p))zu(r,A.prod(r.bod.p),'Boden',{fu:r.bod.fu,vb:r.bod.vbo||!r.bod.b?'':r.bod.vb,lage:C.verlege.ART[art.toLowerCase()]?'Laufrichtung '+C.verlege.text(r):''},Math.abs(C.polyArea(r.poly))+C.tuerBelag.m2(r)/* Türöffnungen */);else if(art&&!aussen(r))ohne.push(r.name+' (Boden)');
  for(const t of C.mengen.plTeile(r)){const q=A.prod(t.f.p);if(q)zu(r,q,t.extra?'Wand, einzelne Flächen':'Wand',{fu:t.f.fuo?null:t.f.fu,vb:t.f.vbo?'':t.f.vb,lage:t.f.fb>t.f.fh?'quer':t.f.fb<t.f.fh?'hoch':''},t.A);else ohne.push(r.name+(t.extra?' (einzelne Fläche)':' (Wand)'))}}
 const L=[...G.values()].sort((a,b)=>a.bkp.localeCompare(b.bkp)),n={};for(const g of L){const k=g.flaeche[0];n[k]=(n[k]||0)+1;g.nr=k+' '+n[k];g.menge=r2(g.raeume.reduce((s,x)=>s+x.menge,0))}
 const P=C.pkGet();return{D:{format:'bauzentro-belaege',version:1,projekt:{nummer:String(P.projnr||''),name:String(P.projekt||'')},belaege:L},ohne}}
async function devis(){const {D,ohne}=devisDaten();if(!D.belaege.length)return C.say('Noch kein Belag aus einem Auswahlschein in einem Raum. Zuerst «Auswahlschein laden» unter Import/Export.');const nr=D.projekt.nummer.replace(/[^\w-]+/g,'_'),of=D.belaege.filter(b=>b.offen.length);
 if(await C.dl((nr?nr+'_':'')+'belaege-devis.json',JSON.stringify(D),'application/json'))C.say(`${D.belaege.length} ${D.belaege.length===1?'Belag':'Beläge'} fürs Devis gespeichert. In BAUZENTRO bei der Ausschreibung (BKP 281 oder 282) auf «Beläge aus CAD» klicken.`+(of.length?' Offen: '+C.esc(of.map(b=>b.nr+' '+b.offen.join(', ')).join('; '))+'.':'')+(ohne.length?' Ohne Produkt und nicht dabei: '+C.esc(ohne.length>4?ohne.slice(0,4).join(', ')+' und '+(ohne.length-4)+' weitere':ohne.join(', '))+'.':''))}
// Gleicher Text nochmals getippt («Parkett» über der Vorgabe «Parkett»): wie neu geschrieben behandeln
function nochmals(id,k){const r=C.M.rooms.find(r=>r.id===id);if(!r||!(C.M.bel||[]).length)return;const n=C.bwd(r)[k==='b'?0:1],v=ALT&&ALT.get(id);if(!v||!A.artVon(n)||(k==='b'?A.gilt(r)&&r.bod.p:r.plf&&r.plf.p))return;r['f'+k]=n;v[k==='b'?0:1]='';C.commit();C.renderPlan();C.renderProps()}
C.belag={zuordnen,nochmals,devisDaten,devis};
H.commands.unshift(s=>/^(bel(ä|ae)ge|platten|parkett) (fürs|ins|für das) devis$/.test(s)?(devis(),'Beläge fürs Devis …'):null);
if(C.RB)C.RB.extra.push(()=>({tab:'Beschriften',group:'Listen',icon:'<path d="M3 4h9v9H3zM3 8.5h9M7.5 4v9M16 6h5M16 10h5M3 17h18M3 20h12"/>',label:'Beläge fürs Devis',title:'Beläge fürs Devis: je Produkt Fläche in m², Format, rektifiziert, Rutschfestigkeit, Fuge und Räume als Datei für BAUZENTRO',run(){devis()}}));
