"""Offline location study. Outputs include private records. Use a fresh workspace."""
from pathlib import Path
import argparse
import os
import subprocess
import sys

root = Path(__file__).resolve().parent
ap = argparse.ArgumentParser(description=__doc__)
for name in ['archive', 'ce_src', 'kit', 'out']:
    ap.add_argument(name, type=Path)
arg = ap.parse_args()
(arg.out/'metrics').mkdir(parents=True)
env = dict(os.environ, M=str(root.parents[1]/'mapper'), CE=str(arg.ce_src.resolve()),
           DAT=str(arg.archive.resolve()), K=str(arg.kit.resolve()), S=str(arg.kit.resolve()/'survey/sites'),
           E=str(arg.out.resolve()), PYTHONDONTWRITEBYTECODE='1')
for program in ['census.py','scripts.py','route.py','bounds.mjs','fixtures.py']:
    exe = 'node' if program.endswith('.mjs') else sys.executable
    subprocess.run([exe, root/program], env=env, check=True)
