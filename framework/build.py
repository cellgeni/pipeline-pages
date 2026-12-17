#!/usr/bin/env python3
"""Build a pipeline page: the framework core + one page folder -> one self-contained HTML file.

    python3 framework/build.py pages/nf-scautoqc            # -> <site>/dist/nf-scautoqc.html in a site, else ./dist/
    python3 framework/build.py pages/nf-scautoqc -o x.html
    python3 framework/build.py --site .                      # a site: every folder under pages/, plus its homepage
    python3 framework/build.py --site . --public -o _site    # what GitHub Pages publishes: public pages only

A site is a folder with a site.json beside pages/ (see PAGE-API.md); a page folder anywhere else is built on its own.

A page folder holds page.json, body.html, scenes.js, content.js and optionally ext.css / ext.js
(see framework/PAGE-API.md). Standard library only, Python 3.8+.
"""
import argparse, base64, json, re, shutil, subprocess, sys
from pathlib import Path
from urllib.parse import quote

FW = Path(__file__).resolve().parent
SRC = FW / "src"
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600'
         '&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">')
COLOR_KEYS = ["accent", "accent-2", "accent-soft", "gold", "gold-soft", "subj", "subj-2", "subj-soft"]
REQUIRED_PAGE = ["id", "name", "repo", "description"]
TOP_DECL = re.compile(r"^(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)", re.M)


class BuildError(Exception):
    pass


def read(p, required=True):
    p = Path(p)
    if not p.exists():
        if required:
            raise BuildError(f"missing {p}")
        return ""
    return p.read_text(encoding="utf-8")


def tokens(colors):
    """The tool's colour pair (and optional subject colour) for both themes."""
    def block(d):
        bad = [k for k in d if k not in COLOR_KEYS]
        if bad:
            raise BuildError(f"page.json colors: only {', '.join(COLOR_KEYS)} may be set (got {', '.join(bad)})")
        return " ".join(f"--{k}: {v};" for k, v in d.items())
    light, dark = block(colors.get("light", {})), block(colors.get("dark", {}))
    css = "/* the tool's own colours, from page.json */\n"
    if light:
        css += f":root {{ {light} }}\n"
    if dark:
        css += (f'@media (prefers-color-scheme: dark) {{ :root:not([data-theme="light"]) {{ {dark} }} }}\n'
                f':root[data-theme="dark"] {{ {dark} }}\n')
    return css


def check_names(parts, allowed):
    """A page may not redeclare a top-level name the core or another file declares: in one script that is a
    SyntaxError (const) or a silent override (function). Declare deliberate overrides in page.json "overrides"."""
    seen, errors = {}, []
    for label, code in parts:
        for name in TOP_DECL.findall(code):
            if name in seen and seen[name] != label and name not in allowed:
                errors.append(f"  {name}: declared in {seen[name]} and {label}")
            seen.setdefault(name, label)
    if errors:
        raise BuildError("duplicate top-level names (rename the page's, or list it in page.json \"overrides\"):\n" + "\n".join(errors))


MIME = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml"}


def asset_path(page_dir, asset):
    src = page_dir / asset["src"]
    if not src.is_file():
        raise BuildError(f"{page_dir.name}/page.json: asset {asset['src']} not found")
    return src


def inline_assets(page_dir, page):
    """page.json assets with "inline": true, as data URIs keyed by their `as` name (PD_ASSETS)."""
    out = {}
    for asset in page.get("assets", []):
        if asset.get("inline"):
            src = asset_path(page_dir, asset)
            mime = MIME.get(src.suffix.lower())
            if not mime:
                raise BuildError(f"{page_dir.name}/page.json: can't inline {asset['src']} (an image: {', '.join(MIME)})")
            out[asset["as"]] = f"data:{mime};base64," + base64.b64encode(src.read_bytes()).decode()
    return out


SITE_KEYS = {"name", "home", "team", "homepage", "pr"}


def read_site(root):
    """A site's site.json, checked."""
    site = json.loads(read(Path(root) / "site.json"))
    bad = sorted(set(site) - SITE_KEYS)
    if bad:
        raise BuildError(f"site.json: unknown key {', '.join(bad)} (allowed: {', '.join(sorted(SITE_KEYS))})")
    if "home" in site and not (isinstance(site["home"], dict) and site["home"].get("name")):
        raise BuildError('site.json: "home" is {"href", "name"}')
    if "icon" in site.get("home", {}) and not str(site["home"]["icon"]).lstrip().startswith("<svg"):
        raise BuildError('site.json: "home.icon" is an SVG string, "<svg …>…</svg>"')
    return site


