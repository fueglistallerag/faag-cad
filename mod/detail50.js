// Darstellung 1:50 wie die Büro-Werkpläne (mod:detail50)
// Vorlage: Ausschnitte aus Werkplänen 1:50 des Büros (Christian, 12.2026). Nur im Massstab 1:50 und feiner:
// - Tür: Zarge mit Anschlag an beiden Leibungen, Türblatt als Fläche (4 cm), Aufschlag dünn, Mass «Breite/Höhe» als Bruch
//   in der Öffnung auf der Aufschlagseite (wie «88/2.10»)
// - Fenster: Blend- und Flügelrahmen mit Anschlag, Glas grau, Stulp bei zwei Flügeln; Raffstoren-/Rollladenkasten «RAF»/«RL»
//   in der Dämmung; Beschriftung Nummer im Kreis und Typ braun, «OK.R.BR.», «UK.R.ST.» und «UK.F.ST.» (Fenstertür «OK.F.SW.»)
//   zweizeilig; Fensternummern automatisch je Typ, wo keine Nummer gesetzt ist
// - Treppe: im Grundriss «2s + a», Podestkote; im Schnitt Treppenverhältnis und Handlauf
// - Fassade: UK.F.ST / OK.R.BR je Fenster, Fensternummer braun im Fenster
// - Koten im Schnitt und in der Fassade «+2.80 = 455.10» (relativ = m ü. M., Bezug unter Gelände), optional mit Hauskürzel
const C=window.CAD;const H=C.HOOKS;
const BR='#9a5b13';// Bürofarbe Tür- und Fensternummern
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,s)=>[a[0]*s,a[1]*s],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const S=()=>{const M=C.M;if(!M.d50)M.d50={};return M.d50},R=()=>(C.M&&C.M.d50)||{};// R: nur lesen
const on=()=>C.scale<=50&&R().aus!==true;
const f1=v=>(+v).toFixed(1);
const P2=q=>C.W2S(q).map(v=>v.toFixed(1)).join(',');
const poly=(pts,fill,wd,col='#111',x='')=>`<polygon points="${pts.map(P2).join(' ')}" fill="${fill}" stroke="${col}" stroke-width="${wd}" stroke-linejoin="miter"${x}/>`;
const line=(a,b,wd,col='#111',da='')=>{const p=C.W2S(a),q=C.W2S(b);return`<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${col}" stroke-width="${wd}"${da?` stroke-dasharray="${da}"`:''}/>`};
const angOf=I=>C.txtW(I.u);
const esc=C.esc;

/* ---------- Fensternummern: je Typ (Grösse, Brüstung, Öffnungsart) eine Nummer, gesetzte Nummern bleiben ---------- */
let NC=null;
function posNr(x){if(!x)return'';if(x.nr)return String(x.nr);const M=C.M;
 if(!NC||NC.M!==M||NC.v!==C.VER||NC.n!==M.open.length){const used=new Set(M.open.filter(o=>o.nr).map(o=>String(o.nr))),key=new Map(),map=new Map();let k=0;
  const lvI=o=>{const w=M.walls.find(v=>v.id===o.wall);return w?M.levels.findIndex(l=>l.id===w.lv):99};
  for(const o of M.open.filter(o=>o.kind==='fenster'&&!o.nr&&!o.art&&!o.ea).sort((a,b)=>lvI(a)-lvI(b))){const kk=[o.w,o.h,o.sill,o.oa||'',o.fl||'',o.tpl||'',o.sk||''].join('|');
   if(!key.has(kk)){do{k++}while(used.has(String(k)));key.set(kk,String(k))}map.set(o.id,key.get(kk))}
  NC={M,v:C.VER,n:M.open.length,map}}
 return NC.map.get(x.id)||''}
