/* pipeline-page framework: the engine. Runs after the page's scenes.js and content.js, and before its ext.js.
   It reads the page's data (see framework/PAGE-API.md) and builds the header, motif slots, Which mode?,
   the map and tour, What you get, Run it, Find anything, the footer and the theme toggle.
   Do not edit a page's copy: change it here, bump framework/VERSION and record it in framework/CHANGELOG.md. */

/* ───────────── Optional page data, with defaults ───────────── */
const HAS_MODES = typeof ANALYSIS_MODES !== "undefined";
const MODE_IDS = HAS_MODES ? ANALYSIS_MODES : ["_"];          // "_": a page with one analysis
const P_CHIPS = typeof CHIPS !== "undefined" ? CHIPS : {};
const P_INPUTS = typeof INPUTS !== "undefined" ? INPUTS : {};
const P_GLOSSARY = typeof GLOSSARY !== "undefined" ? GLOSSARY : [];
const P_CHEVRONS = typeof CHEVRONS !== "undefined" ? CHEVRONS : [];
const P_BUS = typeof BUS !== "undefined" ? BUS : [];
const P_LEGEND = typeof LEGEND !== "undefined" ? LEGEND : {};
const P_WHICH = typeof WHICH !== "undefined" ? WHICH : null;
const P_INDEX = typeof INDEX !== "undefined" ? INDEX : null;
const P_RUN_NOTE = typeof RUN_NOTE !== "undefined" ? RUN_NOTE : "";
const LAY = Object.assign({
  rows: [60, 130, 200, 270],   // row tops; 26 px gaps leave room for a deck or a lit-path tab (15 px)
  mapH: 344,                   // the viewBox height: room for a tab under the lowest box
  rowTop: 62, rowGap: 38, sheetPad: 40,   // an input file's first row baseline, row spacing and bottom padding
  miniH: 24,                   // one-line input files
  busDx: 14,                   // the bus's distance from the file's right edge
  legendY: 58, legendRow: 22, legendCompact: false,
}, typeof LAYOUT !== "undefined" ? LAYOUT : {});
const pv = x => typeof x === "function" ? x(pageMode) : x;     // a field may follow the page's mode (or the page's own state)
const CHECK_FRAMES = [];                                        // extra views for scripts/check.js (mode explorers, scales)
const FRAME_VARIANTS = [];                                      // page-wide states tourFrames() walks (ext.js may add)
const PD_HOOKS = {step: [], redraw: [], mode: []};              // ext.js: PD_HOOKS.step.push((chapter, part, input) => …)
const $ = id => document.getElementById(id);
const slot = name => document.querySelector(`[data-pd="${name}"]`);

