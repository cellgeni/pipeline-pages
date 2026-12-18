# Pipeline page: design

Sections: 1 Interview · 2 Principles · 3 Layout · 4 The map · 5 The tour · 6 Scenes · 7 Which mode? ·
8 What you get · 9 Mode explorer · 10 Find anything · 11 Visual language · 12 Accessibility · 13 Checklist

How to explain a pipeline on one web page: a **compact map** that shows every step at once, next
to a **step tour** that explains one step at a time. Both sit in one card that fits a desktop
screen. Sizes below are starting points; the principles are not.

These are the rules. The framework in this folder implements them: `src/core.js` and `src/core.css` draw
every shared part from a page's data, and `PAGE-API.md` says how to build a page with it. A rule here that
the core enforces is marked *(core)*; a page doesn't redo it.

---

## 1. Interview the user, before and while building

The person asking knows the pipeline and how they want it explained; the code alone doesn't say
either. Read the code first, then **ask before deciding** anything you would otherwise guess, and
keep asking as the page takes shape. Ask in small rounds (a few questions at a time), give options
with a recommendation, and follow the answer exactly.

**About the pipeline**, before drawing the map:
- What is the **recommended setup**: which inputs are expected in practice, which are extras? This
  decides what is solid and what is dashed. "Technically optional" is not the same as "optional".
- How do the steps group (per sample, per run, GPU, manual), which run **at the same time**, and which
  are alternatives that only run in some modes?
- What kind of **modes** does it have? **Analysis modes** are different analyses for different data
  (different steps, chosen by the kind of sample): they get a Which mode? section (§7) and one tour each.
  **Entry points** run part of the one pipeline (everything, only QC, from a checkpoint): one tour, and
  the entry points live in Run it (§4). Ask which data each analysis mode is for, and the documented
  thresholds between them.
- Which flags matter to readers, and their defaults.
- **Inputs**: every column or flag, whether it is required, its format, and an example from the docs.
- **Outputs**: which file to read first, and what every value of a label or status column means.
- Are there real values from an actual run (sample IDs, counts, log lines) to show? Never invent them.
- Where the docs and the code disagree, show the difference and ask which one the page should follow.

**About the design**, before building and whenever something is a matter of taste:
- Layout, logo (start from the project's own logo if it has one), header links, credit and
  disclaimer wording, colour and type direction.
- The tool's **operation motif** (§11): what is the one thing this tool does to the data (filter,
  align, merge, call…), and how should that look as a glyph? Ask what passes and what fails, or what
  goes in and what comes out, then show rendered glyph options in the four places it will appear.
- The tool's **colours** (§11): where its accent / gold pair comes from (its logo, or else its subject
  or main output), shown rendered in both themes with the contrast each value reaches.
- When the choice is visual (arrow routing, legend style, a palette), **show rendered options side by
  side** in a throwaway file built from the real page's styles (`assets/compare.html`), let the user
  pick, then apply it and delete the file. Describing options in words is not enough.
- When the user's feedback is a screenshot, read it closely; if it is ambiguous (which arrow? which
  element?), ask rather than guess.

**While building:**
- If a request conflicts with a rule here, point out the conflict and ask which wins.
- Ask before adding anything the user didn't ask for that changes how the page reads.
- When asked "any room for improvement?", answer honestly, including "no", and don't change things
  just because you were asked.
- Update this document only with rules the user agreed to, written as general rules: no changelog,
  no history, no pointers to one project's files. It is shared by every pipeline page.

---

## 2. Principles

1. **Everything at once, then one thing at a time.** The map shows the whole shape; the tour explains
   one step. Both are visible together.
2. **The map stays compact.** Stages are bands, processes are small boxes. Detail lives in the tour.
3. **The layout follows the data flow** (§3).
4. **The reader sets the pace.** Nothing advances by itself: no timers, no scroll-jacking.
5. **Each step states its rule**: the one rule that decides its outcome, as a short formula. Use real
   values from an actual run only when you have them; never invent them.
6. **Plain words, literals in monospace.** Short sentences; explain each term once (§5 Glossary). Every
   step says what runs, where, what goes in, what comes out, and why. Paths, files, flags, columns and
   process names are always monospace.
7. **Motion explains, it doesn't decorate.** A step's scene builds once and stops. Text never animates
   between steps. Nothing loops, and wires never carry moving dots.
8. **Shape says what kind of thing it is.** Inputs look like files, per-item parallel steps look like
   stacks, once-per-run steps are single boxes, and every shape is in a legend.
9. **One box, one step.** A box on the map belongs to one step, and selecting a step lights its own
   boxes only. A step's number is on its box.
