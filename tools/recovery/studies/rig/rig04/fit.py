"""Simultaneous calibrated registration of a full physical cycle.
The contour linearization follows Rig 03. This version couples the eight states
through fixed tread targets, angular smoothness, and the new joint clearances.
The film and final scores never use these diagnostic rasterizations."""
from evidence import *
from scipy.optimize import lsq_linear
from scipy.spatial import cKDTree
RATE=84*202/(104*148) # units per 320 ms, fixed E/W 84-pixel hex at 148
STEP=RATE/4
def seeds():
    curves={};scale={};bounds={}
    def add(n,v,s,lo,hi):
        curves[n]=np.broadcast_to(v,8);scale[n]=s
        bounds[n]=np.stack([np.broadcast_to(u,8) for u in (lo,hi)])
    add('side',[.013,.002,-.006,-.010,-.015,-.013,.004,.012],.018,-.047,.047)
    add('advance',[-.036,.014,-.008,-.011,-.042,.014,-.009,-.011],.033,-.083,.055)
    add('height',[.973,.967,.963,.99,.97,.964,.966,.994],.024,.909,1.012)
    add('hips',[2,11,19,12,0,-10,-19,-11],7,-26,26)
    add('bank',0,2.6,-5.4,5.4);add('twist',[-4,-13,-19,-14,-4,13,21,13],6,-28,29)
    add('tilt',0,3,-7,7);add('lean',[3,2,2,3,6,5,4,4],4,-3,13)
    add('gaze',[1,0,-2,1,2,4,4,2],7,-14,16);add('nod',[5,2,2,4,8,7,4,3],4,-4,13);add('ear',0,3,-7,7)
    for sid,j in SIDES:
        def a(n,v,s,l,h):
            def order(k):return k if np.ndim(k)==0 or j>0 else np.roll(k,-4)
            add(n+sid,order(v),s,order(l),order(h))
        a('reach',-2.,4,-10,7);a('shrug',2,3.7,-5,9);a('shell',-2,4,-10,10)
        a('arm',[-13,-23,-31,-25,-14,-8,-5,-9],8,-42,15)
        a('bend',[24,29,30,30,28,31,33,28],7,8,46)
        a('out',15,4,5,23);a('in',18,4,6,25);a('turn',-2,7,-16,15)
        a('stride',[-.114,.129,.386,.145,-.132,-.388,-.557,-.316],.044,
          [-.24,.05,.323,.06,-.205,-.459,-.62,-.416],[.008,.245,.45,.235,-.06,-.308,-.492,-.198])
        a('stance',.146,.022,.09,.207)
        a('knee',[12,7,8,12,11,13,15,11],8,-9,27)
        a('lift',[.046,.018,0.,0.,0.,0.,.008,.043],.021,
          [.025,.008,0,0,0,0,0,.012],[.101,.066,0,0,0,0,.026,.091])
        a('pitch',[-37,-6,18,0,0,-9,-39,-39],8,
          [-52,-17,10,0,0,-17,-49,-54],[-22,6,23,0,0,-4,-31,-22])
        a('flex',[6,1,0,0,0,9,15,12],5,
          [0,0,0,0,0,4,5,0],[15,6,0,0,0,17,26,22])
        a('toe',-j*4,5,-14,14)
    return list(curves),np.stack(list(curves.values()),axis=1),np.array(list(scale.values())),np.stack(list(bounds.values()),axis=2)
def edge(a):
    y,x=np.where(a&~nd.binary_erosion(a))
    l=max(0,x.min()-8);top=max(0,y.min()-8)
    crop=a[top:y.max()+10,l:x.max()+10]
    dy,dx=np.gradient(nd.gaussian_filter(crop.astype(float),1.47))
    g=-np.array([dx[y-top,x-l],dy[y-top,x-l]]).T
    g/=np.linalg.norm(g,axis=1)[:,None].clip(.00001)
    p=np.stack((x,y),1)+g*.43
    return (y,x),p,g,cKDTree(p)
def clearance(a,b,p):
    v=b-a;t=max(0,min(1,(p-a)@v/(v@v)))
    return np.linalg.norm(p-a-t*v)
