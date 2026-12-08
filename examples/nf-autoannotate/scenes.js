/* nf-autoannotate: drawings. Scenes (one per step or input, §6), the intro's four beats and the operation motif
   (§11). Built with kit(P) from framework/src/lib.js, plus kitA below (a label tag and a strip of genes). */

/* ───────────── Kit additions: a label tag and a strip of genes ───────────── */
const ROLE_GRAD = {box: "panel", acc: "panelA", gold: "panelG", warn: "panelW"};
const ROLE_INK = {box: "var(--line-2)", acc: "var(--accent)", gold: "var(--gold)", warn: "var(--warn)"};
const ROLE_TXT = {box: "sc-t", acc: "sc-ta", gold: "sc-tg", warn: "sc-tw"};
function kitA(P) {
  const k = kit(P);
  k.tagW = s => Math.round(24 + s.length * 6.7);
  k.tag = (x, y, s, role = "acc", o = {}) => {        // a luggage tag, tip at (x, y), pointing left
    const w = o.w || k.tagW(s), h = 18, t = 8;
    const d = `M${x} ${y} L${x + t} ${y - h / 2} H${x + w - 4} Q${x + w} ${y - h / 2} ${x + w} ${y - h / 2 + 4} V${y + h / 2 - 4} Q${x + w} ${y + h / 2} ${x + w - 4} ${y + h / 2} H${x + t} Z`;
    return `<path d="${d}" fill="${k.url(ROLE_GRAD[role])}" style="stroke:${ROLE_INK[role]}" stroke-width="1.1" ${o.dash ? 'stroke-dasharray="3 2"' : ""}/>
      <circle cx="${x + t - 1}" cy="${y}" r="1.6" style="fill:var(--surface);stroke:${ROLE_INK[role]}" stroke-width=".8"/>
      <text class="${ROLE_TXT[role]}" x="${x + t + 6}" y="${y + 4}">${s}</text>`;
  };
  // genes as thin bars: "on" (accent, tall), "off" (line, short), "miss" (warn, dashed outline: zero-filled)
  k.genes = (x, y, states, gap = 7) => states.split("").map((c, i) => {
    const gx = x + i * gap;
    if (c === "1") return `<rect x="${gx}" y="${y}" width="4" height="14" rx="1.5" fill="${k.url("barV")}"/>`;
    if (c === "x") return `<rect x="${gx}" y="${y}" width="4" height="14" rx="1.5" style="fill:var(--warn-soft);stroke:var(--warn)" stroke-width=".8" stroke-dasharray="2 1.5"/>`;
    return `<rect x="${gx}" y="${y + 6}" width="4" height="8" rx="1.5" class="sc-line"/>`;
  }).join("");
  return k;
}
const txt = (cls, x, y, s, extra = "") => `<text class="${cls}" x="${x}" y="${y}" ${extra}>${s}</text>`;
// gauss() clamped, so no dot strays from its cloud
const gaussIn = r => Math.max(-1.8, Math.min(1.8, gauss(r)));

