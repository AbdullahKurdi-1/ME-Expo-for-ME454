"""Frame composition: logical canvas -> optional integer camera zoom -> 1920x1080, then crisp text overlays.

Every scene function returns (canvas, shot) where
  canvas : 480x270 logical Canvas
  shot   : dict(zoom=int, cx=int, cy=int, overlays=[callables taking an ImageDraw/Image], layout)
"""
from PIL import Image, ImageDraw
from px import *

W, H, S = 1920, 1080, 4          # output size, pixels per logical pixel


def smooth(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def clamp(v, a, b):
    return min(b, max(a, v))


def camera(canvas, zoom=1, cx=240, cy=135):
    """Integer zoom into the logical canvas, then scale to the output with nearest neighbour."""
    if zoom == 1:
        return canvas.im.resize((W, H), Image.NEAREST)
    cw, ch = canvas.w // zoom, canvas.h // zoom
    x0 = int(clamp(cx - cw // 2, 0, canvas.w - cw)); y0 = int(clamp(cy - ch // 2, 0, canvas.h - ch))
    return canvas.im.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.NEAREST)


def text(img, s, xy, font, fill=TEXT, shadow=None, anchor='la', sh=6):
    d = ImageDraw.Draw(img)
    if shadow:
        d.text((xy[0] + sh, xy[1] + sh), s, font=font, fill=shadow, anchor=anchor)
    d.text(xy, s, font=font, fill=fill, anchor=anchor)


def block_box(img, x, y, w, h, border=TEXT, fill=BG2, b=8):
    """Pixel-style box: thick border on the 4px grid with notched corners."""
    d = ImageDraw.Draw(img)
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=border)
    d.rectangle([x + b, y + b, x + w - b - 1, y + h - b - 1], fill=fill)
    for cx_, cy_ in ((x, y), (x + w - b, y), (x, y + h - b), (x + w - b, y + h - b)):
        d.rectangle([cx_, cy_, cx_ + b - 1, cy_ + b - 1], fill=fill if False else BG)


def compose(scene):
    canvas, shot = scene
    img = camera(canvas, shot.get('zoom', 1), shot.get('cx', 240), shot.get('cy', 135))
    for ov in shot.get('overlays', []):
        ov(img)
    return img
