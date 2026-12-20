// Erfundener Geometerplan (GEOBAU-DXF-Layer, LV95) für Test 126 und grosse Prüfdateien (DXF 200k Linien, PDF A0 1:500).
// node tests/fixtures/geometer-lv95.gen.cjs  → tests/fixtures/geometer-lv95.dxf ; gross(datei,n) / pdfA0(datei) für den Test
const fs=require('fs'),path=require('path');
const C0=[2663100,1246200],A=25*Math.PI/180;// Parzelle in der Mitte, 25° gedreht (Diagonale)
const R=(x,y)=>[C0[0]+x*Math.cos(A)-y*Math.sin(A),C0[1]+x*Math.sin(A)+y*Math.cos(A)];
function dxf(){const o=['0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC','0','SECTION','2','ENTITIES'];
 const pl=(l,P,c)=>{o.push('0','LWPOLYLINE','8',l,'90',String(P.length),'70',c?'1':'0');for(const p of P)o.push('10',p[0].toFixed(3),'20',p[1].toFixed(3))};
 const pt=(l,p)=>o.push('0','POINT','8',l,'10',p[0].toFixed(3),'20',p[1].toFixed(3),'30','0');
 const tx=(l,p,s,h)=>o.push('0','TEXT','8',l,'10',p[0].toFixed(3),'20',p[1].toFixed(3),'40',String(h||1.5),'1',s);
 const ln=(l,a,b)=>o.push('0','LINE','8',l,'10',a[0].toFixed(3),'20',a[1].toFixed(3),'11',b[0].toFixed(3),'21',b[1].toFixed(3));
 const parz=[R(-15,-12),R(15,-12),R(15,12),R(-15,12)];pl('01611',parz,1);for(const p of parz)pt('01651',p);tx('01619',R(-4,4),'4793',2);
 // Nachbarparzellen
 for(const [dx,dy,nr] of [[30,0,'4794'],[-30,0,'4792'],[0,24,'4801'],[30,24,'4802'],[-30,24,'4800']]){const P=[R(dx-15,dy-12),R(dx+15,dy-12),R(dx+15,dy+12),R(dx-15,dy+12)];pl('01611',P,1);tx('01619',R(dx-3,dy),nr,2)}
 // Gebäude
 pl('01211',[R(-6,-3),R(6,-3),R(6,6),R(-6,6)],1);tx('01219',R(-1,1),'12',1.2);
 pl('01211',[R(24,-4),R(36,-4),R(36,5),R(24,5)],1);pl('01211',[R(-36,-5),R(-25,-5),R(-25,6),R(-36,6)],1);
 // Strasse, Trottoir, Höhenkurven, Fixpunkt
 pl('01221',[R(-60,-14),R(60,-14)],0);pl('01221',[R(-60,-21),R(60,-21)],0);pl('01332',[R(-60,-16),R(60,-16)],0);
 for(let k=0;k<9;k++){const P=[];for(let x=-60;x<=60;x+=5)P.push(R(x,-40+k*10+Math.sin(x/9)*2));pl('Hoehenkurven',P,0)}
 pt('01131',R(-12,-18));tx('01139',R(-11,-18),'LFP3 11.47',1);
 // Uferschutzzone (Linie der Unterlage, wird Abstandslinie)
 ln('Uferschutz',R(-20,9),R(40,9));
 o.push('0','ENDSEC','0','EOF');return o.join('\n')}
// sehr grosse Datei: n Linien in LV95 (wie ein Geometerplan einer ganzen Gemeinde)
function gross(datei,n){const fd=fs.openSync(datei,'w');fs.writeSync(fd,['0','SECTION','2','ENTITIES',''].join('\n'));let buf=[];
 for(let i=0;i<n;i++){const x=2662000+(i%500)*4,y=1245000+Math.floor(i/500)*5,l=['01211','01611','01221','01311','Hoehenkurven'][i%5];
  buf.push('0','LINE','8',l,'10',x.toFixed(3),'20',y.toFixed(3),'11',(x+3).toFixed(3),'21',(y+((i%7)-3)*.4).toFixed(3));if(buf.length>60000){fs.writeSync(fd,buf.join('\n')+'\n');buf=[]}}
 buf.push('0','ENDSEC','0','EOF');fs.writeSync(fd,buf.join('\n')+'\n');fs.closeSync(fd)}
// PDF A0 hoch (841 × 1189 mm) im Massstab 1:500 mit vielen Linien
function pdfA0(datei,n=20000){const W=2384,Hh=3370;let cs='0.5 w\n';for(let i=0;i<n;i++){const x=100+(i*37)%2100,y=200+(i*53)%2900;cs+=`${x} ${y} m ${x+40} ${y+((i%5)-2)*9} l S\n`}
 cs+='2 w 600 1500 m 1800 2100 l S\nBT /F1 40 Tf 200 3200 Td (Uferschutzzone Situation 1:500) Tj ET\n';
 const obj=[`<< /Type /Catalog /Pages 2 0 R >>`,`<< /Type /Pages /Kids [3 0 R] /Count 1 >>`,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${Hh}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,`<< /Length ${Buffer.byteLength(cs)} >>\nstream\n${cs}endstream`,`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`];
 let out='%PDF-1.4\n';const off=[];obj.forEach((o,i)=>{off.push(Buffer.byteLength(out));out+=`${i+1} 0 obj\n${o}\nendobj\n`});const x=Buffer.byteLength(out);
 out+=`xref\n0 ${obj.length+1}\n0000000000 65535 f \n`+off.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${obj.length+1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;fs.writeFileSync(datei,out)}
module.exports={dxf,gross,pdfA0,C0,A};
if(require.main===module)fs.writeFileSync(path.join(__dirname,'geometer-lv95.dxf'),dxf());
