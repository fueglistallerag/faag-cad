// mod:raumname – Christian 20.12.2026: «Raumbezeichnung kann auch selber gelesen werden … automatisch, nicht dass ich da reinschreiben muss.»
// 1. Raumname aus dem Inhalt (Symbole/Möbel aus mod/symbole2.js, mod/moebel.js, Apparateliste):
//    Dusche + Lavabo + WC = «Dusche», mit Wanne «Bad», nur WC (+ Lavabo) «WC»; Bett = «Zimmer n» (Nummer wie bisher);
//    Küche + Tisch + Sofa = «Wohnen/Essen/Küche», Küche + Tisch = «Küche/Essen», Küche + Sofa = «Wohnen/Küche», Tisch + Sofa = «Wohnen/Essen»,
//    nur Sofa «Wohnen», nur Tisch «Essen», nur Küche «Küche». Ohne Symbole nach Grösse/Lage: im UG «Keller» (mit Elektroverteilung
//    «Technik»), unter 4 m² «Reduit», lang und schmal mit mind. 2 Türen «Gang»; sonst bleibt der Grundname («Raum ?» bzw. «Zimmer n»).
//    Christian 26.12.2026 «Schreibtisch und Bürostuhl geben Raum: Büro»: Schreibtisch oder Bürostuhl = «Büro», auch mit Besprechungstisch oder
//    Sofa; Bett = «Zimmer», mit Küche oder mit Esstisch und Sofa bleibt es der Wohnraum. Kinderbett = Zimmer, Sessel/Couchtisch/TV-Möbel allein
//    = «Wohnen», Kochinsel/Steamer-Hochschrank = Küche, Garderobe = «Entrée». Waschmaschine/Tumbler ohne Bad, Küche oder Wohnmöbel = «Waschküche»,
//    im Wohngeschoss ab 4 m² (darunter Reduit); zählt dort zur AZ (BauV § 32 Abs. 2, mod/nachweise.js). Nur im UG: Heizung/Boiler/Lüftung/
//    Batterie = «Technik» (im Wohngeschoss nicht: Technik fällt aus der AZ, das soll kein Gerät im Reduit auslösen).
//    Nutzung (SIA 416) folgt dem Namen, damit auch die Bodenbeläge (Kern BWD). Ändert sich der Inhalt, passt sich der Name an.
//    Von Hand eingetippter Name bleibt fix (r.nameFix); Name löschen (Entf, «Raum ?») macht ihn wieder automatisch.
//    Automatisch sind nur Räume «Raum ?» und neu gezeichnete Räume mit Grundnamen «Zimmer n» – bestehende Namen bleiben unberührt.
// 2. WC in die Wand schieben: Spülkasten rastet an der Wandkante ein; weiter gegen die Wand ziehen schiebt ihn in Wand/Vorwand
//    (rastet bei voller Spülkastentiefe; nur beim Ziehen, Setzen rastet an der Wandkante), der Teil in der Wand gestrichelt. Rechtsklick «In die Wand schieben» / «Vor die Wand».
//    Haken HOOKS.symPlaceNach (mod/zeichnen2d.js symPlace).
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
H.vorCommit=H.vorCommit||[];H.ctx=H.ctx||[];H.symPlaceNach=H.symPlaceNach||[];
const RAUM0='Raum ?';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const ZIM=/^Zimmer \d+$/;

/* ================= 1. Raumname aus dem Inhalt ================= */
const NUTZ_VON={'DU/WC':'Bad/WC'/* mod:schieben6 */,Dusche:'Bad/WC',Bad:'Bad/WC',WC:'Bad/WC','Wohnen/Essen/Küche':'Wohnen','Wohnen/Küche':'Wohnen','Wohnen/Essen':'Wohnen',Wohnen:'Wohnen',Essen:'Wohnen',
 'Küche/Essen':'Kochen',Küche:'Kochen',Gang:'Verkehr',Garage:'Abstellen',Doppelgarage:'Abstellen'/* mod:beschr7 SIA 416 NNF */,Reduit:'Abstellen',Keller:'Abstellen',Technik:'Technik',Büro:'Wohnen'/* zählt zur AZ, wie mod/ki.js */,'Entrée':'Verkehr',Waschküche:'Abstellen'/* SIA 416 NNF */,Lift:'Verkehr'/* mod:lift Schacht */};
