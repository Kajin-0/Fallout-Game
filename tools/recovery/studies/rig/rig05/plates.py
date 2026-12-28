"""Check every lossless plate, then copy only presentation frames.
Reproject independently from the reopened meshes and Blender matrices.
Use alpha connected components at three thresholds and test every edge
including all nonzero alpha bytes for clipping.
"""
from lens import *
from motion_data import who,spec as camera_spec,test
from ground import stats
from motion import pace
from functools import lru_cache
from collections import Counter
import shutil
ROOT=Path(os.getenv('RIG05_REVIEW',str(R/'review')));MEA=ROOT/'measurements'
def margin(box,w,h):
    x,y,X,Y=box;return int(min(x,y,w-X,h-Y))
def analyze(im,pred=None):
    assert im.mode=='RGBA'
    alpha=im.getchannel('A');w,h=im.size
    raw=alpha.getbbox();assert raw
    record=dict(size=[w,h],alphaBox=raw,margin=margin(raw,w,h))
    layer=np.array(alpha.crop(raw));l,t,r,b=raw
    for threshold in [1,40,128]:
        a=layer>=threshold
        labels,number=nd.label(a,np.ones((3,3)))
        areas=np.bincount(labels.ravel())[1:]
        assert len(areas) and int(max(areas))>3500
        extras=[]
        if number>1:
            largest=1+np.argmax(areas)
            main=labels==largest
            dist=nd.distance_transform_edt(~main)
            for idx,n in enumerate(areas,1):
                if idx==largest:continue
                mask=labels==idx;yy,xx=np.where(mask)
                extras.append(dict(pixels=int(n),maxAlpha=int(layer[mask].max()),
                  rect=[int(l+xx.min()),int(t+yy.min()),int(l+xx.max()+1),int(t+yy.max()+1)],
                  nearestMainPx=round(float(dist[mask].min()),3)))
        record['a'+str(threshold)]=dict(components=number,body=int(areas.max()),others=extras)
    if pred is not None:
        a=np.asarray(alpha)>=128
        record['iou']=round(test.iou(a,pred),7)
        record['differencePixels']=int((a^pred).sum())
        record['area']=int(a.sum())
        assert record['iou']>.94,record
    return record

def common():
    return dict(width=896,height=952,ppm=416,floor=[448,816])
def angle(d):
    return config['yaw'][d] if isinstance(d,str) else d
class Reproject:
    def __init__(self,verified,look):
        self.files=verified
        self.look=look
        self.h=look=='human'
        self.M={s:np.load(verified/look/(s+'.npz'))['M'][::8] for s in ('B','D')}
        self.mesh=Look(verified,look)
        self.rasters={}
    def raster(self,spec):
        size=(spec['width'],spec['height'])
        if size not in self.rasters:self.rasters[size]=Front(T/'bin/surface.so',*size)
        return self.rasters[size]
    def projection(self,d,m,spec,adjusted=False):
        F=self.raster(spec)
        cam=matrix(d,spec)
        if adjusted:cam[:2,3]+=config['walk']['marks'][d]
        t,w,z=F(self.mesh.v,self.mesh.f,camera_x(cam,m))
        return t>=0,cam[:2,3]
    def renderdata(self,mode,path):
        q=read(path.with_suffix('.json'))
        assert q['sha256']==test.sha(path)
        k=int(path.stem)
        if mode=='turn':
            spec=dict(width=960,height=1104,floor=[480,978],ppm=480)
            assert q['angle']==30+1.5*k and q['look']==self.look
            pred,piv=self.projection(q['angle'],self.M['D'][0],spec)
        else:
            native=mode=='native'
            spec=camera_spec(self.h) if native else common()
            d=path.parent.name
            assert d in dirs and q['direction']==d and q['frame']==k+1
            take='D' if mode=='film' and path.parent.parent.name!='loop' else 'B'
            expected='2' if take=='D' else '1' if k%4 else '0'
            assert q['action'].startswith(('1' if self.h else '2')+expected)
            assert q['ms']==20*k and q['boneError']<1.e-5
            pred,piv=self.projection(d,self.M[take][k],spec,native and not self.h)
            assert max(abs(piv-q['pivot']))<.001
        with Image.open(path) as im:
            rec=analyze(im,pred)
        rec.update(sha256=q['sha256'])
        if 'boneError' in q:rec.update(boneError=q['boneError'],pivotError=round(float(np.max(abs(piv-q['pivot']))),8))
        return rec
    def still(self,mode,d,path):
        h=mode=='human';s=dict(width=320,height=368,floor=[160,326],ppm=170 if h else 160)
        if 'clay' in path.parts:
            s=dict(width=960,height=1104,floor=[480,978],ppm=510 if h else 480)
        mat=self.M['D'][0] if mode!='liner' else np.load(self.files/'suit/D.npz')['M'][0]
        pred,piv=self.projection(d,mat,s)
        with Image.open(path) as im:rec=analyze(im,pred)
        rec['sha256']=test.sha(path)
        return rec
