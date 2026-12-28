"""One physical framing for both looks. Reuse held keys as the even
samples of the curve. Native alpha comparisons are separate Cycles runs
at the frozen sheet magnifications. Nothing is cropped or rescaled here.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
from animate import ground
COMMON=dict(width=896,height=952,ppm=416,floor=[448,816])
def batches(name):
    # 20 ms units for both actions, zero based.
    if name=='native':return [('0',dirs,range(0,32,4))]
    if name=='walk':
        return [('0',dirs,range(0,32,4)),('1',dirs,range(2,32,4))]
    if name=='film':
        return [('1',['E'],range(1,32,2)),('2',['E'],[*range(32),*range(137,169)])]
    raise ValueError(name)
def expose(root,verified,mode,look):
    h=look=='human'
    native=mode=='native'
    spec=COMMON
    if mode=='film':
        spec=dict(width=448,height=476,ppm=208,floor=[224,408])
    if native:
        spec=config['walk'] if not h else read(ROOT/'data/walk.json')
        spec={k:spec[k] for k in COMMON}
    settings=dict(scene=sha(bpy.data.filepath),mode=mode,look=look,framing=spec,
      samples={'native':22,'walk':18,'film':11}[mode],denoise=not native,seed=7,elevation=22.5,yaw=yaw,
      sheetOffsets=config['walk']['marks'] if native and not h else None)
    assert settings['scene']==read(verified/'reopened.json')['source']
    out=root/mode/look;out.mkdir(exist_ok=True,parents=True)
    job=out/'stage.json'
    if job.is_file():assert settings==read(job),'Check the scene hash and job settings'
    else:save(job,settings)
    configure(custom=spec);show(look)
    for which,angles,times in batches(mode):
        tag=('1' if h else '2')+which
        act(tag);a=rig.animation_data.action
        passage=which=='2'
        src=np.load(verified/look/('D.npz' if passage else 'B.npz'))
        m=src['M'][::8]
        path=src['root'][::8]
        if passage:
            # Reapply the evaluated root to the static floor in the film.
            # Preserve the original local geometry, stage and lights.
            ch=a.fcurves.find(ground,index=1)
            assert max(abs(ch.evaluate(i+1)-v) for i,v in enumerate(path[:,1]))<2.e-6
            ch.mute=True;R['ground'].location=(0.,0.,0.)
            rig.update_tag();set_frame(0)
        for d in angles:
            view(d,native and not h)
            for n in times:
                f=1+n
                take=out/'loop' if mode=='film' and not passage else out
                p=take/d/('%03d.png'%n)
                note=p.with_suffix('.json')
                if p.is_file() and note.is_file() and sha(p)==read(note)['sha256']:
                    old=read(note)
                    assert old['action']==a.name and old['frame']==f and old['direction']==d
                    continue
                set_frame(f)
                err=float(np.max(abs(geom()-m[n])))
                assert err<1.e-5 and R['ground'].head.length<1.e-6,(mode,look,d,f,err)
                pos=project((0,0,0))
                stamp=dict(action=a.name,sample=n,frame=f,ms=n*20,yaw=yaw[d],direction=d,pivot=pos,
                    boneError=err,travel=path[n].tolist())
                if native:
                    stamp.update(geometry=geom().tolist(),projected={b.name:project(b.head) for b in R})
                if passage and n==168:
                    # The passage returns to exactly the first neutral. Only
                    # ground travel differs and is separately recorded.
                    assert np.max(abs(m[n]-m[0]))<1.e-5
                    import shutil
                    shutil.copyfile(take/d/'000.png',p)
                    stamp['reuses']='000.png'
                else:render(p,settings['samples'],settings['denoise'])
                stamp['sha256']=sha(p);save(note,stamp)
                print('EXPOSURE',mode,look,d,n,flush=True)
        if passage:ch.mute=False
if __name__=='__main__':
    root,check,*modes=sys.argv[sys.argv.index('--')+1:]
    for mode in modes or ['native','walk','film']:
        for look in ('suit','human'):expose(Path(root),Path(check),mode,look)
