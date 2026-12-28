"""Local orthographic close-ups of the actual grip construction."""
from render22 import *
from contact22 import relative,local
from cloth22 import install
from controls22 import correct
def detail(p,v,f,c,center,ppm=1536,elev=18):
    p.v=f32(v-center);p.f=i32(f);p.uv=f32(np.empty((0,3,2)));p.colors=np.ascontiguousarray(c,np.uint8)
    p.cam,p.proj=basis(elev)
    return p.images(ppm,1)
def scene(p,x,j=5,mode='full',ppm=1536):
    q=x.apply(p.q)
    center=(x.socket(q.name,j)-x.prop[:3])@x.prop[3:].reshape(3,3)
    v,f,c,g=local(q,x,j)
    if x.weapon in ('pistol','smg10'):center[2]+=.026
    if mode!='hand':
        a,t,k=props.reference_model(x.weapon,q.name) if p.old else weapons22.model(x.weapon)
        if mode=='gun':v,f,c=a,t,k
        else:v,f,c=np.vstack([v,a]),np.vstack([f,t+len(v)]),np.vstack([c,k])
    return detail(p,v,f,c,center,ppm)
def board(q,b,labels,out,cols=[4,2,1,5],old=False,w=420):
    p=Painter(q,old,3400)
    h=int(w*.86);im=Image.new('RGB',(w*len(cols),h*len(labels)),'#4a4844')
    draw=ImageDraw.Draw(im)
    for i,k in enumerate(labels):
        x=key(b,k.rstrip('L'))
        views=scene(p,x,9 if k.endswith('L')else 5,ppm=1440)
        for a,d in enumerate(cols):
            box=Image.new('RGB',(w,h),['#5c5851','#514f4a'][(i+a)%2])
            paste(box,views[d],w//2,h//2)
            im.paste(box,(a*w,i*h))
        draw.rectangle((0,i*h,297,i*h+21),'#2b2928')
        draw.text((6,i*h+2),k+' / '+x.kinds[1 if k.endswith('L') else 0],font=font(14,True))
    im.save(out,quality=97,subsampling=0)
if __name__=='__main__':
    n,dest,*labels=sys.argv[1:]
    old='parent'in labels
    q=actor(n);b=unique(original(q))
    if old:labels.remove('parent')
    else:install(q);b=correct(q,b)
    board(q,b,labels,O/(dest+'.jpg'),old=old)
