// mod:legende – Legende, Standardtexte, Vorgaben Akustik und Stempel «VORABZUG» auf den Werkplänen, wie in den Büroplänen 597/617
// (Christian 24.12.2026: Ablauf Ausführungspläne «so ok»; Vergleichsliste Ausführungspläne, Punkt 1 «Alle Blätter»).
// 1. Werkplan = Planart Werkplan/Ausführung und alle Ansichten Grundriss, Schnitt oder Fassade in 1:50 und grösser. Dort stehen Legende
//    und Standardtexte von selbst, Unterschriften nicht (gehören zur Baueingabe), Bestand/Abbruch/Neu nur beim Umbau. Von Hand
//    umgeschaltete Häkchen (S.pkH) bleiben. Wird das Blatt zur Baueingabe, gilt wieder, was vorher eingestellt war (S.pkW).
// 2. Die Legende nennt nur Materialien, die auf dem Blatt gezeichnet sind (Wände des Geschosses, geschnittene Teile im Schnitt).
// 3. Texte = Bürostandard («bzcad-buero» stdtext/akustik, geht mit den Bürodaten an jeden PC), einmal ändern gilt für alle Projekte.
//    Akustik nur, wenn das Haus mehr als eine Wohnung hat.
// 4. Alles steht in der Spalte über dem Plankopf, von unten nach oben Texte, Legende, Akustik. Liegt dort eine Ansicht, fällt der
//    Block weg und rechts steht der Grund: nie über eine Zeichnung.
const C=window.CAD,H=C.HOOKS,VX=C.VX;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??'')),f2=v=>(+v).toFixed(2);

/* ================= Bürotexte ================= */
const TEXT0=`Sämtliche Masse sind Rohbaumasse. Diese sind vom Unternehmer auf eigene Verantwortung am Bau zu kontrollieren bzw. aufzunehmen.
Differenzen und Unklarheiten sind der örtlichen Bauleitung sofort mitzuteilen.
Türhöhen sind ab OK fertig höherem Boden, resp. OK fertiger Schwelle bis UK roh Sturz gemessen. Brüstungshöhen verstehen sich ab OK fertig Boden bis OK roh Brüstung inkl. Glattstrich Überzug.
Lagerfugenarmierung gemäss Ingenieurplan, Mauerwerk nach SIA 266.
Für die Stahlbetonkonstruktion gelten spezielle Ingenieurpläne.
Für die technischen Installationen und Aufstellungen gelten spezielle Pläne. Aussparungen und Einlagen in den Betonwänden werden in speziellen Plänen angegeben.
Kalksandsteinwände mit Dachpappenunterlage. Tragende Wände mit Gleitlager nach Ing. Plan.
Vertikaler Materialwechsel KS / Beton mit Trennschicht aus Styropor. Backsteinwände immer mit 1 cm PS81 von Wohnungstrennwänden (Beton) trennen.`;
const AKUS0=`Treppen elastisch gelagert
Eingangstüren elastisch vom Baukörper trennen
Garagentor und Schwellen elastisch montieren
Sparrenlage darf nicht von Wohnung zu Wohnung gehen
Liftschacht komplett vom Baukörper getrennt oder 25 cm Beton
Befinden sich Wohnräume und allgemeine Kellerräume etc. auf dem gleichen Geschoss, sind die Kellerräume auch mit Trittschall zu entkoppeln.
In Einsteinmauerwerk dürfen keine Schlitz- und Spitzarbeiten ausgeführt werden.
Bindlöcher in Betonwänden müssen in Wohnungstrennwänden und Liftwänden mit Mörtel oder Grundputz gefüllt werden (Tiefe beidseitig mind. 50 mm).`;
const lsB=()=>{try{return JSON.parse(localStorage.getItem('bzcad-buero'))||{}}catch(e){return{}}};
const text=k=>{const v=lsB()[k];return v!=null?String(v):k==='stdtext'?TEXT0:AKUS0};
function textSet(k,v){const b=lsB();v=String(v||'').replace(/\r/g,'').trim();if(v===(k==='stdtext'?TEXT0:AKUS0))delete b[k];else b[k]=v;try{localStorage.setItem('bzcad-buero',JSON.stringify(b))}catch(e){}C.renderPlan()}

