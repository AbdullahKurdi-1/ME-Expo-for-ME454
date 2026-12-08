# Vertical 1080x1920 adaptation: the 16:9 scene sits in the middle, with a title band above,
# larger captions + chapter label below, and a full-size QR code during the invite.
# Run after make_audio.py: python3 src/make_vertical.py
import os, sys, subprocess
from multiprocessing import Pool
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
import timeline as TL
from px import BG, TEXT, MUTED, SOLAR, WIND, NUC, CO2, font_archivo, font_mono, hx

ROOT = os.path.join(os.path.dirname(__file__), '..')
CHAPTER = {'hook': ('', TEXT), 'problem': ('01  THE PROBLEM', CO2), 'mission': ('02  THE MISSION', WIND),
           'mix': ('03  THE MIX', SOLAR), 'result': ('04  THE RESULT', WIND), 'invite': ('05  EXPLORE', NUC)}
_F = {}


def F():
    if not _F:
        _F.update(t=font_archivo(92), cap=font_archivo(56, weight=700), ch=font_mono(40), s=font_mono(34))
    return _F


def wrap(d, s, font, width):
    words, lines, cur = s.split(), [], ''
    for w in words:
        trial = (cur + ' ' + w).strip()
        if d.textlength(trial, font=font) <= width or not cur:
            cur = trial
        else:
            lines.append(cur); cur = w
    return lines + [cur]


def vframe(t):
    from scenes import frame_at
    import captions as CAP
    from scene_invite import qr_image
    f = F()
    img = Image.new('RGB', (1080, 1920), BG)
    d = ImageDraw.Draw(img)
    d.text((540, 190), 'THE SUN SETS.', font=f['t'], fill=SOLAR, anchor='mm')
    d.text((540, 300), "THE GRID CAN'T.", font=f['t'], fill=NUC, anchor='mm')
    scene = frame_at(t, captions=False).convert('RGB').resize((1080, 608), Image.LANCZOS)
    img.paste(scene, (0, 420))
    name, _, local = TL.scene_at(t)
    ch, col = CHAPTER[name]
    if ch:
        d.text((540, 1080), ch, font=f['ch'], fill=col, anchor='mm')
    for a, b, s in CAP.cues():
        if a <= t < b:
            for i, line in enumerate(wrap(d, s, f['cap'], 960)):
                d.text((540, 1180 + i * 74), line, font=f['cap'], fill=TEXT, anchor='mm')
            break
    if name == 'invite' and local >= 0.5:
        q = qr_image(module=10)
        img.paste(q, (540 - q.width // 2, 1350))
        d.text((540, 1350 + q.height + 36), 'SCAN TO EXPLORE  •  ME 454 GROUP 2', font=f['s'], fill=MUTED, anchor='mm')
    else:
        d.text((540, 1840), 'ME 454 • GROUP 2  •  PROJECT SCENARIO', font=f['s'], fill=MUTED, anchor='mm')
    return img


def render(i):
    return vframe(i / TL.FPS).tobytes()


def main():
    n = int(round(TL.TOTAL * TL.FPS))
    out = os.path.join(ROOT, 'out', 'vertical_silent.mp4')
    enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                            '-s', '1080x1920', '-r', str(TL.FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow',
                            '-crf', '17', '-tune', 'animation', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    with Pool(os.cpu_count()) as pool:
        for buf in pool.imap(render, range(n), chunksize=4):
            enc.stdin.write(buf)
    enc.stdin.close(); enc.wait()
    final = os.path.join(ROOT, 'deliverables', 'the-sun-sets-the-grid-cant_vertical.mp4')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', out, '-i', os.path.join(ROOT, 'out', 'mix.wav'),
                    '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac',
                    '-b:a', '192k', '-shortest', '-movflags', '+faststart', final], check=True)
    os.remove(out)
    print('wrote', final)


if __name__ == '__main__':
    if len(sys.argv) > 1:
        for t in sys.argv[1:]:
            vframe(float(t)).save(os.path.join(ROOT, 'out', f'vstill_{float(t):05.2f}.png'))
    else:
        main()
