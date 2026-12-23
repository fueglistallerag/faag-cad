// mod:studie – Machbarkeitsstudie im Lageplan-3D (Christian 18.12.2026).
// Baukörper (Studienvolumen) als ein Element: Rechteck × Höhe, Dach flach/Sattel/Pult. Anlegen per Befehl/Prompt
// («Volumen 12 x 9 m, 3 Geschosse, Satteldach») oder Gelände › Studie › Volumen. Griffe direkt im 3D: Kugel/Körper =
// verschieben, Ring = drehen, Pfeil oben = Höhe, Pfeile an den Seiten = Kanten; Fang 10 cm / 1°, Mass beim Ziehen.
// Live: Grenzabstände (BNO Aargau, Grenztypen aus der Situation) als Fläche auf dem Terrain (rot = verletzt) und Kennzahlen
// AZ/ÜZ/Höhen/Grenzabstand im Kopf der 3D-Ansicht, Meldungen in der Prüfung. «In Geschosse umwandeln» → Geschosse + Aussenwände.
// Nachbargebäude der Situation (AV-DXF) als Klötze, Höhe anklicken und eintippen.
// Visualisierung per Prompt «Wie soll es aussehen?» im Feld Visualisierung/Foto (mod/render.js, Haken rdpExtra):
// Fassade, Farbe, Tageslicht, Jahreszeit über claude.use('sample') oder Schlüsselwörter; Bild aus genau der Blickrichtung.
import {BNO as PB} from './pruefung.js';
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const f2=v=>(Math.round(v*100)/100).toFixed(2),r1=v=>Math.round(v*10)/10;
const RT=(p,deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const segD=(p,a,b)=>{const v=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),v)/(dot(v,v)||1e-9)));return len(sub(p,add(a,mul(v,t))))};
const inP=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const cross=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const on3=()=>C.viewMode==='d3'||C.viewMode==='beide';
const setView=v=>(C.setView||window.__cad.setView)(v);

/* ---------- Daten ---------- */
const ST=()=>{if(!Array.isArray(C.M.studie))C.M.studie=[];return C.M.studie};
let SEL=null;
const cur=()=>ST().find(s=>s.id===SEL)||null;
const GEL=()=>C.GEL?C.GEL.G():null;
const parz=()=>{const g=GEL();return g&&g.parz.length>2?g.parz:null};
const gesch=s=>Math.max(1,Math.round(s.h/(s.gh||3)));
const rise=s=>s.dach==='sattel'?Math.min(s.b,s.t)/2*Math.tan((s.dn||30)*Math.PI/180):s.dach==='pult'?Math.min(s.b,s.t)*Math.tan((s.dn||10)*Math.PI/180):0;
const ecken=s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>add(s.c,RT([u*s.b/2,v*s.t/2],s.rot||0)));
// Terrain (Situation): sichtbares Terrain relativ zu ±0.00, sonst die Bodenscheibe
function terrK(){const g=GEL();if(!g)return null;const h=k=>(g.tp[k]||[]).length>0;return h('neu')?'neu':h('gew')?'gew':h('urs')?'urs':null}
function zT(p){const k=terrK();if(k&&C.GEL.hAt){const z=C.GEL.hAt(k,p);if(z!=null)return z-GEL().ref}return C.ground?C.ground.position.y:-0.3}
const zMass=p=>C.GEL&&C.GEL.tMass?C.GEL.tMass(p):-0.22;
// BNO-Regeln: Gemeinde/Zone der Prüfung (Grundlagen), Grenztypen und Strassenabstand aus der Situation
function regeln(){const p=Object.assign({gem:'berikon',zone:'W2'},C.M.pruef||{}),g=PB[p.gem],z=g&&g.zonen[p.zone];return{z:z||{},zn:g?g.gemeinde+' '+p.zone:'ohne Zone',q:(g&&g.par)||'BNO'}}
function req(j){const g=GEL(),e=(g&&g.edges[j])||{},R=regeln().z,b=(g&&g.bno)||{};if(e.t==='s')return +b.str||4;if(e.gross)return R.ga_gross||+b.gag||8;return R.ga_klein||+b.gak||4}

/* ---------- Analyse: Grenzabstände, Kennzahlen ---------- */
function analyse(s){const P=parz(),E=ecken(s),A=s.b*s.t,R=regeln(),o={A,n:gesch(s),ga:[],strips:[],ok:true};
 const tm=zMass(s.c);o.fh=s.h-tm;o.gh=s.h+rise(s)-tm;
 if(!P)return o;const Ap=Math.abs(area(P));o.Ap=Ap;o.az=A*o.n/Ap;o.uez=A/Ap;
 for(let j=0;j<P.length;j++){const a=P[j],b=P[(j+1)%P.length];let d=Infinity;for(const q of E)d=Math.min(d,segD(q,a,b));for(let i=0;i<4;i++){d=Math.min(d,segD(a,E[i],E[(i+1)%4]));if(cross(a,b,E[i],E[(i+1)%4]))d=0}
  const out=E.some(q=>!inP(q,P));if(out)d=Math.min(d,0);o.ga.push({j,d,req:req(j),ok:d>=req(j)-0.005})}
 // Streifen je Seite (Tiefe = Abstand der nächsten Grenze) und Viertelkreise an den Ecken
 const n=[],dd=[];for(let i=0;i<4;i++){const a=E[i],b=E[(i+1)%4],u=sub(b,a),L=len(u),nn=[u[1]/L,-u[0]/L];n.push(nn);const m=add(mul(add(a,b),.5),mul(nn,.01));let bj=0,bd=Infinity;
  for(let j=0;j<P.length;j++){const x=segD(m,P[j],P[(j+1)%P.length]);if(x<bd){bd=x;bj=j}}dd.push(req(bj))}
 const okPoly=Q=>Q.every(q=>inP(q,P)),noVert=Q=>!P.some(v=>inP(v,Q));
 for(let i=0;i<4;i++){const a=E[i],b=E[(i+1)%4],d=dd[i],poly=[a,b,add(b,mul(n[i],d)),add(a,mul(n[i],d))],smp=[];for(let k=0;k<=8;k++){const q=add(a,mul(sub(b,a),k/8));smp.push(add(q,mul(n[i],d-0.02)),add(q,mul(n[i],.02)))}
  o.strips.push({poly,ok:okPoly(smp)&&noVert(poly)})}
 for(let i=0;i<4;i++){const k=(i+3)%4,c=E[i],r=Math.max(dd[i],dd[k]),a0=Math.atan2(n[k][1],n[k][0]);let a1=Math.atan2(n[i][1],n[i][0]);while(a1<a0)a1+=2*Math.PI;
  const poly=[c];for(let t=0;t<=6;t++){const a=a0+(a1-a0)*t/6;poly.push(add(c,[Math.cos(a)*r,Math.sin(a)*r]))}const smp=poly.slice(1).map(q=>add(c,mul(sub(q,c),(r-0.02)/r)));o.strips.push({poly,ok:okPoly(smp)&&noVert(poly),fan:true})}
 o.min=o.ga.reduce((m,x)=>!m||x.d-x.req<m.d-m.req?x:m,null);o.ok=o.ga.every(x=>x.ok);return o}
