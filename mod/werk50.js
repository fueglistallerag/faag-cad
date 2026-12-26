// mod:werk50 – Grundriss, Schnitt und Fassade 1:50 vollständig wie die Büropläne 597/617
// (Christian 24.12.2026: Ablauf Ausführungspläne «so ok»; Vergleichsliste Ausführungspläne, Punkte 2 bis 4). Nur bis 1:50.
// Grundriss: Kette «fertiges Licht» je Fenster (Anschlag | Licht | Anschlag) vor der Kette der Rohöffnungen, Türnummer und Brandschutz an
//            der Tür, Fassadenpfeile mit Namen, «Siehe Plan Nr. …» im Raumstempel, Türliste auf dem Blatt, Erdbebenwand (Rechtsklick).
// Schnitt:   Raumnummer und Name, lichte Höhe roh/fertig mit Bodenaufbau und Decke, Raumbreiten und Wandstärken je Geschoss, Fensterkoten
//            roh und fertig, UK Bodenplatte/Frostriegel, Erdreich schraffiert.
// Fassade:   Fensterbreiten je Geschoss und Fensterhöhen in einer durchgehenden Kette, Decken, Innenwände und Fundation dahinter gestrichelt, Fenstertext.
// Gezeichnet wird nur, was im Modell steht. Öffnungsmasse des Modells sind Rohmasse (C.d50.fkoten).
const C=window.CAD,H=C.HOOKS,VX=C.VX;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const f1=v=>(+v).toFixed(1),esc=s=>C.esc(String(s??'')),T=mm=>C.T(mm),lw=w=>C.lw(w),mm=v=>v*C.scale/1000;
const BRAUN='#9a5b13',HINTEN='#8a8a8a',ROT='#d00000';// HINTEN grau (Christian 25.12.2026), vorher braun wie im Muster 617 WG3-026
const an=()=>C.scale<=50&&!(C.M.d50&&C.M.d50.aus===true),ansicht=()=>C.viewMode==='ansicht',schnitt=()=>C.viewMode==='schnitt';
const wand=id=>C.M.walls.find(w=>w.id===id),inf=w=>C.infC.get(w.id)||C.info(w);
C.HATCH.erd={g:'#f1e6d6',m:'linie',a:2.6,w:45,s:'#8a6237',st:.13};if(C.MATNAME)C.MATNAME.erd='Erdreich';
C.HATCH.b_erd={g:'#f9c9cf',m:'kreuz',a:1.8,w:45,s:'#3aa648',st:.13};if(C.MATNAME)C.MATNAME.b_erd='Ortbeton Erdbebenwand';
C.terrErd=()=>an();

/* ================= Linien, Texte, Ketten in der Ansichtsebene [u,z] ================= */
const txt=(p,s,x='',dx=0,dy=0,fs=T(2))=>`<text x="${f1(p[0]+dx)}" y="${f1(p[1]+dy)}" font-size="${f1(Math.max(6,fs))}" font-family="${C.FONT}"${x}>${s}</text>`;
const HOF=()=>` paint-order="stroke" stroke="#fff" stroke-width="${f1(T(.6))}"`;
const rund=A=>A.slice().sort((a,b)=>a-b).filter((v,i,B)=>!i||v-B[i-1]>.0045);
// senkrecht=false: Punkte in u auf Höhe q; senkrecht=true: Punkte in z bei u=q. Schmale Felder: Zahl abwechselnd auf der anderen Seite
function kette(P,q,senk,mark){P=rund(P);if(P.length<2)return'';const F=C.massF(),W=v=>C.W2S(senk?[q,v]:[v,q]),a=W(P[0]),b=W(P[P.length-1]),fs=Math.max(6,T(2)),k=T(1);let o='',eng=0;
 const l=(x1,y1,x2,y2,w)=>`<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${F}" stroke-width="${lw(w)}"/>`;
 o+=l(a[0],a[1],b[0],b[1],.13);
 P.forEach((v,i)=>{const c=W(v),h=T(1.5);o+=l(c[0]-k,c[1]+k,c[0]+k,c[1]-k,.35)+(senk?l(c[0]-h,c[1],c[0]+h,c[1],.13):l(c[0],c[1]-h,c[0],c[1]+h,.13));if(!i)return;
  const p=W(P[i-1]),L=Math.hypot(c[0]-p[0],c[1]-p[1]),t=C.fmD(v-P[i-1]),br=t.replace(/<[^>]+>/g,'').length*fs*.56;eng=L<br?eng+1:0;const m=[(c[0]+p[0])/2,(c[1]+p[1])/2],s=eng?(eng%2?T(.8)+fs*1.05:-T(.8)-fs*1.05):0,off=eng%2?fs*1.05+T(.4):-T(.7)-(eng?fs*1.1:0);
  o+=senk?`<text transform="translate(${f1(m[0]+off)} ${f1(m[1])}) rotate(-90)" text-anchor="middle" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${F}">${t}</text>`:`<text x="${f1(m[0])}" y="${f1(m[1]+off)}" text-anchor="middle" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${F}">${t}</text>`});
 return`<g ${mark}="1" pointer-events="none">${o}</g>`}
// Kote: roh gefüllt, fertig offen; uk = Dreieck unter der Linie. seite: −1 Text links, 1 Text rechts
function kote(u,z,t,roh,uk,seite,mark){const p=C.W2S([u,z]),a=T(1.1),d=uk?1:-1;return`<g ${mark}="${z.toFixed(3)}" pointer-events="none"><line x1="${f1(p[0]-a*1.8)}" y1="${f1(p[1])}" x2="${f1(p[0]+a*1.8)}" y2="${f1(p[1])}" stroke="#111" stroke-width="${lw(.13)}"/><path d="M${f1(p[0])} ${f1(p[1])}l${f1(-a)} ${f1(d*a*1.5)}h${f1(2*a)}z" fill="${roh?'#111':'#fff'}" stroke="#111" stroke-width="${lw(.13)}"/>`+txt(p,t,` text-anchor="${seite<0?'end':'start'}"${HOF()}`,seite*a*2.2,uk?T(1.9):-T(.4),T(1.8))+'</g>'}

