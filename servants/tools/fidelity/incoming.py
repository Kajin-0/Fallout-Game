"""Carry settled sockets with an existing reaction, preserving every
body key, including the pressed holds in the short secondary banks.
The only newly posed chains are the two clavicles and their children.
"""
import argparse
from copy import deepcopy
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from gestures import collect
from control_audit import contacts
from tracks import LockedRig,encode,load_takes,revision,write_takes


def matrotate(m,ids,T,o):
    m[ids,:3,:3]=T @ m[ids,:3,:3]
    m[ids,:3,3]=(m[ids,:3,3]-o) @ T.T +o

def offset(m,row,left=0,right=0,lift=0,pole=0,shaft=0):
    p=m[:,:3,3];c=np.array(row['prop'][:3]);axes=np.reshape(row['prop'][3:],(3,3))
    def motion(rot,groups,center,gear=False):
        nonlocal c,axes
        matrotate(m,groups,rot,center)
        if gear:
            c=rot @ (c-center)+center;axes=rot @ axes
            for k in row["points"]:
                row['points'][k]=(rot @ (row['points'][k]-center)+center).tolist()
    def hinge(line,degrees):
        return Rotation.from_rotvec((np.deg2rad(degrees)/np.linalg.norm(line))*line).as_matrix()
    if left:motion(Rotation.from_euler('y',left,degrees=True).as_matrix(),[9,10,11],p[9].copy())
    if right:motion(Rotation.from_euler('y',-right,degrees=True).as_matrix(),[5,6,7],p[5].copy(),True)
    if shaft:motion(Rotation.from_euler('x',shaft,degrees=True).as_matrix(),[5,6,7],p[5].copy(),True)
    if lift:motion(hinge(p[5]-p[9],lift),[5,6,7,9,10,11],p[5].copy(),True)
    if pole:
        rot=hinge(p[7]-p[5],pole)
        matrotate(m,[5,6],rot,p[5])
    row['prop']=[*c.tolist(),*axes.ravel().tolist()]



def clearance(q,key,i):
    family=key.split('/')[0]
    front=i<(6 if q.name=='Vault' else 2)
    if family=='huntingRifle':
        return dict(pole=22) if q.name=='Vault' else {}
    if family=='heavy' and q.name=='Vault' and not front:return dict(lift=8)
    if family=='spear':
        # The long ferrule has to clear the floor when the impact folds
        # the trunk. Use the right shoulder as fulcrum, keeping the same
        # forearm, wrist, knuckles and shaft in one rigid frame.
        if q.name=='Vault':
            bank=[(30,11),(48,19),(44,17),(28,10),(14,4),(0,0),
                  (11,0),(6,0),(6,0),(6,0),(14,0),(0,0)]
            right,shaft=bank[i]
        else:
            right,shaft=(11,0) if front else (6,0)
        return dict(left=12,right=right,shaft=shaft)
    if family in ('pistol','smg10','rocketLauncher','knife'):
        adjust={}
        if q.name=='Vault':
            adjust['left']=12
            if front and family in ('pistol','smg10'):adjust['right']=20
        if q.name=='Jacket' and not front and family in ('pistol','smg10'):adjust['left']=8
        if q.name in ('Jacket','Metal','Leather') and family=='smg10' and front:adjust['right']=7
        return adjust
    return {}


def act(q,key,rest,body,k,adjustment=None):
    origin,hold=rest
    m,info=deepcopy(body)
    # The local shoulder offsets, rigid hands and weapon sockets stay
    # registered to the thorax. Never re-solve or refit a face here.
    swing=Rotation.from_matrix(m[1,:3,:3] @ origin[1,:3,:3].T).as_matrix()
    def carry(x):
        return m[1,:3,3]+(np.asarray(x)-origin[1,:3,3]) @ swing.T
    m[4:12,:3,:3]=swing @ origin[4:12,:3,:3]
    m[4:12,:3,3]=carry(origin[4:12,:3,3])
    assert np.array_equal(m[:4],body[0][:4]) and np.array_equal(m[12:],body[0][12:])
    item=hold['prop']
    info['prop']=[*carry(item[:3]).tolist(),*(swing @ np.reshape(item[3:],(3,3))).ravel().tolist()]
    info['hands']=hold['hands'].copy()
    tags=('grip','support','mount','tip','butt','muzzle','loop','tank','heel','nozzle','barrel','handle')
    info['points']={n:carry(p).tolist() for n,p in hold['points'].items() if n in tags}
    offset(m,info,**(clearance(q,key,k) if adjustment is None else adjustment))
    q.restore(key,k,m,info)
    info['points'].update({n:p.tolist() for n,p in q.landmarks().items()})
    gap=contacts(q,info)
    assert max(gap.values(),default=0)<10,(q.name,key,k,gap)
    info['ms']=1000/15
    return m,info


