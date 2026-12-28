"""Paired physical checks on the actual posed meshes. Units mm except ratios and angles.
Do not classify an open shell's nearest normal as proof of penetration. Supplement
the independent edge/triangle tests with signed samples inside closed components.
"""
from library22 import *
from render22 import Geometry
from contact22 import solid
from probe22 import Surface,zones,shape_scores,real,data,lib
from feet22 import sole_ids,tread,cycle,travel,pivot
from curves22 import summaries
from joints22 import stats
from multiprocessing import get_context
import gzip,time
import weapons22

def station(q,b,old):
    report={}
    for w in ['free','pistol','huntingRifle','smg10','spear']:
        # Incremental travel from the registered loaded material patch,
        # independently for each side. Also record lateral drift, which the
        # scalar odometer cannot correct on a change in the route heading.
        if old:take=(b['classic/shift'][1:] if w=='free' else b[w+'/Walk'])
        else:take=cycle(b,w)
        shoes=tuple(np.stack([plants[x.label][i]for x in take])for i in (0,1))
        m,t=tread(shoes)
        horizontal=.94*127.5 if q.name!='T51b' else 123.
        if old:
            # The legacy free walk or armed clock advances by 2 hexes
            # per cycle at the standard scale (148). This is the unshifted
            # sampling error before 2D stance corrections in the renderer.
            expect=np.repeat(2*84/len(take)*232.5/(148*horizontal),len(take))
        else:expect=np.diff(read(stage(q.name)/'cadence.json')[w])
        floor=np.minimum(*(s[:,:,2].min(1)for s in shoes))
        dp=1000*(m[:,1:3]-np.stack([np.zeros(len(m)),expect],1))
        # Track one *fixed* vertex per side across its support segment
        # separately from the tracked rolling contact. The two are different.
        report[w]=dict(n=len(t),order=''.join(t),advanceMm=(1000*m[:,2]).round(4).tolist(),
            floorMm=(1000*floor).round(3).tolist(),lengthMm=round(float(1000*m[:,2].sum()),4),
            supportErrorMm=stats(mag(dp),[x.label for x in take]),
            foreAftErrorMm=stats(abs(dp[:,1]),[x.label for x in take]),
            sideStepMm=stats(abs(dp[:,0]),[x.label for x in take]))
        seq=b[w+'/Run']
        for j,side in [(14,1),(18,-1)]:
            i=0 if side==1 else 1
            # Seven half-intervals, -1 to 2 inclusive in the source.
            t=np.arange(-2,5)
            stride=[seq[(r+10*i)%20]for r in t]
            m=np.stack([x.p[j]+x.d[j]@pivot(q,side) for x in stride])
            shoe=np.stack([plants[x.label][i]for x in stride])
            mat=np.argmin(mag(shoe[2]-m[2]))
            dx=np.stack([t*0,t*travel(q)/2,t*0],1)
            err=(m+dx-(m+dx)[2])*1e3
            part=shoe[:,mat]+dx
            key='runPad'+'RL'[i]
            report[w][key]=dict(
                materialId=int(sole_ids(q)[i][mat]),
                floorMm=(shoe[:,:,2].min(1)*1000).round(3).tolist(),
                keys=[x.i for x in stride],mm=err.round(3).tolist(),
                maxMm=round(float(mag(err[:,:2]).max()),3),
                rollMm=(1000*(part-part[2])).round(3).tolist(),
                materialMaxMm=float(mag(1000*(part-part[2])[:,:2]).max()))
    return report

def grip(x):
    q=x.apply(tool)
    n=q.name
    w,p,D=q.prop
    item=solid(w,n if prior else '')
    rows=[]
    # A trigger hand, a support hand or a single hook can be the only
    # loaded hand during transfer. Test both and record the actual sides.
    for j in (5,9):
        v,f,c,g=hands.posed(q,j)
        v=(v-p)@D
        typ=x.kinds[int(j==9)]
        key=(w,j,typ,sha(np.rint(v*1.e7).astype('i4')))
        if key not in known:
            points=np.concatenate([v,v[f].mean(1)])
            digit=np.r_[g,g[f[:,0]]]
            signed=1000*item.measure(points)[:,0]
            absolute=abs(signed)
            # Absolute sampled gap is conservative in the presence of cuts.
            contacts=np.array([absolute[digit==k].min()for k in range(6)])
            known[key]=(signed.min(),contacts)
        low,contacts=known[key]
        count=int((contacts<2.).sum())
        rows.append(dict(kind=typ,depthMm=round(float(max(0,-low)),4),
                     partsMm=contacts.round(4).tolist(),within2mm=count))
    a,b=rows
    d=min(min(y['partsMm'])for y in rows)
    tip='tip' if w=='spear' else 'muzzle'
    front=item.v[item.v[:,1]>=item.v[:,1].max()-1.e-7]
    center=np.median(front,0)
    target=np.array(q.notes[tip])
    axis=p+D@center
    # Physical reference plane vs marker. Persist 6 reprojections at
    # a fixed reference scale, including the oblique spin of a carried gun.
    from camera5 import basis
    projected=basis(x.elev)[1]@(axis-target)
    tag=x.label
    entry=dict(gapMm=d,penetrationMm=max(y['depthMm']for y in rows),touchParts=sum(y['within2mm']for y in rows),
               muzzleMm=float(mag(axis-target)*1000),muzzlePx=float(mag(projected).max()*127.5),
               indexMm=a['partsMm'][1],right=a,left=b)
    # The inspection deliberately releases the right hand. A generic
    # nearest-pair test alone would miss a floating support at that time.
    if w=='huntingRifle' and x.clip in ('Idle','LinkIdle','Raise','RaiseHigh','Lift','LiftHigh','Fire','FireHigh'):
        entry['foreEndMm']=min(b['partsMm'])
        if not prior:assert entry['foreEndMm']<1.,(q.name,x.label,b)
    if not prior:assert d<1.,(q.name,x.label,a,b)
    if x.weapon=='spear':entry['shaftMm']=float(1000*mag(((x.socket(n,5)-p)@D)[[0,2]]))
    return tag,entry

