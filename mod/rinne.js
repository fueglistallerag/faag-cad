// mod:rinne Flachdachrinne vor Fenstertüren auf Terrassen (Christian 25.12.2026: «vor den Fenstern beim Attika-Geschoss braucht
// es eine Rinne, wenn dort der Boden weniger als 5 % durchlässt. Also bei Platten sicher, bei Holzboden könnten wir die 5 % erreichen»).
// Regel aus 4 Admin, Merkblatt Gebäudehülle Schweiz FD 1/11 «Abdichtungsanschlüsse an Tür- und Fensterelementen» (SIA 271 Ziff. 5.2):
// - Abdichtung weniger als 60 mm über der Nutzschicht → direkt vor der Schwelle eine Flachdachrinne, Querschnitt mind. 2000 mm²,
//   direkt ins Fallrohr oder ausserhalb des Gebäudes entwässert, Rost abnehmbar; Dämmung im Schwellenbereich (300–600 mm) ≥ 350 kPa.
// - Ausnahme: frei entwässerter, grossflächiger Rost mit Fugen ≥ 8 mm und mind. 5 % Fugenanteil (Holzrost).
// - Ausnahme: gedeckter Balkon ohne direkte Bewitterung (Loggia unter einer Decke).
// Lage wie im Bürodetail 597 (AP 13Z): Rinne aussen vor dem Rahmen in der Dämmebene, «Rinne» und «RAF» nebeneinander der Wand entlang.
// Grundriss (Rost, Anschrift), Schnitt (Rinne im Belag, Belag unterbrochen), Prüfung (Holzrost mit zu kleinen Fugen).
// Für andere Module: C.rinne.liste(lvId), C.rinne.an(oeffnungsId) → {s0,s1,d0,d1,sTxt} (Wandkoordinaten, sTxt = Mitte der Anschrift).
const C=window.CAD,H=C.HOOKS;
const len=a=>Math.hypot(a[0],a[1]),sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const f1=v=>(+v).toFixed(1),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const AUSSENR=/loggia|balkon|terrasse|sitzplatz|veranda/i;
const ANS=.06,BR=.15/* Rinne 150 breit, 50 tief bei Platten: 7500 mm² ≥ 2000 mm² */,FUGE=.008,ANT=.05;

// Holzrost: Fugenanteil = Fuge / (Brett + Fuge)
function fuge(s){const b=+s.holzB||.14,f=+s.holzF||.008;return{b,f,ant:f/(b+f),ok:f>=FUGE-1e-6&&f/(b+f)>=ANT-1e-6}}
function fugeText(s){const F=fuge(s),p=(F.ant*100).toFixed(1).replace('.',',');return F.ok?`Fugenanteil ${p} %, Fuge ${Math.round(F.f*1000)} mm: lässt genug Wasser durch, vor den Fenstertüren keine Rinne nötig (mind. 8 mm und 5 %).`:`Fugenanteil ${p} %, Fuge ${Math.round(F.f*1000)} mm: zu wenig (mind. 8 mm und 5 %), vor den Fenstertüren kommt eine Rinne.`}
// Rinne nötig? Platten (Fugen < 8 mm), Kies, Substrat: ja; Holzrost nur mit zu kleinen Fugen
const braucht=t=>!(t.s.belag==='platten'&&t.s.nutz==='holz'&&fuge(t.s).ok);

// Rahmen aussen wie mod/detail50 (Lage innen / in der Dämmung / aussen am Kern)
function rahmen(x,I){const n=I.ly.length;let f0;const fd=.07;if(x.lage==='innen')f0=I.d[I.core]-fd;else if(x.lage==='daemm'){const k=I.ly[n-1][0]==='putz'?n-1:n;f0=I.d[k]}else f0=I.d[I.core+1];return f0}

