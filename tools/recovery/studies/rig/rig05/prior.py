"""Read-only gray baseline taken from the archived file."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
p=Path(sys.argv[sys.argv.index('--')+1])
act('C')
view('SE')
export_mesh(p,'suit')
np.save(p/'standing.npy',geom())
save(p/'meta.json',describe())
