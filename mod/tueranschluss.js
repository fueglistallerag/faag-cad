// mod:tueranschluss – Anschlüsse der Aussentür und des Tors (Christian 26.12.2026, Kommentare zum Türplan 1:20)
// 1. Oben: im Einsteinmauerwerk geht der Rahmen bis an die Decke (o.bl = Rahmenverbreiterung über dem Durchgang), in der gedämmten Wand wahlweise,
//    sonst überdeckt ihn die Aussendämmung. Der Durchgang bleibt. Rechnung im Kern (C.tuerO, C.leibO).
// 2. Seitlich: Aussendämmung (mod/leibung) oder Anschlagstein (o.ans, Kern ansO).
// 3. Unten: der Rahmen geht bis auf die Rohdecke, innen läuft der Boden bis an den Rahmen. Aussen nach Wahl o.schw: 'beton' Betonschwelle, 'blech' Blech,
//    'platten' Aussenplatten mit Rinne; o.abel = Aussenbelag 'platten' | 'asphalt' | 'beton'. Ohne Wahl wird aussen nichts gezeichnet («offen»).
//    Beim Tor läuft der Aussenbelag bis unter das Torblatt, einen Rahmen unten gibt es nicht.
//    Grundlagen: Merkblatt VST/VSSM/Metaltec 018 «Schwellenausbildung bei Aussentüren» (10/2022, nach SIA 271): Rahmenverbreiterung unverrottbar, Anschluss
//    unter 25 mm über geschlossenem Belag nur mit Rinne; SIA 500: Schwelle höchstens 25 mm. Aufbau nach den Bürodetails (Betonschwelle über XPS, Blech auf
//    druckfester Dämmung). Aussenbelag 2 cm unter OK Boden (Annahme, o.az).
// 4. Griff aussen o.gra: 'd' Drücker, 's' Stossgriff. Ohne Angabe hat eine Haus- oder Eingangstür aussen einen Stossgriff, andere Türen einen Drücker.
const C=window.CAD,H=C.HOOKS,FA=C.FA,r5=v=>Math.round(v*1e5)/1e5,cm=v=>String(Math.round(v*1000)/10);
const wandOf=o=>C.M.walls.find(w=>w.id===o.wall),winfo=w=>C.infC.get(w.id)||C.info(w);
const an=o=>o&&o.kind==='tuer'&&!o.ab&&o.ph!=='b'&&!o.art&&o.oa!=='s'&&!/schiebe|HS/i.test(o.tpl||'')&&(!o.ea||o.ea==='garage'||o.ea==='haustuer');
const aussen=(o,w=wandOf(o))=>!!(an(o)&&w&&!w.ab&&C.d20&&C.d20.aussen(o,w));
const decke=o=>{const w=wandOf(o),l=w&&C.lvOf(w.lv);return l?r5(l.h-FA-((+l.db)||.28)-(+o.sill||0)):null};
const PF=.08;// Pfosten zwischen Türblatt und Glas, trägt das Schliessblech

/* ================= 1. Oben und seitlich ================= */
// Bis Decke: ändert die Geschosshöhe oder das eingetippte Mass, wächst die Verbreiterung mit, der Durchgang bleibt
function bisDecke(o){const D=decke(o);if(D==null)return;const R=C.tuerO(o).r-(+o.bl||0),p=C.tuerMass(o,'h');if(Math.abs(o.h-D)<1e-4&&o.bl>=0)return;const bl=r5(D-p-R);if(bl<-.0005)return;o.bl=Math.max(0,bl);o.h=D}
H.vorCommit=H.vorCommit||[];H.vorCommit.push(()=>{for(const o of C.M.open)if(o.bl!=null){if(aussen(o)&&o.ea!=='garage')bisDecke(o);else delete o.bl}});
const ein=o=>aussen(o)&&o.ea!=='garage'&&C.einW(wandOf(o));
// Anschlagstein setzen: Durchgang und Glasbreite bleiben, das Rohmass wächst; {ok} oder {err}
function setzeAns(o,b){const w=wandOf(o),alt={ans:o.ans,w:o.w,t:o.t,st:o.st,h:o.h,dg:o.dg},L0=o.ea==='haustuer'?C.tuerLicht(o):C.durchgang(o),h0=C.tuerMass(o,'h'),R0=C.tuerR(o);
 if(b)o.ans=b;else o.ans=0;if(o.ea==='haustuer')o.st=r5((+o.st||.4)+C.tuerR(o)-R0);
 o.w=r5(L0+(o.w-(o.ea==='haustuer'||b?C.tuerLicht(o):C.durchgang(o))));o.h=r5(h0+C.tuerZu(o).h);if(C.tuerZu(o).w)o.dg=1;const f=C.fitOpening(w,o.t,o.w,o);if(f.err){Object.assign(o,alt);return{err:f.err}}o.t=f.t;o.tpl='frei';return{ok:1}}
