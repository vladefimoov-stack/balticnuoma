#!/usr/bin/env python3
"""
econuom logo (owner, 2026-12-09, concept "Lapas"): an amber rounded tile carrying a black lowercase "e" whose
tail grows a WHITE leaf (economical hybrids), then the name "econuom" in Archivo (wdth 112, wght 800).
The e is always on its amber tile, in every version (owner: an e in the same colour as the text looks bad).
The full lockup adds the tagline in Archivo SemiBold under the name.

Writes:
  components/brand/logo-paths.ts   path data for <Logo> / <LogoMark> / OG cards (no web font needed on the site)
  public/brand/*.svg, app/icon.svg logo files for print, signage, social profiles; the favicon
Then `node scripts/build-logo-png.mjs` renders the PNGs from them (apple-icon, the email header logo).

Everything is outlines (text via fontTools; the e's stroke expanded and the leaf cut out of it with
skia-pathops), so the logo looks the same everywhere. Re-run only to change the logo:
  npm pack @fontsource-variable/archivo && tar -xzf fontsource-variable-archivo-*.tgz
  pip install fonttools brotli skia-pathops
  python3 scripts/build-logo.py package/files
"""

import math
import sys
from pathlib import Path

import pathops
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent

AMBER, INK, WHITE = "#F2A900", "#111111", "#FFFFFF"
NAME = "econuom"
TAG = "EKONOMINIŲ AUTOMOBILIŲ NUOMA"  # "rental of economy cars" (owner, 2026-12-09)
TILE = 100  # the mark is a 100 × 100 tile, rx 20 — every other size is relative to it
TILE_D = "M20 0H80A20 20 0 0 1 100 20V80A20 20 0 0 1 80 100H20A20 20 0 0 1 0 80V20A20 20 0 0 1 20 0Z"
MARK_W = 72  # the e + leaf span this much of the tile's width (even margins ≈ 14)
X_HEIGHT = 48  # x-height of the name in the compact lockup: "econuom" has no ascenders, so it's centred on the tile
GAP = 22  # tile → name


def fmt(v: float) -> str:
    return f"{v:.2f}".rstrip("0").rstrip(".")


def path_of(d: str) -> pathops.Path:
    p = pathops.Path()
    parse_path(d, p.getPen())
    return p


def svg_d(p: pathops.Path, transform=None) -> str:
    pen = SVGPathPen(None, ntos=fmt)
    p.draw(TransformPen(pen, transform) if transform else pen)
    return pen.getCommands()


def moved(p: pathops.Path, transform) -> pathops.Path:
    out = pathops.Path()
    p.draw(TransformPen(out.getPen(), transform))
    return out


def stroked(d: str, width: float, rounded: bool = False) -> pathops.Path:
    p = path_of(d)
    cap = pathops.LineCap.ROUND_CAP if rounded else pathops.LineCap.BUTT_CAP
    join = pathops.LineJoin.ROUND_JOIN if rounded else pathops.LineJoin.MITER_JOIN
    p.stroke(width, cap, join, 4)
    p.convertConicsToQuads()
    return p


