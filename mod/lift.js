// mod:lift – Lift mit den Massen der Hersteller (Christian 23.12.2026: «Liftmasse von Otis, such noch Schindler und AS Aufzug, Kone und Thyssen Krupp»).
// 1. Hersteller und Modell wählen: Schacht, Kabine, Türe, Grube und Schachtkopf kommen aus der Tabelle, jedes Mass bleibt eintippbar.
//    Quellen und Anmerkungen: Projektordner cad/hersteller/lift/liftmasse.md. Was ein Hersteller nicht veröffentlicht, bleibt offen (nie schätzen).
// 2. Zugang einseitig oder gegenüber (andere Schachttiefe), Schachtkopf normal oder reduziert.
// 3. Schnitt: Grube mit Wänden und Boden aus Beton, Dämmung der Bodenplatte läuft darum herum, nötiger Schachtkopf gestrichelt, Überfahrt über Dach.
// 4. Prüfung: Schacht, Grube oder Schachtkopf kleiner als das Modell verlangt, Schachtkopf höher als das oberste Geschoss, Geschoss unter der Grube.
// 5. Bürostandard (Christian 23.12.2026: «ja machen wir mal Standard»): neue Lifte starten herstellerneutral, EFH oder MFH nach «Gebäude» in den
//    Prüfungsgrundlagen. Die Masse decken KONE, Schindler, Otis und TK Elevator (630 kg bzw. 450–480 kg) mit einem und mit zwei Zugängen.
// Felder am Lift: lm Modell, zw zwei Zugänge, tb Türbreite, gr Grube, sk Schachtkopf, rk Schachtkopf reduziert (alles in m, fehlt = offen).
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,A=C.aussen;
const fm=v=>(Math.round(v*100)/100).toFixed(2),f3=v=>{const t=Math.round(v*1000);return(t/1000).toFixed(t%10?3:2)},r5=v=>Math.round(v*1e5)/1e5,EPS=.0015;
// kg, Personen, Kabine b×t, Türe, Schacht b × Tiefe ein Zugang/zwei Zugänge, Grube, Schachtkopf, reduziert
const M=(h,n,kg,pers,kb,kt,tb,w,d,d2,gr,sk,red,x)=>Object.assign({h,n,kg,pers,kb,kt,tb,w,d,d2,gr,sk,red},x);
const OT={tv:.15,hin:'Die Schachttüre steht bei Otis auf der Etage: 15 cm vor dem Schacht zusätzlich freihalten.'},KO={hin:'Liegt ein begehbarer Raum unter dem Schacht, braucht die Grube 1.40 m.'},SC={hin:'Reduzierter Schachtkopf nur mit Kabinenhöhe 2.00 m.'},TK={hin:'Tiefe mit der Schachttüre in der Nische der Schachtwand. Ganz im Schacht braucht es mehr Tiefe.'};
const MOD={
 stdmfh:M('Bürostandard','MFH',630,8,1.1,1.4,.9,1.7,1.8,2,1.1,3.4,0,{std:1,hin:'Herstellerneutral. Bei der Offerte den Hersteller wählen.'}),
 stdefh:M('Bürostandard','EFH',450,6,1,1.25,.8,1.5,1.65,1.85,1.1,3.4,0,{std:1,hin:'Herstellerneutral. Bei der Offerte den Hersteller wählen.'}),
 kone480:M('KONE','MonoSpace 100 DX',480,6,1,1.3,.8,1.5,1.64,1.83,1.1,3.4,2.5,KO),
 kone630:M('KONE','MonoSpace 100 DX',630,8,1.1,1.4,.9,1.6,1.74,1.93,1.1,3.4,2.5,KO),
 kone1000:M('KONE','MonoSpace 100 DX',1000,13,1.1,2.1,.9,1.6,2.44,2.63,1.1,3.4,2.5,KO),
 schindler480:M('Schindler','3000',480,6,1,1.3,.8,1.45,1.65,1.85,1.1,3.4,2.9),
 schindler630:M('Schindler','3000',630,8,1.1,1.4,.9,1.6,1.75,1.95,1.1,3.4,2.42,SC),
 schindler1000:M('Schindler','3000',1000,13,1.1,2.1,.9,1.65,2.45,2.65,1.1,3.4,2.42,SC),
 otisg630:M('Otis','Gen2 Life',630,8,1.1,1.4,.9,1.6,1.655,1.77,.93,3.32,2.51,OT),
 otisg1020:M('Otis','Gen2 Life',1020,13,1.1,2.1,.9,1.6,2.355,2.47,.93,3.32,2.51,OT),
 otis360:M('Otis','Gen360',630,8,1.1,1.4,.9,1.6,1.655,1.77,.35,2.5,0,OT),
 tk450:M('TK Elevator','EOX',450,6,1,1.25,.8,1.5,1.53,1.68,1,3.38,0,TK),
 tk630:M('TK Elevator','EOX',630,8,1.1,1.4,.9,1.6,1.68,1.83,1,3.38,2.5,TK),
 tk1000:M('TK Elevator','EOX',1000,13,1.1,2.1,.9,1.6,2.38,2.53,1,3.38,0,TK),
 asmagic:{h:'AS Aufzüge',n:'SwissLift Magic',sk:2.4,hin:'AS Aufzüge veröffentlicht nur den Schachtkopf (ab 2.40 m). Schacht, Kabine und Grube auf plan.lift.ch holen und hier eintippen.'}};
