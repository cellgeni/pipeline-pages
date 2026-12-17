# nf-scautoqc page

## 2026-12-17 · framework 1.0.1

- **Favicon redrawn for a browser tab** (design.md §11, Favicon): the funnel as one solid teal shape under three dots, one per cell colour, made for 16 px. It switches to the dark colours in a dark browser.

## 2026-12-09 · describes nf-scautoqc 26-343, branch main (12e348d), container 26-177 · framework 1.0.0

- **Integration sheet:** `--integration_sheet` sits in the Integrate card, like the other optional files, and
  opens its format: the six columns and `example_integration_sheet.csv`. The Integrate step, What you get
  (`6_integration/<name>/`), Run it and Find anything describe several objects from one pooled object.
- **`EMBED`:** `--batch_key none`, or a sheet row with no batch key, gives PCA, neighbours and UMAP on a CPU
  instead of scVI (`X_pca`, `uns['integration_params']`). Without a batch key or a sheet the run stops at the
  start; the builder greys `--batch_key` out when a sheet is ticked.
- **Renamed in the pipeline:** process names are uppercase (`GATHER_MATRICES`, `RUN_QC`, …) on the map and
  everywhere else, with a warning about `withName:` and `-resume`; `--gather_mode starsolo` is now
  `intersection` (the old name still works).
- **Gather:** `--keep_genes all | filtered | <file>` (for 10x Flex probe sets); with CellBender the `raw`
  layer comes from the raw matrix in both gather modes; Cell Ranger `multi` per-sample folders
  (`outs/per_sample_outs/<id>/`), also under `--cr_prefix` in subset mode.
- **Smaller:** Automatic QC drops zero-count cells first; pooling joins on gene IDs; `only_integrate` names
  each object's outputs after its file; Find doublets runs on every sample (the guide still said it stopped
  under 20 % of genes); Run it says to use Nextflow 24.04 to 25.10.
- **Even cards:** the side lane is 8 px wider (`laneW: 284`), so `--limits_csv` fits beside `SUBSET_OBJECT`
  and the first row (Gather matrices, Manual subset) is no longer taller than the others.

## 2026-12-07 · framework 1.0.0

- **A shorter map:** the core's compact vertical map (38 px cards, rows 64 apart), with this page at `rowH: 70`
  so the two lines turning under Pool samples clear its tab: 956 → 904 px.
- **No tagline:** the italic motto under the subtitle is gone from the hero, and `tagline` from `page.json`.
- **Hero logo:** `ext.css` no longer repeats the core's old logo size, so the logo follows the core's tighter hero.

## 2026-12-04 · describes nf-scautoqc, branch main, container 26-177 (2026-11) · framework 1.0.0

- **Vertical map.** Steps run top to bottom with their numbers on the line. Find doublets has its own lane
  beside pooling, so the line forks after Automatic QC and merges at Finalize (they run at the same time);
  subset mode's steps sit in that lane too. The optional files (`--metrics_csv`, `--limits_csv`,
  `--metadata`) sit in the card of the step that reads them.
- The tour heading says six steps (subset mode's two are extra); the two cutoff files' scenes hold every row.
- **One "Inside the pipeline" section** holds the three explainers as topics (how each cutoff is drawn, how
  clusters vote, which genes scVI learns from); Automatic QC and Integrate link to theirs.
- **New deep dives:** "Where the GMM draws each cutoff" (`--gmm_cutoff inner` / `outer`, from
  `sctk.fit_gaussian`: the mixture's density, the 0.05 line, the nearest dip or the furthest edge, the 10 %
  fallback) and "Which genes scVI learns from" (`--hvg_strategy`, from `bin/integration.py`: per-group top
  genes and their union, or one ranking where the cells-vs-nuclei gap counts). Both simulated and computed
  with those rules.
- **Subset mode is two steps, S1 and S2** (Manual subset, Finalize basic), after the default run's six, so
  they are no longer numbered 7. Finalize (basic) has its own text and scene, read from
  `bin/finalize_qc_basic.py`.
- **Corrected:** `scautoqc_integrated.h5ad` does not keep stringent doublets. With `--from_scautoqc true`
  (the default), `bin/integration.py` writes only the cells it trained on, so `stringent_doublet` is
  `False` for every cell there. The page said they were flagged, not removed. The output's text, its
  values table (now `doublet`), the Integrate step and the index entry say so now.
- **Peeks** in What you get, from an example run (8 samples, STARsolo + CellBender, `--qc_mode multires`):
  its keys and columns, with dtypes and made-up values, counts and sample names. The four h5ad objects as
  Python prints them, with `adata.obs` / `adata.var` views; `sample_passqc_df.csv`, `qc_thresholds.csv` and
  a Scrublet table as data frames. The CellTypist columns of that run are left out: they come only with
  `--celltypist_model` (empty by default), as the peek says. The integrated object's extra keys are read
  from `bin/integration.py` (that run didn't integrate).
- **Plots drawn again:** the two overall plots and scVI's training curve (as `bin/finalize_qc.py` and
  `bin/integration.py` draw them, unlabelled axes explained), and the six per-sample plots every run makes
  (`metric_vfig`, `metric_ufig`, `good_sfig`, `default_sfig`, `auto_sfig`, `cluster_ufig`), from one
  simulated sample, with the panels, pairs and colourings of `bin/qc.py`. In `original` mode
  `pass_auto_filter` is copied from the cluster call, so `auto_sfig` matches `good_sfig`; the page says so.
- The QC modes explorer uses the core's `pdExplorer`; it looks and behaves as before. `6_models/` says the
  pickles are written with `joblib`.

## 2026-12-02 · describes nf-scautoqc, branch main, container 26-177 (2026-11) · framework 0.4.0

Rebuilt with 0.4.0. No content change; the command builder's columns are laid out by the new rule.

## 2026-12-02 · describes nf-scautoqc, branch main, container 26-177 (2026-11) · framework 0.3.0

Moved onto the shared core, with the same content as the hand-built page of 2026-11. The input setup switch
and the QC modes explorer are in `ext.js`. Changes from the framework: the footer stamp, and glossary terms
are no longer underlined inside tables. The Docs button appears once the pipeline has a docs site
(`docs` in `page.json`).
