"""Assemble the private VC01 update from verified releases without repacking game assets."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
TITLE = "VC01-P02B-Complete"
BASE = "230f108bc14b2614de5ac91ade0cb47042378586"
FOREGROUND = "44348cd4524b5209219bad88549067454e7319d5"
PRE_ANNEX = "5f021dd6481b9c9f672e56c6a018a632aab347f0"
APP = "61b32a955804f4edc542c1089c883d5b944eb214"
SUMS = "SHA256SUMS"
ENGINE = "servants/engine/modules.js"
INDEX = "kit/survey/index.json"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def source(rev, name):
    return subprocess.check_output(["git", "-C", ROOT, "show", f"{rev}:{name}"])


def inventory(data):
    table = {}
    for row in data.decode().splitlines():
        sha, name = row.split("  ", 1)
        require(re.fullmatch("[0-9a-f]{64}", sha) and name not in table, name)
        table[name] = sha
    return table


def archived(path, edition):
    """Read only the application delta. Never execute or extract the old installers."""
    checks = inventory((path.parent / SUMS).read_bytes())
    require(digest(path.read_bytes()) == checks[path.name], f"Archive mismatch: {path.name}")
    with zipfile.ZipFile(path) as z:
        prefix = f"VC01-{edition}/Apply/"
        require(len(z.namelist()) == len(set(z.namelist())), "Duplicate files")
        files = {p[len(prefix):]: z.read(p) for p in z.namelist() if p.startswith(prefix)}
        if edition == "P02A":
            original = z.read("VC01-P02A/Restore/" + SUMS)
        else:
            require(PRE_ANNEX in z.read("VC01-P02B/VERSION.txt").decode(), "Wrong P02B")
            original = None
    return files, original


def build_states(base, first, second):
    a, original = archived(first, "P02A")
    b, _ = archived(second, "P02B")
    require((base / SUMS).read_bytes() == original, "Expected corrected M01 inventory")
    require((base / "REVISION.txt").read_text().strip() == BASE, "Wrong M01 base")
    subprocess.run([base / "WorldMapper", "--verify"], cwd=base, check=True)
    before = inventory(original)
    # Limit the private export to the existing patches' runtime modules and local index.
    def checked(files):
        table = inventory(files[SUMS])
        require(before.keys() <= table.keys(), "Missing inventory entries")
        changed = {f for f in table if before.get(f) != table[f]}
        require(changed == files.keys() - {SUMS}, "Delta differs from inventory")
        for f in changed:
            require(f == INDEX or re.fullmatch(
                r"servants/(?:(?:data|engine)/\w+\.js|mapper/(?:survey/)?\w+\.mjs)", f
            ), f"Unexpected path: {f}")
            require(digest(files[f]) == table[f], f"Invalid payload: {f}")
        return table

    early, late = checked(a), checked(b)
    require(early.keys() <= late.keys(), "P02A file lost")
    require(all(f in b for f in a), "Incomplete cumulative patch")
    # The packed core includes a private overlay. Verify just the approved selector
    # edit against the old packed core. Never replace it with the public module.
    for name in b.keys() - {SUMS, INDEX}:
        expected = source(APP, name)
        if name == "servants/engine/core.js":
            old = source(FOREGROUND, name)
            start, stop = b"function applyCharacter2274(", b"    if (focusKey)"
            def selector(data):
                pos = data.index(start)
                return data[pos:data.index(stop, pos)]
            packed = (base / name).read_bytes()
            require(packed.count(selector(old)) == 1, "Unexpected packed selector")
            expected = packed.replace(selector(old), selector(expected))
        require(b[name] == expected, f"Application source mismatch: {name}")
    index = json.loads(b[INDEX])
    require(len(index.pop("leaves")) == 6 and index == json.loads(a[INDEX]),
            "Expected the P02A survey plus the six door strips")
    # Use the historical correction only for its approved inventory digests.
    receipt = source(APP, "servants/mapper/survey/Annex.cmd").decode()
    require(digest(b[SUMS]) in receipt and before[ENGINE] == digest(source(PRE_ANNEX, ENGINE)),
            "Unexpected pre-Annex game")
    final = dict(b)
    final[ENGINE] = source(APP, ENGINE)
    target = dict(late, **{ENGINE: digest(final[ENGINE])})
    final[SUMS] = "".join(f"{target[f]}  {f}\n" for f in sorted(target)).encode()
    require(digest(final[SUMS]) in receipt, "Expected the verified Annex inventory")
    checked(final)
    paths = sorted(final.keys() - {SUMS}) + [SUMS]  # publish the inventory last
    states = []
    for name, data in [("Corrected M01", original), ("VC01-P02A", a[SUMS]),
                       ("VC01-P02B before Annex", b[SUMS]), ("VC01-P02B Complete", final[SUMS])]:
        hashes = inventory(data)
        hashes[SUMS] = digest(data)
        changes = [{"path": p, "before": hashes.get(p), "after": digest(final[p])}
                   for p in paths if hashes.get(p) != digest(final[p])]
        states.append(dict(name=name, inventory=hashes[SUMS], changes=changes))
    plan = dict(states=states, target=digest(final[SUMS]),
                verifiers={n: before[n] for n in ("WorldMapper", "WorldMapper.exe")},
                payload={f: digest(final[f]) for f in paths})
    return plan, final


def dos(s):
    return s.replace("\r\n", "\n").replace("\n", "\r\n").encode("ascii")


def launcher(action, verifier):
    return dos(rf"""@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || goto badpath
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy Bypass -Command "if ((Get-FileHash -LiteralPath '.\Update.ps1' -Algorithm SHA256).Hash -ne '{verifier}') {{ Write-Host 'Installer damaged. Extract a clean copy.'; exit 1 }}; & '.\Update.ps1' -Action {action}; exit $LASTEXITCODE"
set "rc=%errorlevel%"
popd
if not "%rc%"=="0" echo Operation stopped. Read the message above.
pause
exit /b %rc%
:badpath
echo Cannot open the update folder. Extract the entire ZIP beside M01.cmd.
pause
exit /b 1
""")


def build(base, first, second, directory):
    require(not directory.is_relative_to(ROOT), "Use a private output directory")
    plan, delta = build_states(base, first, second)
    template = (HERE / "Update.ps1").read_text()
    require(template.count("@@PLAN@@") == 1, "Missing update plan")
    engine = dos(template.replace("@@PLAN@@", json.dumps(plan, indent=2)))
    files = {"Payload/" + p: data for p, data in delta.items()}
    files["Update.ps1"] = engine
    for action in ("Install", "Rollback"):
        files[action + ".cmd"] = launcher(action, digest(engine))
    files["Instructions.txt"] = dos((HERE / "Instructions.txt").read_text())
    files["Version.txt"] = dos(f"{TITLE}\nApplication {APP}\nBase {BASE}\n"
                               f"Includes {FOREGROUND} and {PRE_ANNEX} with Annex\n"
                               f"Inventory SHA256 {plan['target']}\n")
    files["Checksums.txt"] = dos("".join(f"{digest(files[f])}  {f}\n" for f in sorted(files)))
    out = directory / (TITLE + ".zip")
    with zipfile.ZipFile(out, "x") as z:
        for name, data in sorted(files.items()):
            entry = zipfile.ZipInfo(TITLE + "/" + name, (2026, 12, 28, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    print(out.name, out.stat().st_size, digest(out.read_bytes()))
    for state in plan["states"]:
        print(state["name"], state["inventory"], "files to change", len(state["changes"]))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ("m01", "p02a_zip", "p02b_zip", "output_dir"):
        cli.add_argument(arg, type=lambda p: Path(p).resolve())
    build(*vars(cli.parse_args()).values())
