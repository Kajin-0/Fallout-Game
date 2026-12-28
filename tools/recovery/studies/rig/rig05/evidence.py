"""Immutable earlier scores and rig03 score definitions, used on actual RGBA."""
import sys,json,hashlib,math,os
from pathlib import Path
from functools import lru_cache
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage as nd
from kinematics import *
R=Path(__file__).resolve().parent
B=R.parents[1]
sys.path.insert(0,str(R.parent/'rig01'))
sys.path.insert(0,str(R.parent/'rig03'))
import score as locked
from surface import Front
# Prefer this package again after loading the two archived modules.
sys.path.insert(0,str(R))
def read(p):return json.loads(Path(p).read_text())
def save(p,d):
 p=Path(p);p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,indent=1,allow_nan=False)+'\n')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
cfg=read(R/'data/stage.json')
W=R.parent/'rig04/data/walk'
old=read(W/'history.json')
CAMS=VIEWS.copy()
for j,d in enumerate(BEARINGS):CAMS[j,:2,3]+=cfg['walk']['marks'][d]
keys=[d+str(i+1) for d in BEARINGS for i in range(8)]
def allposes():return [(k,k[:-1],int(k[-1])-1) for k in keys]
@lru_cache(None)
def ref(k):return locked.walk(k[:-1],int(k[-1])-1)
@lru_cache(None)
def atlas(n):return Image.open(W/(n+'.png')).convert('RGBA')
@lru_cache(None)
def frame(n,k):
    x=(int(k[-1])-1)*320;y=BEARINGS.index(k[:-1])*272
    return atlas(n).crop((x,y,x+320,y+272))
def mask(im):return locked.mask(im)
def iou(a,b):return float(np.sum(a&b)/np.sum(a|b))
def check():
    assert sha(B/'references/actors/walk-detail.webp')=='3d263587d2c3e03520c4b3fd68d6bfbb9631865bfb7540b7702f597e747aeac9'
    for n,key in [('rig','old'),('played','direct')]:
        q=[iou(mask(ref(k)[0]),mask(frame(n,k))) for k in keys]
        assert max(abs(v-old[key][k]) for k,v in zip(keys,q))<1e-12
        print(n,np.mean(q),'SE3',old[key]['SE3'])
    print('Rig 03 landmarks',np.mean([np.linalg.norm(np.subtract(old['points'][k][n][:2],ref(k)[1][n][:2])) for k in keys for n in old['common'][k]]))
if __name__=='__main__':check()
