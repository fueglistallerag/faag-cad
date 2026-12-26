// mod:stift – Stift «Eigenschaften übertragen» (Christian 26.12.2026: «ich klicke das Objekt an, von welchem ich die Eigenschaften
// übernehmen will mit dem Stift und wähle alle anderen Objekte an … oder auch an alle übertragen wählen»).
// 1. Start: Knopf im Register Zeichnen, Rechtsklick/Leiste am Bauteil (gewähltes Bauteil = Vorlage), Kürzel MA.
// 2. Danach überträgt jeder Klick auf ein gleichartiges Bauteil (Grundriss, Fassade, Schnitt, 3D). Ein Klick bzw. «Alle» = ein Ctrl+Z. Esc beendet.
// 3. Was mitgeht, steht im kleinen Feld oben als Haken. Lage, Nummer, Name, Anschlagseite gehen nie mit, Grösse und Öffnungsart nur mit Haken.
// 4. Öffnungen: neue, hier unbekannte Felder gehen unter «Übriges» von selbst mit (z. B. Rahmenverbreiterung). Was die Vorlage nicht hat, fällt am Ziel weg.
//    Fensterbank, Glas, Rahmen stehen im Fenstertyp: das Ziel bekommt denselben Typ. Passt der nicht ganz (Hebeschiebe, andere Flügelzahl
//    im Namen, abgewählte Gruppen), entsteht einmal ein eigener Typ, nie einer je Fenster.
// 5. Andere Bauteile: feste Liste je Art (ART), damit nie Lage oder Name mitgeht. Neue Eigenschaft einer Art dort eintragen.
const C=window.CAD,H=C.HOOKS,esc=s=>C.esc(String(s)),J=v=>JSON.stringify(v),kopie=v=>JSON.parse(J(v)),r5=v=>Math.round(v*1e5)/1e5;
const FT=()=>C.ftypen,wandOf=o=>C.M.walls.find(w=>w.id===o.wall),lvVon=el=>el.lv||(wandOf(el)||{}).lv;
const cm=v=>String(Math.round(v*1000)/10).replace('.',',');
const hs=o=>{const T=FT().typ(o.ft);return T?T.art==='hs':o.oa==='s'||/^HS/.test(o.tpl||'')};
const tuerAussen=o=>!!(C.tueran&&C.tueran.aussen(o));
const daemmt=w=>((C.WT[w.type]||{}).layers||[]).some(l=>l[0]==='daemm');
const AUSSENR=/loggia|balkon|terrasse|sitzplatz|vorplatz|laube/i;
const joinT=a=>a.filter(Boolean).join(', ');

/* ================= Was mitgeht ================= */
// k = Felder am Bauteil, t = Felder im Fenster-/Türtyp, aus = Haken anfangs leer, x = Wert der Vorlage in Worten, h = nur zeigen, wenn wahr
const TT=(o,k)=>{const T=FT().typ(o.ft);return T&&T[k]};
const FENSTER=[
 {id:'bank',n:'Fensterbank',t:['fbiMat','fbiUe','fbaMat','fbaUe','fbaTropf','fbaNeig'],x:o=>FT().typ(o.ft)?`innen ${TT(o,'fbiMat')}, aussen ${TT(o,'fbaMat')}`:''},
 {id:'farbe',n:'Material und Farbe',k:['mat','fa','fi'],t:['mat'],x:o=>joinT([o.mat,C.fenFaText(o)&&'aussen '+C.fenFaText(o),C.fenFiText(o)&&'innen '+C.fenFiText(o)])},
 {id:'rahmen',n:'Rahmen und Griff',t:['rb','rt','fb','leib','griff','dicht','schw','sch'],x:o=>FT().typ(o.ft)?`Rahmen ${cm(TT(o,'rb'))} cm`:''},
 {id:'glas',n:'Glas',k:['glas','uw','bsk'],t:['glas'],x:o=>String(o.glas||TT(o,'glas')||'').split(',')[0]},
 {id:'sonne',n:'Sonnenschutz',k:['sk','skh','skm','skl','skv','vs'],t:['sk','skh'],x:o=>o.sk?'':'keiner'},
 {id:'lage',n:'Lage in der Wand',k:['lage','frei'],t:['lage','frei'],x:o=>({mw:'aussen',daemm:'in der Dämmung',innen:'innen'})[o.lage||'mw']||''},
 {id:'verb',n:'Rahmenverbreiterung',k:['rvo','rvd','rvl','rvr','rvu'],h:()=>!!C.rahmenverb,x:o=>{const v=verbVon(o),S=v.S||{};return joinT([v.rvd?'oben bis Decke':v.rvo>0&&'oben '+cm(v.rvo),...SEITEN.map(k=>S[k]>0&&k+' '+cm(S[k]))])||'ohne'}},// mod/rahmenverb.js rechnet am Ziel
 {id:'rest',n:'Übriges',rest:1},
 {id:'oeff',n:'Öffnungsart',k:['oa','fl','flFix','teil','fest','typ','bib','biblio','stuff'],t:['stulp'],aus:1,x:o=>(o.fl||1)+' Flügel'},
 {id:'gross',n:'Grösse',k:['w','h','sill','fmass'],aus:1,x:o=>`${cm(o.w)} × ${cm(o.h)} cm`}];
