// mod:detail20 – Detaillierung 1:20 aus dem Modell für alle Detailpläne (Christian 25.12.2026: «Detaillierungsgrad 1:20 ist dann mit Verputz, Fenster haben
// Rahmen und Flügel … Der Boden hat eine Sockelleiste»). Gemeinsame Teile für Nasszellen (mod/nasszelle.js), Küchen, Schränke, Treppen (mod/detailplan.js):
// - putzGrund(lv,L,HB): Verputz im Grundriss auf allen Wandflächen, Stärke aus dem Wandtyp (C.WT[typ].putz [innen, aussen]); Leichtbau und Vorwand haben keinen
// - putzSchnitt(DA,lv,px,B,r,Hh): Verputz an den geschnittenen Wänden links und rechts
// - fenster(X,x,w,HB): Blendrahmen, Flügel mit Überschlag, Glas, Stulp, Überdämmung, Storenkasten; Profil gleich wie im Schnitt (mod/schnitt50.js)
// - tuer(X,x,w,HB), tuerAnsicht(x,a,b): Umfassungszarge UD wie im 1:50 (mod/detail50.js zargeklick) mit Türblatt im Falz
// - sockel(r): Höhe der Sockelleiste in m. Bürostandard 4 cm (617 WG3-037 «4 Sockel»), je Raum r.sok, 0 = keine. Nie dort, wo Platten bis auf den Boden gehen.
// Masse bleiben Rohmasse: der Verputz liegt vor der rohen Wandfläche.
const C=window.CAD,z=()=>C.z20;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const winfo=w=>C.infC.get(w.id)||C.info(w);
const SOK=.04,SOKD=.01;// Bürostandard Sockelleiste: Höhe, Stärke
const putz=w=>{const t=C.WT[w.type];return w.vw||!t||!t.putz?[0,0]:[+t.putz[0]||0,+t.putz[1]||0]};

// Anschlagstein im Einsteinmauerwerk: an Aussentür (o.ans in m) und Fenster (o.ans=1)
const anschlag=o=>{const A=C.leibO(o)||C.ansF(o);return A&&A.as?A:null};

/* ---------- Verputz im Grundriss ---------- */
function putzGrund(lv,L,HB){const T=[],G=[];
 for(const w of C.M.walls){if(w.lv!==lv||w.ab)continue;const I=winfo(w),n=I.ly.length,P=putz(w);C.wallPieces(w,(i,p)=>{const q=z().schneid(p.map(L),HB);if(q.length>2)T.push({k:'w',p:q})});
  [[I.d[0],P[0]],[I.d[n],P[1]]].forEach(([d,s])=>{if(s>0)G.push({a:L(C.pt(I,0,d)),u:nrm(sub(L(C.pt(I,1,d)),L(C.pt(I,0,d)))),L:I.L,s})});
  // Aussenputz läuft um die Ecke über den Anschlagstein bis an den Rahmen (Christian 26.12.2026: «Verputz auch über Anschlagstein»)
  for(const o of C.opsOf(w)){const A=anschlag(o);if(!A)continue;for(const [t,k] of [[o.t-o.w/2,1],[o.t+o.w/2,-1]]){const q=z().schneid([[t,A.d0],[t+k*A.b,A.d0],[t+k*A.b,A.dn],[t,A.dn]].map(c=>L(C.pt(I,c[0],c[1]))),HB);if(q.length>2)T.push({k:'w',p:q});if(A.p>0){const a=L(C.pt(I,t+k*A.b,A.d0)),b=L(C.pt(I,t+k*A.b,A.dn));G.push({a,u:nrm(sub(b,a)),L:len(sub(b,a)),s:A.p,g:.02})}}}}
 let o='';for(const f of z().flaechen(T))for(let R of f.ringe){R=R.filter((p,i)=>len(sub(p,R[(i+1)%R.length]))>.002);const n=R.length;if(n<3)continue;
  const K=R.map((a,i)=>{const b=R[(i+1)%n],u=nrm(sub(b,a)),m=mul(add(a,b),.5);let s=0;if(!z().amRand(a,b,HB))for(const g of G){if(Math.abs(cr(g.u,u))>.01||Math.abs(cr(sub(m,g.a),g.u))>.003)continue;const t=dot(sub(m,g.a),g.u);const g_=g.g||.6;if(t>-g_&&t<g.L+g_)s=Math.max(s,g.s)}return{a,b,u,n:[u[1],-u[0]],s}});
  // zusammenhängende verputzte Strecken; an Ecken auf Gehrung, an Leibungen und am Bildrand bündig
  K.forEach((k,i)=>{if(!k.s)return;const v=K[(i+n-1)%n],h=K[(i+1)%n],e=(q,p)=>{const c=cr(k.u,q.u);if(!q.s||Math.abs(c)<.05)return add(p,mul(k.n,k.s));const A=add(k.a,mul(k.n,k.s)),B=add(q.a,mul(q.n,q.s));return add(A,mul(k.u,cr(sub(B,A),q.u)/c))};
   const p=e(v,k.a),q=e(h,k.b);if(dot(sub(q,p),k.u)<.001)return;o+=z().li([p,q],.13);for(const [x,y,w] of [[k.a,p,v],[k.b,q,h]])if(!w.s&&!z().amRand(x,add(x,mul(k.n,.002)),HB))o+=z().li([x,y],.13)})}
 return o&&`<g data-putz="1" pointer-events="none">${o}</g>`}

