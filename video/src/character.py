"""The presenter: an original pixel character, a young Saudi engineer.

Navy overalls, white safety helmet with a cyan stripe, cyan ID badge, short neat beard.
Origin (x, y) is the feet centre. About 44 logical px tall; identical proportions in every shot.
"""
from px import *

SKIN, SKIN_D = hx('C98E5E'), hx('A8703F')
HAIR = hx('1B1A2E')
NAVY, NAVY_D, NAVY_L = hx('2A3C9A'), hx('1B2770'), hx('3F55C2')
PANTS, BOOT = hx('1D2668'), hx('2B2540')
HELM, HELM_D = hx('EEF1FF'), hx('B7BEE0')
MOUTH = hx('6B1F2A')


def _arm_front(c, x, y, side, pose, step=0):
    """side: -1 screen-left, +1 screen-right."""
    s = side
    def R(a, b, cc, dd, col):
        x0, x1 = sorted((x + a * s, x + cc * s)); c.rect(x0, y + b, x1, y + dd, col)
    if pose == 'down':
        R(8, -26, 11, -14, NAVY); R(8, -26, 9, -14, NAVY_D); R(8, -14, 11, -11, SKIN)
    elif pose == 'point':
        R(8, -26, 20, -23, NAVY); R(8, -23, 20, -22, NAVY_D); R(20, -26, 23, -23, SKIN); R(23, -26, 24, -25, SKIN)
    elif pose == 'up':
        R(10, -40, 13, -25, NAVY); R(10, -40, 11, -25, NAVY_D); R(10, -43, 13, -40, SKIN)
    elif pose == 'wave':
        off = (-2, 0, 2, 0)[step % 4]
        R(10, -38, 13, -25, NAVY); R(10, -38, 11, -25, NAVY_D); R(10 + off, -41, 13 + off, -38, SKIN)
    elif pose == 'hold':
        R(4, -22, 11, -19, NAVY); R(4, -19, 11, -18, NAVY_D); R(1, -22, 4, -19, SKIN)
    elif pose == 'show':      # open palm presenting to the side, lower than point
        R(8, -24, 18, -21, NAVY); R(18, -25, 22, -20, SKIN)


def engineer_front(c, x, y, mouth='closed', blink=False, arm_l='down', arm_r='down', look=0, bob=0, step=0, walk=0):
    y += bob
    def R(x0, y0, x1, y1, col):
        c.rect(x + x0, y + y0, x + x1, y + y1, col)
    # legs + boots (walk lifts one boot)
    ll = 2 if walk == 1 else 0
    lr = 2 if walk == 3 else 0
    R(-6, -10, -1, -3 - ll, PANTS); R(1, -10, 6, -3 - lr, PANTS)
    R(-7, -3 - ll, -1, -ll, BOOT); R(1, -3 - lr, 7, -lr, BOOT)
    # arms behind torso when hanging; torso; arms in front otherwise
    _arm_front(c, x, y, -1, arm_l, step); _arm_front(c, x, y, 1, arm_r, step)
    R(-8, -27, 8, -10, NAVY); R(-8, -27, -6, -10, NAVY_D); R(6, -27, 8, -10, NAVY_D)
    R(-3, -27, 3, -25, NAVY_L); R(-1, -25, 1, -10, NAVY_D)
    R(-8, -18, 8, -16, NUC); R(-8, -16, 8, -15, shade(NUC, .6))
    R(3, -24, 7, -20, NUC); R(4, -23, 6, -21, TEXT); R(5, -22, 6, -21, INK)     # cyan ID badge
    # head
    R(-7, -40, 7, -27, SKIN); R(-7, -30, 7, -27, SKIN_D)
    R(-8, -36, -7, -32, SKIN); R(7, -36, 8, -32, SKIN)
    R(-7, -34, -5, -27, HAIR); R(5, -34, 7, -27, HAIR); R(-5, -29, 5, -27, HAIR)    # sideburns + short beard
    R(-3, -31, 3, -30, SKIN_D)
    if blink:
        R(-5 + look, -35, -2 + look, -34, HAIR); R(2 + look, -35, 5 + look, -34, HAIR)
    else:
        R(-5, -36, -2, -33, TEXT); R(2, -36, 5, -33, TEXT)
        p = 1 if look > 0 else (-1 if look < 0 else 0)
        R(-4 + p, -36, -3 + p, -34, INK); R(3 + p, -36, 4 + p, -34, INK)
    R(-5, -38, -2, -37, HAIR); R(2, -38, 5, -37, HAIR)
    if mouth == 'open':
        R(-2, -32, 2, -29, MOUTH); R(-2, -32, 2, -31, TEXT)
    elif mouth == 'wow':
        R(-2, -33, 2, -29, MOUTH)
    elif mouth == 'smile':
        R(-3, -32, 3, -31, MOUTH); R(-4, -33, -3, -32, MOUTH); R(3, -33, 4, -32, MOUTH)
    else:
        R(-2, -31, 2, -30, MOUTH)
    # helmet
    R(-8, -41, 8, -38, HELM); R(-7, -45, 7, -41, HELM); R(-5, -47, 5, -45, HELM)
    R(-7, -44, -5, -41, HELM_D); R(-9, -39, 9, -38, HELM_D)
    R(-1, -47, 1, -41, NUC)


FOOT = {0: (0, 0, 0, 0), 1: (-3, 3, 0, 0), 2: (0, 0, 0, 2), 3: (3, -3, 0, 0), 4: (0, 0, 2, 0)}


