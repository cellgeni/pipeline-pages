# nf-autoannotate page

## 2026-12-17 · framework 1.0.1

- **Favicon redrawn for a browser tab** (design.md §11, Favicon): the solid query dot branching to three label tags, with thicker lines, made for 16 px. It switches to the dark colours in a dark browser.

## 2026-12-07 · framework 1.0.0

- **New colours:** moss (#536521 / dark #b4c67a), with the shared ochre gold, picked from rendered options; the old pair was too close to nf-larry's violet. The favicon follows.
- **A shorter map:** the core's compact vertical map (38 px cards, rows 64 apart); the small inputs in the
  Validate query and annotate cards sit under the process line: 874 → 794 px.
- **No tagline:** the italic motto under the subtitle is gone from the hero, and `tagline` from `page.json`.

## 2026-12-04 · describes nf-autoannotate, branch main (d45b048), container autoannotate-0.1.0 · framework 1.0.0

Moved to the vertical map and the new What you get:

- **New logo:** one cell with three labels on strings, one per tool, none forced to agree,
  chosen from rendered options. It replaces the cells → box → tagged cell motif in the header, the hero,
  the section dividers, the favicon and the homepage card.
- **Output names:** What you get shows example names (`sample1/my_run.sample1.annotated.h5ad`, the same query
  as the peeks), with a key above the tree: `my_run` is `--project_tag`, `sample1` a query's sample ID. Elsewhere
  the placeholders are `<project_tag>` and `<sample_id>`, not `<tag>` and `<id>`.
- **Run it:** Validate query's lines to the three tools are a lighter purple on the step map.
- **Map:** steps top to bottom on two lanes. The reference's side (validate it, train the models) runs down
  the left, the query's down the right, and each tool annotates under its own model, PanHumanPy on its own.
  `reference.h5ad` and `query.h5ad` sit side by side above their lanes. The query reaches the three tools
  down the side of its lane; the reference's line to scANVI crosses it once.
- **Small inputs in their cards:** `--celltypist_model` in CellTypist's, `--scanvi_model_dir` in scANVI's
  (the step that reads each), `--model_sheet` in Validate query's, dashed (`ANNOTATE_WITH_MODELS` only).
  The single "pretrained models" file is gone; both chips open its format view. Run it lights each chip
  only when its model is given.
- **What you get** shows what each file looks like: the annotated object (keys, dtypes and example values
  in `adata.obs`), the cluster summary, marker genes and every tool's predictions as tables, the marker
  dotplot with its parts explained, the two JSON manifests and CellTypist's metadata, and the model
  folders' contents. There is no reference run yet, so the keys, columns and dtypes come from the scripts
  and the values, labels and cell IDs are made up (and say so).
- **Added:** the model folders also hold the reference they trained on (`adata.h5ad`, the training
  genes only), so they are about as large as that; the marker table is empty, header only, with one
  cluster.

## 2026-12-02 · describes nf-autoannotate, branch main (d45b048), container autoannotate-0.1.0 · framework 1.0.0

Rebuilt with 1.0.0: breadcrumb home, outputs tree, stronger lit-path fade, smaller arrowheads. No content change; the "You get" rule moved from `ext.css` into the core.

## 2026-12-02 · describes nf-autoannotate, branch main (d45b048), container autoannotate-0.1.0 · framework 0.4.0

Moved onto the shared core from the hand-built page of 2026-11, and brought up to the current rules:

- **Map:** step numbers on the boxes and lit-path tabs. The tour now follows the map (validate reference,
  validate query, then training), and the three annotation tools are a step each (one box, one step), so
  there are 8 steps. The model sheet's dashed wire is drawn on the tour map.
- **New:** input views for the reference, the queries, the model sheet and pretrained models, each with its
  own scene; folded files and resources; a glossary; What you get with every output's columns, read from
  `scripts/`.
- **Run it** comes after What you get. Its copy of the map is gone (§4); the step chips follow `--tools`,
  pretrained models and `--merge_annotations` instead.
- The resources table is gone: each step's resources are under "Files and resources" and in Find anything.
- **Corrected:** `--tools` is not an error with `ANNOTATE_WITH_MODELS` (it isn't read); a scANVI model folder
  without `scanvi_model_metadata.json` is read through the scvi-tools registry.
- Colours unchanged until the colour re-pick (too close to nf-larry's violet). The Docs button appears once
  the pipeline has a docs site (`docs` in `page.json`).
