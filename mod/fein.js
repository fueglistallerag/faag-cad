// mod:fein – das 3D fast wie ein Foto (Christian 25.12.2026: «noch realistischer … fast nicht mehr zu einer Photorealistischen Visualisierung»).
// Steht die Ansicht in der «Visualisierung» still, wird sie aus vielen einzelnen Bildern gemittelt: jedes Bild hat einen anderen Punkt der
// Sonne, des Himmels, der Fenster und des zurückgeworfenen Lichts. Daraus werden weiche Schatten, Tageslicht durch die Fenster, Licht von
// Boden und Wänden und glatte Kanten. Bewegt sich etwas, zeichnet das 3D sofort wieder wie bisher.
//  · Das Arbeits-3D und der Plan merken nichts davon: gerechnet wird nur in der Visualisierung, im Stillstand, je Bild ein Durchgang.
//  · Nichts dazu erfunden: Bauteile, Farben und Beläge kommen aus dem Modell, hier ändern nur Licht und Oberfläche (Maserung, Fuge, Glanz).
//  · C.fein.bild(cam,W,H,{n,ms,raum,fortschritt}) → Canvas: dasselbe für eine beliebige Kamera (Bild speichern, Detailpläne).
// Licht: L = Leuchtdichte des Himmels (Mittel 1), Beleuchtungsstärke Sonne E = 13 (klarer Tag, Sonne : Himmel rund 4 : 1).
const C=window.CAD,H=C.HOOKS,T=C.THREE,PI=Math.PI,V3=T.Vector3,SC=T.ShaderChunk;
const N_BILD=240,RUHE=600;// Durchgänge je Bild, Ruhezeit in ms bis zum ersten
const S={an:!C.TOUCH,gemessen:0,n:0,key:'',t:0,fr:-1,z:null};

/* ================= Oberflächen ================= */
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// Rauschen mit Wiederholung (nx × ny Stützpunkte)
function rausch(nx,ny,r){const a=new Float32Array(nx*ny).map(r),g=t=>t*t*(3-2*t);return(u,v)=>{u=(u%1+1)%1*nx;v=(v%1+1)%1*ny;const i=u|0,j=v|0,f=g(u-i),h=g(v-j),i1=(i+1)%nx,j1=(j+1)%ny;return(a[j*nx+i]*(1-f)+a[j*nx+i1]*f)*(1-h)+(a[j1*nx+i]*(1-f)+a[j1*nx+i1]*f)*h}}
function karte(w,h,mx,my,farbe,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;let k=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=farbe(x/w,y/h);d[k]=f[0];d[k+1]=f[1];d[k+2]=f[2];d[k+3]=255;k+=4}g.putImageData(im,0,0);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/mx,1/my);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
const TX={};const tx=(k,f)=>TX[k]||(TX[k]=f());
// Eiche: Maserung längs u; Grau um 1, wird mit der Farbe des Bauteils eingefärbt
function maserung(r,q){const a=rausch(6,170,r),b=rausch(14,420,r),c=rausch(3,24,r);return(u,v)=>1-q*(.55*Math.pow(a(u+.02*c(u,v),v+.03*c(u*2,v)),2)+.45*b(u,v)-.35)}
const parkett=()=>tx('parkett',()=>{const r=rng(5),ROW=14,M=maserung(r,.24),D=[];// Dielen 16 cm × 1.2–2.4 m
 for(let i=0;i<ROW;i++){const s=r(),k=.36+r()*.28;D.push({s,k,t:[r(),r()],o:[r(),r()]})}
 return karte(2048,1024,4.8,2.24,(u,v)=>{const i=Math.min(ROW-1,v*ROW|0),q=D[i],w=((u+q.s)%1),j=w<q.k?0:1,e=Math.min(w,Math.abs(w-q.k),1-w)*4.8,fy=v*ROW-i,ey=Math.min(fy,1-fy)*.16,m=M(u+q.o[j],v*1.7+q.o[1-j]*3)*(.93+q.t[j]*.14);
  const f=e<.0014||ey<.0012?.55:1;return[208*m*f,177*m*f*(1-.02*q.t[j]),139*m*f*(1-.05*q.t[j])]})});
const furnier=()=>tx('furnier',()=>{const M=maserung(rng(9),.3);return karte(1024,1024,2.4,1.25,(u,v)=>{const m=Math.min(1.06,M(u,v))*238;return[m,m*.985,m*.96]})});
const platten=()=>tx('platten',()=>{const r=rng(3),a=rausch(24,24,r),b=rausch(160,160,r),t=[r(),r(),r(),r()];return karte(1024,1024,1.2,1.2,(u,v)=>{const i=(u*2|0)+2*(v*2|0),x=(u*2)%1,y=(v*2)%1,e=Math.min(x,1-x,y,1-y)*.6,m=e<.0015?168:222+t[i]*7+a(u,v)*9-b(u,v)*6;return[m,m*.995,m*.98]})});
const korn=()=>tx('korn',()=>{const a=rausch(256,256,rng(7)),b=rausch(90,90,rng(8));return karte(512,512,.5,.5,(u,v)=>{const m=(a(u,v)*.6+b(u,v)*.4)*255;return[m,m,m]},false)});
const gewebe=()=>tx('gewebe',()=>{const a=rausch(60,60,rng(4));return karte(512,512,.16,.16,(u,v)=>{const x=u*64,y=v*64,k=((x|0)+(y|0))%2,s=k?Math.sin((x%1)*PI):Math.sin((y%1)*PI),m=(.35+.55*s+.1*a(u,v))*255;return[m,m,m]},false)});
const rasen=()=>tx('rasen',()=>{// Halme als kurze Striche in vielen Richtungen, darunter Büschel und trockenere Stellen
 const P=1536,c=document.createElement('canvas');c.width=c.height=P;const g=c.getContext('2d'),r=rng(12),a=rausch(5,5,rng(6)),b=rausch(22,22,rng(2));g.fillStyle='rgb(52,62,32)';g.fillRect(0,0,P,P);g.lineCap='round';
 for(let i=0;i<52000;i++){const x=r()*P,y=r()*P,w=r()*2*PI,l=9+r()*16,t=a(x/P,y/P),q=b(x/P,y/P),h=.62+.5*r()*(.6+.5*q),tr=r()<.05+.12*t?1:0,R=(tr?128:74+22*t)*h,G=(tr?122:100+8*t)*h,B=(tr?74:44+6*t)*h;g.strokeStyle=`rgb(${R|0},${G|0},${B|0})`;g.lineWidth=1.1+r()*1.1;
  for(const dx of x<28?[0,P]:x>P-28?[0,-P]:[0])for(const dy of y<28?[0,P]:y>P-28?[0,-P]:[0]){g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(x+dx+Math.cos(w)*l,y+dy+Math.sin(w)*l);g.stroke()}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/1.5,1/1.5);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t});

