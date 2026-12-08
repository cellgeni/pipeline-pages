/* nf-demultiplex-matfet: drawings. Scenes (one per step or part, §6), the Which mode? scale (§7), the intro's
   four beats and the operation motif (§11). Built with kit(P) from framework/src/lib.js. */

/* ───────────── Scenes (§6) ─────────────
   One function per chapter part, returning the inside of a 560 × 330 SVG. Numbers shown are from the
   repository's docs and validation runs; drawings without numbers are illustrations and say so. */
const T = (cls, x, y, s, extra = "") => `<text class="${cls}" x="${x}" y="${y}" ${extra}>${s}</text>`;

function sceneCount() {                       // 1 · SOUPORCELL in pregnancy mode
  const k = kit("s1");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 64, 128, 150, "gold")}
    ${T("sc-mono", 30, 96, "sample.bam")}${T("sc-ts", 30, 122, "reads with")}${T("sc-ts", 30, 140, "CB / UB tags")}
    ${T("sc-ts", 30, 172, "+ filtered barcodes")}</g>`;
  h += wire("M146 139 H178", .45);
  h += `<g class="ap" ${D(0, .6)}>${k.panel(182, 94, 170, 90, 12)}
    ${T("sc-mono", 198, 126, "souporcell.sh")}${T("sc-ts", 198, 150, "remap, then count alleles")}${T("sc-ts", 198, 168, "at 1000 Genomes SNPs")}</g>`;
  h += wire("M352 124 C368 124 370 94 384 94", 1.1) + wire("M352 154 C368 154 370 214 384 214", 1.25);
  h += `<g class="ap" ${D(0, 1.4)}>${k.file(388, 52, 156, 84, "acc")}
    ${T("sc-ta", 402, 84, "allele counts")}${T("sc-mono", 402, 110, "alt.mtx ref.mtx")}</g>`;
  h += `<g class="ap" ${D(0, 1.6)}>${k.panel(388, 176, 156, 78, 10)}
    ${T("sc-mono", 402, 206, "clusters.tsv")}${T("sc-ts", 402, 230, "k = 2, kept as a check")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 300, "Counts go on to the group; this library's own k = 2 clusters are a diagnostic only.")}</g>`;
  return h;
}

function sceneMerge() {                       // 2a · BUILD_GROUP_MATRIX
  const k = kit("s2a");
  let h = ARROW + k.defs;
  ["A", "B", "C"].forEach((L, i) => {
    const y = 44 + i * 80;
    h += `<g class="ap" ${D(i)}>${k.panel(16, y, 124, 60, 10)}${T("sc-mono", 30, y + 26, `library ${L}`)}${T("sc-ts", 30, y + 46, "alt / ref counts")}</g>`;
  });
  h += wire("M142 74 C170 74 170 112 194 112", .5) + wire("M142 154 H194", .6) + wire("M142 234 C170 234 170 196 194 196", .7);
  h += `<g class="ap" ${D(0, .9)}>${k.panel(198, 52, 346, 200, 14, "acc")}${T("sc-tb", 214, 80, "group matrix")}
    ${T("sc-ts", 330, 80, "one per pregnancy")}</g>`;
  [["acc", "cells of A"], ["gold", "cells of B"], ["box", "cells of C"]].forEach(([role, s], i) => {
    const x = 214 + i * 108;
    h += `<g class="ap" ${D(i, 1.2)}>${k.panel(x, 96, 98, 100, 8, role, {flat: true})}${T("sc-ts", x + 12, 150, s)}</g>`;
  });
  h += `<g class="af" ${D(0, 1.8)}>${T("sc-mono", 214, 228, "barcode_provenance.tsv")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 300, "One matrix per pregnancy, with every cell traced back to its library.")}</g>`;
  return h;
}

function sceneDiscover() {                    // 2b · SOUPORCELL_DISCOVERY
  const k = kit("s2b");
  let h = ARROW + k.defs;
  const A = [[70, 110], [104, 92], [96, 132], [130, 116], [62, 148], [124, 152]];
  const B = [[226, 104], [262, 90], [254, 132], [290, 112], [236, 150], [286, 150]];
  A.forEach(([x, y], i) => h += `<g class="ap" ${D(i, 0, .06)}>${k.cell(x, y, 15, 1, i + 1)}</g>`);
  B.forEach(([x, y], i) => h += `<g class="ap" ${D(i, .4, .06)}>${k.cell(x, y, 15, 2, i + 11)}</g>`);
  h += `<g class="af" ${D(0, .9)}>${T("sc-ta", 52, 196, "genotype 0")}${T("sc-tb", 222, 196, "genotype 1")}</g>`;
  h += `<g class="ap" ${D(0, 1.1)}>${k.disc(178, 240, 15, "warn")}${T("sc-tw", 202, 244, "doublets set aside")}</g>`;
  h += `<g class="ap" ${D(0, 1.4)}>${k.panel(372, 60, 172, 120, 12)}${T("sc-tb", 386, 86, "writes")}
    ${T("sc-mono", 386, 112, "clusters.tsv")}${T("sc-mono-s", 386, 136, "cluster_genotypes.vcf")}${T("sc-mono", 386, 160, "ambient_rna.txt")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 300, "Souporcell at k = 2 on the whole group (seed 1): two genotypes, doublets, ambient RNA.")}</g>`;
  return h;
}

function sceneGate() {                        // 3 · COMPOSITION_GATE
  const k = kit("s3");
  const X = v => 40 + 480 * v;
  let h = ARROW + k.defs;
  h += `<g class="af" ${D(0)}><line class="sc-axis" x1="${X(0)}" y1="120" x2="${X(1)}" y2="120"/>
    ${T("sc-ts", X(0) - 4, 140, "0")}${T("sc-ts", X(1) - 4, 140, "1")}</g>`;
  h += `<g class="ap" ${D(0, .3)}><rect class="sc-warn" x="${X(.17)}" y="108" width="${X(.30) - X(.17)}" height="24" rx="5"/>
    ${T("sc-tw", X(.17), 160, "one person split: 0.17–0.30")}</g>`;
  h += `<g class="ap" ${D(0, .55)}><rect class="sc-acc" x="${X(.53)}" y="108" width="${X(.66) - X(.53)}" height="24" rx="5"/>
    ${T("sc-ta", X(.53), 96, "mother + fetus: 0.53–0.66")}</g>`;
  h += `<g class="af" ${D(0, .8)}><line class="sc-cut" x1="${X(.4)}" y1="76" x2="${X(.4)}" y2="142"/>
    ${T("sc-mono", X(.4), 68, "≥ 0.40", 'text-anchor="middle"')}</g>`;
  h += `<g class="af" ${D(0, 1)}>${T("sc-ts", 40, 186, "share of jointly called loci where the two profiles differ")}</g>`;
  h += `<g class="ap" ${D(0, 1.3)}>${k.panel(40, 206, 220, 76, 10)}${T("sc-tb", 56, 234, "minority cluster")}
    ${T("sc-mono", 56, 258, "≥ 20 singlets")}</g>`;
  [["acc", "two_profiles → labels"], ["box", "one_profile → none"], ["warn", "unresolved → none"]].forEach(([role, s], i) => {
    h += `<g class="ap" ${D(i, 1.6)}>${k.panel(290, 202 + i * 30, 254, 24, 7, role, {flat: true})}${T("sc-mono", 304, 218 + i * 30, s)}</g>`;
  });
  h += `<g class="af" ${D(0, 2.3)}>${T("sc-ts", 16, 314, "Validation ranges from the pipeline's design doc (REQ-68805).")}</g>`;
  return h;
}

function sceneMeasure() {                     // 4a · MARKER_SUMMARY
  const k = kit("s4a");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 30, 528, 240, 14)}
    ${T("sc-ts", 32, 58, "panel gene")}${T("sc-tb", 300, 58, "cluster 0")}${T("sc-tb", 420, 58, "cluster 1")}</g>`;
  const genes = [["RPS4Y1", "Y gene, decisive", .03, .72], ["HAPLN1", "secondary", .08, .34], ["PITX2", "secondary", .05, .29],
                 ["XAGE2", "secondary", .1, .31], ["HLA-G", "secondary", .06, .22]];
  genes.forEach(([g, note, a, b], i) => {
    const y = 88 + i * 36;
    h += `<g class="af" ${D(i, .4)}>${T("sc-mono", 32, y + 8, g)}${T("sc-ts", 120, y + 8, note)}
      <rect class="sc-track" x="300" y="${y}" width="96" height="9" rx="4.5"/><rect class="sc-track" x="420" y="${y}" width="96" height="9" rx="4.5"/></g>
      <g class="grow" ${D(i, .7)}><rect class="sc-bar" x="300" y="${y}" width="${f1(96 * a)}" height="9" rx="4.5"/></g>
      <g class="grow" ${D(i, .8)}><rect class="sc-bar" x="420" y="${y}" width="${f1(96 * b)}" height="9" rx="4.5"/></g>`;
  });
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 300, "Illustration: per cluster, the share of singlets expressing each panel gene.")}</g>`;
  return h;
}

function sceneDecide() {                      // 4b · LABEL_CLUSTERS, SPLIT_BY_LIBRARY, BUILD_REPORT
  const k = kit("s4b");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 46, 124, 58, 10, "gold")}${T("sc-ts", 30, 70, "gate says")}${T("sc-mono", 30, 90, "two_profiles")}</g>`;
  h += wire("M142 75 H170", .3);
  h += `<g class="ap" ${D(0, .4)}>${k.panel(174, 40, 192, 74, 10)}${T("sc-tb", 188, 64, "Tier 1 · RPS4Y1")}
    ${T("sc-ts", 188, 84, "≥ 0.10 of cells positive and")}${T("sc-ts", 188, 100, "≥ 5-fold in one cluster")}</g>`;
  h += wire("M366 77 H392", .7);
  h += `<g class="ap" ${D(0, .8)}>${k.panel(396, 40, 148, 74, 10, "acc")}${T("sc-ta", 410, 66, "male fetus, HIGH")}
    ${T("sc-ts", 410, 88, "REQ-68805: 10")}</g>`;
  h += wire("M270 114 V136", 1);
  h += `<g class="ap" ${D(0, 1.1)}>${k.panel(174, 140, 192, 74, 10)}${T("sc-tb", 188, 164, "Tier 2 · 7 markers")}
    ${T("sc-ts", 188, 184, "one cluster wins by")}${T("sc-ts", 188, 200, "≥ 2 marker votes")}</g>`;
  h += wire("M366 177 H392", 1.3);
  h += `<g class="ap" ${D(0, 1.4)}>${k.panel(396, 140, 148, 74, 10)}${T("sc-tb", 410, 166, "likely female")}
    ${T("sc-ts", 410, 188, "PROVISIONAL: 9")}</g>`;
  h += wire("M270 214 V236", 1.6);
  h += `<g class="ap" ${D(0, 1.7)}>${k.panel(174, 240, 192, 46, 10, "warn")}${T("sc-tw", 188, 268, "unresolved: no labels")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 314, "REQ-68805: 64 libraries, 27 pregnancies; a fetus named in 19.")}</g>`;
  return h;
}

