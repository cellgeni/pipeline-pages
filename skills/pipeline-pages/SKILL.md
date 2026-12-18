---
name: pipeline-pages
description: Build or revise a one-page interactive guide for a data pipeline (Nextflow, Snakemake, WDL, CWL…) with the pipeline-pages framework, with a numbered map of every step beside a step-by-step tour with small animated scenes, clickable input formats, a What you get section, a Run it command builder (and a Which mode? guide when the pipeline has modes for different data), optional search, and the tool's own logo glyph and colour pair, contrast-checked in light and dark. Use it whenever someone wants a docs page, explainer, walkthrough or visual guide for a pipeline or workflow repository, or a page "like scautoqc.html", and when editing or reviewing such a page (map, tour, scenes, logo, colours, page.json) or the framework itself. In a checkout of the CellGenIT pipelines site it adds the page through a pull request; anywhere else it makes one standalone HTML page. Not for README or Markdown docs, slide decks, or changes to the pipeline's own code.
license: MIT
---

# Pipeline docs page

One self-contained HTML page that explains a pipeline: a **map** of every step next to a **tour** that
explains one step at a time, in a shared system so readers can move between pages, with each tool's own
identity on top. A page is a folder of data and drawings; the framework's core draws everything shared,
and `build.py` turns the folder into one HTML file.

Below, `<root>` is the folder this skill came in. Installed as a plugin (Claude Code, Codex and ChatGPT,
Antigravity) or used from a clone of `cellgeni/pipeline-pages`, it is two folders above this SKILL.md
(`../..`; in Claude Code also `${CLAUDE_PLUGIN_ROOT}`). Installed from the release zip, it is the folder that
holds this SKILL.md. The framework is `<root>/framework`; in CellGenIT mode, use the site's pinned copy
instead (below). It needs Python 3, and Node 22+ with Chrome for the checks. Read these, under `<root>`, before
you build or change a page:

| Path | What it is |
|---|---|
| `framework/design.md` | **The rules**: interview, layout, map, tour, scenes, Which mode?, What you get, mode explorer, Find anything, identity, accessibility, checklist. Nearly every line is a decision someone made and wants kept. Where this file and the rules seem to disagree, the rules win |
| `framework/PAGE-API.md` | **The page API**: the files of a page folder, every global the core reads, `page.json`, slots, extension hooks |
| `framework/build.py` | `python3 build.py <page folder> -o <out.html>` |
| `framework/checks/render.mjs` | Headless Chrome (Node 22+): runtime errors, `check.js` on every view in light and dark, screenshots |
| `framework/checks/check-geometry.js` | No Chrome: loads the page against a stub DOM, estimates map room, arrows and scene text |
| `framework/tools/compare.html` | Throwaway shell for visual choices: options side by side, light and dark |
| `examples/nf-scautoqc/` | Worked example, the reference for 1.0.0: the vertical map (a side lane for a concurrent step and for subset mode's S1/S2), entry points, a page-wide input setup (`ext.js`), three explorers as topics of "Inside the pipeline", peeks in What you get from a real run, Find anything |
| `examples/nf-demultiplex-matfet/` | Worked example: two analysis modes on the vertical map (one map per mode), Which mode?, one tour per mode |
| `examples/nf-autoannotate/` | Worked example: entry points whose steps follow the options (`live`), one step per tool, AnnData input views, a default workflow without `-entry` |

## Two modes: where the page goes

Decide the mode first, before reading the pipeline. Look for a `site.json` in the working directory or a
folder above it (PAGE-API.md, "site.json").

| | **CellGenIT mode** | **Standalone mode** |
|---|---|---|
| When | a `site.json` with `"pr": true`: a checkout of `cellgeni/pipelines` | anywhere else |
| Framework | the site's own copy, `<site>/pipeline-pages/framework` (a submodule pinned at a tag), so the page builds with the version the site publishes | `<root>/framework` |
| Page folder | `<site>/pages/<pipeline>/`, the id being the pipeline repository's name | a folder the user picks; suggest `docs-page/<pipeline>/` in the pipeline's repository |
| Breadcrumb, team | from `site.json`: leave `home` and `team` out of `page.json` | none unless the user asks; then `home` and `team` in `page.json` |
| Build | `python3 pipeline-pages/framework/build.py --site .` from the site's root: every page and the homepage, into `dist/` | `python3 <root>/framework/build.py <folder> -o <folder>/../<pipeline>.html` |
| Ends with | a branch and a pull request (below) | one HTML file the user opens, hosts or sends; no git changes |

A `site.json` without `"pr": true` is someone else's site: build it with `--site`, as in CellGenIT mode, but
make no branch or pull request unless asked. Below, `<fw>` is the mode's framework folder.

### CellGenIT mode, step by step

1. **Start clean.** In the site's root: `git status` must show no changes the user hasn't explained; ask
   before touching anything that isn't yours. `git fetch origin` and branch from `origin/main`:
   `git switch -c guide/<pipeline> origin/main` (for an update to an existing page, `guide/<pipeline>-<what>`).
2. **Check the framework.** `git submodule status pipeline-pages`: a leading `-` means it isn't checked out
   (`git submodule update --init`); a leading `+` means it isn't at the pinned commit, so stop and ask. Read
   `pipeline-pages/framework/design.md` and `PAGE-API.md` from there, not from the copy this skill came in: if the two
   versions differ, the site's is the one that builds this page.
3. **Read, interview, write the page** (the workflow below). In `page.json`: `"public": true` for a new page,
   so merging it publishes it (`false` only if the user wants it merged but not live yet; an update keeps
   the page's value); no `home` or `team`. Leave the framework alone: a change the page
   needs in the core is a pull request to `cellgeni/pipeline-pages`, not an edit inside the submodule.
4. **Build the whole site and check.** `--site .` catches a homepage card that doesn't build. Run the
   checks on the new page (desktop and phone) and on `dist/index.html`. Add the page's `CHANGELOG.md` entry.
5. **The homepage map.** A new pipeline gets a card by itself. Placing it on the "How the pipelines fit
   together" map (`FLOW` in `homepage/index.html`) is a separate question: ask what comes before and after
   it, and skip it if nobody knows.
6. **Commit** only the page's folder (and `homepage/index.html` if the map changed); never `dist/` or
   `_site/`. One commit per page is enough: `Add the nf-x guide` or `nf-x guide: <what changed>`.
7. **Ask, then open the pull request.** Pushing is visible to others: show the user the commit and the PR
   text first. Then `git push -u origin HEAD` and `gh pr create --base main`. The PR says what the page
   describes (pipeline, branch or version, commit), which checks passed locally, whether the page is public,
   and what the reviewer should look at (the interview's decisions, values taken from a run). CI builds and
   checks every page on the PR, then comments a link to a preview of the built site; a PR from a fork gets
   only the `site` artifact.
8. **Never merge:** that is the reviewer's and the user's. Merging publishes a page that is `"public": true`,
   so never switch an existing page from `false` to `true` without the user asking.

### Standalone mode

The same workflow, with no git and no site. Ask where the page folder goes (suggest `docs-page/<pipeline>/`
in the pipeline's repository). The built file needs no server: the user can open it, publish it on their
own GitHub Pages or any web host, or attach it. Don't add CellGenIT's breadcrumb, team name or links: the
page is theirs. Say which framework version built it (the footer shows it), so a later rebuild can match.

## Workflow

1. **Read the pipeline before asking anything.** The entry workflow(s), config, process scripts, input
   schema, README and existing docs. Every value on the page (flags, defaults, resources, file names,
   columns, output values) must come from the code. Invented values are the failure this system most
   wants to prevent, because readers copy them into real runs.

2. **Interview in small rounds (design.md §1).** A few questions at a time, with options and a
   recommendation. First the pipeline (recommended setup, how steps group, what runs concurrently,
   analysis modes or entry points, inputs and outputs, real values from a run), then the design (layout,
   logo, links, the pipeline's docs site, credit, identity). Keep asking as the page takes shape.

3. **Make the page folder** where the mode says. Copy the worked example closest to the pipeline (the vertical map, entry points, explorers and peeks →
   scautoqc; analysis modes → matfet; steps that depend on the options → autoannotate),
   then replace all of it: `page.json` first, then in `content.js` the map data → chapters
   (5–9, one box per step) → input views → What you get (with a peek per main output: keys and columns
   from the code or a real run the user gives, values made up and said so) → Run it → glossary; in
   `scenes.js` one scene per
   chapter or part, the intro story and the motif; then `body.html` (hero, intro, section heads, slots
   in the fixed order). Leave out what the pipeline doesn't need (`WHICH`, `INDEX`, `ext.js`). Draw
   scenes with `kit(P)` and a unique prefix per scene; when a step needs an object the kit lacks, draw it
   in the scene in the same refined-flat style.

4. **Build and look**, with the mode's build command. The build stops on a duplicate top-level name or an
   unknown slot; fix the page, don't silence it.

5. **Settle the identity with rendered options (§11).** The operation motif is a glyph of what the tool
   *does*; the accent / gold pair comes from its logo or subject (plus an optional subject colour).
   Show them, don't describe them: copy `<fw>/tools/compare.html` next to the built page, write
   `OPTIONS` with a frank verdict each, serve the folder and let the user pick. If you can't serve it
   or the user can't open it, screenshot it in light and dark (`render.mjs <compare>.html --no-check
   --shot <prefix>`) and show them the images. **The pick is the user's:** ask, with your recommendation
   first, and wait for the answer. Don't choose for them to finish sooner, even when one option is
   clearly best or is the one already built. Put the pick in `page.json` (`colors`, `favicon`) and
   `scenes.js` (`motifGlyph`, `motifMark`). Delete the shell only after they have picked.
   **In a site, the colours must differ from every other guide's** (`<fw>/design.md` §11, Tool colours):
   run `python3 <fw>/tools/colour-distance.py . '<light accent>' '<dark accent>'` on each option and drop any
   under 20 from an existing guide; show the rest beside the site's guides, so the user sees the row they join.
   **The favicon is its own drawing**, not the header mark shrunk (`<fw>/design.md` §11, Favicon): a
   32×32 viewBox, two or three shapes with one solid in the accent, nothing under ~2 px at 16 px, dark
   colours under `prefers-color-scheme`. Show it at 16 and 32 px in light and dark, next to the site's
   other favicons, so the user picks one they can tell apart in a row of tabs. The build warns when a
   favicon breaks the checkable part of these rules.

6. **Verify by code and at the real size.**
   - `node <fw>/checks/render.mjs <page>.html --shot <prefix>`: exit 0 means no
     errors and `pdCheck()` ok in both themes. Look at the screenshots at full size: the card fits
     1440×900, no text overflows a box, lines join badges (vertical) or arrows enter a box's left edge
     (horizontal), nothing in the tour scrolls. Small previews hide
     collisions. A page state the tour should be checked in goes in `FRAME_VARIANTS`; extra views
     (mode explorers, scales) in `CHECK_FRAMES`.
   - Again at phone size: `render.mjs <page>.html --width 390 --height 844 --shot <prefix>-phone`. The page
     must not scroll sideways (only its wide drawings do), and the page's own sections (`ext.js`, explorers)
     must read in one column. Add `--viewport` with an `--eval` that scrolls or clicks to see one screen
     as a phone shows it (the bottom bar, an enlarged picture).
   - No Chrome: `node <fw>/checks/check-geometry.js <page>.html`. Its widths are
     estimates: fix every hit and tell the user the page hasn't been seen rendered.
   - Check keyboard use (nodes, dots, ← →, `/`, glossary terms) and that reduced motion leaves the page
     fully readable.
   - Add a dated entry to the page's `CHANGELOG.md`: `## YYYY-MM-DD · describes <pipeline> <version> ·
     framework <x.y.z>`, and keep `describes` in `page.json` in step.
   - Then finish as the mode says: in CellGenIT mode, the commit and the pull request; standalone, tell
     the user where the HTML file is and what it describes.

7. **Change the framework, not a page's copy of it.** Something every page needs goes in
   `framework/src/`, in the framework's own repository, `cellgeni/pipeline-pages` (rebuild and check every
   example page, bump `VERSION`, add a `CHANGELOG.md` entry); a site picks it up by moving its submodule to
   the new tag, in a pull request of its own; a rule
   the user agrees goes in `design.md` as a general rule, with no history in it. Something only one page
   needs goes in its `ext.js` / `ext.css`; when a second page needs it, it moves into the core. If a
   request conflicts with a rule, say so and ask which wins.

## Things that are easy to get wrong

- **Dashed means "outside the recommended setup"**, not "technically optional". Ask which inputs are
  recommended. Dotted boxes are steps only another entry point runs (S1, S2), set by `dashed` on the node
  and numbered by the core.
- **One box, one step.** A part never moves to another box: if a step's second half is another process,
  it is another chapter. Parts are only for one process doing two things.
- **Analysis modes vs entry points.** Different analyses for different data get `ANALYSIS_MODES`, Which
  mode? and one tour each; parts of the one pipeline are `RUN` entries and share one tour.
- **Inputs open on click; they are not tour stops** (`INPUTS`, keyed by the file node's id).
- **Leave room for the tab** under every box (the vertical map does this itself; horizontal: raise
  `LAYOUT.mapH`).
- **Concurrent steps go side by side**: on the vertical map, a side lane (`lane: 1`), so the line forks
  and merges; on the horizontal map, one row. Stacking them in one lane reads as sequential.
- **A setting whose effect isn't obvious gets an explorer**, as a topic of "Inside the pipeline"
  (`pdExplorer(id, {…, topic: {step, t, p}})`), computed from a small simulated input with the real rules.
- **Hidden wires:** another analysis mode's wires get `only: "<mode>"`; a run mode's own wires get
  `onlyStep: "<node>"`.
- **The hero motif is the only load animation.** The intro story is static, scenes build once and then
  stay still, text never animates between steps, nothing loops.
- **Tool colours change only the identity tokens** in `page.json`. The neutrals are shared. Darken
  light-theme values until `pdCheck()` reports no failures.
- **The header's buttons come from `page.json`**: `repo` (GitHub), `docs` (the pipeline's docs site, for
  every parameter), `links` (Paper, Method). Link to the docs site rather than copying its parameter list.
- **Prefix ids** (gradients, markers, filters) per scene.
