#!/usr/bin/env python3
"""
Weekly check of the published files: age of the KEV data, sitemap, RSS feed and internal links.

On GitHub Actions the report is shown on the page of the run; elsewhere it is written to
reports/weekly-status.md. Exits with 1 when something needs attention.
"""
from __future__ import annotations

import datetime
import json
import os
import posixpath
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
REPORTS_DIR = ROOT / "reports"

CVE_RE = re.compile(r"^CVE-\d{4}-\d{4,}$")
MOJIBAKE_RE = re.compile(r"Ã[\x80-\xbf]|â€[œ”˜™—–]|â‚¬|Â[¡¿®©°·]")


def read_expected_version(root: Path = ROOT) -> str:
    vf = root / "VERSION"
    if vf.is_file():
        v = vf.read_text(encoding="utf-8").strip()
        if v:
            return v
    return "unknown"


def _parse_iso(ts: Any) -> datetime.datetime | None:
    if not isinstance(ts, str) or not ts.strip():
        return None
    s = ts.strip().replace("Z", "+00:00")
    try:
        dt = datetime.datetime.fromisoformat(s)
        return dt.astimezone(datetime.timezone.utc) if dt.tzinfo else dt.replace(tzinfo=datetime.timezone.utc)
    except ValueError:
        return None


def _check_xml(path: Path, expected_root_suffix: str) -> str:
    if not path.is_file():
        return "missing"
    try:
        tree = ET.fromstring(path.read_bytes())
        if not tree.tag.endswith(expected_root_suffix):
            return f"invalid_root ({tree.tag})"
        return "valid"
    except ET.ParseError as exc:
        return f"invalid_xml ({exc})"


APP_ROUTES = {"scanner", "classifier", "kev-tracker", "pro-kit", "overview", "workspace", "pricing"}


def _page_file(public_dir: Path, path: str) -> Path | None:
    """File that Cloudflare Pages serves for a clean address, or None."""
    rel = path.lstrip("/")
    candidates = [rel + "index.html"] if rel == "" or rel.endswith("/") else [rel, rel + ".html"]
    return next((public_dir / c for c in candidates if (public_dir / c).is_file()), None)


def _check_internal_links(public_dir: Path) -> list[str]:
    broken: list[str] = []
    pages = {p: re.sub(r"<script\b.*?</script>", "", p.read_text(encoding="utf-8", errors="replace"), flags=re.S) for p in sorted(public_dir.rglob("*.html"))}
    ids = {p: set(re.findall(r'\bid="([^"]+)"', txt)) for p, txt in pages.items()}
    home = public_dir / "index.html"
    homes = {home} | {public_dir / lc / "index.html" for lc in ("es", "de", "fr", "it", "nl")}
    for page, txt in pages.items():
        name = page.relative_to(public_dir).as_posix()
        if MOJIBAKE_RE.search(txt):
            broken.append(f"{name}: badly encoded text")
        for href in re.findall(r'(?<![-\w])href="([^"]+)"', txt):
            if re.match(r"[a-z][a-z0-9+.-]*:|//", href, re.I):
                continue
            address, _, fragment = href.partition("#")
            path, _, query = address.partition("?")
            target = _page_file(public_dir, posixpath.normpath(posixpath.join("/" + posixpath.dirname(name), path)) + ("/" if path.endswith("/") and path != "/" else "")) if path else page
            if target is None:
                broken.append(f"{name}: no page at {href}")
            elif target == home and query and not re.fullmatch(r"lang=(en|es|de|fr|it|nl)", query):
                broken.append(f"{name}: unknown option in {href}")
            elif fragment and target.suffix == ".html" and fragment not in ids[target] and not (target in homes and fragment in APP_ROUTES):
                broken.append(f"{name}: no section at {href}")
    return broken


