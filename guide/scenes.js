/* pipeline-pages: drawings. One scene per step and input (§6), the intro's four beats and the logo (§11).
   Built with kit(P) from framework/src/lib.js. Names in the drawings are nf-scautoqc's, as an example. */

const T = (cls, x, y, s, extra = "") => `<text class="${cls}" x="${x}" y="${y}" ${extra}>${s}</text>`;
const TICK = (x, y) => `<path d="M${x} ${y} l3.5 3.5 l6.5 -7.5" style="fill:none;stroke:var(--accent);stroke-width:2;stroke-linecap:round;stroke-linejoin:round"/>`;

/* ───────────── Scenes (§6) ───────────── */
function sceneRead() {                        // 1 · read the code, keep the values
  const k = kit("s1");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.folder(16, 44, 196, 224, "gold")}${T("sc-mono", 30, 72, "nf-scautoqc/")}</g>`;
  ["main.nf", "nextflow.config", "modules/", "bin/", "README.md"].forEach((f, i) =>
    h += `<g class="af" ${D(i, .3, .1)}>${T("sc-mono", 34, 106 + i * 32, f)}</g>`);
  h += wire("M212 156 H246", .9);
  h += `<g class="ap" ${D(0, 1)}>${k.panel(250, 44, 294, 224, 12)}${T("sc-tb", 266, 72, "What the page will show")}</g>`;
  [["the steps, in order", "main.nf"], ["defaults, profiles", "nextflow.config"], ["what each step runs", "modules/, bin/"],
   ["files each one writes", "publishDir rules"], ["what it is for", "README.md"]].forEach(([w, src], i) => {
    const y = 106 + i * 32;
    h += `<g class="af" ${D(i, 1.2, .12)}>${T("sc-ta", 266, y, w)}${T("sc-mono-s", 410, y, src)}</g>`;
  });
  h += `<g class="af" ${D(0, 2.1)}>${T("sc-ts", 16, 302, "Every value on the page comes from the code; only the example data is made up, and says so.")}</g>`;
  return h;
}

function sceneAsk() {                         // 2 · questions in small rounds, with a recommendation
  const k = kit("s2");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 24, 408, 108, 12)}${T("sc-ts", 32, 48, "The agent asks")}
    ${T("sc-tb", 32, 72, "Is CellBender in the recommended setup?")}</g>`;
  [[32, 136, "acc", "sc-ta", "yes, recommended"], [178, 96, "box", "sc-mono", "optional"], [284, 124, "box", "sc-mono", "not used"]].forEach(([x, w, role, cls, s], i) =>
    h += `<g class="ap" ${D(i, .5)}>${k.panel(x, 88, w, 30, 8, role, {flat: true})}${T(cls, x + 12, 107, s)}</g>`);
  h += `<g class="af" ${D(0, .9)}>${T("sc-ts", 432, 107, "← its pick")}</g>`;
  h += wire("M300 132 V152", 1.1);
  h += `<g class="ap" ${D(0, 1.2)}>${k.panel(232, 156, 312, 58, 12, "acc")}${T("sc-ts", 248, 178, "You answer")}
    ${T("sc-ta", 248, 200, "yes: drawn solid on the map, not dashed")}</g>`;
  h += `<g class="ap" ${D(0, 1.6)}>${k.panel(16, 232, 528, 50, 10, "box", {flat: true})}
    ${T("sc-ts", 32, 254, "A few questions at a time: first the pipeline (setup, grouping, modes, inputs,")}
    ${T("sc-ts", 32, 272, "outputs, a real run), then the page (layout, logo, links, credit).")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${T("sc-ts", 16, 310, "Dashed on a map means outside the recommended setup, so the setup is asked, not guessed.")}</g>`;
  return h;
}

