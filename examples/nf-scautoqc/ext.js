/* nf-scautoqc: page-specific parts the framework doesn't have.
   1. The input setup switch (page-wide): which aligner's counts, and whether CellBender output is given. The map's
      sample sheet, the steps, the sheet's format, What you get, Run it and Find anything follow it (pdRedraw).
   2. The QC modes explorer (a deep dive): three ways to make the cluster vote, on one simulated sample. */

/* ───────────── Input setup switch ───────────── */
const SETUP_OPTS = {aligner: [["starsolo", "STARsolo"], ["cellranger", "Cell Ranger"]], cb: [[true, "with"], [false, "without"]]};
function setSetup(key, v) {
  SETUP[key] = v;
  nodeById("sheet").rows = sheetRows();
  [["setupAligner", "aligner"], ["setupCb", "cb"]].forEach(([el, k]) => document.querySelectorAll(`#${el} button`).forEach(b => {
    const on = String(SETUP[k]) === b.dataset.v; b.classList.toggle("on", on); b.setAttribute("aria-checked", on);
  }));
  const st = $("setupState");
  st.className = "state " + (isRec() ? "rec" : "out");
  st.textContent = isRec() ? "✓ recommended setup" : `! outside the recommended setup: ${[!isSS() && "Cell Ranger", !SETUP.cb && "no CellBender"].filter(Boolean).join(", ")}`;
  pdRedraw();
}
[["setupAligner", "aligner"], ["setupCb", "cb"]].forEach(([el, k]) => {
  const box = $(el);
  box.innerHTML = SETUP_OPTS[k].map(([v, t]) => `<button type="button" role="radio" data-v="${v}">${t}</button>`).join("");
  box.querySelectorAll("button").forEach(b => b.onclick = () => setSetup(k, k === "cb" ? b.dataset.v === "true" : b.dataset.v));
});
setSetup("aligner", SETUP.aligner);
// the checks walk every tour view in each of the four setups
[["starsolo", true], ["cellranger", true], ["starsolo", false], ["cellranger", false]].forEach(([al, cb]) => FRAME_VARIANTS.push({
  name: `${al}${cb ? "+cb" : ""}`, apply: () => { if (SETUP.aligner !== al) setSetup("aligner", al); if (SETUP.cb !== cb) setSetup("cb", cb); }}));

/* ───────────── QC modes explorer ─────────────
   One simulated 60-cell sample, run through simplified versions of the three modes in qc.py and
   sctk.multi_resolution_cluster_qc. Every number on screen is computed here, never typed in. */
const SIM = (() => {
  const r = rng(42);
  const groups = [                 // QC-embedding centre, mito range (%), cells failing counts/genes
    {cx: .18, cy: .26, mito: [2, 9],   low: 0},
    {cx: .42, cy: .2,  mito: [4, 16],  low: 1},
    {cx: .2,  cy: .72, mito: [14, 42], low: 1},
    {cx: .48, cy: .66, mito: [42, 76], low: 2},
    {cx: .8,  cy: .76, mito: [55, 95], low: 6},
    {cx: .8,  cy: .28, mito: [8, 30],  low: 5},
  ];
  const cells = [];
  groups.forEach((g, gi) => { for (let k = 0; k < 10; k++) cells.push({
    g: gi, x: Math.min(.97, Math.max(.03, g.cx + gauss(r) * .055)), y: Math.min(.95, Math.max(.05, g.cy + gauss(r) * .055)),
    mito: g.mito[0] + r() * (g.mito[1] - g.mito[0]), low: k < g.low }); });
  const RES = [0.1, 0.4, 0.7, 1.0];   // 4 of the 10 resolutions sctk tries
  const clusterOf = (c, res) => res === 0.1 ? (c.g <= 2 ? 0 : 1)
    : res === 0.4 ? [0, 0, 1, 1, 2, 2][c.g]
    : res === 0.7 ? c.g
    : c.g * 2 + (c.x > groups[c.g].cx ? 1 : 0);
  const WIN = [20, 50, 80];
  const cellPass = w => cells.map(c => !c.low && c.mito <= w);
  function clusterVote(pass, res, minFrac = .5) {           // sctk.clusterwise_qc
    const tot = {}, ok = {};
    cells.forEach((c, i) => { const k = clusterOf(c, res); tot[k] = (tot[k] || 0) + 1; ok[k] = (ok[k] || 0) + (pass[i] ? 1 : 0); });
    const good = {}; Object.keys(tot).forEach(k => good[k] = ok[k] / tot[k] >= minFrac);
    return {good, cell: cells.map(c => good[clusterOf(c, res)])};
  }
  const jaccardFail = (a, b) => {                              // overlap of failing cells
    let i = 0, u = 0; a.forEach((v, k) => { if (!v && !b[k]) i++; if (!v || !b[k]) u++; }); return u ? i / u : 0; };
  function multires(pass) {                                    // sctk.multi_resolution_cluster_qc + qc.py
    const votes = RES.map(res => clusterVote(pass, res));
    const jac = votes.map(v => jaccardFail(pass, v.cell));
    const best = jac.indexOf(Math.max(...jac));
    const frac = cells.map((c, i) => votes.filter(v => v.cell[i]).length / RES.length);
    let bestJ = 0, thr = 0;
    [...new Set(frac)].sort().forEach(t => { const j = jaccardFail(pass, frac.map(f => f >= t)); if (j > bestJ) { bestJ = j; thr = t; } });
    return {votes, best, frac, thr, clusterPassed: votes[best].cell, consensus: frac.map(f => f >= thr)};
  }
  const FLOOR = CONFIG.consensus_floor;
  // original
  const orig = WIN.map(w => clusterVote(cellPass(w), 0.7));
  const origValue = cells.map((c, i) => [...WIN].reverse().reduce((v, w, k) => orig[2 - k].cell[i] ? w : v, 100));
  // multires (cell defaults: mito bound 80)
  const mr = multires(cellPass(80));
  const keepMr = cells.map((c, i) => mr.clusterPassed[i] || (mr.consensus[i] && mr.frac[i] >= FLOOR));
  // combined
  const cb = WIN.map(w => multires(cellPass(w)));
  const cbFloor = cb.map(m => m.consensus.map((v, i) => v && m.frac[i] >= FLOOR));
  const cbProp = [cbFloor[0], cbFloor[1].map((v, i) => v || cbFloor[0][i]), null];
  cbProp[2] = cbFloor[2].map((v, i) => v || cbProp[1][i]);
  const cbValue = cells.map((c, i) => cbProp[0][i] ? 20 : cbProp[1][i] ? 50 : cbProp[2][i] ? 80 : 100);
  return {cells, groups, RES, WIN, clusterOf, cellPass, orig, origValue, mr, keepMr, cb, cbFloor, cbProp, cbValue,
          kept: {original: origValue.map(v => v <= 80), multires: keepMr, combined: cbValue.map(v => v <= 80)}};
})();
const count = arr => arr.filter(Boolean).length;
const N = SIM.cells.length;

