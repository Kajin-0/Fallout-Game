"""Localize the shoulder and boot discrepancies under the frozen registration."""
import numpy as np
from PIL import Image,ImageDraw
from common import *
import evaluate
from evidence import title,GOLD,MINT,CREAM

def band(rows):
    def extent(objects):
        lo=min(e['xRange'][0] for e in objects);hi=max(e['xRange'][1] for e in objects)
        return dict(lo=lo,hi=hi,width=hi-lo)
    return dict(torso=extent([e for e in rows if 'Coverall · seat and chest' in e['name']]),
       sleeves=extent([e for e in rows if 'Sleeve ' in e['name']]),whole=extent(rows))

def run(dest,prior):
    checks=dest/'checks';out=dest/'evidence'
    pair=[read(checks/(k+'.json')) for k in ('components01','components02')]
    scores=[read(checks/'locked01/scores.json'),read(out/'scores.json')]
    results={}
    board,g=title(1348,1074,'BLUE 13    /    FRONT AND REAR     +     REGISTRATION',
       'Same camera and floor. Gold brackets show the shoulder band. Mint rules mark the last opaque row on each side. No vertical adjustment.')
    for i,d in enumerate(('SW','NE')):
        k='blue-'+d
        source=evaluate.ref(k,None)[0]
        records=[]
        for j,im in enumerate([source,evaluate.get(prior,'blue',d)[0],evaluate.get(dest,'blue',d)[0]]):
            mask=evaluate.E.mask(im)
            floor=[int(np.where(a)[0].max()) for a in (mask[:,:160],mask[:,160:])]
            ids=mask[72:109].nonzero()[1]
            ls,rs=int(ids.min()),int(ids.max()+1)
            data=dict(view=['Source','Rig 01','Rig 02'][j],shoulderBand=rs-ls,shoulderX=[ls,rs],lowestY=floor)
            if j:
                data['meshes']=band(pair[j-1][k])
                v=scores[j-1]['neutral'][k]
                data.update(bootMarkerDy=v['meanFootDelta'][1],stanceErrorPercent=v['stanceErrorPercent'],bandErrorPercent=v['shoulderBandErrorPercent'])
            records.append(data)
            x=28+291*j;y=106+480*i
            g.text((x,y),data['view']+'   /   '+d+'     '+str(rs-ls)+' px',fill=CREAM,font_size=18)
            tex=Image.new('RGBA',im.size,'#3a3c37')
            tex.alpha_composite(im)
            crop=tex.crop((92,56,228,272)).resize((272,432),Image.Resampling.LANCZOS)
            board.paste(crop,(x,y+26))
            u=lambda n:x+2*(n-92);w=lambda n:y+26+2*(n-56)
            for a,z in ((ls,8),(rs,-8)):
                g.line([(u(a)+z,w(72)),(u(a),w(72)),(u(a),w(109)),(u(a)+z,w(109))],fill=GOLD,width=2)
            for a,b,h in [(98,156,floor[0]),(164,222,floor[1])]:
                g.line((u(a),w(h+1),u(b),w(h+1)),fill=MINT,width=2)
                g.text((u(102 if a==98 else 207),w(h-9)),str(h),font_size=14,fill=MINT,stroke_width=1,stroke_fill='#172920')
        results[k]=records
        a,b=records[1:]
        col=921;top=143+480*i
        g.text((col,top),'Front three-quarter' if not i else 'Rear three-quarter',fill=GOLD,font_size=23)
        for j,(text,key) in enumerate([('Chest','torso'),('Sleeves','sleeves')]):
            t=a['meshes'][key]['width'];v=b['meshes'][key]['width']
            g.text((col,top+52+31*j),f'{text}     {t:.2f}   to   {v:.2f} px',font_size=19,fill=CREAM)
        g.text((col,top+139),'Mean boot landmark difference',font_size=18,fill=MINT)
        g.text((col,top+171),f"{a['bootMarkerDy']:+.2f}   to   {b['bootMarkerDy']:+.2f} px on Y",font_size=20,fill=CREAM)
        words=['The near shoe already meets the','source within a pixel. A common','floor shift would push it down.'] if not i else ['The left image edge of the tread','is higher by 10 px, the right by 6.','Occluded anchors remain estimates.']
        for j,line in enumerate(words):g.text((col,top+230+31*j),line,fill=CREAM,font_size=18)
    board.save(out/'registration.png')
    output=dict(views=results,sourceX=160,bandRows=[72,109],
      method='Threshold the original registered masks at 128. In each image half take the greatest occupied y. Chest and sleeve extents are projected vertex x ranges in [72,109), before rasterization. Boot residual is the unweighted mean dy of the two heels, two toes and two ankle markers, including estimated points. Negative y is higher on screen. No re-registration.',
      floorDeltas=[float(np.mean([a-b for rs in results.values() for a,b in zip(rs[j]['lowestY'],rs[0]['lowestY'])])) for j in (1,2)],
      markerDeltas=[float(np.mean([rs[j]['bootMarkerDy'] for rs in results.values()])) for j in (1,2)])
    save(checks/'calibration.json',output)
    print(output['floorDeltas'],output['markerDeltas'])
if __name__=='__main__':run(*map(Path,sys.argv[1:3]))
