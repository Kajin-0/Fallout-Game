"""Last gait correction. One bounded, contracting local search through
feasible control space, using full triangle coverage, landmark checks, explicit
contact and physically coupled coordinates. Each key still serves six cameras."""
from coverage04 import *
from transfer import Pressure
def guide(i,c):
    c=c.copy()
    c['travelL']=.017
    c['mountL']=0.
    return c
STEPS={'side':.012,'advance':.014,'height':.008,'hips':3.35,'bank':1.44,
 'twist':3.1,'tilt':1.85,'lean':1.83,'gaze':4.,'nod':2.96,'ear':2.4}
for s,j in SIDES:
    STEPS.update({t+s:v for t,v in [('reach',2.8),('shrug',2.3),('shell',3.3),('arm',3.9),('bend',4.3),('out',2.45),('in',2.9),
        ('turn',5.2),('stride',.019),('stance',.014),('knee',4.8),('pitch',3.6),('flex',3.1),('lift',.011),('toe',4.6)]})
def directions(s):
    n=lambda a:a+s
    j=1 if s=='R' else -1
    return [
     {n('arm'):1,n('bend'):-.89},{n('out'):1,n('in'):1.21},{n('shrug'):1,n('out'):-1},
     {n('arm'):1,n('turn'):-1},{n('reach'):1,n('arm'):-.72},{n('shrug'):1,n('shell'):-.64},
     {n('stance'):1,n('knee'):.79,n('toe'):-.65*j},{n('toe'):j,n('stance'):.95},
     {n('pitch'):.91,n('stride'):1,'height':-.5},{n('stride'):1,n('pitch'):-.85,n('flex'):.55},
     {n('stride'):1,'height':-.91},{n('stride'):1,'advance':.87},{n('knee'):1,n('stance'):-.61},
     {n('pitch'):1,n('flex'):-1.16},{n('pitch'):1,n('lift'):.97},
     {n('pitch'):1,n('knee'):.63},{n('arm'):1,n('out'):.81,n('turn'):-.6}]
def bundles():
    return [{'advance':1,'lean':-.96},{'side':1,'tilt':-.86},{'bank':1,'tilt':1},{'twist':1,'hips':-1},
     {'hips':1,'strideR':.56,'strideL':-.56},{'twist':1,'reachR':-1,'reachL':1},{'height':-1,'strideR':1,'strideL':-1},
     {'height':1,'strideR':1,'strideL':-1},{'advance':1,'armR':-.72,'armL':-.72},
     {'hips':1,'kneeR':1,'kneeL':-1},{'side':1,'stanceR':.9,'stanceL':-.9},
     {'stanceR':1,'stanceL':1,'kneeR':.65,'kneeL':.65},
     {'kneeR':1,'kneeL':-1},{'side':1,'hips':1.21},{'nod':1,'lean':-.8}]+directions('R')+directions('L')