def engineer_side(c, x, y, facing=1, mouth='closed', blink=False, arm='down', walk=0, bob=0, step=0, look_up=0):
    """Profile view. walk: 0 idle, 1..4 walk-cycle phases. arm: front arm pose."""
    y += bob
    f = facing
    def R(x0, y0, x1, y1, col):
        a, b = (x + x0, x + x1) if f == 1 else (x - x1, x - x0)
        c.rect(a, y + y0, b, y + y1, col)
    xb, xf, lb, lf = FOOT[walk]
    # back leg then front leg
    R(-3 + xb, -10, 2 + xb, -3 - lb, shade(PANTS, .75)); R(-3 + xb, -3 - lb, 4 + xb, -lb, shade(BOOT, .8))
    R(-2 + xf, -10, 3 + xf, -3 - lf, PANTS); R(-2 + xf, -3 - lf, 5 + xf, -lf, BOOT)
    # back arm (swings opposite)
    sw = {0: 0, 1: 3, 2: 0, 3: -3, 4: 0}[walk]
    R(-2 - sw, -26, 2 - sw, -14, shade(NAVY, .75)); R(-2 - sw, -14, 2 - sw, -11, shade(SKIN, .8))
    # torso
    R(-5, -27, 5, -10, NAVY); R(-5, -27, -3, -10, NAVY_D)
    R(-5, -18, 5, -16, NUC); R(-5, -16, 5, -15, shade(NUC, .6))
    R(1, -24, 5, -20, NUC); R(2, -23, 4, -21, TEXT)                              # ID badge on the chest
    # head (profile)
    R(-5, -40, 5, -27, SKIN); R(-5, -30, 5, -27, SKIN_D)
    R(-6, -40, -3, -35, HAIR); R(-5, -34, -3, -30, HAIR); R(-3, -30, 3, -27, HAIR)                          # back hair + beard
    R(-2, -35, 0, -32, SKIN_D)                                                   # ear
    R(5, -34, 7, -32, SKIN)                                                      # nose
    ey = -37 - look_up
    if blink:
        R(2, ey + 2, 4, ey + 3, HAIR)
    else:
        R(2, ey, 4, ey + 3, TEXT); R(3, ey + 1, 4, ey + 3, INK)
    R(1, ey - 2, 5, ey - 1, HAIR)                                                # brow
    if mouth == 'open':
        R(3, -31, 5, -28, MOUTH)
    elif mouth == 'smile':
        R(3, -31, 5, -30, MOUTH); R(5, -32, 6, -31, MOUTH)
    elif mouth == 'wow':
        R(3, -32, 5, -28, MOUTH)
    else:
        R(3, -31, 5, -30, MOUTH)
    # helmet with forward brim
    R(-7, -42, 6, -39, HELM); R(-6, -46, 5, -42, HELM); R(-4, -48, 3, -46, HELM)
    R(-6, -45, -4, -42, HELM_D); R(-7, -40, 9, -39, HELM_D)
    R(-1, -48, 1, -42, NUC)
    # front arm
    if arm == 'down':
        R(-2 + sw, -26, 2 + sw, -14, NAVY); R(-2 + sw, -14, 2 + sw, -11, SKIN)
    elif arm == 'point':
        R(2, -26, 14, -23, NAVY); R(14, -26, 17, -23, SKIN); R(17, -26, 18, -25, SKIN)
    elif arm == 'up':
        R(2, -26, 14, -23, NAVY); R(14, -29, 17, -23, SKIN)
    elif arm == 'hold':
        R(1, -22, 9, -19, NAVY); R(9, -23, 12, -19, SKIN)


def engineer_mini(c, x, y, facing=1, walk=0, mouth=False, arm=None, bob=0, blink=False):
    """Map-scale engineer (~20 px tall). Same colours, helmet and badge as the large sprite."""
    y += bob
    def R(x0, y0, x1, y1, col):
        a, b = (x + x0, x + x1) if facing == 1 else (x - x1, x - x0)
        c.rect(a, y + y0, b, y + y1, col)
    la, lb = {0: (0, 0), 1: (-1, 1), 2: (0, 0), 3: (1, -1), 4: (0, 0)}[walk]
    up_a = 1 if walk == 2 else 0
    up_b = 1 if walk == 4 else 0
    R(-3 + la, -5, -1 + la, -up_a, PANTS); R(1 + lb, -5, 3 + lb, -up_b, PANTS)
    R(-3 + la, -1 - up_a, -1 + la + 1, -up_a, BOOT); R(1 + lb, -1 - up_b, 3 + lb + 1, -up_b, BOOT)
    R(-4, -12, 4, -5, NAVY); R(-4, -12, -3, -5, NAVY_D)
    R(-4, -8, 4, -7, NUC); R(1, -11, 3, -9, NUC)
    if arm == 'point':
        R(3, -11, 9, -10, NAVY); R(9, -11, 11, -10, SKIN)
    elif arm == 'up':
        R(3, -16, 5, -10, NAVY); R(3, -18, 5, -16, SKIN)
    else:
        R(-5, -11, -4, -6, NAVY); R(4, -11, 5, -6, NAVY)
    R(-3, -17, 3, -12, SKIN); R(-3, -13, 3, -12, HAIR)
    ey = -15
    if blink:
        R(-1, ey, 0, ey + 1, HAIR); R(1, ey, 2, ey + 1, HAIR)
    else:
        R(-1, ey, 0, ey + 1, INK); R(1, ey, 2, ey + 1, INK)
    if mouth:
        R(0, -13, 2, -12, MOUTH)
    R(-4, -19, 4, -16, HELM); R(-3, -20, 3, -19, HELM); R(-5, -17, 5, -16, HELM_D); R(0, -20, 1, -16, NUC)