function sceneCheckRun() {                    // 5a · SOUPORCELL in fetal mode
  const k = kit("s5a");
  let h = ARROW + k.defs;
  [0, 1].forEach(b => {
    const y = 56 + b * 100;
    h += `<g class="af" ${D(b)}>${T("sc-ts", 16, y + 26, `batch ${b + 1}`)}</g>`;
    for (let j = 0; j < 6; j++) {
      const x = 74 + j * 54;
      h += `<g class="ap" ${D(j, .2 + b * .4, .05)}>${k.panel(x, y, 44, 44, 8, j === 0 ? "acc" : "box", {flat: j > 0})}
        ${T(j === 0 ? "sc-ta" : "sc-mono", x + 22, y + 27, j === 0 ? "k = 2" : `L${b * 6 + j + 1}`, 'text-anchor="middle"')}</g>`;
    }
    h += `<g class="af" ${D(0, 1.1 + b * .2)}>${T("sc-ta", 74, y + 64, "Souporcell")}${T("sc-ts", 150, y + 64, "on the batch's first library")}</g>`;
  });
  h += wire("M398 128 H426", 1.5);
  h += `<g class="ap" ${D(0, 1.7)}>${k.folder(430, 96, 114, 70, "acc")}${T("sc-mono-s", 440, 128, "souporcell/")}${T("sc-ts", 440, 150, "one per library")}</g>`;
  h += `<g class="af" ${D(0, 2)}>${T("sc-mono", 16, 272, "--fetal_souporcell per_batch | all | off")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 300, "Runs alongside the pileups. The paper's range check also took one library per batch.")}</g>`;
  return h;
}

