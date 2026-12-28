"""Compare lit production turns to independent final-scene renders.
Run after the turn and the front and rear three-quarter reopen checks.
"""
from plates import *
def compare():
    check=T/'cold-rest';turn=T/'turns'
    a=read(check/'turn.json');b=read(turn/'turn.json')
    assert a['source']==test.sha(ROOT/'Last_Draw_Rig05.blend')
    assert all(a[k]==b[k] for k in a if k!='source')
    data={}
    for look in ['suit','human']:
        for n in (0,80):
            k=look+'/%03d.png'%n
            left,right=[np.asarray(Image.open(folder/k)).astype('i2') for folder in (check,turn)]
            mask=lambda q:q[:,:,3]>=128
            delta=np.abs(left-right)
            both=mask(left)|mask(right)
            z=data[k]=dict(opened=test.sha(check/k),turn=test.sha(turn/k),
                 maximumByte=int(delta.max()),meanAbsOnSubject=float(delta[both].mean()),
                 alphaDisagreements=int(np.sum(mask(left)^mask(right))),iou=test.iou(mask(left),mask(right)))
            assert z['iou']>.999 and z['meanAbsOnSubject']<1,z
            print(k,z['meanAbsOnSubject'],z['alphaDisagreements'])
    save(MEA/'neutral-check.json',dict(reopened=a,preAnimation=b,checks=data))
if __name__=='__main__':compare()
