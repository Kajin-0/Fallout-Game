"""Build a local review from paired dispatch logs and original registered cells.

Both game banks are read from the tested stages. The comparison deliberately
does not paint world effects, dynamic shadows or projectiles onto actors.
The film is the source for the composed frames. No pixel is resampled here.
"""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import argparse
import json
import sys

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'animation'))
from banks_io import Runtime, HEADINGS, landing

ACTORS=('Vault','Combat','Metal','Leather','Jacket')
NAMES=('Vault 13','Combat armor','Metal armor','Leather armor','Leather jacket')
ITEMS={
    'ripper':'Ripper', 'm60':'M60', 'rocketLauncher':'Rocket launcher',
    'flamer':'Flamer', 'smg10':'10 mm SMG', 'pistol':'10 mm pistol',
    'pistol223':'.223 pistol', 'huntingRifle':'Hunting rifle',
    'combatShotgun':'Combat shotgun', 'laserRifle':'Laser rifle',
    'spear':'Spear', 'throwingSpear':'Throwing spear',
    'fragGrenade':'Frag grenade', 'molotov':'Molotov cocktail',
}
FAMILY={'ripper':'knife','m60':'heavy','flamer':'heavy','combatShotgun':'huntingRifle',
        'laserRifle':'huntingRifle','pistol223':'pistol','throwingSpear':'spear',
        'molotov':'free','fragGrenade':'free'}
FIRST={'knife':29,'spear':51,'pistol':59,'smg10':67,'huntingRifle':76,
       'heavy':85,'rocketLauncher':103}
OPERATION={'reach':'Thrust at two hexes','reachAim':'Aimed thrust at two hexes',
           'single':'Single shot','burst':'Burst','fire':'Aimed shot','cast':'Throw',
           'lob':'Throw','counter':'Dodge','hit1':'Hit from front','hit2':'Hit from rear',
           'idle':'Idle','walk':'Walk','draw':'Draw','stow':'Stow','brow':'Brow wipe'}
ORDER=('single','reach','reachAim','burst','fire','cast','lob','draw','idle','brow','walk','counter','stow','hit1','hit2')
RIFLES=('combatShotgun','huntingRifle','laserRifle')


def load(p):
    return json.loads(p.read_bytes())


def normalized(actor,pose):
    """Same Build 18 compatibility keys as castFrame. Never invent missing views."""
    if isinstance(pose,str):
        key,frame=pose.split(':')
        return key,int(frame)
    if pose>=300 and pose<400:
        for limit,key,start in [(306,'Equip',300),(317,'Idle',306),(325,'Walk',317)]:
            if pose<limit:return 'pistol/'+key,pose-start
        if pose==325:return 'pistol/Idle',0
        if pose<330:return 'pistol/High',pose-325
        if pose<=332:return 'pistol/Low',(2,3,5)[pose-330]
    if 119<=pose<135:return 'free/Kick',pose-119
    if 200<=pose<221:
        if actor=='Vault':
            if pose>=212:return 'free/Dodge',pose-212
            if pose>=206:return 'free/Hit2',pose-206
        elif pose>=205:return 'free/Dodge',pose-205
        return 'free/Hit1',pose-200
    if 109<=pose<119:
        if actor=='Vault':return 'free/Punch',pose-109
        return ('free/Punch',pose-110) if 110<=pose<=117 else ('free/Idle',0)
    if pose==0:return 'free/Idle',0
    if 1<=pose<=16:return 'free/Walk',pose-1
    raise ValueError((actor,pose))


