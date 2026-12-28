"""Additional last, pattern and die shapes on the unposed Rig 05 assets.
Positive Y is front. All relief is cut once in object space."""
from morphology import *
e=ease;g=bell
def band(q,lo,hi,edge):return e((q-lo)/edge)*e((hi-q)/edge)
def pockets(v,tags):
 def find(*prefix):
    return split(v,tags,lambda n:n.startswith(prefix))
 return find
def relaxed(x,y,z):
    # Straighten the curl of the interphalangeal row on both hand and lining.
    t=e((.846-z)/.093)
    return np.sign(x)*(.020*t-.004*t*g(y,.021,.017)),.003*t,-.003*t
def tailor(v,tags,bones,level=0):
    X=v.copy();x,y,z=v[:,:3].astype(float).T
    u=abs(x);s=np.sign(x);find=pockets(v,tags)
    garment=find('Jumpsuit')
    arm=membership(v,bones,lambda k:k.startswith(('arm.','forearm.','hand.')))
    leg=membership(v,bones,lambda k:k.startswith(('thigh.','shin.')))
    torso=(1-arm)*(1-leg)*garment
    # Across the front, span the furrow between the pectorals and bridge
    # the lower edge of the rib cage. Ease the tight waist above the wrap.
    dx=np.zeros_like(x);dy=dx.copy();dz=dx.copy()
    t=band(z,1.15,1.56,.095)*torso
    dy+=t*(.011*g(x,0,.030)*g(z,1.405,.111)*e(y/.095)-.004*g(x,0,.032)*e(-y/.095))
    dy+=t*e(y/.09)*(.006*g(z,1.34,.041)-.004*g(z,1.42,.055))*g(u,.086,.136)
    dx+=x*torso*(.049*g(z,1.257,.081)+.025*g(z,1.35,.099))
    # The hem feeds into the belt, with a restrained diagonal fold.
    fold=1.233+.022*np.cos(14*x)-.035*x
    dy+=e(y/.12)*torso*(.003*g(z,fold,.013)-.0016*g(z,fold-.016,.008))
    # Flatten the exaggerated cap and bring the sleeve into the natural slope.
    dz-=.006*garment*e((u-.103)/.15)*e((z-1.47)/.096)
    dx+=s*.003*arm*g(z,1.211,.095)*garment
    # Seat, inseam and drape. Preserve the full body in the separate core.
    dy-=.006*garment*e(-y/.122)*g(u,0,.044)*g(z,.965,.085)
    leg*=garment
    shift=u-.121
    dx+=s*leg*shift*(.039*g(z,.58,.09)+.052*g(z,.45,.094))
    dy+=leg*(y*.037*g(z,.491,.183)+.006*g(z,.548,.037)*e(y/.066))
    cuff=(.201+.014*np.sin(39*y+14*shift))
    dy+=leg*e(-y/.07)*(-.0034*g(z,.529+.232*shift,.012)+.0022*g(z,.503-.14*shift,.009))
    dx+=s*shift*leg*(.04*g(z,cuff,.010)-.014*g(z,cuff-.014,.008))
    # Cranial planes. Preserve the ears' internal cartilage, eye seating,
    # mouth and nostrils by carrying all their elements through one field.
    skull=find('Face','Features');face=skull*e((y-.04)/.061)
    jaw=g(z,1.632,.033)
    dx+=x*face*(.079*jaw-.105*g(x,0,.015)*g(z,1.685,.022))
    dy+=face*(.0040*g(u,.051,.033)*g(z,1.652,.024)+.0048*g(u,0,.016)*g(z,1.676,.016)
              -.005*g(u,.032,.043)*g(z,1.732,.012)+.0028*g(z,1.609,.017))
    dz+=skull*(.003*g(u,.080,.018)*g(y,.01,.025)*g(z,1.705,.039)+.003*g(z,1.612,.019))
    # Sweep the fringe upward with a shallow left-hand part.
    hair=find('Face | Side part')
    dz+=hair*(.007*g(x,.031,.041)*g(z,1.798,.042)*e(y/.085)-.004*g(z,1.84,.031))
    dx-=.003*hair*g(z,1.816,.040)
    dy-=hair*.0045*e((y-.036)/.07)*g(z,1.774,.048)
    h=find('Hand.')
    a,b,c=relaxed(x,y,z);dx+=h*a;dy+=h*b;dz+=h*c
    # Round the welt and boot collar without changing any ground vertices.
    shoe=find('Boot.')
    dx+=shoe*s*shift*(.03*g(z,.083,.049)+.042*g(y,.177,.04))
    dz+=shoe*.0065*e((z-.037)/.061)*g(y,-.008,.083)
    X[:,:3]+=np.stack([dx,dy,dz],axis=1)
    return X

