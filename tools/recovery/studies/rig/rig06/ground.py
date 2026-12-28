"""Loaded material points in continuous world space and on the game grid.

A heel stays the center of the rear edge of the last hindfoot lug. A toe
stays the midline of the outermost tread on the articulated forefoot.
These landmarks do not depend on which triangle happens to be lowest.
"""
from evidence import *
from motion import pace,Movement,progress
from motion import STEP,ENTRY,EXIT,END
from scipy.spatial.distance import pdist
HEX=dict(zip(BEARINGS,[(42,-40),(84,0),(42,40),(-42,40),(-84,0),(-42,-40)]))
pitch=math.sin(math.radians(22.5))
def normalized(u):return u/np.linalg.norm(u,axis=-1,keepdims=True)
def r(x):return round(float(x),7)
def displacement(p):
    u=p-p[:1]
    return dict(net=r(np.linalg.norm(u[-1])),fromStart=r(np.linalg.norm(u,axis=1).max()),span=r(pdist(p).max()),
         path=r(np.linalg.norm(np.diff(p,axis=0),axis=1).sum()),endXY=u[-1].round(7).tolist())
def clipstats(p):return [r(np.min(p)),r(np.max(p))]
def stats(v):
    a=np.asarray(list(v),float)
    return dict(n=len(a),mean=float(np.mean(a)),median=float(np.median(a)),p95=float(np.percentile(a,95)),max=float(np.max(a)))
