// Test 167 (mod:umwelt3d): Nachbarhäuser aus den 3D-Kacheln von swisstopo. Kachel selbst gebaut (b3dm mit zwei erfundenen Häusern, ohne Draco),
// Gelände über POST profile.json. Geprüft: Umrechnung ECEF → LV95, Lage und Höhe (DACH_MAX), Dach/Wand getrennt, Klötze weg, wo ein
// echtes Haus steht, Haus auf dem eigenen Grundriss weggelassen, Karte Wand/Öffnung/Nachbar der Ansicht.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1200,height:760}});const ev=(f,a)=>p.evaluate(f,a);const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)errs.push(t)};const cors={'access-control-allow-origin':'*'};
try{
// Festpunkt Zimmerwald (swisstopo): ETRS89 46°52'37.540" / 7°27'54.983", 947.15 m → LV95 2'602'030.7 / 1'191'775.0
const z=await ev(()=>{const r=Math.PI/180;return CAD.umwelt.lvAusEcef(...CAD.umwelt.ecef((46+52/60+37.54/3600)*r,(7+27/60+54.983/3600)*r,947.15))});console.log(z);ok(Math.abs(z[0]-2602030.7)<.3&&Math.abs(z[1]-1191775)<.3,'ECEF → LV95 am Festpunkt auf 30 cm');
// zwei Häuser: 25 m nördlich vom Ursprung, und eines genau unter dem eigenen Haus
const O=[2664000,1245000];
const T=await ev(O=>{const w=(C=>C.georef&&C.georef.wgs||C.geo.wgs)(CAD),r=Math.PI/180,U=CAD.umwelt,X=(x,y,h)=>{const g=w(O[0]+x,O[1]+y);return U.ecef(g[0]*r,g[1]*r,h)};const haus=(x,y)=>{const q=(a,b,h)=>X(x+a,y+b,h),W=[],D=[],v=(L,A,B,C2,E)=>L.push(A,B,C2,A,C2,E);const e=[[0,0],[10,0],[10,8],[0,8]];
  e.forEach((a,i)=>{const b=e[(i+1)%4];v(W,q(...a,447),q(...b,447),q(...b,453),q(...a,453))});v(D,q(0,0,453),q(10,0,453),q(10,4,456),q(0,4,456));v(D,q(10,8,453),q(0,8,453),q(0,4,456),q(10,4,456));return[W,D]};
  return{h:[haus(0,25),haus(2,2)],m:X(0,0,450)}},O);
const teil=n=>{const pos=[],bid=[];T.h.forEach((h,i)=>h[n].forEach(q=>{const d=q.map((v,k)=>v-T.m[k]);pos.push(d[0],d[2],-d[1]);bid.push(i)}));return[Buffer.from(new Float32Array(pos).buffer),Buffer.from(new Float32Array(bid).buffer),bid.length]};
const W=teil(0),D=teil(1),bin=Buffer.concat([W[0],W[1],D[0],D[1]]);let off=0;const bv=[W[0],W[1],D[0],D[1]].map(b=>{const o={buffer:0,byteOffset:off,byteLength:b.length};off+=b.length;return o});
const js={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],buffers:[{byteLength:bin.length}],bufferViews:bv,accessors:[[0,W[2],'VEC3'],[1,W[2],'SCALAR'],[2,D[2],'VEC3'],[3,D[2],'SCALAR']].map(([b,c,t])=>({bufferView:b,componentType:5126,count:c,type:t,...(t==='VEC3'?{min:[-500,-500,-500],max:[500,500,500]}:{})})),
 materials:[{pbrMetallicRoughness:{baseColorFactor:[.8,.8,.8,1]}},{pbrMetallicRoughness:{baseColorFactor:[.81,.247,.2,1]}}],meshes:[{primitives:[{attributes:{POSITION:0,_BATCHID:1},material:0},{attributes:{POSITION:2,_BATCHID:3},material:1}]}]};
