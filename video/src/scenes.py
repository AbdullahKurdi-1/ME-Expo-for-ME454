"""Scenes. Each scene is a pure function of time t (seconds since film start) -> (canvas, shot)."""
import math
from px import *
from render import *
from character import *
from world import *
import timeline as TL

F_HEAD = None


def fonts():
    global F_HEAD
    if F_HEAD is None:
        F_HEAD = dict(h1=font_archivo(128), h2=font_archivo(112), mono=font_mono(34), mono_s=font_mono(26), big=font_archivo(200), lab=font_archivo(56), h3=font_archivo(90))
    return F_HEAD


def talk(t, t0, t1, rate=0.11):
    """Mouth open/closed flapping while a phrase is playing."""
    return 'open' if (t0 <= t < t1 and int((t - t0) / rate) % 2 == 0) else 'closed'


def hud_solar(level):
    def ov(img):
        f = fonts()
        x, y, w, h = 1352, 44, 528, 176
        block_box(img, x, y, w, h, border=TEXT if level > .02 else CO2)
        text(img, 'SOLAR OUTPUT', (x + 36, y + 28), f['mono'], MUTED)
        d = ImageDraw.Draw(img)
        n = 20
        for i in range(n):                                   # 20 pixel blocks
            on = i < round(level * n)
            col = SOLAR if on else hx('2A2F55')
            d.rectangle([x + 36 + i * 23, y + 96, x + 36 + i * 23 + 18, y + 136], fill=col)
        pct = f'{int(level * 100):d}%'
        text(img, pct, (x + w - 36, y + 28), f['mono'], SOLAR if level > .02 else CO2, anchor='ra')
    return ov


def headline(lines):
    """lines: list of (string, colour, y)"""
    def ov(img):
        f = fonts()
        for s, col, y in lines:
            text(img, s, (96, y), f['h1'], col, shadow=BG, sh=8)
    return ov


def skyline(c, x, base, lit):
    towers = [(0, 9, 28), (10, 8, 40), (19, 10, 22), (30, 7, 34), (38, 9, 18)]
    for dx, w, h in towers:
        c.rect(x + dx, base - h, x + dx + w, base, hx('1A2152'))
        for wy in range(base - h + 3, base - 3, 5):
            for wx in range(x + dx + 2, x + dx + w - 2, 3):
                if lit(wx, wy):
                    c.px(wx, wy, TEXT)


def ground_detail(c, k):
    """Dry shrubs, rocks and a dune ripple line so the foreground is not empty."""
    dark = mix(hx('4A3560'), hx('1A2152'), k); light = mix(hx('6B4A7A'), hx('26306A'), k)
    for i, x in enumerate((24, 70, 118, 214, 300, 360, 410, 452)):
        y = 240 + (i * 7) % 18
        c.rect(x, y - 3, x + 1, y, dark); c.rect(x - 2, y - 5, x - 1, y - 2, dark); c.rect(x + 2, y - 4, x + 3, y - 1, dark)
    for x, y, w in ((40, 258, 9), (180, 252, 7), (330, 262, 11), (440, 256, 8)):
        c.rect(x, y, x + w, y + 3, dark); c.rect(x + 1, y - 1, x + w - 2, y, light)
    for y in (246, 262):
        for x in range(0, c.w, 24):
            c.rect(x + (y % 8), y, x + (y % 8) + 6, y + 1, dark)


def hook(t):
    frame = int(t * TL.FPS)
    k = smooth(0.2, 3.4, t)
    c = Canvas(480, 270, BG)
    HOR = 200
    sky(c, HOR, k)
    stars(c, smooth(1.2, 3.0, t), frame, HOR)
    sun(c, 352, int(150 + 62 * smooth(0.05, 1.9, t)))
    far = mix(hx('5C3F72'), hx('1D2350'), k); near = mix(hx('3B2A50'), hx('141A40'), k)
    dunes(c, 196, [(5, .022, 0.5, far, 4)], t)
    # turbine + skyline sit on the far dunes
    turbine(c, 420, 197, 26, frame * .09, mix(TEXT, MUTED, k * .5))
    def lit(wx, wy):
        return not (t > 3.0 and (wx * 7 + wy * 3 + frame // 3) % 4 == 0)
    skyline(c, 14, 196, lit)
    dunes(c, 214, [(4, .03, 2.0, near, 0)], t)
    c.rect(0, 232, c.w, c.h, mix(hx('2E2244'), hx('0F1330'), k))
    ground_detail(c, k)
    level = 1 - smooth(0.25, 1.7, t)
    solar_panels(c, 262, 218, 5, level)
    # ---- the engineer ----
    bob = -1 if (frame // 10) % 2 == 0 else 0
    if t < 1.5:
        blink = 0.85 < t < 0.97
        sag = 1 if t > 1.2 else 0                                  # shoulders sink when the light fades
        engineer_side(c, 150, 236, facing=1, mouth='closed', blink=blink, bob=bob + sag)
    else:
        look = 1 if t < 1.75 else 0
        mouth = talk(t, 1.62, 2.28)
        if t >= 2.4:
            mouth = 'smile'
        arm = 'show' if t >= 2.4 else 'down'
        engineer_front(c, 150, 236, mouth=mouth, blink=(2.9 < t < 3.0), arm_l='down', arm_r=arm, look=look, bob=bob)
    ov = [hud_solar(level)]
    lines = []
    if t >= 0.45:
        lines.append(('THE SUN SETS.', TEXT, 70))
    if t >= 1.58:
        lines.append(('THE GRID CAN’T.', NUC, 230))
    if lines:
        ov.append(headline(lines))
    shot = dict(zoom=1, overlays=ov)
    if t >= 1.5:
        shot.update(zoom=2, cx=170, cy=205)
    return c, shot


def _registry():
    from scene_problem import problem
    from scene_mission import mission
    from scene_mix import mix_scene
    from scene_result import result
    from scene_invite import invite
    return {'invite': invite, 'hook': hook, 'problem': problem, 'mission': mission, 'mix': mix_scene, 'result': result}


def scene_for(t, name=None):
    reg = _registry()
    name = name or TL.scene_at(t)[0]
    fn = reg.get(name) or reg[list(reg)[-1]]          # scenes not built yet reuse the last built one
    return fn(t)


def _blocks(img_a, img_b, p, bs=32):
    """Pixel-block dissolve between two full-size frames (p: 0 -> a, 1 -> b)."""
    from PIL import Image
    gw, gh = img_a.width // bs, img_a.height // bs
    m = Image.new('L', (gw, gh), 0)
    for y in range(gh):
        for x in range(gw):
            n = ((x * 73856093) ^ (y * 19349663)) & 0xFFFF
            if n / 65535.0 < p:
                m.putpixel((x, y), 255)
    return Image.composite(img_b, img_a, m.resize(img_a.size, Image.NEAREST))


TRANS = 0.5


def frame_at(t, captions=True):
    """Final 1920x1080 frame (pixel-block dissolve into each new scene), captions burned in."""
    img = _frame(t)
    if captions:
        import captions as CAP
        CAP.draw(img, t)
    return img


def _frame(t):
    names = [n for n, a, b in TL.SCENES]
    name, _, local = TL.scene_at(t)
    i = names.index(name)
    cur = compose(scene_for(t, name))
    if i > 0 and local < TRANS:
        prev = compose(scene_for(t, names[i - 1]))
        return _blocks(prev, cur, local / TRANS)
    return cur
