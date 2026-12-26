// mod:moebel – Möbel, Küche aus Modulen, Symbolsuche, Fensterliste ohne Doppel (Christian 20.12.2026: «Ein Symbol … wenn ich das
// schreibe», «Stühle fliegen», «Küchenkombination hat noch kein Waschbecken, kein Kochherd», «Hochschrank … ganze Element verschieben»).
// 1. Suchfeld oben in jeder Galerie (#lsGal, mod/leiste.js): Fokus beim Öffnen, tippen filtert sofort, auch Synonyme
//    («Kochherd» → Kochfeld, «Abwasch» → Spüle, «Couch» → Sofa, «Fernseher» → TV), Enter setzt den ersten Treffer.
// 2. Möbel (2D schlicht nach SIA 400, 3D einfache Körper): Sofa 2-/3-Plätzer, Ecksofa (Griff ⇋ = Ecke links/rechts), Tisch eckig/rund (Grösse
//    eintippen: blaue Masse am gewählten Tisch), Stuhl, TV-Möbel, Sideboard. Setzen wie jedes Symbol (Vorschau am Fadenkreuz,
//    Leertaste dreht 90°, an der Wand richtet es sich aus). Stühle in 3D mit vier Beinen, Lehne vom Tisch weg; Tische mit Beinen.
// 3. Phase: jedes neu gesetzte Element bekommt die Phase der Ansicht (Bestand → Bestand, Umbau/Neu → Neu), auch wenn es nicht über
//    syncView kommt (Apparate, Importe, Kopien ohne Phase).
// 4. Küchenzeile aus Modulen im 60er-Raster (Symbol «kueche», alte Küchenkombinationen werden beim Laden umgewandelt):
//    Unterschrank, Spüle mit Becken, Kochfeld mit 4 Platten, Geschirrspüler, Hochschrank, Kühlschrank hoch, Backofen hoch, Passstück.
//    Länge eintippen (blaues Mass, Rechtsklick «Grösse ändern …», Befehl «grösse 360») → Module verteilen sich; Rechtsklick auf ein
//    Modul → «Modul tauschen ›»; die ganze Küche ist ein Element (ziehen, Leertaste/Pfeil dreht). 2D: Arbeitsfläche 60 cm,
//    Oberschränke gestrichelt, Spüle und Kochfeld als Symbol; 3D: Sockel, Fronten, Abdeckung, Becken, Kochfeld, Oberschränke.
// 5. Fenster-/Türgalerie: gleiche Art und gleiche Masse nur einmal, mit Anzahl im Projekt, nach Art gruppiert; Revit-Namen
//    («FE TÜR 2tlg …») sind nur noch Suchbegriff, angezeigt wird ein lesbarer Name.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
const esc=s=>C.esc(String(s==null?'':s));
H.vorCommit=H.vorCommit||[];H.ctx=H.ctx||[];