def metal(v,tags,bones,level=0):
    X=v.copy();x,y,z=v[:,:3].astype(float).T
    s=np.sign(x);u=abs(x);find=pockets(v,tags)
    dx=np.zeros_like(x);dy=dx.copy();dz=dx.copy()
    # Re-seat the entire respirator 0.036 above its old boss and rake
    # the intake joint up to it. Raise the sight line independently.
    head=find('Brow','Dome','Temple','Rebreather','Intake')
    front=e((y-.048)/.115)
    dz+=head*(.004+front*(.016+.016*e((1.797-z)/.151)))
    dy+=head*(.006*g(z,1.693,.062)*front-.003*e(-y/.11))
    dz-=head*.005*g(z,1.89,.041)*e((y-.03)/.1)
    # Recess both temple plugs, leaving the ear cavities open.
    dx-=s*find('Temple')*.017*e((u-.091)/.059)
    collar=find('Collar');dy+=collar*.009*e(y/.11)
    arch=find('Pauldron.')
    dx+=arch*s*.009*e((.239-u)/.078)
    # Pull the back lug clear of the fan casting and open the outer bell.
    lug=find('Pauldron.R | Anchor','Pauldron.L | Anchor')*e(-y/.08)
    dx+=s*.013*lug
    dy+=arch*.055*y*e((u-.326)/.152)
    dz+=arch*(.009*e((u-.342)/.141)*g(y,.015,.112)-.008*e(abs(y)/.19)*g(u,.383,.068))
    # Continuous chest sweep, less pinched centerline and longer gorget.
    chest=find('Cuirass')
    dy+=chest*e(y/.15)*(.014*g(x,0,.064)*g(z,1.414,.129)+.005*g(z,1.487,.071))
    dz-=chest*.006*e((1.4-z)/.09)
    fan=find('Backplate | Fan')
    dx+=fan*.034*x;dz+=fan*(z-1.45)*.034
    # Matched expansion of the flexible gasket and the returns at the seat.
    hips=find('Hip cheeks.','Pelvis','Seat.')
    dx+=hips*x*.052;dy+=hips*y*.072
    dz+=hips*.015*e((1.04-z)/.152)
    # Relieve the inside upper corner with a broad rolled cut, tapering
    # continuously down to the crease instead of a slotted aperture.
    cuisse=find('Cuissard.')
    medial=e((.118-u)/.113)
    rise=e((z-.754)/.207)
    dx+=(s if level==0 else find("Cuissard.R")-find("Cuissard.L"))*cuisse*(.005*e((u-.175)/.080)+.006*medial*rise)
    dy+=cuisse*y*(.053+.044*g(z,.907,.120))
    dz-=cuisse*rise*(.023+.048*medial+.024*g(y,.124,.114))
    # Move the medial pivots off the outside of the elbow. Recess the
    # bearing back face and flare the inner return around bent cloth.
    fore=find('Vambrace.')
    boss=split(v,tags,lambda n:n.startswith('Vambrace.') and ('Bushing' in n or 'Elbow rim' in n or 'Elbow hub' in n or 'side return' in n))
    medial=e((.236-u)/.072)
    dx-=fore*s*medial*(.011+.012*boss+.021*boss*e((u-.151)/.045))
    dx+=s*fore*.003*e((u-.237)/.087)
    # Lift the elbow axle and relieve the upper sleeve.
    dz+=fore*.012*e((z-1.093)/.094)
    arm=find('Upper arm.')
    dx+=s*arm*.013*e((u-.22)/.067)*g(z,1.446,.109)
    hand=find('Glove.')
    a,b,c=relaxed(x,y,z);dx+=hand*a;dy+=hand*b;dz+=hand*c
    dx+=s*hand*.009*e((u-.225)/.03)*g(z,.834,.037)
    # Widen the lower shin in side depth without inflating the toe.
    greave=find('Greave.')
    dy+=greave*y*.071*g(z,.276,.148)
    dz+=greave*.007*g(z,.481,.093)
    instep=find('Hindfoot.R | Instep','Hindfoot.L | Instep')
    dy+=.009*instep*e((z-.06)/.07)
    rocker=find('Toe.R | Toe • rocker','Toe.L | Toe • rocker')
    dz+=.012*rocker*e((z-.007)/.057)*g(y,.176,.072)
    seal=find('Expansion gussets')
    dy+=seal*y*.045*g(z,1.26,.179);dx+=seal*x*.025*g(z,1.26,.164)
    X[:,:3]+=np.stack([dx,dy,dz],axis=1)
    return X

