/* nf-autoannotate: the page's data. Values mirrored from main.nf, nextflow.config and scripts/*.py; update them
   here when the pipeline changes, and say what changed in CHANGELOG.md. */

const CONFIG = {
  tools: "celltypist,scanvi,panhumanpy",
  ctMode: "detailed", balance: 500, fsTop: 100, fsIter: 5, ctIter: 100,
  hvg: 2500, queryEpochs: 100, checkVal: 10, unknown: "Unknown",
  scanviObs: "scanvi_label", scanviScore: "scanvi_confidence",
  cluster: "leiden", nTop: 50, method: "wilcoxon", dotTop: 5,
  // read by the framework
  run: "nextflow run main.nf",                      // README: run from a clone
  modeFlag: "-entry",
  findSources: "<code>main.nf</code>, <code>nextflow.config</code> and <code>scripts/*.py</code>",
  retries: "exit 130 → retry, up to 5 times; memory × attempt. Any other error stops the run.",
};
const CHIPS = {cpu4: "4 CPUs", gpu: "GPU"};
const AWM = "ANNOTATE_WITH_MODELS";
const KNOWN_TOOLS = ["celltypist", "scanvi", "panhumanpy"];

/* ───────────── Map data (§4) ─────────────
   The vertical map (§3): steps top to bottom in tour order, on two lanes. The reference's side (validate it, train
   the models) runs down the left lane, the query's down the right; each tool's annotation sits under its own
   model. STAGES name the bands; `stack` = once per query, in parallel (a deck); `chip` = a key into CHIPS.
   `kind: "file"` is an input: the two AnnData files sit above their lanes (`lane`), and `rows` are what the
   pipeline reads from them; the small ones (`mini`) sit in the card of the step that reads them (`feeds`). */
const LAYOUT = {vertical: {}, rowTop: 64, rowGap: 24, sheetPad: 14};
const STAGES = [
  {t: "Inputs",   s: "AnnData files"},
  {t: "Validate", s: "the reference once · each query"},
  {t: "Models",   s: "once per run, from the reference"},
  {t: "Annotate", s: "× N queries, in parallel", stack: true},
  {t: "Merge",    s: "× N queries, in parallel", stack: true},
];
const NODES = [
  {id: "ref",   c: 0, lane: 0, kind: "file", t: "reference.h5ad", s: "--ref_h5ad",
   rows: [{k: "ref_label_col", n: "cell-type labels"}]},
  {id: "query", c: 0, lane: 1, kind: "file", t: "query.h5ad × N", s: "--query_h5ad · path or glob",
   rows: [{k: "X", n: "raw counts"}, {k: "obs[leiden]", n: "clusters, for merge"}]},
  {id: "sheet", c: 0, kind: "file", mini: true, feeds: "vq", dashed: true, t: "--model_sheet", s: "own entry", findName: "Model sheet"},
  {id: "ctm",   c: 0, kind: "file", mini: true, feeds: "act", opt: true, t: "--celltypist_model", s: "instead of training", findName: "Pretrained CellTypist model"},
  {id: "scm",   c: 0, kind: "file", mini: true, feeds: "asc", opt: true, t: "--scanvi_model_dir", s: "instead of training", findName: "Pretrained scANVI model"},
  {id: "vref",  c: 1, t: "Validate reference", s: "VALIDATE_REFERENCE"},
  {id: "vq",    c: 1, stack: true, lane: 1, row: "vref", t: "Validate query", s: "VALIDATE_QUERY", altLines: true},   // its fan-out to the three tools, a second shade in Run it
  {id: "tct",   c: 2, t: "Train CellTypist", s: "CELLTYPIST_TRAIN_MODEL", chip: "cpu4"},
  {id: "tsc",   c: 2, lane: 1, row: "tct", t: "Train scVI → scANVI", s: "SCANVI_TRAIN_MODEL", chip: "gpu"},
  {id: "act",   c: 3, stack: true, t: "CellTypist", s: "CELLTYPIST_ANNOTATE"},
  {id: "asc",   c: 3, stack: true, lane: 1, row: "act", t: "scANVI", s: "SCANVI_ANNOTATE", chip: "gpu"},
  {id: "aph",   c: 3, stack: true, t: "PanHumanPy", s: "PANHUMANPY_ANNOTATE"},
  {id: "merge", c: 4, stack: true, t: "Merge annotations", s: "MERGE_ANNOTATIONS"},
];
// Lines join the steps' badges; the core routes them. The query reaches all three tools down the side of its
// lane; the reference's line to scANVI crosses it once. The small inputs need no line: they sit in their card.
const WIRES = [
  {a: "ref", b: "vref"}, {a: "query", b: "vq"},
  {a: "vref", b: "tct"}, {a: "vref", b: "tsc"},
  {a: "tct", b: "act"}, {a: "tsc", b: "asc"},
  {a: "vq", b: "act"}, {a: "vq", b: "asc"}, {a: "vq", b: "aph"},
  {a: "act", b: "merge"}, {a: "asc", b: "merge"}, {a: "aph", b: "merge"},
];
const LEGEND = {
  wire: "data flow", deck: "per query, in parallel",
  box: "once for the whole run", file: "an input file, not a step", dashFile: "input for another entry point",
};

/* ───────────── Chapters (§5) ─────────────
   The tour follows the map: both checks, then training, then one step per annotation tool, then the merge. */
