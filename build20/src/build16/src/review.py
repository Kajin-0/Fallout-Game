from pathlib import Path
import json, imageio_ffmpeg
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PROOF = ROOT / 'proof'
QA = PROOF / 'qa'


def build_viewport_review():
    cols = ['1280', '1440', '1024']
    col_w = 500
    gap = 12
    packs = []
    yards = []
    for c in cols:
        for group, prefix in ((packs, 'pack'), (yards, 'yard')):
            im = Image.open(QA / f'{prefix}-{c}.png').convert('RGB')
            h = round(im.height * col_w / im.width)
            group.append(im.resize((col_w, h), Image.Resampling.LANCZOS))
    row_h = max(im.height for im in packs + yards)
    sheet = Image.new('RGB', (col_w * 3, row_h * 2 + gap), (18, 17, 15))
    for idx, im in enumerate(packs):
        sheet.paste(im, (idx * col_w, 0))
    for idx, im in enumerate(yards):
        sheet.paste(im, (idx * col_w, row_h + gap))
    sheet.save(PROOF / 'viewport-review.jpg', quality=90)


def verify_video():
    mp4 = PROOF / 'compare.mp4'
    reader = imageio_ffmpeg.read_frames(str(mp4))
    meta = next(reader)
    decoded = sum(1 for _ in reader)
    info = {
        'ffmpeg_version': meta.get('ffmpeg_version', ''),
        'codec': meta.get('codec', ''),
        'pix_fmt': meta.get('pix_fmt', ''),
        'fps': meta.get('fps', 0),
        'source_size': list(meta.get('source_size', [])),
        'size': list(meta.get('size', [])),
        'rotate': meta.get('rotate', 0),
        'duration': meta.get('duration', 0),
        'decoded': decoded,
    }
    assert info['codec'] == 'h264' and info['decoded'] == 216, info
    (PROOF / 'video.json').write_text(json.dumps(info, indent=2) + '\n')


if __name__ == '__main__':
    build_viewport_review()
    verify_video()
    print('Updated proof/viewport-review.jpg and proof/video.json')
