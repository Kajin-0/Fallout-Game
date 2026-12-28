"""Mechanical return hinges for the two upper-leg guards.
The original vertices, bone lengths, and 27-bone driver are unchanged.
Both auxiliaries share the knee point with the existing upper leg and
follow that chain. No stretch or per-drawing offsets.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
def topology():
    h=hashlib.sha256()
    for ob in sorted((o for o in sc.objects if o.type=='MESH'),key=lambda o:o.name):
        data=ob.data;data.calc_loop_triangles()
        for refs,prop,q in [(data.polygons,'loop_total',1),(data.loops,'vertex_index',1),(data.loop_triangles,'vertices',3)]:
            a=np.empty(len(refs)*q,np.int32);refs.foreach_get(prop,a);h.update(a.tobytes())
    return h.hexdigest()
