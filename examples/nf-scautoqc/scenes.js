/* nf-scautoqc: drawings. Scenes (one per step or input, §6), the intro's four beats and the operation motif
   (§11). Built with kit(P) from framework/src/lib.js; scenes that follow the input setup read SETUP (content.js). */

/* Input view · the sample sheet: each row points at one sample's outputs; what is read follows the input setup.
   A source the setup doesn't use stays in its place, faded and dashed, with the reason. */
function sceneSheet() {
  const k = kit("inp");
  const rows = [["sample1", "cell"], ["sample2", "cell"], ["sample3", "nuclei"], ["sample4", "cell"], ["sample5", "nuclei"]];
  let h = ARROW + k.defs + `<g class="ap" ${D(0)}>${k.file(16, 22, 262, 238, "gold")}
    <text class="sc-mono" x="32" y="46">samples.csv</text>
    <text class="sc-ts" x="32" y="72">sampleID</text><text class="sc-ts" x="104" y="72">paths</text><text class="sc-ts" x="186" y="72">cell_or_nuclei</text>
    <rect class="sc-line" x="32" y="80" width="230" height="1"/></g>`;
  rows.forEach(([s, t], i) => {
    const y = 100 + i * 31;
    h += `<g class="af" ${D(i, .35, .14)}><text class="sc-t" x="32" y="${y}">${s}</text>
      <rect class="sc-line" x="104" y="${y - 8}" width="34" height="7" rx="3.5"/>${SETUP.cb ? `<rect class="sc-line" x="142" y="${y - 8}" width="28" height="7" rx="3.5"/>` : ""}
      <text class="${t === "nuclei" ? "sc-ta" : "sc-t"}" x="186" y="${y}">${t}</text></g>`;
  });
  const srcs = [   // aligner and Velocyto outputs are folders; CellBender's and Cell Ranger's are .h5 files
    isSS() ? {y: 22, t: "STARsolo", m: `output/${CONFIG.ss_out}/filtered/`, s: "recommended", shape: "folder"}
           : {y: 22, t: "Cell Ranger", m: "filtered_feature_bc_matrix.h5", s: "not recommended", shape: "file", dash: true},
    isSS() ? {y: 110, t: "Velocyto", m: "output/Velocyto/raw/", s: "an extra", shape: "folder", dash: true}
           : {y: 110, t: "Velocyto", m: "none with Cell Ranger", s: "", shape: "folder", dash: true, off: true},
    SETUP.cb ? {y: 198, t: "CellBender", m: "cellbender.h5", s: "recommended", shape: "file"}
             : {y: 198, t: "CellBender", m: "not given", s: "", shape: "file", dash: true, off: true},
  ];
  srcs.forEach((b, i) => {
    if (!b.off) h += wire(`M278 141 C304 141 304 ${b.y + 31} 330 ${b.y + 31}`, 1.0 + i * .18);
    h += `<g class="ap" ${D(i, 1.2, .18)} ${b.off ? 'opacity=".5"' : ""}>${b.shape === "folder" ? k.folder(332, b.y, 212, 62, "box", {dash: b.dash}) : k.file(332, b.y, 212, 62, "box", {dash: b.dash})}
      <text class="sc-tb" x="346" y="${b.y + 23}">${b.t}</text><text class="sc-ts" x="${b.shape === "file" ? 516 : 530}" y="${b.y + 23}" text-anchor="end">${b.s}</text>
      <text class="${b.off ? "sc-ts" : "sc-mono"}" x="346" y="${b.y + 45}">${b.m}</text></g>`;
  });
  h += `<g class="af" ${D(0, 2.1)}><text class="sc-ts" x="16" y="292">${byS("STARsolo + CellBender is the recommended setup.", "Cell Ranger: no Velocyto, so no spliced counts.")}${SETUP.cb ? "" : " No CellBender: nothing is cleaned."}</text>
    <text class="sc-ts" x="16" y="310">Legacy format: one sample ID per line, plus <tspan class="sc-mono-s">--${byS("ss", "cr")}_prefix</tspan>${SETUP.cb ? ` and <tspan class="sc-mono-s">--cb_prefix</tspan>` : ""}.</text></g>`;
  return h;
}

/* Input views · the three small CSVs: the file, its header and rows, as the code reads them */
function sceneCsv(o) {
  const k = kit("csv" + o.p);
  const fh = 76 + o.rows.length * 30;                          // title, header and every row inside the file
  let h = ARROW + k.defs + `<g class="ap" ${D(0)}>${k.file(16, 22, 360, fh, "gold", {dash: o.dash})}
    <text class="sc-mono" x="32" y="46">${o.file}</text></g>`;
  const X = o.cols;
  h += `<g class="af" ${D(0, .3)}>${o.head.map((c, j) => `<text class="sc-ts" x="${32 + X[j]}" y="74">${c}</text>`).join("")}
    <rect class="sc-line" x="32" y="82" width="326" height="1"/></g>`;
  o.rows.forEach((r, i) => {
    const y = 104 + i * 30;
    h += `<g class="af" ${D(i, .45, .12)}>${r.map((c, j) => `<text class="${c === "" ? "sc-ts" : j ? "sc-mono-s" : "sc-mono"}" x="${32 + X[j]}" y="${y}">${c === "" ? "–" : c}</text>`).join("")}</g>`;
  });
  h += wire(`M376 ${22 + fh / 2} C400 ${22 + fh / 2} 404 ${o.to.y + 27} 428 ${o.to.y + 27}`, 1.2);
  h += `<g class="ap" ${D(0, 1.4)}>${k.panel(430, o.to.y, 114, 54, 10, "box", {dash: o.dash})}
    <text class="sc-tb" x="444" y="${o.to.y + 22}">${o.to.t}</text><text class="sc-mono-s" x="444" y="${o.to.y + 40}">${o.to.s}</text></g>`;
  h += `<g class="af" ${D(0, 1.9)}>${o.cap.map((c, i) => `<text class="sc-ts" x="16" y="${292 + i * 18}">${c}</text>`).join("")}</g>`;
  return h;
}

/* 1 · Gather: what goes in, and the layers that come out, follow the input setup */
function sceneGather() {
  const k = kit("gat"), r = rng(7);
  const grid = (x, y, cls) => { let g = ""; for (let rr = 0; rr < 2; rr++) for (let c = 0; c < 10; c++) {
      const on = r() > .55; g += `<rect x="${x + c * 13}" y="${y + rr * 12}" width="10" height="9" rx="2" class="${on ? cls : "f-line"}" ${on ? "" : 'opacity=".55"'}/>`; } return g; };
  const ins = [
    SETUP.cb ? {t: "CellBender", s: "cleaned counts", cls: "f-acc"} : {t: "CellBender", s: "not given", off: true},
    {t: byS(`STARsolo ${CONFIG.ss_out}`, "Cell Ranger"), s: SETUP.cb ? "uncorrected counts" : "filtered counts", cls: "f-ink"},
    isSS() ? {t: "Velocyto", s: "spliced · unspliced", cls: "f-gold"} : {t: "Velocyto", s: "none with Cell Ranger", off: true},
  ];
  let h = ARROW + k.defs;
  ins.forEach((b, i) => {
    const y = 16 + i * 86;
    h += `<g class="ap" ${D(i, 0, .18)} ${b.off ? 'opacity=".5"' : ""}>${k.panel(16, y, 168, 74, 10, "box", {dash: b.off})}
      <text class="sc-tb" x="30" y="${y + 21}">${b.t}</text><text class="sc-ts" x="30" y="${y + 36}">${b.s}</text>
      ${b.off ? "" : grid(30, y + 44, b.cls)}</g>`;
  });
  const from = byS("STARsolo", "Cell Ranger");
  const layers = [
    ["X", SETUP.cb ? "from CellBender" : `from ${from}, filtered`],
    ["raw", SETUP.cb ? `${from}, before cleaning` : "a copy of X"],
    ...["spliced", "unspliced", "ambiguous"].map(n => [n, isSS() ? "Velocyto" : "not made", !isSS()]),
  ];
  h += `<g class="ap" ${D(0, .7)}>${k.file(314, 16, 230, 250, "acc")}
    <text class="sc-mono" x="330" y="40">sample1.…filtered.h5ad</text></g>`;
  layers.forEach(([n, s, off], i) => {
    const y = 54 + i * 41;
    h += `<g class="ap" ${D(i, 1.3, .14)} ${off ? 'opacity=".5"' : ""}>${k.panel(330, y, 198, 32, 7, "box", {flat: true, dash: off})}
      <text class="${off ? "sc-ts" : "sc-mono"}" x="342" y="${y + 20}">${n}</text><text class="sc-ts" x="516" y="${y + 20}" text-anchor="end">${s}</text></g>`;
  });
  if (SETUP.cb) h += wire("M184 53 C250 53 260 70 328 70", 1.0);
  h += wire(SETUP.cb ? "M184 139 C250 139 260 111 328 111" : "M184 139 C250 139 260 70 328 70", 1.1);
  if (!SETUP.cb) h += wire("M184 139 C250 139 260 111 328 111", 1.15);
  if (isSS()) h += wire("M184 225 C250 225 260 193 328 193", 1.2);
  h += `<g class="af" ${D(0, 2.3)}><text class="sc-ts" x="16" y="296">${SETUP.cb
      ? "Barcodes and genes are matched by name across the inputs; which"
      : "Without CellBender, X and raw hold the same counts, so nothing"}</text>
    <text class="sc-ts" x="16" y="312">${SETUP.cb
      ? `barcodes count as cells depends on <tspan class="sc-mono-s">--gather_mode</tspan> (see the rule below).`
      : `counts as removed: <tspan class="sc-mono-s">percent_soup</tspan> will be 0 for every cell.`}</text></g>`;
  return h;
}

