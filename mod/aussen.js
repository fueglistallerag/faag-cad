// mod:aussen – Bibliothek Umgebung und Lift (Christian 23.12.2026: «Die Bibliothek sollte noch etwas wachsen»).
// 1. Umgebung: Bäume, Strauch, Hecke, Stützmauer, Winkelplatten, Blockstufen, Zaun, Sichtschutz, Containerplatz, Spielfläche und Geräte, Bank,
//    Wärmepumpe aussen, Pool, Pergola, Carport, Velounterstand. Eine Form je Objekt (koerper) für 3D, Fassade und Schnitt, dazu die Draufsicht.
// 2. Längs (Hecke, Zaun, Mauern …): im Plan ziehen = Anfang bis Ende, danach an beiden Enden ein Griff. Flächen (Pool, Pergola …) übers Eck ziehen.
//    Klick ohne Ziehen setzt die Vorgabegrösse. Höhe, Stufen und Anzahl rechts.
// 3. Alles im Freien steht auf dem Terrain, unabhängig vom Geschoss; auf dem Gebäude (Terrasse) auf dem Boden des Geschosses.
//    Hecke und Zaun folgen dem Gelände, Mauern haben eine waagrechte Krone: Höhe ab tiefstem Terrain. Fundamente zeichnet das CAD nicht.
// 4. Lift: Schacht (Lichtmass) mit Kabine 1.10 × 1.40 (SIA 500), erscheint in allen Geschossen von/bis und spart die Decken dazwischen aus.
//    Hersteller, Grube und Schachtkopf: mod/lift.js.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,SYM=Z.SYM,THREE=C.THREE;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const DEG=Math.PI/180,r5=v=>Math.round(v*1e5)/1e5,fm=v=>(Math.round(v*100)/100).toFixed(2);
const R=(x,y,w,h,thin,rr)=>['r',x,y,w,h,thin,rr||0],L=(p,zu,thin)=>['l',p,zu,thin],K=(x,y,r,thin)=>['c',x,y,r,thin],T=(x,y,s,mm)=>['t',x,y,s,C.pm(mm||2),0,mm||2],F=p=>['f',p];
const teile=(l,s)=>{const n=Math.max(1,Math.round(l/s));return Array.from({length:n},(_,i)=>[l*i/n,l*(i+1)/n])};
// Körper: Prisma {p:[[x,y]…], z0, z1, c: Farbe 3D, m: Material im Schnitt, ug: nur im Schnitt (unter Terrain), f: Füllung Ansicht}; ze: Oberkante in der Ansicht (Stamm bis zur Krone); Krone {k:[x,y,z,r,rz], c}, Kegel {s:[x,y,z0,z1,r], c}
const Q=(x0,y0,x1,y1,z0,z1,c,o)=>Object.assign({p:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1,c},o);
const rund=(x,y,r,z0,z1,c,o)=>Object.assign({p:Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6)]),z0,z1,c},o);
const GR=0x6f8f4e,GD=0x4f6f45,ST=0x7a5c42,BE=0xb9bab6,HO=0xb58a5c,ME=0x5a6066,WS=0x7fb9d6,HG=0xe4e6e6;

/* ================= Draufsicht Pflanzen ================= */
// Krone mit Bögen (Laub), Zacken (Nadel)
function wolke(r,n,tief){const o=[];for(let i=0;i<n;i++)for(let j=0;j<5;j++){const t=(i+j/5)/n*2*Math.PI,q=r*(1-tief+tief*Math.sin(Math.PI*j/5));o.push([r+q*Math.cos(t),r+q*Math.sin(t)])}return o}
const stern=(r,n)=>Array.from({length:2*n},(_,i)=>{const t=i/n*Math.PI,q=i%2?r*.78:r;return[r+q*Math.cos(t),r+q*Math.sin(t)]});
const laub=w=>[L(wolke(w/2,Math.max(7,Math.round(w*3)),.09),1,0),K(w/2,w/2,Math.min(.2,w*.04),0)];
const heckeZ=(w,d)=>{const n=Math.max(2,Math.round(w/.6)),o=[],b=Math.min(.09,d*.15),bo=(x,s)=>{for(let j=0;j<5;j++)o.push([x+s*w/n*j/5,(s>0?b:d-b)-s*b*Math.sin(Math.PI*j/5)])};
 for(let i=0;i<n;i++)bo(i*w/n,1);o.push([w,b]);for(let i=0;i<n;i++)bo(w-i*w/n,-1);o.push([0,d-b]);return[L(o,1,0)]};

/* ================= Katalog ================= */
// lin: Länge ziehen; fl: Fläche übers Eck ziehen; rh: Reihe mit Mass je Stück; h: [Vorgabe, min, max] Höhe; bau: Bauwerk (Situation rot, wenn neu)
const baum=(x,y,w,h,g)=>{const s=Math.max(.6,Math.min(h*.3,2.2)),a=(h-s)/2;return[rund(x,y,Math.min(.2,w*.04),g,g+s+a*.4,ST,{ze:g+s}),{k:[x,y,g+s+a,w/2,a],c:GR}]};
const pfosten=(P,s,z1,c,t)=>P.map(([x,y])=>Q(x-s/2,y-s/2,x+s/2,y+s/2,t(x,y),z1,c));
const tief=(w,d,t)=>{let m=1e9;for(const [x] of [[0]].concat(teile(w,1).map(q=>[q[1]])))for(const y of [-.2,d+.2])m=Math.min(m,t(x,y));return m};
const mauerK=(w,d,h,t)=>{const z=tief(w,d,t);return Q(0,0,w,d,z,z+h,BE,{m:'beton'})};
const dach=(w,d,h,t,o)=>{const s=.12,z=t(w/2,d/2)+h,x=[s,w-s],ny=Math.max(2,Math.ceil(d/3.2)+1),P=[];for(let i=0;i<ny;i++)for(const u of x)if(!o.wand||i)P.push([u,s+(d-2*s)*i/(ny-1)]);
 const K1=pfosten(P,s,z-.2,HO,t);if(o.wand)K1.push(Q(0,0,w,.06,t(w/2,0),z-.2,HO,{m:'holz'}));K1.push(Q(0,0,w,d,z-.2,z,0xd9dadb,{m:'holz'}));return K1};
