"""A single eight-instant driver. A signed table of changes in controller
space dresses that driver. Ground stride is always integrated *after* the
wardrobe is selected. Positive X is the wearer's right and +Y is forward.
"""
from support import *
from pathlib import Path
import os
DATA=Path(__file__).resolve().parent/'data'
if os.getenv('RIG06_CONTROL')=='05':DATA=DATA.parent.parent/'rig05/data'
def loadfile(f):return json.loads(Path(f).read_text())
def decode(dataset,human):
    base=dataset['driver'];adds=dataset['load']
    rows=[]
    for row,delta in zip(base,adds):
        v=row.copy()
        if not human:
            for name,correction in delta.items():v[name]=v.get(name,0.)+correction
        rows.append(v)
    return rows
def dress(row,i,human,report=False):
    c={k:v for k,v in row.items() if not k.startswith(('lead','rail','flair'))}
    c['human']=human
    # Small variations of forward travel within the shaft of a stride.
    # It is zero at both heel strikes and has zero net displacement.
    offset=c.pop('transfer',0.)
    c.setdefault('bracket',0.)
    for s,j in SIDES:
        k=phase(i,s)
        if human:
            c['mount'+s]=c['reach'+s]
            c['travel'+s]=0.;c['shell'+s]=0.
        # A single common contact schedule, five support samples per side.
        if k in (1,2):c['pitch'+s]=0.
        if k<=2:c['flex'+s]=0.
        if k==3:c['flex'+s]=-c['pitch'+s]
        if k<=4:
            c['toe'+s]=-j*row['flair'+s]
            plant(c,s,[j*row['rail'+s],row['lead'+s]-k*pace(human)-offset])
        else:
            c['stride'+s]=row['stride'+s]*pace(human)
    return settle(c,record=report)
def cycle(dataset,human):return [dress(row,i,human) for i,row in enumerate(decode(dataset,human))]
def anchors(dataset,human):
    row=decode(dataset,human)[0]
    return {s:[row[k+s] for k in ['rail','lead','flair']] for s,j in SIDES}
def encode(rows):
    h,a=rows
    load=[]
    for b,s in zip(h,a):
        assert not set(b)-set(s)
        load.append({k:float(v-b.get(k,0.)) for k,v in s.items()})
    return dict(units='Distances in scene units except airborne stride in 80 ms steps. Rotations in degrees. The same eight phases, same supports and same bone lengths for both.',driver=h,load=load,
         step=dict(human=PACE,suit=STEP),transferUnits='Added forward travel in scene units at fixed 80 ms keys, relative to mean progress. Smooth cubic interpolation between these points.',milliseconds=[80*k for k in range(8)])
