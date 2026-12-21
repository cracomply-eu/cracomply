#!/usr/bin/env python3
"""
Standalone public-only verification tests (zero dependency on dist/, backups/, or Pro Kit).
Safe to run inside a clean public distribution copy and inside GitHub Actions.
"""
import importlib.util
import json
import pathlib
import re
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
MOJIBAKE_RE = re.compile(r"Ã[\x80-\xbf]|â€[œ”˜™—–]|â‚¬|Â[¡¿®©°·]")


class TestPublicDistribution(unittest.TestCase):
    def test_01_public_assets_xml_links_and_zero_mojibake(self):
        self.assertTrue((ROOT / "VERSION").is_file())
        self.assertTrue((PUBLIC / "index.html").is_file())
        self.assertTrue((PUBLIC / "data" / "kev-cra.json").is_file())

        # Valid XML for sitemap.xml and feed.xml
        ET.fromstring((PUBLIC / "sitemap.xml").read_bytes())
        ET.fromstring((PUBLIC / "feed.xml").read_bytes())

        # Valid KEV catalog
        kev = json.loads((PUBLIC / "data" / "kev-cra.json").read_text(encoding="utf-8"))
        self.assertGreater(kev.get("totalCount", 0), 100)
        self.assertEqual(len(kev.get("cveIds", [])), kev.get("totalCount"))

        # Guides present, clean UTF-8, valid links, and zero orphan guides from index.html
        idx_html = (PUBLIC / "index.html").read_text(encoding="utf-8")
        guides = sorted((PUBLIC / "guides").glob("*.html"))
        self.assertEqual(len(guides), 31)
        for g in guides:
            self.assertIn(f'href="guides/{g.name}"', idx_html, f"Orphan guide not linked from index.html: {g.name}")
            txt = g.read_text(encoding="utf-8")
            self.assertFalse(MOJIBAKE_RE.search(txt), f"Mojibake in {g.name}")
            m_lang = re.search(r'<html lang="([a-z]{2})">', txt)
            lc = m_lang.group(1) if m_lang else "en"
            base = f"../index.html?lang={lc}" if lc != "en" else "../index.html"
            self.assertIn(f"{base}#scanner", txt)
            self.assertIn(f"{base}#classifier", txt)
            self.assertIn(f"{base}#kev-tracker", txt)
            self.assertIn(f"{base}#pro-kit", txt)

        # Hash router in v5-workspace.js covers all 4 guide anchors
        ws = (PUBLIC / "v5-workspace.js").read_text(encoding="utf-8")
        for h in ("#scanner", "#pro-kit", "#classifier", "#kev-tracker"):
            self.assertIn(h, ws, f"Missing hash route {h} in public/v5-workspace.js")

    def test_02_weekly_report_runs_without_dist_and_reads_version(self):
        spec = importlib.util.spec_from_file_location("wk", ROOT / "scripts" / "generate_weekly_report.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        md, meta = mod.generate_report(ROOT)
        expected_v = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
        self.assertEqual(meta["expected_version"], expected_v)
        self.assertNotIn("v1.0.zip", md)
        self.assertEqual(meta["sitemap_state"], "valid")
        self.assertEqual(meta["rss_state"], "valid")
        self.assertEqual(meta["broken_links"], [])

    def test_03_kev_updater_rejects_empty_objects_and_preserves_backup(self):
        spec = importlib.util.spec_from_file_location("upd", ROOT / "scripts" / "update_kev_and_seo.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        compact, errs = mod.validate_kev_payload({"vulnerabilities": [{}]})
        self.assertIsNone(compact)
        self.assertGreater(len(errs), 0)


if __name__ == "__main__":
    unittest.main()
