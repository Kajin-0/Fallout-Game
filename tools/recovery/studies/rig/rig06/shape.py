"""Solve a neutral 3-D cut and stance on the packed baseline topology."""
from sculpt import *
from workshop import cut,band,relaxed
from morphology import ease as e, bell as g,membership,split
from support import complete
from contours import inside_arm,heights,sections,pressure
import shutil
A=R.parent/'rig05'
orig=read(A/'review/measurements/standing.json')
def extra(v,tags,b,n,level):
    x,y,z=v[:,:3].T;s=np.sign(x);u=abs(x)
    def pieces(*prefix):return split(v,tags,lambda k:k.startswith(prefix))
    if n=='human':
        leg=membership(v,b,lambda k:k.startswith(('shin.','thigh.')))
        shoe=pieces('Boot.')
        arm=membership(v,b,lambda k:k.startswith(('arm.','forearm.')))
        for part,m,c,w,levels in [('leg',leg,HIP,.09,[.20,.30,.41,.52,.63,.765,.875]),('arm',arm,SHOULDER,.075,[1.014,1.167,1.272,1.425])]:
            for k,h in enumerate(levels):
                q=m*g(z,h,.092 if part=='leg' else .116)*e((u-.01)/.083);a=(u-c)/w;t=(y-(BACK if part=='arm' else -.007))/w
                # Front-to-back quadrants in each section share parameters.
                prefix=part+str(k)
                yield prefix+'bias',s*q*t*.005,q*a*.003,0
                yield prefix+'edge',s*q*e(-a)*.007,0,0
                yield prefix+'round',s*q*.006*(t*t-.4),q*.003*(a*a-.4),0
        yield 'soleLead',s*.010*shoe*e((y-.049)/.137),0,0
        yield 'bootset',s*.009*shoe,0,0
        yield 'ankleBell',s*.006*leg*g(z,.178,.065),y*.12*leg*g(z,.18,.066),0
        yield 'handHang',s*.005*pieces('Hand.'),.004*pieces('Hand.'),0
    else:
        shin=pieces('Greave.');foot=pieces('Hindfoot.','Toe.')
        for i,h in enumerate((.175,.283,.406,.532)):
            q=shin*g(z,h,.091);t=y/.13;a=(u-HIP)/.13
            yield 'greave'+str(i)+'twist',s*.008*t*q,.005*a*q,0
            yield 'greave'+str(i)+'section',s*.006*(t*t-.3)*q,.006*(a*a-.3)*q,0
        yield 'lateralHeel',s*.008*foot*g(y,0,.094),0,0
        yield 'plateSpan',s*.009*pieces('Pauldron.')*e((u-.223)/.21),0,0
        mask=pieces('Brow','Temple','Rebreather','Dome','Intake')*e(y/.125)
        yield 'noseRaise',0,0,.005*mask
        yield 'bridge',0,.009*mask*g(z,1.70,.088),0
def fields(n,v,t,b,L):
    avoid={'toeRocker','toeRise','forearmsLine','medialThigh','innerThigh','cuffTilt'}
    if L>=1:
        avoid.update(['palm','fingertips','knuckle','fingers','handHang'])
    for k,q in components(n,v,t,b):
        if k in avoid or k.endswith(('Profile','Flare','Line','Twist')):continue
        yield k,q
    extra_parts=list(extra(v,t,b,n,L))
    if L>=2:extra_parts+=list(sections(n,v,t,b))
    for k,x,y,z in extra_parts:
        if k in avoid:continue
        out=np.zeros((len(v),3),'f4')
        out[:,0]=x;out[:,1]=y;out[:,2]=z
        yield k,out