class Source:
    def __init__(self,base):
        self.base=base
        index=base/'review/Inspector/reference-index.json'
        self.reference=index.parent
        self.plates={}
        for key,group in load(index).items():
            label=group['note'].split()
            if label[:2]==['Original','block']:
                self.plates[int(label[2])]=group
        self.grid=load(base/'reference/old/grids.json')['142']
        neutral=self.plates[0]['low'][0]
        # The supplied neutral frame establishes one origin per row.
        self.fixed=[(cell[5]-cell[3]/2,cell[6]-cell[4],cell[7]) for cell in neutral]
        self.sheet=neutral[0][0]
        self.padding={}

    def flame_padding(self,d):
        # Block 94 has two cell layouts. Three exposures include the long
        # plume and one is the clear end pose. Recover the layout from
        # exact repeated blue suit pixels in the source alone. Use one
        # offset per row for the entire plume, even on the lit middle key.
        if d in self.padding:return self.padding[d]['offset']
        block=self.grid[94]
        x,y,r,b=block['box']
        if (block['rows'],block['cols'],r-x,b-y)!=(6,4,896,912):
            raise ValueError('Unknown flame sheet layout')
        with Image.open(self.reference/self.sheet) as sheet:
            tiles=[sheet.crop((x+i*224,y+152*d,x+(i+1)*224,y+152*(d+1))).convert('RGBA') for i in (0,2,3)]
        if tiles[0].tobytes()!=tiles[1].tobytes():
            raise ValueError('Unrecognized flame repeat')
        def suit(tile):
            points=defaultdict(list)
            pixels=tile.load()
            for v in range(tile.height):
                for u in range(tile.width):
                    p=pixels[u,v]
                    if p[3]>100 and p[2]>p[0]+7 and p[2]>p[1]+1:
                        points[p].append((u,v))
            return points
        first,clear=suit(tiles[0]),suit(tiles[2])
        votes=Counter((u-x,v-y) for rgb,points in first.items()
                      for u,v in points for x,y in clear.get(rgb,()))
        (offset,score),(_,other)=votes.most_common(2)
        if score<200 or score<other*2:
            raise ValueError(('Cannot establish a unique packed origin',d,score,other))
        self.padding[d]=dict(offset=offset,matches=score,runner_up=other)
        return offset

    def count(self,block):
        if block in self.plates:return len(self.plates[block]['low'])
        entry=self.grid[block]
        if entry['rows']!=6:raise ValueError(block)
        return entry['cols']

    def cell(self,block,i,d,high=False):
        if block in self.plates:
            rows=self.plates[block].get('high' if high else 'low')
            if not rows or not rows[i][d]:return None
            path,x,y,w,h,ox,oy,ppm=rows[i][d]
            if not all(int(n)==n for n in (x,y,w,h)):raise ValueError('Nonintegral source crop')
            return self.reference/path,tuple(map(int,(x,y,x+w,y+h))),ox,oy,ppm
        if high:return None
        m=self.grid[block]
        if m['rows']!=6 or not (0<=d<6 and 0<=i<m['cols']):raise ValueError((block,i,d))
        x,y,r,b=m['box']
        w,h=(r-x)/m['cols'],(b-y)/6
        a,c,e,f=[round(k) for k in (x+i*w,y+d*h,x+(i+1)*w,y+(d+1)*h)]
        dx,dy,ppm=self.fixed[d]
        if block==94 and i<3:
            u,v=self.flame_padding(d)
            dx+=u
            dy+=v
        return self.reference/self.sheet,(a,c,e,f),(e-a)/2+dx,f-c+dy,ppm

    def title(self,block):
        m=self.plates.get(block)
        return m['note'] if m else 'Original block '+str(block)


class Installed:
    def __init__(self,servants,optional):
        self.base=servants
        self.runtime=Runtime(servants)
        self.reg={}
        self.optional=optional
        if optional:
            script=(servants/'engine/male.js').read_text()
            prefix='window.actorTakes=registeredTakes('
            self.reg=json.JSONDecoder().raw_decode(script,script.index(prefix)+len(prefix))[0]

    def region(self,skin,d,pose):
        key,i=normalized(skin,pose)
        if key.startswith('@'):
            key=key[1:]
            bank=self.reg[skin][key]
            if not bank.get('native'):
                body,shadow,*_=bank['frames'][i][d]
                def info(layer):
                    x,y,w,h,ox,oy,ppm=layer
                    return self.base/bank['src'],(x,y,x+w,y+h),ox,oy,ppm
                return info(body),info(shadow) if shadow else None
        if self.optional:key,i=landing(skin,key,i)
        name,*region=self.runtime.region(skin,key,i,d)
        shadow=None
        s=self.runtime.humanLayers[skin]['shadows'].get(f'{key}:{i}')
        if s and isinstance(pose,str):
            page,x,y,w,h,ox,oy,scale=s[d]
            shadow=(self.base/self.runtime.humanSheets[page],(x,y,x+w,y+h),ox,oy,127.5/scale)
        return (self.base/name,*region),shadow