const TUER=[
 {id:'zarge',n:'Zarge und Blatt',k:['mat','glas','glt','glt2'],t:['zf','zfo','blatt','ei','mb','besch','mat'],x:o=>joinT([o.mat,(FT().typ(o.ft)||{}).name])},
 {id:'brand',n:'Brandschutz',k:['bsk','uw'],x:o=>o.bsk||'ohne'},
 {id:'anschl',n:'Anschluss und Schwelle',k:['ans','leibd','bl','os','schw','abel','az','gra'],h:o=>tuerAussen(o)||o.ea},
 {id:'rest',n:'Übriges',rest:1},
 {id:'oeff',n:'Türart',k:['typ','oa','fl','flFix','teil','fest','st','sts','seite','lauf','tief','grl','grb','bib','biblio','stuff','vs'],aus:1},
 {id:'gross',n:'Grösse',k:['w','h','dg','bh','et','fmass'],aus:1,x:o=>`${cm(o.w)} × ${cm(o.h)} cm`}];
// Nie: Lage, Nummer, Anschlag, Phase. ft/tpl setzt typSetzen
const NIE=new Set(['id','kind','wall','t','hinge','swing','nr','ph','ab','li','art','ea','ks','ft','tpl','hide','pin','name','bem','ang','lv','sill','w','h','dg']);
const G=(id,n,k,x,z)=>({id,n,k,x,...z}),farbO=r=>C.bwd?C.bwd(r):[r.fb,r.fw,r.fd];
const ART={
 wall:[G('typ','Wandtyp',['type'],w=>(C.WT[w.type]||{}).kurz),G('brand','Brandschutz',['bsk'],w=>w.bsk||'ohne'),G('gross','Wandhöhe',['h'],w=>w.h?cm(w.h)+' cm':'geschosshoch',{aus:1})],
 room:[G('boden','Boden',['fb','belag','bibB'],r=>farbO(r)[0]),G('wand','Wände',['fw','fw2','bibW'],r=>farbO(r)[1]),G('decke','Decke',['fd','us'],r=>farbO(r)[2]),G('sok','Sockel',['sok'])],
 stair:[G('ausf','Ausführung',['bau','schr']),G('hl','Handlauf',['hl']),G('gross','Breite und Auftritt',['w','g'],s=>`${cm(s.w)} / ${cm(s.g)} cm`,{aus:1})],
 // Garnituren (ausst) stehen an ihrem Platz im Raum und gehen nicht mit
 symb:[G('farbe','Farbe',['mfa']),G('ausf','Ausführung',['az','ok','mo','mop','moM','os','kfr','ap','app','mod','wp','art','neig','vg','vz']),G('gross','Grösse',['w','d'],null,{aus:1})],
 terrasse:[G('belag','Belag',['belag','holzB','holzF']),G('rand','Rand und Abschluss',['rand','bruM','bruAns','hp']),G('auf','Aufbau und Gefälle',['nutz','auf','abs','gef','gefIn','dmin','trenn'])],
 gelaender:[G('ausf','Ausführung',['art','mont','sp','typ','begr','bes']),G('gross','Höhe',['h'],null,{aus:1})],
 fallrohr:[G('mat','Material',['mat'],e=>e.mat)],
 stuetzen:[G('mat','Form und Material',['form','mat'],e=>C.MATNAME[e.mat]||e.mat),G('gross','Querschnitt',['b','t'],null,{aus:1})],
 unterzuege:[G('mat','Material',['mat'],e=>C.MATNAME[e.mat]||e.mat),G('gross','Querschnitt',['bw','h'],null,{aus:1})],
 kamin:[G('mat','Material',['mat'])]};
