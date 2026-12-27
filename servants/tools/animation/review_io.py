"""Read a local inspection set with registered layer origins and clocks."""
from functools import lru_cache
import json
from pathlib import Path

from PIL import Image


def read_assignment(path,symbol):
    text=Path(path).read_text()
    prefix='window.'+symbol+'='
    if not text.startswith(prefix):
        raise ValueError(path)
    return json.loads(text[len(prefix):].rstrip().rstrip(';'))


def composite(canvas,frame,scale,x,y,pixel=False):
    im,dx,dy,m=frame
    s=scale/m
    size=(max(1,round(im.width*s)),max(1,round(im.height*s)))
    pos=(round(x-dx*s),round(y-dy*s))
    if size!=im.size:
        im=im.resize(size,Image.Resampling.NEAREST if pixel else Image.Resampling.LANCZOS)
    canvas.alpha_composite(im,pos)
    return pos,size


class Reader:
    def __init__(self,root):
        self.root=Path(root).resolve()
        self.bank=read_assignment(self.root/'motion.js','A01_BANK')
        self.refs=read_assignment(self.root/'references.js','A01_REFERENCE')
        self.actors={a['id']:a for a in self.bank['actors']}
        self.tracks={(a['id'],c['id']):c for a in self.actors.values() for c in a['clips']}

    def path(self,file):
        name=(self.root/file).resolve()
        if not name.is_relative_to(self.root):
            raise ValueError(file)
        return name

    @lru_cache(maxsize=4)
    def page(self,file):
        with Image.open(self.path(file)) as im:
            return im.convert('RGBA')

    def frame(self,c):
        file,x,y,w,h,u,v,ppm=c[:8]
        im=self.page(file)
        image=im.crop((x,y,x+w,y+h))
        if len(c)>11 and c[11]!=1:
            image.putalpha(image.getchannel('A').point(lambda a:round(a*c[11])))
        return image,u,v,ppm

    def rows(self,a,k,version):
        track=self.tracks[a,k]
        if version=='pre':
            return track.get('pre',None if track['study'] else track['frames'])
        if version=='new':
            return track['frames']
        return self.refs.get(a,{}).get(k,{}).get(version)

    @staticmethod
    def layers(c,shadows):
        if len(c)>10 and c[10]:yield c[10]
        if shadows and len(c)>8 and c[8]:yield c[8]
        yield c

    def paint(self,canvas,c,ppm,x,y,shadows=True,pixel=False):
        if c:
            for layer in self.layers(c,shadows):
                result=composite(canvas,self.frame(layer),ppm,x,y,pixel)
            return result
