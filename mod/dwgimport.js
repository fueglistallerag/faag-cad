// mod:dwgimport – Fremde DWG/DXF-Pläne ohne Abzeichnen übernehmen (Christian 16.12.2026: «Wir haben jetzt gerade ein Projekt,
// wo ein anderer Architekt gezeichnet hat … weil es noch DWGs sind, alles abzeichnen … eine Aufgabe, die echt stumpfsinnig ist.»)
// Eingang wie die Scan-Erkennung: Werkzeug Unterlage › «Datei laden» (oder Einfügen › «Plan übernehmen (DXF/DWG)», Befehl
// «plan übernehmen»). Die Datei wird gelesen (DWG über libredwg-web → DXF), die Einheit (mm/cm/m) aus $INSUNITS, Masszahlen und
// Wandstärken bestimmt, die Layer nach Namen zugeordnet (Wand, Beton, Fenster, Tür, Treppe, Text, Mass, Möbel …; im Feld links
// änderbar, pro Büro gemerkt) und sofort erkannt: Wände aus Linienpaaren 8–55 cm und Schraffuren, Öffnungen aus Blöcken
// (Fenster/Tür/Window/Door), Türbögen und Lücken, Treppen aus Scharen kurzer paralleler Linien, Räume aus den Raumtexten,
// Masse zur Kontrolle. Vorschau farbig über der grauen Originalzeichnung, Prüfliste, dann «Übernehmen» → echte Bauteile im
// aktuellen Geschoss (Bestand, wenn die Phase Umbau oder Bestand ist).
const C=window.CAD;
const U=()=>window.UNTERLAGE;
const KEY='bzcad-dwgimport-layer-v1';// Büro-Gedächtnis: Layername → Bedeutung
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const r3=x=>Math.round(x*1000)/1000;
const TMIN=.08,TMAX=.52;

/* ================= Bedeutungen der Layer ================= */
const BED=[['wand','Wand'],['beton','Wand Beton'],['mauer','Wand Mauerwerk'],['leicht','Wand Leichtbau'],['daemm','Wand Dämmung'],['putz','Putz (keine Wand)'],['fenster','Fenster'],['tuer','Tür'],
 ['treppe','Treppe'],['text','Raumtext'],['bauteile','Bauteile gemischt (Revit)'],['mass','Masse'],['andere','nicht zugeordnet'],['aus','ausblenden']];
const WALLB=new Set(['wand','beton','mauer','leicht','daemm']);
function raten(n){const s=String(n).toUpperCase();
 if(/VZVPORT|BAUTEILLISTE|PFEIL|^SAN\d|^SAN$/.test(s))return'aus';
 if(/M(Ö|OE|O)B|FURN|EINRICHT|SANIT|PLUMB|FIXT|BAUM|PFLANZ|PLANT|ACHS|AXIS|GRID|RASTER|PLANKOPF|RAHMEN|TITLE|DEFPOINTS|VIEWPORT|BODEN|UMGEB|KANAL|ELEKTR|ELEC|HLK|HVAC/.test(s))return'aus';
 if(/BEMASS|MASS|KOTE|DIM/.test(s))return'mass';
 if(/PUTZ|PLASTER|FINISH|VERKLEID|BEKLEID/.test(s))return'putz';
 if(/D(Ä|AE|A)MM|ISOL|INSUL|\bWD\b/.test(s))return'daemm';
 if(/TEXT|ANNO|RAUM|ROOM|BESCHR|BESCHRIFT|NAME|IDEN|AREA|FL(Ä|AE)CHE/.test(s))return'text';
 if(/T(Ü|UE|U)R|DOOR/.test(s))return'tuer';
 if(/FENST|WINDOW|GLAS|GLAZ|VERGLAS/.test(s))return'fenster';
 if(/TREPP|STAIR|STRS/.test(s))return'treppe';
 if(/BETON|CONC|STB\b|STAHLB/.test(s))return'beton';
 if(/LEICHT|GIPS|\bGK\b|GK[-_ ]|TROCKEN|STUD|PRTN|PARTITION|STAENDER|STÄNDER/.test(s))return'leicht';
 if(/MAUER|\bMW\b|MW[-_ ]|BACKST|BRICK|KALKS|ZIEGEL/.test(s))return'mauer';
 if(/WAND|W(Ä|AE)NDE|WALL|TRAGEND|SCHRAFF|HATCH|PATT|POCHE/.test(s))return'wand';
 return'andere'}
let MEM={};try{MEM=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){MEM={}}
const memSave=()=>{try{localStorage.setItem(KEY,JSON.stringify(MEM))}catch(e){}};
let LG={};// Vorschläge aus dem Inhalt (Layer ohne sprechenden Namen, z. B. Revit «L2», «T2»)
const bedOf=n=>MEM[String(n).toUpperCase()]||LG[n]||raten(n);
// Bedeutung aus dem Inhalt raten: viele schmale Schraffuren = Wand, Raumstempel (BF/FF) = Raumtext, Koten/Masse = Masse,
// viele Tür-/Fensterblöcke zwischen anderen Linien = Bauteile gemischt
function inhalt(ents,ins){const S={};
 for(const e of ents){const q=S[e.l]=S[e.l]||{t:0,h:0,x:0,bf:0,k:0,d:0,o:0};q.t++;if(e.k==='h')q.h++;else if(e.k==='d')q.d++;
  else if(e.x){q.x++;const s=e.x.trim();if(/^(BF|FF)$/.test(s))q.bf++;if(/^(UK|OK)\b|^[±+\-]\s?\d+[.,]\d{2}$/.test(s))q.k++}
  else if(e.b!=null&&ins[e.b]&&revitArt(ins[e.b].n[0]))q.o++}
 const G={};for(const [l,q] of Object.entries(S)){if(raten(l)!=='andere')continue;
  if(q.bf>=2)G[l]='text';else if(q.h>=5&&q.h>=.3*q.t)G[l]='wand';else if(q.k+q.d>=3&&q.k+q.d>=.6*(q.x+q.d)&&q.t-q.x-q.d<q.t*.3)G[l]='mass';else if(q.o>=20&&q.o>=.3*q.t)G[l]='bauteile'}
 return G}

/* ================= DXF lesen ================= */
function lesen(text){
 const L=text.split(/\r?\n/),G=[];for(let i=0;i+1<L.length;i+=2){const c=parseInt(L[i]);if(isNaN(c))continue;G.push([c,L[i+1].trim()])}
 let ins=0;for(let k=0;k<G.length-1;k++)if(G[k][0]===9&&G[k][1]==='$INSUNITS'){for(let j=k+1;j<k+4&&j<G.length;j++)if(G[j][0]===70){ins=+G[j][1];break}break}
 const blocks={},top=[],LC={};let sec=null,blk=null;
 for(let k=0;k<G.length;){const [c,v]=G[k];if(c!==0){k++;continue}
  if(v==='SECTION'){sec=G[k+1]&&G[k+1][1];k+=2;continue}if(v==='ENDSEC'){sec=null;k++;continue}
  let j=k+1;const d={t:v,g:[]};while(j<G.length&&G[j][0]!==0){d.g.push(G[j]);j++}
  if(v==='POLYLINE'){d.vs=[];while(j<G.length){if(G[j][0]!==0){j++;continue}if(G[j][1]==='VERTEX'){let q=j+1;const p={x:0,y:0,b:0,f:0};while(q<G.length&&G[q][0]!==0){const [cc,vv]=G[q];if(cc===10)p.x=+vv;else if(cc===20)p.y=+vv;else if(cc===42)p.b=+vv;else if(cc===70)p.f=+vv;q++}if(!(p.f&16))d.vs.push(p);j=q;continue}if(G[j][1]==='SEQEND'){j++;while(j<G.length&&G[j][0]!==0)j++}break}}
  if(sec==='BLOCKS'){if(v==='BLOCK'){blk={name:val(d,2)||'',base:[num(d,10),num(d,20)],e:[]};blocks[blk.name]=blk}else if(v==='ENDBLK')blk=null;else if(blk)blk.e.push(d)}
  else if(sec==='ENTITIES')top.push(d);
  else if(sec==='TABLES'&&v==='LAYER'&&val(d,2)!=null)LC[val(d,2)]={a:Math.abs(num(d,62))||7,tc:d.g.some(q=>q[0]===420)?num(d,420):null};
  k=j}
 // flach machen: jedes Element mit Layer, Typ und dem obersten Block (Öffnungen)
 const E=[],INS=[];
 let HI=0;
 const conv=(d,M,lay0,depth,bi,names,pc)=>{let l=val(d,8)||'0';if(l==='0'&&lay0)l=lay0;
  // Farbe: VonLayer → Layerfarbe, VonBlock → Farbe der Einfügung (Revit: Bestand schwarz, Abbruch gelb, Neu rot)
  let ca=d.g.some(q=>q[0]===62)?num(d,62):256,ct=d.g.some(q=>q[0]===420)?num(d,420):null;if(ca===256){const y=LC[l];ca=y?y.a:7;ct=ct!=null?ct:y?y.tc:null}else if(ca===0&&pc){ca=pc.a;ct=ct!=null?ct:pc.tc}
  const col={a:ca,tc:ct},co=phCol(ca,ct);const T=p=>[M[0]*p[0]+M[2]*p[1]+M[4],M[1]*p[0]+M[3]*p[1]+M[5]];const det=M[0]*M[3]-M[1]*M[2],sc=Math.sqrt(Math.abs(det))||1;
  const o=x=>{if(bi!=null)x.b=bi;if(co)x.co=co;E.push(x)};const t=d.t;
  if(t==='LINE')o({l,p:[T([num(d,10),num(d,20)]),T([num(d,11),num(d,21)])]});
  else if(t==='LWPOLYLINE'||t==='POLYLINE'){const v=[];if(t==='POLYLINE')v.push(...d.vs);else{let q=null;for(const [c,x] of d.g){if(c===10){q={x:+x,y:0,b:0};v.push(q)}else if(c===20&&q)q.y=+x;else if(c===42&&q)q.b=+x}}
   const cl=(num(d,70)&1)===1,p=[];for(let i=0;i<v.length;i++){const a=v[i];p.push([a.x,a.y]);const nx=v[i+1]||(cl?v[0]:null);if(a.b&&nx)p.push(...bulge([a.x,a.y],[nx.x,nx.y],a.b))}
   if(p.length>1)o({l,p:p.map(T),c:cl,a:v.some(q=>q.b)?1:0})}
  else if(t==='ARC'||t==='CIRCLE'){const cc=[num(d,10),num(d,20)],r=num(d,40);let a0=t==='ARC'?num(d,50):0,a1=t==='ARC'?num(d,51):360;if(a1<=a0)a1+=360;const n=Math.max(6,Math.ceil((a1-a0)/10)),p=[];
   for(let i=0;i<=n;i++){const a=(a0+(a1-a0)*i/n)*Math.PI/180;p.push(T([cc[0]+r*Math.cos(a),cc[1]+r*Math.sin(a)]))}
   const x={l,p,c:t==='CIRCLE'?1:0,a:1};if(t==='ARC'){const m=(a0+a1)/2*Math.PI/180;x.ar={c:T(cc),r:r*sc,s:T([cc[0]+r*Math.cos(a0*Math.PI/180),cc[1]+r*Math.sin(a0*Math.PI/180)]),e:T([cc[0]+r*Math.cos(a1*Math.PI/180),cc[1]+r*Math.sin(a1*Math.PI/180)]),m:T([cc[0]+r*Math.cos(m),cc[1]+r*Math.sin(m)]),sw:a1-a0}}o(x)}
  else if(t==='ELLIPSE'){const cc=[num(d,10),num(d,20)],mx=[num(d,11),num(d,21)],ra=num(d,40)||1;let a0=num(d,41),a1=d.g.some(q=>q[0]===42)?num(d,42):Math.PI*2;if(a1<=a0)a1+=Math.PI*2;const mn=[-mx[1]*ra,mx[0]*ra],n=24,p=[];
   for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push(T([cc[0]+mx[0]*Math.cos(a)+mn[0]*Math.sin(a),cc[1]+mx[1]*Math.cos(a)+mn[1]*Math.sin(a)]))}o({l,p,a:1})}
  else if(t==='SOLID'||t==='3DFACE'){const P=[0,1,3,2].map(i=>T([num(d,10+i),num(d,20+i)]));o({l,p:P,c:1,k:'h'})}
  else if(t==='HATCH'){const hi=HI++;for(const P of hatchPolys(d.g))if(P.length>=3)o({l,p:P.map(T),c:1,k:'h',hi})}
  else if(t==='TEXT'||t==='MTEXT'||t==='ATTRIB'){if(t==='ATTRIB'&&depth===0)return;let s=d.g.filter(q=>q[0]===3||q[0]===1).map(q=>q[1]).join('');s=mtext(s);if(!s)return;
   const p=T([num(d,10),num(d,20)]);const r=(t==='MTEXT'&&d.g.some(q=>q[0]===11)?Math.atan2(num(d,21),num(d,11)):(num(d,50)||0)*Math.PI/180)+Math.atan2(M[1],M[0]);o({l,x:s,p:[p],h:(num(d,40)||num(d,41)||100)*sc,r})}
  else if(t==='DIMENSION'&&depth===0){const p1=T([num(d,13),num(d,23)]),p2=T([num(d,14),num(d,24)]),dl=T([num(d,10),num(d,20)]),ty=num(d,70)&7;
   if(ty>1)return;// nur lineare Masse
   const dir=ty===1?nrm(sub(p2,p1)):[Math.cos(num(d,50)*Math.PI/180),Math.sin(num(d,50)*Math.PI/180)],n=[-dir[1],dir[0]];
   const q1=add(p1,mul(n,dot(sub(dl,p1),n))),q2=add(p2,mul(n,dot(sub(dl,p2),n)));o({l,p:[p1,q1,q2,p2],k:'d',dm:{m:d.g.some(q=>q[0]===42)?num(d,42):null,t:val(d,1)||'',L:Math.abs(dot(sub(p2,p1),dir))}})}
  else if(t==='INSERT'&&depth<6){const b=blocks[val(d,2)];if(!b)return;const ip=[num(d,10),num(d,20)],sx=d.g.some(q=>q[0]===41)?num(d,41):1,sy=d.g.some(q=>q[0]===42)?num(d,42):1,an=(num(d,50)||0)*Math.PI/180,cs=Math.cos(an),sn=Math.sin(an);
   // lokale Matrix: verschieben(−Basis) · skalieren · drehen · verschieben(Einfügepunkt)
   const Lm=[cs*sx,sn*sx,-sn*sy,cs*sy,0,0];Lm[4]=ip[0]-(Lm[0]*b.base[0]+Lm[2]*b.base[1]);Lm[5]=ip[1]-(Lm[1]*b.base[0]+Lm[3]*b.base[1]);
   const M2=[M[0]*Lm[0]+M[2]*Lm[1],M[1]*Lm[0]+M[3]*Lm[1],M[0]*Lm[2]+M[2]*Lm[3],M[1]*Lm[2]+M[3]*Lm[3],M[0]*Lm[4]+M[2]*Lm[5]+M[4],M[1]*Lm[4]+M[3]*Lm[5]+M[5]];
   let id=bi;const nm=names?names.concat(b.name):[b.name];if(bi==null){id=INS.length;INS.push({id,n:nm,l,p:T(ip),r:an+Math.atan2(M[1],M[0])})}else INS[bi].n.push(b.name);
   for(const e of b.e)conv(e,M2,l,depth+1,id,nm,col)}};
 for(const d of top)conv(d,[1,0,0,1,0,0],null,0,null,null,null);
 return{E,INS,ins}}