def site_of(page_dir):
    """The site a page belongs to: (its folder, its site.json) when there is a site.json two levels up
    (<site>/pages/<id>/), else (None, {}): a page on its own. The site gives every page its breadcrumb home and
    footer team; a page's own page.json wins."""
    root = page_dir.parent.parent
    in_site = page_dir.parent.name == "pages" and (root / "site.json").exists()   # only <site>/pages/<id>/, not any folder two up
    return (root, read_site(root)) if in_site else (None, {})


def favicon_warnings(svg):
    """What a favicon breaks of design.md §11's checkable rules: drawn for 16 px in a 32×32 viewBox, nothing
    thinner than 1 px, colours that follow a dark tab bar. Whether it reads, and stands apart from the
    site's others, only a look at real size can tell."""
    out = []
    if not re.search(r"""viewBox=['"]0 0 32 32['"]""", svg):
        out.append("its viewBox isn't 0 0 32 32 (2 units = 1 px at 16 px)")
    thin = [w for w in re.findall(r"stroke-width[=:]['\"]?([\d.]+)", svg) if float(w) < 1.8]
    if thin:
        out.append(f"a stroke under 1.8 units ({', '.join(sorted(set(thin)))}): under 1 px at 16 px")
    small = [r for r in re.findall(r"""\br=['"]([\d.]+)""", svg) if float(r) < 2.5]
    if small:
        out.append(f"a dot under r 2.5 ({', '.join(sorted(set(small)))}): it blurs at 16 px")
    if "prefers-color-scheme" not in svg:
        out.append("no dark colours (@media (prefers-color-scheme:dark) in an SVG <style>)")
    if "currentColor" in svg:
        out.append("currentColor: a favicon has no page around it, so it is black")
    return out


def build(page_dir, out=None):
    page_dir = Path(page_dir).resolve()
    page = json.loads(read(page_dir / "page.json"))
    root, site = site_of(page_dir)
    missing = [k for k in REQUIRED_PAGE if not page.get(k)]
    if missing:
        raise BuildError(f"{page_dir.name}/page.json is missing: {', '.join(missing)}")
    version = read(FW / "VERSION").strip()
    body = read(page_dir / "body.html")
    for slot in re.findall(r'data-pd="([^"]*)"', body):
        if slot not in {"which", "tour", "outputs", "run", "find", "inside"} and not re.fullmatch(r"explorer:[A-Za-z]\w*", slot):
            raise BuildError(f'body.html: unknown slot data-pd="{slot}"')
        if slot.startswith("explorer:") and f'pdExplorer("{slot[9:]}"' not in read(page_dir / "ext.js", required=False):
            raise BuildError(f'body.html: slot data-pd="{slot}", but ext.js never calls pdExplorer("{slot[9:]}", …)')

    meta = {k: v for k, v in page.items() if k not in {"colors", "overrides", "favicon"}}
    for k in ("home", "team"):                                  # the site's, unless the page sets its own
        if k in site and k not in meta:
            meta[k] = site[k]
    js_parts = [
        ("framework/src/lib.js", read(SRC / "lib.js")),
        (f"{page_dir.name}/scenes.js", read(page_dir / "scenes.js")),
        (f"{page_dir.name}/content.js", read(page_dir / "content.js")),
        ("framework/src/core.js", read(SRC / "core.js")),
        (f"{page_dir.name}/ext.js", read(page_dir / "ext.js", required=False)),
    ]
    check_names(js_parts, set(page.get("overrides", [])))
    head_js = (f"const PD_VERSION = {json.dumps(version)};\n"
               f"const PAGE = {json.dumps(meta, ensure_ascii=False, indent=1)};\n"
               f"const PD_ASSETS = {json.dumps(inline_assets(page_dir, page))};\n")
    script = head_js + "\n".join(f"\n/* ═════════════ {label} ═════════════ */\n{code}" for label, code in js_parts if code)
    if "</script" in script.lower():
        raise BuildError('a script contains "</script": split it, e.g. "<\\/script>"')

    css = read(SRC / "core.css") + "\n" + tokens(page.get("colors", {}))
    ext_css = read(page_dir / "ext.css", required=False)
    if ext_css:
        css += f"\n/* ═════════════ {page_dir.name}/ext.css ═════════════ */\n" + ext_css

    favicon = page.get("favicon")
    for w in favicon_warnings(favicon) if favicon else []:
        print(f"warning: {page_dir.name}/page.json favicon: {w} (design.md §11, Favicon)", file=sys.stderr)
    icon = f'<link rel="icon" href="data:image/svg+xml,{quote(favicon, safe=" =:/,")}">\n' if favicon else ""
    describes = page.get("describes", "")
    html = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<!-- Built by framework/build.py from {page_dir.parent.name}/{page_dir.name}/: edit those files, not this one. -->
