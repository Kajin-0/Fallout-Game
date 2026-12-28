"""Reference contact prints, rulers in native sheet pixels. No edits to sources."""
import numpy as np,os,json,sys,hashlib
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
R=Path(__file__).resolve().parent; W=R.parents[1];F=R.parent/'rig04'; V=W/'references/actors/vault13'; T=Path(os.getenv('TMPDIR','/tmp'))
def read(p):return json.loads(Path(p).read_text())
def save(f,d):
 p=Path(f);p.parent.mkdir(exist_ok=True,parents=True);p.write_text(json.dumps(d,ensure_ascii=False,allow_nan=False,indent=1)+'\n')
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
ref=read(V/'measurements.json')['sheets']; sheets=list(ref)
stand=ref[sheets[0]]['bounds']; walk=ref[sheets[1]]['bounds']
dirs=list(stand);vault=V/sheets[0];motion=V/sheets[1]
steel=W/'rig/t51b-motion-study/T51b_ref.webp'; legacy=W/'references/actors/walk-detail.webp'; hd=W/'rig/rig03/input/Male_t51b_walk_trans.png'
def font(n):return ImageFont.truetype('/usr/share/fonts/truetype/lato/Lato-Bold.ttf',n)
def check(dest=R/'data/input.json'):
 data={}
 for p in [vault,motion,steel,legacy,hd]:
    h=digest(p)
    if p.name in ref:assert ref[p.name]['sha256']==h
    else:
        old=read(F/'review/checks/reopened.json')
        assert h in [c['sha256'] for c in old['files'].values()]
    im=Image.open(p)
    data[str(p.relative_to(W))]=dict(size=im.size,sha256=h)
 a=np.asarray(Image.open(motion).getchannel('A'))
 for k,n in [(1,940),(40,48),(128,48)]:assert nd.label(a>=k,np.ones((3,3)))[1]==n
 assert ref[sheets[1]]['check_image_boundary']==['NW1','NW2']
 save(dest,data);print(data)
def panel(im,x,y,w,h,scale=3,step=10,skip=False):
 a=im.crop((x,y,x+w,y+h))
 out=Image.new('RGB',a.size,(42,42,46));out.paste(a,(0,0),a if a.mode=='RGBA' else None)
 out=out.resize((scale*w,scale*h),Image.Resampling.NEAREST)
 m=ImageDraw.Draw(out,'RGBA')
 if skip:return out
 for i in range(w):
    if not (x+i)%step:
        u=i*scale
        m.line((u,0,u,h*scale),fill=(255,255,141,42))
        for ty in [0,h*scale-19]:m.text((u+1,ty),str(x+i),fill='orange',font=font(12))
 for i in range(h):
    if not (y+i)%step:
        v=i*scale
        m.line((0,v,w*scale,v),fill=(255,255,141,43))
        for tx in [1,w*scale-31]:m.text((tx,v+1),str(y+i),fill='orange',font=font(12))
 return out
def grids():
 v=Image.open(vault).convert('RGB');b=Image.open(steel).convert('RGB')
 for j in range(2):
    a=Image.new('RGB',(2040,1400));heads=Image.new('RGB',(1800,600))
    for i,d in enumerate(dirs[j*3:j*3+3]):
        _,top,_,bot=stand[d][0]
        a.paste(panel(v,43,top-12,170,350,4),(i*680,0))
        heads.paste(panel(v,90,top-5,75,75,8,skip=True),(600*i,0))
    a.save(T/f'pose{j}.png');heads.save(T/f'heads{j}.png')
    for pair in [0,1]:
        f=Image.new('RGB',(1920,1080))
        for i,d in enumerate(dirs[j*3:j*3+3]):
            bot=stand[d][0][3]
            f.paste(panel(v,48,bot-82,160,90,6,skip=bool(pair)),((i%2)*960,(i//2)*540))
        f.save(T/f'boot{j}{pair}.png')
 a=Image.new('RGB',(1920,1104),(43,44,47))
 stage=read(F/'data/stage.json')['turnaround']
 for i,d in enumerate(dirs):
    x,y=stage['origins'][d];x-=160;y-=326
    art=b.crop((x,y,x+320,y+368))
    tile=Image.open(F/'data/standing/new'/(d+'.png')).convert('RGBA')
    mask=np.array(Image.open(F/'data/standing'/(d+'-reference.png')))>0
    m=np.asarray(tile.getchannel('A'))>=128
    rest=np.zeros((368,320,3),'u1');rest[:]=(28,28,31);rest[m&mask]=(121,126,130);rest[m&~mask]=(76,184,221);rest[mask&~m]=(239,132,71)
    a.paste(art,(i*320,0));a.paste(tile,(i*320,368),tile);a.paste(Image.fromarray(rest),(i*320,736))
 a.save(T/'base04.png')
if __name__=='__main__':check();grids()
