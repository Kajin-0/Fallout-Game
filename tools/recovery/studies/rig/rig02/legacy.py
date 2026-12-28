"""Prepare reference strips exactly as in Rig 01. Never cut or recolor a boot."""
from common import *
sys.path.append(str(ONE))
from bundle import tiles_v9
from PIL import Image
import numpy as np
import base64,io
def load(work,prior):
    dest=work/'legacy'
    dest.mkdir(parents=True,exist_ok=True)
    data=read(prior/'atlases/points.json')
    data.update(v9=read(ONE/'v9-soles.json'))
    save(dest/'points.json',data,None)
    for d in HEAD:
        payload=base64.b64decode(tiles_v9(d))
        (dest/('v9-'+d+'.webp')).write_bytes(payload)
        # Check alpha and all color wherever a pixel is visible.
        im=Image.open(io.BytesIO(payload)).convert('RGBA')
        orig=Image.open(ROOT/'dist/art'/('courier-'+d.lower()+'.webp')).convert('RGBA')
        for i in range(9):
            u=i%8*320;v=i//8*272
            a=np.array(im.crop((i*320,0,(i+1)*320,272)))
            b=np.array(orig.crop((u,v,u+320,v+272)))
            assert np.array_equal(a[:,:,3],b[:,:,3]) and np.array_equal(a[a[:,:,3]>0],b[b[:,:,3]>0])
        for s in ['armor','blue']:
            label=s+'-'+d+'.webp'
            (dest/label).write_bytes((prior/'atlases'/label).read_bytes())
    print('Verified 54 v9 tiles. Copied 108 unchanged Rig 01 placements.')
if __name__=='__main__':load(*map(Path,sys.argv[1:3]))
