// mod:fensterplan – Fensterplan automatisch (Christian 21.12.2026: «alle Fenster auf ein Blatt gezeichnet, gleich aus dem 3D,
// alles ausser den Fenstern ausgeblendet; geht aber auch als Liste mit den Ansichten; auf den Plan die Liste gesetzt und so verschickt»).
// Vorbild: Fensterliste des Büros (Liste links, Fenster je Geschoss im 3D, Nummer = Typ).
// 1. Positionen: gleiche Fenster (Masse, Brüstung, Flügel, Öffnungsart, Bandseite von aussen, Glas, Material, Storen) = eine Position.
//    Nummer wie im Grundriss: ohne eigene Nummern die Typnummer (C.d50.posNr), sonst alle Nummern der Position.
// 2. Ansichten fürs Blatt (HOOKS.vpx): «fen:<Breite mm>» = Ansicht je Position 1:50 von aussen, «fen3:<Geschoss>» = nur die
//    Fenster des Geschosses isometrisch 1:100, dazu die Aussenkante der Aussenwände als dünne Linie zur Orientierung.
// 3. Liste «Fensterpositionen» (C.listen.LISTS.fensterpos): Tabelle auf dem Blatt; als CSV/Excel mit Spaltennamen, die
//    BAUZENTRO › Ausmass › «Bauteilliste einlesen» kennt.
// 4. Knopf «Fensterplan», Befehl «fensterplan»: legt das Blatt an, wählt das Format, setzt Liste und Ansichten. Alles bleibt live.
// 5. Knopf «Fenster fürs Devis»: Datei mit Typen und Ansichten für BAUZENTRO (je Typ eine Position in Stück mit Bild).
// Gezeichnet wird nur, was im Modell steht: im Umbau nur die neuen Fenster, kein Abbruch, keine Annahme bei leeren Feldern.
const C=window.CAD,H=C.HOOKS;
H.vpx=H.vpx||[];H.view=H.view||[];
const esc=s=>C.esc(String(s??'')),f1=v=>(+v).toFixed(1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const BR='#111'/* schwarz, Christian 25.12.2026 */,GL='#e3eef7';
const setView=v=>(C.setView||window.__cad.setView)(v);
const typ=o=>{try{return o.ft&&C.ftypen?C.ftypen.typ(o.ft):null}catch(e){return null}};
const wand=o=>C.M.walls.find(w=>w.id===o.wall);

/* ================= 1. Fenster und Positionen ================= */
const skN=d=>d.sk==='raff'?'Raffstoren':C.sonne&&C.sonne.ART[d.sk]?C.sonne.ART[d.sk].n:d.sk,skT=d=>skN(d)+(d.skh?', Kasten '+cm1(d.skh)+' cm':''),cm1=v=>Math.round(v*1000)/10;// mod:sonnenschutz
const OAN={dk:'Dreh-Kipp',d:'Dreh',k:'Kipp',fest:'Festverglasung',s:'Schiebe'};
// Von aussen gesehen: liegt t=0 der Wand rechts, ist das Fenster gespiegelt (Wandrichtung ist zufällig, das Fenster nicht)
function gespiegelt(I){const n=I.ly.length,s=Math.sign(I.d[n]-I.d[0])||1,aus=[I.n[0]*s,I.n[1]*s],re=[-aus[1],aus[0]];return dot(I.u,re)<0}
function daten(o,w,I){o=C.rohF(o);/* mod:rahmenverb Rahmen hinter dem Storenkasten zählt mit */const T=typ(o),flip=gespiegelt(I),oa=o.oa||(T&&T.oa)||(o.tpl==='HS300'?'s':'dk'),hs=oa==='s'||o.tpl==='HS300'||!!(T&&T.art==='hs');
 const nf=oa==='fest'&&!o.teil?1:hs?Math.max(2,+o.fl||2):Math.max(1,Math.min(6,+o.fl||(T&&+T.fl)||(C.fenL(o).w>1.6?2:1)));
 const sp=v=>v==='l'?(flip?'r':'l'):v==='r'?(flip?'l':'r'):'';
 return{o,w,I,T,flip,oa:hs?'s':oa,hs,nf,hg:sp(o.hinge||'l'),fest:sp(o.fest||''),rb:T?+T.rb:(C.rbStd?C.rbStd():.07),fb:T?+T.fb:.055,rt:T?+T.rt:.07,stulp:!hs&&!!(T&&T.stulp)&&nf>1&&oa!=='fest',
  rv:C.rvO(o),rl:C.rvS(o,flip?'r':'l'),rr:C.rvS(o,flip?'l':'r'),ru:C.rvS(o,'u')/* mod:rahmenverb von aussen gesehen */,sill:o.sill||0,glas:o.glas||(T&&T.glas)||'',mat:(o.mat||(T&&T.mat)||'')+(C.fenFaText&&C.fenFaText(o)?', aussen '+C.fenFaText(o):'')+(C.fenFiText&&C.fenFiText(o)?', innen '+C.fenFiText(o):'')/* mod:fensterfarbe */,sk:o.sk||'',skh:C.sonne?C.sonne.hoehe(o):0/* mod:sonnenschutz 0 = Laden ohne Kasten */,lv:w.lv}}
// Umbau: zu bestellen sind die neuen Fenster. Gibt es keine neuen, zeigt der Plan die bestehenden (Bestandesaufnahme).
const brauchbar=o=>o.kind==='fenster'&&!o.art&&!o.ea&&!o.ab;
const nurBestand=()=>!C.M.open.some(o=>brauchbar(o)&&o.ph!=='b');
function fenster(){C.joints();const L=[],best=nurBestand();for(const o of C.M.open){if(!brauchbar(o)||(o.ph==='b')!==best)continue;const w=wand(o);if(!w||w.ab)continue;const I=C.infC.get(w.id);if(I)L.push(daten(o,w,I))}return L}
const lvI=id=>{const i=C.M.levels.findIndex(l=>l.id===id);return i<0?99:i};
const lvN=id=>{const l=C.lvOf(id);return l?l.name:id};
const ab='abcdefghijklmnopqrstuvwxyz';
let PC=null;
function positionen(){if(PC&&PC.M===C.M&&PC.v===C.VER&&PC.n===C.M.open.length)return PC.P;
 const G=new Map();for(const d of fenster()){// Bandseite zählt nur, wo sie etwas ändert (zweiflüglig: Kippflügel)
  const seite=d.oa==='fest'||d.oa==='k'?'':d.hg,k=[Math.round(d.o.w*1000),Math.round(d.o.h*1000),Math.round(d.sill*1000),d.oa,d.nf,seite,d.fest,d.rb,d.fb,d.rt,d.stulp,d.glas,d.mat,d.sk,d.skh,Math.round(d.rv*1000),Math.round(d.rl*1000),Math.round(d.rr*1000),Math.round(d.ru*1000),d.o.bsk||'',d.o.uw??''].join('|');
  let p=G.get(k);if(!p)G.set(k,p={d,L:[]});p.L.push(d)}
 const P=[...G.values()];
 for(const p of P){p.L.sort((a,b)=>lvI(a.lv)-lvI(b.lv)||String(a.o.nr||'').localeCompare(String(b.o.nr||''),'de',{numeric:true}));p.nrn=[...new Set(p.L.map(d=>d.o.nr).filter(Boolean))];p.tn=p.nrn.length?'':String(C.d50&&C.d50.posNr?C.d50.posNr(p.d.o)||'':'')}
 // dieselbe Typnummer im Plan, aber andere Ausführung (z.B. Band links/rechts): Buchstabe dazu
 const by={};for(const p of P)if(p.tn)(by[p.tn]=by[p.tn]||[]).push(p);
 for(const p of P){const q=by[p.tn];p.nr=p.nrn.length?p.nrn.join(', '):p.tn?'F '+p.tn+(q.length>1?ab[q.indexOf(p)]:''):'–'}
 P.sort((a,b)=>a.nr.localeCompare(b.nr,'de',{numeric:true}));
 const M=new Map();for(const p of P)for(const d of p.L)M.set(d.o.id,p);P.von=id=>M.get(id);
 PC={M:C.M,v:C.VER,n:C.M.open.length,P};return P}
const rvText=d=>{const L=[['oben',d.rv],['unten',d.ru],['links',d.rl],['rechts',d.rr]].filter(q=>q[1]>.0005);return L.length?'Rahmenverbreiterung '+L.map(q=>q[0]+' '+cm1(q[1])+' cm').join(', '):''};
const artText=d=>(d.hs?(d.sill+d.ru<.05?'Hebeschiebefenster':'Schiebefenster'):(d.sill+d.ru<.05?'Fenstertür ':'Fenster ')+(OAN[d.oa]||d.oa))+(d.nf>1?' '+d.nf+(d.oa==='fest'?' Felder':'-flg.'):'')+(d.fest?', Festteil '+(d.fest==='l'?'links':'rechts'):'');

/* ================= 2. Fenster zeichnen ================= */
// Felder und Öffnungslinien in Fensterkoordinaten: u von links (von aussen), z ab UK Rahmen. Regeln wie mod/fenstermenu.js:
// Dreh = Spitze zur Griffseite, Kipp = Spitze oben, Schiebe = Pfeil in Laufrichtung, Festteil ohne Symbol.
function felder(d){const {o,nf,rb,hs}=d,B=o.w-d.rl-d.rr,Hh=o.h,fest=d.oa==='fest',r=Math.min(rb,B/4),m=!d.stulp&&!hs&&nf>1?r:0,ww=(B-2*r-(nf-1)*m)/nf,z0=d.ru+(hs?r*.5:r),z1=Hh-(d.rv||0)-r,out=[];
 for(let f=0;f<nf;f++){const a=d.rl+r+f*(ww+m),b=a+ww,ft=(d.fest==='l'&&f===0)||(d.fest==='r'&&f===nf-1),fb=fest?0:Math.min(d.fb,ww/6),L=[];const c=(a+b)/2,mz=(z0+z1)/2;
  if(!fest&&!ft){
   if(d.oa==='s'){const mov=d.hg==='l'?nf-1:0;/* wie Fassade: läuft zur Bandseite */if(f===mov){const s=d.hg==='l'?-1:1,k=ww*.32,p=Math.min(.12,ww*.12);L.push({p:[[c-s*k,mz],[c+s*k,mz]]},{p:[[c+s*(k-p),mz+p*.7],[c+s*k,mz],[c+s*(k-p),mz-p*.7]]})}}
   else{const h=nf>1?(f===0?'l':f===nf-1?'r':d.hg):d.hg;
    if(d.oa!=='k'){const hx=h==='l'?a:b,gx=h==='l'?b:a;L.push({p:[[hx,z0],[gx,mz],[hx,z1]],da:1,art:'d'})}
    if(C.kippAn({hinge:d.hg,fest:d.fest},f,nf,d.oa))L.push({p:[[a,z0],[c,z1],[b,z0]],da:1,art:'k'})}}
  out.push({a,b,z0,z1,fb,m:f>0?m:0,L})}
 return out}
const line=(pts,w,x='')=>`<path d="M${pts.map(p=>f1(p[0])+' '+f1(p[1])).join('L')}" fill="none" stroke="#222" stroke-width="${C.lw(w)}"${x}/>`;
const poly=(pts,fill,w,x='')=>`<polygon points="${pts.map(p=>f1(p[0])+','+f1(p[1])).join(' ')}" fill="${fill}" stroke="#222" stroke-width="${C.lw(w)}" stroke-linejoin="round"${x}/>`;
function bild(d,P,w0){const B=d.o.w,Hh=d.o.h,R=(a,b,z0,z1,fi,w)=>poly([P(a,z0),P(b,z0),P(b,z1),P(a,z1)],fi,w),da=` stroke-dasharray="${C.T(1.2)} ${C.T(.8)}"`;
 let s=R(0,B,0,Hh,'#fff',w0);if(d.rv||d.rl||d.rr||d.ru)s+=R(d.rl,B-d.rr,d.ru,Hh-d.rv,'#fff',.18);// mod:rahmenverb
 for(const F of felder(d)){if(F.m)s+=R(F.a-F.m,F.a,F.z0,F.z1,'#fff',.13);if(F.fb)s+=R(F.a,F.b,F.z0,F.z1,'#fff',.13);s+=R(F.a+F.fb,F.b-F.fb,F.z0+F.fb,F.z1-F.fb,GL,.13);for(const l of F.L)s+=line(l.p.map(q=>P(q[0],q[1])),l.da?.13:.18,(l.da?da:'')+(l.art?` data-fp="${l.art}"`:''))}
 return s}
const txt=(p,s,mm,x='')=>`<text x="${f1(p[0])}" y="${f1(p[1])}" font-size="${f1(C.T(mm))}" font-family="${C.FONT}"${x}>${s}</text>`;

/* ---------- Ansicht je Position, in Reihen, alle auf OK fertig Boden ausgerichtet ---------- */
const mm=v=>v*C.scale/1000;// mm auf dem Blatt → m im Modell
function zeilen(p){const d=p.d,by=new Map();for(const x of p.L)by.set(x.lv,(by.get(x.lv)||0)+1);
 const g=[...by].map(([lv,n])=>lv+' '+n).join(', ');
 return[p.L.length+' Stück'+(by.size?' ('+g+')':''),artText(d),...(d.mat?[d.mat]:[]),...(d.glas?String(d.glas).split(/,\s*/):[]),...(rvText(d)?rvText(d).length>34?['Rahmenverbreiterung',rvText(d).slice(20)]:[rvText(d)]:[]),...(d.sk?[skT(d)]:[]),...(d.o.bsk?[String(d.o.bsk)]:[]),...(d.o.uw!=null&&d.o.uw!==''?['Uw '+d.o.uw+' W/m²K']:[])]}
const breit=s=>s.length*2*.55;// Textbreite in mm bei 2 mm Schrift
const oben=d=>Math.max(d.o.h,d.o.h-d.rv+d.skh);// der Kasten beginnt über dem Fenster selbst, die Rahmenverbreiterung liegt dahinter
function kopfZeilen(p){const a=p.nr.split(', '),out=[''];for(const n of a){const l=out[out.length-1];if(l&&(l+', '+n).length>22)out.push(n);else out[out.length-1]=l?l+', '+n:n}return out}
function raster(br){const Z=positionen().map(p=>{const z=zeilen(p),k=kopfZeilen(p);return{p,z,k,b:Math.max(p.d.o.w+mm(16),mm(Math.max(...z.map(breit),...k.map(s=>s.length*3.2*.6))+6))}}),R=[];let r=null;
 for(const c of Z){if(!r||r.b+c.b>mm(br)){r={L:[],b:0};R.push(r)}r.L.push(c);r.b+=c.b}
 let y=0;for(const r of R){r.o=Math.max(...r.L.map(c=>c.p.d.sill+oben(c.p.d)+mm(5+c.k.length*4)));r.u=mm(9+Math.max(...r.L.map(c=>c.z.length))*3.1);y-=r.o;r.y=y;y-=r.u+mm(5);let x=0;for(const c of r.L){c.x=x;x+=c.b}}
 return{R,b:Math.max(1,...R.map(r=>r.b)),h:Math.max(1,-y)}}
function mass(a,b,t,quer){return massS(C.W2S(a),C.W2S(b),t,quer)}
function massS(A,B,t,quer){const k=C.T(.9),st=q=>line([[q[0]-k,q[1]+k],[q[0]+k,q[1]-k]],.25),c=[(A[0]+B[0])/2,(A[1]+B[1])/2],o=C.T(.8);
 const tx=quer?`<text transform="translate(${f1(c[0]-o)},${f1(c[1])}) rotate(-90)" text-anchor="middle" font-size="${f1(C.T(2))}" font-family="${C.FONT}">${t}</text>`:txt([c[0],c[1]-o],t,2,' text-anchor="middle"');
 return line([A,B],.13)+st(A)+st(B)+tx}
function drawTyp(br){const G=raster(br);let s='';
 for(const r of G.R){s+=line([C.W2S([0,r.y]),C.W2S([r.b,r.y])],.18)+txt(C.W2S([0,r.y-mm(2.4)]),'OK fertig Boden',1.6,' fill="#666"');
  for(const c of r.L){const d=c.p.d,B=d.o.w,x0=c.x+mm(13),z0=r.y+d.sill,P=(u,z)=>C.W2S([x0+u,z0+z]);
   s+=`<g data-fenpos="${esc(c.p.nr)}">`+bild(d,P,.35);
   if(d.skh)s+=poly([P(d.rl,d.o.h-d.rv),P(B-d.rr,d.o.h-d.rv),P(B-d.rr,d.o.h-d.rv+d.skh),P(d.rl,d.o.h-d.rv+d.skh)],'none',.13,` stroke-dasharray="${C.T(1.5)} ${C.T(.8)}"`);
   c.k.forEach((k,i)=>{s+=txt(C.W2S([x0,z0+oben(d)+mm(2.5+(c.k.length-1-i)*4)]),esc(k),3.2,` font-weight="700" fill="${BR}"`)});
   const xm=x0-mm(4);s+=mass([xm,z0],[xm,z0+d.o.h],C.fmD(d.o.h),true);if(d.sill>.005)s+=mass([xm,r.y],[xm,z0],C.fmD(d.sill),true);
   s+=mass([x0,r.y-mm(5.5)],[x0+B,r.y-mm(5.5)],C.fmD(B));
   c.z.forEach((z,i)=>{s+=txt(C.W2S([x0,r.y-mm(10+i*3.1)]),esc(z),2,i?'':' font-weight="700"')});s+='</g>'}}
 return s}

/* ---------- 3D: nur die Fenster eines Geschosses, Isometrie (Achsen in wahrer Länge) ---------- */
const K30=Math.cos(Math.PI/6),iso=(q,z)=>[(q[0]-q[1])*K30,(q[0]+q[1])*.5+z];
function f0von(d){const {o,I,T}=d,n=I.ly.length,si=Math.sign(I.d[0]-I.d[n])||1,lg=o.lage||(T&&T.lage)||'mw',co=I.core!=null?I.core:0;let f=lg==='innen'?I.d[co]-si*d.rt:lg==='daemm'?I.d[I.ly[n-1][0]==='putz'?n-1:n]:C.ansF(o)?C.kF(o,I):I.d[Math.min(n,co+1)];return[f,f+si*d.rt]}
function iso3d(lv){const L=fenster().filter(d=>d.lv===lv),P=positionen(),W=C.M.walls.filter(w=>w.lv===lv&&!w.ab&&((C.WT[w.type]||{layers:[]}).layers.some(l=>l[0]==='daemm')||L.some(d=>d.w===w))),pts=[];
 const linien=W.map(w=>{const I=C.infC.get(w.id);if(!I)return null;const n=I.ly.length,E=C.J&&C.J.get(w.id);let a=0,b=I.L;try{a=E[0].lay[n-1][1];b=E[1].lay[n-1][1]}catch(e){}return[C.pt(I,a,I.d[n]),C.pt(I,b,I.d[n])].map(q=>iso(q,0))}).filter(Boolean);
 for(const l of linien)pts.push(...l);
 const F=L.map(d=>{const {o,I}=d,lo=o.t-o.w/2,[fa,fi]=f0von(d);// sichtbar ist die Seite, die näher beim Betrachter (Südwest im Plan) liegt
  const tf=q=>q[0]+q[1],A=C.pt(I,o.t,fa),Bi=C.pt(I,o.t,fi),vorn=tf(A)<=tf(Bi)?fa:fi,hint=vorn===fa?fi:fa;
  const Q=(u,z,f)=>iso(C.pt(I,d.flip?lo+o.w-u:lo+u,f),d.sill+z);for(const u of [0,o.w])for(const z of [0,o.h])pts.push(Q(u,z,vorn),Q(u,z,hint));
  return{d,Q,vorn,hint,tief:tf(C.pt(I,o.t,vorn)),p:P.von(o.id)}}).sort((a,b)=>b.tief-a.tief);
 return{F,linien,pts}}
function drawIso(lv){const {F,linien}=iso3d(lv);let s=linien.map(l=>line(l.map(C.W2S),.13,' stroke-opacity=".55" data-fp3="wand"')).join(''),t='';
 for(const {d,Q,vorn,hint,p} of F){const B=d.o.w,Hh=d.o.h,S=(u,z,f)=>C.W2S(Q(u,z,f)),q0=Q(0,0,vorn),q0h=Q(0,0,hint),e=iso(d.I.u,0)[0]*(d.flip?-1:1);
  // sichtbare Stirnseite: dort, wo die Tiefe seitlich über das Fenster hinausläuft
  const dx=q0h[0]-q0[0],ue=dx*e>0?B:0;
  s+=`<g data-fen3d="${d.o.id}">`+poly([S(ue,0,vorn),S(ue,Hh,vorn),S(ue,Hh,hint),S(ue,0,hint)],'#c9cdd2',.18)+poly([S(0,Hh,vorn),S(B,Hh,vorn),S(B,Hh,hint),S(0,Hh,hint)],'#dfe2e6',.18)+bild(d,(u,z)=>S(u,z,vorn),.3)+'</g>';
  const c=C.W2S(Q(B/2,Hh,hint));t+=txt([c[0],c[1]-C.T(1.6)],esc(d.o.nr||(p?p.nr:'')),2.4,` data-fnr="${d.o.id}" text-anchor="middle" font-weight="700" fill="${BR}" paint-order="stroke" stroke="#fff" stroke-width="${C.T(.7)}"`)}
 return s+t}

/* ---------- Ansichten anmelden ---------- */
let CURV=null;
const lvs=()=>{const s=new Set(fenster().map(d=>d.lv));return C.M.levels.filter(l=>s.has(l.id))};
H.view.push(vm=>{if(vm!=='fen')return false;const W=C.svg.clientWidth,Hd=C.svg.clientHeight;
 C.svg.innerHTML=`<rect width="${W}" height="${Hd}" fill="#fff"/>`+(CURV[0]==='3'?drawIso(CURV.slice(1)):drawTyp(+CURV.slice(1)||380));return true});
const setup=(a,vp,b)=>{CURV=a;C.viewMode='fen';C.pv.cx=(b[0]+b[2])/2;C.pv.cy=(b[1]+b[3])/2};
H.vpx.push({k:'fen',sc:50,list:()=>fenster().length?[['fen:380','Fenster: Ansicht je Typ']]:[],title:()=>'Fenster, Ansicht von aussen',
 setup(a,vp){C.scale=vp.sc;const G=raster(+a||380);setup('t'+a,vp,[0,-G.h,G.b,0])}});
H.vpx.push({k:'fen3',sc:100,list:()=>lvs().map(l=>['fen3:'+l.id,'Fenster 3D '+l.name]),title:a=>'Fenster 3D '+lvN(a),
 setup(a,vp){const P=iso3d(a).pts,x=P.map(q=>q[0]),y=P.map(q=>q[1]);setup('3'+a,vp,P.length?[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]:[0,0,1,1])}});
// «Ansicht öffnen» am Blatt: 3D → Grundriss des Geschosses, Ansichten → Fensterliste (dort steht jedes Fenster einzeln)
const leer={prep(){},render(){},hdr:()=>'Fensterplan'};
H.views.fen=Object.assign({title:()=>'Fenster',sc:50,open(){if(C.listenDialog)C.listenDialog.offen('fenster')}},leer);
H.views.fen3=Object.assign({title:a=>'Fenster 3D '+lvN(a),sc:100,open(a){setView('plan');if(C.setLevel)C.setLevel(a);else C.M.cur=a;C.renderPlan()}},leer);

/* ================= 3. Liste je Position und Geschoss ================= */
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
function zeilenListe(){const out=[];for(const p of positionen()){const by=new Map();for(const d of p.L)(by.get(d.lv)||by.set(d.lv,[]).get(d.lv)).push(d);
  for(const [lv,L] of by){const d=p.d,n=L.length,nrn=[...new Set(L.map(x=>x.o.nr).filter(Boolean))];out.push({id:n===1?L[0].o.id:null,ids:L.map(x=>x.o.id),lv,v:{kz:nrn.length?nrn.join(', '):p.nr,gs:lvN(lv),n,typ:artText(d)+(rvText(d)?', '+rvText(d):''),b:r3(d.o.w),h:r3(d.o.h),br:r3(d.sill),A:r2(n*r2(d.o.w*d.o.h)),U:r2(n*2*(d.o.w+d.o.h)),mat:d.mat,glas:d.glas,sk:d.sk?skN(d):''}})}}
 return out.sort((a,b)=>lvI(a.lv)-lvI(b.lv))}
if(C.listen&&C.listen.LISTS)C.listen.LISTS.fensterpos={name:'Fensterliste nach Typ',rows:zeilenListe,cols:[{k:'n',n:'Anzahl',z:1,s:1},{k:'gs',n:'Geschoss'},{k:'kz',n:'Kennzeichen'},{k:'typ',n:'Typ'},{k:'b',n:'Breite (m)',z:1,d:3},{k:'h',n:'Höhe (m)',z:1,d:3},{k:'br',n:'Brüstung (m)',z:1,d:3},{k:'A',n:'Fläche (m²)',z:1,s:1,d:2},{k:'U',n:'Umfang (m)',z:1,s:1,d:2},{k:'mat',n:'Material'},{k:'sk',n:'Sonnenschutz'},{k:'glas',n:'Glas',aus:true}]};

/* ================= 4. Blatt anlegen ================= */
const FM=['A3','A2','A1','A0'];
// Masse der Tabelle: gezeichnet ausgemessen (mod/listen.js bestimmt Spaltenbreite und Zeilenhöhe)
function listeMass(S){const g=document.createElementNS('http://www.w3.org/2000/svg','svg');g.style.cssText='position:absolute;left:-9999px;width:10px;height:10px';document.body.appendChild(g);
 try{for(const f of H.paper){let m='';try{m=f(S,true,3000,3000,2790,2930)||''}catch(e){}if(m.includes('data-lstab'))g.innerHTML+=m}const t=g.querySelector('[data-lstab] rect');return t?[+t.getAttribute('width'),+t.getAttribute('height')]:[150,60]}finally{g.remove()}}
const vpM=(v,sc)=>{const r=C.renderVP({id:'_fen'+v.replace(/\W/g,''),v,sc});return[r.w,r.h+18]};// Titel und Massstab unter der Ansicht
function anordnen(fmt,lm){const [W,Hh]=C.shDim({fmt}),X0=25,Y0=20,XR=W-15,YU=Hh-12,PK=[W-200,Hh-95],G=8,out=[];
 const frei=(x,y,w,h)=>x+w<=XR+.01&&y+h<=YU+.01&&(x+w<=PK[0]||y+h<=PK[1])&&!out.some(o=>x<o.x+o.w+G&&o.x<x+w+G&&y<o.y+o.h+G&&o.y<y+h+G);
 const setz=(k,w,h)=>{const xs=[X0,...out.map(o=>o.x+o.w+G)].sort((a,b)=>a-b),ys=[Y0,...out.map(o=>o.y+o.h+G)].sort((a,b)=>a-b);for(const y of ys)for(const x of xs)if(frei(x,y,w,h)){out.push({k,x,y,w,h});return true}return false};
 if(!setz('L',lm[0],lm[1]))return null;
 const D=lvs().slice().reverse().map(l=>'fen3:'+l.id);// oberstes Geschoss oben
 for(const br of [XR-X0,XR-X0-lm[0]-G,PK[0]-X0,(XR-X0)*.6,(XR-X0)*.45,lm[0]]){if(br<90)continue;const n0=out.length,v='fen:'+Math.floor(br);let ok=setz(v,...vpM(v,50));for(const q of D)ok=ok&&setz(q,...vpM(q,100));if(ok)return out;out.length=n0}
 return null}
const sig=S=>S.vps.map(v=>[v.v,v.sc,v.x,v.y].join()).join('|')+'#'+(S.ltabs||[]).map(t=>[t.l,t.x,t.y].join()).join('|')+'#'+S.fmt;
function setzen(S){S.vps=[];S.ltabs=[{l:'fensterpos',x:0,y:0}];const lm=listeMass(S);let A=null,f;for(f of FM){A=anordnen(f,lm);if(A)break}
 S.fmt=f;S.hoch=false;const zuGross=!A;if(!A){A=[{k:'L',x:25,y:20},{k:'fen:380',x:25,y:20+lm[1]+10,w:380,h:100}]}
 A.forEach((a,i)=>{if(a.k==='L'){S.ltabs[0].x=Math.round(a.x);S.ltabs[0].y=Math.round(a.y);return}const sc=a.k.startsWith('fen3')?100:50,r=C.renderVP({id:'_fen'+a.k.replace(/\W/g,''),v:a.k,sc});S.vps.push({id:'V'+Date.now().toString(36)+'f'+i,v:a.k,sc,x:Math.round(a.x+r.w/2),y:Math.round(a.y+r.h/2)})});
 S.fenplan=sig(S);return zuGross}
function plan(){if(!fenster().length)return'Im Modell sind noch keine Fenster.';
 let S=C.sheets().find(s=>s.fenplan),neu=!S,gross=false,hand=false;
 if(neu){S=C.newSheet('A2');S.name='Fensterplan';S.inhalt='Fensterplan';S.pk3i=1;Object.assign(S.pk,{unterschr:false,polygon:false,okfb:false,legende:false,aend:true,phasen:false,balken:false,bueroadr:true});/* geht an den Fensterbauer, keine Unterschrift der Bauherrschaft */gross=setzen(S)}
 else if(sig(S)===S.fenplan)gross=setzen(S);// noch nichts von Hand verschoben: Format und Lage dem Modell nachführen
 else hand=true;
 C.M.curSheet=S.id;C.LSEL=null;C.commit();if(C.LPV)C.LPV.fit=false;setView('layout');C.renderProps();C.pbUI&&C.pbUI();
 const n=fenster().length,m=positionen().length;
 return`Fensterplan ${S.nr} ${S.fmt}: ${n} Fenster in ${m} Typen, mit Liste, Ansichten und 3D je Geschoss.`+(nurBestand()?'':C.M.open.some(o=>brauchbar(o)&&o.ph==='b')?' Bestehende Fenster sind nicht drauf, nur die neuen.':'')+(gross?' Es hat nicht alles auf A0 Platz: Geschosse auf ein zweites Blatt ziehen.':hand?' Deine Anordnung bleibt.':' Alles lässt sich verschieben und bleibt mit dem Modell verbunden.')}
/* ================= 5. Fürs Devis: Datei für BAUZENTRO ================= */
// Je Typ eine Position in Stück mit Bild (Christian 21.12.2026). Gegenstück: BAUZENTRO src/lib/cad-fenster.ts (Format 1),
// Ausschreibung Fenster › «Fenster aus CAD». Leere Angaben bleiben leer. Das Bild ist 1:50 bei 300 dpi, die Auflösung steht im PNG.
const DPI=300;
function ansichtSvg(p){const alt=C.scale;C.scale=50;try{const d=p.d,k=C.T(1)*1000/50,B=d.o.w,Hh=d.o.h,sk=d.sk?d.skh:0,l=C.T(8),r=C.T(2),o=C.T(2),u=C.T(7),W=B*k+l+r,zk=Hh-d.rv,Z=Math.max(Hh,zk+sk)*k+o+u,P=(a,z)=>[l+a*k,Z-u-z*k];
 let s=bild(d,P,.35);if(sk)s+=poly([P(d.rl,zk),P(B-d.rr,zk),P(B-d.rr,zk+sk),P(d.rl,zk+sk)],'none',.13,` stroke-dasharray="${C.T(1.5)} ${C.T(.8)}"`);
 const y=C.T(4);s+=massS([l-y,Z-u],[l-y,Z-u-Hh*k],C.fmD(Hh),true)+massS([l,Z-u+C.T(5)],[l+B*k,Z-u+C.T(5)],C.fmD(B));
 const px=q=>Math.max(1,Math.round(q/C.T(1)/25.4*DPI)),w=px(W),h=px(Z);
 return{w,h,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${f1(W)} ${f1(Z)}"><rect width="100%" height="100%" fill="#fff"/>${s}</svg>`}}finally{C.scale=alt}}
const crc=b=>{let c=~0;for(const x of b){c^=x;for(let i=0;i<8;i++)c=c>>>1^(c&1?0xEDB88320:0)}return~c>>>0};
// Auflösung ins PNG (pHYs nach IHDR), damit die Ansicht im Devis im Massstab steht
function mitDpi(b){const c=new Uint8Array(21),v=new DataView(c.buffer),m=Math.round(DPI/.0254);v.setUint32(0,9);c.set([112,72,89,115],4);v.setUint32(8,m);v.setUint32(12,m);c[16]=1;v.setUint32(17,crc(c.subarray(4,17)));
 const o=new Uint8Array(b.length+21);o.set(b.subarray(0,33));o.set(c,33);o.set(b.subarray(33),54);return o}
async function ansichtPngTyp(p){const {w,h,svg}=ansichtSvg(p),im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await im.decode();
 const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);
 const bl=await new Promise(q=>c.toBlob(q,'image/png'));if(!bl)throw new Error('Die Ansicht liess sich nicht zeichnen.');
 const b=mitDpi(new Uint8Array(await bl.arrayBuffer()));let t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode(...b.subarray(i,i+8192));return'data:image/png;base64,'+btoa(t)}
async function devisDaten(){const g=C.pkGet(),typen=[];
 for(const p of positionen()){const d=p.d,by=new Map();for(const x of p.L)by.set(x.lv,(by.get(x.lv)||0)+1);
  typen.push({nr:p.nr,typ:artText(d)+(rvText(d)?', '+rvText(d):''),anzahl:p.L.length,breite:r3(d.o.w),hoehe:r3(d.o.h),bruestung:r3(d.sill),material:String(d.mat||''),glas:String(d.glas||''),sonnenschutz:d.sk?skT(d):'',absturz:String(d.o.bsk||''),uw:String(d.o.uw??''),
   geschosse:[...by].map(([lv,anzahl])=>({name:lvN(lv),anzahl})),bild:await ansichtPngTyp(p)})}
 return{format:'bauzentro-fenster',version:1,projekt:{nummer:String(g.projnr||''),name:String(g.projekt||'')},typen}}
async function devis(){if(!fenster().length){C.say('Im Modell sind noch keine Fenster.');return}
 try{const D=await devisDaten(),nr=D.projekt.nummer.replace(/[^\w-]+/g,'_');
  if(await C.dl((nr?nr+'_':'')+'fenster-devis.json',JSON.stringify(D),'application/json'))C.say(`${D.typen.reduce((s,t)=>s+t.anzahl,0)} Fenster in ${D.typen.length} Typen gespeichert. In BAUZENTRO bei der Ausschreibung Fenster (BKP 221) auf «Fenster aus CAD» klicken und die Datei wählen.`)}
 catch(e){C.say('Fenster fürs Devis: '+esc(e&&e.message||e))}}

C.fensterplan={plan:()=>C.say(plan()),positionen,fenster,felder,liste:zeilenListe,devis,devisDaten};
H.commands.unshift(s=>/^(fenster (fürs|ins|für das) devis|fensterdevis)$/.test(s)?(devis(),'Fenster fürs Devis werden gezeichnet …'):null);
if(C.RB)C.RB.extra.push(()=>({tab:'Beschriften',group:'Listen',icon:'<rect x="3" y="4" width="10" height="9"/><path d="M8 4v9M16 6h5M16 10h5M3 17h18M3 20h12"/>',label:'Fenster fürs Devis',title:'Fenster fürs Devis: je Fenstertyp Masse, Nummern, Stückzahl und Ansicht als Datei für BAUZENTRO',run(){devis()}}));
H.commands.unshift(s=>/^(fenster ?plan|fensterplan (erstellen|machen))$/.test(s)?plan():null);
if(C.RB)C.RB.extra.push(()=>({tab:'Beschriften',group:'Listen',icon:'<rect x="3" y="4" width="18" height="16"/><path d="M6 7h5v6H6zM8.5 7v6M14 7h4v6h-4zM6 16h7"/>',label:'Fensterplan',title:'Fensterplan für den Fensterbauer: Liste, Ansicht je Typ und nur die Fenster im 3D, fertig auf einem Planblatt',run(){C.say(plan())},on:()=>{const S=C.viewMode==='layout'&&C.shCur&&C.shCur();return!!(S&&S.fenplan)}}));
