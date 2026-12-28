"""Run in the reopened deliverable. Check actual pose bones and deformed
triangles, including switching C -> A -> B -> D -> C. Requires no scripts
installed in the blend, drivers or user startup file."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
from animate import find,ground,index
from motion import ENTRY,EXIT,END,Movement,DATA

def err(a,b):return float(np.max(np.abs(np.subtract(a,b))))
def pose():
    return np.array([[list(r) for r in b.matrix] for b in R])
def range_info(h,time,take,export,store,groups):
    seq=Movement(h)
    frames=[];traj=[];heads=[];ends=[];active=[];mats=[]
    ik=length=reality=groundError=0.
    for f in time:
        set_frame(f)
        move=np.asarray(R['ground'].head)
        groundError=max(groundError,err(move,[0,seq.travel((f-1)/4.) if take=='D' else 0.,0]))
        head=np.stack([np.asarray(o.head)-move for o in R])
        M=geom();M[:,:,3]-=move
        frames.append(f);traj.append(move);mats.append(M);heads.append(head)
        lengths=np.array([abs(o.length-o.bone.length) for o in R])
        length=max(length,float(lengths.max()))
        ik=max(ik,*[float((R['foot.'+s].head-R['IK.'+s].head).length) for s in 'RL'])
        deps=bpy.context.evaluated_depsgraph_get()
        # Read evaluated vertices from Blender. Full mesh at 40 ms samples,
        # the two boots and lugs every subframe.
        every=(f-1)%2==0
        verts=export['verts']
        z=[10.]*5
        for ob,a,b,idx in groups:
            if not every and idx==0:continue
            ev=ob.evaluated_get(deps);data=ev.data
            points=np.empty((b-a,3),'f4');data.vertices.foreach_get('co',points.ravel())
            low=float(points[:,2].min());z[idx]=min(z[idx],low)
            if idx:z[0]=min(z[0],low)
            if idx>2:z[idx-2]=min(z[idx-2],low)
            if every and f in (1,3,9,17,25,29,33,65,137,151,169):
                V=verts[a:b];u=V[:,3].astype('i');v=V[:,4].astype('i');w=V[:,5,None]
                def go(m):return np.einsum('nij,nj->ni',m[:,:,:3],V[:,:3])+m[:,:,3]
                test=go(M[u])*w+go(M[v])*(1.-w)+move
                reality=max(reality,err(test,points))
        ends.append(z)
        active.append(pose())
    print('CHECK',take,len(frames),'IK',ik,'length',length,'skin',reality,'root',groundError,'extrema',np.min(ends,axis=0),np.max(ends,axis=0),flush=True)
    np.savez(store/(take+'.npz'),f=frames,root=traj,M=mats,head=heads,z=ends,pose=active)
    return dict(samples=len(frames),dtMs=2.5,rootError=groundError,skinError=reality,ikError=ik,lengthError=length,
         minZ=float(np.min(ends)),maxLiftBoth=float(np.max(np.minimum(np.array(ends)[:,1],np.array(ends)[:,2]))))
def velocity(curve):
    pts=curve.keyframe_points;first=pts[0];last=pts[-1]
    def slope(u,v):return (u[1]-v[1])/(u[0]-v[0])
    vs=[slope(first.co,first.handle_right),slope(last.handle_left,last.co)]
    interior=max(abs(slope(p.handle_left,p.co)-slope(p.co,p.handle_right)) for p in list(pts)[1:-1])
    return [abs(vs[0]-vs[1]),interior]
def confirm_group(out,fixed,look,keys):
    export_mesh(out,look,keys)
    v,v0=[np.load(s/(look+'.npz')) for s in (out,fixed)]
    assert all(np.array_equal(v[k],v0[k]) for k in v0.files)
    assert read(out/'bind.json')==read(fixed/'bind.json')
    entries=read(out/(look+'-objects.json'))
    assert entries==read(fixed/(look+'-objects.json'))
    for ob,l,u,bones,tag in entries:
        assert all(b in R.keys() for b in bones)
        assert (v['verts'][l:u,5]>0).all()
    return dict(vertices=len(v['verts']),triangles=len(v['faces']),meshes=len(entries),
        verticesAndWeightsSha256=hashlib.sha256(v['verts'].tobytes()).hexdigest(),
        trianglesSha256=hashlib.sha256(v['faces'].tobytes()).hexdigest(),
        unchangedSinceBinding=True)
def metrology(out,fixed,target):
    from brackets import topology
    out.mkdir(exist_ok=True,parents=True)
    info=describe()
    assert '--disable-autoexec' in sys.argv and '--factory-startup' in sys.argv
    assert len(R)==29 and len(info['lights'])==4 and sc.render.fps==50
    assert len(bpy.data.armatures)==1 and not rig.animation_data.drivers
    assert sc.camera.type=='CAMERA' and sc.camera.data.type=='ORTHO'
    assert not sc.render.use_motion_blur and not sc.use_nodes
    assert len(bpy.data.actions)==8 and not bpy.data.libraries
    assert len([ob for ob in sc.objects if ob.type=='MESH'])==603
    info.update(absoluteExternal=bpy.utils.blend_paths(absolute=True,packed=False),autoexec=False,
                texts=[t.name for t in bpy.data.texts],cyclesSamples=sc.cycles.samples,
                materials=[a.name for a in bpy.data.materials],blender=bpy.app.version_string,topology=topology(),
                files={i.name:dict(size=list(i.size),sha256=hashlib.sha256(i.packed_file.data).hexdigest()) for i in bpy.data.images if i.type=='IMAGE'})
    expect=read(ROOT/'data/input.json')
    hashes=[q['sha256'] for q in info['files'].values()]
    assert not info['absoluteExternal'] and len(hashes)==len(expect)+1
    for key,record in expect.items():
        assert sha(PROJECT/key)==record['sha256'] and record['sha256'] in hashes
    assert json.loads(bpy.data.texts['Driver and load.json'].as_string())==read(DATA/'walk-fit.json')
    assert not any(o.hide_render or o.hide_viewport for o in sc.objects if o.type=='MESH')
    assert all(len(a.fcurves)==84 and a.use_fake_user for a in bpy.data.actions)
    assert all(o.parent==rig and len(o.modifiers)==1 and o.modifiers[0].object==rig for o in sc.objects if o.type=='MESH')
    view(0)
    info['geometry']={kind:confirm_group(out,fixed,kind,layers) for kind,layers in [('body',{'05'}),('human',HUMAN),('suit',SHELL)]}
    for h in (True,False):
        look='human' if h else 'suit'
        print('LOOK',look,flush=True)
        show(look)
        rest='01' if h else '02';a,b,d=('10','11','12') if h else ('20','21','22')
        act(rest)
        neutral=pose();m=model();seq=Movement(h)
        report={'neutralVsAnalytical':err(geom(),m.solve(seq.rest)[0])}
        info[look]=report
        folder=out/look;folder.mkdir(exist_ok=True)
        v=np.load(out/(look+'.npz'))
        groups=[]
        for name,x,y,bonenames,tag in read(out/(look+'-objects.json')):
            idx=0
            if name.startswith(('Hindfoot.','Toe.','Boot.')):
                idx=(1 if '.R ' in name else 2)+(2 if 'Leather sole' in name or tag=='tread' else 0)
            ob=bpy.data.objects[name]
            assert ob.visible_get() and not ob.users_collection[0].hide_render
            groups.append((ob,x,y,idx))
        act(a);heldError=0.;keyAnalytic=0.;ka=[]
        for k in range(8):
            f=1+4*k;set_frame(f);ka.append(pose())
            keyAnalytic=max(keyAnalytic,err(geom(),m.solve(seq.key[k])[0]))
            for i in range(1,32):
                set_frame(f+i*.125);heldError=max(heldError,err(ka[-1],pose()))
        report['keyVsAnalyticalMaxMatrix']=keyAnalytic
        report['maxDeviationOnHold']=heldError
        act(b)
        test=[]
        for k in range(9):
            set_frame(1+4*k);test.append(err(ka[k%8],pose()))
        report['heldVsCurvedByKeyInclClosure']=test
        report['handleSlopeErrorSeamAndInterior']=np.max([velocity(fc) for fc in find(b).fcurves],axis=0).tolist()
        report['seamVelocity']={}
        for dt in (.125,.0625,.03125):
            def velocity_probe(f,s):
                samples=[]
                for k in range(3):
                    set_frame(f+k*s*dt);samples.append(pose())
                return (-3*samples[0]+4*samples[1]-samples[2])/(2*s*dt)
            pre=velocity_probe(33,-1);post=velocity_probe(1,1)
            report['seamVelocity'][str(dt*20)+'ms']=dict(maxDiffPerFrame=err(pre,post),
                rmsDiffPerFrame=float(np.sqrt(np.mean((pre-post)**2))),maxSpeedPerFrame=float(np.max(abs(pre))))
        print('MATRIX',test,keyAnalytic,heldError,report['handleSlopeErrorSeamAndInterior'],flush=True)
        assert keyAnalytic<.001 and report['neutralVsAnalytical']<.001
        assert max(test+[heldError])<1.e-6
        arr={'verts':v['verts']}
        report['cycle']=range_info(h,np.arange(1.,33.001,.125),'B',arr,folder,groups)
        act(d)
        report['passage']=range_info(h,np.arange(1.,1.+END*4+.001,.125),'D',arr,folder,groups)
        B=np.load(folder/'B.npz');D=np.load(folder/'D.npz')
        core=D['M'][round(ENTRY*32):round(EXIT*32)+1]
        report['passageVsCycle']=err(core,B['M'][np.arange(len(core))%256])
        ends=D['pose'][[0,-1]].copy();ends[1,:,:3,3]-=D['root'][-1]
        report['passageVsNeutral']=err(ends,neutral)
        act(rest);report['neutralAfterPassage']=err(neutral,pose())
        act(a,17);act(rest);report['neutralAfterHold']=err(neutral,pose())
        save(out/'reopened.json',info)
        print('Binding',look,report['passageVsCycle'],report['passageVsNeutral'],report['neutralAfterPassage'],flush=True)
        assert max(report[k] for k in ('passageVsCycle','passageVsNeutral','neutralAfterHold','neutralAfterPassage'))<1.e-5
        assert all(report[k]['skinError']<1.e-5 and report[k]['lengthError']<1.e-5 for k in ('cycle','passage'))
    save(target,info)
if __name__=='__main__':metrology(*[Path(p) for p in sys.argv[sys.argv.index('--')+1:]])
