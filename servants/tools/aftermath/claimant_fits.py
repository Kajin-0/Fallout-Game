"""Register removable torso layers against existing native suit frames.

Read only the approved bind and action exports. Keep hands, head, weapons,
legs, shadows and original blue sleeves in the underlying registration.
"""
from pathlib import Path
import ctypes as ct
import hashlib
import json

import numpy as np
from PIL import Image
from wardrobe import records, BLUE


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ptr(a):
    assert a.flags.c_contiguous
    return ct.c_void_p(a.ctypes.data)


def garment(root, name):
    src = root / 'masters/accepted' / (name+'-bind')
    manifest = json.loads(src.with_suffix('.json').read_bytes())
    mesh = np.load(src.with_suffix('.npz'))
    texture = root / 'masters/registered' / (name+'.image')
    assert sha(texture) == manifest['maps'][texture.name]['sha256']
    mat = Image.open(texture).convert('RGBA')
    mat.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
    tex = np.array(mat)
    v, f, w = mesh['v'], mesh['faces'], mesh['weights']
    assert mesh['names'][:4].tolist() == ['pelvis', 'torso', 'neck', 'head']
    for k in ('v', 'uv', 'faces', 'weights'):
        assert hashlib.sha256(mesh[k].tobytes()).hexdigest() == manifest['buffers'][k]
    # Transfer the torso shell only. Exclude the donor's face, limbs
    # and neck even on variants with a high collar.
    keep = (w[:, 0]+w[:, 1]+w[:, 4]+w[:, 9] > .37) & (w[:, 3] < .1)
    keep &= (abs(v[:,0]) < (.254 if name != 'Metal' else .306))
    keep &= (v[:, 2] >= .997) & (v[:, 2] < 1.515)
    valid = keep[f].all(axis=1)
    idx, faces = np.unique(f[valid], return_inverse=True)
    pts = v[idx].astype('d')
    # Fit the waist and shoulder rings to the accepted female bind, then
    # constrain the belt to the native pelvis and yoke to the thorax.
    x, y, z = pts.T
    waist = np.array([.90, 1.06, 1.17, 1.33, 1.48, 1.55])
    x *= np.interp(z, waist, [1.04, 1.02, .88, .82, .92, .96])
    y *= .91
    y += np.interp(z, waist, [-.042, -.03, -.018, -.018, -.016, -.01])
    if name == 'Jacket':
        y += .042
    y += .02
    z[:] = np.interp(z, waist, [.963, 1.11, 1.24, 1.39, 1.54, 1.61])
    mix = np.clip((z-1.06)/.25, 0, 1)[:, None]
    mix = mix*mix*(3-2*mix)
    xyz = np.column_stack([pts, np.ones(len(pts))])
    return (xyz*(1-mix), xyz*mix, np.ascontiguousarray(faces.reshape(-1,3),'i'),
            np.ascontiguousarray(mesh['uv'][valid],'f'), tex)


def viewpoint(tilt):
    angle = np.radians([150, 90, 30, -30, -90, -150])
    el = np.radians(tilt)
    s, c, e, f = np.sin(angle), np.cos(angle), np.sin(el), np.cos(el)
    views = np.column_stack([s*f, c*f, np.full(6, e)]).astype('f')
    basis = np.stack([np.column_stack([-c, s, np.zeros(6)]),
                      np.column_stack([s*e, c*e, np.full(6, -f)])],axis=1)
    return views, basis


def batches(here, prior, install, keys):
    sources = records(here, prior, 'VaultFemale')
    # Project the original blue-suit occluders rather than painting a
    # plate over the face, raised arms, bent knees or a hand at the belt.
    neutral = prior.parent/'A01/masters/accepted/VaultFemale-bind'
    mesh = np.load(neutral.with_suffix('.npz'))
    mat = np.array(json.loads(neutral.with_suffix('.json').read_bytes())['matrix'])
    v,w = mesh['v'],mesh['weights']
    keep = np.isin(w.argmax(1),[2,3,4,5,7,8,9,10,11,12,13,15,16,17,18,19,20,21,22])
    ids = np.flatnonzero(keep)[::10]
    body = v[ids] @ mat[:3,:3].T + mat[:3,3]
    groups = w[ids].argmax(1)
    buckets = [(np.column_stack([q,np.ones(len(q))]),g) for g in np.unique(groups)
               for q in [body[groups==g]]]
    for key in keys:
        src = sources[key]
        take = json.loads(src.read_bytes())
        assert take.get('albedo', take.get('verification', {}).get('albedo')) == BLUE
        master = src.parents[3]/'masters'/src.parents[1].name/'VaultFemale'/(src.stem+'.npz')
        body = np.load(master)
        assert list(body['names'][:3]) == ['pelvis','chest','head']
        page = install/'servants/art/takes/VaultFemale'/take['atlas']['file']
        assert sha(page) == take['atlas']['sha256']
        sheet = Image.open(page).convert('RGBA')
        for i,(pose,row,sample) in enumerate(zip(body['pose'],take['frames'],take['samples'],strict=True)):
            views, basis = viewpoint(sample.get('tilt',sample.get('elevation',22.5)))
            ctr = pose[1,:3] @ [0, -.026, 1.29, 1]
            centres = np.rint((basis @ ctr)*153).astype('i')
            offsets = 72-centres
            original = []
            for (dx,dy), cell in zip(offsets,row,strict=True):
                assert cell['ppm']==153
                x,y,w,h = cell['rect']
                a,b = cell['origin']
                region=sheet.crop((x,y,x+w,y+h))
                original.append(np.array(region.crop((a-dx,b-dy,a-dx+144,b-dy+144))))
            occluders = np.vstack([points @ pose[g,:3].T for points,g in buckets]).astype('f')
            yield key,i,pose,views,offsets,original,occluders