const RES = {
  val: "1 CPU · 4 GB × attempt · <code>normal</code> queue",
  ctTrain: "4 CPUs · 64 GB × attempt · <code>normal</code> queue",
  gpu: "1 CPU + 1 shared GPU (16 GB GPU memory) · <code>gpu</code> queue",
};
const CHAPTERS = [
  { short: "Validate reference", nodes: ["vref"], tag: "once per run",
    t: "Check the reference before anything trains",
    p: "<code>VALIDATE_REFERENCE</code> opens <code>--ref_h5ad</code> without loading its matrix and checks every column the run will ask for. It records the gene list and which kind of gene ID the reference uses, so each query can be compared against it later.",
    tags: [["tool", "anndata"], ["runs", "once, before training"], ["opt", "--ref_label_col"], ["opt", "--ref_filter_col"]],
    io: [["Runs", "<code>scripts/validate_reference.py</code>"],
         ["Reads", "<code>--ref_h5ad</code>: <code>obs</code> and <code>var_names</code> only"],
         ["Writes", "<code>reference_manifest.json</code>, <code>reference_genes.txt</code>"],
         ["Resources", RES.val]],
    why: "<b>A bad column fails in seconds, not after hours on a GPU.</b> Training would only find a missing label column after loading the whole matrix. It is skipped entirely when nothing needs the reference (a PanHumanPy-only run, or all pretrained models and no <code>--ref_h5ad</code>).",
    rule: "Stop if <code>ref_label_col</code> ∉ <code>obs</code>, IDs repeat, or <code>--ref_filter_values</code> keep 0 cells",
    scene: sceneValidateRef },
  { short: "Validate query", nodes: ["vq"], tag: "per query, in parallel",
    t: "Check each query, and how much of the reference it covers",
    p: "<code>VALIDATE_QUERY</code> runs once per query file. It checks the matrix holds what the selected tools need and that the columns used later exist, then measures how much of the reference gene space the query covers.",
    tags: [["tool", "anndata, h5py"], ["runs", "per query, in parallel"], ["opt", "--query_cluster_col leiden"], ["opt", "--compute_missing_clusters"]],
    io: [["Runs", "<code>scripts/validate_query.py</code>"],
         ["Reads", "each <code>--query_h5ad</code>, <code>reference_genes.txt</code>, <code>reference_manifest.json</code>"],
         ["Writes", "<code>&lt;sample_id&gt;.query_manifest.json</code>"],
         ["Resources", RES.val + ", per query"]],
    why: "<b>Coverage is a warning, not a verdict.</b> It compares against the whole reference; the number that matters is each model's own gene overlap, printed when the query is annotated. Annotation of a query waits only for that query's validation.",
    rule: "coverage = |query genes ∩ reference genes| ÷ |reference genes|; warn below <code>80 %</code>, stop at <code>0</code>",
    scene: sceneValidateQuery },
  { short: "Train CellTypist", nodes: ["tct"], tag: "once per run · 4 CPUs",
    t: "Train a CellTypist model on the reference",
    p: "<code>CELLTYPIST_TRAIN_MODEL</code> normalises the reference, optionally keeps only <code>--ref_filter_values</code>, and fits a logistic-regression model per label. In the default <code>detailed</code> mode it first balances the labels and selects the genes that separate them.",
    tags: [["tool", "CellTypist"], ["runs", "once, on 4 CPUs"], ["opt", `--celltypist_training_mode ${CONFIG.ctMode}`], ["opt", "--celltypist_model"]],
    io: [["Runs", "<code>scripts/train_celltypist.py</code>"],
         ["Reads", "<code>--ref_h5ad</code>, <code>reference_manifest.json</code>"],
         ["Writes", "<code>celltypist_model.pkl</code>, <code>celltypist_model_metadata.json</code>"],
         ["Resources", RES.ctTrain]],
    why: "<b>Balanced and small trains faster and treats rare labels fairly.</b> Fitting on every cell lets the biggest label dominate. Give <code>--celltypist_model</code> to skip this step and reuse a model.",
    rule: `<code>detailed</code>: ≤ <code>${CONFIG.balance}</code> cells per label → top <code>${CONFIG.fsTop}</code> genes per label from a <code>${CONFIG.fsIter}</code>-iteration SGD fit → final fit, <code>${CONFIG.ctIter}</code> iterations`,
    scene: sceneTrainCt },
  { short: "Train scANVI", nodes: ["tsc"], tag: "once per run · GPU",
    t: "Train scVI, then scANVI on the labels",
    p: "<code>SCANVI_TRAIN_MODEL</code> keeps the most variable genes, trains an scVI model that learns a latent space without labels, then turns it into scANVI with <code>--ref_label_col</code> as labels. Both models are saved so queries can be mapped onto them.",
    tags: [["tool", "scvi-tools"], ["runs", "once, on a GPU"], ["opt", `--scanvi_hvg_n_top_genes ${CONFIG.hvg}`], ["opt", "--batch_key"], ["opt", "--scanvi_model_dir"]],
    io: [["Runs", "<code>scripts/train_scanvi.py</code>"],
         ["Reads", "<code>--ref_h5ad</code>, <code>reference_manifest.json</code>, optional <code>--nf_scvi_metrics_config</code>"],
         ["Writes", "<code>scvi_model/</code>, <code>scanvi_model/</code> + a <code>_metadata.json</code> for each"],
         ["Resources", RES.gpu + " · 32 GB × attempt"]],
    why: "<b>scVI first, so scANVI starts from a good latent space.</b> Training scANVI from scratch would learn the space and the labels at once. Architecture and training options default to scvi-tools' own unless you set them.",
    rule: `<code>${CONFIG.hvg}</code> HVGs (<code>seurat_v3</code>, <code>0</code> keeps all) → <code>SCVI</code> → <code>SCANVI.from_scvi_model</code>, unlabelled = <code>${CONFIG.unknown}</code>`,
    scene: sceneTrainScanvi },
  { short: "Annotate", nodes: ["act", "asc", "aph"], tag: "per query, in parallel, alongside the other tools",
    parts: [
      { nodes: ["act"], label: "CellTypist", t: "CellTypist labels each cell, then votes",
        p: "<code>CELLTYPIST_ANNOTATE</code> normalises the query if needed, lines its genes up with the model's, and predicts a label per cell. Majority voting then gives every cell in a sub-cluster that sub-cluster's most common label.",
        tags: [["tool", "CellTypist"], ["runs", "per query, alongside the others"], ["opt", "--celltypist_model"]],
        io: [["Runs", "<code>scripts/annotate_celltypist.py</code>"],
             ["Reads", "the query, <code>celltypist_model.pkl</code>"],
             ["Writes", "<code>celltypist_predictions.csv</code>: predicted label, majority vote, confidence"],
             ["Resources", "1 CPU · max(16, 5 × input GB, rounded up to 8) GB × attempt"]],
        why: "<b>Below 80 % gene overlap it stops instead of guessing.</b> Zero-filling most of a model's genes usually means the IDs don't match (symbols vs Ensembl), not that the genes are silent.",
        rule: "stop if &lt; <code>80 %</code> of model genes are in the query; label = majority vote; confidence = its probability",
        scene: sceneAnnotCt },
      { nodes: ["asc"], label: "scANVI", t: "scANVI maps the query onto the reference",
        p: "<code>SCANVI_ANNOTATE</code> adds the query to the trained model (scArches-style), trains only the new query weights, then predicts a label and a probability per cell. The latent space is kept for the merged object.",
        tags: [["tool", "scvi-tools"], ["runs", "per query, on a GPU"], ["opt", `--scanvi_query_max_epochs ${CONFIG.queryEpochs}`], ["opt", "--scanvi_model_dir"]],
        io: [["Runs", "<code>scripts/annotate_scanvi.py</code>"],
             ["Reads", "the query, <code>scanvi_model/</code> and its metadata"],
             ["Writes", "<code>scanvi_predictions.csv</code>, <code>scanvi_latent.h5ad</code>"],
             ["Resources", RES.gpu + " · max(64, 2 × input GB, rounded up to 8) GB × attempt"]],
        why: "<b>Query mapping adapts to the query's batch without retraining the reference.</b> Only the query's own weights move, so one trained model serves every query. Low gene overlap only warns here.",
        rule: `label = <code>predict()</code>; <code>${CONFIG.scanviScore}</code> = max of <code>predict(soft=True)</code>`,
        scene: sceneAnnotScanvi },
      { nodes: ["aph"], label: "PanHumanPy", t: "Pan-Human Azimuth, with no reference at all",
        p: "<code>PANHUMANPY_ANNOTATE</code> runs Azimuth's pretrained neural network on the raw query and returns a hierarchy of labels, from a broad class to a final level, plus refined broad / medium / fine labels.",
        tags: [["tool", "panhumanpy"], ["runs", "per query, alongside the others"], ["opt", "--panhumanpy_feature_names_col"]],
        io: [["Runs", "<code>scripts/annotate_panhumanpy.py</code>, own container <code>autoannotate-0.1.0-phpy.sif</code>"],
             ["Reads", "the query only"],
             ["Writes", "<code>panhumanpy_predictions.csv</code>: hierarchy, final label, confidence, azimuth_*"],
             ["Resources", "1 CPU · max(16, 2 × input GB, rounded up to 8) GB × attempt"]],
        why: "<b>A third opinion that doesn't depend on your reference.</b> If your reference's labels are coarse or biased, this one isn't affected. <code>--tools panhumanpy</code> alone needs no reference.",
        rule: "<code>panhumanpy_confidence</code> = softmax probability of the final-level label",
        scene: sceneAnnotPh },
    ] },
  { short: "Merge", nodes: ["merge"], tag: "per query · can be skipped",
    parts: [
      { label: "Write back", t: "Write every tool's labels into the query",
        p: "<code>MERGE_ANNOTATIONS</code> waits for all of this query's prediction files, checks each one covers exactly the query's cells, and copies the columns into <code>obs</code> and the scANVI latent into <code>obsm</code>.",
        tags: [["tool", "scanpy"], ["runs", "per query, once its tools finish"], ["opt", "--merge_annotations"]],
        io: [["Runs", "<code>scripts/merge_annotations.py</code>"],
             ["Reads", "the query, each <code>*_predictions.csv</code>, <code>scanvi_latent.h5ad</code>"],
             ["Writes", "<code>&lt;project_tag&gt;.&lt;sample_id&gt;.annotated.h5ad</code>"],
             ["Resources", "1 CPU · max(16, 2 × input GB, rounded up to 8) GB × attempt"]],
        why: "<b>No consensus label, on purpose.</b> The three methods disagree for real reasons; the page and the object keep them side by side. Merging is by far the slowest step on big queries, so <code>--merge_annotations false</code> keeps just the prediction tables.",
        rule: "each CSV's <code>cell_id</code> must equal <code>obs_names</code> exactly, or the merge stops",
        scene: sceneMergeWrite },
      { label: "Summarise", t: "Summarise per cluster and find marker genes",
        p: "The same step groups cells by <code>--query_cluster_col</code> and writes, per cluster, each tool's most common label and its share, how often CellTypist and scANVI agree, and ranked marker genes.",
        tags: [["tool", "scanpy"], ["runs", "per query"], ["opt", `--query_cluster_col ${CONFIG.cluster}`], ["opt", `--marker_genes_method ${CONFIG.method}`]],
        io: [["Runs", "<code>scripts/merge_annotations.py</code>"],
             ["Reads", "the merged <code>obs</code>, the query matrix"],
             ["Writes", "<code>…cluster_annotation_summary.csv</code>, <code>…cluster_marker_genes.tsv</code>, <code>…cluster_marker_dotplot.png</code>"],
             ["Resources", "1 CPU · max(16, 2 × input GB, rounded up to 8) GB × attempt; the same task as Write back, and ranking markers holds a second copy of the matrix"]],
        why: "<b>Clusters are where you decide.</b> A cluster where both methods agree on most cells is quick to name; a low agreement fraction points you at the clusters worth a closer look. Agreement columns need both CellTypist and scANVI.",
        rule: "top fraction = cells with the modal label ÷ labelled cells; agree = <code>celltypist_majority_voting</code> = <code>scanvi_label</code>",
        scene: sceneMergeSummary },
    ] },
];

