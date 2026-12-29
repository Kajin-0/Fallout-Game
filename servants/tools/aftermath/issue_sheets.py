"""Private interim ORIGINAL sprite pages. These are not modeled performances.

Compile only the female equipment, effects and grips that need a bridge.
No image resampling or rig data here. A sheet is accepted by content,
never a filename, the similar Vault 1 suit or the workwear NPC.
"""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import json
from statistics import median
import numpy as np
from scipy.signal import correlate
import zipfile
from PIL import Image
from shelves import pack


SHEETS = {
    133: ('Vault','dcb68124af28c4ff6b506bf2b8a0071a4fe2bef704cd7d809f752293f671e459'),
    124: ('Combat','7b510d5ea48255539f2f55e336c6c038503961d7d615bde7d844547ad3665ec5'),
    125: ('Leather','cb696ad7a1cbf21689e5cb96b650c19a36b39f91728d55231d557b35846a5e65'),
    126: ('Jacket','cb1fb7ab9194c90c5b68cd47254c2c31bf0dd8014eb9c1bc15c100fb07e9a4b1'),
    127: ('Metal','caedf2e87c916cb2268d5a780b514b2f46169eb02b2e0ff7eede4ad037f318c3'),
}
GROUPS = dict(Pistol='pistol',SMG='smg10',Rifle='huntingRifle',Heavy='heavy',
              Spear='spear',Knife='knife',Rocket='rocketLauncher',Minigun='minigun')
FREE = dict(Idle='Survey',Walk='Walk',Use='Use',Hit='Hit1',Hit2='Hit2',
            Kick='Kick',Run='Run',Punch='Punch',Dodge='Dodge',Throw='Throw')
FREE['Pick Up']='Pickup'
DOWN = {'Knockdown Backwards':'Back','Knockdown Forwards':'Forward',
        'Chunk death':'Chunk','Ripped to pieces':'Ripped','Chestburst':'Chest',
        'Chopped':'Chopped','Explode':'Explode','Meltdown':'Meltdown',
        'LayStill on Back':'Supine','LayStill on Chest':'Prone',
        'LayStill on Back Bloodpool':'Pool','LayStill on Chest Bloodpool':'FrontPool'}
TAKES = {'Shot':'Raise','Shot2':'Lower','Shot3':'Single','Swing':'Swing'}
# 60 reference pixels vs 282 native camera pixels at 153 px/m.
PPM = 32.5


def identity(label):
    if label in DOWN:
        return 'body/'+DOWN[label]
    if label in FREE:
        return 'free/'+FREE[label]
    family,_,move=label.partition(' ')
    if family in GROUPS:
        return GROUPS[family]+'/'+TAKES.get(move,move)


def open_sheet(archive, entry, sid):
    data=archive.read(entry['member'])
    if sha256(data).hexdigest()!=SHEETS[sid][1]:
        raise ValueError(('Unexpected original',sid))
    image=Image.open(BytesIO(data))
    if image.mode!='P' or image.getpalette()[:6]!=[11,0,11,255,0,255]:
        raise ValueError('Palette/key mismatch')
    return image


def extract(image, block, sid):
    x,y,r,b=block['box']
    n,rows=block['cols'],block['rows']
    if sid==133 and block['label']=='Rifle Shot' and b-y==385:
        b-=1  # Last separator line on the page
    if (r-x)%n or (b-y)%rows or not (0<=x<r<=image.width and 0<=y<b<=image.height):
        raise ValueError(block['box'])
    w,h=(r-x)//n,(b-y)//rows
    def crop(k,d):
        u,v=x+w*k,y+h*d
        tile=image.crop((u,v,u+w,v+h))
        alpha=tile.point([0,0]+[255]*254,mode='L')
        if not alpha.getbbox():
            return None
        frame=tile.convert('RGBA')
        frame.putalpha(alpha)
        return frame
    if rows==1 and block['kind']=='facing' and n==6:
        return [[crop(k,0) for k in range(6)]],6
    if rows==1 or block['label']=='Chopped':
        # A single fall, wrapped on some sheets. No mirrored or invented
        # viewing angles. Mark this limitation in the installed metadata.
        cells=[crop(k,d) for d in range(rows) for k in range(n)]
        return [[cell]*6 for cell in cells if cell is not None],1
    if rows!=6:
        raise ValueError(block['label'])
    return [[crop(k,d) for d in range(6)] for k in range(n)],6


def register(frames,key):
    family,part=key.split('/')
    w,h=frames[0][0].size
    if family=='body':
        if part in ('Supine','Prone','Pool','FrontPool'):
            return [(w/2,h*.53)]*6
        # Keep the same point on the ground during the fall.
        bounds=frames[0][0].getbbox()
        return [((bounds[0]+bounds[2])/2,min(h-3,bounds[3]-4))]*6
    # Keep one ground anchor across the action. Infer it from boot
    # clusters without following a muzzle flash or the exported shadow.
    anchors=[]
    for d in range(6):
        pairs=[]
        for row in frames:
            im=row[d]
            lo,top,r,b=im.getbbox()
            low=max(0,b-12)
            rgb=im.crop((0,low,w,b))
            mask=rgb.convert('L').point([0]*26+[255]*230)
            mask.paste(0,mask=rgb.getchannel('A').point([255]+[0]*255))
            box=mask.getbbox()
            if box:
                pairs.append(((box[0]+box[2])/2,low+box[3]))
        if not pairs:
            raise ValueError(key)
        x,y=map(median,zip(*pairs))
        if part in ('Walk','Run'):
            x=w/2
        anchors.append((x,y-(1 if d in (1,4) else 3.5)))
    return anchors