if(Z&&Z.SYM){const SYM=Z.SYM;
const R=(x,y,w,h,thin,rr)=>['r',x,y,w,h,thin,rr||0],L=(pts,zu,thin)=>['l',pts,zu,thin],K=(cx,cy,r,thin=1)=>['c',cx,cy,r,thin],Tt=(x,y,s,h,a)=>['t',x,y,s,h,a];
const BX=(x0,y0,x1,y1,z0,z1,c)=>['b',Math.min(x0,x1),Math.min(y0,y1),Math.max(x0,x1),Math.max(y0,y1),z0,z1,c],EX=(cx,cy,rx,ry,z0,z1,c)=>['e',cx,cy,rx,ry,z0,z1,c];
const HO=0xc8a27a,HOD=0x8f6c4c,ST=0x8a9bb0,STD=0x6f7f93,WE=0xfafafa,KU=0xeeeeec,AB=0x6f6a64,SO=0x55524e,NI=0xb8bcc0,NID=0x8a8f94,GLS=0x1d1d1f,PL=0x4a4a4e,TVC=0x232326,SB=0xe9e4dc;
const mn=Math.min,mx=Math.max;
const put=(k,ex)=>{if(SYM[k])Object.assign(SYM[k],ex);else SYM[k]=ex};
// Spiegeln einer Zeichenliste an x = w/2 (für «links»-Varianten)
const mirD=(q,w)=>{const X=x=>w-x;if(q[0]==='r')return['r',w-q[1]-q[3],q[2],q[3],q[4],q[5],q[6]];if(q[0]==='l')return['l',q[1].map(p=>[X(p[0]),p[1]]),q[2],q[3]];if(q[0]==='c')return['c',X(q[1]),q[2],q[3],q[4]];if(q[0]==='t')return['t',X(q[1]),q[2],q[3],q[4],q[5]];return q};
const mirB=(q,w)=>q[0]==='b'?['b',w-q[3],q[2],w-q[1],q[4],q[5],q[6],q[7]]:q[0]==='e'?['e',w-q[1],q[2],q[3],q[4],q[5],q[6],q[7]]:q;

/* ---------- Stuhl: 4 Beine, Sitz, Lehne. lehne = 'y0' (Lehne bei kleinem y) oder 'y1' ---------- */
function stuhl3(x0,y0,w,d,lehne,c=HO){const t=.035,zs=.44,o=[],yb=lehne==='y0'?y0:y0+d-t,yf=lehne==='y0'?y0+d-t:y0;
 // Beine (hinten bis zur Lehne hoch)
 o.push(BX(x0+.01,yf,x0+.01+t,yf+t,0,zs,c),BX(x0+w-.01-t,yf,x0+w-.01,yf+t,0,zs,c));
 o.push(BX(x0+.01,yb,x0+.01+t,yb+t,0,.86,c),BX(x0+w-.01-t,yb,x0+w-.01,yb+t,0,.86,c));
 o.push(BX(x0,y0,x0+w,y0+d,zs,zs+.035,c));// Sitz
 o.push(BX(x0+.01,yb,x0+w-.01,yb+t*.8,.56,.86,c));// Lehne
 return o}
function stuhl2(x0,y0,w,d,lehne){const o=[R(x0,y0,w,d,1,.03)],bt=.06;o.push(R(x0+.015,lehne==='y0'?y0:y0+d-bt,w-.03,bt,0,.02));return o}
/* ---------- Tisch mit Stühlen (überschreibt Tisch 120/80 und 180/90 aus mod/zeichnen2d.js) ---------- */
function tischStuehle(tw,td,n){const cd=.4,g=.02,d=cd+g+td+g+cd,cw=.42,sp=tw/n,y0=cd+g,y1=cd+g+td;
 const draw=()=>{const o=[];for(let i=0;i<n;i++){const x=sp*i+(sp-cw)/2;o.push(...stuhl2(x,0,cw,cd,'y0'),...stuhl2(x,d-cd,cw,cd,'y1'))}o.push(R(0,y0,tw,td));return o};
 const b3=()=>{const o=[];for(let i=0;i<n;i++){const x=sp*i+(sp-cw)/2;o.push(...stuhl3(x,0,cw,cd,'y0'),...stuhl3(x,d-cd,cw,cd,'y1'))}
  o.push(BX(0,y0,tw,y1,.72,.76,HO));for(const [x,y] of [[.04,y0+.04],[tw-.1,y0+.04],[.04,y1-.1],[tw-.1,y1-.1]])o.push(BX(x,y,x+.06,y+.06,0,.72,HOD));return o};
 return{w:tw,d,draw,b3}}
for(const [k,tw,td,n] of [['tisch4',1.2,.8,2],['tisch6',1.8,.9,3]])if(SYM[k]){const t=tischStuehle(tw,td,n);put(k,{w:t.w,d:t.d,draw:t.draw,b3:t.b3})}

/* ---------- Sofa ---------- */
function sofa2(w,d,n){const a=.2,b=.2,o=[R(0,0,w,d,0,.04),L([[a,b],[w-a,b]],0,1),L([[a,b],[a,d]],0,1),L([[w-a,b],[w-a,d]],0,1)];
 for(let i=1;i<n;i++){const x=a+(w-2*a)*i/n;o.push(L([[x,b],[x,d]],0,1))}return o}
function sofa3(w,d){return[BX(.2,.2,w-.2,d,0,.42,ST),BX(0,0,w,.2,0,.8,STD),BX(0,.2,.2,d,0,.6,STD),BX(w-.2,.2,w,d,0,.6,STD)]}
// Ecksofa: Rücken oben und rechts, Liegeteil rechts bis Tiefe d
function eck2(w,d){const a=.2,b=.2,t=.9,o=[L([[0,0],[w,0],[w,d],[w-t,d],[w-t,t],[0,t]],1,0)];
 o.push(L([[a,b],[w-b,b],[w-b,d]],0,1),L([[a,b],[a,t]],0,1),L([[w-t,t],[w-b,t]],0,1),L([[(a+w-t)/2,b],[(a+w-t)/2,t]],0,1),L([[w-t,b],[w-t,t]],0,1));return o}
function eck3(w,d){const t=.9;return[BX(.2,.2,w-.2,t,0,.42,ST),BX(w-t,t,w-.2,d,0,.42,ST),BX(0,0,w,.2,0,.8,STD),BX(w-.2,.2,w,d,0,.8,STD),BX(0,.2,.2,t,0,.6,STD)]}
put('sofa2',{g:'Möbel',n:'Sofa 2-Plätzer 170/90',w:1.7,d:.9,wand:1,sy:1,kw:'couch polstergruppe',draw:(w,d)=>sofa2(w,d,2),b3:(w,d)=>sofa3(w,d)});
if(SYM.sofa)put('sofa',{n:'Sofa 3-Plätzer 220/90',wand:1,sy:1,kw:'couch polstergruppe',draw:(w,d)=>sofa2(w,d,3),b3:(w,d)=>sofa3(w,d)});
put('ecksofa',{g:'Möbel',n:'Ecksofa 260/180 (⇋ Ecke links/rechts)',w:2.6,d:1.8,wand:1,kw:'couch eckcouch wohnlandschaft ecke links rechts',draw:(w,d)=>eck2(w,d),b3:(w,d)=>eck3(w,d)});
/* ---------- Tische ---------- */
const beine=(w,d,i=.04,s=.06)=>[[i,i],[w-i-s,i],[i,d-i-s],[w-i-s,d-i-s]].map(([x,y])=>BX(x,y,x+s,y+s,0,.72,HOD));
put('tisch_e',{g:'Möbel',n:'Tisch eckig (Grösse eintippen)',w:1.6,d:.9,vw:1,vd:1,sy:1,kw:'esstisch esszimmertisch schreibtisch',draw:(w,d)=>[R(0,0,w,d)],b3:(w,d)=>[BX(0,0,w,d,.72,.76,HO),...beine(w,d)]});
put('tisch_r',{g:'Möbel',n:'Tisch rund (Ø eintippen)',w:1.1,d:1.1,vw:1,sy:1,kw:'esstisch rundtisch',size:e=>{const w=e&&e.w||1.1;return[w,w]},draw:(w)=>[K(w/2,w/2,w/2,0)],
 b3:(w)=>[EX(w/2,w/2,w/2,w/2,.72,.76,HO),EX(w/2,w/2,.05,.05,.03,.72,HOD),EX(w/2,w/2,mn(.3,w*.3),mn(.3,w*.3),0,.03,HOD)]});
put('stuhl',{g:'Möbel',n:'Stuhl 45/50',w:.45,d:.5,sy:1,kw:'sessel sitz',draw:(w,d)=>stuhl2(0,0,w,d,'y0'),b3:(w,d)=>stuhl3(0,0,w,d,'y0')});
/* ---------- TV-Möbel, Sideboard ---------- */
put('tvm',{g:'Möbel',n:'TV-Möbel mit Fernseher',w:1.8,d:.45,vw:1,wand:1,sy:1,kw:'tv fernseher lowboard tv-möbel medienmöbel',
 draw:(w,d)=>{const tw=mn(1.4,w*.75);return[R(0,0,w,d),R((w-tw)/2,.06,tw,.05,0),Tt(w/2,d*.68,'TV',.1)]},
 b3:(w,d)=>{const tw=mn(1.4,w*.75);return[BX(0,0,w,d,.06,.5,SB),BX(.05,.02,w-.05,d-.02,0,.06,SO),BX((w-tw)/2,.06,(w+tw)/2,.11,.56,1.36,TVC),BX(w/2-.15,.04,w/2+.15,.2,.5,.52,TVC),BX(w/2-.03,.07,w/2+.03,.1,.52,.58,TVC)]}});
put('sideboard',{g:'Möbel',n:'Sideboard (Länge eintippen)',w:1.8,d:.45,vw:1,wand:1,sy:1,kw:'kommode anrichte buffet',
 draw:(w,d)=>{const o=[R(0,0,w,d)],n=mx(2,Math.round(w/.6));for(let i=1;i<n;i++){const x=w*i/n;o.push(L([[x,d-.06],[x,d]],0,1))}return o},
 b3:(w,d)=>[BX(.03,.03,w-.03,d-.03,0,.1,SO),BX(0,0,w,d,.1,.8,SB)]});

// Palette: neue Möbel gleich bei den übrigen Möbeln (nach dem Schrank), nicht am Ende hinter Elektro/Haustechnik
{const neu=['sofa2','ecksofa','tisch_e','tisch_r','stuhl','tvm','sideboard'],e=Object.entries(SYM),mv=e.filter(x=>neu.includes(x[0])),rest=e.filter(x=>!neu.includes(x[0]));
 let j=rest.findIndex(x=>x[0]==='schrank');if(j<0)j=rest.map(x=>x[1].g).lastIndexOf('Möbel');if(j>=0){rest.splice(j+1,0,...mv);for(const [k] of e)delete SYM[k];for(const [k,v] of rest)SYM[k]=v}}
/* ---------- Küchenzeile aus Modulen ---------- */
const MW=.6;
const MODS={u:{n:'Unterschrank',k:'U'},s:{n:'Spüle mit Becken',k:'S'},k:{n:'Kochfeld 4 Platten, Backofen unten',k:'K'},g:{n:'Geschirrspüler',k:'GS'},bo:{n:'Backofen unten, ohne Kochfeld',k:'BO'},
 h:{n:'Hochschrank',hoch:1},kh:{n:'Kühlschrank hoch',hoch:1,k:'KS'},bh:{n:'Backofen hoch',hoch:1,k:'BO'}};
const MOD_ORD=['u','s','k','g','bo','h','kh','bh'];
// Kücheninsel (Christian 26.12.2026: «Inseln kann man aber auch noch weitere Sachen hinzufügen»): gleiche Module, vorne an der Front (y = d), ohne Hochschränke.
// Regeln für Abstand, Kochfeld-Tausch und Überstand: mod/insel.js
const isI=e=>!!e&&e.s==='herdinsel',isK=e=>!!e&&(e.s==='kueche'||isI(e)),ordVon=e=>isI(e)?MOD_ORD.filter(m=>!MODS[m].hoch):MOD_ORD;
const yo=e=>isI(e)?mx(0,Z.symSize(e)[1]-.6):0;// Tiefe vor den Modulen
const defVon=(e,n)=>isI(e)?Array.from({length:n},(_,i)=>i===Math.floor((n-1)/2)?'k':'u'):defMods(n);
function defMods(n){if(n<=0)return[];if(n===1)return['s'];if(n===2)return['s','k'];if(n===3)return['s','u','k'];if(n===4)return['s','g','u','k'];if(n===5)return['kh','s','g','u','k'];
 const o=['kh','s','g','u','k','u'];if(n>=7)o.splice(1,0,'bh');while(o.length<n)o.splice(o.indexOf('k'),0,'u');return o}
// Module an eine neue Länge anpassen: Reihenfolge bleibt, zuerst Unterschränke weg/dazu
function fitMods(mods,Lg){const n=Math.floor(Lg/MW+1e-6);if(!Array.isArray(mods)||!mods.length)return defMods(n);const o=mods.filter(m=>MODS[m]);
 while(o.length>n){const i=o.lastIndexOf('u');o.splice(i>=0?i:o.length-1,1)}
 while(o.length<n)o.push('u');return o}// mod:reihe neue Module ans Ende: Kochfeld und Spüle bleiben, wo sie sind
const kLen=e=>e&&e.w||(isI(e)?SYM.herdinsel:SYM.kueche).w||2.4;
// mod:reihe e.pl = Passstück am Anfang (die Reihe wurde links bis an die Wand gezogen)
const plOf=e=>e&&e.pl>0?e.pl:0,nMod=(e,w)=>Math.max(0,Math.floor((w-plOf(e))/MW+1e-6));
const modsOf=(e,w)=>{w=w||kLen(e);const m=e&&Array.isArray(e.mods)?e.mods:null;return m&&m.length===nMod(e,w)?m:m&&m.length?fitMods(m,nMod(e,w)*MW):defVon(e,nMod(e,w))};
// Abschnitte: [{m,i,x0,x1}] inkl. Passstücke am Anfang/Ende; i = Nummer des Moduls (Passstück -1)
function kSeg(e,w){const ms=modsOf(e,w),o=[];let x=plOf(e);if(x>.005)o.push({m:'p',i:-1,k:'a',x0:0,x1:x});ms.forEach((m,i)=>{if(x+MW>w+1e-6)return;o.push({m,i,x0:x,x1:x+MW});x+=MW});if(w-x>.005)o.push({m:'p',i:-1,k:'b',x0:x,x1:w});return o}
// mod:reihe schräge Wand am Ende: Überstand der Platte über den letzten Schrank hinaus in der Tiefe y (e.xa links, e.xb rechts: {b hinten, f vorne})
const ueb=(e,k,y)=>{const x=e&&e[k];return x?Math.max(0,x.b+(x.f-x.b)*y/.6):0};
// Läufe mit Arbeitsplatte (ohne Hochschränke): [x0,x1]; ein Passstück neben einem Hochschrank bekommt keine Platte
function laeufe(S){const o=[];let a=null,b=0;const hoch=s=>!!(s&&MODS[s.m]&&MODS[s.m].hoch);S.forEach((s,i)=>{const ohne=hoch(s)||(s.m==='p'&&(hoch(S[i-1])||hoch(S[i+1])));if(ohne){if(a!==null)o.push([a,b]);a=null}else{if(a===null)a=s.x0;b=s.x1}});if(a!==null)o.push([a,b]);return o}
// Oberschränke nicht vor Fenstern und Türen in der Wand hinter der Küche (lokal: Wand bei y ≤ 0)
function osFrei(e){const M=C.M;if(!e||!e.p||!M||!M.open)return[];const lv=e.lv||M.cur,o=[];
 for(const op of M.open){if((op.sill||0)>=2.1)continue;const w=M.walls.find(x=>x.id===op.wall);if(!w||w.lv!==lv)continue;const I=C.infC.get(w.id)||C.info(w);
  const a=lokal(e,C.pt(I,op.t-op.w/2,0)),b=lokal(e,C.pt(I,op.t+op.w/2,0));if(a[1]>.15||b[1]>.15||a[1]<-.7||b[1]<-.7)continue;o.push([Math.min(a[0],b[0]),Math.max(a[0],b[0])])}return o}
function osRuns(e,runs){const B=osFrei(e);if(!B.length)return runs;let R=runs.slice();for(const [b0,b1] of B){const N=[];for(const [a0,a1] of R){if(b1<=a0||b0>=a1){N.push([a0,a1]);continue}if(b0>a0)N.push([a0,b0]);if(b1<a1)N.push([b1,a1])}R=N}return R}
put('kueche',{g:'Küche',n:'Küchenzeile aus Modulen (Länge eintippen)',w:2.4,d:.6,vw:1,wand:1,kz:1,kw:'küchenkombination küchenblock einbauküche',draw:(w,d)=>[R(0,0,w,d)]});// Zeichnung nach Modulen: mod/bad3.js
delete SYM.kueche.b3;// 3D eigen (braucht die Module)
// Farbe der Küche am Bauteil (Christian 25.12.2026: «ich habe angegeben, dass die Küche schwarz sein soll»): gilt im 3D, im Bild und im KI-Bild
const KFR={weiss:['Weiss matt',KU],schwarz:['Schwarz matt',0x2d2e30],anthrazit:['Anthrazit',0x4a4d50],grau:['Hellgrau',0xb9bbba],beige:['Beige',0xd3c8b7],hellgruen:['Hellgrün',0xb4c4a8],salbei:['Salbeigrün',0x8b9a86],blau:['Rauchblau',0x5f7385]},
 KPL={standard:['Wie bisher',AB],hell:['Stein hell',0xcdc8bf],dunkel:['Stein dunkel',0x55585b],schwarz:['Schwarz',0x2a2b2c],weiss:['Weiss',0xefeeea]};
const frontVon=e=>KFR[e&&e.kfr]||KFR.weiss,platteVon=e=>KPL[e&&e.kpl]||KPL.standard;
function kFarbe(e,s,k){if(s==='kfr'?k==='weiss':k==='standard')delete e[s];else e[s]=k;C.commit();C.renderProps();C.say((s==='kfr'?'Küchenfront: ':'Arbeitsplatte: ')+(s==='kfr'?KFR:KPL)[k][0]+'. Sichtbar im 3D und in der Visualisierung.')}
/* Öffnungsart und Innenausbau je Modul (Christian 26.12.2026, Küchenplan 1:20): e.mo[i] = {a: l/r Drehtür Band links/rechts (von vorn gesehen), 1/2/3 Auszüge,
   n: Innenschubladen, t: Tablare hinter der Türe, ab: 0 = kein Abfall unter der Spüle, o: Oberschrank l/r/k, to: Tablare im Oberschrank, gr: 1 Griffe / 0 Griffleiste}.
   Die schmalen Schränke am Anfang (a) und Ende (b) der Reihe stehen in e.mop. Ohne Angabe gilt eine übliche Vorgabe, die der Küchenbauer bestätigt. */
const ART={l:'Drehtür, Band links',r:'Drehtür, Band rechts',k:'Klappe',1:'1 Auszug',2:'2 Auszüge',3:'3 Auszüge'},ARTU=['l','r','1','2','3'],ARTH=['l','r'],ARTO=['l','r','k'];
const PASS=.15;// schmaler ist es eine Passleiste ohne Türe (Annahme)
const roh=(e,i)=>e&&(typeof i==='string'?e.mop&&e.mop[i]:Array.isArray(e.mo)&&e.mo[i])||{};
function opt(e,i,m){const o=roh(e,i),s=i==='a'?'l':i==='b'||i%2?'r':'l',a=m==='g'?'k':m==='k'||m==='bo'?'':o.a||(m==='u'?'2':s),tuer=a==='l'||a==='r';
 return{a:String(a),n:m==='u'&&/\d/.test(a)?(o.n!=null?+o.n:1):0,t:!tuer||m==='s'||m==='kh'?0:o.t!=null?+o.t:m==='h'?4:1,ab:m==='s'&&o.ab!==0,o:o.o||s,to:o.to!=null?+o.to:2,gr:o.gr!=null?!!+o.gr:!!(e&&e.gr)}}
/* Griffleiste (Christian 26.12.2026: «nur Griffleisten zeichnen, Griffe nur auf Wunsch Bauherrschaft»): Mulde 5 cm hoch unter der obersten Front,
   durchgehend auch über Spüle und Geschirrspüler; Masse nach Büroplan Küche 1:20. Der Backofen hat seinen eigenen Griff und unterbricht sie. */
const LEI={h:.05,o:.73};
// Fronten eines Unterschranks von unten nach oben [{z0,z1,t}], t: l/r Türe, zug Auszug, fest, g Geschirrspüler; mul = Mulden [z0,z1]
function fronten(e,s){const q=opt(e,s.k||s.i,s.m),a=q.a,u=.1,o=.86;
 if(s.m==='k'||s.m==='bo')return{F:[{z0:u,z1:o,t:'bo'}],mul:[]};
 if(s.m==='p'&&s.x1-s.x0<PASS)return{F:[{z0:u,z1:o,t:'pass'}],mul:[]};
 if(q.gr){const Z=a==='2'?[u,.48,o]:a==='3'?[u,.4,.7,o]:[u,o],t=s.m==='g'?'g':/\d/.test(a)?'zug':a;return{F:Z.slice(1).map((z,j)=>({z0:Z[j],z1:z,t})),mul:[],gr:1}}
 const m0=LEI.o-LEI.h,mul=[[m0,LEI.o]],F=[];
 if(s.m==='g')F.push({z0:u,z1:m0,t:'g'},{z0:LEI.o,z1:o,t:'g'});
 else{if(a==='3'){const c=(u+m0-LEI.h)/2;mul.push([c,c+LEI.h]);F.push({z0:u,z1:c,t:'zug'},{z0:c+LEI.h,z1:m0,t:'zug'})}else F.push({z0:u,z1:m0,t:/\d/.test(a)?'zug':a});
  F.push({z0:LEI.o,z1:o,t:s.m==='s'||a==='1'?'fest':'zug'})}
 return{F,mul}}
// Module getauscht, dazugekommen oder weggefallen: die Angaben bleiben beim gleichen Schrank (n-ter seiner Art)
function moFit(e){if(!Array.isArray(e.mo))return;const A=e.moM||[],B=e.mods||[];if(A.join()===B.join())return;const nr=(L,i)=>L[i]+L.slice(0,i).filter(m=>m===L[i]).length,K=new Map(A.map((m,i)=>[nr(A,i),e.mo[i]]));e.mo=B.map((m,i)=>K.get(nr(B,i))||null);e.moM=B.slice()}
function setOpt(e,i,k,v){if(typeof i==='string'){e.mop={...(e.mop||{}),[i]:{...((e.mop||{})[i]||{}),[k]:v}};C.commit();return}const [w]=Z.symSize(e),ms=modsOf(e,w);moFit(e);if(!Array.isArray(e.mo))e.mo=ms.map(()=>null);e.moM=ms.slice();const o={...(e.mo[i]||{})};if(v===null)delete o[k];else o[k]=v;e.mo[i]=o;C.commit()}
// Oberschränke einzeln: [{x0,x1,i,k Schlüssel für opt,p Passleiste ohne Türe}] in lokalen Koordinaten
function ober(e,w){if(e&&(e.os===false||isI(e)))return[];const S=kSeg(e,w),o=[];for(const [a0,a1] of osRuns(e,laeufe(S)))if(a1-a0>.1)for(const s of S){const x0=Math.max(a0,s.x0),x1=Math.min(a1,s.x1);if(x1-x0>.02)o.push({x0,x1,i:s.i,k:s.k||s.i,p:x1-x0<PASS})}return o}
// Griffe auf Wunsch der Bauherrschaft: [x0,x1,z0,z1,Tiefe] lokal, quer auf Auszug und Klappe, senkrecht auf der Griffseite der Türe
function griffe(e,w){const S=kSeg(e,w),R=laeufe(S),o=[],q=(a,b,z,t,y)=>{const c=(a+b)/2,li=(t==='r')!==!!e.mir;if(t==='l'||t==='r'){const x=li?a+.04:b-.04;o.push([x-.005,x+.005,z-.07,z+.07,y])}else o.push([c-.07,c+.07,z-.005,z+.005,y])};
 for(const s of S){if(s.m==='h'||s.m==='kh'){const O=opt(e,s.i,s.m);if(O.gr)q(s.x0,s.x1,1.05,O.a,.58);continue}if(!R.some(([a,b])=>s.x0>=a-1e-6&&s.x1<=b+1e-6))continue;const {F,gr}=fronten(e,s);if(gr)for(const f of F)if(f.t!=='pass')q(s.x0,s.x1,f.t==='l'||f.t==='r'?f.z1-.12:f.z1-.035,f.t,.58)}
 for(const s of ober(e,w))if(!s.p){const O=opt(e,s.k,'');if(O.gr)q(s.x0,s.x1,O.o==='k'?1.485:1.57,O.o,.35)}
 return o}
/* Einbaubackofen (Christian 26.12.2026: «Der Backofen ist noch nicht ganz korrekt»), eine Form für Küche, Hochschrank und Ansicht 1:20: Bedienblende mit Anzeige und
   zwei Reglern, Glastüre mit Sichtfenster, Stangengriff. Übliches Einbaugerät 60 × 59.5 cm, Kompaktgerät (Steamer) niedriger; y = Vorderkante der Fronten.
   Anzeige und Fenster stecken 2 cm im Gerät, sonst scheint im 3D-Ausschnitt ihre Rückseite durch. [{t,x0,x1,y0,y1,z0,z1,r}], t: korpus blende tuer fenster anzeige griff fuss regler (r = Radius, Mitte x0/z0) */
const OFEN={k:[.265,.86],bo:[.265,.86],bh:[.892,1.487]};
function ofen(x0,x1,y,z0,z1){const a=x0+.003,b=x1-.003,m=(a+b)/2,zb=z1-.098,zt=zb-.004,zg=zt-.045,R=(t,x0,x1,y0,y1,z0,z1)=>({t,x0,x1,y0,y1,z0,z1}),gr=(b-a)/2-.06;
 return[R('korpus',a,b,0,y-.024,z0,z1),R('blende',a,b,y-.024,y,zb,z1-.002),R('tuer',a,b,y-.024,y,z0+.002,zt),R('fenster',a+.075,b-.075,y-.02,y+.0008,z0+.07,zg-.045),R('anzeige',m-.075,m+.075,y-.02,y+.001,zb+.03,zb+.068),
  R('fuss',m-gr+.02,m-gr+.034,y,y+.034,zg-.007,zg+.007),R('fuss',m+gr-.034,m+gr-.02,y,y+.034,zg-.007,zg+.007),R('griff',m-gr,m+gr,y+.034,y+.048,zg-.007,zg+.007),
  ...[a+.11,b-.11].map(x=>({t:'regler',x0:x,x1:x,z0:zb+.049,z1:zb+.049,y0:y,y1:y+.022,r:.021}))]}
// dieselbe Form als Quader; ein Regler aus waagrechten Scheiben
const KZ=0x28282b;/* Kochzonen: aufgedruckt auf demselben Glas, in der Sonne nicht weiss */
const OFC={blende:NI,tuer:GLS,fenster:0x2b2b2e,anzeige:GLS,griff:NI,fuss:NID,regler:NID};
const ofenK=(kf,...q)=>ofen(...q).flatMap(t=>t.t!=='regler'?[BX(t.x0,t.y0,t.x1,t.y1,t.z0,t.z1,OFC[t.t]||kf)]:[...Array(8)].map((_,i)=>{const h=t.r/4,u=-t.r+i*h,c=Math.sqrt(t.r*t.r-(u+h/2)**2);return BX(t.x0-c,t.y0,t.x0+c,t.y1,t.z0+u,t.z0+u+h,OFC.regler)}));
// 3D-Körper der Küche in lokalen Koordinaten; [8] = Front eines Auszugs: u unterste, o oberste, m dazwischen
function k3(e,w){return isI(e)?insel3(e,w):zeile3(e,w)}
// Insel: Module der Zeile an die Front gerückt (Kochfeld 5 cm vom Rand), dahinter Korpus bis zum Überstand, eine durchgehende Platte
function insel3(e,w){const d=Z.symSize(e)[1],y=yo(e),FR=frontVon(e)[1],us=e.us>0?mn(e.us,y):0,yb=us||.02,U=(k,q)=>ueb(e,k,q),o=[],V=(p,z0,z1,c)=>['v',p,0,0,0,z0,z1,c];
 for(const q of zeile3({...e,xa:null,xb:null},w)){if(q[0]==='v'||q[6]<=.1+1e-6)continue;const v=y+(q[7]===KZ||q[7]===GLS&&q[5]>=.9-1e-6?.01:0),b=q.slice();if(b[0]==='b'){b[2]+=v;b[4]+=v}else b[2]+=v;o.push(b)}
 if(y-yb>.02)o.push(BX(.003,yb,w-.003,y,.1,.86,FR));o.push(BX(.03,yb+.04,w-.03,d-.06,0,.1,SO));
 for(const [k,x,sg] of [['xa',0,-1],['xb',w,1]])if(U(k,d-.02)>.003||U(k,yb)>.003)o.push(V([[x,yb],[x+sg*U(k,yb),yb],[x+sg*U(k,d-.02),d-.02],[x,d-.02]],.1,.86,FR));
 o.push(V([[-U('xa',0),0],[w+U('xb',0),0],[w+U('xb',d),d],[-U('xa',d),d]],.86,.9,platteVon(e)[1]));return o}
function zeile3(e,w){const FR=frontVon(e)[1],PF=platteVon(e)[1],S=kSeg(e,w),o=[],gp=.003,V=(pts,z0,z1,c)=>['v',pts,0,0,0,z0,z1,c];
 const hoch=s=>!!(s&&MODS[s.m]&&MODS[s.m].hoch),zOb=S.map((s,i)=>hoch(s)||(s.m==='p'&&(hoch(S[i-1])||hoch(S[i+1])))?2.1:.86);
 const geraet=s=>ofenK(FR,s.x0,s.x1,.58,...OFEN[s.m]).forEach((b,j)=>{if(j)b[9]='ofen';o.push(b)}),fr=(s,z0,z1,u)=>{const b=BX(s.x0+gp,0,s.x1-gp,.58,z0,z1,FR);b[8]=u;o.push(b)};
 S.forEach((s,i)=>{const {x0,x1}=s,cx=(x0+x1)/2;
  if(s.m==='bh'){fr(s,.1,OFEN.bh[0]-gp,'u');geraet(s);fr(s,OFEN.bh[1]+gp,2.1,'o');return}
  if(zOb[i]>1){o.push(BX(x0+gp,0,x1-gp,.58,.1,2.1,FR));return}
  const {F}=fronten(e,s),n=F.length;if(s.m==='k'||s.m==='bo'){fr(s,.1,OFEN.k[0]-gp,'u');geraet(s)}else F.forEach((f,j)=>{const b=BX(x0+gp,0,x1-gp,.58,f.z0+(j?gp:0),f.z1,s.m==='g'&&!e.kfr?0xe4e4e2:FR);if(n>1)b[8]=(j?'':'u')+(j<n-1?'':'o')||'m';o.push(b)});
  if(s.m==='s'){o.push(BX(x0+.05,.07,x1-.05,.51,.9,.902,NI),BX(x0+.09,.1,x1-.09,.48,.89,.903,NID),EX(cx,.05,.016,.016,.9,1.16,NI),BX(cx-.012,.05,cx+.012,.21,1.13,1.155,NI))}
  if(s.m==='k'){o.push(BX(x0+.03,.04,x1-.03,.54,.9,.905,GLS));for(const [ax,by,r] of [[.15,.15,.09],[.42,.15,.07],[.15,.4,.07],[.42,.4,.09]])o.push(EX(x0+.03+ax,.04+by-.01,r,r,.89,.9055,KZ))}});
 for(const g of griffe(e,w)){const b=BX(g[0],g[4],g[1],g[4]+.03,g[2],g[3],NI);b[9]='griff';o.push(b)}
 // Griffleiste: ein Profil je zusammenhängende Strecke, 3 cm hinter der Front
 {const R=[];S.forEach((s,i)=>{if(zOb[i]>1)return;for(const [a,b] of fronten(e,s).mul){const l=R.find(q=>Math.abs(q.x1-s.x0)<1e-6&&Math.abs(q.z0-a)<1e-6);if(l)l.x1=s.x1;else R.push({x0:s.x0,x1:s.x1,z0:a,z1:b})}});for(const q of R){const b=BX(q.x0,0,q.x1,.55,q.z0,q.z1,NI);b[9]='mulde';o.push(b)}}
 if(S.length)o.push(BX(0,0,w,.54,0,.1,SO));// Sockel läuft durch (Christian 26.12.2026)
 const L=laeufe(S);
 // Platte: am Ende an der schrägen Wand genau bis zur Wand
 for(const [a0,a1] of L){const l=a0<1e-6,r=a1>w-1e-6;o.push(V([[a0-(l?ueb(e,'xa',0):0),0],[a1+(r?ueb(e,'xb',0):0),0],[a1+(r?ueb(e,'xb',.6):0),.6],[a0-(l?ueb(e,'xa',.6):0),.6]],.86,.9,PF))}
 // Blende zwischen rechtwinkligem Schrank und schräger Wand (in der Front), mit Sockel
 for(const [k,x,sg,i] of [['xa',0,-1,0],['xb',w,1,S.length-1]])if(S.length&&ueb(e,k,.58)>.003){const F=(y0,y1)=>[[x,y0],[x+sg*ueb(e,k,y0),y0],[x+sg*ueb(e,k,y1),y1],[x,y1]];o.push(V(F(.56,.58),.1,zOb[i],FR),V(F(.52,.54),0,.1,SO))}
 for(const q of ober(e,w))o.push(BX(q.x0+gp,0,q.x1-gp,.35,1.45,2.1,FR));
 return o}

/* ---------- Grundriss-Schnittstelle: welches Modul liegt unter einem Punkt ---------- */
function lokal(e,p){const [w,d]=Z.symSize(e),a=(e.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),m=e.mir?-1:1,vx=p[0]-e.p[0],vy=p[1]-e.p[1];
 const x=c*vx+s*vy,y=-s*vx+c*vy;return[x/m+w/2,d/2-y]}
function modAt(e,p){const [w]=Z.symSize(e),q=lokal(e,p),S=kSeg(e,w);if(isI(e)&&q[1]<yo(e)-.03)return -1;const s=S.find(s=>s.m!=='p'&&q[0]>=s.x0-1e-6&&q[0]<=s.x1+1e-6);return s?s.i:-1}
function setMod(e,i,m){const [w]=Z.symSize(e);const ms=modsOf(e,w).slice();if(i<0||i>=ms.length)return;ms[i]=m;e.mods=ms;e.kl=w;C.commit();C.say('Modul '+(i+1)+': '+MODS[m].n+'. Ctrl+Z holt zurück.')}
H.ctx.push((el,id,p)=>{if(!isK(el)||!String(id||el.id).startsWith('ZS'))return[];const [w]=Z.symSize(el),ms=modsOf(el,w),o=[];
 const i=p?modAt(el,p):-1;
 if(i>=0)o.push({t:'Modul '+(i+1)+' tauschen: '+MODS[ms[i]].n,key:'›',sub:()=>ordVon(el).map(m=>({t:MODS[m].n+(ms[i]===m?' ✓':''),f:()=>setMod(el,i,m)}))});
 if(!isI(el))o.push({t:el.os===false?'Oberschränke einblenden':'Oberschränke ausblenden',f:()=>{el.os=el.os===false?undefined:false;C.commit();C.say(el.os===false?'Ohne Oberschränke (z. B. unter dem Fenster).':'Oberschränke gestrichelt (35 cm tief).')}});
 for(const [s,n,L] of [['kfr','Front',KFR],['kpl','Arbeitsplatte',KPL]])o.push({t:n+': '+(s==='kfr'?frontVon(el):platteVon(el))[0],key:'›',sub:()=>Object.entries(L).map(([k,v])=>({t:v[0]+((s==='kfr'?frontVon(el):platteVon(el))===v?' ✓':''),f:()=>kFarbe(el,s,k)}))});
 o.push({t:'Module neu verteilen',f:()=>{el.mods=defVon(el,nMod(el,w));el.kl=w;C.commit();C.say('Module neu verteilt: '+el.mods.map(m=>MODS[m].n).join(', ')+'.')}});
 return o});
let OFF=false;document.getElementById('props').addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('mbk2'))OFF=e.target.open},true);
// Eigenschaften: Modulliste (Auswahl je Modul) unter dem Symbolfeld
H.propsAdd.push((el,id)=>{if(!el||!id||!String(id).startsWith('ZS')||!isK(el))return '';const [w]=Z.symSize(el),ms=modsOf(el,w),rest=w-ms.length*MW;
 return`<div class="mbk"><p class="sub" style="margin:6px 0 2px"><b>Module</b> (60 cm${rest>.005?', Passstück '+Math.round(rest*100)+' cm':''}) – im Plan Rechtsklick auf ein Modul tauscht es.</p>`+
  ms.map((m,i)=>`<div class="mbkr"><span>${i+1}</span><select data-mbmod="${i}">${ordVon(el).map(k=>`<option value="${k}" ${k===m?'selected':''}>${esc(MODS[k].n)}</option>`).join('')}</select></div>`).join('')+
  `<details class="mbk2"${OFF?' open':''}><summary>Öffnung und Innenausbau</summary>`+`<div class="mbkr"><span></span><select data-mbgr="1"><option value="0"${el.gr?'':' selected'}>Griffleisten (Vorgabe)</option><option value="1"${el.gr?' selected':''}>Griffe (Wunsch Bauherrschaft)</option></select></div>`+
   [...ms.map((m,i)=>[i,m]),...kSeg(el,w).filter(z=>z.k&&z.x1-z.x0>=PASS).map(z=>[z.k,'p'])].map(([i,m])=>{const q=opt(el,i,m),nr=m==='p'?(i==='a'?'A':'E'):i+1,L=m==='u'?ARTU:m==='s'?ARTU.slice(0,3):m==='p'||MODS[m].hoch?ARTH:null,
     s=(k,v,A)=>`<select data-mbo="${i}:${k}">${A.map(([a,b])=>`<option value="${a}"${String(a)===String(v)?' selected':''}>${b}</option>`).join('')}</select>`,tab=(k,v,N)=>s(k,v,Array.from({length:N+1},(_,n)=>[n,n===1?'1 Tablar':n?n+' Tablare':'ohne Tablar'])),os=ober(el,w).some(z=>z.k===i&&!z.p);
    return(L?`<div class="mbkr"${m==='p'?' title="Schmaler Schrank am '+(i==='a'?'Anfang':'Ende')+' der Reihe"':''}><span>${nr}</span>${s('a',q.a,L.map(a=>[a,ART[a]]))}${m==='u'&&/\d/.test(q.a)?s('n',q.n,[[0,'ohne Innenschublade'],[1,'1 Innenschublade'],[2,'2 Innenschubladen']]):''}${!/\d/.test(q.a)&&m!=='s'&&m!=='kh'?tab('t',q.t,6):''}${m==='s'?s('ab',q.ab?1:0,[[1,'mit Abfall'],[0,'ohne Abfall']]):''}</div>`:'')+
     (m==='u'||m==='s'||m==='g'||m==='p'?`<div class="mbkr"><span></span>${s('gr',q.gr?1:0,[[0,'mit Griffleiste'],[1,'mit Griff']])}</div>`:'')+
     (os?`<div class="mbkr"><span>${nr}</span>${s('o',q.o,ARTO.map(a=>[a,'Oben: '+ART[a]]))}${tab('to',q.to,4)}</div>`:'')}).join('')+'</details>'+
  (isI(el)?'':`<label class="mbkr"><input type="checkbox" data-mbos="1" ${el.os===false?'':'checked'}> Oberschränke</label>`)+[['kfr','Front',KFR,frontVon(el)],['kpl','Arbeitsplatte',KPL,platteVon(el)]].map(([s,n,L,a])=>`<p class="sub" style="margin:8px 0 3px"><b>${n}</b> (3D): ${a[0]}</p><div class="fo3r">${Object.entries(L).map(([k,v])=>`<button data-mbfa="${s}:${k}" class="${a===v?'on':''}" title="${v[0]}" aria-label="${n} ${v[0]}" style="background:#${v[1].toString(16).padStart(6,'0')}"></button>`).join('')}</div>`).join('')+'</div>'});
