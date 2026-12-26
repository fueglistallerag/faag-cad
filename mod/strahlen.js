// mod:strahlen – das zurückgeworfene Licht im gespeicherten Bild, Punkt für Punkt verfolgt (Christian 25.12.2026: «sieht aber fast gleich aus wie die
// CAD Vorschau», «Bringst du unser Bild mit der Kameraperspektive auch so hin?»). Nur für mod/fein.js, das Sonne, Glanz und Spiegelungen zeichnet:
//  · Von jedem sichtbaren Punkt gehen Strahlen in den Raum, zur Hälfte gezielt zu den Fenstern, und springen bis zu fünfmal weiter. Daraus kommen
//    Tageslicht, der Verlauf an Decke und Wänden, die Schatten unter Möbeln und helle Ecken weit weg vom Fenster.
//  · Gerechnet in halber Auflösung ohne Farbe der Oberfläche, geglättet nur entlang derselben Fläche und danach mit der Farbe in voller Auflösung verrechnet.
//  · Der Baum für die Strahlen kommt aus three-mesh-bvh (MIT), das der Foto-Knopf schon benutzt. Nachgeladen wird erst beim ersten Bild.
const C=window.CAD,T=C.THREE,PI=Math.PI;
let BV=null;export const laden=()=>BV||(BV=import('three-mesh-bvh').catch(e=>{BV=null;throw e}));
const VS='out vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',KOPF='precision highp float;precision highp int;precision highp isampler2D;precision highp usampler2D;in vec2 q;\n';
const QC=new T.OrthographicCamera(-1,1,1,-1,0,1),QS=new T.Scene(),QM=new T.Mesh(new T.PlaneGeometry(2,2));QM.frustumCulled=false;QS.add(QM);
const quad=(m,z)=>{QM.material=m;C.renderer.setRenderTarget(z);C.renderer.render(QS,QC);C.renderer.setRenderTarget(null)};
const ziel=(w,h,n=1)=>new T.WebGLRenderTarget(w,h,{type:T.FloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,count:n});
const mat=(uniforms,fragmentShader)=>new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms,vertexShader:VS,fragmentShader:KOPF+fragmentShader,depthTest:false,depthWrite:false,toneMapped:false});
const MF=8,ML=6;// höchstens so viele Fenster und Leuchten einzeln angezielt

// Alle festen Netze in eines, je Ecke Normale und Anteil des zurückgeworfenen Lichts
function netz(fest,farbe){let n=0;const L=[];for(const m of fest){const g=m.geometry,p=g&&g.attributes.position;if(!p||m.isInstancedMesh)continue;const c=g.index?g.index.count:p.count;if(c<3)continue;L.push([m,c-c%3]);n+=c-c%3}
 const P=new Float32Array(n*3),N=new Float32Array(n*3),F=new Uint8Array(n*4),v=new T.Vector3(),nm=new T.Matrix3();let k=0;
 for(const [m,c] of L){const g=m.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index,M=Array.isArray(m.material),ab=k;nm.getNormalMatrix(m.matrixWorld);const f0=farbe(m,0).map(x=>Math.round(255*Math.sqrt(x)));
  for(let i=0;i<c;i++,k++){const j=ix?ix.getX(i):i;v.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);P[k*3]=v.x;P[k*3+1]=v.y;P[k*3+2]=v.z;if(q){v.fromBufferAttribute(q,j).applyMatrix3(nm).normalize();N[k*3]=v.x;N[k*3+1]=v.y;N[k*3+2]=v.z}F[k*4]=f0[0];F[k*4+1]=f0[1];F[k*4+2]=f0[2]}
  if(M)for(const gr of g.groups){const f=farbe(m,gr.materialIndex||0).map(x=>Math.round(255*Math.sqrt(x)));for(let i=gr.start;i<Math.min(c,gr.start+gr.count);i++){const t=(ab+i)*4;F[t]=f[0];F[t+1]=f[1];F[t+2]=f[2]}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(F,4,true));return g}

