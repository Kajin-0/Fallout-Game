"""Pack, reopen and pixel-check the 108 transparent base placements."""
import json,shutil,time,sys,hashlib,math,statistics
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from project import HEAD,HERE,ROOT,hashfile
from score import save,read
VECTORS=[[42,-40],[84,0],[42,40],[-42,40],[-84,0],[-42,-40]]
YAW=[150,90,30,-30,-90,-150]
def pack(out,work):
    target=out/'atlases';target.mkdir(exist_ok=True)
    shutil.copy2(work/'character.blend',out/'character.blend')
    shutil.copy2(work/'points.json',target/'points.json')
    for filename in ['dense.json','rig.json','final-seconds.json']:
        shutil.copy2(work/filename,out/'checks'/filename)
    times=read(work/'final-seconds.json');assert len(times)==108
    data=read(work/'points.json');rig=read(work/'rig.json')
    config=read(HERE/'fit.json')
    assert config==read(out/'fit/3/fit.json')
    manifest=dict(version='01',tile=[320,272],atlasSize=[2880,272],pivot=[160,261],bodyReference=202,
        floorProjection=[160,config['camera']['floorY']],deltaUnits='scene pixels per exposure at v9 clock',
        camera=config['camera'],heightPolicy='Uniform h/202 for either look, plus h * .055 as in unit(). Never re-register a pose.',
        action=rig['actions'][0],cycleMs=640,stepMs=320,fps=50,markers=rig['poseMarkers'],
        provenance={'v9':'4b8c287d4999d261ea429065ee00d5b0579c8a21','fitCommit':'919f6c570680b765b122d376155dded408c0a8fe',
         'timing':'dist/field.js advance(dt), dist/motion.js clipFrame(), dist/sound.js play(). No FRM supplied.',
         'order':'references/actors/walk-detail.webp, power-armor.png upper strip. Support intervals interpreted from v9 cues and profile extrema.',
         'pose':'Single cyclic action. Neutral is frame 1. Eight primary keys begin at frame 5, every four Blender frames. Frame 37 closes the loop.',
         'armor':'dist/art/T-51b.webp, v9/Male_T51b_{Walk,hit2}.webp, project castings in rig/*.py. Wearer left is ribbed.',
         'blue':'rig/looks-v9.json vault column 1, front and rear from references/actors/v9/skin-b.jpeg. Original skinned geometry.',
         'eventIDs':'R = stepAlt, L = step. Event occurs at exposure entry. Idle duration is open-ended.'},
        atlas=[],placements=[])
    metrics={'dimensions':{},'bytes':0,'minMargin':999,'count':0,'uniqueTiles':{},'identicalJoints':True}
    phase=time.perf_counter()
    for suit in ['armor','blue']:
        hashes=set()
        for j,d in enumerate(HEAD):
            strip=Image.new('RGBA',(2880,272))
            name=suit+'-'+d+'.webp';dest=target/name
            for i in range(9):
                key=f'{suit}-{d}-{i}'
                im=Image.open(work/'final'/(key+'.png')).convert('RGBA')
                assert im.size==(640,544)
                x0,y0,x1,y1=im.getbbox()
                assert x0>0 and y0>0 and x1<640 and y1<544,key
                im=im.resize((320,272),Image.Resampling.LANCZOS)
                box=im.getbbox();l,t,r,b=box
                margin=min(l,t,320-r,272-b);assert margin>=1,(key,box)
                metrics['minMargin']=min(metrics['minMargin'],margin)
                alpha=np.asarray(im)[:,:,3];ys,xs=np.where(alpha>=128)
                assert len(xs)>2600 and not alpha[0].any() and not alpha[-1].any()
                sha=hashlib.sha256(im.tobytes()).hexdigest();hashes.add(sha)
                strip.paste(im,(320*i,0))
                side='R' if 3<=i<=6 else 'L'
                contact=['heel','flat','flat','toe'][(i-3)%4]
                atlasIndex=dict(outfit=suit,heading=d,yawDeg=YAW[j],pose=i,clip='walk' if i else 'neutral',
                    index=i,sceneFrame=1 if not i else 5+4*(i-1),durationMs=80 if i else None,
                    timeMs=(i-1)*80 if i else None,eventIDs={3:['stepAlt'],7:['step']}.get(i,[]),
                    planted=side if i else 'both',pivotRole=contact if i else 'flat',
                    stepFraction=.25 if i else 0,rootDelta=[v/4 if i else 0 for v in VECTORS[j]],
                    image=name,rect=[320*i,0,320,272],pivot=[160,261],alphaBounds=list(box),
                    heightAtHalfAlpha=int(ys.max()-ys.min()+1),seconds=round(times[key],5),
                    soles=data[suit][d][i]['soles'])
                manifest['placements'].append(atlasIndex)
                metrics['count']+=1
                if i==0:metrics['dimensions'][key]=atlasIndex['heightAtHalfAlpha']
                assert data['armor'][d][i]['joints']==data['blue'][d][i]['joints']
            strip.save(dest,'WEBP',lossless=True,exact=True,method=5)
            restored=Image.open(dest).convert('RGBA')
            assert restored.size==strip.size
            a,b=np.asarray(strip),np.asarray(restored)
            assert np.array_equal(a[:,:,3],b[:,:,3]) and np.array_equal(a[a[:,:,3]>0],b[b[:,:,3]>0])
            metrics['bytes']+=dest.stat().st_size
            manifest['atlas'].append({'file':name,'sha256':hashfile(dest),'bytes':dest.stat().st_size,'look':suit,'heading':d})
        metrics['uniqueTiles'][suit]=len(hashes);assert len(hashes)==54
    assert metrics['count']==len(manifest['placements'])==108
    metrics.update(atlasCount=len(manifest['atlas']),decodedEstimateRGBA=108*320*272*4,
        perHeadingPerLookEstimateRGBA=9*320*272*4,packAndCheckSeconds=time.perf_counter()-phase,
        meanRenderSeconds=statistics.mean(times.values()),totalRenderSeconds=sum(times.values()),
        medianRenderSeconds=statistics.median(times.values()),rangeRenderSeconds=[min(times.values()),max(times.values())])
    save(target/'manifest.json',manifest);save(out/'checks'/'packing.json',metrics);print(metrics)
