"""Reusable pixel-art world pieces: dusk-to-night sky, sun, stars, dunes, solar panels, turbines, domes."""
import math, random
from px import *
from render import smooth

DUSK = [hx('2A2F6B'), hx('6B4A8A'), hx('E3795E'), hx('FFB35C')]      # hero gradient from the website
NIGHT = [hx('0B0F2A'), hx('141A44'), hx('1A2152'), hx('222A63')]


def _grad(stops, u):
    u = min(0.9999, max(0, u)) * (len(stops) - 1)
    i = int(u)
    return mix(stops[i], stops[i + 1], u - i)


def sky(c, horizon, k, bands=16):
    """Banded, Bayer-dithered gradient. k: 0 = dusk, 1 = night."""
    bh = max(1, horizon // bands)
    cols = [mix(_grad(DUSK, i / (bands - 1)), _grad(NIGHT, i / (bands - 1)), k) for i in range(bands)]
    for i in range(bands):
        y0 = i * bh
        y1 = horizon if i == bands - 1 else (i + 1) * bh
        c.rect(0, y0, c.w, y1, cols[i])
        if i < bands - 1:                      # checkerboard dither along the band edge
            for yy in (y1 - 2, y1 - 1):
                for xx in range(0, c.w):
                    if (xx + yy) % 2 == 0:
                        c.px(xx, yy, cols[i + 1])
    return cols


_rng = random.Random(7)
STARS = [(_rng.randrange(0, 480), _rng.randrange(0, 150), _rng.random()) for _ in range(70)]


def stars(c, amount, frame, horizon=170):
    n = int(len(STARS) * amount)
    for i, (x, y, p) in enumerate(STARS[:n]):
        if y < horizon - 10 and (frame // 14 + int(p * 9)) % 7 != 0:
            c.px(x, y, TEXT if p > .3 else MUTED)
            if p > .9:
                c.px(x + 1, y, MUTED); c.px(x - 1, y, MUTED); c.px(x, y - 1, MUTED); c.px(x, y + 1, MUTED)


def sun(c, cx, cy, r=15):
    for rr, k in ((r + 9, .18), (r + 5, .35)):          # stepped glow rings
        c.disc(cx, cy, rr, mix(hx('E3795E'), SOLAR, k))
    c.disc(cx, cy, r, SOLAR)
    c.disc(cx - 3, cy - 3, r - 6, shade(SOLAR, 1.25))


def dunes(c, y_base, layers, t=0):
    """layers: list of (amplitude, freq, phase, colour, lift). Drawn back to front."""
    for amp, fr, ph, col, lift in layers:
        for x in range(c.w):
            h = int(y_base - lift + amp * math.sin(x * fr + ph) + amp * .4 * math.sin(x * fr * 2.3 + ph * 1.7))
            c.rect(x, h, x + 1, c.h, col)


def solar_panels(c, x, y, n, glow, tilt=True):
    """Row of n small panels; glow in [0,1] is how much sunlight they catch (frame turns yellow when lit)."""
    frame = mix(hx('3A3F73'), SOLAR, glow)
    cell = mix(hx('18204F'), hx('4A5BC4'), glow * .8)
    for i in range(n):
        px_ = x + i * 14
        c.poly([(px_, y), (px_ + 11, y - 2), (px_ + 11, y + 6), (px_, y + 8)], frame)
        c.poly([(px_ + 1, y + 1), (px_ + 10, y - 1), (px_ + 10, y + 5), (px_ + 1, y + 7)], cell)
        c.line(px_ + 5, y, px_ + 5, y + 6, frame)
        c.rect(px_ + 5, y + 8, px_ + 7, y + 11, hx('2A2F55'))


def turbine(c, x, y, h, ang, col=TEXT):
    c.rect(x, y - h, x + 2, y, shade(col, .8))
    cx, cy = x + 1, y - h
    for k in range(3):
        a = ang + k * 2 * math.pi / 3
        c.line(cx, cy, cx + math.cos(a) * h * .5, cy + math.sin(a) * h * .5, col)
    c.rect(cx - 1, cy - 1, cx + 2, cy + 2, shade(col, .7))


def domes(c, x, y, glow=0.0, n=2):
    """Two reactor containment domes (cyan outline). glow 0..1 lights the windows."""
    for i in range(n):
        bx = x + i * 26
        c.rect(bx, y - 14, bx + 22, y, hx('141A40'))
        c.disc(bx + 11, y - 14, 11, hx('141A40'))
        c.rect(bx, y - 14, bx + 22, y - 13, NUC); c.rect(bx, y - 14, bx + 1, y, NUC); c.rect(bx + 21, y - 14, bx + 22, y, NUC)
        for yy in range(-11, 0):                                    # dome outline
            r = 11; dx = int(math.sqrt(max(0, r * r - yy * yy)))
            c.px(bx + 11 - dx, y - 14 + yy, NUC); c.px(bx + 11 + dx - 1, y - 14 + yy, NUC)
        c.rect(bx + 9, y - 18, bx + 13, y - 14, mix(hx('141A40'), NUC, glow))
        c.rect(bx + 8, y - 8, bx + 14, y - 3, mix(hx('0F1330'), TEXT, glow * .8))
