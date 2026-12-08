# Tiny original chiptune synth (numpy only). All sounds are generated here: no samples, no third-party audio.
import numpy as np

SR = 48000


def note_hz(n):
    """MIDI note number -> Hz."""
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n, a=0.005, r=0.08, sus=1.0):
    t = np.arange(n) / SR
    e = np.minimum(1.0, t / max(a, 1e-4)) * sus
    tail = np.clip((n / SR - t) / max(r, 1e-4), 0, 1)
    return e * tail


def square(f, dur, duty=0.25, vol=0.2, a=0.005, r=0.06):
    n = int(dur * SR)
    ph = (np.arange(n) * f / SR) % 1.0
    return np.where(ph < duty, 1.0, -1.0) * env(n, a, r) * vol


def triangle(f, dur, vol=0.3, a=0.004, r=0.05):
    n = int(dur * SR)
    ph = (np.arange(n) * f / SR) % 1.0
    return (4 * np.abs(ph - 0.5) - 1) * env(n, a, r) * vol


def noise(dur, vol=0.1, r=0.03, seed=0):
    n = int(dur * SR)
    x = np.random.default_rng(seed).uniform(-1, 1, n)
    return x * env(n, 0.001, r) * vol


def sweep(f0, f1, dur, vol=0.2, duty=0.5, r=0.05):
    n = int(dur * SR)
    f = np.geomspace(f0, f1, n)
    ph = np.cumsum(f / SR) % 1.0
    return np.where(ph < duty, 1.0, -1.0) * env(n, 0.003, r) * vol


def add(buf, sig, t):
    i = int(t * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[:j - i]


# ---- sound effects -------------------------------------------------------
def sfx_place(vol=0.16):
    return np.concatenate([square(988, 0.035, 0.5, vol, r=0.01), square(1480, 0.06, 0.5, vol, r=0.05)])


def sfx_tick(vol=0.08):
    return noise(0.03, vol, r=0.02, seed=3) + square(220, 0.03, 0.5, vol * 0.6, r=0.02)


def sfx_powerup(vol=0.18):
    s = sweep(180, 1400, 0.55, vol, duty=0.25, r=0.08)
    return np.concatenate([s, square(note_hz(88), 0.25, 0.5, vol * 0.8, r=0.2)])


def sfx_chime(root=76, vol=0.16):
    out = np.zeros(int(0.9 * SR))
    for k, n in enumerate((root, root + 4, root + 7, root + 12)):
        add(out, square(note_hz(n), 0.5, 0.5, vol, r=0.4), k * 0.07)
    return out
