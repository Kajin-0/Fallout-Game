"""Six-camera articulated contour solve. Each optimization variable is a
physical channel on one pose. No frame searching, screen-space offsets or
camera updates. Solve visible landmarks and bidirectional outline distances.
"""
from base03 import *
from skeleton import *
from surface import Front
from scipy.spatial import cKDTree
from scipy.optimize import lsq_linear
def edge(m):
    # Inside samples at the silhouette. Estimate subpixel boundary location.
    x,y=np.nonzero((m&~nd.binary_erosion(m)).T)
    p=np.c_[x,y]
    l=max(0,x.min()-10);r=x.max()+11;t=max(0,y.min()-10);b=y.max()+11
    smooth=nd.gaussian_filter(m[t:b,l:r].astype(float),1.6)
    gy,gx=np.gradient(smooth)
    vec=-np.c_[gx[y-t,x-l],gy[y-t,x-l]]
    vec/=np.linalg.norm(vec,axis=1,keepdims=True).clip(.00001)
    q=p+vec*.41
    return p,q,vec,cKDTree(q)
def safety(points,f,ds,c):
    # Do not sacrifice fixed bone lengths or cross the two greaves.
    e=[]
    for side,j in SIDES:
        e.extend([ds['reach'+side]*2600,max(0.,abs(c['twist']-c['hips'])-48)*2.0])
        hip=points['thigh.'+side];kn=points['shin.'+side]
        for p in [f['wrist'+side],f['glove'+side]]:
            k=hip+(kn-hip)*np.clip((p-hip).dot(kn-hip)/.451**2,.0,1.)
            e.append(1100*max(0,.194-np.linalg.norm(k-p)))
        e.append(1400*max(0,.28-j*f['wrist'+side][0]))
        e.append(850*max(0,.288-j*f['glove'+side][0]))
    for a,b,r in [('shin','foot',.207),('thigh','shin',.203)]:
        lines=[np.linspace(points[a+'.'+s],points[b+'.'+s],6) for s in ['L','R']]
        z=np.min(np.linalg.norm(lines[0][:,None]-lines[1][None,:],axis=2))
        e.append(1800*max(0.,r-z))
    e.append(1800*max(0.,.245-np.linalg.norm(points['foot.L']-points['foot.R'])))
    return e
