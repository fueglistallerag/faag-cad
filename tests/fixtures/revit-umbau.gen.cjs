// Erzeugt tests/fixtures/revit-umbau.dxf: künstlicher Umbau-Grundriss (EG, mm), aufgebaut wie ein DWG-Export aus Revit:
// Layer ohne sprechenden Namen (L2 = alles Gezeichnete inkl. Fenster-/Türblöcke, L5 = Schnittlinien, T2 = Raumstempel und Koten,
// Text = Raumnamen/Notizen, Schraff2 = Wandschraffuren als HATCH mit Kantenwegen, an Öffnungen unterbrochen, Ecken als ein Stück,
// Anschläge als Stufen, Mass2 = Masse mit «\X» und hochgestellten Ziffern), Phasen als Farben (Bestand schwarz, Abbruch gelb =
// Layerfarbe von L2, Neu rot), Blocknamen «Familie - Typ - Breite x Höhe-ID-00 Erdgeschoss», Raumstempel (Name, Nummer, B/W/D,
// BF, FF), Plankopf als Block weit ausserhalb, Bauteilliste und Ansichtsfenster-Layer. Geometrie und Texte erfunden.
// Aufruf: node tests/fixtures/revit-umbau.gen.cjs
const fs=require('fs'),path=require('path');
const o=[];const g=(c,v)=>o.push(String(c),String(v));
const ent=(t,l,col)=>{g(0,t);g(8,l);if(col!=null)g(62,col)};
const line=(l,a,b,col)=>{ent('LINE',l,col);g(10,a[0]);g(20,a[1]);g(30,0);g(11,b[0]);g(21,b[1]);g(31,0)};
const arc=(l,c,r,a0,a1,col)=>{ent('ARC',l,col);g(10,c[0]);g(20,c[1]);g(30,0);g(40,r);g(50,a0);g(51,a1)};
const mtext=(l,p,h,s,col)=>{ent('MTEXT',l,col);g(10,p[0]);g(20,p[1]);g(30,0);g(40,h);g(71,7);g(1,s)};
const ins=(l,n,p,rot,col)=>{ent('INSERT',l,col);g(2,n);g(10,p[0]);g(20,p[1]);g(30,0);g(50,rot||0)};
// Schraffur wie Revit: ein oder mehrere Ränder aus Linienkanten
const hatch=(l,rings,col=9)=>{ent('HATCH',l,col);g(10,0);g(20,0);g(30,0);g(2,'SOLID');g(70,1);g(71,0);g(91,rings.length);
 for(const P of rings){g(92,1);g(93,P.length);for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];g(72,1);g(10,a[0]);g(20,a[1]);g(11,b[0]);g(21,b[1])}g(97,0)}g(75,1);g(76,1);g(98,0)};
const dim=(l,p1,p2,dl,ang,txt)=>{ent('DIMENSION',l);g(2,'*D1');g(10,dl[0]);g(20,dl[1]);g(30,0);g(70,0);g(1,txt||'');g(13,p1[0]);g(23,p1[1]);g(14,p2[0]);g(24,p2[1]);
 g(42,Math.abs(ang?p2[1]-p1[1]:p2[0]-p1[0]));g(50,ang||0)};