function setzeOben(o,zu){if(zu){delete o.os;o.bl=0;bisDecke(o)}else{const p=C.tuerMass(o,'h');delete o.bl;o.h=r5(p+C.tuerZu(o).h);if(ein(o))o.os=1/* Sturz ausdrücklich gewählt */}}

/* ================= 2. Griff ================= */
function griff(o){if(o.gra==='d'||o.gra==='s')return o.gra;if(o.ea==='haustuer')return's';const w=wandOf(o);if(!w||!aussen(o,w))return'd';const I=winfo(w),n=I.d.length-1,s=Math.sign(I.d[n]-I.d[0])||1,p=C.pt(I,o.t,I.d[0]-s*.3),r=C.M.rooms.find(q=>q.lv===w.lv&&q.poly&&C.inPoly(p,q.poly));return r&&/entr[eé]e|eingang|windfang|treppenhaus/i.test(r.name||'')?'s':'d'}
const GL=.8,GM=1.05,GD=.03,GV=.06;// Stossgriff: Länge, Mitte über Boden, Ø, Achsabstand vom Blatt (Annahme, Länge o.grl)
const gl=o=>+o.grl>.2?Math.min(2,+o.grl):GL,gz=(o,hf)=>{const l=Math.min(gl(o),hf-.3),m=Math.max(GM,l/2+.1);return[m-l/2,m+l/2]};
// Schlossseite in Wandrichtung: true = am Ende hi
const schlossHi=o=>o.ea==='haustuer'?(o.sts||'r')==='r':o.hinge!=='r';
C.griffFass=(i,E,RC,a,b,big)=>{const o=i.o;if(!o||!i.aus||!an(o)||o.ea==='garage'||griff(o)!=='s')return'';const w=wandOf(o),I=w&&winfo(w);if(!I||!aussen(o,w))return'';const re=I.u[0]*E.u[0]+I.u[1]*E.u[1]>0,hi=schlossHi(o)===re,c=hi?b-.09:a+.09,[z0,z1]=gz(o,i.z1-i.z0);
 return`<rect data-stoss="1" ${RC(c-GD/2,c+GD/2,i.z0+z0,i.z0+z1)} fill="#fff" stroke="#222" stroke-width="${C.lw(.18)}"/>`};
C.griff3=(o,{I,lo,hi,z0,d,dA,B,prism,isO})=>{if(griff(o)!=='s'||!aussen(o))return;const n=I.ly.length,sa=Math.sign(I.d[n]-I.d[0])||1,f=(d-dA)*sa>0?d:dA,s=schlossHi(o)?hi-.09:lo+.09,b=B(isO?'sel':'frame'),[a0,a1]=gz(o,o.h),R=(x,y,p,q)=>[C.pt(I,x,p),C.pt(I,y,p),C.pt(I,y,q),C.pt(I,x,q)],k=(x,y,p,q,za,zb)=>prism(b.a,b.ids,o.id,R(x,y,Math.min(p,q),Math.max(p,q)),z0+za,z0+zb);
 k(s-GD/2,s+GD/2,f+sa*(GV-GD/2),f+sa*(GV+GD/2),a0,a1);for(const z of [a0+.1,a1-.1])k(s-.01,s+.01,f,f+sa*GV,z-.01,z+.01)};