// Arten ohne eigene Liste (2D-Linien, Texte …): alles ausser Lage, Name und Verweisen, wie bisher beim Kürzel MA
const OHNE=new Set(['id','lv','a','b','c','p','poly','pts','pos','x','y','rot','mir','dir','base','wall','t','ph','ab','nr','ks','hide','pin','name','txt','loch','hinge','kind','auto','key','n','u']);
const WORT={wall:['Wand','Wände'],room:['Raum','Räume'],stair:['Treppe','Treppen'],symb:['Symbol','gleiche Symbole'],terrasse:['Terrasse','Terrassen'],gelaender:['Geländer','Geländer'],fallrohr:['Fallrohr','Fallrohre'],stuetzen:['Stütze','Stützen'],unterzuege:['Unterzug','Unterzüge'],kamin:['Kamin','Kamine']};
const LISTE={wall:'walls',room:'rooms',open:'open',stair:'stairs',text:'texts',kamin:'kamine'};

const xk=id=>C.XK.find(x=>id.startsWith(x.pre)&&(C.M[x.k]||[]).some(e=>e&&e.id===id));
// Beschreibung eines Bauteils: k Art, fam nur Gleiches bekommt Gleiches, rolle für «Alle»
function info(id){if(!id)return null;let el;try{el=C.findAny(id)}catch(e){return null}if(!el||typeof el!=='object'||!el.id)return null;const k0=C.kindOf(id),x=xk(id);
 if(k0==='open'&&!x){if(!['fenster','tuer'].includes(el.kind)||el.art)return null;const tor=el.ea==='garage',ht=el.ea==='haustuer';
  return{id,el,k:'open',l:'open',fam:'open:'+el.kind+':'+(el.ea||''),rolle:el.kind==='tuer'&&!el.ea?(tuerAussen(el)?'aussen':'innen'):'',gr:el.kind==='fenster'?FENSTER:TUER,w:el.kind==='fenster'?['Fenster','Fenster']:tor?['Garagentor','Garagentore']:ht?['Haustür','Haustüren']:el.ea?['Öffnung','gleiche Öffnungen']:['Tür',tuerAussen(el)?'Aussentüren':'Innentüren']}}
 const k=x?x.k:k0;if(k==='dim'||(!x&&!LISTE[k0])||k==='refl'||k==='terrain'||k==='s2decke')return null;
 if(k==='wall'&&(el.vw||el.li))return null;// Vorwand und Liftschacht haben eigene Regeln
 const l=x?x.k:LISTE[k0],w=WORT[k]||[x?x.name:'Bauteil','gleiche Bauteile'];
 return{id,el,k,l,fam:k+':'+(k==='symb'?el.s:k==='wall'?(daemmt(el)?'a':'i'):k==='room'?(AUSSENR.test(el.name||'')?'a':'i'):''),rolle:'',gr:ART[k]||[{id:'alles',n:'Darstellung',alles:1}],w}}

/* ================= Übertragen ================= */
const AN={};// Haken je Art, bleiben während der Sitzung
const an=(q,g)=>{const m=AN[q.k+(q.el.kind||'')]||{};return m[g.id]!==undefined?m[g.id]:!g.aus};
const setze=(ziel,quelle,k)=>{if(quelle[k]===undefined)delete ziel[k];else ziel[k]=kopie(quelle[k])};
const bekannt=gr=>new Set(gr.flatMap(g=>g.k||[]));
const restK=(q,o)=>{const b=bekannt(q.gr);return[...new Set([...Object.keys(q.el),...Object.keys(o)])].filter(k=>!NIE.has(k)&&!b.has(k)&&!k.startsWith('_'))};

