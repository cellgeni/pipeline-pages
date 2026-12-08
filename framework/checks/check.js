/* check.js · run inside a pipeline docs page (reference/design.md §4, §6, §11, §12)
   No browser on the machine? Run framework/checks/check-geometry.js with Node instead (estimates, same idea).

   Paste the whole file into the page (browser pane javascript tool, or the devtools console), then:
     await pdCheck()            → {ok, svg: {...}, contrast: {light: [...], dark: [...]}}
   `ok` is true only when no drawing has a text collision and every required pair passes AA.

   What it checks
   - checkSvg on every tour scene: every view in the page's tourFrames() (each step and part, each input
     view, in every mode), or each chapter and part via goStep on older pages; the intro story (#journey),
     the hero motif (.motif-mark), and any extra frames the page registers in a global CHECK_FRAMES:
       const CHECK_FRAMES = [{name: "qc mode original, frame 2", show: () => qxShow("original", 1), svg: "#qxScene"}];
   - WCAG contrast of the colour tokens in light and dark: text tokens on the surfaces they sit on,
     and surface text on filled accent / gold (primary buttons, tag labels). AA = 4.5 : 1.
   - checkMap on the tour map (#map), with real text sizes: room for the lit-path tab under every box
     (3 px from other boxes, decks, chevrons, visible wires, the legend and the band's bottom edge) and
     box titles and process names inside their box. Run it in every mode the page has.
   checkSvg on whole maps is skipped by default (chips straddle box edges on purpose); pass {maps: true}. */

function checkSvg(svg) {           // text on text, across a box edge, on a dot or wire, off the canvas
  const hit = (A, B, m = 1.5) => Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x) > m
                              && Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y) > m;
  const inside = (A, B) => A.x >= B.x - 1 && A.y >= B.y - 1 && A.x + A.width <= B.x + B.width + 1 && A.y + A.height <= B.y + B.height + 1;
  const T = [...svg.querySelectorAll("text")].map(t => [t.textContent, t.getBBox()]);
  const boxes = [...svg.querySelectorAll("rect")].map(r => r.getBBox()).filter(b => b.width > 14 && b.height > 14);
  const dots = [...svg.querySelectorAll("circle")].map(c => c.getBBox()).filter(b => b.width < 20);
  const pts = []; svg.querySelectorAll(".sc-wire, .sc-cut").forEach(p => { for (let l = 0; l <= p.getTotalLength(); l += 3) pts.push(p.getPointAtLength(l)); });
  const vb = svg.viewBox.baseVal, out = [];
  T.forEach(([s, A], i) => {
    if (A.x < 0 || A.y < 0 || A.x + A.width > vb.width || A.y + A.height > vb.height) out.push("off canvas: " + s);
    T.slice(i + 1).forEach(([s2, B]) => hit(A, B) && out.push(`text on text: ${s} / ${s2}`));
    boxes.forEach(B => hit(A, B) && !inside(A, B) && out.push("across a box edge: " + s));
    if (dots.some(B => hit(A, B, 1))) out.push("on a dot: " + s);
    if (pts.some(P => P.x > A.x + 1 && P.x < A.x + A.width - 1 && P.y > A.y + 2 && P.y < A.y + A.height - 2)) out.push("on a wire: " + s);
  });
  return out;
}

/* ───── the tour map: room for the tabs, text inside its box ───── */
function checkMap(svg, tabWords = ["feeds in →", "→ uses it"]) {
  const out = [], bb = el => { const b = el.getBBox(); return {x: b.x, y: b.y, w: b.width, h: b.height}; };
  const gap = (a, b) => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
  const shown = el => el.style.display !== "none" && getComputedStyle(el).display !== "none";
  const probe = document.createElementNS("http://www.w3.org/2000/svg", "text");
  probe.setAttribute("class", "lit-tab"); probe.style.font = "700 10px var(--sans)"; probe.style.letterSpacing = ".02em"; svg.appendChild(probe);
  const tabW = Math.max(...tabWords.map(w => { probe.textContent = w; return probe.getComputedTextLength(); })) + 16; probe.remove();
  const nodes = [...svg.querySelectorAll(".node")].map(g => {
    const front = g.querySelector("rect.box, path.box.file"), decks = [...g.querySelectorAll(".deck")];
    return {g, id: g.dataset.id, r: bb(front), decks: decks.map(bb), other: g.classList.contains("other")};
  });
  const bands = [...svg.querySelectorAll("rect.band")].map(bb), legend = [...svg.querySelectorAll(".legend .panel")].map(bb);
  const chevs = [...svg.querySelectorAll(".wire.chev[data-a]")].filter(shown).map(bb);
  const pts = []; svg.querySelectorAll(".wire[data-a]:not(.chev)").forEach(p => { if (!shown(p)) return; for (let l = 0; l <= p.getTotalLength(); l += 3) pts.push(p.getPointAtLength(l)); });
  nodes.filter(n => !n.other && !n.g.classList.contains("docked")).forEach(n => {
    const tab = {x: n.r.x + 12, y: n.r.y + n.r.h, w: tabW, h: 15}, near = [];
    nodes.filter(o => o !== n).forEach(o => [o.r, ...o.decks].forEach(b => near.push([gap(tab, b), "box " + o.id])));
    chevs.forEach(b => near.push([gap(tab, b), "a chevron"]));
    pts.forEach(P => near.push([Math.max(tab.x - P.x, P.x - tab.x - tab.w, tab.y - P.y, P.y - tab.y - tab.h), "a wire"]));
    legend.forEach(b => near.push([gap(tab, b), "the legend"]));
    const band = bands.find(B => n.r.x >= B.x && n.r.x < B.x + B.w && n.r.y >= B.y && n.r.y < B.y + B.h); if (band) near.push([band.y + band.h - tab.y - tab.h, "the band's bottom edge"]);
    const [g, what] = near.sort((a, b) => a[0] - b[0])[0] || [99];
    if (g < 3) out.push(`tab under ${n.id}: ${g.toFixed(1)} px from ${what}`);
    n.g.querySelectorAll(":scope > text.t, :scope > text.s, :scope > text.ft").forEach(t => {
      const b = bb(t); if (b.x + b.w > n.r.x + n.r.w - 6 && b.y < n.r.y + 46) out.push(`"${t.textContent}" in ${n.id} reaches the box edge`);
    });
  });
  return out;
}

