import ifcopenshell, ifcopenshell.util.element as ue, ifcopenshell.util.placement as up, ifcopenshell.util.representation as ur
import numpy as np, json, sys
f=ifcopenshell.open(sys.argv[1])
def storey(e):
    c=ue.get_container(e); return c.Name if c else None
import ifcopenshell.geom as G
gs=G.settings(); gs.set('use-world-coords',True)
def zr(e):
    try:
        sh=G.create_shape(gs,e); v=sh.geometry.verts; z=v[2::3]; return [min(z),max(z)]
    except Exception: return None
walls=[]
for w in f.by_type('IfcWall'):
    m=up.get_local_placement(w.ObjectPlacement)
    ax=ur.get_representation(w,'Model','Axis')
    if not ax: continue
    it=ax.Items[0]
    pts=None
    if it.is_a('IfcPolyline'): pts=[p.Coordinates[:2] for p in it.Points]
    elif it.is_a('IfcTrimmedCurve') and it.BasisCurve.is_a('IfcLine'):
        pts=[it.Trim1[0].Coordinates[:2], it.Trim2[0].Coordinates[:2]] if it.Trim1[0].is_a('IfcCartesianPoint') else None
    if not pts: continue
    P=[ (m@np.array([x,y,0,1]))[:3].tolist() for x,y in pts]
    mat=ue.get_material(w); layers=[]; off=0; sense='POSITIVE'
    if mat and mat.is_a("IfcMaterialLayerSet"):
        layers=[(l.Material.Name if l.Material else "?",l.LayerThickness) for l in mat.MaterialLayers]; off=-sum(t for _,t in layers)/2
    elif mat and mat.is_a("IfcMaterialLayerSetUsage"):
        layers=[(l.Material.Name if l.Material else '?',l.LayerThickness) for l in mat.ForLayerSet.MaterialLayers]
        off=mat.OffsetFromReferenceLine; sense=mat.DirectionSense
    q=ue.get_psets(w); h=None
    for d in q.values():
        for k in ('Height','Unconnected Height','Höhe'):
            if k in d and isinstance(d[k],(int,float)): h=d[k]
    t=ue.get_type(w)
    walls.append(dict(ydir=m[:2,1].tolist(),z=zr(w),id=w.GlobalId,typ=(t.Name if t else w.ObjectType),storey=storey(w),p=P,layers=layers,off=off,sense=sense,h=h,ext=bool(ue.get_psets(w).get('Pset_WallCommon',{}).get('IsExternal'))))
ops=[]
for cls in ('IfcWindow','IfcDoor'):
    for e in f.by_type(cls):
        m=up.get_local_placement(e.ObjectPlacement)
        host=None
        if e.FillsVoids:
            op=e.FillsVoids[0].RelatingOpeningElement
            if op.VoidsElements: host=op.VoidsElements[0].RelatingBuildingElement.GlobalId
        t=ue.get_type(e)
        ops.append(dict(z=zr(e),id=e.GlobalId,cls=cls[3:],typ=(t.Name if t else e.ObjectType),storey=storey(e),pos=m[:3,3].tolist(),dirx=m[:3,0].tolist(),w=e.OverallWidth,h=e.OverallHeight,host=host))
st=[dict(name=s.Name,z=float(up.get_local_placement(s.ObjectPlacement)[2,3])) for s in f.by_type('IfcBuildingStorey')]
json.dump(dict(storeys=st,walls=walls,openings=ops),open('modell.json','w'),ensure_ascii=False,indent=0)
import collections
print(len(walls),'Wände mit Achse von',len(f.by_type('IfcWall')),'| Öffnungen',len(ops),'mit Wand',sum(1 for o in ops if o['host']))
print(collections.Counter(w['storey'] for w in walls).most_common(12))
print(walls[0])
