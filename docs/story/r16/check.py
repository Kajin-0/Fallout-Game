"""Validate R16 planning material. Does not load the game or modify the project."""
import argparse
import collections
import hashlib
import json
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PAGES = {f"P{x:02d}" for x in range(2, 48)}
PLAYABLE = PAGES - {"P02", "P22"}
BOOKS = ["city", "reno", "north", "return"]


def require(value, detail):
    if not value:
        raise ValueError(detail)


def read(name):
    return (HERE / name).read_text(encoding="utf-8")


def lines(name):
    return read(name).splitlines()


def tsv(name):
    header, *rows = [line.split("\t") for line in lines(name)]
    for n, row in enumerate(rows, 2):
        require(len(row) == len(header) and all(row), f"{name}:{n} incomplete")
        yield dict(zip(header, row))


def branch_rows():
    for book in BOOKS:
        name = book + ".md"
        page = header = None
        for n, line in enumerate(lines(name), 1):
            if line.startswith("## P"):
                page = line.split()[1]
            if not line.startswith("|"):
                header = None
                continue
            row = [s.strip() for s in line.strip("|").split("|")]
            if not header:
                header = row
                continue
            require(len(row) == len(header), f"{name}:{n} broken table")
            if row[0].startswith("---"):
                continue
            ref = f"{name}:{n}"
            if header[0] == "ID":
                key, normal, low, reply, guard = row
            elif header[0] == "`act1Outcome`":
                key, guard, choice = row
                normal, low_reply = choice.split(" / ", 1)
                m = re.fullmatch(r'(“.*?”|Stay still\.)(.*)', low_reply)
                require(m, ref)
                low, reply = m[1], m[2].strip()
                guard = key + " · " + guard
            elif "Player /" in " ".join(header):
                guard = row[0] if len(row) == 3 else "Scene guard in " + ref
                normal, low = row[-2].split(" / ", 1)
                reply = row[-1]
            else:
                continue
            require(all([page, normal, low, reply, guard]), ref)
            yield page, normal, low, reply, guard, ref


def branch_file():
    counts = collections.Counter()
    out = ["id\tplayer\tlow_IN\treply_and_effect\tcondition_or_context\tsource"]
    for page, *data in branch_rows():
        counts[page] += 1
        out.append("\t".join([f"{page}-B{counts[page]:02d}", *data]))
    require(set(counts) == PLAYABLE and min(counts.values()) >= 2, str(counts))
    return "\n".join(out) + "\n"


def pages():
    text = read("story.md")
    chunks = re.split(r'<a id="(p\d\d)"></a>', text)[1:]
    ids = [s.upper() for s in chunks[::2]]
    require(ids == sorted(PAGES), "Story pages missing or out of order")
    return dict(zip(ids, chunks[1::2]))


def assignments():
    seen, owners, paths = set(), {}, set()
    for t in tsv("tasks.tsv"):
        name = t["id"]
        require(name == f"R{len(seen):02d}", name)
        deps = set(t["needs"].split(",")) - {"-"}
        require(deps <= seen and (deps or not seen), f"{name} unknown or cyclic dependency")
        seen.add(name)
        for page in set(t["pages"].split(",")) - {"-"}:
            require(page not in owners, f"{page} two primary owners")
            owners[page] = name
        for path in t["baseline_paths"].split(","):
            require((ROOT / path).exists(), f"{name} lacks {path}")
            paths.add(path)
    require(set(owners) == PLAYABLE and len(seen) == 31, "Incomplete assignments")
    return owners, len(seen), len(paths)