/* ───────────── Scenes (§6) ───────────── */
function sceneValidateRef() {
  const k = kitA("s1");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 34, 186, 210, "gold")}
    ${txt("sc-mono", 30, 60, "reference.h5ad")}${txt("sc-ts", 30, 88, "obs")}
    ${txt("sc-mono", 30, 108, "cell_type")}${txt("sc-ta", 104, 108, "✓ labels")}
    ${txt("sc-mono", 30, 130, "donor")}${txt("sc-ts", 104, 130, "batch_key")}
    ${txt("sc-mono", 30, 152, "stage")}${txt("sc-ts", 104, 152, "ref_filter_col")}
    ${txt("sc-ts", 30, 184, "var_names")}${txt("sc-mono", 30, 204, "CD3E, MS4A1, …")}
    ${txt("sc-ts", 30, 226, "→ gene IDs: symbol")}</g>`;
  h += wire("M202 137 H222", .5);
  h += `<g class="ap" ${D(0, .7)}>${k.panel(226, 76, 156, 122, 12)}
    ${txt("sc-mono", 238, 100, "VALIDATE_REFERENCE")}
    ${txt("sc-ts", 238, 126, "label column exists")}${txt("sc-ts", 238, 146, "cell and gene IDs unique")}
    ${txt("sc-ts", 238, 166, "filter keeps ≥ 1 cell")}${txt("sc-ts", 238, 186, "covariates exist")}</g>`;
  h += wire("M382 112 C394 112 394 90 404 90", 1.2) + wire("M382 162 C394 162 394 206 404 206", 1.35);
  h += `<g class="ap" ${D(0, 1.5)}>${k.file(408, 44, 138, 92, "acc")}
    ${txt("sc-mono", 420, 72, "reference_")}${txt("sc-mono", 420, 88, "manifest.json")}
    ${txt("sc-ts", 420, 110, "gene_id_type,")}${txt("sc-ts", 420, 126, "cell counts")}</g>`;
  h += `<g class="ap" ${D(0, 1.7)}>${k.file(408, 166, 138, 84, "acc")}
    ${txt("sc-mono", 420, 192, "reference_")}${txt("sc-mono", 420, 208, "genes.txt")}
    ${txt("sc-ts", 420, 232, "every gene")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${txt("sc-ts", 16, 290, "Opened in backed mode: only names and obs are read, never the matrix.")}
    ${txt("sc-ts", 16, 308, "Gene IDs count as Ensembl when ≥ 80 % of the first 1,000 look like ENS…G.")}</g>`;
  return h;
}

function sceneTrainCt() {
  const k = kitA("s2");
  let h = ARROW + k.defs;
  const bars = [["T cell", 120], ["B cell", 40], ["NK", 22], ["Mono", 92]], cap = 70;
  h += `<g class="af" ${D(0)}>${txt("sc-ts", 16, 34, "reference cells per label")}</g>`;
  bars.forEach(([l, v], i) => {
    const y = 64 + i * 26;
    h += `<g class="af" ${D(i, .1)}>${txt("sc-t", 16, y + 4, l)}
      <rect x="66" y="${y - 6}" width="${Math.min(v, cap)}" height="10" rx="2" fill="${k.url("bar")}"/>
      ${v > cap ? `<rect x="${66 + cap}" y="${y - 6}" width="${v - cap}" height="10" rx="2" class="f-line op5"/>` : ""}</g>`;
  });
  h += `<g class="af" ${D(0, .7)}><path class="sc-cut" d="M${66 + cap} 46 V152"/>${txt("sc-ta", 66 + cap + 6, 170, `≤ ${CONFIG.balance}`)}</g>`;
  h += wire("M196 100 H222", .9);
  h += `<g class="ap" ${D(0, 1.1)}>${k.panel(226, 46, 156, 108, 12)}
    ${txt("sc-mono", 238, 70, "feature selection")}
    ${txt("sc-ts", 238, 92, `SGD fit, ${CONFIG.fsIter} iterations`)}
    ${txt("sc-ts", 238, 112, `top ${CONFIG.fsTop} genes per label`)}${txt("sc-ts", 238, 132, "by |coefficient|")}</g>`;
  h += `<g class="af" ${D(0, 1.5)}>${k.genes(232, 164, "100101001000110010001010")}
    ${txt("sc-ts", 226, 200, "union → the model's genes")}</g>`;
  h += wire("M382 100 H404", 1.7);
  h += `<g class="ap" ${D(0, 1.9)}>${k.file(408, 50, 138, 104, "acc")}
    ${txt("sc-mono", 420, 78, "celltypist_")}${txt("sc-mono", 420, 94, "model.pkl")}
    ${txt("sc-ts", 420, 118, "final fit,")}${txt("sc-ts", 420, 136, `${CONFIG.ctIter} iterations`)}</g>`;
  h += `<g class="af" ${D(0, 2.4)}>${k.panel(16, 222, 530, 60, 10, "box", {flat: true})}
    ${txt("sc-t", 30, 246, "standard mode skips both: every cell, every gene, one fit.")}
    ${txt("sc-ts", 30, 268, "Either way the reference is first normalised to 10,000 counts per cell + log1p.")}
    ${txt("sc-ts", 16, 310, "A query only needs the model's genes; it is aligned to them at annotation time.")}</g>`;
  return h;
}

function sceneTrainScanvi() {
  const k = kitA("s3");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 36, 112, 100, "gold")}
    ${txt("sc-mono", 28, 62, "reference")}${txt("sc-mono", 28, 78, ".h5ad")}
    ${txt("sc-ts", 28, 104, "labels in")}${txt("sc-mono", 28, 122, "cell_type")}</g>`;
  h += wire("M128 86 H148", .4);
  h += `<g class="ap" ${D(0, .5)}>${k.panel(152, 36, 152, 100, 12)}
    ${txt("sc-tb", 164, 60, `${CONFIG.hvg.toLocaleString("en")} HVGs`)}
    ${txt("sc-ts", 164, 80, "seurat_v3 · batch_key")}
    ${k.genes(166, 98, "0100110010010110010", 6.8)}</g>`;
  h += wire("M304 86 H324", .9);
  const r = rng(7), cloud = (cx, cy, n, sx, sy, gold) => Array.from({length: n}, () => k.dot(cx + gaussIn(r) * sx, cy + gaussIn(r) * sy, 2.3, gold)).join("");
  h += `<g class="ap" ${D(0, 1)}>${k.panel(328, 36, 216, 100, 12)}
    ${txt("sc-tb", 340, 60, "SCVI")}${txt("sc-ts", 340, 80, "learns a latent space,")}${txt("sc-ts", 340, 98, "no labels yet")}
    <g opacity=".55">${cloud(500, 86, 22, 14, 18)}</g></g>`;
  h += wire("M436 136 V166", 1.5);
  h += `<g class="ap" ${D(0, 1.7)}>${k.panel(328, 170, 216, 112, 12)}
    ${txt("sc-tb", 340, 194, "SCANVI")}${txt("sc-ts", 340, 214, "from_scvi_model,")}${txt("sc-ts", 340, 232, "now with labels")}
    <ellipse cx="488" cy="210" rx="20" ry="16" fill="${k.url("cl0")}"/><ellipse cx="514" cy="246" rx="18" ry="15" fill="${k.url("cl1")}"/>
    ${cloud(488, 210, 9, 7, 6)}${cloud(514, 246, 8, 6, 5, true)}</g>`;
  h += wire("M328 226 H306", 2.1);
  h += `<g class="ap" ${D(0, 2.3)}>${k.folder(16, 198, 130, 44, "acc")}${txt("sc-mono", 28, 226, "scvi_model/")}
    ${k.folder(160, 198, 142, 44, "acc")}${txt("sc-mono", 172, 226, "scanvi_model/")}</g>`;
  h += `<g class="af" ${D(0, 2.6)}>${txt("sc-ts", 16, 268, "each saved with its gene list in")}${txt("sc-mono", 16, 286, "*_model_metadata.json")}
    ${txt("sc-ts", 16, 316, `unlabelled category: ${CONFIG.unknown} · --scvi_reference_model_dir starts from your own scVI`)}</g>`;
  return h;
}

