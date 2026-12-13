import sys; sys.path.insert(0,'/tmp/sec')
from zeichnen import *
M=int(sys.argv[2]) if len(sys.argv)>2 else 100
NAMEN={'A':'Schnitt A-A','B':'Schnitt B-B'}
def bau(o): return keep(o) and o['cls'] in('IfcWall','IfcWallStandardCase','IfcSlab','IfcRoof','IfcWindow','IfcDoor','IfcRailing','IfcStairFlight','IfcBuildingElementProxy')
def wandklasse(o):
    t=(o['typ']+' '+o['name']).lower()
    if 'gips' in t or 'ständer' in t or 'leicht' in t or 'vorwand' in t: return 'leicht'
    return 'massiv'
SCHN={
 # Name: (Punkt in u/v relativ, Blickrichtung)
 'A': ('v', None, V),    # Längsschnitt, Blick nach Norden
 'B': ('u', None, -U),   # Querschnitt durch Haus B, Blick nach Westen
}
def mach(nm, Q, d):
    faces,cuts,r=render(d,Q,sel=bau)
    vis=sichtbar(faces,key=0)
    allg=shapely.union_all([f[2] for f in faces]+[c[0] for c in cuts])
    h0,z0,h1,z1=allg.bounds
    ter=terrain_line(d,Q+d*0.001,r)
    ter=[(h,z) for h,z in ter if h0-3<=h<=h1+3]
    B=Blatt(h0-3,h1+3,min(z0,min([z for _,z in ter] or [z0]))-0.5,z1+1,M=M)
    # Ansicht hinter der Schnittebene (heller)
    for g,fill,kd in vis:
        B.poly(g,fill,stroke='#555',sw=0.13)
    # Schnittflächen
    waende=[c for c in cuts if c[1]=='wand']
    pruef=[]; boden_alt=0; boden_neu=0
    for g,kd,o in cuts:
        if kd=='boden':
            zb0,zb1=g.bounds[1],g.bounds[3]
            # massive Wände, die auf dieser Decke stehen (Fuss im Bodenaufbau oder knapp darüber)
            cut=[]
            for wg,_,wo in waende:
                if wandklasse(wo)!='massiv': continue
                wb=wg.bounds
                if wb[1]<=zb1+0.03 and wb[3]>zb1+0.5 and wb[2]>g.bounds[0] and wb[0]<g.bounds[2]:
                    # Wandfuss bis Unterkante Bodenaufbau verlängern
                    for p in polys(wg):
                        pb=p.bounds
                        if pb[3]-pb[1]<1.5 or pb[1]>zb1+0.03 or pb[2]-pb[0]<0.08: continue
                        fuss=p.intersection(box(wb[0]-1,zb1-0.001,wb[2]+1,zb1+0.05))
                        if fuss.is_empty: continue
                        fb=fuss.bounds
                        if fb[2]-fb[0]<0.08: continue
                        cut.append(box(fb[0],zb0-0.001,fb[2],zb1+0.001))
            neu=g
            if cut:
                cu=shapely.union_all(cut); neu=shapely.difference(g,cu,grid_size=0.0005)
                weg=shapely.intersection(g,cu,grid_size=0.0005)
                if weg.area>1e-4: pruef.append(weg)
            boden_alt+=g.bounds[2]-g.bounds[0]; 
            fill='#fff' if M>=100 else '#f3ead8'
            B.poly(neu,fill,sw=0.18,layer='A_BODEN')
            if M<100:
                # Schichtlinien Parkett 2 / UB 6 / TSD 2 / EPS 2 cm von oben
                for p in polys(neu):
                    b=p.bounds
                    for dz in (0.02,0.08,0.10):
                        ln=p.intersection(LineString([(b[0]-1,b[3]-dz),(b[2]+1,b[3]-dz)]))
                        for seg in getattr(ln,'geoms',[ln]):
                            if seg.geom_type=='LineString' and seg.length>0: B.line(list(seg.coords),stroke='#000',sw=0.1,layer='A_BODEN')
        elif kd in('wand','decke'):
            if M>=100: B.poly(g,'#000',sw=0.18,layer='A_SCHNITT')
            else: B.poly(g,'#bdbdbd' if kd=='decke' else '#e8a08f',sw=0.25,layer='A_SCHNITT')
        elif kd=='daemm': B.poly(g,'#fff' if M>=100 else '#fff3a6',sw=0.18,layer='A_SCHNITT')
        elif kd=='dach': B.poly(g,'#7a7a7a',sw=0.18,layer='A_SCHNITT')
        elif kd=='oeffnung': B.poly(g,'#fff',sw=0.13,layer='A_SCHNITT')
        else: B.poly(g,'#ddd',sw=0.13,layer='A_SCHNITT')
    # Terrain und Kennzeichnung der korrigierten Stellen
    B.line(ter,sw=0.5)
    for w in pruef:
        for p in polys(w):
            c=p.centroid; B.el.append('<circle cx="%.2f" cy="%.2f" r="1.6" fill="none" stroke="#d00" stroke-width="0.3"/>'%B.tx(c.x,c.y))
    for t,zz in [('EG Haus A',662.33),('OG Haus A',665.29),('DG Haus A',668.22)]:
        B.kote(h0-1,zz,f'{t} {zz:.2f}',links=True)
    for t,zz in [('UG Haus B',661.36),('EG Haus B',664.17),('OG Haus B',667.07),('DG Haus B',670.05)]:
        B.kote(h1+1,zz,f'{t} {zz:.2f}')
    B.text(h0,z0-0.35,'Rote Kreise: Bodenaufbau unter massiver Wand getrennt (Revit führt ihn durch)',size=2,fill='#d00')
    B.svg(f'/tmp/sec/out/schnitt_{nm}_{M}.svg',f'{NAMEN[nm]} 1:{M} (aus dem Modell)')
    B.save(f'/tmp/sec/out/schnitt_{nm}_{M}.dxf')
    print(nm,M,'korrigiert',len(pruef),flush=True)
    return len(pruef)
W=np.vstack([o['v'] for o in D if o['cls'].startswith('IfcWall')])
wanted=sys.argv[1]
if wanted=='A':
    # Längsschnitt durch beide Häuser: v so, dass beide getroffen werden
    Q=np.array([0,0,0.])+V*float(sys.argv[3] if len(sys.argv)>3 else 3.0)
    mach('A',Q,V)
else:
    Q=np.array([0,0,0.])+U*float(sys.argv[3] if len(sys.argv)>3 else 4.0)
    mach('B',Q,-U)
