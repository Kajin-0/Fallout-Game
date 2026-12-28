"""One degree per frame. Camera, lamps, bind and shared rest body remain fixed."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from stage import *
args=sys.argv[sys.argv.index('--')+1:]
destination=Path(args[0]);destination.mkdir(exist_ok=True,parents=True)
# The local bind checksum prevents resuming into an unrelated turntable.
act('C');view('SE')
source=sha(bpy.data.filepath)
settings=dict(source=source,mats=geom().round(7).tolist(),resolution=[768,1104],ppm=480,
         samples=32,angles=list(range(30,390)),fps=50,seed=7)
meta=destination/'index.json'
if meta.is_file():assert read(meta)==settings
else:save(meta,settings)
configure(custom=dict(width=256,height=368,ppm=160,floor=[128,326]),factor=3)
for i,angle in enumerate(settings['angles']):
    name=destination/('%03d.png'%i)
    if name.is_file():continue
    view(angle)
    p=destination/'temp.png'
    render(p,settings['samples']);p.replace(name)
