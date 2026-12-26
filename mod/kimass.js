// mod:kimass – Wandmasse aus einem Satz und Prüfung jeder KI-Änderung (Christian 26.12.2026: «komplett zerstört mit der Eingabe
// in der KI Leiste», Eingabe «Wand rechts 7.05, Wand links 10.56, schräge Wand angepasst»):
//  1. Ein Masswunsch ändert bestehende Wände. Er legt nie Wände oder Räume neu an und löscht nichts. Einfache Sätze versteht das CAD selbst
//     (satz), ohne Claude; freiere gehen über das Claude-Werkzeug «wandmass_setzen», das dieselbe Funktion (setzen) nutzt.
//  2. Ohne Zusatz gilt bei Aussenwänden das Aussenmass, wie es in der Masskette steht. «innen»/«licht» und «Achse» gehen auch.
//  3. Es bewegt sich nur die Ecke zur schrägen Wand, diese dreht sich; rechte Winkel und alle anderen Masse bleiben. Mehrdeutig → fragen.
//  4. pruefe(): nichts Ungenanntes verloren, Ecken geschlossen, keine Wand quer durch andere Wände, Räume heil, verlangte Masse erreicht.
const C=window.CAD;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},near=(a,b,e=.012)=>len(sub(a,b))<e;
const r6=v=>Math.round(v*1e6)/1e6,rp=p=>[r6(p[0]),r6(p[1])];
const fm=v=>C.fmMm?C.fmMm(Math.round(v*1e4)/1e4):C.fm(v);
const wLv=lv=>C.M.walls.filter(w=>w.lv===(lv||C.M.cur)&&!w.arc);
const uOf=w=>nrm(sub(w.b,w.a)),T_=w=>C.tw(w);
const AM=()=>C.aussenmass;
const schraeg=w=>{const u=uOf(w);return Math.min(Math.abs(u[0]),Math.abs(u[1]))>.05};// ab rund 3°
const mass=(w,bz)=>AM().wlVal(w,bz);
const BZN={aussen:'aussen',innen:'innen',achse:'Achse'};

/* ================= Wand suchen ================= */
const SEITE={rechts:[1,0],links:[-1,0],oben:[0,1],unten:[0,-1]},HIMMEL={nord:[0,1],sued:[0,-1],ost:[1,0],west:[-1,0]};
// Himmelsrichtung → Richtung im Plan (der Grundriss liegt oft gedreht unter dem Projektnorden)
function richtung(s){if(SEITE[s])return SEITE[s];const d=HIMMEL[s],g=C.GEL&&C.GEL.G?C.GEL.G():null,a=-((g&&+g.rot)||0)*Math.PI/180,c=Math.cos(a),n=Math.sin(a);return[d[0]*c-d[1]*n,d[0]*n+d[1]*c]}
// Normale nach aussen, null wenn die Wand innen steht
function nAussen(w){const o=AM().outSide(w);return o?mul(C.info(w).n,o):null}
const name=w=>{const n=nAussen(w);if(!n)return schraeg(w)?'Schräge Wand':'Wand '+w.id;return (schraeg(w)?'Schräge Wand ':'Wand ')+(Math.abs(n[0])>Math.abs(n[1])?(n[0]>0?'rechts':'links'):(n[1]>0?'oben':'unten'))};
const liste=L=>L.map(w=>w.id+' ('+fm(mass(w,nAussen(w)?'aussen':'achse'))+' m)').join(', ');
// {w} oder {frage}
function finde(z){C.joints();const W=wLv();let L;
 if(z==='schraeg'){L=W.filter(schraeg);if(!L.length)return{frage:'In diesem Geschoss steht keine schräge Wand.'}}
 else if(z==='gewaehlt'){const w=W.find(x=>x.id===C.sel);return w?{w}:{frage:'Welche Wand? Zuerst anklicken oder die Seite nennen, z. B. «Wand rechts 7.05».'}}
 else{const d=richtung(z);L=W.map(w=>({w,n:nAussen(w)})).filter(x=>x.n&&dot(x.n,d)>.9).map(x=>x.w);
  if(!L.length)L=W.map(w=>({w,n:nAussen(w)})).filter(x=>x.n&&dot(x.n,d)>.72).map(x=>x.w);
  if(!L.length)return{frage:'Auf dieser Seite ('+z.replace('sued','süd')+') steht in diesem Geschoss keine Aussenwand.'}}
 if(L.length===1)return{w:L[0]};const g=L.find(w=>w.id===C.sel);if(g)return{w:g};
 return{frage:'Welche Wand meinst du? Dort stehen mehrere: '+liste(L)+'. Bitte die richtige anklicken und «diese Wand …» schreiben.',ids:L.map(w=>w.id)}}