const mod=e=>MOD[e.lm],lang=m=>m.h+' '+m.n+(m.kg&&!m.std?` ${m.kg} kg`:''),tief=(m,e)=>e.zw?m.d2:m.d,kopf=(m,e)=>e.rk&&m.red?m.red:m.sk;
const lifte=()=>(C.M.symb||[]).filter(e=>e.s==='lift'&&e.p&&!e.ab&&!e.weg);
// Türkante bleibt beim Wechsel am Ort, der Schacht wächst nach hinten
function gleich(e,f){const vorn=()=>{const [w,d]=Z.symSize(e);return Z.symXf(e)([w/2,d])},a=vorn();f();const b=vorn();e.p=[r5(e.p[0]+a[0]-b[0]),r5(e.p[1]+a[1]-b[1])]}
function setze(e,k){const m=MOD[k];gleich(e,()=>{if(!m){for(const q of ['lm','gr','sk','rk','tb'])delete e[q];return}
 e.lm=k;delete e.rk;e.sk=m.sk;if(!m.kg){delete e.gr;delete e.tb;return}Object.assign(e,{kb:m.kb,kt:m.kt,tb:m.tb,w:m.w,d:tief(m,e),gr:m.gr})})}

// Neuer Lift: Bürostandard nach Gebäudeart, auch schon in der Vorschau. Bestehende Lifte ohne Tiefe behalten 1.75 m.
const stdK=()=>((C.M&&C.M.pruef)||{}).typ==='mfh'?'stdmfh':'stdefh';
const roh=k=>{const m=MOD[k];return{lm:k,kb:m.kb,kt:m.kt,tb:m.tb,w:m.w,d:m.d,gr:m.gr,sk:m.sk}};
{const S=Z.SYM.lift,z=S.draw;S.neu=e=>Object.assign(e,roh(stdK()),{sch:1});
 S.size=e=>{const s=e&&e.id?{w:1.6,d:1.75}:MOD[stdK()];return e&&e.id?[+e.w||s.w,+e.d||s.d]:[s.w,s.d]};
 S.draw=(w,d,e)=>e&&(!e.id||e.id==='_')?[...z(w,d,{...e,...roh(stdK())}),['r',-.2,-.2,w+.4,d+.4,1]]:z(w,d,e)}

