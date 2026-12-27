"""Offline GitHub release transport: real HTTP on an ephemeral loopback port only."""
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
from pathlib import Path
import shutil
import threading
from urllib.parse import urlsplit
from urllib.request import build_opener, ProxyHandler, Request

from desktop_update import RELEASES


@contextmanager
def serving(handler, server_class=ThreadingHTTPServer):
    with server_class(("127.0.0.1", 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": .05}, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            thread.join()


class LocalRelease:
    def __init__(self, version, assets, payloads):
        self.manifest = {"version": version, "assets": assets}
        self.payloads = payloads
        self.fault = ""
        self.requests = []
        self.version = version

    def start(self):
        release = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def do_GET(self):
                prefix = f"/download/v{release.version}/"
                header = self.headers.get("Range")
                release.requests.append((self.path, header))
                if self.path == "/latest":
                    self.send_response(302)
                    self.send_header("Location", "/tag/v" + release.version)
                    self.end_headers()
                    return
                if self.path == "/tag/v" + release.version:
                    data = b""
                elif self.path == prefix + "babylon-release.json":
                    data = json.dumps(release.manifest).encode()
                elif self.path.startswith(prefix) and self.path[len(prefix):] in release.payloads:
                    data = release.payloads[self.path[len(prefix):]]
                else:
                    self.send_error(404)
                    return
                size = data.stat().st_size if isinstance(data, Path) else len(data)
                fault = release.fault if self.path.endswith((".exe", ".zip")) else ""
                ranged = header and fault != "restart"
                offset = int(header[6:-1]) if ranged else 0
                self.send_response(206 if ranged else 200)
                if ranged:
                    start = 0 if fault == "wrong-range" else offset
                    self.send_header("Content-Range", f"bytes {start}-{size-1}/{size}")
                if fault != "no-length":
                    self.send_header("Content-Length", str(size - offset))
                self.end_headers()
                with (data.open("rb") if isinstance(data, Path) else io.BytesIO(data)) as stream:
                    stream.seek(offset)
                    if fault == "interrupt" or (not header and fault in {"resume", "wrong-range", "restart"}):
                        self.wfile.write(stream.read(65536))
                        self.close_connection = True
                        return
                    try:
                        shutil.copyfileobj(stream, self.wfile, 65536)
                    except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                        pass
        self.context = serving(Handler)
        self.origin = self.context.__enter__()
        return self

    def close(self):
        self.context.__exit__(None, None, None)

    def __call__(self, req, timeout):
        if not req.full_url.startswith(RELEASES + "/"):
            raise AssertionError("Unexpected host or project")
        # Only the transport changes; production URL and redirect validation stay enabled.
        target = self.origin + req.full_url[len(RELEASES):]
        response = build_opener(ProxyHandler({})).open(Request(target, headers=dict(req.header_items())), timeout=timeout)
        final = response.geturl()
        if urlsplit(final).netloc != urlsplit(self.origin).netloc:
            raise AssertionError("Unexpected non-loopback redirect")
        response.geturl = lambda: RELEASES + final[len(self.origin):]
        return response
