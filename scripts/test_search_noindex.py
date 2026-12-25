"""Published pages stay out of search engines, and pinned files stay untouched."""
from pathlib import Path
import tempfile
import unittest

from appearance_sections import section_html
from generate_portal import _write_portal_html, inject_share_detail_edit_into_share_page_for_date
from portal_appearance import live_appearance
from search_noindex import META, PINNED, noindex_html, pages

ROOT = Path(__file__).resolve().parents[1]
PAGE = ('<!doctype html><html><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width"><title>表示</title></head>'
        '<body><p>値</p></body></html>')


class NoIndex(unittest.TestCase):
    def test_head_only_and_once(self):
        for rel in ("portal/index.html", "portal/survey/index.html", "share/301203/index.html"):
            page = noindex_html(rel, PAGE)
            self.assertEqual(page.replace(META, ""), PAGE)
            self.assertEqual(page.count(META), 1)
            self.assertEqual(noindex_html(rel, page), page)

    def test_later_head_steps_keep_the_tag(self):
        page = section_html("portal/survey/index.html", noindex_html("portal/survey/index.html", PAGE))
        self.assertEqual(page.count(META), 1)
        page = live_appearance(noindex_html("share/301203/index.html", PAGE), "../../portal/")
        self.assertEqual(page.count(META), 1)

    def test_pinned_files_are_untouched(self):
        for rel in ("portal/archive/index.html", "portal/archive/301203/view.html",
                    "portal/archive/301203/map.html", "portal/photo-ledger/index.html",
                    "portal/archive/301203/saved-forms/final-ledger-0/daily.html"):
            self.assertEqual(noindex_html(rel, PAGE), PAGE)

    def test_portal_writer(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = _write_portal_html(Path(tmp), "portal/survey/index.html", PAGE)
            self.assertEqual(path.read_text("utf8").count(META), 1)
            path = _write_portal_html(Path(tmp), "portal/index.html", PAGE)
            self.assertEqual(path.read_text("utf8").count(META), 1)

    def test_current_pages(self):
        for rel in pages(ROOT):
            html = (ROOT / rel).read_text("utf8")
            if not PINNED.fullmatch(rel):
                self.assertEqual(noindex_html(rel, html), html, rel)


if __name__ == "__main__":
    unittest.main()
