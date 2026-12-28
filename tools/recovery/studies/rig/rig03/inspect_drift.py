"""Independent texture check of the proposed 2D shifts. No changes to targets or scores."""
from direct import *
def band(original,frame,t,b):
    def feature(im):
        # Mild blur accounts for the 104 x 148 originals. Suppress low-frequency albedo differences.
        light=np.asarray(im.convert('L'))*np.asarray(im.getchannel('A'),float)/255
        return nd.gaussian_filter(light,2)-nd.gaussian_filter(light,9)
    r=feature(original);test=feature(frame)
    c=np.zeros_like(r);c[t:b]=r[t:b]
    corr=fftconvolve(c,test[::-1,::-1])[271-7:272+7,319-7:320+7]
    sy,sx=np.unravel_index(np.argmax(corr),corr.shape)
    shift=[int(sx)-7,int(sy)-7]
    m=t-shift[1];off=test[m:m+b-t]
    strength=float(corr[sy,sx]/np.sqrt((c*c).sum()*(off*off).sum()))
    return [*shift,round(strength,3)]
def inspect(out):
    p=read(out/'checks/packing.json');sheet=atlas(out,'fit');orig=atlas(out,'source')
    for k,d,i in PF:
        f=tile(sheet,d,i);r=tile(orig,d,i)
        p[k]['torso'],p[k]['hips'],p[k]['boots']=[band(r,f,a,b) for a,b in [(54,127),(125,175),(202,265)]]
        if p[k]['saturated'] or k in ['SE6','E3','E7']:
            print(k,p[k]['fit'],p[k]['torso'],p[k]['hips'],p[k]['boots'])
    save(out/'checks/optical.json',p)
if __name__=='__main__':inspect(Path(sys.argv[1]))