// a mini QC-embedding panel: dots are cells, optional boxes are clusters
const QK = kit("qx");
function qPanel(x, y, w, h, o) {
  const X = c => (x + 8 + c.x * (w - 16)).toFixed(1), Y = c => (y + 22 + c.y * (h - 30)).toFixed(1);
  const rad = o.r || 3.2;
  let s = `<g class="ap" ${o.delay != null ? `style="animation-delay:${o.delay}s"` : ""}>
    ${QK.panel(x, y, w, h, 9, o.hl ? "acc" : "box")}
    <text class="${o.titleCls || "sc-ts"}" x="${x + 8}" y="${y + 14}">${o.title}</text>
    ${o.right ? `<text class="${o.rightCls || "sc-ta"}" x="${x + w - 8}" y="${y + 14}" text-anchor="end">${o.right}</text>` : ""}</g>`;
  if (o.res != null) {
    const ks = [...new Set(SIM.cells.map(c => SIM.clusterOf(c, o.res)))];
    ks.forEach((k, j) => {
      const m = SIM.cells.filter(c => SIM.clusterOf(c, o.res) === k);
      const xs = m.map(c => +X(c)), ys = m.map(c => +Y(c)), p = rad + 3;
      const x0 = Math.min(...xs) - p, y0 = Math.min(...ys) - p, x1 = Math.max(...xs) + p, y1 = Math.max(...ys) + p;
      const good = o.good[k];
      s += `<g class="af" style="animation-delay:${((o.delay || 0) + .35 + j * .06).toFixed(2)}s">
        <rect class="${good ? "q-ok" : "q-bad"}" x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${(y1 - y0).toFixed(1)}" rx="6"/>
        ${o.marks ? `<text class="${good ? "sc-ta" : "sc-tw"}" x="${(x1 - 2).toFixed(1)}" y="${(y0 - 3).toFixed(1)}" text-anchor="end">${good ? "✓" : "✗"}</text>` : ""}
        ${o.clusterLabel ? `<text class="sc-mono-s" x="${(x0 + 3).toFixed(1)}" y="${(y0 - 3).toFixed(1)}">${o.clusterLabel(k)}</text>` : ""}</g>`;
    });
  }
  SIM.cells.forEach((c, i) => {
    const st = o.dot(i);                       // "pass" | "fail" | "gold" | {op}
    const cls = st === "pass" ? "q-pass" : st === "gold" ? "q-gold" : st === "fail" ? "q-fail" : "q-frac";
    const extra = typeof st === "object" ? `fill-opacity="${st.op.toFixed(2)}" stroke="${st.keep ? "var(--accent)" : "var(--warn)"}"` : "";
    s += `<circle class="${cls} af" style="animation-delay:${((o.delay || 0) + .15 + i * .004).toFixed(3)}s" cx="${X(c)}" cy="${Y(c)}" r="${rad}" ${extra}/>`;
  });
  return s;
}
const legendPF = (x, y) => `<g class="af" style="animation-delay:.2s">
  <circle class="q-pass" cx="${x + 5}" cy="${y - 4}" r="4"/><text class="sc-ts" x="${x + 14}" y="${y}">passes</text>
  <circle class="q-fail" cx="${x + 70}" cy="${y - 4}" r="4"/><text class="sc-ts" x="${x + 79}" y="${y}">fails</text></g>`;
const legendAll = (x, y) => `<g class="af" style="animation-delay:.2s">
  <circle class="q-pass" cx="${x + 5}" cy="${y - 4}" r="4"/><text class="sc-ts" x="${x + 14}" y="${y}">passes</text>
  <circle class="q-fail" cx="${x + 66}" cy="${y - 4}" r="4"/><text class="sc-ts" x="${x + 75}" y="${y}">fails</text>
  <rect class="q-ok" x="${x + 112}" y="${y - 10}" width="16" height="12" rx="3"/><text class="sc-ts" x="${x + 133}" y="${y}">cluster passes</text>
  <rect class="q-bad" x="${x + 214}" y="${y - 10}" width="16" height="12" rx="3"/><text class="sc-ts" x="${x + 235}" y="${y}">cluster fails</text></g>`;
const passTxt = arr => `${count(arr)} / ${N} pass`;

