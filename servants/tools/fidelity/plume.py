"""The discharge, tail, embers and dissipating smoke in original 110.

Layer registration is camera-locked. The direct projectile and target blast
are still scheduled and drawn by the existing game. This renders the rear
emitter only, including occlusion by the posed body and shoulder tube.
"""
from pathlib import Path
import os
import ctypes as C
from functools import lru_cache
import numpy as np
from PIL import Image
from bake import ptr
from tracks import file_hash


def source():
    here=Path(__file__).parent
    return [file_hash(p) for p in (Path(__file__),here/'plume.cpp',here.parent/'male/plates.cpp')]


@lru_cache(None)
def raster():
    library=Path(os.environ['A02_FX'])
    code=C.CDLL(str(library.resolve())).plume
    code.argtypes=[C.c_void_p,C.c_int,C.c_void_p,C.c_int,C.c_void_p,
                   C.c_float,C.c_int,C.c_void_p,C.c_void_p,C.c_int]
    code.restype=None
    return code


def volumes(phase):
    rng=np.random.default_rng(510)
    plumes=[]
    def puff(x,y,z,r,a,color):
        plumes.append([x,-y,z,r,a,*color])
    if phase<=3:
        distance=[0,.33,.56,.69][phase]
        width=[0,.107,.148,.108][phase]
        for t in np.linspace(0,1,33):
            x,y,z=rng.normal(0,.009,3)
            spread=width*(.31+.70*t**.65)
            if phase==3 and t<.23:continue
            y+=t*distance
            z+=.037*t**2
            puff(x,y,z,spread*1.43,.45 if phase<3 else .17,(255,97,34))
            puff(x,y,z,spread*1.08,.87 if phase<3 else .46,(255,201,94))
            if phase<3:puff(x,y,z,spread*.93,.97,(255,248,222))
        for i in range(44):
            x,z=rng.normal(0,width*.41,2)
            y=rng.uniform(.04,distance*1.14)
            puff(x,y,z+.027,rng.uniform(.008,.04),.87,(255,233,177))
    if phase>=3:
        for i in range(66):
            x,y,z=rng.normal(0,.068,3)
            along=rng.uniform(0,.38)
            distance=(phase-3)*.22+along
            puff(x,y+distance,z+distance*.105,rng.uniform(.039,.127),
                 [.0,.0,.0,.075,.173,.092][phase],(124,119,105))
    return np.array(plumes,'f')


def render(baker,key,take,result,atlas):
    q=baker.r
    ppm=baker.ppm
    phases=['','discharge','trail','embers','smoke','clear']

    def effect(q,v,faces,_,cameras,shift):
        n=int(np.ceil(ppm*10/16))*16
        pixels=np.zeros((6,n,n,4),'uint8')
        cloud=volumes(phase)
        cloud[:,:3]=cloud[:,:3] @ q.prop[2].T+q.notes['butt']+shift
        assert v.dtype==np.float32 and faces.dtype==np.int32 and cameras.dtype==np.float32
        raster()(ptr(v),len(v),ptr(faces),len(faces),ptr(cameras),
                 2*ppm,n,ptr(pixels),ptr(cloud),len(cloud))
        views=[]
        for buf in pixels:
            pic=Image.fromarray(buf)
            rect=pic.getchannel('A').getbbox()
            if rect is None:
                # A fully occluded puff has no visible pixels.
                views.append(None)
                continue
            l,t,r,b=rect
            if min(l,t,n-r,n-b)<10:raise ValueError('Clipped plume')
            l,t,r,b=l//2*2-6,t//2*2-6,r//2*2+8,b//2*2+8
            tile=pic.crop((l,t,r,b)).resize(((r-l)//2,(b-t)//2),Image.Resampling.LANCZOS)
            views.append((dict(origin=[(n//2-l)//2,(n//2-t)//2],ppm=ppm),tile))
        return views

    for i,(pose,row) in enumerate(take):
        if not row.get('event'):continue
        phase=phases.index(row['event'])
        q.restore(key,i,pose,row)
        for d,view in enumerate(baker.render(effect)):
            if view is None:continue
            overlay,pic=view
            result['frames'][i][d]['light']=overlay
            atlas.append((overlay,pic))


def round_views(baker,frames,result,atlas):
    """Use the dark nose and fins of the inventory icon at the strip's scale.

    A single solid mesh is projected once for each discrete heading. The
    original second discharge cell is the only independent departure sample.
    """
    from flight import render_prop
    from props import Geometry,rot
    from camera5 import basis
    q=baker.r
    q.restore('rocketLauncher/Launch',1,*frames[1])
    axis=q.prop[2]
    assert len(frames)==7 and frames[1][1]['event']=='discharge'
    g=Geometry()
    steel=(80,76,67,66)
    nose=(51,58,84,85)
    fin=(78,66,51,42)
    g.tube([0,-.017,0],.038,.195,steel,16)
    g.tube([0,.052,0],.041,.013,(172,144,82,63),16)
    g.tube([0,.097,0],.04,.058,nose,16,.033)
    g.tube([0,.139,0],.033,.03,nose,16,.017)
    g.tube([0,.158,0],.017,.012,nose,16,.004)
    for i in range(4):
        turn=rot(y=i*90)
        g.box(turn @ np.array([0,-.099,.049]),[.006,.077,.048],fin,turn)
    g.tube([0,-.13,0],.021,.04,(244,155,63,77),14,.036)
    g.tube([0,-.162,0],.006,.047,(255,223,158,97),12,.024)
    views=[]
    ppm=191.25
    _,cam=basis(q.override)
    for d,(img,x,y) in enumerate(render_prop(g.mesh(),axis,ppm)):
        muzzle=cam[d] @ q.notes['muzzle']
        measured=result['frames'][1][d]['joints']['muzzle']
        if np.linalg.norm(muzzle*baker.ppm-measured)>.02:raise ValueError('Launch anchor changed')
        record=dict(origin=[x,y],ppm=ppm,tip_m=muzzle.tolist())
        atlas.append((record,img))
        views.append(record)
    result['projectile']=views
