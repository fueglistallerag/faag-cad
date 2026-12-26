// mod:symbole2 – Plansymbole überarbeitet nach Christian (20.12.2026):
// WC in zwei Varianten (Spülkasten in der Vorwand eingebaut = gestrichelt, Spülkasten aufgesetzt = sichtbar), Schüssel 36×54 mit
// normaler Rundung; Waschtisch mit deutlicher Armatur, ohne gestrichelte Linie; EINE Dusche, Breite und Tiefe eintippbar (Mass am
// gewählten Symbol antippen, Rechtsklick «Grösse ändern …», Eigenschaften), Glaswand dünn bis ganz nach vorn; Badewanne ohne
// Rechteck an der Wand; Küchenkombination ohne zweite Linie vorne; Bett mit umgeschlagenem Duvet (Dreieck); Aussenwasserhahn nach
// Vorlage (Kreis an der Aussenwand, Auslauf als Pfeil); Elektrosymbole nach dem Koordinationsplan des Elektroplaners (Steckdosen T13
// 1-/2-/3-fach, geschaltet, Drehstrom T15, Schalter Schema 0/3/6, Dimmer, Taster, Storentaster, Storenschalter, Sonnerie, Leuchten,
// Lampendübel Decke/Wand, Wandleuchte, Einbauleuchte, T+T, RJ45, TV, Bodendose, Raumthermostat, Elektroverteilung) und eine
// «Legende Elektro», die nur die im Geschoss verwendeten Elektrosymbole auflistet.
// Alte Modelle: «Dusche 120/90» (dusche120) wird beim Laden zur einen Dusche mit 120×90 (nichts geht verloren).
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
if(Z&&Z.SYM){const SYM=Z.SYM;
const R=(x,y,w,h,thin,rr)=>['r',x,y,w,h,thin,rr||0],L=(pts,zu,thin)=>['l',pts,zu,thin],E=(cx,cy,rx,ry,thin)=>['e',cx,cy,rx,ry,thin],K=(cx,cy,r,thin=1)=>['c',cx,cy,r,thin],F=pts=>['f',pts],Tt=(x,y,s,h,a)=>['t',x,y,s,h,a];
const BX=(x0,y0,x1,y1,z0,z1,c)=>['b',x0,y0,x1,y1,z0,z1,c],WE=0xfafafa,GL=0xcfe3ea,HO=0xc8a27a,BW=0xf4f1ea,KU=0xeeeeec;
const arc=(cx,cy,rx,ry,a0,a1,n=18)=>{const o=[];for(let i=0;i<=n;i++){const t=(a0+(a1-a0)*i/n)*Math.PI/180;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return o};
const mn=Math.min,mx=Math.max;
const put=(k,ex)=>{if(SYM[k])Object.assign(SYM[k],ex);else SYM[k]=ex};

/* ---------- Sanitär ---------- */
// WC-Schüssel 36×54: gerade Flanken, vorne gleichmässig rund (Halbellipse rx 18, ry 24), Sitzöffnung parallel dazu
function schuessel(cx,y0,bw,Lg){const x0=cx-bw/2,x1=cx+bw/2,ry=mn(.24,Lg*.48),yk=y0+Lg-ry,o=[];
 o.push(L([[x0,y0],[x0,yk],...arc(cx,yk,bw/2,ry,180,0,24).slice(1,-1),[x1,yk],[x1,y0]],1,0));
 const m=mn(.045,bw*.13),iy0=y0+mn(.11,Lg*.22),iry=ry-m;o.push(L([[x0+m,iy0],[x0+m,yk],...arc(cx,yk,bw/2-m,iry,180,0,20).slice(1,-1),[x1-m,yk],[x1-m,iy0]],1,1));
 return o}
// Variante «in der Wand eingebaut»: Vorwand (dünn) mit Unterputz-Spülkasten gestrichelt, Betätigungsplatte, Schüssel davor.
// Ohne Vorwandtiefe (Produktmasse 36×54 aus der Apparateliste) nur die Schüssel.
function wcUP(w,d){const b=d>=.62?mn(.15,d-.47):0,Lg=d-b,bw=b?mn(.37,w-.04):w,cx=w/2,o=[];
 if(b){o.push(R(0,0,w,b,1),R(cx-mn(.21,w/2-.03),.025,mn(.42,w-.06),b-.05,2),R(cx-.11,b,.22,.015,1))}
 return o.concat(schuessel(cx,b,bw,Lg))}
// Variante «mit Spülkasten»: aufgesetzter Spülkasten 50×18 sichtbar (Stand-WC), Schüssel davor
function wcSK(w,d){const k=mn(.18,d*.26),bw=mn(.37,w-.1),cx=w/2;return[R(0,0,w,k,0,.025),R(cx-.06,k*.35,.12,k*.3,1,.02),...schuessel(cx,k,bw,d-k)]}
// Armatur gut lesbar: Batterie (Kreis) und Auslauf (schmales Rechteck) bis über das Becken
const arm=(x,y,y2)=>[K(x,y,.026,0),R(x-.012,y+.02,.024,mx(.03,y2-y-.02),0,.012)];
function wt(w,d,n=1){const o=[R(0,0,w,d,0,.015)],bw=w/n;
 for(let i=0;i<n;i++){const cx=bw*i+bw/2,m=mn(.06,bw*.11),y0=mn(.11,d*.25),y1=d-mn(.045,d*.1),bx=bw*i+m,bb=bw-2*m;
  o.push(R(bx,y0,bb,y1-y0,1,mn(.08,bb*.22,(y1-y0)*.4)),...arm(cx,y0*.5,y0+.07),K(cx,y0+(y1-y0)*.58,.016))}
 return o}
// Dusche bodeneben: Fläche dünn, Rinne mit Rost an der Wand, Gefälle zur Rinne, Glaswand als eine Linie von der Wand bis ganz nach vorn
function du(w,d,e){const o=[R(0,0,w,d,1)];
 if(C.ausst)o.push(...C.ausst.rinneZeichnen(w,d,e));// Rinne an der Wand, Lage und Länge an der Dusche (mod/nassaus.js)
 else o.push(R(0,0,w,.055,1));
 if(!(e&&e.ein))o.push(L([[w,0],[w,d]],0,0));// von Wand zu Wand eingepasst (mod/wandmoebel.js): keine Glaswand an der Mauer
 return o}
// Badewanne: Wannenrand, Innenwanne mit engem Fussende (Ablauf), Ablauf – ohne Rechteck an der Wand
function rr2(x0,y0,x1,y1,rl,rr){return[...arc(x1-rr,y0+rr,rr,rr,-90,0,8),...arc(x1-rr,y1-rr,rr,rr,0,90,8),...arc(x0+rl,y1-rl,rl,rl,90,180,8),...arc(x0+rl,y0+rl,rl,rl,180,270,8)]}
function wa(w,d){const m=mn(.05,d*.07),y0=m,y1=d-m,x0=m,x1=w-m,hh=y1-y0;return[R(0,0,w,d,0,.02),L(rr2(x0,y0,x1,y1,mn(.07,hh*.25),mn(hh*.45,.3)),1,1),K(x0+mn(.13,w*.08),d/2,.022)]}
// Küchenspüle mit kräftiger Armatur (wie Waschtisch)
function sp(w,d){const o=[R(0,0,w,d,1,.02)],m=.04,two=w>=.75,bw=two?mn(.45,w*.5):w-2*m,y0=.07,y1=d-.05,cx=m+bw/2;
 o.push(R(m,y0,bw,y1-y0,0,.045),K(cx,y0+(y1-y0)*.5,.022),...arm(cx,.035,y0+.08));
 if(two){const a=m+bw+.05,b=w-m;const n=mx(2,mn(5,Math.floor((b-a)/.07)));for(let i=0;i<n;i++){const x=a+(b-a)*(i+.5)/n;o.push(L([[x,y0+.03],[x,y1-.03]],0,1))}}
 return o}
/* ---------- Möbel: Bett mit umgeschlagenem Duvet ---------- */
function bett(w){const pil=w<1.2?[R(.1,.07,w-.2,.32,1,.06)]:[R(.08,.07,w/2-.12,.32,1,.06),R(w/2+.04,.07,w/2-.12,.32,1,.06)];
 const y=.5,f=mn(.4,w*.3),A=[w-f,y],B=[w,y+f*.7],Cc=[w-f*.87,y+f*.92];
 return[R(0,0,w,2),...pil,L([[0,y],A],0,1),L([A,B,Cc],1,0)]}

/* ---------- Aussenwasserhahn: Kreis an der Wand, Auslauf als Pfeil schräg nach vorn ---------- */
function ah(w,d){const r=.055,cx=w/2,cy=.03+r,t=70*Math.PI/180,a=[cx+r*Math.cos(t),cy+r*Math.sin(t)],tip=[cx-.06,d-.01],u=[tip[0]-a[0],tip[1]-a[1]],l=Math.hypot(...u),e=[u[0]/l,u[1]/l],n=[-e[1],e[0]],al=.06,aw=.028,bs=[tip[0]-e[0]*al,tip[1]-e[1]*al];
 return[L([[cx,0],[cx,cy-r]],0,0),K(cx,cy,r,0),L([a,bs],0,0),F([tip,[bs[0]+n[0]*aw,bs[1]+n[1]*aw],[bs[0]-n[0]*aw,bs[1]-n[1]*aw]])]}

/* ---------- Elektro nach Koordinationsplan (Unterputz). s = Symbolgrösse, x = s/2 Mitte, y = 0 an der Wand ---------- */
const cupD=s=>{const c=s/2;return[L([[c,0],[c,.3*s]],0,0),L(arc(c,.6*s,.3*s,.3*s,180,360,14),0,0)]};// Steckdose T12-Grundform
const t13=s=>{const c=s/2;return[...cupD(s),L([[c-.3*s,.44*s],[c+.3*s,.44*s]],0,0)]};
const nfach=(s,n)=>{const c=s/2;return[...t13(s),L([[c-.22*s,.66*s],[c+.42*s,.34*s]],0,0),Tt(c+.56*s,.3*s,String(n),.24*s)]};
const gesch=s=>{const c=s/2;return[L([[c,.3*s],[c+.2*s,.1*s],[c+.36*s,.24*s]],0,0)]};
const kr=(s,cy=.42,r=.17)=>K(s/2,cy*s,r*s,0);
// Hebel des Schalters: vom Kreis schräg weg (Richtung dx,dy = ±1) mit kurzem Querstrich am Ende
const hebel=(s,dx,dy,cy=.42,r=.17)=>{const c=s/2,k=.7071,a=[c+dx*r*k*s,cy*s+dy*r*k*s],b=[a[0]+dx*.27*s,a[1]+dy*.27*s],t=[b[0]+dx*.1*s,b[1]-dy*.1*s];return L([a,b,t],0,0)};
const ELS={
 steckdose:{n:'Steckdose T13',draw:s=>t13(s)},
 steckdose2:{n:'Steckdose T13, 2-fach',draw:s=>nfach(s,2)},
 steckdose3:{n:'Steckdose T13, 3-fach',draw:s=>nfach(s,3)},
 steckdoseg:{n:'Steckdose T13, geschaltet',draw:s=>[...t13(s),...gesch(s)]},
 steckdose15:{n:'Drehstromsteckdose T15',draw:s=>{const c=s/2;return[...t13(s),Tt(c,.88*s,'T15',.22*s),Tt(c+.5*s,.18*s,'3~',.2*s)]}},
 schalter:{n:'Schalter (Schema 0)',draw:s=>[kr(s),hebel(s,1,1)]},
 schalter3:{n:'Wechselschalter (Schema 3)',draw:s=>[kr(s),hebel(s,1,1),hebel(s,-1,-1)]},
 schalter6:{n:'Kreuzschalter (Schema 6)',draw:s=>[kr(s),hebel(s,1,1),hebel(s,-1,-1),hebel(s,-1,1),hebel(s,1,-1)]},
 dimmer:{n:'Dimmer',draw:s=>{const c=s/2,k=.7071,a0=c+.17*k*s,a1=.42*s+.17*k*s,P=t=>[a0+t*.27*s,a1+t*.27*s],p1=P(.35),p2=P(.9),ap=[p1[0]-.09*s*k,p1[1]+.09*s*k];return[kr(s),hebel(s,1,1),L([p1,ap,p2],1,0)]}},
 taster:{n:'Taster',draw:s=>{const c=s/2;return[L([[c-.17*s,.05*s],[c+.17*s,.05*s]],0,0),L([[c,.05*s],[c,.26*s]],0,0),K(c,.44*s,.18*s,0)]}},
 storentaster:{n:'Storentaster',draw:s=>{const c=s/2;return[L([[c-.17*s,.03*s],[c+.17*s,.03*s]],0,0),L([[c-.17*s,.12*s],[c+.17*s,.12*s]],0,0),L([[c,.12*s],[c,.3*s]],0,0),K(c,.48*s,.18*s,0)]}},
 storenschalter:{n:'Storenschalter',draw:s=>{const c=s/2;return[L([[c,0],[c,.3*s]],0,0),L([[c-.13*s,.06*s],[c+.13*s,.14*s]],0,0),L([[c-.13*s,.16*s],[c+.13*s,.24*s]],0,0),K(c,.48*s,.18*s,0)]}},
 sonnerie:{n:'Sonnerietaster',draw:s=>{const c=s/2;return[K(c,.4*s,.2*s,0),F(arc(c,.4*s,.06*s,.06*s,0,360,12))]}},
 lampe:{n:'Deckenleuchte',wand:0,draw:s=>{const c=s/2,r=s*.4,k=r*.707;return[K(c,c,r,0),L([[c-k,c-k],[c+k,c+k]],0,0),L([[c+k,c-k],[c-k,c+k]],0,0)]}},
 einbau:{n:'Deckeneinbauleuchte',wand:0,draw:s=>{const c=s/2,r=s*.4,k=r*.6;return[K(c,c,r,0),K(c,c,r*.78,0),L([[c-k,c-k],[c+k,c+k]],0,0),L([[c+k,c-k],[c-k,c+k]],0,0)]}},
 auslass:{n:'Lampendübel, Anschluss Decke',wand:0,draw:s=>[K(s/2,s/2,s*.2,0)]},
 wandauslass:{n:'Lampendübel, Anschluss Wand',draw:s=>{const c=s/2;return[L([[c-.22*s,0],...arc(c,0,.22*s,.17*s,180,0,12).slice(1,-1),[c+.22*s,0]],1,0)]}},
 wandleuchte:{n:'Wandleuchte',draw:s=>{const c=s/2,r=.42*s;return[L([[c-r,0],...arc(c,0,r,r,180,0,16).slice(1,-1),[c+r,0]],1,0),L([[c-r*.707,r*.707],[c,0],[c+r*.707,r*.707]],0,0)]}},
 tt:{n:'T+T Steckdose (Telefon)',draw:s=>{const c=s/2;return[L([[c,0],[c,.28*s]],0,0),L([[c-.34*s,.56*s],[c-.34*s,.28*s],[c+.34*s,.28*s],[c+.34*s,.56*s]],0,0)]}},
 rj45:{n:'RJ45-Steckdose (Daten)',draw:s=>[...ELS.tt.draw(s),Tt(s/2,.82*s,'RJ45',.2*s)]},
 tv:{n:'TV-Steckdose',draw:s=>{const c=s/2;return[...ELS.tt.draw(s),L([[c-.2*s,.6*s],[c-.2*s,.4*s],[c+.2*s,.4*s],[c+.2*s,.6*s]],0,0)]}},
 bodendose:{n:'Bodendose',wand:0,draw:s=>[R(.25*s,.25*s,.5*s,.5*s,0),Tt(s/2,s/2,'BD',.18*s)]},
 thermostat:{n:'Raumthermostat',draw:s=>{const c=s/2;return[R(.2*s,.1*s,.6*s,.6*s,0),L([...arc(c+.06*s,.27*s,.1*s,.08*s,-30,200,8),...arc(c-.06*s,.48*s,.1*s,.1*s,-90,150,8).reverse().slice(0)],0,0)]}},
 verteiler:{n:'Elektroverteilung',wand:1,ew:1.4,ed:.5,draw:s=>{const w=s*1.4,h=s*.5;return[R(0,0,w,h,0),F([[0,h],[w,0],[w,h]])]}}
};
for(const [k,o] of Object.entries(ELS)){const wand=o.wand===undefined?1:o.wand;put(k,{g:'Elektro',n:o.n,el:1,sy:1,wand,ew:o.ew,ed:o.ed,draw:(w)=>o.draw(w)})}
// Verteiler: alte Sonderregel über den Namen bleibt («Elektroverteilung …»)

/* ---------- Legende Elektro (nur verwendete Symbole des Geschosses) ---------- */
const ELK=Object.keys(ELS);
const elS=()=>Math.max(.12,C.pm(4));
function legKeys(e){const M=C.M;if(!e||!M)return ELK.slice(0,4);const lv=e.lv||M.cur,used=new Set((M.symb||[]).filter(x=>x.lv===lv&&x.id!==e.id).map(x=>x.s));const k=ELK.filter(x=>used.has(x));return k.length?k:ELK.slice(0,4)}
function legGeo(e){const s=elS(),ks=legKeys(e),ht=C.pm(2),rh=s*1.45,pad=s*.4,tit=C.pm(3);const nm=k=>ELS[k].n;
 const tw=Math.max(...ks.map(k=>nm(k).length))*ht*.56,w=pad*2+s*1.6+tw,d=pad*2+tit*1.6+ks.length*rh;return{s,ks,ht,rh,pad,tit,w:Math.max(w,tit*.6*15+pad*2),d}}
const shift=(q,dx,dy)=>{const P=p=>[p[0]+dx,p[1]+dy];if(q[0]==='r')return['r',q[1]+dx,q[2]+dy,q[3],q[4],q[5],q[6]];if(q[0]==='l')return['l',q[1].map(P),q[2],q[3]];if(q[0]==='e')return['e',q[1]+dx,q[2]+dy,q[3],q[4],q[5]];
 if(q[0]==='c')return['c',q[1]+dx,q[2]+dy,q[3],q[4]];if(q[0]==='f')return['f',q[1].map(P)];if(q[0]==='t')return['t',q[1]+dx,q[2]+dy,q[3],q[4],q[5]];return q};
function legDraw(w,d,e){if(!e)return[R(0,0,w,d,0),L([[.1*w,.25*d],[.9*w,.25*d]],0,1),K(.2*w,.5*d,.06*w),L([[.35*w,.5*d],[.85*w,.5*d]],0,1),K(.2*w,.75*d,.06*w),L([[.35*w,.75*d],[.85*w,.75*d]],0,1)];
 const G=legGeo(e),o=[R(0,0,G.w,G.d,0),Tt(G.pad,G.pad+G.tit*.6,'Legende Elektro',G.tit,'start'),L([[0,G.pad+G.tit*1.3],[G.w,G.pad+G.tit*1.3]],0,1)];
 G.ks.forEach((k,i)=>{const y0=G.pad+G.tit*1.6+i*G.rh,S=SYM[k],sw=G.s*(S.ew||1),sd=G.s*(S.ed||1),dx=G.pad+(G.s*1.4-sw)/2,dy=y0+(G.rh-sd)/2;
  for(const q of S.draw(G.s,G.s))o.push(shift(q,dx,dy));o.push(Tt(G.pad+G.s*1.6,y0+G.rh/2,ELS[k].n,G.ht,'start'))});return o}
put('leg_el',{g:'Elektro',n:'Legende Elektro (verwendete Symbole)',w:1.6,d:1,sy:1,size:e=>{if(!e||!e.p)return[1.6,1];const G=legGeo(e);return[G.w,G.d]},draw:legDraw});

/* ---------- Sanitär/Küche/Möbel/Haustechnik eintragen ---------- */
put('wc',{n:'WC wandhängend, Spülkasten in der Vorwand',w:.5,d:.69,wand:1,sy:1,pd:1,draw:(w,d)=>wcUP(w,d),b3:()=>[BX(0,0,.5,.15,0,1.12,WE),BX(.07,.15,.43,.69,.3,.42,WE)]});
put('wcsk',{g:'Sanitär',n:'WC mit Spülkasten (aufgesetzt)',w:.5,d:.72,wand:1,sy:1,pd:1,draw:(w,d)=>wcSK(w,d),b3:()=>[BX(0,0,.5,.18,.4,.85,WE),BX(.07,.18,.43,.72,0,.42,WE)]});
// Reihenfolge der Palette: WC mit Spülkasten gleich nach dem WC
{const e=Object.entries(SYM),i=e.findIndex(x=>x[0]==='wcsk'),j=e.findIndex(x=>x[0]==='wc');if(i>j+1){const [it]=e.splice(i,1);e.splice(j+1,0,it);for(const [k] of e)delete SYM[k];for(const [k,v] of e)SYM[k]=v}}
put('lavabo',{pd:1,draw:(w,d)=>wt(w,d,1)});
put('lavabo2',{pd:1,draw:(w,d)=>wt(w,d,2)});
if(SYM.lavabom)put('lavabom',{n:'Waschtisch 60/47 mit Möbel',pd:1,draw:(w,d)=>wt(w,d,1)});// ohne gestrichelte Möbellinie (Christian)
put('dusche',{n:'Dusche bodeneben mit Rinne',w:.9,d:.9,vw:1,vd:1,wand:1,pd:1,draw:(w,d,e)=>du(w,d,e),b3:(w,d,e)=>[BX(0,0,w,d||.9,0,.01,WE),...(e&&e.ein?[]:[BX(w-.01,0,w,d||.9,0,2,GL)])]});
delete SYM.dusche120;// in die eine Dusche überführt (umwandeln siehe unten)
put('wanne',{pd:1,draw:(w,d)=>wa(w,d)});
put('spuele',{pd:1,draw:(w,d)=>sp(w,d)});
// Küche: gezeichnet wird sie nur in mod/bad3.js nach ihren Modulen
for(const [k,w] of [['bett90',.9],['bett160',1.6],['bett180',1.8]])if(SYM[k])put(k,{draw:()=>bett(w)});
put('ah',{n:'Aussenwasserhahn (AH)',w:.2,d:.3,wand:1,draw:(w,d)=>ah(w,d)});
C.symbole2={wcUP,wcSK,wt,du,wa,bett,ah,ELS,legGeo};

/* ---------- alte Duschen 120/90 umwandeln ---------- */
function umwandeln(){let n=0;const M=C.M;if(!M)return 0;const fix=a=>{for(const e of a||[])if(e&&e.s==='dusche120'){e.s='dusche';e.w=e.w||1.2;e.d=e.d||.9;n++}};
 fix(M.symb);if(M.store)fix(M.store.symb);for(const v of Object.values(M.vars||{}))if(v&&typeof v==='object'){fix(v.symb);if(v.store)fix(v.store.symb)}return n}
H.start.push(()=>{umwandeln()});
H.refresh.push(()=>{if((C.M&&C.M.symb||[]).some(e=>e.s==='dusche120')&&umwandeln())setTimeout(()=>C.renderPlan(),0)});

/* ---------- Grösse eintippen: Mass am gewählten Symbol (Dusche, Küche, Schrank …) ---------- */
const cm1=v=>String(Math.round(v*1000)/10);// mod:wandmoebel halbe cm bleiben sichtbar (114.5)
const isSym=id=>typeof id==='string'&&id.startsWith('ZS');
function setGr(e,w,d){const S=SYM[e.s];if(!S)return 'Unbekanntes Symbol.';if(w!=null&&C.reihe&&C.reihe.ist(e)){const r=C.reihe.tippen(e,w);if(d==null||r.err)return r.t}/* mod:reihe Küche/Einbauschrank: am freien Ende länger */const X0=Z.symXf(e),a0=X0([0,0]);
 if(w!=null&&!(C.reihe&&C.reihe.ist(e))){if(!(w>=.2&&w<=(S.mx||12)))return `Breite zwischen 20 und ${(S.mx||12)*100} cm.`/* mod:aussen Zaun, Hecke länger */;e.w=Math.round(w*1000)/1000}
 if(d!=null){if(!(d>=.2&&d<=12))return 'Tiefe zwischen 20 und 1200 cm.';e.d=Math.round(d*1000)/1000}
 const a1=Z.symXf(e)([0,0]);e.p=[e.p[0]+a0[0]-a1[0],e.p[1]+a0[1]-a1[1]];// Ecke an der Wand bleibt stehen
 const hw=w!=null&&C.wandmoebel?C.wandmoebel.einrichten(e):'';/* mod:wandmoebel nicht in die Seitenwand wachsen */
 C.commit();const [ww,dd]=Z.symSize(e);return (S.n||'Symbol')+' '+cm1(ww)+'×'+cm1(dd)+' cm.'+(hw?' '+hw:'')}
const num=t=>{let n=parseFloat(String(t).replace(',','.'));if(!isFinite(n))return NaN;return n>=20?n/100:n};// 90 = 90 cm, 0.9 = 0.90 m
C.TXX=C.TXX||{};
C.TXX.zs={get:(id,f)=>{const e=C.findAny(id);if(!e||!SYM[e.s])return null;const [w,d]=Z.symSize(e);return cm1(f==='d'?d:w)},
 set:(id,f,t)=>{const e=C.findAny(id);if(!e)return;const n=num(t);if(isNaN(n))return C.say('Mass nicht erkannt (z.B. 120).');C.say(f==='d'?setGr(e,null,n):setGr(e,n,null))}};
H.planDraw.push(lv=>{if(C.viewMode!=='plan'||!isSym(C.sel))return'';const e=C.findAny(C.sel);const S=e&&SYM[e.s];if(!S||e.lv!==lv||!(S.vw||S.vd))return'';
 const [w,d]=Z.symSize(e),X=Z.symXf(e),k=1/C.pv.s,fs=12,o=[];
 const lab=(q,f,t)=>{const c=C.W2S(q);o.push(`<g data-symmass="${f}"><rect x="${c[0]-22}" y="${c[1]-9}" width="44" height="17" rx="4" fill="#fff" stroke="#0a84ff" stroke-width="1"/><text data-tx="zs:${e.id}:${f}" x="${c[0]}" y="${c[1]+4}" font-size="${fs}" font-family="${C.FONT}" text-anchor="middle" fill="#0a84ff">${t}</text><title>Antippen und Mass eintippen (cm)</title></g>`)};
 // neben die Griffe (Drehpfeil vorne Mitte, Spiegeln rechts): Abstand je nach Richtung am Bildschirm, damit nichts überdeckt
 const off=(q0,q1,gap)=>{const a=C.W2S(q0),b=C.W2S(q1),v=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...v)||1,u=[v[0]/l,v[1]/l],e=Math.abs(u[0])*22+Math.abs(u[1])*9+gap;return C.S2W(a[0]+u[0]*e,a[1]+u[1]*e)};
 if(S.vw)lab(off(X([w/2,d]),X([w/2,d+1]),31),'w',cm1(w));
 if(S.vd)lab(off(X([0,d/2]),X([-1,d/2]),6),'d',cm1(d));
 return o.join('')});
async function groesse(id){const e=C.findAny(id),S=e&&SYM[e.s];if(!S)return;const [w,d]=Z.symSize(e);
 const v=await C.frage({titel:'Grösse '+S.n,text:S.vd?'Breite × Tiefe in cm, z.B. 120×90':'Breite in cm',wert:S.vd?cm1(w)+'×'+cm1(d):cm1(w)});if(v==null)return;
 const m=String(v).split(/\s*[x×\/*; ]\s*/).filter(Boolean).map(num);if(!m.length||m.some(isNaN))return C.say('Mass nicht erkannt (z.B. 120×90).');
 C.say(setGr(e,S.vw?m[0]:null,S.vd&&m.length>1?m[1]:null))}
C.symbole2.groesse=groesse;C.symbole2.setGr=setGr;
H.ctx=H.ctx||[];
H.ctx.push(x=>{const id=typeof x==='string'?x:(x&&x.id)||C.sel;if(!isSym(id))return[];const S=SYM[(C.findAny(id)||{}).s];if(!S||!(S.vw||S.vd))return[];return[{t:'Grösse ändern …',f:()=>groesse(id)}]});
H.commands.push(s=>{if(!isSym(C.sel))return;const m=s.match(/^(?:grösse|groesse|mass)\s+(\d+(?:[.,]\d+)?)\s*(?:[x×\/*]\s*(\d+(?:[.,]\d+)?))?$/);if(!m)return;
 const e=C.findAny(C.sel),S=e&&SYM[e.s];if(!S||!(S.vw||S.vd))return 'Dieses Symbol hat eine feste Grösse.';return setGr(e,S.vw?num(m[1]):null,S.vd&&m[2]?num(m[2]):null)});
}
