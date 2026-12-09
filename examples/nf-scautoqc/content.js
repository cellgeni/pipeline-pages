const CONFIG = {
  container: "quay.io/cellgeni/scautoqc:26-177",
  qc_mode: "original", gather_mode: "cellbender", keep_genes: "all", ss_out: "GeneFull", gmm_cutoff: "inner",
  min_frac: 0.5, consensus_floor: 0.90, n_top_genes: 5000, hvg_strategy: "cell_nuclei_union",
  // read by the framework
  run: "nextflow run cellgeni/nf-scautoqc -r main",
  modeFlag: "-entry",
  whenNote: () => `Not used with your input setup (${AL()}, ${SETUP.cb ? "with" : "without"} CellBender)`,
  findSources: "<code>main.nf</code>, <code>nextflow.config</code> and <code>bin/*.py</code>",
  retries: "exit 130 → retry, up to 5 times; memory × attempt. Any other error stops the run.",
  findQmLabel: "QC mode",
};
const CHIPS = {
  qc: "GMM · CellTypist",
  doublet: "Scrublet",
  scvi: "scVI · GPU",
};

/* ───────────── Input setup (page-wide) ─────────────
   Which aligner's counts the sample sheet points to, and whether CellBender output is given. The map's
   sample sheet, Gather, Automatic QC, the sample sheet's format, What you get, Run it and Find anything all
   follow it. Read from main.nf createInputChannels() and bin/gather_matrices.py. The recommended setup is
   STARsolo + CellBender (README: Cell Ranger is "primarily for subset mode or when STARsolo data is unavailable"). */
const SETUP = {aligner: "starsolo", cb: true};
const isSS = () => SETUP.aligner === "starsolo";
const isRec = () => isSS() && SETUP.cb;
const AL = () => isSS() ? "STARsolo" : "Cell Ranger";
const byS = (ss, cr) => isSS() ? ss : cr;          // pick by aligner
const byCb = (yes, no) => SETUP.cb ? yes : no;     // pick by CellBender
const val = x => typeof x === "function" ? x() : x;   // a chapter field may follow the setup

/* ───────────── Map data (§4) ─────────────
   STAGES are bands, left to right. NODES sit in a band (c) and a row (r); `stack` = once per sample, in
   parallel (a deck); `dashed` = only in subset mode. `kind: "file"` is an input file: the sample sheet has
   `rows` (its columns; `port` = a column that points to data, `opt` = an extra, hollow), the small files
   (`mini`) have one port and `feeds` the step that reads them (`feedIn`: px from the step's top; `feedTurn`:
   where the wire turns, from the step's left edge). `onlyStep`: drawn only while that step is selected. */
const LAYOUT = {vertical: {rowH: 70, laneW: 284}, rowTop: 64, rowGap: 24, sheetPad: 16};   // the vertical map (§3): steps top to bottom, two lanes; a wider gap, as two lines turn under Pool samples; a side lane 8 px wider, so --limits_csv fits beside SUBSET_OBJECT without growing its row
const STAGES = [
  {t: "Inputs",      s: "a sample sheet, four optional files"},
  {t: "Per sample",  s: "× N jobs, in parallel", stack: true},
  {t: "Per run",     s: "once, after every sample"},
  {t: "Integration", s: "once per object · scVI on a GPU"},
];
// The sheet's rows follow the input setup. A column the setup doesn't read keeps its place, muted, with no port.
function sheetRows() {
  return [
    {k: "sampleID", n: "one row per sample"},
    isSS() ? {k: "path_to_starsolo", n: "recommended", port: "ss"}
           : {k: "path_to_cellranger", n: "outs/ folder", port: "ss", dash: true},
    isSS() ? {k: "↳ Velocyto/raw", n: "from STARsolo, an extra", port: "velo", opt: true}
           : {k: "↳ Velocyto", n: "none with Cell Ranger", off: true},
    SETUP.cb ? {k: "path_to_cellbender", n: "recommended", port: "cb"}
             : {k: "path_to_cellbender", n: "not given", off: true},
    {k: "cell_or_nuclei", n: "sets QC defaults"},
  ];
}
const NODES = [
  {id: "sheet",  c: 0, r: 0, kind: "file", t: "samples.csv", s: "--SAMPLEFILE", rows: sheetRows(), findName: "Sample sheet"},
  {id: "metrics", c: 0, y: 268, kind: "file", mini: true, t: "--metrics_csv", s: "custom QC bounds", feeds: "runqc", feedIn: 32, opt: true},
  {id: "limits",  c: 0, y: 310, kind: "file", mini: true, t: "--limits_csv",  s: "subset mode only", feeds: "subset", dashed: true, onlyStep: "subset"},
  {id: "meta",    c: 0, y: 352, kind: "file", mini: true, t: "--metadata",    s: "per-sample metadata", feeds: "fin", feedIn: 34, feedTurn: -17, opt: true},
  {id: "isheet",  c: 0, y: 394, kind: "file", mini: true, t: "--integration_sheet", s: "several objects", feeds: "integ", feedIn: 34, opt: true},
  {id: "gather", c: 1, r: 0, stack: true, t: "Gather matrices", s: "GATHER_MATRICES"},
  {id: "runqc",  c: 1, r: 1, stack: true, t: "Automatic QC",    s: "RUN_QC", chip: "qc"},
  {id: "dbl",    c: 1, r: 2, stack: true, t: "Find doublets",   s: "FIND_DOUBLETS", chip: "doublet", lane: 1},   // runs alongside pooling
  {id: "subset", c: 1, r: 3, stack: true, t: "Manual subset",   s: "SUBSET_OBJECT · subset mode", vs: "SUBSET_OBJECT", dashed: true, lane: 1, row: "gather"},
  {id: "finb",   c: 2, r: 1, t: "Finalize (basic)", s: "FINALIZE_QC_BASIC · subset mode", vs: "FINALIZE_QC_BASIC", dashed: true, lane: 1, row: "fin"},
  {id: "pool",   c: 2, r: 2, t: "Pool samples",     s: "POOL_ALL"},
  {id: "fin",    c: 2, r: 3, t: "Finalize QC",      s: "FINALIZE_QC"},
  {id: "integ",  c: 3, r: 3, t: "Integrate",        s: "INTEGRATE · EMBED", chip: "scvi"},
];
// Steps in the same column are linked by a chevron, not an arrow (it points up when the next step is above).
// Every arrow enters the left edge of its box; `o` sets where it leaves/enters (px from the box top) and nudges
// the turn, so two wires sharing a gap never share a segment. Subset mode's wires show while its step is selected.
const CHEVRONS = [{a: "gather", b: "runqc"}, {a: "runqc", b: "dbl"}, {a: "pool", b: "fin"}, {a: "pool", b: "finb", onlyStep: "finb"}];
const WIRES = [
  {a: "runqc", b: "pool", o: {in: 14}},   // the fork: doublets below, pooling across
  {a: "dbl", b: "fin", o: {out: 32}},
  {a: "fin", b: "integ"},
  {a: "subset", b: "dbl", side: "L", onlyStep: "subset"},
  {a: "subset", b: "pool", onlyStep: "subset", o: {in: 30, dx: 7}},
];
// The sheet's data ports join one bus close to the sheet, so the small files' wires pass beside it.
const BUS = [{from: "sheet", to: [["gather", null]]}];
const LEGEND = {
  wire: "data flows along the wire", dashWire: "extra, or not recommended", deck: "runs once per sample, in parallel",
  box: "runs once for the whole run", file: "an input file, not a step", dashBox: "only in subset mode",
  chev: "next step in the same column",
};

/* ───────────── Chapters (§5) ─────────────
   One box, one step: a chapter covers the box (or boxes) of one step. `parts` only where one process does two
   things (measure, then decide); each part overrides the chapter's fields. tag: where and when it runs (the
   eyebrow). tags: [kind, value] with kind tool | opt. io: Runs / Reads / Writes / Resources, folded under
   "Files and resources". `rule` is the one rule that decides the step. A field may be a function: it then
   follows the input setup (SETUP). Inputs are not steps: they open their format (INPUTS, below). */
const CHAPTERS = [
  { short: "Gather", nodes: ["gather"], tag: "per sample, in parallel",
    t: "Gather every matrix into one object",
    p: () => `<code>GATHER_MATRICES</code> reads every count table for one sample, lines them up by barcode and gene, and saves one AnnData file (<code>.h5ad</code>, the standard Python format for single-cell data). ` + (SETUP.cb
      ? `The main matrix comes from CellBender; uncorrected ${AL()} counts become the <code>raw</code> layer`
      : `Without CellBender, the main matrix is ${byS("STARsolo's", "Cell Ranger's")} filtered matrix, and the <code>raw</code> layer holds the same counts`)
      + byS(", and Velocyto adds <code>spliced</code>, <code>unspliced</code> and <code>ambiguous</code> layers.", ". Cell Ranger has no Velocyto counts, so there are no spliced layers."),
    tags: () => [["tool", "scanpy + sctk"], ...(isSS() ? [["opt", `--ss_out ${CONFIG.ss_out}`]] : []), ...(SETUP.cb ? [["opt", `--gather_mode ${CONFIG.gather_mode}`]] : [])],
    io: () => [["Runs", "<code>bin/gather_matrices.py</code>"],
         ["Reads", [byS(`<code>output/${CONFIG.ss_out}/filtered/</code>`, "<code>filtered_feature_bc_matrix.h5</code>"),
                    ...(isSS() ? ["<code>output/Velocyto/raw/</code>"] : []), ...(SETUP.cb ? ["<code>cellbender.h5</code>"] : [])].join(", ")
                   + (SETUP.cb ? `. With CellBender, the raw layer comes from ${byS("the <code>raw/</code> matrix", "<code>raw_feature_bc_matrix.h5</code>")} beside it` : "")
                   + byS("", ". A Cell Ranger <code>multi</code> run is read from the sample's own <code>outs/per_sample_outs/&lt;id&gt;/</code> (<code>sample_filtered_feature_bc_matrix.h5</code>)")],
         ["Genes", "every gene (<code>--keep_genes all</code>, the default); <code>filtered</code> keeps only the filtered matrix's genes, e.g. the probe set of 10x Flex"],
         ["Writes", "<code>1_gathered_objects/&lt;id&gt;.gene_velo_cellbender.filtered.h5ad</code> (the name is the same whatever the inputs)"],
         ["Resources", "1 CPU · 8 GB × attempt · up to 10 samples at once"]],
    why: () => SETUP.cb
      ? `<b>Before and after in one file makes two key metrics possible.</b> CellBender versus raw counts gives <code>percent_soup</code>; ${byS("the Velocyto layers give <code>percent_spliced</code>", "with Cell Ranger there are no Velocyto layers, so <code>percent_spliced</code> can't be measured")}. Genes are matched by name, so a mismatch stops the run rather than misaligning data.`
      : `<b>One file per sample, whatever came in.</b> Without CellBender there is no before and after, so <code>percent_soup</code> will be 0; ${byS("the Velocyto layers still give <code>percent_spliced</code>", "with Cell Ranger, <code>percent_spliced</code> is missing too")}. Genes are matched by name, so a mismatch stops the run rather than misaligning data.`,
    rule: () => SETUP.cb
      ? `cells kept = CellBender barcodes (<code>cellbender</code>, default) · CellBender ∩ ${AL()} filtered barcodes (<code>intersection</code>) · <code>auto</code>: cell → cellbender, nuclei → intersection`
      : `cells kept = ${AL()} filtered barcodes · <code>--gather_mode</code> only matters when CellBender is given`,
    scene: sceneGather },

  { short: "Automatic QC", nodes: ["runqc"], tag: "per sample, in parallel",
    parts: [
      { label: "Measure", t: "Measure every cell",
        p: () => `<code>RUN_QC</code> first scores each barcode on ${byS("eight", "seven")} metrics: molecules and genes; the share of reads from mitochondrial, ribosomal and haemoglobin genes; the share in its top 50 genes; ${byS("how much CellBender removed as ambient soup; and the spliced share.", "and how much CellBender removed as ambient soup. Cell Ranger gives no spliced counts, so <code>percent_spliced</code> is left out.")}${SETUP.cb ? "" : " Without CellBender nothing was removed, so <code>percent_soup</code> is 0 for every cell."} With <code>--celltypist_model</code>, CellTypist (an automatic cell-type classifier) also labels each cell.`,
        tags: [["tool", "sctk"], ["tool", "CellTypist"], ["opt", "--celltypist_model gut"]],
        io: () => [["Runs", "<code>bin/qc.py</code>: <code>run_celltypist</code>, then <code>calculate_qc</code>"],
             ["Reads", "the gathered <code>.h5ad</code>; cells with zero counts (emptied by CellBender) are dropped first"],
             ["Adds", `<code>n_counts</code>, <code>percent_mito</code>, <code>percent_soup</code>${byS(", <code>percent_spliced</code>", "")}, … + a label per CellTypist model`],
             ["Resources", "1 CPU · 16 GB × attempt · up to 10 samples at once"]],
        why: "<b>No single metric can tell a broken cell from an unusual one.</b> A high mitochondrial share can mean a dying cell or a very active one, so the next part reads all the metrics together.",
        rule: () => SETUP.cb ? "<code>percent_soup</code> = (1 − <code>n_counts</code> ÷ <code>n_counts_raw</code>) × 100"
          : "<code>percent_soup</code> = (1 − <code>n_counts</code> ÷ <code>n_counts_raw</code>) × 100 = 0, since <code>X</code> and <code>raw</code> hold the same counts",
        scene: sceneMetrics },
      { label: "Decide", t: "Decide which cells pass",
        p: () => `For ${byS("four", "three")} core metrics (<code>n_counts</code>, <code>n_genes</code>, <code>percent_mito</code>${byS(", <code>percent_spliced</code>", "")}), a Gaussian mixture model (GMM: a distribution described as a mix of bell curves) finds where good cells end and poor ones begin, inside fixed outer bounds. Cells are grouped into QC clusters on all ${byS("eight", "seven")} metrics, and a cluster is kept when at least half its cells pass, at mitochondrial limits of 20, 50 and 80 %.`,
        tags: [["tool", "sctk GMM"], ["opt", `--qc_mode ${CONFIG.qc_mode}`], ["opt", `--gmm_cutoff ${CONFIG.gmm_cutoff}`], ["opt", "--metrics_csv"]],
        io: [["Flags", "<code>good_qc_cluster</code>, <code>pass_auto_filter</code>: 20, 50 or 80 = strictest window passed, 100 = failed all"],
             ["Writes", "<code>2_qc_objects/&lt;id&gt;_postqc.h5ad</code>, plots in <code>2_qc_plots_individual/</code>, <code>&lt;id&gt;_qc_thresholds.csv</code> for pooling"],
             ["Resources", "same job as Measure"]],
        why: "<b>Cutoffs are learned per sample, then decided per cluster.</b> Fixed thresholds break when depth varies between samples; a cluster vote keeps healthy populations whole. The QC modes explorer below compares the variants.",
        rule: "keep a QC cluster if ≥ 50 % of its cells pass every GMM cutoff (<code>min_frac</code> 0.5)",
        scene: sceneDecide },
    ] },

  { short: "Doublets", nodes: ["dbl"], tag: "per sample, in parallel · alongside pooling",
    t: "Score possible doublets",
    p: "A doublet is a droplet that captured two cells, so its profile looks like a strange hybrid. Scrublet makes fake doublets by adding random pairs of real cells together, then gives each real cell a score from 0 to 1 for how much it resembles those fakes.",
    tags: [["tool", "Scrublet via sctk"]],
    io: [["Runs", "<code>bin/flag_doublet.py</code>"],
         ["Reads", "<code>&lt;id&gt;_postqc.h5ad</code>"],
         ["Writes", "<code>3_doublet_scores/&lt;id&gt;_scrublet.csv</code>: score and p-value per barcode"],
         ["Resources", "1 CPU · 8 GB × attempt · up to 10 samples at once"]],
    why: "<b>Doublets are scored per sample, before pooling.</b> Two cells can only share a droplet if they came from the same sample, so pairing cells across samples would invent impossible doublets. Nothing is removed here; the flags are set in Finalize.",
    rule: "<code>doublet</code>: score &gt; 0.3 or <code>bh_pval</code> &lt; 0.65 · <code>stringent_doublet</code>: score &gt; 0.3 or <code>bh_pval</code> &lt; 0.05",
    scene: sceneDoublets },

  { short: "Pool", nodes: ["pool"], tag: "once per run",
    t: "Pool all samples into one object",
    p: "<code>POOL_ALL</code> waits until every sample has finished QC, then stacks them into one object. Each barcode gets its sample ID appended so barcodes stay unique, and each cell carries its sample's <code>cell_or_nuclei</code> label. Samples are joined on gene IDs when every sample has them (otherwise on gene symbols), gene-level counts are summed across samples, and every sample's GMM cutoffs are combined into one table.",
    tags: [["tool", "anndata"]],
    io: [["Runs", "<code>bin/pool_all.py</code>"],
         ["Reads", "every <code>*_postqc.h5ad</code> and <code>*_qc_thresholds.csv</code>"],
         ["Writes", "<code>scautoqc_pooled0.h5ad</code> (handed on) and <code>qc_thresholds.csv</code>"],
         ["Resources", "1 CPU · max(10 GB, 1.65 GB × samples) × attempt"]],
    why: "<b>Some decisions need every sample side by side.</b> Dropping a sample where almost nothing passed can only happen once all samples are in one place. Per-cell calls were made per sample, so pooling doesn't change them.",
    rule: "barcode → <code>&lt;barcode&gt;-&lt;sampleID&gt;</code> · gene counts summed across samples",
    scene: scenePool },

  { short: "Finalize", nodes: ["fin"], tag: "once per run",
    t: "Annotate, flag and filter",
    p: "<code>FINALIZE_QC</code> joins your optional metadata by <code>sampleID</code> and the Scrublet scores by barcode, marks cell-cycle, immunoglobulin and T-cell-receptor genes, and counts passing cells per sample. It keeps the cells that passed QC and drops samples where almost nothing passed.",
    tags: [["tool", "pandas + sctk"], ["opt", "--metadata"]],
    io: [["Runs", "<code>bin/finalize_qc.py</code>"],
         ["Keeps", "<code>original</code>: <code>good_qc_cluster ≤ 80</code> · <code>combined</code>: <code>consensus_pass_auto_filter ≤ 80</code> · <code>multires</code>: <code>keep_multires</code>"],
         ["Writes", "<code>scautoqc_pooled.h5ad</code>, <code>scautoqc_pooled_filtered.h5ad</code>, <code>sample_passqc_df.csv</code>, plots in <code>5_6_qc_plots_overall/</code>"],
         ["Resources", "1 CPU · 16 GB + 6.5 × input size (GB), × attempt"]],
    why: "<b>Two files, so nothing is lost.</b> The unfiltered object keeps every cell and flag, so you can apply a stricter rule later (say, mito ≤ 20) without rerunning. Doublets are flagged, not removed.",
    rule: "drop a whole sample if <code>passQC_frac80</code> &lt; 0.1 and <code>passQC_count80</code> &lt; 100",
    scene: sceneFinalize },

  { short: "Integrate", nodes: ["integ"], tag: "once per object · GPU for scVI",
    t: "Integrate samples with scVI",
    p: "Samples differ for technical as well as biological reasons (batch effects). scVI, a neural-network model, learns a 20-number summary of each cell that keeps the biology but corrects for <code>--batch_key</code>, depth and mitochondrial share. It trains on highly variable genes (HVGs), without stringent doublets or cell-cycle genes. Without a batch key (<code>none</code>), <code>EMBED</code> runs instead, on a CPU: PCA, neighbours and UMAP, no integration. An <code>--integration_sheet</code> makes several objects from the pooled one, one per row, each with its own cells and batch key.",
    tags: [["tool", "scVI"], ["opt", "--batch_key"], ["opt", `--hvg_strategy ${CONFIG.hvg_strategy}`], ["opt", "--integration_sheet"]],
    io: [["Runs", "<code>bin/integration.py</code>: in <code>INTEGRATE</code> with a batch key, in <code>EMBED</code> without one"],
         ["Reads", "<code>scautoqc_pooled_filtered.h5ad</code> (backed mode, to save memory)"],
         ["Writes", "<code>scautoqc_integrated.h5ad</code> (+ <code>X_scvi</code>, UMAP), <code>6_models/scvi_model.pkl</code>, <code>elbo_training.png</code>; <code>EMBED</code>: <code>X_pca</code> and UMAP only. A sheet row writes <code>6_integration/&lt;name&gt;/scautoqc_integrated_&lt;name&gt;.h5ad</code> and its model files."],
         ["Resources", "1 CPU + 1 GPU (16 GB) · max(8 GB, input GB × 18, rounded up to 8 GB) × attempt; on Sanger: the <code>gpu</code> queue on farm22, <code>cub22-inference</code> with <code>--sanger_gpu_hpc cub22</code>; <code>EMBED</code>: the same, with no GPU"]],
    why: "<b>HVGs are chosen for cells and nuclei separately, then combined.</b> The two express genes differently, so one shared list would favour whichever is more common. The output keeps every gene, but only the cells scVI trained on: stringent doublets are not in it.",
    rule: "train on HVGs(cell) ∪ HVGs(nuclei), up to 5000 each, minus cell-cycle genes and stringent doublets · with a sheet, per row, on that row's cells",
    scene: sceneIntegrate },

  { short: "Manual subset", nodes: ["subset"], tag: "per sample, in parallel",
    t: "Your own cutoffs instead of automatic QC",
    p: "With <code>-entry subset</code> the automatic QC is skipped, whatever the input setup above. <code>SUBSET_OBJECT</code> reads a plain list of sample IDs and each sample's Cell Ranger output under <code>--cr_prefix</code>, computes the same QC metrics, removes mouse cells and genes if a human–mouse <code>gem_classification</code> file is present, and keeps only cells inside your limits. Doublet scoring and pooling run as usual; <code>FINALIZE_QC_BASIC</code> adds scores and metadata but removes nothing.",
    tags: [["opt", "-entry subset"], ["opt", "--limits_csv"], ["opt", "--cr_prefix"]],
    io: [["Runs", "<code>bin/subset.py</code>"],
         ["Reads", "<code>--SAMPLEFILE</code> (sample IDs only), Cell Ranger <code>filtered_feature_bc_matrix</code> under <code>--cr_prefix</code> (<code>&lt;cr_prefix&gt;/&lt;id&gt;</code>, or a pooled <code>multi</code> run's <code>&lt;cr_prefix&gt;/&lt;run&gt;/outs/per_sample_outs/&lt;id&gt;</code>), <code>--limits_csv</code>; <code>FINALIZE_QC_BASIC</code> also joins <code>--metadata</code>"],
         ["Writes", "<code>2_qc_objects/&lt;id&gt;_&lt;id&gt;_subsetted.h5ad</code>"],
         ["Resources", "1 CPU · 8 GB × attempt"]],
    why: "<b>For when you already know your cutoffs.</b> Use it to reproduce a published filter exactly, or for data the automatic QC wasn't built for. No integration runs in this mode.",
    rule: "keep a cell only if every metric is within its <code>low</code> / <code>high</code> limit in <code>--limits_csv</code>",
    scene: sceneSubset },
  { short: "Finalize (basic)", nodes: ["finb"], tag: "once per run",
    t: "Pool, flag, and keep every cell",
    p: "After Scrublet and pooling, <code>FINALIZE_QC_BASIC</code> joins your optional <code>--metadata</code> by <code>sampleID</code> and the Scrublet scores by barcode, flags doublets and marks cell-cycle, immunoglobulin and T-cell-receptor genes. Nothing is removed after your limits.",
    tags: [["opt", "--metadata"]],
    io: [["Runs", "<code>bin/finalize_qc_basic.py</code>"], ["Reads", "the pooled subset and every <code>*_scrublet.csv</code>; <code>--metadata</code> if given"],
         ["Writes", "<code>scautoqc_pooled_basic.h5ad</code>"], ["Resources", "as Finalize"]],
    why: "<b>Flags, not a filter.</b> <code>doublet</code> and <code>stringent_doublet</code> use the same rule as Finalize; whether to remove those cells is up to you.",
    rule: "<code>doublet</code>: score &gt; 0.3 or <code>bh_pval</code> &lt; 0.65 · <code>stringent_doublet</code>: score &gt; 0.3 or <code>bh_pval</code> &lt; 0.05",
    scene: sceneFinalizeBasic },
];

