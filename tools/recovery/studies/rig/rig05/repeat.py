"""Compare a fresh build with the delivered geometry, preserving winding.
BMesh can enumerate the same bevel vertices in a different order across
thread counts. Retain the raw results as well as exact canonical hashes.
"""
import numpy as np
import sys,hashlib
from pathlib import Path
from grid import R,read,save,digest
def canonical(directory,key):
    data=np.load(directory/(key+'.npz'))
    vertices=data['verts'];labels=np.empty(len(vertices),'i4')
    tags=directory/(key+'-objects.json')
    for i,(name,lo,hi,bones,role) in enumerate(read(tags)):labels[lo:hi]=i
    order=np.lexsort([*vertices.T[::-1],labels])
    inv=np.empty(len(order),'i4');inv[order]=np.arange(len(order))
    f=inv[data['faces']]
    corners=(f.argmin(1)[:,None]+np.arange(3))%3
    f=np.take_along_axis(f,corners,axis=1)
    f=f[np.lexsort(f.T[::-1])]
    def h(q):return hashlib.sha256(q.tobytes()).hexdigest()
    return dict(namesAndAssignments=digest(tags),orderedPositionsGroupsWeights=h(vertices[order]),
      orientedTriangleSet=h(f))
def identity(root):return {k:canonical(root,k) for k in ('human','suit','body')}
def action_identity(verified):
    """Hash the entire evaluated motion without retaining the scratch caches."""
    result={}
    for look in ('human','suit'):
        for tag in ('B','D'):
            with np.load(verified/look/(tag+'.npz')) as data:
                group=result[look+tag]={}
                for k in ('f','M','pose','root'):
                    q=data[k]
                    assert np.isfinite(q).all()
                    q[q==0]=0   # ignore the sign of exact zeros
                    group[k]=dict(shape=list(q.shape),dtype=str(q.dtype),
                                  sha256=hashlib.sha256(q.tobytes()).hexdigest())
    return result
def compare(folder,old=None):
    delivered=R/'review/measurements'
    a,b=[read(p/'reopened.json') for p in [delivered,folder]]
    record={k:a[k]==b[k] for k in ['actions','bones','files','lights','profiles','collections','materials','camera','texts']}
    record['travel']=read(delivered/'travel.json')==read(folder/'travel.json')
    current=identity(folder/'verified')
    record['exactGeometryAndWeights']=current==read(R/'data/identity.json')
    motion=action_identity(folder/'verified')
    record['exactSampledMotion']=motion==read(R/'data/sampled-poses.json')
    for look in ['human','suit','body']:
        check=[np.load(folder/t/(look+'.npz'))['verts'] for t in ['clay','source']]
        record[look+'ClayAndLit']=np.array_equal(*check)
    assert all(record.values()),record
    result=dict(comparison=record,independentBuild=b['source'],reviewedBuild=a['source'],geometry=current,sampledMotion=motion,
        rawIndexOrderMatches=a['geometry']==b['geometry'] and a['topology']==b['topology'],
        method='Rebuild in an independent directory from frozen controls. Sort exact vertex rows within each named object by coordinates, bone indices and weights. Remap triangles, rotate the first corner to the lowest index and sort. Preserve triangle winding, object identity and every precise coordinate. A Blender save and the initial numbering of bevel vertices can differ across worker counts.')
    if old:
        result['maxPoseMatrixDelta']={};result['rawChangedVertexRows']={}
        assert identity(old)==current and action_identity(old)==motion
        for look in ['human','suit','body']:
            v,w=[np.load(t/(look+'.npz'))['verts'] for t in (folder/'verified',old)]
            result['rawChangedVertexRows'][look]={n:int(np.count_nonzero(np.any(v[l:u]!=w[l:u],axis=1))) for n,l,u,*_ in read(old/(look+'-objects.json')) if not np.array_equal(v[l:u],w[l:u])}
            if look=='body':continue
            for tag in ('B','D'):
                x,y=[np.load(t/look/(tag+'.npz')) for t in (folder/'verified',old)]
                result['maxPoseMatrixDelta'][look+tag]=max(float(np.max(abs(x[k]-y[k]))) for k in ('M','root','pose'))
        assert max(result['maxPoseMatrixDelta'].values())<1.e-5
    save(folder/'repeat.json',result)
    print(record)
if __name__=='__main__':compare(*map(Path,sys.argv[1:]))