def dimensions(n):
    h=n=='human'
    c=complete(read(A/'data'/(n+'-fit.json'))['pose'],h)
    std=dict(side=.006,advance=.010,height=.008,bank=.67,hips=1.5,twist=1.7,lean=1.8,tilt=.7,nod=2.55,gaze=1.3)
    dual=dict(arm=2.5,bend=3.,out=2.1,turn=6.,reach=2.5,shrug=2.1,adduct=4.,palm=4.,pronate=8.,knee=5.,stance=.013,stride=.014,toe=5.)
    dual['in']=3.
    if not h:dual.update(mount=2.5,shell=2.4,travel=.006)
    for p,sd in dual.items():
        for d in ('R','L'):std[p+d]=sd
    controls={k:(s,c[k]-2*s,c[k]+2*s) for k,s in std.items()}
    for k in controls:
        if k in ('inR','inL'):controls[k]=(std[k],0.,27.)
        if k.startswith('knee'):controls[k]=(std[k],1 if h else 5,20 if h else 29)
        if k.startswith('toe'):controls[k]=(std[k],-27,-3) if k[-1]=='R' else (std[k],3,27)
    controls['height']=(std['height'],.948,.970 if h else .978)
    return c,controls

def anchors(model,n,matrix05,d,sc):
    # Freeze the first visible triangle closest to the old manual observation.
    # Motion of that material point supplies a weak link to the art. The
    # actual test measurements will be read again from rendered clay.
    t,w,_=model.snap(d,matrix05)
    t=t.copy();w=w.copy();ys,xs=np.where(t>=0)
    tree=cKDTree(np.c_[xs+.5,ys+.5]/sc)
    src=orig[n]['views'][d]['points'];tags=[];ids=[];st=[];y=[];wp=[]
    for key,mark in src.items():
        if not mark['reliable'] and key not in ('knee','elbow','ear','tip','ankle'):continue
        a=np.asarray(mark['render'])
        dist,index=tree.query(a,k=9)
        if dist[0]>5:continue
        r,c=ys[index],xs[index]
        u,v=w[r,c].T
        ids.extend(model.f[t[r,c]])
        st.extend(np.c_[1-u-v,u,v]);tags.append(key)
        y.append(-np.array(mark['signed']));wp.append((1 if mark['reliable'] else .23)*(22 if key in ('wrist','knee','elbow','ankle','fan','nose','port','visor') else 10))
    return tags,np.array(ids),np.array(st),np.array(y),np.array(wp)

def marker(L,v,o,M,dm,F,a,d,old):
    tags,ids,st,y,wt=a
    P=matrix(d,L.spec)[:2,:3]
    def point(v,m):
        u=skin(v[ids.reshape(-1)],m)
        return np.mean((u.reshape(-1,3,3)*st[:,:,None]).sum(1).reshape(-1,9,3),axis=1)@P.T
    step=point(v,M)-point(o,old)
    J=[derivatives(v,ids,st,np.tile(axis,(len(st),1)),M,dm,F).reshape(len(y),9,-1).mean(1) for axis in P]
    return np.stack(J,1).reshape(2*len(y),-1),(y-step).ravel(),np.repeat(wt,2)
