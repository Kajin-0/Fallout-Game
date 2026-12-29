"""Shared lossless atlas packing. No rig or project initialization."""
import hashlib
from PIL import Image


def pack(target,samples,width=2920):
    """Stable shelf order with a transparent margin and lossless validation."""
    planned=[]
    x=y=height=0
    seen={}
    repeated=[]
    for i,(info,im) in sorted(enumerate(samples),key=lambda item:-item[1][1].height):
        signature=hashlib.sha256(im.tobytes()).hexdigest()
        k=(*im.size,signature)
        if k in seen:
            info.update(rect=seen[k][0])
            repeated.append([i,seen[k][1]])
            continue
        w,h=im.width+8,im.height+8
        if w>width:
            raise ValueError('Raster exceeds width')
        if x+w>width:
            x,y,height=0,y+height,0
        rect=[x+4,y+4,im.width,im.height]
        info.update(rect=rect)
        planned.append((rect,im))
        seen[k]=rect,i
        x+=w
        height=max(height,h)
    W=max(r[0]+r[2]+4 for r,_ in planned)
    H=y+height
    assert max(W,H)<=8192,(target,W,H)
    canvas=Image.new('RGBA',(W,H))
    for r,im in planned:
        canvas.paste(im,tuple(r[:2]))
    temp=target.with_suffix('.part.webp')
    canvas.save(temp,'WEBP',lossless=True,method=1,exact=True)
    with Image.open(temp) as check:
        if check.convert('RGBA').tobytes()!=canvas.tobytes():
            raise ValueError('Lossless roundtrip changed image')
    temp.replace(target)
    return dict(file=target.name,sha256=hashlib.sha256(target.read_bytes()).hexdigest(),bytes=target.stat().st_size,
                size=[W,H],repeats=repeated,unique=len(planned),cells=len(samples))
