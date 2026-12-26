"""Disjoint anatomical region checks on evaluated surfaces."""
import numpy as np
from surface import crossings


class Regions:
    def __init__(self,s,groups):
        self.parts={}
        for k,active in groups.items():
            test=np.zeros(len(s.v),bool)
            test[s.body]=active
            self.parts[k]=s.faces[test[s.faces].all(1)]
            if not len(self.parts[k]):raise ValueError('Empty selection '+k)
        # Immutable readback only for collision vetoes.
        self.parts['head']=s.faces[s.keep[s.faces].all(1)]

    def test(self,vertices,pairs):
        boxes={}
        hits={}
        def mesh(k):
            if k not in boxes:
                v=vertices[self.parts[k]]
                low=v.min(axis=1)
                high=v.max(axis=1)
                boxes[k]=v,low,high,low.min(0),high.max(0)
            return boxes[k]
        for a,b in pairs:
            x,xl,xh,lo,hi=mesh(a)
            y,yl,yh,llo,hhi=mesh(b)
            label=a+'-'+b
            if np.any((lo>=hhi)|(llo>=hi)):
                hits[label]=0
                continue
            u=np.all((xl<hhi)&(xh>llo),axis=1)
            v=np.all((yl<hi)&(yh>lo),axis=1)
            if not u.any() or not v.any():hits[label]=0
            else:hits[label]=int(np.count_nonzero(crossings(x[u],y[v])>=0))
        return hits


def gecko_parts(q):
    def select(names):
        return np.asarray(q.w[:,[q.names.index(j) for j in names]].sum(1)).ravel()>.85
    parts={'trunk':select(['pelvis','abdomen','thorax','neck']),
           'tail':select(['tail'+str(i) for i in range(8)])}
    for side in ('L','R'):
        parts['arm'+side]=select([j+'.'+side for j in ('upper','fore','claw')])
        parts['leg'+side]=select([j+'.'+side for j in ('thigh','shin','hock','pad')])
        parts['hand'+side]=select(['claw.'+side])
    pairs=[('armL','armR'),('legL','legR'),('tail','trunk'),('tail','head')]
    for side in ('L','R'):
        pairs.extend([('arm'+side,'head'),('arm'+side,'trunk'),('arm'+side,'leg'+side),
                      ('leg'+side,'trunk'),('leg'+side,'tail'),('hand'+side,'tail')])
    return Regions(q.src,parts),pairs