const dachZ=(w,d,txt,wand)=>{const s=.12,o=[R(0,0,w,d,2)],ny=Math.max(2,Math.ceil(d/3.2)+1);if(wand)o.push(R(0,0,w,.06,0));for(let i=wand?1:0;i<ny;i++)for(const x of [s/2,w-1.5*s])o.push(R(x,s/2+(d-2*s)*i/(ny-1),s,s,0));o.push(T(w/2,d/2,txt));return o};
const AU={
 baum_laub:{n:'Laubbaum',kw:'baum pflanze garten',w:5,quad:1,h:[8,2,30],wl:'Kronen-Ø',dr:laub,ko:(w,d,h,t)=>baum(w/2,w/2,w,h,t(w/2,w/2))},
 baum_klein:{n:'Kleinbaum, Obstbaum',kw:'baum pflanze garten obst',w:3,quad:1,h:[4,1.5,10],wl:'Kronen-Ø',dr:laub,ko:(w,d,h,t)=>baum(w/2,w/2,w,h,t(w/2,w/2))},
 baum_nadel:{n:'Nadelbaum',kw:'baum tanne fichte pflanze garten',w:4,quad:1,h:[10,2,35],wl:'Kronen-Ø',dr:w=>[L(stern(w/2,Math.max(9,Math.round(w*3.5))),1,0),K(w/2,w/2,Math.min(.2,w*.04),0)],
  ko:(w,d,h,t)=>{const g=t(w/2,w/2);return[rund(w/2,w/2,Math.min(.2,w*.04),g,g+h*.2,ST,{ze:g+h*.12}),{s:[w/2,w/2,g+h*.12,g+h,w/2],c:GD}]}},
 strauch:{n:'Strauch',kw:'busch pflanze garten',w:1.5,quad:1,h:[1.5,.3,5],wl:'Durchmesser',dr:w=>[L(wolke(w/2,7,.14),1,0)],ko:(w,d,h,t)=>[{k:[w/2,w/2,t(w/2,w/2)+h/2,w/2,h/2],c:GR}]},
 hecke:{n:'Hecke',kw:'pflanze garten thuja buchs hainbuche',w:4,d:.8,vd:1,lin:1,h:[1.8,.3,6],dr:heckeZ,ko:(w,d,h,t)=>teile(w,1).map(([a,b])=>{const g=t((a+b)/2,d/2);return Q(a,0,b,d,g,g+h,GR,{f:'#eef3e6'})})},
 stuetzmauer:{n:'Stützmauer Beton',kw:'mauer hang terrain gartenmauer',w:4,d:.25,vd:1,lin:1,bau:1,h:[1,.2,6],dr:(w,d)=>[R(0,0,w,d,0)],ko:(w,d,h,t)=>[mauerK(w,d,h,t)]},
 winkelplatten:{n:'Winkelplatten',kw:'mauer hang terrain stützmauer l-steine',w:4,d:.12,lin:1,rast:1,bau:1,h:[1,.4,3],dr:(w,d)=>[R(0,0,w,d,0),...teile(w,1).slice(1).map(([a])=>L([[a,0],[a,d]],0,1))],ko:(w,d,h,t)=>[mauerK(w,d,h,t)]},
 blockstufen:{n:'Blockstufen',kw:'treppe garten aussentreppe stein',w:1.2,vw:1,st:1,nn:['Stufen',5,1,30],bau:1,dr:(w,d,n)=>{const y=i=>d*i/n,o=[R(0,0,w,d,0)];for(let i=1;i<n;i++)o.push(L([[0,y(i)],[w,y(i)]],0,0));
   o.push(L([[w/2,d-.08],[w/2,.12]],0,1),L([[w/2-.09,.27],[w/2,.12],[w/2+.09,.27]],0,1));return o},
  ko:(w,d,h,t,n)=>{const g=t(w/2,d);return Array.from({length:n},(_,i)=>Q(0,d-(i+1)*.35,w,d-i*.35,i?g+(i-1)*.16:g,g+(i+1)*.16,BE,{m:'beton'}))}},
 zaun:{n:'Gartenzaun',kw:'maschendraht gitter einfriedung hag',w:5,d:.06,lin:1,bau:1,h:[1.2,.4,3],dr:(w,d)=>{const o=[L([[0,d/2],[w,d/2]],0,0)];for(const [a,b] of teile(w,1.25)){const m=(a+b)/2;o.push(L([[m-.07,d/2-.07],[m+.07,d/2+.07]],0,1),L([[m-.07,d/2+.07],[m+.07,d/2-.07]],0,1))}return o},
  ko:(w,d,h,t)=>{const o=[],m=d/2,P=x=>Q(x,m-.025,x+.05,m+.025,t(x,m),t(x,m)+h,ME);for(const [a,b] of teile(w,2.5)){const g=t((a+b)/2,m);o.push(P(a));for(const z of [.08,.36,.64,.92])o.push(Q(a+.05,m-.01,b,m+.01,g+h*z,g+h*z+.025,ME));for(const [x] of teile(b-a,.25).slice(1))o.push(Q(a+x,m-.006,a+x+.012,m+.006,g+h*.08,g+h*.94,ME))}o.push(P(w-.05));return o}},
 sichtschutz:{n:'Sichtschutzwand Holz',kw:'wand garten zaun terrasse',w:3.6,d:.09,lin:1,bau:1,h:[1.8,.6,3],dr:(w,d)=>{const o=[R(0,d/2-.02,w,.04,0)];for(const x of [0,...teile(w-.09,1.8).map(q=>q[1])])o.push(F([[x,0],[x+.09,0],[x+.09,d],[x,d]]));return o},
  ko:(w,d,h,t)=>{const o=[Q(0,0,.09,d,t(0,d/2),t(0,d/2)+h,ME)];for(const [a,b] of teile(w-.09,1.8)){const g=t((a+b)/2,d/2);o.push(Q(a+.09,d/2-.02,b,d/2+.02,g+.05,g+h,HO,{m:'holz'}),Q(b,0,b+.09,d,t(b,d/2),t(b,d/2)+h,ME))}return o}},
 container:{n:'Containerplatz 800 l',kw:'kehricht abfall entsorgung grüngut',d:1,rh:1.7,lin:1,nn:['Container',2,1,20],dr:(w,d,n)=>{const o=[R(0,0,w,d,2)];for(let i=0;i<n;i++){const x=1.7*i+.17;o.push(R(x,.1,1.36,.78,0,.04),L([[x,.22],[x+1.36,.22]],0,1))}return o},
  ko:(w,d,h,t,n)=>Array.from({length:n},(_,i)=>{const x=1.7*i+.17,g=t(x+.68,.5);return[Q(x,.1,x+1.36,.88,g+.12,g+1.3,0x5d6a63),Q(x-.02,.08,x+1.38,.9,g+1.3,g+1.4,0x4a554f)]}).flat(),
  info:'Standplatz 1.70 × 1.00 m je Container 770/800 l, dazu kommt der Manövrierraum (Merkblatt Container Dimensionierung, 4 Admin).'},
 spielflaeche:{n:'Spielplatz, Spielfläche',kw:'spielplatz kinder aufenthalt',w:8,d:6,vd:1,fl:1,dr:(w,d)=>[R(0,0,w,d,2),T(w/2,d/2-C.pm(1.4),'Spielplatz'),T(w/2,d/2+C.pm(1.4),fm(w*d)+' m²')],ko:()=>[]},
 sandkasten:{n:'Sandkasten',kw:'spielplatz kinder',w:2,d:2,vd:1,fl:1,dr:(w,d)=>[R(0,0,w,d,0),R(.12,.12,w-.24,d-.24,1)],ko:(w,d,h,t)=>{const g=t(w/2,d/2),b=.12;return[Q(0,0,w,b,g,g+.3,HO),Q(0,d-b,w,d,g,g+.3,HO),Q(0,b,b,d-b,g,g+.3,HO),Q(w-b,b,w,d-b,g,g+.3,HO),Q(b,b,w-b,d-b,g,g+.15,0xe3d3a4)]}},
 schaukel:{n:'Schaukel, 2 Plätze',kw:'spielplatz kinder gigampfi',w:3.4,d:1.8,dr:(w,d)=>[L([[.1,d/2],[w-.1,d/2]],0,0),L([[0,0],[.1,d/2],[0,d]],0,0),L([[w,0],[w-.1,d/2],[w,d]],0,0),R(w*.32-.22,d/2-.1,.44,.2,1),R(w*.68-.22,d/2-.1,.44,.2,1)],
  ko:(w,d,h,t)=>{const g=t(w/2,d/2),m=d/2,o=[Q(.05,m-.05,w-.05,m+.05,g+2.1,g+2.2,HO)];for(const x of [.05,w-.15])for(const [a,b] of [[0,m],[d,m]])for(let i=0;i<6;i++){const y=a+(b-a)*(i+.5)/6;o.push(Q(x,y-.09,x+.1,y+.09,g+2.1*i/6,g+2.1*(i+1)/6,HO))}
   for(const x of [w*.32,w*.68]){o.push(Q(x-.22,m-.1,x+.22,m+.1,g+.42,g+.46,ME));for(const s of [-.2,.2])o.push(Q(x+s-.01,m-.01,x+s+.01,m+.01,g+.46,g+2.1,ME))}return o}},
 rutsche:{n:'Rutschbahn',kw:'spielplatz kinder',w:.6,d:3.2,dr:(w,d)=>[R(0,0,w,.9,0),R(.08,.9,w-.16,d-.9,0),L([[w/2,1.1],[w/2,d-.2]],0,1),...[.15,.3,.45].map(y=>L([[.05,y],[w-.05,y]],0,1))],
  ko:(w,d,h,t)=>{const g=t(w/2,d/2),o=[Q(0,.5,w,.9,g+1.4,g+1.5,HO)];for(const x of [0,w-.08])o.push(Q(x,.82,x+.08,.9,g,g+2.1,HO),Q(x,.5,x+.08,.58,g,g+2.1,HO));for(let i=1;i<6;i++)o.push(Q(.08,.08*i,w-.08,.08*i+.1,g+.25*i-.04,g+.25*i,HO));for(let i=0;i<12;i++){const y=.9+(d-.9)*i/12;o.push(Q(.08,y,w-.08,y+(d-.9)/12,g+Math.max(.2,1.4-1.35*i/11)-.05,g+Math.max(.2,1.4-1.35*i/11)+.06,0xc7ccd0))}return o}},
 bank:{n:'Sitzbank',kw:'garten sitzen aufenthalt',w:1.8,d:.6,vw:1,dr:(w,d)=>[R(0,.12,w,d-.12,0),R(0,0,w,.08,0),...[.28,.44].map(y=>L([[0,y],[w,y]],0,1))],ko:(w,d,h,t)=>{const g=t(w/2,d/2);return[Q(0,.12,w,d,g+.4,g+.45,HO),Q(0,0,w,.05,g+.5,g+.85,HO),...[.15,w-.21].map(x=>Q(x,0,x+.06,d-.05,g,g+.4,ME)),...[.15,w-.21].map(x=>Q(x,.05,x+.06,.1,g+.4,g+.8,ME))]}},
 wp_aussen:{n:'Wärmepumpe aussen',kw:'wp luft wasser aussengerät heizung',w:1.2,d:.8,vw:1,vd:1,bau:1,h:[1.2,.4,2.5],dr:(w,d)=>[R(0,0,w,d,0),K(w/2,d/2,Math.min(w,d)*.38,1),T(w/2,d/2,'WP')],
  ko:(w,d,h,t)=>{const g=t(w/2,d/2);return[Q(-.1,-.1,w+.1,d+.1,g,g+.1,BE,{m:'beton'}),Q(0,0,w,d,g+.1,g+.1+h,HG),rund(w/2,d/2,Math.min(w,d)*.38,g+.1+h,g+.13+h,ME)]},info:'Grösse nach dem gewählten Gerät eintippen. Den Lärmschutznachweis (Cercle Bruit) ersetzt das Objekt nicht.'},
 pool:{n:'Pool, Schwimmbecken',kw:'schwimmbad becken wasser',w:8,d:4,vd:1,fl:1,bau:1,h:[1.5,.4,3],hl:'Tiefe',dr:(w,d)=>[R(0,0,w,d,0),R(.25,.25,w-.5,d-.5,1),T(w/2,d/2,'Pool')],
  ko:(w,d,h,t)=>{const E=[[0,0],[w,0],[w,d],[0,d],[w/2,d/2]].map(q=>t(...q)),lo=Math.min(...E),z=Math.max(...E)+.04,b=.25,o=[],ug={m:'beton',ug:1};
   for(const q of [[0,0,w,b],[0,d-b,w,d],[0,b,b,d-b],[w-b,b,w,d-b]])o.push(Q(...q,lo,z,BE,{ueber:1}),Q(...q,z-h-.2,z,BE,ug));
   o.push(Q(b,b,w-b,d-b,z-h-.2,z-h,BE,ug),Q(b,b,w-b,d-b,z-.1,z,WS,{ug:1,f:'#fff'}),Q(b,b,w-b,d-b,z-h,z-.1,WS,{ug:1,f:'#d6e8f5'}),Q(b,b,w-b,d-b,lo,z-.02,WS,{nur3:1}));return o},info:'Aussenmass mit 25 cm Beckenrand. Tiefe = Beckenboden bis Beckenrand.'},
 pergola:{n:'Pergola',kw:'garten sitzplatz überdachung laube',w:4,d:3,vd:1,fl:1,bau:1,h:[2.5,2,4],dr:(w,d)=>{const s=.12,o=[R(0,0,w,d,2),T(w/2,d/2,'Pergola')];for(const x of [0,w-s])for(const y of [0,d-s])o.push(R(x,y,s,s,0));for(const [a] of teile(w,.6).slice(1))o.push(L([[a,0],[a,d]],0,2));return o},
  ko:(w,d,h,t)=>{const s=.12,z=t(w/2,d/2)+h,e=s/2;return[...pfosten([[e,e],[w-e,e],[e,d-e],[w-e,d-e]],s,z-.32,HO,t),Q(0,0,w,s,z-.32,z-.14,HO,{m:'holz'}),Q(0,d-s,w,d,z-.32,z-.14,HO,{m:'holz'}),...[0,...teile(w-.08,.6).map(q=>q[1])].map(x=>Q(x,0,x+.08,d,z-.14,z,HO,{m:'holz'}))]}},
 carport:{n:'Carport',kw:'auto garage unterstand parkplatz dach',w:3,d:5.5,vd:1,fl:1,bau:1,dachS:1,h:[2.6,2.1,4],dr:(w,d)=>dachZ(w,d,'Carport'),ko:(w,d,h,t)=>dach(w,d,h,t,{})},
 velounterstand:{n:'Velounterstand',kw:'velo fahrrad unterstand dach',w:4,d:2.2,vd:1,fl:1,bau:1,dachS:1,h:[2.4,2,3.5],dr:(w,d)=>dachZ(w,d,'Velounterstand',1),ko:(w,d,h,t)=>dach(w,d,h,t,{wand:1}),info:'Die Veloplätze zählt der Veloabstellplatz: diesen zusätzlich darunter setzen.'},
 lift:{g:'Haustechnik',g2:[],n:'Lift',kw:'aufzug lift schacht hindernisfrei',w:1.6,d:1.75,vw:1,vd:1,innen:1,mirr:1,dr:liftZ,ko:(w,d,h,t,n,e)=>{const [x,y,b,l]=kabine(w,d,e),z=t(0,0);return[Q(x,y,x+b,y+l,z,z+.08,ME),Q(x,y,x+.03,y+l,z+.08,z+2.2,HG),Q(x+b-.03,y,x+b,y+l,z+.08,z+2.2,HG),...(e&&e.zw?[]:[Q(x+.03,y,x+b-.03,y+.03,z+.08,z+2.2,HG)]),Q(x,y,x+b,y+l,z+2.2,z+2.28,ME),...tueren(w,d,e),...ueberfahrt(w,d,e)]},
  info:'Schacht = Lichtmass. Wände, Türöffnungen, Grube und Schachtkopf gehören dazu und passen sich an.'}
};
// Kabine im Schacht: Türseite vorne, seitlich Platz für das Gegengewicht
function kabine(w,d,e){const b=+(e&&e.kb)||1.1,l=+(e&&e.kt)||1.4;return[Math.max(.02,w-b-.1),Math.max(.02,e&&e.zw?(d-l)/2:d-l-.12),b,l]}
function liftZ(w,d,n,e){const [x,y,b,l]=kabine(w,d,e),t=e&&e.tb||Math.min(.9,b-.1),m=x+b/2,o=[R(0,0,w,d,0),R(x,y,b,l,0),L([[x,y],[x+b,y+l]],0,1),L([[x+b,y],[x,y+l]],0,1)];for(const q of tuerblatt(w,d,e).concat(kabTuer(w,d,e)))o.push(R(q[0],q[1],q[2]-q[0],q[3]-q[1],1));
 if(x>.3)o.push(R(.08,y+l/2-.45,.14,.9,1));return o}
