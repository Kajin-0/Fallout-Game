"""Restore regression inputs from the read-only baseline runtime index."""
import os,json
from pathlib import Path
dest=Path(os.environ['O'])
source=(Path(os.environ['W9'])/'engine/frames.js').read_text()
assert Path('engine/frames.js').read_text().startswith(source.rstrip())
def table(k):
 return json.JSONDecoder().raw_decode(source.split('const '+k+'=')[1])[0]
sheets=table('humanSheets')
for k,n in [('humanLayers','layers'),('humanFrames','table')]:
 v=table(k)['Vault']
 for clip in ([v] if k=='humanFrames' else v.values()):
  for poses in clip.values():
   for r in ([r for rows in poses for r in rows] if k=='humanFrames' else poses):
    r[0]=Path(sheets[r[0]]).name
 (dest/('Vault-'+n+'.json')).write_text(json.dumps(v))