/* ───────────── Map geometry (§4) ───────────── */
const BG = 10, NH = 44, DECK = 5, GAP = 6, R = 6;   // GAP: a wire stops this far from a box; its arrowhead (8 px, tip 2 px past the end) clears the edge
const NSTAGE = STAGES.length, BW = (1224 - (NSTAGE - 1) * BG) / NSTAGE, NW = BW - 24;
const bx = i => 8 + i * (BW + BG);
const SHEET_ROW = (n, i) => n.y + LAY.rowTop + i * LAY.rowGap;
const nodeById = id => NODES.find(n => n.id === id.split(".")[0]);
function layoutNodes() {                                     // again after a page-wide state change (rows may change)
  if (VERT) return layoutVertical();
  NODES.forEach(n => {
    if (!n._given) n._given = {y: n.y, h: n.h};                // a box's own y or height, given by the page
    if (!n.modes) n.modes = MODE_IDS;
    const w = n.stack ? NW - 2 * DECK : NW;                    // keep the deck inside its band
    const h = n._given.h ?? (n.mini ? LAY.miniH : n.kind === "file" ? LAY.rowTop + Math.max(0, n.rows.length - 1) * LAY.rowGap + LAY.sheetPad : NH);
    Object.assign(n, {x: bx(n.c) + (BW - NW) / 2, y: n._given.y ?? LAY.rows[n.r], w, h});
  });
}
function portPoint(ref) {                                       // right edge of a node, or of one file row
  const n = nodeById(ref), port = ref.split(".")[1];
  if (!port) return [n.x + n.w, n.y + (n.kind === "file" ? n.h : NH) / 2];
  const i = n.rows.findIndex(r => r.port === port);
  return [n.x + n.w, SHEET_ROW(n, i) - 4];
}
// Wires are orthogonal: straight runs joined by small rounded corners, so every arrow enters its box straight
// on. A step to a different row turns once, a little before the middle of the gap.
function elbow(x1, y1, xm, y2, x2) {
  const d = Math.sign(y2 - y1), s = Math.sign(x2 - xm) || 1, s0 = Math.sign(xm - x1) || 1, r = Math.min(R, Math.abs(y2 - y1) / 2);
  return `M${f1(x1)} ${y1} H${f1(xm - s0 * r)} Q${f1(xm)} ${y1} ${f1(xm)} ${y1 + d * r} V${y2 - d * r} Q${f1(xm)} ${y2} ${f1(xm + s * r)} ${y2} H${f1(x2)}`;
}
function ortho(pts) {                                          // a polyline of horizontal and vertical runs, corners rounded
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [px, py] = pts[i], [cx, cy] = pts[i + 1];
    const r = Math.min(R, Math.hypot(px - ax, py - ay) / 2, Math.hypot(cx - px, cy - py) / 2);
    const ix = Math.sign(px - ax), iy = Math.sign(py - ay), ox = Math.sign(cx - px), oy = Math.sign(cy - py);
    d += ` L${f1(px - ix * r)} ${f1(py - iy * r)} Q${f1(px)} ${f1(py)} ${f1(px + ox * r)} ${f1(py + oy * r)}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return d + ` L${f1(lx)} ${f1(ly)}`;
}
const turnX = (A, B, dx = 0) => (A.x + A.w + (A.stack ? 2 * DECK : 0) + B.x) / 2 - 4 + dx;
const ROUTE_KIT = {nodeById, portPoint, elbow, ortho, turnX, f1, R, GAP, NH, NW, DECK, bx, BW};
function wirePath(W) {
  const A = nodeById(W.a), B = nodeById(W.b), o = W.o || {};
  if (W.route) return W.route(A, B, ROUTE_KIT);                 // a page's own routing, for a wire no rule fits
  if (W.side) {                                                 // same column, looping round the box in between
    const k = W.side === "R" ? 1 : -1, x = W.side === "R" ? A.x + A.w : A.x;
    return elbow(x, A.y + NH / 2, x + 14 * k, B.y + NH / 2, x + GAP * k);
  }
  const [x1, py] = portPoint(W.a), y1 = o.out != null ? A.y + o.out : py;
  const x2 = B.x - GAP, y2 = B.y + (o.in != null ? o.in : NH / 2);
  return y1 === y2 ? `M${f1(x1)} ${y1} L${f1(x2)} ${y2}` : elbow(x1, y1, turnX({...A, x: x1 - A.w}, B, o.dx || 0), y2, x2);
}
const onlyAttrs = (o, cls = "") => {                            // a wire shown in one analysis mode, or while one step is selected
  const c = [cls, o.onlyStep ? "only-step" : ""].filter(Boolean).join(" ");
  return `${o.only ? `data-only="${o.only}"` : ""} ${o.onlyStep ? `data-step="${o.onlyStep}"` : ""} class="${c}"`;
};
// Each data port of a file gets a short stub into one vertical bus; from the bus, one arrow into each step it
// feeds (never one curve per port).
function busMarkup(prefix) {
  let h = "";
  P_BUS.forEach(B => {
    const S = nodeById(B.from), sx = S.x + S.w, busX = sx + (B.dx ?? LAY.busDx), first = B.to[0][0];
    const ports = S.rows.map((r, i) => ({...r, y: SHEET_ROW(S, i) - 4})).filter(r => r.port && !r.own);   // `own`: a port with its own wires
    if (!ports.length) return;
    const ys = ports.map(r => r.y), lo = Math.min(...ys), hi = Math.max(...ys);
    h += ports.map(r => `<path class="wire ${r.opt || r.dash ? "dash" : ""}" data-a="${S.id}" data-b="${first}" d="M${f1(sx + 4)} ${r.y} H${f1(busX)}"/>`).join("");
    if (hi > lo) h += `<path class="wire" data-a="${S.id}" data-b="${first}" d="M${f1(busX)} ${lo} V${hi}"/>`;
    B.to.forEach(([id, only]) => {
      const G = nodeById(id), gy = G.y + NH / 2, tx = G.x - GAP;
      const d = gy < lo ? `M${f1(busX)} ${lo} V${gy + R} Q${f1(busX)} ${gy} ${f1(busX + R)} ${gy} H${f1(tx)}`
              : gy > hi ? `M${f1(busX)} ${hi} V${gy - R} Q${f1(busX)} ${gy} ${f1(busX + R)} ${gy} H${f1(tx)}`
              : `M${f1(busX)} ${gy} H${f1(tx)}`;
      h += `<path data-a="${S.id}" data-b="${id}" ${onlyAttrs({only}, "wire")} d="${d}" marker-end="url(#${prefix}arr)"/>`;
    });
  });
  return h;
}
// A one-line input file's wire: out of its port, up or down beside the bus, into the left edge of the step it feeds.
function miniWire(n, prefix) {
  const B = nodeById(n.feeds), x1 = n.x + n.w + 4, y1 = n.y + LAY.miniH / 2;
  const xm = n.feedTurn != null ? B.x + n.feedTurn : n.x + n.w + LAY.busDx + 9.5;
  return `<path data-a="${n.id}" data-b="${B.id}" ${onlyAttrs(n, `wire ${n.opt ? "dash" : ""}`)}
    d="${elbow(x1, y1, xm, B.y + (n.feedIn ?? NH / 2), B.x - GAP)}" marker-end="url(#${prefix}arr)"/>`;
}
function fileShape(n) {                                         // a document with a folded top-right corner
  const f = n.mini ? 9 : 16, rr = n.mini ? 6 : 10, {x, y, w, h} = n;
  return `<path class="box file" d="M${f1(x + rr)} ${y} H${f1(x + w - f)} L${f1(x + w)} ${y + f} V${y + h - rr} Q${f1(x + w)} ${y + h} ${f1(x + w - rr)} ${y + h}
      H${f1(x + rr)} Q${f1(x)} ${y + h} ${f1(x)} ${y + h - rr} V${y + rr} Q${f1(x)} ${y} ${f1(x + rr)} ${y} Z" ${n.dashed ? 'stroke-dasharray="5 4"' : ""}/>
    <path class="fold" d="M${f1(x + w - f)} ${y} V${y + f} H${f1(x + w)}"/>`;
}
const LEGEND_ORDER = ["wire", "dashWire", "deck", "box", "file", "dashFile", "dashBox", "chev"];
// The legend: its own panel in an empty part of a band (the last, or LAYOUT.legendBand), in one column or
// LAYOUT.legendCols columns filled top to bottom.
function legendMarkup() {
  const items = LEGEND_ORDER.filter(k => P_LEGEND[k]);
  if (!items.length) return "";
  const c = LAY.legendCompact, cols = LAY.legendCols || 1, per = Math.ceil(items.length / cols);
  const lb = bx(LAY.legendBand ?? NSTAGE - 1) + 10, ly = LAY.legendY, row = LAY.legendRow, d = 3, ih = c ? 6 : 7;
  const cy = i => ly + (c ? 36 : 40) + (i % per) * row, cx = i => lb + 14 + Math.floor(i / per) * (BW - 20) / cols;
  const icon = {
    wire: (x, y) => `<line x1="${f1(x)}" y1="${y}" x2="${f1(x + 30)}" y2="${y}"/>`,
    dashWire: (x, y) => `<line x1="${f1(x)}" y1="${y}" x2="${f1(x + 30)}" y2="${y}" stroke-dasharray="4 4"/>`,
    deck: (x, y) => `<rect class="deck" x="${f1(x + 2 * d)}" y="${y - ih + 2 * d}" width="${c ? 20 : 22}" height="${c ? 10 : 12}" rx="3"/><rect class="deck" x="${f1(x + d)}" y="${y - ih + d}" width="${c ? 20 : 22}" height="${c ? 10 : 12}" rx="3"/>
      <rect class="front" x="${f1(x)}" y="${y - ih}" width="${c ? 20 : 22}" height="${c ? 10 : 12}" rx="3"/>`,
    box: (x, y) => `<rect class="front" x="${f1(x)}" y="${y - ih}" width="30" height="${2 * ih}" rx="3"/>`,
    file: (x, y) => `<path class="file" d="M${f1(x)} ${y - ih} H${f1(x + 23)} L${f1(x + 30)} ${y + (c ? 1 : 0)} V${y + ih} H${f1(x)} Z"/>`,
    dashFile: (x, y) => `<path class="file dash" d="M${f1(x)} ${y - ih} H${f1(x + 23)} L${f1(x + 30)} ${y + (c ? 1 : 0)} V${y + ih} H${f1(x)} Z"/>`,
    dashBox: (x, y) => `<rect class="front dotted" x="${f1(x)}" y="${y - ih}" width="30" height="${2 * ih}" rx="3"/>`,
    chev: (x, y) => `<path class="wire chev" d="M${f1(x + 9)} ${y - 3} L${f1(x + 15)} ${y + 3} L${f1(x + 21)} ${y - 3}"/>`,
  };
  const tx = c ? 42 : cols > 1 ? 40 : 44;
  return `<g class="legend" aria-hidden="true">
    <rect class="panel" x="${f1(lb)}" y="${ly}" width="${f1(BW - 20)}" height="${cy(per - 1) - ly + (c ? 14 : 18)}" rx="10"/>
    <text class="title" x="${f1(lb + 14)}" y="${ly + (c ? 19 : 20)}">LEGEND</text>
    ${items.map((k, i) => `${icon[k](cx(i), cy(i))}<text x="${f1(cx(i) + tx)}" y="${cy(i) + 4}">${P_LEGEND[k]}</text>`).join("")}
  </g>`;
}
const chipText = k => P_CHIPS[k] || k;
const opensSomething = id => id in P_INPUTS || CHAPTERS.some(c => c.nodes.includes(id) || (c.parts || []).some(q => (q.nodes || []).includes(id)));
// interactive: the tour map (a box opens its step, an input its format) and Find anything's map
function mapMarkup(prefix, interactive) {
  if (VERT) return `<defs><marker id="${prefix}arr" viewBox="0 0 8 8" refX="6" refY="4" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>` + mapMarkupV(prefix, interactive);
  let h = `<defs><marker id="${prefix}arr" viewBox="0 0 8 8" refX="6" refY="4" markerUnits="userSpaceOnUse" markerWidth="8"
    markerHeight="8" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>`;
  h += STAGES.map((st, i) => `
    <rect class="band" x="${f1(bx(i))}" y="6" width="${f1(BW)}" height="${LAY.mapH - 12}" rx="14"/>
    <text class="lane-label" data-b="${i}" x="${f1(bx(i) + 14)}" y="30">${st.t}</text>
    <text class="lane-sub ${st.stack ? "par" : ""}" data-b="${i}" x="${f1(bx(i) + 14)}" y="46">${st.s}</text>`).join("");   // bands are not numbered: the boxes are
  h += legendMarkup();
  h += busMarkup(prefix);
  NODES.filter(n => n.mini && n.feeds).forEach(n => h += miniWire(n, prefix));
  WIRES.forEach((W, i) => { h += `
    <path id="${prefix}w${i}" data-a="${W.a.split(".")[0]}" data-b="${W.b}" ${onlyAttrs(W, `wire ${W.dash ? "dash" : ""}`)} d="${wirePath(W)}" marker-end="url(#${prefix}arr)"/>`; });
  P_CHEVRONS.forEach(C => {                                    // ⌄ halfway between the deck's bottom and the next box (⌃ if it is above)
    const A = nodeById(C.a), B = nodeById(C.b), x = A.x + A.w / 2;
    const d = B.y > A.y ? (y => `M${f1(x - 6)} ${y - 2.5} L${f1(x)} ${y + 3.5} L${f1(x + 6)} ${y - 2.5}`)((A.y + NH + (A.stack ? 2 * DECK : 0) + B.y) / 2)
                        : (y => `M${f1(x - 6)} ${y + 2.5} L${f1(x)} ${y - 3.5} L${f1(x + 6)} ${y + 2.5}`)((B.y + NH + (B.stack ? 2 * DECK : 0) + A.y) / 2);
    h += `<path data-a="${C.a}" data-b="${C.b}" ${onlyAttrs(C, "wire chev")} d="${d}"/>`;
  });
  NODES.forEach(n => {
    const isIn = n.id in P_INPUTS, open = interactive && opensSomething(n.id);
    const attrs = open ? `tabindex="0" role="button" aria-label="${n.t}: ${isIn ? "show its format" : "open step"}"` : `aria-label="${n.t}"`;
    const dash = n.dashed ? 'stroke-dasharray="5 4"' : "";
    h += `<g class="node ${n.kind || "step"}${n.dashed ? " dotted" : ""}" data-id="${n.id}" ${attrs} ${interactive && !open ? 'style="cursor:default"' : ""}>`;
    if (n.mini) {
      h += fileShape(n) + `
        <text class="ft" x="${f1(n.x + 12)}" y="${n.y + 16}" style="font-size:12px">${n.t}</text>
        <text class="s n" x="${f1(n.x + n.w - 16)}" y="${n.y + 16}" text-anchor="end">${n.s}</text>
        <circle class="port ${n.opt ? "opt" : ""}" cx="${f1(n.x + n.w)}" cy="${n.y + LAY.miniH / 2}" r="4"/>`;
    } else if (n.kind === "file") {
      h += fileShape(n) + `
        <text class="ft" x="${f1(n.x + 14)}" y="${n.y + 22}">${n.t}</text>
        <text class="s" x="${f1(n.x + 14)}" y="${n.y + 38}">${n.s}</text>` + openPill(n, interactive);
      if (n.rows.length) h += `<line class="rule" x1="${f1(n.x + 12)}" y1="${n.y + 48}" x2="${f1(n.x + n.w - 12)}" y2="${n.y + 48}"/>`;
      n.rows.forEach((r, i) => {
        const y = SHEET_ROW(n, i);
        h += `<text class="col ${r.off ? "off" : ""}" x="${f1(n.x + 14)}" y="${y}">${r.k}</text>
          <text class="s" x="${f1(n.x + n.w - 16)}" y="${y}" text-anchor="end" ${r.off ? 'font-style="italic"' : ""}>${r.n}</text>`;
        if (r.port) h += `<circle class="port ${r.opt ? "opt" : ""}" cx="${f1(n.x + n.w)}" cy="${y - 4}" r="4"/>`;
      });
    } else {
      if (n.stack) for (let k = 2; k >= 1; k--)
        h += `<rect class="deck" x="${f1(n.x + k * DECK)}" y="${n.y + k * DECK}" width="${f1(n.w)}" height="${NH}" rx="10" ${dash}/>`;
      h += `<rect class="box" x="${f1(n.x)}" y="${n.y}" width="${f1(n.w)}" height="${NH}" rx="10" ${dash}/>
        <g class="num"><circle cx="${f1(n.x + 19)}" cy="${n.y + 22}" r="9"/><text x="${f1(n.x + 19)}" y="${n.y + 26}" text-anchor="middle"></text></g>
        <text class="t" x="${f1(n.x + 37)}" y="${n.y + 19}">${n.t}</text>
        <text class="s" x="${f1(n.x + 37)}" y="${n.y + 35}">${n.s}</text>`;
      if (n.chip) {
        const label = chipText(n.chip), w = Math.min(12 + label.length * 5.8, n.w - 16);
        h += `<g class="chip"><rect x="${f1(n.x + n.w - w - 6)}" y="${n.y - 9}" width="${f1(w)}" height="18" rx="9"/>
          <text x="${f1(n.x + n.w - w / 2 - 6)}" y="${n.y + 4}" text-anchor="middle">${label}</text></g>`;
      }
    }
    h += `</g>`;
  });
  return h;
}

/* ───────────── The vertical map (§4, LAYOUT.vertical) ─────────────
   Steps are rows in tour order, top to bottom. Each sits on a line (a lane): its number badge on the line, its
   card to the right. A step that runs alongside another, or only in another entry point, takes a side lane
   (`lane: 1`) and may share a row (`row: "<node id>"`). Lines join badges: straight down a lane, or across in
   the gap just above the step they reach (or just below the one they leave, when a station is in the way).
   The input file sits at the top with its ports on the main line; a small input file sits in the card of the
   step that reads it. Stage bands run across, labelled at their top; the legend closes the map. */
const VERT = !!LAY.vertical;
const VL = Object.assign({width: 600, x0: 34, laneW: 292, rowH: 64, head: 30, sheetW: 380, legendCols: 2, cardH: 38}, LAY.vertical || {});
const VNH = VL.cardH;                                           // a step card's height on the vertical map
const VTY = 19 - (NH - VNH) * .4, VSY = 35 - (NH - VNH) * .6;  // its title and process-line baselines
if (VERT) Object.assign(LAY, {rowTop: 64, rowGap: 22, sheetPad: 18},
  Object.fromEntries(["rowTop", "rowGap", "sheetPad"].filter(k => typeof LAYOUT !== "undefined" && k in LAYOUT).map(k => [k, LAYOUT[k]])));
let VH = LAY.mapH, VBANDS = [];                                 // the vertical map's height and stage bands
const mapViewBox = () => VERT ? `0 0 ${VL.width} ${VH}` : `0 0 1240 ${LAY.mapH}`;
const vBadge = n => [VL.x0 + (n.lane || 0) * VL.laneW, n.y + (n.h || VNH) / 2];
const isDocked = n => VERT && n.mini && n.feeds && n.dock !== false;
const DOCK_ROOM = 25;                                           // a grown card's extra height, for its docked file
// an input with a format view says so: a small "format ›" button in its corner (a docked file: a "›" after its name)
const openPill = (n, interactive) => interactive && n.id in P_INPUTS
  ? `<g class="open-pill"><rect x="${f1(n.x + n.w - 96)}" y="${n.y + 9}" width="70" height="20" rx="10"/><text x="${f1(n.x + n.w - 61)}" y="${n.y + 23}" text-anchor="middle">format ›</text></g>` : "";
// With analysis modes the map shows one mode at a time (VMODE): only its steps, in its tour's order, laid out again
// when the mode changes. A node may move per mode: `vByMode: {fetal: {lane: 1}}`.
let VMODE = MODE_IDS[0];
const vOff = n => !!n._off;
const steps0 = B => NODES.filter(n => n.kind !== "file" && !n._off && n.y >= B.y && n.y < B.y + B.h);   // the steps in a stage band
const vWireOn = W => { const A = nodeById(W.a.split(".")[0]), B = nodeById(W.b); return !vOff(A) && !vOff(B) && (!HAS_MODES || !W.only || W.only === VMODE); };
function layoutVertical() {
  NODES.forEach(n => {
    if (!n.modes) n.modes = MODE_IDS;
    if (!n._v0) n._v0 = {lane: n.lane};
    const v = n.vByMode && n.vByMode[VMODE];
    n.lane = v && "lane" in v ? v.lane : n._v0.lane;
    n._off = HAS_MODES && !n.modes.includes(VMODE);
  });
  const order = [...new Set(CHAPTERS.filter(c => !c.mode || c.mode === VMODE).flatMap(c => [...c.nodes, ...(c.parts || []).flatMap(q => q.nodes || [])]))];
  const steps = NODES.filter(n => n.kind !== "file" && !n._off).sort((a, b) => (order.indexOf(a.id) + 1 || 999) - (order.indexOf(b.id) + 1 || 999));
  let k = 0; steps.filter(n => n.row == null).forEach(n => n._row = k++);
  steps.filter(n => n.row != null).forEach(n => n._row = typeof n.row === "number" ? n.row : nodeById(n.row)._row);
  const lanes = Math.max(1, ...NODES.filter(n => !n._off && !isDocked(n)).map(n => (n.lane || 0) + 1)), nRows = Math.max(...steps.map(n => n._row)) + 1;
  VBANDS = []; VROWY = []; VROWB = [];
  let y = 6;
  // the inputs band: the input files that are not docked, stacked; files that give a `lane` sit side by side,
  // each above its lane, and feed it
  const files = NODES.filter(n => n.kind === "file" && !isDocked(n) && !n._off);
  if (files.length) {
    const top = y; y += VL.head;
    const fileH = n => n.mini ? LAY.miniH : LAY.rowTop + Math.max(0, (n.rows || []).length - 1) * LAY.rowGap + LAY.sheetPad;
    const laned = files.filter(n => n.lane != null), stacked = files.filter(n => n.lane == null);
    if (laned.length) {
      laned.forEach(n => {
        const bxl = VL.x0 + n.lane * VL.laneW, x = bxl + 22, right = n.lane < lanes - 1 ? bxl + VL.laneW - 30 : VL.width - 14;
        Object.assign(n, {x, y, w: right - x, h: fileH(n)});
      });
      y += Math.max(...laned.map(fileH)) + 26;
    }
    stacked.forEach(n => {
      const x = VL.x0 + 22, w = Math.min(VL.sheetW, VL.width - x - 14);
      Object.assign(n, {x, y, w, h: fileH(n)}); y += n.h + 26;    // room for its tab
    });
    VBANDS.push({s: files[0].c || 0, y: top, h: y - top - 8}); y += 4;
  }
  // stage bands: consecutive rows of the same stage (the stage of the row's leftmost step)
  const rowStage = r => { const s = steps.filter(n => n._row === r).sort((a, b) => (a.lane || 0) - (b.lane || 0))[0]; return s ? s.c : 0; };
  // a small input file sits in the card of the step that reads them, on its bottom-right edge; when it would
  // cover the card's process line (or the lit-path tab under the card), the row's cards grow to hold it below that line
  const dockW = n => Math.round(22 + n.t.length * 6.7) + (n.id in P_INPUTS ? 12 : 0);
  const crowds = B => NODES.filter(n => isDocked(n) && n.feeds === B.id)
    .some(n => B.w - dockW(n) - 12 < Math.max(20 + [...String(B.vs || B.s)].reduce((t, c) => t + (/[A-Z0-9]/.test(c) ? 7 : 5.8), 0), 87));
  for (let r = 0; r < nRows;) {
    const s = rowStage(r), top = y; y += VL.head + (steps.some(n => n._row === r && (n.lane || 0) > 0 && n.chip) ? 6 : 0);   // a side-lane chip clears the band's label
    let last = r, grow = 0;
    while (last < nRows && rowStage(last) === s) {
      VROWY[last] = y;
      const row = steps.filter(n => n._row === last);
      row.forEach(n => {
        const bxl = VL.x0 + (n.lane || 0) * VL.laneW, x = bxl + 20;
        const right = (n.lane || 0) < lanes - 1 ? bxl + VL.laneW - 30 : VL.width - 14;
        Object.assign(n, {x, y, w: right - x - (n.stack ? 2 * DECK : 0), h: VNH});
      });
      grow = row.some(crowds) ? DOCK_ROOM : 0;
      row.forEach(n => n.h = VNH + grow); VROWB[last] = y + VNH + grow;
      y += VL.rowH + grow; last++;
    }
    VBANDS.push({s, y: top, h: y - top});                        // the last row's gap closes the band
    y = top + VBANDS[VBANDS.length - 1].h + 8; r = last;
  }
  NODES.filter(n => isDocked(n) && !n._off).forEach(n => {
    const B = nodeById(n.feeds), w = dockW(n);
    Object.assign(n, {x: B.x + B.w - w - 12, y: B.h > VNH ? B.y + Math.round(VSY + 5) : B.y + VNH - 12, w, h: 22, docked: true});   // grown: under the process line
  });
  const items = LEGEND_ORDER.filter(k => P_LEGEND[k] && k !== "chev").concat(NODES.some(isDocked) ? ["docked"] : []);
  VH = y + (items.length ? 30 + Math.ceil(items.length / VL.legendCols) * 22 + 10 : 0);
}
// Lines between badges, for the tour map and Run it's step map (G: where badges and row gaps are). A line goes
// straight down its lane; changing lanes, it turns in the latest row gap where both lanes are clear of other
// stations; two lines turning in one gap run 6 px apart. With no clear lane it rounds the left of its own.
function routeV(W, G) {
  const A = nodeById(W.a), B = nodeById(W.b), r = G.r, la = A.lane || 0, lb = B.lane || 0;
  const ax = G.x(A), ay = G.y(A), bx = G.x(B), by = G.y(B);
  const free = (lane, r0, r1) => !NODES.some(n => n.kind !== "file" && !n._off && (n.lane || 0) === lane && n._row >= r0 && n._row <= r1);
  const turn = g => { const k = G.used[g] = (G.used[g] || 0) + 1; return G.gapY(g) - (k - 1) * 6; };
  if (la === lb) return free(la, A._row + 1, B._row - 1) ? `M${ax} ${ay + r} V${by - r}` : ortho([[ax - r, ay], [ax - G.side, ay], [ax - G.side, by], [bx - r, by]]);
  for (let g = B._row - 1; g >= A._row; g--)
    if (free(la, A._row + 1, g) && free(lb, g + 1, B._row - 1)) { const y = turn(g); return ortho([[ax, ay + r], [ax, y], [bx, y], [bx, by - r]]); }
  const y = turn(B._row - 1);
  return ortho([[ax - r, ay], [ax - G.side, ay], [ax - G.side, y], [bx, y], [bx, by - r]]);
}
let VROWY = [], VROWB = [];                                     // each row's top and bottom, for the gaps between rows
// a line turns 5 px above the next row's cards: under the lit-path tabs, and inside the stage band when the next row starts another
const G_MAIN = {x: n => vBadge(n)[0], y: n => vBadge(n)[1], r: 12, side: 20, gapY: g => VROWB[g] + VL.rowH - VNH - 5, used: {}};   // 5 px above the next row's cards
const vFilePort = F => [F.x, F.y + 18];                        // a laned file's port: its left edge, by its name
function vPath(W) {
  const A = nodeById(W.a), B = nodeById(W.b), r = 12;
  if (W.vroute) return W.vroute(A, B, {vBadge, ortho, VL, NH, r});
  if (A.kind === "file") { const [px, py] = vFilePort(A), [bx, by] = vBadge(B); return `M${f1(px)} ${py} H${bx} V${by - r}`; }
  if (W.vfrom === "side") return ortho([[A.x + A.w + (A.stack ? 2 * DECK : 0), vBadge(A)[1]], [vBadge(B)[0], vBadge(A)[1]], [vBadge(B)[0], vBadge(B)[1] - r]]);
  return routeV(W, G_MAIN);
}
function vLegend() {
  const items = LEGEND_ORDER.filter(k => P_LEGEND[k] && k !== "chev").concat(NODES.some(isDocked) ? ["docked"] : []);
  if (!items.length) return "";
  const per = Math.ceil(items.length / VL.legendCols), top = VH - (30 + per * 22 + 10), cw = (VL.width - 8) / VL.legendCols;
  const cx = i => 18 + Math.floor(i / per) * cw, cy = i => top + 30 + (i % per) * 22;
  const icon = {
    wire: (x, y) => `<line class="tl" x1="${x}" y1="${y}" x2="${x + 30}" y2="${y}"/>`,
    dashWire: (x, y) => `<line class="tl" x1="${x}" y1="${y}" x2="${x + 30}" y2="${y}" stroke-dasharray="5 4"/>`,
    deck: (x, y) => `<rect class="deck" x="${x + 10}" y="${y - 3}" width="20" height="11" rx="3"/><rect class="deck" x="${x + 5}" y="${y - 5}" width="20" height="11" rx="3"/><rect class="front" x="${x}" y="${y - 7}" width="20" height="11" rx="3"/>`,
    box: (x, y) => `<rect class="front" x="${x}" y="${y - 6}" width="30" height="12" rx="3"/>`,
    file: (x, y) => `<path class="file" d="M${x} ${y - 7} H${x + 23} L${x + 30} ${y} V${y + 7} H${x} Z"/>`,
    dashFile: (x, y) => `<path class="file dash" d="M${x} ${y - 7} H${x + 23} L${x + 30} ${y} V${y + 7} H${x} Z"/>`,
    dashBox: (x, y) => `<rect class="front dotted" x="${x}" y="${y - 6}" width="30" height="12" rx="3"/>`,
    docked: (x, y) => `<rect class="front" x="${x}" y="${y - 7}" width="30" height="14" rx="3"/><path class="file" d="M${x + 14} ${y - 4} H${x + 22} L${x + 26} ${y} V${y + 4} H${x + 14} Z"/>`,
  };
  const text = {docked: "a small input, read by that step", wire: "data flows down the line", file: "an input file: click it for its format"};
  return `<g class="legend vlegend" aria-hidden="true"><text class="title" x="18" y="${top + 12}">LEGEND</text>
    ${items.map((k, i) => `${icon[k](cx(i), cy(i))}<text x="${cx(i) + 40}" y="${cy(i) + 4}">${k === "wire" || k === "file" ? text[k] : k === "docked" ? text.docked : P_LEGEND[k] || text[k]}</text>`).join("")}</g>`;
}
function mapMarkupV(prefix, interactive) {
  let h = "";
  G_MAIN.used = {};
  VBANDS.forEach(B => h += `<rect class="band" x="4" y="${B.y}" width="${VL.width - 8}" height="${B.h}" rx="14"/>
    <text class="lane-label" data-b="${B.s}" x="${VL.x0 + 22}" y="${B.y + 22}">${STAGES[B.s].t}</text>
    <text class="lane-sub ${STAGES[B.s].stack ? "par" : ""}" data-b="${B.s}" x="${VL.width - 18}" y="${B.y + 22}" text-anchor="end">${STAGES[B.s].s}</text>`);
  // the input file's ports join the main line, which runs down to the first step that reads it
  P_BUS.forEach(bus => {
    const F = nodeById(bus.from), ports = F.rows.map((r, i) => r.port && !r.own ? [SHEET_ROW(F, i) - 4, r] : null).filter(Boolean);
    if (!ports.length) return;
    ports.forEach(([py, r]) => h += `<path class="wire stub ${r.dash || r.opt ? "dash" : ""}" d="M${F.x} ${py} H${VL.x0}"/>`);
    bus.to.filter(([to, mode]) => !vOff(nodeById(to)) && (!HAS_MODES || !mode || mode === VMODE)).forEach(([to, mode]) => { const T = nodeById(to), [tx, ty] = vBadge(T);
      const band = VBANDS.find(B => T.y >= B.y && T.y < B.y + B.h), ry = band && !steps0(band).some(n => n._row < T._row) ? band.y - 4 : T.y - 9;   // across in the gap above its band, when it opens the band
      h += `<path data-a="${F.id}" data-b="${to}" ${onlyAttrs({only: mode}, "wire track")} d="${tx === VL.x0 ? `M${VL.x0} ${ports[0][0]} V${ty - 12}` : ortho([[VL.x0, ports[0][0]], [VL.x0, ry], [tx, ry], [tx, ty - 12]])}"/>`; });
  });
  [...P_CHEVRONS, ...WIRES].filter(W => !nodeById(W.a).mini && vWireOn(W)).forEach(W => h += `<path data-a="${W.a.split(".")[0]}" data-b="${W.b}" ${onlyAttrs(W, `wire track ${W.dash ? "dash" : ""}`)} d="${vPath(W)}"/>`);
  NODES.filter(n => n.mini && n.feeds).forEach(n => h += `<path data-a="${n.id}" data-b="${n.feeds}" ${onlyAttrs(n, "wire rel")} d="M0 0"/>`);   // known, not drawn
  h += vLegend();
  [...NODES].filter(n => !n._off).sort((a, b) => !!a.docked - !!b.docked).forEach(n => {
    const isIn = n.id in P_INPUTS, open = interactive && opensSomething(n.id);
    const attrs = open ? `tabindex="0" role="button" aria-label="${n.t}: ${isIn ? "show its format" : "open step"}"` : `aria-label="${n.t}"`;
    const dash = n.dashed ? 'stroke-dasharray="5 4"' : "";
    h += `<g class="node ${n.kind || "step"}${n.docked ? " docked" : ""}${n.dashed ? " dotted" : ""}" data-id="${n.id}" ${attrs} ${interactive && !open ? 'style="cursor:default"' : ""}>`;
    if (n.docked) {
      h += fileShape(n) + `<text class="ft" x="${f1(n.x + 9)}" y="${n.y + 15}" style="font-size:11px">${n.t}${interactive && n.id in P_INPUTS ? '<tspan class="chev-open" dx="5">›</tspan>' : ""}</text>`;
    } else if (n.kind === "file") {
      h += fileShape(n) + `
        <text class="ft" x="${f1(n.x + 14)}" y="${n.y + 22}">${n.t}</text>
        <text class="s" x="${f1(n.x + 14)}" y="${n.y + 38}">${n.s}</text>` + openPill(n, interactive);
      if (n.lane != null && WIRES.some(W => W.a === n.id)) { const [px, py] = vFilePort(n); h += `<circle class="port" cx="${f1(px)}" cy="${py}" r="4"/>`; }
      if (n.rows && n.rows.length) h += `<line class="rule" x1="${f1(n.x + 12)}" y1="${n.y + 48}" x2="${f1(n.x + n.w - 12)}" y2="${n.y + 48}"/>`;
      (n.rows || []).forEach((r, i) => {
        const y = SHEET_ROW(n, i);
        h += `<text class="col ${r.off ? "off" : ""}" x="${f1(n.x + 14)}" y="${y}">${r.k}</text>
          <text class="s" x="${f1(n.x + n.w - 16)}" y="${y}" text-anchor="end" ${r.off ? 'font-style="italic"' : ""}>${r.n}</text>`;
        if (r.port && !r.own) h += `<circle class="port ${r.opt ? "opt" : ""}" cx="${f1(n.x)}" cy="${y - 4}" r="4"/>`;
      });
    } else {
      const [cxB, cyB] = vBadge(n);
      if (n.stack) for (let k = 2; k >= 1; k--)
        h += `<rect class="deck" x="${f1(n.x + k * DECK)}" y="${n.y + k * DECK}" width="${f1(n.w)}" height="${n.h}" rx="10" ${dash}/>`;
      h += `<rect class="box" x="${f1(n.x)}" y="${n.y}" width="${f1(n.w)}" height="${n.h}" rx="10" ${dash}/>
        <g class="num vnum"><circle cx="${cxB}" cy="${cyB}" r="12" ${dash}/><text x="${cxB}" y="${cyB + 4}" text-anchor="middle"></text></g>
        <text class="t" x="${f1(n.x + 14)}" y="${f1(n.y + VTY)}">${n.t}</text>
        <text class="s" x="${f1(n.x + 14)}" y="${f1(n.y + VSY)}">${n.vs || n.s}</text>`;
      if (n.chip) {
        const label = chipText(n.chip), w = Math.min(12 + label.length * 5.8, n.w - 16);
        h += `<g class="chip"><rect x="${f1(n.x + n.w - w - 6)}" y="${n.y - 9}" width="${f1(w)}" height="18" rx="9"/>
          <text x="${f1(n.x + n.w - w / 2 - 6)}" y="${n.y + 4}" text-anchor="middle">${label}</text></g>`;
      }
    }
    h += `</g>`;
  });
  return h;
}

/* ───────────── Chapters → tours (§5) ─────────────
   One box, one step: a chapter whose parts own different boxes becomes one step per part. Parts stay only
   where one box does two things. With analysis modes, each mode has its own tour (a chapter's `mode`). */
const partsOf = c => c.parts || [c];
const pn = (c, j) => partsOf(c)[j].nodes || c.nodes;         // the boxes a part lights (its own `nodes`, else the chapter's)
const distinctParts = c => !!c.parts && new Set(c.parts.map(q => (q.nodes || c.nodes).join())).size > 1;
const SPLIT = CHAPTERS.flatMap(c => distinctParts(c)
  ? c.parts.map(q => ({...c, parts: undefined, ...q, short: q.splitShort || q.label, tag: q.splitTag || c.tag}))
  : [c]);
const TOURS = Object.fromEntries(MODE_IDS.map(m => [m, SPLIT.filter(c => !c.mode || c.mode === m)]));
// Numbers belong to the default run (RUN[0], or the mode's own entry): its steps are 1…n. A step that only
// another entry point runs comes after them, marked by that entry's initial: S1, S2 for -entry subset.
const mainRun = m => HAS_MODES ? (RUN.find(r => r.id === m) || RUN[0]) : RUN[0];
const inMain = (m, c) => c.nodes.some(id => mainRun(m).nodes.includes(id));
MODE_IDS.forEach(m => { TOURS[m] = [...TOURS[m].filter(c => inMain(m, c)), ...TOURS[m].filter(c => !inMain(m, c))]; });
const TOUR_TAGS = Object.fromEntries(MODE_IDS.map(m => {
  const seen = {}; let n = 0;
  return [m, TOURS[m].map(c => {
    if (inMain(m, c)) return {label: String(++n)};
    const e = RUN.find(r => r !== mainRun(m) && r.nodes.some(id => c.nodes.includes(id))) || {id: "other"};
    seen[e.id] = (seen[e.id] || 0) + 1;
    return {label: e.id[0].toUpperCase() + seen[e.id], entry: e.id};
  })];
}));
const stepLabel = (m, i) => (TOUR_TAGS[m][i] || {label: String(i + 1)}).label;
const mainCount = m => TOUR_TAGS[m].filter(t => !t.entry).length;
const stepNumber = (m, id) => { const i = TOURS[m].findIndex(c => c.nodes.includes(id)); return i < 0 ? "" : stepLabel(m, i); };

const TAG_LABEL = {tool: "Tool", opt: "Option", runs: "Runs"};
const tagsMarkup = tags => `<div class="tags">${tags.filter(([k]) => k !== "runs").map(([k, v]) =>   // where it runs is the eyebrow's job
  `<span class="tag ${k}"><i>${TAG_LABEL[k] || k}</i><span>${v}</span></span>`).join("")}</div>`;
const ruleLine = html => html ? `<div class="rule-line"><span class="lab">Rule</span><span class="rule-v">${html}</span></div>` : "";   // the one rule that decides, under the text
const ruleMarkup = html => `<div class="example rule"><span class="lab">The rule</span><div class="rule-v">${html}</div></div>`;

/* ───────────── Glossary (§5): a dotted underline and a one-line definition, once per step ───────────── */
function gloss(roots) {
  roots.forEach(root => P_GLOSSARY.forEach(([re, def]) => {
    if ((root.dataset.glossed || "").includes("|" + re.source)) return;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: t =>
      t.parentElement.closest(".gl, h3, .eyebrow, .tag, button, .seg, dl.io, .lab, th, pre, code, table") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    for (let t; (t = walk.nextNode());) {
      const m = t.nodeValue.match(re); if (!m) continue;
      const hit = t.splitText(m.index); hit.splitText(m[0].length);
      const span = document.createElement("span");
      span.className = "gl"; span.tabIndex = 0; span.dataset.def = def; span.textContent = m[0];
      hit.replaceWith(span);
      roots.forEach(r => r.dataset.glossed = (r.dataset.glossed || "") + "|" + re.source);   // once per step, across panels
      break;
    }
  }));
}
// Files and resources: folded by default with a one-line resource summary; the reader's choice is remembered.
let MORE = false;
try { MORE = localStorage.getItem(PAGE.id + "-more") === "1"; } catch (e) {}
const moreMarkup = io => {
  const res = ((io.find(([k]) => k === "Resources") || [])[1] || "").split(";")[0];
  return `<button type="button" class="more-btn" aria-expanded="${MORE}">Files and resources<span class="teaser" ${MORE ? "hidden" : ""}>· ${res}</span></button>
    <dl class="io" ${MORE ? "" : "hidden"}>${io.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
};
function wireMore(root) {
  const b = root.querySelector(".more-btn"); if (!b) return;
  b.onclick = () => {
    MORE = !MORE;
    try { localStorage.setItem(PAGE.id + "-more", MORE ? "1" : "0"); } catch (e) {}
    b.setAttribute("aria-expanded", MORE); root.querySelector("dl.io").hidden = !MORE; b.querySelector(".teaser").hidden = MORE;
  };
}

/* ───────────── Header and footer (§11), from page.json ───────────── */
const GH_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>`;
const LINK_ICON = {   // outline icons, 16 × 16, stroked in currentColor
  docs:   "M3.5 2h7.5a1 1 0 0 1 1 1v11.5H4.5a1 1 0 0 1-1-1z M3.5 13.5a1 1 0 0 1 1-1H12 M6 5h4 M6 7.5h4",
  paper:  "M4 1.5h5.5L13 5v9.5H4z M9.5 1.5V5H13 M6 8h5 M6 10.5h5 M6 13h3",
  method: "M8 4C6.5 2.8 4.2 2.5 1.5 2.8v10c2.7-.3 5 0 6.5 1.2 1.5-1.2 3.8-1.5 6.5-1.2v-10C11.8 2.5 9.5 2.8 8 4z M8 4v10",
  orcid:  "M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z M5.8 6.8v4.4 M5.8 4.9v.1 M7.9 6.8v4.4h1.4a2.2 2.2 0 0 0 0-4.4z",
  link:   "M6.5 9.5l3-3 M7 4.5l1.3-1.3a2.5 2.5 0 0 1 3.5 3.5L10.5 8 M9 11.5l-1.3 1.3a2.5 2.5 0 0 1-3.5-3.5L5.5 8",
};
const LINK_WORD = {docs: "Docs", paper: "Paper", method: "Method", orcid: "Author", link: "Link"};
function headerMarkup() {
  const L = [];
  if (PAGE.repo) L.push(`<a class="hl icon" href="${PAGE.repo}" title="${PAGE.name} on GitHub" aria-label="${PAGE.name} on GitHub">${GH_SVG}</a>`);
  if (PAGE.docs) L.push(`<a class="hl" href="${PAGE.docs}" title="${PAGE.name} documentation: parameters and usage" aria-label="Documentation: ${PAGE.name} parameters and usage">
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="${LINK_ICON.docs}"/></svg><span>Docs</span></a>`);
  (PAGE.links || []).forEach(l => L.push(`<a class="hl ref" href="${l.href}" title="${escH(l.title)}" aria-label="${escH(LINK_WORD[l.kind] || "Link")}: ${escH(l.title)}">
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="${LINK_ICON[l.kind] || LINK_ICON.link}"/></svg><span>${escH(l.word || LINK_WORD[l.kind] || "Link")}</span></a>`));
  L.push(`<button class="hl icon" id="theme" type="button" aria-label="Switch to dark theme" title="Switch to dark theme"></button>`);
  const mark = typeof brandMark === "function" ? brandMark() : typeof motifGlyph === "function" ? motifGlyph() : "";
  const home = PAGE.home && PAGE.home.name ? Object.assign({href: "index.html"}, PAGE.home) : null;   // from page.json or site.json; none on its own
  const crumb = home ? `<a class="home" href="${escH(home.href)}">${home.icon || ""}${escH(home.name)}</a><span class="sep" aria-hidden="true">/</span>` : "";
  return `<nav class="brand" aria-label="Breadcrumb">${crumb}<span class="here" aria-current="page">${mark}${PAGE.name}</span></nav><nav class="links" aria-label="Links">${L.join("")}</nav>`;
}
function footerMarkup() {
  const team = PAGE.team || "";                                 // from page.json or site.json
  const left = [PAGE.name, team, PAGE.credit].filter(Boolean).join(" · ");   // one line: who, then which versions
  const right = [`framework ${PD_VERSION}`, PAGE.describes ? escH(PAGE.describes) : ""].filter(Boolean).join(" · ");
  return `<span>${left}</span><span class="stamp" title="The page framework it was built with, and the pipeline version it describes">${right}</span>`;
}

/* ───────────── Section shells: the page's body.html marks where each goes with data-pd ───────────── */
const MODEBAR = `<div class="modebar"><span class="eyebrow">Mode</span><div class="seg modeseg" role="tablist" aria-label="Mode"></div></div>`;
const BD_OUT = () => `<div class="bd-out">
          <div class="bd-outhead"><div class="eyebrow">Your command</div><button class="btn" id="bdCopy" type="button">Copy</button></div>
          <pre class="cmd" id="bdCmd"></pre>
          <p class="bd-phone">The command for this entry point with only what it needs. Pick options, and see which ones each step reads, on a wider screen.</p>
          <div id="bdWarn"></div>
          <p class="muted" id="bdHidden"></p>
          ${P_RUN_NOTE ? `<p class="callout">${P_RUN_NOTE}</p>` : ""}
        </div>`;
const SHELL = {
  tour: () => {
    const nav = `<div class="tour-nav">
          <button class="btn" id="back" type="button">← Back</button>
          <span class="dots" id="dots" role="tablist" aria-label="Steps"></span>
          <button class="btn primary" id="next" type="button">Next →</button>
        </div>`;
    const mapPart = `<div class="tour-map"><div class="map-bar">${HAS_MODES ? `<div class="tour-modebar"><span class="eyebrow">Mode</span><div class="seg modeseg" id="tourMode" role="tablist" aria-label="Mode shown on the map"></div></div>` : ""}
          <span class="map-entry" id="mapEntry" hidden></span></div>
        <button class="zoom-btn" type="button" aria-label="Enlarge the picture">Enlarge</button><svg id="map" viewBox="${mapViewBox()}" role="group" aria-label="Pipeline diagram"></svg></div>`;
    const scenePart = `<div class="tour-scene">
        <div class="scene"><button class="zoom-btn" type="button" aria-label="Enlarge the picture">Enlarge</button><svg id="scene" viewBox="0 0 560 330" aria-hidden="true"></svg></div>
        <div id="example"></div>
      </div>`;
    const toggle = `<button class="map-toggle" id="mapToggle" type="button" aria-expanded="false" aria-controls="map">Show the map</button>`;   // phones only
    return VERT   // vertical (§3): the map in the left half, the step beside it; horizontal: the map across the top
      ? `<div class="tour vertical" id="tour">${toggle}${mapPart}<div class="tour-right">${nav}${scenePart}<div class="tour-info"><div id="tourInfo"></div></div></div></div>`
      : `<div class="tour horizontal" id="tour">${toggle}${mapPart}${scenePart}<div class="tour-info">${nav}<div id="tourInfo"></div></div></div>`;
  },
  outputs: () => `${HAS_MODES ? MODEBAR : ""}<div class="outs"><div><p class="ot-key" id="outKey" hidden></p><ul class="otree" id="outTree"></ul></div><div class="odet" id="outDet" aria-live="polite"></div></div>`,
  run: () => VERT && !HAS_MODES ? `<div class="modes v ${RUN.length < 2 ? "single" : ""}">
      <div class="run-pick">   <!-- the vertical layout (§4): pick an entry, see what it runs, read what it is for -->
        ${RUN.length > 1 ? `<div class="run-entries"><div class="eyebrow">Entry point</div><div class="pills vlist" id="pills" role="tablist" aria-label="Entry points" aria-orientation="vertical"></div></div>` : ""}
        <div class="run-map"><div class="eyebrow">What it runs</div><svg id="rMap" role="img" aria-label="The steps this entry point runs"></svg></div>
        <div class="run-desc"><div id="modeText"></div><button class="linkbtn" id="runMapGo" type="button">Show on the tour map ↑</button></div>
      </div>
      <div class="mode-body"><div><div class="bd-form" id="bdForm"></div></div>${BD_OUT()}</div>
    </div>` : `${HAS_MODES ? MODEBAR : ""}<div class="modes ${HAS_MODES || RUN.length < 2 ? "single" : ""}">
      ${HAS_MODES ? "" : `<div class="pills" id="pills" role="tablist" aria-label="Entry points" ${RUN.length < 2 ? "hidden" : ""}></div>`}
      <div class="mode-body">
        <div><div id="modeText"></div><div class="bd-form" id="bdForm"></div></div>${BD_OUT()}
      </div>
    </div>`,
  which: () => `<div class="which">
      <div class="which-scale"><svg id="whichScale" viewBox="${P_WHICH.viewBox || "0 0 1240 150"}" role="img" aria-label="${escH(P_WHICH.label || "")}"></svg></div>
      <div class="which-cards" id="whichCards"></div>
      ${P_WHICH.src ? `<p class="wh-src">${P_WHICH.src}</p>` : ""}
    </div>`,
  find: () => `<div class="find ${VERT ? "v" : "h"}">
      <div class="fx-mapcol">
        <div class="fx-maphead"><div class="eyebrow">Where it lives</div>
          <div class="fx-key"><span><i class="k-sel"></i>reads it</span><span><i class="k-use"></i>later</span></div></div>
        <div class="fx-map"><svg id="fxMap" viewBox="${mapViewBox()}" role="group" aria-label="Pipeline map: click a step to list the flags it reads"></svg></div>
      </div>
      <div class="fx-main">
        <div class="fx-search">
          <svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.2"/><path d="M11.5 11.5 L16 16"/></svg>
          <input id="fxQ" type="text" role="combobox" aria-expanded="true" aria-controls="fxList" aria-autocomplete="list"
                 autocomplete="off" spellcheck="false" placeholder="find a flag, column, file or step" aria-label="Find a flag, column, file or step">
          <kbd aria-hidden="true">/</kbd>
        </div>
        <div class="fx-filter" id="fxFilter"></div>
        <div class="fx-list" id="fxList" role="listbox" aria-label="Flags and results"></div>
      </div>
    </div>`,
};
document.querySelector("header.top").innerHTML = headerMarkup();
document.querySelector("footer").innerHTML = footerMarkup();
const SHELL_NEEDS = {which: P_WHICH, find: P_INDEX};                // a slot without its data stays empty
Object.keys(SHELL).forEach(k => { const el = slot(k); if (el && SHELL_NEEDS[k] !== null) el.outerHTML = SHELL[k](); });

/* ───────────── Intro and operation motif (§11): the hero motif is the page's only load animation ───────────── */
if ($("journey") && typeof journeySvg === "function") $("journey").innerHTML = journeySvg();
if (typeof motifMark === "function") document.querySelector(".hero").insertAdjacentHTML("beforeend", motifMark());
if (typeof motifGlyph === "function")
  document.querySelectorAll("section > .sec-head").forEach(s => s.insertAdjacentHTML("beforebegin", `<div class="motif-div" aria-hidden="true">${motifGlyph()}</div>`));

/* ───────────── The tour ───────────── */
layoutNodes();
const map = $("map"), scene = $("scene"), info = $("tourInfo"), example = $("example"),
      dotsEl = $("dots"), back = $("back"), next = $("next"), tourCard = $("tour");
let step = 0, part = 0, tourMode = null, pageMode = MODE_IDS[0], TOUR = [], inputOpen = null;
const dots = [];
const TAB_WORDS = {up: "feeds in →", down: "→ uses it"};   // the lit-path tabs (§4)
const HANDOFF_MARK = {In: "var(--gold)", Out: "var(--accent)"};

// band labels, step numbers and per-mode sub-lines follow the mode (every copy of the map)
function paintMap(svg, m) {
  svg.querySelectorAll(".lane-label[data-b]").forEach(t => { const st = STAGES[+t.dataset.b], bm = st.byMode && st.byMode[m]; t.textContent = bm ? bm[0] : st.t; });
  svg.querySelectorAll(".lane-sub[data-b]").forEach(t => {
    const st = STAGES[+t.dataset.b], bm = st.byMode && st.byMode[m];
    t.textContent = bm ? bm[1] : st.s; t.classList.toggle("par", !!(bm ? bm[2] : st.stack));
  });
  svg.querySelectorAll(".wire[data-only]").forEach(w => w.style.display = w.dataset.only === m ? "" : "none");
  svg.querySelectorAll(".node").forEach(g => {
    const n = nodeById(g.dataset.id), mine = n.modes.includes(m);
    g.classList.toggle("other", !mine);
    if (n.sByMode) { const s = g.querySelector("text.s"); if (s) s.textContent = n.sByMode[m]; }
    const num = g.querySelector(".num"); if (!num) return;
    const k = mine ? stepNumber(m, n.id) : "";
    num.querySelector("text").textContent = k; num.style.visibility = k === "" ? "hidden" : "";
  });
}
function drawTourMap() {                                       // drawn again when the page's state changes (PD.redraw)
  map.innerHTML = mapMarkup("t", true); map.setAttribute("viewBox", mapViewBox());
  map.querySelector("defs").insertAdjacentHTML("beforeend", Object.entries(HANDOFF_MARK).map(([k, col]) =>
    `<marker id="tarr${k}" viewBox="0 0 8 8" refX="6" refY="4" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="${col}"/></marker>`).join(""));
  map.querySelectorAll(".node[role=button]").forEach(g => {
    const open = () => {                                       // a box opens its own step (or part); another mode's box switches mode first
      const id = g.dataset.id;
      if (id in P_INPUTS) return openInput(id);
      if (!locate(id)) { const m = MODE_IDS.find(x => TOURS[x].some(c => c.nodes.includes(id))); if (m) setPageMode(m); }
      const at = locate(id); if (at) goStep(...at);
    };
    g.addEventListener("click", open);
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    if (!nodeById(g.dataset.id).kind) {                       // on the overview, pointing at a step previews its lit path
      g.addEventListener("pointerenter", () => previewPath([g.dataset.id])); g.addEventListener("pointerleave", () => previewPath(null));
      g.addEventListener("focus", () => previewPath([g.dataset.id])); g.addEventListener("blur", () => previewPath(null));
    }
  });
  if (tourMode) paintMap(map, tourMode);
  paintEntry();
}
function setTourMode(m) {
  if (m === tourMode) return;
  tourMode = m; TOUR = TOURS[m];
  if (VERT && HAS_MODES && VMODE !== m) { VMODE = m; layoutNodes(); drawTourMap(); }   // the vertical map shows one mode
  else paintMap(map, m);
  dotsEl.innerHTML = `<i data-i="-1" tabindex="0" role="tab" class="ov" title="The whole pipeline" aria-label="The whole pipeline"><svg viewBox="0 0 12 10" aria-hidden="true"><path d="M2.5 2.5h7M2.5 5h7M2.5 7.5h7"/></svg></i>` + TOUR.map((c, i) => {
    const k = partsOf(c).length, multi = k > 1;   // a step with parts: a capsule, one segment per part, filled as the tour goes
    return `${i && i === mainCount(m) ? '<span class="dot-sep" aria-hidden="true"></span>' : ""}<i data-i="${i}" tabindex="0" role="tab" title="Step ${stepLabel(m, i)}: ${c.short}${multi ? `, ${k} parts` : ""}" aria-label="Step ${stepLabel(m, i)}: ${c.short}" class="${TOUR_TAGS[m][i] && TOUR_TAGS[m][i].entry ? "extra" : ""} ${multi ? "multi" : ""}" ${multi ? `style="--k:${k}"` : ""}>${multi ? partsOf(c).map((q, j) => `<b data-p="${j}" title="${q.label || ""}"></b>`).join("") : ""}</i>`; }).join("");
  dots.length = 0; dots.push(...dotsEl.querySelectorAll("i"));   // the default run's steps, a gap, then other entry points' steps
  dots.forEach(d => {
    d.onclick = e => goStep(+d.dataset.i, e.target.dataset.p ? +e.target.dataset.p : 0);   // -1: the overview; a capsule's segment: that part
    d.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goStep(+d.dataset.i); } };
  });
  queueFit();
}
const locate = id => {
  const i = TOUR.findIndex(c => c.nodes.includes(id)); if (i < 0) return null;
  const c = TOUR[i]; return [i, Math.max(0, partsOf(c).findIndex((q, j) => pn(c, j).includes(id)))];
};
function openInput(id) { inputOpen = id; goStep(step, part, P_INPUTS[id]); }
function goStep(i, p = 0, inp = null) {                       // inp: an input's view; the tour keeps its place underneath
  if (!inp) inputOpen = null;
  if (!inp) step = i < 0 ? -1 : Math.min(TOUR.length - 1, i);
  tourCard.classList.toggle("ov", step < 0 && !inp);
  map.classList.remove("previewing");
  if (step < 0 && !inp) return showOverview();
  if (!inp && mapEntry) setMapEntryQuiet(null);                   // picking a step leaves Run it's view
  map.querySelectorAll(".run-lit").forEach(x => x.classList.remove("run-lit"));
  const c = TOUR[Math.max(step, 0)], ps = partsOf(c);
  if (!inp) part = Math.max(0, Math.min(ps.length - 1, p));
  const d = Object.fromEntries(Object.entries(inp || {...c, ...ps[part]}).map(([k, x]) => [k, k === "scene" ? x : pv(x)]));
  dots.forEach(el => { const on = +el.dataset.i === step; el.classList.toggle("on", on); el.setAttribute("aria-selected", on);   // an input view keeps the step's dot
    el.querySelectorAll("b").forEach((b, j) => b.classList.toggle("f", on && j <= part)); });
  map.querySelectorAll(".wire.only-step").forEach(w => w.classList.toggle("on", !inp && step >= 0 && c.nodes.includes(w.dataset.step)));
  litPath(new Set(inp ? [inputOpen] : pn(c, part)));
  if (inp) {
    info.innerHTML = `<div class="tour-text">
      <div class="eyerow"><div class="eyebrow">Input · ${d.flag}</div></div>
      <h3><span class="h-code">${d.t}</span></h3><p>${d.p}</p>
      <div class="tablewrap"><table class="res cols"><thead><tr>${d.head.map(x => `<th>${x}</th>`).join("")}</tr></thead>
        <tbody>${d.rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      ${d.note ? `<p class="in-skip">${d.note}</p>` : ""}${ruleLine(d.rule)}
      ${d.example ? `<div class="in-ex"><div class="bd-outhead"><div class="eyebrow">${d.exampleLab}</div><button class="btn" id="exCopy" type="button">Copy</button></div>
        <pre class="cmd">${escH(d.example)}</pre></div>` : ""}</div>`;
    const cp = info.querySelector("#exCopy"); if (cp) cp.onclick = ev => copyText(d.example, ev.currentTarget);
  } else {
    const seg = ps.length > 1 ? `<div class="seg" role="tablist" aria-label="Parts of this step">${ps.map((q, j) =>
      `<button type="button" role="tab" data-p="${j}" class="${j === part ? "on" : ""}" aria-selected="${j === part}"><b>${j + 1}</b> ${q.label}</button>`).join("")}</div>` : "";
    info.innerHTML = `<div class="tour-text">
      <div class="eyerow"><div class="eyebrow">${(t => t.entry ? `Step ${t.label} · <code class="eb-code">${CONFIG.modeFlag || "-entry"} ${t.entry}</code> only` : `Step ${t.label} of ${mainCount(tourMode)}`)(TOUR_TAGS[tourMode][step] || {label: step + 1})} · ${d.tag}</div>${seg}</div>
      <h3>${d.t}</h3><p>${d.p}</p>${ruleLine(d.rule)}
      ${tagsMarkup(d.tags)}
      <div class="why">${d.why}</div>
      ${moreMarkup(d.io)}${deeperMarkup(c)}</div>`;
    info.querySelectorAll(".seg button").forEach(b => b.onclick = () => goStep(step, +b.dataset.p));
    info.querySelectorAll("[data-topic]").forEach(b => b.onclick = () => openTopic(b.dataset.topic, true));
    wireMore(info);
  }
  example.innerHTML = "";
  delete info.dataset.glossed; delete example.dataset.glossed;
  gloss([info, example]);
  scene.innerHTML = d.scene();
  const last = !inp && step === TOUR.length - 1 && part === ps.length - 1, nextMode = MODE_IDS[MODE_IDS.indexOf(tourMode) + 1];
  back.disabled = !!inp;
  next.disabled = last && !nextMode;
  next.textContent = inp ? (step < 0 ? "Overview →" : `Step ${stepLabel(tourMode, step)} →`) : last && nextMode ? `${nextMode} tour →` : "Next →";
  PD_HOOKS.step.forEach(f => f(step < 0 ? null : c, part, inp));
}
// the step's deep dives, if the page has any (they register after the core, so the first view may have none)
const deeperMarkup = c => { const ts = TOPICS.filter(t => c.nodes.includes(t.step));
  return ts.length ? `<div class="deeper"><span>Go deeper</span>${ts.map(t => `<button type="button" class="linkbtn" data-topic="${t.id}">${t.t} ↓</button>`).join("")}</div>` : ""; };
function setMapEntryQuiet(entry) { mapEntry = entry; const e = $("mapEntry"); if (e) e.hidden = !entry; paintEntry(); }
// The tour opens on the whole pipeline: nothing lit or faded, the steps listed by stage. Next starts the tour.
function showOverview() {
  const run = mapEntry && RUN.find(r => r.id === mapEntry), runs = run ? new Set(runNodes(run)) : null;
  dots.forEach(el => { const on = +el.dataset.i === -1; el.classList.toggle("on", on); el.setAttribute("aria-selected", on); });
  map.querySelectorAll(".wire.only-step").forEach(w => w.classList.toggle("on", !!runs && runs.has(w.dataset.step)));
  litPath(new Set());
  map.querySelectorAll(".wire[data-a]").forEach(w => w.classList.toggle("run-lit", !!runs && (runs.has(w.dataset.a) || nodeById(w.dataset.a).kind === "file") && runs.has(w.dataset.b)));
  map.querySelectorAll(".node").forEach(g => g.classList.toggle("run-lit", !!runs && runs.has(g.dataset.id) && !nodeById(g.dataset.id).kind));
  const T = TOUR, n = mainCount(tourMode);
  const label = s => { const st = STAGES[s], bm = st.byMode && st.byMode[tourMode]; return bm ? bm[0] : st.t; };
  const groups = [];
  // every box of every step, under its own stage (a step with two boxes lists both, with the step's number)
  T.forEach((c, i) => c.nodes.map(nodeById).filter(nd => !nd.kind && !nd._off).forEach(nd => {
    const tag = TOUR_TAGS[tourMode][i], key = tag.entry ? "e:" + tag.entry : "s:" + nd.c, g = groups[groups.length - 1];
    if (g && g.key === key) g.items.push([i, nd]); else groups.push({key, title: tag.entry ? `Only with <code>${CONFIG.modeFlag || "-entry"} ${tag.entry}</code>` : esc(label(nd.c)), items: [[i, nd]]}); }));
  const ov = typeof OVERVIEW !== "undefined" ? OVERVIEW : {};
  info.innerHTML = `<div class="tour-text ov-text">
      <div class="eyerow"><div class="eyebrow">${run ? `What <code class="eb-code">${CONFIG.modeFlag || "-entry"} ${run.id}</code> runs` : "The whole pipeline"}</div></div>
      <h3>${ov.t || `${n} steps, ${VERT ? "top to bottom" : "left to right"}`}</h3>
      <p>${ov.p || "Every box on the map is a step, numbered in the order the tour takes them. Pick one, or start at the first; an input file opens its format."}</p>
      <div class="ov-list">${groups.map(g => `<div class="ov-group"><div class="eyebrow">${g.title}</div>${g.items.map(([i, nd]) => {
        const c = T[i], off = runs && !c.nodes.some(id => runs.has(id));
        return `<button type="button" class="ov-step ${off ? "off" : ""} ${TOUR_TAGS[tourMode][i].entry ? "extra" : ""}" data-i="${i}" data-id="${nd.id}"><b>${stepLabel(tourMode, i)}</b><span>${esc(nd.t)}</span><em>${esc(nd.vs || String(nd.s).split(" · ")[0])}</em></button>`; }).join("")}</div>`).join("")}</div></div>`;
  info.querySelectorAll(".ov-step").forEach(b => { const ids = () => [b.dataset.id];
    b.onclick = () => { const at = locate(b.dataset.id); at ? goStep(...at) : goStep(+b.dataset.i); };
    b.onpointerenter = b.onfocus = () => previewPath(ids()); b.onpointerleave = b.onblur = () => previewPath(null); });
  example.innerHTML = ""; scene.innerHTML = "";
  back.disabled = true; next.disabled = false; next.textContent = "Start →";
}
// Lit path: wires into the step gold, out of it accent; the boxes at their other ends get a tab hanging from their
// bottom edge (always that one place); everything unrelated steps back a little. Hidden wires take no part.
// The map's view: the lit path (default), the whole pipeline with nothing faded, or one entry point's steps
// (from Run it), the rest faded and nothing lit.
let mapEntry = null;
function setMapEntry(entry) {                                   // from Run it: the overview, with one entry point's steps lit
  mapEntry = entry;
  const e = $("mapEntry");
  if (e) {
    e.hidden = !entry;
    if (entry) { e.innerHTML = `Showing what <code>${CONFIG.modeFlag || "-entry"} ${escH(entry)}</code> runs <button type="button" aria-label="Show every step">×</button>`; e.querySelector("button").onclick = () => { setMapEntry(null); }; }
  }
  paintEntry();
  goStep(-1);
}
function paintEntry() {                                         // the steps an entry point doesn't run step back
  const run = mapEntry && RUN.find(r => r.id === mapEntry), on = run ? new Set(runNodes(run)) : null;
  const off = id => !!on && !on.has(id) && nodeById(id).kind !== "file";
  map.querySelectorAll(".node").forEach(g => g.classList.toggle("off-run", off(g.dataset.id)));
  map.querySelectorAll(".wire[data-a]").forEach(w => w.classList.toggle("off-run", off(w.dataset.a) || off(w.dataset.b)));
}
// The overview shows the whole map quietly; pointing at a step (on the map or in the list) lights its path for a
// moment, as the step itself would. Not in Run it's view, which has its own lighting.
function previewPath(ids) {
  if (step >= 0 || inputOpen || mapEntry) return;
  map.classList.toggle("previewing", !!ids);
  litPath(new Set(ids || []), !!ids);
}
function litPath(S, preview = false) {
  const up = new Set(), down = new Set();
  if (step < 0 && !inputOpen && !preview) {                                  // the overview: nothing lit, nothing faded
    map.querySelectorAll(".wire[data-a]").forEach(w => { w.classList.remove("lit-in", "lit-out", "lit-own", "lit-dim"); if (w.hasAttribute("marker-end")) w.setAttribute("marker-end", "url(#tarr)"); });
    map.querySelectorAll(".node").forEach(g => { g.classList.toggle("sel", S.has(g.dataset.id)); g.classList.remove("lit-up", "lit-down", "lit-dim"); g.querySelector(".lit-tab")?.remove(); });
    return {up, down};
  }
  map.querySelectorAll(".wire[data-a]").forEach(w => {
    const shown = (!w.dataset.only || w.dataset.only === tourMode) && (!w.classList.contains("only-step") || w.classList.contains("on"));
    const a = w.dataset.a, b = w.dataset.b, isIn = shown && S.has(b) && !S.has(a), isOut = shown && S.has(a) && !S.has(b);
    const isOwn = shown && S.has(a) && S.has(b);
    w.classList.toggle("lit-in", isIn); w.classList.toggle("lit-out", isOut); w.classList.toggle("lit-own", isOwn);
    w.classList.toggle("lit-dim", shown && !isIn && !isOut && !isOwn);
    if (w.hasAttribute("marker-end")) w.setAttribute("marker-end", `url(#${isIn ? "tarrIn" : isOut || isOwn ? "tarrOut" : "tarr"})`);
    if (isIn) up.add(a);
    if (isOut) down.add(b);
  });
  map.querySelectorAll(".node").forEach(g => {
    const id = g.dataset.id, n = nodeById(id);
    g.classList.toggle("sel", S.has(id));
    g.classList.toggle("lit-up", up.has(id)); g.classList.toggle("lit-down", down.has(id));
    g.classList.toggle("lit-dim", !S.has(id) && !up.has(id) && !down.has(id));
    g.querySelector(".lit-tab")?.remove();
    if ((!up.has(id) && !down.has(id)) || n.docked) return;        // a docked file lights up in its card, with no tab
    const u = up.has(id), x = n.x + 12, yb = n.y + (n.kind === "file" || VERT ? n.h : NH), H = 15, r = 5;
    g.insertAdjacentHTML("beforeend", `<g class="lit-tab ${u ? "up" : "down"}"><path class="fill"/><path class="edge"/>
      <text x="${f1(x + 8)}" y="${yb + 11}">${u ? TAB_WORDS.up : TAB_WORDS.down}</text></g>`);
    const tab = g.querySelector(".lit-tab"), w = tab.querySelector("text").getComputedTextLength() + 16, b = yb + H;
    const sides = `M${f1(x)} ${yb} V${b - r} Q${f1(x)} ${b} ${f1(x + r)} ${b} H${f1(x + w - r)} Q${f1(x + w)} ${b} ${f1(x + w)} ${b - r} V${yb}`;
    tab.querySelector(".edge").setAttribute("d", sides);                                    // sides and bottom; the box's own edge is the top
    tab.querySelector(".fill").setAttribute("d", sides.replace(`M${f1(x)} ${yb}`, `M${f1(x)} ${yb + 1}`).replace(/V[\d.]+$/, `V${yb + 1} Z`));
  });
  return {up, down};
}
const forward = () => {
  if (inputOpen) return goStep(step, part);
  if (step < 0) return goStep(0);
  if (part < partsOf(TOUR[step]).length - 1) return goStep(step, part + 1);
  if (step < TOUR.length - 1) return goStep(step + 1, 0);
  const nm = MODE_IDS[MODE_IDS.indexOf(tourMode) + 1];
  if (nm) setPageMode(nm);
};
const backward = () => inputOpen ? goStep(step, part)
                     : part > 0 ? goStep(step, part - 1)
                     : step > 0 ? goStep(step - 1, partsOf(TOUR[step - 1]).length - 1) : goStep(-1);