const au=e=>e&&AU[e.s],HV=e=>{const a=au(e);return a&&a.h?+e.h||a.h[0]:0},NN=e=>{const a=AU[e.s];return a.nn?Math.max(1,Math.round(+e.n||a.nn[1])):0};
const alle=()=>(C.M.symb||[]).filter(e=>au(e)&&e.p&&!e.weg);
// Liftüberfahrt über der obersten Decke (mod/lift.js fahrt); im 3D-Geschossschnitt weggelassen
// Schachttüre je Geschoss und Kabinentüre: zweiteilige Teleskoptüre, geschlossen gezeichnet (y ab Schachtkante, Blätter 2.5 cm)
const TUER=[[.005,.03,0],[.032,.057,1]],tvor=e=>{const m=e&&C.lift&&C.lift.MOD[e.lm];return m&&m.tv||0};
function tuerblatt(w,d,e){const [x,,b]=kabine(w,d,e),t=e&&e.tb||Math.min(.9,b-.1),m=x+b/2,v=tvor(e),o=[],seite=(y,s)=>{for(const [a,c,i] of TUER){const p=y-s*a,q=y-s*c;o.push([m-t/2+(i?t/2-.01:0),Math.min(p,q),m+(i?t/2:.01),Math.max(p,q)])}};
 seite(d+v,1);if(e&&e.zw)seite(-v,-1);return o}
