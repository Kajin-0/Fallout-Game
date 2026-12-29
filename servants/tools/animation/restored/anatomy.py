"""Independent rest-space chains. Coordinates are world X right, +Y forward, Z up."""
import ctypes
import json
import os
from pathlib import Path

import numpy as np
from scipy import sparse
from scipy.spatial.transform import Rotation
from camera_city import Camera
from PIL import Image
from stage_guard import writable

A = np.array
norm = np.linalg.norm
I = np.eye(3)


def unit(d):
    return d/max(norm(d), 1.e-8)


def rot(x=0, y=0, z=0):
    return Rotation.from_euler('xyz', [x, y, z], degrees=True).as_matrix()


def turn(a, b):
    a, b = unit(a), unit(b)
    axis = np.cross(a, b)
    if a@b < -.999999:
        axis = np.cross(a, I[np.argmin(abs(a))])
    return Rotation.from_rotvec(unit(axis)*np.arctan2(norm(axis), a@b)).as_matrix()


def keys(t, *pairs):
    x, y = zip(*pairs)
    return np.interp(t, x, y)


def curve(t, points):
    return np.interp(t, np.linspace(0, 1, len(points)), points)


def ramp(x, a, b):
    u = np.clip((x-a)/(b-a), 0, 1)
    return u*u*(3-2*u)


def transform(p, m):
    return p @ m[:3, :3].T+m[:3, 3]


def dual(m):
    q = Rotation.from_matrix(m[:, :3, :3]).as_quat()
    x, y = m[:, :3, 3], q[:, :3]
    return np.ascontiguousarray(np.c_[q, .5*(q[:, 3:]*x+np.cross(x, y)), -.5*(x*y).sum(1)])



def islands(f, mask, seeds):
    """Return mesh components inside a cut plane containing the indicated limb seeds."""
    edges = np.concatenate((f[:,[0,1]],f[:,[0,2]],f[:,[1,2]]))
    i,j=edges[mask[edges].all(1)].T
    graph=sparse.csr_matrix((np.ones(len(i),'b'),(i,j)),shape=(len(mask),)*2)
    _,ids=sparse.csgraph.connected_components(graph,directed=False)
    return mask & np.isin(ids,ids[seeds & mask])


class Pose:
    def __init__(self, joints):
        self.j = {k: A(v, float) for k,v in joints.items()}
        self.m = {}
        self.prop = None
        self.contacts = {}

    def put(self, name, parent=None, r=I, delta=(0,0,0), absolute=False):
        p = self.j[name]
        mat = np.eye(4)
        base = self.m[parent] if parent else mat.copy()
        mat[:3,:3] = r if absolute else base[:3,:3]@r
        mat[:3,3] = transform(p, base)+delta-mat[:3,:3]@p
        self.m[name] = mat

    def aim(self, name, parent, end, goal):
        m = self.m[parent]
        r = m[:3,:3]
        direction = r@(self.j[end]-self.j[name])
        self.put(name, parent, turn(direction, goal-transform(self.j[name],m))@r, absolute=True)

    def ik(self, names, parent, target, pole):
        start, mid, end = names
        a = transform(self.j[start], self.m[parent])
        l1 = norm(self.j[start]-self.j[mid])
        l2 = norm(self.j[mid]-self.j[end])
        line = target-a
        u = unit(line)
        d = np.clip(norm(line),abs(l1-l2)+.0001,l1+l2-.0001)
        t = (l1*l1-l2*l2+d*d)/(2*d)
        joint = a+t*u+unit(pole-u*(u@pole))*np.sqrt(max(0,l1*l1-t*t))
        self.aim(start,parent,mid,joint)
        self.aim(mid,start,end,a+u*d)
        self.contacts[end] = float(norm(transform(self.j[end],self.m[mid])-target))

    def matrices(self):
        return A([self.m[k] for k in self.j])