document.getElementById('props').addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('button[data-mbfa]');if(!b)return;const el=C.sel&&C.findAny(C.sel);if(!isK(el))return;const [s,k]=b.dataset.mbfa.split(':');kFarbe(el,s,k)});
document.getElementById('props').addEventListener('change',ev=>{const t=ev.target;if(!t.dataset||(!t.dataset.mbmod&&!t.dataset.mbos&&!t.dataset.mbo&&!t.dataset.mbgr))return;const el=C.sel&&C.findAny(C.sel);if(!isK(el))return;ev.stopPropagation();
 if(t.dataset.mbo){const [i,k]=t.dataset.mbo.split(':');setOpt(el,/\d/.test(i)?+i:i,k,/^(n|ab|t|to|gr)$/.test(k)?+t.value:t.value);C.renderProps();return}
 if(t.dataset.mbgr){if(t.value==='1')el.gr=1;else delete el.gr;for(const o of [...(el.mo||[]),...Object.values(el.mop||{})])if(o)delete o.gr;C.commit();C.renderProps();return}
 if(t.dataset.mbos){el.os=t.checked?undefined:false;C.commit();return}setMod(el,+t.dataset.mbmod,t.value)},true);
document.head.insertAdjacentHTML('beforeend','<style id="mbcss">.mbk .mbkr{display:flex;gap:6px;align-items:center;margin:2px 0;font-size:12px}.mbk .mbkr span{width:16px;color:var(--leise);text-align:right}.mbk .mbkr select{flex:1;min-width:0;font-size:12px}.mbk2 summary{font-size:12px;font-weight:600;margin:8px 0 3px;cursor:pointer}'+
 '#lsGal .mbsuch{display:flex;gap:6px;align-items:center;padding:6px 10px;border-bottom:1px solid #eef1f4}#lsGal .mbsuch input{flex:1;min-width:0;font:inherit;font-size:13px;padding:5px 8px;border:1px solid #cfd6de;border-radius:6px}#lsGal .mbsuch input:focus{outline:2px solid var(--akzent,#0a84ff);outline-offset:-1px}#lsGal .mbsuch small{color:var(--leise);white-space:nowrap}#lsGal .mbleer{padding:14px 10px;color:var(--leise);font-size:12px}#lsGal .lsgi .mbn{position:absolute;top:3px;left:4px;font-size:10px;color:#fff;background:#6b7b8e;border-radius:7px;padding:0 5px;line-height:14px}</style>');

