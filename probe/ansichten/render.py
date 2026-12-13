# Schnitt und Fassade aus dem IFC-Modell (Probe E0, 802)
import pickle, numpy as np, math, json, sys
import shapely
from shapely.geometry import Polygon, MultiPolygon, LineString, box
from shapely.ops import polygonize, unary_union
D=pickle.load(open('/tmp/sec/mesh.pkl','rb')); ST=pickle.load(open('/tmp/sec/styles.pkl','rb'))
A=math.radians(23.0975)
U=np.array([math.cos(A),math.sin(A),0.]); V=np.array([-math.sin(A),math.cos(A),0.]); Z=np.array([0,0,1.])
C0=np.vstack([o['v'] for o in D if o['cls'].startswith('IfcWall')]).mean(0); C0[2]=0
for _o in D: _o['v']=_o['v']-C0
SKIPCLS=('IfcFurnishingElement','IfcFlowSegment','IfcFlowTerminal','IfcFlowFitting')
def keep(o):
    if o['cls'] in SKIPCLS: return False
    if o['cls']=='IfcBuildingElementProxy':
        t=o['typ']
        return t.startswith('Kamin') or t.startswith('Briefkasten')
    if 'Rasenabschluss' in o['typ'] or ':Kies' in o['typ']: return False
    return True
def sname(o,i):
    m=o['mat'][i] if i>=0 and i<len(o['mat']) else ''
    return ST.get(m,(m,(1,1,1),0))
def kind(o):
    c=o['cls']; t=o['typ']
    if c in('IfcWall','IfcWallStandardCase'): return 'wand'
    if c=='IfcRoof' or (c=='IfcSlab' and ('Basisdach' in t or 'Dachrinne' in t or 'Abschlussbrett' in t or 'Verbindung Dach' in t)): return 'dach'
    if c=='IfcSlab' and 'Bodenaufbau' in t: return 'boden'
    if c=='IfcSlab' and ('Steinwolle' in t or 'Dämmung' in t): return 'daemm'
    if c=='IfcSlab' and ('Plattenbelag' in t or 'Bodenbelag' in t or 'Balkon Boden' in t or 'Garage' in t): return 'belag'
    if c in('IfcSlab','IfcStairFlight'): return 'decke'
    if c in('IfcWindow','IfcDoor'): return 'oeffnung'
    return 'andere'
def light(c,k=0.55):
    return tuple(1-(1-x)*(1-k) for x in c)
def hexc(c): return '#%02x%02x%02x'%tuple(int(max(0,min(1,x))*255) for x in c)
def facecolor(o,sn):
    name,c,tr=sn
    n=(name or '').lower()
    if tr and tr>0.3: return '#dcecf6'
    if 'xps' in n or 'eps' in n: return '#f0f0f0'
    if 'gips' in n: return '#f3f3f3'
    if 'steinwolle' in n: return '#fbf6d8'
    if 'kalksand' in n or 'backstein' in n: return '#f4f2ee'
    if 'ziegel' in n or 'dach - ' in n: return '#c98f7a'
    if 'kupfer' in n: return '#d7b39f'
    if 'holz' in n: return '#e6cfae'
    if 'verputz' in n: return '#f4f2ee'
    if 'beton' in n or 'stahlbeton' in n: return '#e3e3e3'
    if 'metall' in n or 'ral' in n: return '#dadada'
    return hexc(light(c,0.75))

def clip_tri(P,s):
    # behält Teil mit s>=0 (Sutherland-Hodgman für ein Dreieck)
    out=[]
    for i in range(3):
        a,b=P[i],P[(i+1)%3]; sa,sb=s[i],s[(i+1)%3]
        if sa>=0: out.append(a)
        if (sa>=0)!=(sb>=0):
            t=sa/(sa-sb); out.append(a+(b-a)*t)
    return out

