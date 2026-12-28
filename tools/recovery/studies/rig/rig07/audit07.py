"""Reopen with an empty startup file. Reuse the matrix and mesh reader from 06."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'rig06'))
from verify import *
import motion
out,fixed,src=[Path(p) for p in sys.argv[sys.argv.index('--')+1:]]
out.mkdir(exist_ok=True,parents=True)
motion.DATA=src
Movement.__init__.__defaults__=(src/'walk-fit.json',)
info=describe()
db=bpy.data
assert '--disable-autoexec' in sys.argv and '--factory-startup' in sys.argv
assert not bpy.utils.blend_paths(absolute=True,packed=False) and not db.libraries
assert len(db.armatures)==1 and len(R)==29 and len(db.actions)==4
assert sc.render.fps==50 and sc.render.film_transparent and not sc.render.use_motion_blur
assert sc.camera.data.type=='ORTHO' and not sc.use_nodes and not rig.animation_data.drivers
assert all(a.use_fake_user and len(a.fcurves)==84 for a in db.actions)
assert all(o.parent==rig and len(o.modifiers)==1 and o.modifiers[0].object==rig for o in sc.objects if o.type=='MESH')
info.update(absoluteExternal=[],autoexec=False,blender=bpy.app.version_string,files={i.name:hashlib.sha256(i.packed_file.data).hexdigest() for i in db.images if i.type=='IMAGE'})
assert len(info['files'])==3
for key in ['Male_Default.webp','Male_Default_Walk.webp']:
    assert sha(PROJECT/'references/actors/vault13'/key) in info['files'].values()
for key in ['human-fit.json','walk-fit.json']:
    assert json.loads(db.texts[key].as_string())==read(src/key)
view(0)
info['geometry']=confirm_group(out,fixed,'human',HUMAN)
assert read(out/'bind.json')==read(Path(os.environ['TMPDIR'])/'base/bind.json')
for h,look in [(True,'human')]:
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
        np.save(folder/'held.npy',np.stack([(set_frame(1+4*z),geom())[1] for z in range(8)]))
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
