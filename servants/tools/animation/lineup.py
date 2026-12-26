"""Synchronized, registered six-view boards for the private motion review.

All lanes share a single scale and pivot for the entire take. Sheet order is
preserved. Interpreted exposure lengths belong to the action, not the sheet.
"""
import argparse
from collections import defaultdict
import gc
import json
from pathlib import Path
import subprocess
import time

from PIL import Image,ImageDraw
from banks_io import HEADINGS
from review_io import Reader,composite
from reel import page,label,ffmpeg,verify,digest,encode,SIZE,PAPER,SOFT,STEEL,LINE,DARK,BAY,MINT,GOLD,ROSE,WASH

FPS=40
ROOT_X=230
CELL=210
SETS={
    2:('Contact',[
        ('Combat','spear/Equip'),('Combat','spear/Thrust'),('Combat','spear/Throw'),
        ('Metal','huntingRifle/Equip'),('Leather','huntingRifle/Equip'),('Jacket','huntingRifle/Equip'),
        ('Radscorpion','free/Strike')]),
    3:('Hands and reach',[
        ('Vault','knife/Equip'),('Vault','knife/Idle'),('Vault','knife/Dodge'),('Vault','knife/Thrust'),
        ('Vault','knife/Slash'),('Vault','knife/Throw'),('Vault','knife/Unequip'),('Vault','free/Throw'),
        ('Vault','hammer/Equip'),('Vault','hammer/Slash'),('Vault','hammer/Unequip')]),
    4:('Weapon handling',[
        ('Vault','pistol/Idle'),('Vault','pistol/Equip'),('Vault','pistol/High'),('Vault','pistol/Unequip'),
        ('Vault','huntingRifle/Raise'),('Vault','huntingRifle/Fire'),('Vault','huntingRifle/Lower'),
        ('Vault','huntingRifle/Unequip'),('Vault','smg10/Fire'),('Vault','smg10/Inspect'),
        ('Vault','spear/Thrust'),('Vault','spear/Cast'),('Vault','spear/Swing')]),
    5:('Independent bodies',[
        ('VaultFemale','free/Walk'),('VaultFemale','free/Punch'),('Peasant','free/Walk'),
        ('Primitive','free/Plant'),('PrimitiveFemale','free/Plant'),('LongHair','free/Plant'),
        ('Dog','free/Walk'),('Dog','free/Run'),('Rat','free/Walk'),('Rat','free/Bite'),('Rat','free/Hit'),
        ('Rat','free/Fall'),('Rat','body/Pool')]),
    6:('Tail and support',[
        ('Gecko','free/Walk'),('Gecko','free/Run'),('Gecko','free/Bite'),('Gecko','free/Claw'),
        ('Gecko','body/Back'),('Gecko','body/Prone'),('Gecko','body/Pool'),
        ('Radscorpion','free/Walk'),('Radscorpion','free/Dodge'),('Radscorpion','free/Strike'),
        ('Radscorpion','free/Hit'),('Radscorpion','body/Supine'),('Radscorpion','body/Pool')]),
    7:('Ground and recovery',[
        ('Vault','body/Forward'),('Vault','body/Prone'),('Vault','body/RiseChest'),
        ('Vault','body/Back'),('Vault','body/Supine'),('Vault','body/RiseBack'),('Vault','body/PoolBack'),
        ('Vault','body/Climb'),('Vault','body/Chopped')]),
    9:('Shoulder and counter-turn',[(name,action) for action in ('huntingRifle/Draw','smg10/Snap')
                             for name in ('Vault','Combat','Metal','Leather','Jacket')]),
    16:('Stock and shaft',[
        ('Vault','huntingRifle/Seat'),('Leather','huntingRifle/Seat'),('Jacket','huntingRifle/Seat'),
        ('Vault','spear/Drive'),('Metal','spear/Drive'),('Leather','spear/Drive'),('Jacket','spear/Drive')]),
    14:('Dodge and recoil',[
        ('VaultFemale','free/Dodge'),('VaultFemale','free/Hit'),('VaultFemale','free/Hit2'),
        ('Rat','free/Dodge'),('Dog','free/Dodge'),('Dog','free/Hit'),('Dog','free/Hit2'),
        ('Dog','free/Lunge')]),
    13:('Armor and clearance',[
        ('Combat','pistol/Sleeve'),('Metal','pistol/Sleeve'),('Jacket','pistol/Sleeve'),
        ('Peasant','free/Pace'),('T51b','free/Pace'),('Enclave','free/Walk'),
        ('T51b','free/PlatePunch'),('T51b','free/PlateKick'),('T51b','free/Duck'),('T51b','free/Reel')]),
    12:('Weight and contact',[
        ('Vault','free/WalkStart'),('Vault','free/WalkStop'),('Vault','free/RunStart'),
        ('Vault','free/RunStop'),('Combat','free/RunStart'),('Leather','free/WalkStop'),
        ('Vault','free/Prepare'),('Vault','free/Guard'),('Vault','free/LowerGuard'),
        ('Metal','free/Prepare'),('Jacket','free/Guard'),('Vault','body/BleedBack'),('Vault','body/BleedChest')]),
    11:('Changing heading',[
        ('Vault','free/TurnLeft'),('Vault','free/TurnRight'),('Vault','pistol/TurnLeft'),
        ('Metal','huntingRifle/TurnRight'),('Jacket','smg10/TurnLeft'),('Leather','spear/TurnRight'),
        ('Combat','spear/TurnLeft')]),
    10:('Short stick',[
        ('Vault','stick/Idle'),('Vault','stick/Equip'),('Vault','stick/Walk'),('Vault','stick/Dodge'),
        ('Vault','stick/Thrust'),('Vault','stick/Slash'),('Vault','stick/Unequip'),
        ('Combat','stick/Equip'),('Metal','stick/Dodge'),('Leather','stick/Slash'),('Jacket','stick/Unequip')]),
    8:('Inherited terminal sequences',[
        ('Vault','body/Chest'),('Vault','body/Chunk'),('Vault','body/Explode'),('Vault','body/Ripped')]),
}
ROLES=dict(low=('Original','Pixel sheet',SOFT),high=('Remaster','Detail guide',SOFT),
           pre=('Pre-A01','Game bank',GOLD),trial=('Early study','A01  ·  V5',GOLD),
           new=('A01','Current take',MINT))


