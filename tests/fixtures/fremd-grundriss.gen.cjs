// Erzeugt tests/fixtures/fremd-grundriss.dxf: Grundriss eines «fremden» Büros (mm, ohne $INSUNITS), wie ihn ein anderer
// Architekt aus AutoCAD liefert. Layer A-WALL (Linienpaare), A-WALL-PATT (Schraffur der Innenwände), A-DOOR (Türbogen),
// A-GLAZ (Fenster als Block), A-FLOR-STRS (Treppe), A-ANNO-TEXT (Raumtexte), A-ANNO-DIMS (Masse), Möbel, Diverses.
// Aufruf: node tests/fixtures/fremd-grundriss.gen.cjs
const fs=require('fs'),path=require('path');
let o=[];let DX=0;const g=(c,v)=>o.push(String(c),String(v));
const X=x=>x+DX;
const line=(l,a,b)=>{g(0,'LINE');g(8,l);g(10,X(a[0]));g(20,a[1]);g(30,0);g(11,X(b[0]));g(21,b[1]);g(31,0)};
const pl=(l,P,cl)=>{g(0,'LWPOLYLINE');g(8,l);g(90,P.length);g(70,cl?1:0);for(const p of P){g(10,X(p[0]));g(20,p[1])}};
const text=(l,p,h,s)=>{g(0,'TEXT');g(8,l);g(10,X(p[0]));g(20,p[1]);g(30,0);g(40,h);g(1,s)};
const arc=(l,c,r,a0,a1)=>{g(0,'ARC');g(8,l);g(10,X(c[0]));g(20,c[1]);g(30,0);g(40,r);g(50,a0);g(51,a1)};
const ins=(l,n,p,rot)=>{g(0,'INSERT');g(8,l);g(2,n);g(10,X(p[0]));g(20,p[1]);g(30,0);g(50,rot||0)};
const dim=(l,p1,p2,dl,ang,txt)=>{g(0,'DIMENSION');g(8,l);g(2,'*D');g(10,X(dl[0]));g(20,dl[1]);g(30,0);g(70,0);g(1,txt||'');g(13,X(p1[0]));g(23,p1[1]);g(14,X(p2[0]));g(24,p2[1]);
 const L=Math.abs(ang?p2[1]-p1[1]:p2[0]-p1[0]);g(42,L);g(50,ang||0)};
