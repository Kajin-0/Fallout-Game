"""Selected in-game close-ups, bilateral silhouette differences and visibility.

Both detail panes use the same anchor in projected space. The crop follows a
named candidate landmark to show detail. This changes only framing and is
never used by a metric. All masks are separate diagrams.
"""
from argparse import ArgumentParser
from functools import lru_cache
from pathlib import Path
import json
from PIL import Image,ImageDraw,ImageColor
import numpy as np

from reel import page,label,digest,SOFT,STEEL,BAY,WASH,LINE,MINT,GOLD,PAPER,ROSE
from review_io import Reader
from pick_audit import views
from banks_io import HEADINGS


# actor, key, frame, direction, shared detail center, enlargement, remark
PAGES=[
 ('Rifle   /   The supporting hand','IN GAME',[
  ('Metal','huntingRifle/Equip',5,1,'handB',408,'Final support gap fell from 59.61 mm to under 0.001 mm.'),
  ('Leather','huntingRifle/Equip',5,2,'handB',408,'The longest old gap was 62.81 mm on Leather.'),
  ('Jacket','huntingRifle/Equip',5,4,'handB',408,'The last frame uses this suit’s own ready pose. Check the left elbow.')]),
 ('Combat   /   Spear clearance','IN GAME',[
  ('Combat','spear/Thrust',1,1,'elbow5 grip',342,'Look at the cuff behind the grip during the wind-up.'),
  ('Combat','spear/Thrust',3,3,'handB elbow9',295,'The left counterarm turns away from the breastplate.'),
  ('Combat','spear/Thrust',5,1,'handA elbow5',338,'Withdrawal keeps the shaft, timing and contact markers registered.')]),
 ('Combat   /   Low and close','IN GAME',[
  ('Combat','spear/Low',2,2,'grip',412,'The low approach uses the approved shell and spear.'),
  ('Combat','spear/Near',3,3,'elbow9 handB',330,'Check the outside of the counterarm at contact.'),
  ('Combat','spear/Equip',3,0,'grip',362,'A previous reach left the source rectangle and was rejected.')]),
 ('Brow wipe   /   Clearance','REVIEW ONLY',[
  ('Combat','pistol/Sleeve',5,2,'handB',425,'The glove crossed the rigid attachment at keys 5 and 6 in the reconstructed control pose.'),
  ('Metal','pistol/Sleeve',2,3,'handB',410,'The larger cuff needs a wider sweep. The hand still passes in front of the brow.'),
  ('Jacket','pistol/Sleeve',2,2,'handB',390,'A smaller shoulder adjustment clears the same selected triangles.')]),
 ('Stock   /   Right forearm','REVIEW ONLY',[
  ('Vault','huntingRifle/Seat',4,1,'grip handA',382,'The right index surface stays within 9.59 mm of its earlier position over this take.'),
  ('Leather','huntingRifle/Seat',4,2,'grip handA',382,'Watch the elbow sweep around the butt. There is no independent trigger event here.'),
  ('Jacket','huntingRifle/Seat',4,1,'grip handA',382,'The shoulder helps the wrist clear the stock. Metal failed and is absent from this set.')]),
 ('Shaft   /   Braced reach','REVIEW ONLY',[
  ('Vault','spear/Drive',3,1,'handA elbow5',348,'The large torso turn is inherited. A short sleeve section still stretches at this speed.'),
  ('Metal','spear/Drive',0,1,'handA elbow5',295,'The bracer stays away from the shaft. The moving metal still needs a rigid panel study.'),
  ('Leather','spear/Drive',3,2,'handA elbow5',340,'An earlier right forearm turn reached 119°. The selected roll brings it under 93°.')]),
 ('Shaft   /   Return and clearance','REVIEW ONLY',[
  ('Jacket','spear/Drive',2,2,'handB elbow9',342,'This sleeve also needed a separate left elbow swivel.'),
  ('Jacket','spear/Drive',4,1,'handA elbow5',386,'The second trial touched the shaft here. This key retains the clear first solution.'),
  ('Jacket','spear/Drive',8,3,'grip handA',404,'Inspect the final recovery at the original grip center.')]),
 ('T-51b   /   Helmet and shell','REVIEW ONLY',[
  ('T51b','free/PlateKick',6,1,'head',220,'The helmet follows the rigid chest in the study. The old game sprite is the visual comparator.'),
  ('T51b','free/Duck',2,2,'head',275,'The collision screen covers selected collar and shell triangles.'),
  ('T51b','free/PlatePunch',3,1,'handA elbow5',226,'Check the upper arm across the chest. The large pauldron can still obscure the neck.')]),
 ('Stride   /   Contact trade-offs','REVIEW ONLY',[
  ('Peasant','free/Pace',1,1,'bootA bootB',260,'Two planted groups, shorter travel. Source overlap fell. Keep the existing game walk.'),
  ('Peasant','free/Pace',5,4,'bootA bootB',260,'These steps use the Peasant rig and its stooped torso. The study clock is shorter.'),
  ('T51b','free/Pace',3,1,'bootA bootB',256,'Heavy boots use a separate stride. Compare floor and shadow near the leading foot.')]),
]


