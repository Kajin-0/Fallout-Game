"""Independent winding test of isolated single-vertex glove ray hits.
Use the actual probe vertices and full triangles in double precision,
first on the fitted controls, then at the corresponding reopened samples.
"""
from interference import *
from pathlib import Path
from scipy.spatial.distance import cdist
def winding(p,q):
    a,b,c=(q-p).transpose(1,0,2)
    dot=lambda x,y:np.einsum('ij,ij->i',x,y)
    x,y,z=[np.linalg.norm(i,axis=1) for i in (a,b,c)]
    n=dot(a,np.cross(b,c))
    d=x*y*z+dot(a,b)*z+dot(b,c)*x+dot(a,c)*y
    return float(np.arctan2(n,d).sum()/(2*np.pi))
def run(root,out):
    scene=Contacts(root,False);a=scene.a;seq=Movement(False)
    cold=np.load(root/'suit/D.npz')['M']
    previous=read(out/'pairs.json')['suit']
    probes=[]
    for k,f in previous.items():
        for n in ('handR','handL'):
            if not sum(f[n][:2]):continue
            t=float(k);m=a.bones.solve(seq.passage(t))[0]
            X=skin(a.v,m);Y=skin(a.v,cold[round(32*t)])
            I,J,ob,B,oa,A=scene.groups[n]
            Z=X.astype('f4');P=Z[I];Q=Z[J]
            which,dep=inside(Z,B,ob,P)
            for l in np.where(which>=0)[0]:
                name,first,last,*_=ob[which[l]]
                F=B[(B[:,0]>=first)&(B[:,0]<last)]
                j=int(I[l])
                source=next(q[0] for q in a.tags if q[1]<=j<q[2])
                probes.append(dict(timeMs=t*80,source=source,vertex=j,component=name,
                   XrayDistance=float(dep[l]),analyticWinding=winding(X[j],X[F]),
                   reopenedWinding=winding(Y[j],Y[F]),triangles=len(F)))
    assert len(probes)>=sum(u[n][0] for u in previous.values() for n in ['handL','handR'])
    counts=[max(abs(m['analyticWinding']),abs(m['reopenedWinding'])) for m in probes]
    report=dict(method='Solid-angle sum / 4π, individual closed meshes, float64. Recheck each isolated point returned by the single-precision +X ray, both from controls and Blender evaluation. Inside if absolute value exceeds 0.5. See hits-22.json for the independent triangle overlap test.',tested=len(probes),
        enclosed=sum(int(v>.5) for v in counts),maxAbsWinding=max(counts,default=0.),probes=probes)
    print(report['tested'],report['enclosed'],report['maxAbsWinding'])
    save(out/'winding.json',report)
if __name__=='__main__':run(*map(Path,sys.argv[1:]))
