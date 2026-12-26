// mod:tuerplan – Türen- und Torplan 1:20 (Vorlage Büro: Haus- und Wohnungseingangstüren mit Grundriss, Ansicht innen und aussen, Schnitt, Rohlicht,
// Rahmen, Durchgang und Tabelle). Ein Blatt je verschiedene Tür: gleiche Türen stehen als «gilt für» in der Tabelle, auch gespiegelt.
// Welche Türen: Aussentüren, Haustüren, Garagentore, Türen mit Feuerwiderstand, Türen zur Garage und zum Treppenhaus. Gewöhnliche Innentüren stehen
// in der Türliste. Schwelle, Aussenbelag und Griff stehen an der Tür (mod/tueranschluss). Glaseinsatz, Schloss und Material stehen nicht im Modell: rot «offen».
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
const TAG=o=>o.ea==='garage'?'':C.tueran.griff(o)+(o.grl||'');
const schl=o=>{const w=wandVon(o),S=seiten(o);return JSON.stringify([o.ea||'',o.typ||'',Math.round(o.w*200),Math.round(o.h*200),Math.round((o.sill||0)*100),C.leibO(o)?Math.round(C.lapO(o)*200):0,o.bsk||'',o.schw||'',o.abel||'',TAG(o),Math.round((+o.bl||0)*200),w.type||'',o.ea==='haustuer'?+o.st||.4:0,S.some(istGar),o.swing||''])};
const alle=()=>C.M.levels.flatMap(l=>C.M.open.filter(o=>dabei(o)&&wandVon(o).lv===l.id));
function gruppen(){const G=new Map();for(const o of alle())(G.get(schl(o))||G.set(schl(o),[]).get(schl(o))).push(o);return[...G.values()]}
const nr=o=>o.nr||cm(C.tuerMass(o,'w'))+'/'+cm(C.tuerMass(o,'h'));/* mod:leibung wie im Grundriss: Durchgang, nicht Rohmass */
const art=o=>o.ea==='garage'?TYP[o.typ||'sek']||'Tor':o.ea==='haustuer'?'Haustür':C.d20.aussen(o,wandVon(o))?'Aussentür':seiten(o).some(istTrh)?'Wohnungseingangstür':seiten(o).some(istGar)?'Tür zur Garage':'Innentür';

/* ================= 2. Lage und Masse ================= */
// Bild: x nach rechts beim Blick von innen nach aussen, y nach aussen, 0/0 = Türmitte auf der Innenseite der Wand
function lage(E){const o=C.M.open.find(x=>x.id===E.el);if(!o||!wandVon(o))return null;C.joints();const w=wandVon(o),I=winfo(w),n=I.d.length-1,sg=Math.sign(I.d[n]-I.d[0])||1,aus=mul(I.n,sg),re_=[aus[1],-aus[0]],p0=C.pt(I,o.t,I.d[0]),a=-Math.atan2(re_[1],re_[0]),lv=C.lvOf(w.lv);
 const us=(re_[0]*I.u[0]+re_[1]*I.u[1])>0?1:-1,T=Math.abs(I.d[n]-I.d[0]),LB=C.leibO(o),tor=o.ea==='garage',b=LB?LB.b:0,bf=b+(LB&&LB.p||0)/* fertig: samt Aussenputz über dem Anschlagstein */,as=!!(LB&&LB.as),h2=o.w/2,za=.04-.015,TA=C.tueran,PF=TA.PF;
 // Rahmen R je Seite, oben Ro; Innentür: Umfassungszarge wie in mod/detail20.js
 const RA=!tor&&C.d20.aussen(o,w),R=tor?b:RA?C.d20.rahmenR(o):.04,Y=d=>(d-I.d[0])*sg,links=(o.hinge==='r'?1:-1)*us<0;let bandL=links,B0=-h2+R,B1=h2-R,ST=null;
 if(o.ea==='haustuer'){const st=mx(.2,mn(o.w-.6,+o.st||.4)),stR=((o.sts||'r')==='r')===(us>0);ST=stR?[h2-st+PF,h2-R]:[-h2+R,-h2+st-PF];if(stR)B1=h2-st;else B0=-h2+st;bandL=stR}
 const yR=tor||RA?TA.rahmenY(o):null,OB=tor?{r:b,l:b}:RA?C.tuerO(o):{r:R,l:0};
 return{E,o,w,I,T,RA,tor,b,bf,as,R,h2,B0,B1,ST,bandL,yR,lv,a,us,re_,aus,p0,h:o.h,s:o.sill||0,raus:(o.swing==='out'),za,S:seiten(o),L:p=>rot(sub(p,p0),a),r:{lv:lv.id},ok:o.h-OB.r/* UK Rahmen bzw. fertiges Licht */,OB,PF,DK:+lv.db||.28,...(tor?torPlatz(o,lv):{})}}
