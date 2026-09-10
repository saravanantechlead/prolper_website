#!/usr/bin/env python3
"""
Subset bootstrap-icons.woff2 down to the icons this site actually uses.

The shipped font is 131 KB and carries ~2,000 glyphs. The site uses 87 of them,
and index.html PRELOADS the font, so every visitor was fetching 131 KB at the
highest priority — competing with the LCP image — to render a handful of small
glyphs. Subsetting takes it to a few KB.

This is a MANUAL step, not part of `npm run build`, because it needs Python and
fontTools and the build must not depend on either. You only need to re-run it
when the set of icons used in the source changes — and you will be told when
that happens: scripts/gen-icon-css.mjs compares its scan against the manifest
written here and fails the build if they have drifted.

    python3 -m venv .venv
    .venv/bin/pip install fonttools brotli
    .venv/bin/python scripts/subset-icon-font.py

Writes:
    public/fonts/bootstrap-icons-subset.woff2   the trimmed font
    public/fonts/bootstrap-icons.subset.json    the icon names it contains
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCAN_DIRS = ["src"]
SCAN_FILES = ["index.html"]
EXT = {".js", ".jsx", ".ts", ".tsx", ".css", ".html"}
PATTERN = re.compile(r"\bbi-[a-z0-9]+(?:-[a-z0-9]+)*\b")

# Same scan as scripts/gen-icon-css.mjs — every icon name in the codebase is a
# literal string, so a static scan is complete. Keep them literal.
used = set()
paths = [os.path.join(ROOT, f) for f in SCAN_FILES]
for d in SCAN_DIRS:
    for dirpath, _, names in os.walk(os.path.join(ROOT, d)):
        paths += [os.path.join(dirpath, n) for n in names if os.path.splitext(n)[1] in EXT]
for p in paths:
    with open(p, encoding="utf-8") as fh:
        used |= set(PATTERN.findall(fh.read()))

with open(os.path.join(ROOT, "node_modules/bootstrap-icons/font/bootstrap-icons.json"), encoding="utf-8") as fh:
    codes = json.load(fh)

names = sorted(n for n in (c[3:] for c in used) if n in codes)
if not names:
    sys.exit("no bi-* icons found — refusing to write an empty subset")

src = os.path.join(ROOT, "node_modules/bootstrap-icons/font/fonts/bootstrap-icons.woff2")
out = os.path.join(ROOT, "public/fonts/bootstrap-icons-subset.woff2")
os.makedirs(os.path.dirname(out), exist_ok=True)

# --layout-features='' and --no-hinting: an icon font needs neither, and both
# carry real weight. --desubroutinize keeps the woff2 compressor effective.
subprocess.run(
    [
        sys.executable, "-m", "fontTools.subset", src,
        "--unicodes=" + ",".join("U+%04X" % codes[n] for n in names),
        "--layout-features=", "--no-hinting", "--desubroutinize",
        "--flavor=woff2", "--output-file=" + out,
    ],
    check=True,
)

with open(os.path.join(ROOT, "public/fonts/bootstrap-icons.subset.json"), "w", encoding="utf-8") as fh:
    json.dump(names, fh, indent=0)
    fh.write("\n")

before, after = os.path.getsize(src), os.path.getsize(out)
print(
    "subset %d of %d icons — %.1f KB -> %.1f KB (%.0f%% smaller)"
    % (len(names), len(codes), before / 1024, after / 1024, 100 * (1 - after / before))
)
