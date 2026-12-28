"""Local measurement of the sheet map, cadence and diagnostic ground pitches."""
import numpy as np,math,json,hashlib,sys
from pathlib import Path
from PIL import Image,ImageDraw
from scipy import ndimage as nd
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
ART=ROOT/'references/actors'
HEAD='NE E SE SW W NW'.split()
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def old_projection(pitch):
    rise=42*math.sqrt(3)*math.sin(math.radians(pitch))
    return dict(pitch=pitch,east=[84,0],SE=[42,rise],errorY=rise-40,groundYMultiplier=40/rise,
                verticalRelativeTo21=math.cos(math.radians(pitch))/math.cos(math.radians(21)))
def measure(dest):
    sheet=Image.open(ART/'power-armor.png').convert('RGB')
    sha=hashfile(ART/'power-armor.png')
    assert sha=='6d48ac98ba01e64c8b2656a1c5fbd70d1fcca3f0a0889de79a4ee7c654a41353' and sheet.size==(861,2048)
    walk=Image.open(ART/'walk-detail.webp').convert('RGB')
    match=[]
    for rect in [(114,0,200,91),(759,389,845,482),(0,0,114,94)]:
        strip=sheet.crop(rect)
        correlation=np.corrcoef(np.asarray(strip.convert('L')).ravel(),np.asarray(walk.convert('L').resize(strip.size)).ravel())[0,1]
        match.append({'rect':rect,'pearsonLuma':float(correlation)})
    board=Image.new('RGB',(1450,620),'#141719')
    for i,rect in enumerate([(0,0,200,94),(114,0,200,91)]):
        if i==0:board.paste(sheet.crop(rect).resize((800,376)),(16,42))
        else:board.paste(sheet.crop(rect).resize((510,532)),(863,42))
    d=ImageDraw.Draw(board)
    d.rectangle((16,170,52,230),outline='#ffbd70',width=2)
    d.rectangle((472,42,816,406),outline='#91d892',width=2)
    d.text((16,12),'POWER-ARMOR.PNG    /    LOCAL STRIPS   0 .. 200 x 0 .. 94',font_size=17)
    d.text((16,448),'AMBER    Relaxed SE stance candidate (first strip, row 3).',fill='#ffbd70',font_size=20)
    d.text((16,490),'GREEN    Eight exposures in six rows. Rect [114, 0, 200, 91).',fill='#91d892',font_size=20)
    d.text((16,529),'The tiny art supports order and pose class. No original timestamps.',font_size=18)
    d.text((863,12),'WALK-DETAIL.WEBP    /    USER CROP',font_size=17)
    board.paste(walk.resize((510,532)),(863,42))
    board.save(dest/'evidence'/'sheet-map.png')
    # Row phase from boot envelope, independent of any fitted candidate.
    x=[4,109,213,318,422,528,633,740,842];y=[0,149,298,445,595,739,882]
    widths={}
    for j,direc in enumerate(HEAD):
        measurements=[]
        for i in range(8):
            cell=np.asarray(walk.crop((x[i],y[j],x[i+1],y[j+1])).convert('L'))
            ys,xs=np.where(cell[int(.64*len(cell)):-1]>64)
            measurements.append(int(xs.max()-xs.min()+1))
        widths[direc]=measurements
    source=[ART/f for f in ('power-armor.png','walk-detail.webp','punch-detail.webp','roundhouse.webp','v9/skin-b.jpeg','v9/Male_T51b_Walk.webp','v9/Male_T51b_hit2.webp','v8/Male_T51b_Walk.webp')]+[ROOT/'dist/art/T-51b.webp',ROOT/'rig/Courier.blend']
    report=dict(sources={str(f.relative_to(ROOT)):hashfile(f) for f in source},walkBlock=match,
        neutralCandidate=[0,32,9,47],neutralConfidence='low, first standing group, SE row before walk group. v9 uses hit2 col 5 instead.',
        phaseWidthsPx=widths,phaseMethod='horizontal extent of luma > 64 in lower 36% of each walk-detail tile',
        inference='Profile maxima support a four-exposure half cycle. Occlusion, foreshortening and changed contours prevent unique left/right recovery from every row. No cross-view triangulation.',
        projection=[old_projection(a) for a in (math.degrees(math.atan(3.455/9)),22.5,math.degrees(math.asin(40/(42*math.sqrt(3)))))],
        gridConversion={'input':[[32,0],[16,12]],'factors':[84/32,40/12],'converted':[[u*84/32,v*40/12] for u,v in [(32,0),(16,12)]]})
    (dest/'checks'/'projection.json').write_text(json.dumps(report,indent=2))
    print(widths,report['projection'])
if __name__=='__main__':measure(Path(sys.argv[1]))
