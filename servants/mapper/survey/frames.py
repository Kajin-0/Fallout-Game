"""Read the indicated frame and pivot. The local kit owns all pixels."""
import hashlib
import struct
from pathlib import Path
from PIL import Image

from archive import KINDS

SX, SY = 84/32, 32/12


def image_at(raw, turn=0, frame=0):
    version, speed, action, count = struct.unpack_from('>IHHH', raw)
    if not 0 <= turn < 6 or version != 4 or not count:
        raise ValueError('Frame header')
    xs = struct.unpack_from('>6h', raw, 10)
    ys = struct.unpack_from('>6h', raw, 22)
    pos = 62 + struct.unpack_from('>I', raw, 34+turn*4)[0]
    frame = count-1 if frame == -1 else min(frame,count-1)
    ox, oy = xs[turn], ys[turn]
    for j in range(frame+1):
        w,h,n,dx,dy = struct.unpack_from('>HHIhh',raw,pos)
        if w*h != n or n == 0 or n>4096*4096:
            raise ValueError('Invalid frame size')
        pos += 12
        if j:
            ox += dx
            oy += dy
        pixels = raw[pos:pos+n]
        pos += n
    return (w,h), (ox,oy), pixels, count, speed


class FrameBank:
    def __init__(self, dat, folder):
        self.dat = dat
        self.folder = folder
        folder.mkdir(parents=True,exist_ok=True)
        self.palette = bytes(min(255,round(x*255/63)) for x in dat.read('color.pal')[:768])
        self.pieces = {}
        self.stored = {}
        self.cache = {}
        self.sources = {}
        self.misses = {}

    def sprite(self, fid, rotation, frame):
        path = self.dat.art(fid)
        (w,h), (ox,oy), indices, n, rate = image_at(self.dat.read(path),rotation,frame)
        if max(w,h) < 2:
            return None
        # Many orientations are identical. Deduplicate pixels, never pivots.
        key = hashlib.sha256(struct.pack('>HH',w,h)+indices).hexdigest()
        if key not in self.stored:
            name = key[:24]+'.png'
            dest = self.folder/name
            if not dest.is_file():
                im = Image.frombytes('P',(w,h),indices)
                im.putpalette(self.palette)
                im.save(dest,transparency=0)
            self.stored[key] = 'survey/ink/'+name
        return dict(art=self.stored[key],pixels=[w,h],origin=[ox,oy],frames=n,rate=rate,
                    source=path,frame=n-1 if frame==-1 else min(frame,n-1))

    def register(self, fid, rotation, frame, layer, pid=None, door=False, flat=False):
        args = (fid,rotation,frame,layer,pid,door,flat)
        if args in self.cache:
            return self.cache[args]
        try:
            data = self.sprite(fid,rotation,frame)
        except (ValueError, IndexError, KeyError, struct.error) as err:
            self.misses[str(args)] = str(err)
            data = None
        if not data:
            self.cache[args] = None
            return None
        w,h = data['pixels']
        ox,oy = data['origin']
        kind = KINDS[(fid>>24)&15]
        trim = 'r' if layer=='roof' else 'f' if layer=='terrain' else kind[0]
        ident = 'sv-'+trim+str(fid&4095)
        if pid is not None:
            ident += '-'+str(pid & 0xffffff)
        if rotation: ident += '-d'+str(rotation)
        if data['frame']: ident += '-p'+str(data['frame'])
        if flat: ident += '-g'
        code = Path(data['source']).stem
        label = code.upper()
        tags = ['survey',kind,code]
        if layer in ('roof','terrain'):
            pivot = [0,0]
        else:
            pivot = [((w//2)-ox)/w, (h-1-oy)/h]
        part = dict(id=ident, art=data['art'], thumb=data['art'], pixels=[w,h],
                    label=label, layer=layer, width=w*SX, height=h*SY, pivot=pivot, foot=[],
                    tags=tags, family='Survey · '+kind.title(), survey=True, grade='C',
                    bank='Survey',projectArt=data['source'],defaultSolid=layer=='walls' or kind=='scenery')
        if layer=='walls':
            pr = self.dat.proto(pid)
            b = self.dat.read('proto/'+KINDS[pid>>24]+'/'+pr['file'])
            wall_type = struct.unpack_from('>I',b,24)[0]
            part.update(axis='u' if wall_type & 0x08000000 else 'v',span=1)
        if flat:
            part['flat']=True
        if door:
            tags.append('door')
            part.update(opening=[0,1],label='Door')
            if data['frames']>1 and frame==0:
                other = self.register(fid,rotation,-1,layer,pid)
                if other!=ident: part['opened']=other
        self.pieces[ident] = part
        self.sources[ident] = dict(pid=pid,fid=fid,rotation=rotation,**data)
        self.cache[args] = ident
        return ident