10. **Details on request.** A step shows what it does and why; files, resources and definitions open
    when the reader asks for them.
11. **One mode at a time.** A page with analysis modes shows one mode across all its sections.

---

## 3. Layout

| Pipeline shape | Layout |
|---|---|
| Up to ~12 steps, branches included | **Vertical** *(the default)*: the map in the left half, steps top to bottom; a step that runs alongside another, or in another entry point only, takes a side lane |
| Too wide for two lanes (many concurrent branches) | **Horizontal**: map across the top as stage bands, scene and text below |
| 3 steps or fewer | No map; the tour alone |
| More than ~16 processes | Collapse sub-steps into one box, or split into two pages |

- **Page sections, in this fixed order:** intro (§11) → Which mode? (§7, only with analysis modes) →
  the tour → What you get (§8) → Run it (§4) → deep dives (mode explorers §9, evidence, caveats…, in
  the page's own order) → Find anything (§10) last, when the page has an index. Readers moving between
  pages find each section in the same place. The map is drawn once, in the tour (Find anything has a
  copy).
- The whole card fits about **1440×900** without map text going below 10.5 px. Page width is capped
  at ~1320 px with 40 px side padding (16 px on phones); narrow screens stack map, scene and text.
- **On a phone** (≤ 700 px) *(core)* a page is for reading, not for building a run. The header keeps
  GitHub and the theme (papers are linked in the hero). The tour leads with the picture and the step;
  the map is folded behind "Show the map", and the card follows its step instead of keeping one height.
  Back / Next sit in a bar at the bottom of the screen while the step is in view (in explorers too), a
  sideways swipe across the step does the same, and after either the step starts in view; the dots have
  finger-sized targets. Every picture (a step's scene, the hero story, the open map, a plot in What you
  get) has an **Enlarge** button that opens it on its own, at least 720 px wide, scrolling both ways. What you get lists the files above the one picked, and picking one scrolls to it; a table of
  names and what they hold puts each description under its name. Run it keeps the entry points, what
  each runs and the command for it with only what it needs; the builder says it wants a wider screen.
  Find anything is the search and its list, without the map; a flag's description wraps instead of being cut. Wide drawings (the hero story, a
  horizontal map, the mode scale) scroll sideways. Check a page at 390 px wide too
  (`render.mjs --width 390 --height 844`): nothing may make the page scroll sideways. `--viewport` captures
  only the screen, as `--eval` left it, to see the bottom bar or an enlarged picture.
- Horizontal: `grid-template-areas: "map map" "scene info"`. Vertical *(core, `LAYOUT.vertical`)*: the
  map in the left half, the step in the right (nav, scene at 90 % width, text with its rule line), one
  column below 1100 px.
- **The tour card keeps one height** whatever the step *(core)*: the tallest step sets it, and nothing in
  it scrolls (an input view taller than every step may grow it a little).
- Above the card: eyebrow, H2, and one sentence on how to navigate and how to read the shapes.

---

## 4. The map

Drawn from three arrays (`STAGES`, `NODES`, `WIRES`), so changing the pipeline means editing data.
Horizontal geometry: `viewBox` ≈ 1240 wide, bands `BW = (1224 − (n−1)·10) / n`, nodes 44 px high and
`BW − 24` wide, rows about 70 px apart. Prefix every element id.

**Boxes**
- Step: rounded rect (r 10). On its left, the **step number** in a small circle (r 9; accent fill when
  selected), the number the tour shows ("Step 3 of 6"). *(core)* Only the default run's steps are numbered,
  1 to n; a step that only another entry point runs comes after them, marked by that entry's initial (S1, S2
  for `-entry subset`), with a gap before its dots in the tour. Then the title, 14 px/600, and the process name
  under it, 10.5 px muted at about 70 % opacity, full strength on the selected box and its neighbours.
  A box outside every step has no number; its text keeps the same place.
- Bands are **not numbered**: the boxes are. Each band has a label and a sub-label; a page with
  analysis modes sets them per mode (a band can mean "per pregnancy" in one mode and "per batch" in
  the other).
- **Per-item parallel step** (once per sample, chunk…): a **deck**, i.e. the box plus two cards behind it,
  each offset 5 px right and down. The band's sub-label says it too: "× N jobs, in parallel", in accent.
- Once-per-run step: a single box; band sub-label "once, after every sample".
- **Dashed** wire or input = outside the **recommended setup**. Not "technically optional": an input the
  docs recommend (e.g. CellBender) is solid, noted "recommended".
