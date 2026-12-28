"""Fit all 48 cells and inter-key displacement, with common foot rails."""
from stage07 import *
from motion_data import safety
from drivers import Variables,dress
from contours import pressure
from sculpt import edges,derivatives
from walkfit import update
import motion
class Survey:
 def __init__(self,d,L,sc):
    self.dir=d;self.L=L;self.sc=sc;self.o=Look(d/'saved',spec=vaultWalk,factor=sc)
    v=self.v=Variables();g=read(A/'data/walk-fit.json');n=v.index[False,-1,'railR']
    self.x=np.r_[v.unpack(g)[:n],np.zeros(8)]
    self.bounds=np.vstack([v.limits[:n],np.tile([-1.25,1.25],(8,1))])
    self.bounds[:,0]=np.minimum(self.bounds[:,0],self.x)
    self.bounds[:,1]=np.maximum(self.bounds[:,1],self.x)
    if L==3:
        # Permit slightly later toe-off while keeping sole and heel limits.
        for j,(h,i,key) in enumerate(v.label[:n]):
            if key.startswith('pronate'):self.bounds[j]=np.maximum(self.bounds[j],[-3.,1.9])
            if key.startswith(('turn','adduct')):self.bounds[j]+=np.array([-.19,.19])
        self.bounds[-8:]=(-1.64,1.64)
    self.flow=[r['transfer'] for r in g['driver']]
    self.refs={};self.labels=[];self.by=[];self.names=[]
    for i in range(8):
        self.by.append(np.r_[v.by[True,i],n+i])
        names=[];labels=[]
        for a in dirs:
            k=a+str(i+1)
            m=target(True,k).repeat(sc,0).repeat(sc,1)
            sd=nd.gaussian_filter(signed(m).astype('f4')/sc,sc*.54)
            self.refs[k]=(m,edges(m,None,sc*.73)[:2]+(sd,))
            for name in points(True,k):labels.append((a,name));names.append(name)
        self.labels.append(labels);self.names.append(names)
 def row(self,i,x):
    return dict(self.v.row(True,i,x[:-1]),transfer=self.flow[i]+(0 if i in (2,6) else x[-1]*.012))
 def pack(self,x):
    return dict(driver=[self.row(i,x[idx]) for i,idx in enumerate(self.by)],load=[{} for i in range(8)],milliseconds=80)
 def predict(self,i,x):
    c,drop=dress(self.row(i,x),i,True,True);sol=b.solve(c);j=annot(True,b,sol)
    safe=safety(True,c,sol)
    safe[[4,6,8,16,18,20]]*=.35
    # The broad side guards from 06 assume a glove. Actual vertex checks
    # in physical07 leave room for the refitted hands to swing closer.
    if self.L>=2:safe[[4,6,8,16,18,20]]*=.24
    return sol[0],np.array([j[n] for n in self.names[i]]),np.r_[safe,drop*580.]
 def solve(self,dest,steps):
    x0=self.x;x=x0.copy();L=self.L
    prior=np.r_[[39. if n.startswith(('ear','nod','turn','pronate','palm','adduct')) else 9. if n.startswith(('arm','reach','shrug','stride','knee','toe')) else 14. for h,i,n in self.v.label if h],np.full(8,12.)]
    if L==3:
        g=read(T/'M2/walk-fit.json')
        for i,idx in enumerate(self.by):
            row=g['driver'][i]
            x[idx[:-1]]=[(row[self.v.label[j][-1]]-self.v.origin[j])/self.v.sigma[j] for j in idx[:-1]]
            x[idx[-1]]=(row['transfer']-self.flow[i])/.012
        prior*=.44
    log=[];best=-1e5
    for step in range(steps+1):
        jac={};io={};guards=[];H=np.diag(prior);r=prior*(x0-x);o=self.o;sc=self.sc;L=self.L
        for i,idx in enumerate(self.by):
            t=x[idx];m,j,s=self.predict(i,t);guards.append(max(s))
            ep=.001;rows=[self.predict(i,t+e) for e in ep*np.eye(len(t))]
            dm,dj,ds=[(np.stack(y)-z)/ep for y,z in zip(zip(*rows),(m,j,s))]
            U=ds@ds.T;y=-ds@s;count=0
            for a in dirs:
                k=a+str(i+1);goal,ref=self.refs[k]
                ids,st,ng,err,w,z=pressure(o,ref,None,a,m,sc)
                io[k]=iou(z,goal)*100
                J=derivatives(o.v,ids,st,ng,m,dm)
                v=(o.v[ids,2]*st).sum(1)
                scale=1+np.clip((85.-io[k])*.20,0,1.65)
                if k in ['NW1','NW2']:scale*=.78
                if k in ['NW6','NE4','NW8','NE2','NW3','W8','SW4']:
                    scale*=1.12 if L==0 else 1.40
                if L>=2:
                    scale=(1+.65*(scale-1))*(1.28 if k in ['SE3','NE2','NW3','NW6'] else 1)
                w*=scale*12400*sc*sc/(z|goal).sum()
                if L==1:w*=1+.62*(v<.615)+.30*(v<.24)
                if L>=2:w*=1+.30*(v<.61)
                if L==3:
                    # Concentrate on forefeet and open leg intervals while
                    # steering the bound on the weakest cells.
                    w*=np.clip(1+(83-io[k])*.32,.93,1.93)*(1+.35*(v<.211))
                    w*=1.4/(1+(err/1.7)**2)**.25
                U+=(J.T*w)@J;y+=J.T@(w*err)
                P=matrix(a,vaultWalk)
                for n,pt in points(True,k).items():
                    e=P[:2,:3]@j[count]+P[:2,3]-pt[:2]
                    deriv=P[:2,:3]@dj[:,count].T
                    V=np.zeros((2,len(x)));V[:,idx]=deriv
                    jac[k,n]=(V,e)
                    count+=1
            H[np.ix_(idx,idx)]+=U;r[idx]+=y
        err=[];speed=[]
        def add(J,e,w):
            H[:]+=w*J.T@J;r[:]-=w*J.T@e
        for (k,n),(V,e) in jac.items():
            key=k[:-1]+str(int(k[-1])%8+1)
            val=np.linalg.norm(e);err.append(val)
            wt=1. if k not in ('NW1','NW2') else .77
            if L and k in ('NW6','SW4','NE4','NE2','W8','NW8') and n.startswith(('ankle','toe','heel','knee')):wt*=1.82
            if L>=2:
                wt=1.0
                if (k,n) in [('SW4','heelL'),('NW6','toeR'),('NW6','toeL'),('NW8','ankleL'),('W8','kneeR')]:wt=3.6
            if L==3:
                if k=='NW6' and n in ['toeL','toeR']:wt=5.3
                if k=='SW4' and n=='heelL':wt=4.7
                if k in ['W8','NW8'] and n in ['ankleL','kneeR']:wt=3.1
            add(V,e,wt*[9,5.8,11,10][L]/np.sqrt(1+(val/6.)**2))
            if (key,n) in jac:
                Q,g=jac[key,n];a=np.linalg.norm(g-e);speed.append(a)
                add(Q-V,g-e,(1 if L>=2 else wt)*[6.45,4.2,9.,10.5][L]/np.sqrt(1+(a/5.)**2))
        # Damp new changes in the driver across adjacent frames, preserving
        # the asymmetry of the observed heel strikes and passing arms.
        for j,(h,i,n) in enumerate(self.v.label):
            if not h or i<0 or (True,(i+1)%8,n) not in self.v.index:continue
            k=self.v.index[True,(i+1)%8,n]
            if n.startswith(('stride','pitch','flex','stance','lift','toe')):continue
            s=np.zeros((1,len(x)));s[0,j]=1;s[0,k]=-1
            add(s,s@(x-x0),10. if L==3 else 14.)
        mean=np.mean(list(io.values()));worst=min(io,key=io.get)
        q=mean+.18*io[worst]-.66*np.mean(err)-.53*np.mean(speed)-.00013*max(guards)**2
        outcome=dict(step=step,mean=mean,minimum=io[worst],worst=worst,error=np.mean(err),motion=np.mean(speed),guard=float(max(guards)),quality=q)
        print(step,' '.join(('%.4f'%v if not isinstance(v,str) else v) for v in list(outcome.values())[1:]),flush=True)
        log.append(dict(outcome,views=io))
        if q>best:
            best=q;save(dest/'walk-fit.json',dict(self.pack(x),fit=outcome))
        save(dest/'iterations.json',log)
        if step>=6 and abs(q-log[-3]['quality'])<.012:break
        x+=.86*update(x,self.bounds,H,r,.052 if step<3 else .025,.85)
if __name__=='__main__':
 import shutil
 d=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True)
 shutil.copyfile(d/'human-fit.json',out/'human-fit.json')
 fit=Survey(d,int(out.name[-1]),2)
 fit.solve(out,10)
