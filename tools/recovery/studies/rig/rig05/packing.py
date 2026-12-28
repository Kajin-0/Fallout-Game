"""Shell coverage, interior interference and joint checks, all in posed 3D."""
from lens import *
import ctypes as ct
from collections import Counter
def inside(X,f,tags,P):
    fn=ct.CDLL(str(T/'bin/solid.so')).pierce
    fn.argtypes=[ct.c_int]*4+[ct.c_void_p]*6;fn.restype=None
    idx=np.full(len(P),-1,'i4');dep=np.zeros(len(P),'f4')
    ends=np.array([g[2] for g in tags],'i4')
    args=(np.ascontiguousarray(X,'f4'),np.ascontiguousarray(f,'i4'),ends,np.ascontiguousarray(P,'f4'),idx,dep)
    fn(len(X),len(f),len(tags),len(P),*[t.ctypes.data for t in args])
    return idx,dep
def zones(a):
 v=a.v;z=v[:,2];m=np.full(len(v),'trunk','U18')
 idx=np.where(v[:,5]>=.5,v[:,3],v[:,4]).astype(int)
 for i,name in enumerate(a.bones.names):
    base=name.split('.')[0]
    m[idx==i]={'pelvis':'seat','torso':'trunk','neck':'neck','head':'head','thigh':'thigh','shin':'shin','foot':'boot','toe':'boot','arm':'upperArm','forearm':'forearm','hand':'hand'}.get(base,'other')
 for o,l,h,_,tag in a.tags:
    if 'hair' in o.lower() or 'crown' in o:m[l:h]='hair'
    if 'Boot.' in o:m[l:h]='boot'
    if 'Hand.' in o:m[l:h]='hand'
    if 'Neck' in o or 'collar' in o:m[l:h]='neck'
 return m
def impact(a,h,m,show=True):
 P=skin(h.v,m);X=skin(a.v,m)
 i,r=inside(X,a.f,a.tags,P);z=zones(h)
 results={};counts=Counter()
 for kind in np.unique(z):
    w=z==kind;n=int(w.sum());insideMask=w&(i>=0);u=int(insideMask.sum())
    counts=Counter(a.tags[k][0].split('.')[0].split(' | ')[0]+' '+a.tags[k][0].split(' | ')[-1].split(' • ')[0] for k in i[insideMask])
    if show:print(kind,n,u,round(u/n*100,1),counts.most_common(4))
    results[str(kind)]=dict(vertices=n,inStock=u,objects=counts.most_common(5))
 return results
def exterior(a,h,m,factor=2):
 # View-dependent visibility checked with actual ray depth, in addition to the
 # vertex-in-solid test (which can miss a body part completely outside a wall).
 sh=Front(T/'bin/surface.so',320*factor,368*factor);out={}
 for d in dirs:
    cm=matrix(d,config['turnaround']);cm[:2]*=factor
    me=camera_x(cm,m)
    t,_,z=sh(a.v,a.f,me);z=z.copy()
    ht,_,hz=sh(h.v,h.f,me)
    behind=ht>=0
    emerge=behind&(hz>z+.001)
    raw=emerge&(z< -100)
    out[d]=[int(behind.sum()),int(emerge.sum()),int(raw.sum())]
 return out
def collision_board(a,h,m,path):
 factor=2;sh=Front(T/'bin/surface.so',320*factor,368*factor)
 out=Image.new('RGB',(360*6,720))
 for i,d in enumerate(dirs):
    cm=matrix(d,config['turnaround']);cm[:2]*=factor
    me=camera_x(cm,m)
    t,_,z=sh(a.v,a.f,me);z=z.copy()
    ht,_,hz=sh(h.v,h.f,me)
    inView=ht>=0
    show=inView&(hz>z+.001);rgb=np.zeros((*show.shape,3),'u1');rgb[:]=[30,31,33]
    rgb[z>-100]=[65,69,73];rgb[inView]=[143,149,151]
    rgb[show]=[244,100,64];rgb[show&(z< -100)]=[251,211,83]
    out.paste(Image.fromarray(rgb).crop((140,16,500,736)),(i*360,0))
 out.save(path)
if __name__=='__main__':
 d=Path(sys.argv[1]);f=Path(sys.argv[2])
 a=Look(d,'suit');h=Look(f);m=a.bones.solve(read(d/'suit.json'))[0]
 print(exterior(a,h,m))
 collision_board(a,h,m,d/'overlap.png')
 impact(a,h,m)