<title>{page["name"]}</title>
<meta name="description" content="{page["description"]}">
<meta name="pd-framework" content="{version}">
<meta name="pd-describes" content="{describes}">
{icon}{FONTS}
<style>
{css}
</style>
</head>
<body>
<div class="page">
<header class="top"></header>
{body.strip()}
<footer></footer>
</div>
<script>
{script}
</script>
</body>
</html>
"""
    out = Path(out) if out else (root or Path.cwd()) / "dist" / f"{page['id']}.html"   # a site builds into its own dist/
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    for asset in page.get("assets", []):                       # files shipped beside the page (inline ones are in PD_ASSETS)
        if not asset.get("inline"):
            shutil.copyfile(asset_path(page_dir, asset), out.parent / asset["as"])
    return out, page


# ───────────── The homepage: one card per page, from its page.json and its own drawings ─────────────
def page_art(page_dir):
    """The page's logo (motifGlyph() in its scenes.js), run by Node (framework/tools/page-art.mjs)."""
    try:
        r = subprocess.run(["node", str(FW / "tools" / "page-art.mjs"), str(SRC / "lib.js"), str(page_dir)],
                           capture_output=True, text=True, timeout=60)
    except FileNotFoundError:
        print("warning: node not found; the homepage cards get no logos", file=sys.stderr)
        return {}
    try:
        art = json.loads(r.stdout)
    except ValueError:
        art = {"errors": [r.stderr.strip()[:300]]}
    for e in art.get("errors", []):
        print(f"warning: {page_dir.name}: {e}", file=sys.stderr)
    return art


def css_rules(css):
    """Top-level (selectors, body) pairs; @-blocks are skipped."""
    out, i, depth, start, sel = [], 0, 0, 0, ""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    while i < len(css):
        c = css[i]
        if c == "{":
            if depth == 0:
                sel, start = css[start:i].strip(), i + 1
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                if not sel.startswith("@"):
                    out.append((sel, css[start:i].strip()))
                start = i + 1
        i += 1
    return out


def scoped_css(page_dir, cls, svg):
    """The core's and the page's rules for the classes an SVG uses, scoped to the page's card."""
    used = {c for group in re.findall(r'class="([^"]+)"', svg) for c in group.split()}
    rules = []
    for sel, body in css_rules(read(SRC / "core.css") + "\n" + read(Path(page_dir) / "ext.css", required=False)):
        keep = [p.strip() for p in sel.split(",")
                if set(re.findall(r"\.([\w-]+)", p)) & used and not re.search(r":root|motif-(mark|div)|\.brand|\.fx-|\.which|\.tour|\.map|\.node|\.scene\b", p)]
        if keep:
            rules.append(", ".join(f".{cls} {p}" for p in keep) + f" {{ {body} }}")
    return rules


def own_ids(svg, prefix):
    """Give an SVG's ids (gradients, markers, filters) the page's prefix, so several pages' logos can share a page."""
    for i in set(re.findall(r'\bid="([^"]+)"', svg)):
        svg = re.sub(rf'(id="|url\(#|href="#){re.escape(i)}(?=["\)])', rf"\g<1>{prefix}{i}", svg)
    return svg


def build_home(template, dirs):
    """Fill the homepage template's two slots: /*@HOME_CSS@*/ (the core's colour tokens, then each pipeline's
    colours and the styles its logo uses) and /*@PIPELINES@*/ (one card each). Everything comes from the pages
    themselves, so the cards can't drift."""
    if "/*@PIPELINES@*/" not in template:
        return template
    core = read(SRC / "core.css")
    tokens_css = [m.group(0) for m in re.finditer(r'(?ms)^(:root \{|@media \(prefers-color-scheme: dark\) \{ :root:not\(\[data-theme="light"\]\) \{|:root\[data-theme="dark"\] \{).*?^\}( \})?', core)][:3]
    cards, css = [], ["/* the core's colour tokens (core.css), so the cards' logos look as on their pages */", *tokens_css,
                      "/* each pipeline's colours and the styles of its logo, from page.json, core.css and ext.css (build.py) */"]
    for d in dirs:
        d = Path(d).resolve()
        page = json.loads(read(d / "page.json"))
        if page.get("listed") is False:          # a page that isn't a pipeline (the framework's own guide)
            continue
        cls = "p-" + re.sub(r"[^\w-]", "", page["id"])
        art = page_art(d)
        motif = own_ids(art.get("motif", ""), cls + "-")
        col = page.get("colors", {})
        light = " ".join(f"--{k}: {v};" for k, v in col.get("light", {}).items())
        dark = " ".join(f"--{k}: {v};" for k, v in col.get("dark", {}).items())
        if light:
            css.append(f".{cls} {{ {light} }}")
        if dark:
            css.append(f'@media (prefers-color-scheme: dark) {{ :root:not([data-theme="light"]) .{cls} {{ {dark} }} }}')
            css.append(f':root[data-theme="dark"] .{cls} {{ {dark} }}')
        css += scoped_css(d, cls, motif)
        log = read(d / "CHANGELOG.md", required=False)
        updated = (re.search(r"^## (\d{4}-\d{2}-\d{2})", log, re.M) or [None, ""])[1]
        cards.append({"id": page["id"], "cls": cls, "name": page["name"], "area": page.get("area", ""), "kind": page.get("kind", ""),
                      "sub": page.get("summary") or page.get("description", ""),
                      "page": f"{page['id']}.html", "repo": page.get("repo", ""),
                      "glyph": motif, "updated": updated})
    data = json.dumps(cards, ensure_ascii=False, indent=1).replace("</", "<\\/")
    return template.replace("/*@HOME_CSS@*/", "\n".join(css)).replace("/*@PIPELINES@*/[]", data)


