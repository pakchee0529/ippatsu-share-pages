"""Republish the current ledger presentation for existing daily pages only.

This format-only pass re-renders versioned links from the canonical asset
version. It does not rebuild business data or choose a different palette.
"""
import argparse
from pathlib import Path
import re

from apply_saved_ledger_views import ASSET_VERSION, validate_asset_generation
from portal_appearance import VIEW_VERSION, live_appearance, top_appearance

PAGES = ("index.html", "daily/index.html", "instructions/index.html")
VERSIONED = re.compile(
    r'((?:href|src)="(?:\.\./)+portal/shared-ledger/'
    r'(?:views\.mjs|daily-hallmark-r2\.css|daily-field-layout-r1\.css)\?v=)'
    r'\d{8}-(?:transport-r1|cut-details-r1|photo-basis-r1)(?=-navy2"|")'
)
INPUT_LINK = re.compile(
    r'(href="(?:\.\./)+portal/shared-ledger/input\.html\?date=\d{6}'
    r'&amp;management_no=\d{8}&amp;ui=)\d{8}-(?:transport-r1|cut-details-r1|photo-basis-r1)(?=")'
)
CONFIG = re.compile(r'<script id="shared-ledger-config" type="application/json">(.*?)</script>', re.S)

def render(text):
    return INPUT_LINK.sub(lambda m: m[1] + ASSET_VERSION,
                          VERSIONED.sub(lambda m: m[1] + ASSET_VERSION, text))

def generate(asset_root, source_root, out_root, start):
    validate_asset_generation(asset_root)
    candidates = []
    for directory in sorted((source_root / "share").iterdir()):
        if not re.fullmatch(r'\d{6}', directory.name) or directory.name < start:
            continue
        rows = []
        for name in PAGES:
            src = directory / name
            if not src.is_file():
                raise ValueError(f"Incomplete published daily set: {directory.name}")
            text = src.read_bytes().decode("utf8")
            prefix = "../../portal/" if name == "index.html" else "../../../portal/"
            updated = live_appearance(render(text), prefix)
            if not CONFIG.search(text) or CONFIG.findall(text) != CONFIG.findall(updated):
                raise ValueError(f"Published case data not preserved: {src}")
            if f'views.mjs?v={VIEW_VERSION}"' not in updated:
                raise ValueError(f"Missing ledger entry: {src}")
            rows.append((src.relative_to(source_root), updated))
        candidates.extend(rows)
    for relative, updated in candidates:
        dest = out_root / relative
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(updated.encode("utf8"))
        print(relative)

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--source", required=True, type=Path)
    p.add_argument("--out", required=True, type=Path)
    p.add_argument("--from-date", required=True)
    p.add_argument("--appearance-top", action="store_true",
                   help="Explicit, appearance-only TOP refresh; never part of daily publication")
    args = p.parse_args()
    if not re.fullmatch(r'\d{6}', args.from_date):
        p.error("--from-date must be YYMMDD")
    if args.source.resolve() == args.out.resolve():
        p.error("Generate to a separate directory")
    generate(Path(__file__).resolve().parents[1], args.source, args.out, args.from_date)
    if args.appearance_top:
        source = (args.source / "portal/index.html").read_bytes().decode("utf8")
        target = args.out / "portal/index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(top_appearance(source).encode("utf8"))
