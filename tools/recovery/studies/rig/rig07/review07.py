"""Composites for visual review. All images stay registered about the fixed pivot."""
from stage07 import *
from boards import face,label,slab,tile,hairline
from PIL import ImageFilter,ImageDraw
from scipy.spatial import ConvexHull
from ground import support_vertices
import motion
ink='#10161a';body='#272b30';warm='#f4bd65';paper='#f4f1e8';quiet='#acb9bc';border='#40484b';aqua='#84d6c9'
M=C/'metrics';stills=C/'stills';master=T/'verified'
native=old/'measurements';headings=['Supplied','Rig 06','Rig 07']
@lru_cache(180)
def png(path):
 with Image.open(path) as im:return im.convert('RGBA')
@lru_cache(6)
def art(d):
 m,q=mask(d,'human')
 q.putalpha(Image.fromarray(m.astype('uint8')*255))
 return q
@lru_cache(1)
def oldwalk():return png(native/'walk/human-native.png')
def still(d,col,gray=False,high=False):
 q=[art(d),png((native/'native/human' if gray else T/'control')/(d+'.png')),png((C/'clay' if gray else T/'S3/study' if high else C/'frames/standing')/(d+'.png'))][col]
 return q if high else q.resize((320,368),Image.Resampling.LANCZOS)
@lru_cache(192)
def frame(k,col,high=False):
 d=k[:-1];i=int(k[-1])-1
 if not col:return src(k)
 if col==1:
    if high:return png(old/'frames/human'/d/('%02d.png'%(i*2)))
    x=320*i;y=368*dirs.index(d);return oldwalk().crop((x,y,x+320,y+368))
 return png((T/'output/large' if high else C/'frames/walk')/(k+'.png'))
@lru_cache(1)
def feet():return [support_vertices(master,'human',s,b)[0] for s in 'RL']
def shadow(matrix3,d,ppm=179):
 # Separate, transparent contact pass from the low points of each boot.
 out=Image.new('RGBA',(320,368));draw=ImageDraw.Draw(out)
 R=matrix(d,dict(ppm=ppm,floor=[160,326]))
 for v in feet():
    P=skin(v,matrix3)
    xy=P[:,:2]@R[:2,:2].T+[160,326]
    for h,value in [(.195,37),(.092,65),(.052,99),(.023,140),(.007,184)]:
        p=xy[P[:,2]<h]
        if len(p)>2 and np.linalg.matrix_rank(p-p.mean(0))==2:
            draw.polygon([tuple(v) for v in p[ConvexHull(p).vertices]],fill=(6,8,9,value))
 return out.filter(ImageFilter.GaussianBlur(2.05))
def shade():
 p=C/'shadows';p.mkdir(exist_ok=True)
 mat=np.load(master/'human/held.npy')
 for d in dirs:
    shadow(b.solve(read(data/'human-fit.json')['pose'])[0],d,170).save(p/(d+'.png'))
    for i,m in enumerate(mat):shadow(m,d).save(p/(d+str(i+1)+'.png'))
def board(size,num,name,sub):
 p=Image.new('RGB',size,ink)
 label(p,36,39,'LAST DRAW     /     07',22,warm,'Heavy')
 hairline(p,266,23,266,56,border,2)
 label(p,299,39,name,29,paper,'Heavy')
 label(p,p.width-35,40,num,25,quiet,'Bold','rm')
 label(p,36,80,sub,18,quiet)
 hairline(p,35,107,p.width-35,107,border)
 return p
def portrait():
 z=read(M/'standing.json')
 p=board((1596,1680),'01     /     03','Vault 13     •     Standing','Six registered views at 170 px per unit. Each column uses the same ground origin. The lower row shows the fitted surface in clay.')
 for i,d in enumerate(dirs):
    x=38+i*255
    label(p,x+120,137,d,21,quiet,'Heavy','mm')
    for j in range(4):
        y=164+j*375
        if not i:
            label(p,x,y+140,['Art','06','07','Clay'][j],16,warm if j==2 else quiet,'Black')
        q=still(d,min(j,2),j==3)
        slab(p,(x+38,y,x+241,y+367),body)
        tile(p,x+38,y,q.crop((58,0,262,368)))
        if j==2:label(p,x+230,y+15,'%.1f%%'%z['views'][d]['iou'],14,warm,'Bold','rm')
 p.save(stills/'01-standing.png')
