"""Three unassigned full-body exposures from armor sheets 135 and 138."""
from pathlib import Path
from argparse import ArgumentParser
import numpy as np
from defence import footwork
from gestures import collect,expose
from melee import loose,PROFILES,distribute_twist
from tracks import LockedRig,encode,load_takes,revision,write_takes

# Trunk and belt, extended right arm, low left arm. The hand placement
# and face are independent. Neither strip supplies an attack marker.
KEYS=[
 ((.012,.054,.034,16,-12,-5,0),(.392,.596,1.264),(-.356,.2,.988)),
 ((.026,.052,.021,9,-9,-4,0),(.427,.418,1.134),(-.339,.148,.949)),
 ((.006,.018,.007,1,3,2,0),(.323,.054,.925),(-.322,.031,.922))]


def make(root,output,name):
    q=LockedRig(root,name)
    s=load_takes(root/'collection-5'/name)['free/Idle']
    profile=PROFILES[name]
    key='free/Aside'
    seq=[]
    for i,(stance,right,left) in enumerate(KEYS):
        footwork(q,s.pose[0],stance)
        q.elbow_marks={};q.tag=key+str(i);q.previous_elbow=None
        for j,v in [(5,right),(9,left)]:
            loose(q,j,np.add(v,[profile['space']*(1 if j==5 else -1),0,0]),profile,'open')
        q.settle()
        seq.append(expose(q,100,ground=True))
    t=collect(seq,'Three-key pose. Original label Pelvic Thrust. No game action.')
    distribute_twist(q,t,(5,6,9,10))
    result=output/name
    if result.exists():raise FileExistsError(result)
    write_takes(result,{key:t})
    entry=dict(mode='Unassigned',score=KEYS,revision=revision(t),rest=revision(s),
               original=[135 if name=='Leather' else 138,12],
               clock=dict(ms=[100]*3,reference_ms=None,events={}))
    (result/'manifest.json').write_text(encode(dict(actor=name,entries={key:entry}))+'\n')


if __name__=='__main__':
    p=ArgumentParser()
    for n in ('root','output'):p.add_argument(n,type=Path)
    a=p.parse_args()
    for actor in ('Leather','Metal'):make(a.root,a.output,actor)