function meldungen(s,o){const R=regeln(),z=R.z,out=[],nm='Studie '+s.id;
 if(!parz())out.push(['i',nm+': keine Parzelle – Grenzabstand nicht geprüft (Situation › Parzelle).',null,'IVHB Ziff. 7.1']);
 for(const g of o.ga)if(!g.ok)out.push(['f',`${nm}: Grenzabstand Grenze ${g.j+1} ${f2(Math.max(0,g.d))} m statt ${f2(g.req)} m${g.d<=0?' (über der Grenze)':''}.`,null,R.q+'; IVHB Ziff. 7.1']);
 if(o.az!=null&&z.az!=null&&o.az>z.az+1e-4)out.push(['f',`${nm}: AZ ca. ${o.az.toFixed(2)} über ${z.az} (${R.zn}).`,null,R.q]);
 if(z.vg!=null&&o.n>z.vg)out.push(['f',`${nm}: ${o.n} Vollgeschosse, zulässig ${z.vg} (${R.zn}).`,null,R.q+'; IVHB Ziff. 6.1']);
 const gh=z.gesamthoehe??z.firsthoehe,fh=z.fassadenhoehe??z.gebaeudehoehe;
 if(gh!=null&&o.gh>gh+0.005)out.push(['f',`${nm}: Gesamthöhe ${f2(o.gh)} m über ${f2(gh)} m.`,null,R.q+'; IVHB Ziff. 5.1']);
 if(fh!=null&&o.fh>fh+0.005)out.push(['f',`${nm}: Fassadenhöhe ${f2(o.fh)} m über ${f2(fh)} m.`,null,R.q+'; IVHB Ziff. 5.2']);
 return out}

/* ---------- Anlegen ---------- */
function frei(b,t){const P=parz();if(P){const c=C.labelPt?C.labelPt(P):P.reduce((a,q)=>add(a,mul(q,1/P.length)),[0,0]);return c}
 const e=C.extents(C.M.levels[0].id)||[0,0,0,0];return[r1(e[2]+6+b/2),r1((e[1]+e[3])/2)]}
function parzelleAnnehmen(s){const g=GEL();if(!g||g.parz.length>2)return'';const pts=ecken(s);const e=C.extents(C.M.levels[0].id);if(e&&C.M.walls.length)pts.push([e[0],e[1]],[e[2],e[3]]);
 const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),m=6,x0=r1(Math.min(...xs)-m),x1=r1(Math.max(...xs)+m),y0=r1(Math.min(...ys)-m),y1=r1(Math.max(...ys)+m);
 g.parz=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];g.edges=g.parz.map(()=>({t:'n'}));return' Parzelle angenommen (6 m um Volumen und Bestand) – in der Situation anpassen.'}
function neu(o={}){const b=o.b||12,t=o.t||9,gh=3,h=o.h||(o.n||3)*gh,s={id:'SV'+(ST().reduce((m,x)=>Math.max(m,+String(x.id).slice(2)||0),0)+1),c:o.c||frei(b,t),b,t,rot:0,h,gh,dach:o.dach||'flach',dn:o.dach==='pult'?10:30};
 ST().push(s);const msg=parzelleAnnehmen(s);SEL=s.id;C.commit();zeig3();return`Studienvolumen ${s.id}: ${f2(b)} × ${f2(t)} m, ${gesch(s)} Geschosse (${f2(h)} m), ${s.dach==='flach'?'Flachdach':s.dach==='sattel'?'Satteldach':'Pultdach'}.`+msg+' Im 3D ziehen: Körper = verschieben, Ring = drehen, Pfeile = Höhe und Kanten.'}
