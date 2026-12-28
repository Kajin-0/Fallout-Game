"""Cold render of registered views or turntable, entirely from the saved pose."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from stage import *
out,passname,factor,spp,*angles=sys.argv[sys.argv.index('--')+1:]
out=Path(out);act('C')
if passname=='clay':
    clay=bpy.data.materials.get('04 • clay')
    if clay is None:
        clay=bpy.data.materials.new('Preview clay');clay.diffuse_color=(.36,.355,.332,1);clay.roughness=.66
    sc.view_layers[0].material_override=clay
configure(factor=float(factor))
for d in angles or dirs:
    view(d if d in yaw else float(d))
    render(out/(d+'.png'),int(spp))
