// mod:plankopf3 – der echte FAAG-Plankopf, nachgemessen an den Büroplänen (Christian 14.12.2026: «in den Plänen, die ich
// geschickt habe, ist der Plankopf schon drin gewesen»). Gilt für die Vorlagen «FAAG offizieller Plankopf», «FAAG A3 hoch»
// und «FAAG nur A4» (mod/plankopf2.js); «Präsentation» bleibt.
// Masse (A3/A2/A1 gleich, der Plankopf skaliert nicht mit, er sitzt fest unten rechts): Arial, 80 % Breite,
// 16 pt Projekt/Bauherr/Planname/Projekt-Nr./Plan-Nr./Planart, 10 pt Legende/OK FB/Polygonpunkt/Unterschriften,
// 9.5 pt Büroadresse, 7 pt Beschriftungen. Rechte Spalte 144.8 mm breit, 11 mm vom rechten Rand, Linien alle 12.38 mm.
// Logo-Schrift «FÜGLISTALLER ARCHITEKTEN AG» (dunkel/gold #AC9D19, Goldbalken über ARCHITEKTEN AG) mit Unterzeile.
// Legende Bestand schwarz/grau, Abbruch #FFBF00, Neu #FF0000. Nordpfeil Kreis mit Kreuz, Nordhälfte schwarz.
// Massstabsbalken 50 mm, Teilung 0/10/20/50 mm (1:500 → 0 5 10 25 m). Änderungsliste-Zeile Index/Datum/Kürzel/Beschreibung.
// Auf schmalen Blättern (A3 hoch, A4 quer) rückt die Änderungsliste über die Unterschriften, auf A4 hoch wird alles
// leicht verkleinert. Rahmen am Blattrand wie im Büroplan.
// Werte automatisch: Projektdaten (mod/plankopf.js), Planinhalt, Plan-Nr., Massstab, Format, Datum, Initialen, Planart
// (Exportprofil BP/AP/VP), OK FB = ±0.00 aus der Georeferenz (mod/georef.js), Polygonpunkt als Feld.
// Bürodaten (Logo-Schrift, Adresse) einmal je Büro: localStorage «bzcad-buero».
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??''));
const heute=()=>new Date().toLocaleDateString('de-CH');
const f2=v=>(+v).toFixed(2),r3=v=>Math.round(v*1000)/1000;

/* ---------- Bürodaten ---------- */
const BUERO0={n1:'FÜGLISTALLER',n2:'ARCHITEKTEN AG',n3:'UND MITARBEITENDE',adr:'Herrenbergstrasse 7 - 8964 Rudolfstetten - 056 648 70 60 - info@fueglistallerag.ch - www.fueglistallerag.ch',ort:'Rudolfstetten'};
function buero(){let u={};try{u=JSON.parse(localStorage.getItem('bzcad-buero'))||{}}catch(e){}return Object.assign({},BUERO0,u)}
function bueroSet(o){const b=buero();for(const k of Object.keys(BUERO0))if(o[k]!=null)b[k]=String(o[k]).trim();try{localStorage.setItem('bzcad-buero',JSON.stringify(b))}catch(e){}C.renderPlan();return b}

/* ---------- Elemente ---------- */
const NEU=[['okfb','OK FB = ±0.00'],['polygon','Polygonpunkt'],['unterschr','Unterschriften'],['bueroadr','Büroadresse']];
for(const e of NEU)if(!C.PKEL.some(q=>q[0]===e[0]))C.PKEL.push(e);
H.start.push(()=>{for(const S of C.sheets())if(S.pk)for(const [k] of NEU)if(S.pk[k]===undefined)S.pk[k]=true});
const VORL3=['faag','a3h','a4'];
const aktiv=S=>!!S&&!!S.pk&&VORL3.includes(C.plankopf2&&C.plankopf2.VORL[S.vorl]?S.vorl:'faag');

