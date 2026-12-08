"""Builds the cached terrain sprite for the Saudi map: sea, desert ripples, mountains, rugged NEOM corner."""
import functools
from PIL import Image, ImageDraw
from px import *
from map import *

LAND, LAND_L, LAND_D = hx('2A2D66'), hx('343974'), hx('222558')
SEA, SEA_L = hx('14275E'), hx('1A3170')
COAST = hx('6A74C0')


def _hash(x, y):
    n = (x * 374761393 + y * 668265263) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n ^ (n >> 16)) & 0xFFFF


def _peaks(px, mk, lon0, lon1, lat0, lat1, n, hmin, hmax, seed, cols):
    lit, mid, dark = cols
    for i in range(n):
        h = _hash(i, seed)
        lon = lon0 + (lon1 - lon0) * ((h & 255) / 255)
        lat = lat0 + (lat1 - lat0) * (((h >> 8) & 255) / 255)
        bx, by = P(lon, lat)
        if not (0 <= bx < MW and 0 <= by < MH and mk[bx, by]):
            continue
        ph = hmin + h % (hmax - hmin + 1)
        for r in range(ph):                               # triangle: light left, dark right
            w = (ph * (r + 1)) // ph // 1 * 1 if False else (r + 1) * 3 // 4
            for dx in range(-w, w + 1):
                xx, yy = bx + dx, by - ph + r
                if 0 <= xx < MW and 0 <= yy < MH and mk[xx, yy]:
                    px[xx, yy] = lit if dx < -w // 3 else (mid if dx <= w // 3 else dark)


@functools.lru_cache(maxsize=1)
def base_map():
    im = Image.new('RGB', (MW, MH), SEA)
    px = im.load()
    for y in range(MH):                                   # sea wave dither
        for x in range(MW):
            if (x // 3 + y // 2) % 5 == 0 and _hash(x, y) % 3 == 0:
                px[x, y] = SEA_L
    mask = Image.new('L', (MW, MH), 0)
    ImageDraw.Draw(mask).polygon([P(lo, la) for lo, la in BORDER], fill=255)
    mk = mask.load()
    for y in range(MH):                                   # land + desert ripple dashes
        for x in range(MW):
            if mk[x, y]:
                col = LAND
                if (y // 2 + x // 6) % 4 == 0 and _hash(x, y) % 4 != 0:
                    col = LAND_L
                elif _hash(x, y) % 23 == 0:
                    col = LAND_D
                px[x, y] = col
    # mountains: Asir (south-west), Hejaz ridge (Red Sea side), rugged NEOM / Tabuk corner
    c1 = (hx('8A93D6'), hx('5B64AA'), hx('3E4490'))
    c2 = (hx('6C75BE'), hx('4B539A'), hx('353B80'))
    _peaks(px, mk, 41.3, 43.6, 17.4, 20.8, 26, 7, 12, 11, c1)
    _peaks(px, mk, 38.9, 40.6, 21.0, 26.0, 16, 4, 7, 23, c2)
    _peaks(px, mk, 35.1, 36.9, 27.4, 29.1, 22, 5, 9, 37, c1)
    # coastline highlight
    ImageDraw.Draw(im).line([P(lo, la) for lo, la in BORDER] + [P(*BORDER[0])], fill=COAST, width=1)
    out = im.convert('RGBA')
    ap = out.load()
    for y in range(MH):                                   # dithered fade of the sea toward the sprite edge
        for x in range(MW):
            d = min(x, y, MW - 1 - x, MH - 1 - y)
            if d < 16 and not mk[x, y] and _hash(x, y) % 16 >= d:
                ap[x, y] = (0, 0, 0, 0)
    return out