/* ================= Türnummern ================= */
let TN=null;
function tuerNr(x){if(!x)return'';if(x.nr)return String(x.nr);const M=C.M;
 if(!TN||TN.M!==M||TN.v!==C.VER||TN.n!==M.open.length){const used=new Set(M.open.filter(o=>o.kind==='tuer'&&o.nr).map(o=>String(o.nr))),map=new Map();let k=0;
  for(const l of M.levels)for(const o of M.open){if(o.kind!=='tuer'||o.nr||o.ea||o.art==='durchbruch'||o.art==='nische')continue;const w=wand(o.wall);if(!w||w.lv!==l.id)continue;do{k++}while(used.has('T'+k));map.set(o.id,'T'+k)}
  TN={M,v:C.VER,n:M.open.length,map}}
 return TN.map.get(x.id)||''}
const brand=x=>{const b=x.bsk?String(x.bsk).replace(/^EI(\d)/,'EI $1').replace(/^E(\d)/,'E $1'):'';return b};
// über dem Bruch Breite/Höhe: Nummer braun, Brandschutz rot (Typ «EI 30» schreibt mod:fenstertueren selbst)
const tuerText=(x,fs,BR,typ)=>{const n=tuerNr(x),b=typ?'':brand(x);return n?`<text y="${f1(-fs*1.3)}" fill="${BR}" data-tx="o:${x.id}:nr" data-w50="tnr">${esc(n)}${b?`<tspan fill="${ROT}">  ${esc(b)}</tspan>`:''}</text>`:''};

/* ================= Planverweise ================= */
// Andere Module melden, welches Blatt zu einem Raum gehört: f(raum) → [{S Blatt, t Bezeichnung}]
const VERW=[];VERW.push(r=>(C.M.nz||[]).filter(e=>e.r===r.id&&e.lv===r.lv).map(e=>({S:C.sheets().find(S=>S.nz===e.id),t:'Nasszelle'})));
const verweise=r=>VERW.flatMap(f=>{try{return f(r)||[]}catch(e){return[]}}).filter(v=>v&&v.S);
H.stampRows=H.stampRows||[];H.stampRows.push((r,rows)=>{if(!an())return;const V=verweise(r);if(V.length)rows.push(['→',V.map(v=>v.t+' siehe Plan Nr. '+v.S.nr).join(', ')])});
H.planPost=H.planPost||[];H.planPost.push(()=>{if(!an()||C.viewMode!=='plan')return;for(const t of C.svg.querySelectorAll('text'))if(/siehe Plan Nr\. /.test(t.textContent)){t.setAttribute('fill',C.legF());t.setAttribute('data-w50','verweis')}});

/* ================= Grundriss ================= */
// Felder in px vor den Fenstern, belegt durch Koten und Kette «fertiges Licht» (Terrassenstempel weicht aus, mod/masse3.js)
function vorFenster(lv){if(C.scale>50||!C.chains)return[];return C.M.open.filter(x=>x.kind==='fenster'&&!x.ab).map(x=>{const w=wand(x.wall);if(!w||w.lv!==lv||w.ab)return null;
 const I=inf(w),dn=I.d[I.ly.length],s=Math.sign(dn-I.d[0])||1,h=Math.max(x.w/2,mm(12)),P=[[x.t-h,dn],[x.t+h,dn],[x.t-h,dn+s*mm(15)],[x.t+h,dn+s*mm(15)]].map(([t,d])=>C.W2S(C.pt(I,t,d))),X=P.map(q=>q[0]),Y=P.map(q=>q[1]);
 return[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]}).filter(Boolean)}