// ---------- Kopf, Layer ----------
g(0,'SECTION');g(2,'HEADER');g(9,'$ACADVER');g(1,'AC1032');g(9,'$INSUNITS');g(70,4);g(0,'ENDSEC');
const LAY=[['0',7],['L2',40],['L5',7],['Schraff2',7],['T2',7],['Text',7],['Mass2',7],['Moeb2',40],['San2',1],['01211',7],['_VZVPORT',7],['Grafik der Bauteilliste',7]];
g(0,'SECTION');g(2,'TABLES');g(0,'TABLE');g(2,'LAYER');g(70,LAY.length);
for(const [n,c] of LAY){g(0,'LAYER');g(2,n);g(70,0);g(62,c);g(6,'Continuous')}
g(0,'ENDTAB');g(0,'ENDSEC');
// ---------- Blöcke ----------
const T=300;// Aussenwand
const B=[];// [name, fn]
const blk=(name,fn)=>B.push([name,fn]);
// Fenster: lokale x = Wand, y quer; Einfügepunkt = Mitte der Öffnung auf der Wandachse (wie Revit)
const fenster=(w,t,col)=>()=>{const a=w/2,b=t/2;line('L2',[-a,-b],[-a,b],col);line('L2',[a,-b],[a,b],col);line('L2',[-a,-20],[a,-20],col);line('L2',[-a,20],[a,20],col);line('L2',[-a,-b],[a,-b],col);line('L2',[-a-30,-b-40],[a+30,-b-40],col)};
const tuer=(w,t,col)=>()=>{const a=w/2,b=t/2;line('L2',[-a,-b],[-a,b],col);line('L2',[a,-b],[a,b],col);line('L2',[-a,b],[-a,b+w],col);arc('L2',[-a,b],w,0,90,col)};
blk('FE 2 tlg - konfigurierbar - 1200 x 1400-2000001-00 Erdgeschoss',fenster(1200,T,7));
blk('FE 2 tlg - konfigurierbar - 1200 x 1200-2000002-00 Erdgeschoss',fenster(1200,T,256));// Abbruch: VonLayer (L2 gelb)
blk('FE 1 tlg - konfigurierbar - 1000 x 1400-V1-00 Erdgeschoss',fenster(1000,T,1));// Neu: rot
blk('FE 1 tlg - konfigurierbar - 1200 x 1200-2000003-00 Erdgeschoss',fenster(1200,T,7));
blk('FE TÜR 1 tlg - konfigurierbar - 1200 x 2050-2000004-00 Erdgeschoss',fenster(1200,T,7));
blk('FE TÜR 1 tlg - konfigurierbar - 200 x 2000-2000009-00 Erdgeschoss',fenster(200,T,7));
blk('TU DF 1 - Haustüre - DL - 900 x 2010-3000001-00 Erdgeschoss',tuer(900,T,7));
blk('TU DF 1 - Stahlzarge Falztüre - 870 x 2004-3000002-00 Erdgeschoss',tuer(870,120,7));
blk('TU DF 1 - Stahlzarge Falztüre - 800 x 2004-3000003-00 Erdgeschoss',tuer(800,150,1));
blk('Beschriftung Raum - Werkplan Bestand - mit Flächen-4000001-00 Erdgeschoss',()=>{['B','W','D','BF','FF'].forEach((s,i)=>mtext('T2',[0,-i*150],100,s))});
blk('Plankopf - A1 quer Plangrösse-5000001-Erdgeschoss',()=>{line('T2',[0,0],[8000,0]);line('T2',[8000,0],[8000,3000]);line('T2',[8000,3000],[0,3000]);line('T2',[0,3000],[0,0]);
 mtext('T2',[300,2500],350,'Umbau Einfamilienhaus');mtext('T2',[300,2000],175,'Musterstrasse 5, 1234 Musterhausen');mtext('T2',[300,1600],175,'Grundriss Erdgeschoss');mtext('T2',[300,1200],175,'Bestand Abbruch Neu');mtext('T2',[300,800],175,'Planer');mtext('T2',[5000,800],175,'1:50')});
