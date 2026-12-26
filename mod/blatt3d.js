// mod:blatt3d – 3D-Ausschnitt auf den Detailplänen 1:20 (Christian 25.12.2026: «Wir setzen bei den Detailplänen jeweils noch ein 3D von einem Ausschnitt,
// um dem Kunden helfen bei der Visualisierung»). Ansicht 'b3:<art>.<id>' auf dem Planblatt: der Raum des Blatts aus demselben Modell wie das 3D,
// ohne Decke und ohne die Wände, die dem Betrachter im Weg stehen, mit den Platten und Belägen des Raums. Blick, Grösse und Lage je Ansicht in vp.b3.
// Ein Detailplan meldet sich mit C.blatt3d.an(art,{ort,titel,oeffnen}) an. ort(id) → {lv Geschoss-ID, poly Umriss (Welt), z0,z1 Höhen absolut,
// r Raum (sein Boden), flaechen Wandbeläge, ohne(id) lässt Teile weg (Möbel im Geschoss darüber), mit(id) nimmt Teile mit, deren Mitte ausserhalb liegt (Terrasse um die Attika), boden:false ohne Bodenstreifen, az Blickrichtung in Grad, wenn der Plan eine Schauseite hat}; flaechen: {a,r,d,x0,x1,z0,z1,Z,V,img} wie platten() in mod/nasszelle.js, z ab z0. Unbekannte Farben bleiben neutral.
const C=window.CAD,H=C.HOOKS,T=C.THREE,ART={},$=s=>document.querySelector(s);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],mn=Math.min,mx=Math.max,RAD=Math.PI/180;
const NORM={w:150,h:115,el:36};// mm auf dem Blatt, Blick von oben in Grad
const teile=k=>{const i=k.indexOf('.');return[k.slice(0,i),k.slice(i+1)]};
const ort=k=>{const [a,id]=teile(k);return ART[a]?ART[a].ort(id):null};
const istB3=vp=>!!vp&&String(vp.v).startsWith('b3:');
const st=vp=>({...NORM,...(vp&&vp.b3||{})});

/* ================= 1. Modell des Ausschnitts ================= */
// Schnittflächen: Rückseiten flach in der Farbe des Materials wie im 3D (C.CAPC), leicht vorgezogen, damit die Nachbarschicht nicht durchscheint
const KAP=new Map();function kappe(o){const b=o.userData.std||o.material;if(!o.userData.cap||Array.isArray(b)||b.transparent)return null;let m=KAP.get(b);if(m)return m;let k='';for(const [s,v] of C.capC)if(v===o.userData.cap)k=s.slice(b.uuid.length);
 m=new T.MeshBasicMaterial({color:C.CAPC[k]!==undefined?C.CAPC[k]:C.COL3[k]||0xcccccc,side:T.BackSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-8});KAP.set(b,m);return m}
// Rand: die äussersten Raumkanten samt Wand dahinter (Nischen und Vorwandabsätze zählen nicht), als Halbebenen {n,c} im Umlauf
function randVon(K,P,ax){const L=[];for(const k of K){const c=dot(k.a,k.d);if(P.some(p=>dot(p,k.d)>c+.45))continue;const g=L.find(g=>dot(g.n,k.d)>.995);if(g)g.c=mx(g.c,c+k.t);else L.push({n:k.d,c:c+k.t})}for(const g of L)for(const p of P)g.c=mx(g.c,dot(p,g.n));
 L.sort((a,b)=>Math.atan2(a.n[1],a.n[0])-Math.atan2(b.n[1],b.n[0]));if(L.length>2&&L.every((g,i)=>{const h=L[(i+1)%L.length];return g.n[0]*h.n[1]-g.n[1]*h.n[0]>.2}))return L;
 const ay=[-ax[1],ax[0]];return[ax,ay,mul(ax,-1),mul(ay,-1)].map(n=>({n,c:mx(...P.map(p=>dot(p,n)),...K.filter(k=>dot(k.d,n)>.7).flatMap(k=>[k.a,k.b].map(p=>dot(p,n)+k.t)))}))}
