"""Two independent eight-exposure lower-body studies in registered metres.

No transfer between actors. The controller samples each suit's existing arm
swing, working posture, pelvic yaw, stride, ankle axes and knee poles. A
fixed four-key stance alternates feet. The horizontal pace is specific to
the gate walk at size 148. The root travel in 'advance' is external.
"""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic

import numpy as np
from body_motion import rigid_matrix
from rig import rot
from gestures import expose,collect
from stride_change import bent,arc
from tracks import LockedRig,load_takes,save_master,create,revision,SCHEMA


STAGES={'Peasant':'actions-v5','T51b':'heavy-v5'}


def controls(actor):
    if actor=='Peasant':
        return dict(schema=SCHEMA,actor=actor,span_px=166,spread_R=[-10,-9,-7,-7,-7,-5,-3,-6],scale=.91,density=170,
                    ankle=[[.103,-.051],[-.103,-.051]],clearance=[.025,.09,.109,.052],
                    follow=[.085,.324,.644,.929],lift=[.77,.88,.91,.6],
                    transfer=[-.018,.022,.026,-.007],load=[.015,.005,.004,.016],ms=80)
    if actor=='T51b':
        return dict(schema=SCHEMA,actor=actor,span_px=168,scale=1.,density=164,
                    ankle=[[.172,-.043],[-.172,-.043]],clearance=[.028,.079,.094,.057],
                    follow=[.07,.285,.661,.946],lift=[.66,.9,.91,.47],
                    transfer=[-.022,.017,.024,.006],load=[.014,.005,.002,.012],ms=80)
    raise ValueError('Independent profile required')


def clear_sleeve(m,j,degrees,pitch):
    if not degrees and not pitch:return
    R=rot(x=pitch,y=degrees)
    shoulder=m[j,:3,3].copy()
    chain=m[j:j+3]
    chain[:,:3,3]=(chain[:,:3,3]-shoulder)@R.T+shoulder
    chain[:,:3,:3]=R@chain[:,:3,:3]


def solve(q,base,config):
    step=config['span_px']*310/(148*config['scale']*config['density']*4*config.get('steps_per_span',2))
    step=config.get('stride_m',8*step)/8
    flat={}
    take=base['free/Walk']
    assert len(take)==8 and q.ppm==config['density']
    for j,idle in ((12,4),(16,0)):
        frame=take.pose[idle].astype('d')
        ankle,toe=frame[j+2:j+4]
        q.restore('free/Walk',idle,frame,take.meta[idle])
        mask=q.w[:,j+2:j+4].sum(axis=1)>.69
        sole=q.skin()[mask]
        sole_z=ankle[2,3]-sole[:,2].min()
        flat[j]=dict(height=sole_z,region=mask,axes=frame[j+2:j+4,:3,:3],
                     toe=np.linalg.solve(ankle[:3,:3],toe[:3,3]-ankle[:3,3]))
    out=[]
    for i,(matrix,row) in enumerate(take):
        m=matrix.astype('d')
        # The heavy helmet and the exterior plate form one rigid shell.
        # The input head receives a proper rigid placement only. Retain
        # every vertex, UV, texture and pre-existing skeletal binding.
        if config.get('helmet_with_plate'):
            if q.name!='T51b' or not (q.w[q.collar].argmax(1)==1).all():
                raise ValueError('Unsupported helmet attachment')
            m[2:4]=rigid_matrix(m,q.neutral)[1]@q.neutral[2:4]
        if config.get('posture'):
            if q.name!='Peasant':raise ValueError('Independent shoulder profile')
            R=rot(x=config['posture'][i])
            trunk=m[1:12]
            pivot=trunk[0,:3,3].copy()
            trunk[:,:3,3]=(trunk[:,:3,3]-pivot)@R.T+pivot
            trunk[:,:3,:3]=R@trunk[:,:3,:3]
        for j,side in [(5,'R'),(9,'L')]:
            clear_sleeve(m,j,config.get('spread_'+side,[0]*8)[i],
                         config.get('swing_'+side,[0]*8)[i])
        stance=12 if 2<=i<6 else 16
        beat=(i-2)%4
        support='R' if stance==12 else 'L'
        m[:,0,3]+=config['transfer'][beat]*(1 if stance==12 else -1)
        m[:,2,3]-=config['load'][beat]
        targets={}
        upper=m[0,2,3]
        for idx,j in enumerate([12,16]):
            x,centre=config['ankle'][idx]
            f=flat[j]
            heel=f['height']
            axes=f['axes']
            if stance==j:
                target=[x,centre+step*(1.5-beat),heel]
            else:
                along=step*(-2.5-beat+8*config['follow'][beat])
                target=[.89*x+.11*m[j+2,0,3],centre+along,heel+config['clearance'][beat]]
                if config.get('preserve_swing'):
                    target[:2]=m[j+2,:2,3]
                axes=arc(axes,m[j+2:j+4,:3,:3],config['lift'][beat])
            targets[j]=(np.array(target),axes,f['toe'])
        # Preserve length and pole orientation. Plant the stance first,
        # then solve the swing using that suit's evaluated boot mesh.
        def fit():
            delta=0.
            for j,(target,_,_) in targets.items():
                hip=m[j,:3,3]
                span=np.linalg.norm(target[:2]-hip[:2])
                reach=np.linalg.norm(np.diff(m[j:j+3,:3,3],axis=0),axis=1).sum()-.006
                if span>=reach:raise ValueError('Overlong stride')
                delta=max(delta,hip[2]-target[2]-np.sqrt(reach**2-span**2))
            pose=m.copy()
            pose[:,2,3]-=delta
            for j,t in targets.items():bent(pose,j,*t)
            q.restore('free/Pace',i,pose,row)
            return q.skin()
        for attempt in range(5):
            boots=fit()
            delta=[]
            for j,f in flat.items():
                z=0. if stance==j else config['clearance'][beat]
                dz=z-float(boots[f['region'],2].min())
                delta.append(abs(dz))
                targets[j][0][2]+=dz
            if max(delta)<.00001:break
        if max(delta)>.0001:raise ValueError('Unsupported sole')
        key,meta=expose(q,config['ms'],'weight '+support if beat==0 else None)
        meta.update(advance_m=i*step,plant=[support],source_pose=['free/Walk',i],
                    swing_m=config['clearance'][beat],lower_m=upper-key[0,2,3])
        out.append((key,meta))
    return collect(out,'Independent 148 lateral study, '+q.name)


def build(root,stage,name):
    begin=monotonic()
    parent=load_takes(root/STAGES[name]/name)
    tag=revision(parent['free/Walk'])
    profile=controls(name)
    profile['base']=tag
    profile=create(root/('edits-'+stage)/(name+'.json'),profile)
    if profile['actor']!=name or profile['base']!=tag or profile['schema']!=SCHEMA:
        raise ValueError('Changed walk or rig')
    q=LockedRig(root,name)
    poses={'free/Pace':solve(q,parent,profile)}
    folder=root/stage/name
    folder.mkdir(parents=True,exist_ok=True)
    save_master(q,folder,{},poses,profile,poses,{},begin)


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('actors',nargs='+')
    opts=p.parse_args()
    for name in opts.actors:build(opts.root,opts.stage,name)
