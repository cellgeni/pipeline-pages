/* ────────────────────────────────────────────────────────────
   The framework's own guide: how a pipeline page is made, as a pipeline of six steps. Values from this
   repository: skills/pipeline-docs-page/SKILL.md (the workflow), framework/design.md (§1 interview, §11 identity),
   framework/build.py, framework/checks/check.js and render.mjs, framework/PAGE-API.md. The excerpts in What you
   get are from pages/nf-scautoqc/, trimmed. Update them here when those change.
   ──────────────────────────────────────────────────────────── */
const CONFIG = {
  run: "python3 framework/build.py",   // no Run it section on this page; RUN numbers the steps
};

/* ───────────── Map data (§4) ─────────────
   One line, top to bottom: three steps with Claude, then three that build, style and check the page. The
   framework's core is a small input in the Build card. */
const STAGES = [
  {t: "Inputs", s: "a pipeline's code, and the framework"},
  {t: "With Claude", s: "the pipeline-docs-page skill"},
  {t: "Build and check", s: "Python, and Chrome without a window"},
];
const LAYOUT = {vertical: {}, rowTop: 62, rowGap: 22, sheetPad: 12};

const NODES = [
  {id: "repo", c: 0, kind: "file", t: "pipeline repository", s: "read, never changed", findName: "Pipeline repository",
   rows: [{k: "main.nf, workflows/", n: "the steps", port: "wf"},
          {k: "nextflow.config, conf/", n: "defaults", port: "cfg"},
          {k: "modules/, bin/", n: "what each runs", port: "bin"},
          {k: "README.md, docs/", n: "what it's for"}]},
  {id: "core", c: 0, kind: "file", mini: true, feeds: "build", t: "framework/src", s: "the shared core", findName: "The framework's core"},
  {id: "read",     c: 1, t: "Read the pipeline", s: "SKILL.md, step 1"},
  {id: "ask",      c: 1, t: "Ask you", s: "design.md §1"},
  {id: "write",    c: 1, t: "Write the page folder", s: "pages/<pipeline>/"},
  {id: "build",    c: 2, t: "Build one file", s: "build.py"},
  {id: "identity", c: 2, t: "Logo and colours", s: "tools/compare.html"},
  {id: "check",    c: 2, t: "Check every view", s: "render.mjs, check.js"},
];
const CHEVRONS = [];
const WIRES = [
  {a: "read", b: "ask"}, {a: "ask", b: "write"}, {a: "write", b: "build"},
  {a: "build", b: "identity"}, {a: "identity", b: "check"},
];
const BUS = [{from: "repo", to: [["read", null]]}];
const LEGEND = {
  wire: "each step hands on to the next", box: "a step", file: "an input: click it for what is read from it",
};
const OVERVIEW = {
  t: "From a pipeline's code to its page",
  p: "Claude reads the pipeline, asks you what the code can't say, and writes a folder of data and drawings. The framework builds that folder into one HTML file; then the logo and colours are picked from rendered options, and every view is checked in light and dark. Pick a step, or press <b>Next</b>.",
};