const kabTuer=(w,d,e)=>{const [x,,b]=kabine(w,d,e),t=e&&e.tb||Math.min(.9,b-.1),m=x+b/2,o=[];for(const [a,c,i] of TUER)for(const s of e&&e.zw?[1,-1]:[1]){const p=s>0?d-.058-c:.058+a;o.push([m-t/2+(i?t/2-.01:0),p,m+(i?t/2:.01),p+c-a])}return o};
function tueren(w,d,e){if(!e||!e.id||!C.liftschacht)return[];const [a,b]=spanne(e),V=C.M.levels,zu=C.viewMode==='d3'&&C.cutTop?V.findIndex(l=>l.id===C.M.cur):1e9,P=tuerblatt(w,d,e),o=[];
 for(let k=a;k<=b&&k<=zu;k++)for(const q of P)o.push(Q(...q,V[k].z+.005,V[k].z+2,ME,{m:'frame'}));return o}
function ueberfahrt(w,d,e){const k=e&&e.id&&C.lift&&C.lift.kopf(e);if(!k||C.viewMode==='d3'&&C.cutTop)return[];const [a,b,c,f]=k.t,o={m:'beton'},q=(x0,y0,x1,y1,z0,z1)=>Q(x0,y0,x1,y1,z0,z1,BE,o);
 return[q(-f,d,w+b,d+a,k.uk,k.ok),q(w,0,w+b,d,k.uk,k.ok),q(-f,-c,w+b,0,k.uk,k.ok),q(-f,0,0,d,k.uk,k.ok),q(-f,-c,w+b,d+a,k.ok,k.ob),
  // Dämmung und Abdichtung wie das Flachdach: jede Schicht steht auf ihrer eigenen Lage und deckt die Überfahrt oben ab
  ...k.ly.flatMap(({mat,t,o:v})=>{const z0=k.sd+v+t,z1=k.ob+v,g=mat==='abd'?0x333333:HG,s=(x0,y0,x1,y1,za,zb)=>zb>za?[Q(x0,y0,x1,y1,za,zb,g,{m:mat})]:[],L=-f-v,Rr=w+b+v,U=-c-v,O=d+a+v;
   return[...s(L-t,O,Rr+t,O+t,z0,z1),...s(Rr,U,Rr+t,O,z0,z1),...s(L-t,U-t,Rr+t,U,z0,z1),...s(L-t,U,L,O,z0,z1),...s(L-t,U-t,Rr+t,O+t,z1,z1+t)]})]}
