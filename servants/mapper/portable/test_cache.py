"""Use one loopback address to test a same-size, same-timestamp update and rollback.

Run with Python 3.10 or later. Pass the native launcher path to check it too.
Only a temporary local test tree is served. No catalog or game assets are needed.
"""
import argparse
from hashlib import sha256
from http.client import HTTPConnection
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory


def fetch(port, name, tag=None):
    with_headers = {"If-Modified-Since": "Sat, 01 Jan 2050 00:00:00 GMT"}
    if tag is not None:
        with_headers["If-None-Match"] = tag
    client = HTTPConnection("127.0.0.1", port, timeout=10)
    try:
        client.request("GET", name, headers=with_headers)
        reply = client.getresponse()
        assert "no-cache" in reply.getheader("Cache-Control", "")
        return reply.status, reply.getheader("ETag"), reply.read()
    finally:
        client.close()


def trial(root, cmd, port):
    name = "servants/mapper/update.mjs"
    art = "kit/art/bit.png"
    files = {k: b"{}" for k in ("kit/catalog.json", "kit/survey/index.json", "kit/survey/bound.json", "servants/mapper/dry-wells.json",
                                 "servants/mapper/mile-nine-b.json", "servants/mapper/frontier/main.mjs")}
    for page in ("index", "mapper/index", "mapper/game", "mapper/frontier"):
        files["servants/" + page + ".html"] = b"<head></head>"
    files[art] = b"opaque test data"
    files["ART-ALIASES.json"] = json.dumps({"kit/thumb/bit.png": art}).encode()
    old = None
    for run, material in enumerate(("east", "west", "east")):
        files[name] = f'export default "{material}"'.encode()
        for relative, content in files.items():
            path = root / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
            os.utime(path, (1000000000, 1000000000))
        tags = {key: sha256(v).hexdigest() for key, v in files.items()}
        (root / "SHA256SUMS").write_text("".join(f"{tags[k]}  {k}\n" for k in sorted(tags)), encoding="utf8")
        with subprocess.Popen([*cmd, "--port", str(port)], cwd=root, stdout=subprocess.PIPE) as proc:
            try:
                assert f"http://127.0.0.1:{port}/mapper/frontier.html?m01=1".encode() in proc.stdout.readline()
                url = "/mapper/update.mjs"
                tag = '"' + tags[name] + '"'
                assert fetch(port, url, old) == (200, tag, files[name]), run
                assert fetch(port, url, tag) == (304, tag, b"")
                alias = "/mapper/kit/thumb/bit.png"
                assert fetch(port, alias) == (200, '"' + tags[art] + '"', files[art])
                assert fetch(port, "/mapper/")[:2] == (200, '"' + tags["servants/mapper/index.html"] + '"')
                assert b'mapper/runtime.js' in fetch(port, "/playtest.html")[2]
                old = tag
            finally:
                proc.terminate()
                proc.wait(timeout=10)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--native", type=Path)
    parser.add_argument("--port", type=int, default=8184)
    options = parser.parse_args()
    with TemporaryDirectory(prefix="mapper-cache-") as tmp:
        directory = Path(tmp)
        server = directory / "servants/mapper/serve.py"
        server.parent.mkdir(parents=True)
        shutil.copyfile(Path(__file__).resolve().parents[1] / "serve.py", server)
        trial(directory, [sys.executable, str(server), "--kit", "kit"], options.port)
        print("PASS Python changed, unchanged, rollback, alias and entry points")
        if options.native:
            binary = directory / options.native.name
            shutil.copy2(options.native, binary)
            trial(directory, [str(binary), "--open=false"], options.port)
            print("PASS native changed, unchanged, rollback, alias and entry points")
