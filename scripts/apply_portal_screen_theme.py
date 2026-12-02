"""Attach screen-only theme assets to retained portal display shells.

This migration changes only the head. Saved forms, detached CSP snapshots,
current Hallmark day templates, and non-display artifacts are never edited.
Default is audit-only; --apply copies approved local artifacts in place.
"""
import argparse
from pathlib import Path
import re

ARCHIVE = re.compile(r"portal/archive/\d{6}/(?:index|view|map)\.html\Z")
SHARE = re.compile(r"share/\d{6}/(?:(?:daily|instructions)/)?index\.html\Z")
ARCHIVE_LINK = b'<link rel="stylesheet" data-archive-screen="navy" href="/ippatsu-share-pages/portal/assets/archive-screen.css">'
LEGACY_LINK = b'<link rel="stylesheet" data-legacy-screen="navy" href="/ippatsu-share-pages/portal/assets/legacy-screen.css">'


def theme(path, original):
    """Return byte-preserving head-only changes, or the original."""
    if re.search(rb"<meta[^>]+Content-Security-Policy", original, re.I):
        return original
    if ARCHIVE.fullmatch(path):
        if b'data-archive-screen="navy"' in original:
            return original
        if path.endswith("/view.html"):
            if b'data-archive-snapshots="v1"' not in original:
                raise ValueError(path)
            anchor = b'<body data-catalog-version='
        else:
            if "アーカイブ詳細</title>".encode() not in original[:4000]:
                raise ValueError(path)
            anchor = b'</head>'
        link = ARCHIVE_LINK
    elif path == "portal/ledger-input/index.html" or SHARE.fullmatch(path):
        if b"daily-hallmark-r" in original[:30000] or b'data-legacy-screen="navy"' in original:
            return original
        anchor, link = b'</head>', LEGACY_LINK
    else:
        return original
    if original.count(anchor) != 1:
        raise ValueError(path)
    out = original.replace(anchor, link + anchor, 1)
    assert out.replace(link, b"", 1) == original
    return out


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--root", type=Path, default=Path.cwd())
    cli.add_argument("--apply", action="store_true")
    args = cli.parse_args()
    files = [*args.root.glob("portal/archive/*/*.html"),
             *args.root.glob("share/*/index.html"),
             *args.root.glob("share/*/*/index.html"),
             args.root / "portal/ledger-input/index.html"]
    for p in sorted(x for x in files if x.is_file()):
        original = p.read_bytes()
        revised = theme(p.relative_to(args.root).as_posix(), original)
        if revised != original:
            print(p.relative_to(args.root))
            if args.apply:
                p.write_bytes(revised)


if __name__ == "__main__":
    main()
