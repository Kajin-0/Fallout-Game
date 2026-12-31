"""Read-only measurements for two masks on a common orthographic grid.

Coordinates are never fitted. Boundary percentiles use the pooled distances
in both directions, so every boundary sample gets equal weight.
"""
import numpy as np
from scipy.ndimage import binary_erosion, distance_transform_edt
from scipy.spatial.transform import Rotation

HEADINGS = ('NE', 'E', 'SE', 'SW', 'W', 'NW')


def validate_grid(rows, subjects):
    """Require one independent row per requested subject and game direction."""
    if not subjects or len(set(subjects)) != len(subjects):
        raise ValueError('Supply unique subjects')
    expected = {(s, d) for s in subjects for d in HEADINGS}
    actual = [(row['model'], row['view']) for row in rows]
    if set(actual) != expected or len(actual) != len(expected):
        raise ValueError('Unexpected, missing or duplicate comparison cells')


def boundary(mask):
    return mask & ~binary_erosion(mask, np.ones((3, 3), bool))


def compare(a, b, samples_per_pixel=1):
    """Compare reference a to b. The area delta is signed, b minus a."""
    a, b = np.asarray(a, bool), np.asarray(b, bool)
    scale = float(samples_per_pixel)
    if not np.isfinite(scale) or scale <= 0:
        raise ValueError('Invalid sample density')
    if a.ndim != 2 or b.shape != a.shape or not a.any() or not b.any():
        raise ValueError('Two nonempty masks must use the same 2D canvas')
    ab, bb = boundary(a), boundary(b)
    distances = np.concatenate([distance_transform_edt(~bb)[ab],
                                distance_transform_edt(~ab)[bb]]) / scale
    shared = np.count_nonzero(a & b)
    ref, obj = np.count_nonzero(a), np.count_nonzero(b)
    area = scale * scale
    return dict(iou=shared / (ref + obj - shared),
                ref_px2=ref / area, model_px2=obj / area,
                shared_px2=shared / area, ref_only_px2=(ref - shared) / area,
                model_only_px2=(obj - shared) / area,
                delta_px2=(obj - ref) / area, delta_pct=100 * (obj / ref - 1),
                mean_px=float(distances.mean()), p95_px=float(np.percentile(distances, 95)))


def angle(a, b):
    """Unsigned angle in degrees, undefined for zero-length links."""
    a, b = np.asarray(a), np.asarray(b)
    if not np.linalg.norm(a) or not np.linalg.norm(b):
        return None
    return float(np.degrees(np.arctan2(np.linalg.norm(np.cross(a, b)), a @ b)))


def frame_axes(a):
    """Apply the registered rig's roundoff check before composing local axes."""
    m = np.asarray(a, dtype=float)
    if (m.shape != (3, 3) or not np.isfinite(m).all()
            or np.max(np.abs(m.T @ m - np.eye(3))) > 3e-5 or np.linalg.det(m) <= 0):
        raise ValueError('Expected a proper rotation')
    return Rotation.from_matrix(m).as_matrix()


def rotation_gap(a, b):
    """Geodesic angle in degrees. Reject reflected, scaled or skew frames."""
    r = Rotation.from_matrix([frame_axes(a), frame_axes(b)])
    return float(np.degrees((r[0].inv() * r[1]).magnitude()))


def audit_masks(folder, subjects, reference, samples_per_pixel, paired=False):
    """Independently replay measurements from a review's two-bit PNGs."""
    import csv
    from pathlib import Path

    from PIL import Image

    root = Path(folder)
    masks = root / 'Masks'
    with (root / 'Data' / 'Silhouettes.csv').open(newline='') as stream:
        rows = list(csv.DictReader(stream))
    validate_grid(rows, subjects)
    if reference not in subjects:
        raise ValueError('Missing reference subject')
    expected = {masks / subject / (heading + '.png')
                for subject in subjects for heading in HEADINGS}
    if expected != set(masks.rglob('*.png')):
        raise ValueError('Mask directory differs from requested grid')
    if paired:
        earlier = root / 'BeforeMasks'
        if {earlier / file.relative_to(masks) for file in expected} != set(earlier.rglob('*.png')):
            raise ValueError('Unexpected baseline mask grid')

    def load(directory, subject, heading):
        with Image.open(directory / subject / (heading + '.png')) as im:
            if im.mode not in ('L', 'P'):
                raise ValueError('Expected indices, not RGB')
            raw = np.array(im)
        if raw.max() > 3:
            raise ValueError('Invalid mask indices')
        return raw

    references = {}
    shape = None
    for row in rows:
        subject, direction = row['model'], row['view']
        raw = load(masks, subject, direction)
        if shape is None:
            shape = raw.shape
        if shape != raw.shape or raw.max() > 3:
            raise ValueError('Invalid mask canvas or bit encoding')
        a, b = raw & 1 > 0, raw & 2 > 0
        if not np.array_equal(references.setdefault(direction, a), a):
            raise ValueError(f'Reference changed in {direction}')
        if subject == reference and not np.array_equal(a, b):
            raise ValueError(f'Failed identity in {direction}')
        stats = compare(a, b, samples_per_pixel)
        if paired:
            before = load(earlier, subject, direction)
            if not np.array_equal(a, before & 1 > 0):
                raise ValueError(f'Baseline reference changed in {direction}')
            old = before & 2 > 0
            if subject == reference and not np.array_equal(a, old):
                raise ValueError(f'Failed baseline identity in {direction}')
            original = compare(a, old, samples_per_pixel)
            stats.update({'before_' + key: value for key, value in original.items()})
            stats['changed_px2'] = np.count_nonzero(b ^ old) / samples_per_pixel**2
            stats['delta_iou'] = stats['iou'] - original['iou']
        for name, result in stats.items():
            if not np.isclose(result, float(row[name]), atol=5.1e-7, rtol=0):
                raise ValueError(f'Invalid {name} for {subject} {direction}')
    return len(rows)


if __name__ == '__main__':
    import argparse

    parser = argparse.ArgumentParser(description=audit_masks.__doc__)
    parser.add_argument('folder')
    parser.add_argument('reference')
    parser.add_argument('subjects', nargs='+', help='Include the reference once')
    parser.add_argument('--samples-per-pixel', type=float, required=True)
    parser.add_argument('--paired', action='store_true',
                        help='Also verify baseline references, metrics and area of change.')
    count = audit_masks(**vars(parser.parse_args()))
    print(f'Validated {count} pairs including {len(HEADINGS)} identity cells.')
