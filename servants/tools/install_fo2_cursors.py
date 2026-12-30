"""Extract original Fallout 2 cursors and 40x40 action icons from MASTER.DAT.

Outputs stay strictly local and gitignored under servants/art/cursors-private/.
Uses pure Python (zlib + struct) with zero external imaging dependencies.
"""
import argparse
import base64
import json
import struct
import sys
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'servants/mapper'))
from survey.archive import Archive

DEFAULT_DAT = Path('/home/User/ProtectedAssets/Fallout-Game/archives/MASTER.DAT')

CURSOR_FRMS = {
    'stdarrow': ('stdarrow.frm', None),
    'actarrow': ('actarrow.frm', None),
    'actarrom': ('actarrom.frm', (28, 0)),
    'acrshair': ('acrshair.frm', None),
    'crossuse': ('crossuse.frm', None),
    'hand': ('hand.frm', None),
    'bullseye': ('bullseye.frm', (9, 9)),
    'suparrow': ('suparrow.frm', None),
    'sdnarrow': ('sdnarrow.frm', None),
    'watch': ('watch.frm', None),
    'msef003': ('msef003.frm', None),
    'pan_n': ('scrnorth.frm', None),
    'pan_ne': ('scrneast.frm', None),
    'pan_e': ('screast.frm', None),
    'pan_se': ('scrseast.frm', None),
    'pan_s': ('scrsouth.frm', None),
    'pan_sw': ('scrswest.frm', None),
    'pan_w': ('scrwest.frm', None),
    'pan_nw': ('scrnwest.frm', None),
    'pan_n_x': ('scrnx.frm', None),
    'pan_ne_x': ('scrnex.frm', None),
    'pan_e_x': ('screx.frm', None),
    'pan_se_x': ('scrsex.frm', None),
    'pan_s_x': ('scrsx.frm', None),
    'pan_sw_x': ('scrswx.frm', None),
    'pan_w_x': ('scrwx.frm', None),
    'pan_nw_x': ('scrnwx.frm', None),
}

ACTION_ICONS = {
    'look': ('lookn.frm', 'lookh.frm'),
    'talk': ('talkn.frm', 'talkh.frm'),
    'use': ('usegetn.frm', 'usegeth.frm'),
    'item': ('invenn.frm', 'invenh.frm'),
    'skill': ('skilln.frm', 'skillh.frm'),
    'push': ('pushn.frm', 'pushh.frm'),
    'drop': ('dropn.frm', 'droph.frm'),
    'unload': ('unloadn.frm', 'unloadh.frm'),
    'rotate': ('rotaten.frm', 'rotateh.frm'),
    'cancel': ('canceln.frm', 'cancelh.frm'),
}


def load_palette(arc):
    raw = arc.read('color.pal')
    pal = []
    for i in range(256):
        r = min(255, round(raw[i * 3] * 255 / 63))
        g = min(255, round(raw[i * 3 + 1] * 255 / 63))
        b = min(255, round(raw[i * 3 + 2] * 255 / 63))
        pal.append((r, g, b, 0 if i == 0 else 255))
    return pal


def parse_frm(data):
    ver, fps, action_frame, count = struct.unpack_from('>IHHH', data, 0)
    if ver != 4 or count < 1:
        raise ValueError(f'Unexpected FRM header: ver={ver} count={count}')
    sx = struct.unpack_from('>6h', data, 10)[0]
    sy = struct.unpack_from('>6h', data, 22)[0]
    pos = 62 + struct.unpack_from('>I', data, 34)[0]
    frames = []
    for _ in range(count):
        w, h, size, ox, oy = struct.unpack_from('>HHIhh', data, pos)
        pos += 12
        px = data[pos:pos + size]
        pos += size
        if len(px) != w * h:
            raise ValueError(f'Invalid FRM frame payload: {len(px)} != {w}*{h}')
        frames.append((w, h, ox, oy, px))
    return dict(fps=fps or 10, shift=(sx, sy), frames=frames)


def encode_png(w, h, rgba):
    def chunk(tag, payload):
        return (
            struct.pack('>I', len(payload))
            + tag
            + payload
            + struct.pack('>I', zlib.crc32(tag + payload) & 0xFFFFFFFF)
        )

    rows = bytearray()
    stride = w * 4
    for y in range(h):
        rows.append(0)
        rows.extend(rgba[y * stride:(y + 1) * stride])
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    return (
        b'\x89PNG\r\n\x1a\n'
        + chunk(b'IHDR', ihdr)
        + chunk(b'IDAT', zlib.compress(bytes(rows), 9))
        + chunk(b'IEND', b'')
    )


