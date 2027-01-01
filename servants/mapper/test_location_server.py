"""Local editor contract. No installed kit or renderer needed."""
import http.client
import json
from pathlib import Path
import threading
import unittest
from unittest.mock import patch
import serve


class BuilderTest(unittest.TestCase):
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
                with patch.object(serve.MapperHandler, "generate", return_value=b"{}") as run:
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
            finally:
                server.shutdown()
                thread.join()
