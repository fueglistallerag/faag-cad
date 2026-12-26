// mod:treppebau – Betontreppe, wie sie gebaut wird (Christian 25.12.2026; Vorbild Treppenpläne 597-096 bis -098)
// Die Stufen im Modell sind fertige Stufen. Darunter liegen Belag und Überzug, dann der Beton:
//  - Tritt und Stirn: Beton um Belag + Überzug zurück (597: zusammen 2 cm)
//  - Antritt: Lauf steht auf der Rohdecke, hinten senkrecht (30 cm hoch), damit man schalen und den Unterlagsboden anziehen kann.
//    Beginnt der Lauf an einem Deckenloch, geht er wie in 597-097 bis UK Decke.
//  - Austritt: oberste Stirn bis OK fertig Boden, sie deckt Decke und Bodenaufbau am Loch ab (597-098)
//  - Laufplatte rechtwinklig ab einspringender Betonecke. Ohne Eintrag so stark, dass die fertige Untersicht ohne Absatz genau in die
//    Unterkante der Decke läuft (Christian 25.12.2026: «kein Absatz, muss durch Treppe ausgeglichen werden»)
//  - Handlauf rund Ø 4 cm nach bfu «Treppen» 2.007.01 / SIA 500: hand() – Grundriss, Schnitt, 3D und Tabelle lesen dasselbe
// Angaben stehen am Element (st.bau, Texte aus der Tabelle «Ausführung» des Treppenplans), ältere Pläne: Text im Planeintrag (M.dp).
// Ein Ort für die Form: profil() – Schnitt, Treppenplan, 3D und Betonmenge lesen dasselbe.
// Dazu die Schräge an der Deckenunterkante beim Treppenloch (st.schr = Restdicke an der Lochkante in m), parallel zum Lauf.
const C=window.CAD,STX=C.STX,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const FA=C.FA,DK=lv=>(lv&&+lv.db)||.28,FUGE=st=>Math.max(.005,st.fuge??.02);
const STD={belag:.02,lp:.25,hf:.30,fu:.01,putz:.01};

/* ================= 1. Angaben ================= */
const KEYS=['kon','bel','belh','ueb','lp','hf','tri','hl','gel','unt'];
const txt=(st,k)=>{if(st.bau&&st.bau[k]!==undefined)return st.bau[k];const E=(C.M.dp||[]).find(e=>e.t==='t'&&e.el===st.id);return(E&&E.txt&&E.txt[k])||''};
// «1.5», «1.5 cm», «15 mm», «Fuge 1» → Meter
const mass=t=>{const m=String(t||'').replace(',','.').match(/(\d+(?:\.\d+)?)\s*(mm|cm|m\b)?/);return m?+m[1]*(m[2]==='mm'?.001:m[2]==='m'?1:.01):null};
const nein=t=>/^\s*(nein|kein|ohne|-)/i.test(t);
function bau(st){const b=txt(st,'bel'),bh=mass(txt(st,'belh')),u0=mass(txt(st,'ueb')),be=bh??(u0!=null?Math.max(0,STD.belag-u0):STD.belag),ue=nein(txt(st,'ueb'))?0:u0??Math.max(0,STD.belag-be),un=txt(st,'unt'),tr=txt(st,'tri'),h=txt(st,'hl');
 const klemm=(v,a,z)=>Math.max(a,Math.min(z,v));
 const t=klemm(be,0,.08)+klemm(ue,0,.1),putz=/putz|gips/i.test(un)&&!/unverputzt/i.test(un)&&!nein(un)?klemm(mass(un)??STD.putz,.002,.04):0,la=lpAuto(st,t,putz),le=mass(txt(st,'lp')),hd=mass(h);
 return{be:klemm(be,0,.08),ue:klemm(ue,0,.1),t,mat:/parkett|holz|eiche|buche|laminat/i.test(b)?'holz':'luft',lp:klemm(le??la.lp,.08,.6),lpA:la.lp,lpGenau:la.genau,hd:hd>=.025&&hd<=.06?hd:.04,hf:klemm(mass(txt(st,'hf'))??STD.hf,0,1),
  fu:nein(tr)?0:klemm(mass(tr)??STD.fu,0,.05),putz,
  hl:!!(st.hl&&(st.hl.l||st.hl.r))||(!!h&&!nein(h)),hlSeite:!!(st.hl&&(st.hl.l||st.hl.r))}}

// Stärke, bei der die fertige Untersicht (mit Putz) genau an der Deckenkante auf UK Decke trifft; mindestens 15 cm
function lpAuto(st,t,putz){const G=STX.shape(st),lv=C.lvOf(st.lv);if(!lv||G.P[G.P.length-1].k!=='s')return{lp:STD.lp,genau:false};
 const v=(FA+DK(lv)-G.r+(Math.max(FUGE(st),t)-t)*G.r/G.g-t)*cosG(G)-putz,lp=Math.max(.15,Math.min(.6,v));return{lp,genau:Math.abs(v-lp)<1e-9}}

