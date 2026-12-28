"""Reference margins, six-view contact prints, depth and surface readings.
All alpha edges come from clay or an independent triangle ray test."""
from lens import *
from functools import lru_cache
out=Path(os.getenv('RIG06_REVIEW',str(R/'review')))
ink='#171b20';body='#24282e';line='#41464a';soft='#aab0b0';paper='#f2eee4';warm='#f5b565';cool='#73c4d8'
light=(240,232,210);accent=(239,172,93)
@lru_cache(None)
def face(size,weight='Bold'):
 return ImageFont.truetype('/usr/share/fonts/truetype/lato/Lato-'+weight+'.ttf',size)
def label(im,x,y,t,n=23,c=paper,weight='Bold',anchor='lm'):
 ImageDraw.Draw(im).text((x,y),str(t),fill=c,font=face(n,weight),anchor=anchor)
def hairline(im,x,y,u,v,c=line,w=1):ImageDraw.Draw(im).line((x,y,u,v),fill=c,width=w)
def tile(im,x,y,pic,dims=None):
 if dims and pic.size!=dims:pic=pic.resize(dims,Image.Resampling.LANCZOS)
 im.paste(pic,(int(x),int(y)),pic if pic.mode=='RGBA' else None)
def slab(im,rect,color=body):
 ImageDraw.Draw(im).rectangle(rect,fill=color)
def printed(dest,w,h,title,legend):
 dest.parent.mkdir(exist_ok=True,parents=True)
 g=Image.new('RGB',(w,h),ink)
 label(g,48,50,'06',23,warm,'Black')
 hairline(g,109,37,109,66)
 label(g,145,48,title,36,paper,'Heavy')
 label(g,w-48,52,legend,21,soft,'Regular','rm')
 hairline(g,48,94,w-48,94)
 return g
def named(look):return 'Vault 13' if look=='human' else 'T-51b'
@lru_cache(65)
def clay(look,d):
 return Image.open(out/'clay'/look/(d+'.png')).convert('RGBA')
@lru_cache(22)
def supplied(look,d):
 return mask(d,look)[1]
def cliptile(img,dims=(190,344),y0=17):
 w,h=dims;x0=(320-w)//2;f=img.width/320
 return img.crop(tuple(round(f*r) for r in (x0,y0,x0+w,y0+h)))
def composite(img,bg=body):
 p=Image.new('RGB',img.size,bg);tile(p,0,0,img);return p