/* ───────────── Input views (§5): click an input file on the map ───────────── */
const INPUTS = {
  ref: { flag: "<code>--ref_h5ad</code>", t: "reference.h5ad",
    p: "An AnnData file of labelled cells: one row of <code>obs</code> per cell, with its cell type in the column named by <code>--ref_label_col</code>. It is required whenever CellTypist or scANVI is trained; otherwise it is optional and only adds the gene-coverage check.",
    head: ["Field", "Required", "What it holds"],
    rows: [["<code>obs[--ref_label_col]</code>", "yes", "the cell-type label of every cell; both models learn these"],
           ["<code>obs_names</code>, <code>var_names</code>", "yes", "cell IDs and gene IDs, each unique; gene symbols or Ensembl IDs, the same kind as the queries"],
           ["<code>X</code>", "to train", "raw counts: CellTypist training normalises and log-transforms them itself; scVI trains on <code>X</code>, or on <code>--scvi_layer</code>"],
           ["<code>obs[--ref_filter_col]</code>", "if filtering", "train only on cells whose value is in <code>--ref_filter_values</code>; the two flags go together"],
           ["<code>obs[--batch_key]</code>, covariates", "if set", "must exist in the reference and in every query"]],
    note: "Not read by <code>-entry ANNOTATE_WITH_MODELS</code>, which annotates from models only.",
    example: "ref_h5ad: /path/to/reference.h5ad\nref_label_col: cell_type\nref_filter_col: null\nref_filter_values: null",
    exampleLab: "from examples/autoannotate.params.yml",
    rule: "one row of <code>obs</code> = one labelled cell · cell and gene IDs unique · the label column must exist",
    scene: sceneInRef },

  query: { flag: "<code>--query_h5ad</code>", t: "query.h5ad",
    p: "One AnnData file per sample, given as a path, a glob or a list. The sample ID is the file name without its extension; it names the query's output folder and every file in it.",
    head: ["Field", "Required", "What it holds"],
    rows: [["<code>X</code>", "yes", "raw, non-negative integer counts. With <code>--tools celltypist</code> alone, log1p-normalised <code>X</code>, or raw counts in <code>layers['counts']</code> or <code>raw.X</code>, also work"],
           ["<code>obs_names</code>, <code>var_names</code>", "yes", "unique cell and gene IDs, the same kind (symbols or Ensembl) as the reference"],
           ["<code>obs[leiden]</code>", "for the merge", "clusters for the summary and markers (<code>--query_cluster_col</code>); <code>--compute_missing_clusters</code> runs Leiden if it is missing"],
           ["<code>var[…]</code>", "if set", "the column named by <code>--panhumanpy_feature_names_col</code>: gene symbols for PanHumanPy, when <code>var_names</code> aren't symbols"],
           ["<code>obs[--batch_key]</code>, covariates", "if set", "as in the reference"]],
    note: "Sample IDs must be unique and match <code>^[A-Za-z0-9][A-Za-z0-9._-]*$</code>. Quote a glob on the command line. <code>-entry ANNOTATE_WITH_MODELS</code> takes its queries from the model sheet instead.",
    example: "query_h5ad: /path/to/query.h5ad\nquery_cluster_col: leiden\ncompute_missing_clusters: false",
    exampleLab: "from examples/autoannotate.params.yml",
    rule: "one file = one sample · the sample ID is the file name without its extension, and must be unique",
    scene: sceneInQuery },

  sheet: { flag: "<code>--model_sheet</code>", t: "model_sheet.csv",
    p: "Only for <code>-entry ANNOTATE_WITH_MODELS</code>. A CSV or TSV with a header and one row per (model, query) pair; each pair runs on its own and writes to <code>&lt;sample_id&gt;.&lt;model_id&gt;/</code>. The whole sheet is checked before any job starts.",
    head: ["Column", "Required", "What it holds"],
    rows: [["<code>tool</code>", "yes", "<code>celltypist</code>, <code>scanvi</code> or <code>panhumanpy</code>"],
           ["<code>model</code>", "yes", "a <code>celltypist_model.pkl</code> file, or a <code>scanvi_model</code> folder; empty for panhumanpy, which carries its own model"],
           ["<code>model_id</code>", "no", "names the pair's output folder; defaults to the model's file or folder name, so set it when two models share a name"],
           ["<code>query_h5ad</code>", "yes", "one query path, or a glob that gives one pair per matching file"]],
    note: "Blank lines and lines starting with <code>#</code> are skipped; fields are split on the delimiter with no quoting, so a path can't contain a comma. With a sheet, <code>--query_h5ad</code>, the <code>--ref_*</code> flags and the model flags are an error, and <code>--tools</code> isn't read.",
    example: "tool,model,model_id,query_h5ad\ncelltypist,/path/to/gut-run/celltypist_model.pkl,gut_ct,/data/obj1.h5ad\ncelltypist,/path/to/gut-run/celltypist_model.pkl,gut_ct,/data/obj2.h5ad\nscanvi,/path/to/lung-run/scanvi_model,lung_scanvi,/data/obj3.h5ad\npanhumanpy,,,/data/donors/*.h5ad",
    exampleLab: "examples/model_sheet.csv, without its comments",
    rule: "one row = one (model, query) pair · each pair writes to its own <code>&lt;sample_id&gt;.&lt;model_id&gt;/</code>, so no pair may repeat",
    scene: sceneInSheet },

  ctm: { flag: "<code>--celltypist_model</code> · <code>--scanvi_model_dir</code>", t: "pretrained models",
    p: "Give a model and its training step is skipped: annotation uses the model as it is. Each flag needs its tool in <code>--tools</code>. With only pretrained models, or only PanHumanPy, no reference is needed.",
    head: ["Flag", "For", "What it must be"],
    rows: [["<code>--celltypist_model</code>", "CellTypist", "a CellTypist model file (<code>.pkl</code>), such as <code>celltypist_model.pkl</code> from an earlier run; skips Train CellTypist"],
           ["<code>--scanvi_model_dir</code>", "scANVI", "a saved scANVI model folder, such as <code>scanvi_model/</code> from an earlier run; skips Train scANVI. Its <code>scanvi_model_metadata.json</code> gives the gene list; without it the scvi-tools registry is read"],
           ["<code>--scvi_reference_model_dir</code>", "training scANVI", "not a model to annotate with: an scVI model that scANVI training starts from. Not together with <code>--scanvi_model_dir</code>"]],
    note: "A model flag for a tool that isn't in <code>--tools</code> is an error. If under 80 % of a CellTypist model's genes are in the query, annotation stops; scANVI only warns.",
    example: "tools: celltypist,scanvi\ncelltypist_model: /path/to/gut-run/celltypist_model.pkl\nscanvi_model_dir: /path/to/lung-run/scanvi_model",
    exampleLab: "in a -params-file (paths as in examples/model_sheet.csv)",
    rule: "a given model replaces its training step · its tool must be in <code>--tools</code>",
    scene: sceneInPre },
};
INPUTS.scm = INPUTS.ctm;                           // either model's chip opens the same view

/* ───────────── Glossary (§5): defined once per step, on first use ───────────── */
const GLOSSARY = [
  [/\bAnnData\b/, "Python's standard single-cell object, saved as .h5ad: a cells × genes matrix X with a table per cell (obs) and per gene (var)."],
  [/\bEnsembl\b/, "Stable gene IDs such as ENSG00000141510, as opposed to gene symbols such as TP53."],
  [/\blogistic-regression\b/, "A linear classifier: a weighted sum of a cell's gene expression becomes a probability for each label."],
  [/\b[Mm]ajority voting\b/, "CellTypist's second pass: it splits the query into many small clusters and gives every cell in one the cluster's most common label."],
  [/\bmost variable genes\b/, "Genes whose expression varies most between cells. They carry most of the signal, so the model trains on them alone."],
  [/\blatent space\b/, "A few dozen numbers per cell, learned by the model, in which similar cells sit close together."],
  [/\bscArches\b/, "Extending a trained model with new weights for a new dataset, so it can be mapped without retraining on the reference."],
  [/\bsoftmax\b/, "Turns a network's raw scores into probabilities that add up to 1 across all labels."],
  [/\bLeiden\b/, "A graph clustering method; scanpy's usual way to group cells into clusters."],
  [/\bmarker genes\b/, "Genes expressed much more in one cluster than in the rest, ranked by a statistical test; they help name the cluster."],
];

/* ───────────── What you get (§8) ─────────────
   Paths under --outdir. <sample_id> is the sample ID; <project_tag> is --project_tag. Columns, keys and dtypes are read from the
   script that writes each file (scripts/annotate_*.py, merge_annotations.py, validate_*.py, train_*.py); the CSVs'
   text columns become categories when the merge writes the .h5ad (anndata's write_h5ad). */
/* ───────────── What you get: examples (peek) ─────────────
   One made-up query, sample1 (8,412 cells, 6 Leiden clusters), annotated by all three tools with a made-up blood
   reference. Cell IDs, labels and numbers are invented; PanHumanPy's label strings only follow its `|`-joined form. */
const EX_NOTE = "Example: one query (<code>sample1</code>), all three tools; cell IDs, labels and numbers are made up";
const EX_CELLS = ["AAACCCAAGGTACAGC-1", "AAACCCACAATCGTCA-1", "AAACGAAAGCTGTTAC-1", "AAACGCTGTCCTACGG-1", "AAAGAACCATGACGTT-1"];
const EX_COLS = {
  leiden: ["category", ["0", "2", "4", "0", "1"], "6 categories"],
  celltypist_predicted_label: ["category", ["CD4 T cell", "CD4 T cell", "B cell", "CD8 T cell", "Classical monocyte"], "9 categories"],
  celltypist_majority_voting: ["category", ["CD4 T cell", "CD8 T cell", "B cell", "CD4 T cell", "Classical monocyte"], "7 categories"],
  celltypist_confidence: ["float64", ["0.983120", "0.412337", "0.997402", "0.218906", "0.991563"]],
  scanvi_label: ["category", ["CD4 T cell", "CD8 T cell", "B cell", "CD8 T cell", "Classical monocyte"], "9 categories"],
  scanvi_confidence: ["float64", ["0.971046", "0.688215", "0.999127", "0.574302", "0.994870"]],
  panhumanpy_full_hierarchical_label: ["category", ["Immune|T cell|CD4 T cell", "Immune|T cell|CD8 T cell", "Immune|B cell|Naive B cell", "Immune|T cell|CD4 T cell", "Immune|Myeloid|Classical monocyte"], "14 categories"],
  panhumanpy_level_zero_label: ["category", ["Immune", "Immune", "Immune", "Immune", "Immune"], "1 categories"],
  panhumanpy_final_level_label: ["category", ["CD4 T cell", "CD8 T cell", "Naive B cell", "CD4 T cell", "Classical monocyte"], "14 categories"],
  panhumanpy_confidence: ["float64", ["0.941250", "0.803112", "0.962877", "0.512640", "0.987331"]],
  panhumanpy_azimuth_broad: ["category", ["Immune", "Immune", "Immune", "Immune", "Immune"], "1 categories"],
  panhumanpy_azimuth_medium: ["category", ["T cell", "T cell", "B cell", "T cell", "Myeloid"], "5 categories"],
  panhumanpy_azimuth_fine: ["category", ["CD4 T cell", "CD8 T cell", "Naive B cell", "CD4 T cell", "Classical monocyte"], "12 categories"],
  celltypist_scanvi_agree: ["bool", ["True", "True", "True", "False", "True"]],
  celltypist_scanvi_cluster_agreement_fraction: ["float64", ["0.903438", "0.741821", "0.982475", "0.903438", "0.970217"]],
};
const exHead = names => ({index: EX_CELLS, cols: names.map(k => [k, ...EX_COLS[k]])});
const EX_ANNOT = {n_obs: 8412, n_vars: 33538, obs: Object.keys(EX_COLS), obsm: ["X_scanvi", "X_scvi"], uns: ["scanvi_latent"],
  heads: {obs: exHead(Object.keys(EX_COLS))},
  extra: "Your query's own keys stay as they were, first in each slot: this example query had only <code>obs['leiden']</code>. Only the tools that ran add columns; the two agreement columns need both CellTypist and scANVI."};
