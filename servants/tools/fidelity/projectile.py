"""Build a loose projectile from the final pose that still holds the spear."""
import numpy as np
from arms import length
from flight import render_prop
from props import model
from camera5 import basis


def launch(baker,take,result,atlas):
    # The original shows the shaft on frame seven, then the open hand.
    if len(take)!=15 or any((row['prop'] is not None)!=(i<8) for i,(p,row) in enumerate(take)):
        raise ValueError('Unexpected held interval')
    q=baker.r
    q.restore('spear/Cast',7,*take[7])
    _,p,F=q.prop
    axis=F[:,1]
    tip=p+length['spear']*axis
    if np.linalg.norm(tip-q.notes['tip'])>1e-5:raise ValueError('Unregistered tip')
    _,project=basis(q.override)
    ppm=127.5
    launches=[]
    for i,(im,ox,oy) in enumerate(render_prop(model('spear'),F,ppm)):
        measured=np.array(result['frames'][7][i]['joints']['tip'])
        if np.linalg.norm(project[i] @ tip*baker.ppm-measured)>.02:
            raise ValueError('Held tip misaligned')
        offset=project[i] @ (tip-p)*ppm
        record=dict(origin=[float(ox+offset[0]),float(oy+offset[1])],
                    ppm=ppm,tip_m=(project[i] @ tip).tolist())
        atlas.append((record,im))
        launches.append(record)
    result['projectile']=launches
