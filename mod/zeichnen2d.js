// 2D-Zeichnen im Grundriss (Linie, Polylinie, Bogen, Kreis, Rechteck, Schraffur, Text mit Hinweislinie)
// und Symbol-Bibliothek (Sanitär, Küche, Möbel, Elektro, Parkplätze). Je Geschoss, in Metern,
// mit Phasen und Varianten über C.KINDS/C.XK. Werkzeuge «Zeichnen» (L) und «Symbol» (Y).
const C=window.CAD;
const KZ='zeich',KS='symb';
C.KINDS.push(KZ,KS);
C.XK.push({k:KZ,pre:'ZE',name:'2D-Zeichnung'},{k:KS,pre:'ZS',name:'Symbol'});
C.HOOKS.dxf=C.HOOKS.dxf||[];
// Gespeicherte Modelle ohne die neuen Listen ergänzen (der Kern baut die Ansicht vor HOOKS.start)
try{const s=localStorage.getItem('bzcad-proto-v4');if(s){const m=JSON.parse(s);if(m&&m.store&&(!m.store[KZ]||!m.store[KS])){m.store[KZ]=m.store[KZ]||[];m.store[KS]=m.store[KS]||[];localStorage.setItem('bzcad-proto-v4',JSON.stringify(m))}}}catch(e){}
C.HOOKS.start.push(()=>{const M=C.M;if(M.store){M.store[KZ]=M.store[KZ]||[];M.store[KS]=M.store[KS]||[]}M[KZ]=M[KZ]||[];M[KS]=M[KS]||[]});

/* ---------- Grundlagen ---------- */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=v=>Math.hypot(v[0],v[1]);
const esc=s=>C.esc(s),fm=x=>C.fm(x),$=s=>document.querySelector(s);
const SW=[.13,.18,.25,.35,.5,.7];// SIA 400 Strichstärken mm
const LA=[['voll','voll'],['strich','gestrichelt'],['strichpunkt','strichpunktiert']];
const SUB=[['linie','Linie','2 Punkte'],['pline','Polylinie','Punkte, Doppelklick/Enter = fertig'],['bogen','Bogen','Anfang, Punkt auf dem Bogen, Ende'],['kreis','Kreis','Mitte, dann Radius'],['rechteck','Rechteck','2 Ecken'],['schraff','Schraffur','Fläche umfahren, Enter = fertig'],['text','Text mit Hinweislinie','Pfeilspitze, Knick, Text']];
const SCH=[['beton','Beton'],['mauer','Backstein'],['daemm','Wärmedämmung'],['holz','Holz'],['glas','Glas'],['ub','Unterlagsboden'],['diag','Schraffur 45°'],['kreuz','Kreuzschraffur'],['punkte','Punkte (Kies/Sand)'],['grau','Grau voll'],['leer','ohne Füllung']];
const st={zt:'linie',la:'voll',sw:.25,sch:'diag',sym:'wc',rot:0,mir:false,pts:[],cur:null,snap:null,drag:null};

/* ---------- Geometrie der Zeichenelemente ---------- */
function circ3(a,b,c){const d=2*(a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]));if(Math.abs(d)<1e-9)return null;
 const A=a[0]**2+a[1]**2,B=b[0]**2+b[1]**2,Cc=c[0]**2+c[1]**2;const ux=(A*(b[1]-c[1])+B*(c[1]-a[1])+Cc*(a[1]-b[1]))/d,uy=(A*(c[0]-b[0])+B*(a[0]-c[0])+Cc*(b[0]-a[0]))/d;return[[ux,uy],len(sub(a,[ux,uy]))]}
function arcPts(a,m,b,n=48){const cc=circ3(a,m,b);if(!cc)return[a,b];const [c,r]=cc,an=p=>Math.atan2(p[1]-c[1],p[0]-c[0]);const a0=an(a),am=an(m),a1=an(b);const TP=2*Math.PI,norm=x=>((x%TP)+TP)%TP;
 let sw=norm(a1-a0);if(norm(am-a0)>sw)sw=sw-TP;const o=[];for(let i=0;i<=n;i++){const t=a0+sw*i/n;o.push([c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)])}return o}
function circPts(c,r,n=64){const o=[];for(let i=0;i<n;i++){const t=i/n*2*Math.PI;o.push([c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)])}return o}
// Liste von [Punkte, geschlossen]
function geoZ(e){const p=e.pts;
 if(e.t==='linie')return[[p,false]];
 if(e.t==='pline')return[[p,!!e.zu]];
 if(e.t==='bogen')return[[arcPts(p[0],p[1],p[2]),false]];
 if(e.t==='kreis')return[[circPts(p[0],len(sub(p[1],p[0]))),true]];
 if(e.t==='rechteck'){const [a,c]=p;return[[[a,[c[0],a[1]],c,[a[0],c[1]]],true]]}
 if(e.t==='schraff')return[[p,true]];
 if(e.t==='text')return[[p,false]];
 return[]}

/* ---------- Symbole (lokal: x nach rechts, y von der Wand weg in den Raum) ---------- */
const WE=0xfafafa,KU=0xeeeeec,HO=0xc8a27a,TX=0x8a9bb0,BW=0xf4f1ea;
const R=(x,y,w,h,thin,rr)=>['r',x,y,w,h,thin,rr||0],L=(pts,zu,thin)=>['l',pts,zu,thin],E=(cx,cy,rx,ry,thin)=>['e',cx,cy,rx,ry,thin],Tt=(x,y,s,h)=>['t',x,y,s,h],F=pts=>['f',pts];
const BX=(x0,y0,x1,y1,z0,z1,c)=>['b',x0,y0,x1,y1,z0,z1,c],EX=(cx,cy,rx,ry,z0,z1,c)=>['e',cx,cy,rx,ry,z0,z1,c];
function bett(w){const pil=w<1.2?[R(.1,.07,w-.2,.32,1,.06)]:[R(.08,.07,w/2-.12,.32,1,.06),R(w/2+.04,.07,w/2-.12,.32,1,.06)];return[R(0,0,w,2),...pil,L([[0,.55],[w,.55]],0,1),L([[w,.55],[w-.3,.8]],0,1)]}
function bett3(w){return[BX(0,0,w,2,0,.42,HO),BX(.03,.03,w-.03,1.97,.42,.5,BW),...(w<1.2?[BX(.1,.07,w-.1,.39,.5,.58,WE)]:[BX(.08,.07,w/2-.04,.39,.5,.58,WE),BX(w/2+.04,.07,w-.08,.39,.5,.58,WE)])]}
function tisch(tw,td,n){const cd=.4,g=.02,d=cd+g+td+g+cd,o=[],o3=[],cw=.42,sp=tw/n;
 for(let i=0;i<n;i++){const x=sp*i+(sp-cw)/2;o.push(R(x,0,cw,cd,1,.04),R(x,d-cd,cw,cd,1,.04));o3.push(BX(x,.02,x+cw,cd,.42,.46,HO),BX(x,0,x+cw,.05,.46,.85,HO),BX(x,d-cd,x+cw,d-.02,.42,.46,HO),BX(x,d-.05,x+cw,d,.46,.85,HO))}
 o.push(R(0,cd+g,tw,td));const y0=cd+g,y1=cd+g+td;o3.push(BX(0,y0,tw,y1,.72,.76,HO));for(const [x,y] of [[.05,y0+.05],[tw-.1,y0+.05],[.05,y1-.1],[tw-.1,y1-.1]])o3.push(BX(x,y,x+.05,y+.05,0,.72,HO));
 return{w:tw,d,draw:()=>o,b3:()=>o3}}
