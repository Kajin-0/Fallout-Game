"""Run once with a fresh private output directory, after freezing the models."""
from pathlib import Path
import json
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from reference import export

if __name__ == '__main__':
    trial=json.loads(Path(__file__).with_name('trial.json').read_text())
    export(*map(Path,sys.argv[1:]),sites=[s[0] for s in trial['known']+trial['fresh']])
