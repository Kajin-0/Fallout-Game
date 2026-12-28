"""Registration, contacts, cloth and rigid-piece strain. No screen-space proxies."""
import ctypes as C, gzip, time, sys
from multiprocessing import get_context
from motion22 import *
import props, weapons22
from joints22 import stats
lib=C.CDLL(str(O/'surface22.so'))
ptr=C.c_void_p
for fn,types,ret in [
    ('indexMesh',[C.c_int,ptr,ptr,C.c_int,ptr,ptr],ptr),
    ('destroyMesh',[ptr],None),('refit',[ptr,ptr],None),
    ('crossings',[ptr,C.c_int,ptr,C.c_int],C.c_int),
    ('triangles',[ptr,ptr,ptr],C.c_int),
    ('distanceField',[ptr,C.c_uint,C.c_int,ptr,C.c_double,ptr],None),
    ('distortion',[C.c_int,ptr,ptr,ptr,ptr,ptr],None),
    ('volume',[C.c_int,ptr,ptr,ptr,ptr,ptr],None)]:
    func=getattr(lib,fn);func.restype=ret;func.argtypes=types
def data(x):return x.ctypes.data
def real(x):return np.ascontiguousarray(x,np.float64)
def idx(x):return np.ascontiguousarray(x,np.int32)

class Surface:
    def __init__(self,v,f,groups=None,labels=None):
        self.v=real(v);self.f=idx(f)
        vg=idx(groups) if groups is not None else np.zeros(len(v),'i')
        if labels is None:labels=vg[f[:,0]]
        self.g=vg;self.h=idx(labels)
        assert self.f.shape==(len(self.f),3) and self.v.shape==(len(self.v),3)
        assert self.g.min()>=0 and self.h.min()>=0 and self.g.max()<32 and self.h.max()<32
        self.index=lib.indexMesh(len(v),data(self.v),data(vg),len(f),data(self.f),data(self.h))
    def __del__(self):
        if getattr(self,'index',None):lib.destroyMesh(self.index)
    def update(self,v):
        assert self.v.shape==v.shape
        self.v=real(v);lib.refit(self.index,data(self.v))
    def hits(self,other,a=(0,),b=(0,)):
        return sum(lib.crossings(self.index,i,other.index,j) for i in a for j in b)
    def near(self,v,target=(0,),radius=.20):
        v=real(v)
        field=np.zeros((len(v),8))
        lib.distanceField(self.index,sum(1<<int(j)for j in set(target)),len(v),data(v),radius,data(field))
        return field
    def intersected(self,target):
        flags=np.zeros(len(self.f),'i')
        n=lib.triangles(self.index,target.index,data(flags))
        return np.flatnonzero(flags),n
    def volume(self,c,labels):
        c=real(c)
        result=np.zeros(32)
        lib.volume(len(self.f),data(self.f),data(labels),data(self.v),data(c),data(result))
        return result
def zones(q):
    # Include clavicle plates with their own caps, independent of the far forearm.
    # The hand group was transferred to the cuff at registration.
    groups=q.w.argmax(1)
    labels=(q.w[q.faces[:,0]]+q.w[q.faces[:,1]]+q.w[q.faces[:,2]]).argmax(1)
    return groups,labels
def centers(a):
    result=np.zeros((32,3))
    result[:20]=a
    for i in [1,2,4,5,6,8,9,10,12,13,14,16,17,18]:result[i]=(a[i]+a[i+1])*.5
    result[3]=a[3]+(a[3]-a[2])*1.24
    return result
def shape_scores(a):
    x,y,z,s,area,quality=a.T
    use=(quality>.04)&(area>1.e-8)
    base=area[use].sum()
    def frac(cond):return 100.*float(area[use&cond].sum()/base)
    return dict(maxStretch=float(x[use].max()),minStretch=float(y[use].min()),
                rawMax=float(x.max()),rawMin=float(y.min()),excluded=len(x)-int(use.sum()),
                areaFoldPct=frac(s<0),foldCount=int(((s<0)&use).sum()),
                severeStretchPct=frac(x>1.6),pinchedPct=frac(y<.45),
                worstTriangle=int((x*use).argmax()),
                # p99 values are by face count, not weighted area.
                p99Stretch=float(np.quantile(x[use],.99)),p01Min=float(np.quantile(y[use],.01)))
def external(body):
    # Non-neighbouring pairs. Include the lower edge of the cuirass
    # when a thigh folds up on the trunk or the actor draws in a knee.
    hip=[12,16]
    legs=[13,14,15,17,18,19]
    return {name:body.hits(body,left,right) for name,left,right in [
        ('HipChest',hip,[1,2,4,8]),('KneeChest',legs,[1,2,4,8]),
        ('KneeHead',hip+legs,[3]),('KneeSeat',legs,[0]),
        ('CuffCross',[6],[10,9]),('ElbowCross',[10],[5]),
        ('BootBackR',[14,15],[12]),('BootBackL',[18,19],[16])]}