/* ================= 3. Unten ================= */
const SCHW={blech:'Blech auf druckfester Dämmung',platten:'Aussenplatten bis an den Rahmen, Rinne',beton:'Betonschwelle, auf Dämmung getrennt'},ABEL={platten:'Platten in Splitt',asphalt:'Asphalt',beton:'Beton'};
const ABS=.02,GEF=.02;
// ebenerdig: aussen kein Raum und das Terrain (oder ±0) auf Höhe des Geschosses. Terrassen und Balkone zeichnet mod/huelle
function eben(o){const w=wandOf(o),lv=w&&C.lvOf(w.lv);if(!lv)return false;const I=winfo(w),n=I.d.length-1,s=Math.sign(I.d[n]-I.d[0])||1,p=C.pt(I,o.t,I.d[n]+s*.5);if(C.M.rooms.some(r=>r.lv===lv.id&&r.poly&&!r.ab&&C.inPoly(p,r.poly)))return false;const z=C.terrZ?C.terrZ(p):null;return(o.sill||0)<.02&&(z!=null&&isFinite(z)?Math.abs(z-lv.z)<.6:Math.abs(lv.z)<.05)}
const belagArt=o=>o.schw==='platten'?'platten':o.abel;
// Tiefe des Rahmens ab Innenseite der Wand, nach aussen positiv
function rahmenY(o){const w=wandOf(o),I=winfo(w),n=I.d.length-1,s=Math.sign(I.d[n]-I.d[0])||1,Y=d=>(d-I.d[0])*s,L=C.leibO(o),mC=(I.d[I.core]+I.d[I.core+1])/2;
 if(o.ea==='garage')return[-.052,-.01];if(o.ea==='haustuer')return[Y(mC)-C.TUERD/2,Y(mC)+C.TUERD/2];return L?[Y(L.f0),Y(L.d0)]:[Y(I.d[I.core]),Y(I.d[I.core])+C.TUERD]}
// Teile unter und vor der Tür: y ab Innenseite Wand, z ab OK fertig Boden
function teile(o,ta=.4){const w=wandOf(o),I=winfo(w),n=I.d.length-1,T=Math.abs(I.d[n]-I.d[0]),tor=o.ea==='garage',[Y0,Y1]=rahmenY(o),A=[],B=belagArt(o),az=+o.az>=0?+o.az:ABS;
 const vier=(a,b,za,zb,d,mat,x)=>A.push({poly:[[a,za-d],[b,zb-d],[b,zb],[a,za]],mat,...x}),re=(a,b,z0,z1,mat,x)=>z1-z0>.004&&A.push({poly:[[a,z0],[b,z0],[b,z1],[a,z1]],mat,...x});
 // Belag von a bis b, OK za am Anfang, 2 % Gefälle nach aussen
 const belag=(a,b,za)=>{const z=y=>za-GEF*(y-a),S=B==='platten'?[[.04,'beton','mager'],[.04,'kies']]:B==='asphalt'?[[.07,'andere']]:[[.12,'beton']];let t=0;for(const [d,mat,art] of S){vier(a,b,z(a)-t,z(b)-t,d,mat,{art,tb:'belag'});t+=d}
  const c=Math.max(a,T);if(c<b)A.push({poly:[[c,z(c)-t-.15],[b,z(b)-t-.15],[b,z(b)-t],[c,z(c)-t]],mat:'kies',tb:'koffer'});if(a<T)A.push({poly:[[a,-FA],[T,-FA],[T,z(T)-t],[a,z(a)-t]].filter((p,i,q)=>i<2||p[1]>-FA+.001),mat:'daemm',art:'d_xps',tb:'xps'})};
 if(tor){if(B)belag(Y0+.02,T+ta,0);return{T,Y0,Y1,A,tor,innen:B?Y0+.02:null}}
 re(Y0,Y1,-FA,0,'frame',{tb:'fuss'});
 if(o.schw==='platten'){const c=Y1+.12;re(Y1,c,-az-.055,-az,'frame',{tb:'rinne'});re(Y1,Math.min(c,T),-FA,-az-.055,'daemm',{art:'d_xps',tb:'xps'});belag(c,T+ta,-az)}
 else if(o.schw){const be=o.schw==='beton',u=be?.08:.004;vier(Y1,be?T:T+.03,-.005,-az+(be?0:.002),u,be?'beton':'frame',{tb:be?'schwelle':'blech'});if(!be)re(T+.027,T+.03,-az-.035,-az,'frame',{tb:'blech'});
  A.push({poly:[[Y1,-FA],[T,-FA],[T,-az-u],[Y1,-.005-u]],mat:'daemm',art:'d_xps',tb:'xps'});if(B)belag(T,T+ta,-az)}
 return{T,Y0,Y1,A,tor,innen:Y0}}
