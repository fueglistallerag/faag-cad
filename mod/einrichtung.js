// mod:einrichtung – Bibliothek Wohnung, Deko, Bad und Küche, Technik, Brandschutz, Personen, Gartenmöbel, Baustelle
// (Christian 23.12.2026: «Bibliothek ok so ergänzen allenfalls auch noch mit etwas Deko, Ständerlampe, Vasen, Blumenstrauss in Vase (dies für die
// 3D realistischen Bilder)», «Batteriespeicher», «Kran und Bauzaun etc. haben wir in Bauzentro schon und könnte von dort übernommen werden»,
// «Gartenmöbel und Personen auch gleich»). Technik der Tabelle: mod/aussen.js (dr = Grundriss, ko = Körper, Flags dort beschrieben), dazu:
// innen = steht auf dem Geschossboden, nicht in Situation, Fassade und Schnitt (sch = doch); auf = Deko, steht auf dem Möbel darunter; platte = Höhe der
// Abstellfläche; nosit = nicht in der Situation; fb = feste Farbe (Baustelle); rr = Radius (Kran); rb = Mass je Stück einer Reihe eintippbar.
// Alle Grössen sind übliche Masse und eintippbar; massgebend ist das gewählte Gerät.
const C=window.CAD,H=C.HOOKS,A=C.aussen,{Q,R,L,K,T,F,rund,teile}=A.form;
const HO=0xc8a27a,HD=0x8f6c4c,WE=0xf7f7f5,SW=0x2a2b2d,ME=0x8d9297,ST=0x8a9bb0,STD=0x6f7f93,GL=0xcfe3ea,GR=0x5f8a45,GD=0x4a7038,TO=0xb0714c,KE=0xe9e2d6,RO=0xc0392b,GU=0x2e7d4f,HG=0xe4e6e6,CH=0xc9cdd1;
const G=(p,thin,o)=>['g',p,thin,o||.18],EL=(x,y,rx,ry,thin)=>['e',x,y,rx,ry,thin];
const RK=(x,y,P,c,o)=>Object.assign({r:[x,y,P],c},o);// Drehkörper: Profil [[Radius, Höhe] …] von unten nach oben
const KU=(x,y,z,r,rz,c)=>({k:[x,y,z,r,rz],c});
const beine=(w,d,z,h,s,c)=>[[.04,.04],[w-.04-s,.04],[.04,d-.04-s],[w-.04-s,d-.04-s]].map(([x,y])=>Q(x,y,x+s,y+s,z,z+h,c));
const kreuz=(x,y,r,t)=>[L([[x-r,y],[x+r,y]],0,t),L([[x,y-r],[x,y+r]],0,t)];

/* ================= Wohnung ================= */
const WOHNEN={
 cheminee:{g:'Möbel',n:'Cheminée',kw:'kamin feuer feuerstelle',w:1.2,d:.6,vw:1,vd:1,wand:1,einbau:1,innen:1,sch:1,h:[2.4,1,6],dr:(w,d)=>[R(0,0,w,d,0),L([[.15,d],[.25,.15],[w-.25,.15],[w-.15,d]],0,0),L([[.15,d-.03],[w-.15,d-.03]],0,1)],
  ko:(w,d,h,t)=>{const z=t(0,0);return[Q(0,0,w,.12,z,z+h,WE),Q(0,.12,.15,d,z,z+h,WE),Q(w-.15,.12,w,d,z,z+h,WE),Q(.15,.12,w-.15,d,z,z+.35,WE),Q(.15,.12,w-.15,d,z+.95,z+h,WE),Q(.15,.12,w-.15,.14,z+.35,z+.95,SW),Q(.15,d-.02,w-.15,d-.01,z+.35,z+.95,0x3a3f42),...[0,1,2].map(i=>Q(.35+i*.08,.22+i*.06,w-.35-i*.08,.29+i*.06,z+.35+i*.05,z+.42+i*.05,HD))]},info:'Kamin über Dach: Werkzeug «Dachaufbau».'},
 ofen:{g:'Möbel',n:'Cheminéeofen',kw:'schwedenofen holzofen feuer',w:.5,quad:1,wand:1,einbau:1,innen:1,h:[1.2,.6,2],wl:'Durchmesser',dr:w=>[K(w/2,w/2,w/2,0),K(w/2,w/2,.075,1),L([[w*.2,w*.9],[w*.8,w*.9]],0,1)],
  ko:(w,d,h,t)=>{const z=t(0,0),r=w/2;return[RK(r,r,[[0,z],[r,z],[r,z+h],[0,z+h]],SW),Q(r-.14,w-.03,r+.14,w+.005,z+h*.42,z+h*.8,0x6b5040)]},info:'Rauchrohr nicht enthalten. Kamin über Dach: Werkzeug «Dachaufbau».'},
 garderobe:{g:'Möbel',n:'Garderobe',kw:'kleider haken mantel entree',w:1.2,d:.4,vw:1,vd:1,wand:1,einbau:1,innen:1,dr:(w,d)=>[R(0,0,w,d,0),L([[.04,d/2],[w-.04,d/2]],0,1),...teile(w-.2,.12).map(([a])=>L([[a+.14,d*.18],[a+.14,d*.82]],0,1))],
  ko:(w,d,h,t)=>{const z=t(0,0);return[Q(0,0,w,.03,z+.45,z+1.95,HO),Q(0,0,w,d,z+1.95,z+1.98,HO),Q(0,0,w,d,z+.42,z+.45,HO),Q(0,0,.03,d,z,z+.42,HO),Q(w-.03,0,w,d,z,z+.42,HO),...teile(w-.2,.2).map(([a])=>Q(a+.18,.03,a+.2,.1,z+1.65,z+1.67,SW))]}},
 schreibtisch:{g:'Möbel',n:'Schreibtisch',kw:'büro homeoffice arbeitsplatz pult',w:1.4,d:.7,vw:1,vd:1,wand:1,innen:1,platte:.74,dr:(w,d)=>[R(0,0,w,d,0),R(w/2-.3,.12,.6,.04,1),R(w/2-.22,d-.26,.44,.14,1)],
  ko:(w,d,h,t)=>{const z=t(0,0);return[Q(0,0,w,d,z+.71,z+.74,HO),...beine(w,d,z,.71,.05,SW),Q(w/2-.1,.08,w/2+.1,.24,z+.74,z+.75,SW),Q(w/2-.02,.11,w/2+.02,.14,z+.75,z+.95,SW),Q(w/2-.3,.13,w/2+.3,.16,z+.87,z+1.22,SW),Q(w/2-.22,d-.26,w/2+.22,d-.12,z+.74,z+.755,HG)]}},
 buerostuhl:{g:'Möbel',n:'Bürostuhl',kw:'drehstuhl schreibtisch',w:.6,d:.6,innen:1,dr:(w,d)=>[R(.06,.06,w-.12,d-.1,1,.1),R(.09,0,w-.18,.07,0,.03)],ko:(w,d,h,t)=>{const z=t(0,0),m=w/2;return[Q(m-.28,m-.03,m+.28,m+.03,z+.04,z+.08,SW),Q(m-.03,m-.28,m+.03,m+.28,z+.04,z+.08,SW),rund(m,m,.03,z+.08,z+.42,ME),Q(.06,.08,w-.06,d-.04,z+.42,z+.5,SW),Q(.1,.02,w-.1,.08,z+.55,z+1.05,SW)]}},
 kinderbett:{g:'Möbel',n:'Kinderbett 70/140',kw:'gitterbett baby kinderzimmer',w:.76,d:1.46,wand:1,innen:1,dr:(w,d)=>[R(0,0,w,d,0),R(.03,.03,w-.06,d-.06,1),R(.13,.08,w-.26,.28,1,.04)],
  ko:(w,d,h,t)=>{const z=t(0,0),o=[Q(.03,.03,w-.03,d-.03,z+.3,z+.42,WE),Q(.13,.08,w-.13,.34,z+.42,z+.48,KE)];for(const y of [0,d-.03])o.push(Q(0,y,w,y+.03,z,z+.9,HO));for(const x of [0,w-.03]){o.push(Q(x,.03,x+.03,d-.03,z+.86,z+.9,HO),Q(x,.03,x+.03,d-.03,z+.24,z+.28,HO));for(const [a] of teile(d-.06,.09).slice(1))o.push(Q(x+.008,.03+a,x+.022,.045+a,z+.28,z+.86,HO))}return o}},
 sessel:{g:'Möbel',n:'Sessel 85/85',kw:'fauteuil polster lounge',w:.85,d:.85,wand:1,innen:1,dr:(w,d)=>[R(0,0,w,d,0,.05),L([[.16,d],[.16,.18],[w-.16,.18],[w-.16,d]],0,1)],ko:(w,d,h,t)=>{const z=t(0,0);return[Q(.16,.18,w-.16,d,z+.1,z+.43,ST),Q(0,0,w,.18,z+.1,z+.82,STD),Q(0,.18,.16,d,z+.1,z+.6,STD),Q(w-.16,.18,w,d,z+.1,z+.6,STD),...beine(w,d,z,.1,.04,HD)]}},
 couchtisch:{g:'Möbel',n:'Couchtisch',kw:'salontisch clubtisch beistelltisch sofa',w:1.1,d:.6,vw:1,vd:1,innen:1,platte:.42,dr:(w,d)=>[R(0,0,w,d,0)],ko:(w,d,h,t)=>{const z=t(0,0);return[Q(0,0,w,d,z+.38,z+.42,HO),...beine(w,d,z,.38,.05,HD)]}},
 nachttisch:{g:'Möbel',n:'Nachttisch',kw:'bett schlafzimmer',w:.45,d:.4,vw:1,vd:1,wand:1,innen:1,platte:.5,dr:(w,d)=>[R(0,0,w,d,0),L([[0,d-.04],[w,d-.04]],0,1)],ko:(w,d,h,t)=>{const z=t(0,0);return[Q(0,0,w,d-.02,z+.12,z+.5,HO),Q(.02,d-.02,w-.02,d,z+.14,z+.3,WE),Q(.02,d-.02,w-.02,d,z+.32,z+.48,WE),...beine(w,d,z,.12,.03,HD)]}},
 regal:{g:'Möbel',n:'Büchergestell',kw:'regal bücherregal gestell',w:1,d:.3,vw:1,vd:1,wand:1,innen:1,h:[2,.4,3],dr:(w,d)=>[R(0,0,w,d,0),L([[0,0],[w,d]],0,1)],ko:(w,d,h,t)=>{const z=t(0,0),n=Math.max(1,Math.round(h/.35)),o=[Q(0,0,.02,d,z,z+h,WE),Q(w-.02,0,w,d,z,z+h,WE),Q(.02,0,w-.02,.01,z,z+h,WE)],FB=[0x7a4b3a,0x355a78,0xd8c9a8,0x4f6f58,0x9a9488];
   for(let i=0;i<=n;i++){const y=z+(h-.02)*i/n;o.push(Q(.02,.01,w-.02,d,y,y+.02,WE));if(i<n){let x=.04;for(let j=0;x<w*.72;j++){const b=.022+.008*((i*3+j*5)%4),hb=Math.min((h-.02)/n-.05,.19+.02*((i+j*3)%4));o.push(Q(x,.05,x+b,d-.05,y+.02,y+.02+hb,FB[(i*2+j)%5]));x+=b+.002}}}return o}},
 kellerabteil:{g:'Möbel',n:'Kellerabteile (Lattenwände)',kw:'keller abteil estrich lattenrost verschlag',rh:2,rb:['Breite je Abteil',.8,8],d:2.5,vd:1,lin:1,einbau:1,innen:1,nn:['Abteile',3,1,40],h:[2.2,1.5,3.5],dr:(w,d,n)=>{const o=[R(0,0,w,d,0)],b=w/n;for(let i=0;i<n;i++){if(i)o.push(L([[b*i,0],[b*i,d]],0,0));const x=b*i+.08,s=Math.min(.8,b-.16);o.push(L([[x,d],[x,d+s]],0,1),L(Array.from({length:9},(_,j)=>[x+s*Math.sin(j*Math.PI/16),d+s*Math.cos(j*Math.PI/16)]),0,1),T(b*(i+.5),d/2,(b*d).toFixed(1)+' m²'))}return o},
  ko:(w,d,h,t,n)=>{const z=t(0,0),o=[],b=w/n,LA=(x0,y0,x1,y1)=>{const l=Math.max(x1-x0,y1-y0),q=x1-x0>y1-y0;for(const [a] of teile(l,.1))o.push(q?Q(x0+a,y0,x0+a+.06,y0+.02,z+.05,z+h,HO):Q(x0,y0+a,x0+.02,y0+a+.06,z+.05,z+h,HO));for(const y of [.3,h-.3])o.push(q?Q(x0,y0-.03,x1,y0,z+y,z+y+.06,HD):Q(x0-.03,y0,x0,y1,z+y,z+y+.06,HD))};LA(0,d-.03,w,d);for(let i=1;i<n;i++)LA(b*i-.01,.05,b*i+.01,d-.05);return o},info:'Gezeichnet sind Front und Trennwände. Seiten und Rückwand bilden die Kellerwände.'}
};

