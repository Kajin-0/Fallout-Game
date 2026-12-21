"""Generate A through D for the exact rotating head transforms of both actions."""
import json
import numpy as np
from PIL import Image
from rig import O
from takes import Take,LENGTH
from grooms import build
from model import draw
import masks

def head_views():
    lookup={};views=[];matrices={}
    for k,count in LENGTH.items():
        perf=Take(k)
        for i in range(count):
            key='body/'+k+':'+str(i)
            if k=='Ripped' and i>=5:
                lookup[key]=[0]*6
                continue
            _,_,hmat,_,e=perf.frame(i)
            matrices[key]=hmat.tolist()
            lookup[key]=[]
            for d,cam in enumerate(masks.views(dict(elevation=e))):
                v=cam@hmat[:3,:3]
                assert abs(np.linalg.det(v)+1)<1e-4
                views.append(v)
                lookup[key].append(len(views))
    return lookup,views,matrices

def bake_heads():
    index,angles,matrices=head_views()
    sheet=Image.new('RGBA',(2048,2400))
    # Zero is a null head for the second half of Ripped. Keep the hand
    # tint runs even after the character no longer has a donor head.
    x=y=h=0;rects=[]
    for i in range(4):
        mesh=build(i,True)
        rec=[[0,0,0,0,0,0]]
        for j,v in enumerate(angles):
            pix,_=draw(mesh,v,400,152,152)
            assert not pix[:,[0,-1],3].any() and not pix[[0,-1],:,3].any()
            im=Image.fromarray(pix).resize((76,76),Image.Resampling.LANCZOS)
            l,t,r,b=im.getchannel('A').point(lambda z:255 if z>6 else 0).getbbox()
            tile=im.crop((l,t,r,b))
            if x+tile.width+4>sheet.width:x=0;y+=h;h=0
            sheet.paste(tile,(x+2,y+2))
            rec.append([x+2,y+2,*tile.size,38-l,38-t])
            x+=tile.width+4;h=max(h,tile.height+4)
        rects.append(rec)
        print('bank',i,len(rec)-1,'angles',flush=True)
        del mesh
    assert y+h<sheet.height
    sheet.crop((0,0,sheet.width,y+h)).save(O/'Vault-deaths-heads.webp',quality=94,method=4)
    (O/'heads.json').write_text(json.dumps(dict(index=index,rects=rects,matrices=matrices)))

if __name__=='__main__':bake_heads()