const ecken=B=>B.map((a,i)=>{const b=B[(i+1)%B.length],d=a.n[0]*b.n[1]-a.n[1]*b.n[0];return[(a.c*b.n[1]-b.c*a.n[1])/d,(a.n[0]*b.c-b.n[0]*a.c)/d]});
// Bodenaufbau unter Raum und Wänden als eine Platte, damit unten keine Deckenfelder ausfransen
const BODM=new T.MeshStandardMaterial({color:0xe6e4df,roughness:.9});
function boden3(O,B){const a=[],ids=[];C.prism(a,ids,'',ecken(B).map(p=>p.slice()),O.z0-.12,O.z0-.002);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();const m=new T.Mesh(g,BODM.clone());m.receiveShadow=true;m.userData.k=-1;return m}
let BAU=new Map(),BV=-1,BM=null;
// Kanten des Umrisses mit der Wand dahinter: Richtung nach aussen, Dicke aller Schichten, Wände
function kantenVon(O){const z=C.z20;return z.kanten(z.sauber(O.poly)).map(k=>{const W=new Set();let t=0;for(const f of [.08,.3,.5,.7,.92])for(const s of O.lvs.flatMap(l=>z.stapel(l,add(k.a,mul(k.u,k.L*f)),k.d))){W.add(s[2].id);t=mx(t,s[1])}return{...k,t:mn(.9,t),W}})}
// Das 3D des CAD einmal ohne Auswahlfarben und mit allen Geschossen bauen; die Ansicht «3D» baut sich danach bei Bedarf selbst neu
function mitModell(f){const s=C.sel,h=C.hl,c=C.cutTop;try{C.sel=null;C.hl=new Set();C.cutTop=false;C.build3();return f(C.model3)}finally{C.sel=s;C.hl=h;C.cutTop=c;C.soon3()}}
function bauen(k){if(BV!==C.VER||BM!==C.M){for(const b of BAU.values())if(b)b.weg();BAU=new Map();BV=C.VER;BM=C.M}if(BAU.has(k))return BAU.get(k);C.joints();
 const O=ort(k);if(!O){BAU.set(k,null);return null}O.lvs=C.M.levels.filter(l=>mn(O.z1,l.z+l.h)-mx(O.z0,l.z)>.3||l.id===O.lv).map(l=>l.id);const K=kantenVon(O),lang=K.slice().sort((a,b)=>b.L-a.L)[0],ax=lang.u,G=new T.Group(),teil=[];
 // Rand des Ausschnitts: Raum mit ganzer Wandstärke, unten ein Streifen Bodenaufbau, oben Unterkante Decke
 const B=randVon(K,O.poly,ax),zu=O.z0-.12,zo=O.z1-.03;
 // Wände gehören zur Kante, an der sie am längsten liegen; Öffnungen zu ihrer Wand
 const zuK=new Map();K.forEach((k,i)=>{for(const id of k.W){const v=zuK.get(id);if(v===undefined||K[v].L<k.L)zuK.set(id,i)}});for(const o of C.M.open)if(zuK.has(o.wall))zuK.set(o.id,zuK.get(o.wall));
 const wandart=new Set([...C.M.walls.map(w=>w.id),...C.M.open.map(o=>o.id)]),raeume=new Set(C.M.rooms.map(r=>r.id));
 // Grundfläche je Apparat mit Ausstattung (3 cm Rand)
 const AP=new Map();for(const e of C.M.symb||[]){if(!e.ausst||!e.ausst.length||!e.p)continue;const S=C.SYMB.geoS(e).box,m=C.SYMB.symXf(e),o=m([0,0]),R=[[1,0],[0,1]].map(v=>{const d=sub(m(v),o),l=Math.hypot(...d)||1;return mul(d,1/l)}),U=R.map(r=>{const w=S.map(p=>dot(p,r));return[mn(...w)-.03,mx(...w)+.03]});const w=mul(R[1],-1),kw=K.reduce((b,k,i)=>{if(dot(k.d,w)<.9)return b;const h=Math.abs(dot(sub(k.a,o),k.d));return!b||h<b.h?{h,i}:b},null);AP.set(e.id,{k:kw?kw.i:-1,a:C.ausst.art(e),ok:C.ausst.mass(e).ok||0,in:q=>R.every((r,i)=>{const t=dot(q,r);return t>=U[i][0]&&t<=U[i][1]})})}
 const plB=!!(O.r&&C.auswahl&&C.auswahl.artVon(C.bwd(O.r)[0])==='platten'&&C.auswahl.boden(O.r));
 mitModell(M3=>{M3.updateMatrixWorld(true);const v=new T.Vector3();
  M3.traverse(o=>{const ids=o.userData.ids;if(!o.isMesh||!ids||o.userData.ref||o.userData.mangel)return;const p=o.geometry.attributes.position,nm=o.geometry.attributes.normal,NM=new T.Matrix3().getNormalMatrix(o.matrixWorld),ix=o.geometry.index,uv=o.geometry.attributes.uv,n=ids.length,PT=new Float32Array(n*9),SM=new Map();if((ix?ix.count:p.count)<n*3)return;
   for(let i=0;i<n;i++){let x=0,y=0;for(let j=0;j<3;j++){const q=ix?ix.getX(i*3+j):i*3+j;v.fromBufferAttribute(p,q).applyMatrix4(o.matrixWorld);PT.set([v.x,v.y,v.z],i*9+j*3);x+=v.x;y-=v.z}const id=ids[i];if(id&&!wandart.has(id)&&!raeume.has(id)){const s=SM.get(id)||[0,0,0];s[0]+=x;s[1]+=y;s[2]+=3;SM.set(id,s)}}
   const ok=new Map();for(const [id,s] of SM)ok.set(id,!!(O.mit&&O.mit(id))||C.inPoly([s[0]/s[2],s[1]/s[2]],O.poly));
   const E=new Map();for(let i=0;i<n;i++){const id=ids[i];let g=-1;if(!id){if(!O.decken||id!=='')continue}/* Geschossdecken nur, wo der Plan durch mehrere Geschosse geht (Lift, Vordach) */else{if(wandart.has(id)){if(!zuK.has(id))continue;g=zuK.get(id)}else if(raeume.has(id)){if(!O.r||id!==O.r.id)continue}else if(!ok.get(id)||O.ohne&&O.ohne(id))continue}
    const a=i*9,ys=[PT[a+1],PT[a+4],PT[a+7]];if(mn(...ys)>=zo-.004||mx(...ys)<=zu+.001)continue;
    const Q=[0,3,6].map(j=>[PT[a+j],-PT[a+j+2]]);if(B.some(b=>Q.every(q=>dot(q,b.n)>b.c+.003)))continue;
    // Halter an einer anderen Wand als ihr Apparat gehen mit dieser Wand weg
    // Dusche bodeneben auf Plattenboden: die Platten laufen durch, nur Rinne und Glas bleiben
    if(plB&&AP.has(id)&&AP.get(id).a==='du'&&mx(...ys)<O.z0+.05&&Math.abs((Q[1][0]-Q[0][0])*(Q[2][1]-Q[0][1])-(Q[2][0]-Q[0][0])*(Q[1][1]-Q[0][1]))>.1)continue;
    if(AP.has(id)){const b=AP.get(id),z=mn(...ys)-O.z0,an=(k,d)=>Q.every(q=>{const s=sub(q,k.a),h=dot(s,k.d),t=dot(s,k.u);return h>-d&&h<.03&&t>-.02&&t<k.L+.02});if((b.a==='du'||b.a==='wa')&&z>1.5&&z<1.95&&!o.material.transparent)g=K.findIndex((k,i)=>i!==b.k&&an(k,.15));if(g<0&&Q.every(q=>!b.in(q))){g=K.findIndex(k=>an(k,.2));if(g<0&&b.a==='wc')g=b.k}
     if(g<0&&b.k>=0&&(b.a==='du'?z>.1&&!o.material.transparent:z>b.ok+(b.a==='lv'?.2:.07)&&Q.every(q=>Math.abs(dot(sub(q,K[b.k].a),K[b.k].d))<.3)))g=b.k}
    const e=E.get(g)||E.set(g,{p:[],u:[],n:[]}).get(g);for(let j=0;j<9;j++)e.p.push(PT[a+j]);for(let j=0;j<3;j++){const q=ix?ix.getX(i*3+j):i*3+j;if(uv)e.u.push(uv.getX(q),uv.getY(q));if(nm){v.fromBufferAttribute(nm,q).applyMatrix3(NM).normalize();e.n.push(v.x,v.y,v.z)}}}
   for(const [g,e] of E){const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(e.p,3));if(e.n.length)q.setAttribute('normal',new T.Float32BufferAttribute(e.n,3));else q.computeVertexNormals();if(e.u.length)q.setAttribute('uv',new T.Float32BufferAttribute(e.u,2));const m=new T.Mesh(q,o.userData.std||o.material);m.castShadow=o.castShadow;m.receiveShadow=true;m.userData.k=g;teil.push(m);G.add(m);const kp=kappe(o);if(kp){const h=new T.Mesh(q,kp);h.userData.k=g;teil.push(h);G.add(h)}}})});
 const eigen=O.boden===false?[]:[boden3(O,B)];for(const m of eigen){teil.push(m);G.add(m)}for(const m of belaege(O,K)){eigen.push(m);teil.push(m);G.add(m)}
 const R={O,K,B,zu,zo,G,teil,ax,ecken:[],weg(){for(const m of teil)m.geometry.dispose();for(const m of eigen){if(m.material.map)m.material.map.dispose();m.material.dispose()}}};
 for(const p of ecken(B))for(const z of [zu,zo])R.ecken.push(new T.Vector3(p[0],z,-p[1]));
 R.eb=[new T.Plane(new T.Vector3(0,-1,0),zo),new T.Plane(new T.Vector3(0,1,0),-zu),...B.map(b=>new T.Plane(new T.Vector3(-b.n[0],0,b.n[1]),b.c+.002))];
 R.az0=O.az===undefined?blickVon(R):((O.az%360)+360)%360/* der Plan kennt seine Schauseite */;BAU.set(k,R);return R}

