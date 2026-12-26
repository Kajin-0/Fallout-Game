"""Read controller F-curves from an accepted private Blender copy.

This never changes the active action, current frame or mesh. Non-body
channels are recorded only to document the pre-existing source. In particular
the original rat jaw is not an editable A01 control.
"""
from pathlib import Path
import json
import sys
import hashlib
import bpy
import numpy as np
from mathutils import Matrix,Quaternion,Vector


def record(arm,action,order):
    curves={(c.data_path,c.array_index):c for c in action.fcurves}
    matrices=[]
    lo,hi=map(int,action.frame_range)
    for frame in range(lo,hi+1):
        target={}
        while len(target)<len(order):
            size=len(target)
            for name in order:
                bone=arm.data.bones[name]
                parent=bone.parent
                if name in target or parent and parent.name not in target:continue
                p=arm.pose.bones[name]
                assert not p.constraints and p.rotation_mode=='QUATERNION'
                def channel(prop,n):
                    path=p.path_from_id(prop)
                    return tuple(curves[path,i].evaluate(frame) for i in range(n))
                r=Quaternion(channel('rotation_quaternion',4))
                if abs(r.magnitude-1.)>.00003:raise ValueError('Invalid rotation')
                t=Vector(channel('location',3))
                if (p.path_from_id('scale'),0) in curves:raise ValueError('Unexpected scale key')
                local=Matrix.Translation(t)@r.normalized().to_matrix().to_4x4()
                world=bone.matrix_local@local@bone.matrix_local.inverted()
                target[name]=target[parent.name]@world if parent else world
            if len(target)==size:raise ValueError('Incomplete parent list')
        matrices.append(np.array([np.array(target[k]) for k in order]))
    return np.stack(matrices)


def export(directory,key):
    out=Path(directory)
    model=Path(bpy.data.filepath)
    ref=json.loads((out/(key+'-bind.json')).read_text())
    with model.open('rb') as f:
        assert hashlib.file_digest(f,'sha256').hexdigest()==ref['sha256']
    arm,=[ob for ob in bpy.context.scene.objects if ob.type=='ARMATURE']
    assert np.allclose(arm.matrix_world,np.eye(4))
    order=ref['groups']
    assert set(order)==set(ref['rest'])
    bank={}
    mapping={}
    for action in bpy.data.actions:
        source=record(arm,action,order)
        if key=='VaultFemale':
            name='Walk' if 'Walk' in action.name else 'Punch'
            if name=='Walk':
                assert np.max(abs(source[-1]-source[0]))<1.e-5
                source=source[:8]
            bank[name]=source
            mapping[name]=[action.name,1,len(source)]
        else:
            table={'Dog':dict(Idle=8,Walk=8,Run=8),'Rat':dict(Idle=8,Walk=5,Bite=4,Hit=3,Fall=6)}[key]
            left=0
            for name,count in table.items():
                bank[name]=source[left:left+count]
                mapping[name]=[action.name,left+1,left+count]
                left+=count
            assert left==len(source)
    hierarchy={b.name:b.parent.name if b.parent else None for b in arm.data.bones}
    meta=dict(actor=key,origin=ref['sha256'],names=order,parent=hierarchy,
              controls=mapping,mode='archive only',geometry='disabled',head='rigid only',
              inherited_facial_channels=[n for n in order if n in {'jaw'}])
    np.savez(out/(key+'-controls.npz'),**bank)
    (out/(key+'-controls.json')).write_text(json.dumps(meta,indent=1)+'\n')
    print('CONTROLS',key,{k:len(a) for k,a in bank.items()},len(order),flush=True)


if __name__=='__main__':
    export(*sys.argv[sys.argv.index('--')+1:])