const val=(d,c)=>{const q=d.g.find(x=>x[0]===c);return q?q[1]:null};
const num=(d,c)=>{const q=d.g.find(x=>x[0]===c);return q?+q[1]:0};
// Farbe → Phase: rot = neu ('n'), gelb/orange = Abbruch ('a'), schwarz/grau = Bestand ('b'), andere Farben ohne Bedeutung
const ACI={1:[255,0,0],2:[255,255,0],3:[0,255,0],4:[0,255,255],5:[0,0,255],6:[255,0,255],7:[0,0,0],8:[128,128,128],9:[192,192,192]};
function phCol(a,tc){let r,g,b;
 if(tc!=null&&tc>=0){r=(tc>>16)&255;g=(tc>>8)&255;b=tc&255}else if(ACI[a])[r,g,b]=ACI[a];
 else if(a>=10&&a<=249){const h=Math.floor((a-10)/10)*15,v=a%10;if(v%2)return null;const sat=v<2?1:v<4?.8:.6;return h<=15||h>=345?(sat>=.8?'n':null):h>=35&&h<=65?'a':null}// nur kräftige Farben
 else if(a>=250&&a<=255)return'b';else return null;
 const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx-mn<40)return'b';
 let h=0;const dl=mx-mn;h=mx===r?((g-b)/dl)%6:mx===g?(b-r)/dl+2:(r-g)/dl+4;h=(h*60+360)%360;
 if(h<=18||h>=342)return'n';if(h>=33&&h<=66)return'a';return null}
