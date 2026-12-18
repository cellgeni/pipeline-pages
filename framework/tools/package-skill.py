#!/usr/bin/env python3
"""Bundle the pipeline-pages skill with the framework into one zip: the skill folder for claude.ai (Settings →
Capabilities → Skills → upload) or any other agent that reads Agent Skills (unzip it into its skills folder).
Claude Code, Codex, ChatGPT and Antigravity can install the repository as a plugin instead (README).

    python3 framework/tools/package-skill.py         # -> dist/pipeline-pages.zip

The zip is self-contained: SKILL.md (its paths are relative to the folder it sits in), framework/ and the
worked example pages, from examples/ (refreshed from the CellGenIT site by tools/sync-examples.py). Nothing is copied by hand, so the zip never drifts from the repo."""
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NAME = "pipeline-pages"
FRAMEWORK = ["README.md", "PAGE-API.md", "design.md", "CHANGELOG.md", "VERSION", "build.py", "src", "checks", "tools/compare.html", "tools/colour-distance.py"]
EXAMPLES = ["nf-scautoqc", "nf-demultiplex-matfet", "nf-autoannotate"]


def files(base, rel):
    p = base / rel
    return [p] if p.is_file() else sorted(f for f in p.rglob("*") if f.is_file() and "__pycache__" not in f.parts and f.name != ".DS_Store")


def main():
    out = ROOT / "dist" / f"{NAME}.zip"
    out.parent.mkdir(exist_ok=True)
    skill = (ROOT / "skills" / NAME / "SKILL.md").read_text(encoding="utf-8")
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr(f"{NAME}/SKILL.md", skill)
        for rel in FRAMEWORK:
            for f in files(ROOT / "framework", rel):
                z.write(f, f"{NAME}/framework/{f.relative_to(ROOT / 'framework')}")
        where = "examples" if (ROOT / "examples").is_dir() else "pages"     # the same folder name SKILL.md uses
        for ex in EXAMPLES:
            if not (ROOT / where / ex / "page.json").exists():
                raise SystemExit(f"error: worked example {where}/{ex} not found")
            for f in files(ROOT / where, ex):
                z.write(f, f"{NAME}/{where}/{ex}/{f.relative_to(ROOT / where / ex)}")
    print(f"wrote {out} ({out.stat().st_size // 1024} KB, framework {(ROOT / 'framework' / 'VERSION').read_text().strip()})")


if __name__ == "__main__":
    main()
