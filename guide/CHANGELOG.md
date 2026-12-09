# pipeline-pages page

## 2026-12-09 · describes the pipeline-page framework 1.0.0 and the pipeline-pages skill · framework 1.0.0

- **New page:** how the guides are made, in their own format. A six-step tour (read the pipeline, ask, write
  the page folder, build, pick the logo and colours, check), the two inputs (a pipeline's repository, the
  framework's core) and What you get (the built page, the homepage, the page folder's files, with excerpts
  from nf-scautoqc). Shorter than a pipeline page: no Run it, no explorers, no Find anything.
- **What a page holds:** a section after the tour: the core every page has (map and tour, inputs, What you get,
  Run it), then four sections pipelines got for what they needed explaining, each linking to its page (Which mode
  do I need?, nf-demultiplex-matfet; explainers, nf-scautoqc; measured evidence, nf-larry; Find anything,
  nf-autoannotate). The Ask step now says the page's own sections are decided there.
- **Moved to the skill repo** (`cellgeni/pipeline-pages`, `guide/`), published as its Pages site's front page.
  It now describes the standalone page first: the folder `docs-page/<pipeline>/` beside the pipeline and the one
  file built from it; "You run" adds the CellGenIT path (a clone of `cellgeni/pipelines`, a pull request); the
  plugin commands use `cellgeni/pipeline-pages` and `pipeline-pages@cellgeni`; the zip comes from the latest
  release. No breadcrumb: it isn't in a site. The homepage card example is gone with the homepage.
- **Identity:** graphite (#424956 / dark #c3c9d3) with the shared ochre gold; the logo is lines of code beside
  a page with a three-step map on it.
- Not on the homepage's pipeline cards (`"listed": false`); the homepage links to it from "Write a guide", with a pill.
- **Any AI agent, not only Claude:** "Agent skill", and the agent reads, asks and writes; the zip is for claude.ai
  and any other agent that reads Agent Skills.
  "You run" says Codex, ChatGPT and Antigravity install it as a plugin too.
