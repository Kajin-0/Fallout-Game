"""Choose before rendering. Small changes only where clipping the search
radius disagrees with independent pattern travel at two or more body sites.
"""
from direct import *
# Additional atlas pixels on top of supplied increments. No scale change.
extra={'NE7':[0,-2],'NE8':[0,-2],'SE7':[0,-2],'W3':[1,0],'W8':[2,0],'NW5':[0,1]}
def choose(out):
    rows=read(out/'checks/optical.json');jobs=inputs(out)
    frames={};piv={}
    for k,(rgba,p) in jobs.items():
        row=rows[k];add=extra.get(k,[0,0])
        for i,val in enumerate(add):
            if not val:continue
            assert row['saturated'] and sum(row[s][i]*np.sign(val)>=abs(val) for s in ['torso','hips','boots'])>=2
        delta=np.add(p['fit'],add).tolist()
        im=sample(rgba,p,delta)
        frames[k]=im
        bounds=im.getbbox();x0,y0,x1,y1=bounds
        assert min(x0,y0,320-x1,272-y1)>=4,(k,bounds)
        piv[k]=dict(p,adjustment=add,translation=delta,sheetXY=np.add(p['origin'],delta).tolist(),gateBounds=bounds,
           before=row['rawIoU'],supplied=row['fitIoU'],played=iou(mask(im),mask(ref(k)[0])),anchors=anchors(im).tolist())
    art=save_atlas(out,'played',frames)
    doc=dict(rows=HEAD,columns=list(range(1,9)),cell=[320,272],sheetScale=S,body=202,pivot=[160,261],floor=[160,245],
        sourceOrigin=[52,134],sourceScale=202/137,project=dict(cellMs=320,cycleMs=640,holdMs=80,heelMs=[160,480]),
        sampling='Position of input PNG top-left = origin + translation = sheetXY, pixel edges. sourceBox and gateBounds are half-open. Draw at root + (pixel - pivot) * h/202 + [0,h*0.055].',
        walk=art,poses=piv)
    save(out/'atlases/pivots.json',doc)
    print(art)
    for k in extra:print(k,*(round(piv[k][f]*100,3) for f in ['supplied','played']))
    print('walk',np.mean([p['played'] for p in piv.values()]))
if __name__=='__main__':choose(Path(sys.argv[1]))
