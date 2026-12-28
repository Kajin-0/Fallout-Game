"""Pivot, cadence, alpha and escape checks. Paths relative to review/."""
from stage07 import *
import hashlib
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run():
 q=dict(clockHz=50,intervalMs=80,ticksPerDrawing=4,loopMs=640,loopTicks=32,bearings=dirs,
     sourceClock='Assumed project timing. Supplied still sheet carries no original clock.',
     projection=dict(elevationDegrees=22.5,yawDegrees=config['yaw'],standingPxPerUnit=170,walkPxPerUnit=179),
     canvas=[320,368],floor=[160,326],coordinates='Top left origin in pixels, right and down positive. Pivot is the ground origin.',
     encoding='Unassociated RGBA8, no ground or shadow. Shadow masks in shadows/ are separate.',frames=[])
 for folder,names in [('standing',dirs),('walk',keys)]:
    for k in names:
        path=C/'frames'/folder/(k+'.png')
        img=Image.open(path);img.load();assert img.mode=='RGBA' and img.size==(320,368)
        a=np.asarray(img.getchannel(3));p=int(((a>0)&(a<255)).sum());assert p>100 and a.max()==255
        l,t,r,h=img.getbbox();assert min(l,t,320-r,368-h)>0
        labels,n=nd.label(a>=128,structure=np.ones((3,3)))
        areas=sorted(np.bincount(labels.ravel())[1:].tolist(),reverse=True)
        f=dict(id=k,path=str(path.relative_to(C)),sha256=digest(path),type=folder,bounds=[l,t,r,h],
           partialAlpha=p,islandsAfterLargest=areas[1:])
        if folder=='walk':
            i=int(k[-1])-1
            f.update(drawing=i+1,startMs=80*i,firstBlenderFrame=4*i+1,lastBlenderFrame=4*i+4,next=k[:-1]+str((i+1)%8+1))
        q['frames'].append(f)
 assert len(q['frames'])==54
 print('Soft alpha',min(r['partialAlpha'] for r in q['frames']),'islands',[(r['id'],r['islandsAfterLargest']) for r in q['frames'] if r['islandsAfterLargest']])
 save(C/'manifest.json',q)
if __name__=='__main__':run()