/* ================= 2. Form ================= */
const liOf=st=>C.M.levels.findIndex(l=>l.id===st.lv);
// Beginnt der Lauf an einem Loch der Decke darunter (Lauf darunter), gibt es dort keine Rohdecke zum Aufstehen
function fuss(st,G){const u=C.M.levels[liOf(st)-1];if(u){const p=G.at(.1).c;for(const s of C.M.stairs)if(s.lv===u.id&&s!==st)for(const b of STX.holes(s))if(STX.inHole(b,p))return{z:-FA-DK(u),loch:true}}return{z:-FA,loch:false}}
const cosG=G=>G.g/Math.hypot(G.g,G.r);
const kante=(st,G,B)=>Math.max(FUGE(st),B.t);// Decke beginnt so weit hinter der letzten Stufe
// gp: aufeinanderfolgende Stufen {i,s0,s1,F,Bk,z,podest}; F/Bk = Vorder- und Hinterkante in der Zeichnung, z = OK fertig, z0 = OK fertig Boden unten
function profil(st,G,gp,z0){const B=bau(st),lv=C.lvOf(st.lv),sg=gp[0].Bk>=gp[0].F?1:-1,k=q=>Math.abs(q.Bk-q.F)/Math.max(1e-6,q.s1-q.s0),t=B.t,r=G.r,V=B.lp/cosG(G),PD=B.lp,a0=gp[0],L=gp[gp.length-1];
 const oben=L.i===G.treads.length-1,unten=a0.i===0,ek=kante(st,G,B),zT=z0+G.n*r,uE=L.Bk+sg*(oben?ek*k(L):0);
 // Weg der Oberfläche, um o zurückgesetzt
 // Beginnt das Stück am Podest, liegt der Beton unten bündig an; beginnt es mit dem Podest, gibt es dort keine Stirn
 const frei=!unten&&a0.podest,weg=(o,zu)=>{const v=sg*o*k(a0),p=unten?[[a0.F+v,zu]]:frei?[[a0.F,zu]]:[[a0.F,zu],[a0.F,a0.z-r-t],[a0.F+v,a0.z-r-t]];for(const q of gp){const n=gp[gp.indexOf(q)+1];p.push([q.F+(q===a0&&frei?0:sg*o*k(q)),q.z-o],[n?n.F+sg*o*k(n):oben?q.Bk+sg*o*k(q):q.Bk,q.z-o])}return p};
 // Untersicht von vorn nach hinten
 const un=[],au=(u,z)=>{const n=un.length,a=un[n-2],b=un[n-1];if(b&&Math.abs(b[0]-u)<1e-6&&Math.abs(b[1]-z)<1e-6)return;if(a&&Math.abs((b[0]-a[0])*(z-a[1])-(u-a[0])*(b[1]-a[1]))<1e-7)un.pop();un.push([u,z])};
 gp.forEach((q,j)=>{const v=gp[j-1],n=gp[j+1],br=x=>Math.abs(x.Bk-x.F),d=j||unten?sg*t*k(q):0;if(!q.podest){const w=v&&v.podest?Math.max(0,Math.min(br(q),(v.z-t-PD-(q.z-r-t-V))*br(q)/r)):0;au(q.F+d+sg*w,q.z-r-t-V+w*r/br(q));au(n||oben?q.Bk+d:q.Bk,q.z-t-V-(n||oben?0:t*r/G.g));return}
  const a=v?Math.max(0,Math.min(br(q)/2,(r+V-PD)*br(v)/r)):0,b=n?Math.max(0,Math.min(br(q)/2,(PD-V)*br(n)/r)):0;au(q.F+d+sg*a,q.z-t-PD);au(q.Bk+d-sg*b,q.z-t-PD)});
 // Lauf ohne Podest im selben Stück: Untersicht läuft in die Unterkante des Podests aus
 if(!unten&&!a0.podest){const zP=a0.z-r-t-PD;let i=0;while(i<un.length-1&&un[i+1][1]<=zP)i++;if(un[0][1]<zP&&i<un.length-1){const a=un[i],b=un[i+1],x=a[0]+(b[0]-a[0])*(zP-a[1])/(b[1]-a[1]);un.splice(0,i+1,[a0.F,zP],[x,zP])}}
 if(!oben&&!L.podest){const N=G.treads[L.i+1],zP=L.z+r-t-PD,p=un[un.length-1];if(N&&N.podest&&zP>p[1]+.002){const x=Math.min((zP-p[1])*G.g/r*k(L),N.s1-N.s0);un.push([L.Bk+sg*x,zP],[L.Bk,zP])}}
 const zUK=zT-FA-DK(lv);
 if(oben){// bis an die Deckenstirn; liegt die Untersicht über UK Decke, läuft sie dort waagrecht aus (597-098)
  const n=un.length,p=un[n-1],o=un[n-2]||[a0.F,p[1]],m=(p[1]-o[1])/((p[0]-o[0])||1),ze=p[1]+m*(uE-p[0]);un[n-1]=[uE,ze];
  if(ze-B.putz/cosG(G)>zUK+1e-6){/* bündig verputzt: Beton um den Putz höher */const uc=Math.abs(m)>1e-6?uE+(zUK-ze)/m:o[0];if((uc-o[0])*sg>0){un[n-1]=[uc,zUK];un.push([uE,zUK])}else{un[n-1]=[uE,zUK];un[n-2]=[o[0],Math.min(o[1],zUK)]}}}
 let zu=un[0][1],fz=null;
 if(unten){const f=fuss(st,G),zR=z0+f.z,x0=a0.F+sg*t*k(a0);zu=zR;let uh=null;
  // Schnitt der Untersicht mit der Höhe zR + hf
  const zh=f.loch?null:zR+Math.max(B.hf,.02);for(let i=0;i<un.length-1;i++){const a=un[i],b=un[i+1];if(f.loch){const x=x0+sg*.2*k(a0);if((x-a[0])*sg>=-1e-9&&(b[0]-x)*sg>0){uh=[x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]),i];break}}
   else if(a[1]<=zh+1e-9&&b[1]>zh&&Math.abs(b[1]-a[1])>1e-9){uh=[a[0]+(b[0]-a[0])*(zh-a[1])/(b[1]-a[1]),zh,i];break}}
  if(!uh){const p=un[un.length-1];uh=[p[0],Math.max(p[1],zR),un.length-1]}
  if(uh[1]<zR)uh[1]=zR;un.splice(0,uh[2]+1,[uh[0],zR],[uh[0],uh[1]]);fz={a:Math.min(x0,uh[0]),b:Math.max(x0,uh[0]),x0,uh:uh[0],zR,zh:uh[1],loch:f.loch};
  // mod:schraeg Schräg abgeschnitten: die Linie ersetzt die senkrechte Fläche, vom Rücken des Laufs bis auf die Rohdecke
  const A=!f.loch&&STX.ascLinie(st);if(A){const kk=k(a0),sz=z=>a0.F+sg*kk*(A.s(z-z0)-a0.s0),h=p=>(p[0]-sz(p[1]))*sg,R=sz(zR);
   if(h(un[0])>1e-4&&(R-x0)*sg>=.05-1e-9)for(let i=0;i<un.length-1;i++){const p=un[i],q=un[i+1],a=h(p),b=h(q);if(b>1e-9)continue;const E=add(p,mul(sub(q,p),a/(a-b)));un.splice(0,i+1,[R,zR],E);fz.asc=E;fz.ascR=R;fz.ascZ=sz;break}}}
 const ob=weg(t,zu);if(oben)ob[ob.length-1][0]=uE;
 const dd=P=>P.filter((p,i)=>{const q=P[(i+P.length-1)%P.length];return Math.abs(p[0]-q[0])>1e-6||Math.abs(p[1]-q[1])>1e-6});
 const beton=dd(ob.concat(un.slice().reverse())),belag=[],ueb=[];
 // Schichten: Tritt über der Stirn; oberste Stirn deckt die Kante von Decke und Bodenaufbau ab
 const zF=unten?z0:a0.z-r,R=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]],be=B.be;
 if(be>1e-4){gp.forEach((q,j)=>{const n=gp[j+1],kk=k(q);if(j||!frei)belag.push(R(q.F,q.F+sg*be*kk,j?q.z-r:zF,q.z-be));belag.push(R(q.F,n?n.F+sg*be*k(n):oben?q.Bk+sg*be*kk:q.Bk,q.z-be,q.z))});if(oben)belag.push(R(L.Bk,L.Bk+sg*be*k(L),L.z,zT))}
 if(B.ue>1e-4||oben&&ek>be+1e-4){const kl=k(L),o=weg(be,zF),i=weg(t,zF);if(oben){const x=L.Bk+sg*be*kl;o.push([x,zT]);i[i.length-1]=[uE,L.z-t];i.push([uE,zT])}if(B.ue>1e-4)ueb.push(dd(o.concat(i.reverse())));else ueb.push(R(L.Bk+sg*be*kl,uE,L.z-t,zT))}
 // Putz an der Untersicht
 let putz=null;if(B.putz){const P=un.map(p=>[...p]);if(fz&&!fz.loch)P[0][1]=Math.max(P[0][1],z0);const Q=versatz(P,B.putz,sg);if(fz&&!fz.loch)Q[0][1]=P[0][1];if(oben)Q[Q.length-1][0]=uE;putz=dd(P.concat(Q.reverse()))}
 return{beton,belag,ueb,putz,fz,un,uE:oben?uE:null,zUK,B,sg}}