/* ================= 2. Platten und Beläge ================= */
const PXM=240,FARBE={platten:'#d3d5d2',fuge:'#a3a9a8'};
const leinwand=(w,h)=>{const k=mn(1,2048/mx(w,h)/PXM)*PXM,c=document.createElement('canvas');c.width=mx(2,Math.round(w*k));c.height=mx(2,Math.round(h*k));return[c,c.getContext('2d'),k]};
function stoff(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.45,metalness:0,side:T.DoubleSide})}
function tafel(P,mat,k){const g=new T.BufferGeometry(),[a,b,c,d]=P.map(p=>[p[0],p[2],-p[1]]);g.setAttribute('position',new T.Float32BufferAttribute([a,b,c,a,c,d].flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));g.computeVertexNormals();const m=new T.Mesh(g,mat);m.receiveShadow=true;m.userData.k=k;return m}
const BILD=new Map();function bildVon(u){let b=BILD.get(u);if(!b){b=new Image();b.onload=()=>{BAU=new Map();for(const x of C.sheets().flatMap(S=>S.vps))if(istB3(x))FOTO.delete(x.id);plane()};b.src=u;BILD.set(u,b)}return b.complete&&b.naturalWidth?b:null}
function belaege(O,K){const L=[];
 // Wand: Fugenbild 4 mm vor der Wand, Öffnungen ausgespart
 for(const t of O.flaechen||[]){const i=K.findIndex(k=>dot(k.d,t.d)>.99&&Math.abs(dot(sub(t.a,k.a),k.d))<.03);if(i<0)continue;const w=t.x1-t.x0,h=t.z1-t.z0,[c,g,s]=leinwand(w,h),Y=z=>c.height-(z-t.z0)*s,X=x=>(x-t.x0)*s;
  g.fillStyle=t.putz?'#f3f2ee':t.sok?'#bfc2be':FARBE.platten;g.fillRect(0,0,c.width,c.height);const b=t.img&&bildVon(t.img.u);
  if(b){const k=mx(c.width/b.naturalWidth,c.height/b.naturalHeight);g.drawImage(b,(c.width-b.naturalWidth*k)/2,(c.height-b.naturalHeight*k)/2,b.naturalWidth*k,b.naturalHeight*k)}
  else{g.strokeStyle=FARBE.fuge;g.lineWidth=mx(1,.004*s);g.beginPath();for(const z of t.Z||[]){g.moveTo(0,Y(z));g.lineTo(c.width,Y(z))}for(const [x,a,e] of t.V||[]){g.moveTo(X(x),Y(a));g.lineTo(X(x),Y(e))}g.stroke()}
  const NI=C.nische?C.nische.anKante(O.lv,K[i]):[];// mod:nische Rücksprung nur auf der Seite des Raums
  for(const o of C.M.open.filter(o=>o.art!=='nische').concat(NI.map(n=>n.R))){if(!K[i].W.has(o.wall))continue;const q=C.M.walls.find(x=>x.id===o.wall),I=C.infC.get(q.id)||C.info(q),lv=C.lvOf(q.lv),U=[-1,1].map(e=>dot(sub(C.pt(I,o.t+e*o.w/2,I.d[0]),t.a),t.r)).sort((a,b)=>a-b),z=lv.z-O.z0+(o.sill||0);g.clearRect(X(U[0]),Y(z+o.h),(U[1]-U[0])*s,o.h*s)}
  const P=(x,z)=>[...sub(add(t.a,mul(t.r,x)),mul(t.d,.004+(t.putz?-.002:t.sok?.01:t.f?.002:0))),O.z0+z];L.push(tafel([P(t.x0,t.z0),P(t.x1,t.z0),P(t.x1,t.z1),P(t.x0,t.z1)],stoff(c),i));if(t.putz)L[L.length-1].userData.putz=1}
 // Nischen: Rückwand und Leibungen
 if(C.nische)K.forEach((k,i)=>{for(const {R,I} of C.nische.anKante(O.lv,k)){const f=C.nische.vorn(I,R.seite),q=C.nische.rein(I,R.seite),a=R.t-R.w/2+.003,b=R.t+R.w/2-.003,h=q*(R.tief-.003),z0=O.z0+R.sill+.003,z1=z0+R.h-.006,P=(s,d,z)=>[...C.pt(I,s,f+d),z],m=()=>new T.MeshStandardMaterial({color:R.kast?0xeeeeec:0xc9ccc9,roughness:.45,side:T.DoubleSide});
  for(const E of [[P(a,h,z0),P(b,h,z0),P(b,h,z1),P(a,h,z1)],[P(a,0,z0),P(a,h,z0),P(a,h,z1),P(a,0,z1)],[P(b,0,z0),P(b,h,z0),P(b,h,z1),P(b,0,z1)],[P(a,0,z0),P(b,0,z0),P(b,h,z0),P(a,h,z0)],[P(a,0,z1),P(b,0,z1),P(b,h,z1),P(a,h,z1)]])L.push(tafel(E,m(),i))}});
 // Boden: Einteilung aus dem Auswahlschein, sonst bleibt der Boden wie im 3D
 const F=O.r&&C.auswahl&&C.auswahl.boden(O.r);if(F){const Q=O.r.poly,x0=mn(...Q.map(p=>p[0])),x1=mx(...Q.map(p=>p[0])),y0=mn(...Q.map(p=>p[1])),y1=mx(...Q.map(p=>p[1])),[c,g,s]=leinwand(x1-x0,y1-y0),q=p=>[(p[0]-x0)*s,c.height-(p[1]-y0)*s],art=C.auswahl.artVon(C.bwd(O.r)[0]),holz=art==='parkett'||art==='laminat';
  g.beginPath();Q.forEach((p,i)=>g[i?'lineTo':'moveTo'](...q(p)));g.closePath();g.fillStyle=holz?'#d9bd93':FARBE.platten;g.fill();g.clip();g.strokeStyle=holz?'#a98b60':FARBE.fuge;g.lineWidth=mx(1,.003*s);g.beginPath();for(const [a,b] of F.S){g.moveTo(...q(a));g.lineTo(...q(b))}g.stroke();const z=O.z0+.014;L.push(tafel([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],stoff(c),-1))}
 return L}