/* ───────────── Inputs (§4): clicking an input file on the map shows its format; inputs are not tour stops ─────────────
   Keyed by the file node's id. Columns, defaults and behaviour read from main.nf createInputChannels(),
   bin/qc.py, bin/subset.py and bin/finalize_qc.py; examples are the repository's own example files. */
const SHEET_EX = {   // example_input.csv from the repository (first three rows); the other setups swap its columns
  starsolo: "sampleID,path_to_starsolo,path_to_cellbender,cell_or_nuclei\nsample1,/path/to/sample1/starsolo/output,/path/to/sample1/cellbender/output,cell\nsample2,/path/to/sample2/starsolo/output,/path/to/sample2/cellbender/output,cell\nsample3,/path/to/sample3/starsolo/output,/path/to/sample3/cellbender/output,nuclei",
};
const sheetExample = () => {
  let rows = SHEET_EX.starsolo.split("\n").map(l => l.split(","));
  if (!SETUP.cb) rows = rows.map(r => r.filter((_, j) => j !== 2));
  return rows.map(r => r.join(",")).join("\n")
    .replace("path_to_starsolo", byS("path_to_starsolo", "path_to_cellranger")).replace(/starsolo\/output/g, byS("starsolo/output", "cellranger/outs"));
};
const INPUTS = {
  sheet: { flag: "<code>--SAMPLEFILE</code>", t: "samples.csv",
    p: () => `A CSV with a header and one row per sample. Each row points at that sample's ${AL()} output${SETUP.cb ? " and its CellBender output" : ""}, and says whether it is cells or nuclei. A file without a <code>sampleID</code> header is read the legacy way: one sample ID per line, with the folders given by <code>--${byS("ss", "cr")}_prefix</code>${SETUP.cb ? " and <code>--cb_prefix</code>" : ""}.`,
    head: ["Column", "Required", "What it holds"],
    rows: () => [
      ["<code>sampleID</code>", "yes", "a unique ID; it is appended to every barcode, and <code>--metadata</code> joins on it"],
      isSS() ? ["<code>path_to_starsolo</code>", "yes", `the STARsolo folder: reads <code>output/${CONFIG.ss_out}/filtered/</code> (<code>--ss_out</code>) and <code>output/Velocyto/raw/</code>`]
             : ["<code>path_to_cellranger</code>", "yes", "a Cell Ranger <code>count</code> or <code>multi</code> folder or its <code>outs/</code>: reads <code>filtered_feature_bc_matrix.h5</code>, or for <code>multi</code> the sample's <code>per_sample_outs/&lt;id&gt;/</code>; no Velocyto counts"],
      SETUP.cb ? ["<code>path_to_cellbender</code>", "recommended", "the CellBender folder: reads <code>cellbender.h5</code> (<code>--cellbender_input</code>)"]
               : ["<code>path_to_cellbender</code>", "left out", `without it, cells come from ${AL()}'s filtered matrix and <code>percent_soup</code> is 0`],
      ["<code>cell_or_nuclei</code>", "no", "<code>cell</code> or <code>nuclei</code>: picks the QC bounds (and, with <code>--gather_mode auto</code>, the gather mode); empty = <code>cell</code>"]],
    note: () => isSS() ? "Recommended setup. <code>subset</code> mode reads a plain list of sample IDs instead."
      : "If the header has <code>path_to_cellranger</code>, Cell Ranger counts are used even when <code>path_to_starsolo</code> is there too (Velocyto then still comes from STARsolo). <code>subset</code> mode reads a plain list of sample IDs instead.",
    example: sheetExample,
    exampleLab: () => isRec() ? "example_input.csv, from the repository" : "example_input.csv, adapted to this setup",
    rule: "one row = one sample · <code>sampleID</code> unique · a missing <code>cell_or_nuclei</code> is treated as <code>cell</code>",
    scene: sceneSheet },

  metrics: { flag: "<code>--metrics_csv</code>", t: "example_cutoffs_qc.csv",
    p: "Optional. Replaces <code>RUN_QC</code>'s built-in GMM settings for every sample: one row per core metric, with the outer bounds the GMM must stay inside. Without it, the bounds for <code>cell</code> or <code>nuclei</code> samples are used.",
    head: ["Column", "Required", "What it holds"],
    rows: [["(first, unnamed)", "yes", "the metric: <code>n_counts</code>, <code>n_genes</code>, <code>percent_mito</code>, <code>percent_spliced</code>"],
           ["<code>min</code>, <code>max</code>", "yes", "outer bounds; <code>None</code> or empty = no bound"],
           ["<code>scale</code>", "yes", "<code>log</code> in the example"],
           ["<code>side</code>", "yes", "<code>min_only</code>, <code>max_only</code> or <code>both</code>: which cutoffs the GMM may set"],
           ["<code>min_pass_rate</code>", "yes", "<code>0.1</code> in the example"]],
    note: () => (isSS() ? "" : "<b>Keep the <code>percent_spliced</code> row even with Cell Ranger:</b> <code>RUN_QC</code> deletes it when there are no spliced layers, and stops with an error if it is missing. ")
      + "In <code>original</code> and <code>combined</code> modes the <code>percent_mito</code> <code>max</code> is replaced by each mito window (20, 50, 80).",
    example: ",min,max,scale,side,min_pass_rate\n\"n_counts\",200,None,\"log\",\"min_only\",0.1\n\"n_genes\",100,None,\"log\",\"min_only\",0.1\n\"percent_mito\",0.1,,\"log\",\"max_only\",0.1\n\"percent_spliced\",50,97.5,\"log\",\"both\",0.1",
    exampleLab: "example_cutoffs_qc.csv, from the repository",
    rule: "one row per core metric, read as <code>(min, max, scale, side, min_pass_rate)</code> for the GMM",
    scene: () => sceneCsv({p: "m", file: "example_cutoffs_qc.csv", head: ["", "min", "max", "side"], cols: [0, 112, 160, 214],
      rows: [["n_counts", "200", "None", "min_only"], ["n_genes", "100", "None", "min_only"], ["percent_mito", "0.1", "", "max_only"], ["percent_spliced", "50", "97.5", "both"]],
      to: {y: 120, t: "Automatic QC", s: "RUN_QC"}, cap: ["The GMM looks for each cutoff inside these bounds, per sample.", isSS() ? "Columns scale and min_pass_rate are left out of the drawing." : "With Cell Ranger, the percent_spliced row is read and then dropped."]}) },

  limits: { flag: "<code>--limits_csv</code>", t: "example_cutoffs_subset.csv",
    p: "Only for <code>-entry subset</code>. One row per QC metric with the lowest and highest value a cell may have; <code>SUBSET_OBJECT</code> keeps only the cells inside every limit. Without the flag, the repository's example file is used.",
    head: ["Column", "Required", "What it holds"],
    rows: [["<code>metric</code>", "yes", "a QC column computed by <code>subset.py</code>, e.g. <code>n_counts</code>, <code>n_genes</code>, <code>percent_mito</code>"],
           ["<code>low</code>", "no", "keep cells with metric ≥ <code>low</code>; empty = no lower limit"],
           ["<code>high</code>", "no", "keep cells with metric ≤ <code>high</code>; empty = no upper limit"]],
    note: "Read in subset mode only; the automatic QC never uses it.",
    example: "metric,low,high\nn_counts,,100000\nn_genes,500,\npercent_mito,,20",
    exampleLab: "example_cutoffs_subset.csv, the default",
    rule: "keep a cell only if <code>low</code> ≤ metric ≤ <code>high</code> on every row; an empty limit is skipped",
    scene: () => sceneCsv({p: "l", file: "example_cutoffs_subset.csv", dash: true, head: ["metric", "low", "high"], cols: [0, 130, 200],
      rows: [["n_counts", "", "100000"], ["n_genes", "500", ""], ["percent_mito", "", "20"]],
      to: {y: 90, t: "Manual subset", s: "SUBSET_OBJECT"}, cap: ["Each row is one limit; a cell must be inside all of them.", "Empty cells mean no limit on that side."]}) },

  meta: { flag: "<code>--metadata</code>", t: "metadata.csv",
    p: "Optional. One row per sample, with any columns you like (donor, tissue, …). Finalize joins them onto every cell by <code>sampleID</code>, so each cell carries its sample's details. In <code>subset</code> mode, Finalize (basic) does the same.",
    head: ["Column", "Required", "What it holds"],
    rows: [["<code>sampleID</code>", "yes", "must match the sample sheet's <code>sampleID</code>"],
           ["any other column", "no", "copied onto every cell of that sample, stored as a category; <code>Unnamed</code> columns (a saved index) are dropped"]],
    note: "A sample missing from the file gets empty values. The repository has no example file.",
    rule: "joined on <code>sampleID</code>, keeping every cell; a sample not in the file gets empty values",
    scene: () => sceneCsv({p: "d", file: "metadata.csv", head: ["sampleID", "your columns …"], cols: [0, 130],
      rows: [["sample1", "…"], ["sample2", "…"], ["sample3", "…"]],
      to: {y: 90, t: "Finalize QC", s: "FINALIZE_QC"}, cap: ["One row per sample; every cell of that sample gets its values.", "The column names are yours; only sampleID is required."]}) },

  isheet: { flag: "<code>--integration_sheet</code>", t: "example_integration_sheet.csv",
    p: "Optional. Makes several objects from the one pooled object instead of one: one row per object, each with its own cells, batch key and output folder. Rows with a batch key are integrated with scVI in <code>INTEGRATE</code>, on a GPU; rows without one get PCA, neighbours and UMAP in <code>EMBED</code>, on a CPU. Read by <code>all</code>, <code>after_qc</code> and <code>only_integrate</code>.",
    head: ["Column", "Required", "What it holds"],
    rows: [["<code>name</code>", "yes", "unique; letters, digits, <code>.</code>, <code>_</code> and <code>-</code>. Names the folder <code>6_integration/&lt;name&gt;/</code> and the files in it"],
           ["<code>batch_key</code>", "no", "obs column scVI corrects for; empty or <code>none</code> = PCA/UMAP only"],
           ["<code>subset_key</code>", "no", "obs column to pick cells by, e.g. one from <code>--metadata</code>; give it with <code>subset_values</code> or not at all"],
           ["<code>subset_values</code>", "no", "values of <code>subset_key</code> to keep, separated by <code>;</code>"],
           ["<code>hvg_batch_key</code>", "no", "this row's <code>--hvg_batch_key</code>; empty = the global one"],
           ["<code>obj</code>", "no", "<code>only_integrate</code>: the object this row reads; empty = <code>--path_for_scvi</code>. The other modes ignore it"]],
    note: "With a sheet, <code>--batch_key</code> is not read. <code>--n_top_genes</code>, <code>--hvg_strategy</code> and <code>--hvg_span</code> apply to every row. Each row drops stringent doublets and cell-cycle genes and picks its HVGs on its own cells; a <code>subset_values</code> value missing from the column stops the run.",
    example: "name,batch_key,subset_key,subset_values\nall,sampleID,,\nimmune,donor,compartment,Immune\nepithelial_stromal,sampleID,compartment,Epithelial;Stromal\nlung_only,,tissue,lung",
    exampleLab: "example_integration_sheet.csv, from the repository",
    rule: "one row = one object · <code>name</code> unique · a row without <code>batch_key</code> runs <code>EMBED</code>, not scVI",
    scene: () => sceneCsv({p: "i", file: "example_integration_sheet.csv", head: ["name", "batch_key", "subset_key", "subset_values"], cols: [0, 80, 150, 240],
      rows: [["all", "sampleID", "", ""], ["immune", "donor", "compartment", "Immune"], ["lung_only", "", "tissue", "lung"]],
      to: {y: 90, t: "Integrate", s: "INTEGRATE"}, cap: ["Each row is one object: its own cells, batch key and output folder.", "lung_only has no batch key, so it gets PCA and UMAP in EMBED, not scVI."]}) },
};