function versatz(P,d,sg){const N=[];for(let i=0;i<P.length-1;i++){const v=sub(P[i+1],P[i]),l=len(v)||1;N.push([sg*v[1]/l,-sg*v[0]/l])}
 return P.map((p,i)=>{const a=N[Math.max(0,i-1)],b=N[Math.min(N.length-1,i)],m=add(a,b),q=dot(m,m)||1;return add(p,mul(m,2*d/q))})}
const stufen=(G,T,z0)=>T.map(q=>({i:q.i,s0:q.s0,s1:q.s1,F:q.s0,Bk:q.s1,z:z0+q.z,podest:q.podest}));
// Gerade Läufe ohne Podest als Gruppen, alles andere einzeln
function teile(G){const L=[];let o=0;for(const p of G.P){if(p.k==='s'&&p.len>.05)L.push([o,o+p.len]);o+=p.len}const A=[];for(const T of G.treads){const j=T.podest?-1:L.findIndex(l=>T.s0>=l[0]-1e-4&&T.s1<=l[1]+1e-4),e=A[A.length-1];if(j>=0&&e&&e.j===j)e.T.push(T);else A.push({j,T:[T]})}return A}
// Untersicht über OK fertig Boden an der Laufposition s, mit Putz (für Schränke unter der Treppe)
STX.ukS=st=>{const G=STX.shape(st),B=bau(st),m=G.r/G.g,z0=-(B.t+B.lp/cosG(G)+B.putz/cosG(G))-m*B.t,zU=G.n*G.r-FA-DK(C.lvOf(st.lv)),zUK=z0+m*(G.tot+kante(st,G,B))>zU+1e-6?zU-B.putz:zU;return s=>Math.min(z0+m*s,zUK)};
// Gerade des schrägen Schnitts {k, s(z)}, z über OK fertig Boden; null ohne Schnitt (mod/schraeg.js)
STX.ascLinie=st=>{const P=st.asc&&st.asc.p;if(!P||P.length!==2)return null;const [o,u]=P,d=o[1]-u[1],k=(o[0]-u[0])/d;return d>.02&&k>-1e-6&&k<6?{k:Math.max(0,k),s:z=>u[0]+k*(z-u[1])}:null};
STX.bau=bau;STX.profil=st=>{const G=STX.shape(st);return profil(st,G,stufen(G,G.treads,0),0)};

/* ================= 2b. Handlauf ================= */
// bfu «Treppen»: rund, Ø 4 cm, OK 90 cm ab Stufenvorderkante, licht 5 cm zur Wand, 30 cm waagrecht über An- und Austritt (bis 5 cm vor eine Wand)
const HAND={ok:.9,frei:.05,ueber:.3};
function platz(lv,p,d,m){for(const w of C.M.walls){if(w.lv!==lv||w.arc||w.ab)continue;const I=C.infC.get(w.id)||C.info(w);if(!I||!I.d)continue;const c=dot(d,I.n);if(Math.abs(c)<.05)continue;const p0=dot(sub(p,I.a),I.n);
  for(const q of [Math.min(...I.d),Math.max(...I.d)]){const t=(q-p0)/c,s=dot(sub(add(p,mul(d,t)),I.a),I.u);if(t>-.05&&s>-.02&&s<I.L+.02)m=Math.min(m,t-HAND.frei)}}return m}
