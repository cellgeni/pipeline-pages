# pipeline-pages

An agent skill, **pipeline-pages**, and the framework it builds with. Together they turn a data pipeline's
repository (Nextflow, Snakemake, WDL, CWL…) into one interactive HTML page:
- a map of every step beside a step-by-step tour;
- its inputs and what you get;
- a command builder, in the pipeline's own colours;
- checks in light and dark, on desktop and phone.

The page needs no server: open it, host it anywhere, or send it.

The guide to how a page is made, in the same format: <https://cellgeni.github.io/pipeline-pages/>.

## Use it

The skill is in the open [Agent Skills](https://agentskills.io) format (`SKILL.md`). This repository is also a
plugin that carries it, with a marketplace named `cellgeni`, for the agents that install plugins. Install it
whichever way your agent takes, then ask: *Make a docs page for ~/path/to/my-pipeline*.

**Claude Code** (plugin):

```
/plugin marketplace add cellgeni/pipeline-pages
/plugin install pipeline-pages@cellgeni
```

**Codex and the ChatGPT desktop app** (plugin): add the marketplace, then install **pipeline-pages** from the
Plugins Directory in the ChatGPT desktop app.

```
codex plugin marketplace add cellgeni/pipeline-pages
```

**Antigravity** (plugin):

```
agy plugin install https://github.com/cellgeni/pipeline-pages
```

**claude.ai** (skill): download `pipeline-pages.zip` from the
[latest release](https://github.com/cellgeni/pipeline-pages/releases/latest), and upload it under Settings →
Capabilities → Skills.

**Any other agent that reads Agent Skills** (skill): unzip `pipeline-pages.zip` into the agent's skills folder,
or point the agent at `skills/pipeline-pages/SKILL.md` in a clone of this repository.

The agent runs the tools itself, so the machine needs Python 3, Node 22+ and Chrome.

The agent reads the pipeline and asks you what the code can't say: the recommended setup, how the steps group,
and the page's look. Then it writes the page folder, builds it and checks it. You review the page in the browser
and ask for changes.

**Adding a guide to the CellGenIT site?** Work in a checkout of
[cellgeni/pipelines](https://github.com/cellgeni/pipelines) instead. There the skill builds with the site's
pinned framework, and ends in a pull request (see its CONTRIBUTING.md).

## What's here

| | |
|---|---|
| `skills/pipeline-pages/` | the skill: SKILL.md |
| `framework/` | the core (`src/`), the rules (`design.md`), the page API (`PAGE-API.md`), `build.py`, the checks, the changelog |
| `examples/` | four worked examples, copies of CellGenIT pages; `tools/sync-examples.py` refreshes them |
| `guide/` | the guide to how a page is made, itself a page |
| `plugin.json` | the plugin, in the open Agent Plugins format: read by Codex, ChatGPT and Antigravity |
| `.agents/plugins/marketplace.json` | the `cellgeni` marketplace, for Codex and ChatGPT |
| `.claude-plugin/` | the plugin and the `cellgeni` marketplace, for Claude Code (the ChatGPT desktop app reads this marketplace too) |

## Build and check

Python 3.8+ (standard library only); Node 22+ and Chrome for the logos and the checks.

```bash
python3 framework/build.py examples/nf-scautoqc -o dist/nf-scautoqc.html
node framework/checks/render.mjs dist/nf-scautoqc.html                      # errors and checks, light and dark
node framework/checks/render.mjs dist/nf-scautoqc.html --width 390 --height 844
python3 framework/tools/package-skill.py                                    # dist/pipeline-pages.zip
```

`dist/` is only for local builds and is never committed.

## Publishing

`.github/workflows/site.yml` (Settings → Pages → Source: GitHub Actions):
- **A pull request:** builds the guide and the examples, checks them on desktop and phone in light and dark, and
  packages the skill.
- **A push to `main`:** the same, then deploys them to <https://cellgeni.github.io/pipeline-pages/>, with the
  guide as the front page (`tools/build-site.py`).
- **A tag `v<VERSION>`:** the same checks, then a GitHub release with `pipeline-pages.zip`. Its notes are
  that version's section of `framework/CHANGELOG.md`, which must have its date, not "unreleased"
  (`tools/release-notes.py`).

**Switching it on** (once):
1. In the repo's Settings → Pages → Build and deployment, set Source to **GitHub Actions**, before the first push
   to `main` (or re-run the workflow afterwards: its deploy job fails while Pages is off).
2. The next push to `main` deploys the guide at <https://cellgeni.github.io/pipeline-pages/>.
3. **For the first release,** change `## 1.0.0 · unreleased` in `framework/CHANGELOG.md` to the day's date, push,
   then tag and push the tag: `git tag v1.0.0 && git push origin v1.0.0`. The release appears under Releases with
   `pipeline-pages.zip`, and the CellGenIT homepage's "Download the skill" link starts working.

**Changing the framework:**
1. Change `framework/src/`.
2. Rebuild and check every example and the guide.
3. Bump `framework/VERSION` and add an entry to `framework/CHANGELOG.md`.
4. Date the version's changelog heading, and tag it `v<VERSION>`.

A site such as CellGenIT's moves to the new tag in a pull request of its own.

## Licence

MIT, © Cellular Genomics Informatics, Wellcome Sanger Institute. See [LICENSE](LICENSE).
