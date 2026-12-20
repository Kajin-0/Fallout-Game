"""Open the finished runtime rectangles at a common scale."""
from fit10 import *
from collections import defaultdict
def plates(skin,w):
 a=json.loads((O/(skin+'-'+w+'-run.json')).read_text())
 out={};page=None;im=None
 for k,rows in enumerate(a['frames']):
  for d,(path,x,y,W,h,u,v,*_) in enumerate(rows):
   if path!=page:im=Image.open(path).convert('RGBA');page=path
   out[d,k]=(im.crop((x,y,x+W,y+h)),u,v,191.25 if skin=='Vault' else 123 if skin=='T51b' else 127.5)
 return out
def bench():
 out=Image.new('RGB',(7*296,7*270),'#494943')
 for j,name in enumerate(skins):
  for i,w in enumerate(carries):
   d,k=[(2,5),(1,7),(0,14),(3,11),(1,6),(2,16),(1,13)][i]
   b=Image.new('RGBA',(296,270),'#434641' if (j+i)%2 else '#555552')
   im,u,v,r=plates(name,w)[d,k]
   place(b,im,A([146,237])-A([u,v])*118/r,118/r)
   text(b,(4,1),name+' / '+w,13)
   out.paste(b,(i*296,j*270))
 out.save(F/'outfits.jpg',quality=94,subsampling=0)
def grid():
 for d in range(6):
  tile=Image.new('RGB',(248*5,258*2),'#4c4844')
  for k in range(10):
   b=canvas(None,d,k,H[k],True)
   g=ImageDraw.Draw(b)
   for x in range(0,248,20):
    for y in range(0,258,20):
     g.point((x,y),fill=(255,210,115,255))
     if x==0 and y%40==0:text(b,(x,y),str(y),10)
     if y==0 and x%40==0:text(b,(x,y),str(x),10)
   text(b,(7,17),str(k))
   tile.paste(b,(k%5*248,k//5*258),b)
  tile.save(O/(names[d]+'-ref.png'))
def data(skin):
 return json.loads((F/(skin+'-run.json')).read_text())
samples=data('Vault')['free']
H=[samples[i]['points']['belt'][2] for i in range(0,20,2)]
if __name__=='__main__':
 grid()
 b=plates('Vault','free')
 scores=plan('compare',{(d,k):b[d,k*2] for d in range(6) for k in range(10)},H)
 (F/'iou.json').write_text(json.dumps(scores.round(5).tolist()))
 bench()