const NAME={nord:'Nord',ost:'Ost',sued:'Süd',west:'West'};
// Feld schmaler als die Zahl (Leibung 4 oder 10 cm im 1:50): Zahl aussen neben das Feld, sonst laufen die Hilfslinien durch sie
function schmal(z,innen,aussen){const a=C.W2S(innen),b=C.W2S(aussen),l=Math.hypot(b[0]-a[0],b[1]-a[1]),f=+(z.match(/<text[^>]*font-size="([\d.]+)"/)||[])[1],n=((z.match(/<text[^>]*>([\s\S]*?)<\/text>/)||[])[1]||'').replace(/<[^>]*>/g,'').length;if(!(f>0)||!(l>0)||!n||l>=f*(.56*n-.13))return z;
 const v=l/2+f*(.28*n+.32);return z.replace(/(<text transform="translate\()([-\d.e]+),([-\d.e]+)/g,(m,p,x,y)=>p+(+x+(b[0]-a[0])/l*v)+','+(+y+(b[1]-a[1])/l*v))}
function planTeil(lv){let o='';const mass=!C.beschriftung||C.beschriftung.isOn('mass');// Häkchen «Massketten» unter Beschriftung
 if(mass)for(const x of C.M.open){if(x.art||x.ab||(x.kind!=='fenster'||x.ea)&&!C.leibO(x)/* mod:leibung Aussentür und Tor */)continue;const w=wand(x.wall);if(!w||w.lv!==lv||w.ab)continue;const l=C.d50.lapOf(x);if(!(l>0)||x.w<.3)continue;const dgT=x.kind==='tuer'&&x.ea!=='garage',rT=dgT?C.tuerR(x):x.kind==='fenster'?C.d50.lapSe(x,'l'):l,rR=x.kind==='fenster'?C.d50.lapSe(x,'r'):null/* mod:rahmenverb */,ht=x.ea==='haustuer',sR=(x.sts||'r')==='r',q=ht?x.w-rT-C.tuerLicht(x):rT;/* mod:leibung Aussentür: Durchgang zwischen den Rahmen, Tor und Fenster: fertiges Licht */
  const I=inf(w),dn=I.d[I.ly.length],s=Math.sign(dn-I.d[0])||1,t=[x.t-x.w/2,x.t-x.w/2+(ht&&!sR?q:rT),x.t+x.w/2-(ht&&sR?q:rR??rT),x.t+x.w/2],d=dn+s*mm(C.massAbst().wand-.4);
  if(C.M.walls.some(v=>v!==w&&v.lv===lv&&!v.ab&&(()=>{const J=inf(v),q=sub(C.pt(I,x.t,dn+s*mm(6)),J.a),a=dot(q,J.u),b=dot(q,J.n);return a>0&&a<J.L&&b>Math.min(...J.d)&&b<Math.max(...J.d)})()))continue;// Wand davor
  o+='<g data-w50="licht" pointer-events="none">';for(let i=0;i<3;i++){const A=C.pt(I,t[i],d),B=C.pt(I,t[i+1],d),z=C.dimSeg(A,B,i===1?C.pt(I,t[1],dn):null,i===1?C.pt(I,t[2],dn):null,'#111',C.fmD(t[i+1]-t[i]));o+=i===1?z:schmal(z,i?A:B,i?B:A)}o+='</g>'}
 // Fassadenpfeile ausserhalb der äussersten Kette
 const e=C.M.levels.slice(0,C.M.levels.findIndex(l=>l.id===lv)+1).map(l=>C.extents(l.id)).filter(Boolean).reduce((a,b)=>a?[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]:b,null);if(e){const off=C.kettenLage(lv,'pfeil',3)+mm(4),cx=(e[0]+e[2])/2,cy=(e[1]+e[3])/2;
  for(const [k,n,p] of [['sued',[0,1],[cx+(e[2]-e[0])*.22,e[1]-off]],['nord',[0,-1],[cx+(e[2]-e[0])*.22,e[3]+off]],['west',[1,0],[e[0]-off,cy+(e[3]-e[1])*.22]],['ost',[-1,0],[e[2]+off,cy+(e[3]-e[1])*.22]]]){
   const u=[n[1],-n[0]],P=(a,b)=>C.W2S(add(p,add(mul(u,mm(a)),mul(n,mm(b))))),q=[P(-2.6,0),P(2.6,0),P(0,3.6)],c=P(0,-3.2),r=P(1,-3.2);let g=Math.atan2(r[1]-c[1],r[0]-c[0])*180/Math.PI;if(g>89.5)g-=180;if(g<=-90.5)g+=180;
   o+=`<g data-w50="pfeil" pointer-events="none"><polygon points="${q.map(z=>f1(z[0])+','+f1(z[1])).join(' ')}" fill="none" stroke="${C.legF()}" stroke-width="${lw(.25)}"/><text transform="translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(g)})" text-anchor="middle" dominant-baseline="middle" font-size="${f1(Math.max(6,T(2.2)))}" font-family="${C.FONT}" fill="${C.legF()}">Fassade ${NAME[k]}</text></g>`}}
 // Erdbebenwand angeschrieben
 for(const w of C.M.walls){if(w.lv!==lv||w.ab||!w.erdb)continue;const I=inf(w),c=C.W2S(C.pt(I,I.L/2,(I.d[0]+I.d[I.ly.length])/2)),a=C.W2S(I.a),b=C.W2S(add(I.a,I.u));let g=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(g>89.5)g-=180;if(g<=-90.5)g+=180;
  if(I.L/mm(1)<52)continue;o+=`<text data-w50="erdb" pointer-events="none" transform="translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(g)})" text-anchor="middle" dominant-baseline="middle" font-size="${f1(Math.max(5,T(1.7)))}" font-family="${C.FONT}" fill="${ROT}"${HOF()}>Keine Einlagen/Aussparungen erlaubt!</text>`}
 return o}
H.planDraw.push(lv=>an()&&C.viewMode==='plan'&&C.chains?planTeil(lv):'');
// Erdbebenwand: Angabe des Ingenieurs, darum nur von Hand (Rechtsklick auf eine Betonwand)
const betonW=w=>{const t=C.WT[w.type];return!!t&&t.layers.some(l=>l[0]==='beton')};
H.ctx=H.ctx||[];H.ctx.push((el,id)=>el&&id&&C.kindOf(id)==='wall'&&betonW(el)?[{t:el.erdb?'Keine Erdbebenwand':'Erdbebenwand (Ingenieur)',f(){if(el.erdb)delete el.erdb;else el.erdb=1;C.commit();C.say(el.erdb?'Als Erdbebenwand bezeichnet: keine Einlagen und Aussparungen.':'Bezeichnung Erdbebenwand entfernt.')}}]:null);

/* ================= Schnitt ================= */
const teile=E=>(E.teile&&E.teile.length?E.teile:[E]);
// Stücke eines Polygons auf der Schnittlinie, [u0,u1]
function spur(P,E){const R=[];for(const e of teile(E)){const U=q=>dot(sub(q,e.O),e.u),D=q=>dot(sub(q,e.O),e.v),us=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],x=D(a),y=D(b);if((x<=0&&y>0)||(x>0&&y<=0))us.push(U(add(a,mul(sub(b,a),x/(x-y)))))}
  us.sort((a,b)=>a-b);for(let i=0;i+1<us.length;i+=2){const a=Math.max(us[i],e.u0??-1e9),b=Math.min(us[i+1],e.u1??1e9);if(b-a>.02)R.push([a,b])}}return R}
const wm=c=>/^(mauer|beton|daemm|install|holz|andere)/.test(c.mat)&&!c.thin;
function schnittTeil(D){const E=D.E,M=C.M;let o='';const W=D.cuts.filter(c=>wm(c)&&isFinite(c.u0));if(!W.length)return'';
 const uMin=Math.min(...W.map(c=>c.u0)),uMax=Math.max(...W.map(c=>c.u1));
 for(const lv of M.levels){const RR=M.rooms.filter(r=>r.lv===lv.id&&!r.ab&&r.poly&&r.poly.length>2).flatMap(r=>spur(r.poly,E).map(q=>({r,a:q[0],b:q[1]}))).sort((x,y)=>x.a-y.a);if(!RR.length)continue;
  const FA=C.FA,hoch=D.cuts.filter(c=>wm(c)&&!c.poly&&c.z1>lv.z+.3&&c.z0<lv.z+lv.h-.6&&c.z1-c.z0>.3&&c.u1-c.u0<1.2);
  // Raumbreiten und Wandstärken, 20 cm unter der Decke (über dem Text der Aufbauten)
  const P=RR.flatMap(q=>[q.a,q.b]);if(hoch.length){P.push(Math.min(...hoch.map(c=>c.u0),...P),Math.max(...hoch.map(c=>c.u1),...P))}
  const dl=D.cuts.filter(c=>!c.poly&&!c.thin&&c.mat==='beton'&&c.z0>lv.z+1.5&&c.z0<lv.z+lv.h+.5&&c.u1-c.u0>1).map(c=>c.z0);o+=kette(P,(dl.length?Math.min(...dl):lv.z+2.4)-.2,false,'data-w50breite');
  const breit=new Map();for(const q of RR){const v=breit.get(q.r.id);if(!v||q.b-q.a>v.b-v.a)breit.set(q.r.id,q)}/* Christian 25.12.2026: Raumname je Raum nur einmal (Schnitt mit Knick oder Stütze teilt den Raum) */
  for(const q of RR){const br=q.b-q.a,um=(q.a+q.b)/2;if(br<.5)continue;const einmal=breit.get(q.r.id)===q;
   const zAn=c=>{if(!c.poly)return c.z0;const zz=[];const p=c.poly;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if((a[0]<=um&&b[0]>um)||(a[0]>um&&b[0]<=um))zz.push(a[1]+(b[1]-a[1])*(um-a[0])/(b[0]-a[0]))}return zz.length?Math.min(...zz):null};
   // Höhe an der Stelle der Kette: Decke oder Dach darüber
   const uk=(()=>{const S=D.cuts.filter(c=>!c.thin&&c.u0<=um&&c.u1>=um&&(c.mat==='beton'||c.poly)).map(c=>[zAn(c),c]).filter(([z])=>z!=null&&z>lv.z+1.2&&z<lv.z+lv.h+3).sort((a,b)=>a[0]-b[0]);return S[0]})();
   const name=(C.roomNr?C.roomNr(q.r)+'  ':'')+q.r.name,p=C.W2S([um,lv.z+1.5]);
   if(einmal&&br/mm(1)>name.length*1.35)o+=`<g data-aufort="${esc(JSON.stringify({id:'raum'+q.r.id,A:[[[+um.toFixed(3),+(lv.z+1.5).toFixed(3)]]],r:[q.a,q.b,lv.z+.1,uk?uk[0]:lv.z+2.4].map(v=>+v.toFixed(3))}))}">`+txt(p,esc(name),` text-anchor="middle" font-weight="700" data-w50raum="${esc(q.r.id)}"`,0,0,T(2.5))+'</g>';/* mod:aufort neben Türen, Möbel und Autos */
   const boden=D.cuts.some(c=>!c.thin&&c.mat==='beton'&&c.u0<=um&&c.u1>=um&&(c.poly?true:Math.abs(c.z1-(lv.z-(C.faOf?C.faOf(lv):FA)))<.02));
   if(uk&&br>.9){const Z=[lv.z,uk[0]];if(boden)Z.unshift(lv.z-FA);if(!uk[1].poly&&uk[1].z1-uk[1].z0<.8)Z.push(uk[1].z1);o+=kette(Z,q.a+Math.min(br*.16,mm(8)),true,'data-w50hoehe')}}}
 // Fensterkoten: aussen neben der Wand
 for(const x of M.open){if(x.kind!=='fenster'||x.art||x.ea||x.ab)continue;const w=wand(x.wall),lv=w&&C.lvOf(w.lv);if(!lv||w.ab)continue;const I=inf(w),n=I.ly.length,q=(t,d)=>C.pt(I,t,d),P=[q(x.t-x.w/2,I.d[0]),q(x.t+x.w/2,I.d[0]),q(x.t+x.w/2,I.d[n]),q(x.t-x.w/2,I.d[n])],s=spur(P,E)[0];if(!s||s[1]-s[0]>1.5)continue;
  const e=teile(E).find(e=>s[0]>=(e.u0??-1e9)-.01&&s[1]<=(e.u1??1e9)+.01)||E,k=Math.sign(dot(I.n,e.u))*(Math.sign(I.d[n]-I.d[0])||1)||1,u=(k>0?s[1]:s[0])+k*mm(4);
  const y=C.rohF(x);for(const t of C.d50.fkoten(x,lv.z)){const z=t.startsWith('UK.R')?lv.z+(x.sill||0)+y.h:t.startsWith('UK.F')?lv.z+(x.sill||0)+y.h-C.d50.lapH(y):lv.z+(x.sill||0);o+=kote(u,z,t,/\.R\./.test(t),t.startsWith('UK'),k,'data-w50fk')}}
 // Fundation
 const l0=M.levels[0],zp=l0.z-(C.faOf?C.faOf(l0):C.FA),bp=D.cuts.filter(c=>c.mat==='beton'&&Math.abs(c.z1-zp)<.02);if(bp.length){const d=(M.bp&&+M.bp.d)||.25,zU=Math.min(...bp.map(c=>c.z0)),ref=M.gel&&isFinite(+M.gel.ref)?+M.gel.ref:null,m=z=>ref!=null?' = '+(z+ref).toFixed(2)+(M.gel.refProv?' prov.':''):'';
  const u=Math.max(...bp.map(c=>c.u1))+mm(6);/* Christian 25.12.2026: Kote ausserhalb der Platte, Text nicht in den Schichten */o+=kote(u,zp-d,'UK Bodenplatte '+C.kote(zp-d)+m(zp-d),true,true,1,'data-w50fund');if(zU<zp-d-.05)o+=kote(Math.min(...bp.map(c=>c.u0))-mm(6),zU,'UK Frostriegel '+C.kote(zU)+m(zU),true,true,-1,'data-w50fund')}
 // mod:unterbau Aushubsohle (UK Magerbeton) und Bodenplatte im Teil ohne Keller
 {const ref=M.gel&&isFinite(+M.gel.ref)?+M.gel.ref:null,m=z=>ref!=null?' = '+(z+ref).toFixed(2)+(M.gel.refProv?' prov.':''):'';
  for(const s of (D.unterbau&&D.unterbau.zSohle)||[]){const u=s.u0+(s.u1-s.u0)*(s.li?.5:.3);o+=kote(u,s.z,'Aushubsohle '+C.kote(s.z)+m(s.z),true,true,1,'data-w50fund');
   if(s.li){const lv=M.levels[s.li],zb=lv.z-(C.faOf?C.faOf(lv):C.FA)-((M.bp&&+M.bp.d)||.25);o+=kote(s.u0+(s.u1-s.u0)*.7,zb,'UK Bodenplatte '+C.kote(zb)+m(zb),true,true,1,'data-w50fund')}}}
 return o}

