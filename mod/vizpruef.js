// mod:vizpruef – Vergleich eines KI-Bildes mit dem Modell (Christian 22.12.2026: das KI-Bild zeigte vier Fenster statt zwei).
// Rein auf Bildpunkten, ohne DOM (Test 165). Eingabe: das KI-Bild in der Grösse des Modellbildes und die Karte des Modells:
//  kat[i]   1 Wand eigenes Haus · 2 Dach · 3 Öffnung (Glas, Tür) · 4 Rahmen/Rinne/Fallrohr · 5 Wand Nachbar · 6 Dach Nachbar · 7 übriges · 0 Himmel/Kante
//  seite[i] Nummer der Fassade (gleiche Richtung der Fläche), 0 = keine
// Ergebnis: neu (Öffnungen, die es im Modell nicht gibt), weg (Öffnungen, die fehlen), nachbar (erfundene Öffnungen an Nachbarhäusern),
// umriss (Anteil der Hauskanten, die im Bild wiederzufinden sind). Eine Hilfe zum Hinschauen, kein Beweis: Schatten und Pflanzen vor
// der Fassade kann sie nicht sicher von Fenstern unterscheiden.
const med=a=>{if(!a.length)return 0;a.sort((x,y)=>x-y);return a[a.length>>1]};
function dehnen(M,W,H,r){const A=new Uint8Array(W*H),B=new Uint8Array(W*H);
 for(let y=0;y<H;y++){let n=-1e9;for(let x=0;x<W;x++){if(M[y*W+x])n=x;if(x-n<=r)A[y*W+x]=1}n=1e9;for(let x=W-1;x>=0;x--){if(M[y*W+x])n=x;if(n-x<=r)A[y*W+x]=1}}
 for(let x=0;x<W;x++){let n=-1e9;for(let y=0;y<H;y++){if(A[y*W+x])n=y;if(y-n<=r)B[y*W+x]=1}n=1e9;for(let y=H-1;y>=0;y--){if(A[y*W+x])n=y;if(n-y<=r)B[y*W+x]=1}}return B}
function flecken(M,W,H){const L=new Int32Array(W*H),out=[],st=[];let nr=0;for(let i=0;i<M.length;i++){if(!M[i]||L[i])continue;nr++;let n=0,x0=W,x1=0,y0=H,y1=0;st.push(i);L[i]=nr;
  while(st.length){const k=st.pop(),x=k%W,y=(k/W)|0;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(x&&M[k-1]&&!L[k-1]){L[k-1]=nr;st.push(k-1)}if(x<W-1&&M[k+1]&&!L[k+1]){L[k+1]=nr;st.push(k+1)}if(y&&M[k-W]&&!L[k-W]){L[k-W]=nr;st.push(k-W)}if(y<H-1&&M[k+W]&&!L[k+W]){L[k+W]=nr;st.push(k+W)}}
  out.push({nr,n,x0,x1,y0,y1})}return{L,out}}