def cut(kind,V,tags,b,level=0):
    X=(tailor if kind=='human' else metal)(V,tags,b,level)
    if level:X=(drape if kind=='human' else fit_return)(X,V,tags,b,level)
    if level>=2:X=seams(X,V,tags,b) if kind=='human' else clearance(X,V,tags,b,level)
    if level>=3:X=final_cut(X,V,tags,b,kind=='human')
    return X


def drape(X,v,tags,bones,level):
    x,y,z=v[:,:3].astype(float).T;u=abs(x);s=np.sign(x);find=pockets(v,tags)
    shirt=find('Jumpsuit')
    # A single taut cloth panel, with a turned edge and slight seam under
    # the center front trim. Follow the flanks and leave a diagonal fold.
    panel=shirt*band(z,1.215,1.556,.073)*e((y-.068)/.055)*e((.187-u)/.075)
    sweep=.157+.017*g(z,1.405,.09)-.014*g(z,1.523,.06)
    sweep-=.021*(u/.154)**2*(1+.69*g(z,1.263,.077))
    sweep+=.002*g(u,.015,.006)*band(z,1.20,1.55,.054)
    X[:,1]+=panel*(sweep-X[:,1])*.94
    # Hem sits clear of the boot laces, tuck behind the knee follows the
    # crease above the calf rather than tracing a second kneecap.
    leg=shirt*membership(v,bones,lambda n:n.startswith(('shin.','thigh.')))
    X[:,1]+=leg*(.004*g(z,.532,.042)*e(y/.08)-.005*g(z,.31,.097)*e(-y/.06))
    X[:,0]+=leg*(x-s*.121)*(.032*g(z,.246,.077)-.031*g(z,.546,.052))
    X[:,2]-=leg*.006*g(z,.183,.065)
    # Flatten the front of the vamp, lift the ear root, taper toward the
    # jaw and ease the join at the back of the skull.
    shoe=find('Boot.')
    X[:,2]-=shoe*.005*g(y,.083,.059)*e((z-.051)/.049)
    head=find('Face','Features')
    X[:,1]+=head*(.004*g(z,1.651,.038)*e((y-.063)/.061)-.003*g(z,1.703,.038)*e(-y/.072))
    X[:,0]-=head*x*.037*g(z,1.636,.043)
    X[:,2]+=head*.004*g(z,1.718,.065)*e((u-.047)/.04)
    # Lose the sharp contour under the near shoulder and soften the armhole.
    arm=membership(v,bones,lambda n:n.startswith(('arm.','forearm.')))*shirt
    X[:,0]-=s*arm*.006*g(z,1.373,.063)*e((u-.21)/.078)
    X[:,1]+=arm*.006*g(z,1.31,.12)*e(y/.043)
    return X