/* ================= Deko (3D-Bilder) ================= */
const vase=(x,y,z,r,h,c)=>RK(x,y,[[0,z],[r*.55,z],[r*.95,z+h*.3],[r,z+h*.45],[r*.7,z+h*.75],[r*.42,z+h*.9],[r*.5,z+h],[r*.4,z+h],[0,z+h*.9]],c);
const DEKO={
 staenderlampe:{g:'Deko',n:'Ständerlampe',kw:'stehlampe leuchte licht wohnzimmer',w:.4,quad:1,innen:1,h:[1.6,1,2.2],wl:'Durchmesser',dr:w=>[K(w/2,w/2,w/2,0),...kreuz(w/2,w/2,w/2,1)],ko:(w,d,h,t)=>{const z=t(0,0),r=w/2;return[RK(r,r,[[0,z],[.14,z],[.14,z+.02],[.012,z+.03],[.012,z+h-.05],[0,z+h-.05]],SW),RK(r,r,[[r,z+h-.28],[r*.72,z+h]],0xf3ead6)]}},
 tischlampe:{g:'Deko',n:'Tischlampe',kw:'leuchte licht nachttisch',w:.28,quad:1,innen:1,auf:1,h:[.45,.2,.9],wl:'Durchmesser',dr:w=>[K(w/2,w/2,w/2,0),...kreuz(w/2,w/2,w/2,1)],ko:(w,d,h,t)=>{const z=t(0,0),r=w/2;return[vase(r,r,z,r*.6,h*.6,0x7f9aa0),RK(r,r,[[r,z+h*.55],[r*.65,z+h]],0xf3ead6)]}},
 gedeck:{g:'Deko',n:'Gedeck (Teller, Schale, Glas, Besteck)',kw:'geschirr teller glas besteck tisch decken',w:.42,d:.3,innen:1,auf:1,h:[.13,.1,.2],dr:(w,d)=>[K(w/2,d/2,.135,0),K(w/2,d/2,.075,1),K(w/2+.17,d/2-.1,.035,1)],
  ko:(w,d,h,t)=>{const x=w/2,y=d/2,z=t(0,0),W=0xf1efea,S=0xb9bcc0,o=[RK(x,y,[[0,z],[.08,z],[.135,z+.014],[.135,z+.018],[.08,z+.006],[0,z+.006]],W),RK(x,y,[[0,z+.007],[.035,z+.007],[.07,z+.05],[.066,z+.05],[.034,z+.013],[0,z+.013]],0x8b8f8c),RK(x+.17,y-.1,[[0,z],[.028,z],[.034,z+h*.8],[.031,z+h*.8],[.026,z+.006],[0,z+.006]],0xdfe6e6)];for(const q of[-.165,.155,.172])o.push(Q(x+q-.004,y-.07,x+q+.004,y+.1,z,z+.003,S));return o}},
 vase:{g:'Deko',n:'Vase',kw:'deko keramik',w:.18,quad:1,innen:1,auf:1,h:[.3,.08,1.2],wl:'Durchmesser',dr:w=>[K(w/2,w/2,w/2,0),K(w/2,w/2,w/4,1)],ko:(w,d,h,t)=>[vase(w/2,w/2,t(0,0),w/2,h,0x5d7f86)]},
 bodenvase:{g:'Deko',n:'Bodenvase mit Zweigen',kw:'deko keramik gräser',w:.35,quad:1,innen:1,h:[1.4,.6,2.2],wl:'Durchmesser',dr:w=>[K(w/2,w/2,w/2,0),K(w/2,w/2,w/4,1)],ko:(w,d,h,t)=>{const z=t(0,0),r=w/2,o=[vase(r,r,z,r,h*.45,0xd9d2c5)];for(let i=0;i<7;i++){const a=i*2.4,k=.05+.025*(i%3);for(let j=0;j<6;j++){const q=j/6,x=r+k*q*4*Math.cos(a)*.6,y=r+k*q*4*Math.sin(a)*.6;o.push(Q(x-.004,y-.004,x+.012,y+.012,z+h*(.42+.55*q),z+h*(.42+.55*(q+1/6)),0xa58b5f))}o.push(KU(r+k*2.4*Math.cos(a),r+k*2.4*Math.sin(a),z+h*.93,.022,h*.07,0xc9b28a))}return o}},
 blumenstrauss:{g:'Deko',n:'Blumenstrauss in Vase',kw:'blumen deko rosen tulpen',w:.34,quad:1,innen:1,auf:1,h:[.5,.2,1],wl:'Durchmesser',dr:w=>[L(Array.from({length:40},(_,i)=>{const a=i*Math.PI/20,q=w/2*(.88+.12*Math.cos(8*a));return[w/2+q*Math.cos(a),w/2+q*Math.sin(a)]}),1,0),K(w/2,w/2,w*.16,1)],
  ko:(w,d,h,t)=>{const z=t(0,0),r=w/2,o=[vase(r,r,z,w*.2,h*.5,0xe8ecec),KU(r,r,z+h*.62,r*.72,h*.16,GD)],BL=[0xd9566b,0xf2c14e,0xf4efe6,0xb565a7,0xe98a52];for(let i=0;i<17;i++){const q=Math.sqrt((i+.5)/17),a=i*2.39996,x=r+q*r*.82*Math.cos(a),y=r+q*r*.82*Math.sin(a),v=z+h*(.93-.24*q*q),s=w*.085;o.push(Q(x-.003,y-.003,x+.003,y+.003,z+h*.6,v,GR),KU(x,y,v,s,s*.75,BL[i%5]),KU(x,y,v+s*.6,s*.35,s*.25,0xf0d890))}return o}},
 pflanze:{g:'Deko',n:'Topfpflanze',kw:'zimmerpflanze grün palme',w:.7,quad:1,innen:1,h:[1.4,.3,3],wl:'Durchmesser',dr:w=>{const o=[K(w/2,w/2,Math.min(.18,w*.28),0)];for(let i=0;i<9;i++){const a=i*Math.PI*2/9,r=w/2,c=Math.cos(a),s=Math.sin(a);o.push(L([[r,r],[r+r*.55*c-r*.14*s,r+r*.55*s+r*.14*c],[r+r*c,r+r*s],[r+r*.55*c+r*.14*s,r+r*.55*s-r*.14*c]],1,1))}return o},
  ko:(w,d,h,t)=>{const z=t(0,0),r=w/2,p=Math.min(.18,w*.28),hp=Math.min(.35,h*.3),o=[RK(r,r,[[0,z],[p*.75,z],[p,z+hp],[p*.88,z+hp],[p*.88,z+hp-.03],[0,z+hp-.03]],TO)];for(let i=0;i<14;i++){const a=i*2.39996,hh=h*(.55+.45*((i*5)%14)/13),R1=(r-.08)*(1.15-hh/h*.7),n=5;for(let j=0;j<n;j++){const q0=j/n,x=r+R1*q0*q0*Math.cos(a),y=r+R1*q0*q0*Math.sin(a);o.push(Q(x-.005,y-.005,x+.007,y+.007,z+hp-.03+(hh-hp)*q0,z+hp-.03+(hh-hp)*(q0+1/n),GD))}o.push(KU(r+R1*Math.cos(a),r+R1*Math.sin(a),z+hh-.05,.075,.13,i%3?GR:GD))}return o}},
 teppich:{g:'Deko',n:'Teppich',kw:'wohnzimmer boden',w:2.4,d:1.7,vw:1,vd:1,fl:1,innen:1,dr:(w,d)=>[R(0,0,w,d,1),R(.1,.1,w-.2,d-.2,1)],ko:(w,d,h,t)=>{const z=t(0,0);return[Q(0,0,w,d,z+.002,z+.012,0xb9b0a2),Q(.1,.1,w-.1,d-.1,z+.012,z+.014,0xd6cfc3)]}},
 bild:{g:'Deko',n:'Bild an der Wand',kw:'gemälde kunst rahmen',w:1,d:.04,vw:1,wand:1,innen:1,h:[.7,.2,2.4],dr:(w,d)=>[R(0,0,w,d,0)],ko:(w,d,h,t)=>{const z=t(0,0)+1.55-h/2;return[Q(0,0,w,.03,z,z+h,SW),Q(.03,.03,w-.03,.034,z+.03,z+h-.03,WE),Q(w*.18,.034,w*.55,.036,z+h*.25,z+h*.7,0xc9773f),Q(w*.45,.036,w*.82,.038,z+h*.2,z+h*.5,0x3f6275)]},info:'Bildmitte 1.55 m ab Boden.'}
};

