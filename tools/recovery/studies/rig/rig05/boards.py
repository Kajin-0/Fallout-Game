"""Reference margins, six-view contact prints, depth and surface readings.
All alpha edges come from clay or an independent triangle ray test."""
from lens import *
from functools import lru_cache
out=Path(os.getenv('RIG05_REVIEW',str(R/'review')))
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
 label(g,48,50,'05',23,warm,'Black')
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
def normals(root,prior):
 ref=Look(prior,'suit',factor=3)
 a=Look(root,'suit',factor=3);h=Look(root,'human',spec=config['turnaround'],factor=3)
 seq=[('04',ref,np.load(prior/'standing.npy')),('05',a,a.bones.solve(read(root/'suit.json'))[0]),
      ('V13',h,h.bones.solve(read(root/'human.json'))[0])]
 dest=out/'measurements'/'normals.png'
 g=printed(dest,2872,2374,'Surface normals','X, Y and depth   /   red, green and blue      •      Same scale in every view')
 for i,ang in enumerate([6,55,107,168,-71,-125]):
    x=135+i*451
    label(g,x+221,129,str(ang)+'°',25,warm,'Heavy','mm')
    for j,(short,model,m) in enumerate(seq):
        y=159+732*j
        if i==0:label(g,44,y+346,short,24,warm)
        v=depth_map(model,m,ang)
        tile(g,x,y,cliptile(v,(214,348),14),(442,719))
 g.save(dest)
def contact(look):
 suit=look=='suit';w=6*402+148;nr=4 if suit else 3
 dest=out/'stills'/('01-armor-clay.png' if suit else '02-vault-clay.png')
 g=printed(dest,w,204+nr*713,named(look)+'    /    standing','Fixed projection       •       Orange missing      /      Blue excess')
 scores=read(out/'measurements/standing.json')[look]['views']
 for i,d in enumerate(dirs):
    x=114+i*402
    label(g,x+196,128,d,26,soft,'Heavy','mm')
    a,pic=mask(d,look);b=np.array(Image.open(out/'measurements/native'/look/(d+'.png')).getchannel('A'))>=128
    v=np.zeros((*a.shape,3),'u1');v[:]=[35,39,44];v[a]=[243,163,73];v[b]=[81,185,227];v[a&b]=[118,126,132]
    pics=[('ART',pic)]
    if suit:pics.append(('04',clay('rig04',d)))
    pics.extend([('05',clay(look,d)),('Δ',Image.fromarray(v))])
    for j,(tag,im) in enumerate(pics):
        top=157+j*713
        if not i:label(g,46,top+350,tag,23,warm,'Black','mm')
        slab(g,(x,top,x+394,top+700));tile(g,x,top,cliptile(im),(394,700))
    label(g,x+196,g.height-26,'%.2f%%'%scores[d]['regions']['all']['iou'],22,paper,'Bold','mm')
 g.save(dest)
def together():
 dest=out/'stills/03-same-pose.png'
 g=printed(dest,2792,1704,'Inside the plates','Clothed at the armored stance      /      Amber shell outline      •      160 px per unit at 1×')
 for i,d in enumerate(dirs):
    x=46+i*451;label(g,x+221,129,d,26,soft,'Heavy','mm')
    tile(g,x,162,cliptile(underlay(d),(208,348),14),(441,738))
    tile(g,x,915,cliptile(translucent(d),(208,348),14),(441,738))
 label(g,46,1678,'The lower row shows the shell at 39% opacity. The blue line follows the same clothed mesh throughout.',20,soft,'Regular')
 g.save(dest)
def detail():
 dest=out/'stills/04-portrait.png'
 g=printed(dest,1632,695,'Vault 13    /    portrait','Clothed clay       •       30°, 90° and 155°')
 for i,d in enumerate([30,90,155]):
    p=clay('human','face-'+str(d))
    tile(g,50+514*i,133,composite(p),(504,529))
 g.save(dest)
def basics():
 for n in ['suit','human']:contact(n)
 together();detail()
if __name__=='__main__':
 if len(sys.argv)>1:normals(*[Path(d) for d in sys.argv[1:3]])
 else:basics()
