"""Cross sections, rigid hinge offsets and interior tests on Blender output.

Every visibility test poses the clothed mesh and the shell with exactly the
same matrices. Occlusion is a separate question from stock penetration.
"""
from packing import *
from motion import Movement
from interference import triangles
from ground import stats
from scipy.spatial.distance import cdist
from collections import defaultdict
def closed(a):
    results={}
    for n,i,j,bones,tag in a.tags:
        f=a.f[(a.f[:,0]>=i)&(a.f[:,0]<j)]-i
        pairs=np.concatenate([f[:,[k,(k+1)%3]] for k in range(3)])
        k=np.min(pairs,axis=1).astype('int64')*(j-i)+np.max(pairs,axis=1)
        e,c=np.unique(k,return_counts=True)
        results[n]=int(np.sum(c!=2))
    return results
def high(n):
    return n.split(' | ')[0].split('.')[0]
def flexible(n,bones,role):
    if len(bones)>1 or role in ('tread','buffer'):return True
    return any(s in n for s in ('seat seal','Seat seal','Crotch seal','Knee gaiter','Elbow boot','Axillary boot','Compression sleeve','Inner sleeve','Knit cuff','Tendon seal','Bellows','Thigh gasket','Abdomen','Sunken fold'))
def review_zones(a,b,X,P,parts,faces):
    ix,dist=inside(X,faces,parts,P)
    z=zones(b);result={}
    for name in np.unique(z):
        mask=z==name
        n=int(mask.sum());t=(ix>=0)&mask;u=int(t.sum())
        r=Counter(parts[k][0] for k in ix[t])
        result[str(name)]=dict(sampled=n,inside=u,percent=round(u/n*100,4),primary=r.most_common(4))
    return result
def projections(a,b,m,scale=2):
    # Keep a large border around the leading foot on diagonals.
    spec=dict(width=360,height=404,floor=[180,336],ppm=160)
    sh=Front(T/'bin/surface.so',spec['width']*scale,spec['height']*scale);out={}
    zone=zones(b)
    for d in dirs:
        cm=matrix(d,spec);cm[:2]*=scale
        me=camera_x(cm,m)
        t,_,z=sh(a.v,a.f,me);z=z.copy()
        ht,_,hz=sh(b.v,b.f,me)
        inView=ht>=0;emerge=inView&(hz>z+.001)
        outside=emerge&(z< -100)
        hspan=np.where(inView|(z>-100))
        assert min(hspan[0].min(),hspan[1].min(),ht.shape[0]-hspan[0].max(),ht.shape[1]-hspan[1].max())>2
        locations=Counter(zone[b.f[ht[emerge],0]].tolist())
        out[d]=dict(clothed=int(inView.sum()),inFront=int(emerge.sum()),beyondOutline=int(outside.sum()),regions=dict(locations))
    return out
def axes(a,m):
    b=a.bones
    def loc(n):
        i=b.index[n];return m[i,:,:3]@b.rest[n]+m[i,:,3]
    X=skin(a.v,m)
    def center(t):return (X[t[1]:t[2]].min(0)+X[t[1]:t[2]].max(0))*.5
    out={}
    for s,j in SIDES:
        for joint,name,bone in [('elbow','elbow','forearm'),('knee','lateral knee','shin'),('ankle','ankle','foot')]:
            pair=[center(t) for t in a.tags if t[-1]==name and ('.'+s+' | ') in t[0]]
            assert len(pair)==2
            u,v=pair
            mid=(u+v)/2;cen=loc(bone+'.'+s);axis=unit(v-u)
            gap=mid-cen
            out[joint+s]=dict(midpoint=mid.round(6).tolist(),pivot=cen.round(6).tolist(),
              toCenter=round(float(np.linalg.norm(gap)),6),toAxis=round(float(np.linalg.norm(gap-axis*np.dot(axis,gap))),6))
        p=loc('arm.'+s);hub=loc('plate.'+s)
        out['shoulder'+s]=dict(mount=hub.round(6).tolist(),pivot=p.round(6).tolist(),toMount=float(np.linalg.norm(hub-p)))
        out['knee'+s]['toBracket']=round(float(np.linalg.norm(loc('bracket.'+s)-loc('shin.'+s))),7)
    return out
def run(root,out):
    a=Look(root,'suit');h=Look(root,'human');b=Look(root,'body')
    f=closed(a)
    rigid=[t for t in a.tags if not flexible(t[0],t[3],t[4]) and not f[t[0]]]
    face=triangles(a,rigid)
    result=dict(method='Common posed matrices from reopened scene. Odd-even X rays against individually closed firm components. A vertex may be hidden and still overlap stock. Mixed weights, known flexible seals and nonclosed meshes excluded from firmStock. AllComponents includes those for a conservative second reading. Counts sample mesh vertices, not surface area. InFront uses 320 px per unit, a 0.001 depth tolerance and the six fixed directions. No color or shadow. Hinge distance uses the axis joining the centers of the two actual opposed caps.',
                closedParts=sum(q==0 for q in f.values()),nonManifold={k:v for k,v in f.items() if v},firmStock=[t[0] for t in rigid],poses={})
    cycle=np.load(root/'suit/B.npz')['M'];trip=np.load(root/'suit/D.npz')['M']
    frames={'neutral':trip[0],**{'cycle%03dms'%(40*k):cycle[16*k] for k in range(16)},
        **{'passage%04dms'%(20*k):trip[8*k] for k in (10,19,24,30,142,149,154,160)}}
    for name,m in frames.items():
        X=skin(a.v,m);P=skin(h.v,m)
        d=dict(axes=axes(a,m),coverage=projections(a,h,m),firmStock=review_zones(a,h,X,P,rigid,face),
          allComponents=review_zones(a,h,X,P,a.tags,a.f),coreAgainstStock=review_zones(a,b,X,skin(b.v,m),rigid,face))
        result['poses'][name]=d
        q=d['coverage'];print(name,[(k,sum(x[k] for x in q.values())) for k in ('inFront','beyondOutline')],flush=True)
    summary=result['range']={}
    for field in ('firmStock','allComponents','coreAgainstStock'):
        summary[field]={z:stats(rec[field][z]['percent'] for rec in result['poses'].values()) for z in d[field]}
    for k in ('toAxis','toCenter','toMount','toBracket'):
        summary[k]={z:stats(rec['axes'][z][k] for rec in result['poses'].values()) for z in d['axes'] if k in d['axes'][z]}
    coverage=[(v['inFront']/v['clothed'],v['beyondOutline']/v['clothed'],key,d) for key,q in result['poses'].items() for d,v in q['coverage'].items()]
    summary['coverage']={name:dict(values=stats(x[i] for x in coverage),worst=max(coverage,key=lambda v:v[i])) for i,name in enumerate(['inFront','beyondOutline'])}
    save(out,result)
if __name__=='__main__':run(*map(Path,sys.argv[1:3]))
