#!/usr/bin/env python3
"""Build this repo's own site: the guide as the front page, and the worked examples beside it.

    python3 tools/build-site.py            # -> _site/index.html (the guide), _site/<id>.html (each example)
    python3 tools/build-site.py -o dist    # anywhere else

The guide's "What a page holds" links to the examples by file name, so they are built side by side.
Standard library only; it runs framework/build.py once per page."""
import argparse, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("-o", "--out", default="_site", help="output folder (default _site)")
    out = (ROOT / ap.parse_args().out).resolve()
    pages = [(ROOT / "guide", "index.html")]
    pages += [(d, json.loads((d / "page.json").read_text(encoding="utf-8"))["id"] + ".html")
              for d in sorted((ROOT / "examples").iterdir()) if (d / "page.json").exists()]
    failed = 0
    for d, name in pages:
        r = subprocess.run([sys.executable, str(ROOT / "framework" / "build.py"), str(d), "-o", str(out / name)])
        failed += r.returncode != 0
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