const typOf=x=>x.oa==='fest'?'Festverglasung':x.oa==='k'?'Kippfenster':x.oa==='s'?'Schiebefenster':x.oa==='d'?'Fenster - Dreh':x.tpl==='HS300'?'Hebeschiebefenster':x.sill<0.05?((+x.fl||(x.w>1.6?2:1))>=2?'Tür 2 tlg - DrehKipp':'Tür 1 tlg - DrehKipp'):(+x.fl||(x.w>1.6?2:1))>=2?'Fenster 2 tlg - DrehKipp':'Fenster 1 tlg - DrehKipp';
// mod:werk50 Rohkoten: Öffnung im Modell = Rohmass (Mauerlicht). Fertig Sturz = roher Sturz minus Überdeckung des Rahmens durch die
// Aussendämmung; ohne Überdeckung (innen bündig, keine Dämmung) steht nur der rohe Sturz.
function lapOf(x){const w=C.M.walls.find(v=>v.id===x.wall),I=w&&(C.infC.get(w.id)||C.info(w));if(x.kind==='tuer')return C.lapO(x);if(!I||x.kind!=='fenster'||x.lage==='innen'||!C.deckt(x,I))return 0;return C.lapO(x)}
// Höhe, um die die Dämmung den Rahmen oben überdeckt (Tür mit Rahmen bis Decke: samt Verbreiterung, Anschlagstein: nichts)
const lapSe=(x,k)=>lapOf(x)>0?C.lapS(x,k):0;// Seite l/r samt Verbreiterung (mod:rahmenverb)
const lapH=x=>x.kind==='tuer'?C.tuerO(x).l:lapOf(x)>0?C.lapU(x):0;
function fkoten(x,lz){x=C.rohF(x);/* mod:rahmenverb */const u=lz+(x.sill||0),o=u+x.h,l=lapH(x),R=[[(x.sill||0)<.05?'OK.F.SW. ':'OK.R.BR. ',u],['UK.R.ST. ',o]];if(l>0)R.push(['UK.F.ST. ',o-l]);return R.map(([t,z])=>t+C.kote(z))}
const fbTxt=(x,lz)=>(x.sill<0.05?'OK.F.SW. ':'OK.R.BR. ')+C.kote(lz+(x.sill||0));

/* ---------- Fensterbeschriftung im Grundriss: ein Block vor der Öffnung ---------- */
// Zeilen parallel zur Fassade (auch bei gedrehtem Plan, C.txtW). at(k) = Bildpunkt k mm vor der Fassade.
// data-fb = Richtung nach aussen und halbe Öffnung (Bildpunkte): mod/masszahl.js rückt den Block damit an eine freie Stelle.
// Christian 26.12.2026: Nummer im Kreis («damit dies klarer ist, was die Nummer ist»), daneben braun die Bezeichnung («soll wieder rein»), darunter
// UK Sturz und OK Brüstung wie 597/617. Der Kreis steht links vom Text; ist die Öffnung dafür zu schmal, bricht die Bezeichnung um.
function zweiZeilen(t){const m=t.lastIndexOf(' - ');if(m>0)return[t.slice(0,m),t.slice(m+3)];let b=-1;for(let i=t.indexOf(' ');i>0;i=t.indexOf(' ',i+1))if(b<0||Math.abs(i-t.length/2)<Math.abs(b-t.length/2))b=i;return b>0?[t.slice(0,b),t.slice(b+1)]:[t]}
function fbsBlock(x,w,I,name,koten,isS,at){const fs=C.T(2.0);if(fs<5)return'';const lz=C.lvOf(w.lv).z,ang=f1(angOf(I)),nr=posNr(x),licht=(x.w-lapSe(x,'l')-lapSe(x,'r'))*C.pv.s,BL='#0a84ff',
  K=(koten?fkoten(x,lz).reverse()/* wie 597-11Z: Sturz fertig, Sturz roh, Schwelle oder Brüstung */:[]).map(t=>[isS?BL:'#111',t,fs*.9]),
  a=at(0),b=at(1),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,aus=[(b[0]-a[0])/l,(b[1]-a[1])/l],w0=+ang*Math.PI/180,ux=Math.cos(w0),uy=Math.sin(w0),oben=-aus[0]*uy+aus[1]*ux<0,
  r=nr?Math.max(fs*.8,nr.length*fs*.3+fs*.3):0,luft=fs*.45,halb=L=>Math.max(...L.map(q=>q[1].length*q[2]*.26)),kopf=Z=>[...Z.map(t=>[isS?BL:BR,t,fs]),...K];
 const Z=2*halb(kopf([name]))+(nr?2*r+luft:0)>licht?zweiZeilen(name):[name];
 // Zeilen von oben nach unten gelesen, y in mm auf dem Papier. Liegt aussen oben, steht die letzte Zeile zunächst an der Fassade
 const L=kopf(Z),eng=L.length>4,dk=eng?2.05:2.2,Y=L.map((_,i)=>i*dk+(i>=Z.length?.15:0)),ende=Y[Y.length-1],k0=eng?3.4:4.2,s=nr?r+luft/2:0,
  ort=(y,s,v=0)=>{const c=at(k0+(oben?ende-y:y));return[c[0]+ux*s-uy*v,c[1]+uy*s+ux*v]},
  text=(c,fill,t,g,m='')=>`<text transform="translate(${f1(c[0])},${f1(c[1])}) rotate(${ang})" dominant-baseline="middle" fill="${fill}" font-size="${f1(g)}"${m}>${esc(t)}</text>`;
 let o='';if(nr){const y=(Z.length-1)*dk/2,sk=-halb(L)-luft/2,c=ort(y,sk),g=fs*1.1;o=`<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="none" stroke="${isS?BL:BR}" stroke-width="${C.lw(.18)}"/>`+text(ort(y,sk,g*.36),isS?BL:BR,nr,g,` data-tx="o:${x.id}:nr"`).replace(' dominant-baseline="middle"','')/* halbe Höhe der Ziffer: am Bildschirm und im PDF genau in der Kreismitte */}
 o+=L.map((q,i)=>text(ort(Y[i],s),q[0],q[1],q[2])).join('');
 return`<g pointer-events="none" data-d50="fbs" data-fb="${aus.map(v=>v.toFixed(4)).join(',')},${f1(licht/2)}" data-fbo="${x.id}" font-family="${C.FONT}" font-size="${f1(fs)}" text-anchor="middle">${o}</g>`}

