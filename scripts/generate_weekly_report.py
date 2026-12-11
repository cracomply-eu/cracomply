#!/usr/bin/env python3
"""Generates reports/weekly-status.md summarizing system health and dataset metrics."""
from __future__ import annotations

import datetime
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEV_PATH = ROOT / "public" / "data" / "kev-cra.json"
GUIDES_DIR = ROOT / "public" / "guides"
REPORTS_DIR = ROOT / "reports"


def main() -> int:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    kev = json.loads(KEV_PATH.read_text(encoding="utf-8")) if KEV_PATH.is_file() else {}
    guides_count = len(list(GUIDES_DIR.glob("*.html"))) if GUIDES_DIR.is_dir() else 0
    zip_path = ROOT / "dist" / "CRAComply-Pro-Kit-v1.0.zip"

    md = f"""# CRAComply — Weekly Automated Health Report

- **Generated:** `{now}`
- **CISA KEV Catalog Version:** `{kev.get('catalogVersion', 'N/A')}`
- **Tracked Actively Exploited CVEs (Art. 14 Watchlist):** `{kev.get('totalCount', 0)}`
- **Last KEV Sync (UTC):** `{kev.get('updatedAtUtc', 'N/A')}`
- **Programmatic SEO Guide Pages Published:** `{guides_count}`
- **Pro Kit Package Status:** `{'OK (' + str(zip_path.stat().st_size) + ' bytes)' if zip_path.is_file() else 'Not built in repo (generated on demand)'}`
- **Recurring Monthly Infrastructure Cost:** `0.00 EUR`

## Next Manual KPI Check (15 min/month)
1. Check **Cloudflare Web Analytics** for monthly unique visitors & top landing pages.
2. Check **Google Search Console** for impressions/clicks on `/guides/*` pages.
3. Check **Polar.sh** dashboard for sales, conversion rate (`Sales / Visitors`), and trigger manual SEPA payout once balance >= €13.
"""
    (REPORTS_DIR / "weekly-status.md").write_text(md, encoding="utf-8")
    print("[CRAComply] Generated reports/weekly-status.md")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