def games(markers):
    prior=read(W/'supports03.json')
    stats03=prior['markerGlide'];rows=[];allmarks=[]
    for k,d,i in allposes():
        side='R' if 2<=i<6 else 'L'
        n=('heel' if i%4>=2 else 'toe')+side
        v=np.array(HEX[d])/4.
        src=next((q for q in prior['steps'] if q['keys'][0]==k),None)
        if src:assert src['point']==n and np.allclose(src['root'],v)
        cam=CAMS[BEARINGS.index(d),:2,:3]
        p=markers[n][32*i:32*i+33]@cam.T
        relative=p-p[0]
        result=dict(key=k,next=d+str(1+(i+1)%8),point=n,common03=bool(src),local=relative[-1].tolist(),root=v.tolist(),sizes={})
        for h in (96,148,202,214):
            u=np.arange(33)
            data={}
            for tag,step in [('continuous',1),('A',32),('B',16)]:
                q=relative[u//step*step]*(h/202.)+u[:,None]*v/32.
                sample=q[::8]
                data[tag]=dict(span2_5ms=r(pdist(q).max()),span50fps=r(pdist(sample).max()),
                     max20ms=r(np.linalg.norm(np.diff(sample,axis=0),axis=1).max()),endToEnd=r(np.linalg.norm(q[-1])))
            result['sizes'][str(h)]=data
        allmarks.append(result)
        if src:rows.append(result)
    groups={}
    for h in stats03:
        agg={}
        for tag in ['continuous','A','B']:
            agg[tag]={col:stats(q['sizes'][h][tag][col] for q in rows) for col in ['endToEnd','span2_5ms','span50fps','max20ms']}
        groups[h]=dict(rig03=stats03[h],same40=agg,all48=stats(q['sizes'][h]['continuous']['endToEnd'] for q in allmarks))
    return dict(projected=groups,steps=allmarks,rootVectorsPerHex=HEX,
         profileHoldPx=dict(A_first60=84*60/320,B_first20=84*20/320,A_limit80=84*80/320,B_limit40=84*40/320),
         diagonalDisagreementPx=40-42*math.sqrt(3)*pitch,
         method='Prior unrounded root, V/4 per 80 ms, unmodified Rig 03 set of 40 mutually visible fixed markers over 48 intervals. Includes 8 to 1. The roll into release counts. Same exposed key for both cadences at each endpoint. Height scales the sprite, not the game grid. Span is maximum distance between any two positions within that interval, endpoints included. A and B hold the mesh, root always moves.')
TO148=104*148/202
def load_intervals(take):
    base=[('heelR',160,320),('toeR',320,480),('heelL',480,640),('toeL',0,160)]
    if take=='B':return base
    first=[('heelL',0,122.5),('heelR',0,267.5),('toeR',270,480),('heelL',480,640)]
    end=[('heelR',2720,3050),('heelL',3050,3360),('heelR',3330,3360)]
    return first+[(n,l+640*i,h+640*i) for i in range(1,5) for n,l,h in sorted(base,key=lambda a:a[1]) if h+640*i<=2720]+end

def support_vertices(folder,look,s,bones):
    sole,heel,toe=flats(look=='human')
    v=np.load(folder/(look+'.npz'))['verts']
    anchors={}
    for name,b,p in [('heel','foot',[0,heel,-sole]),('toe','toe',[0,toe-BALL,DROP-sole])]:
        k=b+'.'+s;i=bones.index[k];position=bones.rest[k]+p
        ix=np.flatnonzero((v[:,3]==i)&(v[:,4]==i)&(np.max(np.abs(v[:,1:3]-position[1:]),axis=1)<1e-6))
        assert len(ix)==2
        point=v[ix,:3].mean(0)
        anchors[name+s]=dict(bone=k,bind=point.tolist(),indices=ix.tolist(),lateralOffset=float(point[0]-position[0]))
    indices=np.concatenate([np.arange(a,b) for n,a,b,_,_ in read(folder/(look+'-objects.json')) if
        n.startswith(('Boot.'+s,'Toe.'+s,'Hindfoot.'+s))])
    return v[indices],anchors

def rolling_contact(v,mat,root,z):
    # Evaluate every boot vertex, including the two-weight forefoot bridge.
    # Integrate the horizontal displacement of the SAME material point
    # over each subinterval, switching pivots only between subintervals.
    n=len(mat)
    groups=[]
    for a,b in np.unique(v[:,3:5].astype(int),axis=0):
        u=v[(v[:,3]==a)&(v[:,4]==b)]
        groups.append((a,b,np.column_stack((u[:,:3],np.ones(len(u)))).T,u[:,5][None,None]))
    minimum=[];drift=[]
    for j in range(0,n-1,48):
        r=mat[j:j+49];offset=root[j:j+49].copy()
        points=[]
        for a,b,P,f in groups:
            y=r[:,a]@P
            if a!=b:y=y*f+(r[:,b]@P)*(1-f)
            points.append(y)
        V=np.concatenate(points,axis=2).transpose(0,2,1)+offset[:,None]
        low=V[:,:,2];minimum.extend(np.min(low[:-1],axis=1))
        i=np.argmin(low[1:]+low[:-1],axis=1);l=np.arange(len(i))
        drift.extend(V[l+1,i,:2]-V[l,i,:2])
    discrepancy=float(np.max(abs(np.array(minimum)-z[:-1])))
    assert discrepancy<1.e-5,discrepancy
    return np.array(drift),discrepancy

def sequence(folder,look,take):
    x=np.load(folder/look/(take+'.npz'))
    t=(x['f']-1)*20.;head=x['head'];mat=x['M']
    assert abs(np.diff(t)-2.5).max()<1e-6
    root=x['root'].copy()
    flow=Movement(look=='human').flow
    if take=='B':root[:,1]+=t*pace(look=='human')/80.+np.array([progress(flow,val/80.) for val in t])
    z=x['z'];bones=Bones(read(folder/'bind.json'))
    idx=bones.names.index
    notes={};anchors={};materials={};instant={}
    for s,c in SIDES:
        V,edge=support_vertices(folder,look,s,bones)
        materials.update(edge)
        for name,desc in edge.items():
            b=idx(desc['bone'])
            anchors[name]=mat[:,b,:,:3]@desc['bind']+mat[:,b,:,3]
        instant[s],repro=rolling_contact(V,mat,root,z[:,1+(c<0)])
        def loc(k):return head[:,idx(k+'.'+s)]
        thigh=loc('thigh');knee=loc('shin');ank=loc('foot')
        phi=np.degrees(np.arccos(np.sum(normalized(knee-thigh)*normalized(ank-knee),axis=1).clip(-1,1)))
        ax=normalized(ank-thigh)
        def transverse(q):
            v=q-thigh
            return normalized(v-ax*(ax*v).sum(axis=1,keepdims=True))
        agreement=np.sum(transverse(knee)*transverse(loc('pole')),axis=1)
        rates={}
        for n in ['plate','clavicle','arm','hand','thigh','shin','foot','toe']:
            M=mat[:,idx(n+'.'+s),:,:3];row={}
            for step in (1,8,16,32):
                A=M[::step]
                q=np.einsum('nij,nij->n',A[:-1],A[1:])
                angles=np.degrees(np.arccos(((q-1.)*.5).clip(-1.,1.)))
                row[str(2.5*step)]=dict(maxDegrees=r(angles.max()),p95=r(np.percentile(angles,95)),atMs=r(t[::step][int(np.argmax(angles))]))
            rates[n]=row
        plate=mat[:,idx('plate.'+s),:,:3];thorax=mat[:,idx('torso'),:,:3]
        rel=np.transpose(thorax,(0,2,1))@plate
        change=np.degrees(np.arccos(((np.einsum('nij,nij->n',rel[:-1],rel[1:])-1)*.5).clip(-1.,1.)))
        notes[s]=dict(bendDegrees=clipstats(phi),poleCosMin=r(agreement.min()),flips=int((agreement<0).sum()),
          bootZ=clipstats(z[:,1+(c<0)]),lugZ=clipstats(z[:,3+(c<0)]),minZvsBlender=repro,plateToTorsoMax2_5msDegrees=r(change.max()),stepsByMs=rates)
    obj=dict(n=len(t),stepMs=2.5,minZ=r(z[:,0].min()),worstClipMs=r(t[z[:,0].argmin()]),largestSimultaneousLift=r(z[:,1:3].min(1).max()),
       groundTravel=r(root[-1,1]),body=notes)
    obj['fixedEdges']=materials
    obj['support']=[]
    for name,a,b in load_intervals(take):
        which=(t>=a)&(t<=b);p=(anchors[name]+root)[which]
        rolling=instant[name[-1]][which[:-1]&which[1:]]*TO148
        relative=np.vstack((np.zeros(2),np.cumsum(rolling,axis=0)))
        obj['support'].append(dict(point=name,ms=[a,b],vertical=clipstats(p[:,2]),groundXY=displacement(p[:,:2]),
             scaled148=displacement(p[:,:2]*TO148),profile148=displacement(p[:,[1,0]]*[TO148,TO148*pitch]),
             instantaneousPivot148=displacement(relative),instantMax2_5msPx=r(np.linalg.norm(rolling,axis=1).max())))
    obj['supportSummary']={k:stats(q[k]['span'] for q in obj['support']) for k in ('scaled148','profile148','instantaneousPivot148')}
    trace=np.column_stack((t,root[:,1],z[:,1:3],*[anchors[a]+root for a in ('heelR','toeR','heelL','toeL')]))
    return obj,anchors,trace

def run(folder,out):
    folder=Path(folder);out=Path(out);out.mkdir(exist_ok=True,parents=True)
    result=dict(units='Scene distance. Positive Y is forward, Z is up. Ground is Z = 0. 148-scale uses 104 × 148 / 202 pixels per unit for both. No physical height inferred.',
      method='Cold Blender evaluation at 2.5 ms. Local cycle integrated at the selected stride with the same within-step cubic travel as the passage. Full passage uses the actual ground bone. The fixed-edge test tracks each pair of measured tread vertices during heel or toe support, including the rocker roll. The instantaneous-pivot test follows the same lowest material point through each subinterval then allows a pivot change. The 148-scale archived projected test adds the old 2D hex advance, including its diagonal discrepancy, to an in-place projection.')
    for look in ['suit','human']:
        result[look]=obj={}
        for key,mode in [('cycle','B'),('passage','D')]:
            rec,points,trace=sequence(folder,look,mode);obj[key]=rec
            np.savetxt(out/(look+'-'+key+'.csv'),trace,delimiter=',',fmt='%.8f',comments='',header='ms,groundY,minRightZ,minLeftZ,'+','.join(q+'_'+k for q in ['heelR','toeR','heelL','toeL'] for k in 'xyz'))
            if mode=='B' and look=='suit':
                obj['legacy']=games(points)
                g=obj['legacy']['projected']['148']
                g['rig04']=read(R.parent/'rig04/review/checks/ground.json')['game']['projected']['148']['same40']
                print('40-endpoint glide',g['same40']['continuous']['endToEnd'],flush=True)
            print(look,key,rec['minZ'],rec['largestSimultaneousLift'],{k:round(q['max'],4) for k,q in rec['supportSummary'].items()},flush=True)
    save(out/'ground.json',result)
if __name__=='__main__':run(*sys.argv[1:3])
