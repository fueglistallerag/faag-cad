import json, sys, math
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union
from shapely.validation import make_valid
import shapely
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
    if 'glas' in n or 'unnamed' in n: return 'glas'
    if 'putz' in n or 'gips' in n or 'gkp' in n or 'platte' in n: return 'putz'
    return 'andere'
SZ=[s['z'] for s in M['storeys'] if s['name']==STOREY][0]; CUT=SZ+1.0
inz=lambda e: e.get('z') and e['z'][0]<=CUT<=e['z'][1]
HAUS=STOREY[:5]
own=[w for w in M['walls'] if w['layers'] and inz(w) and (w['storey'] or '').startswith(HAUS)]
_xs=[q[0] for w in own for q in w['p']]; _ys=[q[1] for w in own for q in w['p']]
BB=(min(_xs)-0.8,min(_ys)-0.8,max(_xs)+0.8,max(_ys)+0.8)
def inbb(w): return all(BB[0]<=q[0]<=BB[2] and BB[1]<=q[1]<=BB[3] for q in w['p'])
# auch Wände anderer Gebäudeteile, die auf dieser Schnitthöhe angeschnitten sind (Split-Level)
_ownl=unary_union([LineString([tuple(q[:2]) for q in w['p']]) for w in own]).buffer(0.6)
walls=own+[w for w in M['walls'] if w['layers'] and inz(w) and w not in own and inbb(w) and LineString([tuple(q[:2]) for q in w['p']]).intersects(_ownl)]
ops=[o for o in M['openings'] if o.get('z') and o['z'][0]<=CUT+1.2 and o['z'][1]>=CUT and (o['storey'] or '').startswith(HAUS)]
# --- Wände mit Gehrung und T-Stössen ---
def norm(v):
    l=math.hypot(*v); return (v[0]/l,v[1]/l)
G={}
for w in walls:
    (x0,y0,_),(x1,y1,_)=w['p'][0],w['p'][-1]
    L=math.hypot(x1-x0,y1-y0)
    if L<0.01: continue
    u=((x1-x0)/L,(y1-y0)/L); n=(-u[1],u[0])
    sgn=1 if w['sense']=='POSITIVE' else -1; cum=0; lay=[]
    fl=-1 if (w.get('ydir') and w['ydir'][0]*n[0]+w['ydir'][1]*n[1]<0) else 1
    for name,t in w['layers']:
        d0,d1=fl*(w['off']+sgn*cum),fl*(w['off']+sgn*(cum+t)); cum+=t; cl=mclass(name); cl='install' if (cl=='luft' and not any(mclass(nm)=='daemm' for nm,_ in w['layers'])) else cl; lay.append((cl,min(d0,d1),max(d0,d1)))
    G[w['id']]=dict(a=(x0,y0),b=(x1,y1),L=L,u=u,n=n,lay=lay,tot=sum(t for _,t in w['layers']),cut=[None,None],ext=[0,0],host=[None,None])
# --- Aussenwände: Dämmung immer aussen (Gebäudemitte als Bezug; Revit-Spiegelungen sind sonst nicht eindeutig) ---
_cx=sum(q[0] for w in own for q in w['p'])/max(1,sum(len(w['p']) for w in own)); _cy=sum(q[1] for w in own for q in w['p'])/max(1,sum(len(w['p']) for w in own))
for k,g in G.items():
    cl=[c for c,_,_ in g['lay']]
    if 'daemm' in cl and ('mauer' in cl or 'beton' in cl):
        md=sum((a+b)/2 for c,a,b in g['lay'] if c=='daemm'); ms=sum((a+b)/2 for c,a,b in g['lay'] if c in('mauer','beton'))
        md/=cl.count('daemm'); ms/=sum(1 for c in cl if c in ('mauer','beton'))
        mx,my=(g['a'][0]+g['b'][0])/2-_cx,(g['a'][1]+g['b'][1])/2-_cy
        aussen=mx*g['n'][0]+my*g['n'][1]   # >0: +n zeigt nach aussen
        if (md-ms)*aussen<0:
            g['lay']=sorted([(c,-b,-a) for c,a,b in g['lay']],key=lambda l:l[1])
