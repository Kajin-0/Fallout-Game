"""Independent native binding. Consume control landmarks, never donor weights.

Uses discrete source indices. Preserve the target pelvis, sleeve attachments,
individual boot offsets and shoulder widths. Only a single rigid head
placement enters the native evaluator.
"""
import argparse
import csv
import json
import os
import time
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from native_body import Native
from body_motion import rigid_matrix
from action_bake import pack,valid
from tracks import load_takes,encode,digest,file_hash,revision
from rig import rot,align,unit
from props import model
from melee_props import implement
from banks_io import HEADINGS

BLOCKS={
 'free/Idle':0,'free/Walk':1,'body/Climb':2,'free/Pickup':3,'free/Use':4,
 'free/Dodge':5,'free/Hit1':6,'free/Hit2':7,'free/Punch':8,'free/Kick':9,'free/Throw':10,'free/Run':11,
 'body/Back':12,'body/Forward':13,'body/RiseChest':22,'body/RiseBack':23,
 'body/Prone':107,'body/Supine':106,
 'pistol/Idle':54,'pistol/Walk':55,'pistol/Equip':56,'pistol/Unequip':57,
 'pistol/Dodge':58,'pistol/High':59,'pistol/Low':60,'pistol/Fire':61,
 'huntingRifle/Idle':71,'huntingRifle/Walk':72,'huntingRifle/Equip':73,
 'huntingRifle/Unequip':75,'huntingRifle/Dodge':76,'huntingRifle/Raise':74,
 'huntingRifle/Lower':77,'huntingRifle/Single':78,'huntingRifle/Fire':79,
}
for family,start,acts in [('knife',24,'Idle Walk Equip Unequip Dodge Thrust Slash Throw'),
                           ('stick',32,'Idle Walk Equip Unequip Dodge Thrust Slash'),
                           ('hammer',39,'Idle Walk Equip Unequip Dodge Thrust Slash'),
                           ('spear',46,'Idle Walk Equip Unequip Dodge Thrust Swing Throw'),
                           ('smg10',62,'Idle Walk Equip Unequip Dodge Raise Lower Single Fire'),
                           ('heavy',80,'Idle Walk Equip Unequip Dodge Raise Lower Single Burst Flame'),
                           ('minigun',90,'Idle Walk Equip Unequip Dodge Raise Lower Burst'),
                           ('rocketLauncher',98,'Idle Walk Equip Unequip Dodge Raise Lower Launch')]:
    for i,k in enumerate(acts.split()):BLOCKS[family+'/'+k]=start+i

def project_records(root,prior,rotary=None):
    folder=root/'collection-5/Vault'
    records=load_takes(folder)
    metadata=json.loads((folder/'manifest.json').read_bytes())['entries']
    clocks={k:t['clock'] for k,t in metadata.items()}
    sources={k:'collection-5' for k in records}
    if prior:
        groups={}
        with (prior/'engineering/Data/Pose-library.csv').open() as stream:
            for row in csv.DictReader(stream):
                if row['actor']!='Vault' or row['key'] not in BLOCKS:continue
                src=Path(row['control'])
                if len(src.parts)!=4 or src.parts[:2]!=('A02','masters'):continue
                groups.setdefault(src.parts[2],[]).append(row)
        for name,items in groups.items():
            folder=prior/'masters'/name/'Vault'
            if not (folder/'takes.json').exists():continue
            bank=load_takes(folder)
            declared=json.loads((folder/'manifest.json').read_bytes())['entries']
            for row in items:
                k=row['key']
                if k not in bank:continue
                if revision(bank[k])!=row['revision']:raise ValueError('Prior control mismatch '+k)
                records[k]=bank[k];clocks[k]=declared[k]['clock'];sources[k]=name
    if rotary:
        folder=rotary/'Vault'
        index=json.loads((folder/'manifest.json').read_bytes())['entries']
        for k,t in load_takes(folder).items():
            assert k in BLOCKS and k.startswith('minigun/') and revision(t)==index[k]['revision']
            records[k]=t;clocks[k]=index[k]['clock'];sources[k]='rotary'
    return records,clocks,sources


def link(a,b):
    """Preserve the original target segment length and align its long axis."""
    return align(unit(a),unit(b))