/* ---------- Mass (gemessen, mm ab rechtem und unterem Blattrand) ---------- */
const SZ={g:5.645,m:3.528,k:2.469,a:3.351};// 16 / 10 / 7 / 9.5 pt
const GOLD='#AC9D19',DUNKEL='#131313',GRAU='#B4B4B4';
const G={
 sig:{x:-203.73,ort:-153.55,d0:-117.6,d1:-56.4,y1:-113.59,y2:-81.84},
 bal:{x:-204.93,y:-63.67,tick:1.2,ty:-65.94,len:50},
 ok:{x0:-205.0,x1:-161.78,y0:-58.42,y1:-53.04,tx:-203.73,ty:-54.51},
 pg:{x0:-155.85,x1:-105.73,tx:-154.69},
 nord:{x:-84.24,y:-55.78,r:6.03},
 leg:{x:-71.01,w:10.75,h:3.68,ys:[-69.34,-61.49,-53.64],tx:-57.15,tys:[-66.58,-58.63,-50.70]},
 art:{x:-11.01,y:-50.72},
 logo:{x:-203.5,w:41.7,y:-48.5,bar0:-183.24,bt:.53,b1:4.96,b2:7.2},
 li:{lx:-203.73,vx:-185.6,y:{projnr:-34.6,plannr:-30.0,massstab:-26.63,format:-23.86,datum:-21.08,gez:-18.30,index:-15.52}},
 re:{x:-155.91,lx0:-155.85,lx1:-11.03,rows:[[-45.58,-39.56,-36.09],[-33.20,-27.18,-23.71],[-20.82,-14.81,-11.33]],adr:-7.96},
 idx:{x0:-315.63,cols:[-315.63,-304.35,-287.05,-273.91,-217.04],y0:-10.9,y1:-7.45,ty:-8.38}};

/* ---------- Zeichnen ---------- */
let CTX=null;
function breite(s,sz){if(!CTX){try{CTX=document.createElement('canvas').getContext('2d')}catch(e){}}
 if(!CTX)return String(s).length*sz*.5*.8;CTX.font=(sz*10)+'px Arial, Helvetica, sans-serif';return CTX.measureText(String(s)).width/10*.8}
const kurz=(s,sz,max)=>{s=String(s??'');if(breite(s,sz)<=max)return s;while(s.length>1&&breite(s+'…',sz)>max)s=s.slice(0,-1);return s+'…'};
const n=v=>(+v).toFixed(2);
const passt=(s,sz,max)=>{const w=breite(s,sz);return w>max?sz*max/w:sz};// Schrift verkleinern, wenn der Text nicht ins Kästchen passt
// Arial auf 80 % Breite wie im Büroplan
const T=(x,y,s,sz,o='')=>`<text transform="matrix(.8 0 0 1 ${n(x)} ${n(y)})" x="0" y="0" font-size="${sz}" font-family="${C.FONT}" ${o}>${esc(s)}</text>`;
const L=(a,b,c,d,w=.13)=>`<line x1="${n(a)}" y1="${n(b)}" x2="${n(c)}" y2="${n(d)}" stroke="#111" stroke-width="${w}"/>`;
const R=(x,y,w,h,fill='none',sw=.1)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" stroke="#111" stroke-width="${sw}"/>`;
// Logo-Schrift: feste Zeichenteilung wie die Bildmarke (1.545 mm je Zeichen, Unterzeile 1.08 mm)
function logoSvg(b){/* mod:plankopf3 Original-Logo (Christian 14.12.2026), solange die Bürodaten FAAG sind */
 const LG=C.FAAG_LOGO;if(LG&&String(b.n1||'')===BUERO0.n1&&String(b.n2||'')===BUERO0.n2&&String(b.n3||'')===BUERO0.n3){const g=G.logo,w=g.w,h=w*LG.h/LG.w;
  return `<g data-pk3logo="1"><image href="${LG.src}" x="${n(g.x)}" y="${n(g.y)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="xMinYMin meet"/></g>`}
 return logoSvgText(b)}