def render_index(v, f, uv, protected, cell, regions=None):
    """Raster LOD only. Keep the complete protected region and texture seams.
    Map each remaining subpixel cluster to one existing bind vertex and UV.
    Never change the bind mesh or use this index for export or weighting.
    """
    if not cell:
        return np.arange(len(v)), f, uv
    vertex_uv = np.empty((len(v),2),'f')
    vertex_uv[f] = uv
    seam = np.zeros(len(v),bool)
    seam[f[np.any(vertex_uv[f]!=uv,axis=2)]] = True
    locked = seam | protected
    coord = np.floor((v-v.min(0))/cell).astype('int64')
    code = (coord[:,0]*8192+coord[:,1])*8192+coord[:,2]
    # Close surfaces can occupy the same voxel without moving together.
    # Never join distinct motion regions or the banks of an opened seam.
    if regions is not None:
        _,region=np.unique(regions,return_inverse=True)
        if region.size!=len(v):
            raise ValueError('Expected one motion region per vertex')
        code=code*(int(region.max())+1)+region.reshape(-1)
    code[locked] = -1-np.flatnonzero(locked)
    _, pos, ids = np.unique(code,return_index=True,return_inverse=True)
    ids = ids.reshape(-1)
    tris = ids[f]
    keep = (tris[:,0]!=tris[:,1])&(tris[:,1]!=tris[:,2])&(tris[:,0]!=tris[:,2])
    tri = tris[keep].astype('i')
    loops = f[keep]
    tex = np.where(locked[loops,None],uv[keep],vertex_uv[pos[tri]])
    return pos,tri,np.ascontiguousarray(tex,'f')


def connected_heads(faces, rigid):
    """A common triangle cannot follow two independent rigid spaces."""
    tags=rigid[faces]
    protected=tags.max(axis=1)>=0
    tags=tags[protected]
    pairs=set()
    for i,j in ((0,1),(1,2),(2,0)):
        a,b=tags[:,i],tags[:,j]
        select=(a>=0)&(b>=0)&(a!=b)
        pairs.update(tuple(sorted(pair)) for pair in zip(a[select],b[select]))
    return sorted(pairs)


def check_head_joints(links, transforms):
    for left,right in links:
        if not np.allclose(transforms[left],transforms[right],rtol=0,atol=1.e-9):
            raise ValueError('Connected head regions require one rigid transform')