// Anteil des zurückgeworfenen Lichts eines Materials (Farbe × mittlere Farbe der Textur)
const MIT=new WeakMap();function mittel(t){if(!t||!t.image)return[1,1,1];let m=MIT.get(t);if(m)return m;m=[1,1,1];try{const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(t.image,0,0,8,8);const d=g.getImageData(0,0,8,8).data;m=[0,1,2].map(j=>{let s=0;for(let i=0;i<64;i++)s+=Math.pow(d[4*i+j]/255,2.2);return s/64})}catch(e){}MIT.set(t,m);return m}
const reflex=m=>{if(!m||!m.color)return[.5,.5,.5];const a=mittel(m.map),k=1-(m.metalness||0)*.5;return[m.color.r*a[0]*k,m.color.g*a[1]*k,m.color.b*a[2]*k].map(v=>Math.min(.86,v))};

const U={fIbl:{value:0},fCam:{value:new T.Matrix4()},fPos:{value:new V3()},fMin:{value:new V3(-1,-1,-1)},fMax:{value:new V3(1,1,1)},fRot:{value:new T.Matrix3()},fBox:{value:0}};
// Eigenes Licht im Shader: Fenster und zurückgeworfenes Licht strahlen wie eine Fläche ab (cos) und machen keine Glanzpunkte; der Glanz
// kommt aus dem Umgebungsbild, im Raum an den Wänden des Raums gespiegelt (Quader)
function schatten(sh){Object.assign(sh.uniforms,U);const nimm=(s,a,b)=>{const n=s.replace(a,b);if(n===s)console.warn('fein: Shader passt nicht zu',String(a).slice(0,40));return n};let f=sh.fragmentShader;
 let lp=nimm(SC.lights_pars_begin,'return smoothstep( coneCosine, penumbraCosine, angleCosine );','return max( angleCosine, 0.0 ) * smoothstep( coneCosine, coneCosine + 0.12, angleCosine );');
 lp=nimm(lp,'1.0 / max( pow( lightDistance, decayExponent ), 0.01 )','1.0 / ( lightDistance * lightDistance + decayExponent )');
 let lb=SC.lights_fragment_begin;const i=lb.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');
 const dir=nimm(lb.slice(i),/(RE_Direct\([^;]*;)/,'$1\n\t\tif ( UNROLLED_LOOP_INDEX > 0 ) reflectedLight.directSpecular = feinS; else feinS = reflectedLight.directSpecular;');
 lb='vec3 feinS = vec3( 0.0 );\n'+lb.slice(0,i)+'reflectedLight.directSpecular = vec3( 0.0 );\n'+dir;
 const lm=nimm(SC.lights_fragment_maps,'iblIrradiance += getIBLIrradiance( geometryNormal );','iblIrradiance += fIbl * getIBLIrradiance( geometryNormal );');
 const em=nimm(SC.envmap_physical_pars_fragment,'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',`reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
   if( fBox > 0.5 ){ vec3 wp = ( fCam * vec4( - vViewPosition, 1.0 ) ).xyz; vec3 p = fRot * ( wp - fPos ), r = fRot * reflectVec;
    if( all( greaterThan( p, fMin - 0.05 ) ) && all( lessThan( p, fMax + 0.05 ) ) ){ vec3 t = ( mix( fMin, fMax, step( 0.0, r ) ) - p ) / ( r + ( step( 0.0, r ) * 2.0 - 1.0 ) * 1e-5 ); float k = max( 0.0, min( min( t.x, t.y ), t.z ) ); reflectVec = normalize( ( wp - fPos ) + reflectVec * k ); } }`);
 f=f.replace('#include <lights_pars_begin>',lp).replace('#include <lights_fragment_begin>',lb).replace('#include <lights_fragment_maps>',lm).replace('#include <envmap_physical_pars_fragment>','uniform float fIbl, fBox; uniform mat4 fCam; uniform mat3 fRot; uniform vec3 fPos, fMin, fMax;\n'+em);
 if(!f.includes('uniform float fIbl'))f='uniform float fIbl, fBox;\n'+f;sh.fragmentShader=f}
// Zu jedem Material des Modells das feine Gegenstück; innen: gestrichene Wand, aussen: Verputz
const RAU=`float fh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float fn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const FM=new Map();
function fein(m,o,innen){if(!m||!m.isMeshStandardMaterial)return m;const V=C.vmC,rolle=k=>V.get(k)===m,nm=o.name||'';let a='';
 const ids=o.userData.ids;if(rolle('floor'))a=rolleHolz(o);else if(rolle('putz')||rolle('slab')||rolle('kamin'))a=innen?'wand':'putz';else if(rolle('tile'))a='platten';else if(rolle('glass')||nm==='form:glas'||nm.startsWith('plausi_glas')||nm==='gelaender_glas')a='glas';
 else if(nm.startsWith('form:B:')||nm==='form:lein')a='stoff';else if(/^form:P:(eiche|nuss)/.test(nm))a='furnier';else if(nm==='form:chrom')a='chrom';else if(m.map&&m.map===C.vizTex().gras)a='rasen';
 const k=m.uuid+a+(o.geometry.attributes.uv?'':'-');let f=FM.get(k);if(f){if(!a)f.color.copy(m.color);return f}
 f=a==='glas'?new T.MeshStandardMaterial({color:0,roughness:.02,metalness:0,transparent:true,opacity:.1,depthWrite:false,side:T.FrontSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}):m.clone();
 const setz=(x)=>Object.assign(f,x);
 if(a==='parkett'){setz({map:parkett(),normalMap:null,bumpMap:null,roughness:.34});f.color.set(0xffffff)}
 if(a==='furnier'){const h=rolle('floor');setz({map:furnier(),normalMap:null,roughness:.5});if(h)f.color.set(0xcfae84)}
 if(a==='wand'){setz({map:null,normalMap:null,bumpMap:korn(),bumpScale:.12,roughness:.92});f.color.set(rolle('kamin')?0xe6e3dd:0xf0eee9)}
 if(a==='putz'){setz({map:null,normalMap:null,bumpMap:korn(),bumpScale:1.2,roughness:.95});f.color.multiply(new T.Color(0xf3f1ed))}
 if(a==='platten'){setz({map:platten(),normalMap:null,roughness:.34});f.color.set(0xffffff)}
 if(a==='rasen'){setz({map:rasen(),bumpMap:korn(),bumpScale:3,roughness:1,transparent:false,opacity:1,depthWrite:true});f.color.set(0xffffff)}
 if(a==='stoff'){setz({bumpMap:gewebe(),bumpScale:.6,roughness:1})}
 if(a==='chrom'){setz({metalness:1,roughness:.12});f.color.set(0xd9dcdf)}
 f.onBeforeCompile=schatten;f.customProgramCacheKey=()=>'fein';
 // Rasen: dasselbe Bild in zwei Massstäben und gedreht gemischt, dazu grosse helle und dunkle Stellen, sonst sieht man die Kacheln
 if(a==='rasen'){f.onBeforeCompile=sh=>{schatten(sh);sh.fragmentShader=RAU+sh.fragmentShader.replace('#include <map_fragment>',`vec3 fw=(fCam*vec4(-vViewPosition,1.)).xyz;vec2 q2=mat2(.8,.6,-.6,.8)*vMapUv*.43;
  vec3 ra=texture2D(map,vMapUv).rgb,rb=texture2D(map,q2).rgb;float rk=smoothstep(.35,.65,fn(fw*.55)),rg=fn(fw*.16)*.6+fn(fw*.9)*.4;diffuseColor.rgb*=mix(ra,rb*1.05,rk)*(1.05+.8*rg)*mix(vec3(1.),vec3(1.12,1.02,.86),smoothstep(.5,.85,fn(fw*.31+7.)));`)};f.customProgramCacheKey=()=>'feinrasen'}
 f.needsUpdate=true;FM.set(k,f);return f}
// Baumkronen: dieselbe Form, aber aus Blättern statt aus einer glatten Fläche (Lücken und Farbe aus einem räumlichen Rauschen)
let AS=null;const belagStr=()=>AS||(AS=new T.MeshLambertMaterial({color:0x8b8c8d,map:karte(512,512,1.6,1.6,(()=>{const a=rausch(300,300,rng(21)),b=rausch(12,12,rng(22));return(u,v)=>{const m=190+58*a(u,v)+6*b(u,v);return[m,m,m]}})()),side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
const LB=new Map();const rinde=m=>LB.get(m)||LB.set(m,new T.MeshStandardMaterial({color:0x5b4a3c,roughness:1,bumpMap:korn(),bumpScale:2})).get(m);
function laub(m){if(LB.has(m))return LB.get(m);const f=new T.MeshStandardMaterial({color:m.color.clone().lerp(new T.Color(0x6f7f45),.45),roughness:.9,side:T.DoubleSide});LB.set(m,f);f.customProgramCacheKey=()=>'feinlaub';
 f.onBeforeCompile=sh=>{schatten(sh);sh.fragmentShader=RAU+sh.fragmentShader.replace('#include <map_fragment>','vec3 fw=(fCam*vec4(-vViewPosition,1.)).xyz;float f1=fn(fw*9.),f2=fn(fw*2.3),f3=fn(fw*26.);if(f1*.6+f3*.4<(gl_FrontFacing?.44:.3))discard;diffuseColor.rgb*=.45+.9*f2*f3+.35*f1;')};return f}
// Boden, Treppe und Türen teilen sich ein Material: Boden liegt (Parkett), der Rest ist Furnier
function rolleHolz(o){const g=o.geometry;if(g.userData.fholz)return g.userData.fholz;const id=o.userData.ids&&o.userData.ids.find(i=>i),r=C.M.rooms.some(r=>r.id===id);return g.userData.fholz=r?'parkett':'furnier'}
// Laufrichtung: Dielen längs der langen Raumseite, Tür- und Treppenmaserung längs; Netze ohne Textur-Lage bekommen eine
function lage(o){const g=o.geometry,u=g.userData;if(u.fuv)return;u.fuv=1;if(!g.attributes.uv){if(!g.attributes.normal)g.computeVertexNormals();const q=g.index?null:C.boxUV;if(q)q(g);return}
 if(C.vmC.get('floor')!==(o.userData.std||o.material))return;const p=g.attributes.position.array,uv=g.attributes.uv.array,ids=o.userData.ids||[];
 if(rolleHolz(o)==='parkett'){const D=new Map();for(let t=0;t<p.length/9;t++){let d=D.get(ids[t]);if(!d){const r=C.M.rooms.find(r=>r.id===ids[t]);let b=0;d=[1,0];/* Dielen nach der Verlegerichtung im Plan (mod/verlege.js) */if(r&&C.verlege)d=C.verlege.vektor(r);else if(r)r.poly.forEach((a,i)=>{const q=r.poly[(i+1)%r.poly.length],l=Math.hypot(q[0]-a[0],q[1]-a[1]);if(l>b){b=l;d=[(q[0]-a[0])/l,(q[1]-a[1])/l]}});D.set(ids[t],d)}
   for(let k=0;k<3;k++){const i=t*9+k*3,x=p[i],y=-p[i+2];uv[t*6+k*2]=x*d[0]+y*d[1];uv[t*6+k*2+1]=y*d[0]-x*d[1]}}}
 else for(let i=0;i<uv.length;i+=2){const n=i/2*3,N=g.attributes.normal.array;if(Math.abs(N[n+1])<.7){const a=uv[i];uv[i]=uv[i+1];uv[i+1]=a}}
 g.attributes.uv.needsUpdate=true}

/* ================= Licht ================= */
const LI=new T.Group();LI.name='fein-licht';const dir=m=>{const l=new T.DirectionalLight(0xffffff,1);l.castShadow=true;l.shadow.mapSize.set(m,m);l.shadow.bias=-.0003;l.shadow.normalBias=.02;LI.add(l,l.target);return l},
 spot=nah=>{const l=new T.SpotLight(0xffffff,1,0,79*PI/180,1,nah)/* decay: hier das kleinste Abstandsquadrat */;l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.002;l.shadow.normalBias=.03;l.shadow.camera.near=.04;l.shadow.camera.far=60;LI.add(l,l.target);return l};
let LL=null;const lichter=()=>LL||(LL={sonne:dir(4096),himmel:[dir(2048)],spots:[spot(.03),spot(.7),spot(.9),spot(.7),spot(.9)]});
const HIMMEL=[.88,.95,1.06],SONNE=[13,12.6,11.8],LAMPE=[1,.95,.87];
// Halton: gleichmässig verteilte Zufallszahlen, wenige Durchgänge genügen
// Ziffern je Primzahl fest vertauscht, sonst laufen hohe Dimensionen im Gleichschritt und es bleiben Streifen
const PERM=new Map(),perm=b=>{let p=PERM.get(b);if(p)return p;p=[...Array(b).keys()];const r=rng(b*31+7);if(b>3)for(let i=b-1;i>1;i--){const j=1+(r()*i|0);[p[i],p[j]]=[p[j],p[i]]}PERM.set(b,p);return p};
const hal=(i,b)=>{const p=perm(b);let f=1,r=0;while(i>0){f/=b;r+=f*p[i%b];i=Math.floor(i/b)}return r},BAS=[2,3,5,7,11],WEG1=[13,2,3,5,7,11,17,19,23],WEG2=[7,3,5,2,11,13,19,17,29];
const basis=n=>{const a=Math.abs(n.y)<.9?new V3(0,1,0):new V3(1,0,0),t=new V3().crossVectors(a,n).normalize();return[t,new V3().crossVectors(n,t)]};
const cosR=(n,u,v)=>{const r=Math.sqrt(u),p=2*PI*v,[a,b]=basis(n);return new V3().addScaledVector(a,r*Math.cos(p)).addScaledVector(b,r*Math.sin(p)).addScaledVector(n,Math.sqrt(Math.max(0,1-u))).normalize()};
const inP=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const RC=new T.Raycaster();
function strahl(z,p,d,weit=60){RC.set(p,d);RC.near=.004;RC.far=weit;return RC.intersectObjects(z.fest,false)[0]||null}
// Leuchtdichte ausserhalb: Himmel nach oben, Boden (besonnt) nach unten
const aussenL=(z,d)=>d.y>-.02?z.tag*(1+.25*(1-d.y)):z.bodenL;

/* ================= Aufnahme vorbereiten: Raum, Fenster, Licht ================= */
function raumVon(p){const x=p.x,y=-p.z;for(const l of C.M.levels){if(p.y<l.z-.05||p.y>l.z+l.h)continue;const r=C.M.rooms.find(r=>r.lv===l.id&&inP([x,y],r.poly)&&!/loggia|balkon|terrasse|sitzplatz/i.test(r.name||''));if(r)return{r,l}}return null}
// die Raumwerte gehören zum Bild: warten mehrere Bilder, gelten sonst für alle die des letzten
function merkeU(z,K){z.u=z.u||{};for(const k of K){const v=U[k].value;z.u[k]=v&&v.clone?v.clone():v}}
const holeU=z=>{for(const k in z.u||{}){const v=z.u[k];if(v&&v.clone)U[k].value.copy(v);else U[k].value=v}};
function vorbereiten(cam,o){const z={fest:[],glas:[],fenster:[],lampen:[],exp:1,cam,sc:o.sc||C.scene,m3:o.m3||C.model3,hell:hell()};const RL=C.render.sonne(),dirS=RL.dir;
 z.sonne=dirS.clone();const h=RL.alt;z.sE=h>0?Math.min(1,.12+h/22):0;z.tag=Math.max(.012,Math.min(1,(h+7)/20));z.bodenL=.22*(z.sE*13*Math.max(0,dirS.y)/PI+z.tag);
 z.m3.updateMatrixWorld(true);z.m3.traverse(m=>{if(!m.isMesh||!m.visible)return;const t=[].concat(m.material)[0];if(t&&t.transparent&&t.opacity<.9)z.glas.push(m);else z.fest.push(m)});
 z.box=new T.Box3().setFromObject(z.m3);z.mitte=z.box.getCenter(new V3());z.rad=z.box.getSize(new V3()).length()/2+1;
 const pos=new V3().setFromMatrixPosition(cam.matrixWorld),R=o.raum===false?null:raumVon(pos);z.innen=!!R;if(!R)return z;z.raum=R.r;z.lv=R.l;
 // Räume, die offen anschliessen
 const offen=new Set([R.r]),bei=p=>C.M.rooms.find(r=>r.lv===R.l.id&&inP(p,r.poly)),W=new Map(C.M.walls.map(w=>[w.id,w]));for(let n=0;n<3;n++)for(const q of C.M.open){if(q.art!=='durchbruch')continue;const w=W.get(q.wall),I=w&&w.lv===R.l.id&&C.infC.get(w.id);if(!I)continue;const a=bei(C.pt(I,q.t,I.d[0]-.2)),b=bei(C.pt(I,q.t,I.d[I.d.length-1]+.2));if(a&&b&&(offen.has(a)||offen.has(b))){offen.add(a);offen.add(b)}}
 for(const q of C.M.open){if(q.kind!=='fenster')continue;const w=W.get(q.wall),I=w&&w.lv===R.l.id&&C.infC.get(w.id);if(!I)continue;const d0=I.d[0],d1=I.d[I.d.length-1],P=(t,d)=>C.pt(I,t,d),a=P(q.t,d0),b=P(q.t,d1),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(a[0]-b[0])/l,ny=(a[1]-b[1])/l;
  for(const sg of [1,-1]){const di=sg>0?d0:d1,innenP=P(q.t,di+(sg>0?-1:1)*Math.sign(d1-d0||1)*.25),r=bei(innenP);if(!r||/loggia|balkon|terrasse/i.test(r.name||''))continue;
   const n=new V3(nx*sg,0,-ny*sg),dd=di+(sg>0?1:-1)*Math.sign(d1-d0||1)*.04,lo=q.t-q.w/2+.1,hi=q.t+q.w/2-.1,z0=R.l.z+(q.sill||0)+.1,z1=R.l.z+(q.sill||0)+q.h-.1;if(hi<=lo||z1<=z0)continue;
   const pkt=(u,v)=>{const p=P(lo+(hi-lo)*u,dd);return C.T3(p[0],p[1],z0+(z1-z0)*v)};// wie viel Himmel, Boden und Gegenüber das Fenster sieht
   let L=0;const M=14,au=n.clone().negate(),dk=Math.abs(d1-d0)+.02;for(let i=1;i<=M;i++){const d=cosR(au,hal(i,2),hal(i,3)),p=pkt(hal(i,5),hal(i,7)).addScaledVector(au,dk),t=strahl(z,p,d,40);L+=t?z.bodenL*.7:aussenL(z,d)}L/=M;
   const A=(hi-lo)*(z1-z0)*.86,c=pkt(.5,.5);z.fenster.push({n,pkt,L,A,au,dk,F:PI*L*A,offen:offen.has(r),g:(offen.has(r)?1:.06)*PI*L*A/(3+c.distanceToSquared(pos)*.15)})}}
 const KL=C.scene.getObjectByName('kamera-licht');if(KL&&KL.parent)KL.children.forEach(l=>{if(l.isLight){const I=l.intensity*1.1,p=l.position.clone();z.lampen.push({p,I,g:I*PI*.5/(3+p.distanceToSquared(pos)*.15)})}});
 // Raum ohne Fenster und ohne eingeschaltetes Licht (Bad): seine Leuchten brennen, sonst wäre das Bild schwarz
 if(!z.lampen.length&&!z.fenster.some(q=>q.offen&&q.F>.3)&&C.kamera.leuchten)for(const q of C.kamera.leuchten({lv:R.l.id,p:[pos.x,-pos.z]})){let y=q.z;if(y==null){const t=strahl(z,C.T3(q.p[0],q.p[1],R.l.z+1.2),new V3(0,1,0),6);y=(t?t.point.y:R.l.z+2.4)-.12}const p=C.T3(q.p[0],q.p[1],y),I=6*q.k;z.lampen.push({p,I,g:I*PI*.5/(3+p.distanceToSquared(pos)*.15)})}
 const G=z.fenster.concat(z.lampen),s=G.reduce((a,q)=>a+q.g,0)||1;let k=0;G.forEach(q=>{q.w=q.g/s;k+=q.w;q.k=k});z.quellen=G;
 // Weissabgleich wie die Kamera: Himmelslicht im Raum wirkt sonst blaugrau, Lampenlicht gelb
 const gF=z.fenster.reduce((s,q)=>s+q.g,0),gL=z.lampen.reduce((s,q)=>s+q.g,0),tF=gF/(gF+gL||1);z.weiss=HIMMEL.map((h,j)=>[1.01,1,.985][j]*Math.pow(h*tF+LAMPE[j]*(1-tF),-.85));
 const SF=z.fenster.filter(q=>q.offen&&z.sonne.dot(q.au)>.02);z.sonnig=SF.length?SF:null;
 // Raum als Quader für die Spiegelungen, an der längsten Seite ausgerichtet
 const P=R.r.poly;let b=0,e=[1,0];P.forEach((a,i)=>{const q=P[(i+1)%P.length],l=Math.hypot(q[0]-a[0],q[1]-a[1]);if(l>b){b=l;e=[(q[0]-a[0])/l,(q[1]-a[1])/l]}});
 U.fRot.value.set(e[0],0,-e[1],0,1,0,e[1],0,e[0]);const mn=new V3(1e9,1e9,1e9),mx=new V3(-1e9,-1e9,-1e9);for(const q of P)for(const y of [R.l.z,R.l.z+R.l.h-.3]){const v=C.T3(q[0],q[1],y).sub(pos).applyMatrix3(U.fRot.value);mn.min(v);mx.max(v)}U.fMin.value.copy(mn);U.fMax.value.copy(mx);U.fPos.value.copy(pos);z.pos=pos;merkeU(z,['fRot','fMin','fMax','fPos']);return z}

/* ---------- Ein Durchgang: Lichter stellen ---------- */
function stellD(l,z,d,rgb){l.color.setRGB(...rgb);l.intensity=1;l.target.position.copy(z.mitte);l.position.copy(z.mitte).addScaledVector(d,z.rad+30);const c=l.shadow.camera,r=z.innen?z.rad:Math.min(z.rad*2.4,70);if(c.right!==r){Object.assign(c,{left:-r,right:r,top:r,bottom:-r,near:.5});}c.far=z.rad+30+r+30;c.updateProjectionMatrix();l.target.updateMatrixWorld()}
function stellS(l,p,n,rgb){const s=Math.max(...rgb);l.visible=true;if(!(s>0)){l.intensity=0;l.color.setRGB(0,0,0);return}l.color.setRGB(rgb[0]/s,rgb[1]/s,rgb[2]/s);l.intensity=s;l.position.copy(p).addScaledVector(n,.012);l.target.position.copy(p).add(n);l.target.updateMatrixWorld()}
function licht(z,i){const L=lichter(),h=BAS.map((b,k)=>hal(i+11,b)),u=h;
 {const [a,b]=basis(z.sonne),r=.0075*Math.sqrt(u[0]),p=2*PI*u[1];stellD(L.sonne,z,z.sonne.clone().addScaledVector(a,r*Math.cos(p)).addScaledVector(b,r*Math.sin(p)).normalize(),SONNE.map(v=>v*z.sE))}
 L.himmel.forEach((l,k)=>{const q=i*L.himmel.length+k+1,unten=q%4===0,y=hal(q,3),p=2*PI*hal(q,2),r=Math.sqrt(1-y*y),d=new V3(r*Math.cos(p),unten?-y:y,r*Math.sin(p)),n=L.himmel.length,w=2*PI/n*(unten?4*z.bodenL:4/3*aussenL(z,d));stellD(l,z,d,unten?[w,w*.97,w*.88]:HIMMEL.map(v=>v*w))});
 for(const l of L.spots)l.visible=z.innen;if(!z.innen)return;const Q=z.quellen;if(!Q.length){L.spots.forEach(l=>stellS(l,z.pos,new V3(0,-1,0),[0,0,0]));return}
 const wahl=x=>Q.find(q=>x<=q.k)||Q[Q.length-1];
 // 1) Tageslicht vom Fenster (oder Leuchte) direkt
 const q=wahl(u[2]),HF=q.n?HIMMEL:LAMPE;
 if(q.n)stellS(L.spots[0],q.pkt(u[3],u[4]),q.n,HF.map(v=>v*q.L*q.A/q.w));else stellS(L.spots[0],q.p.clone().add(new V3((u[3]-.5)*.5,0,(u[4]-.5)*.5)),new V3(0,-1,0),HF.map(v=>v*q.I*1.6/q.w));
 // 2) und 3) zurückgeworfenes Licht: Lichtteilchen durch den Raum verfolgen, wo sie auftreffen, strahlt die Fläche. Zwei Wege je Durchgang:
 // einer von der Sonne (scheint sie nicht herein, wie der andere), einer vom Himmel im Fenster oder von der Leuchte
 const sonnig=z.sE>0&&z.sonnig;const weg=(B,sonne,teil)=>{const v=B.map(b=>hal(i+11,b)),q2=sonne?z.sonnig[Math.min(z.sonnig.length-1,v[0]*z.sonnig.length|0)]:wahl(v[0]);let p,d,F;
  if(sonne){p=q2.pkt(v[1],v[2]);const c2=z.sonne.dot(q2.au);if(!strahl(z,p.clone().addScaledVector(q2.au,q2.dk),z.sonne,60)){d=z.sonne.clone().negate();F=SONNE.map(x=>x*z.sE*c2*q2.A*z.sonnig.length)}}
  else if(q2.n){p=q2.pkt(v[1],v[2]);d=cosR(q2.n,v[3],v[4]);F=HIMMEL.map(x=>x*teil*q2.F/q2.w)}
  else{p=q2.p;d=cosR(new V3(0,-1,0),v[3],v[4]);F=LAMPE.map(x=>x*teil*q2.I*1.6*PI/q2.w)}
  const VP=[];for(let k=0;k<3&&F;k++){const t=strahl(z,p,d,25);if(!t||!t.face)break;const n=t.face.normal.clone().transformDirection(t.object.matrixWorld);if(n.dot(d)>0)n.negate();const mt=[].concat(t.object.material),R=reflex(fein(mt[t.face.materialIndex||0]||mt[0],t.object,true));F=F.map((x,j)=>x*R[j]);p=t.point.clone().addScaledVector(n,.01);VP.push({p,n,F});if(k<2)d=cosR(n,v[5+2*k],v[6+2*k])}return VP};
 const nix=[0,0,0],k=i%2?1:2,setz=(l0,l1,VP)=>{const a=VP[0],b=VP[k];stellS(l0,a?a.p:z.pos,a?a.n:new V3(0,-1,0),a?a.F.map(x=>x/PI):nix);stellS(l1,b?b.p:z.pos,b?b.n:new V3(0,-1,0),b?b.F.map(x=>x/PI*2*(k===2?1.9:1)):nix)};
 setz(L.spots[1],L.spots[2],weg(WEG1,sonnig,.5));setz(L.spots[3],L.spots[4],weg(WEG2,false,sonnig?1:.5))}

/* ---------- Szene umstellen und zurück ---------- */
let HI=null,HK='';
function himmel(z){const k=[z.sonne.x,z.sonne.y,z.sonne.z,z.tag].map(v=>v.toFixed(3)).join();if(HK===k)return HI;HK=k;const w=1024,h=512/* gleiche Stufe wie das Raumbild (256): sonst übersetzt die Grafikkarte alles zweimal */,d=new Float32Array(w*h*4),s=z.sonne,Z=[.3,.62,1.06],Ho=[1.1,1.16,1.22],B=z.bodenL;
 for(let j=0;j<h;j++){const el=(j+.5)/h*PI-PI/2,ce=Math.cos(el),y=Math.sin(el);for(let i=0;i<w;i++){const ph=((i+.5)/w-.5)*2*PI,x=Math.cos(ph)*ce,q=Math.sin(ph)*ce,t=Math.pow(1-Math.max(0,y),3.2),k=(j*w+i)*4,cs=Math.max(0,x*s.x+y*s.y+q*s.z),g=z.sE*(Math.pow(cs,220)*5+Math.pow(cs,12)*.35);
  const m=Math.max(0,Math.min(1,y*30+.5));for(let c=0;c<3;c++){const e=Math.min(1,Math.max(0,-y)/.22);d[k+c]=m*(z.tag*(Z[c]*(1-t)+Ho[c]*t)+g*[1,.93,.8][c])+(1-m)*(z.tag*.92*Ho[c]*(1-e)+B*[1,1.02,.86][c]*e)};d[k+3]=1}}
 if(HI)HI.dispose();HI=new T.DataTexture(d,w,h,T.RGBAFormat,T.FloatType);HI.mapping=T.EquirectangularReflectionMapping;HI.magFilter=HI.minFilter=T.LinearFilter;HI.needsUpdate=true;return HI}
function um(z,fn){holeU(z);const sc=z.sc,rd=C.renderer,alt=[],set=(o,k,v)=>{alt.push([o,k,o[k]]);o[k]=v};
 sc.traverse(o=>{if(o.isLight){if(o.visible)set(o,'visible',false);return}if(o.isLine||o.isLineSegments||o.isSprite||o.isPoints){if(o.visible)set(o,'visible',false);return}if(!o.isMesh||!o.visible)return;const m=o.material;if(Array.isArray(m)){set(o,'material',m.map(q=>fein(q,o,z.innen)));return}
  if(o.parent&&o.parent.name==='baeume'&&(m.isMeshLambertMaterial||m.isMeshStandardMaterial)){set(o,'material',o.geometry.type==='CylinderGeometry'?rinde(m):laub(m));return}
  if(o.name==='strassen'&&m.isMeshLambertMaterial){lage(o);set(o,'material',belagStr());return}
  if(m.isMeshStandardMaterial){lage(o);const f=fein(m,o,z.innen);set(o,'material',f);
   if(m===C.vmC.get('glass')){set(o,'castShadow',true);const L=lichter();set(o,'onBeforeShadow',(r,ob,c,sc2,g,dm)=>{if(!L.himmel.some(l=>l.shadow.camera===sc2)||!z.innen){dm.colorWrite=false;dm.depthWrite=false}});set(o,'onAfterShadow',(r,ob,c,sc2,g,dm)=>{dm.colorWrite=true;dm.depthWrite=true})}
   else if(!m.transparent&&!o.castShadow&&o.parent===z.m3)set(o,'castShadow',true)}});
 // erfundene Bäume und Weg der einfachen Darstellung nur ohne Gelände
 if(sc.getObjectByName('gelaende')){const d=sc.getObjectByName('deko');if(d&&d.visible)set(d,'visible',false)}
 set(sc,'background',himmel(z));set(sc,'fog',null);set(sc,'environment',z.env||sc.environment);set(sc,'environmentIntensity',1);set(sc,'backgroundIntensity',z.innen?1.6:2.1);
 const au=rd.shadowMap.autoUpdate;sc.add(LI);LI.traverse(o=>{if(o.isLight)o.visible=true});rd.shadowMap.needsUpdate=true;
 try{return fn()}finally{sc.remove(LI);for(const [o,k,v] of alt.reverse())o[k]=v;rd.shadowMap.autoUpdate=au;rd.shadowMap.needsUpdate=true;rd.setRenderTarget(null)}}
// Umgebungsbild für den Glanz: aussen der Himmel, im Raum der Raum selbst
let PM=null;function umgebung(z){if(!PM)PM=new T.PMREMGenerator(C.renderer);if(!z.innen){z.rt=PM.fromEquirectangular(himmel(z));z.env=z.rt.texture;U.fBox.value=0;U.fIbl.value=.3/* aussen: Rückstrahlung unter Vordächern und in Loggien */;merkeU(z,['fBox','fIbl']);return}U.fIbl.value=0;
 const sky=PM.fromEquirectangular(himmel(z));z.env=sky.texture;U.fBox.value=0;const crt=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType}),cc=new T.CubeCamera(.05,400,crt),am=new T.AmbientLight(0xffffff,0);cc.position.copy(z.pos);
 const A=(()=>{const P=z.raum.poly;let a=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]});return Math.abs(a/2)*4+20})();z.mitL=(z.fenster.reduce((s,f)=>s+(f.g>0?f.F:0),0)+z.lampen.reduce((s,l)=>s+l.I*5,0))/A/(1-.62);
 um(z,()=>{licht(z,1);LL.spots.forEach(l=>l.intensity=0);am.intensity=Math.max(.02,z.mitL);LI.add(am);try{cc.update(C.renderer,z.sc)}finally{LI.remove(am)}});
 z.rt=PM.fromCubemap(crt.texture);crt.dispose();sky.dispose();z.env=z.rt.texture;U.fBox.value=1;merkeU(z,['fBox','fIbl'])}
// Materialien vorab übersetzen: die Grafikkarte tut das nebenher, sonst steht das Fenster beim ersten Durchgang still
async function bereitmachen(z,cam,ziel){const rd=C.renderer,sky=(PM=PM||new T.PMREMGenerator(rd)).fromEquirectangular(himmel(z));z.env=sky.texture;let p;
 try{um(z,()=>{licht(z,0);rd.setRenderTarget(ziel);p=rd.compileAsync(z.sc,cam)});await Promise.race([p,warte(20000)])}finally{sky.dispose();z.env=null}}

/* ================= Mitteln ================= */
const QC=new T.OrthographicCamera(-1,1,1,-1,0,1),QS=new T.Scene(),QM=new T.Mesh(new T.PlaneGeometry(2,2));QM.frustumCulled=false;QS.add(QM);
const VS='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}';
const MIX=new T.ShaderMaterial({uniforms:{a:{value:null},b:{value:null},k:{value:1}},vertexShader:VS,fragmentShader:'uniform sampler2D a,b;uniform float k;varying vec2 q;void main(){vec4 n=min(max(texture2D(b,q),0.),vec4(60.));gl_FragColor=k>=1.?n:mix(texture2D(a,q),n,k);}',depthTest:false,depthWrite:false,toneMapped:false});
const AUS=new T.ShaderMaterial({uniforms:{a:{value:null},x:{value:1},w:{value:new V3(1,1,1)}},vertexShader:VS,fragmentShader:`uniform sampler2D a;uniform float x;uniform vec3 w;varying vec2 q;
 vec3 kurve(vec3 c){c*=x*w;float l=max(max(c.r,c.g),c.b);const float s=.62;if(l<s)return c;float n=1.-(1.-s)*(1.-s)/(l+1.-2.*s);c*=n/l;return mix(c,vec3(n),1.-1./(.18*(l-n)+1.));}
 void main(){gl_FragColor=vec4(kurve(texture2D(a,q).rgb),1.);
 #include <colorspace_fragment>
 }`,depthTest:false,depthWrite:false,toneMapped:false});
const quad=(m,ziel)=>{const rd=C.renderer;QM.material=m;rd.setRenderTarget(ziel);rd.render(QS,QC);rd.setRenderTarget(null)};
const ziel=(w,h,t,d)=>new T.WebGLRenderTarget(w,h,{type:t,depthBuffer:d,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
let PU=null;function puffer(w,h){if(PU&&PU.w===w&&PU.h===h)return PU;if(PU)for(const k of ['bild','a','b'])PU[k].dispose();return PU={w,h,bild:ziel(w,h,T.HalfFloatType,true),a:ziel(w,h,T.FloatType,false),b:ziel(w,h,T.FloatType,false)}}
let MESS=null;// Belichtung wie eine Kamera: mittlere Helligkeit des Bildes
function belichtung(z,P,fenster){// aussen fest: eine besonnte weisse Wand ist fast weiss
 if(!z.innen){z.exp=1.15*PI/(.8*(11*z.sE+3.1*z.tag))*Math.pow(z.tag,.35);return}
 MESS=MESS||ziel(48,32,T.FloatType,false);MIX.uniforms.b.value=P.a.texture;MIX.uniforms.k.value=1;quad(MIX,MESS);const d=new Float32Array(48*32*4);C.renderer.readRenderTargetPixels(MESS,0,0,48,32,d);const L=[];
 for(let y=0;y<32;y++)for(let x=0;x<48;x++){if(fenster){const u=(x+.5)/48,v=1-(y+.5)/32;if(u<fenster[0]||u>fenster[2]||v<fenster[1]||v>fenster[3])continue}const k=(y*48+x)*4,l=.2126*d[k]+.7152*d[k+1]+.0722*d[k+2];if(l>0)L.push(l)}
 L.sort((a,b)=>a-b);const n=L.length;if(!n)return;const m=Math.exp(L.slice(n*.2|0,n*.85|0).reduce((s,v)=>s+Math.log(v),0)/Math.max(1,(n*.85|0)-(n*.2|0)));z.exp=Math.min(.52/m,16)*Math.pow(Math.min(1,z.tag+(z.lampen.length?.8:.15)),.35)}
// i von k: nur dieser waagrechte Streifen (langsamer Rechner: kurze Häppchen, dazwischen bleibt das CAD bedienbar). Die Schatten rechnet der erste Streifen
function schritt(z,cam,P,n,i=0,k=1){const rd=C.renderer,E=cam.projectionMatrix.elements,a8=E[8],a9=E[9];E[8]+=(hal(n+1,2)-.5)*2/P.w;E[9]+=(hal(n+1,3)-.5)*2/P.h;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();U.fCam.value.copy(cam.matrixWorld);
 const y0=Math.floor(P.h*i/k),y1=Math.floor(P.h*(i+1)/k);P.bild.scissorTest=k>1;P.bild.scissor.set(0,y0,P.w,y1-y0);
 try{um(z,()=>{licht(z,n);if(i>0){rd.shadowMap.autoUpdate=false;rd.shadowMap.needsUpdate=false}rd.setRenderTarget(P.bild);rd.render(z.sc,cam)})}finally{E[8]=a8;E[9]=a9;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
 if(i<k-1)return;
 MIX.uniforms.a.value=P.a.texture;MIX.uniforms.b.value=P.bild.texture;MIX.uniforms.k.value=1/(n+1);quad(MIX,P.b);[P.a,P.b]=[P.b,P.a]}
const hell=()=>{const K=C.kamera&&C.kamera.an;return K?Math.pow(2,K.hell||0):1};
function zeigen(z,P,ziel=null){AUS.uniforms.a.value=P.a.texture;AUS.uniforms.x.value=z.exp*(z.sc===C.scene?hell():z.hell);AUS.uniforms.w.value.fromArray(z.weiss||[1,1,1]);quad(AUS,ziel)}
const geht=()=>{const r=C.renderer;return r.capabilities.isWebGL2!==false&&r.extensions.has('EXT_color_buffer_float')&&r.extensions.has('OES_texture_float_linear')};
const frei=z=>{if(z&&z.rt)z.rt.dispose()};

/* ---------- Am Bildschirm: nur im Stillstand ---------- */
function schluessel(){const c=C.cam,r=C.renderer.domElement,K=C.kamera&&C.kamera.an,s=C.sun.position;return[...c.matrixWorld.elements,...c.projectionMatrix.elements].map(v=>v.toFixed(4)).join()+[r.width,r.height,C.model3.uuid,C.VER,s.x.toFixed(2),s.y.toFixed(2),s.z.toFixed(2),K&&K.kunst,C.sel||'',C.scene.children.length].join()}
function anzeige(t){let e=document.getElementById('feinst');if(!t){if(e)e.style.display='none';return}if(!e){e=document.createElement('div');e.id='feinst';e.style.cssText='position:absolute;right:10px;bottom:10px;z-index:3;background:rgba(255,255,255,.88);border-radius:6px;padding:3px 9px;font-size:12px;color:#333;pointer-events:none';C.host.appendChild(e)}e.style.display='';e.textContent=t}
const darf=()=>S.an&&!S.langsam&&!(C.untersicht&&C.untersicht.aktiv())&&C.viz&&!C.secOn&&!C.cutTop&&!(C.render&&(C.render.beschaeftigt()||window.__render.on))&&!C.sel&&!(C.hl&&C.hl.size)&&geht();
function ende(){if(S.z){frei(S.z);S.z=null;anzeige('')}S.n=0}
const EINS=new Float32Array(4);
// Kurze Probe, einmal: eine kleine, rechenlastige Fläche. Eine Grafikkarte braucht dafür wenige ms, ein Rechner ohne sie ein Vielfaches. Dann bleibt am Bildschirm das schnelle Bild, ohne dass es je gewartet hat
function probe(){if(S.probe!==undefined)return S.probe;const rd=C.renderer,Z=ziel(384,384,T.FloatType,false),m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 q;void main(){vec3 c=vec3(q,.5);for(int i=0;i<160;i++)c=fract(sin(c.yzx*12.9+c)*43.7);gl_FragColor=vec4(c,1.);}',depthTest:false,depthWrite:false,toneMapped:false});
 let t=0;for(let i=0;i<2;i++){t=performance.now();quad(m,Z);rd.readRenderTargetPixels(Z,0,0,1,1,EINS);t=performance.now()-t}/* der erste Durchgang übersetzt noch */Z.dispose();m.dispose();S.probe=t;if(t>25)S.langsam=true;return t}
H.frame3.push(()=>{if(!darf()){ende();S.key='';return false}C.cam.updateMatrixWorld();const k=schluessel(),t=performance.now();if(k!==S.key){S.key=k;S.t=t;ende();return false}if(t-S.t<RUHE)return false;if(S.probe===undefined){probe();if(S.langsam)return false}
 const rd=C.renderer,D=rd.getDrawingBufferSize(new T.Vector2());
 try{const P=puffer(D.x,D.y);if(!S.z){const z=S.z=vorbereiten(C.cam,{});S.n=0;S.da=0;bereitmachen(z,C.cam,P.bild).then(()=>{if(S.z===z){S.da=1;C.wake3&&C.wake3()}}).catch(e=>{console.error('Feines Bild',e);S.an=false})}
  if(!S.da)return false;if(S.da===1){umgebung(S.z);S.da=2}if(S.n<N_BILD){const t1=performance.now();schritt(S.z,C.cam,P,S.n++);
   // schafft die Grafikkarte einen Durchgang nicht in 0.2 s, bleibt am Bildschirm das schnelle Bild: Klicks sollen nie warten. Bild speichern und Planblatt rechnen trotzdem schön
   if(S.gemessen<4){rd.readRenderTargetPixels(P.a,0,0,1,1,EINS);const d=performance.now()-t1;/* der allererste übersetzt noch, über Ansichten hinweg gezählt */if(++S.gemessen>1&&d>(S.grenze||200)){S.langsam=true;ende();return false}}
   if([1,4,12,40,120,N_BILD].includes(S.n))belichtung(S.z,P);
   // die ersten Durchgänge nicht zeigen, sie flackern
   if(S.n>=12){zeigen(S.z,P);S.fr=rd.info.render.frame}anzeige(S.n<N_BILD?'Bild wird feiner … '+Math.round(S.n/N_BILD*100)+' %':'')}
  else if(rd.info.render.frame!==S.fr||S.hell!==hell()){zeigen(S.z,P);S.fr=rd.info.render.frame}S.hell=hell()}
 catch(e){console.error('Feines Bild',e);S.an=false;ende();return false}
 return S.n>=12});

/* ---------- Bild in beliebiger Grösse ---------- */
// Momentaufnahme der Szene: eigene Hüllen, gleiche Netze und Materialien. So rechnet ein Bild fertig, während wieder am Plan gezeichnet wird.
function aufnahmeSzene(){const sc=new T.Scene();let m3=null;const kopie=(o,ziel)=>{if(!o.visible||o.isLight||o.isLine||o.isLineSegments||o.isSprite||o.isPoints||o.isCamera||o===LI)return;let n;
  if(o.isInstancedMesh){n=new T.InstancedMesh(o.geometry,o.material,o.count);n.instanceMatrix=o.instanceMatrix;n.instanceColor=o.instanceColor}else if(o.isMesh)n=new T.Mesh(o.geometry,o.material);else n=new T.Group();
  n.name=o.name;n.userData=o.userData;n.castShadow=o.castShadow;n.receiveShadow=o.receiveShadow;n.renderOrder=o.renderOrder;n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale);if(!o.matrixAutoUpdate){n.matrixAutoUpdate=false;n.matrix.copy(o.matrix)}
  ziel.add(n);if(o===C.model3)m3=n;for(const c of o.children)kopie(c,n)};for(const c of C.scene.children)kopie(c,sc);sc.environment=C.scene.environment;sc.updateMatrixWorld(true);return{sc,m3}}
const warte=ms=>new Promise(r=>setTimeout(r,ms));
// wartet, bis die Grafikkarte alles bisherige gerechnet hat, ohne das Fenster zu sperren (Auslesen eines Pixels kostet bei grossen Bildern ohne Grafikkarte bis 1 s)
async function fertig(){const gl=C.renderer.getContext(),q=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!q)return;gl.flush();try{for(;;){await warte(3);if(gl.isContextLost()||gl.getSyncParameter(q,gl.SYNC_STATUS)===gl.SIGNALED)return}}finally{gl.deleteSync(q)}}let HAND=0;for(const t of['pointerdown','pointermove','wheel','keydown'])window.addEventListener(t,()=>HAND=performance.now(),{capture:true,passive:true});
// auftrag(cam,W,H) → {lauf(opt),frei()}: Aufnahme steht sofort, lauf() rechnet. opt: n höchstens Durchgänge, ms Zeit, halt() = so nehmen, ab() = abbrechen,
// ruhig() = true: im Hintergrund, nur wenn Maus und Tastatur ruhen; fortschritt(Anteil 0–1, Restsekunden)
function auftrag(cam0,WB,HB,o={}){/* ohne Grafikkarte kleiner rechnen und am Schluss vergrössern: viele Durchgänge statt weniger Punkte mit Rauschen */const kl=probe()>25?Math.min(1,Math.sqrt(1.2e6/(WB*HB))):1,W=Math.round(WB*kl),Hh=Math.round(HB*kl);const A=aufnahmeSzene(),cam=cam0.clone();cam0.updateMatrixWorld();cam.matrixWorld.copy(cam0.matrixWorld);const z=vorbereiten(cam,{...o,...A});
 const P={w:W,h:Hh,bild:ziel(W,Hh,T.HalfFloatType,true),a:ziel(W,Hh,T.FloatType,false),b:ziel(W,Hh,T.FloatType,false)};let weg=false;
 const frei_=()=>{if(weg)return;weg=true;frei(z);for(const k of ['bild','a','b'])P[k].dispose();const da=new Set();C.scene.traverse(q=>q.geometry&&da.add(q.geometry));A.sc.traverse(q=>{if(q.geometry&&!da.has(q.geometry))q.geometry.dispose()})};
 return{W:WB,H:HB,frei:frei_,async lauf(q={}){const N=q.n||N_BILD*2.5,genug=q.genug||40000,ms=q.ms||180000;const t00=performance.now(),L=C.fein.log=[];let n=0,t=0,k=probe()>25&&q.ruhig?6:1;await bereitmachen(z,cam,P.bild);if(weg||(q.ab&&q.ab()))return null;L.push('bereit '+Math.round(performance.now()-t00));umgebung(z);await fertig();L.push('Umgebung '+Math.round(performance.now()-t00));
  // gut ist das Bild nach N_BILD Durchgängen; geht es schnell, wird bis «genug» weiter verfeinert, geht es langsam, ist nach «ms» Schluss, auch auf dem langsamsten Rechner spätestens nach der doppelten Zeit
  while(n<N&&(t<ms||n<8&&(n<1||performance.now()-t00<2*ms+20000))&&!(n>=N_BILD&&t>=genug)){if(q.ab&&q.ab())return null;if(n>=4&&q.halt&&q.halt())break;const ruhig=q.ruhig&&q.ruhig();if(ruhig&&performance.now()-HAND<350){await warte(120);continue}
   let tn=0;for(let i=0;i<k;i++){const t0=performance.now();schritt(z,cam,P,n,i,k);if(k>1||n<4||n%3===0||ruhig)await fertig();/* sonst stauen sich die Durchgänge */
    const d=performance.now()-t0;tn+=d;if(i<k-1){if(q.ab&&q.ab())return null;await warte(ruhig?Math.min(60,d/2):0);while(q.ruhig&&q.ruhig()&&performance.now()-HAND<350){if(q.ab&&q.ab())return null;await warte(120)}}}
   n++;t+=tn;if(n<4)L.push(k+'× '+Math.round(tn));/* ein Häppchen soll im Hintergrund unter etwa 0.25 s bleiben, vor einem Export unter 2.5 s */if(n>1)k=Math.max(k,Math.min(12,Math.ceil(tn/(ruhig?250:2500))));
   if(q.fortschritt){const je=t/n,soll=Math.min(N,Math.max(8,Math.min(ms/je,Math.max(N_BILD,genug/je))));q.fortschritt(Math.min(1,n/soll),Math.max(0,(soll-n)*je/1000))}await warte(ruhig?Math.min(60,t/n):0)}
  belichtung(z,P);const aus=ziel(W,Hh,T.UnsignedByteType,false);aus.texture.colorSpace=T.SRGBColorSpace;zeigen(z,P,aus);const d=new Uint8Array(W*Hh*4);C.renderer.readRenderTargetPixels(aus,0,0,W,Hh,d);aus.dispose();
  const c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d'),im=g.createImageData(W,Hh);for(let y=0;y<Hh;y++)im.data.set(d.subarray((Hh-1-y)*W*4,(Hh-y)*W*4),y*W*4);g.putImageData(im,0,0);let aus2=c;if(kl<1){aus2=document.createElement('canvas');aus2.width=WB;aus2.height=HB;const g2=aus2.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,WB,HB)}aus2.durchgaenge=n;aus2.ms=Math.round(t);return aus2}}}
async function bild(cam,W,Hh,o={}){ende();S.key='';const A=auftrag(cam,W,Hh,o);try{return await A.lauf(o)}finally{A.frei()}}
C.fein={bild,auftrag,geht,S,get an(){return S.an},set an(v){S.an=!!v;C.wake3&&C.wake3()},N:N_BILD,zeit:60000/* «Bild speichern»: höchstens, ms */};