def frame_to_rgba(w, h, indices, pal):
    buf = bytearray(w * h * 4)
    for i, ci in enumerate(indices):
        if ci == 0:
            continue
        r, g, b, a = pal[ci]
        off = i * 4
        buf[off] = r
        buf[off + 1] = g
        buf[off + 2] = b
        buf[off + 3] = a
    return buf


def png_data_uri(w, h, rgba):
    raw = encode_png(w, h, rgba)
    return 'data:image/png;base64,' + base64.b64encode(raw).decode('ascii')


def calc_hotspot(w, h, shift, override):
    if override is not None:
        return override
    sx, sy = shift
    hx = max(0, min(w - 1, w // 2 - sx))
    hy = max(0, min(h - 1, h - 1 - sy))
    return (hx, hy)


def extract(dat_path, game_root):
    arc = Archive(dat_path)
    pal = load_palette(arc)

    cursors = {}
    for key, (fname, hs_override) in CURSOR_FRMS.items():
        info = parse_frm(arc.read(f'art/intrface/{fname}'))
        w, h, _, _, px = info['frames'][0]
        hx, hy = calc_hotspot(w, h, info['shift'], hs_override)
        cursors[key] = dict(
            w=w,
            h=h,
            hx=hx,
            hy=hy,
            src=png_data_uri(w, h, frame_to_rgba(w, h, px, pal)),
        )

    # Extract all 6 animated frames of wait2.frm as a horizontal strip + individual metadata
    w2 = parse_frm(arc.read('art/intrface/wait2.frm'))
    fw, fh = w2['frames'][0][0], w2['frames'][0][1]
    n_frames = len(w2['frames'])
    strip_w = fw * n_frames
    strip = bytearray(strip_w * fh * 4)
    for fi, (w, h, _, _, px) in enumerate(w2['frames']):
        rgba = frame_to_rgba(w, h, px, pal)
        for y in range(min(h, fh)):
            src_row = y * w * 4
            dst_row = (y * strip_w + fi * fw) * 4
            strip[dst_row:dst_row + w * 4] = rgba[src_row:src_row + w * 4]
    w2_hx, w2_hy = calc_hotspot(fw, fh, w2['shift'], None)
    cursors['wait2'] = dict(
        w=fw,
        h=fh,
        hx=w2_hx,
        hy=w2_hy,
        frames=n_frames,
        fps=w2['fps'],
        src=png_data_uri(strip_w, fh, strip),
    )

    actions = {}
    for key, (n_frm, h_frm) in ACTION_ICONS.items():
        ni = parse_frm(arc.read(f'art/intrface/{n_frm}'))['frames'][0]
        hi = parse_frm(arc.read(f'art/intrface/{h_frm}'))['frames'][0]
        actions[key] = dict(
            w=ni[0],
            h=ni[1],
            n=png_data_uri(ni[0], ni[1], frame_to_rgba(ni[0], ni[1], ni[4], pal)),
            h_src=png_data_uri(hi[0], hi[1], frame_to_rgba(hi[0], hi[1], hi[4], pal)),
        )

    out_dir = game_root / 'servants/art/cursors-private'
    out_dir.mkdir(parents=True, exist_ok=True)
    payload = dict(version='fo2-master-dat-v1', cursors=cursors, actions=actions)
    js = (
        'window.SERVANTS_FO2_CURSORS = '
        + json.dumps(payload, separators=(',', ':'))
        + ';\n'
        + 'if (typeof window.applyFO2Cursors2274 === "function") window.applyFO2Cursors2274();\n'
    )
    out_file = out_dir / 'manifest.js'
    out_file.write_text(js, encoding='utf8')
    print(f'Installed {len(cursors)} cursors + {len(actions)} action icon pairs -> {out_file} ({len(js):,} bytes)')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dat', type=Path, default=DEFAULT_DAT, help='Path to read-only Fallout 2 MASTER.DAT')
    parser.add_argument('--game', type=Path, default=ROOT, help='Path to Fallout-Game repository root')
    args = parser.parse_args()
    if not args.dat.is_file():
        raise SystemExit(f'MASTER.DAT not found: {args.dat}')
    extract(args.dat, args.game)


if __name__ == '__main__':
    main()
