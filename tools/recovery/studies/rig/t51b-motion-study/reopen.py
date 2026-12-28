import bpy,sys,json
from pathlib import Path
sys.path.insert(0,str(Path.cwd()))
import motion as m
s=m.scene
print('Range',s.frame_start,s.frame_end, 'FPS',s.render.fps, 'camera',s.camera.data.type, 'selected',m.rig.animation_data.action.name)
for a in bpy.data.actions:
 print(a.name, len(a.fcurves))
print('packed reference',[(im.name,im.packed_file.size) for im in bpy.data.images if im.packed_file])
print('tracks',[(m.name,m.frame) for m in s.timeline_markers])
assert s.frame_start==1 and s.frame_end==32
assert s.render.fps==50 and s.camera.data.type=='ORTHO'
a,b,c=sorted(bpy.data.actions,key=lambda act:act.name)
assert len(m.P)==27 and len(b.fcurves)==69
assert any(im.packed_file and im.packed_file.size==35566 for im in bpy.data.images)
m.verify(a,b)
J=json.loads(Path("motion-metrics.json").read_text())
assert J['keyMatrixMax']==0 and J['closureMatrixMax']==0
assert max(abs(min(hold['z'])) for hold in J['samples'])<.001
print('Reopened pose, timing, foot height and loop checks passed.')
