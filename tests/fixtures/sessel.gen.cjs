// Erzeugt Testdateien für mod:biblio (formate3d): erfundenes Objekt «Muster AG Sessel», 80 × 85 × 78 cm, aus Quadern
// (Füsse, Sitz, Armlehnen, Rückenlehne im Norden). Je Format eine andere Einheit/Achse, wie sie Hersteller liefern:
//  muster-sessel.obj  (+ .mtl)  cm, Y oben      muster-sessel.stl  ASCII, mm, Z oben
//  muster-sessel.glb            m,  Y oben      muster-sessel.3ds  mm, Z oben (3ds Max)
//  muster-sessel-obj.zip        OBJ + MTL + Liesmich.txt (ohne Kompression)
// Aufruf: node tests/fixtures/sessel.gen.cjs
const fs=require('fs'),path=require('path');const D=__dirname;
// Quader [x0,x1,y0,y1,z0,z1] in m, Z oben, y nach Norden (Rückseite bei y = 0.85)
const Q=[[.02,.08,.02,.08,0,.15],[.72,.78,.02,.08,0,.15],[.02,.08,.77,.83,0,.15],[.72,.78,.77,.83,0,.15],
 [.12,.68,.05,.70,.15,.45],[0,.12,0,.85,.15,.62],[.68,.80,0,.85,.15,.62],[.12,.68,.70,.85,.15,.78]];
// Dreiecke (aussen gegen den Uhrzeigersinn)
function box([x0,x1,y0,y1,z0,z1]){const v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
 const f=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];return{v,f}}
const B=Q.map(box);
const yup=p=>[p[0],p[2],-p[1]];// Z oben → Y oben
const n3=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l)};
const r=x=>+x.toFixed(4);
// OBJ (cm, Y oben)
let obj='# Muster AG Sessel (erfunden, Testdatei)\nmtllib muster-sessel.mtl\no Muster_AG_Sessel\nusemtl Stoff\n',base=1;
for(const b of B){for(const p of b.v)obj+='v '+yup(p).map(x=>r(x*100)).join(' ')+'\n';for(const f of b.f)obj+='f '+f.map(i=>i+base).join(' ')+'\n';base+=8}
fs.writeFileSync(path.join(D,'muster-sessel.obj'),obj);
const mtl='# Muster AG Sessel\nnewmtl Stoff\nKd 0.55 0.45 0.35\nKa 0 0 0\nd 1\n';fs.writeFileSync(path.join(D,'muster-sessel.mtl'),mtl);
// STL ASCII (mm, Z oben)
let stl='solid Muster_AG_Sessel\n';for(const b of B)for(const f of b.f){const P=f.map(i=>b.v[i].map(x=>x*1000));stl+=' facet normal '+n3(...P).map(r).join(' ')+'\n  outer loop\n'+P.map(p=>'   vertex '+p.map(r).join(' ')+'\n').join('')+'  endloop\n endfacet\n'}
stl+='endsolid Muster_AG_Sessel\n';fs.writeFileSync(path.join(D,'muster-sessel.stl'),stl);
// GLB (m, Y oben), ein Mesh, Knoten «Muster AG Sessel»
{const pos=[],idx=[];let o=0;for(const b of B){for(const p of b.v)pos.push(...yup(p));for(const f of b.f)idx.push(...f.map(i=>i+o));o+=8}
 const P=Buffer.from(new Float32Array(pos).buffer),I=Buffer.from(new Uint16Array(idx).buffer),pad=b=>b.length%4?Buffer.concat([b,Buffer.alloc(4-b.length%4)]):b;
 const bin=Buffer.concat([pad(P),pad(I)]);const mn=[0,1,2].map(k=>Math.min(...pos.filter((_,i)=>i%3===k))),mx=[0,1,2].map(k=>Math.max(...pos.filter((_,i)=>i%3===k)));
 const j={asset:{version:'2.0',generator:'sessel.gen.cjs'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Muster AG Sessel',mesh:0}],meshes:[{name:'Sessel',primitives:[{attributes:{POSITION:0},indices:1}]}],
  buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:P.length,target:34962},{buffer:0,byteOffset:pad(P).length,byteLength:I.length,target:34963}],
  accessors:[{bufferView:0,componentType:5126,count:pos.length/3,type:'VEC3',min:mn,max:mx},{bufferView:1,componentType:5123,count:idx.length,type:'SCALAR'}]};
 let js=Buffer.from(JSON.stringify(j));if(js.length%4)js=Buffer.concat([js,Buffer.alloc(4-js.length%4,0x20)]);
 const h=Buffer.alloc(12);h.writeUInt32LE(0x46546C67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(12+8+js.length+8+bin.length,8);
 const c=(t,b)=>{const x=Buffer.alloc(8);x.writeUInt32LE(b.length,0);x.writeUInt32LE(t,4);return Buffer.concat([x,b])};
 fs.writeFileSync(path.join(D,'muster-sessel.glb'),Buffer.concat([h,c(0x4E4F534A,js),c(0x004E4942,bin)]))}
