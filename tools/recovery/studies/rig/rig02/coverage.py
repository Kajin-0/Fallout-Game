"""Projected contribution of each evaluated mesh in the locked shoulder band.
Also reads the original Blender scene directly, without saving it.
"""
from pathlib import Path
import bpy,sys,json,math
import numpy as np
def measure(rig,cols,apply):
    test={}
    for suit in ['armor','blue']:
        for d in (('SE',) if suit=='armor' else ('NE','SW')):
            apply(suit,d)
            control=rig.matrix_world
            dep=bpy.context.evaluated_depsgraph_get()
            rows=[]
            for ob in cols[suit].objects:
                part=ob.evaluated_get(dep)
                verts=np.empty(len(part.data.vertices)*3,dtype=np.float32)
                part.data.vertices.foreach_get('co',verts)
                xyz=verts.reshape(-1,3)
                a=np.asarray(control)
                xyz=xyz@a[:3,:3].T+a[:3,3]
                x=160-104*xyz[:,0];y=245+104*(.382683432*xyz[:,1]-.92387953*xyz[:,2])
                inband=(72<=y)&(y<109)
                if not inband.any():continue
                edge=np.nonzero(inband)[0][[np.argmin(x[inband]),np.argmax(x[inband])]]
                rows.append(dict(name=ob.name,xRange=[float(x[inband].min()),float(x[inband].max())],
                   y=y[edge].tolist(),rest=[list(ob.data.vertices[int(i)].co) for i in edge]))
            test[suit+'-'+d]=rows
    return test
if __name__=='__main__':
    dest=Path(sys.argv[sys.argv.index('--')+1]);scene=bpy.context.scene
    rig,=[o for o in scene.objects if o.type=='ARMATURE']
    cols={key:next(c for c in scene.collection.children if c.name.startswith(pfx)) for key,pfx in [('armor','A '),('blue','B ')]}
    def neutral(suit,d):
        for k,col in cols.items():col.hide_render=col.hide_viewport=k!=suit
        scene.frame_set(1);rig.rotation_euler.z=math.radians({'NE':150,'SW':-30,'SE':30}[d])
        bpy.context.view_layer.update()
    dest.write_text(json.dumps(measure(rig,cols,neutral),indent=1))