// [{k:'l'|'r', d Durchmesser, P:[{s,p,z}]}], z = Rohrachse über OK fertig unten
STX.hand=(st,offen)=>{const G=STX.shape(st),B=bau(st),lv=C.lvOf(st.lv),up=C.M.levels[liOf(st)+1],r=B.hd/2,hl=st.hl||{},K=['l','r'].filter(k=>hl[k]);if(!K.length&&offen&&B.hl)K.push('l');
 return K.map(k=>{const E=k==='l'?G.edgeL:G.edgeR,at=s=>{const q=G.at(s),v=sub(q.c,q[k]),l=len(v)||1;return add(q[k],mul(v,(HAND.frei+r)/l))},z=s=>G.zAtS(s)+HAND.ok-r,P=[...new Set([0,...E.map(q=>q[0]).filter(s=>s>1e-6&&s<G.tot-1e-6),G.tot])].map(s=>({s,p:at(s),z:z(s)}));
  const a=P[0],b=P[P.length-1],da=mul(G.at(1e-6).d,-1),db=G.at(G.tot-1e-6).d,ea=platz(st.lv,a.p,da,HAND.ueber),eb=up?platz(up.id,b.p,db,HAND.ueber):HAND.ueber;
  if(ea>.02)P.unshift({s:-ea,p:add(a.p,mul(da,ea)),z:a.z});if(eb>.02)P.push({s:G.tot+eb,p:add(b.p,mul(db,eb)),z:b.z});return{k,d:B.hd,P}})};
// Umriss eines Rohrs entlang der Punkte
STX.rohr=(pts,d)=>{const Q=pts.filter((p,i)=>!i||len(sub(p,pts[i-1]))>1e-4);if(Q.length<2)return[];return versatz(Q,d/2,1).concat(versatz(Q,-d/2,1).reverse())};
// Grundriss: bis zur Schnittlinie sC als Rohr, darüber Achse gestrichelt; sC null = ganz (Detailplan)
STX.handSvg=(st,sC,col)=>STX.hand(st).map(h=>{const pl=(P,w,x)=>P.length>1?`<polyline data-hand="${h.k}" points="${P.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}"${x}/>`:'';
 const c=sC==null?1e9:sC,i=h.P.findIndex(q=>q.s>c),mid=i>0?(()=>{const a=h.P[i-1],b=h.P[i],t=(c-a.s)/(b.s-a.s);return add(a.p,mul(sub(b.p,a.p),t))})():null,lo=(i<0?h.P:h.P.slice(0,i)).map(q=>q.p).concat(mid?[mid]:[]),hi=mid?[mid,...h.P.slice(i).map(q=>q.p)]:[],R=STX.rohr(lo,h.d);
 return(R.length?`<polygon data-hand="${h.k}" points="${R.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.18)}" stroke-linejoin="round"/>`:'')+pl(hi,C.lw(.18),` stroke-dasharray="${C.T(1.2)} ${C.T(.8)}"`)}).join('');
// 3D: rundes Rohr
STX.hand3=(b,st,z0)=>{const T3=C.T3,N=12;for(const h of STX.hand(st)){const V=h.P.map(q=>T3(q.p[0],q.p[1],z0+q.z)).filter((v,i,A)=>!i||v.distanceTo(A[i-1])>1e-4),n=V.length,oben=T3(0,0,1).sub(T3(0,0,0)).normalize();if(n<2)continue;
  const R=V.map((v,i)=>{const t=V[Math.min(n-1,i+1)].clone().sub(V[Math.max(0,i-1)]).normalize(),x=t.clone().cross(oben).normalize(),y=x.clone().cross(t).normalize();return Array.from({length:N},(_,j)=>{const a=j/N*2*Math.PI;return v.clone().addScaledVector(x,Math.cos(a)*h.d/2).addScaledVector(y,Math.sin(a)*h.d/2)})});
  const tri=(x,y,z)=>{b.a.push(x.x,x.y,x.z,y.x,y.y,y.z,z.x,z.y,z.z);b.ids.push(st.id)};
  for(let i=0;i<n-1;i++)for(let j=0;j<N;j++){const m=(j+1)%N;tri(R[i][j],R[i+1][j],R[i+1][m]);tri(R[i][j],R[i+1][m],R[i][m])}
  for(let j=1;j<N-1;j++){tri(R[0][0],R[0][j],R[0][j+1]);tri(R[n-1][0],R[n-1][j+1],R[n-1][j])}}};
const mfh=()=>C.gebArt().mfh;// erst ab Mehrfamilienhaus (mod/pruefung.js)
H.checks.push(()=>mfh()?C.M.stairs.filter(s=>!s.ab&&s.ph!=='b'&&!(s.hl&&s.hl.l&&s.hl.r)).map(s=>['w',`Treppe ${s.id}: ${s.hl&&(s.hl.l||s.hl.r)?'Handlauf nur auf einer Seite':'kein Handlauf gewählt'}. Mehrfamilienhaus: Handlauf auf beiden Seiten, rund Ø 4 cm, OK 90 cm (bfu «Treppen», SIA 500).`,s.id]):[]);
H.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Handlauf auf beiden Seiten'))C.hgFix.push([/^Treppe .*Handlauf auf beiden Seiten/,'Handlauf auf beiden Seiten',c=>{const s=C.M.stairs.find(q=>q.id===c[2]);if(!s)return null;s.hl={l:true,r:true};C.commit();return'Handlauf links und rechts gesetzt.'}])});

