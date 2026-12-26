"""Access the actual engine cells at fixed world origins, outside the game."""
from functools import lru_cache
import json
from pathlib import Path
from PIL import Image

HEADINGS='NE E SE SW W NW'.split()
LANDING={'Jacket','Leather','Metal'}


def routes(actor):
    vault=actor=='Vault'
    return {
        'free/Idle':('shift',0), 'free/Walk':('shift',1), 'free/Punch':('punch',0),
        'free/Kick':('kick',0), 'free/Hit1':('react',0), 'free/Hit2':('react',6),
        'free/Dodge':('react',12 if vault else 5), 'free/Recovery':('react',20),
        'free/Down':('react',4), 'free/Pickup':('interact',0), 'free/Use':('interact',9)
    }


def landing(actor,key,i):
    if actor in LANDING and key=='huntingRifle/Equip' and i==5:
        return 'huntingRifle/Idle',0
    return key,i


class Runtime:
    def __init__(self,servants):
        self.root=Path(servants)
        src=(self.root/'engine/frames.js').read_text()
        for name in ('humanFrames','runCells','humanSheets','runSheets','humanLayers','humanGround'):
            start=src.index('=',src.index('const '+name+'='))+1
            data,end=json.JSONDecoder().raw_decode(src,start)
            setattr(self,name,data)

    @lru_cache(maxsize=3)
    def page(self,file):
        return Image.open(self.root/file).convert('RGBA')

    @lru_cache(maxsize=None)
    def dimensions(self,file):
        with Image.open(self.root/file) as page:
            return page.size

    def region(self,actor,key,i,d,present=False):
        """Return file, source rectangle, x and y origin and pixels/metre."""
        if present:
            key,i=landing(actor,key,i)
        if key in routes(actor):
            bank,offset=routes(actor)[key]
            index=offset+i
            file='art/'+bank+'-'+actor+'.webp'
            w,h=self.dimensions(file)
            cases={'shift':9 if actor in ('T51b','Peasant','Enclave') else 17,
                   'punch':10 if actor=='Vault' else 8,
                   'kick':16,'interact':20,'react':21 if actor=='Vault' else 13}
            columns=cases[bank]
            if w%columns or h%6 or index>=columns:
                raise ValueError((file,index,w,h,columns))
            w//=columns
            h//=6
            ppm,oy=102.5 if actor=='T51b' else 106.25,236.25
            if bank=='shift':
                ppm=(179 if index and actor not in ('Peasant','T51b','Enclave') else 170)*w/320
                if actor=='T51b':ppm=164*w/320
                oy=326*h/368
            elif bank=='interact':
                ppm,oy=123 if actor=='T51b' else 127.5,261
            elif actor!='Vault':
                if bank=='punch':oy=218.75
                if bank=='kick':oy=246.25
                if bank=='react' and index==4:oy=196.875
            return file,(index*w,d*h,(index+1)*w,(d+1)*h),w*.5,oy,ppm
        if key.endswith('/Run'):
            rec=self.runCells[actor][key[:-4]][i][d]
            pages=self.runSheets
        else:
            rec=self.humanFrames[actor][key][i][d]
            pages=self.humanSheets
        page,x,y,w,h,ox,oy=rec[:7]
        ppm=191.25 if actor=='Vault' else 123 if actor=='T51b' else 127.5
        return pages[page],(x,y,x+w,y+h),ox,oy,ppm

    def cell(self,*args,**kwargs):
        file,box,x,y,ppm=self.region(*args,**kwargs)
        return self.page(file).crop(box),x,y,ppm