function parse(t){const o={};let m=t.match(/(\d+(?:[.,]\d+)?)\s*(?:m\s*)?[x×\/*]\s*(\d+(?:[.,]\d+)?)/);if(m){o.b=+m[1].replace(',','.');o.t=+m[2].replace(',','.')}
 if((m=t.match(/(\d+)\s*(?:geschosse?|g\b|stöcke?|etagen?|vg)/)))o.n=+m[1];if((m=t.match(/(\d+(?:[.,]\d+)?)\s*m\s*(?:hoch|höhe)|höhe\s*(\d+(?:[.,]\d+)?)/)))o.h=+(m[1]||m[2]).replace(',','.');
 if(/sattel/.test(t))o.dach='sattel';else if(/pult/.test(t))o.dach='pult';else if(/flach/.test(t))o.dach='flach';return o}
function zeig3(){if(!on3()){if(C.sketch&&C.sketch.zu3d)C.sketch.zu3d();else setView('d3')}bau();setTimeout(()=>{bau();fit()},150)}// nach dem Kamerawechsel von mod:sketch (zwei Frames)
function fit(){const T=C.THREE,g=GEL(),P=(parz()||[]).concat(...ST().map(ecken),...(g?g.geb.map(b=>b.poly||[]):[]));if(!P.length||!C.cam)return;const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,r=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),12);
 const c=C.T3(cx,cy,2);C.ctl.target.copy(c);C.cam.position.copy(c).add(new T.Vector3(-.45,.75,.85).normalize().multiplyScalar(r*1.25));C.cam.lookAt(c);C.ctl.update()}

/* ---------- In Geschosse umwandeln ---------- */
function umwandeln(s){s=s||cur();if(!s)return'Zuerst ein Studienvolumen wählen.';const M=C.M,n=gesch(s),typ=C.WT.AW36?'AW36':Object.keys(C.WT)[0];let T=.335;try{T=C.tw({type:typ})}catch(e){}
 const lvs=M.levels.slice().sort((a,b)=>a.z-b.z);let i0=lvs.findIndex(l=>Math.abs(l.z)<0.01);if(i0<0)i0=0;
 const c=s.c;// Achse um T/2 nach innen, Aussenkante = Volumen
 const ax=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>add(c,RT([u*(s.b/2-T/2),v*(s.t/2-T/2)],s.rot||0)));const made=[];let nw=0;
 for(let i=0;i<n;i++){let l=lvs[i0+i];if(!l){const top=M.levels.reduce((a,b)=>a.z+a.h>=b.z+b.h?a:b),k=M.levels.length;let id=k===1?'OG':k+'.OG';if(M.levels.some(x=>x.id===id))id='G'+k;l={id,name:k===1?'Obergeschoss':k+'. Obergeschoss',z:top.z+top.h,h:s.gh||top.h};M.levels.push(l);lvs.push(l)}
  for(let k=0;k<4;k++)if(C.addWall(l.id,ax[k],ax[(k+1)%4],typ))nw++;made.push(l.id)}
 M.studie=ST().filter(x=>x!==s);SEL=null;C.commit();bau();
 return`${s.id} umgewandelt: ${n} Geschosse (${made.join(', ')}), ${nw} Aussenwände ${C.WT[typ].kurz||typ}. Innenwände, Fenster und Dach jetzt planen; Rückgängig mit Ctrl+Z.`}

/* ---------- 3D ---------- */
let GRP=null,HND=[],BOD=[],NBM=[];const MATS={};
function mat(k,c,o){if(!MATS[k])MATS[k]=new C.THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85},o||{}));return MATS[k]}
function fassMat(){if(C.viz){try{return C.vizMat('daemm')}catch(e){}}return mat('weiss',0xf4f1ea)}
function roofGeo(s,Hh){const T=C.THREE,b=s.b/2,t=s.t/2,r=rise(s),v=[],tri=(a,c,d)=>v.push(...a,...c,...d),q=(a,c,d,e)=>{tri(a,c,d);tri(a,d,e)};
 if(s.dach==='sattel'){if(s.b>=s.t){const A=[-b,Hh,t],B=[b,Hh,t],Cc=[b,Hh,-t],D=[-b,Hh,-t],R0=[-b,Hh+r,0],R1=[b,Hh+r,0];q(A,B,R1,R0);q(Cc,D,R0,R1);tri(A,R0,D);tri(B,Cc,R1)}
  else{const A=[-b,Hh,t],B=[b,Hh,t],Cc=[b,Hh,-t],D=[-b,Hh,-t],R0=[0,Hh+r,t],R1=[0,Hh+r,-t];q(B,Cc,R1,R0);q(D,A,R0,R1);tri(A,B,R0);tri(Cc,D,R1)}}
 else if(s.dach==='pult'){const A=[-b,Hh,t],B=[b,Hh,t],Cc=[b,Hh+r,-t],D=[-b,Hh+r,-t],Cl=[b,Hh,-t],Dl=[-b,Hh,-t];q(A,B,Cc,D);q(Cl,Dl,D,Cc);tri(A,D,Dl);tri(B,Cl,Cc)}
 else return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g}
// Dreiecke nach oben gerichtet (sonst schwärzt die Umgebungsverdeckung GTAO die Fläche)
function flach(poly,zf,arr){const c=poly[0];for(let i=1;i+1<poly.length;i++){let t=[c,poly[i],poly[i+1]];const u=sub(t[1],t[0]),v=sub(t[2],t[0]);if(u[0]*v[1]-u[1]*v[0]<0)t=[t[0],t[2],t[1]];for(const q of t){const p=C.T3(q[0],q[1],zf(q));arr.push(p.x,p.y,p.z)}}}
function quad(poly,zf,arr){flach(poly,zf,arr)}
function clear(){if(!GRP)return;GRP.traverse(o=>{if(o.geometry)o.geometry.dispose()});GRP.clear();HND=[];BOD=[];NBM=[]}
function bau(){const T=C.THREE;if(!T||!C.scene)return;if(!GRP){GRP=new T.Group();GRP.name='studie'}if(GRP.parent!==C.scene)C.scene.add(GRP);clear();
 const g=GEL(),P=parz(),list=ST();head();if(!list.length&&!(g&&g.geb.length))return;
 const noRc=o=>{o.raycast=()=>{};return o};
 // Parzelle als Band (ohne Terrain zeichnet mod/gelaende keine Grenze im 3D)
 if(P&&list.length){const v=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],u=sub(b,a),L=len(u),n=[-u[1]/L*.09,u[0]/L*.09];quad([add(a,n),add(b,n),sub(b,n),sub(a,n)],q=>zT(q)+.05,v)}
  const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(v,3));ge.computeVertexNormals();GRP.add(noRc(new T.Mesh(ge,new T.MeshBasicMaterial({color:0xb03020,side:T.DoubleSide}))))}
 // Nachbargebäude (Situation, AV-DXF) als Klötze
 if(g)g.geb.forEach((b,i)=>{if(!b.poly||b.poly.length<3||(C.umwelt&&C.umwelt.deckt(b.poly)))return;/* mod:umwelt3d */const sh=new T.Shape(b.poly.map(q=>new T.Vector2(q[0],q[1]))),z0=Math.min(...b.poly.map(zT)),h=+b.h||8;
  const ge=new T.ExtrudeGeometry(sh,{depth:h-z0,bevelEnabled:false});ge.rotateX(-Math.PI/2);ge.translate(0,z0,0);const m=new T.Mesh(ge,mat('nb',0xcfcfcc));m.castShadow=m.receiveShadow=true;m.userData.nb=i;GRP.add(m);NBM.push(m);
  const ln=new T.LineSegments(new T.EdgesGeometry(ge),new T.LineBasicMaterial({color:0x777777}));GRP.add(noRc(ln))});
 for(const s of list){const on=s.id===SEL&&C.tool==='sel',zb=Math.min(...ecken(s).map(zT)),Hh=s.h-zb,sg=new T.Group();sg.position.copy(C.T3(s.c[0],s.c[1],zb));sg.rotation.y=(s.rot||0)*Math.PI/180;GRP.add(sg);
  const fm=fassMat(),box=new T.Mesh(new T.BoxGeometry(s.b,Hh,s.t),fm);box.position.y=Hh/2;box.castShadow=box.receiveShadow=true;box.userData.st={id:s.id,h:'move'};sg.add(box);BOD.push(box);
  const ec=on?0x0a84ff:0x222222;{const el=new T.LineSegments(new T.EdgesGeometry(box.geometry),new T.LineBasicMaterial({color:ec}));el.position.copy(box.position);sg.add(noRc(el))}
  const rg=roofGeo(s,Hh);if(rg){const rm=new T.Mesh(rg,C.viz?C.vizMat('dach'):mat('dach',0xb7aa99,{side:T.DoubleSide}));rm.castShadow=rm.receiveShadow=true;rm.userData.st={id:s.id,h:'move'};sg.add(rm);BOD.push(rm);sg.add(noRc(new T.LineSegments(new T.EdgesGeometry(rg,20),new T.LineBasicMaterial({color:ec}))))}
  // Grenzabstand als Fläche auf dem Terrain
  const o=analyse(s);if(P){const ok=[],bad=[];for(const x of o.strips)flach(x.poly,q=>zT(q)+.04,x.ok?ok:bad);
   for(const [v,c] of [[ok,0x2fb344],[bad,0xe03131]]){if(!v.length)continue;const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(v,3));ge.computeVertexNormals();const m=new T.Mesh(ge,new T.MeshBasicMaterial({color:c,transparent:true,opacity:c===0xe03131?.55:.3,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));m.userData.ga=c===0xe03131?'rot':'gruen';m.renderOrder=2;GRP.add(noRc(m))}}
  if(!on)continue;
  // Griffe (immer sichtbar)
  const hm=(geo,c,ud,pos,rot)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95,side:T.DoubleSide}));m.renderOrder=999;m.position.set(...pos);if(rot)m.rotation.set(...rot);m.userData.st={id:s.id,...ud};sg.add(m);HND.push(m);return m};
  const top=Hh+rise(s);hm(new T.SphereGeometry(.38,20,14),0x0a84ff,{h:'move'},[0,top+.45,0]);
  hm(new T.ConeGeometry(.42,.95,20),0x0a84ff,{h:'h'},[0,top+1.55,0]);
  const eo=.75;[[{h:'e',ax:'b',d:[1,0]},[s.b/2+eo,Hh/2,0],[0,0,-Math.PI/2]],[{h:'e',ax:'b',d:[-1,0]},[-s.b/2-eo,Hh/2,0],[0,0,Math.PI/2]],[{h:'e',ax:'t',d:[0,-1]},[0,Hh/2,s.t/2+eo],[Math.PI/2,0,0]],[{h:'e',ax:'t',d:[0,1]},[0,Hh/2,-s.t/2-eo],[-Math.PI/2,0,0]]]
   .forEach(([ud,pos,rot])=>hm(new T.ConeGeometry(.38,.85,18),0x0a84ff,ud,pos,rot));
  const R=Math.hypot(s.b,s.t)/2+1.4;hm(new T.RingGeometry(R-.25,R+.25,72),0xff9f0a,{h:'rot'},[0,.12,0],[-Math.PI/2,0,0])}}

