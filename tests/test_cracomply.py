import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import cra_audit_cli


class TestCRAComply(unittest.TestCase):
    def test_parsers_all_ecosystems_and_cyclonedx(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            (p / "package-lock.json").write_text(
                json.dumps(
                    {
                        "lockfileVersion": 3,
                        "packages": {
                            "": {"name": "demo", "version": "1.0.0"},
                            "node_modules/lodash": {"version": "4.17.15"},
                        },
                    }
                ),
                encoding="utf-8",
            )
            (p / "requirements.txt").write_text("requests==2.31.0\n# comment\nflask>=2.3.0\n", encoding="utf-8")
            (p / "poetry.lock").write_text('[[package]]\nname = "httpx"\nversion = "0.27.0"\n', encoding="utf-8")
            (p / "go.mod").write_text("module example.com/app\nrequire (\n\tgithub.com/gin-gonic/gin v1.9.1\n)\n", encoding="utf-8")
            (p / "Cargo.lock").write_text('[[package]]\nname = "serde"\nversion = "1.0.197"\n', encoding="utf-8")
            (p / "composer.lock").write_text(
                json.dumps({"packages": [{"name": "monolog/monolog", "version": "v3.5.0"}]}),
                encoding="utf-8",
            )
            (p / "pom.xml").write_text(
                "<project><dependencies><dependency><groupId>org.apache.logging.log4j</groupId><artifactId>log4j-core</artifactId><version>2.14.1</version></dependency></dependencies></project>",
                encoding="utf-8",
            )
            (p / "Gemfile.lock").write_text("GEM\n  specs:\n    rails (7.1.3)\n", encoding="utf-8")

            deps, scanned = cra_audit_cli.discover_dependencies(p)
            ecos = {d["ecosystem"] for d in deps}
            self.assertEqual(ecos, {"npm", "PyPI", "Go", "crates.io", "Packagist", "Maven", "RubyGems"})
            self.assertEqual(len(deps), 9)
            self.assertEqual(len(scanned), 8)
            self.assertTrue(all(len(s["sha256"]) == 64 for s in scanned))

            sbom = cra_audit_cli.generate_cyclonedx_1_5("demo-product", deps)
            self.assertEqual(sbom["bomFormat"], "CycloneDX")
            self.assertEqual(sbom["specVersion"], "1.5")
            self.assertEqual(len(sbom["components"]), 9)
            self.assertTrue(all(c["purl"].startswith("pkg:") for c in sbom["components"]))

    def test_cli_offline_execution_and_openvex(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            (p / "requirements.txt").write_text("urllib3==1.26.5\n", encoding="utf-8")
            out = p / "out"
            rc = cra_audit_cli.main(["--path", str(p), "--out", str(out), "--offline"])
            self.assertEqual(rc, 0)
            self.assertTrue((out / "sbom-cyclonedx-1.5.json").is_file())
            self.assertTrue((out / "product.openvex.json").is_file())
            self.assertTrue((out / "cra-evidence-report.md").is_file())
            self.assertTrue((out / "cra-evidence-summary.json").is_file())

    def test_kev_dataset_and_seo_artifacts_exist(self):
        kev_file = ROOT / "public" / "data" / "kev-cra.json"
        self.assertTrue(kev_file.is_file(), "kev-cra.json must exist")
        kev = json.loads(kev_file.read_text(encoding="utf-8"))
        self.assertGreater(kev.get("totalCount", 0), 1000)
        self.assertTrue((ROOT / "public" / "sitemap.xml").is_file())
        self.assertTrue((ROOT / "public" / "robots.txt").is_file())
        self.assertTrue((ROOT / "public" / "feed.xml").is_file())
        guides = list((ROOT / "public" / "guides").glob("*.html"))
        self.assertGreaterEqual(len(guides), 7)

    def test_pro_kit_zip_if_local(self):
        zip_path = ROOT / "dist" / "CRAComply-Pro-Kit-v2.0.zip"
        if not zip_path.is_file():
            self.skipTest("Paid Pro Kit ZIP is intentionally excluded from public repo")
        with zipfile.ZipFile(zip_path, "r") as zf:
            names = zf.namelist()
        self.assertTrue(any(n.endswith("CRA-Document-Generator-Offline.html") for n in names))
        self.assertTrue(any(n.endswith("cra_audit_cli.py") for n in names))
        self.assertTrue(any(n.endswith("cra-compliance-ci.yml") for n in names))
        self.assertTrue(any(n.endswith("04-Annex-I-Risk-Assessment-Matrix.csv") for n in names))


if __name__ == "__main__":
    unittest.main()