/* ---------- alte Küchenkombinationen umwandeln (Module eintragen) ---------- */
function kAlle(f){const M=C.M;if(!M)return;const seen=new Set(),run=a=>{for(const e of a||[])if(isK(e)&&!seen.has(e)){seen.add(e);f(e)}};run(M.symb);if(M.store)run(M.store.symb);for(const v of Object.values(M.vars||{}))if(v&&typeof v==='object'){run(v.symb);if(v.store)run(v.store.symb)}}
function kFit(e){const w=kLen(e);if(!Array.isArray(e.mods)||e.kl!==w||e.mods.length!==nMod(e,w)){const neu=isI(e)&&!Array.isArray(e.mods);if(neu&&e.d<.6)e.d=.6;e.mods=modsOf({...e,w},w).slice();e.kl=w;if(neu&&C.insel)C.insel.wenden(e);return true}return false}
H.start.push(()=>kAlle(kFit));
H.vorCommit.push(()=>kAlle(e=>{kFit(e);moFit(e)}));

/* ---------- 3D: Küche (Module) ---------- */
const MAT=new Map();
H.build3.push((model3,{li,pick})=>{const THREE=C.THREE,M=C.M,by=new Map();
 const ell=(cx,cy,rx,ry,n=24)=>{const o=[];for(let i=0;i<n;i++){const t=i/n*2*Math.PI;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return o};
 for(const e of M.symb||[]){if(e.s!=='kueche')continue;const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const z=M.levels[i].z,X=Z.symXf(e),[w]=Z.symSize(e);
  for(const q of k3(e,w)){const col=q[7];if(!by.has(col))by.set(col,{a:[],ids:[]});const b=by.get(col);
   const poly=q[0]==='v'?q[1].map(X):q[0]==='b'?[[q[1],q[2]],[q[3],q[2]],[q[3],q[4]],[q[1],q[4]]].map(X):ell(q[1],q[2],q[3],q[4]).map(X);C.prism(b.a,b.ids,e.id,poly,z+q[5],z+q[6])}}
 for(const [col,b] of by){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();
  const base=MAT.get(col)||MAT.set(col,new THREE.MeshStandardMaterial({color:col,roughness:col===GLS||col===KZ||col===OFC.fenster?.12:col===NI?.3:.75,metalness:col===NI?.4:0})).get(col);const m=new THREE.Mesh(g,base);m.userData.std=base;m.userData.cap=C.capMat?C.capMat(base,'mbk'+col):base;m.castShadow=true;m.receiveShadow=true;m.userData.ids=b.ids;m.userData.sym2d=1;m.userData.moebel='kueche';model3.add(m);pick.push(m)}});

C.moebel={isI,isK,yo,ordVon,moFit,PASS,LEI,griffe,opt,setOpt,fronten,ober,ART,MW,MODS,defMods,fitMods,modsOf,nMod,kSeg,modAt,setMod,stuhl3,k3,ofen,ofenK,OFEN,lokal,ueb,laeufe,osRuns};
}