def dialogue(story):
    exact = {}
    for page, block in story.items():
        spoken = re.findall(r"^> \*\*(.*?)\*\*\s(.*)$", block, re.M)
        for n, pair in enumerate(spoken, 1):
            exact[f"{page}-L{n:02d}"] = pair
    takes = (ROOT / "servants/mapper/test_lenora.mjs").read_text(encoding="utf-8")
    seen, audio, objects = set(), set(), 0
    for row in tsv("dialogue.tsv"):
        key = row["id"]
        require(key not in seen and key[:3] in PLAYABLE, key)
        seen.add(key)
        if row["channel"] == "object":
            require(row["text"] in story[key[:3]] and "-W" in key, key)
            objects += 1
        else:
            require(exact.pop(key, None) == (row["speaker"], row["text"]), key)
        if row["performance"].startswith("reuse:"):
            take = row["performance"].split(":")[1]
            require(row["speaker"] == "Haskell" and any(
                f"'{take}':" in line and "“" + row["text"] + "”" in line for line in takes.splitlines()), key)
            audio.add(take)
    require(not exact and len(seen) == 107 and objects == 11, "Manuscript rows changed")
    require(audio == {"case", "fitch", "wire", "chair"}, "Performance review required")
    voices = [r.strip("|").split("|") for r in lines("voices.md") if r.startswith("| V")]
    for i, fields in enumerate(voices, 1):
        require(len(fields) == 5 and fields[0].strip() == f"V{i:03}" and
                fields[1].strip() in PLAYABLE and all(v.strip() for v in fields), fields)
    require(len(voices) == 55, "Supplement changed")
    branches = branch_file()
    require(branches == read("branches.tsv"), "Reconcile branch IDs against scene books")
    return len(seen) - objects, objects, len(voices), len(branches.splitlines()) - 1


def maps(strict):
    mapped, count, verified, stats = set(), 0, 0, collections.Counter()
    for r in tsv("locations.tsv"):
        mapped.add(r["page"])
        count += 1
        stats[r["work"]] += 1
        path = r["baseline_path"]
        if path in ("-", "PROPOSED"):
            require(r["work"] in ("editorial", "build"), r)
            continue
        needle, number = r["baseline_anchor"].rsplit(" @ ", 1)
        source = ROOT / path
        if strict:
            require(source.is_file(), path)
            code = source.read_text(encoding="utf-8").splitlines()
            i = int(number) - 1
            require(0 <= i < len(code) and needle in code[i], f"{path}:{number} {needle}")
            verified += 1
    require(mapped == PAGES and count == 64, "Map coverage")
    return dict(stats), verified


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def questions():
    seen, ids, pages_used = set(), set(), []
    counts = collections.Counter()
    local = collections.Counter()
    for s in lines("questions.md"):
        if s.startswith("## P"):
            pages_used.append(s.split()[1])
        if not s.startswith("| P"):
            continue
        fields = [v.strip() for v in s.strip("|").split("|")]
        require(len(fields) == 5 and all(fields), s)
        ref, question = fields[:2]
        key, kind = ref.split(" · ")
        page = pages_used[-1]
        local[page] += 1
        require(key == f"{page}-Q{local[page]:02}" and key not in ids, key)
        require(question.endswith("?") and question.casefold() not in seen, question)
        seen.add(question.casefold())
        ids.add(key)
        counts[kind] += 1
    require(pages_used == sorted(PLAYABLE) and set(local) == PLAYABLE, "Question coverage")
    require(counts == {"repair": 75, "retain": 57}, counts)
    return len(ids), dict(counts)


def legacy(strict):
    rows = list(tsv("legacy.tsv"))
    require(len(rows) == 48, "Reconcile continuity register")
    sources, seen = {}, set()
    for i, row in enumerate(rows, 1):
        key = row["id"]
        require(key == f"F{i:03}" and row["page"] in PLAYABLE, key)
        path = row["path"]
        index = int(row["line"]) - 1
        require(index >= 0 and (path, index) not in seen, key)
        seen.add((path, index))
        expected = row["baseline_sha256"]
        require(re.fullmatch("[0-9a-f]{64}", expected), key)
        if strict:
            source = (ROOT / path).resolve()
            require((ROOT / "servants") in source.parents, key)
            if source not in sources:
                sources[source] = source.read_text(encoding="utf-8").splitlines()
            code = sources[source]
            require(index < len(code) and digest(code[index]) == expected,
                    f"{key} review changed script at {path}:{index + 1}")
    return len(rows), len(sources)