// phones: Back / Next sit at the bottom of the screen (core.css); after one, the step starts in view. A
// sideways swipe across the step does the same, except over something that scrolls sideways or the map.
const stepTop = () => { if (!PHONE()) return; const r = tourCard.querySelector(".tour-scene, .tour-info").getBoundingClientRect();
  if (r.top < 0) (VERT ? tourCard.querySelector(".tour-right") : tourCard).scrollIntoView({block: "start", behavior: reducedMotion() ? "auto" : "smooth"}); };
back.onclick = () => { backward(); stepTop(); };
next.onclick = () => { forward(); stepTop(); };
{ let sx = 0, sy = 0, on = false;
  tourCard.addEventListener("touchstart", e => { const t = e.touches[0]; on = e.touches.length === 1 && !e.target.closest(".tour-map, .journey-wrap, .df-wrap, .plot-wrap, pre, .tablewrap, .seg, input, select"); sx = t.clientX; sy = t.clientY; }, {passive: true});
  tourCard.addEventListener("touchend", e => { if (!on || !PHONE()) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.6 * Math.abs(dy)) { dx < 0 ? forward() : backward(); stepTop(); } }, {passive: true}); }
document.addEventListener("keydown", e => {
  const a = document.activeElement;
  if (a && (["INPUT", "SELECT", "TEXTAREA"].includes(a.tagName) || a.isContentEditable)) return;
  const r = tourCard.getBoundingClientRect();
  if (r.top > innerHeight * .7 || r.bottom < innerHeight * .3) return;
  if (e.key === "ArrowRight") { e.preventDefault(); forward(); }
  if (e.key === "ArrowLeft") { e.preventDefault(); backward(); }
});
drawTourMap();
setTourMode(MODE_IDS[0]);
goStep(-1);
// The tour card keeps one height whatever the step: the tallest step or input view sets it, measured again
// when the width, the fonts or the page's state change.
const PHONE = () => typeof matchMedia === "function" && matchMedia("(max-width: 700px)").matches;   // the phone layout (core.css)
function fitTour() {
  if (!tourCard || window.PD_CHECKING) return;
  const keep = [step, part, inputOpen], vert = VERT && innerWidth > 1100;
  tourCard.style.minHeight = tourCard.style.height = "";
  if (PHONE()) return;                                          // on a phone the card follows its step: the buttons sit above it
  let max = 0;
  goStep(-1); max = tourCard.offsetHeight;
  TOUR.forEach((c, i) => partsOf(c).forEach((_, j) => { goStep(i, j); max = Math.max(max, tourCard.offsetHeight); }));
  if (!vert) Object.keys(P_INPUTS).forEach(id => { openInput(id); max = Math.max(max, tourCard.offsetHeight); });
  keep[2] ? openInput(keep[2]) : goStep(keep[0], keep[1]);
  tourCard.style.minHeight = max + "px";   // an input view taller than every step may grow the card a little
}
// phones: the map is folded away until asked for (the step, its picture and the buttons come first)
{ const t = typeof $ === "function" && $("mapToggle");
  if (t) t.onclick = () => { const open = tourCard.classList.toggle("map-open"); t.setAttribute("aria-expanded", open); t.textContent = open ? "Hide the map" : "Show the map"; }; }