# --- Fassade als Einzelschichten (Revit) zu einem Aufbau zusammenfassen ---
def proj(g,pt): return (pt[0]-g['a'][0])*g['u'][0]+(pt[1]-g['a'][1])*g['u'][1], (pt[0]-g['a'][0])*g['n'][0]+(pt[1]-g['a'][1])*g['n'][1]
changed=True
while changed:
    changed=False
    ks=list(G)
    for i in range(len(ks)):
        for j in range(len(ks)):
            if i==j or ks[i] not in G or ks[j] not in G: continue
            g,h=G[ks[i]],G[ks[j]]
            dot=g['u'][0]*h['u'][0]+g['u'][1]*h['u'][1]
            if abs(dot)<0.999: continue
            ta,da=proj(g,h['a']); tb,db=proj(g,h['b'])
            if abs(da-db)>0.02: continue
            sn=1 if (g['n'][0]*h['n'][0]+g['n'][1]*h['n'][1])>0 else -1
            hl=[(c,da+sn*d0,da+sn*d1) for c,d0,d1 in h['lay']]; hl=[(c,min(a,b),max(a,b)) for c,a,b in hl]
            gmin=min(d for _,d,_ in g['lay']); gmax=max(d for _,_,d in g['lay'])
            hmin=min(d for _,d,_ in hl); hmax=max(d for _,_,d in hl)
            gap=max(hmin-gmax,gmin-hmax)
            if gap>0.03 or gap<-0.01: continue
            lo,hi=min(ta,tb),max(ta,tb); ov=min(hi,g['L'])-max(lo,0)
            if ov<0.6*min(g['L'],hi-lo): continue
            t0=min(0,lo); t1=max(g['L'],hi)
            a=(g['a'][0]+g['u'][0]*t0,g['a'][1]+g['u'][1]*t0); b=(g['a'][0]+g['u'][0]*t1,g['a'][1]+g['u'][1]*t1)
            g['a'],g['b'],g['L']=a,b,t1-t0
            g['lay']=sorted(g['lay']+hl,key=lambda l:l[1]); g['tot']=max(d for _,_,d in g['lay'])-min(d for _,d,_ in g['lay'])
            g.setdefault('merged',[]).append(ks[j]); del G[ks[j]]; changed=True
ids=list(G)
def inter(g,h):
    (ax,ay),(ux,uy)=g['a'],g['u']; (bx_,by_),(vx,vy)=h['a'],h['u']
    den=ux*vy-uy*vx
    if abs(den)<0.3: return None
    t=((bx_-ax)*vy-(by_-ay)*vx)/den
    return (ax+ux*t, ay+uy*t), t
def halfplane(X,b,u_in):
    p=(-b[1],b[0]); s=1 if (b[0]*u_in[1]-b[1]*u_in[0])>0 else -1
    B=60
    return Polygon([(X[0]-b[0]*B,X[1]-b[1]*B),(X[0]+b[0]*B,X[1]+b[1]*B),(X[0]+b[0]*B+p[0]*B*s,X[1]+b[1]*B+p[1]*B*s),(X[0]-b[0]*B+p[0]*B*s,X[1]-b[1]*B+p[1]*B*s)])
def classes(g): return [c for c,_,_ in g['lay']]
def extfar(g,e,h,fallback):
    E=g['a'] if e==0 else g['b']; uo=(-g['u'][0],-g['u'][1]) if e==0 else g['u']
    s=uo[0]*h['n'][0]+uo[1]*h['n'][1]
    if abs(s)<0.3: return fallback
    dE=(E[0]-h['a'][0])*h['n'][0]+(E[1]-h['a'][1])*h['n'][1]
    face=max(d for _,_,d in h['lay']) if s>0 else min(d for _,d,_ in h['lay'])
    x=(face-dE)/s
    return x if -0.05<x<1.0 else fallback
def tcut(g,e,h):
    uo=(-g['u'][0],-g['u'][1]) if e==0 else g['u']
    s=uo[0]*h['n'][0]+uo[1]*h['n'][1]
    if abs(s)<0.3: return
    face=max(d for _,_,d in h['lay']) if s>0 else min(d for _,d,_ in h['lay'])
    X=(h['a'][0]+h['n'][0]*face,h['a'][1]+h['n'][1]*face)
    g['cut'][e]=halfplane(X,h['u'],(-uo[0],-uo[1])); g['ext'][e]=max(g['ext'][e],0.8)