class Book:
    """Deduplicate exact pixel arrays, preserving each distinct anchor and scale."""
    def __init__(self,folder):
        self.out=folder
        self.folder=folder/'Plates'
        self.refs={}
        self.rows=[]
        self.tile={}
        self.pages=[]
        self.req=defaultdict(list)
        self.files={}

    def add(self,reg):
        if not reg:return None
        file,box,ox,oy,ppm=reg
        if min(box)<0 or not all(isinstance(v,int) for v in box) or ppm<=0:
            raise ValueError((file.name,box,ox,oy,ppm))
        key=(file.resolve(),box,ox,oy,ppm)
        if key not in self.refs:
            self.refs[key]=k=len(self.rows)
            self.rows.append([None,None,None,None,None,round(ox,5),round(oy,5),round(ppm,6)])
            self.req[key[0]].append((box,k))
        return self.refs[key]

    def save(self,group):
        if not group:return
        canvas=Image.new('RGBA',(max(x+im.width+1 for im,x,y in group),
                                 max(y+im.height+1 for im,x,y in group)))
        for im,x,y in group:canvas.paste(im,(x,y))
        raw=canvas.tobytes()
        label=sha256(str(canvas.size).encode()+raw).hexdigest()[:24]
        path=self.folder/(label+'.webp')
        if not path.exists():
            dest=path.with_suffix('.part')
            canvas.save(dest,format='WEBP',lossless=True,exact=True,method=2,quality=40)
            dest.replace(path)
        with Image.open(path) as check:
            if check.size!=canvas.size or check.convert('RGBA').tobytes()!=raw:
                raise ValueError('Pixel round-trip failed on '+label)
        self.pages.append(path.relative_to(self.out).as_posix())

    def finish(self):
        self.folder.mkdir(parents=True,exist_ok=True)
        group=[]
        x=y=bottom=1
        for n,(file,requests) in enumerate(self.req.items(),1):
            with Image.open(file) as src:
                for box,k in requests:
                    if box[2]>src.width or box[3]>src.height:raise ValueError((file.name,src.size,box))
                    im=src.crop(box).convert('RGBA')
                    w,h=im.size
                    stamp=(w,h,sha256(im.tobytes()).digest())
                    tile=self.tile.get(stamp)
                    if tile is None:
                        if w>2500 or h>2500:raise ValueError((file.name,w,h))
                        if x+w+1>2048:x,y=1,bottom
                        if y+h+1>2048 and group:
                            self.save(group)
                            group=[]
                            x=y=bottom=1
                        tile=[len(self.pages),x,y,w,h]
                        group.append((im,x,y))
                        self.tile[stamp]=tile
                        x+=w+2
                        bottom=max(bottom,y+h+2)
                    self.rows[k][:5]=tile
            if n%20==0:print('Read',n,'/',len(self.req),'pages',len(self.pages),'unique cells',len(self.tile),flush=True)
        self.save(group)
        return dict(images=self.pages,regions=self.rows)


def ticks(left,right,ref,skin,d,op,weapon):
    """Paired observed key starts. Distinguish gear paints from logic samples."""
    for k in right:
        if k not in ('poses','movement','paints') and left[k]!=right[k]:
            raise ValueError((skin,d,op,weapon,k))
    if left.keys()!=right.keys():raise ValueError('Unpaired trace')
    rate=right['hz']
    hits=[]
    if op in ('draw','idle','stow','brow'):
        if left['swap']!=right['swap']:raise ValueError('Different switch clocks')
        if op in ('idle','brow'):
            # Begin both tracks at the first common observed paint tick.
            # No prepaint frame is guessed or temporally shifted per actor.
            start=max(left['paints'][0][0],right['paints'][0][0])
            end=right['swap']
        else:
            start,end=right['swap'],right['completed']+1
        def stream(r):
            started=[(k,p) for k,p,*_ in r['paints'] if k<=start]
            items=([(0,started[-1][1])] if started else [])+[
                ((k-start)*1000/rate,p) for k,p,*_ in r['paints'] if start<k<end]
            if not items or items[0][0]!=0:raise ValueError(('No observed opening',r['id'],start))
            return items
        if op in ('draw','stow'):hits.append([right['gate'][1],'Slot ready'])
        return 1000*(end-start)/rate,hits,stream(left),stream(right)
    if op=='walk':
        # The sampled actor cells are in-place. Preserve the F04 clock and
        # keep the proof of translation in the original two-hex trace.
        def stream(r):
            t=r['steps'];rows=[]
            for key,pose,pos in r['movement']:
                i=next(j for j,step in enumerate(t) if step[:2]==pos[:2])
                rows.append((i*1000/rate,pose))
            return rows
        return len(right['steps'])*1000/rate,hits,stream(left),stream(right)
    def stream(r):
        seq=[]
        for pose,t,_,_,*draw in r['poses']:
            if weapon in RIFLES and draw and isinstance(draw[0],str):pose=draw[0]
            seq.append((t*1000,pose))
        return seq
    kind,wind,span=right['info'][:3]
    if right.get('release'):hits.append([right['release'][0]*1000,'Release'])
    name=('Miss' if op=='counter' else 'Hit' if op.startswith('hit') else
          'Contact' if kind=='punch' else 'Discharge')
    hits.append([wind*1000,name])
    return span*1000,hits,stream(left),stream(right)