class Actor:
    def __init__(self, root, profile, clay=False):
        self.spec = profile
        self.lib = ctypes.CDLL(str(Path(os.environ['O'])/'body_skin.so'))
        self.root = writable(root)
        c = self.c = Camera.__new__(Camera)
        c.ppm = profile.ppm*3
        c.name = str(profile.sid)
        c.n = 1408
        c.space = np.empty((6,c.n,c.n,4),'uint8')
        v, f, uv = [np.load(root/(k+'.npy')) for k in ('v','faces','uv')]
        v[:,2] -= v[:,2].min()
        v = np.ascontiguousarray(v@profile.orientation.T,'f')
        # A reviewed body-only contact seam can be excluded on a derived
        # surface. Never allow a mask to touch a protected head triangle.
        excluded = getattr(profile,'contact_seam',lambda root:None)(root)
        if excluded is not None:
            assert excluded.shape==(len(f),) and excluded.dtype==bool
            _,guards=profile.bind(*v.T,f)
            for mask in guards.values():
                if mask[f[excluded]].any():raise ValueError('Protected seam')
            f,uv=f[~excluded],uv[~excluded]
        data = root/'rig.npz'
        if not data.exists():
            raw, locks = profile.bind(*v.T, f)
            names = list(profile.joints)
            rigid = np.full(len(v),-1,'i')
            for k,mask in locks.items():
                assert not (rigid[mask]>=0).any() and mask.sum()>100
                rigid[mask]=names.index(k)
            weights = np.stack([raw[n] for n in names],axis=1).astype('f')
            assert weights.min()>=-1e-5 and np.max(abs(weights.sum(1)-1))<1.e-4
            # Smooth only over connected surfaces. Keep both sides of air gaps separate.
            a = sparse.csr_matrix((np.ones(f.size,'f'),(f.ravel(),f[:,[1,2,0]].ravel())),
                                  shape=(len(v),len(v)))
            a = a+a.T
            a = sparse.diags(1/np.maximum(a.sum(1).A1,1))@a
            skin = rigid<0
            weights[~skin]=I0=np.eye(len(names),dtype='f')[rigid[~skin]]
            for i in range(5):
                weights=.45*weights+.55*(a@weights)
                weights[~skin]=I0
            weights[weights<.002]=0
            weights/=weights.sum(1,keepdims=True)
            w=sparse.csr_matrix(weights)
            sparse.save_npz(root/'body.npz',w[skin])
            extra=getattr(profile,'preserve_detail',lambda v:np.zeros(len(v),bool))(v)
            regions=getattr(profile,'regions',lambda root:None)(root)
            if excluded is not None and regions is None:
                raise ValueError('Contact seams require separate motion regions')
            ids,tri,tex=render_index(v,f,uv,~skin|extra,.51/profile.ppm,regions)
            assert np.all(np.isin(np.flatnonzero(~skin),ids))
            np.savez(data,ids=ids,tri=tri,tex=tex,rigid=rigid,indptr=w.indptr,indices=w.indices,values=w.data)
            (root/'bind.json').write_text(json.dumps(dict(joints=profile.joints,
                orientation=profile.orientation.tolist(),protected={k:int(m.sum()) for k,m in locks.items()},
                original=len(f),raster=len(tri),source=json.loads((root/'source.json').read_text())['sha256']),indent=2))
        with np.load(data) as r:
            ind = r['ids']
            c.f,c.uv=r['tri'],r['tex']
            self.links=connected_heads(f,r['rigid'])
            self.head=r['rigid'][ind]
            self.mask=self.head<0
            w=sparse.csr_matrix((r['values'],r['indices'],r['indptr']),shape=(len(v),len(profile.joints)))
            w=w[ind[self.mask]]
        self.v=np.ascontiguousarray(v[ind],float)
        self.body=self.v[self.mask]
        self.locked={b:(np.flatnonzero(self.head==b),self.v[self.head==b]) for b in np.unique(self.head) if b>=0}
        self.sparse=(w.indptr,w.indices,w.data)
        assert [a.dtype.char for a in self.sparse]==list('iif')
        c.tex=(np.full((8,8,4),176,'uint8') if clay else np.array(Image.open(root/'albedo.image').convert('RGBA')))
        print('Bind',len(v),len(self.v),len(c.f),'rigid',len(self.v)-self.mask.sum(),flush=True)

    def evaluate(self,pose):
        m=pose.matrices()
        check_head_joints(self.links,m)
        assert np.allclose(m[:,:3,:3].transpose(0,2,1)@m[:,:3,:3],I) and np.min(np.linalg.det(m[:,:3,:3]))>.99999
        v=np.empty_like(self.v)
        out=np.empty_like(self.body)
        args=(self.body,*self.sparse,dual(m),out)
        if self.lib.skin_body(len(out),*(ctypes.c_void_p(x.ctypes.data) for x in args)):
            raise ValueError('Invalid body influence')
        v[self.mask]=out
        for b,(idx,points) in self.locked.items():
            v[idx]=transform(points,m[b])
            error=abs((v[idx]-m[b,:3,3])@m[b,:3,:3]-points).max()
            if error>1.e-9:raise ValueError('Head drift')
        # Settle on the physical lowest point, never translate to match a screen contour.
        z = v[:,2].min()
        v[:,2]-=z
        m[:,2,3]-=z
        prop=pose.prop
        if prop is not None:
            verts,f,col=prop
            prop=(verts-[0,0,z],f,col)
        views=self.c.render(v,prop=prop)
        if hasattr(pose,'fx'):
            from discharge import discharge
            views=discharge(views,v,self.c.f,prop,z,pose.fx,self.c.ppm)
        return views,m,float(z)