let CA={k:'',L:[]};
// alle Fenstertüren (Brüstung unter 10 cm) zu einer Terrasse, mit h = Abdichtungsanschluss über dem Belag und gedeckt ja/nein
function tueren(){const M=C.M,A=C.huelle&&C.huelle.ana?C.huelle.ana():null;if(!A)return[];
 const k=JSON.stringify([C.VER||0,(M.open||[]).length,(M.terrasse||[]).map(e=>[e.lv,e.belag,e.nutz,e.holzB,e.holzF,e.abs,e.tief,e.auf])]);if(CA.k===k&&CA.A===A)return CA.L;
 const L=[];
 for(const o of M.open||[]){if((+o.sill||0)>.1||!(+o.w>.3))continue;if(o.kind!=='tuer'&&o.kind!=='fenster')continue;const w=M.walls.find(x=>x.id===o.wall);if(!w)continue;const I=C.infC.get(w.id);if(!I||!I.ly||!I.ly.length)continue;
  const n=I.ly.length,dO=I.d[n],sgo=Math.sign(rahmen(o,I)-dO)||1;// sgo: von aussen nach innen
  const q=C.pt(I,o.t,dO-sgo*.3),kq=A.at(q);if(kq<0)continue;
  const t=A.terr.find(t=>t.hi.id===w.lv&&t.set[kq]);if(!t)continue;
  // gedeckt: Geschoss darüber oder Decke über einer Loggia
  const up=A.IN[t.li+2];const ged=!!(up&&up[kq])||!!(C.huelle.gedeckt&&M.rooms.some(r=>r.lv===w.lv&&AUSSENR.test(r.name||'')&&r.poly&&r.poly.length>2&&C.inPoly(q,r.poly)&&C.huelle.gedeckt(r).some(P=>C.inPoly(q,P))));
  const h=t.zOG-t.ok;
  const f0=rahmen(o,I),dF=f0-sgo*.005,tief=Math.abs(dF-dO),br=Math.max(BR,Math.min(.25,tief)),d1=dF-sgo*br;
  const s0=o.t-o.w/2,s1=o.t+o.w/2,poly=[C.pt(I,s0,dF),C.pt(I,s1,dF),C.pt(I,s1,d1),C.pt(I,s0,d1)];
  const zB=t.ok-(t.s.belag==='platten'?.07:t.s.belag==='gruen'?.10:.07)/* auf der Abdichtung */;
  const reveal=[C.pt(I,s0,dF),C.pt(I,s1,dF),C.pt(I,s1,dO),C.pt(I,s0,dO)];
  L.push({o,w,I,t,h,ged,ok:!ged&&h<ANS-1e-4&&braucht(t),s0,s1,d0:dF,d1,dO,sgo,poly,reveal,zB,zT:t.ok,sTxt:s0+(s1-s0)*.27})}
 CA={k,A,L};return L}
const alle=()=>tueren().filter(r=>!r.ged&&r.h<ANS-1e-4);
const liste=lv=>tueren().filter(r=>r.ok&&(!lv||r.w.lv===lv));
// mod:dach3d kein Anschlussblech (Aufbordung 15 cm) vor einer Fenstertür: dort geht die Abdichtung unter der Schwelle an den Rahmen
function ohneTueren(runs){let D;try{D=tueren()}catch(e){return runs}if(!D.length)return runs;const out=[];
 for(const x of runs){const L=len(sub(x.b,x.a));let iv=[[0,L]];
  for(const d of D){if(d.t!==x.t)continue;const P0=C.pt(d.I,d.s0,d.dO),P1=C.pt(d.I,d.s1,d.dO);if(Math.abs(dot(sub(P0,x.a),x.n))>.08||Math.abs(dot(sub(P1,x.a),x.n))>.08)continue;
   const a=Math.min(dot(sub(P0,x.a),x.u),dot(sub(P1,x.a),x.u)),b=Math.max(dot(sub(P0,x.a),x.u),dot(sub(P1,x.a),x.u));iv=iv.flatMap(([p,q])=>b<=p||a>=q?[[p,q]]:[[p,Math.max(p,a)],[Math.min(q,b),q]].filter(([p,q])=>q-p>.05))}
  for(const [p,q] of iv)out.push(p===0&&q===L?x:{...x,a:add(x.a,mul(x.u,p)),b:add(x.a,mul(x.u,q))})}
 return out}