const RB=(A,e)=>+(e&&e.rb)||A.rh,RD=(A,e)=>A.vd&&+(e&&e.d)||A.d;// Reihe: Mass je Stück, Tiefe
const maxN=(e,a)=>{const n=NN(e);return a.rh?[n*RB(a,e),RD(a,e)]:a.st?[+e.w||a.w,n*.35]:null};
// Einträge in die Bibliothek nehmen: jede Gruppe hinter ihren schon vorhandenen Objekten, vorne = Name eines Objekts, das zuoberst in die Gruppe kommt
function dazu(T,vorne){const alt=Object.entries(SYM);for(const [k,a] of Object.entries(T)){a.k=k;AU[k]=a;const g=a.g||'Umgebung';
 const S={g,n:a.n,kw:a.kw,w:a.w||a.rh*a.nn[1],d:a.d||a.w,sy:a.mirr?0:1,vw:a.vw||a.quad||a.fl||(a.lin&&!a.rh)?1:0,vd:a.vd||0,wl:a.wl||(a.lin?'Länge':0),mx:60,/* sw = nie rot im Umbau (Personen, Deko, Gartenmöbel) */wand:a.wand?1:0,einbau:a.einbau?1:0,fb:a.fb||a.sw||0,ic:a.ic||'',
  draw:(w,d,e)=>a.dr(w,d,a.nn?NN(Object.assign({},e,{s:k})):0,e)};if(a.quad)S.size=e=>{const w=+(e&&e.w)||a.w;return[w,w]};if(a.nn)S.size=e=>maxN(Object.assign({},e,{s:k}),a);
 const G=alt.map(x=>x[1].g),i=k===vorne?G.indexOf(g):G.lastIndexOf(g)+1||-1;alt.splice(i<0?alt.length:i,0,[k,S])}
 for(const k of Object.keys(SYM))delete SYM[k];for(const [k,v] of alt)SYM[k]=v}
dazu(Object.assign({},AU),'lift');

/* ================= Höhe des Bodens ================= */
function terr(p){const G=C.GEL;if(!G)return null;const t=G.G().tp||{},k=['neu','gew','urs'].find(k=>(t[k]||[]).length);if(!k)return -.22;const h=G.hAt(k,p);return h==null||!isFinite(h)?null:h-G.G().ref}
function aufHaus(q){try{return !!(C.GEL&&C.GEL.imHaus&&C.GEL.imHaus(q))}catch(x){return false}}/* 24.12.2026: Garage ohne Raum ist ein Loch im Umriss, zählt aber zum Haus */
// Deko steht auf dem Möbel darunter: Oberkante der Tischplatte, Abdeckung oder des Sideboards
const PLATTE={tisch4:.76,tisch6:.76,tisch_e:.76,tisch_r:.76,sideboard:.8,kueche:.9,spuele:.9,herd:.9,tvm:.5};
function auflage(e){const q=e.p;let h=0;for(const m of C.M.symb||[]){if(m===e||m.lv!==e.lv||m.ab||!m.p)continue;const z=au(m)?AU[m.s].platte:PLATTE[m.s];if(!z||z<=h)continue;let P=Z.geoS(m).box;if(m.s==='tisch4'||m.s==='tisch6'){const [w,d]=Z.symSize(m),X=Z.symXf(m);P=[[0,.42],[w,.42],[w,d-.42],[0,d-.42]].map(X)}
 let inn=true,vz=0;for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],c=(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);if(Math.abs(c)<1e-9)continue;if(vz&&Math.sign(c)!==vz)inn=false;vz=Math.sign(c)}if(inn)h=z}return h}
function boden(e){const lv=C.M.levels.find(l=>l.id===e.lv),z=lv?lv.z:0,X=Z.symXf(e),[w,d]=Z.symSize(e);if(AU[e.s].auf){const h=e.hz!=null?+e.hz:auflage(e);if(h>0||aufHaus(X([w/2,d/2])))return()=>z+h}if(AU[e.s].innen||aufHaus(X([w/2,d/2])))return()=>z;return(x,y)=>{const h=terr(X([x,y]));return h==null?z:h}}
const koerper=e=>{const [w,d]=Z.symSize(e);return AU[e.s].ko(w,d,HV(e),boden(e),NN(e),e)};

/* ================= Lift: Geschosse, Decken ================= */
const li=id=>C.M.levels.findIndex(l=>l.id===id);
function spanne(e){const a=li(e.lv);let b=e.lv1?li(e.lv1):-1;if(b<0){b=a;C.M.levels.forEach((l,i)=>{if(i>a&&C.M.walls.some(w=>w.lv===l.id))b=i})}return[Math.min(a,b),Math.max(a,b)]}
const lifte=()=>alle().filter(e=>e.s==='lift'&&!e.ab);
H.holes.push(id=>{const k=li(id),o=[];for(const e of lifte()){const [a,b]=spanne(e);if(k<a||k>=b)continue;const P=Z.geoS(e).box,x=P.map(q=>q[0]),y=P.map(q=>q[1]),h=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];if(Math.abs((e.rot||0)%90)>1e-6)h.poly=P;o.push(h)}return o});
const pfad=(l,PT)=>l.pts.map((q,i)=>(i?'L':'M')+PT(q)).join('')+(l.zu?'Z':'');
H.planDraw.push(lv=>{let o='';const k=li(lv);for(const e of alle())if(e.s==='lift'&&e.lv!==lv){const [a,b]=spanne(e);if(k<a||k>b)continue;const G=Z.geoS(e),on=C.sel===e.id,c=Z.symCol(e,on);
  o+=`<g data-sym="lift" data-liftlv="${lv}"><polygon data-id="${e.id}" points="${C.PL(G.box)}" fill="${on?'#0a84ff14':'transparent'}"/>`+G.L.map(l=>`<path d="${pfad(l,C.P)}" fill="none" stroke="${c}" stroke-width="${C.lw(l.thin?.13:.25)}" pointer-events="none"/>`).join('')+'</g>'}return o});