// 3DS (mm, Z oben): MAIN 4D4D > EDIT 3D3D > OBJECT 4000 (Name) > TRIMESH 4100 > VERTEX 4110, FACES 4120
{const ch=(id,...parts)=>{const b=Buffer.concat(parts),h=Buffer.alloc(6);h.writeUInt16LE(id,0);h.writeUInt32LE(6+b.length,2);return Buffer.concat([h,b])};
 const pos=[],fc=[];let o=0;for(const b of B){for(const p of b.v)pos.push(...p.map(x=>x*1000));for(const f of b.f)fc.push(f.map(i=>i+o));o+=8}
 const v=Buffer.alloc(2+pos.length*4);v.writeUInt16LE(pos.length/3,0);pos.forEach((x,i)=>v.writeFloatLE(x,2+i*4));
 const f=Buffer.alloc(2+fc.length*8);f.writeUInt16LE(fc.length,0);fc.forEach((q,i)=>{f.writeUInt16LE(q[0],2+i*8);f.writeUInt16LE(q[1],4+i*8);f.writeUInt16LE(q[2],6+i*8);f.writeUInt16LE(0,8+i*8)});
 const ver=Buffer.alloc(4);ver.writeUInt32LE(3,0);
 fs.writeFileSync(path.join(D,'muster-sessel.3ds'),ch(0x4D4D,ch(0x0002,ver),ch(0x3D3D,ch(0x4000,Buffer.from('Sessel\0','latin1'),ch(0x4100,ch(0x4110,v),ch(0x4120,f))))))}
// ZIP (gespeichert, ohne Kompression)
{const crcT=new Uint32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});const crc=b=>{let c=0xFFFFFFFF;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
 const F=[['Muster-Sessel/Liesmich.txt',Buffer.from('Muster AG Sessel – Testdatei, erfunden.\n')],['Muster-Sessel/muster-sessel.obj',Buffer.from(obj)],['Muster-Sessel/muster-sessel.mtl',Buffer.from(mtl)]];
 const loc=[],cen=[];let off=0;for(const [n,b] of F){const nm=Buffer.from(n),c=crc(b),l=Buffer.alloc(30);l.writeUInt32LE(0x04034b50,0);l.writeUInt16LE(20,4);l.writeUInt32LE(c,14);l.writeUInt32LE(b.length,18);l.writeUInt32LE(b.length,22);l.writeUInt16LE(nm.length,26);
  const z=Buffer.alloc(46);z.writeUInt32LE(0x02014b50,0);z.writeUInt16LE(20,4);z.writeUInt16LE(20,6);z.writeUInt32LE(c,16);z.writeUInt32LE(b.length,20);z.writeUInt32LE(b.length,24);z.writeUInt16LE(nm.length,28);z.writeUInt32LE(off,42);
  loc.push(l,nm,b);cen.push(z,nm);off+=30+nm.length+b.length}
 const cd=Buffer.concat(cen),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(F.length,8);e.writeUInt16LE(F.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(off,16);
 fs.writeFileSync(path.join(D,'muster-sessel-obj.zip'),Buffer.concat([...loc,cd,e]))}
console.log('ok');