/* ================= Bad und Küche ================= */
const BADKUECHE={
 spiegelschrank:{g:'Sanitär',n:'Spiegelschrank',kw:'spiegel bad waschtisch',w:.8,d:.15,vw:1,wand:1,innen:1,h:[.7,.4,1.4],dr:(w,d)=>[R(0,0,w,d,2),...teile(w,.4).slice(1).map(([a])=>L([[a,0],[a,d]],0,2))],ko:(w,d,h,t)=>{const z=t(0,0)+1.2;return[Q(0,0,w,d-.02,z,z+h,WE),...teile(w,.4).map(([a,b])=>Q(a+.002,d-.02,b-.002,d,z,z+h,GL)),Q(.05,d-.06,w-.05,d,z+h,z+h+.03,0xfff4d8)]},info:'Unterkante 1.20 m ab Boden.'},
 spiegel:{g:'Sanitär',n:'Spiegel',kw:'bad waschtisch',w:.8,d:.03,vw:1,wand:1,innen:1,h:[.9,.3,2],dr:(w,d)=>[R(0,0,w,d,0)],ko:(w,d,h,t)=>{const z=t(0,0)+1.05;return[Q(0,0,w,d,z,z+h,GL)]},info:'Unterkante 1.05 m ab Boden.'},
 handtuchradiator:{g:'Sanitär',n:'Handtuchradiator',kw:'heizkörper bad radiator',w:.5,d:.1,vw:1,wand:1,einbau:1,innen:1,h:[1.2,.5,2],dr:(w,d)=>[R(0,.03,w,d-.03,0),L([[.03,0],[.03,.03]],0,1),L([[w-.03,0],[w-.03,.03]],0,1)],ko:(w,d,h,t)=>{const z=t(0,0)+.5,o=[Q(0,.05,.03,.08,z,z+h,WE),Q(w-.03,.05,w,.08,z,z+h,WE)];for(const [a] of teile(h,.07))if(Math.floor(a/.35)%1.5!==1)o.push(Q(.03,.055,w-.03,.08,z+a+.02,z+a+.045,WE));return o}},
 duschtrennwand:{g:'Sanitär',n:'Duschtrennwand Glas',kw:'glaswand walk-in dusche',w:1,d:.01,lin:1,innen:1,h:[2,1,2.6],dr:(w,d)=>[R(0,0,w,d,0),L([[0,-.02],[0,.03]],0,0)],ko:(w,d,h,t)=>{const z=t(0,0);return[Q(0,0,w,d,z+.01,z+h,GL),Q(0,-.01,.02,d+.01,z,z+h,CH)]}},
 handtuchhalter:{g:'Sanitär',n:'Handtuchhalter',kw:'accessoires bad badetuch stange',w:.6,d:.08,vw:1,wand:1,innen:1,dr:(w,d)=>[L([[0,0],[0,d-.01],[w,d-.01],[w,0]],0,0)],ko:(w,d,h,t)=>{const z=t(0,0)+1;return[Q(0,0,.02,d,z,z+.02,CH),Q(w-.02,0,w,d,z,z+.02,CH),Q(0,d-.02,w,d,z,z+.02,CH),Q(w*.2,d-.03,w*.7,d+.005,z-.45,z+.025,0xdcd6cb)]}},
 papierhalter:{g:'Sanitär',n:'Papierhalter',kw:'accessoires wc rolle toilettenpapier',w:.15,d:.12,wand:1,innen:1,dr:(w,d)=>[R(0,.02,w,d-.02,0),L([[w/2,0],[w/2,.02]],0,1)],ko:(w,d,h,t)=>{const z=t(0,0)+.7;return[Q(0,0,w,.02,z,z+.12,CH),Q(.02,.02,w-.02,d,z,z+.1,WE)]}},
 dampfabzug:{g:'Küche',n:'Dampfabzug Wandhaube',kw:'abzugshaube dunstabzug kochfeld',w:.9,d:.5,vw:1,vd:1,wand:1,einbau:1,innen:1,h:[.8,.3,1.5],dr:(w,d)=>[R(0,0,w,d,2),R(w/2-.15,0,.3,.28,2)],ko:(w,d,h,t)=>{const z=t(0,0)+1.6;return[Q(0,0,w,d,z,z+.08,CH),Q(w/2-.15,0,w/2+.15,.28,z+.08,z+h,CH)]},info:'Unterkante 1.60 m ab Boden (70 cm über Abdeckung). Abstand nach Angabe des Geräts.'},
 hs_steamer:{g:'Küche',n:'Hochschrank mit Backofen und Steamer',kw:'steamer combair backofen dampfgarer',w:.6,d:.6,vw:1,wand:1,einbau:1,innen:1,h:[2.1,1.4,2.8],dr:(w,d)=>[R(0,0,w,d,0),L([[0,0],[w,d]],0,1),L([[w,0],[0,d]],0,1),L([[.06,d-.05],[w-.06,d-.05]],0,1)],ko:(w,d,h,t)=>{const z=t(0,0),V=[[.1,.62,WE],[1.7,h,WE]],G=[[.625,1.22],[1.24,1.695]].flatMap(q=>C.moebel.ofenK(WE,0,w,d,...q)).map(b=>Q(b[1],b[2],b[3],b[4],z+b[5],z+b[6],b[7]));return[Q(.003,0,w-.003,d-.025,z+.1,z+h,WE),Q(0,0,w,d-.06,z,z+.1,ME),...V.filter(v=>v[0]<h).map(v=>Q(.005,d-.02,w-.005,d,z+v[0],z+Math.min(h,v[1]),v[2])),...G]}},
 herdinsel:{g:'Küche',n:'Kücheninsel (Kochfeld, Spüle, Geräte)',kw:'kochinsel insel herd kochfeld spüle spülbecken geschirrspüler bar theke',w:2.4,d:1,vw:1,vd:1,einbau:1,innen:1,platte:.9,dr:(w,d)=>{const k=Math.min(.8,w-.2),x=w/2-k/2,y=d/2-.26,o=[R(0,0,w,d,0),R(x,y,k,.52,0)];for(const [a,b,r] of [[.24,.15,.09],[.76,.15,.07],[.24,.38,.07],[.76,.38,.09]])o.push(K(x+k*a,y+b,r,1));return o},
  ko:(w,d,h,t)=>{const z=t(0,0),k=Math.min(.8,w-.2);return[Q(.06,.06,w-.06,d-.06,z,z+.1,0x55524e),Q(.02,.02,w-.02,d-.02,z+.1,z+.86,0xeeeeec),Q(0,0,w,d,z+.86,z+.9,0x6f6a64),Q(w/2-k/2,d/2-.26,w/2+k/2,d/2+.26,z+.9,z+.905,0x1d1d1f)]},info:'Rechtsklick auf ein Modul tauscht es. Abstand zur Küchenzeile: Zahl im Plan anklicken.'}
};

