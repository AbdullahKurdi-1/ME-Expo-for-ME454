# Burned-in captions and the SRT file, both generated from the narration timeline.
from PIL import ImageDraw
from px import font_archivo, hx
import timeline as TL

CHUNKS = {
    'hook':    ["The sun sets. The grid can't."],
    'problem': ["In our model, the kingdom needs", "500 terawatt-hours a year,", "all from oil and gas."],
    'mission': ["Our mission: replace a quarter", "with clean power,", "and cut emissions by at least 30%."],
    'solar':   ["Solar works by day."],
    'wind':    ["Wind complements it."],
    'night':   ["Nuclear and batteries carry the night,", "replacing oil first."],
    'res_a':   ["The result?"],
    'res_b':   ["125 terawatt-hours", "of clean electricity,"],
    'res_c':   ["about 35% lower emissions,"],
    'res_d':   ["and roughly half a million barrels", "of oil freed each day."],
    'outro':   ["Explore the mix. Power the kingdom."],
}
_F = None


def cues():
    out = []
    for name, chunks in CHUNKS.items():
        a, b = TL.START[name], TL.end(name)
        total = sum(len(s) for s in chunks)
        t = a
        for s in chunks:
            d = (b - a) * len(s) / total
            out.append((t, t + d, s))
            t += d
    # hold each cue until the next starts (max 0.6 s extra) so captions don't flicker
    held = []
    for i, (a, b, s) in enumerate(out):
        nxt = out[i + 1][0] if i + 1 < len(out) else TL.TOTAL
        held.append((a, min(nxt, b + 0.6), s))
    return held


def draw(img, t):
    global _F
    if _F is None:
        _F = font_archivo(46, weight=700)
    for a, b, s in cues():
        if a <= t < b:
            d = ImageDraw.Draw(img)
            w = d.textlength(s, font=_F)
            x0, y0 = 960 - w / 2 - 28, 966
            d.rectangle([x0, y0, x0 + w + 56, y0 + 74], fill=hx('0A0D24'))
            d.text((960, y0 + 37), s, font=_F, fill=hx('EEF1FF'), anchor='mm')
            return


def _ts(x):
    ms = int(round(x * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def write_srt(path):
    with open(path, 'w', encoding='utf-8') as fh:
        for i, (a, b, s) in enumerate(cues(), 1):
            fh.write(f'{i}\n{_ts(a)} --> {_ts(b)}\n{s}\n\n')


if __name__ == '__main__':
    write_srt('out/captions.srt')
    print(open('out/captions.srt').read()[:400])