function art(e){const s=e.s||'',S=Z&&Z.SYM[s];let n='';if(/^ap_/.test(s)&&S){try{n=String(S.n||'')}catch(x){}}
 if(/^(wc|wcsk|urinal)$/.test(s)||n&&/\bWC\b|klosett|tiefspül|urinal/i.test(n))return'wc';
 if(/^dusche/.test(s)||n&&/dusch/i.test(n)&&!/armatur|brause|stange|showerpipe|rinne|thermostat|ablauf/i.test(n))return'du';
 if(s==='wanne'||n&&/badewanne/i.test(n))return'wa';
 if(/^(lavabo|lavabo2|lavabom|trog)$/.test(s)||n&&/waschtisch|lavabo|handwasch/i.test(n))return'lv';
 if(/^(kueche|spuele|herd|kuehl|herdinsel|hs_steamer)$/.test(s))return'ku';
 if(/^tisch/.test(s))return'ti';
 if(/^(sofa|sofa2|ecksofa)$/.test(s))return'so';
 if(/^bett|^kinderbett$/.test(s))return'be';
 if(/^(schreibtisch|buerostuhl)$/.test(s))return'bu';
 if(/^(sessel|couchtisch|tvm)$/.test(s))return'se';
 if(s==='garderobe')return'ga';
 if(/^(wm|tu)$/.test(s))return'wm';
 if(/^(wp_innen|boiler|pufferspeicher|lueftung|batterie|wechselrichter)$/.test(s))return'te';
 if(s==='verteiler')return'el';
 return''}
function inhalt(r){const k=new Set();for(const e of C.M.symb||[]){if(e.lv!==r.lv||!e.p||e.ab)continue;const a=art(e);if(a&&C.inPoly(e.p,r.poly))k.add(a)}return k}
function istUG(lv){const L=C.lvOf(lv);if(!L)return false;if(/erdgeschoss|obergeschoss|attika|dach/i.test(L.name||''))return false/* umbenannt: der Name gilt (Christian 26.12.2026) */;return /^(UG|\d*\.?\s*UG|KG)$/i.test(L.id)||/unter|keller/i.test(L.name||'')||(L.z!=null&&L.z<-1)}
function bdDist(p,poly){let m=1e9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],v=sub(b,a),l2=dot(v,v)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,a),v)/l2));m=Math.min(m,Math.hypot(p[0]-a[0]-v[0]*t,p[1]-a[1]-v[1]*t))}return m}
function tueren(r){let n=0;for(const o of C.M.open||[]){if(o.kind!=='tuer')continue;const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==r.lv)continue;
  let I;try{I=C.infC.get(w.id)||C.info(w)}catch(x){continue}const q=C.pt(I,o.t+(o.w||0)/2,0),q2=C.pt(I,o.t,0);if(Math.min(bdDist(q,r.poly),bdDist(q2,r.poly))<(I.T||.3)/2+.12)n++}return n}
// Name aus dem Inhalt (oder null)
function ausInhalt(k){const wc=k.has('wc'),du=k.has('du'),wa=k.has('wa'),lv=k.has('lv');
 if(k.has('be'))return'Zimmer';
 if(wa)return'Bad';if(du)return wc?'DU/WC':'Dusche';if(wc)return'WC';// mod:schieben6 Dusche + WC = «DU/WC» (Christian 21.12.2026)
 const ku=k.has('ku'),ti=k.has('ti'),so=k.has('so');
 if(k.has('bu')&&!ku&&!(ti&&so))return'Büro';
 if(ku&&ti&&so)return'Wohnen/Essen/Küche';if(ku&&ti)return'Küche/Essen';if(ku&&so)return'Wohnen/Küche';if(ku)return'Küche';
 if(ti&&so)return'Wohnen/Essen';if(so)return'Wohnen';if(ti)return'Essen';
 if(k.has('se'))return'Wohnen';
 return null}
// Name aus Grösse und Lage (oder null)
function ausForm(r,k){const A=Math.abs(C.polyArea(r.poly));if(A<.5)return null;
 if(istUG(r.lv))return k.has('el')||k.has('te')?'Technik':k.has('wm')?'Waschküche':'Keller';
 if(k.has('ga'))return'Entrée';
 if(A<4)return'Reduit';
 if(k.has('wm'))return'Waschküche';
 let P=0;for(let i=0;i<r.poly.length;i++){const a=r.poly[i],b=r.poly[(i+1)%r.poly.length];P+=Math.hypot(b[0]-a[0],b[1]-a[1])}
 const s=P/2,dis=s*s-4*A,b=dis>0?(s-Math.sqrt(dis))/2:s/2,l=s-b;// Breite/Länge eines gleichwertigen Rechtecks
 if(b<=1.8&&l/b>=2.2&&tueren(r)>=2)return'Gang';
 return null}