/* ================= Technik ================= */
const kasten=(z0,c,c2)=>(w,d,h,t)=>{const z=t(0,0)+z0;return[Q(0,0,w,d-.01,z,z+h,c),Q(.03,d-.01,w-.03,d,z+.03,z+h-.03,c2||c)]};
const speicher=(w,d,h,t)=>{const z=t(0,0),r=w/2;return[RK(r,r,[[0,z],[r,z],[r,z+h-r*.35],[r*.7,z+h-r*.08],[0,z+h]],HG)]};
const HT='Haustechnik',GER='Grösse nach dem gewählten Gerät eintippen.';
const TECHNIK={
 wp_innen:{g:HT,n:'Wärmepumpe innen',kw:'wp heizung erdsonde sole wasser',w:.6,d:.7,vw:1,vd:1,wand:1,einbau:1,innen:1,h:[1.8,.6,2.4],dr:(w,d)=>[R(0,0,w,d,0),T(w/2,d/2,'WP')],ko:kasten(0,HG,WE),info:GER},
 boiler:{g:HT,n:'Boiler, Wassererwärmer',kw:'warmwasser speicher bww',w:.7,quad:1,innen:1,einbau:1,h:[1.9,.5,3],wl:'Durchmesser',dr:w=>[K(w/2,w/2,w/2,0),T(w/2,w/2,'BWW')],ko:speicher,info:GER},
 pufferspeicher:{g:HT,n:'Pufferspeicher Heizung',kw:'speicher heizung wärmespeicher',w:.8,quad:1,innen:1,einbau:1,h:[1.8,.5,3],wl:'Durchmesser',dr:w=>[K(w/2,w/2,w/2,0),T(w/2,w/2,'SP')],ko:speicher,info:GER},
 heizverteiler:{g:HT,n:'Heizverteiler (Bodenheizung)',kw:'fussbodenheizung bodenheizung hv verteilerkasten',w:.8,d:.12,vw:1,wand:1,einbau:1,innen:1,h:[.7,.4,1.2],dr:(w,d)=>[R(0,0,w,d,0),L([[0,d],[w,0]],0,1),T(w/2,d+C.pm(1.6),'HV')],ko:kasten(.3,WE),info:GER},
 heizkoerper:{g:HT,n:'Heizkörper',kw:'radiator heizwand',w:1,d:.1,vw:1,wand:1,einbau:1,innen:1,h:[.6,.2,2.2],dr:(w,d)=>[R(0,.03,w,d-.03,0),L([[0,.03+(d-.03)/2],[w,.03+(d-.03)/2]],0,1)],ko:(w,d,h,t)=>{const z=t(0,0)+.12;return[Q(0,.03,w,d-.01,z,z+h,WE),...teile(w,.05).map(([a])=>Q(a+.01,d-.01,a+.04,d,z+.03,z+h-.03,WE))]}},
 lueftung:{g:HT,n:'Komfortlüftung, Gerät',kw:'kwl kontrollierte wohnungslüftung lüftungsgerät wrg',w:.8,d:.6,vw:1,vd:1,wand:1,einbau:1,innen:1,h:[1,.25,2],dr:(w,d)=>[R(0,0,w,d,0),L([[0,0],[w,d]],0,1),L([[w,0],[0,d]],0,1),T(w/2,d+C.pm(1.6),'KWL')],ko:(w,d,h,t)=>{const z=t(0,0)+1;return[Q(0,0,w,d,z,z+h,HG),...[.14,.38,.62,.86].map(k=>rund(w*k,d*.5,.07,z+h,z+h+.2,ME))]},info:GER},
 batterie:{g:HT,n:'Batteriespeicher PV',kw:'batterie akku solar photovoltaik speicher',w:.7,d:.25,vw:1,vd:1,wand:1,einbau:1,innen:1,h:[1.3,.3,2.4],dr:(w,d)=>[R(0,0,w,d,0),T(w/2,d/2,'BAT')],ko:kasten(.1,WE,HG),info:GER+' Aufstellort und Brandschutz nach Angabe des Herstellers.'},
 wechselrichter:{g:HT,n:'Wechselrichter PV',kw:'solar photovoltaik inverter',w:.5,d:.2,vw:1,vd:1,wand:1,einbau:1,innen:1,h:[.6,.2,1.2],dr:(w,d)=>[R(0,0,w,d,0),T(w/2,d/2,'WR',1.6)],ko:kasten(1.2,WE,SW),info:GER},
 wallbox:{g:HT,n:'Ladestation Elektroauto',kw:'wallbox laden e-auto elektroauto',w:.3,d:.15,wand:1,einbau:1,nosit:1,vw:1,h:[.45,.2,1.6],dr:(w,d)=>[R(0,0,w,d,0,.03),T(w/2,d+C.pm(1.6),'LS')],ko:(w,d,h,t)=>{const z=t(w/2,d)+1;return[Q(0,0,w,d,z,z+h,SW),Q(.05,d,w-.05,d+.005,z+h*.6,z+h*.85,GU)]},info:GER}
};
const BS='Brandschutz',ROT='Brandschutz, Standort nach Brandschutzkonzept bzw. Feuerpolizei.';
const BRAND={
 rauchmelder:{g:BS,n:'Rauchwarnmelder',kw:'rauchmelder feuer alarm decke',w:.12,quad:1,innen:1,einbau:1,h:[2.4,1.8,6],hl:'Höhe ab Boden',dr:w=>[K(w/2,w/2,Math.max(w/2,C.pm(1.8)),0),T(w/2,w/2,'RM',1.6)],ko:(w,d,h,t)=>{const z=t(0,0)+h;return[RK(w/2,w/2,[[0,z-.05],[w*.35,z-.05],[w/2,z-.02],[w/2,z],[0,z]],WE)]},info:ROT},
 feuerloescher:{g:BS,n:'Handfeuerlöscher',kw:'feuerlöscher löschgerät',w:.2,d:.2,wand:1,innen:1,einbau:1,dr:(w,d)=>[K(w/2,d/2,w/2,0),T(w/2,d/2,'FL',1.6)],ko:(w,d,h,t)=>{const z=t(0,0)+.35;return[RK(w/2,d/2,[[0,z],[.08,z],[.08,z+.42],[.03,z+.5],[.03,z+.55],[0,z+.55]],RO),Q(w/2-.02,d/2-.02,w/2+.09,d/2+.02,z+.55,z+.59,SW)]},info:ROT},
 loeschposten:{g:BS,n:'Löschposten, Wasserlöschposten',kw:'hydrant schlauch feuerwehr',w:.7,d:.25,vw:1,vd:1,wand:1,innen:1,einbau:1,h:[.7,.4,1.8],dr:(w,d)=>[R(0,0,w,d,0),L([[0,0],[w,d]],0,1),T(w/2,d+C.pm(1.6),'LP')],ko:kasten(.8,RO,RO),info:ROT},
 handmelder:{g:BS,n:'Handfeuermelder',kw:'feuermelder alarm brandmelder taster',w:.12,d:.05,wand:1,innen:1,einbau:1,dr:(w,d)=>[R(0,0,w,d,0),T(w/2,d+C.pm(1.4),'HFM',1.6)],ko:(w,d,h,t)=>{const z=t(0,0)+1.4;return[Q(0,0,w,d,z-.06,z+.06,RO),Q(.03,d,w-.03,d+.003,z-.03,z+.03,WE)]},info:ROT},
 fluchtweg:{g:BS,n:'Rettungszeichen Fluchtweg',kw:'notausgang exit fluchtwegzeichen schild notleuchte',w:.3,d:.06,wand:1,innen:1,einbau:1,mirr:1,h:[2.2,1.8,5],hl:'Höhe ab Boden',dr:(w,d)=>[R(0,0,w,d,0),L([[.03,d+.08],[w-.03,d+.08]],0,0),L([[w-.1,d+.03],[w-.03,d+.08],[w-.1,d+.13]],0,0)],ko:(w,d,h,t)=>{const z=t(0,0)+h;return[Q(0,0,w,d,z,z+.15,GU),Q(w*.12,d,w*.3,d+.003,z+.03,z+.12,WE),Q(w*.42,d,w*.8,d+.003,z+.065,z+.085,WE)]},info:ROT}
};