def rgb(hexcolor):return ImageColor.getrgb(hexcolor)


def overlay(l,r):
    a=np.asarray(l.getchannel('A'))>105
    b=np.asarray(r.getchannel('A'))>105
    shade=np.empty((*a.shape,3),'B')
    shade[:]=rgb(WASH)
    shade[a&b]=rgb('#586d76')
    shade[a&~b]=rgb(GOLD)
    shade[b&~a]=rgb(MINT)
    return Image.fromarray(shade),[int(v.sum()) for v in [a&~b,a&b,b&~a]]


def panel(canvas,im,x,y):
    if im.mode=='RGBA':canvas.paste(im,(x,y),im)
    else:canvas.paste(im,(x,y))


class Gallery:
    def __init__(self,root):
        self.root=root
        self.db=Reader(root/'review/Inspector')
        self.out=root/'review/Details'
        self.out.mkdir(exist_ok=True,parents=True)
        self.index=[]

    @lru_cache(1)
    def takes(self,stage,actor):
        return json.loads((self.root/'masters'/stage/actor/'takes.json').read_text())

    def save(self,im,title,rows):
        file=self.out/('%02d - '%(len(self.index)+1)+title.replace('   /   ',' - ')+'.png')
        im.save(file,compress_level=3)
        with Image.open(file) as check:
            if check.size!=(1536,864) or check.tobytes()!=im.tobytes():raise ValueError('Render error')
        self.index.append(dict(file=file.name,title=title,sha256=digest(file),rows=rows))
        print(file.name,flush=True)

    def detail(self,title,scope,cases):
        pic=page(title,scope+'    /    PAIRED DETAIL','Gold  ·  earlier only      Mint  ·  new only      Slate  ·  both')
        pen=ImageDraw.Draw(pic)
        for x,s,c in [(48,'ACTOR AT 148',SOFT),(362,'PRE-A01',GOLD),(739,'A01',MINT),(1116,'MASK OVERLAP',SOFT)]:
            label(pen,x,124,s,15,c,'mono')
        records=[]
        for j,(a,k,i,d,keys,s,note) in enumerate(cases):
            y=145+j*232
            rec=self.db.tracks[a,k]
            earlier=self.db.rows(a,k,'pre')[i][d]
            current=self.db.rows(a,k,'new')[i][d]
            if rec['study']:
                source='reach-v3' if k in ('huntingRifle/Seat','spear/Drive') else 'supplement-6'
            else:source='collection-5'
            meta=self.takes(source,a)[k]['meta'][i]
            point=np.mean([meta['points'][tag] for tag in keys.split()],axis=0)
            center=views(meta.get('elevation',22.5))[d]@point
            ox,oy=np.array([182.,91.])-s*center
            small=Image.new('RGBA',(302,182))
            ppm=self.db.actors[a]['ppm148']
            rect=self.db.paint(small,current,ppm,151,146,True)
            if not small.getbbox():raise ValueError('Missing full view')
            pen.rectangle((48,y,349,y+181),fill=BAY)
            panel(pic,small,48,y)
            pair=[]
            for x,c in [(362,earlier),(739,current)]:
                im=Image.new('RGBA',(365,182))
                self.db.paint(im,c,s,ox,oy,False)
                if not im.getbbox():raise ValueError((a,k,i,keys,'Empty detail'))
                pen.rectangle((x,y,x+364,y+181),fill=BAY)
                panel(pic,im,x,y)
                pair.append(im)
            diagram,coverage=overlay(*pair)
            panel(pic,diagram,1116,y)
            left=f'{a}   /   {HEADINGS[d]}   /   {i:02d}'
            label(pen,48,y+204,left,17,PAPER,'strong',limit=299)
            label(pen,362,y+204,note,16,SOFT,limit=983)
            label(pen,1482,y+204,str(s)+' px/m',14,STEEL,'mono','rm')
            records.append(dict(actor=a,key=k,index=i,d=d,point=point.tolist(),display_ppm=ppm,
                                detail_ppm=s,origin=[ox,oy],coverage=coverage,note=note))
        self.save(pic,title,records)

    def hidden(self):
        title='Wipe   /   The far arm'
        pic=page(title,'VISIBILITY    /    DEPTH TEST','Mint  ·  left sleeve and hand      Gold  ·  pistol')
        pen=ImageDraw.Draw(pic)
        for x,s in [(48,'SUBJECT'),(278,'EAST  /  STUDY'),(573,'EAST  /  DEPTH'),(867,'WEST  /  DEPTH'),(1161,'ZERO VISIBLE PIXELS')]:
            label(pen,x,129,s,15,SOFT,'mono')
        notes=[]
        path=self.root/'metrics/occlusion-v2'
        for j,a in enumerate(['Combat','Metal','Jacket']):
            top=151+206*j
            record=json.loads((path/(a+'.json')).read_text())
            clip=record['takes']['pistol/Sleeve']
            frame=clip['frames'][0]
            label(pen,48,top+40,a,25,PAPER,'strong')
            label(pen,48,top+79,'SEATED   /   00',15,GOLD,'mono')
            label(pen,48,top+113,'Review study',16,SOFT)
            mask=np.asarray(Image.open(path/(a+'-0.png')))
            if mask.shape!=(768,4608):raise ValueError('Heading index')
            evidence=[]
            for d,x in [(1,573),(4,867)]:
                img=mask[270:449,768*d+248:768*d+520]
                layer=np.empty((*img.shape,3),'B')
                for tag,shade in enumerate([BAY,'#506470','#90a1aa',MINT,'#c8d5d9','#baffec',GOLD,STEEL,STEEL]):
                    layer[img==tag]=rgb(shade)
                panel(pic,Image.fromarray(layer),x,top)
                counts=frame['classes'][d]['parts']
                measured=[sum(counts[k][v] for k in ['armL','handL']) for v in ('visible','all')]
                if measured[1]<=0 or (d==1)!=(measured[0]==0):raise ValueError((a,d,measured))
                evidence.append(measured)
                label(pen,x+138,top+192,'%d / %d px'%tuple(measured),13,MINT,'mono','mm')
            body=Image.new('RGBA',(272,179),BAY)
            self.db.paint(body,self.db.rows(a,'pistol/Sleeve','new')[0][1],128,136,242,False)
            panel(pic,body,278,top)
            for i,(index,heading) in enumerate(clip['armL_hidden']):
                label(pen,1161,top+33+i*45,'%s   /   Key %02d'%(heading,index),18,ROSE,'mono')
            notes.append(dict(actor=a,hidden=clip['armL_hidden'],sleeve_and_hand=evidence))
        label(pen,48,797,'The left sleeve and hand exist in the rig. The torso can hide both from the east.',23,PAPER,'strong')
        label(pen,48,831,'Counts cover the full projected segment before and after depth testing. The crops show the upper body. A clear mesh test alone cannot guarantee readability.',16,SOFT,limit=1430)
        self.save(pic,title,notes)


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    o=p.parse_args()
    g=Gallery(o.root)
    for item in PAGES:g.detail(*item)
    g.hidden()
    (o.root/'evidence/detail-pages.json').write_text(json.dumps(g.index,indent=1)+'\n')