def broken_links(dest, dirs, site):
    """Relative links in a published site that lead nowhere: the homepage's own links, and each page's header
    links and breadcrumb. A page that isn't public isn't there, so a link to it is broken."""
    def missing(href):
        if re.match(r"^([a-z][\w+.-]*:|#|/|\$\{)", href):          # another site, an anchor, absolute, or a template
            return False
        return not (dest / href.split("#")[0].split("?")[0]).exists()
    out = []
    home = dest / "index.html"
    if home.exists():
        out += [f"index.html → {h}" for h in re.findall(r'href="([^"]+)"', read(home)) if missing(h)]
    for d in dirs:
        page = json.loads(read(Path(d) / "page.json"))
        links = [l.get("href", "") for l in page.get("links", [])]
        h = page["home"] if "home" in page else site.get("home")
        if isinstance(h, dict):
            links.append(h.get("href", "index.html"))
        out += [f"{page['id']}.html → {x}" for x in links if x and missing(x)]
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("page", nargs="?", help="a page folder (pages/<name>)")
    ap.add_argument("-o", "--out", help="a page: the output file (default: the site's dist/<id>.html, else ./dist/<id>.html); "
                                         "a site: the output folder (default ROOT/dist)")
    ap.add_argument("--site", metavar="ROOT", help="build a site: every folder under ROOT/pages/, then its homepage")
    ap.add_argument("--public", action="store_true", help='with --site: only pages with "public": true, a homepage that '
                                                          "lists only them, and every relative link checked (for publishing)")
    a = ap.parse_args()
    if bool(a.site) == bool(a.page):
        ap.error("give a page folder (optionally with -o), or --site ROOT")
    if a.public and not a.site:
        ap.error("--public goes with --site")
    site = {}
    if a.site:
        root = Path(a.site).resolve()
        if not (root / "site.json").exists():
            ap.error(f"{root} has no site.json, so it isn't a site (see PAGE-API.md); build its pages one by one")
        try:
            site = read_site(root)
        except BuildError as e:
            sys.exit(f"error: {e}")
        dirs = sorted(p for p in (root / "pages").iterdir() if (p / "page.json").exists()) if (root / "pages").is_dir() else []
        if not dirs:
            ap.error(f"{root / 'pages'} has no page folders")
        if a.public:
            dirs = [d for d in dirs if json.loads(read(d / "page.json")).get("public") is True]
            if not dirs:
                print('warning: no page is "public": true; only the homepage is built', file=sys.stderr)
        dest = Path(a.out).resolve() if a.out else root / "dist"
    else:
        dirs = [a.page]
    failed = 0
    for d in dirs:
        try:
            out, page = build(d, dest / f"{json.loads(read(Path(d) / 'page.json'))['id']}.html" if a.site else a.out)
            print(f"built {out}  ({out.stat().st_size // 1024} KB, framework {read(FW / 'VERSION').strip()})")
        except BuildError as e:
            failed += 1
            print(f"error: {Path(d).name}: {e}", file=sys.stderr)
    if site.get("homepage"):
        home = root / site["homepage"]
        if not home.exists():
            sys.exit(f"error: site.json: homepage {site['homepage']} not found")
        out = dest / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(build_home(read(home), dirs), encoding="utf-8")
        listed = sum(json.loads(read(Path(d) / "page.json")).get("listed") is not False for d in dirs)
        print(f"built {out}  (homepage, {listed} pipelines)")
    if a.public and not failed:
        broken = broken_links(dest, dirs, site)
        for b in broken:
            print(f"error: broken link: {b}", file=sys.stderr)
        failed += len(broken)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