/* ================= 3. Schnitt ================= */
const E0=STX.elev;
STX.elev=(st,X)=>{const {E,U,Dp,ivCut,items,cuts,z0}=X,G=STX.shape(st),ger=G.f==='gerade',laengs=T=>Math.abs(dot(G.at((T.s0+T.s1)/2).d,E.u))>=.7;
 const cutT=[],off=[];for(const T of G.treads){const ds=T.poly.map(Dp);if(E.cut&&Math.min(...ds)<0&&Math.max(...ds)>0){const iv=ivCut(T.poly);if(iv)cutT.push({T,iv});continue}if(E.cut&&Math.max(...ds)<=0)continue;off.push(T)}
 const tag=(poly,mat,o)=>{const us=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);cuts.push({poly,mat,u0:Math.min(...us),u1:Math.max(...us),z0:Math.min(...zs),z1:Math.max(...zs),tb:st.id,...o})};
 const mal=(P,s)=>{for(const p of P.ueb)tag(p,'ub',{lw:.13});for(const p of P.belag)tag(p,P.B.mat,{lw:.13});if(P.putz)tag(P.putz,'putz',{lw:.13});
  const o={tbB:1,fz:P.fz,s50:'treppe',fu:P.B.fu};if(ger&&s)items.push({t:'s',d:-1,pts:P.beton,cut:true,tb:st.id,...o});else tag(P.beton,'beton',o)};
 // geschnitten: längs als ganzer Lauf, quer je Stufe
 // Podest gehört zum Lauf davor oder danach, auch wenn es quer zur Lauflinie geschnitten ist
 const sgn=T=>dot(G.at((T.s0+T.s1)/2).d,E.u)>0?1:-1,zug=T=>{if(!T.podest)return laengs(T)?sgn(T):0;for(const d of [-1,1]){const n=cutT.find(c=>c.T.i===T.i+d);if(n&&!n.T.podest&&laengs(n.T))return sgn(n.T)}return laengs(T)?sgn(T):0};
 let gp=[];const zu=()=>{if(gp.length)mal(profil(st,G,gp,z0),true);gp=[]};
 for(const {T,iv} of cutT){const sg=zug(T);if(!sg){zu();quer(st,G,T,iv,z0,tag);continue}const q={i:T.i,s0:T.podest?0:T.s0,s1:T.podest?iv[1]-iv[0]:T.s1,F:sg>0?iv[0]:iv[1],Bk:sg>0?iv[1]:iv[0],z:z0+T.z,podest:T.podest,sg},l=gp[gp.length-1];
  if(l&&(l.i!==T.i-1||l.sg!==sg))zu();gp.push(q)}zu();
 if(!off.length)return;
 // dahinter: gerader Lauf in der Seitenansicht als eine Fläche, sonst die Stufen
 if(ger&&off.length===G.treads.length&&laengs(G.treads[0])){const P=profil(st,G,stufen(G,G.treads,z0),z0),A=U(G.at(0).c),e=dot(G.at(0).d,E.u),um=s=>A+e*s,B=P.B,g=G.treads,p=[[um(0),P.fz.loch?P.fz.zR:z0]];for(const T of g)p.push([um(T.s0),z0+T.z],[um(T.s1),z0+T.z]);p.push([um(G.tot),z0+G.n*G.r],[um(P.uE),z0+G.n*G.r]);
  for(const q of P.un.slice().reverse())p.push(P.fz.asc&&q===P.un[0]?[um(P.fz.ascZ(z0)),z0]/* mod:schraeg */:[um(q[0]),Math.max(q[1],P.fz.loch?-1e9:z0)]);items.push({t:'s',d:Math.min(...G.outline.map(Dp)),pts:p,cut:false});return}
 if(ger&&!E.cut)return;
 for(const T of off){const us=T.poly.map(U),u0=Math.min(...us),u1=Math.max(...us),z=z0+T.z;if(u1-u0<.01)continue;items.push({t:'p',d:Math.min(...T.poly.map(Dp)),pts:[[u0,z-G.r],[u1,z-G.r],[u1,z],[u0,z]],u0,u1,fill:'#fff'})}};
function quer(st,G,T,iv,z0,tag){const B=bau(st),V=B.lp/cosG(G),m=T.podest?T.z-B.t-B.lp:T.z-B.t-V-G.r/2,zb=T.i<2||m<-FA?Math.max(-FA,Math.min(m,T.z-B.t-.05)):m,R=(a,b)=>[[iv[0],z0+a],[iv[1],z0+a],[iv[1],z0+b],[iv[0],z0+b]];
 tag(R(zb,T.z-B.t),'beton',{tbB:1,s50:'treppe'});if(B.ue>1e-4)tag(R(T.z-B.t,T.z-B.be),'ub',{lw:.13});if(B.be>1e-4)tag(R(T.z-B.be,T.z),B.mat,{lw:.13});if(B.putz)tag(R(zb-B.putz,zb),'putz',{lw:.13})}

/* ================= 4. 3D ================= */
const at2=(G,s,von=0,bis=G.tot)=>{const e=1e-6,c=Math.max(von+e,Math.min(bis-e,s)),q=G.at(c),v=mul(q.d,s-c);return{l:add(q.l,v),r:add(q.r,v)}};
function strang(b,id,G,P,von=0,bis=G.tot){const T3=C.T3,V=(p,z)=>T3(p[0],p[1],z),n=P.length,A=P.map(p=>at2(G,p[0],von,bis)),l=P.map((p,i)=>V(A[i].l,p[1])),r=P.map((p,i)=>V(A[i].r,p[1])),tri=(x,y,z)=>{const e=y.clone().sub(x),f=z.clone().sub(x);if(e.cross(f).lengthSq()<1e-14)return;/* ohne Fläche */b.a.push(x.x,x.y,x.z,y.x,y.y,y.z,z.x,z.y,z.z);b.ids.push(id)};
 const cc=C.polyArea(P)>0;for(const [x,y,z] of C.THREE.ShapeUtils.triangulateShape(P.map(p=>new C.THREE.Vector2(p[0],p[1])),[])){const o=(P[y][0]-P[x][0])*(P[z][1]-P[x][1])-(P[y][1]-P[x][1])*(P[z][0]-P[x][0])>0;if(o){tri(l[x],l[z],l[y]);tri(r[x],r[y],r[z])}else{tri(l[x],l[y],l[z]);tri(r[x],r[z],r[y])}}
 for(let i=0;i<n;i++){const j=(i+1)%n;if(cc){tri(r[i],l[i],l[j]);tri(r[i],l[j],r[j])}else{tri(r[i],l[j],l[i]);tri(r[i],r[j],l[j])}}}