class FilmReader(Reader):
    def __init__(self,root):
        super().__init__(root/'review/Inspector')
        self.folder=root
        self.extra={}

    def path(self,file):
        if file in self.extra:return self.extra[file]
        return super().path(file)

    def earlier(self,actor,k):
        if actor!='Vault' or k.split('/')[0] not in ('knife','hammer','free'):return None
        path=self.folder/'bakes/actions-v5'/actor/(k.replace('/','-')+'.json')
        if not path.is_file():return None
        old=json.loads(path.read_text())
        if old['head_local']>1.e-11 or old['head_raster']>5.e-7:raise ValueError('Unverified early trial')
        if len(old['frames'])!=len(self.tracks[actor,k]['frames']):return None
        file=path.parent/old['atlas']['file']
        if file.parent!=path.parent or digest(file)!=old['atlas']['sha256']:raise ValueError('Unknown previous plate')
        name='trial/'+file.name
        self.extra[name]=file
        def layer(c):return [name,*c['rect'],*c['origin'],c['ppm']]
        return [[layer(c)+[layer(c['shadow']),{},None] for c in f] for f in old['frames']]


def registered(db,rows,width,height):
    """A single extent for the whole take, including shadow and pool layers."""
    box=[-.04,-.04,.04,.04]
    seen=set()
    for lane in rows.values():
        for frame in lane:
            if not frame:continue
            if len(frame)!=6:raise ValueError('Wrong direction count')
            for cell in frame:
                if not cell:continue
                for c in db.layers(cell,True):
                    key=tuple(c[:8])
                    if key in seen:continue
                    seen.add(key)
                    im,x,y,ppm=db.frame(c)
                    bounds=im.getchannel('A').getbbox()
                    if not bounds:continue
                    a,b,r,h=bounds
                    box=[min(box[0],(a-x)/ppm),min(box[1],(b-y)/ppm),
                         max(box[2],(r-x)/ppm),max(box[3],(h-y)/ppm)]
    s=min((width-18)/(box[2]-box[0]),(height-15)/(box[3]-box[1]))
    origin=[int(round(width/2-(box[0]+box[2])*s*.5)),int(round(height/2-(box[1]+box[3])*s*.5))]
    return s,*origin,box


def icon(g,x,y,color):
    g.ellipse((x-5,y-5,x+5,y+5),outline=DARK,width=3)
    g.ellipse((x-4,y-4,x+4,y+4),outline=color,width=2)
    g.point((x,y),fill=PAPER)