function sceneValidateQuery() {
  const k = kitA("s4");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(32, 56, 140, 92, "gold")}${k.file(24, 48, 140, 92, "gold")}${k.file(16, 40, 140, 92, "gold")}
    ${txt("sc-mono", 28, 66, "sample1.h5ad")}${txt("sc-ts", 28, 92, "sample ID")}${txt("sc-mono", 28, 112, "sample1")}</g>`;
  h += `<g class="af" ${D(0, .4)}>${txt("sc-ts", 16, 176, "the ID is the file name")}${txt("sc-ts", 16, 192, "without its extension")}</g>`;
  h += wire("M174 86 H190", .6);
  const checks = ["X: raw integer counts", "obs[leiden] present", "cell, gene IDs unique", "gene IDs: same kind", "as the reference"];
  h += `<g class="ap" ${D(0, .8)}>${k.panel(194, 40, 176, 164, 12)}${txt("sc-mono", 206, 62, "VALIDATE_QUERY")}
    ${checks.map((c, i) => (i < 4 ? txt("sc-ta", 206, 88 + i * 22, "✓") : "") + txt("sc-ts", 220, 88 + i * 22, c)).join("")}</g>`;
  h += wire("M370 100 H388", 1.3);
  h += `<g class="ap" ${D(0, 1.5)}>${k.panel(392, 40, 154, 96, 12)}${txt("sc-ts", 404, 62, "reference genes covered")}
    <rect x="404" y="74" width="130" height="12" rx="3" class="sc-track"/>
    <rect class="grow" x="404" y="74" width="114" height="12" rx="3" fill="${k.url("bar")}" ${D(0, 1.8)}/>
    <path class="sc-cut" d="M508 68 V92"/>
    ${txt("sc-tw", 404, 112, "warn < 80 %")}${txt("sc-ts", 486, 112, "stop at 0")}</g>`;
  h += wire("M468 136 V160", 2);
  h += `<g class="ap" ${D(0, 2.2)}>${k.file(392, 164, 154, 76, "acc")}
    ${txt("sc-mono", 404, 190, "sample1.query_")}${txt("sc-mono", 404, 206, "manifest.json")}${txt("sc-ts", 404, 226, "coverage, counts")}</g>`;
  h += `<g class="af" ${D(0, 2.6)}>${txt("sc-ts", 16, 288, "Once per query, in parallel. A CellTypist-only run also accepts log1p-normalised")}
    ${txt("sc-ts", 16, 306, "X, or raw counts in layers['counts'] or raw.X. Skipping the merge drops the leiden check.")}</g>`;
  return h;
}

function sceneAnnotCt() {
  const k = kitA("s5a");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 30, 120, 80, "gold")}${txt("sc-mono", 28, 56, "sample1.h5ad")}${txt("sc-ts", 28, 80, "counts")}</g>`;
  h += wire("M136 70 H156", .4);
  h += `<g class="ap" ${D(0, .5)}>${k.panel(160, 30, 154, 80, 12)}${txt("sc-mono", 172, 54, "normalize_total")}
    ${txt("sc-ts", 172, 76, "10,000 per cell,")}${txt("sc-ts", 172, 94, "then log1p")}</g>`;
  h += wire("M314 70 H330", .9);
  h += `<g class="ap" ${D(0, 1)}>${k.panel(334, 30, 212, 80, 12)}${txt("sc-ts", 346, 50, "align to the model's genes")}
    ${k.genes(348, 60, "1111x11111111x1111111111", 7.8)}${txt("sc-tw", 346, 100, "stop if < 80 % present")}</g>`;
  const group = (x0, labels, roles, delay) => {
    let g = `<ellipse cx="${x0 + 106}" cy="214" rx="104" ry="60" class="sc-box sc-dash" style="fill:none"/>`;
    labels.forEach((l, i) => {
      const cx = x0 + 28 + (i % 2) * 104, cy = 188 + Math.floor(i / 2) * 52;
      g += k.cell(cx, cy, 12, 2, i + 3) + k.tag(cx + 16, cy, l, roles[i]);
    });
    return `<g class="ap" ${D(0, delay)}>${g}</g>`;
  };
  h += `<g class="af" ${D(0, 1.5)}>${txt("sc-ts", 16, 144, "predicted_labels, per cell")}${txt("sc-ts", 304, 144, "majority_voting, per sub-cluster")}</g>`;
  h += group(4, ["T cell", "B cell", "T cell", "T cell"], ["box", "box", "box", "box"], 1.6);
  h += wire("M216 214 H286", 2.1);
  h += group(296, ["T cell", "T cell", "T cell", "T cell"], ["acc", "acc", "acc", "acc"], 2.3);
  h += `<g class="af" ${D(0, 2.8)}>${txt("sc-ts", 16, 298, "confidence = the probability of the majority label, for each cell.")}
    ${txt("sc-ts", 16, 316, "Labels are examples. Skips normalising if X already is log1p at 10,000 per cell.")}</g>`;
  return h;
}