/* ================= Personen, Gartenmöbel ================= */
// Figur aus Drehkörpern: Schuhe, Beine, Rumpf, Arme, Kopf; m = Mitte, sitz: Beine abgewinkelt
function figur(w,d,h,t,o){const z=t(w/2,d/2),k=h/1.75,x=w/2,y=o.sitz?d*.35:d/2,H0=o.sitz?.45-.82*k:0,q=[];const P=(u,v,r,z0,z1,c)=>q.push(RK(x+u*k,y+v*k,[[0,z0],[r*k,z0+.02*k],[r*.92*k,(z0+z1)/2],[r*.75*k,z1],[0,z1]],c));
 const zz=v=>z+H0+v*k;
 if(o.sitz){for(const s of [-.1,.1]){q.push(Q(x+(s-.07)*k,y-.02,x+(s+.07)*k,y+.45*k,z+.45,z+.45+.14*k,o.b));q.push(Q(x+(s-.055)*k,y+.33*k,x+(s+.055)*k,y+.45*k,z+.05,z+.46,o.b),Q(x+(s-.05)*k,y+.33*k,x+(s+.05)*k,y+.58*k,z,z+.07,SW))}}
 else for(const s of [-1,1]){const v=o.geht?s*.13:0;q.push(Q(x+(s*.09-.045)*k,y+(v-.08)*k,x+(s*.09+.045)*k,y+(v+.17)*k,z,z+.07*k,SW));for(let i=0;i<6;i++){const a=i/6;q.push(Q(x+(s*.09-.06-.012*a)*k,y+(v*(1-a)-.065)*k,x+(s*.09+.06+.012*a)*k,y+(v*(1-a)+.065)*k,z+(.06+.78*a)*k,z+(.06+.78*(a+1/6))*k,o.b))}}
 q.push(RK(x,y,[[0,zz(.8)],[.15*k,zz(.8)],[.135*k,zz(1.02)],[.175*k,zz(1.34)],[.12*k,zz(1.45)],[.05*k,zz(1.48)],[.05*k,zz(1.54)],[0,zz(1.54)]],o.o));
 for(const s of [-1,1]){const v=o.geht?-s*.1:o.sitz?.12:.02;for(let i=0;i<5;i++){const a=i/5;q.push(Q(x+(s*.215-.038)*k,y+(v*a-.04)*k,x+(s*.215+.038)*k,y+(v*a+.04)*k,zz(1.42-.12*(i+1)),zz(1.42-.12*i),i<4?o.o:0xe0b392))}}
 q.push(KU(x,y+.01*k,zz(1.63),.085*k,.12*k,0xe0b392),KU(x,y-.025*k,zz(1.67),.09*k,.1*k,o.haar));if(o.lang)q.push(KU(x,y-.06*k,zz(1.55),.08*k,.15*k,o.haar));for(const b of q)b.nur3=1;
 // Umriss für Fassade und Schnitt
 const U=o.sitz?[[.17,0],[.16,.45],[.21,.5],[.25,.62]]:[[.16,0],[.15,.05],[.155,.45],[.19,.8],[.25,.84]],P2=[[.255,1.1],[.25,1.36],[.17,1.46],[.055,1.5],[.055,1.54],[.09,1.6],[.095,1.68],[.06,1.74],[0,1.75]];
 q.push({r:[x,y,[...U.map(([r,v])=>[r*k,z+(o.sitz?v:v*k)]),...P2.map(([r,v])=>[r*k,zz(v)])]],ug:1,f:'#fff'});return q}