function logoSvgText(b){const g=G.logo,mono=`font-family="'Liberation Mono',Consolas,'Courier New',monospace"`;let o=`<g data-pk3logo="1">`;
 const zeile=(s,x0,y,p,sz,col)=>[...s].map((c,i)=>c===' '?'':`<text transform="matrix(.74 0 0 1 ${n(x0+(i+.5)*p)} ${n(y)})" x="0" y="0" text-anchor="middle" font-size="${sz}" ${mono} fill="${col}">${esc(c)}</text>`).join('');
 const a=String(b.n1||''),z=String(b.n2||''),p=1.545,x2=g.x+(a.length+1)*p;
 o+=`<rect x="${n(x2-.15)}" y="${n(g.y)}" width="${n(Math.max(p*z.length,4))}" height="${g.bt}" fill="${GOLD}"/>`;
 o+=zeile(a,g.x,g.y+g.b1,p,2.95,DUNKEL)+zeile(z,x2,g.y+g.b1,p,2.95,GOLD)+zeile(String(b.n3||''),g.x,g.y+g.b2,1.08,2.05,GRAU);
 return o+'</g>'}
function nordSvg(){const g=G.nord,a=C.pk3.nordWinkel();
 return`<g data-pknord="1" data-pk3nord="1" transform="translate(${g.x} ${g.y}) rotate(${(+a).toFixed(1)})"><circle r="${g.r}" fill="#fff" stroke="#111" stroke-width=".13"/>`+
  `<line x1="${-g.r}" y1="0" x2="${g.r}" y2="0" stroke="#111" stroke-width=".1"/><line x1="0" y1="0" x2="0" y2="${g.r}" stroke="#111" stroke-width=".1"/>`+
  `<rect x="-.45" y="${-g.r}" width=".9" height="${g.r}" fill="#111"/></g>`}
const msTxt=S=>[...new Set(S.vps.map(q=>'1 : '+q.sc))].join(' / ')||'–';
function okWert(){const P=C.pkGet();if(String(P.okfb||'').trim())return String(P.okfb).trim();try{const g=C.GEL&&C.GEL.G();if(g&&g.ref!=null&&isFinite(+g.ref))return f2(g.ref)+(g.refProv?' provisorisch':'')}catch(e){}return''}// mod:startfragen ±0.00 noch nicht bestätigt
function ortVon(){const P=C.pkGet(),g=String(P.gemeinde||'').replace(/^\d{4}\s*/,'').trim();return g||buero().ort||'Ort'}
function projZeile(S,v){const P=C.pkGet(),t=[P.projekt];if(v('ort'))t.push(P.adresse,P.gemeinde);
 const s=t.map(x=>String(x||'').trim()).filter(Boolean);return s.filter((x,i)=>i===0||!s[0].includes(x)).join(' | ')}
function idxTxt(S){return S.idx||(C.pkGet().index&&C.pkGet().index!=='-'?C.pkGet().index:'–')}

