"""Reversible expression on the actual Original. The forelock, face connectivity,
UV islands, ears, sculpted hair part, stubble and collar stay on the same donor.
"""
from faces22 import *
from motion22 import actor

def adjust(q):
    v=q.v.copy().astype(float)
    x,y,z=v.T
    s=x+.003;u=abs(s)
    gate=ease((y-.059)/.036)*ease((z-1.553)/.026)*ease((1.75-z)/.035)
    def g(a,b,c,d):return gate*bell((u-a)/c)*bell((z-b)/d)
    # Relax knitted medial planes and blend the hard cheeks into the lips.
    brow=g(.023,1.694,.026,.014)
    socket=g(.031,1.68,.022,.012)
    cheek=g(.038,1.648,.025,.028)
    nostril=g(.012,1.637,.005,.006)
    lip=g(.01,1.608,.018,.012)
    end=g(.024,1.606,.009,.011)
    mouth=g(.005,1.61,.023,.034)
    ridge=g(.004,1.666,.012,.023)
    dx=np.sign(s)*(-.0007*brow+.0008*g(.014,1.647,.012,.014)-.0022*g(.046,1.593,.018,.020))
    dy=-.0052*brow+ .0040*socket+.0047*cheek-.0037*ridge
    dy-=.0019*mouth+.0007*end
    dy-=.0014*g(.002,1.634,.013,.015)
    dy-=.0011*nostril
    dz=.0041*g(.016,1.692,.016,.012)-.0017*g(.044,1.703,.019,.011)
    dz+=.0011*end*(1+.09*np.sign(s))+.0010*nostril+.00015*lip
    # Restore the middle/lower face balance. Taper the change inside the
    # mandible while retaining the chin and near-vertical ramus.
    jaw=ease((y-.017)/.069)*ease((z-1.53)/.026)*ease((1.683-z)/.100)
    dz+=.0097*jaw+.0014*g(.009,1.647,.016,.018)
    dy+=.0008*jaw+.0009*g(.053,1.615,.017,.039)
    dx-=np.sign(s)*.0013*jaw*ease((u-.023)/.032)
    # Eye overhang and canthus. Use the bind coordinates, so the shape
    # travels on the head bone irrespective of camera or body articulation.
    r=(u-.031)/.0155;line=1.681+np.clip(r,-1.5,1.5)*.0005
    arc=np.maximum(0,1-r*r)
    up=line+.0037*arc;lo=line-.0022*arc
    wrap=gate*ease((1.36-abs(r))/.54)*ease((.012-abs(z-line))/.006)
    globe=.108-.0032*r*r-.0018*r-.003*((z-line)/.012)**2
    dy+=wrap*(.44*(globe-y-dy)+.00082*bell((z-up)/.0027)+.00046*bell((z-lo)/.0021))
    ring=gate*ease((.063-u)/.018)*ease((.035-abs(z-1.682))/.014)
    # Arc the old horizontal ledge and roll it back at the temples.
    dz+=ring*(.0028*bell((u-.035)/.014)+.0015*bell((u-.018)/.019)-.0029*ease((u-.042)/.020))
    dy+=ring*(.0022*bell((z-1.666)/.012)-.0025*bell((z-1.694)/.008))
    a=v+np.c_[dx,dy,dz]
    adj=adjacency(v,q.faces)
    t=gate*.31+g(.017,1.694,.033,.017)*.22+g(.039,1.648,.027,.039)*.14
    t-=lip*.22+.16*nostril
    for _ in range(7):a+=t[:,None]*(adj@a-a)
    # Fair the irregular triangulation around the upper lid without
    # collapsing its dense, nearly parallel bands of edges.
    return a