function sceneCheckCompare() {                // 5b · SOUPORCELL_DISTANCE
  const k = kit("s5b");
  const X = v => 40 + 480 * v / .09;
  let h = ARROW + k.defs;
  h += `<g class="af" ${D(0)}><line class="sc-axis" x1="${X(0)}" y1="140" x2="${X(.09)}" y2="140"/>
    ${T("sc-ts", 40, 206, "genotype distance per SNP (msd) between Souporcell clusters")}</g>`;
  h += `<g class="ap" ${D(0, .3)}><rect class="sc-acc" x="${f1(X(.0012))}" y="114" width="${f1(X(.0083) - X(.0012))}" height="20" rx="4"/>
    ${T("sc-ta", 40, 164, "embryo clusters 0.0012–0.0083")}</g>`;
  h += `<g class="af" ${D(0, .5)}><line class="il-ax" x1="${f1(X(.017))}" y1="110" x2="${f1(X(.017))}" y2="140"/>
    ${T("sc-ts", f1(X(.017)), 102, "same fetus ≤ 0.017", 'text-anchor="middle"')}</g>`;
  h += `<g class="af" ${D(0, .8)}><line class="sc-cut" x1="${f1(X(.03))}" y1="68" x2="${f1(X(.03))}" y2="146"/>
    ${T("sc-mono", f1(X(.03)), 60, "warn at 0.03", 'text-anchor="middle"')}</g>`;
  h += `<g class="ap" ${D(0, 1)}><rect class="sc-warn" x="${f1(X(.041))}" y="114" width="${f1(X(.047) - X(.041))}" height="20" rx="4"/>
    ${T("sc-tw", f1(X(.041)), 164, "mother vs fetus 0.041–0.047")}</g>`;
  h += `<g class="ap" ${D(0, 1.2)}><rect class="sc-box" x="${f1(X(.068))}" y="114" width="${f1(X(.089) - X(.068))}" height="20" rx="4"/>
    ${T("sc-ts", f1(X(.068)), 102, "unrelated 0.068–0.089")}</g>`;
  h += `<g class="ap" ${D(0, 1.6)}>${k.panel(40, 224, 480, 64, 10, "acc", {flat: true})}
    ${T("sc-ta", 56, 250, "Paper's 30 embryo runs: 60 of 60 clusters ok, 0 warnings")}
    ${T("sc-ts", 56, 272, "F137 library 2348, a false “mother found” under an older rule, reads 0.0054")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 314, "Medians to the other libraries' clusters; levels from the embryos and the D8–D10 benchmark.")}</g>`;
  return h;
}

