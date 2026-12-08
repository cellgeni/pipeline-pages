#!/usr/bin/env node
/* check-geometry.js · a pipeline docs page checked without a browser (reference/design.md §4, §6, §12)

     node framework/checks/check-geometry.js dist/nf-scautoqc.html          (Node 18 or later; no packages needed)

   Use it where no browser is available; where one is, run framework/checks/check.js in the page as well. It
   estimates text widths from character classes, so it can miss a collision by a pixel or two, or flag
   one that a browser would clear: confirm anything borderline in a browser.

   1. Runs the page's inline script against a stub DOM: a load error, or an error while showing any
      view (every frame from the page's tourFrames(), or every chapter and part via goStep), is reported.
   2. Map (from mapMarkup("chk", true)):
      - room for the lit-path tab under every box: at least 3 px to other boxes, decks, chevrons,
        wires of the same mode, the legend and the band's bottom edge;
      - every arrow ends 2–6 px left of a box, within the box's height (enters its left edge);
      - box titles and process names fit inside their box; band labels fit their band (every mode).
   3. Scenes (the SVG each view writes into #scene): text on text, text across a box edge, text off the
      560 × 330 canvas. Estimates: confirm hits in a browser with check.js before redrawing.
   Exit code 1 when anything is reported. */

const fs = require("fs"), vm = require("vm"), path = require("path");
const file = process.argv[2];
if (!file) { console.error("usage: node check-geometry.js page.html"); process.exit(2); }
const html = fs.readFileSync(file, "utf8");
const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join("\n;\n");
const problems = [], notes = [];

/* ───── a stub DOM: every property is callable, iterable (empty), and remembers what is set on it ───── */
const SPECIAL = {
  nextNode: () => null, getComputedTextLength: () => 60, getTotalLength: () => 100,
  getBBox: () => ({x: 0, y: 0, width: 60, height: 12}),
  getBoundingClientRect: () => ({top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0}),
  getPointAtLength: () => ({x: 0, y: 0}), matches: false, length: 0, children: [],
};
function hole() {
  const store = {};
  const p = new Proxy(function () {}, {
    get(_, k) {
      if (k === Symbol.toPrimitive) return () => "";
      if (k === Symbol.iterator) return function* () {};
      if (k === "then") return undefined;
      if (k in store) return store[k];
      if (k in SPECIAL) return SPECIAL[k];
      return (store[k] = hole());
    },
    set(_, k, v) { store[k] = v; return true; },
    apply() { return hole(); },
    has() { return false; },
  });
  return p;
}
const byId = {};
const documentStub = new Proxy(hole(), {
  get(t, k) { if (k === "getElementById") return id => (byId[id] ||= hole()); return t[k]; },
});
const ctx = {
  document: documentStub, console, Math, JSON, Date, Set, Map, Object, Array, String, Number, Boolean, RegExp, Promise, Symbol, Error,
  setTimeout: () => 0, clearTimeout: () => {}, requestAnimationFrame: () => 0, innerHeight: 900, innerWidth: 1440,
  matchMedia: () => ({matches: false, addEventListener() {}}), getComputedStyle: () => hole(),
  localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, navigator: {}, location: {hash: ""},
  NodeFilter: {SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3}, CSS: {escape: s => s},
};
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
const run = (code, what) => { try { return vm.runInContext(code, ctx, {filename: path.basename(file)}); } catch (e) { const at = String(e && e.stack || "").match(/:(\d+)\n/); problems.push(`${what}: ${e && e.name}: ${e && e.message}${at ? ` (script line ${at[1]})` : ""}`); return undefined; } };
run(js, "page script failed to load");
const has = n => run(`typeof ${n} !== "undefined"`, "probe") === true;

