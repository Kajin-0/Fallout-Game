"""Render the Blender-evaluated surface through all quarter-key samples."""
from probe9 import *
from scipy.ndimage import label
def inspect(ed,q):
 w,basis,joints,handsL,skin=get(ed)
 t=q.faces
 T=np.vstack([t,hands.geometry('Vault',-1,'wipe')[1]+len(basis)])
 frames={};rows=[]
 x,y,z=q.basis.T
 zone=((x<-.105)&(z>1.035)&(z<1.553))[t].all(1)
 rest,normal=measures(basis,t)
 zone&=norm(measures(q.basis,t)[1])>1.e-6
 fore=np.flatnonzero(w[:,10]>.97)
 for k,(M,v,hand) in enumerate(zip(joints,skin,handsL)):
  data=np.vstack([v,hand])
  L,N=measures(data,T)
  unit=normalize(N)
  area=norm(N[:len(t)])/np.maximum(1e-8,norm(normal))
  ratio=np.max(L[:len(t)]/np.maximum(.002,rest),axis=1)
  bad=np.r_[zone&((area<.1)|(ratio>3)),np.zeros(len(T)-len(t),bool)]
  for d in range(6):
   ids=raster(data,T,d,576)[:492]
   cover=ids>=0
   comp,n=label(cover,np.ones((3,3)))
   left=ids>=len(t)
   # A detached visible hand in the upper crop would be an island.
   main=np.bincount(comp.ravel())[1:].argmax()+1
   otherHand=left&(comp!=main)
   rows.append([k/4,names[d],left.sum(),otherHand.sum(),np.count_nonzero(bad[ids]&cover)])
   if d not in (3,4,5):continue
   light=normalize(cams[d]+[.14,.03,1])
   intensity=.33+.67*abs(unit@light)
   pigment=np.tile([89,132,187],(len(T),1))
   pigment[len(t):]=[231,164,105]
   pigment[bad]=[250,85,45]
   pigment[:len(t)][(w[:,3][t].mean(1)>.45)]=[152,146,130]
   im=np.full((*cover.shape,3),[50,53,55],'B')
   im[cover]=(pigment*intensity[:,None])[ids[cover]]
   b=Image.fromarray(im)
   b=b.resize((288,246),Image.Resampling.LANCZOS)
   text(ImageDraw.Draw(b),(4,3),names[d]+' '+str(k/4),14)
   frames[k,d]=b
 for d in (3,4,5):
  b=Image.new('RGB',(7*289,6*247),'#232629')
  for i in range(41):b.paste(frames[i,d],(i%7*289,i//7*247))
  b.save(F/(ed+'-'+names[d]+'-mesh.jpg'),quality=93)
 with (F/(ed+'-visibility.csv')).open('w') as stream:
  writer=csv.writer(stream);writer.writerow(['key','view','handPixels','handOutsideMain','visibleStrainPixels']);writer.writerows(rows)
 print(ed,'islands',max(r[-2] for r in rows),'strain',max(rows,key=lambda r:r[-1]),flush=True)
if __name__=='__main__':
 q=Rig('Vault')
 for ed in ['R9','R8']:inspect(ed,q)