function compareScene(mode) {
  let s = `<text class="sc-tb af" x="16" y="24">Same simulated sample, three modes</text>` + legendPF(330, 24);
  ["original", "multires", "combined"].forEach((m, k) => {
    const kept = SIM.kept[m];
    s += qPanel(16 + k * 180, 40, 168, 220, {title: m, titleCls: m === mode ? "sc-ta" : "sc-ts", hl: m === mode,
      right: `kept ${count(kept)}`, delay: k * .2, dot: i => kept[i] ? "pass" : "fail"});
  });
  s += `<text class="sc-ts af" style="animation-delay:.9s" x="16" y="290">Filled = kept by <tspan class="sc-mono-s">FINALIZE_QC</tspan>, hollow = removed. Simulated data,</text>
    <text class="sc-ts af" style="animation-delay:.9s" x="16" y="306">simplified: 4 of the 10 resolutions, fixed cutoffs instead of a fitted GMM.</text>`;
  return s;
}
const compareFrame = mode => ({
  t: "Which cells are kept?",
  p: () => `On this simulated sample, <code>original</code> keeps ${count(SIM.kept.original)} of ${N} cells, <code>multires</code> keeps ${count(SIM.kept.multires)} and <code>combined</code> keeps ${count(SIM.kept.combined)}. Original keeps or drops whole clusters at one resolution. Multires can rescue cells that pass at most resolutions. Combined is the strictest: a consensus pass must also clear the ${CONFIG.consensus_floor.toFixed(2)} floor.`,
  kv: [["Kept if", {original: "<code>good_qc_cluster ≤ 80</code>", multires: "<code>keep_multires</code>", combined: "<code>consensus_pass_auto_filter ≤ 80</code>"}[mode]]],
  rule: {original: "finalize keeps <code>good_qc_cluster ≤ 80</code>", multires: "finalize keeps <code>keep_multires</code>", combined: "finalize keeps <code>consensus_pass_auto_filter ≤ 80</code>"}[mode],
  scene: () => compareScene(mode) });

