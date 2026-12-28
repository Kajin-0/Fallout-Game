"""G1. Recover the counter-rotation and toe alignment, then solve the
contact and mid-stride shell separations on the coupled controls."""
from walkfit import *
from clearance import Gap
from motion import Movement
class Balance(Fit):
 def __init__(self,root,level=1,sc=2):
    super().__init__(root,level,sc)
    v=self.v
    self.scanner=Gap(self.models[False])
    for k,(h,i,n) in enumerate(v.label):
        s=named(n)
        limits=None
        if s=='hips':
            if h:limits=([-4,2,4,-1,-10,-14,-17,-10][i],[12,15,18,11,4,-2,-4,2][i])
            else:limits=([-3,3,6,-3,-16,-17,-21,-9][i],[18,19,22,11,3,-2,-5,9][i])
        if s=='knee':limits=(-1.,13.) if h else (2.,21.)
        if s=='flair':limits=(-1.,7.)
        if s=='travel':limits=(-.005,.036)
        if s=='turn':limits=(-15,15)
        if s=='twist' and i==6:limits=(10,22.5)
        if s=='twist' and i==2:limits=(-22.5,-10)
        if limits:v.limits[k]=(np.array(limits)-v.origin[k])/v.sigma[k]
        if s in ['knee','hips','bank','tilt','flex','turn']:self.prior[k,k]+=20 if h else 11
        if s=='travel':self.prior[k,k]*=.49
        if s in ['mount','travel','palm','in','adduct','pronate','ear','gaze','nod','bend','out']:self.prior[k,k]*=1.0
        if i<0:continue
        if s in ('knee','gaze','turn','bank','ear','tilt','hips','mount','travel','lean','torso','out','in'):
            # Penalize acceleration of controls about the original curve.
            ids=[v.index[h,(i+off)%8,n] for off in [-1,0,1]]
            self.prior[np.ix_(ids,ids)]+=np.outer([1,-2,1],[1,-2,1])*(9.4 if s!='travel' else 3.1)
 def added(self,x,A,b):
    seq=Movement(False,self.v.pack(x))
    g=self.scanner
    highest={};cost=0.
    for i in range(8):
        ix=self.v.by[False,i];m,dm=self.cache[False,i]
        nxt=(i+1)%8
        rev=self.v.by[False,nxt]
        for t in (0.,.5):
            # Weight the midpoint constraint on each of the two adjacent
            # control blocks, refreshing the actual nonlinear pose each step.
            if t:
                mat=g.a.bones.solve(seq.walk(i+t))[0]
                u,inds=np.unique(np.r_[ix,rev],return_inverse=True)
                jac=np.zeros((len(u),*dm.shape[1:]))
                np.add.at(jac,inds[:len(ix)],dm*(1.-t))
                np.add.at(jac,inds[len(ix):],self.cache[False,nxt][1]*t)
            else:mat,jac,u=m,dm,ix
            report,rows=g.measure(mat,jac,1. if not t else .72)
            for key,(depth,count) in report.items():
                n=named(key)
                highest[n]=max(highest.get(n,-1),depth)
            for J,e in rows:
                A[np.ix_(u,u)]+=J.T@J
                b[u]+=J.T@e
    print('clearance',highest,end=' ')
    return sum(max(0,v)**2*(760. if k=='thigh' else 4400.) for k,v in highest.items())
if __name__=='__main__':
    Balance(sys.argv[1]).fit(sys.argv[2],sys.argv[3],12)