STX.bau3=(st,G,z0,B,isS,prismV)=>{const K=k=>B(isS?'sel':k),bu=bau(st);
 for(const t of teile(G)){if(t.j>=0){const P=profil(st,G,stufen(G,t.T,z0),z0);const S=(k,p)=>strang(K(k),st.id,G,p,t.T[0].s0,t.T[t.T.length-1].s1);S('beton',P.beton);for(const p of P.ueb)S('beton',p);{const v=G.at(t.T[0].s0+1e-4);C.boxUV.ri(K('stair'),sub(v.r,v.l),[...v.l,z0]);/* mod:verlege Holz parallel zur Trittkante */}for(const p of P.belag)S('stair',p);if(P.putz)S('putz',P.putz);continue}
  for(const T of t.T){const zt=z0+T.z,zb=Math.max(z0,zt-bu.t-(T.podest?bu.lp:G.r+bu.lp*.6)),e=bu.be;prismV(K('beton').a,K('beton').ids,st.id,T.poly,zb,()=>zt-e);if(e>1e-4){const v=G.at(T.s0+1e-4);C.boxUV.ri(K('stair'),sub(v.r,v.l),[...v.l,zt-G.r]);/* mod:verlege Holz parallel zur Trittkante */prismV(K('stair').a,K('stair').ids,st.id,T.poly,zt-e,()=>zt);
    const a=at2(G,T.s0-.002),c=at2(G,T.s0+e);prismV(K('stair').a,K('stair').ids,st.id,[a.l,c.l,c.r,a.r],zt-G.r,()=>zt-e)}}}};

/* ================= 5. Mengen ================= */
STX.menge=st=>{const G=STX.shape(st),B=bau(st);let V=0,A=0;const fl=P=>Math.abs(C.polyArea(P));for(const t of teile(G)){if(t.j>=0)V+=fl(profil(st,G,stufen(G,t.T,0),0).beton)*st.w;else for(const T of t.T)V+=fl(T.poly)*(T.podest?B.lp:G.r/2+B.lp/cosG(G))}
 for(const T of G.treads)A+=fl(T.poly)+st.w*G.r;A+=st.w*G.r;return{V,A,be:B.be}};

/* ================= 6. Schräge an der Deckenunterkante ================= */
// null oder {k Lochkante, run Länge waagrecht, rest, z(s) Unterkante über OK fertig Boden, poly}
STX.schr=st=>{const rest=+st.schr;if(!(rest>0))return null;const lv=C.lvOf(st.lv),D=DK(lv);if(!lv||rest>=D-.005)return null;const G=STX.shape(st);if(G.P[0].k!=='s')return null;
 const k=lochS(st,G),m=G.r/G.g,run=(D-rest)/m,uk=lv.h-FA-D;if(k>G.P[0].len+1e-6)return null;const f=FUGE(st),a=G.at(0),q=(s,d)=>add(add(st.a,mul(st.dir,s)),mul([-st.dir[1],st.dir[0]],d)),h=G.h+f;
 return{k,run,rest,m,D,uk,z:s=>uk+Math.max(0,(D-rest)-m*(k-s)),poly:[q(k-run,-h),q(k,-h),q(k,h),q(k-run,h)]}};