/* ================= Fassade ================= */
function fenster(D){return D.items.filter(i=>i.t==='w'&&i.aus&&i.o&&i.o.kind==='fenster'&&!i.o.art&&!i.o.ea&&i.u1>i.u0&&!D.items.some(j=>j!==i&&(j.t==='f'||j.t==='p'&&!j.offen&&j.fill!=='none')&&j.d<i.d-.02&&j.z0!=null&&j.u0<=(i.u0+i.u1)/2&&j.u1>=(i.u0+i.u1)/2&&j.z0<=i.z0+(i.z1-i.z0)*.6&&j.z1>=i.z1-.05))}
// Höhe, auf der ein Fenster angeschrieben wird: Mitte des Teils, der nicht hinter einer Brüstung liegt
function sicht(D,i){const um=(i.u0+i.u1)/2;let z0=i.z0;for(const j of D.items)if(j!==i&&(j.t==='f'||j.t==='p'&&!j.offen&&j.fill!=='none')&&j.d<i.d-.02&&j.z0!=null&&j.u0<=um&&j.u1>=um&&j.z0<=z0+.02&&j.z1>z0&&j.z1<i.z1-.2)z0=j.z1;return(z0+i.z1)/2}
const lvF=i=>{const w=wand(i.o.wall);return w&&w.lv};
// Gleiche Fenster einer Reihe (gleiches Geschoss, gleiche Höhen und Breite): Masse und Koten nur am ersten von links
// (Christian 25.12.2026 «wenn zwei gleiche nebeneinander sind, reicht es»). Von Hand auch an weiteren: Rechtsklick, o.fmass.
const REIHE=new WeakMap();let ZULETZT=null;
const gleich=i=>[lvF(i),i.z0.toFixed(2),i.z1.toFixed(2),(+i.o.sill||0).toFixed(3),(+i.o.w).toFixed(3),(+i.o.h).toFixed(3)].join('|');
function ohneMass(D,i){if(i.o.fmass)return false;let R=REIHE.get(D);if(!R){R=new Map();for(const f of fenster(D)){const k=gleich(f),v=R.get(k);if(!v||f.u0<v.u0)R.set(k,f)}REIHE.set(D,R);if(ansicht())ZULETZT=D}
 const v=R.get(gleich(i));return !!v&&v.o!==i.o}
