"""Same scale, same floor, all headings. The rects are validated against the actual installed strips."""
import os,csv,zipfile,io,hashlib,json,sys,time
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from anatomy import Actor
from importlib import import_module

DIRS='NE E SE SW W NW'.split()
profiles={109:'super_mutant',105:'ghoul',100:'deathclaw_body',102:'brahmin'}


class Source:
    def __init__(self,sid):
        self.sid=sid
        with open(os.environ['POSES']) as src:
            self.rows=[r for r in csv.DictReader(src) if int(r['sid'])==sid]
        with open(os.environ['SOURCES']) as f:
            target=next(r for r in csv.DictReader(f) if int(r['id'])==sid)
        with zipfile.ZipFile(os.environ['GATE_CHARACTERS']) as archive:
            raw=archive.read(target['member'])
            assert hashlib.sha256(raw).hexdigest()==target['sha256']
        self.src=Image.open(io.BytesIO(raw))
        self.clips={}
        for row in self.rows:
            self.clips.setdefault(int(row['block']),[[] for _ in DIRS])[DIRS.index(row['dir'])].append(row)

    def cell(self,r):
        u,v,w,h=[int(r[x]) for x in ['sourceX','sourceY','width','height']]
        a=self.src.crop((u,v,u+w,v+h))
        t=a.convert('RGBA')
        out=Image.new('RGBA',t.size)
        out.paste(t,mask=a.point([0,0]+[255]*254,mode='L'))
        assert hashlib.sha256(out.tobytes()).hexdigest()==r['rgba']
        return out,float(r['pivotX']),float(r['pivotY'])


def paste(canvas,pair,x,y,k):
    im,ox,oy=pair
    if k!=1:im=im.resize((round(im.width*k),round(im.height*k)),Image.Resampling.LANCZOS if k<1 else Image.Resampling.NEAREST)
    canvas.paste(im,(round(x-ox*k),round(y-oy*k)),im)


def proof(sid,poses,texture=False):
    root=Path(os.environ['O'])/str(sid)
    ref=Source(sid)
    profile=import_module(profiles[sid])
    actor=Actor(root,profile,not texture)
    w,h=184,124
    sheet=Image.new('RGB',(6*w,len(poses)*h*2),'#635e54')
    draw=ImageDraw.Draw(sheet)
    for i,(b,j) in enumerate(poses):
        rows=ref.clips[b]
        row=rows[0][j]
        pose=profile.pose(row['weapon'],row['action'],j,len(rows[0]))
        start=time.time()
        v,m,z=actor.evaluate(pose)
        print(b,j,round(time.time()-start,3),round(z,4),{a:round(c,3) for a,c in pose.contacts.items()},flush=True)
        for d,((body,ox,oy),shadow) in enumerate(v):
            x=d*w+w//2
            y=i*2*h+98
            paste(sheet,ref.cell(rows[d][j]),x,y,1)
            paste(sheet,shadow,x,y+h,2/3)
            paste(sheet,(body,ox,oy),x,y+h,1/3)
            for yy in [y,y+h]:
                draw.line((x-10,yy,x+9,yy),fill='#cc9635')
        draw.text((2,i*2*h),f'{b}.{j}')
    sheet.save(root/('color.jpg' if texture else 'clay.jpg'),quality=96)


if __name__=='__main__':
    proof(int(sys.argv[1]),[list(map(int,p.split('.'))) for p in sys.argv[3:]],sys.argv[2]=='color')