function vorschlag(r){for(const f of H.raumVorschlag||[]){try{const v=f(r);if(v)return v}catch(e){console.warn(e)}}/* mod:beschr7 Haken: Garage/Doppelgarage vor allen anderen Regeln */const k=inhalt(r);return ausInhalt(k)||ausForm(r,k)}
function zimmerName(r){if(ZIM.test(r.name))return r.name;const used=new Set(C.M.rooms.filter(x=>x!==r).map(x=>x.name));
 if(r.name0&&ZIM.test(r.name0)&&!used.has(r.name0))return r.name0;let n=1;while(used.has('Zimmer '+n))n++;return'Zimmer '+n}
const SEEN=new WeakSet();// Raum-Objekte, die beim Laden/letzten Zeichnen schon da waren (bestehende Namen bleiben)
const merken=()=>{for(const r of (C.M&&C.M.rooms)||[])SEEN.add(r)};
H.start.push(merken);H.refresh.push(merken);
function sync(){const M=C.M;if(!M||!M.rooms)return 0;let n=0;
 for(const r of M.rooms){if(!r.poly||r.poly.length<3||r.nameFix)continue;
  if(r.nameAuto!=null&&r.name!==r.nameAuto){if(r.name===RAUM0){r.name0=RAUM0}else{r.nameFix=1;continue}}// von Hand getippt = fix
  else if(r.nameAuto==null){if(!(r.name===RAUM0||(!SEEN.has(r)&&ZIM.test(r.name))))continue;r.name0=r.name;r.nutz0=r.nutz}
  if(r.nutzAuto!=null&&r.nutz!==r.nutzAuto)r.nutzFix=1;
  let v=vorschlag(r);if(v==='Zimmer')v=zimmerName(r);const neu=v||r.name0||RAUM0;
  if(neu!==r.name){r.name=neu;n++}r.nameAuto=r.name;
  if(!r.nutzFix){const nu=v?(v.startsWith('Zimmer')?'Schlafen':NUTZ_VON[v]):r.nutz0;if(nu)r.nutz=nu;r.nutzAuto=r.nutz}}
 return n}
H.vorCommit.push(()=>{try{sync()}catch(e){console.warn('raumname',e)}});
// Eigenschaften: Hinweis, ob der Name automatisch ist; Knopf «wieder automatisch»
H.propsAdd.push((el,id)=>{if(!el||typeof id!=='string'||!id.startsWith('R')||!el.poly||el.lv==null)return'';
 if(el.nameFix)return`<p class="sub">Name von Hand · <button class="ib" data-rnauto="${C.esc(id)}">wieder automatisch</button></p>`;
 if(el.nameAuto!=null)return`<p class="sub">Name automatisch aus dem Inhalt (eintippen = fix)</p>`;return''});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-rnauto]');if(!b)return;const r=C.findAny(b.dataset.rnauto);if(!r)return;
 ev.stopPropagation();delete r.nameFix;delete r.nutzFix;r.name0=r.name0||RAUM0;r.nameAuto=r.name;r.nutzAuto=r.nutz;C.commit();C.say('Name wieder automatisch: '+r.name+'.')},true);
C.raumname={sync,vorschlag,inhalt,art};

/* ================= 2. WC in die Wand schieben ================= */
// Tiefe des Spülkastens (Teil, der in die Wand/Vorwand darf)
function einMax(e){const S=Z.SYM[e.s];if(!S)return 0;const [w,d]=Z.symSize(e);if(e.s==='wc')return d>=.62?Math.min(.15,d-.47):0;if(e.s==='wcsk')return Math.min(.18,d*.26);return 0}
const istWC=e=>e&&(e.s==='wc'||e.s==='wcsk');
function wandFl(lv){const o=[];for(const w of C.M.walls){if(w.lv!==lv)continue;let I;try{I=C.infC.get(w.id)||C.info(w)}catch(x){continue}const n=I.ly.length;
 for(const [dd,sg] of [[I.d[0],1],[I.d[n],-1]])o.push({a:C.pt(I,0,dd),u:I.u,n:[I.n[0]*sg,I.n[1]*sg],L:I.L,T:I.T})}return o}