H.ctx.push((el,id)=>{if(!el||!ansicht()||!ZULETZT||C.kindOf(id)!=='open')return null;const i=ZULETZT.items.find(q=>q.t==='w'&&q.o&&q.o.id===id);if(!i||!el.fmass&&!ohneMass(ZULETZT,i))return null;
 return[{t:el.fmass?'Masse hier weglassen (wie Nachbarfenster)':'Masse auch an diesem Fenster',f(){if(el.fmass)delete el.fmass;else el.fmass=1;C.commit();C.say(el.fmass?'Höhenmasse und Koten stehen auch an diesem Fenster.':'Höhenmasse und Koten stehen nur noch am ersten Fenster der Reihe.')}}]});
function reihen(D){const F=fenster(D),R=[];for(const l of C.M.levels){const L=F.filter(i=>lvF(i)===l.id);if(!L.length)continue;const V=D.items.filter(i=>i.t==='f'&&i.wid&&(wand(i.wid)||{}).lv===l.id);const a=[...V,...L],P=rund([Math.min(...a.map(i=>i.u0)),Math.max(...a.map(i=>i.u1)),...L.flatMap(i=>[i.u0,i.u1])]),g=R.find(r=>r.P.length===P.length&&r.P.every((v,i)=>Math.abs(v-P[i])<.006));if(g)g.n.push(l.name);else R.push({P,n:[l.name]})}return R}
C.werk50FassZeilen=D=>an()&&ansicht()&&D&&D.E&&!D.E.cut?reihen(D):[];// mod:fassmass: Platz unter den Ketten
// Fensterhöhen zusammengezogen (Christian 26.12.2026 «Vermassung könnte auch zusammengezogen werden und durchgängig sein»):
// je Geschoss zählt die Reihe mit den meisten gleichen Fenstern, dazu die OK Boden jedes Geschosses. Die Linie steht dort, wo sie über die ganze
// Höhe kein Fenster, keine Tür, kein Rohr und keine Kote trifft, möglichst nahe bei den angeschriebenen Fenstern. Gibt es keine solche Stelle,
// bleibt es bei einer Kette je Fensterachse.
const HOEHEN=new WeakMap();
function hoehen(D){let R=HOEHEN.get(D);if(R)return R;const F=fenster(D),M=C.M,REP=F.filter(i=>!ohneMass(D,i)),
  achsen=L=>{const A=[];for(const i of L){const g=A.find(g=>Math.abs(g.u0-i.u0)<.06&&Math.abs(g.u1-i.u1)<.06);if(g)g.L.push(i);else A.push({u0:i.u0,u1:i.u1,L:[i]})}
   return A.map(g=>{const l=C.lvOf(lvF(g.L.slice().sort((a,b)=>a.z0-b.z0)[0])),Z=g.L.flatMap(i=>[i.z0,i.z1]);if(l)Z.push(l.z);return{u:g.u0-mm(4),Z}})};
 const HAUPT=[];for(const l of M.levels){const n=new Map();for(const i of F)if(lvF(i)===l.id){const k=gleich(i),v=n.get(k)||{n:0,i};v.n++;if(i.u0<v.i.u0)v.i=i;n.set(k,v)}const v=[...n.values()].sort((a,b)=>b.n-a.n||a.i.u0-b.i.u0)[0];if(v)HAUPT.push(v.i)}
 R={k:null,E:achsen(REP)};if(HAUPT.length){const E=achsen(REP.filter(i=>!HAUPT.includes(i))),za=Math.min(...HAUPT.map(i=>C.lvOf(lvF(i)).z)),zb=Math.max(...HAUPT.map(i=>i.z1)),Z=[...M.levels.map(l=>l.z).filter(z=>z>=za-.001&&z<zb),...HAUPT.flatMap(i=>[i.z0,i.z1])];
  const X=[],zu=(u0,u1,z0,z1)=>{if(z1>za&&z0<zb)X.push([u0,u1])},zp=i=>i.z0!=null?[i.z0,i.z1]:i.pts&&i.pts.length?[Math.min(...i.pts.map(q=>q[1])),Math.max(...i.pts.map(q=>q[1]))]:null;
  for(const i of D.items){const z=zp(i);if(!z||!isFinite(i.u0))continue;if(i.t==='w'||i.t==='d'||i.s50==='rohr'||i.t==='p'&&i.u1-i.u0<.4&&z[1]-z[0]>.4)zu(i.u0,i.u1,...z)}
  for(const i of REP)zu(i.u0,i.u0+.08+mm(18),i.z0-mm(4),i.z1+mm(3));// Koten «UK.F.ST», «OK.R.BR»
  for(const [u,z] of C.okTerrassen?C.okTerrassen(D):[])zu(u-mm(2),u+mm(21),z,z+mm(4));// Kote «OK Terrasse»
  for(const g of E)zu(g.u-mm(3.5),g.u+mm(1.5),Math.min(...g.Z),Math.max(...g.Z));
  // Kette mit den Zahlen links davon; auf jedem Geschoss muss dort Fassade sein
  const WF=D.items.filter(q=>q.t==='f'&&q.wid),wo=u=>HAUPT.every(i=>WF.some(q=>(wand(q.wid)||{}).lv===lvF(i)&&q.u0<=u-mm(3.4)&&q.u1>=u+mm(1.5))),
   frei=u=>!X.some(x=>x[0]<u+mm(1.5)&&x[1]>u-mm(3.4)),kn=[...HAUPT.map(i=>i.u0-mm(4)),...X.flatMap(x=>[x[0]-mm(4),x[1]+mm(4)])],
   weg=u=>HAUPT.reduce((s,i)=>s+Math.min(Math.abs(u-i.u0),Math.abs(u-i.u1)+mm(8)),0),
   u=kn.filter(u=>frei(u)&&wo(u)).sort((a,b)=>weg(a)-weg(b))[0];
  if(u!=null)R={k:{u,Z},E}}
 HOEHEN.set(D,R);return R}