/* ---------- Verputz im Schnitt: an beiden geschnittenen Wänden, beide Wandseiten ---------- */
// A, B Lage der beiden Wandflächen, zu Unterkante der Wand (Geschoss darüber im Treppenschnitt)
function putzSchnitt(DA,lv,z0,px,B,r,Hh,HB,sockel,A=0,zu=0){let o='';const F=[];
 for(const [x0,s] of [[A,-1],[B,1]]){if(x0===null)continue;const S=z().stapel(lv,px(x0-s*.01),mul(r,s));S.forEach(([a,b,w],i)=>{const I=winfo(w),P=putz(w),vor=dot(I.n,mul(r,s))>0,aussen=I.ly.slice(I.core+1).some(l=>l[0]==='daemm');
   if(!i)F.push({x:x0,n:-s,s:P[vor?0:1],innen:1});if(i===S.length-1)F.push({x:x0+s*(b-.01),n:s,s:P[vor?1:0],innen:0,ganz:aussen})})}
 for(const f of F){if(!f.s&&!f.innen)continue;const T=[];for(const c of DA.cuts){if(c.poly||c.thin||c.kpa||/^(frame|glas)$/.test(c.mat))continue;if(Math.min(Math.abs(c.u0-f.x),Math.abs(c.u1-f.x))<.004&&(f.n>0?c.u1<f.x+.004:c.u0>f.x-.004))T.push([c.z0-z0,c.z1-z0])}
  T.sort((a,b)=>a[0]-b[0]);const V=[];for(const [a,b] of T){const l=V[V.length-1];if(l&&a<l[1]+.003)l[1]=Math.max(l[1],b);else V.push([a,b])}
  for(let [a,b] of V){if(!f.ganz){a=Math.max(a,zu);b=Math.min(b,Hh)}if(b-a<.02)continue;const x=f.x+f.n*f.s,q=f.s&&z().strecke([x,a],[x,b],HB);if(q)o+=z().li(q,.13)+[a,b].filter(v=>!f.ganz&&v>zu+.002&&v<Hh-.002).map(v=>z().li([[f.x,v],[x,v]],.13)).join('');
   if(f.innen&&a<zu+.005&&sockel(f.n>0?0:1))o+=z().po(z().re(x,x+f.n*SOKD,zu,zu+sockel.h),'#dcdcdc',.18,' data-sockel="s"')}}
 return o&&`<g data-putz="1" pointer-events="none">${o}</g>`}
const sockel=r=>r.sok===undefined?SOK:Math.max(0,+r.sok||0);