class Board:
    def __init__(self,db,actor,key):
        self.db=db
        self.actor=actor
        self.key=key
        track=self.track=db.tracks[actor,key]
        self.meta=db.refs.get(actor,{}).get(key,{})
        rows=self.rows={}
        for lane in ('low','high','pre','new'):
            v=db.rows(actor,key,lane)
            if v:
                rows[lane]=v
            elif lane=='pre' and track['study']:
                trial=db.earlier(actor,key)
                if trial:rows['trial']=trial
        self.n=len(track['ms'])
        if any(len(v)!=self.n for v in rows.values()):raise ValueError((actor,key,{k:len(v) for k,v in rows.items()}))
        self.h=628//len(rows)
        s,x,y,bounds=registered(db,rows,CELL,self.h)
        self.s,self.cx,self.cy=s,x,y
        self.audit=dict(actor=actor,action=key,lanes=list(rows),ppm=s,origin=[x,y],cell=[CELL,self.h],
                        extent=bounds,ms=track['ms'],events=track['events'],source=self.meta.get('note',''),
                        timing=track['clock'],status=track['label'],clipped=0,images=0,missing=0)
        self.base=self.template()

    def template(self):
        a=self.db.actors[self.actor]
        t=self.track
        field='  /  '.join(dict.fromkeys([a['title'],t['group'],t['title']]))
        im=page(field,t['label'].upper()+'    /    SIX VIEWS',
                'Shared pivot   •   %.1f px/m   •   %s'%(self.s,t['clock']))
        g=ImageDraw.Draw(im)
        for d,k in enumerate(HEADINGS):
            label(g,ROOT_X+(d+.5)*CELL,120,k,16,SOFT,'mono','mm')
        label(g,48,120,'HEADING',14,STEEL,'mono')
        for j,lane in enumerate(self.rows):
            name,caption,color=ROLES[lane]
            if lane=='new':
                caption={'fixed':'In game','same':'Retained','new':'Study','route':'Sequence'}[t['status']]
            top=139+self.h*j
            g.rounded_rectangle((48,top,1489,top+self.h-5),6,fill=BAY if lane!='new' else WASH)
            g.rectangle((48,top+12,51,top+self.h-17),fill=color)
            label(g,69,top+self.h//2-16,name,22,color,'title')
            label(g,69,top+self.h//2+15,caption,16,SOFT,'strong')
            for d in range(6):
                u=ROOT_X+d*CELL
                v=top+self.cy-2
                g.line((u,top+8,u,top+self.h-13),LINE)
                g.line((u+12,v,u+CELL-12,v),LINE)
                g.line((u+self.cx,v-3,u+self.cx,v+3),STEEL)
        source=self.meta.get('note','No matched sheet in this comparison')
        if self.actor=='Radscorpion' and self.key=='free/Strike':source+='  ·  ring marks the particle socket'
        if 'trial' in self.rows:source+='  ·  V5 uses the same key order'
        if self.actor=='Gecko':source+='  ·  no prior game bank'
        label(g,48,827,source,17,SOFT,'text',limit=1220)
        label(g,1488,827,'INFERRED VIEWS' if self.meta else 'GAME HEADINGS',15,STEEL,'mono','rm')
        return im

    def draw(self,i):
        im=self.base.copy()
        g=ImageDraw.Draw(im)
        for j,(lane,sequence) in enumerate(self.rows.items()):
            top=137+self.h*j
            frame=sequence[i] or [None]*6
            for d,c in enumerate(frame):
                u=ROOT_X+d*CELL
                if not c:
                    self.audit['missing']+=1
                    label(g,u+CELL/2,top+self.h/2,'Unobserved',14,STEEL,'text','mm')
                    continue
                tile=Image.new('RGBA',(CELL,self.h))
                self.db.paint(tile,c,self.s,self.cx,self.cy,pixel=lane=='low')
                b=tile.getchannel('A').point(lambda u:255 if u>=24 else 0).getbbox()
                if b is None:raise ValueError(('Empty plate',self.actor,self.key,lane,i,d))
                if b[0]<2 or b[1]<2 or b[2]>CELL-2 or b[3]>self.h-2:
                    self.audit['clipped']+=1
                    raise ValueError(('Recheck registration',self.actor,self.key,lane,i,d,b,self.h))
                im.paste(tile,(u,top),tile)
                self.audit['images']+=1
                if self.actor=='Radscorpion' and self.key=='free/Strike' and lane in ('pre','new') and i==3:
                    x,y=c[9]['tip']
                    icon(g,u+self.cx+self.s*x/c[7],top+self.cy+self.s*y/c[7],ROLES[lane][2])
        label(g,48,793,'KEY   %02d / %02d'%(i+1,self.n),16,PAPER,'mono')
        span=sum(self.track['ms'])
        for j,length in enumerate(self.track['ms']):
            x=230+round(sum(self.track['ms'][:j])*898/span)
            w=round(length*898/span)-3
            color=(MINT if j==i else GOLD if str(j) in self.track['events'] else LINE)
            g.rounded_rectangle((x,789,x+max(1,w),797),3,color)
        label(g,1487,792,'%4d ms    %s'%(round(sum(self.track['ms'][:i])),
                    self.track['events'].get(str(i),'').upper()),17,PAPER,'mono','rm',340)
        return im


def quarter(src,dest,frames,fps=FPS):
    """Preserve every encoded frame while expanding all timestamps by four."""
    tmp=dest.with_suffix('.part.mp4')
    subprocess.run(ffmpeg('-y','-i',src,'-map','0:v:0','-an','-c:v','copy','-bsf:v',
        f'setts=pts=PTS*4:dts=DTS*4:duration=DURATION*4,h264_metadata=tick_rate={fps//2}/1',
        '-movflags','+faststart',tmp),check=True,timeout=240)
    info=verify(tmp,frames,fps//4)
    tmp.replace(dest)
    info['file']=dest.name
    return info


def film(db,n,still=False):
    title,items=SETS[n]
    rate=80 if n==5 else FPS
    name=f'{n:02d} - {title}'
    folder=db.folder/'review/Films'
    boards=db.folder/'review/Boards'/name
    log=db.folder/'evidence/reels'/f'{n:02d}'
    for loc in (folder,boards,log):loc.mkdir(parents=True,exist_ok=True)
    first=folder/(name+' - Normal.mp4')
    slow=folder/(name+' - Quarter.mp4')
    meta=dict(title=title,rate=rate,fit='single origin and ppm fixed throughout each take',clips=[],images=[])
    start=time.monotonic()
    pts=0
    elapsed=0.
    def chapters(write):
        nonlocal pts,elapsed
        for actor,k in items:
            b=Board(db,actor,k)
            cues=b.track['events']
            focus=next((int(i) for i,c in cues.items() if any(w in c.lower() for w in
                         ['contact','impact','release','strike','catch'])),b.n//2)
            if k=='huntingRifle/Equip':focus=b.n-1
            if k=='body/Chopped':focus=7
            if k=='spear/Equip':focus=4
            b.audit.update(start=pts,focus=focus,counts=[])
            for i,duration in enumerate(b.track['ms']):
                elapsed+=duration
                count=round(elapsed*rate/1000)-pts
                if count<1:raise ValueError(('Under-sampled exposure',k,i,duration))
                b.audit['counts'].append(count)
                pts+=count
                if not write and i!=focus:continue
                image=b.draw(i)
                if i==focus:
                    f=boards/(f'{len(meta["clips"])+1:02d} '+actor+' - '+k.replace('/',' ')+'.png')
                    image.save(f,compress_level=2)
                    with Image.open(f) as check:
                        if check.tobytes()!=image.tobytes():raise ValueError('Plate changed')
                    meta['images'].append(dict(file=f.name,sha256=digest(f),size=SIZE))
                if write:
                    for _ in range(count):write(image)
            meta['clips'].append(b.audit)
            print(n,actor,k,b.audit['images'],round(b.s,2),pts,round(time.monotonic()-start,1),flush=True)
            del b
            db.page.cache_clear()
            gc.collect()
    if still:chapters(None)
    else:
        with encode(first,rate,threads=1) as write:chapters(write)
        meta['normal']=verify(first,pts,rate)
        meta['quarter']=quarter(first,slow,pts,rate)
        meta['seconds_raw']=elapsed/1000
    (log/('still.json' if still else 'complete.json')).write_text(json.dumps(meta,indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('sets',type=int,nargs='+')
    p.add_argument('--still',action='store_true')
    opt=p.parse_args()
    db=FilmReader(opt.root)
    for seq in opt.sets:film(db,seq,opt.still)