for i in range(len(ids)):
    for j in range(i+1,len(ids)):
        g,h=G[ids[i]],G[ids[j]]
        r=inter(g,h)
        if not r: continue
        X,tg=r
        th=((X[0]-h['a'][0])*h['u'][0]+(X[1]-h['a'][1])*h['u'][1])
        tol=max(g['tot'],h['tot'])/1.0+0.05
        eg=0 if abs(tg)<=tol else (1 if abs(tg-g['L'])<=tol else None)
        eh=0 if abs(th)<=tol else (1 if abs(th-h['L'])<=tol else None)
        samekind=len(g['lay'])==len(h['lay']) and (len(g['lay'])>1 or classes(g)==classes(h))
        simil=('daemm' in classes(g) and 'daemm' in classes(h)) or (abs(g['tot']-h['tot'])<0.06 and set(classes(g))==set(classes(h)))
        if eg is not None and eh is not None and simil:
            ug=g['u'] if eg==0 else (-g['u'][0],-g['u'][1])
            uh=h['u'] if eh==0 else (-h['u'][0],-h['u'][1])
            # rechtwinkliger Stoss: die längere Wand läuft durch, die andere stösst an, je Schicht
            A,ea,ua,B,eb,ub=(g,eg,ug,h,eh,uh) if g['L']>=h['L'] else (h,eh,uh,g,eg,ug)
            def line(W,d): return (W['a'][0]+W['n'][0]*d,W['a'][1]+W['n'][1]*d)
            sA=ub[0]*A['n'][0]+ub[1]*A['n'][1]   # wo liegt B von A aus
            sB=ua[0]*B['n'][0]+ua[1]*B['n'][1]   # wo liegt A von B aus
            Bfar_all=min(d for _,d,_ in B['lay']) if sB>0 else max(d for _,_,d in B['lay'])
            Anear_all=max(d for _,_,d in A['lay']) if sA>0 else min(d for _,d,_ in A['lay'])
            A.setdefault('lcut',[{}, {}]); B.setdefault('lcut',[{}, {}])
            for i_,(c,d0,d1) in enumerate(A['lay']):
                m=[(x0,x1) for cc,x0,x1 in B['lay'] if cc==c]
                f=(min(x0 for x0,_ in m) if sB>0 else max(x1 for _,x1 in m)) if m else Bfar_all
                A['lcut'][ea][i_]=halfplane(line(B,f),B['u'],ua)
            for i_,(c,d0,d1) in enumerate(B['lay']):
                m=[(x0,x1) for cc,x0,x1 in A['lay'] if cc==c]
                f=(max(x1 for _,x1 in m) if sA>0 else min(x0 for x0,_ in m)) if m else Anear_all
                B['lcut'][eb][i_]=halfplane(line(A,f),A['u'],ub)
            for W,e,tt in ((A,ea,tg if A is g else th),(B,eb,th if B is h else tg)):
                W['ext'][e]=max(W['ext'][e],(abs(tt) if e==0 else abs(tt-W['L']))+max(A['tot'],B['tot'])+0.3)
        elif eg is not None and eh is not None:
            th_,tn_=(g,h) if g['tot']>=h['tot'] else (h,g)
            e_th=eg if th_ is g else eh; e_tn=eh if th_ is g else eg
            t_th=tg if th_ is g else th; t_tn=th if th_ is g else tg
            tn_['ext'][e_tn]=max(tn_['ext'][e_tn],(abs(t_tn) if e_tn==0 else abs(t_tn-tn_['L']))+th_['tot']/2-0.005); tn_['host'][e_tn]=[k for k in G if G[k] is th_][0]; tcut(tn_,e_tn,th_)
            th_['ext'][e_th]=max(th_['ext'][e_th],(abs(t_th) if e_th==0 else abs(t_th-th_['L']))+tn_['tot']/2)
        elif eg is not None and eh is None and -0.01<th<h['L']+0.01:
            g['ext'][eg]=max(g['ext'][eg],extfar(g,eg,h,h['tot']/2+0.01)); g['host'][eg]=ids[j]; tcut(g,eg,h)
        elif eh is not None and eg is None and -0.01<tg<g['L']+0.01:
            h['ext'][eh]=max(h['ext'][eh],extfar(h,eh,g,g['tot']/2+0.01)); h['host'][eh]=ids[i]; tcut(h,eh,g)
