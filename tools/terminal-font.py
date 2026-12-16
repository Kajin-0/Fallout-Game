# SPDX-License-Identifier: OFL-1.1
# Copyright 2026 The Last Draw Contributors
"""Build the original Drywell display face. Run with Python 3 and fontTools."""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

# Each space-separated number is one horizontal row of lit cells in hexadecimal.
# The seventh row sits on the baseline. The last two rows are for descenders.
ROWS = {
    "A": "0e 11 11 1f 11 11 11", "B": "1e 11 11 1e 11 11 1e",
    "C": "0f 10 10 10 10 10 0f", "D": "1e 11 11 11 11 11 1e",
    "E": "1f 10 10 1e 10 10 1f", "F": "1f 10 10 1e 10 10 10",
    "G": "0f 10 10 13 11 11 0f", "H": "11 11 11 1f 11 11 11",
    "I": "7 2 2 2 2 2 7", "J": "7 2 2 2 2 12 c",
    "K": "11 12 14 18 14 12 11", "L": "10 10 10 10 10 10 1f",
    "M": "41 63 55 49 41 41 41", "N": "11 19 19 15 13 13 11",
    "O": "e 11 11 11 11 11 e", "P": "1e 11 11 1e 10 10 10",
    "Q": "e 11 11 11 15 12 d", "R": "1e 11 11 1e 14 12 11",
    "S": "f 10 10 e 1 1 1e", "T": "1f 4 4 4 4 4 4",
    "U": "11 11 11 11 11 11 e", "V": "11 11 11 11 a a 4",
    "W": "41 41 41 49 55 55 22", "X": "11 11 a 4 a 11 11",
    "Y": "11 11 a 4 4 4 4", "Z": "1f 1 2 4 8 10 1f",
    "a": "0 0 1e 1 f 11 f", "b": "10 10 1e 11 11 11 1e",
    "c": "0 0 7 8 8 8 7", "d": "1 1 f 11 11 11 f",
    "e": "0 0 e 11 1f 10 f", "f": "3 4 4 f 4 4 4",
    "g": "0 0 f 11 11 11 f 1 1e", "h": "10 10 1e 11 11 11 11",
    "i": "2 0 6 2 2 2 7", "j": "1 0 3 1 1 1 1 1 6",
    "k": "8 8 9 a c a 9", "l": "6 2 2 2 2 2 3",
    "m": "0 0 76 49 49 49 49", "n": "0 0 1e 11 11 11 11",
    "o": "0 0 e 11 11 11 e", "p": "0 0 1e 11 11 11 1e 10 10",
    "q": "0 0 f 11 11 11 f 1 1", "r": "0 0 b c 8 8 8",
    "s": "0 0 7 8 6 1 e", "t": "0 4 f 4 4 4 3",
    "u": "0 0 11 11 11 11 f", "v": "0 0 11 11 11 a 4",
    "w": "0 0 41 41 49 55 22", "x": "0 0 11 a 4 a 11",
    "y": "0 0 11 11 11 11 f 1 1e", "z": "0 0 1f 2 4 8 1f",
    "0": "e 11 13 15 19 11 e", "1": "4 c 4 4 4 4 1f",
    "2": "e 11 1 2 4 8 1f", "3": "1e 1 1 e 1 1 1e",
    "4": "2 6 a 12 1f 2 2", "5": "1f 10 10 1e 1 1 1e",
    "6": "e 10 10 1e 11 11 e", "7": "1f 1 2 4 8 8 8",
    "8": "e 11 11 e 11 11 e", "9": "e 11 11 f 1 1 e",
    " ": "0", ".": "0 0 0 0 0 0 1", ",": "0 0 0 0 0 1 1 2",
    ":": "0 0 1 0 0 1", ";": "0 0 1 0 0 1 1 2",
    "?": "e 11 1 2 4 0 4", "!": "1 1 1 1 1 0 1",
    "'": "1 1", '"': "5 5", "(": "1 2 4 4 4 2 1", ")": "4 2 1 1 1 2 4",
    "[": "7 4 4 4 4 4 7", "]": "7 1 1 1 1 1 7",
    "{": "3 4 4 8 4 4 3", "}": "c 2 2 1 2 2 c",
    ">": "0 8 4 2 4 8", "<": "0 1 2 4 2 1",
    "*": "0 15 e 1f e 15", "+": "0 4 4 1f 4 4", "-": "0 0 0 f",
    "/": "1 1 2 4 8 10 10", "\\": "10 10 8 4 2 1 1", "|": "1 1 1 1 1 1 1",
    "@": "1e 21 2d 35 35 2e 10 f", "#": "a a 1f a 1f a a",
    "$": "4 f 14 e 5 1e 4", "%": "31 32 4 8 10 26 46",
    "&": "c 12 12 c 15 12 d", "_": "0 0 0 0 0 0 1f",
    chr(96): "2 1", "^": "4 a 11", "~": "0 0 0 9 16", "=": "0 0 1f 0 1f",
    "·": "0 0 0 1", "•": "0 0 2 7 2", "×": "0 11 a 4 a 11",
    "–": "0 0 0 1f", "—": "0 0 0 7f", "−": "0 0 0 1f", "±": "0 4 1f 4 0 1f",
    "…": "0 0 0 0 0 0 15", "’": "1 1 2", "‘": "1 2 2",
    "“": "9 12 12", "”": "9 9 12", "›": "0 0 4 2 1 2 4", "‹": "0 0 1 2 4 2 1",
    "←": "0 8 10 3f 10 8", "→": "0 4 2 3f 2 4",
    "▴": "0 0 4 e 1f", "▾": "0 0 1f e 4", "°": "2 5 2",
    "✓": "0 1 2 4 28 10", "∞": "0 0 36 49 36", "\u00a0": "0",
    ".notdef": "1f 11 15 11 15 11 1f",
}