/* ================= Werkplan? Häkchen von selbst ================= */
for(const e of [['stdtext','Standardtexte'],['akustik','Vorgaben Akustik']])if(!C.PKEL.some(q=>q[0]===e[0]))C.PKEL.push(e);
{const e=C.PKEL.find(q=>q[0]==='legende');if(e)e[1]='Legende'}
const AUTO=['unterschr','phasen','legende','stdtext','akustik','tliste'];
const istWerk=S=>!!S&&!S.nz&&!S.nw&&/werk|ausf/i.test(S.planart||'Werkplan')&&S.vps.length>0&&S.vps.every(q=>/^(l|s|a):/.test(q.v)&&+q.sc<=50);
const umbau=()=>C.hasB?!!C.hasB():C.M.walls.some(w=>w.ph==='b'||w.ab);
function mehrWhg(){const pr=C.M.pruef||{},p=C.pkGet?C.pkGet():{},b=C.M.nw&&C.M.nw.be;if(pr.typ==='mfh')return true;if(b&&parseFloat(b.whg)>1)return true;
 if(/\b(ZFH|MFH|DEFH|RFH|REFH)\b|(mehr|zwei|doppel|drei)[- ]?(ein)?familien|reihenhaus|wohnüberbauung/i.test([p.projekt,p.art,p.gebaeudeart].filter(Boolean).join(' ')))return true;
 return C.M.rooms.filter(r=>/küche|kochen/i.test(r.name||'')).length>1}
function auto(S){if(!S||!S.pk)return false;const w=istWerk(S),h=S.pkH||{};
 if(w){if(!S.pk3i){S.pk3i=1;S.pk.aend=true}/* erstes Mal: sonst schaltet mod:plankopf3 die Legende wieder aus */if(!S.pkW){S.pkW={};for(const k of AUTO)S.pkW[k]=!!S.pk[k]}
  const soll={unterschr:false,phasen:umbau(),legende:true,stdtext:true,akustik:mehrWhg(),tliste:S.vps.some(q=>q.v.startsWith('l:'))};for(const k of AUTO)if(!h[k])S.pk[k]=soll[k]}
 else if(S.pkW){for(const k of AUTO)if(!h[k])S.pk[k]=S.pkW[k];delete S.pkW}
 else for(const k of ['stdtext','akustik','tliste'])if(S.pk[k]===undefined||!h[k])S.pk[k]=false;
 // Unterschriften nur bei der Baueingabe (Christian 25.12.2026: «nur bei Baueingabe»), ausser von Hand angekreuzt
 if(!w&&!h.unterschr){if(!/eingabe/i.test(S.planart||'Werkplan')){if(S.pk.unterschr){S.pk.unterschr=false;S.pkU=1}}else if(S.pkU){S.pk.unterschr=true;delete S.pkU}}
 return w}
$('#props').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.pkk;if(!k||!AUTO.includes(k)||C.viewMode!=='layout')return;const S=C.shCur();if(S)(S.pkH=S.pkH||{})[k]=1},true);

/* ================= Materialien auf dem Blatt ================= */
// Reihenfolge und Namen wie in den Büroplänen; Schlüssel = Schraffur (C.HATCH)
const MATL=[['m_mf','Backstein Murfor Mauerwerksarmierung'],['b_erd','Ortbeton Erdbebenwand'],['mauer','Backstein'],['m_t7','Porotherm T7'],['m_s8','Porotherm S8 oder S9'],['beton','Ortbeton'],['b_fert','Fertigbeton'],['m_ks','Kalksandstein'],
 ['d_sw','Wärmedämmung Steinwolle'],['daemm','Wärmedämmung'],['d_eps','Wärmedämmung EPS'],['d_xps','Wärmedämmung XPS'],['d_pir','Sonstige Dämmungen (z.B. PIR)'],['d_hf','Holzfaserdämmung'],['holz','Holzwerkstoff'],['install','Installationswand / Vorsatzschale'],['erd','Erdreich']];
