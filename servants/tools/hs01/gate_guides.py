"""Articulated, illustrative shoulder volumes on the fitted human landmarks.

These closed lofts are separate guides. Their radii are estimates in metres.
They do not influence the character, alter joint transforms or measure muscle.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from thorax import normalized

PALETTE = dict(bone='dedbc4', thorax='547e9d', scapula='b5d5eb',
               deltoid='ff9452', pec='e74d6a', rear='39c2b1',
               biceps='eec657', triceps='8071e6', trap='ce69bc')


class Diagram:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.n = 0

    def loft(self, key, points, width, depth, across, count=12, sides=14):
        """Sweep shaped cross sections along an attachment path."""
        t = np.linspace(0, 1, count)
        control = np.asarray(points)
        knots = np.linspace(0, 1, len(control))
        centers = PchipInterpolator(knots, control)(t)
        tangent = normalized(np.gradient(centers,axis=0))
        b = normalized(np.cross(tangent, across))
        a = np.cross(b,tangent)
        for j in range(1,count):
            if a[j]@a[j-1] < 0:
                a[j] *= -1
                b[j] *= -1
        angle = np.arange(sides)*2*np.pi/sides

        def sweep(radius, phase, direction):
            size = PchipInterpolator(knots, radius)(t)
            return (size[:,None]*phase)[...,None]*direction[:,None,:]

        ring = centers[:,None,:] + sweep(width,np.cos(angle),a) + sweep(depth,np.sin(angle),b)
        v = np.vstack([ring.reshape(-1,3), centers[[0,-1]]])
        idx = np.arange(count*sides).reshape(count,sides)
        i = idx[:-1].ravel()
        j = np.roll(idx[:-1],-1,axis=1).ravel()
        f = np.vstack([np.c_[i,j,j+sides],np.c_[i,j+sides,i+sides],
                       np.c_[idx[0],np.full(sides,len(v)-2),np.roll(idx[0],-1)],
                       np.c_[idx[-1],np.roll(idx[-1],-1),np.full(sides,len(v)-1)]])
        self.faces.append(f+self.n)
        self.vertices.append(v)
        self.n += len(v)
        self.colors.append(np.tile([*bytes.fromhex(PALETTE[key]),15],(len(f),1)))

    def bone(self,u,v,w):
        r = np.cross(v-u, np.eye(3)[np.argmin(abs(v-u))])
        self.loft('bone',[u,v],[w,w],[w,w],r,2,8)

    def mesh(self):
        return np.vstack(self.vertices),np.vstack(self.faces),np.vstack(self.colors)


def anatomy(rest, p, turn, guides):
    """Thorax, girdle, arm and fold attachments on shared landmark indices."""
    out = Diagram()
    x,y,z = turn[7].T
    origin = p[7]
    rib = origin+.028*y
    out.loft('thorax',[rib+h*z for h in [-.276,-.218,-.127,-.02,.044,.067]],
             [.095,.144,.168,.170,.123,.068],[.072,.092,.104,.109,.082,.045],x,22,32)
    sternum = rib+.107*y
    out.bone(sternum+.024*z,sternum-.158*z,.011)
    out.bone(p[7],p[11],.022)
    for ii,s in enumerate([1,-1]):
        j = 14+32*ii
        sc,ac,sh = p[j-2:j+1]
        elbow,wrist = p[j+3],p[j+6]
        f = normalized(elbow-sh)
        side = turn[j][:,0]*s
        ant = normalized(np.cross(f,side))*-s
        lateral = normalized(np.cross(ant,f))*-s
        blade = origin+turn[7]@(guides[ii]-rest[7])
        bx = turn[j-1][:,0]*s
        bz = turn[j-1][:,2]
        # Broad triangular blade, scapular spine, acromion and clavicle.
        inferior = blade-.081*bz-.018*bx
        ridge = blade+.084*bz
        out.loft('scapula',[inferior,blade,blade+.058*bz,ridge],
                 [.010,.052,.064,.046],[.005,.010,.012,.005],bx)
        out.bone(ridge-.035*bx,ac,.012)
        out.bone(ac,sh,.017)
        out.loft('bone',[sc,sc*.67+ac*.33+.012*y,sc*.28+ac*.72-.010*y,ac],
                 [.011,.008,.009,.012],[.010,.009,.009,.012],z)
        out.bone(sh,elbow,.015)
        out.bone(elbow,wrist,.016)
        out.bone(wrist,p[j+7],.018)
        # Trapezius fans from the cervical spine and upper back to the acromion.
        mid = p[9]-.044*y
        out.loft('trap',[mid,origin+s*.051*x-.076*y+.013*z,ridge-.010*y,ac],
                 [.022,.090,.044,.013],[.014,.022,.018,.011],z)
        out.loft('trap',[origin-.084*y-.21*z,origin+s*.047*x-.087*y-.087*z,ridge],
                 [.010,.050,.020],[.008,.017,.012],s*x)
        # Pec converges from sternum and clavicle towards the upper humerus.
        out.loft('pec',[sternum-.041*z+.014*s*x,sternum-.027*z+.092*s*x,
                        .33*sc+.67*sh+.057*y-.031*z,sh+.082*f+.030*ant],
                 [.068,.070,.045,.014],[.014,.025,.026,.011],z)
        # Latissimus and teres major form the posterior axillary fold.
        root = p[4]+turn[4]@[s*.061,-.081,0.]
        out.loft('rear',[root,rib+.115*s*x-.079*y-.152*z,
                         blade+.047*bx-.026*bz,sh+.101*f-.022*ant],
                 [.034,.066,.045,.012],[.017,.031,.030,.010],s*x-.26*y)
        out.loft('rear',[inferior,blade+.041*bx,sh+.093*f-.025*ant],
                 [.016,.025,.014],[.012,.021,.012],z)
        # Anterior and posterior bellies run from the shoulder to opposite
        # sides of the hinge. Distal biceps inserts beyond the elbow.
        out.loft('biceps',[sh-.013*lateral,sh+.095*f+.016*ant,
                  sh+.177*f+.027*ant,elbow-.044*f+.017*ant,
                  elbow+.031*normalized(wrist-elbow)+.014*ant],
                 [.015,.031,.036,.020,.006],[.012,.022,.028,.021,.007],lateral)
        out.loft('triceps',[sh-.020*ant,sh+.091*f-.024*ant,
                           sh+.169*f-.023*ant,elbow-.056*f-.016*ant,elbow-.015*ant],
                 [.020,.041,.044,.029,.011],[.016,.025,.027,.021,.010],lateral)
        # Cap bridges the acromion and lateral insertion, separate from both bellies.
        out.loft('deltoid',[ac-.015*f,sh-.025*f,sh+.021*f+.019*lateral,
                            sh+.085*f+.029*lateral,sh+.152*f+.033*lateral],
                 [.016,.044,.058,.045,.009],[.013,.039,.042,.030,.008],ant,18,20)
    return out.mesh()