// Tor: Unterkante der Decke über Führung und Blatt (abgesenkte Decke), Achse der waagrechten Schiene höchstens knapp darunter: nie im Beton
function torPlatz(o,lv){const g=(o.typ||'sek')==='sek'&&C.tor&&C.tor.g(o),uk=g?g.ukd-lv.z:lv.h-FA-(+lv.db||.28);return{uk,zl:mn(o.h+.06,uk-.04),knapp:g&&g.ukd<g.need-.005?'Führung ohne Platz: '+cm(mx(0,uk-(g.need-lv.z)+C.torBH(o)))+' cm vorhanden, '+cm(C.torBH(o))+' cm nötig':''}}
const nameS=(X,i)=>X.S[i]?/^Raum \?/.test(X.S[i].name||'')?'innen':X.S[i].name:i?'aussen':'innen';

/* ================= 3. Zeichnungen ================= */
const vor=X=>X.tor?1:mx(.35,X.raus?.35:X.B1-X.B0+.15),hin=X=>X.raus&&!X.tor?X.B1-X.B0+.15:.35;
function zGrund(X,greif){const {o,h2,b,R}=X,HB=box(-h2-.55,h2+.55,-vor(X),X.T+hin(X));let q=DP.grund({r:X.r,L:X.L},HB);q+=greif(o.id,re(-h2,h2,0,X.T));
 const O=[0,X.T+hin(X)+m(8)],U=[0,-vor(X)-m(8)],s=m(zt()+5);
 q+=kette(O,[1,0],[-h2,h2])+(b?kette(add(O,[0,s]),[1,0],[-h2,-h2+X.bf,h2-X.bf,h2])+tx([-h2-m(2.5),O[1]],'roh',zt()*.9,' text-anchor="end" data-tpmass="roh"',0,-.6)+tx([-h2-m(2.5),O[1]+s],'aussen fertig',zt()*.9,' text-anchor="end" data-tpmass="fertig"',0,-.6):'');
 if(!X.tor)q+=kette(U,[1,0],X.ST?X.ST[0]>X.B1?[-h2,X.B0,X.B1,X.ST[0],X.ST[1],h2]:[-h2,X.ST[0],X.ST[1],X.B0,X.B1,h2]:[-h2,-h2+R,h2-R,h2]);
 q+=kette([h2+.55+m(7),0],[0,1],[0,...(X.yR&&!X.tor?X.yR:[]),X.T]);
 q+=zeiger([-h2*.55,-vor(X)+m(6)],[0,1],'A')+zeiger([-h2*.55,X.T+hin(X)-m(6)],[0,-1],'B');
 // Schnittlinie durch das Türblatt
 const sx=sX(X);for(const [y,r] of [[-vor(X),1],[X.T+hin(X),-1]])q+=li([[sx,y],[sx,y+r*m(5)]],.5)+tx([sx,y],'S',3,' font-weight="700"',1.2,r>0?-1.5:4);
 return q+tx([-h2*.55,-vor(X)+m(6)],esc(nameS(X,0)),zt(),Z.HOF(),4.5,1.2)+tx([-h2*.55,X.T+hin(X)-m(6)],esc(nameS(X,1)),zt(),Z.HOF(),4.5,1.2)}
