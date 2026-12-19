# Erfundener Scan (keine Kundendaten) für Test 110: alter Werkplan 1:50 mit 200 dpi – schraffierte Wände,
# Türen mit Bogen (auch Doppeltür), Fenster mit Leibung und Glas, Fensterfront mit Pfosten und Fenstertür,
# zweiläufige Treppe mit Podest, Masslinien und Text als Störung.  python3 scan-erkennung2.gen.py
import math, random
from PIL import Image, ImageDraw
random.seed(7)
DPI=200; K=DPI/25.4*1000/50          # Bildpunkte je Meter (1:50)
M=1.2                                 # Rand in m
W,H=int((10+2*M)*K),int((8+2*M)*K)
im=Image.new('L',(W,H),236); d=ImageDraw.Draw(im)
P=lambda x,y:(round((x+M)*K),round((8-y+M)*K))   # Meter (y nach oben) → Bildpunkte
LW=3
def line(a,b,w=2): d.line([P(*a),P(*b)],fill=25,width=w)
def wall(x0,y0,x1,y1,hatch=True):
  """Rechteck x0..x1, y0..y1 (m): Umriss + Schraffur 45°"""
  a,b=P(x0,y1),P(x1,y0); d.rectangle([a,b],outline=20,width=LW)
  if hatch:
    sp=max(6,int(.06*K)); X0,Y0=a; X1,Y1=b
    for k in range(X0-(Y1-Y0),X1,sp):
      pts=[]
      for t in range(0,Y1-Y0+1):
        x=k+t; y=Y1-t
        if X0<=x<=X1: pts.append((x,y))
      if len(pts)>1: d.line([pts[0],pts[-1]],fill=60,width=1)
def arc(cx,cy,r,a0,a1):
  pts=[P(cx+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a))) for a in range(a0,a1+1,2)]
  d.line(pts,fill=40,width=1)
A=.30; I=.12
# Aussenwände (Aussenmass 10 × 8 m) mit Öffnungen
# Nordwand y 7.70..8.00: Fenster 1.20 bei x 2.0..3.2 und 6.5..7.7
for x0,x1 in [(0,2.0),(3.2,6.5),(7.7,10)]: wall(x0,7.7,x1,8.0)
for x0,x1 in [(2.0,3.2),(6.5,7.7)]:
  for q in (7.78,7.85,7.92): line((x0,q),(x1,q),1)
# Westwand x 0..0.30: Fenster 1.50 bei y 4.0..5.5
for y0,y1 in [(0,4.0),(5.5,8)]: wall(0,y0,.3,y1)
for q in (.08,.15,.22): line((q,4.0),(q,5.5),1)
# Ostwand x 9.70..10
wall(9.7,0,10,8)
# Südwand: links massiv bis x 4.0, dann Fensterfront bis zur Ostwand (Pfosten 12 cm, Felder 0.80 / Tür 0.90)
wall(0,0,4.0,.3)
x=4.0; fields=[.9,.8,.8,.8,.8,.8]
posts=[]
for i,f in enumerate(fields):
  x+=f
  if x<9.6: wall(x,0,x+.12,.3,hatch=False); posts.append(x); x+=.12
for q in (.10,.18): line((4.0,q),(9.7,q),1)
# Fenstertür im ersten Feld (4.0..4.9): Bogen nach innen, Drehpunkt bei x 4.0
arc(4.0,.3,.9,0,90); line((4.0,.3),(4.0,1.2),1)
# Innenwände 12 cm
wall(4.94,1.2,5.06,4.2)         # senkrecht (frei endend), Tür bei y 2.0..2.9
wall(.3,4.14,3.0,4.26); wall(3.9,4.14,4.94,4.26)   # waagrecht, Tür 0.9 bei x 3.0..3.9
wall(5.06,4.14,6.0,4.26); wall(7.6,4.14,9.7,4.26)  # Doppeltür 1.60 bei x 6.0..7.6
# Türen: einfach (Drehpunkt, Bogen, Blatt offen)
arc(3.0,4.26,.9,0,90); line((3.0,4.26),(3.0,5.16),1)
# senkrechte Wand: Lücke y 2.0..2.9 im Stück x 4.94..5.06 – Wand in zwei Stücken neu zeichnen
d.rectangle([P(4.94,2.9),P(5.06,2.0)],fill=236)
for yy in (2.0,2.9): line((4.94,yy),(5.06,yy),LW)
arc(5.06,2.0,.9,0,90); line((5.06,2.0),(5.96,2.0),1)
# Doppeltür: zwei Flügel 0.80
arc(6.0,4.14,.8,-90,0); line((6.0,4.14),(6.0,3.34),1)
arc(7.6,4.14,.8,180,270); line((7.6,4.14),(7.6,3.34),1)
# Zweiläufige Treppe: zwei Läufe 1.00 breit nebeneinander, Auge 0.10, je 7 Stufenlinien (Auftritt 0.26), Podest oben 1.00
tx,ty=1.0,1.0
for k in range(7):
  y=ty+k*.26
  line((tx,y),(tx+1.0,y),1); line((tx+1.1,y),(tx+2.1,y),1)
line((tx,ty),(tx,ty+6*.26+1.0),1); line((tx+2.1,ty),(tx+2.1,ty+6*.26+1.0),1)
line((tx+1.0,ty),(tx+1.0,ty+6*.26),1); line((tx+1.1,ty),(tx+1.1,ty+6*.26),1)
line((tx,ty+6*.26+1.0),(tx+2.1,ty+6*.26+1.0),1)   # Podestrand
# Lauflinie mit Pfeil (Störung quer über die Stufen)
line((tx+.5,ty-.1),(tx+.5,ty+6*.26+.5),1); line((tx+1.6,ty+6*.26+.5),(tx+1.6,ty-.1),1)
# Masslinien aussen (Störung): Kette unten und links mit Strichen und Zahlen
for y in (-.6,-.9):
  line((0,y),(10,y),1)
  for xx in [0,2.0,3.2,4.0,6.5,7.7,10]: line((xx-.05,y-.05),(xx+.05,y+.05),2)
for xx in (-.7,):
  line((xx,0),(xx,8),1)
  for yy in [0,4.0,5.5,8]: line((xx-.05,yy-.05),(xx+.05,yy+.05),2)
for i,(xx,txt) in enumerate([(1,'2.00'),(2.6,'1.20'),(5.2,'3.30'),(7.1,'1.20'),(8.8,'2.30')]):
  d.text(P(xx,-.5),txt,fill=30)
# Raumnamen (handschriftlich gross)
for xx,yy,t in [(2.0,6.0,'wohnen'),(7.0,6.0,'essen'),(6.8,2.0,'eltern')]: d.text(P(xx,yy),t,fill=20)
# Papier: leichtes Rauschen, Schräglage 0.4°
import numpy as np
a=np.array(im).astype(np.int16); a+=np.random.RandomState(3).randint(-8,8,a.shape).astype(np.int16)
im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)).rotate(.4,fillcolor=236,resample=Image.BILINEAR)
# auf 16 Graustufen (kleinere Datei, wie ein grob gespeicherter Scan)
im=Image.fromarray((np.array(im)//16*16+8).astype(np.uint8))
im.save(__file__.replace('.gen.py','.png'),dpi=(DPI,DPI),optimize=True)
print(im.size)
