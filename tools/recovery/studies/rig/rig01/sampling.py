"""Secondary cadence test on actual constrained frames, no image interpolation."""
import json,math,sys
from pathlib import Path
import numpy as np
from export import HEAD, VECTORS, read, save
def sample(work,dest):
    allposes=read(work/'dense.json');report=[]
    for suit,views in allposes.items():
        for direction,world in zip(HEAD,VECTORS):
            poses=views[direction];vec=np.array(world,dtype=float)
            for h in (96,148,214):
                for count in (8,16,32):
                    z=h/202;hop=32//count;step=vec*hop/16
                    edges=[];flat=[];support=[]
                    for i in range(0,32,hop):
                        # Index 8 is the R heel and index 24 is the L heel.
                        j=(i-8)%16;side='R' if 8<=i<24 else 'L'
                        role='heel' if j<4 else 'toe' if j>=8 else 'flat'
                        def point(k):
                            p=poses[k%32][side]
                            return z*(np.mean([p['heel'],p['toe']],0) if role=='flat' else np.array(p[role]))
                        jump=float(np.linalg.norm(step+point(i+hop)-point(i)))
                        if role=='flat':flat.append(jump)
                        edges.append({'sourceTick':i,'pivot':role,'side':side,'boundary':jump,
                                      'zMinMeters':min(poses[i][side]['zMeters'])})
                    # Hold the complete drawing and advance the root only when
                    # the sample changes. Measure 60 Hz world-space root jumps.
                    num=math.ceil(640*3*60/1000)
                    displayed=[math.floor((f*1000/60)/(20*hop)+1e-8)*step for f in range(num)]
                    delta=np.linalg.norm(np.diff(displayed,axis=0),axis=1)
                    report.append({'outfit':suit,'heading':direction,'height':h,'samples':count,
                      'ms':20*hop,'heldSlipPx':0,'rootPeak60Hz':float(delta.max()),
                      'rootRms60Hz':float(np.sqrt(np.mean(delta**2))),
                      'peakBoundaryPx':max(e['boundary'] for e in edges),'meanBoundaryPx':float(np.mean([e['boundary'] for e in edges])),
                      'flatBoundaryPx':max(flat),'stepGridResidual':float(np.linalg.norm(vec-[vec[0],vec[1]*math.sin(math.radians(22.5))/math.sin(math.asin(40/(42*math.sqrt(3))))])),
                      'edges':edges})
    summary={}
    for count in (8,16,32):
        rows=[q for q in report if q['height']==148 and q['samples']==count]
        summary[count]={k:max(q[k] for q in rows) for k in ['peakBoundaryPx','flatBoundaryPx','rootPeak60Hz','rootRms60Hz']}
    info={'method':'Straight, unrecentered, exposure-held visual root. 50 Hz scene samples decimated at factors 4, 2, 1. Grounded pivot on each side of every edge including toe release. Distinct from the bounded correction. No turn, stop or neutral included.',
          'scope':'Evaluated F-curves and IK only. All poses in the exported atlases use the eight-exposure timing.',
          'worst148':summary,'rows':report}
    save(dest/'checks'/'sampling.json',info);print(summary)
if __name__=='__main__':sample(Path(sys.argv[1]),Path(sys.argv[2]))