function sceneWrite() {                       // 3 · the page folder
  const k = kit("s3");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.folder(16, 40, 528, 236, "box")}${T("sc-mono", 32, 66, "docs-page/nf-scautoqc/")}</g>`;
  [["page.json", "gold", "name, links,", "colours, favicon"], ["content.js", "acc", "map, steps,", "outputs, options"],
   ["scenes.js", "box", "a drawing per", "step; the logo"], ["body.html", "box", "hero, intro,", "section heads"]].forEach(([f, role, a, b], i) => {
    const x = 32 + i * 128;
    h += `<g class="ap" ${D(i, .3)}>${k.file(x, 84, 116, 128, role)}${T("sc-mono", x + 12, 112, f)}
      ${T("sc-ts", x + 12, 150, a)}${T("sc-ts", x + 12, 168, b)}</g>`;
  });
  h += `<g class="af" ${D(0, 1)}>${T("sc-ts", 32, 240, "+ ext.js and ext.css when the page needs sections of its own;")}
    ${T("sc-ts", 32, 258, "+ CHANGELOG.md, written after the checks")}</g>`;
  h += `<g class="af" ${D(0, 1.6)}>${T("sc-ts", 16, 306, "Copied from the closest worked example, then every value replaced.")}</g>`;
  return h;
}

function sceneBuild() {                       // 4 · build.py: five scripts, one file
  const k = kit("s4");
  let h = ARROW + k.defs;
  const parts = [["lib.js", "framework"], ["scenes.js", "page"], ["content.js", "page"], ["core.js", "framework"], ["ext.js", "page"]];
  parts.forEach(([f, who], i) => {
    const y = 28 + i * 44;
    h += `<g class="ap" ${D(i, 0, .1)}>${k.panel(16, y, 150, 34, 8, who === "page" ? "gold" : "box", {flat: true})}
      ${T("sc-mono", 28, y + 22, f)}${T("sc-ts", 104, y + 22, who)}</g>`;
    h += wire(`M166 ${y + 17} C192 ${y + 17} 192 128 214 128`, .6 + i * .05);
  });
  h += `<g class="ap" ${D(0, .9)}>${k.panel(218, 92, 150, 72, 12, "acc")}${T("sc-mono", 232, 122, "build.py")}${T("sc-ts", 232, 146, "one script, in order")}</g>`;
  h += wire("M368 128 H396", 1.2);
  h += `<g class="ap" ${D(0, 1.3)}>${k.file(400, 62, 144, 132, "acc")}${T("sc-mono-s", 412, 92, "nf-scautoqc.html")}
    ${T("sc-ts", 412, 122, "one file: styles,")}${T("sc-ts", 412, 140, "scripts and drawings")}${T("sc-ts", 412, 158, "inside; no server")}</g>`;
  h += `<g class="ap" ${D(0, 1.7)}>${k.panel(218, 214, 326, 54, 10, "warn", {flat: true})}${T("sc-tw", 232, 236, "It stops rather than guess")}
    ${T("sc-ts", 232, 256, "on a name declared twice, or an unknown slot")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${T("sc-ts", 16, 306, "With --site: every page, then the homepage from their cards.")}</g>`;
  return h;
}

function sceneIdentity() {                    // 5 · rendered options, one picked
  const k = kit("s5");
  let h = ARROW + k.defs;
  const opt = [["accent", "acc", "Option A", "sc-ta", "clear in both themes", "✓ picked"],
               ["gold", "box", "Option B", "sc-tw", "too close to another tool", ""],
               ["muted", "box", "Option C", "sc-tw", "too faint in dark", ""]];
  opt.forEach(([c, role, name, vcls, verdict, picked], i) => {
    const x = 16 + i * 184, col = `var(--${c})`, soft = `color-mix(in srgb, var(--${c}) 16%, var(--surface))`;
    h += `<g class="ap" ${D(i)}>${k.panel(x, 30, 160, 186, 12, role)}
      <rect x="${x + 14}" y="46" width="62" height="62" rx="12" style="fill:${soft}"/>
      <circle cx="${x + 34}" cy="66" r="6" style="fill:${col}"/><circle cx="${x + 54}" cy="70" r="6" style="fill:${col}"/><circle cx="${x + 42}" cy="88" r="6" style="fill:${col}"/>
      <rect x="${x + 88}" y="50" width="58" height="22" rx="5" style="fill:${col}"/><rect x="${x + 88}" y="80" width="58" height="22" rx="5" style="fill:${soft};stroke:${col};stroke-width:1"/>
      ${T("sc-tb", x + 14, 138, name)}${T(vcls, x + 14, 162, verdict)}${picked ? T("sc-ta", x + 14, 196, picked) : ""}</g>`;
  });
  h += `<g class="ap" ${D(0, 1.2)}>${k.panel(16, 232, 528, 50, 10, "box", {flat: true})}
    ${T("sc-ts", 32, 254, "Rendered side by side, light and dark, each with a frank verdict;")}
    ${T("sc-ts", 32, 272, "per tool only the accent, the gold and their soft shades change.")}</g>`;
  h += `<g class="af" ${D(0, 1.8)}>${T("sc-ts", 16, 310, "nf-autoannotate and nf-larry were both purple until they were seen side by side.")}</g>`;
  return h;
}

function sceneCheck() {                       // 6 · every view, both themes, both widths
  const k = kit("s6");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 28, 250, 244, 12)}${T("sc-tb", 32, 54, "Every view, in Chrome")}</g>`;
  ["each step and part", "each input view", "every mode", "light and dark", "1440 and 390 px wide"].forEach((s, i) => {
    const y = 90 + i * 36;
    h += `<g class="af" ${D(i, .3, .12)}>${TICK(34, y - 5)}${T("sc-ts", 56, y, s)}</g>`;
  });
  h += `<g class="ap" ${D(0, .9)}>${k.panel(290, 28, 254, 112, 12)}${T("sc-tb", 306, 54, "Drawings")}
    ${T("sc-ts", 306, 80, "no text on text, across a box")}${T("sc-ts", 306, 98, "edge, on a wire or off the canvas;")}
    ${T("sc-ts", 306, 116, "room for every tab on the map")}</g>`;
  h += `<g class="ap" ${D(0, 1.3)}>${k.panel(290, 160, 254, 112, 12)}${T("sc-tb", 306, 186, "Colours")}
    <rect class="sc-track" x="306" y="204" width="220" height="10" rx="5"/></g>
    <g class="grow" ${D(0, 1.5)}><rect class="sc-bar" x="306" y="204" width="190" height="10" rx="5"/></g>
    <g class="af" ${D(0, 1.6)}><line class="sc-cut" x1="420" y1="198" x2="420" y2="220"/>${T("sc-mono", 400, 238, "4.5 : 1")}
    ${T("sc-ts", 306, 258, "every text pair, both themes")}</g>`;
  h += `<g class="af" ${D(0, 2)}>${T("sc-ts", 16, 306, "ok only when every drawing is clear and every colour pair passes AA.")}</g>`;
  return h;
}