def seams(body):
    # Additional self-contacts between adjacent *material* regions.
    # Ignore shared vertices in C++. A dense crease inside a cuff still
    # counts here even where there is no break in the visible surface.
    out={'seamWaist':body.hits(body,[0],[1])}
    for side,j,t in [('R',5,12),('L',9,16)]:
        for region,a,b in [('Axilla',j,1),('Cap',j,j-1),('Elbow',j,j+1),
                    ('Hip',0,t),('Knee',t,t+1),('Rim',j-1,1)]:
            out['seam'+region+side]=body.hits(body,[a],[b])
    return out
class Probe:
    def __init__(self,q):
        self.q=q;self.ref=real(q.v.copy())
        self.body=Surface(q.v,q.faces,*zones(q))
        # Keep membership fixed when comparing local volume across weight edits.
        w=getattr(q,'input_weights',q.w)
        self.volumeRegions=idx(sum(w[f] for f in q.faces.T).argmax(1))
        self.baseVol=self.body.volume(centers(np.linalg.inv(q.bind)[:,:3,3]),self.volumeRegions)
        self.volGroups=np.flatnonzero(self.baseVol>1.e-5)
        self.parts={}
        fixed=getattr(q,'fixed',np.zeros(len(q.v),bool))
        self.shells=fixed[q.faces].all(1)&(np.ptp(self.body.g[q.faces],axis=1)==0)
        self.sets={k:np.flatnonzero(self.body.g==k) for k in range(20)}
        self.cap=[(5,6),(9,10)]
        self.propkinds={}
    def warp(self):
        q=self.q;t=q.matrices()@q.bind
        if hasattr(q,'plate_frames'):
            from gear22 import wearable
            t=wearable(q,t)
        trans=real(q.w@t[:,:3,:3].reshape(20,9))
        vals=np.empty((len(q.faces),6),'f')
        lib.distortion(len(vals),data(self.body.f),data(self.ref),data(self.body.v),data(trans),data(vals))
        return vals
    def load(self,key,vs=None,standard=False):
        self.x=key;q=key.apply(self.q)
        if vs is None:vs=q.deform()
        self.body.update(vs)
        self.palms={}
        for j in (5,9):
            v,f,c,g=hands.posed(q,j)
            k=(j,q.shapes[j],id(f))
            if k not in self.parts:self.parts[k]=Surface(v,f,g)
            hand=self.parts[k];hand.update(v);self.palms[j]=hand
        self.prop=None
        if q.prop is not None:
            w,p,D=q.prop
            which='approved' if standard else q.name
            item=weapons22.FAMILY[w] if standard else w
            v,f,c=weapons22.model(item) if standard else props.reference_model(item,which)
            if (which,item) not in self.propkinds:self.propkinds[which,item]=Surface(v,f)
            self.prop=self.propkinds[which,item]
            self.prop.update(v@D.T+p)
    def measure(self,standard=False):
        x,q=self.x,self.q;body=self.body
        strain=self.warp()
        data=shape_scores(strain)
        core=self.shells & (strain[:,5]>.04) & (strain[:,4]>1e-8)
        if core.any():
            data['hardFaces']=int(core.sum())
            data['hardError']=float(np.max(abs(strain[core,:2]-1)))
        data.update(external(body))
        data.update(seams(body))
        # Minimum geometry height, before a donor-head cut or wound.
        part=body.v[:,2].argmin()
        data['floorRegion']=NAMES[body.g[part]]
        data['bodyZ']=float(body.v[part,2]*1000)
        data['palmZ']=float(1000*min(a.v[:,2].min()for a in self.palms.values()))
        if self.prop:data['weaponZ']=float(1000*self.prop.v[:,2].min())
        vol=body.volume(centers(x.p),self.volumeRegions)
        ratio=vol[self.volGroups]/self.baseVol[self.volGroups]
        data.update(lowVolume=float(ratio.min()),highVolume=float(ratio.max()),
                    localVol={NAMES[j]:round(float(a),5)for j,a in zip(self.volGroups,ratio)})
        for j,side in [(5,'R'),(9,'L')]:
            hand=self.palms[j]
            h=range(6)
            data['Upper'+side+'Leg']=body.hits(body,[j],[12,13,14,15,16,17,18,19])
            data['Upper'+side+'Head']=body.hits(body,[j],[3])
            data['Cuff'+side+'Calf']=body.hits(body,[j+1],[13,14,15,17,18,19])
            data['Palm'+side+'Calf']=hand.hits(body,h,[13,14,15,17,18,19])
            arm=self.sets[j+1]
            vs=body.v[arm]
            # Avoid scoring the sewn sleeve boundary as an external collision.
            trunk=[0,1,2,4,8]
            for part,reg in [('Head',[3]),('Chest',trunk),('Hip',[12,16])]:
                for piece,tree,group,p in [('Cuff',body,[j+1],vs),('Palm',hand,h,hand.v)]:
                    label=piece+side+part
                    hit=tree.hits(body,group,reg)
                    data[label]=hit
                    if hit or part=='Head':
                        r=body.near(p,reg,radius=.25 if part=='Head' else .09)
                        data[label+'Mm']=float(1000*abs(r[:,0]).min())
                        if hit:
                            data[label+'InnerMm']=float(max(0.,-r[:,0].min()*1000))
            data['Wrist'+side+'GapMm']=float(1000*np.min(abs(body.near(hand.v[hand.g==0],[j+1],.25)[:,0])))
            data['Wrist'+side+'Joined']=int(body.hits(hand,[j+1],[0])>0)
            if self.prop:
                armhits=self.prop.hits(body,[0],[j,j+1])
                data['PropArm'+side]=armhits
                hd=abs(self.prop.near(hand.v,radius=2.)[:,0])
                data['PropGrip'+side+'Mm']=float(1000*hd.min())
                data['PropDigits'+side]=[round(float(1000*hd[hand.g==f].min()),3) for f in h]
                data['Intersections'+side]=self.prop.hits(hand,[0],h)
        data['LegCross']=body.hits(body,[12,13,14,15],[16,17,18,19])
        data['HandCross']=self.palms[5].hits(self.palms[9],range(6),range(6))
        if self.prop:
            w,p,D=q.prop
            data['PropTorso']=self.prop.hits(body,[0],[0,1,2,3,4,8,12,13,14,15,16,17,18,19])
            data['Rigidity']=float(np.max(abs(T(D)@D-np.eye(3))))
            t=x.points
            if w in pistols:
                data['gripErrorMm']=float(1000*mag(x.socket(q.name,5)-p))
                if 'muzzle' in t:
                    data['boreErrorMm']=float(1000*mag(t['muzzle']-q.notes['muzzle']))
            if w=='huntingRifle' and 'mount' in t and x.kinds[1].startswith('under'):
                data['gripErrorMm']=float(1000*mag(x.socket(q.name,9)-t['mount']))
        return data

