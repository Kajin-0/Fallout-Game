"""Check all shared edges and both halves of every complete exposure strip.

The route matrix centers on one planted foot. This companion check follows
the remaining 160 ms of the exit as well. Read the actual decoded silhouettes.
"""
from common import *
from pack import get,decode
from collections import defaultdict
import numpy as np

def summary(rows):
    names=rows[0]['max']
    result={}
    for key in names:
        values=sorted((r['max'][key]['value'],i) for i,r in enumerate(rows))
        largest=rows[values[-1][1]]
        def q(f):return values[math.ceil(len(values)*f)-1][0]
        result[key]=dict(p50=q(.50),p95=q(.95),peak=dict(**largest['max'][key],strip=largest['name'],height=largest['height']))
    return dict(n=len(rows),values=result)

def join(key):
    mode=key[0];inc,out,side=key[4:]
    if mode=='s':return 'i148'+inc+inc+'0',0
    if mode=='w':return 'e148'+inc+inc+side,0
    if mode=='r':return 'e148'+inc+inc+side,120
    return None

def finish(key):
    mode=key[0];inc,out,side=key[4:]
    if mode=='e':return 'i148'+out+out+'0',0
    if mode=='r':return 'w'+key[1:],60
    return 'w'+key[1:4]+out+out+str(1-int(side)),0

def sample(folder,suit,key,t):
    pic,m=get(folder,suit,key,t)
    mask=np.asarray(pic.getchannel('A'))>=128
    # Edge test uses a mask of the entire silhouette, both shoes included.
    joints={k:np.array(v,dtype=float) for k,v in m['joints'].items()}
    j=decode(folder/'atlases'/suit/key)[1]['frames'][t//10]
    return dict(joints=joints,mask=mask,yaw=j['yaw'],strip=key,ms=t)

def delta(a,b):
    return int(np.count_nonzero(a['mask']^b['mask']))/int(np.count_nonzero(a['mask']|b['mask']))

def series(folder,suit,key,info):
    times=info['ms']
    assert times==list(range(0,60 if key[0]=='r' else 320,10))
    frames=[sample(folder,suit,key,t) for t in times]
    end=finish(key)
    frames.append(sample(folder,suit,*end))
    rows=[];entry=join(key)
    first=frames[0]
    if entry:
        anchor=sample(folder,suit,*entry)
        jointGap,joint=max((math.dist(v,first['joints'][k]),k) for k,v in anchor['joints'].items())
        comparison=dict(other=entry[0]+'@'+str(entry[1]),jointPx=jointGap,joint=joint,maskLoss=delta(anchor,first))
    else:comparison=None
    angles=np.array([f['yaw'] for f in frames]);amount=(np.diff(angles)+180)%360-180
    direction=np.sign(amount[abs(amount)>1e-4])
    def extreme(arr,n):
        i=int(np.argmax(arr))
        return dict(value=float(arr[i]),frames=[f['strip']+'@'+str(f['ms']) for f in frames[i:i+n+1]],interval=[i*10,(i+n)*10])
    changing=np.array([delta(a,b) for a,b in zip(frames,frames[1:])])
    joints=['head','pelvis','wristL','wristR','ankleL','ankleR']
    for h in ([96,148,214] if key[0]=='e' else [int(key[1:4])]):
        out=dict(yawStepDegrees=extreme(np.abs(amount),1),silhouetteLoss=extreme(changing,1))
        for j in joints:
            x=np.array([q['joints'][j] for q in frames])*(h/202)
            out[j+'StepPx']=extreme(np.linalg.norm(np.diff(x,axis=0),axis=1),1)
            if j in ('head','pelvis'):
                out[j+'SecondDiffPx']=extreme(np.linalg.norm(np.diff(x,n=2,axis=0),axis=1),2)
        rec=dict(name=suit+'/'+key,height=h,max=out,entry=comparison,
                 signedYawChange=float(amount.sum()),yawReversal=bool(len(set(direction))>1))
        rows.append(rec)
    return rows

def run(folder,partial=None):
    m=read(folder/'atlases/manifest.json');index=m['strips'];start=time.perf_counter()
    rows=[];groups=defaultdict(list);joins=defaultdict(list)
    for name,info in index.items():
        suit,key=name.split('/')
        if key[0]=='i':continue
        results=series(folder,suit,key,info)
        rows+=results
        for item in results:
            groups[f"{item['height']}/{info['clip']['mode']}"].append(item)
            if item['entry']:joins[key[0]].append(dict(**item['entry'],name=item['name']))
    anchors={}
    for mode,items in joins.items():
        anchors[mode]=dict(n=len(items),maxJoint=max(items,key=lambda r:r['jointPx']),maxMaskLoss=max(items,key=lambda r:r['maskLoss']))
    nrev=sum(1 for r in rows if r['yawReversal'])
    report=dict(elapsedSec=time.perf_counter()-start,manifest=sha(folder/'atlases/manifest.json'),all=summary(rows),entry=anchors,
        byKind={k:summary(a) for k,a in groups.items()},unexpectedHeadingChanges=nrev,
        method='Every successive pair of real decoded plates at 10 ms including the edge to the next strip. Translation measured relative to the moving root at native actor size. Angles unwrap through 360 degrees. Silhouette loss is 1 minus alpha IoU with a threshold of 128 on the full source film. It records shape change as well as noise. Scatter is over per-strip maxima. Gather is reused at three sizes. The 60 ms pickup is compared to a 120 ms gather independently of actual click age. Common start and walk entry errors are in 202 px reference units. See the route matrix separately for continuous root motion and held exposures.')
    print('Rows',len(rows),'yaw reversals',nrev,flush=True)
    for k,v in anchors.items():print(k,v['n'],'joint',v['maxJoint']['jointPx'],'mask',v['maxMaskLoss']['maskLoss'],flush=True)
    for key in ('headStepPx','pelvisSecondDiffPx','silhouetteLoss'):
        print(key,report['all']['values'][key]['peak'],flush=True)
    dest=partial or folder/'checks'
    dest.mkdir(exist_ok=True,parents=True)
    save(dest/'continuity.json',report);save(dest/'continuity-rows.json',rows,None)
    if not partial:
        assert len(rows)==1116-12+24*2
        assert not nrev
        assert all(anchors[k]['maxJoint']['jointPx']<.001 for k in ('s','w'))
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else None)