const QMODES = {
  original: { blurb: "default · one clustering, three mito windows", frames: [
    { t: "Three cell-level calls",
      p: () => "A GMM sets per-sample cutoffs for counts, genes, spliced share and mitochondrial share. The mitochondrial upper bound is tried at 20, 50 and 80 %, so every cell gets three pass/fail calls.",
      kv: [["Adds", "<code>good_qc_cell_mito20</code>, <code>…50</code>, <code>…80</code>"]],
      rule: "a cell passes a window if every metric is inside its GMM cutoff, with <code>percent_mito</code> ≤ the window",
      scene: () => legendPF(400, 24) + `<text class="sc-tb af" x="16" y="24">Cell-level calls per window</text>` +
        SIM.WIN.map((w, k) => { const p = SIM.cellPass(w); return qPanel(16 + k * 180, 40, 168, 250, {title: `mito ≤ ${w} %`, right: passTxt(p), delay: k * .25, dot: i => p[i] ? "pass" : "fail"}); }).join("") },
    { t: "One vote per cluster",
      p: () => "Cells are clustered once on all eight QC metrics. In each window, a cluster passes when at least half its cells pass, and every cell takes its cluster's call. A few failing cells in a good cluster are kept; a few passing cells in a bad cluster are lost.",
      kv: [["Adds", "<code>good_qc_cluster_mito20</code>, <code>…50</code>, <code>…80</code>"]],
      rule: "a cluster passes a window if ≥ 50 % of its cells pass (<code>min_frac</code> 0.5)",
      scene: () => legendAll(250, 24) + `<text class="sc-tb af" x="16" y="24">Cluster vote per window</text>` +
        SIM.WIN.map((w, k) => { const v = SIM.orig[k]; return qPanel(16 + k * 180, 40, 168, 250, {title: `mito ≤ ${w} %`, right: passTxt(v.cell), delay: k * .25,
          res: 0.7, good: v.good, dot: i => v.cell[i] ? "pass" : "fail"}); }).join("") },
    { t: "Collapse to one number",
      p: () => "<code>pass_auto_filter</code> stores the strictest window whose cluster vote a cell passed: 20, 50 or 80, or 100 if it failed all three. You can tighten the filter later by changing one number, without rerunning QC.",
      kv: [["Adds", "<code>pass_auto_filter</code>, <code>good_qc_cluster</code>"]],
      rule: "<code>pass_auto_filter</code> = smallest window passed (20 / 50 / 80), else 100",
      scene: () => {
        const v = SIM.origValue, byCluster = {}; SIM.cells.forEach((c, i) => byCluster[c.g] = v[i]);
        let s = `<text class="sc-tb af" x="16" y="24">pass_auto_filter per cluster</text>` +
          qPanel(16, 40, 320, 270, {title: "one clustering", right: `${count(v.map(x => x <= 80))} / ${N} ≤ 80`, res: 0.7,
            good: Object.fromEntries(Object.entries(byCluster).map(([k, x]) => [k, x <= 80])), clusterLabel: k => byCluster[k],
            dot: i => v[i] <= 80 ? "pass" : "fail", r: 4});
        [[20, "passes even the strictest window"], [50, "passes at mito ≤ 50 %"], [80, "passes only at mito ≤ 80 %"], [100, "fails every window: removed"]].forEach(([n, d], k) => {
          const c = count(v.map(x => x === n));
          s += `<g class="af" style="animation-delay:${(1 + k * .15).toFixed(2)}s"><text class="sc-mono" x="356" y="${84 + k * 46}">${n}</text>
            <text class="sc-t" x="390" y="${84 + k * 46}">${c} cells</text><text class="sc-ts" x="356" y="${100 + k * 46}">${d}</text></g>`;
        });
        return s + `<text class="sc-ta af" style="animation-delay:1.8s" x="356" y="280">finalize keeps ≤ 80</text>`;
      } },
    compareFrame("original")] },

  multires: { blurb: "one window · many resolutions", frames: [
    { t: "One cell-level call",
      p: () => "The GMM runs once, with the mitochondrial bound fixed: 80 % for cells, 20 % for nuclei. Each cell gets a single <code>cell_passed_qc</code>.",
      kv: [["Adds", "<code>cell_passed_qc</code>"]],
      rule: "one window only: <code>percent_mito</code> ≤ 80 (cell) or ≤ 20 (nuclei)",
      scene: () => { const p = SIM.cellPass(80); return `<text class="sc-tb af" x="16" y="24">Cell-level calls, mito ≤ 80 %</text>` + legendPF(400, 24) +
        qPanel(16, 40, 528, 270, {title: "QC embedding", right: passTxt(p), dot: i => p[i] ? "pass" : "fail", r: 4.5}); } },
    { t: "Vote at every resolution",
      p: () => `Clustering is repeated at resolutions 0.1 to 1.0 (4 of the 10 shown). Low resolutions give a few big clusters, high ones many small clusters, so a borderline cell can pass at one and fail at another. <code>cluster_passed_qc</code> uses the resolution whose failing cells best match the cell-level calls: here ${SIM.RES[SIM.mr.best].toFixed(1)}.`,
      kv: [["Adds", "<code>cluster_passed_qc</code> (at the best-matching resolution)"]],
      rule: "best resolution = highest Jaccard overlap between cell-level and cluster-level failing cells",
      scene: () => `<text class="sc-tb af" x="16" y="24">Votes at 4 resolutions</text>` + legendAll(250, 24) +
        SIM.RES.map((res, k) => { const v = SIM.mr.votes[k], best = k === SIM.mr.best;
          return qPanel(16 + k * 134, 40, 126, 230, {title: `res ${res.toFixed(1)}`, right: best ? "best" : "", hl: best, delay: k * .2,
            res, good: v.good, dot: i => v.cell[i] ? "pass" : "fail", r: 2.8}); }).join("") +
        `<text class="sc-ts af" style="animation-delay:1.2s" x="16" y="296">Each cell's <tspan class="sc-mono-s">consensus_fraction</tspan> = share of resolutions where its cluster passed.</text>` },
    { t: "Consensus, then rescue",
      p: () => `A cut-off on <code>consensus_fraction</code> is chosen to match the cell-level calls best (here ${SIM.mr.thr.toFixed(2)}). A cell is kept if its cluster passed at the best resolution, or if it passes the consensus and its fraction is at least <code>--consensus_floor</code> (${CONFIG.consensus_floor.toFixed(2)}).`,
      kv: [["Adds", "<code>consensus_fraction</code>, <code>consensus_passed_qc</code>, <code>keep_multires</code>"]],
      rule: "<code>keep_multires</code> = <code>cluster_passed_qc</code> or (<code>consensus_passed_qc</code> and fraction ≥ 0.90)",
      scene: () => {
        let s = `<text class="sc-tb af" x="16" y="24">Darker = passed at more resolutions</text>` +
          qPanel(16, 40, 330, 270, {title: "consensus_fraction", right: `kept ${count(SIM.keepMr)}`, r: 4.5,
            dot: i => ({op: .12 + .88 * SIM.mr.frac[i], keep: SIM.keepMr[i]})});
        [0, .25, .5, .75, 1].forEach((f, k) => s += `<circle class="q-frac af" style="animation-delay:1s" cx="${372 + k * 34}" cy="70" r="7" fill-opacity="${(.12 + .88 * f).toFixed(2)}" stroke="var(--accent)"/>
          <text class="sc-ts af" style="animation-delay:1s" x="${372 + k * 34}" y="94" text-anchor="middle">${f}</text>`);
        s += `<g class="af" style="animation-delay:1.3s"><circle cx="372" cy="132" r="6" class="q-frac" fill-opacity=".6" stroke="var(--accent)"/><text class="sc-t" x="386" y="136">ring: kept</text>
          <circle cx="372" cy="158" r="6" class="q-frac" fill-opacity=".6" stroke="var(--warn)"/><text class="sc-t" x="386" y="162">ring: removed</text>
          <text class="sc-ts" x="362" y="204">cut-off chosen: ${SIM.mr.thr.toFixed(2)}</text>
          <text class="sc-ts" x="362" y="222">consensus floor: ${CONFIG.consensus_floor.toFixed(2)}</text>
          <text class="sc-ts" x="362" y="240">best resolution: ${SIM.RES[SIM.mr.best].toFixed(1)}</text></g>`;
        return s;
      } },
    compareFrame("multires")] },

  combined: { blurb: "three windows × many resolutions", frames: [
    { t: "A grid of votes",
      p: () => "The multi-resolution vote runs inside each mitochondrial window: three windows, each with its own GMM call and its own clusterings at every resolution.",
      kv: [["Adds", "<code>good_qc_cell_mitoX</code>, <code>good_qc_cluster_mitoX</code>, <code>consensus_fraction_mitoX</code>"]],
      rule: "one multires run per window: mito ≤ 20, ≤ 50, ≤ 80",
      scene: () => {
        let s = `<text class="sc-tb af" x="16" y="24">Windows × resolutions</text>` + legendAll(250, 24);
        SIM.RES.forEach((res, k) => s += `<text class="sc-ts af" x="${137 + k * 112}" y="48" text-anchor="middle">res ${res.toFixed(1)}</text>`);
        SIM.WIN.forEach((w, row) => {
          s += `<text class="sc-mono af" x="16" y="${96 + row * 92}">mito</text><text class="sc-mono af" x="16" y="${110 + row * 92}">≤ ${w}</text>`;
          SIM.RES.forEach((res, k) => { const v = SIM.cb[row].votes[k];
            s += qPanel(84 + k * 112, 56 + row * 90, 106, 82, {title: "", res, good: v.good, delay: row * .25 + k * .06, dot: i => v.cell[i] ? "pass" : "fail", r: 1.9}); });
        });
        return s;
      } },
    { t: "Consensus per window, with the floor",
      p: () => `Each window gets its own <code>consensus_fraction</code> and its own Jaccard-matched cut-off. Unlike multires, the floor is required, not just a rescue route: a consensus pass also needs a fraction of at least ${CONFIG.consensus_floor.toFixed(2)}.`,
      kv: [["Adds", "<code>consensus_passed_qc_mito20</code>, <code>…50</code>, <code>…80</code>"]],
      rule: "<code>consensus_passed_qc_mitoX</code> = fraction ≥ cut-off and fraction ≥ 0.90",
      scene: () => legendPF(400, 24) + `<text class="sc-tb af" x="16" y="24">Consensus pass per window</text>` +
        SIM.WIN.map((w, k) => { const p = SIM.cbFloor[k]; return qPanel(16 + k * 180, 40, 168, 250, {title: `mito ≤ ${w} %`, right: passTxt(p), delay: k * .25, dot: i => p[i] ? "pass" : "fail"}); }).join("") },
    { t: "Stricter passes count upward",
      p: () => "A pass at mito ≤ 20 also counts at 50 and 80, and a pass at 50 counts at 80. <code>consensus_pass_auto_filter</code> then stores the strictest window passed, as in original mode.",
      kv: [["Adds", "<code>consensus_pass_auto_filter</code> (20 / 50 / 80 / 100)"]],
      rule: "<code>consensus_pass_auto_filter</code> = smallest window passed after propagation, else 100",
      scene: () => {
        let s = `<text class="sc-tb af" x="16" y="24">After propagation</text>
          <g class="af" style="animation-delay:.2s"><circle class="q-gold" cx="331" cy="20" r="4"/><text class="sc-ts" x="340" y="24">added from a stricter window</text></g>`;
        SIM.WIN.forEach((w, k) => { const p = SIM.cbProp[k], own = SIM.cbFloor[k];
          s += qPanel(16 + k * 180, 40, 168, 250, {title: `mito ≤ ${w} %`, right: passTxt(p), delay: k * .25, dot: i => own[i] ? "pass" : p[i] ? "gold" : "fail"});
          if (k < 2) s += `<text class="sc-ta af" style="animation-delay:${(.6 + k * .25).toFixed(2)}s" x="${190 + k * 180}" y="170" text-anchor="middle">→</text>`; });
        return s + `<text class="sc-ts af" style="animation-delay:1.2s" x="16" y="310"><tspan class="sc-mono-s">FINALIZE_QC</tspan> keeps cells passing at mito ≤ 80 after propagation.</text>`;
      } },
    compareFrame("combined")] },
};