/* ================= Fassade und Schnitt ================= */
// Einrichtung und Baustelle stehen nicht in Fassade und Schnitt (wie Küche und Möbel), ausser fest Gebautes (sch)
const sicht=e=>{const a=AU[e.s];return !a.fb&&(!a.innen||a.sch||a.k==='lift')};
const kreis=(u,z,a,b)=>Array.from({length:28},(_,i)=>[u+a*Math.cos(i*Math.PI/14),z+b*Math.sin(i*Math.PI/14)]);
H.elevData.push(({E,items,cuts,U,Dp,ivCut})=>{if(!/^(ansicht|schnitt)$/.test(C.viewMode))return;
 for(const e of alle()){if(e.ab||!sicht(e))continue;const X=Z.symXf(e);for(const S of koerper(e)){if(S.nur3)continue;const put=(d,pts,o)=>{const us=pts.map(q=>q[0]);items.push(Object.assign({t:'p',fz:e.id,d,pts,lw:.18,u0:Math.min(...us),u1:Math.max(...us)},o))};
  if(S.r){const c=X(S.r),u=U(c),d=Dp(c),P=S.r[2],m=Math.max(...P.map(q=>q[0]));if(E.cut&&d<=0)continue;put(d-m,P.map(q=>[u-q[0],q[1]]).concat(P.slice().reverse().map(q=>[u+q[0],q[1]])),{lw:.13,fill:S.f});continue}
  if(S.k||S.s){const c=X((S.k||S.s).slice(0,2)),u=U(c),d=Dp(c),r=S.k?S.k[3]:S.s[4];if(E.cut&&d<=0)continue;put(d-r,S.k?kreis(u,S.k[2],r,S.k[4]):[[u-r,S.s[2]],[u+r,S.s[2]],[u,S.s[3]]],{fill:'none',lw:.13});continue}
  const P=S.p.map(X),ds=P.map(Dp),a=Math.min(...ds),b=Math.max(...ds),us=P.map(U),zo=S.ze||S.z1,re=(u0,u1)=>[[u0,S.z0],[u1,S.z0],[u1,zo],[u0,zo]];
  if(E.cut&&a<0&&b>0){if(S.ueber)continue;const iv=ivCut(P);if(!iv)continue;if(S.m)cuts.push({u0:iv[0],u1:iv[1],z0:S.z0,z1:S.z1,mat:S.m,fz:e.id});else put(.02,S.ug?re(...iv):re(Math.min(...us),Math.max(...us)),{fill:S.f});continue}
  if(S.ug||E.cut&&b<=0)continue;put(a,re(Math.min(...us),Math.max(...us)),{fill:S.f})}}});

/* ================= Situation ================= */
H.sitUeber=H.sitUeber||[];
// Baustelle: Kürzel in der Mitte (runder Stempel bei Punkt und Kran), Name und Masse darunter, Schrift in Papiergrösse
function beschr(G,a,c,PS,Tm){const q=p=>PS([p]).trim().split(/[ ,]+/).map(Number),B=G.box.map(q),x=B.reduce((m,p)=>m+p[0]/4,0),y=B.reduce((m,p)=>m+p[1]/4,0),f=Tm(1.8),r=Tm(1.7),un=(a.marke?Math.max(y+r,a.rr?Math.max(...B.map(p=>p[1])):0):Math.max(...B.map(p=>p[1])))+f*(a.lin?1.5:1.1);
 const tx=(s,y,f)=>`<text x="${x}" y="${y}" font-size="${f}" font-family="${C.FONT}" text-anchor="middle" fill="${c}" stroke="#fff" stroke-width="${f*.18}" paint-order="stroke">${C.esc(s)}</text>`;
 return(a.marke?`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${c}" stroke-width="${Tm(.25)}"/>`:'')+G.T.map((t,i)=>i?tx(t.s,un+(i-1)*f*1.2,f):tx(t.s,y+(a.lin?-f*.4:f*.35),a.marke?f*.8:f)).join('')}
H.sitUeber.push(({PS,LW,Tm})=>{let o='';for(const e of alle()){const a=au(e);if(e.ab||a.innen||a.nosit)continue;const X=Z.symXf(e),[w,d]=Z.symSize(e);if(aufHaus(X([w/2,d/2])))continue;const c=a.bau&&(e.ph||'n')==='n'?'#e10600':a.fb||'#111',G=Z.geoS(e);
  o+=`<g data-saussen="${e.id}" pointer-events="none">`+(a.bau?`<polygon points="${PS(G.box)}" fill="#fff" stroke="${a.dachS?c:'none'}" stroke-width="${LW(.25)}"/>`:'')+(a.dachS?'':G.L.filter(l=>l.thin!==1&&!l.mk).map(l=>`<${l.zu?'polygon':'polyline'} points="${PS(l.pts)}" fill="${l.fill||l.fu?c:'none'}"${l.fu?` fill-opacity="${l.fu}"`:''} stroke="${c}" stroke-width="${LW(a.bau?.25:.13)}"${l.thin===2||l.thin===3?` stroke-dasharray="${Tm(1)} ${Tm(.6)}"`:l.thin===4?` stroke-dasharray="${Tm(2)} ${Tm(.7)} ${Tm(.3)} ${Tm(.7)}"`:''} stroke-linejoin="round"/>`).join(''))+(a.fb?beschr(G,a,c,PS,Tm):'')+'</g>'}return o});

/* ================= 3D ================= */
const MAT=new Map();
function dreh(b,id,X,x,y,prof){const N=prof.reduce((m,q)=>Math.max(m,q[0]),0)<.05?12:28,P=(r,z,i)=>{const t=i/N*2*Math.PI,q=X([x+r*Math.cos(t),y+r*Math.sin(t)]);return C.T3(q[0],q[1],z)},tri=(...v)=>{for(const p of v)b.a.push(p.x,p.y,p.z);b.ids.push(id)};
 for(let j=0;j<prof.length-1;j++){const [r0,z0]=prof[j],[r1,z1]=prof[j+1];for(let i=0;i<N;i++){const A=P(r0,z0,i),B=P(r0,z0,i+1),D=P(r1,z1,i+1),E=P(r1,z1,i);if(r0>1e-6)tri(A,D,B);if(r1>1e-6)tri(A,E,D)}}}