/* ---------- Fenster und Türen im Grundriss ---------- */
function helfer(X,w,HB){const I=winfo(w),Q=(s,d)=>X.L(C.pt(I,s,d));return{I,n:I.ly.length,Q,l:(a,b,wd,q)=>{const s=z().strecke(a,b,HB);return s?z().li(s,wd,q):''},f:(P,fi,wd,q)=>{const p=z().schneid(P.map(c=>Q(c[0],c[1])),HB);return p.length>2?z().po(p,fi,wd,q):''}}}
// Anschlagstein vor dem Rahmen, je Seite ein Stein
function stein(A,x,{Q,l,f}){const D=A.I.ly[A.i],fi=C.fillOf(D[5]&&C.HATCH[D[5]]?D[5]:D[0]);let o='';for(const [t,k] of [[x.t-x.w/2,1],[x.t+x.w/2,-1]]){const u=t+k*A.b;o+=f([[t,A.d0],[u,A.d0],[u,A.dn],[t,A.dn]],fi,0,' data-d20="anschlag"')+l(Q(t,A.d0),Q(t,A.dn),.18)+l(Q(t,A.d0),Q(u,A.d0),.35)+l(Q(u,A.d0),Q(u,A.dn),.35)+l(Q(t,A.dn),Q(u,A.dn),.35)}return o}
function fenster(X,x,w,HB){const {I,n,Q,l,f}=helfer(X,w,HB),LO=x.t-x.w/2,HI=x.t+x.w/2,FL=C.fenL(x)/* mod:rahmenverb */,lo=FL.t-FL.w/2,hi=FL.t+FL.w/2;let a,o='';if(x.lage==='innen')a=I.d[I.core]-.07;else if(x.lage==='daemm')a=I.d[I.ly[n-1][0]==='putz'?n-1:n];else a=C.kF(x,I);
 const AN=anschlag(x),lap=C.d50?C.d50.lapSe(x,'l'):0,lapR=C.d50?C.d50.lapSe(x,'r'):0,iD=I.ly.findIndex((q,i)=>i>I.core&&q[0]==='daemm'),D=iD>=0&&I.ly[iD];
 // Überdämmung des Blendrahmens: Dämmung läuft vor den Rahmen
 if(lap>0&&D&&Math.abs(I.d[n]-a)>.02)for(const [t,k,lap_] of [[LO,1,lap],[HI,-1,lapR]])o+=f([[t,a],[t+k*lap_,a],[t+k*lap_,I.d[n]],[t,I.d[n]]],C.fillOf(D[5]&&C.HATCH[D[5]]?D[5]:D[0]),0)+l(Q(t+k*lap_,a),Q(t+k*lap_,I.d[n]),.18)+l(Q(t,I.d[n]),Q(t+k*lap_,I.d[n]),.18);
 if(AN)o+=stein(AN,x,{Q,l,f});
 if(x.sill>0)o+=l(Q(LO,I.d[0]),Q(HI,I.d[0]),.18)+l(Q(LO+lap,I.d[n]),Q(HI-lapR,I.d[n]),.18);
 if(x.sill>.3)o+=l(Q(LO,I.d[0]+.02),Q(HI,I.d[0]+.02),.18)+l(Q(LO,I.d[0]),Q(LO,I.d[0]+.02),.18)+l(Q(HI,I.d[0]),Q(HI,I.d[0]+.02),.18);// Fensterbrett 2 cm vor der Wand
 for(const [p,q] of [[LO,lo],[hi,HI]])if(q-p>.002)o+=f([[p,a],[q,a],[q,a+.07],[p,a+.07]],'#fff',.35,' data-d20="rv"');
 const fest=x.oa==='fest',nf=fest&&!x.teil?1:Math.max(1,Math.min(6,+x.fl||(FL.w>1.6?2:1)));
 if(FL.w<.3)return o+f([[lo,a],[hi,a],[hi,a+.07],[lo,a+.07]],'#fff',.35);
 o+=f([[lo+.05,a],[hi-.05,a],[hi-.05,a+.07],[lo+.05,a+.07]],'#fff',0);const G=[lo+(fest?.06:.125)];
 for(const [t,k] of [[lo,1],[hi,-1]]){o+=f([[t,a],[t+k*.07,a],[t+k*.07,a+.03],[t+k*.045,a+.03],[t+k*.045,a+.07],[t,a+.07]],'#fff',.35,' data-d20="rahmen"');
  if(!fest)o+=f([[t+k*.047,a+.032],[t+k*.125,a+.032],[t+k*.125,a+.092],[t+k*.02,a+.092],[t+k*.02,a+.07],[t+k*.047,a+.07]],'#fff',.25,' data-d20="fluegel"')}
 const ww=(FL.w-.14)/nf;for(let j=1;j<nf;j++){const c=lo+.07+j*ww;o+=f([[c-.055,a+.032],[c+.055,a+.032],[c+.055,a+.092],[c-.055,a+.092]],'#fff',.25,' data-d20="stulp"')+l(Q(c,a+.032),Q(c,a+.092),.18);G.push(c-.055,c+.055)}G.push(hi-(fest?.06:.125));
 for(let j=0;j<G.length;j+=2)if(G[j+1]-G[j]>.02)o+=f([[G[j],a+.047],[G[j+1],a+.047],[G[j+1],a+.077],[G[j],a+.077]],'#d6e8f5',.18,' data-d20="glas"')+l(Q(G[j],a+.062),Q(G[j+1],a+.062),.13);
 // Storenkasten darüber gestrichelt, Führungsschienen geschnitten (mod:sonnenschutz)
 const K=x.sk&&C.sonne&&C.sonne.nische(x);if(K)o+=f([[LO+lap,K.kF],[HI-lapR,K.kF],[HI-lapR,K.kB],[LO+lap,K.kB]],'none',.13,z().da());
 if(x.sk&&C.sonne)for(const P of C.sonne.schienen(x))o+=f(P,'#fff',.18,' data-d20="schiene"');
 return o}
