"""Keep published pages out of search engines with one head-only meta tag.

Files compared by SHA-256 or byte for byte elsewhere are never edited:
saved forms, the signed standalone maps, the photo-ledger release, and the
archive snapshot shells rebuilt by the pinned archive_snapshot_builder.py.
"""
import argparse
from pathlib import Path
import re
import subprocess

META = '<meta name="robots" content="noindex">'
PINNED = re.compile(
    r'portal/archive/\d{6}/(?:saved-forms/.+|map\.html|view\.html)'
    r'|portal/archive/index\.html'
    r'|portal/archive/completed/.+'
    r'|portal/photo-ledger/index\.html')
HEAD_END = re.compile(r'</head>|<body\b|<main\b', re.I)
ROBOTS = re.compile(r'<meta\b[^>]*\bname=["\x27]?robots\b', re.I)
CHARSET = re.compile(r'<meta\b[^>]*\bcharset\b[^>]*>', re.I)


def noindex_html(rel, html):
    """Add the tag after the charset once. Everything else keeps its bytes."""
    if PINNED.fullmatch(rel):
        return html
    end = HEAD_END.search(html)
    head = html[:end.start()] if end else html
    if ROBOTS.search(head):
        return html
    charset = CHARSET.search(head)
    if not charset:
        raise ValueError(f"No charset: {rel}")
    return html[:charset.end()] + META + html[charset.end():]


def pages(root):
    names = subprocess.check_output(
        ["git", "-C", str(root), "-c", "core.quotepath=false", "ls-files", "-z", "*.html"]).decode("utf8")
    return [rel for rel in names.split("\0") if rel.startswith(("portal/", "share/"))]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    changed = 0
    for rel in pages(root):
        old = (root / rel).read_bytes()
        new = noindex_html(rel, old.decode("utf8")).encode("utf8")
        if new != old:
            changed += 1
            if args.apply:
                (root / rel).write_bytes(new)
    print("pages without noindex:", changed)