/* ───── 1. every view ───── */
let frames = [];
if (has("tourFrames")) frames = run("tourFrames().map(f => f.name)", "tourFrames()") || [];
else if (has("CHAPTERS") && has("goStep")) frames = run(`CHAPTERS.flatMap((c, i) => (c.parts || [c]).map((q, j) => "step " + (i + 1) + (c.parts ? "." + (j + 1) : "") + " · " + (q.label || c.short)))`, "chapters") || [];
const scenes = [];
frames.forEach((name, i) => {
  const ok = has("tourFrames") ? run(`tourFrames()[${i}].show(); true`, `showing "${name}"`)
                               : run(`(() => { let k = 0; for (let a = 0; a < CHAPTERS.length; a++) for (let b = 0; b < (CHAPTERS[a].parts || [0]).length; b++) if (k++ === ${i}) goStep(a, b); return true; })()`, `showing "${name}"`);
  if (ok && byId.scene && typeof byId.scene.innerHTML === "string") scenes.push([name, byId.scene.innerHTML]);
});

/* ───── text width estimates (Inter / the mono stack) ───── */
function textWidth(s, size, {weight = 400, mono = false, spacing = 0} = {}) {
  s = s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  if (mono) return s.length * size * .6;
  let w = 0;
  for (const ch of s) w += size * (ch === " " ? .26 : /[il|.,:;'!]/.test(ch) ? .27 : /[fjrt()\[\]]/.test(ch) ? .36 : /[mwMW]/.test(ch) ? .86
    : /[A-Z]/.test(ch) ? .68 : /[0-9]/.test(ch) ? .58 : /[_\-–]/.test(ch) ? .5 : /[→←·✓]/.test(ch) ? .8 : .55);
  return w * (weight >= 600 ? 1.06 : 1) + s.length * spacing;
}
const attr = (tag, a) => { const m = tag.match(new RegExp(`\\s${a}="([^"]*)"`)); return m ? m[1] : null; };
const num = (tag, a) => +attr(tag, a);
function pathPoints(d) {                       // absolute M/L/H/V/Q/C/Z, sampled every few px
  const tok = d.replace(/([MLHVQCZ])/g, " $1 ").trim().split(/[\s,]+/).filter(Boolean), pts = [];
  let x = 0, y = 0, i = 0, cmd = "";
  const seg = (x2, y2) => { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x, y2 - y) / 3)); for (let k = 1; k <= n; k++) pts.push([x + (x2 - x) * k / n, y + (y2 - y) * k / n]); x = x2; y = y2; };
  while (i < tok.length) {
    if (/[MLHVQCZ]/.test(tok[i])) cmd = tok[i++];
    if (cmd === "M") { x = +tok[i++]; y = +tok[i++]; pts.push([x, y]); cmd = "L"; }
    else if (cmd === "L") seg(+tok[i++], +tok[i++]);
    else if (cmd === "H") seg(+tok[i++], y);
    else if (cmd === "V") seg(x, +tok[i++]);
    else if (cmd === "Q") { i += 2; seg(+tok[i++], +tok[i++]); }
    else if (cmd === "C") { i += 4; seg(+tok[i++], +tok[i++]); }
    else if (cmd === "Z") { cmd = ""; }
    else i++;
  }
  return pts;
}
const bboxOf = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return {x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)}; };
const gap = (a, b) => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));

