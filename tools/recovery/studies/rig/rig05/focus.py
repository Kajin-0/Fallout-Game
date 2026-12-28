"""G2. Give the weaker angles more influence. Separate thigh shells
as far as the anatomical knees permit, retain the shoulder counter-swing
and inspect the least consistent helmet and heel observations.
"""
from balance import *

class Focus(Balance):
 def __init__(self,root,level=2,sc=2):
    super().__init__(root,level,sc)
    self.scanner.cross=3900.
    self.prior*=.87
    v=self.v
    for k,(h,i,n) in enumerate(v.label):
        s=named(n)
        if i<0:continue
        # Reduce visible yaw kicks at the passing knee and swing ankle.
        if s in ('knee','hips','lean','bend','arm','gaze','turn','advance','side','toe','shrug','out'):
            ids=[v.index.get((h,(i+off)%8,n)) for off in [-1,0,1]]
            if None not in ids:
                self.prior[np.ix_(ids,ids)]+=np.outer([1,-2,1],[1,-2,1])*(14. if s in ('knee','toe','hips') else 5.)
        if s=='knee' and not h:v.limits[k]=(np.array([2.,22.])-v.origin[k])/v.sigma[k]
        if s=='mount' and n.endswith('L'):self.prior[k,k]*=1.18
        if s in ('flair','adduct','palm','lean','nod','ear','gaze'):self.prior[k,k]*=.79
 def readings(self,h,i,pts,r):
    if not h:
        for k,d,names,marks,M,*_ in self.refs[h,i]:
            if k not in ('NE1','E3','SE3','SE6','SE7','NE7'):continue
            for tag in names:
                if named(tag) not in ('crown','heel','knee','wrist'):continue
                off=M[:2,:3]@pts[tag]+M[:2,3]-marks[tag][:2]
                r.extend(off*(3.95 if tag=='crown' else 1.95))
    return r
 def edge_weights(self,k,h,val):
    lo=.814 if h else .805
    wt=1+min(2.25,39.*max(0.,lo-val))
    return (2.15 if h else 1.83),.805,wt*(1.98 if h else 2.35)
if __name__=='__main__':
    Focus(sys.argv[1]).fit(sys.argv[2],sys.argv[3],14)