def texture(q,v):
    src=np.array(Image.open(Q/'surfaces/albedo.png').convert('RGB'))
    n=len(src)
    which=(q.v[:,2][q.faces].max(1)>1.56)
    coord=np.c_[q.uv[which].reshape(-1,2)*[n,-n]+[-.5,n-.5],np.zeros(which.sum()*3)]
    _,idx,b=surface(coord,np.arange(len(coord)).reshape(-1,3),n,n,True)
    m=np.asarray(Image.open(Q/'surfaces/material.png'))
    # A few pixels labelled blue suit belong to the left upper eyelid.
    # Intersect with the bind-space eye region, not just the colour code.
    tri=q.v[q.faces[which]].mean(1)
    eye=(abs(tri[:,0])<.07)&(tri[:,1]>.06)&(abs(tri[:,2]-1.684)<.027)
    fix=(idx>=0)&(m==10)&eye[idx]
    print('eye material repair',int(fix.sum()))
    use=((idx>=0)&((m==70)|(m==40)))|fix
    f=q.faces[which][idx[use]]
    pos=np.einsum('ij,ijk->ik',b[use],v[f])
    x,y,z=pos.T
    x=(x+.003)/.161
    z=(z-1.681)/.154+.243
    u=abs(x);s=np.sign(x)
    gate=ease((y-.024)/.021)*ease((.441-abs(x))/.021)
    def g(a,b,c,d):return gate*bell((u-a)/c)*bell((z-b)/d)
    raw=src[use].astype('f')
    nse=np.random.default_rng(22116).normal(size=len(z))
    ne=np.sin(72*x+41*z)+.38*np.sin(89*z-37*x)+np.sin(31*x-14*z)
    tone=np.array([189,135,105])
    field=tone+(nse*3.8+ne*1.76)[:,None]
    # Limit the correction to the old eye and the baked shadow painted beneath it.
    fade=gate*ease((.187-abs(z-.254))/.069)*ease((.252-abs(u-.185))/.047)
    socket=orbital(4,x,y,z,tone,nse)
    clean=mix(field,socket,ease((.162-abs(u-.19))/.052)*ease((.077-abs(z-.241))/.031))
    arc=.324+.020*bell((u-.218)/.108)-.031*ease((u-.248)/.088)
    arc+=s*.002+.0018*np.sin(x*54)
    grain=np.sin(399*u-190*z-478*(u-.14)**2+1.5*np.sin(135*u+35*z))
    brow=bell((z-arc-.0016*grain)/(.019-.008*ease((u-.203)/.129)))
    brow*=ease((u-.035)/.056)*ease((.366-u)/.068)
    brow*=1.13+.12*grain+.114*nse
    scar=bell((x-.314+.34*(z-.29))/.008)
    clean=mix(clean,[41,29,23],brow*(1-.52*scar))
    clean-=g(.175,.173,.117,.043)[:,None]*[16,14,12]
    # Blood under the thin lids, a soft limbus and outer orbital crease.
    clean-=g(.192,.248,.135,.084)[:,None]*[17,13,11]
    clean+=g(.22,.230,.12,.011)[:,None]*[3,2,1]
    clean-=g(.172,.293,.112,.013)[:,None]*[15,11,9]
    clean-=g(.032,.324,.039,.053)[:,None]*[12,8,6]
    result=mix(raw,clean,fade)
    # Retain acquired beard/albedo, reduce the fixed frown line under the chin.
    result+=g(.189,.045,.134,.106)[:,None]*[8,2,1]
    result-=g(.061,-.031,.029,.014)[:,None]*[45,34,24]
    edge=-.199+.003*np.cos(x*48)-.009*ease((u-.08)/.07)
    lip=ease((.169-u)/.06)*gate*bell((z-edge)/.028)
    result=mix(result,tone*[.90,.754,.82],lip*.72)
    result-=((bell((z-edge)/.0075)*lip+.35*g(.141,-.201,.025,.021)))[:,None]*[55,43,33]
    result+=g(.046,-.224,.094,.011)[:,None]*[16,12,9]
    # Old brow fragments sit in a narrow island by the temple and an
    # overly contrasty crease at the outer edge. Sample the surrounding tone.
    repair=g(.392,.302,.046,.060)
    result=mix(result,field,repair)
    result=mix(result,field,.36*g(.028,.414,.144,.050))
    age=g(.205,.02,.17,.13)
    freckle=np.sin(87*x+148*z+1.94*np.sin(z*55))+np.cos(131*x-93*z)+np.sin(x*119+z*205)
    result-=(age*ease((freckle-2.31)/.49))[:,None]*[38,28,22]
    result+=age[:,None]*nse[:,None]*[3.4,3.2,3.2]
    src[use]=np.clip(result,0,255)
    # A few eye faces use islands only a few texels wide. Extend the *UV*
    # treatment to their unused gutters. Do not bleed into occupied texels.
    from scipy.ndimage import binary_dilation, distance_transform_edt
    region=np.zeros((n,n),bool)
    region[use]=fade>.015
    region|=fix
    anyface=idx>=0
    rr=m.copy()
    relief=np.array(Image.open(Q/'surfaces/relief.png'))
    for i in range(0,n,512):
        for j in range(0,n,512):
            t=np.s_[max(0,i-4):i+516,max(0,j-4):j+516]
            if not region[t].any():continue
            distance,e=distance_transform_edt(~region[t],return_indices=True)
            gutter=(distance<=2.6)&~anyface[t]&np.isin(m[t],[40,70])
            src[t][gutter]=src[t][tuple(e[:,gutter])]
            rr[t][gutter|region[t]]=70
            relief[t][gutter|region[t]]=128
    Image.fromarray(rr).save(O/'vault-material.png',compress_level=2)
    Image.fromarray(relief).save(O/'vault-relief.png',compress_level=2)
    return Image.fromarray(src)
def preview(q,v,im,label):
    a=min(v[:,2]);use=v[:,2]>1.51
    mask=use[q.faces].all(1)
    f=np.cumsum(use)[q.faces[mask]]-1
    mesh=meshprep(v[use]-[-.003,.015,1.67],f,q.uv[mask],im.convert('RGBA'))
    tiles=[]
    for style in [2,1,0]:
        for d in [0,36,90]:
            a,_=draw(mesh,cam(d),3740,1130,1020,offset=[505,493,0],style=style)
            tiles.append(Image.fromarray(a).resize((565,510),Image.Resampling.LANCZOS))
    board(tiles,3).save(O/f'anchor-{label}.jpg',quality=96,subsampling=0)
def main(label):
    q=actor('Vault')
    v=adjust(q)
    dot=np.einsum('ij,ij->i',normals(q.v,q.faces),normals(v,q.faces))
    print('head',len(v),np.count_nonzero(dot<0),np.round(dot.min(),4),np.round(q.v[q.faces[dot.argmin()]],5),flush=True)
    im=texture(q,v)
    im.save(O/'vault-tone.png',compress_level=2)
    np.save(O/'vault-shape.npy',v-q.v)
    preview(q,v,im,label)
if __name__=='__main__':main(sys.argv[1])
