"""Read the immutable walk registrations. Visibility and test cells are
selected once at the source. All cameras act after the pose solver."""
from lens import *
import evidence as test
from support import *
from gait import cycle
from functools import lru_cache
vaultWalk=read(R/'data/walk.json')
exclude=read(R/'data/checks.json')['walk']
def who(h):return 'human' if h else 'suit'
@lru_cache(None)
def target(h,k):
 if h:return np.asarray(Image.open(R/'data/registered/walk'/(k+'.png'))).astype(bool)
 return test.mask(test.ref(k)[0])
def points(h,k):
 if h:return vaultWalk['points'][k]
 return test.ref(k)[1]
def spec(h):return vaultWalk if h else config['walk']
def viewmat(h,d):
 return matrix(d,vaultWalk) if h else test.CAMS[dirs.index(d)]
def annot(h,bones,sol):
 # These exterior proxies are independent of the surface-point measurements
 # of the six neutral renders. Keep the legacy guide conventions for armor.
 M,p,f,joints,ds=sol
 if not h:return f
 def pt(b,v):return p[b]+M[bones.index[b],:,:3]@v
 a={'belt':pt('pelvis',[0,0,.116])}
 for s,j in SIDES:
    for tag in ('shoulder','elbow','wrist','knee','ankle'):a[tag+s]=joints[tag+s]
    a['ear'+s]=pt('head',[j*.089,-.005,.117])
    a['heel'+s]=pt('foot.'+s,[.003*j,-.075,-.071])
    a['toe'+s]=pt('toe.'+s,[-.011*j,.092,-.007])
 return a
def marks(h,k):
 if h:return list(points(h,k))
 return test.old['common'][k]
def distance(a,b,p):
 v=b-a;r=(p-a)@v/(v@v)
 return np.linalg.norm(p-a-min(max(0.,r),1.)*v)
def safety(h,c,sol):
 m,p,f,j,diag=sol
 values=[max(0.,abs(c['twist']-c['hips'])-42.)*9]
 for s,t in SIDES:
    wrist,hand=f['wrist'+s],f['glove'+s]
    el,hip,knee=j['elbow'+s],j['hip'+s],j['knee'+s]
    low=hip+.23*(knee-hip)
    # Capsule guards for thigh, belt, hand, wrist and elbow.
    values.extend([diag['reach'+s]*30000.,max(0.,.05-abs(knee[0]))*2900.])
    for pos,d,side in [(wrist,.161 if h else .218,.242 if h else .281),
          (.46*wrist+.54*hand,.163 if h else .219,.237 if h else .265),
          (hand,.152 if h else .205,.224 if h else .241)]:
        values.extend([max(0.,d-distance(hip,knee,pos))*5550.,max(0.,side-t*pos[0])*2180.])
    values.extend([max(0.,(.16 if h else .219)-distance(el,wrist,hip))*3620.,
          max(0.,abs(c['knee'+s]+t*c['toe'+s])-(19 if h else 24))*5.,
          max(0.,abs(c['shell'+s]+c['shrug'+s])-7.)*7.,
          max(0.,abs(c['reach'+s])-6.)*6.])
 def both(n):return np.array([p[n+'.'+s] for s,t in SIDES])
 for u,v,s in [('thigh','shin',.185 if h else .26),('shin','foot',.158 if h else .278)]:
    L=np.linspace(both(u),both(v),6)
    if u=='thigh':L=L[2:]
    values.append(4800.*max(0.,s-np.linalg.norm(L[:,0,None]-L[:,1],axis=-1).min()))
 for A,B,r in [('toe','toe',.246),('heel','heel',.228),('heel','toe',.245),('toe','heel',.245)]:
    values.append(max(0.,(.144 if h else r)-np.linalg.norm(f[A+'R']-f[B+'L']))*4850.)
 return np.array(values)
def project(h,d,p):
 M=viewmat(h,d)
 return {k:M[:2,:3]@v+M[:2,3] for k,v in p.items()}
def visible_names(h,i):
 order=[]
 for d in dirs:
    k=d+str(i+1)
    if k in exclude[who(h)]:continue
    order.append((k,d,marks(h,k),points(h,k),viewmat(h,d)))
 return order
def preflight(root,recipe,dest,with_test=True):
    dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
    report={}
    for h in (True,False):
        model=Look(root,who(h),spec(h));b=model.bones
        gw=202;gh=367 if h else 270
        plate=Image.new('RGB',(gw*8,gh*6))
        raw={};safety_values=[];allpts=[]
        for i,c in enumerate(cycle(recipe,h)):
            sol=b.solve(c);assert max(sol[-1].values())<1.e-6
            safety_values.append(float(max(safety(h,c,sol))))
            x=annot(h,b,sol)
            for ix,d in enumerate(dirs):
                k=d+str(i+1)
                if not with_test and k in exclude[who(h)]:continue
                M=viewmat(h,d)
                t,uv,z=model.F(model.v,model.f,camera_x(M,sol[0]))
                a=target(h,k);y=t>=0
                estimates=project(h,d,x)
                err={n:float(np.linalg.norm(estimates[n]-points(h,k)[n][:2])) for n in marks(h,k)}
                allpts.extend(err.values())
                raw[k]=dict(iou=test.iou(a,y),errors=err)
                im=np.zeros((*a.shape,3),np.uint8);im[:]=(35,39,42);im[a]=[235,161,75];im[y]=[68,171,219];im[a&y]=[126,133,137]
                p=Image.fromarray(im).crop((160-gw//2,0,160+gw//2,gh))
                ImageDraw.Draw(p).text((4,4),k+'    %.1f'%(raw[k]['iou']*100),font=font(16),fill='#f3c28a' if k in exclude[who(h)] else '#f4ede5')
                plate.paste(p,(gw*i,gh*ix))
        plate.save(dest/(who(h)+'.png'))
        vals={k:q['iou'] for k,q in raw.items()};worst=sorted(vals,key=vals.get)[:6]
        stats={'mean':round(100*np.mean(list(vals.values())),4),'low':{k:round(vals[k]*100,3) for k in worst},
         'surface':round(np.mean(allpts),4),'maxGuard':np.round(safety_values,2).tolist()}
        print(who(h),stats,flush=True);report[who(h)]=dict(stats=stats,keys=raw)
    save(dest/'screen.json',report)
if __name__=='__main__':preflight(Path(sys.argv[1]),read(sys.argv[2]),Path(sys.argv[3]),False)
