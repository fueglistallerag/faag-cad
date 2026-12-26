// mod:tuerplan – Türen- und Torplan 1:20 (Vorlage Büro: Haus- und Wohnungseingangstüren mit Grundriss, Ansicht innen und aussen, Schnitt, Rohlicht,
// Rahmen, Durchgang und Tabelle). Ein Blatt je verschiedene Tür: gleiche Türen stehen als «gilt für» in der Tabelle, auch gespiegelt.
// Welche Türen: Aussentüren, Haustüren, Garagentore, Türen mit Feuerwiderstand, Türen zur Garage und zum Treppenhaus. Gewöhnliche Innentüren stehen
// in der Türliste. Glaseinsatz, Stossgriff, Schloss, Schwelle und Material stehen nicht im Modell: rot «offen», nie gezeichnet.
const C=window.CAD,Z=C.z20,DP=C.detailplan,PA=C.planart,{box,linie,zeiger,kz,cm}=PA;
const {li,po,re,da,tx,m,rot,zt}=Z,kette=DP.kette,mn=Math.min,mx=Math.max,FA=C.FA;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],esc=s=>C.esc(String(s??''));
const winfo=w=>C.infC.get(w.id)||C.info(w),TYP={sek:'Sektionaltor',kipp:'Kipptor',roll:'Rolltor'};
const wandVon=o=>C.M.walls.find(w=>w.id===o.wall);

/* ================= 1. Welche Türen, was ist gleich ================= */
// Räume beidseits: [Seite d[0], Seite aussen]
function seiten(o){const w=wandVon(o),I=winfo(w),n=I.d.length-1,s=Math.sign(I.d[n]-I.d[0])||1,r=d=>{const p=C.pt(I,o.t,d);return C.M.rooms.find(q=>q.lv===w.lv&&q.poly&&!q.ab&&C.inPoly(p,q.poly))||null};return[r(I.d[0]-s*.3),r(I.d[n]+s*.3)]}
const istGar=r=>!!r&&/garage|einstell/i.test(r.name||''),istTrh=r=>!!r&&/treppenhaus|laubengang/i.test(r.name||'');
function dabei(o){if(o.kind!=='tuer'||o.ab||o.ph==='b'||o.art||o.w<.5||o.ea&&o.ea!=='garage'&&o.ea!=='haustuer')return false;const w=wandVon(o);if(!w||w.ab||!C.lvOf(w.lv))return false;if(o.oa==='s'||/schiebe|HS/i.test(o.tpl||''))return false;
 if(C.d20.aussen(o,w)||o.bsk)return true;const S=seiten(o);return S.some(istGar)||S.some(istTrh)&&!S.every(istTrh)}
const schl=o=>{const w=wandVon(o),S=seiten(o);return JSON.stringify([o.ea||'',o.typ||'',Math.round(o.w*200),Math.round(o.h*200),Math.round((o.sill||0)*100),C.leibO(o)?Math.round(C.lapO(o)*200):0,o.bsk||'',w.type||'',o.ea==='haustuer'?+o.st||.4:0,S.some(istGar),o.swing||''])};
const alle=()=>C.M.levels.flatMap(l=>C.M.open.filter(o=>dabei(o)&&wandVon(o).lv===l.id));
function gruppen(){const G=new Map();for(const o of alle())(G.get(schl(o))||G.set(schl(o),[]).get(schl(o))).push(o);return[...G.values()]}
const nr=o=>o.nr||cm(C.tuerMass(o,'w'))+'/'+cm(C.tuerMass(o,'h'));/* mod:leibung wie im Grundriss: Durchgang, nicht Rohmass */
const art=o=>o.ea==='garage'?TYP[o.typ||'sek']||'Tor':o.ea==='haustuer'?'Haustür':C.d20.aussen(o,wandVon(o))?'Aussentür':seiten(o).some(istTrh)?'Wohnungseingangstür':seiten(o).some(istGar)?'Tür zur Garage':'Innentür';

