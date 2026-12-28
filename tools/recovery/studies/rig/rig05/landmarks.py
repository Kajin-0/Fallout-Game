"""Raw standing scores and signed contour bands for both looks. Profile
depths include foreground surfaces. All sizes are in image units unless
explicitly labeled as bind-space dimensions."""
from lens import *
import standing
checks=read(R/'data/checks.json')
def rounded(v):return round(float(v),4)
def distribution(data):
 a=np.array(list(data))
 return dict(n=len(a),mean=rounded(np.mean(a)),median=rounded(np.median(a)),p90=rounded(np.percentile(a,90)),peak=rounded(np.max(a))) if len(a) else {'n':0}
def percent(a,b):return rounded(100.*a/max(1,b))
def iou(a,b):return percent(np.sum(a&b),np.sum(a|b))
def edgemetrics(a,b,rows):
 # Symmetric distances on the complete edge including every open gap. Only
 # select origin samples within the requested region. Never cut a false edge.
 def outer(a):return a^nd.binary_erosion(a)
 x=outer(a);y=outer(b)
 X=nd.distance_transform_edt(~x);Y=nd.distance_transform_edt(~y)
 d=Y[x&rows];e=X[y&rows]
 u=int(np.sum(rows&a&~b));v=int(np.sum(rows&b&~a))
 return dict(iou=iou(a&rows,b&rows),excess=v,missing=u,signedArea=v-u,
     outwardMean=rounded(np.mean(e*np.where(a[y&rows],-1,1))) if len(e) else None,
     edgePx=distribution(np.r_[d,e]))
def bands(a,b,d,name,res):
 h=res['height'];t=np.where(a)[0].min()
 Y,X=np.mgrid[:a.shape[0],:a.shape[1]]
 out={'all':edgemetrics(a,b,Y>=0)}
 w=checks[name]['boxes'].get(d)
 if w:
    hold=np.zeros_like(a)
    for l,top,r,bot in w:hold[top:bot,l:r]=True
    out['reserved']=edgemetrics(a,b,hold)
 for label,lo,hi in [('crown',0,.135),('shoulder',.135,.278),('elbow and ribs',.278,.429),('hip and cuff',.429,.61),('thigh and knee',.61,.762),('shin',.762,.89),('sole',.89,1.1)]:
    rows=(Y-t>=lo*h if lo else Y>=0)&(Y-t<hi*h)
    out[label]=edgemetrics(a,b,rows)
 if d not in ['E','W']:
    # Inset rectangles alone can hide the gap. Count the air between the
    # outer bounds on each reference row, including rows where it closes.
    inside=np.logical_and(np.maximum.accumulate(a,axis=1),np.maximum.accumulate(a[:,::-1],axis=1)[:,::-1])
    for key,minY,maxY in [('armGaps',.32,.538),('innerLegs',.52,.882)]:
        reg=inside&(Y>=t+h*minY)&(Y<=t+h*maxY)
        out[key]=dict(source=int((~a&reg).sum()),model=int((~b&reg).sum()),covered=int((~a&b&reg).sum()),opened=int((a&~b&reg).sum()))
 return out
def rowbounds(a,t,h,u,v):
 lo=max(0,t+round(h*u));hi=t+round(h*v)
 row=a[lo:hi]
 valid=row.any(1)
 return np.column_stack([row.argmax(1),row.shape[1]-row[:,::-1].argmax(1)])[valid]
