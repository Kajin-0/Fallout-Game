"""Orthographic keys from Blender's evaluated armature. Blue output stays private."""
from pathlib import Path
import os
import sys
import json
import numpy as np
from PIL import Image
from camera_city import Camera,O,lib,ptr
from female_motion import CLIPS,STRIDE
from workwear import canvas

F=Path(os.environ['F'])
NAME='Vault13Female'
ROOT=Path(__file__).resolve().parents[2]
CITY=ROOT/'engine/city-data.js'
SHEET=ROOT/'art/city/Vault13Female.webp'
WALK_TILT=np.degrees(np.arcsin(32/(84*np.sin(np.pi/3))))


def render(blue,only_punch):
    cam=Camera('Source',210 if blue else 153)
    if not blue:
        canvas(cam,lib,ptr)
    rows=[]
    clips={}
    for clip,n in CLIPS.items():
        if only_punch and clip!='punch':
            continue
        frames=clips[clip]=[]
        for i in range(n):
            v=np.load(O/f'{clip}{i}.npy')
            assert v.shape==cam.v.shape and abs(v[:,2].min())<.001
            poses=cam.render(v,WALK_TILT if clip=='walk' else 22.5)
            frame=[]
            for pair in poses:
                key=[]
                for pic,x,y in pair:
                    entry=[x,y]
                    key.append(entry)
                    rows.append((pic,entry))
                frame.append(key)
            frames.append(frame)
            print(clip,i,flush=True)
    return rows,clips


def pack(rows,dest):
    # Alpha stays separated even with the HUD's high-quality minification.
    page=Image.new('RGBA',(4096,4096))
    x=y=bottom=0
    for im,cell in sorted(rows,key=lambda pair:-pair[0].height):
        w,h=im.size
        if x+w+10>4096:
            x,y=0,bottom
        assert y+h+10<=4096
        page.paste(im,(x+5,y+5))
        cell[:]=[x+3,y+3,w+4,h+4,cell[0]+2,cell[1]+2]
        bottom=max(bottom,y+h+10)
        x+=w+10
    page=page.crop((0,0,4096,bottom))
    page.save(dest,lossless=True,method=3)
    decoded=Image.open(dest).convert('RGBA')
    assert decoded.getchannel('A').tobytes()==page.getchannel('A').tobytes()
    for im,(x,y,w,h,_,_) in rows:
        cell=decoded.crop((x,y,x+w,y+h))
        l,t,r,b=cell.getbbox()
        assert min(l,t,w-r,h-b)>=2
    print(dest.name,page.size,len(rows)//2,dest.stat().st_size,flush=True)
    return decoded


def study(page,clips,clip,n,output=F):
    bounds=[]
    for d in range(6):
        rects=[k[d][0] for k in clips[clip]]
        bounds.append((max(r[4] for r in rects),max(r[2]-r[4] for r in rects)))
    width=max(l+r for l,r in bounds)+20
    shot=Image.new('RGB',(n*width,6*470),'#867b70')
    for i in range(n):
        for d in range(6):
            x,y,w,h,u,v=clips[clip][i][d][0]
            pic=page.crop((x,y,x+w,y+h))
            l,r=bounds[d]
            left=(width+l-r)//2-u
            top=393-v
            assert min(left,top,width-left-w,470-top-h)>0
            shot.paste(pic,(i*width+left,d*470+top),pic)
    shot.save(output/(clip+'-sheet.jpg'),quality=96)


def reuse(rows,clips,prior,original):
    # Preserve the earlier idle, flinch and fall pixels exactly. Remove any
    # transparent padding before packing so repeated bakes cannot grow cells.
    for clip,frames in prior.items():
        if clip in clips:
            continue
        for frame in frames:
            for pair in frame:
                for cell in pair:
                    x,y,w,h,px,py=cell
                    pic=original.crop((x,y,x+w,y+h))
                    box=pic.getbbox()
                    cell[:]=[px-box[0],py-box[1]]
                    rows.append((pic.crop(box),cell))
        clips[clip]=frames


def run(blue):
    baseline=os.environ.get('FEMALE_PUNCH_BASE')
    rows,clips=render(blue,bool(baseline))
    if blue:
        if baseline:
            old=json.loads((Path(baseline)/'Original.json').read_text())
            assert old['ppm']==210 and old['stride']==STRIDE
            reuse(rows,clips,old['clips'],Image.open(Path(baseline)/'Original.webp').convert('RGBA'))
        page=pack(rows,F/'Original.webp')
        (F/'Original.json').write_text(json.dumps(dict(ppm=210,stride=STRIDE,clips=clips)))
        for clip,n in CLIPS.items():
            study(page,clips,clip,n)
        return
    source=CITY.read_text()
    header,data=source.split('const cityFrames=')
    bank=json.loads(data.strip()[:-1])
    original=Image.open(SHEET).convert('RGBA')
    reuse(rows,clips,bank[NAME],original)
    bank[NAME].update(clips)
    pack(rows,SHEET)
    compact=lambda v: json.dumps(v,separators=(',',':'))
    (O/(NAME+'-keys.json')).write_text(compact(bank[NAME]))
    CITY.write_text(header+'const cityFrames='+compact(bank)+';\n')


if __name__=='__main__':
    assert sys.argv[-1] in ('blue','workwear')
    run(sys.argv[-1]=='blue')
