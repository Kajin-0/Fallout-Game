"""Pose-by-pose tests on posed surfaces, independent of the proxy guards.
For hollow shells count both the glove inside the wall and the wall inside
the glove. Soft seals have intentional overlaps with adjacent armor.
"""
from motion import *
from motion_data import *
from packing import inside,zones
from scipy.spatial import cKDTree
from collections import Counter
def ident(tag):
 return tag[0].split(' | ')[0]
def select(g,names):
    return [v for v in g.tags if ident(v) in names]
def ids(o):
 return np.concatenate([np.arange(a,b) for _,a,b,*_ in o])
def triangles(g,o):
 mask=np.zeros(len(g.v),bool)
 for _,a,b,*_ in o:mask[a:b]=True
 return g.f[mask[g.f[:,0]]]
class Contacts:
 def __init__(self,root,h):
    self.h=h;self.a=Look(root,who(h))
    a=self.a;self.groups={}
    for s,j in SIDES:
        if h:
            cloth=select(a,['Jumpsuit • continuous weave'])
            assert len(cloth)==1
            z=zones(a);u=np.isin(z,['thigh','seat','trunk'])&(j*a.v[:,0]>.01)
            tips=ids(select(a,['Hand.'+s]))
            tips=tips[a.v[tips,2]<WRIST-.031]
            self.groups['hand'+s]=(tips,np.where(u)[0],cloth,triangles(a,cloth),None,None)
            continue
        def setup(n,m,p,two=True):
            oa,ob=select(a,m),select(a,p)
            self.groups[n]=(ids(oa),ids(ob),ob,triangles(a,ob),oa if two else None,triangles(a,oa) if two else None)
        leg=['Cuissard.'+s,'Greave.'+s,'Hip cheeks.'+s,'Pelvis','Lumbar','Seat.'+s]
        setup('hand'+s,['Glove.'+s],leg)
        setup('forearm'+s,['Vambrace.'+s],leg)
        setup('hose'+s,['Intake.R','Intake.L','Temple.'+s],['Pauldron.'+s])
    if not h:
        setup('boots',['Hindfoot.L','Toe.L'],['Hindfoot.R','Toe.R'])
        setup('shin',['Greave.L'],['Greave.R'])
        setup('thigh',['Cuissard.L'],['Cuissard.R'])
 def sample(self,c,only=None):
    a=self.a;mat=a.bones.solve(c)[0];P=skin(a.v,mat).astype('f')
    result={}
    for n,(I,J,ob,B,oa,A) in self.groups.items():
        if only and not n.startswith(only):continue
        X=P[I];Y=P[J]
        def gap(X,Y):
            lo=Y.min(0)-.05;hi=Y.max(0)+.05
            test=(X[:,0]>=lo[0])&(X[:,0]<=hi[0])&(X[:,1]>=lo[1])&(X[:,1]<=hi[1])&(X[:,2]>=lo[2])&(X[:,2]<=hi[2])
            return X[test]
        s=gap(X,Y);t=gap(Y,X)
        if len(s)==0 or len(t)==0:
            result[n]=[0,0,.05];continue
        # Tangencies to within vertex sampling spacing may be under-reported.
        i,dep=inside(P,B,ob,s);a_in=int((i>=0).sum());b_in=0
        if oa:
            i2,dep2=inside(P,A,oa,t);b_in=int((i2>=0).sum())
        # Bound the number of tree queries for the closest pair by starting
        # with a coarse sample and tightening the upper bound.
        if len(s)>len(t):s,t=t,s
        tree=cKDTree(t);d=tree.query(s[::18])[0].min()
        d=min(d,tree.query(s,distance_upper_bound=d)[0].min())
        result[n]=[a_in,b_in,round(float(d),6)]
    return result
def paths(step=.25):
 for i in range(round(END/step)+1):
    if ENTRY+8<=i*step<EXIT:continue
    yield i*step
def audit(root,path,dest,step=.5,only=None):
 result={}
 for h in (True,False):
    scanner=Contacts(root,h);seq=Movement(h,path)
    checks={}
    for u in paths(step):
        if abs(u/step-round(u/step))>1e-5:continue
        checks[str(u)]=scanner.sample(seq.passage(u),only)
    result[who(h)]=checks
    for name in next(iter(checks.values())):
        violations=[(sum(s[name][:2]),u) for u,s in checks.items() if sum(s[name][:2])]
        print(who(h),name,len(violations),sorted(violations,reverse=True)[:6],min((s[name][-1],u) for u,s in checks.items()),flush=True)
    save(dest,result)
if __name__=='__main__':
 a=sys.argv[1:]
 audit(Path(a[0]),Path(a[1]),Path(a[2]),float(a[3]) if len(a)>3 else .5)