class Search:
    def __init__(self,folder,poses):
        self.model=Pressure(folder);self.engine=Fast(self.model);self.engine.verify(poses)
        self.pose=[guide(i,c) for i,c in enumerate(poses.values())]
        self.original=[c.copy() for c in self.pose]
        names,start,scale,bnd=seeds()
        self.bounds=[dict(zip(names,zip(l,h))) for l,h in zip(*bnd)]
        self.calls=0;self.log=[]
        self.foot=[self.model.bones.solve(c)[2] for c in self.pose]
    def coupling(self,i,c,f):
        z=0.
        for j,(s,sign) in enumerate(SIDES):
            ph=(i-2-4*j)%8
            if ph>4:continue
            for k in (ph-1,ph):
                if k<0 or k>=4:continue
                feature=('heel' if k<2 else 'toe')+s
                u=(i+k-ph)%8;v=(u+1)%8
                a,b=(f if idx==i else self.foot[idx] for idx in (u,v))
                aa,bb=(c if idx==i else self.pose[idx] for idx in (u,v))
                diff=np.subtract(b[feature][:2],a[feature][:2])+[0.,STEP]
                z+=(230000 if k<2 else 145000 if k==2 else 33300)*float(diff@diff)
                z+=(7.4 if k!=3 else 1.8)*(aa['toe'+s]-bb['toe'+s])**2
            if ph==3:z+=23*(c['pitch'+s]+c['flex'+s])**2
        for k,step in STEPS.items():
            delta=(c[k]-self.original[i][k])/step
            z+=3.1*delta*delta
            for ii in [(i+1)%8,(i-1)%8]:
                adjacent=(self.pose[ii][k]-self.original[ii][k])/step
                z+=(1.25 if k.rstrip('RL') in ('stride','lift','pitch','knee','height') else 2.8)*(delta-adjacent)**2
        return z
    def test(self,i,c):
        m,p,f,joints,ds=self.model.bones.solve(c)
        reach=max(np.linalg.norm(p['thigh.'+s]-p['foot.'+s]) for s,_ in SIDES)
        if reach>.9095 or abs(c['twist']-c['hips'])>48.7:return 1e10,None
        vent=max(0.,abs(c['gaze']-c['twist'])-23.)
        safety=np.sum(np.square(body(p,f,ds,c)))+7e6*max(0.,reach-.9055)**2+8*vent**2
        if safety>1700:return 1e10,None
        if abs(c['shrugR']+c['shellR'])>6.6 or abs(c['shrugL']+c['shellL'])>6.6:return 1e10,None
        # Unmodified, independent anatomy measurements. Reduces bias against
        # occluded landmarks and controls wrist travel on the two extreme leads.
        anatomical=0.;common=[]
        for d,v in zip(BEARINGS,CAMS):
            k=d+str(i+1)
            for n in old['common'][k]:
                t=ref(k)[1][n][:2];r=v[:2,:3]@f[n]+v[:2,3]-t
                dis=math.hypot(*r);common.append(dis)
                w={'knee':.086,'wrist':.219,'elbow':.166,'crown':.170,'shoulder':.158,'heel':.082,'toe':.106}[n.rstrip('RL')]
                if n.startswith('wrist') and k in ('E3','W3'):w=.53
                anatomical+=w*(8*dis+.44*dis**2)
                if n.startswith(('wrist','knee','elbow')):
                    u=v[:2,:3]@joints[n]+v[:2,3]-t
                    anatomical+=.067*(u@u)
        # Both score masks are fixed. Prioritize the poorest original outlines.
        self.calls+=1
        O,A=self.engine.score(i,m);q=.61*O+.39*A
        deficit=np.maximum(.787-O,0)
        cost=np.sum((1-q)*14100+33000*np.maximum(.835-q,0)**1.35+540000*deficit**2)
        if i==2:
            cost+=8300*(1-q[2])+180000*max(0.,.815-q[2])**2
            # Exposed trailing boot vs foreground shin below knee level.
            # Keep the original toe direction while seeking occlusion from anatomy.
            near=(CAMS[2,:2,:3]@p['foot.R']);far=(CAMS[2,:2,:3]@f['heelL'])
            cost+=.45*max(0.,near[0]-far[0]-12)**2
        penalty=self.coupling(i,c,f)
        score=cost+safety*.88+penalty+anatomical
        return float(score),dict(locked=O.tolist(),other=A.tolist(),clear=float(safety),reach=float(reach),
              prior=float(penalty),landmarks=float(np.mean(common)),n=len(common),objective=float(score))
    def run(self,out):
        single=[{k:1} for k in STEPS]
        dirs=bundles()
        # Coordinate bundles maintain ankle support, hand paths and pole direction.
        for stage,alpha in enumerate([1.,.55,.29]):
            for i in [2,6,0,7,1,3,5,4]:
                current=self.pose[i];score,base=self.test(i,current)
                assert base is not None,(i,current)
                result=base
                for q in (dirs+single if stage!=1 else list(reversed(single))+list(reversed(dirs))):
                    start=current
                    for mag in [alpha,-alpha]:
                        c=start.copy()
                        for n,v in q.items():
                            lo,hi=self.bounds[i][n]
                            c[n]=round(float(min(hi,max(lo,c[n]+STEPS[n]*mag*v))),8)
                        if c==start:continue
                        loss,details=self.test(i,c)
                        if loss<score:
                            score=loss;result=details;current=c
                self.pose[i]=current
                self.foot[i]=self.model.bones.solve(current)[2]
                self.log.append(dict(radius=alpha,key=i+1,initial=base,selected=result))
                print('close',alpha,i+1,round(result['landmarks'],2),np.round(np.array(result['locked'])*100,2),self.calls,flush=True)
        poses={str(i+1):c for i,c in enumerate(self.pose)}
        self.engine.verify(poses);pred={}
        for i,c in enumerate(self.pose):pred.update(self.model.partials(i,self.model.bones.solve(c)[0],False)[0])
        stats=self.model.stats(pred)
        save(out/'poses.json',poses)
        save(out/'final.json',dict(log=self.log,checks=self.calls,stats=stats,support=solveproof(self.foot)))
        summarysheet(pred,out/'chosen.png')
        print('final',stats)
if __name__=='__main__':
    folder,prev,out=map(Path,sys.argv[1:4]);out.mkdir(exist_ok=True,parents=True)
    search=Search(folder,read(prev/'poses.json'));search.run(out)
