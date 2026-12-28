"""Test cut boundaries, original alpha, shared edges and atlas decoding."""
from tempfile import TemporaryDirectory
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from transfer import finish, pack


def check():
    source = Image.new('RGBA', (80,36))
    draw = ImageDraw.Draw(source)
    draw.polygon([(0,12),(48,0),(79,23),(32,35)], fill='#854831')
    draw.rectangle((30,15,35,19), fill=(0,0,0,0))
    raw = Image.new('RGBA', (249,112), '#6fe9ff')
    ink = np.asarray(source)[:,:,3].repeat(2,axis=0).repeat(2,axis=1)
    controls = [finish(source,raw,2), finish(source,raw,2,guard=2),
                finish(source,raw,2,joins=[(-1,0)])]
    for cut in controls:
        assert np.array_equal(np.asarray(cut)[:,:,3], ink)
        assert cut.getpixel((64,33)) == (0,0,0,0)
    assert controls[0].getpixel((2,24))[:3] == (111,233,255)
    assert controls[1].getpixel((2,24))[:3] == (133,72,49)
    assert controls[2].getpixel((2,24))[:3] == (133,72,49)
    assert controls[2].getpixel((126,30)) == controls[0].getpixel((126,30))
    with TemporaryDirectory() as tmp:
        data = dict(zip('abcd', controls+[controls[1]]))
        out = pack(Path(tmp), data, edge=165)
        assert out['d'] == out['b']
        assert out == pack(Path(tmp), dict(reversed(list(data.items()))), edge=165)
        for key, item in out.items():
            file, x, y = item['sheet']
            w,h = item['pixels']
            with Image.open(Path(tmp)/file) as page:
                assert page.crop((x,y,x+w,y+h)).tobytes() == data[key].tobytes()
    print('Alpha, holes, boundary guards, opposite face, lossless atlas and alias passed')


if __name__ == '__main__':
    check()
