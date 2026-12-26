// mod:planart – gemeinsamer Rahmen für weitere Planarten auf Planblättern (Christian 25.12.2026: «Pläne: Einbauschränke, Türen, Tore, … Einteilungsplan
// bei Einsteinmauerwerk, Estrichabteile …»). Eine Planart meldet sich mit C.planart({…}) an und bekommt Ansichten fürs Blatt, das Öffnen, den Klick
// aufs Bauteil, die Tabelle und den Link unter «Pläne». Die Zeichnungen selbst stehen in tuerplan.js, steinplan.js, abteilplan.js, briefplan.js.
//  t  Kennung in M.dp (E.t), k Kennung der Ansicht «k:<Eintrag>.<Ansicht>»
//  name(E) Titel des Blatts · lage(E) Angaben zum Zeichnen oder null (Bauteil weg) · ansichten(X) [[Ansicht,Titel,Massstab],…]
//  zeichne(X,v,greif) Bild in Metern; greif(id,Fläche) macht ein Bauteil anklickbar · bauteil(X) Bauteil, das «Öffnen» im Grundriss wählt
//  L,n,leer,sc,angaben,teilen,b3 wie C.detailplan.EX · link [Kürzel,Text,Hinweis,wenn()] Link nur, wenn das Projekt ihn braucht
const C=window.CAD,H=C.HOOKS,Z=C.z20,DP=C.detailplan,f1=v=>(+v).toFixed(1);
const spalt=k=>{const i=String(k||'').lastIndexOf('.');return[k.slice(0,i),k.slice(i+1)]};
C.planart=function(A){const {k,t}=A,UM={};let RK=null,ED=null;
 const E_=a=>DP.eintrag(spalt(a)[0]),lage=E=>E?A.lage(E):null,an=a=>{const X=lage(E_(a));return X&&A.ansichten(X).find(v=>v[0]===spalt(a)[1])},tit=a=>(an(a)||[])[1]||'Ansicht';
 const greif=(id,Q)=>{if(!ED)return'';(UM[ED][id]=UM[ED][id]||[]).push(Q);return C.blattEdit.flaeche(id,Q)};
 // Masse und Text auf allen Zeichnungen des Blatts gleich gross, auch im 1:50
 const bild=a=>{const X=lage(E_(a)),g=Z.gross;Z.gross=1;try{return X&&an(a)?A.zeichne(X,spalt(a)[1],greif):''}finally{Z.gross=g}};
 const zeichne=(a,offen)=>{const w=C.svg.clientWidth,h=C.svg.clientHeight;return(offen?'':`<rect width="${w}" height="${h}" fill="#fff"/><defs>${C.patDefs()}</defs>`)+(bild(a)||`<text x="${w/2}" y="${h/2}" text-anchor="middle" font-size="${f1(C.T(3.5))}" font-family="${C.FONT}" fill="#c00">Bauteil nicht mehr im Modell</text>`)};
 H.view.push(vm=>{if(vm!==k)return false;C.svg.innerHTML=RK?zeichne(RK)+C.blattEdit.erg(k,RK):'';return true});
 const eintraege=()=>(C.M.dp||[]).filter(E=>E.t===t);
 H.vpx.push({k,sc:20,list:()=>eintraege().flatMap(E=>{const X=lage(E);return X?A.ansichten(X).map(v=>[k+':'+E.id+'.'+v[0],A.name(E)+': '+v[1]]):[]}),title:tit,setup(a){RK=a;C.viewMode=k;C.pv.cx=0;C.pv.cy=0}});
 {const VX=C.VX,o0=VX.vpOut;VX.vpOut=()=>{RK=null;if(o0)o0()}}
 const oeffne=a=>{const X=lage(E_(a)),el=X&&A.bauteil(X);if(!el)return;if(el.lv)C.M.cur=el.lv;(C.setView||window.__cad.setView)('plan');if(el.id)C.select(el.id);C.renderPlan()};
 H.views[k]={sc:20,title:tit,hdr:()=>A.n[0],open:oeffne,prep(){},render(){}};
 C.blattEdit.an(k,{sc:20,mitte:()=>[0,0],titel:a=>{const E=E_(a);return(E?A.name(E):A.n[0])+' · '+tit(a)},blatt:a=>DP.blattVon(spalt(a)[0]),
  box(a){const sc=(an(a)||[0,0,20])[2],r=C.renderVP({id:'_pa'+a,v:k+':'+a,sc}),f=1000/sc;return[r.x0/f,-(r.y0+r.h)/f,(r.x0+r.w)/f,-r.y0/f]},
  zeichne(a){ED=a;UM[a]={};try{return zeichne(a,true)}finally{ED=null}},
  akt(a){const E=E_(a),X=lage(E),el=X&&A.bauteil(X);return{E,v:spalt(a)[1],X:X?{pts:Object.values(UM[a]||{}).flat(2),S:[],lv:el&&el.lv,r:{lv:el&&el.lv,poly:[[0,0]]}}:null}},
  ankPkt:()=>null,kote:a=>!/\.G$/.test(a),ansichten(a){const E=E_(a),X=lage(E);return X?A.ansichten(X).map(v=>[E.id+'.'+v[0],v[1]]):[]},ort:()=>null,umriss:(a,id)=>UM[a]&&UM[a][id],
  sig(S,f){const g=Z.sig(S)===S.dps;f();if(g)S.dps=Z.sig(S)},los(){},runter:()=>false,bewegt:()=>false,hoch:()=>false});
 DP.EX[t]={titel:A.name,gross:1,planart:'Detailplan',n:A.n,sc:A.sc||'1:20',leer:A.leer,b3:A.b3?k:undefined,teilen:A.teilen,L:()=>A.L(eintraege()),angaben:A.angaben,vp:E=>{const X=lage(E);return X?A.ansichten(X).map(v=>[k+':'+E.id+'.'+v[0],v[2]]):[]}};
 if(A.link)DP.LINKS.push([A.link[0],t,A.link[1],A.link[2],A.link[3]]);
 if(A.b3)C.blatt3d.an(k,{ort(id){const X=lage(DP.eintrag(id));return X?A.b3(X):null},oeffnen:id=>oeffne(id+'.G'),list:()=>eintraege().filter(lage).map(E=>[E.id,A.name(E)])});
 return{eintraege,oeffne}};
