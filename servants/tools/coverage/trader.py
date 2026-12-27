"""The worker's shoulder draw and rifle return, strips 139-32 and 36."""
import argparse
from pathlib import Path
from armed import FITTED
from control_audit import contacts
from gestures import collect
from melee import distribute_twist
from returns import lower
from tracks import LockedRig,load_takes,revision,write_takes,encode
from weapon_draw import sample,keyframe


def draw(q,bank):
    row=dict(stow=[8,7,5,3,None,None,2,1,None,None],ms=[36]*10,
             hold={'4':[.382,-.192,1.679,234,4,0],'5':[.391,-.137,1.792,192,11,0],'8':[.291,.182,1.015,16,41,0]},
             off={'4':[-.34,.171,1.004],'5':[-.314,.185,1.064],'8':[-.128,.419,1.133]},
             torso={'4':[4.,-6.],'5':[7.,-5.],'8':[3.,-15.]},
             events={'0':'reach','3':'grip','5':'clear','9':'ready'})
    parts=[]
    for i,j in enumerate(row['stow']):
        event=row['events'].get(str(i))
        if j is not None:
            item=sample(q,bank,'huntingRifle/Unequip',j,36,event)
        elif i==9:item=sample(q,bank,'huntingRifle/Idle',0,36,event)
        else:item=keyframe(q,bank,'huntingRifle','free/Idle',0,row,i,FITTED[q.name])
        parts.append(item)
    track=collect(parts,'Worker sling on 139-32')
    distribute_twist(q,track)
    track.pose[-1]=bank['huntingRifle/Idle'].pose[0]
    assert all((i>=3)==bool(m['prop']) for i,m in enumerate(track.meta))
    return track,row


def build(root,prior,out):
    q=LockedRig(root,'Peasant')
    bank=load_takes(root/'actions-v5/Peasant')
    bank.update(load_takes(prior/'Peasant'))
    result={};entries={}
    profile=[(4,.298,.125,.996,-5,8,.386),(3,.285,.167,.983,-13,24,.379),
             (2,.26,.201,.986,-14,43,.366),(1,.242,.215,1.042,-9,56,.365)]
    back=lower(q,bank,'huntingRifle',reference=(139,None,36,None),custom=profile)
    for act,b,(t,r) in [('Draw',32,draw(q,bank)),('Lower',36,back)]:
        key='huntingRifle/'+act
        audit=[]
        for j,(pose,row) in enumerate(t):
            q.restore(key,j,pose,row)
            audit.append(contacts(q,row))
        maximum=max(max(a.values(),default=0) for a in audit)
        print(key,len(t),maximum,flush=True)
        assert maximum<=10
        result[key]=t
        entries[key]=dict(mode='native',revision=revision(t),clock=dict(ms=r['ms'],events=r['events'],
            reference_ms=None),original=[139,b],score=r,contacts=audit)
    dest=out/q.name
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,result)
    (dest/'manifest.json').write_text(encode(dict(actor=q.name,entries=entries))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','sling','output'):p.add_argument(k,type=Path)
    a=p.parse_args()
    build(a.root,a.sling,a.output)
