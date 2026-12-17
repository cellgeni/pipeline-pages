# nf-demultiplex-matfet page

## 2026-12-17 · framework 1.0.1

- **Favicon redrawn for a browser tab** (design.md §11, Favicon): six bigger berry cells, the divider and one hollow gold cell, made for 16 px. It switches to the dark colours in a dark browser.

## 2026-12-07 · describes nf-demultiplex-matfet, branch main (3832e4b) · framework 1.0.0

Moved to the vertical map, given peeks in What you get, and checked against `main` (3832e4b), where fetal mode is
merged and the farm paths moved into the sanger profile. The steps say the same as before.

- **New colours:** berry (#983a5c / dark #e59bb5), with the shared ochre gold, picked from rendered options; the old pair was too close to nf-scautoqc's teal (it still had the framework's default). The favicon follows.
- **Peeks:** every output, in both modes, shows what it holds: tables with their columns in the order the scripts
  write them (`split_by_library.py`, `label_clusters.py`, `composition_gate.py`, `aggregate_markers.py`,
  `fetal_score.py`, `fetal_summary.py`, `souporcell_distance.py`), folders as file lists, and the two reports as
  their sections. There is no real run to read, so every value, barcode and count is made up, and each peek says
  so. Example names: `group1`, `lib1`, batch `group1_b1`. New entries: the gate, cluster labels, marker summary,
  discovery and matrix records, and `pipeline_info/` in fetal mode too.
- **Reference files:** they have no defaults any more; `-profile sanger` sets the farm copies. `--soc_fasta` is
  read in fetal mode too, for the Souporcell check (not with `--fetal_souporcell off`), and `--container` is new.
  The format view, the map card and Run it (`--soc_fasta`, `--container`) say so.

- **One map per mode:** the mode bar switches between them, and each shows only its own steps, top to bottom.
  Pregnancy runs down one line: Souporcell, the group matrix, discovery, the gate, the markers, the labels, then the
  per-library labels and the report. Fetal mode's main line runs XIST/Y counts and the pileup into scoring, the
  summary and the report; the Souporcell check and the cross-library comparison take the side lane.
- **Fetal tour in map order:** the Souporcell check is still step 1, but the cross-library comparison is now its own
  step (4), after scoring, so the numbers run top to bottom. The Pile up step lists XIST/Y counts first, as drawn.
- **Inputs:** the samplesheet and the reference files sit side by side; their rows follow the mode
  (`cellsnp_dir`, and `--soc_fasta` and `--marker_panel`, marked for the other mode).
- **Lines:** the pregnancy steps join in order (the gate leads to the markers, since only `two_profiles` lets them
  run); the custom wire route and the chevrons are gone. The legend drops "only in the other mode" and "next step".
- **No tagline:** the italic motto under the subtitle is gone from the hero, and `tagline` from `page.json`.

## 2026-12-02 · describes nf-demultiplex-matfet, branch fetal-mode (2026-11) · framework 1.0.0

Rebuilt with 1.0.0: breadcrumb home, outputs tree, stronger lit-path fade, smaller arrowheads. No content change.

## 2026-12-02 · describes nf-demultiplex-matfet, branch fetal-mode (2026-11) · framework 0.4.0

Rebuilt with 0.4.0. No content change; the command builder's columns are laid out by the new rule.

## 2026-12-02 · describes nf-demultiplex-matfet, branch fetal-mode (2026-11) · framework 0.3.0

Moved onto the shared core, with the same content as the 2026-11 artifact. Changes from the framework: the
footer stamp, the map chips' width rule, and the open-book icon for the Method link. The colours are still
the framework defaults until the colour re-pick. The Docs button appears once the pipeline has a docs site
(`docs` in `page.json`).
