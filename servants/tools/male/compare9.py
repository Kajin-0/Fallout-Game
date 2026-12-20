"""Gameplay-resolution checks across the decoded action banks."""
from fit9 import *
def legacy():
 out=Image.new('RGBA',(1320,8*207),'#675f58')
 idx=0
 for kind,n,columns in [('shift',17,[0,3,11]),('punch',10,[3,4]),('kick',16,[4,6,10]),('react',21,[1,8,14,20]),('interact',20,[4,13]),('gun',33,[6,12,18,25,28,30])]:
  pair=[Image.open(p/'art'/(kind+'-Vault.webp')).convert('RGBA') for p in (Path(os.environ['W8']),Path('.'))]
  for c in columns:
   for i,im in enumerate(pair):
    w,h=im.width//n,im.height//6
    d=[2,1,3,0,4,5][idx%6]
    a=im.crop((c*w,d*h,(c+1)*w,(d+1)*h))
    x,y,u,v=a.getchannel('A').getbbox()
    area=Image.new('RGBA',(219,206),'#69645d')
    scale=min(211/(u-x),170/(v-y),1.1)
    place(area,110-(x+u)*scale/2,198-v*scale,a,scale)
    text(ImageDraw.Draw(area),(4,2),f'{kind} {c}   {names[d]}   R{8+i}',14)
    out.alpha_composite(area,(idx%6*220,idx//6*414+207*i))
   idx+=1
 out.convert('RGB').save(F/'classic.jpg',quality=95)
def check():
 clips=[('pistol/High',[2,3,4]),('pistol/Low',[2,3]),('huntingRifle/Idle',[2,6,10]),('huntingRifle/Fire',[1]),('smg10/Fire',[1,4]),('spear/Thrust',[3]),('spear/Throw',[4]),('body/Climb',[3]),('body/Forward',[3,5]),('body/Prone',[0]),('body/Back',[3,9]),('body/Supine',[0]),('body/RiseBack',[7,14]),('body/RiseChest',[3,6]),('body/Chest',[3,7,10,14,18]),('body/Chunk',[4,13,16,21])]
 layers=json.load(open(O/'Vault-layers.json'))
 out=Image.new('RGBA',(5*326,7*222),'#69635a');i=0
 for k,ids in clips:
  for j in ids:
   d=[2,1,3,0,4,5][i%6];p=k+':'+str(j)
   if k.startswith('body/'):d=1 if i%2 else 4
   data=frame(table[k][j][d])
   im,x,y,ppm=data
   crop=Image.new('RGBA',(324,220),'#746d63')
   a=min(105,304*ppm/im.width,191*ppm/im.height)
   px=162+(x-im.width/2)/ppm*a;py=117+(y-im.height/2)/ppm*a
   stain(crop,k,j,d,px,py,a/127.5)
   for layer in ['shadows','base','lights']:
    if layer=='base':paint(crop,px,py,data,a)
    elif p in layers[layer]:
     row=layers[layer][p][d]
     paint(crop,px,py,(tile(row),*row[5:7],127.5/row[7]),a)
   text(ImageDraw.Draw(crop),(6,4),names[d]+'   '+p,14)
   out.alpha_composite(crop,(i%5*326,i//5*222));i+=1
 out.convert('RGB').save(F/'coverage.jpg',quality=95)
if __name__=='__main__':
 if 'classic' in sys.argv:legacy()
 else:check()
