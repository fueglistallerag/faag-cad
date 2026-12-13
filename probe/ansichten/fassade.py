import sys; sys.path.insert(0,'/tmp/sec')
from zeichnen import *
STOR=[('EG Haus A',662.33),('OG Haus A',665.29),('DG Haus A',668.22),('UG Haus B',661.36),('EG Haus B',664.17),('OG Haus B',667.07),('DG Haus B',670.05)]
FA={'Nord':V,'Sued':-V,'Ost':U,'West':-U}
if len(sys.argv)>1: FA={k:v for k,v in FA.items() if k in sys.argv[1:]}
NAME={'Nord':'Fassade Nord','Sued':'Fassade Süd','Ost':'Fassade Ost','West':'Fassade West'}
def bau(o): return keep(o) and o['cls'] in('IfcWall','IfcWallStandardCase','IfcSlab','IfcRoof','IfcWindow','IfcDoor','IfcRailing','IfcStairFlight','IfcBuildingElementProxy')
res={}
for nm,n in FA.items():
    d=-n
    faces,_,r=render(d,None,sel=bau)
    vis=sichtbar(faces,key=0)
    allg=shapely.union_all([f[2] for f in faces])
    h0,z0,h1,z1=allg.bounds
    # Terrain an der vordersten Wandflucht
    W=np.vstack([o['v'] for o in D if o['cls'].startswith('IfcWall')])
    Q=W[np.argmin(W@d)]+d*0.15
    ter=terrain_line(d,Q,r)
    ter=[(h,z) for h,z in ter if h0-3<=h<=h1+3]
    oben=Polygon(ter+[(ter[-1][0],z1+5),(ter[0][0],z1+5)]).buffer(0) if len(ter)>2 else None
    B=Blatt(h0-3,h1+3,min(z0,min(z for _,z in ter) if ter else z0)-0.5,z1+1)
    for g,fill,kd in vis:
        if oben is not None: g=g.intersection(oben)
        B.poly(g,fill,sw=0.13 if kd=='oeffnung' else 0.18)
    B.line(ter,sw=0.5)
    # Koten rechts
    hx=h1+1.0
    seen=[]
    for t,zz in sorted(STOR,key=lambda x:x[1]):
        B.kote(hx if 'Haus B' in t else h0-1.0,zz,f'{t} {zz:.2f}',links='Haus A' in t)
    zf=max(o['v'][:,2].max() for o in D if o['cls']=='IfcRoof')
    B.kote(hx,zf,f'First Haus B {zf:.2f}')
    zfa=max(o['v'][:,2].max() for o in D if o['cls']=='IfcRoof' and o['storey']=='(H A) First')
    B.kote(h0-1.0,zfa,f'First Haus A {zfa:.2f}',links=True)
    tmin=min(z for _,z in ter) if ter else z0
    res[nm]={'first':round(z1,2),'terrain_min':round(tmin,2),'breite':round(h1-h0,2)}
    B.svg(f'/tmp/sec/out/fassade_{nm}.svg',NAME[nm]+' 1:100 (aus dem Modell)')
    B.save(f'/tmp/sec/out/fassade_{nm}.dxf')
    print(nm,res[nm],len(vis),flush=True)

