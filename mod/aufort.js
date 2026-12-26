// mod:aufort – Bauteiltexte im Schnitt (Aussenwand, Boden, Dach, Hinweise) an einer freien Stelle (Christian 26.12.2026: «Beschriftung
// Aussenwand kann auch unten bei Brüstung sein, wo es keine anderen Elemente hat. Beschriftung soll auch nicht über andere Elemente
// stehen. Kann gut auch ausserhalb der Zeichnung sein.»).
//  · Eine Gruppe g[data-aufort] bringt ihre Texte und mögliche Stellen der Punkte mit: {id, A:[[[u,z],…],…], n: ohne Punkte, f: Farbe, r: Raumname im Rechteck}. Alle
//    Stellen sind richtig (der ganze Aufbau ist dort vorhanden), hier wird die mit dem besten Platz gewählt und die Hinweislinie gezeichnet.
//  · Der Text steht nie über Linien, Flächen, Massen oder anderen Texten; ist im Haus kein Platz, steht er ausserhalb.
//  · Gesucht wird einmal je Stand und Massstab, immer in der Auflösung des Planblatts (4 Bildpunkte je mm). Zoomen und Verschieben setzen
//    nur die gemerkte Lage: Bildschirm, Blatt und PDF sind gleich.
//  · Ziehen setzt den Text von Hand (M.aufOrt, Meter im Schnitt), Rechtsklick › «Lage automatisch» gibt ihn frei.
const C=window.CAD,H=C.HOOKS,LK=4,Z=2;// Z = Rasterpunkte je mm Papier
const LAGEN=new Map();let probe=false,ZUG=null;
const an=()=>C.viewMode==='schnitt'||C.viewMode==='ansicht',blick=()=>C.viewMode==='schnitt'?'s:'+C.secGet().id:'a:'+C.M.ans;
const key=()=>[blick(),C.scale,C.M.pv,C.M.av,!!C.chains,!!(C.aufTab&&C.aufTab())].join('|');
const frisch=()=>{const e=LAGEN.get(key());return e&&e.M===C.M&&e.ver===C.VER?e:null};
// Was im Schnitt steht: eine Änderung, die ihn nicht betrifft, sucht nicht neu (Grundriss → Schnitt bleibt schnell)
const stand=D=>JSON.stringify([D.items,D.cuts,C.M.aufOrt,C.M.rooms.map(r=>[r.name,r.nr,r.fb]),C.M.levels],(k,v)=>typeof v==='number'?Math.round(v*1000):k==='o'?v&&v.id:v);
const gruppen=()=>[...C.svg.querySelectorAll('g[data-aufort]')].map(g=>{let o=null;try{o=JSON.parse(g.dataset.aufort)}catch(e){}return o&&o.A&&o.A.length?{g,o,T:[...g.querySelectorAll('text')]}:null}).filter(q=>q&&q.T.length);
const nummern=G=>{const n={};for(const q of G){const i=n[q.o.id]=(n[q.o.id]||0)+1;q.id=q.o.id+(i>1?'#'+i:'');q.sig=q.T.map(t=>t.textContent).join('|')+JSON.stringify(q.o.A)}return G};
const fsV=T=>parseFloat(T[0].getAttribute('font-size')||T[0].parentNode.getAttribute('font-size'))||8;
const handKey=id=>blick()+'|'+id;