function scenePileup() {                      // 6 · CELLSNP_PILEUP and SEX_COUNTS
  const k = kit("s6");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 40, 122, 100, "gold")}${T("sc-mono", 30, 72, "sample.bam")}${T("sc-ts", 30, 96, "as CellRanger or")}${T("sc-ts", 30, 114, "STARsolo wrote it")}</g>`;
  h += wire("M140 90 H168", .4);
  h += `<g class="ap" ${D(0, .5)}>${k.panel(172, 54, 170, 72, 10)}${T("sc-mono", 188, 84, "cellsnp-lite")}${T("sc-ts", 188, 108, "no remapping")}</g>`;
  h += wire("M342 90 H372", .8);
  h += `<g class="ap" ${D(0, .9)}>${k.file(376, 40, 168, 100, "acc")}${T("sc-ta", 390, 70, "allele counts")}
    ${T("sc-mono-s", 390, 94, "cellSNP.tag.AD.mtx")}${T("sc-mono-s", 390, 114, "cellSNP.tag.DP.mtx")}</g>`;
  h += `<g class="ap" ${D(0, 1.2)}>${k.folder(16, 186, 122, 82, "gold")}${T("sc-mono-s", 28, 220, "GeneFull/filtered")}${T("sc-ts", 28, 244, "expression")}</g>`;
  h += wire("M140 228 H168", 1.4);
  h += `<g class="ap" ${D(0, 1.5)}>${k.panel(172, 192, 170, 72, 10)}${T("sc-tb", 188, 222, "XIST and 7 Y genes")}${T("sc-ts", 188, 244, "counted per cell")}</g>`;
  h += wire("M342 228 H372", 1.7);
  h += `<g class="ap" ${D(0, 1.8)}>${k.file(376, 186, 168, 84, "acc")}${T("sc-ta", 390, 216, "sex counts")}${T("sc-ts", 390, 240, "total, XIST, Y UMIs")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 310, "Both run per library, in parallel, while Souporcell checks its libraries.")}</g>`;
  return h;
}

function scenePool() {                        // 7a · FETAL_SCORE, the pooled genotype
  const k = kit("s7a");
  const X = v => 230 + 300 * v;
  let h = ARROW + k.defs;
  [[70, 100], [104, 84], [96, 122], [132, 106], [62, 140], [124, 144], [90, 162]].forEach(([x, y], i) =>
    h += `<g class="ap" ${D(i, 0, .05)}>${k.cell(x, y, 14, 1, i + 3)}</g>`);
  h += `<g class="af" ${D(0, .5)}>${T("sc-tb", 40, 214, "one batch, pooled")}${T("sc-ts", 40, 234, "up to 6 libraries")}</g>`;
  h += wire("M168 126 H212", .6);
  h += `<g class="af" ${D(0, .8)}><line class="sc-axis" x1="${X(0)}" y1="150" x2="${X(1)}" y2="150"/></g>`;
  h += `<g class="ap" ${D(0, 1)}><rect class="sc-acc" x="${X(0)}" y="140" width="${f1(X(.03) - X(0))}" height="20" rx="3"/>
    <rect class="sc-acc" x="${X(.3)}" y="140" width="${X(.7) - X(.3)}" height="20" rx="3"/>
    <rect class="sc-acc" x="${f1(X(.97))}" y="140" width="${f1(X(1) - X(.97))}" height="20" rx="3"/></g>`;
  h += `<g class="ap" ${D(0, 1.2)}><rect class="sc-box" x="${f1(X(.03) + 2)}" y="140" width="${f1(X(.3) - X(.03) - 4)}" height="20" rx="3"/>
    <rect class="sc-box" x="${f1(X(.7) + 2)}" y="140" width="${f1(X(.97) - X(.7) - 4)}" height="20" rx="3"/>
    ${T("sc-ts", f1((X(.03) + X(.3)) / 2), 154, "skipped", 'text-anchor="middle"')}${T("sc-ts", f1((X(.7) + X(.97)) / 2), 154, "skipped", 'text-anchor="middle"')}</g>`;
  h += `<g class="af" ${D(0, 1.4)}>${T("sc-ta", X(0), 128, "hom-ref")}${T("sc-ta", X(.5), 128, "het", 'text-anchor="middle"')}${T("sc-ta", X(1), 128, "hom-alt", 'text-anchor="end"')}
    ${T("sc-mono", X(0), 180, "≤ 0.03")}${T("sc-mono", X(.5), 180, "0.3–0.7", 'text-anchor="middle"')}${T("sc-mono", X(1), 180, "≥ 0.97", 'text-anchor="end"')}
    ${T("sc-ts", X(0), 100, "pooled allele fraction per SNP")}</g>`;
  h += `<g class="af" ${D(0, 1.8)}>${T("sc-ts", 230, 222, "≥ 20 UMIs per site, autosomes only;")}${T("sc-ts", 230, 240, "over-dispersed het sites dropped;")}
    ${T("sc-ts", 230, 258, "sites within 10 bp: keep the deepest")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 304, "The pool is taken to be the fetus, which is why the mother must be rare.")}</g>`;
  return h;
}

function sceneScore() {                       // 7b · FETAL_SCORE, the cell scores
  const k = kit("s7b");
  let h = ARROW + k.defs;
  h += `<g class="af" ${D(0)}>${T("sc-ts", 16, 46, "fetal genotype")}</g>`;
  for (let i = 0; i < 7; i++) h += `<g class="ap" ${D(i, .1, .04)}><rect class="sc-acc" x="${16 + i * 20}" y="56" width="15" height="15" rx="3"/></g>`;
  h += `<g class="ap" ${D(0, .5)}>${k.cell(80, 140, 30, 2, 4)}</g>`;
  h += `<g class="af" ${D(0, .7)}>${T("sc-ts", 30, 198, "one cell's UMIs")}${T("sc-ts", 30, 216, "at those SNPs")}</g>`;
  h += wire("M124 140 H160", .8);
  h += `<g class="ap" ${D(0, .9)}>${k.panel(164, 82, 176, 120, 12)}${T("sc-tb", 180, 108, "score vs the fetus")}
    ${T("sc-ts", 180, 130, "maternal ÷ fetal")}${T("sc-ts", 180, 148, "pair ÷ fetal")}${T("sc-mono", 180, 178, "flag if ≥ cut-off")}</g>`;
  const outs = [["acc", "sc-ta", "fetal", "≥ 1,000 sites, clear"], ["box", "sc-mono", "too_little_data", "kept, not confirmed"],
                ["warn", "sc-tw", "maternal", "flagged: remove"], ["warn", "sc-tw", "maternal_in_pair", "flagged: remove"]];
  outs.forEach(([role, cls, t, s], i) => {
    const y = 34 + i * 54;
    h += wire(`M340 142 C358 142 358 ${y + 21} 372 ${y + 21}`, 1.2 + i * .1);
    h += `<g class="ap" ${D(i, 1.4)}>${k.panel(376, y, 168, 44, 8, role, {flat: true})}${T(cls, 390, y + 18, t)}${T("sc-ts", 390, y + 35, s)}</g>`;
  });
  h += `<g class="af" ${D(0, 2.2)}>${T("sc-ts", 16, 300, "D8 benchmark: 0 fetal cells flagged in 1,458,516 cell scorings.")}</g>`;
  return h;
}

function sceneSummary() {                     // 8 · FETAL_SUMMARY and FETAL_REPORT
  const k = kit("s8");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 20, 528, 170, 12)}
    ${T("sc-ts", 32, 46, "fetus")}${T("sc-ts", 136, 46, "cells")}${T("sc-ts", 270, 46, "flagged")}${T("sc-ts", 380, 46, "after review")}</g>`;
  const rows = [["F137", "female", "315,335", "39", "0"], ["F147", "male", "496,173", "0", "0"],
                ["F158", "female", "444,681", "5", "0"], ["F218", "female", "1,694,857", "8", "8 candidates"]];
  rows.forEach(([f, sx, c, fl, ar], i) => {
    const y = 74 + i * 28;
    h += `<g class="af" ${D(i, .3)}>${T("sc-mono", 32, y, f)}${T("sc-ts", 72, y, sx)}${T("sc-mono", 136, y, c)}${T("sc-mono", 270, y, fl)}
      ${T(i === 3 ? "sc-tw" : "sc-ta", 380, y, ar)}</g>`;
  });
  h += `<g class="ap" ${D(0, 1.2)}>${k.file(16, 210, 176, 78, "acc")}${T("sc-mono-s", 30, 240, "reports/&lt;group_id&gt;.html")}${T("sc-ts", 30, 262, "result, bound, warnings")}</g>`;
  h += `<g class="ap" ${D(0, 1.5)}>${k.panel(212, 210, 332, 78, 10, "box", {flat: true})}
    ${T("sc-ts", 228, 238, "bound = 3 ÷ cleared cells, one-sided 95 %")}${T("sc-ts", 228, 262, "F147 XIST/Y check: 0 of 496,173 cells")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${T("sc-ts", 16, 312, "Four embryos screened with fetal mode; F137 with the frozen prototype only.")}</g>`;
  return h;
}