// Fenster-/Türtyp: das Ziel bekommt die Typwerte der Vorlage aus den gewählten Gruppen
const STULP=/\s*(mit|ohne)\s+Stulp/i;
function typSetzen(q,o,L){const S=FT().typ(q.el.ft);if(!S)return;const alt=FT().typ(o.ft),fremd=o.kind==='fenster'&&hs(o)!==hs(q.el);
 let ks=L.flatMap(g=>g.t||[]);if(!ks.length)return;
 if(fremd)ks=ks.filter(k=>['fbaMat','fbaUe','fbaTropf','fbaNeig','mat','glas','sk','skh','lage'].includes(k));
 const art=o.kind==='fenster'?(hs(o)?'hs':'fe'):S.art,nf=+o.fl||1;
 const basis=alt||FT().typ(art==='hs'?'HS2':art==='fe'?'DKS':'STZ108');
 const soll={};for(const g of q.gr)for(const k of g.t||[])soll[k]=ks.includes(k)?S[k]:!alt&&(k==='fbiMat'||k==='fbaMat')?'keine':k==='stulp'&&!alt?(nf===2?S.stulp:false):basis[k];
 // Werte, welche die Öffnung selber trägt (Material, Lage, Sonnenschutz), müssen im Typ nicht übereinstimmen
 const egal=new Set(['mat','lage','sk','skh','mb']);if(nf<2)egal.add('stulp');
 const zahl=n=>{const m=String(n).match(/(\d)\s*-?\s*tlg/i);return m?+m[1]:0},passt=T=>T&&T.art===art&&T.kind===o.kind&&(art==='hs'||!zahl(T.name)||zahl(T.name)===nf)&&!(nf<2&&/mit Stulp/i.test(T.name))&&Object.keys(soll).every(k=>egal.has(k)||J(T[k]===undefined?null:T[k])===J(soll[k]===undefined?null:soll[k]));
 let T=[alt,S,...FT().allTypes(o.kind)].find(passt);
 if(!T){const u=FT().dupType((fremd&&alt||S).id);Object.assign(u,kopie(soll));u.art=art;u.kind=o.kind;let n=(fremd?basis:S).name.replace(/ Kopie$/,'');
  if(o.kind==='fenster'&&art!=='hs'){n=n.replace(/\d(\s*-?\s*tlg)/i,nf+'$1');if(!soll.stulp||nf<2)n=n.replace(STULP,'');u.fl=nf;u.stulp=!!soll.stulp&&nf>1;u.w=o.w;u.h=o.h;u.sill=o.sill||0;if(o.oa)u.oa=o.oa}
  const da=new Set(FT().allTypes().filter(t=>t.id!==u.id).map(t=>t.name));let m=n,i=2;while(da.has(m))m=n+' ('+(i++)+')';u.name=m;T=FT().typ(u.id)}
 o.ft=T.id;o.tpl='FT_'+T.id;if(o.kind==='tuer'&&ks.includes('mb'))setze(o,q.el,'mb')}

// Aussentür: Durchgang bleibt, das Rohmass folgt dem Anschluss (mod/tueranschluss, mod/leibung)
function anschluss(s,o){const A=C.tueran;let err='';if((+s.ans||0)!==(+o.ans||0)){const r=A.setzeAns(o,+s.ans||0);if(r.err)err=r.err;else if(s.ans===undefined)delete o.ans}
 if(J(s.leibd)!==J(o.leibd)){const m={w:C.tuerMass(o,'w'),h:C.tuerMass(o,'h')},alt={w:o.w,h:o.h,t:o.t},l0=o.leibd;setze(o,s,'leibd');
  if(o.dg){const z=C.tuerZu(o);o.h=r5(m.h+z.h);o.w=r5(m.w+z.w);const f=C.fitOpening(wandOf(o),o.t,o.w,o);if(f.err){Object.assign(o,alt);if(l0===undefined)delete o.leibd;else o.leibd=l0;err=f.err}else o.t=f.t}}
 if(!o.ea||o.ea==='haustuer'){if((s.bl!=null)!==(o.bl!=null))A.setzeOben(o,s.bl!=null?1:0);setze(o,s,'os')}
 for(const k of ['schw','abel','az','gra'])setze(o,s,k);return err}

// Fenster: Rahmenverbreiterung (mod/rahmenverb). Nie Felder kopieren: sie stecken in Breite, Höhe, Brüstung und Lage, links/rechts gilt von
// aussen gesehen, «bis Decke» rechnet mit Brüstung und Geschoss des Ziels. Das Fenster selber bleibt gleich gross am Ort.
const SEITEN=['links','rechts','unten'];
const verbVon=o=>({rvo:o.rvo,rvd:o.rvd,S:C.rahmenverb.seiten?kopie(C.rahmenverb.seiten(o)):null});
function verbSetzen(o,v){const R=C.rahmenverb;let err='';if(v.S&&R.setzeSeite)for(const k of SEITEN){const r=R.setzeSeite(o,k,v.S[k]||0);if(r&&r.err)err=r.err}
 const r=R.setze(o,v.rvo||0,!!v.rvd);if(r&&r.err)return r.err;if(v.rvo===undefined)delete o.rvo;return err}
// Fenstergrösse ohne Verbreiterung übernehmen, die Verbreiterung des Ziels kommt danach wieder dazu
function fensterGroesse(s,o){const R=C.rahmenverb,v=verbVon(o),L=C.fenL?C.fenL(s):{w:s.w,h:R.licht(s)};verbSetzen(o,{rvo:0,S:{}});o.w=L.w;o.h=L.h;o.sill=r5((s.sill||0)+(+s.rvu||0));return v}

