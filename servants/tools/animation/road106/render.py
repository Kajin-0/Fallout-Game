from pathlib import Path
import os,sys,json
tmp=Path(os.environ['T']);sys.path.insert(0,'scripts')
src=Path('scripts/raster.py').read_text().split('tag=sys.argv[1]')[0].replace('(96,576)','(192,1152)').replace('6,96,96,4','6,192,192,4').replace('96,576,4','192,1152,4')
exec(src)
tag='K'
for r in load(tmp/'plan.json'):
 i=r['id']
 frame(i,4).save(tmp/f'out{i}.png')
 if i%10==0: print(i,flush=True)