function sceneRepo() {                        // input · what is read from the repository
  const k = kit("in1");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 22, 528, 256, "gold")}${T("sc-mono", 34, 50, "pipeline repository")}
    ${T("sc-ts", 200, 50, "and where each part goes on the page")}</g>`;
  [["main.nf, workflows/", "the map and the tour"], ["nextflow.config", "Run it, Resources"], ["modules/, bin/", "each step's text"],
   ["input schema", "the input views"], ["README.md, docs/", "the intro"], ["a finished run", "the peeks (optional)"]].forEach(([f, s], i) => {
    const y = 90 + i * 30;
    h += `<g class="af" ${D(i, .3, .1)}>${T("sc-mono", 34, y, f)}</g>`;
    h += wire(`M206 ${y - 4} H236`, .5 + i * .1);
    h += `<g class="af" ${D(i, .6, .1)}>${T("sc-ta", 244, y, s)}</g>`;
  });
  h += `<g class="af" ${D(0, 1.6)}>${T("sc-ts", 16, 306, "Read, never changed: the page lives in its own folder.")}</g>`;
  return h;
}

function sceneCore() {                        // input · the framework's core
  const k = kit("in2");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.folder(16, 40, 528, 228, "box")}${T("sc-mono", 32, 66, "framework/")}</g>`;
  [["src/core.js", "draws every section from a page's data"], ["src/core.css", "the shared look, light and dark"], ["src/lib.js", "helpers and the drawing kit"],
   ["design.md", "the rules a page follows"], ["checks/", "check.js, render.mjs"]].forEach(([f, s], i) => {
    const y = 104 + i * 32;
    h += `<g class="af" ${D(i, .3, .1)}>${T("sc-mono", 36, y, f)}${T("sc-ts", 170, y, s)}</g>`;
  });
  h += `<g class="af" ${D(0, 1.2)}>${T("sc-ts", 16, 302, "Shared by every page: a change here is rebuilt and checked everywhere.")}</g>`;
  return h;
}

