"""Check proportional width in the shoulder band at the same six camera azimuths."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
rows={}
for d,v in json.loads(Path('views.json').read_text())['views'].items():
 a=np.asarray(Image.open('plates/'+d+'-stand.png'))[:,:,3]>=128
 yy,xx=np.where(a)
 h=int(yy.max()-yy.min()+1)
 band=(yy>=yy.min()+h*.09)&(yy<yy.min()+h*.255)
 w=int(np.ptp(xx[band])+1)
 rows[d]=dict(projectedRigHeight=h,rigSpan=w,rigRatio=round(w/h,4),artRatio=v['shoulderRatio'],gapPoints=round((w/h-v['shoulderRatio'])*100,2))
print(json.dumps(rows,indent=2))