function sceneSheet() {                      // input · samplesheet.csv, one row read as a record
  const k = kit("in1");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 22, 528, 236, "gold")}${T("sc-mono", 34, 50, "samplesheet.csv")}${T("sc-ts", 150, 50, "row 2 of the README example")}</g>`;
  const row = [["group_id", "CW5", 1], ["sample_id", "Embryo-Imp15350363", 1], ["bam", "/path/363/possorted_genome_bam.bam", 1],
               ["barcodes", "/path/363/barcodes.tsv.gz", 1], ["expression", "/path/363/filtered_feature_bc_matrix", 1],
               ["souporcell_dir", "/path/results/souporcell/Embryo-Imp15350363", 0]];
  row.forEach(([c, v, req], i) => {
    const y = 84 + i * 28;
    h += `<g class="af" ${D(i, .35, .1)}><circle cx="40" cy="${y - 4}" r="4" style="${req ? "fill:var(--gold)" : "fill:var(--gold-soft);stroke:var(--gold);stroke-width:1.3"}"/>
      ${T("sc-mono", 54, y, c)}${T("sc-mono-s", 176, y, v)}</g>`;
  });
  h += `<g class="af" ${D(0, 1.2)}><circle cx="40" cy="280" r="4" style="fill:var(--gold)"/>${T("sc-ts", 52, 284, "required")}
    <circle cx="140" cy="280" r="4" style="fill:var(--gold-soft);stroke:var(--gold);stroke-width:1.3"/>${T("sc-ts", 152, 284, "optional: reuse an earlier run")}</g>`;
  h += `<g class="af" ${D(0, 1.6)}>${T("sc-ts", 16, 312, "Filled and hollow dots match the ports on the map's samplesheet.")}</g>`;
  return h;
}

function sceneRef() {                         // input · reference files, by mode
  const k = kit("in2");
  let h = ARROW + k.defs;
  const F = [["--soc_fasta", "genome FASTA", "GRCh38, 10x 2020-A", ["pregnancy"]],
             ["--soc_vcf", "SNP panel", "1000 Genomes, AF ≥ 2 %", BOTH],
             ["--marker_panel", "marker panel", "RPS4Y1 + 7 secondary", ["pregnancy"]]];
  F.forEach(([f, t, s, m], i) => {
    const x = 16 + i * 184, used = m.includes(tourMode);
    h += `<g class="ap" ${D(i)}><g ${used ? "" : 'opacity=".4"'}>${k.file(x, 46, 160, 150, used ? "gold" : "box")}
      ${T("sc-mono", x + 14, 80, f)}${T("sc-tb", x + 14, 112, t)}${T("sc-ts", x + 14, 134, s)}
      ${T(used ? "sc-ta" : "sc-ts", x + 14, 176, used ? (m.length > 1 ? "both modes" : "pregnancy") : `not read in ${tourMode}`)}</g></g>`;
  });
  h += `<g class="af" ${D(0, 1)}>${T("sc-ts", 16, 236, "Defaults are Sanger farm paths; set the flags elsewhere.")}
    ${T("sc-ts", 16, 258, "The BAMs must be aligned to the FASTA's reference.")}</g>`;
  return h;
}


/* ───────────── Intro: four beats, static ───────────── */
function journeySvg() {
  const PW = 292, PH = 210, X = i => i * 316, k = kit("j");
  let h = `<defs><marker id="jarr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>` + k.defs;
  const beats = [["Your libraries", "Single-cell libraries from a", "pregnancy, or from fetal tissue."],
                 ["Alleles per cell", "Reads at common SNPs are", "counted for every cell."],
                 ["Compared by genotype", "Cells are grouped by genotype,", "or scored against the fetus."],
                 ["A label per cell", "Every cell is labelled, with", "the evidence in a report."]];
  beats.forEach(([t, c1, c2], i) => {
    h += `<g><rect class="j-panel" x="${X(i)}" y="0" width="${PW}" height="${PH}" rx="14"/>
      <text class="j-num" x="${X(i) + 16}" y="31">${i + 1}</text><text class="j-title" x="${X(i) + 36}" y="29">${t}</text></g>
      <g><text class="j-cap" x="${X(i) + 4}" y="236">${c1}</text><text class="j-cap" x="${X(i) + 4}" y="254">${c2}</text></g>`;
    if (i < 3) h += `<path class="j-arrow" d="M${X(i) + PW + 4} 110 H${X(i + 1) - 5}" marker-end="url(#jarr)"/>`;
  });
  // 1: droplets, each with one cell; one holds the mother's
  [[70, 112, 1], [146, 88, 1], [222, 120, 2], [108, 168, 1], [186, 170, 1]].forEach(([x, y, t], i) =>
    h += k.droplet(x, y, 27) + k.cell(x, y, 13, t, i + 2));
  // 2: a cell × SNP grid of allele counts
  const G = rng(7);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) {
    const v = G(), cls = v < .42 ? "sc-acc" : v < .62 ? "sc-gold" : "sc-box";
    h += `<rect class="${cls}" x="${316 + 46 + c * 22}" y="${54 + r * 22}" width="17" height="17" rx="3"/>`;
  }
  h += `<text class="sc-ts" x="${316 + 46}" y="198">rows: cells · columns: SNPs</text>`;
  // 3: one genotype, and the cell that does not fit
  [[700, 84], [728, 72], [714, 108], [742, 98], [696, 132], [726, 136], [754, 124]].forEach(([x, y]) => h += k.dot(x, y, 10));
  h += `<line class="il-ax" x1="786" y1="60" x2="786" y2="168"/>` + k.disc(828, 112, 12, "warn");
  h += `<text class="sc-ts" x="${632 + 46}" y="198">one genotype · one odd cell</text>`;
  // 4: a labelled table
  h += k.file(948 + 30, 46, 232, 140, "acc");
  [["fetal", "sc-ta", "✓"], ["fetal", "sc-ta", "✓"], ["too_little_data", "sc-ts", "·"], ["maternal", "sc-tw", "!"]].forEach(([s, c, m], i) =>
    h += `<text class="sc-mono" x="${948 + 48}" y="${84 + i * 26}">cell ${i + 1}</text><text class="${c}" x="${948 + 120}" y="${84 + i * 26}">${m} ${s}</text>`);
  return h;
}

