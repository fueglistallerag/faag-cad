// Test 165 (mod:vizpruef, rein, ohne Browser): Vergleich eines KI-Bildes mit dem Modell. Künstliche Fassade mit zwei Fenstern und ein
// Nachbarhaus: gleiches Bild und andere Farben = keine Meldung; Fenster dazu, Fenster weg, Fenster beim Nachbarn = je eine Meldung.
(async()=>{const {vergleichen,satzDe}=await import(require('url').pathToFileURL(require('path').join(__dirname,'../mod/vizpruef.js')).href);
let f=0;const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)f++};const W=800,H=500,kat=new Uint8Array(W*H),seite=new Uint8Array(W*H);
const feld=(x,y,w,h,k,s)=>{for(let b=y;b<y+h;b++)for(let a=x;a<x+w;a++){kat[b*W+a]=k;seite[b*W+a]=s}};
for(let i=300*W;i<W*H;i++)kat[i]=7;feld(100,150,300,250,1,1);feld(90,110,320,40,2,0);feld(150,200,40,50,3,0);feld(300,200,40,50,3,0);feld(550,200,160,180,5,2);
const bild=(o={})=>{const b=new Uint8ClampedArray(W*H*4),F=o.farben||{0:[150,190,230],7:[90,140,70],1:[225,220,210],2:[150,70,50],3:[60,70,85],5:[215,212,206]};let z=7;for(let i=0;i<W*H;i++){z=(z*1103515245+12345)&0x7fffffff;const r=(z>>16)%9-4,c=F[kat[i]];for(let k=0;k<3;k++)b[4*i+k]=c[k]+r;b[4*i+3]=255}
 for(const [x,y,w,h,c] of o.dazu||[])for(let q=y;q<y+h;q++)for(let a=x;a<x+w;a++)for(let k=0;k<3;k++)b[4*(q*W+a)+k]=c[k];return b};
const v=o=>{const e=vergleichen(bild(o),kat,seite,W,H);return[e,satzDe(e)]};const D=[55,65,80];
let [e,t]=v();ok(!t&&e.oeffnungen===2,'gleiches Bild: keine Abweichung '+t);
[e,t]=v({farben:{0:[250,190,140],7:[120,110,60],1:[165,110,70],2:[60,60,65],3:[240,215,150],5:[190,170,150]}});ok(!t,'andere Materialien und Abendlicht: keine Abweichung '+t);
[e,t]=v({dazu:[[150,310,40,50,D],[300,310,40,50,D]]});ok(e.neu.length===2&&/2 zusätzliche Öffnungen am eigenen Haus/.test(t),'vier statt zwei Fenster gemeldet: '+t);
ok(Math.abs(e.neu[0].x-150)<4&&Math.abs(e.neu[0].y-310)<4,'Lage stimmt');
[e,t]=v({dazu:[[148,198,44,54,[225,220,210]]]});ok(e.weg.length===1&&/1 Öffnung fehlt/.test(t),'zugemauertes Fenster gemeldet: '+t);
[e,t]=v({dazu:[[600,250,30,40,D]]});ok(e.nachbar.length===1&&!e.neu.length,'erfundenes Fenster beim Nachbarn: '+t);
console.log('errs',f?['Fehler '+f]:[]);process.exit(f?1:0)})();