/* ================= 2. Lage und Masse ================= */
// Bild: x nach rechts beim Blick von innen nach aussen, y nach aussen, 0/0 = Türmitte auf der Innenseite der Wand
function lage(E){const o=C.M.open.find(x=>x.id===E.el);if(!o||!wandVon(o))return null;C.joints();const w=wandVon(o),I=winfo(w),n=I.d.length-1,sg=Math.sign(I.d[n]-I.d[0])||1,aus=mul(I.n,sg),re_=[aus[1],-aus[0]],p0=C.pt(I,o.t,I.d[0]),a=-Math.atan2(re_[1],re_[0]),lv=C.lvOf(w.lv);
 const us=(re_[0]*I.u[0]+re_[1]*I.u[1])>0?1:-1,T=Math.abs(I.d[n]-I.d[0]),LB=C.leibO(o),tor=o.ea==='garage',b=LB?LB.b:0,h2=o.w/2,za=.04-.015;
 // Rahmen R je Seite, oben Ro; Innentür: Umfassungszarge wie in mod/detail20.js
 const RA=!tor&&C.d20.aussen(o,w),R=tor?b:RA?C.d20.rahmenR(o):.04,Y=d=>(d-I.d[0])*sg,links=(o.hinge==='r'?1:-1)*us<0;let bandL=links,B0=-h2+R,B1=h2-R,ST=null;
 if(o.ea==='haustuer'){const st=mx(.2,mn(o.w-.6,+o.st||.4)),stR=((o.sts||'r')==='r')===(us>0);ST=stR?[h2-st,h2-R]:[-h2+R,-h2+st];if(stR)B1=h2-st;else B0=-h2+st;bandL=stR}
 const mC=(I.d[I.core]+I.d[I.core+1])/2,yR=tor?[-.05,0]:o.ea==='haustuer'?[Y(mC)-.035,Y(mC)+.035]:RA?[Y(I.d[I.core]),LB?Y(LB.d0):Y(I.d[I.core])+.07]:null;
 return{E,o,w,I,T,RA,tor,b,R,h2,B0,B1,ST,bandL,yR,lv,a,us,re_,aus,p0,h:o.h,s:o.sill||0,raus:(o.swing==='out'),za,S:seiten(o),L:p=>rot(sub(p,p0),a),r:{lv:lv.id},ok:o.h-(tor?b:R)/* UK Rahmen bzw. fertiges Licht */,DK:+lv.db||.28}}
const nameS=(X,i)=>X.S[i]?/^Raum \?/.test(X.S[i].name||'')?'innen':X.S[i].name:i?'aussen':'innen';

/* ================= 3. Zeichnungen ================= */
const vor=X=>X.tor?1:mx(.35,X.raus?.35:X.B1-X.B0+.15),hin=X=>X.raus&&!X.tor?X.B1-X.B0+.15:.35;
function zGrund(X,greif){const {o,h2,b,R}=X,HB=box(-h2-.55,h2+.55,-vor(X),X.T+hin(X));let q=DP.grund({r:X.r,L:X.L},HB);q+=greif(o.id,re(-h2,h2,0,X.T));
 const O=[0,X.T+hin(X)+m(8)],U=[0,-vor(X)-m(8)],s=m(zt()+5);
 q+=kette(O,[1,0],[-h2,h2])+(b?kette(add(O,[0,s]),[1,0],[-h2,-h2+b,h2-b,h2]):'');
 if(!X.tor)q+=kette(U,[1,0],X.ST?[-h2,X.B0,X.B1,h2]:[-h2,-h2+R,h2-R,h2]);
 q+=kette([h2+.55+m(7),0],[0,1],[0,...(X.yR&&!X.tor?X.yR:[]),X.T]);
 q+=zeiger([-h2*.55,-vor(X)+m(6)],[0,1],'A')+zeiger([-h2*.55,X.T+hin(X)-m(6)],[0,-1],'B');
 // Schnittlinie durch das Türblatt
 const sx=sX(X);for(const [y,r] of [[-vor(X),1],[X.T+hin(X),-1]])q+=li([[sx,y],[sx,y+r*m(5)]],.5)+tx([sx,y],'S',3,' font-weight="700"',1.2,r>0?-1.5:4);
 return q+tx([-h2*.55,-vor(X)+m(6)],esc(nameS(X,0)),zt(),Z.HOF(),4.5,1.2)+tx([-h2*.55,X.T+hin(X)-m(6)],esc(nameS(X,1)),zt(),Z.HOF(),4.5,1.2)}
