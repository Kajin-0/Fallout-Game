"""Rigid second socket for the shared SMG magazine."""
import numpy as np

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
    from shared_smg import selected,assets
    return assets(selected())[1]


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