/* ================= Eigenschaften ================= */
const wahl=(t,k,o)=>`<div class="row"><label>${t}</label><select data-lift="${k}">${o}</select></div>`,op=(v,t,s)=>`<option value="${v}"${s?' selected':''}>${C.esc(t)}</option>`;
const zahl=(t,k,v)=>`<div class="row"><label>${t} cm</label><input data-lift="${k}" value="${v==null?'':Math.round(v*1000)/10}" placeholder="offen" inputmode="decimal"></div>`;
H.propsAdd.push((el,id)=>{if(!el||!id||el.s!=='lift')return'';const m=mod(el),G=new Map();for(const [k,x] of Object.entries(MOD))G.set(x.h,(G.get(x.h)||'')+op(k,x.std?`Standard ${x.n}, Schacht ${fm(x.w)}×${fm(x.d)}, Kabine ${fm(x.kb)}×${fm(x.kt)}`:x.kg?`${x.h} ${x.kg} kg, ${x.pers} Pers., ${fm(x.kb)}×${fm(x.kt)}, ${x.n}`:x.h+' '+x.n,k===el.lm));
 return'<div data-liftbox>'+wahl('Hersteller','lm',op('','offen',!m)+[...G].map(([h,o])=>`<optgroup label="${h}">${o}</optgroup>`).join(''))+wahl('Zugang','zw',op('','einseitig',!el.zw)+op('1','gegenüber',el.zw))+(m&&m.red?wahl('Schachtkopf','rk',op('','normal '+fm(m.sk)+' m',!el.rk)+op('1','reduziert '+fm(m.red)+' m',el.rk)):'')
  +zahl('Schachtgrube','gr',el.gr)+zahl('Schachtkopf','sk',el.sk)+(m?`<p class="sub">${m.kg?C.esc(lang(m))+`, ${m.pers} Personen, Türe ${fm(m.tb)} m: Schacht ${f3(m.w)} × ${f3(tief(m,el))} m. `:''}${C.esc(m.hin||'')}</p>`:'')+'</div>'});
document.addEventListener('change',ev=>{const t=ev.target,k=t.dataset&&t.dataset.lift;if(!k||!t.closest('#props'))return;const e=C.sel&&C.findAny(C.sel);if(!e||e.s!=='lift')return;const m=mod(e);
 if(k==='lm')setze(e,t.value);
 else if(k==='zw')gleich(e,()=>{const vor=m&&m.kg?tief(m,e):0;if(t.value)e.zw=1;else delete e.zw;if(vor&&Math.abs(Z.symSize(e)[1]-vor)<EPS)e.d=tief(m,e)});
 else if(k==='rk'){if(t.value)e.rk=1;else delete e.rk;e.sk=kopf(m,e)}
 else if(!t.value.trim())delete e[k];
 else{let v=parseFloat(t.value.replace(',','.'));v=v<10?v:v/100;const [a,b]=k==='gr'?[.1,3]:[2,6];if(!(v>=a&&v<=b)){C.say(`Zwischen ${a*100} und ${b*100} cm.`);C.renderProps();return}e[k]=r5(v)}
 C.commit();C.renderProps();if(k==='lm'&&mod(e))C.say(lang(mod(e))+' eingesetzt.')});

/* ================= Schnitt ================= */
const BPL=()=>({d:(C.M.bp&&+C.M.bp.d)||.25,x:C.M.bp&&C.M.bp.xps!=null?+C.M.bp.xps:.12});// Bodenplatte des Büros und Dämmung darunter
// Wände der Grube stehen bündig unter den Schachtwänden (ohne Schachtwand 25 cm), Boden wie die Bodenplatte
const rand=e=>(C.liftschacht?C.liftschacht.dicke(e,A.spanne(e)[0]):[]).concat([null,null,null,null]).slice(0,4).map(t=>t||.25);
// Schachtkopf höher als das oberste Geschoss: Überfahrt mit Wänden und Decke aus Beton über der Geschossdecke
const DUE=.2;
function fahrt(e){if(!e.sch||!(e.sk>0))return null;const V=C.M.levels,b=A.spanne(e)[1];if(b<V.length-1)return null;const l=V[b],uk=l.z+l.h-C.FA-(+l.db||.28),ok=l.z+e.sk;if(ok<=uk+EPS)return null;
 const ob=ok+DUE,sd=l.z+l.h-C.FA,ly=ob>sd+EPS?huelle():[];return{uk,ok,ob,sd,ly,dicke:ly.reduce((s,q)=>s+q.t,0),t:C.liftschacht.dicke(e,b).map(t=>t||.2)}}
