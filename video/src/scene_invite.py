# Invite scene (34.6-38 s): a pixel browser shows the website, the engineer presents it, a QR code invites the audience.
from PIL import Image, ImageDraw
import segno
from px import Canvas, BG, BG2, TEXT, MUTED, SOLAR, WIND, NUC, hx, mix
from render import smooth, text, S
from character import engineer_front
from scene_mix import speaking
import timeline as TL

T0 = 34.6
URL = 'https://abdullahkurdi-1.github.io/ME-Expo-for-ME454/'
BX0, BY0, BX1, BY1 = 22, 76, 270, 226        # browser window (logical px)
_HERO = None
_QR = {}


def hero():
    """The site's hero, shown inside the browser: the hook's sunset frame at half size."""
    global _HERO
    if _HERO is None:
        from scenes import hook
        c, _ = hook(1.2)
        _HERO = c.im.resize((240, 135), Image.NEAREST)
    return _HERO


def qr_image(module=8):
    """Static, high-contrast QR (error correction H) with a 4-module white quiet zone, integer module size."""
    if module not in _QR:
        q = segno.make(URL, error='h', micro=False)
        m = q.matrix
        n = len(m) + 8
        im = Image.new('RGB', (n * module, n * module), 'white')
        d = ImageDraw.Draw(im)
        for r, row in enumerate(m):
            for k, v in enumerate(row):
                if v:
                    d.rectangle([(k + 4) * module, (r + 4) * module, (k + 5) * module - 1, (r + 5) * module - 1], fill=hx('0F1330'))
        _QR[module] = im
    return _QR[module]


def invite(t):
    u = t - T0
    c = Canvas(480, 270, BG)
    for y in range(270):                                   # quiet night backdrop with dotted grid
        if y % 12 == 0:
            for x in range(0, 480, 12):
                c.px(x, y, BG2)
    rise = int(14 * (1 - smooth(0.0, 0.45, u)))           # window settles into place as we pull back
    x0, y0, x1, y1 = BX0, BY0 + rise, BX1, BY1 + rise
    c.rect(x0 - 2, y0 - 2, x1 + 2, y1 + 2, hx('0A0D24'))
    c.rect(x0, y0, x1, y1, hx('2A2F55'))
    c.rect(x0, y0, x1, y0 + 12, hx('3A4170'))
    for i, col in enumerate((hx('FF6B5E'), SOLAR, WIND)):
        c.rect(x0 + 4 + i * 6, y0 + 4, x0 + 8 + i * 6, y0 + 8, col)
    c.rect(x0 + 26, y0 + 3, x1 - 6, y0 + 10, BG)            # address bar
    c.im.paste(hero(), (x0 + 4, y0 + 13))
    show = 'show' if u > 0.35 else 'down'
    talk = speaking(t) and int(u / 0.11) % 2 == 0
    engineer_front(c, 310, 232, mouth='open' if talk else 'smile', arm_l=show, arm_r='down',
                   blink=(1.9 < u < 2.0), bob=-1 if int(u * 2) % 2 else 0)

    def over(img):
        from scenes import fonts
        f = fonts()
        d = ImageDraw.Draw(img)
        ox, oy = x0 * S, y0 * S
        text(img, 'abdullahkurdi-1.github.io/ME-Expo-for-ME454', (ox + 116, oy + 10), f['mono_s'], TEXT)
        text(img, 'THE SUN SETS.', (ox + 70, oy + 120), f['lab'], SOLAR, shadow=BG, sh=4)
        text(img, "THE GRID CAN'T.", (ox + 70, oy + 184), f['lab'], TEXT, shadow=BG, sh=4)
        chips = [('DRAG: TODAY → PLAN', WIND), ('TEST THE NIGHT', NUC), ('QUIZ', SOLAR)]
        cx = ox + 60
        for i, (s, col) in enumerate(chips):
            if u < 0.6 + i * 0.25:
                break
            w = int(d.textlength(s, font=f['mono_s'])) + 40
            d.rectangle([cx, oy + 470, cx + w, oy + 520], fill=BG, outline=col, width=4)
            text(img, s, (cx + 20, oy + 480), f['mono_s'], col)
            cx += w + 24
        if u >= 0.25:
            text(img, 'EXPLORE THE MIX.', (92, 70), f['h3'], SOLAR, shadow=BG)
        if u >= 0.9:
            text(img, 'POWER THE KINGDOM.', (92, 170), f['h3'], NUC, shadow=BG)
        if u >= 0.5:
            q = qr_image()
            qx, qy = 1630 - q.width // 2, 300
            img.paste(q, (qx, qy))
            text(img, 'SCAN TO EXPLORE', (qx + q.width // 2, qy + q.height + 30), f['mono'], TEXT, anchor='ma', shadow=BG, sh=3)
        text(img, 'ME 454 • GROUP 2', (1630, 120), f['mono'], MUTED, anchor='ma', shadow=BG, sh=4)

    return c, dict(zoom=1, overlays=[over])
