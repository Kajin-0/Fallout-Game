"""Build the body-only handoff. Keep the unchanged Cycles PNG files and the
full physical coordinate system, including empty border and angle marks."""
from pixels import *
from pathlib import Path
import shutil
from motion import ENTRY,EXIT,END
def index(work,target,test=False):
    audit={};registry={}
    B=np.load(work/'verify/B.npz');D=np.load(work/'verify/D.npz')
    turn=read(work/'turn/index.json')
    stamp=read(SIDECAR/'reopened.json');seq=read(work/'travel.json')
    stamps={'A':read(work/'frames/keys.json'),'B':read(work/'frames/middle.json') if not test else None,
       'D':read(work/'passage/travel.json') if not test else None,'C':turn['source']}
    assert stamps['A']['scene']==stamp['frozenNeutrals']['heldKeys']
    assert stamps['C']==stamp['frozenNeutrals']['stance']
    if not test:
        assert stamp['source']==sha(R/'review/T51b_Rig04.blend')
        assert all(stamps[n]['scene']==stamp['source'] for n in ('B','D'))
        assert all(stamps[n]['seed']==7 and stamps[n]['spp']==32 and stamps[n]['factor']==4 for n in ('A','B','D'))
    raster=Raster(work)
    def add(f,src,action,d,m,delta,size,ppm,origin,extra,frame=1,time=0):
        im=Image.open(src)
        assert im.mode=='RGBA' and im.size==tuple(size)
        pixels=raster.plate(im,m,cfg['yaw'][d],ppm,origin)
        assert pixels['coverage']>.984,(f,pixels)
        assert delta<1.e-5,(f,delta)
        audit[f]=dict(**pixels,maxMatrixDifference=delta)
        registry[f]=dict(action=action,frame=int(frame),direction=d,tMs=int(time),sha256=sha(src),**extra)
        if not test:
            out=target/f
            out.parent.mkdir(exist_ok=True,parents=True)
            shutil.copyfile(src,out)
            assert sha(out)==registry[f]['sha256']
    def step(sample,d,path,take,f,preview=None):
        fp=path/d/('%02d.png'%sample)
        side=read(fp.with_suffix('.json'));geometry=np.asarray(side['geometry'])
        i=sample*16
        expected=(B if take!='D' else D)['M'][i]
        assert side['mode']==dict(A='keys',B='middle',D='travel')[take] or test
        assert side['direction']==d and side['frame']==1+sample*2 and side['exposure']==sample
        assert side['sha256']==sha(fp)
        factor=1 if preview else 4
        mark=cfg['walk']['marks'][d]
        pivot=(np.asarray([160,245])+mark)*factor
        offset=np.array(side['object'])[:3,3]
        assert np.linalg.norm(offset-[-mark[0]/104,mark[1]/(104*math.sin(math.radians(22.5))),0])<1e-5
        assert np.max(abs(np.array(side['object'])[:3,:3]-rz(cfg['yaw'][d])))<1.e-5
        add(f,fp,take,d,geometry,float(abs(geometry-expected).max()),(320*factor,272*factor),104*factor,pivot,
            dict(index=sample,projectedPx={n:np.round(x,3).tolist() for n,x in side['projected'].items()}),1+sample*2,40*sample)
    for d in BEARINGS:
        for i in range(16):
            q='A' if i%2==0 else 'B'
            step(i,d,work/('reopened' if test else 'frames'),q,d+'/%02d.png'%i,test)
        add('C/'+d+'.png',work/'fixed/hi'/(d+'.png'),'C',d,raster.rest,stamp['stanceMatrixVsTurn'],(960,1104),480,[480,978],{})
        print('PLATES',d,len(registry),flush=True)
    for d in ('SE','NW'):
        add('detail/'+d+'.png',work/'hero'/(d+'.png'),'C',d,raster.rest,stamp['stanceMatrixVsTurn'],(1920,2208),960,[960,1956],{})
    passage=[]
    for i in range(85):
        if i in seq['draws']:
            f='D/E/%02d.png'%i
            step(i,'E',work/('preD' if test else 'passage'),'D',f,test)
        else:f='E/%02d.png'%seq['reuse'][str(i)]
        assert f in registry
        passage.append(dict(tMs=i*40,frame=1+i*2,file=f,rootY=float(D['root'][i*16,1])))
    assert len(registry)==136
    summary=dict(count=len(audit),minMarginPx=min(q['transparentMargin'] for q in audit.values()),
       maxDetachedAreaPx=max([0]+[a for q in audit.values() for a in q['islands']]),itemsWithIslands=[f for f,q in audit.items() if q['islands']],
       centerSampleVsAlpha=stats([q['coverage'] for q in audit.values()]),maxPoseDifference=max(q['maxMatrixDifference'] for q in audit.values()))
    print('CHECK',summary)
    if test:return
    save(SIDECAR/'plates.json',dict(summary=summary,frames=audit,recipes=stamps,
         method='Compare projected bind vertices transformed by the recorded pose to alpha >= 128. Eight-connected component counts in pixels. Verify vertex and face hashes and common C stance independently on reopen. Bounds include any nonzero alpha.'))
    def ordered(step):
        return {d:[dict(file=d+'/%02d.png'%i,index=i,tMs=i*40,holdMs=40*step,heel='R' if i==4 else 'L' if i==12 else None)
                   for i in range(0,16,step)] for d in BEARINGS}
    spec=dict(scene=stamp['source'],format='Transparent RGBA PNG • straight alpha • no floor or shadow. Pixel coordinates from top left, before composition.',
       directions=BEARINGS,yawDegrees=cfg['yaw'],tiltDegrees=22.5,
       cycle=dict(size=[1280,1088],scaledBy=4,ppm=416,floorPx=[640,980],pivotPx=[640,1044],native=cfg['walk'],
          marksAt4x={d:[4*x for x in q] for d,q in cfg['walk']['marks'].items()},
          sourceIndices='Even-numbered images are the original eight keys in A. B reuses the exact keys and adds the intervening odd indices. Index 15 connects key 8 to key 1.',
          msPerStride=640,msPerHex=320,footfallsMs={'R':160,'L':480},fps=50,A=ordered(2),B=ordered(1)),
       C=dict(size=[960,1104],ppm=480,floorPx=[480,978],headings=['C/'+d+'.png' for d in BEARINGS]),
       detail=dict(size=[1920,2208],ppm=960,floorPx=[960,1956],frames=['detail/SE.png','detail/NW.png']),
       D=dict(size=[1280,1088],ppm=416,pivotPx=[640,1044],heading='E',frames=passage,
            description='At 50 fps advance Y at every tick. Select a fresh mesh exposure every other tick. In profile, screen X increases by Y × ppm. Includes frame 169, identical to the starting rest pose. Repeated walking frames use the verified B exposures.',
            rootYEvery20ms=D['root'][::8,1].tolist()),
       files=registry)
    save(target/'manifest.json',spec)
    save(target/'bind.json',read(work/'verify/bind.json'))
    np.savez_compressed(target/'matrices.npz',names=list(read(work/'verify/bind.json')['rest']),C=raster.rest,
        B=B['M'][::16],D=D['M'][::16],root=D['root'][::8])
if __name__=='__main__':
    index(Path(sys.argv[1]),R/'review/plates','--preview' in sys.argv)
