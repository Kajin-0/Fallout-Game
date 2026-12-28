"""Evidence only. Never writes a sprite to the game."""
from base03 import *
from score03 import compare,summarize
from import_pose import measure
import shutil
def run(out):
    kit=out/'ai-pilot';copy=kit/'import_pose.py'
    shutil.copyfile(HERE/'import_pose.py',copy)
    pairs=read(kit/'pairs.json')
    for k,row in pairs.items():
        p=kit/k
        assert all(sha(p/name)==sig for name,sig in row['hashes'].items())
        assert np.array_equal(Image.open(p/'alpha.png'),Image.open(p/'beauty.png').getchannel(3))
        ids=np.asarray(Image.open(p/'parts.png'))
        depth=np.asarray(Image.open(p/'depth.png'));normal=np.asarray(Image.open(p/'normals.png'))
        visible=read(p/'visible.json')['visible']
        assert np.array_equal(depth>0,normal[...,3]>0)
        assert np.array_equal(depth>0,np.any(ids!=0,axis=-1))
        for v in visible.values():
            x,y=map(int,v['surface'])
            assert bytes(ids[y,x]).hex()==read(kit/'palette.json')[v['part']]
    report=kit/'review/verdict.json'
    if not report.exists():measure(kit,'E3',kit/'candidate/E3.png',kit/'review')
    v=read(report)
    assert v['sha256']==sha(kit/'candidate/E3.png')=='ef5ffe9c2c0bffddd03977a8fb2da870ce469cd64d73eec42d6bfbd488ea9034'
    assert v['target']==sha(kit/'E3/beauty.png')
    generated=Image.open(kit/'review/unadjusted-preview.png')
    src,tgt=ref('E3')
    mat=Image.open(out/'atlases/source.png')
    previous=tile(Image.open(out/'atlases/rig.png'),'E',1)
    nxt=tile(Image.open(out/'atlases/rig.png'),'E',3)
    rig=tile(Image.open(out/'atlases/rig.png'),'E',2)
    # Surface readings from the native returned image at its actual 1360 x
    # 1156. The single isotropic ratio follows from the whole returned canvas.
    marks={'crown':[690,262],'elbowR':[550,589],'wristR':[534,720],'kneeR':[790,856],
           'kneeL':[570,815],'heelR':[826,1080],'toeR':[963,1052],'toeL':[514,1021]}
    readings={n:[x/4.25,y/4.25] for n,(x,y) in marks.items()}
    err=compare(tgt,readings)
    m=mask(generated)
    native=Image.open(kit/'candidate/E3.png')
    a=np.asarray(native)[...,3];lbl,n=nd.label(a>0,ST);bins=np.bincount(lbl.ravel())[1:]
    result=dict(**v,locked=iou(m,mask(src)),secondary=iou(m,mask(tile(mat,'E',2))),rigGameMask=iou(m,mask(rig)),
      visible=readings,errors=err,landmarks=summarize(err.values()),nonzeroIslands=int(n)-1,
      detachedArea=int(bins.sum()-bins.max()),newLight=np.array(generated.convert('L'))[m].mean(),
      neighborLight={n:np.array(im.convert('L'))[mask(im)].mean() for n,im in [('E2',previous),('E3',rig),('E4',nxt)]})
    save(out/'checks/edit-test.json',result)
    print(result['locked'],result['landmarks']['mean'],result['nonzeroIslands'],result['newLight'],result['neighborLight'])
    g=Image.new('RGB',(1240,965),'#151d20')
    label(g,26,23,'E 03    /    Native material test     ·     rejected',29)
    label(g,26,68,'Whole canvases at equal pixel pitch. Amber is missing from the edit. Cyan was added.',20,'#bac9c3')
    for j,(name,im) in enumerate([('Original',src),('Supplied',tile(Image.open(out/'atlases/played.png'),'E',2)),
                                  ('Snapshot',rig),('Returned',generated),('Outline',locked.blend(rig,generated))]):
        x=22+j*241;label(g,x,124,name,20)
        paste(g,im.crop((75,40,245,266)).resize((230,306),Image.Resampling.NEAREST),x,160)
    for j,(tag,mid) in enumerate([('Baked',rig),('Test',generated)]):
        y=508+j*215
        for i,(name,im) in enumerate([('E2',previous),('E3',mid),('E4',nxt)]):
            x=80+i*404
            patch=Image.open(ROOT/'dist/art/station.png').convert('RGBA').crop((295+i*21,370,647+i*21,584))
            im=im.resize((round(320*148/202),round(272*148/202)),Image.Resampling.LANCZOS)
            paste(patch,im,round(176-160*148/202),round(191+148*.055-261*148/202))
            paste(g,patch,x,y)
            label(g,x+10,y+6,name+'   '+(tag if i==1 else 'Baked'),17)
    g.save(kit/'review/neighbors.jpg',quality=96,subsampling=0)
if __name__=='__main__':run(Path(sys.argv[1]))
