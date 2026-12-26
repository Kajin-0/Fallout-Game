"""Fit a bounded, zero-mean rear-diagonal support curve to a 60 Hz route.

Both feet and both headings share one periodic model. Original, unaligned
draw coordinates are used throughout. The crown test is the topmost opaque
row in a plate at game scale, not a guessed facial landmark. The other rates
are evaluated separately with stance.py and never enter calibration.
"""
import argparse
import json
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from stance import Runtime,groups,traces


class Crown:
    def __init__(self,root):
        self.bank=Runtime(root)

    @lru_cache(maxsize=128)
    def top(self,d,key,h):
        if isinstance(key,str):
            i=int(key.split(':')[1])
            im,_,oy,_=self.bank.cell('Vault','free/Run',i,d)
            s=h/232.5/1.5
        else:
            im,_,oy,_=self.bank.cell('Vault','free/Walk',key-1,d)
            s=h/310*368/im.height
        t=im.getchannel('A').point(lambda v:255 if v>=127 else 0).getbbox()[1]
        return s*(t-oy)

    def route(self,c):
        rows=[a for a in c['rows'] if a['moving']]
        y=np.array([a['ay']+self.top(c['d'],a['key'],a['size']) for a in rows])
        loc=np.array([a['y'] for a in rows])
        ids=[int(r['key'].split(':')[1]) if c['run'] else r['key']-1 for r in rows]
        picks=[i for i,j in enumerate(ids) if i==0 or j!=ids[i-1]]
        return y,y-loc,ids,picks

    def audit(self,c):
        y,z,_,picks=self.route(c)
        dy=np.diff(y[picks])
        acc=np.diff(dy)
        def q(x):return np.quantile(abs(x),[.5,.95,1]).round(4).tolist()
        return dict(range_px=float(np.ptp(z)),step=q(dy),change=q(acc),
                    adjacent_step_change_rms=float(np.mean(acc**2)**.5))


def calibrate(pages,cases,marks,run):
    # Limit the shortest term to a quarter of a cycle. No per-pose controls.
    half=10 if run else 8
    angle=np.arange(2*half)*np.pi/half
    basis=np.stack([fn(angle*k) for k in range(1,5) for fn in (np.sin,np.cos)],axis=1)
    contact=[]
    arcs=[]
    bounce=[]
    curvature=[]
    for c in cases:
        if c['tag']!='straight' or c['d'] not in (0,5) or c['run']!=run:continue
        phi=basis if c['d']==0 else np.roll(basis,half,axis=0)
        for v in groups(c,marks)[0].values():
            xy=v[:,:2]-v[:,:2].mean(axis=0)
            if c['d']==5:xy[:,0]*=-1
            obs=phi[v[:,2].astype(int)]
            contact.append((xy,obs-obs.mean(0)))
            a,b=np.triu_indices(len(v),1)
            arcs.append((xy[a]-xy[b],obs[a]-obs[b]))
        y,z,ids,picks=pages.route(c)
        p=phi[ids]
        bounce.append((z-z.mean(),p-p.mean(0)))
        curvature.append((np.diff(y[picks],n=2),np.diff(p[picks],axis=0,n=2)))
    dx,dy=np.concatenate([x[0] for x in contact]).T
    J=np.concatenate([x[1] for x in contact])
    span_x,span_y=np.concatenate([x[0] for x in arcs]).T
    S=np.concatenate([x[1] for x in arcs])
    assert len(bounce)==2

    def loss(values):
        coef=values[:8]
        side=values[8:]
        residual=dy+J@coef
        travel=dx+J[:,:len(side)]@side
        offset=basis[:,:len(side)]@side
        span=span_x+S[:,:len(side)]@side
        return np.concatenate([
            travel,residual,4*np.maximum(0,np.hypot(travel,residual)-1.6),
            2.2*np.maximum(0,np.hypot(span,span_y+S@coef)-1.93),
            12*np.maximum(0,abs(offset)-(.28 if run else .52)),
            np.diff(np.tile(offset,2),n=2)*1.7,
            np.array([max(0,np.ptp(z+p@coef)-np.ptp(z))*2.8 for z,p in bounce]),
            6*np.maximum(0,abs(basis@coef)-1.75),
            *[(f+g@coef)*.44 for f,g in curvature],
            *[np.maximum(0,abs(f+g@coef)-np.ptp(f)/2)*.25 for f,g in bounce],
            *[(f+g@coef)*.11 for f,g in bounce],
            coef*1.2])
    res=least_squares(loss,np.zeros(14),xtol=1e-6)
    assert res.success
    curve=basis@res.x[:8]
    lateral=basis[:,:6]@res.x[8:]
    assert abs(curve.mean())<1e-9 and np.max(abs(curve))<2
    return dict(lateral=lateral.round(3).tolist(),coefficients=res.x.tolist(),observations=len(dx),offset=curve.round(3).tolist())


def main():
    p=argparse.ArgumentParser()
    for name in ('root','baseline','out'):p.add_argument(name,type=Path)
    p.add_argument('--after',type=Path)
    a=p.parse_args()
    sample=traces(a.baseline,60)['cases']
    heights=Crown(a.root)
    marks=json.loads((a.root/'mapper/sole-marks.json').read_text())
    data={k:calibrate(heights,sample,marks,k=='run') for k in ('walk','run')}
    if a.after:
        data['checks']=[]
        for fps in [25,60,120]:
            old,new=(traces(src,fps)['cases'] for src in (a.baseline,a.after))
            for c,d in zip(old,new,strict=True):
                if c['tag']=='straight' and c['d'] in (0,5):
                    data['checks'].append(dict(fps=fps,row=c['d'],run=c['run'],
                                                before=heights.audit(c),after=heights.audit(d)))
    a.out.write_text(json.dumps(data,indent=2)+'\n')


if __name__=='__main__':main()
