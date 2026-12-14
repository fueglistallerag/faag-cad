# Erzeugt die anonymisierten Testdateien für tests/77-sennhof.cjs (Layout wie eine Offerte/Apparateliste von Sanitas Troesch):
#   python3 -I tests/fixtures/sennhof-fixtures.py   →  tests/fixtures/sennhof-offerte.pdf, tests/fixtures/sennhof-masszeichnungen.pdf
# Keine echten Namen/Adressen: Musterprojekt, Musterstrasse 5, 1234 Musterhausen.
import os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
D=os.path.dirname(os.path.abspath(__file__))
LINK='https://profishop.sanitastroesch.ch/business/search?q={}&utm_source=offer&utm_medium=sappdf'
def kopf(c,n,N):
    c.setFont('Helvetica',8)
    c.drawString(54,747.4,'Offerte 100000001   Musterprojekt Neubau, Musterstrasse 5, 1234 Musterhausen');c.drawRightString(557,747.7,'Seite %d von %d'%(n,N))
    c.drawString(54,23.4,'01.01.2026 / 08:00:00');c.drawString(442.6,23.4,'www.beispiel.ch')
    for x,y,t in [(54,706.1,'Pos.Nr'),(97.2,706.1,'Menge'),(97.2,693,'ME'),(148.5,706.1,'Überschrift'),(148.5,693,'Bild'),(235.4,706.1,'Artikelnummer'),(235.4,693,'Artikelbeschreibung'),(440.1,706.1,'Richtpreis'),(438.3,693,'exkl. MwSt'),(538.6,706.1,'Betrag'),(523,693,'exkl. MwSt')]:
        c.drawString(x,y,t)
def pos(c,y,nr,menge,art,lines,preis=None,betrag=None,sub=False,wa='WA 3'):
    c.setFont('Helvetica',9);x=243 if sub else 235
    c.drawString(53.6,y,str(nr));c.drawString(96.1,y,str(menge));c.drawString(96.1,y-10.5,'ST')
    c.drawString(x,y+.3,art)
    if len(art.replace(' ','').replace('.',''))==13:
        w=c.stringWidth(art,'Helvetica',9);c.linkURL(LINK.format(art.replace(' ','').replace('.','')),(x,y-2,x+w,y+9),relative=0)
    for i,t in enumerate(lines):c.drawString(x,y-13+.3-i*10.5,t)
    if preis is not None:
        c.drawRightString(479,y,'%.2f'%preis);c.drawRightString(564,y,'%.2f'%(betrag if betrag is not None else preis));c.drawRightString(479,y-13,'PG 10');c.drawRightString(479,y-26,wa)
    else:c.drawRightString(479,y,wa)
    return y-13-len(lines)*10.5-14
def ueb(c,y,*t):
    c.setFont('Helvetica',9)
    for i,s in enumerate(t):c.drawString(147.3,y-i*10.4,s)
    return y-len(t)*10.4-14
