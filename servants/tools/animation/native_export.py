"""Prepare actor-specific world-delta Actions. Never transfer between species."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np

from native_body import Native
from native_desk import clock, CITY_SCALES


def read(path):
    return json.loads(path.read_text())


def axes(points,parents):
    """Edit bone basis, in the actor's registered space. Leaves follow the chain."""
    frames=[]
    for k,p in points.items():
        q=np.asarray(p,dtype=float)
        dest=next((j for j in points if parents[j]==k),None)
        d=np.array(points[dest])-q if dest else q-points[parents[k]] if parents[k] else np.zeros(3)
        if np.linalg.norm(d)<.001:d=np.array([0.,1.,0.])
        y=d/np.linalg.norm(d)
        z=[0.,0.,1.] if abs(y[2])<.95 else [0.,1.,0.]
        x=np.cross(y,z)
        x/=np.linalg.norm(x)
        m=np.eye(4)
        m[:3,:3]=np.stack([x,y,np.cross(x,y)],1)
        m[:3,3]=q
        frames.append(m)
    return np.stack(frames)


def save(out,actor,parents,axes,clips,cues,source,note):
    names=list(parents)
    if 'jaw' in names or any(p and p not in names for p in parents.values()):
        raise ValueError('Inspect hierarchy')
    lengths=[]
    for i,k in enumerate(names):
        children=[j for j,n in enumerate(names) if parents[n]==k]
        length=np.linalg.norm(axes[children[0],:3,3]-axes[i,:3,3]) if children else .065
        lengths.append(float(np.clip(length,.024,.47)))
    report={}
    for k,track in clips.items():
        ms,events,desc=cues[k]
        if track.shape!=(len(ms),len(names),4,4):raise ValueError('Check key count '+k)
        r=track[:,:,:3,:3]
        if not np.isfinite(track).all() or np.max(np.abs(np.swapaxes(r,2,3)@r-np.eye(3)))>1e-6 or np.min(np.linalg.det(r))<.99999:
            raise ValueError('Nonrigid delta '+k)
        report[k]=dict(ms=ms,events=events,clock=desc)
    out.mkdir(parents=True,exist_ok=True)
    np.savez(out/'deltas.npz',**clips)
    sha=hashlib.sha256((out/'deltas.npz').read_bytes()).hexdigest()
    manifest=dict(actor=actor,source=source,note=note,names=names,parents=parents,axes=axes.tolist(),
                  lengths=lengths,actions=report,world_delta_sha256=sha)
    (out/'bind.json').write_text(json.dumps(manifest,indent=1)+'\n')
    print(actor,len(names),'joints',len(report),'Actions',sum(len(t) for t in clips.values()),'keys',flush=True)


def prepare(root,out,name,gecko,city,step):
    master=root/'masters'
    if name in CITY_SCALES:
        profile=read(root/'bakes'/city/name/'report.json')
        with np.load(master/city/name/'controls.npz') as d:clips=dict(d)
        with np.load(master/step/name/'controls.npz') as d:clips['Plant']=d['Walk']
        names=['pelvis','spine','head']+[j+s for s in ('.L','.R') for j in ('thigh','shin','boot','upper','fore')]
        parents={n:names[j] if j>=0 else None for n,j in zip(names,[-1,0,1,0,3,4,1,6,0,8,9,1,11])}
        base=axes(dict(zip(names,profile['bind'])),parents)
        n=len(clips['Plant'])
        cues={k:clock(name,k,len(v)) if k!='Plant' else ([300/n]*n,{},'City step · planted contact study') for k,v in clips.items()}
        note='Full resolution city study. Pistol remains a separate world-space socket where applicable.'
        sha=profile['source']
    elif name=='Gecko':
        gd=master/gecko/name
        profile=read(gd/'profile.json')
        with np.load(gd/'controls.npz') as d:clips=dict(d)
        parents={j:profile['parent'][j] for j in profile['names']}
        base=axes({j:profile['bind'][j] for j in parents},parents)
        cues={k:([row['period']]*row['keys'],{str(row['impact']):'Inferred contact'} if 'impact' in row else {},
                 'Authored preview clock') for k,row in profile['cues'].items()}
        note='Independent gecko body. One rigid head including the frills and lower jaw.'
        sha=profile['source']
    elif name=='Radscorpion':
        from rad_guides import export
        return export(root,out/name)
    elif name=='VaultCut':
        from cut_guides import export
        return export(root,out/name)
    else:
        rig=Native(master,name)
        parents={k:rig.controls['parent'][k] for k in rig.names if k!='jaw'}
        indices=[rig.names.index(k) for k in parents]
        base=np.stack([rig.profile['rest'][k] for k in parents])
        clips={k:v[:,indices] for k,v in rig.clips.items()}
        cues={k:clock(name,k,len(v)) for k,v in clips.items()}
        note='Native body and rigid head only. Archived facial channels are deliberately absent.'
        sha=rig.controls['origin']
    save(out/name,name,parents,base,clips,cues,sha,note)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('actors',nargs='+')
    p.add_argument('--gecko',default='gecko-v7')
    p.add_argument('--city',default='city-v1')
    p.add_argument('--step',default='cycle-v3')
    a=p.parse_args()
    for name in a.actors:prepare(a.root,a.out,name,a.gecko,a.city,a.step)
