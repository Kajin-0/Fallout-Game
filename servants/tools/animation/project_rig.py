"""Rigid head adapter for the game's accepted male body plates.

Read-only archive -> protected partition -> pose the body -> place the
original head rigidly -> audit all its vertices -> registered project baker.
"""
import hashlib
import json
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

from body_motion import rigid_matrix
from rigid_source import ApprovedVault, Source, fingerprint, transform
from rig import Rig, hands, rot


class Registered(Source):
    def __init__(self, masters, name):
        self.name = name
        self.root = root = Path(masters)
        s = root/'accepted'/(name+'-bind')
        report = json.loads(s.with_suffix('.json').read_text())
        assert np.array_equal(report['matrix'],np.eye(4))
        with np.load(s.with_suffix('.npz')) as raw:
            for field in ('v','faces','uv','weights'):
                a = np.ascontiguousarray(raw[field])
                if fingerprint(a)!=report['buffers'][field]:
                    raise ValueError('Base geometry changed')
                setattr(self,field,a)
        self.meta = dict(sha256=report['sha256'],maps=report['maps'],
                         fingerprint=report['buffers'].copy())
        self._partition()
        # The later Combat banks explicitly bypassed the older R20 fit.
        if name in {'Metal','Jacket','Leather'}:
            patch=np.load(root/'controls'/(name+'-cpu.npz'))
            assert fingerprint(self.v)==str(patch['basis'])
            ids=patch['ids']
            if self.keep[ids].any():
                raise ValueError('Unresolved intersection with the historical fit')
            self.v[ids]+=patch['offset']
            self.meta['fingerprint']['v']=str(patch['shaped'])
            self.meta['historical_fit']=str(patch['trial'])
        for field in ('v','faces','uv','weights'):
            getattr(self,field).flags.writeable = False
        self.assert_intact()
        self.albedo = root/'registered'/(name+'.image')
        self.map_digest = hashlib.sha256(self.albedo.read_bytes()).hexdigest()
        if self.map_digest not in {m['sha256'] for m in report['maps'].values()}:
            raise ValueError('Project albedo differs from the archived packed map')

    def assert_intact(self):
        for field,expected in self.meta['fingerprint'].items():
            if fingerprint(getattr(self,field))!=expected:
                raise ValueError('Project surface differs from registered '+field)


class Controls(Rig):
    """Skeleton-only controls. Explicitly bypass legacy mesh construction."""
    def __init__(self, masters, name):
        self.root = root = Path(masters)
        self.name = name
        self.power = name=='T51b'
        self.scale = 1.09 if self.power else 1.
        self.ppm = 164 if self.power else 170
        self.tag = ''
        with np.load(root/'registered'/(name+'.npz')) as reg:
            self.zero = reg['zero'].astype('d')
            self.neutral = reg['bind'].astype('d')
            self.walk = reg['walk']
            self.names = reg['names'].tolist()
        self.home = self.zero[:,:3,3]
        self.bind = np.linalg.inv(self.neutral)
        self.L = np.linalg.norm(np.diff(self.home,axis=0),axis=1)
        self.palm = {j:np.array([0.,0.,-.078])*hands.size(name) for j in (5,9)}
        self.rest()

    def rest(self):
        self.stored=None
        self.rifle_hold = {}
        self.ease_yoke = False
        self.support_blend = 0.
        super().rest()

    def matrices(self):
        return self.stored.copy() if self.stored is not None else super().matrices()

    def skin(self):
        raise RuntimeError('Skeleton only')

    def restore(self, key, index, m, row):
        self.rest()
        self.ease_yoke = self.name == "Vault" and row.get("rifle_yoke",False)
        self.support_blend = row.get("rifle_support", 0.) if self.ease_yoke else 0.
        self.rifle_hold = row.get('rifle_hold', {})
        self.stored = m.astype('d')
        self.tag = key+str(index)
        self.override = row.get('elevation',22.5)
        self.p = m[:,:3,3].astype('d')
        self.d = m[:,:3,:3] @ self.zero[:,:3,:3].transpose(0,2,1)
        for j,kind in zip((5,9),row['hands']):
            angle = hands.spec(self.name,1 if j==5 else -1,kind)[2]
            self.frames[j] = self.d[j+2]@rot(-90-np.degrees(angle))
            self.shapes[j] = kind
        if row.get('prop') is not None:
            p = np.array(row['prop'])
            self.prop = (key.split('/')[0],p[:3],p[3:].reshape(3,3))
        self.notes = {k:np.array(v) for k,v in row.get('points',{}).items()
                      if k in ('muzzle','tip','butt','grip','mount','support')}
        # Recovered matrices and props already include their ground shift.
        self.climbing, self.done = True, True


