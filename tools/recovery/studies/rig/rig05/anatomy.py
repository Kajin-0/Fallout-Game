"""Bilateral torso and limbs, constructed as a continuous quad skin in a relaxed
abducted position. Smooth union only at the armpits, medial thigh and pelvis.
Inverse linear skinning puts both the anatomy and its tailored layer in the
fixed, vertical Blender bind. No camera or image data enters this construction.
"""
from pathlib import Path
import sys
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.sparse import coo_matrix
from kinematics import *
from grid import R,T,read
def smooth(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
def bell(x,v,w):return np.exp(-((x-v)/w)**2)
def joint(a,b,r):
 d=np.maximum(r-np.abs(a-b),0)
 return np.minimum(a,b)-.25/r*d*d
def cut(a,b):return np.maximum(a,b)
def section(z,rows):
 p=np.array(rows,dtype='f')
 zz=np.clip(z,p[0,0],p[-1,0])
 keys=np.linspace(p[0,0],p[-1,0],1201)
 table=PchipInterpolator(p[:,0],p[:,1:])(keys)
 return (np.interp(zz,keys,c).astype('f') for c in table.T)
# z, half width, sagittal radius, center y, roundness exponent
trunk=[
 (.887,.047,.075,-.002,2.0),(.904,.093,.097,-.005,2.1),
 (.933,.146,.123,-.012,2.18),(.977,.173,.14,-.015,2.19),
 (1.025,.179,.145,-.018,2.2),(1.062,.173,.139,-.014,2.19),
 (1.101,.166,.126,-.007,2.18),(1.157,.16,.127,.001,2.16),
 (1.201,.158,.133,.002,2.22),(1.245,.165,.137,-.003,2.15),
 (1.293,.185,.143,-.009,2.12),(1.343,.207,.152,-.008,2.18),
 (1.382,.219,.151,-.006,2.28),(1.429,.229,.153,-.005,2.35),
 (1.472,.231,.149,-.005,2.28),(1.508,.224,.136,-.012,2.21),
 (1.546,.212,.112,-.017,2.17),(1.574,.174,.096,-.022,2.11),
 (1.602,.105,.086,-.018,2.08),(1.624,.078,.078,-.01,2.04),
 (1.672,.067,.064,.001,2)]
# Limbs have changing section centers to locate the separate muscle groups.
sleeve=[
 (-.594,.037,.044,.002,0),(-.557,.039,.046,.005,.001),
 (-.513,.043,.049,.006,.002),(-.463,.052,.055,.006,.003),
 (-.399,.061,.061,.005,.005),(-.372,.062,.065,.001,.004),
 (-.333,.059,.064,-.004,.002),(-.298,.056,.06,-.007,0),
 (-.271,.059,.061,-.007,-.001),(-.216,.066,.079,-.003,0),
 (-.168,.071,.082,-.003,.001),(-.119,.07,.078,-.004,.003),
 (-.088,.078,.084,-.002,.006),(-.043,.085,.088,.004,.006),
 (-.002,.085,.091,.009,.002),(.032,.068,.078,.012,-.008),
 (.051,.043,.054,.012,-.018),(.062,.016,.022,.009,-.027)]
leg=[
 (-.9,.051,.053,-.005,0),(-.888,.055,.058,-.005,0),(-.87,.059,.059,-.007,0),
 (-.823,.054,.056,-.007,.001),(-.756,.055,.061,-.004,.002),
 (-.683,.061,.071,-.006,.004),(-.62,.07,.083,-.012,.003),
 (-.579,.072,.086,-.015,.001),(-.537,.069,.077,-.011,-.001),
 (-.494,.063,.067,-.006,-.001),(-.466,.066,.066,.002,0),
 (-.445,.068,.069,.009,-.001),(-.412,.068,.072,.007,-.002),
 (-.388,.071,.078,.008,-.004),(-.357,.077,.081,.008,-.005),
 (-.292,.088,.094,.01,-.003),(-.213,.096,.105,.007,-.001),
 (-.144,.104,.113,.003,-.003),(-.083,.108,.12,-.004,-.009),
 (-.04,.105,.123,-.009,-.017),(.015,.088,.12,-.013,-.022),
 (.047,.072,.096,-.018,-.026),(.084,.042,.066,-.017,-.032),
 (.107,.012,.025,-.007,-.037)]
A=.433;B=.208
def abduction(x,z,center,pivot,angle):
 l=x-center;s=z-pivot;c=cos(angle);v=sin(angle)
 return c*l+v*s,c*s-v*l
def fields(x,y,z):
 # Select the nearest limb in the sculpting pose, independent of animation.
 u=np.abs(x)
 w,h,p,n=section(z,trunk)
 d=((u/w)**n+(np.abs((y-p)/h))**n)**(1/n)
 front=smooth((y-p)/h);rear=smooth(-(y-p)/h)
 # The centerline stays in front of the sternum. The two pectoral masses
 # turn laterally into the biceps. An oblique break follows the lower ribs.
 pec=bell(u,.102,.087)*bell(z,1.414+.13*u,.065)
 scaps=bell(u,.108,.074)*bell(z,1.46,.085)
 muscle=front*(.016*pec-.008*bell(u,0,.015)*bell(z,1.423,.071)
             -.0055*bell(z,1.366+.11*u,.012)*bell(u,.11,.10)
             +.006*bell(z,1.265,.107)*bell(u,.048,.047)
             +.006*bell(z,1.535-.30*u,.013)*bell(u,.115,.076)
             -.009*bell(z,1.548,.03)*bell(u,0,.044))
 muscle+=rear*(.01*scaps-.009*bell(u,0,.022)*bell(z,1.33,.235)
             +.012*bell(u,.083,.065)*bell(z,.99,.075)
             -.008*bell(u,0,.011)*bell(z,.96,.085))
 body=cut((d-1)*np.minimum(w,h)-muscle,np.maximum(.886-z,z-1.599))
 # Short tubular neck. The outer uniform ends at the stand collar.
 ax,az=abduction(u,z,SHOULDER,ACRO,A)
 w,h,cy,cx=section(az,sleeve);ay=y-BACK-cy
 radial=np.hypot((ax-cx)/w,ay/h)
 bicep=.006*bell(az,-.18,.055)*smooth(ay/h)
 tendon=.004*bell(az,-.268,.052)*smooth(-ay/h)
 brach=.004*bell(az,-.394,.059)*smooth(ax/w)
 arm=cut((radial-1)*w-bicep-tendon-brach,np.maximum(-.594-az,az-.062))
 def lower(u):
    tx,tz=abduction(u,z,HIP,BASE,B)
    w,h,cy,cx=section(tz,leg);ty=y-cy
    radius=np.hypot((tx-cx)/w,ty/h)
    med=.006*bell(tz,-.343,.061)*smooth(-tx/w)*smooth(2*ty/h)
    patella=.009*bell(tz,-.452,.028)*smooth(ty/h)*bell(tx,0,.047)
    shin=.0045*bell(tx,-.006,.018)*smooth(ty/h)*bell(tz,-.63,.148)
    gastro=.005*bell(tz,-.586,.068)*smooth(-ty/h)*bell(tx,-.016,.035)
    return cut((radius-1)*w-med-patella-shin-gastro,np.maximum(-.89-tz,tz-.107))
 thigh=lower(u)
 other=lower(-u)
 lowerbody=joint(thigh,other,.018)
 body0=joint(body,lowerbody,.078)
 return joint(body0,arm,.058),body0,arm,thigh,body
def nets(x,y,z,d):
 """One vertex at the mean edge intersection per crossed voxel. Quads
 connect adjacent cells around each crossed edge, with consistent normals."""
 shape=np.array(d.shape);step=np.array([x[1]-x[0],y[1]-y[0],z[1]-z[0]])
 stride=np.array([shape[1]*shape[2],shape[2],1])
 v=d<0;vertices=[];order=[];groups=[]
 for i in range(3):
    a=[slice(None)]*3;b=a.copy();a[i]=slice(0,-1);b[i]=slice(1,None)
    I=np.argwhere(v[tuple(a)]!=v[tuple(b)])
    assert I.min()>0 and np.all(I<shape-1)
    K=I@stride
    A1=d.ravel()[K];B1=d.ravel()[K+stride[i]]
    pos=I.astype(float)
    pos[:,i]+=A1/(A1-B1)
    u=stride[(i+1)%3];t=stride[(i+2)%3]
    Q=K[:,None]-[u+t,t,0,u]
    Q[A1>0]=Q[A1>0,::-1]
    vertices.append(pos);groups.append(Q)
 keys=np.concatenate(groups)
 _,index=np.unique(keys.ravel(),return_inverse=True)
 faces=index.reshape(-1,4)
 n=np.bincount(index)
 pts=np.stack([np.bincount(index,np.repeat(f,4))/n for f in np.concatenate(vertices).T],axis=1)
 return pts*step+[x[0],y[0],z[0]],faces
def adj(faces,n):
 a=faces.ravel();b=np.roll(faces,-1,axis=1).ravel()
 m=coo_matrix((np.ones(len(a)),(a,b)),shape=(n,n)).tocsr()
 from scipy.sparse import diags
 return diags(1/np.asarray(m.sum(1)).ravel())@m
def relax(v,m,n=2):
 for _ in range(n):
    v+=.55*(m@v-v)
    v-=.49*(m@v-v)
 return v
def normals(v,faces):
 p=v[faces]
 n=np.cross(p[:,2]-p[:,0],p[:,3]-p[:,1])
 n=np.stack([np.bincount(faces.ravel(),np.repeat(u,4)) for u in n.T],axis=1)
 return n/np.maximum(1e-12,np.linalg.norm(n,axis=1)[:,None])
def weights(pts,model,m):
 x,y,z=pts.T;u=abs(x)
 ax,az=abduction(u,z,SHOULDER,ACRO,A)
 tx,tz=abduction(u,z,HIP,BASE,B)
 _,core,arm,lower,body=fields(x,y,z)
 md=model.index
 def side(name):
    return np.where(x>=0,md[name+'.R'],md[name+'.L'])
 # Torso follows the pelvis across the belt. At each extremity blend only
 # over a small anatomical interval at the actual swivel. The weight is of b.
 a=np.full(len(x),md['pelvis']);b=np.full(len(x),md['torso']);t=smooth((z-1.093)/.132)
 def patch(mask,l,h,g):a[mask]=np.broadcast_to(l,x.shape)[mask];b[mask]=np.broadcast_to(h,x.shape)[mask];t[mask]=g[mask]
 patch(z>1.56,md['torso'],md['neck'],smooth((z-1.56)/.086))
 upper=(arm-.118<core)&(u>.128)&(z>.8)&((az>-.194)|(arm<core))
 patch(upper,md['torso'],side('arm'),smooth(.48+(core-arm)/(.209-.173*smooth((-.094-az)/.073)))*smooth((u-.129)/.089))
 patch(upper&(az<-.198),side('arm'),side('forearm'),smooth((-.211-az)/.168))
 glutes=(~upper)&(z<1.09)
 patch(glutes,md['pelvis'],side('thigh'),smooth((1.051-z+.2*(u-.115)+.06*y)/.166)*(1.-smooth((z-.78)/.091)*(1.-smooth((u-.003)/.086))))
 patch((~upper)&(tz<-.348),side('thigh'),side('shin'),smooth((-.353-tz)/.179))
 # Diffuse along the actual mesh, including the underarm saddle. Use
 # a maximum of two local influences. Shoulders and crotch meet the
 # rigid center of the chest and pelvis well before an adjacent joint.
 W=np.zeros((len(pts),len(model.names)))
 ii=np.arange(len(pts))
 W[ii,a]=1.-t;W[ii,b]+=t
 for _ in range(13):W=.38*W+.62*(m@W)
 a=np.argmax(W,1);u=W[ii,a];W[ii,a]=0
 b=np.argmax(W,1);v=W[ii,b]
 t=v/(u+v)
 print('highest omitted weight',np.max(1-u-v))
 return a,b,t,upper
def sew(pts,norm,upper):
 x,y,z=pts.T;u=abs(x)
 ax,az=abduction(u,z,SHOULDER,ACRO,A)
 tx,tz=abduction(u,z,HIP,BASE,B)
 def wave(h,w,p):return bell(h,0,w)*np.cos(p*h)
 # Sparse ease folds, curved with the limb. No noise in the base anatomy.
 ar=.0055*wave(az+.301+.264*ax,.038,196)*smooth((y+.079)/.089)
 ar+=.003*wave(az+.515+.23*y,.032,132)
 ar+=.003*wave(az+.556+.26*ax,.014,143)
 ar+=.0019*bell(az,-.51,.074)
 ar+=.0021*bell(az,-.36,.19)*bell(y,-.03,.009)*smooth(ax/.04)
 calf=.004*wave(tz+.458+.29*tx,.041,199)*smooth(-y/.053)
 calf+=.0049*wave(tz+.819-.16*tx-.23*y,.044,165)
 calf+=.0036*wave(tz+.851+.17*tx,.023,205)
 calf+=.0024*bell(tz,-.817,.07)
 calf+=.0036*wave(tz+.111+.46*tx,.056,103)*smooth(y/.066)*smooth((.04-tx)/.096)
 calf+=.0015*bell(y,-.009,.008)*smooth(tx/.05)
 abd=.0042*wave(z-1.19+.29*u,.052,123)*smooth((y+.019)/.127)
 abd+=.0032*wave(z-1.149-.10*u,.035,152)*smooth(-y/.128)
 abd+=.0028*wave(z-1.136+.21*y,.026,147)*smooth(u/.15)
 abd+=.0022*wave(z-1.443-.82*(u-.17),.031,141)*bell(u,.17,.065)
 delta=np.where(upper,ar*.53,.64*calf*smooth((1.063-z)/.114)+abd*.63)
 return pts+norm*delta[:,None]
def unbind(v,a,b,t,model):
 mat=np.zeros((len(model.names),3,4))
 for name,k in model.index.items():
    rot=np.eye(3)
    if '.' in name:
        bone,side=name.split('.');j=1 if side=='R' else -1
        if bone in ['thigh','shin']:rot=ry(-j*math.degrees(B));p=model.rest['thigh.'+side]
        elif bone in ['arm','forearm']:rot=ry(-j*math.degrees(A));p=model.rest['arm.'+side]
        else:p=np.zeros(3)
    else:p=np.zeros(3)
    mat[k]=np.column_stack([rot,p-rot@p])
 combo=mat[a]+t[:,None,None]*(mat[b]-mat[a])
 return np.linalg.solve(combo[:,:,:3],(v-combo[:,:,3])[...,None])[:,:,0]
def build(dest,step=.0061):
 dest.mkdir(exist_ok=True,parents=True)
 model=Bones(rest05(read(R/'data/study.json')))
 X=np.arange(-97,98,dtype='f')*step
 Y=np.arange(-39,40,dtype='f')*step
 Z=np.arange(0,1.75,step,dtype='f')
 val=np.zeros((len(X),len(Y),len(Z)),'f')
 for i in range(97,len(X),8):
    val[i:i+8]=fields(X[i:i+8,None,None],Y[None,:,None],Z[None,None,:])[0]
 val[:97]=val[:97:-1]
 pts,faces=nets(X,Y,Z,val)
 m=adj(faces,len(pts))
 pts=relax(pts,m,6);normal=normals(pts,faces)
 a,b,t,mask=weights(pts,model,m)
 # Distinct editable, continuous soft core and its cover. Reduce lower-leg
 # and wrist tailoring under the gathered cuffs. Keep concealed volumes clothed.
 x,y,z=pts.T
 shrink=.005+.008*bell(z,.227,.114)+.002*bell(z,1.0,.13)
 body=pts-normal*shrink[:,None]
 layer=sew(pts,normal,mask)
 print('mean orientation',np.mean(normal[:,0]*x),'vertices',len(pts),'quads',len(faces),flush=True)
 for k,v in [('body',body),('cover',layer)]:
    bind=unbind(v,a,b,t,model)
    np.savez(dest/(k+'.npz'),verts=np.column_stack((bind,a,b,1.-t)).astype('f'),quads=faces.astype('i4'),drape=pts.astype('f'))
if __name__=='__main__':build(Path(sys.argv[1]) if len(sys.argv)>1 else T/'anatomy')