/* 2 · QC metrics */
function sceneMetrics() {
  const k = kit("met"), r = rng(11);
  let h = k.defs;
  const DX = 106, DY = 122, DR = 80, CX = 112, CY = 120, CR = 42;
  h += `<g class="ap" ${D(0)}>${k.droplet(DX, DY, DR)}</g>`;
  h += `<g class="ap" ${D(0, .25)}>${k.cell(CX, CY, CR, 1, 4)}
    ${k.mito(90, 136, 30)}${k.mito(96, 98, -35, .9)}${k.mito(139, 141, 25)}</g>`;
  const mitoAt = [[90, 136], [96, 98], [139, 141]], nuc = [CX + CR * .14, CY - CR * .1];
  let inside = "", soup = "", n = 0, tries = 0;
  while (n < 18 && tries++ < 600) {                         // the cell's own RNA: clear of nucleus and mitochondria
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (CR - 7), x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d;
    if (Math.hypot(x - nuc[0], y - nuc[1]) < CR * .42 + 7 || mitoAt.some(([mx, my]) => Math.hypot(x - mx, y - my) < 12)) continue;
    inside += `<path class="af" ${D(n, .55, .03)} d="${squiggle(x, y, r() * Math.PI, 9, 1.4)}" fill="none" stroke="var(--accent)" stroke-width="1.4" stroke-linecap="round"/>`; n++;
  }
  const soupAt = [[176, 150, .4]]; tries = 0;
  while (soupAt.length < 14 && tries++ < 600) {             // ambient "soup" RNA: in the droplet, outside the cell
    const a = r() * Math.PI * 2, d = CR + 10 + r() * 24, x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d;
    if (Math.hypot(x - DX, y - DY) > DR - 9 || Math.hypot(x - 70, y - 86) < 14 || soupAt.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 13)) continue;
    soupAt.push([x, y, r() * Math.PI]);
  }
  soupAt.forEach(([x, y, a], i) => { soup += `<path class="af" ${D(i, .85, .03)} d="${squiggle(x, y, a, 9, 1.4)}" fill="none" stroke="var(--muted)" stroke-width="1.3" stroke-linecap="round"/>`; });
  h += inside + soup;
  h += `<g class="af" ${D(0, 1.1)}><text class="sc-ts" x="104" y="224" text-anchor="middle">one droplet = one cell barcode</text>
    <text class="sc-ts" x="104" y="240" text-anchor="middle">grey squiggles: ambient "soup" RNA</text></g>`;
  // the input setup decides two of them: no CellBender → percent_soup is 0; Cell Ranger → no percent_spliced
  const m = [["log1p_n_counts", .76], ["log1p_n_genes", .7], ["percent_mito", .14], ["percent_ribo", .32],
             ["percent_hb", .04], ["percent_top50", .42], ["percent_soup", SETUP.cb ? .18 : 0, SETUP.cb ? "" : "0 for every cell"],
             ["percent_spliced", .78, isSS() ? "" : "not measured", !isSS()]];
  h += `<text class="sc-ts af" ${D(0, .6)} x="236" y="28">${isSS() ? 8 : 7} QC metrics, per cell</text>`;
  m.forEach(([nm, v, note, off], i) => {
    const y = 46 + i * 34, w = Math.max(10, 170 * v);
    h += `<g class="af" ${D(i, .7, .13)} ${off ? 'opacity=".5"' : ""}><text class="${off ? "sc-ts" : "sc-mono"}" x="236" y="${y + 9}">${nm}</text>
        ${note ? `<text class="sc-ts" x="542" y="${y + 9}" text-anchor="end">${note}</text>` : `<rect x="372" y="${y}" width="170" height="10" rx="5" style="fill:var(--line)"/>
        <rect x="372.5" y="${y + .5}" width="169" height="3" rx="1.5" style="fill:var(--ill-shade);opacity:calc(var(--ill-shade-o) * .5)"/>`}</g>
      ${note ? "" : `<rect class="grow" ${D(i, .85, .13)} x="372" y="${y}" width="${f1(w)}" height="10" rx="5" fill="${k.url("bar")}"/>`}`;
  });
  // read the metrics off the droplet: a mitochondrion → percent_mito, the soup → percent_soup
  h += `<g class="af" ${D(0, 1.9)}><path class="il-lead ad" style="animation-delay:1.9s" d="M146 139 C180 130 196 119 228 119"/>
      <circle cx="146" cy="139" r="2" style="fill:var(--ink-2)"/><circle cx="229" cy="119" r="2" style="fill:var(--ink-2)"/></g>
    <g class="af" ${D(0, 2.05)}><path class="il-lead ad" style="animation-delay:2.05s" d="M182 152 C214 160 204 255 228 255"/>
      <circle cx="182" cy="152" r="2" style="fill:var(--ink-2)"/><circle cx="229" cy="255" r="2" style="fill:var(--ink-2)"/></g>`;
  h += `<g class="ap" ${D(0, 2.4)}>${k.panel(16, 256, 186, 54, 10, "gold")}
    <text class="sc-tg" x="30" y="277">CellTypist (optional)</text><text class="sc-mono" x="30" y="296">megagut_pred → label</text>
    <path d="M172 272 h13 l8 8 l-8 8 h-13 z" style="fill:var(--surface);stroke:var(--gold)" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M176.5 280 h0" style="stroke:var(--gold)" stroke-width="3" stroke-linecap="round"/></g>`;
  return h;
}

/* 3 · QC decision */
function sceneDecide() {
  const k = kit("dec");
  let h = ARROW + k.defs + `<text class="sc-tb af" ${D(0)} x="18" y="26">Per-sample cutoff from a GMM</text>`;
  const f = i => 46 * Math.exp(-((i - 4) ** 2) / 5) + 92 * Math.exp(-((i - 15) ** 2) / 12);
  const cut = 8.5;
  for (let i = 0; i < 22; i++) {
    const hh = Math.max(3, f(i));
    h += `<rect class="growy" ${D(i, .15, .03)} x="${24 + i * 11}" y="${150 - hh}" width="9" height="${hh}" rx="2" fill="${k.url(i < cut ? "barW" : "barV")}"/>`;
  }
  let p1 = "", p2 = "";
  for (let i = 0; i <= 22; i += .25) {
    const x = (28.5 + i * 11).toFixed(1);
    p1 += `${i ? "L" : "M"}${x} ${(148 - 50 * Math.exp(-((i - 4) ** 2) / 5)).toFixed(1)} `;
    p2 += `${i ? "L" : "M"}${x} ${(148 - 98 * Math.exp(-((i - 15) ** 2) / 12)).toFixed(1)} `;
  }
  h += `<path class="sc-curve ad" style="animation-delay:.9s" d="${p1}"/><path class="sc-curve ad" style="animation-delay:1.05s" d="${p2}"/>`;
  const cx = 24 + cut * 11;
  h += `<g class="af" ${D(0, 1.6)}><path class="sc-cut" d="M${cx} 36 L${cx} 154"/><text class="sc-ta" x="${cx + 6}" y="46">cutoff</text></g>
    <path class="sc-axis" d="M20 151 L270 151"/><text class="sc-ts" x="20" y="168">log n_counts →</text>
    <text class="sc-tw af" ${D(0, 1.7)} x="28" y="186">! too few counts</text><text class="sc-ta af" ${D(0, 1.7)} x="170" y="186">✓ pass</text>`;

  h += `<text class="sc-tb af" ${D(0, .3)} x="306" y="26">Then a vote per QC cluster</text>`;
  const cl = [{x: 342, pass: 9, ok: true}, {x: 430, pass: 3, ok: false}, {x: 515, pass: 6, ok: true}];
  const r = rng(3);
  cl.forEach((c, j) => {
    h += `<g class="ap" ${D(j, .5, .2)}>${k.disc(c.x, 92, 36, c.ok ? "box" : "warn")}`;
    for (let q = 0; q < 10; q++) {
      const a = q / 10 * Math.PI * 2 + r() * .4, d = 12 + r() * 14, x = c.x + Math.cos(a) * d, y = 92 + Math.sin(a) * d;
      h += q < c.pass ? k.dot(x, y, 3.6) : `<circle class="f-warn" cx="${f1(x)}" cy="${f1(y)}" r="3.6"/>`;
    }
    h += `</g><text class="${c.ok ? "sc-ta" : "sc-tw"} af" ${D(j, 1.4, .2)} x="${c.x}" y="146" text-anchor="middle">${c.pass * 10}% ${c.ok ? "✓ keep" : "✗ drop"}</text>`;
  });
  h += `<text class="sc-ts af" ${D(0, 1.9)} x="306" y="170">keep a cluster if ≥ 50 % of its cells pass</text>`;

  h += `<text class="sc-t af" ${D(0, 2.0)} x="18" y="222">original mode repeats this for 3 mito upper bounds:</text>`;
  ["≤ 20 %", "≤ 50 %", "≤ 80 %"].forEach((t, i) => {
    h += `<g class="ap" ${D(i, 2.15, .22)}>${k.panel(18 + i * 104, 236, 86, 32, 16)}
      <text class="sc-mono" x="${61 + i * 104}" y="256" text-anchor="middle">mito ${t}</text></g>`;
    if (i < 2) h += `<text class="sc-ts af" ${D(i, 2.3, .22)} x="${108 + i * 104}" y="256" text-anchor="middle">→</text>`;
  });
  h += `<g class="ap" ${D(0, 2.85)}>${k.panel(342, 226, 202, 54, 10, "acc")}
    <text class="sc-mono" x="356" y="248">pass_auto_filter = 20</text><text class="sc-ts" x="356" y="266">strictest window this cell passes</text></g>
    <text class="sc-ts af" ${D(0, 3)} x="18" y="306">Cutoffs are learned from each sample's own data, inside fixed outer bounds.</text>`;
  return h;
}

