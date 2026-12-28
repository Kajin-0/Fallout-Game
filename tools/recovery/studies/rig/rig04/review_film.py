"""50 Hz review cut. Every moving character comes from a photographed
Blender pose. Time changes repeat whole exposures. No image interpolation.
"""
from studio_floor import *
from diagnostics import registered
from panels import font,ACC,MID,TEXT
import subprocess,shutil,sys,os
from pathlib import Path
from functools import lru_cache

SIZE=(1920,1080)
TOP=(248,245,236)
SAND=(239,198,132)
QUIET=(202,203,201)
TILE=np.array([160.,245.])
CHAPTERS=[
    ('front',90,'Relaxed stance'),
    ('helmet',100,'Front detail'),
    ('fan',100,'Rear detail'),
    ('turn',360,'360-degree turn'),
    ('eastward',160,'NE, E and SE • normal speed'),
    ('westward',160,'SW, W and NW • normal speed'),
    ('native',160,'202 px projection • both cadences'),
    ('passage',240,'East • start, travel, settle'),
    ('paired',160,'SE • synchronized poses'),
    ('slowSE',128,'SE • quarter speed'),
    ('slowE',128,'E • quarter speed'),
    ('compareSE',128,'SE • original and two rigs'),
    ('readSE',100,'SE3 • crossing step'),
    ('compareNE',128,'NE • original and two rigs'),
    ('readNE',100,'NE1 • lowest overlap'),
    ('backs',80,'Front and rear')]
def timeline():
    at=0;items=[]
    for n,count,desc in CHAPTERS:
        items.append(dict(id=n,title=desc,first=at,exclusiveEnd=at+count,seconds=at/50.,frames=count))
        at+=count
    return items
