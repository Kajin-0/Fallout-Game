"""Generate image-edit controls at a common 4x projection.
No beauty frames are shifted, cropped, re-posed or re-lit here.
"""
from base03 import *
from surface import Front
from skeleton import camera
import shutil
PILOTS=['SE2','SE3','SE4','E3','E7']
W,H=1280,1088
PARTS=['void','head','torso','vent','pelvis']+[k+'.'+s for s in ['R','L'] for k in ('plate','arm','forearm','hand','thigh','shin','foot','toe')]
C=['000000','fcf6d7','708594','e6c369','949fa9','b7423c','c4744d','e99860','f4c376','945373','b66b94','d48eb3','fbb1c9','33968a','50c0a8','67dcc0','b8f7bd','444eb3','6276ea','9a9bff','c3c3ff']
RGB=np.array([list(bytes.fromhex(c)) for c in C],np.uint8)
def identify(name,bone):
    if 'Vent' in name or 'Rear service' in name or 'Service core' in name:bone='vent'
    return PARTS.index(bone)
def mattes(data,capture,lib,p):
    # Evaluate every triangle. Front depth increases along camera +Z.
    N=data['norm'];T=data['tri'];X=data['xyz']
    v=np.zeros((len(X),6),'f4');v[:,:3]=X;v[:,5]=1.
    cam=camera(0,4);vis=Front(lib,W,H)
    tri,uv,depth=vis(v,T,cam[None])
    inside=tri>=0;t=tri[inside]
    obj=np.array([identify(*v) for v in zip(data['names'],data['bones'])],np.uint8)
    ids=np.zeros((H,W),'u1');ids[inside]=obj[data['objectIds'][t]]
    im=Image.open(p/'beauty.png')
    assert im.size==(W,H) and im.mode=='RGBA'
    inter=iou(mask(im),inside)
    assert inter>.985,inter
    im.getchannel(3).save(p/'alpha.png')
    Image.fromarray(RGB[ids]).save(p/'parts.png')
    b=uv[inside];w=np.c_[1.-b.sum(axis=1),b]
    normal=(N[T[t]]*w[:,:,None]).sum(axis=1)
    normal/=np.linalg.norm(normal,axis=1,keepdims=True).clip(1e-6)
    view=cam[:,:3]/np.array([416.,-416.,1.])[:,None]
    normal=normal@view.T
    rgba=np.zeros((H,W,4),'u1');rgba[inside,:3]=np.rint((normal.clip(-1,1)+1)*127.5);rgba[inside,3]=255
    Image.fromarray(rgba).save(p/'normals.png')
    z=np.zeros((H,W),'uint16');nz=depth[inside]
    # Common depth interval for every pilot, 0 reserved for no geometry.
    assert nz.max()<1.65 and nz.min()>-1.1
    z[inside]=np.rint(1+65534*(nz+1.1)/2.75)
    Image.fromarray(z).save(p/'depth.png')
    features={};skipped={}
    parents={'crown':['head'],'visor':['head'],'belt':['pelvis'],'pelvis':['pelvis'],'vent':['vent'],
      'shoulder':['plate'],'elbow':['arm','forearm'],'wrist':['forearm','hand'],'glove':['hand'],
      'knee':['shin'],'heel':['foot'],'ankle':['foot','shin'],'toe':['toe']}
    for name,local in capture['local'].items():
        s=name[-1] if name.endswith(('R','L')) else ''
        field=name[:-1] if s else name
        groups=[PARTS.index(t+('.'+s if s else '')) for t in parents[field]]
        x,y,d=cam@np.array(capture['world'])@np.r_[local,1]
        # Only an actually visible surface of the intended part can qualify.
        # Report model projection and nearest surface sample separately.
        v,u=np.where(np.isin(ids,groups))
        if not len(u):skipped[name]='no visible surface';continue
        dd=(u+.5-x)**2+(v+.5-y)**2
        m=dd.argmin();a=int(u[m]);b=int(v[m]);error=math.sqrt(float(dd[m]))
        if error>14 or depth[b,a]-d>.207 or name=='pelvis':
            skipped[name]='occluded, internal or outside visible patch';continue
        features[name]=dict(surface=[a+.5,b+.5],projected=[round(float(x),3),round(float(y),3)],part=PARTS[ids[b,a]],
                            gapPx4=round(error,3),Z=float(depth[b,a]))
    save(p/'visible.json',dict(projection=[W,H],origin='top left, pixel centers at halves',floor=[640,980],pivot=[640,1044],
         visible=features,omitted=skipped))
    return dict(geometryAlphaIoU=inter,visible=len(features),minZ=float(nz.min()),maxZ=float(nz.max()),
                visibleParts=[PARTS[k] for k in np.unique(ids) if k])