/* ───────────── Chapters (§5) ───────────── */
const CHAPTERS = [
  { short: "Read", nodes: ["read"], tag: "with Claude",
    t: "Read the pipeline before asking anything",
    p: "Claude, with the <code>pipeline-docs-page</code> skill, reads the entry workflows, the config, the process scripts, the input schema, the README and any docs. Every value the page will show comes from there: flags, defaults, resources, file names, columns.",
    tags: [["tool", "Claude + pipeline-docs-page"], ["runs", "once per page, and when the pipeline changes"]],
    io: [["Runs", "the skill's first step (<code>SKILL.md</code>)"],
         ["Reads", "<code>main.nf</code>, <code>nextflow.config</code>, <code>modules/</code>, <code>bin/</code>, the input schema, <code>README.md</code>, <code>docs/</code>"],
         ["Writes", "nothing yet: what it learns becomes the questions"]],
    why: "<b>Invented values are the failure this system most wants to prevent</b>, because readers copy them into real runs. So the code is read first, and the questions are only about what it can't say.",
    rule: "every value on a page comes from the pipeline's code; example data is made up and says so",
    scene: sceneRead },
  { short: "Ask", nodes: ["ask"], tag: "with Claude · a few questions at a time",
    t: "Ask you, in small rounds",
    p: "First about the pipeline: the recommended setup, how the steps group, what runs at the same time, its modes or entry points, its inputs and outputs, real values from a run. Then about the page: layout, logo, links, credit, and what needs a section of its own (a guide to the modes, an explainer for a setting, the evidence behind a result). Each question comes with options and a recommendation.",
    tags: [["tool", "Claude"], ["runs", "before writing, and again as the page takes shape"]],
    io: [["Reads", "your answers"],
         ["Writes", "decisions the page will follow: what is recommended, what groups together, what to show first"]],
    why: "<b>The code doesn't say everything.</b> Which inputs are recommended, which steps belong together, what a reader should see first: only the people who run the pipeline know.",
    rule: "dashed on a map means outside the recommended setup, not merely optional; so the setup is asked, not guessed",
    scene: sceneAsk },
  { short: "Write", nodes: ["write"], tag: "with Claude",
    t: "Write the page folder",
    p: "Claude copies the worked example closest to the pipeline, then replaces all of it: <code>page.json</code> first; in <code>content.js</code> the map, the steps, the input views, What you get with a peek per main output, Run it and the glossary; in <code>scenes.js</code> one drawing per step, the intro story and the logo; then <code>body.html</code>.",
    tags: [["tool", "Claude"], ["opt", "5–9 steps, one box each"]],
    io: [["Reads", "a worked example in <code>pages/</code>, and <code>framework/design.md</code>"],
         ["Writes", "<code>pages/&lt;pipeline&gt;/</code>: <code>page.json</code>, <code>content.js</code>, <code>scenes.js</code>, <code>body.html</code>; <code>ext.js</code>, <code>ext.css</code> when the page needs its own sections"]],
    why: "<b>Data, not layout.</b> The folder holds only what is true of this pipeline. The framework draws the map, the tour, the outputs and the command builder, so every page works the same way.",
    rule: "closest example: the vertical map and peeks → nf-scautoqc; analysis modes → nf-demultiplex-matfet; steps that follow the options → nf-autoannotate; restarts → nf-larry",
    scene: sceneWrite },
  { short: "Build", nodes: ["build"], tag: "Python 3.8+, standard library only",
    t: "Build one HTML file",
    p: "<code>build.py</code> joins the framework's core and the page folder into one file that needs no server. The scripts run as one, in a fixed order, so the page's data can use the core's helpers. With <code>--site</code> it builds every page of a site, then the homepage from their cards.",
    tags: [["tool", "framework/build.py"], ["opt", "--site"]],
    io: [["Runs", "<code>python3 framework/build.py pages/&lt;pipeline&gt;</code>"],
         ["Reads", "the page folder; <code>framework/src/</code>: <code>lib.js</code>, <code>core.js</code>, <code>core.css</code>"],
         ["Writes", "<code>dist/&lt;pipeline&gt;.html</code>; with <code>--site .</code>, every page and <code>dist/index.html</code>"]],
    why: "<b>It stops rather than guess.</b> A name declared twice across the scripts, or a slot the core doesn't know, fails the build. The page is fixed; the check is never silenced.",
    rule: "<code>lib.js</code> → <code>scenes.js</code> → <code>content.js</code> → <code>core.js</code> → <code>ext.js</code>, as one script; a top-level name only once, unless <code>page.json</code> lists it in <code>overrides</code>",
    scene: sceneBuild },
  { short: "Logo and colours", nodes: ["identity"], tag: "you pick, from rendered options",
    t: "Pick the logo and colours",
    p: "The logo is a small drawing of what the tool does; its colour pair comes from its logo or subject. Claude shows a few options side by side, rendered in light and dark, each with a frank verdict, and you pick one.",
    tags: [["tool", "framework/tools/compare.html"], ["runs", "once per page"]],
    io: [["Reads", "the built page"],
         ["Writes", "<code>colors</code> and <code>favicon</code> in <code>page.json</code>; <code>motifGlyph()</code> and <code>motifMark()</code> in <code>scenes.js</code>"]],
    why: "<b>Shown, not described.</b> Colours that sound different can look alike: nf-autoannotate and nf-larry were both purple until they were seen side by side, and nf-autoannotate became moss.",
    rule: "per tool only the identity colours change (accent, gold and their soft shades); the neutrals are shared; every pair must pass AA",
    scene: sceneIdentity },
  { short: "Check", nodes: ["check"], tag: "Node 22+ and headless Chrome",
    t: "Check every view, in light and dark",
    p: "<code>render.mjs</code> opens the page in headless Chrome and runs <code>check.js</code> on every view: each step and part, each input view, in every mode, in both themes. Then again at phone width; Claude looks at the screenshots at full size, and adds a dated entry to the page's <code>CHANGELOG.md</code>.",
    tags: [["tool", "framework/checks/render.mjs"], ["opt", "--width 390 --height 844"]],
    io: [["Runs", "<code>node framework/checks/render.mjs dist/&lt;pipeline&gt;.html --shot &lt;prefix&gt;</code>"],
         ["Reads", "the built page"],
         ["Writes", "ok, or a list of problems; screenshots with <code>--shot</code>; then <code>CHANGELOG.md</code>"]],
    why: "<b>Small previews hide collisions.</b> The checks measure every label in a real browser, and a page isn't done until it passes in both themes and at both widths.",
    rule: "ok only when no drawing has text on text, across a box edge, on a wire or off its canvas, the map has room for every tab, and every colour pair passes AA (4.5 : 1)",
    scene: sceneCheck },
];