/* ───────────── Glossary (§5) ───────────── */
const GLOSSARY = [
  [/\bbarcodes?\b/, "A short DNA tag shared by every molecule from one droplet: one barcode is one droplet, usually one cell."],
  [/\bambient\b/, "RNA floating free in the droplet's liquid, from broken cells, counted as if the cell had made it."],
  [/\bCellBender\b/, "A tool that estimates the ambient RNA in each droplet and removes it from the counts."],
  [/\bSTARsolo\b/, "An aligner: maps sequencing reads to the genome and counts molecules per gene, per barcode."],
  [/\bCell Ranger\b/, "10x Genomics' aligner and counter; it does the same job as STARsolo."],
  [/\bVelocyto\b/, "Counts made from spliced (mature) and unspliced (unfinished) RNA separately."],
  [/\bQC clusters?\b/, "Groups of cells with similar QC metrics; the keep-or-drop vote is taken per group."],
  [/\bScrublet\b/, "A tool that scores how much each cell looks like simulated doublets."],
  [/\bHVGs?\b/, "Highly variable genes: the genes whose expression varies most across cells."],
  [/\bUMAP\b/, "A 2-D picture of the cells in which similar cells sit close together."],
];

/* ───────────── Run it (§4): entry points ─────────────
   Entry points are parts of the one pipeline; each lists the boxes it runs, and the steps it runs show as
   numbered chips (the map's numbers). `order` gives the run order where it differs from the step numbers. */
const RUN = [
  { id: "all", nodes: ["sheet", "gather", "runqc", "dbl", "pool", "fin", "integ"],
    t: "Everything, start to finish",
    p: "Gathers, QCs and scores every sample, pools them, filters, and integrates with scVI. This is the usual choice for a new dataset.",
    need: "<code>--SAMPLEFILE</code>, and <code>--batch_key</code> for scVI (<code>none</code>: PCA/UMAP only) or an <code>--integration_sheet</code>. Optional: <code>--metadata</code>, <code>--celltypist_model</code>." },
  { id: "only_qc", nodes: ["sheet", "gather", "runqc", "dbl"],
    t: "Per-sample QC only",
    p: "Stops after doublet scoring. Use it to look at the per-sample QC plots before committing to pooling and integration, then continue with <code>after_qc</code>.",
    need: "<code>--SAMPLEFILE</code> and the input paths." },
  { id: "after_qc", nodes: ["sheet", "pool", "fin", "integ"],
    t: "Pick up where only_qc stopped",
    p: "Starts from existing post-QC objects and Scrublet CSVs, then pools, filters and integrates. Handy for adding metadata or changing the batch key without redoing QC.",
    need: "<code>--SAMPLEFILE</code>, <code>--batch_key</code> or an <code>--integration_sheet</code>, <code>--postqc_path</code> (a <code>2_qc_objects/</code> folder) and <code>--scrublet_path</code> (a <code>3_doublet_scores/</code> folder).",
    warn: "<code>--SAMPLEFILE</code> must list the same samples as the objects in <code>--postqc_path</code>." },
  { id: "until_integrate", nodes: ["sheet", "gather", "runqc", "dbl", "pool", "fin"],
    t: "Everything except the GPU step",
    p: "Produces the pooled and filtered objects but doesn't integrate. Useful when you want to integrate with your own method, or no GPU is available.",
    need: "<code>--SAMPLEFILE</code> and the input paths." },
  { id: "only_integrate", nodes: ["integ"],
    t: "Integration only",
    p: "Runs scVI on an object you already have. Give one .h5ad, or a CSV listing several: each one is integrated as a separate task and its outputs are named after its file, in <code>6_integration/&lt;file&gt;/</code>. An <code>--integration_sheet</code> can name each row's object in its <code>obj</code> column.",
    need: "<code>--path_for_scvi</code> (or the sheet's <code>obj</code> column) and <code>--batch_key</code> or a sheet. Set <code>--from_scautoqc false</code> if the object lacks the <code>stringent_doublet</code> and <code>cc</code> columns." },
  { id: "subset", nodes: ["sheet", "subset", "dbl", "pool", "finb"], order: ["subset", "dbl", "pool", "finb"],
    t: "Manual cutoffs, no automatic QC",
    p: "Reads Cell Ranger output, keeps cells inside your limits, scores doublets, pools, and adds metadata without removing anything. No integration.",
    need: "<code>--SAMPLEFILE</code> (a plain list of sample IDs), <code>--cr_prefix</code>, <code>--limits_csv</code>." },
];

/* Command builder. An option is offered when a step that reads it runs in the mode (or the mode is in
   `only`); `reveal` switches the input setup
   when Find anything asks for an option the setup hides; `req(m)` locks it on, `dis(bd)` greys it out with a reason, `bad(v)` flags an invalid value.
   Flags and defaults are read from nextflow.config and main.nf. */
const OPTS = [
  {g: "Inputs", f: "--SAMPLEFILE", t: "text", v: "samples.csv", vBy: {subset: "samples.txt"}, nodes: ["sheet"], req: m => has(m, "sheet"),
   h: m => m.id === "subset" ? "plain list of sample IDs" : "CSV with a <code>sampleID</code> header, or an ID list"},
  {g: "Inputs", f: "--ss_prefix", t: "text", v: "/path/to/starsolo-results", nodes: ["gather"], when: () => isSS(), reveal: () => setSetup("aligner", "starsolo"), h: () => "only for a plain ID list"},
  {g: "Inputs", f: "--cb_prefix", t: "text", v: "/path/to/cellbender-results", nodes: ["gather"], when: () => SETUP.cb, reveal: () => setSetup("cb", true), h: () => "only for a plain ID list"},
  {g: "Inputs", f: "--cr_prefix", t: "text", v: "/path/to/cellranger", nodes: ["gather", "subset"], when: m => !isSS() || has(m, "subset"), reveal: () => setSetup("aligner", "cellranger"), req: m => has(m, "subset"), h: m => has(m, "subset") ? "Cell Ranger outputs" : "only for a plain ID list"},
  {g: "Inputs", f: "--ss_out", t: "sel", vals: ["GeneFull", "Gene"], nodes: ["gather"], when: () => isSS(), reveal: () => setSetup("aligner", "starsolo"), h: () => "STARsolo matrix"},
  {g: "Inputs", f: "--postqc_path", t: "text", v: "results/2_qc_objects", only: ["after_qc"], req: () => true, h: () => "post-QC <code>.h5ad</code> folder"},
  {g: "Inputs", f: "--scrublet_path", t: "text", v: "results/3_doublet_scores", only: ["after_qc"], req: () => true, h: () => "Scrublet CSV folder"},
  {g: "Inputs", f: "--path_for_scvi", t: "text", v: "scautoqc_pooled_filtered.h5ad", only: ["only_integrate"], req: () => true, h: () => "an <code>.h5ad</code>, or a CSV of several"},
  {g: "Inputs", f: "--limits_csv", t: "text", v: "cutoffs.csv", nodes: ["subset"], on: true, h: () => "default: <code>example_cutoffs_subset.csv</code>"},
  {g: "QC", f: "--gather_mode", t: "sel", vals: ["cellbender", "auto", "intersection"], nodes: ["gather"], when: () => SETUP.cb, reveal: () => setSetup("cb", true), h: () => "which barcodes are cells, with CellBender"},
  {g: "QC", f: "--keep_genes", t: "text", v: "filtered", nodes: ["gather"], h: () => "<code>all</code> (default), <code>filtered</code> or a gene list file"},
  {g: "QC", f: "--qc_mode", t: "sel", vals: ["original", "multires", "combined"], nodes: ["runqc", "fin"],
   h: m => has(m, "runqc") ? "how cells are kept" : "<b>match the mode <code>RUN_QC</code> used</b>: Finalize filters on its columns"},
  {g: "QC", f: "--consensus_floor", t: "text", v: "0.90", nodes: ["runqc"], h: () => "rescue floor, 0 to 1",
   dis: bd => { const q = bd.o["--qc_mode"]; return q.on && q.v !== "original" ? "" : "only with --qc_mode multires or combined"; },
   bad: v => !(v.trim() !== "" && +v >= 0 && +v <= 1) && "must be between 0 and 1"},
  {g: "QC", f: "--gmm_cutoff", t: "sel", vals: ["inner", "outer"], nodes: ["runqc"], h: () => "GMM cutoff side"},
  {g: "QC", f: "--celltypist_model", t: "text", v: "gut", nodes: ["runqc"], on: true, h: () => "<code>gut</code> or <code>name:model.pkl</code>"},
  {g: "QC", f: "--metrics_csv", t: "text", v: "metrics.csv", nodes: ["runqc"], h: () => "custom GMM settings"},
  {g: "QC", f: "--metadata", t: "text", v: "metadata.csv", nodes: ["fin", "finb"], on: true, h: () => "joined on <code>sampleID</code>"},
  {g: "Integration", f: "--batch_key", t: "text", v: "sampleID", nodes: ["integ"], req: m => has(m, "integ"), h: () => "obs column scVI corrects for; <code>none</code>: PCA/UMAP only",
   dis: bd => bd.o["--integration_sheet"].on ? "the sheet sets it per row" : ""},
  {g: "Integration", f: "--integration_sheet", t: "text", v: "integration_sheet.csv", nodes: ["integ"], h: () => "several objects, one per row"},
  {g: "Integration", f: "--hvg_strategy", t: "sel", vals: ["cell_nuclei_union", "global"], nodes: ["integ"], h: () => "HVG selection"},
  {g: "Integration", f: "--n_top_genes", t: "text", v: "5000", nodes: ["integ"], h: () => "per group with the union", bad: v => !/^\d+$/.test(v.trim()) && "must be a whole number"},
  {g: "Integration", f: "--hvg_batch_key", t: "text", v: "sampleID", nodes: ["integ"], h: () => "batch-aware HVGs"},
  {g: "Integration", f: "--hvg_span", t: "text", v: "auto", nodes: ["integ"], h: () => "<code>auto</code>: 1.0 with a HVG batch key, else 0.3",
   bad: v => !(v.trim() === "auto" || (+v > 0 && +v <= 1)) && "must be auto or a number in (0, 1]"},
  {g: "Integration", f: "--from_scautoqc", t: "sel", vals: ["true", "false"], nodes: ["integ"], h: m => m.id === "only_integrate" ? "<b>false</b> if the object lacks <code>stringent_doublet</code> / <code>cc</code>" : "drop doublets and cc genes"},
  {g: "Run", f: "-profile", t: "sel", vals: ["singularity", "apptainer", "docker", "sanger", "standard"], always: true, req: () => true, h: () => "where containers run"},
  {g: "Run", f: "--project_tag", t: "text", v: "test1", always: true, on: true, h: () => "→ <code>scautoqc-results-test1/</code>"},
  {g: "Run", f: "--sanger_gpu_hpc", t: "sel", vals: ["farm22", "cub22"], nodes: ["integ"], h: () => "Sanger GPU host",
   dis: bd => bd.o["-profile"].v === "sanger" ? "" : "only with -profile sanger"},
  {g: "Run", f: "--sanger_gpu_project", t: "text", v: "sXXXX", nodes: ["integ"], h: () => "cost code starting with <code>s</code>",
   dis: bd => { const g = bd.o["--sanger_gpu_hpc"]; return bd.o["-profile"].v === "sanger" && g.on && g.v === "cub22" ? "" : "only with --sanger_gpu_hpc cub22"; },
   bad: v => !/^s.+/.test(v.trim()) && "must start with s"},
  {g: "Run", f: "-resume", t: "bool", always: true, on: true, h: () => "reuse cached tasks"},
];
const RUN_NOTE = `<b>Use Nextflow 24.04 to 25.10.</b> Nextflow 26.04 and later parse pipelines strictly and reject <code>-entry</code>,
            so the pipeline refuses to start on them.<br><b>Out of memory? It retries.</b> If a task is killed with exit code 130, Nextflow retries it
            up to 5 times, and its memory is multiplied by the attempt number. Any other error stops the run. Every process uses 1 CPU;
            each step's own needs are under “Files and resources” in the tour.`;

/* ───────────── What you get (§8) ─────────────
   Paths under scautoqc-results-<project_tag>/; each file's columns and values read from the script that writes
   it (bin/gather_matrices.py, qc.py, flag_doublet.py, pool_all.py, finalize_qc.py, integration.py). `by` lists the
   boxes that make it (linked to their steps); `first` marks the one to read first. A field may follow the setup. */
/* ───────────── What you get: examples (peek) ─────────────
   The keys are those of an example run (STARsolo + CellBender, --qc_mode multires; its CellTypist columns left out); the
   integrated object's extra keys are read from bin/integration.py. Cell counts, sample names and values are made up. */
