"""Examine source interpolation independently from the discrete runtime route."""
from curves22 import *
from probe22 import scan
from cloth22 import install
from controls22 import correct
def bank(q,b,parts=3,pattern='.'):
    import re
    out={}
    from live22 import plain
    for k,seq in clips(plain(b)):
        if not re.search(pattern,k) or '/Stride' in k:continue
        rows=out.setdefault(k.split('/')[0]+'/Keys',[])
        for a,c in zip(seq,seq[1:]):
            for t in np.arange(1,parts+1)/(parts+1):
                x=interp(q,a,c,t)
                if k.startswith(('pistol/','smg10/','huntingRifle/')):
                    from pads22 import posture
                    x.indexArc=round(float(mix(posture(a),posture(c),t)),6)
                x.sample_name=a.label+'>'+c.label+'@'+str(t)
                rows.append(x)
    return out
if __name__=='__main__':
    n,label,parts=sys.argv[1:4];pat=sys.argv[4] if len(sys.argv)>4 else '.'
    q=actor(n);b=unique(original(q));install(q);b=correct(q,b)
    out=bank(q,b,int(parts),pat)
    print(n,label,len(ordered(out)),flush=True)
    scan(q,out,label,4)