def fit(src,dest,n,L=0,previous=None,maxiter=10):
    dest.mkdir(exist_ok=True,parents=True)
    h=n=='human';sc=2
    obj=Look(src,n,factor=sc);b=obj.bones;original=obj.v.copy()
    neutral,P=dimensions(n);oldM=b.solve(neutral)[0]
    groups={d:anchors(obj,n,oldM,d,sc) for d in dirs}
    v=cut(n,original,obj.tags,b,L)
    data=dict(fields(n,v,obj.tags,b,L));attrs=list(data);F=np.stack(list(data.values()),-1);del data
    ctrl,bound=pattern(neutral,P);k=len(P)
    size=k+len(attrs)
    prior=np.r_[np.full(k,20.),np.full(len(attrs),19.)]
    B=np.vstack((bound,np.tile([-1.40,1.40],(len(attrs),1))))
    for i,key in enumerate(attrs,k):
        if key.endswith(('round','edge','bias','section','twist')):prior[i]=42.;B[i]=(-1.,1.)
        if key in ('waistGirth','waistDepth','palm','fingers','handHang','jaw','cheek','seatGirth','ankleBell','soleWidth','bootWidth','heelWidth','toeSpan','headWidth','headDepth','archCenter','stature','bootset'):B[i]=(-.86,.86)
        if key in ('bowl','girth','proximalWidth','proximalDepth','distalDepth','distalWidth','elbowRadius','forearmRadius','rotator','wristRadius','temples','rimHeight','saddle','shoulderCup','ankleDisc','sleeve','scallopDepth'):B[i]=(-.3,.78)
        if key in ('toeBox','heelWall','heelCup','crown','noseRaise','elbowHeight'):B[i]=(-.64,.78)
        if key in ('heelSwing','soleTip','rockerSweep','soleLead'):B[i]=(-.81,.81)
    if L:
        for i,key in enumerate(attrs,k):
            if key in ('deltoid','proximalWidth','shoulderCup','jointRim','lateralHeel','heelCup','heelSwing','saddle','heelWidth','longHead','axillary','housing','plenum','calfDepth','ankleBell','heelWall','girth','bootWidth','toeSpan','forearmMass','rollElbow','wristMass','capSize','waistGirth','seatGirth'):
                B[i]=(-.54,.59)
            if h and key in ('cheek','nape','jaw'):B[i]=(-.59,.68)
        prior[:k]*=.44
        if h:
            for i,key in enumerate(P):
                if key in ('kneeR','kneeL'):B[i,0]=(0.-neutral[key])/P[key][0]
    if L>=2:
        prior*=.38
        for i,key in enumerate(attrs,k):
            if key.startswith(('arc_','last','cap')):prior[i]=8.2;B[i]=(-.92,.92)
        for i,key in enumerate(P):
            if key.startswith('stride'):B[i]=(-3.4,3.4)
            if key.startswith('stance'):B[i]=(-2.9,3.1)
    if L==3:
        for i,key in enumerate(attrs,k):
            if key.startswith(('last','arc_','knee','toeBox','toeSpan')):prior[i]*=.61
            if key in ('calfDepth','arc_greave3_6','cheek','jaw','arm1bias','scallopDepth','shoulderCup','elbowBack','elbowHeight','wristMass','cuffSize','nape','headDepth','forearmMass','kneeSeat','housing','tiltFan'):
                B[i]=(-.36,.53)
        for i,key in enumerate(P):
            if key in ('strideL','strideR','toeR','toeL'):prior[i]*=.4
    x=np.zeros(size)
    if previous:
        prev=read(previous)
        x[:k]=[(prev['pose'][key]-neutral[key])/sd for key,(sd,_,_) in P.items()]
        x[k:]=[prev['sculpt'].get(key,0) for key in attrs]
    x=x.clip(*B.T)
    ref={};goal={};allow={}
    for d in dirs:
        m=goal[d]=np.repeat(np.repeat(obj.targets[d],sc,0),sc,1)
        allow[d]=np.ones_like(m);ref[d]=edges(m,None,sc*.68)[:2]
        if L>=2:ref[d]+= (nd.gaussian_filter(signed(m).astype('f4')/sc,sc*.52),)
    history=[]
    for j in range(maxiter+1):
        M,dm,r,dr=dmats(x[:k],ctrl,b)
        obj.v[:,:3]=v[:,:3]+F@x[k:]
        J=[];y=[];wt=[];overlap=[];ptall=[]
        for d in dirs:
            ids,st,ng,err,w,m=(pressure if L>=2 else visible)(obj,ref[d],allow[d],d,M,sc)
            flat=(obj.v[ids,2]*st).sum(1)
            w*=1+(.85 if L==3 else .52)*(flat<.2)+.24*(flat<.72)
            J.append(derivatives(obj.v,ids,st,ng,M,dm,F));y.append(err);wt.append(w)
            A,G,H=marker(obj,obj.v,original,M,dm,F,groups[d],d,oldM)
            J.append(A);y.append(G);wt.append(H*(.77 if L==3 else .55 if L>=2 else 1.))
            if L==3:
                tags=groups[d][0]
                for i,name in enumerate(tags):
                    if (name in ['toe','heel','ankle','wrist','knee','visor','nose','port'] and d not in ['E','W']) or (name=='knee' and d in ['E','W']):
                        wt[-1][2*i:2*i+2]*=1.85
            ptall.extend(np.linalg.norm(G.reshape(-1,2),axis=1))
            if L:
                if h and d=='NE':
                    a,b1,c=inside_arm(obj,M,dm,F);J.append(a);y.append(b1);wt.append(c*(1.2 if L==3 else .89))
                a,b1,c=heights(obj,d,M,dm,F);J.append(a);y.append(b1);wt.append(c*(1.52 if L==3 else .64 if L>=2 else 1.))
            overlap.append(np.count_nonzero(goal[d]&m)/np.count_nonzero(goal[d]|m))
        f=dict(pose=ctrl(x[:k]),sculpt=dict(zip(attrs,x[k:].tolist())),stage=L,step=j,
              estimate=np.mean(overlap)*100,med=np.median(ptall),reach=max(r),perView=overlap)
        history.append(f)
        print(j,n,'raw %.3f proxy %.3f reach %.6f'%(f['estimate'],f['med'],f['reach']),flush=True)
        if j==maxiter or (j>4 and abs(history[-3]['estimate']-f['estimate'])<.012 and abs(history[-3]['med']-f['med'])<.03):break
        if np.any(r>1e-7):
            J.append(np.c_[dr,np.zeros((len(r),size-k))]);y.append(-r);wt.append(np.ones(len(r))*3.e8)
        move=linear(np.vstack(J),np.concatenate(y),np.concatenate(wt),prior,.055,x,B,dt=.88)
        x+=move*.88
    recipe=max((r for r in history if r['reach']<.00002 and (L<2 or r['step']>1)),key=lambda r:r['estimate']-.15*r['med'])
    save(dest/(n+'-fit.json'),recipe)
    save(dest/(n+'-history.json'),[{k:v for k,v in r.items() if k not in ['pose','sculpt']} for r in history])
    apply(src,dest,n,recipe)