/* ---------- Karte des Schnitts: Flächen, Linien und Texte in Papier-mm ---------- */
function karte(D,G){const svg=C.svg,k=C.ppmm(),MZ=C.masszahl,o=C.W2S([0,0]),eigen=new Set();for(const q of G){eigen.add(q.g);for(const e of q.g.querySelectorAll('*'))eigen.add(e)}
 let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const i of D.items.concat(D.cuts)){const P=i.poly||i.pts||(i.u0!==undefined&&i.z0!==undefined?[[i.u0,i.z0],[i.u1,i.z1]]:[]);for(const q of P){a=Math.min(a,q[0]);c=Math.max(c,q[0]);b=Math.min(b,q[1]);d=Math.max(d,q[1])}}
 const m=1000/C.scale,hx0=a*m,hx1=c*m,hy0=-d*m,hy1=-b*m,R=70,x0=hx0-R,y0=hy0-R,W=Math.ceil((hx1-hx0+2*R)*Z),Hh=Math.ceil((hy1-hy0+2*R)*Z);
 const cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const x=cv.getContext('2d',{willReadFrequently:true});
 const inMm=()=>{const s=Z/k;x.setTransform(s,0,0,s,-(o[0]/k+x0)*Z,-(o[1]/k+y0)*Z)},lies=()=>{const p=x.getImageData(0,0,W,Hh).data,U=new Uint8Array(W*Hh);for(let i=0;i<U.length;i++)U[i]=p[i*4+3]>40?1:0;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,Hh);return U};
 x.fillStyle=x.strokeStyle='#000';
 // Flächen: alles Gefüllte, dazu weisse Möbel, Geräte und Autos
 inMm();for(const e of MZ.flaechen(svg,1)){if(eigen.has(e))continue;const t=e.tagName;let p=null;
   if(t==='rect'){const w=+e.getAttribute('width'),h=+e.getAttribute('height');p=new Path2D();p.rect(+e.getAttribute('x')||0,+e.getAttribute('y')||0,w||0,h||0)}
   else if(t==='path')p=new Path2D(e.getAttribute('d')||'');else{const P=(e.getAttribute('points')||'').trim();if(P)p=new Path2D('M'+P.replace(/\s+/g,'L')+'Z')}
   // Weiss räumt, was darunter liegt: ein Keller vor dem Terrain ist frei
   if(p){x.globalCompositeOperation=/^(#fff(fff)?|white)$/i.test(MZ.geerbt(e,'fill'))?'destination-out':'source-over';x.fill(p)}}
 x.globalCompositeOperation='source-over';
 for(const e of svg.querySelectorAll('g[data-sauto]')){try{const r=e.getBBox();if(r.width)x.fillRect(r.x,r.y,r.width,r.height)}catch(err){}}
 for(const i of D.items){if(i.t!=='p'&&i.t!=='d'&&i.t!=='w'&&i.t!=='s'&&i.t!=='k')continue;const P=i.pts||(i.u0!==undefined?[[i.u0,i.z0],[i.u1,i.z0],[i.u1,i.z1],[i.u0,i.z1]]:null);if(!P||P.length<3)continue;const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);
   if((Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys))>8)continue;x.beginPath();P.forEach((q,j)=>{const s=C.W2S(q);j?x.lineTo(s[0],s[1]):x.moveTo(s[0],s[1])});x.fill()}
 const F=lies();
 // Linien und Texte: dieselben Hindernisse wie bei den Masszahlen
 const S=new Set();for(const z of MZ.hindernisse(svg,eigen).G.values())for(const s of z)S.add(s);
 inMm();x.lineWidth=k*.6;x.beginPath();for(const s of S)if(!s.wem){x.moveTo(s.a[0],s.a[1]);x.lineTo(s.b[0],s.b[1])}x.stroke();const L=lies();
 inMm();x.lineWidth=k*1.1;x.beginPath();for(const s of S)if(s.wem){x.moveTo(s.a[0],s.a[1]);x.lineTo(s.b[0],s.b[1])}x.stroke();
 for(const t of svg.querySelectorAll('text.hint[font-weight="600"]')){try{const r=t.getBBox();x.fillRect(r.x,r.y,r.width,r.height)}catch(e){}}// Titel unter dem Schnitt
 const X=lies();
 // Summentafel über alles: ein Rechteck ist frei, wenn seine Summe 0 ist
 const SU=new Int32Array((W+1)*(Hh+1));for(let j=0;j<Hh;j++){let r=0;for(let i=0;i<W;i++){const n=j*W+i;r+=F[n]|L[n]|X[n];SU[(j+1)*(W+1)+i+1]=SU[j*(W+1)+i+1]+r}}
 const KA=[],LP=[],gx=v=>Math.round((v-x0)*Z),gy=v=>Math.round((v-y0)*Z);
 return{m,haus:[hx0,hy0,hx1,hy1],bild:(()=>{let u=1e9,v=1e9,w=-1e9,z=-1e9;for(let j=0;j<Hh;j+=2)for(let i=0;i<W;i+=2)if(L[j*W+i]||X[j*W+i]){u=Math.min(u,i);w=Math.max(w,i);v=Math.min(v,j);z=Math.max(z,j)}return[u/Z+x0,v/Z+y0,w/Z+x0,z/Z+y0]})(),
  frei(a,b,c,d){const i0=gx(a),j0=gy(b),i1=gx(c),j1=gy(d);if(i0<0||j0<0||i1>=W||j1>=Hh)return false;const w=W+1;if(SU[(j1+1)*w+i1+1]-SU[j0*w+i1+1]-SU[(j1+1)*w+i0]+SU[j0*w+i0]!==0)return false;for(const q of KA)if(q[0]<c&&q[2]>a&&q[1]<d&&q[3]>b)return false;for(const q of LP)if(q[0]>a&&q[0]<c&&q[1]>b&&q[1]<d)return false;return true},
  belegt(a,b,c,d){const i0=gx(a),j0=gy(b),i1=gx(c),j1=gy(d);if(i0<0||j0<0||i1>=W||j1>=Hh)return 1e9;let s=0;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const n=j*W+i;if(X[n])return 1e9;s+=F[n]+L[n]}return s},
  // Hinweislinie: nie über einen Text; Weg durch Bauteile kostet
  weg(p,q){const n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])*Z));let s=0;for(let i=0;i<=n;i++){const u=gx(p[0]+(q[0]-p[0])*i/n),v=gy(p[1]+(q[1]-p[1])*i/n);if(u<0||v<0||u>=W||v>=Hh)return 1e9;const j=v*W+u;if(X[j])return 1e9;if(F[j])s++}return s/Z},
  text(p){const u=gx(p[0]),v=gy(p[1]);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const n=(v+j)*W+u+i;if(X[n])return true}return false},
  // gesetzter Text und seine Hinweislinie sind für die nächsten besetzt
  setzen(b,Li){KA.push(b);const px=(u,v)=>{for(const w of [0,1]){const n=v*W+u+w;if(n>=0&&n<X.length)X[n]=1}};for(let j=gy(b[1]);j<=gy(b[3]);j++)for(let i=gx(b[0]);i<=gx(b[2]);i++)px(i,j);
   for(let q=1;q<Li.length;q++){const p=Li[q-1],r=Li[q],n=Math.max(1,Math.ceil(Math.hypot(r[0]-p[0],r[1]-p[1])*Z));for(let i=0;i<=n;i++){const m=[p[0]+(r[0]-p[0])*i/n,p[1]+(r[1]-p[1])*i/n];px(gx(m[0]),gy(m[1]));if(i%2===0||i===n)LP.push(m)}}}}}

