"""Walk registration from annotated points in the supplied source only."""
from calibrate import *

names='belt ear shoulder elbow wrist farWrist knee ankle heel toe farKnee farAnkle farHeel farToe'.split()
def notes():
 rows={}
 for l in (R/'data/walk-vault.txt').read_text().splitlines():
    if not l or l.startswith('#'):continue
    name,*vals=l.split()
    n=name[:-1] in dirs[:3]
    row=rows[name]={}
    for label,value in zip(names,vals,strict=True):
        if value=='0':continue
        a,b=map(int,value.split(','))
        if label!='belt':
            far=label.startswith('far')
            label=label.replace('far','').lower()+('R' if n!=far else 'L')
        row[label]=np.array([a,b])
 return rows
def relative():
 """3D relative to belt in reference pixels. Every pair is annotated independently."""
 marks=notes();data=[]
 for i in range(8):
    dic={}
    for feature in ('ear','shoulder','elbow','wrist','knee','ankle','heel','toe'):
        for s in ['R','L']:
            a=[];b=[]
            for d in dirs:
                row=marks[d+str(i+1)]
                if feature+s in row:
                    a.extend(mat(d,1));b.extend(row[feature+s]-row['belt'])
            if len(b)<4:continue
            V=np.linalg.lstsq(a,b,rcond=None)[0]
            dic[feature+s]=V
    data.append(dic)
 return data
def printrel():
 data=relative()
 print('scene px')
 for f in data[0]:
    print(f,' '.join(','.join(map(str,np.rint(e[f]).astype(int))) if f in e else '--' for e in data))


def source_walk():
 a=Image.open(motion)
 ret={}
 for d in dirs:
    for i,box in enumerate(walk[d]):
        p=a.crop(box);npix=np.asarray(p.getchannel('A'))
        L,n=nd.label(npix>=128,np.ones((3,3)))
        c=1+np.argmax(np.bincount(L.ravel())[1:]);m=L==c
        assert np.ptp(np.where(m)[0])+1==box[3]-box[1]
        p.putalpha(Image.fromarray((npix*(L==c)).astype('uint8')))
        ret[d+str(i+1)]=p,box[0]-i*220
 return ret
def guide():
 tiles=source_walk()
 for d in dirs:
    b=Image.new("RGB",(220*2*4,334*2*2),(44,44,49))
    for i,(l,t,r,h) in enumerate(walk[d]):
        tile,x=tiles[d+str(i+1)]
        im=Image.new("RGB",(220,334),(39,41,48));im.paste(tile,(x,0),tile)
        image=im.resize((440,668));draw=ImageDraw.Draw(image,'RGBA')
        for u in range(0,220,10):
            draw.line((u*2,0,u*2,667),fill=(183,191,205,55 if u%20 else 81))
            if not u%20:
                for v in [0,277,642]:draw.text((u*2+2,v+1),str(u),font=font(12),fill='orange')
        for v in range(0,330,10):
            draw.line((0,v*2,439,v*2),fill=(183,191,205,55 if v%20 else 81))
            if not v%20:
                for u in [5,411]:draw.text((u,v*2+2),str(v),font=font(12),fill='orange')
        draw.text((8,30),d+str(i+1),font=font(17));b.paste(image,(i%4*440,i//4*668))
    b.save(T/(d+'-guide.png'))
def freeze():
 marks=notes();tiles=source_walk()
 data=relative()
 step=[];origins={};landmarks={};floor=[160,326]
 # Highest support inferred independently for each instant from the two heel/toe pairs.
 heights=np.rint([-min(c[name+s][2] for name in ('heel','toe') for s in 'RL') for c in data]).astype(int)
 for i in range(8):
    for d in dirs:
        key=d+str(i+1);l,t,_,b=walk[d][i]
        local=np.array([220*i,t])
        origins[key]=(local+marks[key]['belt']+[0,round(heights[i]*np.cos(np.pi/8))]).tolist()
        pt=np.array(floor)-origins[key]+local
        landmarks[key]={n:(p+pt).tolist() for n,p in marks[key].items()}
        tile=Image.new('1',(320,368))
        tile.paste(Image.fromarray(np.asarray(tiles[key][0].getchannel('A'))>=128),tuple(pt+[l-i*220,0]))
        f=R/'data/registered/walk';f.mkdir(exist_ok=True,parents=True);tile.save(f/(key+'.png'))
        assert tile.getbbox()[3]<368 and tile.getbbox()[1]>0,(key,pt,tile.getbbox(),marks[key])
 dr=dict(width=320,height=368,ppm=179,floor=floor,origins=origins,
  method="The atlas packs silhouettes, supplying no ground pivots. Annotate a belt center behind the visible yellow wrap, below the navel. Recover relative heel/toe positions by least squares across the six drawings at each instant. The lowest end sets that phase's common inferred floor under the belt. Whole-pixel source translations only. At the highest poses ≈196 px from floor to belt and ≈128 px more to crown along vertical, 324/1.82 ≈178. Choose 179 px/unit (about ±4) in light of a flexed stance. No per-pose scales or silhouette alignment in scoring. Allow ±3–6 px center/pivot uncertainty and ±5–9 px for interpreted landmarks. Centers approximate at cuff and boot overlaps. Columns 3 and 7 are right and left heel lead, respectively. NW1 and NW2 cut the image edge. Retain all observed pixels in the main score.",
   beltHeightsPx=heights.tolist(),estimatedCentersPx=[{k:v.round(3).tolist() for k,v in c.items()} for c in data],points=landmarks)
 save(R/'data/walk.json',dr)
 print('Belt',heights)
 printrel()
if __name__=='__main__':
 if '--guide' in sys.argv:guide()
 freeze()
