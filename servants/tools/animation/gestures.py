"""Editable inspection, carry and guard cues relative to existing poses."""
from copy import deepcopy
import numpy as np

from body_motion import Take
from rig import rot,unit,align
from melee import raise_girdle,distribute_twist
import hands


def score_watch():
    # Supplied original blocks 0 and 51. The open left arm reaches the
    # brow line, holds a lookout, then slides outwards. Hand cues are
    # relative to the rigid joint, never fitted to the head surface.
    return dict(ms=[245,124,139,100,134,142,186,185,141,118,118,152],
                reach=[0,.12,.68,1,1,1,1,1,1,1,.81,.30],
                turn=[0,-1,-2,-5,-7,-6,-2,4,8,7,4,1],
                gaze=[0,-3,-8,-12,-14,-9,-2,7,14,13,7,1],
                raise_m=[.01,.0,.03,.170,.171,.175,.172,.171,.178,.181,.09,.045],
                sweep_m=[0,0,0,-.108,-.095,-.082,-.066,-.076,-.088,-.112,0,0],
                transition={'1':[-.33,.006,.965],'2':[-.297,.414,1.38],
                            '10':[-.244,.392,1.62],'11':[-.294,.285,1.144]})


def transport(q,delta):
    """Rotate chest and mounted assemblies about their existing pivot."""
    root=q.p[1].copy()
    def carry(p):return root+delta@(p-root)
    q.p[2:12]=(q.p[2:12]-root)@delta.T+root
    q.d[1:12]=delta@q.d[1:12]
    for j in (5,9):
        if j in q.frames:q.frames[j]=delta@q.frames[j]
    if q.prop is not None:
        w,p,m=q.prop
        q.prop=(w,carry(p),delta@m)
    q.notes={k:carry(p) for k,p in q.notes.items()}


def finish(q,active):
    # Only the selected arcs are newly settled. The inherited legs, torso,
    # the opposite grip and all accepted correctives remain as supplied.
    p=q.p.copy()
    d=q.d.copy()
    q.done=False
    q.settle()
    mask=np.ones(len(d),bool)
    for j in active:mask[j:j+3]=False
    q.p[mask]=p[mask]
    q.d[mask]=d[mask]


def expose(q,ms,event=None,ground=False):
    low=float(q.skin()[:,2].min()) if ground else 0.
    delta=np.array([0.,0.,-low])
    pose=q.matrices().copy()
    pose[:,:3,3]+=delta
    if q.prop is not None:
        _,p,m=q.prop
        prop=[*(p+delta).tolist(),*m.ravel().tolist()]
    else:prop=None
    points={k:(v+delta).tolist() for k,v in q.landmarks().items()}
    return pose,dict(ms=ms,event=event,hands=[q.shapes[j] for j in (5,9)],prop=prop,
                     points=points,elevation=q.override,ground=low)


def collect(samples,label):
    return Take(np.stack([v[0] for v in samples]),[v[1] for v in samples],label)


def shade(q,tracks,score,profile,armed=False):
    start='spear/Ready' if armed else 'free/Idle'
    take=tracks[start]
    out=[]
    for i,ms in enumerate(score['ms']):
        q.restore(start,0,*take[0])
        if i==0:
            out.append(expose(q,ms,'ready'))
            continue
        q.stored=None
        yaw=score['turn'][i]*(.45 if armed else 1.)
        t=score['reach'][i]
        transport(q,rot(z=yaw))
        head=rot(x=-3*t,z=score['gaze'][i])
        q.d[3]=head@q.d[3]
        if str(i) in score['transition']:
            goal=np.array(score['transition'][str(i)])
            goal[0]-=profile['space']
        else:
            offset=[score['sweep_m'][i],.222+profile['visor'],score["raise_m"][i]+.016]
            goal=q.p[3]+q.d[3]@offset
        raise_girdle(q,9,goal)
        pole=q.p[9]+[-.58*profile['elbow']-.285,-.59+t*1.14,-.8+t*.68]
        q.limb(9,goal,pole,np.eye(3))
        axis=unit(q.p[11]-q.p[10])
        near=align(unit(np.array([-.47,.14,-1.])),axis)@unit(np.array([1.,0.,-.47]))
        sweep=q.d[3]@np.array([1.,-.02,-.04])
        back=q.d[3]@np.array([0.,-1.,.03])
        w=np.clip((t-.54)/.46,0,1)
        f=hands.frame((1-w*.51)*axis+w*.51*sweep,(1-w)*near+w*back)
        q.mount(9,f,'wipe' if i not in (1,11) else 'loose')
        finish(q,[9])
        out.append(expose(q,ms,{2:'lift',3:'shade',6:'scan',10:'lower'}.get(i)))
    result=collect(out,'A01 left hand lookout, original '+('51' if armed else '0'))
    distribute_twist(q,result,(9,10))
    return result