// Eine Vorlage auf ein Ziel. true = geändert, false = war schon gleich, Text = geht nicht
function aufEins(q,z){const s=q.el,o=z.el,vor=J(o),L=q.gr.filter(g=>an(q,g)&&(!g.h||g.h(s)));let err='';
 if(q.k==='open'){typSetzen(q,o,L);
  for(const g of L){if(g.id==='gross')continue;if(g.id==='anschl'){if(q.rolle===z.rolle)err=anschluss(s,o)||err;continue}if(g.id==='verb')continue
   for(const k of g.rest?restK(q,o):g.k||[])setze(o,s,k);
   if(g.id==='oeff'&&o.kind==='fenster'&&!o.flFix)delete o.fl}
  const passt=()=>{const lv=C.lvOf(lvVon(o)),f=C.fitOpening(wandOf(o),o.t,o.w,o);if(f.err||(lv&&(o.sill||0)+o.h>lv.h+1e-6))return f.err||'zu hoch für das Geschoss';o.t=f.t;return''};
  const RV=o.kind==='fenster'&&C.rahmenverb,verb=RV&&L.some(g=>g.id==='verb');
  if(L.some(g=>g.id==='gross')){const alt=kopie(o);let v=null;if(RV)v=fensterGroesse(s,o);else{for(const k of ['w','h','bh','et','dg'])setze(o,s,k);if(o.kind==='fenster')o.sill=s.sill}
   let e=passt();if(!e&&v&&!verb)e=verbSetzen(o,v);if(e){for(const k of Object.keys(o))delete o[k];Object.assign(o,alt);err=e}}
  if(verb)err=verbSetzen(o,verbVon(s))||err}
 else for(const g of L){for(const k of g.alles?[...new Set([...Object.keys(s),...Object.keys(o)])].filter(k=>!OHNE.has(k)):g.k)setze(o,s,k);
  if(q.k==='room'&&g.id==='boden'){// Format und Verlegung gehen mit, Richtung und Beginn gehören zum Raum
   if(s.bod){const a=o.bod||{},n=kopie(s.bod);for(const k of ['w','dr','ax','ox','ay','oy'])if(a[k]!==undefined)n[k]=a[k];else if(k==='ox'||k==='oy')n[k]=0;o.bod=n}else delete o.bod}
  if(q.k==='room'&&g.id==='wand'){if(s.plf){const a=o.plf||{};o.plf={...kopie(s.plf),sx:a.sx||'a',sz:a.sz||'u'};if(s.plA)o.plA=kopie(s.plA)}else if(o.plf){delete o.plf;delete o.plA;const e=(o.pl||[]).filter(x=>x.f);if(e.length)o.pl=e;else delete o.pl}}}
 if(q.k==='room')for(const [g,k,i] of [['boden','fb',0],['wand','fw',1],['decke','fd',2]])if(L.some(x=>x.id===g)&&s[k]===undefined&&farbO(o)[i]!==farbO(s)[i])o[k]=farbO(s)[i];// Vorgabe aus der Nutzung: was in der Vorlage gilt, gilt auch hier
 if(q.k==='terrasse')o.fix=1;
 const neu=J(o)!==vor;if(q.k==='terrasse'&&neu&&J({...o,fix:0})===J({...JSON.parse(vor),fix:0})){Object.assign(o,JSON.parse(vor));return false}
 return err&&!neu?err:neu}
function anwenden(ids){const q=info(ST&&ST.src);if(!q)return null;let n=0,g=0;const err=[],neu=[];
 for(const id of ids){const z=info(id);if(!z||z.fam!==q.fam||id===q.id)continue;const r=aufEins(q,z);if(r===true)n++;else if(r===false)g++;else err.push([id,r]);if(typeof r!=='string')neu.push(id)}
 if(n)C.commit();for(const id of neu)DONE.set(id,J(C.findAny(id)));C.renderPlan();return{n,g,err}}

/* ================= Ziele ================= */
const phase=el=>el.ph==='b'?'b':'n';
function ziele(q,wo){const L=[],M=C.M,cur=C.viewMode==='plan'?C.M.cur:lvVon(q.el);/* das Geschoss, das man sieht */for(const e of M[q.l]||[]){if(!e||e.id===q.id||e.ab||phase(e)!==phase(q.el))continue;const z=info(e.id);if(!z||z.fam!==q.fam||z.rolle!==q.rolle)continue;
  if(wo==='lv'&&lvVon(e)!==cur)continue;if(wo==='nutz'&&e.nutz!==q.el.nutz)continue;L.push(e.id)}return L}

