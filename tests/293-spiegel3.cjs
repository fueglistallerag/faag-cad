// mod:fein – echte Spiegelung (Christian 25.12.2026 «liegt sicher noch mehr drin»): im Spiegelschrank steht, was hinter der Kamera steht,
// an der richtigen Stelle; ohne das Möbel ist es weg. Rasen mit Halmen nur, wo im Modell Rasen liegt.
const {oeffnen}=require('./hilfe.cjs'),fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1100,height:700}}),ok=(c,t)=>{console.log(c?'ok  ':'FEHLT',t);if(!c)errs.push('FEHLER '+t)};
await p.evaluate(async()=>{const C=CAD,M=C.M;for(const k of ['walls','rooms','open','stairs','kamine']){(M[k]||[]).length=0;if(M.store&&M.store[k])M.store[k].length=0}M.symb.length=0;if(M.store&&M.store.symb)M.store.symb.length=0;C.setLevel('EG');
 M.symb.push({id:'ZS901',lv:'EG',s:'lavabo2',p:[2,3],rot:0,mir:false,ausst:[{k:'spiegel',x:0,z:1.0,w:1.2,h:1.2,d:.12}]},{id:'ZS902',lv:'EG',s:'sofa',p:[.6,-1.2],rot:0,mir:false});C.commit();(C.setView||__cad.setView)('d3');await C.setViz(true);C.render.sun()});
await p.waitForTimeout(800);
const mess=()=>p.evaluate(async()=>{const C=CAD,T=C.THREE;let sp=null;C.model3.traverse(o=>{if(o.isMesh&&o.name==='form:spiegel')sp=o});if(!sp)return{fehlt:1};
 const b=new T.Box3().setFromObject(sp),m=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());const g=sp.geometry,n=new T.Vector3();{const N=g.attributes.normal;let fl=0;const P=g.attributes.position,a=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3();for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);q.fromBufferAttribute(P,i+1).sub(a);r.fromBufferAttribute(P,i+2).sub(a);const f=q.cross(r).length();if(f>fl){fl=f;n.fromBufferAttribute(N,i)}}n.transformDirection(sp.matrixWorld)}
 // Kamera 1.6 m vor dem Spiegel, das Möbel hinter ihr
 let so=null;C.model3.traverse(o=>{if(o.isMesh&&o.userData.ids&&o.userData.ids.includes('ZS902')){so=(so||new T.Box3()).union(new T.Box3().setFromObject(o));o.material=o.material.clone();o.material.color.set(0xff0808)}});
 const sofa=so?so.getCenter(new T.Vector3()):C.T3(1.6,-1.7,.5);if(n.dot(sofa.clone().sub(m))<0)n.negate();const c=new T.PerspectiveCamera(50,1.5,.05,300);c.position.copy(m).addScaledVector(n,1.6);c.lookAt(m);c.updateMatrixWorld();c.updateProjectionMatrix();
 const im=await C.fein.bild(c,180,120,{n:16,ms:1e6,raum:false}),d=im.getContext('2d').getImageData(0,0,180,120).data;let rot=0,sx=0,sy=0;const ist=(i)=>d[i]>60&&d[i]>1.8*d[i+1]&&d[i]>1.8*d[i+2];for(let y=0;y<120;y++)for(let x=0;x<180;x++)if(ist((y*180+x)*4)){rot++;sx+=x;sy+=y}
 // Soll: Möbel an der Spiegelebene gespiegelt, durch die Kamera gesehen
 const e=m.clone().addScaledVector(n,Math.abs(s.dot(n))/2),q=sofa.clone().addScaledVector(n,-2*sofa.clone().sub(e).dot(n)).project(c);return{rot,x:sx/rot/180,y:sy/rot/120,sollX:(q.x+1)/2,sollY:(1-q.y)/2,url:im.toDataURL(),log:C.fein.log}});
const a=await mess();if(a.url)fs.writeFileSync('/tmp/cadtest-292.png',Buffer.from(a.url.split(',')[1],'base64'));delete a.url;console.log(JSON.stringify(a));
ok(a.rot>60,'rotes Sofa hinter der Kamera im Spiegel sichtbar ('+a.rot+' Bildpunkte)');ok(Math.abs(a.x-a.sollX)<.06&&Math.abs(a.y-a.sollY)<.1,'an der richtigen Stelle');
await p.evaluate(()=>{const M=CAD.M;M.symb.splice(M.symb.findIndex(s=>s.id==='ZS902'),1);CAD.commit()});await p.waitForTimeout(600);const b=await mess();ok(b.rot===0,'ohne Sofa nichts Rotes im Spiegel');
console.log('errs',errs);await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log(String(e).slice(0,900));console.log('errs ["ABBRUCH"]');process.exit(1)});