function mtext(s){return s.replace(/\\S([^;^#\/]*)[\^#\/]([^;]*);/g,(m,a,b)=>a&&/^\d+$/.test(b.trim())&&!a.includes('.')?a+b.trim():a+(b?b:'')).replace(/\\P/g,' ').replace(/\\[A-Za-z][^;\\]*;/g,'').replace(/\\[~]/g,' ').replace(/[{}]/g,'')
 .replace(/%%[cC]/g,'Ø').replace(/%%[dD]/g,'°').replace(/%%[pP]/g,'±').replace(/\\U\+00B2/gi,'²').replace(/\s+/g,' ').trim()}
function bulge(a,b,bu){const th=4*Math.atan(bu),ch=len(sub(b,a));if(ch<1e-9)return[];const r=ch/(2*Math.sin(th/2)),mid=mul(add(a,b),.5),n=nrm([-(b[1]-a[1]),b[0]-a[0]]),h=r*Math.cos(th/2),c=add(mid,mul(n,h));
 const a0=Math.atan2(a[1]-c[1],a[0]-c[0]),n2=Math.max(2,Math.ceil(Math.abs(th)/(Math.PI/12))),p=[];for(let i=1;i<n2;i++){const an=a0+th*i/n2;p.push([c[0]+Math.abs(r)*Math.cos(an),c[1]+Math.abs(r)*Math.sin(an)])}return p}
// Randwege einer Schraffur (Polylinie oder Kanten: Linie, Bogen, Ellipse, Spline)
function hatchPolys(g){const out=[];let i=g.findIndex(q=>q[0]===91);if(i<0)return out;const np=+g[i][1];i++;const at=c=>i<g.length&&g[i][0]===c;
 const nx=c=>{while(i<g.length&&g[i][0]!==c&&g[i][0]!==92&&g[i][0]!==75)i++;return at(c)};
 for(let k=0;k<np&&i<g.length;k++){while(i<g.length&&g[i][0]!==92)i++;if(i>=g.length)break;const fl=+g[i][1];i++;const P=[];
  if(fl&2){let hb=0;while(i<g.length&&g[i][0]!==93){if(g[i][0]===72)hb=+g[i][1];i++}if(i>=g.length)break;const nv=+g[i][1];i++;const V=[];
   for(let v=0;v<nv;v++){if(!nx(10))break;const x=+g[i][1];i++;const y=at(20)?+g[i][1]:0;i++;let b=0;if(hb&&at(42)){b=+g[i][1];i++}V.push({x,y,b})}
   for(let v=0;v<V.length;v++){const a=V[v],n=V[(v+1)%V.length];P.push([a.x,a.y]);if(a.b&&V.length>1)P.push(...bulge([a.x,a.y],[n.x,n.y],a.b))}}
  else{while(i<g.length&&g[i][0]!==93)i++;if(i>=g.length)break;const ne=+g[i][1];i++;
   for(let e=0;e<ne;e++){while(i<g.length&&g[i][0]!==72)i++;if(i>=g.length)break;const ty=+g[i][1];i++;const rd=c=>{while(i<g.length&&g[i][0]!==c&&g[i][0]!==72&&g[i][0]!==97)i++;return at(c)?+g[i++][1]:0};
    if(ty===1){const x=rd(10),y=rd(20),x2=rd(11),y2=rd(21);P.push([x,y]);void x2;void y2}
    else if(ty===2){const x=rd(10),y=rd(20),r=rd(40),a0=rd(50),a1=rd(51),ccw=rd(73);let A0=a0,A1=a1;if(A1<A0)A1+=360;const n=Math.max(2,Math.ceil((A1-A0)/15));
     for(let s=0;s<n;s++){const a=(ccw?A0+(A1-A0)*s/n:-(A0+(A1-A0)*s/n))*Math.PI/180;P.push([x+r*Math.cos(a),y+r*Math.sin(a)])}}
    else if(ty===3){const x=rd(10),y=rd(20),mx=rd(11),my=rd(21),ra=rd(40),a0=rd(50),a1=rd(51);let A0=a0,A1=a1;if(A1<A0)A1+=360;for(let s=0;s<8;s++){const a=(A0+(A1-A0)*s/8)*Math.PI/180;P.push([x+mx*Math.cos(a)-my*ra*Math.sin(a),y+my*Math.cos(a)+mx*ra*Math.sin(a)])}}
    else{while(i<g.length&&g[i][0]!==72&&g[i][0]!==97){if(g[i][0]===10){const x=+g[i][1];i++;if(at(20)){P.push([x,+g[i][1]]);i++}}else i++}}}}
  while(i<g.length&&(g[i][0]===97||g[i][0]===330))i++;
  if(P.length>=3)out.push(P)}
 return out}

/* ================= Einheit ================= */
const UNITS={1:.0254,2:.3048,4:.001,5:.01,6:1};const UNAME={.001:'mm',.01:'cm',1:'m',.0254:'Zoll',.3048:'Fuss'};
const zahl=s=>{s=String(s||'').replace(/<>/g,'').replace(/[’'`]/g,'').replace(/\s/g,'').replace(',','.');const m=s.match(/^[^\d-]*(-?\d+(?:\.\d+)?)/);return m?+m[1]:null};
function einheit(R){
 const cand=[.001,.01,1,.0254];const score={};for(const f of cand)score[f]=0;
 // 1) Masszahlen mit eigenem Text: Text / gezeichnete Länge
 let dimsHit=null;const D=R.E.filter(e=>e.k==='d'&&e.dm.L>0);
 for(const e of D){const tv=zahl(e.dm.t);if(tv==null||!e.dm.t.replace('<>','').trim())continue;const r=tv/e.dm.L;
  for(const [f,unitTxt] of [[.001,1],[.01,1],[1,1],[.001,.01],[.01,.01],[.001,.001]]){// Zeichnung f, Text in Metern (1) / cm (.01) / mm (.001)
   if(Math.abs(r*unitTxt-f)/f<.02){score[f]+=3;dimsHit=f;break}}}
 // 2) Wandstärken: Abstand paralleler Linien auf Wand-Layern
 const S=[];for(const e of R.E){if(e.x||e.a||e.k==='d'||e.b!=null||!WALLB.has(bedOf(e.l)))continue;for(let i=0;i+1<e.p.length;i++)S.push([e.p[i],e.p[i+1]])}
 const D2=[];const SS=S.slice(0,1500).map(([a,b])=>({a,u:nrm(sub(b,a)),L:len(sub(b,a))})).filter(s=>s.L>0);
 for(let i=0;i<SS.length;i++)for(let j=i+1;j<SS.length;j++){const A=SS[i],B=SS[j];if(Math.abs(cr(A.u,B.u))>.01)continue;const d=Math.abs(cr(A.u,sub(B.a,A.a)));if(d>0)D2.push(d)}
 for(const f of cand){let n=0;for(const d of D2){const m=d*f;if(m>=.09&&m<=.5)n++}score[f]+=n/Math.max(1,D2.length)*10}
 // 3) Ausdehnung: ein Grundriss misst 4–150 m
 let x0=1e18,x1=-1e18,y0=1e18,y1=-1e18;for(const e of R.E)for(const p of e.p){if(!isFinite(p[0]))continue;x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
 const W=Math.max(x1-x0,y1-y0);for(const f of cand){const m=W*f;if(m>=4&&m<=400)score[f]+=2}
 if(UNITS[R.ins]){const f=UNITS[R.ins];if(score[f]>=Math.max(...Object.values(score))-3)return{f,src:'aus der Datei'}}
 const best=cand.reduce((a,b)=>score[b]>score[a]?b:a);
 return{f:best,src:dimsHit===best?'aus den Masszahlen':'aus den Wandstärken'}}

/* ================= Laden ================= */
// Unterlage im Format von mod/unterlage.js (Meter, Ursprung unten links) + Zusatzangaben für die Erkennung
function unterlageAus(R,f){
 const xs=[],ys=[];for(const e of R.E)if(e.k!=='d')for(const p of e.p)if(isFinite(p[0])){xs.push(p[0]);ys.push(p[1])}
 if(!xs.length)return null;xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);const q=(A,t)=>A[Math.min(A.length-1,Math.max(0,Math.round(t*(A.length-1))))];
 // Ausreisser (einzelne Punkte weit weg) beim Ursprung und Rahmen nicht mitzählen
 const tx0=q(xs,.01),tx1=q(xs,.99),ty0=q(ys,.01),ty1=q(ys,.99),m=Math.max(tx1-tx0,ty1-ty0)*.6;const x0=Math.max(xs[0],tx0-m),y0=Math.max(ys[0],ty0-m),x1=Math.min(xs[xs.length-1],tx1+m),y1=Math.min(ys[ys.length-1],ty1+m);
 const P=p=>[(p[0]-x0)*f,(p[1]-y0)*f];
 const ents=R.E.map(e=>{const o={l:e.l,p:e.p.map(P)};if(e.c)o.c=1;if(e.co)o.co=e.co;if(e.hi!=null)o.hi=e.hi;if(e.a)o.a=1;if(e.k)o.k=e.k;if(e.b!=null)o.b=e.b;if(e.x){o.x=e.x;o.h=e.h*f;o.r=e.r||0}
  if(e.ar)o.ar={c:P(e.ar.c),r:e.ar.r*f,s:P(e.ar.s),e:P(e.ar.e),m:P(e.ar.m),sw:e.ar.sw};if(e.dm)o.dm={m:e.dm.m,t:e.dm.t,L:e.dm.L*f};return o});
 LG=inhalt(ents,R.INS);const layers={};for(const e of ents){const b=bedOf(e.l);layers[e.l]=layers[e.l]||{on:b!=='aus',n:0};layers[e.l].n++}
 const ins=R.INS.map(i=>({id:i.id,n:i.n,l:i.l,p:P(i.p),r:i.r}));
 // Schraffuren und Masse getrennt: die Unterlage zeichnet und fängt nur Linien (wie bisher), diese zeichnet dwgimport selbst
 const lin=ents.filter(e=>e.k!=='h'&&e.k!=='d'),x=ents.filter(e=>e.k==='h'||e.k==='d');
 return{lg:LG,dxf:{ents:lin,layers,bb:[0,0,r3((x1-x0)*f),r3((y1-y0)*f)],unit:f},ins,x,o:[x0*f,y0*f]}}
// Georeferenz fremder Pläne (Christian 21.12.2026, Vorbild Geolokalisierungsassistent): liegt der Plan in LV95 (oder LV03),
// kommt er ohne Einpassen an seine Lage unter dem Projekt; geprüft wird, ob die Koordinaten wirklich in die Nähe passen.
const inLV95=(E,N)=>E>2.4e6&&E<2.9e6&&N>1.05e6&&N<1.35e6,inLV03=(E,N)=>E>4.0e5&&E<9.0e5&&N>5.0e4&&N<3.5e5;
const grpZ=v=>Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,"'");
function georef(u,o){if(!o)return'';const bb=u.dxf.bb,m=[o[0]+bb[2]/2,o[1]+bb[3]/2];let O=o,q='LV95';
 if(!inLV95(m[0],m[1])){if(inLV03(m[0],m[1])){O=[o[0]+2e6,o[1]+1e6];q='LV03'}else{u.geo={art:'lokal'};return'Nicht georeferenziert (lokale Koordinaten) – mit «Einpassen 2 Punkte» oder «An Linie ausrichten» setzen.'}}
 const M=[O[0]+bb[2]/2,O[1]+bb[3]/2],g=C.GEL&&C.GEL.G(),geoOk=g&&g.o&&isFinite(g.o[0]);
 u.geo={art:q,o:O.map(r3)};
 if(!geoOk)return`Plan liegt in ${q} (Mitte E ${grpZ(M[0])} / N ${grpZ(M[1])}); das Projekt hat noch keine Lage – zuerst die Parzelle laden.`;
 const d=Math.hypot(M[0]-g.o[0],M[1]-g.o[1]),wo=d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
 if(d>2000){u.geo.weit=Math.round(d);return`Achtung: Der Plan hat ${q}-Koordinaten, liegt aber ${wo} vom Projekt entfernt – Nullpunkt im Plan prüfen (falsch georeferenziert?). Nicht an die Lage gesetzt.`}
 const r=-(g.rot||0)*Math.PI/180,dx=O[0]-g.o[0],dy=O[1]-g.o[1];u.s=1;u.r=r;u.t=[dx*Math.cos(r)-dy*Math.sin(r),dx*Math.sin(r)+dy*Math.cos(r)];u.cal=true;u.geo.lage=1;
 return q==='LV95'?`Georeferenziert (LV95): lagerichtig unter das Projekt gesetzt (${wo} vom Projektnullpunkt).`:`Koordinaten in LV03: auf LV95 umgerechnet (+2'000'000 / +1'000'000, Genauigkeit ±1–2 m, Lage prüfen) und unter das Projekt gesetzt.`}
// Hauptrichtung (Winkel mod 90°) aus den Wandlinien
function hauptwinkel(ents){let x=0,y=0;for(const e of ents){if(e.x||e.a||e.k||!WALLB.has(bedOf(e.l)))continue;for(let i=0;i+1<e.p.length;i++){const d=sub(e.p[i+1],e.p[i]),l=len(d);if(l<.2)continue;const a=Math.atan2(d[1],d[0])*4;x+=l*Math.cos(a);y+=l*Math.sin(a)}}return Math.atan2(y,x)/4}
async function laden(file,base){
 const name=file.name||'Plan',ext=name.toLowerCase().split('.').pop();const UL=U();
 try{let text;
  if(ext==='dwg'){UL.busy(`Lese DWG «${name}» …`);
   if(!C.import2||!C.import2.dwgZuDxf)throw new Error('DWG bitte im anderen Programm als DXF speichern und die DXF-Datei laden.');
   const buf=await file.arrayBuffer(),kopf=String.fromCharCode(...new Uint8Array(buf.slice(0,6)));
   try{if(buf.byteLength<2000||!/^AC10[1-3]\d$/.test(kopf))throw new Error('kein DWG');text=await C.import2.dwgZuDxf(buf)}catch(e){UL.busy();C.say(`«${esc(name)}»: DWG liess sich nicht lesen. DWG bitte im anderen Programm als **DXF** speichern (Datei › Speichern unter › DXF) und die DXF-Datei laden.`);return}}
  else{UL.busy(`Lese DXF «${name}» …`);text=await file.text()}
  if(C.ul3&&C.ul3.istLV95(text)){UL.busy();return C.ul3.laden(file,base,text)}// mod:unterlage3 Geometerplan (LV95) in Stücken, lagerichtig
  await new Promise(r=>setTimeout(r,20));
  const R=lesen(text);if(!R.E.length){UL.busy();C.say('In dieser Datei habe ich keine Linien gefunden.');return}
  const E=einheit(R),X=unterlageAus(R,E.f);if(!X){UL.busy();C.say('In dieser Datei habe ich keine Linien gefunden.');return}
  const u={...base,kind:'dxf',dxf:X.dxf,cal:true,op:.55,dwg:{lg:X.lg,ins:X.ins,x:X.x,f:E.f,fsrc:E.src,fmt:ext.toUpperCase(),rahmen:null,wahl:null}};
  const a=hauptwinkel(u.dxf.ents);u.r=Math.abs(a)>.003?-a:0;
  UL.busy();UL.add(u);const gl=georef(u,X.o);if(u.geo&&u.geo.lage){UL.save&&UL.save();C.renderPlan()}// Fachplaner-Pläne in LV95: lagerichtig (nach place())
  const m=await erkennen(u);
  C.say(`${ext.toUpperCase()} «${esc(name)}»: ${Object.keys(u.dxf.layers).length} Layer, Einheit ${UNAME[E.f]||E.f+' m'} (${E.src}). `+(gl?gl+' ':'')+m);
 }catch(e){console.warn(e);UL.busy();C.say(`Die Datei «${esc(name)}» liess sich nicht lesen (${esc(String(e&&e.message||e).slice(0,140))}).`)}}

/* ================= Erkennung ================= */
const isOpen=(u,i,k)=>{const n=i.n.join(' ').toUpperCase(),b=bedOf(i.l);
 const f=/FENST|WINDOW|WIN\b|GLAS|VERGL|^F\d|[-_ ]F\d/.test(n)||b==='fenster',t=/T(Ü|UE|U)R|DOOR|^T\d|[-_ ]T\d|DR\d/.test(n)||b==='tuer';
 return k==='fenster'?f&&!t:k==='tuer'?t:(f||t)};
const kindOfIns=i=>isOpen(null,i,'tuer')?'tuer':isOpen(null,i,'fenster')?'fenster':null;
function treppeSchar(S){// Scharen kurzer, gleich langer, regelmässig versetzter Linien
 const out=[],used=new Set();const by={};
 S.forEach((s,i)=>{if(s.L<.6||s.L>2.2)return;const k=Math.round(((Math.atan2(s.u[1],s.u[0])+Math.PI)%Math.PI)*180/Math.PI)%180;(by[k]=by[k]||[]).push(i)});
 for(const k in by){const I=by[k];if(I.length<4)continue;const u=S[I[0]].u,n=[-u[1],u[0]];
  const L=I.map(i=>({i,o:dot(S[i].a,n),s0:Math.min(dot(S[i].a,u),dot(S[i].b,u)),s1:Math.max(dot(S[i].a,u),dot(S[i].b,u))})).sort((a,b)=>a.o-b.o);
  let run=[L[0]];const flush=()=>{if(run.length>=4){const g=(run[run.length-1].o-run[0].o)/(run.length-1);if(g>=.18&&g<=.36){const s0=run[0].s0,s1=run[0].s1;
     const P=[add(mul(u,s0),mul(n,run[0].o)),add(mul(u,s1),mul(n,run[0].o)),add(mul(u,s1),mul(n,run[run.length-1].o)),add(mul(u,s0),mul(n,run[run.length-1].o))];out.push({p:P,g,n:run.length});run.forEach(x=>used.add(S[x.i]))}}};
  for(let j=1;j<L.length;j++){const a=run[run.length-1],b=L[j];const g=b.o-a.o,g0=run.length>1?run[1].o-run[0].o:null;
   if(g>=.18&&g<=.36&&Math.abs(b.s0-a.s0)<.05&&Math.abs(b.s1-a.s1)<.05&&(g0==null||Math.abs(g-g0)<.02))run.push(b);else{flush();run=[b]}}
  flush()}
 return{stairs:out,used}}
// Linienpaare: je Linie der nächste parallele Partner auf jeder Seite im Abstand einer Wandstärke
function paare(S){const bands=[],cand=[];const by={};
 S.forEach((s,i)=>{let an=Math.atan2(s.u[1],s.u[0]);if(an<0)an+=Math.PI;if(an>=Math.PI-1e-9)an-=Math.PI;s.an=an;const k=Math.round(an*180/Math.PI)%180;s.cu=[Math.cos(an),Math.sin(an)];s.n=[-s.cu[1],s.cu[0]];s.o=dot(s.a,s.n);
  s.s0=Math.min(dot(s.a,s.cu),dot(s.b,s.cu));s.s1=Math.max(dot(s.a,s.cu),dot(s.b,s.cu));(by[k]=by[k]||[]).push(i)});
 const keys=Object.keys(by).map(Number);
 for(const k of keys){const I=[...new Set([...(by[k]||[]),...(by[(k+1)%180]||[])])].map(i=>S[i]).filter(s=>Math.abs(Math.sin(s.an-S[by[k][0]].an))<.017).sort((a,b)=>a.o-b.o);
  for(let x=0;x<I.length;x++){const A=I[x];for(let y=x+1;y<I.length;y++){const B=I[y],d=B.o-A.o;if(d>TMAX)break;if(d<TMIN)continue;
    const lo=Math.max(A.s0,B.s0),hi=Math.min(A.s1,B.s1);if(hi-lo<Math.max(.2,.8*d))continue;
    // liegt eine andere Wandlinie dazwischen (Schichten), gilt nur das engere Paar
    let zw=false;for(let z=x+1;z<y;z++){const Z=I[z];if(Z.o<=A.o+.005||Z.o>=B.o-.005)continue;const ov=Math.min(hi,Z.s1)-Math.max(lo,Z.s0);if(ov>.5*(hi-lo)){zw=true;break}}if(zw)continue;
    cand.push({A,B,d,lo,hi});A.bR=Math.min(A.bR??9,d);B.bL=Math.min(B.bL??9,d)}}}
 // eine Linie mit Partnern auf beiden Seiten, die zusammen keine Wand sein können: nur die nähere Seite gilt
 for(const c of cand){const {A,B,d,lo,hi}=c;if((A.bL??9)+A.bR>TMAX&&A.bR>(A.bL??9)+.005)continue;if((B.bR??9)+B.bL>TMAX&&B.bL>(B.bR??9)+.005)continue;
  const a=add(mul(A.cu,lo),mul(A.n,A.o)),b=add(mul(A.cu,hi),mul(A.n,A.o)),h=mul(A.n,d/2);bands.push({a:add(a,h),b:add(b,h),t:d,mats:[A.mat,B.mat].filter(Boolean),lays:[A.l,B.l],cos:[A.co,B.co]})}
 return bands}
const flaeche=q=>{let A=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];A+=a[0]*b[1]-b[0]*a[1]}return A/2};
const umfang=q=>{let L=0;for(let i=0;i<q.length;i++)L+=len(sub(q[(i+1)%q.length],q[i]));return L};
// Schraffur (ein oder mehrere Ränder) → Wandbänder: je Kante die parallelen Gegenkanten im Abstand einer Wandstärke,
// je Abschnitt die nächste (Nischen, Anschläge), nur wo dazwischen Schraffur liegt. Kappen und Doppelte fallen weg.
function schraffurBaender(rings){const E=[];
 for(const r of rings)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],L=len(sub(b,a));if(L>=.02)E.push({a,b,u:nrm(sub(b,a)),L})}
 const inside=p=>{let c=false;for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){const A=r[i],B=r[j];if((A[1]>p[1])!==(B[1]>p[1])&&p[0]<(B[0]-A[0])*(p[1]-A[1])/(B[1]-A[1])+A[0])c=!c}return c};
 const cand=[];
 for(let i=0;i<E.length;i++){const A=E[i];if(A.L<.08)continue;const n=[-A.u[1],A.u[0]];
  for(const sd of [1,-1]){const P=[];
   for(let j=0;j<E.length;j++){if(j===i)continue;const B=E[j];if(Math.abs(cr(A.u,B.u))>.02)continue;const d=dot(sub(B.a,A.a),n)*sd,d2=dot(sub(B.b,A.a),n)*sd;if(Math.abs(d-d2)>.01||d<.045||d>TMAX)continue;
    const b0=dot(sub(B.a,A.a),A.u),b1=dot(sub(B.b,A.a),A.u),lo=Math.max(0,Math.min(b0,b1)),hi=Math.min(A.L,Math.max(b0,b1));if(hi-lo>=.04)P.push({d:(d+d2)/2,lo,hi})}
   P.sort((x,y)=>x.d-y.d);let free=[[0,A.L]];
   for(const c of P){const nf=[];for(const [f0,f1] of free){const lo=Math.max(f0,c.lo),hi=Math.min(f1,c.hi);if(hi-lo<.04){nf.push([f0,f1]);continue}
     const m=add(add(A.a,mul(A.u,(lo+hi)/2)),mul(n,sd*c.d/2));
     if(inside(m))cand.push({a:add(add(A.a,mul(A.u,lo)),mul(n,sd*c.d/2)),b:add(add(A.a,mul(A.u,hi)),mul(n,sd*c.d/2)),t:c.d,L:hi-lo});
     if(lo-f0>.04)nf.push([f0,lo]);if(f1-hi>.04)nf.push([hi,f1])}free=nf;if(!free.length)break}}}
 // längste zuerst; was schon in einem Band liegt (Gegenrichtung, Kappe, Nische), fällt weg
 cand.sort((x,y)=>(y.L-y.t)-(x.L-x.t));const out=[];
 const inB=(p,B)=>{const u=nrm(sub(B.b,B.a)),r=sub(p,B.a),s=dot(r,u);return s>-.015&&s<B.L+.015&&Math.abs(cr(u,r))<=B.t/2+.015};
 for(const c of cand){if(c.L<.05)continue;const pts=[.1,.5,.9].map(f=>add(c.a,mul(sub(c.b,c.a),f)));if(out.some(B=>pts.every(p=>inB(p,B))))continue;if(pts.every(p=>out.some(B=>inB(p,B))))continue;out.push(c)}
 return out.map(c=>({a:c.a,b:c.b,t:c.t}))}