/* ================= 3. Blick und Bild ================= */
const vonNach=az=>[Math.cos(az*RAD),Math.sin(az*RAD)];// Richtung vom Raum zum Betrachter im Grundriss
// Vorgabe: schräg in die Ecke, an deren Wänden am meisten Apparate und Platten sind
function blickVon(R){let best=null;const S=(C.M.symb||[]).filter(e=>e.p&&!e.ab&&R.O.lvs.includes(e.lv)&&C.inPoly(e.p,R.O.poly)&&C.SYMB.SYM[e.s]&&!C.SYMB.SYM[e.s].el),W=S.map(e=>{const m=C.SYMB.symXf(e);const d=sub(m([0,0]),m([0,1]));return mul(d,1/(Math.hypot(...d)||1))}),a0=Math.atan2(R.ax[1],R.ax[0])/RAD;
 for(const w of [35,55,125,145,215,235,305,325]){const n=vonNach(a0+w);let p=0;for(const d of W)p-=Math.sign(dot(d,n))*(1+Math.abs(dot(d,n)));for(const k of R.K)if(dot(k.d,n)<-.15)p+=.12*k.L;for(const o of C.M.open){const k=R.K.find(k=>k.W.has(o.wall));if(k&&dot(k.d,n)>.15)p+=.1}if(!best||p>best.p+1e-6)best={p,a:a0+w}}return((best.a%360)+360)%360}
