"""Reopen evidence, inspect directional overlap with native vertex IDs,
and separate visible surface readings from joint motion."""
from score04 import *
from kinematics import *
from motion import STEP
C=R/'review/checks'

def registered(k):
    # Full opaque original drawing, including the supplied shadow and
    # compressed background. No new outline and no transparency.
    d,i=k[:-1],int(k[-1])-1
    x=round(52.875+105.4*i)-52;y=round(147.5*BEARINGS.index(d))
    return Image.open(B/'references/actors/walk-detail.webp').convert('RGB').crop((x,y,x+104,y+148))
def diff(u,v):
    a=np.array(u,dtype=int);b=np.array(v,dtype=int)
    return dict(differentPixels=int(np.any(a!=b,axis=2).sum()),maskChanges=int(np.count_nonzero(mask(u)^mask(v))),
       maxAlphaDifference=int(np.abs(a[:,:,3]-b[:,:,3]).max()),meanAbsDelta=float(abs(a-b).mean()))
def union(a,b):
    return np.array(a)|np.array(b)
def overview_mesh(work):
    w=work/'fixed';obj=read(w/'objects.json')
    z=np.load(w/'armor.npz');V,F=z['verts'],z['faces']
    ranges=np.empty(len(V),int);parts=[]
    for i,(name,l,r,bone,tag) in enumerate(obj):
        part=name.split(' | ')[0]
        if part.startswith(('Hindfoot','Toe')):part='Boot.'+part[-1]
        parts.append(part);ranges[l:r]=i
    faceIDs=ranges[F[:,0]]
    labels=np.asarray(parts)[faceIDs]
    front=Front(w/'surface.so',640,544)
    def inspect(M,d,groups):
        mat=2*CAMS[BEARINGS.index(d),:,:3]@M
        mat[:,:2,3]+=2*CAMS[BEARINGS.index(d),:2,3]
        ids=front(V,F,mat)[0].copy();pixels=(ids>=0);rows={}
        category=labels[ids]
        for group in groups:
            selected=np.ascontiguousarray(F[labels==group])
            assert len(selected)>0,group
            allpx=front(V,selected,mat)[0]>=0
            visible=pixels&(category==group)
            blocked=allpx&~visible&pixels
            names,occ=np.unique(category[blocked],return_counts=True)
            rows[group]=dict(coverage2x=int(allpx.sum()),visible2x=int(visible.sum()),
              fractionVisible=round(float(visible.sum()/allpx.sum()),5),
              blockedBy=dict(sorted(((str(n),int(k)) for n,k in zip(names,occ)),key=lambda t:-t[1])))
        return rows
    return inspect
def phase(a):
    return np.degrees(np.arctan2(a[1,0],a[0,0]))
def motionpath(work,out):
    cell=read(out/'correspondence.json');marks=read(out/'score.json')
    u=np.load(work/'verify/B.npz');names=list(read(R/'data/bind.json')['rest'])
    M=u['M'];heads=u['head'];rotation={}
    for frame,(m,p) in enumerate(zip(M[::16],heads[::16])):
        rotation[frame]=dict(timeMs=frame*40,heading={b:round(float(phase(m[names.index(b)])),4) for b in ('pelvis','torso','head')},
          center={b:p[names.index(b)].round(6).tolist() for b in ('pelvis','head','hand.R','hand.L','shin.R','shin.L')})
    rows={}
    for k,d,i in allposes():
        j=d+str((i+1)%8+1)
        record={}
        for n in ['crown','pelvis','wristR','wristL','kneeR','kneeL','shoulderR','shoulderL','heelR','toeL']:
            if n not in cell[k]['annotations'] or n not in cell[j]['annotations']:continue
            def delta(u,v):return np.subtract(v[n][:2],u[n][:2]).round(4).tolist()
            record[n]=dict(reference=delta(cell[k]['annotations'],cell[j]['annotations']),rig03=delta(old['points'][k],old['points'][j]),rig04=delta(cell[k]['marks'],cell[j]['marks']))
        rows[k+'-'+j]=record
    check=overview_mesh(work);cover={}
    for k in ['SE3','NE1','NE7','E3','W3','SE6','SE7','SE8','SE1']:
        i=int(k[-1]);d=k[:-1]
        cover[k]=check(M[(i-1)*32],d,['Boot.L','Boot.R','Greave.R','Greave.L','Gauntlet.R','Gauntlet.L'])
    print('SE3 rear tread and entire boot',cover['SE3']['Boot.L'])
    print('SE6→7',rows['SE6-SE7']['crown'])
    save(out/'movement.json',dict(units='Translation of matched feature marks in 320 x 272 pixels, positive Y down. No game root. Heading in degrees about local Z. One pose per 40 ms. Last sample closes.',keys=rotation,steps=rows,
         visibilityMethod='2x triangle coverage at a single depth sample per pixel. Count visible pixels, then render the same component alone and count its occlusion by the nearest shell, seal, or other fitting. This is a geometry diagnostic. All silhouette scores are Cycles output.',
         visible=cover))
