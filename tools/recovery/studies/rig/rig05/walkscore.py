"""Locked Rig 04 alpha and landmark benchmark plus the separate Vault sheet.
All posed positions are evaluated with the saved Blender matrices.
"""
from motion_data import *
from motion import Movement
from ground import stats
def xyz(h,recipe,b,stamp):
    calc=b.solve(recipe);M,heads,features,joints,diag=calc
    actual=np.array(stamp['geometry']);explicit=stamp['projected']
    def transform(n,p):
        i=b.index[n]
        return actual[i,:,:3]@p+actual[i,:,3]
    def attach(label):
        if label in ('crown','visor'):return 'head'
        if label in ('vent','pelvis','belt'):return 'torso' if label=='vent' else 'pelvis'
        p=label[:-1]
        return dict(shoulder='arm' if h else 'plate',elbow='forearm',wrist='hand',knee='shin',ankle='foot',
                    toe='toe',heel='foot',glove='hand',ear='head')[p]+('.'+label[-1] if p!='ear' else '')
    def pt(label,P):
        n=attach(label);i=b.index[n]
        local=M[i,:,:3].T@(P-M[i,:,3])
        return transform(n,local)
    # The historical proxies and the new sole and crown surfaces differ.
    # Record both. The strict track copies all Rig 04 LOCAL offsets even
    # though the new metatarsal, boot and dome are of different lengths.
    a=annot(h,b,calc)
    if h:a.update(crown=features['crown'],pelvis=features['pelvis'])
    surface={label:pt(label,P) for label,P in a.items()}
    strict=surface.copy()
    if not h:
        strict['crown']=transform('head',b.rest['head']+[0,.047,.299])
        for s,j in SIDES:
            for name,n,q in [('heel','foot',[0,-.12,-.125]),('toe','toe',[0,.290-.151,.089-.125])]:
                t=n+'.'+s;strict[name+s]=transform(t,b.rest[t]+q)
    piv={n:transform(n,p) for n,p in b.rest.items()}
    d=stamp['direction']
    dev=max(math.dist(pt,explicit[k]) for k,pt in project(h,d,piv).items())
    centers={n+s:piv[bname+'.'+s] for s in 'RL' for n,bname in [('knee','shin'),('wrist','hand'),('elbow','forearm'),('ankle','foot'),('hip','thigh'),('shoulder','arm')]}
    centers.update(head=piv['head'],pelvis=piv['pelvis'])
    return surface,strict,centers,dev
def residual(pts,target,names):
    e={k:pts[k]-target[k][:2] for k in names}
    return {k:dict(delta=a.round(5).tolist(),distance=round(float(np.linalg.norm(a)),5)) for k,a in e.items()}
def tolist(a):return {k:np.asarray(v).round(6).tolist() for k,v in a.items()}
def overview(v):
    result=stats(v.values());result['worst']=min(v,key=v.get);result['minimum']=v[result['worst']]
    result['direction']={d:np.mean([val for k,val in v.items() if k[:-1]==d]) for d in dirs if any(k[:-1]==d for k in v)}
    result['phase']={str(i):np.mean([val for k,val in v.items() if int(k[-1])==i]) for i in range(1,9) if any(int(k[-1])==i for k in v)}
    result['values']=v
    return result
def summarize(cells,name):
    rows=[(k,n,e['distance']) for k,q in cells.items() for n,e in q[name].items()]
    return dict(overall=stats(x for _,_,x in rows),worst=sorted(rows,key=lambda q:-q[2])[:6],
      feature={n:stats(x for k,label,x in rows if label==n) for n in sorted(set(n for k,n,x in rows))},
      views={d:stats(x for k,n,x in rows if k[:-1]==d) for d in dirs})
def region(a,b):
    y,x=np.where(a);h=y.max()-y.min()+1
    last=0;out={}
    for n,t in zip(('head','chest','middle','knees','feet'),(.176,.40,.60,.79,1.25)):
        stop=int(y.min()+h*t)
        r=a[last:stop];s=b[last:stop]
        out[n]=dict(iou=test.iou(r,s),extra=int((s&~r).sum()),missing=int((r&~s).sum()))
        last=stop
    return out
