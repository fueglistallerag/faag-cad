// mod:vordach – Glasvordach am Haus und Plan 1:20 (Christian 25.12.2026, Vorlagen Büro «Vordach» und «Vordach Details»): Glas auf Stahlträgern,
// U-Profil an der Wand, Zugstangen nach oben. Bauteil in der Bibliothek (Gartenbau): Länge, Ausladung und Höhe wie eingetippt, Träger verteilen sich.
// Felder: h UK Glas an der Wand ab OK fertig Boden, vt Anzahl Träger (leer = automatisch), vg Gefälle % weg vom Haus (Minus = zum Haus),
// vz Höhe der Zugstange über dem Glas an der Wand (0 = ohne). Glasdicke, Profile und Befestigung bemisst der Metallbauer: im Plan «offen».
const C=window.CAD,H=C.HOOKS,THREE=C.THREE,AU=C.aussen,{Q,R,L,T}=AU.form,ME=0x5a6066,S0='vordach_glas';
const GL=.02,TR=.05,TH=.08,UP=.08,UH=.11;// gezeichnet: Glas 2 cm, Träger 5 × 8, U-Profil 8 × 11 cm (Büroplan), Annahmen bis zur Bemessung
const VG=e=>e.vg!=null?+e.vg:3,VZ=e=>e.vz!=null?+e.vz:.88,VH=e=>+e.h||AU.AU[S0].h[0];
// Trägerachsen: Rand 46 cm, dazwischen höchstens 1.20 m (Büroplan 46 / 1.14 …)
function achsen(w,e){const r=Math.min(.46,w*.2),n=Math.max(2,+(e&&e.vt)||Math.ceil((w-2*r)/1.2-1e-6)+1);return Array.from({length:n},(_,i)=>r+(w-2*r)*i/(n-1))}
const zUK=e=>{const l=C.lvOf(e.lv);return(l?l.z:0)+VH(e)},glasZ=(e,y)=>zUK(e)-y*VG(e)/100;
// schräge Teile in lokalen Koordinaten: 8 Punkte, unten 4, oben 4
function schraeg(e){const [w,d]=C.SYMB.symSize(e),o=[],pl=(A,s,k)=>o.push({v:[...A,...A.map(q=>[q[0],q[1],typeof s==='function'?s(q[1]):q[2]+s])],k}),z=y=>glasZ(e,y);
 pl([[0,UP*.4,z(UP*.4)],[w,UP*.4,z(UP*.4)],[w,d,z(d)],[0,d,z(d)]],GL,'glas');
 for(const x of achsen(w,e)){pl([[x-TR/2,UP,z(UP)-TH],[x+TR/2,UP,z(UP)-TH],[x+TR/2,d-.05,z(d-.05)-TH*.6],[x-TR/2,d-.05,z(d-.05)-TH*.6]],z,'st');
  if(VZ(e)>0){const y1=d-.25,s=.008,zo=zUK(e)+VZ(e);pl([[x-s,.03,zo-s],[x+s,.03,zo-s],[x+s,y1,z(y1)+GL],[x-s,y1,z(y1)+GL]],2*s,'st')}}
 return o}
AU.dazu({[S0]:{g:'Gartenbau',n:'Glasvordach',kw:'vordach glas eingang überdachung hauseingang wetterschutz',w:3,d:1.2,vw:1,vd:1,wand:1,bau:1,dachS:1,h:[2.6,2.1,5],hl:'UK Glas ab Boden',
 dr:(w,d,n,e)=>[R(0,0,w,d,2),R(0,0,w,UP,2),...achsen(w,e).map(x=>L([[x,UP],[x,d]],0,2)),T(w/2,d/2,'Vordach')],
 ko:(w,d,h,t,n,e)=>{const z=e&&e.lv&&C.lvOf(e.lv)?zUK(e):h,o=[Q(0,0,w,UP,z-UH*.7,z+UH*.3,ME,{m:'frame'})];if(e&&VZ(e)>0)for(const x of achsen(w,e))o.push(Q(x-.075,0,x+.075,.02,z+VZ(e)-.075,z+VZ(e)+.075,ME,{m:'frame'}));return o},
 info:'Träger, Zugstangen und Glas (VSG) nach Büroplan gezeichnet, Bemessung durch den Metallbauer. Höhe ab OK fertig Boden des Geschosses.'}});