// Umfassungszarge: Spiegel auf beiden Seiten 2 cm über die Leibung, Falz auf der Aufschlagseite
const ZA=.04,ZF=.015,UE=.02,SP=.012;
function tuer(X,x,w,HB,ang){if(aussen(x,w))return aussentuer(X,x,w,HB,ang);const {I,n,Q,l,f}=helfer(X,w,HB),lo=x.t-x.w/2,hi=x.t+x.w/2,g=x.swing==='out'?-1:1,v=g>0?I.d[0]:I.d[n],T=Math.abs(I.d[n]-I.d[0]),sg=g,za=Math.min(ZA,x.w/4),P=putz(w),pv=g>0?P[0]:P[1],ph=g>0?P[1]:P[0];let o='';
 for(const [t,k] of [[lo,1],[hi,-1]]){const d0=v+sg*(pv+SP),d1=v-sg*(T+ph+SP);o+=f([[t-k*UE,d0],[t+k*(za-ZF),d0],[t+k*(za-ZF),v-sg*.04],[t+k*za,v-sg*.04],[t+k*za,d1],[t-k*UE,d1],[t-k*UE,v-sg*(T+ph)],[t,v-sg*(T+ph)],[t,v+sg*pv],[t-k*UE,v+sg*pv]],'#fff',.25,' data-d20="zarge"')}
 const li_=x.hinge!=='r',hs=li_?lo:hi,k=li_?1:-1,wl=Math.max(.2,x.w-2*(za-ZF)-.004),ht=hs+k*(za-ZF),d0=v+sg*(pv+SP),B=(t,q)=>{const c=Math.cos(t),s=Math.sin(t);return[ht+k*(wl*c-q*s),d0+sg*(wl*s+q*c)]},bo=[];
 for(let i=0;i<=24;i++)bo.push(Q(...B(ang*i/24,0)));for(let i=1;i<bo.length;i++)o+=l(bo[i-1],bo[i],.13);
 const e=[Math.cos(ang),Math.sin(ang)],q=(a,b)=>[ht+k*(a*e[0]+b*e[1]),d0+sg*(a*e[1]-b*e[0])];// Blatt 4 cm, innen vom Band
 return o+f([q(0,0),q(wl,0),q(wl,.04),q(0,.04)],'#fff',.25,' data-d20="blatt"')+[[.04,1],[0,-1]].map(([b0,r])=>f([q(wl-.067,b0),q(wl-.053,b0),q(wl-.053,b0+r*.05),q(wl-.185,b0+r*.05),q(wl-.185,b0+r*.036),q(wl-.067,b0+r*.036)],'#fff',.13,' data-d20="griff"')).join('')+l(Q(lo+za-ZF,v),Q(hi-za+ZF,v),.13)}
