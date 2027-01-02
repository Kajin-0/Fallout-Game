"""Loopback server with an optional editor-only Location Builder. Mount a locally imported kit without copying it to Git."""
import argparse
import http.server
import io
import os
import json
import re
import shutil
import select
import signal
import subprocess
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


SOURCE = ROOT
TOOL = SOURCE / "tools" / "locations.mjs"


def enable_builder(server, library=None):
    """Only an explicit editor launch can select these private inputs."""
    node = shutil.which("node")
    if not node or not TOOL.is_file() or os.name != "posix":
        return
    server.builder = (node, str(library.resolve()) if library and library.is_file() else "")
    server.jobs = threading.BoundedSemaphore(2)


class MapperHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".mjs": "text/javascript", ".js": "text/javascript"}

    def list_directory(self, path):
        self.send_error(404)
        return None

    def translate_path(self, path):
        route = unquote(urlsplit(path).path)
        if route.startswith("/mapper/kit/"):
            base, name = self.server.kit, route.removeprefix("/mapper/kit/")
        elif route == "/index.html" or route.startswith(("/art/", "/data/", "/engine/", "/mapper/")):
            base, name = ROOT, route[1:]
        else:
            return str(ROOT / "missing")
        if self.server.aliases:
            prefix = "kit/" if base == self.server.kit else "servants/"
            new = self.server.aliases.get(prefix + name)
            if new is not None:
                if (not new.startswith(prefix) or Path(new).suffix != Path(name).suffix or
                        Path(new).suffix not in {".png", ".webp", ".jpg"} or
                        prefix == "servants/" and not new.startswith(prefix + "art/")):
                    return str(ROOT / "missing")
                name = new.removeprefix(prefix)
        file = (base / name.lstrip("/")).resolve()
        if not file.is_relative_to(base) or ".." in Path(name).parts:
            return str(ROOT / "missing")
        # A detached editor can read private game resources in place.
        # Never expose tools, parent paths or a second kit over HTTP.
        if ROOT != SOURCE and base == ROOT:
            return str(runtime_policy.resolve(SOURCE, ROOT, file.relative_to(ROOT)))
        return str(file)

    def builder_reply(self, status, data):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        return io.BytesIO(data)

    def do_POST(self):
        host = self.headers.get("Host")
        port = self.server.server_port
        if self.path not in {"/mapper/location-preview", "/mapper/location-revise"} or not hasattr(self.server, "builder"):
            return self.send_error(404)
        if (self.server.server_address[0] != "127.0.0.1" or self.client_address[0] != "127.0.0.1"
                or host not in {f"localhost:{port}", f"127.0.0.1:{port}"}
                or self.headers.get_all("Origin") != ["http://" + host]
                or self.headers.get("Sec-Fetch-Site", "same-origin") != "same-origin"
                or self.headers.get("Content-Type") != "application/json"
                or self.headers.get("Transfer-Encoding")):
            return self.send_error(403)
        size = self.headers.get("Content-Length", "")
        limit = 6 * 1024 * 1024 if self.path == "/mapper/location-revise" else 512
        if not re.fullmatch("[1-9][0-9]{0,6}", size) or int(size) > limit:
            return self.send_error(413)
        self.connection.settimeout(5)
        data = self.rfile.read(int(size))
        if not self.server.jobs.acquire(blocking=False):
            return self.send_error(429)
        try:
            try:
                result = self.generate(data)
            finally:
                # Free the generator slot before a response can trigger the next edit.
                self.server.jobs.release()
            if result is None:
                return
            if not result:
                return self.send_error(422, "Invalid specification, unavailable inputs or refused plan")
            self.copyfile(self.builder_reply(200, result), self.wfile)
        except (ConnectionError, TimeoutError):
            pass

    def generate(self, data):
        node, library = self.server.builder
        # No request data in argv, env or paths. locations.mjs validates the
        # complete spec before dispatch. Never relay tool stderr or paths.
        # Stage the bounded request on an anonymous descriptor. If the
        # cancellation check interrupts a pipe write, a subsequent communicate
        # without input can leave the child waiting for the rest of the JSON.
        with tempfile.TemporaryDirectory(prefix="mapper-preview-") as folder, \
                tempfile.TemporaryFile(dir=folder) as request:
            request.write(data)
            request.seek(0)
            env = dict(PATH=os.environ["PATH"], KIT=str(self.server.kit),
                       P10_MANIFEST=library, TMPDIR=folder)
            command = "revise" if self.path == "/mapper/location-revise" else "preview"
            with subprocess.Popen([node, str(TOOL), command], env=env, cwd=folder,
                                  stdin=request, stdout=subprocess.PIPE,
                                  stderr=subprocess.DEVNULL, start_new_session=True) as child:
                deadline = time.monotonic() + (150 if command == "revise" else 90)
                try:
                    while time.monotonic() < deadline:
                        try:
                            out, _ = child.communicate(timeout=.2)
                            return out if not child.returncode else b""
                        except subprocess.TimeoutExpired:
                            if select.select([self.connection], [], [], 0)[0]:
                                return None  # client aborted the preview
                    return b""
                finally:
                    if child.poll() is None:
                        try:
                            os.killpg(child.pid, signal.SIGKILL)
                        except ProcessLookupError:
                            pass
                        child.wait()

    def send_head(self):
        if self.headers.get("Host") not in {
                f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}"}:
            self.send_error(403, "Local read-only server")
            return None
        path = urlsplit(self.path).path
        self.tag = None
        if ROOT != SOURCE and (path[1:] in MODULES or path == "/mapper/runtime-receipt.json"):
            script = path[1:] in MODULES
            data = MODULES[path[1:]] if script else RECEIPT
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript" if script else "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            return io.BytesIO(data)
        if path == "/mapper/location-support":
            builder = getattr(self.server, "builder", None)
            return self.builder_reply(200, json.dumps(dict(enabled=bool(builder),
                                      library=bool(builder and builder[1]))).encode())
        if path == "/playtest.html":
            # Use the live entry point and its script order. Only the mapper
            # gets the sandbox bridge, before the first storage access.
            html = (SOURCE / "index.html").read_bytes().replace(
                b"<head>", b'<head><script src="mapper/runtime.js"></script>', 1)
            if (ROOT / "art/dottie-private/manifest.js").is_file() and (ROOT / "art/dialogue-private.webp").is_file():
                html = html.replace(b"<head>", b'<head><script src="art/dottie-private/manifest.js"></script>', 1)
            if (ROOT / "art/lenora-private/manifest.js").is_file() and (ROOT / "art/dialogue-private.webp").is_file():
                html = html.replace(b"<head>", b'<head><script defer src="art/lenora-private/manifest.js"></script>', 1)
            if (ROOT / "art/courier-private/manifest.js").is_file() and (ROOT / "art/dialogue-private.webp").is_file():
                html = html.replace(b"<head>", b'<head><script defer src="art/courier-private/manifest.js"></script>', 1)
            if (ROOT / "art/scout-private/manifest.js").is_file() and (ROOT / "art/dialogue-private.webp").is_file():
                html = html.replace(b"<head>", b'<head><script defer src="art/scout-private/manifest.js"></script>', 1)
            if os.environ.get("BUZZER_R04_PREVIEW") == "1" and (ROOT / "art/buzzer-private/manifest.js").is_file() and (ROOT / "art/dialogue-private.webp").is_file():
                html = html.replace(b"<head>", b'<head><script defer src="art/buzzer-private/manifest.js"></script>', 1)
            if (ROOT / "art/cursors-private/manifest.js").is_file():
                html = html.replace(b"<head>", b'<head><script src="art/cursors-private/manifest.js"></script>', 1)
            if (ROOT / "art/dialogue-private.webp").is_file():
                html = html.replace(b"<head>", b'<head><meta name="dialogue-frame" content="art/dialogue-private.webp">', 1)
            if (ROOT / "mapper/album/frames.json").is_file():
                html = html.replace(b"<head>", b'<head data-stills="1">', 1)
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(html)))
            self.end_headers()
            return io.BytesIO(html)
        if path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return None
        if path in ("/", "/mapper"):
            self.send_response(302)
            self.send_header("Location", self.server.entry if path == "/" else "/mapper/")
            self.end_headers()
            return None
        # A rollback may restore an older timestamp to this same URL.
        # The portable inventory identifies the bytes, including art aliases.
        del self.headers["If-Modified-Since"]
        if self.server.tags:
            file = Path(self.translate_path(self.path))
            if path == "/mapper/":
                file /= "index.html"
            if file.is_relative_to(ROOT.parent) and file.is_file():
                self.tag = self.server.tags.get(file.relative_to(ROOT.parent).as_posix())
            if self.tag and self.headers.get("If-None-Match") == self.tag:
                self.send_response(304)
                self.end_headers()
                return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        if getattr(self, "tag", None):
            self.send_header("ETag", self.tag)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_message(self, fmt, *args):
        if self.server.verbose:
            super().log_message(fmt, *args)


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--kit", type=Path, required=True)
    parser.add_argument("--port", type=int, default=8174)
    parser.add_argument("--m01", action="store_true", help="Play the surveyed campaign in separate slots")
    parser.add_argument("--edit-m01", action="store_true", help="Open the surveyed project")
    parser.add_argument("--survey", action="store_true", help="Open the developer location index")
    parser.add_argument("--game", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--f06", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--edit-f06", action="store_true", help="Open the Charter project")
    parser.add_argument("--f05", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--edit-f05", action="store_true", help="Open the four-town project")
    parser.add_argument("--frontier", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--verbose", action="store_true")
    parser.add_argument("--editor", action="store_true", help="Open World Mapper")
    parser.add_argument("--installed-game", action="store_true",
                        help="Use the verified game beside --kit for Builder playtests")
    parser.add_argument("--builder", action="store_true", help="Enable source editor preset generation")
    parser.add_argument("--library", type=Path, help="Private P10 manifest for building presets")
    args = parser.parse_args()
    if args.builder and (not args.editor or args.edit_m01 or args.survey or args.edit_f05 or args.edit_f06):
        parser.error("Use --builder only with --editor")
    if args.library and (not args.builder or not args.library.is_file()):
        parser.error("--library needs --builder and an installed P10 manifest")
    if args.builder and not args.installed_game and (args.kit.resolve().parent / "SHA256SUMS").is_file():
        parser.error("Installed kits require --installed-game for a verified Builder preview")
    if args.installed_game:
        release = args.kit.resolve().parent
        if not args.builder or not all((release / f).is_file() for f in (
                "servants/index.html", "ART-ALIASES.json", "SHA256SUMS")):
            parser.error("--installed-game requires --builder and an installed M01 kit")
        import runtime_policy
        try:
            if args.kit.resolve() != release / "kit":
                parser.error("Expected the verified M01 kit")
            pin, MODULES = runtime_policy.verify(release)
            RECEIPT = json.dumps(runtime_policy.receipt(pin, MODULES)).encode()
        except (OSError, ValueError, KeyError) as exc:
            parser.error(str(exc))
        ROOT = release / "servants"
    if not (args.kit / "catalog.json").is_file():
        parser.error("Point --kit at the output of import_kit.py build")
    player = not (args.editor or args.edit_f05 or args.edit_f06 or args.edit_m01 or args.survey)
    if (player or args.edit_m01 or args.survey) and not all(
            (args.kit / "survey" / name).is_file() for name in ("index.json", "bound.json")):
        parser.error("Missing M01 survey. Install the complete campaign or use --editor.")
    with Server(("127.0.0.1", args.port), MapperHandler) as httpd:
        httpd.kit = args.kit.resolve()
        if args.builder:
            enable_builder(httpd, args.library)
            if not hasattr(httpd, "builder"):
                parser.error("Use the POSIX source editor with Node 22+ and tools/locations.mjs")
        index = ROOT.parent / "ART-ALIASES.json"
        httpd.aliases = json.loads(index.read_text(encoding="utf8")) if index.is_file() else {}
        httpd.tags = {}
        inventory = ROOT.parent / "SHA256SUMS"
        if not args.builder and index.is_file() and inventory.is_file():
            for line in inventory.read_text(encoding="utf8").splitlines():
                value, sep, name = line.partition("  ")
                if not sep or not re.fullmatch("[0-9a-f]{64}", value) or name in httpd.tags:
                    parser.error("Invalid installation inventory")
                httpd.tags[name] = '"' + value + '"'
        httpd.verbose = args.verbose
        title, httpd.entry = "World Mapper", "/mapper/"
        if args.builder:
            httpd.entry = "/mapper/?references=1"
        elif player:
            title, httpd.entry = "Servants of the Gate · M01", "/mapper/frontier.html?m01=1"
        elif args.edit_m01:
            title, httpd.entry = "World Mapper · M01", "/mapper/?edit=m01"
        elif args.survey:
            title, httpd.entry = "World Mapper · Developer access", "/mapper/survey.html"
        elif args.edit_f06:
            title, httpd.entry = "World Mapper · F06", "/mapper/?edit=f06"
        elif args.edit_f05:
            title, httpd.entry = "World Mapper · F05", "/mapper/?edit=f05"
        print(f"{title}   http://127.0.0.1:{httpd.server_port}{httpd.entry}", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