function kopf(S,W,Hh){const v=k=>S.pk[k]!==false&&S.pk[k]!==undefined,P=C.pkGet(),b=buero(),gz=(()=>{try{return C.projektDaten(null).gezeichnet||''}catch(e){return''}})();
 const schmal=W<330,s=W<230?Math.min(1,(W-10)/207):1;let o='';
 // Feld der rechten Spalte (unsichtbar, Bezug für andere Erweiterungen: Logo-Hinweis darunter, Nordpfeil daneben)
 o+=`<rect data-pk3feld="1" x="${G.re.lx0}" y="-50" width="${n(G.re.lx1-G.re.lx0)}" height="${n(50+G.re.rows[2][2])}" fill="none" stroke="none"/>`;
 // Unterschriften
 if(v('unterschr')){const g=G.sig,dots=y=>`<line x1="${g.d0}" y1="${n(y)}" x2="${g.d1}" y2="${n(y)}" stroke="#111" stroke-width=".25" stroke-linecap="round" stroke-dasharray="0 .62"/>`;
  o+=`<g data-pk3sig="1">`+T(g.x,g.y1,'Bauherrschaft / Grundeigentümer',SZ.m)+T(g.ort,g.y1,ortVon()+',',SZ.m)+dots(g.y1)+
   T(g.x,g.y2,'Architekt',SZ.m)+T(g.ort,g.y2,ortVon()+', Datum',SZ.m)+dots(g.y2)+'</g>'}
 // Massstabsbalken
 if(v('balken')&&S.vps.length){const g=G.bal,sc=S.vps[0].sc,tk=[0,10,20,50],lab=mm=>String(r3(mm*sc/1000));
  o+=`<g data-pk3balken="1">`+L(g.x,g.y,g.x+g.len,g.y,.1)+tk.map(q=>L(g.x+q,g.y,g.x+q,g.y-g.tick,.1)+`<text transform="matrix(.8 0 0 1 ${n(g.x+q)} ${n(g.ty)})" x="0" y="0" text-anchor="middle" font-size="${SZ.m}" font-family="${C.FONT}">${lab(q)}</text>`).join('')+'</g>'}
 if(v('okfb')){const g=G.ok,w=okWert();o+=`<g data-pk3ok="1">`+R(g.x0,g.y0,g.x1-g.x0,g.y1-g.y0,'#fff')+T(g.tx,g.ty,'OK FB = ± 0.00 = '+(w?w.replace(' provisorisch',''):'…')+' m ü. M.'+(/provisorisch/.test(w)?' PROVISORISCH':''),passt('OK FB = ± 0.00 = '+(w?w.replace(' provisorisch',''):'…')+' m ü. M.'+(/provisorisch/.test(w)?' PROVISORISCH':''),SZ.m,g.x1-g.tx-.8))+'</g>'}
 if(v('polygon')){const g=G.ok,q=G.pg,nr=String(P.polyNr||'').trim(),h=String(P.polyH||'').trim();
  o+=`<g data-pk3pg="1">`+R(q.x0,g.y0,q.x1-q.x0,g.y1-g.y0,'#fff')+T(q.tx,g.ty,'Polygonpunkt Nr.'+(nr||'…')+' = '+(h||'…')+' m ü. M.',passt('Polygonpunkt Nr.'+(nr||'…')+' = '+(h||'…')+' m ü. M.',SZ.m,q.x1-q.tx-.8))+'</g>'}
 if(v('nord')&&S.vps.some(q=>/^(l|sit|da):/.test(q.v)))o+=nordSvg();
 if(v('phasen')&&(!C.umbauProjekt||C.umbauProjekt())){const g=G.leg;o+=`<g data-pk3leg="1">`;
  [['Bestand'],['Abbruch','#FFBF00'],['Neu','#FF0000']].forEach(([t,c],i)=>{const y=g.ys[i];
   o+=c?R(g.x,y,g.w,g.h,c):`<rect x="${g.x}" y="${y}" width="${n(g.w/2)}" height="${g.h}" fill="#000"/><rect x="${n(g.x+g.w/2)}" y="${y}" width="${n(g.w/2)}" height="${g.h}" fill="#C8C8C8"/>`+R(g.x,y,g.w,g.h);
   o+=T(g.tx,g.tys[i],t,SZ.m)});o+='</g>'}
 if(v('legende')&&!(C.legende&&C.legende.istWerk(S)&&C.legende.platz(S))/* mod:legende */){const x=-50,y0=-114;o+=`<g data-pk3mat="1">`+T(x,y0,'Legende',SZ.m,'font-weight="700"');
  [['mauer','Backstein'],['beton','Beton'],['daemm','Wärmedämmung']].forEach(([m,t],i)=>{const y=y0+3+i*6.2;o+=R(x,y,10.75,3.68,C.HATCH&&C.HATCH[m]?C.HATCH[m].g:'#ccc')+T(x+13.86,y+2.92,t,SZ.m)});o+='</g>'}
 if(v('planart'))o+=T(G.art.x,G.art.y,S.planart||'Werkplan',SZ.g,'text-anchor="end" data-pk3art="1" data-tx="pk:S:planart"');
 if(v('buero'))o+=logoSvg(b);
 // Block links: Projekt-Nr., Plan-Nr., Massstab, Format, Datum, Zeichner/in, Index
 const li=G.li,LI=[['projnr','Projektnummer',P.projnr||'–',1],['plannr','Plannummer',S.nr||'–',1],['massstab','Massstab',msTxt(S)],['format','Format',S.fmt+(S.hoch?' hoch':'')],
  ['datum','Datum',S.datum||heute()],['gez','Zeichner/in',gz||'–']].concat(idxTxt(S)!=='–'?[['index','Index',idxTxt(S)]]:[]);
 const SN=SZ.m*1.2;/* Projekt-/Plannummer 12 pt statt 16 pt, mit Luft zum Logo (Christian 25.12.2026) */
 for(const [k,l,val,gr] of LI)if(v(k))o+=T(li.lx,li.y[k],l,SZ.k)+T(li.vx,li.y[k],gr?kurz(val,SN,24):kurz(val,SZ.k,24),gr?SN:SZ.k,`data-tx="pk:S:${k}" data-pk3="${k}"`);
 // Spalte rechts: Projekt, Bauherr, Planname, Büroadresse
 const re=G.re,max=re.lx1-re.x-1,RE=[['projekt','Projekt',projZeile(S,v)],['bauherr','Bauherr',[P.bauherr,P.bauherradr].filter(Boolean).join(' | ')],['inhalt','Planname',C.pkInhalt?C.pkInhalt(S):S.name]];
 RE.forEach(([k,l,val],i)=>{const [ly,vy,line]=re.rows[i];if(v(k))o+=T(re.x,ly,l,SZ.k)+T(re.x,vy,kurz(val||'–',SZ.g,max),SZ.g,`data-tx="pk:S:${k}" data-pk3="${k}"`);if(v(k)||i>0&&v(RE[i-1][0]))o+=L(re.lx0,line,re.lx1,line)});
 if(v('bueroadr')){const teile=String(b.adr||'').split(/\s+-\s+/).filter(Boolean);let x=re.x;o+='<g data-pk3adr="1">';
  teile.forEach((t,i)=>{if(i){o+=T(x+2.98,re.adr,'-',SZ.a);x+=2.98+breite('-',SZ.a)+2.98}o+=T(x,re.adr,t,SZ.a);x+=breite(t,SZ.a)});o+='</g>'}
 // Änderungsliste: Kopfzeile wie im Büroplan, Einträge darüber
 if(v('aend')){const g=G.idx,dx=schmal?G.sig.x-0.7-g.x0:0,dy=schmal?(v('unterschr')?-120.5:-75)-g.y1:0,c=g.cols.map(q=>q+dx),y0=g.y0+dy,y1=g.y1+dy,rh=y1-y0;
  const A=(C.M.aend||[]).filter(a=>!a.sh||a.sh.includes(S.id)).slice(-5);
  o+=`<g data-pk2aend="1" data-pk3aend="1">`+R(c[0],y0,c[4]-c[0],rh)+c.slice(1,4).map(x=>L(x,y0,x,y1,.1)).join('');
  [['Index',1],['Datum',1],['Kürzel',1],['Beschreibung',0]].forEach(([t,mid],i)=>{o+=mid?`<text transform="matrix(.8 0 0 1 ${n((c[i]+c[i+1])/2)} ${n(g.ty+dy)})" x="0" y="0" text-anchor="middle" font-size="${SZ.k}" font-family="${C.FONT}">${t}</text>`:T(c[i]+.6,g.ty+dy,t,SZ.k)});
  A.forEach((a,j)=>{const yt=y0-(A.length-j)*rh;o+=R(c[0],yt,c[4]-c[0],rh)+c.slice(1,4).map(x=>L(x,yt,x,yt+rh,.1)).join('');
   [a.i,a.d,a.k||'–'].forEach((t,i)=>{o+=`<text transform="matrix(.8 0 0 1 ${n((c[i]+c[i+1])/2)} ${n(yt+rh-.92)})" x="0" y="0" text-anchor="middle" font-size="${SZ.k}" font-family="${C.FONT}"${i?'':' font-weight="700"'}>${esc(t)}</text>`});
   o+=T(c[3]+.6,yt+rh-.92,kurz(a.t||'',SZ.k,c[4]-c[3]-1.2),SZ.k)});
  o+='</g>'}
 return`<g data-pk="1" data-pk3="1" transform="translate(${n(W)} ${n(Hh)})${s<1?' scale('+s.toFixed(4)+')':''}">${o}</g>`}