const kasten=f=>({x:f.x0,y:f.y0,w:f.x1-f.x0+1,h:f.y1-f.y0+1});
// ref: das Modellbild selbst; Öffnungen, die sich schon dort kaum von der Wand abheben (heller Vorhang, Spiegelung), gelten nicht als fehlend
export function vergleichen(bild,kat,seite,W,H,ref){
 const pxv=B=>i=>[B[4*i],B[4*i+1],B[4*i+2]],px=pxv(bild),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/1.732,s=Math.max(W,H)/1000,r1=Math.max(1,Math.round(2*s));
 const M3=new Uint8Array(W*H),belegt=new Uint8Array(W*H);for(let i=0;i<W*H;i++){if(kat[i]===3)M3[i]=1;if(kat[i]===3||kat[i]===4)belegt[i]=1}
 const zu=dehnen(belegt,W,H,Math.round(5*s)+1),oeff=flecken(dehnen(M3,W,H,r1),W,H).out.filter(f=>f.n>60*s*s);
 const mF=med(oeff.map(f=>f.n)),out={neu:[],weg:[],nachbar:[],umriss:1,oeffnungen:oeff.length};
 // je Fassade: Grundton, dann zusammenhängende, fensterartige Flecken
 const S=new Map();for(let i=0;i<W*H;i++)if((kat[i]===1||kat[i]===5)&&seite[i]){const k=kat[i]*1000+seite[i];let a=S.get(k);if(!a)S.set(k,a=[]);a.push(i)}
 const ton=new Map();
 for(const [k,A] of S){if(A.length<900*s*s)continue;const eigen=k<2000,fr=A.filter(i=>!zu[i]);if(fr.length<300*s*s)continue;const st=Math.max(1,Math.floor(fr.length/4000)),wahl=fr.filter((_,n)=>n%st===0),grund=B=>{const pr=wahl.map(pxv(B));return[0,1,2].map(c=>med(pr.map(q=>q[c])))},pr=wahl.map(px),g=grund(bild),ab=med(pr.map(q=>dist(q,g))),T=Math.max(26,Math.min(60,4*ab));ton.set(k,{g,T,r:ref&&grund(ref)});
  const M=new Uint8Array(W*H),F=new Uint8Array(W*H);for(const i of A)F[i]=1;for(const i of fr)if(dist(px(i),g)>T)M[i]=1;
  // Rand der Fassade zählt nicht (Schatten der Traufe, Kanten)
  const min=Math.max(110*s*s,eigen&&mF?mF*.3:A.length*.006),max=A.length*.35;
  for(const f of flecken(M,W,H).out){const b=kasten(f),v=b.w/b.h;if(f.n<min||f.n>max||f.n/(b.w*b.h)<.5||v>4||v<.22)continue;
   let rand=0,um=0;for(let x=f.x0;x<=f.x1;x++)for(const y of[f.y0-3,f.y1+3]){um++;if(y<0||y>=H||(!F[y*W+x]&&!belegt[y*W+x]))rand++}for(let y=f.y0;y<=f.y1;y++)for(const x of[f.x0-3,f.x1+3]){um++;if(x<0||x>=W||(!F[y*W+x]&&!belegt[y*W+x]))rand++}
   if(rand/um>.3)continue;
   // steht im Modellbild an derselben Stelle auch etwas Dunkles (Schatten, Beschlag), ist es nicht erfunden
   if(ref){const R=pxv(ref),t=ton.get(k);let n=0,d=0;for(let y=f.y0;y<=f.y1;y+=2)for(let x=f.x0;x<=f.x1;x+=2){const i=y*W+x;if(!M[i])continue;n++;if(dist(R(i),t.r)>18)d++}if(n&&d/n>.5)continue}
   (eigen?out.neu:out.nachbar).push(b)}}
 // Öffnungen des Modells: heben sie sich im Bild noch von der Fassade ab?
 for(const f of oeff){const b=kasten(f),U=new Map(),r=Math.round(8*s)+2;for(let y=Math.max(0,f.y0-r);y<=Math.min(H-1,f.y1+r);y+=2)for(let x=Math.max(0,f.x0-r);x<=Math.min(W-1,f.x1+r);x+=2){const i=y*W+x;if(kat[i]===1&&seite[i]){const k=1000+seite[i];U.set(k,(U.get(k)||0)+1)}}
  const k=[...U].sort((a,b)=>b[1]-a[1])[0],t=k&&ton.get(k[0]);if(!t)continue;const rp=ref&&pxv(ref);let n=0,a=0,ar=0;for(let y=f.y0;y<=f.y1;y++)for(let x=f.x0;x<=f.x1;x++){const i=y*W+x;if(kat[i]!==3&&kat[i]!==4)continue;n++;if(dist(px(i),t.g)>16)a++;if(rp&&dist(rp(i),t.r)>16)ar++}
  if(n&&a/n<.3&&(!rp||ar/n>.6))out.weg.push(b)}
 // Umriss des Hauses gegen den Hintergrund: Kante im Bild in der Nähe?
 {const own=i=>kat[i]===1||kat[i]===2,lv=(B,i)=>.3*B[4*i]+.59*B[4*i+1]+.11*B[4*i+2],q=Math.round(4*s)+1;let n=0,ok=0;
  for(let y=q+2;y<H-q-2;y+=2)for(let x=q+2;x<W-q-2;x+=2){const i=y*W+x;if(!own(i))continue;for(const [dx,dy] of[[1,0],[-1,0],[0,-1]]){const j=i+(dx+dy*W)*3;if(kat[j]!==0&&kat[j]!==7||kat[j]===0&&kat[i+(dx+dy*W)*(q+2)]!==0)continue;const kante=B=>{let g=0;for(let e=-q;e<=q;e++){const a=i+(dx+dy*W)*e;g=Math.max(g,Math.abs(lv(B,a)-lv(B,a+dx+dy*W)))}return g};if(ref&&kante(ref)<=12)break;/* schon im Modellbild keine Kante (heller Himmel hinter heller Wand) */n++;if(kante(bild)>9)ok++;break}}
  if(n>60)out.umriss=ok/n}
 return out}
export function satzDe(e){const T=[],n=(k,a,b)=>k===1?'1 '+a:k+' '+b;if(e.neu.length)T.push(n(e.neu.length,'zusätzliche Öffnung am eigenen Haus','zusätzliche Öffnungen am eigenen Haus'));if(e.weg.length)T.push(n(e.weg.length,'Öffnung fehlt','Öffnungen fehlen'));if(e.nachbar.length)T.push(n(e.nachbar.length,'erfundenes Fenster an Nachbarhäusern','erfundene Fenster an Nachbarhäusern'));if(e.umriss<.6)T.push('Umriss des Hauses verändert');return T.join(', ')}