def layout(n,k):
    # Index is the zero-based 40 ms exposure in the corresponding strip.
    if n in ('front','helmet','fan','backs'):return n,0
    if n=='turn':return n,k
    if n=='passage':return n,min(168,max(0,k-30))
    if n in ('eastward','westward','native','paired'):return n,(k//2)%16
    if n in ('slowSE','slowE'):return n,(8+k//8)%16
    if n.startswith(('read','compare')):
        base=4 if n.endswith('SE') else 0
        return n,(base+(2*(k//4) if n.startswith('compare') else 0))%16
    raise KeyError(n)
def writer(pic):
    d=ImageDraw.Draw(pic)
    def label(x,y,msg,sz=28,c=TOP,weight='Semibold',anchor='mm'):
        f=font(sz,weight)
        bounds=d.textbbox((x,y),msg,font=f,anchor=anchor)
        assert bounds[0]>=24 and bounds[2]<pic.width-24 and bounds[1]>15 and bounds[3]<pic.height-15,bounds
        d.text((x,y),msg,font=f,anchor=anchor,fill=c)
        return bounds
    return label
def title(pic,name,speed):
    label=writer(pic)
    return [label(74,70,name,33,TOP,'Bold','lm'),label(1846,70,speed,26,SAND,'Semibold','rm')]
def intersects(a,b):
    return a[0]<b[2] and b[0]<a[2] and a[1]<b[3] and b[1]<a[3]
def picture(path):
    with Image.open(path) as im:
        im.load()
        assert im.mode=='RGBA'
        return im.copy()
def card(src,scale):
    return src.resize((round(src.width*scale),round(src.height*scale)),Image.Resampling.NEAREST)

class Edit:
    def __init__(self,work,preview=False):
        self.work=work;self.preview=preview
        self.cycle=work/('reopened' if preview else 'frames')
        self.travel=work/('preD' if preview else 'passage')
        self.floor=Floor(work/'fixed',180)
        self.neutral=neutral(SIZE)
        self.split=neutral((665,1080)),neutral((1253,1080))
        self.ground=neutral(SIZE,True)
        self.turn=read(work/'turn/index.json')
        self.stand=np.array(self.turn['mats'])
        self.plan=read(work/'travel.json')
        self.roots=np.load(work/'verify/D.npz')['root'][::8,1]
        assert len(self.roots)==169 and np.max(abs(self.roots-self.plan['metresAt20ms']))<3e-6
        self.fit=read(R/'review/checks/score.json')['locked']
        assert self.turn['angles']==list(range(30,390))
    @lru_cache(6)
    def hero(self,d):
        return picture(self.work/'hero'/(d+'.png')),self.floor.shadow(self.stand,cfg['yaw'][d])
    def still(self,pic,d,x,y,ppm):
        art,shade=self.hero(d);at=np.array([x,y])
        self.floor.apply(pic,at,ppm,shade)
        return imprint(pic,art,at,[960.,1956.],ppm/960.)
    @lru_cache(48)
    def tile(self,d,i,kind):
        folder=dict(walk=self.cycle,travel=self.travel,native=self.cycle)[kind]
        file=folder/d/('%02d.png'%i)
        q=read(file.with_suffix('.json'))
        assert q['sha256']==sha(file) and q['direction']==d and q['exposure']==i
        art=picture(file)
        f=1 if self.preview else 4
        assert art.size==(320*f,272*f)
        m=np.array(q['geometry'])
        return art,self.floor.shadow(m,cfg['yaw'][d]),f
    def place(self,pic,d,i,x,y,ppm,kind='walk',shadow=True):
        art,shade,f=self.tile(d,i,kind)
        spot=np.array([x,y]);mag=ppm/104.
        if shadow:self.floor.apply(pic,spot+mag*np.array(cfg['walk']['marks'][d]),ppm,shade)
        return imprint(pic,art,spot,TILE*f,mag/f)
    def compose(self,n,k):
        labels=[];bodies=[];sources=[]
        pic=self.neutral.copy()
        def word(*args):labels.append(writer(pic)(*args))
        def walk(d,i,x,y,ppm,kind='walk',shadow=True):
            bodies.append(self.place(pic,d,i,x,y,ppm,kind,shadow))
            sources.append([kind,d,i])
        if n=='front':
            bodies.append(self.still(pic,'SE',956,946,480));sources.append(['hero','SE'])
        elif n in ('helmet','fan'):
            d='SE' if n=='helmet' else 'NW'
            a,b=[p.copy() for p in self.split];sources.append(['hero',d])
            bodies.append(self.still(a,d,331,867,416))
            # The complete figure at left accompanies the close view at right.
            imprint(b,self.hero(d)[0],[622,1828],[960.,1956.],1.,False)
            pic.paste(a,(0,0));pic.paste(b,(667,0))
            word(331,990,'Front' if d=='SE' else 'Rear',28,QUIET)
        elif n=='backs':
            for x,d in zip([568,1352],['SE','NW']):
                bodies.append(self.still(pic,d,x,946,480));sources.append(['hero',d])
        elif n=='turn':
            plate=picture(self.work/'turn'/('%03d.png'%k))
            assert plate.size==(768,1104)
            at=np.array([956.,946.])
            self.floor.apply(pic,at,480,self.floor.shadow(self.stand,30+k))
            bodies.append(imprint(pic,plate,at,[384.,978.],1.))
            sources.append(['turn',k,30+k])
        elif n in ('eastward','westward'):
            labels.extend(title(pic,'Walk     /     16 poses','Normal speed     ·     640 ms per stride'))
            for x,d in zip([351,960,1569],BEARINGS[:3] if n=='eastward' else BEARINGS[3:]):
                walk(d,k,x,860,373)
                word(x,992,d,28,QUIET,'Bold')
        elif n=='native':
            labels.extend(title(pic,'Six directions     /     Native scale','Normal speed     ·     202 px projection'))
            for y,name in [(437,'8 poses     /     80 ms'),(825,'16 poses     /     40 ms')]:
                word(960,y-267,name,26,QUIET)
                for i,d in enumerate(BEARINGS):
                    x=160+320*i
                    walk(d,k if y==825 else k//2*2,x,y,104,'native',False)
                    if y==825:word(x,932,d,26,QUIET,'Bold')
            word(960,1010,'Original tile size     ·     320 × 272 px',22,QUIET,'Regular')
        elif n=='passage':
            pic=self.ground.copy()
            labels.extend(title(pic,'Start and settle     /     East','Normal speed     ·     40 ms poses'))
            idx=k//2;reuse=self.plan['reuse'].get(str(idx))
            ppm=104.*148./202.*2.5
            x=960+ppm*(self.roots[k]-self.roots[-1]*.5)
            walk('E',idx if reuse is None else reuse,x,706,ppm,'travel' if reuse is None else 'walk')
            word(960,995,'One hex every 320 ms at full speed     ·     2.5× display scale',26,QUIET)
            sources.append(['ground',k,float(self.roots[k]),round(x)])
        elif n in ('paired','slowSE','slowE'):
            d='E' if n=='slowE' else 'SE'
            labels.extend(title(pic,'Synchronized walk     /     '+d,'Normal speed' if n=='paired' else 'Quarter speed'))
            for x,i,caption in [(504,k//2*2,'8 poses     /     80 ms'),(1416,k,'16 poses     /     40 ms')]:
                walk(d,i,x,867,388)
                word(x,994,caption,28,QUIET)
        elif n.startswith(('compare','read')):
            d=n[-2:];key=d+str(1+k//2);reading=n.startswith('read')
            name=key+('     /     Crossing step' if d=='SE' else '     /     Lowest overlap') if reading else 'Matched walk     /     '+d
            labels.extend(title(pic,name,'Silhouette overlap' if reading else 'Normal speed     ·     80 ms poses'))
            base=850;ratio=5*137/202
            # Omit the supplied vertical guide rails in the film. Retain
            # the entire opaque crop including the rails on the score plate.
            orig=card(registered(key).crop((4,0,100,148)),5)
            pic.paste(orig,(330-240,base-670))
            bodies.append((90,base-670,570,base+70));sources.append(['strip',key])
            bodies.append(imprint(pic,frame('rig',key),[960,base],TILE,ratio))
            sources.append(['previous',key]);walk(d,k,1590,base,104*ratio,shadow=False)
            word(330,990,'Original strip',28,QUIET)
            for x,h,t in [(960,'rig03','Rig 03'),(1590,'rig04','Rig 04')]:
                text=t+('     /     %.2f%%'%(100*self.fit[h]['byKey'][key]) if reading else '')
                word(x,990,text,28,QUIET if h=='rig03' else SAND)
        else:raise ValueError(n)
        for j,box in enumerate(bodies):
            for b in bodies[:j]+labels:assert not intersects(box,b),(n,k,box,b)
        return pic,dict(sources=sources,boxes=bodies)
    def proofs(self,to,items):
        to.mkdir(exist_ok=True,parents=True)
        for item in items:
            name,idx=item.split('.');im,info=self.compose(name,int(idx))
            im.resize((1152,648),LANCZOS).save(to/(item+'.png'))
            print(item,info['boxes'],flush=True)
def render(work,out):
    movie=out/'T51b_Rig04_Review.mp4';temp=work/'writing-review.mp4'
    # Do not mix small layout proxies into the production cut.
    assert len(list((work/'frames').glob('*/*.png')))==96
    assert len(list((work/'passage/E').glob('*.png')))==32
    assert len(list((work/'turn').glob('[0-9][0-9][0-9].png')))==360
    assert read(work/'frames/middle.json')['scene']==sha(out/'T51b_Rig04.blend')
    ed=Edit(work)
    chapter=timeline()
    ff=os.environ.get('FF','ffmpeg')
    times=','.join('%.2f'%r['seconds'] for r in chapter)
    argv=[ff,'-hide_banner','-loglevel','error','-y','-threads','1','-filter_threads','1','-f','rawvideo','-pixel_format','rgb24',
       '-video_size','1920x1080','-framerate','50','-i','pipe:0','-an','-c:v','libx264','-threads',os.environ.get('VIDEO_THREADS','3'),
       '-vf','scale=out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
       '-preset','medium','-crf','15','-g','100','-force_key_frames',times,'-movflags','+faststart',
       '-metadata','title=T-51b  /  Last Draw Rig 04','-fps_mode','passthrough',str(temp)]
    labels=[];symbol={};looks={};samples=[];order=[]
    with subprocess.Popen(argv,stdin=subprocess.PIPE) as stream:
        for section in chapter:
            # Reuse pixels only for exact repeats of a rig exposure or a hold.
            cache={}
            name=section['id']
            for j in range(section['frames']):
                tag=layout(name,j)
                if tag not in cache:
                    im,manifest=ed.compose(*tag)
                    assert im.size==SIZE and im.mode=='RGB'
                    raw=im.tobytes()
                    md=hashlib.sha256(raw).hexdigest()
                    if md not in symbol:
                        symbol[md]=len(samples)
                        samples.append(np.asarray(im.resize((160,90),Image.Resampling.BOX)))
                    code=symbol[md]
                    looks['%s.%d'%tag]=dict(**manifest,sha256=md,probe=code)
                    if len(cache)>=17:cache.clear()
                    cache[tag]=(raw,code)
                raw,code=cache[tag]
                stream.stdin.write(raw);labels.append('%s.%d'%tag);order.append(code)
            print('EDIT',name,len(order),flush=True)
        stream.stdin.close();assert stream.wait()==0
    assert len(order)==chapter[-1]['exclusiveEnd']
    np.savez_compressed(work/'probes.npz',samples=np.stack(samples),order=order)
    shutil.copyfile(temp,movie)
    save(out/'checks/edit.json',dict(sha256=sha(movie),fps=50,frames=len(order),duration=len(order)/50.,chapters=chapter,
        sequence=labels,compositions=looks,command=[Path(argv[0]).name]+argv[1:-1]+[movie.name]))
if __name__=='__main__':
    mode=sys.argv[1];stage=Path(sys.argv[2])
    if mode=='finish':render(stage,R/'review')
    else:Edit(stage,mode=='proof').proofs(stage/'layout',sys.argv[3:])
