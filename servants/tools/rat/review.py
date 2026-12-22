"""Private review only. Reads the finished WebP atlas and isolated guide components."""
import json, os, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

S,O,F=(Path(os.environ[v]) for v in ('S','O','F'))
out=F/'review'
out.mkdir(exist_ok=True)
base=Path(__file__).resolve().parents[2]
atlas=Image.open(base/'art/rat.webp').convert('RGBA')
table=json.loads((base/'engine/rat-data.js').read_text().split(' = ')[1].strip()[:-1])
poses=table['frames']
directions='NE E SE SW W NW'.split()
nkeys=dict(idle=8,walk=5,bite=4,hit=3,fall=6)
font=ImageFont.truetype('DejaVuSans.ttf',17)
bold=ImageFont.truetype('DejaVuSans-Bold.ttf',23)
meta=json.loads((O/'rig.json').read_text())
meta['comparison']={}

def sources(action):
    terminal=action=='fall'
    cols=6 if terminal else nkeys[action]
    rows=1 if terminal else 6
    name='LavStill_On_Back_Bloodpool' if terminal else action.title()
    a=np.array(Image.open(S/f'Rat_{name}.webp').convert('RGBA'))
    h,w=a.shape[:2]
    # A faint alpha bridge joins Hit SE and SW. Use the opaque cores for
    # labels then allocate every translucent crumb to exactly one sprite.
    labels,_=ndimage.label(a[:,:,3]>24,np.ones((3,3)))
    ids=np.flatnonzero(np.bincount(labels.ravel())>200)[1:]
    assert len(ids)==cols*rows
    main=np.isin(labels,ids)
    y,x=np.nonzero((a[:,:,3]>0)&~main)
    if len(y):
        nearest=ndimage.distance_transform_edt(~main,return_distances=False,return_indices=True)
        labels[y,x]=labels[tuple(nearest[:,y,x])]
    boxes=ndimage.find_objects(labels)
    bydir={}
    count=0
    for k in ids:
        sy,sx=boxes[k-1]
        col=int((sx.start+sx.stop)*.5*cols/w)
        row=int((sy.start+sy.stop)*.5*rows/h)
        key=(col,5) if terminal else (row,col)
        assert key not in bydir
        im=a[sy,sx].copy()
        im[labels[sy,sx]!=k]=0
        count+=np.count_nonzero(im[:,:,3])
        bydir[key]=(Image.fromarray(im),sx.start-col*w/cols,sy.start-row*h/rows)
    assert count==np.count_nonzero(a[:,:,3])
    return bydir

def actual(action,i,d):
    pic=Image.new('RGBA',(620,364))
    def paste(rect,factor=1):
        x,y,w,h,s,t=rect
        im=atlas.crop((x,y,x+w,y+h))
        if factor!=1:im=im.resize((int(w*factor),int(h*factor)))
        pic.alpha_composite(im,(310-int(s*factor),207-int(t*factor)))
    body,shade=poses[action][i][d]
    if action=='fall' and i>=4:paste(poses['pool'][0][d][0],.64 if i==4 else 1)
    paste(shade,2)
    paste(body)
    return pic

def resize(im,k):
    return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.Resampling.LANCZOS)

def matte(size):
    return Image.new('RGB',size,'#202524')

def write(im,pos,s,ft=font,c='#efd9a5'):
    ImageDraw.Draw(im).text(pos,s,fill=c,font=ft)

def encode(name,w,h):
    return subprocess.Popen([os.environ['FF'],'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24',
        '-s',f'{w}x{h}','-r','24','-i','-','-vcodec','libx264','-threads','2','-crf','16',
        '-pix_fmt','yuv420p','-movflags','+faststart',str(out/name)],stdin=subprocess.PIPE)