H.build3.push((model3,{li:top,pick})=>{const by=new Map(),B=c=>by.get(c)||by.set(c,{a:[],ids:[]}).get(c);
 for(const e of alle()){const i=li(e.lv);if(i<0||(C.cutTop&&i>top)||C.formen3&&C.formen3.hat(e)/* mod:formen3 */)continue;const X=Z.symXf(e);const K=koerper(e);for(const S of C.wandmoebel?[...K,...C.wandmoebel.blende3(e,K)]:K){if(S.ug)continue;const b=B(S.c);
  if(S.k){const [x,y,z,r,h]=S.k;dreh(b,e.id,X,x,y,Array.from({length:9},(_,j)=>{const t=(j/8-.5)*Math.PI;return[r*Math.cos(t),z+h*Math.sin(t)]}))}
  else if(S.r)dreh(b,e.id,X,S.r[0],S.r[1],S.r[2]);
  else if(S.s)dreh(b,e.id,X,S.s[0],S.s[1],[[0,S.s[2]],[S.s[4],S.s[2]],[0,S.s[3]]]);else C.prism(b.a,b.ids,e.id,S.p.map(X),S.z0,S.z1)}}
 for(const [col,b] of by){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();
  const m=MAT.get(col)||MAT.set(col,new THREE.MeshStandardMaterial({color:col,roughness:col===WS?.2:.85,side:THREE.DoubleSide})).get(col),o=new THREE.Mesh(g,m);o.userData.std=m;o.userData.cap=C.capMat(m,'au'+col);o.castShadow=true;o.receiveShadow=true;o.userData.ids=b.ids;o.userData.sym2d=1;o.name='aussen';model3.add(o);pick.push(o)}});

/* ================= Ziehen: neu und an den Griffen ================= */
let DR=null;
const werkzeug=()=>C.tool==='symbol'&&Z.st&&AU[Z.st.sym]&&(AU[Z.st.sym].lin||AU[Z.st.sym].fl)?Z.st.sym:null;
const fang=(p,ev)=>ev.altKey?p:C.snapPoint(p,{faces:true,ends:true}).p;
// Lage aus Anfang und Ende: Längsobjekte liegen mit der Achse auf der Linie, die Containerreihe mit der Rückseite
function lage(k,a,b,e0,ev){const A=AU[k],rb=RB(A,e0),rd=RD(A,e0),v=sub(b,a);if(A.fl&&!e0){const w=Math.abs(v[0]),d=Math.abs(v[1]);if(w<.5||d<.5)return null;return{p:mul(add(a,b),.5).map(r5),rot:0,w:r5(w),d:r5(d)}}
 let l=len(v),t=Math.atan2(v[1],v[0]);if(l<.1)return null;if(!ev.altKey){const s=Math.PI/4,q=Math.round(t/s)*s,frei=len(sub(fang(b,ev),b))<1e-9&&ev._roh&&len(sub(ev._roh,b))>1e-6;if(!frei&&Math.abs(t-q)<.05){t=q}}
 const u=[Math.cos(t),Math.sin(t)],n=[Math.sin(t),-Math.cos(t)],o={rot:Math.round(((t/DEG)%360+360)%360*1e4)/1e4};
 if(A.rh){o.n=Math.max(1,Math.min(A.nn[3],Math.round(l/rb)));const w=o.n*rb;o.p=add(add(a,mul(u,w/2)),mul(n,rd/2)).map(r5);return o}
 if(A.rast)l=Math.max(1,Math.round(l));l=Math.max(.3,Math.min(60,l));o.w=r5(l);o.p=add(a,mul(u,l/2)).map(r5);return o}
const text=(k,o)=>{const A=AU[k];return A.n+': '+(A.rh?o.n+' Stück, '+fm(o.n*RB(A,o))+' m':o.d&&A.fl?fm(o.w)+' × '+fm(o.d)+' m':fm(o.w)+' m')};
H.down.unshift((ev,p)=>{if(C.viewMode!=='plan'||ev.button!==0)return false;const g=ev.target.closest&&ev.target.closest('[data-au]'),e=g&&C.findAny(C.sel);
 if(au(e)){const X=Z.symXf(e),[w,d]=Z.symSize(e),A=au(e),y=A.rh?0:d/2;DR={e,alt:JSON.parse(JSON.stringify(e)),art:g.dataset.au,fest:A.fl?X([0,0]):X([g.dataset.au==='a'?w:0,y]),X}}
 else{const k=werkzeug();if(!k)return false;DR={k,a:fang(p,ev),roh:p,x0:ev.clientX,y0:ev.clientY,cur:null}}
 try{C.svg.setPointerCapture(ev.pointerId)}catch(_){}return true});
H.move.unshift((ev,p)=>{if(!DR)return false;const q=fang(p,ev),E={altKey:ev.altKey,_roh:p};
 if(DR.e){const e=DR.e,A=au(e);DR.zug=true;if(A.fl){const a=(e.rot||0)*DEG,c=Math.cos(a),s=Math.sin(a),v=sub(q,DR.fest),m=e.mir?-1:1,g=ev.altKey?.001:C.gs(),w=Math.max(.5,Math.round(m*(c*v[0]+s*v[1])/g)*g),d=Math.max(.5,Math.round((s*v[0]-c*v[1])/g)*g);e.w=r5(w);e.d=r5(d);const P=Z.symXf(e)([0,0]);e.p=add(e.p,sub(DR.fest,P)).map(r5)}
  else{const o=DR.art==='a'?lage(e.s,q,DR.fest,e,E):lage(e.s,DR.fest,q,e,E);if(o){if(DR.art==='a'){// Ende b bleibt fest
     const l=A.rh?o.n*RB(A,e):o.w,t=o.rot*DEG,u=[Math.cos(t),Math.sin(t)],n=[Math.sin(t),-Math.cos(t)];o.p=add(sub(DR.fest,mul(u,l/2)),mul(n,A.rh?RD(A,e)/2:0)).map(r5)}Object.assign(e,o)}}
  C.say(text(e.s,e));C.renderPlan();return true}
 if(Math.hypot(ev.clientX-DR.x0,ev.clientY-DR.y0)<6)return true;DR.cur=lage(DR.k,DR.a,q,null,E);if(Z.st){Z.st.cur=null;Z.st.pl=null}if(DR.cur)C.say(text(DR.k,DR.cur));C.renderPlan();return true});
H.up.unshift((ev,p)=>{if(!DR)return false;const D=DR;DR=null;if(D.e){if(D.zug)C.commit();else C.renderPlan();return true}
 const A=AU[D.k];let o=D.cur;if(!o){const w=A.rh?undefined:A.w,pl=Z.symPlace(D.roh,{s:D.k,rot:Z.st.rot,mir:false,w,free:ev.altKey});o={p:pl.p,rot:pl.rot};if(w)o.w=w}
 const e=Object.assign({id:C.nid('ZS'),lv:C.M.cur,s:D.k,mir:false},o);C.M.symb.push(e);const zus=A.nach?A.nach(e):'';C.commit();C.say(A.n+' gesetzt.'+zus+' Anklicken: '+(A.fl?'Griff an der Ecke':'Griffe an den Enden')+' ziehen, Masse antippen und eintippen.');return true});
