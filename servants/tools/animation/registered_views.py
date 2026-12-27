"""Synchronized source and actor cells with fixed, inspectable registration."""
from functools import lru_cache
import io
import json
from pathlib import Path
import zipfile

import numpy as np
from PIL import Image
from catalog import R6_NAMES,R6_SCALE,observations
from banks_io import HEADINGS


class Archive:
    def __init__(self,root,archive):
        self.root=Path(root)
        self.zip=zipfile.ZipFile(archive)
        self.entries=json.loads((self.root/'inventory.json').read_text())['entries']
        self.blocks=json.loads((self.root/'old/grids.json').read_text())
        self.sheets={r['id']:r for r in json.loads((self.root/'sheets.json').read_text())}
        self.owners=json.loads((self.root/'ownership.json').read_text())
        self.clips=observations(root)

    @lru_cache(1)
    def original(self,i):
        with self.zip.open(self.entries[i]['member']) as f:
            im=Image.open(f)
            im.load()
        palette=np.array(im.getpalette()).reshape(-1,3)
        foreground=(palette[:,0]!=palette[:,2])|(palette[:,1]!=0)
        return im,foreground

    @lru_cache(2)
    def remaster(self,i):
        with self.zip.open(self.entries[i]['member']) as f:
            im=Image.open(f).convert('RGBA')
        return im

    @staticmethod
    def indices(block,i,d):
        if block['kind']=='facing':
            return 0,d
        if block['kind']=='wrap':
            return divmod(i,block['cols'])
        if block['rows']==1:
            return 0,i
        return d,i

    def low(self,number,block,i,d):
        b=self.blocks[str(number)][block]
        row,col=self.indices(b,i,d)
        if row>=b['rows'] or col>=b['cols']:
            raise IndexError((number,block,i,d))
        x,y,r,t=b['box']
        w=(r-x)/b['cols']
        h=(t-y)/b['rows']
        box=tuple(round(v) for v in (x+w*col,y+h*row,x+w*(col+1),y+h*(row+1)))
        im,mask=self.original(number)
        raw=im.crop(box)
        cell=raw.convert('RGBA')
        cell.putalpha(Image.fromarray(mask[np.asarray(raw)].astype('uint8')*255))
        return cell

    def high(self,number,i,d):
        b=self.sheets[number]
        row,col=self.indices(b,i,d)
        x,y=b['x'][col],b['y'][row]
        r,t=b['x'][col+1],b['y'][row+1]
        source=self.remaster(number)
        paths=self.owners[str(number)]['steps']
        if paths:
            # A single connected-component gap in the debris strip separates
            # two overlapping cell bounds. Keep original sheet coordinates.
            assert len(paths)==1 and paths[0]['axis']=='x' and b['rows']==1
            edge=paths[0]['edge']
            if col in [edge-1,edge]:
                starts,values=np.array(paths[0]['steps']).T
                seam=values[np.searchsorted(starts,np.arange(t),side='right')-1]
                if col==edge:
                    x=int(seam.min())
                else:
                    r=int(seam.max())
                crop=source.crop((x,y,r,t))
                a=np.array(crop.getchannel('A'))
                belongs=np.arange(x,r)[None,:]>=seam[:,None]
                a[belongs if col==edge-1 else ~belongs]=0
                crop.putalpha(Image.fromarray(a))
                return crop,x,y
        return source.crop((x,y,r,t)),x,y