blk('Bett - 180 x 200-6000001-00 Erdgeschoss',()=>{line('0',[0,0],[1800,0]);line('0',[1800,0],[1800,2000]);line('0',[1800,2000],[0,2000]);line('0',[0,2000],[0,0])});
g(0,'SECTION');g(2,'BLOCKS');
for(const [n,fn] of B){g(0,'BLOCK');g(8,'0');g(2,n);g(70,0);g(10,0);g(20,0);g(30,0);fn();g(0,'ENDBLK');g(8,'0')}
g(0,'ENDSEC');
// ---------- Zeichnung ----------
g(0,'SECTION');g(2,'ENTITIES');
const W=10000,H=8000,i0=T,iW=W-T,iH=H-T;
// Aussenwände: Ecken als ein Stück (L), an Öffnungen unterbrochen, Anschlag als Stufe
hatch('Schraff2',[[[0,0],[2000,0],[2000,T],[i0,T],[i0,2500],[0,2500]]]);// Ecke SW bis Fenster West
hatch('Schraff2',[[[3200,0],[6000,0],[6000,240],[5950,240],[5950,T],[3250,T],[3250,240],[3200,240]]]);// Süd Mitte mit Anschlägen
hatch('Schraff2',[[[7200,0],[W,0],[W,4000],[iW,4000],[iW,T],[7200,T]]]);// Ecke SO
hatch('Schraff2',[[[iW,4000],[W,4000],[W,H],[6400,H],[6400,iH],[iW,iH]]]);// Ecke NO bis Haustür
hatch('Schraff2',[[[3000,iH],[5500,iH],[5500,H],[3000,H]],[[4000,iH+100],[4100,iH+100],[4100,iH+200],[4000,iH+200]]]);// Nord Mitte (mit Loch: Leitung)
hatch('Schraff2',[[[0,3700],[i0,3700],[i0,iH],[1800,iH],[1800,H],[0,H]]]);// Ecke NW
// Innenwand 12 cm waagrecht (Tür 87), Revit-Kante mit Zwischenpunkt
hatch('Schraff2',[[[i0,4940],[2000,4940],[2000,5060],[1200,5060],[i0,5060]]]);
hatch('Schraff2',[[[2870,4940],[iW,4940],[iW,5060],[2870,5060]]]);
// Innenwand 15 cm senkrecht (Tür 80, neu)
hatch('Schraff2',[[[5925,i0],[6075,i0],[6075,1500],[5925,1500]]]);
hatch('Schraff2',[[[5925,2300],[6075,2300],[6075,4940],[5925,4940]]]);
// neue Wand (rot umrandet, geschnitten = schraffiert)
hatch('Schraff2',[[[7940,5060],[8060,5060],[8060,iH],[7940,iH]]]);
for(const [a,b] of [[[7940,5060],[7940,iH]],[[8060,5060],[8060,iH]]])line('L2',a,b,1);
// Gelände-/Carportschraffur (keine Wand) auf demselben Layer
hatch('Schraff2',[[[-6000,0],[-1000,0],[-1000,6000],[-6000,6000]]],254);
// Schnittlinien der Bestandeswände (schwarz) entlang der Aussenflächen
for(const [a,b] of [[[0,0],[2000,0]],[[3200,0],[6000,0]],[[7200,0],[W,0]],[[W,0],[W,H]],[[6400,H],[W,H]],[[3000,H],[5500,H]],[[0,H],[1800,H]],[[0,0],[0,2500]],[[0,3700],[0,H]],
 [[i0,T],[2000,T]],[[3250,T],[5950,T]],[[7200,T],[iW,T]],[[iW,T],[iW,iH]],[[i0,iH],[1800,iH]],[[3000,iH],[5500,iH]],[[6400,iH],[iW,iH]],[[i0,T],[i0,2500]],[[i0,3700],[i0,iH]]])line('L5',a,b,7);
// Abbruchwand 12.5 cm (gelb = VonLayer L2, nicht schraffiert)
line('L2',[3500,5060],[3500,iH]);line('L2',[3625,5060],[3625,iH]);
// Treppe/Möbel/Sanitär auf eigenen Layern bzw. L2
for(let k=0;k<6;k++)line('L2',[6300,600+k*280],[7300,600+k*280],7);
ins('Moeb2','Bett - 180 x 200-6000001-00 Erdgeschoss',[600,500],0);
// Fenster und Türen (Einfügepunkt auf der Wandachse)
ins('L2','FE 2 tlg - konfigurierbar - 1200 x 1400-2000001-00 Erdgeschoss',[2600,T/2],0);
ins('L2','FE 2 tlg - konfigurierbar - 1200 x 1200-2000002-00 Erdgeschoss',[6600,T/2],0);
ins('L2','FE 1 tlg - konfigurierbar - 1000 x 1400-V1-00 Erdgeschoss',[6600,T/2],0,1);
ins('L2','FE 1 tlg - konfigurierbar - 1200 x 1200-2000003-00 Erdgeschoss',[T/2,3100],90);
ins('L2','FE TÜR 1 tlg - konfigurierbar - 1200 x 2050-2000004-00 Erdgeschoss',[2400,H-T/2],180);
ins('L2','FE TÜR 1 tlg - konfigurierbar - 200 x 2000-2000009-00 Erdgeschoss',[6550,H-T/2],180);
ins('L2','TU DF 1 - Haustüre - DL - 900 x 2010-3000001-00 Erdgeschoss',[5950,H-T/2],180);
ins('L2','TU DF 1 - Stahlzarge Falztüre - 870 x 2004-3000002-00 Erdgeschoss',[2435,5000],0);
ins('L2','TU DF 1 - Stahlzarge Falztüre - 800 x 2004-3000003-00 Erdgeschoss',[6000,1900],90,1);
// Raumstempel: Name (h175), Nummer, Beschriftungsblock (B/W/D/BF/FF), Werte daneben
const stempel=(x,y,name,nr,bel,bf,ff,ncol)=>{if(name)mtext('T2',[x,y+600],175,name,ncol);mtext('T2',[x+120,y+280],175,nr);mtext('T2',[x+480,y+180],100,'± 0.00');
 ins('T2','Beschriftung Raum - Werkplan Bestand - mit Flächen-4000001-00 Erdgeschoss',[x,y],0);
 bel.forEach((s,i)=>mtext('T2',[x+270,y-i*150],100,s,i<2?40:null));mtext('T2',[x+270,y-450],100,bf+' m²');mtext('T2',[x+270,y-600],100,ff+' m²')};
