import ifcopenshell, ifcopenshell.geom, ifcopenshell.util.element as ue, numpy as np, pickle, multiprocessing
f=ifcopenshell.open('/tmp/e0/802.ifc')
s=ifcopenshell.geom.settings(); s.set('use-world-coords',True)
it=ifcopenshell.geom.iterator(s,f,multiprocessing.cpu_count())
out=[]
if it.initialize():
  while True:
    sh=it.get(); e=f.by_id(sh.id)
    if e.is_a() not in ('IfcSpace','IfcOpeningElement','IfcSite','IfcAnnotation','IfcGrid'):
      v=np.array(sh.geometry.verts).reshape(-1,3); fa=np.array(sh.geometry.faces).reshape(-1,3)
      t=ue.get_type(e); st=ue.get_container(e)
      mats=[]
      ms=sh.geometry.materials; mid=np.array(sh.geometry.material_ids)
      out.append(dict(id=e.GlobalId,cls=e.is_a(),name=e.Name or '',typ=(t.Name if t else ''),storey=(st.Name if st else ''),v=v,f=fa,
        mat=[m.name for m in ms], mid=mid))
    if not it.next(): break
pickle.dump(out,open('/tmp/sec/mesh.pkl','wb'))
from collections import Counter
print(len(out),Counter(o['cls'] for o in out))