const t4=tisch(1.2,.8,2),t6=tisch(1.8,.9,3);
// mod:symbole – zeitgemässe Sanitär-/Küchen-/Umgebungssymbole (Werkplan 1:50/1:100, SIA 400). wand:1 = richtet sich beim Setzen an der Wand aus,
// sy:1 = links/rechts symmetrisch (Spiegeln ändert nichts), g2 = zusätzlich in dieser Gruppe der Palette, nr:1 = fortlaufende Nummer.
const arcL=(cx,cy,rx,ry,a0,a1,n=16)=>{const o=[];for(let i=0;i<=n;i++){const t=(a0+(a1-a0)*i/n)*Math.PI/180;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return o};
function wcD(){const b=.15,x0=.07,x1=.43,yk=.42;// Vorwand mit Spülkasten 50×15, Schüssel 36×54 ab Vorwand
 return[R(0,0,.5,b),R(.15,b,.2,.012,1),L([[x0,b],[x0,yk],...arcL(.25,yk,.18,.27,180,0).slice(1,-1),[x1,yk],[x1,b]],0),E(.25,.45,.12,.17,1)]}
function wtD(w,n){const o=[R(0,0,w,.46,0,.03)],bw=w/n;for(let i=0;i<n;i++){const cx=bw*i+bw/2;o.push(R(cx-.23,.1,.46,.3,1,.09),['c',cx,.055,.018,1],['c',cx,.27,.018,1])}return o}
function duD(w,d){return[R(0,0,w,d,1),R(.08,.04,w-.16,.06,1),L([[0,d],[.08,.1]],0,1),L([[w,d],[w-.08,.1]],0,1),R(w-.02,d*.35,.012,d*.65,1)]}
function spD(){const o=[R(0,0,1,.5,1,.02),R(.05,.07,.42,.36,0,.05),['c',.26,.25,.02,1],['c',.26,.035,.018,1]];for(let i=0;i<6;i++){const x=.55+i*.07;o.push(L([[x,.1],[x,.4]],0,1))}return o}
const SYM={
 wc:{g:'Sanitär',n:'WC wandhängend mit Vorwand',w:.5,d:.69,wand:1,sy:1,draw:wcD,b3:()=>[BX(0,0,.5,.15,0,1.12,WE),BX(.07,.15,.43,.6,.3,.42,WE)]},
 lavabo:{g:'Sanitär',n:'Waschtisch 60/46',w:.6,d:.46,wand:1,sy:1,draw:()=>wtD(.6,1),b3:()=>[BX(0,0,.6,.46,.72,.85,WE)]},
 lavabo2:{g:'Sanitär',n:'Doppel-Waschtisch 120/46',w:1.2,d:.46,wand:1,sy:1,draw:()=>wtD(1.2,2),b3:()=>[BX(0,0,1.2,.46,.72,.85,WE)]},
 dusche:{g:'Sanitär',n:'Dusche bodeneben 90/90, Rinne',w:.9,d:.9,wand:1,draw:()=>duD(.9,.9),b3:()=>[BX(0,0,.9,.9,0,.01,WE),BX(.88,.3,.9,.9,0,2,0xcfe3ea)]},
 dusche120:{g:'Sanitär',n:'Dusche bodeneben 120/90, Rinne',w:1.2,d:.9,wand:1,draw:()=>duD(1.2,.9),b3:()=>[BX(0,0,1.2,.9,0,.01,WE),BX(1.18,.3,1.2,.9,0,2,0xcfe3ea)]},
 wanne:{g:'Sanitär',n:'Badewanne 170/75',w:1.7,d:.75,wand:1,draw:()=>[R(0,0,1.7,.75),R(.06,.06,1.58,.63,1,.22),['c',.2,.375,.025,1],R(.12,0,.16,.035,1)],b3:()=>[BX(0,0,1.7,.75,0,.58,WE)]},
 urinal:{g:'Sanitär',n:'Urinal',w:.36,d:.34,wand:1,sy:1,draw:()=>[L([[0,0],[0,.16],...arcL(.18,.16,.18,.18,180,0).slice(1,-1),[.36,.16],[.36,0]],1),E(.18,.17,.11,.1,1)],b3:()=>[BX(0,0,.36,.34,.5,1.1,WE)]},
 wm:{g:'Sanitär',n:'Waschmaschine 60/60',w:.6,d:.6,wand:1,sy:1,draw:()=>[R(0,0,.6,.6),Tt(.3,.34,'WM',.12)],b3:()=>[BX(0,0,.6,.6,0,.85,WE)]},
 tu:{g:'Sanitär',n:'Tumbler 60/60',w:.6,d:.6,wand:1,sy:1,draw:()=>[R(0,0,.6,.6),Tt(.3,.34,'TU',.12)],b3:()=>[BX(0,0,.6,.6,0,.85,WE)]},
 kueche:{g:'Küche',n:'Küchenkombination',w:2.4,d:.6,vw:1,wand:1,draw:(w)=>{const o=[R(0,0,w,.6),L([[0,.56],[w,.56]],0,1)];if(w>=1.2)o.push(R(.65,.08,.5,.4,1,.05),['c',.9,.04,.02,1]);if(w>=1.8){const x=w-.6;o.push(R(x+.03,.05,.54,.48,1));for(const [a,b,r] of [[.15,.15,.09],[.42,.15,.07],[.15,.4,.07],[.42,.4,.09]])o.push(['c',x+.03+a,.05+b-.02,r,1])}return o},b3:(w)=>[BX(0,.05,w,.6,0,.86,KU),BX(0,0,w,.6,.86,.9,0x9a9a96)]},
 spuele:{g:'Küche',n:'Spüle mit Abtropffläche 100/50',w:1,d:.5,wand:1,draw:spD},
 herd:{g:'Küche',n:'Kochfeld 60',w:.6,d:.52,wand:1,sy:1,draw:()=>[R(0,0,.6,.52,1,.02),['c',.16,.15,.09,1],['c',.44,.15,.07,1],['c',.16,.38,.07,1],['c',.44,.38,.09,1]]},
 kuehl:{g:'Küche',n:'Kühlschrank (hoch)',w:.6,d:.6,wand:1,sy:1,draw:()=>[R(0,0,.6,.6),Tt(.3,.34,'KS',.12)],b3:()=>[BX(0,0,.6,.6,0,2.1,KU)]},
 hs:{g:'Küche',n:'Hochschrank',w:.6,d:.6,wand:1,sy:1,draw:()=>[R(0,0,.6,.6),L([[0,0],[.6,.6]],0,1),L([[.6,0],[0,.6]],0,1)],b3:()=>[BX(0,0,.6,.6,0,2.1,KU)]},
 bett90:{g:'Möbel',n:'Bett 90/200',w:.9,d:2,draw:()=>bett(.9),b3:()=>bett3(.9)},
 bett160:{g:'Möbel',n:'Bett 160/200',w:1.6,d:2,draw:()=>bett(1.6),b3:()=>bett3(1.6)},
 bett180:{g:'Möbel',n:'Bett 180/200',w:1.8,d:2,draw:()=>bett(1.8),b3:()=>bett3(1.8)},
 tisch4:{g:'Möbel',n:'Tisch 120/80, 4 Stühle',w:t4.w,d:t4.d,draw:t4.draw,b3:t4.b3},
 tisch6:{g:'Möbel',n:'Tisch 180/90, 6 Stühle',w:t6.w,d:t6.d,draw:t6.draw,b3:t6.b3},
 sofa:{g:'Möbel',n:'Sofa 220',w:2.2,d:.9,draw:()=>[R(0,0,2.2,.9,0,.04),L([[.2,.2],[2,.2]],0,1),L([[.2,.2],[.2,.9]],0,1),L([[2,.2],[2,.9]],0,1),L([[1.1,.2],[1.1,.9]],0,1)],b3:()=>[BX(.2,.2,2,.9,0,.42,TX),BX(0,0,2.2,.2,0,.8,TX),BX(0,.2,.2,.9,0,.6,TX),BX(2,.2,2.2,.9,0,.6,TX)]},
 schrank:{g:'Möbel',n:'Schrank',w:1.2,d:.6,vw:1,wand:1,draw:(w)=>[R(0,0,w,.6),L([[0,.6],[w,0]],0,1)],b3:(w)=>[BX(0,0,w,.6,0,2.2,0xf2f0ec)]},
 steckdose:{g:'Elektro',n:'Steckdose',el:1,draw:(s)=>{const r=s*.3,cy=s*.35,a=[];for(let i=0;i<=16;i++){const t=Math.PI*i/16;a.push([s/2+r*Math.cos(t),cy+r*Math.sin(t)])}return[L([[s/2,0],[s/2,cy]],0),L(a,1)]}},
 schalter:{g:'Elektro',n:'Schalter',el:1,draw:(s)=>[['c',s/2,s*.6,s*.18,0],L([[s/2+s*.13,s*.47],[s*.9,s*.08]],0)]},
 lampe:{g:'Elektro',n:'Leuchte (Decke)',el:1,draw:(s)=>{const c=s/2,r=s*.4,k=r*.707;return[['c',c,c,r,0],L([[c-k,c-k],[c+k,c+k]],0),L([[c+k,c-k],[c-k,c+k]],0)]}},
 verteiler:{g:'Elektro',n:'Elektroverteilung',el:1,draw:(s)=>[R(0,0,s*1.4,s*.5),F([[0,0],[s*1.4,0],[0,s*.5]])]},
 pp:{g:'Umgebung',n:'Parkplatz Auto 2.50×5.00 (VSS), nummeriert',w:2.5,d:5,sy:1,nr:1,draw:(w,d,e)=>[R(0,0,2.5,5),...(e&&e.nr?[Tt(1.25,2.5,String(e.nr),.45)]:[])]},// mod:symbole
 velo:{g:'Umgebung',n:'Veloabstellplatz 0.60×1.90 mit Bügel',w:.6,d:1.9,sy:1,draw:()=>[R(0,0,.6,1.9,1),L([[.3,.6],[.3,1.3]],0),['c',.3,.6,.025,1],['c',.3,1.3,.025,1]]},// mod:symbole
 // Haustechnik nach SIA 400 (Ausführungsplan): Dachwasser, Aussenhahn, Speier, Abläufe, Kernbohrung, Schächte – mod:huelle
 rw:{g:'Haustechnik (SIA 400)',n:'Dachwasser-Fallrohr Ø 100 (DW)',w:.1,d:.1,draw:()=>[['c',.05,.05,.05,0],Tt(.05,-.12,'DW',.1)]},
 da:{g:'Haustechnik (SIA 400)',n:'Dachwasserablauf (DA)',w:.3,d:.3,draw:()=>[R(0,0,.3,.3),['c',.15,.15,.08,1],L([[.09,.09],[.21,.21]],0,1),L([[.21,.09],[.09,.21]],0,1),Tt(.15,-.12,'DA',.1)]},
 ah:{g:'Haustechnik (SIA 400)',n:'Aussenhahn / Gartenventil (AH)',w:.16,d:.2,draw:()=>[L([[.08,0],[.08,.09]],0),['c',.08,.13,.045,0],F([[.05,.13],[.11,.13],[.08,.17]]),Tt(.08,.32,'AH',.09)]},
 speier:{g:'Haustechnik (SIA 400)',n:'Speier / Notüberlauf (NÜ)',w:.12,d:.4,draw:()=>[R(0,0,.12,.4),L([[.06,.06],[.06,.34]],0,1),L([[.02,.27],[.06,.34],[.1,.27]],0,1),Tt(.06,.55,'NÜ',.09)]},
 ba:{g:'Haustechnik (SIA 400)',n:'Bodenablauf (BA)',w:.15,d:.15,draw:()=>[R(0,0,.15,.15),['c',.075,.075,.045,1],L([[.02,.02],[.13,.13]],0,1),L([[.13,.02],[.02,.13]],0,1),Tt(.075,.3,'BA',.08)]},
 kb:{g:'Haustechnik (SIA 400)',n:'Kernbohrung / Lüftungsauslass Ø 150 (KB)',w:.15,d:.15,draw:()=>[['c',.075,.075,.075,0],L([[.022,.022],[.128,.128]],0,1),L([[.128,.022],[.022,.128]],0,1),Tt(.075,.3,'KB',.08)]},
 ks:{g:'Haustechnik (SIA 400)',n:'Kontrollschacht Ø 80 (KS)',w:.8,d:.8,draw:()=>[R(0,0,.8,.8),['c',.4,.4,.3,1],Tt(.4,.4,'KS',.14)]},
 is:{g:'Haustechnik (SIA 400)',n:'Installationsschacht (IS)',w:.4,d:.4,vw:1,draw:(w)=>[R(0,0,w,.4),L([[0,0],[w,.4]],0,1),L([[w,0],[0,.4]],0,1),Tt(w/2,.55,'IS',.09)]}
};
SYM.ah.g2=['Sanitär','Umgebung'];SYM.ah.wand=1;// mod:symbole – Aussenwasserhahn auch dort
const symSize=e=>{const S=SYM[e.s];if(!S)return[.5,.5];if(S.size)return S.size(e);/* mod:symbole2 eigene Grösse (Legende) */if(S.el){const s=Math.max(.12,C.pm(4));return[S.n.startsWith('Elektroverteilung')?s*1.4:s*(S.ew||1),S.n.startsWith('Elektroverteilung')?s*.5:s*(S.ed||1)]}return[S.vw&&e.w?e.w:S.w,S.vd&&e.d?e.d:S.d]};// mod:symbole2 ew/ed, vd = Tiefe eintippbar
function symXf(e){const [w,d]=symSize(e),a=(e.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),m=e.mir?-1:1;
 return q=>{const x=m*(q[0]-w/2),y=d/2-q[1];return[e.p[0]+c*x-s*y,e.p[1]+s*x+c*y]}}
function rrect(x,y,w,h,r){if(!r)return[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];r=Math.min(r,w/2,h/2);const o=[];const cs=[[x+w-r,y+r,-90],[x+w-r,y+h-r,0],[x+r,y+h-r,90],[x+r,y+r,180]];
 for(const [cx,cy,a0] of cs)for(let i=0;i<=4;i++){const t=(a0+i*22.5)*Math.PI/180;o.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}return o}
function ell(cx,cy,rx,ry,n=40){const o=[];for(let i=0;i<n;i++){const t=i/n*2*Math.PI;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return o}
// Symbol in Weltkoordinaten: [{pts,zu,thin,fill}] und Texte
function geoS(e){const S=SYM[e.s];if(!S)return{L:[],T:[]};const [w,d]=symSize(e),X=symXf(e),o=[],tx=[];
 for(const q of S.draw(w,d,e)){// mod:symbole: e für Nummer
  if(q[0]==='r')o.push({pts:rrect(q[1],q[2],q[3],q[4],q[6]).map(X),zu:1,thin:q[5]});
  else if(q[0]==='l')o.push({pts:q[1].map(X),zu:!!q[2],thin:q[3]});
  else if(q[0]==='e')o.push({pts:ell(q[1],q[2],q[3],q[4]).map(X),zu:1,thin:q[5]});
  else if(q[0]==='c')o.push({pts:ell(q[1],q[2],q[3],q[3],32).map(X),zu:1,thin:q[4],mk:q[5]});
  else if(q[0]==='f')o.push({pts:q[1].map(X),zu:1,fill:1});
  else if(q[0]==='t')tx.push({p:X([q[1],q[2]]),s:q[3],h:q[4],a:q[5],mm:q[6]});
  else if(q[0]==='g')o.push({pts:q[1].map(X),zu:1,thin:q[2],fu:q[3]})}/* mod:einrichtung g = Fläche halb durchsichtig *//* mod:symbole2 a = Textausrichtung */
 return{L:o,T:tx,box:[[0,0],[w,0],[w,d],[0,d]].map(X)}}

/* ---------- mod:symbole – Farbe nach Phase, Fang, Ausrichten an der Wand, Griffe ---------- */
// Neu rot, Abbruch gelb gestrichelt, Bestand schwarz (wie Wände im Umbau). Rot auch ohne Bestandswände, sobald Umbau gewählt oder ein Symbol Bestand ist.
function symCol(e,isS){if(isS)return'#0a84ff';if(!e.ab&&C.autos&&C.autos.ist(e.s))return'#111';/* mod:autos Auto ist kein Bauteil, auch im Umbau nie rot */const pv=C.M.pv;if(!e.ab&&SYM[e.s]&&SYM[e.s].fb)return SYM[e.s].fb;/* mod:einrichtung Baustelle in der Farbe des Bauinstallationsplans */if(pv==='bestand')return'#111';if(e.ab)return'#c9a000';
 if(pv!=='umbau')return'#111';/* mod:phasen2 rot nur im Umbau eines Projekts mit Bestand, nie im Neubau/Neuzustand */return(e.ph||'n')==='n'&&umbP()?'#e10600':'#111'}
const umbP=()=>C.hasB()||(C.M[KS]||[]).some(x=>x.ph==='b');// mod:phasen2 Projekt hat Bestand = Umbau
const DEGR=Math.PI/180,dot2=(a,b)=>a[0]*b[0]+a[1]*b[1];
// Wandflächen (Innen- und Aussenkante) des Geschosses als Strecken mit Normalen nach aussen (weg vom Mauerwerk)
function faces(lv,ign){const o=[];for(const w of C.M.walls){if(w.lv!==lv||ign&&w.li&&w.li.h===ign.id/* mod:liftschacht eigene Schachtwände */)continue;const I=C.infC.get(w.id)||C.info(w),n=I.ly.length;
  for(const [dd,sg] of [[I.d[0],1],[I.d[n],-1]])o.push({a:C.pt(I,0,dd),b:C.pt(I,I.L,dd),u:I.u,n:[I.n[0]*sg,I.n[1]*sg],T:I.T,L:I.L})}return o}
function xLn(f,g){const den=f.u[0]*g.u[1]-f.u[1]*g.u[0];if(Math.abs(den)<1e-6)return null;const r=[g.a[0]-f.a[0],g.a[1]-f.a[1]],t=(r[0]*g.u[1]-r[1]*g.u[0])/den,s=(r[0]*f.u[1]-r[1]*f.u[0])/den;
 if(t<-g.T-.05||t>f.L+g.T+.05||s<-f.T-.05||s>g.L+f.T+.05)return null;return[f.a[0]+f.u[0]*t,f.a[1]+f.u[1]*t]}
// Eckpunkte und Kantenmitten aller Symbole (Fang), ohne ign
function symPts(lv,ign){const o=[];for(const s of C.M[KS]||[]){if(s.lv!==lv||s===ign||s.id===(ign&&ign.id))continue;const b=geoS(s).box;if(!b)continue;
 for(let i=0;i<4;i++){o.push(b[i],mul(add(b[i],b[(i+1)%4]),.5))}}return o}
// Symbol an der Stelle p setzen: an Wand ausrichten (Rückseite an die Wandkante) und mit Ecken/Kanten fangen
function symPlace(p,o){const S=SYM[o.s];if(!S)return{p,rot:o.rot||0};const lv=C.M.cur,tol=10/C.pv.s;let e={s:o.s,p:[...p],rot:o.rot||0,mir:!!o.mir,w:o.w,d:o.d};/* mod:symbole2 d */const [w,d]=symSize(e);let lab='',wall=null;
 const F=faces(lv,o.ign);
 if(S.wand&&!o.free){let bd=Infinity;for(const f of F){const r=sub(p,f.a),t=dot2(r,f.u),h=dot2(r,f.n);if(t<-.05||t>f.L+.05||h<=-.02)continue;if(h<d/2+.45&&h<bd){bd=h;wall={f,t}}}}
 if(wall){const f=wall.f;e.rot=Math.round(((Math.atan2(f.n[0],-f.n[1])/DEGR)%360+360)%360*100)/100;const foot=add(f.a,mul(f.u,wall.t));e.p=add(foot,mul(f.n,d/2));lab='an Wand';
  // entlang der Wand: Ecke an Raumecke (Schnitt mit anderer Wandkante) oder an Nachbarsymbol
  const tg=[];for(const g of F)if(g!==f){const X=xLn(f,g);if(X)tg.push(X)}tg.push(...symPts(lv,o.ign));
  const box=geoS(e).box;let best=null,bb=tol*1.5;
  for(const c of box)for(const q of tg){const v=sub(q,c);if(Math.abs(dot2(v,f.n))>.06)continue;const dt=dot2(v,f.u);if(Math.abs(dt)<bb){bb=Math.abs(dt);best=dt}}
  if(best!==null){e.p=add(e.p,mul(f.u,best));lab='an Wand · Ecke'}}
 else if(!o.free){// frei: Ecken und Kantenmitten fangen an Symbolen und Wandecken
  const box=geoS(e).box,cs=[];for(let i=0;i<4;i++)cs.push(box[i],mul(add(box[i],box[(i+1)%4]),.5));
  const tg=symPts(lv,o.ign);for(const f of F)tg.push(f.a,f.b);for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const X=xLn(F[i],F[j]);if(X)tg.push(X)}
  let best=null,bd=tol;for(const c of cs)for(const q of tg){const v=sub(q,c),dl=len(v);if(dl<bd){bd=dl;best=v}}
  if(best){e.p=add(e.p,best);lab='Ecke an Ecke'}
  else{// Kante an Kante: Ecke auf eine Symbolkante oder Wandkante
   const ed=[];for(const s of C.M[KS]||[]){if(s.lv!==lv||s===o.ign||s.id===(o.ign&&o.ign.id))continue;const b=geoS(s).box;for(let i=0;i<4;i++)ed.push([b[i],b[(i+1)%4]])}for(const f of F)ed.push([f.a,f.b]);
   let bv=null,bl=tol;for(const c of box)for(const [a,b] of ed){const u=sub(b,a),L2=dot2(u,u)||1e-9,t=Math.max(0,Math.min(1,dot2(sub(c,a),u)/L2)),q=add(a,mul(u,t)),v=sub(q,c),dl=len(v);if(dl<bl){bl=dl;bv=v}}
   if(bv){e.p=add(e.p,bv);lab='Kante'}
   else{const g=C.gs();e.p=[Math.round(p[0]/g)*g,Math.round(p[1]/g)*g]}}}
 const res={p:e.p,rot:e.rot,lab,wall:!!wall};for(const f of C.HOOKS.symPlaceNach||[])f(p,o,res,wall&&wall.f);return res}// mod:raumname WC in die Wand schieben
// Dreh- und Spiegelwerkzeug: immer in der Mitte des Elements, in Bildschirmrichtung, dreht nicht mit (Christian 26.12.2026: «immer am gleichen Ort,
// nicht, dass man nachfahren muss»). c = Mitte am Bildschirm, r = halbe Diagonale in px (ändert sich beim Drehen nicht). Kleine Elemente: über dem Element, sonst wären sie verdeckt.
const mittenLage=(c,r)=>r<30?[c[0],c[1]-r-14]:c;
function mittenGriffe(c,r,rot,mir,ti){const [x,y]=mittenLage(c,r),a=mir?x-11:x,b=x+11,k=(q,at,cu,t,i)=>`<g class="grip" ${at} style="cursor:${cu}"><title>${t}</title><circle cx="${q}" cy="${y}" r="10" fill="#fff" stroke="#0a84ff" stroke-width="2"/>${i}</g>`;
 return k(a,rot,'grab',ti||'Klick = 90° drehen, ziehen = frei drehen (15°-Schritte, Alt = frei)',`<path d="M${a-4.5} ${y+1.5}A4.8 4.8 0 1 1 ${a+1.5} ${y+4.6}" fill="none" stroke="#0a84ff" stroke-width="1.6" pointer-events="none"/><path d="M${a+1.5} ${y+1.6}l0 3.2 3 .2" fill="none" stroke="#0a84ff" stroke-width="1.6" pointer-events="none"/>`)+
  (mir?k(b,mir,'pointer','Spiegeln (links/rechts)',`<path d="M${b} ${y-6}v12M${b-2} ${y-4}l-4 4 4 4zM${b+2} ${y-4}l4 4-4 4z" fill="#0a84ff" stroke="#0a84ff" stroke-width="1" pointer-events="none"/>`):'')}
// Drehwinkel beim Ziehen, gerechnet ab der Richtung, in die der Griff herausgezogen wurde (der Griff sitzt in der Mitte). null = noch zu nah an der Mitte
function drehZug(D,c,p){const v=sub(p,c);if(D.w0==null){if(len(v)*C.pv.s<24)return null;D.w0=Math.atan2(v[1],v[0])/DEGR}return Math.atan2(v[1],v[0])/DEGR-D.w0}
function symGrips(s){const S=SYM[s.s];if(!S)return'';const [w,d]=symSize(s),r=Math.hypot(w,d)/2*C.pv.s,c=C.W2S(s.p);
 return(r<30?'':`<rect class="grip" data-zg="m" x="${c[0]-6}" y="${c[1]+15}" width="12" height="12" fill="#fff" stroke="#0a84ff" stroke-width="2" style="cursor:move"/>`)+mittenGriffe(c,r,'data-zg="rot"',S.sy||S.el?'':'data-zg="mir"')}
C.Z2LIB={LA,SCH};// mod:plankopf2 Linienstile/Füllmuster erweiterbar
C.SYMB={mittenGriffe,mittenLage,drehZug,SYM,geoS,symSize,symXf,symPlace,symCol,get symMir(){return symMir},get st(){return st}/* mod:velo3 Werkzeugzustand (Ziehen einer Velo-Reihe) */};// mod:symbole – für mod/symbole.js
C.SYMB.icon=k=>symIcon(k);C.SYMB.pick=k=>{if(st.sym!==k){st.rot=0;st.mir=false}st.sym=k;if(C.tool!=='symbol')C.setTool('symbol');C.renderProps();C.toolOpt();zHint()};// mod:leiste – Galerie «Symbol» in der Leiste
const symMir=el=>{const S=SYM[el.s]||{};if(S.sy){C.say((S.n||'Symbol')+' ist symmetrisch – Spiegeln ändert nichts. Drehen: Pfeil am Symbol.');return false}el.mir=!el.mir;return true};

/* ---------- Zeichnen ---------- */
function dash(la){const T=C.T;return la==='strich'?` stroke-dasharray="${T(3).toFixed(2)} ${T(1.5).toFixed(2)}"`:la==='strichpunkt'?` stroke-dasharray="${T(6).toFixed(2)} ${T(1).toFixed(2)} ${T(.4).toFixed(2)} ${T(1).toFixed(2)}"`:C.lstilDash?C.lstilDash(la):''}// mod:plankopf2 eigene Linienstile
function patDefs(){const k=C.ppmm(),H=C.HATCH;let s='';
 const lin=(id,a,ang,col,w,cross,bg)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${a}" height="${a}" patternTransform="rotate(${ang})"><rect width="${a}" height="${a}" fill="${bg||'#fff'}"/><line x1="0" y1="0" x2="0" y2="${a}" stroke="${col}" stroke-width="${w}"/>${cross?`<line x1="0" y1="0" x2="${a}" y2="0" stroke="${col}" stroke-width="${w}"/>`:''}</pattern>`;
 for(const [m] of SCH){const h=H[m];const id='zh_'+m;
  if(h){const a=Math.max(3,h.a?h.a*k:3),w=Math.max(.5,(h.st||.13)*k);if(h.m==='kreuz')s+=lin(id,a,h.w||45,h.s,w,1,h.g);else if(h.m==='linie')s+=lin(id,a,h.w||45,h.s,w,0,h.g);else if(h.m==='quer')s+=lin(id,a,0,h.s,w,0,h.g)}
  else if(m==='diag')s+=lin(id,Math.max(3,1.5*k),45,'#111',Math.max(.5,.13*k));
  else if(m==='kreuz')s+=lin(id,Math.max(3,1.8*k),45,'#111',Math.max(.5,.13*k),1);
  else if(C.fmDef&&C.fmDef(m)){s+=C.fmDef(m,id,k)}// mod:plankopf2 eigene Füllmuster
  else if(m==='punkte'){const a=Math.max(3,1.2*k),r=Math.max(.5,.15*k);s+=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${a}" height="${a}"><rect width="${a}" height="${a}" fill="#fff"/><circle cx="${a/4}" cy="${a/4}" r="${r}" fill="#111"/><circle cx="${a*3/4}" cy="${a*3/4}" r="${r*.8}" fill="#111"/></pattern>`}}
 return'<defs>'+s+'</defs>'}
function fillOf(m){const h=C.HATCH[m];if(m==='leer')return'none';if(m==='grau')return'#c8c8c8';if(h&&h.m==='voll')return h.g;return`url(#zh_${m})`}
const colOf=(e,isS)=>isS?'#0a84ff':(C.phCol(e)||'#111');
const D=pts=>pts.map((q,i)=>(i?'L':'M')+C.P(q)).join('');
function textSvg(e,col){const p=e.pts,fs=C.T(e.h||2.5);let o='';const ar=C.pm(2.2);
 if(p.length>=2){o+=`<path d="${D(p)}" fill="none" stroke="${col}" stroke-width="${C.lw(e.sw||.18)}"/>`;
  const u=sub(p[0],p[1]),L0=len(u);if(L0>1e-6){const v=mul(u,1/L0),n=[-v[1],v[0]],b=sub(p[0],mul(v,ar));o+=`<polygon points="${C.PL([p[0],add(b,mul(n,ar*.3)),sub(b,mul(n,ar*.3))])}" fill="${col}"/>`}}
 const tp=p[p.length-1],q=C.W2S(tp),right=p.length<2||tp[0]>=p[p.length-2][0];
 o+=`<text x="${(q[0]+(right?1:-1)*C.T(.8)).toFixed(2)}" y="${(q[1]+fs*.35).toFixed(2)}" font-size="${fs.toFixed(2)}" font-family="${C.FONT}" fill="${col}" text-anchor="${right?'start':'end'}">${esc(e.txt||'')}</text>`;return o}
function drawZ(e,isS){const col=colOf(e,isS);let o='';
 if(e.t==='text')o+=textSvg(e,col);
 else for(const [pts,zu] of geoZ(e)){const d=D(pts)+(zu?'Z':'');
  if(e.t==='schraff')o+=`<path d="${d}" fill="${fillOf(e.sch||'diag')}" stroke="none"/>`;
  if(e.t!=='schraff'||(e.rand!==false))o+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="${C.lw(e.sw||.25)}"${dash(e.la)} stroke-linejoin="round"/>`}
 // Trefferfläche
 const hit=e.t==='schraff'?`<path data-id="${e.id}" d="${D(e.pts)}Z" fill="transparent" stroke="transparent" stroke-width="10"/>`:geoZ(e).map(([pts,zu])=>`<path data-id="${e.id}" d="${D(pts)}${zu?'Z':''}" fill="none" stroke="transparent" stroke-width="10" pointer-events="stroke"/>`).join('');
 let tb='';if(e.t==='text'){const q=C.W2S(e.pts[e.pts.length-1]),fs=C.T(e.h||2.5),w=Math.max(20,(e.txt||'').length*fs*.55),right=e.pts.length<2||e.pts[e.pts.length-1][0]>=e.pts[e.pts.length-2][0];tb=`<rect data-id="${e.id}" x="${right?q[0]:q[0]-w}" y="${q[1]-fs}" width="${w}" height="${fs*1.4}" fill="transparent"/>`}
 return o+hit+tb}
function drawS(e,isS){const G=geoS(e);if(!G.box)return'';/* mod:symbole2 unbekanntes Symbol */const col=symCol(e,isS),da=e.ab&&!isS?dash('strich'):'';/* mod:symbole */const lo=!isS&&C.symbole3&&C.symbole3.fein(e);/* mod:symbole3 Möbel und Schränke fein und gestrichelt */let o=`<g data-sym="${e.s}"${lo?' data-lose="1"':''}>`;
 o+=`<polygon data-id="${e.id}" points="${C.PL(G.box)}" fill="${isS?'#0a84ff14':'transparent'}"/>`;
 for(const l of G.L){if(l.fill){o+=`<polygon points="${C.PL(l.pts)}" fill="${col}" pointer-events="none"/>`;continue}
  o+=`<path d="${D(l.pts)}${l.zu?'Z':''}" fill="${l.fu?col:'none'}"${l.fu?` fill-opacity="${l.fu}"`:''} stroke="${col}" stroke-width="${C.lw(lo?.1:l.thin===1||l.thin===2?.13:.25)}"${da||(lo&&l.thin!==2?` stroke-dasharray="${C.T(.9).toFixed(2)} ${C.T(.6).toFixed(2)}"`/* Christian 25.12.2026: loses Möbel ganz gestrichelt, auch Kissen und Decke */:'')||(l.thin===3?dash('strich'):l.thin===4?dash('strichpunkt'):l.thin===2?` stroke-dasharray="${C.T(1.2).toFixed(2)} ${C.T(.8).toFixed(2)}"`:'')} stroke-linejoin="round" pointer-events="none"/>`}// mod:sennhof: thin=2 verdeckt (gestrichelt)
 for(const t of G.T){const q=C.W2S(t.p),fs=t.h*C.pv.s;if(fs>4)o+=`<text x="${q[0]}" y="${q[1]+fs*.35}" font-size="${fs}" font-family="${C.FONT}" text-anchor="${t.a||'middle'}" fill="${col}" pointer-events="none">${esc(t.s)}</text>`}/* mod:symbole2 */
 return o+'</g>'}
const grip=(q,i)=>{const c=C.W2S(q);return`<circle class="grip" data-zg="${i}" cx="${c[0]}" cy="${c[1]}" r="6" fill="#fff" stroke="#0a84ff" stroke-width="2" style="cursor:move"/>`};
const isMine=id=>id&&(id.startsWith('ZE')||id.startsWith('ZS'));
function preview(){if(!st.cur||!((C.tool==='zeichnen')||(C.tool==='symbol')))return'';let o='<g class="grip hint" pointer-events="none">';const cur=st.cur;
 if(st.snap&&st.snap.kind){const c=C.W2S(cur);o+=`<rect x="${c[0]-5}" y="${c[1]-5}" width="10" height="10" fill="none" stroke="#e5484d" stroke-width="1.5"/>`}
 if(C.tool==='symbol'){const pl=st.pl||{p:cur,rot:st.rot};o+=drawS({id:'_',s:st.sym,p:pl.p,rot:pl.rot,mir:st.mir,w:pl.w||SYM[st.sym]&&SYM[st.sym].w},false).replace(/data-id="_"/,'');if(pl.lab){const c=C.W2S(cur);o+=`<text x="${c[0]+12}" y="${c[1]-10}" font-size="11" font-family="${C.FONT}" fill="#0a84ff">${pl.lab}</text>`}return o+'</g>'}// mod:symbole
 const p=st.pts.concat([cur]);if(st.pts.length){const t=st.zt;let e={t,pts:p,la:st.la,sw:st.sw,sch:st.sch,txt:'Text',h:2.5};
  if(t==='bogen'&&p.length===2)e={t:'linie',pts:p,la:st.la,sw:st.sw};if(t==='text')e.pts=p;
  o+=drawZ(Object.assign({id:'_'},e),true).replace(/data-id="_"/g,'')}
 return o+'</g>'}
C.HOOKS.planDraw.push(lv=>{const M=C.M;let o=patDefs();
 for(const e of (M[KZ]||[]).filter(e=>e.lv===lv&&e.t==='schraff'))o+=drawZ(e,C.sel===e.id||C.hl.has(e.id));
 for(const e of (M[KS]||[]).filter(e=>e.lv===lv))o+=drawS(e,C.sel===e.id||C.hl.has(e.id));
 for(const e of (M[KZ]||[]).filter(e=>e.lv===lv&&e.t!=='schraff'))o+=drawZ(e,C.sel===e.id||C.hl.has(e.id));
 const s=C.sel&&C.findAny(C.sel);
 if(s&&isMine(C.sel)&&s.lv===lv){if(s.pts)o+=s.pts.map((q,i)=>grip(q,i)).join('');else if(s.p)o+=symGrips(s)}
 return o+preview()});

/* ---------- Fang ---------- */
function mySnap(p,e,ignore){const tol=10/C.pv.s;let best=null,bd=tol;const lv=C.M.cur;
 for(const z of C.M[KZ]||[]){if(z.lv!==lv||z===ignore)continue;const c=z.t==='kreis'?[z.pts[0]]:z.pts.slice();if(z.t==='rechteck'){const [a,b]=z.pts;c.push([a[0],b[1]],[b[0],a[1]])}for(const q of c){const d=len(sub(q,p));if(d<bd){bd=d;best=q}}}
 for(const s of C.M[KS]||[]){if(s.lv!==lv||s===ignore)continue;for(const q of geoS(s).box){const d=len(sub(q,p));if(d<bd){bd=d;best=q}}}
 if(best)return{p:[...best],kind:'pt'};
 const sn=C.snapPoint(p,{faces:true,ends:true});let q=sn.p;
 const prev=st.drag&&st.drag.fix?st.drag.fix:st.pts[st.pts.length-1];
 if(prev&&!st.drag&&C.tool==='zeichnen'&&C.fang2&&len(sub(p,prev))*C.pv.s<5)return{p:[...prev],kind:null};// mod:bad3 Doppelklick am letzten Punkt bleibt genau dort (Fang darf ihn nicht versetzen)
 if(prev&&!sn.kind&&!(e&&e.altKey)&&C.tool==='zeichnen'&&C.fang2&&len(sub(q,prev))>.08){const r=C.fang2.richt(prev,sn,e,p);if(r&&r.p){C.bad3F2=r;return{p:r.p,kind:null,f2:r.f2,lab:r.lab}}}C.bad3F2=null;// mod:bad3 Winkelfang ∥/⟂ an Wänden auch für Linie/Polylinie
 if(prev&&!sn.kind&&!(e&&e.altKey)&&C.tool!=='symbol'){const d=sub(q,prev),an=Math.atan2(d[1],d[0]),s=Math.PI/4,r=Math.round(an/s)*s;if(Math.abs(an-r)<.12){const Ln=Math.round(len(d)/C.gs())*C.gs();q=add(prev,[Math.cos(r)*Ln,Math.sin(r)*Ln])}}
 return{p:q,kind:sn.kind}}

/* ---------- Werkzeuge ---------- */
C.TOOLS.push(['zeichnen','Zeichnen','L','<path d="M4 19L19 4"/><path d="M4 12a8 8 0 0 1 8-8" opacity=".6"/><circle cx="16" cy="16" r="3"/>'],['symbol',(C.BIB_NAME=C.BIB_NAME||'Symbol'),'Y',/* Name des Knopfs an einer Stelle (Christian 23.12.2026, «Bibliothek» ist schon die Büro-Bibliothek (mod/biblio), Name offen) */'<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M7 9V6h10v3"/><circle cx="12" cy="14.5" r="2.5"/>']);
let lastTool=null;
function hint(t){const h=$('#hint');if(!h)return;h.textContent=t;h.style.opacity=1;clearTimeout(hint.tm);hint.tm=setTimeout(()=>{h.style.opacity=0},9000)}
function zHint(){if(C.tool==='zeichnen'){const s=SUB.find(x=>x[0]===st.zt);hint(s[1]+': '+(st.pts.length?st.pts.length+' Punkt(e) · ':'')+s[2]+' · Esc bricht ab · Alt = freier Winkel')}
 else if(C.tool==='symbol')hint((SYM[st.sym]?SYM[st.sym].n:'Symbol')+': klicken = setzen'+(SYM[st.sym]&&SYM[st.sym].wand?' · an der Wand richtet es sich selbst aus':'')+' · Ecken/Kanten fangen · Leertaste/Tab = drehen 90° · Alt = frei')}
C.HOOKS.toolOpt.push(tool=>{if(tool!==lastTool){st.pts=[];st.cur=null;st.snap=null;st.pl=null;lastTool=tool;setTimeout(()=>{if(tool==='zeichnen'||tool==='symbol')zHint();if(!C.sel)C.renderProps()},0)}
 if(tool==='zeichnen'){let h='<div class="zsub">'+SUB.map(s=>`<button class="tpl ${s[0]===st.zt?'on':''}" data-zt="${s[0]}" title="${s[1]}: ${s[2]}">${s[0]==='text'?'Text':s[1]}</button>`).join('')+'</div>';
  h+=`<div class="zrow"><select data-zo="la" title="Linienart">${LA.map(l=>`<option value="${l[0]}" ${l[0]===st.la?'selected':''}>${l[1]}</option>`).join('')}</select><select data-zo="sw" title="Strichstärke SIA 400">${SW.map(w=>`<option value="${w}" ${w===st.sw?'selected':''}>${w.toFixed(2)} mm</option>`).join('')}</select></div>`;
  if(st.zt==='schraff')h+=`<div class="zrow"><select data-zo="sch" title="Schraffur">${SCH.map(s=>`<option value="${s[0]}" ${s[0]===st.sch?'selected':''}>${s[1]}</option>`).join('')}</select></div>`;
  return h}
 if(tool==='symbol')return`<h4>${esc(C.BIB_NAME)}</h4><p class="sub">${esc(SYM[st.sym].n)}${st.rot?' · '+st.rot+'°':''}${st.mir?' · gespiegelt':''}</p><div class="seg"><button data-zr="1">Drehen 90°</button><button data-zm="1">Spiegeln</button></div><p class="sub">Auswahl rechts in der Palette.</p>`;
});
$('#topt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.zt){st.zt=b.dataset.zt;st.pts=[];C.toolOpt();zHint();C.renderPlan()}
 if(b.dataset.zr){st.rot=(st.rot+90)%360;C.toolOpt();C.renderPlan()}
 if(b.dataset.zm){st.mir=!st.mir;C.toolOpt();C.renderPlan()}});
$('#topt').addEventListener('change',e=>{const k=e.target.dataset.zo;if(!k)return;st[k]=k==='sw'?+e.target.value:e.target.value;e.target.blur();C.toolOpt();
 const s=C.sel&&isMine(C.sel)&&C.findAny(C.sel);if(s&&s.t){if(k==='sch'&&s.t!=='schraff'){}else{s[k]=st[k];C.commit()}}});

function mk(o){const e=Object.assign({id:C.nid('ZE'),lv:C.M.cur},o);C.M[KZ].push(e);C.commit();return e}
function finish(){const t=st.zt,p=st.pts;
 if((t==='pline'&&p.length>=2)||(t==='schraff'&&p.length>=3)){const e=mk({t,pts:p.slice(),la:st.la,sw:t==='schraff'?Math.min(st.sw,.25):st.sw,...(t==='schraff'?{sch:st.sch}:{})});st.pts=[];zHint();C.say((t==='schraff'?'Schraffur':'Polylinie')+' gezeichnet. Mit Wählen anklicken = ändern.');return e}
 st.pts=[];C.renderPlan();zHint()}
function clickZ(q,e){const t=st.zt,p=st.pts;
 if(p.length&&len(sub(q,p[p.length-1]))<1e-4&&!(t==='pline'||t==='schraff'))return;
 if((t==='pline'||t==='schraff')&&p.length>=2&&len(sub(q,p[0]))<8/C.pv.s){if(t==='pline'){const el=mk({t,pts:p.slice(),zu:true,la:st.la,sw:st.sw});st.pts=[];return}return finish()}
 if((t==='pline'||t==='schraff')&&p.length&&len(sub(q,p[p.length-1]))<1e-4)return finish();
 p.push(q);const need={linie:2,bogen:3,kreis:2,rechteck:2,text:3}[t];
 if(need&&p.length>=need){const pts=p.slice();st.pts=[];
  if(t==='kreis'&&len(sub(pts[1],pts[0]))<.005)return;
  if(t==='rechteck'&&(Math.abs(pts[0][0]-pts[1][0])<.005||Math.abs(pts[0][1]-pts[1][1])<.005))return;
  if(t==='bogen'&&!circ3(...pts)){C.say('Die drei Punkte liegen auf einer Geraden.');return}
  const el=mk(t==='text'?{t,pts,txt:'Text',h:2.5,sw:.18}:{t,pts,la:st.la,sw:st.sw});
  if(t==='text'){C.setTool('sel');C.select(el.id);setTimeout(()=>{const i=$('#props [data-zk="txt"]');if(i){i.focus();i.select()}},30)}}
 zHint();C.renderPlan()}
function setSym(q,pl){const S=SYM[st.sym];pl=pl||{p:q,rot:st.rot};const e={id:C.nid('ZS'),lv:C.M.cur,s:st.sym,p:pl.p,rot:pl.rot,mir:st.mir};if(S.vw)e.w=pl.w||S.w;if(C.wandmoebel)C.wandmoebel.setzen(e,pl);/* mod:wandmoebel */if(S.neu)S.neu(e);/* mod:lift Bürostandard */if(S.nr)e.nr=1+Math.max(0,...(C.M[KS]||[]).filter(x=>x.s===e.s&&x.lv===e.lv).map(x=>+x.nr||0));/* mod:symbole */C.M[KS].push(e);let zus='';for(const f of C.HOOKS.symGesetzt||[])zus+=f(e)||'';/* mod:vorwandstd */C.commit();C.say(S.n+' gesetzt'+(pl.wall?', an der Wand ausgerichtet':'')+'.'+zus+' Anklicken: Pfeil dreht, ziehen verschiebt.')}

C.HOOKS.down.push((e,p)=>{if(C.viewMode!=='plan')return false;
 const g=e.target.closest&&e.target.closest('[data-zg]');
 if(g&&e.button===0&&C.sel&&isMine(C.sel)){const el=C.findAny(C.sel);const i=g.dataset.zg;C.svg.setPointerCapture(e.pointerId);
  if(i==='rot'||i==='mir'){st.drag={el,i,p0:p,o:JSON.parse(JSON.stringify(el)),moved:false};return true}// mod:symbole
  st.drag={el,i,p0:p,o:JSON.parse(JSON.stringify(el)),fix:i==='m'||!el.pts?null:(el.pts[(+i)-1]||null),moved:false};return true}
 if(C.tool==='sel'&&e.button===0&&!e.shiftKey){const id=C.hitId(e);if(isMine(id)&&!(C.hl.size>1&&C.hl.has(id))){const el=C.findAny(id);C.select(id);C.svg.setPointerCapture(e.pointerId);st.drag={el,i:'all',p0:p,o:JSON.parse(JSON.stringify(el)),moved:false};return true}return false}
 if(C.tool!=='zeichnen'&&C.tool!=='symbol')return false;
 if(e.button!==0)return false;
 if(C.tool==='symbol'){setSym(p,symPlace(p,{s:st.sym,rot:st.rot,mir:st.mir,w:SYM[st.sym].w,free:e.altKey}));return true}// mod:symbole
 const s=mySnap(p,e);
 clickZ(s.p,e);return true});
C.HOOKS.move.push((e,p)=>{if(C.viewMode!=='plan')return false;
 if(st.drag){const d=st.drag,el=d.el;let q;
  if(d.i==='mir')return true;
  if(d.i==='rot'){if(!d.moved&&len(sub(p,d.p0))*C.pv.s<5)return true;const z=drehZug(d,el.p,p);if(z==null)return true;let a=(d.o.rot||0)+z;if(!e.altKey)a=Math.round(a/15)*15;el.rot=Math.round(((a%360)+360)%360*100)/100;d.moved=true;C.say('Drehung '+el.rot+'°');C.renderPlan();return true}
  if((d.i==='all'||d.i==='m')&&el.s&&SYM[el.s]){const v=sub(p,d.p0),pl=symPlace(add(d.o.p,v),{s:el.s,rot:d.o.rot,mir:el.mir,w:C.wandmoebel.zugW(el)/* mod:wandmoebel */,d:el.d/* mod:symbole2 */,ign:el,free:e.altKey||!SYM[el.s].wand&&false});if(len(v)*C.pv.s<3&&!d.moved)return true;C.wandmoebel.zug(el,pl);el.p=pl.p;el.rot=pl.rot;C.wandmoebel.setzen(el,pl);d.moved=true;C.renderPlan();return true}// mod:symbole
  if(d.i==='all'||d.i==='m'){let v=sub(p,d.p0);v=[Math.round(v[0]/C.gs())*C.gs(),Math.round(v[1]/C.gs())*C.gs()];if(len(v)<1e-6&&!d.moved)return true;
   if(d.o.pts)el.pts=d.o.pts.map(x=>add(x,v));if(d.o.p)el.p=add(d.o.p,v);d.moved=true}
  else{q=mySnap(p,e,el).p;const i=+d.i;if(el.t==='kreis'&&i===0){const v=sub(q,d.o.pts[0]);el.pts=d.o.pts.map(x=>add(x,v))}else el.pts[i]=q;d.moved=true}
  C.renderPlan();return true}
 if(C.tool!=='zeichnen'&&C.tool!=='symbol')return false;
 if(C.tool==='symbol'){st.cur=p;st.snap=null;st.pl=symPlace(p,{s:st.sym,rot:st.rot,mir:st.mir,w:SYM[st.sym].w,free:e.altKey});C.renderPlan();return true}// mod:symbole
 const s=mySnap(p,e);st.cur=s.p;st.snap=s;C.renderPlan();return true});
C.HOOKS.up.push((e,p)=>{if(!st.drag)return false;const d=st.drag;st.drag=null;
 if(d.i==='rot'&&!d.moved){d.el.rot=(Math.round((d.el.rot||0)/90)*90+90)%360;C.commit();C.say('Um 90° gedreht. Pfeil ziehen = frei drehen.');return true}// mod:symbole
 if(d.i==='mir'){if(symMir(d.el)){C.commit();C.say('Gespiegelt.')}else C.refresh();return true}
 if(d.moved)C.commit();else C.losgelassen();return true});
C.HOOKS.dbl.push((e,p)=>{if(C.tool!=='zeichnen')return false;if(st.zt==='pline'||st.zt==='schraff'){// Doppelklick setzt zwei Punkte am selben Ort
 while(st.pts.length>1&&len(sub(st.pts[st.pts.length-1],st.pts[st.pts.length-2]))<1e-4)st.pts.pop();finish()}return true});
C.HOOKS.keys.push((e,k)=>{
 if(C.tool==='zeichnen'){if(k==='enter'){finish();return true}if(k==='escape'&&st.pts.length){if((st.zt==='pline'&&st.pts.length>=2)||(st.zt==='schraff'&&st.pts.length>=3))finish();else{st.pts=[];C.renderPlan();zHint()}return true}}
 const s=C.sel&&isMine(C.sel)&&C.findAny(C.sel);
 if((k===' '||(k==='tab'&&C.tool==='symbol'))&&(C.tool==='symbol'||(s&&s.s))){e.preventDefault();// mod:symbole: R bleibt Raum-Werkzeug, Tab/Leertaste drehen
 if(C.tool==='symbol'){st.rot=(st.rot+90)%360;C.toolOpt();C.renderPlan()}else{s.rot=((s.rot||0)+90)%360;C.commit()}return true}
 return false});

/* ---------- Eigenschaften und Palette rechts ---------- */
const row=(l,h)=>C.row(l,h),sel=(k,v,arr)=>`<select data-zk="${k}">${arr.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select>`;
const numI=(k,v,step=1)=>`<input type="number" data-zk="${k}" value="${v}" step="${step}">`;
const phase=e=>(!umbP()&&!e.ab&&e.ph!=='b'?'':row('Status',sel('ph',e.ab?'ab':e.ph==='b'?'b':'n',[['b','Bestand'],['n','Neu (rot)'],['ab','Abbruch (gelb)']])))/* mod:phasen2 Neubau ohne Status */+(e.var?row('Variante',`<output>${esc(e.var)}</output>`):'');
function palette(){const gs={};for(const [k,S] of Object.entries(SYM))for(const g of [S.g,...(S.g2||[])])(gs[g]=gs[g]||[]).push([k,S]);// mod:symbole g2
 return`<p class="ttl">Symbole</p><p class="sub">Massstäblich. Wählen, dann im Plan klicken: an der Wand richtet es sich von selbst aus, Ecken und Kanten fangen. Leertaste/Tab dreht, Alt = frei.</p>`+Object.entries(gs).map(([g,l])=>`<h4 style="margin:8px 0 2px">${esc(g)}</h4><div class="zpal">`+l.map(([k,S])=>`<button class="tpl ${k===st.sym?'on':''}" data-zsym="${k}" title="${esc(S.n)}">${symIcon(k)}<span>${esc(S.n)}</span></button>`).join('')+'</div>').join('')}
function symIcon(k){if(SYM[k].ic)return SYM[k].ic;/* mod:einrichtung eigenes Bild (Baustelle) */const S=SYM[k],w=S.el?1:S.w,d=S.el?1:S.d,sc=26/Math.max(w,d),o=[];const tx=q=>[(q[0]*sc+(30-w*sc)/2).toFixed(1),(q[1]*sc+(30-d*sc)/2).toFixed(1)].join(',');
 for(const q of S.draw(w,d)){let pts=null,zu=1;if(q[0]==='r')pts=rrect(q[1],q[2],q[3],q[4],q[6]);else if(q[0]==='l'){pts=q[1];zu=0}else if(q[0]==='e')pts=ell(q[1],q[2],q[3],q[4],20);else if(q[0]==='c')pts=ell(q[1],q[2],q[3],q[3],16);else if(q[0]==='f'){o.push(`<polygon points="${q[1].map(tx).join(' ')}" fill="#333"/>`);continue}
  if(pts)o.push(`<${zu?'polygon':'polyline'} points="${pts.map(tx).join(' ')}" fill="none" stroke="#333" stroke-width="${q[0]==='r'&&!q[5]?1.1:.6}"/>`)}
 return`<svg viewBox="0 0 30 30" width="30" height="30" style="flex:none;background:#fff;border-radius:4px">${o.join('')}</svg>`}
C.HOOKS.props.push((el,id)=>{
 if(!el&&C.tool==='symbol')return palette();
 if(!el||!isMine(id))return null;
 if(id.startsWith('ZS')){const S=SYM[el.s]||{n:el.s};let h=`<p class="ttl">${esc(S.n)}</p><p class="sub">Symbol ${esc(S.g||'')}${S.el?' (Grösse nach Massstab)':', massstäblich'}</p>`+// mod:symbole: Drehen/Spiegeln nur hier (eine Zeile), im Plan über die Griffe
  row('Drehung °',`<span class="zrot">${numI('rot',Math.round((el.rot||0)*100)/100,15)}<button class="ib" data-za="rot" title="90° drehen (Leertaste)">↻ 90°</button><button class="ib" data-za="mir" ${S.sy?'disabled title="symmetrisch – Spiegeln ändert nichts"':'title="links/rechts spiegeln"'}>⇋ Spiegeln</button></span>`)+(S.vw?row((S.wl||'Breite')/* mod:aussen Länge, Kronen-Ø */+' cm',numI('w',Math.round((el.w||S.w)*1000)/10,.5)):'')+(S.vd?row('Tiefe cm',numI('d',Math.round((el.d||S.d)*1000)/10,.5)):'')/* mod:symbole2 */+(S.nr?row('Nummer',`<input data-zk="nr" value="${esc(el.nr||'')}">`):'')+phase(el)+
  `<div class="btns"><button class="ib rot" data-za="del">Löschen</button></div><p class="sub">Im Plan: Pfeil anklicken = 90°, ziehen = frei drehen${S.sy?'':', ⇋ = spiegeln'}. Symbol ziehen verschiebt (fängt an Wand, Ecken, Kanten).</p>`;return h}
 const nm=(SUB.find(s=>s[0]===el.t)||[0,el.t])[1];let h=`<p class="ttl">${esc(nm)}</p><p class="sub">2D-Zeichnung, nur im Grundriss</p>`;
 if(el.t==='text')h+=row('Text',`<input data-zk="txt" value="${esc(el.txt||'')}">`)+row('Schrift mm',sel('h',el.h||2.5,[[1.8,'1.8'],[2.5,'2.5'],[3.5,'3.5'],[5,'5.0']]));
 else{h+=row('Linienart',sel('la',el.la||'voll',LA))+row('Strichstärke',sel('sw',el.sw||.25,SW.map(w=>[w,w.toFixed(2)+' mm'])))}
 if(el.t==='schraff')h+=row('Schraffur',sel('sch',el.sch||'diag',SCH))+row('Fläche',`<output>${fm(Math.abs(C.polyArea(el.pts)))} m²</output>`);
 // mod:eingabe Längen in der Büro-Einheit (m oder cm), mm-genau, tolerant («923cm», «9.23m», «9,23»)
 const EH=C.einheit?C.einheit():'cm',lenI=(k,v)=>C.lenIn?`<input data-zk="${k}" inputmode="decimal" autocomplete="off" value="${C.lenIn(v)}">`:numI(k,Math.round(v*1000)/10,.5);
 if(el.t==='linie')h+=row('Länge '+EH,lenI('len',len(sub(el.pts[1],el.pts[0]))));
 if(el.t==='kreis')h+=row('Radius '+EH,lenI('rad',len(sub(el.pts[1],el.pts[0]))));
 if(el.t==='rechteck')h+=row('Breite '+EH,lenI('rb',Math.abs(el.pts[1][0]-el.pts[0][0])))+row('Tiefe '+EH,lenI('rh',Math.abs(el.pts[1][1]-el.pts[0][1])));
 h+=phase(el)+`<div class="btns"><button class="ib rot" data-za="del">Löschen</button></div><p class="sub">Ziehen verschiebt, Griffe ändern die Punkte. Entf löscht, Ctrl+Z zurück.</p>`;return h});
$('#props').addEventListener('click',e=>{const b=e.target.closest('[data-zsym],[data-za]');if(!b)return;
 if(b.dataset.zsym){if(st.sym!==b.dataset.zsym){st.rot=0;st.mir=false}/* mod:symbole */st.sym=b.dataset.zsym;C.renderProps();C.toolOpt();zHint();return}
 const el=C.sel&&C.findAny(C.sel);if(!el)return;const a=b.dataset.za;
 if(a==='del'){C.del(C.sel);C.sel=null;C.commit();return}
 if(a==='rot'){el.rot=((el.rot||0)+90)%360;C.commit()}if(a==='mir'){if(symMir(el))C.commit()}});
$('#props').addEventListener('change',e=>{const k=e.target.dataset.zk;if(!k)return;const el=C.sel&&C.findAny(C.sel);if(!el||!isMine(C.sel))return;const v=e.target.value;let n=parseFloat(String(v).replace(',','.'));
 if(['len','rad','rb','rh'].includes(k)&&C.lenEin){const m=C.lenEin(v);if(m==null){C.say('Mass nicht erkannt – z. B. 9.23, 923cm oder 9,23 m.');C.renderProps();return}n=m*100}// mod:eingabe (n in cm wie bisher)
 if(k==='txt')el.txt=v;else if(k==='la'||k==='sch')el[k]=v;else if(k==='sw'||k==='h')el[k]=+v;else if(k==='ph'){el.ph=v==='n'?'n':'b';el.ab=v==='ab'||undefined;// mod:symbole Abbruch, Ansicht so stellen, dass man die Farbe sieht
  const pv=C.M.pv,ps=document.getElementById('phsel');if((v==='n'&&pv==='bestand')||(v==='ab'&&pv!=='umbau')){const id=el.id;C.commit();if(ps){ps.value='umbau';ps.onchange({target:{value:'umbau'}})}else{C.M.pv='umbau';C.refresh()}C.select(id);C.say(v==='ab'?'Abbruch: Ansicht auf Umbau gestellt, damit du es gelb siehst.':'Neu: Ansicht auf Umbau gestellt, damit du es rot siehst.');return}}
 else if(k==='nr')el.nr=v.trim();
 else if(k==='rot'&&isFinite(n))el.rot=((n%360)+360)%360;else if(k==='w'&&n>0)el.w=n/100;else if(k==='d'&&n>0)el.d=n/100;/* mod:symbole2 */
 else if(k==='len'&&n>0){const u=sub(el.pts[1],el.pts[0]),L0=len(u)||1;el.pts[1]=add(el.pts[0],mul(u,n/100/L0))}
 else if(k==='rad'&&n>0){const u=sub(el.pts[1],el.pts[0]),L0=len(u)||1;el.pts[1]=add(el.pts[0],mul(u,n/100/L0))}
 else if((k==='rb'||k==='rh')&&n>0){const ax=k==='rb'?0:1,sg=Math.sign(el.pts[1][ax]-el.pts[0][ax])||1;el.pts[1][ax]=el.pts[0][ax]+sg*n/100}
 else return;C.commit()});
// Palette-Stil
{const s=document.createElement('style');s.textContent='.zpal{display:grid;grid-template-columns:1fr 1fr;gap:4px}.zpal .tpl{display:flex;gap:6px;align-items:center;margin:0;padding:4px;font-size:11px;line-height:1.15}.zsub{display:grid;grid-template-columns:repeat(4,auto);gap:3px}.zsub .tpl{margin:0;padding:3px 5px;font-size:11px;text-align:center}.zrow{display:flex;gap:3px;margin-top:4px}.zrow select{flex:1;min-width:0;font-size:11px}.zrot{display:flex;flex-wrap:wrap;gap:3px;align-items:center;min-width:0}.zrot input{width:48px;flex:none}.zrot .ib{margin:0;padding:3px 6px;white-space:nowrap}.zrot .ib[disabled]{opacity:.4}';document.head.appendChild(s)}

const MAT=new Map();
/* ---------- 3D: einfache Körper für Sanitär, Küche, Möbel ---------- */
C.HOOKS.build3.push((model3,{li,pick})=>{const THREE=C.THREE,M=C.M,by=new Map();
 for(const e of M[KS]||[]){const S=SYM[e.s];if(!S||!S.b3||C.formen3&&C.formen3.hat(e)/* mod:formen3 echte Formen */)continue;const i=M.levels.findIndex(l=>l.id===e.lv);if(i<0||(C.cutTop&&i>li))continue;const z=M.levels[i].z,X=symXf(e),[w,dd]=symSize(e);// mod:symbole2 Tiefe
  for(const q of C.ausst?C.ausst.b3(e,S,w,dd):S.b3(w,dd)){/* mod:nassaus */const col=q[7];if(!by.has(col))by.set(col,{a:[],ids:[]});const b=by.get(col);
   const poly=q[0]==='p'?q[1].map(X):q[0]==='b'?[[q[1],q[2]],[q[3],q[2]],[q[3],q[4]],[q[1],q[4]]].map(X):ell(q[1],q[2],q[3],q[4],24).map(X);C.prism(b.a,b.ids,e.id,poly,z+q[5],z+q[6])}}
 for(const [col,b] of by){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.computeVertexNormals();
  const base=MAT.get(col)||MAT.set(col,new THREE.MeshStandardMaterial({color:col,roughness:col===WE?.35:.8,metalness:0})).get(col);const m=new THREE.Mesh(g,base);m.userData.std=base;m.userData.cap=C.capMat(base,'sym'+col);m.castShadow=true;m.receiveShadow=true;m.userData.ids=b.ids;m.userData.sym2d=1;model3.add(m);pick.push(m)}});

/* ---------- DXF ---------- */
C.HOOKS.dxf.push((lv,{LN,TX,O,pre})=>{const M=C.M,pl=(l,pts,zu)=>{for(let i=0;i<pts.length-(zu?0:1);i++)LN(l,O(pts[i]),O(pts[(i+1)%pts.length]))};
 for(const e of (M[KZ]||[]).filter(e=>e.lv===lv.id)){const l=pre+(e.t==='schraff'?'SCHRAFFUR':e.t==='text'?'TEXT':'ZEICHNUNG');
  for(const [pts,zu] of geoZ(e))pl(l,pts,zu);if(e.t==='text')TX(l,O(e.pts[e.pts.length-1]),(e.h||2.5)/1000*C.scale,e.txt||'')}
 for(const s of (M[KS]||[]).filter(e=>e.lv===lv.id)){const G=geoS(s);for(const x of G.L)pl(pre+'SYMBOL',x.pts,x.zu||x.fill);for(const t of G.T)TX(pre+'SYMBOL',O(t.p),t.h,t.s)}});

/* ---------- Befehlszeile ---------- */
C.HOOKS.commands.push(s=>{if(/^(zeichnen|2d|linie)$/.test(s)){C.setTool('zeichnen');return'Zeichnen: oben links Linie, Bogen, Kreis, Rechteck, Schraffur oder Text wählen.'}
 if(/^(symbol|symbole|möbel)$/.test(s)){C.setTool('symbol');C.renderProps();return'Symbol wählen (rechts), dann im Plan klicken.'}});
C.HOOKS.refresh.push(()=>{});
C.zeichnen2d={st,clickZ,finish,zHint:()=>zHint()};// mod:eingabe Zahleneingabe beim Zeichnen (mod/eingabe.js)