// in den Schnitt übertragen: 1:50, 1:20 und alle Detailpläne nehmen dieselben Teile
function imSchnitt(D){const E=D&&D.E;if(!E||!E.cut)return;const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],Dp=E.Dp||(q=>dot([q[0]-E.O[0],q[1]-E.O[1]],E.v)),cuts=D.cuts;
 for(const o of C.M.open){if(!aussen(o))continue;const w=wandOf(o),lv=C.lvOf(w.lv);if(!lv)continue;const I=winfo(w),n=I.d.length-1,s=Math.sign(I.d[n]-I.d[0])||1,q=dot(I.u,E.v);if(Math.abs(q)<.2)continue;
  const S=y=>{const p=C.pt(I,0,I.d[0]+s*y);return-Dp(p)/q},U=y=>{const p=C.pt(I,S(y),I.d[0]+s*y);return dot([p[0]-E.O[0],p[1]-E.O[1]],E.u)},T0=Math.abs(I.d[n]-I.d[0]);
  if([0,T0].some(y=>{const v=S(y);return v<o.t-o.w/2+.002||v>o.t+o.w/2-.002}))continue;
  if(!eben(o)&&!(o.schw||o.abel)&&o.ea==='garage')continue;const P=teile(o),zb=lv.z+(+o.sill||0);if((+o.sill||0)>.02)continue;
  const u0=U(0),r=Math.sign(U(1)-u0)||1;
  // Innenboden bis an den Rahmen (Tor: bis unter das Torblatt)
  if(P.innen!=null)for(const c of cuts){if(c.poly||c.pts||c.z0<zb-FA-.003||c.z1>zb+.003||c.mat==='frame'&&c.z1-c.z0>.2)continue;const k=r>0?'u1':'u0',g=r>0?'u0':'u1';if(Math.abs(c[k]-u0)<.03&&(c[g]-u0)*r<-.05)c[k]=U(P.innen)}
  if(!P.A.length)continue;const Yf=P.tor?0:P.Y1;
  // was aussen im Weg steht (Sockeldämmung), endet unter dem Belag
  const tief=y=>{let t=0;for(const a of P.A){const ys=a.poly.map(p=>p[0]);if(y>Math.min(...ys)-.001&&y<Math.max(...ys)+.001)t=Math.min(t,...a.poly.map(p=>p[1]))}return t};
  if(o.schw||belagArt(o))for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(c.poly||c.pts||c.thin||c.z1>zb+.06||c.z1<zb-.3||c.mat==='frame')continue;const a=(c.u0-u0)*r,b=(c.u1-u0)*r,lo=Math.min(a,b),hi=Math.max(a,b);if(lo<P.Y0-.01||hi>P.T+.35)continue;const z=zb+tief((lo+hi)/2);if(c.z1>z){if(c.z0>=z-.002)cuts.splice(i,1);else c.z1=z}}
  for(const a of P.A){const poly=a.poly.map(([y,z])=>[U(y),zb+z]),us=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);const c={u0:Math.min(...us),u1:Math.max(...us),z0:Math.min(...zs),z1:Math.max(...zs),mat:a.mat,tb:a.tb,tbo:o.id};if(a.art)c.art=a.art;if(c.z1-c.z0>.0001&&(zs[0]!==zs[1]||zs[2]!==zs[3]))c.poly=poly;cuts.push(c)}}}
H.start.push(()=>setTimeout(()=>H.elevPost.push(imSchnitt),0));

/* ================= 4. Meldungen und Eigenschaften ================= */
const QE='Christian 26.12.2026: Einsteinmauerwerk, Rahmen bis Decke, Anschlagstein seitlich',QS='SIA 271, Merkblatt VST/VSSM 018 Schwellenausbildung';
const fehltOben=o=>ein(o)&&!o.os&&o.bl==null,fehltAns=o=>ein(o)&&o.ans==null;
H.checks.push(()=>{const out=[];for(const o of C.M.open){if(!aussen(o))continue;const a=fehltOben(o),b=fehltAns(o);
  if(a||b)out.push(['i',`${C.on(o)}: Anschluss im Einsteinmauerwerk: ${[a&&'Türrahmen bis an die Decke',b&&'Anschlagstein seitlich'].filter(Boolean).join(' und ')} fehlt.`,o.id,QE]);
  if(o.ea==='haustuer'&&(+o.st||.4)-PF-C.tuerR(o)<.1)out.push(['w',`${C.on(o)}: Seitenteil zu schmal, zwischen Pfosten und Rahmen bleiben ${cm(Math.max(0,(+o.st||.4)-PF-C.tuerR(o)))} cm Glas.`,o.id,'Pfosten '+cm(PF)+' cm für Schloss und Schliessblech']);
  if(eben(o)){if(o.ea==='garage'){if(!o.abel)out.push(['i',`${C.on(o)}: Aussenbelag bis unter das Tor nicht gewählt.`,o.id,QS])}else if(!o.schw)out.push(['i',`${C.on(o)}: Schwelle aussen nicht gewählt (Blech, Aussenplatten oder Betonschwelle).`,o.id,QS])}}return out});