const figZ=(w,d)=>[EL(w/2,d/2,w*.48,d*.2,0),K(w/2,d/2+.02,.1,0)];
const PN='Personen';
const PERSONEN={
 person_a:{g:PN,n:'Person stehend, Hose',kw:'mensch mann figur massstab',w:.55,d:.45,nosit:1,h:[1.78,1,2.1],hl:'Grösse',dr:figZ,ko:(w,d,h,t)=>figur(w,d,h,t,{b:0x3b4657,o:0x7d95a8,haar:0x4a382c})},
 person_b:{g:PN,n:'Person stehend, lange Haare',kw:'mensch frau figur massstab',w:.52,d:.45,nosit:1,h:[1.68,1,2.1],hl:'Grösse',dr:figZ,ko:(w,d,h,t)=>figur(w,d,h,t,{b:0x54504c,o:0xb8705f,haar:0x6b4a2f,lang:1})},
 person_geht:{g:PN,n:'Person gehend',kw:'mensch figur massstab laufend',w:.55,d:.6,nosit:1,h:[1.74,1,2.1],hl:'Grösse',dr:figZ,ko:(w,d,h,t)=>figur(w,d,h,t,{b:0x6a6f63,o:0xe3ded3,haar:0x2e2a27,geht:1})},
 person_sitzt:{g:PN,n:'Person sitzend',kw:'mensch figur massstab stuhl',w:.55,d:.85,nosit:1,h:[1.72,1,2.1],hl:'Grösse stehend',dr:(w,d)=>[EL(w/2,d*.35,w*.48,.1,0),K(w/2,d*.35+.02,.1,0),R(w/2-.17,d*.35+.08,.13,.38,1,.04),R(w/2+.04,d*.35+.08,.13,.38,1,.04)],ko:(w,d,h,t)=>figur(w,d,h,t,{b:0x3f5163,o:0x9aa583,haar:0x54412f,sitz:1}),info:'Sitzhöhe 45 cm.'},
 person_kind:{g:PN,n:'Kind',kw:'mensch figur massstab kinder',w:.4,d:.35,nosit:1,h:[1.15,.7,1.6],hl:'Grösse',dr:(w,d)=>[EL(w/2,d/2,w*.48,d*.2,0),K(w/2,d/2+.02,.08,0)],ko:(w,d,h,t)=>figur(w,d,h,t,{b:0x4b6f8f,o:0xe0b04a,haar:0x7a5634})}
};
const GA='Gartenmöbel',gst=(x,y,s,z)=>[Q(x,y,x+.5,y+.5,z+.42,z+.45,ME),Q(x,s>0?y+.46:y,x+.5,s>0?y+.5:y+.04,z+.45,z+.88,ME),...[[.02,.02],[.45,.02],[.02,.45],[.45,.45]].map(([a,b])=>Q(x+a,y+b,x+a+.03,y+b+.03,z,z+.42,SW))];
const GARTEN={
 gartentisch:{g:GA,n:'Gartentisch mit 6 Stühlen',kw:'terrasse balkon sitzplatz stühle',w:2,d:2.1,nosit:1,dr:(w,d)=>{const o=[R(0,.55,w,d-1.1,0)];for(let i=0;i<3;i++){const x=w*(i+.5)/3-.25;o.push(R(x,0,.5,.5,1,.04),R(x,d-.5,.5,.5,1,.04))}return o},ko:(w,d,h,t)=>{const z=t(w/2,d/2),o=[Q(0,.55,w,d-.55,z+.71,z+.75,HO)];for(const x of [.08,w-.16])for(const y of [.63,d-.71])o.push(Q(x,y,x+.08,y+.08,z,z+.71,SW));for(let i=0;i<3;i++){const x=w*(i+.5)/3-.25;o.push(...gst(x,0,-1,z),...gst(x,d-.5,1,z))}return o},platte:.75},
 lounge:{g:GA,n:'Lounge-Sofa Garten',kw:'gartensofa terrasse balkon',w:2.4,d:.85,vw:1,nosit:1,wand:1,dr:(w,d)=>[R(0,0,w,d,0,.05),L([[.18,d],[.18,.2],[w-.18,.2],[w-.18,d]],0,1),...teile(w-.36,.7).slice(1).map(([a])=>L([[.18+a,.2],[.18+a,d]],0,1))],ko:(w,d,h,t)=>{const z=t(w/2,d/2);return[Q(0,0,w,d,z+.05,z+.25,SW),Q(0,0,w,.12,z+.25,z+.68,SW),Q(0,.12,.12,d,z+.25,z+.55,SW),Q(w-.12,.12,w,d,z+.25,z+.55,SW),...teile(w-.24,.75).flatMap(([a,b])=>[Q(.125+a,.14,.115+b,d,z+.25,z+.4,KE),Q(.14+a,.12,.1+b,.28,z+.4,z+.74,KE)])]}},
 liege:{g:GA,n:'Gartenliege',kw:'liegestuhl sonnenliege pool',w:.7,d:2,nosit:1,dr:(w,d)=>[R(0,0,w,d,0,.04),L([[0,.65],[w,.65]],0,1)],ko:(w,d,h,t)=>{const z=t(w/2,d/2),o=[Q(0,.6,w,d,z+.28,z+.33,HO),Q(.03,.62,w-.03,d-.02,z+.33,z+.4,KE)];for(let i=0;i<6;i++){const y=.6-.1*(i+1);o.push(Q(0,y,w,y+.1,z+.28+.075*(i+.5),z+.33+.075*(i+.5),HO),Q(.03,y,w-.03,y+.1,z+.33+.075*(i+.5),z+.4+.075*(i+.5),KE))}for(const y of [.65,d-.12])for(const x of [.02,w-.08])o.push(Q(x,y,x+.06,y+.06,z,z+.28,HD));return o}},
 sonnenschirm:{g:GA,n:'Sonnenschirm',kw:'schirm terrasse schatten',w:3,quad:1,nosit:1,h:[2.6,2,3.5],wl:'Durchmesser',dr:w=>{const r=w/2,P=Array.from({length:8},(_,i)=>[r+r*Math.cos(i*Math.PI/4+Math.PI/8),r+r*Math.sin(i*Math.PI/4+Math.PI/8)]);return[L(P,1,2),...P.map(p=>L([[r,r],p],0,2)),K(r,r,.25,0)]},ko:(w,d,h,t)=>{const r=w/2,z=t(r,r);return[RK(r,r,[[0,z],[.25,z],[.25,z+.08],[.025,z+.1],[.025,z+h-.02],[0,z+h-.02]],ME),RK(r,r,[[r,z+h-.5],[.02,z+h]],KE)]}},
 grill:{g:GA,n:'Grill',kw:'gasgrill terrasse feuer bbq',w:1.3,d:.6,nosit:1,wand:1,dr:(w,d)=>[R(0,.05,w,d-.1,1),R(w*.25,0,w*.5,d,0,.04)],ko:(w,d,h,t)=>{const z=t(w/2,d/2);return[Q(w*.27,.05,w*.73,d-.05,z+.05,z+.8,SW),Q(0,.08,w,d-.08,z+.84,z+.87,CH),Q(w*.25,0,w*.75,d,z+.8,z+1,SW),Q(w*.27,.06,w*.73,d-.06,z+1,z+1.18,ME),Q(w*.32,d,w*.68,d+.03,z+1.05,z+1.08,CH)]}},
 pflanztrog:{g:GA,n:'Pflanztrog',kw:'blumenkiste blumentrog topf terrasse balkon',w:1.2,d:.4,vd:1,lin:1,nosit:1,h:[.5,.2,1.2],hl:'Höhe Trog',dr:(w,d)=>[R(0,0,w,d,0),...teile(w,.35).map(([a,b])=>K((a+b)/2,d/2,Math.min(d*.38,(b-a)*.42),1))],ko:(w,d,h,t)=>{const z=t(w/2,d/2);return[Q(0,0,w,d,z,z+h,0x6d7072),...teile(w,.35).map(([a,b],i)=>KU((a+b)/2,d/2,z+h+.12,Math.min(d*.45,(b-a)*.55),.2+.05*(i%2),i%2?GR:GD))]}}
};