// Dämmung und Abdichtung der Überfahrt wie beim angrenzenden Flachdach (gewählter Dachtyp), von innen nach aussen, ohne Kies oder Begrünung
function huelle(){const R=C.M.roof,T=R&&R.typ==='flach'&&R.dt&&C.typen&&C.typen.get(R.dt);if(!T||T.gr!=='flach')return[];const i=T.ly.findIndex(l=>l[0]==='beton');let o=0;
 return T.ly.slice(0,i<0?T.ly.length:i).reverse().map(l=>{const q={mat:l[0],t:+l[1],o};o+=q.t;return q}).filter(q=>q.mat==='daemm'||q.mat==='abd')}
// Mengen aus denselben Massen wie der Schnitt: Ring = Fläche um den Schacht, Seiten als [Stärke, Länge]
const ringe=(w,d,t)=>({aussen:(w+t[1]+t[3])*(d+t[0]+t[2]),seiten:[[t[0],w+t[1]+t[3]],[t[1],d],[t[2],w+t[1]+t[3]],[t[3],d]].filter(q=>q[0]>1e-6)});
function mengen(e){const [w,d]=Z.symSize(e),[a,b]=A.spanne(e),o={innen:w*d,a,b,grube:null,kopf:null},{d:TB,x:XD}=BPL();
 if(e.gr>0){const t=rand(e),r=ringe(w,d,t),h=Math.max(0,e.gr-C.FA-platte(a)),x=a===0&&XD>0?XD:0,g=ringe(w,d,t.map(q=>q+x));
  o.grube={boden:[TB,r.aussen],waende:r.seiten.map(([t,l])=>[t,l*h]),daemm:x?[[x,r.aussen],[x,(g.aussen-r.aussen)/x*(h+TB+x)]]:[],loch:x?g.aussen:0}}
 const k=fahrt(e);if(k&&k.ob>k.sd){const r=ringe(w,d,k.t),z0=Math.max(k.uk,k.sd);o.kopf={waende:r.seiten.map(([t,l])=>[t,l*(k.ok-z0)]).filter(q=>q[1]>1e-6),deckel:[DUE,r.aussen],
  ly:k.ly.map(q=>{const p=k.t.map(v=>v+q.o),i=ringe(w,d,p).aussen,a=ringe(w,d,p.map(v=>v+q.t)).aussen;return[q.mat,q.t,a+(a-i)/q.t*(k.ob+q.o-k.sd-q.o)]})}}
 return o}
const halb=(P,f)=>{const o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],a=f(p),b=f(q);if(a>=0)o.push(p);if((a>=0)!==(b>=0)){const t=a/(a-b);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o};
const flaeche=P=>Math.abs(P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
// Rechteck a…b × z0…z1 aus allen geschnittenen Teilen stanzen
function stanze(cuts,a,b,z0,z1,wer){for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(!wer(c)||!(c.u0<b-1e-4&&c.u1>a+1e-4&&c.z0<z1-1e-4&&c.z1>z0+1e-4))continue;const neu=[];
 if(c.poly){const mi=halb(halb(c.poly,p=>p[0]-a),p=>b-p[0]);for(const P of [halb(c.poly,p=>a-p[0]),halb(c.poly,p=>p[0]-b),halb(mi,p=>z0-p[1]),halb(mi,p=>p[1]-z1)])if(P.length>2&&flaeche(P)>1e-4){const u=P.map(q=>q[0]),z=P.map(q=>q[1]);neu.push({...c,poly:P,u0:Math.min(...u),u1:Math.max(...u),z0:Math.min(...z),z1:Math.max(...z)})}}
 else{const A0=Math.max(a,c.u0),B0=Math.min(b,c.u1);for(const [u0,u1,p,q] of [[c.u0,a,c.z0,c.z1],[b,c.u1,c.z0,c.z1],[A0,B0,c.z0,z0],[A0,B0,z1,c.z1]])if(u1-u0>1e-4&&q-p>1e-4)neu.push({...c,u0,u1,z0:p,z1:q})}
 cuts.splice(i,1,...neu)}}