/* 4 · Doublets */
function sceneDoublets() {
  const k = kit("dbl");
  let h = ARROW + k.defs;
  [[58, 70, 33, 1, 3], [144, 72, 34, 2, 5], [60, 156, 34, 1, 8]].forEach(([x, y, r, t, s], i) => {
    h += `<g class="ap" ${D(i, 0, .14)}>${k.droplet(x, y, r)}${k.cell(x - 2, y - 4, 13, t, s, {rot: .4})}${k.barcode(x - 7, y + 17)}</g>`;
  });
  const dx = 146, dy = 158;
  h += `<g class="ap" ${D(3, 0, .14)}>${k.droplet(dx, dy, 37, {gold: true})}
    ${k.cell(dx - 11, dy - 9, 12, 1, 12)}${k.cell(dx + 11, dy + 4, 11.5, 2, 13, {rot: .35})}${k.barcode(dx - 7, dy + 21)}</g>`;
  h += `<g class="af" ${D(0, .7)}><text class="sc-tg" x="144" y="215" text-anchor="middle">! two cells, one barcode</text>
    <text class="sc-ts" x="16" y="240">A doublet looks like a hybrid of</text><text class="sc-ts" x="16" y="256">two cell types:</text>
    ${k.cell(108, 252, 6, 1, 31)}${k.cell(126, 252, 6, 2, 32)}</g>`;

  h += `<g class="ap" ${D(0, 1.0)}>${k.panel(212, 36, 136, 160, 12, "box")}
    <text class="sc-tb" x="280" y="58" text-anchor="middle">Scrublet</text>
    <text class="sc-ts" x="280" y="75" text-anchor="middle">makes fake doublets</text>
    ${k.cell(254, 104, 10, 1, 21)}<text class="sc-t" x="280" y="109" text-anchor="middle">+</text>${k.cell(306, 104, 10, 2, 22)}
    <path class="il-arr" d="M280 120 V134" marker-end="url(#sarr)"/>
    ${k.droplet(280, 164, 23, {gold: true, dash: true})}${k.cell(271, 158, 8.5, 1, 23)}${k.cell(290, 170, 8, 2, 24, {rot: .5})}</g>`;
  h += wire("M348 116 L374 116", 1.5);

  const x0 = 384, w = 154, X = v => x0 + v * w;
  h += `<g class="af" ${D(0, 1.7)}><text class="sc-mono" x="${x0}" y="54">scrublet_score</text>
    <text class="sc-ts" x="${x0}" y="71">similarity to the fakes</text>
    <path d="M${f1(X(.3))} 86 H${x0 + w} V150 H${f1(X(.3))} Z" fill="${k.url("zone")}"/>
    <path class="sc-axis" d="M${x0} 150 L${x0 + w} 150"/>
    <path class="sc-axis" d="M${x0} 150 V154 M${f1(X(.3))} 150 V154 M${x0 + w} 150 V154"/>
    <text class="sc-ts" x="${x0}" y="168" text-anchor="middle">0</text><text class="sc-ts" x="${f1(X(.3))}" y="168" text-anchor="middle">0.3</text><text class="sc-ts" x="${x0 + w}" y="168" text-anchor="middle">1</text>
    <path class="sc-cut" d="M${f1(X(.3))} 84 L${f1(X(.3))} 154"/></g>`;
  let i = 0;
  [2, 4, 5, 4, 3, 1].forEach((c, j) => { for (let q = 0; q < c; q++, i++)    // real cells stack up below 0.3
    h += `<g class="af" ${D(i, 2.0, .025)}>${k.dot(390 + j * 7, 144 - q * 7)}</g>`; });
  h += `<g class="ap" ${D(0, 2.6)}>${k.dot(X(.62) - 3.5, 142, 4.4, true)}${k.dot(X(.62) + 3.5, 138, 4.4, true)}<text class="sc-tg" x="${f1(X(.62) + 12)}" y="128">! 0.62</text></g>
    <text class="sc-ta af" ${D(0, 2.7)} x="${f1(X(.3) + 6)}" y="102">&gt; 0.3: doublet</text>
    <g class="af" ${D(0, 2.7)}>${k.dot(388, 186, 3)}<text class="sc-ts" x="396" y="190">one real cell</text></g>`;

  h += `<g class="ap" ${D(0, 2.2)}>${k.file(218, 222, 326, 50, "acc")}
    <text class="sc-mono" x="234" y="251">3_doublet_scores/sample1_scrublet.csv</text></g>
    <text class="sc-ts af" ${D(0, 2.8)} x="218" y="298">Scores only: nothing is removed at this step.</text>`;
  return h;
}

/* 5 · Pool */
function scenePool() {
  const k = kit("pool");
  const s = [["sample1", "cell"], ["sample2", "cell"], ["sample3", "nuclei"], ["sample4", "cell"], ["sample5", "nuclei"]];
  let h = ARROW + k.defs;
  s.forEach(([n, t], i) => {
    const y = 16 + i * 52;
    h += `<g class="ap" ${D(i, 0, .12)}>${k.file(16, y, 150, 42, "box")}
      <text class="sc-tb" x="30" y="${y + 18}">${n}</text><text class="sc-ts" x="30" y="${y + 33}">${t}</text><text class="sc-mono-s" x="156" y="${y + 33}" text-anchor="end">_postqc.h5ad</text></g>`;
    h += wire(`M166 ${y + 21} C230 ${y + 21} 230 140 296 140`, .7 + i * .06);
  });
  h += `<g class="ap" ${D(0, 1.2)}>${k.file(298, 24, 246, 216, "acc")}
    <text class="sc-mono" x="312" y="46">scautoqc_pooled0.h5ad</text>
    <text class="sc-ts" x="312" y="70">barcode</text><text class="sc-ts" x="430" y="70">sampleID</text><text class="sc-ts" x="496" y="70">type</text>
    <rect class="sc-line" x="312" y="78" width="218" height="1"/></g>`;
  const rows = [["AAACCTG…-sample1", "sample1", "cell"], ["AAAGATG…-sample1", "sample1", "cell"], ["ACGTTCA…-sample2", "sample2", "cell"],
                ["CATGCAA…-sample3", "sample3", "nuclei"], ["GTCAAGT…-sample4", "sample4", "cell"], ["TTGCAGC…-sample5", "sample5", "nuclei"]];
  rows.forEach(([b, sid, t], i) => {
    const y = 98 + i * 23;
    h += `<g class="af" ${D(i, 1.6, .12)}><text class="sc-mono-s" x="312" y="${y}">${b}</text>
      <text class="sc-mono-s" x="430" y="${y}">${sid}</text><text class="sc-mono-s" x="496" y="${y}">${t}</text></g>`;
  });
  h += `<g class="ap" ${D(0, 2.5)}>${k.file(298, 254, 246, 56, "gold")}
    <text class="sc-mono" x="312" y="276">qc_thresholds.csv</text><text class="sc-ts" x="312" y="294">GMM cutoffs: one row per sample × metric</text></g>
    <g class="af" ${D(0, 2.7)}><text class="sc-ts" x="16" y="296">The sample ID is appended to each</text><text class="sc-ts" x="16" y="311">barcode, so barcodes stay unique.</text></g>`;
  return h;
}