/* ================= Phase neuer Elemente ================= */
// Neu gesetzte Elemente ohne Phase bekommen die Phase der Ansicht (syncView tut das nur für Elemente, die über die Ansicht kommen).
const PHK=['symb','bib','ebk','zeich'];
// Bekannte Elemente merken: ältere Elemente ohne Phase bleiben, wie sie sind (gelten als Neu), nur wirklich neue bekommen die Phase.
let KNOWN=new WeakSet();
const merke=()=>{const M=C.M;if(!M||!M.store)return;for(const k of PHK)for(const a of [M[k],M.store[k]])for(const e of a||[])if(e&&typeof e==='object')KNOWN.add(e)};
H.start.push(()=>{KNOWN=new WeakSet();merke()});
H.vorCommit.push(()=>{const M=C.M;if(!M||!M.store)return;const ph=M.pv==='bestand'?'b':'n';for(const k of PHK){for(const a of [M[k],M.store[k]])for(const e of a||[])if(e&&typeof e==='object'&&!KNOWN.has(e)&&e.ph===undefined)e.ph=ph}});
H.refresh.push(merke);

/* ================= Galerie: Suchfeld und Fensterliste ohne Doppel ================= */
const norm=s=>String(s||'').toLowerCase().replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss').replace(/[^a-z0-9/×. -]/g,' ');
// Gruppen gleichbedeutender Wörter (alles klein, ohne Umlaute nach norm)
const SYN=[['kochfeld','kochherd','herd','kochstelle','induktion','ceran','kochen','kochplatte'],['spule','spulbecken','abwasch','abwaschtrog','spultrog','becken','spuele'],
 ['kuhlschrank','kuhl','kuehl','kuhlgerat','frigo','gefrier'],['sofa','couch','polster','sitzgruppe','ecksofa','wohnlandschaft'],['tv','fernseher','television','lowboard','medien'],
 ['geschirrspuler','gs','abwaschmaschine','spulmaschine'],['backofen','ofen','steamer','bo'],['hochschrank','schrank','einbauschrank','garderobe'],['kuche','kuchenzeile','kuchenkombination','kuchenblock','einbaukuche'],
 ['tisch','esstisch','schreibtisch','rundtisch'],['stuhl','sessel','sitz'],['wc','toilette','klo','klosett'],['lavabo','waschtisch','waschbecken','handwaschbecken'],['dusche','brause'],['badewanne','wanne'],
 ['bett','doppelbett','einzelbett'],['waschmaschine','wm'],['tumbler','trockner','tu'],['steckdose','dose','t13'],['leuchte','lampe','licht'],['sideboard','kommode','anrichte','buffet'],
 ['hebeschiebe','hs','hebe-schiebe','schiebefenster'],['fenstertur','balkontur','terrassentur'],['tur','ture','turen'],['fenster','fe']];
