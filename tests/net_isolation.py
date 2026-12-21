#!/usr/bin/env python3
"""
Process-wide network isolation for CRAComply tests (Python + all Node subprocesses).
Blocks all non-loopback sockets/DNS in Python and injects NODE_OPTIONS=--require=.../node_net_block.cjs
for every Node subprocess launched during the test suite.

Usage:
    python -B tests/net_isolation.py                  # self-check + discover & run full test suite
    python -B tests/net_isolation.py tests.test_v514_audit  # run specific test module under isolation
"""
import os
import pathlib
import socket
import subprocess
import sys
import unittest

LOOPBACK = {"127.0.0.1", "::1", "localhost", ""}
ROOT = pathlib.Path(__file__).resolve().parent.parent
NODE_PRELOAD = ROOT / "tests" / "node_net_block.cjs"

_orig_connect = socket.socket.connect
_orig_connect_ex = socket.socket.connect_ex
_orig_create_connection = socket.create_connection
_orig_getaddrinfo = socket.getaddrinfo
_installed = False


def _is_loopback(host) -> bool:
    if host is None:
        return True
    h = str(host).strip().lower()
    if h in LOOPBACK or h.startswith("127."):
        return True
    return False


def _check_address(address, kind: str):
    if isinstance(address, tuple) and len(address) >= 1:
        host = address[0]
        if not _is_loopback(host):
            raise PermissionError(f"ERR_NET_ISOLATED: Python {kind} blocked -> {host}")


def _isolated_connect(self, address):
    _check_address(address, "socket.connect")
    return _orig_connect(self, address)


def _isolated_connect_ex(self, address):
    _check_address(address, "socket.connect_ex")
    return _orig_connect_ex(self, address)


def _isolated_create_connection(address, *args, **kwargs):
    _check_address(address, "socket.create_connection")
    return _orig_create_connection(address, *args, **kwargs)


def _isolated_getaddrinfo(host, port, *args, **kwargs):
    if host is not None and not _is_loopback(host):
        raise PermissionError(f"ERR_NET_ISOLATED: Python socket.getaddrinfo blocked -> {host}")
    return _orig_getaddrinfo(host, port, *args, **kwargs)


def install_network_isolation():
    global _installed
    if not _installed:
        socket.socket.connect = _isolated_connect
        socket.socket.connect_ex = _isolated_connect_ex
        socket.create_connection = _isolated_create_connection
        socket.getaddrinfo = _isolated_getaddrinfo
        _installed = True

    preload_path = str(NODE_PRELOAD)
    req_flag = f"--require={preload_path}"
    existing = os.environ.get("NODE_OPTIONS", "")
    if preload_path not in existing:
        os.environ["NODE_OPTIONS"] = (existing + " " + req_flag).strip()
    py_block_dir = str(ROOT / "tests" / "net_block_py")
    existing_pp = os.environ.get("PYTHONPATH", "")
    if py_block_dir not in existing_pp:
        os.environ["PYTHONPATH"] = (py_block_dir + (os.pathsep + existing_pp if existing_pp else ""))
    os.environ["CRACOMPLY_NET_ISOLATED"] = "1"
    return preload_path


def verify_isolation_self_check():
    """Verify parent Python, child Python subprocess, and Node subprocesses reject external network calls."""
    # 1. Parent Python socket check
    py_blocked = False
    try:
        socket.create_connection(("example.com", 443), timeout=1)
    except PermissionError as e:
        py_blocked = "ERR_NET_ISOLATED" in str(e)
    assert py_blocked, "Python socket isolation failed to block example.com"

    # 2. Parent Python DNS check
    dns_blocked = False
    try:
        socket.getaddrinfo("api.osv.dev", 443)
    except PermissionError as e:
        dns_blocked = "ERR_NET_ISOLATED" in str(e)
    assert dns_blocked, "Python DNS isolation failed to block api.osv.dev"

    # 3. Child Python interpreter check (via PYTHONPATH sitecustomize.py)
    child_py = subprocess.run(
        [sys.executable, "-c",
         "import os, socket, json; b=False\n"
         "try: socket.create_connection(('example.com', 443), timeout=1)\n"
         "except PermissionError as e: b='ERR_NET_ISOLATED' in str(e)\n"
         "print(json.dumps({'pyChildHook': os.environ.get('CRACOMPLY_PY_CHILD_ISOLATED')=='1', 'pyChildBlocked': b}))"],
        capture_output=True, text=True, timeout=15
    )
    assert child_py.returncode == 0, f"Child Python self-check failed: {child_py.stderr}"
    import json
    child_data = json.loads(child_py.stdout.strip().splitlines()[-1])
    assert child_data["pyChildHook"] and child_data["pyChildBlocked"], f"Child Python not isolated: {child_data}"

    # 4. Node subprocess fetch + https + dns check
    node_code = (
        "(async()=>{"
        "const results={preload:process.env.CRACOMPLY_NODE_NET_PRELOAD_ACTIVE==='1'};"
        "try{await fetch('https://api.osv.dev/v1/query');results.fetchBlocked=false;}"
        "catch(e){results.fetchBlocked=String(e).includes('ERR_NET_ISOLATED');}"
        "const https=require('https');"
        "try{https.get('https://api.github.com');results.httpsBlocked=false;}"
        "catch(e){results.httpsBlocked=String(e).includes('ERR_NET_ISOLATED');}"
        "const dns=require('dns');"
        "try{await dns.promises.lookup('example.com');results.dnsBlocked=false;}"
        "catch(e){results.dnsBlocked=String(e).includes('ERR_NET_ISOLATED');}"
        "console.log(JSON.stringify(results));"
        "})();"
    )
    res = subprocess.run(["node", "-e", node_code], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=15)
    assert res.returncode == 0, f"Node self-check failed: {res.stderr}"
    data = json.loads(res.stdout.strip().splitlines()[-1])
    assert data["preload"], f"Node preload not active: {data}"
    assert data["fetchBlocked"], f"Node fetch not blocked: {data}"
    assert data["httpsBlocked"], f"Node https.get not blocked: {data}"
    assert data["dnsBlocked"], f"Node dns not blocked: {data}"
    data.update(child_data)
    return data


def main():
    preload = install_network_isolation()
    check = verify_isolation_self_check()
    print(f"[NET-ISOLATION] Active (Python sockets/DNS + Node preload {preload})")
    print(f"[NET-ISOLATION] Self-check OK: {check}")

    sys.path.insert(0, str(ROOT))
    loader = unittest.TestLoader()
    if len(sys.argv) > 1:
        suite = loader.loadTestsFromNames(sys.argv[1:])
    else:
        suite = loader.discover(str(ROOT / "tests"))

    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    sys.exit(0 if result.wasSuccessful() else 1)


if __name__ == "__main__":
    main()