C.werk50Hoehe=D=>an()&&ansicht()&&C.chains&&D&&D.E&&!D.E.cut?hoehen(D).k:null;// mod:fassmass: Materialangabe daneben
function fassTeil(D,z0){const E=D.E,M=C.M,F=fenster(D);let o='';const U=q=>dot(sub(q,E.O),E.u),Dp=q=>dot(sub(q,E.O),E.v);
 // Decken, Innenwände, Fundation dahinter: wie im Muster (617 WG3-026, 597 21Z/24Z) nur kurz angedeutet, an der Hausecke und wo eine Wand auf die Decke trifft
 const ECK=.8,KURZ=.4,DECK=[],WAND=[];
 const da=` stroke="${HINTEN}" stroke-width="${lw(.13)}" stroke-dasharray="${f1(T(2))} ${f1(T(1))}" fill="none"`,strich=(a,b)=>{const p=C.W2S(a),q=C.W2S(b);return`<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}"${da}/>`},
  // nie über eine Öffnung: waagrechte und senkrechte Striche dort unterbrechen
  LOCH=D.items.filter(i=>i.t==='w'&&i.o&&i.u1>i.u0&&i.z1>i.z0),ln=(a,b)=>{const k=Math.abs(a[0]-b[0])<1e-6?1:0,q=a[1-k];let S=[[Math.min(a[k],b[k]),Math.max(a[k],b[k])]];for(const i of LOCH){const [x0,x1,y0,y1]=k?[i.z0,i.z1,i.u0,i.u1]:[i.u0,i.u1,i.z0,i.z1];if(q>y0&&q<y1)S=S.flatMap(([c,d])=>[[c,Math.min(d,x0)],[Math.max(c,x1),d]].filter(v=>v[1]-v[0]>.02))}return S.map(([c,d])=>k?strich([q,c],[q,d]):strich([c,q],[d,q])).join('')};
 M.levels.forEach((l,i)=>{const e=M.walls.filter(w=>w.lv===l.id&&!w.ab&&C.WT[w.type]&&C.WT[w.type].layers.some(q=>q[0]==='daemm'));if(!e.length)return;const us=e.flatMap(w=>{const I=inf(w),k=I.d[I.core+1];return[U(C.pt(I,0,k)),U(C.pt(I,I.L,k))]}),a=Math.min(...us),b=Math.max(...us),zo=l.z-C.FA,d=i?(+M.levels[i-1].db||.28):(M.bp&&+M.bp.d)||.25;
  DECK.push({a,b,Z:[zo,zo-d],S:[[a,a+ECK],[b-ECK,b]]});for(const x of[a,b])o+=ln([x,i?zo-d-KURZ:zo-d],[x,zo+KURZ]);/* Rohbaukante der Aussenwand */if(!i){const s=Object.assign({fr:.8},M.s50||{});if(+s.fr>0&&C.s50ter){const zR=l.z+C.s50ter.get()-s.fr;if(zR<zo-d-.05){const e=Math.min(ECK,(b-a)/2);o+=ln([a,zo-d],[a,zR])+ln([a,zR],[a+e,zR])+ln([b,zR],[b-e,zR])+ln([b,zR],[b,zo-d])}}}
  const vorn=D.items.filter(q=>q.t==='f'&&q.wid&&(wand(q.wid)||{}).lv===l.id),zu=l.z+l.h-C.FA-(+l.db||.28);
  for(const w of M.walls){if(w.lv!==l.id||w.ab||w.vw||(w.h&&w.h<l.h-1)||C.WT[w.type]&&C.WT[w.type].layers.some(q=>q[0]==='daemm'))continue;const I=inf(w);if(Math.abs(dot(I.u,E.u))>.35)continue;
   const en=[C.pt(I,0,0),C.pt(I,I.L,0)].sort((p,q)=>Dp(p)-Dp(q))[0],uu=[I.d[0],I.d[I.ly.length]].map(k=>U(C.pt(I,Dp(I.a)<Dp(add(I.a,I.u))?0:I.L,k))).sort((p,q)=>p-q),v=vorn.filter(q=>q.u0<=uu[0]+.01&&q.u1>=uu[1]-.01).sort((p,q)=>p.d-q.d)[0];
   if(!v||Dp(en)-v.d>.7||F.some(f=>f.u0<uu[1]&&f.u1>uu[0]&&lvF(f)===l.id))continue;const k=Math.min(KURZ,(zu-l.z+C.FA)/2);for(const x of uu)o+=ln([x,l.z-C.FA],[x,l.z-C.FA+k])+ln([x,zu],[x,zu-k]);WAND.push({u:uu,z:[l.z-C.FA,zu]})}});
 for(const D of DECK){for(const w of WAND)if(w.z.some(z=>D.Z.some(q=>Math.abs(q-z)<.06)))D.S.push([w.u[0]-KURZ,w.u[1]+KURZ]);
  const S=[];for(const [x,y] of D.S.map(q=>[Math.max(D.a,q[0]),Math.min(D.b,q[1])]).filter(q=>q[1]>q[0]).sort((p,q)=>p[0]-q[0])){const e=S[S.length-1];if(e&&x<=e[1])e[1]=Math.max(e[1],y);else S.push([x,y])}
  for(const [x,y] of S)for(const z of D.Z)o+=ln([x,z],[y,z])}
 o=`<g data-w50="hinten" pointer-events="none">${o}</g>`;
 // Fensterhöhen: eine durchgehende Kette über alle Geschosse, abweichende Fenster mit eigener Kette links daneben
 const HK=hoehen(D);if(HK.k)o+=kette(HK.k.Z,HK.k.u,true,'data-w50fh');for(const g of HK.E)o+=kette(g.Z,g.u,true,'data-w50fh');
 // Fenstertext: Rohmass und Öffnungsart unter der Nummer
 const OA={fest:'fest',k:'Kipp',s:'Schiebe',d:'Dreh',dk:'Dreh-Kipp'};for(const i of F){const x=i.o,t=(+x.w).toFixed(2)+' / '+(+C.rohF(x).h).toFixed(2),b=(i.u1-i.u0)/mm(1);if(b<15)continue;const T0=x.ft&&C.ftypen?C.ftypen.typ(x.ft):null,oa=x.oa||(T0&&T0.oa)||'dk',c=C.W2S([(i.u0+i.u1)/2,sicht(D,i)]);
  o+=`<g data-w50="ftext" pointer-events="none">`+txt(c,'roh '+t,` text-anchor="middle" fill="#111"${HOF()}`,0,T(3.6),T(1.8))+txt(c,OA[oa]||'',` text-anchor="middle" fill="#111"${HOF()}`,0,T(6),T(1.8))+'</g>'}
 // Fensterbreiten je Geschoss unter den Gesamtketten
 reihen(D).forEach((r,i)=>{const z=z0-i*mm(7);o+=kette(r.P,z,false,'data-w50fb');const p=C.W2S([r.P[0],z]);o+=txt(p,esc(r.n.join(', ')),` text-anchor="end" fill="${C.massF()}"`,-T(3),T(.7),T(1.8))});
 return o}