/* ───────────── Intro: four beats, static ───────────── */
function journeySvg() {
  const PW = 292, PH = 210, X = i => i * 316, k = kit("j");
  let h = `<defs><marker id="jarr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>` + k.defs;
  const beats = [["A pipeline's code", "Its workflows, config, scripts", "and README: read, never changed."],
                 ["Read, then asked", "The agent reads it, then asks you", "what the code can't say."],
                 ["One page folder", "Data and drawings, in a folder", "of the page's own."],
                 ["One page", "Built into one file, checked in", "light and dark, desktop and phone."]];
  beats.forEach(([t, c1, c2], i) => {
    h += `<g><rect class="j-panel" x="${X(i)}" y="0" width="${PW}" height="${PH}" rx="14"/>
      <text class="j-num" x="${X(i) + 16}" y="31">${i + 1}</text><text class="j-title" x="${X(i) + 36}" y="29">${t}</text></g>
      <g><text class="j-cap" x="${X(i) + 4}" y="236">${c1}</text><text class="j-cap" x="${X(i) + 4}" y="254">${c2}</text></g>`;
    if (i < 3) h += `<path class="j-arrow" d="M${X(i) + PW + 4} 110 H${X(i + 1) - 5}" marker-end="url(#jarr)"/>`;
  });
  // 1: a repository
  h += k.folder(40, 62, 212, 120, "gold");
  ["main.nf", "nextflow.config", "modules/  bin/", "README.md"].forEach((f, i) => h += T("sc-mono", 58, 90 + i * 24, f));
  // 2: a question with options, and an answer
  const x2 = 316;
  h += k.panel(x2 + 22, 50, 220, 64, 10) + T("sc-tb", x2 + 36, 74, "Which setup is recommended?")
     + `<rect class="sc-acc" x="${x2 + 36}" y="86" width="74" height="18" rx="5"/>${T("sc-ta", x2 + 44, 99, "option A")}`
     + `<rect class="sc-box" x="${x2 + 118}" y="86" width="74" height="18" rx="5"/>${T("sc-mono", x2 + 126, 99, "option B")}`;
  h += k.panel(x2 + 92, 130, 178, 44, 10, "acc") + T("sc-ta", x2 + 106, 157, "A, as most runs use");
  // 3: a folder of four files
  const x3 = 632;
  h += k.folder(x3 + 22, 58, 248, 128, "box");
  [["page.json", "gold"], ["content.js", "acc"], ["scenes.js", "box"], ["body.html", "box"]].forEach(([f, role], i) => {
    const fx = x3 + 36 + (i % 2) * 116, fy = 74 + Math.floor(i / 2) * 52;
    h += k.file(fx, fy, 106, 42, role) + T("sc-mono-s", fx + 10, fy + 26, f);
  });
  // 4: a page: a map beside a tour card
  const x4 = 948;
  h += k.panel(x4 + 22, 48, 248, 140, 10);
  h += `<rect x="${x4 + 22}" y="48" width="248" height="16" rx="8" style="fill:var(--surface-2)"/>`;
  h += `<path d="M${x4 + 52} 84 V168" style="stroke:var(--accent);stroke-width:2"/>` + [84, 112, 140, 168].map((y, i) =>
    `<circle cx="${x4 + 52}" cy="${y}" r="7" style="fill:${i === 1 ? "var(--accent)" : "var(--surface)"};stroke:var(--accent);stroke-width:1.6"/>` +
    `<rect x="${x4 + 66}" y="${y - 4}" width="44" height="8" rx="4" style="fill:var(--line)"/>`).join("");
  h += `<rect class="sc-acc" x="${x4 + 126}" y="78" width="130" height="96" rx="8"/>
    <rect x="${x4 + 138}" y="90" width="80" height="8" rx="4" style="fill:var(--accent)"/>
    <rect x="${x4 + 138}" y="106" width="104" height="6" rx="3" style="fill:var(--line-2)"/>
    <rect x="${x4 + 138}" y="118" width="92" height="6" rx="3" style="fill:var(--line-2)"/>
    <rect class="sc-box" x="${x4 + 138}" y="132" width="106" height="32" rx="5"/>`;
  return h;
}

/* ───────────── Logo (§11): code in, a page out ─────────────
   Lines of code (grey) beside a page with a map on it: three steps on a line (accent), the last one gold. */
const MOTIF = {code: [[3, 13, 10], [3, 19, 7], [3, 25, 9], [3, 31, 6]], page: [19, 5, 18, 34], line: [25, 12, 32],
               dots: [[25, 12, "pass"], [25, 22, "pass"], [25, 32, "gold"]], labels: [[29.5, 10.8], [29.5, 20.8], [29.5, 30.8]]};