/* ---------- Platz suchen ---------- */
const HAKEN=2;// waagrechtes Stück der Hinweislinie vor dem Text, mm
function masse(q){const k=C.ppmm(),fs=fsV(q.T)/k;let w=0;for(const t of q.T){let b=0;try{b=t.getComputedTextLength()}catch(e){}w=Math.max(w,(b||t.textContent.length*fs*k*.54)/k)}return{fs,lh:fs*1.2,w,h:q.T.length*fs*1.2}}
// Linie vom Punkt zum Kasten b (s=1: Text rechts der Linie)
function linie(P,b,s,lh){const xe=s>0?b[0]-.4:b[2]+.4,xk=xe-s*HAKEN,E=[P[0],P[P.length-1]].sort((p,q)=>Math.abs(p[0]-xk)+Math.abs(p[1]-(b[1]+b[3])/2)-Math.abs(q[0]-xk)-Math.abs(q[1]-(b[1]+b[3])/2)),a=E[0],y=Math.max(b[1]+lh/2,Math.min(b[3]-lh/2,a[1]));return[a,[xk,y],[xe,y]]}
// Raumname: im Raum, möglichst nahe an der Mitte, ohne Hinweislinie
function imRaum(K,q){const {w,h}=masse(q),[a,b,c,d]=q.o.r,P=q.o.A[0][0],x0=a*K.m+1,x1=b*K.m-1-w,y0=-d*K.m+1,y1=-c*K.m-1-h,mx=P[0]*K.m-w/2,my=-P[1]*K.m-h/2;let best=null,bc=1e9;
 for(let y=y0;y<=y1;y+=1)for(let x=x0;x<=x1;x+=1){const e=Math.hypot(x-mx,(y-my)*1.5);if(e<bc&&K.frei(x-.8,y-.3,x+w+.8,y+h+.3)){bc=e;best={i:0,s:1,x,y,b:[x,y,x+w,y+h],Li:[[x,y+h/2],[x+w,y+h/2]]}}}
 if(best)return best;// ganz frei ist nichts: nie über einem Text, möglichst wenig Linien und Flächen darunter
 for(let y=y0;y<=y1;y+=1)for(let x=x0;x<=x1;x+=1){const e=Math.hypot(x-mx,(y-my)*1.5)*.5+K.belegt(x-.4,y,x+w+.4,y+h);if(e<bc){bc=e;best={i:0,s:1,x,y,b:[x,y,x+w,y+h],Li:[[x,y+h/2],[x+w,y+h/2]]}}}return best}
