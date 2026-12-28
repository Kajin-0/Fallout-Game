"""Transparent Cycles exposures from the saved production actions.
8 held poses first, then the 8 in-betweens from B. Native plates for locked
scoring always come from a separate 320 x 272 render of the reopened file.
"""
from pathlib import Path
import sys,os
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
def keydata():
    m=model();M=geom();points={}
    for b in R:points[b.name]=list(b.head)
    return dict(geometry=M.tolist(),joints=points,posed=[np.asarray(b.matrix).tolist() for b in R],
      ik={s:float((R['IK.'+s].head-R['foot.'+s].head).length) for s in 'RL'},
      boneError=max(abs(b.vector.length-b.bone.length) for b in R))
def describe_tile():
    q=keydata()
    q.update(object=[list(r) for r in rig.matrix_world],
       projected={b.name:project(b.head) for b in R})
    return q
def available_frames(folder,frames):
    """Share an initialized shot across CPU workers without duplicate writes.
    The descriptor stays open through PNG and pose publication. A stopped
    worker releases the lock, so the same hash-checked resume still works.
    """
    if os.name!='posix':
        yield from frames
        return
    import fcntl
    for idx,f in frames:
        with (folder/('.%02d.lock'%idx)).open('a') as lock:
            try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            except BlockingIOError:continue
            yield idx,f

def expose(out,mode,angles=None):
    out=Path(out);out.mkdir(exist_ok=True,parents=True)
    if mode in ('keys','native','middle','nativeB'):
        angles=angles or dirs
        index=list(range(1 if mode in ('middle','nativeB') else 0,16,2))
        action='B' if mode in ('middle','nativeB') else 'A'
        frames=[(i,1+2*i) for i in index]
        scale,spp=(1,22) if mode in ('native','nativeB') else (4,32)
    elif mode in ('travel','nativeD'):
        angles=['E'];action='D'
        frames=[(i,1+i*2) for i in range(int((read(out.parent/'travel.json')['end']-1)/2)+1)]
        frames=[(i,f) for i,f in frames if i in read(out.parent/'travel.json')['draws']]
        scale,spp=(1,22) if mode=='nativeD' else (4,32)
    else:raise ValueError(mode)
    configure('walk',factor=scale);act(action)
    if mode in ('travel','nativeD'):
        # Export a fixed-light character plate. Its ground Y is reapplied at
        # every 20 ms film tick from the evaluated location of the D root.
        fc=rig.animation_data.action.fcurves.find(R['ground'].path_from_id('location'),index=1)
        expected=read(out.parent/'travel.json')['metresAt20ms']
        assert max(abs(fc.evaluate(i+1)-v) for i,v in enumerate(expected))<2.e-6
        fc.mute=True
        R['ground'].location=(0.,0.,0.)
        rig.update_tag();set_frame(0)
    configStamp=dict(scene=sha(bpy.data.filepath),mode=mode,action=rig.animation_data.action.name,
           spp=spp,factor=scale,seed=sc.cycles.seed,items=frames)
    lock=out/(mode+'.json')
    if lock.exists():assert read(lock)==json.loads(json.dumps(configStamp)),'Scene or recipe changed'
    else:save(lock,configStamp)
    for d in angles:
        view(d,True)
        folder=out/d;folder.mkdir(exist_ok=True)
        for idx,f in available_frames(folder,frames):
            set_frame(f)
            p=folder/('%02d.png'%idx);note=p.with_suffix('.json')
            if p.exists() and note.exists() and read(note)['sha256']==sha(p):continue
            q=describe_tile()
            assert R['ground'].head.length<1.e-6
            scratch=out/('writing-%s-%d.png'%(mode,os.getpid()))
            render(scratch,spp,mode not in ('native','nativeB','nativeD'))
            scratch.replace(p)
            q.update(file=str(p.relative_to(out)),sha256=sha(p),direction=d,frame=f,exposure=idx,mode=mode)
            save(note,q)
            print('EXPOSURE',d,idx,f,mode,q['sha256'][:12],flush=True)
if __name__=='__main__':
    out,mode,*angles=sys.argv[sys.argv.index('--')+1:]
    expose(out,mode,angles)
