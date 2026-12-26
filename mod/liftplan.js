// mod:liftplan – Liftplan 1:20 (Christian 25.12.2026, Vorlage Büro «Liftplan»: Schnitt A-A durch den ganzen Schacht mit Grube und Schachtkopf,
// Schnitt B-B vor den Schachttüren, Grundriss je Haltestelle). Je Lift ein Blatt, nur wenn einer gezeichnet ist. Schacht, Grube, Schachtkopf, Türen
// und Decken kommen aus dem Modell (mod/lift.js, mod/liftschacht.js). Tableau, Schwelle, Antrieb und Schachtöffnungen stehen nicht im Modell: «offen».
const C=window.CAD,Z=C.z20,DP=C.detailplan,PA=C.planart,{box,kz,cm,zeiger}=PA,{li,po,re,da,tx,m,rot,zt}=Z,kette=DP.kette,mn=Math.min,mx=Math.max;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],ROT='#d00000',umbau=()=>!!(C.umbauProjekt&&C.umbauProjekt()),LR=()=>umbau()?'#e01010':'#111';// Rot heisst neu gegenüber Bestand und gilt nur im Umbau (Christian 26.12.2026)
const alle=()=>C.lift.alle().filter(e=>e.ph!=='b'),faVon=l=>C.faOf?C.faOf(l):C.FA;
// x nach rechts beim Blick vom Vorplatz auf die Türe, y in den Schacht, 0/0 = Mitte der Schachtkante auf der Türseite
function lage(E){const e=alle().find(q=>q.id===E.el);if(!e)return null;C.joints();const X=C.SYMB.symXf(e),[w,d]=C.SYMB.symSize(e),p0=X([w/2,d]),c=X([w/2,0]),l=Math.hypot(...sub(c,p0)),hin=mul(sub(c,p0),1/l),r=[hin[1],-hin[0]],a=-Math.atan2(r[1],r[0]),L=p=>rot(sub(p,p0),a),
  [ia,ib]=C.aussen.spanne(e),V=C.M.levels.slice(ia,ib+1),T=i=>C.liftschacht.dicke(e,i).map(t=>t||.2),t=T(ia),spiegel=L(X([0,d]))[0]>0,tL=t[spiegel?1:3],tR=t[spiegel?3:1];
 const HS=V.map((lv,i)=>{const tür=s=>{const o=C.M.open.find(o=>o.li&&o.li.h===e.id&&o.li.lv===lv.id&&o.li.s===s&&!o.ab),wa=o&&C.M.walls.find(q=>q.id===o.wall);if(!wa)return null;const I=C.infC.get(wa.id)||C.info(wa);return{o,x:L(C.pt(I,o.t,0))[0],w:o.w,h:o.h}},db=+lv.db||.28;
  return{lv,i:ia+i,z:lv.z,zr:lv.z-faVon(lv),uk:lv.z+lv.h-C.FA-db,t:T(ia+i),v:tür(0),h:tür(2)}});
 const oben=HS[HS.length-1],k=C.lift.kopf(e),gr=e.gr>0?e.gr:null;
 return{E,e,w,d,p0,hin,r,a,L,HS,tL,tR,tv:t[0],th:t[2],k,gr,zu:HS[0].z-(gr||0),zo:k?k.ok:oben.uk,ok:k?k.ob:null,tx:(HS.find(h=>h.v)||{v:{x:0}}).v.x,bp:(C.M.bp&&+C.M.bp.d)||.25,lv:HS[0].lv,mod:C.lift.MOD[e.lm]||null}}
const P=(X,x,y)=>add(X.p0,add(mul(X.r,x),mul(X.hin,y))),VOR=1.6,HIN=.7,SEI=.9;
const schieb=(c,q)=>c.poly?{...c,poly:c.poly.map(p=>[p[0]-q,p[1]])}:c.pts?{...c,pts:c.pts.map(p=>[p[0]-q,p[1]])}:{...c,u0:c.u0-q,u1:c.u1-q};
function zGrund(X,i,greif){const h=X.HS[i];if(!h)return'';const {e,w,d}=X,b=w/2,[tv,tr,th,tl]=h.t,HB=box(-b-SEI,b+SEI,-VOR,d+th+.45);let q=DP.grund({r:{lv:h.lv.id},L:X.L},HB);
 // Kabine und Schachttüren aus dem Modell (Lieferung Liftbauer)
 const XF=C.SYMB.symXf(e),R=(x,y,ww,hh)=>po([[x,y],[x+ww,y],[x+ww,y+hh],[x,y+hh]].map(p=>X.L(XF(p))),'none',.25,` style="stroke:${LR()}"`);
 for(const k of C.aussen.kabTeile(w,d,e))q+=R(...k);
 q+=greif(e.id,re(-b,b,0,d))+tx([0,d/2],'Lift',3,' text-anchor="middle"');
 q+=kette([0,d+th+.45+m(7)],[1,0],[-b-X.tL,-b,b,b+X.tR])+kette([b+SEI+m(7),0],[0,1],[-tv,0,d,d+th]);
 if(h.v)q+=kette([0,-VOR-m(7)],[1,0],[-b,h.v.x-h.v.w/2,h.v.x+h.v.w/2,b]);
 for(const [y,s] of [[-VOR,1],[d+th+.45,-1]])q+=li([[X.tx,y],[X.tx,y+s*m(6)]],.5)+tx([X.tx,y],'A',3,' font-weight="700"',1.4,s>0?-1.5:4);
 for(const [x,s] of [[-b-SEI,1],[b+SEI,-1]])q+=li([[x,-VOR*.6],[x+s*m(6),-VOR*.6]],.5)+tx([x+(s>0?0:-m(4)),-VOR*.6],'B',3,' font-weight="700"',1,-1.2);
 return q}