let SZ=null;function szene(){if(SZ)return SZ;const s=new T.Scene(),h=new T.HemisphereLight(0xffffff,0xc4bfb5,.85),l=new T.DirectionalLight(0xfff6ea,2.1),k=new T.PerspectiveCamera(28,1,.1,200);s.background=new T.Color(0xffffff);s.environmentIntensity=.5;l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.0005;l.shadow.normalBias=.01;l.shadow.radius=6;s.add(h,l,l.target);return SZ={s,l,k}}
function kamera(R,q,cam,asp){const n=vonNach(q.az===undefined?R.az0:q.az),el=mn(88,mx(4,q.el))*RAD,d=new T.Vector3(n[0]*Math.cos(el),Math.sin(el),-n[1]*Math.cos(el)),m=R.ecken.reduce((s,p)=>s.add(p),new T.Vector3()).multiplyScalar(1/R.ecken.length),tv=Math.tan(cam.fov*RAD/2)*.97,th=tv*asp;cam.aspect=asp;cam.updateProjectionMatrix();
 const x=new T.Vector3(0,1,0).cross(d).normalize(),y=d.clone().cross(x);let D=5;// so nah, dass alle Ecken knapp ins Bild passen, und in die Mitte gerückt
 for(let i=0;i<12;i++){D=mx(...R.ecken.map(p=>{const v=p.clone().sub(m);return v.dot(d)+mx(Math.abs(v.dot(x))/th,Math.abs(v.dot(y))/tv)}));const X=[],Y=[];for(const p of R.ecken){const v=p.clone().sub(m),t=D-v.dot(d);X.push(v.dot(x)/t);Y.push(v.dot(y)/t)}m.addScaledVector(x,(mn(...X)+mx(...X))/2*D*.8).addScaledVector(y,(mn(...Y)+mx(...Y))/2*D*.8)}
 cam.position.copy(m).addScaledVector(d,D);cam.up.set(0,1,0);cam.lookAt(m);cam.updateMatrixWorld();return{n,m,x}}