/* 6 · Finalize */
function sceneFinalize() {
  const k = kit("fin");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 20, 160, 50, "gold")}
      <text class="sc-mono" x="30" y="41">metadata.csv</text><text class="sc-ts" x="30" y="58">optional, joined by sampleID</text></g>
    <g class="ap" ${D(1)}>${k.panel(16, 112, 160, 56, 10)}
      <text class="sc-tb" x="30" y="135">pooled object</text><text class="sc-ts" x="30" y="152">+ cc / ig / tcr gene flags</text></g>
    <g class="ap" ${D(2)}>${k.file(16, 210, 160, 50, "box")}
      <text class="sc-mono" x="30" y="231">*_scrublet.csv</text><text class="sc-ts" x="30" y="248">joined by barcode</text></g>`;
  h += wire("M96 70 L96 110", .5) + wire("M96 210 L96 170", .6);
  h += `<g class="af" ${D(0, .9)}><text class="sc-ts" x="16" y="286">adds flags:</text>
    <text class="sc-mono-s" x="16" y="302">doublet</text><text class="sc-mono-s" x="16" y="316">stringent_doublet</text></g>`;

  const vals = [.82, .74, .9, .06, .68], base = 196, H = 130;
  h += `<text class="sc-tb af" ${D(0, .8)} x="214" y="34">Share of cells passing, per sample</text>
    <text class="sc-ts af" ${D(0, .8)} x="214" y="50">passQC_frac80 (mito ≤ 80 %)</text>
    <path class="sc-axis" d="M214 ${base} L544 ${base}"/>`;
  vals.forEach((v, i) => {
    const x = 232 + i * 62, hh = Math.max(4, v * H), bad = v < .1;
    h += `<rect class="growy" ${D(i, 1.0, .1)} x="${x}" y="${base - hh}" width="36" height="${hh}" rx="3" fill="${k.url(bad ? "barW" : "barV")}"/>
      <text class="sc-ts af" ${D(i, 1.0, .1)} x="${x + 18}" y="${base + 15}" text-anchor="middle">sample${i + 1}</text>`;
    if (bad) h += `<text class="sc-tw af" ${D(0, 1.8)} x="${x + 18}" y="${base - 20}" text-anchor="middle">!</text>`;
  });
  const y10 = base - .1 * H;
  h += `<g class="af" ${D(0, 1.7)}><path class="sc-cut" d="M214 ${y10} L544 ${y10}"/><text class="sc-ta" x="544" y="${y10 - 5}" text-anchor="end">0.1</text></g>
    <text class="sc-tw af" ${D(0, 2.0)} x="214" y="232">! sample4: &lt; 10 % and &lt; 100 cells pass → sample dropped</text>`;
  h += `<g class="ap" ${D(0, 2.3)}>${k.file(214, 254, 152, 54, "box")}
      <text class="sc-mono-s" x="226" y="276">scautoqc_pooled.h5ad</text><text class="sc-ts" x="226" y="294">every cell, every flag</text></g>
    <g class="ap" ${D(1, 2.3, .2)}>${k.file(374, 254, 170, 54, "acc")}
      <text class="sc-mono-s" x="384" y="276">…_pooled_filtered.h5ad</text><text class="sc-ts" x="384" y="294">only cells that pass</text></g>`;
  return h;
}

/* 7 · Integrate */
function sceneIntegrate() {
  const k = kit("int"), r = rng(21);
  const fills = ["var(--accent)", "var(--gold)", "var(--ink-2)"];
  const mark = (b, x, y, op = .92) => {              // one cell; shape and colour = its sample
    const F = `fill="${fills[b]}" fill-opacity="${op}" style="stroke:var(--surface)" stroke-width=".7"`;
    return b === 0 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="2.9" ${F}/>`
      : b === 1 ? `<rect x="${f1(x - 2.6)}" y="${f1(y - 2.6)}" width="5.2" height="5.2" ${F}/>`
      : `<path d="M${f1(x)} ${f1(y - 3.5)} L${f1(x + 3.5)} ${f1(y)} L${f1(x)} ${f1(y + 3.5)} L${f1(x - 3.5)} ${f1(y)} z" ${F}/>`;
  };
  const avoid = [];                                      // label boxes and the axis glyph: keep points off them
  const ok = (x, y, px) => x > px + 9 && x < px + 184 - 9 && y > 49 && y < 239 && !avoid.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  const lobe = ([cx, cy, sx, sy, rot], n, px, pick) => {
    const c = Math.cos(rot), s = Math.sin(rot), out = []; let t = 0;
    while (out.length < n && t++ < 400) { const u = gauss(r) * sx, v = gauss(r) * sy, x = cx + u * c - v * s, y = cy + u * s + v * c; if (ok(x, y, px)) out.push([pick(), x, y]); }
    return out;
  };
  const cloud = ([cx, cy, sx, sy, rot], g) => `<ellipse cx="${cx}" cy="${cy}" rx="${f1(sx * 2.9)}" ry="${f1(sy * 2.9)}" transform="rotate(${f1(rot * 57.3)} ${cx} ${cy})" fill="${k.url(g)}"/>`;
  const axisGlyph = px => `<path class="il-ax" d="M${px + 12} 222 V238 H${px + 28} M${px + 9.5} 225 L${px + 12} 222 L${px + 14.5} 225 M${px + 25} 235.5 L${px + 28} 238 L${px + 25} 240.5"/>`;

  let h = ARROW + k.defs;
  // before: each sample is its own island (two lobes: its two cell types)
  avoid.push([20, 214, 40, 246]);
  h += `<g class="ap" ${D(0)}>${k.panel(16, 40, 184, 208, 12, "box")}${axisGlyph(16)}</g>
    <text class="sc-tb af" ${D(0, .1)} x="16" y="28">Before: grouped by sample</text>`;
  const before = [[[56, 84, 11, 6.5, .5], [86, 110, 10, 6, .9]],
                  [[140, 104, 10, 6.5, -.4], [162, 138, 11, 6, .25]],
                  [[64, 186, 11, 6.5, -.3], [100, 204, 10, 6, .4]]];
  h += `<g class="af" ${D(0, .2)}>${before.flatMap((ls, b) => ls.map(L => cloud(L, "cl" + b))).join("")}</g>`;
  before.forEach((ls, b) => {
    const pts = ls.flatMap(L => lobe(L, 24, 16, () => b));
    h += `<g class="af" ${D(b, .35, .17)}>${pts.map(([bb, x, y]) => mark(bb, x, y)).join("")}</g>`;
  });

  // middle: HVGs from both, then scVI squeezes each cell into 20 numbers
  h += `<g class="ap" ${D(0, 1.0)}>
    <circle cx="261" cy="74" r="28" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="1.1" fill-opacity=".85"/>
    <circle cx="299" cy="74" r="28" style="fill:var(--gold-soft);stroke:var(--gold)" stroke-width="1.1" fill-opacity=".75"/>
    <text class="sc-ts" style="font-size:11px" x="253" y="78" text-anchor="middle">cell</text><text class="sc-ts" style="font-size:11px" x="308" y="78" text-anchor="middle">nuclei</text>
    <text class="sc-ts" x="280" y="116" text-anchor="middle">HVGs: union of both</text></g>
    <path class="ad" style="animation-delay:1.2s;fill:none;stroke:var(--accent)" stroke-width="1.6" d="M280 53.4 A28 28 0 1 0 280 94.6 A28 28 0 1 0 280 53.4"/>`;
  let genes = "", lat = "";
  for (let j = 0; j < 14; j++) genes += `<rect x="234" y="${155 + j * 4}" width="9" height="3" rx="1" style="fill:var(--ink-2)" opacity="${f1(.2 + r() * .65)}"/>`;
  for (let j = 0; j < 20; j++) lat += `<rect x="304" y="${f1(164 + j * 2.05)}" width="11" height="1.6" style="fill:var(--accent)" opacity="${f1(.3 + r() * .7)}"/>`;
  h += `<g class="ap" ${D(1, 1.0, .25)}>${k.panel(218, 128, 124, 110, 10, "acc")}
    <text class="sc-tb" x="280" y="147" text-anchor="middle">scVI</text>
    <text class="sc-ts" x="280" y="229" text-anchor="middle">20-D latent space</text></g>
    <g class="af" ${D(0, 1.45)}>${genes}</g>
    <g class="af" ${D(0, 1.6)}><path d="M248 155 L298 166 L298 202 L248 213 Z" fill="${k.url("funnel")}" style="stroke:var(--accent)" stroke-width=".9" stroke-opacity=".6"/></g>
    <g class="growy" ${D(0, 1.75)}>${lat}</g>`;
  h += wire("M200 183 L216 183", 1.3) + wire("M342 183 L358 183", 1.85);

  // after: two biology clusters, every sample mixed into both
  avoid.length = 0; avoid.push([424, 58, 492, 77], [466, 224, 534, 243], [364, 214, 384, 246]);
  h += `<g class="ap" ${D(0, 1.9)}>${k.panel(360, 40, 184, 208, 12, "box")}${axisGlyph(360)}</g>
    <text class="sc-tb af" ${D(0, 1.9)} x="360" y="28">After: grouped by biology</text>`;
  const after = [[[404, 106, 12, 7.5, .25], [428, 126, 11, 7, .9]], [[484, 172, 11, 7, -.35], [504, 194, 10, 6.5, .55]]];
  h += `<g class="af" ${D(0, 2.0)}>${after.flatMap(ls => ls.map(L => cloud(L, "clN"))).join("")}</g>`;
  after.forEach((ls, t) => {
    const pts = ls.flatMap(L => lobe(L, 36, 360, () => Math.floor(r() * 3)));
    for (let a = pts.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [pts[a], pts[b]] = [pts[b], pts[a]]; }
    h += `<g class="af" ${D(t, 2.15, .2)}>${pts.map(([bb, x, y]) => mark(bb, x, y)).join("")}</g>`;
  });
  h += `<g class="af" ${D(0, 2.6)}><text class="sc-ts" x="428" y="70">cell type A</text><text class="sc-ts" x="470" y="236">cell type B</text></g>`;

  h += `<g class="af" ${D(0, .6)}>${mark(0, 22, 272, 1)}<text class="sc-ts" x="32" y="276">sample1</text>
    ${mark(1, 92, 272, 1)}<text class="sc-ts" x="102" y="276">sample2</text>
    ${mark(2, 162, 272, 1)}<text class="sc-ts" x="172" y="276">sample3</text>
    <text class="sc-ts" x="16" y="300"><tspan class="sc-mono-s">batch_key = sampleID</tspan> · also corrects for <tspan class="sc-mono-s">log1p_n_counts</tspan>, <tspan class="sc-mono-s">percent_mito</tspan></text>
    <text class="sc-ts" x="16" y="316">Trained without stringent doublets and cell-cycle genes.</text></g>`;
  return h;
}