frames={}
for clip,n in nkeys.items():
    src=sources(clip)
    report=meta['comparison'][clip]=dict(assigned=len(src),bodies=n*6)
    # Equalize horizontal E silhouette spans once per sheet. Fixed crop and scale
    # throughout the sequence, with a registered origin for the actual renders.
    refw=max(im.width for (d,k),(im,x,y) in src.items() if d==1)
    kg=266/refw
    ka=266/max(poses[clip][i][1][0][2] for i in range(n))
    def combined(rects):
        l,t,r,b=zip(*rects)
        return min(l),min(t),max(r),max(b)
    def guideBounds(d):
        return combined([(x,y,x+im.width,y+im.height) for (r,_),(im,x,y) in src.items() if d==r])
    def capacity(rect):
        a,b,c,d=rect
        return min(326/(c-a),142/(d-b))
    # Use a common reduction if any oblique view would clip at the E scale.
    shrink=min(1,min(capacity(guideBounds(d))/kg for d in range(6)),
        min(capacity(combined([actual(clip,i,d).getbbox() for i in range(n)]))/ka for d in range(6)))
    kg*=shrink
    ka*=shrink
    report['scale']=[kg,ka]
    canvas=matte((354*n+60,6*314+64))
    write(canvas,(19,14),clip.upper()+'    /    guide above    ·    3D below',bold)
    for d,label in enumerate(directions):
        l,t,r,b=guideBounds(d)
        cx,cy=(l+r)/2,(t+b)/2
        seq=[actual(clip,i,d) for i in range(n)]
        bounds=[im.getbbox() for im in seq]
        ax=(min(b[0] for b in bounds)+max(b[2] for b in bounds))/2
        ay=(min(b[1] for b in bounds)+max(b[3] for b in bounds))/2
        write(canvas,(12,196+314*d),label)
        for i,im in enumerate(seq):
            pair=[]
            for j in (0,1):
                cell=Image.new('RGB',(352,154),'#645e52' if j else '#4c504b')
                if j:
                    b=im.getbbox()
                    v=resize(im.crop(b),ka)
                    xy=(round(176+(b[0]-ax)*ka),round(77+(b[1]-ay)*ka))
                    assert 0<=xy[0]<=352-v.width and 0<=xy[1]<=154-v.height
                    cell.paste(v,xy,v)
                elif (d,i) in src:
                    a,x,y=src[d,i]
                    v=resize(a,kg)
                    cell.paste(v,(round(176+(x-cx)*kg),round(77+(y-cy)*kg)),v)
                else:
                    write(cell,(79,63),'Final pose supplied only')
                pair.append(cell)
                canvas.paste(cell,(60+354*i,64+314*d+155*j))
            frames[clip,i,d]=pair
    canvas.save(out/(clip+'.jpg'),quality=95)

# A terminal-only plate can use matched pool spans instead of the widest
# moving frame. There is no supplied reference for the preceding roll.
plate=matte((1420,840))
write(plate,(28,14),'ON BACK     /     Guide above     ·     3D below',bold)
for d in range(6):
    x,y=20+(d%3)*464,58+(d//3)*392
    write(plate,(x+2,y),directions[d])
    a=src[d,5][0]
    b=actual('fall',5,d); b=b.crop(b.getbbox())
    for j,(im,width) in enumerate([(a,refw),(b,poses['pool'][0][1][0][2])]):
        v=resize(im,min(300/width,436/im.width,170/im.height))
        s=Image.new('RGB',(452,176),'#645e52' if j else '#4c504b')
        s.paste(v,((452-v.width)//2,(176-v.height)//2),v)
        plate.paste(s,(x,y+23+j*178))
plate.save(out/'terminal.jpg',quality=95)
movie=encode('six-way.mp4',1504,640)
slow=encode('slow-motion.mp4',1456,858)
for clip,n in nkeys.items():
    for i in range(n):
        sheet=matte((1504,640))
        write(sheet,(30,18),f'{clip.upper()}    {i+1} / {n}      •      Guide left     /     3D right',bold)
        detail=matte((1456,858))
        write(detail,(30,16),f'{clip.upper()}     {i+1} / {n}     •     slow motion',bold)
        for d in range(6):
            x,y=16+(d//3)*744,80+(d%3)*184
            write(sheet,(x,y-21),directions[d])
            for j,v in enumerate(frames[clip,i,d]):
                sheet.paste(v,(x+j*354,y))
                if d in (1,2,5):
                    r=[1,2,5].index(d)
                    detail.paste(resize(v,1.70),(90+j*640,52+r*266))
                    write(detail,(26,164+r*266),directions[d])
        movie.stdin.write(sheet.tobytes()*(12 if i<n-1 else 23))
        slow.stdin.write(detail.tobytes()*(19 if i<n-1 else 29))
for p in [movie,slow]:
    p.stdin.close()
    assert p.wait()==0
walk=[row['feet'] for row in meta['poses'] if row['clip']=='walk']
drift=[]
for a,b in zip(walk,walk[1:]+walk[:1]):
    for foot,(y,z) in a.items():
        y1,z1=b[foot]
        if max(z,z1)<.005:
            drift.append(abs(y1-y+.72/5)*28/.72)
meta.update(plantedPairs=len(drift),maxPadDriftPx=max(drift),nativePPM=28/.72)
assert len(drift)==8 and max(drift)<.05
assert sum(t['assigned'] for t in meta['comparison'].values())==126
assert sum(t['bodies'] for t in meta['comparison'].values())==156
(F/'QA'/'rig.json').write_text(json.dumps(meta,indent=2))
print('126 isolated guides, 156 body views, 156 shadows, 6 pools. Planted pairs',len(drift),'max world px',max(drift))
