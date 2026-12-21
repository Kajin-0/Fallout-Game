"""Private proof only. Neither reference sheet is a dependency of bind or bake."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage
import os,json,io,subprocess
from locomotion import STRIDE

S,O,F = (Path(os.environ[v]) for v in ('S','O','F'))
repo = Path(__file__).resolve().parents[2]
atlas = Image.open(repo/'art/dog.webp').convert('RGBA')
table = json.loads((repo/'engine/dog-data.js').read_text().split(' = ')[1].strip()[:-1])
names = ['NE','E','SE','SW','W','NW']
font = ImageFont.truetype('DejaVuSans.ttf',16)
bold = ImageFont.truetype('DejaVuSans-Bold.ttf',22)
report = json.loads((O/'rig.json').read_text())
report['atlas'] = atlas.size
report['gaits'] = {}


def references(clip):
    source = Image.open(S/('Dog_'+clip.title()+'.webp'))
    a = np.array(source)
    h,w = a.shape[:2]
    labels,count = ndimage.label(a[:,:,3]>0,np.ones((3,3)))
    main = np.flatnonzero(np.bincount(labels.ravel())>200)[1:]
    assert len(main)==48
    boxes = ndimage.find_objects(labels)
    # Assign detached hair and toe pixels to the nearest occupied silhouette.
    core = np.isin(labels,main)
    y,x = np.nonzero((labels!=0)&~core)
    if len(y):
        nearest = ndimage.distance_transform_edt(~core,return_distances=False,return_indices=True)
        labels[y,x] = labels[tuple(nearest[:,y,x])]
    boxes = ndimage.find_objects(labels)
    result,metrics = {},[]
    total = 0
    for k in main:
        sy,sx = boxes[k-1]
        r = round((sy.start+sy.stop)*3/h-.5)
        i = round((sx.start+sx.stop)*4/w-.5)
        assert 0<=r<6 and 0<=i<8 and (r,i) not in result
        pic = a[sy,sx].copy()
        pic[labels[sy,sx]!=k] = 0
        total += np.count_nonzero(pic[:,:,3])
        result[r,i] = Image.fromarray(pic),sx.start-i*256,sy.start-r*h/6
        metrics.append(dict(direction=names[r],index=i,box=[sx.start,sy.start,sx.stop,sy.stop],
            edge=min(sx.start,sy.start,w-sx.stop,h-sy.stop)==0,
            outsideCell=sx.start<256*i or sx.stop>256*(i+1) or sy.start<r*h/6 or sy.stop>(r+1)*h/6))
    assert total==np.count_nonzero(a[:,:,3])
    return result,dict(source=list(source.size),components=count,assignedPixels=int(total),
                       atEdge=sum(m['edge'] for m in metrics),crossings=sum(m['outsideCell'] for m in metrics),cells=metrics)


def actor(clip,i,d,j=0):
    x,y,w,h,ox,oy = table['frames'][clip][i][d][j]
    pic = atlas.crop((x,y,x+w,y+h))
    l,t,r,b = pic.getbbox()
    assert min(l,t,w-r,h-b)>=2
    return pic,ox,oy


def put(bg,x,y,im,ox,oy,k=1):
    if k!=1:
        im = im.resize((round(im.width*k),round(im.height*k)),Image.Resampling.LANCZOS)
    x,y = round(x-ox*k),round(y-oy*k)
    assert x>=0 and y>=0 and x+im.width<=bg.width and y+im.height<=bg.height,(x,y,im.size)
    bg.paste(im,(x,y),im)


def encode(images,clip,seconds):
    cmd = [os.environ.get('FFMPEG','ffmpeg'),'-v','error','-y','-f','image2pipe','-framerate',str(8/seconds),
           '-vcodec','mjpeg','-i','-','-vcodec','libx264','-threads','2','-crf','15','-preset','fast',
           '-vf','fps=30,format=yuv420p','-movflags','+faststart',str(F/(clip.title()+'.mp4'))]
    data = []
    for im in images:
        stream=io.BytesIO()
        im.save(stream,format='JPEG',quality=96,subsampling=0)
        data.append(stream.getvalue())
    subprocess.run(cmd,input=b''.join(data)*round(6/seconds),check=True)


for clip,period in [('walk',.72),('run',.425)]:
    refs,meta = references(clip)
    poses = [r for r in report['poses'] if r['clip']==clip]
    meta['cycleSeconds'] = period
    meta['stride'] = STRIDE[clip]
    drift,contact = [],[]
    for i,p in enumerate(poses):
        for limb,(y,z) in p['feet'].items():
            if z<.003:
                contact.append(z)
                yy,zz = poses[(i+1)%8]['feet'][limb]
                if zz<.003:
                    drift.append(abs(yy-y+STRIDE[clip]/8)*84/STRIDE['walk'])
    meta['plantedPads'] = len(contact)
    meta['stancePairs'] = len(drift)
    meta['maxStanceErrorWorldPx'] = max(drift)
    meta['maxFloorErrorWorldPx'] = max(map(abs,contact))*84/STRIDE['walk']
    assert max(drift)<.1 and meta['maxFloorErrorWorldPx']<.1
    report['gaits'][clip] = meta
    print(clip,meta['atEdge'],meta['crossings'],len(contact),len(drift),max(drift),flush=True)
    # Fix one lateral scale per sheet. Preserve all within-cycle size changes.
    k = 1 if clip=='walk' else 1.09
    shots = []
    for i in range(8):
        bg=Image.new('RGB',(1392,1040),'#201e1c')
        draw=ImageDraw.Draw(bg)
        draw.text((30,16),clip.upper()+'     /     MOTION STUDY',font=bold,fill='#f1d5a5')
        draw.text((1040,20),'SIX VIEWS      •      PHASE  %02d / 08'%(i+1),font=font,fill='#ede1d0')
        for d,hd in enumerate(names):
            x,y=(d%3)*456+14,(d//3)*487+60
            draw.rectangle((x,y,x+451,y+481),fill='#9e9484')
            draw.rectangle((x,y,x+451,y+29),fill='#403b34')
            draw.text((x+12,y+4),hd+'    /    REFERENCE',font=font,fill='#efe3cc')
            draw.line((x,y+253,x+451,y+253),fill='#70665c')
            draw.text((x+12,y+264),'3D',font=font,fill='#302923')
            im,ox,oy = refs[d,i]
            put(bg,x+226,y+141,im,128-ox,meta['source'][1]/12-oy,k)
            # The external margins of the source are never extrapolated.
            c,px,py=actor(clip,i,d)
            put(bg,x+226,y+425,c,px,py,.72)
        shots.append(bg)
    encode(shots,clip,period)
    shots[2 if clip=='walk' else 0].save(F/(clip.title()+'.jpg'),quality=95)
    # Exact atlas keys, without labels covering the paws or tails.
    strip=Image.new('RGB',(4*438,6*294),'#918576')
    draw=ImageDraw.Draw(strip)
    for row,d in enumerate([1,0,3]):
        for i in range(8):
            x,y=i%4*438,(row*2+i//4)*294
            draw.text((x+9,y+6),names[d]+'  %02d'%(i+1),font=font,fill='#f2e8d4')
            put(strip,x+219,y+222,*actor(clip,i,d),.93)
            draw.line((x,y+293,x+438,y+293),fill='#574e44')
    strip.save(F/(clip.title()+'-detail.jpg'),quality=96)
(F/'metrics.json').write_text(json.dumps(report,indent=2))
