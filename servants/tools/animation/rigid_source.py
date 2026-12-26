"""Immutable source geometry with a body-only deformation boundary.

All distances here use the input mesh's native units. The head path consumes
one proper rigid transform. It never accepts vertex weights or offsets.
"""
from pathlib import Path
import hashlib
import json
import numpy as np


def fingerprint(a):
    return hashlib.sha256(memoryview(np.ascontiguousarray(a))).hexdigest()


def transform(points, matrix):
    return points @ matrix[:3, :3].T + matrix[:3, 3]


def check_rigid(matrix):
    m = np.asarray(matrix, dtype='d')
    if m.shape != (4, 4) or not np.isfinite(m).all():
        raise ValueError('Invalid rigid placement')
    r = m[:3, :3]
    if (np.abs(m[3]-[0, 0, 0, 1]).max() > 1e-12 or
            np.abs(r.T@r-np.eye(3)).max() > 2e-12 or
            abs(np.linalg.det(r)-1) > 2e-12):
        raise ValueError('Expected a proper rotation and translation')
    return m


def protected_region(name, v, faces):
    """Conservative envelopes reviewed in the original mesh axes. Include
    collar margin, ears, hair at the temples, entire jaw, muzzle and teeth.
    Unknown profiles are ineligible. No automatic pose-dependent remasking.
    """
    x, y, z = v.T
    h = z-z.min()
    if name == 'Dog':
        inside = (-y >= .555) & (h >= .32)
    elif name == 'Rat':
        inside = (-y >= .496) & (h >= .105)
    elif name == 'Gecko':
        # Frill edges and rear crest sit behind the narrow jaw line.
        inside = ((-y >= .346) & (h >= .69)) | ((-y >= .298) & (h >= .756))
        inside |= (-y >= .20) & (h >= .812)
        # A box around the frills would weld the shoulders to the skull.
        # In this reviewed lateral slice the two shoulder islands are
        # disconnected from the frills. Exclude precisely these islands.
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        lateral=(h>.58)&(-y>.17)&(np.abs(x)>.117)
        f=faces[lateral[faces].all(1)]
        edge=f[:,[0,1,1,2,2,0]].reshape(-1,2)
        graph=coo_matrix((np.ones(len(edge)),edge.T),shape=(len(v),len(v)))
        _,label=connected_components(graph,directed=False)
        seeds=lateral&(h<.605)&(-y<.480)
        roots=np.unique(label[seeds])
        roots=roots[np.bincount(label)[roots]>1000]
        shoulder=np.isin(label,roots)
        if (len(roots)!=2 or shoulder.sum()!=72568 or h[shoulder].max()>.842 or
                (-y[shoulder]).max()>.78 or h[shoulder].min()<.579):
            raise ValueError('Review the shoulder boundary on the specific source')
        inside[shoulder]=False
    elif name == 'Vault':
        # Accepted R16 rest in metres. The lowest forward chin point is
        # above 1.54. Cover the collar and expand two triangle rings.
        inside = (z >= 1.551) | ((z >= 1.517) & (np.abs(x) <= .112))
    elif name in {'Combat','Jacket','Leather','Metal','Peasant','T51b'} and z.min()>-.2:
        # Registered binds have different armor. These rest-space exclusions
        # are for clearly separate shoulder plates, spikes and the rucksack.
        # The envelope extends below the jaw and over ears and helmet.
        # Do not infer it from pose, weights, color or a motion track.
        if name=='Combat':
            inside = ((z>=1.512)&(np.abs(x)<=.111)&(y>=-.126))
            inside |= (z>=1.6)&(np.abs(x)<=.157)&(y>=-.154)
        elif name=='T51b':
            # Include the breathing hoses. The outer pauldrons follow the torso.
            inside = (z>=1.568)&(np.abs(x)<=.188)
            inside |= z>=1.752
        else:
            inside = (z>=1.512)&(np.abs(x)<=.117)
            inside |= (z>=1.615)&(np.abs(x)<=.128)
            if name!='Metal':
                inside |= z>=1.625
    elif name in {'Combat', 'Jacket', 'Primitive', 'LongHair',
                  'VaultFemale', 'PrimitiveFemale', 'Leather', 'Metal'}:
        zeta = h/h.max()
        bottom = .800 if name == 'LongHair' else .810
        inside = (zeta >= .848) | ((zeta >= bottom) & (np.abs(x) <= .145))
        if name == 'LongHair':
            inside |= (zeta >= .792) & (y >= .052) & (np.abs(x) < .17)
    else:
        raise KeyError('Missing source-specific protection envelope for '+name)
    # Expand before partition. Never send a boundary vertex of the region
    # through a body operator, even when it is on a cross-boundary triangle.
    for _ in range(2):
        inside[faces[inside[faces].any(axis=1)]] = True
    if not (.02 < inside.mean() < .55):
        raise ValueError('Region needs source review')
    inside.flags.writeable = False
    return inside