/* ───────────── Operation motif (§11): the odd one out ─────────────
   Cells sharing one genotype (accent) and the cell that does not fit (warn, hollow, dashed). */
const MOTIF = [["c", 9, 14, 3.4, "pass"], ["c", 16.5, 11, 3.4, "pass"], ["c", 12, 21, 3.4, "pass"], ["c", 19.5, 18, 3.4, "pass"],
               ["c", 8.5, 28, 3.4, "pass"], ["c", 16, 25.5, 3.4, "pass"], ["c", 13.5, 32.5, 3.4, "pass"],
               ["l", 25.5, 9, 25.5, 35], ["c", 32.5, 22, 3.4, "fail"]];
function motifGlyph() {
  return `<svg class="motif" viewBox="0 0 40 44" aria-hidden="true">${MOTIF.map(p => p[0] === "c"
    ? `<circle class="mg-${p[4]}" cx="${p[1]}" cy="${p[2]}" r="${p[3]}"/>`
    : `<line class="mg-ln" x1="${p[1]}" y1="${p[2]}" x2="${p[3]}" y2="${p[4]}"/>`).join("")}</svg>`;
}
function motifMark() {
  const Pm = "mot", S = 6.4, X = x => 32 + x * S, Y = y => 6 + y * S;
  const mix = (a, pa, b) => `color-mix(in srgb, var(--${a}) ${pa}%, var(--${b}))`;
  const st = (o, c) => `<stop offset="${o}" style="stop-color:${c}"/>`;
  const shade = `style="fill:var(--ill-shade);opacity:var(--ill-shade-o)" filter="url(#${Pm}-b)"`;
  let h = `<svg class="motif-mark" viewBox="0 0 320 290" aria-hidden="true"><defs>
    <radialGradient id="${Pm}-a" cx=".36" cy=".32" r=".8">${st(0, mix("accent-2", 60, "ill-hi"))}${st(.55, "var(--accent-2)")}${st(1, "var(--accent)")}</radialGradient>
    <radialGradient id="${Pm}-w" cx=".36" cy=".32" r=".8">${st(0, "var(--surface)")}${st(1, "var(--warn-soft)")}</radialGradient>
    <filter id="${Pm}-b" filterUnits="userSpaceOnUse" x="-20" y="-20" width="360" height="330"><feGaussianBlur stdDeviation="2.6"/></filter></defs>`;
  MOTIF.forEach((p, i) => {
    const d = (.05 + i * .07).toFixed(2);
    if (p[0] === "l") { h += `<g class="ap" style="animation-delay:${d}s"><line x1="${X(p[1])}" y1="${Y(p[2])}" x2="${X(p[3])}" y2="${Y(p[4])}" style="stroke:${mix("muted", 70, "surface")}" stroke-width="2.4" stroke-linecap="round"/></g>`; return; }
    const x = X(p[1]), y = Y(p[2]), r = p[3] * S, fail = p[4] === "fail";
    const hi = fail ? "" : `<ellipse cx="${f1(x - r * .36)}" cy="${f1(y - r * .42)}" rx="${f1(r * .3)}" ry="${f1(r * .15)}" transform="rotate(-35 ${f1(x - r * .36)} ${f1(y - r * .42)})" style="fill:var(--ill-hi);opacity:var(--ill-hi-o)"/>`;
    h += `<g class="ap" style="animation-delay:${d}s"><circle cx="${f1(x + 1.5)}" cy="${f1(y + 3)}" r="${f1(r)}" ${shade}/>
      <circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(fail ? r - 1 : r)}" fill="url(#${Pm}-${fail ? "w" : "a"})" ${fail ? `style="stroke:var(--warn)" stroke-width="2" stroke-dasharray="4.5 3"` : ""}/>${hi}</g>`;
  });
  return h + `</svg>`;
}

