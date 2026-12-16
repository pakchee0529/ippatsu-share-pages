"""Audit or generate head-only appearance entries on existing display pages."""
import argparse
from collections import Counter
from pathlib import Path
import subprocess

from appearance_sections import TAG, section_html, section_name


def render(root):
    names = subprocess.check_output(
        ["git", "-C", str(root), "-c", "core.quotepath=false", "ls-files", "portal/*.html"],
        encoding="utf8").splitlines()
    counts, changed = Counter(), []
    for rel in names:
        area = section_name(rel)
        if not area:
            continue
        path = root / rel
        if path.is_symlink() or not path.resolve().is_relative_to(root):
            raise ValueError(rel)
        original = path.read_bytes()
        text = original.decode("utf8")
        new = section_html(rel, text)
        if not TAG.search(new):
            counts["fixed CSP"] += 1
            continue
        # Mixed legacy archive shells can contain lone CRs in embedded content.
        # Git treats these as binary for autocrlf. Use LF on the two edited lines
        # only, preserving all other bytes and any standalone CR in the payload.
        if rel.endswith("/view.html") and "\r" in text.replace("\r\n", ""):
            new = "\n".join(line.removesuffix("\r") if "data-section-look" in line else line
                            for line in new.split("\n"))
        before = TAG.sub("", text).replace("\r\n", "\n")
        after = TAG.sub("", new).replace("\r\n", "\n")
        if before != after or new != section_html(rel, new):
            raise ValueError(f"Non-idempotent or non-head change: {rel}")
        counts[area] += 1
        if text != new:
            changed.append((path, original, new.encode("utf8")))
    return counts, changed


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    totals, changes = render(Path(__file__).resolve().parents[1])
    print(dict(totals), "changes:", len(changes))
    if args.apply:
        for path, original, new in changes:
            if path.read_bytes() != original:
                raise ValueError(f"Concurrent edit: {path}")
            path.write_bytes(new)