def proof(out,work):
    src=read(work/'proof.json');dest=out/'evidence'
    assert src['sourceSha256']==hashfile(out/'character.blend')
    im=Image.new('RGB',(1048,712),'#171e1b');d=ImageDraw.Draw(im)
    def text(x,y,msg,size=19,color='#e5eddd'):d.text((x,y),msg,font_size=size,fill=color)
    text(22,16,'ONE ACTION    /    RIGHT ARM    /    FRAME 13',24)
    text(22,52,'Same scene, same key. Both meshes move and return.',18,'#a9cfab')
    for j,suit in enumerate(['armor','blue']):
        rows=[]
        for i,name in enumerate(['before','edit','restored']):
            file=work/'proof'/(name+'-'+suit+'.png')
            p=Image.open(file).convert('RGBA');rows.append(np.asarray(p))
            x=18+i*343;y=93+j*300
            txt=['Original','+32 degrees','Reverted'][i]
            text(x+12,y,('T-51b' if not j else 'Blue 13')+'    /    '+txt)
            d.rectangle((x,y+31,x+322,y+285),fill='#323637')
            im.paste(p,(x,y+22),p)
            u,v=src['cases'][name][suit]['wrist'];u+=x;v+=y+22
            d.ellipse((u-5,v-5,u+5,v+5),fill='#8be9f4',outline='#132c30',width=2)
        changed=int(np.count_nonzero((rows[0]!=rows[1]).any(axis=2)))
        restored=int(np.count_nonzero((rows[0]!=rows[2]).any(axis=2)))
        assert changed>150 and restored==0,(suit,changed,restored)
        src['collections'][suit].update(changedPixels=changed,revertedPixelDifference=restored,
            wristShiftPx=math.dist(src['cases']['before'][suit]['wrist'],src['cases']['edit'][suit]['wrist']),
            meshShiftPx=math.dist(src['cases']['before'][suit]['meshCenter'],src['cases']['edit'][suit]['meshCenter']))
    im.save(dest/'shared-key.png');save(out/'checks'/'propagation.json',src)
    print(src['collections'])
if __name__=='__main__':
    out,work=map(Path,sys.argv[1:3]);pack(out,work);proof(out,work)