/* 8 · Subset mode */
function sceneSubset() {
  const k = kit("sub"), r = rng(5);
  let h = ARROW + k.defs + `<g class="ap" ${D(0)}>${k.folder(16, 22, 178, 58, "gold")}
      <text class="sc-tb" x="30" y="44">Cell Ranger</text><text class="sc-mono-s" x="30" y="64">filtered_feature_bc_matrix</text></g>
    <g class="ap" ${D(1, 0, .2)}>${k.file(16, 104, 178, 112, "box")}
      <text class="sc-mono" x="30" y="126">--limits_csv</text>
      <text class="sc-mono-s" x="30" y="152">n_counts     ≤ 100000</text>
      <text class="sc-mono-s" x="30" y="174">n_genes      ≥ 500</text>
      <text class="sc-mono-s" x="30" y="196">percent_mito ≤ 20</text></g>`;
  h += wire("M194 120 L222 120", .6);
  // scatter: x = log n_counts, y = n_genes
  const X0 = 236, X1 = 540, Y0 = 220, Y1 = 30, cutY = 172, cutX = 506;
  h += `<g class="af" ${D(0, .5)}><path class="sc-axis" d="M${X0} ${Y1} L${X0} ${Y0} L${X1} ${Y0}"/>
    <text class="sc-ts" x="${X1}" y="${Y0 + 16}" text-anchor="end">n_counts (log) →</text>
    <text class="sc-ts" x="${X0 + 6}" y="${Y1 + 4}">n_genes ↑</text></g>
    <path class="af" ${D(0, 1.4)} d="M${X0 + 1} ${Y1 + 10} H${cutX} V${cutY} H${X0 + 1} Z" fill="${k.url("panelA")}" opacity=".8"/>`;
  for (let i = 0; i < 70; i++) {
    const t = r(), x = X0 + 8 + t * (X1 - X0 - 14), y = Y0 - 12 - t * 150 + gauss(r) * 14;
    const keep = y < cutY && x < cutX, cy = Math.max(Y1 + 4, Math.min(Y0 - 4, y));
    h += `<g class="af" ${D(i, .7, .012)}>${keep ? k.dot(x, cy, 3) : `<circle class="f-muted" cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="3" opacity=".45"/>`}</g>`;
  }
  h += `<g class="af" ${D(0, 1.6)}><path class="sc-cut" d="M${X0} ${cutY} L${X1} ${cutY}"/><text class="sc-ta" x="${cutX - 6}" y="${cutY + 16}" text-anchor="end">n_genes ≥ 500</text>
    <path class="sc-cut" d="M${cutX} ${Y1} L${cutX} ${Y0}"/><text class="sc-ta" x="${cutX - 4}" y="${Y1 + 4}" text-anchor="end">≤ 100000</text></g>`;
  h += `<g class="ap" ${D(0, 2.2)}>${k.panel(16, 250, 528, 62, 10)}
    <text class="sc-mono" x="30" y="274">FINALIZE_QC_BASIC</text>
    <text class="sc-ts" x="190" y="274">adds metadata and Scrublet scores, removes no cells or samples</text>
    <text class="sc-mono-s" x="190" y="296">→ scautoqc_pooled_basic.h5ad</text></g>`;
  return h;
}

/* ───────────── Intro: one sample's cells in four beats (static: the hero motif is the only load animation) ───────────── */
function journeySvg() {
  const PW = 292, PH = 210, X = i => i * 316, r = rng(9);
  let h = `<defs><marker id="jarr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>`;
  const beats = [["Your samples", "Thousands of droplets per sample: most hold", "one cell; some are empty, broken or doubled."],
                 ["QC, per sample", "Cutoffs learned from this sample's own data;", "whole clusters of cells are kept or dropped."],
                 ["Pool", "Every sample stacked into one object; a sample", "where almost nothing passed is dropped."],
                 ["Integrate", "scVI removes the sample effect, so cells", "group by cell type, not by sample."]];
  beats.forEach(([t, c1, c2], i) => {
    h += `<g><rect class="j-panel" x="${X(i)}" y="0" width="${PW}" height="${PH}" rx="14"/>
      <text class="j-num" x="${X(i) + 16}" y="31">${i + 1}</text><text class="j-title" x="${X(i) + 36}" y="29">${t}</text></g>
      <g><text class="j-cap" x="${X(i) + 4}" y="236">${c1}</text><text class="j-cap" x="${X(i) + 4}" y="254">${c2}</text></g>`;
    if (i < 3) h += `<path class="j-arrow" d="M${X(i) + PW + 4} 110 H${X(i + 1) - 5}" marker-end="url(#jarr)"/>`;
  });
  const cell = (x, y, s = 1) => `<circle class="j-cell" cx="${x}" cy="${y}" r="${9 * s}"/><circle class="j-nuc" cx="${x + 1.5 * s}" cy="${y - 1 * s}" r="${3.4 * s}"/>`;
  const soup = (x, y) => [[-8, -6], [6, -9], [9, 5], [-5, 9], [0, 1]].map(([a, b]) => `<circle class="j-soup" cx="${x + a}" cy="${y + b}" r="1.7"/>`).join("");
  // 1 · droplets: c = one cell, e = empty (soup only), d = doublet, b = broken cell
  ["c", "c", "e", "c", "d", "c", "c", "b", "c", "e", "c", "c"].forEach((k, j) => {
    const x = X(0) + 52 + (j % 4) * 62, y = 78 + Math.floor(j / 4) * 48;
    let g = `<circle class="${k === "d" ? "j-dbl" : "j-drop"}" cx="${x}" cy="${y}" r="20"/>`;
    if (k === "c") g += cell(x, y);
    if (k === "e") g += soup(x, y);
    if (k === "d") g += cell(x - 6, y - 3, .8) + cell(x + 7, y + 5, .8);
    if (k === "b") g += `<circle class="j-bad" cx="${x}" cy="${y}" r="8"/>` + soup(x, y);
    h += `<g>${g}</g>`;
  });
  // 2 · QC: a kept cluster, a dropped cluster, a flagged doublet
  const x1 = X(1);
  h += `<g><circle class="j-ring keep" cx="${x1 + 78}" cy="108" r="44"/>`;
  [[-18, -16], [8, -22], [22, -2], [-4, 2], [-22, 10], [10, 20], [-6, 24]].forEach(([a, b]) => h += cell(x1 + 78 + a, 108 + b, .72));
  h += `</g><text class="j-ta" x="${x1 + 78}" y="170" text-anchor="middle">✓ cluster kept</text>`;
  h += `<g><circle class="j-ring drop" cx="${x1 + 212}" cy="84" r="32"/>
    <circle class="j-bad" cx="${x1 + 200}" cy="78" r="6.5"/><circle class="j-bad" cx="${x1 + 222}" cy="92" r="6.5"/>${soup(x1 + 216, 70)}</g>
    <text class="j-tw" x="${x1 + 212}" y="134" text-anchor="middle">✗ cluster dropped</text>`;
  h += `<g><circle class="j-dbl" cx="${x1 + 196}" cy="172" r="15"/>${cell(x1 + 191, 169, .6)}${cell(x1 + 202, 176, .6)}</g>
    <text class="j-tg" x="${x1 + 218}" y="176">! doublet,</text><text class="j-ts" x="${x1 + 218}" y="191">flagged</text>`;
  // 3 · Pool: five sample bands, one dropped
  for (let s = 0; s < 5; s++) {
    const y = 48 + s * 30, bad = s === 3;
    let g = `<rect class="j-band ${bad ? "drop" : ""}" x="${X(2) + 20}" y="${y}" width="252" height="22" rx="6"/>
      <text class="sc-mono-s" x="${X(2) + 30}" y="${y + 15}">sample${s + 1}</text>`;
    if (bad) g += `<text class="j-tw" x="${X(2) + 262}" y="${y + 15}" text-anchor="end">! too few pass, dropped</text>`;
    else for (let k = 0; k < 10 - (s % 3); k++) g += `<circle class="j-nuc" cx="${X(2) + 104 + k * 15}" cy="${y + 11}" r="3.4"/>`;
    h += `<g>${g}</g>`;
  }
  // 4 · Integrate: two cell types, samples mixed (shape + fill = sample)
  const shp = (b, x, y) => b === 0 ? `<circle class="f-acc" cx="${x}" cy="${y}" r="3.6"/>` : b === 1 ? `<rect class="f-gold" x="${x - 3.2}" y="${y - 3.2}" width="6.4" height="6.4"/>`
    : `<path class="f-ink" d="M${x} ${y - 4.3} L${x + 4.3} ${y} L${x} ${y + 4.3} L${x - 4.3} ${y} z"/>`;
  [[X(3) + 96, 100, 22], [X(3) + 196, 150, 20]].forEach(([cx, cy, n], t) => {
    let g = "";
    for (let k = 0; k < n; k++) g += shp(k % 3, +(cx + gauss(r) * 17).toFixed(1), +(cy + gauss(r) * 14).toFixed(1));
    h += `<g>${g}</g>`;
  });
  h += `<g><text class="j-ts" x="${X(3) + 40}" y="60">cell type A</text><text class="j-ts" x="${X(3) + 170}" y="196">cell type B</text></g>`;
  return h;
}

