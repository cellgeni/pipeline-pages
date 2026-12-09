#!/usr/bin/env python3
"""Print a release's notes from framework/CHANGELOG.md, after checking that the tag can be released.

    python3 tools/release-notes.py v1.0.0 > notes.md

Fails when the tag isn't v<framework/VERSION>, when a plugin manifest (plugin.json for Codex, ChatGPT and
Antigravity; .claude-plugin/plugin.json for Claude Code) gives another version, or when that version's changelog heading still says
"unreleased" (date it first: "## 1.0.0 · 2026-12-15")."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    tag = sys.argv[1]
    version = (ROOT / "framework" / "VERSION").read_text(encoding="utf-8").strip()
    if tag != f"v{version}":
        sys.exit(f"error: tag {tag} doesn't match framework/VERSION ({version}); tag v{version}, or bump VERSION")
    for manifest in ("plugin.json", ".claude-plugin/plugin.json"):
        v = json.loads((ROOT / manifest).read_text(encoding="utf-8")).get("version")
        if v != version:
            sys.exit(f"error: {manifest} says version {v}, framework/VERSION says {version}: make them the same")
    log = (ROOT / "framework" / "CHANGELOG.md").read_text(encoding="utf-8")
    m = re.search(rf"^## {re.escape(version)} · ([^\n]+)\n(.*?)(?=^## |\Z)", log, flags=re.M | re.S)
    if not m:
        sys.exit(f"error: framework/CHANGELOG.md has no '## {version} · <date>' section")
    if "unreleased" in m.group(1):
        sys.exit(f"error: framework/CHANGELOG.md still says '## {version} · {m.group(1)}': give it the release date")
    print(f"Framework {version}, {m.group(1)}.\n\n"
          f"- **Claude Code:** `/plugin marketplace add cellgeni/pipeline-pages`, then `/plugin install pipeline-pages@cellgeni`.\n"
          f"- **Codex and the ChatGPT desktop app:** `codex plugin marketplace add cellgeni/pipeline-pages`, then install "
          f"pipeline-pages from the Plugins Directory.\n"
          f"- **Antigravity:** `agy plugin install https://github.com/cellgeni/pipeline-pages`.\n"
          f"- **claude.ai:** upload `pipeline-pages.zip` (below) under Settings → Capabilities → Skills.\n"
          f"- **Any other agent that reads Agent Skills (`SKILL.md`):** unzip it into the agent's skills folder.\n\n"
          f"{m.group(2).strip()}\n")


if __name__ == "__main__":
    main()