def shift(point,turn,anchor):
    m=np.eye(4);m[:3,:3]=turn;m[:3,3]=point-turn @ anchor
    return m


def two(base,mid,end,goal):
    a=np.linalg.norm(mid-base);b=np.linalg.norm(end-mid)
    axis=unit(goal-base)
    dist=np.clip(np.linalg.norm(goal-base),abs(a-b)+1e-6,a+b-1e-5)
    guide=mid-base
    side=unit(guide-axis*(axis @ guide))
    if np.linalg.norm(side)<.99:side=unit(np.cross(axis,[0,1,0]))
    h=(a*a+dist*dist-b*b)/(2*dist)
    return base+h*axis+np.sqrt(max(0,a*a-h*h))*side,base+axis*dist


def aligned(old,rest,vec):
    return link(old @ rest,vec) @ old


class Woman:
    def __init__(self,root,workwear):
        self.q=q=Native(root,'VaultFemale')
        self.workwear=workwear
        self.name='Workwear' if workwear else 'VaultFemale'
        if workwear:
            from workwear_motion import camera
            self.camera=camera(q)
        else:
            self.camera=q.camera()
            self.camera.ppm=153
        self.texture=digest_bytes(self.camera.tex)
        self.n=n=q.names
        self.parent=q.controls['parent']
        self.anchor={k:np.array(q.profile['rest'][k])[:3,3] for k in n}
        if not workwear:
            return  # Independent walk/punch export never opens donor controls.
        with np.load(root/'registered/Vault.npz') as a:
            self.old=a['zero'].astype('d')
        self.rest=self.old[:,:3,3]
        self.dists={k:np.linalg.norm(self.anchor[k]-self.anchor[p]) for k,p in self.parent.items() if p is not None}

    def transfer(self,key,m,record):
        if not self.workwear:
            raise ValueError('Blue issue performance must be authored from sheet 133')
        u=self.anchor;target={};turn={}
        D=rigid_matrix(m,self.old)[:,:3,:3]
        p=m[:,:3,3]
        ratio=(u['pelvis'][2]-u['boot.R'][2])/(self.rest[0,2]-self.rest[14,2])
        target['pelvis']=u['pelvis']+ratio*(p[0]-self.rest[0])
        turn['pelvis']=D[0]
        def add(k,r):
            parent=self.parent[k]
            target[k]=target[parent]+turn[parent] @ (u[k]-u[parent])
            turn[k]=r
        add('chest',D[1]);add('head',D[3])
        held=record.get('prop') is not None
        family=key.split('/')[0]
        for side,j,l in [('.R',5,12),('.L',9,16)]:
            for stem,child,src in [('thigh','shin',l),('shin','boot',l+1)]:
                delta=u[child+side]-u[stem+side]
                add(stem+side,aligned(D[src],delta,p[src+1]-p[src]))
            add('boot'+side,D[l+2])
            add('clavicle'+side,D[j-1])
            for stem,child,src in [('upper','forearm',j),('forearm','palm',j+1)]:
                delta=u[child+side]-u[stem+side]
                add(stem+side,aligned(D[src],delta,p[src+1]-p[src]))
            wrist='palm'+side
            natural=u['fingers'+side]-u[wrist]
            add(wrist,D[j+2] @ align(natural,[0.,0.,-1.]))
        prop=None;error=None
        if held:
            packed=np.array(record['prop']);axes=packed[3:].reshape(3,3)
            # The held implement is rigid and retains the project's class.
            grip=target['palm.R']+turn['palm.R'] @ (.76*(u['fingers.R']-u['palm.R']))
            verts,faces,colors=prop_model(family)
            position=grip
            points=record.get('points',{})
            if 'support' in points and family in ('huntingRifle','smg10','spear','minigun','heavy','rocketLauncher'):
                # Move the complete prop into the intersection of both arm
                # reach volumes. Preserve the hold angle and socket spacing.
                span=np.array(points['support'])-packed[:3]
                goals={'.L':span-turn['palm.L'] @ (.77*(u['fingers.L']-u['palm.L'])),
                       '.R':target['palm.R']-grip}
                for _ in range(12):
                    for side,offset in goals.items():
                        bend='forearm'+side;shoulder='upper'+side;hand='palm'+side
                        base=target[shoulder];mid=target[bend];end=target[hand]
                        desired=position+offset
                        _,reach=two(base,mid,end,desired)
                        if np.linalg.norm(desired-reach)>1e-6:position=reach-offset
                error=0.
                for side,offset in goals.items():
                    bend='forearm'+side;shoulder='upper'+side;hand='palm'+side
                    base=target[shoulder];mid=target[bend];end=target[hand]
                    elbow,wrist=two(base,mid,end,position+offset)
                    turn[shoulder]=aligned(turn[shoulder],u[bend]-u[shoulder],elbow-base)
                    turn[bend]=aligned(turn[bend],u[hand]-u[bend],wrist-elbow)
                    target[bend]=elbow;target[hand]=wrist
                    error=max(error,float(np.linalg.norm(wrist-(position+offset))))
            if family == 'smg10':
                base, mid, end = (target[n] for n in ('upper.R','forearm.R','palm.R'))
                from shared_smg import GRASP_OFFSET
                elbow, wrist = two(base, mid, end, end + axes @ GRASP_OFFSET)
                turn['upper.R'] = aligned(turn['upper.R'], u['forearm.R']-u['upper.R'], elbow-base)
                turn['forearm.R'] = aligned(turn['forearm.R'], u['palm.R']-u['forearm.R'], wrist-elbow)
                target['forearm.R'], target['palm.R'] = elbow, wrist
            prop=(verts @ axes.T+position,faces,colors)
        for side,j in [('.R',5),('.L',9)]:
            # Native sleeve controls use the upper-arm turn but keep the
            # same center as the clavicle endpoint.
            sleeve='sleeve'+side
            target[sleeve]=target['upper'+side]
            turn[sleeve]=turn['upper'+side]
            closed=(held and (j==5 or record['hands'][1] not in ('rest','open','loose'))) or key=='free/Punch'
            s=1 if j==5 else -1
            for stem,angle in [('fingers',38),('tips',44),('thumb',19),('thumb_tip',21)]:
                k=stem+side
                add(k,turn[self.parent[k]] @ rot(0,-angle*s if closed else 0,0))
        result=np.stack([shift(target[k],turn[k],u[k]) for k in self.n])
        maximum=max(abs(np.linalg.norm(target[k]-target[self.parent[k]])-v) for k,v in self.dists.items()
                    if not k.startswith('sleeve'))
        assert maximum<1e-6
        return result,prop,dict(links_m=float(maximum),support_socket_m=error)

    def sample(self,k,pair):
        donor,row=pair
        m,prop,notes=self.transfer(k,donor,row)
        full,trace=self.q.pose(m)
        # Establish the 3D support plane, once, prior to projection. Airborne
        # walk and ladder roots retain their own height above this plane.
        dz=0 if k in ('body/Climb','free/Run') else -trace['floor']
        if k=='free/Run':dz=max(-trace['floor'],0.)
        full[:,2]+=dz
        m[:,2,3]+=dz
        head=m[self.q.h] @ self.q.base
        trace.update(notes)
        trace.update(local=self.q.audit(full,head),raster=self.q.audit(full.astype('f'),head,raster=True),
                     elevation=row.get('elevation',22.5),matrix=head.tolist(),root_z=dz,
                     floor=float(full[:,2].min()))
        for foot in trace['feet'].values():
            foot['floor']+=dz;foot['sole'][2]+=dz
        if prop is not None:
            prop[0][:,2]+=dz
            trace['prop_min']=float(prop[0][:,2].min())
        return m,prop,trace,full


