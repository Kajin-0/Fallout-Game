"""Correction one. Redistribute support and the counter-swing. Use signed coverage
on all six outlines, including inner arm and boot gaps where nearest-curve ICP
can pull the two limbs together. Dimensions, marks and viewpoints stay frozen."""
from fit import *
def trajectory(q):
    p=[v.copy() for v in q.values()]
    for i,c in enumerate(p):
        # Hip lead counterbalances the chest. The lifted opposing elbow comes
        # forward on the passing drawing and clears the belt on the reach.
        c['hips']=[20,14,16,8,-4,-14,-18,-7][i]
        if i==0:
            c.update(side=.034,advance=-.070,height=.982,tilt=2.6,twist=-4,lean=1.5,
                armR=-4,armL=-18,bendR=20,bendL=25,kneeR=19,stanceR=.17,pitchR=-45,flexR=4,strideR=-.144)
        if i==2:
            c.update(stanceR=.158,stanceL=.198,kneeL=22,kneeR=6,armR=-23,bendR=25,outR=14,shrugR=3.5,
                     armL=-7,bendL=25,twist=-17,advance=-.006,tilt=0.5)
        if i==6:
            c.update(stanceR=.19,stanceL=.156,hips=-16,twist=23,armL=-24,bendL=19,armR=-5,bendR=26)
    return p
