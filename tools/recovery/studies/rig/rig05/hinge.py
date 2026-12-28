"""Last gait correction. Rigid upper shells pivot on the transverse
knee center. A constant two-degree bushing angle is engaged in walking
and returned to zero in the standing pose. Preserve the shoulder lead
and hand clearance while approaching the difficult profile and NE keys.
"""
from focus import *
class HingedVariables(Variables):
 def row(self,h,i,x):
    q=super().row(h,i,x)
    if not h:q['bracket']=2.15
    return q
class Hinged(Focus):
 def __init__(self,root,prior):
    super().__init__(root,3,2)
    v=HingedVariables();v.limits=self.v.limits.copy();self.v=v
    self.center=v.unpack(read(prior))
    self.keep=np.array([74. if named(n) in ('pitch','stance','advance','bend','hips','lean','tilt','arm','knee','toe','twist','gaze') else 27. for h,i,n in v.label])
    self.scanner.cross=9050.
    for name,group in self.scanner.groups.items():
        self.scanner.groups[name]=(*group[:3],.005 if name=='thigh' else .00625 if name.startswith('hose') else .015)
    assert 'bracket.L' in self.scanner.a.bones.index
 def edge_weights(self,k,h,val):
    if h:return 1.55,.79,2.8*(1+min(1.,25*max(0.,.814-val)))
    return 1.40,.89,3.5*(1+min(1.6,48*max(0.,.79-val)))
 def added(self,x,A,b):
    loss=super().added(x,A,b)
    A[np.diag_indices(len(x))]+=self.keep
    b+=self.keep*(self.center-x)
    return loss
if __name__=='__main__':
    Hinged(sys.argv[1],sys.argv[3]).fit(sys.argv[2],sys.argv[3],10)