def inspect(x):
    q=actorGeo.q
    actorGeo.pose(x)
    v=actorGeo.complete
    a=actorGeo.body
    hand=actorGeo.hand
    vals={}
    p=x.p;d=x.d
    ik=np.arange(1,20)
    spans=q.home[ik]-q.home[PARENT[ik]]
    actual=p[ik]-p[PARENT[ik]]
    df=mag(np.einsum('ijk,ik->ij',d[PARENT[ik]],spans)-actual)
    vals['pivotDriftMm']=float(df.max()*1000)
    vals['spanDriftMm']=float(abs(mag(spans)-mag(actual)).max()*1000)
    vals['minimumZ']=float(min(a[:,2].min(),hand[:,2].min())*1000)
    vals['bodyZ']=float(a[:,2].min()*1000)
    vals['palmZ']=float(hand[:,2].min()*1000)
    if actorGeo.item is not None and x.prop is not None:
        vals['weaponZ']=float(actorGeo.item[0][:,2].min()*1000)
        vals['minimumZ']=min(vals['minimumZ'],vals['weaponZ'])
    vals['belowMm']=max(0.,-vals['minimumZ'])
    if len(groups):
        # Same membership for the historical reconstruction and R22. Fit
        # an independent proper rotation to each rigid plate group.
        peak=0.;avg=0.
        for j,ids,centered in groups:
            Z=v[ids]-v[ids].mean(0)
            L,s,V=np.linalg.svd(centered.T@Z)
            mat=L@V
            if np.linalg.det(mat)<0:
                L[:,2]*=-1;mat=L@V
            err=mag(Z-centered@mat)
            peak=max(peak,float(1000*err.max()))
            avg=max(avg,float(1000*np.mean(err**2)**.5))
        vals['plateDriftMm']=peak;vals['plateRmsMm']=avg
    vals.update(rings.check(q,x,v))
    vals['bands']=sections.sample(v)
    keep=x.clip in ('Walk','Stride','Run') or x.k=='classic/shift'
    shoes=tuple(v[j].copy()for j in footwear) if keep else ()
    return x.label,vals,shoes

def evaluate(n,old=False,workers=3):
    global prior,tool,actorGeo,known,groups,footwear,plants,sections,rings
    prior=old;known={};plants={}
    q,b=load(n)
    from segments22 import Sections,FittedRings
    # A lowered belt changes the rest surface. Keep the original anatomical
    # section IDs and rest volumes on both sides of that comparison.
    source=actor(n) if hasattr(q,'prebelt') else q
    sections=Sections(source)
    rings=FittedRings(source)
    membership=getattr(q,'fixed',np.zeros(len(q.v),bool))
    group=q.w.argmax(1)
    if hasattr(q,'buckle'):
        # The clasp rides a rigid interpolated frame of its own, even
        # when the larger of its two weights belongs to the upper trunk.
        if (membership&q.buckle).any():
            assert not np.any((group==0)&membership&~q.buckle)
            group[q.buckle]=0
    if old:q=actor(n);b=unique(original(q))
    tool=q
    groups=[]
    for j in np.unique(group[membership]):
        ids=np.flatnonzero(membership&(group==j))
        if len(ids)>=3:groups.append((j,ids,q.v[ids].astype(float)-q.v[ids].astype(float).mean(0)))
    footwear=sole_ids(q)
    actorGeo=Geometry(q,old)
    tag=n+('-parent'if old else '-candidate')
    out=Q/'logs'/('survey-'+tag+'.json')
    t=time.time()
    rows={};reach={}
    poses=ordered(b)
    with get_context('fork').Pool(workers) as pool:
        for j,(k,v,s)in enumerate(pool.imap(inspect,poses,chunksize=10)):
            if s:plants[k]=s
            rows[k]=v
            if j%175==174:print(tag,j+1,round(time.time()-t,1),flush=True)
    stance=station(q,b,old)
    print(tag,'grip',round(time.time()-t,1),flush=True)
    with get_context('fork').Pool(workers) as pool:
        for j,(k,v)in enumerate(pool.imap(grip,[x for x in poses if x.prop is not None],chunksize=25)):
            reach[k]=v
            if j%150==149:print(tag,'contacts',j+1,round(time.time()-t,1),flush=True)
    scalar=lambda cell:{k:v for k,v in cell.items() if isinstance(v,(int,float))}
    grips={w:summaries({k:scalar(v)for k,v in reach.items()if k.startswith(w+'/')})for w in weapons22.EXPECTED}
    closed={band:summaries({k:dict(zip(('volume','end1','end2','length'),v['bands'][band])) for k,v in rows.items()}) for band in sections.collection}
    info=dict(body=summaries({k:scalar(v)for k,v in rows.items()}),material=sections.meta,rings=rings.meta,closed=closed,gear={NAMES[j]:len(ids) for j,ids,v in groups},stance=stance,weapons=grips,
              shells={w:solid(w,n if old else '').stats for w in weapons22.EXPECTED},seconds=round(time.time()-t,2))
    save(out,info)
    with gzip.open(str(out)+'.gz','wt')as f:json.dump(dict(rows=rows,grip=reach),f,separators=(',',':'),allow_nan=False)
    print(tag,len(rows),'grips',len(reach),info['seconds'],flush=True)
    return info
if __name__=='__main__':
    for n in sys.argv[1:]:
        for old in [True,False]:evaluate(n,old,int(os.environ.get("WORKERS",3)))