// Enlarge (phones): a picture opens on its own, at a size its words can be read, scrolling both ways
{ const box = document.createElement("div");
  box.className = "zoom"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Enlarged picture");
  box.innerHTML = `<div class="zoom-bar"><span>Scroll to look around</span><button class="btn" type="button">Close</button></div><div class="zoom-body"></div>`;
  document.body.appendChild(box);
  const body = box.querySelector(".zoom-body"), shut = () => { box.hidden = true; body.innerHTML = ""; document.documentElement.classList.remove("zoomed"); if (box._from) box._from.focus(); };
  box.querySelector("button").onclick = shut;
  box.addEventListener("click", e => { if (e.target === box || e.target === body) shut(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) shut(); });
  document.addEventListener("click", e => {
    const b = e.target.closest(".zoom-btn"); if (!b) return;
    const svg = b.parentElement.querySelector("svg"); if (!svg) return;
    const c = svg.cloneNode(true), vb = (svg.getAttribute("viewBox") || "0 0 560 330").split(/[\s,]+/).map(Number);
    c.removeAttribute("id"); c.removeAttribute("style"); c.querySelectorAll(".spot, .zoom-btn").forEach(x => x.remove());
    c.style.width = Math.max(720, vb[2]) + "px"; c.style.height = "auto"; c.style.maxWidth = "none";
    body.innerHTML = ""; body.appendChild(c); box._from = b; box.hidden = false; document.documentElement.classList.add("zoomed");
    box.querySelector("button").focus();
  }); }
{ const j = $("journey"); if (j && j.parentElement) j.insertAdjacentHTML("beforebegin", '<button class="zoom-btn" type="button" aria-label="Enlarge the picture">Enlarge</button>'); }   // the hero story
var fitTimer = 0;
function queueFit() { clearTimeout(fitTimer); fitTimer = setTimeout(fitTour, 80); }
queueFit();
if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") document.fonts.ready.then(queueFit);
if (typeof addEventListener === "function") addEventListener("resize", queueFit);

