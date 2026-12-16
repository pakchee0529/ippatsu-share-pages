"""Screen-only appearance for the portal's secondary pages.

The saved forms and signed standalone maps are records, not page templates.
Only presentation shells listed below are eligible for head insertion.
"""
from pathlib import PurePosixPath
import re

VERSION = "261216b"
STATIC = {
    "calendar/index.html": "calendar",
    "assistant/index.html": "assistant",
    "case-note-editor/index.html": "memo",
    "ledger-input/index.html": "editor",
    "ledger-v2/index.html": "editor",
    "photo-ledger/index.html": "editor",
    "photo-ledger-generic/index.html": "editor",
}
ROUTES = (
    (r"(?:survey|negotiation)/(?:gojo/|totsukawa/|yoshino/)?index\.html", "cases"),
    (r"(?:entrustment|cases)/(?:detail/|case-[0-9a-f]+/)?index\.html", "cases"),
    (r"archive/(?:completed/)?(?:(?:reconstructed/)?\d{6}/)?(?:index|view)\.html", "archive"),
    (r"ojt/(?:[\w-]+/)?[\w-]+\.html", "ojt"),
    (r"sandbox/(?:[\w-]+/)?(?:index|tool)\.html", "sandbox"),
)
# Head markers only. Never parse or serialize a saved page's HTML body.
TAG = re.compile(r'<script data-section-look="[\w-]+" src="[^"]+"></script>'
                 r'|<link data-section-look rel="stylesheet" href="[^"]+">')
CSP = re.compile(r'<meta\b[^>]+content-security-policy', re.I)


def section_name(rel):
    if not rel.startswith("portal/"):
        return None
    page = rel[len("portal/"):]
    return STATIC.get(page) or next((area for pattern, area in ROUTES
                                     if re.fullmatch(pattern, page)), None)


def section_html(rel, html):
    area = section_name(rel)
    if not area:
        return html
    # Some generated archives omit optional head tags, two tools omit body too.
    boundary = re.search(r'</head>|<body\b|<main\b', html, re.I)
    if not boundary:
        raise ValueError(f"No page head: {rel}")
    head, body = html[:boundary.start()], html[boundary.start():]
    if CSP.search(head):
        return html
    head = TAG.sub("", head)
    viewport = re.search(r'<meta\b[^>]*name=["\x27]viewport["\x27][^>]*>', head, re.I)
    if not viewport:
        raise ValueError(f"No viewport: {rel}")
    path = "../" * (len(PurePosixPath(rel).parts) - 2) + "assets/appearance/"
    pos = viewport.end()
    reader = f'<script data-section-look="{area}" src="{path}first-paint.js?v={VERSION}"></script>'
    sheet = f'<link data-section-look rel="stylesheet" href="{path}sections.css?v={VERSION}">'
    return head[:pos] + reader + head[pos:] + sheet + body