const lochS=(st,G)=>{const T=G.treads[Math.max(0,Math.min(G.treads.length-1,(+st.loch||1)-1))];return T.s0-FUGE(st)-(+st.lochA||0)};
STX.lochS=st=>lochS(st,STX.shape(st));
const mitS=lv=>C.M.stairs.filter(s=>s.lv===lv&&!s.ab&&s.schr).map(s=>[s,STX.schr(s)]).filter(x=>x[1]);
// 3D: Streifen aus der Decke, dafür der Keil (Haken im Kern: STX.keile)
STX.keile=lv=>mitS(lv).map(([,S])=>Object.assign(C.bbox(S.poly),{poly:S.poly}));
H.build3.push((model3,{B,li,pick})=>{const L=C.M.levels,a=[],ids=[];L.forEach((lv,i)=>{if(C.cutTop&&i>=li)return;for(const [st,S] of mitS(lv.id)){const P=S.poly,zb=[S.uk,S.uk+S.D-S.rest,S.uk+S.D-S.rest,S.uk].map(z=>lv.z+z);C.solid3(a,ids,st.id,P.map((p,j)=>[...p,zb[j]]),P.map(p=>[...p,lv.z+lv.h-(i<L.length-1?.001:0)]))}});
 if(!a.length)return;const T=C.THREE,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();C.boxUV(g);const m=new T.Mesh(g,C.viz?C.vizMat('slab'):new T.MeshStandardMaterial({color:0xe9e6e1,roughness:.9,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;m.userData.ids=ids;model3.add(m);if(pick)pick.push(m)});
// Schnitt: Unterkante der geschnittenen Decke am Loch abschrägen
H.elevPost.push(D=>{const E=D.E;if(!E.cut)return;const n=[-E.u[1],E.u[0]];for(const lv of C.M.levels)for(const [st,S] of mitS(lv.id)){const e=dot(st.dir,E.u);if(Math.abs(e)<.2)continue;
  // Lage des Schnitts auf dem Streifen
  const s0=dot(sub(E.O,st.a),st.dir),us=s=>(s-s0)/e,pa=add(E.O,mul(E.u,us(S.k-.01)));if(!C.inPoly(pa,S.poly))continue;const uk=us(S.k),ur=us(S.k-S.run),z=lv.z+S.uk,sg=Math.sign(e);
  for(const c of D.cuts){if(c.poly||c.mat!=='beton'||Math.abs(c.z0-z)>.004||Math.abs(c.z1-z-S.D)>.02)continue;const nah=sg>0?c.u1:c.u0,fern=sg>0?c.u0:c.u1;if(Math.abs(nah-uk)>.03)continue;const zn=z+S.D-S.rest;
   const x=(fern-ur)*sg>0?fern:ur,zx=z+Math.max(0,(x-ur)*sg*S.m*Math.abs(e));c.poly=[[fern,c.z1],[nah,c.z1],[nah,zn],[x,zx]];if(Math.abs(x-fern)>1e-4)c.poly.push([fern,z]);c.schr=st.id;c.us=0}}});

/* ================= 6b. Wand quer unter dem Lauf ================= */
// Christian 25.12.2026 (911, Wand W15 unter dem Austritt): Die Wand lief durch Lauf und Tritt bis zur Decke hinauf. Sie endet an der
// Untersicht des Laufs, im Treppenloch gibt es über ihr keine Decke. Gilt für Schnitt, Treppenplan und 3D.
const schnittP=(P,K)=>{let R=P;const s=Math.sign(C.polyArea(K))||1;for(let i=0;i<K.length&&R.length;i++){const a=K[i],e=sub(K[(i+1)%K.length],a),f=q=>s*(e[0]*(q[1]-a[1])-e[1]*(q[0]-a[0])),N=[];R.forEach((q,j)=>{const w=R[(j+1)%R.length],x=f(q),y=f(w);if(x>=0)N.push(q);if(x*y<0)N.push(add(q,mul(sub(w,q),x/(x-y))))});R=N}return R};STX.schnittP=schnittP;
// Stücke des Laufs {poly, z(p) = Untersicht über OK fertig Boden}; gerader Lauf als Ganzes bis zur Deckenkante
function unter(st){const G=STX.shape(st),z=STX.ukS(st),B=bau(st),f=FUGE(st)+.001;
 if(G.f==='gerade'){const n=[-st.dir[1],st.dir[0]],L=G.tot+kante(st,G,B),q=(s,d)=>add(add(st.a,mul(st.dir,s)),mul(n,d)),h=G.h+f;return[{poly:[q(0,-h),q(L,-h),q(L,h),q(0,h)],z:p=>z(dot(sub(p,st.a),st.dir))}]}
 return G.treads.map(T=>{const m=G.at((T.s0+T.s1)/2),v=G.at(T.s0+1e-4),c=T.z-B.t-B.lp-B.putz;return{poly:T.poly,z:T.podest?()=>c:p=>z(T.s0+Math.max(0,Math.min(T.s1-T.s0,dot(sub(p,v.c),m.d))))}})}
// Wände des Geschosses, die den Lauf wirklich queren (nicht die Wangen daneben): Umriss reicht mehr als 10 cm in die Laufbreite
const wandP=w=>{const I=C.infC.get(w.id);if(!I||w.arc)return null;const n=I.d.length-1;return[C.pt(I,0,I.d[0]),C.pt(I,I.L,I.d[0]),C.pt(I,I.L,I.d[n]),C.pt(I,0,I.d[n])]};
function quert(st,w){const P=wandP(w);if(!P)return false;const G=STX.shape(st);if(G.f==='wendel')return false;for(const T of G.treads){const m=(T.s0+T.s1)/2,q=G.at(m),b=len(sub(q.l,q.r)),v=mul(sub(q.r,q.l),.1/b),K=[...[T.s0+.001,T.s1-.001].map(s=>add(G.at(s).l,v)),...[T.s1-.001,T.s0+.001].map(s=>sub(G.at(s).r,v))];if(b>.25){const R=schnittP(P,K);if(R.length>2&&Math.abs(C.polyArea(R))>.004)return true}}return false}
C.trQuer=()=>{let n=0;for(const st of C.M.stairs){const up=!st.ab&&C.M.levels[liOf(st)+1];if(up)for(const w of C.M.walls)if(w.lv===up.id&&!w.ab&&quert(st,w))n++}return n};// Wände quer im Treppenloch (mod/treppe.js «Beheben»)
const laeufe=w=>w.ab?[]:C.M.stairs.filter(s=>s.lv===w.lv&&!s.ab&&quert(s,w));
STX.unterLauf=(w,p)=>{let L=[p];for(const st of laeufe(w))for(const h of STX.holes(st))L=L.flatMap(q=>C.rectCut(q,h));return L};
STX.wand3=(b,w,p,zu,zo,z0)=>{const S=laeufe(w);if(!S.length)return false;let L=[p];for(const st of S)for(const u of unter(st)){const N=[];for(const q of L){const R=schnittP(q,u.poly);if(R.length<3||Math.abs(C.polyArea(R))<1e-6){N.push(q);continue}N.push(...C.rectCut(q,{poly:u.poly}));if(R.some(x=>z0+u.z(x)>zu+.005))STX.prismV(b.a,b.ids,w.id,R,zu,x=>Math.max(zu,Math.min(zo,z0+u.z(x))))}L=N}
 for(const q of L)STX.prismV(b.a,b.ids,w.id,q,zu,()=>zo);return true};
// Schnitt: geschnittene Schichten dieser Wände unter die Untersicht kürzen
H.elevPost.push(D=>{const E=D.E;if(!E.cut)return;const Dp=E.Dp||(q=>dot(sub(q,E.O),E.v)),U=q=>dot(sub(q,E.O),E.u),iv=P=>{const us=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],x=Dp(a),y=Dp(b);if(x<=0!==y<=0)us.push(U(add(a,mul(sub(b,a),x/(x-y)))))});return us.length>1?[Math.min(...us),Math.max(...us)]:null};
 for(const w of C.M.walls){const S=laeufe(w);if(!S.length)continue;const wi=iv(wandP(w)),lv=C.lvOf(w.lv);if(!wi)continue;
  for(const st of S)for(const u of unter(st)){const v=iv(u.poly);if(!v)continue;const a=Math.max(v[0],wi[0]-.001),b=Math.min(v[1],wi[1]+.001);if(b-a<1e-3)continue;const z=x=>lv.z+u.z(add(E.O,add(mul(E.u,x),mul(E.v,0))));
   for(let i=D.cuts.length-1;i>=0;i--){const c=D.cuts[i];if(c.poly||c.tb||c.fz||c.gl||c.bid||c.reihe||c.thin||c.u0<wi[0]-.002||c.u1>wi[1]+.002||c.z0<lv.z-FA-.02||c.z1>lv.z+lv.h+.01)continue;const x0=Math.max(a,c.u0),x1=Math.min(b,c.u1);if(x1-x0<1e-4||c.z1<=Math.min(z(x0),z(x1))+1e-4)continue;
    const N=[];if(x0-c.u0>1e-3)N.push({...c,u1:x0});if(c.u1-x1>1e-3)N.push({...c,u0:x1});const za=Math.min(c.z1,z(x0)),zb=Math.min(c.z1,z(x1));if(Math.max(za,zb)>c.z0+.002)N.push({...c,us:0,u0:x0,u1:x1,z1:Math.max(za,zb),poly:[[x0,c.z0],[x1,c.z0],[x1,Math.max(c.z0,zb)],[x0,Math.max(c.z0,za)]]});D.cuts.splice(i,1,...N)}}}
 // Wand des oberen Geschosses im Treppenloch: darunter ist keine Decke (mod:schnitt50 «Auflager» nur, wo eine ist)
 for(const st of C.M.stairs){const li=liOf(st),up=C.M.levels[li+1];if(!up||st.ab)continue;for(const w of C.M.walls){if(w.lv!==up.id||w.ab||!quert(st,w))continue;const wi=iv(wandP(w));if(wi)for(const h of STX.holes(st)){const v=iv(h.poly||[[h[0],h[1]],[h[2],h[1]],[h[2],h[3]],[h[0],h[3]]]);if(!v)continue;for(let i=D.cuts.length-1;i>=0;i--){const c=D.cuts[i];if(c.s50!=='aufl'||c.u0<wi[0]-.002||c.u1>wi[1]+.002||Math.abs(c.z1-(up.z-FA))>.01||c.u1<=v[0]||c.u0>=v[1])continue;
    const N=[];if(v[0]-c.u0>.005)N.push({...c,u1:v[0]});if(c.u1-v[1]>.005)N.push({...c,u0:v[1]});D.cuts.splice(i,1,...N)}}}}
 // Ortbeton: Lauf und Decke sind ein Stück, dazwischen gibt es keine Linie. Beim Element (Angabe «Konstruktion») bleibt sie.
 D.naht=[];for(const i of D.items){if(i.t!=='s'||!i.cut||!i.tb||!i.pts)continue;const st=C.M.stairs.find(s=>s.id===i.tb);if(!st||/element|vorfab|fertig/i.test(txt(st,'kon')))continue;
  i.pts.forEach((a,k)=>{const b=i.pts[(k+1)%i.pts.length];if(Math.abs(a[0]-b[0])>1e-4)return;const zu=Math.min(a[1],b[1]),zo=Math.max(a[1],b[1]);for(const c of D.cuts)if(!c.poly&&!c.thin&&!c.tb&&c.mat==='beton'&&Math.min(Math.abs(c.u0-a[0]),Math.abs(c.u1-a[0]))<.003){const p=Math.max(zu,c.z0),q=Math.min(zo,c.z1);if(q-p>.03)D.naht.push([a[0],p,q])}})}});