const EX_NOTE = "Example run: STARsolo + CellBender, <code>--qc_mode multires</code>; counts and values are made up";
const EX_CTP = "With <code>--celltypist_model</code> (empty by default), obs also has one label column per model, each with <code>_prob</code> and <code>_uncertain</code>; <code>gut</code> adds <code>cecilia22_predH</code>, <code>cecilia22_predL</code>, <code>elmentaite21_pred</code>, <code>suo22_pred</code> and <code>megagut_pred</code>.";
const EX_HEADS = {"gather":{"obs":{"index":["TTGACAGGTCACGCAG","AGGCGCGCCCTCCTGA","AGTGCGTGGACACTCG","CTATGAATCTCTGATT","TACCCACTCTGCCAAA"],"cols":[["cell_probability","float64",["1.000000","0.899710","1.000000","1.000000","0.948787"],""],["droplet_efficiency","float64",["1.860455","2.233165","1.890022","1.344516","1.112685"],""]]},"var":{"index":["MIR1302-2HG","FAM138A","OR4F5","AL627309.1","AL627309.3"],"cols":[["gene_ids","object",["ENSG00000243485","ENSG00000237613","ENSG00000186092","ENSG00000238009","ENSG00000239945"],""],["feature_type","category",["Gene Expression","Gene Expression","Gene Expression","Gene Expression","Gene Expression"],"1 categories"],["gene_name","object",["MIR1302-2HG","FAM138A","OR4F5","AL627309.1","AL627309.3"],""]]}},"postqc":{"obs":{"index":["GCTAAAGACAATTACA","TAACATACACGTCAGC","ACGAAACTTGTTGGCC","CAGTGTGAATCGCTTA","AGGGTTAAGTAAGTGT"],"cols":[["cell_probability","float64",["1.000000","1.000000","1.000000","0.917520","0.940007"],""],["droplet_efficiency","float64",["1.222465","2.127023","2.268968","1.668829","0.966966"],""],["n_counts","int64",["268","1327","452","312","165"],""],["log1p_n_counts","float64",["5.746766","8.339800","6.736043","5.973252","5.861855"],""],["n_genes","int32",["225","714","427","245","33"],""],["log1p_n_genes","float64",["5.533997","6.611880","6.780005","5.871624","3.679078"],""],["percent_mito","float64",["0.701096","2.014901","0.524716","0.286347","1.922927"],""],["n_counts_mito","float64",["1.820364","29.786688","2.553361","1.099014","2.689015"],""],["percent_ribo","float64",["0.652828","0.156695","0.411040","0.000000","0.000000"],""],["n_counts_ribo","float64",["2.208290","2.083830","2.145063","0.000000","0.000000"],""],["percent_hb","float64",["0.000000","0.061705","0.000000","0.000000","0.000000"],""],["n_counts_hb","float64",["0.000000","1.012343","0.000000","0.000000","0.000000"],""],["percent_top50","float64",["31.300884","47.676168","24.548648","26.954190","86.777549"],""],["n_counts_raw","float32",["297.617178","1385.330652","459.165738","363.507275","197.585940"],""],["log1p_n_counts_raw","float32",["6.556789","7.485710","6.438959","6.048594","5.609908"],""],["n_genes_raw","int64",["234","786","383","282","62"],""],["log1p_n_genes_raw","float64",["6.349853","6.114228","6.343968","5.333639","4.741051"],""],["percent_mito_raw","float32",["0.680951","1.884759","0.645335","0.341411","1.640744"],""],["n_counts_mito_raw","float32",["2.041831","27.702778","2.723217","1.128372","3.047094"],""],["percent_ribo_raw","float32",["0.587121","0.152456","0.406422","0.000000","0.498004"],""],["n_counts_ribo_raw","float32",["1.925773","1.946573","1.843694","0.000000","0.861417"],""],["percent_hb_raw","float32",["0.000000","0.076067","0.000000","0.000000","0.000000"],""],["n_counts_hb_raw","float32",["0.000000","0.990319","0.000000","0.000000","0.000000"],""],["percent_top50_raw","float64",["31.943566","41.735379","30.815483","23.763685","86.783553"],""],["percent_soup","float64",["6.415395","2.485412","5.556260","4.731905","19.092021"],""],["n_counts_spliced","float32",["59.420200","410.269979","158.241691","84.221158","27.432738"],""],["log1p_n_counts_spliced","float32",["3.916749","5.947385","5.525254","4.961270","2.950824"],""],["n_genes_spliced","int64",["63","266","168","81","22"],""],["log1p_n_genes_spliced","float64",["3.944688","6.289661","4.319457","4.483878","3.544506"],""],["percent_mito_spliced","float32",["3.403055","7.812840","1.658904","1.109215","11.064670"],""],["n_counts_mito_spliced","float32",["1.807644","25.753098","3.403311","1.022000","2.856061"],""],["percent_ribo_spliced","float32",["3.157483","0.000000","1.368207","0.000000","3.782090"],""],["n_counts_ribo_spliced","float32",["2.288237","0.000000","2.009313","0.000000","1.006350"],""],["percent_hb_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_counts_hb_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["percent_top50_spliced","float64",["100.000000","31.109169","37.019127","69.175246","100.000000"],""],["n_counts_unspliced","float32",["189.831300","601.726084","214.171193","190.904816","32.187342"],""],["log1p_n_counts_unspliced","float32",["5.992146","5.812980","6.015215","5.557545","3.724220"],""],["n_genes_unspliced","int64",["182","522","217","180","29"],""],["log1p_n_genes_unspliced","float64",["4.473561","5.599177","6.110977","5.764947","3.089940"],""],["percent_mito_unspliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_counts_mito_unspliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["percent_ribo_unspliced","float32",["0.000000","0.386192","0.000000","0.000000","0.000000"],""],["n_counts_ribo_unspliced","float32",["0.000000","1.987518","0.000000","0.000000","0.000000"],""],["percent_hb_unspliced","float32",["0.000000","0.192585","0.000000","0.000000","0.000000"],""],["n_counts_hb_unspliced","float32",["0.000000","1.047783","0.000000","0.000000","0.000000"],""],["percent_top50_unspliced","float64",["33.815307","24.942587","27.358999","31.419172","100.000000"],""],["percent_spliced","float32",["21.025528","35.492637","39.221730","31.947704","49.066777"],""],["qc_cluster","category",["7","1","1","14","8"],"26 categories"],["cell_passed_qc","bool",["True","True","True","True","False"],""],["consensus_fraction","float64",["0.962097","0.883961","1.000000","0.000000","0.000000"],""],["cluster_passed_qc","bool",["True","True","True","False","False"],""],["consensus_passed_qc","bool",["True","True","True","False","False"],""],["keep_multires","bool",["True","True","True","False","False"],""],["pass_default","category",["False","True","False","False","False"],"2 categories"],["sampleID","category",["sample1","sample1","sample1","sample1","sample1"],"1 categories"]]},"var":{"index":["MIR1302-2HG","FAM138A","OR4F5","AL627309.1","AL627309.3"],"cols":[["gene_ids","object",["ENSG00000243485","ENSG00000237613","ENSG00000186092","ENSG00000238009","ENSG00000239945"],""],["feature_type","category",["Gene Expression","Gene Expression","Gene Expression","Gene Expression","Gene Expression"],"1 categories"],["gene_name","object",["MIR1302-2HG","FAM138A","OR4F5","AL627309.1","AL627309.3"],""],["mito","bool",["False","False","False","False","False"],""],["ribo","bool",["False","False","False","False","False"],""],["hb","bool",["False","False","False","False","False"],""],["n_counts","int64",["0","0","0","1","0"],""],["n_cells","int64",["0","0","0","1","0"],""],["n_counts_raw","float32",["0.000000","0.000000","0.000000","1.006991","0.000000"],""],["n_cells_raw","int32",["0","0","0","1","0"],""],["n_counts_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_cells_spliced","int32",["0","0","0","0","0"],""],["n_counts_unspliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_cells_unspliced","int32",["0","0","0","0","0"],""]]}},"pooled":{"obs":{"index":["GATGCATACGCCTTTA-sample1","CTTGCTGTGTCCACCC-sample1","CATCGGACTGGCATTT-sample1","TTATTACACTCAGAAA-sample1","CAGAACTCGGGTAATT-sample1"],"cols":[["cell_probability","float64",["0.863956","0.859048","0.856026","0.925789","0.924529"],""],["droplet_efficiency","float64",["0.996218","2.500000","1.783306","1.573821","0.878530"],""],["n_counts","int64",["300","1218","460","359","167"],""],["log1p_n_counts","float64",["6.184693","7.604728","6.398105","5.228346","5.226079"],""],["n_genes","int32",["212","867","470","314","33"],""],["log1p_n_genes","float64",["5.242723","6.314899","5.325751","5.867191","3.990489"],""],["percent_mito","float64",["0.662538","2.417308","0.669552","0.280360","1.963741"],""],["n_counts_mito","float64",["2.229572","28.184728","3.066277","1.041625","3.098401"],""],["percent_ribo","float64",["0.616753","0.147448","0.426060","0.000000","0.000000"],""],["n_counts_ribo","float64",["2.194331","2.182108","1.896301","0.000000","0.000000"],""],["percent_hb","float64",["0.000000","0.075008","0.000000","0.000000","0.000000"],""],["n_counts_hb","float64",["0.000000","1.110182","0.000000","0.000000","0.000000"],""],["percent_top50","float64",["34.909370","38.541263","21.977733","27.367541","91.440288"],""],["n_counts_raw","float32",["313.886779","1658.224708","494.427290","307.376345","202.325368"],""],["log1p_n_counts_raw","float32",["6.003801","6.416659","6.018598","5.169923","5.587524"],""],["n_genes_raw","int64",["287","770","400","293","64"],""],["log1p_n_genes_raw","float64",["5.146391","6.344586","5.956030","4.961091","4.585875"],""],["percent_mito_raw","float32",["0.664751","1.991603","0.510681","0.324986","1.301449"],""],["n_counts_mito_raw","float32",["1.779924","27.565363","2.623136","1.121918","2.792320"],""],["percent_ribo_raw","float32",["0.611638","0.150354","0.403890","0.000000","0.442021"],""],["n_counts_ribo_raw","float32",["1.960888","2.230353","1.925224","0.000000","1.063264"],""],["percent_hb_raw","float32",["0.000000","0.060085","0.000000","0.000000","0.000000"],""],["n_counts_hb_raw","float32",["0.000000","1.068197","0.000000","0.000000","0.000000"],""],["percent_top50_raw","float64",["34.105643","48.396164","30.152488","26.636212","78.445740"],""],["percent_soup","float64",["7.509596","3.018917","4.421303","4.201225","19.723630"],""],["n_counts_spliced","float32",["63.395469","412.902151","147.361928","74.233047","28.336388"],""],["log1p_n_counts_spliced","float32",["4.271861","6.305520","5.880735","5.001040","3.635003"],""],["n_genes_spliced","int64",["61","302","163","67","27"],""],["log1p_n_genes_spliced","float64",["4.355608","6.127685","4.972513","4.159702","3.179678"],""],["percent_mito_spliced","float32",["2.915260","8.072897","1.830200","1.178360","11.704715"],""],["n_counts_mito_spliced","float32",["2.132984","26.039833","3.297576","1.125839","2.898689"],""],["percent_ribo_spliced","float32",["3.021508","0.000000","1.298930","0.000000","4.414941"],""],["n_counts_ribo_spliced","float32",["1.788793","0.000000","2.127605","0.000000","1.097597"],""],["percent_hb_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_counts_hb_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["percent_top50_spliced","float64",["100.000000","25.721014","31.718421","81.084104","88.502695"],""],["n_counts_unspliced","float32",["176.093242","546.007460","242.034950","209.647943","29.029350"],""],["log1p_n_counts_unspliced","float32",["5.934334","5.749269","5.954180","4.593443","3.468608"],""],["n_genes_unspliced","int64",["150","431","215","198","32"],""],["log1p_n_genes_unspliced","float64",["4.482977","7.037374","6.067347","5.884459","3.230677"],""],["percent_mito_unspliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_counts_mito_unspliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["percent_ribo_unspliced","float32",["0.000000","0.362634","0.000000","0.000000","0.000000"],""],["n_counts_ribo_unspliced","float32",["0.000000","1.836308","0.000000","0.000000","0.000000"],""],["percent_hb_unspliced","float32",["0.000000","0.166193","0.000000","0.000000","0.000000"],""],["n_counts_hb_unspliced","float32",["0.000000","0.859907","0.000000","0.000000","0.000000"],""],["percent_top50_unspliced","float64",["35.933367","19.432957","24.957971","33.528420","99.527283"],""],["percent_spliced","float32",["21.024233","42.946181","37.461180","29.842114","41.908677"],""],["qc_cluster","category",["7","1","1","14","8"],"234 categories"],["cell_passed_qc","bool",["True","True","True","True","False"],""],["consensus_fraction","float64",["0.904364","1.000000","1.000000","0.000000","0.000000"],""],["cluster_passed_qc","bool",["True","True","True","False","False"],""],["consensus_passed_qc","bool",["True","True","True","False","False"],""],["keep_multires","bool",["True","True","True","False","False"],""],["pass_default","category",["False","True","False","False","False"],"2 categories"],["sampleID","category",["sample1","sample1","sample1","sample1","sample1"],"8 categories"],["cell_or_nuclei","category",["nuclei","nuclei","nuclei","nuclei","nuclei"],"2 categories"],["cluster_scrublet_score","float64",["0.165167","0.137934","0.211286","0.139048","0.086576"],""],["bh_pval","float64",["0.441979","0.571940","0.566239","0.459600","0.570486"],""],["scrublet_score","float64",["0.127219","0.170838","0.317932","0.191733","0.132640"],""],["scrublet_score_z","float64",["0.475180","0.898975","2.288335","0.803816","0.667421"],""],["scrublet_done","category",["True","True","True","True","True"],"2 categories"],["doublet","bool",["True","True","True","True","True"],""],["stringent_doublet","bool",["False","False","True","False","False"],""]]},"var":{"index":["MIR1302-2HG","FAM138A","OR4F5","AL627309.1","AL627309.3"],"cols":[["gene_ids","object",["ENSG00000243485","ENSG00000237613","ENSG00000186092","ENSG00000238009","ENSG00000239945"],""],["feature_type","category",["Gene Expression","Gene Expression","Gene Expression","Gene Expression","Gene Expression"],"1 categories"],["gene_name","object",["MIR1302-2HG","FAM138A","OR4F5","AL627309.1","AL627309.3"],""],["mito","bool",["False","False","False","False","False"],""],["ribo","bool",["False","False","False","False","False"],""],["hb","bool",["False","False","False","False","False"],""],["n_counts","int64",["4","0","0","72","0"],""],["n_counts_raw","float32",["4.394777","0.000000","0.000000","75.482465","0.000000"],""],["n_counts_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_counts_unspliced","float32",["1.062316","0.000000","0.000000","0.000000","0.000000"],""],["n_cells","int64",["4","0","0","69","0"],""],["n_cells_raw","int64",["4","0","0","64","0"],""],["n_cells_spliced","int64",["0","0","0","0","0"],""],["n_cells_unspliced","int64",["1","0","0","0","0"],""],["cc","bool",["False","False","False","False","False"],""],["ig","bool",["False","False","False","False","False"],""],["tcr","bool",["False","False","False","False","False"],""]]}},"integ":{"obs":{"index":["GATGCATACGCCTTTA-sample1","CTTGCTGTGTCCACCC-sample1","CATCGGACTGGCATTT-sample1","TTATTACACTCAGAAA-sample1","CAGAACTCGGGTAATT-sample1"],"cols":[["cell_probability","float64",["0.863956","0.859048","0.856026","0.925789","0.924529"],""],["droplet_efficiency","float64",["0.996218","2.500000","1.783306","1.573821","0.878530"],""],["n_counts","int64",["300","1218","460","359","167"],""],["log1p_n_counts","float64",["6.184693","7.604728","6.398105","5.228346","5.226079"],""],["n_genes","int32",["212","867","470","314","33"],""],["log1p_n_genes","float64",["5.242723","6.314899","5.325751","5.867191","3.990489"],""],["percent_mito","float64",["0.662538","2.417308","0.669552","0.280360","1.963741"],""],["n_counts_mito","float64",["2.229572","28.184728","3.066277","1.041625","3.098401"],""],["percent_ribo","float64",["0.616753","0.147448","0.426060","0.000000","0.000000"],""],["n_counts_ribo","float64",["2.194331","2.182108","1.896301","0.000000","0.000000"],""],["percent_hb","float64",["0.000000","0.075008","0.000000","0.000000","0.000000"],""],["n_counts_hb","float64",["0.000000","1.110182","0.000000","0.000000","0.000000"],""],["percent_top50","float64",["34.909370","38.541263","21.977733","27.367541","91.440288"],""],["n_counts_raw","float32",["313.886779","1658.224708","494.427290","307.376345","202.325368"],""],["log1p_n_counts_raw","float32",["6.003801","6.416659","6.018598","5.169923","5.587524"],""],["n_genes_raw","int64",["287","770","400","293","64"],""],["log1p_n_genes_raw","float64",["5.146391","6.344586","5.956030","4.961091","4.585875"],""],["percent_mito_raw","float32",["0.664751","1.991603","0.510681","0.324986","1.301449"],""],["n_counts_mito_raw","float32",["1.779924","27.565363","2.623136","1.121918","2.792320"],""],["percent_ribo_raw","float32",["0.611638","0.150354","0.403890","0.000000","0.442021"],""],["n_counts_ribo_raw","float32",["1.960888","2.230353","1.925224","0.000000","1.063264"],""],["percent_hb_raw","float32",["0.000000","0.060085","0.000000","0.000000","0.000000"],""],["n_counts_hb_raw","float32",["0.000000","1.068197","0.000000","0.000000","0.000000"],""],["percent_top50_raw","float64",["34.105643","48.396164","30.152488","26.636212","78.445740"],""],["percent_soup","float64",["7.509596","3.018917","4.421303","4.201225","19.723630"],""],["n_counts_spliced","float32",["63.395469","412.902151","147.361928","74.233047","28.336388"],""],["log1p_n_counts_spliced","float32",["4.271861","6.305520","5.880735","5.001040","3.635003"],""],["n_genes_spliced","int64",["61","302","163","67","27"],""],["log1p_n_genes_spliced","float64",["4.355608","6.127685","4.972513","4.159702","3.179678"],""],["percent_mito_spliced","float32",["2.915260","8.072897","1.830200","1.178360","11.704715"],""],["n_counts_mito_spliced","float32",["2.132984","26.039833","3.297576","1.125839","2.898689"],""],["percent_ribo_spliced","float32",["3.021508","0.000000","1.298930","0.000000","4.414941"],""],["n_counts_ribo_spliced","float32",["1.788793","0.000000","2.127605","0.000000","1.097597"],""],["percent_hb_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_counts_hb_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["percent_top50_spliced","float64",["100.000000","25.721014","31.718421","81.084104","88.502695"],""],["n_counts_unspliced","float32",["176.093242","546.007460","242.034950","209.647943","29.029350"],""],["log1p_n_counts_unspliced","float32",["5.934334","5.749269","5.954180","4.593443","3.468608"],""],["n_genes_unspliced","int64",["150","431","215","198","32"],""],["log1p_n_genes_unspliced","float64",["4.482977","7.037374","6.067347","5.884459","3.230677"],""],["percent_mito_unspliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_counts_mito_unspliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["percent_ribo_unspliced","float32",["0.000000","0.362634","0.000000","0.000000","0.000000"],""],["n_counts_ribo_unspliced","float32",["0.000000","1.836308","0.000000","0.000000","0.000000"],""],["percent_hb_unspliced","float32",["0.000000","0.166193","0.000000","0.000000","0.000000"],""],["n_counts_hb_unspliced","float32",["0.000000","0.859907","0.000000","0.000000","0.000000"],""],["percent_top50_unspliced","float64",["35.933367","19.432957","24.957971","33.528420","99.527283"],""],["percent_spliced","float32",["21.024233","42.946181","37.461180","29.842114","41.908677"],""],["qc_cluster","category",["7","1","1","14","8"],"234 categories"],["cell_passed_qc","bool",["True","True","True","True","False"],""],["consensus_fraction","float64",["0.904364","1.000000","1.000000","0.000000","0.000000"],""],["cluster_passed_qc","bool",["True","True","True","False","False"],""],["consensus_passed_qc","bool",["True","True","True","False","False"],""],["keep_multires","bool",["True","True","True","False","False"],""],["pass_default","category",["False","True","False","False","False"],"2 categories"],["sampleID","category",["sample1","sample1","sample1","sample1","sample1"],"8 categories"],["cell_or_nuclei","category",["nuclei","nuclei","nuclei","nuclei","nuclei"],"2 categories"],["cluster_scrublet_score","float64",["0.165167","0.137934","0.211286","0.139048","0.086576"],""],["bh_pval","float64",["0.441979","0.571940","0.566239","0.459600","0.570486"],""],["scrublet_score","float64",["0.127219","0.170838","0.317932","0.191733","0.132640"],""],["scrublet_score_z","float64",["0.475180","0.898975","2.288335","0.803816","0.667421"],""],["scrublet_done","category",["True","True","True","True","True"],"2 categories"],["doublet","bool",["True","True","True","True","True"],""],["stringent_doublet","bool",["False","False","True","False","False"],""]]},"var":{"index":["MIR1302-2HG","FAM138A","OR4F5","AL627309.1","AL627309.3"],"cols":[["gene_ids","object",["ENSG00000243485","ENSG00000237613","ENSG00000186092","ENSG00000238009","ENSG00000239945"],""],["feature_type","category",["Gene Expression","Gene Expression","Gene Expression","Gene Expression","Gene Expression"],"1 categories"],["gene_name","object",["MIR1302-2HG","FAM138A","OR4F5","AL627309.1","AL627309.3"],""],["mito","bool",["False","False","False","False","False"],""],["ribo","bool",["False","False","False","False","False"],""],["hb","bool",["False","False","False","False","False"],""],["n_counts","int64",["4","0","0","72","0"],""],["n_counts_raw","float32",["4.394777","0.000000","0.000000","75.482465","0.000000"],""],["n_counts_spliced","float32",["0.000000","0.000000","0.000000","0.000000","0.000000"],""],["n_counts_unspliced","float32",["1.062316","0.000000","0.000000","0.000000","0.000000"],""],["n_cells","int64",["4","0","0","69","0"],""],["n_cells_raw","int64",["4","0","0","64","0"],""],["n_cells_spliced","int64",["0","0","0","0","0"],""],["n_cells_unspliced","int64",["1","0","0","0","0"],""],["cc","bool",["False","False","False","False","False"],""],["ig","bool",["False","False","False","False","False"],""],["tcr","bool",["False","False","False","False","False"],""],["highly_variable","bool",["False","False","False","False","False"],""],["highly_variable_group","object",["not_highly_variable","not_highly_variable","not_highly_variable","not_highly_variable","not_highly_variable"],""]]}}};

const EX_GATHER = {heads: EX_HEADS.gather, n_obs: 4615, n_vars: 36601, obs: ["cell_probability", "droplet_efficiency"], var: ["gene_ids", "feature_type", "gene_name"], uns: ["cell_or_nuclei"], layers: ["ambiguous", "raw", "spliced", "unspliced"]};
const EX_POSTQC = {heads: EX_HEADS.postqc, extra: EX_CTP, n_obs: 4615, n_vars: 36601, obs: ["cell_probability", "droplet_efficiency", "n_counts", "log1p_n_counts", "n_genes", "log1p_n_genes", "percent_mito", "n_counts_mito", "percent_ribo", "n_counts_ribo", "percent_hb", "n_counts_hb", "percent_top50", "n_counts_raw", "log1p_n_counts_raw", "n_genes_raw", "log1p_n_genes_raw", "percent_mito_raw", "n_counts_mito_raw", "percent_ribo_raw", "n_counts_ribo_raw", "percent_hb_raw", "n_counts_hb_raw", "percent_top50_raw", "percent_soup", "n_counts_spliced", "log1p_n_counts_spliced", "n_genes_spliced", "log1p_n_genes_spliced", "percent_mito_spliced", "n_counts_mito_spliced", "percent_ribo_spliced", "n_counts_ribo_spliced", "percent_hb_spliced", "n_counts_hb_spliced", "percent_top50_spliced", "n_counts_unspliced", "log1p_n_counts_unspliced", "n_genes_unspliced", "log1p_n_genes_unspliced", "percent_mito_unspliced", "n_counts_mito_unspliced", "percent_ribo_unspliced", "n_counts_ribo_unspliced", "percent_hb_unspliced", "n_counts_hb_unspliced", "percent_top50_unspliced", "percent_spliced", "qc_cluster", "cell_passed_qc", "consensus_fraction", "cluster_passed_qc", "consensus_passed_qc", "keep_multires", "pass_default", "sampleID"],
  var: ["gene_ids", "feature_type", "gene_name", "mito", "ribo", "hb", "n_counts", "n_cells", "n_counts_raw", "n_cells_raw", "n_counts_spliced", "n_cells_spliced", "n_counts_unspliced", "n_cells_unspliced"], uns: ["cell_or_nuclei", "cell_passed_qc_colors", "cluster_passed_qc_colors", "consensus_floor", "consensus_passed_qc_colors", "consensus_threshold", "consensus_threshold_degenerate", "pass_default_colors", "qc_cluster_colors", "qc_mode", "scautoqc_ranges"], obsm: ["X_umap_qc"], layers: ["ambiguous", "raw", "spliced", "unspliced"]};
const EX_POOLED = {heads: EX_HEADS.pooled, extra: EX_CTP, n_obs: 38120, n_vars: 36601, obs: ["cell_probability", "droplet_efficiency", "n_counts", "log1p_n_counts", "n_genes", "log1p_n_genes", "percent_mito", "n_counts_mito", "percent_ribo", "n_counts_ribo", "percent_hb", "n_counts_hb", "percent_top50", "n_counts_raw", "log1p_n_counts_raw", "n_genes_raw", "log1p_n_genes_raw", "percent_mito_raw", "n_counts_mito_raw", "percent_ribo_raw", "n_counts_ribo_raw", "percent_hb_raw", "n_counts_hb_raw", "percent_top50_raw", "percent_soup", "n_counts_spliced", "log1p_n_counts_spliced", "n_genes_spliced", "log1p_n_genes_spliced", "percent_mito_spliced", "n_counts_mito_spliced", "percent_ribo_spliced", "n_counts_ribo_spliced", "percent_hb_spliced", "n_counts_hb_spliced", "percent_top50_spliced", "n_counts_unspliced", "log1p_n_counts_unspliced", "n_genes_unspliced", "log1p_n_genes_unspliced", "percent_mito_unspliced", "n_counts_mito_unspliced", "percent_ribo_unspliced", "n_counts_ribo_unspliced", "percent_hb_unspliced", "n_counts_hb_unspliced", "percent_top50_unspliced", "percent_spliced", "qc_cluster", "cell_passed_qc", "consensus_fraction", "cluster_passed_qc", "consensus_passed_qc", "keep_multires", "pass_default", "sampleID", "cell_or_nuclei", "cluster_scrublet_score", "bh_pval", "scrublet_score", "scrublet_score_z", "scrublet_done", "doublet", "stringent_doublet"], var: ["gene_ids", "feature_type", "gene_name", "mito", "ribo", "hb", "n_counts", "n_counts_raw", "n_counts_spliced", "n_counts_unspliced", "n_cells", "n_cells_raw", "n_cells_spliced", "n_cells_unspliced", "cc", "ig", "tcr"]};
const EX_INTEG = {heads: EX_HEADS.integ, extra: EX_CTP, n_obs: 21612, n_vars: 36601, obs: EX_POOLED.obs, var: [...EX_POOLED.var, "highly_variable", "highly_variable_group"],
  uns: ["integration_params", "neighbors", "umap"], obsm: ["X_scvi", "X_umap"], obsp: ["connectivities", "distances"]};
const EX_ABOUT = {   // what a key holds (read from bin/qc.py, bin/finalize_qc.py, bin/integration.py)
  sampleID: "the sample the cell came from", cell_or_nuclei: "from the sample sheet; sets the QC defaults",
  cell_probability: "CellBender: probability that the droplet holds a cell", droplet_efficiency: "CellBender: the droplet's capture efficiency",
  n_counts: "molecules (UMIs) in the cell", n_genes: "genes detected in the cell", percent_mito: "share of counts from mitochondrial genes, %",
  percent_ribo: "share of counts from ribosomal genes, %", percent_hb: "share of counts from haemoglobin genes, %",
  percent_top50: "share of counts in the cell's 50 most expressed genes, %", percent_soup: "share of the raw counts CellBender removed, %",
  percent_spliced: "spliced share of the cell's counts, % (Velocyto)",
  n_counts_raw: "the same metrics on the raw layer: names ending <code>_raw</code>, <code>_spliced</code> or <code>_unspliced</code> are per layer",
  qc_cluster: "the QC cluster the cell falls in (clustering on the QC metrics)",
  cell_passed_qc: "<code>multires</code>: the cell passes every metric's GMM cutoff on its own",
  cluster_passed_qc: "<code>multires</code>: the cell's QC cluster passes",
  consensus_fraction: "<code>multires</code>: share of clusterings (resolutions) in which the cell's cluster passes",
  consensus_passed_qc: "<code>multires</code>: <code>consensus_fraction</code> ≥ the threshold that best matches the per-cell calls (<code>uns['consensus_threshold']</code>)",
  keep_multires: "<code>multires</code>: kept. <code>cluster_passed_qc</code>, or <code>consensus_passed_qc</code> and <code>consensus_fraction</code> ≥ the floor (0.90)",
  pass_default: "for comparison only: ≥ 1000 counts, ≥ 200 genes and &lt; 20 % mitochondrial. Not used to filter",
  scrublet_score: "Scrublet: 0 to 1, how much the cell looks like a simulated doublet", bh_pval: "Scrublet: Benjamini–Hochberg-adjusted p-value of the score",
  doublet: "<code>scrublet_score</code> &gt; 0.3 or <code>bh_pval</code> &lt; 0.65: a possible doublet, flagged, not removed",
  stringent_doublet: "<code>scrublet_score</code> &gt; 0.3 or <code>bh_pval</code> &lt; 0.05",
  gene_ids: "Ensembl gene ID", gene_name: "gene symbol", mito: "a mitochondrial gene", ribo: "a ribosomal gene", hb: "a haemoglobin gene",
  cc: "a cell-cycle gene (left out of scVI training)", ig: "an immunoglobulin gene", tcr: "a T-cell-receptor gene",
  highly_variable: "the gene was used to train scVI", highly_variable_group: "<code>cell_only</code>, <code>nuclei_only</code>, <code>both</code>, <code>global</code> or <code>not_highly_variable</code>",
  "layers:raw": "counts before CellBender", "layers:spliced": "Velocyto spliced counts", "layers:unspliced": "Velocyto unspliced counts", "layers:ambiguous": "Velocyto ambiguous counts",
  "obsm:X_umap_qc": "a UMAP on the QC metrics, for the per-sample plots", "obsm:X_scvi": "the 20-dimensional scVI latent space", "obsm:X_pca": "<code>EMBED</code> only, instead of <code>X_scvi</code>: up to 50 principal components of the HVGs",
  "uns:integration_params": "the settings that made this object: <code>method</code> (<code>scvi</code> or <code>pca</code>), <code>batch_key</code>, the subset, cell and HVG counts", "obsm:X_umap": "UMAP of the scVI neighbour graph",
  "obsp:connectivities": "the scVI neighbour graph", "obsp:distances": "distances in that graph",
  "uns:qc_mode": "the <code>--qc_mode</code> used", "uns:scautoqc_ranges": "the cutoffs the GMM found, per metric",
  "uns:consensus_threshold": "<code>multires</code>: the consensus threshold chosen for this sample", "uns:consensus_floor": "<code>--consensus_floor</code>",
};
const KEEP_VALS = [["20", "the cell's QC cluster passes even with mitochondrial share ≤ 20 %: keep"],
  ["50", "passes at ≤ 50 % but not at 20 %: kept by default"],
  ["80", "passes only at the loosest window, ≤ 80 %: kept by default; filter on ≤ 50 if you want it stricter"],
  ["100", "fails every window: not in <code>scautoqc_pooled_filtered.h5ad</code>"]];
const OUTPUTS = [
  {p: "scautoqc_integrated.h5ad", first: true, by: ["integ"],
   h: "The final object: every gene, the cells that passed QC except stringent doublets (with <code>--from_scautoqc true</code>, the default, they are dropped here, not only flagged), the scVI embedding and a UMAP. With <code>--batch_key none</code>, a PCA (<code>X_pca</code>) instead of scVI. With an <code>--integration_sheet</code>, each row's object is in <code>6_integration/&lt;name&gt;/</code> instead.",
   peek: {adata: EX_INTEG, about: EX_ABOUT, note: EX_NOTE},
   cols: [["X_scvi", "obsm: 20-dimensional scVI latent space"], ["X_umap", "obsm: UMAP of the scVI neighbour graph"],
          ["highly_variable", "var: the gene was used to train scVI"], ["highly_variable_group", "var: <code>cell_only</code>, <code>nuclei_only</code>, <code>both</code>, <code>global</code> or <code>not_highly_variable</code>"],
          ["doublet", "obs: Scrublet's looser flag (values below)"], ["stringent_doublet", "obs: <code>False</code> for every cell: stringent doublets are not in this object"],
          ["…", "every QC column and your metadata, as in <code>scautoqc_pooled.h5ad</code>"]],
   valsOf: "doublet", vals: [["True", "<code>scrublet_score</code> &gt; 0.3 or <code>bh_pval</code> &lt; 0.65: a possible doublet, kept; remove it yourself if you want"],
                             ["False", "not flagged"]]},
  {p: "scautoqc_pooled.h5ad", by: ["fin"],
   h: "Every cell of every sample with all its QC flags, Scrublet scores and metadata. Nothing removed, so you can filter again your own way.",
   peek: {adata: EX_POOLED, about: EX_ABOUT, note: EX_NOTE},
   cols: () => [["good_qc_cluster", "<code>original</code> / <code>combined</code> modes: values below"], ["keep_multires", "<code>multires</code> mode: <code>True</code> = kept"],
          ["percent_soup", SETUP.cb ? "what CellBender removed, %" : "0 for every cell (no CellBender)"],
          ...(isSS() ? [["percent_spliced", "spliced share, %"]] : []),
          ["scrublet_score, bh_pval", "Scrublet, per cell"], ["doublet, stringent_doublet", "flags; not removed"], ["cc, ig, tcr", "var: cell-cycle, immunoglobulin and T-cell-receptor genes"]],
   valsOf: "good_qc_cluster", vals: KEEP_VALS},
  {p: "scautoqc_pooled_filtered.h5ad", by: ["fin"],
   h: "Only the cells that passed (<code>good_qc_cluster</code> ≤ 80 in <code>original</code>, <code>consensus_pass_auto_filter</code> ≤ 80 in <code>combined</code>, <code>keep_multires</code> in <code>multires</code>), from samples that weren't dropped. Integration reads this one.", peek: {adata: {...EX_POOLED, n_obs: 21950}, about: EX_ABOUT, note: EX_NOTE}},
  {p: "sample_passqc_df.csv", by: ["fin"], h: "One row per sample: how many cells passed. A sample with <code>passQC_frac80</code> &lt; 0.1 and <code>passQC_count80</code> &lt; 100 is dropped.",
   peek: {note: "<code>--qc_mode original</code>; samples and counts made up (<code>sample7</code> is dropped)", table: {shape: [8, 8],
     cols: ["sampleID", "passQC_frac80", "passQC_frac50", "passQC_frac20", "passQC_count80", "passQC_count50", "passQC_count20", "total_cell_count"],
     rows: PASS_EX.slice(0, 5).map(([s, n, a, b, c]) => [s, (a / n).toFixed(6), (b / n).toFixed(6), (c / n).toFixed(6), a, b, c, n])}},
   cols: [["passQC_count20/50/80", "cells passing at each mito limit (<code>original</code>, <code>combined</code>)"], ["passQC_frac20/50/80", "the same as fractions"],
          ["passQC_count, passQC_frac", "<code>multires</code>: cells passing the consensus"], ["total_cell_count", "cells before filtering"]]},
  {p: "qc_thresholds.csv", by: ["pool"], h: "Every sample's GMM cutoffs in one long table, one row per sample and metric.",
   peek: {note: "Values made up", table: {shape: [40, 7], cols: ["sample", "metric", "low", "high", "n_pass", "n_total", "pass_rate"],
     rows: [["sample1", "n_counts", "412.330911", "28140.775390", 3712, 4210, "0.881710"], ["sample1", "n_genes", "188.104422", "6950.120117", 3954, 4210, "0.939192"],
            ["sample1", "percent_mito", "0.000000", "14.861210", 3890, 4210, "0.923990"], ["sample1", "percent_spliced", "8.412044", "71.330002", 4102, 4210, "0.974347"],
            ["sample1", "all_metrics", "NaN", "NaN", 3380, 4210, "0.802850"]]}},
   cols: () => [["sample", "the sample"], ["metric", `<code>n_counts</code>, <code>n_genes</code>, <code>percent_mito</code>${byS(", <code>percent_spliced</code>", "")}, and an <code>all_metrics</code> row`],
          ["low, high", "the cutoffs the GMM found"], ["n_pass, n_total, pass_rate", "cells passing that metric"]]},
  {p: "2_qc_objects/<id>_postqc.h5ad", by: ["runqc"], peek: {adata: EX_POSTQC, about: EX_ABOUT, note: EX_NOTE}, h: () => `One object per sample with every QC column; <code>-entry after_qc</code> reads this folder. ${byS("Eight", "Seven")} metrics${byS("", ": no <code>percent_spliced</code> with Cell Ranger")}${SETUP.cb ? "" : "; <code>percent_soup</code> is 0"}.`,
   cols: () => [["n_counts, n_genes", "molecules and genes per cell"], ["percent_mito, _ribo, _hb, _top50", "shares of counts, %"],
          ["percent_soup", SETUP.cb ? "what CellBender removed, %" : "0 (no CellBender)"], ...(isSS() ? [["percent_spliced", "spliced share, %"]] : []),
          ["qc_cluster", "the QC cluster the vote judges"], ["good_qc_cluster", "values as in <code>scautoqc_pooled.h5ad</code>"], ["&lt;model&gt;, _prob, _uncertain", "CellTypist label per model"]]},
  {p: "2_qc_plots_individual/", by: ["runqc"], h: "Per-sample plots: <code>&lt;id&gt;.qc_plot.metric_vfig.png</code>, <code>metric_ufig</code>, <code>good_sfig</code>, <code>default_sfig</code>, <code>auto_sfig</code>, <code>cluster_ufig</code>, and CellTypist and consensus plots when they apply. Look here first when a sample's pass rate is surprising. The six made in every run are drawn below it.",
   peek: {note: "One sample's files; <code>&lt;id&gt;</code> is the sample", ls: [
     ["<id>.qc_plot.metric_vfig.png", "violins of each QC metric, per QC cluster"], ["<id>.qc_plot.metric_ufig.png", "the QC UMAP, coloured by each metric"],
     ["<id>.qc_plot.good_sfig.png", "metric against metric, coloured by the QC call"], ["<id>.qc_plot.default_sfig.png", "the same, coloured by <code>pass_default</code>"],
     ["<id>.qc_plot.auto_sfig.png", "the same, coloured by the automatic filter"], ["<id>.qc_plot.cluster_ufig.png", "the QC UMAP: QC clusters and the calls"],
     ["<id>.qc_plot.ctp_sfig.png", "with CellTypist: metrics coloured by the label's probability"], ["<id>.qc_plot.ctp_ufig.png", "with CellTypist: label, probability and uncertain call on the UMAP"],
     ["<id>.qc_plot.consensus_ufig.png", "<code>multires</code>: cell, cluster and consensus calls on the UMAP"], ["<id>.qc_plot.consensus_venn.png", "<code>multires</code>: cells failing at each level, as a Venn diagram"]]}},
  {p: "2_qc_plots_individual/<id>.qc_plot.metric_vfig.png", by: ["runqc"], h: "One panel per QC metric, one violin per QC cluster. A cluster that sits apart from the rest (few counts, a high mitochondrial share) is the one QC removes.",
   peek: {note: "One simulated sample, 8 QC clusters; scroll for every panel", plot: {wide: QC_VIOLIN_W, viewBox: `0 0 ${QC_VIOLIN_W} 190`, alt: "Eight violin plots, one per QC metric, each with a violin per QC cluster", svg: plotViolins,
     spots: [{t: "a panel", x: VX(0) - 46, y: 16, w: VW_ + 52, h: 166, p: "One per QC metric, in the order of <code>DEFAULT_QC_METRICS</code>: counts and genes (log1p), then the shares of mitochondrial, ribosomal and haemoglobin counts, the top 50 genes, the soup and spliced reads."},
             {t: "x axis", x: VX(0), y: 152, w: VW_, h: 30, p: "<code>qc_cluster</code>: the clusters the QC metrics fall into. Each cluster is judged as a whole."},
             {t: "a low cluster", x: VX(0) + 10 + 4 * (VW_ - 20) / 7 - 10, y: 30, w: 20, h: 120, p: "Cluster 4 has far fewer counts than the rest: likely empty droplets or debris. Its cells fail."},
             {t: "mito panel", x: VX(2) - 46, y: 16, w: VW_ + 52, h: 166, p: "Clusters 3 and 5 sit high on <code>percent_mito</code>. Cluster 3 still passes at the 80 % window; cluster 5 fails at every window."}]}}},
  {p: "2_qc_plots_individual/<id>.qc_plot.metric_ufig.png", by: ["runqc"], h: "The QC UMAP (<code>X_umap_qc</code>) coloured by each metric, then by the QC call and the QC cluster.",
   peek: {note: "One simulated sample", plot: {viewBox: `0 0 ${20 + 5 * (UW + UGX)} ${26 + 2 * (UW + UGY) + 4}`, alt: "Ten small UMAP panels coloured by QC metrics, the QC call and the cluster", svg: plotMetricU,
     spots: [{t: "a metric", x: 14, y: 10, w: UW + 12, h: UW + 32, p: "Each cell coloured by one metric. The colour scale of <code>percent_mito</code>, <code>percent_hb</code> and <code>percent_soup</code> stops at 80 %."},
             {t: "good_qc_cluster", x: 20 + 3 * (UW + UGX) - 6, y: 26 + UW + UGY - 16, w: UW + 12, h: UW + 32, p: "The QC call: 20, 50 and 80 pass at that mitochondrial window, 100 fails every one."},
             {t: "qc_cluster", x: 20 + 4 * (UW + UGX) - 6, y: 26 + UW + UGY - 16, w: UW + 12, h: UW + 32, p: "The QC clusters. Compare with the metric panels to see why a cluster failed."}]}}},
  {p: "2_qc_plots_individual/<id>.qc_plot.good_sfig.png", by: ["runqc"], h: "Nine metric pairs, each cell coloured by the QC call. The cells QC removes should sit where a pair looks wrong.",
   peek: {note: "<code>--qc_mode original</code>; one simulated sample; scroll for every panel", plot: {wide: QC_STRIP_W, viewBox: `0 0 ${QC_STRIP_W} 180`, alt: "Nine scatter plots of QC metric pairs, cells coloured by good_qc_cluster", svg: plotGoodS,
     spots: [{t: "first panel", x: SX(0) - 40, y: 26, w: SW + 46, h: 150, p: "Genes against counts, both on log scales: the cells on the diagonal are healthy; low-count cells at the bottom left fail."},
             {t: "colour", x: SX(QC_PAIRS.length) - 44, y: 36, w: 82, h: 100, p: "<code>good_qc_cluster</code>: 20, 50 or 80, the tightest mitochondrial window the cell's cluster passes; 100, fails every one. In <code>multires</code> the colour is <code>consensus_passed_qc</code>, True or False."},
             {t: "mito panel", x: SX(1) - 40, y: 26, w: SW + 46, h: 150, p: "Counts against the mitochondrial share: the high-mito clusters stand out at the top."},
             {t: "last two", x: SX(7) - 40, y: 26, w: 2 * SW + SGAP + 46, h: 150, p: "Two pairs not against counts: log mitochondrial share against ribosomal share, and log soup against spliced share."}]}}},
  {p: "2_qc_plots_individual/<id>.qc_plot.default_sfig.png", by: ["runqc"], h: "The same nine pairs, coloured by <code>pass_default</code>: fixed cutoffs (≥ 1000 counts, ≥ 200 genes, &lt; 20 % mitochondrial) to compare with the automatic call. Not used to filter.",
   peek: {note: "One simulated sample; scroll for every panel", plot: {wide: QC_STRIP_W, viewBox: `0 0 ${QC_STRIP_W} 180`, alt: "Nine scatter plots coloured by pass_default", svg: plotDefaultS,
     spots: [{t: "colour", x: SX(QC_PAIRS.length) - 44, y: 36, w: 82, h: 50, p: "<code>pass_default</code>, True or False. Where it disagrees with <code>good_sfig</code>, the automatic cutoffs differ from the textbook ones."},
             {t: "first panel", x: SX(0) - 40, y: 26, w: SW + 46, h: 150, p: "The fixed 1000-count cutoff cuts straight down the panel, unlike the automatic one."}]}}},
  {p: "2_qc_plots_individual/<id>.qc_plot.auto_sfig.png", by: ["runqc"], h: "The same nine pairs, coloured by <code>pass_auto_filter</code>. In <code>original</code> mode it is copied from the cluster call, so this plot matches <code>good_sfig</code>.",
   peek: {note: "<code>--qc_mode original</code>; one simulated sample; scroll for every panel", plot: {wide: QC_STRIP_W, viewBox: `0 0 ${QC_STRIP_W} 180`, alt: "Nine scatter plots coloured by pass_auto_filter", svg: plotAutoS,
     spots: [{t: "colour", x: SX(QC_PAIRS.length) - 44, y: 36, w: 82, h: 100, p: "<code>pass_auto_filter</code>: 20, 50, 80 or 100, set from <code>good_qc_cluster_mito20/50/80</code> in <code>bin/qc.py</code>, so the same values as <code>good_qc_cluster</code>."}]}}},
  {p: "2_qc_plots_individual/<id>.qc_plot.cluster_ufig.png", by: ["runqc"], h: "The QC UMAP four times: the QC call, the automatic filter, the fixed cutoffs and the QC clusters. In <code>multires</code>: <code>pass_default</code>, <code>qc_cluster</code> and <code>consensus_passed_qc</code>.",
   peek: {note: "<code>--qc_mode original</code>; one simulated sample", plot: {viewBox: `0 0 ${20 + 4 * (UW + UGX)} ${26 + UW + 20}`, alt: "Four UMAP panels: good_qc_cluster, pass_auto_filter, pass_default, qc_cluster", svg: plotClusterU,
     spots: [{t: "QC call", x: 14, y: 10, w: UW + 12, h: UW + 32, p: "<code>good_qc_cluster</code>: whole clusters pass or fail together, so the colours follow the clusters."},
             {t: "fixed cutoffs", x: 20 + 2 * (UW + UGX) - 6, y: 10, w: UW + 12, h: UW + 32, p: "<code>pass_default</code> judges cells one by one, so it can split a cluster."},
             {t: "clusters", x: 20 + 3 * (UW + UGX) - 6, y: 10, w: UW + 12, h: UW + 32, p: "<code>qc_cluster</code>, the groups the QC call judges."}]}}},
  {p: "3_doublet_scores/<id>_scrublet.csv", by: ["dbl"], h: "Scrublet's result per barcode; <code>-entry after_qc</code> reads this folder. The first column is the barcode, named after the sample.",
   peek: {code: 'pd.read_csv("sample1_scrublet.csv")', note: "Values made up", table: {shape: [4210, 6], cols: ["sample1", "cluster_scrublet_score", "bh_pval", "scrublet_score", "scrublet_score_z", "scrublet_done"],
     rows: [["AAACCCAAGTTGCCTA", "0.081203", "0.912344", "0.064516", "-0.402113", "True"], ["AAACCCACAGGTCAAG", "0.081203", "0.912344", "0.112676", "0.288730", "True"],
            ["AAACGAAGTCCTCATC", "0.244444", "0.021876", "0.351351", "3.120994", "True"], ["AAACGCTCATGGAGAC", "0.032967", "1.000000", "0.018868", "-0.981562", "True"]]}},
   cols: [["scrublet_score", "0 to 1: how much the cell looks like a simulated doublet"], ["bh_pval", "Benjamini–Hochberg-adjusted p-value of the score"]]},
  {p: "1_gathered_objects/<id>.gene_velo_cellbender.filtered.h5ad", by: ["gather"],
   h: () => `One object per sample, before QC. The name is the same whatever the inputs; with your setup it holds:`,
   cols: () => [["X", SETUP.cb ? "CellBender counts" : `${AL()} filtered counts`], ["raw", SETUP.cb ? `${AL()} counts before CellBender` : "the same counts as X"],
          ...(isSS() ? [["spliced, unspliced, ambiguous", "Velocyto counts"]] : [])],
   peek: {adata: EX_GATHER, about: EX_ABOUT, note: "Example run: STARsolo + CellBender; counts made up"}},
  {p: "5_6_qc_plots_overall/", by: ["fin", "integ"], h: "Two plots of the samples' pass rates, and scVI's training curve.",
   peek: {ls: [["scatterplot_sample_passqc.png", "cells passing against cells in, per sample"], ["barplots_sample_passqc.png", "how many samples pass how many cells"],
               ["elbo_training.png", "scVI's training loss, when integration runs"]]}},
  {p: "5_6_qc_plots_overall/scatterplot_sample_passqc.png", by: ["fin"], h: "One dot per sample: how many cells it had and how many passed QC. Read it to spot a sample that lost most of its cells.",
   peek: {note: "<code>--qc_mode original</code>; samples made up", plot: {viewBox: "0 0 560 330", alt: "Scatter plot of cells passing QC against cells per sample, log scales, with a dashed line where every cell passes", svg: plotPassScatter,
     spots: [{t: "x axis", x: 66, y: 272, w: 318, h: 52, p: "<code>total_cell_count</code>: the sample's cells before QC, on a log scale."},
             {t: "y axis", x: 4, y: 26, w: 64, h: 250, p: "<code>passQC_count80</code>: cells that pass at the loosest mitochondrial window (≤ 80 %). In <code>multires</code> mode, <code>passQC_count</code>."},
             {t: "dashed line", x: 250, y: 30, w: 130, h: 90, p: "Where every cell passes. The further a dot sits below it, the larger the share QC removed."},
             {t: "dot size", x: 290, y: 52, w: 60, h: 50, p: "<code>passQC_frac80</code>: the share that passes. Small dots lost most of their cells."},
             {t: "a dropped sample", x: 180, y: 160, w: 60, h: 50, p: "<code>sample7</code>: 60 of 3,480 cells pass, under 10 % and under 100 cells, so it is left out of <code>scautoqc_pooled_filtered.h5ad</code>."},
             {t: "legend", x: 396, y: 46, w: 150, h: 182, p: "One colour per sample. In the PNG the legend sits outside the axes and can be cut off at the right edge."}]}}},
  {p: "5_6_qc_plots_overall/barplots_sample_passqc.png", by: ["fin"], h: "Histograms of how many cells pass per sample, one panel per mitochondrial window (one panel in <code>multires</code>).",
   peek: {note: "<code>--qc_mode original</code>; samples made up", plot: {viewBox: "0 0 560 330", alt: "Three stacked histograms of log10(1 + cells passing), one per mitochondrial window", svg: plotPassHist,
     spots: [{t: "panels", x: 180, y: 2, w: 200, h: 22, p: "One per mitochondrial window: ≤ 80, ≤ 50 and ≤ 20 %. The panels share both axes."},
             {t: "x axis", x: 66, y: 316, w: 458, h: 14, p: "Not labelled in the PNG: log<sub>10</sub>(1 + cells passing). 2 is about 100 cells, 3 about 1,000, 4 about 10,000."},
             {t: "y axis", x: 30, y: 20, w: 40, h: 80, p: "Not labelled either: how many samples fall in each of the 100 bins."},
             {t: "low bar", x: 236, y: 30, w: 40, h: 260, p: "A sample far left of the rest passed few cells: <code>sample7</code> here, about 60 cells at ≤ 80 %."}]}}},
  {p: "5_6_qc_plots_overall/elbo_training.png", by: ["integ"], h: "scVI's training loss per epoch (100 epochs). A curve that is still falling at the end means training stopped early.",
   peek: {note: "Curve made up", plot: {viewBox: "0 0 560 300", alt: "A training loss curve falling steeply, then flattening", svg: plotElbo,
     spots: [{t: "x axis", x: 66, y: 272, w: 458, h: 26, p: "Not labelled in the PNG: the training epoch, 0 to 100 (<code>max_epochs=100</code>)."},
             {t: "y axis", x: 20, y: 24, w: 50, h: 248, p: "Not labelled: <code>elbo_train</code>, scVI's training loss. Lower is better; the scale depends on the data."},
             {t: "flat tail", x: 330, y: 220, w: 190, h: 50, p: "The loss has stopped falling: the model has converged."}]}}},
  {p: "6_models/", by: ["integ"], h: "The trained scVI model and the latent embedding, as pickles (written with <code>joblib</code>).",
   peek: {ls: [["scvi_model.pkl", "the trained scVI model: <code>joblib.load</code>"], ["Xscvi_embed.pkl", "<code>X_scvi</code> as an array, cells × 20"]]}},
  {p: "6_integration/<name>/", by: ["integ"], h: "With an <code>--integration_sheet</code>, one folder per row, named after it; also one per file when <code>only_integrate</code> reads a CSV of objects. Each holds that object's own files, the name added to each.",
   peek: {ls: [["scautoqc_integrated_<name>.h5ad", "the row's cells, with <code>X_scvi</code> (or <code>X_pca</code>), UMAP and <code>uns['integration_params']</code>"],
               ["elbo_training_<name>.png", "scVI rows only: the training loss"],
               ["scvi_model_<name>.pkl, Xscvi_embed_<name>.pkl", "scVI rows only: the model and the embedding"]]}},
  {p: "scautoqc_pooled_basic.h5ad", by: ["finb"], h: "<code>subset</code> mode only: every cell inside your limits, with Scrublet scores and metadata. Nothing removed after the limits."},
  {p: "2_qc_objects/<id>_<id>_subsetted.h5ad", by: ["subset"], h: "<code>subset</code> mode only: one sample's cells inside your limits (the sample ID appears twice in the name)."},
  {p: "scautoqc-reports-<tag>/", by: [], h: "Nextflow's run records, next to the results folder: <code>timeline_&lt;time&gt;.html</code>, <code>report_&lt;time&gt;.html</code>, <code>trace-&lt;time&gt;.txt</code>."},
];

/* ───────────── The index ─────────────
   k: flag | column | file | process · lit: the literal · m: one-line meaning · more: detail
   def: default · vals: allowed values · grp: cheat-sheet group · slot: where a column lives
   sets: nodes that make it (or read the flag) · uses: nodes that read it later · src: where it was read
   qm: QC modes a column exists in · res: resource rule · warn: a gotcha found in the code */
const INDEX = [];
{
const add = (k, list) => list.forEach(e => INDEX.push({k, sets: [], uses: [], ...e}));

add("flag", [
  {lit: "-entry", grp: "Nextflow", m: "Picks the run mode. `main.nf` has no default workflow, so it is required.",
   warn: "Needs Nextflow 24.04 to 25.10 (`manifest.nextflowVersion`): 26.04's strict parser rejects `-entry`.",
   def: "none (required)", vals: RUN.map(m => m.id).join(" · "), src: "main.nf workflows"},
  {lit: "-profile", grp: "Nextflow", m: "How containers run; `standard` loads the Sanger config only on Sanger systems.",
   def: "standard", vals: "standard · docker · singularity · apptainer · sanger", src: "nextflow.config profiles"},
  {lit: "-resume", grp: "Nextflow", m: "Reuse finished tasks cached in `nf-work/` instead of rerunning them.",
   warn: "Process names became uppercase in 26-343, and the name is part of a task's hash: resuming a run made before it reruns every step.",
   def: "off", src: "Nextflow; workDir in nextflow.config"},
  {lit: "--SAMPLEFILE", grp: "Inputs", m: "Sample sheet: a CSV whose header has `sampleID`, or a plain list of sample IDs.",
   more: "A header containing `sampleID` switches to the CSV format with paths in columns; otherwise each line is a sample ID resolved against `--ss_prefix` / `--cr_prefix` (legacy). `subset` modes always read a plain ID list.",
   def: "\"\" (required)", sets: ["sheet"], src: "main.nf createInputChannels()"},
  {lit: "--ss_prefix", grp: "Inputs", m: "Legacy list: folder holding one STARsolo output folder per sample ID.",
   def: "\"\"", sets: ["sheet"], uses: ["gather"], src: "main.nf createInputChannels()"},
  {lit: "--cr_prefix", grp: "Inputs", m: "Folder holding one Cell Ranger output per sample ID (legacy list, and subset mode).",
   more: "A sample is `<cr_prefix>/<id>`, or, inside a pooled `multi` run such as 10x Flex, `<cr_prefix>/<run>/outs/per_sample_outs/<id>`. No match, or more than one, stops the run.",
   def: "\"\"", sets: ["sheet", "subset"], uses: ["gather"], src: "main.nf, bin/subset.py"},
  {lit: "--cb_prefix", grp: "Inputs", m: "Legacy list: CellBender folder, read as `<cb_prefix>/<id>/<cellbender_input>`.",
   def: "\"\"", sets: ["sheet"], uses: ["gather"], src: "main.nf createInputChannels()"},
  {lit: "--cellbender_input", grp: "Inputs", m: "File name of the CellBender output inside each sample's CellBender folder.",
   def: "cellbender.h5", sets: ["sheet"], uses: ["gather"], src: "nextflow.config"},
  {lit: "--ss_out", grp: "Inputs", m: "Which STARsolo matrix to read: `GeneFull` or `Gene` (no intronic reads).",
   def: "GeneFull", vals: "Gene · GeneFull", sets: ["gather"], src: "nextflow.config, main.nf"},
  {lit: "--cell_or_nuclei", grp: "Inputs", m: "Legacy list: one sample type for all samples (the CSV format has a column).",
   def: "cell", vals: "cell · nuclei", sets: ["gather"], uses: ["runqc"], src: "nextflow.config, main.nf"},
  {lit: "--postqc_path", grp: "Inputs", m: "`after_qc`: folder of post-QC `.h5ad` files, e.g. a `2_qc_objects/` folder.",
   def: "not declared", sets: ["pool"], src: "main.nf workflow after_qc",
   warn: "Not declared in `nextflow.config`; only `after_qc` reads it."},
  {lit: "--scrublet_path", grp: "Inputs", m: "`after_qc`: folder of Scrublet CSVs, e.g. a `3_doublet_scores/` folder.",
   def: "not declared", sets: ["fin"], src: "main.nf workflow after_qc",
   warn: "Not declared in `nextflow.config`; only `after_qc` reads it."},
  {lit: "--path_for_scvi", grp: "Inputs", m: "`only_integrate`: one `.h5ad`, or a CSV listing several (one task each, named after its file).",
   def: "\"\"", sets: ["integ"], src: "main.nf workflow only_integrate"},
  {lit: "--limits_csv", grp: "Inputs", m: "`subset`: CSV of `metric,low,high`; cells outside any limit are dropped.",
   def: "example_cutoffs_subset.csv", sets: ["limits"], uses: ["subset"], src: "nextflow.config, bin/subset.py"},
  {lit: "--metadata", grp: "QC", m: "Per-sample metadata CSV, joined to every cell on `sampleID`.",
   def: "\"\"", sets: ["meta"], uses: ["fin", "finb"], src: "main.nf, bin/finalize_qc.py"},
  {lit: "--gather_mode", grp: "QC", m: "Which barcodes are cells when CellBender is given; without CellBender it has no effect.",
   more: "`cellbender`: CellBender's barcodes. `intersection`: CellBender ∩ the STARsolo (or Cell Ranger) filtered barcodes. `auto`: `cellbender` for cell samples, `intersection` for nuclei. Without CellBender, cells are the aligner's filtered barcodes. `starsolo`, the old name of `intersection`, still works and logs a warning.",
   def: "cellbender", vals: "auto · cellbender · intersection", sets: ["gather"], src: "nextflow.config, bin/gather_matrices.py"},
  {lit: "--keep_genes", grp: "QC", m: "Which genes Gather keeps: `all`, `filtered` (the filtered matrix's genes) or a gene list file.",
   more: "`filtered` is for 10x Flex: the raw matrix, and so CellBender's output, lists the whole transcriptome, the filtered matrix only the probe-set genes. A list file holds gene IDs or symbols in its first column. The count is kept in `uns['keep_genes']`.",
   def: "all", vals: "all · filtered · <file>", sets: ["gather"], src: "nextflow.config, bin/gather_matrices.py"},
  {lit: "--qc_mode", grp: "QC", m: "How cell calls become keep/remove; Finalize filters on the matching column.",
   more: "`original`: mito loop 20/50/80 with a cluster vote. `multires`: one GMM pass plus consensus over clustering resolutions. `combined`: both. `FINALIZE_QC` keeps `good_qc_cluster ≤ 80`, `keep_multires`, or `consensus_pass_auto_filter ≤ 80` respectively.",
   def: "original", vals: "original · multires · combined", sets: ["runqc", "fin"], src: "nextflow.config, bin/qc.py, bin/finalize_qc.py"},
  {lit: "--gmm_cutoff", grp: "QC", m: "Where each GMM cutoff sits: closest (`inner`) or furthest (`outer`) point.",
   def: "inner", vals: "inner · outer", sets: ["runqc"], src: "nextflow.config, bin/qc.py"},
  {lit: "--consensus_floor", grp: "QC", m: "`multires` / `combined`: minimum consensus fraction for a consensus rescue.",
   def: "0.90", vals: "0 to 1", sets: ["runqc"], src: "nextflow.config, bin/qc.py"},
  {lit: "--min_frac", grp: "QC", m: "Share of a QC cluster's cells that must pass for the cluster to be kept.",
   def: "0.5", sets: ["runqc"], src: "nextflow.config, bin/qc.py",
   warn: "Declared in `nextflow.config` but `main.nf` never passes it to `qc.py`, so `qc.py`'s own default 0.5 always applies."},
  {lit: "--celltypist_model", grp: "QC", m: "CellTypist labels: `gut` (five preset models) or `name:model.pkl` pairs.",
   more: "Empty skips CellTypist. `gut` runs cecilia22_predH, cecilia22_predL, elmentaite21_pred, suo22_pred and megagut_pred.",
   def: "\"\"", vals: "gut · name:model.pkl,…", sets: ["runqc"], src: "nextflow.config, bin/qc.py"},
  {lit: "--metrics_csv", grp: "QC", m: "Your own GMM settings per metric instead of the built-in cell/nuclei ones.",
   more: "Rows like `example_cutoffs_qc.csv`: metric, min, max, scale, side, min_pass_rate. The mito upper bound is still replaced by 20/50/80 in the loop.",
   warn: "With Cell Ranger (no Velocyto layers), `RUN_QC` deletes the `percent_spliced` row, so the file must have one or the run stops with a KeyError.",
   def: "\"\"", sets: ["metrics"], uses: ["runqc"], src: "nextflow.config, bin/qc.py"},
  {lit: "--batch_key", grp: "Integration", m: "obs column scVI corrects for, e.g. `sampleID`; `none` runs `EMBED` (PCA, UMAP) instead of scVI.",
   warn: "Without it, or an `--integration_sheet`, any mode that integrates stops at the start.",
   def: "\"\"", sets: ["integ"], src: "main.nf integrationRows(), bin/integration.py"},
  {lit: "--integration_sheet", grp: "Integration", m: "CSV of objects to make from the pooled object: `name,batch_key,subset_key,subset_values`.",
   more: "Optional `hvg_batch_key` and `obj` columns. Each row writes to `6_integration/<name>/`; rows without a batch key run `EMBED`. Read by `all`, `after_qc` and `only_integrate`.",
   def: "\"\"", sets: ["isheet"], uses: ["integ"], src: "nextflow.config, main.nf integrationRows()"},
  {lit: "--hvg_strategy", grp: "Integration", m: "`cell_nuclei_union`: HVGs per cell/nuclei group, then their union; `global`: one set.",
   def: "cell_nuclei_union", vals: "cell_nuclei_union · global", sets: ["integ"], src: "nextflow.config, bin/integration.py"},
  {lit: "--n_top_genes", grp: "Integration", m: "HVGs to select; per group with `cell_nuclei_union`, so the union can be larger.",
   def: "5000", sets: ["integ"], src: "nextflow.config, bin/integration.py"},
  {lit: "--hvg_batch_key", grp: "Integration", m: "Optional obs column passed to scanpy `highly_variable_genes` as `batch_key`.",
   def: "\"\"", sets: ["integ"], src: "nextflow.config, bin/integration.py"},
  {lit: "--hvg_span", grp: "Integration", m: "LOESS span for HVG selection; `auto` = 1.0 with `--hvg_batch_key`, else 0.3.",
   def: "auto", vals: "auto · number in (0, 1]", sets: ["integ"], src: "nextflow.config, bin/integration.py"},
  {lit: "--from_scautoqc", grp: "Integration", m: "`true` drops stringent doublets and cell-cycle genes before scVI training.",
   more: "Set `false` for objects that lack the `stringent_doublet` obs and `cc` var columns.",
   def: "true", vals: "true · false", sets: ["integ"], src: "nextflow.config, bin/integration.py"},
  {lit: "--project_tag", grp: "Run & cluster", m: "Suffix of the output folders: `scautoqc-results-<tag>/`, `scautoqc-reports-<tag>/`.",
   def: "\"\"", src: "main.nf publishDir, nextflow.config"},
  {lit: "--container", grp: "Run & cluster", m: "Image for the docker / singularity / apptainer profiles.",
   def: CONFIG.container, src: "nextflow.config"},
  {lit: "--sanger_container", grp: "Run & cluster", m: "Singularity image used by the Sanger profile.",
   def: "/nfs/cellgeni/singularity/images/scautoqc-v0.9.0.sif", src: "nextflow.config"},
  {lit: "--sanger_gpu_hpc", grp: "Run & cluster", m: "Sanger GPU host for Integrate: `farm22` (queue `gpu`) or `cub22` (`cub22-inference`).",
   def: "farm22", vals: "farm22 · cub22", sets: ["integ"], src: "nextflow.config applySangerProfile()"},
  {lit: "--sanger_gpu_project", grp: "Run & cluster", m: "Project cost code starting with `s`; required with `--sanger_gpu_hpc cub22`.",
   def: "\"\"", sets: ["integ"], src: "nextflow.config applySangerProfile()"},
]);

add("column", [
  // sample sheet
  {lit: "sampleID", slot: "sample sheet", m: "Required header; one row per sample. Also the key metadata joins on.", sets: ["sheet"], src: "main.nf createInputChannels()"},
  {lit: "path_to_starsolo", slot: "sample sheet", m: "STARsolo folder: reads `output/<ss_out>/filtered/` and `output/Velocyto/raw/`.", sets: ["sheet"], uses: ["gather"], src: "main.nf createInputChannels()"},
  {lit: "path_to_cellranger", slot: "sample sheet", m: "Cell Ranger folder instead: reads `filtered_feature_bc_matrix.h5`; no Velocyto.", sets: ["sheet"], uses: ["gather"], src: "main.nf createInputChannels()"},
  {lit: "path_to_cellbender", slot: "sample sheet", m: "CellBender folder (recommended): reads `<cellbender_input>` inside it.", sets: ["sheet"], uses: ["gather"], src: "main.nf createInputChannels()"},
  {lit: "cell_or_nuclei", slot: "sample sheet", m: "`cell` or `nuclei`: picks QC defaults. Missing means `cell`.", sets: ["sheet"], uses: ["gather", "runqc"], src: "main.nf createInputChannels()"},
  // integration sheet
  {lit: "name", slot: "integration sheet", m: "Required: the object's name, for `6_integration/<name>/` and its files; unique.", sets: ["isheet"], uses: ["integ"], src: "main.nf integrationRows()"},
  {lit: "batch_key", slot: "integration sheet", m: "This row's scVI batch key; empty or `none` runs `EMBED` (PCA, UMAP) instead.", sets: ["isheet"], uses: ["integ"], src: "main.nf integrationRows()"},
  {lit: "subset_key, subset_values", slot: "integration sheet", m: "Keep only cells whose `subset_key` column is one of the `;`-separated values.", also: "subset_key subset_values", sets: ["isheet"], uses: ["integ"], src: "main.nf integrationRows(), bin/integration.py"},
  {lit: "hvg_batch_key, obj", slot: "integration sheet", m: "Optional: this row's `--hvg_batch_key`, and in `only_integrate` the object it reads.", also: "hvg_batch_key obj", sets: ["isheet"], uses: ["integ"], src: "main.nf integrationRows()"},
  // obs: metrics
  {lit: "sampleID", slot: "obs", m: "Sample of each cell; barcodes become `<barcode>-<sampleID>` when pooled.", sets: ["runqc", "subset"], uses: ["pool", "fin", "finb"], src: "bin/qc.py, bin/subset.py, bin/pool_all.py"},
  {lit: "cell_or_nuclei", slot: "obs", m: "Each cell's sample type, copied from the per-sample object when pooling.", sets: ["pool"], uses: ["integ"], src: "bin/pool_all.py"},
  {lit: "n_counts", slot: "obs", m: "Molecules (UMIs) per cell.", also: "n_genes", sets: ["runqc", "subset"], src: "bin/qc.py via sctk calculate_qc"},
  {lit: "n_genes", slot: "obs", m: "Genes detected per cell.", sets: ["runqc", "subset"], src: "bin/qc.py via sctk calculate_qc"},
  {lit: "log1p_n_counts", slot: "obs", m: "log(1 + `n_counts`): a QC-embedding metric and an scVI covariate.", also: "log1p_n_genes", sets: ["runqc"], uses: ["integ"], src: "bin/qc.py, bin/integration.py"},
  {lit: "percent_mito", slot: "obs", m: "% of counts from mitochondrial genes; also an scVI covariate.", sets: ["runqc", "subset"], uses: ["integ"], src: "bin/qc.py via sctk, bin/integration.py"},
  {lit: "percent_ribo", slot: "obs", m: "% of counts from ribosomal genes.", sets: ["runqc", "subset"], src: "bin/qc.py via sctk calculate_qc"},
  {lit: "percent_hb", slot: "obs", m: "% of counts from haemoglobin genes.", sets: ["runqc", "subset"], src: "bin/qc.py via sctk calculate_qc"},
  {lit: "percent_top50", slot: "obs", m: "% of counts in the cell's 50 most-expressed genes.", sets: ["runqc", "subset"], src: "bin/qc.py via sctk calculate_qc"},
  {lit: "n_counts_raw", slot: "obs", m: "`n_counts` on the `raw` layer, before CellBender (the same as `n_counts` without CellBender).", sets: ["runqc"], src: "bin/qc.py calculate_qc()"},
  {lit: "percent_soup", slot: "obs", m: "(1 − `n_counts` ÷ `n_counts_raw`) × 100: what CellBender removed; 0 for every cell without CellBender.", sets: ["runqc"], src: "bin/qc.py calculate_qc()"},
  {lit: "percent_spliced", slot: "obs", m: "spliced ÷ (spliced + unspliced) × 100; only with Velocyto layers, so never with Cell Ranger.", sets: ["runqc"], src: "bin/qc.py calculate_qc()"},
  {lit: "qc_cluster", slot: "obs", m: "QC clusters built on the QC metrics: the unit the cluster vote judges.", sets: ["runqc"], src: "bin/qc.py via sctk generate_qc_clusters"},
  {lit: "pass_default", slot: "obs", m: "Fixed reference filter for plots: `n_counts` ≥ 1000, `n_genes` ≥ 200, mito < 20.", sets: ["runqc"], src: "bin/qc.py generate_qc_plots()"},
  // obs: QC decisions
  {lit: "good_qc_cell_mito20/50/80", slot: "obs", qm: "original, combined", m: "Cell passes every GMM cutoff with mito ≤ 20, 50 or 80 %.", also: "good_qc_cell_mito20 good_qc_cell_mito50 good_qc_cell_mito80", sets: ["runqc"], src: "bin/qc.py"},
  {lit: "good_qc_cluster_mito20/50/80", slot: "obs", qm: "original, combined", m: "The cell's QC cluster passes at that mito limit (≥ 50 % of cells pass).", also: "good_qc_cluster_mito20 good_qc_cluster_mito50 good_qc_cluster_mito80", sets: ["runqc"], uses: ["fin"], src: "bin/qc.py, bin/finalize_qc.py"},
  {lit: "pass_auto_filter_mito20/50/80", slot: "obs", qm: "original, combined", m: "Copy of `good_qc_cluster_mitoX`.", also: "pass_auto_filter_mito20 pass_auto_filter_mito50 pass_auto_filter_mito80", sets: ["runqc"], src: "bin/qc.py"},
  {lit: "good_qc_cluster", slot: "obs", qm: "original, combined", m: "Strictest mito limit (20/50/80) the cluster passes; 100 = none. Kept if ≤ 80.", sets: ["runqc"], uses: ["fin"], src: "bin/qc.py, bin/finalize_qc.py"},
  {lit: "pass_auto_filter", slot: "obs", qm: "original, combined", m: "Same 20/50/80/100 summary, built from `pass_auto_filter_mitoX`.", sets: ["runqc"], src: "bin/qc.py"},
  {lit: "cell_passed_qc", slot: "obs", qm: "multires", m: "Cell passes every GMM cutoff (one pass, no mito loop).", sets: ["runqc"], src: "bin/qc.py via sctk cellwise_qc"},
  {lit: "cluster_passed_qc", slot: "obs", qm: "multires", m: "The cell's cluster passes at the resolution that best matches cell calls.", sets: ["runqc"], src: "bin/qc.py via sctk multi_resolution_cluster_qc"},
  {lit: "consensus_fraction", slot: "obs", qm: "multires", m: "Share of clustering resolutions in which the cell's cluster passes.", sets: ["runqc"], src: "bin/qc.py via sctk multi_resolution_cluster_qc"},
  {lit: "consensus_passed_qc", slot: "obs", qm: "multires", m: "`consensus_fraction` ≥ the threshold that best matches the cell-level fails.", sets: ["runqc"], uses: ["fin"], src: "bin/qc.py run_qc_multi_res()"},
  {lit: "keep_multires", slot: "obs", qm: "multires", m: "`cluster_passed_qc`, or consensus pass with fraction ≥ `--consensus_floor`. Kept.", sets: ["runqc"], uses: ["fin"], src: "bin/qc.py, bin/finalize_qc.py"},
  {lit: "consensus_fraction_mito20/50/80", slot: "obs", qm: "combined", m: "`consensus_fraction` at each mito limit.", also: "consensus_fraction_mito20 consensus_fraction_mito50 consensus_fraction_mito80", sets: ["runqc"], src: "bin/qc.py run_qc_combined()"},
  {lit: "consensus_passed_qc_mito20/50/80", slot: "obs", qm: "combined", m: "Consensus pass at that limit, ≥ `--consensus_floor`; stricter passes carry up.", also: "consensus_passed_qc_mito20 consensus_passed_qc_mito50 consensus_passed_qc_mito80", sets: ["runqc"], uses: ["fin"], src: "bin/qc.py run_qc_combined()"},
  {lit: "consensus_pass_auto_filter", slot: "obs", qm: "combined", m: "Strictest mito limit with a consensus pass; 100 = none. Kept if ≤ 80.", sets: ["runqc"], uses: ["fin"], src: "bin/qc.py, bin/finalize_qc.py"},
  {lit: "<model>, <model>_prob, <model>_uncertain", slot: "obs", m: "CellTypist label, its top probability, and the label with < 0.3 set to Uncertain.",
   more: "One trio per model. With `--celltypist_model gut` the models are cecilia22_predH, cecilia22_predL, elmentaite21_pred, suo22_pred and megagut_pred; a model without a name prefix is called ctp_pred.",
   also: "cecilia22_predH cecilia22_predL elmentaite21_pred suo22_pred megagut_pred ctp_pred celltypist", sets: ["runqc"], src: "bin/qc.py run_celltypist()"},
  // obs: doublets, metadata
  {lit: "scrublet_score", slot: "obs", m: "Scrublet doublet score, 0 to 1, joined on barcode.", sets: ["dbl"], uses: ["fin", "finb"], src: "bin/flag_doublet.py, bin/finalize_qc.py"},
  {lit: "bh_pval", slot: "obs", m: "Benjamini–Hochberg-adjusted p-value for the Scrublet score.", sets: ["dbl"], uses: ["fin", "finb"], src: "bin/flag_doublet.py, bin/finalize_qc.py"},
  {lit: "scrublet_done", slot: "obs", m: "Scrublet status from sctk, stored as a category.", sets: ["dbl"], uses: ["fin", "finb"], src: "bin/finalize_qc.py"},
  {lit: "doublet", slot: "obs", m: "`scrublet_score` > 0.3 or `bh_pval` < 0.65. Flagged, not removed.", sets: ["fin", "finb"], src: "bin/finalize_qc.py"},
  {lit: "stringent_doublet", slot: "obs", m: "`scrublet_score` > 0.3 or `bh_pval` < 0.05. Left out of scVI training and of `scautoqc_integrated.h5ad`.", sets: ["fin", "finb"], uses: ["integ"], src: "bin/finalize_qc.py, bin/integration.py"},
  {lit: "<metadata columns>", slot: "obs", m: "Every column of `--metadata`, joined on `sampleID`, as categories.", also: "metadata", sets: ["fin", "finb"], src: "bin/finalize_qc.py"},
  {lit: "call", slot: "obs", m: "`subset` with a `gem_classification` file: species call; only GRCh38 cells kept.", also: "gem_classification mouse GRCh38", sets: ["subset"], src: "bin/subset.py"},
  // var
  {lit: "gene_name", slot: "var", m: "Gene symbol, kept when var names are made unique or replaced by `gene_ids`.", sets: ["gather", "subset"], src: "bin/gather_matrices.py, bin/subset.py"},
  {lit: "cc", slot: "var", m: "Cell-cycle gene (`genes_list/JP_cycle_genes.list`); left out of HVGs.", also: "cell cycle", sets: ["fin", "finb"], uses: ["integ"], src: "bin/finalize_qc.py, bin/integration.py"},
  {lit: "ig", slot: "var", m: "Immunoglobulin gene, excluding constant IGH genes.", sets: ["fin", "finb"], src: "bin/finalize_qc.py"},
  {lit: "tcr", slot: "var", m: "T-cell receptor gene.", sets: ["fin", "finb"], src: "bin/finalize_qc.py"},
  {lit: "n_cells", slot: "var", m: "Per-gene totals summed over samples (also `n_counts`, `_raw`, `_spliced`, …).", more: "The per-sample values move to `varm` under the same names.", sets: ["pool"], src: "bin/pool_all.py"},
  {lit: "highly_variable", slot: "var", m: "Gene was used for scVI training.", also: "hvg", sets: ["integ"], src: "bin/integration.py"},
  {lit: "highly_variable_group", slot: "var", m: "Why: `cell_only`, `nuclei_only`, `both`, `global` or `not_highly_variable`.", sets: ["integ"], src: "bin/integration.py"},
  // obsm, layers, uns
  {lit: "X_scvi", slot: "obsm", m: "20-dimensional scVI latent space (also saved as `Xscvi_embed.pkl`).", sets: ["integ"], src: "bin/integration.py"},
  {lit: "X_umap", slot: "obsm", m: "UMAP of the scVI neighbour graph, `min_dist` 0.3.", sets: ["integ"], src: "bin/integration.py"},
  {lit: "X_pca", slot: "obsm", m: "`EMBED` only: up to 50 principal components of the scaled HVGs, instead of `X_scvi`.", sets: ["integ"], src: "bin/integration.py run_pca()"},
  {lit: "umap_qc", slot: "obsm", m: "UMAP of the QC metrics, the basis of the per-sample QC plots.", sets: ["runqc"], src: "bin/qc.py via sctk"},
  {lit: "raw", slot: "layers", m: "STARsolo / Cell Ranger counts before CellBender; without CellBender, the same counts as `X`.", sets: ["gather"], uses: ["runqc"], src: "bin/gather_matrices.py"},
  {lit: "spliced, unspliced, ambiguous", slot: "layers", m: "Velocyto counts; only with STARsolo input.", also: "velocyto", sets: ["gather"], uses: ["runqc"], src: "bin/gather_matrices.py"},
  {lit: "scautoqc_ranges", slot: "uns", m: "Per-sample GMM `low` / `high` per metric, plus `n_pass`.", sets: ["runqc"], src: "bin/qc.py"},
  {lit: "keep_genes", slot: "uns", m: "With `--keep_genes` other than `all`: its mode, source and gene counts before and after.", sets: ["gather"], src: "bin/gather_matrices.py"},
  {lit: "integration_params", slot: "uns", m: "The integrated object's settings: method (`scvi` or `pca`), batch key, subset, cells, HVGs.", sets: ["integ"], src: "bin/integration.py"},
  {lit: "consensus_threshold", slot: "uns", qm: "multires, combined", m: "Chosen consensus cut-off (one per mito limit in `combined`).", sets: ["runqc"], src: "bin/qc.py"},
  // sample_passqc_df.csv
  {lit: "passQC_count20/50/80", slot: "sample_passqc_df.csv", qm: "original, combined", m: "Cells per sample passing at each mito limit.", also: "passQC_count20 passQC_count50 passQC_count80", sets: ["fin"], src: "bin/finalize_qc.py"},
  {lit: "passQC_frac20/50/80", slot: "sample_passqc_df.csv", qm: "original, combined", m: "Same as a fraction; a sample with frac80 < 0.1 and count80 < 100 is dropped.", also: "passQC_frac20 passQC_frac50 passQC_frac80", sets: ["fin"], src: "bin/finalize_qc.py"},
  {lit: "passQC_count, passQC_frac", slot: "sample_passqc_df.csv", qm: "multires", m: "Cells passing `consensus_passed_qc`, as a count and a fraction.", sets: ["fin"], src: "bin/finalize_qc.py"},
  {lit: "total_cell_count", slot: "sample_passqc_df.csv", m: "Cells per sample before filtering.", sets: ["fin"], src: "bin/finalize_qc.py"},
]);

const RDIR = "scautoqc-results-<tag>/";
add("file", [
  {lit: RDIR, m: "Everything published, in the folder you launched from.", src: "main.nf publishDir"},
  {lit: "1_gathered_objects/<id>.gene_velo_cellbender.filtered.h5ad", dir: RDIR, m: "One object per sample with a `raw` layer, plus `spliced`, `unspliced`, `ambiguous` with STARsolo. Named the same whatever the inputs.", sets: ["gather"], uses: ["runqc"], src: "main.nf GATHER_MATRICES"},
  {lit: "2_qc_objects/<id>_postqc.h5ad", dir: RDIR, m: "Per-sample object with every QC column; the input `--postqc_path` expects.", sets: ["runqc"], uses: ["dbl", "pool"], src: "main.nf RUN_QC"},
  {lit: "2_qc_objects/<id>_<id>_subsetted.h5ad", dir: RDIR, m: "`subset` mode: Cell Ranger cells inside your limits (sample ID appears twice).", sets: ["subset"], uses: ["dbl", "pool"], src: "main.nf SUBSET_OBJECT saveAs"},
  {lit: "2_qc_plots_individual/<id>.qc_plot.*.png", dir: RDIR, m: "Per-sample UMAPs, violins and scatters.",
   more: "Always: `metric_vfig`, `metric_ufig`, `good_sfig`, `default_sfig`, `auto_sfig`, `cluster_ufig`. With CellTypist: `ctp_sfig`, `ctp_ufig`. In `multires`: `consensus_ufig`, `consensus_venn`.",
   sets: ["runqc"], src: "bin/qc.py main()"},
  {lit: "3_doublet_scores/<id>_scrublet.csv", dir: RDIR, m: "Scrublet score and BH p-value per barcode; `--scrublet_path` expects this folder.", sets: ["dbl"], uses: ["fin", "finb"], src: "main.nf FIND_DOUBLETS"},
  {lit: "qc_thresholds.csv", dir: RDIR, m: "Every sample's GMM cutoffs in one long table (sample × metric).", sets: ["pool"], src: "bin/pool_all.py"},
  {lit: "scautoqc_pooled.h5ad", dir: RDIR, m: "All cells, all flags, with metadata and Scrublet columns.", sets: ["fin"], src: "bin/finalize_qc.py"},
  {lit: "scautoqc_pooled_filtered.h5ad", dir: RDIR, m: "Only cells that pass, from samples that weren't dropped.", sets: ["fin"], uses: ["integ"], src: "bin/finalize_qc.py"},
  {lit: "sample_passqc_df.csv", dir: RDIR, m: "Pass counts and fractions per sample (see its columns).", sets: ["fin"], src: "bin/finalize_qc.py"},
  {lit: "scautoqc_pooled_basic.h5ad", dir: RDIR, m: "`subset` mode: all cells with Scrublet and metadata; nothing removed.", sets: ["finb"], src: "bin/finalize_qc_basic.py"},
  {lit: "5_6_qc_plots_overall/", dir: RDIR, m: "`scatterplot_sample_passqc.png`, `barplots_sample_passqc.png`, `elbo_training.png`.", also: "scatterplot_sample_passqc barplots_sample_passqc elbo_training", sets: ["fin"], uses: [], src: "main.nf FINALIZE_QC, INTEGRATE"},
  {lit: "scautoqc_integrated.h5ad", dir: RDIR, m: "Final object: all genes, retained cells, `X_scvi` (`X_pca` with `EMBED`), neighbours, UMAP, HVG flags.", sets: ["integ"], src: "bin/integration.py"},
  {lit: "6_models/scvi_model.pkl, Xscvi_embed.pkl", dir: RDIR, m: "The trained scVI model and the latent embedding, as pickles.", sets: ["integ"], src: "bin/integration.py"},
  {lit: "6_integration/<name>/", dir: RDIR, m: "One folder per sheet row (or per object of an `only_integrate` CSV): `scautoqc_integrated_<name>.h5ad`, and for scVI its ELBO plot and pickles.", sets: ["integ"], src: "main.nf INTEGRATE, EMBED publishDir"},
  {lit: "scautoqc-reports-<tag>/", m: "Nextflow `timeline_<time>.html`, `report_<time>.html`, `trace-<time>.txt`.", also: "timeline report trace", src: "nextflow.config"},
  {lit: "nf-work/", m: "Nextflow's work directory: task files and cache, needed for `-resume`.", also: "workDir", src: "nextflow.config workDir"},
  {lit: "scautoqc_pooled0.h5ad", dir: "nf-work/", m: "Pooled object handed to Finalize; not published.", sets: ["pool"], uses: ["fin", "finb"], src: "main.nf POOL_ALL"},
  {lit: "<id>_qc_thresholds.csv", dir: "nf-work/", m: "Per-sample GMM cutoffs; kept in `nf-work/` only (not published).",
   more: "Columns `sample`, `metric`, `low`, `high`, `n_pass`, `n_total`, `pass_rate`, plus an `all_metrics` row. `POOL_ALL` merges them into `qc_thresholds.csv`.",
   warn: "`after_qc` looks for these in `--postqc_path`, but `RUN_QC` only publishes `.h5ad` and `.png`, so `qc_thresholds.csv` is skipped there unless you copy them in.",
   sets: ["runqc"], uses: ["pool"], src: "bin/qc.py, main.nf publishDir patterns"},
]);

add("process", [
  {lit: "GATHER_MATRICES", m: "Lines up each sample's matrices and writes one `.h5ad` with layers.",
   warn: "Process names are uppercase since 26-343: a custom config's `withName:` selectors must use them.", sets: ["gather"], res: "1 CPU · 8 GB × attempt · ≤ 10 at once", src: "main.nf, nextflow.config, bin/gather_matrices.py"},
  {lit: "RUN_QC", m: "Scores eight QC metrics, runs CellTypist, fits GMMs and calls cells/clusters.", sets: ["runqc"], res: "1 CPU · 16 GB × attempt · ≤ 10 at once", src: "main.nf, nextflow.config, bin/qc.py"},
  {lit: "SUBSET_OBJECT", m: "`subset` mode: QC metrics on Cell Ranger output, then your limits.", sets: ["subset"], res: "1 CPU · 8 GB × attempt · ≤ 10 at once", src: "main.nf, nextflow.config, bin/subset.py"},
  {lit: "FIND_DOUBLETS", m: "Scrublet on every sample, including probe-set (10x Flex) data.", sets: ["dbl"], res: "1 CPU · 8 GB × attempt · ≤ 10 at once", src: "main.nf, nextflow.config, bin/flag_doublet.py"},
  {lit: "POOL_ALL", m: "Concatenates every sample into one object and merges the cutoff tables.", sets: ["pool"], res: "1 CPU · max(10 GB, 1.65 GB × samples) × attempt", src: "main.nf memory block, bin/pool_all.py"},
  {lit: "FINALIZE_QC", m: "Joins metadata and Scrublet, flags doublets and gene sets, filters cells and samples.", sets: ["fin"], res: "1 CPU · (16 GB + 6.5 × input GB) × attempt", src: "main.nf memory block, bin/finalize_qc.py"},
  {lit: "FINALIZE_QC_BASIC", m: "`subset` mode: joins metadata and Scrublet, flags doublets; removes nothing.", sets: ["finb"], res: "1 CPU · (16 GB + 6.5 × input GB) × attempt", src: "main.nf memory block, bin/finalize_qc_basic.py"},
  {lit: "INTEGRATE", m: "Selects HVGs and trains scVI (20 latent dims, batch size 256); writes the final object.", sets: ["integ"],
   res: "1 CPU · max(8, ⌈input GB⌉ × 18 rounded up to 8) GB × attempt · 1 GPU on Sanger (gmem 16000)", src: "main.nf memory block, nextflow.config, bin/integration.py"},
  {lit: "EMBED", m: "Without a batch key: normalises and scales the HVGs, then PCA, neighbours and UMAP. No GPU.", sets: ["integ"],
   res: "1 CPU · max(8, ⌈input GB⌉ × 18 rounded up to 8) GB × attempt", src: "main.nf, nextflow.config, bin/integration.py run_pca()"},
]);
}