// Tor: Schnitt dort, wo die Decke tiefer liegt
const sX=X=>X.tor?(X.uk<X.lv.h-FA-X.DK-.01&&C.tor.uk(X.o,X.o.t-X.us*X.h2*.4)<C.tor.uk(X.o,X.o.t+X.us*X.h2*.4)-.01?-1:1)*X.h2*.4:(X.B0+X.B1)/2+(X.B1-X.B0)*.12;
// Ansicht: von innen (f=1) oder von aussen gespiegelt (f=-1). Innen mit Decke, Boden und den Seitenwänden im Schnitt quer vor der Tür
function innenraum(X,f){const {o,h2}=X,v=X.tor?.9:.3,P=x=>add(X.p0,add(mul(X.re_,x),mul(X.aus,-v))),e=X.tor?1.3:.6,D=Z.schnittdaten(P(-h2-e),P(h2+e)),z0=X.lv.z,k=u=>u-h2-e,cuts=D.cuts.map(c=>c.poly?{...c,poly:c.poly.map(q=>[k(q[0]),q[1]]),u0:c.u0==null?null:k(c.u0),u1:c.u1==null?null:k(c.u1)}:c.pts?{...c,pts:c.pts.map(q=>[k(q[0]),q[1]])}:{...c,u0:k(c.u0),u1:k(c.u1)});
 // nächste Wand links und rechts: höher als 1.5 m, neben der Öffnung
 let l=null,r=null;for(const c of cuts){if(c.poly||c.pts||c.z1-c.z0<1.5||c.z0-z0>.3||c.u1<-h2-e||c.u0>h2+e)continue;if(c.u1<-h2+.03&&(l==null||c.u1>l))l=c.u1;if(c.u0>h2-.03&&(r==null||c.u0<r))r=c.u0}
 return{cuts,l:l==null?-h2-.45:l-.12,r:r==null?h2+.45:r+.12,wl:l,wr:r}}