H.elevDraw.push(D=>{if(!an()||!D||!D.E||!C.chains)return'';if(C.NW&&C.NW.imNachweis&&C.NW.imNachweis())return'';if(schnitt()&&D.E.cut)return schnittTeil(D);if(ansicht()&&!D.E.cut&&C.fassmassEnde)return fassTeil(D,C.fassmassEnde(D)-mm(8));return''});

/* ================= Türliste auf dem Grundrissblatt ================= */
if(!C.PKEL.some(q=>q[0]==='tliste'))C.PKEL.push(['tliste','Türliste']);
function tliste(S){const L=S.vps.filter(v=>v.v.startsWith('l:')).map(v=>v.v.slice(2)),R=[];C.joints();
 for(const o of C.M.open){const w=wand(o.wall);if(!w||o.kind!=='tuer'||o.ab||!L.includes(w.lv)||!tuerNr(o))continue;const r=C.roomOfOpen?C.roomOfOpen(o):null,T0=o.ft&&C.ftypen?C.ftypen.typ(o.ft):null,b=brand(o)||(T0&&T0.ei)||'';
  R.push([tuerNr(o),(T0?T0.name:({schiebe:'Schiebetüre',tor:'Tor',doppel:'Doppeltüre'})[o.art]||'Drehtüre'),(+o.w).toFixed(2),(+o.h).toFixed(2),(o.h+C.FA+(+o.sill||0)).toFixed(2),r?r.name:'',(C.WT[w.type]||{}).kurz||'',b])}
 return R.sort((a,b)=>(parseInt(a[0].replace(/\D/g,''))||0)-(parseInt(b[0].replace(/\D/g,''))||0))}
