// mod:details – Detailausschnitte 1:20 (aus Grundriss oder Schnitt), parametrische Typdetails des Büros,
// Detailverweise (Kreis mit Nummer/Blatt, im Planblatt und im SVG klickbar), Aufbau-Beschriftung im Schnitt,
// Wandabwicklungen (Bad/Küche). Zusatzansichten über C.HOOKS.views (Kern: renderPlan/renderVP/openVP).
const C=window.CAD,H=C.HOOKS,XV=H.views;
const $=s=>document.querySelector(s),esc=C.esc;
const DB=.28,FA=C.FA,FAUF=C.FAUF,RAUF=C.RAUF;
const FAU=lv=>C.faufOf?C.faufOf(lv.id):FAUF,BEL=n=>/^(Boden)?[Bb]elag/.test(n||'');// Bodenaufbau je Geschoss aus dem Deckentyp darunter// Decke 20 cm wie im Kern (DB ist dort nicht exportiert)
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const setView=v=>(C.setView||window.__cad.setView)(v);
const mm=x=>String(Math.round(x*1000));
let CUR=null,CURA=null,VPK=null,VPA=null,ZIEH=false,DR=null,PAN=null,ADD=null,PICK=false,FORM='rect';
const dets=()=>C.M.details||(C.M.details=[]),abws=()=>C.M.abw||(C.M.abw=[]);
const detOf=id=>dets().find(d=>d.id===id),abwOf=id=>abws().find(a=>a.id===id);
H.start.push(()=>{dets();abws()});
C.abwApp=()=>APP;C.abwWalls=a=>abwWalls(a);C.abwOf=id=>abwOf(id);C.abwCur=()=>CURA;H.abwGeo=H.abwGeo||[];// mod:mengen Plattenflächen in der Abwicklung

/* ---------- Büro-Detailarchiv (aus /mnt/project-files/cad/detailbibliothek, Bilder bleiben dort) ---------- */
const KAT={S:'Sockel und Erdreich',W:'Schwelle, Hebeschiebefenster, Eingang',F:'Fensterbank und Fensterbrüstung',T:'Sturz und Storen',B:'Balkon und Kragplatte',G:'Brüstung und Geländer',A:'Flachdachrand und Attika',D:'Schrägdach: Traufe, First, Ortgang',L:'Lukarne und Dacheinschnitt',X:'Decke und Wand (Auflager, Deckenstirn)',E:'Garage, Einstellhalle, unbeheizt',H:'Holzbau-Anbau am Bestand'};
const ARCH={S:['Sockel Eingang überdacht, XPS 30','Sockel Eingang mit Treppe, Kapillarschnitt','Fundament Doppelgarage, Kiesstreifen 30','Sockel Veloraum','Sockel Geräteraum','Fundament Geräteraum','Sockel Treppe, Erdreich','Sockel Keller','Sockel Keller, hinterlüftet','Sockel Technik, Bodenplatte mit Versatz','Fundament UG im Erdreich','Sockel Garage, Kiesstreifen 30, XPS 30','Sockel verputzt Wohnen / Essen'],
 T:['Sturz mit Raffstoren VS57','Sturz Treppe, Raffstoren','Sturz unter Terrasse, Kragplatte','Fensteranschlagschale, Vordersturz','Sturz Estrich, Raffstoren VR90','Sturz Essen / Balkon unter Dach'],
 F:['Fensterbank EG am Sockel, Kiesstreifen','Fensterbank mit Glasgeländer, Sims MDF','Fensterbank Technik am Sockel','Fassadenschnitt Zimmer (Bank bis Sturz)','Fensterbank, Wandlager mit Mörtelbett','Fensterbank Elternzimmer, Wandlager'],
 D:['Traufe Technik, Steildach mit PV','Traufe mit Sturz','First','Dachknick Vordach','Traufe Vordach','Ortgang','Ortgang, Holzschalung','Traufe Haus B'],
 A:['Dachrand Garage (begrünt)','Dachrand Garage, Kiesschutzleiste','Flachdachrand Hauptdach mit Storen','Flachdachrand Hauptdach','Flachdachrand über Terrasse'],
 X:['Deckenauflager innen, Pronouvo-Lager','Deckenrand Estrich / Essen'],
 B:['Kragplatte Balkon OG','Kragplatte Balkon, Sturz mit Raffstoren','Balkonrand, Holzstütze, Notüberlauf','Balkon mit Kragplatte'],
 W:['Schwelle Terrasse / Küche, Rahmenverbreiterung','Schwelle Balkon OG, Hebeschiebefenster, Rinne','Schwelle Attika-Terrasse, Kragplatte','Schwelle Balkon, Kragplatte','Schwelle UG Wohnen, Rinne gelocht'],
 G:['Attika-Terrasse: VSG-Glasbrüstung','Balkonbrüstung VSG-Glas über Fenster','Terrassenbrüstung, Kragplattenanschluss','Balkonbrüstung Beton, Kragplattenanschluss'],
 L:['Dacheinschnitt Balkon','Aussenlukarne, Längsschnitt','Lukarne quer'],E:['Garagentor unten, Rinne','Deckenrand Zimmer über Garage','Boden gegen unbeheizt'],H:['Dachrand Anbau mit Storen','Anschluss Anbau an Bestand','Schwelle HS-Fenster, Fundament']};
const ARCHN=159;// Anzahl Details im Archiv (Werkpläne 597, 617, 620, 778, 802)