// wie tief steckt das WC in der Wand (aus der Lage, nichts gespeichert)
function einTiefe(e){if(!istWC(e)||!e.p||!C.M)return 0;const mx=einMax(e);if(!mx)return 0;const [w,d]=Z.symSize(e),X=Z.symXf(e),B=X([w/2,0]),F=X([w/2,d]),fr=sub(F,B),l=Math.hypot(...fr)||1,u=[fr[0]/l,fr[1]/l];
 let best=0;for(const f of wandFl(e.lv)){if(dot(u,f.n)<.99)continue;const r=sub(B,f.a),t=dot(r,f.u);if(t<-.05||t>f.L+.05)continue;const h=-dot(r,f.n);if(h>.008&&h<=mx+.01&&h<=f.T+.01)best=Math.max(best,Math.min(h,mx))}
 return best}
C.raumname.einTiefe=einTiefe;
// Zeichnen: Teil in der Wand gestrichelt (Vorwand bzw. aufgesetzter Spülkasten)
// erst beim Start: mod/symbole2.js wird später geladen und setzt die Zeichnung der WC neu
H.start.push(()=>{for(const k of ['wc','wcsk']){const S=Z&&Z.SYM[k];if(!S||S.rnWrap)continue;const d0=S.draw;S.rnWrap=1;
 S.draw=(w,d,e)=>{const o=d0(w,d,e);const t=e&&e.id?einTiefe(e):0;if(!t)return o;
  return o.map(q=>q[0]==='r'&&q[2]<t-.005?['r',q[1],q[2],q[3],q[4],2,q[6]]:q)}}});
// Ziehen/Setzen: weiter gegen die Wand = hinein (Haken in symPlace)
H.symPlaceNach.push((p,o,res,f)=>{if(!f||o.free||!o.ign)return;// nur beim Ziehen eines gesetzten WC (Setzen rastet immer an der Wandkante)
 const e={s:o.s,w:o.w,d:o.d,p:res.p,rot:res.rot};if(!istWC(e))return;const mx=einMax(e);if(!mx)return;
 const d=Z.symSize(e)[1],h=dot(sub(p,f.a),f.n),push=d/2-h;if(push<.04)return;// rastet an der Wandkante
 let t=push>=mx-.03?mx:Math.round(push*100)/100;t=Math.min(t,mx,f.T||mx);
 res.p=sub(res.p,mul(f.n,t));const vh=vorwandHalt({...e,p:res.p,lv:C.M.cur});if(vh>.0005){res.p=add2(res.p,mul(f.n,vh));res.lab='Spülkasten in der Vorwand';return}res.lab=t>=mx-1e-6?'Spülkasten in der Wand':'in der Wand '+Math.round(t*100)+' cm'});
const add2=(a,b)=>[a[0]+b[0],a[1]+b[1]];
// Steht eine Vorwand da, endet der Spülkasten an ihrer Rückseite: so weit ist er zu tief im Mauerwerk (Christian 25.12.2026)
const vorwandHalt=e=>{const x=C.vorwandstd&&C.vorwandstd.vorwandVon(e);return x&&x.L.hb<0?-x.L.hb:0};
function schieben(id,rein){const e=C.findAny(id);if(!istWC(e))return;const mx=einMax(e),t0=einTiefe(e),[w,d]=Z.symSize(e),X=Z.symXf(e),B=X([w/2,0]),F=X([w/2,d]),fr=sub(F,B),l=Math.hypot(...fr)||1,u=[fr[0]/l,fr[1]/l];
 let dt;if(rein){let f=null,bh=.5;for(const g of wandFl(e.lv)){if(dot(u,g.n)<.99)continue;const r=sub(B,g.a),tt=dot(r,g.u);if(tt<-.05||tt>g.L+.05)continue;const h=dot(r,g.n);if(h>-.01-t0&&h<bh){bh=h;f=g}}
  if(!f)return C.say('Keine Wand hinter dem WC.');dt=bh+Math.min(mx,f.T)}else dt=-t0;
 e.p=sub(e.p,mul(u,dt));if(rein)e.p=add2(e.p,mul(u,vorwandHalt(e)));C.commit();C.say(rein?'WC: Spülkasten in der Wand (gestrichelt).':'WC vor der Wand.')}
H.ctx.push(x=>{const id=typeof x==='string'?x:(x&&x.id)||C.sel;const e=typeof id==='string'&&id.startsWith('ZS')?C.findAny(id):null;if(!istWC(e)||!einMax(e))return[];
 return einTiefe(e)>.01?[{t:'Vor die Wand',f:()=>schieben(id,false)}]:[{t:'In die Wand schieben',f:()=>schieben(id,true)}]});
C.raumname.schieben=schieben;