/* the Which mode? scale: thresholds from the README */
function whichScale() {
  const X0 = 190, X1 = 1222, x = v => X0 + (X1 - X0) * Math.sqrt(v / 50), H = 32;
  const seg = (a, b, y, cls, t, tcls) => `<rect class="${cls}" x="${f1(x(a))}" y="${y}" width="${f1(x(b) - x(a))}" height="${H}" rx="${a === 0 || b === 50 ? 8 : 0}"/>` +
    (t ? `<text class="wh-in ${tcls}" x="${f1(x(a) + 12)}" y="${y + 21}">${t}</text>` : "");
  const fade = (a, b, y, id) => `<rect x="${f1(x(a))}" y="${y}" width="${f1(x(b) - x(a))}" height="${H}" fill="url(#${id})"/>`;
  let h = `<defs><linearGradient id="wh-fA" x1="0" x2="1"><stop offset="0" style="stop-color:var(--surface-2)"/><stop offset="1" style="stop-color:var(--accent-soft)"/></linearGradient>
    <linearGradient id="wh-fW" x1="0" x2="1"><stop offset="0" style="stop-color:var(--surface-2)"/><stop offset="1" style="stop-color:var(--warn-soft)"/></linearGradient></defs>`;
  h += `<g class="wh-row" data-m="fetal"><text class="wh-lab" x="16" y="37">fetal</text>
    ${seg(0, 50, 16, "wh-mid")}${seg(0, 2, 16, "wh-ok", "right tool · below ~2 %", "wh-ok-t")}
    <text class="wh-in wh-mid-t" x="${f1(x(2) + 12)}" y="37">outside the validated range</text>
    ${fade(8, 10, 16, "wh-fW")}${seg(10, 50, 16, "wh-bad", "! blind above ~8–10 %: flags nothing", "wh-bad-t")}</g>`;
  h += `<g class="wh-row" data-m="pregnancy"><text class="wh-lab" x="16" y="85">pregnancy</text>
    ${seg(0, 50, 64, "wh-mid")}${fade(3, 5, 64, "wh-fA")}${seg(5, 50, 64, "wh-ok", "right tool from ~3–5 %", "wh-ok-t")}</g>`;
  h += `<path class="wh-ax" d="M${X0} 112 H${X1}"/>` + [0, 1, 2, 5, 10, 20, 50].map(v =>
    `<path class="wh-ax" d="M${f1(x(v))} 108 V116"/><text class="wh-tick" x="${f1(x(v))}" y="132" text-anchor="${v === 50 ? "end" : v === 0 ? "start" : "middle"}">${v} %</text>`).join("");
  h += `<text class="wh-tick" x="16" y="116">maternal share</text><text class="wh-tick" x="16" y="132">of all cells</text>`;
  return h;
}