def plate(p,k):
    # A separate labeled plate. Beauty and condition buffers remain unmarked.
    g=Image.new('RGB',(1360,756),'#141d20')
    label(g,32,24,'PUMP 07    /    '+k+'     ·     POSE CONTROL',24)
    label(g,32,59,'One frame     /     right and left follow the wearer     /     4× master',16,'#b6c5c8')
    for j,name in enumerate(['beauty','parts','normals','depth']):
        x=24+328*j
        im=Image.open(p/(name+'.png'))
        if name=='depth':im=Image.fromarray(np.uint8(np.asarray(im)/257))
        im=im.crop((288,128,992,1088)).resize((320,436),Image.Resampling.LANCZOS if name!='parts' else Image.Resampling.NEAREST)
        paste(g,im,x,102);label(g,x+12,546,['Beauty · keyed','Part index','View normals','Depth · white near'][j],19)
    draw=ImageDraw.Draw(g)
    for i,(name,c) in enumerate(zip(PARTS[1:],C[1:])):
        x=32+i%7*185;y=599+i//7*37
        draw.rectangle((x,y,x+18,y+18),fill='#'+c);label(g,x+27,y-3,name,17,'#c6d1d0')
    g.save(p/'plate.png')
def guide(p,k,out):
    d=k[:-1];i=int(k[-1])-1
    src=source_crop(d,i);src.save(p/'original.png')
    up=tile(Image.open(out/'atlases/played.png'),d,i);up.save(p/'supplied.png')
    hero=Image.open(ROOT/'dist/art/T-51b.webp').convert('RGBA')
    g=Image.new('RGB',(1580,820),'#222929')
    label(g,38,28,'LAST DRAW     /     '+k+'     ·     IDENTITY GUIDE',27)
    label(g,38,70,'Keep the separate transparent render at its exact position, scale and pose.',19,'#d0dad3')
    for j,(x,name,cap) in enumerate([(38,'01    Original pose','User strip     /     same phase'),(493,'02    Supplied PNG','Color, plate detail and wear'),(982,'03    Armor portrait','Helmet, metal and construction')]):
        label(g,x,135,name,22);label(g,x,169,cap,17,'#b5c2be')
    paste(g,src.resize((416,592),Image.Resampling.NEAREST),38,203)
    paste(g,up.crop((72,32,248,272)).resize((434,592),Image.Resampling.LANCZOS),493,203)
    if hero.getbbox():hero=hero.crop(hero.getbbox())
    hero.thumbnail((554,592),Image.Resampling.LANCZOS)
    paste(g,hero,982+(554-hero.width)//2,203+(592-hero.height)//2)
    g.save(p/'guide.png',compress_level=7)
    assert (p/'guide.png').stat().st_size<2097152
    (p/'prompt.txt').write_text(f"""Edit the first image, the supplied transparent 1280 by 1088 render of one T-51b armored walker, view {d}, held pose {i+1}. Return only that one full-body RGBA sprite on transparency in the same canvas. The second image is a reference board for materials and identity only. Never include the board, labels, ground, reflections on a floor, environmental shadows or props.

This is a restrained surface-paint pass. Preserve the first image's exact pixel silhouette and alpha, all empty margin, holes, occlusion order, helmet angle, asymmetrical shoulder plates including which one is ribbed, rear vent, hoses, belt, hand positions, knee articulation, heels, toes and boot-ground tangent. Do not move, recenter, rescale, mirror, change perspective, crop or add any piece. Keep the existing orthographic lighting and all shade boundaries. Keep the stance and the camera identical to the input, even if a reference differs.

Within the armor only, refine the metal with the supplied PNG's muted olive enamel, dull nickel, dark joint seals, restrained abrasion on existing rims and the portrait's small recessed fastener detail. Preserve the current luminance structure for continuity with adjacent 80 ms frames. No new flares, highlights outside the outline, decals, text, smoke or dust. Do not reinterpret the pose or character. Transparent pixels outside the original figure must remain transparent.
""")
def run(work,lib,out,which):
    root=directory(out/'ai-pilot');save(root/'palette.json',dict(zip(PARTS,C)))
    shutil.copyfile(ROOT/'dist/art/T-51b.webp',root/'portrait.webp')
    records={}
    for k in which:
        p=directory(root/k);src=work/k
        shutil.copyfile(src/'beauty.png',p/'beauty.png')
        records[k]=mattes(np.load(src/'surface.npz'),read(src/'capture.json'),lib,p)
        plate(p,k);guide(p,k,out)
        records[k].update(inputs=[k+'/beauty.png',k+'/guide.png'],prompt=k+'/prompt.txt',candidate='candidate/'+k+'.png',
             hashes={f.name:sha(f) for f in sorted(p.iterdir())})
        print(k,records[k]['geometryAlphaIoU'],records[k]['visible'],(p/'guide.png').stat().st_size,flush=True)
    save(root/'pairs.json',records)
if __name__=='__main__':run(*map(Path,sys.argv[1:4]),sys.argv[4:] or PILOTS)
