"""Private release qualification on Linux. Invoke the extracted PowerShell commands."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile

from complete import (APP, ENGINE, ROOT, SUMS, TITLE, archived, digest,
                      inventory, require, source)


def extract(package, root):
    with zipfile.ZipFile(package) as z:
        require(z.testzip() is None, "ZIP integrity")
        for f in z.namelist():
            require(f.startswith(TITLE + "/") and ".." not in f and "\\" not in f, f)
        z.extractall(root)
    patch = root / TITLE
    listed = inventory((patch / "Checksums.txt").read_bytes())
    require({p.relative_to(patch).as_posix() for p in patch.rglob("*") if p.is_file()}
            == listed.keys() | {"Checksums.txt"}, "Unexpected archive contents")
    for f, sha in listed.items():
        require(digest((patch / f).read_bytes()) == sha, f)
    for cmd in ("Install", "Rollback"):
        batch = (patch / (cmd + ".cmd")).read_text()
        require(listed["Update.ps1"] in batch and 'pushd "%~dp0"' in batch
                and "pause" in batch and "-Action " + cmd in batch, cmd)


def run(root, action="Install", message="verified. Start M01.cmd", success=True, answer="Y"):
    patch = root / TITLE
    line = next(s for s in (patch / (action + ".cmd")).read_text().splitlines()
                if " -Command " in s)
    command = line.split(' -Command "', 1)[1][:-1]
    result = subprocess.run(["pwsh", "-NoLogo", "-NoProfile", "-Command", command],
                            input=answer + "\n", cwd=patch, text=True, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, timeout=180)
    print(root.name, action, result.returncode, result.stdout.strip(), flush=True)
    require((result.returncode == 0) == success and message in result.stdout, message)


def snapshot(root, files):
    def entry(p):
        return (digest(p.read_bytes()), p.stat().st_mtime_ns) if p.exists() else None
    return {f: entry(root / f) for f in files}


def check_manifest(backup, before, final):
    rows = (backup / "Rollback.txt").read_text().splitlines()
    require(rows[2:4] == ["From " + before[SUMS][0], "To " + final[SUMS][0]], "Inventory record")
    expected = []
    for name, previous in before.items():
        saved = backup / name
        if previous == final[name]:
            require(not saved.exists(), name)
            continue
        old_hash = previous[0] if previous else "NEW"
        expected.append(f"{old_hash} {final[name][0]} {name}")
        if previous:
            require(digest(saved.read_bytes()) == old_hash, name)
        else:
            require(not saved.exists(), name)
    require(sorted(rows[4:]) == sorted(expected), "Incorrect backup file list")


def exercise(base, first, second, package, scratch):
    require(not scratch.is_relative_to(ROOT), "Use a private scratch directory")
    scratch.mkdir(exist_ok=False)
    a, old = archived(first, "P02A")
    b, _ = archived(second, "P02B")
    # Independent reconstruction of the old two-step result.
    annex = source(APP, ENGINE)
    rows = b[SUMS].replace(digest((base / ENGINE).read_bytes()).encode(), digest(annex).encode())
    target = {**b, ENGINE: annex, SUMS: rows}
    require(digest(rows) in source(APP, "servants/mapper/survey/Annex.cmd").decode(), "Annex")
    expected = inventory(rows)
    for path, sha in inventory(old).items():
        require(path in target or expected.get(path) == sha, f"Unrelated change: {path}")

    def stage(name, start):
        root = scratch / name
        # Share only immutable assets. Every path touched by tests has its own inode.
        def copy(path, destination):
            if Path(path).relative_to(base).as_posix() in target:
                return shutil.copy2(path, destination)
            return os.link(path, destination)
        shutil.copytree(base, root, copy_function=copy)
        for f, data in start.items():
            p = root / f
            require(not p.exists() or p.stat().st_nlink == 1, f)
            p.write_bytes(data)
        for file in sentinels:
            p = root / file
            p.parent.mkdir(exist_ok=True, parents=True)
            with p.open("xb") as out:
                out.write(os.urandom(40))
        extract(package, root)
        return root

    sentinels = ["VC01-P02A/Backup/keep", "VC01-P02B/Backup/Annex/keep",
                 "Saves/keep", "Projects/keep"]
    for key, start in [("A M01", {}), ("B P02A", a), ("C P02B", b), ("D Annex", target)]:
        root = stage(key, start)
        before = snapshot(root, target)
        keep = snapshot(root, sentinels)
        backup = root / TITLE / "Backup"
        current = start == target
        run(root, message="Already current" if current else "Install verified")
        final = snapshot(root, target)
        require(all(final[f][0] == digest(data) for f, data in target.items()), "Convergence")
        require(backup.exists() != current, "Backup state")
        if current:
            require(before == final, "Current files rewritten")
        else:
            check_manifest(backup, before, final)
        backup_files = [p.relative_to(root) for p in backup.rglob("*") if p.is_file()]
        saved = snapshot(root, backup_files)
        run(root, message="Already current")
        require(snapshot(root, target) == final and snapshot(root, backup_files) == saved,
                "Repeated install wrote files")
        if key == "A M01":
            # A separate installation already updated by the cumulative archive.
            repeat = scratch / "E cumulative"
            shutil.copytree(root, repeat, copy_function=os.link)
            run(repeat, message="Already current")
            require(snapshot(repeat, target) == final, "Repeat changed application")
            run(repeat, "Rollback")
            require((repeat / SUMS).read_bytes() == old, "Repeat rollback")
        run(root, "Rollback", message="No changes to undo" if current else "Rollback verified")
        restored = snapshot(root, target)
        require(all((not v and not restored[k]) or (v and restored[k][0] == v[0])
                    for k, v in before.items()), key + " restore")
        require(snapshot(root, sentinels) == keep, "Save, project or old backup changed")
        print("PASS", key, "verified, converged, repeated, restored", flush=True)
    run(scratch / "A M01")  # retain a playable extracted installation

    root = stage("Negative cases", {})
    prior = snapshot(root, target)
    run(root, message="Cancelled", answer="N")
    for f, msg in [(SUMS, "Unsupported or modified"), (ENGINE, "modules.js"),
                   (TITLE + "/Payload/" + ENGINE, "File changed")]:
        p = root / f
        original = p.read_bytes()
        p.write_bytes(original + b"x")
        run(root, message=msg, success=False)
        require(p.read_bytes() == original + b"x", "Modified file overwritten")
        p.write_bytes(original)
    added = root / "servants/mapper/survey/intake.mjs"
    with added.open("xb") as out:
        out.write(b"custom")
    run(root, message="Unrecognized file", success=False)
    require(added.read_bytes() == b"custom", "Unexpected addition overwritten")
    added.unlink()
    require(not (root / TITLE / "Backup").exists(), "Wrote backup during preflight")
    # Fail after the index and data files have already been written.
    folder = root / "servants/engine"
    original_mode = folder.stat().st_mode
    try:
        folder.chmod(0o555)
        require(not os.access(folder, os.W_OK), "Run as a non-root user")
        run(root, message="Restored and verified the starting files", success=False)
    finally:
        folder.chmod(original_mode)
    restored = snapshot(root, target)
    require(all((not v and not restored[k]) or (v and restored[k][0] == v[0])
                for k, v in prior.items()), "Recovery mismatch")
    print("PASS cancelled, unknown inventory, modified game, damaged payload, new-file "
          "collision and mid-install recovery")


if __name__ == "__main__":
    exercise(*(Path(arg).resolve() for arg in sys.argv[1:]))