const zRand=X=>[X.zu-X.bp-(X.HS[0].i===0?.35:.1),X.k?X.k.ob+X.k.dicke+.1:X.HS[X.HS.length-1].uk+.55];
const koten=(X,x)=>X.HS.map(h=>Z.kote(x,h.z,{t:kz(h.z)})+Z.kote(x,h.zr,{voll:1,unter:1,t:kz(h.zr)})).join('');
// Schnitt A-A: durch die Türen und den ganzen Schacht, Vorplatz links
function zSchnittA(X,greif){const {d,HS}=X,l=-VOR,r=d+X.th+HIN,[z0,z1]=zRand(X),D=Z.schnittdaten(P(X,X.tx,l),P(X,X.tx,r)),HB=box(l,r,z0,z1);let q=DP.schnitt({cuts:D.cuts.map(c=>schieb(c,-l)),items:[]},0,HB,0);
 for(const h of HS){for(const [t,y0,s] of [[h.v,0,1],[h.h,d,-1]])if(t){q+=po(re(mn(y0,y0+s*.06),mx(y0,y0+s*.06),h.z,h.z+t.h),'#fff',.25,` style="stroke:${LR()}"`);const y=s>0?-h.t[0]:d+h.t[2];q+=li([[y,h.z],[y0,h.z]],.13)}}
 q+=greif(X.e.id,re(0,d,X.zu,X.zo));
 // Innen: Grube, Türe, Sturz bis zur nächsten Schwelle; daneben die ganze Schachthöhe
 const zk=[X.zu,...HS.flatMap(h=>h.v?[h.z,h.z+h.v.h]:[h.z]),X.zo],E=zk.filter((v,i)=>!i||v-zk[i-1]>.005);
 q+=kette([d*.36,0],[0,1],E)+kette([d*.72,0],[0,1],[X.zu,X.zo]);
 q+=kette([l-m(9),0],[0,1],HS.flatMap(h=>[h.zr,h.uk]))+kette([l-m(15+zt()),0],[0,1],[...HS.map(h=>h.z),HS[HS.length-1].uk]);
 q+=kette([0,z0-m(7)],[1,0],[-X.tv,0,d,d+X.th]);if(X.gr==null)q+=tx([d/2,X.zu],'Grube offen',zt(),` fill="${ROT}" text-anchor="middle"`,0,-2);
 return q+koten(X,l+m(13))}
// Schnitt B-B: Blick vom Vorplatz auf die Schachttüren
function zSchnittB(X,greif){const {w,HS}=X,b=w/2,l=-b-SEI,r=b+SEI,[z0,z1]=zRand(X),y=-mn(1,VOR*.6),D=Z.schnittdaten(P(X,l,y),P(X,r,y)),HB=box(l,r,z0,z1);let q=DP.schnitt({cuts:D.cuts.map(c=>schieb(c,-l)),items:D.items.filter(i=>!i.liftgrube&&i.fz!==X.e.id).map(c=>schieb(c,-l))},0,HB,-y+.12);
 for(const h of HS){const t=h.v;if(!t)continue;const x0=t.x-t.w/2,x1=t.x+t.w/2;q+=po(re(x0,x1,h.z,h.z+t.h),'#fff',.35,` style="stroke:${LR()}"`)+greif(t.o.id,re(x0,x1,h.z,h.z+t.h));
  q+=tx([t.x,h.z+t.h/2],cm(t.w)+' / '+cm(t.h),zt(),' text-anchor="middle"')+tx([x1,h.z+1.05],(X.E.txt||{}).tab?'':'Tableau offen',zt()*.8,` fill="${ROT}"`,1.2,0);
  q+=kette([x0-m(6),0],[0,1],[h.z,h.z+t.h,...(h.uk-h.z-t.h>.01?[h.uk]:[])])}
 // Schacht, Grube und Bodenplatte darunter gestrichelt
 q+=li([[-b,X.zu],[b,X.zu],[b,HS[0].zr],[-b,HS[0].zr],[-b,X.zu]],.18,da())+(X.gr?li([[-b-X.tL,HS[0].zr],[-b-X.tL,X.zu-X.bp],[b+X.tR,X.zu-X.bp],[b+X.tR,HS[0].zr]],.18,da()):'');
 return q+kette([0,z0-m(7)],[1,0],[-b-X.tL,-b,b,b+X.tR])+kette([r+m(7),0],[0,1],HS.flatMap(h=>[h.zr,h.uk]))+koten(X,l-m(12))}