def fit_return(X,v,tags,bones,level):
    x,y,z=v[:,:3].astype(float).T;u=abs(x);s=np.sign(x);find=pockets(v,tags)
    # Follow the SAME finger field on both surfaces, including the lining.
    X[:,0]-=s*find('Glove.')*.009*e((u-.225)/.03)*g(z,.834,.037)
    # Move the cheek and lug around the thicker fan bezel, roll the rear
    # corner toward the center of the bell.
    arch=find('Pauldron.')
    X[:,0]+=s*arch*.028*e((-y-.082)/.091)*e((.33-u)/.096)
    X[:,1]+=arch*.009*e((-y-.148)/.065)*e((.32-u)/.136)
    # Medial face of the hard bicep shell and its inside seam. Keep the
    # sleeve while carving an oblique seat on the elbow.
    arm=find('Upper arm.')
    X[:,0]-=s*arm*.031*e((.227-u)/.069)*g(z,1.305,.128)
    elbow=find('Vambrace.')
    backing=split(v,tags,lambda n:'Elbow • back' in n or 'side return' in n)
    X[:,0]-=.027*s*backing*e((.247-u)/.083)
    X[:,1]-=.012*backing*e((-y-.055)/.077)
    X[:,1]+=elbow*.016*e((y+.026)/.071)*g(z,1.185,.069)
    soft=split(v,tags,lambda n:'Elbow boot' in n)
    X[:,0]+=s*.017*soft*e((.215-u)/.058)
    X[:,2]-=.009*soft*g(z,1.282,.046)
    X[:,0]+=s*.006*elbow*g(z,.946,.049)
    # Roll a low medial return around the posterior, finishing below
    # the adductor. Keep the proud lateral crest and enclosing gasket.
    upper=find('Cuissard.')
    side=find('Cuissard.R')-find('Cuissard.L')
    medial=e((.157-x*side)/.122)
    rear=e((-y+.023)/.101)
    h=e((z-.621)/.29)
    X[:,0]+=side*upper*(-.016*medial*g(z,.736,.093)+.005*g(z,.923,.132)*e((u-.178)/.102))
    X[:,1]-=upper*.040*rear*h*e((.275-u)/.155)
    X[:,2]-=upper*h*(.057*medial+.055*rear*e((.185-u)/.15))
    bowl=find('Pelvis | Pelvic bowl','Pelvis | Seat','Pelvis | V')
    X[:,1]+=bowl*(.020*e(y/.122)-.012*e(-y/.116))*e((1.044-z)/.103)
    X[:,2]+=bowl*.016*e((1.0-z)/.093)
    # Move the bearing in its housing, keeping the paired axle on
    # the same line. Allow room above the ankle and behind the calf.
    axle=split(v,tags,lambda n:'Ankle • housing' in n)
    X[:,0]+=s*axle*.028*e((u-.117)/.05)*e((.239-u)/.056)
    X[:,1]+=find('Hindfoot.')*.012*e((z-.077)/.096)*e((y+.013)/.076)
    X[:,2]+=find('Hindfoot.')*.012*e((z-.109)/.057)*e(y/.032)
    shin=find('Greave.')
    X[:,1]-=.019*shin*e((-y-.048)/.061)*g(z,.403,.089)
    X[:,1]-=.004*shin*e(y/.094)*g(z,.27,.094)
    # Keep the slim stepped side. Give the right spring return a curved
    # lip. Broaden the lower cheek transition into the collar.
    X[:,2]+=find('Pauldron.R')*.013*e((u-.31)/.123)*g(y,.002,.151)
    X[:,0]+=s*find('Rebreather','Intake')*.005*g(z,1.625,.046)
    return X

