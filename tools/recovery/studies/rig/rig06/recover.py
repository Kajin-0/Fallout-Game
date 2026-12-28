"""Fit the eight exposed positions together, with signed changes across
every cut including the last. No angle-dependent channels or resampling."""
from focus import *
from ground import HEX,TO148
from collections import defaultdict
def sites(h):
    z={'belt':('pelvis',[0,0,.116]),'crown':('head',[0,.047,.299])}
    for s,j in SIDES:
        z['ear'+s]=('head',[j*.089,-.005,.117])
        for label,b,q in [('shoulder','arm' if h else 'plate',[j*.237,-.022,.139]),('wrist','hand',[0,0,0]),
                   ('knee','shin',[0,.139,-.048]),('elbow','forearm',[j*.093,0,0]),('ankle','foot',[0,0,0])]:
            z[label+s]=(b+'.'+s,[0,0,0] if h else q)
        z['heel'+s]=('foot.'+s,[.003*j,-.075,-.071] if h else [0,-.12,-.125])
        z['toe'+s]=('toe.'+s,[-.011*j,.092,-.007] if h else [0,.139,-.036])
    return z
def vector(b,m,dm,key,where):
    i=b.index[key];p=np.r_[b.rest[key]+where,1.]
    return m[i]@p,(dm[:,i]@p).T
