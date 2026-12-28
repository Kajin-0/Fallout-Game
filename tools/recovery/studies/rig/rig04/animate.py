"""Derive the continuous rig from the finished, exposed A action.

Upper body stays editable at the eight keyed instants. The foot target,
pole and pelvis curves also store analytic contact constraints evaluated at
5 ms intervals. All cyclic channels have matched Bézier handles at closure.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
from motion import Movement,STEP,ENTRY,EXIT,END,tangent,travel
from expose import keydata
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
    return curve

def restore():
    # Explicit zeros omit any dependency on the last viewed action when
    # switching from a travel or clearance channel to the standing pose.
    for tag in ['A','C']:
        act(tag)
        a=find(tag)
        for n in ['ground','plate.L','plate.R']:
            if (track(n,'location'),0) in index(a):continue
            R[n].location=(0,0,0)
            R[n].keyframe_insert('location',frame=1,group=n)
        for fc in a.fcurves:
            for p in fc.keyframe_points:p.interpolation='CONSTANT'
            fc.update()
    assert set(index(find('A')))==set(index(find('C')))

def animate():
    seq=Movement();m=model();A=index(find('A'));C=index(find('C'))
    B=bpy.data.actions.new('B • Walk / 16 poses at 40 ms')
    B.use_fake_user=True
    D=bpy.data.actions.new('D • Travel / start through settle')
    D.use_fake_user=True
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
        else:
            DT=np.arange(total+1)
            if not dense:DT=DT[np.where(np.where((DT<t1)|(DT>t2),DT%4==0,DT%16==0))]
            DY=Y[DT];DS=slopes(DY,delta if dense else 1.,False)
            for j,i in enumerate(DT):
                if t1<=i<=t2:DS[j]=BS[((i-t1)%period)//(1 if dense else 16)]
        channel(D,fc,1.+delta*DT,DY,DS)
    B.use_frame_range=True;B.frame_start=1;B.frame_end=32;B.use_cyclic=True
    for marker in find('A').pose_markers:B.pose_markers.new(marker.name).frame=marker.frame
    D.use_frame_range=True;D.frame_start=1;D.frame_end=round(1+4*END)
    for f,k in [(1,'Rest'),(25,'First left heel'),(33,'Stride'),(137,'Final right heel'),(154,'Weight returns'),(169,'Rest')]:
        D.pose_markers.new(k).frame=f
    for f in range(41,137,16):
        D.pose_markers.new('Right heel' if (f-41)%32==0 else 'Left heel').frame=f
    return seq.plan()
def resources():
    for path,title in [(PROJECT/'references/actors/walk-detail.webp','01 • Walk / original strip'),
                       (ROOT.parent/'rig03/input/Male_t51b_walk_trans.png','02 • Walk / supplied detail')]:
        im=bpy.data.images.load(str(path));im.name=title;im.use_fake_user=True
        im.pack();im.filepath='//'+path.name
    assert not bpy.utils.blend_paths(absolute=True,packed=False)
    sc.name='Last Draw   /   Rig 04'
    sc.camera.name='Orthographic • 22.5°'
    sc.camera.data.name='Studio • parallel projection'
    rig['Project timing']='80 ms / 40 ms • right 160 ms • left 480 ms • stride 640 ms'
    rig['Facing']='Local +Y • rotate the armature object about Z. Positive 90° faces east.'
    rig['Mark']='Walking tile 320 × 272 • floor 160,245 • game pivot 160,261'
    text=bpy.data.texts.new('READ ME • T-51b')
    text.write("""LAST DRAW   /   RIG 04
The 27-bone study skeleton was recalibrated for this armor. One armature
carries the shells and the blended bellows. Select it in the Outliner.
Use the Dope Sheet in Action Editor mode. Alt-Z toggles X-ray, Shift-Alt-Z
toggles overlays on the default keymap. Change the scene frame range for D.

A   1–32    Eight poses, stepped, 80 ms. R heel at 9, L heel at 25.
B   1–32    Same eight keys with constrained curves, repeated at frame 33.
             Use odd frames for the sixteen 40 ms exposures. The scene
             has a 50 fps timebase. A full stride takes 0.64 seconds.
C   1       Relaxed stance. Opens in three-quarter view.
D   1–169   Start and settle with real travel on ground.location Y.
             Use a wide viewport and rotate the rig object to Z = 90°.
             The fixed portrait camera only covers the starting mark.
             Mute the Y track, set it to zero to inspect in place.

IK.R and IK.L are planted foot controls, pole.R and pole.L steer knees.
The toes flex independently. Plates have separate swing and lateral travel.
The upper body keys on B are sparse. Blue breakdowns on the lower chain
hold the IK and roll paths. Recreate them with animate.py after edits.
Materials use bind-space attributes. No image sheet is mapped to the body.
All three supplied study images can be opened from the Image Editor.
The render is transparent. The movie's separate floor pass is in studio_floor.py.
""")
    sc.render.fps=50;sc.render.fps_base=1;sc.frame_start=1;sc.frame_end=32
    configure(factor=4);view('SE');act('C')
    sc.cycles.samples=48;sc.cycles.use_denoising=True;sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.denoising_prefilter='ACCURATE';sc.view_layers[0].cycles.use_denoising=True
    sc.cycles.use_adaptive_sampling=False
    sc.render.threads=4
    labels()
if __name__=='__main__':
    output,plan=sys.argv[sys.argv.index('--')+1:]
    restore();save(plan,animate());resources();store(output)
    print('SAVED',output,sha(output),'paths',bpy.utils.blend_paths(absolute=True,packed=False))