class Source:
    def __init__(self, root, expected, name=None):
        self.root = Path(root)
        self.name = name or self.root.name
        self.meta = json.loads((self.root/'source.json').read_text())
        if self.meta['sha256'] != expected or not np.array_equal(self.meta['world'], np.eye(4)):
            raise ValueError('Unverified source or unsupported local frame')
        for k in ('v', 'faces', 'uv', 'ids'):
            a = np.load(self.root/(k+'.npy'), mmap_mode='r', allow_pickle=False)
            setattr(self, k, a)
        self.albedo = self.root/'albedo.image'
        self.assert_intact()
        self._partition()

    def _partition(self):
        self.keep = protected_region(self.name, self.v, self.faces)
        self.body = np.flatnonzero(~self.keep)
        self.head = np.flatnonzero(self.keep)
        self.body.flags.writeable = self.head.flags.writeable = False
        self.rest = self.v[self.head].astype('d')
        self.rest.flags.writeable = False

    def assert_intact(self):
        for k in ('v', 'faces', 'uv', 'ids'):
            if fingerprint(getattr(self,k)) != self.meta['fingerprint'][k]:
                raise ValueError('Altered source array '+k)
        expected, = [v['digest'] for v in self.meta['maps'].values() if v['space']=='sRGB']
        if hashlib.sha256(self.albedo.read_bytes()).hexdigest() != expected:
            raise ValueError('Altered source albedo')

    def manifest(self):
        return dict(source=self.meta['sha256'], actor=self.name,
                    protected=len(self.head), body=len(self.body),
                    rest=fingerprint(self.v[self.head]), region=fingerprint(self.keep),
                    immutable=self.meta['fingerprint'], textures=self.meta['maps'])

    def assemble(self, body, placement):
        if body.shape != (len(self.body), 3) or not np.isfinite(body).all():
            raise ValueError('Invalid body result')
        full = np.empty(self.v.shape, 'd')
        full[self.body] = body
        full[self.head] = transform(self.rest, check_rigid(placement))
        return full

    def audit(self, full, placement, raster=False):
        """Compare every protected sample with the source in local space.

        The optional second pass inspects final float32 raster input. Native
        doubles are also checked independently, prior to raster quantization.
        """
        m = check_rigid(placement)
        if full.shape != self.v.shape:
            raise ValueError('Incomplete actor')
        local = (full[self.head]-m[:3, 3]) @ m[:3, :3]
        diff = local - self.v[self.head]
        worst = float(np.sqrt(np.max(np.einsum('ij,ij->i', diff, diff))))
        if not np.isfinite(worst) or worst > (5e-7 if raster else 1e-11):
            raise ValueError('Head-local source mismatch %.10g' % worst)
        return worst


class ApprovedVault(Source):
    """Special case for the approved game sculpt. No sculpt operations.

    The archived renderer's neutral buffer must match the editable R16 key,
    with the same UV buffer, topology and shader images. Earlier meshes
    and alternative head variants cannot be used as replacements.
    """
    def __init__(self, masters):
        self.name = 'Vault'
        self.root = Path(masters)
        frozen = {line.split('  ',1)[1]:line.split('  ',1)[0]
                  for line in (self.root/'SOURCE.sha256').read_text().splitlines()}
        paths = ['registered/Vault-skin.npz', 'registered/Vault-scene.json',
                 'inputs/Vault-R16.blend',
                 *['kit/surfaces/'+k+'.png' for k in ['albedo','material','relief']]]
        self.frozen = {path:frozen[path] for path in paths}
        self.verify_files()
        scene = json.loads((self.root/paths[1]).read_text())
        geo = scene['geometry']['Vault']
        maps = {k:{'digest':v['payload'],'size':v['size'],'space':v['color']}
                for k,v in scene['images'].items() if k in ['albedo.png','material.png','relief.png']}
        if len(maps)!=3 or any(self.frozen['kit/surfaces/'+k]!=m['digest'] for k,m in maps.items()):
            raise ValueError('Original packed surfaces differ from the renderer')
        with np.load(self.root/paths[0]) as arrays:
            for k in ['v','faces','uv']:
                a = np.ascontiguousarray(arrays[k])
                a.flags.writeable = False
                setattr(self,k,a)
        self.meta = dict(sha256=self.frozen[paths[2]], maps=maps,
                         fingerprint=dict(v=geo['keys']['R16 · Elastic inseam']['positions'],
                                          faces=geo['faces'], uv=geo['uv']['UVMap']))
        self.assert_intact()
        self._partition()

    def verify_files(self):
        for path,want in self.frozen.items():
            with (self.root/path).open('rb') as f:
                actual = hashlib.file_digest(f,'sha256').hexdigest()
            if actual != want:
                raise ValueError('Unverified Vault source '+path)

    def assert_intact(self):
        for k,expected in self.meta['fingerprint'].items():
            if fingerprint(getattr(self,k))!=expected:
                raise ValueError('Vault neutral buffer differs from R16 '+k)
