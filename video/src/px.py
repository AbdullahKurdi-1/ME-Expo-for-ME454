"""Pixel-art toolkit: brand palette and a logical canvas that scales with nearest-neighbour.

Logical canvas is 480x270 px; every logical pixel becomes a 4x4 block in the 1920x1080 frame.
All drawing is integer-aligned so the pixel grid never drifts.
"""
from PIL import Image, ImageDraw, ImageFont
import os

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', 'assets', 'fonts')


def hx(s):
    s = s.lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


# ---- brand palette (from the visual-identity guide) ----
BG, BG2, TEXT, MUTED = hx('0F1330'), hx('151A3F'), hx('EEF1FF'), hx('A3ABD0')
SOLAR, WIND, NUC = hx('FFC93C'), hx('3EE08F'), hx('3CC8FF')
OIL, GAS, BATT, CO2 = hx('FF8F3C'), hx('8F86FF'), hx('B9C3EF'), hx('FF6B5E')
INK = hx('10132C')


def shade(c, k):
    """Darken (k<1) or lighten (k>1) a colour: controlled 2-3 tone shading."""
    if k <= 1:
        return tuple(int(v * k) for v in c)
    return tuple(min(255, int(v + (255 - v) * (k - 1))) for v in c)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


class Canvas:
    """Logical-pixel canvas. All drawing is aliased and integer-aligned."""

    def __init__(self, w, h, fill=BG):
        self.w, self.h = w, h
        self.im = Image.new('RGB', (w, h), fill)
        self.d = ImageDraw.Draw(self.im)

    def px(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.im.putpixel((x, y), c)

    def rect(self, x0, y0, x1, y1, c):
        """Filled rectangle, half-open like a Python range (x1, y1 excluded)."""
        x0, y0, x1, y1 = int(x0), int(y0), int(x1), int(y1)
        if x1 > x0 and y1 > y0:
            self.d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=c)

    def line(self, x0, y0, x1, y1, c):
        self.d.line([int(x0), int(y0), int(x1), int(y1)], fill=c)

    def poly(self, pts, c):
        self.d.polygon([(int(x), int(y)) for x, y in pts], fill=c)

    def disc(self, cx, cy, r, c):
        """Filled circle with hard pixel edges."""
        for yy in range(int(cy - r), int(cy + r) + 1):
            for xx in range(int(cx - r), int(cx + r) + 1):
                if (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r + 0.5:
                    self.px(xx, yy, c)

    def blit(self, spr, x, y):
        if spr.mode == 'RGBA':
            self.im.paste(spr, (int(x), int(y)), spr)
        else:
            self.im.paste(spr, (int(x), int(y)))

    def upscale(self, scale=4):
        return self.im.resize((self.w * scale, self.h * scale), Image.NEAREST)


def font_archivo(size, weight=900):
    f = ImageFont.truetype(os.path.join(FONTS, 'Archivo-Variable.ttf'), size)
    f.set_variation_by_axes([weight, 100])
    return f


def font_mono(size, bold=True):
    name = 'JetBrainsMono-Bold.ttf' if bold else 'JetBrainsMono-Medium.ttf'
    return ImageFont.truetype(os.path.join(FONTS, name), size)