const SETS=new Map();let CUR=null;
{const i0=VX.vpIn,o0=VX.vpOut;VX.vpIn=vp=>{CUR=vp;if(i0)i0(vp)};VX.vpOut=()=>{CUR=null;if(o0)o0()}}
H.elevDraw.push(D=>{if(CUR){const s=new Set();if(D.E&&D.E.cut)for(const c of D.cuts){const m=c.art&&C.HATCH[c.art]?c.art:c.mat;if(m)s.add(m)}
  if(D.E&&D.E.cut&&D.items.some(i=>i.t==='s'&&i.cut))s.add('beton');if(D.E&&D.E.cut&&C.terrErd&&C.terrErd(D))s.add('erd');SETS.set(CUR.v,s)}return''});
function matVon(v){const [k,a]=v.split(':');if(k!=='l')return SETS.get(v)||new Set();const s=new Set();
 for(const w of C.M.walls){if(w.lv!==a||w.bg&&!C.WT[w.type])continue;const t=C.WT[w.type];if(t)for(const l of t.layers)s.add(w.erdb&&l[0]==='beton'?'b_erd':l[5]&&C.HATCH[l[5]]?l[5]:l[0])}
 for(const x of C.M.stuetzen||[])if(x.lv===a&&C.HATCH[x.mat])s.add(x.mat);return s}
function material(S){const s=new Set();for(const vp of S.vps){const r=C.renderVP(vp),z=Object.values(r).filter(q=>typeof q==='string').join('');matVon(vp.v).forEach(m=>s.add(m));/* dazu, was als Schraffur wirklich gezeichnet ist (Brüstung der Terrasse, Decken, Erdreich) */for(const [m] of MATL)if(z.includes('url(#h_'+m+'_')||z.includes('url(#h_'+m+')'))s.add(m)}return MATL.filter(([m])=>s.has(m)&&C.HATCH[m])}

/* ================= Zeichnen (mm auf dem Papier) ================= */
const SZ=2.95,ZL=3.9;
const T=(x,y,s,o='',sz=SZ)=>`<text transform="matrix(.8 0 0 1 ${f2(x)} ${f2(y)})" x="0" y="0" font-size="${sz}" font-family="${C.FONT}" ${o}>${esc(s)}</text>`;
let CTX=null;const breite=(s,sz=SZ)=>{if(!CTX)CTX=document.createElement('canvas').getContext('2d');CTX.font=(sz*10)+'px Arial, Helvetica, sans-serif';return CTX.measureText(s).width/10*.8};
function umbruch(s,b){const Z=[];let z='';for(const w of String(s).split(/\s+/)){const n=z?z+' '+w:w;if(z&&breite(n)>b){Z.push(z);z=w}else z=n}if(z)Z.push(z);return Z}
// Muster eines Materials als Linien, auf das Feld zugeschnitten (keine Füllmuster: im PDF überall gleich)
function muster(m,x,y,w,h){const q=C.HATCH[m],o=[`<rect x="${f2(x)}" y="${f2(y)}" width="${w}" height="${h}" fill="${q.g}"/>`];
 const ln=(a,b,c,d)=>o.push(`<line x1="${f2(a)}" y1="${f2(b)}" x2="${f2(c)}" y2="${f2(d)}" stroke="${q.s}" stroke-width="${q.st||.15}"/>`),a=Math.max(q.a||2,.8);
 const schr=(neg)=>{const st=a*Math.SQRT2;for(let c=st/2;c<w+h;c+=st){let x0=Math.max(0,c-h),x1=Math.min(w,c);if(x1-x0<.05)continue;neg?ln(x+x0,y+h-(c-x0),x+x1,y+h-(c-x1)):ln(x+x0,y+(c-x0),x+x1,y+(c-x1))}};
 if(q.m==='linie')schr((q.w||45)<0);else if(q.m==='kreuz'){schr(false);schr(true)}else if(q.m==='quer')for(let u=a/2;u<w;u+=a)ln(x+u,y,x+u,y+h);
 else if(q.m==='punkt')for(let i=0,u=a/2;u<w;u+=a,i++)for(let v=(i%2?a:a/2);v<h;v+=a)o.push(`<circle cx="${f2(x+u)}" cy="${f2(y+v)}" r=".15" fill="${q.s}"/>`);
 return`<g data-legmat="${m}">${o.join('')}<rect x="${f2(x)}" y="${f2(y)}" width="${w}" height="${h}" fill="none" stroke="#111" stroke-width=".18"/></g>`}