def compare(work,out):
    walk={};standing={}
    for k,d,i in allposes():
        f=Path(d)/('%02d.png'%(i*2))
        walk[k]=diff(Image.open(work/'held-native'/f),Image.open(work/'reopened'/f))
    for d in BEARINGS:
        standing[d]=diff(Image.open(R/'data/standing/new'/(d+'.png')),Image.open(work/'reopenedC'/(d+'.png')))
    print('pixel changes stance, A',*[sum(q['differentPixels'] for q in item.values()) for item in (standing,walk)])
    print('alpha mask changes',sum(q['maskChanges'] for q in walk.values()))
    save(out/'repeat.json',dict(stance=standing,walk=walk,scene=sha(R/'review/T51b_Rig04.blend'),
           compared='Cold Cycles from final scene vs neutral source and first held exposures. New native plates at same elevation, seed, marks, resolution and samples.'))
    assert sum(q['maskChanges'] for q in standing.values())==0
def standingreads(out):
    a=R/'data/standing';orig=read(a/'old.json');new=read(a/'new.json')
    obs=read(a/'observations.json')
    table={};fields={'shoulder':['shoulder'],'helmet':['helmetEnd'],'waist':['waist'],'knee':['knee'],'kneeToSole':['knee'],
        'beltToKnee':['knee','belt'],'elbowToWrist':['elbow','wrist'],'wristToTip':['wrist','tip'],'kneeToAnkle':['knee','ankle']}
    for d,v in new['views'].items():
        assert v['art']==orig['views'][d]['art']
        less=obs['secondaryAll']+obs['secondaryByView'][d]
        spans={n:('approx' if any(x in less for x in edge) else 'higher') for n,edge in fields.items()}
        table[d]=dict(art=v['art'],study=orig['views'][d]['render'],rig04=v['render'],vsStudy=orig['views'][d]['score'],vsRig04=v['score'],
                      spanConfidence=spans)
    save(out/'turnaround.json',dict(method=new['description'],registration=cfg['turnaround'],notes=obs['notes'],views=table,
         baseline={k:orig[k] for k in ['medianReliablePx','medianReliablePct','overTwoPercent','meanMaskIoU']},
         final={k:new[k] for k in ['medianReliablePx','medianReliablePct','overTwoPercent','meanMaskIoU']}))
    for cat in ('approx','higher'):
        q={d+'/'+n:v['vsRig04']['spanDeltaPP'][n] for d,v in table.items() for n,c in v['spanConfidence'].items() if c==cat}
        print(cat,len(q),{n:k for n,k in q.items() if abs(k)>2})
if __name__=='__main__':
    work=Path(sys.argv[1]);out=Path(sys.argv[2]) if len(sys.argv)>2 else C
    compare(work,out);standingreads(out);motionpath(work,out)