def routes(actor):
    def seq(key,indices):return [[key,i] for i in indices]
    def cue(frames,ms,events,source):
        return dict(steps=frames,ms=ms,events=events,source=source)
    # Separate actual runtime command sequences from sheet-only timing.
    # Only the existing full pose matrices are read. Firing flashes, hit
    # events, single-round tails and lowering still belong to the game.
    lookup={
        'pistol/Fire':cue(seq('pistol/High',[3,3,4,5,5]),[87,85,100,145,86],
           {'0':'aim','1':'discharge','2':'recoil','3':'recover','4':'aim'},
           'Original 66, cyclic exposure study. Held aim on both sides.'),
        'huntingRifle/Single':cue(seq('huntingRifle/Fire',[0,1,6,7]),[66,70,110,110],
           {'0':'discharge','1':'recoil','2':'settle'},'maleMotion.attack, one round'),
        'smg10/Single':cue(seq('smg10/Fire',[0,1,2,6,7,8]),[68,66,70,250/3,250/3,250/3],
           {'1':'discharge','2':'recoil','3':'settle'},'maleMotion.attack, one round'),
    }
    for k,n in [('huntingRifle',5),('smg10',4)]:
        lookup[k+'/Lower']=cue(seq(k+'/Raise',reversed(range(n))),[68]*n,
                         {str(n-1):'carry'},'maleMotion.attack, reverse raise')
    for k,n in [('pistol',6),('huntingRifle',6),('smg10',6),('spear',10)]:
        lookup[k+'/Stow']=cue(seq(k+'/Equip',reversed(range(n))),[80]*n,
                         {str(n-1):'unarmed'},'maleMotion.swap, current reverse equip')
    for k in ('huntingRifle','smg10'):
        n=5 if k=='huntingRifle' else 4
        shot=lookup[k+'/Single']
        sequence=seq(k+'/Raise',range(n))+shot['steps']+lookup[k+'/Lower']['steps']
        times=[76]*n+shot['ms']+[68]*n
        events={str(int(i)+n):v for i,v in shot['events'].items()}
        events['0']='raise'
        events[str(len(sequence)-1)]='carry'
        lookup[k+'/OneRound']=cue(sequence,times,events,
            'maleMotion.attack, incl. raise and lower, no energy hold')
    if actor in ('Vault','Combat'):
        # Player departure from a complete stop. At 8 samples/cycle, the
        # 12 ms lead-in puts the first walk exposure 12 ms into phase 3.
        lookup['huntingRifle/Depart']=cue(
            seq('huntingRifle/Stop3',[3,2,1,0])+seq('huntingRifle/Walk',[3,4,5,6,7,0,1,2]),
            [72,60,60,60,68]+[80]*7,{'0':'step off','4':'stride'},
            'maleMotion.carry, 8 phases, full stop')
    return lookup


def route(takes,config):
    rows=[]
    for i,((k,index),ms) in enumerate(zip(config['steps'],config['ms'],strict=True)):
        pose,row=takes[k][index]
        meta=dict(deepcopy(row),ms=ms,route=[k,index],event=config['events'].get(str(i)))
        rows.append((pose,meta))
    return collect(rows,config['source'])