function lage(e,E){const U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],D=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1],X=Z.symXf(e),[w,d]=Z.symSize(e);
 const iv=(t,x=0)=>{const P=[[-t[3]-x,-t[2]-x],[w+t[1]+x,-t[2]-x],[w+t[1]+x,d+t[0]+x],[-t[3]-x,d+t[0]+x]].map(X),u=[];P.forEach((p,i)=>{const q=P[(i+1)%4],a=D(p),b=D(q);if((a<=0)!==(b<=0)){const s=a/(a-b);u.push(U([p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s]))}});return u.length>1?[Math.min(...u),Math.max(...u)]:null};const r=rand(e);return{innen:iv([0,0,0,0]),aussen:iv(r),daemm:x=>iv(r,x),kopf:t=>iv(t)}}
const platte=i=>i?(+C.M.levels[i-1].db||.28):(C.M.bp&&+C.M.bp.d)||.25;
H.elevPost.push(D=>{const E=D&&D.E;if(!E||!E.cut)return;for(const e of lifte()){if(!(e.gr>0))continue;const G=lage(e,E),{innen:n,aussen:s}=G,{d:TB,x:XD}=BPL();if(!n||!s)continue;
 const i=A.spanne(e)[0],z=C.M.levels[i].z,zb=z-e.gr,zp=z-(C.faOf?C.faOf(C.M.levels[i]):C.FA)-platte(i);
 stanze(D.cuts,n[0],n[1],zb,z,()=>true);stanze(D.cuts,s[0],s[1],zb-TB,zp,c=>c.mat!=='beton');
 const be=(u0,u1,z0,z1)=>{if(z1-z0>1e-4)D.cuts.push({u0,u1,z0,z1,mat:'beton',fz:e.id,us:1})};be(s[0],s[1],zb-TB,zb);be(s[0],n[0],zb,zp);be(n[1],s[1],zb,zp);
 // Dämmung unter der Bodenplatte läuft unter der Grube und an ihren Seitenwänden weiter (Christian 23.12.2026)
 const q=i===0&&XD>0&&G.daemm(XD);if(q){const R=[[q[0],s[0],zb-TB-XD,zp],[s[1],q[1],zb-TB-XD,zp],[s[0],s[1],zb-TB-XD,zb-TB]].map(([u0,u1,z0,z1])=>({u0,u1,z0,z1,mat:'daemm',fz:e.id,liftdaemm:1}));
  stanze(D.cuts,q[0],q[1],zb-TB-XD,zp,c=>c.mat==='daemm');for(const c of D.cuts.slice())if(c.mat==='beton'&&!c.poly)stanze(R,c.u0,c.u1,c.z0,c.z1,()=>true);D.cuts.push(...R)}
 D.liftUnten=Math.min(D.liftUnten??0,zb-TB-(q?XD:0));D.items.push({t:'p',fz:e.id,liftgrube:1,d:.01,lw:.13,fill:'#fff',u0:n[0],u1:n[1],pts:[[n[0],zb],[n[1],zb],[n[1],z],[n[0],z]]})}});
// Bodenaufbau endet mit Randstreifen an der Schachtwand (freistehender Schacht: der Raum rundum hat dort keine Kante)
H.elevPost.push(D=>{const E=D&&D.E;if(!E||!E.cut||!C.liftschacht)return;for(const e of lifte()){if(!e.sch)continue;const G=lage(e,E),n=G.innen,[a,b]=A.spanne(e);if(!n)continue;
 for(let k=a;k<=b;k++){const s=G.kopf(C.liftschacht.dicke(e,k).map(t=>t||0)),z=C.M.levels[k].z,z0=z-C.FA;if(!s)continue;
  for(const [u0,u1,aus] of [[s[0],n[0],-1],[n[1],s[1],1]]){const m=(u0+u1)/2,drin=c=>c.thin&&!c.poly&&!c.rds&&c.u0<m&&c.u1>m&&c.z1<=z+1e-4&&c.z0>=z0-1e-4;
   if(!D.cuts.some(drin)||!D.cuts.some(c=>!c.thin&&!c.poly&&c.mat==='beton'&&c.u0<m&&c.u1>m&&c.z0<z-.01&&c.z1>z+.5))continue;const r=aus<0?u0:u1,A0=Math.min(r,r+aus*.01),B0=Math.max(r,r+aus*.01);
   stanze(D.cuts,Math.min(u0,A0),Math.max(u1,B0),z0,z,drin);D.cuts.push({u0:A0,u1:B0,z0,z1:z,mat:'daemm',thin:1,rds:1})}}}});