const SYNN=SYN.map(g=>g.map(norm));
function alts(q){const o=new Set([q]);if(q.length<2)return[...o];for(const g of SYNN)if(g.some(w=>w===q||(q.length>=3&&w.startsWith(q))||(w.length>=4&&q.startsWith(w))))for(const w of g)o.add(w);return[...o]}
// kurze Synonyme (KS, GS, TV …) nur als ganzes Wort, sonst trifft «KS» auch «links»
const hat=(t,a,q)=>a===q||a.length>3?t.includes(a):new RegExp('(^|[^a-z0-9])'+a.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z0-9]|$)').test(t);
function treffer(text,query){const t=norm(text),ws=norm(query).split(/\s+/).filter(Boolean);return ws.every(q=>alts(q).some(a=>hat(t,a,q)))}
C.moebelSuche={treffer,alts};
const gal=document.getElementById('lsGal');
// Suchbegriffe je Kachel: Name, Untertitel, Gruppe, Stichworte des Symbols
function kwSym(name){const Y=C.SYMB&&C.SYMB.SYM||{};for(const [k,s] of Object.entries(Y))if(s.n===name)return k+' '+(s.kw||'')+' '+(s.g||'')+' '+(s.g2||[]).join(' ');return''}
// Fenster/Tür: Art bestimmen, lesbarer Name, Doppel zusammenfassen
const isRevit=n=>/^(FE|TU|TÜ|FT)\b/i.test(String(n||'').trim());
function lesbar(t,kind){let n=String(t.name||'').trim();if(!isRevit(n))return n;
 n=n.replace(/^FE\s+T[ÜU]R\b/i,'Fenstertür').replace(/^FE\b/i,'Fenster').replace(/^T[ÜU]\b/i,'Tür').replace(/^FT\b/i,'Fenstertür').replace(/(\d)\s*tlg\b/gi,'$1-flügelig').replace(/\bDrehKipp\b/g,'Drehkipp').replace(/Hebe-?Schiebe\w*/gi,'Hebeschiebe').replace(/\s+-\s+.*$/,'').trim();
 if(!/\d{2,3}\s*\/\s*\d{2,3}|\d{3,4}\s*[×x]\s*\d{3,4}/.test(n))n+=' '+Math.round(t.w*100)+'/'+Math.round(t.h*100);return n}
