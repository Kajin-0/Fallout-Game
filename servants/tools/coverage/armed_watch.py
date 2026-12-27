"""T-51b. Two quiet checks and the existing throwing-spear release."""
import argparse
from pathlib import Path
from copy import deepcopy
import numpy as np
from tracks import LockedRig,load_takes,revision,write_takes,encode
from gestures import expose,finish,collect
from armed import FITTED
import longarms,inspection,spear_turn
from rig import rot
from power_free import stance,LOOK


def check(q,bank,fit):
    # Match the visor with the same gloved hand. In 143-45 the shaft
    # inclines while the free arm stays visible in the frontal view.
    keys=deepcopy(longarms.SCORES['spear/Idle'])
    clock=[110,94,105,121,112,115,165,157,123,101,99,107]
    events={'3':'visor','9':'withdraw'}
    out=[];last=None
    for i,cue in enumerate(keys):
        if i==0:
            q.restore('spear/Ready',0,*bank['spear/Ready'][0])
        else:
            stance(q,bank['free/Idle'][0][0],'Survey',i,LOOK[i] or LOOK[1])
            x,y,z,pitch,yaw=cue
            hand=np.array([x+.045,y+.012,z+.094])
            longarms.spear(q,hand,rot(pitch,0,yaw),fit,last,False)
            finish(q,[5])
            last={7:q.d[7].copy(),6:q.p[6].copy()}
        out.append(expose(q,clock[i],events.get(str(i))))
    return collect(out,'143-45 analogue'),dict(ms=clock,events=events,hold=keys)


def build(root,target):
    q=LockedRig(root,'T51b')
    bank=load_takes(root/'heavy-v5'/q.name)
    fit=FITTED[q.name]
    result={};records={}
    def keep(k,block,t,r):
        t.source='T51b armoured analogue 143-'+str(block)
        result[k]=t
        records[k]=dict(mode='fitted',revision=revision(t),original=[143,block],
            clock=dict(ms=r['ms'],events=r['events'],reference_ms=None),
            profile=fit,score=r)
        print(q.name,k,len(t),flush=True)
    keep('spear/Idle',45,*check(q,bank,fit))
    r=inspection.score()
    for channel in ('hold','off'):
        for w in r[channel]:
            w[2]+=.105
            w[1]+=.056
    # Bring the receiver into the off-hand envelope during extraction
    # and insertion. Outside it the left glove misses by up to 37 mm.
    for i in (2,3,12,13,14):
        r['hold'][i][0]-=.043
        r['hold'][i][1]-=.031
    r['yaw']=[.8*y for y in r['yaw']]
    mag=inspection.inspect(q,bank,r,fit)
    grip=[np.linalg.norm(np.subtract(m['points']['mount'],m['points']['support']))
          for m in mag.meta if 'mount' in m.get('points',{})]
    print('magazine solve',grip,flush=True)
    assert max(grip)<.01
    keep('smg10/Inspect',60,mag,r)
    r=spear_turn.cast()
    for body,off,grip,boots in zip(r['body'],r['other'],r['implement'],r['ankles'],strict=True):
        grip[2]+=.105 if grip[2]<1.4 else .061
        off[2]+=.103
        boots[0]+=.041
        boots[5]-=.041
        body[2]*=.875
        body[4]*=.89
    t=spear_turn.take(q,'spear/Cast',r,fit)
    assert all(bool(m['prop'])==(i<=7) for i,m in enumerate(t.meta))
    keep('spear/Cast',51,t,r)
    path=target/q.name
    if path.exists():raise FileExistsError(path)
    write_takes(path,result)
    (path/'manifest.json').write_text(encode(dict(actor=q.name,entries=records))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','out'):p.add_argument(k,type=Path)
    args=p.parse_args()
    build(args.root,args.out)
