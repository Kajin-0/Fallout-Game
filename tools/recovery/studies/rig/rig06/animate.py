"""Derive the continuous rig from the finished, exposed A action.

Upper body stays editable at the eight keyed instants. The foot target,
pole and pelvis curves also store analytic contact constraints evaluated at
5 ms intervals. All cyclic channels have matched Bézier handles at closure.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
from motion import Movement,ENTRY,EXIT,END,tangent,progress
def track(name,prop):return R[name].path_from_id(prop)
ground=track('ground','location')
def find(tag):
    a,=[a for a in bpy.data.actions if a.name.startswith(tag)]
    return a
def index(a):return {(c.data_path,c.array_index):c for c in a.fcurves}

def channel(action,ref,frames,y,slope,cyc=False):
    curve=action.fcurves.new(ref.data_path,index=ref.array_index,action_group=ref.group.name)
    pts=curve.keyframe_points;pts.add(len(y))
    for i,p in enumerate(pts):
        x=frames[i]
        before=(x-frames[i-1] if i else frames[1]-x)/3.
        after=(frames[i+1]-x if i<len(y)-1 else x-frames[i-1])/3.
        p.co=x,y[i];p.interpolation='BEZIER';p.handle_left_type='FREE';p.handle_right_type='FREE'
        p.handle_left=x-before,y[i]-before*slope[i];p.handle_right=x+after,y[i]+after*slope[i]
        if x%4!=1:p.type='BREAKDOWN'
    curve.update()
    if cyc:curve.modifiers.new('CYCLES')

def root_channels(tag):
    act(tag)
    a=find(tag)
    if (ground,0) not in index(a):
        R['ground'].location=(0.,0.,0.)
        R['ground'].keyframe_insert('location',frame=1,group='ground')
    for fc in a.fcurves:
        for p in fc.keyframe_points:p.interpolation='CONSTANT'
        fc.update()
    return a
def add(h,path):
    name='Vault 13' if h else 'T-51b'
    rest='01' if h else '02';side='1' if h else '2'
    seq=Movement(h,path);m=model()
    show(seq.kind)
    C=index(root_channels(rest))
    a=add_action(side+'0 • '+name+' / 8 held',{1+4*i:k for i,k in enumerate(seq.key)})
    for i in range(8):
        a.pose_markers.new(['Pass R','Drive R','R heel','Take weight R','Pass L','Drive L','L heel','Take weight L'][i]).frame=1+i*4
    a.use_frame_range=True;a.frame_start=1;a.frame_end=32
    A=index(root_channels(side+'0'))
    assert set(A)==set(C)
    B=bpy.data.actions.new(side+'1 • '+name+' / 16 curved')
    B.use_fake_user=True
    D=bpy.data.actions.new(side+'2 • '+name+' / passage')
    D.use_fake_user=True
    STEP=seq.step;travel=seq.travel

    # Sample physical target channels on the same grid for every section.
    delta=.25
    t1=round(4*ENTRY/delta)
    t2=round(4*EXIT/delta)
    period=round(32/delta)
    total=round(4*END/delta)
    data={t:[] for t in A}
    prev={}
    for i in range(total+1):
        if i>=t1+period and i<=t2:
            for t in A:data[t].append(data[t][i-period])
            continue
        u=i*delta/4
        c=seq.passage(u)
        ans=m.solve(c)
        assert max(ans[-1].values())<1.e-6
        for name,prop,vs in channels(ans,m,prev):
            for k,v in enumerate(vs):data[track(name,prop),k].append(v)
        for k in range(3):data[ground,k].append(0.)
    def slopes(y,step,repeat=True):
        if repeat:
            return np.array([tangent(y[k]-y[(k-1)%(len(y)-1)],y[(k+1)%(len(y)-1)]-y[k])/step for k in range(len(y))])
        return np.r_[0.,(y[2:]-y[:-2])/(step*2.),0.]
    for t,fc in A.items():
        Y=np.array(data[t],dtype=np.float64)
        assert len(Y)==total+1
        # Copy original floating point values exactly, including the seam.
        anchors=np.array([fc.evaluate(1+4*j) for j in range(8)])
        for i in range(t1,t2+1,16):
            val=anchors[((i-t1)//16)%8];assert abs(val-Y[i])<1e-5,(t,val,Y[i])
            Y[i]=val
        val=C[t].evaluate(1)
        assert max(abs(val-Y[i]) for i in [0,total])<1.e-5,(t,val,Y[0],Y[-1])
        Y[-1]=Y[0]=val
        dense=fc.group.name.startswith(('pelvis','pole.','toe.','IK.'))
        T=np.arange(0,period+1,1 if dense else 16)
        BY=Y[t1+T]
        if dense:
            v=(np.roll(BY[:-1],-1)-np.roll(BY[:-1],1))*.5/delta
            BS=np.r_[v,v[0]]
        else:BS=slopes(BY,4.)
        channel(B,fc,1.+T*delta,BY,BS,True)
        if t[0]==ground:
            DT=np.arange(0,total+1,4)
            DY=np.array([travel(i*delta/4.) for i in DT])*(t[1]==1)
            DS=np.array([STEP/4.*(k*k*(3-2*k)-h*h*(3-2*h)) for k,h in
                         [(min(1.,max(0.,(i*delta/4.-3.)/3.)),min(1.,max(0.,(i*delta/4.-EXIT)/3.))) for i in DT]])*(t[1]==1)
            if t[1]==1:
                DS+=np.array([progress(seq.flow,i*delta/4.,True)/4 if 6<=i*delta/4.<=EXIT else 0. for i in DT])
        else:
            DT=np.arange(total+1)
            if not dense:DT=DT[np.where(np.where((DT<t1)|(DT>t2),DT%4==0,DT%16==0))]
            DY=Y[DT];DS=slopes(DY,delta if dense else 1.,False)
            for j,i in enumerate(DT):
                if t1<=i<=t2:DS[j]=BS[((i-t1)%period)//(1 if dense else 16)]
        channel(D,fc,1.+delta*DT,DY,DS)
    B.use_frame_range=True;B.frame_start=1;B.frame_end=32;B.use_cyclic=True
    for marker in a.pose_markers:B.pose_markers.new(marker.name).frame=marker.frame
    D.use_frame_range=True;D.frame_start=1;D.frame_end=round(1+4*END)
    for f,k in [(1,'Rest'),(25,'First left heel'),(33,'Stride'),(137,'Final right heel'),(154,'Weight returns'),(169,'Rest')]:
        D.pose_markers.new(k).frame=f
    for f in range(41,137,16):
        D.pose_markers.new('Right heel' if (f-41)%32==0 else 'Left heel').frame=f
    return seq.plan()
def resources(path):
    items=read(ROOT/'data/input.json')
    # Keep the supplied bytes independent of the geometry. None of these
    # pictures participates in shading.
    bysha={hashlib.sha256(im.packed_file.data).hexdigest():im for im in bpy.data.images if im.packed_file}
    for num,(key,check) in enumerate(items.items(),1):
        f=PROJECT/key
        im=bysha.get(check['sha256'])
        if im:
            assert im.use_fake_user and im.users==1
            bpy.data.images.remove(im)
        im=bpy.data.images.load(str(f),check_existing=False)
        im.pack()
        im.use_fake_user=True;im.name='Ref %d • '%num+f.name
        im.filepath_raw='//'+f.name
        for packed in im.packed_files:packed.filepath=im.filepath_raw
        im['input']=key;im['digest']=check['sha256']
        assert hashlib.sha256(im.packed_file.data).hexdigest()==check['sha256']
    assert not bpy.utils.blend_paths(absolute=True,packed=False)
    sc.name='Last Draw   /   Rig 06'
    sc.camera.name='Orthographic • 22.5°'
    sc.camera.data.name='Studio • parallel projection'
    rig['Cycle']='80 ms / 40 ms • right heel at 160 ms • left heel at 480 ms'
    rig['Forward']='Local +Y. Spin entire armature on Z. 90° faces east.'
    rig['Source']='Data menu > Text Editor > Driver and load.json'
    text=bpy.data.texts.new('Driver and load.json')
    text.write(Path(path).read_text())
    text=bpy.data.texts.new('START HERE • Rig 06')
    text.write("""LAST DRAW     /     RIG 06
