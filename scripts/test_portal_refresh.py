"""Offline regression tests for re-rendering the portal and the three ledger views."""
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory
import unittest

import apply_saved_ledger_views as views
import generate_portal as portal

ROOT = Path(__file__).resolve().parents[1]


class PortalRefresh(unittest.TestCase):
    def test_scheduled_days_keep_shell_without_build_hint(self):
        source = (ROOT / 'portal/index.html').read_bytes()
        shell = portal.build_html([('301102', '2030年11月02日　見本　1件')], calendar_api_key='')
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / 'portal/index.html'
            path.parent.mkdir()
            path.write_bytes(source)
            portal._write_portal_html(Path(tmp), 'portal/index.html', shell)
            output = path.read_bytes()
        for text in (shell, output.decode('utf8')):
            self.assertIn('../share/301102/', text)
            self.assertNotIn('で再生成できます', text)
            self.assertEqual(text.count('field-shortcuts.js'), 1)
            self.assertIn('portal-palette.css?v=261214f', text)
        for marker, pos in [(b'<!-- scheduled-days:start -->', 0),
                            (b'<!-- scheduled-days:end -->', 2)]:
            self.assertEqual(source.partition(marker)[pos], output.partition(marker)[pos])

    def test_binding_survives_reorder_but_not_replacement_or_other_day(self):
        cases = [{'cs': '11111111', 'binding': 'a' * 64},
                 {'cs': '22222222', 'binding': 'b' * 64}]
        cells = ''.join(f'<td data-quantity-field="{field}" data-quantity-state="confirmed">2</td>'
                        for field in views.FIELDS)
        cards = ''.join(f'<article class="card"><h2 class="card-title">例</h2>'
                        f'<p class="item-mgmt">{cs}</p><table><tr>{cells}</tr></table></article>'
                        for cs in ('22222222', '33333333'))
        old = json.dumps({'date': '301102', 'cases': cases})
        raw = ('<html><head></head><body><main>' + cards + '</main>'
               '<script id="shared-ledger-config" type="application/json">' + old +
               '</script></body></html>')
        with TemporaryDirectory() as tmp:
            for date, expected in [('301102', 'b' * 64), ('301103', None)]:
                folder = Path(tmp) / 'share' / date
                folder.mkdir(parents=True)
                page = views.transform(Path(tmp), date, raw, asset_root=ROOT)
                for text in (page, *((folder / v / 'index.html').read_text('utf8')
                                     for v in ['daily', 'instructions'])):
                    payload = re.search(r'id="shared-ledger-config"[^>]*>(.*?)</script>', text)[1]
                    rows = json.loads(payload)['cases']
                    self.assertEqual([r['cs'] for r in rows], ['22222222', '33333333'])
                    self.assertEqual([r.get('binding') for r in rows], [expected, None])
        with self.assertRaises(ValueError):
            views._retain_case_bindings(raw.replace('b' * 64, 'bad'), '301102', [{'cs': '22222222'}])
