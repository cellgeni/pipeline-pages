# Pipeline pages

A pipeline gets one interactive web page that explains it: what it does, step by step, what it produces and
how to run it. Every page is built by this framework, so every page looks and works the same way and readers
always know where to look. The CellGenIT pipelines' pages are the first; the worked examples in `examples/`
are copies of four of them.

A page is a single HTML file. It needs no server and works offline.

## What a page shows

Sections always come in this order. A page leaves out the ones its pipeline doesn't need.

1. **Introduction.** What the pipeline is for, a four-panel picture of what happens to the data, and what
   you give it, how you run it and what you get back.
2. **Which mode?** Only for pipelines with modes for different kinds of data: which one fits yours.
3. **The tour.** A map of every step beside a step-by-step explanation. It opens on the whole pipeline;
   click a step, or an input file to see its format, or go through the steps with Next.
4. **What you get.** Every output file and folder. Pick one to see what it holds, which step makes it, and
   what it looks like when you open it.
5. **Run it.** Pick how much of the pipeline to run, see which steps that runs, tick the options you need
   and copy the command.
6. **Inside the pipeline.** Short interactive explainers for the settings whose effect isn't obvious from
   their name.
7. **Find anything.** Every option, listed under the step that reads it, with a search that also finds
   output columns, files and steps.

## What you can trust

- **Every value comes from the pipeline's own code**: options, defaults, file names, columns, resources.
  Each page says which version of the pipeline it describes, in its footer and its `CHANGELOG.md`.
- **Example data is made up and says so.** The examples in What you get and Inside the pipeline show the
  shape of real outputs with invented numbers and sample names, so no one's data ends up on a page.

## Making or updating a page

The easiest way is to ask an AI agent with the **pipeline-pages** skill (in this repository). It
reads the pipeline, asks you about it in small rounds, builds the page and checks it in light and dark
mode. You review the page in the browser and ask for changes. On its own the page is one file in a folder
you pick; in a site (a `site.json` beside `pages/`, like CellGenIT's) it joins the site's homepage.

## Looking at the pages

One page, from anywhere:

```bash
python3 framework/build.py examples/nf-scautoqc -o dist/nf-scautoqc.html
```

A site, from its top folder (the CellGenIT site keeps this framework in `pipeline-pages/`):

```bash
python3 pipeline-pages/framework/build.py --site .     # every page under pages/, then the homepage
```

Then `python3 -m http.server 8766 -d dist` and open <http://localhost:8766/>.

## Where things are

| | |
|---|---|
| [`design.md`](design.md) | The rules: what goes on a page and why |
| [`PAGE-API.md`](PAGE-API.md) | The technical reference, for building or changing a page by hand |
| [`CHANGELOG.md`](CHANGELOG.md) | What changed in the framework, version by version |
| `../pages/<pipeline>/` | One folder per page, each with its own `CHANGELOG.md` |

## Versions

The framework is at **1.0.1**. From 1.0.0, a new major version means pages need
editing (the changelog says how), a minor version adds something optional, and a patch fixes something.

## Publishing

A page is published on GitHub Pages only when its `page.json` says `"public": true`. In CellGenIT mode a new
guide's pull request sets it, so merging the guide publishes it.