/* ---------- Haken ---------- */
H.pkVals.push((S,c)=>{if(!aktiv(S))return{};if(!S.pk3i){S.pk3i=1;S.pk.aend=true;S.pk.legende=false}// erstes Mal: wie im Büroplan (Änderungsliste-Zeile ja, Materiallegende nein)
 const s=c.W<230?Math.min(1,(c.W-10)/207):1;
 return{voll:true,kopf:kopf(S,c.W,c.H),Y0:c.H-77*s,svg:'',nord:false,aend:false,
  rahmen:`<rect x=".15" y=".15" width="${n(c.W-.3)}" height="${n(c.H-.3)}" fill="none" stroke="#111" stroke-width=".25" data-pk3rahmen="1"/>`}});

// Blatt-Eigenschaften: Höhenbezug, Polygonpunkt, Bürodaten
H.pkProps.push(S=>{if(!aktiv(S))return'';const P=C.pkGet(),b=buero(),auto=(()=>{try{const g=C.GEL&&C.GEL.G();return g&&g.ref!=null?f2(g.ref):''}catch(e){return''}})();
 const inp=(k,val,ph='')=>`<input data-pk3f="${k}" value="${esc(val||'')}" placeholder="${esc(ph)}">`;
 return`<div data-pk3box="1"><p class="sub" style="margin-top:10px"><b>FAAG-Plankopf</b> · Höhen und Büro</p>`+
 C.row('OK FB ±0.00',inp('okfb',P.okfb,auto?auto+' (Georeferenz)':'m ü. M.'))+
 C.row('Polygonpunkt Nr.',inp('polyNr',P.polyNr,'z. B. 7'))+C.row('Polygonpunkt Höhe',inp('polyH',P.polyH,'m ü. M.'))+
 `<p class="sub" style="margin:-2px 0 4px">OK FB leer = ±0.00 aus der Georeferenz. Gilt für alle Pläne des Projekts.</p>`+
 `<details data-pk3buero="1"><summary class="sub" style="cursor:pointer"><b>Bürodaten</b> (Logo-Schrift, Adresse, für alle Projekte)</summary>`+
 C.row('Logo links',inp('b:n1',b.n1))+C.row('Logo rechts (gold)',inp('b:n2',b.n2))+C.row('Unterzeile',inp('b:n3',b.n3))+
 C.row('Adresse',inp('b:adr',b.adr))+C.row('Büro-Ort',inp('b:ort',b.ort))+`<p class="sub" style="margin:-2px 0 4px">Adressteile mit « - » trennen.</p></details></div>`});
$('#props').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.pk3f;if(!k||C.viewMode!=='layout')return;const val=e.target.value.trim();
 if(k.startsWith('b:')){bueroSet({[k.slice(2)]:val});C.say('Bürodaten gespeichert: gelten für alle Pläne.');return}
 const P=C.pkGet();P[k]=val;C.commit()});

C.HOOKS.commands.push(s=>{let m=s.match(/^polygonpunkt\s+(?:nr\.?\s*)?(\S+)\s*(?:=|h(?:öhe)?)?\s*([\d.,']+)?/);
 if(m){const P=C.pkGet();P.polyNr=m[1];if(m[2])P.polyH=m[2].replace(',','.').replace(/'/g,'');C.commit();return'Polygonpunkt Nr. '+P.polyNr+(P.polyH?' = '+P.polyH+' m ü. M.':'')+' im Plankopf.'}});

// Nordwinkel wie mod/plankopf.js (Situation › Lage drehen, Sonne › Nord, Projektdaten)
function nordWinkel(){const M=C.M,g=M.gel,r=M.render;if(g&&+g.rot)return +g.rot;if(r&&+r.nord)return +r.nord;return +(C.pkGet().nord||0)}
C.pk3={aktiv,buero,bueroSet,nordWinkel,G,okWert};