def reference_rows(src,op,item,span,events,poses):
    """Use the printed frame order. Sheet timings are inferred, never measured."""
    family=FAMILY.get(item,item)
    offset=FIRST.get(family)
    wind=events[-1][0] if events else 0
    def stamp(key,default):
        return next((t for t,v in poses if key in str(v)),default)
    def slope(block,a=0,b=span,start=0,stop=None):
        n=stop or src.count(block)
        if not 0<=start<n<=src.count(block) or b<=a:
            raise ValueError(('Invalid source interval',block,a,b,start,n))
        return [(a+(b-a)*(i-start)/(n-start),block,i) for i in range(start,n)]
    def hinged(block,hit,t):
        return slope(block,0,t,stop=hit)+slope(block,t,span,hit)
    def series(head,mid,tail,start,end,hit=0):
        top=slope(head,0,start)
        if hit:top+=slope(mid,start,wind,stop=hit)
        return top+slope(mid,wind,end,hit)+slope(tail,end,span)
    if op in ('idle','brow'):
        k=offset
        # Match the in-game dwell around the gesture, with no synthetic
        # exposures inserted in the original row itself.
        act=next((i for i,(_,v) in enumerate(poses) if str(v).endswith(':1')),None)
        if act:
            first=poses[act][0]
            last=next((t for t,v in poses[act+1:] if str(v).endswith(':0')),span)
            out=[(0,k,0)]+slope(k,first,last,start=1)
            if last<span:out.append((last,k,0))
            return out
        return slope(k)
    if op=='counter':
        t=max(0,wind-125)
        return slope(offset+4,t,min(span,t+500))
    if op.startswith('hit'):
        return slope(6 if op=='hit1' else 7,wind,min(span,wind+280))
    if op in ('walk','draw','stow'):
        return slope(offset+{'walk':1,'draw':2,'stow':3}[op])
    if op=='lob':return slope(10)
    if op=='cast':return hinged(58,8,events[0][0])
    if family=='knife':return hinged(34,4,wind)
    if family=='spear':return hinged(56,3,wind)
    if family=='pistol':
        return series(64,66,65,stamp('@pistol/Fire:0',wind-62),min(span-100,wind+330),1)
    if family=='heavy':
        n=94 if item=='flamer' else 93 if op=='burst' else 92
        return series(90,n,91,wind,stamp('/Lower:0',span-230))
    if family=='rocketLauncher':
        return series(108,110,109,stamp('/Launch:0',wind-60),stamp('/Lower:0',span-230),1)
    if family=='smg10':
        return series(72,75 if op=='burst' else 74,73,wind-68,span-272,1)
    if family=='huntingRifle':return series(81,84 if op=='burst' else 83,82,wind,span-340)
    raise ValueError((family,op))


def tidy(millis):
    return round(millis,3)


def describe(op,item):
    verb=OPERATION[op]
    if item in ('ripper','spear') and op in ('fire','single'):
        verb='Aimed thrust' if op=='fire' else 'Thrust'
    if item=='flamer' and op=='single':verb='Fire'
    if item=='rocketLauncher' and op in ('single','fire'):verb='Launch' if op=='single' else 'Aimed launch'
    notes={
        'draw':'Equip in the inactive hand. Swap to it outside combat.',
        'stow':'Hold the item outside combat. Swap to an empty hand.',
        'idle':'Stand still outside combat with the weapon equipped.',
        'brow':'Wait outside combat with a pistol drawn.',
        'walk':'Move through two open hexes with the weapon drawn. The comparison isolates each selected pose in place.',
        'lob':'Use Throw on a legal target. The item and blast belong to the game scene.',
        'cast':'Use Throw with a throwing spear. The detached spear travels separately after release.',
        'counter':'End turn. This sample uses a missed claw attack.',
        'hit1':'End turn facing the attacker and take a hit. The source is an unarmed body reaction.',
        'hit2':'End turn facing away and take a hit. The source is an unarmed body reaction.',
        'burst':'Load the weapon, select Burst and attack.',
        'fire':'Select Aim and target the tail. The printed sheet is the class reference. Height follows the existing game target.',
        'reach':'Attack with a spear across two clear hexes. Target depth selects the available reach.',
        'reachAim':'Select Aim and the tail across two clear hexes. Contact is frame 3 in the game and the reference.',
        'single':'Choose the default attack on a legal target.'
    }
    return verb,notes[op]