// Liftüberfahrt: Decke und Dach im Schacht ausgespart (Wände und Deckel kommen aus mod/aussen.js koerper)
H.elevPost.push(D=>{const E=D&&D.E;if(!E||!E.cut)return;for(const e of lifte()){const k=fahrt(e);if(!k)continue;const G=lage(e,E),n=G.innen,s=G.kopf(k.t);if(!n||!s)continue;const fremd=c=>c.fz!==e.id;stanze(D.cuts,s[0],s[1],k.uk,k.ob,fremd);
 // Dachschichten enden an der gleichen Schicht der Überfahrt, Kies und Begrünung an der Abdichtung
 for(const q of k.ly){const p=G.kopf(k.t.map(t=>t+q.o));if(p)stanze(D.cuts,p[0],p[1],k.sd+q.o,Math.min(k.sd+q.o+q.t,k.ob+k.dicke),fremd)}
 if(k.ly.length){const p=G.kopf(k.t.map(t=>t+k.dicke));if(p)stanze(D.cuts,p[0],p[1],k.sd,k.ob+k.dicke,c=>fremd(c)&&(c.mat==='kies'||c.mat==='substrat'||c.mat==='ub'))}
 D.zTop=Math.max(D.zTop??-1e9,k.ob+k.dicke)}});
// nötiger Schachtkopf gestrichelt, beide Masse angeschrieben
H.elevDraw.push(D=>{const E=D&&D.E;if(!E||!E.cut)return'';let o='';for(const e of lifte()){const n=lage(e,E).innen;if(!n)continue;const [a,b]=A.spanne(e),V=C.M.levels,f=Math.max(6,C.T(1.6)),m=(n[0]+n[1])/2;
 const txt=(s,z,dy)=>{const q=C.W2S([m,z]);return`<text x="${q[0].toFixed(1)}" y="${(q[1]+dy).toFixed(1)}" font-size="${f.toFixed(1)}" font-family="${C.FONT}" text-anchor="middle" fill="#111" stroke="#fff" stroke-width="${(f*.2).toFixed(1)}" paint-order="stroke">${s}</text>`};
 o+=`<g data-liftsch="${e.id}" pointer-events="none">`;
 if(e.sk>0){const z=V[b].z+e.sk,p=C.W2S([n[0],z]),q=C.W2S([n[1],z]);o+=`<line data-liftkopf="1" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.18)}" stroke-dasharray="${C.T(1.5).toFixed(1)} ${C.T(.8).toFixed(1)}"/>`+txt('Schachtkopf '+fm(e.sk),z,fahrt(e)?f*1.3:-f*.5)}
 if(e.gr>0)o+=txt('Grube '+fm(e.gr),V[a].z-e.gr,-f*.5);o+='</g>'}return o});