const hatch=(l,P)=>{g(0,'HATCH');g(8,l);g(10,0);g(20,0);g(30,0);g(2,'SOLID');g(70,1);g(71,0);g(91,1);g(92,2);g(72,0);g(73,1);g(93,P.length);for(const p of P){g(10,X(p[0]));g(20,p[1])}g(97,0);g(75,1);g(76,1);g(98,0)};
// Kopf
g(0,'SECTION');g(2,'HEADER');g(9,'$ACADVER');g(1,'AC1015');g(0,'ENDSEC');
// Block Fenster 120 (Basis aussen links, Wand 365)
g(0,'SECTION');g(2,'BLOCKS');
g(0,'BLOCK');g(8,'0');g(2,'FENSTER_120');g(70,0);g(10,0);g(20,0);g(30,0);
line('0',[0,0],[0,365]);line('0',[1200,0],[1200,365]);line('0',[0,160],[1200,160]);line('0',[0,205],[1200,205]);line('0',[0,0],[1200,0]);line('0',[0,365],[1200,365]);
g(0,'ENDBLK');g(8,'0');
g(0,'ENDSEC');
g(0,'SECTION');g(2,'ENTITIES');
function haus(dx,LAB){DX=dx;
const W='A-WALL';
// Aussenwand 36.5: aussen (Fenster unterbrechen)
pl(W,[[3200,0],[10000,0],[10000,8000],[8200,8000]]);pl(W,[[7000,8000],[0,8000],[0,0],[2000,0]]);
// innen, unterbrochen an Fenstern und Innenwand-Anschlüssen
line(W,[365,365],[2000,365]);line(W,[3200,365],[6000,365]);line(W,[6125,365],[9635,365]);
line(W,[9635,365],[9635,4000]);line(W,[9635,4125],[9635,7635]);
line(W,[9635,7635],[8200,7635]);line(W,[7000,7635],[6125,7635]);line(W,[6000,7635],[365,7635]);
line(W,[365,7635],[365,2000]);line(W,[365,1875],[365,365]);
// Leibungen
line(W,[2000,0],[2000,365]);line(W,[3200,0],[3200,365]);line(W,[7000,7635],[7000,8000]);line(W,[8200,7635],[8200,8000]);
// Innenwand senkrecht 12.5 (Tür 90 bei y 5500–6400)
line(W,[6000,365],[6000,1875]);line(W,[6000,2000],[6000,5500]);line(W,[6000,6400],[6000,7635]);
line(W,[6125,365],[6125,4000]);line(W,[6125,4125],[6125,5500]);line(W,[6125,6400],[6125,7635]);
line(W,[6000,5500],[6125,5500]);line(W,[6000,6400],[6125,6400]);
// Innenwände waagrecht 12.5
line(W,[365,1875],[6000,1875]);line(W,[365,2000],[6000,2000]);
line(W,[6125,4000],[9635,4000]);line(W,[6125,4125],[9635,4125]);
// Schraffur der Innenwände
hatch('A-WALL-PATT',[[6000,365],[6125,365],[6125,5500],[6000,5500]]);hatch('A-WALL-PATT',[[6000,6400],[6125,6400],[6125,7635],[6000,7635]]);
hatch('A-WALL-PATT',[[365,1875],[6000,1875],[6000,2000],[365,2000]]);hatch('A-WALL-PATT',[[6125,4000],[9635,4000],[9635,4125],[6125,4125]]);
// Fenster (Blöcke)
ins('A-GLAZ','FENSTER_120',[2000,0],0);ins('A-GLAZ','FENSTER_120',[8200,8000],180);
// Tür: Blatt offen + Bogen
line('A-DOOR',[6125,5500],[7025,5500]);arc('A-DOOR',[6125,5500],900,0,90);
// Treppe im Zimmer: 10 Stufenlinien 1.00 m, Auftritt 28 cm, Wangen
for(let i=0;i<10;i++)line('A-FLOR-STRS',[6600,700+i*280],[7600,700+i*280]);line('A-FLOR-STRS',[6600,700],[6600,3220]);line('A-FLOR-STRS',[7600,700],[7600,3220]);
// Schrankwand Leichtbau 10 auf einem unbekannten Layer
line('Diverses',[9000,365],[9000,1800]);line('Diverses',[9100,365],[9100,1800]);
// Möbel
pl('Möbel',[[1000,5000],[3000,5000],[3000,5900],[1000,5900]],true);g(0,'CIRCLE');g(8,'Möbel');g(10,X(4200));g(20,3500);g(30,0);g(40,500);
// Raumtexte
text('A-ANNO-TEXT',[2400,4600],250,'Wohnen 31.8 m²');text('A-ANNO-TEXT',[7400,6100],250,'Küche');text('A-ANNO-TEXT',[7400,5750],180,'12.3 m²');
text('A-ANNO-TEXT',[2600,1000],250,'Bad');text('A-ANNO-TEXT',[8000,3500],250,'Zimmer');
text('A-ANNO-TEXT',[300,-2200],350,'Grundriss '+LAB+' 1:100');
// Masse (Kette Süd, total Süd und Ost mit Text in Metern)
dim('A-ANNO-DIMS',[0,0],[2000,0],[0,-800],0,'');dim('A-ANNO-DIMS',[2000,0],[3200,0],[0,-800],0,'');dim('A-ANNO-DIMS',[3200,0],[10000,0],[0,-800],0,'');
dim('A-ANNO-DIMS',[0,0],[10000,0],[0,-1400],0,'10.00');dim('A-ANNO-DIMS',[10000,0],[10000,8000],[10800,0],90,'8.00');
}
g(0,'ENDSEC');g(0,'EOF');
const kopf=o.slice(0,o.indexOf('ENTITIES')+1);
const datei=(name,haeuser)=>{o=kopf.slice();haeuser.forEach(([dx,l])=>haus(dx,l));g(0,'ENDSEC');g(0,'EOF');fs.writeFileSync(path.join(__dirname,name),o.join('\r\n')+'\r\n');console.log('ok',name,o.length/2,'Gruppen')};
datei('fremd-grundriss.dxf',[[0,'EG']]);
// zwei Geschosse nebeneinander (EG links, OG rechts), wie oft in einer DWG des anderen Architekten
datei('fremd-zwei.dxf',[[0,'EG'],[16000,'OG']]);
