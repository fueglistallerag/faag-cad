import sys,json,numpy as np,shapely
sys.path.insert(0,'/tmp/sec')
from render import D,C0
from shapely.geometry import Polygon
import ifcopenshell, ifcopenshell.geom as G
m=json.load(open('/tmp/e0/modell.json')); EXT={w['id'] for w in m['walls'] if w.get('ext')}
f=ifcopenshell.open('/tmp/e0/802.ifc'); s=G.settings(); s.set('use-world-coords',True)
def proj(P):
    ps=[Polygon(t[:,:2]) for t in P]; return shapely.union_all([p for p in ps if p.is_valid and p.area>1e-8],grid_size=0.0005)
res={}
for sp in f.by_type('IfcSpace'):
    if 'Hausteil' not in (sp.LongName or ''): continue
    sh=G.create_shape(s,sp); v=np.array(sh.geometry.verts).reshape(-1,3)-C0; fa=np.array(sh.geometry.faces).reshape(-1,3)
    Z=proj(v[fa]); zc=v[:,2].min()+1.2
    ws=[proj(o['v'][o['f']]) for o in D if o['cls'].startswith('IfcWall') and o['id'] in EXT and o['v'][:,2].min()<zc<o['v'][:,2].max()]
    W=shapely.union_all(ws,grid_size=0.0005) if ws else Polygon()
    innen=shapely.difference(Z,W,grid_size=0.0005).buffer(-0.3,join_style=2).buffer(0.3,join_style=2)
    innen=shapely.union_all([Polygon(p.exterior) for p in getattr(innen,'geoms',[innen]) if p.geom_type=='Polygon' and p.area>0.3])
    zaehlt=shapely.intersection(Z,innen.buffer(0.35,join_style=2),grid_size=0.0005)
    res[sp.LongName]={'zone':round(Z.area,2),'innen':round(innen.area,2),'az_35':round(zaehlt.area,2)}
print(json.dumps(res,indent=1,ensure_ascii=False)); print('summe 35cm',round(sum(r['az_35'] for r in res.values()),2),'zone',round(sum(r['zone'] for r in res.values()),2))
json.dump(res,open('/tmp/sec/bno/az35.json','w'),indent=1,ensure_ascii=False)