def contact():
 w=read(M/'walk.json');oldscore=read(data/'control.json')['walk']
 p=board((2212,2446),'02     /     03','Walk     •     All 48 drawings','Rig 07 in color at 179 px per unit. Read across each direction. Labels give overlap with the supplied pose and change from Rig 06 in points.')
 for i in range(8):
    x=104+i*259;label(p,x+118,138,'%02d      %03d ms'%(i+1,i*80),20,quiet,'Bold','mm')
    for j,d in enumerate(dirs):
        k=d+str(i+1);y=166+j*375
        if i==0:label(p,39,y+174,d,21,warm,'Heavy')
        f=frame(k,2);rect=(33,2,287,366)
        l,t,r,h=f.getbbox();assert l>=33 and r<=287 and h<=366 and t>=2
        slab(p,(x,y,x+253,y+364),body)
        tile(p,x,y,png(C/'shadows'/(k+'.png')).crop(rect));tile(p,x,y,f.crop(rect))
        s=w['cells'][k]['iou'];delta=s-oldscore['cells'][k]['iou']
        label(p,x+14,y+22,'%.2f%%'%s,15,paper)
        label(p,x+239,y+22,'%+.2f'%delta,15,aqua if delta>0 else warm,'Bold','rm')
 p.save(stills/'02-walk.png')
def details():
 p=board((1876,1270),'03     /     03','Native detail     •     Face, hands and contact','One image pixel per source or render pixel. Columns repeat in the same order. The lower strip isolates the heel and toe arcs.')
 for i,d in enumerate(dirs):
    x=45+i*302
    label(p,x+144,142,d,23,warm,'Bold','mm')
    for j in range(3):
        col=x+j*97
        label(p,col+46,177,['Art','06','07'][j],16,paper,'Bold','mm')
        im=still(d,j);marks=read(data/'control.json')['standing']['views'][d]['points']
        for r,(tag,y,h) in enumerate([('hair',204,93),('wrist',310,116),('heel',439,114)]):
            cx=160 if tag=='hair' else marks[tag]['art'][0]
            cy={'hair':67,'wrist':193,'heel':309}[tag]
            slab(p,(col,y,col+93,y+h),body)
            tile(p,col,y,im.crop((cx-47,cy-h//2,cx+47,cy-h//2+h)))
 hairline(p,38,596,p.width-38,596,border)
 for i,k in enumerate(['SW4','NW6','NE4','NW8','NE2','W8']):
    x=44+(i%3)*605;y=639+(i//3)*301
    label(p,x,y,k,21,warm,'Heavy')
    for j in range(3):
        pos=x+j*194
        label(p,pos+94,y,headings[j],17,paper,'Bold','mm')
        slab(p,(pos,y+27,pos+188,y+238),body)
        tile(p,pos,y+27,frame(k,j).crop((66,156,254,368)))
 p.save(stills/'03-detail-1to1.png')
def grid_compare():
 # Full native reference and control atlases. No external requests in the viewer.
 for j,tag in enumerate(['art','06','07']):
    p=Image.new('RGBA',(9*320,6*368))
    for r,d in enumerate(dirs):
        for i in range(9):p.paste(still(d,j) if i==0 else frame(d+str(i),j),(i*320,r*368))
    p.save(C/('atlas-'+tag+'.png'))
def html():
 w=read(M/'walk.json');z=read(M/'standing.json');old=read(data/'control.json')
 info={}
 for k in dirs+keys:
    scores=[(j['views'][k] if k in dirs else j['cells'][k])['iou'] for j in ([old['standing'],z] if k in dirs else [old['walk'],w])]
    info[k]=[round(s,2) for s in scores]
 (C/'index.html').write_text((HOME/'viewer.html').read_text().replace('@@DATA@@',json.dumps(info)))
if __name__=='__main__':
 stills.mkdir(exist_ok=True)
 shade();portrait();contact();details();grid_compare();html()