def generate_report(root: Path = ROOT, now: datetime.datetime | None = None) -> tuple[str, dict[str, Any]]:
    now_dt = now or datetime.datetime.now(datetime.timezone.utc)
    now_str = now_dt.strftime("%Y-%m-%d %H:%M UTC")
    pub = root / "public"
    kev_path = pub / "data" / "kev-cra.json"
    sync_path = root / "reports" / "ops" / "kev-sync-status.json"
    guides_dir = pub / "guides"

    expected_ver = read_expected_version(root)
    kev = {}
    kev_load_err = None
    if kev_path.is_file():
        try:
            kev = json.loads(kev_path.read_text(encoding="utf-8"))
        except Exception as exc:
            kev_load_err = str(exc)
    else:
        kev_load_err = "public/data/kev-cra.json missing"

    sync_status = {}
    if sync_path.is_file():
        try:
            sync_status = json.loads(sync_path.read_text(encoding="utf-8"))
        except Exception:
            sync_status = {}

    cve_ids = kev.get("cveIds") if isinstance(kev.get("cveIds"), list) else []
    valid_cves = sum(1 for c in cve_ids if isinstance(c, str) and CVE_RE.match(c))

    last_success_iso = sync_status.get("lastSuccessfulSyncUtc") or kev.get("updatedAtUtc") or "unknown"
    cat_date_iso = kev.get("dateReleased") or "unknown"
    try:
        checked = json.loads((pub / "data" / "kev-check.json").read_text(encoding="utf-8")).get("checkedAtUtc")
    except (OSError, ValueError, AttributeError):
        checked = None
    # CISA can go days without a new release, so what counts is when it was last checked
    ref_dt = _parse_iso(checked) or _parse_iso(kev.get("dateReleased")) or _parse_iso(kev.get("updatedAtUtc"))
    if ref_dt is not None:
        age_h = max(0.0, (now_dt - ref_dt).total_seconds() / 3600.0)
        age_str = f"{age_h:.1f} h ({age_h / 24.0:.1f} days)"
        staleness = "fresh" if age_h <= 48 else ("stale_warning" if age_h <= 168 else "stale_critical")
    else:
        age_h = None
        age_str = "unknown"
        staleness = "unknown"

    guides_count = sum(1 for g in guides_dir.glob("*.html") if g.name != "index.html")
    sitemap_state = _check_xml(pub / "sitemap.xml", "urlset")
    rss_state = _check_xml(pub / "feed.xml", "rss")
    broken_links = _check_internal_links(pub)

    recent_errors: list[str] = []
    if kev_load_err:
        recent_errors.append(f"KEV load error: {kev_load_err}")
    if sync_status.get("error"):
        recent_errors.append(f"Last KEV sync error ({sync_status.get('status')}): {sync_status.get('error')}")
    if staleness == "stale_critical":
        recent_errors.append(f"The KEV catalogue has not been checked for {age_str}")
    if sitemap_state != "valid":
        recent_errors.append(f"Sitemap error: {sitemap_state}")
    if rss_state != "valid":
        recent_errors.append(f"RSS error: {rss_state}")
    if broken_links:
        recent_errors.extend(broken_links[:10])

    problems = "\n".join("- " + e for e in recent_errors) or "None."
    md = f"""# CRAComply weekly check

Generated {now_str} for `v{expected_ver}`.

| Check | Result |
|---|---|
| KEV catalogue version | {kev.get('catalogVersion', 'unknown')} (released {cat_date_iso}) |
| Last successful download | {last_success_iso} |
| Time since the last check | {age_str} |
| CVEs in the catalogue | {valid_cves} |
| Guides | {guides_count} |
| sitemap.xml | {sitemap_state} |
| feed.xml | {rss_state} |
| Broken links | {len(broken_links)} |

## Problems found

{problems}

This check reads the files in the repository. It does not visit the live site.
"""
    meta = {
        "expected_version": expected_ver,
        "valid_cves": valid_cves,
        "guides_count": guides_count,
        "sitemap_state": sitemap_state,
        "rss_state": rss_state,
        "broken_links": broken_links,
        "recent_errors": recent_errors,
        "staleness": staleness,
        "age_hours": round(age_h, 2) if age_h is not None else None,
    }
    return md, meta


def main() -> int:
    md, meta = generate_report(ROOT)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8", newline="\n") as fh:
            fh.write(md)
    else:
        REPORTS_DIR.mkdir(parents=True, exist_ok=True)
        (REPORTS_DIR / "weekly-status.md").write_text(md, encoding="utf-8", newline="\n")
    for problem in meta["recent_errors"]:
        print(f"Problem: {problem}")
    print(f"Weekly check done: {len(meta['recent_errors'])} problem(s)")
    return 1 if meta["recent_errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
