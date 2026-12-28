"""Lossless registered atlases from the reopened scene and restoration proof."""
from base03 import *
import shutil
from pilot import board
def rendercheck(work,out):
    report=read(work/'reopen.json');assert report['fileHash']==sha(out/'character.blend')
    collisions=read(work/'collision.json')
    report['triangleContacts']=collisions
    report['pixels']={}
    g=Image.new('RGB',(1060,624),'#1c2627')
    label(g,20,10,'SE 03    /    One right arm control     ·     29° at frame 9',22)
    label(g,20,48,'Saved     /     keyed edit     /     restored      ·      same 27 bones',17,'#abcac0')
    directory(out/'evidence/control')
    for j,s in enumerate(['rig','blue']):
        y=88+j*259;items=[]
        for i,tag in enumerate(['saved','edit','restore']):
            p=work/'control'/(tag+'-'+s+'.png')
            shutil.copyfile(p,out/'evidence/control'/p.name)
            im=Image.open(p);items.append(np.asarray(im))
            paste(g,im.crop((36,30,284,272)),6+i*260,y+16)
            label(g,18+i*260,y,tag.capitalize(),16)
        a,b,c=items;diff=np.any(a!=b,2)
        report['pixels'][s]=dict(changed=int(diff.sum()),restoredDiff=int(np.any(a!=c,2).sum()))
        assert diff.sum()>500 and np.array_equal(a,c)
        label(g,798,y,'Changed pixels',16)
        delta=Image.new('RGBA',(320,272),'#eeb964');delta.putalpha(Image.fromarray(diff))
        paste(g,delta.crop((36,30,284,272)),786,y+16)
    g.save(out/'evidence/shared-control.png')
    save(out/'checks/reopen.json',report)
def run(work,out):
    rendercheck(work/'audit',out)
    info=dict(cameraPPM=104,pitchDeg=22.5,yawDeg=[150,90,30,-30,-90,-150],
       groundOffsets=read(HERE/'view_offsets.json'),timebase=50,holds=[1+4*i for i in range(8)],
       fileHash=sha(out/'character.blend'),bodyScalePx=202,pivot=[160,261],floor=[160,245],cell=[320,272],
       rows=HEAD,columns=list(range(1,9)),sheets={})
    crops=directory(out/'ai-pilot/cycles')
    for s,folder,sub in [('rig','master','rig'),('blue','master','blue'),('rigBare','bare','rig')]:
        p=work/folder
        data=read(p/'baked.json');assert data['scene']==info['fileHash']
        frames={k:Image.open(p/sub/(k+'.png')).convert('RGBA') for k in keys}
        assert len(set(im.tobytes() for im in frames.values()))==48
        bounds={k:im.getbbox() for k,im in frames.items()}
        margin=min(min(a,b,320-c,272-d) for a,b,c,d in bounds.values())
        assert margin>=2,margin
        meta=save_atlas(out,s,frames);meta.update(minGutter=margin,bounds=bounds,
            landmarks={k:data['frames'][sub+'/'+k] for k in keys})
        info['sheets'][s]=meta
        print(s,margin,meta['bytes'],flush=True)
        if sub==s:
            atlas=Image.open(out/'atlases'/(s+'.png'))
            for n,d in enumerate(HEAD):
                atlas.crop((0,n*272,2560,n*272+272)).save(crops/(s+'-'+d+'.png'))
    save(out/'atlases/snapshots.json',info)
    board(work/'master',out,'shared-fit',['SE3','E3','W3','E7','W7','NE7','NE1','SE2','SE4','NW8'])
if __name__=='__main__':run(*map(Path,sys.argv[1:3]))