def top(mask):return int(np.where(mask)[0].min())
def evaluate(native,verified,out,h):
    cat=who(h);folder=native/cat;specimen=read(folder/'stage.json')
    assert specimen['mode']=='native' and specimen['scene']==read(verified/'reopened.json')['source']
    frames=Movement(h).key;rig=Bones(read(verified/'bind.json'))
    H=spec(h)['height'];atlas=Image.new('RGBA',(8*320,H*6));matrices={};deviations=[];cells={};margins=[]
    baseline=read(R.parent/'rig04/review/checks/score.json')
    scores={};resampled={}
    for k,d,i in test.allposes():
        p=folder/d/('%03d.png'%(4*i));im=Image.open(p)
        q=read(p.with_suffix('.json'));assert test.sha(p)==q['sha256'] and im.size==(320,H) and im.mode=='RGBA'
        assert q['frame']==1+4*i and q['action'].startswith('10' if h else '20') and q['direction']==d
        a=target(h,k);b=test.mask(im);scores[k]=test.iou(a,b)
        if not h:
            assert abs(test.locked.iou(test.ref(k)[0],im)-scores[k])<.0000051
            resampled[k]=(test.iou(test.mask(test.frame('source',k)),b),test.iou(a[170:],b[170:]))
        surf,old,piv,dev=xyz(h,frames[i],rig,q);deviations.append(dev)
        matrices.setdefault(i,[]).append(q['geometry'])
        x,y,X,Y=im.getbbox();margins.append(min(x,y,320-X,H-Y));assert margins[-1]>0
        atlas.paste(im,(i*320,dirs.index(d)*H))
        tr=points(h,k);used=marks(h,k);visible=[n for n,p in tr.items() if h or p[2]>=.5]
        sp,op,jp=[project(h,d,o) for o in (surf,old,piv)]
        # The two drawings can disagree about which limb is forward. Keep
        # both the projected overlap and actual camera-space depth order.
        cam=viewmat(h,d);order={}
        for joint in ('wrist','elbow','knee','ankle','shoulder'):
            Rj,Lj=joint+'R',joint+'L';delta=cam[2,:3]@(piv[Rj]-piv[Lj])
            order[joint]=dict(near='R' if delta>0 else 'L',signedDepth=float(delta),
                projectedRightMinusLeft=(jp[Rj]-jp[Lj]).round(4).tolist(),
                sourceRightMinusLeft=np.subtract(tr[Rj][:2],tr[Lj][:2]).round(4).tolist() if Rj in tr and Lj in tr else None)
        cells[k]=dict(frame=q['frame'],ms=i*80,iou=scores[k],reserved=k in exclude[cat],
            box=im.getbbox(),sourceTop=top(a),renderTop=top(b),sha256=q['sha256'],regions=region(a,b),
            imagePoints=tolist(sp),projectedPivots=tolist(jp),worldPivots=tolist(piv),worldPoints=tolist(surf),source=tr,
            limbOrder=order,surface=residual(sp,tr,used),strict04=residual(op,tr,used),visible=residual(sp,tr,visible),
            pivots=residual(jp,tr,[n for n in visible if n in jp]))
    atlas.save(out/(cat+'-native.png'));assert np.array_equal(atlas,Image.open(out/(cat+'-native.png')))
    perkey=max(float(np.ptp(np.array(v),axis=0).max()) for v in matrices.values())
    assert perkey<1.e-5 and max(deviations)<.001
    sample={k:v for k,v in scores.items() if k not in exclude[cat]}
    reserved={k:v for k,v in scores.items() if k in exclude[cat]}
    summary=dict(all48=overview(scores),fitted45=overview(sample),heldOut=overview(reserved),
        surface=summarize(cells,'surface'),visible=summarize(cells,'visible'),pivots=summarize(cells,'pivots'),
        minimumAlphaMargin=min(margins),maxMatrixDifference=perkey,maxProjectionError=max(deviations),
        rule='Native alpha >= 128. Arithmetic mean of 48 intersections over union, across all directions and phases. X right, Y down. Positive differences are render minus target. NW2, SW4 and W8 omitted from fitting.')
    if not h:
        summary['strict04']=summarize(cells,'strict04')
        assert summary['surface']['overall']['n']==432
        previous=baseline['locked']['rig04']
        summary.update(rig04=previous,rig04surface=baseline['landmarks']['common04']['overall'],
            changesPP={k:100*(s-previous['byKey'][k]) for k,s in scores.items()},
            clearerSource=overview({k:r[0] for k,r in resampled.items()}),below170=overview({k:r[1] for k,r in resampled.items()}))
    else:
        summary.update(uncertainEdges=['NW1','NW2'],withoutEdge=overview({k:v for k,v in scores.items() if k not in ['NW1','NW2']}))
    save(out/(cat+'-cells.json'),cells);save(out/(cat+'-scores.json'),summary)
    print(cat,summary['all48']['mean'],summary['all48']['minimum'],summary['all48']['worst'],summary['surface']['overall'],summary['heldOut']['values'],summary['minimumAlphaMargin'])
    if not h:print('strict',summary['strict04']['overall'],'changes',sum(t>0 for t in summary['changesPP'].values()))
if __name__=='__main__':
    native,verified,out=map(Path,sys.argv[1:4]);out.mkdir(exist_ok=True,parents=True)
    test.check()
    for h in [False,True]:evaluate(native,verified,out,h)