def export_inventory(directory, story, owners):
    target = Path(directory).expanduser().resolve()
    require(ROOT not in target.parents and target != ROOT, "Use a fresh directory outside the repository")
    target.mkdir(parents=True, exist_ok=False)
    with (target / "beats.jsonl").open("x", encoding="utf-8") as f:
        for page, text in story.items():
            i = 0
            for line in text.splitlines():
                if not line.strip() or line == "---":
                    continue
                i += 1
                row = dict(id=f"{page}-T{i:03}", task=owners.get(page, "editorial"), text=line)
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
    # Include builders, constants, code, comments and non-dialogue as well as text.
    # Review by enclosing handler. Never treat string heuristics as proof of coverage.
    scopes = ("data", "engine", "mapper")
    seen, total, risks = 0, 0, 0
    risk = re.compile(r"counterfoil|probate|tenant|obituary|death (?:certificate|notice)|"
                      r"marked dead|annexation|winter|reclamation|days? left|deadline|"
                      r"surveys?|taps?\b|lease\b|four watches|census.net|filed\b", re.I)
    with (target / "source.jsonl").open("x", encoding="utf-8") as out:
        for scope in scopes:
            for p in sorted((ROOT / "servants" / scope).rglob("*")):
                if p.is_symlink() or not p.is_file() or p.suffix not in {".js", ".mjs", ".ts", ".html", ".json"}:
                    continue
                if any(part in ("assets", "private", "node_modules", ".git") for part in p.relative_to(ROOT).parts):
                    continue
                if p.name.startswith(("test_", "test-")) or p.name.endswith("_driver.mjs"):
                    continue
                src = p.read_text(encoding="utf-8")
                seen += 1
                name = p.relative_to(ROOT).as_posix()
                for n, s in enumerate(src.splitlines(), 1):
                    if not s.strip():
                        continue
                    flag = bool(risk.search(s))
                    total += 1
                    risks += int(flag)
                    row = dict(source=f"{name}:{n}", sha256=digest(s), review=flag, disposition="pending",
                               owner="", rendered_ids=[], evidence="", preview=s[:260])
                    out.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"Review queue: {seen} source files, {total} nonempty lines, {risks} keyword matches")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--anchors", action="store_true", help="Check historical line numbers against the planning baseline")
    ap.add_argument("--export", metavar="NEW_DIRECTORY", help="Write local JSONL review queues outside the checkout")
    args = ap.parse_args()
    story = pages()
    headings = [line.split()[1] for b in BOOKS for line in lines(b + ".md") if line.startswith("## P")]
    require(sorted(headings) == sorted(PLAYABLE), "Overlapping or missing scenes")
    owners, count, paths = assignments()
    print(f"{count} ordered tasks, {paths} referenced paths, {len(headings)} playable pages")
    print("Source lines, object texts, supplementary drafts, paired branches:", *dialogue(story))
    print("Location rows and checked historical anchors:", *maps(args.anchors))
    print("Player challenges and dispositions:", *questions())
    print("Continuity instructions and historical files checked:", *legacy(args.anchors))
    for doc in list(HERE.glob("*.md")) + list(HERE.parent.glob("*.md")):
        for url in re.findall(r"\]\(([^)\n]*)\)", doc.read_text(encoding="utf-8")):
            if url.startswith(("http:", "https:", "#")):
                continue
            require((doc.parent / url.split("#")[0]).exists(), f"{doc.name} missing {url}")
    if args.export:
        export_inventory(args.export, story, owners)
    print("Planning checks passed. Gameplay requires separate tests.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError) as err:
        sys.exit(str(err))
