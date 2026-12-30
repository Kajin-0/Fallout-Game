"""Repack one approved page at a time without changing Canvas sampling."""
from io import BytesIO

from PIL import Image

from complete import digest, require

LIMIT = 3200
BORDER = 2


def pack(boxes, limit=LIMIT):
    """Try both shelf orientations at a range of widths, without rotating cells."""
    best = None
    for vertical in (False, True):
        x_axis, y_axis = (1, 0) if vertical else (0, 1)
        order = sorted(range(len(boxes)), key=lambda i: (boxes[i][y_axis], boxes[i][x_axis]),
                       reverse=True)
        sizes = [(boxes[i][x_axis], boxes[i][y_axis]) for i in order]
        # Scan descending so the upper limit is always tried.
        def layout(span):
            shelves, positions = [], [None]*len(boxes)
            width = height = 0
            for i, (w, h) in zip(order, sizes):
                for shelf in shelves:
                    if shelf[0]+w <= span:
                        break
                else:
                    shelf = [0, height]
                    shelves.append(shelf)
                    height += h
                    if height > limit:
                        return
                positions[i] = tuple(reversed(shelf)) if vertical else tuple(shelf)
                shelf[0] += w
                width = max(width, shelf[0])
            size = (height, width) if vertical else (width, height)
            return width*height, max(size), size, positions

        start = max(w for w, h in sizes)
        for span in range(limit, start-1, -8):
            result = layout(span)
            if result and (not best or result[:2] < best[:2]):
                best = result
    require(best, 'No layout inside texture limit')
    return best[2:]


def crop(image, frame):
    x, y, w, h, ox, oy = frame
    require(all(isinstance(n, int) for n in frame) and min(x, y) >= 0 and w > 0 and h > 0
            and x+w <= image.width and y+h <= image.height, 'Invalid rectangle')
    return image.crop((x, y, x+w, y+h))


def cells(row, image):
    require(image.size == (row['width'], row['height']), 'Unexpected page dimensions')
    require(len(row['frames']) == 6 and len(set(map(len, row['frames']))) == 1, 'Ragged sheet')
    for line in row['frames']:
        for frame in line:
            yield crop(image, frame)


def verify(row, source, packed, payload):
    """Compare decoded straight RGBA, including matte, pins, repeats and holds."""
    output = Image.open(BytesIO(payload)).convert('RGBA')
    require(max(output.size) <= LIMIT, 'Texture too large')
    require(row.get('times') == packed.get('times') and row.get('keys') == packed.get('keys'),
            'Changed cadence')
    for d, line in enumerate(packed['frames']):
        for i, frame in enumerate(line):
            require(frame[2:] == row['frames'][d][i][2:], 'Changed registration')
    for before, after in zip(cells(row, source), cells(packed, output), strict=True):
        require(before.tobytes() == after.tobytes(), 'Cell pixel mismatch')


def repack(row, data):
    image = Image.open(BytesIO(data)).convert('RGBA')
    ids, slots, unique, boxes = {}, [], [], []
    tight = full = 0
    for cell in cells(row, image):
        w, h = cell.size
        key = (w, h, digest(cell.tobytes()))
        slots.append(ids.setdefault(key, len(ids)))
        if slots[-1] < len(unique):
            continue
        l, t, r, b = cell.getbbox()
        # Count the transparent border already inside the registered crop.
        # Never clip a logical rectangle or move its origin before rounding.
        dx, dy = max(0, BORDER-l), max(0, BORDER-t)
        boxes.append((dx+max(w, r+BORDER), dy+max(h, b+BORDER)))
        unique.append((cell, dx, dy))
        tight += (r-l+2*BORDER)*(b-t+2*BORDER)
        full += (w+2*BORDER)*(h+2*BORDER)
    size, positions = pack(boxes)
    canvas = Image.new('RGBA', size)
    for i, ((cell, dx, dy), (x, y)) in enumerate(zip(unique, positions)):
        positions[i] = x+dx, y+dy
        canvas.paste(cell, positions[i])
    indices = iter(slots)
    frames = [[[*positions[next(indices)], *f[2:]] for f in line] for line in row['frames']]
    buf = BytesIO()
    canvas.save(buf, 'WEBP', lossless=True, quality=95, method=6, exact=True)
    payload = buf.getvalue()
    packed = dict(row, width=size[0], height=size[1], frames=frames, sha256=digest(payload))
    verify(row, image, packed, payload)
    return packed, payload, dict(samples=len(slots), unique=len(unique), tight=tight, full=full,
                                 reserved=sum(w*h for w, h in boxes), method=6)
