"""Inspect the real Cycles exposures independently of the key fit.

Cross-check the shot angle, frame order and alpha against a center sample of
the articulated triangles. For the neutral rotation, also track corresponding
surface locations across successive exposures. No change to the images.
"""
from evidence import *
from collections import deque
from math import sin,cos
from PIL import Image
SIDECAR=R/'review'/'checks'
def stats(u):
    a=np.asarray(u,float)
    return dict(min=float(a.min()),mean=float(a.mean()),median=float(np.median(a)),p95=float(np.percentile(a,95)),max=float(a.max()))
def matrix(yaw,ppm,pivot):
    el=math.radians(cfg['elevation'])
    angle=rz(yaw)
    return np.array([[-ppm,0,0],[0,ppm*sin(el),-ppm*cos(el)],[0,cos(el),sin(el)]])@angle,np.r_[pivot,0.]
class Raster:
    def __init__(self,work):
        geo=work/'fixed'
        mesh=np.load(geo/'armor.npz')
        self.v=mesh['verts'];self.f=mesh['faces'];self.lib=geo/'surface.so'
        self.rasters={}
        self.turn=read(work/'turn/index.json')
        self.rest=np.asarray(self.turn['mats'])
        self.centers=self.points(self.rest)[self.f].mean(axis=1)
        # Exclude sub-pixel screws and bevels in the temporal lighting test.
        verts=self.points(self.rest)[self.f]
        area=np.linalg.norm(np.cross(verts[:,1]-verts[:,0],verts[:,2]-verts[:,0]),axis=1)*.5
        self.sample=np.nonzero(area*480**2>4.)[0]
    def points(self,M):
        u=self.v[:,:3];t=self.v[:,5,None]
        def skin(i):
            q=M[self.v[:,i].astype('i')]
            return np.einsum('nij,nj->ni',q[:,:,:3],u)+q[:,:,3]
        return t*skin(3)+(1.-t)*skin(4)
    def plate(self,im,M,yaw,ppm,pivot,track=False):
        size=im.size
        if size not in self.rasters:self.rasters[size]=Front(self.lib,*size)
        raster=self.rasters[size]
        T,p=matrix(yaw,ppm,pivot);mat=T@M;mat[:,:,3]+=p
        tri,uv,depth=raster(self.v,self.f,mat)
        x,y,r,b=im.getbbox()
        margin=min(x,y,size[0]-r,size[1]-b)
        assert margin>0 and im.mode=='RGBA'
        mask=np.asarray(im.getchannel('A'))
        assert mask.min()==0 and mask.max()==255
        model=tri>=0;alpha=mask>=128
        overlap=iou(alpha,model)
        lab,n=nd.label(alpha[y:b,x:r],np.ones((3,3)))
        groups=sorted(np.bincount(lab.ravel())[1:].tolist(),reverse=True)
        report=dict(bounds=[x,y,r,b],transparentMargin=margin,coverage=round(overlap,7),
                islands=groups[1:],alphaPixels=int(alpha.sum()),meanAlphaInMask=round(float(np.mean(mask[alpha])),3))
        if not track:return report
        ids=self.sample
        loc=self.centers[ids]@T.T+p
        ix,iy=loc[:,0].astype(int),loc[:,1].astype(int)
        good=(tri[iy,ix]==ids)&(mask[iy,ix]==255)
        # Track triangle identity, even as surfaces rotate behind the shell.
        signal=np.full(len(ids),np.nan,'f4')
        xy=loc[good,:2]-.5
        signal[good]=nd.map_coordinates(np.asarray(im.convert('L'),dtype='f4'),xy[:,::-1].T,order=1)
        return report,signal
def temporal(slices):
    a,b,c=slices
    ok=np.isfinite(a)&np.isfinite(b)&np.isfinite(c)
    err=abs(b[ok]-(a[ok]+c[ok])*.5)
    return dict(tracked=int(ok.sum()),median=float(np.median(err)),p95=float(np.percentile(err,95)),p99=float(np.percentile(err,99)),
           over20=int(np.count_nonzero(err>20)),over40=int(np.count_nonzero(err>40)))
def checkturn(work,size=360):
    src=work/'turn';raster=Raster(work)
    meta=raster.turn;assert meta['source']==sha(work/'fixed/stance.blend')
    assert meta['ppm']==480 and meta['resolution']==[768,1104] and meta['fps']==50
    measurements=[];first=[];window=deque(maxlen=3);used=set()
    for i in range(size):
        f=src/('%03d.png'%i)
        im=Image.open(f)
        assert im.size==(768,1104)
        rec,sig=raster.plate(im,raster.rest,meta['angles'][i],480,(384,978),True)
        assert rec['coverage']>.98,(i,rec)
        digest=hashlib.sha256(im.tobytes()).hexdigest()
        assert digest not in used
        used.add(digest)
        rec.update(frame=i,yaw=meta['angles'][i],rgbaSha256=digest)
        measurements.append(rec);window.append(sig)
        if i<2:first.append(sig)
        if i>=2:measurements[i-1]['temporal']=temporal(window)
        if i%60==0:print('ANGLE',i,rec['coverage'],rec['transparentMargin'],flush=True)
    for i,g in zip((size-1,0),first):
        window.append(g);measurements[i]['temporal']=temporal(window)
    summary=dict(count=size,minMarginPx=min(q['transparentMargin'] for q in measurements),
         maxDetachedIslandPx=max([0]+[v for q in measurements for v in q['islands']]),
         framesWithIslands=[q['frame'] for q in measurements if q['islands']],
         centerSampleVsAlpha=stats([q['coverage'] for q in measurements]),
         lighting={n:stats([q['temporal'][n] for q in measurements]) for n in ('tracked','median','p95','p99','over20','over40')})
    print('TURN QA',summary)
    if size==360:
        save(SIDECAR/'turn.json',dict(method='Same camera, 30 to 389 degrees by 1. Project the saved C deformation per frame. Measure alpha >= 128 vs center-sampled triangles and 8-connected components. Track exact object-space triangle centroids with closest triangle ID and opaque alpha in adjacent views. Temporal statistic is absolute luminance minus adjacent-view mean, 8-bit units. Real shifting highlights and occlusion edges can also register. Includes 359 to 0.',
          summary=summary,renderRecipe=meta,angles=measurements))
if __name__=='__main__':checkturn(Path(sys.argv[1]),int(sys.argv[2]) if len(sys.argv)>2 else 360)