def sample(x):
    finder.load(x,standard=isnew)
    row=finder.measure(isnew)
    if hasattr(finder,'intrinsic'):row['intrinsic']=finder.intrinsic.check(finder.body.v)
    return x.label,row
def scan(q,b,label,cpus=4,prepared=None):
    global finder,isnew
    finder=Probe(q);isnew=label!='parent'
    if os.environ.get("INSIDE") and not label.endswith('mid'):
        from interior22 import Inner
        finder.intrinsic=Inner(q)
    ks=ordered(unique(b))
    t=time.time()
    out={}
    with get_context('fork').Pool(cpus) as p:
        for z,(tag,row) in enumerate(p.imap(sample,ks,chunksize=3)):
            out[tag]=row
            if (z+1)%100==0:print(q.name,z+1,'/',len(ks),round(time.time()-t,1),flush=True)
    if hasattr(finder,'intrinsic'):
        inside={k:row.pop('intrinsic')for k,row in out.items()}
        report=dict(bindPairs=len(finder.intrinsic.existing),values=inside)
        with gzip.open(Q/'logs'/('interior-'+q.name+'-'+label+'.json.gz'),'wt')as f:
            json.dump(report,f,separators=(',',':'))
    name='strain-'+q.name+'-'+label
    with gzip.open(Q/'logs'/(name+'.json.gz'),'wt')as f:json.dump(out,f,allow_nan=False,separators=(',',':'))
    report={}
    for col in sorted({c for v in out.values() for c,value in v.items()if isinstance(value,(int,float))}):
        rows=[(name,v[col])for name,v in out.items()if col in v]
        report[col]={**stats([a for _,a in rows],[n for n,a in rows]),'n':len(rows),'nonzero':sum(x>1e-5 for _,x in rows)}
    save(Q/'logs'/(name+'.json'),report)
    print(q.name,len(out),'seconds',round(time.time()-t,1),flush=True)
    return report
if __name__=='__main__':
    for n in sys.argv[1:]:
        q=actor(n)
        scan(q,original(q),'parent',4)
