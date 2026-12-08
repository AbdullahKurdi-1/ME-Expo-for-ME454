import sys; sys.path.insert(0, 'src')
from px import *
from character import *
c = Canvas(300, 70, BG2)
poses = [
 ('front', dict(mouth='closed')), ('front', dict(mouth='open', arm_r='point')), ('front', dict(blink=True, mouth='smile')),
 ('front', dict(mouth='wow', arm_l='up', arm_r='up')), ('front', dict(mouth='open', arm_r='hold', arm_l='hold')),
 ('side', dict(walk=1)), ('side', dict(walk=2)), ('side', dict(walk=3, arm='point', mouth='open')),
 ('side', dict(walk=0, look_up=1, mouth='wow')),
]
for i, (v, kw) in enumerate(poses):
    x = 18 + i * 31
    if v == 'front': engineer_front(c, x, 62, **kw)
    else: engineer_side(c, x, 62, facing=1, **kw)
engineer_side(c, 280, 62, facing=-1, walk=2, mouth='smile')
c.upscale(6).save('out/test_character.png')
