"""Audit native, unshadowed Cycles output. No alignment or pose fitting."""
from evidence import *
from statistics import mean
def overview(v):
    ordered=sorted(v,key=v.get)
    return dict(average=mean(v.values()),SE3=v['SE3'],minimum=v[ordered[0]],worst=ordered[0],
                directions={d:mean(v[k] for k in keys if k[:-1]==d) for d in BEARINGS},
                byKey=v)
def stats(v):
    a=np.asarray(list(v),float)
    return dict(n=len(a),mean=float(np.mean(a)),median=float(np.median(a)),p95=float(np.percentile(a,95)),max=float(np.max(a)))
def attachment(name):
    if name in ('crown','visor'):return 'head'
    if name in ('vent','belt','pelvis'):return 'torso' if name=='vent' else 'pelvis'
    return dict(shoulder='plate',elbow='forearm',wrist='hand',knee='shin',
           ankle='foot',toe='toe',heel='foot',glove='hand')[name[:-1]]+'.'+name[-1]
def points(bones,controls,rigout,d):
    # Convert fixed, local surface marks to the posed mesh with the actual
    # deformation matrices emitted by Blender. Underlying pivots are separate.
    M,p,features,joints,_=bones.solve(controls)
    actual=np.asarray(rigout['geometry'])
    cam=CAMS[BEARINGS.index(d),:2]
    def project(pt):return cam[:,:3]@pt+cam[:,3]
    out={}
    for label,point in features.items():
        i=bones.index[attachment(label)]
        u=M[i,:,:3].T@(point-M[i,:,3])
        out[label]=project(actual[i,:,:3]@u+actual[i,:,3]).round(5).tolist()
    check=max(math.dist(project(x),rigout['projected'][k]) for k,x in rigout['joints'].items())
    assert check<.00025,(d,check)
    piv={n+s:rigout['projected'][h+'.'+s] for s in 'RL' for n,h in [('knee','shin'),('wrist','hand'),('elbow','forearm')]}
    return out,piv,check
def residuals(pts,target,names):
    return {n:{'delta':np.subtract(pts[n],target[n][:2]).round(5).tolist(),
               'distance':round(math.dist(pts[n],target[n][:2]),4)} for n in names}
def collect(cells,field):
    rows=[(k,n,e['distance']) for k in cells for n,e in cells[k][field].items()]
    return dict(overall=stats(r for k,n,r in rows),
       byFeature={n:stats(r for k,a,r in rows if n==a) for n in sorted(set(n for k,n,r in rows))},
       bothSides={name:stats(r for k,a,r in rows if a.startswith(name)) for name in ['elbow','wrist','knee']},
       worst=sorted(rows,key=lambda q:-q[2])[:6])
