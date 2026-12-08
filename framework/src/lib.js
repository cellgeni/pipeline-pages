/* pipeline-page framework: shared helpers and the scene drawing kit.
   Loaded first, so a page's scenes.js and content.js can use everything here.
   Do not edit a page's copy: change it here and record it in framework/CHANGELOG.md. */

/* ───────────── Text helpers ───────────── */
const escH = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const esc = escH;
const fmt = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");     // `literal` → <code>
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function copyText(text, btn) {
  const done = () => { const old = btn.innerHTML; btn.textContent = "Copied ✓"; setTimeout(() => btn.innerHTML = old, 1400); };
  const fallback = () => {
    const t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select(); try { document.execCommand("copy"); done(); } catch (err) {} t.remove();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
  else fallback();
}

const D = (i, base = 0, gap = .12) => `style="animation-delay:${(base + i * gap).toFixed(2)}s"`;
const ARROW = `<defs><marker id="sarr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>`;
const wire = (d, delay) => `<g class="af" style="animation-delay:${delay.toFixed(2)}s">
  <path class="sc-wire ad" d="${d}" marker-end="url(#sarr)" style="animation-delay:${delay.toFixed(2)}s"/></g>`;
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

/* ───────────── Drawing kit ─────────────
   Recognisable objects for the scenes (droplet, cell, mitochondrion, barcode, file, panel), drawn flat
   with soft gradients, a highlight and a small shadow. Every colour is a variable, so both themes work.
   P prefixes the gradient and filter ids; each scene uses its own. */
const f1 = v => (+v).toFixed(1);
function blobPath(cx, cy, r, o = {}) {             // a smooth, slightly irregular closed shape
  const {wob = .07, seed = 1, n = 10, sx = 1, sy = 1, rot = 0} = o;
  const R = rng(seed * 7919 + 13), c = Math.cos(rot), s = Math.sin(rot), pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, rr = r * (1 + (R() - .5) * 2 * wob);
    const x = Math.cos(a) * rr * sx, y = Math.sin(a) * rr * sy;
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + "Z";
}
function squiggle(x, y, ang, len, amp = 1.5) {     // a short RNA strand
  const c = Math.cos(ang), s = Math.sin(ang), P = (u, v) => `${f1(x + u * c - v * s)} ${f1(y + u * s + v * c)}`;
  const k = 4, step = len / k; let d = `M${P(-len / 2, 0)}`;
  for (let i = 0; i < k; i++) { const u0 = -len / 2 + i * step; d += ` Q${P(u0 + step / 2, i % 2 ? amp : -amp)} ${P(u0 + step, 0)}`; }
  return d;
}
function kit(P) {
  const id = n => `${P}-${n}`, url = n => `url(#${id(n)})`;
  const mix = (a, pa, b) => `color-mix(in srgb, var(--${a}) ${pa}%, var(--${b}))`;
  const stop = (o, col, op = 1) => `<stop offset="${o}" style="stop-color:${col};stop-opacity:${op}"/>`;
  const rad = (n, stops, o = 'cx=".38" cy=".34" r=".75"') => `<radialGradient id="${id(n)}" ${o}>${stops}</radialGradient>`;
  const lin = (n, stops, o = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id(n)}" ${o}>${stops}</linearGradient>`;
  const US = 'filterUnits="userSpaceOnUse" x="-20" y="-20" width="600" height="370"';
  const ROLE = {box: {ink: "var(--line-2)", grad: "panel", fold: "line-2"}, acc: {ink: "var(--accent)", grad: "panelA", fold: "accent"},
                gold: {ink: "var(--gold)", grad: "panelG", fold: "gold"}, warn: {ink: "var(--warn)", grad: "panelW", fold: "warn"}};
  const k = {url};
  k.defs = `<defs>
    ${rad("drop",  stop(0, "var(--surface)") + stop(.6, mix("surface", 86, "line-2")) + stop(1, mix("line-2", 78, "surface")))}
    ${rad("dropG", stop(0, "var(--surface)") + stop(.6, "var(--gold-soft)") + stop(1, mix("gold", 24, "gold-soft")))}
    ${rad("c1",    stop(0, mix("accent-soft", 60, "surface")) + stop(1, mix("accent", 24, "accent-soft")))}
    ${rad("c2",    stop(0, "var(--surface)") + stop(1, mix("ink-2", 18, "surface")))}
    ${rad("n1",    stop(0, mix("accent", 32, "accent-soft")) + stop(1, mix("accent", 66, "accent-soft")), 'cx=".35" cy=".3" r=".85"')}
    ${rad("n2",    stop(0, mix("ink-2", 20, "surface")) + stop(1, mix("ink-2", 46, "surface")), 'cx=".35" cy=".3" r=".85"')}
    ${rad("mito",  stop(0, mix("accent", 45, "surface")) + stop(1, mix("accent", 80, "surface")))}
    ${rad("dot",   stop(0, "var(--accent-2)") + stop(1, "var(--accent)"), 'cx=".35" cy=".3" r=".8"')}
    ${rad("dotG",  stop(0, mix("gold", 70, "surface")) + stop(1, "var(--gold)"), 'cx=".35" cy=".3" r=".8"')}
    ${["accent", "gold", "ink-2"].map((c, i) => rad("cl" + i, stop(0, `var(--${c})`, .26) + stop(.55, `var(--${c})`, .12) + stop(1, `var(--${c})`, 0), 'cx=".5" cy=".5" r=".5"')).join("")}
    ${rad("clN",   stop(0, "var(--ink-2)", .16) + stop(.6, "var(--ink-2)", .07) + stop(1, "var(--ink-2)", 0), 'cx=".5" cy=".5" r=".5"')}
    ${lin("panel",  stop(0, "var(--surface)") + stop(1, mix("surface", 86, "surface-2")))}
    ${lin("panelA", stop(0, mix("accent-soft", 55, "surface")) + stop(1, "var(--accent-soft)"))}
    ${lin("panelG", stop(0, mix("gold-soft", 50, "surface")) + stop(1, "var(--gold-soft)"))}
    ${lin("panelW", stop(0, mix("warn-soft", 50, "surface")) + stop(1, "var(--warn-soft)"))}
    ${lin("bar",    stop(0, "var(--accent-2)") + stop(1, "var(--accent)"), 'x1="0" y1="0" x2="1" y2="0"')}
    ${lin("barV",   stop(0, "var(--accent-2)") + stop(1, "var(--accent)"))}
    ${lin("barW",   stop(0, mix("warn", 55, "surface")) + stop(1, mix("warn", 80, "surface")))}
    ${lin("funnel", stop(0, "var(--accent-soft)") + stop(1, mix("accent", 38, "accent-soft")), 'x1="0" y1="0" x2="1" y2="0"')}
    ${lin("zone",   stop(0, "var(--gold-soft)", .35) + stop(1, "var(--gold-soft)", 1), 'x1="0" y1="0" x2="1" y2="0"')}
    <filter id="${id("blur")}" ${US}><feGaussianBlur stdDeviation="3.2"/></filter>
    <filter id="${id("lift")}" ${US}><feGaussianBlur stdDeviation="2.4"/></filter>
  </defs>`;
  const shade = `style="fill:var(--ill-shade);opacity:var(--ill-shade-o)"`, hi = `style="fill:var(--ill-hi);opacity:var(--ill-hi-o)"`;
  // a card; o.dash = outside the recommended setup, o.flat = no shadow (for cards inside another card)
  k.panel = (x, y, w, h, rx, role = "box", o = {}) => (o.flat ? "" : `<rect x="${x}" y="${y + 2}" width="${w}" height="${h}" rx="${rx}" ${shade} filter="${url("lift")}"/>`) +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${url(ROLE[role].grad)}" style="stroke:${ROLE[role].ink}" stroke-width="1.2" ${o.dash ? 'stroke-dasharray="5 4"' : ""}/>`;
  k.folder = (x, y, w, h, role = "box", o = {}) => {   // one outline: a tab on the top-left edge, joined to the body
    const tw = Math.min(64, w * .36), t = y - 8;
    const d = `M${x} ${y + h - 10} V${t + 4} Q${x} ${t} ${x + 4} ${t} H${x + tw - 9} Q${x + tw - 5} ${t} ${x + tw - 2} ${t + 3} L${x + tw + 3} ${y - 1}
      Q${x + tw + 4} ${y} ${x + tw + 7} ${y} H${x + w - 10} Q${x + w} ${y} ${x + w} ${y + 10} V${y + h - 10} Q${x + w} ${y + h} ${x + w - 10} ${y + h}
      H${x + 10} Q${x} ${y + h} ${x} ${y + h - 10} Z`;
    return `<path d="${d}" transform="translate(0 2)" ${shade} filter="${url("lift")}"/>
      <path d="${d}" fill="${url(ROLE[role].grad)}" style="stroke:${ROLE[role].ink}" stroke-width="1.2" ${o.dash ? 'stroke-dasharray="5 4"' : ""}/>`;
  };
  k.disc = (cx, cy, r, role = "box") => `<circle cx="${cx}" cy="${cy + 2}" r="${r}" ${shade} filter="${url("lift")}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${url(ROLE[role].grad)}" style="stroke:${ROLE[role].ink}" stroke-width="1.3" ${role === "warn" ? 'stroke-dasharray="4 3"' : ""}/>`;
  k.file = (x, y, w, h, role = "acc", o = {}) => {  // a document with a folded corner; o.dash = outside the recommended setup
    const f = 14, body = `M${x + 8} ${y} H${x + w - f} L${x + w} ${y + f} V${y + h - 8} Q${x + w} ${y + h} ${x + w - 8} ${y + h} H${x + 8} Q${x} ${y + h} ${x} ${y + h - 8} V${y + 8} Q${x} ${y} ${x + 8} ${y} Z`;
    const fold = `M${x + w - f} ${y} V${y + f - 3} Q${x + w - f} ${y + f} ${x + w - f + 3} ${y + f} H${x + w}`;
    return `<path d="${body}" transform="translate(0 2)" ${shade} filter="${url("lift")}"/>
      <path d="${body}" fill="${url(ROLE[role].grad)}" style="stroke:${ROLE[role].ink}" stroke-width="1.3" ${o.dash ? 'stroke-dasharray="5 4"' : ""}/>
      <path d="${fold}" style="fill:${mix(ROLE[role].fold, 22, "surface")};stroke:${ROLE[role].ink}" stroke-width="1.1"/>`;
  };
  k.droplet = (cx, cy, r, o = {}) => {               // membrane, inner rim, highlight
    const edge = o.gold ? "var(--gold)" : mix("line-2", 70, "ink-2"), dash = o.dash ? 'stroke-dasharray="4 3"' : "";
    const ha = -Math.PI * .75, hx = cx + Math.cos(ha) * r * .58, hy = cy + Math.sin(ha) * r * .58;
    return `<circle cx="${cx + 2}" cy="${cy + 4}" r="${r}" ${shade} filter="${url("blur")}"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${url(o.gold ? "dropG" : "drop")}" style="stroke:${edge}" stroke-width="1.2" ${dash}/>
      <circle cx="${cx}" cy="${cy}" r="${r - 2.6}" fill="none" style="stroke:var(--ill-hi);opacity:var(--ill-hi-o)" stroke-width="1.4"/>
      <ellipse cx="${f1(hx)}" cy="${f1(hy)}" rx="${f1(r * .26)}" ry="${f1(r * .11)}" transform="rotate(-45 ${f1(hx)} ${f1(hy)})" ${hi}/>`;
  };
  k.cell = (cx, cy, r, type = 1, seed = 1, o = {}) => {   // type 1: round nucleus (accent); type 2: oval, two-lobed nucleus
    const t1 = type === 1, rot = o.rot ?? .5, ink = t1 ? "var(--accent)" : "var(--ink-2)";
    const mem = t1 ? blobPath(cx, cy, r, {seed, wob: .06}) : blobPath(cx, cy, r, {seed, wob: .05, sx: 1.16, sy: .84, rot});
    const nx = cx + r * .14, ny = cy - r * .1;
    const nuc = t1 ? blobPath(nx, ny, r * .42, {seed: seed + 3, wob: .05, n: 8})
      : blobPath(cx - Math.cos(rot) * r * .2, cy - Math.sin(rot) * r * .2, r * .3, {seed: seed + 3, wob: .05, n: 8}) + " " +
        blobPath(cx + Math.cos(rot) * r * .22, cy + Math.sin(rot) * r * .22, r * .27, {seed: seed + 5, wob: .05, n: 8});
    const nucleolus = t1 && r >= 9 ? `<circle cx="${f1(nx + r * .1)}" cy="${f1(ny - r * .06)}" r="${f1(Math.max(1.2, r * .1))}" style="fill:var(--accent)" opacity=".75"/>` : "";
    return `<path d="${mem}" fill="${url(t1 ? "c1" : "c2")}" style="stroke:${ink}" stroke-width="${r > 20 ? 1.5 : 1.2}"/>
      <path d="${nuc}" fill="${url(t1 ? "n1" : "n2")}" style="stroke:${ink}" stroke-width=".8"/>${nucleolus}`;
  };
  k.mito = (x, y, rot, s = 1) => {                   // a mitochondrion: bean with cristae
    const rx = 7.5 * s, ry = 3.6 * s;
    let cr = `M${-rx + 2} 0`; for (let i = 0; i < 5; i++) cr += ` L${f1(-rx + 3.5 + i * 2.6 * s)} ${i % 2 ? ry - 1.2 : -ry + 1.2}`;
    return `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="${rx}" ry="${ry}" fill="${url("mito")}" stroke="var(--accent)" stroke-width=".9"/>
      <path d="${cr}" fill="none" style="stroke:var(--accent)" stroke-width=".8" stroke-linejoin="round"/></g>`;
  };
  k.barcode = (x, y) => {
    let h = ""; [1, 2, 1, 1, 2, 1, 1.5].reduce((px, w) => { h += `<rect x="${f1(px)}" y="${y}" width="${w}" height="6" style="fill:var(--ink-2)" opacity=".7"/>`; return px + w + 1.1; }, x);
    return h;
  };
  k.dot = (x, y, r = 3, gold = false) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${url(gold ? "dotG" : "dot")}"/>`;
  return k;
}
