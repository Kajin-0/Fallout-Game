"""Re-light old numeric banks using the archived in-game keys and crop origins."""
from bake import *
from arms import weapon
from PIL import ImageDraw
q=Rig('Vault')
classic=np.load(O/'classic.npz')
moves=json.loads((Path(os.environ['A'])/'lastdraw-17/unarmed/proof/solution.json').read_text())
tracks={};info={}
def pose(take,i):
 q.rest();q.tag='classic/'+take+str(i)
 if take in moves:
  q.p=A(moves[take]['p'][i]);q.d=A(moves[take]['R'][i])
 else:
  m=classic[take][i]
  q.p=m[:,:3,3].copy();q.d=m[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
 q.done=True
 for j in (5,9):
  fore=unit(q.p[j+2]-q.p[j+1])
  kind='wrap' if take=='Punch' and 1<=i<=8 else 'open' if take in ('51','52') and 1<i<8 else 'rest'
  # Carry the original forearm roll through the wrist.
  q.mount(j,hands.frame(fore,q.d[j+1][:,0]),kind)
 q.climbing=take in moves
 if take=='34':q.climbing=False
def keys(k,n):return [(k,i) for i in range(n)]
schedule={
 'shift':(320,368,326,170,keys('01',1)+keys('11',16)),
 'punch':(384,300,236.25,106.25,keys('Punch',10)),
 'kick':(384,300,236.25,106.25,keys('Kick',16)),
 'react':(384,300,236.25,106.25,keys('Hit1',6)+keys('Hit2',6)+keys('Dodge',8)+keys('34',1)),
 'interact':(300,294,261,127.5,keys('51',9)+keys('52',11)),
 'gun':(300,294,261,134.25,keys('Equip',6)+keys('Idle',11)+keys('Walk',8)+keys('High',5)+[('Low',i) for i in [2,3,5]])}
def run(bank):
 global b
 if 'b' not in globals():b=Baker(q)
 w,h,origin,density,seq=schedule[bank]
 board=Image.new('RGBA',(w*len(seq),h*6))
 label='classic/'+bank
 report=[];raw=[];frames=[]
 for j,(key,i) in enumerate(seq):
  if bank=='gun':weapon(q,'pistol',key,i)
  else:pose(key,i)
  views,_,floor=b.render()
  scale=(179 if bank=='shift' and j else density)/b.ppm
  m=q.matrices();m[:,2,3]-=floor;raw.append(m)
  frames.append(dict(ground=floor,prop=None,hands=[q.shapes[5],q.shapes[9]]))
  for d,(im,l,t,_) in enumerate(views):
   u,v=round(w/2-l*scale),round(origin-t*scale)
   im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
   x,y,x2,y2=im.getchannel('A').point(lambda x:255 if x>95 else 0).getbbox()
   edge=min(x+u,y+v,w-x2-u,h-y2-v)
   if edge<1:report.append([key,i,d,edge,[x+u,y+v,x2+u,y2+v]])
   cell=Image.new('RGBA',(w,h))
   cell.alpha_composite(im,(u,v));board.paste(cell,(j*w,d*h))
 print(bank,len(seq),report[:12],flush=True)
 if bank!='gun':
  tracks[label]=np.stack(raw);info[label]=frames
 assert not report,(bank,report)
 board.save('art/'+bank+'-Vault.webp',quality=95,method=4)
if __name__=='__main__':
 for bank in sys.argv[1:] or schedule:run(bank)
 if len(tracks)==5:
  np.savez(O/'classic-poses.npz',**tracks)
  (O/'classic.json').write_text(json.dumps(info))