def solveproof(q):
    out={}
    for s,j in SIDES:
        # Fixed contact on the actual sole. Track it across the entire load interval.
        path=[]
        for i in range(5):
            idx=(2+i+(4 if s=='L' else 0))%8
            f=q[idx]
            path.append([f[t+s]+np.array([0,i*STEP,0]) for t in ('heel','toe')])
        out[s]=dict(heel=np.array(path)[:3,0].round(6).tolist(),toe=np.array(path)[2:,1].round(6).tolist())
    return out
def body(p,features,diagnose,pose):
    # Avoid crossed shin/palm shells, keep torso within the bind limit. Actual
    # visible contact is then checked via evaluated triangles.
    z=[max(0,abs(pose['twist']-pose['hips'])-48)*13]
    for s,j in SIDES:
        def pt(name):return p[name+'.'+s]
        z.extend([diagnose['reach'+s]*28000,max(0,.289-j*features['wrist'+s][0])*2900,
                  max(0,.286-j*features['glove'+s][0])*2800])
        hip=pt('thigh');knee=pt('shin')
        for part,d in [('wrist',.229),('glove',.211)]:
            pos=features[part+s]
            z.append(max(0,d-clearance(hip,knee,pos))*4500)
        z.append(max(0,.226-clearance(pt('forearm'),pt('hand'),hip))*2800)
        # Contra-rotation about the plate pivot may not sweep the helmet.
        z.append(max(0,abs(pose['reach'+s])-7.5)*6)
        z.append(max(0,abs(pose['shrug'+s]+pose['shell'+s])-6)*6.)
        z.append(max(0,abs(pose['knee'+s]+pose['toe'+s]*j)-24.)*3.)
    def sides(b):return np.array([p[b+'.'+s] for s,j in SIDES])
    for a,b,r in [('shin','foot',.285),('thigh','shin',.26)]:
        l=np.linspace(sides(a),sides(b),6)
        if a=='thigh':l=l[2:]
        z.append(7200*max(0.,r-np.min(np.linalg.norm(l[:,0,None]-l[:,1],axis=-1))))
    for parts,r in [(('toe','toe'),.245),(('heel','toe'),.235),(('toe','heel'),.235),(('heel','heel'),.213)]:
        z.append(5400*max(0.,r-np.linalg.norm(features[parts[0]+'R']-features[parts[1]+'L'])))
    z.append(4500*max(0,.273-np.linalg.norm(p['foot.R']-p['foot.L'])))
    return z
class Surface:
    def __init__(self,folder):
        self.path=folder
        self.bones=Bones(read(folder/'bind.json'));self.front=Front(folder/'surface.so')
        m=np.load(folder/'armor.npz');self.v=m['verts'];self.tris=m['faces']
        self.art={k:mask(frame('source',k)) for k in keys}
        self.fixed={k:mask(ref(k)[0]) for k in keys};self.target={k:edge(v) for k,v in self.art.items()}
    def predict(self,i,c):
        m,p,f,joints,ds=self.bones.solve(c)
        residual=[]
        for d,v in zip(BEARINGS,CAMS):
            k=d+str(i+1)
            for n in old['common'][k]:
                x,y,w=ref(k)[1][n]
                r=v[:2,:3]@f[n]+v[:2,3]-[x,y]
                trust=.63 if n.startswith(('shoulder','knee','crown')) else 1.
                residual.extend(r*math.sqrt(w)*trust)
        r=np.asarray(residual)
        return m,np.r_[3.15*r/(1+(r/10.)**2)**.24,body(p,f,ds,c)],np.array([f[b] for b in ('heelR','toeR','heelL','toeL')])
    def raster(self,m,v):
        transforms=v[:,:3]@m;transforms[:,:,3]+=v[:,3]
        return self.front(self.v,self.tris,transforms)
    def partials(self,i,mat,gradient=True):
        rows=[];pred={}
        for d,v in zip(BEARINGS,CAMS):
            k=d+str(i+1);tri,bary,_=self.raster(mat,v);a=tri>=0;pred[k]=a
            if not gradient:continue
            _,t,n,tree=self.target[k]
            (y,x),q,g,selftree=edge(a)
            dist,idx=tree.query(q);inv,other=selftree.query(t)
            z=np.r_[np.arange(len(x)),other]
            normals=np.r_[n[idx],g[other]]
            errors=np.r_[q-t[idx],q[other]-t]
            res=np.sum(errors*normals,axis=1)
            confidence=np.r_[(g*n[idx]).sum(axis=1),(n*g[other]).sum(axis=1)]
            r=np.r_[dist,inv]
            w=(.42+.58*confidence.clip(0,1))/(1+(r/7.0)**2)**.48
            if k in ('SE3','NE7','NE1','W3','E3'):w*=1.23 if k!='SE3' else 1.55
            w*=1+1.85*max(0.,.845-iou(a,self.fixed[k]))
            face=self.tris[tri[y,x]]
            uv=bary[y,x]
            weights=np.c_[1.-uv.sum(axis=1),uv]
            bind=self.v[face]
            xyz=(bind[:,:,:3]*weights[:,:,None]).sum(axis=1)
            bn=bind[np.arange(len(x)),weights.argmax(axis=1)]
            bone=np.where(bn[:,5]>.5,bn[:,3],bn[:,4]).astype(int)
            A=np.empty((len(z),3,4));A[:,:,3]=normals@v[:2,:3]
            A[:,:,:3]=A[:,:,3,None]*xyz[z,None,:]
            rows.append((res,w,bone[z],A))
        return pred,rows
    def outline(self,i,mat,dm):
        pred,rows=self.partials(i,mat)
        e,w,b,A=[np.concatenate(x) for x in zip(*rows)]
        J=np.empty((len(e),dm.shape[1]))
        for bone in np.unique(b):
            where=np.where(b==bone)[0]
            J[where]=A[where].reshape(-1,12)@dm[bone].T
        return pred,J.T@(w[:,None]*J),J.T@(w*e),np.sum(e**2*w)
