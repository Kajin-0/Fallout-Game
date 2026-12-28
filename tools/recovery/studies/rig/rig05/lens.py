"""Front triangle, barycentric and depth diagnostic. No image registration."""
from calibrate import *
from kinematics import *
import kinematics as kin
sys.path.insert(0,str(R.parent/'rig03'))
from surface import Front
sys.path.insert(0,str(R))
from PIL import ImageFont
def matrices(name='human',spec=None):
 spec=spec or (read(R/'data/walk.json') if name=='vault' else config[name])
 return np.stack([matrix(d,spec) for d in dirs])
def matrix(d,spec):
 angle=config['yaw'][d] if isinstance(d,str) else d
 M=camera(angle)
 M[:2,:3]*=spec['ppm']/104;M[:2,3]=spec['floor']
 return M
def camera_x(M,m):
 a=M[:,:3]@m
 a[:,:,3]+=M[:,3]
 return np.ascontiguousarray(a,'f4')
def skin(v,m):
 a,b=v[:,3:5].astype(int).T
 return np.einsum('ijk,ik->ij',m[b]+v[:,5,None,None]*(m[a]-m[b]),np.column_stack([v[:,:3],np.ones(len(v))]))
def tris(q):return np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
class Look:
 def __init__(self,root,name='human',spec=None,factor=1):
    self.name=name;root=Path(root)
    self.spec=spec or config['human' if name in ['human','cover','body','bare'] else 'turnaround']
    self.bones=Bones(read(root/'bind.json') if (root/'bind.json').exists() else rest05(read(R/'data/study.json')))
    self.F=Front(T/'bin/surface.so',self.spec['width']*factor,self.spec['height']*factor)
    self.factor=factor
    geo=np.load(root/(name+'.npz'));self.v=geo['verts'];self.f=geo['faces'] if 'faces' in geo else tris(geo['quads'])
    self.f=np.ascontiguousarray(self.f);self.v=np.ascontiguousarray(self.v)
    self.tags=read(root/(name+'-objects.json')) if (root/(name+'-objects.json')).exists() else [[name,0,len(self.v),[],name]]
    t=R/'data/registered'
    self.targets={d:np.array(Image.open(t/(('human' if name in ['human','cover','body','bare'] else 'legacy')+'-'+d+'.png'))).astype(bool) for d in dirs}
 def snap(self,d,m):
    cam=matrix(d,self.spec);cam[:2]*=self.factor
    return self.F(self.v,self.f,camera_x(cam,m))
 def board(self,pose,dest,seq=dirs):
    scale=self.factor
    w,h=self.F.w,self.F.h
    board=Image.new('RGB',(len(seq)*w,h*2))
    m=self.bones.solve(pose)[0];stats=[]
    for i,d in enumerate(seq):
        t,uv,z=self.snap(d,m)
        a=t>=0
        rgba=np.zeros((h,w,3),'u1');rgba[:]=[34,37,41]
        def deriv(v,k):
            up=np.roll(v,1,axis=k);dn=np.roll(v,-1,axis=k)
            u=dn-v;b=v-up
            return np.where(abs(u)<abs(b),u,b)
        sx=self.spec['ppm']*scale
        dx,dy=deriv(z,1)*sx,deriv(z,0)*sx
        norm=np.stack([-dx,-dy,np.ones_like(dx)],axis=2);norm/=np.linalg.norm(norm,axis=2)[:,:,None]
        light=norm@np.array([-.52,-.69,.52])
        ambient=.4+.4*np.maximum(light,0)+.13*(1+norm[:,:,2])*.5-.17*norm[:,:,1]
        # Screen-space occlusion for shape inspection only.
        occ=0
        for span in [2,4,9,16]:
            for axis in [0,1]:
                for sign in [-1,1]:
                    dz=np.roll(z,int(sign*span*scale),axis=axis)-z
                    occ+=np.clip(dz*sx/(span*scale)-.44,0,1)*np.exp(-abs(dz)*8)
        ambient-=.029*occ
        rgba[a]=np.clip(ambient[a,None]*[229,228,223],0,255).astype('u1')
        board.paste(Image.fromarray(rgba),(i*w,0))
        if d in dirs:
            ref=np.repeat(np.repeat(self.targets[d],scale,0),scale,1)
            rgba[:]=[25,27,30];rgba[ref]=[224,130,57];rgba[a]=[60,176,238];rgba[ref&a]=[113,122,128]
            stats.append(round(float((ref&a).sum()/(ref|a).sum()*100),3))
        board.paste(Image.fromarray(rgba),(i*w,h))
    board.save(dest);print('IoU',stats,round(np.mean(stats),3) if stats else '')
if __name__=='__main__':
 root,n,scale,pose,dest=sys.argv[1:6]
 look=Look(root,n,factor=int(scale));look.board(read(pose),dest,sys.argv[6:] or dirs)
