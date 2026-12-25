// mod:linieninnen Dicke Umrisslinien ganz innerhalb des Bauteils (Christian 25.12.2026: «kannst du die dicken Linien nach innen
// versetzen, so dass es keinen Absatz hat beim Fenster nach aussen und in der Decke nach oben?»).
// Grundriss: letzter Schritt nach der Linienbereinigung (waende2/waendezu). Eine Linie, die auf einer Seite an keine Wand
// grenzt (Aussenseite, Fensterleibung, Raumseite), wird doppelt so breit gezeichnet und auf die Wandflächen zugeschnitten:
// die Aussenkante der Linie liegt genau auf der Bauteilkante, Masse und Geometrie bleiben gleich. Linien mit Wand auf beiden
// Seiten (Schichtgrenzen) bleiben mittig. Schnitt: mod/schnitt2.js (dicker Umriss je Material, gleich zugeschnitten).
const C=window.CAD,H=C.HOOKS;
const RX=/<line x1="([-\d.e]+)" y1="([-\d.e]+)" x2="([-\d.e]+)" y2="([-\d.e]+)" stroke-width="([\d.]+)"([^>]*)\/>/g;
const hs=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return (h>>>0).toString(36)};
function inPoly(p,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function flaechen(lv){const ps=[];for(const w of C.M.walls){if(w.lv!==lv)continue;const RD=w.bg&&C.waende?C.waende.rund(w):null;
 try{C.wallPieces(w,(i,p)=>{const q=(RD?RD.poly(p):p).map(C.W2S);const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);ps.push({q,bb:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})},{lap:true})}catch(_){}}return ps}
function innen(ws,lv){if(C.viewMode!=='plan'&&C.viewMode!=='layout')return ws;if(C.innenLinien===false)return ws;
 const ps=flaechen(lv);if(!ps.length)return ws;
 const drin=p=>{for(const P of ps)if(p[0]>=P.bb[0]-.01&&p[0]<=P.bb[2]+.01&&p[1]>=P.bb[1]-.01&&p[1]<=P.bb[3]+.01&&inPoly(p,P.q))return true;return false};
 let zu='';let rest=ws.replace(RX,(m,x1,y1,x2,y2,sw,r)=>{if(r.includes('var(--sel)'))return m;
  const a=[+x1,+y1],b=[+x2,+y2],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1e-6)return m;
  const n=[-dy/L,dx/L],o=Math.max(+sw,.6)*.5+.8,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const s1=drin([mid[0]+n[0]*o,mid[1]+n[1]*o]),s2=drin([mid[0]-n[0]*o,mid[1]-n[1]*o]);
  if(s1===s2)return m;// beide Seiten Wand (Schichtgrenze) oder freistehende Linie: unverändert
  zu+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${(2*+sw).toFixed(3)}"${r}/>`;return ''});
 if(!zu)return ws;
 // Gehrungskeile (waendezu, data-zk) gehören zu den mittig gezogenen Strichen: mit in den Schnitt, sonst stehen sie an Ecken und Spitzen über die Wand hinaus
 const rest2=rest.replace(/<polygon data-zk="1"[^>]*\/>/g,k=>{zu+=k;return ''});rest=rest2;const poly=ps.map(P=>`<polygon points="${P.q.map(v=>v[0].toFixed(2)+','+v[1].toFixed(2)).join(' ')}"/>`).join(''),id='wli'+hs(poly);
 return rest+`<clipPath id="${id}">${poly}</clipPath><g clip-path="url(#${id})">${zu}</g>`}
H.ws100=H.ws100||[];H.ws100.push(innen);
C.linieninnen={innen};
