#!/usr/bin/env python3
"""
Generates reports/weekly-status.md summarizing real local operational health.
- Reads expected version from VERSION (single source of truth; zero hardcoded v1.0).
- Never declares commercial Pro Kit defective when dist/ is absent in a public repo.
- Validates KEV catalog freshness, sync status, SEO guides, XML well-formedness of
  sitemap.xml and feed.xml, and internal guide links.
- Never fabricates visitor, sales, or conversion metrics.
"""
from __future__ import annotations

import datetime
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
VERSION_FILE = ROOT / "VERSION"
PUBLIC_DIR = ROOT / "public"
KEV_PATH = PUBLIC_DIR / "data" / "kev-cra.json"
SYNC_STATUS_PATH = ROOT / "reports" / "ops" / "kev-sync-status.json"
GUIDES_DIR = PUBLIC_DIR / "guides"
SITEMAP_PATH = PUBLIC_DIR / "sitemap.xml"
FEED_PATH = PUBLIC_DIR / "feed.xml"
REPORTS_DIR = ROOT / "reports"
DIST_DIR = ROOT / "dist"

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


def _check_internal_guide_links(public_dir: Path) -> list[str]:
    broken: list[str] = []
    guides_dir = public_dir / "guides"
    if not guides_dir.is_dir():
        return ["public/guides directory missing"]
    valid_hashes = {"#scanner", "#classifier", "#kev-tracker", "#pro-kit", "#overview", "#workspace", "#pricing"}
    for g in sorted(guides_dir.glob("*.html")):
        txt = g.read_text(encoding="utf-8", errors="replace")
        if MOJIBAKE_RE.search(txt):
            broken.append(f"{g.name}: mojibake detected")
        for m in re.finditer(r'href="\.\./([^"]+)"', txt):
            rel = m.group(1)
            path_with_q, _, hash_part = rel.partition("#")
            path_part, _, query_part = path_with_q.partition("?")
            target = public_dir / path_part
            if not target.is_file():
                broken.append(f"{g.name}: missing target ../{path_part}")
            if query_part and not re.match(r"^lang=(en|es|de|fr|it|nl)$", query_part):
                broken.append(f"{g.name}: unexpected query ?{query_part}")
            if hash_part and f"#{hash_part}" not in valid_hashes:
                broken.append(f"{g.name}: unknown hash #{hash_part}")
    return broken


def generate_report(root: Path = ROOT, now: datetime.datetime | None = None) -> tuple[str, dict[str, Any]]:
    now_dt = now or datetime.datetime.now(datetime.timezone.utc)
    now_str = now_dt.strftime("%Y-%m-%d %H:%M UTC")
    pub = root / "public"
    kev_path = pub / "data" / "kev-cra.json"
    sync_path = root / "reports" / "ops" / "kev-sync-status.json"
    guides_dir = pub / "guides"
    dist_dir = root / "dist"

    expected_ver = read_expected_version(root)
    local_zip = dist_dir / f"CRAComply-Pro-Kit-v{expected_ver}.zip"
    if dist_dir.is_dir():
        if local_zip.is_file():
            local_commercial_status = f"Present locally (`{local_zip.name}`, {local_zip.stat().st_size} bytes)"
        else:
            local_commercial_status = f"Not built locally for expected v{expected_ver}"
    else:
        local_commercial_status = "Not applicable in public-only environment (dist/ intentionally excluded)"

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
    last_attempt_iso = sync_status.get("lastAttemptAtUtc") or last_success_iso
    cat_date_iso = kev.get("dateReleased") or "unknown"
    ref_dt = _parse_iso(kev.get("dateReleased")) or _parse_iso(kev.get("updatedAtUtc"))
    if ref_dt is not None:
        age_h = max(0.0, (now_dt - ref_dt).total_seconds() / 3600.0)
        age_str = f"{age_h:.1f} h ({age_h / 24.0:.1f} days)"
        staleness = "fresh" if age_h <= 48 else ("stale_warning" if age_h <= 168 else "stale_critical")
    else:
        age_h = None
        age_str = "unknown"
        staleness = "unknown"

    guides_count = len(list(guides_dir.glob("*.html"))) if guides_dir.is_dir() else 0
    sitemap_state = _check_xml(pub / "sitemap.xml", "urlset")
    rss_state = _check_xml(pub / "feed.xml", "rss")
    broken_links = _check_internal_guide_links(pub)

    recent_errors: list[str] = []
    if kev_load_err:
        recent_errors.append(f"KEV load error: {kev_load_err}")
    if sync_status.get("error"):
        recent_errors.append(f"Last KEV sync error ({sync_status.get('status')}): {sync_status.get('error')}")
    if staleness == "stale_critical":
        recent_errors.append(f"KEV catalog critically stale ({age_str})")
    if sitemap_state != "valid":
        recent_errors.append(f"Sitemap error: {sitemap_state}")
    if rss_state != "valid":
        recent_errors.append(f"RSS error: {rss_state}")
    if broken_links:
        recent_errors.extend(broken_links[:10])

    md = f"""# CRAComply — Weekly Automated Health Report

- **Generated (UTC):** `{now_str}`
- **Expected Product Version (from `VERSION`):** `v{expected_ver}`
- **Local Commercial Pro Kit Status:** {local_commercial_status}
- **Published Production Version:** `unknown (offline check; requires live HTTP verification)`
- **CISA KEV Catalog Version:** `{kev.get('catalogVersion', 'unknown')}`
- **KEV Catalog Release Date:** `{cat_date_iso}`
- **Last Successful KEV Sync (UTC):** `{last_success_iso}`
- **Last KEV Sync Attempt (UTC):** `{last_attempt_iso}`
- **Real Catalog Age:** `{age_str}` (`{staleness}`)
- **Valid Tracked CVEs (Art. 14 Watchlist):** `{valid_cves}`
- **SEO Guide Pages Present:** `{guides_count}`
- **Sitemap (`sitemap.xml`) Status:** `{sitemap_state}`
- **RSS (`feed.xml`) Status:** `{rss_state}`
- **Broken Internal Links / Encoding Issues:** `{len(broken_links)}`
- **Recent Operational Errors:** `{len(recent_errors)}`

## Detected Issues
{chr(10).join('- ' + e for e in recent_errors) if recent_errors else '- None detected in local health checks.'}

## Automations Status
- **Prepared / Pending Remote Activation:** `daily-update.yml`, `weekly-report.yml`, Cloudflare Pages Git deployment, Polar.sh digital file update for `v{expected_ver}`.
- **External Checks Requiring Live Services (Not Executed Offline):** Cloudflare Web Analytics traffic review, Google Search Console indexing check, live Polar.sh checkout HTTP status & payout review.
"""
    meta = {
        "expected_version": expected_ver,
        "local_commercial_status": local_commercial_status,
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
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    md, meta = generate_report(ROOT)
    (REPORTS_DIR / "weekly-status.md").write_text(md, encoding="utf-8", newline="\n")
    print(f"[CRAComply] Generated reports/weekly-status.md (expected=v{meta['expected_version']}, errors={len(meta['recent_errors'])})")
    return 1 if meta["recent_errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
