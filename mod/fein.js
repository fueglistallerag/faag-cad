// mod:fein – das 3D fast wie ein Foto (Christian 25.12.2026: «noch realistischer … fast nicht mehr zu einer Photorealistischen Visualisierung»).
// Steht die Ansicht in der «Visualisierung» still, wird sie aus vielen einzelnen Bildern gemittelt: jedes Bild hat einen anderen Punkt der
// Sonne, des Himmels, der Fenster und des zurückgeworfenen Lichts. Daraus werden weiche Schatten, Tageslicht durch die Fenster, Licht von
// Boden und Wänden und glatte Kanten. Bewegt sich etwas, zeichnet das 3D sofort wieder wie bisher.
//  · Das Arbeits-3D und der Plan merken nichts davon: gerechnet wird nur in der Visualisierung, im Stillstand, je Bild ein Durchgang.
//  · Nichts dazu erfunden: Bauteile, Farben und Beläge kommen aus dem Modell, hier ändern nur Licht und Oberfläche (Maserung, Fuge, Glanz).
//  · C.fein.bild(cam,W,H,{n,ms,raum,fortschritt}) → Canvas: dasselbe für eine beliebige Kamera (Bild speichern, Detailpläne).
// Licht: L = Leuchtdichte des Himmels (Mittel 1), Beleuchtungsstärke Sonne E = 13 (klarer Tag, Sonne : Himmel rund 4 : 1).
import {strahlen} from './strahlen.js';
const C=window.CAD,H=C.HOOKS,T=C.THREE,PI=Math.PI,V3=T.Vector3,SC=T.ShaderChunk;
const N_SONNE=96,N_STRAHL=320,N_BILD=240,RUHE=600;// Durchgänge je Bild, Ruhezeit in ms bis zum ersten
const S={an:!C.TOUCH,gemessen:0,n:0,key:'',t:0,fr:-1,z:null};

/* ================= Oberflächen ================= */
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// Rauschen mit Wiederholung (nx × ny Stützpunkte)
function rausch(nx,ny,r){const a=new Float32Array(nx*ny).map(r),g=t=>t*t*(3-2*t);return(u,v)=>{u=(u%1+1)%1*nx;v=(v%1+1)%1*ny;const i=u|0,j=v|0,f=g(u-i),h=g(v-j),i1=(i+1)%nx,j1=(j+1)%ny;return(a[j*nx+i]*(1-f)+a[j*nx+i1]*f)*(1-h)+(a[j1*nx+i]*(1-f)+a[j1*nx+i1]*f)*h}}
function karte(w,h,mx,my,farbe,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;let k=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=farbe(x/w,y/h);d[k]=f[0];d[k+1]=f[1];d[k+2]=f[2];d[k+3]=255;k+=4}g.putImageData(im,0,0);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/mx,1/my);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
const VS='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}';
const TX={};const tx=(k,f)=>TX[k]||(TX[k]=f());
// Eiche: Maserung längs u; Grau um 1, wird mit der Farbe des Bauteils eingefärbt
function maserung(r,q){const a=rausch(6,170,r),b=rausch(14,420,r),c=rausch(3,24,r);return(u,v)=>1-q*(.55*Math.pow(a(u+.02*c(u,v),v+.03*c(u*2,v)),2)+.45*b(u,v)-.35)}
// Eiche für den Boden: ein Stück Holz 2.4 × 0.6 m mit Jahrringen (Fladern in der Mitte, Streifen am Rand), Poren und wenigen Ästen. Der Shader schneidet
// daraus jede Diele an einer anderen Stelle, so wiederholt sich nichts. Diele 14 cm × 1.2–2.2 m, solange der Auswahlschein nichts anderes sagt
const parkett=()=>tx('parkett',()=>{const r=rng(5),g1=rausch(5,7,r),g2=rausch(14,22,r),p1=rausch(70,900,r),p2=rausch(260,1100,r),t=rausch(4,9,r),AE=[...Array(5)].map(()=>[r(),r(),.006+.007*r()]);
 return karte(4096,1024,2.4,.6,(u,v)=>{let w=v*4.3+1.1*g1(u,v)+.22*g2(u,v),dk=0;for(const [x,y,q] of AE){let dx=Math.abs(u-x);dx=Math.min(dx,1-dx)*2.4;let dy=Math.abs(v-y);dy=Math.min(dy,1-dy)*.6;const d=Math.hypot(dx*.45,dy);w+=.55*Math.exp(-d*d/(q*q*14));dk=Math.max(dk,1-Math.min(1,d/q))}
  const k=w*7.5%1,ring=Math.pow(k,2.4)*(1-Math.pow(k,14)),po=Math.max(0,p1(u,v)-.6)*2.2*(.35+.65*ring),fa=p2(u,v)-.5,m=1-.105*ring-.17*po+.05*fa+.07*(t(u,v)-.5)-.45*dk*dk;
  return[205*m,169*m*(1-.03*ring-.08*dk),126*m*(1-.07*ring-.18*dk)]})});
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

const U={fAlb:{value:0},fIbl:{value:0},fCam:{value:new T.Matrix4()},fPos:{value:new V3()},fMin:{value:new V3(-1,-1,-1)},fMax:{value:new V3(1,1,1)},fRot:{value:new T.Matrix3()},fBox:{value:0},
 fEb:{value:[0,1,2,3].map(()=>new T.Vector4())},fEbN:{value:0},fEbI:{value:0},fEbF:{value:0},fEbT:{value:null},fEbD:{value:null},fEbM:{value:new T.Matrix4()},fEbU:{value:new T.Matrix4()}};
