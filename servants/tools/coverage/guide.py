"""Extract registration landmarks from the sealed project controls.

Reference data only. No skin, pose key, facial partition or bind origin is fitted.
The rest envelope is a section of the approved outer garment, not an estimate
of bone lengths from the visible plate thickness.
"""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from banks_io import Runtime,HEADINGS
from tracks import load_takes, file_hash
from project_rig import LockedRig
from bake import Baker
from camera5 import basis

PRIMARY=['Vault','Combat','Metal','Leather','Jacket']
GUIDES=('pelvis','torso','neck','clavicle.R','clavicle.L','arm.R','arm.L',
        'forearm.R','forearm.L','hand.R','hand.L','thigh.R','thigh.L',
        'shin.R','shin.L','foot.R','foot.L','toe.R','toe.L')


def sections(q):
    # Exclude the rigid head, mitts and arms from trunk samples. The fit
    # mask is the original body partition. Coordinates are world metres.
    v=q.v
    trunk=~np.isin(q.w.argmax(1),range(4,12))
    cuts={}
    for name,z in [('chest',1.32),('waist',1.04),('hips',.945),('crotch',.828)]:
        pts=v[(abs(v[:,2]-z)<.018)&trunk]
        if not len(pts):continue
        box=np.percentile(pts[:,:2],[2,98],axis=0)
        cuts[name]=dict(z=z,vertices=len(pts),bounds=box.tolist(),
                        span=(box[1]-box[0]).tolist(),center=box.mean(0).tolist())
    for side,idx in [('R',14),('L',18)]:
        sole=v[(q.w[:,idx:idx+2].sum(1)>.5)&(v[:,2]<.02)]
        if len(sole):
            cuts['sole.'+side]=dict(vertices=len(sole),floor=float(sole[:,2].min()),
                                     center=np.median(sole,axis=0).tolist())
    return cuts


def draw_cell(board,x,y,cell,height=152):
    im,u,v,ppm=cell
    s=height/1.824/ppm
    w,h=[max(1,round(k*s)) for k in im.size]
    raster=im.resize((w,h),Image.Resampling.LANCZOS)
    board.paste(raster,(round(x-s*u),round(y-s*v)),raster)


def extract(root,view,dest):
    dest.mkdir(exist_ok=True,parents=True)
    runtime=Runtime(view)
    cov={}
    takes=[('free/Idle',0),('body/Forward',2),('body/Back',3)]
    plates={k:Image.new('RGB',(1530,1280),'#232926') for k,i in takes}
    font=ImageFont.truetype('DejaVuSans.ttf',17)
    for k,frame in takes:
        dr=ImageDraw.Draw(plates[k])
        dr.text((20,12),f'Registered joint guide    /    {k}    ·    pose {frame}    /    A02 live cell above    ·    locked 3D replay below',(242,206,132),font)
        for d,h in enumerate(HEADINGS):
            dr.text((225+235*d,41),h,(215,222,201),font)
    for n,name in enumerate(PRIMARY+['Peasant','T51b']):
        q=LockedRig(root,name)
        t=load_takes(root/'collection-5'/name) if name in PRIMARY else {}
        if n==0:home=q.home.copy()
        rest=np.linalg.norm(q.home-home,axis=1)
        guide=dict(axes=q.zero.tolist(),rest=q.home.tolist(),names=q.names,
                   joint_error_mm=(rest*1000).tolist(),height=float(np.ptp(q.source.v[:,2])),
                   trunk=sections(q),bind=file_hash(root/'registered'/(name+'.npz')),
                   parent='separate' if name not in PRIMARY else 'Vault',
                   observations=[])
        cov[name]=guide
        ids=[q.names.index(label) for label in GUIDES]
        # A matched registered action uses its suit-specific recovered track.
        # The two independent masters are checked in their own rest positions.
        if name not in PRIMARY:
            q.tag='rest'
            q.deform()
        else:
            b=Baker(q)
            for key,i in takes:
                pose,row=t[key][i]
                q.restore(key,i,pose,row)
                views,marks,floor=b.render()
                joint=pose[ids,:3,3]
                xy=(basis(row.get('elevation',22.5))[1] @ joint.T).transpose(0,2,1)
                guide['observations'].append(dict(action=key,sample=i,joints=GUIDES,
                                                  xyz=joint.tolist(),projected_m=xy.tolist(),
                                                  elevation=row.get('elevation',22.5)))
                plate=plates[key];dr=ImageDraw.Draw(plate)
                top=67+241*n
                dr.rectangle((4,top,1526,top+237),fill=('#333c36' if n%2==0 else '#29312e'))
                dr.text((12,top+95),name,(241,210,153),font)
                dr.text((12,top+49),'A02',(196,200,195),font)
                dr.text((12,top+166),'Replay',(196,200,195),font)
                for d,(im,x,y,_) in enumerate(views):
                    cx=240+235*d
                    draw_cell(plate,cx,top+99,runtime.cell(name,key,i,d),92)
                    draw_cell(plate,cx,top+216,(im,x,y,b.ppm),92)
        guard=q.audit()
        (dest/(name+'-guard.json')).write_text(json.dumps(guard))
        guide.update(local_max=guard['max_local'],raster_max=guard['max_raster'])
        print(name,'joint max mm',round(rest.max()*1000,4),'rigid inverse',guide['local_max'],flush=True)
    for k,plate in plates.items():plate.save(dest/(k.replace('/','-')+'.png'))
    (dest/'anatomy.json').write_text(json.dumps(cov,indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ['root','view','dest']:p.add_argument(arg,type=Path)
    a=p.parse_args()
    extract(a.root,a.view,a.dest)
