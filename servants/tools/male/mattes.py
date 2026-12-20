"""Independent east-view traces of unobscured guns. Units are 100 px/m.
Overlay the two depth passes using the same registration for both versions."""
from sources4 import *
from overlays import center,panel
from bake import lib,ptr
from pools import visible
import importlib.util
traces={
 ('SMG_Burst',0):[133,53,164,53,171,47,172,69,159,69,164,87,168,96,158,96,152,74,135,73],
 ('SMG_Burst',2):[117,64,147,64,156,58,157,80,144,80,152,104,145,108,136,83,119,83],
 ('SMG_Burst',8):[129,53,157,53,165,46,167,69,155,69,161,91,155,96,148,74,129,73],
 ('SMG_Walk',0):[59,111,76,102,92,127,97,127,96,132,76,140,71,131,54,145,47,144,65,123],
 ('Rifle_Shot1',1):[31,98,47,91,54,94,52,88,106,58,108,60,96,67,94,72,57,91,55,95,34,113,31,112],
 ('Rifle_Shot1',3):[14,101,33,98,39,104,42,98,48,90,115,78,116,80,100,84,99,90,51,98,47,102,15,116],
 ('Rifle_Shot1',4):[13,89,32,89,40,97,45,97,47,86,119,86,119,89,102,89,99,94,52,94,53,100,45,101,38,98,12,105],
 ('Rifle_Burst',1):[30,91,49,88,59,93,61,83,135,70,136,72,118,77,118,81,67,91,59,93,30,108],
 ('Rifle_Burst',6):[35,86,54,86,63,92,69,84,132,84,132,86,126,86,126,94,69,94,35,103],
 ('Shot1',2):[102,74,139,74,138,81,132,81,132,85,110,85,102,81],
 ('Shot1',3):[116,48,151,48,151,53,148,54,148,60,122,62,115,58],
 ('Shot2',0):[99,70,136,81,131,91,104,83,96,78]}
def mask(q,db,track,libhand,key,i,d=1):
 m=db[key][i].astype(float);q.p=m[:,:3,3];q.d=m[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
 q.shapes=dict(zip((5,9),track['hands']))
 for j,side in [(5,1),(9,-1)]:
  bias=libhand.spec(q.name,side,q.shapes[j])[2]
  q.frames[j]=q.d[j+2]@rot(-90-np.degrees(bias))
 h,ht,_=libhand.combine(q);w=key.split('/')[0];p=track['prop']
 gear=db[w+'0']@A(p[3:]).reshape(3,3).T+p[:3]
 v=np.ascontiguousarray(np.vstack([q.skin(),h,gear]),'f')
 t=np.ascontiguousarray(np.vstack([q.faces,ht+len(q.v),db[w+'1']+len(q.v)+len(h)]),'i')
 out=np.zeros((512,512),'uint8')
 lib.matte(ptr(v),len(v),ptr(t),len(q.faces)+len(ht),len(t),ptr(cams),d,ptr(out))
 return out
def run():
 spec=importlib.util.spec_from_file_location('oldhands',Path(os.environ['W4'])/'tools/male/hands.py')
 before=importlib.util.module_from_spec(spec);spec.loader.exec_module(before)
 q=Rig('Vault');q.rest()
 versions={'R4':(O/'prev',before),'R5':(O,hands)}
 data={v:(np.load(root/'Vault-keys.npz'),json.load(open(root/'Vault-motion.json')),fn) for v,(root,fn) in versions.items()}
 fixed=json.load(open(F/'silhouettes.json'))['origins']
 diag=json.load(open(F/'dense.json'))['origins']
 board=Image.new('RGB',(4*313,6*278),'#242725');rows=[]
 for j,((k,i),points) in enumerate(traces.items()):
  ppm=pistolPPM[k] if k in shots else scale[k]
  key,n=lookup(k,i)
  a=cell(k,i,1);mark=Image.new('L',a.size)
  ImageDraw.Draw(mark).polygon((A(points)*ppm/100).round().astype(int).tolist(),255)
  refpos=A(diag[k+' E'])*ppm/100 if k in shots else A(fixed[k]['E'])
  xy=A([256,366])-refpos*127.5/ppm
  def plane(im):
   o=Image.new('L',(512,512));o.paste(im.resize(tuple(np.round(A(im.size)*127.5/ppm).astype(int))),tuple(np.round(xy).astype(int)))
   return np.asarray(o)>192
  opaque=plane(a.getchannel('A'))
  gun=plane(mark)&opaque
  row=dict(clip=k,key=i,direction='E',targetPixels=int(gun.sum()))
  assert gun.sum()>70
  for l,(v,(db,track,fn)) in enumerate(data.items()):
   tags=mask(q,db,track[key][n],fn,key,n)
   def iou(a,b):return round(float((a&b).sum()/(a|b).sum()),5)
   row[v]=dict(body=iou(opaque&~gun,tags==1),weapon=iou(gun,tags==2),visible=int((tags==2).sum()))
   img=panel(opaque,tags>0);arr=np.array(img)
   arr[gun]=[230,112,48];arr[tags==2]=[51,156,255];arr[gun&(tags==2)]=[242,206,81]
   tile=Image.fromarray(arr).crop((142,117,454,394))
   text(ImageDraw.Draw(tile),(6,6),f"{v}   {k} {i}     {row[v]['weapon']:.3f}",14)
   board.paste(tile,((2*(j%2)+l)*313,j//2*278))
  rows.append(row)
 board.save(F/'gun-masks.jpg',quality=97)
 result={v:{f:round(float(np.mean([r[v][f] for r in rows])),5) for f in ['body','weapon']} for v in data}
 (F/'gun-masks.json').write_text(json.dumps(dict(mean=result,rows=rows),indent=1))
 print(result)
if __name__=='__main__':run();visible()
