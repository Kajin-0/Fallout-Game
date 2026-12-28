"""Opposing X depth passes for moving limbs and shoulder mounts.
The two rasters meet on a common YZ grid. Penalty rows follow triangles
in bind space, not objects shifted after rendering.
"""
from interference import *
from sculpt import derivatives
class Gap:
    def __init__(self,a):
        self.a=a;self.groups={};self.cross=1460.
        def part(names):
            obs=select(a,names)
            if names==['Backplate']:obs=[p for p in obs if 'Fan •' in p[0]]
            ix=ids(obs)
            tri=triangles(a,obs)
            strip=np.full(len(a.v),-1,'i4');strip[ix]=np.arange(len(ix))
            return a.v[ix].copy(),strip[tri],tri
        for s,j in SIDES:
            glove=part(['Glove.'+s,'Vambrace.'+s])
            leg=part(['Cuissard.'+s,'Hip cheeks.'+s,'Pelvis','Lumbar','Seat.'+s])
            self.groups['hand'+s]=(j,glove,leg,.014)
            shoulder=part(['Pauldron.'+s]);hose=part(['Intake.'+s,'Temple.'+s])
            self.groups['hose'+s]=(j,shoulder,hose,.0035)
            upper=part(['Vambrace.'+s])
            trunk=part(['Cuirass'])
            self.groups['armpit'+s]=(j,upper,trunk,.006)
            self.groups['fan'+s]=(j,shoulder,part(['Backplate']),.003)
        self.groups['thigh']=(1,part(['Cuissard.R']),part(['Cuissard.L']),.001)
        self.sh=Front(T/'bin/surface.so',370,411)
        self.cm=np.array([[0.,320.,0.,185.],[0.,0.,-320.,589.],[1.,0.,0.,0.]])
    def measure(self,m,dm=None,scale=1):
        reports={};rows=[]
        for name,(j,A,B,bias) in self.groups.items():
            passes=[]
            for sign,(v,f,F) in [(-j,A),(j,B)]:
                V=self.cm.copy()
                V[2,0]=sign
                t,uv,z=self.sh(v,f,camera_x(V,m))
                passes.append((t.copy(),uv.copy(),z.copy(),F,-V[2,:3]))
            ta,ua,za,fa,va=passes[0];tb,ub,zb,fb,vb=passes[1]
            overlap=za+zb
            pen=overlap+bias
            reports[name]=[round(float(np.max(overlap)),5),int((overlap>0).sum())]
            if dm is None:continue
            iy,ix=np.where(pen>0)
            if not len(ix):continue
            # Seek a small physical air gap. Retain a representative sample
            # from the deepest patch plus a rim of adjacent vulnerable points.
            p=pen[iy,ix]
            order=np.argsort(-p)[:100]
            ii=order[::max(1,len(order)//12)]
            y,x=iy[ii],ix[ii]
            def equation(t,uv,tri,normal):
                r,s=uv[y,x].T
                return derivatives(self.a.v,tri[t[y,x]],np.c_[1-r-s,r,s],np.tile(normal,(len(x),1)),m,dm)
            jac=equation(ta,ua,fa,va)+equation(tb,ub,fb,vb)
            weight=scale*(self.cross if name=='thigh' else 8380. if name.startswith('hand') else 6220.)/math.sqrt(len(x))
            rows.append((weight*jac,weight*p[ii]))
        return reports,rows
if __name__=='__main__':
    head=Path(sys.argv[1]);g=Gap(Look(head,'suit'));seq=Movement(False,Path(sys.argv[2]))
    for t in [0.,4.,4.5,5.,5.5,6.,7.,*np.arange(8.,16.,.5),36.5,37.,39.]:
        m=g.a.bones.solve(seq.passage(t))[0]
        print(t,[v[0] for v in g.measure(m)[0].values()])