/* ================= Ablauf ================= */
const QUELLE='Zuerst das Bauteil anklicken, das schon richtig ist. Esc beendet.',ZIEL='Jetzt die Bauteile anklicken, die gleich werden sollen. Esc beendet.';
let ST=null,HOV=null;const DONE=new Map();// erledigt: id → Stand danach; ändert sich das Bauteil (Ctrl+Z), fällt das Zeichen weg
const PEN='<path d="M4 20l1.2-4.6L15.6 5l3.4 3.4L8.6 18.8z" fill="#ffe08a"/><path d="M13.4 7.2l3.4 3.4"/><path d="M4 20l1.2-4.6 3.4 3.4z" fill="#2563a8"/>';
document.head.insertAdjacentHTML('beforeend',`<style id="stiftcss">
#stift{position:fixed;z-index:57;display:none;background:#fff;border:1px solid var(--akzent);border-radius:9px;box-shadow:0 6px 20px rgba(0,0,0,.16);padding:7px 10px;font-size:12px;color:var(--ink);max-width:min(900px,calc(100vw - 20px));box-sizing:border-box}
#stift.auf{display:block}#stift .r{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap}#stift .r+.r{margin-top:6px}#stift svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linejoin:round}
#stift label{display:inline-flex;align-items:center;gap:4px;cursor:pointer;margin:0;white-space:nowrap}#stift label small{color:var(--leise);font-size:11px}#stift label.aus{color:var(--leise)}#stift input{margin:0;width:auto}
#stift button{font:inherit;font-size:12px;height:26px;padding:0 9px;border:1px solid #cfd6de;border-radius:6px;background:#fff;color:var(--ink);cursor:pointer;white-space:nowrap}#stift button:hover:not(:disabled){background:var(--akz2);border-color:var(--akzent)}#stift button:disabled{color:#b3b9c2;cursor:default}
#stift button.h{background:var(--akzent);border-color:var(--akzent);color:#fff}#stift button.h:hover:not(:disabled){background:var(--akzent);filter:brightness(1.08)}#stift button.h:disabled{background:#e6e9ee;border-color:#e6e9ee;color:#8a929c}#stift .weit{margin-left:auto}#stift .tip{color:var(--leise)}
body.stiftan #fxbar{display:none!important}
body.stiftan #svg,body.stiftan #svg *,body.stiftan #three canvas{cursor:url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1d2733" stroke-width="1.4" stroke-linejoin="round"><g transform="translate(-2 2)">'+PEN+'</g></svg>')}") 2 22,crosshair!important}
</style>`);
const P=document.createElement('div');P.id='stift';P.setAttribute('role','dialog');P.setAttribute('aria-label','Eigenschaften übertragen');document.body.appendChild(P);
for(const t of ['pointerdown','wheel'])P.addEventListener(t,e=>e.stopPropagation());
const name=q=>q.k==='open'?C.on(q.el):q.k==='room'?'Raum '+(q.el.name||''):q.k==='wall'?'Wand '+((C.WT[q.el.type]||{}).kurz||''):q.w[0];
function platz(){const g=document.querySelector(C.viewMode==='d3'?'#three':'#svg'),r=(g||document.body).getBoundingClientRect();if(!r.width)return;const b=P.offsetWidth;P.style.left=Math.round(Math.max(8,Math.min(innerWidth-b-8,r.left+(r.width-b)/2)))+'px';P.style.top=Math.round(r.top+8)+'px'}
let HTML='';
function feld(){if(!ST){P.classList.remove('auf');HTML='';return}const q=info(ST.src);let h;
 if(!q)h=`<div class="r"><svg viewBox="0 0 24 24">${PEN}</svg><b>Eigenschaften übertragen von:</b><span class="tip">das Bauteil anklicken, das schon richtig ist</span><button class="weit" data-stf="ende">Abbrechen</button></div>`;
 else{const a=ziele(q,'lv').length,b=ziele(q,'alle').length,n=q.k==='room'?ziele(q,'nutz').length:0,ohneT=q.k==='open'&&q.el.kind==='fenster'&&!FT().typ(q.el.ft);
  const gr=q.gr.filter(g=>g.rest?restK(q,{}).length:!g.h||g.h(q.el));
  h=`<div class="r"><svg viewBox="0 0 24 24">${PEN}</svg><span>Eigenschaften von <b>${esc(name(q))}</b></span><button data-stf="neu">Anderes wählen</button><span class="tip">Jetzt ${esc(q.w[0])==='Fenster'?'die anderen Fenster':'die anderen Bauteile'} anklicken, oder:</span></div>
<div class="r">${gr.map(g=>{const leer=ohneT&&['bank','rahmen'].includes(g.id),x=leer?'':g.x&&g.x(q.el)||'';return`<label class="${leer||!an(q,g)?'aus':''}"><input type="checkbox" data-stg="${g.id}"${an(q,g)&&!leer?' checked':''}${leer?' disabled':''}>${esc(g.n)}${x?` <small>${esc(x)}</small>`:''}</label>`}).join('')}${ohneT?`<button data-stf="bank" title="Dieses Fenster hat noch keine Angaben zu Fensterbank und Rahmen. Hier festlegen, die Grösse bleibt.">Fensterbank festlegen …</button>`:''}</div>
<div class="r"><button class="h" data-stf="lv"${a?'':' disabled'}>Alle ${esc(q.w[1])} im Geschoss (${a})</button><button data-stf="alle"${b?'':' disabled'}>Alle im ganzen Haus (${b})</button>${n&&n!==b?`<button data-stf="nutz">Gleiche Nutzung (${n})</button>`:''}<button class="weit" data-stf="ende" title="Esc">Fertig</button></div>`}
 if(h!==HTML){HTML=h;P.innerHTML=h}P.classList.add('auf');platz()}