/* ---------- Grundriss: Tür und Fenster (Haken openSym, umhüllt die Kerndarstellung) ---------- */
let INW=false;
H.openSym.push((x,w,isS)=>{
 if(INW||!on()||x.art||x.ea)return null;const I=C.infC.get(w.id);if(!I)return null;
 if(x.kind==='tuer')return door(x,w,I,isS);
 if(x.kind!=='fenster')return null;
 INW=true;let s;try{s=C.openSym(x,w,isS)}finally{INW=false}
 return win(s,x,w,I,isS)});

function door(x,w,I,isS){const n=I.ly.length,lo=x.t-x.w/2,hi=x.t+x.w/2,pc=C.phCol(x),col=isS?'#0a84ff':(pc&&pc!==C.phCol(w))?pc:'#111',Q=(t,d)=>C.pt(I,t,d),lw=C.lw;
 let s=`<polygon data-id="${x.id}" points="${C.PL([Q(lo,I.d[0]),Q(hi,I.d[0]),Q(hi,I.d[n]),Q(lo,I.d[n])])}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.6:.01}" stroke="none"/>`;
 const g=x.swing==='in'?1:-1,f=g>0?I.d[0]:I.d[n],T=Math.abs(I.d[n]-I.d[0]),zd=Math.min(T,.12);
 // Leibungen
 s+=line(Q(lo,I.d[0]),Q(lo,I.d[n]),lw(.25),col)+line(Q(hi,I.d[0]),Q(hi,I.d[n]),lw(.25),col);
 // mod:zargeklick Normzarge UD (Umfassungszarge): Spiegel auf beiden Wandseiten, Falz (schmale Seite) auf der Aufschlagseite,
 // Anschlag 4 cm (B 80 = Rohmass − Licht), Falz 1.5 cm × 4 cm; vorher stand die Zarge verkehrt (breite Seite auf der Aufschlagseite)
 const sg=Math.sign(f-(g>0?I.d[n]:I.d[0]))||g,ZA=Math.min(.04,x.w/4),ZF=.015;
 for(const [t0,k] of [[lo,1],[hi,-1]])s+=poly([[t0-k*.02,f+sg*.012],[t0+k*(ZA-ZF),f+sg*.012],[t0+k*(ZA-ZF),f-sg*.04],[t0+k*ZA,f-sg*.04],[t0+k*ZA,f-sg*(T+.012)],[t0-k*.02,f-sg*(T+.012)],[t0-k*.02,f-sg*T],[t0,f-sg*T],[t0,f],[t0-k*.02,f]].map(q=>Q(q[0],q[1])),'#fff',lw(.18),col,' data-d50="zarge"');
 // Türblatt 4 cm im Falz, 90° offen, Aufschlag dünn
 const hs=x.hinge==='l'?lo:hi,os=x.hinge==='l'?hi:lo,k=x.hinge==='l'?1:-1,wl=Math.max(.2,x.w-2*(ZA-ZF)-.004),ht=hs+k*(ZA-ZF),d0=f+sg*.012;
 s+=poly([[ht,d0],[ht+k*.04,d0],[ht+k*.04,d0+sg*wl],[ht,d0+sg*wl]].map(q=>Q(q[0],q[1])),'#fff',lw(.25),col,' data-d50="blatt"');
 const h0=Q(ht,d0),leaf=Q(ht,d0+sg*wl),o0=Q(os-k*(ZA-ZF),d0),A=C.W2S(leaf),B=C.W2S(o0),r=wl*C.pv.s,sw=cr(sub(leaf,h0),sub(o0,h0))>0?0:1;
 s+=C.griffSym(h0,mul(I.n,sg),mul(I.u,k),wl,.04,col);
 s+=`<path d="M${f1(A[0])} ${f1(A[1])}A${f1(r)} ${f1(r)} 0 0 ${sw} ${f1(B[0])} ${f1(B[1])}" fill="none" stroke="${col}" stroke-width="${lw(.13)}"/>`;
 if(!(C.tuerBelag&&C.tuerBelag.innen(x)))s+=line(Q(lo+ZA-ZF,f),Q(hi-ZA+ZF,f),lw(.13),col);// mod:tuerbelag zwischen Räumen nur beim Belagswechsel, unter dem Blatt
 // Mass als Bruch Breite/Höhe in der Öffnung, Aufschlagseite
 const fs=C.T(2.0);if(fs>=5){const tp=C.W2S(Q(x.t,f+g*C.pm(5.4))),ang=angOf(I);
  s+=`<g pointer-events="none" data-d50="bruch" font-family="${C.FONT}" font-size="${f1(fs)}" fill="${isS?'#0a84ff':'#111'}" text-anchor="middle" transform="translate(${f1(tp[0])},${f1(tp[1])}) rotate(${f1(ang)})">${C.werk50.tuerText(x,fs,BR)}<text y="${f1(-fs*.15)}" data-tx="o:${x.id}:w">${C.tuerLD(x)}${C.fmD(C.tuerMass(x,'w'))}</text><line x1="${f1(-fs*1.1)}" x2="${f1(fs*1.1)}" y1="${f1(fs*.2)}" y2="${f1(fs*.2)}" stroke="currentColor" stroke-width="${lw(.13)}"/><text y="${f1(fs*1.15)}" data-tx="o:${x.id}:h">${C.fmD(C.tuerMass(x,'h'))}</text>${C.tuerZeile(x,fs)/* mod:leibung */}</g>`}
 return`<g data-id="${x.id}">${s}</g>`}