/* ---------- Kopf der Ansicht: Kennzahlen ---------- */
let HEAD=null;
function head(){const host=$('#three');if(!host)return;if(!HEAD){HEAD=document.createElement('div');HEAD.id='stHead';HEAD.style.cssText='position:absolute;left:50%;transform:translateX(-50%);bottom:12px;z-index:4;background:rgba(255,255,255,.96);border:1px solid #ccd;border-radius:8px;box-shadow:0 3px 12px #0002;padding:5px 10px;font:12px/1.45 system-ui,sans-serif;display:none;width:max-content;max-width:calc(100% - 30px);text-align:center';
  ['pointerdown','wheel','keydown'].forEach(ev=>HEAD.addEventListener(ev,e=>e.stopPropagation()));HEAD.addEventListener('click',e=>{const b=e.target.closest('[data-sta]');if(b)aktion(b.dataset.sta)})}
 if(HEAD.parentNode!==host)host.appendChild(HEAD);const s=cur()||ST()[0];if(!s||!on3()){HEAD.style.display='none';return}
 const o=analyse(s),R=regeln(),z=R.z,red=(v,m,t)=>m!=null&&v>m+1e-4?`<b style="color:#d00">${t}</b>`:t,gh=z.gesamthoehe??z.firsthoehe,fh=z.fassadenhoehe??z.gebaeudehoehe;
 const ga=o.min?(o.min.ok?`${f2(Math.max(0,o.min.d))} m (min. ${f2(o.min.req)})`:`<b style="color:#d00">${f2(Math.max(0,o.min.d))} m statt ${f2(o.min.req)}</b>`):'–';
 HEAD.innerHTML=`<b>Studie ${s.id}</b> · ${R.zn} · ${f2(s.b)} × ${f2(s.t)} m · ${red(o.n,z.vg,o.n+' G')}${z.vg!=null?' (max. '+z.vg+')':''} · AZ ${o.az!=null?red(o.az,z.az,'ca. '+o.az.toFixed(2))+(z.az!=null?' / '+z.az:''):'–'} · ÜZ ${o.uez!=null?o.uez.toFixed(2):'–'} · Fassadenhöhe ${red(o.fh,fh,f2(o.fh)+' m')}${fh!=null?' / '+f2(fh):''} · Gesamthöhe ${red(o.gh,gh,f2(o.gh)+' m')}${gh!=null?' / '+f2(gh):''} · Grenzabstand ${ga}
  <button data-sta="umw" style="margin-left:8px;font:inherit;padding:1px 8px;border:1px solid #0a84ff;background:#0a84ff;color:#fff;border-radius:5px;cursor:pointer" title="Geschosse und Aussenwände aus dem Volumen erzeugen">In Geschosse umwandeln</button>`;HEAD.style.display='block'}
function aktion(a){const s=cur()||ST()[0];if(!s)return;if(a==='umw')C.say(umwandeln(s));if(a==='del'){C.M.studie=ST().filter(x=>x!==s);SEL=null;C.commit();bau();C.say('Studienvolumen gelöscht.')}
 if(a&&a.startsWith('dach:')){s.dach=a.slice(5);s.dn=s.dach==='pult'?10:30;C.commit();bau()}}