def apply(src,dest,n,recipe):
    obj=Look(src,n)
    v=cut(n,obj.v,obj.tags,obj.bones,recipe['stage'])
    Z=v.copy()
    for key,field in fields(n,v,obj.tags,obj.bones,recipe['stage']):Z[:,:3]+=field*recipe['sculpt'].get(key,0)
    if n=='suit' and recipe['stage']>=2:
        from liner import repattern
        repattern(src,dest,obj,Z)
    dest.mkdir(exist_ok=True,parents=True);shutil.copyfile(src/'bind.json',dest/'bind.json')
    for name in [n]+(['body'] if n=='human' else []):
        shutil.copyfile(src/(name+'-objects.json'),dest/(name+'-objects.json'))
        if name=='body':shutil.copyfile(src/'body.npz',dest/'body.npz')
    np.savez(dest/(n+'.npz'),verts=Z,faces=obj.f)
    save(dest/(n+'.json'),recipe['pose'])
    print('selected',recipe['step'],recipe['estimate'],recipe['med'])
if __name__=='__main__':
    root,stage,n,*args=sys.argv[1:];src=Path(root)
    for tag in (['human','suit'] if n=='both' else [n]):
        q=Path(stage);L=int(q.name[-1])
        if args and args[0]=='apply':apply(src,q,tag,read(R/'data'/(tag+'-fit.json')))
        else:fit(src,q,tag,L,Path(args[0])/(tag+'-fit.json') if args else None,int(args[1]) if len(args)>1 else 10)