const ZUF=`uvec4 zs;void zstart(uvec2 p,uint n){zs=uvec4(p,n,p.x+p.y*7919u);}
 vec4 zuf(){zs=zs*1664525u+1013904223u;zs.x+=zs.y*zs.w;zs.y+=zs.z*zs.x;zs.z+=zs.x*zs.y;zs.w+=zs.y*zs.z;zs^=zs>>16u;zs.x+=zs.y*zs.w;zs.y+=zs.z*zs.x;zs.z+=zs.x*zs.y;zs.w+=zs.y*zs.z;return vec4(zs)*(1./4294967296.);}
 vec3 quer(vec3 n){return normalize(abs(n.y)<.9?cross(vec3(0.,1.,0.),n):cross(vec3(1.,0.,0.),n));}
`;
// Der Baum steht für ein Modell nur einmal: beim Umschauen mit der Kamera wird er wiederverwendet, sonst stockte jede Bewegung
let RA=null;function raum(B,o){const k=C.model3.uuid+'|'+C.VER+'|'+o.fest.length+'|'+o.innen;if(RA&&RA.k===k)return RA;if(RA)for(const x of[RA.bvh,RA.tN,RA.tF,RA.G])x.dispose();
 const G=netz(o.fest,o.farbe),baum=new B.MeshBVH(G,{maxLeafTris:4,strategy:B.SAH&&G.attributes.position.count<9e5?B.SAH:B.CENTER}),bvh=new B.MeshBVHUniformStruct(),tN=new B.FloatVertexAttributeTexture(),tF=new B.FloatVertexAttributeTexture();
 bvh.updateFrom(baum);tN.updateFrom(G.attributes.normal);tF.updateFrom(G.attributes.color);return RA={k,G,bvh,tN,tF}}
