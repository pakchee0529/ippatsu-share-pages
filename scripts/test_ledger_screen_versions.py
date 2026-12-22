"""Offline regression for the independently released input guard and daily views."""
import json
from pathlib import Path
import re
from shutil import copyfile
from tempfile import TemporaryDirectory
import unittest

import apply_saved_ledger_views as views

ROOT = Path(__file__).resolve().parents[1]
SHELL = Path('portal/shared-ledger')


class ScreenVersions(unittest.TestCase):
    def test_generate_three_views_and_keep_quantity_states(self):
        with TemporaryDirectory() as folder:
            out = Path(folder)
            day = out / 'share' / '301102'
            day.mkdir(parents=True)
            cells = ''.join(
                f'<td data-quantity-field="{field}" data-quantity-state="{state}">{value}</td>'
                for field, state, value in zip(views.FIELDS, ['unknown'] + ['confirmed'] * 14,
                                               ['未確認', '0'] + ['2'] * 13)
            )
            raw = ('<html><head></head><body><main><article class="card">'
                   '<h2 class="card-title">架空地区</h2><p class="item-mgmt">12345678</p>'
                   '<a href="#map">地図</a><table><tr>' + cells +
                   '</tr></table></article></main></body></html>')
            page = views.transform(out, '301102', raw, asset_root=ROOT)
            self.assertIn(cells, page)
            self.assertIn('<a href="#map">地図</a>', page)
            self.assertIn('instructions/?management_no=12345678', page)
            self.assertIn('input.html?date=301102&amp;management_no=12345678', page)
            self.assertIn('href="daily/"', page)
            config = json.loads(re.search(r'id="shared-ledger-config"[^>]*>(.*?)</script>', page)[1])
            base = config['cases'][0]['base']
            self.assertEqual(list(base.values()), [None, 0] + [2] * 13)
            repeat = views.transform(out, '301102', page, asset_root=ROOT)
            for generated in (page, repeat, *(f.read_text('utf8') for f in
                               (day / 'daily/index.html', day / 'instructions/index.html'))):
                for file in (views.SCREEN_STYLESHEET, views.FIELD_LAYOUT_STYLESHEET):
                    self.assertEqual(generated.count(file + '?v=' + views.ASSET_VERSION), 1)
                    self.assertTrue((ROOT / SHELL / file).is_file())
            self.assertEqual(repeat.count('id="case-12345678"'), 1)
            self.assertEqual(repeat.count('class="photo-ledger-input-footer"'), 1)
            with self.assertRaises(ValueError):
                views.transform(out, '301102', raw + raw, asset_root=ROOT)

    def test_preserve_day_navigation(self):
        top = '<nav class="share-quick-nav"><a href="../../portal/">ポータルTOP</a></nav>'
        result = views._with_assistant_link(top, '301102')
        self.assertIn('href="../../portal/assistant/?date=301102"', result)
        self.assertEqual(views._with_assistant_link(result, '301102'), result)
        self.assertEqual(views._with_assistant_link('<nav></nav>', '301102'), '<nav></nav>')

    def test_reject_wrong_versions_without_downgrading_checks(self):
        views.validate_asset_generation(ROOT)
        with TemporaryDirectory() as folder:
            out = Path(folder)
            shell = out / SHELL
            shell.mkdir(parents=True)
            for file in (ROOT / SHELL).iterdir():
                if file.suffix in {'.js', '.html', '.css', '.mjs'}:
                    copyfile(file, shell / file.name)
            views.validate_asset_generation(out)
            for filename, needle in (
                ('input.html', 'input-bootstrap.mjs?v=' + views.INPUT_VERSION),
                ('sw.js', 'ledger-view-model.mjs?v=' + views.BUSH_VIEW_VERSION),
                ('views.mjs', 'ledger-view-render.mjs?v=' + views.BUSH_VIEW_VERSION),
                ('views.mjs', 'day-completion.mjs?v=' + views.REPORT_VERSION),
                ('day-completion.mjs', 'day-completion.css?v=' + views.REPORT_VERSION),
                ('ledger-view-render.mjs', 'read-model.mjs?v=' + views.BUSH_VIEW_VERSION),
                ('read-model.mjs', 'ledger-view-model.mjs?v=' + views.BUSH_VIEW_VERSION),
                ('sw.js', 'ippatsu-shared-ledger-' + views.INPUT_VERSION),
                ('sw.js', 'guard-actual.mjs?v=' + views.INPUT_VERSION),
                ('sw.js', 'daily-field-layout-r1.css?v=' + views.ASSET_VERSION),
                ('input-bootstrap.mjs', 'input.mjs?v=' + views.INPUT_VERSION),
                ('input.mjs', 'guard-actual.mjs?v=' + views.INPUT_VERSION),
            ):
                with self.subTest(filename=filename, needle=needle):
                    target = shell / filename
                    original = target.read_bytes()
                    self.assertIn(needle.encode(), original)
                    target.write_bytes(original.replace(needle.encode(), needle.encode() + b'-stale'))
                    with self.assertRaises(ValueError):
                        views.validate_asset_generation(out)
                    target.write_bytes(original)


if __name__ == '__main__':
    unittest.main()
