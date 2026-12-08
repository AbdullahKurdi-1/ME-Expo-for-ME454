# Builds the soundtrack: original chiptune bed + SFX + narration, with the music ducked under the voice.
# Run: python3 src/make_audio.py   ->  assets/audio/music.wav, assets/audio/sfx.wav, out/mix.wav
import os, sys, wave
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from synth import SR, note_hz, square, triangle, noise, sweep, add, sfx_place, sfx_tick, sfx_powerup, sfx_chime
from render import smooth
import timeline as TL

N = int(TL.TOTAL * SR)
ROOT = os.path.join(os.path.dirname(__file__), '..')
MINOR = {'Am': (45, [57, 60, 64]), 'F': (41, [53, 57, 60]), 'C': (48, [55, 60, 64]), 'G': (43, [55, 59, 62])}
PAUSE = (2.3, 3.6)                                   # musical pause after the hook line


def groove(buf, t0, t1, prog, hats=False, bright=False):
    t, i = t0, 0
    while t < t1 - 1e-6:
        root, tones = MINOR[prog[(i // 8) % len(prog)]]
        add(buf, triangle(note_hz(root if i % 2 == 0 else root + 12), 0.22, 0.22), t)
        arp = tones[i % 3] + (12 if bright else 0) + 12
        add(buf, square(note_hz(arp), 0.12, 0.125, 0.045, r=0.08), t)
        if hats and i % 2 == 1:
            add(buf, noise(0.04, 0.035, r=0.03, seed=i), t)
        t += 0.25; i += 1


def music():
    m = np.zeros(N)
    for k, n in enumerate((69, 64, 60, 57, 52, 48)):              # descending "sunset" arpeggio
        add(m, square(note_hz(n), 0.32, 0.25, 0.05, r=0.25), 0.1 + k * 0.33)
    for b in range(4):
        add(m, triangle(note_hz(45), 0.45, 0.2, r=0.3), b * 0.5)
    add(m, sweep(900, 140, 0.9, 0.05, r=0.3), 1.25)                # solar output drains
    groove(m, PAUSE[1], 15.4, ['Am', 'F', 'C', 'G'])
    groove(m, 15.4, 23.8, ['Am', 'F', 'C', 'G'], hats=True)
    groove(m, 23.8, 37.0, ['C', 'G', 'Am', 'F'], hats=True, bright=True)
    for n in (48, 55, 60, 64, 67):                                 # final held C chord
        add(m, square(note_hz(n + 12), 1.0, 0.25, 0.035, a=0.02, r=0.9), 37.0)
    add(m, triangle(note_hz(36), 1.0, 0.25, r=0.9), 37.0)
    return m


def build_ticks():
    from scene_mix import mix_scene  # noqa: F401  (keeps the build window in one place: scene_mix)
    times, last = [], 1
    for k in range(2000):
        u = 4.6 + k * 0.001
        yr = 1 + int(7 * smooth(4.7, 6.3, u))
        if yr != last:
            times.append(15.4 + u); last = yr
    return times


def sfx():
    s = np.zeros(N)
    from scene_problem import PLANTS
    from scene_mix import SOLAR_SITES, WIND_SITES
    from scene_result import TP, T0 as RT0
    for p in PLANTS:
        add(s, sfx_place(0.12), 3.8 + p[4])
    for p in SOLAR_SITES + WIND_SITES:
        add(s, sfx_place(0.12), 15.4 + p[-1])
    for t in build_ticks():
        add(s, sfx_tick(), t)
    add(s, sfx_powerup(), 15.4 + 6.35)
    add(s, sfx_place(0.1), 15.4 + 6.7)                              # batteries placed
    add(s, sweep(600, 120, 0.4, 0.06, r=0.2), 15.4 + 6.95)           # two oil plants retire
    for t in (TL.START['res_b'], TL.START['res_d']):
        add(s, sfx_place(0.1), t)
    add(s, sfx_chime(76, 0.15), RT0 + TP)                           # carbon target passed
    for k in range(3):
        add(s, sfx_place(0.08), 34.6 + 0.6 + k * 0.25)               # feature chips
    add(s, sfx_chime(72, 0.12), 37.55)                              # final chime
    return s


def voice():
    v = np.zeros(N)
    gate = np.zeros(N)
    for name, t0 in TL.START.items():
        with wave.open(os.path.join(ROOT, 'assets/audio', f'voice_{name}.wav')) as w:
            sr = w.getframerate()
            x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
        x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
        add(v, x, t0)
        add(gate, np.ones(len(x)), t0)
    v *= 0.72 / max(1e-6, np.abs(v).max())
    k = int(0.15 * SR)                                              # 150 ms ramps for the duck
    gate = np.convolve(np.clip(gate, 0, 1), np.ones(k) / k, mode='same')
    return v, gate


def write(path, x):
    x = np.clip(x, -1, 1)
    st = np.repeat((x * 32767).astype(np.int16)[:, None], 2, axis=1)
    with wave.open(path, 'w') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())


if __name__ == '__main__':
    m, s = music(), sfx()
    v, gate = voice()
    i0, i1 = int(PAUSE[0] * SR), int(PAUSE[1] * SR)
    m[i0:i1] = 0
    duck = 1.0 - 0.75 * gate
    mix = v + m * 0.45 * duck + s
    fade = np.clip((TL.TOTAL - np.arange(N) / SR) / 0.35, 0, 1)
    mix *= fade
    peak = np.abs(mix).max()
    if peak > 0.98:
        mix *= 0.98 / peak
    write(os.path.join(ROOT, 'assets/audio/music.wav'), m)
    write(os.path.join(ROOT, 'assets/audio/sfx.wav'), s)
    os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
    write(os.path.join(ROOT, 'out/mix.wav'), mix)
    print('peak', round(float(peak), 3), 'len', N / SR)
