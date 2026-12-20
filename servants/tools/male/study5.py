"""Camera calibration using locked R5 skin, fixed scale and a pelvis pivot."""
from dense import *
from camera5 import *
from bake import Baker
import pools
from scipy import ndimage as nd
back='LavStill_On_Back';chest='LavStill_On_Chest_Bloodpool'
obs=dict(zip((back,chest),json.loads((Path(os.environ['R5'])/'BRIEF.md').read_text().split('```json')[1].split('```')[0]).values()))
picks={(k,d):m for k,d,i,m in examples() if k in obs}
def fixed(k,d):
 m=picks[k,d]
 return (m['HR']+m['HL'])/2+[0,15.5]
def angle(y):
 x=(A(y[:3])-A(y[3:]))/2
 f=np.linalg.norm(x[:,1])/np.linalg.norm(x[:,0])
 return round(float(f),4),round(float(np.degrees(np.arcsin(min(1,f)))),2)
def estimate(k):
 m=[picks[k,d] for d in range(6)]
 a=A(obs[k]).reshape(6,3,2)
 guesses={'head-heels':angle(a[:,0]-a[:,1:].mean(1))}
 for x,y in [('S','heel'),('P','heel'),('heel','H'),('S','H'),('heelR','heelL')]:
  def pt(row,j):return row[j] if j in row else (row[j+'R']+row[j+'L'])/2
  try:guesses[x+'-'+y]=angle([pt(r,x)-pt(r,y) for r in m])
  except KeyError:pass
 return guesses
def triang(k,deg):
 proj=basis(deg)[1]
 fits={}
 for key in fields[:-2]:
  ds=[d for d in range(6) if key in picks[k,d]]
  x=proj[ds];y=A([picks[k,d][key]-fixed(k,d) for d in ds])
  weights=A([.54 if (d<3)==key.endswith('L') and key[0] in 'HS' else 1 for d in ds])
  w=weights
  for _ in range(7):
   z=np.linalg.lstsq((x*w[:,None,None]).reshape(-1,3),(y*w[:,None]).ravel(),rcond=None)[0]
   error=np.linalg.norm(x@z-y,axis=1)
   w=weights/np.sqrt(1+(error/6)**2)
  fits[key]=dict(cm=z.round(2).tolist(),weights=w.round(2).tolist(),px100=error.round(2).tolist())
 return fits
def errors(a,b):
 def border(m):return m^nd.binary_erosion(m)
 l,r=border(a),border(b)
 d=np.r_[nd.distance_transform_edt(~l)[r],nd.distance_transform_edt(~r)[l]]
 return [float((a&b).sum()/(a|b).sum()),float(d.mean()),float(np.percentile(d,90))]
def masks(k,d,im,x,y):
 src=cell(k,0,d);a=A(src)[:,:,3]>184
 if k==chest:a&=~pools.isolate(k,0,d)[0]
 out=Image.new('RGBA',src.size)
 place(out,*(fixed(k,d)*1.75-A([x,y])*175/127.5),im,175/127.5)
 return a,A(out)[:,:,3]>128
def restore(q,key,i=0):
 m=np.load(O/'prev/Vault-keys.npz')[key][i].astype(float)
 q.rest();q.p=m[:,:3,3];q.d=m[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
 for j,side in [(5,1),(9,-1)]:
  q.frames[j]=q.d[j+2]@rot(-90-np.degrees(hands.spec(q.name,side,'open')[2]))
  q.shapes[j]='open'
 q.done=True
def main():
 q=Rig('Vault');b=Baker(q)
 results={}
 for k in obs:
  old=mapping[k];restore(q,old)
  print(k,estimate(k))
  rows=[]
  for deg in (22.5,26,28,29,30,31):
   q.override=deg
   views,pts,floor=b.render();p=joints(q,pts)
   data=[]
   for d,(im,x,y,_) in enumerate(views):
    a,m=masks(k,d,im,x,y)
    dif=[np.linalg.norm(t-fixed(k,d)-basis(deg)[1][d]@p[j]*100) for j,t in picks[k,d].items()]
    data.append(errors(a,m)+[np.median(dif)/1.72])
   row=dict(deg=deg,views=data)
   for name,ids in [('train',[0,1,3,4]),('held',[2,5]),('all',range(6))]:row[name]=A(data)[ids].mean(0).round(4).tolist()
   rows.append(row);print(deg,row['train'],row['held'],row['all'])
  results[k]=dict(opposites=estimate(k),rows=rows)
 (F/'camera.json').write_text(json.dumps(results,indent=1))
if __name__=='__main__':main()