def clearance(X,v,tags,bones,level):
    x,y,z=v[:,:3].astype(float).T;u=abs(x);s=np.sign(x);find=pockets(v,tags)
    # Preserve the flared outer bell and support the inner ridge at the
    # rear. Reduce the projection of the top corner into the armpit.
    returns=split(v,tags,lambda n:'Elbow • side return' in n)
    hinge=find('Vambrace.')
    inside=e((.216-u)/.069)
    X[:,0]+=s*inside*(.027*returns+.010*hinge)*e((z-1.124)/.073)
    X[:,2]-=(.036*returns+.008*hinge)*inside*e((z-1.132)/.105)
    X[:,0]+=s*hinge*.003*inside*g(z,1.195,.059)
    X[:,0]+=s*hinge*.005*g(z,.957,.054)
    # Carry the fluted wall across the inner thigh without a self-fold
    # at the tangent to the centerline. The return sits under the seal.
    upper=find('Cuissard.')
    side=find('Cuissard.R')-find('Cuissard.L')
    t=e((.187-side*x)/.152)
    X[:,2]+=upper*t*.011*e((z-.72)/.192)
    X[:,0]-=upper*side*.003*g(u,.23,.061)*g(z,.972,.109)
    # Bevel the neck opening. Its source top edge touched the chin on
    # the highest nod. Keep the brows and the brighter sight cover proud.
    rim=find('Cuirass')
    X[:,1]+=rim*.019*e((z-1.495)/.089)*e((y-.011)/.068)
    X[:,2]-=rim*.015*e((z-1.501)/.109)*g(x,0.,.119)
    X[:,2]+=find('Dome','Brow')*.003*e((z-1.812)/.093)
    # Shoulder clearance and wearer room inside the wrap.
    X[:,0]-=s*find('Upper arm.')*.007*e((.211-u)/.072)*g(z,1.245,.103)
    X[:,1]+=find('Pelvis | Pelvic bowl','Pelvis | Seat')*.012*np.tanh(y/.067)*g(z,.93,.08)
    X[:,1]+=find('Greave.')*.004*g(z,.197,.106)*e(y/.083)
    return X

def seams(X,v,tags,bones):
    x,y,z=v[:,:3].astype(float).T;u=abs(x);s=np.sign(x);find=pockets(v,tags)
    cloth=find('Jumpsuit')
    sleeve=cloth*membership(v,bones,lambda n:n.startswith(('arm.','forearm.')))
    # Soften the end of the yoke seam and frame the rolled sleeve edge.
    X[:,1]+=sleeve*.0026*g(z,1.449+.125*y,.011)*e((y+.033)/.075)
    X[:,1]-=sleeve*.0018*g(z,1.432+.125*y,.009)*e((y+.038)/.082)
    X[:,0]+=sleeve*.0021*g(z,1.056-.14*y,.016)*s*e((u-.192)/.057)
    X[:,1]-=.0022*cloth*e((y-.102)/.061)*g(u,.019,.012)*g(z,1.39,.131)
    # A slight break over the shoe and a soft hanging fold at the cuff.
    leg=cloth*membership(v,bones,lambda n:n.startswith(('thigh.','shin.')))
    line=.192+.017*np.sin((u-.12)*24+34*y)
    X[:,0]+=leg*(x-s*.121)*(.067*g(z,line,.018)-.043*g(z,line+.027,.011))
    X[:,1]+=leg*.006*g(z,line,.016)*e(y/.05)
    X[:,2]+=leg*.011*e((.196-z)/.076)*e((y-.01)/.068)
    # Changes are in the shared bind. Hands retain the lining profile.
    return X