def log_pair(left,right,operation):
    equipment=operation in ('draw','stow','brow')
    key='rows' if equipment else 'trials'
    logs=[load(f/('equipment.json' if equipment else 'trace.json')) for f in (left,right)]
    for v in logs:
        if not v.get('complete') or v['errors'] or v['network' if equipment else 'external']:
            raise ValueError(('Incomplete control',operation))
    for x,y in zip(*(v[key] for v in logs),strict=True):
        if x['actor'] not in ACTORS or x['id'] not in ITEMS:continue
        if operation=='brow' and x['id']!='pistol':continue
        yield operation,x,y
        if operation=='stow' and x['id'] in ('smg10','spear','rocketLauncher','m60','flamer','huntingRifle'):
            yield 'idle',x,y


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path,help='Private A01 reference root')
    p.add_argument('control',type=Path,help='F04 servants folder')
    p.add_argument('candidate',type=Path,help='Candidate servants folder')
    p.add_argument('out',type=Path)
    p.add_argument('--pair',nargs=3,action='append',metavar=('ACTION','CONTROL_LOG_DIR','NEW_LOG_DIR'),required=True)
    p.add_argument('--actors',nargs='+',choices=ACTORS,default=ACTORS)
    p.add_argument('--items',nargs='+',choices=tuple(ITEMS),default=tuple(ITEMS))
    p.add_argument('--plan',action='store_true')
    args=p.parse_args()
    src=Source(args.source)
    f04=Installed(args.control,False)
    a02=Installed(args.candidate,True)
    cache=Book(args.out)
    groups={}
    for kind,old,new in args.pair:
        for op,x,y in log_pair(Path(old),Path(new),kind):
            actor,item,d=x['actor'],x['id'],x['d']
            if actor not in args.actors or item not in args.items:continue
            if op not in ORDER:raise ValueError(op)
            key=(op,item,actor,d)
            if key in groups and groups[key][0]['hz']>=x['hz']:continue
            groups[key]=x,y
    data={}
    for (op,item,skin,d),(x,y) in groups.items():
        span,marks,prev,post=ticks(x,y,src,skin,d,op,item)
        code=item+'-'+op
        name,note=describe(op,item)
        entry=data.setdefault(code,dict(item=ITEMS[item],action=name,details=note,views={},blocks=[]))
        views=entry['views'].setdefault(skin,[None]*6)
        if views[d] is not None:raise ValueError('Duplicate direction')
        ref=reference_rows(src,op,item,span,marks,post)
        guide=[]
        for t,block,i in ref:
            if block not in entry['blocks']:entry['blocks'].append(block)
            guide.append([tidy(t),block,i,cache.add(src.cell(block,i,d)),cache.add(src.cell(block,i,d,True))])
        def install(game,seq):
            result=[]
            for t,k in seq:
                if t>span+.1 or t<0:raise ValueError((op,item,k,t,span))
                body,shade=game.region(skin,d,k)
                result.append([tidy(t),k,cache.add(body),cache.add(shade)])
            return result
        views[d]=dict(span=tidy(span),hz=y['hz'],events=marks,source=guide,
                      before=install(f04,prev),after=install(a02,post))
    if not data:raise ValueError('No paired views')
    for key,entry in data.items():
        entry['source']=' · '.join(src.title(k) for k in entry['blocks'])
        for name,views in entry['views'].items():
            if not all(views):raise ValueError(('Missing view',key,name))
    print(len(groups),'views,',len(data),'commands,',len(cache.refs),'linked regions,',len(cache.req),'sources',flush=True)
    if args.plan:return
    if (args.out/'Book.js').exists():raise ValueError('Supply a fresh output directory')
    result=cache.finish()
    def paint(records):
        return [cache.rows[r[2]] for r in records]
    for action in data.values():
        for views in action['views'].values():
            for v in views:
                v['change']=paint(v['before'])!=paint(v['after'])
                v['timing']=[t[0] for t in v['before']]!=[t[0] for t in v['after']]
    result.update(flamePadding=src.padding,direction=HEADINGS,actors=dict(zip(ACTORS,NAMES)),actions=data)
    content=json.dumps(result,separators=(',',':'),ensure_ascii=False,allow_nan=False)
    (args.out/'Book.js').write_text('window.reviewBook='+content+';\n')
    print(len(cache.pages),'pages',len(cache.tile),'unique crops',len(content),'index characters')


if __name__=='__main__':main()
