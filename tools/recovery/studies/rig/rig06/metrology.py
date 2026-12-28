"""Read physical sections from the edited meshes. Measure animation arcs
from world and registered screen points, without solving any controls."""
from packing import *
from motion import Movement
from interference import triangles
from ground import stats
def vec(x):return np.asarray(x).round(6).tolist()
def ranges(q):
    a=np.array(q)
    return dict(low=vec(a.min(0)),high=vec(a.max(0)),span=vec(np.ptp(a,axis=0)))
def section(points,F,z):
    p=points[F]
    keep=(np.min(p[:,:,2],axis=1)<=z)&(np.max(p[:,:,2],axis=1)>z)
    p=p[keep]
    q=np.roll(p,1,axis=1)
    w=(p[:,:,2]<=z)&(q[:,:,2]>z)
    u=(q[:,:,2]<=z)&(p[:,:,2]>z);a=p[u|w];b=q[u|w]
    hits=a+(b-a)*((z-a[:,2])/(b[:,2]-a[:,2]))[:,None]
    assert len(hits)
    return hits
def stock(a):
    # Cast through individual folded parts in the bind mesh. These are
    # projected wall depths in a stated direction, not a uniform gauge.
    out={}
    for name,axis,cross in [('Dome | Spun steel',2,[.009,.023]),
                ('Cuirass | Pectoral',1,[.083,1.37]),('Cuissard.R | Cuisse',1,[.124,.77]),
                ('Greave.R | Flared calf',1,[.123,.333]),('Vambrace.R | Folded cuff',1,[.252,1.056]),
                ('Pauldron.R | Folded liner',2,[.364,.031]),('Hindfoot.R | Instep plate',2,[.131,.083])]:
        obs=[o for o in a.tags if o[0].startswith(name)]
        assert len(obs)==1
        tri=a.v[triangles(a,obs),:3].astype(float)
        x=np.delete(tri,axis,axis=2)
        Q=(x[:,1:]-x[:,:1]).transpose(0,2,1)
        which=abs(np.linalg.det(Q))>1.e-10
        uv=(np.linalg.inv(Q[which])@(np.array(cross)-x[which,0])[:,:,None])[:,:,0]
        bar=np.c_[1.-uv.sum(1),uv]
        z=(bar*tri[which,:,axis]).sum(1)
        z=np.unique(z[bar.min(1)>-1.e-8].round(7))
        assert len(z)>=2 and len(z)%2==0,(name,z)
        out[obs[0][0]]=dict(along='XYZ'[axis],at=cross,crossings=vec(z),outerPairDepth=float(z[-1]-z[-2]))
    return out
def inspect(root,look,m):
    a=Look(root,look);b=a.bones;h=look=='human'
    def family(o):return o[0].split(' | ')[0].split('.')[0]
    def faces(allow):return triangles(a,[o for o in a.tags if family(o) in allow])
    def moments(p):
        i=b.index[p];return m[i,:,:3]@b.rest[p]+m[i,:,3]
    def ext(allow):
        f=faces(allow);return ranges(P[f.ravel()])
    P=skin(a.v,m)
    head=['Face','Features'] if h else ['Dome','Brow','Brow clasp','Rebreather','Temple','Intake']
    result=dict(bounds=ranges(P),headWithHairOrFittings=ext(head),
        pivots={p:vec(moments(p)) for p in b.names if not p.startswith(('IK.','pole.'))})
    if not h:
        result['wallDepthsInBind']=stock(a)
        result.update(pauldronAssembly=ext(['Pauldron']),dome=ext(['Dome']),pack=ext(['Backplate']))
        result['fan']=ranges(P[triangles(a,[o for o in a.tags if 'Fan • spun rim' in o[0]]).ravel()])
    result['sections']={}
    trunk=['Jumpsuit • continuous weave']
    for name,height,tags in [('chest',1.35,['Cuirass']),('waist',1.143,['Lumbar']),('calf',.345,['Greave'])]:
        f=faces(trunk if h else tags)
        if h and name in ('chest','waist'):
            index=np.where(a.v[:,5]>=.5,a.v[:,3],a.v[:,4]).astype(int)
            take=np.isin(index,[b.index[n] for n in ['torso','pelvis']])
            f=f[np.all(take[f],axis=1)]
        q=section(P,f,height)
        if name=='calf':q=q[q[:,0]>.04]
        result['sections'][name]=dict(height=height,**ranges(q))
    for s,j in SIDES:
        def loc(n):return moments(n+'.'+s)
        result['chain'+s]={name:float(np.linalg.norm(loc(p)-loc(q))) for name,p,q in [
            ('arm','arm','forearm'),('forearm','forearm','hand'),('reach','arm','hand'),
            ('thigh','thigh','shin'),('shin','shin','foot')]}
    result['shoulderJointDistance']=float(np.linalg.norm(moments('arm.R')-moments('arm.L')))
    return result