/* ================= Baustelle: Katalog von BAUZENTRO (Bauinstallationsplan, src/lib/bauinstallation.ts STARTKATALOG, Stand 23.12.2026) ================= */
// [Schlüssel, Name, Art, Farbe, Kürzel, Strich (0 voll, 3 gestrichelt, 4 strichpunktiert), Breite, Tiefe | Radius, Hinweis, Suchwörter]
const NC="Normcontainer: 10' 2.99 × 2.44 m, 20' 6.06 × 2.44 m.",OE='Bei Beanspruchung von öffentlichem Grund nach SN 640 886, mit Bewilligung der Gemeinde bzw. des Kantons.',BA='Böschungen, Baugrubensicherung und Absturzsicherungen gemäss BauAV.',SI='Baustellenentwässerung nach SIA 431: Absetzbecken und Neutralisation vor der Einleitstelle.',VV='Entsorgung mit Trennung der Fraktionen nach VVEA.',GW='Gewässerschutz: Betankung und Lagerung wassergefährdender Stoffe nur auf gesichertem Platz mit Auffangmöglichkeit.',GE='Gerüste: Lage, Zugänge und Fassadengerüst.',ZU='Lage, Breite, Sichtweiten und Anbindung an die Strasse angeben.';
const KATALOG=[
 ['kran','Kran','K','#ea580c','K',3,4.5,40,'Standort (Mast), Ausladung und Fundament. Überschwenken von Nachbarparzellen nur mit deren Zustimmung.','turmdrehkran ausleger'],
 ['mobilkran','Mobilkran','K','#c2410c','MK',3,0,20,'Standplatz und Schwenkbereich. Überschwenken von Nachbarparzellen nur mit deren Zustimmung.','pneukran'],
 ['bauzaun','Bauzaun','L','#111827','BZ',0,10,0,'Bauabschrankung: Verlauf, Höhe und Tore angeben.','abschrankung gitter'],
 ['bautor','Bautor','P','#111827','TOR',0,0,0,'Tor im Bauzaun, Breite angeben.','tor'],
 ['cont_bl',"Container 10' Bauleitung",'R','#0f766e','BL',0,2.99,2.44,NC,'baubüro'],
 ['cont_auf',"Container 20' Aufenthalt",'R','#0f766e','AUF',0,6.06,2.44,NC,'baracke'],
 ['cont_gar',"Container 20' Garderobe",'R','#0f766e','GAR',0,6.06,2.44,NC,'baracke'],
 ['cont_mag',"Container 20' Magazin",'R','#0f766e','MAG',0,6.06,2.44,NC,'lager'],
 ['bauwc','WC-Kabine (ToiToi)','R','#0369a1','WC',0,1.2,1.2,'WC-Anlage: ToiToi-Kabine 1.2 × 1.2 m.','baustellen-wc toilette'],
 ['cont_wc',"WC-Container 20'",'R','#0369a1','WC',0,6.06,2.44,'WC-Anlage als Container. '+NC,'toilette'],
 ['mulde','Mulde','R','#78716c','MU',0,6,2.5,VV,'abfall entsorgung'],
 ['zufahrt','Baustellenzufahrt','R','#0284c7','EIN',0,4,8,ZU,'einfahrt'],
 ['ausfahrt','Baustellenausfahrt','R','#0284c7','AUS',0,4,8,ZU,''],
 ['radwasch','Radwaschanlage / Reinigung','R','#0891b2','RWA',0,4,6,'Falls nötig: gegen die Verschmutzung öffentlicher Strassen.',''],
 ['signal','Signalisation','P','#f97316','S',0,0,0,OE,'verkehr tafel'],
 ['verkehr','Verkehrsführung','L','#f97316','VF',3,10,0,OE,''],
 ['oegrund','Öffentlicher Grund beansprucht','F','#f97316','ÖG',3,8,3,OE,'strasse trottoir'],
 ['fussgaenger','Fussgängerführung','L','#db2777','FG',3,10,0,'Sichere, möglichst hindernisfreie Umleitung; Markierung für Fussgänger.','trottoir umleitung'],
 ['baugrube','Baugrube','F','#a16207','BG',3,14,12,BA,'aushub'],
 ['absturz','Absturzsicherung','L','#a16207','AS',4,10,0,BA,'geländer'],
 ['geruest','Fassadengerüst','L','#475569','GR',3,10,0,GE,''],
 ['geruestzug','Gerüstzugang','P','#475569','GZ',0,0,0,GE,''],
 ['rettungsweg','Rettungsweg','L','#16a34a','RET',3,10,0,'Rettungswege freihalten und kennzeichnen.','flucht'],
 ['fwzufahrt','Feuerwehrzufahrt','F','#dc2626','FW',3,10,4,'Feuerwehrzufahrt freihalten und kennzeichnen.',''],
 ['erstehilfe','Erste Hilfe','P','#16a34a','+',0,0,0,'Standort der Erste-Hilfe-Ausrüstung.','sanität'],
 ['bauloescher','Feuerlöscher Baustelle','P','#dc2626','FL',0,0,0,'Standort der Feuerlöscher.',''],
 ['baumschutz','Baumschutzzaun','L','#16a34a','BSZ',4,8,0,'Baumschutz nach VSS 640 577.','baum'],
 ['bauaufzug','Bauaufzug / Materiallift','R','#7c3aed','BA',0,2,3,'Falls vorgesehen.',''],
 ['ladezone','Lade- und Entladezone','F','#0284c7','LZ',0,10,4,'Anlieferung: Lade- und Entladezonen.','anlieferung'],
 ['matlager','Materiallager','F','#65a30d','ML',0,6,4,'Flächen für Schalung, Armierung, Steine usw.','depot'],
 ['aushubdepot','Aushubdepot','F','#92400e','AD',0,8,6,'Getrennt vom Humus lagern.','erde'],
 ['humusdepot','Humusdepot','F','#4d7c0f','HD',0,8,6,'Getrennt vom Aushub lagern.','erde'],
 ['armierung','Armierungsplatz','F','#64748b','AP',0,6,4,'Arbeitsplatz für die Armierung.','eisen'],
 ['schalung','Schalungsplatz','F','#a3a3a3','SP',0,6,4,'Arbeitsplatz für die Schalung.',''],
 ['bauwasser','Bauwasseranschluss','P','#1570ef','BW',0,0,0,'Anschluss für das Bauwasser.',''],
 ['baustrom','Baustromanschluss','P','#d92d20','BE',0,0,0,'Anschluss bzw. Verteiler für den Baustrom.','elektro'],
 ['absetz','Absetzbecken','R','#0e7490','AB',0,3,6,SI,'abwasser'],
 ['neutral','Neutralisation','R','#0e7490','NA',0,1.5,1.5,SI,'abwasser'],
 ['einleit','Einleitstelle','P','#0e7490','EL',0,0,0,SI,'abwasser'],
 ['entsorgung','Entsorgungsplatz','F','#78716c','EP',0,6,4,VV,'abfall'],
 ['laermschutz','Lärm- und Staubschutz','L','#9333ea','LS',3,10,0,'Massnahmen gegen Lärm und Staub gemäss Baulärm-Richtlinie des BAFU bzw. Baurichtlinie Luft.',''],
 ['betankung','Betankungsplatz','R','#be123c','BT',0,4,6,GW,'diesel'],
 ['wgs','Lager wassergefährdende Stoffe','R','#be123c','WGS',0,2,3,GW,'öl']
];
const zahl=v=>String(Math.round(v*100)/100),hex=f=>parseInt(f.slice(1),16);
const recht=(w,d)=>[[0,0],[w,0],[w,d],[0,d]];
// Marke in Papiergrösse wie in BAUZENTRO: runder Stempel mit Kürzel
const marke=(x,y,kz)=>[['c',x,y,C.pm(2.2),0,1],T(x,y,kz,1.7)];
const gross={cont_bl:2.6,cont_auf:2.6,cont_gar:2.6,cont_mag:2.6,cont_wc:2.6,bauwc:2.3,mulde:1.5};
const BAU={};
for(const [k,n,art,fb,kz,st,b,d,info,kw] of KATALOG){const a={g:'Baustelle',n,kw:'baustelle installationsplan '+kw,fb,info},c=hex(fb),da=st===3?' stroke-dasharray="3 2"':st===4?' stroke-dasharray="4 1.5 1 1.5"':'';BAU['bi_'+k]=a;
 a.ic=`<svg viewBox="0 0 30 30" width="30" height="30" style="flex:none;background:#fff;border-radius:4px"><g fill="${fb}" stroke="${fb}" stroke-width="1.2">${art==='R'||art==='F'?`<rect x="3" y="7" width="24" height="16" fill-opacity=".18"${da}/>`:art==='L'?`<path d="M3 21H27"${da}/>`:`<circle cx="15" cy="15" r="${art==='K'?12:10}" fill="none"${da}/>`}</g><text x="15" y="${art==='L'?16:18}" font-size="8" text-anchor="middle" fill="${fb}">${kz}</text></svg>`;
 if(art==='R'||art==='F')Object.assign(a,{w:b,d,vw:1,vd:1,fl:art==='F'?1:0,dr:(w,h)=>[G(recht(w,h),st),T(w/2,h/2,kz,2),T(w/2,h+C.pm(2),n,1.8),...(art==='R'?[T(w/2,h+C.pm(4.4),zahl(w)+' × '+zahl(h)+' m',1.8)]:[])],
   ko:(w,d,h,t)=>{const g=gross[k];if(!g)return[];const z=t(w/2,d/2);return k==='mulde'?[Q(0,0,w,.08,z,z+g,c),Q(0,d-.08,w,d,z,z+g,c),Q(0,.08,.08,d-.08,z,z+g,c),Q(w-.08,.08,w,d-.08,z,z+g,c),Q(.08,.08,w-.08,d-.08,z,z+.1,c)]:[Q(0,0,w,d,z+.1,z+g,c),Q(-.03,-.03,w+.03,d+.03,z+g,z+g+.06,HG),...(k==='bauwc'?[Q(.15,d,w-.15,d+.02,z+.15,z+2.05,HG)]:[Q(.3,d,1.2,d+.02,z+.15,z+2.15,HG),...(w>4?[Q(w-2.2,d,w-.8,d+.02,z+1,z+2.1,GL)]:[])])]}});
 if(art==='L')Object.assign(a,{w:b,d:.06,lin:1,h:k==='bauzaun'?[2,1,3]:0,dr:(w,h)=>[L([[0,h/2],[w,h/2]],0,st),T(w/2,h/2-C.pm(1.7),kz,2),T(w/2,h/2+C.pm(1.8),n,1.8)],
   ko:(w,d,h,t)=>{if(k!=='bauzaun')return[];const o=[];for(const [x0,x1] of teile(w,3.5)){const z=t((x0+x1)/2,d/2),m=d/2;o.push(Q(x0-.12,m-.35,x0+.12,m+.35,z,z+.14,0x9a9a96),Q(x0+.03,m-.02,x0+.07,m+.02,z+.1,z+h,CH),Q(x1-.07,m-.02,x1-.03,m+.02,z+.1,z+h,CH));for(const y of [.18,h-.04])o.push(Q(x0+.07,m-.02,x1-.07,m+.02,z+y,z+y+.04,CH));for(const [a] of teile(x1-x0-.14,.12).slice(1))o.push(Q(x0+.07+a,m-.003,x0+.076+a,m+.003,z+.2,z+h-.04,CH));for(const y of [.7,1.2,1.7])if(y<h)o.push(Q(x0+.07,m-.004,x1-.07,m+.004,z+y,z+y+.008,CH))}return o}});
 if(art==='P')Object.assign(a,{marke:1,w:.6,d:.6,dr:(w,h)=>[...marke(w/2,h/2,kz),T(w/2,h/2+C.pm(3.9),n,1.8)],ko:()=>[]});
 if(art==='K')Object.assign(a,{marke:1,w:b||3,d:b||(k==='mobilkran'?9:3),vw:1,vd:1,rr:['Ausladung',d,5,90],h:k==='kran'?[25,8,80]:0,hl:'Hakenhöhe',dr:(w,h,_,e)=>{const r=+(e&&e.r)||d;return[L(Array.from({length:180},(_,i)=>[w/2+r*Math.cos(i*Math.PI/90),h/2+r*Math.sin(i*Math.PI/90)]),1,st),...(b?[G(recht(w,h),0)]:[]),...marke(w/2,h/2,kz),T(w/2,h/2+C.pm(3.9)+(b?h/2:0),n,1.8),T(w/2,h/2+C.pm(6.3)+(b?h/2:0),'r = '+zahl(r)+' m',1.8)]},
   ko:(w,d0,h,t,_,e)=>{if(k!=='kran')return[];const r=+(e&&e.r)||d,x=w/2,y=d0/2,z=t(x,y),s=.6,o=[Q(0,0,w,d0,z-.05,z+.25,0xb9bab6)],top=z+h;for(const a of [-1,1])for(const b2 of [-1,1])o.push(Q(x+a*s-.07,y+b2*s-.07,x+a*s+.07,y+b2*s+.07,z+.25,top+1.2,c));
     for(const [q0,q1] of teile(h,1.5)){const u=z+.25+q0;for(const a of [-1,1])o.push(Q(x-s,y+a*s-.03,x+s,y+a*s+.03,u,u+.06,c),Q(x+a*s-.03,y-s,x+a*s+.03,y+s,u,u+.06,c))}
     o.push(Q(x-.7,y-.7,x+.7,y+.7,top+1.2,top+1.5,c),Q(x+.7,y-.6,x+1.9,y+.6,top-.6,top+1.2,HG),Q(x-.4,y-.12,x-.16,y+.12,top+1.5,top+5.5,c));const J=(a,b)=>{for(const v of [-.5,.42])o.push(Q(a,y+v,b,y+v+.08,top+1.5,top+1.6,c));o.push(Q(a,y-.04,b,y+.04,top+2.5,top+2.6,c));for(const [q0] of teile(b-a,1.5))o.push(Q(a+q0,y-.5,a+q0+.05,y+.5,top+1.5,top+1.56,c),Q(a+q0,y-.03,a+q0+.05,y+.03,top+1.56,top+2.5,c))};
     J(x+.5,x+r);const g=Math.min(12,r*.32);J(x-g,x-.5);o.push(Q(x-g,y-.6,x-g+2,y+.6,top-.4,top+1.5,0x9a9a96),Q(x+r*.6-.4,y-.4,x+r*.6+.4,y+.4,top+1.2,top+1.45,SW),Q(x+r*.6-.02,y-.02,x+r*.6+.02,y+.02,top-3,top+1.2,SW),Q(x+r*.6-.12,y-.12,x+r*.6+.12,y+.12,top-3.4,top-3,SW));return o}});
}