// ---------- Grundriss: Rinne mit Rost, Anschrift «Rinne» (RAF daneben, mod/fenstertueren) ----------
H.planDraw.push(lv=>{if((C.scale||50)>100)return'';const R=liste(lv);if(!R.length)return'';const W2S=C.W2S,lw=C.lw;let o='<g pointer-events="none" data-rinne="1">';
 for(const r of R){const P=r.poly.map(W2S);o+=`<path d="M${P.map(p=>f1(p[0])+' '+f1(p[1])).join('L')}Z" fill="#fff" stroke="#111" stroke-width="${lw(.18)}"/>`;
  const st=.03,px=st*C.pv.s;if(px>=2.2){let d='';for(let s=r.s0+st;s<r.s1-st/2;s+=st){const a=W2S(C.pt(r.I,s,r.d0)),b=W2S(C.pt(r.I,s,r.d1));d+=`M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`}o+=`<path d="${d}" stroke="#777" stroke-width="${lw(.07)}" fill="none"/>`}
  const fs=Math.min(C.T(1.8),Math.abs(r.d1-r.d0)*C.pv.s*.75);if(fs>=4){const c=W2S(C.pt(r.I,r.sTxt,(r.d0+r.d1)/2)),u=sub(C.pt(r.I,1,0),C.pt(r.I,0,0));let a=Math.atan2(W2S([u[0],u[1]])[1]-W2S([0,0])[1],W2S([u[0],u[1]])[0]-W2S([0,0])[0])*180/Math.PI;if(a>90)a-=180;if(a<-90)a+=180;
   o+=`<rect x="${f1(c[0]-fs*1.5)}" y="${f1(c[1]-fs*.6)}" width="${f1(fs*3)}" height="${f1(fs*1.2)}" fill="#fff" transform="rotate(${f1(a)} ${f1(c[0])} ${f1(c[1])})"/><text transform="translate(${f1(c[0])},${f1(c[1])}) rotate(${f1(a)})" text-anchor="middle" dominant-baseline="middle" font-family="${C.FONT}" font-size="${f1(fs)}" fill="#111" data-rinne-txt="1">Rinne</text>`}}
 return o+'</g>'});