/* ---------- Ziehen im 3D ---------- */
const isCv=e=>C.renderer&&e.target===C.renderer.domElement;
function ray(e){const r=C.renderer.domElement.getBoundingClientRect(),v=new C.THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),rc=new C.THREE.Raycaster();rc.setFromCamera(v,C.cam);return rc}
const toM=P=>[P.x,-P.z];// three → Modell (x, y)
function onY(rc,y){const T=C.THREE,P=new T.Vector3();return rc.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),P)?P:null}
function treffer(e){const rc=ray(e);let h=rc.intersectObjects(HND,false)[0];if(h)return h.object.userData.st;const m=rc.intersectObjects(BOD.concat(NBM),false)[0];if(!m)return null;
 const c=rc.intersectObjects(C.pick||[],false)[0];if(c&&c.distance<m.distance-0.05)return null;return m.object.userData.st?{...m.object.userData.st,P:m.point}:{nb:m.object.userData.nb}}
let DR=null,EAT=false,RAF=0,LE=null;const LAB=document.createElement('div');LAB.id='stLab';LAB.style.cssText='position:fixed;z-index:30;pointer-events:none;background:#0a84ff;color:#fff;font:12px system-ui,sans-serif;padding:2px 7px;border-radius:5px;display:none;white-space:nowrap';
function down(e){if(!isCv(e)||!on3()||e.button!==0||e.altKey||C.tool!=='sel'||!GRP)return;const t=treffer(e);
 if(!t){if(SEL){SEL=null;bau();C.renderProps()}return}
 e.stopPropagation();e.preventDefault();EAT=true;
 if(t.nb!=null){const b=GEL().geb[t.nb];C.frage({titel:'Höhe Nachbargebäude',text:'Höhe über ±0.00 in m (geschätzt, z. B. aus swissBUILDINGS3D oder vor Ort)',wert:String(b.h||8),ok:'Übernehmen'}).then(v=>{if(v==null||v===true)return;const x=parseFloat(String(v).replace(',','.'));if(x>0){b.h=x;C.commit();bau();C.say('Nachbargebäude '+f2(x)+' m hoch.')}});return}
 const s=ST().find(x=>x.id===t.id);if(!s)return;const neuSel=SEL!==s.id;SEL=s.id;
 const rc=ray(e),Y=t.h==='h'||t.h==='move'&&t.P?(t.P?t.P.y:0):0;let P0=null,y0=0;
 if(t.h==='h'){const hp=C.T3(s.c[0],s.c[1],0);y0=hmY(rc,hp)}else{P0=onY(rc,t.P?t.P.y:t.h==='rot'?C.T3(0,0,zT(s.c)).y:C.T3(0,0,s.h/2).y);if(t.h==='e'){const z=Math.min(...ecken(s).map(zT));P0=onY(rc,C.T3(0,0,z+(s.h-z)/2).y)}}
 void Y;DR={s,t,P0,y0,o:JSON.parse(JSON.stringify(s)),moved:false,id:e.pointerId,yP:P0?P0.y:0};try{C.renderer.domElement.setPointerCapture(e.pointerId)}catch(_){}
 if(neuSel){bau();C.renderProps()}}
// Höhe: nächster Punkt der Senkrechten durch die Mitte zum Mausstrahl
function hmY(rc,hp){const T=C.THREE,d=new T.Vector3(0,1,0),r=rc.ray,w=new T.Vector3().subVectors(r.origin,hp),b=r.direction.dot(d),dd=r.direction.dot(w),e=d.dot(w),den=1-b*b;if(Math.abs(den)<1e-6)return hp.y;return hp.y+(e-b*dd)/den}
function move(e){if(!DR||e.pointerId!==DR.id)return;e.stopPropagation();LE=e;if(RAF)return;RAF=requestAnimationFrame(()=>{RAF=0;step(LE)})}
function step(e){const {s,t,o}=DR,rc=ray(e);let txt='';
 if(t.h==='h'){const y=hmY(rc,C.T3(s.c[0],s.c[1],0));s.h=Math.max(2.5,r1(o.h+(y-DR.y0)));txt=`Höhe ${f2(s.h)} m · ${gesch(s)} G`}
 else{const P=onY(rc,DR.yP);if(!P||!DR.P0)return;const d=sub(toM(P),toM(DR.P0));
  if(t.h==='move'){s.c=[r1(o.c[0]+d[0]),r1(o.c[1]+d[1])];const a=analyse(s);txt=`Δ ${f2(s.c[0]-o.c[0])} / ${f2(s.c[1]-o.c[1])} m`+(a.min?` · Grenzabstand ${f2(Math.max(0,a.min.d))} m`:'')}
  else if(t.h==='rot'){const a0=Math.atan2(...sub(toM(DR.P0),o.c).reverse()),a1=Math.atan2(...sub(toM(P),o.c).reverse());let dg=Math.round((a1-a0)*180/Math.PI);s.rot=((o.rot||0)+dg+540)%360-180;txt=`Drehung ${s.rot}°`}
  else if(t.h==='e'){const n=RT(t.d,o.rot||0),k=dot(d,n),v=Math.max(3,r1(o[t.ax]+k)),dl=v-o[t.ax];s[t.ax]=v;s.c=add(o.c,mul(n,dl/2));txt=`${t.ax==='b'?'Länge':'Breite'} ${f2(v)} m`}}
 DR.moved=true;bau();LAB.textContent=txt;if(!LAB.parentNode)document.body.appendChild(LAB);LAB.style.left=(e.clientX+16)+'px';LAB.style.top=(e.clientY-26)+'px';LAB.style.display='block'}
function up(e){if(!DR||e.pointerId!==DR.id)return;e.stopPropagation();if(RAF){cancelAnimationFrame(RAF);RAF=0;step(LE||e)}const d=DR;DR=null;LAB.style.display='none';
 if(d.moved){C.commit();bau();const a=analyse(d.s);C.say(LAB.textContent+(a.ok?'':' – Grenzabstand verletzt (rot).'))}else{C.renderProps();C.say(`Studie ${d.s.id} gewählt: Kugel/Körper ziehen = verschieben, Ring = drehen, Pfeil oben = Höhe, seitliche Pfeile = Kanten. Doppelklick auf einen Griff = Wert eintippen.`)}}
function dbl(e){if(!isCv(e)||!on3()||!GRP||C.tool!=='sel')return;const t=treffer(e);if(!t||!t.h||t.nb!=null)return;const s=ST().find(x=>x.id===t.id);if(!s)return;e.stopPropagation();e.preventDefault();
 const K=t.h==='h'?['h','Höhe (Fassade über ±0.00) in m']:t.h==='rot'?['rot','Drehung in Grad']:t.h==='e'?[t.ax,t.ax==='b'?'Länge in m':'Breite in m']:null;if(!K)return;
 C.frage({titel:K[1],wert:String(s[K[0]]||0),ok:'Übernehmen'}).then(v=>{if(v==null||v===true)return;const x=parseFloat(String(v).replace(',','.'));if(!isFinite(x))return;setVal(s,K[0],x)})}