for(const T0 of [DEKO,PERSONEN,GARTEN])for(const a of Object.values(T0))a.sw='#111';// keine Bauteile, auch im Umbau nie rot
for(const T0 of [WOHNEN,DEKO,BADKUECHE,TECHNIK,BRAND,PERSONEN,GARTEN,BAU])A.dazu(T0);

/* ================= Prüfung: Kran schwenkt über die Parzelle (wie BAUZENTRO, ueberschwenkt) ================= */
const strecke=(p,a,b)=>{const v=[b[0]-a[0],b[1]-a[1]],l=v[0]*v[0]+v[1]*v[1]||1e-9,t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/l));return Math.hypot(a[0]+v[0]*t-p[0],a[1]+v[1]*t-p[1])};
const drin=(p,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if(P[i][1]>p[1]!==P[j][1]>p[1]&&p[0]<(P[j][0]-P[i][0])*(p[1]-P[i][1])/(P[j][1]-P[i][1])+P[i][0])o=!o;return o};
H.checks.push(()=>{const o=[],P=(C.GEL&&C.GEL.G().parz)||[];if(P.length<3)return o;for(const e of C.M.symb||[]){const a=A.AU[e.s];if(!a||!a.rr||e.ab||!e.p)continue;const r=+e.r||a.rr[1];
 if(!drin(e.p,P)||P.some((q,i)=>strecke(e.p,q,P[(i+1)%P.length])<r-1e-6))o.push(['w',`${a.n} (r = ${zahl(r)} m) schwenkt über die Parzelle hinaus: Zustimmung der Nachbarn nötig.`,e.id])}return o});
C.einrichtung={KATALOG};
