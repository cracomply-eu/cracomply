#!/usr/bin/env python3
"""Serve public/ locally the way Cloudflare Pages serves it.

Clean addresses, .html -> 308, _redirects, _headers and 404.html with a real 404 status.
Usage: python scripts/serve_public.py [port]
"""
from __future__ import annotations

import fnmatch
import mimetypes
import posixpath
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

PUBLIC = Path(__file__).resolve().parent.parent / "public"
TYPES = {".js": "text/javascript", ".webmanifest": "application/manifest+json", ".md": "text/markdown", ".xml": "application/xml"}


def read_redirects(root: Path) -> dict[str, tuple[str, int]]:
    rules: dict[str, tuple[str, int]] = {}
    path = root / "_redirects"
    for line in path.read_text(encoding="utf-8").splitlines() if path.is_file() else []:
        parts = line.split()
        if len(parts) >= 2 and not line.startswith("#"):
            rules.setdefault(parts[0], (parts[1], int(parts[2]) if len(parts) > 2 else 302))
    return rules


def read_headers(root: Path) -> list[tuple[str, dict[str, str]]]:
    blocks: list[tuple[str, dict[str, str]]] = []
    path = root / "_headers"
    for line in path.read_text(encoding="utf-8").splitlines() if path.is_file() else []:
        if line.startswith("/"):
            blocks.append((line.strip(), {}))
        elif line.strip() and not line.startswith("#"):
            name, value = line.strip().split(":", 1)
            blocks[-1][1][name] = value.strip()
    return blocks


def make_server(root: Path, port: int) -> ThreadingHTTPServer:
    root = root.resolve()

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def do_GET(self) -> None:
            url = urlsplit(self.path)
            path = unquote(url.path)
            query = f"?{url.query}" if url.query else ""
            # Read on every request, so an edited rule applies without a restart.
            rule = read_redirects(root).get(path)
            if rule:
                return self._move(rule[1], rule[0])
            if path.endswith("/index.html"):
                return self._move(308, path[: -len("index.html")] + query)
            if path.endswith(".html") and self._file(path):
                return self._move(308, path[:-5] + query)
            if path.endswith("/"):
                found = self._file(path + "index.html")
            else:
                found = self._file(path) or self._file(path + ".html")
                if not found and self._file(path + "/index.html"):
                    return self._move(308, path + "/" + query)
            if found:
                return self._send(200, found, path)
            missing = root / "404.html"
            self._send(404, missing if missing.is_file() else None, path)

        do_HEAD = do_GET

        def _file(self, path: str) -> Path | None:
            clean = posixpath.normpath(path)
            if clean != path or clean in ("/_headers", "/_redirects"):
                return None
            target = (root / clean.lstrip("/")).resolve()
            return target if target.is_file() and target.is_relative_to(root) else None

        def _move(self, status: int, where: str) -> None:
            self.send_response(status)
            self.send_header("Location", where)
            self.send_header("Content-Length", "0")
            self.end_headers()

        def _send(self, status: int, file: Path | None, path: str) -> None:
            body = file.read_bytes() if file else b"404"
            suffix = file.suffix if file else ".txt"
            kind = TYPES.get(suffix) or mimetypes.guess_type(f"x{suffix}")[0] or "application/octet-stream"
            if kind.startswith("text/") or kind.endswith(("/xml", "json")):
                kind += "; charset=utf-8"
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            for pattern, headers in read_headers(root):
                if fnmatch.fnmatchcase(path, pattern):
                    for name, value in headers.items():
                        self.send_header(name, value)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def log_message(self, *args: object) -> None:
            pass

    return ThreadingHTTPServer(("127.0.0.1", port), Handler)


if __name__ == "__main__":
    chosen = int(sys.argv[1]) if len(sys.argv) > 1 else 8788
    print(f"http://localhost:{chosen}", flush=True)
    make_server(PUBLIC, chosen).serve_forever()
