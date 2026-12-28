"""Photogrammetry aide. Draw the original sheet pixel grid on the registered renders."""
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parent
spec=json.load(open(root/'data/stage.json'))['turnaround']
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
for i,(pair,bases) in enumerate(zip([('SE','SW'),('E','W'),('NE','NW')],[(690,1030),(350,1370),(20,1710)])):
    a=Image.new('RGB',(1630,1392),'#202124');d=ImageDraw.Draw(a)
    for j,(k,y) in enumerate(zip(pair,bases)):
        x=28+j*812
        im=Image.open(Path(sys.argv[1])/(k+'.png')).convert('RGBA')
        dx,dy=spec['origins'][k]
        u,v=160-dx+30,326-dy+y
        im=im.crop((u,v,u+194,v+338)).resize((776,1352),Image.Resampling.NEAREST)
        a.paste(im,(x,36),im)
        for m in range(0,194,10):
            d.text((x+4*m-6,8),str(m+30),font=f,fill='#fcf7d3')
            for n in range(0,338,10):
                d.point([x+4*m,36+4*n],fill='#cf763e')
                if not m:d.text((x-28,29+4*n),str(y+n),font=f,fill='#fcf7d3')
    a.save(sys.argv[2]+str(i)+'.png')