class LockedRig(Controls):
    def __init__(self, masters, name):
        super().__init__(masters,name)
        s = self.source = (ApprovedVault(masters) if name=='Vault'
                           else Registered(masters,name))
        self.faces,self.uv = s.faces,s.uv
        self.v = s.v[s.body].astype('f')
        if name=='Vault':
            with np.load(self.root/'registered/Vault-skin.npz') as a:
                self.w = a['weights'][s.body]
            # Work in the induced body submesh for the existing sleeve solve.
            refs = np.full(len(s.v),-1,'i')
            refs[s.body]=np.arange(len(self.v))
            f=refs[self.faces]
            self.cloth = SimpleNamespace(faces=f[f.min(1)>=0], v=self.v,
                                         w=self.w,basis=self.v)
        else:
            self.w = s.weights[s.body]
            if name=='Combat':
                from shell_weights import weights
                self.w = weights(self.v,self.w.copy())
        self.dq = name not in ('Vault','T51b')
        self.shared = np.triu(self.w.T@self.w>0,1)
        self.w.flags.writeable=False
        self.v.flags.writeable=False
        self.body_weights = fingerprint(self.w)
        self._collar()
        self.metrics = []

    def _collar(self):
        # Compute body-side border seeds from topology, then limit attachment
        # entirely to body points. Never include head coordinates in the solve.
        s = self.source
        border = s.keep[self.faces].any(axis=1) & ~s.keep[self.faces].all(axis=1)
        boundary = np.unique(self.faces[border])
        seeds = boundary[~s.keep[boundary]]
        ids = np.flatnonzero(self.v[:,2]>1.22)
        reach=.055
        if self.name in ('Vault','Jacket','Peasant'):
            dist = cKDTree(s.v[seeds]).query(self.v[ids])[0]
        else:
            # Walk the induced body surface only. Nearby disconnected
            # shoulder shells and the Combat pack cannot bridge an air gap.
            from scipy.sparse import csr_matrix
            from scipy.sparse.csgraph import dijkstra
            remap=np.full(len(s.v),-1,'i')
            remap[s.body[ids]]=np.arange(len(ids))
            arcs=remap[self.faces]
            arcs=np.column_stack((arcs.ravel(),np.roll(arcs,1,axis=1).ravel()))
            arcs=np.sort(arcs[np.all(arcs>=0,axis=1)],axis=1)
            edges=np.unique(arcs,axis=0)
            i,j=edges.T
            length=np.linalg.norm(self.v[ids[i]]-self.v[ids[j]],axis=1)
            mesh=csr_matrix((length,(i,j)),shape=(len(ids),len(ids)))
            start=remap[seeds]
            assert np.all(start>=0)
            dist=dijkstra(mesh,directed=False,indices=start,min_only=True,limit=reach)

        active = dist<reach
        t = 1-dist[active]/reach
        self.collar,self.mix = ids[active],(t*t*(3-2*t))[:,None]

    def skin(self):
        # Only the body partition exists here. No legacy face processing.
        if self.dq:
            return Rig.skin(self)
        t = self.matrices()@self.bind
        X = (self.w@t[:,:3].reshape(20,-1).astype('f')).reshape(-1,3,4)
        pos = np.einsum('ijk,ik->ij',X[:,:,:3],self.v)+X[:,:,3]
        if (self.name=='Vault' and self.tag.startswith('pistol/Idle')
                and self.tag[11:] not in ('0','10')):
            from wipe9 import deform
            return deform(self.cloth,pos,t)
        return pos

    def rifle_collar(self):
        """Spread the collar turn over the upper back on the marked Vault takes.

        The rigid partition includes a wide yoke. At high torso yaw the
        short collar blend can pull the top of the sleeve into a ridge.
        Retain full weight on the existing attachment border. Ease out over
        the scapulae, with the existing skin again in control at the arms.
        """
        if not hasattr(self, '_rifle_collar'):
            seeds = self.collar[self.mix[:, 0] > 1 - 1e-7]
            region = np.flatnonzero(self.v[:, 2] > 1.26)
            d = cKDTree(self.v[seeds]).query(self.v[region])[0]
            active = d < .205
            t = 1 - d[active] / .205
            mix = t*t*(3-2*t)
            self._rifle_collar = region[active], mix[:, None]
        return self._rifle_collar

    def deform(self):
        s = self.source
        m = rigid_matrix(self.matrices(),self.neutral)[3]
        body = self.skin().astype('d')
        neck, mix = self.rifle_collar() if self.ease_yoke else (self.collar, self.mix)
        body[neck] += mix*(transform(self.v[neck],m)-body[neck])
        if self.support_blend:
            from rifle_sleeve import sleeve
            sleeve(self, body, self.support_blend)
        full = s.assemble(body,m)
        local = s.audit(full,m)
        quantized = s.audit(full.astype('f'),m,raster=True)
        self.metrics.append(dict(key=self.tag,local=local,raster=quantized,
                                 floor=float(body[:,2].min()),
                                 height=float(np.ptp(full[:,2])),
                                 matrix=m.tolist()))
        return full

    def audit(self):
        s = self.source
        s.assert_intact()
        assert fingerprint(self.w)==self.body_weights
        assert np.array_equal(self.v,s.v[s.body])
        return dict(**s.manifest(),samples=self.metrics,body_weights=self.body_weights,
                    max_local=max(a['local'] for a in self.metrics),
                    max_raster=max(a['raster'] for a in self.metrics))