/* ───── contrast ───── */
const PD_TEXT = ["ink", "ink-2", "muted", "accent", "gold", "warn"];
const PD_SURF = ["bg", "surface", "surface-2"];
const PD_PAIRS = [   // [text, background]: every pair the system puts text on
  ...PD_TEXT.flatMap(t => PD_SURF.map(b => [t, b])),
  ["accent", "accent-soft"], ["gold", "gold-soft"], ["warn", "warn-soft"], ["ink", "accent-soft"], ["ink", "gold-soft"],
  ["surface", "accent"], ["surface", "gold"],        // primary button / selected pill, tag labels
];
function pdRGB(token) {            // a token's colour as [r, g, b] 0–255, whatever syntax it was written in
  const probe = document.createElement("span");
  probe.style.color = `var(--${token})`; document.body.appendChild(probe);
  const css = getComputedStyle(probe).color; probe.remove();
  const c = (pdRGB.ctx ||= Object.assign(document.createElement("canvas"), {width: 1, height: 1}).getContext("2d", {willReadFrequently: true}));
  c.clearRect(0, 0, 1, 1); c.fillStyle = "#000"; c.fillStyle = css; c.fillRect(0, 0, 1, 1);
  return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}
const pdHex = rgb => "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join("");
function pdRatio(a, b) {
  const L = rgb => { const [r, g, bl] = rgb.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * bl; };
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
  return (x + .05) / (y + .05);
}
function pdContrast(theme, all = false) {
  const root = document.documentElement, was = root.dataset.theme;
  if (theme) root.dataset.theme = theme;
  const rows = PD_PAIRS.map(([t, b]) => {
    const ft = pdRGB(t), bg = pdRGB(b), r = pdRatio(ft, bg);
    return {pair: `${t} on ${b}`, text: pdHex(ft), bg: pdHex(bg), ratio: +r.toFixed(2), ok: r >= 4.5};
  });
  if (was === undefined) delete root.dataset.theme; else root.dataset.theme = was;
  return all ? rows : rows.filter(r => !r.ok);
}

/* ───── the whole page ───── */
async function pdCheck({maps = false, contrastAll = false} = {}) {
  window.PD_CHECKING = true;   // the page stops re-measuring the tour while the checks walk it
  await document.fonts.ready;                       // text boxes change once the web fonts load
  const tour = document.getElementById("tour"), folded = tour && !tour.classList.contains("map-open");
  if (tour) tour.classList.add("map-open");         // on a phone the map is folded away: unfold it to measure it
  const svg = {}, note = (name, el) => { if (!el) return; const r = checkSvg(el); if (r.length) svg[name] = r; };
  const has = n => { try { return typeof eval(n) !== "undefined"; } catch (e) { return false; } };
  const sceneEl = document.getElementById("scene");
  if (has("tourFrames") && sceneEl) {
    for (const f of eval("tourFrames")()) { f.show(); note("scene · " + f.name, sceneEl); }
    const mapEl = document.getElementById("map");
    if (mapEl && has("MODE_IDS") && has("setPageMode")) for (const m of eval("MODE_IDS")) { eval("setPageMode")(m); const r = checkMap(mapEl); if (r.length) svg["map · " + m] = r; }
    else if (mapEl) { const r = checkMap(mapEl); if (r.length) svg.map = r; }
    eval("tourFrames")()[0].show();
  } else if (has("CHAPTERS") && has("goStep") && sceneEl) {
    const keep = [eval("step"), eval("part")];
    eval("CHAPTERS").forEach((c, i) => (c.parts || [c]).forEach((p, j) => {
      eval("goStep")(i, j); note(`scene ${i + 1}${c.parts ? "." + (j + 1) : ""} · ${p.label || c.short}`, sceneEl);
    }));
    eval("goStep")(...keep);
  }
  note("intro story", document.getElementById("journey"));
  document.querySelectorAll(".motif-mark").forEach((el, i) => note("hero motif " + i, el));
  if (has("CHECK_FRAMES")) for (const f of eval("CHECK_FRAMES")) { f.show(); note(f.name, typeof f.svg === "string" ? document.querySelector(f.svg) : f.svg); }
  if (maps) document.querySelectorAll("svg[id$=map]").forEach(el => note("map #" + el.id, el));
  const contrast = {light: pdContrast("light", contrastAll), dark: pdContrast("dark", contrastAll)};
  if (folded) tour.classList.remove("map-open");
  const bad = rows => rows.some(r => !r.ok);
  return {ok: !Object.keys(svg).length && !bad(contrast.light) && !bad(contrast.dark), svg, contrast};
}
window.checkSvg = checkSvg; window.checkMap = checkMap; window.pdContrast = pdContrast; window.pdCheck = pdCheck;