def iterpaths(mode,look,plates,turns):
    if mode=='turn':
        for i in range(240):yield turns/look/('%03d.png'%i)
    if mode=='film':
        for i in range(1,32,2):yield plates/mode/look/'loop'/'E'/('%03d.png'%i)
        for i in [*range(32),*range(137,169)]:yield plates/mode/look/'E'/('%03d.png'%i)
    if mode in ('native','walk'):
        for d in dirs:
            for i in range(0,32,4 if mode=='native' else 2):yield plates/mode/look/d/('%03d.png'%i)
def audit(verified,plates,turns,partial=False):
    scene=test.sha(ROOT/'Last_Draw_Rig05.blend')
    assert scene==read(verified/'reopened.json')['source']
    records={}
    cache=T/'checks';cache.mkdir(exist_ok=True)
    for look in ['suit','human']:
        check=Reproject(verified,look)
        for mode in ['native','walk','film','turn']:
            batch={}
            for p in iterpaths(mode,look,plates,turns):
                if partial and (not p.is_file() or not p.with_suffix('.json').is_file()):continue
                if mode!='turn':assert read(plates/mode/look/'stage.json')['scene']==scene
                key=str(p.relative_to(plates)) if mode!='turn' else 'turn/'+str(p.relative_to(turns))
                note=cache/(key+'.json')
                r=read(note) if note.is_file() else {}
                if 'a1' in r:
                    assert r['sha256']==test.sha(p)==read(p.with_suffix('.json'))['sha256']
                else:
                    r=check.renderdata(mode,p)
                    save(note,r)
                batch[key]=r
            records.update(batch)
            if batch:print(look,mode,len(batch),min(r['margin'] for r in batch.values()),
                round(min(r['iou'] for r in batch.values()),6),sum(bool(r['a128']['others']) for r in batch.values()),flush=True)
        for mode in (['human','liner'] if look=='human' else ['suit']):
            for d in dirs:
                for row in ['clay']+(['measurements/native'] if mode!='liner' else []):
                    key=row+'/'+mode+'/'+d+'.png'
                    records[key]=check.still(mode,d,ROOT/key)
    for p in (ROOT/'clay/rig04').glob('*.png'):
        with Image.open(p) as im:r=analyze(im)
        r['sha256']=test.sha(p);records[str(p.relative_to(ROOT))]=r
    # These three portraits deliberately crop at the shoulders and neckline.
    # Record the first side contact and guard the open space above the head.
    for p in (ROOT/'clay/human').glob('face-*.png'):
        with Image.open(p) as im:
            r=analyze(im)
            a=np.asarray(im.getchannel('A'))
            rows=np.where(a[:,[0,-1]].any(axis=1))[0]
            assert not a[0].any() and (not rows.size or rows[0]>im.height*.7)
            r['firstSidePixelY']=int(rows[0]) if rows.size else None
        r['sha256']=test.sha(p);r['portraitCrop']=True;records[str(p.relative_to(ROOT))]=r
    summary=dict(scene=scene,count=len(records),groups=dict(Counter(k.split('/')[0] for k in records)))
    full={k:v for k,v in records.items() if not v.get('portraitCrop')}
    summary['minimumFullBodyBorderPx']=min(v['margin'] for v in full.values())
    summary['clipped']=[k for k,r in full.items() if r['margin']<1]
    for a in ['a1','a40','a128']:
        extra=[(i['pixels'],i['nearestMainPx'],k) for k,r in records.items() for i in r[a]['others']]
        summary[a]=dict(islands=len(extra),images=sum(len(r[a]['others'])>0 for k,r in records.items()),
            largest=sorted(extra,reverse=True)[:10],furthest=sorted(extra,key=lambda v:-v[1])[:10])
    summary['reprojection']={mode:stats(r['iou'] for k,r in records.items() if k.startswith(mode+'/') and 'iou' in r)
        for mode in ['native','walk','film','turn','clay','measurements'] if any(k.startswith(mode+'/') and 'iou' in r for k,r in records.items())}
    print('summary',summary['count'],summary['minimumFullBodyBorderPx'],summary['clipped'],summary['a1']['largest'][:3],summary['a40']['largest'][:3],summary['a128']['largest'][:3],flush=True)
    if not partial:
        assert len(records)==96+192+160+480+24+12+3
        assert not summary['clipped']
        dest=MEA/'images.json'
    else:dest=T/'interim-checks.json'
    save(dest,dict(summary=summary,files=records))
if __name__=='__main__':
    audit(T/'verified',T/'plates',T/'turns','--partial' in sys.argv)
