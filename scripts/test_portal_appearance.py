"""Synthetic first-paint guards. No network, no writes to a live site."""
from pathlib import Path
import unittest

from generate_portal import build_html
from portal_appearance import LOOK_VERSION, SHORTCUTS_VERSION, VIEW_VERSION, appearance_head, live_appearance, top_appearance

ROOT = Path(__file__).resolve().parents[1]


class FirstPaint(unittest.TestCase):
    def check_head(self, html, prefix):
        head, _, body = html.partition("</head>")
        reader = f'{prefix}assets/appearance/first-paint.js?v={LOOK_VERSION}'
        sheet = f'{prefix}assets/appearance/portal.css?v={LOOK_VERSION}'
        self.assertEqual(head.count(reader), 1)
        self.assertEqual(head.count(sheet), 1)
        self.assertLess(head.index(reader), head.index('rel="stylesheet"'))
        self.assertIn(f'<script data-portal-look src="{reader}"></script>', head)
        self.assertTrue(head.endswith(f'<link data-portal-look rel="stylesheet" href="{sheet}">'))
        self.assertNotIn("data-portal-look", body)
        self.assertEqual(appearance_head(html, prefix), html)

    def test_top(self):
        html = build_html([('301102', '試験')], calendar_api_key='')
        for page in (html, (ROOT / "portal/index.html").read_text("utf8")):
            self.check_head(page, './')
            self.assertEqual(top_appearance(page), page)
            self.assertIn(f'field-shortcuts.js?v={SHORTCUTS_VERSION}', page)

    def test_daily_reapply_preserves_data(self):
        for prefix in ("../../portal/", "../../../portal/"):
            old = ('<html><head><meta charset="utf-8"><link rel="stylesheet" href="a.css">'
                   '</head><body><script type="application/json">{"name":"例"}</script>'
                   f'<script type="module" src="{prefix}shared-ledger/views.mjs?v=old"></script>'
                   '</body></html>')
            new = live_appearance(old, prefix)
            self.check_head(new, prefix)
            self.assertEqual(new, live_appearance(new, prefix))
            self.assertEqual(new.split('</head>')[1],
                             old.split('</head>')[1].replace('?v=old', '?v=' + VIEW_VERSION))

    def test_input_offline(self):
        path = ROOT / "portal/shared-ledger"
        self.check_head((path / "input.html").read_text("utf8"), '../')
        for name in ("first-paint.js", "portal.css", "portal.mjs"):
            self.assertTrue((ROOT / "portal/assets/appearance" / name).is_file())
            self.assertIn(f'../assets/appearance/{name}?v={LOOK_VERSION}',
                          (path / "sw.js").read_text("utf8"))


if __name__ == "__main__":
    unittest.main()
