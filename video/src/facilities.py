"""Map-scale infrastructure sprites: fuel plants, cities, CO2 particles, power-flow lines."""
import math, functools
from PIL import Image
from px import *

KEY = (255, 0, 255)


def _sprite(w, h, fn):
    cv = Canvas(w, h, KEY)
    fn(cv)
    im = cv.im.convert('RGBA')
    px = im.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][:3] == KEY:
                px[x, y] = (0, 0, 0, 0)
    return im


def _plant_draw(kind):
    col = OIL if kind == 'oil' else GAS
    def fn(c):
        c.rect(1, 11, 15, 19, shade(col, .55)); c.rect(1, 11, 15, 12, col); c.rect(1, 11, 2, 19, shade(col, .8))
        for wx in (4, 7, 10, 13):
            c.rect(wx, 14, wx + 1, 16, TEXT)                               # lit windows
        if kind == 'oil':
            c.rect(16, 13, 22, 19, shade(col, .75)); c.rect(16, 13, 22, 14, col); c.rect(18, 11, 20, 13, shade(col, .6))
            c.rect(11, 3, 14, 11, MUTED); c.rect(11, 3, 14, 4, shade(MUTED, 1.3))      # smokestack
        else:
            c.rect(16, 9, 20, 19, shade(col, .7)); c.rect(16, 9, 20, 10, col); c.rect(16, 9, 17, 19, shade(col, 1.2))
            c.rect(4, 4, 6, 11, MUTED); c.rect(4, 4, 6, 5, shade(MUTED, 1.3))
            c.rect(8, 2, 10, 11, MUTED); c.rect(8, 2, 10, 3, shade(MUTED, 1.3))
    return fn


@functools.lru_cache(maxsize=4)
def plant_sprite(kind):
    return _sprite(24, 20, _plant_draw(kind))


STACKS = {'oil': (12, 3), 'gas': (5, 4)}      # stack-top pixel (x, y) inside the 24x20 sprite


def plant(c, x, y, kind, build=1.0):
    """Draw a plant with its base-centre at (x, y). build 0..1 reveals it from the ground up."""
    spr = plant_sprite(kind)
    rows = max(0, min(20, int(20 * build)))
    if rows:
        c.blit(spr.crop((0, 20 - rows, 24, 20)), x - 12, y - rows)


def stack_top(x, y, kind):
    sx, sy = STACKS[kind]
    return x - 12 + sx, y - 20 + sy


def co2(c, x, y, t, seed, n=5):
    """Coral CO2 particles rising from (x, y) and fading into the background."""
    for i in range(n):
        ph = (t * 0.5 + i / n + (seed * 0.137)) % 1.0
        px_ = x + int(math.sin(ph * 6 + seed + i) * 3) + int(ph * 4)
        py_ = y - int(ph * 24)
        col = mix(CO2, BG, ph ** 2 * .9)
        s = 2 if ph < .7 else 1
        c.rect(px_, py_, px_ + s, py_ + s, col)


def city(c, x, y, size, lit=1.0, t=0):
    """Small skyline; windows are warm-white when powered."""
    towers = [(0, 5, 9), (6, 4, 14), (11, 5, 7), (17, 4, 11), (22, 5, 6)][:size]
    for dx, w, h in towers:
        c.rect(x + dx, y - h, x + dx + w, y, hx('232A63')); c.rect(x + dx, y - h, x + dx + 1, y, hx('2E3680'))
        for wy in range(y - h + 2, y - 1, 3):
            for wx in range(x + dx + 1, x + dx + w - 1, 2):
                if ((wx * 5 + wy * 11) % 7) / 7 < lit:
                    c.px(wx, wy, TEXT)


def flow(c, a, b, t, speed=0.7, dashes=3, col=TEXT, line=None):
    """Orthogonal power line a -> b with bright dashes travelling along it."""
    (ax, ay), (bx, by) = a, b
    line = line or mix(BG, TEXT, .28)
    c.rect(min(ax, bx), ay, max(ax, bx) + 1, ay + 1, line)
    c.rect(bx, min(ay, by), bx + 1, max(ay, by) + 1, line)
    l1, l2 = abs(bx - ax), abs(by - ay)
    tot = max(1, l1 + l2)
    for i in range(dashes):
        s = ((t * speed + i / dashes) % 1.0) * tot
        if s < l1:
            px_, py_ = ax + (s if bx >= ax else -s), ay
        else:
            px_, py_ = bx, ay + ((s - l1) if by >= ay else -(s - l1))
        c.rect(px_ - 1, py_ - 1, px_ + 2, py_ + 2, col)