def carry_hits(root,base,vault,waist,launcher,spears,out,actors,equipment):
    for name in actors:
        q=LockedRig(root,name)
        sources=load_takes(base/name)
        if name=='T51b':
            # This independent set comes from the accepted plated actor.
            # Do not infer a stance from a leather suit or a different shell.
            if equipment!=['huntingRifle'] or (
                revision(sources['free/Hit1'])!='18ec3087160c950d0a22a64832916b9eed91cfdf823f4e56b9a11b1516eac11a' or
                revision(sources['huntingRifle/Idle'])!='7eb8bccf632d01241cd046c4d5baef9dd4c966d6569c5e7bee21e3109ec8004d'):
                raise ValueError('Expected registered T-51b heavy actor and shared rifle')
        active={'spear':spears,'heavy':waist,'rocketLauncher':launcher}
        if name=='Vault':active['huntingRifle']=vault
        tracks={};entries={}
        body=[sources['free/Hit1']]
        if name=='Vault':body.append(sources['free/Hit2'])
        poses=[cell for t in body for cell in t]
        assert len(poses)==(12 if name=='Vault' else 4)
        for family in equipment:
            if name=='Combat' and family+'/React' in sources:continue
            k=family+'/React'
            pose=family+'/'+dict(knife='Thrust').get(family,'Idle')
            original=(load_takes(active[family]/name) if family in active else sources)[pose]
            samples=[]
            for index,point in enumerate(poses):
                if name=='Vault' and index in (5,11):
                    neutral=deepcopy(original[0])
                    neutral[1].update(ms=1000/15,event=None)
                    samples.append(neutral)
                else:samples.append(act(q,k,original[0],point,index))
            take=collect(samples,'Project hit with settled '+family+' registration')
            tracks[k]=take
            events={0:'front',6 if name=='Vault' else 2:'rear'}
            events={str(i):e for i,e in events.items()}
            order=([list(range(6)),list(range(6,12))] if name=='Vault'
                   else [[0,1,1,0,0,None],[2,3,3,2,2,None]])
            clock=dict(ms=[1000/15]*len(take),events=events,exposures=order,
                       cadence='F04 clipFrame at 15 Hz',reference_ms=None,
                       original=None if name=='T51b' else [142,[6,7]])
            entries[k]=dict(mode='armed hit',revision=revision(take),clock=clock,
                            source=[revision(t) for t in body],rest=pose,weapon=revision(original))
        if name=='T51b':
            dodge=sources['free/Dodge']
            if revision(dodge)!='fad59d83bc7e44f287158621eda4982a50203719ece7e0cd66a15da79074149d':
                raise ValueError('Expected the eight existing T-51b evasive keys')
            k='huntingRifle/Dodge'
            samples=[]
            for i,point in enumerate(dodge):
                body,info=act(q,k,original[0],point,i)
                info.update(ms=62.5,event=None)
                samples.append((body,info))
            take=tracks[k]=collect(samples,'Plated evasion with registered carry')
            clock=dict(ms=[62.5]*len(take),events={},cadence='F04 .5 s miss response',
                       reference_ms=None,original=None)
            entries[k]=dict(mode='plated evasion',revision=revision(take),clock=clock,
                            source=[revision(dodge)],rest=pose,weapon=revision(original))
        dest=out/name
        if dest.exists():raise FileExistsError(dest)
        write_takes(dest,tracks)
        (dest/'manifest.json').write_text(encode(dict(entries=entries,actor=name))+'\n')
        print(name,' '.join(tracks),flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for label in ['root','base','vault','waist','launcher','spears','out']:parser.add_argument(label,type=Path)
    parser.add_argument('actors',nargs='+')
    parser.add_argument('--equipment',nargs='+',default=['pistol','smg10','spear','huntingRifle','knife','heavy','rocketLauncher'])
    carry_hits(**vars(parser.parse_args()))
