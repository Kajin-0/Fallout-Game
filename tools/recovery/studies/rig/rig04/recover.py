"""Triangulate paired graphic observations to constrain neutral shape, with residuals."""
from standing import *
def triangulate():
    groups={}
    for k,yaw in spec['yaw'].items():
        a,b=np.deg2rad([yaw,spec['elevation']])
        ca,sa,c,s=np.cos(a),np.sin(a),np.cos(b),np.sin(b)
        for name,p in OBS['art'][k].items():
            if name in ['waist','shoulder','helmetEnd','belt','pelvis','heel','toe','shinBreak']:continue
            far=name.startswith('far')
            tag=(name[3].lower()+name[4:]) if far else name
            u,v=(np.array(p)-reg['origins'][k])/reg['ppm']
            if tag in ['ear','port','elbow','lip','tip','wrist','knee','ankle','chest']:
                if tag=='knee' and far and abs(yaw)==150:continue
                if tag in ['knee','port']:tag+='.'+str(abs(yaw) if tag!='knee' else (30 if abs(yaw)==30 else 90))
                sign=(1 if yaw>0 else -1)*(-1 if far or (tag=='port.150' and k=='NE') else 1)
            else:sign=1
            if tag=='visor' and abs(yaw)==90:continue
            if tag=='chest':continue
            A=np.array([[-sign*ca,sa,0],[sign*s*sa,s*ca,-c]])
            groups.setdefault(tag,[]).append((k+('*' if far else ''),A,[u,v]))
    d={}
    for n,g in groups.items():
        A=np.vstack([e[1] for e in g]);b=np.hstack([e[2] for e in g])
        assert np.linalg.matrix_rank(A)==3
        p=np.linalg.lstsq(A,b,rcond=None)[0]
        errs={k:np.around((M@p-q)*reg['ppm'],2).tolist() for k,M,q in g}
        d[n]=dict(xyz=p.round(5).tolist(),error=errs)
        print(n,p.round(4),'rms',round(np.sqrt(((A@p-b)**2).mean()*2)*160,1),errs)
    save(DATA/'triangulation.json',d)
if __name__=='__main__':triangulate()
