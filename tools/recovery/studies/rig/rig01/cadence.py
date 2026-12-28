"""Optional screen test, sampled directly from the delivered 50 Hz scene.
Render-once evidence for the movie only, never additional atlas placements."""
import bpy,json,sys
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
stats=json.loads((out/'sampling.json').read_text())['worst148']
assert stats['32']['rootPeak60Hz']<stats['8']['rootPeak60Hz']/2
assert stats['32']['peakBoundaryPx']<stats['8']['peakBoundaryPx']/2
target=out/'probe';target.mkdir(exist_ok=True)
scene=bpy.context.scene
rig,=[o for o in scene.objects if o.type=='ARMATURE']
rig.rotation_euler.z=1.5707963267948966
scene.cycles.samples=32
scene.render.threads_mode='FIXED';scene.render.threads=4
for n in range(32):
    scene.frame_set(5+n)
    scene.render.filepath=str(target/f'{n:02d}.png')
    bpy.ops.render.render(write_still=True)
