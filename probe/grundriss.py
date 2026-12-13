import json, sys, math
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union
from shapely import affinity
M=json.load(open('/tmp/e0/modell.json'))
STOREY=sys.argv[1]; SCALE=int(sys.argv[2]); OUT=sys.argv[3]
def mclass(n):
    n=n.lower()
    if 'beton' in n: return 'beton'
    if 'backstein' in n or 'kalksand' in n or 'stein'==n.strip() or 'mauerwerk' in n: return 'mauer'
    if any(k in n for k in ('steinwolle','xps','eps','dämm','glaswolle','swisspor')): return 'daemm'
    if 'luft' in n or 'hinterl' in n: return 'luft'
    if 'holz' in n: return 'holz'
    if 'putz' in n or 'gips' in n or 'gkp' in n or 'platte' in n: return 'putz'
    return 'andere'
SZ=[s['z'] for s in M['storeys'] if s['name']==STOREY][0]; CUT=SZ+1.0
inz=lambda e: e.get('z') and e['z'][0]<=CUT<=e['z'][1]
HAUS=STOREY[:5]
walls=[w for w in M['walls'] if w['layers'] and inz(w) and (w['storey'] or '').startswith(HAUS)]
ops=[o for o in M['openings'] if o.get('z') and o['z'][0]<=CUT+1.2 and o['z'][1]>=CUT and (o['storey'] or '').startswith(HAUS)]
ends=[tuple(round(c,2) for c in p[:2]) for w in walls for p in (w['p'][0],w['p'][-1])]
def near(pt):
    return sum(1 for e in ends if abs(e[0]-pt[0])<0.02 and abs(e[1]-pt[1])<0.02)>1
pieces=[]  # (class, polygon, wallid)
outl=[]
for w in walls:
    (x0,y0,_),(x1,y1,_)=w['p'][0],w['p'][-1]
    L=math.hypot(x1-x0,y1-y0)
    if L<0.01: continue
    ux,uy=(x1-x0)/L,(y1-y0)/L; nx,ny=-uy,ux
    tot=sum(t for _,t in w['layers'])
    e0=tot/2 if near((round(x0,2),round(y0,2))) else 0
    e1=tot/2 if near((round(x1,2),round(y1,2))) else 0
    a=(x0-ux*e0,y0-uy*e0); b=(x1+ux*e1,y1+uy*e1)
    s=w['off']; sgn=1 if w['sense']=='POSITIVE' else -1
    for name,t in w['layers']:
        d0,d1=s*sgn,(s+t)*sgn; s+=t
        poly=Polygon([(a[0]+nx*d0,a[1]+ny*d0),(b[0]+nx*d0,b[1]+ny*d0),(b[0]+nx*d1,b[1]+ny*d1),(a[0]+nx*d1,a[1]+ny*d1)])
        pieces.append((mclass(name),poly,w['id']))
# openings: cut
cuts=[]; syms=[]
wallby={w['id']:w for w in walls}
for o in ops:
    if not o['w']: continue
    x,y,_=o['pos']; dx,dy=o['dirx'][:2]
    w=wallby.get(o['host'])
    tot=sum(t for _,t in w['layers'])+0.1 if w else 0.6
    # Revit places at one corner; centre along dirx by width
    r=Polygon([(x,y),(x+dx*o['w'],y+dy*o['w']),(x+dx*o['w']-dy*tot*3,y+dy*o['w']+dx*tot*3),(x-dy*tot*3,y+dx*tot*3)])
    r=unary_union([r, affinity.rotate(r,180,origin=((x+x+dx*o['w'])/2,(y+y+dy*o['w'])/2))])
    cuts.append(r); syms.append((o,w))
cut=unary_union(cuts) if cuts else None
full=[(c,p,i) for c,p,i in pieces]
pieces=[(c,(p.difference(cut) if cut else p),i) for c,p,i in pieces]
import collections
ang=collections.Counter()
for w in walls:
    (x0,y0,_),(x1,y1,_)=w['p'][0],w['p'][-1]
    L=math.hypot(x1-x0,y1-y0)
    if L>0.5: ang[round(math.degrees(math.atan2(y1-y0,x1-x0))%90)]+=L
ROT=-ang.most_common(1)[0][0] if ang else 0
if ROT<-45: ROT+=90
O=(walls[0]['p'][0][0],walls[0]['p'][0][1])
pieces0=list(pieces)
pieces=[(c,affinity.rotate(p,ROT,origin=O),i) for c,p,i in pieces]
def R(x,y):
    a=math.radians(ROT); x-=O[0]; y-=O[1]
    return (O[0]+x*math.cos(a)-y*math.sin(a), O[1]+x*math.sin(a)+y*math.cos(a))