/* ───────────── Inputs: clickable, each with what is read from it ───────────── */
const INPUTS = {
 repo: { flag: "a folder, or a repository Claude can open",
  t: "pipeline repository",
  p: "A Nextflow pipeline's repository; the skill also reads Snakemake, WDL and CWL. It is only read: the page lives in its own folder, never in the pipeline's code. A finished run's outputs help What you get show real column names.",
  head: ["Part", "What the page takes from it"],
  rows: [["<code>main.nf</code>, <code>workflows/</code>", "the steps, their order, the entry points or modes: the map and the tour"],
         ["<code>nextflow.config</code>, <code>conf/</code>", "defaults, profiles and resources: Run it, and each step's Resources"],
         ["<code>modules/</code>, <code>bin/</code>", "what each step runs, reads and writes: the tour's text, What you get"],
         ["the input schema", "the columns of the sample sheet: the input views"],
         ["<code>README.md</code>, <code>docs/</code>", "what it is for, the recommended setup, the paper: the intro"],
         ["a finished run (optional)", "real file names, keys and columns for the peeks"]],
  rule: "nothing on a page that the code doesn't say",
  scene: sceneRepo },
 core: { flag: "in this repository",
  t: "framework/src",
  p: "The part every page shares. A page folder holds only data and drawings; the core draws everything else, the same way on every page. A change here is a change to every page, so it is rebuilt and checked everywhere.",
  head: ["File", "What it does"],
  rows: [["<code>core.js</code>", "draws the map, the tour, What you get, Run it, Which mode? and Find anything from a page's data"],
         ["<code>core.css</code>", "the shared look: neutrals, type, components; light and dark"],
         ["<code>lib.js</code>", "helpers and the drawing kit the scenes use"],
         ["<code>../design.md</code>", "the rules a page follows"],
         ["<code>../checks/</code>", "<code>check.js</code>, <code>render.mjs</code>, <code>check-geometry.js</code>"]],
  rule: "something every page needs goes in the core; something only one page needs goes in its <code>ext.js</code>",
  scene: sceneCore },
};

const GLOSSARY = [
  [/headless Chrome/, "Chrome without a window, driven by a script: it renders the page exactly as a browser does."],
  [/\bAA\b/, "The WCAG contrast level for normal text: at least 4.5 : 1 between the text and its background."],
  [/\bpeeks?\b/, "What What you get shows when you open a file: an example of what it holds."],
  [/\bslots?\b/, "A marked place in body.html where the core puts one of its sections."],
];

/* ───────────── Steps: one way through ───────────── */
const RUN = [
  { id: "all", entry: null, nodes: ["repo", "core", "read", "ask", "write", "build", "identity", "check"],
    t: "Make a page", p: "From a pipeline's code to a checked page." },
];
const OPTS = [];

/* ───────────── What you get ─────────────
   Paths in this repository. The excerpts are from pages/nf-scautoqc/ (trimmed with …); the picture is a
   screenshot of its built page. */