def final_cut(X,v,tags,bones,human):
    x,y,z=v[:,:3].astype(float).T;u=abs(x);s=np.sign(x);find=pockets(v,tags)
    # Ease the angle of the thumb and the last curl of the fingertips.
    # The cavity and the entire hand receive identical fields.
    hand=find('Hand.' if human else 'Glove.')
    X[:,0]+=s*hand*(.008*e((.839-z)/.083)+.011*e((.202-u)/.051)*g(z,.841,.042))
    X[:,1]-=hand*.009*e((.21-u)/.045)*e((y+.017)/.056)*g(z,.84,.041)
    X[:,2]-=hand*.004*g(z,.838,.048)*e((.216-u)/.045)
    if human:
        face=find('Face','Features')
        front=e((y-.042)/.068)
        # Profile: smaller upper lip and mental shelf, a sharper cheek break,
        # stronger orbital rim and a little more substance under the eye.
        X[:,1]-=face*front*(.013*g(z,1.635,.034)+.007*g(z,1.653,.024)*g(x,0,.038)
            +.004*g(z,1.682,.028)*g(x,0,.016))
        X[:,1]+=face*front*(.003*g(z,1.701,.011)*g(u,.043,.024)+.0025*g(z,1.73,.012)*g(u,.026,.024))
        X[:,0]-=face*x*front*(.047*g(z,1.644,.032)-.012*g(z,1.699,.019))
        X[:,2]+=face*front*.004*g(z,1.65,.031)
        X[:,1]+=find('Face | Mouth')*.0013
        X[:,2]-=find('Features')*.0019*g(z,1.73,.014)*front*g(u,.032,.028)
        X[:,2]-=find('Face | Side part')*.004*e((y+.01)/.094)*g(z,1.778,.029)
        # Gently fitted sleeves and slacker knee breaks. Diagonal rise
        # across the front of the belt, where unbroken cloth meets it.
        a=find('Jumpsuit')
        sleeve=a*membership(v,bones,lambda n:n.startswith(('arm.','forearm.')))
        X[:,0]-=s*sleeve*.005*e((u-.229)/.055)*g(z,1.332,.101)
        X[:,1]+=sleeve*.004*g(z,1.196,.069)*e(y/.067)
        leg=a*membership(v,bones,lambda n:n.startswith(('thigh.','shin.')))
        X[:,1]+=leg*.0028*e(y/.056)*g(z,.564+.231*(u-.123),.012)
        X[:,1]-=leg*.0022*e(-y/.072)*g(z,.483+.241*(u-.123),.021)
        X[:,0]+=(x-.121*s)*leg*.038*g(z,.178,.037)
        X[:,1]-=.0035*leg*e(-y/.055)*g(z,.277,.112)
        X[:,0]+=s*find('Boot.')*.004*e((y-.089)/.1)*np.tanh((u-.122)/.039)
    else:
        # Recess the mouth-side intake and reposition the ear receivers on
        # the upper helmet, separately from the swept-back cheek armor.
        plate=find('Rebreather')
        X[:,1]+=.016*plate*e((.217-y)/.066)
        plugs=split(v,tags,lambda n:n.startswith('Temple.') and not ('Cheek' in n or 'Return vent' in n))
        X[:,2]+=plugs*.029
        X[:,1]-=plugs*.009
        X[:,0]-=.004*s*plugs
        X[:,2]+=find('Brow')*.004*e((y-.044)/.078)
        # Deeper undersweep of right shoulder, less abruptly flared. Carry
        # the shin return away from the opening of the boot during flexion.
        X[:,2]+=find('Pauldron.R')*.006*g(y,.142,.068)*e((u-.27)/.152)
        shin=find('Greave.')
        X[:,1]-=.019*shin*g(z,.394,.078)*e((-y-.037)/.076)
        X[:,1]+=.008*shin*g(z,.179,.063)*e((y-.049)/.081)
        X[:,2]-=.005*shin*g(z,.178,.046)*e((y-.073)/.068)
        instep=split(v,tags,lambda n:n.startswith('Hindfoot.') and 'Instep plate' in n)
        X[:,1]+=.012*instep*g(z,.167,.042)
        X[:,2]+=.013*instep*e((z-.077)/.077)
        # Preserve the polished rim on the inside of the thigh while
        # drawing its upper edge up into the seat.
        cuisse=find('Cuissard.')
        X[:,2]+=cuisse*.019*e((.169-u)/.101)*e((z-.671)/.159)
        arm=find('Vambrace.')
        X[:,0]+=s*arm*.006*e((.24-u)/.082)*g(z,.955,.051)
        X[:,2]+=arm*.008*g(z,.971,.081)
    return X
