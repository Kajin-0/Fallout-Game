"""Retire obsolete motion from both source indexes and installed overlays.

Works on a staging root only. Never rewrites a linked input in place.
Shared atlas cells stay at their original coordinates.
"""

import argparse
import base64
import json
import os
import struct
import tempfile
import zlib
from pathlib import Path


def active(key):
    family, _, action = key.partition("/")
    clip = action.partition(":")[0]
    return not (
        family == "huntingRifle"
        and clip == "Depart"
        or clip == "Run"
        and family != "free"
    )


def prune(obj):
    if isinstance(obj, dict):
        return {k: prune(v) for k, v in obj.items() if active(k)}
    if isinstance(obj, list):
        return [prune(x) for x in obj]
    return obj


def table(text, marker, update=None):
    start = text.index(marker) + len(marker)
    value, stop = json.JSONDecoder().raw_decode(text, start)
    if update is None:
        return value
    result = update(value)
    if result == value:
        return text

    def dump(x):
        return json.dumps(x, separators=(",", ":"), ensure_ascii=False)

    body = dump(result)
    if marker == "const humanFrames=":
        body = (
            "{\n"
            + ",\n".join(dump(k) + ":" + dump(v) for k, v in result.items())
            + "\n}"
        )
    return text[:start] + body + text[stop:]


def frames(text):
    pages = table(text, "const runSheets=")
    registry = table(text, "const runCells=")
    keep = [i for i, page in enumerate(pages) if "-free-" in page]
    free = {}
    for skin, choices in registry.items():
        rows = choices["free"]
        if len(rows) != 24 or any(len(row) != 6 for row in rows):
            raise ValueError("Missing contacts for " + skin)
        for row in rows:
            for cell in row:
                if not pages[cell[0]].startswith("art/run/" + skin + "-free-"):
                    raise ValueError("Foreign plate for " + skin)
                cell[0] = keep.index(cell[0])
        free[skin] = {"free": rows}
    text = table(text, "const runSheets=", lambda _: [pages[i] for i in keep])
    text = table(text, "const runCells=", lambda _: free)
    for name in ["humanLayers", "humanFrames"]:
        text = table(text, "const " + name + "=", prune)
    return text


def identities(text):
    original = table(text, "const identityIndex=")
    index = prune(original)
    if original == index:
        return text
    raw = zlib.decompress(base64.b64decode(table(text, "const identitySpans=")))
    data = bytearray()
    moved = {}
    for actor in index.values():
        for record in actor.values():
            for i in range(1, len(record), 2):
                at = record[i]
                if at not in moved:
                    # x, y, scale followed by erase, near and exposed masks.
                    end = at + 6
                    for _ in range(3):
                        end += 2 + 6 * struct.unpack_from("<H", raw, end)[0]
                    if end > len(raw):
                        raise ValueError("Invalid appearance mask")
                    moved[at] = len(data)
                    data.extend(raw[at:end])
                record[i] = moved[at]
    text = table(text, "const identityIndex=", lambda _: index)
    return table(
        text,
        "const identitySpans=",
        lambda _: base64.b64encode(zlib.compress(data, 9)).decode(),
    )


def overlays(text):
    for marker in (
        "window.actorTakes=registeredTakes(",
        "window.fieldMotion=fieldClips(",
    ):
        if marker in text:
            text = table(text, marker, prune)
    return text


def replace(path, data):
    if path.read_bytes() == data:
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
    os.chmod(f.name, path.stat().st_mode & 0o777)
    os.replace(f.name, path)


def clean(root):
    for name, process in [
        ("frames", frames),
        ("identity-data", identities),
        ("male", overlays),
    ]:
        path = root / "engine" / (name + ".js")
        text = process(path.read_text())
        if process(text) != text:
            raise ValueError("Unstable registry " + name)
        replace(path, text.encode())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("servants", type=Path)
    clean(parser.parse_args().servants)