// Hilfen: Rahmen als Halbebenen, Strecke im Rahmen, Zeiger auf eine Ansicht
const box=(a,b,c,d)=>[{n:[1,0],c:b},{n:[-1,0],c:-a},{n:[0,1],c:d},{n:[0,-1],c:-c}];
const linie=(a,b,w,HB,x='')=>{const s=Z.strecke(a,b,HB);return s?Z.li(s,w,x):''};
// Ansichtszeiger: Kreis mit Buchstabe, Spitze in Blickrichtung r (y nach oben)
function zeiger(p,r,txt){const w=C.W2S(p),R=C.T(2.6),d=[r[0],-r[1]],v=[-d[1],d[0]],q=(a,b)=>f1(w[0]+d[0]*a+v[0]*b)+' '+f1(w[1]+d[1]*a+v[1]*b);
 return`<path d="M${q(R*1.7,0)}L${q(0,R)}L${q(0,-R)}Z" fill="#111"/><circle cx="${f1(w[0])}" cy="${f1(w[1])}" r="${f1(R)}" fill="#fff" stroke="#111" stroke-width="${C.lw(.25)}"/>`+Z.tx(p,txt,3,' text-anchor="middle" font-weight="700"',0,1.05)}
// Vorzeichen der Aussenseite einer Wand: dort, wo kein Raum liegt, sonst nach den Schichten (erste Schicht innen)
C.planart.aussen=w=>{const I=C.infC.get(w.id)||C.info(w),n=I.d.length-1,sg=Math.sign(I.d[n]-I.d[0])||1,raum=d=>[.2,.5,.8].some(t=>{const p=C.pt(I,I.L*t,d);return C.M.rooms.some(r=>r.lv===w.lv&&r.poly&&!r.ab&&r.nutz!=='Aussen'&&C.inPoly(p,r.poly))}),a=raum(I.d[0]-sg*.3),b=raum(I.d[n]+sg*.3);return b&&!a?-sg:sg};
C.planart.box=box;C.planart.linie=linie;C.planart.zeiger=zeiger;
C.planart.kz=v=>C.kote(v).replace(/^\+0\.00$/,'±0.00');C.planart.cm=v=>String(Math.round(v*1000)/10);C.planart.spalt=spalt;
