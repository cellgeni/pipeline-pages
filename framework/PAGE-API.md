# Page API

The technical reference for building a page: which files a page folder has, every value the core reads from
them, the slots in `body.html`, and how a page extends the core. For what the framework is and what a page
shows, start with [`README.md`](README.md); for the rules a page follows, [`design.md`](design.md); for what
changed, [`CHANGELOG.md`](CHANGELOG.md) (the current version is in [`VERSION`](VERSION)).

```bash
python3 framework/build.py pages/nf-scautoqc          # -> dist/nf-scautoqc.html
python3 framework/build.py --site .                    # a site: every page, then its homepage
python3 framework/build.py --site . --public -o _site  # what GitHub Pages publishes; fails on a broken relative link
node framework/checks/render.mjs dist/nf-scautoqc.html # errors + checks in light and dark (Chrome, Node 22+)
node framework/checks/check-geometry.js dist/nf-scautoqc.html   # no Chrome: estimates only
```

Python 3.8+ and Node 22+, standard library only. Edit the files under `pages/` and `framework/src/`, never
the built HTML.

## A page folder

```
pages/<pipeline>/
├── page.json      # identity, links, colours, favicon, what it describes, public flag
├── body.html      # hero, intro, section heads, and slots where the core puts its sections
├── scenes.js      # the drawings: one scene per step or input, the intro story, the motif
├── content.js     # the data: config, map, chapters, inputs, glossary, run modes, outputs, index
├── ext.js         # optional: the page's own sections and behaviour
├── ext.css        # optional: styles for the page's own classes
└── CHANGELOG.md   # dated entries: what the page describes, which framework built it
```

The build joins the scripts in this order, as one script: `lib.js` → `scenes.js` → `content.js` →
`core.js` → `ext.js`. So scenes and content can use the helpers in `lib.js` (`kit`, `rng`, `f1`, `esc`,
`fmt`, …), `ext.js` can use everything in the core, and functions in content may call core functions
(`has`, `nodeById`, `setPageMode`, …) because they only run later. A top-level name may be declared only
once across all of them; the build stops on a duplicate unless `page.json` lists it in `"overrides"`.

### page.json

