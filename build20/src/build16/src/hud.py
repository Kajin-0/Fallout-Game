import os, sys, json, base64, io
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter

os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
orig = Image.open('refs/HUD.webp').convert('RGBA')

# 1. Clean Inventory panel (exact metal frame: x=226..1818, y=10..1207 -> 1593x1198, zero wasteland dirt).
panel_full = orig.copy()
item2_plate = orig.crop((1015, 919, 1300, 1110)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
mask_item = Image.new('L', item2_plate.size, 255)
d_m = ImageDraw.Draw(mask_item)
for k in range(3):
    v = int(255 * (k + 1) / 4)
    d_m.rectangle((k, k, item2_plate.width - 1 - k, item2_plate.height - 1 - k), outline=v)
panel_full.paste(item2_plate, (718, 919), mask_item)

panel = panel_full.crop((226, 10, 1819, 1208))  # 1593 x 1198

# Cut out recessed glass regions inside their real metallic bezels (subtle 0.8px AA edge).
cut = Image.new('L', panel.size, 255)
dc = ImageDraw.Draw(cut)
dc.rounded_rectangle((777 - 226, 109 - 10, 988 - 226, 442 - 10), radius=15, fill=0)
dc.rounded_rectangle((1160 - 226, 139 - 10, 1656 - 226, 765 - 10), radius=30, fill=0)
cut = cut.filter(ImageFilter.GaussianBlur(radius=0.8))
pa = np.array(panel)
pa[:, :, 3] = np.minimum(pa[:, :, 3], np.array(cut))
Image.fromarray(pa).save('art/panel.webp', 'WEBP', quality=97, method=6)

# 2. Clean Bottom Console (2048 x 319 from y=1212..1531).
# Preserve ALL 10 original notches & beveled borders around the active item slot;
# cleanly fill only the interior where the spear, "THRUST", and "AP 4" sit.
console = orig.crop((0, 1212, 2048, 1531)).copy()
ca = np.array(console)

slot_x0, slot_y0, slot_x1, slot_y1 = 860, 101, 1438, 281
sw, sh = slot_x1 - slot_x0, slot_y1 - slot_y0
sub = ca[slot_y0:slot_y1, slot_x0:slot_x1, :3].astype(np.float32)
r, g, b = sub[:, :, 0], sub[:, :, 1], sub[:, :, 2]
luma = 0.299 * r + 0.587 * g + 0.114 * b

# Sample 100% pure weathered steel strictly away from spear/ribbon/text:
# Upper-left clean steel: x=890..1075, cy=108..146 (185x38)
# Bottom-right clean steel: x=1140..1365, cy=242..273 (225x31)
# Combine with ITEM2 weathered patina desaturated to the exact mean RGB & contrast of the console steel,
# using 1:1 non-stretched multi-patch blending (no 2x stretch, no mirror seams).
p_top = ca[108:146, 890:1075, :3].astype(np.float32)
p_bot = ca[242:273, 1140:1365, :3].astype(np.float32)
steel_mean = 0.5 * (p_top.mean((0, 1)) + p_bot.mean((0, 1)))
steel_std = 0.5 * (p_top.std((0, 1)) + p_bot.std((0, 1)))

# Build a 1:1 un-stretched weathered metal background by quilting ARMOR & ITEM2 plates (both 285x191,
# matching the exact 191px height of the console slot!) side-by-side with a feathered seam and color-matched
# to the exact console slate-steel mean & contrast.
armor_plate = np.array(orig.crop((718, 608, 1003, 799)).convert('RGB'), dtype=np.float32)  # 285x191
item2_rgb = np.array(orig.crop((1015, 919, 1300, 1110)).convert('RGB'), dtype=np.float32)   # 285x191
# Take clean interior strips (avoiding their inner border notches) at 1:1 native pixel scale
left_src = item2_rgb[8:188, 12:274]   # 180 x 262
mid_src = armor_plate[8:188, 12:274]  # 180 x 262
right_src = item2_rgb[8:188, 12:274][:, ::-1]  # 180 x 262

def to_slate(img):
    # Desaturate toward console slate-steel hue while preserving fine weathered pitting
    gray = (0.30 * img[:, :, 0] + 0.59 * img[:, :, 1] + 0.11 * img[:, :, 2])[:, :, None]
    desat = gray * 0.88 + img * 0.12
    m = desat.mean((0, 1), keepdims=True)
    s = np.maximum(desat.std((0, 1), keepdims=True), 1.0)
    return (desat - m) * (steel_std[None, None, :] / s) * 0.92 + steel_mean[None, None, :]

L = to_slate(left_src)
M = to_slate(mid_src)
R = to_slate(right_src)

# Feather-quilt L (0..262), M (158..420), R (316..578) across width 578 at 1:1 scale!
clean_steel = np.zeros((sh, sw, 3), dtype=np.float32)
weight_acc = np.zeros((sh, sw, 1), dtype=np.float32)
for patch, x_start in [(L, 0), (M, 158), (R, sw - R.shape[1])]:
    pw = patch.shape[1]
    wx = np.ones(pw, dtype=np.float32)
    fade = 60
    if x_start > 0:
        wx[:fade] = np.linspace(0, 1, fade)
    if x_start + pw < sw:
        wx[-fade:] = np.linspace(1, 0, fade)
    w2d = wx[None, :, None]
    clean_steel[:, x_start:x_start + pw] += patch * w2d
    weight_acc[:, x_start:x_start + pw] += w2d
clean_steel /= np.maximum(weight_acc, 1e-6)

# Subtle recessed shading matching the real HUD slot (lighter top, darker bottom-left/bottom-right)
yy, xx = np.mgrid[0:sh, 0:sw]
ny = yy / float(sh - 1)
nx = xx / float(sw - 1)
shade_grad = (1.06 - 0.13 * ny) * (0.95 + 0.06 * np.sin(np.pi * nx))
clean_steel = np.clip(clean_steel * shade_grad[:, :, None], 0, 255)

# Keep original bezel border + ALL 10 crisp original notches intact!
border_keep = (yy < 14) | (yy >= sh - 14) | (xx < 14) | (xx >= sw - 14)
notch_mask = np.zeros((sh, sw), dtype=bool)
for nx_pos in [236, 365, 493]:
    notch_mask |= ((yy < 24) & (np.abs(xx - nx_pos) < 16))
for nx_pos in [56, 178, 310, 440]:
    notch_mask |= ((yy > sh - 24) & (np.abs(xx - nx_pos) < 16))
for ny_pos in [46, 122]:
    notch_mask |= ((xx < 24) & (np.abs(yy - ny_pos) < 14))
for ny_pos in [52, 132]:
    notch_mask |= ((xx > sw - 24) & (np.abs(yy - ny_pos) < 14))

is_yellow_text = (r - b > 24) & (g - b > 20)
keep = (border_keep | notch_mask) & (~is_yellow_text)
keep |= ((yy < 20) & (luma < 42)) | ((yy > sh - 20) & (luma < 42)) | ((xx < 20) & (luma < 42)) | ((xx > sw - 20) & (luma < 42))

fill_alpha = ndimage.gaussian_filter((~keep).astype(np.float32), sigma=2.0)
core = (~border_keep) & (~notch_mask)
core |= is_yellow_text & (yy >= 4) & (yy < sh - 4) & (xx >= 4) & (xx < sw - 4)
fill_alpha = np.maximum(fill_alpha, ndimage.gaussian_filter(core.astype(np.float32), sigma=1.3))
fill_alpha = np.clip(fill_alpha, 0, 1)[:, :, None]

ca[slot_y0:slot_y1, slot_x0:slot_x1, :3] = np.round(
    sub * (1.0 - fill_alpha) + clean_steel * fill_alpha
).astype(np.uint8)

# Cut out transparent windows in console.webp for CRT monitor, HP, AC, and combat shutter.
ccut = Image.new('L', console.size, 255)
dcc = ImageDraw.Draw(ccut)
dcc.rounded_rectangle((61, 72, 61 + 554, 72 + 207), radius=31, fill=0)
dcc.rounded_rectangle((1503, 131, 1503 + 119, 131 + 52), radius=3, fill=0)
dcc.rounded_rectangle((1503, 244, 1503 + 119, 244 + 50), radius=3, fill=0)
dcc.rounded_rectangle((1850, 119, 1850 + 181, 119 + 187), radius=7, fill=0)
ccut = ccut.filter(ImageFilter.GaussianBlur(radius=0.8))
ca[:, :, 3] = np.minimum(ca[:, :, 3], np.array(ccut))
Image.fromarray(ca).save('art/console.webp', 'WEBP', quality=97, method=6)

# 3. Combat shutter door (181 x 187)
orig.crop((1850, 1331, 1850 + 181, 1331 + 187)).save('art/shutter.webp', 'WEBP', quality=98, method=6)

# 4. Clean SOLID T-51b Power Armor helmet icon with real alpha transparency!
# Use morphological closing + hole fill on the non-black armor pixels so interior black shadows
# (visor, neck, shadowed steel plates) stay 100% opaque while exterior background becomes transparent.
l15 = open('../lastdraw-15-build/Last_Draw_15.html', 'r', encoding='utf-8').read().splitlines()[1062]
sources = json.loads(l15[l15.index('{'):l15.rindex('}') + 1])
b3_bytes = base64.b64decode(sources['--bundled-image-3'].split(',')[1])
h_sheet = Image.open(io.BytesIO(b3_bytes)).convert('RGB')
helmet = h_sheet.crop((217, 61, 217 + 288, 61 + 288))
ha = np.array(helmet)
mx = ha.max(axis=2)
fg = mx > 12

# Circular structuring element radius 14 bridges shadow gaps along the helmet dome/pauldrons
# without ballooning outside the silhouette, then binary_fill_holes fills the entire solid interior.
yy_s, xx_s = np.ogrid[-14:15, -14:15]
disk = (xx_s * xx_s + yy_s * yy_s) <= 14 * 14
closed = ndimage.binary_closing(fg, structure=disk)
solid = ndimage.binary_fill_holes(closed)
# Trim back any tiny closed bridges that extend into pure black outside the silhouette:
# Keep any pixel that is either bright (fg) OR surrounded by solid interior, with 1px smooth AA.
yy_s2, xx_s2 = np.ogrid[-3:4, -3:4]
small_disk = (xx_s2 * xx_s2 + yy_s2 * yy_s2) <= 9
solid = ndimage.binary_opening(solid, structure=small_disk)
solid = ndimage.binary_fill_holes(solid | fg)

# Smooth 1.3px anti-aliased edge
dist_in = ndimage.distance_transform_edt(solid)
alpha = np.clip((dist_in - 0.3) / 1.3, 0, 1)
# Lift pure-black interior shadow slightly to deep charcoal-iron (#121210) so it reads as solid armor
# against dark pack background while preserving full contrast on the metallic plates.
rgb_out = ha.copy()
interior_black = solid & (mx < 10)
rgb_out[interior_black] = np.clip(ha[interior_black].astype(int) + np.array([12, 12, 10]), 0, 255).astype(np.uint8)

rgba = np.dstack([rgb_out, np.round(alpha * 255).astype(np.uint8)])
ys, xs = np.where(rgba[:, :, 3] > 16)
pad = 6
y0, y1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + 1 + pad)
x0, x1 = max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + 1 + pad)
Image.fromarray(rgba[y0:y1, x0:x1]).save('art/power-icon.webp', 'WEBP', quality=97, method=6)
print('HUD assets rebuilt:', panel.size, console.size, (x1 - x0, y1 - y0))