const OUTPUT_NAMES = {"<pipeline>": {as: "nf-scautoqc", is: "the pipeline's name"}};
const OUTPUTS = [
  {p: "dist/<pipeline>.html", first: true, by: ["build", "check"],
   h: "The page: one HTML file with its styles, scripts and drawings inside. It needs no server; open it, or publish it as it is.",
   peek: {image: {src: "page", alt: "The top of the nf-scautoqc page: its hero, the four-beat story and the give, run, get card"}, note: "nf-scautoqc, 1440 × 900"}},
  {p: "dist/index.html", by: ["build"],
   h: "The homepage, built with <code>--site .</code>: a card for each page, made from its <code>page.json</code>, its logo and the date of its latest changelog entry.",
   peek: {lab: "A card's data", code: "", note: "From pages/nf-scautoqc/page.json and its CHANGELOG.md", text:
`name     nf-scautoqc
kind     single-cell QC
summary  Automatic quality control, doublet scoring and scVI
         integration for single-cell RNA-seq.
logo     motifGlyph() in scenes.js
updated  the first ## date in CHANGELOG.md`}},
  {p: "pages/<pipeline>/page.json", by: ["write", "identity"],
   h: "Who the page is: its name, links, what it describes, its colours and favicon, and its homepage card.",
   peek: {lab: "An excerpt", code: "", note: "Trimmed", text:
`{
  "id": "nf-scautoqc",
  "repo": "https://github.com/cellgeni/nf-scautoqc",
  "describes": "nf-scautoqc, branch main, container 26-177 (2026-11)",
  "kind": "single-cell QC",
  "colors": {"light": {"accent": "#3d707f", …}, "dark": {…}},
  …
}`}},
  {p: "pages/<pipeline>/content.js", by: ["write"],
   h: "The page's data: the map, the steps of the tour, the input views, What you get, Run it's options and the glossary. Every value here comes from the pipeline's code.",
   peek: {lab: "An excerpt", code: "", note: "Trimmed", text:
`const NODES = [
  {id: "gather", c: 1, r: 0, stack: true, t: "Gather matrices", s: "gather_matrices"},
  {id: "runqc",  c: 1, r: 1, stack: true, t: "Automatic QC",    s: "run_qc", chip: "qc"},
  …
];
const CHAPTERS = [
  { short: "Gather", nodes: ["gather"], tag: "per sample, in parallel",
    t: "Gather every matrix into one object", … },
  …
];`}},
  {p: "pages/<pipeline>/scenes.js", by: ["write", "identity"],
   h: "The drawings: one scene per step or input, the four-beat intro story and the logo, drawn with the core's kit in one flat style.",
   peek: {lab: "Inside", code: "", note: "nf-scautoqc's", ls: [
     ["sceneGather(), sceneMetrics(), …", "one per step or part: a 560 × 330 drawing"],
     ["sceneSheet(), sceneCsv()", "the input views"],
     ["journeySvg()", "the intro's four beats"],
     ["motifGlyph(), motifMark()", "the logo, small and large"]]}},
  {p: "pages/<pipeline>/body.html", by: ["write"],
   h: "The words around the sections: the hero, the intro, the give / run / get card and each section's heading, with slots where the core puts the map, the tour and the rest.",
   peek: {lab: "An excerpt", code: "", note: "Trimmed", text:
`&lt;h1&gt;nf-scautoqc&lt;/h1&gt;
&lt;p class="subtitle"&gt;Nextflow implementation of the scAutoQC pipeline&lt;/p&gt;
…
&lt;section id="tour-section"&gt;
  …
  &lt;div data-pd="tour"&gt;&lt;/div&gt;
&lt;/section&gt;`}},
  {p: "pages/<pipeline>/ext.js, ext.css", by: ["write"],
   h: "The sections only this pipeline needs: nf-scautoqc's input setup bar and its three explainers, nf-larry's evidence and first tasks. When a second page needs the same thing, it moves into the core."},
  {p: "pages/<pipeline>/CHANGELOG.md", by: ["check"],
   h: "A dated entry for every change: which version of the pipeline the page describes, and which framework built it.",
   peek: {lab: "An entry's heading", code: "", text: `## 2026-12-04 · describes nf-scautoqc, branch main, container 26-177 (2026-11) · framework 1.0.0`}},
];
