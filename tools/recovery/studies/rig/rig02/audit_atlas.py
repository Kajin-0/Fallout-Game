"""Validate the final strips and compare against the reopened, posed 3D mesh.

Test a reproducible stratified sample of actual silhouettes, once per strip
including every legal inc/out direction, support, size variant and look.
This audit is separate from render-time checks of every frame and matrix.
"""
import sys
from common import *
import numpy as np
from PIL import Image
from library import orders
from pack import get
from screen import mesh
from collections import Counter

def trace(dest,work,final):
    path=dest/'atlases';m=read(path/'manifest.json')
    assert sha(HERE/'config.json')==m['rigSha256']
    looks=m['looks'];expected={r['key']:r for batch in orders().values() for r in batch}
    if final:
        assert sorted(s+'/'+k for s in looks for k in expected)==sorted(m['strips'])
        assert len(m['base'])==len(set(tuple(z) for z in m['base']))==396
        assert m['summary']['placements']==24108 and m['summary']['strips']==1116
    assert m['tile']==[320,320] and m['referenceTile']==[320,272] and m['guard']==2
    plans={};peaks={};lows={};counts=Counter()
    def flush(table,name,value,pick,less):
        if name not in table or (value<table[name]['value'] if less else value>table[name]['value']):
            table[name]=dict(value=value,at=pick)
    def minval(name,value,pick):flush(lows,name,value,pick,True)
    def peak(name,value,pick):flush(peaks,name,value,pick,False)
    n=0
    for k in sorted(expected):
        clips=[]
        if 'armor/'+k not in m['strips']:continue
        for s in looks:
            name=s+'/'+k;d=m['strips'][name];c=expected[k]
            file=path/d['file']
            assert c==d['clip'] and d['sha256']==sha(file)
            block=read(file.with_suffix('.json'));assert block['info']==d
            frames=block['frames'];clips.append(frames)
            assert [e['time'] for e in frames]==d['ms']==c.get('times',[0] if k[0]=='i' else list(range(0,320,c['dt'])))
            assert d['alphaMaxError']==0 and len(frames)==len(d['psnrMae'])==len(d['boxes'])
            cols=d['cols'];w=d['width'];h=d['height']
            with Image.open(file) as pic:
                assert pic.mode=='RGBA' and list(pic.size)==d['atlas']==[cols*w,math.ceil(len(frames)/cols)*h]
                alpha=np.array(pic.getchannel('A'))
            counts[c['mode']]+=len(frames)
            for j,(row,box,q) in enumerate(zip(frames,d['boxes'],d['psnrMae'])):
                t=row['time'];p=name+'@'+str(t)
                x,y,a,b=box;u=j%cols*w;v=j//cols*h
                tile=alpha[v:v+h,u:u+w]
                assert a<=w and b<=h and min(a,b)>8
                assert not (tile[:2].any() or tile[:,0:2].any() or tile[b-2:].any() or tile[:,a-2:].any()),p
                assert tile.max()==255
                minval('filmMarginPx',min(x+2,y+2,322-x-a,322-y-b),p)
                minval('psnrDB',q[0],p);peak('rgbMae',q[1],p)
                peak('projectionPx',row['maxResidual'],p)
                peak('reachM',row['reachError'],p)
                peak('lengthChangeM',row['maxLengthDelta'],p)
                peak('kneeFlexDeg',max(row['kneeFlex']),p)
                minval('kneeFlexDeg',min(row['kneeFlex']),p)
                minval('hipHeightM',row['hipShiftM'][2],p)
                minval('footHeightM',min(min(v['zMeters']) for v in row['markers']['soles'].values()),p)
                if k[0]=='w' and d['clip']['inc']==d['clip']['out'] and d['clip']['height']==148 and t%80==0 and s=='armor':
                    extra=tile[max(0,272-y):b,:a]
                    amt=int((extra>=128).sum())
                    if amt:counts['lockedDrawingsBeyondReference']+=1
                    counts['lockedOpaquePixelsBeyondReference']+=amt
                    peak('lockedBeyondReferencePx',amt,p)
                n+=1
            # The time selection is deliberately independent of projected error.
            digest=hashlib.sha256(('161207/'+k).encode()).digest()
            times=d['ms'][1:] or d['ms'];t=times[int.from_bytes(digest[:2],'little')%len(times)]
            plans[s+'_'+k]=dict(clip=c,suit=s,t=t)
        a,b=clips
        for l,r in zip(a,b):
            assert all(l[key]==r[key] for key in ['time','sourceFrame','yaw','hipShiftM','footYaw'])
            peak('pairedJointPx',max(math.dist(v,r['markers']['joints'][j]) for j,v in l['markers']['joints'].items()),k+'@'+str(l['time']))
    assert peaks['pairedJointPx']['value']<.001 and peaks['projectionPx']['value']<.02,peaks
    assert lows['filmMarginPx']['value']>0
    assert n==m['summary']['placements']
    print('Coverage',n,'drawings,',len(plans),'checks',counts,flush=True)
    print('Highs',peaks,'lows',lows,flush=True)
    save(work/'plates.json',plans)
    return dict(checked=n,types=dict(counts),min=lows,max=peaks,source=sha(dest/'character.blend'),
       config=sha(HERE/'config.json'),manifest=sha(path/'manifest.json'),base=len(m['base']),pairs=n//2,stripCount=len(plans),
       method='Each atlas hash, time, source frame, paired joint location, alpha padding and projection was checked. For each strip take one frame by SHA256 of 161207/key modulo nonzero times, or zero for idle. Project all triangles from the reopened .blend at 2x resolution with a CPU depth buffer. At least 2 of 4 samples must be covered. Compare to the same time decoded from WebP at alpha >= 128. No image realignment or marker-based correction.')
def check(dest,work,final):
    work.mkdir(parents=True,exist_ok=True)
    fingerprint=sha(dest/'character.blend')+sha(HERE/'config.json')+sha(HERE/'depth.cpp')+sha(HERE/'visibility.py')
    flag=work/'source'
    if flag.exists():assert flag.read_text()==fingerprint,'Use a fresh mask cache'
    flag.write_text(fingerprint)
    stats=trace(dest,work,final)
    mesh(dest,work,True)
    records=[]
    for key,obj in read(work/'plates.json').items():
        truth=np.load(work/'masks'/(key+'.npz'))['mask']>=2
        suit=obj['suit'];k=obj['clip']['key'];t=obj['t']
        im,_=get(dest,suit,k,t);test=np.asarray(im.getchannel('A'))>=128
        same=int((test&truth).sum());total=int((test|truth).sum())
        records.append(dict(strip=suit+'/'+k,time=t,iou=same/total,intersection=same,union=total))
    records.sort(key=lambda x:x['iou'])
    scores=[r['iou'] for r in records]
    stats['silhouette']=dict(min=records[0],mean=float(np.mean(scores)),p05=float(np.percentile(scores,5)),median=float(np.median(scores)),tested=len(scores))
    print(stats['silhouette'])
    save(work/'overlap.json',records)
    assert stats['silhouette']['min']['iou']>.95,records[:4]
    save(work/'audit.json',stats)
    if final:
        save(dest/'checks/geometry.json',stats)
        save(dest/'checks/strip-silhouettes.json',records)
if __name__=='__main__':check(Path(sys.argv[1]),Path(sys.argv[2]),'--partial' not in sys.argv)