/* ================= Masse setzen ================= */
// Ecke am Ende k von w: anstossende Wände, die dort ebenfalls enden, sonst die Wand, an die w stösst
function ecke(w,k){const P=w[k],an=wLv(w.lv).filter(o=>o!==w&&(near(o.a,P)||near(o.b,P))&&Math.abs(cr(uOf(o),uOf(w)))>.1);if(an.length)return{an,eck:true};
 const at=AM().wallAtEnd(w,k);return{an:at?[at.o]:[],eck:false}}
const rechtw=(a,b)=>Math.abs(dot(uOf(a),uOf(b)))<.012;// 0.7°
// Punkte verschieben: alle Wandenden an diesen Punkten gehen mit. Öffnungen behalten den Abstand zum festen Ende.
function verschiebe(lv,Ps,d){for(const w of wLv(lv)){const L0=len(sub(w.b,w.a));let a=0,b=0;for(const P of Ps){if(near(w.a,P,.003))a=1;if(near(w.b,P,.003))b=1}
  if(a)w.a=add(w.a,d);if(b)w.b=add(w.b,d);if(a&&!b){const dl=len(sub(w.b,w.a))-L0;for(const o of C.M.open)if(o.wall===w.id)o.t+=dl}}}
// Z: [{id,wert,bezug}] → {ok,grund,masse:[{id,name,bezug,wert,vorher,ist}],zeilen}
function setzen(Z,opt={}){const M=C.M;C.joints();const X=[];
 for(const z of Z){const w=wLv(z.lv).find(x=>x.id===z.id)||M.walls.find(x=>x.id===z.id&&!x.arc);if(!w)return{ok:false,grund:'Wand '+z.id+' gibt es nicht oder sie ist rund.'};
  if(!(z.wert>.05&&z.wert<200))return{ok:false,grund:'Das Mass '+z.wert+' ist nicht möglich.'};
  const bz=z.bezug||(nAussen(w)?'aussen':null);if(!bz)return{ok:false,frage:true,grund:name(w)+' ist eine Innenwand: Achsmass oder lichtes Mass? Bitte «Achse» oder «innen» dazuschreiben.'};
  if(X.some(x=>x.w===w&&x.bz===bz&&Math.abs(x.v-z.wert)>1e-6))return{ok:false,grund:'Für '+name(w)+' stehen zwei verschiedene Masse da.'};
  X.push({w,v:z.wert,bz,vor:mass(w,bz),name:name(w)})}
 const lv=X[0].w.lv,W=wLv(lv),vor=new Map(W.map(w=>[w.id,{a:[...w.a],b:[...w.b],s:schraeg(w),m:nAussen(w)?mass(w,'aussen'):null,n:name(w)}]));
 // T-Anschlüsse: Wandende liegt auf einer anderen Wand (nicht an deren Ende)
 const T=[];for(const w of W)for(const k of ['a','b'])for(const o of W){if(o===w||near(w[k],o.a)||near(w[k],o.b))continue;const u=uOf(o),r=sub(w[k],o.a),s=dot(r,u);if(Math.abs(cr(u,r))<T_(o)/2+.02&&s>.02&&s<len(sub(o.b,o.a))-.02&&Math.abs(cr(u,uOf(w)))>.1){T.push({w,k,o,off:cr(u,r)});break}}
 const R=raumKanten(lv);
 const schon=W.some(schraeg);// steht schon eine schräge Wand, passt sich nur diese an
 // bewegliches Ende und Art je Mass
 for(const x of X){const E=['a','b'].map(k=>({k,...ecke(x.w,k)}));const s=E.filter(e=>e.eck&&e.an.some(o=>!rechtw(o,x.w)));
  const vorne=()=>{const d=uOf(x.w);return Math.abs(d[1])>=Math.abs(d[0])?(d[1]>0?1:0):(d[0]>0?1:0)};
  if(s.length===1){x.e=s[0];x.nur=true}
  else{x.e=E[vorne()];const u=uOf(x.w),geg=X.some(y=>y!==x&&Math.abs(cr(uOf(y.w),u))<.05&&Math.abs(y.v-x.v)>1e-4);
   x.nur=!!(x.e.eck&&x.e.an.length&&(s.length===2||!schon&&(geg||opt.schraeg&&!X.some(y=>Math.abs(cr(uOf(y.w),u))>.5))))}
  if(!x.e.an.length)x.nur=true}
 // Dreht die schräge Wand, ändert ihre Gehrung die Nachbarmasse um Millimeter: nicht genannte rechtwinklige Aussenwände halten ihr Aussenmass
 const HALT=[];for(const w of W){if(X.some(x=>x.w===w)||schraeg(w)||!nAussen(w))continue;const E=['a','b'].map(k=>({k,...ecke(w,k)})).filter(e=>e.eck&&e.an.some(o=>schraeg(o)&&nAussen(o)));if(E.length!==1||X.some(x=>x.nur&&schraeg(x.w)&&near(x.w[x.e.k],w[E[0].k])))continue;HALT.push({w,v:mass(w,'aussen'),bz:'aussen',e:E[0],nur:true})}
 for(let it=0,fertig=false;it<60&&!fertig;it++){fertig=true;
  for(const x of X.concat(HALT)){C.joints();const dd=x.v-mass(x.w,x.bz);if(Math.abs(dd)<2e-6)continue;fertig=false;
   const d=mul(uOf(x.w),(x.e.k==='b'?1:-1)*dd),Ps=[[...x.w[x.e.k]]];
   if(!x.nur)for(const o of x.e.an){const N=[o];for(let i=0;i<N.length;i++)for(const q of ['a','b']){Ps.push([...N[i][q]]);for(const c of W)if(!N.includes(c)&&(near(c.a,N[i][q])||near(c.b,N[i][q]))&&Math.abs(cr(uOf(c),uOf(o)))<.01)N.push(c)}}
   verschiebe(lv,Ps,d);
   for(const t of T){const o=t.o,u=uOf(o),uw=uOf(t.w),den=cr(uw,u);if(Math.abs(den)<.05)continue;const n=[-u[1],u[0]],Q=add(o.a,mul(n,t.off)),s=cr(sub(Q,t.w[t.k]),u)/den;if(Math.abs(s)<1e-9)continue;const L0=len(sub(t.w.b,t.w.a));t.w[t.k]=add(t.w[t.k],mul(uw,s));if(t.k==='a'){const dl=len(sub(t.w.b,t.w.a))-L0;for(const q of M.open)if(q.wall===t.w.id)q.t+=dl}}}}
 for(const w of W){w.a=rp(w.a);w.b=rp(w.b)}C.joints();
 for(const o of M.open){const w=W.find(x=>x.id===o.wall);if(!w)continue;const v=vor.get(w.id),neu=!near(w.a,v.a,1e-6)||!near(w.b,v.b,1e-6);if(neu&&(o.t-o.w/2<-1e-6||o.t+o.w/2>len(sub(w.b,w.a))+1e-6))return{ok:false,grund:(o.kind==='fenster'?'Fenster ':'Tür ')+(o.nr||o.id)+' hat in '+name(w)+' danach keinen Platz mehr.'};o.t=r6(o.t)}
 const masse=X.map(x=>({id:x.w.id,name:x.name,bezug:x.bz,wert:x.v,vorher:x.vor,ist:mass(x.w,x.bz)})),f=masse.find(m=>Math.abs(m.ist-m.wert)>4e-4);
 if(f)return{ok:false,grund:'Die Masse gehen zusammen nicht auf: '+f.name+' käme auf '+fm(f.ist)+' statt '+fm(f.wert)+' m.'};
 for(const w of W){const v=vor.get(w.id);if(dot(sub(v.b,v.a),sub(w.b,w.a))<=0||len(sub(w.b,w.a))<.05)return{ok:false,grund:name(w)+' würde dabei verschwinden.'};
  if(schon&&!v.s&&Math.abs(cr(nrm(sub(v.b,v.a)),uOf(w)))>2e-4)return{ok:false,grund:'Dabei ginge der rechte Winkel verloren: '+v.n+' würde schief.'};
  if(!v.s&&schraeg(w)&&!opt.schraeg&&!W.some(o=>vor.get(o.id).s))return{ok:false,frage:true,grund:v.n+' würde dadurch schräg. Ist das gewollt, bitte «schräge Wand anpassen» dazuschreiben.'}}
 raumNach(R);
 const zeilen=masse.map(m=>`${m.name}: ${fm(m.vorher)} → ${fm(m.wert)} m ${BZN[m.bezug]}`);
 for(const w of W){const v=vor.get(w.id);if(X.some(x=>x.w===w)||v.m==null||!AM().outSide(w))continue;const n=mass(w,'aussen');if(Math.abs(n-v.m)>4e-4)zeilen.push(`${v.n} passt sich an: ${fm(v.m)} → ${fm(n)} m aussen`)}
 return{ok:true,masse,zeilen}}

