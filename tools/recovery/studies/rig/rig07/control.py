"""Color control from the frozen Rig 06 shirt and studio. No saves to source."""
from pathlib import Path
import sys,os
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'rig06'))
from build import *
show('human');act('01');configure('human',2)
for d in dirs:
 view(d);render(Path(os.environ['TMPDIR'])/'control'/(d+'.png'),14)