/* ---------- Parameter ---------- */
const PM={tm:['Mauerwerk / Kern','cm'],td:['Wärmedämmung','cm'],pi:['Innenputz','cm'],pa:['Aussenputz','cm'],db:['Decke','cm'],ub:['Unterlagsboden','cm'],wd:['Dämmung im Boden','cm'],bp:['Bodenplatte','cm'],dup:['Dämmung unter Platte','cm'],xps:['Sockel XPS über Terrain','cm'],kies:['Kiesstreifen','cm'],terr:['Terrain ab FB','cm'],bruest:['Brüstung','cm'],fh:['Lichte Fensterhöhe','cm'],stor:['Storenkasten','cm'],h:['Geschosshöhe','cm'],neig:['Dachneigung','°'],vor:['Dachvorsprung','cm'],dicke:['Dachaufbau','cm'],knie:['Kniestock','cm'],stufe:['Absatz Balkon','cm'],att:['Attika über Dach','cm']};
function stdOf(k){try{return(JSON.parse(localStorage.getItem('bzcad-typdetails'))||{})[k]||{}}catch(e){return{}}}
function modelPar(d){const M=C.M,ctx=d&&d.ctx||{};
 const aw=M.walls.find(w=>w.type===ctx.wt)||M.walls.find(w=>C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm'));
 const wt=C.WT[ctx.wt]||C.WT[aw&&aw.type]||C.WT.AW36,ly=wt.layers;let ci=ly.findIndex(l=>l[0]==='mauer'||l[0]==='beton');if(ci<0)ci=0;
 const lv=C.lvOf(ctx.lv)||M.levels[0],o=M.open.find(x=>x.id===ctx.op)||M.open.find(x=>x.kind==='fenster')||{sill:.9,h:1.4,mat:'Holz-Metall'},R=M.roof||{};
 return{tm:ly[ci][1],kern:ly[ci][0],td:ly.slice(ci+1).reduce((s,l)=>s+(l[0]==='daemm'?l[1]:0),0)||.16,pi:(wt.putz||[.015])[0],pa:(wt.putz||[0,.01])[1],db:DB,ub:FAUF[1][1],wd:FAUF[3][1],bp:.25,dup:.12,xps:.30,kies:.30,terr:-.22,
  bruest:o.sill>.05?o.sill:.9,fh:o.h||1.4,fmat:o.mat||'Holz-Metall',stor:.25,h:lv.h,z0:lv.z,neig:+R.neig||35,vor:R.vor===undefined?.5:+R.vor,dicke:+R.dicke||.41,knie:+R.knie||0,stufe:.02,att:.15,belag:ctx.belag||'Parkett'}}
function parOf(d,key){const P=modelPar(d),T=TD[key];Object.assign(P,T&&T.def||{},stdOf(key),d&&d.par||{});return P}

/* ---------- Zeichnungs-Bausteine (lokale Meter, x nach innen, z nach oben) ---------- */
function B(){const g={sh:[],ln:[],lab:[],dim:[],txt:[],kote:[]};
 g.R=(x0,z0,x1,z1,mat,o={})=>{if(Math.abs(x1-x0)<1e-5||Math.abs(z1-z0)<1e-5)return;const a=Math.min(x0,x1),b=Math.max(x0,x1),c=Math.min(z0,z1),e=Math.max(z0,z1);g.sh.push({p:[[a,c],[b,c],[b,e],[a,e]],mat,rect:1,...o})};
 g.P=(p,mat,o={})=>g.sh.push({p,mat,...o});
 g.L=(p,w=.25,o={})=>g.ln.push({p,w,...o});
 g.A=(x,t)=>g.lab.push({x,t});
 g.DH=(xs,z)=>g.dim.push({p:xs.map(x=>[x,z]),h:1});
 g.DV=(zs,x)=>g.dim.push({p:zs.map(z=>[x,z]),h:0});
 g.K=(x,z,t)=>g.kote.push({x,z,t});
 return g}
const matN=m=>({mauer:'Backstein',beton:'Beton',daemm:'Wärmedämmung',putz:'Putz',holz:'Holz',andere:'Gipsplatte',install:'Ständer / Installation',ub:'Unterlagsboden',luft:'Hinterlüftung',ziegel:'Ziegel/Lattung'}[m]||m);
function wallLab(P){return['Aussenputz '+mm(P.pa),'Wärmedämmung '+mm(P.td),(P.kern==='beton'?'Beton ':'Backstein ')+mm(P.tm),'Innenputz '+mm(P.pi)]}
function wallX(P){return[-P.td-P.pa/2,-P.td/2,P.tm/2,P.tm+P.pi/2]}
function fauf(P){return[['holz',.02,P.belag||'Parkett'],['ub',P.ub,'Unterlagsboden'],['daemm',FAUF[2][1],'Trittschalldämmung'],['daemm',P.wd,'Wärmedämmung']]}
const faT=P=>fauf(P).reduce((s,l)=>s+l[1],0);
// Aussenwand im Schnitt von z0 bis z1 (Putz aussen, Dämmung, Kern, Putz innen); o: eigene Bereiche je Schicht
function wallT(g,P,z0,z1,o={}){const r=(k,a,b)=>o[k]===false?null:o[k]||[a,b];let q;
 if((q=r('pa',z0,z1)))g.R(-P.td-P.pa,q[0],-P.td,q[1],'putz');if((q=r('td',z0,z1)))g.R(-P.td,q[0],0,q[1],'daemm');if((q=r('tm',z0,z1)))g.R(0,q[0],P.tm,q[1],P.kern);if((q=r('pi',z0,z1)))g.R(P.tm,q[0],P.tm+P.pi,q[1],'putz')}
// Bodenaufbau ab FB nach unten, Decke darunter; liefert Beschriftung
function floorT(g,P,x0,x1,zFB,o={}){let z=zFB;const L=[],X=[],xa=x0+(x1-x0)*.62;
 g.R(x0,zFB-faT(P),x0+.01,zFB-.005,'daemm');// Randdämmstreifen
 for(const [m,t,n] of fauf(P)){g.R(x0+.01,z-t,x1,z,m);L.push(n+' '+mm(t));X.push([xa,z-t/2]);z-=t}
 const st=o.platte?P.bp:P.db;g.R(o.x0s??x0,z-st,x1,z,'beton');L.push((o.platte?'Bodenplatte Beton ':'Betondecke ')+mm(st));X.push([xa,z-st/2]);const zRD=z;z-=st;
 if(o.platte){g.R(o.x0s??x0,z-P.dup,x1,z,'daemm');L.push('Wärmedämmung XPS '+mm(P.dup));X.push([xa,z-P.dup/2]);z-=P.dup;g.R(o.x0s??x0,z-.05,x1,z,'andere',{fill:'#e9e9e9'});L.push('Magerbeton 50');X.push([xa,z-.025]);z-=.05}
 else if(o.putzU!==false){g.R(o.xp??x0,z-.01,x1,z,'putz');L.push('Weissputz 10');X.push([xa,z-.005]);}
 g.A(X,L);g.ln.push({p:[[x0+.0,zFB],[x0+.0,zFB-faT(P)]],w:.13});
 return{zRD,zUK:zRD-st,zEnd:z}}
function frameT(g,P,zb,zt,o={}){// Fenster im Schnitt: Blendrahmen, Flügel, Glas (Rahmen aussen Mauerwerk bündig)
 const fb=.075,fs=.065;if(o.unten!==false){g.R(0,zb,.07,zb+fb,'frame');g.R(.005,zb+fb,.065,zb+fb+fs,'frame')}if(o.oben!==false){g.R(0,zt-fb,.07,zt,'frame');g.R(.005,zt-fb-fs,.065,zt-fb,'frame')}
 g.R(.03,o.unten!==false?zb+fb+fs:zb,.04,o.oben!==false?zt-fb-fs:zt,'glas')}

/* ---------- Typdetails (parametrisch) ---------- */
const TD={
 sockel:{n:'Sockel Aussenwärmedämmung',k:'S',par:['tm','td','pa','pi','xps','kies','terr','bp','dup','ub','wd'],draw(P){const g=B(),xi=P.tm+P.pi+.7,top=.8,fa=faT(P);
  const f=floorT(g,P,P.tm+P.pi,xi,0,{platte:1,x0s:0}),zB=f.zEnd,tr=P.terr,xo=-P.td-P.pa;
  g.R(xo-.95,zB-.15,-P.td-.004,tr,'erde');g.R(xo-P.kies,tr-.2,xo,tr,'kies');
  g.R(0,-fa+.006,P.tm,top,P.kern);g.L([[0,-fa+.003],[P.tm,-fa+.003]],.6);g.R(P.tm,-fa,P.tm+P.pi,top,'putz');
  g.R(-P.td,zB,0,tr+P.xps,'daemm');g.R(-P.td,tr+P.xps,0,top,'daemm');
  g.R(xo,tr-.05,-P.td,tr+P.xps,'putz',{fill:'#c9c9c9'});g.R(xo,tr+P.xps,-P.td,top,'putz');g.L([[-P.td-.004,zB],[-P.td-.004,tr-.05]],.5);
  g.L([[xo-.95,tr],[xo-P.kies,tr]],.35);
  g.A(wallX(P).map(x=>[x,top-.2]),wallLab(P));g.A([[-P.td/2,tr+P.xps/2]],['Sockeldämmung XPS '+mm(P.td)+', '+mm(P.xps)+' über Terrain']);g.A([[xo+P.pa/2,tr+.12]],['Sockelputz']);
  g.A([[-P.td/2,zB+.15]],['Perimeterdämmung XPS']);g.A([[-P.td-.004,tr-.35]],['Noppenbahn']);g.A([[xo-P.kies/2,tr-.1]],['Kiesstreifen '+mm(P.kies)]);g.A([[P.tm/2,-fa+.003]],['Feuchtigkeitssperre']);
  g.DH([-P.td,0,P.tm],top+.08);g.DV([zB,-fa-P.bp-P.dup,-fa-P.bp,-fa,0],xi+.1);g.DV([tr,tr+P.xps],xo-1.05);g.K(xi-.25,0,'FB');g.K(xo-.7,tr,'Terrain');return g}},
 sturz:{n:'Fenstersturz mit Raffstore',k:'T',par:['tm','td','pa','pi','bruest','fh','stor','h','db','ub','wd'],draw(P){const g=B(),xi=P.tm+P.pi+.7,zH=P.bruest+P.fh,fa=faT(P),zUK=P.h-fa-P.db,top=P.h+.35,zb=zH-.45,s=P.stor;
  frameT(g,P,zb,zH,{unten:false});
  g.R(-P.td,zH,-.03,zH+s,'frame',{w:.35});g.R(-.03,zH,0,zH+s,'daemm');for(let z=zH+.03;z<zH+s-.02;z+=.012)g.L([[-P.td+.03,z],[-P.td+.1,z]],.13);
  g.L([[-P.td-P.pa+.002,zH],[-P.td-P.pa+.002,zH+s]],.6);
  wallT(g,P,zH+s,top,{tm:false,pi:false});
  g.R(0,zH,P.tm,zH+.2,'beton');g.R(0,zH+.2,P.tm,zUK,P.kern);g.R(.07,zH-P.pi,P.tm+P.pi,zH,'putz');g.R(P.tm,zH,P.tm+P.pi,zUK,'putz');
  floorT(g,P,P.tm+P.pi,xi,P.h,{x0s:0,xp:P.tm+P.pi});g.R(0,P.h-fa,P.tm,P.h-fa+.01,'andere');g.R(0,P.h-fa+.01,P.tm,top,P.kern);g.R(P.tm,P.h-fa,P.tm+P.pi,top,'putz');
  g.A([[-P.td/2,zH+s/2]],['Raffstore-Kasten '+mm(s)+', Lamellen VR90']);g.A([[P.tm/2,zH+.1]],['Sturz Beton vorfabriziert']);g.A([[P.tm/2,P.h-fa+.005]],['Wandlager / Mörtelbett']);g.A([[.035,zH-.04]],['Blendrahmen '+P.fmat]);g.A([[.035,zb+.1]],['Dreifach-Isolierverglasung']);
  g.A(wallX(P).map(x=>[x,top-.12]),wallLab(P));
  g.DH([-P.td,0,P.tm],top+.08);g.DV([zH,zH+s],-P.td-P.pa-.12);g.DV([zH,zUK,P.h-fa,P.h],xi+.1);g.K(xi-.25,P.h,'FB');g.K(-P.td-P.pa-.5,zH,'UK Sturz');return g}},
 bruestung:{n:'Fensterbrüstung mit Fensterbank',k:'F',par:['tm','td','pa','pi','bruest'],draw(P){const g=B(),xi=P.tm+P.pi+.6,zS=P.bruest,zb=zS-.55,top=zS+.4,xo=-P.td-P.pa,fz=x=>zS-.025+.08*Math.min(0,x);
  frameT(g,P,zS,top,{oben:false});g.R(0,zS-.064,.07,zS,'holz');
  g.R(0,zb,P.tm,zS-.064,P.kern);g.R(.07,zS-.064,P.tm,zS-.025,'andere');g.R(.07,zS-.025,P.tm+P.pi+.025,zS,'holz');
  g.P([[-P.td,zb],[0,zb],[0,fz(0)-.006],[-P.td,fz(-P.td)-.006]],'daemm');g.P([[xo,zb],[-P.td,zb],[-P.td,fz(-P.td)-.006],[xo,fz(xo)-.006]],'putz');
  g.R(P.tm,zb,P.tm+P.pi,zS-.025,'putz');
  const xe=xo-.04;g.L([[0,fz(0)],[xe,fz(xe)],[xe,fz(xe)-.04]],.6);
  g.A([[(xo)/2,fz(xo/2)]],['Fensterbank Aluminium, Gefälle 8 %, Tropfkante']);g.A([[.035,zS-.032]],['Rahmenverbreiterung Holz/PUR/Holz 64']);g.A([[.035,zS+.04]],['Blendrahmen '+P.fmat]);g.A([[P.tm*.7,zS-.012]],['Simsbrett Holz 25']);
  g.A(wallX(P).map(x=>[x,zb+.15]),wallLab(P));g.DH([-P.td,0,P.tm],zb-.08);g.K(xi-.2,zS,'OK Brüstung');return g}},
 decke:{n:'Decke an Aussenwand',k:'X',par:['tm','td','pa','pi','db','ub','wd'],draw(P){const g=B(),xi=P.tm+P.pi+.75,fa=faT(P),zUK=-fa-P.db,zb=zUK-.55,top=.6;
  wallT(g,P,zb,top,{tm:false,pi:false});g.R(0,zb,P.tm,zUK,P.kern);g.R(P.tm,zb,P.tm+P.pi,zUK,'putz');
  floorT(g,P,P.tm+P.pi,xi,0,{x0s:0,xp:P.tm+P.pi});g.R(0,-fa,P.tm,-fa+.01,'andere');g.R(0,-fa+.01,P.tm,top,P.kern);g.R(P.tm,-fa,P.tm+P.pi,top,'putz');
  g.A([[P.tm/2,-fa+.005]],['Wandlager / Mörtelbett']);g.A([[-P.td/2,zUK+P.db/2]],['Deckenstirn: Dämmung durchgehend']);g.A(wallX(P).map(x=>[x,top-.15]),wallLab(P));
  g.DH([-P.td,0,P.tm],top+.08);g.DV([zUK,-fa,0],xi+.1);g.K(xi-.25,0,'FB');return g}},
 bodenplatte:{n:'Bodenplatte an Aussenwand UG (Erdreich)',k:'S',def:{tm:.25,kern:'beton',td:.12,bp:.25},par:['tm','td','bp','ub'],draw(P){const g=B(),xi=P.tm+P.pi+.7,fa=P.ub+.0,top=.7;
  const zRD=-fa,zU=zRD-P.bp,zM=zU-.05;g.R(-P.td-.95,zM-.25,-P.td-.004,top,'erde');g.R(-P.td-.35,zM-.05,-P.td-.004,zM+.3,'kies');
  g.R(P.tm+.01,zRD,xi,0,'ub');g.R(P.tm,zRD,P.tm+.01,-.005,'daemm');g.R(0,zU,xi,zRD,'beton');g.R(-P.td-.05,zM,xi,zU,'andere',{fill:'#e9e9e9'});g.R(0,zRD,P.tm,top,'beton');
  g.R(-P.td,zU,0,top,'daemm');g.L([[-.003,zU],[-.003,top]],.6);g.L([[-P.td-.004,zU],[-P.td-.004,top]],.5);
  g.txt.push({p:[-P.td-.18,zM+.08],t:'○',c:1});
  g.A([[P.tm/2,top-.2],[-P.td/2,top-.2]],['Wand Beton WU '+mm(P.tm),'Perimeterdämmung XPS '+mm(P.td)]);g.A([[-.003,zRD-.1]],['Abdichtung bituminös']);g.A([[-P.td-.004,.2]],['Noppenbahn / Schutzvlies']);
  g.A([[xi-.3,-fa/2],[xi-.3,zRD-P.bp/2],[xi-.3,zU-.025]],['Zementüberzug '+mm(P.ub),'Bodenplatte Beton WU '+mm(P.bp),'Magerbeton 50']);g.A([[-P.td-.18,zM+.08]],['Sickerleitung Ø 100 im Kiespaket']);
  g.DH([-P.td,0,P.tm],top+.08);g.DV([zU,zRD,0],xi+.1);g.K(xi-.25,0,'FB UG');return g}},
 traufe:{n:'Traufe Schrägdach',k:'D',par:['tm','td','pa','pi','neig','vor','dicke','knie','db','h'],draw(P){const g=B(),xi=P.tm+P.pi+.9,fa=FA,sTop=P.h-fa,zUK=sTop-P.db,zb=zUK-.5,a=Math.max(5,Math.min(60,P.neig))*Math.PI/180,tg=Math.tan(a),cs=Math.cos(a),xe=-P.td-P.vor;
  const zE=sTop+.16-tg*P.td+P.knie,zr=x=>zE+tg*(x+P.td);
  wallT(g,P,zb,zUK,{td:false,pa:false});g.P([[-P.td,zb],[0,zb],[0,zr(0)],[-P.td,zr(-P.td)]],'daemm');g.P([[-P.td-P.pa,zb],[-P.td,zb],[-P.td,zr(-P.td)],[-P.td-P.pa,zr(-P.td-P.pa)]],'putz');
  g.R(0,zUK,xi,sTop,'beton');g.R(P.tm+P.pi,zUK-.01,xi,zUK,'putz');
  if(P.knie>0)g.R(0,sTop,P.tm,sTop+P.knie,P.kern);g.R(0,sTop+P.knie,.14,sTop+P.knie+.16,'holz');
  const lays=RAUF.map(([m,t,n])=>[m,t||Math.max(.08,P.dicke-.17),n]);let off=0;const X=[],L=[];const xa=xi-.3;
  for(const [m,t,n] of lays){const o1=off/cs,o2=(off+t)/cs;g.P([[xe,zr(xe)+o1],[xi,zr(xi)+o1],[xi,zr(xi)+o2],[xe,zr(xe)+o2]],m);X.unshift([xa,zr(xa)+(o1+o2)/2]);L.unshift(n+' '+mm(t));off+=t}
  const zt=zr(xe)+off/cs;g.R(xe-.025,zr(xe)-.02,xe,zt,'holz');
  const rc=[xe-.11,zt-.06],rr=.07;g.L([[rc[0]-rr,rc[1]],...Array.from({length:13},(_,i)=>{const t=Math.PI+i*Math.PI/12;return[rc[0]+rr*Math.cos(t),rc[1]+rr*Math.sin(t)]})],.5);
  g.A(X,L);g.A([[.07,sTop+P.knie+.08]],['Schwelle 140/160']);g.A([[rc[0],rc[1]-rr]],['Dachrinne Kupfer']);g.A([[xe-.012,zt-.03]],['Stirnbrett']);
  g.A([[xi-.6,sTop-P.db/2],[xi-.6,zUK-.005]],['Betondecke '+mm(P.db),'Weissputz 10']);g.A(wallX(P).map(x=>[x,zb+.2]),wallLab(P));
  g.DH([xe,-P.td-P.pa,0,P.tm],zb-.1);g.K(xi-.2,sTop,'OK Rohdecke');return g}},
 dachrand:{n:'Flachdachrand mit Attika',k:'A',par:['tm','td','pa','pi','db','att','h'],draw(P){const g=B(),xi=P.tm+P.pi+.9,sTop=P.h-FA,zUK=sTop-P.db,zb=zUK-.5,dI=Math.max(.12,Math.min(.3,P.dicke-.11)),ab=.2,zI=sTop+.005+dI,zK=zI+.01+.06,zA=zK+P.att;
  wallT(g,P,zb,zUK,{td:false,pa:false});g.R(-P.td,zb,0,zA,'daemm');g.R(-P.td-P.pa,zb,-P.td,zA-.03,'putz');g.R(0,zUK,xi,sTop,'beton');g.R(P.tm+P.pi,zUK-.01,xi,zUK,'putz');
  g.R(0,sTop,ab,zA,'beton');g.R(ab,zI,ab+.06,zA,'daemm');g.R(-P.td,zA,ab+.06,zA+.06,'daemm');
  g.R(ab,sTop+.005,xi,zI,'daemm');g.L([[ab,sTop+.003],[xi,sTop+.003]],.3);g.L([[xi,zI+.004],[ab+.064,zI+.004],[ab+.064,zA+.064]],.6);g.R(ab+.07,zI+.01,xi,zK,'kies');
  g.L([[ab+.1,zA+.06],[ab+.1,zA+.075],[-P.td-P.pa-.03,zA+.075],[-P.td-P.pa-.03,zA+.02]],.6);
  g.A([[xi-.3,zK-.03],[xi-.3,zI+.004],[xi-.3,(sTop+zI)/2],[xi-.3,sTop+.003],[xi-.3,(zUK+sTop)/2],[xi-.3,zUK-.005]],['Kies 60','Abdichtung 2-lagig','Wärmedämmung PUR '+mm(dI),'Dampfsperre','Betondecke '+mm(P.db),'Weissputz 10']);
  g.A([[-P.td/2,zA+.075]],['Blechabdeckung mit Tropfkante']);g.A([[ab/2,zK]],['Aufbordung Beton '+mm(ab)]);g.A(wallX(P).map(x=>[x,zb+.2]),wallLab(P));
  g.DH([-P.td,0,P.tm],zb-.1);g.DV([sTop,zA],-P.td-P.pa-.15);g.K(xi-.2,sTop,'OK Rohdecke');return g}},
 balkon:{n:'Balkon mit Kragplattenanschluss',k:'B',par:['tm','td','pa','pi','db','stufe','ub','wd'],draw(P){const g=B(),xi=P.tm+P.pi+.7,fa=faT(P),zb=-fa-P.db-.5,top=.5,zt=-P.stufe-.07,zbk=zt-P.db-.02,xk=-.08,xb=xk-1.1;
  frameT(g,P,-.0,top,{oben:false});g.R(0,-fa,.07,0,'holz');
  floorT(g,P,.07,xi,0,{x0s:0,xp:P.tm+P.pi});
  g.P([[xb,zbk],[xk,zbk],[xk,zt],[xb,zt-.015]],'beton');g.R(xk,zbk+.02,0,zt,'daemm',{fill:'#fff3c4'});
  g.L([[xb,zt-.015+.004],[xk,zt+.004],[xk,-.0]],.6);
  for(let x=xb+.15;x<xk-.25;x+=.4){g.R(x,zt+.004,x+.06,zt+.03,'andere')}g.P([[xb,zt+.03-.015],[xk-.17,zt+.03],[xk-.17,-P.stufe],[xb,-P.stufe-.015]],'ub');
  g.R(xk-.16,zt+.01,xk-.005,-P.stufe,'frame',{w:.35});
  wallT(g,P,zb,-fa-P.db,{td:[zb,zbk],pa:[zb,zbk]});g.R(P.tm,zb,P.tm+P.pi,-fa-P.db,'putz');
  g.A([[(xk)/2,(zbk+zt)/2]],['Kragplattenanschluss nach Ingenieur']);g.A([[xk,(zt-.03)]],['Abdichtung Flüssigkunststoff hochgezogen']);g.A([[xk-.08,-P.stufe-.01]],['Rinne gelocht vor Schwelle']);g.A([[(xb+xk)/2,-P.stufe-.02]],['Zementplatten 40 auf Stelzlager']);g.A([[(xb+xk)/2,zt-.12]],['Balkonplatte Beton im Gefälle 1.5 %']);g.A([[.035,-fa/2]],['Schwellenprofil / Rahmenverbreiterung']);
  g.DV([-P.stufe,0],xb-.08);g.DH([-P.td,0,P.tm],zb-.1);g.K(xi-.25,0,'FB');g.txt.push({p:[xb,zbk-.12],t:'Absatz Schwelle ≤ 25 mm (SIA 500)'});return g}},
 leibung:{n:'Fensterleibung im Grundriss',k:'F',plan:1,par:['tm','td','pa','pi'],draw(P){const g=B(),y1=.7,y0=-.55,lap=.065/* 2 cm Rahmen bleiben sichtbar, wie C.lapO */,xo=-P.td-P.pa;
  g.R(0,0,P.tm,y1,P.kern);g.R(-P.td,-lap,0,y1,'daemm');g.R(xo,-lap-P.pa,-P.td,y1,'putz');g.R(-P.td,-lap-P.pa,0,-lap,'putz');
  g.R(0,-.085,.07,-.01,'frame');g.R(0,-.01,.07,0,'daemm',{fill:'#fff3c4'});g.R(.005,-.15,.065,-.085,'frame');g.R(.03,y0,.04,-.15,'glas');
  g.R(.07,-P.pi,P.tm,0,'putz');g.R(P.tm,-P.pi,P.tm+P.pi,y1,'putz');
  g.A([[.035,-.05]],['Blendrahmen '+P.fmat]);g.A([[.035,-.005]],['Fugendichtband']);g.A([[-P.td/2,-lap/2]],['Anschlag: Dämmung überdeckt Rahmen '+mm(lap)]);g.A([[P.tm*.6,-P.pi/2]],['Leibungsputz']);
  g.A(wallX(P).map(x=>[x,y1-.15]),wallLab(P));g.DH([-P.td,0,P.tm],y1+.08);g.DV([-lap,0],xo-.12);return g}}
};
const TDK=Object.keys(TD);

/* ---------- Geometrie aus dem Modell ---------- */
function regPoly(d){if(d.form==='kreis'){const r=Math.max(.05,len(sub(d.b,d.a)));return Array.from({length:48},(_,i)=>{const t=i/48*2*Math.PI;return[d.a[0]+r*Math.cos(t),d.a[1]+r*Math.sin(t)]})}
 const x0=Math.min(d.a[0],d.b[0]),x1=Math.max(d.a[0],d.b[0]),y0=Math.min(d.a[1],d.b[1]),y1=Math.max(d.a[1],d.b[1]);return[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
const bboxP=ps=>{let a=1e9,b=1e9,c=-1e9,e=-1e9;for(const p of ps){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);e=Math.max(e,p[1])}return[a,b,c,e]};
const ix=(p,q,a,b)=>{const r=sub(q,p),s=sub(b,a),den=cr(r,s);if(Math.abs(den)<1e-14)return q;const t=cr(sub(a,p),s)/den;return add(p,mul(r,t))};
function clipPoly(P,Cl){let out=P;for(let i=0;i<Cl.length&&out.length;i++){const a=Cl[i],b=Cl[(i+1)%Cl.length],ins=p=>cr(sub(b,a),sub(p,a))>=-1e-12,inp=out;out=[];
 for(let j=0;j<inp.length;j++){const c=inp[j],pr=inp[(j+inp.length-1)%inp.length],ci=ins(c),pi=ins(pr);if(ci){if(!pi)out.push(ix(pr,c,a,b));out.push(c)}else if(pi)out.push(ix(pr,c,a,b))}}return out}
function clipSeg(p,q,Cl){let t0=0,t1=1;const d=sub(q,p);for(let i=0;i<Cl.length;i++){const a=Cl[i],b=Cl[(i+1)%Cl.length],n=[-(b[1]-a[1]),b[0]-a[0]],num=dot(n,sub(p,a)),den=dot(n,d);
 if(Math.abs(den)<1e-14){if(num<0)return null}else{const t=-num/den;if(den>0)t0=Math.max(t0,t);else t1=Math.min(t1,t)}if(t0>t1)return null}return[add(p,mul(d,t0)),add(p,mul(d,t1))]}
function secData(){const vm=C.viewMode;C.viewMode='schnitt';try{return C.elevData()}finally{C.viewMode=vm}}
function secAxes(){const S=C.secGet(),u=nrm(sub(S.b,S.a));return{O:S.a,u,v:[-u[1],u[0]]}}
// Aussenwände, die der Schnitt trifft: u innen/aussen, Wand, Stelle s
function secWalls(){const E=secAxes(),U=q=>dot(sub(q,E.O),E.u),Dp=q=>dot(sub(q,E.O),E.v),out=[];C.joints();
 for(const w of C.M.walls){const I=C.infC.get(w.id);if(!I)continue;const du=dot(I.u,E.v);if(Math.abs(du)<.3)continue;const s=-Dp(I.a)/du;if(s<0||s>I.L)continue;
  const n=I.ly.length,uIn=U(C.pt(I,s,I.d[0])),uOut=U(C.pt(I,s,I.d[n]));out.push({w,I,s,uIn,uOut,ext:I.ly.some(l=>l[0]==='daemm'),op:C.opsOf(w).find(o=>Math.abs(o.t-s)<o.w/2)})}return out}
function geoSec(d){const D=secData(),R=regPoly(d),bx=bboxP(R),g=B(),m=.6;
 const cuts=D.cuts.filter(c=>c.u1>bx[0]-m&&c.u0<bx[2]+m&&c.z1>bx[1]-m&&c.z0<bx[3]+m);
 const polys=cuts.map(c=>({p:c.poly||[[c.u0,c.z0],[c.u1,c.z0],[c.u1,c.z1],[c.u0,c.z1]],mat:c.mat==='frame'?'frame':c.mat,c}));
 const cov=p=>polys.some(q=>C.inPoly(p,q.p));const TERR=-.22,put=[];
 // Putz an den freien Kanten (Rohmass im Modell, im 1:20 sichtbar): innen 15, Beton 10, aussen auf Dämmung 10
 for(const q of polys){const c=q.c;if(c.poly||!['mauer','beton','daemm'].includes(c.mat))continue;const t=c.mat==='mauer'?.015:.01;
  const E=[[c.u0,c.z0,c.u0,c.z1,-1,0],[c.u1,c.z0,c.u1,c.z1,1,0]];if(c.mat!=='daemm')E.push([c.u0,c.z0,c.u1,c.z0,0,-1]);
  for(const [a0,b0,a1,b1,nx,nz] of E){const L=Math.hypot(a1-a0,b1-b0),N=Math.max(2,Math.ceil(L/.02));let st=null;
   for(let i=0;i<=N;i++){let ex=false;if(i<N){const f=(i+.5)/N,p=[a0+(a1-a0)*f+nx*.003,b0+(b1-b0)*f+nz*.003];ex=p[1]>TERR&&!cov(p)}
    if(ex&&st===null)st=i;if(!ex&&st!==null){const f0=st/N,f1=i/N,A=[a0+(a1-a0)*f0,b0+(b1-b0)*f0],Bp=[a0+(a1-a0)*f1,b0+(b1-b0)*f1];put.push({p:[A,Bp,add(Bp,[nx*t,nz*t]),add(A,[nx*t,nz*t])],mat:'putz'});st=null}}}}
 if(bx[1]<TERR){const ws=secWalls().filter(x=>x.ext);let ue=null;for(const x of ws){const sg=Math.sign(x.uOut-x.uIn);if(x.uOut>bx[0]-1&&x.uOut<bx[2]+1)ue={u:x.uOut,sg}}
  if(ue){const ua=ue.u+ue.sg*.004,ub=ue.u+ue.sg*3;g.P([[Math.min(ua,ub),TERR-3],[Math.max(ua,ub),TERR-3],[Math.max(ua,ub),TERR],[Math.min(ua,ub),TERR]],'erde')}}
 for(const s of put.concat(polys))g.P(s.p,s.mat);
 // Beschriftung: Wände im Ausschnitt, Bodenaufbau
 const zc=(bx[1]+bx[3])/2,uc=(bx[0]+bx[2])/2;
 for(const x of secWalls()){const lo=Math.min(x.uIn,x.uOut),hi=Math.max(x.uIn,x.uOut);if(hi<bx[0]||lo>bx[2])continue;const lv=C.lvOf(x.w.lv);if(zc<lv.z-.4||zc>lv.z+lv.h)continue;
  const wt=C.WT[x.w.type],pz=wt.putz||[.01,.01],sg=Math.sign(x.uOut-x.uIn),X=[],L=[];let u=x.uIn-sg*pz[0];X.push([u+sg*pz[0]/2,zc]);L.push('Innenputz '+mm(pz[0]));u=x.uIn;
  for(const [m,t,n] of wt.layers){X.push([u+sg*t/2,zc]);L.push((n||matN(m))+' '+mm(t));u+=sg*t}/* mod:typen */if(x.ext){X.push([u+sg*pz[1]/2,zc]);L.push('Aussenputz '+mm(pz[1]))}
  const cl=X.filter(p=>C.inPoly(p,R));if(cl.length){g.A(X.filter(p=>C.inPoly(p,R)),L.filter((_,i)=>C.inPoly(X[i],R)));const us=[x.uIn];u=x.uIn;for(const [,t] of wt.layers){u+=sg*t;us.push(u)}g.DH(us.sort((a,b)=>a-b),bx[1]-.06)}}
 const E=secAxes(),U=q=>dot(sub(q,E.O),E.u),Dp=q=>dot(sub(q,E.O),E.v);
 C.M.levels.forEach((lv,li)=>{if(lv.z<bx[1]-.05||lv.z>bx[3]+.05)return;for(const r of C.M.rooms.filter(r=>r.lv===lv.id)){const iv=ivCut(r.poly,U,Dp);if(!iv||iv[1]<bx[0]||iv[0]>bx[2])continue;
  const u=Math.max(iv[0]+.15,Math.min(iv[1]-.15,uc+.12)),X=[],L=[];let z=lv.z;for(const [m,t,n] of FAU(lv)){X.push([u,z-t/2]);L.push((BEL(n)?C.bwd(r)[0]:lyN(n,t))+' '+mm(t));z-=t}
  const st=li===0?.25:DB;X.push([u,z-st/2]);L.push((li===0?'Bodenplatte ':'Betondecke ')+mm(st));if(li>0){X.push([u,z-st-.005]);L.push('Weissputz 10')}
  const k=X.map(p=>C.inPoly(p,R));if(k.some(Boolean)){g.A(X.filter((_,i)=>k[i]),L.filter((_,i)=>k[i]));g.DV([lv.z-FA-st,lv.z-FA,lv.z].filter(z=>z>bx[1]-.01&&z<bx[3]+.01),bx[2]+.08)}break}});
 return clipG(g,R)}
function ivCut(p,U,Dp){const us=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U(add(a,mul(sub(b,a),t))))}}return us.length>=2?[Math.min(...us),Math.max(...us)]:null}
function geoPlan(d){const lv=d.src.slice(2),R=regPoly(d),bx=bboxP(R),g=B();C.joints();
 const walls=C.M.walls.filter(w=>{if(w.lv!==lv)return false;const I=C.infC.get(w.id);if(!I)return false;const q=bboxP([C.pt(I,0,I.d[0]),C.pt(I,I.L,I.d[0]),C.pt(I,0,-I.d[0]),C.pt(I,I.L,-I.d[0])]);return q[2]>bx[0]-.5&&q[0]<bx[2]+.5&&q[3]>bx[1]-.5&&q[1]<bx[3]+.5});
 const put=[],sh=[];
 for(const w of walls){const I=C.infC.get(w.id),n=I.ly.length,pz=C.WT[w.type].putz||[.01,.01],ext=I.ly.some(l=>l[0]==='daemm'),Q=(s0,s1,da,db)=>[C.pt(I,s0,da),C.pt(I,s1,da),C.pt(I,s1,db),C.pt(I,s0,db)];
  C.wallPieces(w,(i,p,m)=>{sh.push({p,mat:m.l[0]});if(m.lb)return;/* mod:leibung */
   if(i===0)put.push({p:Q(m.s[0],m.s[1],I.d[0],I.d[0]+pz[0]),mat:'putz'});if(i===n-1)put.push({p:Q(m.s[3],m.s[2],I.d[n],I.d[n]-pz[1]),mat:'putz'});
   if(i===0)for(const [c,sg] of [[m.A,-1],[m.B,1]]){if(!c.o)continue;const o=c.o,f=o.kind==='fenster'?(o.lage==='innen'?I.d[I.core]-.07:o.lage==='daemm'?I.d[n]:I.d[I.core+1])+.07:I.d[n]-(ext?0:pz[1]);put.push({p:Q(c.s,c.s+sg*pz[0],f,I.d[0]+pz[0]),mat:'putz'})}},{lap:true});
  for(const o of C.opsOf(w)){const lo=o.t-o.w/2,hi=o.t+o.w/2;
   if(o.kind==='fenster'){const f0=o.lage==='innen'?I.d[I.core]-.07:o.lage==='daemm'?I.d[n]:I.d[I.core+1];
    for(const [a,b] of [[lo,lo+.075],[hi-.075,hi]])sh.push({p:Q(a,b,f0,f0+.07),mat:'frame'});for(const [a,b] of [[lo+.075,lo+.14],[hi-.14,hi-.075]])sh.push({p:Q(a,b,f0+.005,f0+.065),mat:'frame'});sh.push({p:Q(lo+.14,hi-.14,f0+.03,f0+.04),mat:'glas'})}
   else{const f0=I.d[I.core]-.06;for(const [a,b] of [[lo,lo+.03],[hi-.03,hi]])sh.push({p:Q(a,b,I.d[n]+.0,I.d[0]),mat:'holz'});sh.push({p:Q(lo+.03,hi-.03,f0+.02,f0+.06),mat:'holz'})}}}
 for(const s of put.concat(sh))g.P(s.p,s.mat);
 // Beschriftung und Masse: Wand am nächsten zur Mitte
 const c=[(bx[0]+bx[2])/2,(bx[1]+bx[3])/2];let best=null;for(const w of walls){const I=C.infC.get(w.id),s=Math.max(0,Math.min(I.L,dot(sub(c,I.a),I.u))),dd=Math.abs(dot(sub(c,I.a),I.n));if(!best||dd<best.dd)best={w,I,s,dd}}
 if(best){const {w,I}=best;let s=best.s;const n=I.ly.length,pz=C.WT[w.type].putz||[.01,.01],ops=C.opsOf(w);for(const o of ops)if(Math.abs(s-o.t)<o.w/2+.05)s=s<o.t?o.t-o.w/2-.15:o.t+o.w/2+.15;
  const X=[C.pt(I,s,I.d[0]+pz[0]/2)],L=['Innenputz '+mm(pz[0])];I.ly.forEach((l,k)=>{X.push(C.pt(I,s,(I.d[k]+I.d[k+1])/2));L.push(matN(l[0])+' '+mm(l[1]))});if(I.ly.some(l=>l[0]==='daemm')){X.push(C.pt(I,s,I.d[n]-pz[1]/2));L.push('Aussenputz '+mm(pz[1]))}
  const k=X.map(p=>C.inPoly(p,R));if(k.some(Boolean))g.A(X.filter((_,i)=>k[i]),L.filter((_,i)=>k[i]));
  const sd=s+(s<I.L/2?-1:1)*0,pd=I.d.map(dd=>C.pt(I,sd,dd));const off=mul(I.u,-1),pr=pd.map(p=>p);const far=R.reduce((m2,q)=>Math.max(m2,dot(sub(q,C.pt(I,sd,0)),off)),0)+.06;g.dim.push({p:pr.map(p=>add(p,mul(off,far)))})}
 return clipG(g,R)}
