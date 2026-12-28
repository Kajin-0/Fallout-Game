"""Choose the placement method before judging rendered exposure holds."""
from common import *
import numpy as np, itertools, gait as G, joints
def quant(rows,k):
    v=np.array([r[k] for r in rows]);idx=int(np.argmax(v))
    return dict(p50=float(np.median(v)),p95=float(np.percentile(v,95)),max=float(v[idx]),case=rows[idx]['label'])
def approaches(c):
    report={}
    for strategy in ['delay','snap','bridge']:
        data=[]
        for a,b,i in itertools.product(range(6),range(6),range(2)):
            s=1 if i else -1
            prev=G.track(c,a,a,1-i,148,'walk',strategy)
            cur=G.track(c,a,b,i,148,'walk',strategy)
            xy=[];yaw=[prev[-2]['yaw']];p=[];lab=f'{HEAD[a]}→{HEAD[b]} {"R" if i else "L"}'
            for k,q in enumerate(prev[-9:-1]+cur[:9]):
                v=G.VEC[a if k<8 else b]
                root=G.mul(v,(k-8)/32)
                pt=G.markers(c,q,s,c['armor']['shoeOut'])
                xy.append(G.add(root,G.project(c,pt['flat'],148)))
                p.append(G.add(root,G.project(c,joints.ground(q,q['pelvis']),148)))
            yaw.extend(q['yaw'] for q in cur)
            data.append(dict(label=lab,flat=max(math.dist(x,y) for x,y in itertools.combinations(xy,2)),
                yawJump=max(abs(G.turnAngle(x,y,s)) for x,y in zip(yaw,yaw[1:])),
                hipJump=max(math.dist(x,y) for x,y in zip(p,p[1:])),hipStep=math.dist(p[7],p[8]),
                reach=max(r['reach'] for r in cur),seamYaw=abs(G.turnAngle(yaw[0],yaw[1],s))))
        report[strategy]=dict(test='Continuous anchors at 10 ms before hold and encoding. 148 px. Foot centre, same physical side.',
          summary={k:quant(data,k) for k in ['flat','yawJump','hipJump','hipStep','seamYaw','reach']},rows=data)
        print(strategy,{k:round(v['max'],4) for k,v in report[strategy]['summary'].items()})
    natural=42*math.sqrt(3)*math.sin(math.radians(22.5))
    report['ground']=dict(angle=22.5,game=[42,40],naive=[42,natural],ratio=40/natural,
         sizes={h:dict(sideM=math.hypot(*G.inv_step(c,1,h)),diagonalM=math.hypot(*G.inv_step(c,2,h))) for h in [96,148,214]})
    return report
if __name__=='__main__':save(Path(sys.argv[1])/'checks/alternatives.json',approaches(read('config.json')))
