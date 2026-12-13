# BNO-Prüfung 802 aus dem Modell (Probe E0)
import sys, json, math, numpy as np, shapely
sys.path.insert(0,'/tmp/sec')
from render import D, U, V, C0
from shapely.geometry import Polygon, Point, LineString, MultiPoint
import ifcopenshell, ifcopenshell.geom as G
R=json.load(open('/tmp/sec/bno/bno_regeln.json'))['gemeinden']
parz=Polygon([(x-C0[0],y-C0[1]) for x,y in json.load(open('/tmp/e0/parz998.json'))])
def tri_top(o):
    P=o['v'][o['f']]; n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); return P[n[:,2]>1e-9]
def z_at(T,pts,mode='max'):
    out=[]
    for x,y in pts:
        a,b,c=T[:,0],T[:,1],T[:,2]
        v0=c[:,:2]-a[:,:2]; v1=b[:,:2]-a[:,:2]; v2=np.array([x,y])-a[:,:2]
        d00=(v0*v0).sum(1); d01=(v0*v1).sum(1); d11=(v1*v1).sum(1); d20=(v2*v0).sum(1); d21=(v2*v1).sum(1)
        den=d00*d11-d01*d01; den[den==0]=1e-12
        u=(d11*d20-d01*d21)/den; w=(d00*d21-d01*d20)/den
        m=(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)
        if not m.any(): out.append(None); continue
        z=a[m,2]+u[m]*(c[m,2]-a[m,2])+w[m]*(b[m,2]-a[m,2])
        out.append(float(z.max() if mode=='max' else z.min()))
    return out
TER=tri_top([o for o in D if 'Terrain neu' in o['typ']][0])
AUS=tri_top([o for o in D if 'Aushub' in o['typ']][0])
def z_gew(pts):
    a=z_at(TER,pts); b=z_at(AUS,pts)
    return [ (bb if bb is not None else aa) for aa,bb in zip(a,b)]
# Gebäudegrundriss je Haus: Aussenwände oberhalb Fundament
def fuss(h,nur=None):
    ps=[]
    for o in D:
        if o['cls'].startswith('IfcWall') and o['storey'].startswith(h) and 'Fundament' not in o['storey'] and (nur is None or nur in o['storey']):
            P=o['v'][o['f']]
            for t in P:
                p=Polygon(t[:,:2])
                if p.area>1e-6: ps.append(p)
    g=shapely.union_all(ps,grid_size=0.001).buffer(0.02,join_style=2).buffer(-0.02,join_style=2)
    g=max(getattr(g,'geoms',[g]),key=lambda p:p.area)
    return Polygon(g.exterior)
FA=fuss('(H A)'); FB=fuss('(H B)'); FP=shapely.union_all([FA,FB]).buffer(0.05,join_style=2).buffer(-0.05,join_style=2)
FP=Polygon(max(getattr(FP,'geoms',[FP]),key=lambda p:p.area).exterior)
def terrain_rand(poly,step=0.5):
    L=poly.exterior; pts=[L.interpolate(t) for t in np.arange(0,L.length,step)]
    q=[(p.x,p.y) for p in pts]; out=[]
    # 0.3 m ausserhalb messen (Terrain an der Fassadenflucht)
    c=poly.centroid
    for (x,y) in q:
        dx,dy=x-c.x,y-c.y; l=math.hypot(dx,dy); out.append((x+dx/l*0.3,y+dy/l*0.3))
    z=(z_gew(out) if GEW else z_at(TER,out)); return [(p,zz) for p,zz in zip(out,z) if zz is not None]
GEW=False
TRneu=terrain_rand(FP)
GEW=False
TR=terrain_rand(FP)
def z_ter_idw(x,y):
    w=[1/max(0.01,math.hypot(p[0]-x,p[1]-y))**2 for p,_ in TR]; return sum(wi*z for wi,(p,z) in zip(w,TR))/sum(w)
erg={}
# Höhen
roofs={'A':[o for o in D if o['cls']=='IfcRoof' and o['storey']=='(H A) First'],'B':[o for o in D if o['cls']=='IfcRoof' and o['storey']=='(H B) First']}
for h in 'AB':
    P=np.vstack([o['v'] for o in roofs[h]]); zmax=P[:,2].max(); top=P[P[:,2]>zmax-0.01]
    zt=[z_ter_idw(x,y) for x,y,_ in top]
    erg[f'gesamthoehe_{h}']={'first':round(float(zmax),2),'terrain_unter_first':round(min(zt),2),'hoehe':round(float(zmax-min(zt)),2)}
# Dachneigung
ang=[]
for o in [o for h in 'AB' for o in roofs[h]]:
    P=o['v'][o['f']]; n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); a=np.linalg.norm(n,axis=1); ok=a>1e-6
    n=n[ok]/a[ok,None]; A=a[ok]/2; m=n[:,2]>0.2
    for nz,ar in zip(n[m,2],A[m]): ang.append((round(math.degrees(math.acos(min(1,nz)))),ar))
