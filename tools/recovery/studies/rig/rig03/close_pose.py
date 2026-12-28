"""Second and last correction. Direct projected coverage, including holes
missed by opposing nearest normals. Bounded trust region around the initial
constrained fit. Does not see or change any finished render.
"""
import refine_pose as first
from fit03 import *
def final(model,i,base):
    seed,spec=first.controls(i)
    orig=base.copy()
    step={'side':.007,'advance':.009,'height':.006,'hips':3.,'bank':1.3,'twist':2.5,'tilt':1.,'lean':1.5,
          'gaze':3.,'nod':2.,'ear':2.}
    for a,j in SIDES:
        step.update({k+a:t for k,t in [('reach',2.),('shrug',2.),('shell',3.),('arm',2.4),('bend',3.5),
                    ('out',1.7),('in',1.5),('turn',3.5),('stride',.018),('stance',.016),('knee',5.),
                    ('lift',.01),('pitch',4.),('toe',5.)]})
    views=[d+str(i+1) for d in HEAD]
    refs={k:mask(ref(k)[0]) for k in views}
    weight=np.array([1.0,1.15,1.25,1.,1.12,1.]) if i in (2,6) else np.ones(6)
    def evaluate(c):
        m,r=model.predict(i,c)
        msk=model.contour(i,m,False)[0]
        # Balance the six projections. Reduce the influence of the exposed
        # shadow fragments and plugged gaps in the legacy annotations.
        o=np.array([iou(msk[k],refs[k]) for k in views])
        a=np.array([iou(msk[k],model.frames[k]) for k in views])
        miss=1-(.65*a+.35*o)
        physical=np.sum(r[-15:]**2)*1.35+np.sum(r[:-15]**2)*.005
        reg=sum(((c[k]-orig[k])/step[k])**2 for k in c)
        score=(miss*weight*(1+1.8*miss)).sum()*10000 + physical+reg*1.8
        return score,dict(cost=score,locked=dict(zip(views,o)),matte=dict(zip(views,a)),physical=physical,prior=reg),msk
    val,initial,m0=evaluate(base);best=initial;chosen=m0;history=[];n=1
    offsets=[{k:1} for k in step]
    # A longer reach requires lowering the body as well as changing heel
    # pitch. Keep the boot origin independent of the IK pole.
    for s,j in SIDES:
        offsets[:0]=[{'height':-.88,'stride'+s:1,'pitch'+s:.38},
                     {'stance'+s:1,'knee'+s:.66,'toe'+s:-j*.73},
                     {'arm'+s:1,'bend'+s:-.9}]
    # Fixed budget, a single local search with contracting step length.
    for size in [1.,.46]:
        for vector in offsets:
            candidates=[(val,base,best,chosen)]
            for sign in [1,-1]:
                c=base.copy()
                for k,q in vector.items():
                    std,low,high=spec[k]
                    c[k]=round(float(np.clip(c[k]+sign*size*q*step[k],low,high)),7)
                if c==base:continue
                loss,info,msk=evaluate(c);n+=1
                candidates.append((loss,c,info,msk))
            val,base,best,chosen=min(candidates,key=lambda x:x[0])
            history.append(round(val,4))
    print('final',i+1,round(np.mean(list(initial['locked'].values())),4),
          round(np.mean(list(best['locked'].values())),4),[round(x,3) for x in best['locked'].values()],flush=True)
    return base,dict(initial=initial,final=best,history=history,evaluations=n),m0,chosen
def main(folder,out,initial,work):
    directory(work)
    for k,shift in first.mount().items():VIEWS[HEAD.index(k),:2,3]+=shift
    model=Pose(folder,out)
    base=read(initial/'poses.json');results={};a={};b={};log={}
    for i in [2,6,0,4,1,3,5,7]:
        key=str(i+1)
        pose,report,old,new=final(model,i,base[key])
        results[key]=pose;log[key]=report;a.update(old);b.update(new)
    save(work/'poses.json',results);save(out/'checks/last-fit.json',log)
    plate(out/'evidence/last-fit.png',a,b,['SE3','E3','W3','E7','W7','NE7','W1'])
if __name__=='__main__':main(*map(Path,sys.argv[1:5]))
