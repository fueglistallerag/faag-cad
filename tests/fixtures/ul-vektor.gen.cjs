// Erzeugt tests/fixtures/ul-vektor.pdf: erfundener Vektor-Grundriss 1:50 (A3 quer) mit gefüllten Wänden, Türen (Bogen),
// Fenstern und Raumstempeln wie aus einem CAD exportiert: Nummer, Raumname, «BF» und Fläche als eigene Textstücke.
// Absichtlich: «Wohnen» steht mit 21.00 m² im Plan, gezeichnet sind es 18.56 m² (Abweichung > 5 % → Hinweis).
// Aufruf: node tests/fixtures/ul-vektor.gen.cjs
const fs=require('fs'),path=require('path');
const K=1000/50*72/25.4,O=[160,170];// 1 m = 56.69 pt bei 1:50
const P=(x,y)=>[(O[0]+x*K).toFixed(2),(O[1]+y*K).toFixed(2)];
let s='';
const rect=(x0,y0,x1,y1)=>{const a=P(x0,y0),b=P(x1,y1);s+=`${a[0]} ${a[1]} ${(b[0]-a[0]).toFixed(2)} ${(b[1]-a[1]).toFixed(2)} re f\n`};
const line=(a,b,w=.35)=>{const p=P(...a),q=P(...b);s+=`${w} w ${p[0]} ${p[1]} m ${q[0]} ${q[1]} l S\n`};
const tx=(x,y,t,h=8)=>{const p=P(x,y);s+=`BT /F1 ${h} Tf ${p[0]} ${p[1]} Td (${t.replace(/([()\\])/g,'\\$1')}) Tj ET\n`};
// Tür: Lücke in der Wand (Wand wird getrennt gezeichnet), Blatt und Viertelkreis
function door(h,c,w,t,dir){// h: Wand waagrecht?, c Mitte entlang, w Breite, t Lage quer (Wandmitte), dir +1/-1 Seite des Bogens
 const k=.5523*w;if(h){const a=[c-w/2,t],e=[c-w/2,t+dir*w],b=[c+w/2,t];line(a,e,.5);const p0=P(...e),p1=P(c-w/2+k,t+dir*w),p2=P(c+w/2,t+dir*k),p3=P(...b);s+=`.35 w ${p0[0]} ${p0[1]} m ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]} ${p3[0]} ${p3[1]} c S\n`}
 else{const a=[t,c-w/2],e=[t+dir*w,c-w/2],b=[t,c+w/2];line(a,e,.5);const p0=P(...e),p1=P(t+dir*w,c-w/2+k),p2=P(t+dir*k,c+w/2),p3=P(...b);s+=`.35 w ${p0[0]} ${p0[1]} m ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]} ${p3[0]} ${p3[1]} c S\n`}}
const A=.36,I=.15;
// Aussenwände mit Fensterlücken: unten (y 0..A) Fenster x 1.5–2.7 und 7–8.2, oben Fenster x 2–3.2 und 6.5–7.7, links Tür-/Fensterlücke y 5–6.2
rect(0,0,1.5,A);rect(2.7,0,7,A);rect(8.2,0,10,A);
rect(0,8-A,2,8);rect(3.2,8-A,6.5,8);rect(7.7,8-A,10,8);
rect(0,0,A,5);rect(0,6.2,A,8);rect(10-A,0,10,8);
const win=(h,a,b)=>{if(h)for(const y of [0,.13,.23,A])line([a,h==='u'?y:8-y],[b,h==='u'?y:8-y],.3);else for(const x of [0,.13,.23,A])line([x,a],[x,b],.3)};
win('u',1.5,2.7);win('u',7,8.2);win('o',2,3.2);win('o',6.5,7.7);win(false,5,6.2);
// Innenwände: senkrecht x 5.425–5.575 (Tür y 1.2–2.1 zum Entree … Lücke), waagrecht links y 3.925–4.075 (Tür x 4–4.9), rechts y 2.925–3.075 (Tür x 7–7.9)
rect(5.425,A,5.575,1.2);rect(5.425,2.1,5.575,8-A);
rect(A,3.925,4,4.075);rect(4.9,3.925,5.425,4.075);
rect(5.575,2.925,7,3.075);rect(7.9,2.925,10-A,3.075);
door(false,1.65,.9,5.5,-1);door(true,4.45,.9,4,-1);door(true,7.45,.9,3,1);
// Raumstempel (Nummer, Name, BF + Fläche getrennt wie im CAD-Export)
const st=(x,y,nr,name,fl)=>{tx(x,y+.42,nr,7);tx(x,y+.2,name,9);tx(x,y,'BF',8);tx(x+.3,y,fl+' m\u00b2',8)};
st(2.2,1.8,'0.1','Hobbyraum','18.06');st(2.2,5.6,'0.2','B\u00fcro','18.06');st(6.9,1.2,'0.3','Entree','10.43');st(6.9,5.2,'0.4','Wohnen','21.00');
// Möbel mit Text in der Mitte des Büros (Stempel soll nicht darüber)
s+='.3 w '+P(2,4.4).join(' ')+' '+(1.6*K).toFixed(2)+' '+(.8*K).toFixed(2)+' re S\n';tx(2.5,4.7,'Pult',7);
// Plankopf
tx(0,-1.2,'Grundriss Erdgeschoss  1:50',12);tx(0,-1.6,'Musterhaus, Musterstrasse 5, 1234 Musterhausen',8);
// PDF zusammenbauen (WinAnsi: ² = 0xB2, ü = 0xFC)
const body=Buffer.from(s,'latin1');
const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1191 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
 null,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
let out=Buffer.from('%PDF-1.4\n','latin1');const off=[];
objs.forEach((o,i)=>{off.push(out.length);const b=o===null?Buffer.concat([Buffer.from(`${i+1} 0 obj\n<< /Length ${body.length} >>\nstream\n`,'latin1'),body,Buffer.from('\nendstream\nendobj\n','latin1')]):Buffer.from(`${i+1} 0 obj\n${o}\nendobj\n`,'latin1');out=Buffer.concat([out,b])});
const xr=out.length;let x=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('');
out=Buffer.concat([out,Buffer.from(x+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`,'latin1')]);
fs.writeFileSync(path.join(__dirname,'ul-vektor.pdf'),out);console.log('ul-vektor.pdf',out.length);