function win(s,x,w,I,isS){if(!s)return s;const n=I.ly.length,FL=C.fenL(x)/* mod:rahmenverb */,lo=FL.t-FL.w/2,hi=FL.t+FL.w/2,Q=(t,d)=>C.pt(I,t,d),lw=C.lw,pc=C.phCol(x),col=isS?'#0a84ff':(pc&&pc!==C.phCol(w))?pc:'#111';
 const hadLbl=s.includes(`data-tx="o:${x.id}:nr"`),hadKt=s.includes('UK.F.ST.');
 // Beschriftung des Kerns ersetzen (letzte Gruppe vor dem Schluss)
 s=s.replace(/<g pointer-events="none" font-family="[^"]*" font-size="[^"]*" text-anchor="middle"><text transform[\s\S]*?<\/g>(?=<\/g>$)/,'');
 let f0;const fd=.07;if(x.lage==='innen')f0=I.d[I.core]-fd;else if(x.lage==='daemm'){const k=I.ly[n-1][0]==='putz'?n-1:n;f0=I.d[k]}else f0=C.kF(x,I);const f1_=f0+fd;
 const sgo=Math.sign(f0-I.d[n])||1;// von aussen nach innen
 let e='';
 // Rahmen: innen abdecken, Blendrahmen und Flügel mit Anschlag, Glas grau, Stulp
 if(FL.w>.3){const fm=(f0+f1_)/2,a0=f0+.012,a1=f1_-.008,fest=x.oa==='fest',nf=fest&&!x.teil?1:Math.max(1,Math.min(6,+x.fl||(FL.w>1.6?2:1)))/* mod:raumfenster bis 6 */;// mod:baukasten
  e+=poly([[lo+.05,f0+.002],[hi-.05,f0+.002],[hi-.05,f1_-.002],[lo+.05,f1_-.002]].map(q=>Q(q[0],q[1])),'#fff','0',col,' stroke="none"');
  for(const [t0,k] of [[lo,1],[hi,-1]]){e+=poly([[t0,f0],[t0+k*.07,f0],[t0+k*.07,fm],[t0+k*.045,fm],[t0+k*.045,f1_],[t0,f1_]].map(q=>Q(q[0],q[1])),'#fff',lw(.18),col,' data-d50="rahmen"');
   if(!fest)e+=poly([[t0+k*.045,fm],[t0+k*.07,fm],[t0+k*.07,a0],[t0+k*.125,a0],[t0+k*.125,a1],[t0+k*.045,a1]].map(q=>Q(q[0],q[1])),'#fff',lw(.13),col)}
  const fr=.06,wf=(FL.w-2*fr)/nf,ed=[lo+(fest?.07:.125)];for(let j=1;j<nf;j++){const tm=lo+fr+j*wf;e+=poly([[tm-.05,a0],[tm+.05,a0],[tm+.05,a1],[tm-.05,a1]].map(q=>Q(q[0],q[1])),'#fff',lw(.13),col)+line(Q(tm,a0),Q(tm,a1),lw(.13),col);ed.push(tm-.05,tm+.05)}ed.push(hi-(fest?.07:.125));
  const gm=(a0+a1)/2;for(let j=0;j<ed.length;j+=2)if(ed[j+1]-ed[j]>.02)e+=poly([[ed[j],gm-.011],[ed[j+1],gm-.011],[ed[j+1],gm+.011],[ed[j],gm+.011]].map(q=>Q(q[0],q[1])),'#8e959c',lw(.1),col,' data-d50="glas"')}
 // Storenkasten in der Dämmung
 const NI=x.sk&&C.sonne&&C.sonne.nische(x);/* mod:sonnenschutz über der Schnittebene: gestrichelt */if(NI){const dA=NI.kF,dB=NI.kB,lp=lapOf(x);{e+=poly([[lo+lp,dA],[hi-lp,dA],[hi-lp,dB],[lo+lp,dB]].map(q=>Q(q[0],q[1])),'none',lw(.13),col,` data-d50="raf" stroke-dasharray="${f1(C.T(1.2))} ${f1(C.T(.8))}"`);
  const fs=C.T(1.8);if(fs>=4){const c=C.W2S(Q(x.t,(dA+dB)/2));e+=`<text pointer-events="none" transform="translate(${f1(c[0])},${f1(c[1])}) rotate(${f1(angOf(I))})" text-anchor="middle" dominant-baseline="middle" font-family="${C.FONT}" font-size="${f1(Math.min(fs,Math.abs(dB-dA)*C.pv.s*.8))}" fill="#111">${C.sonne.ART[x.sk].kurz}</text>`}}}
 // Beschriftung wie im Werkplan: UK Sturz und OK Brüstung/Schwelle zweizeilig
 if(hadLbl)e+=fbsBlock(x,w,I,typOf(x),hadKt,isS,k=>C.W2S(Q(x.t,I.d[n]-sgo*C.pm(k))));
 return s.slice(0,-4)+e+'</g>'}