function zAnsicht(X,greif,f){const {o,h2,b,R,h,s,OB}=X,HD=X.tor?X.uk:X.lv.h-FA-X.DK,x=v=>f*v,r=(a,c,z0,z1)=>re(mn(x(a),x(c)),mx(x(a),x(c)),z0,z1),innen=f>0,W=innen?innenraum(X):null,l=W?W.l:-h2-.45,re_=W?W.r:h2+.45,okT=X.ok,sicht=innen?0:OB.l;let q='';
 const oben=innen?HD:h+.35;q+=po(re(W&&W.wl!=null?W.wl:l,W&&W.wr!=null?W.wr:re_,0,oben),'#fff',0);
 if(W)q+=`<g data-tpraum="1">${DP.schnitt({cuts:W.cuts,items:[]},X.lv.z,box(l,re_,-FA-.06,HD+X.DK),0)}</g>`;
 else{const B=C.tueran.belagArt(o),za=X.tor?0:o.schw?-.02:0;q+=li([[l,za],[re_,za]],.35)}
 if(X.tor){const T=innen?[-h2,h2,h]:[-h2+b,h2-b,h-b];if(innen){q+=po(r(-h2,h2,s,h),'#fff',.13,da())}else q+=po(r(-h2,h2,s,h),'none',.13,da());
  const zO=innen?mn(h+.03,X.uk-.005):T[2];q+=po(r(T[0],T[1],s,zO),'#fff',.35,' data-tptor="blatt"');if((o.typ||'sek')==='sek'){const n=mx(3,Math.round(h/.53));for(let i=1;i<n;i++){const z=s+i*h/n;if(z<T[2]-.02)q+=li([[x(T[0]),z],[x(T[1]),z]],.18)}}
  if(innen){const S=C.d20.SCHIENE,zl=X.zl;if(X.knapp)q+=tx([-h2,mn(h,zl)-.12],X.knapp,zt(),' fill="#d00000" data-tpknapp="1"',1,0);q+=po(r(-h2+b,h2-b,s,h-b),'none',.13,da());
   // Führung: senkrecht neben dem Blatt, Bogen und waagrechte Schiene laufen zum Betrachter, darum als Profil auf ihrer Höhe
   if((o.typ||'sek')!=='kipp')for(const k of [-1,1]){const a=k*(h2+.012),e=k*(h2+S);q+=`<g data-tptor="fuehrung">${po(r(a,e,s,(o.typ||'sek')==='roll'?h:zl+.04),'#fff',.25)}${li([[x(k*(h2+.045)),s],[x(k*(h2+.045)),h]],.13)}${(o.typ||'sek')==='sek'?po(r(k*(h2+.02),k*(h2+.07),zl-.03,zl+.03),'#fff',.35):''}</g>`}}}
 else if(X.RA){const v=innen?0:X.bf,vo=innen?0:sicht;q+=po(r(-h2,h2,s,h),innen?'#fff':'none',innen?.35:.13,innen?'':da());q+=po(r(-h2+v,h2-v,s,h-vo),'#fff',.35);
  if(OB.r-vo>.12)q+=li([[x(-h2+v),okT+.06],[x(h2-v),okT+.06]],.18);/* Verbreiterung bis Decke */
  // Blatt: auf der Bandseite deckt der Überschlag den Rahmen, auf der Gegenseite steht das Blatt hinter dem Rahmen
  const band=innen!==X.raus,u=band?C.d20.AF.f+C.d20.AF.u:0;q+=po(r(X.B0-u,X.B1+u,s+.006,okT+u),'#fff',.25,' data-tpblatt="1"');
  if(X.ST){const [g0,g1]=X.ST;q+=`<g data-tpglas="1">${li([[x(g0),s],[x(g0),okT]],0)}${po(r(g0,g1,s+X.PF,okT),'#e3eef7',.25)}${po(r(g0+.015,g1-.015,s+X.PF+.015,okT-.015),'none',.13)}</g>`;const p0=X.B1<g0?X.B1:g1,p1=X.B1<g0?g0:X.B0;if(band)q+='';else q+=li([[x(p0),s],[x(p0),okT]],.18)+li([[x(p1),s],[x(p1),okT]],.18)}}
 else q+=po(r(-h2-.02,h2+.02,s,h+.02),'#fff',.35)+po(r(-h2+X.za,h2-X.za,s,h-X.za),'#fff',.25);
 q+=greif(o.id,r(-h2,h2,s,h));
 if(!X.tor){const g=X.bandL?X.B1:X.B0,ba=X.bandL?X.B0:X.B1,t=X.bandL?1:-1;q+=li([[x(ba),s],[x(g),s+(okT-s)/2],[x(ba),okT]],.13,da());
  const c=x(g)-f*t*.05;if(!innen&&X.RA&&C.tueran.griff(o)==='s'){const [a,e]=C.tueran.gz(o,okT-s),d=C.tueran.GD/2,cs=x(g)-f*t*.08;q+=`<g data-tpgriff="stoss">${po(re(cs-d,cs+d,s+a,s+e),'#fff',.25)}${[a+.1,e-.1].map(z=>po(re(cs-.01,cs+.01,s+z-.01,s+z+.01),'#fff',.13)).join('')}${kr(c+(-f*t)*0,s+.96,.026)}</g>`}
  else q+=`<g data-tpgriff="drueck">${kr(c,s+1.03,.026)+kr(c,s+.96,.026)+po(re(mn(c,c-f*t*.125),mx(c,c-f*t*.125),s+1.02,s+1.04),'#fff',.18)}</g>`}
 const xk=re_+m(7),St=!innen&&!X.tor&&X.RA&&C.tueran.griff(o)==='s'?C.tueran.gz(o,okT-s):null;q+=kette([xk,0],[0,1],[s,okT,h,...(innen&&HD-h>.01?[HD]:[])]);
 if(!X.tor)q+=kette([xk+m(zt()+6),0],[0,1],St?[s,s+St[0],s+St[1]]:[s,s+1.03]);
 const y=-m(7)-(innen?FA+.06:0);q+=X.tor?kette([0,y],[1,0],innen||!b?[-h2,h2]:[-h2,-h2+b,h2-b,h2]):kette([0,y],[1,0],(innen?[-h2,...(X.ST?(X.ST[0]>X.B1?[X.B0,X.B1,...X.ST]:[...X.ST,X.B0,X.B1]):[-h2+R,h2-R]),h2]:[-h2+X.bf,h2-X.bf]).map(x));
 if(!X.tor&&innen)q+=kette([0,y-m(zt()+5)],[1,0],[-h2,h2]);
 return q+Z.kote(l-m(8),0,{t:kz(X.lv.z)})+(innen?Z.kote(l-m(8),HD,{voll:1,unter:1,t:kz(X.lv.z+HD)}):'')}
