"""Playback samples where an authored step spans too much arm travel.
The original numeric and named keys remain addressable. The extra plates are
solved in 3D and selected by the presentation clock, independent of AP and hits.
"""
from motion22 import *
WIPE=[4,3,2,2,2,2,2,3,2,2]   # 24 intervals in 1.155 s
# Add only the intervals which cross a fast arc, a loaded handoff
# or a take-off. They subdivide the original time, including in reverse.
BRIDGES={
    'spear/Equip': [3,3,2,2,2,2,3,2,1],
    'spear/Thrust':[2,2,4,2,2,2,2,2],
    'spear/Near':  [2,2,4,2,2,2,2,2],
    'spear/Low':   [2,2,4,2,2,2,2,2],
    'spear/Throw': [2,2,2,3,1,3,2,3],
    'huntingRifle/Equip':[2,2,2,2,2],
    'huntingRifle/Idle':[2,2,1,1,1,1,1,1,1,1,2,1,2,2],
    'smg10/Equip':[2,2,2,2,2],
    'smg10/Raise':[1,2,2],
    'smg10/RaiseHigh':[1,2,2],
    'pistol/Equip':[2,2,2,2,2],
    'body/Back':[2,3,2,2,2,2,1,1,1],
    'body/Chest':[1,1,1,2,1,1,1,2,1,3]+[1]*8,
    'body/Chunk':[3,1,1,2]+[1]*8+[2,1,1,2,2]+[1]*4,
    'body/LadderIn':[2,2,2,1],
    'body/LadderOut':[1,2,2,2],
    'body/Forward':[2,2,3,3,2],
    'body/RiseChest':[1,2,1,1,2,3,2,1,1,1],
    'body/RiseBack':[2,2,1,1,1,1,1,2,2,2,2,1,1,1,1,1]}
def bridge(k):
    w,c=k.split('/')
    return w+'/Link'+c
FILL={bridge(k)for k in BRIDGES}
FILL.update(['body/Drive','body/Reach','body/Collect'])
def schedules():
    result={}
    def plan(name,steps,between,start=0,walk=None):
        sequence=[];i=0
        if walk is not None:sequence.append((name.split('/')[0]+'/Walk',walk))
        else:sequence.append((name,start))
        for j,m in enumerate(steps):
            for _ in range(1,m):
                sequence.append((between,i));i+=1
            sequence.append((name,j+start+(walk is None)))
        result[name]=sequence
    plan('pistol/Idle',WIPE,'pistol/Sweep')
    # The actual shot and recoil hold their full duration.
    plan('pistol/High',[2,2,3,1,1,2,2,2],'pistol/ArcHigh')
    plan('pistol/Low',[2,3,1,1,2,2],'pistol/ArcLow')
    for j in range(8):plan(f'huntingRifle/Stop{j}',[2]*4,f'huntingRifle/Catch{j}',walk=j)
    for high in ('','High'):
        plan('huntingRifle/Raise'+high,[2,2,2,2],'huntingRifle/Lift'+high)
    for k,steps in BRIDGES.items():plan(k,steps,bridge(k))
    return result
PLANS=schedules()
EXTRAS={key for clip,seq in PLANS.items()for key,i in seq if key!=clip and not key.endswith('/Walk')}|FILL
def origin(x):
    # Attach effects to the originating normal key, even inside a
    # subdivided terminal step. The wound must never precede contact.
    if not x.clip.startswith('Link'):return x.clip,x.i
    k=x.k.replace('/Link','/')
    seq=PLANS[k]
    i=seq.index((x.k,x.i))
    while seq[i][0]!=k:i-=1
    return k.split('/')[1],seq[i][1]
def plain(b):
    return {k:v for k,v in b.items() if k not in EXTRAS and not k.endswith('/Stride')}
def take(b,name):
    return [b[k][i]for k,i in PLANS[name]]
def plan_names():
    return {clip:[f'{k}:{i}' for k,i in seq]for clip,seq in PLANS.items()}
def add(q,b,extra=False):
    from curves22 import interp
    for clip,seq in PLANS.items():
        if (clip in BRIDGES)!=extra:continue
        lo=0
        for hi,(k,i) in enumerate(seq[1:],1):
            if k in EXTRAS:continue
            a,j=seq[lo]
            for pos in range(lo+1,hi):
                kz,iz=seq[pos]
                target=b.setdefault(kz,[])
                assert len(target)==iz
                x=interp(q,b[a][j],b[k][i],(pos-lo)/(hi-lo))
                x.k=kz;x.i=iz
                target.append(x)
            lo=hi
    if extra:
        # Strike at frame 4 has the same impact clock in every wardrobe.
        # The armoured numeric files omit the first and last held frames.
        src=b['classic/punch']
        out=b['body/Drive']=[]
        for origin,den in [(2,2),(3,3),(4,2)]:
            start=origin-(len(src)==8)
            for j in range(1,den):
                x=interp(q,src[start],src[start+1],j/den)
                x.k='body/Drive';x.i=len(out)
                out.append(x)
        out=b['body/Reach']=[]
        src=b['classic/interact']
        gather=b['body/Collect']=[]
        for start in range(8):
            x=interp(q,src[start],src[start+1],.5)
            x.k='body/Collect';x.i=len(gather)
            gather.append(x)
        for start in (9,10,16,17):
            x=interp(q,src[start],src[start+1],.5)
            x.k='body/Reach';x.i=len(out)
            out.append(x)
    return b
def displayed(b):
    from joints22 import clips
    from feet22 import cycle
    if 'pistol/Sweep' not in b:
        yield from clips(b)
        return
    for k,seq in clips(plain(b)):
        if k=='classic/interact/pickup' and 'body/Collect' in b:
            yield k,[x for pair in zip(seq,b['body/Collect'])for x in pair]+seq[-1:]
        elif k=='classic/interact/use' and 'body/Reach' in b:
            new=[]
            for i,x in enumerate(seq):
                new.append(x)
                if i in (0,1,7,8):new.append(b['body/Reach'][(0,1,7,8).index(i)])
            yield k,new
        elif k=='classic/punch' and 'body/Drive' in b:
            new=[]
            for i,x in enumerate(seq):
                new.append(x)
                for pos in {2:[0],3:[1,2],4:[3]}.get(i+(len(seq)==8),[]):
                    new.append(b['body/Drive'][pos])
            yield k,new
        elif k in PLANS and all(sub in b for sub,i in PLANS[k]):
            new=take(b,k)
            yield k,new+([seq[-1]] if '/Stop' in k else [])
        elif k.endswith('/Walk') or k=='classic/shift/loop':
            w='free' if k.startswith('classic/') else k.split('/')[0]
            phase=cycle(b,w)
            yield k,phase+phase[:1]
        else:yield k,seq
