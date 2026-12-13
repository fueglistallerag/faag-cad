# Bodenaufbau je Geschoss: Revit-Fläche (bis aussen) gegen Nettofläche (endet an jeder massiven Wand)
import sys, json, numpy as np, shapely
sys.path.insert(0,'/tmp/sec')
from render import D
from shapely.geometry import Polygon
def proj(o):
    P=o['v'][o['f']]; ps=[Polygon(t[:,:2]) for t in P]; ps=[p for p in ps if p.is_valid and p.area>1e-7]
    return shapely.union_all(ps,grid_size=0.0005)
res=[]
for o in D:
    if not (o['cls']=='IfcSlab' and 'Bodenaufbau' in o['typ']): continue
    zt=o['v'][:,2].max(); zb=o['v'][:,2].min()
    ba=proj(o)
    ws=[]
    for w in D:
        if not w['cls'].startswith('IfcWall'): continue
        wz0,wz1=w['v'][:,2].min(),w['v'][:,2].max()
        if wz0<=zt+0.03 and wz1>zt+1.5:
            t=(w['typ']+w['name']).lower()
            if 'gips' in t or 'ständer' in t or 'glas' in t: continue
            # nur der Wandteil auf Höhe des Bodenaufbaus
            P=w['v'][w['f']]
            fp=proj(w)
            if fp.intersects(ba): ws.append(fp)
    wu=shapely.union_all(ws,grid_size=0.0005) if ws else Polygon()
    netto=shapely.difference(ba,wu,grid_size=0.0005)
    raeume=sorted([round(p.area,2) for p in getattr(netto,'geoms',[netto]) if p.area>0.5],reverse=True)
    res.append({'geschoss':o['storey'],'ok':round(float(zt),2),'revit_m2':round(ba.area,2),'netto_m2':round(netto.area,2),'unter_waenden_m2':round(ba.area-netto.area,2),'raeume_m2':raeume})
res.sort(key=lambda r:r['ok'])
tot={'revit':round(sum(r['revit_m2'] for r in res),2),'netto':round(sum(r['netto_m2'] for r in res),2)}
json.dump({'je_platte':res,'total':tot},open('/tmp/sec/out/bodenaufbau.json','w'),indent=1,ensure_ascii=False)
for r in res: print(r['geschoss'],r['revit_m2'],r['netto_m2'],len(r['raeume_m2']))
print(tot)
