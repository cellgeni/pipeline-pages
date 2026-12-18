# Framework changelog

Versions follow `VERSION`. While 0.x, a minor version may need page edits. From 1.0.0: major = pages must
change (with a migration note here), minor = a new optional feature, patch = a visual or bug fix.

## 1.0.1 · 2026-12-17

- **Favicons drawn for 16 px** (design.md §11, Favicon; SKILL.md step 5). A favicon is no longer the header
  mark shrunk: it is redrawn for a tab, in a 32×32 viewBox, with two or three shapes and one solid in the
  accent, nothing under ~2 px at 16 px, and dark colours under `prefers-color-scheme` in an SVG `<style>`. It
  is picked with the identity, at 16 and 32 px in light and dark, next to the site's other favicons, so each
  stands apart in a row of tabs. `build.py` warns (doesn't stop) when a favicon has another viewBox, a stroke
  under 1.8 units, a dot under r 2.5, no dark colours or `currentColor`. The three examples have new favicons.
  Pages need no change, but an old favicon now warns until it is redrawn.
- **Colours apart from the site's other guides** (design.md §11, Tool colours; SKILL.md step 5): a new guide's
  accent must be at least ΔE00 20 from every other guide's, in light and dark. `framework/tools/colour-distance.py`
  measures a candidate pair against a site, a page against the rest (`--page`), or every pair. On the CellGenIT
  site it finds two pairs under 20: nf-demultiplex-matfet and PaSTa, nf-scautoqc and nf-xenium.
- **Merging publishes** (SKILL.md, CellGenIT mode): a new page has `"public": true`, so its pull request shows
  it and the merge puts it live; `false` only for a page the user wants merged but not live yet. An agent still
  never switches an existing page from `false` to `true` unasked.

## 1.0.0 · 2026-12-09

From porting nf-larry and reviewing nf-scautoqc. All four pages now build from the core; from here the
version rules above apply.

- **Vertical map** (`LAYOUT.vertical`, design.md §3, §4). Steps run top to bottom in tour order, each with
  its number badge on a line and its card to the right; a step alongside another, or in another entry
  point only, takes a side lane (`lane`, `row`). Lines join badges: straight down, or across in the gap
  above the step they reach; a fork and its merge show steps that run at the same time. The input file's
  ports start the main line; a small input file sits in the card of the step that reads it. Stage bands
  run across; the legend closes the map. The tour is two halves, the map beside the step, and keeps one
  height whatever the step (a longer input view scrolls in its panel). nf-scautoqc and nf-autoannotate use it.
- **Vertical map, two inputs:** an input file with a `lane` sits above that lane, beside the other, and its
  wire runs down that lane (nf-autoannotate's reference and query). A line turns 25 px below the row it
  leaves, so between stages it stays in the upper band instead of crossing the next band's heading. A
  small input file that would cover its card's process line (or the lit-path tab) makes that row's cards
  taller and sits below the line. The legend calls it "a small input, read by that step".
- **A more compact vertical map:** step cards are 38 px tall (`cardH`, was 44), rows 64 apart (`rowH`, was 76)
  and stage headings 30 (`head`, was 34); the title and process line move with `cardH`. A line turns 5 px above
  the next row's cards, a stage band closes one gap below its last card, and a small input docked in a grown
  card sits 5 px under the process line, so all three follow the spacing. A page where two lines turn in one gap
  under a lit-path tab needs a wider gap: nf-scautoqc sets `rowH: 70`. Maps are 7–12% shorter (nf-larry 1,160 →
  1,024 px, nf-autoannotate 874 → 794, nf-scautoqc 956 → 904).
- **Vertical map with analysis modes:** the map shows one mode at a time, laid out again when the mode changes:
  only that mode's steps, in its tour's order, with its band labels (`byMode`) and its lines (`only`). A node can
  move per mode with `vByMode: {fetal: {lane: 1}}`, and an input file's rows can follow the mode (a getter on
  `rows`, reading `VMODE`). nf-demultiplex-matfet uses it.
- **Vertical map details:** a line from the input file to a side-lane step that opens its band crosses in the gap
  above the band, not through its heading; a band whose first row has a side-lane step with a chip gets 6 px more
  heading room, so the chip clears the band's label.
- **The overview lists every box:** a step with two boxes (nf-demultiplex-matfet's Pile up, the Results boxes)
  lists both under their own stage, with the step's number; each row opens its own box.
- **The homepage is built from the pages:** `build.py --site` fills the homepage template (now a template with two
  slots) with one card per page: name, kind and `summary` (new in `page.json`); the page's colours; its logo,
  drawn by its own `motifGlyph()` through `framework/tools/page-art.mjs` (run by Node) and styled by the core's
  and the page's CSS rules for the classes it uses, scoped to the card; and the date of its latest changelog
  entry. The homepage takes the core's colour tokens, so its dark theme now matches the pages'. Cards can no
  longer drift from their pages (nf-larry's still showed its old tree logo). Without Node the cards build without
  logos, with a warning.
- **Homepage layout:** two cards to a row, as before (the logo tile, kind, name, one sentence; the update date,
  GitHub and Open the guide under a line; the pipeline's colour down the edge), with no tagline, tags or step
  counts; no filter chips or search (four pipelines don't need them; `tags` is gone from `page.json`); "Write a
  guide for your pipeline" (the skill) as a slim strip under the cards instead of the empty "More pipelines" card;
  under it, a draft "How the pipelines fit together" map (inputs, alignment, the four pipelines, each a link),
  folded away until opened; its icon is redrawn as an input file whose lines branch to three pipelines.
- **The framework's own guide** (`guide/`, the front page of `cellgeni.github.io/pipeline-pages/`): a short page in the same format on how a page is
  made: a pipeline's code and the framework as inputs, six steps (read, ask, write; build, logo and colours,
  check), what every page holds and the sections a pipeline gets for what it needs explaining (each with an
  example page), and the page folder and built files as outputs, with a screenshot of nf-scautoqc. The
  homepage's "Write a guide" strip links to it with a "See how a page is made" pill beside Download the skill. It is not a pipeline, so `page.json` says `"listed": false` and it gets no
  card or map entry.
- **Its own repository, and one name:** the skill, the framework, the worked examples and the guide live in
  `cellgeni/pipeline-pages`, a Claude Code plugin (`/plugin marketplace add cellgeni/pipeline-pages`, then
  `/plugin install pipeline-pages@cellgeni`) with the skill zip on each release for claude.ai and any other
  agent that reads Agent Skills (`SKILL.md`; the description is within the format's 1024 characters, and
  SKILL.md's paths are relative to the folder it came in, so no agent-specific variable is needed). The same
  repository is a plugin for Codex, the ChatGPT desktop app and Antigravity too: a root `plugin.json` in the
  open Agent Plugins format, and the `cellgeni` marketplace in `.agents/plugins/marketplace.json`. The skill is
  renamed **pipeline-pages** (it was pipeline-docs-page): `skills/pipeline-pages/`, `pipeline-pages.zip`. It
  has two modes: in a checkout of a site with `"pr": true` in `site.json` (CellGenIT's) it adds the page
  through a pull request; anywhere else it makes one standalone page.
- **Sites, and neutral defaults** (`site.json`, PAGE-API): the core no longer writes CellGenIT's breadcrumb or
  the Sanger team line into every page. A folder with a `site.json` beside `pages/` is a site, and gives its
  pages their breadcrumb home and footer team (a page's own `page.json` still wins); a page outside a site has
  neither. Only a folder directly in `pages/` is in a site, so a page elsewhere never picks up a `site.json`
  two folders up (the guide inside the CellGenIT site's submodule stays unbranded). The CellGenIT pages are unchanged: the four pipeline pages and the homepage match their earlier
  screenshots pixel for pixel, at both widths and in both themes. First step of `SPLIT-PLAN.md`.
- **The site's mark in the breadcrumb:** `home` may carry an `icon`, an SVG string drawn at 18 px before the
  home name, so every guide shows the site's logo on its way back to the homepage (CellGenIT's dot grid). A
  site.json `home.icon` that isn't an SVG stops the build.
- **`build.py --site <root>`** replaces `--all`: every page under `<root>/pages/`, then the homepage that
  `site.json` names, into `<root>/dist/`. `--all` assumed the framework sat beside `pages/`; after the split it is
  a submodule of the site. A single page in a site now builds into the site's `dist/` (else `./dist/`, as before).
  `package-skill.py` takes the worked examples from `examples/` when there is one, else `pages/`.
- **Publishing a site** (`build.py --site . --public -o <folder>`): only the pages with `"public": true`, and a
  homepage whose cards list only them; on its map a pipeline without a published guide stays in place, dashed,
  "guide to come". Every relative link on the homepage and in each page's header must lead to a published file,
  or the build fails. With `--site`, `-o` is the output folder. The CellGenIT site deploys with
  `.github/workflows/pages.yml`: public pages on a push to `main`, every page checked on a pull request.
- **The skill's two modes** (SKILL.md): in a checkout of the CellGenIT site (`site.json` with `"pr": true`) it
  builds with the site's pinned framework, writes `pages/<pipeline>/`, builds the whole site, and ends in a
  branch (`guide/<pipeline>`) and a pull request, asking before it pushes; it never merges or makes a page
  public. Anywhere else it makes one standalone page in a folder the user picks, with no git changes and no
  CellGenIT branding.
- **Pages without Run it:** the `run` slot is optional; the core skips the command builder when a page has no
  slot (`RUN` still numbers the steps). An `image` peek of an inline asset no longer loads lazily, so it shows
  in full-page screenshots.
- **No tagline:** a page's hero is its name, the repository description as the subtitle, and the lede; the
  `.tagline` rules are gone from `core.css`, the line from `design.md`, and the field from `page.json`.
- **A tighter hero:** the logo beside it is 236 px wide (was 270), so it no longer stands taller than the text and
  leaves a gap above the story; less padding under the hero (22 px, was 30). On nf-scautoqc the gap above the
  story goes from 81 to 39 px, on the others to 22–34 px.
- **The tour keeps one height** in both layouts: the tallest step sets it, measured again on resize; nothing
  inside it scrolls. Beside the vertical map the scene is drawn at 90 % width, to leave the text room.
- **Step dots:** a step with parts is a capsule with a segment per part (the current one filled; a segment
  opens its part); the overview is a list icon; an input view keeps its step's dot.
- **Footer:** one line: the page, the team ("Cellular Genomics Informatics, Wellcome Sanger Institute"
  by default) and the credit on the left; the framework version and what the page describes on the right.
  `sources` is no longer shown.
- **Input files say they open:** an input file has a "format ›" button in its corner, a small file in a
  card ends in "›" and sits on the card's bottom-right edge, clear of the title; the legend says "click it
  for its format".
- **Steps outside the default run** (another entry point only) have round-dot borders, not dashes: cards,
  their stacks, badges, chips, the legend, the step map, the overview list and the tour dots.
- **The overview previews a step's path:** on the tour's overview the lines are half strength, and pointing
  at a step (on the map or in the overview list) lights its path until the pointer leaves.
- **A picture of an output:** a peek may be `{image: {src, alt}}`, and `page.json` `assets` with `inline: true`
  builds an image into the page (`PD_ASSETS`), so it stays one file. `colsLab` renames an output's "Columns"
  heading. nf-larry shows its HTML report this way: a screenshot from the report's mock tests.
- **Setup bar in the core:** `.setup-bar` (a switch for a page's own state: `.grp` › label + `.seg`, an optional
  `.state`) moved from nf-scautoqc's `ext.css` into `core.css`, now that nf-larry's thresholds explorer uses one
  too (its LARRY v1 / LARRYv2 switch). Nothing changes for nf-scautoqc.
- **Phones** (≤ 700 px, design.md §3): the tour leads with the step, the map folded behind "Show the map"
  and the card as tall as its step; What you get stacks the file list above the file (picking one scrolls
  to it) and tables of names put each description under its name; Run it shows the entry points and the
  command, not the builder; Find anything drops its map; the header drops the paper links (no more
  sideways scroll); the AnnData printout is smaller and breaks keys only where it must; the "Which mode?"
  scale scrolls sideways. File names in the tree break after a dot, underscore or slash. The checks
  unfold the map while they measure, so they pass at phone width too. Pages are 35–40 % shorter on a phone.
  Then: Back / Next in a bar at the bottom of the screen (tour and explorers), a sideways swipe to change
  step, finger-sized dots, an Enlarge button on every picture (scene, hero story, map, plots) that opens it
  readable and scrollable, and Find anything's descriptions wrap. `render.mjs --viewport` captures only
  the screen.
- **What you get, a list that looks scrollable:** when the file list is taller than its box, it fades out at
  the edge with more beyond it (bottom, then top as well once scrolled), so it reads as scrollable.
- **What you get, readable names:** a name's leading placeholders are drawn quieter, ×N marks a
  repeating folder once instead of every file in it, and a page may give `OUTPUT_NAMES` to show example
  names (`my_run.sample1.annotated.h5ad`) with a key above the tree (nf-autoannotate).
- **Run it's step map, second shade:** a step with `altLines` draws its lines in a lighter accent, under
  the others, so a fan-out (nf-autoannotate's query, to three tools) reads apart from the lines it crosses.
- **Checks:** `render.mjs` answers a missing file with a clean 404 instead of crashing (the homepage asks
  for one).
- **Run it's options scroll** in their own column on wide screens (at most 520 px, or 70 % of the window),
  with the group names kept on top and the bottom faded while more is below; the command stays beside them.
- **Find anything:** the "N flags … Read from" line no longer breaks inside the file names.
- **Docs:** the page API moved from `README.md` to `PAGE-API.md`; `README.md` is now a plain introduction
  (what a page shows, what to trust, how to make and preview one).
- **Dark theme: Slate.** Cooler neutrals with layers that separate (page, cards, bands and scene panels each
  a step lighter), and a deeper shadow. Chosen from four rendered options; all pass AA. The tour nav is a fixed three-column row, so the dots never move when the
  buttons' words change.
- **The rule is a line, not a card:** under the step's text (and an explorer frame's), marked "Rule".
- **Numbers belong to the default run.** Its steps are 1…n; a step only another entry point runs comes
  after, marked by that entry (S1, S2), with a gap before its dots in the tour and "Step S1 · `-entry
  subset` only" above its text. Run it's chips and step list, and What you get's "Made by", use the same.
- **The tour opens on the whole pipeline:** the map with nothing faded, and the steps listed by stage, each
  a link. Start goes to step 1; the first (square) dot comes back. `OVERVIEW = {t, p}` sets its words.
- **Run it** (vertical pages) opens with one band: the entry points as a list, a step map (every step's
  number and name on the tour map's lines, in a card, the chosen entry's steps lit; it replaces the chips), and
  what the entry is for, with "Show on the tour map". Options and the command sit below.
- **Deep dives as topics:** explorers given a `topic` share one "Inside the pipeline" section (`data-pd=
  "inside"`): a segmented bar picks one, in tour order, each headed by its step's name, and the tour step
  links to it ("Go deeper").
- **Tidier lines** on the vertical map: a line changing lanes turns in the latest row gap where both lanes
  are clear (no long detours), and two lines turning in one gap run side by side.
- **Find anything** lists the flags, under the step that reads them, beside a small map (click a step for
  its flags); a flag opens in place. Columns, files and steps are still found by search, each linking to
  where the page explains it (or opening in place when nothing does). The kind filters and `FIND_KINDS` are
  gone.
- **Back to the homepage.** The header starts with a breadcrumb, "CellGenIT pipelines / nf-…", linking to
  `index.html` (`home` in `page.json` changes it; `false` hides it). `build.py --all` copies
  `homepage/index.html` next to the pages.
- **Lit path:** everything off the selected step's path fades well back (boxes 35 %, wires 25 %).
- **Arrowheads** are a fixed 8 px and stop 4 px short of the box (wires end `GAP` = 6 px away), whatever
  the wire's width; a focused box shows focus on its own outline, not a ring that runs into the wires.
- **Mode explorer in the core.** `pdExplorer(id, {modes, first, label, kit, check})` fills a
  `data-pd="explorer:<id>"` slot with tabs, scene, rule box, frame text and Back / Next / dots, and adds
  every frame to the checks. `build.py` accepts `explorer:<id>` slots and stops if `ext.js` never calls
  `pdExplorer("<id>"`.
- **Port wires.** A file row with `own: true` is left off the bus; a wire from `"node.port"` starts at that
  port (nf-larry's restart files, drawn while their step is selected).
- **Routes:** `ROUTE_KIT` adds `ortho(points)` (a rounded right-angled path), `portPoint` and `NW`.
- **Legend:** `LAYOUT.legendBand` puts it in another band, `LAYOUT.legendCols` in columns.
- **Run it:** `-profile` is in the command only when ticked; the default profile needs no flag.
- **What you get:** long paths in the file list break after a `/`, not mid-word. In the give / run / get
  card, a file name in "You get" no longer wraps, and its note moves to the next line when it doesn't fit.
- **What you get is a tree.** Folders open and close; every row keeps the caret's column, so siblings line
  up; the tree scrolls on its own when long. Each file has an icon for its type (h5ad drawn as AnnData's
  layout, h5, table, image, pickle, html, json, fastq); names with a per-item placeholder are marked ×N.
- **Peeks:** an output may show what the reader sees on opening it: an AnnData object as Python prints it
  (keys to click, with dtype and example values; `adata.obs` and `adata.var` views), a data frame (a `...`
  row when there are more), a plot drawn again with parts to click (a long row of panels scrolls), or a
  folder's contents.

**Migrating from 0.4.0:** a page with its own mode explorer moves it to `pdExplorer` (nf-scautoqc: its
`.qx` markup became `<div data-pd="explorer:qx"></div>`, and its `.qx` rules left `ext.css`). A
`.givget .out-file code { white-space: nowrap; }` rule in a page's `ext.css` can go.

Pages built: nf-demultiplex-matfet, nf-scautoqc, nf-autoannotate, nf-larry.

## 0.4.0 · 2026-12-02

From porting nf-autoannotate. Every addition is optional; no page needs editing.

- **Steps that follow the builder.** A `RUN` entry may give `live()`, the boxes that run with the builder's
  current choices; its step chips and the command's step list update as options change (nf-autoannotate:
  `--tools`, pretrained models, `--merge_annotations`).
- **A default workflow without the mode flag.** `entry: null` leaves `-entry` out of the command; `entry`
  may also give the flag's value when it differs from the id.
- **Per-entry defaults stay until the reader edits.** `vBy` now applies until the reader changes the value
  (it used to apply whenever the value equalled the base default, so a dropdown could not be set back).
  Works for dropdowns too.
- **Legend:** `dashFile`, an input file outside the usual run.
- **Command builder:** the flag column is as wide as the longest flag offered (never narrower than before),
  and the value column gives up width to the hints when it is.
- **What you get:** a column table's last column wraps (long descriptions were cut off).

Pages built: nf-demultiplex-matfet, nf-scautoqc, nf-autoannotate. Not yet: nf-larry (a 0.2.0 copy).

## 0.3.0 · 2026-12-02

The first shared core. Before this, every page was a copy of a template, edited by hand.

- **Core and build.** `src/core.js`, `src/core.css` and `src/lib.js` draw the header, the map and tour,
  What you get, Run it, Which mode?, Find anything, the footer and the theme toggle from a page's data.
  `build.py` joins them with a page folder into one HTML file and stops on a duplicate top-level name.
  The page API is in `README.md`.
- **Header and footer from `page.json`.** GitHub button, a **Docs** button for the pipeline's docs site
  (`docs`), then Paper / Method links, then the theme toggle. The footer adds a stamp: the framework
  version and the pipeline version the page describes.
- **Fixed section order** (design.md §3): intro → Which mode? → tour → What you get → Run it → deep
  dives → Find anything.
- **Find anything** is in the core and optional (on when the page has an `INDEX`).
- **Subject colour:** optional `--subj`, `--subj-2`, `--subj-soft` tokens, set in `page.json`.
- From nf-demultiplex-matfet: analysis modes (one tour per mode, mode bars, Which mode?), per-mode band
  labels and box sub-lines, wires shown in one mode only, custom wire routes.
- From nf-scautoqc: page-wide state with `pdRedraw()` (its input setup), wires shown only while one step is
  selected (`onlyStep`), small input files with their own wires, options hidden by the page's state
  (`when`, `reveal`), `FRAME_VARIANTS` and `CHECK_FRAMES` for the checks.
- Equalised: map chips use one width rule; the "Method" link always uses the open-book icon; glossary
  terms are never underlined inside code or tables.
- Checks: `checks/render.mjs` opens a built page in headless Chrome, reports errors, runs `check.js` in
  light and dark and takes screenshots.

Pages built: nf-demultiplex-matfet, nf-scautoqc. Not yet: nf-autoannotate, nf-larry (still on 0.2.0 copies).

## 0.2.0 · 2026-11-25 (recorded afterwards)

The template as of 2026-11-25, copied into each page. Added step numbers on the map's boxes, lit-path tabs
("feeds in →", "→ uses it"), input views (click an input file for its format), folded files and resources,
the glossary, What you get, and the Run it command builder after it.

## 0.1.0 · 2026-10-21 (recorded afterwards)

The first template: a compact map of every step beside a step-by-step tour with small animated scenes, run
modes with a command builder, the operation motif and the tool's accent / gold colour pair, light and dark.