stempel(1500,3000,'Wohnen','1.1',['Parkett','Abrieb','Weissputz'],'26.10','4.20');
stempel(7000,3000,'Küche','1.2',['Platten','Platten','Weissputz'],'16.82','2.10');mtext('Text',[8100,3600],175,'/ Essen',1);
stempel(900,6600,null,'1.3',['Teppich','Abrieb','Täfer'],'8.45','1.20');mtext('Text',[900,7200],175,'Zimmer',40);mtext('Text',[1900,7200],175,'Büro',1);
stempel(8250,7000,'Bad','1.4',['Platten','Platten','Weissputz'],'4.33','0.80');
mtext('Text',[4300,6500],175,'Reduit',40);// Raumname ohne Stempel (alter Name)
// Koten, Notizen, Bauteilbeschriftungen – keine Räume
mtext('T2',[2100,700],125,'UK.F.ST.  +2.07');mtext('T2',[2100,500],125,'OK.F.BR.  +0.87');mtext('T2',[400,2000],125,'UK.F.ST.  +2.07');
mtext('Text',[4200,4600],100,'Geländer auswechseln',1);mtext('Text',[4200,4450],100,'Staketen mit Holzhandlauf',1);mtext('Text',[-4000,3000],125,'Carport',1);
mtext('Text',[3300,1200],125,'RAF/MFB');mtext('Text',[6500,6000],125,'Setzholz 12/10');mtext('Text',[1000,9000],100,'V1 -> Spiegel mit Fächern',1);
mtext('Mass2',[5200,3800],125,'0.00');mtext('Mass2',[5600,3800],125,'= 405.80');
// Masse: gemessen, mit unterer Zeile (Revit: Öffnungshöhe), mit hochgestellter Ziffer
dim('Mass2',[0,0],[W,0],[5000,-1500],0,'');
dim('Mass2',[2000,0],[3200,0],[2600,-800],0,'\\X1.40');
dim('Mass2',[3200,0],[6000,0],[4600,-800],0,'');
dim('Mass2',[0,0],[0,H],[-1500,4000],90,'');
dim('Mass2',[i0,0],[i0+855,0],[700,-1100],0,'\\A1;85\\Q;{\\A1;{\\H0.5x;\\S5^;}}');
// Plankopf (Block) weit weg, Änderungsliste und Ansichtsfenster
ins('T2','Plankopf - A1 quer Plangrösse-5000001-Erdgeschoss',[25000,-9000],0);
mtext('Grafik der Bauteilliste',[25000,-5500],175,'A  Fenster Süd angepasst');mtext('Grafik der Bauteilliste',[25000,-5800],175,'B  Bad neu');
mtext('_VZVPORT',[5000,9500],125,'1');mtext('_VZVPORT',[5000,9300],90,'005');
line('01211',[9000,1000],[9300,1000]);
g(0,'ENDSEC');g(0,'EOF');
fs.writeFileSync(path.join(__dirname,'revit-umbau.dxf'),o.join('\n')+'\n');
console.log('revit-umbau.dxf geschrieben');