// Rechteck in Betonschraffur über der Naht; d Randlinie, die oben und unten stehen bleibt
STX.nahtR=(D,d)=>(D.naht||[]).map(([u,p,q])=>[[u-d,p+d],[u+d,p+d],[u+d,q-d],[u-d,q-d]]);
H.elevDraw.push(D=>D&&D.E&&D.E.cut&&D.naht&&D.naht.length?STX.nahtR(D,(+C.lw(.35)+.3)/Math.abs(C.W2S([1,0])[0]-C.W2S([0,0])[0]||1)).map(P=>`<polygon data-naht="1" points="${P.map(q=>C.W2S(q).map(v=>v.toFixed(2)).join(',')).join(' ')}" fill="${C.fillOf('beton')}" stroke="none" pointer-events="none"/>`).join(''):'');
// Eine Wand des oberen Geschosses im Treppenloch hat nichts unter sich und versperrt den Lauf
H.checks.push(()=>{const o=[];for(const st of C.M.stairs){if(st.ab)continue;const up=C.M.levels[liOf(st)+1];if(!up)continue;for(const w of C.M.walls)if(w.lv===up.id&&!w.ab&&quert(st,w)){const tr=tritteUnter(st,w),ab=C.M.stairs.find(x=>x.lv===up.id&&!x.ab&&x!==st&&quert(x,w));
  o.push(['w',`Wand ${w.id} (${up.name}) steht quer im Treppenloch der Treppe ${st.id}${tr?', über Tritt '+tr:''}: ${ab?`Als Abschluss unter der Treppe ${ab.id} geht sie bis an deren Unterkante, aber über die Treppe ${st.id} kommt niemand mehr durch`:'Sie versperrt den Lauf'}, und unter ihr ist keine Decke.`,w.id])}}return o});
// Tritte, die unter der Wand liegen (mehr als 5 cm)
function tritteUnter(st,w){const P=wandP(w),o=[];if(!P)return'';for(const [i,T] of STX.shape(st).treads.entries()){const K=[...[T.s0,T.s1].map(s=>STX.shape(st).at(s).l),...[T.s1,T.s0].map(s=>STX.shape(st).at(s).r)],R=schnittP(P,K);if(R.length>2&&Math.abs(C.polyArea(R))>.05*st.w)o.push(i+1)}return o.length>1?o[0]+' bis '+o[o.length-1]:''+(o[0]||'')}

/* ================= 7. Bedienung ================= */
STX.bauProps=el=>{const S=STX.schr(el),f=(el.fx&&el.fx.form)||'gerade';return f==='gerade'||f==='L'||f==='U'?C.row('Decke am Loch schräg: Restdicke cm',`<input type="number" data-tx="stschr" min="0" step="1" value="${el.schr?Math.round(el.schr*100):''}" placeholder="gerade" title="Beton an der Lochkante unten parallel zum Lauf abschalen. Leer = Decke gerade.">`)+(el.schr&&!S?'<p class="sub">Die Decke ist nicht dicker als die Restdicke: keine Schräge.</p>':S?`<p class="sub">Schräge ${Math.round(S.run*100)} cm lang. Restdicke und Bewehrung nach Angabe Bauingenieur.</p>`:''):''};
H.checks.push(()=>C.M.stairs.filter(s=>STX.schr(s)).map(s=>['i',`Treppe ${s.id}: Decke am Treppenloch schräg abgeschalt, Restdicke ${C.cm(s.schr)} cm. Vom Bauingenieur bestätigen lassen.`,s.id]));
C.treppebau={bau,profil,txt,KEYS,STD,mass,teile,keil:st=>{const S=STX.schr(st);return S?(S.D-S.rest)*S.run/2*(st.w+2*FUGE(st)):0}};
