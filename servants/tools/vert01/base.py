"""Shared readers for private measurement tables. Run via study.py."""
import collections, csv, hashlib, json, math, os
from pathlib import Path

E = Path(os.environ['E'])
S = Path(os.environ['S'])

def read(path):
    return json.loads(path.read_bytes())

def rows(path):
    with open(path, newline='') as fp:
        return list(csv.DictReader(fp))

def write(name, data):
    with (E/'metrics'/f'{name}.csv').open('w', newline='') as fp:
        out = csv.DictWriter(fp, fieldnames=list(data[0]))
        out.writeheader()
        out.writerows(data)
