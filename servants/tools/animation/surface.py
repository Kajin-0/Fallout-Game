"""Actual posed surface checks. No capsules or weights for protected heads.

Only triangles whose three corners belong to the named segment qualify.
This excludes joint seams, skin folds and all interpolated boundary faces.
It cannot rule out containment, coplanar contact or crossings outside the
selected regions. Counts refer to triangles in the first named selection.
"""
from pathlib import Path
import ctypes as C
import os

import numpy as np

import hands


def crossings(a,b):
    fn=crossings.impl
    a,b=(np.ascontiguousarray(t,dtype='d') for t in (a,b))
    if a.shape[1:]!=(3,3) or b.shape[1:]!=(3,3):
        raise ValueError('Expected two sets of triangles')
    out=np.full(len(a),-1,dtype='i')
    fn(len(a),C.c_void_p(a.ctypes.data),len(b),C.c_void_p(b.ctypes.data),C.c_void_p(out.ctypes.data))
    return out


crossings.impl=C.CDLL(str(Path(os.environ['O'])/'surface.so')).crossing
crossings.impl.restype=None
crossings.impl.argtypes=[C.c_int,C.c_void_p,C.c_int,C.c_void_p,C.c_void_p]


def test():
    xy=[[[0,0,0],[1,0,0],[0,1,0]]]
    cases=np.array([[[.2,.2,-1],[.2,.2,1],[.33,.34,2]],
                    [[1,0,0],[0,1,0],[1,1,1]],
                    [[1,1,-1],[1,1,1],[0,1,1]],
                    [[.1,.1,0],[.4,.4,0],[.3,.2,0]],
                    [[.08,.03,1],[.3,.23,1],[.9,.8,1]]])
    assert crossings(cases,xy).tolist()==[0,-1,-1,-1,-1]
    assert crossings(xy,cases[::-1]).tolist()==[4]
    assert crossings(cases,np.empty((0,3,3))).max()==-1
    motion=cases*1.e-3+.9
    assert crossings(motion,np.array(xy)*1.e-3+.9).tolist()==[0,-1,-1,-1,-1]
    assert crossings(xy,np.repeat(cases,15,axis=0))[0]>=0


class Surface:
    def __init__(self,q):
        self.q=q
        self.parts={}
        src=q.source
        # Query only. Rigid, already-audited scene coordinates are used
        # solely to veto an arm or a prop that goes through the head.
        self.head_faces=q.faces[src.keep[q.faces].all(1)]
        w=q.w
        map_body=np.full(len(src.v),-1,'i')
        map_body[src.body]=np.arange(len(src.body))
        tri=map_body[q.faces]
        f=tri[tri.min(1)>=0]
        for zone,ids,level in [('chest',[0,1,2],.76),('legs',range(12,20),.76),
                               ('armR',[5,6],.74),('armL',[9,10],.74),
                               ('forearmR',[6],.70),('forearmL',[10],.70)]:
            ok=w[:,ids].sum(1)>level
            self.parts[zone]=f[ok[f].all(1)]
        self.length={}
        for tag in ('armR','armL','chest'):
            f=self.parts[tag]
            edge=np.stack([f,np.roll(f,1,axis=1)],-1).reshape(-1,2)
            edge=edge[edge[:,0]<edge[:,1]]
            x=q.v[edge]
            base=np.linalg.norm(x[:,0]-x[:,1],axis=1)
            self.length[tag]=(edge[base>.002],base[base>.002])

    def snapshot(self,weapon=None):
        q=self.q
        posed=q.deform()
        body=posed[q.source.body]
        parts={k:body[f] for k,f in self.parts.items()}
        for side,j in [('R',5),('L',9)]:
            v,f,*_=hands.posed(q,j)
            parts['hand'+side]=v[f]
        report={}
        parts['head']=posed[self.head_faces]
        if weapon is not None:parts['prop']=weapon
        pairs=[(a+s,b) for a in ('hand','forearm') for s in ('R','L') for b in ('chest','legs')]
        pairs.extend([('handR','handL'),('forearmR','forearmL'),('handR','forearmL'),('handL','forearmR')])
        if weapon is not None:pairs.extend([('prop',b) for b in ('chest','legs','forearmR','forearmL')])
        pairs.extend((k,'head') for k in ['handR','handL','forearmR','forearmL','prop'] if k in parts)
        for a,b in pairs:
            indices=crossings(parts[a],parts[b])
            hit=indices>=0
            entry={'triangles':int(hit.sum()),'tested':len(indices)}
            if hit.any():
                p=parts[a][hit].mean(axis=(0,1))
                entry['centroid_mm']=np.rint(p*1000).astype(int).tolist()
            report[a+'_'+b]=entry
        strain={}
        for tag,(edge,base) in self.length.items():
            x=body[edge]
            ratio=np.linalg.norm(x[:,0]-x[:,1],axis=1)/base
            strain[tag]=dict(zip(['p01','p50','p99','max'],
                                 np.round(np.quantile(ratio,[.01,.5,.99,1]),4).tolist()))
        return dict(crossings=report,edge_ratios=strain)


if __name__=='__main__':
    test()
    print('5 triangle fixtures passed')