def prop_model(family):
    if family=='minigun':
        from rotary_prop import model as cluster
        return cluster()
    if family in ['knife','stick','hammer']:return implement(family)
    if family in ['rocketLauncher','heavy']:
        from ordnance import model as issued
        return issued(family)
    return model(family)

def digest_bytes(arr):
    import hashlib
    return hashlib.sha256(np.ascontiguousarray(arr).tobytes()).hexdigest()


def indices(key,n,grid):
    if key in ('body/Prone','body/Supine','free/Idle'):return [0]
    target=grid['cols']
    if key=='free/Walk' and n==16:return list(range(0,16,2))
    if key in ('body/Forward','body/Back') and target==n+1:return list(range(n))+[n-1]
    return np.rint(np.linspace(0,n-1,min(n,target))).astype(int).tolist()


def produce(w,banks,folder,masters,key,grids,pick):
    start=time.monotonic()
    records,clocks,sources=banks
    sheet='133-'+str(BLOCKS[key]);grid=grids[sheet]
    clip=records[key];order=indices(key,len(clip),grid)
    if pick:order=[order[j] for j in sorted(set([0,len(order)//2,len(order)-1]))]
    out=folder/w.name;ctrl=masters/w.name;stem=key.replace('/','-')
    for d in out,ctrl:d.mkdir(parents=True,exist_ok=True)
    idx=out/(stem+'.json')
    family=key.split('/')[0]
    geometry=None
    if family in ('rocketLauncher','heavy','huntingRifle','smg10','pistol'):
        from verify_props import fingerprint
        geometry=fingerprint(prop_model(family))
    sig=digest([file_hash(Path(__file__)),w.texture,revision(clip),order,w.name,geometry])
    if valid(idx,sig,out):return
    images=[];stats=[];frames=[];poses=[];props=[]
    for i in order:
        m,prop,r,full=w.sample(key,clip[i])
        poses.append(m);stats.append(dict(r,source_key=i))
        props.append(None if prop is None else dict(xyz_hash=digest_bytes(prop[0]),model=key.split('/')[0]))
        views=w.camera.render(full,r['elevation'],prop)
        row=[]
        for d,((im,x,y),(shade,u,v)) in enumerate(views):
            shadow=dict(origin=[u,v],ppm=w.camera.ppm/2)
            cell=dict(origin=[x,y],ppm=w.camera.ppm,view=HEADINGS[d],shadow=shadow)
            images.extend([(cell,im),(shadow,shade)]);row.append(cell)
        frames.append(row)
    local=max(a['local'] for a in stats)
    raster=max(a['raster'] for a in stats)
    low=min(a['floor'] for a in stats)
    page=pack(out/(stem+'-'+sig[:12]+'.webp'),images)
    timing=clocks[key]
    events={str(n):timing['events'][str(j)] for n,j in enumerate(order) if str(j) in timing.get('events',{})}
    trace=dict(actor=w.name,key=key,source=sources[key],revision=revision(clip),signature=sig,
               reference=sheet,label=grid['label'],reference_cells=grid['cols'],sampled=order,partial=bool(pick),
               head_local=local,head_raster=raster,minimum=low,samples=stats,props=props,
               clock=dict(ms=[timing['ms'][j] for j in order] if len(timing.get('ms',[]))==len(clip) else [95]*len(order),
                          source='prior clock sampled at selected key or 95 ms inferred study',events=events),
               equipment=geometry,albedo=w.texture,guard=w.q.manifest(),frames=frames,atlas=page)
    np.savez_compressed(ctrl/(stem+'.npz'),pose=np.array(poses),names=np.array(w.n),
                        head=np.array([r['matrix'] for r in stats]),anchors=np.stack([w.anchor[k] for k in w.n]))
    (ctrl/(stem+'.json')).write_text(encode({k:v for k,v in trace.items() if k not in ('frames','atlas')})+'\n')
    idx.write_text(encode(trace)+'\n')
    print(w.name,key,len(order),'keys',page['bytes'],'bytes',round(raster*1e6,4),'microns',
          round(time.monotonic()-start,2),'s',flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','folder','masters'):p.add_argument(k,type=Path)
    p.add_argument('keys',nargs='+',choices=list(BLOCKS))
    p.add_argument('--prior',type=Path)
    p.add_argument('--reference',type=Path,required=True)
    p.add_argument('--workwear',action='store_true');p.add_argument('--pilot',action='store_true')
    p.add_argument('--rotary',type=Path)
    a=p.parse_args()
    inputs=project_records(a.root,a.prior,a.rotary)
    grids=json.loads(a.reference.read_bytes())['blocks']
    w=Woman(a.root,a.workwear)
    for k in a.keys:produce(w,inputs,a.folder,a.masters,k,grids,a.pilot)
    w.q.assert_intact()
    assert digest_bytes(w.camera.tex)==w.texture
