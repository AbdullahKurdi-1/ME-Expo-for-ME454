"""Single source of truth for timing. Times are seconds from the start of the film.
Edit START to retime narration; scenes read SCENES. Run `python src/timeline.py` to validate."""
import wave, os
HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(HERE, '..', 'assets', 'audio')
FPS, TOTAL = 30, 38.0

# narration phrase -> start time (s)
START = {
    'hook': 0.45, 'problem': 4.00, 'mission': 9.60,
    'solar': 15.70, 'wind': 17.80, 'night': 19.90,
    'res_a': 24.20, 'res_b': 25.25, 'res_c': 29.25, 'res_d': 31.80,
    'outro': 35.45,
}
# scene boundaries (s)
SCENES = [('hook', 0.0, 3.8), ('problem', 3.8, 9.5), ('mission', 9.5, 15.4),
          ('mix', 15.4, 23.8), ('result', 23.8, 34.6), ('invite', 34.6, 38.0)]

def dur(name):
    with wave.open(os.path.join(AUDIO, f'voice_{name}.wav')) as w:
        return w.getnframes() / w.getframerate()

def end(name): return START[name] + dur(name)

def scene_at(t):
    for n, a, b in SCENES:
        if a <= t < b: return n, (t - a) / (b - a), t - a
    return SCENES[-1][0], 1.0, t - SCENES[-1][1]

if __name__ == '__main__':
    prev = 0
    for k, s in sorted(START.items(), key=lambda kv: kv[1]):
        e = end(k)
        flag = 'OVERLAP' if s < prev else 'ok'
        print(f'{k:8s} {s:6.2f} -> {e:6.2f}  ({dur(k):.2f}s)  gap {s-prev:4.2f}  {flag}')
        assert s >= prev, f'{k} overlaps previous phrase'
        prev = e
    print('last speech ends', round(prev, 2), 'of', TOTAL); assert prev <= TOTAL
