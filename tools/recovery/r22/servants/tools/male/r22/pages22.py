"""Bounded character pack. Source marks and lens travel with the exact same crop.
Reopen and checksum every encoded crop. Alias names add no pixels.
"""
from produce22 import *
from library22 import track
from collections import defaultdict
import hashlib,gzip,struct
from dataclasses import dataclass

@dataclass
class Tile:
    im:object
    tag:str=''
    def __post_init__(self):
        self.x=self.y=self.page=0
        self.digest=sha(np.asarray(self.im))
    def crop(self):
        return [self.page,self.x,self.y,self.im.width,self.im.height]
class Shelf:
    def __init__(self,w=4096,h=4096,pad=3):
        self.w=w;self.h=h;self.pad=pad
        self.tiles={};self.order=[]
    def add(self,img,tag=''):
        t=Tile(img,tag)
        k=(img.size,t.digest)
        if k in self.tiles:return self.tiles[k]
        self.tiles[k]=t;self.order.append(t)
        return t
    def arrange(self):
        p=self.pad
        levels=[];bounds=[]
        for t in sorted(self.order,key=lambda t:(-t.im.height,-t.im.width)):
            w=t.im.width+2*p;h=t.im.height+2*p
            if w>self.w or h>self.h:raise ValueError((t.tag,w,h))
            best=None
            for j,(page,left,top,high) in enumerate(levels):
                if left+w<=self.w and high-h<max(10,h//6):
                    score=(high-h,self.w-left-w,j)
                    if best is None or score<best:best=score
            if best is not None:
                j=best[-1]
                page,left,top,high=levels[j]
                levels[j][1]+=w
            else:
                avail=[(self.h-v-h,i) for i,(_,v) in enumerate(bounds) if v+h<=self.h]
                if not avail:page=len(bounds);bounds.append([0,0])
                else:page=min(avail)[1]
                top=bounds[page][1];left=0
                levels.append([page,w,top,h]);bounds[page][1]+=h
            t.page=page;t.x=left+p;t.y=top+p
            bounds[page][0]=max(bounds[page][0],left+w)
        return bounds
    def jobs(self,pattern,quality=93,expected=0,lossless=False,fixed=False):
        bounds=[[self.w,self.h]] if fixed else self.arrange()
        if expected:assert len(bounds)==expected,(pattern,bounds)
        return [(pattern.format(i),w,h,quality,lossless,[t for t in self.order if t.page==i])
                for i,(w,h) in enumerate(bounds)]
def encode(job):
    name,w,h,quality,lossless,tiles=job
    page=Image.new('RGBA',(w,h))
    path=art.parent/name
    path.parent.mkdir(parents=True,exist_ok=True)
    for t in tiles:
        assert t.x>=0 and t.y>=0 and t.x+t.im.width<=w and t.y+t.im.height<=h
        page.paste(t.im,(t.x,t.y))
    tmp=path.with_name('.'+path.name+'.wip')
    page.save(tmp,format='WEBP',method=4,lossless=lossless,quality=quality,alpha_quality=100)
    decoded=Image.open(tmp).convert('RGBA')
    assert decoded.size==page.size and decoded.getchannel('A').tobytes()==page.getchannel('A').tobytes(),name
    seen={}
    quality_stats=[]
    for t in tiles:
        crop=decoded.crop((t.x,t.y,t.x+t.im.width,t.y+t.im.height))
        a=np.asarray(crop)
        seen[str(t.crop())]=sha(a)
        if t.tag and t.tag[0]!='@':
            mask=a[:,:,3]>=180
            if np.any(mask):
                diff=(a[mask,:3].astype('f')-np.asarray(t.im)[mask,:3])
                quality_stats.append(float(np.abs(diff).mean()))
    tmp.replace(path)
    return name,dict(sha=stamp(path),bytes=path.stat().st_size,tiles=len(tiles),w=w,h=h,
                     q=quality,lossless=lossless,meanAbsColor=round(float(np.mean(quality_stats)),3) if quality_stats else 0,
                     maxMean=round(max(quality_stats,default=0),3)),seen

def encode_job(i):
    return encode(JOBS[i])
def pack(n,workers=3):
    global JOBS
    b=track(stage(n)/'library.npz')
    # Bound the canvas needed for each fixed numeric file. The shift grid
    # remains addressable by the existing wardrobe code.
    groups={};aliases=defaultdict(dict);layers=defaultdict(dict);raw={};entries=[]
    files={};indices={};out=stage(n)
    start=time.time()
    for x in ordered(b):
        typ,kind=('classic',x.clip) if x.weapon=='classic' else ('run',x.weapon) if x.clip=='Run' else ('human',x.weapon)
        group=typ,kind
        if group not in groups:
            if typ=='classic':
                if kind=='shift':groups[group]=Shelf(320*len(b[x.k]),368*6)
                else:groups[group]=Shelf(4096,8200)
            else:groups[group]=Shelf(pad=4)
        page=groups[group]
        cells,info,item,extra,eclass=getcell(n,x)
        tiles=[]
        raw[x.label]={'prop':item,'views':info}
        for d,c in enumerate(cells):
            tag=x.label+'.'+str(d)
            if group==('classic','shift'):
                t=Tile(c.img,tag);t.x=x.i*320;t.y=d*368;page.order.append(t)
                assert c.img.size==(320,368)
            else:t=page.add(c.img,tag)
            if c.restore:
                info[d]['under']=sha(np.asarray(c.restore[0]))
                st=groups.setdefault(('identity','under'),Shelf(4096,4096,2)).add(c.restore[0],'@'+tag)
                c.restore=(st,*c.restore[1:])
            tiles.append((t,c))
        if extra:
            raw[x.label]['layer']=[sha(np.asarray(im))for im,*_ in extra]
            layers[eclass][x.label]=[(groups.setdefault(('human','layers'),Shelf()).add(im,'@'+x.label),i,j,s) for im,i,j,s in extra]
        entries.append((x,group,tiles))
    JOBS=[]
    offsets={}
    paths=dict(human=[],classic={},run=[],identity=[])
    for (typ,k),page in groups.items():
        comp=typ=='classic'
        mask=typ=='identity'
        name=f'art/{k}-{n}.webp' if comp else f'art/{typ}/{n}-{k}-{{}}.webp'
        q=96 if mask or k=='pistol' else 94 if n=='Vault' else 92
        jobs=page.jobs(name,q,expected=int(comp),fixed=comp and k=='shift')
        if comp:paths[typ][k]=name
        else:
            offsets[typ,k]=len(paths[typ])
            paths[typ].extend(j[0] for j in jobs)
        JOBS.extend(jobs)
    print('layout',n,len(JOBS),'files',sum(w*h*4 for _,w,h,*_ in JOBS)//2**20,'MiB raw',round(time.time()-start,2),flush=True)
    decoded={}
    with get_context('fork').Pool(workers) as pool:
        for name,entry,hashes in pool.imap_unordered(encode_job,range(len(JOBS))):
            files[name]=entry;decoded[name]=hashes
            print(n,name,entry['tiles'],entry['bytes'],entry['meanAbsColor'],round(time.time()-start,1),flush=True)
    manifest=dict(name=n,paths=paths,classic={},human={},run={},layers={'lights':{},'shadows':{}},masks={},files=dict(sorted(files.items())))
    spans=bytearray();block={}
    for x,group,tiles in entries:
        typ,k=group
        rows=[];idrows=[]
        for d,(t,c) in enumerate(tiles):
            slot=t.crop()
            loc=[*slot[1:],c.ox,c.oy]
            v=raw[x.label]['views'][d]
            if typ=='run' and x.prop is not None:
                p=x.prop[:3];D=x.prop[3:].reshape(3,3)
                w=x.weapon
                markers=[p+D@[0.,length[w],bore[w]],p+D@[0.,-back[w],bore[w]],
                         p+D@[0.,.130,bore[w]-.012]if w=='huntingRifle'else p]
                uv=np.ravel([basis(x.elev)[1][d]@point*world(n) for point in markers]).round(4).tolist()
                assert uv[:len(v['marks'])]==v['marks'],(n,x.label,d)
                v['marks']=uv
            if typ=='classic':
                name=paths[typ][k]
                row=[k,*loc]
            else:
                index=slot[0]+offsets[group]
                name=paths[typ][index]
                row=[index,*loc,*v['marks']]
            v['decoded']=decoded[name][str(slot)]
            v['file']=name;v['crop']=loc
            rows.append(row)
            if n!='T51b':
                under=(*c.restore[0].crop(),*c.restore[1:]) if c.restore else (0,)*7
                span=c.span(under)
                if span not in block:
                    block[span]=len(spans);spans+=span
                idrows.extend([int(c.angle),block[span]])
        if typ=='classic':
            manifest['classic'][runtime(n,x.k,x.i)]=rows
        else:
            array=manifest[typ].setdefault(k if typ=='run' else x.k,[])
            assert x.i==len(array)
            array.append(rows)
        if idrows:manifest['masks'][runtime(n,x.k,x.i)]=idrows
    for eclass,group in layers.items():
        for label,rows in group.items():
            manifest['layers'][eclass][label]=[[t.page+offsets['human','layers'],*t.crop()[1:],i,j,s]for t,i,j,s in rows]
    (out/'spans.bin').write_bytes(spans)
    manifest['spanBytes']=len(spans)
    manifest['recipe']=read(path(n)/'recipe.json')
    save(out/'manifest.json',manifest)
    (out/'crops.json.gz').write_bytes(gzip.compress(json.dumps(raw,allow_nan=False,separators=(',',':')).encode(),mtime=0))
    print('packed',n,len(raw),sum(v['bytes']for v in files.values()),len(spans),'spans',round(time.time()-start,2),flush=True)
if __name__=='__main__':
    pack(sys.argv[1],int(sys.argv[2])if len(sys.argv)>2 else 3)
