"""Maintain separate contact margins for the prop, off-hand and hip."""
from score_v3 import library as previous


def library():
    data=previous()
    for k,row in data.items():
        row['clearance']=True
        if k in ('free/Throw','knife/Throw'):
            # Carry the throwing wrist around the outside of the leading
            # thigh and let the fingers unfold before the arm swings back.
            for i,x in enumerate([.263,.362,.395,.377],start=6):
                row['implement'][i][0]=x
            row['implement'][7][1]+=.085
            row['implement'][8][1]+=.048
    for k in ['hammer/Equip','hammer/Unequip']:
        r=data[k]
        if k=='hammer/Equip':
            for i in [2,3,4]:
                r['implement'][i][0]-=.056
        else:
            r['implement'][7][0]-=.068
    # Separate elbows in the waist-level guard without stretching the spine.
    for key,row in data.items():
        if not key.startswith('hammer/'):continue
        for i,v in enumerate(row['implement']):
            if -.29<v[0]<-.12 and .19<v[1]<.35 and .77<v[2]<1.01:
                v[0]-=.022
                v[1]+=.052
    for k,i in [('hammer/Equip',3),('hammer/Unequip',7)]:
        data[k]['implement'][i][0]=-.409
    data['hammer/Thrust']['poles']={
        '1':{'9':[-.147,.062,-.245,138.]},'2':{'9':[-.175,.185,-.139,126.]},
        '6':{'9':[-.176,.191,-.129,87.]},'7':{'9':[-.136,.076,-.241,122.]}}
    data['knife/Slash']['poles']={
        '2':{'9':[-.68,-.71,-.17,1.]},
        '3':{'9':[-.94,-.58,.038,1.]},'4':{'9':[-.93,-.27,-.101,1.]}}
    for k in ['knife/Throw','free/Throw']:
        data[k]['implement'][3][:3]=[.341,.046,1.983]
    for i,x in [(3,-.309),(4,-.408),(15,-.399)]:
        data['hammer/Idle']['implement'][i][0]=x
    data['hammer/Slash']['implement'][8][1]+=.081
    data['hammer/Dodge']['implement'][0][:2]=[-.222,.379]
    return data