/* ───────────── Operation motif ───────────── */
// QC as a filter, drawn from what the tool does rather than from its logo: cells go in, cells that pass
// (accent, filled) come out, cells that fail (warn, hollow and dashed, as in the scenes) stay in the funnel.
const FUN_TOP = [[9, 3.2, "a"], [14.5, 2.6, "w"], [20, 3.4, "a"], [25, 4.6, "a"], [6.5, 7.6, "a"], [12, 7.4, "a"], [17.5, 7.8, "w"], [23, 8.2, "a"], [28, 8.8, "w"]];   // a = passes, w = fails
function motifGlyph(below = true) {               // the hero funnel, simplified (40 × 44): fewer cells, flat fills, no shadows
  const cell = (x, y, k) => `<circle class="${k === "w" ? "mc-fail" : "mc-pass"}" cx="${x}" cy="${y}" r="2.9"/>`;
  return `<svg class="motif" viewBox="0 0 40 44" aria-hidden="true">
    ${cell(11, 8, "a")}${cell(18.5, 4.5, "w")}${cell(25.5, 7, "a")}${cell(32, 11, "a")}
    <path class="fun-in" d="M4 17 Q20 13 36 17 Q20 21.5 4 17 Z"/>${cell(15, 16.4, "w")}
    <path class="fun-body mf-body" d="M4 17 Q20 21.5 36 17 L22.6 27 V33 H17.4 V27 Z"/>
    <path class="fun-lip" d="M4 17 Q20 13 36 17"/><path class="fun-hl" d="M8.5 19.5 L15.5 25"/>
    ${below ? cell(20, 38.5, "a") : ""}</svg>`;
}
function motifMark() {                             // the same funnel, large, in the refined-flat style (glyph × 8)
  const P = "mot", X = x => 32 + x * 8, Y = y => 8 + y * 8, R = 12;
  const mix = (a, pa, b) => `color-mix(in srgb, var(--${a}) ${pa}%, var(--${b}))`;
  const st = (o, c, op = 1) => `<stop offset="${o}" style="stop-color:${c};stop-opacity:${op}"/>`;
  let h = `<svg class="motif-mark" viewBox="0 0 320 290" aria-hidden="true"><defs>
    <radialGradient id="${P}-a" cx=".36" cy=".32" r=".8">${st(0, mix("accent-2", 60, "ill-hi"))}${st(.55, "var(--accent-2)")}${st(1, "var(--accent)")}</radialGradient>
    <radialGradient id="${P}-w" cx=".36" cy=".32" r=".8">${st(0, "var(--surface)")}${st(1, "var(--warn-soft)")}</radialGradient>
    <linearGradient id="${P}-glass" x1="0" y1="0" x2="1" y2="0">${st(0, mix("line-2", 45, "surface"))}${st(.34, "var(--surface)")}${st(1, mix("line-2", 90, "surface-2"))}</linearGradient>
    <filter id="${P}-blur" filterUnits="userSpaceOnUse" x="-20" y="-20" width="360" height="330"><feGaussianBlur stdDeviation="2.6"/></filter></defs>`;
  const dot = (x, y, k, cls, delay) => `<g class="${cls}" style="animation-delay:${delay.toFixed(2)}s">
    <circle cx="${x + 1.5}" cy="${y + 3}" r="${R}" style="fill:var(--ill-shade);opacity:var(--ill-shade-o)" filter="url(#${P}-blur)"/>
    ${k === "w" ? `<circle cx="${x}" cy="${y}" r="${R - 1}" fill="url(#${P}-w)" style="stroke:var(--warn)" stroke-width="2" stroke-dasharray="4.5 3"/>`
      : `<circle cx="${x}" cy="${y}" r="${R}" fill="url(#${P}-a)"/>
    <ellipse cx="${f1(x - R * .36)}" cy="${f1(y - R * .42)}" rx="${f1(R * .3)}" ry="${f1(R * .15)}" transform="rotate(-35 ${f1(x - R * .36)} ${f1(y - R * .42)})" style="fill:var(--ill-hi);opacity:var(--ill-hi-o)"/>`}</g>`;
  h += FUN_TOP.map(([x, y, k], i) => dot(X(x), Y(y), k, "ap", .05 + i * .06)).join("");
  // funnel: inside of the rim, two failing cells caught in its mouth, glass body with a front lip, a highlight down the left
  const L = X(3.5), Rr = X(28.5), top = Y(12.5), sl = X(14), sr = X(18), neck = Y(20.5), end = Y(25);
  h += `<g class="af" style="animation-delay:.2s"><path class="fun-in" d="M${L} ${top} Q160 ${Y(9.4)} ${Rr} ${top} Q160 ${Y(16)} ${L} ${top} Z"/></g>`;
  h += dot(128, top + 4, "w", "fall", .8) + dot(186, top + 6, "w", "fall", .95);
  h += `<g class="af" style="animation-delay:.2s">
    <path class="fun-body" fill="url(#${P}-glass)" d="M${L} ${top} Q160 ${Y(16)} ${Rr} ${top} L${sr} ${neck} V${end} H${sl} V${neck} Z"/>
    <path class="fun-lip" d="M${L} ${top} Q160 ${Y(9.4)} ${Rr} ${top}"/>
    <path class="fun-hl" d="M${L + 16} ${top + 9} L${sl - 4} ${neck - 6}"/></g>`;
  h += dot(160, Y(27.6), "a", "fall", 1.2) + dot(160, Y(32.4) - 8, "a", "fall", 1.45);
  return h + `</svg>`;
}

/* the header shows the scAutoQC logo instead of the motif glyph */
function brandMark() {
  return `<svg class="logo" viewBox="0 0 32 36" aria-hidden="true">
    <circle class="ly" cx="9" cy="3.2" r="2.1"/><circle class="lp" cx="14.5" cy="2.6" r="2.1"/><circle class="lt" cx="20" cy="3.4" r="2.1"/><circle class="lp" cx="25" cy="4.6" r="2.1"/><circle class="lp" cx="6.5" cy="7.6" r="2.1"/><circle class="lt" cx="12" cy="7.4" r="2.1"/><circle class="ly" cx="17.5" cy="7.8" r="2.1"/><circle class="lp" cx="23" cy="8.2" r="2.1"/><circle class="ly" cx="28" cy="8.8" r="2.1"/>
    <path class="lf" d="M3.5 12.5 Q16 16 28.5 12.5 Q16 9.4 3.5 12.5 Z M3.5 12.5 L14 20.5 V25 M28.5 12.5 L18 20.5 V25"/>
    <circle class="lp" cx="16" cy="27.6" r="2.1"/><circle class="lt" cx="16" cy="32.4" r="2.1"/>
    </svg>`;
}

/* ───────────── What you get: example plots (illustrative data, drawn the way bin/finalize_qc.py and
   bin/integration.py draw them) ───────────── */
const PASS_EX = [   // sample, total_cell_count, passQC_count80, 50, 20 (made up; sample7 is dropped)
  ["sample1", 4210, 3380, 3120, 2240], ["sample2", 6050, 4720, 4410, 3050], ["sample3", 2890, 2410, 2300, 1880],
  ["sample4", 9120, 7840, 7310, 5020], ["sample5", 1530, 510, 430, 260], ["sample6", 5300, 4500, 4190, 3360],
  ["sample7", 3480, 60, 41, 12], ["sample8", 7400, 6100, 5720, 4010]];
