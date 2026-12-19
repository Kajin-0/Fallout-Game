"""Measure the change from existing unarmed stand into the first long-gun draw cell."""
from review import *
results={}
for skin in 'Vault Leather Jacket Metal Combat Peasant T51b'.split():
 im=Image.open('art/shift-'+skin+'.webp')
 w=im.width//(9 if skin in ['T51b','Peasant'] else 17);h=im.height//6
 cells=json.load(open(O/(skin+'-table.json')))['huntingRifle/Equip'][0]
 rows=[]
 def bounds(image):return image.getchannel('A').point(lambda x:255 if x>=96 else 0).getbbox()
 for d,r in enumerate(cells):
  old=bounds(im.crop((0,d*h,w,(d+1)*h)))
  new=bounds(tile(r))
  # Same h=232.5 in castFrame; unarmed uses a 368 x h/310 source extent.
  change=round((new[3]-new[1])/((old[3]-old[1])*276/h)*100-100,3)
  dy=round((new[3]-r[6])-(old[3]*276/h-244.5),3)
  rows.append(dict(heading=names[d],heightChangePercent=change,soleDeltaPx=dy))
  assert abs(change)<1 and abs(dy)<1
 results[skin]=rows
(F/'scale.json').write_text(json.dumps(results,indent=2))