allp=unary_union([p for _,p,_ in pieces])
bar=[LineString([(o['pos'][0],o['pos'][1]),(o['pos'][0]+o['dirx'][0]*o['w'],o['pos'][1]+o['dirx'][1]*o['w'])]).buffer(0.06) for o,w in syms]
bar+=[LineString([tuple(q[:2]) for q in w['p']]).buffer(0.05) for w in M['walls'] if not w['layers'] and inz(w) and (w['storey'] or '').startswith(HAUS)]
fullp=unary_union([affinity.rotate(p,ROT,origin=O) for p in [p for _,p,_ in full]+bar]).buffer(0.005)
bx=box(*fullp.bounds).buffer(1)
rest=bx.difference(fullp)
rooms=[g for g in getattr(rest,'geoms',[rest]) if g.area>1.0 and not g.exterior.intersects(bx.exterior)]
rooms=[r.buffer(0.005) for r in rooms if not r.buffer(-0.3).is_empty]
hull=unary_union([fullp,*rooms]); hull=Polygon(max(getattr(hull,'geoms',[hull]),key=lambda g:g.area).exterior)
import json as J
cx,cy=hull.centroid.x,hull.centroid.y
def cw(pt): return (-math.atan2(pt[1]-cy,pt[0]-cx)+math.pi/2)%(2*math.pi)
rooms.sort(key=lambda r:cw((r.representative_point().x,r.representative_point().y)))
ngf=sum(r.area for r in rooms); gf=hull.area
KZ=STOREY.split(')')[-1].strip().split(' ')[0] if ')' in STOREY else 'G'
minx,miny,maxx,maxy=allp.bounds
pad=2.0; W=(maxx-minx+2*pad); H=(maxy-miny+2*pad)
mm=1000/SCALE  # mm per m on paper
def T0(x,y): return ((x-minx+pad)*mm, (maxy-y+pad)*mm)
def T(x,y): return T0(*R(x,y))
def path(g):
    out=''
    geoms=getattr(g,'geoms',[g])
    for p in geoms:
        if p.is_empty or p.geom_type!='Polygon': continue
        for ring in [p.exterior,*p.interiors]:
            out+='M'+' L'.join(f'{T0(*c)[0]:.2f},{T0(*c)[1]:.2f}' for c in ring.coords)+'Z '
    return out
st={'beton':'fill="url(#beton)"','mauer':'fill="url(#mauer)"','daemm':'fill="url(#daemm)"','luft':'fill="none"','holz':'fill="url(#holz)"','putz':'fill="#ddd"','andere':'fill="#bbb"'}
if SCALE>=100:
    st.update({'beton':'fill="#333"','mauer':'fill="#333"','daemm':'fill="url(#daemm)"','holz':'fill="#999"','putz':'fill="#333"','andere':'fill="#666"'})
lw=0.35 if SCALE<=50 else 0.25
svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W*mm:.0f}mm" height="{H*mm+25:.0f}mm" viewBox="0 0 {W*mm:.1f} {H*mm+25:.1f}" font-family="Arial">',
'<defs><pattern id="beton" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="2" fill="#cfcfcf"/><line x1="0" y1="0" x2="0" y2="2" stroke="#555" stroke-width="0.25"/></pattern>',
'<pattern id="mauer" width="1.5" height="1.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.5" height="1.5" fill="#f2c9b8"/><line x1="0" y1="0" x2="0" y2="1.5" stroke="#a33" stroke-width="0.25"/></pattern>',
'<pattern id="daemm" width="3" height="1.5" patternUnits="userSpaceOnUse"><rect width="3" height="1.5" fill="#fff8d0"/><path d="M0,1.5 L0.75,0 L1.5,1.5 L2.25,0 L3,1.5" fill="none" stroke="#999" stroke-width="0.15"/></pattern>',
'<pattern id="holz" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#e8cfa0"/></pattern></defs>',
'<rect width="100%" height="100%" fill="white"/>']
for c,p,_ in pieces:
    d=path(p)
    if d: svg.append(f'<path d="{d}" {st[c]} stroke="none"/>')
svg.append(f'<path d="{path(allp)}" fill="none" stroke="#000" stroke-width="{lw}"/>')
for o,w in syms:
    x,y,_=o['pos']; dx,dy=o['dirx'][:2]; ww=o['w']
    a=T(x,y); b=T(x+dx*ww,y+dy*ww)
    if o['cls']=='Window':
        svg.append(f'<line x1="{a[0]:.2f}" y1="{a[1]:.2f}" x2="{b[0]:.2f}" y2="{b[1]:.2f}" stroke="#06c" stroke-width="{lw}"/>')
    else:
        # door leaf + arc (direction approx: local y)
        ny=(-dy,dx); tip=T(x+ny[0]*ww,y+ny[1]*ww)
        svg.append(f'<line x1="{a[0]:.2f}" y1="{a[1]:.2f}" x2="{tip[0]:.2f}" y2="{tip[1]:.2f}" stroke="#000" stroke-width="{lw*0.7}"/>')
        r=ww*mm
        svg.append(f'<path d="M{tip[0]:.2f},{tip[1]:.2f} A{r:.2f},{r:.2f} 0 0 1 {b[0]:.2f},{b[1]:.2f}" fill="none" stroke="#000" stroke-width="{lw*0.4}" stroke-dasharray="1,0.6"/>')