// Türen in der Aussenwand haben einen Rahmen, auch im Einsteinmauerwerk ohne Leibungsdämmung
const aussen=(x,w)=>{const t=C.WT[(w||{}).type];return!!(x.ea||C.leibO(x)||t&&(t.gr==='aussen'||/^FWA/.test(w.type)||t.aw||t.layers.some(l=>l[0]==='daemm')))};
// Aussentür, Haustür, Tor: Leibungsdämmung oder Anschlagstein bis an den Rahmen (Kern C.leibO). Im 1:20 mit Profil (Christian 26.12.2026: «Detaillierungsgrad
// höher, Überfälzung bei Türflügel», «Rahmen um Glas»): ein Rahmen je Wandseite, Pfosten zwischen Blatt und Glas, Blatt 68 mm im Falz mit Überschlag,
// Dichtung, Band, Schloss mit Schliessblech, Griffe (aussen Stossgriff oder Drücker, mod/tueranschluss). Profilmasse nach Büroplan Hauseingangstüre, Fabrikat offen.
const AF={f:.015/* Falz seitlich */,t:.05/* Falztiefe */,u:.015/* Überschlag */,d:.022/* Dicke Überschlag */,l:.004/* Luft */},SCHIENE=.09/* Führung seitlich, Sektionaltor BR40: Platzbedarf 90 mm */,TORD=.042;
function aussentuer(X,x,w,HB,ang){const {I,n,Q,l,f}=helfer(X,w,HB),lo=x.t-x.w/2,hi=x.t+x.w/2,LB=C.leibO(x),sa=Math.sign(I.d[n]-I.d[0])||1,mC=(I.d[I.core]+I.d[I.core+1])/2,tor=x.ea==='garage',R=tor?0:C.d20.rahmenR(x);let o='';
 const RE=(a,b,c,d,fi,wd,q)=>f([[a,c],[b,c],[b,d],[a,d]],fi,wd,q);
 if(LB&&LB.as)o+=stein(LB,x,{Q,l,f});else if(LB){const D=I.ly[LB.i],fi=C.fillOf(D[5]&&C.HATCH[D[5]]?D[5]:D[0]),d0=LB.d0,wd=.25;for(const [t,k] of [[lo,1],[hi,-1]])o+=RE(t,t+k*LB.b,d0,LB.dn,fi,0,' data-d20="leibung"')+l(Q(t,d0),Q(t,LB.dn),.18)+l(Q(t,d0),Q(t+k*LB.b,d0),wd)+l(Q(t+k*LB.b,d0),Q(t+k*LB.b,LB.dn),wd)+l(Q(t,LB.dn),Q(t+k*LB.b,LB.dn),wd)}
 o+=l(Q(lo,I.d[0]),Q(hi,I.d[0]),.13)+l(Q(lo+(LB?LB.b+(LB.p||0):0),I.d[n]),Q(hi-(LB?LB.b+(LB.p||0):0),I.d[n]),.13);
 if(tor){const e=I.d[0]-sa*((x.typ||'sek')==='roll'?.38:C.torET?C.torET(x):x.h+.75),q=z().da(),y=v=>I.d[0]-sa*v;
  // Torblatt und Führung sind zwei Elemente: das Blatt läuft hinter der Öffnung, die Führung steht daneben an der Wand
  o+=RE(lo,hi,y(.052),y(.01),'#fff',.35,' data-d20="tor"');for(const [t,k] of [[lo,-1],[hi,1]]){const a=t+k*.012,b=t+k*SCHIENE,Z_=[[a,y(0)],[b,y(0)],[b,y(.1)],[b-k*.02,y(.1)],[b-k*.02,y(.012)],[a,y(.012)]];o+=f(Z_,'#fff',.25,' data-d20="fuehrung"')+f([[t+k*.02,y(.02)],[t+k*.055,y(.02)],[t+k*.055,y(.075)],[t+k*.02,y(.075)],[t+k*.02,y(.07)],[t+k*.05,y(.07)],[t+k*.05,y(.025)],[t+k*.02,y(.025)]],'#fff',.18,' data-d20="schiene"')}
  const c=.045;return o+[[lo-c,lo-c,y(.1),e],[hi+c,hi+c,y(.1),e],[lo-c,hi+c,e,e]].map(([s0,s1,d0,d1])=>l(Q(s0,d0),Q(s1,d1),.18,q)).join('')}
 let A=lo+R,B=hi-R,r0=LB?LB.f0:I.d[I.core],r1=LB?LB.d0:I.d[I.core]+sa*C.TUERD,li_=x.hinge!=='r',T=null;const PF=C.tueran?C.tueran.PF:.08;
 if(x.ea==='haustuer'){const st=Math.max(.2,Math.min(x.w-.6,+x.st||.4)),r=(x.sts||'r')==='r';r0=mC-sa*C.TUERD/2;r1=mC+sa*C.TUERD/2;T=r?[hi-st,hi-R]:[lo+R,lo+st];if(r)B=hi-st;else A=lo+st;li_=r}
 // Querschnitt: v = Tiefe ab der Bandseite des Rahmens, positiv zum Aufgehen hin
 const s_=x.swing==='out'?1:-1,bs=s_>0?r1:r0,D=sa*s_,dep=Math.abs(r1-r0),V=v=>bs+D*v,{f:F,t:FT,u:U,d:UD,l:LU}=AF;
 // Rahmenprofil am Türblatt: von der Wand- oder Glasseite a bis zum Durchgang e, k zeigt zum Blatt
 const prof=(a,e,k)=>o+=f([[a,V(0)],[e-k*F,V(0)],[e-k*F,V(-FT)],[e,V(-FT)],[e,V(-dep)],[a,V(-dep)]],'#fff',.35,' data-d20="rahmen"')+f([[e-k*F,V(-FT)],[e-k*.004,V(-FT)],[e-k*.004,V(-FT+.005)],[e-k*F,V(-FT+.005)]],'#111',0,' data-d20="dichtung"');
 const lA=T&&T[1]<=A+1e-6,lB=T&&T[0]>=B-1e-6;prof(lA?A-PF:lo,A,1);prof(lB?B+PF:hi,B,-1);
 if(T){const [a,b]=lB?[B+PF,T[1]]:[T[0],A-PF],w_=lB?[hi-R,hi]:[lo,lo+R];o+=f([[w_[0],V(0)],[w_[1],V(0)],[w_[1],V(-dep)],[w_[0],V(-dep)]],'#fff',.35,' data-d20="rahmen"');
  if(b-a>.02){o+=RE(a-.012,b+.012,mC-.015,mC+.015,'#d6e8f5',.18,' data-d20="glas"');for(const [t,k] of [[a,1],[b,-1]])for(const q of [-1,1])o+=RE(t,t+k*.015,mC+q*.015,mC+q*.035,'#fff',.13)}}
 // Blatt offen: Drehpunkt im Band an der Kante des Überschlags
 const k=li_?1:-1,h=(li_?A:B)-k*(F+U),wl=B-A+2*(F+U),pv=UD+.008,q=(a,c)=>[h+k*(a*Math.cos(ang)-c*Math.sin(ang)),V(pv+a*Math.sin(ang)+c*Math.cos(ang))],c1=-.008,c0=c1-UD,cK=c0-FT+LU,bo=[],e=U+LU;
 for(let i=0;i<=24;i++){const t=ang*i/24;bo.push(Q(h+k*(wl*Math.cos(t)-c1*Math.sin(t)),V(pv+wl*Math.sin(t)+c1*Math.cos(t))))}for(let i=1;i<bo.length;i++)o+=l(bo[i-1],bo[i],.13);
 o+=f([q(0,c1),q(wl,c1),q(wl,c0),q(wl-e,c0),q(wl-e,cK),q(e,cK),q(e,c0),q(0,c0)],'#fff',.25,' data-d20="blatt"');
 const kr=(a,c,r,fi='#fff')=>f(Array.from({length:14},(_,i)=>q(a+r*Math.cos(i*Math.PI/7),c+r*Math.sin(i*Math.PI/7))),fi,.13);o+=kr(0,0,.009);
 // Schloss im Blatt, Schliessblech am Rahmen oder Pfosten
 const m=(c0+cK)/2,eS=li_?B:A;o+=f([q(wl-e-.075,m-.009),q(wl-e,m-.009),q(wl-e,m+.009),q(wl-e-.075,m+.009)],'none',.13,' data-d20="schloss"')+f([[eS+k*F,V(-.004)],[eS+k*(F+.003),V(-.004)],[eS+k*(F+.003),V(-FT+.006)],[eS+k*F,V(-FT+.006)]],'#111',0,' data-d20="schliessblech"');
 // Griffe: c1 = Bandseite, cK = Gegenseite; aussen ist die Bandseite, wenn die Tür nach aussen aufgeht
 const G=C.tueran?C.tueran.griff(x):'d',g=wl-e-.055;for(const [c,r,aus] of [[c1,1,s_>0],[cK,-1,s_<0]]){if(aus&&G==='s'){const {GV,GD}=C.tueran;o+=f([q(g-.034,c),q(g-.026,c),q(g-.026,c+r*(GV-GD/2)),q(g-.034,c+r*(GV-GD/2))],'#fff',.13)+`<g data-d20="stossgriff">${kr(g-.03,c+r*GV,GD/2)}</g>`}
  else o+=f([q(g-.007,c),q(g+.007,c),q(g+.007,c+r*.05),q(g-.125,c+r*.05),q(g-.125,c+r*.036),q(g-.007,c+r*.036)],'#fff',.13,' data-d20="griff"')}
 return o}