function setVal(s,k,x){if(k==='b'||k==='t'){x=Math.max(3,r1(x))}else if(k==='h')x=Math.max(2.5,r1(x));else if(k==='rot')x=Math.round(x);else if(k==='n'){k='h';x=Math.max(1,Math.round(x))*(s.gh||3)}else if(k==='gh')x=Math.max(2.4,r1(x));else if(k==='dn')x=Math.max(0,Math.min(60,Math.round(x)));
 s[k]=x;C.commit();bau()}
function hover(e){if(DR||!isCv(e)||!on3()||!HND.length||e.buttons)return;const h=ray(e).intersectObjects(HND,false)[0],cv=C.renderer.domElement;const c=h?(h.object.userData.st.h==='rot'?'grab':h.object.userData.st.h==='move'?'move':'ns-resize'):'';if(cv.dataset.stc!==c){cv.dataset.stc=c;cv.style.cursor=c}}
function wire(){if(wire.done||!C.renderer)return;wire.done=1;
 window.addEventListener('pointerdown',down,true);window.addEventListener('pointermove',e=>{move(e);hover(e)},true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);
 window.addEventListener('click',e=>{if(EAT&&isCv(e)){EAT=false;e.stopPropagation()}},true);window.addEventListener('dblclick',dbl,true);
 document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-stk]');if(!t)return;const s=cur();if(!s)return;const x=parseFloat(String(t.value).replace(',','.'));if(isFinite(x))setVal(s,t.dataset.stk,x)});
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#props [data-sta]');if(b)aktion(b.dataset.sta)})}

/* ---------- Eigenschaften (rechts) ---------- */
H.props.push(()=>{const s=cur();if(!s||!on3()||C.sel)return;const inp=(k,v,st)=>`<input data-stk="${k}" type="number" step="${st}" value="${v}">`,R=C.row,o=analyse(s);
 return`<p class="ttl">Studienvolumen ${s.id}</p><p class="sub">Machbarkeitsstudie. Im 3D ziehen: Kugel/Körper = verschieben, Ring = drehen (1°), Pfeil oben = Höhe, seitliche Pfeile = Kanten (10 cm).</p>`+
  R('Länge',inp('b',f2(s.b),.1))+R('Breite',inp('t',f2(s.t),.1))+R('Höhe Fassade',inp('h',f2(s.h),.1))+R('Geschosse',inp('n',gesch(s),1))+R('Geschosshöhe',inp('gh',f2(s.gh||3),.1))+R('Drehung °',inp('rot',s.rot||0,1))+
  R('Dach',['flach','sattel','pult'].map(d=>`<button class="ib${s.dach===d?' on':''}" data-sta="dach:${d}">${d==='flach'?'Flach':d==='sattel'?'Sattel':'Pult'}</button>`).join(' '))+(s.dach!=='flach'?R('Neigung °',inp('dn',s.dn,1)):'')+
  `<p class="sub">Grundfläche ${f2(o.A)} m² · Geschossfläche ca. ${f2(o.A*o.n)} m²${o.Ap?' · Parzelle '+f2(o.Ap)+' m²':''}</p><div class="btns"><button data-sta="umw">In Geschosse umwandeln</button><button data-sta="del">Löschen</button></div>`});

/* ---------- Prüfung, Befehle, Leiste ---------- */
H.checks.push(()=>{const out=[];for(const s of ST())out.push(...meldungen(s,analyse(s)));return out});
H.build3.push(()=>{if(ST().length||(GEL()&&GEL().geb.length))bau()});
H.refresh.push(()=>{wire();if(!on3()){if(HEAD)HEAD.style.display='none';return}if(GRP||ST().length)bau()});
H.keys.push((e,k)=>{if(!SEL||!on3()||C.sel)return false;if(k==='escape'){SEL=null;bau();C.renderProps();return true}
 if(k==='delete'||k==='backspace'){aktion('del');return true}return false});
H.commands.push((s,o)=>{let m;
 if((m=s.match(/^(?:volumen|baukörper|baukoerper|studie(?:nvolumen)?)\b\s*(.*)$/))&&!/^(löschen|umwandeln)/.test(m[1])){if(/^(in geschosse|umwandeln)/.test(m[1]))return umwandeln();return neu(parse(m[1]))}
 if(/^(in geschosse umwandeln|volumen umwandeln|studie umwandeln|umwandeln)$/.test(s))return umwandeln();
 if(/^(studie|volumen) löschen$/.test(s)){if(!cur()&&ST().length)SEL=ST()[ST().length-1].id;if(!cur())return'Kein Studienvolumen.';aktion('del');return'Studienvolumen gelöscht.'}
 if((m=s.match(/^(?:nachbarhöhe|nachbarn|nachbargebäude)\s*(\d+(?:[.,]\d+)?)\s*m?$/))){const g=GEL();if(!g||!g.geb.length)return'Keine Nachbargebäude: in der Situation AV-DXF (Gebäudeflächen) einlesen.';const x=+m[1].replace(',','.');g.geb.forEach(b=>b.h=x);C.commit();bau();return g.geb.length+' Nachbargebäude '+f2(x)+' m hoch (geschätzt).'}
 if((m=(o||s).match(/^(?:aussehen|visualisiere|visualisierung)\s*:?\s+(.+)$/i))){vizPrompt(m[1]);return'Visualisierung: «'+m[1]+'» wird angewendet …'}});
if(C.RB&&C.RB.extra)C.RB.extra.push(()=>({tab:'Gelände',group:'Studie',icon:'<path d="M4 18l8 4 8-4V8l-8-4-8 4z"/><path d="M4 8l8 4 8-4M12 12v10"/>',label:'Volumen',title:'Machbarkeitsstudie: Baukörper im Lageplan-3D mit Grenzabständen und Kennzahlen',run(){
 C.frage({titel:'Volumen (Studie)',text:'Masse, Geschosse, Dach – z. B. «12 x 9 m, 3 Geschosse, Satteldach»',wert:'12 x 9 m, 3 Geschosse, Flachdach',ok:'Anlegen'}).then(v=>{if(v==null||v===true)return;C.say(neu(parse(String(v).toLowerCase())))})}}));