pdExplorer("qx", {modes: QMODES, first: CONFIG.qc_mode, label: "QC modes", kit: QK, check: "qc mode",
  topic: {step: "runqc", n: 1, t: "How clusters vote", p: "All three modes compute the same metrics and fit per-sample GMM cutoffs; they differ in how cell-level calls become a keep-or-remove decision (<code>--qc_mode</code>). The 60-cell sample is simulated, and every number is computed with the same rules as <code>qc.py</code>."}});

/* ───────────── Inside automatic QC: where the GMM draws a cutoff (--gmm_cutoff) ─────────────
   sctk fit_gaussian, as cellwise_qc calls it: log1p the metric, fit a Gaussian mixture to the cells inside the
   fixed limits (n_counts ≥ 1,000 for cells), evaluate its density on 500 points across all cells (in a space
   stretched so the fitted range spans 5), and cut where the density falls below 0.05. inner: the nearest such
   point to the peak; outer: one step past the furthest point still at or above 0.05. Simulated: 355 cells, and
   the two components they were drawn from stand in for the BIC-chosen fit. */
const GX = (() => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, nrm = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const parts = [[250, 8.5, .35, "cell"], [45, 7.25, .16, "low"], [60, 6.2, .4, "debris"]];
  const x = parts.flatMap(([n, m, sd, kind]) => Array.from({length: n}, () => ({v: m + nrm() * sd, kind})));
  const lo = Math.log1p(1000), fit = x.filter(c => c.v >= lo), xs = x.map(c => c.v);
  const comps = parts.slice(0, 2).map(([n, m, sd]) => ({w: fit.filter(c => Math.abs(c.v - m) < Math.abs(c.v - (m === 8.5 ? 7.25 : 8.5))).length, m, sd}));
  const wsum = comps.reduce((a, c) => a + c.w, 0); comps.forEach(c => c.w /= wsum);
  const fv = fit.map(c => c.v), f = 5 / (Math.max(...fv) - Math.min(...fv));
  const xmin = Math.min(...xs), xmax = Math.max(...xs), grid = Array.from({length: 500}, (_, i) => xmin + i * (xmax - xmin) / 499);
  const pdf = v => comps.reduce((a, c) => a + c.w / (c.sd * f * Math.sqrt(2 * Math.PI)) * Math.exp(-((v - c.m) ** 2) / (2 * c.sd * c.sd)), 0);
  const y0 = grid.map(pdf), peak = grid[y0.indexOf(Math.max(...y0))];
  const below = grid.map((g, i) => i).filter(i => grid[i] < peak && y0[i] < .05), above = grid.map((g, i) => i).filter(i => grid[i] < peak && y0[i] >= .05);
  const cut = {inner: grid[Math.max(...below)], outer: grid[Math.max(0, Math.min(...above) - 1)]};
  const kept = k => x.filter(c => c.v >= cut[k]).length;
  return {x, comps, f, pdf, peak, cut, kept, N: x.length, nfit: fit.length, lo, keptKind: (k, kind) => x.filter(c => c.kind === kind && c.v >= cut[k]).length, n: kind => x.filter(c => c.kind === kind).length};
})();
const GK = kit("gx"), X0 = 46, X1 = 540, YB = 262, YT = 52, XR = [5, 10.2];
const gxX = v => X0 + (v - XR[0]) / (XR[1] - XR[0]) * (X1 - X0);
const cnt = v => Math.round(Math.expm1(v)).toLocaleString("en");
function gxScene(o = {}) {
  const bw = .1, bins = {};
  GX.x.forEach(c => { const b = Math.floor(c.v / bw); (bins[b] = bins[b] || {n: 0, low: 0}).n++; if (c.kind === "low") bins[b].low++; });
  const maxN = Math.max(...Object.values(bins).map(b => b.n)), H = YB - YT, yN = n => YB - n / maxN * H * .92;
  const dens = d => YB - d * GX.f * bw * GX.nfit / maxN * H * .92;   // the mixture's density on the histogram's scale
  let h = `<text class="sc-tb af" x="16" y="24">${o.title || "n_counts of one sample, log scale"}</text>` + GK.defs;
  h += `<path class="sc-axis" d="M${X0} ${YB} H${X1}"/>` + [300, 1000, 3000, 10000].map(v => `<path class="sc-axis" d="M${gxX(Math.log1p(v))} ${YB} v4"/><text class="sc-ts" x="${gxX(Math.log1p(v))}" y="${YB + 16}" text-anchor="middle">${v >= 1000 ? v / 1000 + "k" : v}</text>`).join("");
  Object.entries(bins).forEach(([b, v]) => {
    const x = gxX(+b * bw), out = o.cut != null && (+b + 1) * bw <= o.cut, hl = o.hlLow && v.low;
    h += `<rect x="${x.toFixed(1)}" y="${yN(v.n).toFixed(1)}" width="${(gxX(bw) - gxX(0) - 1).toFixed(1)}" height="${(YB - yN(v.n)).toFixed(1)}" rx="1" fill="${out ? "var(--line-2)" : hl ? "var(--gold)" : GK.url("barV")}" opacity="${out ? .5 : .85}"/>`;
  });
  const pl = gxX(GX.lo);
  h += `<g class="af"><path d="M${pl} ${YT - 10} V${YB}" stroke="var(--ink-2)" stroke-width="1.2" stroke-dasharray="4 4"/><text class="sc-ts" x="${pl - 5}" y="${YT - 2}" text-anchor="end">fit starts at 1,000 counts →</text></g>`;
  if (o.curve) {
    const pts = []; for (let v = XR[0]; v <= XR[1]; v += .02) pts.push(`${gxX(v).toFixed(1)} ${dens(GX.pdf(v)).toFixed(1)}`);
    if (o.comps) GX.comps.forEach(c => { const q = []; for (let v = XR[0]; v <= XR[1]; v += .02) q.push(`${gxX(v).toFixed(1)} ${dens(c.w / (c.sd * GX.f * Math.sqrt(2 * Math.PI)) * Math.exp(-((v - c.m) ** 2) / (2 * c.sd * c.sd))).toFixed(1)}`);
      h += `<path d="M${q.join(" L")}" fill="none" stroke="var(--ink-2)" stroke-width="1" stroke-dasharray="3 3" opacity=".7"/>`; });
    h += `<path class="af" d="M${pts.join(" L")}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
  }
  if (o.thresh) { const y = dens(.05); h += `<g class="af" style="animation-delay:.4s"><path d="M${X0} ${y} H${X1}" stroke="var(--warn)" stroke-width="1.2" stroke-dasharray="5 4"/><text class="sc-tw" x="${X1}" y="${y - 5}" text-anchor="end">density 0.05</text></g>`; }
  (o.cuts || []).forEach(([k, lab, cls], j) => { const x = gxX(GX.cut[k]);
    h += `<g class="af" style="animation-delay:${.7 + j * .3}s"><path d="M${x} ${YT - 4} V${YB}" stroke="var(--${cls})" stroke-width="2.2"/><text class="sc-ta" x="${x + 5}" y="${YT + 8 + j * 16}" style="fill:var(--${cls})">${lab}: ${cnt(GX.cut[k])}</text></g>`; });
  if (o.walk) { const y = YB - 14, a = gxX(GX.peak), b = gxX(GX.cut[o.walk]);
    h += `<g class="af" style="animation-delay:.6s"><path d="M${o.walk === "inner" ? a : gxX(XR[0] + .2)} ${y} H${o.walk === "inner" ? b + 6 : b - 6}" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#gxArr)"/></g>`; }
  return `<defs><marker id="gxArr" viewBox="0 0 8 8" refX="6" refY="4" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--accent)"/></marker></defs>` + h;
}
const gxCompare = {
  t: "inner or outer: who stays",
  p: () => `Same sample, both settings. <code>inner</code> cuts at ${cnt(GX.cut.inner)} counts and keeps ${GX.kept("inner")} of ${GX.N} cells; <code>outer</code> cuts at ${cnt(GX.cut.outer)} and keeps ${GX.kept("outer")}. The difference is the small bump of ${GX.n("low")} low-count cells (gold): <code>inner</code> stops at the dip before it, <code>outer</code> takes it in (${GX.keptKind("outer", "low")} of them).`,
  kv: [["Side", "<code>n_counts</code> and <code>n_genes</code> use only the low cutoff, <code>percent_mito</code> only the high one, <code>percent_spliced</code> both; each side follows the same rule"]],
  rule: "if fewer than 10 % of cells pass a metric, its fixed limit is used instead (1,000 counts for cells)",
  scene: () => gxScene({title: "Both cutoffs on the same sample", curve: true, thresh: true, hlLow: true, cuts: [["inner", "inner", "accent"], ["outer", "outer", "gold"]]})};
const gxFrames = k => [
  {t: "One metric, one sample", p: () => `Each QC metric is fitted on its own, per sample. <code>n_counts</code> is taken on a log scale, and only the ${GX.nfit} cells above the fixed limit (1,000 counts for cells, 300 for nuclei) go into the fit; the ${GX.N - GX.nfit} below it are not modelled.`,
   kv: [["Limits", "<code>bin/qc.py</code>, or your <code>--metrics_csv</code>"]], rule: "fit only the cells inside the metric's fixed limits",
   scene: () => gxScene()},
  {t: "A mixture of Gaussians", p: () => `A Gaussian mixture is fitted to those cells; the number of components (1 to 10) is the one with the lowest BIC. Here two: the main population and a smaller bump of low-count cells. The solid line is their sum.`,
   kv: [["Tool", "<code>sctk.fit_gaussian</code>, scikit-learn <code>GaussianMixture</code>"]], rule: "keep the mixture with the lowest BIC",
   scene: () => gxScene({curve: true, comps: true})},
  k === "inner"
    ? {t: "inner: the nearest dip", p: () => `From the peak, walk left until the density first drops below 0.05. That point is the cutoff: ${cnt(GX.cut.inner)} counts. A dip between two bumps counts, so the smaller bump is cut off.`,
       kv: [["Cutoff", `${cnt(GX.cut.inner)} counts`], ["Kept", `${GX.kept("inner")} of ${GX.N} cells`]], rule: "cutoff = the point nearest the peak, on its left, where the density is below 0.05",
       scene: () => gxScene({curve: true, thresh: true, walk: "inner", cut: GX.cut.inner, cuts: [["inner", "inner", "accent"]]})}
    : {t: "outer: the furthest edge", p: () => `From the left edge, find the furthest point (left of the peak) where the density is still at or above 0.05, and step one past it. That is the cutoff: ${cnt(GX.cut.outer)} counts. A dip in between doesn't stop it, so the smaller bump stays.`,
       kv: [["Cutoff", `${cnt(GX.cut.outer)} counts`], ["Kept", `${GX.kept("outer")} of ${GX.N} cells`]], rule: "cutoff = one step past the furthest point, left of the peak, where the density is still ≥ 0.05",
       scene: () => gxScene({curve: true, thresh: true, walk: "outer", cut: GX.cut.outer, cuts: [["outer", "outer", "gold"]]})},
  gxCompare];
pdExplorer("gx", {modes: {inner: {blurb: "default · the nearest dip", frames: gxFrames("inner")}, outer: {blurb: "the furthest edge", frames: gxFrames("outer")}},
  first: CONFIG.gmm_cutoff, label: "GMM cutoff", kit: GK, check: "gmm cutoff",
  topic: {step: "runqc", n: 0, t: "How each cutoff is drawn", p: "Before any cluster votes, every cell is checked against per-sample cutoffs that a Gaussian mixture finds for each metric. <code>--gmm_cutoff</code> decides where on the fitted curve the cutoff falls. The sample is simulated; the cutoffs are computed with the rule in <code>sctk.fit_gaussian</code>."}});

/* ───────────── Inside integration: which genes scVI learns from (--hvg_strategy) ─────────────
   bin/integration.py: after dropping stringent doublets and cell-cycle genes, cell_nuclei_union picks the top
   --n_top_genes in cells and in nuclei separately (cell_or_nuclei) and takes their union; global picks one top
   --n_top_genes over every cell. Simulated: 12 genes, 300 cells and 100 nuclei, top 4 instead of 5,000; each
   gene's variance of log expression stands in for Seurat v3's standardised variance, and the pooled variance
   (within each group, plus the gap between the groups' means) for what one ranking over both sees. */
const HX = (() => {
  const G = [["A", 2.0, 1.6, 2.0, .2], ["B", 1.5, 1.4, 1.4, .3], ["C", 1.0, 1.2, 1.1, .2], ["D", 2.2, 1.1, 2.0, .9], ["E", 1.8, .4, 1.9, 1.5], ["F", .8, .3, .9, 1.3],
             ["G", 1.2, .2, 1.1, 1.1], ["H", 3.0, .3, .6, .3], ["I", .5, .2, 2.6, .3], ["J", 1.0, .6, 1.0, .5], ["K", 1.4, .5, 1.3, .4], ["L", .9, .3, 1.0, .6]]
    .map(([g, mc, vc, mn, vn]) => ({g, mc, vc, mn, vn}));
  const nc = 300, nn = 100, wc = nc / (nc + nn), wn = 1 - wc, TOP = 4;
  G.forEach(x => { x.within = wc * x.vc + wn * x.vn; x.gap = wc * wn * (x.mc - x.mn) ** 2; x.vg = x.within + x.gap; });
  const top = key => [...G].sort((a, b) => b[key] - a[key]).slice(0, TOP).map(x => x.g);
  const tc = top("vc"), tn = top("vn"), tg = top("vg"), union = G.filter(x => tc.includes(x.g) || tn.includes(x.g)).map(x => x.g);
  const group = g => tc.includes(g) && tn.includes(g) ? "both" : tc.includes(g) ? "cell_only" : tn.includes(g) ? "nuclei_only" : "not_highly_variable";
  return {G, nc, nn, TOP, tc, tn, tg, union, group};
})();
const HK = kit("hx");
function hxBars(key, picked, title, o = {}) {
  const max = Math.max(...HX.G.map(x => x[key])), W = 380;
  let h = `<text class="sc-tb af" x="16" y="24">${title}</text>`;
  HX.G.forEach((x, i) => {
    const y = 44 + i * 21, on = picked.includes(x.g), w = x[key] / max * W;
    h += `<g class="af" style="animation-delay:${(i * .04).toFixed(2)}s"><text class="sc-mono" x="34" y="${y + 12}" text-anchor="end">${x.g}</text>`;
    if (o.split) { const a = x.within / max * W;
      h += `<rect x="44" y="${y}" width="${a.toFixed(1)}" height="15" rx="3" fill="${on ? HK.url("barV") : "var(--line-2)"}"/><rect x="${(44 + a).toFixed(1)}" y="${y}" width="${(w - a).toFixed(1)}" height="15" rx="3" fill="var(--gold)" opacity="${on ? 1 : .5}"/>`;
    } else h += `<rect x="44" y="${y}" width="${w.toFixed(1)}" height="15" rx="3" fill="${on ? HK.url("barV") : "var(--line-2)"}"/>`;
    h += `<text class="sc-ts" x="${(50 + w).toFixed(1)}" y="${y + 12}">${x[key].toFixed(2)}${on ? " ✓" : ""}</text></g>`;
  });
  if (o.split) h += `<g class="af"><rect x="440" y="44" width="12" height="10" rx="2" fill="var(--accent)"/><text class="sc-ts" x="458" y="53">within groups</text>
    <rect x="440" y="62" width="12" height="10" rx="2" fill="var(--gold)"/><text class="sc-ts" x="458" y="71">cells vs nuclei gap</text></g>`;
  return h;
}
function hxGroups() {
  let h = `<text class="sc-tb af" x="16" y="24">One object, two kinds of profile</text>`;
  [["cell", HX.nc, 16, 1], ["nuclei", HX.nn, 290, 2]].forEach(([lab, n, x, t], j) => {
    h += `<g class="ap" style="animation-delay:${j * .2}s">${HK.panel(x, 40, 254, 230, 12)}<text class="sc-mono" x="${x + 14}" y="62">cell_or_nuclei = ${lab}</text>
      <text class="sc-ts" x="${x + 14}" y="80">${n} ${lab === "cell" ? "cells" : "nuclei"}</text>`;
    for (let i = 0; i < (lab === "cell" ? 15 : 5); i++) h += HK.cell(x + 40 + (i % 5) * 44, 115 + Math.floor(i / 5) * 46, 13, t, i + j * 20);
    h += `</g>`;
  });
  return h + `<text class="sc-ts af" x="16" y="296">Nuclei keep less of the cytoplasm and more unspliced RNA, so the same gene can look different in each.</text>
    <text class="sc-ts af" x="16" y="312">Stringent doublets and cell-cycle genes are left out before any ranking.</text>`;
}
const hxCompare = {
  t: "Which genes scVI gets",
  p: () => `<code>cell_nuclei_union</code> keeps ${HX.union.length} genes: the top ${HX.TOP} of each group, ${HX.union.filter(g => HX.group(g) === "both").length} shared. <code>global</code> keeps ${HX.TOP}: ${HX.tg.join(", ")}. Gene H makes the global list only because cells and nuclei differ in it, and the nuclei-variable genes (${HX.tn.filter(g => !HX.tg.includes(g)).join(", ")}) are missed.`,
  kv: [["Adds", "var <code>highly_variable</code>, <code>highly_variable_group</code>"]],
  rule: "<code>cell_nuclei_union</code> can keep more than <code>--n_top_genes</code> genes; <code>global</code> keeps exactly that many",
  scene: () => {
    const col = g => ({both: "var(--accent)", cell_only: "var(--accent-2)", nuclei_only: "var(--gold)"})[HX.group(g)];
    let h = `<text class="sc-tb af" x="16" y="24">The genes each strategy keeps</text>`;
    [["cell_nuclei_union", HX.union, 16], ["global", HX.tg, 300]].forEach(([lab, gs, x], j) => {
      h += `<g class="ap" style="animation-delay:${j * .3}s">${HK.panel(x, 40, 244, 220, 12, j ? "box" : "acc")}<text class="sc-mono" x="${x + 14}" y="62">${lab}</text><text class="sc-ts" x="${x + 14}" y="78">${gs.length} genes</text>`;
      gs.forEach((g, i) => { const yy = 100 + i * 21; h += `<text class="sc-mono" x="${x + 18}" y="${yy}">${g}</text><text class="sc-ts" x="${x + 40}" y="${yy}" style="fill:${j ? "var(--ink-2)" : col(g)}">${j ? "global" : HX.group(g)}</text>`; });
      h += `</g>`;
    });
    return h + `<text class="sc-ts af" x="16" y="290">highly_variable_group records which list a gene came from.</text>`;
  }};
const HXMODES = {
  cell_nuclei_union: {blurb: "default · per group, then the union", frames: [
    {t: "Cells and nuclei in one object", p: () => `A run can mix single-cell and single-nucleus samples; the sample sheet's <code>cell_or_nuclei</code> column says which. Here ${HX.nc} cells and ${HX.nn} nuclei.`,
     kv: [["Reads", "obs <code>cell_or_nuclei</code>"]], rule: "rank genes separately for <code>cell</code> and <code>nuclei</code>", scene: hxGroups},
    {t: "The top genes in cells", p: () => `Genes are ranked by how variable they are across the cells alone; the top ${HX.TOP} (5,000 in a real run, <code>--n_top_genes</code>) are kept: ${HX.tc.join(", ")}.`,
     kv: [["Kept", HX.tc.join(", ")]], rule: "top <code>--n_top_genes</code> by variance, within cells", scene: () => hxBars("vc", HX.tc, "Variance across cells")},
    {t: "The top genes in nuclei", p: () => `The same ranking across the nuclei alone gives a different top ${HX.TOP}: ${HX.tn.join(", ")}. Genes E, F and G vary among nuclei but barely among cells.`,
     kv: [["Kept", HX.tn.join(", ")]], rule: "top <code>--n_top_genes</code> by variance, within nuclei", scene: () => hxBars("vn", HX.tn, "Variance across nuclei")},
    hxCompare]},
  global: {blurb: "one ranking over every cell", frames: [
    {t: "Cells and nuclei in one object", p: () => `<code>global</code> ignores <code>cell_or_nuclei</code> and ranks genes once, over all ${HX.nc + HX.nn} profiles.`,
     kv: [["Reads", "every kept cell"]], rule: "rank genes once, over every cell", scene: hxGroups},
    {t: "One ranking over both", p: () => `Across both groups together, a gene's variance has two parts: how much it varies within each group, and how far apart the groups' means are (gold). Gene H barely varies within either group, but cells and nuclei differ in it.`,
     kv: [["Variance", "within groups + the cells vs nuclei gap"]], rule: "pooled variance = within each group + the gap between the groups' means", scene: () => hxBars("vg", HX.tg, "Variance across every cell", {split: true})},
    {t: "The top genes overall", p: () => `The top ${HX.TOP}: ${HX.tg.join(", ")}. Cells outnumber nuclei three to one, so their variable genes dominate; the nuclei-variable genes don't make it.`,
     kv: [["Kept", HX.tg.join(", ")]], rule: "top <code>--n_top_genes</code> by variance, over every cell", scene: () => hxBars("vg", HX.tg, "Variance across every cell")},
    hxCompare]},
};
pdExplorer("hx", {modes: HXMODES, first: CONFIG.hvg_strategy, label: "HVG strategy", kit: HK, check: "hvg strategy",
  topic: {step: "integ", t: "Which genes scVI learns from", p: "scVI trains on highly variable genes. With cells and nuclei in one run, <code>--hvg_strategy</code> decides whether they are chosen per group or all at once. The 12 genes are simulated and ranked with a simplified version of what <code>bin/integration.py</code> does."}});