// ---------- Schnitt: Belag unterbrochen, Rinne als U-Profil auf der Abdichtung, Rost oben ----------
H.elevData&&H.elevData.push(({E,cuts,ivCut,U})=>{if(!E||!E.cut)return;const Dp=q=>dot(sub(q,E.O),E.v);
 // jede Fenstertür zur Terrasse: unter der Leibung Dämmung (druckfest) und Abdichtung bis an den Rahmen, am Rahmen mind. 5 cm hoch (Merkblatt GH FD 1/11)
 for(const r of tueren()){const ds=r.reveal.map(Dp);if(!(Math.min(...ds)<0&&Math.max(...ds)>0))continue;const iv=ivCut(r.reveal);if(!iv||iv[1]-iv[0]<.02)continue;
  const uF=U(C.pt(r.I,r.o.t,r.d0)),uO=U(C.pt(r.I,r.o.t,r.dO)),fl=Math.abs(iv[0]-uF)<Math.abs(iv[1]-uF)?iv[0]:iv[1],ou=fl===iv[0]?iv[1]:iv[0];
  const zA=r.zB;let zS=-1e9;for(const c of cuts){if(c.thin||c.poly||c.mat!=='beton')continue;if(c.u1<=iv[0]+.005||c.u0>=iv[1]-.005)continue;if(c.z1<=zA+.002&&c.z1>zS)zS=c.z1}
  if(zS>-1e8&&zA-.01-zS>.005)cuts.push({u0:iv[0],u1:iv[1],z0:zS,z1:zA-.01,mat:'daemm',thin:1,rinne:2});
  if((C.scale||50)>20){if(E._abd)for(const P of E._abd){const tol=(C.scale||50)*.0008+.02/* Linie beginnt 0.8 mm vor der Wand (mod/huelle) */,e0=Math.abs(P[0][0]-ou)<tol,e1=Math.abs(P[P.length-1][0]-ou)<tol;if(!e0&&!e1)continue;const tail=[[ou,zA],[fl,zA],[fl,zA+.05]];if(e1){P.pop();P.push(...tail)}else{P.shift();P.unshift(...tail.reverse())}break}}
  else cuts.push({u0:iv[0],u1:iv[1],z0:zA-.01,z1:zA,mat:'andere',thin:1,rinne:2},{u0:Math.min(fl,fl+(ou>fl?.004:-.004)),u1:Math.max(fl,fl+(ou>fl?.004:-.004)),z0:zA-.01,z1:zA+.05,mat:'andere',thin:1,rinne:2})}
 const R=liste();if(!R.length)return;
 for(const r of R){const ds=r.poly.map(Dp);if(!(Math.min(...ds)<0&&Math.max(...ds)>0))continue;const iv=ivCut(r.poly);if(!iv||iv[1]-iv[0]<.02)continue;const [u0,u1]=iv;
  // Belag und Stelzlager über der Rinne weg
  for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(c.poly||!c.thin||c.rinne)continue;if(!(c.mat==='ub'||c.mat==='luft'||c.mat==='holz'))continue;if(c.z0<r.zB-.005||c.z1>r.zT+.005)continue;if(c.u1<=u0+.001||c.u0>=u1-.001)continue;
   const a={...c,u1:u0},b={...c,u0:u1};cuts.splice(i,1);if(a.u1-a.u0>.003)cuts.push(a);if(b.u1-b.u0>.003)cuts.push(b)}
  const d=.003,z0=r.zB,z1=r.zT;
  
  const uF=U(C.pt(r.I,r.o.t,r.d0)),uO=U(C.pt(r.I,r.o.t,r.d1));/* Anschrift an der Schnittfläche (wird zwischen den Aufrufen wiederverwendet, E nicht) */cuts.push({u0,u1:u0+d,z0,z1,mat:'stahl',thin:1,rinne:1},{u0:u1-d,u1,z0,z1,mat:'stahl',thin:1,rinne:1},{u0,u1,z0,z1:z0+d,mat:'stahl',thin:1,rinne:1,rinneL:{u0,u1,z0,z1,dir:uO>uF?1:-1}})}});
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut)return'';const L=(D.cuts||[]).filter(c=>c.rinneL).map(c=>c.rinneL);if(!L.length)return'';const E=D.E,lw=C.lw;let o='<g pointer-events="none" data-rinne-s="1">';const seen=new Set();
 for(const x of L){const kk=x.u0.toFixed(3);if(seen.has(kk))continue;seen.add(kk);const a=C.W2S([x.u0,x.z1]),b=C.W2S([x.u1,x.z1]);
  // Rost (Gitter) bündig mit dem Belag
  o+=`<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="#111" stroke-width="${lw(.25)}"/>`;
  // Anschrift zur Terrasse hin nach oben (nicht durch die Decke)
  const fs=C.T(1.8),k=C.T(1),dir=x.dir,m=C.W2S([(x.u0+x.u1)/2,x.z1-.02]),an=dir>0?'start':'end';
  o+=`<g data-aufort="${C.esc(JSON.stringify({id:'rinne',n:1,A:[[[+((x.u0+x.u1)/2).toFixed(3),+(x.z1-.02).toFixed(3)]]]}))}" font-family="${C.FONT}" font-size="${f1(fs)}" fill="#111"><path d="M${f1(m[0])} ${f1(m[1])}l${f1(dir*k*6)} ${f1(-k*9)}h${f1(dir*k*3)}" stroke="#111" stroke-width="${lw(.13)}" fill="none"/>`+
   `<text x="${f1(m[0]+dir*k*9.6)}" y="${f1(m[1]-k*9.4-fs*.6)}" text-anchor="${an}">Rinne mit Rost, direkt entwässert</text>`+
   `<text x="${f1(m[0]+dir*k*9.6)}" y="${f1(m[1]-k*9.4+fs*.6)}" text-anchor="${an}">Dämmung unter der Schwelle ≥ 350 kPa</text></g>`}
 return o+'</g>'});

