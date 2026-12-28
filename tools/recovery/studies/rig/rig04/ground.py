"""Loaded material points in continuous world space and on the game grid.

A heel stays the center of the rear edge of the last hindfoot lug. A toe
stays the midline of the outermost tread on the articulated forefoot.
These landmarks do not depend on which triangle happens to be lowest.
"""
from score04 import *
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
def sequence(folder,take):
    x=np.load(folder/(take+'.npz'))
    t=(x['f']-1)*20.;head=x['head'];mat=x['M']
    assert abs(np.diff(t)-2.5).max()<1e-6
    root=x['root'].copy()
    if take=='B':root[:,1]+=t*STEP/80.
    z=x['z'];bind=read(folder/'bind.json')['rest']
    rest=np.array([q[0] for q in bind.values()]);idx=list(bind).index
    V=np.load(folder/'armor.npz')['verts'];fittings=read(folder/'objects.json')
    notes={};anchors={}
    for s,c in SIDES:
        foot=idx('foot.'+s);toe=idx('toe.'+s)
        for tag,b,p in [('heel',foot,[0.,HEELY,-SOLE]),('toe',toe,[0.,TOEY-BALL,DROP-SOLE])]:
            v=rest[b]+np.asarray(p)
            # Confirm both sample points are fixed midpoints of actual tread edges.
            trig=V[(V[:,3]==b)&(V[:,4]==b)]
            verts=trig[np.max(np.abs(trig[:,1:3]-v[1:]),axis=1)<1.e-6,:3]
            assert len(verts)>=2 and np.linalg.norm(verts.mean(axis=0)-v)<1.e-6,(tag,s,v,verts)
            anchors[tag+s]=mat[:,b,:,:3]@v+mat[:,b,:,3]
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
          bootZ=clipstats(z[:,1+(c<0)]),lugZ=clipstats(z[:,3+(c<0)]),plateToTorsoMax2_5msDegrees=r(change.max()),stepsByMs=rates)
    obj=dict(n=len(t),stepMs=2.5,minZ=r(z[:,0].min()),worstClipMs=r(t[z[:,0].argmin()]),largestSimultaneousLift=r(z[:,1:3].min(1).max()),
       groundTravel=r(root[-1,1]),body=notes)
    # Nominal heel load, then the distal tread. On R the toe leaves before k7.
    periods=([('heelR',160,320),('toeR',320,462.5),('heelL',480,640),('toeL',0,160)] if take=='B' else
       [('heelL',0,122.5),('heelR',0,270),('toeR',272.5,480),('heelL',480,640),
        ('heelR',2720,3050),('heelL',3050,3360),('heelR',3330,3360)])
    obj['support']=[]
    for tag,start,end in periods:
        which=(t>=start)&(t<=end);p=(anchors[tag]+root)[which]
        item=dict(point=tag,ms=[start,end],vertical=clipstats(p[:,2]),groundXY=displacement(p[:,:2]),
             scaled148=displacement(p[:,:2]*(104*148/202)),profile148=displacement(p[:,[1,0]]*[104*148/202,104*148/202*pitch]))
        obj['support'].append(item)
    # Show the trajectory, times, and start/settle footprint shifts explicitly.
    trace=np.column_stack((t,root[:,1],z[:,1:3],*[anchors[a]+root for a in ('heelR','toeR','heelL','toeL')]))
    return obj,anchors,trace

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
def run(folder,out):
    folder=Path(folder);out=Path(out);out.mkdir(exist_ok=True,parents=True)
    obj={'units':'Scene units with the fixed camera at 104 pixels per unit on the 202-height tile. The 148 px profile travels 84 pixels every 320 ms. World XY is the floor. Z = 0 is the contact plane. No absolute body dimension is known.',
         'measurement':'Vertices of both lug edges identified once at bind. Follow their center with pose @ inverseBind. Minimum evaluated vertex height checks floor error separately. B measures the cycle in continuous travel. D measures the unique entrance and exit of the passing shot. All temporal samples at 2.5 ms, full geometry at the 40 ms exposures, boots at every sample.'}
    for mode in ['B','D']:
        obj[mode],points,trace=sequence(folder,mode)
        np.savetxt(out/('world-'+mode+'.csv'),trace,delimiter=',',fmt='%.8f',comments='',header='ms,groundY,minRightZ,minLeftZ,'+','.join(q+'_'+k for q in ['heelR','toeR','heelL','toeL'] for k in 'xyz'))
        if mode=='B':obj['game']=games(points)
        print(mode,[(a['point'],a['ms'],round(a['profile148']['span'],3),a['vertical']) for a in obj[mode]['support']])
    for h,row in obj['game']['projected'].items():
        print(h,'mean glide',row['rig03']['mean'],row['same40']['continuous']['endToEnd']['mean'],
              '50Hz max excursions',[(n,round(g['span50fps']['max'],3)) for n,g in row['same40'].items()])
    save(out/'ground.json',obj)
if __name__=='__main__':run(*sys.argv[1:3])