/* ---------- Visualisierung per Prompt ---------- */
const LOOKDEF={fassade:null,farbe:null,tz:null,jz:null,himmel:null};
const look=()=>{const r=C.M.render||(C.M.render={});if(!r.look)r.look={...LOOKDEF};return r.look};
const FARBEN={rot:'#b5442f',ziegelrot:'#a8432c',gelb:'#e2c26a',ocker:'#c99a4a',grau:'#9a9a96',hellgrau:'#c8c7c2',anthrazit:'#3c3f42',schwarz:'#2b2b2b',blau:'#6f8fb3',grün:'#7d9a6a',beige:'#d9c9a8',sand:'#d9c9a8',braun:'#7a5536',weiss:'#f4f2ee'};
function woerter(t){t=t.toLowerCase();const o={};
 o.fassade=/klinker|sichtbackstein|backstein|ziegelfassade/.test(t)?'klinker':/holz|lärche|schindel|täfer/.test(t)?'holz':/beton/.test(t)?'beton':/putz|verputz|weiss|gestrichen/.test(t)?'putz':null;
 for(const k of Object.keys(FARBEN).sort((a,b)=>b.length-a.length))if(new RegExp(k.slice(0,-1)).test(t)){o.farbe=FARBEN[k];break}
 o.tz=/abend|sonnenunter|dämmer|golden/.test(t)?'abend':/morgen|früh(?!ling|jahr)|sonnenauf/.test(t)?'morgen':/mittag|tag(?:es)?licht/.test(t)?'mittag':null;
 o.jz=/winter|schnee/.test(t)?'winter':/herbst/.test(t)?'herbst':/frühling|frühjahr/.test(t)?'fruehling':/sommer/.test(t)?'sommer':null;
 o.himmel=/bewölkt|bedeckt|wolkig|grau(?:er)? himmel|regen/.test(t)?'bedeckt':null;return o}
