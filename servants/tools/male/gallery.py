"""Compact, fixed-scale detail checks and a seven-rig contact board."""
from review import *
def board(title,entries,columns,name,w=322,h=284,scale=.94,base=232):
 canvas=Image.new('RGBA',(columns*w,48+h*((len(entries)+columns-1)//columns)),'#221f1a')
 text(ImageDraw.Draw(canvas),(14,8),title,22)
 meta={}
 for j,(skin,k,i,d) in enumerate(entries):
  if skin not in meta:meta[skin]=json.load(open(O/(skin+'-table.json')))
  r=meta[skin][k][i][d]
  a=Image.new('RGBA',(w-2,h-2),'#645c50');g=ImageDraw.Draw(a)
  x=w*.5
  if k.startswith('spear/') and k.split('/')[1] in ('Low','Thrust','Near'):x-=64*np.sin(angles[d])
  if 'Fire' in k:x-=34*np.sin(angles[d])
  g.line((0,base,w,base),fill='#81776b')
  place(a,x-r[5]*scale,base-r[6]*scale,tile(r),scale)
  text(g,(6,h-24),skin+'    '+k+'   '+str(i)+'   '+names[d],14)
  canvas.paste(a,(j%columns*w,48+j//columns*h))
 canvas.convert('RGB').save(F/(name+'.jpg'),quality=96)
skins='Vault Jacket Leather Metal Combat Peasant T51b'.split()
board('Seven rigs   /   Shared phase and registered equipment',[(s,k,i,d) for s in skins for k,i,d in [('huntingRifle/Fire',0,2),('huntingRifle/Fire',0,1),('huntingRifle/FireHigh',1,4),('smg10/Fire',1,0),('spear/Thrust',3,1),('body/Climb',4,5)]],6,'roster',350,286,.87,225)
board('Vault 13    /    Grip, thigh and boot contacts', [('Vault',k,i,d) for k,i in [('smg10/Fire',1),('spear/Thrust',0),('spear/Thrust',3),('body/Climb',0),('body/Climb',4)] for d in range(6)],6,'obliques',372,318,.97,243)
board('Vault 13    /    Falls and delayed palm press',[('Vault','body/'+k,i,d) for k,d,l in [('Forward',5,range(6)),('Back',5,[0,1,2,3,4,9]),('RiseChest',1,[1,2,3,4,5,6]),('Chunk',5,[0,2,9,16,17,21]),('Chest',5,[0,3,7,10,12,18])] for i in l],6,'landings',310,336,.97,230)
# Every source clip in one index, including the two strips of static facings.
rows=list(marks)
canvas=Image.new('RGB',(1920,5*264),'#201e19')
for j,k in enumerate(rows):
 b=ref[k];im=Image.open(R/'source'/b['file']).convert('RGBA')
 n=b['framesPerDirection']
 d=single.get(k,0 if j%2 and b['facingAxis']=='row' else 1)
 i={'Knockdown_Forwards':3,'Knockdown_Backwards':2,'Chunk_Death':17,'Chest_Burst':3,'Spear_Thrust':3,'Rifle_Burst':2,'SMG_Burst':1}.get(k,n//2)
 a=pair(k,im,d,i,238,225);x=j%4*480;y=j//4*264
 text(ImageDraw.Draw(canvas),(x+6,y+3),k.replace('_',' '),17);canvas.paste(a,(x,y+31))
canvas.save(F/'index.jpg',quality=95)
