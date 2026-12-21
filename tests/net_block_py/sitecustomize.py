"""
Auto-loaded by child Python interpreters via PYTHONPATH when CRACOMPLY_NET_ISOLATED=1.
Blocks all non-loopback socket/DNS connections in child Python processes.
"""
import os
import socket

if os.environ.get("CRACOMPLY_NET_ISOLATED") == "1":
    _LOOPBACK = {"127.0.0.1", "::1", "localhost", ""}
    _orig_connect = socket.socket.connect
    _orig_connect_ex = socket.socket.connect_ex
    _orig_create_connection = socket.create_connection
    _orig_getaddrinfo = socket.getaddrinfo

    def _is_lb(host) -> bool:
        if host is None:
            return True
        h = str(host).strip().lower()
        return h in _LOOPBACK or h.startswith("127.")

    def _chk(address, kind):
        if isinstance(address, tuple) and len(address) >= 1 and not _is_lb(address[0]):
            raise PermissionError(f"ERR_NET_ISOLATED: Child Python {kind} blocked -> {address[0]}")

    def _c(self, address):
        _chk(address, "socket.connect")
        return _orig_connect(self, address)

    def _ce(self, address):
        _chk(address, "socket.connect_ex")
        return _orig_connect_ex(self, address)

    def _cc(address, *args, **kwargs):
        _chk(address, "socket.create_connection")
        return _orig_create_connection(address, *args, **kwargs)

    def _ga(host, port, *args, **kwargs):
        if host is not None and not _is_lb(host):
            raise PermissionError(f"ERR_NET_ISOLATED: Child Python socket.getaddrinfo blocked -> {host}")
        return _orig_getaddrinfo(host, port, *args, **kwargs)

    socket.socket.connect = _c
    socket.socket.connect_ex = _ce
    socket.create_connection = _cc
    socket.getaddrinfo = _ga
    os.environ["CRACOMPLY_PY_CHILD_ISOLATED"] = "1"
