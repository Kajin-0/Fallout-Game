"""Cold geometry, real boot contact and independent sampling of intersections."""
from stage07 import *
import motion,ground
from packing import inside,zones
from interference import triangles
from scipy.spatial import cKDTree
def clearances(folder,ms):
 obj=Look(folder);v=obj.v;x,y,z=v[:,:3].T
 cloth=[q for q in obj.tags if q[0].startswith('Jumpsuit')]
 tris=triangles(obj,cloth);parts=zones(obj)
 def part(tag):return np.concatenate([np.arange(l,r) for n,l,r,*_ in obj.tags if n.startswith(tag)])
 groups={}
 for s,j in SIDES:
    hand=part('Anatomical hand.'+s)
    groups['hand '+s]=(hand[z[hand]<.887],np.where((j*x>.01)&np.isin(parts,['thigh','seat','trunk']))[0])
    groups['sleeve '+s]=(np.where((parts=='forearm')&(z<1.15)&(j*x>.125))[0],np.where((j*x>.01)&np.isin(parts,['seat','trunk'])&(z<1.19))[0])
 groups['boot pair']=(part('Boot.R'),part('Boot.L'))
 groups['chin to welt']=(np.where((z>1.596)&(z<1.668)&(y>.10)&(np.arange(len(v))>=part('Portrait').min())&(np.arange(len(v))<=part('Portrait').max()))[0],part('Stand collar | Neck welt'))
 out=[];mins={k:1 for k in groups};worst={}
 for name,M in ms:
    P=skin(v,M).astype('f')
    H=np.r_[groups['hand R'][0],groups['hand L'][0]]
    idx,_=inside(P,tris,cloth,P[H])
    row={'sample':name,'distalHandVerticesInsideSuit':int((idx>=0).sum())}
    for k,(u,t) in groups.items():
        r=float(cKDTree(P[t]).query(P[u])[0].min());row[k]=r
        if r<mins[k]:mins[k]=r;worst[k]=name
    out.append(row)
 return dict(n=len(out),minSampledSpacing=mins,closest=worst,peakInsideSuit=max(r['distalHandVerticesInsideSuit'] for r in out),samples=out)
def run(out):
 motion.DATA=data;Movement.__init__.__defaults__=(data/'walk-fit.json',)
 detail=C/'metrics';detail.mkdir(exist_ok=True,parents=True)
 gr={}
 for take in ('B','D'):
    gr[take],_,trace=ground.sequence(out,'human',take)
    s=gr[take];print(take,s['minZ'],s['largestSimultaneousLift'],s['supportSummary']['scaled148'])
    np.savetxt(detail/('footprints-'+take+'.csv'),trace,fmt='%.8f',delimiter=',',header='ms,travel,minR,minL,'+','.join(s+'_'+a for s in ['heelR','toeR','heelL','toeL'] for a in 'xyz'),comments='')
 save(detail/'floor.json',gr)
 D=np.load(out/'human/D.npz')
 ms=[('rest',b.solve(Movement(True).rest)[0])]
 ms+=[(f'{i*20} ms',m) for i,m in enumerate(D['M'][::8]) if i<64 or i>136]
 q=clearances(out,ms)
 print(q['minSampledSpacing'],q['peakInsideSuit']);save(detail/'clearance.json',q)
if __name__=='__main__':run(Path(sys.argv[1]))