fs=2.6 if SCALE<=50 else 2.2
for n,r in enumerate(rooms,1):
    p=r.representative_point(); x,y=T0(p.x,p.y)
    svg.append(f'<path d="{path(r)}" fill="#e9f3ff" fill-opacity="0.35" stroke="none"/>')
    svg.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{fs}" text-anchor="middle">{KZ}.{n:02d}</text><text x="{x:.1f}" y="{y+fs*1.2:.1f}" font-size="{fs*0.9}" text-anchor="middle">{r.area:.1f} m²</text>')
dn=0; fn=0
for o,w in sorted(syms,key=lambda ow:cw(R(*ow[0]['pos'][:2]))):
    x,y,_=o['pos']; dx,dy=o['dirx'][:2]; ww=o['w']
    mx,my=x+dx*ww/2,y+dy*ww/2
    off=0.55 if SCALE<=50 else 0.75
    tx,ty=T(mx-dy*off,my+dx*off)
    if o['cls']=='Window':
        fn+=1; lab=f'F{fn} {ww*100:.0f}/{(o["h"] or 0)*100:.0f}'
    else:
        dn+=1; lab=f'T{KZ}.{dn:02d} {ww*100:.0f}/{(o["h"] or 0)*100:.0f}'
    svg.append(f'<text x="{tx:.1f}" y="{ty:.1f}" font-size="{fs*0.8}" text-anchor="middle" fill="#333">{lab}</text>')
svg.append(f'<text x="{pad*mm:.1f}" y="{H*mm+16:.1f}" font-size="{fs}">SIA 416 (aus Modell): GF {gf:.1f} m² · NGF {ngf:.1f} m² · KF {gf-ngf:.1f} m² ({(gf-ngf)/gf*100:.0f} %)</text>')
J.dump(dict(storey=STOREY,gf=gf,ngf=ngf,rooms=[r.area for r in rooms]),open(OUT.replace('.svg','.json'),'w'))
# scale bar & title
svg.append(f'<text x="{pad*mm:.1f}" y="{H*mm+10:.1f}" font-size="{4 if SCALE<=50 else 3}">802 — {STOREY} — 1:{SCALE} — aus IFC (Revit) gelesen, Probe E0</text>')
svg.append('</svg>')
open(OUT,'w').write('\n'.join(svg))
print(OUT,len(walls),'Wände',len(ops),'Öffnungen', f'{W:.1f}x{H:.1f} m')

import ezdxf
from ezdxf.enums import TextEntityAlignment
doc=ezdxf.new('R2018'); doc.units=6; msp=doc.modelspace()
LAY={'beton':('A_WAND_BETON',8),'mauer':('A_WAND_MAUERWERK',1),'daemm':('A_WAND_DAEMMUNG',2),'luft':('A_WAND_LUFT',9),'holz':('A_WAND_HOLZ',30),'putz':('A_WAND_PUTZ',252),'andere':('A_WAND_ANDERE',7)}
for n,c in LAY.values(): doc.layers.add(n,color=c)
for n,c in [('A_RAUM',150),('A_TEXT',7),('A_FENSTER',5),('A_TUER',7)]: doc.layers.add(n,color=c)
PAT={'beton':'ANSI31','mauer':'ANSI31','daemm':'AR-SAND'}
def rings(g):
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='Polygon' and not q.is_empty: yield q
for c,g,_ in pieces0:
    g=g.difference(cut) if cut else g
    for q in rings(g):
        lay=LAY[c][0]; msp.add_lwpolyline(list(q.exterior.coords),close=True,dxfattribs={'layer':lay})
        if c in PAT:
            h=msp.add_hatch(dxfattribs={'layer':lay}); h.set_pattern_fill(PAT[c],scale=0.02 if c!='daemm' else 0.01)
            h.paths.add_polyline_path(list(q.exterior.coords)[:-1],is_closed=True)
for n,r in enumerate(rooms,1):
    r0=affinity.rotate(r,-ROT,origin=O)
    for q in rings(r0):
        msp.add_lwpolyline(list(q.exterior.coords),close=True,dxfattribs={'layer':'A_RAUM'})
        pt=q.representative_point()
        msp.add_text(f'{KZ}.{n:02d}  {r.area:.1f} m2',height=0.2,rotation=-ROT,dxfattribs={'layer':'A_TEXT'}).set_placement((pt.x,pt.y),align=TextEntityAlignment.MIDDLE_CENTER)
for o,w in syms:
    x,y,_=o['pos']; dx,dy=o['dirx'][:2]; ww=o['w']
    if o['cls']=='Window': msp.add_line((x,y),(x+dx*ww,y+dy*ww),dxfattribs={'layer':'A_FENSTER'})
    else:
        msp.add_line((x,y),(x-dy*ww,y+dx*ww),dxfattribs={'layer':'A_TUER'})
        a=math.degrees(math.atan2(dy,dx)); msp.add_arc((x,y),ww,a,a+90,dxfattribs={'layer':'A_TUER'})
doc.saveas(OUT.replace('.svg','.dxf'))