/* ---------- Grundriss: Treppe «2s + a», Podestkoten ---------- */
H.planDraw.push(lv=>{if(!on()||C.viewMode!=='plan'||!C.STX||!C.STX.shape)return'';let o='';
 for(const st of C.M.stairs.filter(s=>s.lv===lv)){let G;try{G=C.STX.shape(st)}catch(e){continue}if(!G||!G.at)continue;const c=C.stairCalc(st),L=C.lvOf(st.lv);if(!L)continue;
  const fs=Math.max(8,C.T(1.7)),m=G.at(Math.min(G.tot*.25,G.sCut*.5)),p=C.W2S(add(m.c,mul(sub(m.l,m.c),.5)));
  o+=`<text data-d50="2sa" x="${f1(p[0])}" y="${f1(p[1]+fs*1.25)}" text-anchor="middle" dominant-baseline="middle" font-size="${f1(fs)}" font-family="${C.FONT}" fill="#555" pointer-events="none">2s + a = ${(2*c.r*100+c.g*100).toFixed(1)}</text>`;
  (G.treads||[]).forEach((Tq,k)=>{if(!Tq.podest)return;const q=G.at((Tq.s0+Tq.s1)/2),pp=C.W2S(add(q.c,mul(sub(q.l,q.c),.35)));
   o+=`<text data-d50="podest" x="${f1(pp[0])}" y="${f1(pp[1])}" text-anchor="middle" dominant-baseline="middle" font-size="${f1(fs)}" font-family="${C.FONT}" fill="#111" pointer-events="none">OK Podest = ${C.kote(L.z+(k+1)*c.r)}</text>`})}
 return o});

