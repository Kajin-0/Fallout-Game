"""Serialize editable poses, surface checks and six-heading gecko proofs."""
import argparse
import json
from pathlib import Path
import sys
import time

import numpy as np

from city_study import camera,save_views
from gecko import Gecko
from gecko_motion import Body,script
from segment_audit import gecko_parts


def ground(cam,out,angle):
    sys.path.append(str(Path(__file__).resolve().parents[1]/'male/deaths'))
    from fracture import assemble,pool
    import copy
    layer=copy.copy(cam)
    layer.f=np.empty((0,3),'i')
    layer.uv=np.empty((0,3,2),'f')
    puddle=assemble(pool(.02,-.156,.424,1.45,318)+pool(-.04,-.451,.33,1.45,628))
    prop=(puddle.v,puddle.f,puddle.c)
    result=[]
    for d,((im,x,y),_) in enumerate(layer.render(np.empty((0,3),'f'),angle,prop)):
        path='Layer-%d.png'%d
        im.save(out/path,compress_level=2)
        result.append([path,*im.size,x,y])
    return result


def bake(root,stage,select=None,draft=False,no_check=False):
    start=time.monotonic()
    rig=Gecko(root)
    body=Body(rig)
    cues=script()
    cam=camera(rig.src,186)
    dest=root/'bakes'/stage/'Gecko'
    master=root/'masters'/stage/'Gecko'
    for p in (dest,master):p.mkdir(parents=True,exist_ok=True)
    report=dict(**rig.rest_data(),neutral=rig.neutral(),ppm=cam.ppm,clips={},cues=cues)
    if not no_check:
        scope,pairs=gecko_parts(rig)
        report['screened']={k:len(v) for k,v in scope.parts.items()}
    keys={}
    support={j:rig.src.body[idx] for n,j in enumerate(rig.names)
             if len(idx:=np.flatnonzero(rig.w[:,n].toarray().ravel()>.52))}
    for k,c in cues.items():
        if select and k not in select:continue
        rows=report['clips'][k]=[]
        seq=[]
        for i in range(c['keys']):
            if draft and k in ('Idle','Walk','Run') and i not in (0,1,3,5,7,9):continue
            mat=body.solve(k,i,c)
            full=rig.deform(mat)
            tilt=22.5
            if k in ('Back','Pool','Prone'):
                tilt=28. if k!='Back' else [22.5,25.25,28.][i]
                # A single ground translation shared by every segment.
                shift=-full[:,2].min()
                full[:,2]+=shift
                mat[:,2,3]+=shift
            row=rig.inspect(full,mat)
            row.update(body.landmarks(mat))
            row['supports']={j:float(full[idx,2].min()) for j,idx in support.items()}
            row['rigid_min']=float(full[rig.src.head,2].min())
            row.update(key=i,tilt=tilt,views=save_views(cam,dest,k,i,full,None,tilt))
            if k=='Pool':row['pool']=ground(cam,dest,tilt)
            if not no_check:row['crossings']=scope.test(full,pairs)
            seq.append(mat)
            rows.append(row)
            hits={j:t for j,t in row.get('crossings',{}).items() if t}
            print(k,i,round(row['height'],4),round(row['floor']*1000,2),hits,
                  round(time.monotonic()-start,1),flush=True)
        keys[k]=np.stack(seq)
    rig.src.assert_intact()
    np.savez(master/'controls.npz',**keys)
    (master/'profile.json').write_text(json.dumps({k:v for k,v in report.items() if k!='clips'},indent=1)+'\n')
    (dest/'report.json').write_text(json.dumps(report,indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('--select',nargs='+')
    p.add_argument('--draft',action='store_true')
    p.add_argument('--no-check',action='store_true')
    bake(**vars(p.parse_args()))
