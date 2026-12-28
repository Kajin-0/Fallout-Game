"""Silent Rig 06 review. Direct cuts on a 50 Hz clock.
All shot geometry comes from the actual plates. No flow, image tweening,
frame retiming of the two normal speeds or per-cell camera adjustments.
"""
from pathlib import Path
import math,sys,os,json,subprocess,hashlib
from functools import lru_cache
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from scipy.spatial import ConvexHull
from boards import *
from panels import triple,native
from ground import support_vertices
filmWidth,filmHeight=1920,1080
canvas=(filmWidth,filmHeight)
frames=out/'frames'
artdir=out/'measurements'
turns=T/'turns';plates=T/'plates'
scene=read(artdir/'standing.json')
info=read(R/'data/stage.json')
C3=(344,960,1576);C2=(502,1418)
TOP=80;LOW=992
def title(name,guide):
    p=Image.new('RGB',canvas,ink)
    label(p,43,41,'LAST DRAW',22,soft,'Heavy')
    label(p,191,41,'06',23,warm,'Black')
    hairline(p,252,25,252,57)
    label(p,285,40,name,30,paper,'Heavy')
    label(p,1874,41,guide,23,soft,'Bold','rm')
    return p
def panel(p,cx,w=604,color=body):
    slab(p,(cx-w//2,TOP,cx+w//2-1,LOW-1),color)
def caption(p,cx,name,color=paper):
    label(p,cx,1032,name,28,color,'Bold','mm')
def place(p,im,xy,pivot,k,box,tag='',bbox=None):
    # Scale all plates of a sheet together around a pre-recorded floor.
    # Integer rounding only at presentation resolution.
    w,h=im.size;cx,cy=xy
    pos=(round(cx-k*pivot[0]),round(cy-k*pivot[1]))
    X,Y=pos
    if im.mode=='RGBA':
        bbox=im.getbbox()
        assert bbox,(tag,im.size)
    if bbox:
        l,t,r,b=bbox
        margins=[X+l*k-box[0],Y+t*k-box[1],box[2]-X-r*k,box[3]-Y-b*k]
        assert min(margins)>.5,(tag,bbox,margins)
        if audit is not None:audit.append(min(margins))
    # Retain the full source padding until after resampling. The panel
    # border trims only the background.
    q=im.resize((round(w*k),round(h*k)),Image.Resampling.LANCZOS)
    rect=(max(0,box[0]-X),max(0,box[1]-Y),min(q.width,box[2]-X),min(q.height,box[3]-Y))
    tile(p,X+rect[0],Y+rect[1],q.crop(rect))
def box(cx,w=604):
    return cx-w//2,TOP,cx+w//2,LOW
audit=None
def standing(p,x,image,look='suit',w=604,ref=False,d=None):
    panel(p,x,w)
    factor=image.width/320
    mag=170 if look=='human' else 160
    fov=432.
    bounds=None
    if ref:
        a=mask(d,look)[0];y,u=np.where(a)
        bounds=(u.min(),y.min(),u.max()+1,y.max()+1)
    place(p,image,(x,880),(160*factor,326*factor),fov/(mag*factor),box(x,w),str((look,d)),bounds)
rowLabels=('Drawing','Rig 05','Rig 06')
def rest(look,d):
    p=title(named(look)+'    /    '+d,'Standing     ·     Clay     ·     22.5° elevation')
    for j,(x,im) in enumerate(zip(C3,(supplied(look,d),former(look,d),clay(look,d)))):
        standing(p,x,im,look,ref=j==0,d=d)
        caption(p,x,rowLabels[j],warm if j==2 else paper)
    return p
def dressing(d):
    p=title('Same stance    /    '+d,'One skeleton     ·     Same scale')
    for x,im,cap in zip(C3,(clay('liner',d),translucent(d),clay('suit',d)),('Clothed','39% shell','Armored')):
        standing(p,x,im,d=d)
        caption(p,x,cap,warm if x==960 else paper)
    return p
def registration(look,d):
    return (179,(160,326)) if look=='human' else (104,np.array([160,245])+info['walk']['marks'][d])
@lru_cache(4)
def cells(look,old=False):
    folder=control/'measurements/walk' if old else native
    return read(folder/(look+'-cells.json'))
def top_y(j,i):
    k='SE'+str(1+i)
    return cells('suit',j==1)[k]['sourceTop' if not j else 'renderTop']
@lru_cache(2)
def feet(look):
    v=T/'verified'
    b=Bones(read(v/'bind.json'))
    return [support_vertices(v,look,s,b)[0] for s in 'RL']
@lru_cache(4)
def baked(look,take):
    record=np.load(T/'verified'/look/(take+'.npz'))
    return record['M'][::8].copy(),record['root'][::8,1].copy()
def shadow(p,xy,ppm,look,take,k,d,area):
    # Cast only the low geometry of the boot onto z=0. This pass uses
    # evaluated vertices at the exact same time and yaw as the visible
    # mesh, independently of the plate's color and alpha.
    M=baked(look,take)[0][k];rot=matrix(d,dict(ppm=ppm,floor=[0,0]))[:2,:2]
    cx,cy=xy
    dx,dy=round(ppm*.92),round(ppm*.40)
    x0,y0=round(cx)-dx,round(cy)-dy
    for v in feet(look):
        P=skin(v,M)
        mask=Image.new('L',(dx*2,dy*2))
        draw=ImageDraw.Draw(mask)
        uv=P[:,:2]@rot.T+np.array([dx,dy]);z=P[:,2]
        for threshold,opacity in ((.15,26),(.085,55),(.046,90),(.019,133),(.007,170)):
            points=uv[z<=threshold]
            if len(points)<3 or np.ptp(points,axis=0).min()<.1:continue
            if np.linalg.matrix_rank(points-points[0],tol=.01)<2:continue
            hull=ConvexHull(points)
            draw.polygon([tuple(t) for t in points[hull.vertices]],fill=opacity)
        sm=mask.filter(ImageFilter.GaussianBlur(ppm*.017))
        rect=(max(0,area[0]-x0),max(0,area[1]-y0),min(mask.width,area[2]-x0),min(mask.height,area[3]-y0))
        if rect[0]<rect[2] and rect[1]<rect[3]:
            p.paste((7,8,9),(x0+rect[0],y0+rect[1],x0+rect[2],y0+rect[3]),sm.crop(rect))
@lru_cache(48)
def png(path):
    with Image.open(path) as q:return q.convert('RGBA')
def spin(n):
    p=title('Turnaround','One scale     ·     360°')
    for x,look in zip(C2,('human','suit')):
        panel(p,x,904)
        xy=x,878
        f=turns/look/('%03d.png'%n)
        meta=read(f.with_suffix('.json'))
        assert meta['angle']==30+1.5*n
        shadow(p,xy,432,look,'D',0,meta['angle'],box(x,904))
        place(p,png(f),xy,(480,978),432/480,box(x,904),str(f))
        caption(p,x,named(look))
    return p
def walk_file(look,d,n):
    return plates/'walk'/look/d/('%03d.png'%n)
def raw(look,d,i,j,mid=0):
    if j==0:return triple(look,d+str(i+1))[0],*registration(look,d)
    path=control/'frames'/look/d/('%02d.png'%(i*2)) if j==1 else walk_file(look,d,4*i+mid)
    im=png(path)
    assert im.size==(896,952)
    return im,416,(448,816)
def ruler(p,i):
    for k in range(8):
        left=820+36*k
        slab(p,(left,38,left+27,43),warm if k==i else line)
def strip(look,d,i,slow=False,lift=False):
    key=d+str(i+1)
    name=named(look)+'    /    '+(key if slow else d)
    info='Normal speed     ·     8 × 80 ms'
    if slow:info='⅛ speed     ·     %03d ms'%(i*80)
    if lift:info='Helmet rise     ·     6 to 7     ·     ⅛ speed'
    p=title(name,info)
    ruler(p,i)
    ppm=388
    for j,x in enumerate(C3):
        panel(p,x)
        im,scale,piv=raw(look,d,i,j)
        place(p,im,(x,866),piv,ppm/scale,box(x),key)
        cap=rowLabels[j]
        if lift:
            mag,origin=registration(look,d)
            y6=round(866+(top_y(j,5)-origin[1])*ppm/mag)
            y=round(866+(top_y(j,i)-origin[1])*ppm/mag)
            hairline(p,x-266,y6,x-196,y6,soft,2)
            hairline(p,x-232,y6,x-232,y,warm,2)
            hairline(p,x-266,y,x-154,y,warm,4)
            cap+='     ·     %d px rise'%(top_y(j,5)-top_y(j,6))
        elif slow and j:cap+='     ·     %.2f%%'%(100*cells(look,j==1)[key]['iou'])
        elif slow:cap+='     ·     '+key
        caption(p,x,cap,warm if j==2 else paper)
    return p
def small(d,i):
    p=title('Game scale    /    '+d,'148 px convention     ·     Normal speed')
    ruler(p,i)
    ppm=104*148/202
    for j,x in enumerate(C3):
        panel(p,x)
        for look,y in [('suit',400),('human',814)]:
            hairline(p,x-240,y,x-150,y,line,2)
            hairline(p,x+150,y,x+240,y,line,2)
            im,scale,piv=raw(look,d,i,j)
            place(p,im,(x,y),piv,ppm/scale,box(x),look+d)
            label(p,x,y+69,named(look),21,soft,'Bold','mm')
        caption(p,x,rowLabels[j],warm if j==2 else paper)
    return p
def secondary(look,d,n):
    i=n//4
    p=title(named(look)+'    /    '+d,'Rig 06     ·     Secondary playback     ·     Normal speed')
    ruler(p,i)
    for j,x in enumerate(C3):
        panel(p,x)
        im,scale,piv=raw(look,d,i,2 if j else 0,2*(n//2%2) if j==2 else 0)
        place(p,im,(x,866),piv,388/scale,box(x),look+d)
        caption(p,x,('Drawing','8 × 80 ms','16 × 40 ms')[j],warm if j==2 else paper)
    return p
def stage_lines(p,y,h):
    # Stationary depth grid at the actual 22.5 degree projection.
    grid=ImageDraw.Draw(p)
    dx=h*.5;dy=dx*math.sin(math.radians(22.5))
    for t in range(-2,3):
        v=round(y+dy*t)
        grid.line((45,v,1875,v),fill='#41474a' if t==0 else '#30373c',width=2 if t==0 else 1)
    for t in range(-2,19):
        x=round(171+t*dx)
        if 45<x<1875:
            grid.line((x,round(y-2*dy),x,round(y+2*dy)),fill='#343a40',width=1)
            grid.line((x,y-5,x,y+5),fill='#777970' if t%2==0 else '#555b5b',width=2)
def passage_file(look,n):
    # Only the true repeated portion of the passage is shared with B.
    if n<32 or n>136:return plates/'film'/look/'E'/('%03d.png'%n)
    k=(n-32)%32
    if k%2:return plates/'film'/look/'loop'/'E'/('%03d.png'%k)
    return walk_file(look,'E',k)
def fixed(n):
    p=title('Fixed floor    /    E','Normal speed     ·     50 fps')
    ppm=184
    for row,(look,y) in enumerate([('human',464),('suit',957)]):
        t=TOP+row*493
        area=(40,t,1880,t+481);slab(p,(40,t,1879,t+480),body)
        label(p,67,t+34,named(look),23,warm,'Heavy')
        stage_lines(p,y,ppm)
        f=passage_file(look,n)
        xy=(171+ppm*baked(look,'D')[1][n],y)
        shadow(p,xy,ppm,look,'D',n,'E',area)
        fr=png(f);ratio=fr.width/896
        assert ratio in (1.,.5)
        place(p,fr,xy,(448*ratio,816*ratio),ppm/(416*ratio),area,str(f))
    return p
def schedule():
    seq=['SE','E','NE','NW','W','SW']
    for d in seq:
        for look in ['suit','human']:
            yield named(look)+' '+d,strip,[(look,d,n%32//4) for n in range(64)]
    for d in seq:
        for look in ['suit','human']:
            yield 'Clay '+named(look)+' '+d,rest,[(look,d)]*44
    yield 'Shaded rotation',spin,[(i,) for i in range(240)]
    for d in ['E','SE']:
        yield 'Shared pose '+d,dressing,[(d,)]*68
    yield 'Fixed floor',fixed,[(0,)]*12+[(i,) for i in range(169)]+[(168,)]*21
    for d in ['E','SE']:
        yield 'Game scale '+d,small,[(d,n%32//4) for n in range(64)]
    for look in ['suit','human']:
        yield 'Secondary '+named(look),secondary,[(look,'E',n%32) for n in range(64)]
    for look,d,seq in [('human','NW','678'),('human','NE','345'),('human','W','781'),('human','SW','345'),
                       ('suit','NE','67812'),('suit','E','567'),('suit','SE','234'),('suit','SE','5678')]:
        yield 'Slow '+named(look)+' '+d+seq,strip,[(look,d,int(i)-1,True,seq=='5678') for i in seq for _ in range(32)]
def length():
    timeline=[];first=0
    for name,fn,draws in schedule():
        timeline.append(dict(name=name,firstFrame=first,seconds=first/50,frames=len(draws)))
        first+=len(draws)
    return first,timeline
def panel_hashes(pic):
    return tuple(hashlib.sha256(pic.crop(box(x)).tobytes()).digest() for x in C3)
def verify_cadence(name,samples,secondary=False):
    # Compare resolved pixels for each panel across the seam, independently.
    assert len(samples)==64 and samples[:32]==samples[32:],name
    holds=[4,4,2 if secondary else 4]
    for panel,hold in enumerate(holds):
        images=[row[panel] for row in samples]
        assert len(set(images))==32//hold,name
        assert all(images[i]==images[i-i%hold] for i in range(64)),name
    agree=[left==right for ref,left,right in samples]
    if secondary:assert all(v==(i%4<2) for i,v in enumerate(agree)),name
    else:assert not any(agree),name
    return dict(shot=name,periodFrames=32,cycles=2,identicalRepeat=True,
                heldTicks=holds,uniquePanels=[32//h for h in holds],equalModelTicks=sum(agree))
def encode():
    global audit
    audit=[]
    count,timeline=length()
    assert count==sum(s['frames'] for s in timeline)
    ff=os.environ['FF'];target=out/'Last_Draw_Rig06.mp4'
    temp=T/'review-in-progress.mp4'
    # One producer and at most three codec threads in the four-CPU set.
    threads=max(1,int(os.getenv('THREADS','4'))-1)
    options=[ff,'-nostdin','-hide_banner','-loglevel','error','-xerror','-y',
         '-f','rawvideo','-pixel_format','rgb24','-video_size','1920x1080','-framerate','50','-i','pipe:0',
         '-map','0:v:0','-filter_threads','1','-vf','scale=in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p',
         '-c:v','libx264','-threads',str(threads),'-x264-params','lookahead_threads=1:sync-lookahead=0','-preset','medium',
         '-crf','15','-g','100','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
         '-an','-sn','-movflags','+faststart','-metadata','title=Last Draw  /  Rig 06','-f','mp4',str(temp)]
    job=subprocess.Popen(options,stdin=subprocess.PIPE)
    fingerprints=[];cuts=[];cadence=[]
    try:
        for name,fn,draws in schedule():
            start=len(fingerprints);idx=len(audit)
            print(start,name,len(draws),flush=True)
            prev=None;panels=[];cycle=fn in (secondary,strip,small) and len(draws)==64
            for draw in draws:
                if prev!=draw:
                    g=fn(*draw)
                    assert g.mode=='RGB' and g.size==canvas
                    if cycle:digests=panel_hashes(g)
                    raw=g.tobytes()
                    thumb=np.asarray(g.resize((192,108),Image.Resampling.BOX))
                    prev=draw
                if cycle:panels.append(digests)
                job.stdin.write(raw);fingerprints.append(thumb)
            if cycle:cadence.append(verify_cadence(name,panels,fn is secondary))
            cuts.append(dict(name=name,start=start,minimumSubjectMarginPx=round(float(min(audit[idx:])),3)))
        job.stdin.close()
        assert job.wait()==0
    finally:
        if not job.stdin.closed:job.stdin.close()
        job.wait()
    assert len(fingerprints)==count and len(cadence)==16
    np.save(T/'fingerprints.npy',np.stack(fingerprints))
    import shutil
    shutil.copyfile(temp,target)
    save(T/'layout.json',dict(timeline=timeline,margin=cuts,uncompressedPanelChecks=cadence,minimumSubjectMarginPx=round(float(min(audit)),3),
      sampling='50 fps. 32 ticks per loop. Each large normal-speed comparison contains two equal loops. All three columns advance every 4 ticks. Secondary B advances every 2. The fixed floor uses 169 passage instants and actual ground travel. Slow keys last 32 ticks (1/8 speed).',
      composition='Direct cuts. Complete renders resampled by one scale per sheet about the registered pivots. Floor shadow derived from evaluated low boot vertices, independent of image alpha.'))
    print('encoded',target,len(fingerprints),flush=True)
if __name__=='__main__':encode()