function starten(src){if(C.viewMode==='layout')return C.say('Zuerst in den Grundriss, die Fassade oder ins 3D wechseln.');if(C.tool!=='sel')C.setTool('sel');DONE.clear();HOV=null;const q=src&&info(src);ST={src:q?src:null};document.body.classList.add('stiftan');
 C.say(q?ZIEL:src?'Von diesem Bauteil lässt sich nichts übertragen. '+QUELLE:QUELLE);C.refresh();feld()}
function ende(t){if(!ST)return;ST=null;HOV=null;DONE.clear();document.body.classList.remove('stiftan');feld();C.renderPlan();if(t!==0)C.say(t||'Stift beendet.')}
function melde(r,q,viele){if(!r)return;const T=[];if(r.n)T.push(viele?`Übertragen auf ${r.n} ${r.n===1?q.w[0]:q.w[1]}.`:'Übertragen.');else if(r.g&&!r.err.length)T.push(viele?'Alle sind schon gleich.':'Ist schon gleich.');
 if(viele&&r.n&&r.g)T.push(r.g+' waren schon gleich.');if(r.err.length)T.push(viele?`${r.err.length} ohne Platz: ${r.err.slice(0,3).map(e=>{const i=info(e[0]);return i?name(i):e[0]}).join(', ')}.`:'Geht nicht: '+r.err[0][1]);if(r.n)T.push('Ctrl+Z holt zurück.');C.say(T.join(' '))}
function klick(id){if(!ST)return;const z=info(id);if(!ST.src||!info(ST.src)){if(!z)return C.say(id?'Von diesem Bauteil lässt sich nichts übertragen.':'Hier ist kein Bauteil. '+QUELLE);ST.src=id;C.select(id);feld();return C.say(ZIEL)}
 const q=info(ST.src);if(!id)return C.say('Hier ist kein Bauteil. Esc beendet den Stift.');if(id===q.id)return C.say('Von diesem Bauteil wird übertragen. Die anderen anklicken.');
 if(!z||z.fam!==q.fam)return C.say(z&&z.k===q.k&&q.k==='wall'?'Aussenwand und Innenwand bekommen nicht denselben Aufbau.':`Passt nicht: nur ${q.w[1]} anklicken.`);
 melde(anwenden(C.kontext.expand?C.kontext.expand([id]):[id]),q);feld()}
P.addEventListener('click',e=>{const b=e.target.closest('[data-stf]');if(!b||!ST)return;const a=b.dataset.stf,q=info(ST.src);
 if(a==='ende')return ende();if(a==='neu'){ST.src=null;DONE.clear();C.select(null);feld();return C.say(QUELLE)}
 if(a==='bank'&&q){const o=q.el,u=FT().dupType(hs(o)?'HS2':'DKS');Object.assign(u,{name:'Fenster eigener Typ '+u.id.slice(1),w:o.w,h:o.h,sill:o.sill||0,fl:+o.fl||1,stulp:false,oa:o.oa||'dk',lage:o.lage||'mw',mat:o.mat||'Holz-Metall',sk:o.sk||''});if(o.skh)u.skh=o.skh;
  o.ft=u.id;o.tpl='FT_'+u.id;C.commit();feld();return FT().openDlg(u.id)}
 if(q){HOV=null;melde(anwenden(ziele(q,a)),q,true);feld()}});
P.addEventListener('change',e=>{const g=e.target.dataset.stg,q=ST&&info(ST.src);if(!g||!q)return;const k=q.k+(q.el.kind||'');(AN[k]=AN[k]||{})[g]=e.target.checked;DONE.clear();feld();C.renderPlan()});
P.addEventListener('pointerover',e=>{const b=e.target.closest('[data-stf]'),q=ST&&info(ST.src),a=b&&b.dataset.stf;const L=q&&['lv','alle','nutz'].includes(a)?ziele(q,a):null;if(J(L)!==J(HOV)){HOV=L;C.renderPlan()}});
P.addEventListener('pointerleave',()=>{if(HOV){HOV=null;C.renderPlan()}});