class VaultRegistration:
    def __init__(self,archive,game,masters):
        self.src=archive
        self.game=game
        root=Path(masters)
        self.maps=json.loads((root/'kit/reference_map.json').read_text())['clips']
        self.origin=json.loads((root/'calibration/origins.json').read_text())['silhouettes.json']['origins']
        # Derive the actor-level scale from all original unarmed standing
        # cells. Establish direction pivots once, only on that neutral set.
        heights=[]
        for d in range(6):
            for i in range(12):
                box=archive.low(142,0,i,d).getchannel('A').getbbox()
                heights.append(box[3]-box[1])
        self.h=float(np.median(heights))
        self.ppm=self.h/1.72
        self.offsets=[]
        for d in range(6):
            im,ox,oy,density=game.cell('Vault','free/Idle',0,d)
            l,t,r,b=im.getchannel('A').point(lambda x:255 if x>=105 else 0).getbbox()
            metric=np.array([(l+r)/2-ox,b-oy])/density
            neutral=archive.low(142,0,0,d)
            a,c,e,f=neutral.getchannel('A').getbbox()
            pivot=np.array([(a+e)/2-neutral.width/2,f-neutral.height])-metric*self.ppm
            self.offsets.append(pivot)

    def old(self,action,i,d):
        b=self.src.clips[action]
        if b['views']==1 and d!=5:
            return None
        art=self.src.low(142,b['original'],i,d)
        x,y=np.array([art.width/2,art.height])+self.offsets[d]
        return art,x,y,self.ppm

    def remastered(self,action,i,d):
        b=self.src.clips[action]
        n=b['remaster']
        if n is None or (b['views']==1 and d!=5):
            return None
        im,x,y=self.src.high(n,i,d)
        sheet=self.src.sheets[n]
        w,h=sheet['x'][-1],sheet['y'][-1]
        row,col=self.src.indices(sheet,i,d)
        if n in R6_NAMES:
            key=R6_NAMES[n]
            reg=self.maps[key]
            sx=w/reg['width']
            sy=h/reg['height']
            left,top=self.origin[key][HEADINGS[d]]
            return im,(reg['x'][col]+left)*sx-x,(reg['y'][row]+top)*sy-y,R6_SCALE[n]*sy
        low,ox,oy,ppm=self.old(action,i,d)
        sx=w/(low.width*sheet['cols'])
        sy=h/(low.height*sheet['rows'])
        return im,(low.width*col+ox)*sx-x,(low.height*row+oy)*sy-y,ppm*sy

    def report(self):
        return dict(actor='Vault',standing_pixels=self.h,pixels_per_metre=self.ppm,
                    original_offset_from_centre_bottom=[d.tolist() for d in self.offsets],
                    axes=HEADINGS,notes=[
                        'Original source uses a single scale. Offset from centre bottom is frozen by heading from the neutral set.',
                        'Previously calibrated remasters use archive R6 origin and density. Others inherit original sheet registration.',
                        'No motion-dependent alignment. Unknown strip headings are shown only in the inferred NW column.',
                        'Mask comparison omits game shadows, light and blood overlay layers unless specified.'])


def place(image,cell,ppm,x,y,nearest=False):
    """Display original raster in its registered coordinate frame."""
    if cell is None:
        return
    im,ox,oy,unit=cell
    scale=ppm/unit
    w,h=max(1,round(im.width*scale)),max(1,round(im.height*scale))
    sprite=im.resize((w,h),Image.Resampling.NEAREST if nearest else Image.Resampling.LANCZOS)
    image.alpha_composite(sprite,(round(x-ox*scale),round(y-oy*scale)))


def alpha_mask(cell,ppm=100,origin=(212,243),size=(424,342),nearest=False):
    im,ox,oy,unit=cell
    s=ppm/unit
    w,h=round(im.width*s),round(im.height*s)
    tile=im.getchannel('A').resize((w,h),Image.Resampling.NEAREST if nearest else Image.Resampling.BILINEAR)
    canvas=Image.new('L',size)
    a,b=round(origin[0]-ox*s),round(origin[1]-oy*s)
    canvas.paste(tile,(a,b))
    data=np.asarray(canvas)>105
    if int(data.sum())!=int((np.asarray(tile)>105).sum()):
        raise ValueError(('uncaptured silhouette',im.size,ox,oy,unit))
    return data


def iou(a,b):
    n=int(np.count_nonzero(a|b))
    return float(np.count_nonzero(a&b)/n) if n else None