def build_glyph(pattern):
    rows = [int(row, 16) for row in pattern.split()]
    width = max(rows).bit_length()
    pen = TTGlyphPen(None)
    if not width:
        return pen.glyph(), (340, 0)
    # Slightly thicker strokes keep diagonals connected at small sizes.
    # Split at every possible edge, cancelling the shared boundaries.
    lit = set()
    for j, row in enumerate(rows):
        for i in range(width):
            if row & (1 << (width - 1 - i)):
                for x in range(2 * i, 2 * i + 3):
                    for y in range(2 * j, 2 * j + 3):
                        lit.add((x, y))
    edges = set()
    for x, y in lit:
        box = [(x, y), (x+1, y), (x+1, y+1), (x, y+1)]
        for a, b in zip(box, box[1:] + box[:1]):
            if (b, a) in edges:
                edges.remove((b, a))
            else:
                edges.add((a, b))
    links = dict(edges)
    assert len(links) == len(edges)
    while links:
        start = at = min(links)
        ring = []
        while True:
            ring.append(at)
            at = links.pop(at)
            if at == start:
                break
        for i, (x, y) in enumerate(ring):
            prev, after = ring[i-1], ring[(i+1) % len(ring)]
            if prev[0] != after[0] and prev[1] != after[1]:
                point = (40 + (x//2)*90 + (x%2)*15, 710 - (y//2)*100 - (y%2)*20)
                (pen.moveTo if i == 0 else pen.lineTo)(point)
        pen.closePath()
    return pen.glyph(), (width*90 + 95, 40)


def verify(path):
    """Catch missing symbols and layout regressions when changing the artwork."""
    face = TTFont(path)
    cmap = face.getBestCmap()
    source = (p for p in path.parents[1].iterdir() if p.suffix in {".js", ".html", ".css"})
    chars = {c for p in source for c in p.read_text() if c.isprintable()}
    missing = sorted(c for c in chars if ord(c) not in cmap)
    if missing:
        raise ValueError(f"Missing game glyphs: {missing}")

    def advance(text):
        return sum(face["hmtx"][cmap[ord(c)]][0] for c in text) / face["head"].unitsPerEm

    assert len({advance(c) for c in "0123456789"}) == 1
    # Narrowest record view on mobile, after gutters, in relative em.
    for line in ["Crippled Right Arm", "Critical Chance 10%", "Radiation Res. 20%"]:
        assert advance(line) < 30.4 / 3.25, f"Record column overflow: {line}"
    assert advance("Next Level 136,000") < 32.32 / (3.25 * .87)
    assert advance("Energy Weapons 300%") < 26.68 / 1.6
    print(f"Drywell: {len(cmap)} code points, {len(chars)} in client sources. Width checks passed.")


def build():
    out = Path(__file__).resolve().parents[1] / "dist" / "art"
    copyright = "Copyright 2026 The Last Draw Contributors"
    license_text = (out / "LICENSE-DM-Mono.txt").read_text().split("\n", 1)[1]
    (out / "LICENSE-Drywell.txt").write_text(copyright + "\n" + license_text)
    cmap = {ord(ch): f"uni{ord(ch):04X}" for ch in ROWS if len(ch) == 1}
    assert set(range(32, 127)) <= cmap.keys()
    glyphs = {name: build_glyph(ROWS[chr(code)]) for code, name in cmap.items()}
    glyphs[".notdef"] = build_glyph(ROWS[".notdef"])
    face = FontBuilder(1000, isTTF=True)
    face.setupGlyphOrder([".notdef", *cmap.values()])
    face.setupCharacterMap(cmap)
    face.setupGlyf({name: g for name, (g, _) in glyphs.items()})
    face.setupHorizontalMetrics({name: m for name, (_, m) in glyphs.items()})
    face.setupHorizontalHeader(ascent=765, descent=-235)
    face.setupNameTable({
        "familyName": "Drywell", "styleName": "Regular", "fullName": "Drywell Regular",
        "psName": "Drywell-Regular", "version": "Version 1.000",
        "uniqueFontIdentifier": "LastDraw:Drywell-Regular:1.000", "copyright": copyright,
        "licenseDescription": copyright + "\n" + license_text,
        "licenseInfoURL": "https://openfontlicense.org/",
    })
    face.setupOS2(sTypoAscender=765, sTypoDescender=-235, usWinAscent=765, usWinDescent=235,
                  sxHeight=510, sCapHeight=710)
    face.setupPost()
    face.font.recalcTimestamp = False
    face.font["head"].created = face.font["head"].modified = 3850070400
    face.save(out / "drywell.ttf")
    verify(out / "drywell.ttf")


if __name__ == "__main__":
    build()