| Key | | |
|---|---|---|
| `id`, `name` | required | file name and title, e.g. `nf-scautoqc` |
| `description` | required | the `<meta name="description">` |
| `repo` | required | GitHub URL: the header's GitHub button |
| `docs` | | the pipeline's docs site (parameters and usage): the header's **Docs** button; leave `""` until it exists |
| `home` | | the breadcrumb back to the homepage: `{href, name, icon?}` (`href` defaults to `index.html`; `icon`, an SVG string, sits before the name at 18 px); else the site's; `false` hides it. A page on its own has none |
| `links` | | more header buttons: `[{kind, href, title, word?}]`, kind `paper` · `method` · `docs` · `orcid` · `link` |
| `describes` | | the pipeline version the page describes, e.g. `nf-scautoqc, branch main (2026-11)`; stamped in the footer and a `<meta>` |
| `public` | | `true` to publish on GitHub Pages: `build.py --site . --public` builds only these, and a homepage listing only them; a page is built and checked either way |
| `area`, `kind`, `summary` | | for the homepage card: the eyebrow (`kind`) and one sentence on what the pipeline does (`summary`; else `description`); `area` labels the pipeline on the homepage map. `build.py --site` builds the card from these, the page's `colors`, its logo (`motifGlyph()` in `scenes.js`, read by Node through `framework/tools/page-art.mjs` and styled by the core's and `ext.css`'s rules for the classes it uses) and its latest `CHANGELOG.md` date |
| `listed` | | `false` keeps a page off the homepage (no card, no map entry); for a page that isn't a pipeline, like the framework's own guide |
| `credit`, `team` | | the footer line; `team` defaults to the site's, and a page on its own has none (`sources` is no longer shown) |
| `colors` | | `{light: {...}, dark: {...}}` with only `accent`, `accent-2`, `accent-soft`, `gold`, `gold-soft`, `subj`, `subj-2`, `subj-soft` |
| `favicon` | | an SVG string, drawn for 16 px: 32×32 viewBox, dark colours under `prefers-color-scheme` (design.md §11, Favicon); the build warns otherwise |
| `overrides` | | top-level names the page redeclares on purpose |
| `assets` | | files a page uses: `[{src, as, inline}]`, `src` in the page folder. `inline: true` (images) puts the file in the page as a data URI, `PD_ASSETS[as]`, so the page stays one file (nf-larry's report screenshot); otherwise it is copied beside the built page |

### site.json

A folder of pages is a **site** when it has a `site.json` beside `pages/`: `<site>/site.json`, `<site>/pages/<id>/`.
The build reads it for every page in the site; a page outside a site gets no breadcrumb and no team line.

| Key | |
|---|---|
| `name` | the site's name |
| `home` | every page's breadcrumb, `{href, name, icon?}`, unless a page sets its own `home`; `icon` is the site's mark, an SVG string |
| `team` | every page's footer team, unless a page sets its own |
| `homepage` | the homepage template, filled from the pages' cards |
| `pr` | `true`: the skill works on a branch and opens a pull request (the CellGenIT site) |

Any other key stops the build. The CellGenIT site's:

```json
{"name": "CellGenIT pipelines", "home": {"href": "index.html", "name": "CellGenIT pipelines"},
 "team": "Cellular Genomics Informatics, Wellcome Sanger Institute", "homepage": "homepage/index.html", "pr": true}
```

### body.html

Everything between the header and the footer, which the core writes from `page.json`. Hand-written: the
hero, the intro story's `<svg id="journey">` (filled by `journeySvg()`), the give / run / get card, every
section's `.sec-head`, and any deep-dive sections. The core's sections go where a slot says, in the order
of `design.md` §3:

```html
<section id="which">…sec-head…<div data-pd="which"></div></section>     <!-- only with analysis modes -->
<section id="tour-section">…<div data-pd="tour"></div></section>
<section id="outputs">…<div data-pd="outputs"></div></section>
<section id="modes">…<div data-pd="run"></div></section>              <!-- optional: without it, no command builder -->
<!-- deep dives: the page's own sections; the explorers as topics of one section -->
<section id="inside">…sec-head…<div data-pd="inside"></div></section>          <!-- pdExplorer(…, {topic}) in ext.js -->
<section id="thresholds">…sec-head…<div data-pd="explorer:tx"></div></section>  <!-- pdExplorer("tx", …) in ext.js -->
<section id="find">…<div data-pd="find"></div></section>                <!-- only with an INDEX -->
```

A page may put its own markup inside a section, before the slot (nf-scautoqc's input setup bar: a `.setup-bar`, styled by the core, which nf-larry's thresholds explorer also uses; with `.grp` › label + `.seg` and an optional `.state`). A slot
whose data is missing (`which` without `WHICH`, `find` without `INDEX`) stays empty.

## What the core reads

Required in `content.js` (or `scenes.js`): `CONFIG`, `STAGES`, `NODES`, `WIRES`, `CHAPTERS`, `RUN`, `OPTS`,
`OUTPUTS`. Everything else is optional. A field written as a function is called with the page's current
analysis mode (`pv`), so text can follow the mode, or the page's own state (nf-scautoqc's input setup).

### Config

```js
const CONFIG = {
  run: "nextflow run cellgeni/nf-scautoqc -r main",   // the command's first line
  modeFlag: "-entry",               // how a run mode is chosen (`--mode` for analysis modes); omit if none
  cmd: {indent: 2, order: ["profile", "mode", "body", "resume"]},   // command layout (these are the defaults)
  validatedNote: "…",               // after "differs from the validated X;" when an option has `validated`
  whenNote: () => "Not used with your input setup (…)",   // heads the list of options hidden by `when`
  findSources: "<code>main.nf</code> …",   // Find anything: "N entries · read from …"
  retries: "…",                     // Find anything: a process's Retries row
  findQmLabel: "QC mode",           // Find anything: the label before an entry's `qm`
};
const ANALYSIS_MODES = ["pregnancy", "fetal"];   // optional: modes for different data; each gets its own tour
const CHIPS = {qc: "GMM · CellTypist"};          // optional: a node's `chip` key → its label
```

### The map (§4)