def evaluate(folder,out):
    check()
    folder=Path(folder);out=Path(out);out.mkdir(exist_ok=True,parents=True)
    bind=Bones(read(R/'data/bind.json'));controls=read(R/'data/poses.json')
    piv03=read(W/'pivots03.json');stamp=read(folder/'native.json')
    assert stamp['mode']=='native' and stamp['factor']==1
    measures={};cells={};cameraError=0.;bounds=[];mats={}
    atlas=Image.new('RGBA',(8*320,6*272))
    for k,d,i in allposes():
        file=folder/d/('%02d.png'%(2*i));im=Image.open(file)
        q=read(file.with_suffix('.json'))
        assert sha(file)==q['sha256'] and im.size==(320,272) and im.mode=='RGBA'
        assert q['frame']==1+4*i and q['direction']==d and q['mode']=='native'
        src,target=ref(k);pts,piv,dev=points(bind,controls[str(i+1)],q,d)
        cameraError=max(cameraError,dev)
        mats.setdefault(i,[]).append(q['posed'])
        oldpts=old['points'][k];common=old['common'][k]
        visible=[n for n,p in target.items() if p[2]>=.5]
        joints=[n for n in visible if n in piv]
        a=mask(src);sec=mask(frame('source',k))
        for lane,fg in [('rig03',frame('rig',k)),('rig04',im),('direct03',frame('played',k))]:
            b=mask(fg)
            for name,score in [('locked',iou(a,b)),('diagnostic',iou(sec,b)),('lower170',iou(a[170:],b[170:]))]:
                measures.setdefault(name,{}).setdefault(lane,{})[k]=score
            assert abs(locked.iou(src,fg)-iou(a,b))<.0000051
        b=mask(im);x,y,x1,y1=im.getbbox()
        bounds.append(min(x,y,320-x1,272-y1))
        assert bounds[-1]>0,(k,im.getbbox())
        atlas.paste(im,(i*320,BEARINGS.index(d)*272))
        cells[k]=dict(sha256=q['sha256'],frame=q['frame'],ms=i*80,maskBoth=int((a&b).sum()),maskEither=int((a|b).sum()),
              box=im.getbbox(),marks=pts,pivots=piv,annotations=target,visible=visible,
              common04=residuals(pts,target,common),common03=residuals(oldpts,target,common),
              visible04=residuals(pts,target,visible),visible03=residuals(oldpts,target,visible),
              pivots04=residuals(piv,target,joints),pivots03=residuals(piv03[k],target,joints))
    perkey=max(float(np.ptp(np.array(g),axis=0).max()) for g in mats.values())
    assert perkey<1.e-5
    print('Same body per heading, max matrix delta',perkey,'camera',cameraError)
    summary={n:{lane:overview(q) for lane,q in g.items()} for n,g in measures.items()}
    for k in keys:
        assert abs(measures['locked']['rig03'][k]-old['old'][k])<1e-12
        assert abs(measures['locked']['direct03'][k]-old['direct'][k])<1e-12
    summary['changePP']={k:100*(measures['locked']['rig04'][k]-old['old'][k]) for k in keys}
    summary['landmarks']={name:collect(cells,name) for tag in ['common','visible','pivots'] for name in (tag+'03',tag+'04')}
    summary['checks']=dict(maxHeadingDifference=perkey,maxProjectionErrorPx=cameraError,minimumAlphaMargin=min(bounds),source=stamp)
    summary['method']=dict(locked='rig01/score.py walk() and mask(), summed IoU fraction per cell, mean of 48 cells. No shadow, alpha >= 128. Matching pose and direction only, 320 x 272.',
        diagnostic='Only here use Rig 03 source.png matte on the original. Not used for selection.',
        lower170='Diagnostic only. Same locked mask, rows 170 through 271 inclusive.',
        common='Same 432 exterior marks as Rig 03. Distances in 320 x 272 pixels. Target weights >= 0.5 and common visibility.',
        visible='All annotated exterior marks at weight >= 0.5, including ambiguous locations.',
        pivots='Actual projected pivots rather than the plate surface for every annotated elbow, knee and wrist at weight >= 0.5. Art only shows the exterior. These are proxies.',
        board='ISOs in NE, E, SE, SW, W, NW order. Key 1 at t = 0, key 8 at 560 ms. All comparisons in sample.')
    atlas.save(out/'native.png')
    assert np.array_equal(np.asarray(atlas),np.asarray(Image.open(out/'native.png')))
    save(out/'score.json',summary);save(out/'correspondence.json',cells)
    for n in ['locked','diagnostic','lower170']:
        for lane,rec in summary[n].items():print(n,lane,'mean %.5f SE3 %.5f low %s %.5f'%(rec['average'],rec['SE3'],rec['worst'],rec['minimum']))
    for n,v in summary['landmarks'].items():print(n,v['overall'], 'pivots' in n and [round(u['mean'],3) for u in v['bothSides'].values()])
    print('gains',sum(g>0 for g in summary['changePP'].values()),'regressions',sorted(summary['changePP'].items(),key=lambda t:t[1])[:6])
if __name__=='__main__':evaluate(*sys.argv[1:3])