const ABK=[['F.ST.','fertig Sturz'],['R.ST.','roher Sturz'],['F.FB.','fertig Fensterbank'],['R.BR.','rohe Brüstung'],['F.SW.','fertig Schwelle'],null,['RAF','Rafflamellenstoren'],['MFB','Metallfensterbank'],null,['B','Boden'],['W','Wand'],['D','Decke'],null,['BF','Bodenfläche'],['FF','Fensterfläche'],['RD','Rohdecke'],['OK FB','fertig Boden']];
function legSvg(S,x,y){const L=material(S);let o='',yy=y;
 for(const [m,n] of L){o+=muster(m,x,yy,20,4.6)+T(x+23,yy+3.3,n);yy+=6.7}
 let ya=y+2.4;const xa=x+100;for(const q of ABK){if(!q){ya+=1.8;continue}o+=T(xa,ya,q[0])+T(xa+13,ya,q[1]);ya+=ZL}
 // Kotensymbole: fertig offen, roh gefüllt
 let yk=y+3;const xk=x+166,sy=(t,voll,uk,halb)=>{const y0=yk+(uk?0:4.4),d=uk?1:-1;o+=T(xk-breite(t)/2,uk?y0+5.6:y0-3.1,t)+`<g data-legkot="1"><line x1="${xk-8}" y1="${f2(y0)}" x2="${xk+8}" y2="${f2(y0)}" stroke="#111" stroke-width=".18"/><path d="M${xk} ${f2(y0)}l-1.5 ${2.2*d}h3z" fill="${voll?'#111':'#fff'}" stroke="#111" stroke-width=".15"/>${halb?`<path d="M${xk} ${f2(y0)}v${2.2*d}h1.5z" fill="#111"/>`:''}</g>`;yk+=uk?9:6.4};
 sy('OK fertige Höhe',false,false);sy('UK fertige Höhe',false,true);sy('OK rohe Höhe',true,false);sy('UK rohe Höhe',true,true);sy('roh = fertige Höhe',false,false,true);
 return{svg:`<g data-leg="1">${o}</g>`,h:Math.max(yy,ya,yk)-y}}
