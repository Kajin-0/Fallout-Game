"""Trim each drawing with a transparent guard. No pivot changes or resizing.
Strips can be packed as soon as a Blender job finishes a step.
"""
from common import *
from functools import lru_cache
import numpy as np
from PIL import Image
import io
def pack(path,dest,quality=94,lossless=False):
    data=read(path/'done.json');clip=data['clip'];out=dest/data['look']
    out.mkdir(parents=True,exist_ok=True)
    key=clip['key'];asset=out/(key+'.webp')
    frames=data['frames']
    imgs=[];locations=[];bleed=2
    for row in frames:
        a=Image.open(path/f"{row['time']:03}.png").convert('RGBA')
        x,y,r,b=a.getbbox()
        if (min(x,y,a.width-r,a.height-b)<1):raise RuntimeError((path,x,y,r,b))
        crop=(x-bleed,y-bleed,r+bleed,b+bleed)
        imgs.append(a.crop(crop));locations.append([x-bleed,y-bleed,r-x+2*bleed,b-y+2*bleed])
    # Equal stride, even coordinates. Guard at the edges also isolates chroma.
    w,h=[2*math.ceil(max(loc[j] for loc in locations)/2) for j in (2,3)]
    n=min(8,len(imgs));atlas=Image.new('RGBA',(w*n,h*math.ceil(len(imgs)/n)))
    for j,im in enumerate(imgs):atlas.paste(im,(j%n*w,j//n*h))
    atlas.save(asset,'WEBP',quality=quality,lossless=lossless,method=2,exact=False)
    test=Image.open(asset).convert('RGBA')
    metrics=[]
    for j,a in enumerate(imgs):
        x=j%n*w;y=j//n*h;b=test.crop((x,y,x+a.width,y+a.height))
        q=np.array(a,dtype='int16');r=np.array(b,dtype='int16')
        assert np.array_equal(q[:,:,3],r[:,:,3])
        mask=q[:,:,3]>=128
        delta=(q[:,:,:3]-r[:,:,:3])[mask].astype('float32')
        mse=float(np.mean(delta**2))
        metrics.append([round(10*math.log10(255**2/max(1e-9,mse)),3),round(float(abs(delta).mean()),3)])
    info=dict(clip=clip,file=str(asset.relative_to(dest)),width=w,height=h,cols=n,atlas=atlas.size,boxes=locations,
        ms=[v['time'] for v in frames],bytes=asset.stat().st_size,sha256=sha(asset),alphaMaxError=0,psnrMae=metrics,lossless=lossless,
        quality=quality,renderSeconds=data['renderSeconds'],samples=data['samples'],wallSeconds=data.get('wallSeconds'),cpuSeconds=data.get('cpuSeconds'))
    save(out/(key+'.json'),dict(info=info,frames=frames),None)
    return info
def combine(dest,source='config.json'):
    cfg=read(source)
    m=dict(version='02',action='02  /  Pump 07 · shared step',tile=cfg['camera']['tile'],referenceTile=[320,272],pivot=[160,261],body=202,floor=[160,245],
        camera=cfg['camera'],timing=cfg['timing'],looks=['armor','blue'],headings=HEAD,guard=2,
        usage='key = w (step), s (first step), r (click during gather, 0 to 50 ms, then use w), e (gather), i (idle) + 3-digit height + incoming + outgoing + support (0=L,1=R). Idle and gather are shared across heights. Source rect [column × width, row × height, box.w, box.h]. Restore at box.x, box.y. All distances in source pixels.',
        units='Unscaled PNG tile coordinates. Project to world with h / 202 after subtracting pivot, then add h × .055 on Y. See runtime.js.',
        strips={},base=[],rigSha256=sha(source))
    for path in sorted(dest.glob('*/*.json')):
        d=read(path);info=d['info'];key=info['clip']['key']
        s=path.parent.name;clip=info['clip']
        m['strips'][s+'/'+key]=info
        if key[0]=='i' or key[:4]=='w148' and key[4]==key[5]:
            for t in info['ms']:
                if t%20==0:m['base'].append([s,key,t])
    strips=list(m['strips'].values());q=np.array([e for k in strips for e in k['psnrMae']])
    m['summary']=dict(strips=len(strips),placements=len(q),base=len(m['base']),webpBytes=sum(i['bytes'] for i in strips),
      psnrMinMedianMax=np.percentile(q[:,0],[0,50,100]).tolist(),maxRgbMae=float(q[:,1].max()),alphaMaxError=0,
      wallSeconds=sum((i['wallSeconds'] or 0) for i in strips),cpuSeconds=sum((i['cpuSeconds'] or 0) for i in strips),renderSeconds=sum(i['renderSeconds'] for i in strips),eagerDecodedBytes=sum(math.prod(i['atlas'])*4 for i in strips))
    print(m['summary'])
    save(dest/'manifest.json',m,None)
    return m
@lru_cache(12)
def decode(path):
    return Image.open(path.with_suffix('.webp')).convert('RGBA'),read(path.with_suffix('.json'))
def get(folder,suit,key,t):
    im,d=decode(Path(folder)/'atlases'/suit/key)
    info=d['info'];i=info['ms'].index(t)
    u=i%info['cols']*info['width'];v=i//info['cols']*info['height']
    x,y,w,h=info['boxes'][i]
    res=Image.new('RGBA',(320,320))
    res.paste(im.crop((u,v,u+w,v+h)),(x,y))
    return res,d['frames'][i]['markers']
def all_files(folder,out,quality=94):
    dest=out/'atlases'
    for i,path in enumerate(sorted((folder/'images').glob('*/*/done.json'))):
        asset=dest/path.parent.parent.name/(path.parent.name+'.json')
        if asset.exists() and asset.stat().st_mtime>path.stat().st_mtime and read(asset)['info']['quality']==quality:continue
        info=pack(path.parent,dest,quality)
        if i%25==0:print('PACK',i,info['file'],info['bytes'],flush=True)
    return combine(dest)
if __name__=='__main__':all_files(Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 94)
