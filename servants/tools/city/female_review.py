"""Private side-by-side review. Only this stage reads the motion guides."""
import os
import json
import subprocess
import io
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage

F,O=(Path(os.environ[v]) for v in ('F','O'))
ROOT=Path(__file__).resolve().parents[2]
DATA=json.loads((F/'Original.json').read_text())
BLUE=Image.open(F/'Original.webp').convert('RGBA')
OLIVE=Image.open(ROOT/'art/city/Vault13Female.webp').convert('RGBA')
LIVE=json.loads((ROOT/'engine/city-data.js').read_text().split('const cityFrames=')[1].strip()[:-1])['Vault13Female']
HEADINGS=['NE','E','SE','SW','W','NW']
font=ImageFont.truetype('DejaVuSans.ttf',17)
title=ImageFont.truetype('DejaVuSans-Bold.ttf',21)
report={}


def reference(clip,n):
    image=Image.open(O/('Female_Human_Vault_13_'+clip.title()+'.webp'))
    a=np.array(image)
    h,w=a.shape[:2]
    lab,count=ndimage.label(a[:,:,3]>0,np.ones((3,3)))
    main=np.flatnonzero(np.bincount(lab.ravel())>200)[1:]
    assert len(main)==n*6
    core=np.isin(lab,main)
    y,x=np.nonzero((lab!=0)&~core)
    nearest=ndimage.distance_transform_edt(~core,return_distances=False,return_indices=True)
    lab[y,x]=lab[tuple(nearest[:,y,x])]
    boxes=ndimage.find_objects(lab)
    refs={}
    info=[]
    total=0
    for k in main:
        sy,sx=boxes[k-1]
        r=int((sy.start+sy.stop)*3/h)
        i=int((sx.start+sx.stop)*n/(2*w))
        assert (i,r) not in refs
        pixels=a[sy,sx].copy()
        pixels[lab[sy,sx]!=k]=0
        total+=np.count_nonzero(pixels[:,:,3])
        refs[i,r]=Image.fromarray(pixels)
        info.append(dict(index=i,direction=HEADINGS[r],box=[sx.start,sy.start,sx.stop,sy.stop],
            spill=sx.start<i*w/n or sx.stop>(i+1)*w/n or sy.start<r*h/6 or sy.stop>(r+1)*h/6,
            edge=min(sx.start,sy.start,w-sx.stop,h-sy.stop)==0))
    assert total==np.count_nonzero(a[:,:,3])
    report[clip]=dict(guidePixels=int(total),spill=sum(v['spill'] for v in info),
                      edge=sum(v['edge'] for v in info),cells=info)
    return refs


def paste(frame,pic,cx,cy,scale,offset=None,maxsize=None):
    if maxsize:
        scale=min(scale,maxsize[0]/pic.width,maxsize[1]/pic.height)
    ox,oy=offset or (pic.width/2,pic.height/2)
    x,y=round(cx-ox*scale),round(cy-oy*scale)
    new=pic.resize((round(pic.width*scale),round(pic.height*scale)),Image.Resampling.LANCZOS)
    assert x>=0 and y>=0 and x+new.width<=frame.width and y+new.height<=frame.height,(x,y,new.size)
    frame.paste(new,(x,y),new)


def render(clip,i,refs,dirs,zoom):
    cw=376 if zoom else 216
    height=625 if zoom else 350
    columns=2 if zoom else 3
    stride=cw*3+8
    step=height+58
    out=Image.new('RGB',(columns*stride+8,(len(dirs)//columns)*step+58),'#252524')
    draw=ImageDraw.Draw(out)
    draw.text((18,12),clip.upper()+'    /    '+('DETAIL     ⅓ SPEED' if zoom else 'SIX ANGLES'),font=title,fill='#f3d6a1')
    n=len(LIVE[clip])
    draw.text((out.width-185,15),'KEY   %02d  /  %02d'%(i+1,n),font=font,fill='#e6dfd6')
    for j,d in enumerate(dirs):
        x=j%columns*stride+8
        y=j//columns*step+50
        draw.rectangle((x,y,x+cw*3-1,y+step-9),fill='#a09687')
        draw.rectangle((x,y,x+cw*3-1,y+39),fill='#4b4641')
        for col,label in enumerate([HEADINGS[d]+'    GUIDE','3D    /    ORIGINAL','IN GAME']):
            draw.text((x+col*cw+12,y+10),label,font=font,fill='#f2e9d8')
        # No action-dependent resizing of the 3D poses. Each direction uses
        # the same pivot interval through the cycle, including the extended fist.
        base=(height-14)/446
        k=(1.09 if clip=='punch' else .96)*(1.74 if zoom else 1)
        ref=refs[i,d]
        paste(out,ref,x+cw/2,y+40+height/2,k,maxsize=(cw-6,height-6))
        for col,(page,bank,ppm) in enumerate([(BLUE,DATA['clips'],210),(OLIVE,LIVE,153)],1):
            rows=[p[d][0] for p in bank[clip]]
            left=max(r[4] for r in rows)
            right=max(r[2]-r[4] for r in rows)
            scale=min(base*210/ppm,(cw-8)/(left+right))
            u,v,w,h,px,py=rows[i]
            pic=page.crop((u,v,u+w,v+h))
            origin=x+cw*(col+.5)+(left-right)*scale/2
            baseline=y+height/2+40+154*scale*ppm/210
            paste(out,pic,origin,baseline,scale,(px,py))
    return out


def encode(clip,frames,times,detail=False):
    path=F/(clip.title()+('-slow' if detail else '')+'.mp4')
    command=[os.environ.get('FFMPEG','ffmpeg'),'-y','-loglevel','error','-f','image2pipe',
             '-framerate','30','-vcodec','mjpeg','-i','-','-vcodec','libx264','-crf','16',
             '-pix_fmt','yuv420p','-preset','veryfast','-threads','2','-movflags','+faststart',str(path)]
    with subprocess.Popen(command,stdin=subprocess.PIPE) as p:
        for cycle in range(3 if detail else 7 if clip=='punch' else 14):
            for i,t in enumerate(times):
                p.stdin.write(frames[i]*t)
        p.stdin.close()
        assert p.wait()==0


for clip,n in [('walk',8),('punch',9)]:
    refs=reference(clip,n)
    for zoom in (False,True):
        pics=[]
        for i in range(n):
            im=render(clip,i,refs,[1,2,0,4] if zoom else range(6),zoom)
            if zoom and i==(3 if clip=='punch' else 2):
                im.save(F/(clip+'-detail.jpg'),quality=96)
            buf=io.BytesIO()
            im.save(buf,format='JPEG',quality=95,subsampling=0)
            pics.append(buf.getvalue())
        if clip=='walk':
            times=[5,4]*4 if zoom else [2,1]*4
        else:
            times=[7,6,7,7,5,5,5,4,18] if zoom else [2,2,3,2,2,1,2,1,8]
        encode(clip,pics,times,zoom)
    print(clip,report[clip]['spill'],report[clip]['edge'],flush=True)
(F/'guides.json').write_text(json.dumps(report,indent=2))