def layerpolys(g):
    u,n=g['u'],g['n']
    a=(g['a'][0]-u[0]*g['ext'][0],g['a'][1]-u[1]*g['ext'][0]); b=(g['b'][0]+u[0]*g['ext'][1],g['b'][1]+u[1]*g['ext'][1])
    out=[]
    for i_,(c,d0,d1) in enumerate(g['lay']):
        p=Polygon([(a[0]+n[0]*d0,a[1]+n[1]*d0),(b[0]+n[0]*d0,b[1]+n[1]*d0),(b[0]+n[0]*d1,b[1]+n[1]*d1),(a[0]+n[0]*d1,a[1]+n[1]*d1)])
        for e_,hp in enumerate(g['cut']):
            lc=g.get('lcut',[{},{}])[e_].get(i_)
            if lc is not None: hp=lc
            if hp is not None: p=p.intersection(hp)
        out.append((c,p))
    return out
LP={k:layerpolys(g) for k,g in G.items()}
pieces=[]
for k,g in G.items():
    hostlay=[]
    for hid in g['host']:
        if hid: hostlay+=LP[hid]
    for c,p in LP[k]:
        other=[q for cc,q in hostlay if cc!=c]
        if other: p=p.difference(unary_union(other))
        p=shapely.set_precision(make_valid(p),0.0005).buffer(0)
        if not p.is_empty: pieces.append((c,p,k))
# --- Öffnungen in der Wandachse ---
cuts=[]; syms=[]
wallby={w['id']:w for w in walls}
for o in ops:
    if not o['w']: continue
    ALIAS={m:k for k,gg in G.items() for m in gg.get('merged',[])}
    g=G.get(o['host']) or G.get(ALIAS.get(o['host']))
    x,y,_=o['pos']; dx,dy=o['dirx'][:2]
    if not g:
        continue
    t=(x-g['a'][0])*g['u'][0]+(y-g['a'][1])*g['u'][1]
    sgn=1 if dx*g['u'][0]+dy*g['u'][1]>0 else -1
    t0,t1=sorted((t,t+sgn*o['w']))
    dmin=min(d0 for _,d0,_ in g['lay']); dmax=max(d1 for _,_,d1 in g['lay'])
    def P(tt,dd,g=g): return (g['a'][0]+g['u'][0]*tt+g['n'][0]*dd, g['a'][1]+g['u'][1]*tt+g['n'][1]*dd)
    _cutfull=Polygon([P(t0,dmin-0.01),P(t1,dmin-0.01),P(t1,dmax+0.01),P(t0,dmax+0.01)])
    # Lage Fensterrahmen: Grenze Dämmung/Mauer, sonst Mitte
    dw=(dmin+dmax)/2
    for (c1,a1,b1),(c2,a2,b2) in zip(g['lay'],g['lay'][1:]):
        if {c1,c2}&{'daemm'} and ({c1,c2}&{'mauer','beton'}): dw=b1
    dins=[(d0+d1)/2 for c,d0,d1 in g['lay'] if c=='daemm']
    _st=[(d0+d1)/2 for c,d0,d1 in g['lay'] if c in ('mauer','beton')]
    so=(1 if sum(dins)/len(dins)>sum(_st)/len(_st) else -1) if (dins and _st) else (-1 if (dins and dins[0]<dw) else 1)   # Richtung nach aussen
    FRONT=False   # Option je Fenstertyp: aussen Dämmung bündig (Vorgabe: aussen Mauerwerk bündig mit Anschlag)
    if FRONT and dins: dw=(min(d0 for c,d0,d1 in g['lay'] if c=='daemm') if so<0 else max(d1 for c,d0,d1 in g['lay'] if c=='daemm'))
    UEB=0.04 if (o['cls']=='Window' and dins and not FRONT) else 0.0   # Anschlag: Dämmung überdeckt den Rahmen
    if UEB:
        din=dmax+0.01 if so<0 else dmin-0.01; dout=dmin-0.01 if so<0 else dmax+0.01
        cuts.append(Polygon([P(t0,dw),P(t1,dw),P(t1,din),P(t0,din)]))
        cuts.append(Polygon([P(t0+UEB,dw-so*0.001),P(t1-UEB,dw-so*0.001),P(t1-UEB,dout),P(t0+UEB,dout)]))
    else: cuts.append(_cutfull)
    syms.append(dict(o=o,g=g,t0=t0,t1=t1,dmin=dmin,dmax=dmax,dw=dw,P=P,so=so,ueb=UEB))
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
allp=shapely.union_all([p for _,p,_ in pieces],grid_size=0.0005)
bar=[Polygon([s['P'](s['t0'],s['dmin']),s['P'](s['t1'],s['dmin']),s['P'](s['t1'],s['dmax']),s['P'](s['t0'],s['dmax'])]) for s in syms]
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
import os
SCH=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'schraffuren.json')))
MS='50' if SCALE<=50 else '100'
st={}; pdefs=[]
for c,v in SCH.items():
    if c.startswith('_'): continue
    s=v[MS]; m=s.get('muster','voll')
    if m=='leer': st[c]='fill="none"'; continue
    if m=='voll': st[c]=f'fill="{s["grund"]}"'; continue
    A=s.get('abstand',2.0); col=s.get('strich','#555'); sw=s.get('staerke',0.2)
    if m=='linie':
        pdefs.append(f'<pattern id="p_{c}" width="{A}" height="{A}" patternUnits="userSpaceOnUse" patternTransform="rotate({s.get("winkel",45)})"><rect width="{A}" height="{A}" fill="{s["grund"]}"/><line x1="0" y1="0" x2="0" y2="{A}" stroke="{col}" stroke-width="{sw}"/></pattern>')
    else:
        h=A/2
        pdefs.append(f'<pattern id="p_{c}" width="{A}" height="{h}" patternUnits="userSpaceOnUse"><rect width="{A}" height="{h}" fill="{s["grund"]}"/><path d="M0,{h} L{A/4},0 L{A/2},{h} L{3*A/4},0 L{A},{h}" fill="none" stroke="{col}" stroke-width="{sw}"/></pattern>')
    st[c]=f'fill="url(#p_{c})"'
