"""Compare the moving limb on the registered grid. No scores on inferred keys."""
from probe9 import *
marks=json.loads(Path(__file__).with_name('wipe-marks.json').read_text())
obs=A(list(marks['marks'].values())).reshape(6,8,3,2)
# Depicted shoulder centre per direction, used solely to bound the sleeve.
starts=[
 [(66,72),(75,70),(73,69),(74,69),(72,70),(72,70),(76,68),(68,69)],
 [(119,73),(129,61),(129,57),(130,55),(129,53),(129,53),(124,65),(125,76)],
 [(142,85),(136,80),(143,75),(143,76),(144,76),(147,78),(143,83),(142,83)],
 [(129,99),(129,93),(127,95),(128,95),(129,95),(132,99),(130,101),(127,104)],
 [(100,93),(85,89),(86,89),(88,91),(90,92),(92,93),(91,96),(99,101)],
 [(65,98),(61,90),(60,88),(59,88),(60,89),(61,90),(60,91),(65,101)]]
Y,X=np.indices((204,204))
P=np.stack([X,Y],axis=-1)
def tube(a,b,r,t):
 a=A(a);b=A(b);axis=b-a;f=np.clip((P-a)@axis/max(1,axis@axis),0,1)
 return norm(P-a-f[:,:,None]*axis)<=r+(t-r)*f
def target(d,i):
 el,cu,ha=obs[d,i-1]
 shoulder=starts[d][i-1]
 b=Image.new('RGBA',(204,204))
 paint(b,102,322,supplied(d,i),180)
 r,g,z,a=A(b,float).transpose(2,0,1)
 body=a>140
 arm=body&(z>r*1.09)&(z>g*.97)&tube(shoulder,el,16,12)
 if cu[0]:
  arm|=body&(z>r*1.05)&(z>g*.97)&tube(el,cu,12,8)
 hand=body&(r>z*1.20)&(r>g*1.05)&tube(cu,2*ha-cu,8,7)
 return arm,hand,b
def measure(q):
 results=[]
 proof=Image.new('RGB',(204*8,147*6*3),'#524d49')
 samples=[get(ed) for ed in ['R8','R9']]
 sleeve=(q.w[:,9:11].sum(1)>.5)[q.faces].sum(1)>=2
 n=len(q.faces);ft=hands.geometry('Vault',-1,'wipe')[1]
 t=np.vstack([q.faces,ft+len(q.v)])
 def iou(a,b):return round(float((a&b).sum()/max(1,(a|b).sum())),4)
 for d in order:
  for i in range(1,9):
   arm,hand,src=target(d,i)
   el,cu,ha=obs[d,i-1]
   shown=[(arm,hand,el,cu,ha,src)]
   for ver,(w,basis,joints,H,S) in enumerate(samples):
    j=i*4
    v=np.vstack([S[j],H[j]])
    label=raster(v,t,d)[:408:2,::2]
    realHand=label>=n
    realArm=(label>=0)&(label<n)&sleeve[label.clip(0,n-1)]
    elbow,cuff=joints[j,10:12,:3,3]@project[d].T*180+marks['origin']
    handmid=(H[j].mean(0)@project[d].T)*180+marks['origin']
    def error(a,b):return round(float(norm(a-b)),2) if a[0] else ''
    row=dict(version='R'+str(ver+8),view=names[d],key=i,elbowPx=error(el,elbow),wristPx=error(cu,cuff),
       handPx=error(ha,handmid),sleeveIoU=iou(arm,realArm) if cu[0] else '',
       handIoU=iou(hand,realHand) if ha[0] and cu[0] and hand.sum()>=35 else '',
       visibleArm=int(realArm.sum()),visibleHand=int(realHand.sum()))
    results.append(row)
    b=Image.new('RGBA',(204,204))
    paint(b,102,322,r8(d,i) if ver==0 else frame(table['pistol/Idle'][i][d]),180)
    shown.append((realArm,realHand,elbow,cuff,handmid,b))
   for j,(a,h,e,c,p,b) in enumerate(shown):
    pixels=A(b.convert('RGB'))*.52
    pixels[a]=pixels[a]*.51+A([17,115,133])
    if ha[0] and cu[0]:pixels[h]=pixels[h]*.46+A([147,86,28])
    top=int(np.clip(el[1]-80,0,57))
    tile=Image.fromarray(pixels.astype('B'));dr=ImageDraw.Draw(tile)
    for val,srcpoint in zip([e,c,p],[el,cu,ha]):
     if srcpoint[0]:dr.ellipse([*(val-2),*(val+2)],fill='white')
    text(dr,(4,top+4),names[d]+' '+str(i)+' '+['Sheet','R8','R9'][j],12)
    proof.paste(tile.crop((0,top,203,top+146)),((i-1)*204,(d*3+j)*147))
 proof.save(F/'sleeve-masks.png')
 with (F/'arm.csv').open('w') as f:
  w=csv.DictWriter(f,fieldnames=list(results[0]));w.writeheader();w.writerows(results)
 report={}
 for keys,title in [(range(1,9),'motion'),(range(2,7),'raised'),(range(3,7),'core')]:
  report[title]={}
  for ver in ['R8','R9']:
   report[title][ver]={}
   for metric in ['elbowPx','wristPx','handPx','sleeveIoU','handIoU']:
    items=[r for r in results if r['version']==ver and r['key'] in keys and r[metric]!='']
    values=[r[metric] for r in items]
    worst=items[(np.argmin if metric.endswith('IoU') else np.argmax)(values)]
    report[title][ver][metric]=dict(n=len(items),mean=round(float(np.mean(values)),4),median=round(float(np.median(values)),4),worst=[worst['view'],worst['key'],worst[metric]])
 print(report['raised'])
 (F/'arm.json').write_text(json.dumps(report,indent=2))
if __name__=='__main__':measure(Rig('Vault'))