const EX_ABOUT = {   // what a key holds (read from scripts/annotate_*.py and merge_annotations.py)
  leiden: "the query's own clusters (<code>--query_cluster_col</code>), kept as they were",
  celltypist_predicted_label: "CellTypist's label for each cell, before majority voting",
  celltypist_majority_voting: "CellTypist's label after majority voting: every cell in a small sub-cluster gets its most common label",
  celltypist_confidence: "the probability of the cell's majority-vote label",
  scanvi_label: "scANVI's label (renamed by <code>--scanvi_obs_col</code>)",
  scanvi_confidence: "scANVI's highest class probability (renamed by <code>--scanvi_score_col</code>)",
  panhumanpy_full_hierarchical_label: "every level of Azimuth's label, broadest first, joined by <code>|</code>",
  panhumanpy_level_zero_label: "Azimuth's broadest level", panhumanpy_final_level_label: "Azimuth's final, finest level",
  panhumanpy_confidence: "the softmax probability of the final-level label",
  panhumanpy_azimuth_broad: "Azimuth's refined broad label, when it returns one", panhumanpy_azimuth_medium: "Azimuth's refined medium label, when it returns one",
  panhumanpy_azimuth_fine: "Azimuth's refined fine label, when it returns one",
  celltypist_scanvi_agree: "<code>True</code> when both tools labelled the cell and CellTypist's majority vote equals scANVI's label",
  celltypist_scanvi_cluster_agreement_fraction: "the share of the cell's cluster where the two agree; the same for every cell of a cluster",
  "obsm:X_scanvi": "scANVI's latent space for the query: cells × 10 by default (<code>--scvi_n_latent</code>)",
  "obsm:X_scvi": "a copy of <code>X_scanvi</code>, under the key scVI-based tools look for",
  "uns:scanvi_latent": "where the latent came from: its <code>obsm</code> keys, <code>SCANVI.get_latent_representation</code>, and the model's inference mode",
};
const EX_TABLE = (names, n) => ({shape: [8412, names.length + 1], cols: ["cell_id", ...names], rows: EX_CELLS.slice(0, n).map((c, i) => [c, ...names.map(k => EX_COLS[k][1][i])])});
// one row per cluster, as merge_annotations.py build_cluster_summary writes it
const EX_SUMMARY = [
  ["0", 2734, "CD4 T cell", "0.962692", "CD4 T cell", "0.931237", "CD4 T cell", "0.904170", "True", "0.903438"],
  ["1", 1981, "Classical monocyte", "0.988895", "Classical monocyte", "0.975770", "Classical monocyte", "0.961131", "True", "0.970217"],
  ["2", 1406, "CD8 T cell", "0.874822", "CD8 T cell", "0.790896", "CD8 T cell", "0.712660", "True", "0.741821"],
  ["3", 1052, "NK cell", "0.941065", "NK cell", "0.902091", "NK cell", "0.882129", "True", "0.872624"],
  ["4", 913, "B cell", "0.993428", "B cell", "0.985761", "Naive B cell", "0.978094", "True", "0.982475"],
  ["5", 326, "Plasma cell", "0.616564", "B cell", "0.552147", "Plasma cell", "0.809816", "False", "0.236196"],
];
// What you get shows these example names in place of the placeholders (the same query as the peeks), with a key above the tree
const OUTPUT_NAMES = {
  "<project_tag>": {as: "my_run", is: "your <code>--project_tag</code>"},
  "<sample_id>": {as: "sample1", is: "a query's sample ID, its file name without <code>.h5ad</code>"},
};
const OUTPUTS = [
  {p: "<sample_id>/<project_tag>.<sample_id>.annotated.h5ad", first: true, by: ["merge"],
   h: "Your query, with every tool's per-cell columns added to <code>obs</code> and the scANVI latent space in <code>obsm</code>. Only tools that ran add columns. Written when <code>--merge_annotations</code> is true: the default, except with <code>-entry ANNOTATE_WITH_MODELS</code>.",
   peek: {adata: EX_ANNOT, about: EX_ABOUT, note: EX_NOTE},
   cols: [["celltypist_majority_voting", "CellTypist's label, after majority voting"], ["scanvi_label", "scANVI's label"],
          ["panhumanpy_final_level_label", "Azimuth's finest label; the whole hierarchy is beside it"],
          ["celltypist_confidence, scanvi_confidence, panhumanpy_confidence", "each tool's probability for its label"],
          ["celltypist_scanvi_agree", "values below"], ["obsm['X_scanvi']", "scANVI's latent space, ready for neighbours and a UMAP"],
          ["…", "click a key in the object above for every column"]],
   valsOf: "celltypist_scanvi_agree",
   vals: [["True", "both tools labelled the cell, with the same label"],
          ["False", "the labels differ, or one tool gave none. Only written when both CellTypist and scANVI ran"]]},
  {p: "<sample_id>/<project_tag>.<sample_id>.cluster_annotation_summary.csv", by: ["merge"],
   h: "One row per cluster of <code>--query_cluster_col</code>: each tool's most common label and its share, and how often CellTypist and scANVI agree. A share is cells with that label ÷ cells the tool labelled. Start here to name clusters: a low agreement fraction marks the ones worth a closer look.",
   peek: {note: "Values made up; cluster 5 is where the tools disagree", table: {shape: [6, 10],
     cols: ["leiden", "n_cells", "celltypist_majority_top_label", "celltypist_majority_top_fraction", "scanvi_top_label", "scanvi_top_fraction", "panhumanpy_top_label", "panhumanpy_top_fraction", "celltypist_scanvi_cluster_modal_match", "celltypist_scanvi_cluster_agreement_fraction"],
     rows: EX_SUMMARY}},
   cols: [["leiden", "the cluster (the column is named after <code>--query_cluster_col</code>)"],
          ["n_cells", "cells in the cluster"],
          ["celltypist_majority_top_label, _fraction", "CellTypist's most common majority-vote label, and its share"],
          ["scanvi_top_label, _fraction", "scANVI's most common label, and its share"],
          ["panhumanpy_top_label, _fraction", "Azimuth's most common final-level label, and its share"],
          ["…_cluster_modal_match", "whether CellTypist's and scANVI's most common labels are the same"],
          ["…_cluster_agreement_fraction", "the share of the cluster's cells where the two agree"]]},
  {p: "<sample_id>/<project_tag>.<sample_id>.cluster_marker_genes.tsv", by: ["merge"],
   h: "The top <code>--marker_genes_n_top</code> marker genes of every cluster, ranked by <code>--marker_genes_method</code> (scanpy's <code>rank_genes_groups</code> on a normalised, log1p copy of the counts). Empty, with just the header, when there is only one cluster.",
   peek: {note: "Values made up", table: {shape: [300, 7], cols: ["cluster", "rank", "gene", "score", "logfoldchange", "p_value", "p_value_adj"],
     rows: [["0", 1, "IL7R", "41.208630", "2.874105", "0.000000e+00", "0.000000e+00"], ["0", 2, "LTB", "39.551720", "2.310962", "0.000000e+00", "0.000000e+00"],
            ["0", 3, "TCF7", "33.902412", "2.655418", "4.115202e-251", "1.380142e-246"], ["0", 4, "CCR7", "30.117340", "3.120873", "2.903118e-199", "4.866301e-195"]]}},
   cols: [["cluster", "the cluster"], ["rank", "1 = the strongest marker"], ["gene", "the gene"], ["score", "the test statistic"],
          ["logfoldchange", "log fold change against all other clusters"], ["p_value, p_value_adj", "the p-value, and adjusted for multiple testing"]]},
  {p: "<sample_id>/<project_tag>.<sample_id>.cluster_marker_dotplot.png", by: ["merge"],
   h: "A dotplot of each cluster's top <code>--marker_dotplot_n_top</code> markers (scanpy's <code>sc.pl.dotplot</code>). Needs at least two clusters; <code>--marker_dotplot false</code> skips it.",
   peek: {note: "Markers and values made up; scroll for every cluster", plot: {wide: DOT_W, viewBox: `0 0 ${DOT_W} 260`, alt: "A dotplot: clusters as rows, five marker genes per cluster as columns under a bracket, dot size the share of cells expressing the gene, colour its scaled mean expression", svg: plotDotplot,
     spots: [{t: "a bracket", x: DOT_X0 - 4, y: 4, w: 5 * DOT_C + 8, h: 30, p: "The genes ranked top for one cluster, labelled with the cluster: here cluster 0's five strongest markers."},
             {t: "rows", x: 2, y: DOT_Y0 - 10, w: DOT_X0 - 6, h: 6 * DOT_R, p: "One row per cluster of <code>--query_cluster_col</code>."},
             {t: "dot size", x: DOT_LX - 6, y: 150, w: 150, h: 100, p: "The share of the cluster's cells where the gene is detected."},
             {t: "colour", x: DOT_LX - 6, y: 34, w: 150, h: 84, p: "Mean expression in the cluster, scaled per gene from 0 to 1 (<code>standard_scale=\"var\"</code>), so colours compare clusters for one gene, not genes with each other."},
             {t: "the diagonal", x: DOT_X0 - 4, y: DOT_Y0 - 10, w: 30 * DOT_C + 8, h: 6 * DOT_R, p: "Each cluster's own markers are large and dark in its own row. Cluster 5 shares B-cell genes with cluster 4 but adds plasma-cell genes (<code>JCHAIN</code>, <code>MZB1</code>): the cluster the tools disagree on."}]}}},
  {p: "<sample_id>/<project_tag>.<sample_id>.celltypist_predictions.csv", by: ["act"],
   h: "CellTypist's per-cell table, published whether or not the merge runs.",
   peek: {note: "Values made up", table: EX_TABLE(["celltypist_predicted_label", "celltypist_majority_voting", "celltypist_confidence"], 4)},
   cols: [["cell_id", "the query's cell ID"], ["celltypist_predicted_label", "the label before majority voting"],
          ["celltypist_majority_voting", "the label after it"], ["celltypist_confidence", "the probability of the majority-vote label"]]},
  {p: "<sample_id>/<project_tag>.<sample_id>.scanvi_predictions.csv", by: ["asc"],
   h: "scANVI's per-cell table, published whether or not the merge runs.",
   peek: {note: "Values made up", table: EX_TABLE(["scanvi_label", "scanvi_confidence"], 4)},
   cols: [["cell_id", "the query's cell ID"], ["scanvi_label", "the predicted label (<code>--scanvi_obs_col</code>)"],
          ["scanvi_confidence", "the highest class probability (<code>--scanvi_score_col</code>)"]]},
  {p: "<sample_id>/<project_tag>.<sample_id>.scanvi_latent.h5ad", by: ["asc"],
   h: "The query's cells in scANVI's latent space, with no genes; the merge copies it into <code>obsm</code>.",
   peek: {adata: {n_obs: 8412, n_vars: 0, obsm: ["X_scanvi", "X_scvi"], uns: ["scanvi_latent"]}, about: EX_ABOUT, note: EX_NOTE}},
  {p: "<sample_id>/<project_tag>.<sample_id>.panhumanpy_predictions.csv", by: ["aph"],
   h: "Azimuth's per-cell table, published whether or not the merge runs. A column Azimuth didn't return is left empty.",
   peek: {note: "Labels and values made up", table: EX_TABLE(["panhumanpy_full_hierarchical_label", "panhumanpy_level_zero_label", "panhumanpy_final_level_label", "panhumanpy_confidence", "panhumanpy_azimuth_broad", "panhumanpy_azimuth_medium", "panhumanpy_azimuth_fine"], 4)},
   cols: [["cell_id", "the query's cell ID"], ["panhumanpy_full_hierarchical_label", "every level of the label, joined by <code>|</code>"],
          ["panhumanpy_level_zero_label", "the broadest level"], ["panhumanpy_final_level_label", "the final level"],
          ["panhumanpy_confidence", "the softmax probability of the final-level label"],
          ["panhumanpy_azimuth_broad, _medium, _fine", "refined labels, when Azimuth returns them"]]},
  {p: "<sample_id>/<sample_id>.query_manifest.json", by: ["vq"],
   h: "The query's checks: the tools and columns it was checked for, its cell and gene counts, which kind of gene ID it uses, and how many reference genes it covers. Below 0.8 coverage the run warns.",
   peek: {lab: "Inside", note: "Values made up", text: `{
  "sample_id": "sample1",
  "tools": ["celltypist", "panhumanpy", "scanvi"],
  "query_h5ad": "/data/queries/sample1.h5ad",
  "batch_key": null,
  "layer": null,
  "categorical_covariate_keys": [],
  "continuous_covariate_keys": [],
  "panhumanpy_feature_names_col": null,
  "query_cluster_col": "leiden",
  "compute_missing_clusters": false,
  "merge_annotations": true,
  "gene_id_type": "symbol",
  "query_gene_count": 33538,
  "query_cell_count": 8412,
  "reference_gene_count": 36601,
  "reference_genes_covered": 32906,
  "reference_gene_coverage_fraction": 0.8990464741400508
}`}},
  {p: "reference_manifest.json, reference_genes.txt", by: ["vref"],
   h: "The reference's checks (label column, filter, gene ID type, cell counts) and its full gene list, one gene per line, which each query's coverage is measured against.",
   peek: {lab: "Inside reference_manifest.json", note: "Values made up", text: `{
  "ref_h5ad": "/data/reference.h5ad",
  "ref_label_col": "cell_type",
  "batch_key": null,
  "layer": null,
  "categorical_covariate_keys": [],
  "continuous_covariate_keys": [],
  "ref_filter_col": null,
  "ref_filter_values": [],
  "gene_id_type": "symbol",
  "reference_gene_count": 36601,
  "ref_cell_count": 152480,
  "filtered_ref_cell_count": 152480
}`}},
  {p: "celltypist_model.pkl, celltypist_model_metadata.json", by: ["tct"],
   h: "The trained CellTypist model and how it was trained. Reuse the model with <code>--celltypist_model</code> or a model sheet; the annotation step reads only the <code>.pkl</code>.",
   peek: {lab: "Inside celltypist_model_metadata.json", note: "Values made up; <code>genes</code> shortened", text: `{
  "ref_label_col": "cell_type",
  "training_mode": "detailed",
  "ref_filter_col": null,
  "ref_filter_values": [],
  "reference_gene_count": 36601,
  "balanced_cell_count": 4500,
  "feature_selection": true,
  "feature_selection_top_genes": 100,
  "feature_selection_max_iter": 5,
  "final_training_max_iter": 100,
  "balance_cells_per_label": 500,
  "genes": ["IL7R", "LTB", "CCR7", "CD8A", "GZMK", …]
}`}},
  {p: "scanvi_model/, scvi_model/", by: ["tsc"],
   h: "The trained scANVI model and the scVI model it was built from, each a scvi-tools folder with this pipeline's metadata inside and a copy beside it. Reuse them with <code>--scanvi_model_dir</code> or <code>--scvi_reference_model_dir</code>. Each folder also holds the reference it trained on (its training genes only), so it is about as large as that.",
   peek: {ls: [["scanvi_model/model.pt", "the trained scANVI weights (scvi-tools <code>save</code>)"],
               ["scanvi_model/adata.h5ad", "the reference it trained on, its highly variable genes only"],
               ["scanvi_model/scanvi_model_metadata.json", "label column, batch key, unknown label, training settings, the gene list"],
               ["scvi_model/model.pt, adata.h5ad", "the same for the scVI model"], ["scvi_model/scvi_model_metadata.json", "its metadata"],
               ["scanvi_model_metadata.json, scvi_model_metadata.json", "copies of the two metadata files, at the top of <code>--outdir</code>"]]}},
  {p: "autoannotate-reports-<project_tag>/", madeBy: "Written by Nextflow itself",
   h: "Nextflow's timeline, report and trace for the run, in the folder you launched from (beside <code>--outdir</code>, not in it)."},
];