/* ================= Räume führen ================= */
// Raumkante → Wand und Abstand zur Achse; danach neu aus den Wänden
function raumKanten(lv){const W=wLv(lv).map(w=>({w,a:[...w.a],u:uOf(w),L:len(sub(w.b,w.a)),T:T_(w)}));
 return C.M.rooms.filter(r=>r.lv===lv&&!r.bogen).map(r=>({r,k:r.poly.map((p,i)=>{const q=r.poly[(i+1)%r.poly.length],e=nrm(sub(q,p)),m=mul(add(p,q),.5);let best=null;
  for(const x of W){if(Math.abs(cr(x.u,e))>.02)continue;const s=dot(sub(m,x.a),x.u),off=cr(x.u,sub(m,x.a));if(s<-.3||s>x.L+.3||Math.abs(off)>x.T/2+.06)continue;if(!best||Math.abs(off)<Math.abs(best.off))best={w:x.w,off}}
  return best||{P:p,u:e}})}))}
function raumNach(R){for(const {r,k} of R){const L=k.map(x=>{if(!x.w)return x;const u=uOf(x.w);return{P:add(x.w.a,mul([-u[1],u[0]],x.off)),u}});
 const neu=r.poly.map((p,i)=>{const A=L[(i-1+L.length)%L.length],B=L[i],den=cr(A.u,B.u);if(Math.abs(den)<.01){return add(B.P,mul(B.u,dot(sub(p,B.P),B.u)))}return add(A.P,mul(A.u,cr(sub(B.P,A.P),B.u)/den))}).map(rp);
 if(neu.some((p,i)=>!near(p,r.poly[i],1e-5)))r.poly=neu}}