def dimensions(a,d,marks,look):
 y,x=np.where(a);t=int(y.min());h=int(y.max()+1-t)
 def span(u,v,split=False):
    ab=rowbounds(a,t,h,u,v)
    if not split or d in ['E','W']:return int(max(ab[:,1]-ab[:,0]))
    reg=a.copy();reg[:,160:]=False
    if d in ['NE','SW']:reg=a.copy();reg[:,:160]=False
    ab=rowbounds(reg,t,h,u,v)
    return int(np.median(ab[:,1]-ab[:,0]))
 def length(A,B):return rounded(math.dist(marks[A],marks[B]))
 def landmarks():
    for n,k,l in [('cuffToTip','wrist','tip'),('elbowToWrist','elbow','wrist'),
         ('upperArm','sleeve','elbow'),('shoulderToWrist','sleeve','wrist'),
         ('kneeToAnkle','knee','ankle'),('kneeToHem','knee','hem'),('shoulderEdgeToElbow','lip','elbow')]:
        if k in marks and l in marks:yield n,length(k,l)
 dims=dict(height=h,upperSpan=span(.20,.28),headSpan=span(.031,.102),shinSpan=span(.769,.824,True),
    beltFromCrown=marks['belt'][1]-t,elbowFromCrown=marks['elbow'][1]-t,wristFromCrown=marks['wrist'][1]-t,kneeFromCrown=marks['knee'][1]-t,heelToKnee=marks['heel'][1]-marks['knee'][1],
    **dict(landmarks()))
 if d in ['E','W']:
    dims.update(chestProfile=span(.304,.35),waistProfile=span(.391,.421),headProfile=span(.036,.135))
 if look=='suit':
    for n in ['shoulder','waist']:dims[n]=marks[n][1]-marks[n][0]
 elif d not in ['E','W']:
    # Midline run at belt level. Do not include the arm when separated.
    vals=[]
    for i in range(-4,5):
        col=a[marks['belt'][1]+i]
        mid=160
        if col[mid]:vals.append(int(np.argmin(col[mid:])+np.argmin(col[:mid][::-1])))
    if vals:dims['waistRun']=int(np.median(vals))
 if d not in ['E','W']:
    # Rise of upper envelope across a 10%-height horizontal run, sampling
    # from ~half span to just inside the outside edge on the near side.
    left=d in ['NW','SE']
    ls=rowbounds(a,t,h,.15,.26)
    edge=int(ls[:,0].min()+5 if left else ls[:,1].max()-6)
    xs=[edge,edge+(1 if left else -1)*round(.094*h)]
    def top(x):
        band=a[:,x-2:x+3]
        return int(np.median(np.argmax(band,axis=0)))
    dims['shoulderFall']=top(xs[0])-top(xs[1])
 return dims