const ge=c=>C.M.open.find(x=>x.id===c[2]);
if(C.hgFix)C.hgFix.push(
 [/Anschluss im Einsteinmauerwerk/,'Bis Decke, mit Anschlagstein',c=>{const o=ge(c);if(!o)return null;let t='';if(fehltAns(o)){const r=setzeAns(o,C.ANSB);if(r.err){o.ans=0;t=` Der Anschlagstein hat keinen Platz: ${r.err}`}else t=` Anschlagstein ${cm(C.ANSB)} cm je Seite.`}if(fehltOben(o))setzeOben(o,1);return`${C.on(o)}: Rahmen bis Decke, roh ${C.fm(o.w)} × ${C.fm(o.h)} m, der Durchgang bleibt.${t}`}],
 [/Schwelle aussen nicht gewählt/,'Blech auf Dämmung setzen',c=>{const o=ge(c);if(!o)return null;o.schw='blech';if(!o.abel)o.abel='platten';return`${C.on(o)}: Blech auf druckfester Dämmung, davor Platten. In den Eigenschaften der Tür änderbar.`}],
 [/Aussenbelag bis unter das Tor/,'Platten setzen',c=>{const o=ge(c);if(!o)return null;o.abel='platten';return`${C.on(o)}: Platten bis unter das Tor. In den Eigenschaften änderbar.`}]);
const sel=(k,t,v,L)=>`<div class="row"><label>${t}</label><select data-ta="${k}">${L.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${b}</option>`).join('')}</select></div>`,num=(k,t,v,x)=>`<div class="row"><label>${t}</label><input type="text" data-ta="${k}" value="${v}" title="${x}"></div>`;
H.propsAdd=H.propsAdd||[];H.propsAdd.push((o,id)=>{if(!id||C.kindOf(id)!=='open'||!aussen(o))return'';const tor=o.ea==='garage',E=ein(o),eb=eben(o)||o.schw||o.abel;let h='';
 if(!tor){h+=sel('oben','Rahmen oben',o.bl!=null?'d':'s',[['d','bis Decke'],['s',E?'bis Sturz':'bis Sturz, Dämmung überdeckt']]);if(E)h+=num('ans','Anschlagstein cm',cm(+o.ans||0),'Überdeckung des Rahmens je Seite, 0 = ohne')}
 if(eb){if(!tor)h+=sel('schw','Schwelle aussen',o.schw||'',[['','offen'],...Object.entries(SCHW)]);if(o.schw!=='platten')h+=sel('abel','Aussenbelag',o.abel||'',[['','offen'],...Object.entries(ABEL)])}
 if(!tor){h+=sel('gra','Griff aussen',griff(o),[['s','Stossgriff'],['d','Drücker']]);if(griff(o)==='s')h+=num('grl','Stossgriff Länge cm',cm(gl(o)),'Mitte auf 1.05 m')}
 return h?`<div data-tueran="1">${h}</div>`:''});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.ta;if(!k||!t.closest('#props'))return;const o=C.sel&&C.findAny(C.sel);if(!aussen(o))return;const v=t.value,z=parseFloat(String(v).replace(',','.'))/100;
 if(k==='oben')setzeOben(o,v==='d');else if(k==='ans'){const r=setzeAns(o,isFinite(z)?Math.max(0,Math.min(.12,z)):C.ANSB);if(r.err)C.say('Anschlagstein hat keinen Platz: '+r.err)}
 else if(k==='grl'){if(z>.2)o.grl=Math.min(2,z);else delete o.grl}else if(v)o[k]=v;else delete o[k];C.commit();C.renderProps()});
C.tueran={aussen,eben,teile,rahmenY,griff,gz,gl,decke,setzeAns,setzeOben,ein,belagArt,SCHW,ABEL,PF,GD,GV};