def draw_mark():
    """The e (a 15-wide stroke around r 28, open at the bottom right) and the leaf growing from its tail, in a
    100 box. The leaf is cut out of the e with a 3.2 gap and has its vein cut through, so both read on any fill."""
    cx, cy, r, w = 44, 54, 28, 15
    a = math.radians(34)  # where the e's stroke ends (bottom right)
    ex, ey = cx + r * math.cos(a), cy + r * math.sin(a)
    e = stroked(f"M {fmt(cx - r)} {cy} H {fmt(cx + r)} A {r} {r} 0 1 0 {fmt(ex)} {fmt(ey)}", w)
    bx, by, tx, ty = ex - 2, ey + 3, 95, 22  # leaf base (on the tail) and tip
    leaf = path_of(
        f"M {fmt(bx)} {fmt(by)} C {fmt(bx + 4)} {fmt(by - 26)} {tx - 20} {ty - 2} {tx} {ty} "
        f"C {tx - 2} {ty + 22} {fmt(bx + 26)} {fmt(by + 6)} {fmt(bx)} {fmt(by)} Z"
    )
    halo = path_of(svg_d(leaf))
    halo.stroke(2 * 3.2, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    halo.convertConicsToQuads()
    e = pathops.op(e, pathops.op(halo, leaf, pathops.PathOp.UNION), pathops.PathOp.DIFFERENCE)
    vein = stroked(f"M {fmt(bx + 3)} {fmt(by - 3)} Q {fmt(bx + 22)} {fmt(by - 14)} {tx - 6} {ty + 6}", 2.2, True)
    return e, pathops.op(leaf, vein, pathops.PathOp.DIFFERENCE)


def instance(files: Path, width: float, weight: float):
    fonts = []
    for subset in ("latin", "latin-ext"):
        f = TTFont(files / f"archivo-{subset}-standard-normal.woff2")
        fonts.append(instantiateVariableFont(f, {"wdth": width, "wght": weight}))
    return fonts


def text_path(fonts, text: str, size: float, x0: float, baseline: float, tracking_em: float = 0.0):
    """SVG path of `text` (outlined) at `size`, from x0 on `baseline`; returns (d, width)."""
    upm = fonts[0]["head"].unitsPerEm
    s = size / upm
    x, parts = x0, []
    for ch in text:
        if ch == " ":
            x += fonts[0]["hmtx"]["space"][0] * s + tracking_em * size
            continue
        font = next(f for f in fonts if ord(ch) in f.getBestCmap())
        name = font.getBestCmap()[ord(ch)]
        pen = SVGPathPen(font.getGlyphSet(), ntos=fmt)
        font.getGlyphSet()[name].draw(TransformPen(pen, (s, 0, 0, -s, x, baseline)))
        parts.append(pen.getCommands())
        x += font["hmtx"][name][0] * s + tracking_em * size
    return " ".join(parts), x - x0 - tracking_em * size


def _translate(x: float, y: float, scale: float) -> str:
    if (x, y, scale) == (0, 0, 1):
        return ""
    return f' transform="translate({fmt(x)} {fmt(y)}){f" scale({fmt(scale)})" if scale != 1 else ""}"'


class Brand:
    """All logo geometry; public/brand, logo-paths.ts and a social-media pack can be drawn from it."""

    def __init__(self, files: Path):
        self.name_font = instance(files, 112, 800)  # Archivo, slightly expanded, ExtraBold — the name
        self.tag_font = instance(files, 100, 600)  # Archivo SemiBold — the tagline
        e, leaf = draw_mark()
        (ax0, ay0, ax1, ay1), (bx0, by0, bx1, by1) = e.bounds, leaf.bounds
        x0, y0, x1, y1 = min(ax0, bx0), min(ay0, by0), max(ax1, bx1), max(ay1, by1)
        s = MARK_W / (x1 - x0)
        fit = (s, 0, 0, s, TILE / 2 - (x0 + x1) / 2 * s, TILE / 2 - (y0 + y1) / 2 * s)
        self.e, self.leaf = moved(e, fit), moved(leaf, fit)
        self.e_d, self.leaf_d = svg_d(self.e), svg_d(self.leaf)
        cut = pathops.op(path_of(TILE_D), self.e, pathops.PathOp.DIFFERENCE)
        self.knockout_d = svg_d(pathops.op(cut, self.leaf, pathops.PathOp.DIFFERENCE))  # one-colour mark
        nf, tf = self.name_font[0], self.tag_font[0]
        self.xh_per_size = nf["OS/2"].sxHeight / nf["head"].unitsPerEm
        self.cap_per_size = tf["OS/2"].sCapHeight / tf["head"].unitsPerEm

    def name(self, x_height: float, x0: float, baseline: float):
        """econuom at the given x-height; returns (d, width)."""
        return text_path(self.name_font, NAME, x_height / self.xh_per_size, x0, baseline, -0.01)

    def tag(self, width: float, x0: float, baseline: float, tracking: float = 0.14):
        """The tagline sized to be exactly `width` wide; returns (d, cap height)."""
        size = 100 * width / text_path(self.tag_font, TAG, 100, 0, 0, tracking)[1]
        return text_path(self.tag_font, TAG, size, x0, baseline, tracking)[0], self.cap_per_size * size

    def tile(self, x: float = 0, y: float = 0, scale: float = 1, tile=AMBER, e=INK, leaf=WHITE) -> str:
        return (
            f'<g{_translate(x, y, scale)}><path d="{TILE_D}" fill="{tile}"/><path d="{self.e_d}" fill="{e}"/>'
            f'<path d="{self.leaf_d}" fill="{leaf}"/></g>'
        )

    def knockout(self, color: str, x: float = 0, y: float = 0, scale: float = 1) -> str:
        return f'<path{_translate(x, y, scale)} d="{self.knockout_d}" fill="{color}"/>'

    def compact(self):
        """Tile + name, the name's x-height centred on the tile; returns (name d, width)."""
        d, w = self.name(X_HEIGHT, TILE + GAP, TILE / 2 + X_HEIGHT / 2)
        return d, TILE + GAP + w

    def full(self):
        """Tile + the name over the tagline, the text block as tall as the tile; returns (name, tag, width)."""
        xh = 44
        name_d, w = self.name(xh, TILE + GAP, 10 + xh)
        tag_d, _ = self.tag(w, TILE + GAP, 89)
        return name_d, tag_d, TILE + GAP + w

    def vertical(self, pad: float = 40, tile: float = 1.4):
        """The tile (× `tile`) on top, the name and the tagline centred under it; returns
        (body without colours: tile svg, name d, tag d, width, height)."""
        xh = 46
        w = self.name(xh, 0, 0)[1]
        base = pad + TILE * tile + 30 + xh
        name_d, _ = self.name(xh, pad, base)
        tag_d, _ = self.tag(w, pad, base + 32)
        width = w + 2 * pad
        return self.tile((width - TILE * tile) / 2, pad, tile), name_d, tag_d, width, base + 32 + pad


def svg(w: float, h: float, body: str, bg: str | None = None, pad: float = 0) -> str:
    """A standalone file; with `pad` the artwork gets a margin (used with a background colour)."""
    if pad:
        body, w, h = f'<g transform="translate({fmt(pad)} {fmt(pad)})">{body}</g>', w + 2 * pad, h + 2 * pad
    back = f'<rect width="{fmt(w)}" height="{fmt(h)}" fill="{bg}"/>' if bg else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(w)} {fmt(h)}" width="{fmt(w * 2)}" '
        f'height="{fmt(h * 2)}" role="img" aria-labelledby="t"><title id="t">econuom</title>{back}{body}</svg>\n'
    )


