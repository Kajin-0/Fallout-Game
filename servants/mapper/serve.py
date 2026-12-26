"""Loopback-only static server. Mount a locally imported kit without copying it to Git."""
import argparse
import http.server
import io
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
        file = (base / name.lstrip("/")).resolve()
        if not file.is_relative_to(base) or ".." in Path(name).parts:
            return str(ROOT / "missing")
        return str(file)

    def send_head(self):
        path = urlsplit(self.path).path
        if path == "/playtest.html":
            # Use the live entry point and its script order. Only the mapper
            # gets the sandbox bridge, before the first storage access.
            html = (ROOT / "index.html").read_bytes().replace(
                b"<head>", b'<head><script src="mapper/runtime.js"></script>', 1)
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
            self.send_header("Location", "/mapper/")
            self.end_headers()
            return None
        return super().send_head()

    def end_headers(self):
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
    parser.add_argument("--verbose", action="store_true")
    args = parser.parse_args()
    if not (args.kit / "catalog.json").is_file():
        parser.error("Point --kit at the output of import_kit.py build")
    with Server(("127.0.0.1", args.port), MapperHandler) as httpd:
        httpd.kit = args.kit.resolve()
        httpd.verbose = args.verbose
        print(f"World Mapper   http://127.0.0.1:{httpd.server_port}/mapper/", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
