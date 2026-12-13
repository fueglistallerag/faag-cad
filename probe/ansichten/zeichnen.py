import sys, numpy as np, shapely, ezdxf, json
from shapely.geometry import Polygon, box, LineString, MultiPolygon
sys.path.insert(0,'/tmp/sec')
from render import *

def sichtbar(faces, key=0):
    from shapely.strtree import STRtree
    faces=sorted(faces,key=lambda f:f[key])   # nächste zuerst
    geoms=[shapely.make_valid(f[2]) for f in faces]
    tree=STRtree(geoms); out=[]
    for i,f in enumerate(faces):
        g=geoms[i]
        idx=[j for j in tree.query(g) if j<i]
        if idx:
            near=[geoms[j] for j in idx if geoms[j].intersects(g)]
            if near:
                cov=shapely.union_all(near,grid_size=0.0005)
                g=shapely.difference(g,cov,grid_size=0.0005)
        g=shapely.make_valid(g)
        if not g.is_empty and g.area>1e-5: out.append((g,f[3],f[4]))
    return out[::-1]

def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']

def path(p,tx):
    def ring(c): return 'M'+' L'.join('%.2f,%.2f'%tx(x,y) for x,y in c)+' Z'
    return ' '.join([ring(p.exterior.coords)]+[ring(i.coords) for i in p.interiors])

class Blatt:
    def __init__(s,h0,h1,z0,z1,M=100,rand=12):
        s.M=M; s.k=1000.0/M; s.h0=h0; s.z1=z1; s.r=rand
        s.W=(h1-h0)*s.k+2*rand+40; s.H=(z1-z0)*s.k+2*rand+20
        s.el=[]; s.dxf=ezdxf.new('R2010'); s.msp=s.dxf.modelspace()
        for n,c in [('A_ANSICHT',7),('A_SCHNITT',7),('A_TERRAIN',3),('A_BODEN',4),('A_TEXT',7),('A_PRUEFUNG',1),('A_KOTEN',7)]:
            s.dxf.layers.add(n,color=c)
    def tx(s,h,z): return (s.r+(h-s.h0)*s.k, s.r+(s.z1-z)*s.k)
    def poly(s,g,fill,stroke='#000',sw=0.18,layer='A_ANSICHT',extra=''):
        for p in polys(g):
            s.el.append(f'<path d="{path(p,s.tx)}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" fill-rule="evenodd" {extra}/>')
            for c in [p.exterior.coords]+[i.coords for i in p.interiors]:
                s.msp.add_lwpolyline([(x,y) for x,y in c],close=True,dxfattribs={'layer':layer})
            if fill=='#000' or layer=='A_SCHNITT' and fill not in('none','#fff'):
                try:
                    h=s.msp.add_hatch(color=7 if fill=='#000' else 8,dxfattribs={'layer':layer})
                    h.paths.add_polyline_path(list(p.exterior.coords),is_closed=True)
                    for i in p.interiors: h.paths.add_polyline_path(list(i.coords),is_closed=True)
                except Exception: pass
    def line(s,pts,stroke='#000',sw=0.35,layer='A_TERRAIN',dash=None):
        if len(pts)<2: return
        d='M'+' L'.join('%.2f,%.2f'%s.tx(x,y) for x,y in pts)
        da=f' stroke-dasharray="{dash}"' if dash else ''
        s.el.append(f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}"{da}/>')
        s.msp.add_lwpolyline(pts,dxfattribs={'layer':layer})
    def text(s,h,z,t,size=2.2,anchor='start',fill='#000',layer='A_TEXT',bold=False):
        x,y=s.tx(h,z); fw=' font-weight="600"' if bold else ''
        s.el.append(f'<text x="{x:.2f}" y="{y:.2f}" font-family="Inter,Arial" font-size="{size}" text-anchor="{anchor}" fill="{fill}"{fw}>{t}</text>')
        s.msp.add_text(t,height=size/s.k,dxfattribs={'layer':layer,'insert':(h,z)})
    def kote(s,h,z,t,links=False):
        x,y=s.tx(h,z); L=-1 if links else 1
        s.el.append(f'<path d="M{x-2.2*L:.2f},{y:.2f} L{x:.2f},{y:.2f} M{x-1.2:.2f},{y-1.6:.2f} L{x:.2f},{y:.2f} L{x+1.2:.2f},{y-1.6:.2f}" stroke="#000" stroke-width="0.18" fill="none"/>')
        s.el.append(f'<text x="{x+1.8*L:.2f}" y="{y-0.6:.2f}" font-family="Inter,Arial" font-size="2" text-anchor="{"end" if links else "start"}">{t}</text>')
        s.msp.add_text(t,height=0.2,dxfattribs={'layer':'A_KOTEN','insert':(h,z)})
    def svg(s,fn,titel):
        s.el.append(f'<text x="{s.r}" y="{s.H-4}" font-family="Inter,Arial" font-size="4" font-weight="600">{titel}</text>')
        open(fn,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{s.W*4:.0f}" height="{s.H*4:.0f}" viewBox="0 0 {s.W:.1f} {s.H:.1f}"><rect width="100%" height="100%" fill="#fff"/>'+''.join(s.el)+'</svg>')
    def save(s,fn): s.dxf.saveas(fn)