def main(files: Path) -> Brand:
    b = Brand(files)
    name_d, compact_w = b.compact()

    (ROOT / "components/brand/logo-paths.ts").write_text(
        "/* GENERATED by scripts/build-logo.py — do not edit. Archivo (SIL OFL) outlines + the drawn mark. */\n\n"
        "/** The mark on its 100 × 100 amber tile (rx 20): the black e and the white leaf, in tile coordinates. */\n"
        f'export const MARK = {{\n  e: "{b.e_d}",\n  leaf: "{b.leaf_d}",\n}} as const;\n\n'
        "/** Compact lockup: the tile (0…100), then econuom (Archivo wdth 112 / wght 800) centred on it. */\n"
        f'export const WORDMARK = {{\n  width: {fmt(compact_w)},\n  d: "{name_d}",\n}} as const;\n'
    )

    full_name, full_tag, full_w = b.full()
    v_tile, v_name, v_tag, vw, vh = b.vertical()

    def full(fg: str, bg: str | None = None) -> str:
        body = b.tile() + f'<path d="{full_name}" fill="{fg}"/><path d="{full_tag}" fill="{fg}"/>'
        return svg(full_w, 100, body, bg, 30 if bg else 0)

    def compact(fg: str) -> str:
        return svg(compact_w, 100, b.tile() + f'<path d="{name_d}" fill="{fg}"/>')

    def mono(color: str) -> str:
        return svg(compact_w, 100, b.knockout(color) + f'<path d="{name_d}" fill="{color}"/>')

    def vertical(fg: str, bg: str | None) -> str:
        return svg(vw, vh, v_tile + f'<path d="{v_name}" fill="{fg}"/><path d="{v_tag}" fill="{fg}"/>', bg)

    out = ROOT / "public/brand"
    for old in out.glob("*.svg"):
        old.unlink()
    (out / "logo.svg").write_text(full(INK))  # main, light backgrounds
    (out / "logo-on-dark.svg").write_text(full(WHITE, INK))  # main, dark backgrounds
    (out / "logo-compact.svg").write_text(compact(INK))  # without the tagline
    (out / "logo-compact-on-dark.svg").write_text(compact(WHITE))  # without the tagline, white name (transparent)
    (out / "logo-vertical-on-dark.svg").write_text(vertical(WHITE, INK))
    (out / "logo-mark.svg").write_text(svg(100, 100, b.tile()))  # avatar, favicon, embroidery
    # On amber backgrounds (where the amber tile would vanish): a black tile, amber e, white leaf.
    (out / "logo-mark-dark.svg").write_text(svg(100, 100, b.tile(tile=INK, e=AMBER)))
    (out / "logo-mono-dark.svg").write_text(mono(INK))  # one colour: the e and the leaf are cut out of the tile
    (out / "logo-mono-light.svg").write_text(mono(WHITE))
    (ROOT / "app/icon.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{b.tile()}</svg>\n')
    print(f"compact {compact_w:.1f} × 100, full {full_w:.1f} × 100, vertical {vw:.1f} × {vh:.1f}")
    return b


if __name__ == "__main__":
    main(Path(sys.argv[1]))
