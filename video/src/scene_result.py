# Result scene (23.8-34.6 s): the night map stays lit; stats appear one by one with the narration.
import math
from PIL import ImageDraw
from px import BG, TEXT, MUTED, SOLAR, WIND, NUC, OIL, CO2, mix, hx
from render import smooth, text
from character import engineer_mini
from facilities import city
from scene_problem import M
from scene_mix import mix_scene, HOPS, speaking
import timeline as TL

T0 = 23.8
TOWNS = [('neom', -10, 16, 0.3), ('jouf', 14, 12, 0.5), ('yanbu', 12, -8, 0.7), ('bisha', -12, -2, 0.9), ('dawadmi', 0, 0, 1.1)]
B0, B1 = TL.START['res_c'] - T0 + 0.15, TL.START['res_c'] - T0 + 1.6   # carbon bar fill window (local)
SCALE = 40.0                                                             # bar track spans 0-40 % reduction
TARGET, RESULT = 30.0, 34.7


def bar_value(u):
    return RESULT * smooth(B0, B1, u)


def pass_time():
    lo, hi = B0, B1                       # first local time the bar reaches the 30 % target
    for _ in range(30):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if bar_value(mid) < TARGET else (lo, mid)
    return hi


TP = pass_time()


def result(t):
    u = t - T0
    c, _ = mix_scene(t, engineer=False)
    for site, dx, dy, t0 in TOWNS:                      # more towns light up: the grid holds at night
        x, y = M(site, dx, dy); city(c, x, y, 2, smooth(t0, t0 + 0.3, u), t)
    (ex, ey), face = M(*HOPS[-1][1]), HOPS[-1][2]
    cheer = TP <= u < TP + 1.3
    jump = -2 if cheer and int((u - TP) / 0.16) % 2 == 0 else 0
    talk = speaking(t) and int(u / 0.11) % 2 == 0
    engineer_mini(c, ex, ey + jump, facing=face, mouth=talk or cheer, arm='up' if cheer else 'point')
    if cheer:                                            # sparkles around the engineer
        for i in range(6):
            a = i * 60 + (u - TP) * 200
            r = 9 + (u - TP) * 10
            c.px(ex + r * math.cos(math.radians(a)), ey - 12 + r * math.sin(math.radians(a)), mix(WIND, BG, (u - TP) / 1.3))

    def panel(img):
        from scenes import fonts
        f = fonts()
        d = ImageDraw.Draw(img)
        text(img, 'PROJECT SCENARIO • APPROXIMATE RESULTS', (100, 64), f['mono_s'], MUTED, shadow=BG, sh=3)
        if u < TL.START['res_b'] - T0:
            if u >= 0.35:
                text(img, 'THE RESULT?', (96, 120), f['h3'], TEXT, shadow=BG)
            return
        a = TL.START['res_b'] - T0
        n = int(round(125 * smooth(a, a + 0.9, u)))
        text(img, f'{n}', (96, 120), f['h3'], WIND, shadow=BG)
        text(img, 'TWh / YR', (330, 160), f['mono'], TEXT, shadow=BG, sh=3)
        text(img, 'CLEAN POWER', (100, 225), f['lab'], TEXT, shadow=BG, sh=4)
        if u >= B0 - 0.15:
            v = bar_value(u)
            text(img, f'≈{int(round(v))}%', (96, 330), f['h3'], WIND if u >= TP else TEXT, shadow=BG)
            text(img, 'LOWER EMISSIONS', (100, 435), f['lab'], TEXT, shadow=BG, sh=4)
            x0, y0, w = 100, 520, 640
            d.rectangle([x0, y0, x0 + w, y0 + 30], fill=hx('2A2F55'))
            d.rectangle([x0, y0, x0 + int(w * v / SCALE), y0 + 30], fill=WIND if u >= TP else CO2)
            tx = x0 + int(w * TARGET / SCALE)
            d.rectangle([tx - 3, y0 - 14, tx + 3, y0 + 44], fill=WIND if u >= TP else TEXT)
            text(img, 'TARGET ≥30%', (tx - 120, y0 + 52), f['mono_s'], WIND if u >= TP else TEXT, shadow=BG, sh=3)
            text(img, 'OIL-FIRST · INCL. LIFECYCLE CO₂', (x0, y0 + 92), f['mono_s'], MUTED, shadow=BG, sh=3)
        r = TL.START['res_d'] - T0
        if u >= r:
            n = int(round(504 * smooth(r, r + 0.9, u)))
            text(img, f'≈{n * 1000:,}', (96, 680), f['h3'], OIL, shadow=BG)
            text(img, 'BARRELS / DAY FREED', (100, 785), f['lab'], TEXT, shadow=BG, sh=4)

    return c, dict(zoom=1, overlays=[panel])