function sceneAnnotScanvi() {
  const k = kitA("s5b");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 30, 120, 80, "gold")}${txt("sc-mono", 28, 56, "sample1.h5ad")}${txt("sc-ts", 28, 80, "raw counts")}</g>`;
  h += wire("M136 70 H156", .4);
  h += `<g class="ap" ${D(0, .5)}>${k.panel(160, 30, 180, 80, 12)}${txt("sc-mono", 172, 54, "load_query_data")}
    ${txt("sc-ts", 172, 76, "missing model genes → 0")}${txt("sc-ts", 172, 94, "new weights for the query")}</g>`;
  h += wire("M340 70 H360", .9);
  h += `<g class="ap" ${D(0, 1)}>${k.panel(364, 30, 182, 80, 12)}${txt("sc-ts", 376, 54, "train on the query")}
    ${txt("sc-tb", 376, 78, `${CONFIG.queryEpochs} epochs`)}${txt("sc-ts", 376, 96, `validate every ${CONFIG.checkVal}`)}</g>`;
  const r = rng(11), pts = (cx, cy, n, sx, sy, gold) => Array.from({length: n}, () => k.dot(cx + gaussIn(r) * sx, cy + gaussIn(r) * sy, 2.2, gold)).join("");
  h += `<g class="ap" ${D(0, 1.5)}>${k.panel(16, 132, 300, 154, 12)}${txt("sc-ts", 28, 154, "latent space: reference clusters")}
    <ellipse cx="96" cy="212" rx="48" ry="34" fill="${k.url("cl0")}"/><ellipse cx="206" cy="238" rx="40" ry="26" fill="${k.url("cl2")}"/>
    <ellipse cx="250" cy="184" rx="36" ry="22" fill="${k.url("cl1")}"/>
    ${txt("sc-ts", 30, 274, "T cell")}${txt("sc-ts", 160, 278, "Mono")}${txt("sc-ts", 266, 166, "B cell")}</g>`;
  h += `<g class="af" ${D(0, 2)}>${pts(96, 212, 12, 16, 10, true)}${pts(206, 238, 6, 12, 7, true)}${pts(250, 186, 4, 10, 5, true)}</g>`;
  h += wire("M316 210 H340", 2.2);
  const prob = [["T cell", 112, "bar"], ["B cell", 20, null], ["Mono", 10, null]];
  h += `<g class="ap" ${D(0, 2.3)}>${k.panel(344, 132, 202, 154, 12)}${txt("sc-mono", 356, 156, "predict(soft=True)")}
    ${prob.map(([l, w, g], i) => txt("sc-ts", 356, 186 + i * 26, l) + `<rect x="404" y="${177 + i * 26}" width="${w}" height="10" rx="2" ${g ? `fill="${k.url(g)}"` : 'class="sc-line"'}/>`).join("")}
    ${txt("sc-ta", 356, 268, "max → confidence")}</g>`;
  h += `<g class="af" ${D(0, 2.7)}>${txt("sc-ts", 16, 314, "Query cells (gold) land among reference clusters. Also written: obsm['X_scanvi'].")}</g>`;
  return h;
}

function sceneAnnotPh() {
  const k = kitA("s5c");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 36, 120, 80, "gold")}${txt("sc-mono", 28, 62, "sample1.h5ad")}${txt("sc-ts", 28, 86, "no reference")}</g>`;
  h += wire("M136 76 H156", .4);
  h += `<g class="ap" ${D(0, .5)}>${k.panel(160, 36, 180, 80, 12)}${txt("sc-tb", 172, 60, "AzimuthNN")}
    ${txt("sc-ts", 172, 82, "pretrained pan-human")}${txt("sc-ts", 172, 100, "model, in panhumanpy")}</g>`;
  h += `<g class="ap" ${D(0, .8)}>${k.panel(364, 36, 182, 80, 12, "box", {dash: true})}${txt("sc-ts", 376, 58, "if var_names are not")}
    ${txt("sc-ts", 376, 76, "symbols, point it to:")}${txt("sc-mono", 376, 96, "--panhumanpy_feat…")}</g>`;
  h += wire("M250 116 V146", 1.1);
  const chain = [["Immune cell", "level_zero_label", 24], ["T cell", "…", 210], ["CD4 T", "final_level_label", 360]];
  chain.forEach(([l, c, x], i) => {
    h += `<g class="ap" ${D(i, 1.3, .25)}>${k.tag(x, 172, l, i === 2 ? "acc" : "box")}${txt("sc-mono", x + 4, 204, c)}</g>`;
    if (i < 2) h += wire(`M${x + k.tagW(l) + 6} 172 H${chain[i + 1][2] - 6}`, 1.5 + i * .25);
  });
  h += `<g class="af" ${D(0, 2.2)}>${k.panel(16, 222, 530, 52, 10, "box", {flat: true})}
    ${txt("sc-ts", 30, 244, "azimuth_refine() then adds three resolutions:")}
    ${txt("sc-mono", 30, 262, "panhumanpy_azimuth_broad · _medium · _fine")}</g>`;
  h += `<g class="af" ${D(0, 2.6)}>${txt("sc-ts", 16, 300, "confidence = softmax probability of the final-level label.")}
    ${txt("sc-ts", 16, 318, "Label names are examples.")}</g>`;
  return h;
}