def offerte():
    c=canvas.Canvas(os.path.join(D,'sennhof-offerte.pdf'),pagesize=A4);N=2
    kopf(c,1,N);y=662
    y=ueb(c,y,'Haus A','Erdgeschoss')
    y=ueb(c,y,'Dusche - WC')
    y=ueb(c,y,'Bauseits','Duschbereich gefliest')
    y=pos(c,y,100,1,'1111 498.523.000',['Duschrinne Alterna laina','Länge 40 - 90 cm','edelstahl matt'],345.00)
    y=pos(c,y,110,1,'1424 592.000.000',['Ablaufgehäuse Schaco Dallflex','zu Duschrinne'],229.00)
    y=pos(c,y,120,1,'6410 556.501.000',['Showerpipe Hansgrohe','Crometta S 240','Höhe 1201 mm, Duschenmischer'],556.00)
    y=pos(c,y,130,1,'G1',['Set bestehend aus','zugehörige Pos.Nr 131 bis 133'])
    y=pos(c,y,131,1,'2233 112.105.000',['Waschtisch Alterna elena','60 x 47 cm, mit Überlauf'],365.00,sub=True)
    y=pos(c,y,132,1,'3161 127.501.000',['Ablaufventil ClickClack','push-open 1 1/4"'],65.50,sub=True)
    y=pos(c,y,133,1,'6211 444.501.000',['Einlochmischer','Alterna architect'],193.00,sub=True)
    y=pos(c,y,140,1,'3163 172.100.000',['Möbelsifon Viega','Raumsparmodell'],25.00)
    c.showPage();kopf(c,2,N);y=662
    y=pos(c,y,150,1,'2116 900.105.000',['Wand-Klosett Alterna modena','S-Tec rimless, 55','weiss Cleaneffekt'],429.00)
    y=pos(c,y,160,1,'3612 311.000.000',['Wandklosettelement Geberit','Duofix Sigma','Höhe 112 cm, Breite 50 cm'],360.00,wa='WA 1')
    y=pos(c,y,170,1,'4111 462.501.000',['Papierhalter Alterna piana','verchromt'],40.00)
    y=ueb(c,y,'Obergeschoss','Bad - WC')
    y=pos(c,y,200,1,'1117 240.100.000',['Badewanne Alterna steel uno','180 x 80 cm, Tiefe 41 cm','weiss'],638.00)
    y=pos(c,y,210,1,'1411 107.000.000',['Wannengarnitur Geberit','Ablaufventil'],116.00)
    y=pos(c,y,230,2,'6511 201.501.000',['Regulierventil','Laufen ½"'],26.00,52.00)
    y=ueb(c,y,'Keller / Waschen')
    y=pos(c,y,300,1,'7311 130.104.000',['Waschtrog Romay Trend','Breite 55 cm, Tiefe 45,5 cm'],184.00)
    y=pos(c,y,310,1,'8111 111.000.000',['Sifon Geberit senkrecht','Ø 50 / 56 mm'],44.50)
    c.setFont('Helvetica',11);c.drawString(148.5,y-10,'Preisübersicht');c.setFont('Helvetica',9);c.drawString(147.5,y-26,'Total');c.drawRightString(564,y-26,"3'642.00")
    c.textAnnotation('Musterbemerkung zur Offerte',Rect=(360,y-60,500,y-40),relative=0)
    c.showPage();c.save()
def msz():
    c=canvas.Canvas(os.path.join(D,'sennhof-masszeichnungen.pdf'),pagesize=A4)
    c.setFont('Helvetica',10);c.drawString(59.5,683,'Musterprojekt Neubau');c.drawString(59.5,669,'Musterstrasse 5, 1234 Musterhausen');c.setFont('Helvetica',15);c.drawString(59.5,427,'Masszeichnungen')
    c.setFont('Helvetica',8);c.drawString(59.1,40.6,'Haftung für Folgen fehlerhafter oder unvollständiger Massangaben ausgeschlossen. (Art. 100 OR)');c.showPage()
    for (art,name,top),draw in [(( '2233 112.105.000','Waschtisch Alterna elena',736.5),'wt'),(('2116 900.105.000','Wand-Klosett Alterna modena',405.7),'wc')]:
        c.setFont('Helvetica',10);c.setFillColorRGB(0,0,1);c.drawString(59.5,top,art);c.setFillColorRGB(0,0,0);c.drawString(201.3,top,name)
        w=c.stringWidth(art,'Helvetica',10);c.linkURL(LINK.format(art.replace(' ','').replace('.','')),(59.5,top-2,59.5+w,top+10),relative=0)
        c.setLineWidth(.8);x0,y0=90,top-260
        if draw=='wt':
            c.roundRect(x0,y0+60,180,140,6);c.roundRect(x0+20,y0+75,140,95,20);c.circle(x0+90,y0+185,5);c.setFont('Helvetica',7);c.drawCentredString(x0+90,y0+45,'600');c.drawString(x0+190,y0+130,'470')
        else:
            c.rect(x0,y0+170,150,40);p=c.beginPath();p.moveTo(x0+30,y0+170);p.lineTo(x0+30,y0+120);p.curveTo(x0+30,y0+20,x0+120,y0+20,x0+120,y0+120);p.lineTo(x0+120,y0+170);c.drawPath(p);c.ellipse(x0+45,y0+60,x0+105,y0+140)
            c.setFont('Helvetica',7);c.drawString(x0+130,y0+100,'550');c.drawCentredString(x0+75,y0+15,'350')
    c.setFont('Helvetica',8);c.drawString(59.1,40.6,'Haftung für Folgen fehlerhafter oder unvollständiger Massangaben ausgeschlossen. (Art. 100 OR)');c.drawRightString(567,42,'Seite 2 von 2')
    c.showPage();c.save()
offerte();msz();print('ok')