function txtSvg(x,y,b){let o='',yy=y+SZ;for(const p of text('stdtext').split('\n').filter(s=>s.trim())){for(const z of umbruch(p,b)){o+=T(x,yy,z);yy+=ZL}yy+=2.4}return{svg:`<g data-stdtext="1">${o}</g>`,h:yy-y-2.4}}
function akuSvg(x,y,b){const R='fill="#d00000"';let yy=y+SZ,o=T(x,yy,'Vorgaben Akustik:',R);yy+=ZL;for(const p of text('akustik').split('\n').filter(s=>s.trim()))umbruch(p.replace(/^-\s*/,''),b-4).forEach((z,i)=>{o+=(i?'':T(x,yy,'-',R))+T(x+2.4,yy,z,R);yy+=ZL});return{svg:`<g data-akustik="1">${o}</g>`,h:yy-y-ZL+1}}
const FEHLT=new Map();
const platz=S=>C.shDim(S)[0]-SP.x>=20;const SP={x:203.7,b:192};// Spalte ab rechtem Blattrand, wie der Plankopf
// Ansichten samt Titel als Rechtecke
const felder=S=>S.vps.map(vp=>{const r=C.renderVP(vp);return[vp.x-r.w/2,vp.y-r.h/2,vp.x+r.w/2,vp.y+r.h/2+16]});
H.paper.push((S,exp,W,Hh)=>{if(!S.pk||S.id==='_blatt')return'';const v=k=>S.pk[k]===true;let o='';FEHLT.delete(S.id);
 if(S.status==='vorab')o+=`<text data-vorabzug="1" style="cursor:pointer" x="${f2(W-11)}" y="${f2(Hh-78.5)}" text-anchor="end" font-size="8" font-weight="700" fill="#d00000" font-family="${C.FONT}">VORABZUG ${esc(S.vdat||'')}</text>`;
 if(!istWerk(S)||!(C.pk3&&C.pk3.aktiv(S)))return o;
 const x=W-SP.x,F=felder(S),weg=[];let y=Hh-(v('unterschr')?122:S.status==='vorab'?90:84);if(!platz(S)){const w=[['stdtext','Standardtexte'],['akustik','Vorgaben Akustik']].filter(q=>v(q[0])).map(q=>q[1]);if(w.length)FEHLT.set(S.id,w);return o}// A4: nur die kleine Legende im Plankopf
 for(const [k,n,f] of [['stdtext','Standardtexte',()=>txtSvg(x,0,SP.b)],['legende','Legende',()=>legSvg(S,x,0)],['akustik','Vorgaben Akustik',()=>akuSvg(x,0,SP.b)]]){if(!v(k))continue;const b=f(),y0=y-b.h;
  if(y0<12||F.some(q=>q[0]<x+SP.b&&q[2]>x-3&&q[1]<y&&q[3]>y0)){weg.push(n);continue}
  o+=`<g pointer-events="none" transform="translate(0 ${f2(y0)})">${b.svg}</g>`;y=y0-8}
 if(weg.length)FEHLT.set(S.id,weg);return o});
// vor dem Plankopf: Häkchen nachführen
H.pkVals.unshift(S=>{if(S&&S.pk&&S.id!=='_blatt')auto(S);return{}});

/* ================= Blatt-Eigenschaften: Texte einmal je Büro ================= */
H.sheetProps.push(S=>{if(!istWerk(S))return'';const w=FEHLT.get(S.id);
 return(w?`<p class="sub" data-legweg="1" style="color:#a66d00;margin-top:8px">Kein Platz für ${esc(w.join(', '))}: Spalte über dem Plankopf frei machen oder grösseres Format wählen.</p>`:'')+
 `<details data-legtxt="1" style="margin-top:8px"><summary class="sub" style="cursor:pointer"><b>Standardtexte</b> (Büro, für alle Projekte)</summary><p class="sub">Ein Absatz je Zeile. Leer lassen und verlassen = Text des Büros wie in den Werkplänen 597/617.</p>`+
 ['stdtext','akustik'].map(k=>`<label class="sub">${k==='stdtext'?'Standardtexte':'Vorgaben Akustik'}<textarea data-legt="${k}" rows="8" style="width:100%;box-sizing:border-box;font-size:12px">${esc(text(k))}</textarea></label>`).join('')+'</details>'});
$('#props').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.legt;if(!k)return;if(!e.target.value.trim()){const b=lsB();delete b[k];try{localStorage.setItem('bzcad-buero',JSON.stringify(b))}catch(_){}e.target.value=text(k);C.renderPlan()}else textSet(k,e.target.value);C.say('Bürotext gespeichert: gilt für alle Werkpläne.')});
C.legende={istWerk,platz,auto,material,text,textSet,mehrWhg,umbau,fehlt:S=>FEHLT.get(S.id)||[],TEXT0,AKUS0,SP};
