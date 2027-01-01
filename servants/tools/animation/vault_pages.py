"""Build an optional private Vault male unarmed module from a packed bake.

Use the returned text in an isolated M01 stage with V13U-*.webp under art/.
Do not rewrite the shared actor/identity pages. An unprovisioned engine
continues to use the existing pages for all actors.
"""

import json
import math


# Numeric Vault slots in playerCell, castFrame and drawHands20.
def expected():
    keys = set(
        map(str, [*range(17), *range(109, 135), *range(200, 220), *range(400, 420)])
    )
    for key, n in [
        ("free/Run", 24),
        ("body/Back", 10),
        ("body/Supine", 1),
        ("body/RiseBack", 17),
        ("body/Forward", 6),
        ("body/Prone", 1),
        ("body/RiseChest", 11),
    ]:
        keys.update(f"{key}:{i}" for i in range(n))
    return keys


def provision(source, index, dimensions):
    marker = "const vaultUnarmedBank=null;"
    if source.count(marker) != 1 or set(index) != expected() or not dimensions:
        raise ValueError("Wrong module or incomplete Vault unarmed coverage")
    for rows in index.values():
        if len(rows) != 6:
            raise ValueError("Six rows required")
        for cell in rows:
            if len(cell) != 8 or not all(
                type(x) in (int, float) and math.isfinite(x) for x in cell
            ):
                raise ValueError("Invalid crop")
            page, x, y, w, h, ox, oy, ppm = cell
            if (
                not all(type(v) is int for v in cell[:5])
                or not 0 <= page < len(dimensions)
                or min(x, y) < 0
                or min(w, h, ppm) <= 0
                or x + w > dimensions[page][0]
                or y + h > dimensions[page][1]
            ):
                raise ValueError("Cell outside page")
    payload = json.dumps(
        dict(count=len(dimensions), cells=index), separators=(",", ":"), sort_keys=True
    )
    return source.replace(marker, "const vaultUnarmedBank=" + payload + ";")
