"""Crop the full camera field without changing the projection."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'rig06'))
from build import *
show('human');act('01');configure('human',9);view('SE')
r=sc.render;r.use_border=True;r.use_crop_to_border=True
r.border_min_x=.403;r.border_max_x=.597;r.border_min_y=.74;r.border_max_y=.935
render(Path(bpy.data.filepath).parent/'portrait.png',28)