function clipG(g,R){const o=B();o.lab=g.lab;o.dim=g.dim;o.kote=g.kote;o.txt=g.txt;o.clip=R;
 for(const s of g.sh){const p=clipPoly(s.p,R);if(p.length>=3&&Math.abs(C.polyArea(p))>1e-7)o.sh.push({...s,p,rect:0})}
 for(const l of g.ln){for(let i=0;i<l.p.length-1;i++){const q=clipSeg(l.p[i],l.p[i+1],R);if(q)o.ln.push({...l,p:q})}}return o}
function setMid(g){if(g.tpl)g.mid=0;return g}
function vorl(d){const v=d.vorlage||'auto';return v==='auto'?(d.auto||'modell'):v}
// mod:raster – Detail aus einem Schnitt immer mit seinem eigenen Schnitt rechnen (vorher galt der gerade aktive Schnitt)
const secOf=d=>d&&d.src&&d.src.startsWith('s:')?d.src.slice(2):null;
function inSec(id,fn){const M=C.M,o=M.secA;if(id)M.secA=id;try{return fn()}finally{M.secA=o}}
function geom(d){return inSec(secOf(d),()=>geom0(d))}
function detect(d){return inSec(secOf(d),()=>detect0(d))}
function geom0(d){const v=vorl(d);let g;if(TD[v]){g=TD[v].draw(parOf(d,v));g.tpl=v;g.mid=0}else if(d.src&&d.src.startsWith('l:'))g=geoPlan(d);else if(d.src)g=geoSec(d);else{g=TD.sockel.draw(parOf(d,'sockel'));g.tpl='sockel';g.mid=0}
 for(const a of d.add||[]){if(a.t==='txt')g.txt.push({p:a.p,t:a.s,user:1});if(a.t==='lin')g.ln.push({p:[a.a,a.b],w:.25,user:1})}return g}