/* ───────────── What you get (§8) ─────────────
   OUTPUTS: a list, or one list per analysis mode. `p` is the path under the results folder (a trailing / for a
   folder; "a.tsv, b.txt" for files read together). The list is drawn as a tree of folders and files, each with
   an icon for its type (read from the extension; `kind` overrides it). `by` lists the boxes that make a file
   (linked to their steps); `first` marks the one to read first. `peek` shows what the reader sees on opening it:
   {adata}: an AnnData object as Python prints it, {table}: a data frame, {plot}: a drawing with parts to click,
   {ls}: a folder's contents, {text}: anything else. Peeks are illustrative: `note` says what they are. */
const outTree = $("outTree"), outDet = $("outDet");
// A box that scrolls on its own fades at an edge with more beyond it, so it reads as scrollable (the outputs tree)
function edgeFade(box) {
  if (!box) return;
  const set = () => { const more = box.scrollHeight - box.clientHeight;
    box.classList.toggle("fade-b", more > 2 && box.scrollTop < more - 2);
    box.classList.toggle("fade-t", more > 2 && box.scrollTop > 2); };
  box.addEventListener("scroll", set, {passive: true});
  if (typeof ResizeObserver !== "undefined") { const ro = new ResizeObserver(set); ro.observe(box); [...box.children].forEach(c => ro.observe(c)); }
  set();
}
edgeFade(outTree && outTree.parentElement);
let outPick = 0;
const outShut = new Set();                                     // folders the reader closed
const FILE_KINDS = [[/\.h5ad$/, "h5ad"], [/\.h5$/, "h5"], [/\.(csv|tsv)(\.gz)?$/, "table"], [/\.(png|pdf|svg|jpe?g)$/, "image"],
  [/\.pkl$/, "pkl"], [/\.html$/, "html"], [/\.json$/, "json"], [/\.f(ast)?q(\.gz)?$/, "fastq"]];
const firstFile = p => p.split(/,\s*/)[0];
const fileKind = o => o.kind || (/\/$/.test(firstFile(o.p)) ? "folder" : (FILE_KINDS.find(([re]) => re.test(firstFile(o.p))) || [0, "file"])[1]);
const FILE_ICON = {                                            // 18 × 18; colours in core.css (--fi-*)
  folder: `<path class="fi-dir" d="M1.5 4.6c0-.9.7-1.6 1.6-1.6h3.6l1.6 1.8h6.6c.9 0 1.6.7 1.6 1.6v7.5c0 .9-.7 1.6-1.6 1.6H3.1c-.9 0-1.6-.7-1.6-1.6z"/>`,
  h5ad: `<rect class="fi-var" x="5.2" y="1.2" width="8" height="3" rx=".7"/><rect class="fi-x" x="5.2" y="5.2" width="8" height="8" rx=".9"/>
    <rect class="fi-obs" x="14.2" y="5.2" width="2.8" height="8" rx=".7"/><rect class="fi-obsm" x="1" y="5.2" width="3.2" height="8" rx=".7"/>
    <rect class="fi-lay" x="5.2" y="14.2" width="8" height="2.6" rx=".7"/>`,
  h5: `<rect class="fi-line" x="2" y="2" width="14" height="14" rx="2.5"/>${[0, 1, 2].map(r => [0, 1, 2].map(c =>
    `<rect class="${(r * 3 + c) % 4 === 0 ? "fi-h5" : "fi-h5o"}" x="${4.3 + c * 3.6}" y="${4.3 + r * 3.6}" width="2.4" height="2.4" rx=".5"/>`).join("")).join("")}`,
  table: `<rect class="fi-line" x="1.8" y="2.5" width="14.4" height="13" rx="1.8"/><path class="fi-tab" d="M1.8 4.3c0-1 .8-1.8 1.8-1.8h10.8c1 0 1.8.8 1.8 1.8v2.4H1.8z"/>
    <path class="fi-grid" d="M6.6 6.7v8.8 M11.4 6.7v8.8 M1.8 11.1h14.4"/>`,
  image: `<rect class="fi-line" x="1.8" y="1.8" width="14.4" height="14.4" rx="2"/><path class="fi-grid" d="M4.4 4.2v9.4h9.6"/>
    <circle class="fi-img" cx="7.4" cy="10.6" r="1.3"/><circle class="fi-img" cx="10" cy="8" r="1.3"/><circle class="fi-img" cx="12.6" cy="6" r="1.3"/>`,
  pkl: `<rect class="fi-pkl" x="5" y="1.4" width="8" height="2.6" rx=".9"/><path class="fi-pklb" d="M4.2 4.6h9.6c.9 1 1.6 2.2 1.6 3.6v5.6c0 1.3-1 2.4-2.4 2.4H5.4C4 16.2 3 15.1 3 13.8V8.2c0-1.4.3-2.6 1.2-3.6z"/>
    <rect class="fi-lab" x="5.6" y="8.4" width="6.8" height="4" rx=".8"/>`,
  html: `<path class="fi-line" d="M3.5 1.8h7.4l3.6 3.6v10.8h-11z"/><path class="fi-web" d="M7.2 9 5.4 10.8l1.8 1.8 M10.8 9l1.8 1.8-1.8 1.8"/>`,
  json: `<path class="fi-line" d="M3.5 1.8h7.4l3.6 3.6v10.8h-11z"/><path class="fi-web" d="M7.6 8.4c-1 0-1.2.4-1.2 1.2v.5c0 .5-.3.7-.8.7.5 0 .8.2.8.7v.5c0 .8.2 1.2 1.2 1.2 M10.4 8.4c1 0 1.2.4 1.2 1.2v.5c0 .5.3.7.8.7-.5 0-.8.2-.8.7v.5c0 .8-.2 1.2-1.2 1.2"/>`,
  fastq: `<path class="fi-line" d="M3.5 1.8h7.4l3.6 3.6v10.8h-11z"/><path class="fi-grid" d="M5.6 8.2h6.8 M5.6 10.6h4.6 M5.6 13h6.8"/>`,
  file: `<path class="fi-line" d="M3.5 1.8h7.4l3.6 3.6v10.8h-11z"/><path class="fi-grid" d="M10.9 1.8v3.6h3.6 M5.8 9h6.4 M5.8 11.6h6.4"/>`,
};
const fileIcon = kind => `<svg class="fi" viewBox="0 0 18 18" aria-hidden="true">${FILE_ICON[kind] || FILE_ICON.file}</svg>`;
// ×N: one per item. A name inside a folder that already repeats repeats only for a placeholder of its own.
const REPEAT_RE = /<(id|[a-z]*_?id|sample[^>]*|group[^>]*|batch[^>]*|query[^>]*|lane[^>]*|chunk[^>]*)>|\*/gi;
const repeats = (name, above = "") => (name.match(REPEAT_RE) || []).some(x => x === "*" || !above.includes(x)) ? `<span class="ot-n" title="one per item: the name has a placeholder">×N</span>` : "";
// Example names (optional OUTPUT_NAMES = {"<sample_id>": {as: "sample1", is: "…"}}): What you get shows them in place of
// the placeholders, with a key above the tree, so a reader sees the names they will find in their folder.
const OUT_NAMES = typeof OUTPUT_NAMES !== "undefined" ? OUTPUT_NAMES : {};
const exName = s => Object.entries(OUT_NAMES).reduce((t, [k, v]) => t.split(k).join(v.as), s);
// a name that starts with placeholders (and the dots or dashes between them) shows that start quieter, so the
// part that differs from file to file reads first
function nameMarkup(name) {
  const m = name.match(/^((?:<[^>]+>[._-])+)(.+)$/);
  const w = s => escH(s).replace(/([._/])(?=.)/g, "$1<wbr>");   // a long name breaks after a dot, an underscore or a slash
  return m ? `<span class="ot-pre">${w(exName(m[1]))}</span>${w(exName(m[2]))}` : w(exName(name));
}

// the paths as a tree: folders in the order they first appear, each entry under its folder
function outTreeOf(L) {
  const root = {kids: [], at: {}};
  const dir = (par, name, key) => par.at[name] || (par.at[name] = par.kids[par.kids.push({name, key, kids: [], at: {}}) - 1]);
  L.forEach((o, i) => {
    const f = firstFile(o.p), isDir = f.endsWith("/"), segs = f.split("/");
    let cur = root, path = "";
    segs.slice(0, isDir ? -2 : -1).forEach(d => { path += d + "/"; cur = dir(cur, d + "/", path); });
    const label = o.p.slice(path.length);
    if (isDir && !/,/.test(label)) dir(cur, label, path + label).i = i;   // a folder with its own entry
    else cur.kids.push({name: label, i});
  });
  return root;
}
function treeMarkup(n, L, above = "") {
  return n.kids.map(k => {
    const o = k.i != null ? L[k.i] : null, on = k.i === outPick;
    const item = (cls, attrs) => `<button type="button" class="ot-item ${cls} ${on ? "on" : ""}" ${attrs}>${fileIcon(o ? fileKind(o) : "folder")}<span class="ot-name">${nameMarkup(k.name)}</span>${repeats(k.name, above)}${o && o.first ? '<em class="first">read first</em>' : ""}</button>`;
    if (!k.kids) return `<li><div class="ot-row"><span class="ot-tog none"></span>${item("", `data-i="${k.i}" aria-pressed="${on}"`)}</div></li>`;   // files keep the caret's column, so siblings line up
    const shut = outShut.has(k.key), has = k.kids.length > 0;
    const tog = has ? `<button type="button" class="ot-tog" data-k="${escH(k.key)}" aria-expanded="${!shut}" aria-label="${shut ? "Open" : "Close"} ${escH(k.name)}"></button>` : `<span class="ot-tog none"></span>`;
    const row = o ? item("", `data-i="${k.i}" aria-pressed="${on}"`) : item("ot-dironly", `data-k="${escH(k.key)}" aria-expanded="${!shut}"`);
    return `<li class="ot-dir ${shut ? "shut" : ""}"><div class="ot-row">${tog}${row}</div>${has ? `<ul>${treeMarkup(k, L, above + k.name)}</ul>` : ""}</li>`;
  }).join("");
}