const TAB10 = ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b", "#e377c2", "#7f7f7f"];
const plotAxis = (x0, y0, x1, y1) => `<path d="M${x0} ${y0} V${y1} H${x1}" fill="none" stroke="var(--muted)" stroke-width="1"/>`;
const plotT = (x, y, t, a = "middle", cls = "sc-ts") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
function plotPassScatter() {
  const X0 = 70, X1 = 380, Y0 = 30, Y1 = 270, lx = v => X0 + (Math.log10(v) - 2.8) / (4.2 - 2.8) * (X1 - X0),
        ly = v => Y1 - Math.log10(1 + v) / 4.2 * (Y1 - Y0);
  let h = `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="none" stroke="var(--line-2)"/>`;
  h += plotAxis(X0, Y0, X1, Y1);
  [1e3, 1e4].forEach(v => h += `<path d="M${lx(v)} ${Y1} v5" stroke="var(--muted)"/>` + plotT(lx(v), Y1 + 18, `10<tspan dy="-5" font-size="8">${Math.log10(v)}</tspan>`));
  [0, 10, 100, 1000, 10000].forEach(v => h += `<path d="M${X0} ${ly(v)} h-5" stroke="var(--muted)"/>` + plotT(X0 - 9, ly(v) + 4, v ? `10<tspan dy="-5" font-size="8">${Math.log10(v)}</tspan>` : "0", "end"));
  h += `<path d="M${lx(10 ** 2.8)} ${ly(10 ** 2.8)} L${X1} ${ly(10 ** 4.2)}" stroke="var(--muted)" stroke-dasharray="6 4" fill="none" clip-path="inset(0)"/>`;
  PASS_EX.forEach(([s, n, c80], i) => h += `<circle cx="${lx(n)}" cy="${ly(c80)}" r="${2.5 + 4.5 * c80 / n}" fill="${TAB10[i]}"/>`);
  h += plotT((X0 + X1) / 2, Y1 + 38, "total_cell_count") + `<text class="sc-ts" transform="translate(${X0 - 44} ${(Y0 + Y1) / 2}) rotate(-90)" text-anchor="middle">passQC_count80</text>`;
  h += `<rect x="400" y="${Y0 + 20}" width="140" height="${PASS_EX.length * 20 + 14}" rx="4" fill="var(--surface)" stroke="var(--line-2)"/>`;
  PASS_EX.forEach(([s], i) => h += `<circle cx="414" cy="${Y0 + 40 + i * 20}" r="4" fill="${TAB10[i]}"/>` + plotT(426, Y0 + 44 + i * 20, s, "start", "sc-mono-s"));
  return h;
}
function plotPassHist() {
  const X0 = 70, X1 = 520, names = ["passQC_count80", "passQC_count50", "passQC_count20"], ph = 76, gap = 22, lx = v => X0 + v / 4.2 * (X1 - X0);
  let h = "";
  names.forEach((nm, k) => {
    const top = 22 + k * (ph + gap), bot = top + ph, col = 2 + k;
    h += plotT((X0 + X1) / 2, top - 6, nm, "middle", "sc-tb") + `<rect x="${X0}" y="${top}" width="${X1 - X0}" height="${ph}" fill="none" stroke="var(--line-2)"/>`;
    [0, 2].forEach(v => h += `<path d="M${X0} ${bot - v / 2.4 * ph} h-5" stroke="var(--muted)"/>` + plotT(X0 - 9, bot - v / 2.4 * ph + 4, v, "end"));
    const bins = {};
    PASS_EX.forEach(r => { const b = Math.round(Math.log10(1 + r[col]) * 100 / 4.2); bins[b] = (bins[b] || 0) + 1; });
    Object.entries(bins).forEach(([b, n]) => { const x = X0 + b / 100 * (X1 - X0); h += `<rect x="${x}" y="${bot - n / 2.4 * ph}" width="4" height="${n / 2.4 * ph}" fill="#1f77b4"/>`; });
  });
  const yb = 22 + 3 * ph + 2 * gap;
  [0, 1, 2, 3, 4].forEach(v => h += `<path d="M${lx(v)} ${yb} v5" stroke="var(--muted)"/>` + plotT(lx(v), yb + 18, v.toFixed(1)));
  return h;
}
function plotElbo() {
  const X0 = 70, X1 = 520, Y0 = 24, Y1 = 270, n = 100, f = i => 1 - Math.exp(-i / 11) * .93 - i * .0006;
  const pts = Array.from({length: n}, (_, i) => `${(X0 + i / (n - 1) * (X1 - X0)).toFixed(1)} ${(Y0 + 10 + f(i) * (Y1 - Y0 - 30)).toFixed(1)}`);
  let h = plotAxis(X0, Y0, X1, Y1) + `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="none" stroke="var(--line-2)"/>`;
  [0, 20, 40, 60, 80, 100].forEach(v => { const x = X0 + v / 99 * (X1 - X0); h += `<path d="M${x} ${Y1} v5" stroke="var(--muted)"/>` + plotT(x, Y1 + 18, v); });
  h += `<path d="M${pts.join(" L")}" fill="none" stroke="#1f77b4" stroke-width="1.6"/>`;
  return h;
}

/* ───────────── What you get: the per-sample QC plots, drawn from one simulated sample ─────────────
   300 made-up cells in 8 QC clusters, with the default metrics (bin/qc.py DEFAULT_QC_METRICS), a QC UMAP and
   the original-mode calls. Which panels, pairs and colourings follow bin/qc.py generate_qc_plots; the values
   are invented. */
const QCSIM = (() => {
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, nrm = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
  // per QC cluster: log1p counts, mito %, spliced %, soup %, ribo %, top50 %, UMAP centre, good_qc_cluster
  const K = [[8.3, 3, 78, 3, 1.2, 22, [-4, 2], 20], [7.7, 6, 74, 5, .8, 28, [-1, 4], 20], [7.3, 32, 70, 6, .6, 30, [3, 3], 50],
             [7.0, 62, 66, 8, .4, 34, [4.5, -1], 80], [5.4, 4, 60, 30, .3, 70, [-1, -4], 100], [6.4, 86, 55, 12, .2, 52, [5, -4], 100],
             [6.9, 5, 36, 18, .5, 40, [-5, -2], 100], [7.5, 12, 72, 4, 1, 26, [0, .5], 20]];
  const cl = v => Math.max(0, Math.min(100, v)), cells = [];
  for (let i = 0; i < 300; i++) {
    const c = Math.floor(rnd() * 8), k = K[c], lc = k[0] + nrm() * .35, lg = lc * .86 - .35 + nrm() * .18;
    cells.push({c, log1p_n_counts: lc, log1p_n_genes: lg, n_counts: Math.expm1(lc), n_genes: Math.expm1(lg),
      percent_mito: cl(k[1] * Math.exp(nrm() * .35)), percent_ribo: Math.max(0, k[4] * Math.exp(nrm() * .6)), percent_hb: rnd() < .04 ? rnd() * .6 : 0,
      percent_top50: cl(k[5] + nrm() * 6), percent_soup: cl(k[3] * Math.exp(nrm() * .4)), percent_spliced: cl(k[2] + nrm() * 6),
      ux: k[6][0] + nrm() * .8, uy: k[6][1] + nrm() * .8, good: k[7]});
  }
  cells.forEach(d => d.pass_default = d.n_counts >= 1e3 && d.n_genes >= 200 && d.percent_mito < 20);
  return cells;
})();
const QC_METRICS = ["log1p_n_counts", "log1p_n_genes", "percent_mito", "percent_ribo", "percent_hb", "percent_top50", "percent_soup", "percent_spliced"];
const QC_PAL = ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b", "#e377c2", "#bcbd22"];
const VIRIDIS = ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"];
const viridis = t => { t = Math.max(0, Math.min(1, t)) * 4; const i = Math.min(3, Math.floor(t)), f = t - i, rgb = c => [1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16));
  const a = rgb(VIRIDIS[i]), b = rgb(VIRIDIS[i + 1]); return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * f)).join(",")})`; };
// an axis: how to read a metric off a cell, its range, ticks and label (log axes in powers of ten)
const lg10 = v => Math.log10(Math.max(v, .1));
const QC_AX = {
  n_counts: {get: d => lg10(d.n_counts), r: [2, 4.6], t: [2, 3, 4], log: 1}, n_genes: {get: d => lg10(d.n_genes), r: [1.5, 4], t: [2, 3], log: 1},
  log1p_n_counts: {get: d => d.log1p_n_counts, r: [4, 10], t: [5, 7, 9]}, log1p_n_genes: {get: d => d.log1p_n_genes, r: [3, 8.5], t: [4, 6, 8]},
  percent_mito: {get: d => d.percent_mito, r: [0, 100], t: [0, 50, 100]}, "log(percent_mito)": {get: d => lg10(d.percent_mito), r: [-1, 2.1], t: [-1, 0, 1, 2], log: 1},
  percent_ribo: {get: d => d.percent_ribo, r: [0, 6], t: [0, 2, 4, 6]}, percent_hb: {get: d => d.percent_hb, r: [0, 1], t: [0, .5, 1]},
  percent_top50: {get: d => d.percent_top50, r: [0, 100], t: [0, 50, 100]}, percent_soup: {get: d => d.percent_soup, r: [0, 60], t: [0, 30, 60]},
  "log(percent_soup)": {get: d => lg10(d.percent_soup), r: [-1, 2.1], t: [-1, 0, 1, 2], log: 1}, percent_spliced: {get: d => d.percent_spliced, r: [0, 100], t: [0, 50, 100]},
};
function qcAxes(x0, y0, w, h, ax, ay, xl, yl, title) {
  const X = v => x0 + (v - ax.r[0]) / (ax.r[1] - ax.r[0]) * w, Y = v => y0 + h - (v - ay.r[0]) / (ay.r[1] - ay.r[0]) * h;
  const lab = (a, v) => a.log ? `10<tspan dy="-4" font-size="7">${v}</tspan>` : v;
  let o = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="var(--muted)" stroke-width=".8"/>`;
  if (ax) ax.t.forEach(v => o += `<path d="M${X(v)} ${y0 + h} v3" stroke="var(--muted)"/><text class="sc-ts" x="${X(v)}" y="${y0 + h + 13}" text-anchor="middle" font-size="9">${lab(ax, v)}</text>`);
  if (ay) ay.t.forEach(v => o += `<path d="M${x0} ${Y(v)} h-3" stroke="var(--muted)"/><text class="sc-ts" x="${x0 - 5}" y="${Y(v) + 3}" text-anchor="end" font-size="9">${lab(ay, v)}</text>`);
  if (xl) o += `<text class="sc-ts" x="${x0 + w / 2}" y="${y0 + h + 27}" text-anchor="middle" font-size="10">${xl}</text>`;
  if (yl) o += `<text class="sc-ts" transform="translate(${x0 - 30} ${y0 + h / 2}) rotate(-90)" text-anchor="middle" font-size="10">${yl}</text>`;
  if (title) o += `<text class="sc-ts" x="${x0 + w / 2}" y="${y0 - 6}" text-anchor="middle" font-size="10">${title}</text>`;
  return {o, X, Y};
}
const dot = (x, y, c, r = 1.5) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}"/>`;
const legendBox = (x, y, items, title = "") => `<rect x="${x}" y="${y}" width="74" height="${items.length * 16 + (title ? 26 : 10)}" rx="3" fill="var(--surface)" stroke="var(--line-2)"/>
  ${title ? `<text class="sc-ts" x="${x + 8}" y="${y + 15}" font-size="9">${title}</text>` : ""}${items.map(([t, c], j) => `<circle cx="${x + 12}" cy="${y + (title ? 28 : 12) + j * 16}" r="4" fill="${c}"/><text class="sc-ts" x="${x + 22}" y="${y + (title ? 32 : 16) + j * 16}" font-size="10">${t}</text>`).join("")}`;
