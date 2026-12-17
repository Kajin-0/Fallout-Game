"""Pack rendered 3D Radscorpion frames into build33/art/adult.webp + frames.json (or build preview sheet)."""
import sys, os, json
from PIL import Image

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
ART_DIR = os.path.join(OUT_DIR, 'art')
PROOF_DIR = os.path.join(OUT_DIR, 'proof')
TMP_DIR = os.path.join(OUT_DIR, 'tmp_frames')
W, H, OFF = 380, 320, 96.0

if '--preview' in sys.argv:
    sheet = Image.new('RGBA', (4 * 320, 3 * 260), (146, 112, 82, 255))
    for i in range(12):
        im = Image.open(os.path.join(TMP_DIR, f'prev_{i:02d}.png')).convert('RGBA').crop((30, 30, 350, 290))
        sheet.alpha_composite(im, ((i % 4) * 320, (i // 4) * 260))
    out = os.path.join(PROOF_DIR, 'preview_3d_poses.png')
    sheet.save(out)
    print('Saved preview sheet:', out)
    sys.exit(0)

ORDER = [
    ('walk', 6, 8), ('strike', 6, 11), ('hit', 6, 6), ('dodge', 6, 5),
    ('back', 6, 1), ('pool', 6, 1), ('fall', 1, 8), ('bleed', 1, 4),
]
atlas = Image.new('RGBA', (2560, 4096), (0, 0, 0, 0))
frames = {}
x = y = 3
line = 0
total = 0
for kind, nrows, ncols in ORDER:
    frames[kind] = [[] for _ in range(nrows)]
    for r in range(nrows):
        for c in range(ncols):
            im = Image.open(os.path.join(TMP_DIR, f'{kind}_{r}_{c}.png')).convert('RGBA')
            bbox = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
            l, t, u, v = bbox
            crop = im.crop((l, t, u, v))
            scale = 0.98
            w, h = max(1, round(crop.width * scale)), max(1, round(crop.height * scale))
            crop = crop.resize((w, h), Image.Resampling.LANCZOS)
            crop.putalpha(crop.getchannel('A').point(lambda v: round(v / 17) * 17))
            ax = round((W / 2.0 - l) * scale)
            ay = round(((H - OFF) - t) * scale)
            if x + w >= 2556:
                x = 3
                y += line + 6
                line = 0
            atlas.paste(crop, (x, y))
            frames[kind][r].append([x, y, w, h, ax, ay])
            x += w + 6
            line = max(line, h)
            total += 1

final_h = y + line + 3
assert final_h < 4094, f'Atlas overflow: {final_h}'
atlas_path = os.path.join(ART_DIR, 'adult.webp')
atlas.crop((0, 0, 2560, final_h)).save(atlas_path, quality=85, method=5)
with open(os.path.join(ART_DIR, 'frames.json'), 'w') as f:
    json.dump(frames, f, separators=(',', ':'))
    f.write('\n')
print(f'Packed {total} 3D frames -> {atlas_path} (2560x{final_h}, {os.path.getsize(atlas_path)} bytes)')