def patches(draw,model,pose,views,offsets,original,occluders):
    belt, chest, faces, uv, tex = model
    q = np.ascontiguousarray(belt@pose[0,:3].T + chest@pose[1,:3].T,'f')
    out = np.zeros((6,288,288,4),'B')
    rest=np.ascontiguousarray((belt+chest)[:,:3],"f")
    draw(ptr(q),len(q),ptr(faces),len(faces),ptr(uv),ptr(tex),tex.shape[1],tex.shape[0],
         ptr(views),288,ptr(offsets),ptr(out),ptr(occluders),len(occluders),ptr(rest))
    for image, src in zip(out, original, strict=True):
        # Preserve the registered alpha edge and anything passing over
        # the issue suit, in particular a muzzle, shaft, hair or hand.
        r,g,b,a = np.moveaxis(src.astype('i'),2,0)
        cloth = ((b>r+6)&(b>g+3)) | ((r>b*1.6)&(g>b*1.52)&(g>r*.77))
        image = np.array(Image.fromarray(image).resize((144,144),Image.Resampling.BOX))
        image[:,:,3] = np.minimum(image[:,:,3], a * cloth)
        yield Image.fromarray(image)


def test(root, install, lib, output):
    models = [garment(root/'A01', k) for k in ('Jacket','Leather','Metal','Combat')]
    draw = ct.CDLL(str(lib)).garment
    draw.restype = None
    for key,i,pose,views,offsets,src,occluders in batches(root/'A04',root/'A03',install,
                                               ['free/Idle','pistol/High','smg10/Fire','free/Walk']):
        if i not in (0,3):
            continue
        sheet=Image.new('RGB',(144*6,144*5),'#6f6558')
        for j,m in enumerate([None]+models):
            layers = patches(draw,m,pose,views,offsets,src,occluders) if m is not None else [None]*6
            for d,p in enumerate(layers):
                im = Image.fromarray(src[d])
                if p is not None:
                    im.alpha_composite(p)
                sheet.paste(im,(144*d,144*j),im)
        sheet.save(output/(key.replace('/','-')+str(i)+'.png'))
def pack(items, stem, folder):
    # Each hand family is independently loadable. Store only changed
    # garment texels, never another copy of an actor or a weapon.
    rows, cache = {}, {}
    jobs = []
    for (key,index,d), (layer,offset) in items.items():
        if key not in rows:
            rows[key] = []
        if index == len(rows[key]):
            rows[key].append([None]*6)
        bounds = layer.getbbox()
        if not bounds:
            continue
        crop = layer.crop(bounds)
        if crop.getchannel('A').histogram()[255] < 7:
            continue
        w,h = crop.size
        crop = crop.resize((max(1,round(w*.75)),max(1,round(h*.75))), Image.Resampling.LANCZOS)
        info = [0,0,*crop.size,int(offset[0]-bounds[0]),int(offset[1]-bounds[1]),w,h]
        rows[key][index][d] = info
        jobs.append((info,crop))
    x, y, bottom = 2,2,0
    sheet = Image.new('RGBA',(3072,3072))
    for info, crop in sorted(jobs,key=lambda item:-item[1].height):
        w,h = crop.size
        token = (w,h,hashlib.sha256(crop.tobytes()).digest())
        if token in cache:
            info[:2] = cache[token]
            continue
        if x+w+2>sheet.width:
            y, x = bottom, 2
        assert y+h+2 <= sheet.height
        cache[token] = info[:2] = [x,y]
        sheet.paste(crop,(x,y))
        bottom = max(bottom,y+h+2)
        x += w+4
    sheet = sheet.crop((0,0,sheet.width,bottom))
    file = folder/(stem+'.webp')
    sheet.save(file, quality=89, method=4)
    return dict(size=sheet.size, src='art/takes/Claimant/'+file.name, sha256=sha(file), rows=rows)


def build(root, install, lib, output):
    output.mkdir(exist_ok=True,parents=True)
    code = (install/'servants/engine/male.js').read_text()
    cast = json.JSONDecoder().raw_decode(code.split('window.fieldMotion=fieldClips(')[1])[0]['cast']['VaultFemale']
    names = ('Jacket','Leather','Metal','Combat')
    models = {k:garment(root/'A01', k) for k in names}
    draw = ct.CDLL(str(lib)).garment
    draw.restype = None
    pages = {n:{} for n in names}
    groups = {}
    for key in cast:
        groups.setdefault(key.split('/')[0],[]).append(key)
    for group,keys in sorted(groups.items(), key=lambda item:item[0]!='free'):
        pending = {k:{} for k in names}
        for key,i,pose,views,offsets,src,occluders in batches(root/'A04',root/'A03',install,keys):
            for k,model in models.items():
                layers = patches(draw,model,pose,views,offsets,src,occluders)
                for d,patch in enumerate(layers):
                    pending[k][key,i,d]=(patch,offsets[d])
        for k,items in pending.items():
            page=pack(items,k+'-'+group,output)
            pages[k][group]=page
            print(k,group,len(items),page['size'],flush=True)
    (output/'layers.json').write_text(json.dumps(pages,separators=(',',':')))


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    for field in ('root', 'install', 'lib', 'output'):
        parser.add_argument(field, type=Path)
    args = parser.parse_args()
    build(args.root, args.install, args.lib, args.output)