function artOf(t,kind){const x=t.x||{},T=String(t.id).startsWith('FT_')&&C.ftypen?C.ftypen.typ(String(t.id).slice(3)):null,nm=String(t.name||'');
 if(kind==='fenster'){if(t.id==='HS300'||x.oa==='s'||(T&&T.art==='hs')||/hebe|schiebe/i.test(nm))return'Hebeschiebe';if(x.oa==='fest'||(T&&T.oa==='fest')||/fest/i.test(nm))return'Festverglasung';
  if((t.sill||0)<.05&&t.h>=1.9)return'Fenstertüren';return'Fenster'}
 if(x.art==='schiebe')return'Schiebetüren';if(x.art==='durchbruch'||x.art==='nische')return'Durchbrüche und Nischen';if(/haus/i.test(nm))return'Haustüren';return'Drehtüren'}
function anzahl(t,kind,art){const M=C.M;if(!M)return 0;const all=(M.store&&M.store.open)||M.open||[];let n=0;
 for(const o of all){if(o.kind!==kind||Math.abs(o.w-t.w)>.006||Math.abs(o.h-t.h)>.006)continue;if(kind==='fenster'&&Math.abs((o.sill||0)-(t.sill||0))>.006)continue;
  const L=kind==='fenster'?C.FTPL:C.TTPL,ot=L.find(q=>q.id===o.tpl)||{id:o.tpl,name:'',w:o.w,h:o.h,sill:o.sill,x:{oa:o.oa,art:o.art}};if(artOf(ot,kind)!==art)continue;n++}return n}
