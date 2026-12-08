# Renders every frame and encodes the final MP4 with the soundtrack.
# Run: python3 src/make_audio.py && python3 src/make_video.py
import os, sys, subprocess
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(__file__))
import timeline as TL

ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'out')
DELIV = os.path.join(ROOT, 'deliverables')
NAME = 'the-sun-sets-the-grid-cant'


def render(i):
    from scenes import frame_at
    return frame_at(i / TL.FPS).convert('RGB').tobytes()


def main(workers=None):
    n = int(round(TL.TOTAL * TL.FPS))
    silent = os.path.join(OUT, NAME + '_silent.mp4')
    enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                            '-s', '1920x1080', '-r', str(TL.FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-tune', 'animation',
                            '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent], stdin=subprocess.PIPE)
    with Pool(workers or os.cpu_count()) as pool:
        for k, buf in enumerate(pool.imap(render, range(n), chunksize=4)):
            enc.stdin.write(buf)
            if k % 150 == 0:
                print('frame', k, '/', n, flush=True)
    enc.stdin.close(); enc.wait()
    final = os.path.join(DELIV, NAME + '.mp4')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', silent, '-i', os.path.join(OUT, 'mix.wav'),
                    '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000',
                    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final], check=True)
    os.remove(silent)
    print('wrote', final)


if __name__ == '__main__':
    main()
