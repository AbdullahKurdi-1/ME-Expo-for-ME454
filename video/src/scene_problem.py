"""Scene 2 - THE PROBLEM (3.8-9.5 s): the engineer walks onto the map; oil and gas plants and CO2 appear."""
import math
from px import *
from render import *
from character import engineer_mini
from world import stars
from terrain import base_map
from map import pt
from facilities import *
import timeline as TL

OX, OY = 218, 14        # map sprite origin in the 480x270 canvas


def M(name, dx=0, dy=0):
    x, y = pt(name)
    return OX + x + dx, OY + y + dy


def map_stage(c, frame, pulse=0.0):
    """Night map table: faint dotted grid, stars, and the terrain sprite."""
    for gy in range(0, c.h, 16):
        for gx in range(0, c.w, 16):
            c.px(gx, gy, hx('1B2150'))
    stars(c, 0.6, frame, 120)
    c.blit(base_map(), OX, OY)


def fonts():
    from scenes import fonts as f
    return f()


def label(img, s, xy, font, fill, shadow=BG):
    text(img, s, xy, font, fill, shadow=shadow, sh=4)


# plants: (kind, lon-offset anchor site, dx, dy, pop-in time)
PLANTS = [
    ('oil', 'riyadh', -26, 18, 0.9), ('gas', 'riyadh', 22, 2, 1.2), ('oil', 'jeddah', 18, -2, 1.5),
    ('gas', 'dammam', -22, 12, 1.8), ('oil', 'dammam', -10, -18, 2.1), ('gas', 'sudair', -22, 2, 2.4),
]
CITIES = [('riyadh', 5, -9, 12), ('jeddah', 3, -16, 6), ('dammam', 3, 6, 10)]


def problem(t):
    u = t - 3.8
    frame = int(t * TL.FPS)
    c = Canvas(480, 270, BG)
    map_stage(c, frame)
    for name, size, dx, dy in CITIES:
        x, y = M(name, dx, dy); city(c, x, y, size, 0.85, t)
    # flows first (under the plants)
    if u > 2.6:
        for kind, site, dx, dy, t0 in PLANTS:
            nearest = {'riyadh': 'riyadh', 'jeddah': 'jeddah', 'dammam': 'dammam', 'sudair': 'riyadh'}[site]
            cx_, cy_ = M(nearest, 0, 8)
            px_, py_ = M(site, dx, dy)
            flow(c, (px_, py_ - 2), (cx_ + 6, cy_ - 2), t - 2.6 - 3.8, speed=0.55, dashes=2)
    for kind, site, dx, dy, t0 in PLANTS:
        x, y = M(site, dx, dy)
        b = smooth(t0, t0 + 0.3, u)
        plant(c, x, y, kind, b)
        if b >= 1:
            sx, sy = stack_top(x, y, kind)
            co2(c, sx, sy, t, seed=dx + dy)
    # engineer walks in from the left, then stands and points
    stand_x = M('riyadh', -62)[0]; walk_y = M('riyadh', 0, 34)[1]
    p = smooth(0.0, 1.5, u)
    ex = int(150 + (stand_x - 150) * p)
    walking = u < 1.5
    ph = (int(u / 0.11) % 4) + 1 if walking else 0
    waddle = (1 if ph in (1, 2) else -1 if ph in (3, 4) else 0) if walking else 0
    bob = -1 if (walking and ph in (1, 3)) else 0
    talking = 0.2 <= u < 5.6 and int(u / 0.11) % 2 == 0
    engineer_mini(c, ex + waddle, walk_y, facing=1, walk=ph, mouth=talking, arm=None if walking else 'point', bob=bob,
                  blink=(not walking and 3.05 < u < 3.15))
    ov = []
    f = None

    def labels(img):
        f = fonts()
        if u >= 0.9:
            label(img, 'PROJECT BASELINE · MODELED', (96, 196), f['mono'], MUTED)
        if u >= 1.4:
            n = int(500 * smooth(1.4, 2.4, u))
            label(img, f'{n}', (96, 238), f['big'], TEXT, shadow=BG)
            label(img, 'TWh / YEAR', (96, 470), f['mono'], TEXT)
        if u >= 3.0:
            d = ImageDraw.Draw(img)
            d.rectangle([96, 552, 119, 575], fill=OIL); d.rectangle([96, 600, 119, 623], fill=GAS)
            label(img, 'OIL  167 TWh', (140, 548), f['mono'], OIL)
            label(img, 'GAS  333 TWh', (140, 596), f['mono'], GAS)
        if u >= 4.0:
            label(img, '215 Mt CO₂ / YEAR', (96, 668), f['mono'], CO2)
    ov.append(labels)
    return c, dict(zoom=1, overlays=ov)