// Ansicht: Spiegel der Zarge und Türblatt; zum Raum öffnend liegt das Blatt vor dem Falz
function tuerAnsicht(x,a,b){const q=x.x,z0=q.sill||0,z1=z0+q.h,g=q.swing==='out'?-1:1,auf=g*dot(x.I.n,x.k.d)<0,i=auf?ZA-ZF:ZA,{po,re}=z();return po(re(a-UE,b+UE,z0,z1+UE),'#fff',.35,' data-d20="zarge"')+po(re(a+i,b-i,z0,z1-i),'#fff',.25,` data-d20="blatt" data-auf="${auf?1:0}"`)+druecker(x,a+i,b-i,z0,z1)}
// Türdrücker mit Schlüsselrosette auf der Schlossseite, Achse 1.03 über Boden (617 WG3-037)
const DRH=1.03;
function druecker(x,a,b,z0,z1){if(z1-z0<1.3||b-a<.4)return'';const q=x.x,p=C.pt(x.I,q.hinge==='r'?q.t+q.w/2:q.t-q.w/2,0),links=len(sub(p,x.p1))<len(sub(p,x.p0)),s=links?-1:1,c=(links?b:a)+s*.06,h=z0+DRH,{po,re}=z();
 const kr=(u,v,r)=>po(Array.from({length:16},(_,i)=>[u+r*Math.cos(i*Math.PI/8),v+r*Math.sin(i*Math.PI/8)]),'#fff',.13);
 return'<g data-d20="druecker">'+kr(c,h,.026)+kr(c,h-.07,.026)+kr(c,h-.07,.009)+po(re(Math.min(c,c+s*.125),Math.max(c,c+s*.125),h-.01,h+.01),'#fff',.18)+'</g>'}
C.d20={aussen,rahmenR:x=>C.leibO(x)?C.tuerR(x):.06,putz,putzGrund,putzSchnitt,sockel,fenster,tuer,tuerAnsicht,SOK,SOKD,UE,AF,SCHIENE,TORD};