/* ───────────── Run it (§4): entry points + command builder ─────────────
   `nodes` is everything that can run in that entry point; what actually runs also follows the builder's
   --tools, pretrained models and --merge_annotations (runState, read from main.nf), and the step chips follow it. */
const RUN = [
  { id: "default", entry: null,
    nodes: ["ref", "query", "vref", "vq", "tct", "tsc", "ctm", "scm", "act", "asc", "aph", "merge"],
    t: "Train on the reference, annotate every query",
    p: "The usual run: validate, train CellTypist and scANVI once, annotate each query with every tool in <code>--tools</code>, then merge. Give a pretrained model to skip its training; with only PanHumanPy, or only pretrained models, no reference is needed.",
    need: "<code>--query_h5ad</code>, <code>--project_tag</code>, and <code>--ref_h5ad</code> + <code>--ref_label_col</code> whenever something is trained." },
  { id: "TRAIN_MODELS",
    nodes: ["ref", "vref", "tct", "tsc"],
    t: "Train the models and stop",
    p: "Validates the reference and trains CellTypist and/or scANVI, publishing the models at the top of <code>--outdir</code>. No query is read, so <code>--query_h5ad</code> isn't needed. Reuse the models later with <code>--celltypist_model</code> / <code>--scanvi_model_dir</code> or a model sheet.",
    need: "<code>--ref_h5ad</code>, <code>--ref_label_col</code>, <code>--project_tag</code>; <code>--tools</code> must include <code>celltypist</code> or <code>scanvi</code>.",
  },
  { id: AWM,
    nodes: ["sheet", "vq", "act", "asc", "aph", "merge"],
    t: "Annotate from models you already have",
    p: "Each row of the sheet pairs one tool and one model with a query (or a glob of queries), and each pair runs on its own into <code>&lt;sample_id&gt;.&lt;model_id&gt;/</code>. No reference takes part. Merging is <b>off</b> by default here, since each pair has a single tool.",
    need: "<code>--model_sheet</code>, <code>--project_tag</code>. Set <code>model_id</code> whenever two models share a sheet.",
    warn: "The sheet names every tool, model and query, so <code>--query_h5ad</code>, the <code>--ref_*</code> flags and the model flags are an error in this mode, and <code>--tools</code> isn't read." },
];
function runState(m) {                             // what main.nf would run, from the builder's choices
  const raw = f => bd.o[f].on && bd.o[f].v.trim() ? bd.o[f].v.trim() : "";
  const tools = m.id === AWM ? new Set(KNOWN_TOOLS)
    : new Set((raw("--tools") || CONFIG.tools).split(",").map(s => s.trim().toLowerCase()).filter(Boolean));
  const ct = tools.has("celltypist"), sc = tools.has("scanvi"), ph = tools.has("panhumanpy");
  const ctPre = m.id !== AWM && ct && !!raw("--celltypist_model"), scPre = m.id !== AWM && sc && !!raw("--scanvi_model_dir");
  const trainsCt = m.id !== AWM && ct && !ctPre, trainsSc = m.id !== AWM && sc && !scPre;
  const needsRef = trainsCt || trainsSc;
  const useRef = m.id === "TRAIN_MODELS" || (m.id === "default" && (needsRef || !!raw("--ref_h5ad")));
  const mv = bd.o["--merge_annotations"];   // ticked and changed by the reader, else this entry's own default
  const merge = m.id !== "TRAIN_MODELS" && (mv.on && mv.touched ? mv.v === "true" : m.id === "default");
  const on = new Set();
  if (m.id === "TRAIN_MODELS") { on.add("ref"); on.add("vref"); if (trainsCt) on.add("tct"); if (trainsSc) on.add("tsc"); }
  else {
    m.id === AWM ? on.add("sheet") : on.add("query");
    on.add("vq");
    if (useRef) { on.add("ref"); on.add("vref"); }
    if (trainsCt) on.add("tct");
    if (trainsSc) on.add("tsc");
    if (ctPre) on.add("ctm");
    if (scPre) on.add("scm");
    if (ct) on.add("act"); if (sc) on.add("asc"); if (ph) on.add("aph");
    if (merge) on.add("merge");
  }
  return {ct, sc, ph, ctPre, scPre, trainsCt, trainsSc, needsRef, useRef, merge, on};
}
RUN.forEach(m => m.live = () => [...runState(m).on]);
const OPTS = [
  {g: "Inputs", f: "--query_h5ad", t: "text", v: "/data/queries/*.h5ad", only: ["default"], req: () => true, h: () => "a path or glob; one sample per file"},
  {g: "Inputs", f: "--model_sheet", t: "text", v: "model_sheet.csv", only: [AWM], req: () => true, h: () => "tool, model, model_id, query_h5ad per row"},
  {g: "Inputs", f: "--ref_h5ad", t: "text", v: "/data/reference.h5ad", only: ["default", "TRAIN_MODELS"],
   req: (m, S = runState(m)) => S.needsRef || m.id === "TRAIN_MODELS", h: (m, S = runState(m)) => S.needsRef || m.id === "TRAIN_MODELS" ? "the labelled reference" : "optional now: only adds the coverage check"},
  {g: "Inputs", f: "--ref_label_col", t: "text", v: "cell_type", only: ["default", "TRAIN_MODELS"], req: (m, S = runState(m)) => S.useRef,
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.useRef && "only read with a reference", h: () => "obs column with the labels"},
  {g: "Inputs", f: "--project_tag", t: "text", v: "my_run", always: true, req: () => true, h: () => "prefix of output files"},
  {g: "Inputs", f: "--outdir", t: "text", v: "results/my_run", always: true, h: () => "default <code>autoannotate-results-&lt;project_tag&gt;</code>"},
  {g: "Tools", f: "--tools", t: "text", v: CONFIG.tools, only: ["default", "TRAIN_MODELS"], h: () => "any of celltypist, scanvi, panhumanpy",
   bad: (v, m = RUN[bd.m]) => { const t = v.split(",").map(s => s.trim().toLowerCase()).filter(Boolean), u = t.filter(x => !KNOWN_TOOLS.includes(x));
     return !t.length ? "select at least one tool" : u.length ? "unknown: " + u.join(", ") : m.id === "TRAIN_MODELS" && !t.some(x => x !== "panhumanpy") ? "TRAIN_MODELS needs celltypist or scanvi" : ""; }},
  {g: "Models", f: "--celltypist_model", t: "text", v: "/path/to/celltypist_model.pkl", only: ["default", "TRAIN_MODELS"],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.ct && "celltypist isn't in --tools", h: () => "reuse a model; skips its training"},
  {g: "Models", f: "--scanvi_model_dir", t: "text", v: "/path/to/scanvi_model", only: ["default", "TRAIN_MODELS"],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.sc && "scanvi isn't in --tools", h: () => "a model dir saved by this pipeline"},
  {g: "Models", f: "--scvi_reference_model_dir", t: "text", v: "/path/to/scvi_model", only: ["default", "TRAIN_MODELS"],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.sc ? "scanvi isn't in --tools" : S.scPre && "not with --scanvi_model_dir", h: () => "start scANVI from your own scVI"},
  {g: "Reference", f: "--ref_filter_col", t: "text", v: "stage", only: ["default", "TRAIN_MODELS"],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.needsRef && "nothing is trained, so nothing to filter", h: () => "obs column to filter on",
   bad: () => !bd.o["--ref_filter_values"].on && "needs --ref_filter_values too"},
  {g: "Reference", f: "--ref_filter_values", t: "text", v: "E12,E14", only: ["default", "TRAIN_MODELS"],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.needsRef && "nothing is trained, so nothing to filter", h: () => "comma-separated values to keep",
   bad: () => !bd.o["--ref_filter_col"].on && "needs --ref_filter_col too"},
  {g: "CellTypist", f: "--celltypist_training_mode", t: "sel", vals: ["detailed", "standard"], only: ["default", "TRAIN_MODELS"],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.trainsCt && "CellTypist isn't trained", h: () => "detailed: balance + feature selection"},
  {g: "CellTypist", f: "--celltypist_balance_cells_per_label", t: "text", v: String(CONFIG.balance), only: ["default", "TRAIN_MODELS"],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.trainsCt ? "CellTypist isn't trained" : bd.o["--celltypist_training_mode"].on && bd.o["--celltypist_training_mode"].v === "standard" && "detailed mode only",
   h: () => "max cells per label", bad: v => !/^\d+$/.test(v.trim()) && "a whole number"},
  {g: "scANVI", f: "--batch_key", t: "text", v: "donor", only: ["default", "TRAIN_MODELS"], dis: (_, m = RUN[bd.m], S = runState(m)) => !S.sc && "scanvi isn't in --tools", h: () => "obs column in reference and query"},
  {g: "scANVI", f: "--scanvi_hvg_n_top_genes", t: "text", v: String(CONFIG.hvg), only: ["default", "TRAIN_MODELS"],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.trainsSc && "scANVI isn't trained", h: () => "HVGs to train on; 0 keeps all", bad: v => !/^\d+$/.test(v.trim()) && "a non-negative whole number"},
  {g: "scANVI", f: "--scanvi_query_max_epochs", t: "text", v: String(CONFIG.queryEpochs), only: ["default", AWM],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.sc && "scanvi isn't in --tools", h: () => "query-mapping epochs", bad: v => !/^\d+$/.test(v.trim()) && "a whole number"},
  {g: "PanHumanPy", f: "--panhumanpy_feature_names_col", t: "text", v: "feature_name", only: ["default", AWM],
   dis: (_, m = RUN[bd.m], S = runState(m)) => !S.ph && "panhumanpy isn't in --tools", h: () => "var column of gene symbols"},
  {g: "Merge", f: "--merge_annotations", t: "sel", vals: ["true", "false"], v: "true", vBy: {[AWM]: "false"}, only: ["default", AWM], h: m => `default here: ${m.id === AWM ? "false" : "true"}`},
  {g: "Merge", f: "--query_cluster_col", t: "text", v: CONFIG.cluster, only: ["default", AWM], dis: (_, m = RUN[bd.m], S = runState(m)) => !S.merge && "only the merge reads it", h: () => "obs column of clusters"},
  {g: "Merge", f: "--compute_missing_clusters", t: "bool", only: ["default", AWM], dis: (_, m = RUN[bd.m], S = runState(m)) => !S.merge && "only the merge reads it", h: () => "run Leiden if that column is missing"},
  {g: "Merge", f: "--marker_genes_method", t: "sel", vals: ["wilcoxon", "t-test"], only: ["default", AWM], dis: (_, m = RUN[bd.m], S = runState(m)) => !S.merge && "only the merge reads it", h: () => "test for ranking markers"},
  {g: "Run", f: "-resume", t: "bool", always: true, h: () => "reuse finished tasks in <code>nf-work/</code>"},
];
const RUN_NOTE = "Every flag also works as a key in a <code>-params-file</code> YAML, which is how the README suggests running it.";

