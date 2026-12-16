"""Secondary views must retain TOP's appearance when published again."""
from pathlib import Path
import hashlib
import json
import posixpath
import re
import tempfile
import unittest

from appearance_sections import TAG, section_html, section_name
from generate_portal import _write_portal_html


ROOT = Path(__file__).resolve().parents[1]
SHELL = ('<!doctype html><html lang="ja"><meta charset="utf-8">'
         '<meta name="viewport" content="width=device-width"><title>表示</title>'
         '<link rel="stylesheet" href="base.css">'
         '<body><script type="application/json">{"name":"値"}</script></body></html>')


class SectionAppearanceTest(unittest.TestCase):
    def check_page(self, rel, source):
        page = section_html(rel, source)
        self.assertEqual(section_html(rel, page), page, rel)
        self.assertEqual(TAG.sub("", page), TAG.sub("", source), rel)
        head = re.split(r"</head>|<body\b|<main\b", page, maxsplit=1, flags=re.I)[0]
        reader, sheet = TAG.findall(head)
        self.assertIn('data-section-look="' + section_name(rel) + '"', reader)
        self.assertTrue(head.endswith(sheet))
        for tag, asset in ((reader, 'first-paint.js'), (sheet, 'sections.css')):
            link = re.search(r'(?:src|href)="([^"?]+)', tag)[1]
            actual = posixpath.normpath(posixpath.join(posixpath.dirname(rel), link))
            self.assertEqual(actual, 'portal/assets/appearance/' + asset, rel)
            self.assertTrue((ROOT / actual).is_file())
        return page

    def test_document_shapes_and_depths(self):
        for rel in ("portal/calendar/index.html", "portal/cases/case-0123/index.html",
                    "portal/negotiation/gojo/index.html", "portal/archive/index.html",
                    "portal/archive/301203/view.html", "portal/archive/completed/301203/view.html",
                    "portal/archive/reconstructed/301203/index.html", "portal/sandbox/tool.html"):
            with self.subTest(rel=rel):
                page = self.check_page(rel, SHELL)
                self.assertLess(page.index("first-paint.js"), page.index("base.css"))
                self.check_page(rel, SHELL.replace("<body>", "<main>").replace("</body>", "</main>"))

    def test_records_and_other_pages_are_untouched(self):
        for rel in ("portal/index.html", "share/301203/index.html", "portal/archive/301203/map.html",
                    "portal/archive/301203/saved-forms/daily.html", "portal/preview/index.html",
                    "portal/shared-ledger/input.html", "portal/tests/index.html"):
            self.assertEqual(section_html(rel, SHELL), SHELL)
        csp = '<meta http-equiv="Content-Security-Policy" content="default-src none">' + SHELL
        self.assertEqual(section_html('portal/archive/301203/index.html', csp), csp)

    def test_generator_reapplies_once(self):
        with tempfile.TemporaryDirectory() as tmp:
            for rel in ("portal/survey/index.html", "portal/negotiation/yoshino/index.html",
                        "portal/entrustment/index.html", "portal/cases/detail/index.html",
                        "portal/archive/index.html"):
                path = _write_portal_html(Path(tmp), rel, SHELL)
                page = path.read_text("utf8")
                self.assertEqual(self.check_page(rel, page), page)
                _write_portal_html(Path(tmp), rel, page)
                self.assertEqual(path.read_text("utf8"), page)

    def test_archive_source_contract(self):
        contract = ROOT / "portal/archive/archive-v2-r1/contract.json"
        sources = json.loads(contract.read_bytes())["sha256_lf"]
        self.assertIn("scripts/archive_snapshot_builder.py", sources)
        for rel, expected in sources.items():
            source = (ROOT / rel).read_bytes().replace(b"\r\n", b"\n")
            self.assertEqual(hashlib.sha256(source).hexdigest(), expected, rel)

    def test_current_display_routes(self):
        for path in (ROOT / "portal").rglob("*.html"):
            rel = path.relative_to(ROOT).as_posix()
            if not section_name(rel):
                continue
            html = path.read_text("utf8")
            if 'content-security-policy' in html.partition('<body')[0].lower():
                self.assertNotIn("data-section-look", html)
                continue
            self.assertEqual(self.check_page(rel, html), html, rel)


if __name__ == "__main__":
    unittest.main()