/* ================= Satz verstehen ================= */
const VERBOTEN=/\b(neu\w*|zeichn\w*|erstell\w*|hinzu\w*|fenster|t[üu]r\w*|treppe|raum|r[äa]ume|zimmer|l[öo]sch\w*|entfern\w*|verschieb\w*|von|dick\w*|stark|st[äa]rke|hoch|h[öo]he|br[üu]stung|abstand|typ)\b/;
const SW='rechts|links|oben|unten|nord|süd|sued|ost|west',ADJ={rechte:'rechts',linke:'links',obere:'oben',untere:'unten',nördliche:'nord',südliche:'sued',östliche:'ost',westliche:'west'};
const zahl=(z,e)=>{let s=z.replace(/\s/g,'').replace(',','.'),h=0;if(/⁵$/.test(s)){s=s.slice(0,-1);h=.005}let v=parseFloat(s);if(e==='cm')return v/100;if(e==='mm')return v/1000;return !e&&v>=100?v/100:v+h};
// null = kein reiner Masswunsch; sonst {Z:[{seite,wert,bezug}],schraeg}
function satz(q){let s=' '+String(q).toLowerCase().trim().replace(/[!?]+$|\.$/,'').replace(/\s+/g,' ')+' ';if(!/\d/.test(s)||/[\/x×]\s*\d/.test(s))return null;
 if(!new RegExp('wand|w[äa]nde|\\b('+SW+')\\b').test(s))return null;const t0=s.replace(/schr[äa]g\w*/g,'');if(VERBOTEN.test(t0))return null;
 const Z=[];let vage=false,schraeg=false,wand=/wand|w[äa]nde/.test(s),bzAlle=null;
 for(let t of s.split(/,(?!\d)|;|\bund\b|\bsowie\b|\bdann\b/)){t=t.trim();if(!t)continue;
  if(!/\d/.test(t)){if(/schr[äa]g/.test(t)&&/pass|folg|mit|dreh|entsprech/.test(t)){schraeg=true;continue}
   if(/^((der|die|das) )?(ganze )?(rest|andere\w*|übrige\w*)( w[äa]nde| masse)? (bleib\w*|gleich|unver[äa]ndert)( (gleich|so|unver[äa]ndert|wie (es|sie) (ist|sind)))?$/.test(t))continue;
   if(/^(alles )?aussen(masse?)?$/.test(t)){bzAlle='aussen';continue}if(/^(alles )?(innen(masse?)?|licht\w*)$/.test(t)){bzAlle='innen';continue}return null}
  const n=t.match(/\d+(?:[.,]\d+)?\s*⁵?/g);if(n.length!==1)return null;const m=t.match(/(\d+(?:[.,]\d+)?\s*⁵?)\s*(mm|cm|m|meter)?(?![a-z])/);if(!m)return null;
  const wert=zahl(m[1],m[2]==='meter'?'m':m[2]);let rest=(' '+t.replace(m[0],' ')+' ').replace(/[:=]/g,' ');let bezug=null,seite=null;
  if(/\b(aussen\w*)/.test(rest))bezug='aussen';if(/\b(innen\w*|licht\w*)/.test(rest)){if(bezug)return null;bezug='innen'}if(/\bachs\w*/.test(rest)){if(bezug)return null;bezug='achse'}
  rest=rest.replace(/\baussenwand\b/g,'wand').replace(/\binnenwand\b/g,'wand');if(/innenwand/.test(t))return null;if(/aussenwand/.test(t)&&!/aussen(?!wand)/.test(t))bezug=/innen|licht/.test(t)?'innen':/achs/.test(t)?'achse':null;
  rest=rest.replace(/\b(aussen\w*|innen\w*|licht\w*|achs\w*)/g,' ');
  const nimm=x=>{if(seite&&seite!==x)return false;seite=x;return true};let ok=true;
  rest=rest.replace(/\b(nord|süd|sued|ost|west)(wand|seite)\b/g,(_,a)=>{ok=nimm(a==='süd'?'sued':a)&&ok;return ' '});
  for(const a in ADJ)rest=rest.replace(new RegExp('(^|\\s)'+a+'[nrs]?(?=\\s)','g'),()=>{ok=nimm(ADJ[a])&&ok;return ' '});
  rest=rest.replace(new RegExp('(^|\\s)('+SW+')(en)?(?=\\s)','g'),(_,__,a)=>{ok=nimm(a==='süd'?'sued':a)&&ok;return ' '});
  rest=rest.replace(/\bschr[äa]g\w*/g,()=>{ok=nimm('schraeg')&&ok;return ' '});
  rest=rest.replace(/\b(diese\w*|gew[äa]hlte\w*)/g,()=>{ok=nimm('gewaehlt')&&ok;return ' '});
  if(!ok)return null;
  rest=rest.replace(/\b(die|der|das|den|wand|w[äa]nde|seite|l[äa]nge|lang|mass|auf|soll\w*|muss|m[üu]ss\w*|es|sie|ist|sind|sein|wird|werden|haben|hat|mach\w*|setz\w*|[äa]nder\w*|bitte|neu|genau|exakt|statt|zu|in|an|ich|m[öo]chte|will|h[äa]tte|gern\w*|jetzt|dort)(?=\s)/g,' ').trim();
  if(rest)return null;if(!seite){vage=!/[.,]\d\d/.test(m[1])&&!/^m/.test(m[2]||'')&&!/\bl[äa]ng/.test(t);/* «wände 15», «wand 36.5» = Stärke, «wand 7.05» = Länge */if(C.sel&&C.kindOf(C.sel)==='wall')seite='gewaehlt';else if(wand)return{vage,frage:'Welche Wand soll '+fm(wert)+' m lang werden? Bitte die Seite nennen (rechts, links, oben, unten) oder die Wand anklicken.'};else return null}
  Z.push({seite,wert,bezug})}
 if(!Z.length||(!wand&&!Z.some(z=>z.bezug)&&Z.length<2))return null;
 return{Z:Z.map(z=>({...z,bezug:z.bezug||bzAlle})),schraeg,vage}}
