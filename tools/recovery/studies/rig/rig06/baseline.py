"""Re-evaluate the locked 05 tests from the actual rendered atlases and bones."""
from walkscore import *
import landmarks,ground,shutil
old=R.parent/'rig05';meta=old/'review/measurements'
def prior():
    data={}
    for name,row in read(R/'data/input.json').items():
        assert digest(W/name)==row['sha256']
    from grid import check
    check(T/'input.json');assert read(T/'input.json')==read(R/'data/input.json');test.check()
    pack=read(meta/'reopened.json');ctrl=read(T/'control/reopened.json')
    for key in ('geometry','actions','files','bones','profiles','lights','topology','materials'):
        assert ctrl[key]==pack[key],key
    scratch=T/'previous';temp=scratch/'measurements'
    temp.mkdir(parents=True,exist_ok=True)
    shutil.copytree(meta/'native',temp/'native',dirs_exist_ok=True)
    landmarks.checks=read(old/'data/checks.json')
    landmarks.run(T/'base',scratch,'05')
    oldStand=read(meta/'standing.json')
    stand=read(temp/'standing.json')
    poses=read(old/'data/walk-fit.json')
    b=Bones(read(T/'base/bind.json'))
    for h in (True,False):
        kind=who(h)
        st=stand[kind]['summary'];assert st==oldStand[kind]['summary']
        nat=Image.open(meta/'walk'/(kind+'-native.png'));H=spec(h)['height']
        obj=read(meta/'walk'/(kind+'-scores.json'))
        mats=np.load(T/'control'/kind/'B.npz')['M'][::32]
        score={};errors=[];srf=[];srcTop={};modTop={}
        for k,d,i in test.allposes():
            x=i*320;y=dirs.index(d)*H;mask=test.mask(nat.crop((x,y,x+320,y+H)))
            t=target(h,k);score[k]=test.iou(t,mask)
            assert score[k]==obj['all48']['values'][k]
            M=mats[i];proj=project(h,d,{n:M[j,:,:3]@pt+M[j,:,3] for j,(n,pt) in enumerate(b.rest.items())})
            fields,strict,_,_=xyz(h,cycle(poses,h)[i],b,dict(geometry=M,projected=proj,direction=d))
            for group,out in ((fields,srf),(strict,errors)):
                out.extend(e['distance'] for e in residual(project(h,d,group),points(h,k),marks(h,k)).values())
            srcTop[k]=top(t);modTop[k]=top(mask)
        e=stats(errors);assert abs(e['mean']-obj['surface' if h else 'strict04']['overall']['mean'])<.0001
        result=dict(neutral=st['gapSensitivePercent'] if h else st['archivedPercent'],median=st['primaryPercent']['median'],
                outside=len(st['dimensionExceptions']),mean=np.mean(list(score.values())),worst=min(score,key=score.get),minimum=min(score.values()),marks=e['mean'],
                other=stats(srf)['mean'],lift=modTop['SE6']-modTop['SE7'],artLift=srcTop['SE6']-srcTop['SE7'])
        print(kind,result);data[kind]=result|dict(values=score)
    G,markers,_=ground.sequence(T/'control','suit','B')
    gl=ground.games(markers)['projected']['148']['same40']['continuous']['endToEnd']
    assert gl==read(meta/'floor/ground.json')['suit']['legacy']['projected']['148']['same40']['continuous']['endToEnd']
    print('step test',gl);data['glide']=gl
    data['control']=ctrl['source']
    data['inputControl']={str(p.relative_to(old)):digest(p) for p in [*sorted((old/'data/registered').rglob('*.png')),old/'data/stage.json',old/'data/vault.json',old/'data/walk.json',old/'data/walk-fit.json',old/'data/standing/observations.json',old.parent/'rig04/data/walk/history.json',W/'references/actors/power-armor.png'] if p.is_relative_to(old)}
    data['atlas']=digest(W/'references/actors/power-armor.png')
    data['archivedOffsets']=digest(old.parent/'rig04/data/walk/history.json')
    save(T/'baseline.json',data)
if __name__=='__main__':prior()