// Eigenes Licht im Shader: Fenster und zurückgeworfenes Licht strahlen wie eine Fläche ab (cos) und machen keine Glanzpunkte; der Glanz
// kommt aus dem Umgebungsbild, im Raum an den Wänden des Raums gespiegelt (Quader)
function schatten(sh){Object.assign(sh.uniforms,U);const nimm=(s,a,b)=>{const n=s.replace(a,b);if(n===s)console.warn('fein: Shader passt nicht zu',String(a).slice(0,40));return n};let f=sh.fragmentShader;
 let lp=nimm(SC.lights_pars_begin,'return smoothstep( coneCosine, penumbraCosine, angleCosine );','return max( angleCosine, 0.0 ) * smoothstep( coneCosine, coneCosine + 0.12, angleCosine );');
 lp=nimm(lp,'1.0 / max( pow( lightDistance, decayExponent ), 0.01 )','1.0 / ( lightDistance * lightDistance + decayExponent )');
 let lb=SC.lights_fragment_begin;const i=lb.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');
 const dir=nimm(lb.slice(i),/(RE_Direct\([^;]*;)/,'$1\n\t\tif ( UNROLLED_LOOP_INDEX > 0 ) reflectedLight.directSpecular = feinS; else feinS = reflectedLight.directSpecular;');
 lb='vec3 feinS = vec3( 0.0 );\n'+lb.slice(0,i)+'reflectedLight.directSpecular = vec3( 0.0 );\n'+dir;
 const lm=nimm(SC.lights_fragment_maps,'iblIrradiance += getIBLIrradiance( geometryNormal );','iblIrradiance += fIbl * getIBLIrradiance( geometryNormal );');
 let em=nimm(SC.envmap_physical_pars_fragment,'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',`reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
   if( fBox > 0.5 ){ vec3 wp = ( fCam * vec4( - vViewPosition, 1.0 ) ).xyz; vec3 p = fRot * ( wp - fPos ), r = fRot * reflectVec;
    if( all( greaterThan( p, fMin - 0.05 ) ) && all( lessThan( p, fMax + 0.05 ) ) ){ vec3 t = ( mix( fMin, fMax, step( 0.0, r ) ) - p ) / ( r + ( step( 0.0, r ) * 2.0 - 1.0 ) * 1e-5 ); float k = max( 0.0, min( min( t.x, t.y ), t.z ) ); reflectVec = normalize( ( wp - fPos ) + reflectVec * k ); } }`);
 em=EBENE+nimm(em,'vec3 reflectVec = reflect( - viewDir, normal );','vec3 eb; if( fEbene( normal, roughness, eb ) ) return eb; vec3 reflectVec = reflect( - viewDir, normal );');
 sh.uniforms.fKr=sh.uniforms.fKr||{value:.003};sh.vertexShader=KANTE_V+nimm(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\n vFk=fk;');f=KANTE_F+nimm(f,'#include <normal_fragment_maps>',KANTE);
 f=f.replace('#include <lights_pars_begin>',lp).replace('#include <lights_fragment_begin>',lb).replace('#include <lights_fragment_maps>',lm).replace('#include <envmap_physical_pars_fragment>','uniform float fIbl, fBox; uniform mat4 fCam; uniform mat3 fRot; uniform vec3 fPos, fMin, fMax;\n'+em);
 f='uniform float fAlb;\n'+nimm(f,'#include <opaque_fragment>','#include <opaque_fragment>\n if(fAlb>.5)gl_FragColor=vec4(diffuseColor.rgb*(1.-metalnessFactor),gl_FragColor.a);');if(!f.includes('uniform float fIbl'))f='uniform float fIbl, fBox;\n'+f;sh.fragmentShader=f}
// Echte Spiegelung in den wichtigsten ebenen Flächen im Bild (Spiegel, Glas, Boden, Platten, glatte Fronten): je Durchgang eine Ebene, darin das
// gespiegelte Haus. Matte Flächen streuen: jeder Bildpunkt würfelt eine leicht gekippte Oberfläche (GGX), nah am Boden bleibt es scharf, weiter weg verschwimmt es
const EBENE=`uniform vec4 fEb[4];uniform int fEbN,fEbI;uniform float fEbF;uniform sampler2D fEbT,fEbD;uniform mat4 fEbM,fEbU;
 float fz(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 bool fEbene(vec3 normal,float rauh,out vec3 c){c=vec3(0.);if(fEbN<1)return false;vec3 wp=(fCam*vec4(-vViewPosition,1.)).xyz,gn=normalize(cross(dFdx(wp),dFdy(wp)));int j=-1;
  for(int i=0;i<4;i++)if(i<fEbN&&abs(dot(fEb[i].xyz,wp)+fEb[i].w)<.004&&abs(dot(gn,fEb[i].xyz))>.9)j=i;
  if(j<0)return false;if(j!=fEbI)return true;
  vec3 n=normalize((fCam*vec4(normal,0.)).xyz),V=normalize(cameraPosition-wp),e=fEb[fEbI].xyz;float a=rauh*rauh;vec2 z0=vec2(fz(vec3(gl_FragCoord.xy,3.)),fz(vec3(gl_FragCoord.yx,57.)));vec3 t1=normalize(abs(n.y)<.9?cross(vec3(0.,1.,0.),n):cross(vec3(1.,0.,0.),n)),t2=cross(n,t1);
  vec4 q=fEbM*vec4(wp,1.);vec2 uv=q.xy/q.w*.5+.5;float d=texture2D(fEbD,uv).r,t=60.;if(d<.99999){vec4 h=fEbU*vec4(vec3(uv,d)*2.-1.,1.);t=min(60.,distance(h.xyz/h.w,wp));}t=min(t,4.);
  for(int i=0;i<4;i++){vec2 x=fract(z0+(fEbF*4.+float(i))*vec2(.7548776662,.5698402910));x.x*=.98;/* ohne die seltensten Ausreisser */float y=6.2831853*x.y,ct=sqrt((1.-x.x)/(1.+(a*a-1.)*x.x)),st=sqrt(max(0.,1.-ct*ct));
   vec3 m=normalize(t1*st*cos(y)+t2*st*sin(y)+n*ct),r=reflect(-V,m);float u=dot(r,e);if(u<.004)r=normalize(r+e*(.008-2.*u));
   /* wie weit es in dieser Richtung ist, steht erst im Spiegelbild an der getroffenen Stelle. Der Abstand der Mitte allein gab harte Kanten im matten Boden */float s=t;for(int o=0;o<3;o++){q=fEbM*vec4(wp+r*s,1.);if(q.w<=0.)break;vec2 b=q.xy/q.w*.5+.5;float e=texture2D(fEbD,clamp(b,.002,.998)).r;if(e>=.99999)s=60.;else{vec4 h=fEbU*vec4(vec3(b,e)*2.-1.,1.);s=clamp(distance(h.xyz/h.w,wp),.01,60.);}}
   q=fEbM*vec4(wp+r*s,1.);if(q.w>0.)c+=min(texture2D(fEbT,clamp(q.xy/q.w*.5+.5,.002,.998)).rgb,vec3(12.));}
  c*=float(fEbN)*.25;return true;}
`;
// Kanten: in echt nie messerscharf, sie fangen das Licht. Der Abstand zur nächsten Aussenkante steht je Ecke im Netz (fk = 1 + Abstand), im Shader dreht
// sich dort die Fläche auf 2–4 mm zur Nachbarfläche. Nur wo zwei Flächen im Modell wirklich eine Aussenkante bilden, die Form bleibt gleich
const KANTE_V='attribute vec3 fk;varying vec3 vFk;\n',KANTE_F='varying vec3 vFk;uniform float fKr;\n',KANTE=`#include <normal_fragment_maps>
 if(vFk.x>.5){vec3 k=vFk-1.;float kd=min(k.x,min(k.y,k.z));if(kd<fKr){vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),kn=normalize(cross(px,py)),r1=cross(py,kn),r2=cross(kn,px);float dt=dot(px,r1);
  vec2 kg=kd==k.x?vec2(dFdx(vFk.x),dFdy(vFk.x)):kd==k.y?vec2(dFdx(vFk.y),dFdy(vFk.y)):vec2(dFdx(vFk.z),dFdy(vFk.z));vec3 aus=(r1*kg.x+r2*kg.y)*sign(dt);float al=length(aus);if(al>1e-9)normal=normalize(normal+aus/al*(1.-kd/fKr));}}`;
function kanten(g){const u=g.userData;if(u.fk)return;u.fk=1;const p=g.attributes.position;if(!p||g.index||p.count%3||p.count>1.2e6||p.isInterleavedBufferAttribute)return;const a=p.array,n=p.count/3,N=new Float32Array(n*3),E=new Map(),F=new Float32Array(n*9).fill(10),
  q=i=>(Math.round(a[i]*1000)*73856093^Math.round(a[i+1]*1000)*19349663^Math.round(a[i+2]*1000)*83492791)>>>0;let da=0;const EB=new Map(),ek=t=>{const x=N[t*3],y=N[t*3+1],z=N[t*3+2];return Math.round(x*200)*4e8+Math.round(y*200)*1e6+Math.round(z*200)*2e3+Math.round((x*a[t*9]+y*a[t*9+1]+z*a[t*9+2])*500)/1e3};
 // geht die Fläche hinter der Kante bündig weiter (zwei Schränke oder Wandstücke nebeneinander), ist es keine Kante
 const weiter=(t,e)=>{const b=t*9,B=b+((e+1)%3)*3,D=b+((e+2)%3)*3,L=EB.get(ek(t))||[];if(L.length>400)return true;const nx=N[t*3],ny=N[t*3+1],nz=N[t*3+2],ex=a[D]-a[B],ey=a[D+1]-a[B+1],ez=a[D+2]-a[B+2],l=Math.hypot(ex,ey,ez)||1,ox=(ey*nz-ez*ny)/l*.004,oy=(ez*nx-ex*nz)/l*.004,oz=(ex*ny-ey*nx)/l*.004;
  for(const w of[.25,.75]){const x=a[B]+ex*w+ox,y=a[B+1]+ey*w+oy,z=a[B+2]+ez*w+oz;for(const q2 of L){if(q2===t)continue;let in_=true;for(let c=0;c<3&&in_;c++){const P=q2*9+c*3,Q=q2*9+(c+1)%3*3,ux=a[Q]-a[P],uy=a[Q+1]-a[P+1],uz=a[Q+2]-a[P+2],vx=x-a[P],vy=y-a[P+1],vz=z-a[P+2];in_=(uy*vz-uz*vy)*nx+(uz*vx-ux*vz)*ny+(ux*vy-uy*vx)*nz>=0}if(in_)return true}}return false},HK2=[];
 for(let t=0;t<n;t++){const i=t*9,x1=a[i+3]-a[i],y1=a[i+4]-a[i+1],z1=a[i+5]-a[i+2],x2=a[i+6]-a[i],y2=a[i+7]-a[i+1],z2=a[i+8]-a[i+2],nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2,l=Math.hypot(nx,ny,nz);if(l<1e-9)continue;N[t*3]=nx/l;N[t*3+1]=ny/l;N[t*3+2]=nz/l;{const k=ek(t),L=EB.get(k);if(L)L.push(t);else EB.set(k,[t])}const h=[q(i),q(i+3),q(i+6)];
  for(let e=0;e<3;e++){const u1=h[(e+1)%3],u2=h[(e+2)%3],k=Math.min(u1,u2)*1048583+Math.max(u1,u2)%1048583,v=E.get(k);if(v===undefined){E.set(k,t*3+e);continue}
   const s=v/3|0,f=v%3,c=N[t*3]*N[s*3]+N[t*3+1]*N[s*3+1]+N[t*3+2]*N[s*3+2];if(c>.8||c<-.7)continue;/* Aussenkante: die Gegenecke liegt hinter der Fläche */const j=s*9+f*3,m=i+((e+1)%3)*3;if((a[j]-a[m])*N[t*3]+(a[j+1]-a[m+1])*N[t*3+1]+(a[j+2]-a[m+2])*N[t*3+2]>-1e-4)continue;HK2.push([t,e,s,f])}}
 for(const [t,e,s,f] of HK2){if(weiter(t,e)||weiter(s,f))continue;
   for(const [tt,ee] of[[t,e],[s,f]]){const b=tt*9,A=b+ee*3,B=b+((ee+1)%3)*3,D=b+((ee+2)%3)*3,ex=a[D]-a[B],ey=a[D+1]-a[B+1],ez=a[D+2]-a[B+2],le=ex*ex+ey*ey+ez*ez||1,wx=a[A]-a[B],wy=a[A+1]-a[B+1],wz=a[A+2]-a[B+2],w=(wx*ex+wy*ey+wz*ez)/le,hh=Math.hypot(wx-w*ex,wy-w*ey,wz-w*ez);for(let c2=0;c2<3;c2++)F[b+c2*3+ee]=1;F[b+ee*3+ee]=1+hh;da++}}
 if(da)g.setAttribute('fk',new T.BufferAttribute(F,3))}
// Zu jedem Material des Modells das feine Gegenstück; innen: gestrichene Wand, aussen: Verputz
const RAU=`float fh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float fn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const FM=new Map();
function fein(m,o,innen){if(!m||!m.isMeshStandardMaterial)return m;const V=C.vmC,rolle=k=>V.get(k)===m,nm=o.name||'';let a='';
 const ids=o.userData.ids;if(rolle('floor'))a=rolleHolz(o);else if(rolle('putz')||rolle('slab')||rolle('kamin'))a=innen?'wand':'putz';else if(rolle('tile'))a='platten';else if(rolle('glass')||nm==='form:glas'||nm.startsWith('plausi_glas')||nm==='gelaender_glas')a='glas';
 else if(nm.startsWith('form:B:')||nm==='form:lein')a='stoff';else if(/^form:P:(eiche|nuss)/.test(nm))a='furnier';else if(nm==='form:chrom')a='chrom';else if(nm==='form:spiegel')a='spiegel';else if(m.map&&m.map===C.vizTex().gras)a='rasen';
 const aussicht=a==='glas'&&innen&&rolle('glass'),k=m.uuid+a+(aussicht?'f':'')+(o.geometry.attributes.uv?'':'-');let f=FM.get(k);if(f){if(!a)f.color.copy(m.color);return f}
 f=a==='glas'?new T.MeshStandardMaterial({color:0,roughness:.02,metalness:0,transparent:true,opacity:aussicht?.72:.1,depthWrite:false,side:T.FrontSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}):m.clone();
 const setz=(x)=>Object.assign(f,x);
 if(a==='parkett'){setz({map:parkett(),normalMap:null,bumpMap:null,roughness:.34});f.color.set(0xffffff)}
 if(a==='furnier'){const h=rolle('floor');setz({map:furnier(),normalMap:null,roughness:.5});if(h)f.color.set(0xcfae84)}
 if(a==='wand'){setz({map:null,normalMap:null,bumpMap:korn(),bumpScale:.12,roughness:.92});f.color.set(rolle('kamin')?0xe6e3dd:0xf0eee9)}
 if(a==='putz'){setz({map:null,normalMap:null,bumpMap:korn(),bumpScale:1.2,roughness:.95});f.color.multiply(new T.Color(0xf3f1ed))}
 if(a==='platten'){setz({map:platten(),normalMap:null,roughness:.34});f.color.set(0xffffff)}
 if(a==='rasen'){setz({map:rasen(),bumpMap:korn(),bumpScale:3,roughness:1,transparent:false,opacity:1,depthWrite:true});f.color.set(0xffffff)}
 if(a==='stoff'){setz({bumpMap:gewebe(),bumpScale:.6,roughness:1})}
 if(a==='chrom'){setz({metalness:1,roughness:.12});f.color.set(0xd9dcdf)}
 if(a==='spiegel'){setz({metalness:1,roughness:.01,transparent:false,opacity:1});f.color.set(0xe9eeec)}
 f.userData.frolle=a;f.onBeforeCompile=schatten;f.customProgramCacheKey=()=>'fein';
 // Fassade: feines Korn und ganz leichte Wolkigkeit wie ein gestrichener Verputz; Stoff: Garn in zwei Tönen, weiche Dellen, am Rand heller
 if(a==='putz'||a==='wand'){const w=a==='wand';f.onBeforeCompile=sh=>{sh.uniforms.fKr={value:.004};schatten(sh);sh.fragmentShader=RAU+sh.fragmentShader.replace('#include <map_fragment>',`vec3 fw=(fCam*vec4(-vViewPosition,1.)).xyz;diffuseColor.rgb*=${w?'.985+.02*fn(fw*2.1)+.01*fn(fw*160.)':'.93+.035*fn(fw*.7)+.035*fn(fw*4.)+.07*fn(fw*230.)'};`)};f.customProgramCacheKey=()=>'fein'+a}
 if(a==='stoff'){f.onBeforeCompile=sh=>{schatten(sh);sh.fragmentShader=RAU+sh.fragmentShader.replace('#include <map_fragment>','vec3 fw=(fCam*vec4(-vViewPosition,1.)).xyz;diffuseColor.rgb*=.8+.26*fn(fw*vec3(420.,210.,420.))+.1*fn(fw*9.);').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 g0=vec3(fn(fw*7.+vec3(.4,0.,0.)),fn(fw*7.+vec3(0.,.4,0.)),fn(fw*7.+vec3(0.,0.,.4)))-fn(fw*7.);normal=normalize(normal-.22*(viewMatrix*vec4(g0,0.)).xyz);diffuseColor.rgb*=1.+.35*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);}`)};f.customProgramCacheKey=()=>'feinstoff'}
 // Dielen: Reihe und Stück aus der Lage in Metern, je Stück eigener Ausschnitt, Ton und Richtung, Fuge mit feiner Fase
 if(a==='parkett'){f.onBeforeCompile=sh=>{sh.uniforms.fM={value:new T.Vector2(2.4,.6)};schatten(sh);sh.fragmentShader='uniform vec2 fM;\n'+RAU+sh.fragmentShader.replace('#include <map_fragment>',`vec2 pm=vMapUv*fM;float pr=floor(pm.y/.14),ph=fh(vec3(pr,3.7,1.3)),pl=1.7,pu=pm.x/pl+ph*7.,pi0=floor(pu),pj=.24*(fh(vec3(pr,pi0,5.1))-.5),pj1=.24*(fh(vec3(pr,pi0+1.,5.1))-.5),pf=pu-pi0,pn=pi0,pa,pb;
  if(pf<pj){pn=pi0-1.;pa=pj-pf;pb=9.;}else if(pf>1.+pj1){pn=pi0+1.;pa=pf-1.-pj1;pb=9.;}else{pa=pf-pj;pb=1.+pj1-pf;}
  vec3 pz=vec3(fh(vec3(pr,pn,1.7)),fh(vec3(pn,pr,8.3)),fh(vec3(pr,pn,13.9)));float py=fract(pm.y/.14)*.14,pdq=min(py,.14-py),pdl=min(pa,pb)*pl;
  vec2 pt=vec2(pz.z>.5?pm.x:-pm.x,(py+pz.y*.46)*(pz.x>.5?1.:-1.));vec4 pc=textureGrad(map,vec2(pt.x/fM.x+pz.x,pt.y/fM.y),dFdx(vMapUv),dFdy(vMapUv));
  float pg=min(pdq,pdl);diffuseColor.rgb*=pc.rgb*(.86+.26*pz.y)*mix(vec3(1.),vec3(1.03,.985,.93),pz.x)*mix(.3,1.,smoothstep(.0003,.0011,pg));`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+.22*(.72-pc.g*1.6)+.1*(pz.z-.5),.2,.7);')};f.customProgramCacheKey=()=>'feinparkett'}
 // Rasen: dasselbe Bild in zwei Massstäben und gedreht gemischt, dazu grosse helle und dunkle Stellen, sonst sieht man die Kacheln
 if(a==='rasen'){f.onBeforeCompile=sh=>{schatten(sh);sh.fragmentShader=RAU+sh.fragmentShader.replace('#include <map_fragment>',`vec3 fw=(fCam*vec4(-vViewPosition,1.)).xyz;vec2 q2=mat2(.8,.6,-.6,.8)*vMapUv*.43;
  vec3 ra=texture2D(map,vMapUv).rgb,rb=texture2D(map,q2).rgb;float rk=smoothstep(.35,.65,fn(fw*.55)),rg=fn(fw*.16)*.6+fn(fw*.9)*.4;diffuseColor.rgb*=mix(ra,rb*1.05,rk)*(1.05+.8*rg)*mix(vec3(1.),vec3(1.12,1.02,.86),smoothstep(.5,.85,fn(fw*.31+7.)));`)};f.customProgramCacheKey=()=>'feinrasen'}
 f.needsUpdate=true;FM.set(k,f);return f}
// Baumkronen: dieselbe Form, aber aus Blättern statt aus einer glatten Fläche (Lücken und Farbe aus einem räumlichen Rauschen)
let AS=null;const belagStr=()=>AS||(AS=new T.MeshLambertMaterial({color:0x757678,map:karte(1024,1024,3.2,3.2,(()=>{const a=rausch(420,420,rng(21)),b=rausch(9,9,rng(22)),c=rausch(190,190,rng(23));return(u,v)=>{const m=150+100*Math.pow(a(u,v),1.5)+9*b(u,v)-30*c(u,v);return[m,m,m*.985]}})()),side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
const LB=new Map();const rinde=m=>LB.get(m)||LB.set(m,new T.MeshStandardMaterial({color:0x5b4a3c,roughness:1,bumpMap:korn(),bumpScale:2})).get(m);
function laub(m){if(LB.has(m))return LB.get(m);const f=new T.MeshStandardMaterial({color:m.color.clone().lerp(new T.Color(0x6f7f45),.45),roughness:.9,side:T.DoubleSide});LB.set(m,f);f.customProgramCacheKey=()=>'feinlaub';
 f.onBeforeCompile=sh=>{schatten(sh);sh.fragmentShader=RAU+sh.fragmentShader.replace('#include <map_fragment>','vec3 fw=(fCam*vec4(-vViewPosition,1.)).xyz;float f1=fn(fw*9.),f2=fn(fw*2.3),f3=fn(fw*26.);if(f1*.6+f3*.4<(gl_FrontFacing?.44:.3))discard;diffuseColor.rgb*=.45+.9*f2*f3+.35*f1;')};return f}
// Bäume in der Nähe: aus Zweigen mit Blättern in der Form der Krone (gleicher Standort, Radius und Höhe), weiter weg genügt die Krone von oben
const ZWEIG=()=>tx('zweig',()=>{const P=256,c=document.createElement('canvas');c.width=c.height=P;const g=c.getContext('2d'),r=rng(31);g.clearRect(0,0,P,P);for(let i=0;i<34;i++){const x=P*(.14+.72*r()),y=P*(.14+.72*r()),w=r()*2*PI,l=22+r()*12,h=.72+.4*r();g.save();g.translate(x,y);g.rotate(w);g.fillStyle=`rgb(${118*h|0},${146*h|0},${70*h|0})`;g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(0,-l*.62,l,0);g.quadraticCurveTo(0,l*.62,-l,0);g.fill();g.strokeStyle='rgba(190,205,130,.5)';g.lineWidth=1.2;g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke();g.restore()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter/* verkleinerte Stufen liessen ferne Kronen verschwinden, glatt wird es durch das Mitteln */;return t});
const BL=new WeakMap();function blaetter(g){let q=BL.get(g);if(q)return q;const r=rng(77),p=g.attributes.position,N=5200,P=[],n=[],u=[],a=new V3(),b=new V3(),c=new V3(),d=new V3();
 for(let i=0;i<N;i++){a.fromBufferAttribute(p,r()*p.count|0);const k=.5+.5*Math.pow(r(),.45);a.multiplyScalar(k);a.x+=(r()-.5)*.08;a.y+=(r()-.5)*.08;a.z+=(r()-.5)*.08;b.set(r()-.5,r()-.5,r()-.5).normalize();c.set(r()-.5,r()-.5,r()-.5).cross(b).normalize();d.copy(a).normalize().multiplyScalar(1.4).add(new V3(r()-.5,r()-.2,r()-.5)).normalize();const s=.05+.035*r();
  for(const [x,y] of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){P.push(a.x+s*(x*b.x+y*c.x),a.y+s*(x*b.y+y*c.y),a.z+s*(x*b.z+y*c.z));n.push(d.x,d.y,d.z);u.push((x+1)/2,(y+1)/2)}}
 q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(n,3));q.setAttribute('uv',new T.Float32BufferAttribute(u,2));BL.set(g,q);return q}
const BM=new Map();function blattwerk(m){let f=BM.get(m);if(f)return f;f=new T.MeshStandardMaterial({color:m.color.clone().lerp(new T.Color(0xffffff),.72),map:ZWEIG(),alphaTest:.45,roughness:.75,side:T.DoubleSide});BM.set(m,f);f.customProgramCacheKey=()=>'feinblatt';
 f.onBeforeCompile=sh=>{schatten(sh);sh.fragmentShader=RAU+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n vec3 fw=(fCam*vec4(-vViewPosition,1.)).xyz;diffuseColor.rgb*=.75+.6*fn(fw*1.7);').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')};return f}
// Boden, Treppe und Türen teilen sich ein Material: Boden liegt (Parkett), der Rest ist Furnier
function rolleHolz(o){const g=o.geometry;if(g.userData.fholz)return g.userData.fholz;const id=o.userData.ids&&o.userData.ids.find(i=>i),r=C.M.rooms.some(r=>r.id===id);return g.userData.fholz=r?'parkett':'furnier'}
// Laufrichtung: Dielen längs der langen Raumseite, Tür- und Treppenmaserung längs; Netze ohne Textur-Lage bekommen eine
function lage(o){const g=o.geometry,u=g.userData;kanten(g);if(u.fuv)return;u.fuv=1;if(!g.attributes.uv){if(!g.attributes.normal)g.computeVertexNormals();const q=g.index?null:C.boxUV;if(q)q(g);return}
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
function vorbereiten(cam,o){const z={fest:[],glas:[],fenster:[],lampen:[],exp:1,cam,auge:new V3().setFromMatrixPosition(cam.matrixWorld),sc:o.sc||C.scene,m3:o.m3||C.model3,hell:hell()};const RL=C.render.sonne(),dirS=RL.dir;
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

// Halme im Rasen nahe der Kamera (bis 16 m, je näher desto dichter), nur wo im Modell oben Rasen liegt: nicht auf Strasse, Platten oder im Haus
const GRAS=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide});GRAS.onBeforeCompile=sh=>{schatten(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')};GRAS.customProgramCacheKey=()=>'feingras';
function halme(z,cam){let G=null;z.sc.traverse(o=>{if(!G&&o.isMesh&&o.visible&&o.material&&o.material.map&&o.material.map===C.vizTex().gras)G=o});if(!G)return;const R=16,auge=z.auge,alle=[];z.sc.traverse(o=>{if(o.isMesh&&o.visible&&!o.isInstancedMesh&&!(o.parent&&o.parent.name==='baeume'))alle.push(o)});
 const fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)),r=rng(41),P=[],N=[],F=[],D=.8,q=new V3(),ab=new V3(0,-1,0),sicht=new T.Sphere(new V3(),D);
 const cell=[];for(let i=-R/D;i<R/D;i++)for(let j=-R/D;j<R/D;j++){const x=auge.x+(i+.5)*D,y=auge.z+(j+.5)*D,d=Math.hypot(x-auge.x,y-auge.z);if(d>R)continue;q.set(x,auge.y+4,y);RC.set(q,ab);RC.near=0;RC.far=40;const tief=RC.intersectObject(G,false)[0];if(!tief)continue;sicht.center.copy(tief.point);if(!fr.intersectsSphere(sicht))continue;cell.push([x,y,d])}
 // je Feld vier Punkte prüfen: die Ecken eines Felds an der Strasse bleiben frei
 for(const [x,y,d] of cell){for(let a=0;a<2;a++)for(let b=0;b<2;b++){const cx=x+(a-.5)*D/2,cy=y+(b-.5)*D/2,h=[[-.24,-.24],[.24,-.24],[-.24,.24],[.24,.24]].map(([u,v])=>{q.set(cx+u*D,auge.y+4,cy+v*D);RC.set(q,ab);RC.near=0;RC.far=40;const t=RC.intersectObjects(alle,false)[0];return t&&t.object===G?t.point.y:null});if(h.some(v=>v===null))continue;
   const n=Math.min(700,Math.round(2600*D*D/4*Math.min(1,14/(2+d*d*.55))+22));for(let i=0;i<n;i++){const u=r(),v=r(),px=cx+(u-.5)*D/2,py=cy+(v-.5)*D/2,py0=(h[0]*(1-u)+h[1]*u)*(1-v)+(h[2]*(1-u)+h[3]*u)*v,w=r()*6.283,l=(.025+.045*r())*(1+d*.03),br=(.0016+.0014*r())*(1+d*.16),nx=Math.cos(w),ny=Math.sin(w),k=(r()-.5)*l*1.3,m=(r()-.5)*l*1.3,t=r()<.07?1:0,g=.7+.6*r();
     P.push(px-nx*br,py0-.004,py-ny*br,px+nx*br,py0-.004,py+ny*br,px+k,py0+l,py+m);for(let e=0;e<3;e++)N.push(k*2,.08,m*2);const f=t?[.3,.27,.13]:[.105*g,.185*g,.045*g];F.push(f[0]*.45,f[1]*.45,f[2]*.45,f[0]*.45,f[1]*.45,f[2]*.45,f[0]*1.25,f[1]*1.25,f[2]*1.25)}}}
 if(!P.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(F,3));const o=new T.Mesh(g,GRAS);o.name='fein-halme';o.receiveShadow=true;o.frustumCulled=false;z.halme=o}
// Welche ebenen Flächen spiegeln im Bild am meisten? Strahlen durch ein Raster, je Treffer der Anteil, der wirklich spiegelt
// knapp = langsamer Rechner mit wenig Zeit: nur echte Spiegel, denn bei ein paar Durchgängen wären Boden und Fronten bloss Rauschen
function ebenen(z,cam,knapp){if(!z.innen)halme(z,cam);z.eb=[];const E=new Map(),pos=new V3().setFromMatrixPosition(cam.matrixWorld),alle=z.fest.concat(z.glas),NX=24,NY=16;
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const d=new V3((i+.5)/NX*2-1,(j+.5)/NY*2-1,.5).unproject(cam).sub(pos).normalize();RC.set(pos,d);RC.near=.05;RC.far=80;
  for(const t of RC.intersectObjects(alle,false).slice(0,4)){if(!t.face)break;const n=t.face.normal.clone().transformDirection(t.object.matrixWorld),c=-n.dot(d),mt=[].concat(t.object.material),f=fein(mt[t.face.materialIndex||0]||mt[0],t.object,z.innen),glas=f.userData&&f.userData.frolle==='glas';
   if(c>.01&&f.roughness<.45&&t.object.geometry.attributes.normal){const w=-n.dot(t.point),k=[n.x,n.y,n.z].map(v=>Math.round(v*50)).join()+','+Math.round(w*100),F0=f.metalness>.5?.9:.04,g=(F0+(1-F0)*Math.pow(1-c,5))*(1-f.roughness);
    let e=E.get(k);if(!e)for(const o of[-1,1])e=e||E.get(k.replace(/-?\d+$/,v=>+v+o));if(!e){e={n,w,g:0,sp:f.metalness>.5&&f.roughness<.05};E.set(k,e)}e.g+=g}
   if(!glas)break}}
 const L=[...E.values()].filter(e=>e.g>.12&&(e.sp||!knapp)).sort((a,b)=>b.g-a.g).slice(0,S.langsam?2:4);z.eb=L.map(e=>new T.Vector4(e.n.x,e.n.y,e.n.z,e.w));z.ebG=L.map(e=>+e.g.toFixed(2))}
// Die Kamera an der Ebene gespiegelt; alles hinter der Ebene ist abgeschnitten (schräge vordere Bildebene)
const EC=new T.PerspectiveCamera();EC.matrixAutoUpdate=false;EC.matrixWorldAutoUpdate=false;
function spiegelKamera(cam,e){const M=cam.matrixWorld.elements,n=new V3(e.x,e.y,e.z),sp=i=>{const v=new V3(M[i],M[i+1],M[i+2]);return v.addScaledVector(n,-2*v.dot(n))},x=sp(0).negate(),y=sp(4),q=sp(8),p=new V3(M[12],M[13],M[14]);p.addScaledVector(n,-2*(p.dot(n)+e.w));
 EC.matrixWorld.makeBasis(x,y,q).setPosition(p);EC.matrixWorldInverse.copy(EC.matrixWorld).invert();EC.projectionMatrix.copy(cam.projectionMatrix);const P=EC.projectionMatrix.elements;P[8]=-P[8];
 const pl=new T.Plane(n.clone(),e.w-.002).applyMatrix4(EC.matrixWorldInverse),c=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),v=new T.Vector4((Math.sign(c.x)+P[8])/P[0],(Math.sign(c.y)+P[9])/P[5],-1,(1+P[10])/P[14]);c.multiplyScalar(2/c.dot(v));P[2]=c.x;P[6]=c.y;P[10]=c.z+1;P[14]=c.w;
 EC.projectionMatrixInverse.copy(EC.projectionMatrix).invert();U.fEbM.value.multiplyMatrices(EC.projectionMatrix,EC.matrixWorldInverse);U.fEbU.value.copy(U.fEbM.value).invert();return EC}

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
 if(q.n)stellS(L.spots[0],q.pkt(u[3],u[4]),q.n,HF.map(v=>v*q.L*q.A/q.w));else stellS(L.spots[0],q.p.clone().add(new V3((u[3]-.5)*.5,0,(u[4]-.5)*.5)),new V3(.9*(hal(i+11,17)-.5),-1,.9*(hal(i+11,19)-.5)).normalize(),HF.map(v=>v*q.I*1.6/q.w));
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
// Sichtbarer Himmel: derselbe Verlauf, feiner aufgelöst und mit leichten Schönwetterwolken. Licht und Spiegelung am Boden rechnen weiter ohne sie
let HB=null,HBK='';const WOLKE=new T.ShaderMaterial({uniforms:{a:{value:null},t:{value:1}},vertexShader:VS,fragmentShader:`uniform sampler2D a;uniform float t;varying vec2 q;${RAU}
 float fb(vec3 p){float s=0.,w=.5;for(int i=0;i<6;i++){s+=w*fn(p);p=p*2.03+vec3(3.1,1.7,9.2);w*=.5;}return s;}
 void main(){vec3 c=texture2D(a,q).rgb;float e=(q.y-.5)*3.14159265,p=(q.x-.5)*6.2831853,y=sin(e);if(y>.015){vec2 d=vec2(cos(p),sin(p))*cos(e)/(y+.09);vec3 w=vec3(d*vec2(.55,.8)+7.3,2.);w.xy+=.5*vec2(fb(w*1.3),fb(w*1.3+5.));float n=fb(w),k=smoothstep(.5,.78,n)*smoothstep(.015,.16,y),u=fb(w+vec3(.09,.05,.1));
  vec3 hell=vec3(1.5,1.5,1.52)*t*mix(1.,.72,smoothstep(.45,.85,u)*k);c=mix(c,hell,k*.8);}gl_FragColor=vec4(c,1.);}`,depthTest:false,depthWrite:false,toneMapped:false});
function wolken(z){const h=himmel(z);if(HB&&HBK===HK)return HB.texture;HBK=HK;const w=S.langsam?2048:3072;if(!HB||HB.width!==w){if(HB)HB.dispose();HB=ziel(w,w/2,T.HalfFloatType,false);HB.texture.mapping=T.EquirectangularReflectionMapping}else{const t=HB;HB=ziel(w,w/2,T.HalfFloatType,false);HB.texture.mapping=T.EquirectangularReflectionMapping;t.dispose()}
 WOLKE.uniforms.a.value=h;WOLKE.uniforms.t.value=z.tag;quad(WOLKE,HB);return HB.texture}
function um(z,fn){holeU(z);const sc=z.sc,rd=C.renderer,alt=[],set=(o,k,v)=>{alt.push([o,k,o[k]]);o[k]=v};
 sc.traverse(o=>{if(o.isLight){if(o.visible)set(o,'visible',false);return}if(o.isLine||o.isLineSegments||o.isSprite||o.isPoints){if(o.visible)set(o,'visible',false);return}if(!o.isMesh||!o.visible)return;const m=o.material;if(Array.isArray(m)){set(o,'material',m.map(q=>fein(q,o,z.innen)));return}
  if(o.parent&&o.parent.name==='baeume'&&(m.isMeshLambertMaterial||m.isMeshStandardMaterial)){const nah=o.geometry.type!=='CylinderGeometry'&&o.getWorldPosition(new V3()).distanceTo(z.auge)<160;if(nah)set(o,'geometry',blaetter(o.geometry));set(o,'material',o.geometry.type==='CylinderGeometry'?rinde(m):nah?blattwerk(m):laub(m));return}
  if(o.name==='strassen'&&m.isMeshLambertMaterial){lage(o);set(o,'material',belagStr());return}
  if(m.isMeshStandardMaterial){lage(o);const f=fein(m,o,z.innen);set(o,'material',f);
   if(m===C.vmC.get('glass')){set(o,'castShadow',true);const L=lichter();set(o,'onBeforeShadow',(r,ob,c,sc2,g,dm)=>{if(!L.himmel.some(l=>l.shadow.camera===sc2)||!z.innen){dm.colorWrite=false;dm.depthWrite=false}});set(o,'onAfterShadow',(r,ob,c,sc2,g,dm)=>{dm.colorWrite=true;dm.depthWrite=true})}
   else if(!m.transparent&&!o.castShadow&&o.parent===z.m3)set(o,'castShadow',true)}});
 // erfundene Bäume und Weg der einfachen Darstellung nur ohne Gelände
 if(sc.getObjectByName('gelaende')){const d=sc.getObjectByName('deko');if(d&&d.visible)set(d,'visible',false)}
 set(sc,'background',wolken(z));set(sc,'fog',null);set(sc,'environment',z.env||sc.environment);set(sc,'environmentIntensity',1);set(sc,'backgroundIntensity',z.innen?.6:2.1);
 const au=rd.shadowMap.autoUpdate;sc.add(LI);if(z.halme)sc.add(z.halme);LI.traverse(o=>{if(o.isLight)o.visible=true});rd.shadowMap.needsUpdate=true;
 try{return fn()}finally{sc.remove(LI);if(z.halme)sc.remove(z.halme);for(const [o,k,v] of alt.reverse())o[k]=v;rd.shadowMap.autoUpdate=au;rd.shadowMap.needsUpdate=true;rd.setRenderTarget(null)}}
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
// Durchgänge mitteln
const MIX=new T.ShaderMaterial({uniforms:{a:{value:null},b:{value:null},k:{value:1},aus:{value:0},n:{value:0}},vertexShader:VS,fragmentShader:`uniform sampler2D a,b;uniform float k,n,aus;varying vec2 q;
 void main(){vec4 m=min(max(texture2D(b,q),0.),vec4(60.));if(aus>0.)/* feine Ritzen zwischen Dreiecken blitzen in einzelnen Durchgängen hell auf */m.rgb=min(m.rgb,n<4.?vec3(3.):4.*texture2D(a,q).rgb+.25);gl_FragColor=k>=1.?m:mix(texture2D(a,q),m,k);}`,depthTest:false,depthWrite:false,toneMapped:false});
const AUS=new T.ShaderMaterial({uniforms:{a:{value:null},x:{value:1},sf:{value:0},px:{value:new T.Vector2()},w:{value:new V3(1,1,1)}},vertexShader:VS,fragmentShader:`uniform sampler2D a;uniform float x,sf;uniform vec2 px;uniform vec3 w;varying vec2 q;
 vec3 kurve(vec3 c){c*=x*w;float l=max(max(c.r,c.g),c.b);const float s=.5;if(l<s)return c;float n=1.-(1.-s)*(1.-s)/(l+1.-2.*s);c*=n/l;return mix(c,vec3(n),1.-1./(.18*(l-n)+1.));}
 // etwas mehr Tiefe, wie ein entwickeltes Foto: Schatten dunkler, Lichter bleiben
 vec3 tiefe(vec3 c){vec3 g=pow(max(c,0.),vec3(1./2.2));g=mix(g,g*g*(3.-2.*g),.45);return pow(g,vec3(2.2));}
 void main(){vec3 c=tiefe(kurve(texture2D(a,q).rgb));if(sf>0.){vec3 u=vec3(0.);for(int i=0;i<4;i++){vec2 d=i==0?vec2(px.x,0.):i==1?vec2(-px.x,0.):i==2?vec2(0.,px.y):vec2(0.,-px.y);u+=tiefe(kurve(texture2D(a,q+d).rgb));}c=max(c+clamp((c-u*.25)*sf,-.06,.06),0.);}gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,depthTest:false,depthWrite:false,toneMapped:false});
const quad=(m,ziel)=>{const rd=C.renderer;QM.material=m;rd.setRenderTarget(ziel);rd.render(QS,QC);rd.setRenderTarget(null)};
const ziel=(w,h,t,d)=>new T.WebGLRenderTarget(w,h,{type:t,depthBuffer:d,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
const mitTiefe=z=>{z.depthTexture=new T.DepthTexture(z.width,z.height,T.FloatType);z.depthTexture.minFilter=z.depthTexture.magFilter=T.NearestFilter;return z};
let PU=null;function puffer(w,h){if(PU&&PU.w===w&&PU.h===h)return PU;if(PU)for(const k of ['bild','a','b','sp'])if(PU[k])PU[k].dispose();return PU={w,h,bild:mitTiefe(ziel(w,h,T.HalfFloatType,true)),a:ziel(w,h,T.FloatType,false),b:ziel(w,h,T.FloatType,false)}}
let MESS=null;// Belichtung wie eine Kamera: mittlere Helligkeit des Bildes
function belichtung(z,P,fenster){// aussen fest: eine besonnte weisse Wand ist fast weiss
 if(!z.innen){z.exp=1.15*PI/(.8*(11*z.sE+3.1*z.tag))*Math.pow(z.tag,.35);return}
 MESS=MESS||ziel(48,32,T.FloatType,false);MIX.uniforms.b.value=P.a.texture;MIX.uniforms.k.value=1;MIX.uniforms.aus.value=0;quad(MIX,MESS);const d=new Float32Array(48*32*4);C.renderer.readRenderTargetPixels(MESS,0,0,48,32,d);const L=[];
 for(let y=0;y<32;y++)for(let x=0;x<48;x++){if(fenster){const u=(x+.5)/48,v=1-(y+.5)/32;if(u<fenster[0]||u>fenster[2]||v<fenster[1]||v>fenster[3])continue}const k=(y*48+x)*4,l=.2126*d[k]+.7152*d[k+1]+.0722*d[k+2];if(l>0)L.push(l)}
 L.sort((a,b)=>a-b);const n=L.length;if(!n)return;const m=Math.exp(L.slice(n*.2|0,n*.85|0).reduce((s,v)=>s+Math.log(v),0)/Math.max(1,(n*.85|0)-(n*.2|0)));z.exp=Math.min((z.pfad?.39:.34)/m,16)*Math.pow(Math.min(1,z.tag+(z.lampen.length?.8:.15)),.35)}
// i von k: nur dieser waagrechte Streifen (langsamer Rechner: kurze Häppchen, dazwischen bleibt das CAD bedienbar). Die Schatten rechnet der erste Streifen
function schritt(z,cam,P,n,i=0,k=1){const rd=C.renderer,E=cam.projectionMatrix.elements,a8=E[8],a9=E[9];E[8]+=(hal(n+1,2)-.5)*2/P.w;E[9]+=(hal(n+1,3)-.5)*2/P.h;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();U.fCam.value.copy(cam.matrixWorld);z.P=cam.projectionMatrix.clone();
 const y0=Math.floor(P.h*i/k),y1=Math.floor(P.h*(i+1)/k);P.bild.scissorTest=k>1;P.bild.scissor.set(0,y0,P.w,y1-y0);
 const eb=z.eb||[];if(eb.length&&!P.sp){const q=P.w*P.h>3e6||S.langsam?.5:1;P.sp=ziel(Math.round(P.w*q),Math.round(P.h*q),T.HalfFloatType,true);P.sp.depthTexture=new T.DepthTexture(P.sp.width,P.sp.height,T.FloatType);P.sp.depthTexture.minFilter=P.sp.depthTexture.magFilter=T.NearestFilter}
 const nurSonne=[];try{um(z,()=>{licht(z,n);/* mit verfolgten Strahlen bleiben hier nur Sonne und Glanz; die Spiegelbilder brauchen das ganze Licht */if(z.pfad)nurSonne.push(...LL.spots,...LL.himmel);const nur=()=>nurSonne.forEach(l=>l.intensity=0);if(!eb.length){nurSonne.forEach(l=>l.shadow.autoUpdate=false);nur()}
  if(eb.length){const j=n%eb.length;if(i===0){const e=eb[j],k=spiegelKamera(cam,e);U.fEbN.value=0;U.fEbT.value=U.fEbD.value=null;U.fCam.value.copy(k.matrixWorld);rd.setRenderTarget(P.sp);rd.render(z.sc,k);U.fCam.value.copy(cam.matrixWorld);rd.shadowMap.autoUpdate=false}
   eb.forEach((e,q)=>U.fEb.value[q].copy(e));U.fEbN.value=eb.length;U.fEbI.value=j;U.fEbF.value=Math.floor(n/eb.length)%1021;U.fEbT.value=P.sp.texture;U.fEbD.value=P.sp.depthTexture}
  nur();if(i>0){rd.shadowMap.autoUpdate=false;rd.shadowMap.needsUpdate=false}rd.setRenderTarget(P.bild);rd.render(z.sc,cam)})}finally{nurSonne.forEach(l=>l.shadow.autoUpdate=true);U.fEbN.value=0;U.fEbT.value=U.fEbD.value=null;E[8]=a8;E[9]=a9;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
 if(i<k-1)return;
 MIX.uniforms.a.value=P.a.texture;MIX.uniforms.b.value=P.bild.texture;MIX.uniforms.k.value=1/(n+1);MIX.uniforms.aus.value=z.pfad?1:0;MIX.uniforms.n.value=n;quad(MIX,P.b);[P.a,P.b]=[P.b,P.a]}
// Nur die Farben der Oberflächen (ohne Licht) mit Tiefe, leicht versetzt für glatte Kanten; Glas dämpft, was dahinter liegt
const HELL=new T.AmbientLight(0xffffff,PI);function farben(z,cam,Z,n){const rd=C.renderer,E=cam.projectionMatrix.elements,a8=E[8],a9=E[9],cc=rd.getClearColor(new T.Color()),ca=rd.getClearAlpha();E[8]+=(hal(n+1,2)-.5)*2/Z.width;E[9]+=(hal(n+1,3)-.5)*2/Z.height;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();U.fCam.value.copy(cam.matrixWorld);const PM=cam.projectionMatrix.clone();
 try{um(z,()=>{licht(z,0);LL.sonne.intensity=0;for(const l of[...LL.spots,...LL.himmel])l.intensity=0;rd.shadowMap.autoUpdate=false;rd.shadowMap.needsUpdate=false;z.sc.background=null;z.sc.add(HELL);U.fAlb.value=1;rd.setClearColor(0,0);try{rd.setRenderTarget(Z);rd.clear();rd.render(z.sc,cam)}finally{U.fAlb.value=0;z.sc.remove(HELL)}})}finally{rd.setClearColor(cc,ca);E[8]=a8;E[9]=a9;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}return PM}
const PLUS=new T.ShaderMaterial({uniforms:{a:{value:null},b:{value:null}},vertexShader:VS,fragmentShader:'uniform sampler2D a,b;varying vec2 q;void main(){gl_FragColor=vec4(texture2D(a,q).rgb+texture2D(b,q).rgb,1.);}',depthTest:false,depthWrite:false,toneMapped:false});
const hell=()=>{const K=C.kamera&&C.kamera.an;return K?Math.pow(2,K.hell||0):1};
function zeigen(z,P,ziel=null){AUS.uniforms.a.value=P.a.texture;AUS.uniforms.x.value=z.exp*(z.sc===C.scene?hell():z.hell);AUS.uniforms.w.value.fromArray(z.weiss||[1,1,1]);AUS.uniforms.sf.value=.7;AUS.uniforms.px.value.set(1/P.w,1/P.h);quad(AUS,ziel)}
const geht=()=>{const r=C.renderer;return r.capabilities.isWebGL2!==false&&r.extensions.has('EXT_color_buffer_float')&&r.extensions.has('OES_texture_float_linear')};
const frei=z=>{if(z&&z.halme)z.halme.geometry.dispose();if(z&&z.rt)z.rt.dispose()};

/* ---------- Am Bildschirm: nur im Stillstand ---------- */
function schluessel(){const c=C.cam,r=C.renderer.domElement,K=C.kamera&&C.kamera.an,s=C.sun.position;return[...c.matrixWorld.elements,...c.projectionMatrix.elements].map(v=>v.toFixed(4)).join()+[r.width,r.height,C.model3.uuid,C.VER,s.x.toFixed(2),s.y.toFixed(2),s.z.toFixed(2),K&&K.kunst,C.sel||'',C.scene.children.length].join()}
function anzeige(t){let e=document.getElementById('feinst');if(!t){if(e)e.style.display='none';return}if(!e){e=document.createElement('div');e.id='feinst';e.style.cssText='position:absolute;right:10px;bottom:10px;z-index:3;background:rgba(255,255,255,.88);border-radius:6px;padding:3px 9px;font-size:12px;color:#333;pointer-events:none';C.host.appendChild(e)}e.style.display='';e.textContent=t}
const darf=()=>S.an&&!S.langsam&&!(C.untersicht&&C.untersicht.aktiv())&&C.viz&&!C.secOn&&!C.cutTop&&!(C.render&&(C.render.beschaeftigt()||window.__render.on))&&!C.sel&&!(C.hl&&C.hl.size)&&geht();
function ende(){fertigWeg();if(S.z){frei(S.z);S.z=null;anzeige('')}S.n=0}
const EINS=new Float32Array(4);
// Kameraansicht im Raum (Christian 26.12.2026: das Bild am Bildschirm hatte noch das alte Licht): ruht die Maus, rechnet nebenher dasselbe Bild wie beim
// Speichern, mit verfolgtem Licht, und ersetzt danach das Bild am Bildschirm. Jede Bewegung und jede Änderung am Modell bricht ab
const NEBEN=40,ZB=new T.ShaderMaterial({uniforms:{a:{value:null}},vertexShader:VS,fragmentShader:'uniform sampler2D a;varying vec2 q;void main(){gl_FragColor=texture2D(a,q);}',depthTest:false,depthWrite:false,toneMapped:false});
function fertigWeg(){if(S.neben)S.neben.weg=true;S.neben=null;if(S.vb){S.vb.dispose();S.vb=null}}
function verfolgtZeigen(){const h=hell(),rd=C.renderer;if((S.vb||S.neben)&&S.vh!==h){fertigWeg();S.vt=performance.now()}
 if(S.vb){if(rd.info.render.frame!==S.fr){ZB.uniforms.a.value=S.vb;quad(ZB,null);S.fr=rd.info.render.frame}return true}
 if(S.neben||S.n<NEBEN||!S.z.innen||!(C.kamera&&C.kamera.an)||C.fein.pfad===false||S.ohne||performance.now()-(S.vt||0)<RUHE)return false;
 const D=rd.getDrawingBufferSize(new T.Vector2()),o=S.neben={weg:false};S.vh=h;let J;(async()=>{try{J=auftrag(C.cam,D.x,D.y);const c=await J.lauf({ms:S.nebenMs||60000,genug:1,ruhig:()=>true,ab:()=>o.weg,fortschritt:f=>{if(!o.weg)anzeige('Licht wird gerechnet … '+Math.round(f*100)+' %')}});
   if(o.weg)return;if(!c||!c.verfolgt){anzeige('');S.neben=null;S.vt=Infinity;return}const t=new T.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;S.vb=t;S.neben=null;S.fr=-1;anzeige('');C.wake3&&C.wake3()}
  catch(e){console.warn('Verfolgtes Licht am Bildschirm geht nicht',e);C.fein.pfad=false;if(!o.weg){anzeige('');S.neben=null}}finally{if(J)J.frei()}})();return false}
// Kurze Probe, einmal: eine kleine, rechenlastige Fläche. Eine Grafikkarte braucht dafür wenige ms, ein Rechner ohne sie ein Vielfaches. Dann bleibt am Bildschirm das schnelle Bild, ohne dass es je gewartet hat
function probe(){if(S.probe!==undefined)return S.probe;const rd=C.renderer,Z=ziel(384,384,T.FloatType,false),m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 q;void main(){vec3 c=vec3(q,.5);for(int i=0;i<160;i++)c=fract(sin(c.yzx*12.9+c)*43.7);gl_FragColor=vec4(c,1.);}',depthTest:false,depthWrite:false,toneMapped:false});
 let t=0;for(let i=0;i<2;i++){t=performance.now();quad(m,Z);rd.readRenderTargetPixels(Z,0,0,1,1,EINS);t=performance.now()-t}/* der erste Durchgang übersetzt noch */Z.dispose();m.dispose();S.probe=t;if(t>25)S.langsam=S.ohne=true;return t}
H.frame3.push(()=>{if(!darf()){ende();S.key='';return false}C.cam.updateMatrixWorld();const k=schluessel(),t=performance.now();if(k!==S.key){S.key=k;S.t=t;ende();return false}if(t-S.t<RUHE)return false;if(S.probe===undefined){probe();if(S.langsam)return false}
 const rd=C.renderer,D=rd.getDrawingBufferSize(new T.Vector2());
 try{const P=puffer(D.x,D.y);if(!S.z){const z=S.z=vorbereiten(C.cam,{});S.n=0;S.da=0;bereitmachen(z,C.cam,P.bild).then(()=>{if(S.z===z){S.da=1;C.wake3&&C.wake3()}}).catch(e=>{console.error('Feines Bild',e);S.an=false})}
  if(!S.da)return false;if(S.da===1){umgebung(S.z);ebenen(S.z,C.cam);S.da=2}if(verfolgtZeigen())return true;const ruht=!!S.neben;/* solange das verfolgte Licht rechnet, nicht auch noch verfeinern: beides zusammen dauerte fast doppelt so lange */
  if(S.n<N_BILD&&!ruht){const t1=performance.now();schritt(S.z,C.cam,P,S.n++);
   // schafft die Grafikkarte einen Durchgang nicht in 0.2 s, bleibt am Bildschirm das schnelle Bild: Klicks sollen nie warten. Bild speichern und Planblatt rechnen trotzdem schön
   if(S.gemessen<4){rd.readRenderTargetPixels(P.a,0,0,1,1,EINS);const d=performance.now()-t1;/* die ersten übersetzen noch und dauern auch auf schnellen Rechnern lange: es zählt der schnellste, über Ansichten hinweg */S.schnellste=Math.min(S.schnellste||1e9,d);if(++S.gemessen===4&&S.schnellste>(S.grenze||200)){S.langsam=true;ende();return false}}
   if([1,4,12,40,120,N_BILD].includes(S.n))belichtung(S.z,P);
   // die ersten Durchgänge nicht zeigen, sie flackern
   if(S.n>=12){zeigen(S.z,P);S.fr=rd.info.render.frame}if(!S.neben)anzeige(S.n<N_BILD?'Bild wird feiner … '+Math.round(S.n/N_BILD*100)+' %':'')}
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
 const P={w:W,h:Hh,bild:mitTiefe(ziel(W,Hh,T.HalfFloatType,true)),a:ziel(W,Hh,T.FloatType,false),b:ziel(W,Hh,T.FloatType,false)};let weg=false;
 const frei_=()=>{if(weg)return;weg=true;frei(z);if(z.weg)z.weg.frei();for(const k of ['bild','a','b','sp'])if(P[k])P[k].dispose();const da=new Set();C.scene.traverse(q=>q.geometry&&da.add(q.geometry));A.sc.traverse(q=>{if(q.geometry&&!da.has(q.geometry))q.geometry.dispose()})};
 // Das zurückgeworfene Licht: so viele Strahlen, wie die Zeit erlaubt, dann glätten und mit den Farben verrechnen
 async function verfolgen(q,L,ms){const w=z.weg,N=q.strahlen||N_STRAHL,t0=performance.now();let k=4,je=0;
  while(w.n<N&&(w.n<8||performance.now()-t0<ms)){if(q.ab&&q.ab())return false;if(w.n>=8&&q.halt&&q.halt())break;const t1=performance.now();for(let i=0;i<k;i++){const ruhig=q.ruhig&&q.ruhig();while(q.ruhig&&q.ruhig()&&performance.now()-HAND<350){if(q.ab&&q.ab())return false;await warte(120)}w.schritt(i,k);if(k>1||w.n%4===0)await fertig();if(ruhig)await warte(20);if(q.ab&&q.ab())return false}
   je=performance.now()-t1;if(w.n===1)L.push('Strahl 1 '+Math.round(je));else k=Math.max(1,Math.min(64,Math.ceil(je/(q.haeppchen||150))));/* kein Häppchen über etwa 0.15 s */
   if(q.fortschritt){const m=(performance.now()-t0)/w.n,soll=Math.min(N,Math.max(8,ms/m));q.fortschritt(.4+.55*Math.min(1,w.n/soll),Math.max(0,(soll-w.n)*m/1000)+1)}}
  await fertig();L.push(w.n+' Strahlen '+Math.round(performance.now()-t0));const li=w.glatt(),lf=w.lichtfarbe(li);if(!lf)return'geht nicht';w.weiss(lf.map((v,j)=>Math.pow(v,-.9)/(z.weiss||[1,1,1])[j]));/* nur das Licht im Raum; auf Spiegelungen gerechnet wurden schwarze Rahmen und Fronten blau */const F=mitTiefe(ziel(W,Hh,T.HalfFloatType,true));let x=ziel(W,Hh,T.FloatType,false),y=ziel(W,Hh,T.FloatType,false);
  try{for(let j=0;j<16;j++){const PM=farben(z,cam,F,j);w.farbig(li,F.texture,F.depthTexture,PM,x.texture,y,1/(j+1));[x,y]=[y,x];await fertig();if(q.ab&&q.ab())return false}
   PLUS.uniforms.a.value=P.a.texture;PLUS.uniforms.b.value=x.texture;quad(PLUS,P.b);[P.a,P.b]=[P.b,P.a];await fertig()}finally{for(const e of[F,x,y])e.dispose()}L.push('fertig '+Math.round(performance.now()-t0));return true}
 return{W:WB,H:HB,frei:frei_,async lauf(q={}){/* innen das ganze Licht mit verfolgten Strahlen (mod/strahlen.js), sofern die Grafikkarte es schafft */const pf=z.innen&&!!(q.pfad??C.fein.pfad??(probe(),!S.ohne)),NR=pf?N_SONNE:N_BILD;z.pfad=pf;const N=q.n?Math.min(q.n,pf?N_SONNE:1e9):pf?N_SONNE:N_BILD*2.5,genug=q.genug||40000,ms=q.ms||180000;const t00=performance.now(),L=C.fein.log=[];let n=0,t=0,k=probe()>25&&q.ruhig?6:1;await bereitmachen(z,cam,P.bild);if(weg||(q.ab&&q.ab()))return null;L.push('bereit '+Math.round(performance.now()-t00));umgebung(z);{const t=performance.now();ebenen(z,cam,S.langsam&&ms<30000);L.push('Ebenen '+Math.round(performance.now()-t)+' '+z.ebG)}await fertig();L.push('Umgebung '+Math.round(performance.now()-t00));
  const teil=pf?.4:1;if(pf){try{z.weg=await strahlen({fest:z.fest,farbe:(m,i)=>{const M=[].concat(m.material);return reflex(fein(M[i]||M[0],m,z.innen))},cam,W,H:Hh,sonne:z.sonne,sE:z.sE,tag:z.tag,bodenL:z.bodenL,HIMMEL,SONNE,LAMPE,fenster:z.fenster,lampen:z.lampen,innen:z.innen,saat:q.saat||0});L.push('Strahlen '+z.weg.dreiecke+' Dreiecke '+Math.round(z.weg.bau)+' ms')}catch(e){console.warn('Strahlen gehen nicht, Licht wie am Bildschirm',e);z.pfad=false}}
  // gut ist das Bild nach N_BILD Durchgängen; geht es schnell, wird bis «genug» weiter verfeinert, geht es langsam, ist nach «ms» Schluss, auch auf dem langsamsten Rechner spätestens nach der doppelten Zeit
  while(n<N&&(t<ms||n<8&&(n<1||performance.now()-t00<2*ms+20000))&&!(n>=NR&&t>=genug)){if(q.ab&&q.ab())return null;if(n>=4&&q.halt&&q.halt())break;const ruhig=q.ruhig&&q.ruhig();if(ruhig&&performance.now()-HAND<350){await warte(120);continue}
   let tn=0;for(let i=0;i<k;i++){const t0=performance.now();schritt(z,cam,P,n,i,k);if(k>1||n<4||n%3===0||ruhig)await fertig();/* sonst stauen sich die Durchgänge */
    const d=performance.now()-t0;tn+=d;if(i<k-1){if(q.ab&&q.ab())return null;await warte(ruhig?Math.min(60,d/2):0);while(q.ruhig&&q.ruhig()&&performance.now()-HAND<350){if(q.ab&&q.ab())return null;await warte(120)}}}
   n++;t+=tn;if(n<4)L.push(k+'× '+Math.round(tn));/* ein Häppchen soll im Hintergrund unter etwa 0.25 s bleiben, vor einem Export unter 2.5 s */if(n>1)k=Math.max(k,Math.min(12,Math.ceil(tn/(ruhig?250:2500))));
   if(q.fortschritt){const je=t/n,soll=Math.min(N,Math.max(8,Math.min(ms/je,Math.max(NR,genug/je))));q.fortschritt(Math.min(1,n/soll)*(z.pfad?teil:1),Math.max(0,(soll-n)*je/1000)*(z.pfad?2:1))}await warte(ruhig?Math.min(60,t/n):0)}
  if(z.pfad){const r=await verfolgen(q,L,Math.min(ms,45000*(q.strahlen?99:1)));if(!r)return null;if(r==='geht nicht'){console.warn('Strahlen ergeben kein Licht, das Bild wird auf die bisherige Art gerechnet');C.fein.pfad=false;z.weg.frei();z.weg=null;return this.lauf({...q,pfad:false})}}
  belichtung(z,P);const aus=ziel(W,Hh,T.UnsignedByteType,false);aus.texture.colorSpace=T.SRGBColorSpace;zeigen(z,P,aus);const d=new Uint8Array(W*Hh*4);C.renderer.readRenderTargetPixels(aus,0,0,W,Hh,d);aus.dispose();
  const c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d'),im=g.createImageData(W,Hh);for(let y=0;y<Hh;y++)im.data.set(d.subarray((Hh-1-y)*W*4,(Hh-y)*W*4),y*W*4);g.putImageData(im,0,0);let aus2=c;if(kl<1){aus2=document.createElement('canvas');aus2.width=WB;aus2.height=HB;const g2=aus2.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,WB,HB)}aus2.durchgaenge=n;aus2.verfolgt=!!z.pfad;aus2.innen=!!z.innen;aus2.ms=Math.round(t);return aus2}}}
async function bild(cam,W,Hh,o={}){ende();S.key='';const A=auftrag(cam,W,Hh,o);try{return await A.lauf(o)}finally{A.frei()}}
C.fein={bild,auftrag,kanten,geht,S,get an(){return S.an},set an(v){S.an=!!v;C.wake3&&C.wake3()},N:N_BILD,zeit:60000/* «Bild speichern»: höchstens, ms */};
