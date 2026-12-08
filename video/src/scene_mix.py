"""Scene 4 - THE ENERGY MIX (15.4-23.8 s): solar, wind, then reactors (built, then commissioned) and storage;
the map turns to night: solar fades, storage + nuclear carry the grid, two of three oil plants retire."""
import math
from PIL import Image
from px import *
from render import *
from character import engineer_mini
from facilities import plant, stack_top, co2, city, flow
from clean import *
from scene_problem import map_stage, M, PLANTS, CITIES
import timeline as TL

SOLAR_SITES = [('sudair', 0, 4, 0.4), ('shuaibah', 4, 4, 0.7), ('jouf', 0, 4, 1.0), ('bisha', 4, 6, 1.3)]
WIND_SITES = [('dumat', -12, 4, 2.5), ('dumat', -4, 8, 2.6), ('dumat', 4, 2, 2.7), ('yanbu', -6, 6, 2.9), ('yanbu', 2, 10, 3.0)]
REACTORS = [('khor', -12, 6, False), ('khor', 6, 6, False), ('neom', 6, 10, True)]
BATTS = [('sudair', 16, 6), ('bisha', 16, 8), ('riyadh', 16, 12), ('jeddah', 12, 10)]
RETIRE = {0, 4}                       # indices in PLANTS of the oil plants that retire (oil-first displacement)
HOPS = [(0.0, ('sudair', -30, 26), 1), (2.2, ('sudair', -30, 26), 1), (2.7, ('dumat', 20, 24), -1),
        (4.3, ('dumat', 20, 24), -1), (4.9, ('khor', -34, 24), 1)]


def speaking(t):
    return any(TL.START[k] <= t < TL.end(k) for k in TL.START)


def engineer_at(u):
    for i in range(len(HOPS) - 1):
        t0, a, fa = HOPS[i]; t1, b, fb = HOPS[i + 1]
        if t0 <= u < t1:
            pa, pb = M(*a), M(*b)
            if pa == pb:
                return pa, fa, False, 0
            p = (u - t0) / (t1 - t0)
            x = pa[0] + (pb[0] - pa[0]) * p
            y = pa[1] + (pb[1] - pa[1]) * p - 22 * math.sin(math.pi * p)
            return (int(x), int(y)), (1 if pb[0] > pa[0] else -1), True, p
    return M(*HOPS[-1][1]), HOPS[-1][2], False, 0


def night_k(u):
    return smooth(6.8, 7.6, u)