const alle=()=>(C.M&&C.M.symb||[]).filter(e=>e.s===S0&&e.p&&!e.weg);
// Fassade und Schnitt
H.elevData.push(({E,items,cuts,U,Dp})=>{if(!/^(ansicht|schnitt)$/.test(C.viewMode))return;
 for(const e of alle()){if(e.ab)continue;const X=C.SYMB.symXf(e);for(const K of schraeg(e)){const P=K.v.map(q=>({q:X([q[0],q[1]]),z:q[2]})),D=P.map(p=>Dp(p.q)),a=Math.min(...D),b=Math.max(...D),mk=h=>{const x=h.map(q=>q[0]),z=h.map(q=>q[1]);return{u0:Math.min(...x),u1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)}};
  if(E.cut&&a<0&&b>0){const S=[];for(const [i,j] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]])if((D[i]<0)!==(D[j]<0)){const t=D[i]/(D[i]-D[j]);S.push([U(P[i].q)+(U(P[j].q)-U(P[i].q))*t,P[i].z+(P[j].z-P[i].z)*t])}
   if(S.length>2){const h=C.sonne.huelle(S);if(h.length>2)cuts.push({poly:h,mat:K.k==='glas'?'glas':'frame',fz:e.id,sym:1,...mk(h)})}continue}
  if(E.cut&&b<=0)continue;const h=C.sonne.huelle(P.map(p=>[U(p.q),p.z]));if(h.length>2)items.push({t:'p',fz:e.id,d:a,pts:h,lw:.13,fill:K.k==='glas'?'#e3eef7':'#fff',...mk(h)})}}});
// 3D
let MA=null;const mat=()=>MA||(MA={st:new THREE.MeshStandardMaterial({color:ME,roughness:.5,metalness:.3,side:THREE.DoubleSide}),glas:new THREE.MeshStandardMaterial({color:0xcfe2ee,roughness:.1,transparent:true,opacity:.35,side:THREE.DoubleSide})});
H.build3.push((m3,{li,pick})=>{const by={st:{a:[],ids:[]},glas:{a:[],ids:[]}};for(const e of alle()){const i=C.M.levels.findIndex(l=>l.id===e.lv);if(i<0||C.cutTop&&i>li)continue;const X=C.SYMB.symXf(e);
  for(const K of schraeg(e)){const b=by[K.k],V=K.v.map(q=>{const p=X([q[0],q[1]]);return C.T3(p[0],p[1],q[2])}),f=(a,c,d)=>{for(const n of [a,c,d])b.a.push(V[n].x,V[n].y,V[n].z);b.ids.push(e.id)};for(const [a,c,d,g] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){f(a,c,d);f(a,d,g)}}}
 for(const k in by){if(!by[k].a.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(by[k].a,3));g.computeVertexNormals();const m=mat()[k],o=new THREE.Mesh(g,m);o.userData.std=m;o.userData.ids=by[k].ids;o.userData.sym2d=1;o.castShadow=k==='st';o.name='vordach';m3.add(o);pick.push(o)}});
// Eigenschaften
const zeile=(t,k,v,p)=>`<div class="row"><label>${t}</label><input data-vd="${k}" value="${v}" placeholder="${p||''}" inputmode="decimal"></div>`;
H.propsAdd.push((e,id)=>{if(!e||!id||e.s!==S0)return'';const [w]=C.SYMB.symSize(e);return'<div data-vdbox>'+zeile('Träger Anzahl','vt',e.vt||'','automatisch '+achsen(w,{}).length)+zeile('Gefälle weg vom Haus %','vg',VG(e))+zeile('Zugstange über Glas cm (0 = ohne)','vz',Math.round(VZ(e)*1000)/10)+'</div>'});
document.addEventListener('change',ev=>{const t=ev.target,k=t.dataset&&t.dataset.vd,e=k&&t.closest('#props')&&C.findAny(C.sel);if(!e||e.s!==S0)return;const s=t.value.trim(),v=parseFloat(s.replace(',','.')),[a,b]=k==='vt'?[2,30]:k==='vg'?[-20,20]:[0,300];
 if(!s)delete e[k];else if(!(v>=a&&v<=b)){C.say(`Zwischen ${a} und ${b}.`);C.renderProps();return}else e[k]=k==='vt'?Math.round(v):k==='vz'?v/100:v;C.commit();C.renderProps()});

/* ================= Plan 1:20 ================= */
const Z=C.z20,DP=C.detailplan,PA=C.planart,{box,kz,cm,zeiger}=PA,{li,po,re,da,tx,m,rot,zt}=Z,kette=DP.kette,mn=Math.min,mx=Math.max;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const planE=()=>alle().filter(e=>!e.ab&&e.ph!=='b'&&C.lvOf(e.lv));
// x nach rechts beim Blick auf das Haus, y zum Haus, 0/0 = Mitte an der Wand
function lage(E){const e=planE().find(q=>q.id===E.el);if(!e)return null;C.joints();const X=C.SYMB.symXf(e),[w,d]=C.SYMB.symSize(e),p0=X([w/2,0]),v=sub(p0,X([w/2,d])),hin=mul(v,1/Math.hypot(...v)),r=[hin[1],-hin[0]],a=-Math.atan2(r[1],r[0]),L=p=>rot(sub(p,p0),a),lv=C.lvOf(e.lv),ach=achsen(w,e).map(x=>L(X([x,0]))[0]).sort((p,q)=>p-q);
 return{E,e,w,d,p0,hin,r,a,L,lv,ach,uk:VH(e),vz:VZ(e),vg:VG(e),z:y=>VH(e)-y*VG(e)/100}}