lw=0.35 if SCALE<=50 else 0.25
svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W*mm:.0f}mm" height="{H*mm+25:.0f}mm" viewBox="0 0 {W*mm:.1f} {H*mm+25:.1f}" font-family="Arial">',
'<defs>'+''.join(pdefs)+'</defs>',
'<rect width="100%" height="100%" fill="white"/>']
for c in st:
    u=unary_union([q.buffer(0.002,join_style=2) for cc,q,_ in pieces if cc==c]).buffer(-0.002,join_style=2)
    d=path(u)
    if d: svg.append(f'<path d="{d}" {st[c]} stroke="#000" stroke-width="{lw*0.25}"/>')
svg.append(f'<path d="{path(allp)}" fill="none" stroke="#000" stroke-width="{lw}"/>')
def symlines(s):
    o,g,P=s['o'],s['g'],s['P']; t0,t1,dw=s['t0'],s['t1'],s['dw']
    L=[]; A=[]
    if o['cls']=='Window':
        so=s['so']; RT=0.07; di=dw-so*RT   # Rahmen aussen Mauerwerk bündig, 7 cm tief
        for dd in (dw,di): L.append(('F',P(t0,dd),P(t1,dd)))
        L.append(('F',P(t0,dw),P(t0,di))); L.append(('F',P(t1,dw),P(t1,di)))
        if SCALE<=50: L.append(('G',P(t0,(dw+di)/2),P(t1,(dw+di)/2)))
        outer=s['dmin'] if so<0 else s['dmax']; u=s['ueb']
        L.append(('S',P(t0+u,outer),P(t1-u,outer)))
    else:
        face=s['dmax']; w=t1-t0
        hinge=P(t0,face); tip=(hinge[0]+g['n'][0]*w,hinge[1]+g['n'][1]*w)
        L.append(('T',hinge,tip)); A.append((hinge,w,tip,P(t1,face)))
    return L,A
