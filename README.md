# pipeline-pages

A Claude skill, **pipeline-docs-page**, and the framework it builds with. Together they turn a data pipeline's
repository (Nextflow, Snakemake, WDL, CWL…) into one interactive HTML page:
- a map of every step beside a step-by-step tour;
- its inputs and what you get;
- a command builder, in the pipeline's own colours;
- checks in light and dark, on desktop and phone.

The page needs no server: open it, host it anywhere, or send it.

The guide to how a page is made, in the same format: <https://cellgeni.github.io/pipeline-pages/>.

## Use it

**In Claude Code:**

```
/plugin marketplace add cellgeni/pipeline-pages
/plugin install pipeline-pages@cellgeni
```

Then ask: *Make a docs page for ~/path/to/my-pipeline*.

**In claude.ai:** download `pipeline-docs-page.zip` from the
[latest release](https://github.com/cellgeni/pipeline-pages/releases/latest), and upload it under Settings →
Capabilities → Skills.

Claude reads the pipeline and asks you what the code can't say: the recommended setup, how the steps group,
and the page's look. Then it writes the page folder, builds it and checks it. You review the page in the browser
and ask for changes.

**Adding a guide to the CellGenIT site?** Work in a checkout of
[cellgeni/pipelines](https://github.com/cellgeni/pipelines) instead. There the skill builds with the site's
pinned framework, and ends in a pull request (see its CONTRIBUTING.md).

## What's here

| | |
|---|---|
| `skills/pipeline-docs-page/` | the skill: SKILL.md |
| `framework/` | the core (`src/`), the rules (`design.md`), the page API (`PAGE-API.md`), `build.py`, the checks, the changelog |
| `examples/` | four worked examples, copies of CellGenIT pages; `tools/sync-examples.py` refreshes them |
| `guide/` | the guide to how a page is made, itself a page |
| `.claude-plugin/` | the plugin and its marketplace |

## Build and check

Python 3.8+ (standard library only); Node 22+ and Chrome for the logos and the checks.

```bash
python3 framework/build.py examples/nf-scautoqc -o dist/nf-scautoqc.html
node framework/checks/render.mjs dist/nf-scautoqc.html                      # errors and checks, light and dark
node framework/checks/render.mjs dist/nf-scautoqc.html --width 390 --height 844
python3 framework/tools/package-skill.py                                    # dist/pipeline-docs-page.zip
```

`dist/` is only for local builds and is never committed.

**Changing the framework:**
1. Change `framework/src/`.
2. Rebuild and check every example and the guide.
3. Bump `framework/VERSION` and add an entry to `framework/CHANGELOG.md`.
4. Tag the release.

A site such as CellGenIT's moves to the new tag in a pull request of its own.