function motifGlyph() {
  const M = MOTIF, [px, py, pw, ph] = M.page;
  return `<svg class="motif" viewBox="0 0 40 44" aria-hidden="true">${M.code.map(([x, y, w]) => `<rect class="mg-in" x="${x}" y="${y}" width="${w}" height="2.8" rx="1.4"/>`).join("")}
    <rect class="mg-op" x="${px}" y="${py}" width="${pw}" height="${ph}" rx="3.5"/><path class="mg-ln" d="M${M.line[0]} ${M.line[1]} V${M.line[2]}"/>
    ${M.dots.map(([x, y, c]) => `<circle class="mg-${c}" cx="${x}" cy="${y}" r="2.6"/>`).join("")}
    ${M.labels.map(([x, y]) => `<rect class="mg-in" x="${x}" y="${y}" width="5" height="2.4" rx="1.2"/>`).join("")}</svg>`;
}
function motifMark() {
  const Pm = "mot", S = 6.6, X = x => 26 + x * S, Y = y => 0 + y * S, M = MOTIF;
  const mix = (a, pa, b) => `color-mix(in srgb, var(--${a}) ${pa}%, var(--${b}))`;
  const st = (o, c) => `<stop offset="${o}" style="stop-color:${c}"/>`;
  const shade = `style="fill:var(--ill-shade);opacity:var(--ill-shade-o)" filter="url(#${Pm}-b)"`;
  let h = `<svg class="motif-mark" viewBox="0 0 320 290" aria-hidden="true"><defs>
    <radialGradient id="${Pm}-a" cx=".36" cy=".32" r=".8">${st(0, mix("accent-2", 60, "ill-hi"))}${st(.55, "var(--accent-2)")}${st(1, "var(--accent)")}</radialGradient>
    <radialGradient id="${Pm}-g" cx=".36" cy=".32" r=".8">${st(0, mix("gold", 55, "ill-hi"))}${st(1, "var(--gold)")}</radialGradient>
    <linearGradient id="${Pm}-p" x1="0" y1="0" x2="0" y2="1">${st(0, "var(--surface)")}${st(1, mix("surface", 88, "line-2"))}</linearGradient>
    <filter id="${Pm}-b" filterUnits="userSpaceOnUse" x="-20" y="-20" width="360" height="330"><feGaussianBlur stdDeviation="2.6"/></filter></defs>`;
  const bar = (x, y, w, hh, d) => `<g class="ap" style="animation-delay:${d}s"><rect x="${f1(X(x))}" y="${f1(Y(y))}" width="${f1(w * S)}" height="${f1(hh * S)}" rx="${f1(hh * S / 2)}" style="fill:${mix("muted", 55, "surface")}"/></g>`;
  M.code.forEach(([x, y, w], i) => h += bar(x, y, w, 2.8, (.05 + i * .07).toFixed(2)));
  const [px, py, pw, ph] = M.page;
  h += `<g class="ap" style="animation-delay:.35s"><rect x="${f1(X(px) + 2)}" y="${f1(Y(py) + 4)}" width="${f1(pw * S)}" height="${f1(ph * S)}" rx="20" ${shade}/>
    <rect x="${f1(X(px))}" y="${f1(Y(py))}" width="${f1(pw * S)}" height="${f1(ph * S)}" rx="20" fill="url(#${Pm}-p)" style="stroke:${mix("muted", 70, "surface")}" stroke-width="2.4"/></g>`;
  h += `<g class="ap" style="animation-delay:.5s"><path d="M${f1(X(M.line[0]))} ${f1(Y(M.line[1]))} V${f1(Y(M.line[2]))}" style="stroke:var(--accent)" stroke-width="5" stroke-linecap="round"/></g>`;
  M.dots.forEach(([x, y, c], i) => {
    const cx = X(x), cy = Y(y), r = 2.6 * S;
    h += `<g class="ap" style="animation-delay:${(.6 + i * .12).toFixed(2)}s"><circle cx="${f1(cx + 1.5)}" cy="${f1(cy + 3)}" r="${f1(r)}" ${shade}/>
      <circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="url(#${Pm}-${c === "gold" ? "g" : "a"})"/>
      <ellipse cx="${f1(cx - r * .36)}" cy="${f1(cy - r * .42)}" rx="${f1(r * .3)}" ry="${f1(r * .15)}" transform="rotate(-35 ${f1(cx - r * .36)} ${f1(cy - r * .42)})" style="fill:var(--ill-hi);opacity:var(--ill-hi-o)"/></g>`;
  });
  M.labels.forEach(([x, y], i) => h += bar(x, y, 5, 2.4, (.7 + i * .12).toFixed(2)));
  return h + `</svg>`;
}