One 27-bone driver with two knee bushings on the same armature.
One clothed man. Choose a collection set in the
Outliner. The render and viewport switches are separate.

   00       Rig and studio. Leave on.
   05       Core from neck to ankles. Normally concealed.
   10–13    Clothed Vault male. Enable all four together.
   20–52    Fitted plates, flexible inserts and mechanical boots.
            Show with the uniform hidden for a clean armored render.
            Enable both sets to inspect the fit. The joints are shared.

Use the Action Editor with the armature selected. The names below start
with two digits. The take is independent of collection visibility.

   01 / 02   Standing at frame 1. Vault / armor.
   10 / 20   Eight held drawings, 1–32. Each lasts 4 frames.
   11 / 21   Same keys with curved breakdowns. Step by 2 frames for
             16 poses. Frame 33 returns to frame 1. 50 fps throughout.
   12 / 22   Full passage from rest to rest on frames 1–169.
             Set the armature Z angle to 90° and use a wide viewport.
             The fixed camera covers the start mark. World travel is
             on the ground bone's local Y channel.

Both takes were solved from the eight rows in Driver and load.json.
The armor uses the same driver plus a load and clearance layer.
Vault travel accelerates through loading and recovers at passing. Each
foot follows this same curve throughout contact. Transfer values are
added to the mean forward travel, with zero at both heel strikes. The
foot controls IK.L and IK.R steer two-bone chains with knee poles.
The bracket bones swing the thigh returns clear about the knee,
resting flush in neutral. They do not steer the limbs themselves.
Upper channels on the loop use sparse editable handles. Dense foot,
pole and pelvis curves follow the physical soles. Rebuild with the
source scripts to restore world contacts after changing the driver.

The source shape recipes are packed as editable JSON in the Text Editor.
Open 13 • tailored chest and back in the Image Editor to see the gold
pattern and stitch masks. All five supplied reference images are packed.
No external bindings, linked libraries, handlers or startup scripts.
""")
    sc.render.fps=50;sc.render.fps_base=1;sc.frame_start=1;sc.frame_end=32
    configure(factor=3);view('SE');act('02');show('suit')
    sc.cycles.samples=32;sc.cycles.use_denoising=True;sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.denoising_prefilter='ACCURATE';sc.view_layers[0].cycles.use_denoising=True
    sc.cycles.use_adaptive_sampling=False
    sc.render.threads=4
    labels()
if __name__=='__main__':
    output,plan,data=sys.argv[sys.argv.index('--')+1:]
    save(plan,{('human' if h else 'suit'):add(h,Path(data)) for h in [True,False]})
    resources(data);store(output)
    print('SAVED',output,sha(output),'paths',bpy.utils.blend_paths(absolute=True,packed=False))
