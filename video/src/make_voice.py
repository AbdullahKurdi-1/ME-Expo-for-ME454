import sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
sys.path.insert(0, 'src')
from narration import LINES, VOICE, SPEED
T = '/tmp/claude-0/s/158910720891/scratchpad/tts/'
k = Kokoro(T + 'kokoro-v1.0.onnx', T + 'voices-v1.0.bin')
voice = sys.argv[1] if len(sys.argv) > 1 else VOICE
speed = float(sys.argv[2]) if len(sys.argv) > 2 else SPEED
tot = 0
for name, text in LINES:
    samples, sr = k.create(text, voice=voice, speed=speed, lang='en-us')
    sf.write(f'assets/audio/voice_{name}.wav', samples, sr)
    d = len(samples) / sr; tot += d
    print(f'{name:8s} {d:5.2f}s  peak {np.abs(samples).max():.2f}  sr {sr}')
print('total speech', round(tot, 2))