// Wandstücke derselben Achse (Revit: Schraffur an jeder Öffnung und jedem Anschlag unterbrochen) zu durchgehenden Wänden:
// Lücke bis 35 cm immer, bis 4.2 m, wenn dort ein Fenster/eine Tür (Block) liegt. Stärke = die der längsten Stücke.
function achsen(B,evid,OC){const G=[];
 B=B.slice().sort((x,y)=>len(sub(y.b,y.a))-len(sub(x.b,x.a)));
 for(const b of B){const L=len(sub(b.b,b.a));if(L<.01)continue;let u=nrm(sub(b.b,b.a));if(u[0]<-1e-9||(Math.abs(u[0])<1e-9&&u[1]<0))u=mul(u,-1);const n=[-u[1],u[0]],o=dot(b.a,n),s0=Math.min(dot(b.a,u),dot(b.b,u)),s1=Math.max(dot(b.a,u),dot(b.b,u));
  // gleiche Achse, oder schmaleres Stück innerhalb der Wandstärke (Leibung, Anschlag, Brüstung)
  let g=G.find(g=>Math.abs(cr(g.u,u))<.012&&(Math.abs(g.o-o)<=.035&&Math.abs(g.t-b.t)<=.06||Math.abs(dot(g.n,n)*o-g.o)+b.t/2<=g.t/2+.025&&b.t<g.t));if(!g){g={u,n,o,t:b.t,P:[],w:0};G.push(g)}
  g.P.push([s0,s1,b.t])}
 const out=[];
 for(const g of G){const T=g.t,oc=g.o;
  const P=g.P.map(p=>[p[0],p[1],1]);
  // Öffnungen (Revit: Einfügepunkt = Mitte der Öffnung auf der Wand) als Füllstücke: die Wand läuft durch
  for(const o of OC){if(Math.abs(dot(o.p,g.n)-oc)>T/2+.3||Math.abs(cr(o.u,g.u))>.1)continue;const c=dot(o.p,g.u);P.push([c-o.w/2,c+o.w/2,0])}
  P.sort((a,b)=>a[0]-b[0]);
  const inGap=(a,b)=>!OC.length&&evid.some(e=>e.ins!=null&&e.p.some(q=>{const s=dot(q,g.u),d=Math.abs(dot(q,g.n)-oc);return d<=T/2+.3&&s>a-.05&&s<b+.05}));
  let cur=null;const fl=()=>{if(cur&&cur[2]&&cur[1]-cur[0]>=.05)out.push({a:add(mul(g.u,cur[0]),mul(g.n,oc)),b:add(mul(g.u,cur[1]),mul(g.n,oc)),t:T,mats:[],lays:[],hz:1})};
  for(const p of P){if(!cur){cur=[...p];continue}const gap=p[0]-cur[1];if(gap<=.35||(gap<=4.2&&inGap(cur[1],p[0]))){cur[1]=Math.max(cur[1],p[1]);cur[2]=cur[2]||p[2]}else{fl();cur=[...p]}}fl()}
 return out}
// Wandenden zur nächsten Querwand führen (T-Stoss: bis zur Achse; Ecke: beide bis zum Schnittpunkt), Splitter weg, Aussenwand bestimmen
function verbinden(B){let W=B.map(b=>({a:[...b.a],b:[...b.b],t:b.t,mats:b.mats||[],lays:b.lays||[],ph:b.ph}));const U=w=>nrm(sub(w.b,w.a));
 for(let it=0;it<2;it++)for(const w of W)for(const k of ['a','b']){const P=w[k],o=k==='a'?mul(U(w),-1):U(w);let best=null;
  for(const v of W){if(v===w)continue;const uv=U(v);if(Math.abs(cr(o,uv))<.5)continue;const n=[-uv[1],uv[0]],den=dot(o,n),dl=dot(sub(v.a,P),n)/den;
   if(dl<-(v.t/2+.03)||dl>v.t/2+w.t/2+.4)continue;const X=add(P,mul(o,dl)),Lv=len(sub(v.b,v.a)),sv=dot(sub(X,v.a),uv);if(sv<-(w.t/2+.4)||sv>Lv+w.t/2+.4)continue;
   const sc=Math.abs(dl)+(sv<-.05||sv>Lv+.05?10:0);if(!best||sc<best.sc)best={dl,X,v,sv,Lv,sc}}
  if(best){w[k]=best.X;if(best.sv<0)best.v.a=best.X;else if(best.sv>best.Lv)best.v.b=best.X}}
 W=W.filter(w=>len(sub(w.b,w.a))>=Math.max(.3,w.t));
 const hull=w=>{const u=U(w),n=[-u[1],u[0]],m=mul(add(w.a,w.b),.5);return[n,mul(n,-1)].some(d=>!W.some(v=>{if(v===w)return false;const s2=sub(v.b,v.a),den=cr(d,s2);if(Math.abs(den)<1e-9)return false;const t=cr(sub(v.a,m),s2)/den,q=cr(sub(v.a,m),d)/den;return t>w.t/2&&q>=0&&q<=1}))};
 return{walls:W.map(w=>({...w,a:w.a.map(r3),b:w.b.map(r3),t:Math.round(w.t*1000)/1000,ext:w.t>=.27||(w.t>=.18&&hull(w))})),open:[]}}
// Revit-Familie aus dem Blocknamen: «FE 2 tlg - konfigurierbar - 1800 x 900-…», «TU DF 1 - Stahlzarge Falztüre - 870 x 2004-…»
function revitArt(n){const s=String(n||''),S=s.toUpperCase();const m=[...s.matchAll(/(\d{2,4})\s*[x×]\s*(\d{3,4})/g)].pop();
 let kind=null,ft=0,hs=0;
 if(/^FE\b|^FE_|FENSTER|WINDOW/.test(S)){kind='fenster';if(/T(Ü|UE)R|DOOR/.test(S))ft=1;if(/HEBE.?SCHIEBE|\bHS\b/.test(S))hs=1}
 else if(/^TU\b|^T(Ü|UE)R|T(Ü|UE)RE?\b|\bDOOR\b/.test(S))kind='tuer';
 if(!kind)return null;const w=m?+m[1]/1000:null,h=m?+m[2]/1000:null;
 return{kind,ft,hs,w:w&&w>=.05&&w<=8?w:null,h:h&&h>=.2&&h<=4?h:null}}
function rechteck(v){if(v.length>4&&len(sub(v[0],v[v.length-1]))<1e-4)v=v.slice(0,-1);if(v.length!==4)return null;const d=[0,1,2,3].map(i=>sub(v[(i+1)%4],v[i]));
 if(!d.every((x,i)=>Math.abs(dot(nrm(x),nrm(d[(i+1)%4])))<.03))return null;const l0=len(d[0]),l1=len(d[1]),i0=l0>=l1?0:1;return{a:v[i0],b:v[i0+1],n:nrm(d[i0+1]),L:Math.max(l0,l1),T:Math.min(l0,l1)}}
// aneinanderliegende Bänder (Schichten: Beton + Dämmung als zwei Linienpaare) zu einer Wand
function stapeln(W){W=W.map(w=>({...w}));let ch=true,n=0;
 const bx=w=>[Math.min(w.a[0],w.b[0])-w.t,Math.min(w.a[1],w.b[1])-w.t,Math.max(w.a[0],w.b[0])+w.t,Math.max(w.a[1],w.b[1])+w.t];
 while(ch&&n++<20){ch=false;
  for(let i=0;i<W.length;i++)for(let j=i+1;j<W.length;j++){const A=W[i],B=W[j];const ba=bx(A),bb=bx(B);if(ba[0]>bb[2]||bb[0]>ba[2]||ba[1]>bb[3]||bb[1]>ba[3])continue;const u=nrm(sub(A.b,A.a));if(Math.abs(cr(u,nrm(sub(B.b,B.a))))>.02)continue;const nn=[-u[1],u[0]];
   const oA=dot(A.a,nn),oB=(dot(B.a,nn)+dot(B.b,nn))/2;if(Math.abs(oA-oB)<.01)continue;// gleiche Achse: macht refine
   const l1=oA-A.t/2,h1=oA+A.t/2,l2=oB-B.t/2,h2=oB+B.t/2,gap=Math.max(l2-h1,l1-h2);if(gap>.03)continue;
   const sa=[dot(A.a,u),dot(A.b,u)].sort((x,y)=>x-y),sb=[dot(B.a,u),dot(B.b,u)].sort((x,y)=>x-y),ov=Math.min(sa[1],sb[1])-Math.max(sa[0],sb[0]);if(ov<.5*Math.min(sa[1]-sa[0],sb[1]-sb[0]))continue;
   const lo=Math.min(l1,l2),hi=Math.max(h1,h2);if(hi-lo>TMAX)continue;const s0=Math.max(sa[0],sb[0]),s1=Math.min(sa[1],sb[1]),c=(lo+hi)/2;
   W[i]={a:add(mul(u,s0),mul(nn,c)),b:add(mul(u,s1),mul(nn,c)),t:hi-lo,mats:[...new Set([...(A.mats||[]),...(B.mats||[])])],lays:[...new Set([...(A.lays||[]),...(B.lays||[])])]};W.splice(j,1);j=i;ch=true}}
 return W}
const MATB={beton:'beton',mauer:'mauer',leicht:'leicht',daemm:'daemm'};

