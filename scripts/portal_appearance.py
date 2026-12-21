"""Head assets shared by TOP, live day views and the offline input shell."""
import re

LOOK_VERSION = "261216a"
SHORTCUTS_VERSION = "261222a"
VIEW_VERSION = "20261216-look-r1"


def appearance_head(html, prefix):
    """Start the preference read before CSS, cascade the theme after page styles."""
    head, sep, body = html.partition("</head>")
    if not sep:
        raise ValueError("Missing head for portal appearance")
    # Support a second generation pass without accumulating loaders.
    head = re.sub(r'<script data-portal-look src="[^"]+"></script>|'
                  r'<link data-portal-look rel="stylesheet" href="[^"]+">', '', head)
    marker = re.search(r'<head(?:\s[^>]*)?>', head)
    viewport = re.search(r'<meta name="viewport"[^>]*>', head)
    if not marker:
        raise ValueError("Missing head start")
    pos = (viewport or marker).end()
    path = prefix + "assets/appearance/"
    reader = f'<script data-portal-look src="{path}first-paint.js?v={LOOK_VERSION}"></script>'
    style = f'<link data-portal-look rel="stylesheet" href="{path}portal.css?v={LOOK_VERSION}">'
    return head[:pos] + reader + head[pos:] + style + sep + body


def top_appearance(html):
    html = re.sub(r'(src="\./assets/field-shortcuts\.js\?v=)[\w-]+(")',
                  lambda m: m[1] + SHORTCUTS_VERSION + m[2], html)
    return appearance_head(html, "./")


def live_appearance(html, prefix):
    html = re.sub(r'(src="(?:\.\./)+portal/shared-ledger/views\.mjs\?v=)[\w-]+(")',
                  lambda m: m[1] + VIEW_VERSION + m[2], html)
    return appearance_head(html, prefix)