def run(root,dest):
 root=Path(root);dest=Path(dest);q=dest/'measurements';q.mkdir(exist_ok=True,parents=True)
 measures={};legacy=q/'archived'
 for label,folder,path in [('Rig04',F/'data/standing/new',F/'data/standing/new-points.json'),('Rig05',q/'native/suit',R/'data/standing/suit05.json')]:
    standing.compare(label,folder,read(path),legacy)
    for d in dirs:
        assert np.array_equal(np.array(Image.open(legacy/(d+'-reference.png'))).astype(bool),np.array(Image.open(R/'data/registered'/('legacy-'+d+'.png'))).astype(bool))
 for name in ('human','suit','prior'):
    a=name!='human';lookup='suit' if a else name
    g=config['turnaround' if a else 'human'];model=Look(root,lookup)
    old=arm if a else obs;annotations=read(F/'data/standing/new-points.json' if name=='prior' else R/('data/standing/'+name+'05.json'))
    b=model.bones
    solved=b.solve(read(root/(lookup+'.json')))
    base=F/'data/standing/new' if name=='prior' else q/'native'/name
    results={};scores={};test=[];low=[];allpoints=[];precise=[];fractions=[];size_errors=[]
    for d in dirs:
        A,_=mask(d,lookup)
        m=Image.open(base/(d+'.png')).convert('RGBA')
        assert m.size==(320,368)
        B=np.array(m.getchannel('A'))>=128
        shift=np.subtract(g['floor'],g['origins'][d])
        ref0=old['art'][d];pred0=annotations[d];pts={};local=[]
        def translate(p):
            return {k:(v+shift).tolist() for k,v in p.items() if k not in ('waist','helmetEnd','shoulder')}
        ref=translate(ref0);pred=translate(pred0)
        dims=dimensions(A,d,ref|{k:ref0[k] for k in ('shoulder','waist') if k in ref0},lookup)
        rend=dimensions(B,d,pred|{k:pred0[k] for k in ('shoulder','waist') if k in pred0},lookup)
        for key in ref:
            err=np.subtract(pred[key],ref[key])
            conf=key not in old['secondaryAll']+old['secondaryByView'][d]
            unseen=key in checks[lookup]['marks']
            dist=rounded(np.linalg.norm(err));pc=percent(dist,dims['height'])
            pts[key]=dict(source=ref[key],render=pred[key],signed=err.tolist(),distance=dist,percent=pc,reliable=conf,reserved=unseen)
            if conf:precise.append(dist);fractions.append(pc);local.append(pc)
            if unseen:test.append(pc)
            if not conf:low.append(pc)
            allpoints.append(pc)
        regions=bands(A,B,d,lookup,dims)
        cam=matrix(d,g)
        def project(p):return (cam[:2,:3]@p+cam[:2,3]).round(3).tolist()
        pivots={k:project(p) for k,p in solved[3].items()} if name!='prior' else {}
        inferred={}
        if name=='human':
            side='R' if d in dirs[:3] else 'L'
            for key,mark in obs['paired'][d].items():
                if key!='ear':inferred[key]=np.subtract(pivots[key+side],mark[:2]+shift).round(2).tolist()
        changes={key:rounded((rend[key]-v)*100/dims['height']) for key,v in dims.items() if key in rend}
        size_errors.extend([[d,k,v] for k,v in changes.items() if abs(v)>=2])
        signed=lambda img:np.where(img)[0]
        results[d]=dict(points=pts,regions=regions,target=dims,measured=rend,segmentErrorPercentHeight=changes,
            crownDelta=int(signed(B).min()-signed(A).min()),soleDelta=int(signed(B).max()-signed(A).max()),
            pivots=pivots,approximateJointDelta=inferred,medianReliablePercent=rounded(np.median(local)))
    summary=dict(gapSensitivePercent=rounded(np.mean([v['regions']['all']['iou'] for v in results.values()])),
        primaryPx=distribution(precise),primaryPercent=distribution(fractions),secondaryPercent=distribution(low),
        reservedPercent=distribution(test),allPercent=distribution(allpoints),
        reservedRegionIoU={d:v['regions']['reserved']['iou'] for d,v in results.items() if 'reserved' in v['regions']},
        dimensionExceptions=sorted(size_errors,key=lambda e:-abs(e[-1])))
    if a:
        prior=read(legacy/('Rig04.json' if name=='prior' else 'Rig05.json'))
        summary['archivedPercent']=prior['meanMaskIoU']
        assert abs(summary['primaryPercent']['median']-prior['medianReliablePct'])<.002
    measures[name]=dict(summary=summary,views=results)
    print(name,summary['gapSensitivePercent'],summary['primaryPercent'],summary['reservedPercent'],'exceptions',len(size_errors))
 measures['method']={'landmarks':'Manually read on clay, translated to registered pixels. Degrees of confidence and withheld labels set in vault.json, standing/observations.json and checks.json before fitting. Differences from render minus drawing. Foreground includes overlapping arms in profile. Inferred anatomical joints are secondary only.',
    'bands':'Symmetric distances on all pixel boundary centers. Signed positive outside, excess and missing counted separately. Depth and girth by profile or diagonal span. Shoulder fall measures descent across 9.4% of image height at the near side. Width uses the widest row of a fixed band, near shin uses its median. Human waistRun follows contiguous material at the belt and can include a touching sleeve. Negative space counts only within the source outer bounds. Reserved points and pixel windows are two related checks on the same six views.',
    'units':'All points in the registered 320 x 368 pixel grid. Segment discrepancies normalized by the same source height for both readings. Archived scores use the original ratio and closing convention.'}
 save(q/'standing.json',measures)
if __name__=='__main__':run(*sys.argv[1:3])
