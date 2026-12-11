#!/usr/bin/env python3
"""
CRAComply CLI — Zero-dependency EU Cyber Resilience Act (Regulation (EU) 2024/2847)
SBOM Generator (CycloneDX 1.5) + OSV.dev & CISA KEV Vulnerability Auditor.

Usage:
    python cra_audit_cli.py --path . --out ./cra-evidence --fail-on-kev
"""
from __future__ import annotations

import argparse
import datetime
import json
import os
import re
import sys
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from typing import Any

OSV_BATCH_URL = "https://api.osv.dev/v1/querybatch"
CISA_KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
USER_AGENT = "CRAComply-CLI/1.0 (+https://cracomply.pages.dev)"


def parse_package_lock(path: Path) -> list[dict[str, str]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    deps: dict[tuple[str, str], dict[str, str]] = {}
    if "packages" in data and isinstance(data["packages"], dict):
        for pkg_path, meta in data["packages"].items():
            if not pkg_path or not isinstance(meta, dict):
                continue
            name = meta.get("name")
            if not name:
                parts = pkg_path.split("node_modules/")
                name = parts[-1] if parts else ""
            version = meta.get("version", "")
            if name and version:
                deps[(name, version)] = {"name": name, "version": version, "ecosystem": "npm"}
    elif "dependencies" in data and isinstance(data["dependencies"], dict):
        def walk(d: dict[str, Any]) -> None:
            for name, meta in d.items():
                if isinstance(meta, dict) and meta.get("version"):
                    deps[(name, meta["version"])] = {"name": name, "version": meta["version"], "ecosystem": "npm"}
                    if isinstance(meta.get("dependencies"), dict):
                        walk(meta["dependencies"])
        walk(data["dependencies"])
    return list(deps.values())


def parse_package_json(path: Path) -> list[dict[str, str]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    deps: list[dict[str, str]] = []
    for section in ("dependencies", "devDependencies"):
        for name, ver in (data.get(section) or {}).items():
            cleaned = re.sub(r"^[\^~>=<\s]+", "", str(ver)).split(" ")[0]
            if cleaned and re.match(r"^\d+\.\d+", cleaned):
                deps.append({"name": name, "version": cleaned, "ecosystem": "npm"})
    return deps


def parse_requirements_txt(path: Path) -> list[dict[str, str]]:
    deps: list[dict[str, str]] = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.split("#", 1)[0].strip()
        if not line or line.startswith("-"):
            continue
        m = re.match(r"^([A-Za-z0-9_.\-]+)(?:\[.*?\])?\s*(?:==|>=|~=)\s*([A-Za-z0-9_.\-+!]+)", line)
        if m:
            deps.append({"name": m.group(1), "version": m.group(2), "ecosystem": "PyPI"})
    return deps


def parse_go_mod(path: Path) -> list[dict[str, str]]:
    deps: list[dict[str, str]] = []
    in_block = False
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.split("//", 1)[0].strip()
        if line.startswith("require ("):
            in_block = True
            continue
        if in_block and line == ")":
            in_block = False
            continue
        if line.startswith("require "):
            line = line[len("require "):].strip()
        elif not in_block:
            continue
        parts = line.split()
        if len(parts) >= 2 and parts[1].startswith("v"):
            deps.append({"name": parts[0], "version": parts[1].lstrip("v"), "ecosystem": "Go"})
    return deps


def parse_cargo_lock(path: Path) -> list[dict[str, str]]:
    deps: list[dict[str, str]] = []
    text = path.read_text(encoding="utf-8")
    for block in text.split("[[package]]")[1:]:
        name_m = re.search(r'^\s*name\s*=\s*"([^"]+)"', block, re.M)
        ver_m = re.search(r'^\s*version\s*=\s*"([^"]+)"', block, re.M)
        if name_m and ver_m:
            deps.append({"name": name_m.group(1), "version": ver_m.group(1), "ecosystem": "crates.io"})
    return deps


def parse_composer_lock(path: Path) -> list[dict[str, str]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    deps: list[dict[str, str]] = []
    for key in ("packages", "packages-dev"):
        for pkg in data.get(key) or []:
            if pkg.get("name") and pkg.get("version"):
                deps.append({"name": pkg["name"], "version": str(pkg["version"]).lstrip("v"), "ecosystem": "Packagist"})
    return deps


def discover_dependencies(root: Path) -> list[dict[str, str]]:
    found: dict[tuple[str, str, str], dict[str, str]] = {}
    parsers = [
        ("package-lock.json", parse_package_lock),
        ("requirements.txt", parse_requirements_txt),
        ("go.mod", parse_go_mod),
        ("Cargo.lock", parse_cargo_lock),
        ("composer.lock", parse_composer_lock),
    ]
    matched_any_lock = False
    for filename, fn in parsers:
        p = root / filename
        if p.is_file():
            matched_any_lock = True
            for d in fn(p):
                found[(d["ecosystem"], d["name"], d["version"])] = d
    if not matched_any_lock and (root / "package.json").is_file():
        for d in parse_package_json(root / "package.json"):
            found[(d["ecosystem"], d["name"], d["version"])] = d
    return sorted(found.values(), key=lambda x: (x["ecosystem"], x["name"], x["version"]))


def build_purl(dep: dict[str, str]) -> str:
    eco_map = {
        "npm": "npm",
        "PyPI": "pypi",
        "Go": "golang",
        "crates.io": "cargo",
        "Packagist": "composer",
    }
    eco = eco_map.get(dep["ecosystem"], dep["ecosystem"].lower())
    return f"pkg:{eco}/{dep['name']}@{dep['version']}"


def generate_cyclonedx_1_5(product_name: str, deps: list[dict[str, str]]) -> dict[str, Any]:
    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    components = [
        {
            "type": "library",
            "name": d["name"],
            "version": d["version"],
            "purl": build_purl(d),
        }
        for d in deps
    ]
    return {
        "bomFormat": "CycloneDX",
        "specVersion": "1.5",
        "serialNumber": f"urn:uuid:{uuid.uuid4()}",
        "version": 1,
        "metadata": {
            "timestamp": now_iso,
            "tools": [{"vendor": "CRAComply", "name": "cra_audit_cli", "version": "1.0.0"}],
            "component": {"type": "application", "name": product_name},
        },
        "components": components,
    }


def query_osv_batch(deps: list[dict[str, str]], timeout: int = 20) -> list[list[dict[str, Any]]]:
    if not deps:
        return []
    results: list[list[dict[str, Any]]] = []
    chunk_size = 100
    for i in range(0, len(deps), chunk_size):
        chunk = deps[i : i + chunk_size]
        payload = {
            "queries": [
                {"package": {"name": d["name"], "ecosystem": d["ecosystem"]}, "version": d["version"]}
                for d in chunk
            ]
        }
        req = urllib.request.Request(
            OSV_BATCH_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "User-Agent": USER_AGENT},
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        for item in body.get("results", []):
            results.append(item.get("vulns", []))
    return results


def fetch_cisa_kev_set(timeout: int = 20) -> set[str]:
    try:
        req = urllib.request.Request(CISA_KEV_URL, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return {v["cveID"] for v in data.get("vulnerabilities", []) if v.get("cveID")}
    except Exception:
        return set()


def render_markdown_report(
    product_name: str,
    deps: list[dict[str, str]],
    findings: list[dict[str, Any]],
    kev_hits: list[dict[str, Any]],
) -> str:
    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    lines = [
        f"# EU CRA Automated Compliance & Vulnerability Evidence Report",
        "",
        f"- **Product:** `{product_name}`",
        f"- **Generated:** `{now_iso}`",
        f"- **Regulation:** EU Cyber Resilience Act — Regulation (EU) 2024/2847",
        f"- **Components inventoried (SBOM CycloneDX 1.5):** `{len(deps)}`",
        f"- **Vulnerabilities found (OSV.dev):** `{len(findings)}`",
        f"- **Actively Exploited (CISA KEV / Art. 14 24h ENISA Trigger):** `{len(kev_hits)}`",
        "",
    ]
    if kev_hits:
        lines += [
            "## CRITICAL: CRA Article 14 (24-Hour ENISA Early Warning Trigger)",
            "",
            "The following dependencies match actively exploited vulnerabilities (CISA KEV). Under **CRA Article 14**, if these affect your product in the EU market, you must notify ENISA/CSIRT within **24 hours** of awareness:",
            "",
            "| Package | Ecosystem | Version | Advisory / CVE |",
            "| :--- | :--- | :--- | :--- |",
        ]
        for h in kev_hits:
            lines.append(f"| `{h['package']}` | {h['ecosystem']} | `{h['version']}` | `{h['id']}` |")
        lines.append("")
    if findings:
        lines += [
            "## All Detected Vulnerabilities (OSV.dev)",
            "",
            "| Package | Ecosystem | Version | Advisory ID | KEV Match |",
            "| :--- | :--- | :--- | :--- | :---: |",
        ]
        for f in findings[:200]:
            flag = "YES (24h Art.14)" if f["is_kev"] else "No"
            lines.append(f"| `{f['package']}` | {f['ecosystem']} | `{f['version']}` | `{f['id']}` | {flag} |")
    else:
        lines.append("No known vulnerabilities detected in scanned lockfiles at this timestamp.")
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="EU CRA SBOM & Vulnerability Auditor")
    parser.add_argument("--path", default=".", help="Project root directory")
    parser.add_argument("--product", default="", help="Product name for SBOM metadata")
    parser.add_argument("--out", default="./cra-evidence", help="Output directory")
    parser.add_argument("--offline", action="store_true", help="Skip network API queries (SBOM only)")
    parser.add_argument("--fail-on-kev", action="store_true", help="Exit 2 if any CISA KEV vulnerability is found")
    args = parser.parse_args(argv)

    root = Path(args.path).resolve()
    product_name = args.product or root.name
    out_dir = Path(args.out).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    deps = discover_dependencies(root)
    sbom = generate_cyclonedx_1_5(product_name, deps)
    (out_dir / "sbom-cyclonedx-1.5.json").write_text(json.dumps(sbom, indent=2), encoding="utf-8")

    findings: list[dict[str, Any]] = []
    kev_hits: list[dict[str, Any]] = []

    if not args.offline and deps:
        kev_set = fetch_cisa_kev_set()
        batch = query_osv_batch(deps)
        for dep, vulns in zip(deps, batch):
            for v in vulns:
                vid = v.get("id", "UNKNOWN")
                aliases = v.get("aliases", [])
                all_ids = [vid, *aliases]
                is_kev = any(x in kev_set for x in all_ids)
                entry = {
                    "package": dep["name"],
                    "version": dep["version"],
                    "ecosystem": dep["ecosystem"],
                    "id": vid,
                    "aliases": aliases,
                    "is_kev": is_kev,
                }
                findings.append(entry)
                if is_kev:
                    kev_hits.append(entry)

    report_md = render_markdown_report(product_name, deps, findings, kev_hits)
    (out_dir / "cra-evidence-report.md").write_text(report_md, encoding="utf-8")
    (out_dir / "cra-evidence-summary.json").write_text(
        json.dumps(
            {
                "product": product_name,
                "components_count": len(deps),
                "vulnerabilities_count": len(findings),
                "kev_art14_count": len(kev_hits),
                "findings": findings,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    print(f"[CRAComply] Components: {len(deps)} | Vulns: {len(findings)} | KEV (Art.14): {len(kev_hits)}")
    print(f"[CRAComply] Evidence written to: {out_dir}")
    if args.fail_on_kev and kev_hits:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