// ---------- Prüfung: Holzrost mit zu kleinen Fugen (Rinne gezeichnet) ----------
H.checks.push(()=>{const o=[];try{const A=C.huelle&&C.huelle.ana();if(!A)return o;const nR=new Map();for(const r of alle())if(r.ok)nR.set(r.t,(nR.get(r.t)||0)+1);
 for(const [t,n] of nR){if(!(t.s.belag==='platten'&&t.s.nutz==='holz'))continue;const F=fuge(t.s),el=(C.M.terrasse||[]).find(e=>e.lv===t.hi.id);
  o.push(['w',`${t.hi.name}: Holzrost mit Fuge ${Math.round(F.f*1000)} mm und Fugenanteil ${(F.ant*100).toFixed(1).replace('.',',')} % lässt zu wenig Wasser durch (mind. 8 mm und 5 %) – vor ${n} Fenstertür${n>1?'en':''} ist eine Rinne gezeichnet. Mit breiteren Fugen entfällt sie.`,el&&el.id])}}catch(e){console.warn('rinne',e)}return o});

C.rinne={liste,alle,tueren,ohneTueren,fuge,fugeText,an:id=>{const r=liste().find(r=>r.o.id===id);return r?{s0:r.s0,s1:r.s1,d0:r.d0,d1:r.d1,sTxt:r.sTxt}:null}};

