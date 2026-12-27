"""Ground-only plates for the two independently registered animals.

104-17 is a single side-lying endpoint in six directions. 120-12 has
five separate pool exposures. 120-23 is the rat's existing final plate.
Neither body passes through this renderer.
"""
import sys,argparse
from pathlib import Path
import numpy as np

from action_bake import pack
from tracks import file_hash,digest,encode
from native_body import TILT,PPM
from quadruped import stain
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'city'))
from camera_city import Camera

# Size of the early patch at the forequarters, growth under the hip,
# extent on the far edge. The fifth pose uses the unmodified native pool.
PHASES=[(.39,.13,.2),(.59,.32,.47),(.78,.56,.75),(.951,.803,.937)]


def rat(phase):
    front,rear,far=phase
    n=96
    y=.285*(1-rear)
    points=[(0,y,.011)]
    tris=[];colors=[]
    for i in range(n):
        a=2*np.pi*i/n
        x,z=np.cos(a),np.sin(a)
        # Start under the muzzle and spread back along the trunk.
        r=1+.09*np.sin(7*a)+.057*np.cos(13*a)+.04*np.sin(21*a)
        width=front if x<0 else far
        dy=.603*(front if z>=0 else rear)-np.sign(z)*y*front
        for s,h in ((.83,.01),(1.,0.)):
            points.append((.42*r*s*x*width,y+dy*r*s*z,h))
        u,v=1+2*i,1+2*((i+1)%n)
        tris.extend([[0,u,v],[u,u+1,v],[v,u+1,v+1]])
        colors.extend([[67,5,4,17],[72,6,4,21],[66,5,5,19]])
    return np.array(points,'f'),np.array(tris,'i'),np.array(colors,'uint8')


def plates(actor,folder,root):
    cam=Camera.__new__(Camera)
    cam.name=actor
    cam.ppm=PPM[actor]
    cam.f=np.empty((0,3),'i')
    cam.uv=np.empty((0,3,2),'f')
    cam.tex=np.zeros((1,1,4),'uint8')
    cam.n=1056
    cam.space=np.empty((6,cam.n,cam.n,4),'uint8')
    dog=actor=='Dog'
    models=[stain('Dog','PoolBack',0)] if dog else [rat(m) for m in PHASES]
    frames=[];images=[];controls=[]
    for model in models:
        row=[]
        views=cam.render(np.empty((0,3),'f'),TILT,model)
        for (im,x,y),_ in views:
            layer=dict(ppm=cam.ppm,origin=[x,y])
            row.append(layer)
            images.append((layer,im))
        assert len(row)==6
        frames.append(row)
        controls.append(digest([p.tolist() for p in model]))
    stem=actor.lower()
    guard={k:file_hash(root/k) for k in ['engine/'+stem+'-data.js','art/'+stem+'.webp']}
    source='104-17' if dog else '120-12'
    revision=digest([actor,guard,controls,source,cam.ppm,TILT])
    output=folder/actor
    output.mkdir(parents=True,exist_ok=False)
    page=pack(output/('lair-'+revision[:12]+'.webp'),images)
    record=dict(actor=actor,key='body/PoolBack' if dog else 'body/BleedBack',
                sheet=source,revision=revision,frames=frames,controls=controls,
                floor_only=True,guard=guard,atlas=page,ppm=cam.ppm,tilt=TILT,
                span=None if dog else [.32,.72],final='104-17' if dog else '120-23')
    (output/'lair.json').write_text(encode(record)+'\n')
    print(actor,len(images),cam.ppm,page['bytes'],revision)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('output',type=Path)
    a=p.parse_args()
    for name in ('Dog','Rat'):plates(name,a.output,Path(__file__).resolve().parents[2])