function foto(R,q,W,Hh){const {s,l,k}=szene(),rd=C.renderer,pr=rd.getPixelRatio(),alt=[rd.clippingPlanes,rd.shadowMap.autoUpdate,rd.toneMappingExposure],{n,m,x}=kamera(R,q,k,W/Hh);
 for(const o of R.teil){const e=R.K[o.userData.k];o.visible=!e||dot(e.d,n)<=.12}// Wände zum Betrachter hin weg
 const li=new T.Vector3(n[0],0,-n[1]).multiplyScalar(2.2).addScaledVector(x,-2.6);l.target.position.copy(m);l.position.copy(m).add(li).add(new T.Vector3(0,6,0));Object.assign(l.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:20});l.shadow.camera.updateProjectionMatrix();
 s.environment=C.scene.environment;s.add(R.G);const c=document.createElement('canvas');c.width=W;c.height=Hh;
 try{rd.clippingPlanes=R.eb;rd.toneMappingExposure=.95;rd.setPixelRatio(1);rd.setSize(W,Hh,false);rd.shadowMap.needsUpdate=true;rd.render(s,k);c.getContext('2d').drawImage(rd.domElement,0,0)}
 finally{s.remove(R.G);rd.clippingPlanes=alt[0];rd.shadowMap.autoUpdate=alt[1];rd.toneMappingExposure=alt[2];rd.shadowMap.needsUpdate=true;rd.setPixelRatio(pr);C.size3();C.wake3&&C.wake3()}
 return c.toDataURL('image/jpeg',.93)}

