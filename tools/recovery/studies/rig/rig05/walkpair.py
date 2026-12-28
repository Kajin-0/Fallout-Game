"""Unaltered source and gray pose at fixed registrations, inspection only."""
from walkcheck import *
from walkmarks import source_walk
from PIL import ImageDraw
from boards import tile,composite,label,slab
def source(h,d,i):
 k=d+str(i+1)
 if not h:return test.ref(k)[0]
 l,t,r,b=walk[d][i]
 x,y=vaultWalk['origins'][k];q=Image.new('RGBA',(320,368))
 im=source_walk()[k][0]
 q.paste(im,(l-x+160,t-y+326))
 return q
def inspect(root,folder,h,keys,scale=2):
 seq=Movement(h,folder/'controls.json')
 model=Look(root,who(h),spec(h),factor=scale)
 w=213 if h else 166
 x0=(320-w)//2;H=368 if h else 246;y0=0 if h else 22
 image=Image.new('RGB',(len(keys)*w*scale,H*scale*2),'#24282d')
 for num,k in enumerate(keys):
    d=k[:-1];i=int(k[-1])-1;M=viewmat(h,d)
    p=source(h,d,i)
    r=np.asarray(p.getchannel('A'))>=128
    assert np.array_equal(r,target(h,k)),(h,k)
    m=model.bones.solve(seq.key[i])[0]
    mm=M.copy();mm[:2]*=scale
    t,uv,z=model.F(model.v,model.f,camera_x(mm,m))
    b=shade(t,z,spec(h)['ppm']*scale)
    x=num*scale*w
    crop=x0,y0,x0+w,y0+H
    tile(image,x,0,p.crop(crop),(w*scale,H*scale));tile(image,x,H*scale,b.crop(tuple(scale*t for t in crop)))
    label(image,x+8,25,k,c='#f5b565')
    label(image,x+8,scale*H+25,k,c='#f5b565')
 image.save(folder/(who(h)+'-comparison.png'))
if __name__=='__main__':
 for h,keys in [(False,'NE1 E3 SE3 W1 NE7 SE6 SE7'),(True,'NW6 NE2 NW8 SE7 E8')]:
    inspect(Path(sys.argv[1]),Path(sys.argv[2]),h,keys.split(),2)
