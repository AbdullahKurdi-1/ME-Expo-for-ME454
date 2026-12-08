"""Scene 3 - THE MISSION (9.5-15.4 s): a blueprint unfolds into the two objectives, then becomes the map."""
from PIL import Image
from px import *
from render import *
from character import engineer_front
from map import BORDER, P
from scene_problem import map_stage, OX, OY
import timeline as TL

BLUE, BLUE_L, BLUE_D = hx('1B4FA0'), hx('2C64BC'), hx('143C80')
SHEET = (176, 36, 286, 170)          # final unfolded sheet (x, y, w, h)
MAPR = (OX, OY, 246, 203)            # rectangle the sheet grows into (the map)


def lerp_rect(a, b, p):
    return tuple(int(round((a[i] + (b[i] - a[i]) * p) / 2) * 2) for i in range(4))   # snap to 2 px


def sheet(c, r, grid=1.0):
    x, y, w, h = r
    if w < 4 or h < 3:
        return
    c.rect(x, y, x + w, y + h, BLUE)
    if grid > 0:
        g = mix(BLUE, BLUE_L, grid)
        for gx in range(x + 8, x + w - 1, 10):
            c.rect(gx, y + 1, gx + 1, y + h - 1, g)
        for gy in range(y + 8, y + h - 1, 10):
            c.rect(x + 1, gy, x + w - 1, gy + 1, g)
    c.rect(x, y, x + w, y + 1, TEXT); c.rect(x, y + h - 1, x + w, y + h, TEXT)
    c.rect(x, y, x + 1, y + h, TEXT); c.rect(x + w - 1, y, x + w, y + h, TEXT)
    c.rect(x + w - 7, y + 1, x + w - 1, y + 7, BLUE_D)          # folded corner


def trace(c, p):
    """Draw the first fraction p of the Saudi outline in white on the blueprint."""
    pts = [(OX + P(lo, la)[0], OY + P(lo, la)[1]) for lo, la in BORDER] + [(OX + P(*BORDER[0])[0], OY + P(*BORDER[0])[1])]
    k = int((len(pts) - 1) * p)
    for i in range(k):
        c.line(*pts[i], *pts[i + 1], TEXT)
    if 0 < k < len(pts):
        x, y = pts[k]; c.rect(x - 1, y - 1, x + 2, y + 2, SOLAR)             # pen tip


def mission(t):
    u = t - 9.5
    frame = int(t * TL.FPS)
    base = Canvas(480, 270, BG)
    map_stage(base, frame)
    c = Canvas(480, 270, BG)
    c.im = Image.blend(base.im, Image.new('RGB', (480, 270), BG), 0.6)      # map dimmed behind the blueprint
    c.d = ImageDraw.Draw(c.im)
    # sheet geometry over time
    roll = (86, 206, 10, 4)
    if u < 0.9:
        r = None
    elif u < 1.8:
        r = lerp_rect(roll, SHEET, smooth(0.9, 1.8, u))
    elif u < 4.4:
        r = SHEET
    else:
        r = lerp_rect(SHEET, MAPR, smooth(4.4, 4.9, u))
    grid = 1.0 - smooth(4.4, 4.9, u)
    if r:
        sheet(c, r, grid)
    if u >= 4.9:
        trace(c, smooth(4.9, 5.6, u))
    if u >= 5.55:                       # blueprint dissolves into the real map in 3 stepped fades
        k = min(1.0, round((u - 5.55) / 0.12) / 3)
        c.im = Image.blend(c.im, base.im, k); c.d = ImageDraw.Draw(c.im)
    # engineer (medium shot)
    talking = TL.START['mission'] <= t < TL.end('mission') and int(u / 0.11) % 2 == 0
    if u < 0.9:
        arms = ('down', 'down') if u < 0.5 else ('hold', 'hold')
    elif u < 1.8:
        arms = ('hold', 'hold')
    else:
        arms = ('down', 'show')
    bob = -1 if (frame // 10) % 2 == 0 else 0
    if 3.3 < u < 3.6:
        bob += 1                                                            # confident nod
    engineer_front(c, 80, 238, mouth='open' if talking else ('smile' if u > 3.6 else 'closed'),
                   blink=(2.6 < u < 2.7), arm_l=arms[0], arm_r=arms[1], bob=bob)
    if 0.5 <= u < 0.9:
        c.rect(78, 214, 94, 219, BLUE); c.rect(78, 214, 80, 219, TEXT); c.rect(92, 214, 94, 219, TEXT)   # rolled blueprint
    ov = []

    def labels(img):
        from scenes import fonts
        f = fonts()
        if 1.8 <= u < 4.4:
            x0, y0 = SHEET[0] * 4, SHEET[1] * 4
            text(img, 'MISSION · PROJECT TARGETS', (x0 + 48, y0 + 40), f['mono'], MUTED)
            d = ImageDraw.Draw(img)
            if u >= 1.95:
                for i in range(4):                       # quarter icon: 1 of 4 blocks is the clean mix
                    bx = x0 + 48 + i * 40
                    if i == 0:
                        d.rectangle([bx, y0 + 132, bx + 31, y0 + 146], fill=SOLAR)
                        d.rectangle([bx, y0 + 146, bx + 31, y0 + 160], fill=WIND)
                        d.rectangle([bx, y0 + 160, bx + 31, y0 + 174], fill=NUC)
                    else:
                        d.rectangle([bx, y0 + 132, bx + 31, y0 + 174], outline=TEXT, width=4)
                text(img, '25%', (x0 + 230, y0 + 96), f['h1'], WIND, shadow=BLUE_D, sh=6)
                text(img, 'CLEAN POWER', (x0 + 234, y0 + 236), f['lab'], TEXT, shadow=BLUE_D, sh=4)
            if u >= 3.2:
                d.rectangle([x0 + 48, y0 + 392, x0 + 196, y0 + 420], fill=CO2)
                d.polygon([(x0 + 92, y0 + 436), (x0 + 152, y0 + 436), (x0 + 122, y0 + 472)], fill=WIND)
                text(img, '\u226530%', (x0 + 230, y0 + 356), f['h1'], WIND, shadow=BLUE_D, sh=6)
                text(img, 'LOWER EMISSIONS', (x0 + 234, y0 + 496), f['lab'], TEXT, shadow=BLUE_D, sh=4)
    ov.append(labels)
    return c, dict(zoom=1, overlays=ov)