const kr=(a,b,rr)=>po(Array.from({length:16},(_,i)=>[a+rr*Math.cos(i*Math.PI/8),b+rr*Math.sin(i*Math.PI/8)]),'#fff',.13);
const tiefe=X=>X.tor&&(X.o.typ||'sek')!=='roll'?C.torET(X.o):X.tor?.5:.55;
function zSchnitt(X,greif){const {o,h,s,b}=X,ti=tiefe(X)+.25,ta=.45,sx=sX(X),P=y=>add(X.p0,add(mul(X.re_,sx),mul(X.aus,y))),D=Z.schnittdaten(P(-ti),P(X.T+ta)),z0=X.lv.z,HB=box(-ti,X.T+ta,-FA-.35,X.lv.h+.12),v=q=>q[0]-ti;
 // unter der Tür hört der Bodenaufbau an der Wand auf, das Türprofil zeichnet dieser Plan genauer
 const cuts=D.cuts.map(c=>c.poly?{...c,poly:c.poly.map(q=>[v(q),q[1]])}:c.pts?{...c,pts:c.pts.map(q=>[v(q),q[1]])}:{...c,u0:c.u0-ti,u1:c.u1-ti}).filter(c=>!(!c.poly&&/^(frame|glas|holz)$/.test(c.mat)&&c.z0-z0>s-.02&&c.z1-z0<s+h+.02&&c.u0>-.3&&c.u1<X.T+.2));
 let q=DP.schnitt({cuts,items:[]},z0,HB,0);const Y=X.yR||[X.T/2-.02,X.T/2+.02],R=X.R;
 if(X.tor){const zb=mn(h+.03,X.uk-.005);q+=po(re(-.052,-.01,s,zb),'#fff',.35,' data-tptor="blatt"');if((o.typ||'sek')!=='roll'){const e=C.torET(o),zl=X.zl,ra=.3,B=[];for(let i=0;i<=8;i++){const t=i*Math.PI/16;B.push([-.03-ra+ra*Math.cos(t),zl-ra+ra*Math.sin(t)])}
   // Führung hinter der Schnittebene: senkrecht, Bogen, waagrecht
   const pa=d=>B.map(([a,c],i)=>{const t=i*Math.PI/16;return[a+d*Math.cos(t),c+d*Math.sin(t)]});for(const d of [-.025,.025])q+=li([[-.03+d,s],...pa(d),[-e,zl+d]],.18,d<0?'':'');q+=li([[-e,zl-.025],[-e,zl+.025]],.18)+po(re(-.052,-.01,s,zb),'#fff',.35)+kette([0,HB[2].c+m(6)],[1,0],[-e,0])}}
 else if(X.RA){const {f:F,t:FT,u:U,d:UD,l:LU}=C.d20.AF,k=X.raus?1:-1,v0=X.raus?Y[1]:Y[0],V=v=>v0+k*v,dep=Y[1]-Y[0],ok=X.ok,Pz=(P,...a)=>po(P.map(([v,z])=>[V(v),z]),...a),ro=mn(h,ok+.06);
  // Rahmen oben mit Falz, darüber die Verbreiterung bis Decke oder Sturz
  if(h-ro>.005)q+=po(re(Y[0],Y[1],ro,h),'#fff',.35,' data-tprahmen="verbreiterung"');
  q+=Pz([[0,ro],[0,ok+F],[-FT,ok+F],[-FT,ok],[-dep,ok],[-dep,ro]],'#fff',.35,' data-tprahmen="oben"')+Pz([[-FT,ok+F],[-FT,ok+.004],[-FT+.005,ok+.004],[-FT+.005,ok+F]],'#111',0);
  // unten: Schwellenprofil 1.5 cm, Blatt mit Überschlag
  q+=Pz([[-FT,s],[-dep,s],[-dep,s+.015],[-FT,s+.015]],'#fff',.25,' data-tprahmen="schwelle"');
  q+=Pz([[UD,s+.006],[UD,ok+F+U],[0,ok+F+U],[0,ok+F-LU],[-FT+LU,ok+F-LU],[-FT+LU,s+.006]],'#fff',.35,' data-tpblatt="S"');
  // Griffe dahinter
  const ai=X.raus?-FT+LU:UD,aa=X.raus?UD:-FT+LU,si=X.raus?-1:1,G=(v,g,t)=>{const w=v0+k*v;if(t==='s'){const [a,e]=C.tueran.gz(o,ok-s),c=w+g*C.tueran.GV,d=C.tueran.GD/2;return po(re(c-d,c+d,s+a,s+e),'#fff',.18,' data-tpgriff="S"')+[a+.1,e-.1].map(z=>po(re(mn(w,c-g*d),mx(w,c-g*d),s+z-.01,s+z+.01),'#fff',.13)).join('')}return po(re(mn(w,w+g*.05),mx(w,w+g*.05),s+1.02,s+1.04),'#fff',.18)};
  q+=G(ai,-1,'d')+G(aa,1,C.tueran.griff(o))}
 else{q+=po(re(-.012,X.T+.012,h-.04,h+.02),'#fff',.25);const y=X.raus?X.T-.04:0;q+=po(re(y,y+.04,s+.005,h-.025),'#fff',.35)}
 if(X.as)q+=C.einst.putzS(o,Z);
 // aussen nicht gewählt: rot anschreiben
 {const B=C.tueran.belagArt(o),t=X.tor?(B?'':'Aussenbelag offen'):!X.RA||!C.tueran.eben(o)?'':!o.schw?'Schwelle offen':B?'':'Aussenbelag offen';if(t)q+=tx([X.T,0],t,zt()*.9,' fill="#d00000"',1,zt()*.4)}
 q+=greif(o.id,re(mn(0,Y[0]),mx(X.T,Y[1]),s,h));
 const xr=X.T+ta+m(7);q+=kette([xr,0],[0,1],[-FA,s,X.ok,h])+kette([xr+m(zt()+6),0],[0,1],[-FA,h]);
 q+=Z.kote(-ti-m(8),0,{t:kz(z0)})+Z.kote(-ti-m(8),-FA,{voll:1,unter:1,t:kz(z0-FA)})+Z.kote(X.T+m(9),h,{voll:1,t:kz(z0+h)});return q}

