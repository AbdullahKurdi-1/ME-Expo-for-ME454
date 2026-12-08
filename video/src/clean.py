"""Map-scale clean-energy sprites: solar arrays, wind turbines, reactors (with construction), batteries."""
import math
from px import *


def solar_array(c, x, y, glow=1.0, build=1.0, cols=4, rows=2):
    """Grid of tilted panels; base-centre at (x, y). glow: sunlight on the panels (1 day, ~0.2 night)."""
    frame = mix(hx('4A4A6A'), SOLAR, 0.35 + 0.65 * glow)
    cell = mix(hx('1A2050'), hx('5A6FD6'), glow * .7)
    n = int(cols * rows * build + 0.999)
    k = 0
    w = cols * 6
    for r in range(rows):
        for q in range(cols):
            if k >= n:
                return
            px_, py_ = x - w // 2 + q * 6, y - 4 - (rows - 1 - r) * 5
            c.rect(px_, py_, px_ + 5, py_ + 4, frame)
            c.rect(px_ + 1, py_ + 1, px_ + 4, py_ + 3, cell)
            k += 1


def turbine_mini(c, x, y, ang, build=1.0, h=12):
    """White tower and blades with green nacelle/hub and base (wind colour accent)."""
    hh = int(h * build)
    if hh <= 0:
        return
    c.rect(x - 1, y - 1, x + 2, y, WIND)
    c.rect(x, y - hh, x + 1, y, TEXT)
    if build >= 1:
        cx, cy = x, y - h
        for k in range(3):
            a = ang + k * 2 * math.pi / 3
            c.line(cx, cy, cx + round(math.cos(a) * 6), cy + round(math.sin(a) * 6), TEXT)
        c.rect(cx - 1, cy - 1, cx + 2, cy + 1, WIND)


def reactor(c, x, y, build=1.0, glow=0.0, small=False):
    """Containment dome; while build < 1 it shows scaffolding and a crane, rising from the ground."""
    r = 5 if small else 8
    h = r + (4 if small else 6)                       # total height above ground
    top = y - h
    shown = int(h * min(1.0, build))
    body, edge = hx('1B2257'), mix(MUTED, NUC, glow)
    for yy in range(y - shown, y):
        dy = yy - (top + r)
        if dy < 0:
            half = int(math.sqrt(max(0, r * r - dy * dy)))
        else:
            half = r
        c.rect(x - half, yy, x + half + 1, yy + 1, body)
        c.px(x - half, yy, edge); c.px(x + half, yy, edge)
    if shown >= h:
        c.rect(x - r, y - 1, x + r + 1, y, edge)
        c.rect(x - 1, top + 2, x + 2, top + 4, mix(body, NUC, 0.3 + 0.7 * glow))   # window
    if build < 1:
        # scaffolding + crane
        for sx in (x - r - 2, x + r + 2):
            c.rect(sx, y - h - 2, sx + 1, y, MUTED)
        for sy in range(y - h - 2, y, 4):
            c.rect(x - r - 2, sy, x + r + 3, sy + 1, shade(MUTED, .7))
        c.rect(x + r + 4, y - h - 9, x + r + 5, y, TEXT)
        c.rect(x - 2, y - h - 9, x + r + 8, y - h - 8, TEXT)
        hook = y - h - 8 + int(3 + 2 * math.sin(build * 20))
        c.rect(x + 2, y - h - 8, x + 3, hook, MUTED)
    if glow > 0.05:
        g = mix(BG, NUC, 0.35 * glow)
        c.rect(x - r - 1, y, x + r + 2, y + 1, g)


def battery(c, x, y, charge=1.0, build=1.0):
    """Pale blue-grey storage block with a charge gauge."""
    if build <= 0:
        return
    w = int(10 * min(1, build * 1.5))
    c.rect(x - 5, y - 7, x - 5 + w, y, BATT)
    if build >= 0.66:
        c.rect(x - 4, y - 6, x + 4, y - 1, hx('2A3070'))
        n = int(round(8 * charge))
        c.rect(x - 4, y - 6, x - 4 + n, y - 1, shade(BATT, 1.3) if charge > .25 else CO2)
        c.rect(x + 5, y - 5, x + 6, y - 2, BATT)