async function erkennen(u){const UL=U(),D=u.dwg,F=p=>UL.F2M(u,p);LG=D.lg||{};
 const t0=Date.now();const ents=u.dxf.ents.concat(D.x||[]),L=u.dxf.layers;
 const bed=l=>bedOf(l),on=l=>L[l]&&L[l].on!==false&&bed(l)!=='aus';
 const hasWallLayer=ents.some(e=>!e.x&&!e.k&&e.b==null&&WALLB.has(bed(e.l))&&on(e.l));
 const AND=b=>b==='andere'||b==='bauteile';
 const istWand=l=>on(l)&&(WALLB.has(bed(l))||(!hasWallLayer&&AND(bed(l))));
 const box=D.rahmen,inBox=p=>!box||(p[0]>=box[0]&&p[0]<=box[2]&&p[1]>=box[1]&&p[1]<=box[3]);
 const RA=D.ins.map(i=>revitArt(i.n[0])),insK=D.ins.map((i,k)=>RA[k]?RA[k].kind:kindOfIns(i));
 // Linien sammeln
 const S=[],hatchB=[],evid=[],arcs=[],texts=[],dims=[],treppeS=[],colL=[];
 for(const e of ents){if(!on(e.l))continue;const b=bed(e.l);
  if(e.x){const p=F(e.p[0]);if(inBox(p)&&(b==='text'||AND(b)||WALLB.has(b)))texts.push({x:e.x,p,h:e.h,co:e.co,blk:e.b!=null&&D.ins[e.b]?D.ins[e.b].n.join(' '):''});continue}
  if(e.k==='d'){dims.push(e);continue}
  const q=e.p.map(F);if(box&&!q.some(inBox))continue;
  const ok=e.b!=null?insK[e.b]:null;
  if(ok){evid.push({k:ok,p:q,ins:e.b,co:e.co});if(e.ar)arcs.push({...e.ar,c:F(e.ar.c),m:F(e.ar.m),s:F(e.ar.s),e:F(e.ar.e),ins:e.b});continue}
  if(e.ar&&(b==='tuer'||(e.ar.r>=.5&&e.ar.r<=1.4&&Math.abs(e.ar.sw-90)<8&&b!=='aus'&&b!=='mass'&&b!=='treppe'))){arcs.push({...e.ar,c:F(e.ar.c),m:F(e.ar.m),s:F(e.ar.s),e:F(e.ar.e)});evid.push({k:'tuer',p:q});continue}
  if(b==='tuer'){evid.push({k:'tuer',p:q});continue}if(b==='fenster'){evid.push({k:'fenster',p:q});continue}
  // Farbige Linien der Zeichnung (nicht in Blöcken): Phase der Wände, Wände ohne Schraffur (Abbruch gelb, Neu rot)
  if(e.co&&e.b==null&&!e.k&&!e.a&&(AND(b)||WALLB.has(b))){let v=q.slice();if(e.c&&v.length>2)v.push(v[0]);for(let i=0;i+1<v.length;i++){const l=len(sub(v[i+1],v[i]));if(l>=.1)colL.push({a:v[i],b:v[i+1],l:e.l,u:nrm(sub(v[i+1],v[i])),L:l,co:e.co,mat:''})}}
  if(e.a)continue;
  if(e.k==='h'||(e.c&&istWand(e.l)&&rechteck(q))){if(istWand(e.l)&&(e.b==null||!insK[e.b]))hatchB.push({q,l:e.l,h:e.k==='h',hi:e.hi});continue}
  const isT=b==='treppe';
  if(!istWand(e.l)&&!isT&&!AND(b))continue;
  let v=q.slice();if(e.c&&v.length>2)v.push(v[0]);
  for(let i=0;i+1<v.length;i++){const a=v[i],c=v[i+1],l=len(sub(c,a));if(l<.1)continue;const s={a,b:c,l:e.l,u:nrm(sub(c,a)),L:l,mat:MATB[b]||''};if(isT||AND(b))treppeS.push(s);if(istWand(e.l))S.push(s)}}
 // Treppen: Scharen auf dem Treppen-Layer (oder unbenannt); solche Linien sind keine Wände
 const TR=treppeSchar([...new Set(treppeS.concat(S.filter(s=>s.L<=2.2)))]);
 const SW=S.filter(s=>!TR.used.has(s));
 // Schraffuren: Rechteck = Wandkörper, sonst ihre Kanten als Linien
 const bands0=[],HG={},nR={};for(const h of hatchB)if(h.hi!=null)nR[h.hi]=(nR[h.hi]||0)+1;
 for(const h of hatchB){const r=h.hi==null||nR[h.hi]===1?rechteck(h.q):null;const mat=MATB[bed(h.l)]||'';// Schraffur mit Loch: ganze Form zerlegen
  if(r&&r.T>=TMIN&&r.T<=TMAX&&r.L>=1.3*r.T){const A=add(r.a,mul(r.n,r.T/2)),B=add(r.b,mul(r.n,r.T/2));bands0.push({a:A,b:B,t:r.T,mats:mat?[mat]:[],lays:[h.l],rq:1});continue}
  const k=h.hi!=null?'h'+h.hi:'p'+hatchB.indexOf(h);(HG[k]=HG[k]||{q:[],l:h.l,mat}).q.push(h.q)}
 // Schraffuren beliebiger Form (Revit: an Öffnungen unterbrochen, Ecken als ein Stück): in Wandachsen zerlegen
 for(const g of Object.values(HG)){const A=Math.abs(g.q.reduce((s,q)=>s+flaeche(q)*Math.sign(flaeche(g.q[0])||1),0)),P=g.q.reduce((s,q)=>s+umfang(q),0);if(!P||2*A/P>TMAX*1.1)continue;// keine Wand: Fläche (Carport, Gelände)
  for(const b of schraffurBaender(g.q))bands0.push({...b,mats:g.mat?[g.mat]:[],lays:[g.l],hz:1})}
 const nHz=bands0.filter(b=>b.hz).length,rev=nHz>=6&&RA.filter(a=>a&&a.w).length>=3;// Revit: Wände als Schraffur und Öffnungen als Familien mit «Breite x Höhe» im Namen
 if(rev){const hz=bands0.filter(b=>b.hz||b.rq),rest=bands0.filter(b=>!b.hz&&!b.rq);bands0.length=0;bands0.push(...rest,...achsen(hz,evid,D.ins.map((i,k)=>RA[k]&&RA[k].w>=.3?{p:F(i.p),w:RA[k].w,u:nrm(sub(F(add(i.p,[Math.cos(i.r),Math.sin(i.r)])),F(i.p)))}:null).filter(Boolean)))}
 // Wände ohne Schraffur aus farbigen Linienpaaren (Abbruch gelb / Neu rot), nur wo keine Schraffur liegt
 const inBand=(p,B,ex=.02)=>{const u=nrm(sub(B.b,B.a)),r=sub(p,B.a),s=dot(r,u);return s>-ex&&s<len(sub(B.b,B.a))+ex&&Math.abs(cr(u,r))<=B.t/2+ex};
 // Revit schraffiert geschnittene Wände jeder Phase, nur Abbruch (gelb) nicht: gelbe Linienpaare, rundum von Wänden umschlossen
 const zu=p=>[[1,0],[-1,0],[0,1],[0,-1]].every(d=>bands0.some(B=>{const s2=sub(B.b,B.a),den=cr(d,s2);if(Math.abs(den)<1e-9)return false;const t=cr(sub(B.a,p),s2)/den,q=cr(sub(B.a,p),d)/den;return t>.05&&t<20&&q>=-.02&&q<=1.02}));
 const farb=rev?paare(colL.filter(s=>s.co==='a'&&s.L>=.4)).filter(b=>b.cos[0]==='a'&&b.cos[1]==='a'&&b.t<=.32&&len(sub(b.b,b.a))>=.8&&zu(mul(add(b.a,b.b),.5))&&![.1,.2,.3,.4,.5,.6,.7,.8,.9].some(f=>bands0.some(B=>inBand(add(b.a,mul(sub(b.b,b.a),f)),B,.01)))).map(b=>({...b,ph:'a'})):[];
 const bands=rev?bands0.concat(farb):bands0.concat(paare(SW));
 const R={c:rev?bands:stapeln(bands),cover:[],evid,texts};
 const r=rev?verbinden(bands):UL.refine(R);
 // Wandtypen nach Stärke und Layer
 const walls=r.walls.map(w=>{const t=Math.round(w.t*200)/200;const mats=new Set((w.lays||[]).map(l=>MATB[bed(l)]).filter(Boolean));
  const mat=mats.has('beton')?'beton':mats.has('mauer')?'mauer':mats.has('leicht')?'leicht':'';return{a:w.a,b:w.b,t,ext:w.ext,ph:w.ph,mat,type:typ(t,w.ext,mat),lays:w.lays,src:'dxf'}});
 // Phase der Wände aus der Farbe der Linien an ihren Flächen (Revit: Bestand schwarz, Abbruch gelb, Neu rot)
 const Uw=w=>nrm(sub(w.b,w.a));
 if(colL.length)for(const w of walls){const u=Uw(w),n=[-u[1],u[0]],Lw=len(sub(w.b,w.a)),cc={a:0,n:0,b:0};
  for(const s of colL){if(Math.abs(cr(u,s.u))>.03)continue;const oa=dot(sub(s.a,w.a),n);if(Math.abs(Math.abs(oa)-w.t/2)>.035)continue;const a=dot(sub(s.a,w.a),u),b=dot(sub(s.b,w.a),u),ov=Math.min(Lw,Math.max(a,b))-Math.max(0,Math.min(a,b));if(ov>.05)cc[s.co]+=ov}
  const tot=cc.a+cc.n+cc.b;if(tot>.3)w.ph=cc.a/tot>=.5?'a':cc.n/tot>=.5?'n':'b'}
 // Öffnungen aus Blöcken: Breite aus dem Blocknamen (Revit «… 870 x 2004») oder dem Block, Lage auf der Wand, auch wenn die Wandlinien durchlaufen
 const pr=[];const insUsed=new Set(),bo=[];let schmal=0;let PB0=null;const PB=()=>PB0||(PB0=paare(colL.map(x=>({...x}))));
 D.ins.forEach((ins,ii)=>{const k=insK[ii];if(!k)return;const E2=evid.filter(e=>e.ins===ii),P=E2.flatMap(e=>e.p);if(!P.length)return;const ra=RA[ii];
  if(ra&&ra.w!=null&&ra.w<.3){schmal++;return}// Festverglasung/Setzholz 18–20 cm: kein eigenes Bauteil
  const cc={};for(const e of E2)if(e.co)cc[e.co]=(cc[e.co]||0)+e.p.length;const ph=Object.keys(cc).sort((a,b)=>cc[b]-cc[a])[0]||null;
  const c0=F(ins.p),cen=mul(P.reduce((a,p)=>add(a,p),[0,0]),1/P.length);
  const fit=(w)=>{const u=Uw(w),Lw=len(sub(w.b,w.a));const r0=sub(c0,w.a),s0=dot(r0,u),d0=Math.abs(cr(u,r0));
   const In=P.filter(p=>{const r=sub(p,w.a),q=dot(r,u);return Math.abs(cr(u,r))<=w.t/2+.06&&q>-.15&&q<Lw+.15}).map(p=>dot(sub(p,w.a),u));
   const okI=!!(ra&&ra.w)&&d0<=w.t/2+.15&&s0>-.05&&s0<Lw+.05,okP=In.length>=Math.max(2,.25*P.length);if(!okI&&!okP)return null;
   const lo=In.length?Math.min(...In):s0,hi=In.length?Math.max(...In):s0;return{sc:(okI?d0:.5)+(1-In.length/P.length),lo:Math.max(0,lo),hi:Math.min(Lw,hi),s0,okI,Lw}};
  let best=null;walls.forEach((w,wi)=>{const f=fit(w);if(f&&(!best||f.sc<best.sc))best={wi,...f}});
  // keine Wand: daneben laufende Wand auf derselben Achse überbrücken
  if(!best){const wd0=ra&&ra.w||.9,c=ra?c0:cen;let bw=null;
   walls.forEach((w,wi)=>{const u=Uw(w),r=sub(c,w.a),d=Math.abs(cr(u,r)),s=dot(r,u),Lw=len(sub(w.b,w.a));if(d>w.t/2+.15)return;const gap=s<0?-s:s>Lw?s-Lw:0;if(gap>wd0/2+.6)return;if(!bw||gap<bw.gap)bw={wi,gap,s,Lw}});
   if(bw){const w=walls[bw.wi],u=Uw(w);if(bw.s<0)w.a=add(w.a,mul(u,bw.s-wd0/2-.05));else w.b=add(w.a,mul(u,bw.s+wd0/2+.05));
    // gegenüber noch eine Wand auf der Achse? dann bis zu ihr (eine durchgehende Wand)
    best={wi:bw.wi,...fit(w)};w.bruecke=1}}
  // immer noch keine Wand (Wand in der Zeichnung nicht geschnitten): kurzes Wandstück in der Flucht des Blocks, bis zu den nächsten Wänden
  if((!best||best.hi==null)&&ra&&ra.w){const q=F(add(ins.p,[Math.cos(ins.r),Math.sin(ins.r)])),u=nrm(sub(q,c0)),n=[-u[1],u[0]];
   const pb=PB().find(b=>Math.abs(cr(u,nrm(sub(b.b,b.a))))<.05&&Math.abs(dot(sub(c0,b.a),[-nrm(sub(b.b,b.a))[1],nrm(sub(b.b,b.a))[0]]))<.1);const t=pb?Math.round(pb.t*200)/200:.12;
   const w={a:sub(c0,mul(u,ra.w/2+.1)),b:add(c0,mul(u,ra.w/2+.1)),t,ext:false,mat:'',lays:[],src:'dxf',ph,ausTuer:1};
   for(const [k,dir] of [['a',mul(u,-1)],['b',u]]){let bd=1.5;for(const v of walls){const uv=Uw(v),nv=[-uv[1],uv[0]],den=dot(dir,nv);if(Math.abs(den)<.5)continue;const dl=dot(sub(v.a,w[k]),nv)/den;if(dl<0||dl>bd)continue;const X=add(w[k],mul(dir,dl)),sv=dot(sub(X,v.a),uv);if(sv<-.05||sv>len(sub(v.b,v.a))+.05)continue;bd=dl}if(bd<1.5)w[k]=add(w[k],mul(dir,bd))}
   w.a=w.a.map(r3);w.b=w.b.map(r3);w.type=typ(t,false,'');walls.push(w);const f=fit(w);if(f)best={wi:walls.length-1,...f}}
  if(!best||best.hi==null){pr.push({g:'ohneW',t:`${k==='fenster'?'Fenster':'Tür'} «${ins.n[0].split(' - ').slice(0,2).join(' - ')}» ohne Wand`,p:cen});return}
  const wdG=Math.round((best.hi-best.lo)*100)/100;let wd=ra&&ra.w?ra.w:wdG;if(wd<.3)return;
  let tm=best.okI?best.s0:(best.lo+best.hi)/2;if(!best.okI&&ra&&ra.w&&wdG>ra.w+.3)tm=(best.lo+best.hi)/2;tm=Math.max(wd/2,Math.min(best.Lw-wd/2,tm));
  const o={wi:best.wi,t:Math.round(tm*100)/100,wd:Math.round(wd*100)/100,kind:k,ins:ii,blk:1};if(ph)o.ph=ph;
  if(ra){if(ra.h)o.h=ra.h;if(ra.ft)o.ft=1;if(ra.hs)o.hs=1;if(k==='fenster'&&!ra.ft&&ra.h)o.sill=Math.max(0,Math.min(1.6,Math.round((2.1-ra.h)*100)/100))}
  bo.push(o);insUsed.add(ii)});
 // aus Lücken erkannte Öffnungen nur, wo kein Block liegt
 const open=r.open.filter(o=>!bo.some(b=>b.wi===o.wi&&Math.abs(b.t-o.t)<(b.wd+o.wd)/2)).concat(bo);
 if(schmal)pr.push({t:`${schmal} schmale Festverglasungen (unter 30 cm) nicht als Öffnung übernommen`,p:null,info:1});
 // Türbogen: Anschlag (Drehpunkt) und Aufschlagseite
 const arcUsed=new Set();
 for(const o of open){if(o.kind!=='tuer')continue;const w=walls[o.wi];const u=Uw(w),c=add(w.a,mul(u,o.t));
  const A=arcs.filter((a,i)=>{const d=len(sub(a.c,c));return d<=o.wd/2+.3&&a.r>=.35&&a.r<=Math.max(1.5,o.wd+.2)&&!arcUsed.has(i)});
  if(A.length){const a=A.reduce((x,y)=>Math.abs(len(sub(x.c,c))-o.wd/2)<Math.abs(len(sub(y.c,c))-o.wd/2)?x:y);arcUsed.add(arcs.indexOf(a));o.hp=a.c;o.sp=a.m;o.dbl=A.length>1&&A.some(b=>b!==a&&len(sub(b.c,a.c))>o.wd*.6)}}
 arcs.forEach((a,i)=>{if(!arcUsed.has(i)&&a.ins==null)pr.push({g:'bogen',t:'Türbogen ohne Wand',p:a.c})});
 // Linien ohne Partner (auf Wand-Layern, ab 50 cm)
 const inWall=p=>walls.some(w=>{const u=Uw(w),rr=sub(p,w.a),s=dot(rr,u);return s>-.1&&s<len(sub(w.b,w.a))+.1&&Math.abs(cr(u,rr))<=w.t/2+.04});
 const lose=rev?[]:SW.filter(s=>!s.h&&s.L>=.5&&!inWall(mul(add(s.a,s.b),.5)));
 if(lose.length)pr.push({t:`${lose.length} ${lose.length===1?'Wandlinie':'Wandlinien'} ohne Partner – keine Wand daraus gemacht`,p:mul(add(lose[0].a,lose[0].b),.5),pts:lose.slice(0,40).map(s=>mul(add(s.a,s.b),.5))});
 // Masse prüfen: Masszahl gegen Zeichnung
 let dimOk=0,dimN=0;for(const e of dims){if(!e.dm||!e.dm.L)continue;const q=e.p.map(F);if(box&&!q.some(inBox))continue;dimN++;const dt=dimText(e.dm.t),tv=zahl(dt);const txt=dt.replace('<>','').trim();
  if(tv==null||!txt){dimOk++;continue}const Lm=e.dm.L;const ok=[1,.01,.001].some(k=>Math.abs(tv*k-Lm)<.006);if(ok)dimOk++;else pr.push({g:'mass',t:`Mass «${txt}» passt nicht zur Zeichnung (${C.fm?C.fm(Lm):Lm.toFixed(2)} m)`,p:mul(add(q[1],q[2]),.5)})}
 // mehrere Pläne nebeneinander (Geschosse): Gruppen der Wände
 const grp=gruppen(walls);let wahl=null;
 if(grp.length>1){const lab=grp.map(g=>etikett(g,texts));D.grp=grp.map((g,i)=>({bb:g.bb,n:g.w.length,lab:lab[i]}));
  wahl=D.wahl!=null&&grp[D.wahl]?D.wahl:Math.max(0,lab.findIndex(l=>l&&lvMatch(l)===C.M.cur));if(D.wahl==null&&lab.every(l=>!l||lvMatch(l)!==C.M.cur))wahl=grp.reduce((a,g,i)=>g.w.length>grp[a].w.length?i:a,0);
  pr.unshift({t:`${grp.length} Pläne nebeneinander – übernommen wird ${lab[wahl]?'«'+lab[wahl]+'»':'der grösste'}. Anderen mit «Bereich wählen» oder Befehl «nur OG».`,p:mul(add([grp[wahl].bb[0],grp[wahl].bb[1]],[grp[wahl].bb[2],grp[wahl].bb[3]]),.5),info:1})}else D.grp=null;
 // Layer mit Linien, aber ohne Bedeutung
 if(hasWallLayer){const nz={};for(const e of ents)if(!e.x&&e.k!=='d'&&on(e.l)&&bed(e.l)==='andere')nz[e.l]=(nz[e.l]||0)+1;
  const nl=Object.entries(nz).sort((a,b)=>b[1]-a[1]);if(nl.length===1){const [l,n]=nl[0],e=ents.find(x=>x.l===l&&!x.x);pr.push({t:`Layer «${l}» (${n} Elemente) nicht zugeordnet – oben eine Bedeutung wählen`,p:e?F(e.p[0]):null,info:1})}
  else if(nl.length){const e=ents.find(x=>x.l===nl[0][0]&&!x.x);pr.push({t:`${nl.length} Layer ohne Bedeutung (${nl.slice(0,4).map(x=>'«'+x[0]+'»').join(', ')}${nl.length>4?' …':''}) – oben wählen, falls Wände darauf liegen`,p:e?F(e.p[0]):null,info:1})}}
 let W2=walls,O2=open,ST=TR.stairs.map(s=>({p:s.p,g:s.g,n:s.n})),TX=texts;
 if(wahl!=null){const bb=grp[wahl].bb,m=1,inb=p=>p[0]>=bb[0]-m&&p[0]<=bb[2]+m&&p[1]>=bb[1]-m&&p[1]<=bb[3]+m;const keep=walls.map(w=>inb(w.a)&&inb(w.b));const map=new Map();W2=[];walls.forEach((w,i)=>{if(keep[i]){map.set(i,W2.length);W2.push(w)}});
  O2=open.filter(o=>map.has(o.wi)).map(o=>({...o,wi:map.get(o.wi)}));ST=ST.filter(s=>s.p.every(inb));TX=texts.filter(t=>inb(t.p))}
 const bbW=W2.length?[Math.min(...W2.flatMap(w=>[w.a[0],w.b[0]])),Math.min(...W2.flatMap(w=>[w.a[1],w.b[1]])),Math.max(...W2.flatMap(w=>[w.a[0],w.b[0]])),Math.max(...W2.flatMap(w=>[w.a[1],w.b[1]]))]:null;
 const rooms=(rev&&raumstempel(TX,bbW))||raumtexte(TX);
 const nt=W2.filter(w=>w.ausTuer).length;if(nt)pr.push({t:`${nt} ${nt===1?'Wandstück':'Wandstücke'} an Türen ergänzt (Wand im Plan nicht geschnitten) – Länge prüfen`,p:mul(add(W2.find(w=>w.ausTuer).a,W2.find(w=>w.ausTuer).b),.5),pts:W2.filter(w=>w.ausTuer).map(w=>mul(add(w.a,w.b),.5))});
 const nb=W2.filter(w=>w.bruecke).length;if(nb)pr.push({t:`${nb} ${nb===1?'Wand':'Wände'} bis zur Öffnung verlängert (Fenster/Tür ohne Wandstück daneben) – prüfen`,p:mul(add(W2.find(w=>w.bruecke).a,W2.find(w=>w.bruecke).b),.5),info:1});
 const ph={a:0,n:0};for(const x of W2.concat(O2))if(x.ph==='a'||x.ph==='n')ph[x.ph]++;
 if(rev&&(ph.a||ph.n))pr.push({t:`Phasen aus den Farben: ${ph.a} Bauteile Abbruch (gelb), ${ph.n} Neu (rot), Rest Bestand`,p:null,info:1});
 const ohneF=rooms.filter(r=>r.ohne).map(r=>r.n);if(ohneF.length)pr.push({t:`Raumnamen ohne Stempel (ohne Fläche): ${ohneF.join(', ')}`,p:null,info:1});
 kurz(pr);
 const info=[`Einheit ${UNAME[D.f]||D.f} (${D.fsrc})`];if(dimN)info.push(`${dimOk} von ${dimN} Massen stimmen mit der Zeichnung überein`);
 if(rev)info.push(`${nHz} Wandstücke aus Schraffuren (Revit-Export)`);
 const det={lv:u.lv,uid:u.id,walls:W2,open:O2,stairs:ST,texts:TX,rooms,src:'dxf',dwg:true,pr,info,ms:Date.now()-t0,rev};
 UL.setDet(det);
 const n=det.walls.length,f=det.open.filter(o=>o.kind==='fenster').length,t=det.open.filter(o=>o.kind==='tuer').length;
 if(!n)return 'Keine Wände gefunden. Sind die Wand-Layer richtig zugeordnet (Feld links)?';
 return `Erkannt: ${n} Wände, ${f} Fenster, ${t} Türen${ST.length?', '+ST.length+(ST.length===1?' Treppe':' Treppen'):''}, ${rooms.length} Raumtexte. `+(pr.filter(x=>!x.info).length?`${pr.filter(x=>!x.info).length} Punkte in der Prüfliste. `:'')+'Prüfen, dann «Übernehmen».'}