/* ================= 4. Bild je Ansicht: am Bildschirm in der Pause nachgeführt, zum Drucken sofort und scharf ================= */
const FOTO=new Map(),DPM={zug:3,bild:7,druck:12};let UHR=0;// Bildpunkte je mm: beim Drehen, am Bildschirm, im Druck (300 dpi)
const sig=vp=>{const q=st(vp);return[C.VER,q.az,q.el,q.w,q.h].join('|')};
function machen(vp,g){const R=bauen(vp.v.slice(3)),q=st(vp),f={sig:sig(vp),M:C.M,g,u:R?foto(R,q,Math.round(q.w*DPM[g]),Math.round(q.h*DPM[g])):''};FOTO.set(vp.id,f);C.VC.delete(vp.id);return f}
const gut=(vp,g)=>{const f=FOTO.get(vp.id);return!!f&&f.M===C.M&&f.sig===sig(vp)&&DPM[f.g]>=DPM[g]};
function zeigen(vp){const f=FOTO.get(vp.id);for(const i of document.querySelectorAll('#svg image[data-b3]'))if(i.dataset.b3===vp.id)i.setAttribute('href',f.u);for(const t of document.querySelectorAll('#svg [data-b3l]'))if(t.dataset.b3l===vp.id)t.remove()}
function plane(ms=260){clearTimeout(UHR);UHR=setTimeout(()=>{if(DR)return plane();const S=C.shCur();if(!S||!C.svg.querySelector('image[data-b3]'))return;const v=S.vps.find(v=>istB3(v)&&!gut(v,'bild'));if(!v)return;try{machen(v,'bild');zeigen(v)}catch(e){console.error('3D-Ausschnitt',e);return}plane(30)},ms)}
let AN=null;
H.vpx.push({k:'b3',sc:20,ohneMst:true,list:()=>Object.entries(ART).flatMap(([a,A])=>A.list?A.list().map(([id,n])=>['b3:'+a+'.'+id,n+': 3D']):[]),title:()=>'3D-Ausschnitt',setup(a,vp){AN={a,vp};C.viewMode='b3';C.pv.cx=0;C.pv.cy=0}});
H.view.unshift(vm=>{if(vm!=='b3')return false;if(!AN){C.svg.innerHTML='';return true}const {vp}=AN,q=st(vp),w=C.LK*q.w,h=C.LK*q.h,x=C.svg.clientWidth/2-w/2,y=C.svg.clientHeight/2-h/2,f=FOTO.get(vp.id),da=!!ort(vp.v.slice(3));if(da&&!gut(vp,'bild'))plane();
 C.svg.innerHTML=`<rect width="1" height="1" fill="none"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>`+(da?`<image data-b3="${vp.id}" href="${f&&f.u||''}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`+(f&&f.u?'':`<text data-b3l="${vp.id}" x="${x+w/2}" y="${y+h/2}" text-anchor="middle" font-size="12" font-family="${C.FONT}" fill="#888">3D wird gezeichnet …</text>`):`<text x="${x+w/2}" y="${y+h/2}" text-anchor="middle" font-size="14" font-family="${C.FONT}" fill="#c00">Raum nicht mehr im Modell</text>`);return true});
{const VX=C.VX,o0=VX.vpOut;VX.vpOut=()=>{AN=null;if(o0)o0()}}
H.druck.push(S=>{for(const v of S.vps)if(istB3(v)&&ort(v.v.slice(3))&&!gut(v,'druck'))machen(v,'druck')});
H.views.b3={sc:20,title:()=>'3D-Ausschnitt',hdr:()=>'3D-Ausschnitt',open(a){const [k,id]=teile(a);if(ART[k]&&ART[k].oeffnen)ART[k].oeffnen(id)},prep(){},render(){}};

/* ================= 5. Auf dem Blatt: drehen, Grösse ziehen; verschieben wie jede Ansicht ================= */
const gew=()=>{const S=C.viewMode==='layout'&&C.shCur(),v=S&&typeof C.LSEL==='number'&&S.vps[C.LSEL];return istB3(v)?v:null};
H.paper.push((S,exp)=>{const v=!exp&&gew();if(!v||!S.vps.includes(v))return'';const q=st(v),x=v.x,y=v.y+q.h/2-9,k=(a,b,c)=>`<rect data-b3g="${a}" x="${v.x+b*q.w/2-2}" y="${v.y+c*q.h/2-2}" width="4" height="4" fill="#fff" stroke="#0a84ff" stroke-width=".6" style="cursor:${b*c>0?'nwse':'nesw'}-resize"/>`;
 return`<g><g data-b3g="dreh" style="cursor:grab"><title>Ziehen dreht den Blick: links und rechts um den Raum, auf und ab von oben oder von der Seite</title><rect x="${x-17}" y="${y-5}" width="34" height="10" rx="5" fill="#fff" fill-opacity=".94" stroke="#0a84ff" stroke-width=".5"/><path d="M${x-12.5} ${y}m-2.4 -.9a2.6 2.6 0 1 1 .5 2.6M${x-15.4} ${y-2.6}l.4 2 2 -.5" fill="none" stroke="#0a84ff" stroke-width=".6"/><text x="${x+3}" y="${y+1.3}" text-anchor="middle" font-size="3.6" font-family="${C.FONT}" fill="#0a4f9e">Blick drehen</text></g>${k('e',-1,-1)+k('e',1,-1)+k('e',-1,1)+k('e',1,1)}</g>`});