function suche(K,q){if(q.o.r)return imRaum(K,q);const {fs,lh,w,h}=masse(q),A=q.o.A.map(P=>P.map(p=>[p[0]*K.m,-p[1]*K.m])),R=1.2;let best=null,bc=1e9;
 const B=K.bild;
 const S=A.map((P,i)=>{const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),u=Math.min(...ys),o=Math.max(...ys),l=Math.min(...xs),r=Math.max(...xs);return{P,i,l,r,o,c0:P.some(p=>K.text(p))?25:0,ym:(u+o)/2,hh:(o-u)/2,steh:P.length>1&&r-l<.5/* Boden, Dach: Text lieber darüber */}});
 // alle Stellen gemeinsam von nah nach fern: der erste gute Platz begrenzt die Suche
 for(let dx=HAKEN+1.5;dx<130&&dx<bc;dx+=1.5)for(const {P,i,l,r,o,c0,ym,hh,steh} of S){if(dx+c0>=bc)continue;for(const s of [1,-1])for(let j=0;j<140;j++){const dy=(j%2?1:-1)*Math.ceil(j/2)*1.5;
   if(Math.hypot(dx,Math.max(0,Math.abs(dy)-h/2-hh))+c0>=bc)break;
   const xa=s>0?r+dx:l-dx-w,b=[xa,ym+dy-h/2,xa+w,ym+dy+h/2];if(!K.frei(b[0]-R,b[1]-R*.6,b[2]+R,b[3]+R*.6))continue;
   const Li=linie(P,b,s,lh);let c=c0+Math.hypot(Li[1][0]-Li[0][0],Li[1][1]-Li[0][1])+Math.max(0,B[0]-b[0],b[2]-B[2],B[1]-b[1],b[3]-B[3])*.5+(steh&&b[1]>o?8:0);if(c>=bc)continue;
   c+=K.weg([Li[0][0]+(Li[1][0]-Li[0][0])*.02,Li[0][1]+(Li[1][1]-Li[0][1])*.02],Li[1])*3;if(c<bc){bc=c;best={i,s,x:s>0?b[0]:b[2],y:b[1],b,Li}}}}
 return best}
function hand(K,q,h){const {lh,w,h:hh}=masse(q),x=h.u*K.m,y=-h.z*K.m,b=h.s>0?[x,y,x+w,y+hh]:[x-w,y,x,y+hh];let best=null,bc=1e9;
 q.o.A.forEach((A,i)=>{const P=A.map(p=>[p[0]*K.m,-p[1]*K.m]),Li=linie(P,b,h.s,lh),c=Math.hypot(Li[1][0]-Li[0][0],Li[1][1]-Li[0][1]);if(c<bc){bc=c;best={i,s:h.s,x,y,b,Li,hand:1}}});return best}
