"""Produce separate registered color and shadow sheets, plus identity masks."""
import base64,json
import numpy as np
from plates_death import Plates
from PIL import Image
from rig import O
from takes import Take,LENGTH
import masks
from scipy.ndimage import maximum_filter,minimum_filter
from hashlib import sha256
from plume import vent

def stencil(mesh,hmat,cam,im,ox,oy):
    w,h=im.size
    center=np.zeros(3)
    if hmat is not None:
        center=cam@(hmat[:3,:3]@masks.pivot+hmat[:3,3])
        center[:2]=center[:2]*191.25+[ox,oy]
    p=mesh.v@cam.T
    p[:,:2]=p[:,:2]*191.25+[ox-.5,oy-.5]
    z,idx,_=masks.surface(p,mesh.f,w,h)
    part=np.r_[mesh.flags,-1][idx]
    a=np.asarray(im)
    r,g,b,alpha=a.astype('i').transpose(2,0,1)
    # Derive runs from the actual fractured surface, never the full actor.
    # Keep near cloth, limbs and particles above the replacement face.
    donor=(part==1)&(hmat is not None)
    if hmat is not None:
        free=minimum_filter(alpha,size=9)<92
        donor|=(part==7)&free
    other=(part>=0)&~donor
    # Interior jaw triangles are shaded neck backing, never foreground.
    cover=other&(z>center[2]-.012)&~np.isin(part,(2,7))&(hmat is not None)
    exposed=(r>g+7)&(g>=b+1)&(r>b*1.13)&(alpha>25)&(b>.49*g)
    skin=exposed&((part==2)|(part==5)|(part==7))
    remove=(maximum_filter(donor,size=3)&~other)|donor
    skin=maximum_filter(skin,size=3)&exposed&~remove&((part!=0)|(b>.64*g))
    if hmat is not None:
        assert 0<center[0]<w and 0<center[1]<h
    return masks.encode((remove,cover,skin),center,191.25),[int(x.sum()) for x in (remove,cover,skin)]

def pack(records,kind):
    width=4096;bins=[];high=x=y=0;items=[]
    for path,w,h,row in sorted(records,key=lambda r:-r[2]):
        if x+w+8>width:x=0;y+=high;high=0
        if y+h+8>4096:
            bins.append((items,y+high));items=[];x=y=high=0
        items.append((x+4,y+4,path,w,h,row))
        x+=w+8;high=max(high,h+8)
    bins.append((items,y+high))
    names=[]
    for i,(entries,height) in enumerate(bins):
        target='Vault-deaths-'+kind+'-'+str(i)+'.webp'
        names.append(target)
        sheet=Image.new('RGBA',(width,height))
        for x,y,path,w,h,row in entries:
            with Image.open(path) as im:sheet.paste(im,(x,y))
            row[:]=[target,x,y,w,h]+row
        sheet.save(O/target,quality=94 if kind=='body' else 87,alpha_quality=100,method=4)
        print(target,sheet.size,(O/target).stat().st_size,flush=True)
        del sheet
    return names

def bake():
    body={};shadows={};metadata={};skin={};track={};heads={}
    br=[];sr=[];baker=None
    cells=O/'cells';cells.mkdir(exist_ok=True)
    for name,count in LENGTH.items():
        scene=Take(name)
        if baker is None:baker=Plates(scene.q)
        action='body/'+name;body[action]=[];track[name]=[]
        for i in range(count):
            key=action+':'+str(i)
            mesh,main,head,m,e=scene.frame(i)
            if head is not None:heads[key]=head.tolist()
            assert np.isfinite(mesh.v).all() and len(mesh.f)==len(mesh.c)+len(mesh.uv)
            assert mesh.f.min()>=0 and mesh.f.max()<len(mesh.v)
            track[name].append(m)
            cells3=vent(scene,i,mesh,e,baker.render(mesh,e),baker.ppm);shadow=baker.shadows(main,e)
            table=[];body[action].append(table);shadows[key]=[];skin[key]=[]
            entry=metadata[key]=dict(elevation=e,vertices=len(mesh.v),triangles=len(mesh.f),
                floor=float(mesh.v[:,2].min()),top=float(mesh.v[:,2].max()),views=[])
            for d,cam in enumerate(masks.views(dict(elevation=e))):
                im,x,y=cells3[d]
                alpha=np.asarray(im)[:,:,3]
                assert alpha.max()==255
                assert max(alpha[[0,-1],:].max(),alpha[:,[0,-1]].max())<64,(key,d)
                path=cells/(name+'-'+str(i)+'-'+str(d)+'.png')
                im.save(path,compress_level=1)
                row=[x,y];table.append(row);br.append((path,*im.size,row))
                mat,stat=stencil(mesh,head,cam,im,x,y)
                skin[key].append(base64.b64encode(mat).decode())
                entry['views'].append(dict(px=int((alpha>=80).sum()),box=[*im.size,x,y],
                    mask=stat,digest=sha256(im.tobytes()).hexdigest()[:16]))
                shade,l,t=shadow[d]
                path=cells/('shadow-'+path.name)
                shade.save(path,compress_level=1)
                row=[l,t,round(1/.58,6)];shadows[key].append(row)
                sr.append((path,*shade.size,row))
            print(name,i,im.size,'min mm',round(entry['floor']*1000,2),flush=True)
    names=pack(br,'body')+pack(sr,'shadows')
    output=dict(files=names,body=body,shadow=shadows,skin=skin,heads=heads)
    (O/'atlas.json').write_text(json.dumps(output))
    (O/'geometry.json').write_text(json.dumps(metadata,indent=1))
    np.savez_compressed(O/'skeleton.npz',**track)
if __name__=='__main__':bake()