let DR=null;const stopp=e=>{e.preventDefault();e.stopImmediatePropagation()};
window.addEventListener('pointerdown',e=>{if(e.button!==0||C.viewMode!=='layout')return;const g=e.target.closest&&e.target.closest('#svg [data-b3g]'),v=g&&gew();if(!v)return;stopp(e);const R=bauen(v.v.slice(3)),q=st(v);if(q.az===undefined)q.az=R?R.az0:0;DR={v,q,art:g.dataset.b3g,x:e.clientX,y:e.clientY,bew:false}},true);
window.addEventListener('pointermove',e=>{if(!DR)return;stopp(e);const dx=e.clientX-DR.x,dy=e.clientY-DR.y,{v,q}=DR;if(!DR.bew&&Math.hypot(dx,dy)<3)return;DR.bew=true;
 if(DR.art==='dreh')v.b3={...q,az:Math.round((((q.az-dx*.5)%360)+360)%360),el:Math.round(mn(88,mx(5,q.el+dy*.35)))};
 else{const m=C.lmm(e),w=mn(600,mx(50,Math.round(Math.abs(m[0]-v.x)*2/5)*5));v.b3={...q,w,h:e.shiftKey?mx(40,Math.round(Math.abs(m[1]-v.y)*2/5)*5):Math.round(w*q.h/q.w)}}
 if(DR.rf)return;DR.rf=requestAnimationFrame(()=>{if(!DR)return;DR.rf=0;if(DR.art==='dreh'){try{machen(v,'zug');zeigen(v)}catch(x){console.error('3D-Ausschnitt',x)}}else{C.VC.delete(v.id);C.renderPlan()}})},true);
window.addEventListener('pointerup',e=>{if(!DR)return;stopp(e);const d=DR;DR=null;if(d.bew){C.commit();C.renderProps()}},true);
{const U0=C.VX.vpUI;C.VX.vpUI=vp=>{if(!istB3(vp))return U0?U0(vp):'';const q=st(vp),R=bauen(vp.v.slice(3)),z=(k,v,a,b)=>`<input type="number" class="n" data-b3f="${k}" value="${Math.round(v)}" min="${a}" max="${b}">`;return C.row('Blickrichtung °',z('az',q.az===undefined?R?R.az0:0:q.az,0,360))+C.row('Von oben °',z('el',q.el,5,88))+C.row('Breite mm',z('w',q.w,50,600))+C.row('Höhe mm',z('h',q.h,40,500))+(vp.b3&&vp.b3.az!==undefined?'<div class="btns"><button class="ib" data-b3zur="1">Blick zurücksetzen</button></div>':'')+'<p class="sub">Auf dem Blatt dreht «Blick drehen», die Ecken ändern die Grösse. Das Bild folgt jeder Änderung am Modell. Farben sind neutral, solange kein Produkt eingetragen ist.</p>'}}
$('#props').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.b3f,v=k&&gew();if(!v||!isFinite(+e.target.value)||e.target.value==='')return;const G={az:[0,360],el:[5,88],w:[50,600],h:[40,500]}[k];v.b3={...(v.b3||{}),[k]:mn(G[1],mx(G[0],+e.target.value))};C.commit();C.renderProps()});
$('#props').addEventListener('click',e=>{const v=e.target.dataset&&e.target.dataset.b3zur&&gew();if(!v)return;delete v.b3.az;delete v.b3.el;C.commit();C.renderProps()});

// neu(art,id): Ansicht für ein Blatt; mass: Platzbedarf in mm
C.blatt3d={art:k=>ART[k],an(k,a){ART[k]=a},neu:(k,id)=>'b3:'+k+'.'+id,mass:vp=>{const q=st(vp);return[q.w,q.h]},bauen,machen,istB3,foto:id=>FOTO.get(id)};
