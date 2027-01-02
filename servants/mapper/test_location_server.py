"""Local editor contract. No installed kit or renderer needed."""
import hashlib
import http.client
import json
import os
import socket
import sys
import tempfile
from pathlib import Path
import threading
from types import SimpleNamespace
import unittest
from unittest.mock import patch
import serve


class BuilderTest(unittest.TestCase):
    @unittest.skipUnless(os.name == "posix", "The local builder requires POSIX")
    def test_slow_reader_and_cancel(self):
        # Force at least one cancellation check before reading a project
        # larger than a pipe buffer. Bound a missing EOF in the child itself.
        data = json.dumps({"draft": "review" * 560000}).encode()
        handler = serve.MapperHandler.__new__(serve.MapperHandler)
        handler.server = SimpleNamespace(builder=(sys.executable, ""), kit=Path("."))
        handler.path = "/mapper/location-revise"
        with tempfile.TemporaryDirectory() as home:
            tool = Path(home) / "read.py"
            tool.write_text(
                "import hashlib, signal, sys, time\n"
                "signal.alarm(4)\n"
                "time.sleep(.4)\n"
                "assert sys.argv[1:] == ['revise']\n"
                "sys.stdout.write(hashlib.sha256(sys.stdin.buffer.read()).hexdigest())\n"
            )
            server, client = socket.socketpair()
            with server, client, patch.object(serve, "TOOL", tool):
                handler.connection = server
                self.assertEqual(handler.generate(data), hashlib.sha256(data).hexdigest().encode())
                client.shutdown(socket.SHUT_WR)
                self.assertIsNone(handler.generate(data))

    def test_local_only(self):
        with serve.Server(("127.0.0.1", 0), serve.MapperHandler) as server:
            server.verbose = False
            server.kit = Path(".")
            thread = threading.Thread(target=server.serve_forever)
            thread.start()
            try:
                origin = "http://127.0.0.1:" + str(server.server_port)

                def post(status, host=origin, path="", body="{}", mime="application/json", command="preview"):
                    conn = http.client.HTTPConnection(*server.server_address, timeout=5)
                    conn.request("POST", "/mapper/location-" + command + path, body,
                                 {"Content-Type": mime, "Origin": host})
                    reply = conn.getresponse()
                    reply.read()
                    conn.close()
                    self.assertEqual(reply.status, status)

                post(404)
                post(404, command="revise")
                server.builder = ("node", "")
                server.jobs = threading.BoundedSemaphore(1)
                released = []
                reply = serve.MapperHandler.builder_reply

                def observe(handler, status, data):
                    free = server.jobs.acquire(blocking=False)
                    released.append(free)
                    if free:
                        server.jobs.release()
                    return reply(handler, status, data)

                with patch.object(serve.MapperHandler, "builder_reply", observe), \
                        patch.object(serve.MapperHandler, "generate", return_value=b"{}") as run:
                    post(403, host="https://example.org")
                    post(403, mime="text/plain")
                    post(413, body="x" * 513)
                    post(404, path="?command=generate")
                    with server.jobs:
                        post(429)
                    post(403, host="https://example.org", command="revise")
                    post(404, command="revise/../preview")
                    post(404, command="reproduce")
                    # Only the validated in-memory project protocol gets a larger allowance.
                    run.assert_not_called()
                    post(200, body="x" * 514, command="revise")
                    run.assert_called_once_with(b"x" * 514)
                    run.reset_mock()
                    spec = json.dumps(dict(version=1, recipe="plan/A", seed=0))
                    post(200, body=spec)
                    run.assert_called_once_with(spec.encode())
                    self.assertEqual(released, [True, True])
            finally:
                server.shutdown()
                thread.join()