/* ================= Prüfung ================= */
H.checks.push(()=>{const o=[],V=C.M.levels;for(const e of lifte()){const m=mod(e),[a,b]=A.spanne(e),[w,d]=Z.symSize(e),q=m&&`Masse ${m.h}`;
 if(m&&m.std){const t=tief(m,e);if(w<m.w-EPS||d<t-EPS||e.gr>0&&e.gr<m.gr-EPS||e.sk>0&&e.sk<m.sk-EPS)o.push(['w',`Lift kleiner als der ${lang(m)} (Schacht ${f3(m.w)} × ${f3(t)}, Grube ${fm(m.gr)}, Schachtkopf ${fm(m.sk)} m). Hersteller wählen und prüfen.`,e.id,'Bürostandard'])}
 else if(m&&m.kg){const t=tief(m,e);if(w<m.w-EPS||d<t-EPS)o.push(['f',`Lift ${lang(m)}: Schacht ${f3(w)} × ${f3(d)} m ist zu klein, nötig sind ${f3(m.w)} × ${f3(t)} m.`,e.id,q]);
  if(e.gr>0&&e.gr<m.gr-EPS)o.push(['f',`Lift ${lang(m)}: Schachtgrube ${fm(e.gr)} m, nötig sind ${fm(m.gr)} m.`,e.id,q])}
 if(m&&!m.std&&e.sk>0&&e.sk<(m.red||m.sk)-EPS)o.push(['f',`Lift ${lang(m)}: Schachtkopf ${fm(e.sk)} m, nötig sind ${fm(m.red||m.sk)} m.`,e.id,q]);
 if(e.sk>0){const l=V[b],lichte=l.h-C.FA-(+l.db||.28);if(e.sk>lichte+EPS)o.push(['w',`Lift: Schachtkopf ${fm(e.sk)} m, im Geschoss ${l.name} sind bis zur Decke ${fm(lichte)} m vorhanden. ${b<V.length-1?'Der Schacht ragt ins Geschoss darüber.':fahrt(e)?`Die Liftüberfahrt ist als Dachaufbau gezeichnet, OK +${fm(fahrt(e).ob+fahrt(e).dicke)} m. ${fahrt(e).ly.length?'Dämmung und Abdichtung wie das Flachdach.':'Dämmung und Abdichtung erscheinen, sobald der Dachtyp des Flachdachs gewählt ist.'}`:'Es braucht einen Dachaufbau oder einen reduzierten Schachtkopf.'}`,e.id,q||''])}
 if(e.gr>0&&a>0)o.push(['w',`Lift: Die Schachtgrube ragt ins Geschoss ${V[a-1].name}. Lift bis ins unterste Geschoss führen oder den Raum darunter mit dem Hersteller klären.`,e.id,q||''])}return o});
// Beschriftung des Bodenaufbaus neben den Schacht rücken (mod/details.js)
function neben(D,lv,u,iv){const k=C.M.levels.indexOf(lv);for(const e of lifte()){const [a,b]=A.spanne(e),n=k>=a&&k<=b&&lage(e,D.E).innen;if(n&&u>n[0]-.3&&u<n[1]+.1)return n[0]-iv[0]>iv[1]-n[1]?Math.max(iv[0]+.1,n[0]-2):Math.min(iv[1]-.1,n[1]+.4)}return u}
// Umschlossener Schacht heisst «Lift» (nicht «Reduit»), wenn der Lift den Raum füllt
(H.raumVorschlag=H.raumVorschlag||[]).unshift(r=>{const k=C.M.levels.findIndex(l=>l.id===r.lv);for(const e of lifte()){const [a,b]=A.spanne(e);if(k<a||k>b)continue;const [w,d]=Z.symSize(e);if(C.inPoly(Z.symXf(e)([w/2,d/2]),r.poly)&&w*d>.7*Math.abs(C.polyArea(r.poly)))return'Lift'}return null});
C.lift={MOD,setze,neben,kopf:fahrt,mengen,alle:lifte};

/* ================= Mengen ================= */
H.mengenRows=H.mengenRows||[];
H.mengenRows.push(put=>{for(const e of lifte()){if(e.ph==='b')continue;const m=mengen(e),l=C.M.levels,V=L=>L.reduce((s,[t,a])=>s+t*a,0);
 if(m.grube){const id=l[m.a].id,ort=id+' · Lift';put('211.5','Liftgrube Beton',ort,V(m.grube.waende)+V([m.grube.boden]),'m³',[e.id],id);put('211.5','Liftgrube Dämmung XPS',ort,m.grube.daemm.reduce((s,q)=>s+q[1],0),'m²',[e.id],id)}
 if(m.kopf){const id=l[m.b].id,ort=id+' · Lift';put('211.5','Liftüberfahrt Beton',ort,V(m.kopf.waende)+V([m.kopf.deckel]),'m³',[e.id],id);
  for(const [mat,t,a] of m.kopf.ly)put('224.1','Liftüberfahrt '+(C.MATNAME[mat]||mat)+' '+Math.round(t*1000)/10+' cm',ort,a,'m²',[e.id],id)}}});
