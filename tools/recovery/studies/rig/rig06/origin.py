"""Read the actual packed control once, without saving to its source."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
where=Path(sys.argv[-1])
assert sha(bpy.data.filepath)=='ddf02e5fe8fd61cd8fb0cefea1e45393febe044604e95844a3191aa3e8fc4a7f'
for look,layers in [('body',{'05'}),('human',HUMAN),('suit',SHELL)]:
 export_mesh(where,look,layers)
 if look!='body':save(where/(look+'.json'),read(ROOT/('../rig05/data/'+look+'-fit.json'))['pose'])