const sX=X=>X.tor?X.h2*.4:(X.B0+X.B1)/2+(X.B1-X.B0)*.12;
// Ansicht: von innen (f=1) oder von aussen gespiegelt (f=-1)
function zAnsicht(X,greif,f){const {o,h2,b,R,h,s}=X,HD=X.lv.h-FA-X.DK,x=v=>f*v,r=(a,c,z0,z1)=>re(mn(x(a),x(c)),mx(x(a),x(c)),z0,z1),innen=f>0,l=-h2-.45,re_=h2+.45;let q='';
 // Wand: seitlich offen, unten Boden, oben Decke (aussen läuft die Wand durch)
 const oben=innen?HD:h+.35;q+=po(re(l,re_,0,oben),'#fff',0)+li([[l,0],[re_,0]],.35)+(innen?li([[l,oben],[re_,oben]],.35):'');
 if(X.tor){const T=innen?[-h2,h2,h]:[-h2+b,h2-b,h-b];if(innen)q+=po(r(-h2,h2,s,h),'#fff',.25);else q+=po(r(-h2,h2,s,h),'none',.13,da());
  q+=po(r(T[0],T[1],s,T[2]),'#fff',.35);if((o.typ||'sek')==='sek'){const n=mx(3,Math.round(h/.53));for(let i=1;i<n;i++){const z=s+i*h/n;if(z<T[2]-.02)q+=li([[x(T[0]),z],[x(T[1]),z]],.18)}}
  if(innen&&b)q+=po(r(-h2+b,h2-b,s,h-b),'none',.13,da())}
 else if(X.RA){const v=innen?0:b;q+=po(r(-h2,h2,s,h),innen?'#fff':'none',innen?.35:.13,innen?'':da());q+=po(r(-h2+v,h2-v,s,h-v),'#fff',.35);const u=.012;q+=po(r(X.B0-u,X.B1+u,s+.005,h-R+u),'#fff',.25);
  if(X.ST){q+=po(r(X.ST[0]+.03,X.ST[1],s+.06,h-R),'#e3eef7',.18)}}
 else q+=po(r(-h2-.02,h2+.02,s,h+.02),'#fff',.35)+po(r(-h2+X.za,h2-X.za,s,h-X.za),'#fff',.25);
 q+=greif(o.id,r(-h2,h2,s,h));
 if(!X.tor){const g=X.bandL?X.B1:X.B0,ba=X.bandL?X.B0:X.B1,t=X.bandL?1:-1;q+=li([[x(ba),s],[x(g),s+(h-R)/2],[x(ba),h-R]],.13,da());
  // Drücker innen, Achse 1.03 (mod/detail20.js); aussen nur an Türen mit Zarge, sonst ist der Griff offen
  if(innen||!X.RA){const c=x(g)-f*t*.06,k=(y,rr)=>po(Array.from({length:16},(_,i)=>[c+rr*Math.cos(i*Math.PI/8),y+rr*Math.sin(i*Math.PI/8)]),'#fff',.13);q+=k(s+1.03,.026)+k(s+.96,.026)+po(re(mn(c,c-f*t*.125),mx(c,c-f*t*.125),s+1.02,s+1.04),'#fff',.18)}}
 const xk=re_+m(7);q+=kette([xk,0],[0,1],[s,X.ok,h,...(innen?[HD]:[])]);
 if(!X.tor&&innen)q+=kette([xk+m(zt()+6),0],[0,1],[s,s+1.03]);
 const y=-m(7);q+=X.tor?kette([0,y],[1,0],innen||!b?[-h2,h2]:[-h2,-h2+b,h2-b,h2]):kette([0,y],[1,0],(innen?[-h2,...(X.ST?[X.B0,X.B1]:[-h2+R,h2-R]),h2]:[-h2+b,h2-b]).map(x));
 if(!X.tor&&innen)q+=kette([0,y-m(zt()+5)],[1,0],[-h2,h2]);
 return q+Z.kote(l-m(8),0,{t:kz(X.lv.z)})}