class Cycle(Surface):
    def __init__(self,folder):
        super().__init__(folder)
        self.names,self.start,self.scale,limits=seeds()
        self.n=len(self.names)
        self.low,self.high=(limits-self.start)/self.scale
        self.active=(self.high-self.low)>1e-6
        self.cat=np.column_stack([self.low.ravel(),self.high.ravel()])[self.active.ravel()]
        # A short second-difference filter discourages changes in angle direction
        # without damping the user's counter-rotation and leg leads.
        stiffness=dict(height=11,hips=10,bank=8,reach=10,shell=16,shrug=11,arm=11,bend=10,
          turn=11,out=10,**{'in':10},gaze=11,ear=11,nod=8,knee=7,toe=10,stance=7,lean=9)
        stiffness=np.array([stiffness.get(n.rstrip('RL'),5.) for n in self.names])
        Q=np.eye(8);M=2*Q-np.roll(Q,1,axis=0)-np.roll(Q,-1,axis=0)
        self.linear=np.kron(M,np.diag(stiffness))
        self.bias=self.linear@(self.start/self.scale).ravel()
        # Penalize very high angular accelerations rather than the lower frequency
        # spread of an actual stride.
        self.bias*=np.tile(np.array([.62 if n.rstrip('RL') in ('stride','flex','pitch','lift','height') else .88 for n in self.names]),8)
        self.reg=np.vstack([np.eye(8*self.n)*11,self.linear])
        self.bias=np.r_[np.zeros(8*self.n),self.bias]
    def values(self,i,z):
        return dict(zip(self.names,self.start[i]+self.scale*z))
    def calc(self,i,z):return self.predict(i,self.values(i,z))
    def couple(self,z,feet):
        foot=[]
        for j in [0,2]:
            u=4 if j else 0
            ind=[(2+u+t)%8 for t in range(5)]
            H=feet[ind[:3],j,:2];T=feet[ind[2:],j+1,:2]
            h=np.diff(H,axis=0)+[0.,STEP];t=np.diff(T,axis=0)+[0.,STEP]
            foot.extend([*(h*2380).ravel(),*(t[0]*2310),*(t[1]*465)])
            # A rolling toe hinged at the ball stays flat until release.
            c=self.values(ind[3],z[ind[3]])
            s='R' if j==0 else 'L'
            foot.append((c['pitch'+s]+c['flex'+s])*12)
            for e in range(1,4):
                foot.append((self.values(ind[e],z[ind[e]])['toe'+s]-self.values(ind[e-1],z[ind[e-1]])['toe'+s])*7.5)
        return np.array(foot)
    def evaluate(self,z):
        n=self.n;size=n*8
        H=self.reg.T@self.reg;prior=self.reg@z.ravel()+self.bias
        G=self.reg.T@prior
        comp=dict(prior=float(prior@prior),outline=0.,anatomy=0.,travel=0.)
        pred={};feet=[];grad=[]
        for i,row in enumerate(z):
            m,r,f=self.calc(i,row)
            deriv=[self.calc(i,row+t) for t in np.eye(n)*.0006]
            dm,dr,df=[(np.stack(v)-orig)/.0006 for v,orig in zip(zip(*deriv),(m,r,f))]
            dm=dm.transpose(1,0,2,3).reshape(27,n,12)
            feet.append(f);grad.append(df)
            cell,a,b,loss=self.outline(i,m,dm)
            comp['outline']+=float(loss);comp['anatomy']+=float(r@r)
            pred.update(cell)
            sl=slice(i*n,(i+1)*n);H[sl,sl]+=a+dr@dr.T;G[sl]+=b+dr@r
        feet=np.array(feet);e=self.couple(z,feet)
        A=np.empty((len(e),size))
        for i in range(8):
            for j in range(n):
                w=z.copy();w[i,j]+=.0006;v=feet.copy();v[i]+=grad[i][j]*.0006
                A[:,i*n+j]=(self.couple(w,v)-e)/.0006
        H+=A.T@A;G+=A.T@e
        comp['travel']=float(e@e)
        return pred,H,G,comp
    def fit(self,out,steps=18):
        z=np.zeros_like(self.start);best=1e16;log=[]
        for it in range(steps+1):
            pred,H,G,parts=self.evaluate(z)
            costs=self.stats(pred);loss=sum(parts.values())
            info=dict(k=it,total=loss,parts=parts,**costs);log.append(info)
            print('solve %02d'%it,round(loss),{k:round(v) for k,v in parts.items()},
               round(costs['mean']*100,2),costs['worst'],round(costs['min']*100,2),'SE3',round(costs['scores']['SE3']*100,2),flush=True)
            if it==0:summarysheet(pred,out/'start.png')
            if loss<best:
                best=loss;index=it;chosen=z.copy();selected=pred
            if it==steps:break
            a=self.active.ravel();H=H[a][:,a];G=G[a]
            L=np.linalg.cholesky(H+np.eye(a.sum())*(19. if it<6 else 11.)**2)
            dz=np.zeros_like(z)
            dz[self.active]=lsq_linear(L.T,np.linalg.solve(L,-G),
                     (self.cat[:,0]-z[self.active],self.cat[:,1]-z[self.active]),method='bvls').x
            z=np.clip(z+dz*(.84 if it<8 else .62),self.low,self.high)
        poses={str(i+1):{n:round(float(v),8) for n,v in self.values(i,q).items()} for i,q in enumerate(chosen)}
        proof=solveproof([self.bones.solve(p)[2] for p in poses.values()])
        save(out/'poses.json',poses);save(out/'solve.json',dict(trace=log,chosen=index,support=proof))
        print('selected',index);print('support',proof)
        summarysheet(selected,out/'chosen.png')
    def stats(self,pred):
        scores={k:iou(pred[k],self.fixed[k]) for k in keys}
        return dict(scores=scores,mean=np.mean(list(scores.values())),min=min(scores.values()),worst=min(scores,key=scores.get),
           alt=np.mean([iou(pred[k],self.art[k]) for k in keys]))
def summarysheet(pred,path):
    a=Image.new('RGB',(8*170,6*230),'#1a1b1e');d=ImageDraw.Draw(a)
    f=ImageFont.truetype('/usr/share/fonts/truetype/lato/Lato-Bold.ttf',13)
    for k,h,i in allposes():
        r=mask(ref(k)[0]);test=pred[k];arr=np.zeros((272,320,3),np.uint8);arr[:]=[39,41,44]
        arr[r]=(249,151,86);arr[test]=(65,147,204);arr[r&test]=(136,143,138)
        x=i*170;y=BEARINGS.index(h)*230
        a.paste(Image.fromarray(arr).crop((75,40,245,269)),(x,y))
        d.text((x+3,y+2),k+'  %.1f'%(100*iou(r,test)),font=f,fill='#f2dfb1')
    a.save(path)
if __name__=='__main__':
    folder,out=map(Path,sys.argv[1:3]);out.mkdir(exist_ok=True,parents=True)
    model=Cycle(folder);model.fit(out)