def crease(img,w=3,color=accent):
 x=np.array(img.getchannel('A'))>=128
 ed=nd.binary_dilation(x,iterations=w//2+1)^nd.binary_erosion(x,iterations=w//2+1)
 layer=Image.new('RGBA',img.size,color)
 layer.putalpha(Image.fromarray(nd.gaussian_filter(ed.astype('f4')*242,.82).astype('u1')))
 return layer
def underlay(d):
 h=clay('liner',d);a=clay('suit',d)
 g=composite(h)
 tile(g,0,0,crease(a,3))
 return g
def translucent(d):
 a=clay('suit',d);h=clay('liner',d)
 p=composite(h)
 # Static descriptive overlay of the two assemblies from the same camera.
 a=a.copy();a.putalpha(a.getchannel('A').point(lambda a:.39*a))
 tile(p,0,0,a)
 tile(p,0,0,crease(h,1,(111,209,228)))
 tile(p,0,0,crease(clay('suit',d),2))
 return p
def depth_map(look,m,angle):
 tri,w,z=look.snap(angle,m);alive=tri>=0
 z=z.copy()
 def diff(axis):
    a=z-np.roll(z,1,axis);b=np.roll(z,-1,axis)-z
    return np.where(abs(a)<abs(b),a,b)*look.spec['ppm']*look.factor
 v=np.stack([-diff(1),-diff(0),np.ones_like(z)],axis=2)
 v/=np.linalg.norm(v,axis=2)[:,:,None];raw=np.zeros((*z.shape,4),np.uint8)
 raw[alive,:3]=np.clip((.5+.5*v[alive])*255,0,255)
 raw[alive,3]=255
 return Image.fromarray(raw)
control=R.parent/'rig05/review'
@lru_cache(25)
def former(look,d):
    return Image.open(control/'clay'/look/(d+'.png')).convert('RGBA')
def colors(a,b):
    rgb=np.empty((*a.shape,3),'u1')
    rgb[:]=[35,39,44]
    rgb[a]=[243,163,73];rgb[b]=[81,185,227];rgb[a&b]=[118,126,132]
    return Image.fromarray(rgb)
def cropped(im,box,scale=2,inside=True):
    r=im.width/320
    if inside and im.mode=='RGBA':
        l,t,x,b=np.array(im.getbbox())/r
        assert box[0]<=l<x<=box[2] and box[1]<=t<b<=box[3],(im.size,im.getbbox(),box)
    u,v,x,y=box
    a=im.crop(tuple(round(k*r) for k in box))
    return a.resize((round((x-u)*scale),round((y-v)*scale)),Image.Resampling.LANCZOS)
def contact(look):
    dest=out/'stills'/('01-armor-clay.png' if look=='suit' else '02-vault-clay.png')
    dsize=220 if look=='suit' else 184;step=2*dsize+10
    g=printed(dest,6*step+162,3148,named(look)+'     /     Standing',
        'Matched clay at 2×      ·      Orange missing     /     Blue excess')
    score=read(out/'measurements/standing.json')[look]['views']
    old=read(control/'measurements/standing.json')[look]['views']
    roi=(160-dsize//2,6,160+dsize//2,366)
    for i,d in enumerate(dirs):
        x=120+i*step
        label(g,x+dsize,128,d,24,soft,'Heavy','mm')
        a,pic=mask(d,look);b=np.array(Image.open(out/'measurements/native'/look/(d+'.png')).getchannel('A'))>=128
        assert not (a[:6].any() or a[366:].any() or a[:,:roi[0]].any() or a[:,roi[2]:].any())
        for j,(tag,im) in enumerate((('ART',pic),('05',former(look,d)),('06',clay(look,d)),('Δ',colors(a,b)))):
            y=155+j*730
            if i==0:label(g,61,y+357,tag,24,warm if j==2 else paper,'Heavy','mm')
            slab(g,(x,y,x+dsize*2-1,y+719))
            tile(g,x,y,cropped(im,roi))
        fn=lambda row:row[d]['regions']['all']['iou']
        label(g,x+dsize,3100,'%.2f%%     /     %+.2f pp'%(fn(score),fn(score)-fn(old)),23,paper,'Bold','mm')
    g.save(dest)
def together():
    dest=out/'stills/03-same-pose.png'
    g=printed(dest,2832,1692,'Inside the plates','Armored stance     ·     Same joints and projection     ·     160 px per unit at 1×')
    for i,d in enumerate(dirs):
        x=46+i*458;label(g,x+224,129,d,26,soft,'Heavy','mm')
        for j,img in enumerate((underlay(d),translucent(d))):tile(g,x,162+j*731,cropped(img,(48,6,272,366)))
    label(g,46,1650,'Amber follows the armor. The lower row shows the shell at 39% opacity with the clothed silhouette in blue.',23,soft,'Regular')
    g.save(dest)
def detail():
    dest=out/'stills/04-portrait.png'
    g=printed(dest,1580,700,'Vault 13     /     Face and collar','30°, 90° and 155°    ·    Matte clay')
    for i,d in enumerate([30,90,155]):
        p=clay('human','face-'+str(d))
        tile(g,50+500*i,133,composite(p))
    g.save(dest)
def normals(root,prior):
    group=[]
    for n in ('human','suit'):
        for tag,src in (('05',prior),('06',root)):
            m=Look(src,n,spec=config['turnaround'],factor=3)
            group.append((tag,m,m.bones.solve(read(src/(n+'.json')))[0]))
    dest=out/'measurements/normals.png'
    g=printed(dest,2836,3090,'Surface normals','Red, green and blue show X, Y and depth     ·     Same scale in all views')
    for i,ang in enumerate([6,55,107,168,-71,-125]):
        x=120+i*446
        label(g,x+220,128,str(ang)+'°',24,soft,'Heavy','mm')
        for j,(short,model,m) in enumerate(group):
            y=157+728*j
            if i==0:label(g,61,y+352,short,25,warm if j%2 else paper,'Heavy','mm')
            v=depth_map(model,m,ang)
            tile(g,x,y,cropped(v,(50,6,270,366)))
    g.save(dest)
def details():
    dest=out/'stills/08-shape-details.png'
    g=printed(dest,2328,2096,'Construction     /     Surface details','Drawing     ·     Rig 05     ·     Rig 06       /       Same region at 4×')
    for j,(n,d,region,pos) in enumerate([
        ('human','SE','Neck and chest',(116,24)),('suit','SE','Mask and collar',(128,21)),
        ('human','NE','Sleeve and belt',(117,89)),('suit','NE','Rear housing',(101,40)),
        ('human','NW','Shin and boot',(72,220)),('suit','SW','Knee and return',(142,220))]):
        x=43+(j%2)*1135;y=130+(j//2)*647
        label(g,x,y,named(n)+'    /    '+d+'     ·     '+region,24,paper,'Heavy')
        for i,p in enumerate((supplied(n,d),former(n,d),clay(n,d))):
            a,b=pos
            if n=='suit' and d=='NE':a=98
            field=(a,b,a+92,b+144)
            tile(g,x+i*375,y+30,composite(cropped(p,field,4,False)))
    g.save(dest)
if __name__=='__main__':
    for n in ('human','suit'):contact(n)
    together();detail();details()
    normals(T/'verified',T/'base')