def lock_feet(rows, key):
    group,part=key.split('/')
    fixed=register(rows,key)
    if part not in ('Raise','Lower','Single','Burst','Flame','Launch'):
        return [fixed]*len(rows)
    # The exported cells centre ink, so the actor shifts as the fire cone
    # grows. Follow the boot pixels of the recovered pose, never the blast.
    if part!='Flame':
        aligned=[]
        for row in rows:
            line=[]
            for d,im in enumerate(row):
                # Non-flame strips share the ground scanline. Discharge
                # light changes the palette but leaves both calves intact.
                a=np.asarray(im)
                mask=a[-17:-8,:,3]>0
                x=np.nonzero(mask)[1]
                pivot=(float(np.median(x))+.5) if len(x) else fixed[d][0]
                line.append((pivot,fixed[d][1]))
            aligned.append(line)
        return aligned
    ix=-1
    base=register([rows[ix]],key)
    def ink(im):
        a=np.asarray(im)
        return ((a[:,:,3]>0)&(a[:,:,:3].max(2)<175)).astype(float)
    out=[[] for _ in rows]
    for d,(x,y) in enumerate(base):
        ref=ink(rows[ix][d])
        left,top=max(0,int(x)-15),max(0,int(y)-19)
        stencil=ref[top:top+26,left:left+30]
        for i,row in enumerate(rows):
            mat=ink(row[d])
            if i==ix%len(rows):
                out[i].append((x,y))
                continue
            cross=correlate(mat,2*stencil-1,mode='valid',method='fft')
            v,u=np.indices(cross.shape)
            cost=.025*(abs(u-left)+abs(v-top))
            a,b=np.unravel_index((cross-cost).argmax(),cross.shape)
            out[i].append((float(x+b-left),float(y+a-top)))
    return out


def sockets(frames,anchors):
    # Muzzle estimate from the last raised silhouette, before the flash.
    marks=[]
    for d,im in enumerate(frames[-1]):
        x,y=anchors[d]
        u,v=im.getchannel('A').crop((0,0,im.width,int(y-15))).getbbox()[::2]
        tip=v-1 if d<3 else u
        line=im.crop((tip,0,tip+1,int(y-15))).getbbox()
        marks.append([round((tip-x)/PPM,5),round(((line[1]+line[3])/2-y)/PPM,5)])
    return marks


def build(archive, index, out):
    out.mkdir(exist_ok=True,parents=True)
    entries=json.loads((index/'inventory.json').read_bytes())['entries']
    grids=json.loads((index/'old/grids.json').read_bytes())
    if len(grids['133'])!=116:
        raise ValueError('Expected sheet 133 with 116 strips')
    manifest={}
    with zipfile.ZipFile(archive) as store:
        for sid,(skin,digest) in SHEETS.items():
            sheet=open_sheet(store,entries[sid],sid)
            groups={}
            result=manifest[skin]={}
            for number,block in enumerate(grids[str(sid)]):
                key=identity(block['label'])
                if not key or (sid==133 and key.startswith('free/')):
                    continue
                family,part=key.split('/')
                if key in result:
                    raise ValueError('Duplicate '+key)
                rows,directions=extract(sheet,block,sid)
                if not rows or not all(all(row) for row in rows):
                    raise ValueError(('Incomplete',sid,key))
                anchors=lock_feet(rows,key)
                cells=groups.setdefault(family,[])
                result[key]=node=dict(source=[sid,number],directions=directions,frames=[])
                if key=='spear/Throw':
                    # Last gripped spear before the flight event.
                    node['release']=sockets([rows[7]],anchors[7])
                if part=='Raise':
                    node['muzzle']=sockets(rows,anchors[-1])
                for row,pivots in zip(rows,anchors):
                    layers=[]
                    for d,im in enumerate(row):
                        info=dict(origin=pivots[d])
                        cells.append((info,im))
                        layers.append(info)
                    node['frames'].append(layers)
            for group,cells in groups.items():
                empty={}
                cells.append((empty,Image.new('RGBA',(1,1))))
                atlas=pack(out/('ref-'+skin+'-'+group+'.webp'),cells,1360)
                for key,row in result.items():
                    if not key.startswith(group+'/'):
                        continue
                    row.update(file=atlas['file'],size=atlas['size'],sha256=atlas['sha256'])
                    blank=[*empty['rect'],0,0,PPM]
                    row['frames']=[[[[*item['rect'],*item['origin'],PPM],blank] for item in line]
                                   for line in row['frames']]
            print(sid,skin,len(result),flush=True)
    (out/'refs.json').write_text(json.dumps(manifest,separators=(',',':')))
    return manifest


if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('archive','index','out'):
        p.add_argument(arg,type=Path)
    args=p.parse_args()
    build(args.archive,args.index,args.out)