const tiefe=X=>X.tor&&(X.o.typ||'sek')!=='roll'?C.torET(X.o):X.tor?.5:.55;
function zSchnitt(X,greif){const {o,h,s,b}=X,ti=tiefe(X)+.25,ta=.45,sx=sX(X),P=y=>add(X.p0,add(mul(X.re_,sx),mul(X.aus,y))),D=Z.schnittdaten(P(-ti),P(X.T+ta)),z0=X.lv.z,HB=box(-ti,X.T+ta,-FA-.35,X.lv.h+.12),v=q=>q[0]-ti;
 // unter der Tür hört der Bodenaufbau an der Wand auf, das Türprofil zeichnet dieser Plan genauer
 const cuts=D.cuts.map(c=>c.poly?{...c,poly:c.poly.map(q=>[v(q),q[1]])}:c.pts?{...c,pts:c.pts.map(q=>[v(q),q[1]])}:{...c,u0:c.u0-ti,u1:c.u1-ti}).filter(c=>!(!c.poly&&/^(frame|glas|holz)$/.test(c.mat)&&c.z0-z0>s-.02&&c.z1-z0<s+h+.02&&c.u0>-.3&&c.u1<X.T+.2));
 let q=DP.schnitt({cuts,items:[]},z0,HB,0);const Y=X.yR||[X.T/2-.02,X.T/2+.02],R=X.R;
 if(X.tor){q+=po(re(-.05,0,s,h),'#fff',.35);if((o.typ||'sek')!=='roll'){const e=C.torET(o),zl=h+.06;q+=li([[-.03,s],[-.03,h-.15],[-.18,zl],[-e,zl]],.18,da())+kette([0,HB[2].c+m(6)],[1,0],[-e,0])}}
 else if(X.RA){q+=po(re(Y[0],Y[1],h-R,h),'#fff',.35);const y=(X.raus?Y[1]-.05:Y[0]);q+=po(re(y,y+.05,s+.005,h-R+.012),'#fff',.35)}
 else{q+=po(re(-.012,X.T+.012,h-.04,h+.02),'#fff',.25);const y=X.raus?X.T-.04:0;q+=po(re(y,y+.04,s+.005,h-.025),'#fff',.35)}
 // Schwelle steht nicht im Modell
 if(X.RA||X.tor)q+=tx([X.T,0],(X.E.txt||{})[X.tor?'sch':'schw']?'':(X.tor?'Rinne':'Schwelle')+' offen',zt()*.9,' fill="#d00000"',1,zt()*.4);
 q+=li([[-ti,0],[mn(0,Y[0]),0]],.35)+greif(o.id,re(mn(0,Y[0]),mx(X.T,Y[1]),s,h));
 const xr=X.T+ta+m(7);q+=kette([xr,0],[0,1],[-FA,s,X.ok,h])+kette([xr+m(zt()+6),0],[0,1],[-FA,h]);
 q+=Z.kote(-ti-m(8),0,{t:kz(z0)})+Z.kote(-ti-m(8),-FA,{voll:1,unter:1,t:kz(z0-FA)})+Z.kote(X.T+m(9),h,{voll:1,t:kz(z0+h)});return q}