// Satz anwenden (ohne Speichern): {ok,…} | {ok:false,grund}
function anwenden(S){if(S.frage)return{ok:false,frage:true,grund:S.frage};const Z=[];for(const z of S.Z){const f=finde(z.seite);if(!f.w)return{ok:false,frage:true,grund:f.frage,ids:f.ids};Z.push({id:f.w.id,wert:z.wert,bezug:z.bezug})}
 return setzen(Z,{schraeg:S.schraeg})}

/* ================= Prüfung einer Änderung ================= */
const WEG=/l[öo]e?sch|entfern|\bweg\b|wegnehm|abbrech|abbruch|abreiss|r[üu]ckbau|streich|\braus\b|ersetz|leer(en|machen|r[äa]um)|ohne\b/i;
const segX=(p,q,r,s)=>{const d=sub(q,p),e=sub(s,r),den=cr(d,e);if(Math.abs(den)<1e-9)return null;return[cr(sub(r,p),e)/den*len(d),cr(sub(r,p),d)/den*len(e)]};
function kreuzungen(W){const S=new Set();for(let i=0;i<W.length;i++)for(let j=i+1;j<W.length;j++){const a=W[i],b=W[j];if(a.lv!==b.lv||a.arc||b.arc)continue;const x=segX(a.a,a.b,b.a,b.b);if(!x)continue;const m=.05+T_(a)/2+T_(b)/2;
  if(x[0]>m&&x[0]<len(sub(a.b,a.a))-m&&x[1]>m&&x[1]<len(sub(b.b,b.a))-m)S.add([a.id,b.id].sort().join('|'))}return S}
