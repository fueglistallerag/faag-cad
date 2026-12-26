// mod:linieninnen Dicke Umrisslinien ganz innerhalb des Bauteils (Christian 25.12.2026: «kannst du die dicken Linien nach innen
// versetzen, so dass es keinen Absatz hat beim Fenster nach aussen und in der Decke nach oben?»).
// Grundriss: letzter Schritt nach der Linienbereinigung (waende2/waendezu). Eine Linie, die auf einer Seite an keine Wand
// grenzt (Aussenseite, Fensterleibung, Raumseite), wird doppelt so breit gezeichnet und auf die Wandflächen zugeschnitten:
// die Aussenkante der Linie liegt genau auf der Bauteilkante, Masse und Geometrie bleiben gleich. Linien mit Wand auf beiden
// Seiten (Schichtgrenzen) bleiben mittig. Schnitt: mod/schnitt2.js (dicker Umriss je Material, gleich zugeschnitten).
// Vorwand (Christian 26.12.2026: «Dicke Linie und Ecke nicht schön und sauber»): sie zählt für die Linie des Mauerwerks als Raum. Sonst liefe dessen
// doppelt breite Linie hinter der Vorwand ungeschnitten weiter. Beide haben darum ihren eigenen Zuschnitt.
const C=window.CAD,H=C.HOOKS;
const RX=/<line x1="([-\d.e]+)" y1="([-\d.e]+)" x2="([-\d.e]+)" y2="([-\d.e]+)" stroke-width="([\d.]+)"([^>]*)\/>/g;
const hs=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return (h>>>0).toString(36)};
function inPoly(p,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function flaechen(lv){const ps=[];for(const w of C.M.walls){if(w.lv!==lv)continue;const RD=w.bg&&C.waende?C.waende.rund(w):null;
 try{C.wallPieces(w,(i,p)=>{const q=(RD?RD.poly(p):p).map(C.W2S);const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);ps.push({q,vw:!!w.vw,bb:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})},{lap:true})}catch(_){}}return ps}