/* ---------- Übergang erkennen ---------- */
function detect0(d){const ctx={};let key='modell';
 if(d.src&&d.src.startsWith('l:')){const lv=d.src.slice(2),R=regPoly(d);C.joints();for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==lv||o.kind!=='fenster')continue;const I=C.infC.get(w.id);
   for(const s of [o.t-o.w/2,o.t+o.w/2])if(C.inPoly(C.pt(I,s,0),R)){key='leibung';ctx.wt=w.type;ctx.lv=lv;ctx.op=o.id}}
  if(key==='modell'){const w=C.M.walls.find(w=>w.lv===lv&&C.WT[w.type].layers.some(l=>l[0]==='daemm'));if(w)ctx.wt=w.type;ctx.lv=lv}return{key,ctx}}
 const R=regPoly(d),bx=bboxP(R),zc=(bx[1]+bx[3])/2,ws=secWalls().filter(x=>x.ext&&Math.max(x.uIn,x.uOut)>bx[0]-.3&&Math.min(x.uIn,x.uOut)<bx[2]+.3);
 const cand=[];const RG=C.roofGeo();
 for(const x of ws){const lv=C.lvOf(x.w.lv),li=C.M.levels.indexOf(lv),z0=lv.z,base={wt:x.w.type,lv:lv.id};
  if(x.op&&x.op.kind==='fenster'){cand.push(['sturz',z0+x.op.sill+x.op.h,{...base,op:x.op.id}]);if(x.op.sill>.05)cand.push(['bruestung',z0+x.op.sill,{...base,op:x.op.id}])}
  if(li===0){cand.push(['sockel',z0-.1,base]);cand.push(['bodenplatte',z0-.9,base])}else cand.push(['decke',z0-FA-DB/2,base]);
  if(li===C.M.levels.length-1&&RG)cand.push([RG.typ==='flach'?'dachrand':'traufe',RG.zE,base])}
 let best=null;for(const c of cand){const dd=Math.abs(c[1]-zc);if(c[1]>bx[1]-.3&&c[1]<bx[3]+.3&&(!best||dd<best.dd))best={k:c[0],ctx:c[2],dd}}
 if(best){key=best.k;Object.assign(ctx,best.ctx)}else if(ws[0])Object.assign(ctx,{wt:ws[0].w.type,lv:ws[0].w.lv});
 const lvc=C.lvOf(ctx.lv);if(lvc){const r=C.M.rooms.find(r=>r.lv===lvc.id);if(r)ctx.belag=C.bwd(r)[0]}
 return{key,ctx}}

/* ---------- Zeichnen ---------- */
function fillD(m,flat){if(m==='kies')return flat?'#ddd':'url(#dk_kies)';if(m==='erde')return flat?'#efe7da':'url(#dk_erde)';if(m==='frame')return'#fff';if(m==='glas')return'#d6e8f5';if(m==='daemm')return'#fff';if(m==='putz')return'#e2e2e2';
 if(flat){const h=C.HATCH[m];return h?(h.m==='voll'?h.g:h.m==='kreuz'?'#dfe8df':h.m==='linie'?'#f1d7d4':'#fff'):'#ddd'}return C.fillOf(m)}
const SW={mauer:.5,beton:.5,daemm:.25,putz:.18,holz:.35,frame:.35,glas:.18,erde:0,kies:.13,ub:.25,andere:.25,ziegel:.25,luft:.18};
let UQ=0;
function drawG(g,{map,s,sc,flat,lab=true}){const k=s*sc/1000,T=mm=>mm*k,LW=mm=>Math.max(.4,mm*k).toFixed(2),f1=v=>v.toFixed(1),PS=p=>p.map(q=>map(q).map(f1).join(',')).join(' ');
 const u='q'+(UQ++);let o='',cl='';
 const axis=p=>p.every((q,i)=>{const r=p[(i+1)%p.length];return Math.abs(q[0]-r[0])<1e-6||Math.abs(q[1]-r[1])<1e-6});
 for(const sh of g.sh){const sw=sh.w??SW[sh.mat]??.25,ax=sh.mat!=='daemm'||axis(sh.p),fill=sh.fill||(ax?fillD(sh.mat,flat):flat?'#fff':C.fillOf('daemm'));o+=`<polygon points="${PS(sh.p)}" fill="${fill}"${sw?` stroke="#111" stroke-width="${LW(sw)}"`:' stroke="none"'} stroke-linejoin="miter"/>`;
  if(sh.mat==='daemm'&&!flat&&ax){const b=bboxP(sh.p),w=b[2]-b[0],h=b[3]-b[1];if(w<.004||h<.004)continue;const id=u+'z'+(cl.length);cl+=`<clipPath id="${id}"><polygon points="${PS(sh.p)}"/></clipPath>`;let d='';
   if(w<h){const st=Math.max(w*.5,.004);let i=0;for(let z=b[1];z<=b[3]+st;z+=st,i++){const q=map([i%2?b[2]:b[0],z]);d+=(i?'L':'M')+f1(q[0])+' '+f1(q[1])}}
   else{const st=Math.max(h*.5,.004);let i=0;for(let x=b[0];x<=b[2]+st;x+=st,i++){const q=map([x,i%2?b[3]:b[1]]);d+=(i?'L':'M')+f1(q[0])+' '+f1(q[1])}}
   o+=`<path clip-path="url(#${id})" d="${d}" fill="none" stroke="${C.HATCH.daemm.s}" stroke-width="${LW(.13)}"/>`}}
 for(const l of g.ln)o+=`<polyline points="${PS(l.p)}" fill="none" stroke="${l.user?'#0a50c8':'#111'}" stroke-width="${LW(l.w)}"${l.dash?` stroke-dasharray="${T(1.5)} ${T(1)}"`:''}/>`;
 if(g.clip)o+=`<polygon points="${PS(g.clip)}" fill="none" stroke="#666" stroke-width="${LW(.13)}" stroke-dasharray="${T(3)} ${T(1)} ${T(.5)} ${T(1)}"/>`;
 // Masse
 const fs=T(2.2);
 for(const dm of g.dim){const P=dm.p.map(map);if(P.length<2)continue;const v=nrm(sub(P[P.length-1],P[0]));if(!isFinite(v[0]))continue;const nn=[-v[1],v[0]],tk=T(1.2),el=T(1.6);
  o+=`<line x1="${f1(P[0][0])}" y1="${f1(P[0][1])}" x2="${f1(P[P.length-1][0])}" y2="${f1(P[P.length-1][1])}" stroke="#111" stroke-width="${LW(.13)}"/>`;
  for(const p of P){const a=add(p,mul(add(v,nn),tk*.7)),b=sub(p,mul(add(v,nn),tk*.7));o+=`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#111" stroke-width="${LW(.35)}"/><line x1="${f1(p[0]+nn[0]*el)}" y1="${f1(p[1]+nn[1]*el)}" x2="${f1(p[0]-nn[0]*el)}" y2="${f1(p[1]-nn[1]*el)}" stroke="#111" stroke-width="${LW(.13)}"/>`}
  let ang=Math.atan2(v[1],v[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;const up=[Math.sin(ang*Math.PI/180),-Math.cos(ang*Math.PI/180)];
  const W=dm.p;for(let i=1;i<P.length;i++){const dl=len(sub(W[i],W[i-1]));if(dl<1e-4)continue;const m=mul(add(P[i],P[i-1]),.5),q=add(m,mul(up,T(.9)));const tight=len(sub(P[i],P[i-1]))<fs*1.6,q2=tight?add(q,mul(up,fs*(i%2?0:1.1))):q;
   o+=`<text x="${f1(q2[0])}" y="${f1(q2[1])}" font-size="${f1(fs)}" font-family="${C.FONT}" text-anchor="middle" transform="rotate(${ang.toFixed(1)} ${f1(q2[0])} ${f1(q2[1])})">${C.fmD(dl)}</text>`}}
 for(const kt of g.kote){const c=map([kt.x,kt.z]),a=T(1.8);o+=`<path d="M${f1(c[0]-a)} ${f1(c[1]-a*1.4)}h${f1(2*a)}l${f1(-a)} ${f1(a*1.4)}z" fill="#111"/><line x1="${f1(c[0]-a*1.5)}" y1="${f1(c[1])}" x2="${f1(c[0]+a*6)}" y2="${f1(c[1])}" stroke="#111" stroke-width="${LW(.18)}"/><text x="${f1(c[0]+a*1.4)}" y="${f1(c[1]-a*.5)}" font-size="${f1(fs)}" font-family="${C.FONT}">${esc(kt.t)}</text>`}
 for(const t of g.txt){const c=map(t.p);o+=`<text x="${f1(c[0])}" y="${f1(c[1])}" font-size="${f1(t.c?T(4):fs)}" font-family="${C.FONT}" text-anchor="${t.c?'middle':t.a||'start'}"${t.c?' dominant-baseline="central"':''} fill="${t.user?'#0a50c8':'#111'}">${esc(t.t)}</text>`}
 // Beschriftung der Schichten: Hinweislinie mit Punkten an jeder Schicht, Text in Spalten links/rechts, ohne Überlappung
 if(lab&&g.lab.length){const all=g.sh.flatMap(x=>x.p.map(map)),bb=bboxP(all.length?all:[[0,0],[1,1]]),mid=g.mid!==undefined?map([g.mid,0])[0]:(bb[0]+bb[2])/2,lh=fs*1.25,gap=fs*.6;const cols={l:[],r:[]};
  for(const L of g.lab){if(!L.x.length)continue;const X=L.x.map(map),ax=X.reduce((s2,p)=>s2+p[0],0)/X.length;(ax<mid?cols.l:cols.r).push({X,t:L.t,y:Math.min(...X.map(p=>p[1]))})}
  for(const [side,arr] of Object.entries(cols)){arr.sort((a,b)=>a.y-b.y);let yb=-1e9;const cx=side==='l'?bb[0]-T(10):bb[2]+T(10);
   for(const L of arr){const h=L.t.length*lh;let y=Math.max(L.y-lh*.35,yb+gap);yb=y+h;L.ty=y}
   for(const L of arr){const X=L.X;if(X.length>1){const s0=X.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0]);o+=`<polyline points="${s0.map(p=>p.map(f1).join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="${LW(.13)}"/>`}
    for(const p of X)o+=`<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(Math.max(1,T(.45)))}" fill="#111"/>`;
    const a0=X.slice().sort((a,b)=>side==='l'?a[0]-b[0]:b[0]-a[0])[0],ty=L.ty+lh*.35,sx=side==='l'?cx+T(1.5):cx-T(1.5);
    o+=`<polyline points="${f1(a0[0])},${f1(a0[1])} ${f1(sx)},${f1(ty)} ${f1(cx)},${f1(ty)}" fill="none" stroke="#111" stroke-width="${LW(.13)}"/>`;
    L.t.forEach((t,i)=>{o+=`<text x="${f1(cx+(side==='l'?-T(1):T(1)))}" y="${f1(L.ty+lh*(i+.7))}" font-size="${f1(fs)}" font-family="${C.FONT}" text-anchor="${side==='l'?'end':'start'}">${esc(t)}</text>`})}}}
 return(cl?`<defs>${cl}</defs>`:'')+o}