const f2=v=>C.fm(v);
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Lift nicht mehr im Modell.'];const {e,mod:M,HS}=X,A=blk('Lift'),N=[],h0=HS[0],hn=HS[HS.length-1];
 z(A,'mo','Fabrikat, Modell',M&&!M.std?M.h+' '+M.n:'');z(A,'la','Nutzlast, Personen',M&&M.kg?M.kg+' kg, '+M.pers+' Personen':'');z(A,'ka','Kabine B × T',e.kb&&e.kt?f2(+e.kb)+' × '+f2(+e.kt)+' m':'');z(A,'tu','Schachttüre roh',h0.v?f2(h0.v.w)+' × '+f2(h0.v.h)+' m ab OK fertig Boden':'');
 z(A,'zu','Zugang',e.zw?'gegenüber (zwei Seiten)':'einseitig');z(A,'ha','Haltestellen, Förderhöhe',HS.length+' ('+HS.map(h=>h.lv.name).join(', ')+'), '+f2(hn.z-h0.z)+' m');
 const S=blk('Schacht');z(S,'sc','Schacht licht B × T',f2(X.w)+' × '+f2(X.d)+' m');z(S,'wa','Wände Beton',[...new Set([X.tv,X.tL,X.th,X.tR].map(v=>cm(v)))].join(' / ')+' cm');z(S,'gr','Grube',X.gr?f2(X.gr)+' m':'');z(S,'ko','Schachtkopf vorhanden',f2(X.zo-hn.z)+' m'+(e.sk>0?', nötig '+f2(+e.sk)+' m':''));z(S,'ho','Schachthöhe gesamt',X.gr?f2(X.zo-X.zu)+' m':'');
 const B=blk('Ausführung');for(const [k,t] of [['tab','Tableau, Anzeige'],['kab','Kabinenausbau'],['tb','Türfront, Farbe'],['sw','Schwelle, Untergussfuge'],['an','Antrieb, Steuerung'],['el','Elektro, Notruf, Licht'],['lu','Schachtentlüftung'],['ha_','Montagehaken, Tragkraft'],['br','Brandschutz Schachttüren']])z(B,k,t,'');
 if(e.sk>0&&X.zo-hn.z<e.sk-.005)N.push('!Schachtkopf '+f2(X.zo-hn.z)+' m, nötig sind '+f2(+e.sk)+' m.');if(!M||M.std)N.push('!Masse herstellerneutral: mit dem Liftbauer bereinigen.');
 N.push('Kabine und Schachttüren: Lieferung Liftbauer.'+(umbau()?' Rot = neu.':'')+' Höhen in m ab ±0.00.','!Aussparungen und Rohmasse vor dem Betonieren vom Liftbauer freigeben lassen.');return N}
const hoch=X=>{const [a,b]=zRand(X);return b-a>14.5?50:20};
C.planart({t:'l',k:'lp',lage,name:E=>{const L=alle(),i=L.findIndex(q=>q.id===E.el);return'Lift'+(L.length>1&&i>=0?' '+(i+1):'')},bauteil:X=>({id:X.e.id,lv:X.lv.id}),
 ansichten:X=>[['A','Schnitt A-A',hoch(X)],['B','Schnitt B-B',hoch(X)],...X.HS.map((h,i)=>['G'+(i||''),'Grundriss '+h.lv.name,20])],
 zeichne:(X,v,greif)=>v==='A'?zSchnittA(X,greif):v==='B'?zSchnittB(X,greif):zGrund(X,+v.slice(1)||0,greif),L:()=>alle().map(e=>['l',e.id]),n:['Liftplan','Liftpläne'],leer:'Kein Lift gezeichnet: Bibliothek › Lift.',angaben,
 // Schacht über alle Geschosse, von vorne offen
 b3:X=>{const b=X.w/2;return{lv:X.lv.id,r:null,poly:[[-b,0],[b,0],[b,X.d],[-b,X.d]].map(p=>P(X,...p)),az:Math.atan2(-X.hin[1],-X.hin[0])*180/Math.PI+30,z0:X.HS[0].z,z1:X.zo+.03,flaechen:[],decken:true,ohne:()=>false}},
 link:['lf','+ Lift 1:20','Liftplan 1:20: je Lift Schnitt durch den ganzen Schacht mit Grube und Schachtkopf, Ansicht der Schachttüren, Grundriss je Haltestelle. Nochmals klicken führt ihn nach.',()=>alle().length>0]});
C.liftplan={alle,lage};