function ftListe(kind){const body=gal.querySelector('.lsgb');if(!body)return;const L=kind==='fenster'?C.FTPL:C.TTPL;
 const secs=[...body.querySelectorAll('h5')];const keep=[],reorder=[];
 for(const h of secs){const grid=h.nextElementSibling;if(!grid)continue;const txt=h.textContent;
  if(/^(Typen|Vorlagen|Türen und Durchbrüche)/.test(txt))for(const b of grid.querySelectorAll('.lsgi')){const nm=(b.querySelector('span')||{}).textContent||'';const t=L.find(q=>String(q.name).replace(/^FE /,'FE ')===nm);reorder.push({b,t,edit:!!b.querySelector('.lsed')})}
  else keep.push(h,grid)}
 const groups=new Map();
 for(const r of reorder){if(!r.t){continue}const art=artOf(r.t,kind),key=art+'|'+((r.t.x||{}).sk||'')+'|'+Math.round(r.t.w*100)+'|'+Math.round(r.t.h*100)+'|'+Math.round((r.t.sill||0)*100);
  if(!groups.has(art))groups.set(art,new Map());const G=groups.get(art);const cur=G.get(key);
  if(!cur){G.set(key,{...r,art,namen:[r.t.name]});continue}cur.namen.push(r.t.name);
  // einstellbarer Typ geht vor; der andere wird Suchbegriff
  if(r.edit&&!cur.edit){r.b.dataset.mbkw=(cur.b.dataset.mbkw||'');cur.b.remove();G.set(key,{...r,art,namen:cur.namen})}else r.b.remove()}
 const ORD=kind==='fenster'?['Fenster','Fenstertüren','Hebeschiebe','Festverglasung']:['Drehtüren','Haustüren','Schiebetüren','Durchbrüche und Nischen'];
 const frag=document.createDocumentFragment();
 for(const art of [...ORD,...[...groups.keys()].filter(a=>!ORD.includes(a))]){const G=groups.get(art);if(!G||!G.size)continue;
  const h=document.createElement('h5');h.textContent=art;const grid=document.createElement('div');grid.className='lsgg';
  for(const g of G.values()){const b=g.b,sp=b.querySelector('span'),nr=g.namen.find(x=>!isRevit(x)),nm=nr||lesbar(g.t,kind);if(sp)sp.textContent=nm;
   b.dataset.mbkw=[...new Set(g.namen)].join(' ')+' '+art+' '+Math.round(g.t.w*100)+'/'+Math.round(g.t.h*100);b.title=nm+([...new Set(g.namen)].some(isRevit)?' – Revit: '+[...new Set(g.namen)].filter(isRevit).join(', '):'')+(g.edit?' – Doppelklick: Typ einstellen':'');
   const n=anzahl(g.t,kind,art),sm=b.querySelector('small');if(n){const s=sm||b.appendChild(document.createElement('small'));s.textContent=(sm?sm.textContent.replace(/ · \d+× im Projekt$/,'')+' · ':'')+n+'× im Projekt'}
   grid.appendChild(b)}
  frag.appendChild(h);frag.appendChild(grid)}
 body.innerHTML='';body.appendChild(frag);for(const x of keep)body.appendChild(x)}
// Suchfeld
function suchAnwenden(){const inp=gal.querySelector('.mbsuch input');if(!inp)return;const q=inp.value.trim(),body=gal.querySelector('.lsgb');if(!body)return;let n=0;
 for(const b of body.querySelectorAll('.lsgi')){const t=(b.title||'')+' '+b.textContent+' '+(b.dataset.mbkw||'')+' '+(b.dataset.mbsec||'');const ok=!q||treffer(t,q);b.style.display=ok?'':'none';if(ok)n++}
 for(const h of body.querySelectorAll('h5')){const g=h.nextElementSibling;const any=g&&[...g.querySelectorAll('.lsgi')].some(b=>b.style.display!=='none');h.style.display=any?'':'none';if(g)g.style.display=any?'':'none'}
 let le=body.querySelector('.mbleer');if(!n&&q){if(!le){le=document.createElement('div');le.className='mbleer';body.appendChild(le)}le.textContent='Nichts gefunden für «'+q+'». Anders schreiben, z. B. «Spüle», «Sofa», «Fenster 120».'}else if(le)le.remove();
 const c=gal.querySelector('.mbsuch small');if(c)c.textContent=q?n+' Treffer · Enter = erster':'Enter = erster Treffer'}
// erster Treffer: Name enthält das Getippte direkt vor Treffer über Synonyme
function erster(q){const L=[...gal.querySelectorAll('.lsgb .lsgi')].filter(x=>x.style.display!=='none');const nq=norm(q).trim();if(!nq||!L.length)return L[0];
 const ws=nq.split(/\s+/),am=(t,w)=>new RegExp('(^|[^a-z0-9])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(t);
 const sc=b=>{const t=norm((b.querySelector('span')||{}).textContent);return ws.every(w=>am(t,w))?3:t.includes(nq)?2:1};
 let best=L[0],bs=0;for(const b of L){const s=sc(b);if(s>bs){bs=s;best=b}}return best}
function galPrep(){if(!gal.classList.contains('on')||gal.querySelector('.mbsuch'))return;const hd=gal.querySelector('.lsgh');if(!hd)return;const ttl=(hd.querySelector('b')||{}).textContent||'';
 if(ttl==='Fenster')ftListe('fenster');else if(ttl==='Tür')ftListe('tuer');
 for(const h of gal.querySelectorAll('.lsgb h5')){const g=h.nextElementSibling;if(g)for(const b of g.querySelectorAll('.lsgi')){b.dataset.mbsec=h.textContent;if(ttl==='Symbol'){const nm=(b.querySelector('span')||{}).textContent||'';b.dataset.mbkw=((b.dataset.mbkw||'')+' '+kwSym(nm)).trim()}}}
 const d=document.createElement('div');d.className='mbsuch';d.innerHTML=`<input type="search" placeholder="${ttl==='Symbol'?'z. B. Kochherd, Sofa':ttl==='Fenster'?'z. B. 120, Hebeschiebe':'Suchen …'}" aria-label="${esc(ttl)} suchen" autocomplete="off"><small>Enter = erster Treffer</small>`;
 hd.after(d);const inp=d.querySelector('input');
 inp.addEventListener('input',suchAnwenden);
 inp.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();const b=erster(inp.value);if(b){b.click()}else C.say('Kein Treffer.')}
  else if(ev.key==='ArrowDown'){ev.preventDefault();const b=[...gal.querySelectorAll('.lsgb .lsgi')].find(x=>x.style.display!=='none');if(b)b.focus()}});
 setTimeout(()=>{try{inp.focus({preventScroll:true})}catch(e){}},0)}
if(gal){new MutationObserver(()=>{if(gal.classList.contains('on'))galPrep()}).observe(gal,{childList:true,attributes:true,attributeFilter:['class']})}
