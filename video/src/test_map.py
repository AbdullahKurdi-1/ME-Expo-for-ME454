import sys; sys.path.insert(0, 'src')
from px import *
from map import *
from terrain import base_map
from render import camera, text
print('map sprite', MW, MH)
c = Canvas(480, 270, BG)
ox, oy = 110, 28
c.blit(base_map(), ox, oy)
cols = {'neom': NUC, 'khor': NUC, 'dumat': WIND, 'yanbu': WIND, 'jouf': SOLAR, 'sudair': SOLAR, 'shuaibah': SOLAR, 'bisha': SOLAR,
        'riyadh': TEXT, 'jeddah': TEXT, 'dammam': TEXT, 'rabigh': BATT, 'dawadmi': BATT}
for n, col in cols.items():
    x, y = pt(n); c.rect(ox + x - 2, oy + y - 2, ox + x + 3, oy + y + 3, INK); c.rect(ox + x - 1, oy + y - 1, ox + x + 2, oy + y + 2, col)
im = camera(c)
f = font_mono(24)
for n in ('neom', 'khor', 'jeddah', 'riyadh', 'bisha', 'jouf', 'dammam'):
    x, y = pt(n); text(im, n.upper(), ((ox + x + 5) * 4, (oy + y - 4) * 4), f, TEXT, shadow=BG, sh=3)
im.save('out/test_map.png')
