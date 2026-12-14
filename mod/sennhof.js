// mod:sennhof – Sanitärsymbole zeitgemäss (Christian 14.12.2026: «… als Vorlage für die Symbole zum Einfügen, damit diese etwas moderner
// und korrekter daher kommen»). Nach den Draufsichten der Masszeichnungen (Sanitas Troesch): klare Umrisse mit echten Massen, Innenbecken,
// kleiner Hinweis auf die Armatur, keine Zierlinien. Alle Symbole sind parametrisch (pd:1): draw(w,d) zeichnet mit den echten Massen eines
// Produkts aus der Apparateliste (mod/sanitas.js), ohne Verzerren. Namen/IDs der bestehenden Symbole bleiben; neu: Waschtisch mit Möbel,
// Waschtrog. Strich: Umriss 0.25 mm, Innenbecken/Details 0.13 mm, verdeckt (Möbel unter dem Becken) gestrichelt (thin=2).
// Die Apparateliste selbst (Offerte, Masszeichnungen, Profishop) steht in mod/sanitas.js und mod/sennhof-offerte.js.
const C=window.CAD;
const Z=C.SYMB;
if(Z&&Z.SYM){const SYM=Z.SYM;
 const R=(x,y,w,h,thin,rr)=>['r',x,y,w,h,thin,rr||0],L=(pts,zu,thin)=>['l',pts,zu,thin],E=(cx,cy,rx,ry,thin)=>['e',cx,cy,rx,ry,thin],K=(cx,cy,r,thin=1)=>['c',cx,cy,r,thin],F=pts=>['f',pts];
 const BX=(x0,y0,x1,y1,z0,z1,c)=>['b',x0,y0,x1,y1,z0,z1,c],WE=0xfafafa,MO=0xf2f0ec;
 const arc=(cx,cy,rx,ry,a0,a1,n=18)=>{const o=[];for(let i=0;i<=n;i++){const t=(a0+(a1-a0)*i/n)*Math.PI/180;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return o};
 const mn=Math.min,mx=Math.max;
 // Rechteck mit zwei verschiedenen Eckradien links/rechts (Wanne: Fussende eng, Kopfende weit)
 function rr2(x0,y0,x1,y1,rl,rr){return[...arc(x1-rr,y0+rr,rr,rr,-90,0,8),...arc(x1-rr,y1-rr,rr,rr,0,90,8),...arc(x0+rl,y1-rl,rl,rl,90,180,8),...arc(x0+rl,y0+rl,rl,rl,180,270,8)]}
 // Armatur: kleiner Kreis (Hahnloch/Wandbatterie) mit Auslauf zum Becken
 const arm=(x,y,y2)=>[K(x,y,.016),L([[x,y+.016],[x,y2]],0,1)];

 // WC wandhängend: Vorwand (Installationselement) mit Betätigungsplatte, Schüssel nach Masszeichnung (Breite ≈ 36, Ausladung ≈ 54–56)
 function wc(w,d){const b=d>=.62?mn(.15,d-.47):0,Lg=d-b,bw=b?mn(.37,w-.04):w,cx=w/2,x0=cx-bw/2,x1=cx+bw/2,yk=b+Lg*.32,o=[];
  if(b)o.push(R(0,0,w,b,0),R(cx-.11,b,.22,.012,1));
  o.push(L([[x0,b],[x0,yk],...arc(cx,yk,bw/2,b+Lg-yk,180,0,24).slice(1,-1),[x1,yk],[x1,b]],1,0));
  o.push(E(cx,b+Lg*.6,bw*.29,Lg*.3,1),L([[x0+.03,b+.05],[x1-.03,b+.05]],0,1));// Öffnung, Sitzscharnier
  return o}
 // Waschtisch: Platte mit kleinem Radius, Innenbecken, Hahnloch mit Auslauf, Ablauf. n Becken; Möbel darunter verdeckt (gestrichelt)
 function wt(w,d,n=1,moe=false){const o=[R(0,0,w,d,0,.015)],bw=w/n;
  for(let i=0;i<n;i++){const cx=bw*i+bw/2,m=mn(.06,bw*.11),y0=mn(.11,d*.25),y1=d-mn(.045,d*.1),bx=bw*i+m,bb=bw-2*m;
   o.push(R(bx,y0,bb,y1-y0,1,mn(.08,bb*.22,(y1-y0)*.4)),...arm(cx,y0*.5,y0+.035),K(cx,y0+(y1-y0)*.55,.015))}
  if(moe){const mw=mx(.2,w-.04),md=mx(.2,d-.025);o.push(R((w-mw)/2,0,mw,md,2))}
  return o}
 // Dusche bodeneben mit Rinne an der Wand: Fläche dünn, Rinne mit Rost, Gefälle zur Rinne, Glaswand 8–10 mm auf einer Seite
 function du(w,d){const o=[R(0,0,w,d,1)],rl=mx(.2,w-.16);
  o.push(R((w-rl)/2,.03,rl,.055,1),L([[(w-rl)/2+.02,.0575],[(w+rl)/2-.02,.0575]],0,1));
  const ax=w/2,ay=mn(d*.62,d-.12);o.push(L([[ax,ay],[ax,.16]],0,1),F([[ax,.115],[ax-.022,.165],[ax+.022,.165]]));
  o.push(R(w-.01,d*.32,.01,d*.68,0));return o}
 // Badewanne: Wannenrand, Innenwanne mit engem Fussende (Ablauf) und weitem Kopfende, Armatur an der Wand beim Ablauf
 function wa(w,d){const m=mn(.05,d*.07),y0=m,y1=d-m,x0=m,x1=w-m,hh=y1-y0,o=[R(0,0,w,d,0,.02)];
  o.push(L(rr2(x0,y0,x1,y1,mn(.07,hh*.25),mn(hh*.45,.3)),1,1));const xa=x0+mn(.13,w*.08);o.push(K(xa,d/2,.022),R(xa-.05,0,.1,.022,1));return o}
 // Waschtrog: kräftiger Rand, tiefes Becken, Standrohrventil hinten Mitte, Wandbatterie
 function tr(w,d){const m=mn(.04,w*.08),o=[R(0,0,w,d,0,.012),R(m,.055,w-2*m,d-.055-m,1,.025)];o.push(K(w/2,.1,.018),R(w/2-.045,0,.09,.02,1));return o}
 // Urinal: gerade Rückseite, runde Vorderkante, Becken, Spülung
 function ur(w,d){const yk=d*.38;return[L([[0,0],[0,yk],...arc(w/2,yk,w/2,d-yk,180,0,20).slice(1,-1),[w,yk],[w,0]],1,0),E(w/2,d*.52,w*.3,d*.3,1),K(w/2,.045,.015)]}
 // Küchenspüle: Einbaurand dünn, Becken, Ablauf, Armatur mit Auslauf, Abtropffläche mit wenigen Rillen
 function sp(w,d){const o=[R(0,0,w,d,1,.02)],m=.04,two=w>=.75,bw=two?mn(.45,w*.5):w-2*m,y0=.07,y1=d-.05,cx=m+bw/2;
  o.push(R(m,y0,bw,y1-y0,0,.045),K(cx,y0+(y1-y0)*.5,.022),...arm(cx,.035,y0+.06));
  if(two){const a=m+bw+.05,b=w-m;const n=mx(2,mn(5,Math.floor((b-a)/.07)));for(let i=0;i<n;i++){const x=a+(b-a)*(i+.5)/n;o.push(L([[x,y0+.03],[x,y1-.03]],0,1))}}
  return o}
 const put=(k,f,ex={})=>{const S=SYM[k];if(!S)return;S.draw=f;S.pd=1;Object.assign(S,ex)};
 put('wc',(w,d)=>wc(w,d));
 put('lavabo',(w,d)=>wt(w,d,1));
 put('lavabo2',(w,d)=>wt(w,d,2));
 put('dusche',(w,d)=>du(w,d));put('dusche120',(w,d)=>du(w,d));
 put('wanne',(w,d)=>wa(w,d));
 put('urinal',(w,d)=>ur(w,d));
 put('spuele',(w,d)=>sp(w,d));
 // neu
 SYM.lavabom={g:'Sanitär',n:'Waschtisch 60/47 mit Möbel',w:.6,d:.47,wand:1,sy:1,pd:1,draw:(w,d)=>wt(w,d,1,true),b3:(w)=>[BX(.02,0,w-.02,.445,.4,.85,MO),BX(0,0,w,.47,.85,.87,WE)]};
 SYM.trog={g:'Sanitär',n:'Waschtrog 55/45',w:.55,d:.455,wand:1,sy:1,pd:1,draw:(w,d)=>tr(w,d),b3:(w)=>[BX(0,0,w,.455,.55,.9,WE)]};
 C.sennhof={wc,wt,du,wa,tr,ur,sp};
}