const P=(X,x,y)=>add(X.p0,add(mul(X.r,x),mul(X.hin,y))),HIN=.75;
// Wand, an der das Vordach hängt (oder in derselben Flucht)
const vorn=(X,w)=>{const I=C.infC.get(w.id)||C.info(w),n=I.d.length-1;if(Math.abs(I.n[0]*X.hin[0]+I.n[1]*X.hin[1])<.99)return false;return Math.min(Math.abs(X.L(C.pt(I,0,I.d[0]))[1]),Math.abs(X.L(C.pt(I,0,I.d[n]))[1]))<.15};
function zAuf(X,greif){const {e,w,d,ach}=X,b=w/2,HB=box(-b-.4,b+.4,-d-.2,HIN);let q=DP.grund({r:{lv:X.lv.id},L:X.L},HB);
 q+=po(re(-b,b,-d,-UP*.4),'#e3eef7',.35,' fill-opacity=".6"')+po(re(-b,b,-UP,0),'#fff',.25);for(const x of ach)q+=po(re(x-TR/2,x+TR/2,-d+.05,-UP),'#fff',.25)+(X.vz>0?li([[x,-d+.25],[x,-.03]],.13)+po(re(x-.075,x+.075,-.02,0),'#fff',.25):'');
 q+=greif(e.id,re(-b,b,-d,0));const y=-d-.2-m(7);q+=kette([0,y],[1,0],[-b,...ach,b])+kette([0,y-m(zt()+5)],[1,0],[-b,b])+kette([b+.4+m(7),0],[0,1],[-d,0]);
 const sx=X.ach[0];for(const [yy,s] of [[HIN,-1],[-d-.2,1]])q+=li([[sx,yy],[sx,yy+s*m(5)]],.5)+tx([sx,yy],'S',3,' font-weight="700"',1.4,s>0?-1.5:4);
 const gx=(ach[ach.length-2]+ach[ach.length-1])/2,sp=X.vg>0?-d*.75:-d*.3,sg=X.vg>0?1:-1;if(X.vg)q+=li([[gx,-d*.3],[gx,-d*.75]],.18)+po([[gx,sp],[gx-m(.8),sp+sg*m(2.5)],[gx+m(.8),sp+sg*m(2.5)]],'#111',.1)+tx([gx,-d*.55],Math.abs(X.vg)+' %',zt(),'',1.5,0);
 return q}
function zSchnitt(X,greif){const {e,d,uk,vz}=X,l=-d-.35,r=HIN,z1=uk+mx(vz,.2)+.45,D=Z.schnittdaten(P(X,X.ach[0],l),P(X,X.ach[0],r)),v=c=>c.poly?{...c,poly:c.poly.map(p=>[p[0]+l,p[1]])}:c.pts?{...c,pts:c.pts.map(p=>[p[0]+l,p[1]])}:{...c,u0:c.u0+l,u1:c.u1+l},HB=box(l,r,-C.FA-.35,z1);
 let q=DP.schnitt({cuts:D.cuts.map(v),items:D.items.filter(i=>i.fz===e.id).map(v)},X.lv.z,HB,.02);q+=li([[l,0],[0,0]],.13,da())+greif(e.id,re(-d,0,mn(uk,X.z(d))-TH,uk+vz+.08));
 q+=kette([l-m(8),0],[0,1],[0,uk,...(vz>0?[uk+vz]:[])])+(vz>0?kette([l-m(14+zt()),0],[0,1],[0,uk+vz]):'')+kette([0,z1+m(6)],[1,0],[-d,0]);
 return q+Z.kote(r+m(9),0,{t:kz(X.lv.z)})+Z.kote(-d*.5,uk-TH-.02,{voll:1,unter:1,t:kz(X.lv.z+X.z(d*.5)-TH)})}