// ---------- Fenstertür auf der abgesenkten Decke: Rahmen bis auf den Beton, Dämmung bis an den Rahmen ----------
// Christian 26.12.2026 («Fensterrahmen bis Beton … sonst haben wir eine Wärmebrücke», Skizze 911 Schnitt A): unter der Tür stand der Beton der
// Decke innen bis zur Aussenkante, also eine Wärmebrücke. Neu: der Absatz der Decke liegt an der Innenkante des Rahmens, darunter läuft die
// abgesenkte Decke durch; der Rahmen (Verbreiterung) geht bis auf sie hinunter, die Dämmung (druckfest, ≥ 350 kPa) unter der Rinne bis an den
// Rahmen. Nur in der Öffnung: wo daneben eine Wand steht, bleibt ihr Auflager. Statik nach Angabe Bauingenieur.
const FD=.07/* Bautiefe Rahmen wie rahmen() */;
setTimeout(()=>H.elevPost&&H.elevPost.push(D=>{const E=D&&D.E;if(!E||!E.cut||!D.cuts)return;const U=q=>dot(sub(q,E.O),E.u),Dp=E.Dp||(q=>dot(sub(q,E.O),E.v));
 const ivc=p=>{const us=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U(add(a,mul(sub(b,a),t))))}}return us.length>=2?[Math.min(...us),Math.max(...us)]:null};
 let rs;try{rs=tueren()}catch(e){return}
 for(const r of rs){if(r.ged)continue;const iv=ivc(r.reveal);if(!iv||iv[1]-iv[0]<.02)continue;
  const f0=rahmen(r.o,r.I),uFo=U(C.pt(r.I,r.o.t,f0)),uFi=U(C.pt(r.I,r.o.t,f0+r.sgo*FD)),uO=U(C.pt(r.I,r.o.t,r.dO)),sg=Math.sign(uFi-uO)||1;
  const a=Math.min(uO,uFi),b=Math.max(uO,uFi),zA=r.zB;
  // abgesenkte Decke aussen vor der Tür: Oberkante
  const out=D.cuts.filter(c=>!c.poly&&!c.thin&&c.mat==='beton'&&c.z1<zA-.05&&(sg>0?c.u1>uO-.03&&c.u1<uO+.03:c.u0>uO-.03&&c.u0<uO+.03)).sort((x,y)=>y.z1-x.z1)[0];if(!out)continue;const zL=out.z1;
  // Decke innen reicht unter der Tür höher hinauf? sonst nichts zu tun
  const hoch=D.cuts.filter(c=>!c.poly&&!c.thin&&c.mat==='beton'&&c.u1>a+.003&&c.u0<b-.003&&c.z1>zL+.02&&c.z1<=zA+.002);if(!hoch.length)continue;
  const zT=Math.max(...hoch.map(c=>c.z1));
  // Bodenaufbau innen bis an den Rahmen (die innere Leibung unter der Tür war leer)
  for(const c of D.cuts){if(!c.thin||c.poly||c.rinne||c.ftUnten||c.z0<zT-.005||c.z0>zT+.2)continue;if(sg>0){if(c.u0>uFi+.003&&c.u0<uFi+.25&&c.u1>c.u0)c.u0=uFi}else if(c.u1<uFi-.003&&c.u1>uFi-.25)c.u1=uFi}
  for(const c of hoch){const i=D.cuts.indexOf(c);const R=[];if(c.u0<a-1e-4)R.push({...c,u1:a});if(c.u1>b+1e-4)R.push({...c,u0:b});const m0=Math.max(c.u0,a),m1=Math.min(c.u1,b);if(c.z0<zL-1e-4)R.push({...c,u0:m0,u1:m1,z1:zL});D.cuts.splice(i,1,...R)}
  // alte dünne Dämmung unter der Rinne zwischen Aussenkante und Rahmen weg
  for(let i=D.cuts.length-1;i>=0;i--){const c=D.cuts[i];if(c.rinne===2&&c.mat==='daemm'&&c.u0>=a-.003&&c.u1<=b+.003)D.cuts.splice(i,1)}
  const xa=Math.min(uO,uFo),xb=Math.max(uO,uFo),fa=Math.min(uFo,uFi),fb=Math.max(uFo,uFi);
  if(xb-xa>.003&&zA-.01-zL>.003)D.cuts.push({u0:xa,u1:xb,z0:zL,z1:zA-.01,mat:'daemm',art:'d_xps',thin:1,rinne:2,ftUnten:1});
  if(fb-fa>.003)D.cuts.push({u0:fa,u1:fb,z0:zL,z1:zA,mat:'frame',thin:1,ftUnten:2});
  (E._ftU||(E._ftU=[])).push({u:(xa+xb)/2,z:zL,o:r.o.id})}}),20);
// Rahmen bis auf den Beton als ein Profil (Christian 26.12.2026: «Sichtbar dass dies der Rahmen vom Fenster ist, sollte durchgehende Linie
// sein»): die Querlinie zwischen Verbreiterung und Rahmen darüber wird überdeckt, die Seitenlinien laufen durch
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut||!D.cuts)return'';let o='';for(const c of D.cuts){if(c.ftUnten!==2)continue;const sw=C.lw(.25),a=C.W2S([c.u0,c.z1]),b=C.W2S([c.u1,c.z1]),x0=Math.min(a[0],b[0])+sw*.6,x1=Math.max(a[0],b[0])-sw*.6;if(x1-x0<1)continue;
 o+=`<rect data-ftdurch="1" x="${x0.toFixed(2)}" y="${(a[1]-sw*1.2).toFixed(2)}" width="${(x1-x0).toFixed(2)}" height="${(sw*2.4).toFixed(2)}" fill="#fff" stroke="none" pointer-events="none"/>`}return o});