function zuEnden(W){const S=new Set();for(const w of W)if(!w.arc)for(const k of ['a','b'])if(W.some(o=>{if(o===w||o.lv!==w.lv)return false;if(o.arc)return near(o.a,w[k],.05)||near(o.b,w[k],.05);const u=uOf(o),r=sub(w[k],o.a),s=dot(r,u),L=len(sub(o.b,o.a));return s>-.05&&s<L+.05&&Math.abs(cr(u,r))<T_(o)/2+.03}))S.add(w.id+k);return S}
function einfach(P){for(let i=0;i<P.length;i++)for(let j=i+2;j<P.length;j++){if(i===0&&j===P.length-1)continue;const a=P[i],b=P[i+1],c=P[j],d=P[(j+1)%P.length],x=segX(a,b,c,d);if(x&&x[0]>1e-4&&x[0]<len(sub(b,a))-1e-4&&x[1]>1e-4&&x[1]<len(sub(d,c))-1e-4)return false}return true}
function ueberlappt(R){const S=new Set(),bb=r=>[Math.min(...r.poly.map(p=>p[0])),Math.min(...r.poly.map(p=>p[1])),Math.max(...r.poly.map(p=>p[0])),Math.max(...r.poly.map(p=>p[1]))];const B=R.map(bb);
 for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){if(R[i].lv!==R[j].lv)continue;const x0=Math.max(B[i][0],B[j][0]),y0=Math.max(B[i][1],B[j][1]),x1=Math.min(B[i][2],B[j][2]),y1=Math.min(B[i][3],B[j][3]);if(x1-x0<.05||y1-y0<.05)continue;
  let n=0;for(let a=0;a<24;a++)for(let b=0;b<24;b++){const p=[x0+(a+.5)*(x1-x0)/24,y0+(b+.5)*(y1-y0)/24];if(C.inPoly(p,R[i].poly)&&C.inPoly(p,R[j].poly))n++}if(n/576*(x1-x0)*(y1-y0)>.3)S.add([R[i].id,R[j].id].sort().join('|'))}return S}
