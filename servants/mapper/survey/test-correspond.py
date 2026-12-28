"""No game data required. Run with a locally compiled guide scanner."""
import sys
import numpy as np
from PIL import Image
from correspond import scan, search, predict


def check(library):
    page = np.zeros((96, 164), dtype=np.uint8)
    marks = np.random.default_rng(17)
    sprite = marks.integers(42, 220, (19, 26), dtype=np.uint8)
    # Two copies, a printed label and small JPEG-like errors.
    page[31:50, 24:50] = sprite+3
    page[40:59, 68:94] = sprite
    page[61:63, 68:85] = 255
    frame = Image.fromarray(sprite).convert('RGBA')
    frame.paste((255,255,255,0), (0,0,5,19))
    match = scan(library)
    found = search(match, page, frame)
    assert [(f['x'], f['y']) for f in found[:2]] == [(68,40), (24,31)]
    assert not search(match, page, frame.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
    assert not search(match, page, Image.new('RGBA', (20, 12), 'black'))
    area = (11, 7, 24, 20)
    assert predict(area, (128,64), (384,128)) == [33,14,72,40]
    anchors = [(n,12,0,-1) for n in range(5)] + [(12,12,-7,9)]
    assert predict(area, (128,64), (384,128), anchors) == [33,12,72,38]
    affine = [[2.,0.,-16.],[0.,2.,-8.]]
    assert predict(area, (128,64), (64,64), affine=affine) == [6,6,32,32]
    try:
        predict(area, (128,64), (30,32), affine=affine)
    except ValueError:
        pass
    else:
        raise AssertionError('Clipped paint was accepted')


if __name__ == '__main__':
    check(sys.argv[1])
    print('Guide identity, duplicate, negative control and spatial transfer passed')
