"""Immutable weapon-local surfaces, keyed solely by visual. All dimensions in metres.
The R16 Vault authorship selects the refined profiles. Never pass an actor, size
or gameplay class into the render bank. Variants retain their game and sound IDs.
"""
from functools import lru_cache
import numpy as np
import hashlib
import props

FAMILY=props.FAMILY
# Measured directly from the retained source, before any new attachments.
EXPECTED={
 'pistol':('2854aa89a6a4b3b99a410ffaed7300226f7c0d1a1a85f60127ea3fcb8f90f90c',
           '2bb1e1f1f0a68374f6603efb821c0e3f1919c6325994163ecc628958b9a2c065',
           'bba9bde763aab3b4631cfe552b1b77d3be2e7aec09d6620dc005b610ed6db963'),
 'huntingRifle':('8d537062a003c208899c050ea005fed0c32c4a4ac9c25872ea39ddae995e8483',
                 'ddd7a094fd224843138937e4c699bdf0378f0ea35e1f373618766a8c3cef7cef',
                 'bf97dae18987327dabdb1e76a9638073900c26a346d3c04a4fe00938030befaa'),
 'smg10':('11e615bc5c41c9ee11cf883a55bc6391ae852616b23dca80c8105cf8175d3290',
          'bacc7f3cee58333c997cf4bd18630e1111870dea6b12853107f000fd72be3ecc',
          'a810f7471f9ee7f598e8bf6426560f37ae970e730a33bd97d573427e316e8f64'),
 'spear':('05af93779473082808bb93a53dd885d562ebbaee33c5a7c35f4630c1b34b7a25',
          '452fe16c2dba8006def9494a974390348e46e434af40eb425416cd9321379ac2',
          '13923f843437bbf5dc54ca5cf99e4185e3609e74c8f04424c20bde6fd5b8aafc')}
def digest(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
def fingerprints(surface):
    v,t,c=surface
    return tuple(map(digest,(v,t,c,np.ptp(v,axis=0).astype('<f4'))))
@lru_cache(maxsize=4)
def _visual(key):
    mesh=props.model(key)
    if fingerprints(mesh)[:3]!=EXPECTED[key]:raise ValueError('Wrong weapon surface: '+key)
    for a in mesh:a.setflags(write=False)
    return mesh
def model(item):return _visual(FAMILY[item])
def place(item,p,D):
    v,f,c=model(item)
    if np.max(abs(D.T@D-np.eye(3)))>1.e-5 or np.linalg.det(D)<.99999:
        raise ValueError('Attachment must be rigid and right-handed')
    if np.count_nonzero(p)==0 and np.array_equal(D,np.eye(3)):return v,f,c
    return v@D.T+p,f,c
