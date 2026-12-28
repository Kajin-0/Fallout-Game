"""Measure projected landmarks from the supplied turnaround, with no source image edits.
python3 measure_views.py path/to/T51b_ref.webp > views.json
Dependencies: Pillow, NumPy, SciPy.
"""
import hashlib, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects

# Manually read source image coordinates on the unmodified sheet. Each entry has
# heading, shadow-excluded body x limits, shoulder assembly x limits, visible
# helmet limits (x0, x1_exclusive, y1_exclusive), near and far knee pads or
# visible side pivots, approximate center of the rear vent. Partial visibility
# of the helmet is recorded as seen, not extrapolated behind the shoulders.
HINTS = [
    ('NE',(42,215),(51,204),(109,157,71), (186,239),(94,225),(110,115)),
    ('E', (82,173),(83,170),(111,170,420),(141,588),None,None),
    ('SE',(42,216),(49,205),(112,162,773),(97,938),(188,918),None),
    ('SW',(40,211),(45,200),(91,142,1113),(151,1274),(69,1253),None),
    ('W', (81,170),(83,169),(84,150,1441),(112,1606),None,None),
    ('NW',(36,215),(49,203),(96,146,1773),(63,1935),(159,1923),(146,1812))
]
def extract(src):
    digest=hashlib.sha256(src.read_bytes()).hexdigest()
    assert digest=='0f748c5b2bef4a2e5d93d19e408f87161f52dd9f9166353e1e5d17f82bce4918'
    data=np.asarray(Image.open(src),dtype=float)
    assert data.shape==(2048,256,3)
    # Find six isolated figures from the per-row dark blue-gray margin color.
    diff=np.max(abs(data-data[:,:20,:].mean(axis=1)[:,None,:]),axis=-1)
    labels,n=label(diff>11,structure=np.ones((3,3)))
    regions=[(k+1,b[0]) for k,b in enumerate(find_objects(labels)) if b[0].stop-b[0].start>250]
    assert len(regions)==6
    views={}
    for (i,ys),(heading,body,shoulder,helm,near,far,vent) in zip(regions,HINTS):
        y0,y1=ys.start,ys.stop
        h=y1-y0
        crownx=float(np.median(np.where(labels[y0:y0+4]==i)[1]))
        fraction=lambda val: round(val/h,4)
        width=shoulder[1]-shoulder[0]
        views[heading]=dict(bodyBox=[body[0],y0,body[1],y1],height=h,
            crown=[crownx,y0],shoulderX=shoulder,shoulderSpan=width,shoulderRatio=fraction(width),
            visibleHelmetBox=[helm[0],y0,helm[1],helm[2]],visibleHelmetHeightRatio=fraction(helm[2]-y0),
            nearKnee=near,nearKneeRatio=fraction(near[1]-y0),farKnee=far,
            farKneeRatio=fraction(far[1]-y0) if far else None,rearVent=vent)
    H=np.array([v['height'] for v in views.values()])
    return dict(source=src.name,sha256=digest,size=[256,2048],annotation='Projected pixel estimates. Origin at upper left. Bounds are half-open. All ratios use the crown-to-lowest-sole span of the view. Vertical extent and crown measured on raw RGB. Other landmarks were manually read including left and right extents excluding cast shadows. Allow several pixels of uncertainty. Front helmet includes respirator. Rear and side lower helmets are occluded. Knees refer to visible plate centers or pivots, not anatomical joint centers. No metric length or depth calibration.',heightMedianPx=float(np.median(H)),heightSpanPx=[int(H.min()),int(H.max())],views=views)
if __name__=='__main__':
    print(json.dumps(extract(Path(sys.argv[1])),indent=2))
