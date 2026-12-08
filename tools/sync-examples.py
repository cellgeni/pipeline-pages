#!/usr/bin/env python3
"""Refresh the worked examples from a checkout of the CellGenIT site (cellgeni/pipelines).

    python3 tools/sync-examples.py ../pipelines          # examples/<id>/ ← ../pipelines/pages/<id>/

Every folder in examples/ is replaced by the site's page of the same name, so the skill learns from the pages as
they are published. Run it before a release; the examples don't have to match the site between releases.
Standard library only."""
import filecmp, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKIP = shutil.ignore_patterns(".DS_Store", "__pycache__")


def changed(a, b):
    """Files that differ between two folders, or exist in only one."""
    c = filecmp.dircmp(a, b, ignore=[".DS_Store", "__pycache__"])
    out = [f"{p}" for p in c.left_only + c.right_only + c.diff_files]
    for sub, d in c.subdirs.items():
        out += [f"{sub}/{f}" for f in changed(Path(a) / sub, Path(b) / sub)]
    return out


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    site = Path(sys.argv[1]).resolve()
    if not (site / "site.json").exists() or not (site / "pages").is_dir():
        sys.exit(f"error: {site} isn't a site (no site.json beside pages/)")
    examples = sorted(p.name for p in (ROOT / "examples").iterdir() if (p / "page.json").exists())
    for ex in examples:
        src, dst = site / "pages" / ex, ROOT / "examples" / ex
        if not (src / "page.json").exists():
            print(f"warning: {ex}: not in {site / 'pages'}; kept as it is", file=sys.stderr)
            continue
        diff = changed(src, dst)
        if not diff:
            print(f"{ex}: up to date")
            continue
        shutil.rmtree(dst)
        shutil.copytree(src, dst, ignore=SKIP)
        print(f"{ex}: {len(diff)} file(s) updated: {', '.join(sorted(diff)[:6])}{' …' if len(diff) > 6 else ''}")


if __name__ == "__main__":
    main()