/* ================= 4. Angaben ================= */
const gm=v=>v.toFixed(3).replace(/0$/,''),mass=(a,b)=>gm(a)+' × '+gm(b)+' m';
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Tür nicht mehr im Modell.'];const {o,b,R}=X,A=blk(art(o)),N=[],g=(gruppen().find(q=>q.includes(o))||[o]);
 z(A,'gilt','Gilt für',g.map(q=>nr(q)+' '+C.lvOf(wandVon(q).lv).name+(q!==o&&(q.hinge||'l')!==(o.hinge||'l')?' (gespiegelt)':'')).join(', '));z(A,'lage','Von / nach',nameS(X,0)+' / '+nameS(X,1));
 z(A,'roh','Rohlicht ab OK fertig Boden',mass(o.w,X.h)+', ab Rohdecke '+gm(X.h+FA)+' m');if(b)z(A,'leib','Leibungsdämmung',cm(b)+' cm seitlich und am Sturz');
 if(X.tor){z(A,'licht','Fertiges Licht',mass(o.w-2*b,X.h-b));const F=blk('Tor');z(F,'typ','Torart',TYP[o.typ||'sek']||'');z(F,'st','Sturzhöhe / Einbautiefe',(o.typ||'sek')==='roll'?'':cm(C.torBH(o))+' cm / '+gm(C.torET(o))+' m');z(F,'mat','Material, Füllung','');z(F,'far','Farbe, Oberfläche','');z(F,'ant','Antrieb, Steuerung','');z(F,'not','Notentriegelung','');z(F,'sch','Bodenanschluss, Rinne','');z(F,'uw','Wärmedämmwert U','');
  if(Math.abs(X.DK)&&X.lv.h-FA-X.DK<X.h+C.torBH(o)-.005&&(o.typ||'sek')!=='roll')N.push('!Sturzhöhe reicht nicht: Decke auf '+C.fm(X.lv.h-FA-X.DK)+' m, nötig '+C.fm(X.h+C.torBH(o))+' m.')}
 else{const L=X.B1-X.B0;z(A,'dg','Durchgang',mass(L,X.h-R));z(A,'rah',X.RA?'Rahmen':'Zarge',X.RA?cm(R)+' cm'+(b?', davon 2 cm sichtbar aussen':''):'Umfassungszarge '+cm(X.T)+' cm Wand');const F=blk('Ausführung');z(F,'mat','Material Blatt / Rahmen','');z(F,'gla','Glaseinsatz','');z(F,'ga','Griff aussen','');z(F,'gi','Drücker innen','');z(F,'schl','Schloss, Schliessung','');z(F,'schw','Schwelle, Dichtung','');z(F,'far','Farbe, Oberfläche','');if(X.RA)z(F,'uw','Wärmedämmwert U','');
  z(F,'bs','Brandschutz',o.bsk?o.bsk.replace(/(\d)/,' $1')+', selbstschliessend':X.RA&&!X.S.some(istGar)?'keine Anforderung eingetragen':'');
  if(L<.795)N.push('!Durchgang unter 80 cm: Tür verbreitern.')}
 N.push('Höhen ab OK fertig Boden, 0 = '+kz(X.lv.z)+'.','!Masse vor Ort kontrollieren.');return N}

/* ================= 5. Anmelden ================= */
C.planart({t:'v',k:'tp',lage,b3:X=>{const v=X.tor?1.2:.9,q=[[-X.h2-.5,-v],[X.h2+.5,-v],[X.h2+.5,0],[-X.h2-.5,0]].map(p=>add(X.p0,rot(p,-X.a)));return{lv:X.lv.id,r:null,poly:q,az:Math.atan2(-X.aus[1],-X.aus[0])*180/Math.PI+32,z0:X.lv.z,z1:X.lv.z+X.lv.h-FA-X.DK,flaechen:[],ohne:id=>id!==X.o.id&&id!==X.w.id}},
 name:E=>{const o=C.M.open.find(x=>x.id===E.el);return o?art(o)+' '+nr(o)+' '+(C.lvOf((wandVon(o)||{}).lv)||{name:''}).name:'Türplan'},bauteil:X=>({id:X.o.id,lv:X.lv.id}),
 ansichten:X=>[['G','Grundriss',20],['A','Ansicht A von innen',20],['B','Ansicht B von '+(X.RA||X.tor?'aussen':'der Gegenseite'),20],['S','Schnitt S',20]],
 zeichne:(X,v,greif)=>v==='G'?zGrund(X,greif):v==='S'?zSchnitt(X,greif):zAnsicht(X,greif,v==='A'?1:-1),
 L:da=>gruppen().map(g=>{const e=da.find(E=>g.some(o=>o.id===E.el));return['v',e?e.el:g[0].id]}),n:['Tür- oder Torplan','Tür- und Torpläne'],leer:'Keine Aussentür, kein Tor und keine Tür mit Brandschutz im Modell. Innentüren stehen in der Türliste.',angaben,
 link:['tu','+ Türen und Tore 1:20','Türen- und Torpläne 1:20: je verschiedene Aussentür, Haustür, Garagentor und Brandschutztür ein Blatt mit Grundriss, Ansicht innen und aussen, Schnitt, Rohlicht, Rahmen und Durchgang. Nochmals klicken führt sie nach.']});
C.tuerplan={alle,gruppen,lage,art};
