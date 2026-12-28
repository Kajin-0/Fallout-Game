"""Reinforce hems, cap and piping at an extreme bend."""
from seam22 import Patch
from cloth22 import *
def build(q):
    arr=[]
    def add(s,group,c,r,amount=.79,low=.775):
        fix=Patch(q,s,c,r,.96,.46,amount=amount,minimum=low)
        fix.blend*=ramp(q.v[fix.ids,2],.074,.111)[:,None]
        arr.append((group,s,fix))
    if q.name=='Vault':
        add(1,'tuck',[0,.141,1.096],[.202,.107,.179],.64,.547)
        for s in (1,-1):
            add(s,'ankle',[.274,-.075,.170],[.127,.098,.059],.73,.81)
            add(s,'axilla',[.204,-.046,1.293],[.052,.141,.082],.62,.56)
            add(s,'cap',[.255,.009,1.413],[.091,.115,.182],.59,.49)
            add(s,'cuff',[.322,-.060,1.217],[.071,.086,.109],.47,.69)
            add(s,'leg',[.139,.004,1.046],[.078,.225,.111],.61,.64)
            add(s,'lift',[.224,-.024,1.498],[.072,.092,.087],.45,.47)
            add(s,'rear',[.252,-.122,1.433],[.100,.103,.125],.37,.49)
    elif q.name=='Jacket':
        add(-1,'cap',[.233,-.037,1.412],[.095,.15,.185],.72,.59)
        add(-1,'rise',[.276,-.033,1.357],[.082,.117,.121],.64,.53)
        add(-1,'slide',[.245,-.142,1.456],[.093,.120,.128],.45,.62)
        add(-1,'elbow',[.322,-.047,1.247],[.094,.088,.147],.49,.47)
        add(1,'bare',[.31,-.092,1.343],[.086,.095,.091],.54,.71)
        for s in (1,-1):
            add(s,'ankle',[.284,-.106,.133],[.137,.096,.058],.8,.79)
            add(s,'arch',[.318,-.044,.123],[.111,.119,.063],.75,.80)
            add(s,'rib',[.108,-.137,1.155],[.121,.092,.122],.75,.73)
            add(s,'legging',[.154,-.038,.45],[.105,.14,.103],.52,.70)
            add(s,'pelvis',[.069,.088,.904],[.108,.097,.110],.78,.73)
    elif q.name=='Metal':
        for s in (1,-1):
            add(s,'tape',[.128,.112,1.402],[.072,.118,.129],.75,.60)
            add(s,'waist',[.074,.111,1.013],[.152,.079,.130],.56,.61)
            add(s,'hook',[.297,-.030,1.143],[.073,.109,.119],.73,.65)
            add(s,'front',[.123,.090,.943],[.143,.114,.134],.55,.55)
            add(s,'arch',[.276,.062,.155],[.147,.153,.15],.99,.55)
            add(s,'ankle',[.277,-.109,.141],[.142,.123,.115],.88,.61)
            add(s,'pelvis',[.052,.091,.902],[.176,.086,.150],.59,.578)
    return arr
def solve(q,v):
    if not hasattr(q,'tucks'):q.tucks=build(q)
    mount={}
    for s in [1,-1]:
        j=5 if s==1 else 9
        u=(q.d[1].T@unit(q.p[j+1]-q.p[j]))
        high=ramp(u[2],.53,.85)
        twist=ramp(u[2],.02,.325)*ramp(u[1],.54,.30)
        close=ramp(u[1],.62,.93)
        t=12 if s==1 else 16
        peak=angle(q.p[t+1]-q.p[t],-q.d[0,:,2])
        elbow=angle(q.p[j+1]-q.p[j],q.p[j+2]-q.p[j+1])
        lean=angle(q.d[0,:,2],q.d[1,:,2])
        mount[s]=dict(tape=close,cuff=max(close,ramp(elbow,80.,102.)),
            hook=1.,waist=ramp(lean,11.,40.),front=ramp(peak,68,96),
            leg=.83,lift=high,slide=twist,rib=1.,rise=high,tuck=ramp(lean,12,52),
            ankle=1.,arch=1.,legging=1.,axilla=close,rear=twist,cap=high,
            elbow=max(twist,ramp(elbow,46.,85.)),bare=ramp(u[2],-.07,.3),
            pelvis=ramp(peak,54,97))
    for k,s,p in q.tucks:
        p.apply(v,mount[s][k])
def sole(q,t,factor=.43,back=.31,swing=.05,limit=.034):
    # Slide the rigid greave along its upper strap as the raised toe
    # pitches towards the shin. Allow a smaller roll about the strap.
    for j,s in ((13,1),(17,-1)):
        rest=np.linalg.inv(q.bind[j+1])[:3,3]
        A=t[j+1,:3,:3]
        S=t[j,:3,:3]
        r=A.T@S
        shift=A.T@(t[j,:3,3]-t[j+1,:3,3])
        fore=np.array([.285*s,.073,.206])
        heel=np.array([.275*s,-.152,.206])
        offset=-(r@fore+shift-fore)[2]
        low=-(r@heel+shift-heel)[2]
        rise=np.clip((offset-.029)*factor,0.,limit)
        drop=np.clip((low-.071)*back,0.,limit)
        vertical=rise+drop
        if vertical:
            # In deep dorsiflexion the hem catches on the tongue.
            # Lift the guard clear in shoe space. Taking up additional
            # slack along the shin would hit the back of the knee.
            catch=ramp(offset,.088,.100)
            T=turn(S,A,(swing-.026*catch)*ramp(max(offset-.014,low-.06),.02,.081))
            pivot=rest+[0,0,.189]
            extra=min(.016,max(.0,(offset-.029)*.50-.034))
            dist=mix(vertical,.034,catch)*S[:,2]+extra*A[:,2]
            t[j,:3,:3]=T
            t[j,:3,3]+=(S-T)@pivot+dist
    return t