function ownDefs(sc){const k=C.pv.s*sc/1000,a=Math.max(4,2.2*k),b=Math.max(3,3*k);
 return`<pattern id="dk_kies" patternUnits="userSpaceOnUse" width="${a}" height="${a}"><rect width="${a}" height="${a}" fill="#fff"/><circle cx="${a*.3}" cy="${a*.35}" r="${a*.16}" fill="none" stroke="#555" stroke-width=".6"/><circle cx="${a*.78}" cy="${a*.8}" r="${a*.12}" fill="none" stroke="#555" stroke-width=".6"/></pattern>`+
 `<pattern id="dk_erde" patternUnits="userSpaceOnUse" width="${b}" height="${b}" patternTransform="rotate(45)"><rect width="${b}" height="${b}" fill="#f4efe6"/><line x1="0" y1="0" x2="0" y2="${b}" stroke="#8a6d45" stroke-width=".7"/></pattern>`}
const gBox=g=>bboxP(g.sh.flatMap(x=>x.p).concat(g.clip||[]).concat(g.sh.length?[]:[[0,0],[1,1]]));
function fitTo(bb,ex=2.5,eh=.7){const Wd=C.svg.clientWidth||800,Hd=C.svg.clientHeight||600;C.pv.cx=(bb[0]+bb[2])/2;C.pv.cy=(bb[1]+bb[3])/2-eh*.25;C.pv.s=Math.min(Wd/((bb[2]-bb[0])+ex),Hd/((bb[3]-bb[1])+eh))*.96}// Beschriftung braucht links/rechts je ca. 60 mm Papier = 1.2 m bei 1:20

/* ---------- Ansicht «det» ---------- */
const detName=d=>d.name||(TD[vorl(d)]?TD[vorl(d)].n:'Ausschnitt '+(d.src&&d.src.startsWith('l:')?'Grundriss '+((C.lvOf(d.src.slice(2))||{}).name||''):'Schnitt A–A'));
function sheetOf(v){for(const S of C.sheets())if(S.vps.some(q=>q.v===v))return S;return null}
XV.det={sc:20,
 title:a=>{const d=detOf(a);return d?'Detail '+d.nr+' '+detName(d):'Detail'},
 hdr:()=>{const d=detOf(CUR);return d?'Detail '+d.nr:'Detail'},
 list:()=>dets().map(d=>['det:'+d.id,'Detail '+d.nr+' '+detName(d)]).concat(abws().map(a=>['abw:'+a.id,XV.abw.title(a.id)])),
 prep:a=>{VPK=a;const d=detOf(a);if(d){const b=gBox(geom(d));C.pv.cx=(b[0]+b[2])/2;C.pv.cy=(b[1]+b[3])/2}},
 open:a=>openDet(a),
 render(){queueMicrotask(bar);const own=!VPK,id=VPK||CUR;VPK=null;const d=detOf(id),sv=C.svg,Wd=sv.clientWidth,Hd=sv.clientHeight,s0=C.scale;if(own)C.scale=d&&d.sc||20;
  try{let o=`<rect width="${Wd}" height="${Hd}" fill="#fff"/>`;if(!d){sv.innerHTML=o+`<text x="${Wd/2}" y="${Hd/2}" text-anchor="middle" font-size="15" fill="#555" font-family="${C.FONT}">Kein Detail: im Grundriss Werkzeug «Detail» oder im Schnitt «Detail aufziehen».</text>`;return}
   const g=geom(d);o+=`<defs>${C.patDefs()}${ownDefs(C.scale)}</defs>`+drawG(g,{map:C.W2S,s:C.pv.s,sc:C.scale});
   const bb=gBox(g),t=C.W2S([(bb[0]+bb[2])/2,bb[1]]);o+=`<text class="hint" x="${t[0].toFixed(1)}" y="${(t[1]+C.T(14)).toFixed(1)}" text-anchor="middle" font-size="16" font-weight="600" font-family="${C.FONT}">Detail ${d.nr} · ${esc(detName(d))} · 1:${C.scale}</text>`;
   if(ADD&&ADD.p0){const q=C.W2S(ADD.p0);o+=`<circle class="hint" cx="${q[0]}" cy="${q[1]}" r="4" fill="#0a84ff"/>`}
   sv.innerHTML=o;$('#plbl').textContent='Detail '+d.nr+' · '+detName(d)+' · 1:'+C.scale}finally{if(own)C.scale=s0}}};
function openDet(id){const d=detOf(id);if(!d)return;CUR=id;ADD=null;setView('det');fitTo(gBox(geom(d)));C.renderPlan();C.renderProps();C.pbUI()}

/* ---------- Detailbibliothek ---------- */
XV.dbib={title:()=>'Detailbibliothek',hdr:()=>'Detailbibliothek',prep:()=>{},open:()=>{setView('dbib')},
 render(){queueMicrotask(bar);const sv=C.svg,Wd=sv.clientWidth,Hd=sv.clientHeight;let o=`<rect width="${Wd}" height="${Hd}" fill="#f4f6f8"/>`;const n=TDK.length,cols=Math.max(2,Math.floor(Wd/260)),cw=Wd/cols,ch=Math.min(300,(Hd-40)/Math.ceil(n/cols));
  o+=`<text x="16" y="24" font-size="15" font-weight="700" font-family="${C.FONT}">Typdetails des Büros · anklicken = neues Detail</text>`;
  TDK.forEach((key,i)=>{const T=TD[key],g=T.draw(parOf(null,key)),bb=gBox(g),x0=(i%cols)*cw+8,y0=36+Math.floor(i/cols)*ch+4,w=cw-16,h=ch-12,sc=Math.min((w-20)/(bb[2]-bb[0]),(h-46)/(bb[3]-bb[1]));
   const map=p=>[x0+10+(p[0]-bb[0])*sc,y0+10+(bb[3]-p[1])*sc];
   o+=`<g data-tdk="${key}" style="cursor:pointer"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="6" fill="#fff" stroke="#c9d3de"/>${drawG(g,{map,s:sc,sc:12,flat:1,lab:false})}<text x="${x0+10}" y="${y0+h-22}" font-size="12.5" font-weight="700" font-family="${C.FONT}">${esc(T.n)}</text><text x="${x0+10}" y="${y0+h-8}" font-size="11" fill="#666" font-family="${C.FONT}">${esc(KAT[T.k])} · ${(ARCH[T.k]||[]).length} Archivdetails</text></g>`});
  sv.innerHTML=o;$('#plbl').textContent='Detailbibliothek · '+TDK.length+' Typdetails · '+ARCHN+' Details im Archiv'}};
function bibProps(){return`<p class="ttl">Detailbibliothek</p><p class="sub">${TDK.length} parametrische Typdetails, ${ARCHN} Details aus alten Werkplänen (Archiv, Vorschaubilder im Ordner cad/detailbibliothek).</p>`+
 Object.entries(KAT).map(([k,n])=>{const t=TDK.filter(x=>TD[x].k===k);return`<details style="margin:4px 0"><summary style="cursor:pointer;font-size:12.5px"><b>${esc(n)}</b> <span class="sub">(${(ARCH[k]||[]).length})</span></summary>`+
  t.map(x=>`<div class="btns"><button class="ib" data-da="neu:${x}">Typdetail «${esc(TD[x].n)}»</button></div>`).join('')+`<ul style="margin:2px 0 6px 16px;padding:0;font-size:11.5px;color:#555">${(ARCH[k]||[]).map(a=>`<li>${esc(a)}</li>`).join('')}</ul></details>`}).join('')}

/* ---------- Wandabwicklung ---------- */
const APP={wc:{n:'WC',b:.36,z0:0,z1:.40},lav:{n:'Lavabo',b:.60,z0:.70,z1:.85},spiegel:{n:'Spiegel',b:.60,z0:1.10,z1:1.80},du:{n:'Dusche',b:.90,z0:0,z1:2.00},wanne:{n:'Badewanne',b:1.70,z0:0,z1:.55},ub:{n:'Unterbau Küche',b:2.4,z0:0,z1:.90},ob:{n:'Oberschrank',b:2.4,z0:1.50,z1:2.20},hoch:{n:'Hochschrank',b:.60,z0:0,z1:2.10}};
function abwWalls(a){const r=C.M.rooms.find(x=>x.id===a.room);if(!r)return null;const lv=C.lvOf(r.lv);let P=r.poly.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length,Hh=lv.h-FA-DB,ord=[0];for(let i=n-1;i>0;i--)ord.push(i);C.joints();
 const ws=ord.map((i,j)=>{const A=P[i],Bp=P[(i+1)%n],dir=nrm(sub(A,Bp)),L=len(sub(A,Bp)),out=[dir[1],-dir[0]],ops=[];// Blick von innen: links B, rechts A
  for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==r.lv)continue;const I=C.infC.get(w.id),c=C.pt(I,o.t,0);if(Math.abs(dot(I.u,dir))<.95)continue;if(Math.abs(cr(dir,sub(c,Bp)))>I.T/2+.08)continue;const x=dot(sub(c,Bp),dir);if(x<-.1||x>L+.1)continue;
   const ni=o.art==='nische';if(ni&&C.nische&&dot(I.n,out)*C.nische.rein(I,o.seite||'i')>0)continue;// mod:nische nur auf ihrer Seite, ab ihrer Brüstung
   const z0=o.kind==='fenster'||ni?o.sill||0:0;ops.push({x0:Math.max(0,x-o.w/2),x1:Math.min(L,x+o.w/2),z0,z1:z0+o.h,kind:ni?'nische':o.kind})}
  // mod:wandhoehe über einer Brüstung ist die Wand offen
  for(const w of C.M.walls){if(w.lv!==r.lv||!C.wandTief(w))continue;const I=C.infC.get(w.id);if(Math.abs(dot(I.u,dir))<.95||Math.abs(cr(dir,sub(C.pt(I,I.L/2,0),Bp)))>I.T/2+.08)continue;const q=[I.a,I.b].map(p=>dot(sub(p,Bp),dir)),x0=Math.max(0,Math.min(...q)),x1=Math.min(L,Math.max(...q));if(x1-x0>.05)ops.push({x0,x1,z0:w.h,z1:Hh,kind:'offen'})}
  const nOut=[-out[0],-out[1]],hi=Math.abs(nOut[0])>Math.abs(nOut[1])?(nOut[0]>0?'Ost':'West'):(nOut[1]>0?'Nord':'Süd');
  return{L,ops,name:'Wand '+String.fromCharCode(65+j)+' ('+hi+')'}});return{r,lv,H:Hh,ws}}
function abwAuto(a){const W=abwWalls(a);if(!W)return[];const kue=W.r.nutz==='Kochen',sc=W.ws.map((w,i)=>({i,s:w.L-(w.ops.some(o=>o.kind==='tuer')?9:0)-w.ops.length*.5})).sort((x,y)=>y.s-x.s),A=[];
 if(kue){const w=sc[0].i,L=W.ws[w].L;A.push({typ:'ub',w,x:0,b:L},{typ:'ob',w,x:0,b:L});return A}
 const w0=sc[0].i,L0=W.ws[w0].L;A.push({typ:'lav',w:w0,x:Math.max(0,L0/2-.3)},{typ:'spiegel',w:w0,x:Math.max(0,L0/2-.3)});
 if(sc[1]){const w1=sc[1].i;A.push({typ:'wc',w:w1,x:Math.min(.25,W.ws[w1].L-.4)})}if(sc[2]&&sc[2].s>0)A.push({typ:'du',w:sc[2].i,x:0});return A}
