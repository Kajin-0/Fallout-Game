"""Rig 02. Recut the supplied project mesh in local neck coordinates. Dimensions inside build() are mm."""
import bpy
from math import sin, cos, tau, pi, sqrt
from mathutils import Vector


def build(parent, mats):
    verts, faces, slots, smooth = [], [], [], []
    keys = ('steel','edge','black','dark','rubber','brass','glass','olive','leather')
    components = []

    def flush(label):
        mesh = bpy.data.meshes.new("Helmet / " + label)
        mesh.from_pydata(verts, [], faces)
        for k in keys:
            mesh.materials.append(mats[k])
        mesh.polygons.foreach_set('material_index', slots)
        mesh.polygons.foreach_set('use_smooth', smooth)
        mesh.update()
        obj = bpy.data.objects.new(mesh.name, mesh)
        collection = parent.users_collection[0] if parent.users_collection else bpy.context.collection
        collection.objects.link(obj)
        obj.parent = parent
        components.append(obj)
        verts.clear(); faces.clear(); slots.clear(); smooth.clear()

    def face(ids,mat,shade=True):
        faces.append(tuple(ids))
        slots.append(keys.index(mat))
        smooth.append(shade)

    def grid(rings,mat,close=True,cap=True):
        """Longitudinal rows. Winding faces outward along the supplied profile."""
        idx = len(verts)
        n = len(rings[0])
        for row in rings:
            verts.extend(tuple(v*.001 for v in p) for p in row)
        for i in range(len(rings)-1):
            b = idx + n*i
            for j in range(n if close else n-1):
                c = b+(j+1)%n
                face((b+j,c,c+n,b+j+n),mat)
        if cap:
            face(range(idx+n-1,idx-1,-1),mat,False)
            face(range(len(verts)-n,len(verts)),mat,False)

    def loft(profile,mat,n=48):
        grid([[(a*cos(j*tau/n),y+b*sin(j*tau/n),z) for j in range(n)]
              for z,a,b,y in profile],mat)

    def axial(center,axis,profile,mat,n=28,cap=True):
        o,d=Vector(center),Vector(axis).normalized()
        u=d.orthogonal().normalized()
        v=d.cross(u)
        basis=[u*cos(j*tau/n)+v*sin(j*tau/n) for j in range(n)]
        grid([[o+t*d+r*e for e in basis] for t,r in profile],mat,True,cap)

    def disc(o,d,t,h,r,mat,n=28):
        b=min(h*.27,r*.14,1.8)
        axial(o,d,[(t,r-b),(t+b,r),(t+h-b,r),(t+h,r-b)],mat,n)

    def ring(o,d,t,r,w,mat,n=28):
        axial(o,d,[(t-w,r-w),(t-.55*w,r),(t+.45*w,r),(t+w,r-w*.42),
                   (t+w,r-w*1.25),(t+w*.3,r-w*1.8),(t-w,r-w*1.8)],mat,n,False)

    def pipe(path,r,mat,n=10):
        pts=[Vector(p) for p in path]
        u=(pts[1]-pts[0]).orthogonal().normalized()
        sections=[]
        for i,p in enumerate(pts):
            d=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
            u=(u-d*d.dot(u)).normalized()
            v=d.cross(u)
            rr=r[i] if isinstance(r,list) else r
            sections.append([p+rr*(u*cos(k*tau/n)+v*sin(k*tau/n)) for k in range(n)])
        grid(sections,mat)

    def spline(points,steps):
        nodes=[Vector(p) for p in points]
        out=[]
        for j in range(len(nodes)-1):
            a,b,c,d=nodes[max(j-1,0)],nodes[j],nodes[j+1],nodes[min(j+2,len(nodes)-1)]
            for i in range(steps):
                t=i/steps
                out.append(b+(.5*t)*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d))))
        return out+[nodes[-1]]

    # Bell-shaped pressure shell. The rear skull runs deeper than the chin.
    loft([(-5,76,81,-6),(-2,84,86,-6),(11,87,90,-7),(39,90,96,-7)],'rubber')
    for h in (4,13,22):
        loft([(h,85,89,-6),(h+2,88,93,-6),(h+5,88,93,-6),(h+7,85,89,-6)],'dark',36)
    loft([(12,78,83,0),(15,87,94,0),(30,98,106,-3),(47,108,113,-5),
          (78,115,122,-9),(137,118,128,-8),(182,118,127,-7),(216,114,121,-6),
          (239,109,116,-5),(261,101,106,-5),(280,91,95,-5),(295,78,81,-5),
          (307,64,67,-5),(317,48,51,-5),(324,31,33,-5),(327,16,17,-5),(328,1,1,-5)],'steel',64)
    loft([(187,118,127,-7),(188,120,129,-7),(193,120,129,-7),(194,118,127,-7)],'dark',64)
    # Raised crown band from the nape to the bridge. Bevel the two long seams.
    for pad,m,zadd in ((2,'dark',2),(0,'steel',6)):
        rows=[]
        for j in range(41):
            a=-1.56+3.09*j/40
            row=[]
            for q in (-1,-.96,-.86,-.58,0,.58,.86,.96,1):
                x=(26+pad)*q
                rad=sqrt(1-(x/118)**2)
                lift=zadd-(max(0,abs(q)-.86)/.14)*2
                row.append((x,-5+(121+lift)*rad*sin(a),207+(121+lift)*rad*cos(a)))
            rows.append(row)
        grid(rows,m,False,False)
        for i in (0,-1):
            pipe([q[i] for q in rows],1.5,'edge' if pad==0 else 'dark',7)

    # Face shield and wraparound metal flange. Slit is deeper along its ends.
    def visor(a,t,off=0):
        c=cos(a)
        return Vector(((118+off)*sin(a),(140+off)*c-1,171+16*(1-c)+t*(1-.30*c**4)))
    def band(limit,half,off,mat):
        rows=[]
        depth=30 if off == 0 else 4
        for dz,inset in [(-half+3,-depth),(-half,-1.5),(-half+1,0),(-half*.4,.3),(0,.5),(half*.4,.3),(half-1,0),(half,-1.5),(half-3,-depth)]:
            rows.append([visor(limit*(1-2*j/48),dz,off+inset) for j in range(49)])
        grid(rows,mat,False,False)
    band(1.155,39,0,'black')
    band(1.13,35,2,'steel')
    band(.998,24,4,'black')
    band(.972,20.5,6,'glass')
    for q in (-1,1):
        pipe([visor(a*.977/24,22.9*q,7.5) for a in range(-24,25)],2.5,'edge')
        pipe([visor(q*.977,j*11.4,7.5) for j in range(-2,3)],2.1,'edge')
        pipe([visor(q*1.085,j*14,3.5) for j in range(-2,3)],3.1,'black')
        pipe([visor(q*1.083,j*14,5.5) for j in range(-2,3)],2.1,'edge')
        for dz in (-26,26):
            disc(visor(1.089*q,dz,4),(q*.9,.44,0),0,3,3.7,'edge',12)
    flush('Pressure shell and visor')

    # Earpieces and the slender support arms joining the raised right-side lens.
    for s in (-1,1):
        o=(s*112,-12,164); d=(s,0,0)
        for t,h,r,m in ((-5,16,39,'black'),(5,12,36,'steel'),(15,5,30,'edge'),
                        (19,6,25,'dark'),(24,3,21,'steel'),(26,3,16,'black'),(28,2,8,'edge')):
            disc(o,d,t,h,r,m)
        for k in range(6):
            a=k*pi/3
            disc((s*130,-12+27*cos(a),164+27*sin(a)),d,1,2,1.9,'black',8)
        # Temple braces curve toward the brow over the earcups.
        support=[(96,91,225),(78,109,229)] if s>0 else [(-90,86,224),(-68,91,228)]
        brace=spline([(s*124,0,182),(s*118,33,195),(s*107,68,217)]+support,6)
        grid([[p+Vector((s*xx,0,zz)) for xx,zz in
            [(-4,-9),(4,-9),(6,-7),(6,7),(4,9),(-4,9),(-6,7),(-6,-7)][::(-s)]]
            for p in brace],'dark')
        pipe([p+Vector((s*5,0,7)) for p in brace],1.65,'edge',7)
        # Inset cooling slots on the front cheek and over the brow.
        for j in range(3):
            pipe([(s*(115-j),15,102-j*10),(s*(111-j),32,103-j*10),
                  (s*(105-j),48,104-j*10)],2.8,'black',8)
        for j in range(7):
            z=194+6.4*j
            pipe([(s*28,117-j*.64,z),(s*37,114-j*.64,z+1),(s*43,111-j*.64,z+2)],2.55,'black',8)
    # Off-axis optical instrument and its projecting guard.
    o=(61,92,241);d=(.36,1,.16)
    for t,h,r,m in ((-6,17,26,'dark'),(9,5,24,'edge'),(14,6,23,'black'),(18,6,21,'steel')):
        disc(o,d,t,h,r,m)
    ring(o,d,24,21,3.4,'edge')
    disc(o,d,24,2,15,'black')
    axial(o,d,[(25,12),(26.5,13),(28,10),(29,5),(29.2,.5)],'glass')
    pipe([(76,99,252),(92,95,261),(108,88,264)],2.25,'steel')
    disc((108,88,264),(1,-.15,.1),-2,5,3.55,'edge',12)
    # Smaller blind plate opposite the optical instrument.
    o=(-68,90,228);d=(-.52,1,.13)
    disc(o,d,-6,13,13,'dark')
    disc(o,d,7,3,10,'edge')
    disc(o,d,10,3,6,'glass',16)
    # Short hooded lamp in the centre of the crown.
    o=(0,116,213);d=(0,1,.14)
    axial(o,d,[(-8,24),(4,24),(21,22),(24,22),(25,21)],'steel')
    disc(o,d,24,2,20,'black')
    disc(o,d,26,1,18,'black')
    ring(o,d,27,22,2,'edge')
    for x in range(-15,16,5):
        h=sqrt(17.5**2-x*x)
        pipe([(x,143.6-.14*z,217+z) for z in (-h,h)],1.2,'brass',7)
    flush('Optics and ear cups')

    # Drawn metal respirator, nose ridge and grille.
    loft([(4,43,47,102),(6,55,57,104),(11,63,65,109),(22,67,68,114),
          (43,66,67,120),(72,61,63,121),(99,53,54,121),
          (121,41,43,121),(136,29,32,119),(147,16,19,116),(150,5,10,114)],'steel')
    for x,r,m in ((0,6.5,'black'),(-6,1.75,'edge'),(6,1.75,'edge')):
        pipe(spline([(x,188,58),(x,184,81),(x,175,105),(x,163,125),(x,156,134)],5),r,m)
    o=(0,177,39);d=(0,1,-.035)
    for t,h,r,m in ((-5,14,36,'dark'),(8,12,34,'steel'),(18,4,31,'black')):
        disc(o,d,t,h,r,m,36)
    ring(o,d,23,31,3.5,'edge',36)
    for x in range(-24,25,6):
        h=sqrt(27.0**2-x*x)
        pipe([(x,200.6+.035*z,38+z) for z in (-h,h)],1.60,'steel',8)
    for s in (-1,1):
        # Drilled secondary breathers set into each cheek.
        o=Vector((s*42,158,97));d=Vector((s*.62,1,.26)).normalized()
        disc(o,d,-8,14,15,'dark')
        disc(o,d,3,6,17,'steel')
        ring(o,d,9,16,2.5,'edge',20)
        u=Vector((d.y,-d.x,0)).normalized();v=u.cross(d)
        for count,r in ((1,0),(6,4.4),(12,8.4)):
            for i in range(count):
                a=i*tau/count
                disc(o+r*(u*cos(a)+v*sin(a)),d,9.5,1.5,2.25,'black',8)
        # Low-pressure return line suspended beneath the ear piece.
        return_path=spline([(s*64,112,135),(s*76,128,117),(s*88,119,93),
                           (s*103,87,84),(s*120,40,96),(s*131,1,120),(s*125,-47,160)],8)
        pipe(return_path,4.7,'leather',10)
        d=Vector((s*.55,.61,-.73));o=return_path[0]
        disc(o,d,-4,10,12,'black')
        disc(o,d,5,7,10,'edge')
        pipe(return_path[1:9],7.9,'steel',12)
        disc(return_path[8],return_path[9]-return_path[7],-2,6,9,'dark',16)
    flush('Respirator and valves')

    # Continuous ribbed hoses return to couplings on the back of the helmet.
    for s in (-1,1):
        anchors=[(s*48,167,44),(s*78,180,44),(s*111,165,45),
                 (s*133,138,49),(s*143,104,63),(s*148,51,89),
                 (s*147,3,111),(s*134,-47,121),(s*97,-76,124)]
        path=spline(anchors,24)
        total=[0.]
        for a,b in zip(path,path[1:]):
            total.append(total[-1]+(b-a).length)
        radii=[19.7-3.85*cos(tau*18*x/total[-1]) for x in total]
        pipe(path,radii,'brass',16)
        for base,axis in ((path[0],path[3]-path[0]),(path[-1],path[-4]-path[-1])):
            disc(base,axis,-8,15,21,'dark')
            disc(base,axis,2,12,19,'steel')
            disc(base,axis,11,4,23,'edge')
            disc(base,axis,15,3,16,'black')
    # Rear inspection cap, vents and neck latches.
    o=(0,-127,143);d=(0,-1,0)
    for t,h,r,m in ((-10,13,41,'black'),(1,8,38,'steel'),(8,5,33,'dark'),
                    (11,4,24,'steel'),(14,3,13,'black'),(16,2,8,'edge')):
        disc(o,d,t,h,r,m)
    for i in range(8):
        a=tau*i/8
        disc((30*cos(a),-139,143+30*sin(a)),d,0,4,3,'edge',8)
    for s in (-1,1):
        for j in range(5):
            z=160-j*11
            pipe([(s*45,-127,z),(s*67,-114,z),(s*83,-99,z)],3.1,'dark',8)
        disc((s*81,-86,67),(s*.64,-.76,0),-4,15,12,'steel',20)
        disc((s*81,-86,67),(s*.64,-.76,0),10,5,8,'dark',8)
    flush('Hoses and rear cap')
    return components