class Pressure(Cycle):
    def __init__(self,folder):
        super().__init__(folder)
        self.fields={}
        for k in keys:
            for n,m in enumerate([self.art[k],self.fixed[k]]):
                # Signed distance at centers of original registered pixels.
                s=np.where(m,-nd.distance_transform_edt(m)+.5,nd.distance_transform_edt(~m)-.5)
                self.fields[k,n]=nd.gaussian_filter(s,.57)
        self.reg[len(self.bias)//2:]*=.74
        self.reg[:len(self.bias)//2]*=.78
        self.bias*=.74
        self.width=3.7
    def predict(self,i,c):
        m,p,f,j,ds=self.bones.solve(c);e=[]
        for d,v in zip(BEARINGS,CAMS):
            k=d+str(i+1)
            for n in old['common'][k]:
                x,y,w=ref(k)[1][n]
                r=v[:2,:3]@f[n]+v[:2,3]-[x,y]
                a={'knee':1.72,'shoulder':2.62,'wrist':3.83,'elbow':2.75,'crown':2.36,'heel':1.9,'toe':2.64}[n.rstrip('RL')]
                if k in ('E3','W3') and n.startswith('wrist'):a=6.8
                if k=='NE1' and n=='crown':a=4.2
                e.extend(r/np.power(1+(r/12)**2,.20)*a)
        for s,sgn in SIDES:
            # Keep readable motion of the hands, and a safe bend at full extension.
            hip=p['thigh.'+s]
            e.append(max(0.,np.linalg.norm(hip-p['foot.'+s])-.908)*5800.)
        e.extend(body(p,f,ds,c))
        # Counter-turn prior relative to contact and passing drawings.
        e.append((c['hips']-[15,12,17,7,-7,-13,-16,-6][i])*2.75)
        return m,np.array(e),np.array([f[b] for b in ('heelR','toeR','heelL','toeL')])
    def partials(self,i,mat,gradient=True):
        if not gradient:return super().partials(i,mat,False)
        rows=[];pred={}
        for d,v in zip(BEARINGS,CAMS):
            k=d+str(i+1);tri,bary,_=self.raster(mat,v);a=tri>=0;pred[k]=a
            (y,x),q,g,_=edge(a)
            o=iou(a,self.fixed[k]);b=iou(a,self.art[k])
            focus=1+.4*(k in ('SE3','NE7','NE1','E3','W3'))+.67*(k=='W1')
            balance=1+min(3.4,max(0,.814-.50*o-.50*b)*36)
            area=np.sum(self.art[k]|a)
            # The signed integral of mismatch saturates away from the edges.
            # Its normal derivative still pulls distant unmatched limbs inward.
            sd=np.stack([nd.map_coordinates(self.fields[k,n],q[:,::-1].T,order=1) for n in (0,1)])
            target=(.60*np.tanh(sd[0]/self.width)+.40*np.tanh(sd[1]/self.width))*self.width
            w=focus*balance*17100/area
            face=self.tris[tri[y,x]];uv=bary[y,x];weights=np.c_[1-uv.sum(axis=1),uv]
            bind=self.v[face];xyz=(bind[:,:,:3]*weights[:,:,None]).sum(axis=1)
            bn=bind[np.arange(len(x)),weights.argmax(axis=1)]
            bone=np.where(bn[:,5]>.5,bn[:,3],bn[:,4]).astype(int)
            A=np.empty((len(x),3,4));A[:,:,3]=g@v[:2,:3]
            A[:,:,:3]=A[:,:,3,None]*xyz[:,None,:]
            rows.append((target,np.full(len(x),w),bone,A))
        return pred,rows
    def couple(self,z,feet):
        a=super().couple(z,feet)
        # Contact is exact through full load. Rolling off the toes gets some latitude.
        return a*np.tile([.79,.75,.79,.75,.75,.71,.81,.65,1.6,.72,.72,.72],2)
    def move(self,out,origin):
        p=trajectory(origin)
        z=np.clip((np.array([[v[n] for n in self.names] for v in p])-self.start)/self.scale,self.low,self.high)
        best=1.e12;log=[]
        # Fixed size trust-region solve. Select on common scale objective, not step size.
        for it in range(24):
            self.width=3.35 if it<7 else (2.35 if it<16 else 1.6)
            pred,H,G,c=self.evaluate(z)
            scores=self.stats(pred);q=np.array(list(scores['scores'].values()))
            clean=np.array([iou(pred[k],self.art[k]) for k in keys])
            gaps=np.maximum(0.,.807-(.49*q+.51*clean))
            penalty=0
            for i,l in enumerate(z):
                k=self.values(i,l);m,points,f,joints,diag=self.bones.solve(k)
                penalty+=np.sum(np.square(body(points,f,diag,k)))
            focus=np.array([1.45 if k in ('W1','NE7','NE1','E3','W3') else 1.8 if k=='SE3' else 1 for k in keys])
            loss=float((focus*(1-.48*q-.52*clean+18*gaps*gaps)).sum()*45500+c['travel']+.50*c['anatomy']+.55*c['prior']+penalty*4)
            info=dict(k=it,total=loss,parts=c,**scores);log.append(info)
            print('contact',it,round(loss),round(scores['mean']*100,2),scores['worst'],round(scores['min']*100,2),
              'SE3',round(scores['scores']['SE3']*100,2),round(penalty),flush=True)
            if loss<best:best=loss;index=it;chosen=z.copy();selected=pred
            if it==23:break
            a=self.active.ravel();H=H[a][:,a];G=G[a]
            L=np.linalg.cholesky(H+np.eye(a.sum())*(15. if it<5 else 10.)**2)
            dz=np.zeros_like(z)
            dz[self.active]=lsq_linear(L.T,np.linalg.solve(L,-G),
                     (self.cat[:,0]-z[self.active],self.cat[:,1]-z[self.active]),method='bvls').x
            z=np.clip(z+dz*(.86 if it<10 else .68),self.low,self.high)
        poses={str(i+1):{n:round(float(v),8) for n,v in self.values(i,q).items()} for i,q in enumerate(chosen)}
        proof=solveproof([self.bones.solve(p)[2] for p in poses.values()])
        save(out/'poses.json',poses);save(out/'transfer.json',dict(trace=log,chosen=index,support=proof))
        print('selected',index);print('support',proof);summarysheet(selected,out/'chosen.png')
if __name__=='__main__':
    folder,prev,out=map(Path,sys.argv[1:4]);out.mkdir(exist_ok=True,parents=True)
    model=Pressure(folder);model.move(out,read(prev/'poses.json'))