async function deute(txt){let sm=null;try{sm=window.claude&&window.claude.use?await window.claude.use('sample'):null}catch(e){sm=null}
 if(sm){try{const r=await sm(`Leite aus der Beschreibung einer Architektur-Visualisierung die Einstellungen ab. Antworte NUR mit JSON: {"fassade":"klinker|holz|beton|putz|null","farbe":"#rrggbb|null","tz":"morgen|mittag|abend|null","jz":"fruehling|sommer|herbst|winter|null","himmel":"klar|bedeckt|null"}.\nBeschreibung: ${txt}`,{modelTier:'default',cache:false});
  const m=String(r&&r.text||'').match(/\{[\s\S]*\}/);if(m){const j=JSON.parse(m[0]),n=v=>v&&v!=='null'?v:null;return{fassade:n(j.fassade),farbe:/^#[0-9a-f]{6}$/i.test(j.farbe||'')?j.farbe:null,tz:n(j.tz),jz:n(j.jz),himmel:n(j.himmel),src:'Claude'}}}catch(e){}}
 return{...woerter(txt),src:'Schlüsselwörter'}}
function texK(draw){const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'),256);const t=new C.THREE.CanvasTexture(c);t.wrapS=t.wrapT=C.THREE.RepeatWrapping;t.colorSpace=C.THREE.SRGBColorSpace;t.anisotropy=8;return t}
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16),c=[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*f))));return`rgb(${c})`};
function fassTex(art,farbe){if(art==='klinker'){const base=farbe||'#a8432c';return texK((g,s)=>{g.fillStyle='#d8d0c4';g.fillRect(0,0,s,s);const rows=13,rh=s/rows,bw=s/4;for(let r=0;r<rows;r++)for(let k=-1;k<5;k++){const x=k*bw+(r%2?bw/2:0);g.fillStyle=shade(base,.82+Math.random()*.3);g.fillRect(x+2,r*rh+2,bw-4,rh-3)}})}
 if(art==='holz'){const base=farbe||'#a0703f';return texK((g,s)=>{const n=8,w=s/n;for(let k=0;k<n;k++){g.fillStyle=shade(base,.85+Math.random()*.25);g.fillRect(k*w,0,w,s);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(k*w,0,2,s)}})}
 if(art==='beton'){const base=farbe||'#b5b3ad';return texK((g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);for(let i=0;i<1400;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.06})`;g.fillRect(Math.random()*s,Math.random()*s,2,2)}g.strokeStyle='rgba(0,0,0,.15)';g.strokeRect(0,0,s,s)})}
 return null}
const FK=['putz','daemm','mauer','beton','neu','giebel','andere','ub'];let ORIG=null;
function fassadeAnwenden(L){const vm=C.vmC;if(!vm)return;if(!ORIG){ORIG=new Map();for(const k of FK)ORIG.set(k,C.vizMat(k))}
 for(const k of FK)vm.set(k,ORIG.get(k));if(!L.fassade&&!L.farbe)return;
 const t=fassTex(L.fassade,L.farbe);const m=t?new C.THREE.MeshStandardMaterial({map:t,roughness:L.fassade==='klinker'?.85:.7}):ORIG.get('putz').clone();if(!t&&L.farbe)m.color.set(L.farbe);m.userData.studie=L.fassade||'putz';
 for(const k of FK)vm.set(k,m)}
function stunde(tz,mo){const A={5:20,6:20.25,7:20,8:19.25,4:19.25,3:18.25,9:18.25,10:17.25,11:16.25,12:16,1:16.25,2:17.25},Mo={5:7,6:6.75,7:7,4:7.75,8:7.75,3:8.5,9:8.5,10:9,11:9.25,12:9.25,1:9.25,2:8.5};return tz==='abend'?A[mo]:tz==='morgen'?Mo[mo]:13}
function lichtAnwenden(L){const r=C.M.render||(C.M.render={}),T=C.THREE;if(L.jz)r.datum={winter:'12-21',herbst:'10-12',fruehling:'04-20',sommer:'06-21'}[L.jz]||r.datum;if(!r.datum)r.datum='06-21';
 if(L.tz)r.std=stunde(L.tz,+r.datum.slice(0,2));if(L.tz||L.jz){if(C.render)C.render.sun()}
 if(C.sun)C.sun.color.set(L.tz==='abend'?0xffb27a:L.tz==='morgen'?0xffe2c0:0xffffff);
 if(C.viz){const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
  const st=L.himmel==='bedeckt'?['#8d949b','#b9bec2','#d6d6d2']:L.tz==='abend'?['#3f5f8f','#e9a26b','#f6d2a2']:L.tz==='morgen'?['#86b0dc','#f2d4b6','#f6efe4']:L.jz==='winter'?['#9fb6cc','#dfe7ee','#f4f6f8']:['#7fb2e5','#cfe3f5','#f4f1ea'];
  gr.addColorStop(0,st[0]);gr.addColorStop(.55,st[1]);gr.addColorStop(1,st[2]);g.fillStyle=gr;g.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;C.scene.background=t;if(C.scene.fog)C.scene.fog.color.set(st[1])}
 JZ=true}
let JZ=false,M3=null;
// Jahreszeit: Laub der Bäume und Wiese (die Bäume entstehen bei jedem 3D-Aufbau neu)
H.frame3.push(()=>{if(!JZ&&C.model3===M3)return false;M3=C.model3;JZ=false;const L=look();if(!C.viz||!L.jz)return false;const lc={herbst:0xc9822f,winter:0x8b7d6b,fruehling:0x8fc25a,sommer:0x5f8f45}[L.jz];
 C.scene.traverse(o=>{const m=o.material;if(!m||!m.color||Array.isArray(m))return;if(m.userData.stLaub||m.color.getHex()===0x5f8f45){m.userData.stLaub=1;m.color.setHex(lc)}});
 if(C.ground&&C.ground.material&&C.ground.material.color)C.ground.material.color.setHex(L.jz==='winter'?0xf2f5f8:L.jz==='herbst'?0xd8c89a:0xffffff);return false});
async function vizPrompt(txt){txt=String(txt||'').trim();if(!txt)return;const st=$('#st_vst');if(st)st.textContent='Wird gedeutet …';
 const L=await deute(txt);const lk=look();Object.assign(lk,{fassade:L.fassade,farbe:L.farbe,tz:L.tz,jz:L.jz,himmel:L.himmel,prompt:txt});
 if(!on3())setView('d3');if(!C.viz)await C.setViz(true);fassadeAnwenden(lk);C.build3();if(C.applyClip)C.applyClip();lichtAnwenden(lk);bau();C.save&&C.save();
 const r=C.M.render,tx=[lk.fassade?{klinker:'Klinkerfassade',holz:'Holzfassade',beton:'Sichtbeton',putz:'Putz'}[lk.fassade]:'',lk.farbe&&!lk.fassade?'Farbe '+lk.farbe:'',lk.tz?{abend:'Abendlicht',morgen:'Morgenlicht',mittag:'Mittagslicht'}[lk.tz]+' '+r.datum.split('-').reverse().join('.')+'. '+String(Math.floor(r.std)).padStart(2,'0')+':'+String(Math.round(r.std%1*60)).padStart(2,'0'):'',lk.jz?{winter:'Winter',herbst:'Herbst',fruehling:'Frühling',sommer:'Sommer'}[lk.jz]:'',lk.himmel==='bedeckt'?'bedeckt':''].filter(Boolean);
 const msg=(tx.length?tx.join(' · '):'Nichts erkannt – Stichworte z. B. Klinker, Holz, Beton, Putz weiss, Abend, Morgen, Winter, Herbst')+' ('+L.src+').';
 if(st)st.textContent=msg;C.say('Visualisierung: '+msg+' Bild speichern = genau diese Blickrichtung.');if(C.render&&!C.render.pnl)C.render.panel('viz')}
H.rdpExtra=H.rdpExtra||[];H.rdpExtra.push(k=>{const L=look(),K=C.kamera&&C.kamera.an;
 // Kameraansicht innen: eigener Text je Kamera, leer = nur das Gezeichnete (Christian 23.12.2026)
 if(K)return`<div class="r" style="flex-direction:column;align-items:stretch;gap:3px"><label style="min-width:0"><b>Im KI-Bild ergänzen</b></label>
 <input type="text" id="st_vp" maxlength="400" value="${C.esc(K.zus||'')}" placeholder="z. B. Vase auf dem Tisch, Abendstimmung">
 <span style="color:#555">Leer: nur was gezeichnet ist. Sonst kommt genau das dazu, was hier steht.</span></div>`;
 return`<div class="r" style="flex-direction:column;align-items:stretch;gap:3px"><label style="min-width:0"><b>Wie soll es aussehen?</b></label>
 <div style="display:flex;gap:4px"><input type="text" id="st_vp" data-stv="1" value="${C.esc(L.prompt||'')}" placeholder="z. B. rote Klinkerfassade, Abendlicht, Herbst" style="flex:1">${k==='ki'?'':'<button class="ib" data-stv="go">Anwenden</button>'}</div>
 <span id="st_vst" style="color:#555">${k==='ki'?'Geht so an die KI: Material, Licht, Jahreszeit.':k==='foto'?'Gilt für das nächste Foto (Neu rechnen).':'Material, Licht und Jahreszeit aus dem Text, Bild aus genau dieser Blickrichtung.'}</span>
 </div>`});// mod:bzserver Zeile «KI-Bild» kommt aus mod/bzserver.js (im BAUZENTRO: Knopf, sonst Hinweis)
function wireRdp(){const p=$('#rdp');if(!p||p.dataset.stw)return;p.dataset.stw=1;
 p.addEventListener('click',e=>{if(e.target.closest('[data-stv="go"]')){const i=$('#st_vp');vizPrompt(i?i.value:'')}});
 p.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='st_vp'){e.preventDefault();if(C.vis&&C.vis.V.art==='ki'&&C.bzserver)C.bzserver.kiBild();else vizPrompt(e.target.value)}},true)}
H.start.push(()=>{ST();wireRdp();const L=look();if(L.fassade||L.farbe)fassadeAnwenden(L);
 // Visualisierung einschalten öffnet das Feld mit dem Prompt (kein eigener Knopf)
 document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#viz'))setTimeout(()=>{if(C.viz&&C.render&&!C.render.pnl)C.render.panel('viz');else if(!C.viz&&C.render&&C.render.pnl==='viz')C.render.panel('')},60)});
 setTimeout(wire,0)});
C.studie={ST,get SEL(){return SEL},set SEL(x){SEL=x;bau()},analyse,neu,umwandeln,parse,woerter,deute,vizPrompt,bau,fit,regeln,
 scr(x,y,z){const v=C.T3(x,y,z).project(C.cam),r=C.renderer.domElement.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},get HND(){return HND},get GRP(){return GRP}};
