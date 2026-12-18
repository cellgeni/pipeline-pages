#!/usr/bin/env python3
"""How far a guide's accent is from every other guide's in a site, in both themes (design.md §11, Tool colours).

    python3 <fw>/tools/colour-distance.py <site> '#a13d2d' '#ef9a88'   # a candidate pair: light accent, dark accent
    python3 <fw>/tools/colour-distance.py <site> --page PaSTa          # a page already in the site, against the rest
    python3 <fw>/tools/colour-distance.py <site>                       # every pair in the site, closest first

Prints the CIEDE2000 distance (ΔE00) to each other page's `colors.light.accent` and `colors.dark.accent`. Below 20
in either theme the two read as the same colour in a row of cards or tabs (berry #983a5c and brick #a13d2d are 16–18
apart): pick another hue. Exits 1 if a candidate or page is too close to any other, so a script can stop on it."""
import argparse, itertools, json, math, sys
from pathlib import Path

MIN = 20


def lab(hex_):
    r, g, b = (int(hex_.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = lin(r), lin(g), lin(b)
    x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047
    y = r * 0.2126 + g * 0.7152 + b * 0.0722
    z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883
    f = lambda v: v ** (1 / 3) if v > 0.008856 else 7.787 * v + 16 / 116
    return 116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))


def de00(c1, c2):
    """CIEDE2000 between two hex colours."""
    (L1, a1, b1), (L2, a2, b2) = lab(c1), lab(c2)
    cb = (math.hypot(a1, b1) + math.hypot(a2, b2)) / 2
    g = 0.5 * (1 - math.sqrt(cb ** 7 / (cb ** 7 + 25 ** 7)))
    a1p, a2p = (1 + g) * a1, (1 + g) * a2
    c1p, c2p = math.hypot(a1p, b1), math.hypot(a2p, b2)
    h1, h2 = math.degrees(math.atan2(b1, a1p)) % 360, math.degrees(math.atan2(b2, a2p)) % 360
    dh = 0 if c1p * c2p == 0 else (h2 - h1 + 180) % 360 - 180
    dL, dC, dH = L2 - L1, c2p - c1p, 2 * math.sqrt(c1p * c2p) * math.sin(math.radians(dh / 2))
    lb, cbp = (L1 + L2) / 2, (c1p + c2p) / 2
    hb = (h1 + h2) / 2 if abs(h1 - h2) <= 180 else (h1 + h2 + 360) / 2
    t = (1 - 0.17 * math.cos(math.radians(hb - 30)) + 0.24 * math.cos(math.radians(2 * hb))
         + 0.32 * math.cos(math.radians(3 * hb + 6)) - 0.20 * math.cos(math.radians(4 * hb - 63)))
    sl = 1 + 0.015 * (lb - 50) ** 2 / math.sqrt(20 + (lb - 50) ** 2)
    sc, sh = 1 + 0.045 * cbp, 1 + 0.015 * cbp * t
    rt = (-2 * math.sin(math.radians(60 * math.exp(-((hb - 275) / 25) ** 2)))
          * math.sqrt(cbp ** 7 / (cbp ** 7 + 25 ** 7)))
    return math.sqrt((dL / sl) ** 2 + (dC / sc) ** 2 + (dH / sh) ** 2 + rt * (dC / sc) * (dH / sh))


def accents(site):
    out = {}
    for f in sorted(Path(site, "pages").glob("*/page.json")):
        colors = json.loads(f.read_text()).get("colors", {})
        try:
            out[f.parent.name] = (colors["light"]["accent"], colors["dark"]["accent"])
        except KeyError:
            pass                                   # a page on the framework's default colours
    return out


def line(a, b, pa, pb):
    dl, dd = de00(pa[0], pb[0]), de00(pa[1], pb[1])
    flag = "  too close" if min(dl, dd) < MIN else ""
    return min(dl, dd), f"{a:24s} {b:24s} light {dl:5.1f}  dark {dd:5.1f}{flag}"


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("site")
    ap.add_argument("light", nargs="?", help="the candidate's light-theme accent, e.g. '#a13d2d'")
    ap.add_argument("dark", nargs="?", help="the candidate's dark-theme accent")
    ap.add_argument("--page", help="compare a page already in the site with the others")
    a = ap.parse_args()
    acc = accents(a.site)
    if a.light or a.page:
        if a.page:
            if a.page not in acc:
                ap.error(f"{a.page}: no page with colours in {a.site}/pages/")
            me, cand = a.page, acc[a.page]
        else:
            if not a.dark:
                ap.error("give both accents: light, then dark")
            me, cand = "candidate", (a.light, a.dark)
        rows = sorted(line(me, k, cand, v) for k, v in acc.items() if k != me)
    else:
        rows = sorted(line(x, y, acc[x], acc[y]) for x, y in itertools.combinations(acc, 2))
    print(f"ΔE00 between accents; under {MIN} in either theme is too close (design.md §11, Tool colours)")
    for _, text in rows:
        print(text)
    if (a.light or a.page) and rows and rows[0][0] < MIN:
        sys.exit(1)


if __name__ == "__main__":
    main()