/* ---------- Schnitt: Treppenverhältnis und Handlauf; Fassade: Fensterkoten und Nummern ---------- */
H.elevDraw.push(D=>{if(!on())return'';const E=D.E,U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],fs=Math.max(7,C.T(1.8)),lw=C.lw,F=C.FONT;let o='';
 const T_=(u,z,t,x='',dx=0,dy=0)=>{const p=C.W2S([u,z]);return`<text x="${f1(p[0]+dx)}" y="${f1(p[1]+dy)}" font-size="${f1(fs)}" font-family="${F}"${x} paint-order="stroke" stroke="#fff" stroke-width="${f1(fs*.25)}">${t}</text>`};
 if(E.cut){const done=new Set();
  for(const it of D.items){if(it.t!=='s'||!it.pts||!it.pts.length)continue;const zs=it.pts.map(q=>q[1]),zm=(Math.min(...zs)+Math.max(...zs))/2;
   const st=C.M.stairs.find(s=>{const l=C.lvOf(s.lv);return l&&!done.has(s.id)&&zm>l.z-.4&&zm<l.z+l.h+.2});if(!st)continue;done.add(st.id);
   const L=C.lvOf(st.lv),c=C.stairCalc(st);let ua,ub;try{const G=C.STX&&C.STX.shape?C.STX.shape(st):null;if(G){ua=U(G.at(0).c);ub=U(G.at(G.tot).c)}}catch(e){}
   if(ua===undefined){const us=it.pts.map(q=>q[0]);ua=Math.min(...us);ub=Math.max(...us)}
   const za=L.z,zb=L.z+L.h,uq=ub+(ua-ub)*.06,zq=za+.9,p=C.W2S([uq,zq]),lh=fs*1.25,anc=ua>ub?'start':'end';// unter dem Lauf beim Austritt (dort ist die Durchgangshöhe frei)
   // mögliche Stellen der Hinweislinie: Mitte Laufplatte
   const sch=u=>{const z=[],Pt=it.pts;for(let i=0;i<Pt.length;i++){const a=Pt[i],b=Pt[(i+1)%Pt.length];if((a[0]<=u&&b[0]>u)||(a[0]>u&&b[0]<=u))z.push(a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]))}return z.length>1?(Math.min(...z)+Math.max(...z))/2:null},us=it.pts.map(q=>q[0]),ua0=Math.min(...us),ub0=Math.max(...us);
   const A=[.5,.4,.6,.3,.7,.2,.8].map(q=>ua0+(ub0-ua0)*q).map(u=>[u,sch(u)]).filter(q=>q[1]!=null).map(q=>[q.map(v=>+v.toFixed(3))]),ort=A.length?` data-aufort="${C.esc(JSON.stringify({id:'tv'+st.id,A}))}"`:'';
   const lines=[['Treppenverhältnis',' font-weight="700"'],['2s + a = rund 63',''],[`2 × ${(c.r*100).toFixed(1)} + ${(c.g*100).toFixed(1)} = ${(2*c.r*100+c.g*100).toFixed(1)}`,''],[`${c.n} Stg. à ${(c.r*100).toFixed(1)} cm`,'']];
   o+=`<g data-d50="tv"${ort} pointer-events="none" text-anchor="${anc}">`+lines.map((l,j)=>`<text x="${f1(p[0])}" y="${f1(p[1]+j*lh)}" font-size="${f1(C.T(1.8))}" font-family="${F}"${l[1]} paint-order="stroke" stroke="#fff" stroke-width="${f1(fs*.25)}">${l[0]}</text>`).join('')+'</g>';
   // mod:treppebau rundes Rohr mit Verlängerung an An- und Austritt; nur gerade Treppen
   const straight=!(C.STX&&C.STX.on&&C.STX.on(st));
   if(straight&&st.hl&&(st.hl.l||st.hl.r)){const h=C.STX.hand(st)[0],Q=h.P.map(q=>[U(q.p),za+q.z]),R=C.STX.rohr(Q,h.d),m=Q[Math.floor(Q.length/2)-1],n=Q[Math.floor(Q.length/2)];
    if(R.length&&Math.abs(n[0]-m[0])>.3)o+=`<g data-d50="handlauf" pointer-events="none"><polygon points="${R.map(q=>C.W2S(q).map(f1).join(',')).join(' ')}" fill="#fff" stroke="#111" stroke-width="${lw(.18)}"/>`+'</g>'+`<g data-aufort="${C.esc(JSON.stringify({id:'handlauf',n:1,A:[.2,.5,.8].map(t=>[[+(m[0]+(n[0]-m[0])*t).toFixed(3),+(m[1]+(n[1]-m[1])*t).toFixed(3)]])}))}" fill="#111">`+T_(m[0]+(n[0]-m[0])*.2,m[1]+(n[1]-m[1])*.2+.1,'Handlauf','')+'</g>'}}}
 else{// Fassade
  for(const it of D.items){if(it.t!=='w'||!it.o||it.o.kind!=='fenster')continue;const x=it.o,w=C.M.walls.find(v=>v.id===x.wall),L=w&&C.lvOf(w.lv),I=w&&C.infC.get(w.id);if(!L||!I)continue;
   const sn=Math.sign(I.d[I.ly.length]-I.d[0])||1;if((I.n[0]*E.v[0]+I.n[1]*E.v[1])*sn>-.5)continue;// nur Fenster der Fassade zum Betrachter
   const tri=(u,z,dn)=>{const p=C.W2S([u,z]),a=Math.max(3,C.T(1.1));return dn?`<path d="M${f1(p[0]-a)} ${f1(p[1]-a*1.4)}h${f1(2*a)}l${f1(-a)} ${f1(a*1.4)}z" fill="#fff" stroke="#111" stroke-width="${lw(.18)}"/>`:`<path d="M${f1(p[0]-a)} ${f1(p[1]+a*1.4)}h${f1(2*a)}l${f1(-a)} ${f1(-a*1.4)}z" fill="#fff" stroke="#111" stroke-width="${lw(.18)}"/>`};
   const ul=Math.min(it.u0,it.u1),ur=Math.max(it.u0,it.u1),uc=(ul+ur)/2,zt=it.z1/* mod:werk50 fertig Sturz = wie gezeichnet */,zb=L.z+(x.sill||0),a=Math.max(3,C.T(1.1));
   if(!(C.werk50&&C.werk50.ohneMass(D,it)))/* mod:werk50 gleiche Fenster einer Reihe: Koten einmal */o+=`<g data-d50="fkote" pointer-events="none">${tri(ul+.08,zt,true)}${T_(ul+.08,zt,'UK.F.ST '+C.kote(zt),'',a*1.6,-a*.4)}${(x.sill||0)<.05?tri(ul+.08,zb,false):tri(ul+.08,zb-(it.bank?.05:0),false).replace('fill="#fff"','fill="#111"')/* rohe Brüstung: gefüllt */}${T_(ul+.08,zb-(it.bank?.05:0),fbTxt(x,L.z).replace('. ',' ').replace('F.SW.','F.SW').replace('R.BR.','R.BR'),'',a*1.6,fs*1.1)}</g>`;
   const nr=posNr(x);if(nr){const p=C.W2S([uc,C.werk50?C.werk50.sicht(D,it):(zt+zb)/2]);o+=`<text data-d50="fnr" data-fnr="${x.id}" x="${f1(p[0])}" y="${f1(p[1])}" text-anchor="middle" dominant-baseline="middle" font-size="${f1(Math.max(8,C.T(2.5)))}" font-family="${F}" fill="#111" pointer-events="none" paint-order="stroke" stroke="#fff" stroke-width="2">${esc(nr)}</text>`}else o+=`<g data-fnr="${x.id}"></g>`/* leer: mod/schluss.js meldet die fehlende Nummer */}}
 return o});