- **Dotted** box *(core)* = a step only another entry point runs (its badge S1, S2…), with round dots, so it
  never reads as "not recommended".
- Another analysis mode's boxes stay on the map, dashed and faded to about 20 %, without numbers; their
  wires are hidden. Unrelated boxes of the shown mode fade to about 35 % while a step is selected.
- Chip on a box's top-right corner: the one fact that matters at a glance (tool, model, GPU), read
  from config where possible.
- Selected: accent-soft fill, accent 2 px stroke. Hover: accent stroke.

**The vertical map** *(core)*: steps are rows in tour order, top to bottom, so the numbers read down the
page. Each step's number badge sits on a line, its card to the right. Lines join badges: straight down a
lane, or across 25 px below the row they leave (under the lit-path tabs, and still inside that row's
stage band when the next row starts another). A step that runs alongside another goes in a
side lane, so the line forks and merges where the work runs at the same time; steps of another entry point
only go in a side lane too, dashed. The input file sits at the top, its ports joining the main line; a
pipeline with two inputs that feed different lanes (a reference and a query) puts them side by side, each
above its own lane. A small optional input file sits inside the card of the step that reads it (no wire).
Stage bands run across, labelled at their top left, the parallel sub-label at their right; the legend closes the map.
Lines may cross at right angles where the data really does (nf-autoannotate's reference line crosses the
query's once); two lines share a stretch only when they come from the same step or go to the same step.
An input that opens a format view says so *(core)*: a "format ›" button in the file's corner; a small file
in a card ends in "›" and sits on the card's bottom-right edge, clear of its title; when it would cover the
card's process line or the lit-path tab, the cards of that row grow to hold it below the process line.

**The tour opens on the whole pipeline** *(core)*: the map with nothing lit or faded, and beside it the steps
listed by stage (then "Only with `-entry …`"), each a link to its step. Start (Next) goes to step 1; Back from
step 1, or the first (square) dot, comes back. A page may give `OVERVIEW = {t, p}` for its heading and line.
On the overview the lines step back (half strength) so the steps read first, and pointing at a step, on the
map or in the list, lights its path as the step itself would, until the pointer leaves. A map whose lines
must cross (several tools fed by one input and gathered by one step) reads one step at a time this way.

**Lit path** on the tour map: when a step is selected, wires into it turn gold and wires out of it
accent (arrowheads too). Each box at their other end gets a **tab hanging from its bottom edge**,
12 px from its left: gold-soft "feeds in →" upstream, accent-soft "→ uses it" downstream, 15 px tall,
10 px bold text, sides and bottom stroked, the box's own edge as its top. The tab is always in that one
place, never moved; the step's own boxes get none. Everything unrelated fades well back (boxes about
35 %, wires 25 %), so what stays lit reads as the selected step and its neighbours.
- **Leave room for the tab** under every box: at least 3 px to any other box or deck, chevron, wire of
  the same mode, the legend and the band's bottom edge, with the longest wording. Size the rows and the
  map height for it; `checks/check-geometry.js` and `checkMap` in `checks/check.js` measure it.

**Inputs are files, not steps**
- The sample sheet is **one file shape**: folded top-right corner, gold-soft fill, gold stroke, file
  name in monospace gold, the flag that passes it underneath.
- Each **column** is a row inside it (monospace, with a short muted note right-aligned). Include
  columns that change behaviour, not only paths.
- Columns that point to data get a **port** on the right edge: filled = required or recommended,
  hollow = extra.
- Several ports feeding the same step join a **bus**: a short stub from each port into one vertical
  line, then a single arrow into the step. Never one curve per port.
- Other inputs (reference, model) are smaller file shapes in the same band.
- **Clicking an input opens its format** in the text panel (§5), with its lit path on the map. Inputs
  are not tour stops: they have no dot and Next never lands on them.

**Wires**
- **Every arrow enters the left edge of its box**, following the left-to-right flow between
  sections. Never point an arrow down into the top of a box.
- **Steps in the same column are not linked by arrows**: put a small chevron (⌄, line colour)
  halfway between the box (or its deck) and the next one, and list it in the legend.
- Wires between sections are **orthogonal**: straight runs joined by rounded corners (r 6), with a
  straight run of at least ~12 px before the arrowhead. A wire to another row turns once, a little
  before the middle of the gap between bands.
- If two wires share a gap (one leaving a row at the height another arrives), move their exit and
  entry points up or down the box edges (e.g. enter 14 px from the top, leave 32 px from the top)
  so their vertical runs don't overlap. Never squeeze a turn against a box.