function innen(ws,lv){if(C.viewMode!=='plan'&&C.viewMode!=='layout')return ws;if(C.innenLinien===false)return ws;
 const ps=flaechen(lv);if(!ps.length)return ws;
 const drin=(p,vw)=>{for(const P of ps)if(P.vw===vw&&p[0]>=P.bb[0]-.01&&p[0]<=P.bb[2]+.01&&p[1]>=P.bb[1]-.01&&p[1]<=P.bb[3]+.01&&inPoly(p,P.q))return true;return false};
 const ZU=[[],[]],D=[];let rest=ws.replace(RX,(m,x1,y1,x2,y2,sw,r)=>{if(r.includes('var(--sel)'))return m;
  const a=[+x1,+y1],b=[+x2,+y2],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1e-6)return m;
  const n=[-dy/L,dx/L],o=Math.max(+sw,.6)*.5+.8,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  let vw=false,s1=drin([mid[0]+n[0]*o,mid[1]+n[1]*o],vw),s2=drin([mid[0]-n[0]*o,mid[1]-n[1]*o],vw);
  if(!s1&&!s2){vw=true;s1=drin([mid[0]+n[0]*o,mid[1]+n[1]*o],vw);s2=drin([mid[0]-n[0]*o,mid[1]-n[1]*o],vw)}
  if(s1===s2)return m;// beide Seiten Wand (Schichtgrenze) oder freistehende Linie: unverändert
  D.push({a,b,sw:+sw,r,vw,ns:s1?n:[-n[0],-n[1]]});return ''});
 // Ecken (Christian 25.12.2026 23:23: «Die innere Linie ist bei jeder Ecke nicht sauber»): treffen sich zwei innen gezogene Linien in
 // einem Punkt, schliesst eine gefüllte Fläche den Zwickel der beiden Bänder – sonst bleibt dort eine Kerbe. Der Zuschnitt
 // auf die Wandflächen schneidet ab, was über die Wand hinausginge. Freie Enden (Leibung, T-Stoss) bleiben stumpf.
 const nah=(p,q)=>Math.abs(p[0]-q[0])<.6&&Math.abs(p[1]-q[1])<.6;
 const sx=(p,u,q,v)=>{const den=u[0]*v[1]-u[1]*v[0];if(Math.abs(den)<1e-9)return null;const t=((q[0]-p[0])*v[1]-(q[1]-p[1])*v[0])/den;return[p[0]+u[0]*t,p[1]+u[1]*t]};
 for(const d of D){const L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]),t=[(d.b[0]-d.a[0])/L,(d.b[1]-d.a[1])/L],ex=[0,0];
  for(const e of D){if(e===d||e.vw!==d.vw)continue;const Le=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),te=[(e.b[0]-e.a[0])/Le,(e.b[1]-e.a[1])/Le];if(Math.abs(t[0]*te[1]-t[1]*te[0])<1e-3)continue;
   for(const [k,P] of [[0,d.a],[1,d.b]]){if(!(nah(P,e.a)||nah(P,e.b)))continue;
    // Innenkante beider Bänder (Fläche + Normale × Strichbreite) schneiden: bis dorthin läuft die Linie
    const X=sx([d.a[0]+d.ns[0]*d.sw,d.a[1]+d.ns[1]*d.sw],t,[e.a[0]+e.ns[0]*e.sw,e.a[1]+e.ns[1]*e.sw],te);if(!X)continue;
    const g=k?((X[0]-d.b[0])*t[0]+(X[1]-d.b[1])*t[1]):-((X[0]-d.a[0])*t[0]+(X[1]-d.a[1])*t[1]);if(!(g>0&&g<d.sw*6))continue;
    // Zwickel als gefüllte Fläche schliessen (keine verlängerte Linie: Linienenden bleiben auf den Knoten, Tests 41/111)
    const Q=nah(P,e.a)?e.a:e.b,col=(d.r.match(/stroke="([^"]+)"/)||[])[1]||'#111',f=v=>v[0].toFixed(2)+','+v[1].toFixed(2);
    ZU[+d.vw].push(`<polygon data-eckfill="1" points="${[P,[P[0]+d.ns[0]*d.sw,P[1]+d.ns[1]*d.sw],X,[Q[0]+e.ns[0]*e.sw,Q[1]+e.ns[1]*e.sw]].map(f).join(' ')}" fill="${col}" stroke="none"/>`)}}
  const A=d.a,B=d.b;
  ZU[+d.vw].push(`<line x1="${A[0].toFixed(2)}" y1="${A[1].toFixed(2)}" x2="${B[0].toFixed(2)}" y2="${B[1].toFixed(2)}" stroke-width="${(2*d.sw).toFixed(3)}"${d.r}/>`)}
 if(!D.length)return ws;
 // Gehrungskeile (waendezu, data-zk) gehören zu den mittig gezogenen Strichen: mit in den Schnitt, sonst stehen sie an Ecken und Spitzen über die Wand hinaus
 const rest2=rest.replace(/<polygon data-zk="1"[^>]*\/>/g,k=>{ZU[0].push(k);return ''});rest=rest2;
 // Mauerwerk zuletzt: seine kräftige Linie liegt über dem feinen Umriss der Vorwand
 for(const vw of [true,false]){const zu=ZU[+vw].join('');if(!zu)continue;const poly=ps.filter(P=>P.vw===vw).map(P=>`<polygon points="${P.q.map(v=>v[0].toFixed(2)+','+v[1].toFixed(2)).join(' ')}"/>`).join(''),id='wli'+hs(poly);
  rest+=`<clipPath id="${id}">${poly}</clipPath><g clip-path="url(#${id})">${zu}</g>`}
 return rest}
H.ws100=H.ws100||[];H.ws100.push(innen);
C.linieninnen={innen};