function geoAbw(a){const W=abwWalls(a),g=B();if(!W)return g;const gap=.9,pu=a.pu??(W.r.nutz==='Kochen'?.9:0),po=a.po??(W.r.nutz==='Kochen'?1.5:2.0),rb=a.rb||.3,rh=a.rh||.6;let X=0;
 W.ws.forEach((w,i)=>{const L=w.L,Hh=W.H;g.R(X,0,X+L,Hh,'frame',{w:.35});
  if(po>pu&&!(W.r.pl&&W.r.pl.length)/* mod:mengen eigene Plattenflächen */){g.R(X,pu,X+L,Math.min(po,Hh),'frame',{fill:'#e3eef6',w:.13});for(let x=X+rb;x<X+L-1e-3;x+=rb)g.L([[x,pu],[x,Math.min(po,Hh)]],.1);for(let z=pu+rh;z<Math.min(po,Hh)-1e-3;z+=rh)g.L([[X,z],[X+L,z]],.1)}
  for(const o of w.ops){g.R(X+o.x0,o.z0,X+o.x1,Math.min(o.z1,Hh),'frame',{w:.35});const f=.05;g.R(X+o.x0+f,o.z0+(o.kind==='tuer'?0:f),X+o.x1-f,Math.min(o.z1,Hh)-f,'frame',{fill:o.kind==='offen'?'#fff':o.kind==='nische'?'#f4f4f4':o.kind==='fenster'?'#e3eef7':'#f3ead9',w:.13})}
  for(const p of (a.app||[]).filter(q=>q.w===i)){const T=APP[p.typ];if(!T)continue;const b=p.b||T.b,x0=X+Math.max(0,Math.min(L-b,p.x||0));g.R(x0,T.z0,x0+b,T.z1,'frame',{fill:'#fff',w:.25});g.txt.push({p:[x0+b/2,(T.z0+T.z1)/2-.04],t:T.n,a:'middle'})}
  const xs=[0,L,...w.ops.flatMap(o=>[o.x0,o.x1])].map(v=>+v.toFixed(3)),ux=[...new Set(xs)].sort((p,q)=>p-q);g.DH(ux.map(v=>X+v),-.3);
  const zs=[0,Hh,...(po>pu?[pu,Math.min(po,Hh)]:[]),...w.ops.filter(o=>o.kind==='fenster').flatMap(o=>[o.z0,o.z1])].filter(z=>z<=Hh+1e-6).map(v=>+v.toFixed(3));g.DV([...new Set(zs)].sort((p,q)=>p-q),X+L+.3);
  g.txt.push({p:[X,-.75],t:w.name+'  ·  '+C.fm(L)+' m'});X+=L+gap});
 for(const f of H.abwGeo)f(g,W,a,gap);// mod:mengen
 g.txt.push({p:[0,W.H+.25],t:W.r.name+' '+C.roomNr(W.r)+' · '+(C.lvOf(W.r.lv)||{}).name+(W.r.pl&&W.r.pl.length?''/* mod:mengen */:' · Platten '+cmT(rb)+'/'+cmT(rh)+(po>pu?' von '+C.kote(pu).replace('+','+')+' bis '+C.kote(po):' –'))+' · lichte Höhe '+C.fm(W.H)+' m'});return g}
const cmT=x=>String(Math.round(x*100));
XV.abw={sc:50,title:a=>{const x=abwOf(a),r=x&&C.M.rooms.find(q=>q.id===x.room);return'Abwicklung '+(r?r.name:'')},hdr:()=>XV.abw.title(CURA),list:()=>[],
 prep:a=>{VPA=a;const x=abwOf(a);if(x){const b=gBox(geoAbw(x));C.pv.cx=(b[0]+b[2])/2;C.pv.cy=(b[1]+b[3])/2}},open:a=>openAbw(a),
 render(){queueMicrotask(bar);const own=!VPA,id=VPA||CURA;VPA=null;const a=abwOf(id),sv=C.svg,Wd=sv.clientWidth,Hd=sv.clientHeight,s0=C.scale;if(own)C.scale=50;
  try{let o=`<rect width="${Wd}" height="${Hd}" fill="#fff"/>`;if(!a){sv.innerHTML=o;return}const g=geoAbw(a);o+=drawG(g,{map:C.W2S,s:C.pv.s,sc:C.scale,lab:false});sv.innerHTML=o;$('#plbl').textContent=XV.abw.title(id)+' · 1:'+C.scale}finally{if(own)C.scale=s0}}};
function openAbw(id){const a=abwOf(id);if(!a)return;CURA=id;setView('abw');const b=gBox(geoAbw(a));b[1]-=1;fitTo(b,.8,.5);C.renderPlan();C.renderProps();C.pbUI()}
function newAbw(r){const a={id:'A'+(abws().reduce((m,x)=>Math.max(m,+x.id.slice(1)||0),0)+1),room:r.id,app:[]};a.app=abwAuto(a);abws().push(a);C.commit();openAbw(a.id);C.say('Wandabwicklung '+r.name+': alle Wände von innen, mit Öffnungen, Platten und Apparaten. Rechts anpassen, «Auf Blatt setzen» für den Plan.')}

/* ---------- Detail anlegen ---------- */
function newDet(src,form,a,b,tpl){const n=dets().reduce((m,x)=>Math.max(m,x.nr),0)+1,d={id:'D'+n+'_'+Date.now().toString(36).slice(-3),nr:n,src,form,a,b,vorlage:'auto',par:{},add:[]};
 if(src){const r=detect(d);d.auto=r.key;d.ctx=r.ctx;d.vorlage='modell'/* mod:raster: genau die markierte Stelle zeigen, Typdetail nur auf Wunsch */}else{d.auto=tpl;d.ctx={}}dets().push(d);C.commit();openDet(d.id);
 C.say('Detail '+n+' angelegt'+(!src&&TD[d.auto]?': Typdetail «'+TD[d.auto].n+'» mit den Massen aus dem Modell.':': Ausschnitt genau der markierten Stelle aus dem Modell 1:20 mit Putz.'+(TD[d.auto]?' Passendes Typdetail «'+TD[d.auto].n+'» rechts wählbar.':''))+' «Auf Blatt setzen» legt es aufs Planblatt.')}
function toSheet(v){let S=C.shCur();if(!S){S=C.newSheet('A3');S.name='Details'}const s0=C.scale;C.vpAdd(v);C.scale=s0;C.renderPlan();C.pbUI();return S}

/* ---------- Detailverweise im Grundriss / Schnitt ---------- */
function refSvg(d,map){const R=regPoly(d),T=C.T,sw=C.lw,P=R.map(map),f1=v=>v.toFixed(1);let o=`<polygon points="${P.map(p=>p.map(f1).join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="${sw(.25)}" stroke-dasharray="${T(2.5)} ${T(1)}"/>`;
 const bb=bboxP(P),r=Math.max(9,T(4.5)),c=[bb[2]+r*.9,bb[1]-r*.9],S=sheetOf('det:'+d.id),hr=S?((C.pkGet().projnr||'plan')+'_'+(S.nr+'_'+S.name).replace(/\s+/g,'_')+'.svg'):'#detail-'+d.nr,fs=r*.72;
 o+=`<line x1="${f1(bb[2])}" y1="${f1(bb[1])}" x2="${f1(c[0]-r*.7)}" y2="${f1(c[1]+r*.7)}" stroke="#111" stroke-width="${sw(.18)}"/>`;
 o+=`<a href="${esc(hr)}" data-detlink="1"><g data-detref="${d.id}" style="cursor:pointer"><title>Detail ${d.nr}${S?' auf Plan '+esc(S.nr):''}</title><circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="#fff" stroke="#111" stroke-width="${sw(.35)}"/><line x1="${f1(c[0]-r)}" y1="${f1(c[1])}" x2="${f1(c[0]+r)}" y2="${f1(c[1])}" stroke="#111" stroke-width="${sw(.18)}"/>`+
  `<text x="${f1(c[0])}" y="${f1(c[1]-r*.18)}" font-size="${f1(fs)}" font-weight="700" text-anchor="middle" font-family="${C.FONT}">${d.nr}</text><text x="${f1(c[0])}" y="${f1(c[1]+r*.7)}" font-size="${f1(fs*.8)}" text-anchor="middle" font-family="${C.FONT}">${S?esc(S.nr):'–'}</text></g></a>`;return o}
function prevSvg(){if(!DR||!DR.b)return'';const d={form:FORM,a:DR.a,b:DR.b},P=regPoly(d).map(C.W2S);return`<polygon class="hint" points="${P.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="rgba(10,132,255,.08)" stroke="#0a84ff" stroke-width="1.5" stroke-dasharray="6 3"/>`}
H.planDraw.push(lv=>{queueMicrotask(bar);let o='';for(const d of dets())if(d.src==='l:'+lv)o+=refSvg(d,C.W2S);return o+prevSvg()});
H.elevDraw.push(D=>{queueMicrotask(bar);if(!D.E.cut)return'';let o=aufbauSvg(D);for(const d of dets())if(d.src==='s:'+C.secGet().id/* mod:raster */)o+=refSvg(d,C.W2S);return o+prevSvg()});

/* ---------- Aufbauten im Schnitt automatisch beschriften ---------- */
// mod:raster – gleiche Aufbauten über mehrere Geschosse nur einmal beschriften («EG bis OG: …»), nur auf einer Seite,
// Abweichungen separat; Texte weichen einander, Türen/Fenstern und Koten aus (verschieben, Hinweislinie folgt).
// Schichtname ohne angehängte Stärke («Wärmedämmung 16» + 160 mm → «Wärmedämmung 160»)
const lyN=(n,t)=>{const m=String(n).match(/^(.*\D)\s+(\d+(?:[.,]\d+)?)\s*(cm)?$/);if(m&&Math.abs(parseFloat(m[2].replace(',','.'))-t*100)<.06)return m[1].trim();return n};
// Zeilen der Bodenbeschriftung eines Raums (auch für die Kürzel der Mengen, mod/mengen): Bodenaufbau, Platte/Decke, darunter
/* mod:unterbau Teil ohne Keller (gr): Bodenplatte mit Unterbau statt Geschossdecke; unter jeder Bodenplatte Kies und Magerbeton (Christian 25.12.2026) */
function bodenZeilen(r,li,gr){const lv=C.M.levels[li],L=[];for(const [m,t,n] of FAU(lv))L.push((BEL(n)?C.bwd(r)[0]:lyN(n,t))+' '+mm(t));
 let FL=C.typen?C.typen.floor(li):[[li===0?'Bodenplatte Beton':'Betondecke',li===0?.25:DB]];const UB=C.unterbau,pu=UB?UB.par():null;
 if(gr)FL=[['Bodenplatte Beton',(C.M.bp&&+C.M.bp.d)||.25],['XPS (nach Energienachweis)',pu.xps]];if(pu&&(li===0||gr))FL=FL.concat([['Kies',pu.kies],['Magerbeton',pu.mb]]);
 for(const [n,t] of FL)if(t>1e-4)L.push(lyN(n,t)+' '+mm(t));if(li>0&&!gr&&FL.length<2)L.push('Weissputz 10');return{L,FL}}