// the 9 metric pairs (bin/qc.py prepare_metric_pairs) in one row, coloured one way
const QC_PAIRS = [...["n_genes", "percent_mito", "percent_ribo", "percent_hb", "percent_top50", "percent_soup", "percent_spliced"].map(m => ["n_counts", m]),
                  ["log(percent_mito)", "percent_ribo"], ["log(percent_soup)", "percent_spliced"]];
const SW = 112, SGAP = 62, SX = i => 52 + i * (SW + SGAP);
const QC_GOOD_LEG = [["20", viridis(.2)], ["50", viridis(.5)], ["80", viridis(.8)], ["100", viridis(1)]];
function qcScatterStrip(title, colour, legend, legendTitle = "") {
  let h = `<text class="sc-tb" x="${SX(4) + SW / 2}" y="16" text-anchor="middle">${title}</text>`;
  QC_PAIRS.forEach(([a, b], i) => {
    const A = QC_AX[a], B = QC_AX[b], P = qcAxes(SX(i), 32, SW, 108, A, B, a, b);
    h += P.o + QCSIM.map(d => { const x = A.get(d), y = B.get(d); return x < A.r[0] || x > A.r[1] || y < B.r[0] || y > B.r[1] ? "" : dot(P.X(x), P.Y(y), colour(d)); }).join("");
  });
  return h + legendBox(SX(QC_PAIRS.length) - 40, 40, legend, legendTitle);
}
const QC_STRIP_W = SX(QC_PAIRS.length) + 50;
const plotGoodS = () => qcScatterStrip("good qc cluster", d => viridis(d.good / 100), QC_GOOD_LEG, "good_qc_cluster");
const plotDefaultS = () => qcScatterStrip("pass default filter", d => d.pass_default ? "#ff7f0e" : "#1f77b4", [["False", "#1f77b4"], ["True", "#ff7f0e"]]);
const plotAutoS = () => qcScatterStrip("pass auto filter", d => viridis(d.good / 100), QC_GOOD_LEG, "pass_auto_filter");
// violins: one panel per metric, one violin per QC cluster (sk.plot_qc_violin)
const VW_ = 150, VGAP = 60, VX = i => 52 + i * (VW_ + VGAP);
function plotViolins() {
  let h = "";
  QC_METRICS.forEach((m, i) => {
    const A = QC_AX[m], P = qcAxes(VX(i), 30, VW_, 120, null, A, "qc_cluster", m, `metric = ${m}`);
    h += P.o;
    for (let c = 0; c < 8; c++) {
      const vals = QCSIM.filter(d => d.c === c).map(A.get).sort((a, b) => a - b); if (!vals.length) continue;
      const cx = VX(i) + 10 + c * (VW_ - 20) / 7, lo = vals[0], hi = vals[vals.length - 1], clamp = y => Math.max(30, Math.min(150, y));
      if (hi - lo < (A.r[1] - A.r[0]) / 200) {                    // (nearly) one value, as seaborn draws it: a flat line
        h += `<path d="M${cx - 6} ${clamp(P.Y(lo)).toFixed(1)} h12" stroke="${QC_PAL[c]}" stroke-width="1.6"/>`;
      } else {
        const bins = 14, step = (hi - lo) / bins;
        const dens = Array.from({length: bins + 1}, (_, b) => vals.filter(v => Math.abs(v - (lo + b * step)) <= step).length), mx = Math.max(...dens);
        const pts = dens.map((n, b) => [Math.max(.6, n / mx * 7), clamp(P.Y(lo + b * step))]);
        h += `<path d="M${pts.map(([w, y]) => `${(cx + w).toFixed(1)} ${y.toFixed(1)}`).join(" L")} L${pts.slice().reverse().map(([w, y]) => `${(cx - w).toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z" fill="${QC_PAL[c]}" opacity=".85"/>`;
      }
      h += `<text class="sc-ts" x="${cx}" y="${163}" text-anchor="middle" font-size="9">${c}</text>`;
    }
  });
  return h;
}
const QC_VIOLIN_W = VX(QC_METRICS.length) + 10;
// UMAP panels on the QC UMAP (X_umap_qc)
function umapPanel(x0, y0, w, title, colour) {
  const X = v => x0 + (v + 7.5) / 15 * w, Y = v => y0 + w - (v + 7) / 14 * w;
  return `<rect x="${x0}" y="${y0}" width="${w}" height="${w}" fill="none" stroke="var(--muted)" stroke-width=".8"/>
    <text class="sc-ts" x="${x0 + w / 2}" y="${y0 - 6}" text-anchor="middle" font-size="10">${title}</text>
    <text class="sc-ts" x="${x0 + 4}" y="${y0 + w + 12}" font-size="9">umap_qc1</text>
    ${QCSIM.map(d => dot(X(d.ux), Y(d.uy), colour(d), 1.7)).join("")}`;
}
const UW = 120, UGX = 46, UGY = 46;
function plotMetricU() {   // the 8 metrics, then good_qc_cluster and qc_cluster, 5 to a row
  const panels = [...QC_METRICS.map(m => [m, d => { const A = QC_AX[m], vmax = ["percent_mito", "percent_hb", "percent_soup"].includes(m) ? 80 : A.r[1]; return viridis((A.get(d) - A.r[0]) / (vmax - A.r[0])); }]),
                  ["good_qc_cluster", d => viridis(d.good / 100)], ["qc_cluster", d => QC_PAL[d.c]]];
  return panels.map(([t, f], i) => umapPanel(20 + (i % 5) * (UW + UGX), 26 + Math.floor(i / 5) * (UW + UGY), UW, t, f)).join("");
}
function plotClusterU() {
  return [["good_qc_cluster", d => viridis(d.good / 100)], ["pass_auto_filter", d => viridis(d.good / 100)],
          ["pass_default", d => d.pass_default ? "#ff7f0e" : "#1f77b4"], ["qc_cluster", d => QC_PAL[d.c]]]
    .map(([t, f], i) => umapPanel(20 + i * (UW + UGX), 26, UW, t, f)).join("");
}

/* subset mode, step S2: FINALIZE_QC_BASIC joins metadata and Scrublet to the pooled subset; nothing is removed */
function sceneFinalizeBasic() {
  const k = kit("finb");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 20, 170, 50, "gold")}
      <text class="sc-mono" x="30" y="41">metadata.csv</text><text class="sc-ts" x="30" y="58">optional, joined by sampleID</text></g>
    <g class="ap" ${D(1)}>${k.panel(16, 112, 170, 56, 10)}
      <text class="sc-tb" x="30" y="135">pooled subset</text><text class="sc-ts" x="30" y="152">every cell inside your limits</text></g>
    <g class="ap" ${D(2)}>${k.file(16, 210, 170, 50, "box")}
      <text class="sc-mono" x="30" y="231">*_scrublet.csv</text><text class="sc-ts" x="30" y="248">joined by barcode</text></g>`;
  h += wire("M101 70 L101 110", .5) + wire("M101 210 L101 170", .6) + wire("M186 140 L300 140", 1.1);
  h += `<g class="ap" ${D(0, 1.4)}>${k.file(304, 96, 240, 96, "acc")}
      <text class="sc-mono-s" x="318" y="120">scautoqc_pooled_basic.h5ad</text>
      <text class="sc-ts" x="318" y="142">+ metadata columns</text><text class="sc-ts" x="318" y="158">+ scrublet_score, bh_pval, doublet flags</text>
      <text class="sc-ts" x="318" y="174">+ cc / ig / tcr gene flags</text></g>
    <text class="sc-ts af" ${D(0, 2)} x="304" y="222">No QC call and no filter: every cell inside</text>
    <text class="sc-ts af" ${D(0, 2)} x="304" y="238">your limits stays, doublets flagged.</text>
    <text class="sc-ts af" ${D(0, 2.2)} x="304" y="270">No integration in subset mode.</text>`;
  return h;
}