/* Peeks: what the reader sees when they open the file. Every peek is an example, not the reader's data. */
const READ_CODE = {h5ad: b => `ad.read_h5ad("${b}")`, table: b => `pd.read_csv("${b}"${/\.tsv/.test(b) ? ', sep="\\t"' : ""})`,
  pkl: b => `pd.read_pickle("${b}")`, h5: b => `sc.read_10x_h5("${b}")`};
const ADATA_SLOTS = ["obs", "var", "uns", "obsm", "varm", "layers", "obsp", "varp"];   // the order AnnData prints them
let peekKey = null;
const peekMore = new Set();
let peekTab = "adata";                                         // the AnnData view: adata, adata.obs or adata.var                                    // AnnData slots the reader opened in full
const PEEK = {
  adata(a, o, pk) {
    const about = Object.assign({}, pk.about || {});
    (o.cols || []).forEach(([k, v]) => k.split(/,\s*/).forEach(x => { x = x.replace(/<[^>]+>/g, ""); if (!(x in about)) about[x] = v; }));
    const H = a.heads || {}, col = (s, k) => H[s] && H[s].cols.find(c => c[0] === k);
    const tabs = ["adata", ...["obs", "var"].filter(s => H[s])], tab = tabs.includes(peekTab) ? peekTab : "adata";
    const bar = tabs.length > 1 ? `<div class="peek-tabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" data-t="${t}" aria-selected="${t === tab}" class="${t === tab ? "on" : ""}">${t === "adata" ? "adata" : `adata.${t}`}</button>`).join("")}</div>` : "";
    if (tab !== "adata") {                                       // as pandas prints adata.obs.head(): a row per cell, a dtype row under the names
      const h = H[tab];
      return bar + `<div class="peek-code"><span class="pr">&gt;&gt;&gt;</span> adata.${tab}.head()</div><div class="df-wrap"><table class="df dfh"><thead>
          <tr><th></th>${h.cols.map(c => `<th>${escH(c[0])}</th>`).join("")}</tr>
          <tr class="dtr"><th>dtype</th>${h.cols.map(c => `<td title="${escH(c[3] || "")}">${escH(c[1])}</td>`).join("")}</tr></thead>
        <tbody>${h.index.map((x, r) => `<tr><th>${escH(x)}</th>${h.cols.map(c => `<td>${escH(c[2][r] ?? "")}</td>`).join("")}</tr>`).join("")}
          <tr class="df-more"><th>...</th>${h.cols.map(() => "<td>...</td>").join("")}</tr></tbody></table></div>
        <div class="df-shape">${tab === "obs" ? a.n_obs : a.n_vars} rows × ${h.cols.length} columns; the dtype row is <code>adata.${tab}.dtypes</code></div>`;
    }
    const key = (s, k) => {
      const id = `${s}:${k}`, txt = about[k] ?? about[id];
      return txt == null && !col(s, k) ? `'${escH(k)}'` : `<button type="button" class="rk ${peekKey === id ? "on" : ""}" data-k="${escH(id)}">'${escH(k)}'</button>`;
    };
    const max = a.max || 12;
    const lines = ADATA_SLOTS.filter(s => (a[s] || []).length).map(s => {
      const ks = a[s], shown = ks.length > max + 3 && !peekMore.has(s) ? ks.slice(0, max) : ks, rest = ks.length - shown.length;
      return `<span class="rl"><span class="rs">${s}:</span> ${shown.map(k => key(s, k)).join(", ")}${rest ? `, <button type="button" class="rk-more" data-s="${s}">… ${rest} more</button>` : ""}</span>`;
    });
    let det = "Click a key to see what it holds.";
    if (peekKey) {
      const [s, ...r] = peekKey.split(":"), k = r.join(":"), txt = about[k] ?? about[peekKey], c = col(s, k);
      det = `<code>${s}['${escH(k)}']</code>${c ? ` <span class="dtc">${escH(c[1])}${c[3] ? ` · ${escH(c[3])}` : ""}</span>` : ""} ${txt || ""}
        ${c ? `<div class="egs">e.g. ${c[2].slice(0, 4).map(v => `<code>${escH(v)}</code>`).join(" ")}</div>` : ""}`;
    }
    return bar + `<pre class="repr">AnnData object with n_obs × n_vars = ${a.n_obs} × ${a.n_vars}${lines.join("")}</pre>
      ${a.extra ? `<div class="repr-extra">${a.extra}</div>` : ""}
      <div class="repr-about" aria-live="polite">${det}</div>`;
  },
  table(t) {
    const idx = t.index !== false, more = t.shape && t.shape[0] > t.rows.length;
    return `<div class="df-wrap"><table class="df"><thead><tr>${idx ? "<th></th>" : ""}${t.cols.map(c => `<th>${escH(c)}</th>`).join("")}</tr></thead>
      <tbody>${t.rows.map((r, i) => `<tr>${idx ? `<th>${i}</th>` : ""}${r.map(v => `<td>${escH(String(v))}</td>`).join("")}</tr>`).join("")}
      ${more ? `<tr class="df-more">${idx ? "<th>...</th>" : ""}${t.cols.map(() => "<td>...</td>").join("")}</tr>` : ""}</tbody></table></div>
      <div class="df-shape">${t.shape ? `${t.shape[0]} rows × ${t.shape[1]} columns` : ""}</div>`;
  },
  plot(pl) {
    const spots = pl.spots || [];
    return `<div class="plot-wrap ${pl.wide ? "wide" : ""}"><button class="zoom-btn" type="button" aria-label="Enlarge the picture">Enlarge</button><svg class="plot" viewBox="${pl.viewBox || "0 0 560 330"}" ${pl.wide ? `style="width:${pl.wide}px"` : ""} role="img" aria-label="${escH(pl.alt || "")}">${pl.svg()}
        ${spots.map((s, j) => `<rect class="spot" data-j="${j}" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="6"/>`).join("")}</svg></div>
      ${spots.length ? `<div class="spot-keys" role="group" aria-label="Parts of the plot">${spots.map((s, j) => `<button type="button" class="pill-s" data-j="${j}">${s.t}</button>`).join("")}</div>
      <div class="plot-about" aria-live="polite">${pl.hint || "Click a part of the plot, or a label above, to see what it shows."}</div>` : ""}`;
  },
  ls(items) {
    return `<ul class="ls">${items.map(it => { const [n, d] = Array.isArray(it) ? it : [it, ""];
      return `<li>${fileIcon(fileKind({p: n}))}<code>${escH(n)}</code>${d ? `<span>${d}</span>` : ""}</li>`; }).join("")}</ul>`;
  },
  text(t) { return `<pre class="cmd">${t}</pre>`; },
  // a picture of the file, e.g. a screenshot of an HTML report: an inline page asset (PD_ASSETS) or a URL
  image(im) { const inl = PD_ASSETS[im.src];                       // an inline asset is already in the page: no need to load it lazily
    return `<div class="peek-img"><img src="${escH(inl || im.src)}" alt="${escH(im.alt || "")}"${inl ? "" : ' loading="lazy"'}></div>`; },
};
function peekMarkup(o) {
  const pk = o.peek; if (!pk) return "";
  const kind = Object.keys(PEEK).find(k => k in pk), base = exName(firstFile(o.p)).split("/").filter(Boolean).pop();
  const code = pk.code ?? (READ_CODE[fileKind(o)] ? READ_CODE[fileKind(o)](base) : "");
  return `<div class="peek peek-${kind}"><div class="peek-head"><span class="lab">${pk.lab || (kind === "plot" || kind === "image" ? "What it looks like" : kind === "ls" ? "Inside" : "In Python")}</span>
      ${pk.note ? `<span class="peek-note">${pk.note}</span>` : ""}</div>
    ${code ? `<div class="peek-code"><span class="pr">&gt;&gt;&gt;</span> ${escH(code)}</div>` : ""}${PEEK[kind](pk[kind], o, pk)}</div>`;
}
function wirePeek(o, m) {
  outDet.querySelectorAll(".rk").forEach(b => b.onclick = () => { peekKey = peekKey === b.dataset.k ? null : b.dataset.k; renderOutputs(m, b.dataset.k); });
  outDet.querySelectorAll(".rk-more").forEach(b => b.onclick = () => { peekMore.add(b.dataset.s); renderOutputs(m); });
  outDet.querySelectorAll(".peek-tabs button").forEach(b => b.onclick = () => { peekTab = b.dataset.t; renderOutputs(m); outDet.querySelector(`.peek-tabs [data-t="${peekTab}"]`)?.focus(); });
  const spots = o.peek && o.peek.plot && o.peek.plot.spots, about = outDet.querySelector(".plot-about");
  if (!spots || !about) return;
  const pick = j => {
    outDet.querySelectorAll(".spot, .spot-keys button").forEach(x => x.classList.toggle("on", +x.dataset.j === j));
    about.innerHTML = `<b>${spots[j].t}.</b> ${spots[j].p}`; delete about.dataset.glossed; gloss([about]);
    const wide = outDet.querySelector(".plot-wrap.wide");                // bring the picked part of a long strip into view
    if (wide) wide.scrollTo({left: Math.max(0, spots[j].x - 60), behavior: reducedMotion() ? "auto" : "smooth"});
  };
  outDet.querySelectorAll(".spot, .spot-keys button").forEach(x => x.onclick = () => pick(+x.dataset.j));
}

function renderOutputs(m = pageMode, focusKey = null) {
  if (!outTree) return;
  const L = (Array.isArray(OUTPUTS) ? OUTPUTS : OUTPUTS[m]).map(o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, k === "peek" ? x : pv(x)])));
  outPick = Math.min(outPick, L.length - 1);
  const o = L[outPick];
  let path = "";                                                // open the folders above the picked file
  firstFile(o.p).split("/").slice(0, -1).forEach(d => { path += d + "/"; if (path !== firstFile(o.p)) outShut.delete(path); });
  outTree.innerHTML = treeMarkup(outTreeOf(L), L);
  const key = $("outKey");
  if (key) { key.hidden = !Object.keys(OUT_NAMES).length;
    key.innerHTML = `Example names: ${Object.values(OUT_NAMES).map(v => `<code>${escH(v.as)}</code> is ${v.is}`).join("; ")}.`; }
  outTree.querySelectorAll(".ot-item[data-i]").forEach(b => b.onclick = () => { if (outPick !== +b.dataset.i) { outPick = +b.dataset.i; peekKey = null; peekMore.clear(); peekTab = "adata"; } renderOutputs(m);
    if (PHONE()) outDet.scrollIntoView({block: "start", behavior: reducedMotion() ? "auto" : "smooth"}); });   // phones: the file's page is below the list
  outTree.querySelectorAll(".ot-tog[data-k], .ot-item[data-k]").forEach(b => b.onclick = () => {
    const k = b.dataset.k; outShut.has(k) ? outShut.delete(k) : outShut.add(k); renderOutputs(m);
    outTree.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus();
  });
  const steps = [...new Set((o.by || []).map(id => TOURS[m].findIndex(c => c.nodes.includes(id))).filter(i => i >= 0))];
  const table = rows => `<div class="tablewrap"><table class="res cols"><tbody>${rows.map(([k, v]) => `<tr><td><code>${k}</code></td><td>${v}</td></tr>`).join("")}</tbody></table></div>`;
  outDet.innerHTML = `<h3>${fileIcon(fileKind(o))}<span>${escH(exName(o.p)).replace(/([._/])(?=.)/g, "$1<wbr>")}</span></h3><p>${o.h}</p>
    <div class="made">${steps.length ? `Made by ${steps.map(i => `<button type="button" class="step-link" data-s="${i}">step ${stepLabel(m, i)} · ${TOURS[m][i].short}</button>`).join(" ")}` : (o.madeBy || "Written by Nextflow itself")}</div>
    ${peekMarkup(o)}
    ${o.cols ? `<div class="lab">${o.colsLab || "Columns"}</div>${table(o.cols)}` : ""}
    ${o.vals ? `<div class="lab">Values of <code>${o.valsOf}</code></div>${table(o.vals)}` : ""}
    ${o.more || ""}`;
  outDet.querySelectorAll(".step-link").forEach(b => b.onclick = () => { goStep(+b.dataset.s); tourCard.closest("section").scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth"}); });
  wirePeek(o, m);
  if (focusKey) outDet.querySelector(`.rk[data-k="${CSS.escape(focusKey)}"]`)?.focus();
  delete outDet.dataset.glossed; gloss([outDet]);
}

/* ───────────── Run it (§4): entry points (or the page's analysis mode) + command builder ─────────────
   RUN: entry points, each with the boxes it runs; on a page with analysis modes, one entry per mode, same id.
   OPTS: an option is offered when a step that reads it runs (or the entry is in `only`) and, if it has `when`,
   when the page's state uses it. `req(m)` locks it on, `dis(bd)` greys it out with a reason, `bad(v)` flags an
   invalid value, `vBy` gives an entry its own default (until the reader edits the value), `validated` warns when
   the value differs from it. An entry's `live()` returns the boxes that run with the builder's current choices
   (its chips and step list follow it); `entry: null` is the default workflow, run without the mode flag. */
const has = (m, id) => m.nodes.includes(id);
const runNodes = m => m.live ? m.live() : m.nodes;
const runs = (m, c) => c.nodes.some(id => runNodes(m).includes(id));
const runTour = () => TOURS[HAS_MODES ? pageMode : MODE_IDS[0]];
const stepsOf = m => (m.order ? m.order.map(id => stepNumber(HAS_MODES ? m.id : MODE_IDS[0], id)) : runTour().map((c, i) => runs(m, c) ? stepLabel(HAS_MODES ? pageMode : MODE_IDS[0], i) : 0).filter(Boolean)).join(" → ");
const bd = {m: -1, o: {}};
OPTS.forEach(o => bd.o[o.f] = {on: !!o.on, v: o.t === "sel" ? o.vals[0] : o.v || ""});
const reads = (o, m) => o.always || (o.only ? o.only.includes(m.id) : o.nodes.some(n => has(m, n)));   // a step that reads it runs
const offered = (o, m) => reads(o, m) && (!o.when || o.when(m));                                       // … and the page's state uses it
const bdForm = $("bdForm"), bdCmd = $("bdCmd"), pillsEl = $("pills");
const CMD = Object.assign({indent: 2, order: ["profile", "mode", "body", "resume"]}, CONFIG.cmd || {});
if (pillsEl) {
  pillsEl.innerHTML = RUN.map((m, i) => VERT && !HAS_MODES ? `<button class="pill" type="button" role="tab" data-i="${i}"><code>${m.id}</code><span>${m.t || ""}</span></button>`
                                                        : `<button class="pill" type="button" role="tab" data-i="${i}">${m.id}</button>`).join("");
  pillsEl.querySelectorAll(".pill").forEach(p => p.onclick = () => showMode(+p.dataset.i));
}
const runChips = m => runTour().map((c, k) => `<span class="${runs(m, c) ? "on" : ""}"><b>${stepLabel(HAS_MODES ? pageMode : MODE_IDS[0], k)}</b>${c.short}</span>`).join("");
function showMode(i) {
  const m = RUN[i];
  if (pillsEl) pillsEl.querySelectorAll(".pill").forEach(p => { const sel = +p.dataset.i === i; p.classList.toggle("on", sel); p.setAttribute("aria-selected", sel); });
  bd.m = i; m.steps = stepsOf(m);
  if (!bdCmd) return;                                           // a page without a Run it section (no "run" slot)
  if (HAS_MODES) $("modeText").innerHTML = `<div class="steps-line">${m.id}: steps ${m.steps}</div><p><b>You provide:</b> ${m.need}</p>`;
  else {
    $("modeText").innerHTML = VERT ? `<div class="eyebrow"><code class="eb-code">${m.entry === null ? "no " + (CONFIG.modeFlag || "-entry") : `${CONFIG.modeFlag || "-entry"} ${m.entry || m.id}`}</code></div>
      ${m.t ? `<h3>${m.t}</h3>` : ""}${m.p ? `<p>${m.p}</p>` : ""}<p><b>You provide:</b> ${m.need}</p>`
      : `${RUN.length > 1 ? `<div class="step-chips" id="runChips" aria-label="Steps this runs">${runChips(m)}</div>` : ""}
      ${m.t ? `<h3>${m.t}</h3>` : ""}${m.p ? `<p>${m.p}</p>` : ""}<p><b>You provide:</b> ${m.need}</p>`;
  }
  buildForm();
  drawRunMap();
}
// Run it's small map: the steps the chosen entry point runs, the rest faded; clicking it lights them on the tour map
// Run it's step map (vertical pages): every step as its number and name, on the tour map's lines and lanes;
// the steps the chosen entry runs are lit, the rest faded. It stands in for the step chips.
const G_MINI = {x: n => 14 + (n.lane || 0) * 168, y: n => 16 + n._row * 30, r: 9, side: 11, gapY: g => 16 + g * 30 + 15, used: {}};
function drawRunMap() {
  const svg = $("rMap"); if (!svg || bd.m < 0) return;
  const m = RUN[bd.m], on = new Set(runNodes(m)), mode = HAS_MODES ? pageMode : MODE_IDS[0];
  const steps = NODES.filter(n => n.kind !== "file"), lanes = Math.max(...steps.map(n => (n.lane || 0) + 1)), rows = Math.max(...steps.map(n => n._row)) + 1;
  G_MINI.used = {};
  const edges = [...P_CHEVRONS, ...WIRES].filter(W => !nodeById(W.a).kind && !nodeById(W.b).kind);
  // a step with `altLines` draws the lines leaving it in a second shade, under the others, so a fan-out stays apart
  const alt = W => !!nodeById(W.a.split(".")[0]).altLines;
  let h = edges.filter(W => !W.onlyStep || (on.has(W.a) && on.has(W.b))).sort((a, b) => alt(b) - alt(a)).map(W => {
    const lit = on.has(W.a.split(".")[0]) && on.has(W.b);
    return `<path class="mline ${lit ? "on" : ""} ${W.dash ? "dash" : ""} ${alt(W) ? "alt" : ""}" d="${routeV(W, G_MINI)}"/>`; }).join("");
  const fileWire = n => WIRES.find(W => W.b === n.id && nodeById(W.a).kind === "file");   // a laned input file's own line
  const first = steps.filter(n => P_BUS.some(b => b.to.some(([t]) => t === n.id)) || fileWire(n));
  first.forEach(n => { const F = fileWire(n), lit = on.has(n.id) && (!F || on.has(F.a));
    h += `<path class="mline ${lit ? "on" : ""}" d="M${G_MINI.x(n)} 0 V${G_MINI.y(n) - 9}"/>`; });   // from the input file
  steps.forEach(n => { const x = G_MINI.x(n), y = G_MINI.y(n), lit = on.has(n.id);
    h += `<g class="mstep ${lit ? "on" : "off"} ${n.dashed ? "dash" : ""}"><circle cx="${x}" cy="${y}" r="9"/><text class="mn" x="${x}" y="${y + 3.5}" text-anchor="middle">${stepNumber(mode, n.id)}</text>
      <text class="mt" x="${x + 15}" y="${y + 4.5}">${esc(n.t)}</text></g>`; });
  svg.innerHTML = h; svg.setAttribute("viewBox", `0 0 ${lanes * 168} ${rows * 30 + 4}`);
  svg.style.width = lanes * 168 + "px"; svg.style.maxWidth = "100%";
  const go = $("runMapGo");
  go.onclick = () => { setMapEntry(m.id === RUN[0].id ? null : m.id); tourCard.closest("section").scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth"}); };
}
function buildForm() {
  const m = RUN[bd.m];
  let h = "", grp = "";
  OPTS.forEach((o, i) => {
    if (!offered(o, m)) return;
    if (o.g !== grp) { grp = o.g; h += `<div class="eyebrow">${grp}</div>`; }
    const s = bd.o[o.f], req = o.req && o.req(m);
    const ctl = o.t === "sel" ? `<select id="opt${i}" data-v="${i}" aria-label="${o.f} value">${o.vals.map(v => `<option ${v === s.v ? "selected" : ""}>${v}</option>`).join("")}</select>`
              : o.t === "text" ? `<input type="text" id="opt${i}" data-v="${i}" value="${esc(s.v)}" aria-label="${o.f} value" spellcheck="false">` : "";
    h += `<div class="bd-row" data-row="${i}">
      <label><input type="checkbox" id="chk${i}" data-c="${i}" ${req || s.on ? "checked" : ""} ${req ? "disabled" : ""}><code>${o.f}</code></label>
      <span>${ctl}</span><span class="h" data-h="${i}"></span></div>`;
  });
  bdForm.innerHTML = h;
  const more = () => bdForm.classList.toggle("more", bdForm.scrollTop + bdForm.clientHeight < bdForm.scrollHeight - 4);   // fade the bottom while more is below
  bdForm.onscroll = more; requestAnimationFrame(more);
  bdForm.querySelectorAll("[data-c]").forEach(c => c.onchange = () => { bd.o[OPTS[+c.dataset.c].f].on = c.checked; refresh(); });
  bdForm.querySelectorAll("[data-v]").forEach(c => c.oninput = c.onchange = () => {
    const o = OPTS[+c.dataset.v]; bd.o[o.f].v = c.value; bd.o[o.f].touched = true;
    if (o.t !== "bool" && !(o.req && o.req(m))) { bd.o[o.f].on = true; bdForm.querySelector(`[data-c="${c.dataset.v}"]`).checked = true; }
    refresh();
  });
  const notRun = OPTS.filter(o => !reads(o, m)).map(o => `<code>${o.f}</code>`);
  const notState = OPTS.filter(o => reads(o, m) && o.when && !o.when(m)).map(o => `<code>${o.f}</code>`);
  $("bdHidden").innerHTML = [
    notRun.length ? `Not offered in <code>${m.id}</code>, because no step that reads them runs: ${notRun.join(" ")}` : "",
    notState.length && CONFIG.whenNote ? `${CONFIG.whenNote()}: ${notState.join(" ")}` : ""].filter(Boolean).join("<br>");
  refresh();
}
function refresh() {
  const m = RUN[bd.m], lines = [], warns = [];
  let profile = null;                                           // -profile goes in its own place, and only when it is ticked (or required)
  if (m.live) {                                                 // what runs follows the builder: chips and step list too
    m.steps = stepsOf(m);
    if ($("runChips")) $("runChips").innerHTML = runChips(m);
    else if (HAS_MODES) $("modeText").querySelector(".steps-line").textContent = `${m.id}: steps ${m.steps}`;
    drawRunMap();
  }
  OPTS.forEach((o, i) => {
    const row = bdForm.querySelector(`[data-row="${i}"]`); if (!row) return;
    const s = bd.o[o.f], req = o.req && o.req(m), why = o.dis ? o.dis(bd) : "", active = (req || s.on) && !why;
    const val = o.vBy && o.vBy[m.id] && !s.touched ? o.vBy[m.id] : s.v;
    const bad = active && o.bad ? o.bad(val) : "";
    row.classList.toggle("off", !active); row.classList.toggle("dis", !!why); row.classList.toggle("bad", !!bad);
    row.querySelector(`[data-h="${i}"]`).innerHTML = bad ? esc(bad) : why ? esc(why) : (req ? "<b>required</b> · " : "") + o.h(m);
    if (o.vBy) { const inp = row.querySelector("[data-v]"); if (inp && !s.touched) inp.value = val; }
    if (bad) warns.push(`<code>${o.f}</code> ${esc(bad)}`);
    else if (active && o.validated && val.trim() !== o.validated) warns.push(`<code>${o.f} ${esc(val)}</code> differs from the validated <code>${o.validated}</code>; ${CONFIG.validatedNote || "the pipeline was validated at"} <code>${o.validated}</code>.`);
    if (!active) return;
    if (o.f === "-profile") { profile = val; return; }
    if (o.t === "bool") lines.push(o.f);
    else lines.push(`${o.f} ${/[\s"'$`\\]/.test(val) || val === "" ? `'${val.replace(/'/g, "'\\''")}'` : val}`);
  });
  const resume = lines.includes("-resume"), body = lines.filter(l => l !== "-resume");
  const part = {profile: profile !== null ? [`-profile ${profile}`] : [], mode: CONFIG.modeFlag && m.entry !== null ? [`${CONFIG.modeFlag} ${m.entry || m.id}`] : [], body, resume: resume ? ["-resume"] : []};
  const all = [CONFIG.run, ...CMD.order.flatMap(k => part[k])];
  bdCmd.dataset.text = all.map((l, i) => (i ? " ".repeat(CMD.indent) : "") + l + (i < all.length - 1 ? " \\" : "")).join("\n");
  bdCmd.innerHTML = `<span class="c"># ${m.id}: steps ${esc(m.steps)}</span>\n` + esc(bdCmd.dataset.text);
  if (m.warn) warns.push(pv(m.warn));
  $("bdWarn").innerHTML = warns.length ? `<div class="warnbox">${warns.map(w => `<b>Check:</b> ${w}`).join("<br>")}</div>` : "";
}
if (bdCmd) $("bdCopy").onclick = ev => copyText(bdCmd.dataset.text, ev.currentTarget);
function useInBuilder(flag) {                                  // from Find anything: switch to an entry that reads the flag, tick it
  const o = OPTS.find(x => x.f === flag);
  bd.o[flag].on = true;
  if (!RUN.some(m => offered(o, m)) && o.reveal) o.reveal();   // e.g. an option only another page state uses: switch the state first
  if (HAS_MODES && !offered(o, RUN[bd.m])) { const m = RUN.find(x => offered(o, x)); if (m) setPageMode(m.id); }
  else showMode(offered(o, RUN[bd.m]) ? bd.m : RUN.findIndex(m => offered(o, m)));
  const row = bdForm.querySelector(`[data-row="${OPTS.indexOf(o)}"]`);
  (row || $("bdForm")).scrollIntoView({block: "center", behavior: reducedMotion() ? "auto" : "smooth"});
  if (row) { row.classList.remove("flash"); void row.offsetWidth; row.classList.add("flash"); const c = row.querySelector("[data-v]") || row.querySelector("input"); c && c.focus({preventScroll: true}); }
}