function sceneMergeWrite() {
  const k = kitA("s6a");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 28, 202, 54, "gold")}${txt("sc-mono", 28, 50, "celltypist_predictions.csv")}${txt("sc-ts", 28, 70, "cell_id + 3 columns")}</g>`;
  h += `<g class="ap" ${D(0, .15)}>${k.file(16, 94, 202, 72, "gold")}${txt("sc-mono", 28, 116, "scanvi_predictions.csv")}
    ${txt("sc-mono", 28, 134, "scanvi_latent.h5ad")}${txt("sc-ts", 28, 154, "labels + latent")}</g>`;
  h += `<g class="ap" ${D(0, .3)}>${k.file(16, 178, 202, 54, "gold")}${txt("sc-mono", 28, 200, "panhumanpy_predictions.csv")}${txt("sc-ts", 28, 220, "cell_id + 7 columns")}</g>`;
  h += `<g class="af" ${D(0, .6)}><path class="sc-wire" d="M222 55 H234 M222 130 H234 M222 205 H234 M234 55 V205"/></g>`;
  h += wire("M234 130 H254", .8);
  h += `<g class="ap" ${D(0, 1)}>${k.panel(258, 98, 94, 64, 10)}${txt("sc-mono", 270, 124, "cell_id")}${txt("sc-ts", 270, 144, "= obs_names")}</g>`;
  h += wire("M352 130 H366", 1.4);
  const cols = ["celltypist_majority_voting", "celltypist_confidence", "scanvi_label", "scanvi_confidence", "panhumanpy_confidence", "+ hierarchy, azimuth_*"];
  h += `<g class="ap" ${D(0, 1.6)}>${k.file(370, 28, 178, 240, "acc")}${txt("sc-mono", 382, 54, "annotated.h5ad")}
    ${txt("sc-ts", 382, 78, "obs: the query's own, plus")}
    ${cols.map((c, i) => txt(i === 5 ? "sc-ts" : "sc-mono-s", 382, 98 + i * 18, c)).join("")}
    ${txt("sc-ts", 382, 220, "obsm:")}${txt("sc-mono-s", 382, 238, "X_scanvi, X_scvi")}</g>`;
  h += `<g class="af" ${D(0, 2.4)}>${txt("sc-ts", 16, 298, "Missing or extra cells fail the merge instead of becoming NaN.")}
    ${txt("sc-ts", 16, 316, "Only the tools that ran add columns; nothing in the query's own obs is dropped.")}</g>`;
  return h;
}

function sceneMergeSummary() {
  const k = kitA("s6b");
  let h = ARROW + k.defs;
  const rows = [["T cell", "T cell"], ["T cell", "T cell"], ["T cell", "NK"], ["T cell", "T cell"], ["NK", "NK"]];
  h += `<g class="af" ${D(0)}>${txt("sc-ts", 16, 22, "one cluster, leiden = 3 (example)")}</g>`;
  h += `<g class="ap" ${D(0, .2)}>${k.panel(16, 30, 262, 176, 12)}
    ${txt("sc-ts", 28, 52, "cell")}${txt("sc-ts", 76, 52, "celltypist")}${txt("sc-ts", 156, 52, "scanvi")}${txt("sc-ts", 226, 52, "agree")}</g>`;
  rows.forEach(([a, b], i) => {
    const y = 80 + i * 26, ok = a === b;
    h += `<g class="af" ${D(i, .5, .15)}>${txt("sc-mono", 28, y, "c" + (i + 1))}${txt("sc-t", 76, y, a)}${txt("sc-t", 156, y, b)}
      ${txt(ok ? "sc-ta" : "sc-tw", 232, y, ok ? "✓" : "✗")}</g>`;
  });
  h += wire("M278 118 H298", 1.4);
  const sum = [["n_cells", "5"], ["celltypist top", "T cell · 0.8"], ["scanvi top", "T cell · 0.6"], ["modal match", "True"], ["agreement", "0.8"]];
  h += `<g class="ap" ${D(0, 1.6)}>${k.file(302, 30, 244, 176, "acc")}
    ${txt("sc-mono", 314, 54, "cluster_annotation_")}${txt("sc-mono", 314, 70, "summary.csv")}
    ${sum.map(([l, v], i) => txt("sc-ts", 314, 96 + i * 22, l) + txt("sc-t", 424, 96 + i * 22, v)).join("")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${k.panel(16, 222, 530, 58, 10, "box", {flat: true})}
    ${txt("sc-ts", 30, 244, `Markers: rank_genes_groups, ${CONFIG.method}, top ${CONFIG.nTop} per cluster → cluster_marker_genes.tsv`)}
    ${txt("sc-ts", 30, 264, `plus a dotplot of the top ${CONFIG.dotTop} per cluster when there are ≥ 2 clusters`)}</g>`;
  h += `<g class="af" ${D(0, 2.6)}>${txt("sc-ts", 16, 310, "A top fraction counts only the cells that tool labelled. Example values, computed from the table.")}</g>`;
  return h;
}

/* ───────────── Input views (§5): each reads one record of its file ───────────── */

/* reference.h5ad: one row of obs is one cell, and --ref_label_col names its label */
function sceneInRef() {
  const k = kitA("inR");
  const rows = [["AAACCTG-1", "T cell", "d1"], ["AAACGGG-1", "B cell", "d1"], ["AAAGATG-1", "NK", "d2"], ["AAAGCAA-1", "T cell", "d2"], ["AAATGCC-1", "Mono", "d3"]];
  const pick = 2, Y = i => 124 + i * 26;
  let h = ARROW + k.defs + `<g class="ap" ${D(0)}>${k.file(16, 22, 316, 236, "gold")}
    ${txt("sc-mono", 32, 46, "reference.h5ad")}${txt("sc-ts", 32, 70, "obs: one row per cell")}
    ${txt("sc-ts", 32, 96, "cell")}${txt("sc-ta", 140, 96, "cell_type")}${txt("sc-ts", 250, 96, "donor")}
    <rect class="sc-line" x="32" y="104" width="284" height="1"/></g>`;
  h += `<g class="af" ${D(0, .3)}><rect x="26" y="${Y(pick) - 16}" width="298" height="22" rx="6" class="sc-acc" opacity=".55"/></g>`;
  rows.forEach(([c, l, d], i) => {
    h += `<g class="af" ${D(i, .35, .1)}>${txt("sc-mono-s", 32, Y(i), c)}${txt(i === pick ? "sc-ta" : "sc-t", 140, Y(i), l)}${txt("sc-mono-s", 250, Y(i), d)}</g>`;
  });
  h += wire(`M324 ${Y(pick) - 5} H392`, 1.1);
  h += `<g class="ap" ${D(0, 1.3)}>${k.cell(424, Y(pick) - 5, 24, 1, 5)}${k.tag(452, Y(pick) - 5, "NK")}</g>`;
  h += `<g class="af" ${D(0, 1.6)}>${txt("sc-tb", 396, 112, "one labelled cell")}${txt("sc-ts", 396, 130, "its label: the cell_type value")}
    ${txt("sc-ts", 396, 226, "the models learn every label")}${txt("sc-ts", 396, 242, "in that column")}</g>`;
  h += `<g class="af" ${D(0, 2)}>${txt("sc-ts", 16, 290, "--ref_label_col names the label column. Cell IDs and gene IDs (var_names) must be unique.")}
    ${txt("sc-ts", 16, 308, "Training also reads X, the counts; checking the reference reads only obs and the gene names.")}</g>`;
  return h;
}

/* query.h5ad: one file is one sample; its name is the sample ID; X holds counts, obs holds clusters */
function sceneInQuery() {
  const k = kitA("inQ");
  let h = ARROW + k.defs + `<g class="af" ${D(0)}>${txt("sc-ts", 16, 30, "--query_h5ad")}${txt("sc-mono", 98, 30, "'queries/*.h5ad'")}</g>`;
  ["sample1", "sample2", "sample3"].forEach((s, i) => {
    h += `<g class="ap" ${D(i, .15, .12)} ${i ? 'opacity=".6"' : ""}>${k.file(16, 46 + i * 62, 146, 50, "gold")}${txt("sc-mono", 30, 76 + i * 62, s + ".h5ad")}</g>`;
  });
  h += `<g class="af" ${D(0, .6)}>${txt("sc-ts", 16, 254, "one file = one sample")}</g>`;
  h += wire("M162 71 H190", .8);
  const X = [[0, 3, 1, 0, 7, "0"], [2, 0, 0, 5, 1, "0"], [0, 1, 4, 0, 0, "3"], [1, 0, 0, 2, 9, "1"]];
  h += `<g class="ap" ${D(0, .9)}>${k.panel(194, 46, 196, 178, 12)}${txt("sc-mono", 206, 68, "sample1.h5ad")}
    ${txt("sc-ts", 206, 92, "X: raw counts")}${txt("sc-ta", 336, 92, "leiden")}
    <rect class="sc-line" x="206" y="100" width="172" height="1"/></g>`;
  X.forEach((r, i) => {
    const y = 122 + i * 24;
    h += `<g class="af" ${D(i, 1.1, .1)}>${r.slice(0, 5).map((v, j) => txt("sc-mono", 210 + j * 22, y, v)).join("")}${txt("sc-ta", 346, y, r[5])}</g>`;
  });
  h += `<g class="af" ${D(0, 1.5)}>${txt("sc-ts", 206, 214, "whole numbers, never negative")}</g>`;
  h += wire("M390 92 H418", 1.7);
  h += `<g class="ap" ${D(0, 1.9)}>${k.folder(422, 64, 124, 60, "acc")}${txt("sc-mono", 434, 92, "sample1/")}${txt("sc-ts", 434, 110, "my_run.sample1.*")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${txt("sc-ts", 422, 148, "the sample ID:")}${txt("sc-ts", 422, 164, "the file name, no .h5ad")}</g>`;
  h += `<g class="af" ${D(0, 2.4)}>${txt("sc-ts", 16, 290, "obs[leiden] is read only by the merge; --compute_missing_clusters runs Leiden if it's missing.")}
    ${txt("sc-ts", 16, 308, "With --tools celltypist alone, log1p-normalised X also works.")}</g>`;
  return h;
}

/* model_sheet.csv: one row is one (model, query) pair, which runs on its own into its own folder */
function sceneInSheet() {
  const k = kitA("inS");
  const C = [32, 110, 204, 284], head = ["tool", "model", "model_id", "query_h5ad"];
  const rows = [["celltypist", "gut-run/…pkl", "gut_ct", "obj1.h5ad"], ["celltypist", "gut-run/…pkl", "gut_ct", "obj2.h5ad"],
                ["scanvi", "lung-run/…", "lung_scanvi", "obj3.h5ad"], ["panhumanpy", "", "", "donors/*.h5ad"]];
  const Y = i => 112 + i * 30;
  let h = ARROW + k.defs + `<g class="ap" ${D(0)}>${k.file(16, 22, 362, 220, "gold", {dash: true})}${txt("sc-mono", 32, 46, "model_sheet.csv")}
    ${head.map((c, j) => txt("sc-ts", C[j], 80, c)).join("")}<rect class="sc-line" x="32" y="88" width="330" height="1"/></g>`;
  h += `<g class="af" ${D(0, .3)}><rect x="26" y="${Y(0) - 17}" width="344" height="24" rx="6" class="sc-acc" opacity=".55"/></g>`;
  rows.forEach((r, i) => {
    h += `<g class="af" ${D(i, .35, .1)}>${r.map((c, j) => txt(j ? "sc-mono-s" : "sc-mono", C[j], Y(i), c || "·")).join("")}</g>`;
  });
  h += wire(`M370 ${Y(0) - 5} C388 ${Y(0) - 5} 388 86 404 86`, 1.1);
  h += `<g class="ap" ${D(0, 1.3)}>${k.panel(406, 54, 140, 70, 10, "acc")}${txt("sc-tb", 418, 76, "one pair")}
    ${txt("sc-mono-s", 418, 96, "celltypist · gut_ct")}${txt("sc-mono-s", 418, 112, "on obj1.h5ad")}</g>`;
  h += wire("M476 124 V160", 1.6);
  h += `<g class="ap" ${D(0, 1.8)}>${k.folder(406, 170, 140, 56, "acc")}${txt("sc-mono", 418, 196, "obj1.gut_ct/")}${txt("sc-ts", 418, 214, "its own folder")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${txt("sc-ts", 16, 290, "Each row runs on its own: one tool, one model, one query. A glob gives one pair per file;")}
    ${txt("sc-ts", 16, 308, "panhumanpy leaves model empty. Only for -entry ANNOTATE_WITH_MODELS.")}</g>`;
  return h;
}

/* pretrained models: a given model replaces its training step */
function sceneInPre() {
  const k = kitA("inP");
  const lanes = [{y: 34, file: "celltypist_model.pkl", flag: "--celltypist_model", train: "Train CellTypist", ann: "CellTypist", proc: "CELLTYPIST_ANNOTATE", shape: "file"},
                 {y: 168, file: "scanvi_model/", flag: "--scanvi_model_dir", train: "Train scANVI", ann: "scANVI", proc: "SCANVI_ANNOTATE", shape: "folder"}];
  let h = ARROW + k.defs;
  lanes.forEach((L, i) => {
    const cy = L.y + 33;
    h += `<g class="ap" ${D(i, 0, .2)}>${L.shape === "file" ? k.file(16, L.y, 172, 66, "gold", {dash: true}) : k.folder(16, L.y, 172, 66, "gold", {dash: true})}
      ${txt("sc-mono", 30, L.y + 28, L.file)}${txt("sc-ts", 30, L.y + 48, L.flag)}</g>`;
    h += `<g class="af" ${D(i, .5, .2)} opacity=".55">${k.panel(224, L.y + 52, 140, 44, 10, "box", {dash: true, flat: true})}
      ${txt("sc-t", 236, L.y + 72, L.train)}${txt("sc-tw", 236, L.y + 88, "skipped")}</g>`;
    h += wire(`M188 ${cy} H402`, .9 + i * .2);
    h += `<g class="ap" ${D(i, 1.3, .2)}>${k.panel(406, L.y + 7, 140, 52, 10, "acc")}${txt("sc-tb", 418, L.y + 30, L.ann)}${txt("sc-mono-s", 418, L.y + 48, L.proc)}</g>`;
  });
  h += `<g class="af" ${D(0, 2)}>${txt("sc-ts", 16, 290, "Annotation uses a given model as it is, and its training step doesn't run. Each flag needs")}
    ${txt("sc-ts", 16, 308, "its tool in --tools; with nothing left to train, no reference is needed.")}</g>`;
  return h;
}

/* ───────────── Intro: four beats, static ───────────── */
function journeySvg() {
  const PW = 292, PH = 210, X = i => i * 316, k = kitA("j");
  let h = `<defs><marker id="jarr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>` + k.defs;
  const beats = [["A labelled reference", "A reference h5ad whose obs holds", "a cell-type label for every cell."],
                 ["Models learn it, once", "CellTypist and scANVI train once;", "PanHumanPy brings its own model."],
                 ["Each query, three ways", "Every query is labelled three times,", "independently and in parallel."],
                 ["Back in your object", "Labels go back into each query,", "with a summary per cluster."]];
  const draw = [
    x => [["T cell", 1], ["B cell", 2], ["Mono", 1]].map(([l, t], i) => k.cell(x + 32, 74 + i * 46, 13, t, i + 1) + k.tag(x + 50, 74 + i * 46, l, "gold")).join("") +
      k.file(x + 160, 52, 112, 136, "gold") + txt("sc-mono", x + 172, 78, "obs") + txt("sc-ts", x + 172, 100, "cell_type") +
      ["T cell", "B cell", "Mono"].map((l, i) => txt("sc-t", x + 172, 126 + i * 20, l)).join(""),
    x => k.file(x + 20, 52, 120, 90, "acc") + txt("sc-tb", x + 32, 80, "CellTypist") + txt("sc-mono-s", x + 32, 100, "model.pkl") +
      k.folder(x + 154, 60, 118, 82, "acc") + txt("sc-tb", x + 166, 88, "scANVI") + txt("sc-mono-s", x + 166, 108, "scanvi_model/") +
      k.panel(x + 20, 160, 252, 32, 16, "gold") + txt("sc-tg", x + 36, 181, "PanHumanPy: its own model"),
    x => k.cell(x + 64, 122, 34, 2, 4) +
      [["T cell", "CellTypist"], ["T cell", "scANVI"], ["CD4 T", "Azimuth"]].map(([l, t], i) => k.tag(x + 108, 78 + i * 44, l) + txt("sc-ts", x + 190, 82 + i * 44, t)).join(""),
    x => k.file(x + 20, 48, 132, 146, "acc") + txt("sc-mono", x + 32, 74, "annotated") + txt("sc-mono", x + 32, 90, ".h5ad") +
      txt("sc-ts", x + 32, 116, "+ labels per tool") + txt("sc-ts", x + 32, 136, "+ X_scanvi") + txt("sc-ts", x + 32, 156, "+ agreement") +
      k.panel(x + 166, 64, 108, 112, 10) + txt("sc-ts", x + 178, 88, "per cluster:") + txt("sc-t", x + 178, 112, "top label") +
      txt("sc-t", x + 178, 134, "its share") + txt("sc-t", x + 178, 156, "markers"),
  ];
  beats.forEach(([t, c1, c2], i) => {
    h += `<g><rect class="j-panel" x="${X(i)}" y="0" width="${PW}" height="${PH}" rx="14"/>
      <text class="j-num" x="${X(i) + 16}" y="31">${i + 1}</text><text class="j-title" x="${X(i) + 36}" y="29">${t}</text>
      ${draw[i](X(i))}</g>
      <g><text class="j-cap" x="${X(i) + 4}" y="236">${c1}</text><text class="j-cap" x="${X(i) + 4}" y="254">${c2}</text></g>`;
    if (i < 3) h += `<path class="j-arrow" d="M${X(i) + PW + 4} 110 H${X(i + 1) - 5}" marker-end="url(#jarr)"/>`;
  });
  return h;
}

/* ───────────── Operation motif (§9): unlabelled cells → one operation → a cell wearing a label tag ───────────── */
// The operation motif: one cell, three opinions. A cell with three labels on strings, one per tool, none of
// them forced to agree. Small (40 × 44): header mark, dividers, empty states, favicon.
const MOTIF_TAGS = [9, 22, 35];
const motifTagPath = (x, y, w, h, t, r) => `M${x} ${y} L${x + t} ${y - h / 2} H${x + w - r} Q${x + w} ${y - h / 2} ${x + w} ${y - h / 2 + r} V${y + h / 2 - r} Q${x + w} ${y + h / 2} ${x + w - r} ${y + h / 2} H${x + t} Z`;
function motifGlyph() {
  return `<svg class="motif" viewBox="0 0 40 44" aria-hidden="true">
    <path class="mg-str" d="M13.4 22 C17 22 17 9 21 9 M13.4 22 H21 M13.4 22 C17 22 17 35 21 35"/>
    <circle class="mg-pass" cx="9" cy="22" r="4.4"/>
    ${MOTIF_TAGS.map(y => `<path class="mg-tag" d="${motifTagPath(21, y, 16, 7, 3.5, 1.4)}"/><circle class="mg-hole" cx="24.1" cy="${y}" r=".9"/>`).join("")}</svg>`;
}
function motifMark() {                             // the same, large and refined-flat beside the hero (glyph × 6.4); builds once
  const P = "mot", S = 6.4, X = x => 32 + x * S, Y = y => 6 + y * S, k = kitA(P);
  const shade = `style="fill:var(--ill-shade);opacity:var(--ill-shade-o)" filter="url(#${P}-lift)"`;
  const tx = X(21), tw = 16 * S, th = 7 * S, tt = 3.5 * S, cx = X(9), cy = Y(22), out = X(13.4), mid = X(17);
  const str = y => `M${out} ${cy} C${mid} ${cy} ${mid} ${Y(y)} ${tx} ${Y(y)}`;
  return `<svg class="motif-mark" viewBox="0 0 320 290" aria-hidden="true">${k.defs}
    <g class="ap" style="animation-delay:.05s">${k.cell(cx, cy, 28, 1, 9)}</g>
    <g class="ap" style="animation-delay:.35s"><path d="${MOTIF_TAGS.map(str).join(" ")}" fill="none" style="stroke:var(--accent)" stroke-width="2.4" stroke-linecap="round"/></g>
    ${MOTIF_TAGS.map((y, i) => { const ty = Y(y), d = motifTagPath(tx, ty, tw, th, tt, 8);
      return `<g class="ap" style="animation-delay:${(.55 + i * .15).toFixed(2)}s"><path d="${d}" transform="translate(2 4)" ${shade}/>
      <path d="${d}" fill="${k.url("panelA")}" style="stroke:var(--accent)" stroke-width="2"/>
      <circle cx="${tx + tt - 2}" cy="${ty}" r="5" style="fill:var(--surface);stroke:var(--accent)" stroke-width="1.6"/>
      <path d="M${tx + tt + 14} ${ty - 6} H${tx + tw - 14 - i * 10} M${tx + tt + 14} ${ty + 6} H${tx + tw - 34 + i * 6}" style="stroke:var(--accent)" stroke-width="3.2" stroke-linecap="round" opacity=".55"/></g>`; }).join("")}</svg>`;
}

/* ───────────── What you get: the marker dotplot, as sc.pl.dotplot draws it ─────────────
   merge_annotations.py write_marker_dotplot: each cluster's top --marker_dotplot_n_top (5) markers grouped under a
   bracket, clusters as rows, standard_scale="var", scanpy's default Reds colour map. Genes and values are made up. */
const DOT_GENES = [["IL7R", "LTB", "TCF7", "CCR7", "MAL"], ["LYZ", "S100A8", "S100A9", "CD14", "FCN1"], ["CD8A", "CD8B", "GZMK", "CCL5", "CD3D"],
                   ["GNLY", "PRF1", "KLRD1", "KLRF1", "GZMB"], ["MS4A1", "CD79A", "CD79B", "BANK1", "CD19"], ["JCHAIN", "MZB1", "IGHG1", "XBP1", "TNFRSF17"]];
const plotT = (x, y, t, a = "middle", cls = "sc-ts") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const DOT_C = 18, DOT_R = 22, DOT_X0 = 40, DOT_Y0 = 54, DOT_LX = 40 + 30 * 18 + 30, DOT_W = DOT_LX + 160;
// [cluster, gene] → [scaled mean, fraction] where a gene is shared; everything else follows its own cluster
const DOT_SHARED = {"0,CD3D": [.85, .9], "2,LTB": [.45, .7], "4,LTB": [.4, .55], "0,CCR7": [1, .62], "2,TCF7": [.35, .45], "3,CCL5": [.8, .9],
  "2,PRF1": [.35, .4], "2,GZMB": [.2, .3], "3,GZMK": [.15, .25], "5,CD79A": [.7, .85], "5,CD79B": [.35, .5], "4,XBP1": [.25, .35],
  "4,MZB1": [.15, .2], "1,LTB": [.1, .3], "3,CD3D": [.1, .2], "4,CD19": [1, .55], "5,MS4A1": [.12, .2]};
const dotVal = (c, gi, g) => {
  const k = DOT_SHARED[`${c},${g}`]; if (k) return k;
  const own = Math.floor(gi / 5) === c, h = ((c * 31 + gi * 17) % 11) / 11;
  return own ? [.72 + .28 * h, .7 + .25 * h] : [.02 + .08 * h, .02 + .1 * h];
};
const reds = t => { const a = [[255, 245, 240], [252, 187, 161], [251, 106, 74], [203, 24, 29], [103, 0, 13]], x = Math.min(.999, Math.max(0, t)) * 4, i = Math.floor(x), f = x - i;
  return `rgb(${a[i].map((v, j) => Math.round(v + (a[i + 1][j] - v) * f)).join(",")})`; };
function plotDotplot() {
  const genes = DOT_GENES.flat(), cx = i => DOT_X0 + i * DOT_C + DOT_C / 2, cy = c => DOT_Y0 + c * DOT_R + DOT_R / 2, bot = DOT_Y0 + 6 * DOT_R;
  let h = `<defs><linearGradient id="dotReds">${[0, .25, .5, .75, 1].map(t => `<stop offset="${t}" stop-color="${reds(t)}"/>`).join("")}</linearGradient></defs>`;
  h += `<rect x="${DOT_X0}" y="${DOT_Y0}" width="${30 * DOT_C}" height="${6 * DOT_R}" fill="none" stroke="var(--line-2)"/>`;
  DOT_GENES.forEach((gs, c) => {                                 // the brackets, one per cluster, with its label
    const x0 = DOT_X0 + c * 5 * DOT_C + 3, x1 = x0 + 5 * DOT_C - 6;
    h += `<path d="M${x0} ${DOT_Y0 - 6} V${DOT_Y0 - 14} H${x1} V${DOT_Y0 - 6}" fill="none" stroke="var(--ink-2)"/>` + plotT((x0 + x1) / 2, DOT_Y0 - 20, c, "middle", "sc-mono-s");
  });
  for (let c = 0; c < 6; c++) {
    h += plotT(DOT_X0 - 10, cy(c) + 4, c, "end", "sc-mono-s");
    genes.forEach((g, i) => { const [m, f] = dotVal(c, i, g); h += `<circle cx="${cx(i)}" cy="${cy(c)}" r="${(8 * Math.sqrt(f)).toFixed(2)}" fill="${reds(m)}" stroke="var(--ink-2)" stroke-width=".3"/>`; });
  }
  genes.forEach((g, i) => h += `<text class="sc-mono-s" transform="translate(${cx(i) + 3.5} ${bot + 6}) rotate(-90)" text-anchor="end">${g}</text>`);
  h += `<text class="sc-ts" transform="translate(12 ${(DOT_Y0 + bot) / 2}) rotate(-90)" text-anchor="middle">leiden</text>`;
  // the legends: scaled mean as a colour bar, the fraction as dot sizes
  h += plotT(DOT_LX, 46, "Mean expression", "start") + plotT(DOT_LX, 60, "in group", "start");
  h += `<rect x="${DOT_LX}" y="70" width="130" height="12" fill="url(#dotReds)" stroke="var(--line-2)"/>`;
  [0, .5, 1].forEach(v => h += `<path d="M${DOT_LX + v * 130} 82 v4" stroke="var(--muted)"/>` + plotT(DOT_LX + v * 130, 100, v));
  h += plotT(DOT_LX, 166, "Fraction of cells", "start") + plotT(DOT_LX, 180, "in group (%)", "start");
  [20, 40, 60, 80, 100].forEach((v, k) => { const x = DOT_LX + 8 + k * 28;
    h += `<circle cx="${x}" cy="206" r="${(8 * Math.sqrt(v / 100)).toFixed(2)}" fill="var(--muted)"/>` + plotT(x, 232, v); });
  return h;
}