/* ================= 4. Angaben ================= */
const gm=v=>v.toFixed(3).replace(/0$/,''),mass=(a,b)=>gm(a)+' × '+gm(b)+' m';
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Tür nicht mehr im Modell.'];const {o,b,R}=X,A=blk(art(o)),N=[],g=(gruppen().find(q=>q.includes(o))||[o]);
 z(A,'gilt','Gilt für',g.map(q=>nr(q)+' '+C.lvOf(wandVon(q).lv).name+(q!==o&&(q.hinge||'l')!==(o.hinge||'l')?' (gespiegelt)':'')).join(', '));z(A,'lage','Von / nach',nameS(X,0)+' / '+nameS(X,1));
 z(A,'roh','Rohlicht ab OK fertig Boden',mass(o.w,X.h)+', ab Rohdecke '+gm(X.h+FA)+' m');if(X.as){z(A,'ans','Anschlagstein',cm(b)+' cm je Seite, Aussenputz '+cm(X.bf-b)+' cm bis an den Rahmen');z(A,'sta','Sturz aussen',C.einst.on()?'Stahltonsturz '+cm(C.einst.teil(X.T).st)+' × '+cm(C.einst.STURZ)+' cm, nach Angabe Bauingenieur':'');z(A,'lf','Licht aussen fertig (verputzt)',mass(o.w-2*X.bf,X.h-X.OB.l))}else if(b)z(A,'leib','Leibungsdämmung',X.OB.l||X.tor?cm(b)+' cm seitlich und am Sturz':'');
 if(X.tor){z(A,'licht','Fertiges Licht',mass(o.w-2*b,X.h-b));const F=blk('Tor');z(F,'typ','Torart',TYP[o.typ||'sek']||'');z(F,'bes','Beschlag',(o.typ||'sek')!=='sek'?'':(o.bes==='l'?'Niedrigsturz':'normal')+' (Annahme, Fabrikat offen)');z(F,'st','Sturzhöhe / Einbautiefe',(o.typ||'sek')==='roll'?'':cm(C.torBH(o))+' cm / '+gm(C.torET(o))+' m');z(F,'mat','Material, Füllung','');z(F,'far','Farbe, Oberfläche','');z(F,'ant','Antrieb, Steuerung','');z(F,'not','Notentriegelung','');z(F,'abel','Aussenbelag bis unter das Tor',C.tueran.ABEL[o.abel]||'');z(F,'sch','Rinne vor dem Tor','');z(F,'fue','Führung','je Seite '+cm(C.d20.SCHIENE)+' cm Platz (Annahme, Fabrikat offen)');z(F,'uw','Wärmedämmwert U','');
  if((o.typ||'sek')==='sek')for(const c of C.tor.check(o))N.push('!'+c[1].replace(/^Sektionaltor [^:]*: /,''))}
 else{const L=X.B1-X.B0;z(A,'dg','Durchgang',mass(L,X.ok));z(A,'rah',X.RA?'Rahmen':'Zarge',X.RA?cm(R)+' cm'+(b?', davon 2 cm sichtbar aussen':'')+(o.bl!=null?', oben bis Decke':''):'Umfassungszarge '+cm(X.T)+' cm Wand');const F=blk('Ausführung');z(F,'mat','Material Blatt / Rahmen','');z(F,'gla','Glaseinsatz','');z(F,'ga',X.RA?'Griff aussen':'Drücker Seite B',C.tueran.griff(o)==='s'?'Stossgriff, Länge '+cm(C.tueran.gl(o))+' cm':'Drücker');z(F,'gi','Drücker innen','');z(F,'schl','Schloss, Schliessung','');z(F,'schw','Schwelle',C.tueran.SCHW[o.schw]||'');if(X.RA&&C.tueran.eben(o))z(F,'abel','Aussenbelag',C.tueran.ABEL[C.tueran.belagArt(o)]||'');z(F,'far','Farbe, Oberfläche','');if(X.RA)z(F,'uw','Wärmedämmwert U','');
  z(F,'bs','Brandschutz',o.bsk?o.bsk.replace(/(\d)/,' $1')+', selbstschliessend':X.RA&&!X.S.some(istGar)?'keine Anforderung eingetragen':'');
  if(L<.795)N.push('!Durchgang unter 80 cm: Tür verbreitern.')}
 N.push('Höhen ab OK fertig Boden, 0 = '+kz(X.lv.z)+'.','!Masse vor Ort kontrollieren.');return N}