function rechne(D,G){const e={M:C.M,ver:C.VER,stand:stand(D),L:{}},K=karte(D,G),HO=C.M.aufOrt||{},rest=[];
 for(const q of G){const h=HO[handKey(q.id)];if(h){const l=hand(K,q,h);l.sig=q.sig;e.L[q.id]=l;K.setzen(l.b,l.Li)}else rest.push(q)}
 // zuerst, was am wenigsten Wahl hat (eine feste Stelle), dann die grossen Blöcke
 rest.sort((a,b)=>!!b.o.r-!!a.o.r||(a.o.A.length>1)-(b.o.A.length>1)||b.T.length-a.T.length);
 for(const q of rest){const l=suche(K,q);if(!l)continue;l.sig=q.sig;e.L[q.id]=l;K.setzen(l.b,l.Li)}
 for(const l of Object.values(e.L)){delete l.b;delete l.Li}
 if(LAGEN.size>40)LAGEN.clear();LAGEN.set(key(),e);return e}

/* ---------- Setzen ---------- */
const f1=v=>v.toFixed(1),NS='http://www.w3.org/2000/svg';
function setze(q,l){const k=C.ppmm(),fs=fsV(q.T)/k,lh=fs*1.2,m=1000/C.scale,o=C.W2S([0,0]),px=p=>[o[0]+p[0]*k,o[1]+p[1]*k],P=(q.o.A[l.i]||q.o.A[0]).map(p=>[p[0]*m,-p[1]*m]),h=q.T.length*lh;
 q.T.forEach((t,i)=>{const p=px([l.x,l.y+lh*(i+.5)+fs*.35]);t.setAttribute('x',f1(p[0]));t.setAttribute('y',f1(p[1]));t.setAttribute('text-anchor',l.s>0?'start':'end');t.removeAttribute('transform')});
 for(const e of [...q.g.children])if(e.tagName!=='text')e.remove();
 q.g.setAttribute('data-aufgesetzt',l.hand?'hand':'1');if(q.o.r)return;
 const Li=linie(P,l.s>0?[l.x,l.y,l.x,l.y+h]:[l.x,l.y,l.x,l.y+h],l.s,lh),F=q.o.f||'#111',G=document.createElementNS(NS,'g');G.setAttribute('pointer-events','none');G.setAttribute('data-auflinie','1');
 const pl=S=>`<polyline points="${S.map(p=>px(p).map(f1).join(',')).join(' ')}" fill="none" stroke="${F}" stroke-width="${C.lw(.13)}"/>`;
 G.innerHTML=(P.length>1?pl(P):'')+pl(Li)+(q.o.n?'':P.map(p=>{const c=px(p);return`<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(Math.max(1.2,k*.4))}" fill="${F}"/>`}).join(''));q.g.prepend(G)}
function ort(D){if(!an())return;const G=nummern(gruppen());if(!G.length)return;let e=frisch();
 if(!e||G.some(q=>e.L[q.id]&&e.L[q.id].sig!==q.sig)){if(C.drag)e=LAGEN.get(key())||null;else e=rechne(D,G)}
 if(e&&!probe)for(const q of G){const l=ZUG&&ZUG.id===q.id&&ZUG.l||e.L[q.id];if(l)setze(q,l)}}
// vor dem Zeichnen: Stand noch ohne Lage → einmal in der Auflösung des Planblatts zeichnen und rechnen
function vorher(zeichnen){if(probe||C.drag||C.viewMode!=='schnitt'||frisch()||!C.svg.clientWidth||Math.abs(C.ppmm()-LK)<1e-6)return;const D=C.elevData(),alt=LAGEN.get(key());if(alt&&alt.M===C.M&&alt.stand===stand(D)){alt.ver=C.VER;return}
 const v=C.pv,a=[v.cx,v.cy,v.s],P=C.PRINTING;probe=true;C.PRINTING=true;
 try{if(D&&D.items.length){const us=D.items.filter(i=>i.u0!==undefined).flatMap(i=>[i.u0,i.u1]);if(us.length){v.cx=(Math.min(...us)+Math.max(...us))/2;v.cy=D.zTop/2}}v.s=LK*1000/C.scale;zeichnen()}catch(e){console.warn('aufort',e)}finally{probe=false;C.PRINTING=P;[v.cx,v.cy,v.s]=a}}
