"""Assemble finalized local PNGs. No network calls or game formats."""
from plates import *
def keep(p,q):
    q.parent.mkdir(exist_ok=True,parents=True)
    if not q.is_file():shutil.copyfile(p,q)
    assert test.sha(q)==test.sha(p)==read(p.with_suffix('.json'))['sha256']
def deliver():
    report=read(MEA/'images.json')
    assert report['summary']['count']==961
    assert report['summary']['scene']==test.sha(ROOT/'Last_Draw_Rig06.blend')
    dest=ROOT/'frames'
    walk=dict(width=896,height=952,ppm=416,floorPivotPx=[448,816],elevation=22.5,
       axes='Origin is upper left. Project the floor pivot to the destination without a bearing offset. Positive ground travel is local Y. All angles in degrees.',
       bearing=config['yaw'],cycleMs=640,
       A=dict(samples=list(range(0,16,2)),holdMs=80),B=dict(samples=list(range(16)),holdMs=40),
       timing='A uses even file indices only. B reuses each one and adds a genuine intermediate at the following odd index. Do not add a redundant closing exposure.',
       sourceFileSha256=report['summary']['scene'],looks={})
    for look in ['suit','human']:
        sample=walk['looks'][look]=dict(stepUnits=pace(look=='human')*4,cycleUnits=pace(look=='human')*8,files={})
        from motion import Movement,progress
        seq=Movement(look=='human')
        sample['cycleGroundYAt40ms']=[seq.step*k/2+progress(seq.flow,k/2) for k in range(17)]
        for d in dirs:
            sample['files'][d]=[]
            for i in range(16):
                p=T/'plates/walk'/look/d/('%03d.png'%(i*2))
                q=dest/look/d/('%02d.png'%i)
                key=str(p.relative_to(T/'plates'));stamp=read(p.with_suffix('.json'))
                assert report['files'][key]['sha256']==stamp['sha256']
                keep(p,q)
                sample['files'][d].append(dict(name=str(q.relative_to(dest)),index=i,ms=i*40,heldKey=1+i//2 if not i%2 else None,
                     action=stamp['action'],blenderFrame=stamp['frame'],sha256=stamp['sha256']))
        for tag,n in [('front',220),('rear',100),('SE',0),('NE',80)]:
            p=T/'turns'/look/('%03d.png'%n)
            keep(p,ROOT/'stills/clean'/(look+'-'+tag+'.png'))
    save(dest/'index.json',walk)
    for look in ['suit','human']:
        f=ROOT/'stills/clean'/(look+'-front.png')
        with Image.open(f) as im:assert im.size==(960,1104)
    assert len(list(dest.rglob('*.png')))==192
    assert len(list((ROOT/'stills/clean').glob('*.png')))==8
if __name__=='__main__':deliver()