for s in syms:
    L,A=symlines(s)
    for k,a_,b_ in L:
        a1=T(*a_); b1=T(*b_)
        col={'F':'#000','G':('#06c' if SCALE<=50 else None),'S':'#000','T':'#000'}[k]
        if col is None: continue
        wdt={'F':lw*0.5,'G':lw*0.6,'S':lw*0.4,'T':lw*0.7}[k]
        svg.append(f'<line x1="{a1[0]:.2f}" y1="{a1[1]:.2f}" x2="{b1[0]:.2f}" y2="{b1[1]:.2f}" stroke="{col}" stroke-width="{wdt}"/>')
    for c_,r_,tip,end in A:
        t_=T(*tip); e_=T(*end); rr=r_*mm
        svg.append(f'<path d="M{t_[0]:.2f},{t_[1]:.2f} A{rr:.2f},{rr:.2f} 0 0 1 {e_[0]:.2f},{e_[1]:.2f}" fill="none" stroke="#000" stroke-width="{lw*0.4}" stroke-dasharray="1,0.6"/>')
        svg.append(f'<path d="M{t_[0]:.2f},{t_[1]:.2f} A{rr:.2f},{rr:.2f} 0 0 0 {e_[0]:.2f},{e_[1]:.2f}" fill="none" stroke="#000" stroke-width="0"/>') if False else None
fs=2.6 if SCALE<=50 else 2.2
for n,r in enumerate(rooms,1):
    p=r.representative_point(); x,y=T0(p.x,p.y)
    svg.append(f'<path d="{path(r)}" fill="#e9f3ff" fill-opacity="0.35" stroke="none"/>')
    svg.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{fs}" text-anchor="middle">{KZ}.{n:02d}</text><text x="{x:.1f}" y="{y+fs*1.2:.1f}" font-size="{fs*0.9}" text-anchor="middle">{r.area:.1f} m²</text>')
dn=0; fn=0
_b=[T0(*c) for c in (allp.convex_hull.exterior.coords)]
BX=(min(x for x,_ in _b),min(y for _,y in _b),max(x for x,_ in _b),max(y for _,y in _b))
for s in sorted(syms,key=lambda s:cw(R(*s['P']((s['t0']+s['t1'])/2,0)))):
    o=s['o']; ww=o['w']
    off=0.45 if SCALE<=50 else 0.6
    side=s['dmin']-off if o['cls']=='Window' else s['dmax']+off
    tx,ty=T(*s['P']((s['t0']+s['t1'])/2,side)); anc='middle'
    if o['cls']=='Window':
        tm=(s['t0']+s['t1'])/2; ofc=s['dmin'] if s['so']<0 else s['dmax']
        a_=T(*s['P'](tm,ofc)); b_=T(*s['P'](tm,ofc+s['so']))
        vx,vy=b_[0]-a_[0],b_[1]-a_[1]; gap=4.0 if SCALE<=50 else 3.0
        if abs(vy)>=abs(vx):
            tx=a_[0]; ty=(BX[1]-gap) if vy<0 else (BX[3]+gap+fs*0.8)
        else:
            ty=a_[1]+fs*0.3
            if vx<0: tx=BX[0]-gap; anc='end'
            else: tx=BX[2]+gap; anc='start'
    if o['cls']=='Window':
        fn+=1; lab=f'F{fn} {ww*100:.0f}/{(o["h"] or 0)*100:.0f}'
    else:
        dn+=1; lab=f'T{KZ}.{dn:02d} {ww*100:.0f}/{(o["h"] or 0)*100:.0f}'
    svg.append(f'<text x="{tx:.1f}" y="{ty:.1f}" font-size="{fs*0.8}" text-anchor="{anc}" fill="#333">{lab}</text>')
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
LAY={'beton':('A_WAND_BETON',8),'mauer':('A_WAND_MAUERWERK',1),'daemm':('A_WAND_DAEMMUNG',2),'luft':('A_WAND_LUFT',9),'holz':('A_WAND_HOLZ',30),'putz':('A_WAND_PUTZ',252),'andere':('A_WAND_ANDERE',7),'glas':('A_WAND_GLAS',4),'install':('A_WAND_INSTALLATION',253)}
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
for s in syms:
    L,A=symlines(s)
    for k,a_,b_ in L: msp.add_line(a_,b_,dxfattribs={'layer':'A_TUER' if k=='T' else 'A_FENSTER'})
    for c_,r_,tip,end in A:
        a0=math.degrees(math.atan2(tip[1]-c_[1],tip[0]-c_[0])); a1=math.degrees(math.atan2(end[1]-c_[1],end[0]-c_[0]))
        msp.add_arc(c_,r_,min(a0,a1),max(a0,a1),dxfattribs={'layer':'A_TUER'})
doc.saveas(OUT.replace('.svg','.dxf'))
