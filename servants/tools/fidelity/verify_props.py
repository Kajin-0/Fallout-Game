"""Check the rigid implements used by every selected take, by class.

Run in the same registered environment as render_takes. Compare the actual
indexed triangles and materials after applying each recorded rigid transform.
Does not infer grip quality from a mesh match or certify unobserved sheets.
"""
import argparse
import hashlib
import json
from pathlib import Path
from types import SimpleNamespace
import numpy as np
from tracks import load_takes,revision,file_hash
from props import equipment
from prop_registry import attachment
from components import bind,parts,read_pose,CENTER
from selection import selected,sources,verify

ACTORS=('Vault','Combat','Metal','Leather','Jacket')
BLOCKS={'knife':[29,36],'spear':[51,58],'pistol':[59,66],'smg10':[67,75],
        'huntingRifle':[76,84],'heavy':[85,94],'rocketLauncher':[103,110]}


def placed(actor,kind,p,axes):
    q=SimpleNamespace(name=actor,prop=(kind,p,axes),accessory=attachment(kind))
    return equipment(q)


def master(kind):
    return placed('Vault',kind,np.zeros(3),np.eye(3))


def fingerprint(model):
    h=hashlib.sha256()
    for array in model:
        h.update(repr((array.shape,array.dtype.str)).encode())
        h.update(np.ascontiguousarray(array).tobytes())
    return h.hexdigest()


def compare(actor,kind,props):
    v,f,c=master(kind)
    worst=0.
    for sample in props:
        a=np.asarray(sample['prop'])
        if a.shape!=(12,) or not np.isfinite(a).all():raise ValueError('Invalid marker')
        p,axes=a[:3],a[3:].reshape(3,3)
        if np.max(abs(axes.T @ axes-np.eye(3)))>1e-5 or np.linalg.det(axes)<.99998:
            raise ValueError('Scaled or reflected implement')
        if 'magazine' in sample:
            # During SMG inspection one indexed component has its own
            # rigid socket. The part groups are tied to the source hash.
            if kind!='smg10':raise ValueError('Unexpected detachable component')
            q=SimpleNamespace(name=actor,prop=(kind,p,axes),accessory=attachment(kind))
            bind(q,sample)
            moved,faces,material=equipment(q)
            (body,t,colors),(box,u,h)=parts()
            n=len(body)
            positions=[body @ axes.T+p]
            triangles=[t]
            colors=[colors]
            for part in ('magazine','fresh'):
                pose=read_pose(sample.get(part))
                if pose is None:continue
                x,turn=pose
                positions.append((box-CENTER) @ turn.T+x)
                triangles.append(u+n)
                n+=len(box)
                colors.append(h)
            if not np.array_equal(faces,np.vstack(triangles)) or not np.array_equal(material,np.vstack(colors)):
                raise ValueError('Magazine components changed')
            delta=np.max(abs(np.vstack(positions)-moved))
            if delta>1e-7:raise ValueError('Magazine shape changed')
            worst=max(worst,float(delta))
            continue
        moved,faces,material=placed(actor,kind,p,axes)
        if not np.array_equal(faces,f) or not np.array_equal(material,c):
            raise ValueError('Class topology or material override')
        delta=np.max(abs(v @ axes.T+p-moved))
        if delta>1e-7:raise ValueError('Class shape override')
        worst=max(worst,float(delta))
    return worst


def audit(table,banks,root,default):
    rows=json.loads(table.read_text())
    verify(rows,banks)
    models={}
    for kind,rng in BLOCKS.items():
        h=fingerprint(master(kind))
        for actor in ACTORS:
            if fingerprint(placed(actor,kind,np.zeros(3),np.eye(3)))!=h:
                raise ValueError((actor,kind,'different rest mesh'))
        models[kind]=dict(source=[142,*rng],sha256=h,plates={},placements=0,articulated=0,max_delta_m=0.)
    for actor in ACTORS:
        files={r['key']:root/r.get('atlas',default)/actor for r in rows if r['actor']==actor}
        for name,keys in selected(rows,actor).items():
            poses=load_takes(banks[name]/actor)
            for k in keys:
                family=k.split('/')[0]
                take=poses[k]
                props=[t for t in take.meta if t.get('prop') is not None]
                if family=='free' and not props:continue
                rec=models[family]
                val=compare(actor,family,props)
                rec['max_delta_m']=max(rec['max_delta_m'],val)
                folder=files[k]
                index=json.loads((folder/(k.replace('/','-')+'.json')).read_text())
                if index['prop']!=family or index['partial'] or index['revision']!=revision(take):
                    raise ValueError((actor,k,'Unexpected class or controller'))
                page=index['atlas']
                if file_hash(folder/page['file'])!=page['sha256']:raise ValueError('Changed image')
                if len(index['frames'])!=len(take) or any(len(r)!=6 for r in index['frames']):
                    raise ValueError('Incomplete views')
                rec['placements']+=len(props)
                rec['articulated']+=sum('magazine' in x for x in props)
                rec['plates'].setdefault(actor,{})[k]=page['sha256']
    return models


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for field in ('table','bakes','out'):parser.add_argument(field,type=Path)
    parser.add_argument('--default',required=True)
    parser.add_argument('--bank',nargs=2,action='append',required=True)
    p=parser.parse_args()
    results=audit(p.table,sources(p.bank),p.bakes,p.default)
    with p.out.open('x') as f:print(json.dumps(results,indent=1),file=f)
    for k,v in results.items():print(k,v['sha256'][:12],v['placements'],v['max_delta_m'])