/* ───────────── Find anything (§10) ─────────────
   One index of flags, columns, files and processes, each read from main.nf, nextflow.config or scripts/*.py.
   Text uses `backticks` for literals. `sets`: steps that make it (or read the flag); `uses`: steps that read it later. */
const INDEX = [];
{
const add = (k, list) => list.forEach(e => INDEX.push({k, sets: [], uses: [], ...e}));
const MERGE_ONLY = ["merge"];
add("flag", [
  {lit: "-entry", grp: "Nextflow", m: "Picks the workflow: leave it out for the default, or `TRAIN_MODELS` / `ANNOTATE_WITH_MODELS`.",
   def: "none (default workflow)", vals: "TRAIN_MODELS · ANNOTATE_WITH_MODELS", src: "main.nf workflows"},
  {lit: "-params-file", grp: "Nextflow", m: "A YAML of run settings; the README's recommended way to run. Start from `examples/autoannotate.params.yml`.",
   def: "none", src: "README, examples/"},
  {lit: "-resume", grp: "Nextflow", m: "Reuse finished tasks cached in `nf-work/` instead of rerunning them.", def: "off", src: "Nextflow; workDir in nextflow.config"},
  {lit: "--tools", grp: "Inputs", m: "Annotation tools to run, comma-separated or a YAML list.", def: CONFIG.tools, vals: "celltypist · scanvi · panhumanpy",
   more: "A flag for a tool that isn't selected is an error, not ignored. Not used by `ANNOTATE_WITH_MODELS`, where the sheet names the tool per row.",
   sets: ["vq", "act", "asc", "aph", "tct", "tsc"], src: "main.nf, nextflow.config"},
  {lit: "--query_h5ad", grp: "Inputs", m: "Query file(s): a path, a glob, or a list. The sample ID is the file name without its extension.",
   def: "\"\" (required)", sets: ["query"], uses: ["vq", "act", "asc", "aph", "merge"],
   more: "Sample IDs must be unique and match `^[A-Za-z0-9][A-Za-z0-9._-]*$`. Quote globs on the command line.", src: "main.nf"},
  {lit: "--ref_h5ad", grp: "Inputs", m: "The labelled reference. Required when CellTypist or scANVI is trained; optional otherwise (adds the coverage check).",
   def: "\"\"", sets: ["ref"], uses: ["vref", "tct", "tsc"], src: "main.nf"},
  {lit: "--ref_label_col", grp: "Inputs", m: "Reference `obs` column holding the cell-type labels. Required whenever a reference is used.",
   def: "\"\"", sets: ["ref"], uses: ["vref", "tct", "tsc"], src: "main.nf, validate_reference.py"},
  {lit: "--project_tag", grp: "Inputs", m: "Prefix for output file names and the reports folder.", def: "\"\" (required)", src: "main.nf, nextflow.config"},
  {lit: "--outdir", grp: "Inputs", m: "Where results are published.", def: "autoannotate-results-<project_tag>", src: "main.nf"},
  {lit: "--model_sheet", grp: "Inputs", m: "`ANNOTATE_WITH_MODELS` only: a CSV/TSV of `tool, model, model_id, query_h5ad`, one pair per row.",
   def: "\"\"", sets: ["sheet"], uses: ["vq", "act", "asc", "aph"],
   more: "Checked in full before any job runs: unknown tools or columns, missing paths, a scanvi row pointing at a file, empty globs, duplicate pairs.", src: "main.nf model sheet block"},
  {lit: "--ref_filter_col", grp: "Reference", m: "Reference `obs` column to filter on before training. Use with `--ref_filter_values`.",
   def: "\"\"", sets: ["vref"], uses: ["tct", "tsc"], src: "main.nf, validate_reference.py"},
  {lit: "--ref_filter_values", grp: "Reference", m: "Comma-separated values of `--ref_filter_col` to keep, e.g. `E12,E14`.",
   def: "\"\"", sets: ["vref"], uses: ["tct", "tsc"], src: "main.nf"},
  {lit: "--celltypist_model", grp: "Models", m: "Reuse a CellTypist model instead of training one.", def: "\"\"", sets: ["ctm"], uses: ["act"], src: "main.nf"},
  {lit: "--scanvi_model_dir", grp: "Models", m: "Reuse a scANVI model directory, best one saved by this pipeline: its `scanvi_model_metadata.json` gives the gene list, else the scvi-tools registry is read.",
   def: "\"\"", sets: ["scm"], uses: ["asc"], src: "main.nf, annotate_scanvi.py"},
  {lit: "--scvi_reference_model_dir", grp: "Models", m: "Start scANVI training from your own pretrained scVI model; HVG selection is skipped.",
   def: "\"\"", sets: ["tsc"], src: "main.nf, train_scanvi.py", warn: "Can't be combined with `--scanvi_model_dir`."},
  {lit: "--nf_scvi_metrics_config", grp: "scANVI", m: "An nf-scVI-metrics Python config; when given, it replaces every scVI/scANVI setup, model and training flag.",
   def: "\"\"", sets: ["tsc"], uses: ["vref", "vq", "asc"], src: "main.nf, train_scanvi.py",
   warn: "Sweep lists such as `n_layers = [1, 2]` are rejected: one run trains one model."},
  {lit: "--celltypist_training_mode", grp: "CellTypist", m: "`detailed` balances labels and selects genes first; `standard` fits all cells and genes once.",
   def: CONFIG.ctMode, vals: "detailed · standard", sets: ["tct"], src: "nextflow.config, train_celltypist.py"},
  {lit: "--celltypist_balance_cells_per_label", grp: "CellTypist", m: "Detailed mode: at most this many reference cells per label.", def: String(CONFIG.balance), sets: ["tct"], src: "nextflow.config"},
  {lit: "--celltypist_feature_selection", grp: "CellTypist", m: "Detailed mode: pick genes from a quick SGD fit before the final fit.", def: "true", sets: ["tct"], src: "nextflow.config"},
  {lit: "--celltypist_feature_selection_top_genes", grp: "CellTypist", m: "Genes kept per label by |coefficient|.", def: String(CONFIG.fsTop), sets: ["tct"], src: "nextflow.config"},
  {lit: "--celltypist_feature_selection_max_iter", grp: "CellTypist", m: "Iterations of the quick SGD fit.", def: String(CONFIG.fsIter), sets: ["tct"], src: "nextflow.config"},
  {lit: "--celltypist_max_iter", grp: "CellTypist", m: "Iterations of the final CellTypist fit.", def: String(CONFIG.ctIter), sets: ["tct"], src: "nextflow.config"},
  {lit: "--batch_key", grp: "scANVI", m: "`obs` column present in both reference and query, modelled as batch by scVI.", def: "null", sets: ["tsc"], uses: ["vref", "vq"], src: "nextflow.config, train_scanvi.py"},
  {lit: "--scvi_layer", grp: "scANVI", m: "AnnData layer passed to `SCVI.setup_anndata`.", def: "null", sets: ["tsc"], src: "nextflow.config"},
  {lit: "--scanvi_categorical_covariate_keys", grp: "scANVI", m: "Extra categorical covariates, comma-separated, present in both objects.", def: "\"\"", sets: ["tsc"], uses: ["vref", "vq"], src: "nextflow.config"},
  {lit: "--scanvi_continuous_covariate_keys", grp: "scANVI", m: "Extra continuous covariates, comma-separated, present in both objects.", def: "\"\"", sets: ["tsc"], uses: ["vref", "vq"], src: "nextflow.config"},
  {lit: "--scanvi_hvg_n_top_genes", grp: "scANVI", m: "Highly variable genes (seurat_v3) scVI trains on; `0` keeps all genes.", def: String(CONFIG.hvg), sets: ["tsc"], src: "nextflow.config, train_scanvi.py"},
  {lit: "--unknown_label", grp: "scANVI", m: "scANVI's unlabelled category.", def: CONFIG.unknown, sets: ["tsc"], src: "nextflow.config"},
  {lit: "--scanvi_query_max_epochs", grp: "scANVI", m: "Epochs of query-mapping training, per query.", def: String(CONFIG.queryEpochs), sets: ["asc"], src: "nextflow.config, annotate_scanvi.py"},
  {lit: "--scanvi_query_check_val_every_n_epoch", grp: "scANVI", m: "Validation interval during query mapping.", def: String(CONFIG.checkVal), sets: ["asc"], src: "nextflow.config"},
  {lit: "--scanvi_query_plan_weight_decay", grp: "scANVI", m: "Weight decay during query mapping.", def: "0.0", sets: ["asc"], src: "nextflow.config"},
  {lit: "--scvi_n_latent", grp: "scANVI", m: "scVI latent dimensions; unset uses the scvi-tools default (10). Siblings: `--scvi_n_hidden`, `--scvi_n_layers`, `--scvi_dropout_rate`, …",
   def: "null", sets: ["tsc"], src: "nextflow.config, examples/autoannotate.params.yml"},
  {lit: "--scvi_train_max_epochs", grp: "scANVI", m: "scVI training epochs; unset uses the scvi-tools heuristic. Siblings: `--scvi_train_*`, `--scanvi_train_*`, `--scanvi_query_*`.",
   def: "null", sets: ["tsc"], src: "nextflow.config"},
  {lit: "--scanvi_obs_col", grp: "Merge", m: "Name of the scANVI label column in the outputs.", def: CONFIG.scanviObs, sets: ["asc"], uses: MERGE_ONLY, src: "nextflow.config"},
  {lit: "--scanvi_score_col", grp: "Merge", m: "Name of the scANVI confidence column in the outputs.", def: CONFIG.scanviScore, sets: ["asc"], uses: MERGE_ONLY, src: "nextflow.config"},
  {lit: "--panhumanpy_feature_names_col", grp: "PanHumanPy", m: "Query `var` column with gene symbols, when `var_names` aren't symbols.", def: "\"\"", sets: ["aph"], uses: ["vq"], src: "nextflow.config, annotate_panhumanpy.py"},
  {lit: "--merge_annotations", grp: "Merge", m: "Write predictions back into the query and build the cluster summary and markers.",
   def: "true (default) · false (ANNOTATE_WITH_MODELS)", vals: "true · false", sets: ["merge"], uses: ["vq"], src: "main.nf",
   more: "Off keeps just the prediction tables, and `--query_cluster_col` is no longer required. On a 66 GB query the merge has taken over 12 hours and ~190 GB."},
  {lit: "--query_cluster_col", grp: "Merge", m: "Query `obs` column of clusters, used for the summary and markers. Only the merge reads it.", def: CONFIG.cluster, sets: ["merge"], uses: ["vq"], src: "nextflow.config"},
  {lit: "--compute_missing_clusters", grp: "Merge", m: "Run Leiden in the merge step if the cluster column is missing.", def: "false", sets: ["merge"], uses: ["vq"], src: "nextflow.config, merge_annotations.py"},
  {lit: "--marker_genes_n_top", grp: "Merge", m: "Marker genes reported per cluster.", def: String(CONFIG.nTop), sets: ["merge"], src: "nextflow.config"},
  {lit: "--marker_genes_method", grp: "Merge", m: "Test used to rank marker genes.", def: CONFIG.method, vals: "wilcoxon · t-test", sets: ["merge"], src: "nextflow.config"},
  {lit: "--marker_dotplot", grp: "Merge", m: "Write a marker dotplot PNG (needs ≥ 2 clusters).", def: "true", sets: ["merge"], src: "nextflow.config"},
  {lit: "--marker_dotplot_n_top", grp: "Merge", m: "Markers per cluster in the dotplot.", def: String(CONFIG.dotTop), sets: ["merge"], src: "nextflow.config"},
]);

add("column", [
  {lit: "celltypist_predicted_label", slot: "obs", m: "CellTypist's own label for each cell, before majority voting.", sets: ["act"], uses: MERGE_ONLY, src: "annotate_celltypist.py"},
  {lit: "celltypist_majority_voting", slot: "obs", m: "CellTypist label after majority voting within sub-clusters.", sets: ["act"], uses: MERGE_ONLY, src: "annotate_celltypist.py"},
  {lit: "celltypist_confidence", slot: "obs", m: "Probability of the majority-voting label (row maximum if that label has no column).", sets: ["act"], uses: MERGE_ONLY, src: "annotate_celltypist.py"},
  {lit: "scanvi_label", slot: "obs", m: "scANVI predicted label; renamed by `--scanvi_obs_col`.", sets: ["asc"], uses: MERGE_ONLY, src: "annotate_scanvi.py"},
  {lit: "scanvi_confidence", slot: "obs", m: "Maximum scANVI class probability; renamed by `--scanvi_score_col`.", sets: ["asc"], uses: MERGE_ONLY, src: "annotate_scanvi.py"},
  {lit: "panhumanpy_full_hierarchical_label", slot: "obs", m: "Azimuth's full label hierarchy.", sets: ["aph"], uses: MERGE_ONLY, src: "annotate_panhumanpy.py"},
  {lit: "panhumanpy_level_zero_label", slot: "obs", m: "Azimuth's broadest label.", sets: ["aph"], uses: MERGE_ONLY, src: "annotate_panhumanpy.py"},
  {lit: "panhumanpy_final_level_label", slot: "obs", m: "Azimuth's final-level label.", sets: ["aph"], uses: MERGE_ONLY, src: "annotate_panhumanpy.py"},
  {lit: "panhumanpy_confidence", slot: "obs", m: "Softmax probability of the final-level label.", sets: ["aph"], uses: MERGE_ONLY, src: "annotate_panhumanpy.py"},
  {lit: "panhumanpy_azimuth_broad", slot: "obs", m: "Refined label from `azimuth_refine()`, when returned; also `_medium` and `_fine`.", also: "azimuth_medium azimuth_fine", sets: ["aph"], uses: MERGE_ONLY, src: "annotate_panhumanpy.py"},
  {lit: "X_scanvi", slot: "obsm", m: "scANVI latent representation of the query.", also: "X_scvi latent", sets: ["asc"], uses: MERGE_ONLY, src: "annotate_scanvi.py"},
  {lit: "X_scvi", slot: "obsm", m: "A copy of `X_scanvi` under the key scVI-based tools expect.", sets: ["asc"], uses: MERGE_ONLY, src: "annotate_scanvi.py"},
  {lit: "celltypist_scanvi_agree", slot: "obs", m: "True when both labels exist and `celltypist_majority_voting` equals the scANVI label.", sets: ["merge"], src: "merge_annotations.py",
   warn: "Only when both celltypist and scanvi ran."},
  {lit: "celltypist_scanvi_cluster_agreement_fraction", slot: "obs + summary", m: "Share of the cluster's cells where the two agree.", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "celltypist_majority_top_label", slot: "cluster summary", m: "Most common CellTypist label in the cluster; with `_top_fraction` its share of labelled cells.", also: "top_fraction", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "scanvi_top_label", slot: "cluster summary", m: "Most common scANVI label in the cluster; with `scanvi_top_fraction`.", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "panhumanpy_top_label", slot: "cluster summary", m: "Most common Azimuth final-level label in the cluster; with `panhumanpy_top_fraction`.", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "celltypist_scanvi_cluster_modal_match", slot: "cluster summary", m: "Whether the two tools' most common labels in the cluster match.", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "n_cells", slot: "cluster summary", m: "Cells in the cluster.", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "tool", slot: "model sheet", m: "`celltypist`, `scanvi` or `panhumanpy`.", sets: ["sheet"], src: "main.nf"},
  {lit: "model", slot: "model sheet", m: "The `.pkl` file or `scanvi_model` directory; empty for panhumanpy.", sets: ["sheet"], src: "main.nf"},
  {lit: "model_id", slot: "model sheet", m: "Names the pair's output folder; defaults to the model's file name. Set it when two models share a sheet.", sets: ["sheet"], src: "main.nf"},
]);

add("file", [
  {lit: "reference_manifest.json", m: "Reference checks' results: gene ID type, cell counts, filter.", sets: ["vref"], uses: ["vq", "tct", "tsc"], src: "validate_reference.py"},
  {lit: "reference_genes.txt", m: "Every reference gene; what query coverage is measured against.", sets: ["vref"], uses: ["vq"], src: "validate_reference.py"},
  {lit: "celltypist_model.pkl", m: "The trained CellTypist model, plus `celltypist_model_metadata.json`.", sets: ["tct"], uses: ["act"], src: "train_celltypist.py"},
  {lit: "scanvi_model/", m: "The trained scANVI model and its `scanvi_model_metadata.json`; reusable with `--scanvi_model_dir`.", sets: ["tsc"], uses: ["asc"], src: "train_scanvi.py"},
  {lit: "scvi_model/", m: "The scVI model scANVI was built from; reusable with `--scvi_reference_model_dir`.", sets: ["tsc"], src: "train_scanvi.py"},
  {lit: "<sample_id>.query_manifest.json", m: "The query's checks: gene and cell counts, reference coverage.", sets: ["vq"], src: "validate_query.py"},
  {lit: "<project_tag>.<sample_id>.celltypist_predictions.csv", m: "CellTypist's per-cell table, always published.", sets: ["act"], uses: MERGE_ONLY, src: "main.nf publishDir"},
  {lit: "<project_tag>.<sample_id>.scanvi_predictions.csv", m: "scANVI's per-cell labels and confidence.", sets: ["asc"], uses: MERGE_ONLY, src: "main.nf publishDir"},
  {lit: "<project_tag>.<sample_id>.scanvi_latent.h5ad", m: "The scANVI latent space, merged into `obsm`.", sets: ["asc"], uses: MERGE_ONLY, src: "annotate_scanvi.py"},
  {lit: "<project_tag>.<sample_id>.panhumanpy_predictions.csv", m: "Azimuth's per-cell table.", sets: ["aph"], uses: MERGE_ONLY, src: "main.nf publishDir"},
  {lit: "<project_tag>.<sample_id>.annotated.h5ad", m: "The query with every tool's columns in `obs` and the latent in `obsm`.", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "<project_tag>.<sample_id>.cluster_annotation_summary.csv", m: "One row per cluster: top labels, shares, agreement.", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "<project_tag>.<sample_id>.cluster_marker_genes.tsv", m: "Ranked marker genes per cluster.", sets: ["merge"], src: "merge_annotations.py"},
  {lit: "<project_tag>.<sample_id>.cluster_marker_dotplot.png", m: "Dotplot of the top markers; needs ≥ 2 clusters.", sets: ["merge"], src: "merge_annotations.py"},
]);

add("process", [
  {lit: "VALIDATE_REFERENCE", m: "Checks the reference's columns, IDs and filter; records its genes.", sets: ["vref"], res: "1 CPU · 4 GB × attempt", src: "main.nf, validate_reference.py"},
  {lit: "VALIDATE_QUERY", m: "Checks each query's matrix and columns; measures reference coverage.", sets: ["vq"], res: "1 CPU · 4 GB × attempt", src: "main.nf, validate_query.py"},
  {lit: "CELLTYPIST_TRAIN_MODEL", m: "Trains CellTypist on the reference.", sets: ["tct"], res: "4 CPUs · 64 GB × attempt", src: "main.nf, train_celltypist.py"},
  {lit: "SCANVI_TRAIN_MODEL", m: "Trains scVI, then scANVI with the labels.", sets: ["tsc"], res: "1 CPU + GPU · 32 GB × attempt · gpu queue", src: "main.nf, train_scanvi.py"},
  {lit: "CELLTYPIST_ANNOTATE", m: "Predicts and majority-votes CellTypist labels for a query.", sets: ["act"], res: "1 CPU · max(16, 5 × input GB ↑8) GB × attempt", src: "main.nf, annotate_celltypist.py"},
  {lit: "SCANVI_ANNOTATE", m: "Maps a query onto the scANVI model and predicts labels.", sets: ["asc"], res: "1 CPU + GPU · max(64, 2 × input GB ↑8) GB × attempt", src: "main.nf, annotate_scanvi.py"},
  {lit: "PANHUMANPY_ANNOTATE", m: "Runs Pan-Human Azimuth on a query, no reference.", sets: ["aph"], res: "1 CPU · max(16, 2 × input GB ↑8) GB × attempt", src: "main.nf, annotate_panhumanpy.py"},
  {lit: "MERGE_ANNOTATIONS", m: "Writes predictions into the query; cluster summary and markers.", sets: ["merge"], res: "1 CPU · max(16, 2 × input GB ↑8) GB × attempt", src: "main.nf, merge_annotations.py"},
]);
}