H.elevAfter=H.elevAfter||[];H.start.push(()=>H.elevAfter.push(D=>{try{ort(D)}catch(e){console.warn('aufort',e)}}));// nach mod/masszahl

/* ---------- Von Hand: ziehen, Rechtsklick ---------- */
const inBox=(q,x,y)=>{const b=q.g.getBoundingClientRect(),T=q.T.map(t=>t.getBoundingClientRect());return x>=b.left&&x<=b.right&&x>=Math.min(...T.map(r=>r.left))-2&&x<=Math.max(...T.map(r=>r.right))+2&&y>=T[0].top-2&&y<=T[T.length-1].bottom+2};
// auch zwischen den Zeilen und neben einer kurzen Zeile greifbar, solange dort nichts anderes liegt
const treffer=e=>{const t=e.target,g=t&&t.closest&&t.closest('#svg g[data-aufort]'),leer=t===C.svg||t&&t.parentNode===C.svg&&t.tagName==='rect';return g||leer?nummern(gruppen()).find(q=>!q.o.r&&(g?q.g===g:inBox(q,e.clientX,e.clientY))):null};
document.addEventListener('pointerdown',e=>{ZUG=null;if(e.button!==0||C.viewMode!=='schnitt'||C.tool&&C.tool!=='sel')return;const q=treffer(e),c=q&&frisch(),l=c&&c.L[q.id];if(!l)return;
 e.stopImmediatePropagation();e.preventDefault();ZUG={id:q.id,g:q.g,x:e.clientX,y:e.clientY,l0:l,l:null}},true);
document.addEventListener('pointermove',e=>{if(!ZUG)return;e.stopImmediatePropagation();const k=C.ppmm(),dx=e.clientX-ZUG.x,dy=e.clientY-ZUG.y;if(!ZUG.l&&Math.hypot(dx,dy)<4)return;
 const q=nummern(gruppen()).find(q=>q.id===ZUG.id);if(!q)return;const m=1000/C.scale,x=ZUG.l0.x+dx/k,y=ZUG.l0.y+dy/k;let s=ZUG.l0.s,X=x;const w=masse(q).w,mitte=x+s*w/2,A=q.o.A.map(P=>P[0][0]*m),na=A.reduce((a,b)=>Math.abs(b-mitte)<Math.abs(a-mitte)?b:a);
 if(Math.sign(mitte-na||1)!==s){X=x+s*w;s=-s}// Text auf der anderen Seite des Punkts: Linie an den anderen Rand
 ZUG.l=hand({m},q,{u:X/m,z:-y/m,s});setze(q,ZUG.l)},true);
document.addEventListener('pointerup',e=>{if(!ZUG)return;const z=ZUG;ZUG=null;e.stopImmediatePropagation();
 if(!z.l){if(z.g.dataset.aufed&&C.aufbautext)C.aufbautext.auf(z.g,e.clientX+8,e.clientY+8);return}
 const m=1000/C.scale,O=C.M.aufOrt=C.M.aufOrt||{};O[handKey(z.id)]={u:+(z.l.x/m).toFixed(3),z:+(-z.l.y/m).toFixed(3),s:z.l.s};C.commit();C.say('Beschriftung von Hand gesetzt. Rechtsklick: «Lage automatisch».')},true);
const menu=(x,y)=>{const O=C.M.aufOrt;if(!O||C.viewMode!=='schnitt')return[];for(const q of nummern(gruppen())){if(O[handKey(q.id)]&&inBox(q,x,y))return[{t:'Beschriftung: Lage automatisch',f(){delete O[handKey(q.id)];C.commit();C.say('Beschriftung wieder automatisch.')}}]}return[]};
C.aufort={vorher,menu,lagen:()=>{const e=frisch();return e?e.L:null}};