C.bodenZeilen=bodenZeilen;
function aufbauSvg(D){if(C.M.aufLab===false||C.scale>100)return'';const W=C.W2S,T=C.T,fs=Math.max(8,T(2)),lh=fs*1.2,f1=v=>v.toFixed(1),lw=C.lw(.13),E=D.E,U=q=>dot(sub(q,E.O),E.u),Dp=q=>dot(sub(q,E.O),E.v);let o='';
 const occ=[],soft=[],ov=(b,A)=>A.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]);
 for(const it of D.items)if((it.t==='d'||it.t==='w')&&it.u0!==undefined){const a=W([it.u0,it.z1]),b=W([it.u1,it.z0]);soft.push([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])])}
 // mod:grundlagen Treppen samt Raum darunter freihalten (dort steht «Treppenverhältnis», Christian 21.12.2026: Texte übereinander)
 for(const it of D.items)if(it.t==='s'&&it.pts&&it.pts.length){const us=it.pts.map(q=>q[0]),zs=it.pts.map(q=>q[1]),lv=C.M.levels.filter(l=>l.z<=Math.min(...zs)+.3).pop(),z0=lv?lv.z:Math.min(...zs);const a=W([Math.min(...us)-.3,Math.max(...zs)]),b=W([Math.max(...us)+.3,z0]);occ.push([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])])}
 for(const c of D.cuts)if(!c.poly&&c.z1-c.z0>1&&c.u1-c.u0<1){const a=W([c.u0,c.z1]),b=W([c.u1,c.z0]);soft.push([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])])}// Wände im Schnitt
 const lvS=l=>String(l.id).length<=5?l.id:l.name,rng=ls=>ls.length===1?lvS(ls[0]):lvS(ls[0])+' bis '+lvS(ls[ls.length-1]);
 const blk=(X,L,tx,ty,anc,head,zr,kz,ed)=>{const P=X.map(W),all=kz&&C.aufTab&&C.aufTab()?[kz]/* mod:mengen nur Kürzel */:head?[head,...L]:L,n=all.length,w=Math.max(...all.map(t=>t.length))*fs*.56+T(2.4),q0=W([tx,ty]);let q=q0;
  // freie Stelle suchen: zuerst frei von Texten und Öffnungen, dann nur von Texten; senkrecht im Geschoss, dann seitlich
  const box=c=>[anc==='end'?c[0]-w:c[0],c[1]-(n-1)*lh-lh*.5,anc==='end'?c[0]:c[0]+w,c[1]+lh*.85],lim=zr?[W([0,zr[1]])[1]+(n-1)*lh+lh*.5,W([0,zr[0]])[1]-lh*.85]:null,C2=[];
  for(const dx of [0,1,2,3].map(k=>(anc==='end'?-k:k)*T(12)))for(let k=0;k<16;k++){const dy=(k%2?1:-1)*Math.ceil(k/2)*lh,c=[q0[0]+dx,q0[1]+dy];if(lim&&(c[1]<lim[0]||c[1]>lim[1])&&k)continue;C2.push(c)}
  q=C2.find(c=>!ov(box(c),occ)&&!ov(box(c),soft))||C2.find(c=>!ov(box(c),occ))||q0;occ.push(box(q));
  let s=`<polyline points="${P.map(p=>p.map(f1).join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="${lw}"/>`+P.map(p=>`<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(Math.max(1.2,T(.4)))}" fill="#111"/>`).join('');
  const a=P[0];s+=`<polyline points="${f1(a[0])},${f1(a[1])} ${f1(q[0])},${f1(q[1]+lh*.3)} ${f1(q[0]+(anc==='end'?-T(2):T(2)))},${f1(q[1]+lh*.3)}" fill="none" stroke="#111" stroke-width="${lw}"/>`;
  all.forEach((t,i)=>{s+=`<text x="${f1(q[0]+(anc==='end'?-T(2.4):T(2.4)))}" y="${f1(q[1]-(n-1-i)*lh+lh*.6)}" font-size="${f1(fs)}" font-family="${C.FONT}" text-anchor="${anc}"${head&&!i?' font-weight="700"':''} stroke="#fff" stroke-width="${f1(fs*.25)}" paint-order="stroke">${esc(t)}</text>`});return`<g data-aufbau="1"${head?` data-aufgilt="${esc(head)}"`:''}${ed&&!C.PRINTING?` data-aufed="${esc(ed)}" pointer-events="visiblePainted" style="cursor:text"`:' pointer-events="none"'}>${s}</g>`};/* mod:aufbautext Text anklicken = Zeilen eintippen */
 const runs=lis=>{const R=[];for(const i of [...new Set(lis)].sort((a,b)=>a-b)){const r=R[R.length-1];if(r&&r[r.length-1]===i-1)r.push(i);else R.push([i])}return R};
 const LV=C.M.levels;
 // Aussenwände: gleicher Wandtyp über zusammenhängende Geschosse = eine Beschriftung, auf der Seite mit mehr Platz
 const ws=secWalls().filter(x=>x.ext),byT=new Map();
 for(const x of ws){const li=LV.indexOf(C.lvOf(x.w.lv));if(li<0)continue;if(!byT.has(x.w.type))byT.set(x.w.type,[]);byT.get(x.w.type).push({...x,li})}
 const space=x=>{const sg=Math.sign(x.uOut-x.uIn);let d=1e9;for(const y of ws){if(y===x||y.w.lv!==x.w.lv)continue;for(const u of [y.uIn,y.uOut]){const dd=(x.uIn-u)*sg;if(dd>.01)d=Math.min(d,dd)}}return d};
 for(const [type,arr] of byT)for(const run of runs(arr.map(x=>x.li))){const mid=run[Math.floor((run.length-1)/2)],cand=arr.filter(x=>x.li===mid).sort((a,b)=>space(b)-space(a)),x=cand[0];if(!x)continue;
  const lv=LV[mid],wt=C.WT[x.w.type],pz=wt.putz||[.01,.01],sg=Math.sign(x.uOut-x.uIn);const hb=7*lh/C.pv.s,zUK=lv.z+lv.h-FA-DB-(C.typen?C.typen.tiefe(lv):0)/* mod:typen unter Schichtex/Untersicht */;let zc=zUK-.12-hb/2;if(x.op){const o2=x.op,h0=lv.z+o2.sill,h1=h0+o2.h;if(zc>h0-.05&&zc<h1+.05)zc=h1<zUK-.12?(h1+zUK)/2:Math.max(lv.z+.2,h0/2+lv.z/2)}
  const X=[],L=[];let u=x.uIn-sg*pz[0];if(pz[0]>1e-4){X.push([u+sg*pz[0]/2,zc]);L.push('Innenputz '+mm(pz[0]))}u=x.uIn;for(const [m,t,n] of wt.layers){if(!(t>1e-4))continue;X.push([u+sg*t/2,zc]);L.push(lyN(n||matN(m),t)+' '+mm(t));u+=sg*t}/* mod:typen; mod:grundlagen keine 0-mm-Schicht, Stärke nicht doppelt */if(pz[1]>1e-4){X.push([u+sg*pz[1]/2,zc]);L.push('Aussenputz '+mm(pz[1]))}
  L.reverse();const ux=x.uIn-sg*.45;o+=blk(X,L,ux,zc-(L.length*lh)/C.pv.s*.5,sg>0?'end':'start','Aussenwand '+rng(run.map(i=>LV[i]))+':',[lv.z+.05,zUK-.05],C.aufKz&&C.aufKz('W:'+type))}
 // Böden: gleicher Aufbau über zusammenhängende Geschosse = eine Beschriftung im breitesten Raum
 const fl=new Map();
 LV.forEach((lv,li)=>{for(const r of C.M.rooms.filter(r=>r.lv===lv.id&&!/loggia|balkon|terrasse|sitzplatz|laube|veranda/i.test(r.name||''))){/* Aussenraum: Aufbau der Terrasse beschriftet sich selbst (22.12.2026) */const iv=ivCut(r.poly,U,Dp);if(!iv||iv[1]-iv[0]<1.4||r.name==='Lift'/* mod:lift Schacht hat keinen Boden */)continue;const L=[];
  const UB=C.unterbau,um=(iv[0]+iv[1])/2,gr=!!(UB&&li>0&&UB.grundIv(li,U,Dp,P=>ivCut(P,U,Dp)).some(g=>um>g[0]&&um<g[1]));
  const BZ=bodenZeilen(r,li,gr),FL=BZ.FL;L.push(...BZ.L);
  const k=(gr?'G|':'')+L.join('|');if(!fl.has(k))fl.set(k,{L,at:[],FL,gr});fl.get(k).at.push({li,lv,iv})}});
 for(const {L,at,FL:FL0,gr} of fl.values())for(const run of runs(at.map(a=>a.li))){const mid=run[Math.floor((run.length-1)/2)],c=at.filter(a=>a.li===mid).sort((a,b)=>(b.iv[1]-b.iv[0])-(a.iv[1]-a.iv[0]))[0];if(!c)continue;
  const lv=c.lv,zB=lv.z-FA-.05,da=u=>D.cuts.some(q=>q.mat==='beton'&&q.u0<u-.05&&q.u1>u+.05&&q.z0<zB&&q.z1>zB),um=(c.iv[0]+c.iv[1])/2-.2,/* mod:treppebau nicht ins Treppenloch zeigen */u0=da(um)?um:[...Array(80)].map((_,i)=>um+(i%2?-1:1)*Math.ceil(i/2)*.1).find(u=>u>c.iv[0]+.2&&u<c.iv[1]-.2&&da(u))??um,u=C.lift?C.lift.neben(D,lv,u0,c.iv):u0/* mod:lift nicht in den Liftschacht zeigen */,X=[];let z=lv.z;for(const [,t] of FAU(lv)){X.push([u,z-t/2]);z-=t}const FL=FL0||(C.typen?C.typen.floor(mid):[[0,mid===0?.25:DB]]);for(const [,t] of FL){if(!(t>1e-4))continue;X.push([u,z-t/2]);z-=t}if(mid>0&&!gr&&FL.length<2)X.push([u,z-.005]);/* mod:typen */
  o+=blk(X,L,u+.25,lv.z+.3,'start','Boden '+rng(run.map(i=>LV[i]))+(gr?' ohne Keller':'')+':',[lv.z+.05,lv.z+lv.h-FA-DB-.05],C.aufKz&&C.aufKz('B:'+L.join('|')),gr?'':'B:'+mid)}
 // Dach
 const RG=D.RG;if(RG&&RG.typ==='sattel'){const rp=D.cuts.filter(c=>c.poly);if(rp.length){const zs=rp.flatMap(c=>c.poly.map(p=>p[0])),u0=Math.min(...zs),u1=Math.max(...zs),u=u0+(u1-u0)*.3,X=[],cs=Math.cos(RG.a);
   for(const c of rp){const hits=[];const P=c.poly;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if((a[0]-u)*(b[0]-u)<0){const t=(u-a[0])/(b[0]-a[0]);hits.push(a[1]+(b[1]-a[1])*t)}}if(hits.length>=2){const z0=Math.min(...hits),z1=Math.max(...hits);X.push([u,(z0+z1)/2,(z1-z0)*cs,c.mat,c.nm/* mod:schnitt50 */])}}
   X.sort((a,b)=>b[1]-a[1]);const nm={ziegel:'Ziegel/Lattung',luft:'Konterlattung',holz:'Unterdach',daemm:'Sparren/Dämmung',andere:'Lattung/Gips'};const XX=X.filter(q=>q[4]||nm[q[3]]);
   if(XX.length){o+=blk(XX.map(q=>[q[0],q[1]]),XX.map(q=>(q[4]||nm[q[3]])+' '+mm(q[2])),u+.4,XX[XX.length-1][1]-.35,'start','Dach:',null,C.aufKz&&C.aufKz('DA'))}}}
 return o}

/* ---------- Bedienung: Projektbrowser, Werkzeug, Maus ---------- */
H.pb.push(({li,g,vm})=>g('dt','Details',dets().map(d=>li('det:'+d.id,'Detail '+d.nr+' '+detName(d),vm==='det'&&CUR===d.id)).join('')+abws().map(a=>li('abw:'+a.id,XV.abw.title(a.id),vm==='abw'&&CURA===a.id)).join('')+
 li('dt+:','+ Detail aufziehen',false)+li('abw+:','+ Wandabwicklung',false)+li('dbib:','Detailbibliothek',vm==='dbib')));
H.pbClick.push((k,v)=>{if(k==='det'){openDet(v);return true}if(k==='abw'){openAbw(v);return true}if(k==='dbib'){setView('dbib');C.renderProps();return true}
 if(k==='dt+'){if(C.viewMode==='schnitt'){ZIEH=true;bar();C.say('Rechteck um den Übergang im Schnitt ziehen (Kreis: oben «Detail Kreis»).')}else{if(C.viewMode!=='plan')setView('plan');C.setTool('detail');C.say('Rechteck um die Stelle im Grundriss ziehen. Für Details am Sockel, Sturz oder Dach: im Schnitt «Detail aufziehen».')}return true}
 if(k==='abw+'){const r=C.sel&&C.M.rooms.find(x=>x.id===C.sel);if(r){newAbw(r);return true}PICK=true;if(C.viewMode!=='plan')setView('plan');C.say('Raum im Grundriss anklicken (z.B. Bad oder Küche).');return true}});
C.TOOLS.push(['detail','Detail','D','<rect x="3" y="3" width="11" height="11" stroke-dasharray="2 2"/><circle cx="17" cy="17" r="4.5"/><path d="M12.5 12.5l1.5 1.5"/>']);
H.toolOpt.push(t=>t==='detail'?`<h4>Detailausschnitt 1:20</h4><div class="seg"><button data-dform="rect" class="${FORM==='rect'?'on':''}">Rechteck</button><button data-dform="kreis" class="${FORM==='kreis'?'on':''}">Kreis</button></div><p class="sub">Über die Stelle ziehen. Im Schnitt: links «+ Detail aufziehen».</p>`:'');
$('#topt').addEventListener('click',e=>{const b=e.target.closest('[data-dform]');if(b){FORM=b.dataset.dform;C.toolOpt()}});
// Leiste im Schnitt
function bar(){let b=$('#detbar');if(!b){b=document.createElement('div');b.id='detbar';b.style.cssText='position:absolute;top:46px;left:10px;z-index:3;display:none;gap:6px';$('#plan').appendChild(b);
  b.onclick=e=>{const q=e.target.closest('[data-db]');if(!q)return;const a=q.dataset.db;if(a==='auf'){C.M.aufLab=C.M.aufLab===false;C.save();C.renderPlan()}else if(a==='rect'||a==='kreis'){if(ZIEH&&FORM===a)ZIEH=false;else{ZIEH=true;FORM=a;C.say('Detail: '+(a==='kreis'?'Kreis vom Mittelpunkt aus':'Rechteck')+' über den Übergang ziehen.')}}bar()}}
 const on=(x)=>x?'background:var(--akzent);color:#fff':'';b.style.display=C.viewMode==='schnitt'?'flex':'none';const key=[ZIEH,FORM,C.M.aufLab].join();if(b.dataset.k===key)return;b.dataset.k=key;
 b.innerHTML=`<button class="ib" data-db="rect" style="${on(ZIEH&&FORM==='rect')}" title="Detail 1:20 aufziehen: Rechteck über den Übergang">Detail aufziehen</button><button class="ib" data-db="kreis" style="${on(ZIEH&&FORM==='kreis')}" title="Detail 1:20 aufziehen: Kreis vom Mittelpunkt aus">Detail Kreis</button><button class="ib" data-db="auf" style="${on(C.M.aufLab!==false)}" title="Schichten der Aufbauten im Schnitt anschreiben">Aufbauten beschriften</button>`}
H.refresh.push(bar);
H.refresh.push(()=>{});const vw=()=>C.viewMode,mine=()=>['det','abw','dbib'].includes(vw());
H.down.push((e,p)=>{
 const ref=e.target.closest&&e.target.closest('[data-detref]');if(ref&&e.button===0&&(vw()==='plan'||vw()==='schnitt')&&!DR){openDet(ref.dataset.detref);return true}
 if(vw()==='dbib'){const t=e.target.closest&&e.target.closest('[data-tdk]');if(t&&e.button===0)newDet(null,'rect',null,null,t.dataset.tdk);return true}
 if(mine()){if(vw()==='det'&&ADD&&e.button===0){const d=detOf(CUR);if(!d)return true;if(ADD.t==='txt'){d.add.push({t:'txt',p:[+p[0].toFixed(4),+p[1].toFixed(4)],s:ADD.s});ADD=null;C.commit();C.say('Text gesetzt.')}else if(!ADD.p0){ADD.p0=p;C.renderPlan()}else{d.add.push({t:'lin',a:ADD.p0,b:p});ADD=null;C.commit();C.say('Linie gesetzt.')}return true}
  try{C.svg.setPointerCapture(e.pointerId)}catch(_){}PAN={x:e.clientX,y:e.clientY,cx:C.pv.cx,cy:C.pv.cy};return true}
 if(vw()==='plan'&&PICK&&e.button===0){const r=C.M.rooms.find(r=>r.lv===C.M.cur&&C.inPoly(p,r.poly));PICK=false;if(r)newAbw(r);else C.say('Kein Raum an dieser Stelle.');return true}
 if(e.button===0&&((vw()==='plan'&&C.tool==='detail')||(vw()==='schnitt'&&ZIEH))){try{C.svg.setPointerCapture(e.pointerId)}catch(_){}DR={a:p,b:null};return true}});