/* ---------- Koten: relativ = m ü. M. (Haken elevKote im Kern) ---------- */
H.elevKote=H.elevKote||[];
H.elevKote.push((t,z)=>{const s=R();if(s.aus===true||s.muem===false)return;const g=C.M.gel;if(!g||!isFinite(+g.ref))return;return(s.haus?esc(s.haus)+' ':'')+t+' = '+(z+ +g.ref).toFixed(2)+(g.refProv?' prov.':'')});// mod:startfragen ±0.00 noch nicht bestätigt

/* ---------- Befehle, Leiste ---------- */
H.commands.push(s=>{let m;
 if((m=s.match(/^hauskürzel\s+(.+)$/))){const v=m[1].trim();S().haus=/^(aus|kein|keins|-)$/.test(v)?undefined:v.toUpperCase().slice(0,6);C.commit();return S().haus?`Koten mit Hauskürzel «${S().haus}», z.B. «OG ${S().haus} +2.80 = …».`:'Koten ohne Hauskürzel.'}
 if((m=s.match(/^(?:koten )?m ?ü\.? ?m\.? (ein|aus)$/))){S().muem=m[1]==='ein'?undefined:false;C.commit();return m[1]==='ein'?'Koten mit m ü. M.':'Koten nur relativ.'}
 if((m=s.match(/^(?:büro|werkplan|bürodarstellung)(?: 1:50)? (ein|aus)$/))){S().aus=m[1]==='aus'?true:undefined;C.commit();return m[1]==='aus'?'Bürodarstellung 1:50 aus (einfache Symbole).':'Bürodarstellung 1:50 ein: Zarge, Rahmen, Bruchmass, Beschriftung braun.'}
});
C.RB&&C.RB.extra.push(()=>({tab:'Ansicht',group:'Darstellung',icon:'<rect x="4" y="4" width="16" height="16"/><path d="M4 9h5v11M20 9h-4" /><path d="M9 9a7 7 0 0 1 7 7" stroke-dasharray="2 2"/>',label:'Werkplan 1:50',title:'Türen, Fenster, Treppen und Koten im 1:50 wie die Büropläne (Zarge, Rahmen, Bruchmass, Beschriftung braun, m ü. M.)',run(){S().aus=S().aus===true?undefined:true;C.commit();C.say(S().aus?'Bürodarstellung 1:50 aus.':'Bürodarstellung 1:50 ein.');if(C.RB.render)C.RB.render()},on:()=>R().aus!==true}));
C.d50={posNr,typOf,lapOf,lapSe,lapH,fkoten,fbsBlock};