def mix_scene(t, engineer=True):
    u = t - 15.4
    frame = int(t * TL.FPS)
    k = night_k(u)
    c = Canvas(480, 270, BG)
    map_stage(c, frame)
    for name, size, dx, dy in CITIES:
        x, y = M(name, dx, dy); city(c, x, y, size, 0.85 + 0.15 * k, t)
    # power flows: solar by day, reactors + batteries by night
    if 1.6 < u < 7.0:
        flow(c, M('sudair', 0, 2), M('riyadh', 6, 0), t, speed=.6, dashes=2, col=SOLAR)
        flow(c, M('shuaibah', 0, 2), M('jeddah', -12, -6), t, speed=.6, dashes=2, col=SOLAR)
    if u > 7.3:
        flow(c, M('khor', -12, 4), M('dammam', 6, -2), t, speed=.6, dashes=2, col=NUC)
        flow(c, M('khor', -12, 8), M('riyadh', 16, -2), t, speed=.5, dashes=3, col=NUC)
        flow(c, M('riyadh', 16, 10), M('riyadh', 10, -2), t, speed=.8, dashes=1, col=BATT)
        flow(c, M('jeddah', 12, 8), M('jeddah', -12, -6), t, speed=.8, dashes=1, col=BATT)
    # fossil plants: two oil plants retire after sunset
    for i, (kind, site, dx, dy, t0) in enumerate(PLANTS):
        x, y = M(site, dx, dy)
        b = 1.0 - (smooth(6.9, 7.6, u) if i in RETIRE else 0.0)
        plant(c, x, y, kind, b)
        if b >= 1:
            sx, sy = stack_top(x, y, kind); co2(c, sx, sy, t, seed=dx + dy, n=4)
    for site, dx, dy, t0 in SOLAR_SITES:
        x, y = M(site, dx, dy); solar_array(c, x, y, glow=1 - 0.85 * k, build=smooth(t0, t0 + 0.35, u))
    for site, dx, dy, t0 in WIND_SITES:
        x, y = M(site, dx, dy)
        spin = t * (2.4 - 1.2 * k) + dx
        turbine_mini(c, x, y, spin, build=smooth(t0, t0 + 0.3, u))
    build = smooth(4.7, 6.3, u)
    glow = smooth(6.35, 6.7, u)
    for site, dx, dy, small in REACTORS:
        if u >= 4.6:
            x, y = M(site, dx, dy); reactor(c, x, y, build=build if build < 1 else 1.0, glow=glow, small=small)
    if 6.35 <= u < 7.0:                                   # commissioning pulse
        rr = 4 + (u - 6.35) * 46
        for site, dx, dy, small in REACTORS[:2]:
            x, y = M(site, dx, dy)
            for a in range(0, 360, 8):
                c.px(x + rr * math.cos(math.radians(a)), y - 8 + rr * .6 * math.sin(math.radians(a)), mix(NUC, BG, (u - 6.35) / .65))
    charge = 1.0 - 0.6 * smooth(7.3, 8.4, u)
    for site, dx, dy in BATTS:
        x, y = M(site, dx, dy); battery(c, x, y, charge, build=smooth(6.7, 7.0, u))
    if not engineer:
        return c, dict(zoom=1, overlays=[])
    # engineer
    (ex, ey), face, hopping, hp = engineer_at(u)
    react = 6.4 <= u < 7.1
    talk = speaking(t) and int(u / 0.11) % 2 == 0
    land = (not hopping) and any(0 <= u - h[0] < 0.08 for h in HOPS[1:])
    engineer_mini(c, ex, ey + (1 if land else 0), facing=face, mouth=talk or react,
                  arm='up' if (hopping or react) else 'point', blink=(3.4 < u < 3.5))
    if hopping and hp > 0.85:
        c.rect(ex - 6, ey + 1, ex - 3, ey + 2, MUTED); c.rect(ex + 3, ey + 1, ex + 6, ey + 2, MUTED)     # dust puff
    if k < 1:                                             # daylight tint fades away at sunset
        c.im = Image.blend(c.im, Image.new('RGB', (480, 270), hx('4C5DB4')), 0.2 * (1 - k)); c.d = ImageDraw.Draw(c.im)

    def labels(img):
        from scenes import fonts
        f = fonts()
        if 0.3 <= u < 2.35:
            text(img, 'SUN FOR', (96, 150), f['h3'], SOLAR, shadow=BG); text(img, 'THE DAY.', (96, 260), f['h3'], SOLAR, shadow=BG)
            text(img, '≈78.9 M PANELS', (100, 392), f['mono'], TEXT, shadow=BG, sh=3)
        elif 2.4 <= u < 4.45:
            text(img, 'WIND TO', (96, 150), f['h3'], WIND, shadow=BG); text(img, 'COMPLEMENT.', (96, 260), f['h3'], WIND, shadow=BG)
            text(img, '1,560 TURBINES', (100, 392), f['mono'], TEXT, shadow=BG, sh=3)
        elif u >= 4.5:
            for i, s in enumerate(('NUCLEAR +', 'STORAGE FOR', 'THE NIGHT.')):
                text(img, s, (96, 150 + i * 110), f['h3'], NUC, shadow=BG)
            text(img, '2 APR1400 · 1 SMR · 55.1 GWh', (100, 502), f['mono'], TEXT, shadow=BG, sh=3)
        if 4.6 <= u < 7.2:
            yr = 1 + int(7 * smooth(4.7, 6.3, u))
            block_box(img, 1408, 40, 472, 132, border=NUC if u >= 6.35 else MUTED)
            text(img, 'SCENARIO BUILD', (1444, 64), f['mono_s'], MUTED)
            text(img, 'COMMISSIONED' if u >= 6.35 else f'YEAR {yr} / 8', (1444, 104), f['mono'], NUC if u >= 6.35 else TEXT)
        if u >= 6.9:
            d = ImageDraw.Draw(img)
            rows = [('SOLAR', SOLAR, 1 - 0.85 * k), ('STORAGE', BATT, charge if u > 7.3 else 1.0), ('NUCLEAR', NUC, 1.0)]
            text(img, 'AFTER SUNSET', (100, 600), f['mono_s'], MUTED, shadow=BG, sh=3)
            for i, (lab, col, v) in enumerate(rows):
                y = 650 + i * 58
                text(img, lab, (100, y), f['mono_s'], col, shadow=BG, sh=3)
                d.rectangle([300, y + 6, 300 + 400, y + 30], fill=hx('2A2F55'))
                d.rectangle([300, y + 6, 300 + int(400 * v), y + 30], fill=col)
    return c, dict(zoom=1, overlays=[labels])