const treffer=(e,p)=>C.kontext.hitAt?C.kontext.hitAt(e,p):C.hitId(e);
H.down.unshift((e,p)=>{if(!ST||e.button!==0)return false;e.preventDefault();klick(treffer(e,p));return true});
let WO=null;
H.move.push((e,p)=>{if(!ST||C.viewMode!=='plan'||e.buttons)return false;const id=treffer(e,p),q=info(ST.src),z=info(id),n=z&&(!q||(z.fam===q.fam&&id!==q.id))?id:null;if(n!==WO){WO=n;C.renderPlan()}return false});
H.keys.unshift((e,k)=>{if(!ST)return false;if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();ende();return true}return false});
// 3D: ein Klick (ohne Drehen) überträgt; die Auswahl springt danach auf die Vorlage zurück
{let d=null;const da=e=>ST&&C.renderer&&e.target===C.renderer.domElement;
 document.addEventListener('pointerdown',e=>{d=da(e)&&e.button===0?[e.clientX,e.clientY]:null},true);
 document.addEventListener('pointerup',e=>{if(!d||!da(e))return;const w=Math.hypot(e.clientX-d[0],e.clientY-d[1]);d=null;if(w>5)return;const T=C.THREE,r=e.target.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),C.cam);
  const h=rc.intersectObjects(C.pick||[])[0],id=h&&h.object.userData.ids?h.object.userData.ids[h.faceIndex]:null;setTimeout(()=>{if(!ST)return;klick(id);if(ST&&ST.src&&C.sel!==ST.src)C.select(ST.src)},0)},true)}

/* ---------- Anzeige im Plan ---------- */
function umriss(id){const e=C.findAny(id);if(!e)return null;const k=C.kindOf(id),w=k==='wall'?e:k==='open'?wandOf(e):null;
 if(w){const I=C.infC.get(w.id);if(!I)return null;const a=k==='open'?e.t-e.w/2:0,b=k==='open'?e.t+e.w/2:I.L,d=I.T/2+.04;return[[a,-d],[b,-d],[b,d],[a,d]].map(q=>C.pt(I,q[0],q[1]))}
 if(Array.isArray(e.poly)&&e.poly.length>2)return e.poly;const c=C.kontext.center([id]);if(!c)return null;const r=.3;return[[c[0]-r,c[1]-r],[c[0]+r,c[1]-r],[c[0]+r,c[1]+r],[c[0]-r,c[1]+r]]}
H.planDraw.push(lv=>{if(!ST||C.viewMode!=='plan')return'';for(const [id,j] of DONE)if(J(C.findAny(id))!==j)DONE.delete(id);let o='';const Z=(id,f,s,x='')=>{const el=C.findAny(id);if(!el||lvVon(el)!==lv)return;const u=umriss(id);if(!u)return;const S=u.map(q=>C.W2S(q));o+=`<path data-stm="${x}" d="M${S.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="${f}" stroke="${s}" stroke-width="1.6"/>`;
   if(x==='ok'){const m=S.reduce((a,q)=>[a[0]+q[0]/S.length,a[1]+q[1]/S.length],[0,0]);o+=`<g transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)})"><circle r="7" fill="#2e7d32"/><path d="M-3 0l2.2 2.4L3.2-2.4" fill="none" stroke="#fff" stroke-width="1.8"/></g>`}};
 for(const id of DONE.keys())Z(id,'none','#2e7d32','ok');for(const id of HOV||[])Z(id,'rgba(37,99,168,.22)','#2563a8','ziel');if(WO&&!HOV)Z(WO,'rgba(37,99,168,.22)','#2563a8','ziel');if(ST.src)Z(ST.src,'rgba(255,200,60,.35)','#d08a00','src');
 return o?`<g class="hint" pointer-events="none">${o}</g>`:''});
H.refresh.push(()=>{if(!ST)return;if(C.tool!=='sel'||C.viewMode==='layout')return setTimeout(()=>ende(0),0);if(ST.src&&!info(ST.src))ST.src=null;feld()});
addEventListener('resize',()=>{if(ST)platz()});

/* ---------- Zugänge ---------- */
const TEXT='Eigenschaften übertragen';
H.ctx.push((el,id)=>{if(!info(id))return null;return[{t:TEXT,key:'MA',f:()=>starten(id)}]});
if(C.RB)C.RB.extra.push(()=>({tab:'Zeichnen',group:'Ändern',icon:PEN,label:'Übertragen',title:TEXT+' (MA): das richtige Bauteil anklicken, dann die Bauteile, die gleich werden sollen, oder «Alle»',run(){if(ST)return ende();const L=C.kontext.selIds();starten(L.length===1?L[0]:null)},on:()=>!!ST}));
C.stift={starten,ende,klick,info,ziele,anwenden,AN,get ST(){return ST}};
