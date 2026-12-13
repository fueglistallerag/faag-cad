import sys,json,math,numpy as np,shapely,ezdxf
sys.path.insert(0,'/tmp/sec')
from render import D,U,V,C0
from shapely.geometry import Polygon,LineString,Point
m=json.load(open('/tmp/sec/bno/messwerte_802.json'))
parz=Polygon([(x-C0[0],y-C0[1]) for x,y in json.load(open('/tmp/e0/parz998.json'))])
FP=Polygon([(x-C0[0],y-C0[1]) for x,y in m['fussabdruck']])
roof=shapely.union_all([Polygon(t[:,:2]) for o in D if o['cls']=='IfcRoof' for t in o['v'][o['f']] if Polygon(t[:,:2]).area>1e-6],grid_size=0.001)
x0,y0,x1,y1=parz.bounds; S=5.0; R=15  # 1:200 -> 1 m = 5 mm
W=(x1-x0)*S+2*R+70; H=(y1-y0)*S+2*R+30
def tx(x,y): return (R+(x-x0)*S, R+(y1-y)*S)
def pth(g,**a):
    out=''
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon': continue
        out+='M'+' L'.join('%.2f,%.2f'%tx(*c) for c in p.exterior.coords)+' Z '
    return out
el=[f'<path d="{pth(parz)}" fill="#f7f9f4" stroke="#000" stroke-width="0.5"/>',
    f'<path d="{pth(roof)}" fill="none" stroke="#666" stroke-width="0.25" stroke-dasharray="1.5,1"/>',
    f'<path d="{pth(FP)}" fill="#ddd" stroke="#000" stroke-width="0.4"/>']
doc=ezdxf.new('R2010'); msp=doc.modelspace()
for n,c in [('PARZELLE',7),('GEBAEUDE',7),('DACH',8),('PRUEFUNG',1),('TEXT',7)]: doc.layers.add(n,color=c)
msp.add_lwpolyline([(x+C0[0],y+C0[1]) for x,y in parz.exterior.coords],dxfattribs={'layer':'PARZELLE'})
msp.add_lwpolyline([(x+C0[0],y+C0[1]) for x,y in FP.exterior.coords],dxfattribs={'layer':'GEBAEUDE'})
NV={'nord':V,'sued':-V,'ost':U,'west':-U}
NAMEN={'nord':'Nord','sued':'Süd','ost':'Ost','west':'West'}
for k,(dist,dm,(px,py)) in m['grenzabstand'].items():
    n=NV[k]; q=(px+n[0]*dist,py+n[1]*dist)
    ok4=dist>=4.0; ok8=dist>=8.0
    col='#1a8a3a' if ok8 else ('#c77700' if ok4 else '#d00')
    a=tx(px,py); b=tx(*q)
    el.append(f'<line x1="{a[0]:.2f}" y1="{a[1]:.2f}" x2="{b[0]:.2f}" y2="{b[1]:.2f}" stroke="{col}" stroke-width="0.5"/>')
    el.append(f'<circle cx="{b[0]:.2f}" cy="{b[1]:.2f}" r="0.9" fill="{col}"/>')
    mx,my=(a[0]+b[0])/2,(a[1]+b[1])/2
    el.append(f'<text x="{mx+1.5:.2f}" y="{my-1:.2f}" font-family="Inter,Arial" font-size="3" fill="{col}" font-weight="600">{NAMEN[k]} {dist:.2f} m</text>')
    msp.add_line((px+C0[0],py+C0[1]),(q[0]+C0[0],q[1]+C0[1]),dxfattribs={'layer':'PRUEFUNG'})
    msp.add_text(f'GA {NAMEN[k]} {dist:.2f}',height=0.4,dxfattribs={'layer':'TEXT','insert':(q[0]+C0[0],q[1]+C0[1])})
c=parz.centroid; t=tx(c.x-4,c.y+13)
el.append(f'<text x="{t[0]:.1f}" y="{t[1]:.1f}" font-family="Inter,Arial" font-size="3.5" text-anchor="middle">Parzelle 998, {parz.area:.0f} m²</text>')
# Nordpfeil
nx,ny=W-25,R+8
el.append(f'<path d="M{nx},{ny-6} L{nx-2.5},{ny+3} L{nx},{ny+1.5} L{nx+2.5},{ny+3} Z" fill="#000"/><text x="{nx}" y="{ny-8}" font-size="3.5" text-anchor="middle" font-family="Inter,Arial">N</text>')
leg=[('#1a8a3a','≥ 8.00 m (grosser GA)'),('#c77700','4.00–8.00 m (kleiner GA erfüllt)'),('#d00','< 4.00 m (Fehler)')]
for i,(cc,tt) in enumerate(leg):
    el.append(f'<rect x="{W-68}" y="{H-40+i*6}" width="4" height="4" fill="{cc}"/><text x="{W-62}" y="{H-36.5+i*6}" font-size="3" font-family="Inter,Arial">{tt}</text>')
el.append(f'<text x="{R}" y="{H-6}" font-family="Inter,Arial" font-size="4.5" font-weight="600">BNO-Prüfung 802: Grenzabstände 1:200 (Fassade bis Parzellengrenze)</text>')
open('/tmp/sec/out/situation_ga.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" viewBox="0 0 {W:.1f} {H:.1f}"><rect width="100%" height="100%" fill="#fff"/>'+''.join(el)+'</svg>')
doc.saveas('/tmp/sec/out/situation_ga.dxf'); print('ok')
