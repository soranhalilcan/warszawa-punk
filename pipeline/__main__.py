import http.server, os, pathlib, sys, functools
from . import build, check

ROOT = pathlib.Path(__file__).resolve().parent.parent


def serve(port=8765):
    CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:"

    class H(http.server.SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header("Content-Security-Policy", CSP)  # same policy as the production host
            super().end_headers()

    h = functools.partial(H, directory=str(ROOT / "web"))
    print(f"http://127.0.0.1:{port}")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), h).serve_forever()


cmd = sys.argv[1] if len(sys.argv) > 1 else "all"
if cmd in ("build", "all"):
    build.build()
if cmd in ("check", "all"):
    check.run()
if cmd == "art":
    build.write_art_manifest()
if cmd == "serve":
    serve(int(sys.argv[2]) if len(sys.argv) > 2 else 8765)