/* ───── 2. the map ───── */
const svg = has("mapMarkup") ? run(`mapMarkup("chk", true)`, "mapMarkup") : null;
if (typeof svg === "string") {
  const NODES = run("NODES.map(n => ({id: n.id, modes: n.modes || null, kind: n.kind || 'step'}))", "NODES") || [];
  const modeOf = Object.fromEntries(NODES.map(n => [n.id, n.modes]));
  const bands = [...svg.matchAll(/<rect class="band"[^>]*>/g)].map(m => ({x: num(m[0], "x"), y: num(m[0], "y"), w: num(m[0], "width"), h: num(m[0], "height")}));
  const legend = [...svg.matchAll(/<rect class="panel"[^>]*>/g)].map(m => ({x: num(m[0], "x"), y: num(m[0], "y"), w: num(m[0], "width"), h: num(m[0], "height")}));
  const parts = svg.split(/(?=<g class="node )/).slice(1);
  const nodes = parts.map(p => {
    const id = attr(p.match(/<g class="node [^>]*>/)[0], "data-id"), docked = /<g class="node [^"]*docked/.test(p);
    const box = p.match(/<rect class="box"[^>]*>/), file = p.match(/<path class="box file" d="([^"]+)"/);
    const r = box ? {x: num(box[0], "x"), y: num(box[0], "y"), w: num(box[0], "width"), h: num(box[0], "height")} : bboxOf(pathPoints(file[1]));
    const decks = [...p.matchAll(/<rect class="deck"[^>]*>/g)].map(m => ({x: num(m[0], "x"), y: num(m[0], "y"), w: num(m[0], "width"), h: num(m[0], "height")}));
    const texts = [...p.matchAll(/<text class="(t|s|ft)" x="([^"]+)" y="([^"]+)"[^>]*>([^<]*)<\/text>/g)].map(m => ({cls: m[1], x: +m[2], y: +m[3], s: m[4]}));
    return {id, docked, modes: modeOf[id], file: !box, r, decks, texts, bottom: Math.max(r.y + r.h, ...decks.map(d => d.y + d.h))};
  });
  const shares = (a, b) => !a || !b || a.some(m => b.includes(m));
  const chevrons = [...svg.matchAll(/<path class="wire chev"[^>]*>/g)].map(m => ({only: attr(m[0], "data-only"), b: bboxOf(pathPoints(attr(m[0], "d")))}));
  const wires = [...svg.matchAll(/<path [^>]*class="wire(?! chev)[^"]*"[^>]*>/g)].map(m => ({tag: m[0], only: attr(m[0], "data-only"), a: attr(m[0], "data-a"), b: attr(m[0], "data-b"), pts: pathPoints(attr(m[0], "d"))}));
  // tab: hangs from the front box's bottom edge, 12 px in, 15 px tall, as wide as its longest label
  const words = run(`typeof TAB_WORDS !== "undefined" ? [TAB_WORDS.up, TAB_WORDS.down] : ["feeds in →", "→ uses it"]`, "TAB_WORDS") || ["feeds in →", "→ uses it"];
  const tabW = Math.max(...words.map(w => textWidth(w, 10, {weight: 700, spacing: .2}))) + 16;
  nodes.filter(n => !n.docked).forEach(n => {
    const tab = {x: n.r.x + 12, y: n.r.y + n.r.h, w: tabW, h: 15}, near = [];
    nodes.filter(o => o !== n).forEach(o => [o.r, ...o.decks].forEach(b => near.push([gap(tab, b), `box ${o.id}`])));
    chevrons.filter(c => shares(n.modes, c.only && [c.only])).forEach(c => near.push([gap(tab, c.b), "a chevron"]));
    wires.filter(w => shares(n.modes, w.only && [w.only])).forEach(w => w.pts.forEach(([x, y]) => near.push([Math.max(tab.x - x, x - tab.x - tab.w, tab.y - y, y - tab.y - tab.h), `wire ${w.a}→${w.b}`])));
    legend.forEach(L => near.push([gap(tab, L), "the legend"]));
    const band = bands.find(B => n.r.x >= B.x && n.r.x < B.x + B.w && n.r.y >= B.y && n.r.y < B.y + B.h);
    if (band) near.push([band.y + band.h - (tab.y + tab.h), "the band's bottom edge"]);
    const [g, what] = near.sort((a, b) => a[0] - b[0])[0] || [99, ""];
    if (g < 3) problems.push(`map: the tab under "${n.id}" comes ${g.toFixed(1)} px from ${what} (needs 3)`);
    // text inside the box (file shapes: name and flag only; their rows are checked by eye)
    n.texts.filter(t => !n.file || t.cls !== "s" || t.y < n.r.y + 45).forEach(t => {
      const size = t.cls === "t" ? 14 : t.cls === "ft" ? 14 : n.file ? 11.5 : 10.5;
      const w = textWidth(t.s, size, {weight: t.cls === "s" ? 400 : 600, mono: t.cls === "ft", spacing: t.cls === "s" && !n.file ? .2 : 0});
      if (t.x + w > n.r.x + n.r.w - 8) problems.push(`map: "${t.s}" in "${n.id}" runs to the box edge (~${Math.round(t.x + w - n.r.x)} of ${Math.round(n.r.w - 8)} px)`);
    });
  });
  // arrows enter a box's left edge
  wires.filter(w => /marker-end/.test(w.tag) && w.pts.length).forEach(w => {
    const [x, y] = w.pts[w.pts.length - 1];
    const hitBox = nodes.some(n => x >= n.r.x - 8 && x <= n.r.x - 2 && y >= n.r.y && y <= n.r.y + n.r.h);
    if (!hitBox) problems.push(`map: the arrow ${w.a}→${w.b} ends at (${x.toFixed(0)}, ${y.toFixed(0)}), not just left of a box`);
  });
  // band labels, in every mode
  const bandW = bands.length ? bands[0].w - 28 : 200;
  const labelSets = has("STAGE_TXT") ? Object.entries(run("STAGE_TXT", "STAGE_TXT")).map(([m, L]) => [m, L.map(([t, s]) => [t, s])])
                                      : [["", run("STAGES.map(s => [s.t, s.s])", "STAGES") || []]];
  labelSets.forEach(([m, L]) => L.forEach(([t, s]) => {
    if (textWidth(t.toUpperCase(), 11, {weight: 700, spacing: .77}) > bandW) problems.push(`map: band label "${t}"${m ? ` (${m})` : ""} is wider than its band`);
    if (textWidth(s, 11) > bandW) problems.push(`map: band sub-label "${s}"${m ? ` (${m})` : ""} is wider than its band`);
  }));
  notes.push(`map: ${nodes.length} boxes, ${wires.length} wires, ${chevrons.length} chevrons, tab ${tabW.toFixed(0)} px wide`);
}

/* ───── 3. scenes ───── */
const SC = {"sc-t": [12.5, 400], "sc-tb": [13, 600], "sc-ts": [11, 400], "sc-ta": [11.5, 600], "sc-tw": [11.5, 600], "sc-tg": [11.5, 600],
            "sc-mono": [11, 400, true], "sc-mono-s": [10, 400, true], "sc-serif": [17, 400]};
const seen = new Set();
scenes.forEach(([name, s]) => {
  if (seen.has(s)) return; seen.add(s);
  const T = [...s.matchAll(/<text class="([^"]+)" x="([^"]+)" y="([^"]+)"([^>]*)>([\s\S]*?)<\/text>/g)].map(m => {
    const [size, weight, mono] = SC[m[1].split(" ")[0]] || [12, 400], txt = m[5].replace(/<[^>]+>/g, "");
    const w = textWidth(txt, size, {weight, mono}), anchor = (m[4].match(/text-anchor="(\w+)"/) || [])[1];
    const x = +m[2] - (anchor === "middle" ? w / 2 : anchor === "end" ? w : 0);
    return {s: txt, x, y: +m[3] - size * .78, w, h: size * 1.02};
  });
  const R = [...s.matchAll(/<rect [^>]*>/g)].map(m => m[0]).filter(t => !/opacity:var\(--ill-shade-o\)/.test(t))
    .map(t => ({x: num(t, "x"), y: num(t, "y"), w: num(t, "width"), h: num(t, "height")})).filter(b => b.w > 14 && b.h > 14);
  const over = (A, B, m = 2) => Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x) > m && Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y) > m;
  const inside = (A, B) => A.x >= B.x - 1 && A.y >= B.y - 1 && A.x + A.w <= B.x + B.w + 1 && A.y + A.h <= B.y + B.h + 1;
  T.forEach((A, i) => {
    if (A.x < -1 || A.y < -1 || A.x + A.w > 561 || A.y + A.h > 331) problems.push(`scene "${name}": "${A.s}" runs off the canvas (estimate)`);
    T.slice(i + 1).forEach(B => over(A, B) && problems.push(`scene "${name}": "${A.s}" / "${B.s}" overlap (estimate)`));
    R.forEach(B => over(A, B) && !inside(A, B) && problems.push(`scene "${name}": "${A.s}" crosses a box edge (estimate)`));
  });
});
notes.push(`views shown: ${frames.length}; distinct scenes checked: ${seen.size}`);

notes.forEach(n => console.log("  " + n));
if (problems.length) { console.log(`\n${problems.length} problem(s):`); problems.forEach(p => console.log("  ! " + p)); process.exit(1); }
console.log("\nok: no problems found (estimates; confirm borderline layouts in a browser with check.js)");
