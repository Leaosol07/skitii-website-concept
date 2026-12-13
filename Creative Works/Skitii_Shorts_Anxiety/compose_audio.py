"""Ambient music bed for the Skitii 60s Shorts motion graphic.
Warm D-major pad, soft sub, air texture and chimes at scene transitions.
Deterministic, no external samples."""
import wave
import numpy as np

SR = 44100
DUR = 60.0
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)

NOTE = {  # midi -> hz
    n: 440.0 * 2 ** ((n - 69) / 12) for n in range(21, 97)
}

# ---- chord bed -------------------------------------------------------------
CHORDS = [
    ([50, 57, 61, 64, 66], 0, 12),    # Dmaj9
    ([47, 54, 57, 61, 62], 10, 22),   # Bm9
    ([43, 50, 54, 59, 62], 20, 32),   # Gmaj7
    ([45, 52, 55, 59, 61], 30, 42),   # A6/9
    ([42, 57, 61, 64, 68], 40, 52),   # F#m9
    ([50, 57, 61, 64, 66], 50, 61),   # Dmaj9
]

def env_ramp(start, end, ramp=3.0):
    """Raised-cosine window over [start, end] with soft ramps."""
    e = np.zeros(N)
    i0, i1 = int(start * SR), min(int(end * SR), N)
    n = i1 - i0
    if n <= 0:
        return e
    x = np.linspace(0, 1, n)
    r = min(ramp / max(end - start, 0.01), 0.49)
    w = np.ones(n)
    a = int(r * n)
    if a > 1:
        w[:a] = 0.5 - 0.5 * np.cos(np.pi * x[:a] / x[a - 1])
        w[-a:] = 0.5 + 0.5 * np.cos(np.pi * (x[-a:] - x[-a - 1]) / (x[-1] - x[-a - 1]))
    e[i0:i1] = w
    return e

padL = np.zeros(N)
padR = np.zeros(N)
sub = np.zeros(N)

for notes, s, e in CHORDS:
    env = env_ramp(s, e, ramp=3.2)
    for j, midi in enumerate(notes):
        f = NOTE[midi]
        amp = 0.16 / (1 + 0.25 * j)
        for k, ka in ((1, 1.0), (2, 0.32), (3, 0.16), (4, 0.07)):
            det = 1 + 0.0009 * (j + 1)
            ph = rng.uniform(0, 2 * np.pi)
            padL += env * amp * ka * np.sin(2 * np.pi * f * k * det * t + ph)
            padR += env * amp * ka * np.sin(2 * np.pi * f * k * (det + 0.0011) * t + ph + 0.6)
    root = NOTE[notes[0] - 12]
    sub += env * 0.11 * np.sin(2 * np.pi * root * t)

# ---- air texture -----------------------------------------------------------
noise = rng.standard_normal(N)
air = np.zeros(N)
alpha = 0.015
prev = 0.0
for i in range(N):          # one-pole lowpass
    prev = prev + alpha * (noise[i] - prev)
    air[i] = prev
air *= (0.55 + 0.45 * np.sin(2 * np.pi * t / 19.0)) * 0.09

# ---- chimes at scene transitions -------------------------------------------
CHIMES = [(8.2, 74), (18.2, 78), (28.4, 81), (32.2, 83), (46.2, 78), (55.4, 86)]
bells = np.zeros(N)
for at, midi in CHIMES:
    f = NOTE[midi]
    i0 = int(at * SR)
    n = min(int(3.2 * SR), N - i0)
    tt = np.arange(n) / SR
    env = np.exp(-tt / 0.75) * (1 - np.exp(-tt / 0.012))
    bell = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * f * 2.76 * tt)
            + 0.12 * np.sin(2 * np.pi * f * 5.4 * tt))
    bells[i0:i0 + n] += env * bell * 0.075

# ---- mix -------------------------------------------------------------------
L = padL + sub + air + bells
R = padR + sub + air * 0.9 + bells
mix = np.stack([L, R], axis=1)

# gentle glue: soft-knee tanh, then fades and normalisation
mix = np.tanh(mix * 1.2)
fade_in = int(1.5 * SR)
fade_out = int(3.5 * SR)
mix[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
mix[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
mix *= 0.32 / np.max(np.abs(mix))

pcm = (mix * 32767).astype(np.int16)
with wave.open(r"D:\Skiti\Creative Works\Skitii_Shorts_Anxiety\audio\ambient.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())

print("wrote ambient.wav", pcm.shape, "peak", np.max(np.abs(mix)).round(3))