H.move.push((e,p)=>{if(PAN){C.pv.cx=PAN.cx-(e.clientX-PAN.x)/C.pv.s;C.pv.cy=PAN.cy+(e.clientY-PAN.y)/C.pv.s;C.renderPlan();return true}if(DR){DR.b=p;C.renderPlan();return true}if(mine())return true});
H.up.push((e,p)=>{if(PAN){PAN=null;return true}if(DR){const d=DR;DR=null;d.b=p;const sz=len(sub(d.b,d.a));if(sz<.08){C.renderPlan();C.say('Zum Anlegen eines Details ziehen (mindestens 10 cm).');return true}
 const src=vw()==='plan'?'l:'+C.M.cur:'s:'+C.secGet().id;/* mod:raster eigener Schnitt */ZIEH=false;if(vw()==='plan')C.setTool('sel');newDet(src,FORM,[+d.a[0].toFixed(3),+d.a[1].toFixed(3)],[+d.b[0].toFixed(3),+d.b[1].toFixed(3)]);return true}if(mine())return true});
H.dbl.push(()=>mine());
H.keys.push((e,k)=>{if(k==='escape'&&(DR||ZIEH||ADD||PICK)){DR=null;ZIEH=false;ADD=null;PICK=false;bar();C.renderPlan();return true}if(mine()&&(k==='delete'||k==='backspace'))return true});
// Verweis im Planblatt anklicken: zum Blatt des Details springen (vor dem Blatt-Handler des Kerns)
C.svg.parentNode.addEventListener('pointerdown',e=>{if(vw()!=='layout')return;const t=e.target.closest&&e.target.closest('[data-detref]');if(!t||e.button!==0)return;e.stopPropagation();e.preventDefault();const d=detOf(t.dataset.detref);if(!d)return;
 const S=sheetOf('det:'+d.id);if(S){C.M.curSheet=S.id;C.LPV.fit=false;C.LSEL=S.vps.findIndex(q=>q.v==='det:'+d.id)/* mod:raster das gewählte Detail markieren */;C.renderPlan();C.renderProps();C.pbUI();C.say('Plan '+S.nr+': Detail '+d.nr+'.')}else openDet(d.id)},true);
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-detlink]');if(a&&C.svg.contains(a))e.preventDefault()},true);

/* ---------- Eigenschaften rechts ---------- */
const cmv=(k,v)=>k==='neig'?Math.round(v):Math.round(v*1000)/10;
H.props.push(()=>{const vm=vw();if(vm==='dbib')return bibProps();
 if(vm==='det'){const d=detOf(CUR);if(!d)return'<p class="ttl">Details</p><p class="sub">Im Grundriss Werkzeug «Detail», im Schnitt «Detail aufziehen».</p>';const v=vorl(d),S=sheetOf('det:'+d.id);
  const opts=[['auto',(TD[d.auto]?'Typdetail erkannt: '+TD[d.auto].n:'Automatisch: Ausschnitt aus Modell')],['modell','Ausschnitt aus Modell (markierte Stelle)']].concat(TDK.map(k=>[k,'Typdetail: '+TD[k].n]));
  let h=`<p class="ttl">Detail ${d.nr}</p><p class="sub">${d.src?(d.src.startsWith('l:')?'aus Grundriss '+esc((C.lvOf(d.src.slice(2))||{}).name||''):'aus Schnitt A–A'):'Typdetail aus der Bibliothek'} · 1:${d.sc||20}${S?' · auf Plan '+esc(S.nr):''}</p>`+
   C.row('Name',`<input data-dk="name" value="${esc(d.name||'')}" placeholder="${esc(detName(d))}">`)+C.row('Darstellung',`<select data-dk="vorlage">${opts.map(([a,b])=>`<option value="${a}" ${a===(d.vorlage||'auto')?'selected':''}>${esc(b)}</option>`).join('')}</select>`);
  if(TD[v]){const P=parOf(d,v);h+=`<p class="sub" style="margin-top:8px"><b>Masse</b> (aus dem Modell, hier je Projekt anpassbar)</p>`+TD[v].par.map(k=>C.row(PM[k][0]+' ['+PM[k][1]+']',`<input type="number" step="${k==='neig'?1:.5}" data-dp="${k}" value="${cmv(k,P[k])}"${d.par&&d.par[k]!==undefined?' style="background:#fff7d1"':''}>`)).join('')+
   `<div class="btns"><button class="ib" data-da="std">Als Bürostandard speichern</button><button class="ib" data-da="rst">Masse aus Modell</button></div>`}
  if(d.src&&v==='modell'&&TD[d.auto])h+=`<div class="btns"><button class="ib" data-da="tdauto">Typdetail «${esc(TD[d.auto].n)}» verwenden</button></div>`;// mod:raster
  h+=`<div class="btns"><button class="ib" data-da="blatt">${S?'Plan '+esc(S.nr)+' öffnen':'Auf Blatt setzen'}</button>${d.src?'<button class="ib" data-da="quelle">Zur Stelle im Plan</button>':''}</div>`+
   `<p class="sub" style="margin-top:8px"><b>2D-Ergänzungen</b></p>`+C.row('Text',`<input id="dtx" placeholder="z.B. Kittfuge">`)+`<div class="btns"><button class="ib" data-da="txt">Text setzen</button><button class="ib" data-da="lin">Linie</button></div>`+
   (d.add||[]).map((a,i)=>`<div class="row"><label>${a.t==='txt'?'Text':'Linie'}</label><output>${esc(a.t==='txt'?a.s:C.fm(len(sub(a.b,a.a)))+' m')}</output><button class="ib rot" data-da="x:${i}" style="flex:none">×</button></div>`).join('')+
   `<div class="btns"><button class="ib rot" data-da="del">Detail löschen</button></div><p class="sub">Was im Modell ändert (Wandtyp, Fenster, Decke), ist sofort auch im Detail.</p>`;return h}
 if(vm==='abw'){const a=abwOf(CURA),W=a&&abwWalls(a);if(!W)return'<p class="ttl">Abwicklung</p><p class="sub">Raum nicht mehr vorhanden.</p>';const kue=W.r.nutz==='Kochen',S=sheetOf('abw:'+a.id);
  return`<p class="ttl">${esc(XV.abw.title(a.id))}</p><p class="sub">${W.ws.length} Wände von innen · 1:50${S?' · auf Plan '+esc(S.nr):''}</p>`+C.row('Platten ab [cm]',`<input type="number" data-ak="pu" value="${Math.round((a.pu??(kue?.9:0))*100)}">`)+C.row('Platten bis [cm]',`<input type="number" data-ak="po" value="${Math.round((a.po??(kue?1.5:2))*100)}">`)+
   C.row('Plattenformat',`<select data-ak="fmt">${['30/60','30/30','60/60','20/20','10/10'].map(f=>`<option ${f===(cmT(a.rb||.3)+'/'+cmT(a.rh||.6))?'selected':''}>${f}</option>`).join('')}</select>`)+
   `<p class="sub" style="margin-top:8px"><b>Apparate / Einbauten</b></p>`+(a.app||[]).map((p,i)=>`<div style="display:flex;gap:4px;align-items:center;margin:3px 0"><select data-ap="typ:${i}" style="flex:3;min-width:0">${Object.entries(APP).map(([k,t])=>`<option value="${k}" ${k===p.typ?'selected':''}>${t.n}</option>`).join('')}</select><select data-ap="w:${i}" style="flex:1.4;min-width:0" title="Wand">${W.ws.map((w,j)=>`<option value="${j}" ${j===p.w?'selected':''}>${String.fromCharCode(65+j)}</option>`).join('')}</select><input type="number" data-ap="x:${i}" value="${Math.round((p.x||0)*100)}" title="Abstand von links [cm]" style="flex:1.4;min-width:0;width:auto"><button class="ib rot" data-da="ax:${i}" style="flex:none">×</button></div>`).join('')+
   `<div class="btns"><button class="ib" data-da="aadd">+ Apparat</button><button class="ib" data-da="ablatt">${S?'Plan '+esc(S.nr)+' öffnen':'Auf Blatt setzen'}</button><button class="ib rot" data-da="adel">Abwicklung löschen</button></div><p class="sub">Wand A, B, C … im Uhrzeigersinn, von innen gesehen. Öffnungen kommen aus dem Modell.</p>`}});
$('#props').addEventListener('change',e=>{const t=e.target,ds=t.dataset;if(vw()==='det'){const d=detOf(CUR);if(!d)return;
  if(ds.dk){if(ds.dk==='name')d.name=t.value.trim()||undefined;else d.vorlage=t.value;C.commit();if(ds.dk==='vorlage')fitTo(gBox(geom(d)));C.renderPlan();return}
  if(ds.dp){const k=ds.dp,v=parseFloat(t.value);if(!isFinite(v))return;d.par=d.par||{};d.par[k]=k==='neig'?v:v/100;C.commit();return}}
 if(vw()==='abw'){const a=abwOf(CURA);if(!a)return;if(ds.ak){if(ds.ak==='fmt'){const [b,h]=t.value.split('/').map(x=>+x/100);a.rb=b;a.rh=h}else a[ds.ak]=(+t.value||0)/100;C.commit();return}
  if(ds.ap){const [k,i]=ds.ap.split(':'),p=a.app[+i];if(!p)return;if(k==='typ')p.typ=t.value;else if(k==='w')p.w=+t.value;else p.x=(+t.value||0)/100;C.commit()}}});
$('#props').addEventListener('click',e=>{const b=e.target.closest('[data-da]');if(!b)return;const a=b.dataset.da;
 if(a.startsWith('neu:')){newDet(null,'rect',null,null,a.slice(4));return}
 if(vw()==='det'){const d=detOf(CUR);if(!d)return;const v=vorl(d);
  if(a==='std'&&TD[v]){const all=(()=>{try{return JSON.parse(localStorage.getItem('bzcad-typdetails'))||{}}catch(_){return{}}})();all[v]=Object.assign(all[v]||{},d.par||{});localStorage.setItem('bzcad-typdetails',JSON.stringify(all));C.say('Bürostandard für «'+TD[v].n+'» gespeichert: gilt für neue Details in allen Projekten.')}
  else if(a==='rst'){d.par={};C.commit()}
  else if(a==='tdauto'){d.vorlage='auto';C.commit();fitTo(gBox(geom(d)));C.renderPlan()}// mod:raster
  else if(a==='blatt'){const S=sheetOf('det:'+d.id);if(S){C.M.curSheet=S.id;C.LPV.fit=false;setView('layout');C.renderProps()}else{toSheet('det:'+d.id);setView('layout');C.renderProps();C.say('Detail '+d.nr+' 1:20 aufs Blatt gesetzt. Der Verweis im Plan zeigt jetzt die Blattnummer.')}}
  else if(a==='quelle'){if(d.src.startsWith('l:')){setView('plan');C.setLevel(d.src.slice(2));const b2=bboxP(regPoly(d));C.pv.cx=(b2[0]+b2[2])/2;C.pv.cy=(b2[1]+b2[3])/2;C.renderPlan()}else{C.M.secA=secOf(d)||C.M.secA;setView('schnitt')}}
  else if(a==='txt'){const s=($('#dtx')||{}).value;if(!s){C.say('Zuerst Text eingeben.');return}ADD={t:'txt',s};C.say('In die Zeichnung klicken, wo der Text hin soll.')}
  else if(a==='lin'){ADD={t:'lin'};C.say('Anfangs- und Endpunkt der Linie anklicken.')}
  else if(a.startsWith('x:')){d.add.splice(+a.slice(2),1);C.commit()}
  else if(a==='del'){C.M.details=dets().filter(x=>x!==d);C.sheets().forEach(S=>S.vps=S.vps.filter(q=>q.v!=='det:'+d.id));CUR=null;C.commit();setView(d.src&&d.src.startsWith('l:')?'plan':d.src?'schnitt':'plan')}return}
 if(vw()==='abw'){const x=abwOf(CURA);if(!x)return;
  if(a==='aadd'){x.app.push({typ:'lav',w:0,x:0});C.commit()}else if(a.startsWith('ax:')){x.app.splice(+a.slice(3),1);C.commit()}
  else if(a==='ablatt'){const S=sheetOf('abw:'+x.id);if(S){C.M.curSheet=S.id;C.LPV.fit=false}else toSheet('abw:'+x.id);setView('layout');C.renderProps()}
  else if(a==='adel'){C.M.abw=abws().filter(q=>q!==x);C.sheets().forEach(S=>S.vps=S.vps.filter(q=>q.v!=='abw:'+x.id));CURA=null;C.commit();setView('plan')}}});

/* ---------- Befehlszeile ---------- */
H.commands.push((s,q)=>{let m;
 if((m=s.match(/^(?:wand)?abwicklung\s*(.*)$/))){const r=C.findRoom(m[1]);if(!r)return'Welcher Raum? z.B. «Abwicklung Bad».';newAbw(r);return'Abwicklung '+r.name+' erstellt.'}
 if(/^detailbibliothek|^typdetails?$/.test(s)){setView('dbib');C.renderProps();return'Detailbibliothek: Typdetail anklicken.'}
 if(/^details?$/.test(s)){setView('plan');C.setTool('detail');return'Rechteck um die Stelle im Grundriss ziehen.'}
 if((m=s.match(/^detail\s+(\d+)$/))){const d=dets().find(x=>x.nr===+m[1]);if(!d)return'Detail '+m[1]+' gibt es nicht.';openDet(d.id);return'Detail '+d.nr+' geöffnet.'}});
H.checks.push(()=>{const o=dets().filter(d=>!sheetOf('det:'+d.id));return o.length?[['i',(o.length===1?'Detail ':'Details ')+o.map(d=>d.nr).join(', ')+' noch auf keinem Planblatt.',null]]:[]});

Object.assign(C,{details:{TD,detect,geom,openDet,openAbw,newDet,newAbw}});