class Pose:
    def __init__(self,folder,out):
        self.folder=folder;self.out=out
        self.bind=read(folder/'bind.json');self.bones=Bones(self.bind)
        self.front=Front(folder/'surface.so')
        data=np.load(folder/'armor.npz')
        self.v=data['verts'];self.f=data['faces']
        self.frames={}
        # Fixed reference matte. The independent original mask supplies
        # darker knee and boot contours for fitting where the old one has holes.
        refatlas=Image.open(out/'atlases/source.png')
        for k,d,i in PF:
            self.frames[k]=mask(tile(refatlas,d,i))
        self.target={k:edge(m) for k,m in self.frames.items()}
    def predict(self,i,c):
        mats,points,f,joints,ds=self.bones.solve(c)
        e=[]
        for v,d in zip(VIEWS,HEAD):
            k=d+str(i+1)
            for n,(x,y,w) in ref(k)[1].items():
                if w<.5:continue
                # Reference points with major occlusion aren't IK targets.
                if (k,n) in self.drop:continue
                r=v[:2,:3]@f[n]+v[:2,3]-[x,y]
                e.extend(r*math.sqrt(w)*(.45 if 'shoulder' in n else 1.))
        e=np.array(e)
        z=np.r_[e/np.power(1+(e/13)**2,.2),safety(points,f,ds,c)]
        return mats,z
    drop={('NW7','toeR'),('NE7','toeR'),('NE8','toeR'),('NE3','toeR'),('E1','toeR'),('W5','toeR'),('SE6','wristL')}
    def contour(self,i,mats,linear=True):
        pred={};records=[]
        for j,(v,d) in enumerate(zip(VIEWS,HEAD)):
            k=d+str(i+1)
            m=v[:,:3]@mats;m[:,:,3]+=v[:,3]
            tri,bary,depth=self.front(self.v,self.f,m)
            a=tri>=0;pred[k]=a
            if not linear:continue
            _,t,n,tree=self.target[k]
            p,q,nq,tq=edge(a);x,y=p.T
            dist,idx=tree.query(q);inv,other=tq.query(t)
            both=np.r_[np.arange(len(q)),other]
            g=np.r_[n[idx],nq[other]]
            diff=np.r_[q-t[idx],q[other]-t]
            residue=(diff*g).sum(axis=1)
            # Robust point-to-plane distances with reduced influence at acute
            # corners. Each direction counts, also the foreshortened pairs.
            confidence=np.r_[(nq*n[idx]).sum(axis=1),(n*nq[other]).sum(axis=1)]
            w=(.35+.65*np.maximum(0.,confidence))/(1+(np.r_[dist,inv]/9.)**2)**.54
            if d=='SE' and i==2:w*=1.35
            face=self.f[tri[y,x]]
            uv=bary[y,x]
            weights=np.c_[1.-uv.sum(axis=1),uv]
            # Interpolate bind coordinates and dominant bone at the surface.
            bind=self.v[face]
            xyz=(bind[:,:,:3]*weights[:,:,None]).sum(axis=1)
            bn=bind[np.arange(len(x)),weights.argmax(axis=1)]
            bone=np.where(bn[:,5]>.5,bn[:,3],bn[:,4]).astype(int)
            rows=np.empty((len(g),3,4))
            rows[:,:,:3]=(g@v[:2,:3])[:,:,None]*xyz[both,None,:]
            rows[:,:,3]=g@v[:2,:3]
            records.append((residue,w,bone[both],rows))
        return pred,records
    def get(self,i,z):
        c={n:float(v) for n,v in zip(self.names,self.initial+z*self.std)}
        return self.predict(i,c)
    def err(self,i,z):
        m,r=self.get(i,z)
        return m,np.r_[r*2.7,z*12]
    def fit(self,i,iters,start=None):
        seed,spec=controls(i)
        self.names=list(seed);self.initial=np.array(list(seed.values()))
        self.std,lower,upper=np.array(list(spec.values())).T
        lo=(lower-self.initial)/self.std;hi=(upper-self.initial)/self.std
        z=(np.array([start[n] for n in seed])-self.initial)/self.std if start else np.zeros(len(seed))
        inc=np.eye(len(z))*.0005;trace=[]
        initial={};best=-1e8
        for it in range(iters+1):
            mats,r=self.err(i,z)
            pred,parts=self.contour(i,mats)
            if it==0:initial=pred
            e,w,b,A=[np.concatenate(x) for x in zip(*parts)]
            values={k:iou(m,mask(ref(k)[0])) for k,m in pred.items()}
            rms=float(np.sqrt(np.mean(e**2)))
            penalty=float(r@r+np.sum(e**2*w))
            trace.append(dict(iteration=it,contourRMS=rms,quality=values,cost=penalty))
            if -penalty>best:
                best=-penalty;final=z.copy();selected=pred;number=it
            if it==iters:break
            measures=[self.err(i,z+v) for v in inc]
            dm=((np.stack([v for v,u in measures])-mats)/.0005).transpose(1,0,2,3).reshape(27,len(z),12)
            J0=(np.stack([u for v,u in measures])-r).T/.0005
            J=np.zeros((len(e),len(z)))
            for bone in np.unique(b):
                idx=np.where(b==bone)[0]
                J[idx]=A[idx].reshape(-1,12)@dm[bone].T
            H=J.T@(w[:,None]*J)+J0.T@J0+np.eye(len(z))*(19 if it<4 else 9)**2
            grad=J.T@(w*e)+J0.T@r
            root=np.linalg.cholesky(H)
            dz=lsq_linear(root.T,np.linalg.solve(root,-grad),bounds=(lo-z,hi-z),method='bvls').x
            z=np.clip(z+dz*.79,lo,hi)
        chosen={n:round(float(v),7) for n,v in zip(seed,self.initial+final*self.std)}
        print('KEY',i+1,'before',round(np.mean(list(trace[0]['quality'].values())),4),'at',number,
          'after',round(np.mean(list(trace[number]['quality'].values())),4),{k:round(v,3) for k,v in trace[number]['quality'].items()},'px',round(trace[number]['contourRMS'],3),flush=True)
        return chosen,dict(solve=trace,chosen=number),initial,selected
def plate(dest,old,new,order):
    rows=[k for k in order if k in old]
    g=Image.new('RGB',(4*180,len(rows)*255),'#172020')
    for j,k in enumerate(rows):
        y=j*255;ref0=ref(k)[0]
        def img(m):
            im=Image.new('RGBA',(320,272),'#c0d2c9');im.putalpha(Image.fromarray(m));return im
        for i,(name,im) in enumerate([('Original',ref0),('Seed',locked.blend(ref0,img(old[k]))),('Fit',locked.blend(ref0,img(new[k]))),('Fit contour',img(new[k]))]):
            label(g,i*180+6,y+2,k+'   '+name,15);paste(g,im.crop((72,34,248,269)),180*i,y+20)
    g.save(dest)
def main(folder,out):
    model=Pose(folder,out);chosen={};log={};seed={};fit={}
    for i in [2,6,1,3,5,7,0,4]:
        val,report,a,b=model.fit(i,14)
        chosen[str(i+1)]=val;log[str(i+1)]=report
        seed.update(a);fit.update(b)
        if i==2:
            plate(out/'evidence/stride-proxy.png',a,b,['SE3','E3','W3','SW3','NE3','NW3'])
        save(folder/'poses.json',chosen)
        save(out/'checks/solve.json',log)
    for d in HEAD:plate(out/'evidence'/f'proxy-{d}.png',seed,fit,[d+str(i+1) for i in range(8)])
if __name__=='__main__':main(Path(sys.argv[1]),Path(sys.argv[2]))