const ART={walls:'Wand',rooms:'Raum',open:'Öffnung',stairs:'Treppe',kamine:'Kamin',texts:'Text'};
// A vorher, B nachher (Listen je Bauteilart), q Auftrag → Liste der Gründe, leer = gut
function pruefe(A,B,q,o={}){const G=[],nm=(k,e)=>k==='rooms'?'Raum «'+e.name+'»':k==='open'?(e.kind==='fenster'?'Fenster ':'Tür ')+(e.nr||e.id):(ART[k]||'Bauteil')+' '+e.id;
 if(!WEG.test(q||''))for(const k in ART){const b=new Set((B[k]||[]).map(e=>e.id));const weg=(A[k]||[]).filter(e=>!b.has(e.id)&&!e.auto);if(weg.length)G.push(weg.slice(0,4).map(e=>nm(k,e)).join(', ')+(weg.length>4?' und '+(weg.length-4)+' weitere':'')+' würde gelöscht, das hast du nicht verlangt')}
 // Name weg = für die Person gelöscht
 for(const r of A.rooms||[]){const n=(B.rooms||[]).find(x=>x.id===r.id);if(n&&n.name!==r.name&&/^Raum \?$/.test(n.name)&&!WEG.test(q||''))G.push('Raum «'+r.name+'» verlöre seinen Namen');if(n&&JSON.stringify(n.poly)!==JSON.stringify(r.poly)&&(Math.abs(C.polyArea(n.poly))<.3||!einfach(n.poly)))G.push('Raum «'+r.name+'» wäre kein geschlossener Raum mehr')}
 const neuIn=(f,a,b)=>{const x=f(a);return[...f(b)].filter(k=>!x.has(k))};
 const kr=neuIn(kreuzungen,A.walls,B.walls);if(kr.length)G.push('eine Wand läge quer über einer anderen ('+kr.slice(0,3).map(k=>k.replace('|',' und ')).join(', ')+')');
 const ub=neuIn(ueberlappt,A.rooms,B.rooms);if(ub.length)G.push('zwei Räume lägen übereinander ('+ub.slice(0,3).map(k=>k.split('|').map(i=>'«'+(B.rooms.find(r=>r.id===i)||{}).name+'»').join(' und ')).join(', ')+')');
 const zu=zuEnden(B.walls),da=new Set(B.walls.map(w=>w.id)),of=[...zuEnden(A.walls)].filter(k=>da.has(k.slice(0,-1))&&!zu.has(k));if(of.length&&!WEG.test(q||''))G.push('eine Ecke bliebe offen ('+[...new Set(of.map(k=>k.slice(0,-1)))].slice(0,3).join(', ')+')');
 for(const m of o.masse||[]){const w=C.M.walls.find(x=>x.id===m.id);C.joints();const i=w?mass(w,m.bezug):0;if(Math.abs(i-m.wert)>6e-4)G.push(m.name+' käme auf '+fm(i)+' statt '+fm(m.wert)+' m '+BZN[m.bezug])}
 return G}
// Will der Auftrag nur Wandmasse ändern? Dann bekommt Claude keine Werkzeuge zum Neuzeichnen oder Löschen.
const nurMass=q=>/wand|w[äa]nde/i.test(q)&&/\d/.test(q)&&!/\b(neue?[rsn]?\s+(wand|raum)|zeichn|erstell|hinzu|raum|r[äa]ume|zimmer|fenster|t[üu]r|treppe|typ\b|aus\s+(beton|backstein))/i.test(q)&&!WEG.test(q);
// Wände des Geschosses mit Massen und Lage für Claude
function fuerKI(){C.joints();return JSON.stringify(wLv().map(w=>{const n=nAussen(w),o={id:w.id,lage:n?name(w):'innen',achse_m:+mass(w,'achse').toFixed(3)};if(n){o.aussen_m=+mass(w,'aussen').toFixed(3);o.innen_m=+mass(w,'innen').toFixed(3)}return o}))}
C.kimass={satz,finde,setzen,anwenden,pruefe,nurMass,fuerKI,WEG,name};
