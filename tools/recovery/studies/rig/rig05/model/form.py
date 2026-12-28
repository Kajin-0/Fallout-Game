"""Model-building primitives. Axial and section curves are in bone-local design space.
All geometry is baked as editable polygons with the bind transform applied. Ring
creases, lap seams, bores and flanges remain visible in a material override."""
from math import sin,cos,pi,tau,sqrt,atan2,radians
from mathutils import Vector,Matrix
import bpy,bmesh
import numpy as np
from stage import rig,sc
from .paint import paints

groups={}
def group(label):
    if label not in groups:
        groups[label]=bpy.data.collections.new(label);sc.collection.children.link(groups[label])
    return groups[label]
def spow(v,p):return (1 if v>=0 else -1)*abs(v)**p
def oval(a,p=1):return spow(cos(a),p),spow(sin(a),p)
def lerp(a,b,t):return a+(b-a)*t
def sat(t):return min(max(t,0.),1.)
def sm(t):
    t=sat(t);return t*t*(3-2*t)
def norm(v):return Vector(v).normalized()
def basis(axis):
    z=norm(axis)
    x=norm((Vector((0,1,0)) if abs(z.z)>.9 else Vector((0,0,1))).cross(z))
    y=z.cross(x)
    return x,y,z

class Part:
    def __init__(self,section,label,bone,j=1,origin=None):
        self.col=group(section);self.bone=bone;self.label=label
        self.j=j;self.origin=Vector(origin) if origin is not None else rig.data.bones[bone].head_local.copy()
    def put(self,p):
        return self.origin+Vector((self.j*p[0],p[1],p[2]))
    def poly(self,name,verts,faces,mat,*,bevel=0,steps=2,sharp=48,smooth=True,mix=None,tag=None):
        name=self.label+' | '+name
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([self.put(v) for v in verts],[],faces);mesh.update()
        bm=bmesh.new();bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000003)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        if bevel:
            edges=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0)>.43]
            if edges:
                bmesh.ops.bevel(bm,geom=edges,offset=bevel,segments=steps,profile=.50,clamp_overlap=True,affect='EDGES',harden_normals=True)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        # Screen concavity and exposed edges in the mechanical stock, before posing.
        bm.normal_update()
        attr=bm.verts.layers.float.new('breakline')
        for v in bm.verts:
            val=0.
            for e in v.link_edges:
                if e.is_manifold and e.is_convex:
                    val=max(val,sat((e.calc_face_angle(0)-.16)*2.05))
            v[attr]=val
        for f in bm.faces:f.smooth=smooth
        bm.to_mesh(mesh);bm.free();mesh.update()
        mesh.set_sharp_from_angle(angle=radians(sharp))
        # Stable three-dimensional coordinates are stored on every vertex, including moving bellows.
        xyz=mesh.attributes.new('stock','FLOAT_VECTOR','POINT')
        coords=np.empty(len(mesh.vertices)*3,dtype=np.float32)
        mesh.vertices.foreach_get('co',coords);xyz.data.foreach_set('vector',coords)
        obj=bpy.data.objects.new(name,mesh);self.col.objects.link(obj);obj.parent=rig
        mesh.materials.append(paints[mat])
        obj['assembly']=self.label;obj['stock']=mat
        if tag:obj['role']=tag
        vg=obj.vertex_groups.new(name=self.bone)
        if mix is None:vg.add(range(len(mesh.vertices)),1.,'REPLACE')
        else:
            parent,fn=mix
            other=obj.vertex_groups.new(name=parent)
            for v in mesh.vertices:
                local=v.co-self.origin;local.x*=self.j
                w=sat(fn(*local))
                if w<1:vg.add([v.index],1.-w,'REPLACE')
                if w>0:other.add([v.index],w,'REPLACE')
        md=obj.modifiers.new('Courier • bind','ARMATURE');md.object=rig;md.use_vertex_groups=True;md.use_deform_preserve_volume=False
        return obj
    def rings(self,name,rows,mat,*,closed=False,caps=True,**kw):
        n=len(rows[0]);m=len(rows);assert min(n,m)>=2 and all(len(r)==n for r in rows)
        f=[]
        for i in range(m if closed else m-1):
            b=n*((i+1)%m);a=n*i
            f.extend([(a+j,a+(j+1)%n,b+(j+1)%n,b+j) for j in range(n)])
        if caps and not closed:f.extend([tuple(reversed(range(n))),tuple(range((m-1)*n,m*n))])
        return self.poly(name,[v for r in rows for v in r],f,mat,**kw)
    def loft(self,name,profile,mat,n=32,p=1,rotate=0,modify=None,wall=None,opening=None,**kw):
        # section = (Z, half width, half depth, center Y, center X, signed power)
        rows=[]
        for i,section in enumerate(profile):
            z,w,h,*other=section
            y,x,a=other+[0,0,p][len(other):]
            row=[]
            for k in range(n):
                t=tau*k/n+rotate;u,v=oval(t,a)
                q=(x+w*u,y+h*v,z)
                row.append(modify(*q,u,v,i,t) if modify else q)
            rows.append(row)
        if wall:
            thick=float(wall)
            inner=[]
            for row in rows:
                ctr=np.mean(row,axis=0)
                layer=[]
                for pt in row:
                    q=np.asarray(pt)-ctr
                    q[2]=0.
                    layer.append(np.asarray(pt)-q*min(.39,thick/max(1.e-6,np.linalg.norm(q))))
                inner.append(layer)
            kw.setdefault('tag','returned shell')
            if opening is None:obj=self.rings(name,rows+inner[::-1],mat,closed=True,**kw)
            else:
                # Clip both skins at the same course and bridge all exposed
                # edges. The armpit, groin and upper arm remain open inside.
                m=len(rows);M=m*n
                edges=set();quads=[];points=[p for row in rows+inner for p in row]
                for i in range(m-1):
                    for j in range(n):
                        a=i*n+j;b=i*n+(j+1)%n
                        q=(a,b,b+n,a+n)
                        if opening(*np.mean([points[k] for k in q],axis=0)):continue
                        quads.extend([q,tuple(k+M for k in q[::-1])])
                        for e in zip(q,q[1:]+q[:1]):
                            if e[::-1] in edges:edges.remove(e[::-1])
                            else:edges.add(e)
                quads.extend((a,b,b+M,a+M) for a,b in sorted(edges))
                ids=sorted(set(k for q in quads for k in q))
                mp={k:i for i,k in enumerate(ids)}
                obj=self.poly(name,[points[i] for i in ids],[tuple(mp[i] for i in q) for q in quads],mat,**kw)
            obj['wall']=thick
            return obj
        return self.rings(name,rows,mat,**kw)
    def axis(self,name,center,axis,profile,mat,n=36,scale=1,p=1,rotate=0,**kw):
        x,y,z=basis(axis);o=Vector(center)
        rows=[]
        for elev,r in profile:
            row=[]
            for k in range(n):
                u,v=oval(tau*k/n+rotate,p)
                row.append(o+elev*z+(r*u)*x+(r*v*scale)*y)
            rows.append(row)
        return self.rings(name,rows,mat,**kw)
    def disc(self,name,center,axis,r,length,mat,bevel=.0015,n=36,**kw):
        h=length*.5;f=min(r*.45,h*.94,bevel)
        return self.axis(name,center,axis,[(-h,r-f),(-h+f,r),(h-f,r),(h,r-f)],mat,n=n,**kw)
    def hoop(self,name,center,axis,ri,ro,length,mat,bevel=.001,n=40,**kw):
        h=length/2;b=min(h*.88,(ro-ri)*.44,bevel)
        return self.axis(name,center,axis,[(-h,ri+b),(-h,ro-b),(-h+b,ro),(h-b,ro),(h,ro-b),(h,ri+b),(h-b,ri),(-h+b,ri)],mat,n=n,closed=True,**kw)
    def sphere(self,name,center,r,mat,n=28,m=16,p=1,matrix=None,**kw):
        o=Vector(center);u,v,w=(r,r,r) if isinstance(r,(float,int)) else r
        rows=[]
        for j in range(m+1):
            t=(j/m-.5)*pi;z=spow(sin(t),p);rho=max(.0005,abs(cos(t))**p)
            row=[]
            for i in range(n):
                a,b=oval(i*tau/n,p)
                q=Vector((u*a*rho,v*b*rho,w*z))
                row.append(o+(matrix@q if matrix is not None else q))
            rows.append(row)
        return self.rings(name,rows,mat,**kw)
    def skin(self,name,points,mat,back=(0,0,-.01),**kw):
        # Rectangular parametric patch with a return and a true edge wall.
        a,b=len(points),len(points[0]);n=a*b
        v=[Vector(q) for row in points for q in row]
        w=[p+Vector(back(i//b,i%b,p) if callable(back) else back) for i,p in enumerate(v)]
        f=[]
        for side in [0,n]:
            for i in range(a-1):
                for j in range(b-1):
                    k=side+i*b+j;f.append((k,k+1,k+1+b,k+b))
        edge=list(range(b))+list(range(2*b-1,n,b))+list(range(n-2,n-b-1,-1))+list(range(n-2*b,0,-b))
        for i,j in zip(edge,edge[1:]+edge[:1]):f.append((i,j,n+j,n+i))
        return self.poly(name,v+w,f,mat,**kw)
    def line(self,name,path,r,mat,n=10,closed=False,**kw):
        path=[Vector(p) for p in path];rows=[];x=None
        for i,o in enumerate(path):
            prev=path[(i-1)%len(path)] if closed else path[max(0,i-1)]
            ahead=path[(i+1)%len(path)] if closed else path[min(len(path)-1,i+1)]
            z=norm(ahead-prev)
            x=basis(z)[0] if x is None else norm(x-z*x.dot(z))
            y=z.cross(x);a=r[i] if isinstance(r,(list,tuple,np.ndarray)) else r
            rows.append([o+(float(a)*cos(j*tau/n))*x+(float(a)*sin(j*tau/n))*y for j in range(n)])
        return self.rings(name,rows,mat,closed=closed,**kw)
    def block(self,name,center,size,mat,bevel=.002,matrix=None,**kw):
        v=[]
        for i in range(8):
            q=Vector([size[t]*(.5 if i&(1<<t) else -.5) for t in range(3)])
            v.append(Vector(center)+(matrix@q if matrix is not None else q))
        return self.poly(name,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mat,bevel=bevel,**kw)
    def pin(self,name,center,axis,r=.008,mat='nickel',dark='oxide',n=16):
        o=Vector(center);z=norm(axis)
        self.disc(name+' • well',o,z,r*1.24,r*.40,dark,n=n)
        self.disc(name+' • nut',o+z*r*.24,z,r,r*.58,mat,bevel=.0006,n=6,sharp=26)
        self.disc(name+' • socket',o+z*r*.552,z,r*.39,.0008,dark,n=6,sharp=22)
def spline(control,sub=4,closed=False):
    c=list(map(Vector,control));n=len(c)
    if not closed:c=[c[0]]+c+[c[-1]]
    path=[]
    for i in range(0 if closed else 1,n):
        a,b,e,d=(c[k%len(c)] for k in (i-1,i,i+1,i+2))
        for j in range(sub):
            u=j/sub
            path.append(.5*((2*b)+(-a+e)*u+(2*a-5*b+4*e-d)*u*u+(-a+3*b-3*e+d)*u*u*u))
    if not closed:path.append(c[-1])
    return path
