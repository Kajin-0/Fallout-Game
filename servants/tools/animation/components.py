"""Rigid second socket for the existing SMG magazine.

Partition only on the verified model revision. Reattach at the same transform
to recover exactly the original triangles. Never substitute an inventory item.
"""
from functools import lru_cache
import hashlib

import numpy as np
from props import model


SMG='ecfe9703d95fa14f8fec835fda3a384c5ebc4af15db19a6ddd511932f848ffc8'
CENTER=np.array([0.,.216,-.075])


def read_pose(values):
    if values is None:return None
    a=np.array(values)
    p,r=a[:3],a[3:].reshape(3,3)
    if (not np.isfinite(a).all() or abs(np.linalg.det(r)-1)>1.e-5
            or np.max(abs(r.T@r-np.eye(3)))>1.e-5):
        raise ValueError('Invalid rigid part')
    return p,r


def parts():
    from smg_review import selected,assets
    file=selected()
    return assets(file)[1] if file else _legacy_parts()


@lru_cache(1)
def _legacy_parts():
    v,t,c=model('smg10')
    if hashlib.sha256(b''.join(a.tobytes() for a in (v,t,c))).hexdigest()!=SMG:
        raise ValueError('SMG revision changed. Review magazine group.')
    index=(t>=1668)&(t<3420)
    assert np.array_equal(index.any(1),index.all(1))
    box=index[:,0]
    assert box.sum()==908
    def group(active):
        ids,flat=np.unique(t[active].ravel(),return_inverse=True)
        f=flat.reshape(-1,3).astype('i')
        assert np.array_equal(v[ids][f],v[t[active]])
        return v[ids],f,c[active]
    return group(~box),group(box)


def assemble(q):
    name,p,m=q.prop
    assert name=='smg10'
    (v,t,c),(box,u,h)=parts()
    pose=read_pose(q.magazine)
    gun=v@m.T+p
    if pose is None:return gun,t,c
    x,r=pose
    positions=[gun,(box-CENTER)@r.T+x]
    triangles=[t,u+len(v)]
    colors=[c,h]
    if getattr(q,'fresh',None) is not None:
        x,r=read_pose(q.fresh)
        positions.append((box-CENTER)@r.T+x)
        triangles.append(u+len(v)+len(box))
        colors.append(h)
    return np.vstack(positions),np.vstack(triangles),np.vstack(colors)


def bind(q,row):
    if 'magazine' in row:
        q.magazine=row['magazine']
        q.fresh=row.get('fresh')
        q.accessory=assemble
