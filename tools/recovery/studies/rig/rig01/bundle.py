"""Pack only the idle/walk tiles. The standalone HTML never needs a server."""
from pathlib import Path
import sys,base64,json,io
from PIL import Image
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
ART=ROOT/'dist/art'
def uri(b):return base64.b64encode(b).decode('ascii')
def tiles_v9(d):
    atlas=Image.open(ART/f'courier-{d.lower()}.webp')
    strip=Image.new('RGBA',(2880,272))
    for i in range(9):
        x=i%8*320;y=i//8*272
        strip.paste(atlas.crop((x,y,x+320,y+272)),(i*320,0))
    out=io.BytesIO()
    strip.save(out,'WEBP',lossless=True,method=3)
    return uri(out.getvalue())
def bundle(out,base):
    keys='NE E SE SW W NW'.split()
    images={'yard':uri((ART/'station.png').read_bytes()),'v9':{d:tiles_v9(d) for d in keys}}
    marks={'v9':json.loads((HERE/'v9-soles.json').read_text())}
    if not base:
        marks.update(json.loads((out/'atlases'/'points.json').read_text()))
        for suit in ['armor','blue']:
            images[suit]={d:uri((out/'atlases'/f'{suit}-{d}.webp').read_bytes()) for d in keys}
    def compact(obj):return json.dumps(obj,separators=(',',':'),ensure_ascii=False)
    values={'MONO':uri((ART/'crt.ttf').read_bytes()),'PANEL':uri((ART/'panel.ttf').read_bytes()),
            'START':compact(json.loads((out/'checks'/'clock.json').read_text())['starts']),
            'ART':compact(images),'MARKS':compact(marks),'MOTION':(HERE/'motion.js').read_text(),
            'UI':(HERE/'player.js').read_text()}
    html=(HERE/'compare.html').read_text()
    for key,value in values.items():html=html.replace('@'+key+'@',value)
    dest=out/('checks/playback.html' if base else 'comparison.html')
    dest.write_text(html)
    print(dest,dest.stat().st_size)
if __name__=='__main__':bundle(Path(sys.argv[1]),'--baseline' in sys.argv)
