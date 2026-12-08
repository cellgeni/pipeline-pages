#!/usr/bin/env python3
"""Print a release's notes from framework/CHANGELOG.md, after checking that the tag can be released.

    python3 tools/release-notes.py v1.0.0 > notes.md

Fails when the tag isn't v<framework/VERSION>, or when that version's changelog heading still says
"unreleased" (date it first: "## 1.0.0 · 2026-12-15")."""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    tag = sys.argv[1]
    version = (ROOT / "framework" / "VERSION").read_text(encoding="utf-8").strip()
    if tag != f"v{version}":
        sys.exit(f"error: tag {tag} doesn't match framework/VERSION ({version}); tag v{version}, or bump VERSION")
    log = (ROOT / "framework" / "CHANGELOG.md").read_text(encoding="utf-8")
    m = re.search(rf"^## {re.escape(version)} · ([^\n]+)\n(.*?)(?=^## |\Z)", log, flags=re.M | re.S)
    if not m:
        sys.exit(f"error: framework/CHANGELOG.md has no '## {version} · <date>' section")
    if "unreleased" in m.group(1):
        sys.exit(f"error: framework/CHANGELOG.md still says '## {version} · {m.group(1)}': give it the release date")
    print(f"Framework {version}, {m.group(1)}.\n\nIn Claude Code: `/plugin marketplace add cellgeni/pipeline-pages`, then "
          f"`/plugin install pipeline-pages@cellgeni`. For claude.ai, upload `pipeline-pages.zip` (below) under "
          f"Settings → Capabilities → Skills. For another agent that reads Agent Skills (`SKILL.md`), unzip it into the "
          f"agent's skills folder.\n\n{m.group(2).strip()}\n")


if __name__ == "__main__":
    main()