H.keys.unshift((ev,k)=>{if(!DR||k!=='escape')return false;if(DR.e){for(const x of Object.keys(DR.e))delete DR.e[x];Object.assign(DR.e,DR.alt)}DR=null;C.renderPlan();return true});
H.planDraw.push(lv=>{let o='';if(DR&&DR.cur&&lv===C.M.cur){const G=Z.geoS(Object.assign({id:null,s:DR.k},DR.cur));o+='<g class="grip hint" pointer-events="none" data-aussen="vorschau">'+G.L.map(l=>`<path d="${pfad(l,C.P)}" fill="none" stroke="#0a84ff" stroke-width="1"/>`).join('')+'</g>'}
 const e=C.viewMode==='plan'&&C.tool==='sel'&&C.sel&&C.findAny(C.sel),A=au(e);if(!A||e.lv!==lv||!(A.lin||A.fl))return o;const X=Z.symXf(e),[w,d]=Z.symSize(e);
 for(const [k,q] of A.fl?[['e',[w,d]]]:[['a',[0,d/2]],['b',[w,d/2]]]){const c=C.W2S(X(q));o+=`<circle class="grip" data-au="${k}" cx="${c[0]}" cy="${c[1]}" r="6.5" fill="#fff" stroke="#0a84ff" stroke-width="2" style="cursor:move"><title>${A.fl?'Grösse ziehen':'Ende ziehen'}</title></circle>`}return o});

/* ================= Eigenschaften ================= */
const zeile=(t,k,v)=>`<div class="row"><label>${t}</label><input data-auk="${k}" value="${v}" inputmode="decimal"></div>`;
H.propsAdd.push((el,id)=>{const A=au(el);if(!A||!id)return'';let h='<div data-aussen="box">';if(A.h)h+=zeile((A.hl||'Höhe')+' cm','h',Math.round(HV(el)*100));if(A.nn)h+=zeile(A.nn[0],'n',NN(el));if(A.rb)h+=zeile(A.rb[0]+' cm','rb',Math.round(RB(A,el)*100));if(A.rr)h+=zeile(A.rr[0]+' m','r',fm(+el.r||A.rr[1]));if(A.auf)h+=zeile('Höhe ab Boden cm','hz',Math.round((el.hz!=null?+el.hz:auflage(el))*100));
 if(A.k==='blockstufen')h+=`<p class="sub">Auftritt 35 cm, Steigung 16 cm: Höhe total ${fm(NN(el)*.16)} m.</p>`;
 if(A.k==='lift'){const [a,b]=spanne(el),V=C.M.levels;h+=zeile('Kabine Breite cm','kb',Math.round((+el.kb||1.1)*100))+zeile('Kabine Tiefe cm','kt',Math.round((+el.kt||1.4)*100));
  h+=`<div class="row"><label>von</label><select data-auk="lv">${V.map((l,i)=>`<option value="${C.esc(l.id)}"${i===a?' selected':''}>${C.esc(l.name)}</option>`).join('')}</select></div><div class="row"><label>bis</label><select data-auk="lv1">${V.map((l,i)=>`<option value="${C.esc(l.id)}"${i===b?' selected':''}>${C.esc(l.name)}</option>`).join('')}</select></div>`}
 return h+(A.info?`<p class="sub">${C.esc(A.info)}</p>`:'')+'</div>'});
document.addEventListener('change',ev=>{const t=ev.target,k=t.dataset&&t.dataset.auk;if(!k||!t.closest('#props'))return;const e=C.sel&&C.findAny(C.sel),A=au(e);if(!A)return;
 if(k==='lv'||k==='lv1'){const [a,b]=spanne(e),i=li(t.value),x=k==='lv'?[i,Math.max(i,b)]:[Math.min(a,i),i];e.lv=C.M.levels[x[0]].id;e.lv1=C.M.levels[x[1]].id;C.commit();C.renderProps();return}
 let v=parseFloat(String(t.value).replace(',','.'));const [,mi,ma]=k==='n'?A.nn.slice(1):k==='h'?A.h:k==='rb'?A.rb:k==='r'?A.rr.slice(1):k==='hz'?[0,0,5]:[0,.8,3];if(k==='hz')v=v/100;else if(k!=='n'&&k!=='r')v=v<10?v:v/100;// 1.20 = m, 120 = cm
 if(!(v>=mi&&v<=ma)){C.say(k==='n'||k==='r'?`Zwischen ${mi} und ${ma}${k==='r'?' m':''}.`:`Zwischen ${Math.round(mi*100)} und ${Math.round(ma*100)} cm.`);C.renderProps();return}
 if(k==='n'){const P=Z.symXf(e)([0,A.st?Z.symSize(e)[1]:0]);e.n=Math.round(v);const q=Z.symXf(e)([0,A.st?Z.symSize(e)[1]:0]);e.p=add(e.p,sub(P,q)).map(r5)}else e[k]=r5(v);C.commit();C.renderProps()});

/* ================= Prüfung ================= */
H.checks.push(()=>{const o=[];for(const e of alle()){if(e.ab)continue;
 if((e.s==='stuetzmauer'||e.s==='winkelplatten')&&HV(e)>1+1e-6)o.push(['w',`${AU[e.s].n} ${fm(HV(e))} m hoch: Absturzsicherung prüfen, wenn die Fläche darüber begehbar ist.`,e.id,'SIA 358']);
 if(e.s==='lift'){const [w,d]=Z.symSize(e),b=+e.kb||1.1,l=+e.kt||1.4;if(b+.12>w+1e-6||l+.14>d+1e-6)o.push(['f',`Lift: Kabine ${fm(b)} × ${fm(l)} m hat im Schacht ${fm(w)} × ${fm(d)} m keinen Platz.`,e.id]);
  if(C.sia500()/* EFH: SIA 500 nicht Pflicht */&&(b<1.1-1e-6||l<1.4-1e-6))o.push(['w',`Liftkabine ${fm(b)} × ${fm(l)} m ist kleiner als 1.10 × 1.40 m.`,e.id,'SIA 500, Procap Merkblatt 101'])}}return o});
C.aussen={AU,koerper,spanne,boden,dazu,auflage,// Kabine, Schachttüre und Kabinentüre als [x0,y0,x1,y1] im Lift (mod:liftplan)
 kabTeile:(w,d,e)=>{const [x,y,b,l]=kabine(w,d,e);return[[x,y,x+b,y+l],...tuerblatt(w,d,e),...kabTuer(w,d,e)].map(q=>[q[0],q[1],q[2]-q[0],q[3]-q[1]])},form:{Q,R,L,K,T,F,rund,teile,dachZ}};