const SPT=[['Nr.','',9],['Typ','',31],['Breite','roh',12],['Höhe ab','OK fertig',15],['Höhe ab','OK roh',14],['Raum','',27],['Wand','',21],['Brand-','schutz',12]];// schmal: hat neben dem Grundriss Platz
const OHNE=new Set();// Blätter ohne Platz für die Türliste
H.sheetProps=H.sheetProps||[];H.sheetProps.push(S=>S.pk&&S.pk.tliste&&OHNE.has(S.id)?'<p class="sub" data-tlweg="1" style="color:#a66d00">Kein Platz für die Türliste neben dem Grundriss: grösseres Format wählen, oder links unter Listen als eigene Liste ausgeben.</p>':'');
H.paper=H.paper||[];H.paper.push((S,exp,W,Hh)=>{if(!S.pk||!C.legende||!C.legende.istWerk(S)||S.pk.tliste!==true||!S.vps.some(v=>v.v.startsWith('l:')))return'';const R=tliste(S);if(!R.length)return'';
 const zh=4,b=SPT.reduce((s,q)=>s+q[2],0),h=R.length*zh+13,F=S.vps.map(vp=>{const r=C.renderVP(vp);return[vp.x-r.w/2,vp.y-r.h/2,vp.x+r.w/2,vp.y+r.h/2+16]});let best=null;
 // unten links, dann dem Blattrand nach oben, sonst wo neben dem Grundriss Platz ist; unten rechts steht die Tabelle der Änderungen
 for(let x=24;x+b<=W-207&&!best;x+=1)for(let y=Hh-12-h;y>12&&!best;y-=6)if(!(y+h>Hh-24&&x+b>W-330)&&!F.some(q=>q[0]<x+b+2&&q[2]>x-2&&q[1]<y+h+3&&q[3]>y-3))best=[x,y];
 if(!best){OHNE.add(S.id);return''}OHNE.delete(S.id);const [x,y]=best;const t=(a,c,s,x2='')=>`<text x="${f1(a)}" y="${f1(c)}" font-size="2.2" font-family="${C.FONT}"${x2}>${esc(s)}</text>`;let o=t(x,y+3.4,'Türliste',' font-size="3" font-weight="700"').replace(' font-size="2.2"',''),yy=y+5;
 {let a=x;for(const q of SPT){o+=t(a+1,yy+2.9,q[0],' font-weight="700"')+t(a+1,yy+5.8,q[1],' font-weight="700"');a+=q[2]}yy+=7.5;o+=`<line x1="${x}" y1="${f1(yy)}" x2="${x+b}" y2="${f1(yy)}" stroke="#111" stroke-width=".25"/>`}
 R.forEach(z=>{let a=x;z.forEach((s,j)=>{const n=Math.floor(SPT[j][2]/1.12);s=String(s);o+=t(a+1,yy+2.9,s.length>n?s.slice(0,n-1)+'…':s);a+=SPT[j][2]});o+=`<line x1="${x}" y1="${f1(yy+zh)}" x2="${x+b}" y2="${f1(yy+zh)}" stroke="#111" stroke-width=".1"/>`;yy+=zh});
 let a=x;for(const q of [0,...SPT.map(q=>q[2])]){a+=q;o+=`<line x1="${f1(a)}" y1="${f1(y+5)}" x2="${f1(a)}" y2="${f1(yy)}" stroke="#111" stroke-width=".1"/>`}
 return`<g data-w50="tliste" pointer-events="none">${o}<line x1="${x}" y1="${f1(y+5)}" x2="${x+b}" y2="${f1(y+5)}" stroke="#111" stroke-width=".25"/></g>`});
C.werk50={vorFenster,ohneMass,sicht,tuerNr,tuerText,verweise,VERW,tliste,reihen,kette,kote,spur};
