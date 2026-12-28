"""Evaluate real tread landmarks and nearest moving shell samples before baking."""
from interference import *
from ground import games,support_vertices
from walkpair import inspect
def measure(root,q):
    path=q/'controls.json'
    stage=q/'observed.json'
    seq=Movement(False,path);rig=Look(root,'suit')
    m=np.array([rig.bones.solve(seq.walk(i/32.))[0] for i in range(257)])
    marks={}
    for s,j in SIDES:
        for k,rec in support_vertices(root,'suit',s,rig.bones)[1].items():
            i=rig.bones.index[rec['bone']]
            marks[k]=m[:,i,:,:3]@rec['bind']+m[:,i,:,3]
    y=games(marks)['projected']['148']['same40']['continuous']['endToEnd']
    print('foot mean / peak',y['mean'],y['max'],flush=True)
    record={'fixedTread':y}
    scan=read(q/'screen.json')
    for h in [True,False]:
        kind=who(h);model=Look(root,kind,spec(h))
        seq=Movement(h,path);seqguard=Contacts(root,h);samples={};scores=scan[kind]['keys']
        for i in list(range(0,640,20))+[550,570]:
            c=seq.walk(i/80)
            samples[str(i)]=seqguard.sample(c)
        print(kind,'contacts at ms',[(k,[name for name,o in entries.items() if sum(o[:2])]) for k,entries in samples.items() if any(sum(o[:2]) for o in entries.values())][:18])
        tops={};detail={}
        for i,c in enumerate(seq.key):
            mat=model.bones.solve(c)[0]
            for d in dirs:
                k=d+str(i+1);cam=viewmat(h,d)
                tri,uv,z=model.F(model.v,model.f,camera_x(cam,mat))
                top=int(np.where(tri>=0)[0].min());tops[k]=top
        serious=['SW4','W8','NW6','NW8','NE2','E7'] if h else ['NE1','E3','SE3','W1','NE7','SE6','SE7','W8','SW4']
        selected=list(dict.fromkeys(serious+[min(scores,key=lambda k:scores[k]['iou'])]))
        print('lift',tops['SE6']-tops['SE7'],'errors',[(k,round(100*scores[k]['iou'],2)) for k in selected],flush=True)
        inspect(root,q,h,selected,1)
        record[kind]=dict(hits=samples,top=tops,roles=selected)
    save(stage,record)
if __name__=='__main__':measure(*map(Path,sys.argv[1:]))
