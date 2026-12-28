"""Verify every alias, actor and producer against the immutable local surface."""
import sys
from types import SimpleNamespace
from motion22 import *
import weapons22 as bank
from render22 import equipment
def check():
    count=0;poses=0;info={}
    for n in SKINS:
        for item,family in bank.FAMILY.items():
            q=SimpleNamespace(name=n,scale=1.09 if n=='T51b' else 1.,power=n=='T51b',prop=(item,np.zeros(3),np.eye(3)))
            surface=equipment(q);v,f,c=surface
            local=bank.fingerprints(surface)
            reference=bank.fingerprints(bank.model(family))
            assert local==reference and local[:3]==bank.EXPECTED[family]
            assert all(b is a and not a.flags.writeable for a,b in zip(surface,bank.model(family)))
            info[family]=dict(vertices=len(v),triangles=len(f),hashes=local,mm=(np.ptp(v,axis=0)*1000).tolist())
            # The older numeric, run and identity producers also call props directly.
            assert surface is bank.props.model(item,n) or all(a is b for a,b in zip(surface,bank.props.model(item,n)))
            assert bank.fingerprints(tuple(t.astype(s.dtype) for s,t in zip(surface,bank.props.equipment(q))))==local
            count+=1
            for step in range(6):
                D=rot(15*step-37,11-step*5,150-step*60)
                p=np.array([.20,-.171,.96])*q.scale
                q.prop=item,p,D
                pos,t,col=equipment(q)
                assert np.max(abs((pos-p)@D-v))<1.e-9
                assert t is f and col is c
                poses+=1
            for wrong in [D*1.09,D*np.array([-1.,1.,1.])]:
                q.prop=item,p,wrong
                try:equipment(q)
                except ValueError:continue
                raise AssertionError('Non-rigid transform accepted')
    assert bank._visual.cache_info().currsize==4
    for item,n in [('pistol','Metal'),('huntingRifle','Jacket')]:
        q=SimpleNamespace(name=n,prop=(item,np.zeros(3),np.eye(3)))
        old=equipment(q,old=True)
        assert bank.fingerprints(old)!=bank.fingerprints(equipment(q))
    if len(sys.argv)>1:save(Path(sys.argv[1]),info)
    print('PASS',count,'identities',poses,'attachments,',count*2,'invalid transforms rejected, 2 substitutions detected')
    for k,v in info.items():print(k,v['triangles'],np.array(v['mm']).round(2),v['hashes'][-1][:12])
if __name__=='__main__':check()