```js
const STAGES = [{t: "Per sample", s: "× N jobs, in parallel", stack: true,
                 byMode: {fetal: ["Per batch", "× batches", true]}}];      // bands, left to right
const LAYOUT = {rows: [60, 130, 200, 270], mapH: 344, rowTop: 62, rowGap: 38, sheetPad: 40,
                miniH: 24, busDx: 14, legendY: 58, legendRow: 22, legendCompact: false,
                legendBand: NSTAGE - 1, legendCols: 1};  // the defaults; legendBand: which band holds the legend
const NODES = [
  {id: "sheet", c: 0, r: 0, kind: "file", t: "samples.csv", s: "--SAMPLEFILE", findName: "Sample sheet",
   rows: [{k: "path_to_starsolo", n: "recommended", port: "ss"}, {k: "…", n: "…", port: "x", opt: true}, {k: "…", n: "…", off: true},
          {k: "pkl_*", n: "restarts only", port: "pkl", own: true}]},   // own: wired by WIRES ("sheet.pkl"), not the bus
  {id: "meta", c: 0, y: 352, kind: "file", mini: true, t: "--metadata", s: "…", feeds: "fin", feedIn: 34, feedTurn: -17, opt: true},
  {id: "gather", c: 1, r: 0, stack: true, t: "Gather matrices", s: "GATHER_MATRICES", chip: "qc"},
  {id: "subset", c: 1, r: 3, stack: true, t: "Manual subset", s: "…", dashed: true, modes: ["fetal"], sByMode: {…}},
];
const WIRES = [
  {a: "runqc", b: "pool", o: {in: 14}},            // o: out / in (px from the box top), dx (nudge the turn)
  {a: "subset", b: "dbl", side: "L", onlyStep: "subset"},   // side: loop round in the same column
  {a: "sex", b: "distance", only: "fetal", dash: true},     // only: shown in one analysis mode
  {a: "souporcell", b: "distance", route: myRoute},          // route(A, B, kit): a path no rule fits
  {a: "sheet.pkl", b: "qc", dash: true, onlyStep: "qc"},     // a port's own wire: "node.port"
];
const CHEVRONS = [{a: "gather", b: "runqc"}, {a: "pool", b: "finb", onlyStep: "subset"}];
const BUS = [{from: "sheet", to: [["gather", null], ["cellsnp", "fetal"]], dx: 9}];   // a file's ports → one bus
const LEGEND = {wire: "…", dashWire: "…", deck: "…", box: "…", file: "…", dashFile: "…", dashBox: "…", chev: "…"};
```