/* ───────────── Which mode? (§7) ───────────── */
const whichCards = $("whichCards");
if (whichCards && P_WHICH) {
  $("whichScale").innerHTML = P_WHICH.scale();
  whichCards.innerHTML = MODE_IDS.map(m => `<div class="wcard" role="button" tabindex="0" data-m="${m}" aria-pressed="false">
    <div class="wtop"><span class="wname">${m}</span><span class="wsel"></span></div>
    <dl>${P_WHICH.cards[m].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></div>`).join("");
  whichCards.querySelectorAll(".wcard").forEach(c => {
    c.onclick = () => setPageMode(c.dataset.m);
    c.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPageMode(c.dataset.m); } };
  });
  CHECK_FRAMES.push({name: "which-mode scale", show: () => {}, svg: "#whichScale"});
}

/* ───────────── One mode for the whole page ───────────── */
document.querySelectorAll(".modeseg").forEach(g => {
  g.innerHTML = MODE_IDS.map(m => `<button type="button" role="tab" data-m="${m}">${m}</button>`).join("");
  g.querySelectorAll("button").forEach(b => b.onclick = () => setPageMode(b.dataset.m));
});
function setPageMode(m) {
  pageMode = m;
  if (m !== tourMode) { setTourMode(m); goStep(0); }
  showMode(HAS_MODES ? RUN.findIndex(x => x.id === m) : Math.max(0, bd.m));
  renderOutputs(m);
  document.querySelectorAll(".modeseg button").forEach(b => { const on = b.dataset.m === m; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
  if (whichCards) {
    whichCards.querySelectorAll(".wcard").forEach(c => { const on = c.dataset.m === m; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on);
      c.querySelector(".wsel").textContent = on ? "Selected ✓" : "Use this mode"; });
    document.querySelectorAll("#whichScale .wh-row").forEach(r => r.classList.toggle("dim", r.dataset.m !== m));
  }
  PD_HOOKS.mode.forEach(f => f(m));
}
setPageMode(MODE_IDS[0]);

/* ───────────── Find anything (§10) ─────────────
   INDEX entries: k (flag | column | file | process), lit, m, more, def, vals, grp, slot, dir, qm, res, warn, src,
   sets (boxes that make it, or read the flag), uses (boxes that read it later), also (extra search words).
   Text uses `backticks` for literals. */
let drawFxMap = () => {}, fxHighlight = () => {};
/* Find anything (§10): the flags, listed under the step that reads them, beside a small map (click a step to
   list its flags). Columns, files and steps are found by a search too, but shown where the page explains them:
   each jumps there (an output in What you get, a step in the tour). */
if (P_INDEX && $("fxQ")) (() => {
  const stepName = id => nodeById(id) ? nodeById(id).findName || nodeById(id).t : id;
  const modesOf = nodes => RUN.filter(m => nodes.some(n => m.nodes.includes(n))).map(m => m.id);
  P_INDEX.forEach((e, i) => { e.sets = e.sets || []; e.uses = e.uses || []; e.i = i; e.nodes = [...new Set([...e.sets, ...e.uses])]; e.modes = e.nodes.length ? modesOf(e.nodes) : null; });
  const FLAGS = P_INDEX.filter(e => e.k === "flag");
  const steps = ids => ids.map(stepName).join(", ");
  const stripDash = s => s.replace(/^-+/, "");
  const fx = {q: "", node: null, active: -1, res: []};
  const qEl = $("fxQ"), listEl = $("fxList"), filterEl = $("fxFilter"), fxMap = $("fxMap");
  const detailEl = document.createElement("div"); detailEl.className = "fx-detail"; detailEl.setAttribute("aria-live", "polite");
  function hay(e) { return e._h || (e._h = [e.lit, e.m, e.more, e.also, e.k, e.slot, e.grp, e.qm, e.src, steps(e.nodes)].filter(Boolean).join(" ").toLowerCase()); }
  function score(e, q) {
    if (!q) return 1;
    const toks = q.split(/\s+/).filter(Boolean);
    if (!toks.every(t => hay(e).includes(stripDash(t)))) return 0;
    const L = e.lit.toLowerCase(), Ln = stripDash(L), qn = stripDash(q);
    return 10 + (Ln === qn ? 100 : Ln.startsWith(qn) ? 80 : L.includes(qn) ? 60 : 0)
              + ((e.also || "").toLowerCase().split(" ").includes(qn) ? 50 : 0) + (e.m.toLowerCase().includes(qn) ? 5 : 0);
  }
  // a flag's group: the first step (in tour order) that reads it, the inputs, or the whole run
  const tourIdx = id => TOURS[pageMode].findIndex(c => c.nodes.includes(id));
  function groupOf(e) {
    const ids = e.sets.length ? e.sets : e.uses, idx = ids.map(tourIdx).filter(i => i >= 0).sort((a, b) => a - b);
    if (idx.length) return {key: "s" + idx[0], order: 2 + idx[0], title: `<b>${stepLabel(pageMode, idx[0])}</b> ${esc(TOURS[pageMode][idx[0]].short)}`};
    if (ids.some(id => nodeById(id) && nodeById(id).kind === "file")) return {key: "in", order: 1, title: "Inputs"};
    return {key: "run", order: 0, title: "The whole run"};
  }
  // where a column, file or step is explained on the page
  const OUTS = () => Array.isArray(OUTPUTS) ? OUTPUTS : OUTPUTS[pageMode];
  // column names as written in a columns table: `a, b`, `obs["a"]`, `layers["a"]`
  const names = k => k.split(/,\s*/).map(x => (x.match(/\["?([^"\]]+)"?\]/) || [0, x])[1].replace(/<[^>]+>/g, "").trim());
  const holds = (o, lits) => {
    const pk = pv(o.peek), a = pk && pk.adata;
    for (const lit of lits) { const slot = a && ADATA_SLOTS.find(s => (a[s] || []).includes(lit)); if (slot) return `${slot}:${lit}`; }
    if ((pv(o.cols) || []).some(([k]) => names(k).some(n => lits.includes(n)))) return true;
    return !!(pk && pk.table && pk.table.cols.some(c => lits.includes(c)));
  };
  function target(e) {
    if (e.k === "process") { const i = e.sets.map(tourIdx).find(i => i >= 0); return i == null ? null : {label: `Open step ${stepLabel(pageMode, i)} ↑`, go: () => { goStep(i); tourCard.closest("section").scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth"}); }}; }
    const L = OUTS(); let i = -1, key = null;
    if (e.k === "file") { const base = e.lit.replace(/\/$/, "").split("/").pop(); i = L.findIndex(o => firstFile(pv(o.p)).includes(base)); }
    if (e.k === "column") L.some((o, j) => { const h = holds(o, names(e.lit)); if (h) { i = j; key = typeof h === "string" ? h : null; } return !!h; });
    if (i < 0 || !outTree) {                                       // an input's column: its format, in the tour
      const inp = e.nodes.find(id => id in P_INPUTS);
      return inp ? {label: `Open ${esc(P_INPUTS[inp].t || stepName(inp))} ↑`, go: () => { openInput(inp); tourCard.closest("section").scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth"}); }} : null;
    }
    return {label: "Open in What you get ↑", go: () => { outPick = i; peekKey = key; peekTab = "adata"; peekMore.clear(); renderOutputs(pageMode, key);
      outTree.closest("section").scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth"}); }};
  }
  function search() {
    const q = fx.q.trim().toLowerCase();
    const scored = P_INDEX.map(e => [e, score(e, q)]).filter(([e, s]) => s > 0 && (!fx.node || e.nodes.includes(fx.node)));
    const flags = scored.filter(([e]) => e.k === "flag"), others = scored.filter(([e]) => e.k !== "flag");
    let html = "";
    fx.res = [];
    const row = e => { const j = fx.res.push(e) - 1, t = e.k === "flag" ? null : target(e);
      e._open = e.k === "flag" || !t;                              // no place to jump to: it opens here, like a flag
      return `<div class="fx-row ${e.k === "flag" ? "" : "fx-else"}" role="option" id="fxo${j}" data-j="${j}" aria-selected="false" ${e._open ? 'aria-expanded="false"' : ""}>
        ${e.k === "flag" ? "" : `<span class="kb kb-${e.k}">${e.k}</span>`}
        <div class="fx-l1"><span class="fx-lit">${litMarkup(e)}</span><span class="fx-m">${fmt(e.m)}</span></div>
        <div class="fx-l2">${line2(e)}${t ? ` · <button type="button" class="fx-jump" data-j="${j}">${t.label}</button>` : ""}</div></div>`; };
    if (!q && !fx.node) {                                        // every flag, under its step
      const groups = {};
      flags.forEach(([e]) => { const g = groupOf(e); (groups[g.key] = groups[g.key] || {...g, items: []}).items.push(e); });
      Object.values(groups).sort((a, b) => a.order - b.order).forEach(g => html += `<div class="fx-group" role="presentation">${g.title}<span>${g.items.length}</span></div>` + g.items.map(row).join(""));
    } else {
      flags.sort((a, b) => b[1] - a[1] || a[0].i - b[0].i).forEach(([e]) => html += row(e));
      if (others.length) html += `<div class="fx-group" role="presentation">Elsewhere on the page<span>${others.length}</span></div>` + others.sort((a, b) => b[1] - a[1] || a[0].i - b[0].i).map(([e]) => row(e)).join("");
    }
    listEl.innerHTML = fx.res.length ? html : `<div class="fx-empty">${typeof motifGlyph === "function" ? motifGlyph(false) : ""}No match. Try a shorter word${fx.node ? ", or clear the step filter" : ""}.</div>`;
    filterEl.innerHTML = fx.node ? `Flags <span class="fx-chip">${esc(stepName(fx.node))}<button type="button" aria-label="Show every flag" id="fxClear">×</button></span> reads${others.length ? ", and what else it touches" : ""}.`
      : q ? `${flags.length} flag${flags.length === 1 ? "" : "s"}${others.length ? `, ${others.length} elsewhere on the page` : ""}`
      : `<span>${FLAGS.length} flags, under the step that reads them<span class="wide-only">; click a step on the map for its flags</span>. Read from ${CONFIG.findSources || "the pipeline's code"}.</span>`;   // one span: the line is a flex row
    if (fx.node) $("fxClear").onclick = () => { fx.node = null; fx.active = -1; search(); qEl.focus(); };
    listEl.querySelectorAll(".fx-row").forEach(r => r.onclick = ev => { if (ev.target.closest(".fx-jump, .fx-detail")) return; const j = +r.dataset.j; fx.active = fx.active === j && fx.res[j]._open ? -1 : j; renderActive(); });
    listEl.querySelectorAll(".fx-jump").forEach(b => b.onclick = () => { const t = target(fx.res[+b.dataset.j]); if (t) t.go(); });
    if (fx.active >= fx.res.length) fx.active = -1;
    if ((q || fx.node) && fx.res.length && fx.active < 0) fx.active = 0;
    renderActive();
  }
  function litMarkup(e) {
    const q = stripDash(fx.q.trim().toLowerCase()), L = e.lit.toLowerCase(), i = q ? L.indexOf(q) : -1;
    if (i < 0) return esc(e.lit);
    return esc(e.lit.slice(0, i)) + "<mark>" + esc(e.lit.slice(i, i + q.length)) + "</mark>" + esc(e.lit.slice(i + q.length));
  }
  function line2(e) {
    const bits = [];
    if (e.k === "flag") bits.push(`default <code>${esc(e.def)}</code>`);
    if (e.slot) bits.push(esc(e.slot) + (e.qm ? ` · ${esc(e.qm)}` : ""));
    if (e.k === "process") bits.push(esc(e.res || ""));
    else if (e.nodes.length) bits.push((e.k === "flag" ? "read by " : "made by ") + esc(steps(e.sets.length ? e.sets : e.uses)));
    if (e.warn) bits.push(`<span style="color:var(--warn)">! check</span>`);
    return bits.filter(Boolean).join(" · ");
  }
  function renderActive() {
    listEl.querySelectorAll(".fx-row").forEach(r => { const on = +r.dataset.j === fx.active; r.classList.toggle("act", on); r.setAttribute("aria-selected", on); if (r.hasAttribute("aria-expanded")) r.setAttribute("aria-expanded", on); });
    const row = $("fxo" + fx.active), e = fx.res[fx.active];
    if (!row || !e) { detailEl.remove(); qEl.removeAttribute("aria-activedescendant"); fxHighlight(null); return; }
    qEl.setAttribute("aria-activedescendant", row.id);
    if (e._open) { showDetail(e); row.appendChild(detailEl); } else { detailEl.remove(); fxHighlight(e); }
    if (row.offsetTop < listEl.scrollTop) listEl.scrollTop = row.offsetTop - 30;   // keep it in view inside the list, never scroll the page
    else if (row.offsetTop + row.offsetHeight > listEl.scrollTop + listEl.clientHeight) listEl.scrollTop = row.offsetTop + row.offsetHeight - listEl.clientHeight + 4;
  }
  fxHighlight = e => {
    fxMap.querySelectorAll(".node").forEach(g => {
      const id = g.dataset.id, sel = e ? e.sets.includes(id) || (!e.sets.length && e.uses.includes(id)) : id === fx.node;
      g.classList.toggle("sel", sel); g.classList.toggle("use", !!e && !sel && e.uses.includes(id)); g.classList.remove("ping");
    });
  };
  function showDetail(e) {
    fxHighlight(e);
    const rows = [];
    if (e.vals) rows.push(["Values", fmt(e.vals.split(" · ").map(v => "`" + v + "`").join(" · "))]);
    if (e.slot) rows.push(["Lives in", `<code>${esc(e.slot)}</code>${e.qm ? ` · ${esc(CONFIG.findQmLabel || "mode")} ${fmt(e.qm.split(", ").map(v => "`" + v + "`").join(", "))}` : ""}`]);
    if (e.dir) rows.push(["Folder", `<code>${esc(e.dir)}</code>`]);
    if (e.sets.length) rows.push([e.k === "flag" ? "Read by" : "Made by", esc(steps(e.sets))]);
    if (e.uses.length) rows.push([e.k === "flag" ? "Also" : "Read by", esc(steps(e.uses))]);
    if (e.modes) rows.push([HAS_MODES ? "Modes" : "Entry points", `<span class="fx-modes">${RUN.map(m => `<code class="${e.modes.includes(m.id) ? "" : "no"}">${m.id}</code>`).join("")}</span>`]);
    rows.push(["Source", `<span style="color:var(--muted)">${esc(e.src)}</span>`]);
    const inBuilder = e.k === "flag" && OPTS.some(o => o.f === e.lit);
    detailEl.innerHTML = `${e.more ? `<p>${fmt(e.more)}</p>` : ""}${e.warn ? `<div class="warnbox"><b>Check:</b> ${fmt(e.warn)}</div>` : ""}
      <dl class="io">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
      <div class="fx-actions"><button class="btn" type="button" id="fxCopy">Copy <code style="background:transparent;padding:0">${esc(e.lit.length > 26 ? e.lit.slice(0, 24) + "…" : e.lit)}</code></button>
        ${inBuilder ? `<button class="btn" type="button" id="fxUse">Add to command ↑</button>` : ""}</div>`;
    detailEl.querySelector("#fxCopy").onclick = ev => copyText(e.lit, ev.currentTarget);
    if (inBuilder) detailEl.querySelector("#fxUse").onclick = () => useInBuilder(e.lit);
  }
  qEl.addEventListener("input", () => { fx.q = qEl.value; fx.active = -1; search(); });
  qEl.addEventListener("keydown", ev => {
    const n = fx.res.length;
    if ((ev.key === "ArrowDown" || ev.key === "ArrowUp") && n) { ev.preventDefault(); fx.active = (Math.max(fx.active, ev.key === "ArrowDown" ? -1 : 0) + (ev.key === "ArrowDown" ? 1 : -1) + n) % n; renderActive(); }
    else if (ev.key === "Enter") { ev.preventDefault(); const e = fx.res[fx.active]; const t = e && e.k !== "flag" && target(e); if (t) t.go(); }
    else if (ev.key === "Escape") { if (qEl.value) { qEl.value = fx.q = ""; fx.active = -1; search(); } else qEl.blur(); }
  });
  document.addEventListener("keydown", ev => {
    const a = document.activeElement;
    if (ev.key !== "/" || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (a && (["INPUT", "SELECT", "TEXTAREA"].includes(a.tagName) || a.isContentEditable)) return;
    ev.preventDefault();
    const r = qEl.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) qEl.scrollIntoView({block: "center", behavior: reducedMotion() ? "auto" : "smooth"});
    qEl.focus({preventScroll: true}); qEl.select();
  });
  drawFxMap = () => {
    fxMap.innerHTML = mapMarkup("f", true); fxMap.setAttribute("viewBox", mapViewBox());
    paintMap(fxMap, pageMode);
    fxMap.querySelectorAll(".node").forEach(g => {
      g.setAttribute("tabindex", "0"); g.setAttribute("role", "button");
      g.setAttribute("aria-label", `${nodeById(g.dataset.id).t}: list the flags it reads`);
      const go = () => { fx.node = fx.node === g.dataset.id ? null : g.dataset.id; fx.active = -1; search(); };
      g.addEventListener("click", go);
      g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } });
    });
    fxHighlight(fx.res[fx.active] || null);
  };
  drawFxMap();
  search();
  PD_HOOKS.mode.push(() => { drawFxMap(); search(); });
})();

/* ───────────── Mode explorer (§9): tabs per mode, a few frames each, Back / Next ─────────────
   ext.js calls pdExplorer(id, {modes, first, label, kit, check}) to fill <div data-pd="explorer:<id>">.
   modes: {mode: {name?, blurb, frames: [{t, p(), kv: [[k, v]], rule, scene(K)}]}}; the shown name is `name`
   or the key. Each frame's scene gets the explorer's kit and its defs are added for it. Every frame is checked
   (CHECK_FRAMES, named "<check> <mode>, frame n"). Returns show(mode, frame). */
/* Deep dives as topics (§9): one "Inside the pipeline" section (<div data-pd="inside">) holds every explorer that
   gives `topic: {step, t, p, n}`. A bar across the top picks one, in tour order (then `n`), each marked with its
   step's number; only that one shows. A tour step links to its topics ("Go deeper"). */
const TOPICS = [];
const topicIdx = t => { const i = TOURS[MODE_IDS[0]].findIndex(c => c.nodes.includes(t.step)); return i < 0 ? 999 : i; };
function insideHost(id, o) {
  let box = $("pdInside");
  if (!box) { const sl = slot("inside"); if (!sl) return null;
    sl.outerHTML = `<div class="inside" id="pdInside"><div class="inside-bar" id="insideBar" role="tablist" aria-label="Topics"></div><div id="insidePanes"></div></div>`; box = $("pdInside"); }
  const pane = document.createElement("div");
  pane.className = "inside-pane"; pane.id = id + "Pane"; pane.setAttribute("role", "tabpanel"); pane.hidden = true;
  pane.innerHTML = `${o.topic.p ? `<p class="inside-intro">${o.topic.p}</p>` : ""}<div data-pd="explorer:${id}"></div>`;
  $("insidePanes").appendChild(pane);
  TOPICS.push({id, ...o.topic});
  TOPICS.sort((a, b) => topicIdx(a) - topicIdx(b) || (a.n || 0) - (b.n || 0));
  $("insideBar").innerHTML = TOPICS.map(t => `<button type="button" role="tab" data-t="${t.id}" aria-controls="${t.id}Pane"><small>${esc(nodeById(t.step) ? nodeById(t.step).t : t.step)}</small><span>${t.t}</span></button>`).join("");
  $("insideBar").querySelectorAll("button").forEach(b => b.onclick = () => openTopic(b.dataset.t));
  openTopic(TOPICS[0].id);
  return slot("explorer:" + id);
}
function openTopic(id, scroll = false) {
  TOPICS.forEach(t => { const on = t.id === id, b = $("insideBar").querySelector(`[data-t="${t.id}"]`);
    b.classList.toggle("on", on); b.setAttribute("aria-selected", on); $(t.id + "Pane").hidden = !on; });
  if (scroll) $("pdInside").closest("section").scrollIntoView({behavior: reducedMotion() ? "auto" : "smooth"});
}
function pdExplorer(id, o) {
  let host = slot("explorer:" + id);
  if (!host && o.topic) host = insideHost(id, o);
  if (!host) return () => {};
  const M = o.modes, K = o.kit || kit(id), name = m => M[m].name || m;
  host.outerHTML = `<div class="qx">
      <div class="pills qx-tabs" id="${id}Tabs" role="tablist" aria-label="${escH(o.label || "Modes")}"></div>
      <div class="qx-grid">
        <div class="tour-scene">
          <div class="scene"><button class="zoom-btn" type="button" aria-label="Enlarge the picture">Enlarge</button><svg id="${id}Scene" viewBox="0 0 560 330" aria-hidden="true"></svg></div>
          <div id="${id}Rule"></div>
        </div>
        <div class="tour-info">
          <div class="tour-nav">
            <button class="btn" id="${id}Back" type="button">← Back</button>
            <span class="dots" id="${id}Dots" role="tablist" aria-label="Frames"></span>
            <button class="btn primary" id="${id}Next" type="button">Next →</button>
          </div>
          <div id="${id}Info"></div>
        </div>
      </div>
    </div>`;
  const tabs = $(id + "Tabs"), sc = $(id + "Scene"), inf = $(id + "Info"), rule = $(id + "Rule"), dts = $(id + "Dots"), bk = $(id + "Back"), nx = $(id + "Next");
  const st = {mode: o.first || Object.keys(M)[0], f: 0};
  tabs.innerHTML = Object.entries(M).map(([m, d]) => `<button class="pill" type="button" role="tab" data-m="${m}">${name(m)}<span class="pill-sub">${d.blurb}</span></button>`).join("");
  function show(mode, f) {
    st.mode = mode; const frames = M[mode].frames; st.f = Math.max(0, Math.min(frames.length - 1, f));
    const fr = frames[st.f];
    tabs.querySelectorAll(".pill").forEach(p => { const on = p.dataset.m === mode; p.classList.toggle("on", on); p.setAttribute("aria-selected", on); });
    dts.innerHTML = frames.map((x, i) => `<i data-i="${i}" tabindex="0" role="tab" title="${i + 1} · ${x.t}" aria-label="Frame ${i + 1}: ${x.t}" class="${i === st.f ? "on" : ""}" aria-selected="${i === st.f}"></i>`).join("");
    dts.querySelectorAll("i").forEach(dt => { dt.onclick = () => show(st.mode, +dt.dataset.i);
      dt.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(st.mode, +dt.dataset.i); } }; });
    inf.innerHTML = `<div class="tour-text">
      <div class="eyebrow"><code class="eb-code">${name(mode)}</code> · frame ${st.f + 1} of ${frames.length}</div>
      <h3>${fr.t}</h3><p>${fr.p()}</p>
      ${ruleLine(fr.rule)}<dl class="io">${fr.kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></div>`;
    rule.innerHTML = "";
    sc.innerHTML = K.defs + fr.scene(K);
    bk.disabled = st.f === 0; nx.disabled = st.f === frames.length - 1;
  }
  tabs.querySelectorAll(".pill").forEach(p => p.onclick = () => show(p.dataset.m, 0));
  bk.onclick = () => show(st.mode, st.f - 1);
  nx.onclick = () => show(st.mode, st.f + 1);
  Object.entries(M).forEach(([m, d]) => d.frames.forEach((_, i) =>
    CHECK_FRAMES.push({name: `${o.check || id} ${m}, frame ${i + 1}`, show: () => { if (o.topic) openTopic(id); show(m, i); }, svg: `#${id}Scene`})));
  show(st.mode, 0);
  return show;
}

/* ───────────── Redraw after a page-wide state change (ext.js: e.g. an input-setup switch) ───────────── */
function pdRedraw() {
  layoutNodes();
  drawTourMap();
  inputOpen ? openInput(inputOpen) : goStep(step, part);
  queueFit();
  renderOutputs(pageMode);
  buildForm();
  drawFxMap();
  PD_HOOKS.redraw.forEach(f => f());
}

/* Every view the tour can show, in every mode (and every page state in FRAME_VARIANTS):
   scripts/check.js and scripts/check-geometry.js walk this list. */
function tourFrames() {
  const out = [], variants = FRAME_VARIANTS.length ? FRAME_VARIANTS : [{name: "", apply: () => {}}];
  variants.forEach(v => MODE_IDS.forEach(m => {
    const tag = [v.name, HAS_MODES ? m : ""].filter(Boolean).join(" · "), pre = tag ? tag + " · " : "";
    const set = () => { v.apply(); if (pageMode !== m) setPageMode(m); };
    out.push({name: `${pre}overview`, show: () => { set(); goStep(-1); }});
    TOURS[m].forEach((c, i) => partsOf(c).forEach((q, j) => out.push({name: `${pre}step ${i + 1}${c.parts ? "." + (j + 1) : ""} · ${q.label || c.short}`, show: () => { set(); goStep(i, j); }})));
    Object.keys(P_INPUTS).forEach(id => out.push({name: `${pre}input ${id}`, show: () => { set(); openInput(id); }}));
  }));
  if (variants.length > 1 || MODE_IDS.length > 1) out.push({name: "back to the start", show: () => { variants[0].apply(); setPageMode(MODE_IDS[0]); goStep(0); }});
  return out;
}

/* ───────────── Theme toggle ───────────── */
const themeBtn = $("theme");
const isDark = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
const SUN = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M8 1v1.6 M8 13.4V15 M1 8h1.6 M13.4 8H15 M3 3l1.1 1.1 M11.9 11.9L13 13 M3 13l1.1-1.1 M11.9 4.1L13 3"/></svg>`;
const MOON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 9.8A5.8 5.8 0 0 1 6.2 2.5a5.8 5.8 0 1 0 7.3 7.3z"/></svg>`;
const syncTheme = () => {
  const label = isDark() ? "Switch to light theme" : "Switch to dark theme";
  themeBtn.innerHTML = isDark() ? SUN : MOON;
  themeBtn.setAttribute("aria-label", label); themeBtn.title = label;
};
try { const t = localStorage.getItem(PAGE.id + "-theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
syncTheme();
themeBtn.onclick = () => {
  const t = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem(PAGE.id + "-theme", t); } catch (e) {}
  syncTheme();
};