from collections import defaultdict
agg=defaultdict(float)
for a,ar in ang: agg[a]+=ar
erg['dachneigung']=sorted([(a,round(ar,1)) for a,ar in agg.items() if ar>2],key=lambda x:-x[1])
# Gebäudehöhe traufseitig und Kniestock: an den Längsfassaden (±V)
def fassaden_pkt(poly,nvec,step=0.25,aussen=False):
    out=[]; L=list(poly.exterior.coords)
    for (x0,y0),(x1,y1) in zip(L[:-1],L[1:]):
        dx,dy=x1-x0,y1-y0; l=math.hypot(dx,dy)
        if l<1: continue
        nx,ny=dy/l,-dx/l
        if Polygon(L).exterior.is_ccw: pass
        c=Point((x0+x1)/2+nx*0.05,(y0+y1)/2+ny*0.05)
        if poly.contains(c): nx,ny=-nx,-ny
        if nx*nvec[0]+ny*nvec[1]>0.95:
            for t in np.arange(0.2,l-0.2,step): out.append((x0+dx*t/l,y0+dy*t/l,l))
    if aussen and out:
        mx=max(x*nvec[0]+y*nvec[1] for x,y,_ in out); out=[p for p in out if p[0]*nvec[0]+p[1]*nvec[1]>mx-0.6]
    return out
DG={'A':(668.22,668.10),'B':(670.05,669.93)}   # OK FB, OK Rohdecke (Bodenaufbau 12 cm)
for h,F in (('A',fuss('(H A)','01 Obergeschoss')),('B',fuss('(H B)','01 Obergeschoss'))):
    RT=np.vstack([tri_top(o) for o in roofs[h]])
    for nm,nv in (('nord',V),('sued',-V)):
        pts=fassaden_pkt(F,nv,aussen=True)
        if not pts: continue
        zr=z_at(RT,[(x,y) for x,y,_ in pts]); zrmin=z_at(RT,[(x,y) for x,y,_ in pts],'min')
        rows=[(x,y,z,zm) for (x,y,_),z,zm in zip(pts,zr,zrmin) if z is not None]
        if not rows: continue
        zt=[z_ter_idw(x,y) for x,y,_,_ in rows]
        trauf=np.median([z for _,_,z,_ in rows])
        erg[f'traufe_{h}_{nm}']={'schnitt_fassade_dachhaut':round(float(trauf),2),'terrain_mittel':round(float(np.mean(zt)),2),
            'gebaeudehoehe':round(float(trauf-np.mean(zt)),2),'gebaeudehoehe_max':round(float(max(z-t for (_,_,z,_),t in zip(rows,zt))),2),
            'kniestock_ok_dachhaut':round(float(trauf-DG[h][1]),2),'kniestock_uk_dach':round(float(np.median([zm for *_,zm in rows])-DG[h][1]),2)}
# Untergeschoss Haus B: OK FB EG B über Terrain an Fassade, im Mittel
tb=terrain_rand(FB); prot=[664.17-z for _,z in tb]
protn=prot
erg['ug_B']={'ok_fb_eg':664.17,'ueberragt_mittel':round(float(np.mean(prot)),2),'ueberragt_max':round(float(max(prot)),2),'anteil_ueber_0_80':round(float(np.mean([p>0.8 for p in prot])),2),'ueberragt_mittel_terrain_neu':round(float(np.mean(protn)),2)}
ta=terrain_rand(FA); erg['eg_A']={'ok_fb':662.33,'terrain_mittel':round(float(np.mean([z for _,z in ta])),2)}
# Länge
pu=[np.array(c)@U[:2] for c in FP.exterior.coords]; pv=[np.array(c)@V[:2] for c in FP.exterior.coords]
erg['gebaeudelaenge']=round(max(pu)-min(pu),2); erg['gebaeudebreite']=round(max(pv)-min(pv),2)
# Grenzabstände je Fassadenrichtung
ga={}
for nm,nv in (('nord',V),('sued',-V),('ost',U),('west',-U)):
    best=None
    for x,y,_ in fassaden_pkt(FP,nv,0.2):
        # Abstand zur Parzellengrenze in dieser Richtung (Strahl) und minimal
        ray=LineString([(x,y),(x+nv[0]*60,y+nv[1]*60)])
        ip=ray.intersection(parz.exterior)
        dist=min([Point(x,y).distance(g) for g in getattr(ip,'geoms',[ip])]) if not ip.is_empty else None
        dm=parz.exterior.distance(Point(x,y))
        if dist is not None and (best is None or dist<best[0]): best=(round(dist,2),round(dm,2),(round(x,2),round(y,2)))
    ga[nm]=best
erg['grenzabstand']=ga
erg['fussabdruck_m2']=round(FP.area,2); erg['parzelle_m2']=round(parz.area,1); erg['innerhalb_parzelle']=bool(parz.buffer(0.01).contains(FP))
# AZ aus den Flächenzonen (IfcSpace)
f=ifcopenshell.open('/tmp/e0/802.ifc'); s=G.settings(); s.set('use-world-coords',True)
az={}
for sp in f.by_type('IfcSpace'):
    if 'Hausteil' not in (sp.LongName or ''): continue
    sh=G.create_shape(s,sp); v=np.array(sh.geometry.verts).reshape(-1,3); fa=np.array(sh.geometry.faces).reshape(-1,3)
    P=v[fa]; ps=[Polygon(t[:,:2]) for t in P if Polygon(t[:,:2]).area>1e-8]
    az[sp.LongName]=round(shapely.union_all(ps,grid_size=0.0005).area,2)
erg['az_flaechen']=az; erg['az_summe']=round(sum(az.values()),2)
erg['fussabdruck']=[(round(x+C0[0],3),round(y+C0[1],3)) for x,y in FP.exterior.coords]
json.dump(erg,open('/tmp/sec/bno/messwerte_802.json','w'),indent=1,ensure_ascii=False)
print(json.dumps({k:v for k,v in erg.items() if k!='fussabdruck'},indent=1,ensure_ascii=False))