class Restore(Focus):
    def __init__(self,root,level,sc=1):
        super().__init__(root,2,sc)
        self.round=level
        self.scanner.cross=8850.
        v=self.v;self.prior*=.59
        self.refs05=read(R/'data/rig05.json')
        self.adj={}
        for i,(h,k,n) in enumerate(v.label):
            name=named(n);bounds=None
            if name=='flex' and phase(k,n[-1])==4 and not h:bounds=(12.,34.)
            if name=='knee':bounds=(-3.,17.) if h else (0.,25.)
            if name=='lean':bounds=(-5.5,10.5)
            if name=='hips' and k in (2,6):bounds=(2.,22.) if k==2 else (-22.,-2.)
            if name=='twist' and k in (2,6):bounds=(-24.,-9.) if k==2 else (9.,24.)
            if name=='out':bounds=(6.,25.) if h else (12.,35.)
            if name=='pitch' and not h and phase(k,n[-1])==4:bounds=(-53.,-29.)
            if name=='pitch' and not h and phase(k,n[-1])==0:bounds=(7.,26.)
            if name=='flair':bounds=(-2.,9.)
            if name=='in':bounds=(3.,26.8)
            if bounds:v.limits[i]=(np.array(bounds)-v.origin[i])/v.sigma[i]
        for h,model in self.models.items():
            ids=np.array(model.bones.names)[np.where(model.v[:,5]>.5,model.v[:,3],model.v[:,4]).astype(int)]
            self.adj[h]=np.array([n.split('.')[0] for n in ids])
        self.report={}
        if level>=1:self.refine(level)
    def refine(self,level):
        v=self.v;v.bracket=2.88
        self.prior*=.71
        self.fixBase=level>=2
        self.scanner.cross=14750.
        for k,(j,a,b,d) in self.scanner.groups.items():
            if k.startswith(('hand','thigh','hose')):
                d=.0185 if k.startswith('hand') else .0065 if k.startswith('hose') else .004
                self.scanner.groups[k]=(j,a,b,d)
        for ix,(h,i,k) in enumerate(v.label):
            limits=None
            if not h and named(k) in ('pitch','flex') and phase(i,k[-1])==4:
                limits=(-46.,-33.) if named(k)=='pitch' else (25.,32.)
                if level>=2:limits=(-47.,-34.) if named(k)=='pitch' else (23.,32.)
            if not h and named(k)=='pitch' and phase(i,k[-1])==0:
                limits=(8.,22.5)
            if not h and named(k)=='travel':limits=(0.,.039)
            if not h and level>=3:
                if named(k)=='flex' and phase(i,k[-1])==4:limits=(22.,33.)
                if named(k)=='pitch' and phase(i,k[-1])==4:limits=(-48.,-34.)
                if named(k)=='pitch' and phase(i,k[-1])==0:limits=(8.,24.5)
            if limits:v.limits[ix]=(np.array(limits)-v.origin[ix])/v.sigma[ix]
    def readings(self,h,i,pts,r):
        priority={True:{'W8':['toeL','ankleL'],'SW4':['heelL'],'NW6':['toeL'],'NW8':['ankleR'],'NE2':['heelR']},
         False:{'NE1':['kneeL','wristL'],'W1':['kneeL'],'SE3':['kneeR','toeL'],'NE7':['crown'],'E3':['crown','toeR'],'SE8':['heelR']}}
        for k,d,mark,p,M,*_ in self.refs[h,i]:
            for tag in priority[h].get(k,[]):
                if tag in mark:r.extend((M[:2,:3]@pts[tag]+M[:2,3]-p[tag][:2])*(2.55 if h else 4.7))
        return r
    def edge_weights(self,k,h,val):
        lo=.824 if h else .808
        w=1+min(1.7,31.*max(0.,lo-val))
        if k in (['NW6','W8','SW4','NE2'] if h else ['NE1','SE3','SW4','W8']):w*=1.14
        if self.round>=3 and not h:
            priority=min(2.9,89.*max(.0,.785-val))
            return .88,.94,8.65*(1.+priority)
        if self.round>=2 and not h:
            # Fine contour pressure near the optimum. Hold the weak angles
            # but release some of the secondary diagonal compensation.
            w=1+min(2.45,41.*max(0.,.800-val))
            if k in ('SE3','NE1','NE3'):w*=1.33
            return 1.17,.9,w*3.15
        if self.round:
            w*=1.+(.42 if not h and k in ('NE1','NE3','SE3','W1','W8') else 0.)
            return 1.43 if h else 1.5,.88,w*(2.99 if h else 3.48)
        return 2.05 if h else 1.88,.77,w*(2.15 if h else 2.5)
    def weight(self,k,h,faces,model,p,mat):
        tags=self.adj[h][faces[:,0]]
        leg=np.isin(tags,['thigh','bracket','shin','foot','toe'])
        hand=np.isin(tags,['hand','forearm'])
        if self.round>=3 and not h:return 1.+.045*leg+.035*hand
        return 1+leg*.21+hand*.16
    def added(self,x,A,b):
        cost=super().added(x,A,b)
        extra={};self.report={}
        for h in (True,False):
            mod=self.models[h];bone=mod.bones;pts=sites(h)
            place={};record={};tops={};errs=[];diffs=[];all_iou={}
            for i in range(8):
                m,dm=self.cache[h,i]
                xform={k:vector(bone,m,dm,*value) for k,value in pts.items()}
                for k,d,names,obs,M,*_ in self.refs[h,i]:
                    proj=M[:2,:3];shift=M[:2,3]
                    for tag in names:
                        Q,J=xform[tag];E=proj@Q+shift-obs[tag][:2]
                        record[d,i,tag]=(E,proj@J,1. if h else obs[tag][2])
                        errs.append(float(np.linalg.norm(E)))
                    # Track the upper 3D envelope of the head casting
                    # separately from the inherited crown proxy.
                    I=bone.index['head']
                    v=mod.v[(mod.v[:,3]==I)&(mod.v[:,2]>1.75),:3]
                    p=np.column_stack([v,np.ones(len(v))])
                    z=p@(M[1,:3]@m[I])+M[1,3];idx=np.argpartition(z,6)[:6]
                    top=float(np.mean(z[idx]));gradient=(dm[:,I]@p[idx].mean(0))@M[1,:3]
                    site=int(np.where(target(h,k))[0].min())
                    tops[d,i]=(top-site,gradient,top)
            def link(i,L,R,weight):
                j=(i+1)%8
                left=self.v.by[h,i];right=self.v.by[h,j]
                u,inds=np.unique(np.r_[left,right],return_inverse=True)
                y=np.array(L[0])-np.array(R[0])
                Jac=np.column_stack([np.atleast_2d(L[1]),-np.atleast_2d(R[1])])
                curr=np.zeros((len(u),Jac.shape[0]));np.add.at(curr,inds,Jac.T)
                A[np.ix_(u,u)]+=weight*(curr@curr.T)
                b[u]-=weight*(curr@np.atleast_1d(y))
            avg=np.zeros(len(x))
            for (d,i,tag),row in record.items():
                if not h and self.round>=2:
                    err,dp,confidence=row;ix=self.v.by[h,i]
                    loss=(3.2 if self.round>=3 else 22.)*np.sqrt(confidence/.68)*7.1/max(3.5,np.linalg.norm(err))
                    avg[ix]+=dp.T@err/(max(np.linalg.norm(err),.0001)*len(record))
                    A[np.ix_(ix,ix)]+=loss*(dp.T@dp)
                    b[ix]-=loss*(dp.T@err)
                nxt=record.get((d,(i+1)%8,tag))
                if not nxt:continue
                typ=named(tag)
                if typ not in ('ear','crown','knee','heel','toe','ankle','wrist','belt','elbow'):continue
                dev=np.linalg.norm(row[0]-nxt[0])
                diffs.append(dev)
                weight=(5.8 if h else 13.7)*min(row[2],nxt[2])/(1+(dev/15.)**2)**.45
                if typ in ('ear','crown','wrist','belt'):weight*=1.42
                link(i,row,nxt,weight)
            for (d,i),p in tops.items():
                q=tops[d,(i+1)%8]
                link(i,p,q,7. if h else 12.)
            lift=tops['SE',5][2]-tops['SE',6][2]
            if not h:
                # The last pass constrains the overall proxy error without
                # pulling every hidden cuff and boot toward a guessed center.
                if self.round>=3:
                    rate=260000.
                    A+=np.outer(avg,avg)*rate
                    b-=rate*avg*(np.mean(errs)-8.582)
                # A quick change of trunk carriage plus a real pelvis rise.
                p,q=tops['SE',5],tops['SE',6]
                link(5,(p[2]-(11.65 if self.round>=2 else 11.55),p[1]),(q[2],q[1]),20250. if self.round>=3 else 10850. if self.round else 1560.)
                cost+=(.16 if self.round else .094)*max(0.,10.6-lift)**2
                # Ask the front tread to stay nearer flat during transfer.
                # Retain positive pitch at strike and the existing support intervals.
                for s,j in SIDES:
                    k=6 if j==1 else 2
                    u=np.array([self.v.index[h,k,t+s] for t in ['pitch','flex']])
                    v=self.v.origin[u]+self.v.sigma[u]*x[u];angle=v.sum()
                    reg=89. if self.round else 12.
                    threshold=22. if self.round>=2 else 19.
                    if angle<-threshold:
                        A[np.ix_(u,u)]+=reg*np.outer(self.v.sigma[u],self.v.sigma[u])
                        b[u]-=reg*(angle+threshold)*self.v.sigma[u]
            self.report[who(h)]=dict(strict=float(np.mean(errs)),velocityError=float(np.mean(diffs)),lift=float(lift),
              upperY={d:np.round([tops[d,i][2] for i in range(8)],2).tolist() for d in dirs})
            cost+=.33*np.mean(errs)+.074*np.mean(diffs)
        if self.round>=2:cost+=max(0.,self.report["suit"]["strict"]-8.62)*1.52
        self.extra=self.report
        print('marks/lift',[(round(z['strict'],3),round(z['lift'],2)) for z in self.report.values()],end=' ')
        return cost
if __name__=='__main__':
    root,dest,init,iters,sc=sys.argv[1:]
    Restore(root,int(dest[-1]),int(sc)).fit(dest,init,int(iters))