// Prüfliste kurz: gleiche Meldungen zusammenfassen, Warnungen zuerst, höchstens 10 Zeilen
const GRP={ohneW:['Öffnung ohne Wand','Öffnungen ohne Wand'],bogen:['Türbogen ohne Wand','Türbogen ohne Wand'],mass:['Mass passt nicht zur Zeichnung','Masse passen nicht zur Zeichnung']};
function kurz(pr){const out=[],seen={};
 for(const x of pr){if(!x.g){out.push(x);continue}if(seen[x.g]){const y=seen[x.g];y.n++;y.pts.push(x.p);y.alle.push(x.t);continue}const y={...x,n:1,pts:[x.p],alle:[x.t]};seen[x.g]=y;out.push(y)}
 for(const y of Object.values(seen))if(y.n>1){y.t=`${y.n} ${GRP[y.g][1]}${y.g==='mass'?' (z. B. '+y.alle.slice(0,2).map(t=>t.replace(/^Mass /,'').replace(/ passt nicht zur Zeichnung/,'')).join(', ')+')':''}`;y.pts=y.pts.filter(Boolean).slice(0,40)}
 out.sort((a,b)=>(a.info?1:0)-(b.info?1:0));const n=out.length;if(n>10){out.length=9;out.push({t:`… und ${n-9} weitere Hinweise`,p:null,info:1})}
 pr.length=0;pr.push(...out);return pr}
