"""Separate overarm cast and unarmed idle for the existing heavy suit.

Single measured exposure targets, metres in the suit's registered frame.
143 is an armoured analogue and 142 establishes the shared throw sequence.
The item still resolves on the engine's original 320 ms event.
"""
import argparse,json
from pathlib import Path
import numpy as np
from gestures import collect,expose
from melee import loose,distribute_twist
from rig import hands,rot
from tracks import LockedRig,encode,revision,load_takes,write_takes

STANDING='74fab6b5fc6e0762c9093ee5a5458dd90624e9c7aac8cfa739726d10adb508d3'
# Forward travel, load, pitch, yaw, roll, sight, right wrist, left wrist.
REST=(.403,-.008,1.028)
FREE=(-.403,-.008,1.028)
LOOK=[
 None,
 (0,.005,2,-1,1,0,REST,(-.406,.167,1.067)),
 (0,.011,5,-3,2,1,REST,(-.378,.307,1.353)),
 (0,.015,7,-5,1,2,REST,(-.282,.335,1.591)),
 (.003,.019,10,-7,1,2,(.399,.062,1.021),(-.218,.337,1.626)),
 (.004,.02,11,-8,1,2,(.393,.069,1.025),(-.203,.352,1.647)),
 (.004,.02,11,-8,1,2,(.393,.069,1.025),(-.198,.357,1.646)),
 (.004,.02,11,-8,1,2,(.393,.069,1.025),(-.2,.351,1.639)),
 (.003,.019,10,-7,1,2,(.4,.056,1.02),(-.219,.336,1.625)),
 (0,.013,6,-4,1,1,REST,(-.289,.342,1.497)),
 (0,.006,2,-1,0,0,REST,(-.395,.241,1.123)),
 None]
CAST=[
 (-.025,.058,6,-24,6,0,(.414,-.292,1.173),(-.208,.391,1.261)),
 (-.038,.081,11,-38,10,-3,(.394,-.524,1.43),(-.19,.478,1.233)),
 (-.029,.076,5,-45,8,-3,(.363,-.437,1.822),(-.155,.511,1.324)),
 (.022,.082,2,-26,3,-2,(.297,-.224,1.931),(-.281,.347,1.134)),
 (.112,.11,22,24,-10,-7,(.17,.397,1.909),(-.391,-.182,1.133)),
 (.181,.132,39,41,-15,-4,(-.009,.851,1.432),(-.354,-.314,1.279)),
 (.148,.121,35,38,-12,-3,(-.16,.77,.962),(-.425,-.267,1.396)),
 (.069,.103,27,27,-9,-5,(-.047,.571,.841),(-.429,-.219,1.216)),
 (.024,.061,12,14,-7,1,(.225,.411,.974),(-.486,-.122,1.089)),
 (.008,.031,7,9,-4,1,(.323,.182,1.033),(-.432,-.094,1.047)),
 (.001,.009,2,3,-1,0,(.407,.057,1.014),FREE),None]
SCORES={'Survey':(0,LOOK,[115]*12,{3:'raise',8:'release'}),
        'Throw':(10,CAST,[580/12]*12,{5:'open',6:'item event'})}
FRONT=[0,.044,.138,.212,.267,.267,.267,.235,.178,.083,.021,0]
HIGH=[0,.038,.077,.047,0,0,0,.016,.065,.036,.011,0]
TRAIL=[0,0,0,0,.112,.281,.173,.038,0,0,0,0]


def stance(q,rest,k,i,v):
    advance,drop,lean,yaw,roll,look,right,left=v
    q.rest()
    q.override=22.5;q.toss=0;q.elbow_marks={};q.previous_elbow=None
    q.tag='free/'+k+str(i)
    q.body(0,advance,drop,lean,yaw,roll,look,yaw*.41)
    for j,sign in ((12,1),(16,-1)):
        p=rest[j+2,:3,3].copy()
        axis=rest[j+2,:3,:3] @ q.zero[j+2,:3,:3].T
        if k=='Throw':
            if j==16:
                p+=[.063*FRONT[i],FRONT[i],HIGH[i]]
                axis=rot(-151*HIGH[i],0,58*FRONT[i]) @ axis
            elif TRAIL[i]:
                p+=[.034*TRAIL[i],-.61*TRAIL[i],TRAIL[i]]
                axis=rot(-163*TRAIL[i],0,-20*TRAIL[i]) @ axis
        q.limb(j,p,q.p[j]+[.29*sign,.78,.06],axis)
        err=np.linalg.norm(p-q.p[j+2])
        if err>.008:raise ValueError(('Boot target',k,i,j,err))
    for j,hand in ((5,right),(9,left)):
        mode='rest'
        if k=='Throw' and j==5:
            mode='wrap' if i<5 else 'open' if i<9 else 'rest'
            if i<6:q.elbow_marks[j]=(np.array([.79,-.34,.08 if i<4 else -.24]),1.)
        elif k=='Survey' and j==9 and 2<=i<=9:
            mode='open'
            q.elbow_marks[j]=(np.array([-.51,.07,-.84]),1.)
        loose(q,j,np.array(hand),dict(elbow=.73,roll=3.),mode)
    if k=='Survey' and 3<=i<=8:
        q.mount(9,hands.frame(np.array([.81,-.13,.51]),np.array([.04,.95,.13])),'open')
    q.settle()


def build(root,out,controls):
    q=LockedRig(root,'T51b')
    bank=load_takes(root/'heavy-v5'/q.name)
    rest=bank['free/Idle']
    assert revision(rest)==STANDING
    output={};entries={}
    edits=json.loads(controls.read_bytes()) if controls else {}
    for name,(block,keys,ms,cues) in SCORES.items():
        steps=[];saved=[]
        for i,v in enumerate(keys):
            sample=edits.get(name,{}).get(str(i),v)
            saved.append(sample)
            if sample is None:q.restore('free/Idle',0,*rest[0])
            else:stance(q,rest.pose[0],name,i,sample)
            steps.append(expose(q,ms[i],cues.get(i),ground=sample is not None))
        t=collect(steps,'Heavy stance, plated analogy 143-'+str(block))
        distribute_twist(q,t,(5,6,9,10))
        for i,v in enumerate(saved):
            if v is None:t.pose[i]=rest.pose[0]
        key='free/'+name
        output[key]=t
        entries[key]=dict(revision=revision(t),rest=STANDING,mode='suit independent',
            score=saved,original=[143,block],clock=dict(ms=ms,events=cues,reference_ms=None))
        print(key,len(t),revision(t)[:12],flush=True)
    folder=out/q.name
    if folder.exists():raise FileExistsError(folder)
    write_takes(folder,output)
    (folder/'manifest.json').write_text(encode(dict(actor=q.name,entries=entries))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('root','out'):p.add_argument(name,type=Path)
    p.add_argument('--controls',type=Path)
    build(**vars(p.parse_args()))
