"""Loopback-only static server. Mount a locally imported kit without copying it to Git."""
import argparse
import http.server
import io
import os
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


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
        return str(file)

    def send_head(self):
        if self.headers.get("Host") not in {
                f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}"}:
            self.send_error(403, "Local read-only server")
            return None
        path = urlsplit(self.path).path
        self.tag = None
        if path == "/playtest.html":
            # Use the live entry point and its script order. Only the mapper
            # gets the sandbox bridge, before the first storage access.
            html = (ROOT / "index.html").read_bytes().replace(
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
    parser.add_argument("--game", action="store_true", help="Open Dry Wells directly")
    parser.add_argument("--f06", action="store_true", help="Play From Servitude to Sovereignty")
    parser.add_argument("--edit-f06", action="store_true", help="Open the Charter project")
    parser.add_argument("--f05", action="store_true", help="Start the four-town draft with separate saves")
    parser.add_argument("--edit-f05", action="store_true", help="Open the four-town project")
    parser.add_argument("--frontier", action="store_true", help="Open the regional campaign directly")
    parser.add_argument("--verbose", action="store_true")
    args = parser.parse_args()
    if not (args.kit / "catalog.json").is_file():
        parser.error("Point --kit at the output of import_kit.py build")
    if (args.m01 or args.edit_m01 or args.survey) and not (args.kit / "survey/index.json").is_file():
        parser.error("This installation needs the local M01 survey.")
    with Server(("127.0.0.1", args.port), MapperHandler) as httpd:
        httpd.kit = args.kit.resolve()
        index = ROOT.parent / "ART-ALIASES.json"
        httpd.aliases = json.loads(index.read_text(encoding="utf8")) if index.is_file() else {}
        httpd.tags = {}
        inventory = ROOT.parent / "SHA256SUMS"
        if index.is_file() and inventory.is_file():
            for line in inventory.read_text(encoding="utf8").splitlines():
                value, sep, name = line.partition("  ")
                if not sep or not re.fullmatch("[0-9a-f]{64}", value) or name in httpd.tags:
                    parser.error("Invalid installation inventory")
                httpd.tags[name] = '"' + value + '"'
        httpd.verbose = args.verbose
        httpd.entry = "/mapper/game.html" if args.game else "/mapper/"
        title = "Dry Wells" if args.game else "World Mapper"
        if args.frontier:
            title, httpd.entry = "The Northern Frontier", "/mapper/frontier.html"
        if args.m01:
            title, httpd.entry = "Servants of the Gate · M01", "/mapper/frontier.html?m01=1"
        elif args.edit_m01:
            title, httpd.entry = "World Mapper · M01", "/mapper/?edit=m01"
        elif args.survey:
            title, httpd.entry = "World Mapper · Developer access", "/mapper/survey.html"
        elif args.f06:
            title, httpd.entry = "From Servitude to Sovereignty", "/mapper/frontier.html?f06=1"
        elif args.edit_f06:
            title, httpd.entry = "World Mapper · F06", "/mapper/?edit=f06"
        elif args.f05:
            title, httpd.entry = "F05 · The Northern Frontier", "/mapper/frontier.html?f05=1"
        elif args.edit_f05:
            title, httpd.entry = "World Mapper · F05", "/mapper/?edit=f05"
        print(f"{title}   http://127.0.0.1:{httpd.server_port}{httpd.entry}", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