- Around a box in between, in the same column (only for another mode's wires): a small loop out to the side.
- Arrowheads stop **4 px short** of the box. Wires may start under a box or deck, as nodes are drawn on top.
- **Concurrent steps** fed by one parent (e.g. doublet scoring per sample and pooling per run) sit on
  the **same row** as a fork. Never stack concurrent steps in one column: that reads as sequential.
- **Each wire must be true** for the mode it is drawn in: a mode that reads only sample IDs gets no
  wire from the path columns.

**Legend** in an empty corner (usually the top of the last band), in its **own panel** with a
small "LEGEND" title: the page background (`bg`) as its fill and a thin `line` border, never the white fill of a
step box, so it can't be read as a step or as part of that stage; keep at least 10 px between it and
the nearest box. One entry per shape, line style and the chevron.

**Run it.** A section after What you get (§8). *(core)* On a page with the vertical map it opens with one band
across the card: the **entry points** as a list on the left (name and one-line purpose), the **step map** in
the middle (every step's number and name on the tour map's lines and lanes, the chosen entry's steps lit,
the rest faded), and on the right what the entry is for and what you provide, with "Show on the tour map"
(the tour's overview with that entry's steps lit). Where one step fans out across the others (one input read
by several tools), its lines on the step map take a second, lighter shade of the accent (`altLines`). The options and the command sit below; on a wide screen
the options scroll in their own column (group names stay on top, the bottom fades while more is below), so
the command beside them stays in view and the section keeps a steady height.
- *Horizontal layout:* **entry points** (parts of the one pipeline that run on their own) as pills, the default first. The
  chosen one shows which steps it runs as numbered chips (the same numbers as the map; steps it skips
  greyed), what it is for and what you must provide. When what runs depends on the options (which tools,
  a pretrained model given instead of training), the chips follow the builder as the reader changes them.
  A pipeline with one way to run has no pills.
- On a page with analysis modes, Run it follows the page's mode (§7) and offers that mode's options.
- The **command builder** under it: the options as rows (checkbox, value, one-line hint), grouped
  Inputs / QC / Integration / Run. Offer an option only when a step that reads it runs, and say which
  ones are hidden and why. Required options are locked on; options that depend on another one are
  greyed out with the reason; invalid values are flagged in warn. The command beside it updates live
  and has a Copy button.

---

## 5. The tour

A **chapter** is one tour step. **One box, one step**: a chapter covers its own box, or several boxes
that only make sense together (a decision and the files it writes), and then it has no parts. A
chapter's boxes all carry its number and all light up when it is selected. Aim for **5–9 chapters**
per tour.

| Field | Shown as | Content |
|---|---|---|
| `tag` | eyebrow: "Step N of M · tag" | where/when it runs: per sample, in parallel; once per run; GPU |
| `t`, `p` | serif 30 px heading, 1–3 sentences | what happens and what it is for. The heading has no prefix |
| `tags` | labelled pills | `tool` (gold) and `opt` (dashed, flag in monospace); the kind is printed inside the pill. Answer: which tool, which flags change it. Where it runs is the eyebrow's job |
| `why` | accent left border | one **bold** claim, then why the obvious alternative wasn't chosen |
| `io` | folded under "Files and resources" | *Runs / Reads / Writes*, then **Resources** (CPUs, memory rule, GPU, concurrency) from config. Folded by default with a one-line resource summary beside the button ("· 16 CPUs · 35 GB · 24 h"); the reader's choice is remembered. Resources never go in a pill |
| `rule` | one line under the text, marked "Rule" with a gold rule on its left *(core)* | the rule or formula that decides the outcome, serif 15 px, names in `<code>`; it carries the exact threshold or formula the prose leaves out |
| `scene` | animated SVG | §6 |

- **Several parts** only where **one process does two distinct things** (measure, then decide): one
  chapter with `parts` (each overrides the fields and adds a `label`). **A part never moves to
  another box**; if the second half is another process, it is another chapter. A segmented control at
  the eyebrow row's right (`① Pool ② Score cells`) shows and switches the part; a part's label differs
  from the step's name. Next/Back walk the parts first; still one dot per chapter.
- **One tour per analysis mode.** The mode switch sits above the map; the dots and the numbers are that
  mode's only. On the last step of a mode, Next reads "<next mode> tour →" and switches on purpose.
  Entry points never split the tour.
- **Navigation:** Back / dots / Next at the **top of the text panel**, in a fixed three-column row, so the
  dots stay put whatever the text's length or the buttons' words. *(core)* The overview's dot is a small
  list icon; a step with parts is a capsule with one segment per part (the current one filled; a segment
  opens its part); a step only another entry point runs has a dotted dot, after a gap. An input view keeps
  its step's dot; ← → while the tour is on screen; nodes focusable, Enter opens. A box opens its own step
  and part; an input opens its view. **No animation on the text or the rule line** when they change; the
  new scene simply builds in.
- **Input view**: the eyebrow "Input · `--flag`", the file name as the heading (monospace, gold), one or
  two sentences, a table (column or flag · required · what it holds, with its format), what the mode
  refuses, a copyable example from the docs, a rule line (what makes rows belong together, what must be
  unique) and a scene that reads one row as a record. Back is off; Next reads "Step N →" and returns to
  the tour where it was.
- **Glossary**: terms a newcomer to the field would not know get a dotted underline and a one-line
  definition on hover and on keyboard focus, defined once per step (the first use in the text or the
  rule). Keep the terms and definitions in one `GLOSSARY` list, written from the pipeline's docs.
- **Numbering:** if the pipeline's docs number steps differently, refer to steps by name.
- **Optional:** an `inputs → process → outputs` strip above the tags, and a Simple / Technical switch
  that adds a technical paragraph and a *Flag / Default / Effect* table.

---

## 6. Scenes

A small 560×330 illustration of **what the step does**, not of the tool, inside a `surface-2` panel.

- Build from semantic classes only: `.sc-box` (neutral), `.sc-acc` (what this step produces),
  `.sc-gold` (input or something added), `.sc-warn` (problems), text `.sc-t/.sc-tb/.sc-ts/.sc-ta`,
  literals `.sc-mono` (or `<tspan class="sc-mono-s">` inside a sentence), `.sc-wire`.
- Elements appear in reading order with staggered delays (`.ap` pop, `.af` fade, `.ad` draw-in);
  done within ~3 s, then still. Re-entering a step replays it.
- **Refined flat** drawing style, in every scene and mode-explorer frame: draw the real object, not a
  generic shape, where a reader would recognise it (a droplet, a cell with a nucleus, a doublet as two
  different cells, a file with a folded corner, a folder with a tab, a UMAP with density clouds). Add only soft gradients, a highlight and a small shadow;
  no outlines-only, hatching or paper textures. Every gradient stop is a variable (plus `--ill-hi` and
  `--ill-shade` for highlights and shadows, defined in both themes), and every gradient, filter and
  marker id is prefixed per scene. Gain recognisable objects, not more objects: keep the same labels,
  counts and thresholds. A thin leader line (`.il-lead`) may tie part of the drawing to its label.
- **Text never touches what it doesn't belong to**: fully inside its own box or outside every box,
  never across a box edge, wire, cutoff line or dot. Captions sit ≥ 8 px below the lowest box; split
  a caption that would run under a box. Replace marks that would land on a neighbour with a style
  difference plus a legend entry.
- **Check by code, not by eye**: small screenshots hide collisions. Run every scene, part and frame
  through `checkSvg` in `checks/check.js` (text on text, across a box edge, on a dot or wire, off
  the canvas) and fix every hit; without a browser, `checks/check-geometry.js` estimates the same.

---

## 7. Which mode?

When a pipeline has **analysis modes** (§1), a section before the tour helps the reader pick one; the
pick sets the mode for the whole page.

- A **scale** of the quantity that decides between the modes (e.g. the expected share of maternal
  cells), one row per mode: where it is the right tool (accent-soft, accent text), where it is outside
  its validated range (neutral), where it fails (warn-soft, dashed, "!" and a word). Use only thresholds
  the docs state, and say where they come from under it. It is a decision guide, not a data plot.
- One **card per mode**, side by side: the mode's name in monospace, then *For* (which samples), the
  grouping column (what one group is), *How* (one line), and *Wrong mode?* (what happens if you pick
  it for the other kind of data). The card is the button; the chosen one is outlined in accent and
  says "Selected ✓", and the other modes' scale rows fade.
- **One mode for the page**: the tour, What you get and Run it each have a small mode switch above
  their card, all kept in step with the cards.

---

## 8. What you get

The outputs, for the page's mode, between the tour and Run it.

- A **tree** of the output files and folders (monospace, as under `--outdir`; folders open and close),
  each with an icon for its type (*core*: h5ad drawn as AnnData's own layout, h5, table, image, pickle,
  html, json, fastq, folder). A name with a per-item placeholder (`<id>`, `<sample>`) is marked ×N, once:
  a file inside a folder that already repeats isn't marked again for the same placeholder. A name that
  starts with placeholders shows that start quieter, so the part that differs from file to file reads
  first. Name placeholders for what they are (`<sample_id>`, `<project_tag>`, not `<id>`, `<tag>`). When
  names are built from several placeholders, the page may show **example names** instead (`OUTPUT_NAMES`:
  `my_run.sample1.annotated.h5ad`), with a key above the tree saying what each one stands for; use the
  same example as the peeks. The tree scrolls on its own when every folder is open. The
  one to open first is marked "read first". Picking one shows beside it: what it holds (one or two
  sentences), **"Made by step N · name"** linking back to the tour, its **columns** (read from the code
  that writes the file), and **every value** of its label or status column with what it means and what
  to do with it (keep, remove, check), as the docs state it.
- A **peek** at what the reader sees on opening it: an h5ad as Python prints the AnnData object (click a
  key for what it holds, its dtype and example values; `adata.obs` / `adata.var` as pandas prints their
  first rows, with a dtype row), a CSV as a data frame (a `...` row when it has more), a plot drawn again with its parts to click (say what an
  unlabelled axis is; a long row of panels scrolls sideways, as wide as the PNG), a folder's contents. Keys and columns come from the code or a real run; **counts,
  names and values are made up and say so**, so no one's data ends up on a page. Draw a plot the way the
  code draws it, and split a folder of plots into one entry per plot when they need explaining.
- Nextflow's own records (`pipeline_info/`) say "Written by Nextflow itself".

---

## 9. Mode explorer

*(core)* A page's explorers are **topics of one "Inside the pipeline" section**: a segmented bar across the top
picks one (in tour order, each headed by its step's name), only that one shows, and its own setting pills
stay inside its card. The tour step a topic belongs to links to it ("Go deeper"). A page with one explorer
may still give it its own section.

*(core: `pdExplorer`, see PAGE-API.md; the page supplies the modes, frames and scenes.)* When a step has **modes or a setting that change how it decides**, explain it in a topic of "Inside the pipeline":

- Tabs per mode (name in monospace + a one-line summary); the default mode selected first.
- Each mode is a **3–4 frame step-through** (Back/Next/dots above the text, as in the tour), each frame with a scene, a heading,
  1–3 sentences, the columns it adds, and its own rule line.
- **Every mode ends on the same comparison frame**: all modes on the same input, current one
  highlighted, outcomes counted.
- **One simulated input, computed by the real rules**: a small seeded dataset run through simplified
  versions of the actual algorithms (checked against the source), so every number is computed. Say
  what's simulated and simplified. Tune the data so every legend category has members and modes differ.

---

## 10. Find anything

Optional *(core)*: a page turns it on by giving an index. For returning readers, at the end of the page: one search over a hand-kept **index** of every flag,
column, output file and process, each entry read from the code (default, allowed values, where it lives,
which steps make it and which read it later, which run modes touch it, source file).

- *(core)* A small map in the corner (beside the list with a vertical map, above it otherwise): the steps
  that read the open flag are selected, those that read it later outlined; clicking a step lists its flags.
- The list is **the flags, under the step that reads them** (the whole run first, then inputs, then the
  steps in order). A flag opens in place: values, which steps read it, entry points, source, Copy and
  "Add to command".
- A search box (<kbd>/</kbd> focuses it from anywhere; ↑ ↓ move, Esc clears) finds flags and also columns,
  files and steps. Those are not explained twice: each links to where the page explains it (an output in
  What you get, a key in its peek; an input's format; a step in the tour). One with no such place opens in
  place. Matches are highlighted; the page itself never scrolls while typing.
- Where the code and the docs disagree, or a flag has no effect, the entry says so in a warn box.
- A flag the command builder offers gets an "Add to command" button that switches to an entry point that
  reads it, ticks it and scrolls to its row.

---

## 11. Visual language

Dark theme *(core)*: Slate neutrals (`--bg` #15181c, `--surface` #1f2329, `--surface-2` #293038): each layer a step
lighter, so cards and bands stay apart. A page's dark accent and gold are its own; keep them from glaring.

```css
:root {   /* --accent and --gold are defaults; each tool sets its own pair (below) */
  --bg: #f5f2eb; --surface: #fffdf9; --surface-2: #f0ebe1; --line: #e2dbcd; --line-2: #d3cab8;
  --ink: #1e2226; --ink-2: #464c53; --muted: #666a71;
  --accent: #2d5f5d; --accent-2: #3d7d79; --accent-soft: #e2edea;
  --gold: #8c6014; --gold-soft: #f4ead6; --warn: #9a5b12; --warn-soft: #fbefd9;
  --ill-hi: #ffffff; --ill-hi-o: .9; --ill-shade: #5a4526; --ill-shade-o: .16;
  --serif: "Newsreader", Georgia, serif; --sans: "Inter", system-ui, sans-serif;
  --mono: ui-monospace, "SF Mono", Menlo, monospace;
}
/* dark: --bg #141618, --surface #1b1e21, --surface-2 #22262a, --line #2d3236, --line-2 #3a4045,
   --ink #ece8df, --ink-2 #c3beb4, --muted #8e918f, --accent #7fb7b1, --accent-soft #1f3331,
   --gold #d9a54a, --gold-soft #33291a, --warn #e2a65b, --warn-soft #34281a,
   --ill-hi #ece8df, --ill-hi-o .14, --ill-shade #000000, --ill-shade-o .5.
   Apply under @media (prefers-color-scheme: dark) :root:not([data-theme="light"]) and :root[data-theme="dark"]. */
```

- **Shared system, own identity.** Every tool's page uses this system (layout, map and tour, type,
  motion), so readers can move between pages. On top of it go two layers that belong to that tool
  alone, and neither needs a logo. Decide both with the user, from rendered options (§1).
  - **Operation motif:** one small glyph of what the tool *does* (filter, align, merge, call…), drawn
    only in the page's colour roles (accent = what passes or is produced, warn = what fails),
    refined-flat when drawn large. Use it in exactly four places: large beside the hero text (builds
    once on load, then still), small on a hairline above each section head, in the tour's step dots
    (steps already passed filled, the current one larger and ringed, the rest hollow), and in empty
    states. A tool without a logo uses the glyph as its header mark, and its favicon is redrawn from it.
  - **Tool colours:** the tool's own `--accent` / `--gold` pair; the neutrals stay shared. Take the
    pair from the tool: its logo if it has one, otherwise its subject or main output. Darken
    light-theme values until text passes AA (≥ 4.5 : 1 on `bg`, `surface`, `surface-2` and the soft
    fills); the soft fills keep the sampled hue. The colour roles stay the same whatever the hue.
    **In a site, the accent must stand apart from every other guide's**, light and dark: the homepage puts
    their cards side by side and a browser their tabs. Measure, don't eyeball: `tools/colour-distance.py
    <site> '<light>' '<dark>'` gives the ΔE00 to each guide, and under 20 in either theme is too close
    (CellGenIT's berry nf-demultiplex-matfet and brick PaSTa are 16–18 apart, and look alike). Then take
    another hue, even if the tool's logo suggests this one, and show the options next to the site's
    existing guides (§1).
  - **Subject colour (optional):** one more hue, `--subj` / `--subj-2` / `--subj-soft`, for the
    tool's own subject objects only (e.g. barcodes, cells and clones in nf-larry), never for roles
    accent, gold or warn already hold. AA-checked in both themes like the pair.
  - **Not identity:** generic themes (changed neutrals, fonts, radii, gradient titles), and ornaments
    shared by a whole field (droplets and cells say "single-cell", not one tool).
- **Colour roles:** accent = this step / output / selected; gold = tool, model, input; warn = problems
  only. Never colour alone: add a shape difference, ✓, ! or a word. Every colour is a variable.
- **Type:** H1 serif 52, H2 serif 34, chapter title serif 30, body 15/1.55, eyebrow 12 px uppercase
  muted, map titles 14, map labels 10.5–11.5. Radii: cards 18, panels 14, nodes 10, pills round.
- **Monospace for anything literal**, everywhere (prose, rule lines, tables, scenes). Keep narrow
  table cells `nowrap`.
- **Header** *(core, from page.json and site.json)*: left, in a site, a breadcrumb back to its homepage ("CellGenIT pipelines /"),
  then a small SVG logo redrawn from the project's own logo
  (simplified so it still reads at ~30 px), coloured with variables, plus the name. The favicon is redrawn
  from that mark for a browser tab (next rule), not the mark shrunk. Right, 34 px round outline buttons,
  always in this order: the **GitHub** repository (logo only), the pipeline's **Docs** site when it has one (parameters and usage, e.g.
  `cellgeni.github.io/<pipeline>/`), then icon + one word where an icon can't name it (Paper, Method),
  then the sun/moon theme toggle. Tooltips and `aria-label`s carry full names; icons use
  `currentColor`; labels hide on phones. Cite the paper in the intro too. The page explains how the
  pipeline works; the Docs site is the reference for every parameter, so link to it rather than copy it.
- **Favicon** (`page.json` `favicon`): the header mark **redrawn for 16 px**, never the mark shrunk. A
  logo that reads at 30 px turns to mush in a tab: thin strokes vanish, small dots blur, and guides in one
  site look alike side by side. Keep the logo's idea (the one shape a reader would name) and drop the rest.
  - `viewBox="0 0 32 32"`, so 2 units = 1 px at 16 px, and fill the box (1–2 units of margin).
  - **Two or three shapes**, and **one solid shape in the accent** that carries it. Outlines alone read
    as grey at 16 px.
  - **Nothing under ~2 px at 16 px**: a shape at least 2 px across (dots r ≥ 2.6 units), a gap at least
    2 units, a stroke at least 1 px (≥ 2 units, 2.2 for a light stroke on a light fill; 1.8 for a hairline
    divider). Fewer, bigger dots beat many small ones (nf-demultiplex-matfet: 6, not 7).
  - A light cut-out (white dot or gap) in the solid shape is the cheapest detail that still shows.
  - **Dark tabs:** the colours sit in classes in an SVG `<style>`, with dark values under
    `@media (prefers-color-scheme:dark)` (the theme's dark accent, and a dark fill for what was white),
    so the icon stays visible on a dark tab bar. No `currentColor`: a favicon has no page around it.
  - **Distinct in the site:** next to the other guides' favicons at 16 px, light and dark, each must be
    told apart by shape alone, not only by hue.
  - Settle it with the identity (§1): show options at 16 px and 32 px, light and dark, beside the site's
    other favicons. The built examples (`examples/*/page.json`) show the pattern.
- **Intro:** H1 = the pipeline's name; subtitle = its repository description (serif, muted); no
  tagline or motto; one sentence that cites the paper. Then a **four-beat story** across the
  page width: numbered panels with arrows showing what happens to the data (e.g. droplets → QC per
  sample → pool → integrate), each with a two-line caption. It is static: the hero's operation
  motif is the page's only load animation. Under it a **give / run / get** card: the input file
  and its columns, one working command for the usual run, and the main outputs. It introduces the
  pipeline; Run it (§4) builds the real command. On phones the story scrolls sideways like the map.
- **Footer** *(core, from page.json and site.json)*: one line. On the left the name, the team, in a site (the
  CellGenIT site's is "Cellular Genomics Informatics, Wellcome Sanger Institute"), and a credit ("Made by <name> using <model>."); on the
  right the framework version and the pipeline version the page describes.

---

## 12. Accessibility

- Nodes: `role="button"`, `tabindex="0"`, `aria-label` (an input's says it shows the format). Scenes
  `aria-hidden`; the text carries the content.
- Glossary terms are focusable and show their definition on focus; mode cards and output files are
  buttons; nothing only on hover.
- `prefers-reduced-motion` turns off all animation; the page must read fully without it.
- WCAG AA contrast in both themes; muted text only for secondary labels.

---

## 13. Checklist

1. Interview the user about the pipeline and the design (§1): analysis modes or entry points, inputs,
   outputs.
2. Group processes into stages by when/where they run; pick the layout (§3).
3. Fill `STAGES`/`NODES`/`WIRES` in `content.js`: sheet as a file with ports and a bus, per-item steps stacked,
   concurrent steps in a side lane (`lane: 1`; horizontal: forked on one row), another entry's own steps
   in a side lane too, dashed only outside the recommended setup, room for a tab under every box, legend
   added; per-mode band labels and modes on boxes and wires if it has analysis modes.
4. Choose 5–9 chapters per tour, one box per step; write `p`, `tags`, `io` (+ Resources), `why`,
   `rule`; use `parts` only where one process does two things. Read versions and defaults from config.
5. One scene per chapter (part), refined-flat style; an input view per input file; glossary terms;
   a mode explorer, as a topic of "Inside the pipeline", for each setting whose effect isn't obvious.
6. Operation motif in its four places and the tool's accent / gold pair, AA-checked in both themes; a
   favicon redrawn for 16 px (§11), told apart from the site's others in light and dark tabs.
7. Intro story and give / run / get card; Which mode? if it has analysis modes; the tour's overview and
   lit path with tabs; What you get with a peek per main output (keys or columns from the code or a real
   run, values made up and said so); Run it with its entry points and command builder; Find anything at
   the end, with every entry read from the code.
8. Check at 1440×900 in light and dark: card fits, no text overflows a box, lines join badges (vertical)
   or every arrow enters a box's left edge (horizontal), nothing in the tour scrolls.
9. Build with `framework/build.py` and run `framework/checks/render.mjs` on the result (no errors,
   `checks/check.js` on every view: scenes, map tabs, AA contrast in both themes), or
   `checks/check-geometry.js` with Node where there is no Chrome (estimated); check keyboard, dots and
   reduced motion. Add a dated entry to the page's `CHANGELOG.md`.