def render(d, Q=None, region=None, sel=keep):
    """d: Blickrichtung (horizontal). Q: Punkt der Schnittebene (None = Fassade).
    Rückgabe: faces [(depth, poly, fill, kind)], cuts [(poly, kind, o)]"""
    d=np.asarray(d,float); r=np.cross(d,Z)
    groups={}; cuts=[]
    for o in D:
        if not sel(o): continue
        v=o['v']; f=o['f']
        if len(f)==0: continue
        P=v[f]                       # (n,3,3)
        nrm=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); ln=np.linalg.norm(nrm,axis=1); ok=ln>1e-9
        nrm[ok]/=ln[ok,None]
        if region is not None:
            hh=v@r
            if hh.max()<region[0] or hh.min()>region[1]: continue
        s=None
        if Q is not None:
            s=(P-Q)@d                # (n,3) Abstand hinter der Ebene
            if (s<0).all(): continue
            # Schnitt
            segs=[]
            for k in np.where((s.min(1)<0)&(s.max(1)>0))[0]:
                pts=[]
                for i in range(3):
                    a,b=P[k,i],P[k,(i+1)%3]; sa,sb=s[k,i],s[k,(i+1)%3]
                    if (sa<0)!=(sb<0):
                        t=sa/(sa-sb); x=a+(b-a)*t; pts.append((round(float(x@r),4),round(float(x[2]),4)))
                if len(pts)==2 and pts[0]!=pts[1]: segs.append(LineString(pts))
            if segs:
                pl=[p for p in polygonize(unary_union(segs)) if p.area>1e-5]
                if pl: cuts.append((unary_union(pl),kind(o),o))
        vis=(nrm@d)<-0.02
        mids=o['mid'] if len(o['mid'])==len(f) else np.full(len(f),-1)
        kd=kind(o)
        for k in np.where(vis&ok)[0]:
            tri=P[k]
            if s is not None:
                if s[k].max()<=0: continue
                if s[k].min()<0: tri=np.array(clip_tri(tri,s[k]))
                if len(tri)<3: continue
            sn=sname(o,int(mids[k]))
            pd=float(tri[0]@nrm[k])
            key=(kd, sn[0], tuple(np.round(nrm[k]*40).astype(int)), round(pd*40))
            g=groups.setdefault(key,{'tris':[],'dep':[],'fill':facecolor(o,sn),'kind':kd})
            g['tris'].append([(float(p@r),float(p[2])) for p in tri])
            g['dep'].extend([float(p@d) for p in tri])
    faces=[]
    for key,g in groups.items():
        polys=[Polygon(t) for t in g['tris']]
        polys=[p for p in polys if p.is_valid and p.area>1e-7]
        if not polys: continue
        u=shapely.union_all([shapely.set_precision(p,0.0005) for p in polys],grid_size=0.0005)
        u=u.buffer(0.001,join_style=2).buffer(-0.001,join_style=2)
        if u.is_empty: continue
        faces.append([min(g['dep']),float(np.mean(g['dep'])),u,g['fill'],g['kind']])
    return faces,cuts,r

def terrain_line(d,Q,r,name='Terrain neu'):
    o=[o for o in D if name in o['typ']][0]
    P=o['v'][o['f']]; s=(P-Q)@d; segs=[]
    for k in np.where((s.min(1)<0)&(s.max(1)>0))[0]:
        pts=[]
        for i in range(3):
            a,b=P[k,i],P[k,(i+1)%3]; sa,sb=s[k,i],s[k,(i+1)%3]
            if (sa<0)!=(sb<0):
                t=sa/(sa-sb); x=a+(b-a)*t; pts.append((float(x@r),float(x[2])))
        if len(pts)==2: segs.append(pts)
    # obere Kante: je h höchstes z
    pts=sorted([p for s_ in segs for p in s_])
    if not pts: return []
    hs=np.arange(pts[0][0],pts[-1][0],0.1); out=[]
    for h in hs:
        zs=[]
        for (a,b) in segs:
            if min(a[0],b[0])<=h<=max(a[0],b[0]) and abs(b[0]-a[0])>1e-6:
                zs.append(a[1]+(b[1]-a[1])*(h-a[0])/(b[0]-a[0]))
        if zs: out.append((h,max(zs)))
    return out