def traces(cells,dir):
    seq=[cells[dir+str(i+1)] for i in range(8)]
    features={}
    for name in seq[0]['imagePoints']:
        q=[(r['source'].get(name) or [None,None])[:2] for r in seq]
        p=[r['imagePoints'][name] for r in seq]
        features[name]=dict(source=q,model=p,modelRange=ranges(p))
        if all(a[0] is not None for a in q):features[name]['sourceRange']=ranges(q)
    top={k:[r[k] for r in seq] for k in ['sourceTop','renderTop']}
    return dict(top=top,tracks=features)
def motion(root,cells,look):
    b=Bones(read(root/'bind.json'));h=look=='human'
    seq=Movement(h)
    raw=np.load(root/look/'B.npz')
    head,M=raw['head'],raw['M']
    tracks={name:head[:,b.index[name]] for name in b.names}
    result=dict(projected={d:traces(cells,d) for d in dirs},singleStep=seq.step*4,cycleTravel=seq.step*8)
    turn={}
    for tag in ['torso','pelvis','head']:
        rot=M[:,b.index[tag]]
        turn[tag]=np.degrees(np.arctan2(rot[:,1,0],rot[:,0,0]))
    turn['torsoMinusPelvis']=turn['torso']-turn['pelvis']
    result['rotationDegrees']={n:dict(**ranges(p),keyValues=vec(p[:-1:32])) for n,p in turn.items()}
    result['positions']={}
    for n,V in tracks.items():
        if n.startswith(('ground','IK','pole')):continue
        arc=np.linalg.norm(np.diff(V,axis=0),axis=1)
        result['positions'][n]=dict(**ranges(V),path=float(arc.sum()),keyValues=vec(V[:-1:32]))
    surface={}
    seq8=[cells['E'+str(i+1)] for i in range(8)]
    for n in ['belt','pelvis','crown','elbowR','elbowL','wristR','wristL','kneeR','kneeL','heelR','heelL','toeR','toeL']:
        V=np.stack([c['worldPoints'][n] for c in seq8])
        surface[n]=dict(**ranges(V),keys=vec(V))
    result['authoredLocal']=surface
    for tag in ('ankle','knee','wrist','elbow','shoulder'):
        def advance(i):
            p=seq8[i]['worldPivots']
            return p[tag+'R'][1]-p[tag+'L'][1]
        result[tag+'RightMinusLeftForward']=vec([advance(i) for i in range(8)])
    return result
def run(root,out):
    data=dict(units='Scene distances and degrees. X is wearer right, Y forward, Z up. Projected tracks are the native image pixels. Section planes intersect the actual triangles in the standing pose. Cloth chest and waist include triangles weighted predominantly to the torso or pelvis at all three corners. Calf is the right leg. Motion is local to the moving origin. Bone trajectories sampled every 2.5 ms and exterior tracks at the eight authored instants.')
    for look in ['human','suit']:
        M=np.load(root/look/'D.npz')['M'][0]
        k=inspect(root,look,M)
        cells=read(out/'walk'/(look+'-cells.json'))
        data[look]=dict(standing=k,motion=motion(root,cells,look))
        print(look,'height',k['bounds']['span'][2],'head',k['headWithHairOrFittings']['span'],'sections',[(n,q['span']) for n,q in k['sections'].items()])
    data['inArmorStance']=inspect(root,'human',np.load(root/'suit/D.npz')['M'][0])
    save(out/'dimensions.json',data)
if __name__=='__main__':run(*map(Path,sys.argv[1:3]))
