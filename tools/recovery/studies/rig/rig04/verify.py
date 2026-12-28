"""Run in the reopened deliverable. Check actual pose bones and deformed
triangles, including switching C -> A -> B -> D -> C. Requires no scripts
installed in the blend, drivers or user startup file."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
from animate import find,ground,index
from motion import ENTRY,EXIT,END,travel

def err(a,b):return float(np.max(np.abs(np.subtract(a,b))))
def pose():
    return np.array([[list(r) for r in b.matrix] for b in R])
def range_info(time,take,export,store,groups):
    frames=[];traj=[];heads=[];ends=[];active=[];mats=[]
    ik=length=reality=groundError=0.
    for f in time:
        set_frame(f)
        move=np.asarray(R['ground'].head)
        groundError=max(groundError,err(move,[0,travel((f-1)/4.) if take=='D' else 0.,0]))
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
def metrology(out,fixed,held,turn):
    out.mkdir(exist_ok=True,parents=True)
    info=describe()
    assert '--disable-autoexec' in sys.argv
    assert len(R)==27 and len(info['lights'])==4 and sc.render.fps==50
    assert len(bpy.data.armatures)==1 and not rig.animation_data.drivers
    assert sc.camera.type=='CAMERA' and sc.camera.data.type=='ORTHO'
    assert not sc.render.use_motion_blur and not sc.use_nodes
    assert len(bpy.data.actions)==4
    info.update(absoluteExternal=bpy.utils.blend_paths(absolute=True,packed=False),autoexec=False,
                texts=[t.name for t in bpy.data.texts],cyclesSamples=sc.cycles.samples,
                materials=[a.name for a in bpy.data.materials],blender=bpy.app.version_string,
                files={i.name:dict(size=list(i.size),sha256=hashlib.sha256(i.packed_file.data).hexdigest()) for i in bpy.data.images if i.type=='IMAGE'})
    expect=[sha(p) for p in (PROJECT/'rig/t51b-motion-study/T51b_ref.webp',PROJECT/'references/actors/walk-detail.webp',PROJECT/'rig/rig03/input/Male_t51b_walk_trans.png')]
    assert not info['absoluteExternal'] and sorted(expect)==sorted(q['sha256'] for q in info['files'].values())
    assert not any(o.hide_render or o.hide_viewport for o in sc.objects if o.type=='MESH')
    assert all(len(a.fcurves)==78 and a.use_fake_user for a in bpy.data.actions)
    assert all(o.parent==rig and len(o.modifiers)==1 and o.modifiers[0].object==rig for o in sc.objects if o.type=='MESH')
    view(0)
    act('C')
    neutral=pose()
    info['stanceMatrixVsTurn']=err(geom(),read(turn/'index.json')['mats'])
    export_mesh(out)
    v=np.load(out/'armor.npz');v0=np.load(fixed/'armor.npz')
    assert all(np.array_equal(v[k],v0[k]) for k in v0.files)
    assert read(out/'bind.json')==read(fixed/'bind.json') and read(out/'objects.json')==read(fixed/'objects.json')
    info.update(vertCount=len(v['verts']),triangleCount=len(v['faces']),meshPartCount=len(read(out/'objects.json')),
       vertexSha=hashlib.sha256(v['verts'].tobytes()).hexdigest(),triangleSha=hashlib.sha256(v['faces'].tobytes()).hexdigest(),
       unchangedMesh=True)
    groups=[]
    for name,a,b,skin,tag in read(out/'objects.json'):
        idx=0
        if name.startswith(('Hindfoot.','Toe.')):idx=(1 if '.R ' in name else 2)+(2 if tag=='tread' else 0)
        groups.append((bpy.data.objects[name],a,b,idx))
    act('A');heldError=0.;keyOld=0.;ka=[]
    for k in range(8):
        f=1+4*k;set_frame(f);ka.append(pose())
        for d in dirs:keyOld=max(keyOld,err(ka[-1],read(held/d/('%02d.json'%(2*k)))['posed']))
        for i in range(1,16):
            set_frame(f+i*.25);heldError=max(heldError,err(ka[-1],pose()))
    info['A_vs_exposed']=keyOld;info['maxDeviationOnAHold']=heldError
    act('B')
    test=[]
    for k in range(9):
        set_frame(1+4*k)
        test.append(err(ka[k%8],pose()))
    info['A_vs_B_maxAbsByKeyInclClosure']=test
    info['B_handleSlopeErrorSeamAndInterior']=np.max([velocity(fc) for fc in find('B').fcurves],axis=0).tolist()
    info['B_seamVelocity']={}
    for h in (.125,.0625,.03125):
        def velocity_probe(f,s):
            samples=[]
            for k in range(3):
                set_frame(f+k*s*h)
                samples.append(pose())
            return (-3*samples[0]+4*samples[1]-samples[2])/(2*s*h)
        pre=velocity_probe(33,-1);post=velocity_probe(1,1)
        info['B_seamVelocity'][str(h*20)+'ms']=dict(maxDiffPerFrame=err(pre,post),rmsDiffPerFrame=float(np.sqrt(np.mean((pre-post)**2))),maxSpeedPerFrame=float(np.max(abs(pre))))
    print('MATRIX',test,keyOld,heldError,info['B_handleSlopeErrorSeamAndInterior'],info['B_seamVelocity'],flush=True)
    assert max(test+ [heldError,keyOld,info['stanceMatrixVsTurn']])<1e-5
    arr={'verts':v['verts']}
    info['B']=range_info(np.arange(1.,33.001,.125),'B',arr,out,groups)
    act('D')
    info['D']=range_info(np.arange(1.,1.+END*4+.001,.125),'D',arr,out,groups)
    b=np.load(out/'B.npz');d=np.load(out/'D.npz')
    core=d['M'][round(ENTRY*32):round(EXIT*32)+1]
    info['D_vs_B']=err(core,b['M'][np.arange(len(core))%256])
    ends=d['pose'][[0,-1]].copy();ends[1,:,:3,3]-=d['root'][-1]
    info['D_vs_C']=err(ends,neutral)
    act('C');info['C_after_D']=err(neutral,pose())
    act('A',17);act('C');info['C_after_A']=err(neutral,pose())
    info['frozenNeutrals']=dict(stance=read(turn/'index.json')['source'],heldKeys=read(held/'native.json')['scene'])
    save(out/'reopened.json',info)
    print('D binding',info['D_vs_B'],info['D_vs_C'],info['C_after_D'],info['C_after_A'])
    assert max(info[k] for k in ('D_vs_B','D_vs_C','C_after_A','C_after_D'))<1e-5
if __name__=='__main__':metrology(*[Path(p) for p in sys.argv[sys.argv.index('--')+1:]])