// o: {fest,farbe(m,i),cam,W,H,sonne,sE,tag,bodenL,HIMMEL,SONNE,LAMPE,fenster,lampen,innen}
export async function strahlen(o){if(C.strahlen.stoerung)throw new Error('Strahlen abgeschaltet (Test)');const B=await laden(),t0=performance.now(),{G,bvh,tN,tF}=raum(B,o);const dreiecke=G.attributes.position.count/3;
 const w=Math.ceil(o.W/2),h=Math.ceil(o.H/2),GB=ziel(w,h,2);let a=ziel(w,h),b=ziel(w,h),n=0;const cam=o.cam,v3=()=>new T.Vector3(),V4=()=>new T.Vector4();
 /* nur Fenster des Raums und offen anschliessender Räume: hinter einer Wand wären die gezielten Strahlen verloren */const FE=o.fenster.filter(q=>q.offen).sort((x,y)=>y.g-x.g).slice(0,MF),LA=o.lampen.slice().sort((x,y)=>y.g-x.g).slice(0,ML),reihe=(L,m,f,d)=>[...Array(m)].map((_,i)=>L[i]?f(L[i]):d());
 const ecke=(q,u,v)=>q.pkt(u,v);
 const S1=mat({bvh:{value:bvh},tN:{value:tN},cW:{value:cam.matrixWorld.clone()},cP:{value:cam.projectionMatrix.clone().invert()}},B.shaderStructs+B.shaderIntersectFunction+`
 uniform BVH bvh;uniform sampler2D tN;uniform mat4 cW,cP;layout(location=0) out vec4 oP;layout(location=1) out vec4 oN;
 void main(){vec3 ro=cW[3].xyz;vec4 z=cP*vec4(q*2.-1.,.5,1.);vec3 rd=normalize(mat3(cW)*(z.xyz/z.w));uvec4 fi;vec3 fn,bc;float sd,ds;
  if(!bvhIntersectFirstHit(bvh,ro,rd,fi,fn,bc,sd,ds)){oP=vec4(0.);oN=vec4(0.);return;}
  vec3 n=textureSampleBarycoord(tN,bc,fi.xyz).xyz;n=dot(n,n)>.1?normalize(n):fn;if(dot(n,fn)<0.)n=-n;if(dot(n,fn)<.5)n=fn;oP=vec4(ro+rd*ds+fn*1e-3,ds);oN=vec4(n,1.);}`);
 const S2=mat({bvh:{value:bvh},tN:{value:tN},tF:{value:tF},gP:{value:GB.textures[0]},gN:{value:GB.textures[1]},alt:{value:null},n:{value:0},saat:{value:o.saat||0},innen:{value:o.innen?1:0},son:{value:o.sonne},sE:{value:v3().fromArray(o.SONNE).multiplyScalar(o.sE)},hF:{value:v3().fromArray(o.HIMMEL)},lF:{value:v3().fromArray(o.LAMPE)},tag:{value:o.tag},bL:{value:o.bodenL},
  nF:{value:FE.length},fO:{value:reihe(FE,MF,q=>ecke(q,0,0),v3)},fU:{value:reihe(FE,MF,q=>ecke(q,1,0).sub(ecke(q,0,0)),v3)},fV:{value:reihe(FE,MF,q=>ecke(q,0,1).sub(ecke(q,0,0)),v3)},fN:{value:reihe(FE,MF,q=>q.n.clone(),v3)},
  nL:{value:LA.length},lP:{value:reihe(LA,ML,q=>new T.Vector4(q.p.x,q.p.y,q.p.z,q.I*1.6),V4)}},B.shaderStructs+B.shaderIntersectFunction+ZUF+`
 uniform BVH bvh;uniform sampler2D tN,tF,gP,gN,alt;uniform float n,saat,innen,tag,bL;uniform vec3 son,sE,hF,lF;uniform int nF,nL;uniform vec3 fO[${MF}],fU[${MF}],fV[${MF}],fN[${MF}];uniform vec4 lP[${ML}];layout(location=0) out vec4 o;
 vec3 aussen(vec3 d){return (d.y>-.02?hF*tag*(1.+.25*(1.-d.y)):vec3(1.,.97,.88)*bL)*mix(1.,.85,innen);}
 // Gewicht eines Fensters von diesem Punkt aus: scheinbare Grösse
 float gew(int i,vec3 p){vec3 m=fO[i]+.5*(fU[i]+fV[i])-p;float d2=dot(m,m),c=-dot(m,fN[i])/sqrt(d2);return c<=.01?0.:c*length(fU[i])*length(fV[i])/(d2+.5);}
 void main(){vec4 A=texelFetch(alt,ivec2(gl_FragCoord.xy),0),P=texelFetch(gP,ivec2(gl_FragCoord.xy),0);if(P.w<=0.){o=vec4(0.);return;}
  vec3 p=P.xyz,N=texelFetch(gN,ivec2(gl_FragCoord.xy),0).xyz,Tr=vec3(1.),L=vec3(0.);zstart(uvec2(gl_FragCoord.xy),uint(n+saat)+1u);
  for(int k=0;k<6;k++){vec4 z1=zuf(),z2=zuf();if(k==0){uvec4 al=zs;zstart(uvec2(gl_FragCoord.xy),0u);z1=fract(zuf()+(n+saat)*vec4(.8191725134,.6710436067,.5497004779,.4502995221));z2=fract(zuf()+(n+saat)*vec4(.7548776662,.5698402910,.6180339887,.4142135624));zs=al;}
   // eine Leuchte
   uvec4 fi;vec3 fn,bc;float sd,ds;vec3 ro,rd,W=vec3(0.);float weit=1e9;
   bool lampe=nL>0&&(k==0||z2.w<.5);
   if(lampe){int i=min(int(z2.z*float(nL)),nL-1);vec3 l=lP[i].xyz+vec3(z2.x-.5,0.,z2.y-.5)*.4-p;float d2=dot(l,l);rd=l/sqrt(d2);weit=sqrt(d2)-.05;W=lF*lP[i].w*float(nL)*(max(rd.y,0.)+.08)*max(0.,dot(rd,N))/(d2+.03);if(k>0)W*=2.;}
   else if(k>0){rd=normalize(son+.0075*(quer(son)*(z2.x*2.-1.)+cross(son,quer(son))*(z2.y*2.-1.)));W=sE*max(0.,dot(rd,N));if(nL>0)W*=2.;}
   if(W.x>0.){if(!bvhIntersectFirstHit(bvh,p,rd,fi,fn,bc,sd,ds)||ds>weit)L+=min(Tr*W,vec3(40.));}
   if(k==5)break;
   // weiter: zur Hälfte gezielt durch ein Fenster, sonst nach dem Kosinus; beide Wege zusammen gewichtet
   float gs=0.,g[${MF}];for(int i=0;i<${MF};i++){g[i]=i<nF?gew(i,p):0.;gs+=g[i];}
   float pf=gs>0.?.5:0.;vec3 X=quer(N),Y=cross(N,X);
   if(z1.z<pf){float r=z1.w*gs;int j=0;for(int i=0;i<${MF};i++){j=i;r-=g[i];if(r<=0.)break;}rd=normalize(fO[j]+fU[j]*z1.x+fV[j]*z1.y-p);}
   else{float r=sqrt(z1.x),y=6.2831853*z1.y;rd=normalize(X*r*cos(y)+Y*r*sin(y)+N*sqrt(max(0.,1.-z1.x)));}
   float c=dot(rd,N);if(c<=1e-4)break;float pd=(1.-pf)*c/3.14159265;
   if(pf>0.)for(int i=0;i<${MF};i++)if(g[i]>0.){float e=-dot(rd,fN[i]);if(e>1e-3){float t=-dot(fO[i]-p,fN[i])/e;vec3 h=p+rd*t-fO[i];float u=dot(h,fU[i])/dot(fU[i],fU[i]),v=dot(h,fV[i])/dot(fV[i],fV[i]);if(t>0.&&u>0.&&u<1.&&v>0.&&v<1.)pd+=pf*g[i]/gs*t*t/(e*length(cross(fU[i],fV[i])));}}
   Tr*=c/pd;
   if(!bvhIntersectFirstHit(bvh,p,rd,fi,fn,bc,sd,ds)){L+=min(Tr*aussen(rd),vec3(40.));break;}
   vec3 f=textureSampleBarycoord(tF,bc,fi.xyz).rgb;f*=f;Tr*=f/3.14159265;p+=rd*ds+fn*1e-3;N=fn;
   if(k>1){float s=clamp(max(Tr.r,max(Tr.g,Tr.b))*1.5,.1,1.);if(zuf().x>s)break;Tr/=s;}}
  float l=dot(L,vec3(.2126,.7152,.0722));o=mix(A,vec4(L,l*l),1./(n+1.));}`);
 // Glätten in Stufen, nur entlang derselben Fläche und nur, soweit der Unterschied Rauschen sein kann (aus der Streuung der Strahlen)
 const S3=mat({a:{value:null},gP:{value:GB.textures[0]},gN:{value:GB.textures[1]},s:{value:1},n:{value:1},erst:{value:1}},`uniform sampler2D a,gP,gN;uniform int s;uniform float n,erst;layout(location=0) out vec4 o;float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 void main(){ivec2 i=ivec2(gl_FragCoord.xy),g=textureSize(a,0)-1;vec4 P=texelFetch(gP,i,0),A=texelFetch(a,i,0);if(P.w<=0.){o=A;return;}vec3 N=texelFetch(gN,i,0).xyz;float l=lu(A.rgb),va=0.,vw=0.,lm=0.,ww=0.;
  int R=erst>.5?3:1;/* die Streuung zuerst über eine grössere Fläche: einzelne Punkte schätzen sie zu klein, das gab dunkle Flecken */for(int y=-R;y<=R;y++)for(int x=-R;x<=R;x++){ivec2 j=clamp(i+ivec2(x,y),ivec2(0),g);vec4 B=texelFetch(a,j,0);if(texelFetch(gP,j,0).w<=0.)continue;float m=lu(B.rgb),w=exp(-float(x*x+y*y)*.35);if(dot(N,texelFetch(gN,j,0).xyz)<.9||abs(dot(N,texelFetch(gP,j,0).xyz-P.xyz))>.004*P.w+.004)continue;lm+=w*m;w=erst>.5?1.:w;va+=w*(erst>.5?max(0.,B.a-m*m)/n:B.a);vw+=w;ww+=exp(-float(x*x+y*y)*.35);}va/=vw;l=lm/ww;
  float sl=4.*sqrt(va)+(s<4?.01:s<16?.03:.07)*l+1e-5/* grossflächige Wolken auf glatten Wänden: über weite Schritte zählt erst ein Unterschied von einigen Prozent, ein gleichmässiger Verlauf bleibt */,k[3];k[0]=.375;k[1]=.25;k[2]=.0625;vec4 S=vec4(0.);float W=0.;
  for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){ivec2 j=i+ivec2(x,y)*s;if(any(lessThan(j,ivec2(0)))||any(greaterThan(j,g)))continue;vec4 Q=texelFetch(gP,j,0);if(Q.w<=0.)continue;vec4 B=texelFetch(a,j,0);vec3 M=texelFetch(gN,j,0).xyz;
   float w=k[abs(x)]*k[abs(y)]*pow(max(0.,dot(N,M)),48.)*exp(-abs(dot(N,Q.xyz-P.xyz))/(.0015*P.w+.002))*exp(-abs(lu(B.rgb)-l)/sl);S.rgb+=w*B.rgb;S.a+=w*w*(erst>.5?va:B.a);W+=w;}
  o=vec4(S.rgb/W,S.a/(W*W));}`);
 // In voller Auflösung: Farbe der Oberfläche × Licht. Was nicht im Baum steht (Gelände, Nachbarhäuser), bekommt das Licht des freien Himmels
 const S4=mat({l:{value:null},gP:{value:GB.textures[0]},gN:{value:GB.textures[1]},f:{value:null},t:{value:null},alt:{value:null},em:{value:0},k:{value:1},ws:{value:v3().set(1,1,1)},frei:{value:v3().fromArray(o.HIMMEL).multiplyScalar(PI*o.tag*.95)},iP:{value:new T.Matrix4()}},`uniform sampler2D l,gP,gN,f,t,alt;uniform float k,em;uniform vec3 frei,ws;uniform mat4 iP;layout(location=0) out vec4 o;
 void main(){vec4 A=texture(alt,q),F=texture(f,q);float d=texture(t,q).r;vec3 E=vec3(0.);if(max(F.r,max(F.g,F.b))>1e-4&&d<.9999999){vec4 h=iP*vec4(vec3(q,d)*2.-1.,1.);vec3 p=h.xyz/h.w;ivec2 g=textureSize(l,0);vec2 u=q*vec2(g)-.5;ivec2 i=ivec2(floor(u));float W=0.,nah=1e9;vec3 en=frei;
   for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){ivec2 j=i+ivec2(x,y);if(any(lessThan(j,ivec2(0)))||any(greaterThanEqual(j,g)))continue;vec4 Q=texelFetch(gP,j,0);if(Q.w<=0.)continue;vec3 e=texelFetch(l,j,0).rgb,r=p-Q.xyz;vec2 s=vec2(j)-u;float ab=abs(dot(texelFetch(gN,j,0).xyz,r)+1e-3),di=length(r);
    float w=exp(-dot(s,s)*1.1)*exp(-ab*ab/(1e-6*Q.w*Q.w+4e-6));if(di<.05*Q.w+.02){E+=w*e;W+=w;}if(di<nah&&di<.4*Q.w+.03){nah=di;en=e;}}
   E=W>1e-3?E/W:en;/* Innenaufnahme: dunkle Ecken (Treppenhaus) etwas aufgehellt, helle Stellen am Fenster gedämpft, wie es jede Innenraumfotografie macht */if(em>0.){float r=em/max(1e-6,dot(E,vec3(.2126,.7152,.0722)));/* dazwischen unverändert, damit die Schatten unter den Möbeln bleiben */E*=r>1.5?min(3.2,pow(r/1.5,.55)):r<.6?max(.6,pow(r/.6,.45)):1.;}}
  o=vec4(mix(A.rgb,F.rgb*E*ws/3.14159265,k),1.);}`);
 const KL=mat({a:{value:null}},'uniform sampler2D a;layout(location=0) out vec4 o;void main(){o=texture(a,q);}');/* vorab übersetzen, sonst steht das Fenster still */for(const m of[S1,S2,S3,S4]){QM.material=m;const r=C.renderer,q=r.getRenderTarget();r.setRenderTarget(m===S1?GB:a);const p=r.compileAsync(QS,QC);r.setRenderTarget(q);await Promise.race([p,new Promise(f=>setTimeout(f,30000))])}
 quad(S1,GB);const weg=[KL,a,b,GB,S1,S2,S3,S4];
 return{dreiecke,bau:performance.now()-t0,w,h,get n(){return n},
  // ein Strahl je Punkt, als Streifen i von k (die Grafikkarte darf nie lange am Stück belegt sein)
  schritt(i=0,k=1){S2.uniforms.n.value=n;S2.uniforms.alt.value=a.texture;const y0=Math.floor(h*i/k),y1=Math.floor(h*(i+1)/k);b.scissorTest=k>1;b.scissor.set(0,y0,w,y1-y0);quad(S2,b);if(i===k-1){[a,b]=[b,a];n++}},
  glatt(){let q=a,x=ziel(w,h),y=ziel(w,h);S3.uniforms.n.value=Math.max(1,n);for(let i=0,m=w>700?7:6;i<m;i++){S3.uniforms.a.value=q.texture;S3.uniforms.s.value=1<<i;S3.uniforms.erst.value=i?0:1;quad(S3,x);q=x;[x,y]=[y,x]}const L=q;(x===L?y:x).dispose();weg.push(L);return L.texture},
  // mittlere Farbe des Lichts auf den Flächen, für den Weissabgleich
  lichtfarbe(tex){const m=ziel(48,32),d=new Float32Array(48*32*4);KL.uniforms.a.value=tex;quad(KL,m);C.renderer.readRenderTargetPixels(m,0,0,48,32,d);m.dispose();const s=[0,0,0];let lg=0,ln=0;for(let i=0;i<d.length;i+=4){const l=d[i]+d[i+1]+d[i+2];if(l>1e-6){lg+=Math.log(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);ln++}if(l>1e-6)for(let j=0;j<3;j++)s[j]+=d[i+j]/l}S4.uniforms.em.value=ln&&o.innen?Math.exp(lg/ln):0;const g=s[0]+s[1]+s[2];return ln&&g?s.map(v=>v*3/g):null},
  // farbe/tiefe: Bild der Oberflächenfarben mit Tiefe; alt → neu wird gemittelt
  farbig(licht,farbe,tiefe,PM,alt,neu,k){const u=S4.uniforms;u.l.value=licht;u.f.value=farbe;u.t.value=tiefe;u.alt.value=alt;u.k.value=k;u.iP.value.multiplyMatrices(cam.matrixWorld,PM.clone().invert());quad(S4,neu)},
  weiss(g){S4.uniforms.ws.value.fromArray(g)},
  frei(){for(const x of weg)if(x&&x.dispose)x.dispose()}}}
C.strahlen={laden,strahlen};
