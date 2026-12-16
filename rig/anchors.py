"""Project physical landmarks for each exposure. Run on the final .blend."""
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
import bpy, json

scene=bpy.context.scene
def mark(joint, offset=(0,0,0)):
    pos=scene.objects[joint].matrix_world @ Vector(offset)
    v=world_to_camera_view(scene,scene.camera,pos)
    return [round(448*v.x,3),round(336*(1-v.y),3)]

poses=[]
for f in range(1,229):
    scene.frame_set(f)
    poses.append(dict(root=mark('root'), belt=mark('pelvis',(0,0,.195)),
                      cap=mark('helmet',(0,0,.11)),
                      knees=[mark('shin'+s) for s in 'LR'],
                      treads=[mark('boot'+s,(0,0,-.145)) for s in 'LR']))
Path(__file__).with_name('anchors.json').write_text('[\n'+',\n'.join(json.dumps(k) for k in poses)+'\n]\n')