const pad=(b,c)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,c)]),u=(...a)=>{const b=Buffer.alloc(4*a.length);a.forEach((v,i)=>b.writeUInt32LE(v,4*i));return b};const J=pad(Buffer.from(JSON.stringify(js)),32),B=pad(bin,0);
const glb=Buffer.concat([u(0x46546c67,2,28+J.length+B.length,J.length,0x4e4f534a),J,u(B.length,0x004e4942),B]);const ft=pad(Buffer.from(JSON.stringify({BATCH_LENGTH:2,RTC_CENTER:T.m})),32),bt=pad(Buffer.from(JSON.stringify({DACH_MAX:[409,409],UUID:['a','b']})),32);
const kachel=Buffer.concat([Buffer.from('b3dm'),u(1,28+ft.length+bt.length+glb.length,ft.length,0,bt.length,0),ft,bt,glb]);
await p.route('https://3d.geo.admin.ch/**',r=>/tileset\.json/.test(r.request().url())?r.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify({asset:{version:'1.0'},geometricError:0,root:{boundingVolume:{sphere:[...T.m,500]},geometricError:0,content:{uri:'t.b3dm'}}})}):r.fulfill({contentType:'application/octet-stream',headers:cors,body:kachel}));
let post=0;await p.route('https://api3.geo.admin.ch/rest/services/profile.json**',r=>{const q=r.request();let b=[];if(q.method()==='POST'){post++;const K=JSON.parse(new URLSearchParams(q.postData()).get('geom')).coordinates;b=K.map(k=>({easting:k[0],northing:k[1],alts:{DTM2:400+(k[1]-O[1])*.02}}))}return r.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify(b)})});
await ev(O=>{const g=CAD.GEL.G();g.o=O;g.rot=0;g.ref=400;g.parz=[[-10,-10],[25,-10],[25,18],[-10,18]];CAD.commit()},O);await p.click('#pbtree >> text=3D-Ansicht');await p.waitForFunction(()=>CAD.umwelt.an()&&CAD.umwelt.GRP,null,{timeout:20000});
const e=await ev(()=>{const S=CAD.umwelt.ST,bb=m=>{const g=CAD.umwelt.GRP.getObjectByName(m);if(!g)return null;g.geometry.computeBoundingBox();const b=g.geometry.boundingBox;return[b.min.x,b.max.x,-b.max.z,-b.min.z,b.min.y,b.max.y].map(v=>+v.toFixed(2))};return{n:S.geb.length,weg:S.weg.length,dach:bb('umw-dach'),wand:bb('umw-wand'),boden:!!CAD.umwelt.ST.terr,h:CAD.umwelt.hoehe([2664000,1245050]),d1:CAD.umwelt.deckt([[1,26],[8,26],[8,31]]),d2:CAD.umwelt.deckt([[40,40],[45,40],[45,45]])}});console.log(JSON.stringify(e));
ok(e.n===2&&e.weg===1,'zwei Häuser geladen, das unter dem eigenen Haus weggelassen');const nah=(a,b,t)=>a&&a.every((v,i)=>Math.abs(v-b[i])<t);
ok(nah(e.dach.slice(0,4),[0,10,25,33],1.2)&&Math.abs(e.dach[5]-9)<.02&&Math.abs(e.dach[4]-6)<.02,'Dach an der richtigen Lage und Höhe (First 409 m ü. M.)');ok(Math.abs(e.wand[5]-6)<.02&&Math.abs(e.wand[4])<.02,'Wände bis zur Traufe');
ok(post===1&&e.boden&&Math.abs(e.h-401)<.02,'Gelände der Umgebung mit einer Abfrage');ok(e.d1&&!e.d2,'Klotz nur weg, wo ein echtes Haus steht');
const k=await ev(async()=>{const A=await CAD.vis.aufnahme(768),n=Array(8).fill(0);A.karte.kat.forEach(v=>n[v]++);const s=await CAD.vis.pruefen(A.blob,A.karte);return{n,W:A.karte.W,H:A.karte.H,t:s.text}});console.log(JSON.stringify(k));
ok(k.n[1]>500&&k.n[2]>500&&k.n[3]>30&&k.n[5]+k.n[6]>20,'Karte kennt Wand, Dach, Öffnungen und Nachbarhaus');ok(k.t==='','das Modellbild selbst hat keine Abweichung');
}catch(e){errs.push(String(e).slice(0,500))}
console.log('errs',errs);await zu()})();
