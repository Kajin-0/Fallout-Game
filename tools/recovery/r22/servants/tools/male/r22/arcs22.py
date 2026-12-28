"""Propagate the elbow pole and distribute axial rotation along a limb."""
from balance22 import *
from controls22 import update,swivel,clampWrist

def dial(q,x,j):
    parent=x.d[PARENT[j]]
    u=up(x,j)
    ray=parent@unit(q.home[j+1]-q.home[j])
    return phase(align(ray,u)@parent[:,0],project(x,j),u)
def humerus(q,x,j):
    # Prevent the shortest-line decomposition from pasting all of the roll
    # into the upper sleeve on a fall. Roll out through the radius, keeping
    # the hand free to turn except on a floor, face or equipment contact.
    a=dial(q,x,j);b=dial(q,x,j+1)
    if x.clip=='Chunk' and x.i>=14:
        f=np.clip((x.i-14)*.5,0,1.)
        target=mix(a,20. if j==5 else -34.,f)
        if j==5:
            axial(x,j+1,(target-a)*.79)
            x.d[j+2]=about(axis(x,j),(target-a)*.79)@x.d[j+2]
        axial(x,j,target-a)
        a=target;b=dial(q,x,j+1)
    if max(abs(a),abs(b))<=57:return
    u=up(x,j+1)
    c=phase(project(x,j+1),align(axis(x,j),u)@x.d[j+2,:,0],u)
    # Quadratic springs to the two parent frames, with an extra stop at
    # 70 degrees at the sleeve and 86 across the radius.
    def cost(t,nominal):return .25*t*t+2.75*max(0.,abs(t)-nominal)**2
    # Find a low-twist branch on a circle. Avoid going through zero when
    # the elbow has passed overhead.
    def wrap(t):return ((t+180.)%360.)-180.
    def score(t):
        h=wrap(b-t)
        u=np.clip((-h+1.7*c)/2.7,-48,48) if abs(h-c)<180 else np.sign(h)*29
        return (cost(wrap(a+t),57)+.16*t*t+cost(wrap(h+u),79)+1.54*cost(wrap(c-u),30)+.16*u*u,t,u)
    best,t,u=min(score(t) for t in range(-105,106,3))
    axial(x,j,t)
    h=dial(q,x,j+1)
    delta=0 if abs(h-c)>180 else np.clip(.53*c-.31*h,-52.,52.)
    axial(x,j+1,delta)
def glide(q,x,j):
    # The acromion rises and advances as the arm travels overhead. Limit
    # motion by the existing shrug, wrist constraint and extended reach.
    if x.k=='classic/interact' and x.i<9:return
    v=x.p[j+1]-x.p[j]
    spine=x.d[1]
    a=spine.T@unit(v)
    lift=np.clip((a[2]+.58)/1.28,0.,1.)
    k=j-1;p=x.p[k];d=x.p[j]-p
    current=(spine.T@d)[2]
    goal=.043*lift-.026
    rise=min(lift*.05,max(0,goal-current))
    if rise<.002:return
    bias=spine@[0,.015*lift*a[1],rise]
    old=x.p[j].copy();maximum=sum(q.L[j:j+2])
    proposed=p+mag(d)*unit(d+bias)
    if mag(proposed-x.p[j+2])>maximum-.002:return
    if mag(x.p[j+2]-old)>maximum-.012:return
    if (mag(x.p[j+2]-proposed)<mag(x.p[j+2]-old)-.033):return
    x.d[k]=align(d,proposed-p)@x.d[k]
    x.p[j]=proposed
    x.d[j]=align(v,x.p[j+1]-proposed)@x.d[j]
    update(q,x,j,x.p[j+2].copy(),v)
def pole_arc(a,b,c,j,weight):
    def sight(x):return unit(x.p[j+2]-x.p[j])
    def pole(x):return hands.plane(up(x,j),sight(x))
    along=sight(b)
    A=align(sight(a),along)@pole(a)
    B=align(sight(c),along)@pole(c)
    hint=about(along,.5*phase(A,B,along))@A
    return phase(pole(b),hint,along)*weight
def swing(q,b):
    # The off arm follows the release back to the side over two intervals.
    a,t,c=b['spear/Throw'][6:9]
    j=9;old=up(t,j+1)
    wrist=mix(t.p[11],mix(a.p[11],c.p[11],.49),.81)
    update(q,t,j,wrist,[-.52,-.89,-.25])
    swivel(q,t,9,pole_arc(a,t,c,9,.98))
    t.d[11]=align(old,up(t,j+1))@t.d[11]
    clampWrist(t,j,22)
    x=b['spear/Equip'][1]
    v=up(x,6)
    update(q,x,5,x.p[7]+[-.032,.001,.046],[.62,.08,-.28])
    x.d[7]=align(v,up(x,6))@x.d[7]
    # The previous passage at the trailing hip crossed the elbow pole.
    a,t,c=b['pistol/Walk'][2:5]
    swivel(q,t,5,pole_arc(a,t,c,5,.80))
    x=b['body/Chest'][0]
    for j in (5,9):
        s=1 if j==5 else -1
        old=up(x,j+1)
        update(q,x,j,x.p[j+2]+[s*.012,-.007,-.038],[.62*s,-.77,-.67])
        y=b['body/Chest'][1]
        ray=unit(x.p[j+2]-x.p[j]);hint=align(unit(y.p[j+2]-y.p[j]),ray)@up(y,j)
        swivel(q,x,j,.62*phase(up(x,j),hint,ray))
        x.d[j+2]=align(old,up(x,j+1))@x.d[j+2]

def adjust(q,b):
    swing(q,b)
    for x in ordered(b):
        for j in (5,9):
            glide(q,x,j)
            humerus(q,x,j)
        for j in (13,17):
            a=dial(q,x,j)
            if abs(a)>15:axial(x,j,np.clip(a,-15,15)-a)
    for k in ('body/Back','body/Forward','body/Chest','body/Chunk','spear/Equip','spear/Throw'):
        seq=b[k]
        for j in (5,6,9,10):
            for _ in range(2):smooth(seq,j,.42 if j%2 else .36)
