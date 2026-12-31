"""Render the existing weapon light with the actual posed depth buffer."""
import ctypes as C
import numpy as np
from PIL import Image
from bake import lib,ptr


# The body and flash share the actual muzzle, depth buffer and projection.
LIGHT = {'smg10/Fire': ('discharge', (.27,.264,.239)), 'smg10/FireHigh': ('discharge', (.27,.264,.239)),
         'pistol/Fire': ('discharge', .186),
         'pistol/High': ('discharge', .186), 'pistol/Low': ('discharge', .164),
         'pistol223/High': ('discharge', .201), 'pistol223/Low': ('discharge', .182), 'smg10/Snap': ('contact', .27),
         'smg10/SnapHigh': ('contact', .27),
         'huntingRifle/Fire': ('discharge', (.32,.293,.317)),
         'huntingRifle/FireHigh': ('discharge', (.32,.293,.317)),
         'minigun/Burst': ('discharge', .258),
         'heavy/Single': ('discharge', .228), 'heavy/Burst': ('discharge', .228)}


def render_light(baker,key,take,result,atlas):
    if key not in LIGHT:
        return
    q=baker.r
    ppm=baker.ppm
    event,reach=LIGHT[key]

    def layer(q,v,faces,start,cameras,shift):
        # Light model and emitter arrangement from layers5. Preserve the
        # occlusion test against body, hands and the weapon in this take.
        axis=q.prop[2][:,1]
        if key.startswith(('pistol/', 'pistol223/')):
            from shared_pistol import emitter, selected
            axis = q.prop[2] @ emitter(selected())[1]
        muzzle=q.notes['muzzle']
        marks=np.ascontiguousarray([muzzle+shift,axis,q.notes['grip']+shift,
            q.landmarks()['head']+axis*.064+shift,q.p[6]+shift],dtype='f')
        span=11 if key.startswith('huntingRifle/') or key.startswith(('smg10/SnapHigh','smg10/FireHigh','pistol/','pistol223/')) else 8
        n=int(np.ceil(ppm*span/16))*16
        buf=np.zeros((6,n,n,4),'uint8')
        lib.layer(ptr(v),len(v),ptr(faces),len(faces),start,ptr(cameras),
                  C.c_float(ppm*2),n,ptr(buf),ptr(marks),C.c_float(reach[i//2] if isinstance(reach,tuple) else reach))
        puts=[]
        for d,output in enumerate(buf):
            image=Image.fromarray(output)
            x,y,u,w=image.getchannel('A').getbbox()
            if min(x,y,n-u,n-w)<6:raise ValueError('Cropped emission')
            x=x//2*2-2
            y=y//2*2-2
            u=u//2*2+4
            w=w//2*2+4
            light=image.crop((x,y,u,w)).resize(((u-x)//2,(w-y)//2),Image.Resampling.LANCZOS)
            puts.append((dict(origin=[(n//2-x)//2,(n//2-y)//2],ppm=ppm),light))
        return puts

    for i,(pose,row) in enumerate(take):
        if row.get('event')!=event:continue
        q.restore(key,i,pose,row)
        q.accessory=None
        for d,(cell,image) in enumerate(baker.render(layer)):
            result['frames'][i][d]['light']=cell
            atlas.append((cell,image))


def sidearm_lights(baker, key, frames, indices, result, atlas):
    """Use one body per heading. Retain both ballistic lights and no plasma flash."""
    from copy import deepcopy

    shot = {'pistol/High': 3, 'pistol/Low': 2}[key]
    if shot not in indices:
        return
    samples = [(pose, dict(row, event='discharge' if i == shot else None))
               for i, (pose, row) in zip(indices, frames, strict=True)]
    second = deepcopy(result)
    render_light(baker, key.replace('pistol/', 'pistol223/'), samples, second, atlas)
    render_light(baker, key, samples, result, atlas)
    index = list(indices).index(shot)
    for src, dst in zip(second['frames'][index], result['frames'][index], strict=True):
        dst['light223'] = src['light']
