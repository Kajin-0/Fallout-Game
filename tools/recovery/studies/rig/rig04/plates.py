"""Static evidence accompanying the review. The original comparison uses
the full supplied drawing. Only the two residual rows use the locked matte."""
from diagnostics import *
from panels import font,views,BG,ACC,TEXT,MID
from PIL import ImageOps
from functools import lru_cache
DARK=(27,28,31)
NEAR=Image.Resampling.NEAREST
LIGHT=(222,224,219)
AMBER=(249,151,86)
BLUE=(78,168,223)
def header(filename,w,h,headline,detail):
    pic=Image.new('RGB',(w,h),DARK);d=ImageDraw.Draw(pic)
    def word(x,y,s,sz=25,c=TEXT,weight='Semibold',anchor='lt'):
        d.text((x,y),s,anchor=anchor,fill=c,font=font(sz,weight))
    word(60,42,headline,44,TEXT,'Bold')
    word(w-60,54,'LAST DRAW     /     RIG 04',23,ACC,'Heavy','rt')
    word(60,109,detail,25,MID,'Regular')
    return pic,d,word
def legend(draw,word,w,y,stand=False):
    for i,(c,label) in enumerate([(AMBER,'Drawing only'),(BLUE,'Render only'),((127,134,133),'Overlap')]):
        x=60+253*i
        draw.rectangle((x,y,x+25,y+25),fill=c);word(x+40,y+2,label,23)
    word(w-60,y+2,'Bright dots show the most reliable surface marks. Muted dots show approximate positions.' if stand else
         'All mask scores use the native alpha ≥ 128 test. The first row includes the supplied shadow.',23,MID,'Regular','rt')
def paste(pic,img,x,y,w,h,box=None,sharp=False):
    if box:
        fac=img.width/320
        img=img.crop(tuple(round(q*fac) for q in box))
    img=img.resize((w,h),NEAR if sharp else Image.Resampling.LANCZOS)
    if img.mode=='RGBA':
        bg=Image.new('RGB',img.size,BG)
        bg.paste(img,(0,0),img);img=bg
    pic.paste(img,(x,y))
def geometry(work,out):
    w,h=440,736
    W=120+6*w+5*14;H=237+(h+58)*4+78
    pic,d,word=header(out,W,H,'T-51b    /    Shape and light','Identical orthographic scale and floor marks across the four rows. The mask rows exclude the original ground shadow.')
    for i,(k,label) in enumerate(views):
        x=60+i*(w+14)
        word(x,176,k,26,ACC,'Bold');word(x+62,176,label,26,MID)
    data=R/'data/standing'
    rows=[('01','Original motion study    /    silhouette and surface marks',data/'old-overlay.png'),
          ('02','Rig 04    /    silhouette and surface marks',data/'new-overlay.png'),
          ('03','Rig 04    /    clay material on all 536 parts',work/'fixed/clay'),('04','Rig 04    /    finished materials',work/'fixed/hi')]
    for j,(number,name,src) in enumerate(rows):
        y=219+j*(h+58)
        d.line((60,y,W-60,y),fill=(88,88,88),width=1)
        word(60,y+16,number,24,ACC,'Heavy');word(113,y+16,name,24)
        for i,(k,label) in enumerate(views):
            x=60+i*(w+14)
            if j<2:tile=Image.open(src).crop((320*i,368,320*i+320,736))
            else:tile=Image.open(src/(k+'.png'))
            paste(pic,tile,x,y+56,w,h,(50,0,270,368),j<2)
    legend(d,word,W,H-60,True)
    pic.save(out);pic.thumbnail((1500,1620));pic.save(work/'clay-sheet.png')
def drawings(k):
    # First warp is solely the archival coordinate transform, on the original.
    # Pole and bone error measurements always use the unedited native PNG.
    u=registered(k);im=Image.new('RGB',(320,272),u.getpixel((9,33)))
    fac=202./137
    im.paste(u.resize((round(104*fac),round(148*fac)),NEAR),(round(160-52*fac),round(245-134*fac)))
    return im
def delta(k,im):
    a=mask(ref(k)[0]);b=mask(im)
    rgb=np.zeros((272,320,3),np.uint8);rgb[:]=[31,33,36]
    rgb[a]=AMBER;rgb[b]=BLUE;rgb[a&b]=[127,134,133]
    return Image.fromarray(rgb)
@lru_cache(None)
def native(k):
    x=(int(k[-1])-1)*320;y=BEARINGS.index(k[:-1])*272
    return Image.open(C/'native.png').crop((x,y,x+320,y+272))
def comparison(work,out):
    score=read(C/'score.json')
    columns=['NE1','NE7','E3','W3','SE3','SE6','SE7','SE8','SE1','W5']
    w,h=400,480;gap=13
    W=120+len(columns)*w+(len(columns)-1)*gap;H=260+(h+58)*5+78
    pic,d,word=header(out,W,H,'T-51b    /    Walk and residuals','Matched headings and key instants at the locked scale. The numbers show silhouette overlap for the previous and current 3D rigs.')
    for i,k in enumerate(columns):
        x=60+i*(w+gap);word(x,176,k,34,ACC,'Bold')
        rate='%.2f%%    →    %.2f%%'%tuple(100*score['locked'][f]['byKey'][k] for f in ('rig03','rig04'))
        word(x+w,183,rate,26,LIGHT,'Regular','rt')
    for j,name in enumerate(['Original walk-detail.webp    /    opaque crop','Rig 03    /    previous 3D render','Rig 04    /    reopened 3D render','Rig 03    /    residual against the original','Rig 04    /    residual against the original']):
        y=233+j*(h+58)
        d.line((60,y,W-60,y),fill=(88,88,88),width=1);word(60,y+16,'%02d'%(j+1),24,ACC,'Heavy');word(113,y+16,name,24)
        for i,k in enumerate(columns):
            x=60+i*(w+gap)
            if j==0:tile=drawings(k)
            else:
                tile=frame('rig',k) if j in (1,3) else native(k)
                if j>=3:tile=delta(k,tile)
            paste(pic,tile,x,y+56,w,h,(60,32,260,272),True)
    legend(d,word,W,H-67);pic.save(out)
    pic.thumbnail((1960,1580));pic.save(work/'walk-sheet.png')
if __name__=='__main__':
    temp=Path(sys.argv[1]);geometry(temp,C/'Geometry.png');comparison(temp,R/'review/stills/Walk-comparison.png')