/* ================= 5. Anmelden ================= */
C.planart({t:'v',k:'tp',lage,b3:X=>{const v=X.tor?1.2:.9,q=[[-X.h2-.5,-v],[X.h2+.5,-v],[X.h2+.5,0],[-X.h2-.5,0]].map(p=>add(X.p0,rot(p,-X.a)));return{lv:X.lv.id,r:null,poly:q,az:Math.atan2(-X.aus[1],-X.aus[0])*180/Math.PI+32,z0:X.lv.z,z1:X.lv.z+X.lv.h-FA-X.DK,flaechen:[],ohne:id=>id!==X.o.id&&id!==X.w.id}},
 name:E=>{const o=C.M.open.find(x=>x.id===E.el);return o?art(o)+' '+nr(o)+' '+(C.lvOf((wandVon(o)||{}).lv)||{name:''}).name:'Türplan'},bauteil:X=>({id:X.o.id,lv:X.lv.id}),
 ansichten:X=>[['G','Grundriss',20],['A','Ansicht A von innen'+(/^innen$/.test(nameS(X,0))?'':' ('+nameS(X,0)+')'),20],['B','Ansicht B von '+(X.RA||X.tor?'aussen':'der Gegenseite'),20],['S','Schnitt S',20]],
 zeichne:(X,v,greif)=>v==='G'?zGrund(X,greif):v==='S'?zSchnitt(X,greif):zAnsicht(X,greif,v==='A'?1:-1),
 L:da=>gruppen().map(g=>{const e=da.find(E=>g.some(o=>o.id===E.el));return['v',e?e.el:g[0].id]}),n:['Tür- oder Torplan','Tür- und Torpläne'],leer:'Keine Aussentür, kein Tor und keine Tür mit Brandschutz im Modell. Innentüren stehen in der Türliste.',angaben,
 link:['tu','+ Türen und Tore 1:20','Türen- und Torpläne 1:20: je verschiedene Aussentür, Haustür, Garagentor und Brandschutztür ein Blatt mit Grundriss, Ansicht innen und aussen, Schnitt, Rohlicht, Rahmen und Durchgang. Nochmals klicken führt sie nach.']});
C.tuerplan={alle,gruppen,lage,art};