// Masstext: «\X» trennt die untere Zeile ab (Revit: Höhe), hochgestellte Ziffer = halbe Einheit (85⁵ = 85.5)
function dimText(s){s=String(s||'').split('\\X')[0].replace(/[{}]/g,'').replace(/\\[AQHCFTWfpL][^;\\]*;?/g,'').replace(/\\S([^;^#\/]*)[\^#\/][^;]*;/g,'\u0001$1');
 if(s.includes('\u0001')){const [m,x]=s.split('\u0001');s=x&&/^\d+$/.test(x.trim())?(m.includes('.')?m+x.trim():m+'.'+x.trim()):m}return s.trim()}
// Raumstempel (Revit/Archicad): Name oben, darunter B/W/D-Beläge, «BF 17.48 m²», «FF 1.62 m²». Nur der Name wird Raumname, BF die Kontrollfläche.
const NICHTRAUM=/^(UK|OK|RAF|MFB|B|W|D|BF|FF|NF|HNF|M|H|BRH|STK|DN|KS|AK)(?![A-Za-zÄÖÜäöüéè])|->|=|:|^[±+\-]?\s*\d/i;
const istName=s=>{s=String(s||'').trim();return /[A-Za-zÄÖÜäöüé]{2,}/.test(s)&&s.length<=30&&!NICHTRAUM.test(s.replace(/^\/\s*/,''))&&s.split(/\s+/).length<=3};
function raumstempel(T,bb){const BF=T.filter(t=>/^BF$/i.test(t.x.trim()));if(!BF.length)return null;
 const fl=lab=>{let b=null,bd=1e9;for(const t of T){const m=t.x.trim().match(/^(\d+(?:[.,]\d+)?)\s*m(²|2)$/i);if(!m)continue;const dx=t.p[0]-lab.p[0],dy=Math.abs(t.p[1]-lab.p[1]);if(dx>0&&dx<3&&dy<Math.max(.06,(lab.h||.1)*.6)&&dx<bd){bd=dx;b=+m[1].replace(',','.')}}return b};
 const used=new Set(),R=[],HS=[];
 for(const bf of BF){const h=bf.h||.1;const col=T.filter(t=>Math.abs(t.p[0]-bf.p[0])<h*.6&&/^(B|W|D|BF|FF)$/i.test(t.x.trim())&&Math.abs(t.p[1]-bf.p[1])<h*8);const top=Math.max(bf.p[1],...col.map(t=>t.p[1]));
  const K=T.filter(t=>!used.has(t)&&t.p[1]>top+h*.8&&t.p[1]<top+h*20&&t.p[0]>bf.p[0]-h*5&&t.p[0]<bf.p[0]+h*15&&istName(t.x));if(!K.length)continue;
  const hm=Math.max(...K.map(t=>t.h||0));let N=K.filter(t=>(t.h||0)>=hm*.85);const y0=Math.min(...N.map(t=>t.p[1]));N=N.filter(t=>t.p[1]<y0+hm*1.2).sort((a,b)=>a.p[0]-b.p[0]);N.forEach(t=>used.add(t));HS.push(hm);
  const alt=N.filter(t=>t.co!=='n'),neu=N.filter(t=>t.co==='n'),nm=(alt.length?alt:neu).map(t=>t.x.trim()).join(' ').replace(/^\/\s*/,'');
  const r={n:nm,p:mul(add(N[0].p,bf.p),.5),a:fl(bf)};if(alt.length&&neu.length){const nn=neu.map(t=>t.x.trim()).join(' ');r.neu=/^\//.test(nn)?nm+' '+nn:nn}R.push(r)}
 if(!R.length)return null;
 // Raumnamen ohne Stempel: gleiche Schrifthöhe wie die Stempelnamen, im Gebäude, nicht aus Plankopf/Legende
 const H=HS.sort((a,b)=>a-b)[HS.length>>1];
 for(const t of T){if(used.has(t)||!istName(t.x)||Math.abs((t.h||0)-H)>H*.15)continue;if(/PLANKOPF|TITLE|RAHMEN|LEGEND|BAUTEILLISTE|NORDPFEIL|SCHNITT/i.test(t.blk||''))continue;
  if(bb&&(t.p[0]<bb[0]||t.p[0]>bb[2]||t.p[1]<bb[1]||t.p[1]>bb[3]))continue;if(R.some(r=>r.n===t.x.trim()&&len(sub(r.p,t.p))<3))continue;R.push({n:t.x.trim().replace(/^\/\s*/,''),p:add(t.p,[H*1.5,H*.4]),a:null,ohne:1})}
 return R}
// Wandtyp: Normtyp, wenn die Stärke passt, sonst eigener Typ in der gemessenen Stärke
function typ(t,ext,mat){
 const std=Object.entries(C.WT).filter(([k,d])=>!d.bestand&&!/^(AWd|IWd|LWd)/.test(k)&&(ext?/^AW/.test(k):!/^AW/.test(k))).find(([k,d])=>Math.abs(d.layers.reduce((s,l)=>s+l[1],0)-t)<.003&&(!mat||d.layers.some(l=>l[0]===mat)||(mat==='leicht'&&d.layers.some(l=>l[0]==='install'))));
 if(std)return std[0];
 const m=mat||(t>=.18?'beton':t>=.12?'mauer':'leicht');const cm=Math.round(t*1000)/10,ks=String(cm).replace('.','_');
 const k=(ext?'AWd':m==='leicht'?'LWd':'IWd')+ks;
 if(!C.WT[k]){const MN={beton:'Beton',mauer:'Mauerwerk',leicht:'Leichtbau'};let ly;
  if(ext&&t>=.3)ly=[[m==='leicht'?'mauer':m,Math.round((t-.16)*1000)/1000],['daemm',.16]];else if(m==='leicht')ly=t>=.06?[['andere',.0125],['install',Math.round((t-.025)*1000)/1000],['andere',.0125]]:[['andere',t]];else ly=[[m,t]];
  C.WT[k]={name:`${ext?'Aussenwand':'Wand'} ${MN[m]} ${String(cm).replace('.',',')} cm (aus DXF)`,kurz:`${ext?'AW':m==='leicht'?'LW':'IW'} ${cm}`,layers:ly,putz:[.01,.01],aw:!!ext,dxf:1}}
 return k}
function gruppen(walls){if(!walls.length)return[];const n=walls.length,P=walls.map((_,i)=>i),f=i=>P[i]===i?i:(P[i]=f(P[i]));
 const bb=walls.map(w=>[Math.min(w.a[0],w.b[0])-w.t,Math.min(w.a[1],w.b[1])-w.t,Math.max(w.a[0],w.b[0])+w.t,Math.max(w.a[1],w.b[1])+w.t]);const g=1.5;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const A=bb[i],B=bb[j];if(A[0]-g<=B[2]&&B[0]-g<=A[2]&&A[1]-g<=B[3]&&B[1]-g<=A[3])P[f(j)]=f(i)}
 const G={};walls.forEach((w,i)=>{const r=f(i);(G[r]=G[r]||{w:[],bb:[1e9,1e9,-1e9,-1e9]});const q=G[r];q.w.push(i);const b=bb[i];q.bb=[Math.min(q.bb[0],b[0]),Math.min(q.bb[1],b[1]),Math.max(q.bb[2],b[2]),Math.max(q.bb[3],b[3])]});
 return Object.values(G).filter(q=>q.w.length>=3).sort((a,b)=>a.bb[0]-b.bb[0])}
const LVRX=/\b(\d\.?\s*(?:UG|OG)|UG|EG|OG|DG|ATTIKA|ERDGESCHOSS|OBERGESCHOSS|UNTERGESCHOSS|DACHGESCHOSS|KELLER(?:GESCHOSS)?)\b/i;
function etikett(g,texts){const b=g.bb,W=b[2]-b[0],H=b[3]-b[1];let best=null,bd=1e9;
 for(const t of texts){const m=t.x.match(LVRX);if(!m)continue;const p=t.p;if(p[0]<b[0]-2||p[0]>b[2]+2||p[1]<b[1]-Math.max(4,H*.4)||p[1]>b[3]+Math.max(4,H*.4))continue;const d=Math.hypot(Math.max(0,b[0]-p[0],p[0]-b[2]),Math.max(0,b[1]-p[1],p[1]-b[3]));if(d<bd){bd=d;best=m[1]}}void W;return best}
function lvMatch(l){const s=String(l).toUpperCase().replace(/\s+/g,'').replace(/ERDGESCHOSS/,'EG').replace(/OBERGESCHOSS/,'OG').replace(/UNTERGESCHOSS|KELLER(GESCHOSS)?/,'UG').replace(/DACHGESCHOSS/,'DG');
 const L=C.M.levels.find(v=>v.id.toUpperCase()===s||String(v.name).toUpperCase().replace(/\s+/g,'')===s)||C.M.levels.find(v=>s.length>=2&&(v.id.toUpperCase().replace(/\./g,'')===s.replace(/\./g,'')));return L?L.id:null}
// Raumtexte: Name (mit Buchstaben) und Fläche, Flächenangaben in der Nähe dazunehmen
function raumtexte(texts){const R=[],area=[];
 for(const t of texts){const s=t.x.trim();if(LVRX.test(s)&&/GRUNDRISS|GESCHOSS|1\s*:\s*\d/i.test(s))continue;if(/^(M|MST|MASSSTAB)?\.?\s*1\s*:\s*\d+$/i.test(s)||/GRUNDRISS|SCHNITT|FASSADE|ANSICHT|SITUATION|PLAN\b/i.test(s))continue;
  const am=s.match(/(\d+(?:[.,]\d+)?)\s*m(²|2)(?![A-Za-z0-9])/i);const nm=s.replace(/(NGF|HNF|NNF|BF|NF|F\s*=)?\s*\d+(?:[.,]\d+)?\s*m(²|2)(?![A-Za-z0-9])/ig,'').replace(/\s+/g,' ').trim();
  if(/[A-Za-zÄÖÜäöüé]{2,}/.test(nm)&&!/^(H|B|BRH|UK|OK|RH|LH|STK|DN|KS)(?![A-Za-zÄÖÜäöüéè])/i.test(nm)&&nm.length<=40)R.push({n:nm,p:t.p,a:am?+am[1].replace(',','.'):null});else if(am)area.push({a:+am[1].replace(',','.'),p:t.p})}
 for(const a of area){let b=null,bd=2;for(const r of R){const d=len(sub(r.p,a.p));if(d<bd&&r.a==null){bd=d;b=r}}if(b)b.a=a.a}
 return R}

/* ================= Übernehmen ================= */
const NUTZ=n=>{const s=n.toLowerCase();return/küche|kueche|kochen/.test(s)?'Kochen':/bad|wc|dusche|du\b|toilette/.test(s)?'Bad/WC':/zimmer|schlaf|kind|gast|büro|arbeit/.test(s)?'Schlafen':/gang|korridor|flur|entr|diele|eingang|vorplatz|treppe|halle/.test(s)?'Verkehr':/reduit|abstell|keller|lager|garderobe|schrank|estrich/.test(s)?'Abstellen':/technik|heiz|hausw|wasch/.test(s)?'Technik':'Wohnen'};
function uebernehmen(det){const UL=U(),lv=det.lv;if(C.M.cur!==lv)C.setLevel(lv);const M=C.M;M.wtImport=M.wtImport||{};
 const PH=M.pv==='umbau'||M.pv==='bestand'?'b':null;
 for(const w of det.walls)if(C.WT[w.type]&&C.WT[w.type].dxf)M.wtImport[w.type]=C.WT[w.type];
 // Phase: im Umbau aus der Farbe (Abbruch gelb → Bestand + Abbruch, Neu rot → neu), sonst wie bisher
 const phx=(x,el)=>{if(!PH||!el)return;if(det.rev&&x.ph==='n'){el.ph='n';return}el.ph=PH;if(det.rev&&x.ph==='a')el.ab=true};
 const made=det.walls.map(w=>{const x=C.addWall(lv,w.a,w.b,w.type);phx(w,x);return x});
 let no=0,nf=0,nk=0;for(const o of det.open){const w=made[o.wi];if(!w){nf++;continue}const d=det.walls[o.wi];const u=nrm(sub(d.b,d.a)),c=add(d.a,mul(u,o.t)),uw=nrm(sub(w.b,w.a)),t=dot(sub(c,w.a),uw);
  const Lt=o.kind==='fenster'?C.FTPL.filter(x=>o.hs?x.id==='HS300':o.ft?x.id==='FT100':x.sill>0):C.TTPL;const tp=(Lt.length?Lt:o.kind==='fenster'?C.FTPL:C.TTPL).reduce((a,b)=>Math.abs(b.w-o.wd)<Math.abs(a.w-o.wd)?b:a);
  const ex={w:o.wd};if(o.kind==='fenster'&&o.wd>=2.4&&!o.h){ex.h=2.3;ex.sill=0}if(o.kind==='tuer')ex.h=o.h||tp.h;
  if(o.kind==='fenster'&&o.h){ex.h=o.h;ex.sill=o.ft||o.hs?0:(o.sill!=null?o.sill:tp.sill)}
  if(PH){const q={};phx(o,q);Object.assign(ex,q)}
  if(o.hp&&!o.dbl){ex.hinge=dot(sub(o.hp,c),uw)<0?'l':'r';ex.swing=dot(sub(o.sp,c),[-uw[1],uw[0]])>0?'in':'out'}
  let r=C.placeOpening(w,o.kind,tp.id,t,ex);
  // altes Fenster (Abbruch) und neues am selben Ort: beide behalten, sie gehören zu verschiedenen Phasen
  if(r.err&&/berschneidet/.test(r.err)&&det.rev&&(o.ph==='n'||o.ph==='a')){C.M.open.push(Object.assign({id:C.nid(o.kind==='fenster'?'F':'T'),kind:o.kind,wall:w.id,tpl:tp.id,t:Math.max(o.wd/2,t),w:tp.w,h:tp.h,sill:o.kind==='fenster'?tp.sill:0,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in'},ex));r={}}
  // kurze Wand (Fenster über Eck, Leibungen): Breite schrittweise verkleinern, Hinweis in der Meldung
  for(let k=1;r.err&&/kurz|berschneidet/.test(r.err)&&o.wd-.05*k>=.4&&k<=12;k++){ex.w=Math.round((o.wd-.05*k)*100)/100;r=C.placeOpening(w,o.kind,tp.id,t,ex);if(!r.err)nk++}
  if(r.err&&/berschneidet/.test(r.err)&&det.rev&&(o.ph==='n'||o.ph==='a')){C.M.open.push(Object.assign({id:C.nid(o.kind==='fenster'?'F':'T'),kind:o.kind,wall:w.id,tpl:tp.id,t:Math.max(ex.w/2,t),w:tp.w,h:tp.h,sill:o.kind==='fenster'?tp.sill:0,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in'},ex));r={}}
  if(!r.err)no++;else nf++}
 let ns=0;for(const s of det.stairs||[]){const e1=sub(s.p[1],s.p[0]),e2=sub(s.p[3],s.p[0]);// e1 = Stufenlinie (Breite), e2 = Lauf
  const a=mul(add(s.p[0],s.p[1]),.5),b=add(a,e2);const st=C.mkStair(lv,a,add(b,mul(nrm(e2),s.g)),Math.round(len(e1)*100)/100);st.g=Math.round(s.g*100)/100;if(PH)st.ph=PH;st.pruef='Treppe aus DXF – Laufrichtung prüfen';C.M.stairs.push(st);ns++}
 // Räume an den Raumtexten (Rechteck zwischen den Wandflächen)
 C.joints();let nr=0;const pr2=[];
 const inR=[];
 // Revit-Export: Raum = Fläche zwischen den Wänden (auch nicht rechteckig); grösster Stempel zuerst, offene Bereiche nehmen die Stempel darin mit
 const RR=(det.rooms||[]).slice();if(det.rev)RR.sort((a,b)=>(b.a||0)-(a.a||0));
 for(const t of RR){if(M.rooms.some(r=>r.lv===lv&&C.inPoly(t.p,r.poly)))continue;if(C.wallAt(t.p,.02))continue;let poly=null;
  if(det.rev&&C.waende&&C.waende.faceAt){try{poly=C.waende.faceAt(lv,t.p)}catch(e){poly=null}if(poly){const A=Math.abs(C.polyArea(poly));if(A<.6||A>500)poly=null;else poly=poly.map(q=>[+q[0].toFixed(4),+q[1].toFixed(4)])}}
  if(!poly){const b=UL.rectAt(t.p,lv);if(!b)continue;const [x0,y0,x1,y1]=b;if(x1-x0<.6||y1-y0<.6)continue;poly=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
  if(C.polyArea(poly)<0)poly=poly.slice().reverse();
  const r={id:C.nid('R'),lv,name:t.n.slice(0,30),nutz:NUTZ(t.n),poly};if(t.neu)r.neu=t.neu.slice(0,30);M.rooms.push(r);nr++;
  const mit=det.rev?(det.rooms||[]).filter(q=>q!==t&&C.inPoly(q.p,poly)):[];if(mit.length)inR.push(`${t.n} (mit ${mit.map(q=>q.n).join(', ')})`);
  const soll=(t.a||0)+mit.reduce((s,q)=>s+(q.a||0),0);
  if(t.a){const A=Math.abs(C.polyArea(poly));if(Math.abs(A-soll)>Math.max(.5,soll*.05))pr2.push(`${t.n}: Fläche im Plan ${Math.round(soll*100)/100} m², gezeichnet ${A.toFixed(1)} m²`)}}
 // übrige geschlossene Bereiche wie bisher per Zauberstab (Häkchen «Räume anlegen» im Feld)
 const zs=document.querySelector('#ul_rooms');if((!zs||zs.checked)&&UL.rooms&&!(det.rev&&(det.rooms||[]).some(r=>r.a)))nr+=UL.rooms(lv,[]);// mit Raumstempeln keine Räume ohne Namen (Gärten, Höfe)
 const e=C.extents(lv);if(e){const sv=C.svg,P=290,W=Math.max(200,(sv.clientWidth||800)-P),H=sv.clientHeight||600;C.pv.s=Math.min(W/(e[2]-e[0]+3),H/(e[3]-e[1]+3));C.pv.cx=(e[0]+e[2])/2-P/2/C.pv.s;C.pv.cy=(e[1]+e[3])/2}
 C.commit();
 const m=`${made.filter(Boolean).length} Wände, ${no} Öffnungen${ns?', '+ns+(ns===1?' Treppe':' Treppen'):''} und ${nr} Räume übernommen${PH?' (als Bestand)':''}. `+(nk?nk+' Öffnungen schmaler gesetzt (Wand zu kurz). ':'')+(nf?nf+' Öffnungen passten nicht auf ihre Wand. ':'')+(inR.length?'Offene Bereiche ohne Wand dazwischen: '+inR.join('; ')+'. ':'')+(pr2.length?'Flächen weichen ab: '+pr2.join('; ')+'. ':'')+'«unterlage aus» blendet die Originalzeichnung aus. Alles normal bearbeitbar, Ctrl+Z macht es rückgängig.';
 C.say(m);return m}

/* ================= Feld links (in der Unterlage) ================= */
function panel(u){const L=u.dxf.layers,D=u.dwg;LG=D.lg||{};
 const rows=Object.entries(L).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,l])=>{const b=bedOf(k);
  return`<div class="dwr" data-dwrow="${esc(k)}"><label title="${esc(k)} – Häkchen = sichtbar"><input type="checkbox" data-lay="${esc(k)}" ${l.on?'checked':''}> ${esc(k)} <small>${l.n}</small></label>${!MEM[k.toUpperCase()]&&LG[k]?'<small class="dwlg" title="Bedeutung aus dem Inhalt geraten (Schraffuren, Blöcke, Texte)">Inhalt</small>':''}<select data-dwl="${esc(k)}">${BED.map(([v,n])=>`<option value="${v}" ${v===b?'selected':''}>${n}</option>`).join('')}</select></div>`}).join('');
 return`<div class="dwi"><div style="margin-top:6px"><b>Plan übernehmen</b> <small>${esc(D.fmt)} · Einheit ${esc(UNAME[D.f]||D.f)} (${esc(D.fsrc)})</small></div>
<div style="margin:3px 0"><b>Layer</b> <small>→ Bedeutung (wird fürs Büro gemerkt)</small></div><div class="dwly">${rows}</div>
<div class="r"><button data-dwb="rahmen" class="${MODE?'on':''}" title="Nur einen Teil des Plans übernehmen (z. B. ein Geschoss von mehreren nebeneinander)">Bereich wählen</button>${D.rahmen?'<button data-dwb="ganz">Ganzer Plan</button>':''}<select data-dwb="einh" title="Einheit der Zeichnung">${[.001,.01,1].map(f=>`<option value="${f}" ${f===D.f?'selected':''}>${UNAME[f]}</option>`).join('')}</select></div>${MODE?'<small>Rahmen über den gewünschten Plan ziehen.</small>':''}</div>`}
function detHtml(det){const P=det.pr||[];
 return`<div id="dw_info"><small>${(det.info||[]).map(esc).join(' · ')}</small></div>`+
  (P.length?`<div class="dwpr"><b>Prüfliste</b>${P.map((x,i)=>`<div class="dwp ${x.info?'i':''}" data-dwp="${i}">${x.info?'ℹ':'⚠'} ${esc(x.t)}</div>`).join('')}</div>`:'<div class="dwpr ok"><small>Prüfliste: alles passt zusammen.</small></div>')+
  ((det.rooms||[]).length?`<div><small>Räume: ${det.rooms.map(r=>esc(r.n)+(r.a?' '+r.a+' m²':'')).join(', ')}</small></div>`:'')}
const ST=document.createElement('style');ST.textContent=`#ulp .dwly{max-height:170px;overflow:auto;border:1px solid #eee;border-radius:6px;padding:2px 3px}#ulp .dwr{display:flex;align-items:center;gap:4px;justify-content:space-between;padding:1px 0}
#ulp .dwlg{font-size:9px;color:#1c5fa8;border:1px solid #a5c8f0;border-radius:4px;padding:0 3px}#ulp .dwr label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}#ulp .dwr select{font:inherit;font-size:11px;width:118px;padding:1px}#ulp .dwpr{margin:6px 0;border:1px solid #f0c36d;background:#fffaf0;border-radius:7px;padding:4px 6px}
#ulp .dwpr.ok{border-color:#b2f2bb;background:#f4fff5}#ulp .dwp{cursor:pointer;padding:2px 0;color:#8a4b00}#ulp .dwp.i{color:#1c5fa8}#ulp .dwp:hover{text-decoration:underline}#ulp select[data-dwb]{font:inherit;padding:3px}`;
document.head.appendChild(ST);
let MODE=null,RZ=null,MARK=null;
const aktiv=()=>{const u=U()&&U().cur();return u&&u.dwg?u:null};
function neu(u,msg){erkennen(u).then(r=>C.say((msg?msg+' ':'')+r))}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#ulp'))return;const u=aktiv();if(!u)return;
 if(t.dataset.dwl!==undefined){const k=t.dataset.dwl,v=t.value;MEM[k.toUpperCase()]=v;memSave();if(u.dxf.layers[k])u.dxf.layers[k].on=v!=='aus';u.dxf.layers=Object.assign({},u.dxf.layers);saveUL();
  neu(u,`Layer «${k}» = ${BED.find(b=>b[0]===v)[1]} (fürs Büro gemerkt).`);return}
 if(t.dataset.lay!==undefined&&U().det&&U().det.dwg){setTimeout(()=>neu(u),0);return}
 if(t.dataset.dwb==='einh'){const f=+t.value,k=f/u.dwg.f;if(!(k>0)||k===1)return;skal(u,k);u.dwg.f=f;u.dwg.fsrc='von Hand';saveUL();U().fitTo(u);neu(u,`Einheit ${UNAME[f]}.`)}},true);
function skal(u,k){const S=p=>[r3(p[0]*k),r3(p[1]*k)];for(const e of u.dxf.ents.concat(u.dwg.x||[])){e.p=e.p.map(S);if(e.h)e.h*=k;if(e.ar)e.ar={...e.ar,c:S(e.ar.c),s:S(e.ar.s),e:S(e.ar.e),m:S(e.ar.m),r:e.ar.r*k};if(e.dm)e.dm={...e.dm,L:e.dm.L*k}}
 u.dxf.bb=u.dxf.bb.map(x=>r3(x*k));u.dwg.ins.forEach(i=>i.p=S(i.p));u._sig=null}
const saveUL=()=>{try{const L=U().UL;localStorage.setItem('bzcad-unterlage-v1',JSON.stringify(Object.fromEntries(Object.entries(L).map(([k,a])=>[k,a.map(u=>{const o={};for(const q in u)if(!q.startsWith('_'))o[q]=u[q];return o})]))))}catch(e){}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ulp [data-dwb],#ulp [data-dwp]');if(!b||b.tagName==='SELECT')return;const u=aktiv();if(!u)return;
 if(b.dataset.dwp!==undefined){const det=U().det;const x=det&&det.pr[+b.dataset.dwp];if(x&&x.p){C.pv.cx=x.p[0]-145/C.pv.s;C.pv.cy=x.p[1];MARK={p:x.p,pts:x.pts||[x.p],t:Date.now()};C.renderPlan()}return}
 const k=b.dataset.dwb;
 if(k==='rahmen'){MODE=MODE?null:'rahmen';RZ=null;U().panel();C.renderPlan();if(MODE)C.say('Rahmen über den Plan ziehen, der übernommen werden soll.');return}
 if(k==='ganz'){u.dwg.rahmen=null;u.dwg.wahl=null;MODE=null;neu(u,'Ganzer Plan.');return}},true);
// Rahmen ziehen (vor dem Verschieben der Unterlage)
C.HOOKS.down.unshift((e,p)=>{if(!MODE||C.tool!=='unterlage'||e.button!==0)return false;RZ={a:p,b:p};C.renderPlan();return true});
C.HOOKS.move.unshift((e,p)=>{if(!MODE||!RZ)return false;RZ.b=p;C.renderPlan();return true});
C.HOOKS.up.unshift(()=>{if(!MODE||!RZ)return false;const u=aktiv();const a=RZ.a,b=RZ.b;RZ=null;MODE=null;
 if(u&&Math.abs(a[0]-b[0])>.5&&Math.abs(a[1]-b[1])>.5){u.dwg.rahmen=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];u.dwg.wahl=null;neu(u,'Nur der Bereich im Rahmen.')}else{U().panel();C.renderPlan()}return true});
C.HOOKS.keys.unshift((e,k)=>{if(MODE&&k==='escape'){MODE=null;RZ=null;U().panel();C.renderPlan();return true}return false});
 // Schraffuren (hellgrau gefüllt) und Masse der Originalzeichnung unter dem Plan
C.HOOKS.planUnder.push(lv=>{const UL=U();if(!UL)return'';let o='';
 for(const u of UL.UL[lv]||[]){if(!u.vis||!u.dwg||!u.dwg.x)continue;const L=u.dxf.layers,P=q=>C.W2S(UL.F2M(u,q)).map(v=>v.toFixed(1)).join(' ');let h='',d='',tx='';
  for(const e of u.dwg.x){if(!L[e.l]||L[e.l].on===false)continue;if(e.k==='h')h+='M'+e.p.map(P).join('L')+'Z';
   else if(e.k==='d'){d+='M'+e.p.map(P).join('L');const m=C.W2S(UL.F2M(u,mul(add(e.p[1],e.p[2]),.5))),fs=Math.max(0,.18*C.pv.s);if(fs>=6){const a=sub(e.p[2],e.p[1]),an=-(Math.atan2(a[1],a[0])+u.r)*180/Math.PI,an2=an>90?an-180:an<-90?an+180:an;
     const dt=dimText(e.dm.t);tx+=`<text x="${m[0].toFixed(1)}" y="${(m[1]-2).toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="#5a6b80" transform="rotate(${an2.toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)})">${esc(dt&&dt!=='<>'?dt.replace('<>',e.dm.L.toFixed(2)):e.dm.L.toFixed(2))}</text>`}}}
  const op=Math.min(1,u.op+.25);if(h)o+=`<path data-dwh="1" d="${h}" fill="#8a94a3" fill-opacity="${(op*.35).toFixed(2)}" stroke="none" fill-rule="evenodd" pointer-events="none"/>`;
  if(d)o+=`<path data-dwd="1" d="${d}" fill="none" stroke="#5a6b80" stroke-width=".7" opacity="${op}" pointer-events="none"/>`;if(tx)o+=`<g opacity="${op}" pointer-events="none">${tx}</g>`}
 return o});
C.HOOKS.planDraw.push(lv=>{let o='';const u=aktiv();if(!u||C.tool!=='unterlage'||u.lv!==lv)return'';
 const rect=(r,st)=>{const a=C.W2S([r[0],r[1]]),b=C.W2S([r[2],r[3]]);return`<rect x="${Math.min(a[0],b[0]).toFixed(1)}" y="${Math.min(a[1],b[1]).toFixed(1)}" width="${Math.abs(b[0]-a[0]).toFixed(1)}" height="${Math.abs(b[1]-a[1]).toFixed(1)}" ${st} pointer-events="none"/>`};
 if(RZ)o+=rect([Math.min(RZ.a[0],RZ.b[0]),Math.min(RZ.a[1],RZ.b[1]),Math.max(RZ.a[0],RZ.b[0]),Math.max(RZ.a[1],RZ.b[1])],'fill="#1f6feb" fill-opacity=".06" stroke="#1f6feb" stroke-width="1.5" stroke-dasharray="6 4"');
 if(u.dwg.rahmen)o+=rect(u.dwg.rahmen,'data-dwrahmen="1" fill="none" stroke="#1f6feb" stroke-width="1.2" stroke-dasharray="8 4"');
 const det=U().det;if(det&&det.dwg&&det.lv===lv){if(u.dwg.grp&&!u.dwg.rahmen)for(const g of u.dwg.grp)o+=rect(g.bb,'fill="none" stroke="#868e96" stroke-width="1" stroke-dasharray="3 4"');
  for(const t of det.rooms||[]){const s=C.W2S(t.p);o+=`<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="4" fill="#ae3ec9" pointer-events="none" data-dwraum="1"/>`}}
 if(MARK&&Date.now()-MARK.t<8000)for(const p of MARK.pts){const s=C.W2S(p);o+=`<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="11" fill="none" stroke="#e03131" stroke-width="2" pointer-events="none" data-dwmark="1"/>`}
 return o});

/* ================= Befehle ================= */
function waehlen(){C.setTool('unterlage');setTimeout(()=>{const f=document.querySelector('#ul_file');if(f)f.click()},0)}
C.HOOKS.commands.unshift((s)=>{
 if(/^(plan|dxf|dwg|fremden plan|fremdplan)( (übernehmen|uebernehmen|importieren|einlesen))$|^(dwg|dwg laden)$/.test(s)){setTimeout(waehlen,0);return'DXF- oder DWG-Datei wählen – Wände, Fenster, Türen, Treppen und Räume werden erkannt.'}
 const u=aktiv(),det=U()&&U().det;if(!u)return null;
 if(/^(bereich w(ä|ae)hlen|rahmen)$/.test(s)){C.setTool('unterlage');MODE='rahmen';U().panel();return'Rahmen über den Plan ziehen, der übernommen werden soll.'}
 if(/^(ganzer plan|alles)$/.test(s)){u.dwg.rahmen=null;u.dwg.wahl=null;neu(u);return'Ganzer Plan …'}
 const m=s.match(/^nur (?:das |im |den )?([a-z0-9. ]+)$/);if(m&&u.dwg.grp){const want=lvMatch(m[1])||m[1].toUpperCase();const i=u.dwg.grp.findIndex(g=>g.lab&&(lvMatch(g.lab)===want||g.lab.toUpperCase().replace(/\s/g,'')===m[1].toUpperCase().replace(/\s/g,'')));
  if(i>=0){u.dwg.wahl=i;u.dwg.rahmen=null;const L=C.M.levels.find(l=>l.id===want);if(L&&C.M.cur!==L.id){C.setLevel(L.id);const A=U().UL;for(const k in A){const j=A[k].indexOf(u);if(j>=0&&k!==L.id){A[k].splice(j,1);(A[L.id]=A[L.id]||[]).push(u);u.lv=L.id}}saveUL()}neu(u);return`Nur «${u.dwg.grp[i].lab}» …`}}
 if(det&&det.dwg){const w=s.match(/^(innen)?w(?:ä|ae|a)nde?\s*(?:=\s*)?(\d+(?:[.,]\d+)?)\s*(?:cm)?$/);// «aussenwände 36» wählt wie bisher den Wandtyp (mod/unterlage.js)
  if(w){const v=parseFloat(w[2].replace(',','.'))/100;if(!(v>=.05&&v<=.8))return'Stärke in cm angeben, z. B. «wände 15».';const ext=false;let n=0;
   for(const x of det.walls)if(!!x.ext===ext){x.t=v;x.type=typ(v,x.ext,x.mat);n++}U().setDet(det);return`${n} ${ext?'Aussenwände':'Innenwände'} auf ${String(Math.round(v*1000)/10).replace('.',',')} cm gesetzt.`}}
 return null});

/* ================= Anmelden ================= */
if(C.RB)C.RB.extra.push(()=>({tab:'Einfügen',group:'Unterlagen',icon:'laden',label:'Plan übernehmen (DXF/DWG)',title:'Plan eines anderen Büros (DXF oder DWG) laden: Wände, Fenster, Türen, Treppen und Räume werden erkannt und als Bauteile übernommen',run:waehlen}));
C.EINFUEGEN=(C.EINFUEGEN||[]).concat([{id:'imp:dwg',name:'Plan übernehmen (DXF/DWG) …',info:'fremder Grundriss → Wände, Öffnungen, Treppen, Räume',run:waehlen}]);
C.DWGIMP={georef,laden,erkennen,uebernehmen,panel,detHtml,lesen,einheit,raten,bedOf,typ,get MODE(){return MODE}};