function zAnsicht(X,greif){const {e,w,uk,vz,ach,d}=X,b=w/2,l=-b-.5,r=b+.5,z1=uk+mx(vz,.2)+.45,D=Z.schnittdaten(P(X,l,-d-.3),P(X,r,-d-.3)),v=c=>c.pts?{...c,pts:c.pts.map(p=>[p[0]+l,p[1]])}:{...c,u0:c.u0+l,u1:c.u1+l},HB=box(l,r,-.12,z1);let q='';
 // Türen und Fenster der Wand dahinter, auch im Geschoss darüber
 for(const o of C.M.open){const wa=C.M.walls.find(q=>q.id===o.wall),lv=wa&&C.lvOf(wa.lv);if(!lv||wa.ab||o.ab||!vorn(X,wa))continue;const I=C.infC.get(wa.id)||C.info(wa),x=X.L(C.pt(I,o.t,0))[0],z=lv.z-X.lv.z+(+o.sill||0),p=Z.schneid(re(x-o.w/2,x+o.w/2,z,z+o.h),HB),i=Z.schneid(re(x-o.w/2+.07,x+o.w/2-.07,z+(o.kind==='fenster'?.07:0),z+o.h-.07),HB);if(p.length>2)q+=po(p,'#fff',.18);if(i.length>2)q+=po(i,o.kind==='fenster'?'#e3eef7':'#fff',.13)}
 q+=DP.schnitt({cuts:[],items:D.items.filter(i=>i.fz===e.id).map(v)},X.lv.z,HB,d+.65)+li([[l,0],[r,0]],.35)+greif(e.id,re(-b,b,mn(uk,X.z(d))-TH,uk+vz));
 q+=kette([0,z1+m(6)],[1,0],[-b,...ach,b])+kette([0,z1+m(11+zt())],[1,0],[-b,b])+kette([r+m(7),0],[0,1],[0,uk,...(vz>0?[uk+vz]:[])]);return q+Z.kote(l-m(9),0,{t:kz(X.lv.z)})}
const f2=v=>C.fm(v);
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Vordach nicht mehr im Modell.'];const A=blk('Glasvordach'),N=[];z(A,'gr','Länge × Ausladung',f2(X.w)+' × '+f2(X.d)+' m, '+f2(X.w*X.d)+' m²');z(A,'uk','UK Glas an der Wand',f2(X.uk)+' m ab OK fertig Boden');z(A,'gf','Gefälle',X.vg?Math.abs(X.vg)+' % '+(X.vg>0?'weg vom Haus':'zum Haus'):'ohne');z(A,'tr','Träger',X.ach.length+' Stück'+(X.ach.length>1?', Achsmass '+cm(X.ach[1]-X.ach[0])+' cm':''));z(A,'zs','Zugstangen',X.vz>0?X.ach.length+' Stück, '+cm(X.vz)+' cm über UK Glas':'ohne');
 const B=blk('Ausführung');for(const [k,t] of [['gl','Glas VSG, Dicke'],['pr','Profile Träger, Wand'],['be','Befestigung, Montageplatte'],['da','Dämmung am Anschluss'],['fa','Oberfläche, Farbe'],['en','Entwässerung'],['sl','Schneelast'],['ab','Abdichtung zur Wand']])z(B,k,t,'');
 N.push('Gezeichnet: Glas 2 cm, Träger 5 × 8 cm, U-Profil 8 × 11 cm.','!Bemessung und Profile durch den Metallbauer (SIA 261).','!Masse vor Ort kontrollieren.');return N}
C.planart({t:'o',k:'vo',lage,name:E=>{const L=planE(),i=L.findIndex(q=>q.id===E.el);return'Vordach'+(L.length>1&&i>=0?' '+(i+1):'')},bauteil:X=>({id:X.e.id,lv:X.lv.id}),ansichten:()=>[['G','Dachaufsicht',20],['S','Schnitt S',20],['A','Ansicht',20]],
 zeichne:(X,v,g)=>v==='G'?zAuf(X,g):v==='S'?zSchnitt(X,g):zAnsicht(X,g),L:()=>planE().map(e=>['o',e.id]),n:['Vordachplan','Vordachpläne'],leer:'Kein Glasvordach gezeichnet: Bibliothek › Glasvordach.',angaben,
 b3:X=>{const b=X.w/2;return{lv:X.lv.id,r:null,poly:[[-b-.6,-X.d-.5],[b+.6,-X.d-.5],[b+.6,0],[-b-.6,0]].map(p=>P(X,...p)),az:Math.atan2(-X.hin[1],-X.hin[0])*180/Math.PI+30,z0:X.lv.z,z1:X.lv.z+X.uk+mx(X.vz,.2)+.45,flaechen:[],decken:true,ohne:()=>false}},
 link:['vo','+ Vordach 1:20','Vordachplan 1:20: je Glasvordach Dachaufsicht, Schnitt und Ansicht mit Trägerachsen, Höhen und Ausladung. Nochmals klicken führt ihn nach.',()=>planE().length>0]});
C.vordach={alle,achsen,schraeg,lage};