**Vertical map** (`LAYOUT.vertical: {}`; options `width`, `x0`, `laneW`, `rowH`, `head`, `sheetW`,
`legendCols`, `cardH`; `rowH` 64, `head` 30 and `cardH` 38 by default; lines turn 5 px above the next row's
cards, so keep `rowH − cardH` at 26 or more, and about 32 where two lines turn in one gap under a lit-path tab,
as on nf-scautoqc): steps are placed by tour order, so `c` only names the stage band and `r` / `y` are not read.
With analysis modes (`ANALYSIS_MODES`) the vertical map shows one mode at a time: only the steps whose `modes`
include it, in that mode's tour order, with only its wires (`only`) and bus targets; it is laid out again when the
mode changes. `vByMode: {<mode>: {lane}}` moves a node per mode; a file's `rows` may be a getter that reads `VMODE`
(nf-demultiplex-matfet's samplesheet and reference files).
A node may give `lane` (0 is the main line; 1 a side lane), `row` (a node id to share its row, or a number),
`vs` (a shorter process line for a narrow card), `dock: false` (keep a small input file out of its
step's card) and `altLines: true` (Run it's step map draws the lines leaving this step in a second shade,
under the others, so one step's fan-out stays apart from the lines it crosses: nf-autoannotate's Validate query). An input file may give `lane`: files with a lane sit side by side above their lanes, and a
wire from one (`{a: "ref", b: "vref"}`) runs from its port down its lane (nf-autoannotate's reference
and query). A wire or chevron may give `vfrom: "side"` (leave from the card's right edge, to avoid
another line's turn) or `vroute(A, B, {vBadge, ortho, VL, NH, r})`. `CHEVRONS` are lines like `WIRES`.

A `route` gets `kit` = `ROUTE_KIT`: `nodeById`, `portPoint(node, port)`, `elbow`, `ortho(points)` (a
rounded right-angled path through the points), `turnX`, `f1`, `R`, `GAP`, `NH`, `NW`, `DECK`, `bx`, `BW`.
The tour opens on an overview of the whole pipeline (the steps by stage, the map unfaded); `OVERVIEW = {t, p}`
(optional) sets its heading and sentence. Lines on the vertical map are routed by the core: each turns in
the latest row gap where both lanes are clear, 25 px below the row it leaves, 6 px from another line
turning there. A row whose small input file would crowd its card's process line grows to hold it.

Step numbers: the default run (`RUN[0]`, or the mode's own entry) is numbered 1…n; a step that only
another entry point runs comes after, labelled by the entry's initial (`S1`). Keep one box per step, so an
entry's own steps get a label each.

`r` picks a row from `LAYOUT.rows`; `y` / `h` place a box by hand. `onlyStep` draws a wire, chevron or
small file's wire only while that step is selected. A page-wide state that changes the map (rows,
ports) changes the data and calls `pdRedraw()`.

### The tour (§5, §6)

```js
const CHAPTERS = [
  {short: "Gather", nodes: ["gather"], tag: "per sample, in parallel", mode: "fetal",   // mode: only in that tour
   t: "…", p: "…", tags: [["tool", "scanpy"], ["opt", "--ss_out GeneFull"]],
   io: [["Runs", "…"], ["Reads", "…"], ["Writes", "…"], ["Resources", "1 CPU · 8 GB"]],
   why: "…", rule: "…", scene: sceneGather,
   parts: [{label: "Measure", t: "…", scene: sceneMetrics}, {label: "Decide", nodes: ["x"], …}]},
];
const INPUTS = {sheet: {flag: "<code>--SAMPLEFILE</code>", t: "samples.csv", p: "…", head: [...], rows: [[...]],
                        note: "…", example: "…", exampleLab: "…", rule: "…", scene: sceneSheet}};
const GLOSSARY = [[/\bScrublet\b/, "A tool that scores …"]];
```

A chapter whose `parts` own different boxes becomes one step per part (`splitShort`, `splitTag`).
Clicking an input file on the map opens its `INPUTS` entry.

### What you get, Run it, Which mode? (§8, §4, §7)

```js
const OUTPUTS = [{p: "scautoqc_integrated.h5ad", first: true, by: ["integ"], h: "…",
                  cols: [["X_scvi", "…"]], valsOf: "stringent_doublet", vals: [["True", "…"]],
                  madeBy: "…", more: "…", kind: "h5ad",       // kind: only when the extension doesn't say
                  peek: {note: "Example run; counts made up", adata: {n_obs: 21612, n_vars: 36601, obs: […], var: […], obsm: […]},
                         about: {sampleID: "…", "obsm:X_scvi": "…"}}}];   // or {modeA: [...], modeB: [...]} with analysis modes
const RUN = [{id: "all", nodes: ["sheet", "gather", …], order: ["subset", "dbl"], t: "…", p: "…",
              need: "…", warn: "…", entry: null, live: () => [...]}];   // entry points; with analysis modes, one per mode, same ids
const OPTS = [{g: "QC", f: "--qc_mode", t: "sel", vals: ["original", "multires"], nodes: ["runqc"],
               h: m => "…", on: true, req: m => …, dis: bd => "reason" | "", bad: v => "message" | false,
               only: ["after_qc"], always: true, when: m => …, vBy: {subset: "samples.txt"},
               validated: "1", reveal: () => …}];
const RUN_NOTE = "…";                               // optional callout under the command
const WHICH = {viewBox: "0 0 1240 150", label: "…", scale: () => svg, cards: {mode: [[k, v]]}, src: "…"};
```

`-profile` (an option with `f: "-profile"`) goes into the command only when it is ticked; the profile
Nextflow picks by default needs no flag. An option is offered when a step that reads it runs (`nodes`), the entry is in `only`, or it is `always`;
and, with `when`, when the page's state uses it. `reveal` switches that state when Find anything asks for
an option it hides. `vBy` gives an entry its own default value until the reader edits it.

An entry's `nodes` are everything it can run. When what actually runs depends on the options (which tools,
whether a pretrained model is given), `live()` returns the boxes that run with the builder's current values
(read them from `bd.o[flag]`: `{on, v, touched}`), and the step chips and the command's step list follow it
(nf-autoannotate's `runState`). `entry: null` is a default workflow run without `CONFIG.modeFlag`; a string
`entry` is the flag's value when it isn't the id. `req(m)`, `h(m)`, `dis(bd)` and `bad(value)` may read the
builder's state the same way.

`colsLab` renames the heading over `cols` (default "Columns"; nf-larry's report lists its sections there).
`p` is the path under the results folder: `a/b.csv`, a folder `a/`, or files read together `a/b.tsv, c.txt`.
The core draws the list as a tree, so a folder needs no entry of its own unless it has something to say.
`OUTPUT_NAMES = {"<sample_id>": {as: "sample1", is: "a query's sample ID"}, …}` (optional) shows What you get with
example names in place of the placeholders (tree, file heading, the peek's read line) and a key above the
tree; ×N still follows the placeholders.
A `peek` is one of `{adata: {n_obs, n_vars, obs, var, uns, obsm, varm, layers, obsp, varp, heads, extra}}`
(keys in each slot; `about` explains keys by name or `slot:name`, and the columns table's names count too;
`heads: {obs, var}` each `{index, cols: [[name, dtype, [values], note]]}` adds the `adata.obs` / `adata.var`
views and a clicked key's dtype and values; `extra` is a line under the object),
`{table: {cols, rows, shape}}` (a `...` row when `shape` has more rows),
`{plot: {svg: () => svg, viewBox, alt, wide, spots: [{t, p, x, y, w, h}]}}` (`wide`: the width in px of a
long row of panels, which scrolls),
`{ls: [[name, what], …]}`, `{text: html}` or `{image: {src, alt}}` (a picture of the file, such as a screenshot of an HTML report: `src` is an inline asset's
`as` name, or a URL), plus `note` (what the example is; say what is made up),
`lab` and `code` (the line that opens it; read from the type by default, e.g. `ad.read_h5ad("…")`).

### Find anything (§10)

```js
const INDEX = [{k: "flag", lit: "--qc_mode", m: "…", def: "original", vals: "original · multires",
                grp: "QC", sets: ["runqc"], uses: ["fin"], src: "nextflow.config"}];
```

The list shows the flags, grouped under the first step (tour order) in `sets` (else `uses`); a flag with no
step goes under "The whole run", one read by an input file under "Inputs". Columns, files and processes are
found by search and link to where the page explains them: a column to the output whose columns or peek
hold it (or to an input's format when an input makes it), a file to its output, a process to its step.

Entries also take `more`, `slot`, `dir`, `qm`, `res`, `warn`, `also` (extra search words). Text uses
`backticks` for literals.

### Drawings (scenes.js)

`scene` functions return SVG for the 560 × 330 scene. Also read if present: `journeySvg()` (the intro
story), `motifGlyph(below)` (the small operation motif: section heads, empty states, header when there is
no logo), `motifMark()` (the large one beside the hero) and `brandMark()` (a logo for the header).

## Extending a page (ext.js, ext.css)

An extension may add sections in the deep-dive slot, scenes, kit objects and styles for its own classes.
It doesn't restyle core components or change shared tokens (only the identity tokens in `page.json`).
When a second page needs the same extension, it moves into the core.

| Hook | |
|---|---|
| `PD_HOOKS.step.push((chapter, part, input) => …)` | after a tour step or input view is drawn |
| `PD_HOOKS.mode.push(mode => …)` | after the analysis mode changes |
| `PD_HOOKS.redraw.push(() => …)` | after `pdRedraw()` |
| `pdRedraw()` | after a page-wide state change: redraws the maps, the current view, outputs and the builder |
| `FRAME_VARIANTS.push({name, apply})` | a page state the checks walk every tour view in |
| `CHECK_FRAMES.push({name, show, svg})` | an extra view for the checks (a drawing outside the tour) |
| `pdExplorer(id, {modes, first, label, kit, check, topic})` | a mode explorer (design.md §9): with `topic: {step, t, p, n}` it is a topic of the `inside` slot (ordered by its step, then `n`; `p` is its intro); without, it fills the `explorer:<id>` slot |

`pdExplorer` fills the slot with tabs, a scene, Back / Next / dots above the frame's text and its rule line, and
registers every frame with the checks (named `<check> <mode>, frame n`). `modes` is
`{key: {name, blurb, frames: [{t, p: () => html, kv: [[label, html]], rule, scene: K => svg}]}}` (`name`
defaults to the key); `first` is the key
shown first; `kit` is the `kit(P)` the scenes draw with; `label` names the tabs for screen readers. It
returns `show(mode, frame)`.

Core globals an extension can use: `$`, `pageMode`, `setPageMode`, `goStep`, `nodeById`, `ruleMarkup`,
`gloss`, `copyText`, `kit`, `esc`, `fmt`, `escH`, `pdExplorer`.

## Changing the core

Change `src/`, rebuild every page (`build.py --site .` in each site), run the checks on each, bump `VERSION` and add an
entry to `CHANGELOG.md`. While the version is 0.x a minor bump may need page edits; from 1.0.0, a major
bump does, and its entry says how to migrate.
